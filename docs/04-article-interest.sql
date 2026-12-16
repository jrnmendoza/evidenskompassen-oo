-- Run after 01–03. NULL denotes a ballot without dialogue data, including all older ballots.
begin;
alter table public.jc_responses add column if not exists dialogue text[];

-- PMIDs reachable in either turn, including profession branches. Tested against the story.
create or replace function jc_internal.dialogue_options(profession text) returns text[]
language sql immutable set search_path = '' as $$
  select array['21633269','25867040','28437261','31097486','32501251','33648740',
    '34106289','34275484','34299991','35075716','35777184','35876723','35896350',
    '37058987','37452720','38187220','38581363','39164036','39189845','40159991',
    '40503604','40767307','41089633'] || case profession
      when 'op_ssk' then array['24908834','38600519','38922824']
      when 'an_ssk' then array['35045998','40190900']
      when 'usk' then array['19719811','21098628','25435809','37303377']
      else '{}'::text[] end;
$$;
revoke all on function jc_internal.dialogue_options(text) from public,anon,authenticated;

create or replace function jc_internal.check_dialogue() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if array_ndims(new.dialogue) is distinct from 1 or cardinality(new.dialogue) not between 1 and 8
     or not (new.dialogue <@ jc_internal.dialogue_options(new.role))
     or cardinality(new.dialogue) <> (select count(distinct x) from unnest(new.dialogue) x) then
    raise exception 'Invalid dialogue references' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function jc_internal.check_dialogue() from public,anon,authenticated;
create or replace trigger jc_dialogue before insert on public.jc_responses
for each row when (new.dialogue is not null) execute function jc_internal.check_dialogue();

-- Only the two fixed report wrappers can call this helper. No caller-supplied public filters.
create or replace function jc_internal.dialogue_totals(first_day date, private_view boolean)
returns jsonb language sql stable set search_path = '' as $$
  with counts as (
    select p.pmid, count(*) as n, count(*) filter(where p.pmid=any(r.dialogue)) as chosen
    from public.jc_responses r join jc_internal.ballot_versions v on r.id=v.response_id
    cross join lateral unnest(jc_internal.dialogue_options(r.role)) p(pmid)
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

create or replace function jc_internal.admin_reading_report(access_key text, previous_term boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare result jsonb := jc_internal.admin_report(access_key,previous_term);
begin
  return result || jsonb_build_object('dialogue',jc_internal.dialogue_totals((result->>'start')::date,true));
end;
$$;
revoke all on function jc_internal.admin_reading_report(text,boolean) from public,anon,authenticated;
grant execute on function jc_internal.admin_reading_report(text,boolean) to anon;
create or replace function public.jc_admin_summary(access_key text, previous_term boolean)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select jc_internal.admin_reading_report(access_key,previous_term);
$$;
notify pgrst, 'reload schema';
commit;
