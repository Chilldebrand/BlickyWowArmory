import { clearSessionCookie, jsonResponse } from "../_shared/auth.js";

export async function onRequestPost({ request }) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "Request not allowed." }, 403);
  }
  return jsonResponse({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
}

