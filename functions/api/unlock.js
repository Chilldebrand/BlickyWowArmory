import { constantTimeEqual, createSessionCookie, jsonResponse } from "../_shared/auth.js";

async function makeClientKey(ip, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function consumeAttempt(env, ip) {
  if (typeof env.SUPABASE_URL !== "string" ||
      typeof env.SUPABASE_SECRET_KEY !== "string") {
    throw new Error("Login limiter is not configured.");
  }
  const clientKey = await makeClientKey(ip, env.SESSION_SIGNING_SECRET);
  const response = await fetch(
    new URL("/rest/v1/rpc/consume_pin_attempt", env.SUPABASE_URL),
    {
      method: "POST",
      headers: {
        "apikey": env.SUPABASE_SECRET_KEY,
        "Authorization": `Bearer ${env.SUPABASE_SECRET_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_client_key: clientKey })
    }
  );
  if (!response.ok) throw new Error("Login limiter request failed.");
  const allowed = await response.json();
  if (typeof allowed !== "boolean") throw new Error("Login limiter returned an invalid response.");
  return allowed;
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "Request not allowed." }, 403);
  }
  if (typeof env.ACCESS_PIN !== "string" || !/^\d{6}$/.test(env.ACCESS_PIN) ||
      typeof env.SESSION_SIGNING_SECRET !== "string" || env.SESSION_SIGNING_SECRET.length < 32 ||
      typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_SECRET_KEY !== "string") {
    return jsonResponse({ error: "Access is not configured yet." }, 503);
  }
  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
    return jsonResponse({ error: "Request not allowed." }, 415);
  }

  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip) return jsonResponse({ error: "Access is not configured yet." }, 503);
  try {
    if (!await consumeAttempt(env, ip)) {
      return jsonResponse({ error: "Too many attempts. Wait a minute, then try again." }, 429);
    }
  } catch {
    return jsonResponse({ error: "Access is temporarily unavailable." }, 503);
  }

  const bodyText = await request.text();
  if (bodyText.length > 256) return jsonResponse({ error: "Request not allowed." }, 413);
  let body;
  try { body = JSON.parse(bodyText); }
  catch { return jsonResponse({ error: "Enter the six-digit group key." }, 400); }
  if (typeof body.pin !== "string" || !/^\d{6}$/.test(body.pin)) {
    return jsonResponse({ error: "Enter the six-digit group key." }, 400);
  }

  if (!await constantTimeEqual(body.pin, env.ACCESS_PIN)) {
    return jsonResponse({ error: "That key was not accepted. Try again." }, 401);
  }

  try {
    const cookie = await createSessionCookie(env.SESSION_SIGNING_SECRET);
    return jsonResponse({ ok: true }, 200, { "Set-Cookie": cookie });
  } catch {
    return jsonResponse({ error: "Access is temporarily unavailable." }, 503);
  }
}
