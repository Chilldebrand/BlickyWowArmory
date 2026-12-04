export const SESSION_COOKIE = "wow_bis_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const encoder = new TextEncoder();

function encodeBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

async function signingKey(secret) {
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("Session signing secret is not configured.");
  }
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionCookie(secret) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const key = await signingKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(String(expires)));
  const token = String(expires) + "." + encodeBase64Url(new Uint8Array(signature));
  return SESSION_COOKIE + "=" + token + "; Path=/; Max-Age=" + SESSION_TTL_SECONDS +
    "; Secure; HttpOnly; SameSite=Strict";
}

export async function hasValidSession(cookieHeader, secret) {
  if (!cookieHeader || typeof secret !== "string" || secret.length < 32) return false;
  const cookie = cookieHeader.split(";").map(part => part.trim())
    .find(part => part.startsWith(SESSION_COOKIE + "="));
  if (!cookie) return false;

  const value = cookie.slice(SESSION_COOKIE.length + 1);
  const [expiresText, signatureText, extra] = value.split(".");
  if (extra !== undefined || !/^\d{10}$/.test(expiresText) || !signatureText) return false;
  const expires = Number(expiresText);
  const now = Math.floor(Date.now() / 1000);
  if (expires <= now || expires > now + SESSION_TTL_SECONDS + 60) return false;

  try {
    const key = await signingKey(secret);
    return await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64Url(signatureText),
      encoder.encode(expiresText)
    );
  } catch {
    return false;
  }
}

export async function constantTimeEqual(left, right) {
  const [leftHash, rightHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(left)),
    crypto.subtle.digest("SHA-256", encoder.encode(right))
  ]);
  const a = new Uint8Array(leftHash);
  const b = new Uint8Array(rightHash);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index] ^ b[index];
  return difference === 0;
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders
    }
  });
}

export function clearSessionCookie() {
  return SESSION_COOKIE + "=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict";
}

export function pinEntryPage() {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101a19">
  <title>Enter the group key · West Blue Bell BIS</title>
  <style>
    :root{color-scheme:dark;--bg:#101a19;--panel:#192624;--line:#334743;--text:#eff6ef;--muted:#b1c2ba;--accent:#c99750;--focus:#f2c879}
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 50% -20%,#29413b 0,var(--bg) 58%);color:var(--text);font:16px/1.5 system-ui,Segoe UI,sans-serif}
    main{width:min(100%,420px);padding:32px;border:1px solid var(--line);border-radius:18px;background:linear-gradient(145deg,#20322e,#172321);box-shadow:0 22px 70px #0007}
    h1{margin:0 0 8px;font-size:1.7rem}p{margin:0 0 22px;color:var(--muted)}label{display:block;margin-bottom:8px;font-weight:650}
    input{width:100%;padding:15px 14px;border:1px solid #64756e;border-radius:10px;background:#101a19;color:var(--text);font:700 1.5rem/1.2 ui-monospace,monospace;letter-spacing:.5em;text-align:center}
    input:focus-visible,button:focus-visible{outline:3px solid var(--focus);outline-offset:3px}button{width:100%;margin-top:14px;padding:12px;border:0;border-radius:10px;background:var(--accent);color:#161b17;font:700 1rem system-ui;cursor:pointer}button:disabled{opacity:.65;cursor:wait}
    [role=alert]{min-height:1.5em;margin:12px 0 0;color:#ffd0c7;font-size:.92rem}
  </style>
</head>
<body>
  <main>
    <h1>West Blue Bell BIS</h1>
    <p>Enter the shared six-digit group key to open the gear dashboard.</p>
    <form id="pin-form">
      <label for="group-key">Group key</label>
      <input id="group-key" name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="one-time-code" required aria-describedby="message" autofocus>
      <button id="submit" type="submit">Enter dashboard</button>
      <p id="message" role="alert" aria-live="polite"></p>
    </form>
  </main>
  <script>
    const form=document.querySelector("#pin-form"),input=document.querySelector("#group-key"),button=document.querySelector("#submit"),message=document.querySelector("#message");
    input.addEventListener("input",()=>{input.value=input.value.replace(/\\D/g,"").slice(0,6)});
    form.addEventListener("submit",async event=>{event.preventDefault();message.textContent="";button.disabled=true;button.textContent="Checking…";try{const response=await fetch("/api/unlock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin:input.value})});if(!response.ok){const result=await response.json().catch(()=>({}));message.textContent=result.error||"That key was not accepted. Try again.";input.select();return}location.reload()}catch{message.textContent="Could not connect. Check your connection and try again."}finally{button.disabled=false;button.textContent="Enter dashboard"}});
  </script>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
    }
  });
}

