-- Apply after 01-summary.sql and 02-private.sql. No key is included in this migration.
begin;
create table if not exists jc_internal.admin_access (
  singleton boolean primary key default true check(singleton),
  key_digest bytea not null check(octet_length(key_digest)=32)
);
alter table jc_internal.admin_access enable row level security;
revoke all on jc_internal.admin_access from public, anon, authenticated;

-- One fixed report for each of the two latest periods. Never return individual submissions.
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
      count(*) filter (where v.choice in ('my_role','whole_team','skip')) as n,
      count(*) filter (where v.choice in ('my_role','whole_team')) as chosen,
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
revoke all on function jc_internal.admin_report(text,boolean) from public,anon,authenticated;
grant execute on function jc_internal.admin_report(text,boolean) to anon;

create or replace function public.jc_admin_summary(access_key text, previous_term boolean)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select jc_internal.admin_report(access_key,previous_term);
$$;
revoke all on function public.jc_admin_summary(text,boolean) from public,anon,authenticated;
grant execute on function public.jc_admin_summary(text,boolean) to anon;
notify pgrst, 'reload schema';
commit;
