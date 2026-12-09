# West Blue Bell BIS Guides

Static browser dashboard for the friend group's WoW: Forever gear guides. Visitors can switch characters, mark gear owned in their browser, and edit each character's shared archived gear list without signing in.

Each guide keeps its ranked gear recommendations in its HTML page. Shared removals are stored in Supabase; ownership checkmarks remain local to each browser. The public Supabase publishable key is used by the static GitHub Pages site. Row Level Security limits anonymous access to the `wow_bis_removed_items` table and an explicit allowlist of character keys.

## Shared checklist setup

See [Supabase setup](docs/SUPABASE_SETUP.md) for the SQL schema, public key configuration, and verification steps. The public site and repository have no PIN or sign-in. Anyone with the public site can edit or restore shared removals; no other Supabase tables or character IDs are granted access.

The publishable key is safe for public code only because the database policies constrain its access. Never put a Supabase Secret key or database password in this repository.

## Add another character

Add the character's ranked gear catalog to a new guide page, copy the shared checklist and archive rendering pattern from an existing guide, include `supabase-config.js` and `shared-removals.js` before the checklist code, and assign a unique lowercase `characterKey`. Add the new character key to the allowed list in `supabase-schema.sql` before granting access. Keep ranked fallback items in the catalog so removing an item can promote the next candidate. Add the guide to the selector in `index.html` and copy it in `build.sh`. Cheddar Wapp has separate Restoration and Balance Druid entries. Stahlrik the Bald has a separate Retribution Paladin guide and Forever Sims link.

Item links and Wowhead tooltips require an internet connection.

