const allowedCharacters = new Set([
  "protection-warrior-blicky-bambino",
  "beast-mastery-hunter-big-squirt",
  "balance-druid-cheddar-wapp",
  "restoration-druid-cheddar-wapp"
]);
const itemKeyPattern = /^[a-z0-9-]{1,180}$/;
const tableName = "wow_bis_removed_items";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function validateEnvironment(env) {
  if (typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_SECRET_KEY !== "string" || !env.SUPABASE_SECRET_KEY) {
    return null;
  }
  try {
    const project = new URL(env.SUPABASE_URL);
    if (project.protocol !== "https:" || project.pathname !== "/" || project.search || project.hash) return null;
    return project.origin;
  } catch {
    return null;
  }
}

function validCharacter(value) {
  return allowedCharacters.has(value);
}

function validItem(value) {
  return typeof value === "string" && itemKeyPattern.test(value);
}

async function supabaseRequest(env, origin, query, options = {}) {
  const url = new URL("/rest/v1/" + tableName, origin);
  url.search = query.toString();
  const headers = { apikey: env.SUPABASE_SECRET_KEY, ...options.headers };
  // Support an existing legacy service_role JWT if that key type is selected.
  if (env.SUPABASE_SECRET_KEY.startsWith("eyJ")) {
    headers.Authorization = "Bearer " + env.SUPABASE_SECRET_KEY;
  }
  return fetch(url, { ...options, headers });
}

function unavailable() {
  return json({ error: "Shared checklist storage is not configured." }, 503);
}

export async function onRequestGet({ request, env }) {
  const origin = validateEnvironment(env);
  if (!origin) return unavailable();
  const characterKey = new URL(request.url).searchParams.get("character");
  if (!validCharacter(characterKey)) return json({ error: "Unknown character." }, 400);

  const query = new URLSearchParams({ select: "item_key", character_key: "eq." + characterKey });
  try {
    const response = await supabaseRequest(env, origin, query);
    if (!response.ok) return json({ error: "Could not load shared checklist." }, 502);
    const rows = await response.json();
    if (!Array.isArray(rows)) return json({ error: "Could not load shared checklist." }, 502);
    return json({ removed: rows.filter(row => validItem(row.item_key)).map(row => ({ item_key: row.item_key })) });
  } catch {
    return json({ error: "Could not connect to shared checklist storage." }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  const origin = validateEnvironment(env);
  if (!origin) return unavailable();
  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
    return json({ error: "Request not allowed." }, 415);
  }
  const bodyText = await request.text();
  if (bodyText.length > 1024) return json({ error: "Request not allowed." }, 413);
  let body;
  try { body = JSON.parse(bodyText); }
  catch { return json({ error: "Invalid checklist item." }, 400); }
  if (!validCharacter(body.character_key) || !validItem(body.item_key)) {
    return json({ error: "Invalid checklist item." }, 400);
  }

  const query = new URLSearchParams({ on_conflict: "character_key,item_key" });
  try {
    const response = await supabaseRequest(env, origin, query, {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ character_key: body.character_key, item_key: body.item_key })
    });
    return response.ok ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
      : json({ error: "Could not save shared checklist." }, 502);
  } catch {
    return json({ error: "Could not connect to shared checklist storage." }, 502);
  }
}

export async function onRequestDelete({ request, env }) {
  const origin = validateEnvironment(env);
  if (!origin) return unavailable();
  const params = new URL(request.url).searchParams;
  const characterKey = params.get("character");
  const itemKey = params.get("item");
  if (!validCharacter(characterKey) || !validItem(itemKey)) return json({ error: "Invalid checklist item." }, 400);

  const query = new URLSearchParams({ character_key: "eq." + characterKey, item_key: "eq." + itemKey });
  try {
    const response = await supabaseRequest(env, origin, query, { method: "DELETE" });
    return response.ok ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
      : json({ error: "Could not restore shared checklist item." }, 502);
  } catch {
    return json({ error: "Could not connect to shared checklist storage." }, 502);
  }
}


