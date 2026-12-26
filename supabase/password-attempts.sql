create table if not exists public.password_attempts (
  id uuid primary key default gen_random_uuid(),
  attempted_at timestamptz not null default now(),
  successful boolean not null,
  identity text check (identity is null or identity in ('Hydrogen', 'Helium'))
);

alter table public.password_attempts enable row level security;

drop policy if exists "Visitors can record password attempts" on public.password_attempts;
create policy "Visitors can record password attempts"
  on public.password_attempts
  for insert
  to anon, authenticated
  with check (
    (successful = false and identity is null)
    or (successful = true and identity in ('Hydrogen', 'Helium'))
  );

drop policy if exists "Hydrogen can view password attempts" on public.password_attempts;
create policy "Hydrogen can view password attempts"
  on public.password_attempts
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'identity') = 'Hydrogen');

revoke all on public.password_attempts from anon, authenticated;
grant insert on public.password_attempts to anon, authenticated;
grant select on public.password_attempts to authenticated;
