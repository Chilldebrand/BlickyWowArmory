(function () {
  "use strict";

  const table = "wow_bis_removed_items";
  const validKey = /^[a-z0-9-]{1,180}$/;
  const url = String(window.WOW_BIS_SUPABASE_URL || "").replace(/\/$/, "");
  const apiKey = String(window.WOW_BIS_SUPABASE_PUBLISHABLE_KEY || "");

  function validateKeys(characterKey, itemKey) {
    if (!validKey.test(characterKey) || (itemKey !== undefined && !validKey.test(itemKey))) {
      throw new Error("Invalid character or item key.");
    }
  }

  function configured() {
    return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && apiKey.startsWith("sb_publishable_");
  }

  async function apiRequest(path, options = {}) {
    const response = await fetch(url + "/rest/v1/" + table + path, {
      cache: "no-store",
      ...options,
      headers: { apikey: apiKey, ...options.headers }
    });
    if (!response.ok) {
      let message = "Shared checklist returned HTTP " + response.status + ".";
      try {
        const body = await response.json();
        if (body && typeof body.message === "string") message = body.message;
      } catch {}
      throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
  }

  async function readRemoved(characterKey) {
    validateKeys(characterKey);
    const query = new URLSearchParams({ select: "item_key", character_key: "eq." + characterKey });
    const rows = await apiRequest("?" + query);
    if (!Array.isArray(rows)) throw new Error("Shared checklist returned an invalid response.");
    return Object.fromEntries(rows.filter(row => row && validKey.test(row.item_key)).map(row => [row.item_key, true]));
  }

  function subscribe(characterKey, onState, onStatus) {
    let closed = false;
    let inFlight = false;
    let hasLoaded = false;
    let lastState = "";
    onStatus(configured() ? "loading" : "unconfigured");
    if (!configured()) return function unsubscribe() { closed = true; };

    async function refresh() {
      if (closed || inFlight) return;
      inFlight = true;
      try {
        const state = await readRemoved(characterKey);
        if (closed) return;
        const serialized = JSON.stringify(state);
        if (serialized !== lastState) {
          lastState = serialized;
          onState(state);
        }
        hasLoaded = true;
        onStatus("ready");
      } catch (error) {
        if (!closed) onStatus(hasLoaded ? "offline" : "error", error);
      } finally {
        inFlight = false;
      }
    }

    refresh();
    const timer = window.setInterval(refresh, 7000);
    return function unsubscribe() {
      closed = true;
      window.clearInterval(timer);
    };
  }

  async function setRemoved(characterKey, itemKey, removed) {
    validateKeys(characterKey, itemKey);
    if (!configured()) throw new Error("Shared checklist storage is not configured.");
    if (removed) {
      const query = new URLSearchParams({ on_conflict: "character_key,item_key" });
      await apiRequest("?" + query, {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify({ character_key: characterKey, item_key: itemKey })
      });
      return;
    }
    const query = new URLSearchParams({ character_key: "eq." + characterKey, item_key: "eq." + itemKey });
    await apiRequest("?" + query, { method: "DELETE", headers: { Prefer: "return=minimal" } });
  }

  window.WowSharedRemovals = { subscribe, setRemoved };
})();

