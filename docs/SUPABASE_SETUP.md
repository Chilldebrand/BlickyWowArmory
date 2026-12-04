# Protected-site setup

This connects the BIS dashboard to a shared Supabase table while requiring one shared six-digit group key to enter. Friends do not make accounts. The PIN and Supabase secret stay in Cloudflare, not in the website code.

## 1. Create the locked Supabase table

1. In the Supabase project, open **SQL Editor** and choose **New query**.
2. Open [`supabase-schema.sql`](../supabase-schema.sql) in this repository and paste all of it into the editor.
3. Review that it enables Row Level Security and revokes table access from `anon` and `authenticated` without adding public policies.
4. Click **Run**. Do not use an older draft that grants public access.

The server-side Cloudflare function uses the Supabase Secret key to access the checklist table. The browser never receives that key or a direct database credential.

## 2. Create the Cloudflare Pages site

1. Sign in to [Cloudflare](https://dash.cloudflare.com/) and open **Workers & Pages**.
2. Choose **Create application → Pages → Connect to Git** and select `Chilldebrand/BlickyWowArmory`.
3. Set the production branch to `main`, build command to `bash ./build.sh`, and build output directory to `dist`.
4. Keep the repository public as requested. Cloudflare Pages Functions in `functions/` protect requests to the deployed site.
5. Create the Pages project and let its first deployment finish. The page will fail closed until its secrets are configured.

## 3. Add Cloudflare variables and secrets

In the Cloudflare Pages project, open **Settings → Variables and Secrets**. Set the same values for **Production** (and **Preview** only if you want preview builds protected too):

| Name | Type | Value |
| --- | --- | --- |
| `SUPABASE_URL` | Variable | The project URL, for example `https://your-project.supabase.co` |
| `SUPABASE_SECRET_KEY` | Secret | Supabase **Secret key** (`sb_secret_...`), or legacy `service_role` key |
| `ACCESS_PIN` | Secret | A six-digit key you choose and share privately with the friend group |
| `SESSION_SIGNING_SECRET` | Secret | A randomly generated secret with at least 32 characters |

Do not paste secret values into GitHub, source files, chat, or the public Publishable key field. Save the bindings and redeploy. The `PIN_LIMITER` binding is declared in `wrangler.toml` and allows five attempts per IP per minute.

## 4. Check the protected Cloudflare URL

1. Open the Cloudflare Pages production URL. It should show a six-digit key screen.
2. Enter the key you stored as `ACCESS_PIN`. The dashboard should open and show **Shared list connected**.
3. Use **Lock site** to end the session; reloading should return to the key screen.
4. Test a remove and restore on each character page. The change should appear for another unlocked visitor after the normal polling interval.
5. Confirm direct unauthenticated calls to the Supabase table are denied by RLS.

## 5. Disable the old public Pages deployment

Only after the Cloudflare site and the protected checklist functions are verified, open the GitHub repository's **Settings → Pages** and disable GitHub Pages. Share the Cloudflare Pages URL with the group instead of the old `github.io` URL. This prevents the prior public deployment from bypassing the key screen.

## How the gate works

Cloudflare checks the key on the server and stores a signed, HTTP-only cookie for seven days. The browser calls only `/api/removals`; Cloudflare verifies the cookie and then performs the narrow Supabase table operation. Static site pages are also behind the PIN screen. The repository source remains public, as requested, but its browser code contains no PIN or Supabase Secret key.

