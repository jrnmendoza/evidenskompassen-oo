-- Apply after docs/05-adaptive-readings.sql. No changes to stored ballots or grants.
-- Older tabs may submit scoped votes. Each selected topic still counts once.
-- Suppress the old public split when a role has any neutral votes.
create or replace function jc_internal.check_ballot() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  questions jsonb := '{
    "scen-positioning":["pos-roles","pos-nerve-skin","pos-ergo-materials"],
    "scen-fasting-prep":["prep-fasting-thirst","prep-ward-handover","prep-pain-amputation"],
    "scen-pediatric-team":["ped-calm-hypothermia","ped-airway-safety","ped-workflow-team"]
  }';
  adaptive boolean := coalesce(
    (nullif(current_setting('request.headers',true),'')::jsonb ->> 'x-client-info') = 'evidenskompassen/3', false);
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
               where v.value is null or v.value not in ('selected','my_role','whole_team','skip'))
    -- Keep older clients working, but require a clinical answer for every neutral vote.
    or (exists (select from jsonb_each_text(new.votes) v where v.value = 'selected')
        and (not adaptive or exists (select from jsonb_each_text(new.votes) v
                                     where v.value in ('my_role','whole_team'))))
    or (select count(*) from jsonb_each_text(new.votes) v where v.value <> 'skip') not between 1 and 3
    or (adaptive and exists (
      select from jsonb_each_text(new.votes) v
      where (v.value <> 'skip') is distinct from (new.scenarios ? ('angle-' || v.key))))
    or (adaptive and exists (
      select from jsonb_each(new.scenarios) a
      where jsonb_typeof(a.value) <> 'string'
         or (jc_internal.reading_choices() -> substring(a.key from 7) ? (a.value #>> '{}')) is not true
         or left(a.key,6) <> 'angle-'))
    or (not adaptive and exists (select from jsonb_each_text(new.scenarios) a
               where (questions -> a.key ? a.value) is not true))
    or (explicit_answers and (select count(*) from jsonb_object_keys(new.scenarios)) <> 3) then
    raise exception 'Invalid ballot choices' using errcode = '23514';
  end if;
  insert into jc_internal.ballot_versions (response_id, direct) values (new.id, adaptive or explicit_answers);
  return new;
end;
$$;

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
    count(*) filter (where v.value = 'my_role') as mine,
    bool_or(v.value = 'selected') as has_neutral
  from ballots b cross join lateral jsonb_each_text(b.votes) v
  join unnest(jc_internal.topic_ids()) t(topic) on t.topic = v.key
  where v.value in ('selected','my_role','whole_team','skip')
  group by t.topic, b.role
), topics as (
  select topic, sum(n) as n, sum(chosen) as chosen,
    case when count(*)=3 and bool_and(chosen >= 3 and n-chosen >= 3)
      then jsonb_object_agg(role,jsonb_build_object('total',n,'votes',chosen,
        'mine',case when not has_neutral and mine>=3 and chosen-mine>=3 then mine end)) end as roles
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

create or replace function jc_internal.admin_report(access_key text, previous_term boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  first_day date;
  result jsonb;
  local_now timestamp := statement_timestamp() at time zone 'Europe/Stockholm';
begin
  perform set_config('response.headers','[{"Cache-Control":"no-store, private"}]',true);
  if current_setting('request.method',true) is distinct from 'POST'
    or access_key is null or octet_length(access_key) <> 46 or access_key !~ '^oo_[A-Za-z0-9_-]{43}$'
    or not exists(select from jc_internal.admin_access where singleton
      and key_digest=sha256(convert_to(access_key,'UTF8'))) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  first_day := (date_trunc('year', local_now + interval '1 month') - interval '1 month'
    + case when extract(month from local_now) between 6 and 11 then interval '6 months' else interval '0 months' end
    - case when previous_term then interval '6 months' else interval '0 months' end)::date;

  with ballots as materialized (
    select r.role, jc_internal.as_object(r.votes) as votes, r.scenarios, coalesce(v.direct,false) as direct
    from public.jc_responses r left join jc_internal.ballot_versions v on r.id = v.response_id
    where coalesce(v.received_at,r.created_at) >= (first_day::timestamp at time zone 'Europe/Stockholm')
      and coalesce(v.received_at,r.created_at) < ((first_day + interval '6 months') at time zone 'Europe/Stockholm')
  ), professions(role) as (
    values ('op_ssk'), ('an_ssk'), ('usk')
  ), sizes as (
    select p.role, count(b.role) as n from professions p left join ballots b on b.role=p.role group by p.role
  ), per_role as (
    select t.topic, p.role,
      count(*) filter (where v.choice in ('selected','my_role','whole_team','skip')) as n,
      count(*) filter (where v.choice in ('selected','my_role','whole_team')) as chosen,
      count(*) filter (where v.choice='my_role') as mine
    from unnest(jc_internal.topic_ids()) as t(topic) cross join professions p
    left join ballots b on b.role=p.role
    cross join lateral (select b.votes->>t.topic as choice) v
    group by t.topic,p.role
  ), topics as (
    select topic,sum(n) as n,sum(chosen) as chosen,
      jsonb_object_agg(role,jsonb_build_object('total',n,'votes',chosen,'mine',mine)) as roles
    from per_role group by topic
  ), option_counts as (
    select a.key as question,a.value as answer,count(*) as n
    from ballots b cross join lateral jsonb_each_text(case when b.direct then b.scenarios else '{}'::jsonb end) a
    group by a.key,a.value
  ), angles as (
    select question,jsonb_object_agg(answer,n) as options from option_counts group by question
  )
  select jsonb_build_object(
    'start',first_day,'end',(first_day+interval '6 months')::date-1,
    'total',(select count(*) from ballots),
    'direct',(select count(*) from ballots where direct),
    'counts',(select jsonb_object_agg(role,n) from sizes),
    'topics',(select jsonb_object_agg(topic,jsonb_build_object('total',n,'votes',chosen,'roles',roles)) from topics),
    'angles',coalesce((select jsonb_object_agg(question,options) from angles),'{}'::jsonb)
  ) into result;
  return result;
end;
$$;
