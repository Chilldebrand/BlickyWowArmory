create table if not exists public.wow_bis_removed_items (
  character_key text not null check (character_key ~ '^[a-z0-9-]{1,180}$'),
  item_key text not null check (item_key ~ '^[a-z0-9-]{1,180}$'),
  primary key (character_key, item_key)
);

alter table public.wow_bis_removed_items enable row level security;
revoke all on table public.wow_bis_removed_items from public;
revoke all on table public.wow_bis_removed_items from anon, authenticated;
grant select, insert, delete on table public.wow_bis_removed_items to anon;

drop policy if exists "Public can read removed checklist items" on public.wow_bis_removed_items;
drop policy if exists "Public can add removed checklist items" on public.wow_bis_removed_items;
drop policy if exists "Public can restore removed checklist items" on public.wow_bis_removed_items;

create policy "Public can read removed checklist items"
  on public.wow_bis_removed_items for select to anon
  using (character_key in (
    'protection-warrior-blicky-bambino',
    'beast-mastery-hunter-big-squirt',
    'restoration-druid-cheddar-wapp',
    'balance-druid-cheddar-wapp',
    'retribution-paladin-stahlrik-thebald'
  ));

create policy "Public can add removed checklist items"
  on public.wow_bis_removed_items for insert to anon
  with check (
    character_key in (
      'protection-warrior-blicky-bambino',
      'beast-mastery-hunter-big-squirt',
      'restoration-druid-cheddar-wapp',
      'balance-druid-cheddar-wapp',
    'retribution-paladin-stahlrik-thebald'
    ) and item_key ~ '^[a-z0-9-]{1,180}$'
  );

create policy "Public can restore removed checklist items"
  on public.wow_bis_removed_items for delete to anon
  using (character_key in (
    'protection-warrior-blicky-bambino',
    'beast-mastery-hunter-big-squirt',
    'restoration-druid-cheddar-wapp',
    'balance-druid-cheddar-wapp',
    'retribution-paladin-stahlrik-thebald'
  ));


insert into public.wow_bis_removed_items (character_key, item_key) values
  ('retribution-paladin-stahlrik-thebald', 'armor-head-soulforge-greathelm'),
  ('retribution-paladin-stahlrik-thebald', 'armor-head-lionheart-helm'),
  ('retribution-paladin-stahlrik-thebald', 'armor-shoulders-soulforge-spaulders'),
  ('retribution-paladin-stahlrik-thebald', 'armor-chest-soulforge-breastplate'),
  ('retribution-paladin-stahlrik-thebald', 'armor-wrists-soulforge-bracers'),
  ('retribution-paladin-stahlrik-thebald', 'armor-hands-soulforge-gauntlets'),
  ('retribution-paladin-stahlrik-thebald', 'armor-waist-soulforge-belt'),
  ('retribution-paladin-stahlrik-thebald', 'armor-legs-soulforge-legplates'),
  ('retribution-paladin-stahlrik-thebald', 'armor-feet-soulforge-warboots')
on conflict (character_key, item_key) do nothing;
