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

