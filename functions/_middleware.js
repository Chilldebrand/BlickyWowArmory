import { hasValidSession, jsonResponse, pinEntryPage } from "./_shared/auth.js";

export async function onRequest(context) {
  const { request, env } = context;
  const { pathname } = new URL(request.url);

  if (pathname === "/api/unlock" || pathname === "/api/logout") return context.next();

  if (typeof env.ACCESS_PIN !== "string" || !/^\d{6}$/.test(env.ACCESS_PIN) ||
      typeof env.SESSION_SIGNING_SECRET !== "string" || env.SESSION_SIGNING_SECRET.length < 32) {
    return new Response("Site access is not configured yet.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }

  const valid = await hasValidSession(request.headers.get("Cookie"), env.SESSION_SIGNING_SECRET);
  if (valid) return context.next();
  if (pathname.startsWith("/api/")) return jsonResponse({ error: "Enter the group key again." }, 401);
  return pinEntryPage();
}

