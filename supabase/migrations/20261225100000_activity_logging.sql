create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default clock_timestamp(),
  session_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  identity text check (identity is null or identity in ('Hydrogen', 'Helium')),
  event_type text not null,
  screen text not null,
  description text not null,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);
create index if not exists activity_logs_session_id_idx on public.activity_logs (session_id);
create index if not exists activity_logs_identity_idx on public.activity_logs (identity);
create index if not exists activity_logs_event_type_idx on public.activity_logs (event_type);

alter table public.activity_logs enable row level security;
drop policy if exists "Hydrogen can read activity logs" on public.activity_logs;
create policy "Hydrogen can read activity logs"
  on public.activity_logs for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'identity') = 'Hydrogen');

revoke all on public.activity_logs from anon, authenticated;
grant select on public.activity_logs to authenticated;

create table if not exists public.activity_rate_limits (
  rate_key text primary key,
  window_started_at timestamptz not null,
  hit_count integer not null check (hit_count > 0)
);
alter table public.activity_rate_limits enable row level security;
revoke all on public.activity_rate_limits from anon, authenticated;

create or replace function public.consume_activity_rate_limit(p_rate_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare current_hits integer;
begin
  if p_rate_key is null or length(p_rate_key) < 16 or p_limit < 1 or p_window_seconds < 1 then
    return false;
  end if;
  insert into public.activity_rate_limits as current_window (rate_key, window_started_at, hit_count)
  values (p_rate_key, clock_timestamp(), 1)
  on conflict (rate_key) do update
  set window_started_at = case
        when current_window.window_started_at <= clock_timestamp() - make_interval(secs => p_window_seconds) then clock_timestamp()
        else current_window.window_started_at
      end,
      hit_count = case
        when current_window.window_started_at <= clock_timestamp() - make_interval(secs => p_window_seconds) then 1
        else current_window.hit_count + 1
      end
  returning hit_count into current_hits;
  return current_hits <= p_limit;
end;
$$;

create table if not exists public.activity_sync_lock (
  lock_name text primary key,
  lock_token uuid not null,
  lease_until timestamptz not null
);
alter table public.activity_sync_lock enable row level security;
revoke all on public.activity_sync_lock from anon, authenticated;

create or replace function public.acquire_activity_sync_lock(p_lock_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare acquired_token uuid;
begin
  insert into public.activity_sync_lock as current_lock (lock_name, lock_token, lease_until)
  values ('github_activity_log', p_lock_token, clock_timestamp() + interval '3 minutes')
  on conflict (lock_name) do update
    set lock_token = excluded.lock_token,
        lease_until = excluded.lease_until
    where current_lock.lease_until < clock_timestamp()
  returning lock_token into acquired_token;
  return acquired_token = p_lock_token;
end;
$$;

create or replace function public.release_activity_sync_lock(p_lock_token uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.activity_sync_lock
  where lock_name = 'github_activity_log' and lock_token = p_lock_token;
$$;

revoke all on function public.consume_activity_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.acquire_activity_sync_lock(uuid) from public, anon, authenticated;
revoke all on function public.release_activity_sync_lock(uuid) from public, anon, authenticated;
grant execute on function public.consume_activity_rate_limit(text, integer, integer) to service_role;
grant execute on function public.acquire_activity_sync_lock(uuid) to service_role;
grant execute on function public.release_activity_sync_lock(uuid) to service_role;
