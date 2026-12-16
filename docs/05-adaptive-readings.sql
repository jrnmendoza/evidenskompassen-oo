-- After 04. No updates to existing votes. Keep the v2 contract for open tabs.
begin;
create or replace function jc_internal.reading_choices() returns jsonb
language sql immutable set search_path = '' as $$
  select '
    {
      "fasting-thirst-prep":["41257406", "36598762", "40688262"],
      "positioning-safety":["33314605", "21841719", "27091274"],
      "amputation-gabapentin":["41089633", "17065896", "41041431"],
      "perioperative-hypothermia":["38340096", "37878246", "39352371"],
      "catheter-bladder-safety":["36224550", "38831267", "40245700"],
      "safe-surgery-handover":["38214596", "31955896", "23683085"],
      "pediatric-ortho":["40319229", "35075716", "41731413"],
      "infection-implants":["40503604", "42838340", "33788226"],
      "workflow-roles":["34275484", "38922824", "28437261"],
      "psych-safety":["39189845", "30686309", "42645699"],
      "green-or-materials":["29183168", "37058987", "32473730"],
      "ergonomics-radiation":["35777184", "16754502", "35061169"],
      "supervision-rotation":["38187220", "40013687", "42199110"],
      "recovery-oncall":["38581363", "35896350", "38944887"],
      "geriatric-delirium":["40824357", "41892502", "34663229"]
    }'::jsonb;
$$;
revoke all on function jc_internal.reading_choices() from public,anon,authenticated;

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
               where v.value is null or v.value not in ('my_role','whole_team','skip'))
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
revoke all on function jc_internal.check_ballot() from public, anon, authenticated;
create or replace function jc_internal.check_dialogue() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  allowed text[];
  adaptive boolean := coalesce(
    (nullif(current_setting('request.headers',true),'')::jsonb ->> 'x-client-info') = 'evidenskompassen/3', false);
begin
  if adaptive then
    if cardinality(new.dialogue)=0 then return new; end if;
    select array_agg(id) into allowed from jsonb_each(jc_internal.reading_choices()) q
      cross join lateral jsonb_array_elements_text(q.value) a(id);
  else
    allowed := jc_internal.dialogue_options(new.role);
  end if;
  if array_ndims(new.dialogue) is distinct from 1 or cardinality(new.dialogue) not between 1 and (case when adaptive then 12 else 8 end)
     or not (new.dialogue <@ allowed)
     or cardinality(new.dialogue) <> (select count(distinct x) from unnest(new.dialogue) x) then
    raise exception 'Invalid dialogue references' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function jc_internal.check_dialogue() from public,anon,authenticated;
create or replace function jc_internal.dialogue_totals(first_day date, private_view boolean)
returns jsonb language sql stable set search_path = '' as $$
  with candidates as (
    select array_agg(id) ids from jsonb_each(jc_internal.reading_choices()) q
      cross join lateral jsonb_array_elements_text(q.value) a(id)
  ), counts as (
    select p.pmid, count(*) as n, count(*) filter(where p.pmid=any(r.dialogue)) as chosen
    from public.jc_responses r join jc_internal.ballot_versions v on r.id=v.response_id
    cross join candidates c
    cross join lateral unnest(case when jsonb_exists_any(r.scenarios, array['scen-positioning'])
      then jc_internal.dialogue_options(r.role) else c.ids end) p(pmid)
    where v.direct and r.dialogue is not null
      and v.received_at >= (first_day::timestamp at time zone 'Europe/Stockholm')
      and v.received_at < ((first_day + interval '6 months') at time zone 'Europe/Stockholm')
    group by p.pmid
  )
  select coalesce(jsonb_object_agg(pmid,jsonb_build_object('chosen',chosen,'total',n)),'{}'::jsonb)
  from counts where chosen>0 and (private_view or (chosen>=3 and n-chosen>=3));
$$;
revoke all on function jc_internal.dialogue_totals(date,boolean) from public,anon,authenticated;

create or replace function jc_internal.reading_report() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb := jc_internal.current_report();
begin
  -- A new distribution must not reveal a suppressed vote total.
  result := jsonb_set(result, '{angles}', coalesce((
    select jsonb_object_agg(a.key,a.value) from jsonb_each(result->'angles') a
    where left(a.key,6)<>'angle-' or (result->'topics') ? substring(a.key from 7)
  ), '{}'::jsonb));
  return result || jsonb_build_object('dialogue',case when jsonb_typeof(result->'counts')='object'
    then jc_internal.dialogue_totals((result->>'start')::date,false) else '{}'::jsonb end);
end;
$$;
revoke all on function jc_internal.reading_report() from public;
grant execute on function jc_internal.reading_report() to anon,authenticated;
create or replace function public.jc_summary() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jc_internal.reading_report();
$$;

notify pgrst, 'reload schema';
commit;
