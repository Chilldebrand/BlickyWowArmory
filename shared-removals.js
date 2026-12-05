(function () {
  "use strict";

  const validKey = /^[a-z0-9-]{1,180}$/;

  function validateKeys(characterKey, itemKey) {
    if (!validKey.test(characterKey) || (itemKey !== undefined && !validKey.test(itemKey))) {
      throw new Error("Invalid character or item key.");
    }
  }

  async function apiRequest(url, options) {
    const response = await fetch(url, { cache: "no-store", ...options });
    if (response.status === 401) {
      window.location.reload();
      throw new Error("Your group-key session expired. Enter the key again.");
    }
    if (!response.ok) {
      let message = "Shared checklist returned HTTP " + response.status + ".";
      try {
        const body = await response.json();
        if (body && typeof body.error === "string") message = body.error;
      } catch {}
      throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
  }

  async function readRemoved(characterKey) {
    validateKeys(characterKey);
    const query = new URLSearchParams({ character: characterKey });
    const result = await apiRequest("/api/removals?" + query);
    return Object.fromEntries((result.removed || []).map(row => [row.item_key, true]));
  }

  function subscribe(characterKey, onState, onStatus) {
    let state = {};
    let closed = false;
    let inFlight = false;
    let hasLoaded = false;
    let lastState = "";
    onStatus("loading");

    async function refresh() {
      if (closed || inFlight) return;
      inFlight = true;
      try {
        state = await readRemoved(characterKey);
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
    if (removed) {
      await apiRequest("/api/removals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ character_key: characterKey, item_key: itemKey })
      });
      return;
    }
    const query = new URLSearchParams({ character: characterKey, item: itemKey });
    await apiRequest("/api/removals?" + query, { method: "DELETE" });
  }

  window.WowSharedRemovals = { subscribe, setRemoved };
})();

