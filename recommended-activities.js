(() => {
  const gear = document.querySelector("#gear");
  const nav = document.querySelector('nav[role="tablist"]');
  const main = document.querySelector("main");
  if (!gear || !nav || !main || document.querySelector("#activitiesTab")) return;

  const style = document.createElement("style");
  style.textContent = `
    .activity-list{display:grid;gap:12px;margin:16px 0}
    .activity-card{padding:14px;border:1px solid var(--line);border-radius:14px;background:#172321}
    .activity-card.top{border-color:#a88956;background:linear-gradient(110deg,#3a3223,#192522 65%)}
    .activity-card h3{margin:0 0 3px;font-size:1.03rem}
    .activity-meta{margin:0 0 8px;color:var(--muted);font-size:.88rem}
    .activity-items{display:grid;gap:7px}
    .activity-item{display:grid;grid-template-columns:36px minmax(0,1fr);align-items:center;gap:10px;padding-top:7px;border-top:1px solid #ffffff12}
    .activity-item .item-icon{width:36px;height:36px}
    .activity-item .name{display:block;font-weight:700}
    .activity-item .source{display:block;color:var(--muted);font-size:.84rem}
  `;
  document.head.append(style);

  const button = document.createElement("button");
  button.className = nav.querySelector(".tab-button")?.className || "tab-button";
  button.id = "activitiesTab";
  button.type = "button";
  button.setAttribute("role", "tab");
  button.setAttribute("aria-selected", "false");
  button.setAttribute("aria-controls", "activitiesPanel");
  button.textContent = "Recommended Activities";
  nav.append(button);

  const panel = document.createElement("section");
  panel.className = "tab-panel";
  panel.id = "activitiesPanel";
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", button.id);
  panel.hidden = true;
  const heading = document.createElement("h2");
  heading.textContent = "Recommended activities";
  const intro = document.createElement("p");
  intro.className = "sub";
  intro.textContent = "Ranked from your active, unchecked top-three checklist options. Dungeons rise when they can cover more gear slots, and repeatable runs are favored. Rankings update when your checklist changes.";
  const list = document.createElement("div");
  list.className = "activity-list";
  list.id = "activitiesList";
  panel.append(heading, intro, list);
  main.append(panel);

  nav.addEventListener("click", event => {
    const selected = event.target.closest('[role="tab"]');
    if (!selected || !nav.contains(selected)) return;
    nav.querySelectorAll('[role="tab"]').forEach(tab => {
      tab.setAttribute("aria-selected", String(tab === selected));
      const controlled = document.getElementById(tab.getAttribute("aria-controls"));
      if (controlled) controlled.hidden = tab !== selected;
    });
  }, true);

  const locations = [
    ["lower blackrock spire", "Lower Blackrock Spire"],
    ["upper blackrock spire", "Upper Blackrock Spire"],
    ["blackrock spire", "Blackrock Spire"],
    ["blackrock depths", "Blackrock Depths"],
    ["dire maul east", "Dire Maul East"],
    ["dire maul west", "Dire Maul West"],
    ["dire maul north", "Dire Maul North"],
    ["dire maul", "Dire Maul"],
    ["scholomance", "Scholomance"],
    ["stratholme", "Stratholme"],
    ["maraudon", "Maraudon"],
    ["blackmaw hold", "Blackmaw Hold"],
    ["alcaz prison", "Alcaz Prison"],
    ["temple of atal'hakkar", "Temple of Atal'Hakkar"],
    ["zul'guru", "Zul'Gurub"],
    ["ahn'qiraj", "Ahn'Qiraj"]
  ];

  function sourceActivity(source, itemName) {
    const lower = source.toLowerCase();
    if (/tier\s*0?\.5|t0\.5/.test(lower) && /heroism/.test(lower))
      return {key:"quest:tier05", name:"Tier 0.5 Heroism questline", kind:"Questline", repeatable:false};
    if (/pix xizzix|tarnished undermine real/.test(lower))
      return {key:"vendor:pix-xizzix", name:"Booty Bay — Pix Xizzix", kind:"Vendor purchase", repeatable:false};
    for (const battleground of ["alterac valley", "warsong gulch", "arathi basin"]) {
      if (lower.includes(battleground)) {
        const name = battleground.replace(/\b\w/g, letter => letter.toUpperCase());
        const reputation = /reputation|exalted|honored/.test(lower);
        return {
          key:"battleground:"+battleground+(reputation?":reputation":""),
          name:name+(reputation?" reputation":" battleground"),
          kind:reputation?"Reputation activity":"Battleground activity",
          repeatable:true
        };
      }
    }
    for (const [needle, name] of locations) {
      if (lower.includes(needle)) return {key:"instance:"+name.toLowerCase(), name, kind:"Dungeon / instance", repeatable:true};
    }
    if (/auction house|\bboe\b|world drop/.test(lower))
      return {key:"market:auction-house", name:"Auction House / world BOE search", kind:"BOE purchase", repeatable:false};
    if (/crafted|blacksmithing|tailoring|leatherworking|engineering/.test(lower))
      return {key:"market:crafting", name:"Crafting / commission a crafter", kind:"Crafting activity", repeatable:false};
    if (/reputation|exalted|honored|pvp|p\.v\.p\./.test(lower)) {
      const faction = source.match(/(?:with|reward;?\s*buy from)\s+([^.;]+)|\((Alliance|Horde)\)/i);
      const name = faction ? (faction[1] || faction[2]).trim() : "Reputation rewards";
      return {key:"reputation:"+name.toLowerCase(), name:"Reputation — "+name, kind:"Reputation activity", repeatable:true};
    }
    if (/questline|\bquest\b/.test(lower)) {
      if (/questline/.test(lower)) {
        const lead = source.split(/questline/i)[0].replace(/^(?:bis|great|good|option)\s*[·:-]?\s*/i,"").replace(/[·,;:.]+$/g,"").trim();
        if (lead && lead.length < 64) return {key:"quest:"+lead.toLowerCase(), name:lead+" questline", kind:"Questline", repeatable:false};
        return {key:"quest:"+itemName.toLowerCase(), name:itemName+" quest", kind:"Quest", repeatable:false};
      }
      const lead = source.split(/\bquest\b/i)[0].replace(/^(?:bis|great|good|option)\s*[·:-]?\s*/i,"").replace(/[·,;:.]+$/g,"").trim();
      if (lead && lead.length < 64) return {key:"quest:"+lead.toLowerCase(), name:lead+" quest", kind:"Quest", repeatable:false};
      return {key:"quest:"+itemName.toLowerCase(), name:itemName+" quest", kind:"Quest", repeatable:false};
    }
    if (/azshara/.test(lower)) return {key:"zone:azshara", name:"Questing in Azshara", kind:"Quest / zone activity", repeatable:false};
    if (/mount hyjal/.test(lower)) return {key:"zone:mount-hyjal", name:"Questing in Mount Hyjal", kind:"Quest / zone activity", repeatable:false};
    if (/world boss/.test(lower)) {
      const boss = source.split(/[·,.;]/)[0].trim();
      return {key:"boss:"+boss.toLowerCase(), name:boss+" encounter", kind:"Boss encounter", repeatable:true};
    }
    if (/check current guide|unknown|source listed as|single.target|boss fights/.test(lower) || !source.trim())
      return {key:"unknown:"+itemName.toLowerCase(), name:"Confirm source: "+itemName, kind:"Source to confirm", repeatable:false};
    const normalized = source.replace(/[·,.;]+$/g,"").trim();
    return {key:"source:"+normalized.toLowerCase(), name:normalized || ("Source for "+itemName), kind:"Activity", repeatable:false};
  }

  function refresh() {
    const activities = new Map();
    let sectionName = "Gear";
    for (const child of gear.children) {
      if (child.tagName === "H2") { sectionName = child.textContent.trim(); continue; }
      if (!child.classList.contains("group")) continue;
      for (const slotCard of child.querySelectorAll(".slot")) {
        const slotName = slotCard.querySelector("h3 span")?.textContent.trim() || slotCard.querySelector("h3")?.textContent.trim() || "Slot";
        for (const row of slotCard.querySelectorAll(".item-entry")) {
          if (row.querySelector('input[type="checkbox"]:checked')) continue;
          const name = row.querySelector(".name")?.textContent.trim();
          const source = row.querySelector(".source")?.textContent.trim() || "";
          if (!name) continue;
          const meta = sourceActivity(source, name);
          let activity = activities.get(meta.key);
          if (!activity) {
            activity = {...meta, slots:new Set(), items:new Map()};
            activities.set(meta.key, activity);
          }
          activity.slots.add(sectionName+" · "+slotName);
          activity.items.set(sectionName+"|"+slotName+"|"+name, {name, slot:slotName, source, icon:row.querySelector(".item-icon")?.cloneNode(true)});
        }
      }
    }
    const ranked = [...activities.values()].map(activity => {
      activity.score = activity.slots.size * 100 + (activity.repeatable ? 25 : 0) + activity.items.size;
      return activity;
    }).sort((a,b) => b.score-a.score || a.name.localeCompare(b.name)).slice(0,10);
    list.replaceChildren();
    if (!ranked.length) {
      const empty = document.createElement("p");
      empty.className = "callout";
      empty.textContent = "No unchecked active checklist items need a farming activity right now.";
      list.append(empty);
      return;
    }
    ranked.forEach((activity,index) => {
      const card = document.createElement("article");
      card.className = "activity-card"+(index < 3 ? " top" : "");
      const title = document.createElement("h3");
      title.textContent = (index+1)+" · "+activity.name;
      const meta = document.createElement("p");
      meta.className = "activity-meta";
      meta.textContent = activity.slots.size+" gear slot"+(activity.slots.size===1?"":"s")+" · "+activity.items.size+" item option"+(activity.items.size===1?"":"s")+" · "+activity.kind+(activity.repeatable?" · repeatable":"");
      const rows = document.createElement("div");
      rows.className = "activity-items";
      for (const item of activity.items.values()) {
        const row = document.createElement("div");
        row.className = "activity-item";
        if (item.icon) row.append(item.icon);
        const copy = document.createElement("div");
        const name = document.createElement("span");
        name.className = "name";
        name.textContent = item.name+" · "+item.slot;
        const source = document.createElement("span");
        source.className = "source";
        source.textContent = item.source;
        copy.append(name,source);
        row.append(copy);
        rows.append(row);
      }
      card.append(title,meta,rows);
      list.append(card);
    });
  }

  window.WowActivityPlanner = {refresh};
  let queued = false;
  const scheduleRefresh = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; refresh(); });
  };
  new MutationObserver(scheduleRefresh).observe(gear,{childList:true,subtree:true,characterData:true});
  gear.addEventListener("change",scheduleRefresh);
  refresh();
})();





