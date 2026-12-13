-- Additive release. Apply before serving the new client. Existing rows are never updated.
begin;
create schema if not exists jc_internal;
revoke all on schema jc_internal from public, anon, authenticated;
grant usage on schema jc_internal to anon, authenticated;

-- Preserve the five-column contract. Mark only ballots that asked the three questions directly.
create table if not exists jc_internal.ballot_versions (
  response_id text primary key references public.jc_responses(id) on delete cascade,
  direct boolean not null,
  received_at timestamptz not null default statement_timestamp()
);
revoke all on jc_internal.ballot_versions from public, anon, authenticated;
alter table jc_internal.ballot_versions enable row level security;

create or replace function jc_internal.topic_ids() returns text[]
language sql immutable set search_path = '' as $$
  select array[
      'fasting-thirst-prep',
      'positioning-safety',
      'amputation-gabapentin',
      'perioperative-hypothermia',
      'catheter-bladder-safety',
      'safe-surgery-handover',
      'pediatric-ortho',
      'infection-implants',
      'workflow-roles',
      'psych-safety',
      'green-or-materials',
      'ergonomics-radiation',
      'supervision-rotation',
      'recovery-oncall',
      'geriatric-delirium'
  ]::text[];
$$;
revoke all on function jc_internal.topic_ids() from public, anon, authenticated;

create or replace function jc_internal.check_ballot() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  questions jsonb := '{
    "scen-positioning":["pos-roles","pos-nerve-skin","pos-ergo-materials"],
    "scen-fasting-prep":["prep-fasting-thirst","prep-ward-handover","prep-pain-amputation"],
    "scen-pediatric-team":["ped-calm-hypothermia","ped-airway-safety","ped-workflow-team"]
  }';
  explicit_answers boolean := coalesce(
    (nullif(current_setting('request.headers',true),'')::jsonb ->> 'x-client-info') = 'evidenskompassen/2', false);
begin
  if new.id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or new.role not in ('op_ssk','an_ssk','usk')
    or jsonb_typeof(new.votes) <> 'object' or jsonb_typeof(new.scenarios) <> 'object' then
    raise exception 'Invalid ballot' using errcode = '23514';
  end if;
  if not (new.votes ?& jc_internal.topic_ids()) or new.votes - jc_internal.topic_ids() <> '{}'::jsonb
    or exists (select from jsonb_each_text(new.votes) v
               where v.value is null or v.value not in ('my_role','whole_team','skip'))
    or (select count(*) from jsonb_each_text(new.votes) v where v.value <> 'skip') not between 1 and 3
    or exists (select from jsonb_each_text(new.scenarios) a
               where (questions -> a.key ? a.value) is not true)
    or (explicit_answers and (select count(*) from jsonb_object_keys(new.scenarios)) <> 3) then
    raise exception 'Invalid ballot choices' using errcode = '23514';
  end if;
  insert into jc_internal.ballot_versions (response_id, direct) values (new.id, explicit_answers);
  return new;
end;
$$;
revoke all on function jc_internal.check_ballot() from public, anon, authenticated;
create or replace trigger jc_check_ballot after insert on public.jc_responses
for each row execute function jc_internal.check_ballot();

-- Some earlier clients serialised votes as JSON strings.
create or replace function jc_internal.as_object(val jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(val)='string' then val := (val #>> '{}')::jsonb; end if;
  if jsonb_typeof(val)='object' then return val; end if;
  return '{}'::jsonb;
exception when invalid_text_representation then return '{}'::jsonb;
end;
$$;
revoke all on function jc_internal.as_object(jsonb) from public, anon, authenticated;

-- No caller-supplied filters. Only return a whole breakdown when all its cells are safe.
create or replace function jc_internal.current_report() returns jsonb
language sql stable security definer set search_path = '' as $$
with period as (
  select (date_trunc('year', local_now + interval '1 month') - interval '1 month'
          + case when extract(month from local_now) between 6 and 11
                 then interval '6 months' else interval '0 months' end)::date as first_day
  from (select statement_timestamp() at time zone 'Europe/Stockholm' as local_now) t
), ballots as materialized (
  select r.role, jc_internal.as_object(r.votes) as votes, r.scenarios, coalesce(v.direct,false) as direct
  from public.jc_responses r left join jc_internal.ballot_versions v on r.id = v.response_id
  cross join period p
  where coalesce(v.received_at,r.created_at) >= (p.first_day::timestamp at time zone 'Europe/Stockholm')
    and coalesce(v.received_at,r.created_at) < ((p.first_day + interval '6 months') at time zone 'Europe/Stockholm')
), sizes as (
  select role, count(*) as n from ballots group by role
), groups as (
  select case when count(*)=3 and min(n)>=3 then jsonb_object_agg(role,n) end as counts from sizes
), per_role as (
  select t.topic, b.role, count(*) as n,
    count(*) filter (where v.value <> 'skip') as chosen,
    count(*) filter (where v.value = 'my_role') as mine
  from ballots b cross join lateral jsonb_each_text(b.votes) v
  join unnest(jc_internal.topic_ids()) t(topic) on t.topic = v.key
  where v.value in ('my_role','whole_team','skip')
  group by t.topic, b.role
), topics as (
  select topic, sum(n) as n, sum(chosen) as chosen,
    case when count(*)=3 and bool_and(chosen >= 3 and n-chosen >= 3)
      then jsonb_object_agg(role,jsonb_build_object('total',n,'votes',chosen,
        'mine',case when mine>=3 and chosen-mine>=3 then mine end)) end as roles
  from per_role group by topic
  having sum(chosen)>=3 and sum(n-chosen)>=3
), option_counts as (
  select a.key as question, a.value as answer, count(*) as n
  from ballots b cross join lateral jsonb_each_text(case when b.direct then b.scenarios else '{}'::jsonb end) a
  group by a.key,a.value
), angles as (
  select question,jsonb_object_agg(answer,n) as options from option_counts
  group by question having count(*)=3 and min(n)>=3
)
select jsonb_build_object('start', first_day, 'end', (first_day + interval '6 months')::date - 1,
  'total',(select count(*) from ballots), 'counts',counts,
  'hasLegacy',exists(select from ballots where not direct),
  'topics',case when counts is not null then coalesce((select jsonb_object_agg(topic,
    jsonb_build_object('total',n,'votes',chosen,'roles',roles)) from topics),'{}'::jsonb) else '{}'::jsonb end,
  'angles',case when counts is not null then coalesce((select jsonb_object_agg(question,options) from angles),'{}'::jsonb) else '{}'::jsonb end)
from period cross join groups;
$$;
revoke all on function jc_internal.current_report() from public;
grant execute on function jc_internal.current_report() to anon, authenticated;
create or replace function public.jc_summary() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jc_internal.current_report();
$$;
revoke all on function public.jc_summary() from public;
grant execute on function public.jc_summary() to anon, authenticated;
notify pgrst, 'reload schema';
commit;
