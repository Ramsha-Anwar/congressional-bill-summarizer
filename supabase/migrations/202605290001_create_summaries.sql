create extension if not exists pgcrypto;

create table if not exists public.summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  original_text text not null,
  summary_text text not null,
  processing_time_ms integer,
  confidence_score integer,
  model_version text,
  input_hash text,
  created_at timestamptz not null default now()
);

create index if not exists summaries_user_created_idx
  on public.summaries (user_id, created_at desc);

create unique index if not exists summaries_user_input_hash_idx
  on public.summaries (user_id, input_hash)
  where input_hash is not null;

alter table public.summaries enable row level security;

drop policy if exists "Users can read own summaries" on public.summaries;
create policy "Users can read own summaries"
  on public.summaries
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own summaries" on public.summaries;
create policy "Users can insert own summaries"
  on public.summaries
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own summaries" on public.summaries;
create policy "Users can delete own summaries"
  on public.summaries
  for delete
  using (auth.uid() = user_id);
