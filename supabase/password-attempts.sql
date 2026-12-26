create table if not exists public.password_attempts (
  id uuid primary key default gen_random_uuid(),
  attempted_at timestamptz not null default now(),
  attempt_value text not null check (char_length(attempt_value) <= 9),
  successful boolean not null
);

alter table public.password_attempts add column if not exists attempt_value text;
update public.password_attempts set attempt_value = '' where attempt_value is null;
alter table public.password_attempts alter column attempt_value set not null;

alter table public.password_attempts enable row level security;

drop policy if exists "Visitors can record password attempts" on public.password_attempts;
drop policy if exists "Hydrogen can view password attempts" on public.password_attempts;
create policy "Visitors can record password attempts"
  on public.password_attempts
  for insert
  to anon, authenticated
  with check (char_length(attempt_value) <= 9);

revoke all on public.password_attempts from anon, authenticated;
grant insert on public.password_attempts to anon, authenticated;
