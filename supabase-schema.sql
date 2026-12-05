create table if not exists public.wow_bis_removed_items (
  character_key text not null check (character_key ~ '^[a-z0-9-]{1,180}$'),
  item_key text not null check (item_key ~ '^[a-z0-9-]{1,180}$'),
  primary key (character_key, item_key)
);

alter table public.wow_bis_removed_items enable row level security;
revoke all on table public.wow_bis_removed_items from public;
revoke all on table public.wow_bis_removed_items from anon, authenticated;

drop policy if exists "Public can read removed checklist items" on public.wow_bis_removed_items;
drop policy if exists "Public can add removed checklist items" on public.wow_bis_removed_items;
drop policy if exists "Public can upsert removed checklist items" on public.wow_bis_removed_items;
drop policy if exists "Public can restore checklist items" on public.wow_bis_removed_items;

-- Private, atomic rolling-window throttle for the shared PIN gate.
create table if not exists public.wow_bis_pin_attempts (
  client_key text primary key check (client_key ~ '^[a-f0-9]{64}$'),
  window_started timestamptz not null,
  attempts integer not null check (attempts > 0)
);

alter table public.wow_bis_pin_attempts enable row level security;
revoke all on table public.wow_bis_pin_attempts from public, anon, authenticated, service_role;

create or replace function public.consume_pin_attempt(p_client_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempts integer;
begin
  if p_client_key !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid client key';
  end if;

  delete from public.wow_bis_pin_attempts
  where window_started < clock_timestamp() - interval '1 day';

  insert into public.wow_bis_pin_attempts as current_window (client_key, window_started, attempts)
  values (p_client_key, clock_timestamp(), 1)
  on conflict (client_key) do update
  set window_started = case
        when current_window.window_started <= clock_timestamp() - interval '1 minute'
        then clock_timestamp()
        else current_window.window_started
      end,
      attempts = case
        when current_window.window_started <= clock_timestamp() - interval '1 minute'
        then 1
        else current_window.attempts + 1
      end
  returning attempts into v_attempts;

  return v_attempts <= 5;
end;
$$;

revoke all on function public.consume_pin_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_pin_attempt(text) to service_role;
