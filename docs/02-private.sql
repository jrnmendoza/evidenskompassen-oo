-- Run after the aggregate client is live. Retain the original table and anonymous inserts.
begin;
alter table public.jc_responses enable row level security;
revoke select, update, delete, truncate, references, trigger on public.jc_responses from public, anon, authenticated;
grant insert on public.jc_responses to anon, authenticated;
drop policy if exists "Allow reading anonymous survey aggregates" on public.jc_responses;
do $$
begin
  if has_table_privilege('anon','public.jc_responses','select')
    or has_table_privilege('authenticated','public.jc_responses','select')
    or not has_table_privilege('anon','public.jc_responses','insert')
    or not has_function_privilege('anon','public.jc_summary()','execute') then
    raise exception 'Check access before publishing';
  end if;
end;
$$;
notify pgrst, 'reload schema';
commit;
