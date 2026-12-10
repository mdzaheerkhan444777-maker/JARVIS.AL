create table public.jarvis_commands (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  command text not null check (length(btrim(command)) > 0),
  response text,
  created_at timestamptz not null default now()
);

create index jarvis_commands_user_created_at_idx
  on public.jarvis_commands (user_id, created_at desc);

alter table public.jarvis_commands enable row level security;

create policy "Users can read their own Jarvis command logs"
  on public.jarvis_commands
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own Jarvis command logs"
  on public.jarvis_commands
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
