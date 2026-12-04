# West Blue Bell BIS Guides

Static browser dashboard for the friend group's WoW: Forever pre-raid gear guides. The site asks for one shared six-digit group key; friends do not create accounts. After unlocking, the dashboard lets visitors switch characters, mark owned gear locally, and manage the shared archived recommendations.

Each guide keeps its full ranked recommendations in its HTML page. Shared removals are stored in Supabase. The browser talks only to same-origin Cloudflare Pages Functions; those server functions validate the PIN session and proxy a limited set of operations to Supabase. The Supabase table has no public `anon` or `authenticated` access.

## Set up the protected site

Follow the [protected-site setup guide](docs/SUPABASE_SETUP.md). It covers creating the locked Supabase table, deploying the repository through Cloudflare Pages, and setting secrets directly in Cloudflare.

The six-digit key and Supabase secret key are stored as Cloudflare secrets, never in this repository. The PIN gate allows five attempts per IP per minute and creates a signed seven-day browser session. Friends share the same key; there are no individual accounts or per-person edit history.

## Repository and site privacy

The GitHub repository stays public as previously requested, so its source files and item lists can still be read on GitHub. The deployed site and its live shared-removal data are gated. GitHub Pages must be disabled after the protected Cloudflare Pages deployment is verified, so the old public site URL does not bypass the PIN screen.

## Add another character

Add the character's ranked gear catalog to a new guide page, copy the shared checklist and archive rendering pattern from an existing guide, include `shared-removals.js` before the checklist code, assign a unique lowercase `characterKey`, and add that key to the server allowlist in `functions/api/removals.js`. Keep the full ranked alternatives in the catalog so a removed entry can promote the next candidate. Add the guide to the selector in `index.html` and copy it in `build.sh`.

Item links and Wowhead tooltips require an internet connection.

