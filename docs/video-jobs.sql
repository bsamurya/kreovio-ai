-- Run once in the Supabase SQL editor before enabling the jobs API.
create table if not exists public.video_jobs (
  id uuid primary key,
  idempotency_key text not null unique,
  status text not null check (status in ('queued','planning','generating_voice','generating_visuals','rendering','completed','failed','cancelled')),
  progress integer not null default 0 check (progress between 0 and 100),
  stage text not null,
  error text,
  result text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.video_jobs enable row level security;
-- No client policies: access is server-side only using the Supabase service-role key.
