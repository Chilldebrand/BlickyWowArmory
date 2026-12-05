# Supabase setup

The BIS dashboard stays on public GitHub Pages. It uses Supabase directly for shared Remove/Restore actions, with no PIN or sign-in. Checklist ownership marks remain in each visitor's browser.

## Database table and policies

The project uses `wow_bis_removed_items`, which stores only a character key and an item key. Row Level Security is enabled. Anonymous visitors can read, add, and delete rows only for the four character guides listed in [`supabase-schema.sql`](../supabase-schema.sql). No update permission or access to other tables is granted.

In Supabase, open **SQL Editor**, paste the complete contents of `supabase-schema.sql`, then run it. The script is safe to rerun: it recreates the three scoped policies and leaves existing checklist rows intact.

## Public project settings

`supabase-config.js` contains the project URL and the `sb_publishable_...` key. The publishable key is designed for browser use; the RLS rules limit its database access. The repository is public, so do not put a Supabase Secret key, legacy `service_role` key, or database password in this file or any other site source.

When switching Supabase projects, update those two values in `supabase-config.js`, commit the file, and let GitHub Pages publish. The HTML guides load this configuration before `shared-removals.js`.

## Check the connection

Open a character guide. Its status should say **Shared list connected**. Removing an item should archive it and promote the next ranked candidate; restoring it should return it to its original rank. Changes should appear for other visitors after the guide's normal polling interval.

The site and removal list are public. Anyone who can reach the site can add or restore removals for these four characters; there is no editor identity or per-person edit history. Supabase RLS restricts this public access to the one removal table and the allowed character keys.

