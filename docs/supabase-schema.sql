-- Kör i Supabase SQL Editor för anonym live-synk i realtid
-- Lagrar inga personuppgifter — endast yrkesroll, anonyma ämnesval och tidpunkt.

create table if not exists public.jc_responses (
  id text primary key,
  role text not null check (role in ('op_ssk', 'an_ssk', 'usk')),
  votes jsonb not null default '{}'::jsonb,
  scenarios jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_jc_responses_created_at
  on public.jc_responses (created_at desc);

alter table public.jc_responses enable row level security;

revoke all on table public.jc_responses from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select, insert on table public.jc_responses to anon, authenticated;

drop policy if exists "Allow anonymous survey inserts" on public.jc_responses;
create policy "Allow anonymous survey inserts"
  on public.jc_responses
  for insert
  to anon, authenticated
  with check (
    role in ('op_ssk', 'an_ssk', 'usk')
    and char_length(id) between 4 and 120
  );

drop policy if exists "Allow reading anonymous survey aggregates" on public.jc_responses;
create policy "Allow reading anonymous survey aggregates"
  on public.jc_responses
  for select
  to anon, authenticated
  using (true);
