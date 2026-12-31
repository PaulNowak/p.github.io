/* ========== Ansichten ========== */
const UI = { histRange: "30", sort: "group", profileOpen: false, tab: "held", stack: [], q: "", lq: "", cat: "prio", showDone: false, logLimit: 60 };
const ICON = {
  muskel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12h8M6 7v10M18 7v10M3 9.5v5M21 9.5v5"/></svg>',
  sim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  tour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/></svg>',
  held: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7z"/><path d="M9 12l2 2 4-4"/></svg>',
  tasks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  goals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  loot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10a5 5 0 015-5h8a5 5 0 015 5v9H3z"/><path d="M3 12h18M10 12v3h4v-3"/></svg>',
  rank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>',
  hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V4M4 20h16"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
  haus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
  skills: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  saga: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5M8 7h7M8 11h5"/></svg>',
  log: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const bar = (p, cls = "") => `<div class="bar ${cls}"><i style="width:${clamp(p * 100, 0, 100).toFixed(1)}%;--w:${Math.max(1, clamp(p * 100, 0, 100)).toFixed(1)}"></i></div>`;
const frac = L => L - Math.floor(L);
const avatarHtml = () => AVATAR ? `<img src="${esc(AVATAR)}" alt="Profilbild">` : `<span>${esc((S.character.name || "?").trim().charAt(0).toUpperCase())}</span>`;

function render() {
  document.documentElement.classList.toggle("kurz", !!(S && S.settings && S.settings.kurz));   // 3.242: „Kurze Texte“ blendet alles mit class="erk" aus
  const v = $("#view");
  if (!S) { v.innerHTML = PREVIEW ? pvErrorHtml() : viewOnboarding(); $("#tabs").hidden = true; return; }
  $("#tabs").hidden = false;
  const hn = healthTick();   // Gesundheits-Zyklen auswerten (ab 1.35)
  try { if (typeof tourTick === "function") tourTick(); } catch (e) { console.error(e); }   // Turnier (2.46): Kämpfe auflösen
  try { if (typeof baTick === "function") baTick(); } catch (e) { console.error(e); }   // ★ starke Tage, Durchbruch (3.15)
  if (S.cleanupNews) { const c = S.cleanupNews; delete S.cleanupNews; saveState(); setTimeout(() => toast(`Aufgeräumt: ${c.tasks} alte Aufgaben und ${c.nodes} alte Skills gelöscht. Dein Verlauf bleibt erhalten.`), 600); }
  if (hn) setTimeout(() => { const l = hn[hn.length - 1]; toast(`Gesundheit, Zyklus ${l.k}: ` + l.row.map(r => `${S.nodes[r[0]]?.name} ${r[2] >= r[1] ? "+" : "−"}${fmt1(Math.abs(r[2] - r[1]))}`).join(" · ")); }, 300);
  try { awayTick(); } catch (e) { console.error(e); }   // 3.100: Fehler hier dürfen seenTick nicht mitreißen (und umgekehrt)
  try { seenTick(); histTick(); } catch (e) {}
  rankTickToast();   // Rivalen überholt (1.91)
  dqTickToast();   // Tägliche Quest (2.23)
  jobTickToast();   // Prüfungen (2.24)
  gateTickToast();   // Tore (2.31)
  secretTickToast();   // Geheime Quests (2.31)
  loanTickToast();   // Tilgung der Hauskredite (2.26)
  equipTickToast();   // Ausstattung als Checkliste (2.27)
  energyTickToast();   // Energiekosten-Prognose eingepreist (2.73)
  try { const lu = lvTick(); if (lu.length) setTimeout(() => { if (!document.getElementById("levelup")) showLevelUp(lu); }, 1600); } catch (e) {}   // Level-up ohne Eintrag (2.25)
  try { autoTick(); } catch (e) {}   // tägliche Sicherung (1.94)   // Während du weg warst, Zinsen (1.83)   // Tagesstand für die Historie (1.82)
  let html = "";
  if (UI.tab === "held") html = UI.stack.length && S.nodes[UI.stack[UI.stack.length - 1]] ? viewNode(UI.stack[UI.stack.length - 1]) : (UI.stack = [], viewHome());
  else if (UI.tab === "tasks") html = viewTasks();
  else if (UI.tab === "arena") html = viewArena();   // 3.221: Turnier, Wochenduell, Raid, Rangliste, Simulation
  else if (UI.tab === "haus") html = viewHouse();
  else if (UI.tab === "hist") html = viewHistory();
  else if (UI.tab === "tour") html = viewTour();   // Turnier (2.46)
  else if (UI.tab === "rank") html = viewRank();   // Rangliste (1.91)   // Entwicklung (1.82)   // eigener Tab ab 1.77
  else if (UI.tab === "goals") { UI.tab = "tasks"; html = viewTasks(); }   // Ziele-Tab entfernt (1.40)
  else if (UI.tab === "loot") html = viewLoot();
  else if (UI.tab === "skills") html = viewHeldSub("Fähigkeiten", () => viewSkills());   // 3.137: Fähigkeiten, Saga und Bonus-Attribut gehören zum Helden
  else if (UI.tab === "sim") html = viewHeldSub(`<span style="font-size:14px;letter-spacing:0">Simulation</span>`, () => viewSim());   // 3.151
  else if (UI.tab === "muskel") html = viewHeldSub(`<span style="font-size:14px;letter-spacing:0">Muskeln</span>`, () => viewMuskel(), true);   // 3.171
  else if (UI.tab === "saga") html = topbar(subTop("saga")) + subSwitch("saga") + viewSaga();   // 3.174: Umschalter Historie | Verlauf | Saga
  else if (UI.tab === "muster") html = topbar(subTop("muster")) + subSwitch("muster") + viewMuster();   // 3.228: Muster in den eigenen Daten
  else if (UI.tab === "bonus") html = viewHeldSub("★ Bonus-Attribut", () => viewBonusAttr());
  else html = viewLog();
  v.innerHTML = html;
  const curTab = ARENA_SUB.includes(UI.tab) ? "arena" : ["hist", "log", "muster", "skills", "saga", "bonus", "muskel"].includes(UI.tab) ? "held" : UI.tab;   // Historie und Verlauf liegen ab 1.90 unter „Held“; Rangliste, Turnier, Simulation ab 3.221 unter „Arena“
  const ab = document.querySelector('#tabs [data-tab="arena"]'), an = typeof arenaTodo === "function" ? arenaTodo() : 0;   // 3.221: offene Wahl (Wochenduell) als Zähler
  if (ab) { if (an) ab.dataset.count = "!"; else delete ab.dataset.count; }
  document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === curTab ? "page" : "false"));
  const lb = document.querySelector('#tabs [data-tab="loot"]'), nc = goldCfg().on ? rewardStats().closed.length : 0;   // ungeöffnete Truhen als Zähler am Tab
  if (lb) { if (nc) lb.dataset.count = nc > 9 ? "9+" : nc; else delete lb.dataset.count; }
  if (!PREVIEW) try { localStorage.setItem(KEY_UI, JSON.stringify({ tab: UI.tab, stack: UI.stack, cat: UI.cat, sort: UI.sort })); } catch (e) {}
}

function topbar(left) {
  const gold = goldCfg().on && UI.tab !== "loot" ? `<button class="goldchip num" data-act="tab" data-tab="loot" aria-label="Gold: ${fmt(goldBalance())}">${coin}${fmt(goldBalance())}</button>` : "";
  return `<div class="topbar">${left || '<div class="brand">Grind</div>'}<div class="btnrow" style="align-items:center;flex-wrap:nowrap">${gold}${PREVIEW ? `<button class="status pvbtn" data-act="pvmenu" aria-label="Vorschau: Charakter wechseln oder beenden"><span aria-hidden="true">👀</span><span id="savelbl">Vorschau</span></button>` : `<span class="status"><span id="savedot" class="dot"></span><span id="savelbl">Auf dem Gerät</span></span>`}<button class="iconbtn" data-act="settings" aria-label="Einstellungen">${ICON.gear}</button></div></div>`;
}

function viewHome() {
  const m = model(), L = m.level, rank = rankFor(L), nr = nextRank(L), cls = classFor(L);
  const ws = weekStart(Date.now()), wk = entriesSince(ws);
  const wxp = wk.reduce((s, e) => s + weekXpOf(e), 0);   // XP aus Level-Einfluss (1.49) + Leistungs-XP (3.190)
  const today = entriesSince(dayStart(Date.now())).filter(e => e.k === "task").length;
  const title = S.character.title || jobTitleName() || rank[1];   // getragener Titel aus Prüfungen (2.24)
  const R = 52, C = 2 * Math.PI * R, f = frac(L);
  let h = topbar() + awayCardHtml() + exportCardHtml();   // 1.83, Backup-Erinnerung 1.94
  h += `<div class="sheetcard">
    <div class="char-top">
      <button class="portrait${typeof prestCls === "function" ? prestCls() : ""}" data-act="avatar" aria-label="Profilbild ändern">
        <svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${R}" class="ring-bg"/><circle cx="60" cy="60" r="${R}" class="ring-fg" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}"/></svg>
        <span class="pic">${avatarHtml()}</span>
        <span class="lvbadge num"${lvStyle(L)}>LVL ${Math.floor(L)}</span>
      </button>
      <div class="who"><div class="eyebrow">${esc(title)}</div><h1>${esc(S.character.name)}</h1>
        ${leagueLineHtml()}${typeof charBonusLineHtml === "function" ? charBonusLineHtml() : ""}${typeof tourTitleHtml === "function" ? tourTitleHtml() : ""}${slOn("status") ? `<button class="sysstatusbtn" data-act="sysstatus">Status</button>` : ""}</div>
    </div>
    ${leagueHeroHtml()}
  </div>
  ${heldNavHtml()}`;
  const roots = m.roots, radarRoots = roots.filter(r => (m.info[r.id].share || 0) > 0);
  if (radarRoots.length >= 3) h += `<section><div class="sechead"><h2>Profil</h2><span class="small muted">${nextRank(L) && nextRank(L)[0] <= 100 ? `Gestrichelt: Rang ${esc(nextRank(L)[1])} (Level ${nextRank(L)[0]})` : "Verhältnis deiner Attribute"}</span></div><div class="sheetcard radarcard" data-act="toggleprofile" role="button" tabindex="0" aria-expanded="${UI.profileOpen}">${radar(radarRoots, UI.profileOpen)}<div class="radar-more">${UI.profileOpen ? "Weniger anzeigen ▴" : "Tippen für Details ▾"}</div></div>${UI.profileOpen ? insights(radarRoots) + pillarBox() : ""}</section>`;
  h += `<section><div class="sechead"><h2>Attribute</h2><button class="link" data-act="addnode" data-parent="">+ Attribut</button></div><div class="list">`;
  h += roots.length ? roots.map(r => attrCard(r.id)).join("") : `<div class="empty">Noch keine Attribute. Lege dein erstes an, z. B. „Kraft“ oder „Freiheit“.<br><br><button class="btn primary" data-act="addnode" data-parent="">Attribut anlegen</button></div>`;
  h += `</div></section>`;
  return h + (typeof baHomeHtml === "function" ? baHomeHtml() : "");   // ★ Bonus-Attribut (3.15)
}

/* 3.137 (Pauls Wunsch, Layout überdacht): Unterseiten des Helden mit Zurück-Knopf */
function viewHeldSub(title, body, full) { const bk = ARENA_SUB.includes(UI.tab) ? "arena" : "held"; return topbar(`<div style="display:flex;align-items:center;gap:10px;min-width:0"><button class="iconbtn" data-act="tab" data-tab="${bk}" aria-label="Zurück zu ${bk === "arena" ? "Arena" : "Held"}">${ICON.back}</button><h2 style="margin:0;${full ? "flex:none" : "min-width:0;overflow:hidden;text-overflow:ellipsis"}">${title}</h2></div>`) + body(); }
function heldSkTxt() { try { return `${fmt(skPoints().total)} Punkte`; } catch (e) { return "Ränge"; } }
/* 3.174 (Paul: „etwas viele Kacheln“): zwei Gruppen mit je drei Zielen statt acht Kacheln. Historie, Verlauf und Saga teilen sich eine Kachel mit Umschalter */
function heldNavHtml() {
  const b = (act, ic, name, sub) => `<button ${act}><span class="ti" aria-hidden="true">${ICON[ic]}</span><b>${name}</b><span class="muted num">${esc(sub)}</span></button>`, tab = k => `data-act="tab" data-tab="${k}"`;
  const grp = (name, items) => `<div class="navgrp" role="group" aria-label="${name}"><div class="eyebrow">${name}</div><div class="navrow">${items.filter(Boolean).join("")}</div></div>`;
  return `<div class="heldnav">${grp("Entwicklung", [typeof viewSkills === "function" && goldCfg().on && b(tab("skills"), "skills", "Fähigkeiten", heldSkTxt()), b(tab("muskel"), "muskel", "Muskelaufbau", mbTileTxt()), b(tab("hist"), "hist", "Historie", "Verlauf · Muster")])}</div>`;
}
function viewSaga() { const A = S.rivals && S.rivals.arch; return `<div class="erk small muted" style="margin-bottom:10px">Die Meilensteine deiner Erzrivalen und der wachsenden Hauptfiguren: Deku, Bakugo, Jinwoo, Mirio, Shoto, Gon und Killua – neueste zuerst.</div>` + sagaHtml(A, 200) + (typeof archHtml === "function" ? "" : ""); }
const emblem = (id, cls = "") => `<span class="emblem ${cls}" style="--pc:${colorOf(id)}" aria-hidden="true">${esc((S.nodes[id].name || "?").trim().charAt(0).toUpperCase())}</span>`;

function radar(sorted, links) {
  // Wichtigstes Attribut oben, danach Zeile für Zeile von links nach rechts (nach Gewicht absteigend)
  const N = sorted.length, slots = [...Array(N).keys()].map(k => { const a = -Math.PI / 2 + k * 2 * Math.PI / N; return { k, y: Math.round(Math.sin(a) * 1000), x: Math.cos(a) }; }).sort((p, q) => p.y - q.y || p.x - q.x);
  const roots = []; slots.forEach((s, rank) => { roots[s.k] = sorted[rank]; });
  const m = model(), cx = 170, cy = 138, Rr = 108, nr = nextRank(m.level);
  const pt = (k, v) => { const a = -Math.PI / 2 + k * 2 * Math.PI / N; return [cx + Math.cos(a) * Rr * v, cy + Math.sin(a) * Rr * v]; };
  const poly = v => roots.map((_, k) => pt(k, v).map(x => x.toFixed(1)).join(",")).join(" ");
  let s = `<svg class="radar" viewBox="-48 4 436 268" role="img" aria-label="Profil: ${roots.map(r => `${esc(r.name)} ${Math.floor(m.info[r.id].level)}`).join(", ")}"><defs><radialGradient id="rfill" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="var(--gold)" stop-opacity=".55"/><stop offset="1" stop-color="var(--gold)" stop-opacity=".12"/></radialGradient></defs>`;
  for (const v of [0.25, 0.5, 0.75, 1]) s += `<polygon points="${poly(v)}" class="rgrid${v === 1 ? " outer" : ""}"/>`;
  roots.forEach((_, k) => { const [x, y] = pt(k, 1); s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rgrid"/>`; });
  if (nr && nr[0] <= 100) s += `<polygon points="${poly(nr[0] / 100)}" class="rgoal"/>`;
  const vals = roots.map(r => clamp(m.info[r.id].level / 100, 0.03, 1.1));
  s += `<polygon class="rshape" points="${vals.map((v, k) => pt(k, v).map(x => x.toFixed(1)).join(",")).join(" ")}"/>`;
  roots.forEach((r, k) => {
    const [x, y] = pt(k, vals[k]), [lx, ly] = pt(k, 1.16), L = m.info[r.id].level;
    const anchor = Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end";
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" class="rdot" style="fill:${colorOf(r.id)}"/>`;
    s += `<g class="rlabel"${links ? ` data-act="open" data-id="${esc(r.id)}"` : ""}><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}">${esc(r.name)}</text></g>`;
  });
  return s + `</svg>`;
}

/* Säulen: feste Anteile aus dem Code, Minimum je Attribut steigt jährlich */
function pillarBox() {
  const P = model().pillars; if (!P) return "";
  const y = new Date().getFullYear(), next = pillarMin(y + 1);
  const rows = P.list.map(p => `<div style="display:flex;justify-content:space-between;gap:10px"><b>${esc(p.name)} ${fmt1(p.eff ?? p.weight)}</b><span class="muted num" style="text-align:right">${p.items.map(it => `${esc(S.nodes[it.id].name)} ${fmt1(it.w)}`).join(" · ")}</span></div>`).join("");
  const grow = P.list.some(p => p.items.length > 1 && P.min < p.weight / p.items.length);
  return `<div class="sheetcard small" style="gap:6px;margin-top:10px"><div class="eyebrow">Säulen ${y}</div>${rows}<div class="erk muted">In jeder Säule bekommt jedes Attribut mindestens ${fmt1(P.min)}, der Rest geht an das stärkste.${grow ? ` Ab 01.01.${y + 1}: mindestens ${fmt1(next)}.` : ""} Dazu kommt dein persönlicher Fokus.</div></div>` + focusBox(P);
}
/* Persönlicher Fokus: 1 Prozentpunkt pro Halbjahr verschieben (ab 1.32) */
function focusBox(P) {
  const off = P.focus || {}, cur = focusThisHalf(), attrs = P.list.flatMap(p => p.items.map(it => it.id));
  const offTxt = attrs.filter(id => off[id]).map(id => `${esc(S.nodes[id].name)} ${off[id] > 0 ? "+" : "−"}${fmt1(Math.abs(off[id]))}`).join(" · ");
  let h = `<div class="sheetcard small" style="gap:8px;margin-top:10px"><div class="eyebrow">Persönlicher Fokus</div>
    <div class="erk muted">Einmal pro Halbjahr darfst du ${FOCUS.step} Prozentpunkt von einem Attribut zu einem anderen verschieben. Das bleibt dauerhaft. Je Attribut höchstens ±${FOCUS.maxOff} Punkte, keines unter ${FOCUS.minW} %.</div>
    <div>${offTxt ? `Bisher: ${offTxt}` : "Noch nichts verschoben."}</div>`;
  if (cur) h += `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span>${esc(halfLabel(cur.h))}: ${esc(S.nodes[cur.from]?.name || "?")} → ${esc(S.nodes[cur.to]?.name || "?")}. Nächste Verschiebung ab ${fmtDate(nextHalfStart())}.</span><button class="link" data-act="focusundo">Zurücknehmen</button></div>`;
  else {
    const opt = sel => attrs.map(id => `<option value="${esc(id)}"${id === sel ? " selected" : ""}>${esc(S.nodes[id].name)} (${pct(model().info[id].share)})</option>`).join("");
    h += `<div class="grid2"><div class="field"><label for="fo-from">Von</label><select class="input" id="fo-from">${opt(attrs[attrs.length - 1])}</select></div>
      <div class="field"><label for="fo-to">Zu</label><select class="input" id="fo-to">${opt(attrs[0])}</select></div></div>
      <button class="btn" data-act="focusmove">1 Punkt verschieben (${esc(halfLabel(halfKey()))})</button>`;
  }
  return h + `</div>`;
}

/* Motivation unter dem Profil: Stärke, größter Hebel, aktivster Bereich der Woche */
function insights(roots) {
  const m = model(), L = m.level, nr = nextRank(L);
  const list = roots.map(r => ({ r, i: m.info[r.id] }));
  const best = list.reduce((a, b) => b.i.level > a.i.level ? b : a);
  const lever = list.filter(x => x.i.level < 100).reduce((a, b) => (b.i.share * (100 - b.i.level) > a.i.share * (100 - a.i.level) ? b : a), list[0]);
  const active = list.filter(x => x.i.week > 0).reduce((a, b) => (!a || b.i.week > a.i.week ? b : a), null);
  const tile = (icon, label, id, big, text) => `<button class="insight" data-act="open" data-id="${esc(id)}" style="--pc:${colorOf(id)}"><span class="ins-ico" aria-hidden="true">${icon}</span><span class="ins-main"><span class="eyebrow">${label}</span><span class="ins-name">${esc(S.nodes[id].name)}</span><span class="small muted">${text}</span></span><b class="num ins-big"${lvStyle(m.info[id].level)}>${big}</b></button>`;
  let h = `<div class="insights">`;
  h += tile("★", "Deine Stärke", best.r.id, Math.floor(best.i.level), best === lever ? "Ganz vorn und noch Luft nach oben." : `Das ${best.i.level >= 60 ? "ist schon richtig stark" : "ist dein bester Bereich"}.`);
  if (lever && lever !== best || list.length > 1) { const gain = lever.i.share * 10; h += tile("▲", "Größter Hebel", lever.r.id, Math.floor(lever.i.level), `+10 Level hier bringen dir <b>+${fmt1(gain)}</b> Charakter-Level${nr && gain > 0 ? ` (Rang ${esc(nr[1])} ab ${nr[0]})` : ""}.`); }
  h += active ? tile("⚡", "Diese Woche stark", active.r.id, "+" + fmt(active.i.week), `${fmt(active.i.week)} XP gesammelt. Weiter so!`) : `<div class="insight idle"><span class="ins-ico" aria-hidden="true">⚡</span><span class="ins-main"><span class="eyebrow">Diese Woche</span><span class="ins-name">Noch kein Eintrag</span><span class="small muted">Erledige eine Aufgabe und starte deine Serie.</span></span></div>`;
  h += cycleTileHtml();   // Nächster Zyklus (2.29)
  return h + `</div>`;
}

/* Attribut-Karte auf der Startseite: Kopf + eingeblendete Unterwerte */
function attrCard(id) {
  const n = S.nodes[id], m = model(), i = m.info[id], L = i.level, via = through(id);
  const kids = (m.kids[via] || []).map(c => c.id);
  let h = `<div class="attr${(i.share || 0) === 0 ? " zero" : ""}" style="--pc:${colorOf(id)}">
    <button class="attr-head" data-act="open" data-id="${esc(id)}">${emblem(id)}
      <span class="main"><span class="eyebrow">${m.pillars ? (i.pillar ? `${pct(i.share)} · ${esc(i.pillar)}` : "Zählt nicht zum Level") : `${pct(i.share)} Gewicht`}</span><span class="title">${esc(n.name)}</span></span>
      <span class="lvbox"><b class="num"${lvStyle(L)}>${Math.floor(L)}</b>${clsBadge(L)}</span></button>
    ${bar(L / 100, "seg")}${typeof gearLineHtml === "function" ? gearLineHtml(id) : ""}${typeof bonusLineHtml === "function" ? bonusLineHtml(id) : ""}${typeof baLineHtml === "function" ? baLineHtml(id) : ""}`;   // Boni (2.58)
  if (kids.length) h += `<div class="subs">${kids.map(c => subRow(c, id)).join("")}</div>`;
  else if (!i.group) h += `<div class="small muted">${nodeExtra(id)}</div>`;
  return h + `</div>`;
}
function subRow(id, via) {
  const n = S.nodes[id], i = model().info[id];
  return `<button class="sub-row" data-act="open" data-id="${esc(id)}" data-via="${esc(via)}"><span class="nm">${esc(n.name)}${n.kind === "quest" ? ' <span class="tag">Quest</span>' : n.kind === "wert" && !i.group ? ' <span class="tag">Wert</span>' : ""}</span>${bar(i.level / 100, "thin")}<b class="num"${lvStyle(i.level)}>${Math.floor(i.level)}</b></button>`;
}
function nodeExtra(id) {
  const n = S.nodes[id], i = model().info[id];
  return i.group ? `${i.children.length} ${i.depth === 0 ? "Talente" : "Einträge"}` : isContainer(n) ? "Noch leer" : n.kind === "koerper" ? koerperExtra() : typeof DEV !== "undefined" && id === DEV.node ? (i.skip ? "noch kein Arbeitstag" : `Ø ${fmtAmt(n.cur)} h pro Arbeitstag · Ziel 6 h · 7 h = Lvl 100`) : n.kind === "wert" ? `${n.est ? "Annahme" : "Wert"} ${fmtAmt(n.cur)} ${esc(n.unit || "")} · Ziel ${fmtAmt(goalOf(n))}${n.unit === "€" ? " €" : ""}` : n.kind === "quest" ? `${pct(i.quest)} erfüllt` : `${fmt(n.xp)} XP`;
}

function nodeRow(id) {
  const n = S.nodes[id], i = model().info[id], vid = through(id);
  const extra = vid !== id ? `${(model().kids[vid] || []).length} Skills` : nodeExtra(id);
  return `<button class="row" data-act="open" data-id="${esc(id)}" style="--pc:${colorOf(id)}">${emblem(id, "sm")}
    <span class="main"><span class="title">${esc(n.name)}</span><span class="sub">${!i.group && n.kind && n.kind !== "xp" ? `<span class="tag">${esc(typeLabel(n, i))}</span>` : ""}${pct(i.share)} · ${i.form != null ? `Form ${Math.floor(i.form)}` : extra}</span>
    ${bar(i.level / 100, "thin")}${n.week ? `<span class="wkline"><span class="small muted num">Woche ${fmt(i.week)} / ${fmt(n.week)} XP</span>${bar(i.week / n.week, "xp")}</span>` : ""}</span>
    <span class="lvbox"><b class="num"${lvStyle(i.level)}>${Math.floor(i.level)}</b>${clsBadge(i.level)}</span></button>`;
}

function crumbs(id) {
  const i = model().info[id];
  const path = i.path.filter(p => !isThrough(p));
  return `<div class="crumbs"><button data-act="home">Charakter</button>${path.map(p => `<span>›</span><button data-act="open" data-id="${esc(p)}" data-replace="1">${esc(S.nodes[p].name)}</button>`).join("")}</div>`;
}

function viewNode(id) {
  if (isThrough(id)) id = S.nodes[id].parent;   // übersprungene Zwischenebene → ihr Attribut zeigen
  const n = S.nodes[id], m = model(), i = m.info[id], L = i.level, via = through(id), cls = classFor(L);
  const parentName = (() => { const p = i.path.filter(x => !isThrough(x)); return p.length ? S.nodes[p[p.length - 1]].name : "Charakter"; })();
  let h = topbar(`<button class="iconbtn" data-act="back" aria-label="Zurück">${ICON.back}</button>`);
  h += crumbs(id);
  h += `<div class="sheetcard dcard" style="--pc:${colorOf(id)}">
    <div class="dhead-top">${emblem(id, "lg")}<div style="min-width:0;flex:1"><div class="eyebrow">${esc(typeLabel(n, i))} · ${pct(i.share)} von ${esc(parentName)}</div><h2>${esc(n.name)}</h2>
      <div class="rankline">${clsBadge(L)}<span class="small muted">Klasse ${esc(cls[1])}</span></div></div>
      ${isFrozen(id) ? "" : `<button class="iconbtn" data-act="editnode" data-id="${esc(id)}" aria-label="Bearbeiten">${ICON.edit}</button>`}</div>
    <div class="lvlrow"><div class="bignum num"${lvStyle(L)}><small>LVL</small>${Math.floor(L)}</div><div class="lvlmeta">`;
  if (!i.group && (n.kind || "xp") === "xp") {
    const nxt = xpForLevel(lvHard(Math.floor(L) + 1)), cur = xpForLevel(lvHard(Math.floor(L)));   // 3.158: über 100 abnehmend
    h += `<div class="small muted num">${fmt(n.xp)} XP · noch ${fmt(nxt - (n.xp || 0))} bis Level ${Math.floor(L) + 1}</div>${bar(((n.xp || 0) - cur) / (nxt - cur), "xp seg")}`;
  } else h += `<div class="small muted num">${pct(frac(L))} bis Level ${Math.floor(L) + 1}</div>${bar(frac(L), "xp seg")}`;
  { const fl = typeof ordFullLevel === "function" ? ordFullLevel(id) : null; if (fl != null && fl - L >= 0.05) h += `<div class="small num" style="margin-top:6px">Ohne Unordnung Level <b>${fmt1(fl)}</b> <span class="muted">(jetzt ${fmt1(L)})</span></div>`; }   // 2.28
  h += `</div></div>`;
  if (isTrainNode(n)) h += trainBoxHtml(n);
  if (S.hprog && isHealthTalent(id)) h += hpBoxHtml(id);
  if (isHealthTalent(id) && typeof hOffLineHtml === "function") h += hOffLineHtml(id);   // entfernte Zeilen zurückholen (2.71)
  if (n.week) h += `<div><div class="small muted num">Wochenziel: ${fmt(i.week)} / ${fmt(n.week)} XP${i.group ? " (gewichtet)" : ""}</div>${bar(i.week / n.week, "thin xp")}</div>`;
  if (n.desc) h += `<div class="desc">${esc(n.desc)}</div>`;
  h += `</div>`;
  if (id === "fdd59cf2" || id === "stLebSum") h += ordStatusBox();   // Haus & Garten (1.76)
  if (typeof bonusBoxHtml === "function") h += bonusBoxHtml(id);   // Boni (2.58)

  if (i.group) {
    const kids = m.kids[via] || [], tw = kids.reduce((s, c) => s + effW(c), 0);
    const collapsed = via !== id, childLabel = isHealthTalent(id) ? "Messwerte · Form" : collapsed || i.depth > 0 ? "Skills" : "Talente";
    if (isFrozen(id)) h += `<section><div class="sechead"><h3>${childLabel}</h3><span class="small muted">Fest, nur Einträge</span></div>${typeof rampNote === "function" && rampNote(id) ? `<div class="small muted" style="margin:-4px 0 8px">⏳ ${rampNote(id)}</div>` : ""}`; else
    h += `<section><div class="sechead"><h3>${childLabel}</h3><span class="btnrow" style="gap:14px">${collapsed ? `<button class="link" data-act="addnode" data-parent="${esc(id)}">+ Talent</button>` : ""}<button class="link" data-act="addnode" data-parent="${esc(via)}">+ ${collapsed || i.depth > 0 ? "Skill" : "Talent"}</button></span></div>`;
    if (collapsed && !isFrozen(id)) h += `<p class="small muted" style="margin:-4px 0 10px">Enthält nur das Talent „${esc(S.nodes[via].name)}“, darum siehst du direkt seine Skills. <button class="link" style="font-size:13px" data-act="editnode" data-id="${esc(via)}">Talent bearbeiten</button></p>`;
    if (S.settings.normalize === false && Math.abs(tw - 100) > 0.5) h += `<p class="small" style="color:var(--warn)">Die Gewichte ergeben ${fmt1(tw)} % statt 100 %.</p>`;
    h += `<div class="list">${kids.map(c => nodeRow(c.id)).join("")}</div></section>`;
  } else if (isContainer(n)) {
    h += `<section><div class="sechead"><h3>${i.depth === 0 ? "Talente" : "Skills"}</h3></div><div class="empty">Hier ist noch nichts. Das Level ergibt sich aus den ${i.depth === 0 ? "Talenten" : "Skills"} darunter.<br><br><button class="btn primary" data-act="addnode" data-parent="${esc(id)}">${i.depth === 0 ? "Talent" : "Skill"} hinzufügen</button></div></section>`;
  } else if (typeof DEV !== "undefined" && id === DEV.node) {
    h += devPageHtml();   // Softwareanalyse (2.85)
  } else if (n.kind === "koerper") {
    h += koerperCardHtml();   // Körperwerte (2.65)
  } else if (n.kind === "wert") {
    h += `<section><div class="sechead"><h3>Messwert</h3></div><div class="sheetcard" style="gap:12px">
      <div class="kv"><div class="stat"><b class="num">${statAmt(n.cur)}</b><span>${n.est ? "Annahme" : "Aktuell"} ${esc(n.unit || "")}</span></div><div class="stat"><b class="num">${statAmt(refOf(n))}</b><span>${healthItem(id) ? "Form 0" : "Referenz = Lvl 30"}</span></div><div class="stat"><b class="num">${statAmt(goalOf(n))}</b><span>${healthItem(id) ? "Form 100" : "Ziel = Lvl 100"}</span></div></div>
      ${sparkline(n.hist || [])}
      ${typeof wertInfoHtml === "function" ? wertInfoHtml(id) : ""}
      ${typeof strapHtml === "function" ? strapHtml(id) : ""}
      ${inputForm(id) || `<form class="stepper" data-form="value" data-id="${esc(id)}"><input class="input num" id="val-${esc(id)}" inputmode="${isSec(n) ? "text" : "decimal"}" placeholder="${isSec(n) ? `Zeit, z. B. ${minSec(n.cur || 1800)}` : "Neuer Wert"}" aria-label="Neuer Messwert"><button class="btn primary" style="width:auto;font-size:15px" type="submit">Eintragen</button></form>`}
      <div class="erk small muted">${healthItem(id)?.curve === "sleep" ? "" : n.goal < n.ref ? "Niedriger ist besser (z. B. Zeit)." : "Höher ist besser."} ${healthItem(id) ? ({ concave: "Kurve mit abnehmendem Zuwachs: Form = 100 × (1 − (1 − Anteil)²). Halbes Ziel = Form 75, die ersten Schritte bringen am meisten.", linear: "Jeder Tag bzw. Prozentpunkt zählt gleich viel.", sleep: "Schlaf-Kurve: unter 5 h = 0, 6 h = 40, 7 h = 70, 7,5 h = 85, 9 h = 100 (Ideal), darüber fallend. Nacht ohne Eintrag zählt wie 6,3 h (Form 50), gezählt ab deinem ersten Schlafeintrag." }[healthItem(id).curve] || "") : n.scale === "log" ? "Log-Skala: Level = 30 + 70 × ln(Wert ÷ Referenz) ÷ ln(Ziel ÷ Referenz), jede Verdopplung zählt gleich viel." : "Level = 30 + 70 × Fortschritt von Referenz zu Ziel."}${grows(n) ? ` Referenz und Ziel steigen um ${fmt1(GROWTH.rate * 100)} % pro Jahr (Lohnwachstum), angepasst am Monatsersten.` : ""}${n.decay && n.decay.rate > 0 && S.settings.decay !== false ? ` Verfall: ${fmt1(n.decay.rate * 100)} % ${n.decay.mode === "rel" ? "des erreichten Fortschritts" : "der Spanne Referenz → Ziel"} pro Monat.${underAttr(id, KRAFT_ATTR) ? ` Er pausiert nur, wenn du genau diese Bewegung trainierst: ab ${KEEP_NODE_SETS} passenden harten Sätzen in ${KEEP_DAYS} Tagen kein Verfall, darunter anteilig.${KEEP_MAP[id] ? ` Zählt: ${Object.entries(KEEP_MAP[id]).map(([g, w]) => { const sg = setGroup(g); return sg ? `${sg[1]} ${esc(sg[2])}${w < 1 ? ` ×${fmtAmt(w)}` : ""}` : ""; }).filter(Boolean).join(" · ")}; ohne Gruppe ×${fmtAmt(KEEP_UNTAGGED)}.` : ""} Gerade: ${fmtAmt(Math.round(keepNodeSetsAt(keepGroupList(), id, Date.now()) * 10) / 10)} von ${KEEP_NODE_SETS} Sätzen${keepNodeShare(keepGroupList(), id, Date.now()) === 0 ? " · geschützt" : ""}.` : ""}` : ""}</div></div></section>${id === EQ_NODE && typeof equipHtml === "function" ? equipHtml() : ""}`;
  } else if (n.kind === "quest") {
    h += questBlock(n, true);
  } else {
    const linked = Object.values(S.tasks).filter(t => t.links.some(l => l.node === id));
    if (n.decay && n.decay.rate > 0 && S.settings.decay !== false) h += `<p class="small muted">Verfall: ${fmt1(n.decay.rate * 100)} % ${n.decay.mode === "rel" ? "des Stands" : "von 1 Mio. XP"} pro Monat${n.decay.mode === "rel" ? "" : ` (≈ ${fmt(n.decay.rate * MAX_XP / MONTH_DAYS)} XP pro Tag)`}.</p>`;
    if (i.depth === 0) h += `<p class="small muted">Dieses Attribut hat noch keine Talente. <button class="link" style="font-size:13px" data-act="addnode" data-parent="${esc(id)}">+ Talent</button></p>`;
    h += `<section><div class="sechead"><h3>Aufgaben</h3><button class="link" data-act="newtask" data-node="${esc(id)}">+ Aufgabe</button></div><div class="list">`;
    h += linked.length ? linked.map(t => { const l = t.links.find(l => l.node === id); return taskRow(t, `${isTrainLink(l) ? `zählt als ${l.sf === 1 ? "1 Satz" : fmtAmt(l.sf) + " Satz"} · Trainingsreiz` : `${fmtAmt(l.xp)} XP pro ${esc(t.unit || "Einheit")} · ${pct(l.xp * l.units / MAX_XP)} Anteil`}<br>${t.limit ? `${fmtAmt(t.count)} / ${fmtAmt(t.limit)} ${esc(t.unit || "")} erledigt` : `${fmtAmt(t.count)} ${esc(t.unit || "")} erledigt`}`); }).join("") : `<div class="empty">Noch keine Aufgabe verknüpft. Verknüpfe eine Aufgabe, damit dieser Skill durch Erledigen wächst.</div>`;
    h += `</div></section>`;
  }
  return h;
}

/* Große Zahlen in den drei Kacheln (2.26): ab 10.000 ohne Nachkommastellen, ab 7 Zeichen kleiner, damit nichts abgeschnitten wird */
const statAmt = v => { const t = v != null && Math.abs(+v) >= 10000 ? fmt(+v) : fmtAmt(v); return t.length > 6 ? `<span style="font-size:${t.length > 8 ? 15 : 18}px">${t}</span>` : t; };
/* Eingabe aus echten Angaben (Freiheit): Felder in €, Liter, kWh bzw. Arbeitsvertrag */
function inputForm(id) {
  if (id === "49ace320") {
    const c = workCfg();
    return `<form data-form="fin" data-id="${esc(id)}" style="display:grid;gap:12px">
      <div class="grid2"><div class="field"><label for="fk-hours">Wochenstunden laut Vertrag</label><input class="input num" id="fk-hours" data-fk="hours" inputmode="decimal" value="${esc(fmtAmt(c.hours))}"></div>
      <div class="field"><label for="fk-commute">Arbeitsweg pro Bürotag (h)</label><input class="input num" id="fk-commute" data-fk="commute" inputmode="decimal" value="${esc(fmtAmt(c.commute))}"></div></div>
      <label class="switch"><span><b>Home Office</b><br><span class="erk small muted">Kein Arbeitsweg. Mehrarbeit trägst du als Aufgabe ein.</span></span><input type="checkbox" id="fk-ho" ${c.ho ? "checked" : ""}></label>
      <button class="btn primary" type="submit">Eintragen</button></form>`;
  }
  if (healthItem(id)) return healthSourceHtml(id);
  const d = INPUTS[id]; if (!d) return "";
  const f = finCfg(), auto = k => ((k === "restschuld" || k === "rate") && typeof loansOn === "function" && loansOn()) || (k === "ausstattung" && typeof equipOn === "function" && equipOn());   // 2.26: Restschuld aus den Krediten, 2.27: Ausstattung aus der Checkliste
  if (d.fields.every(([k]) => auto(k))) return `<div class="small muted" style="margin-bottom:8px">Berechnung: ${esc(d.how(f))} = <b>${fmtAmt(+f.restschuld || 0)} €</b></div>${loanBoxHtml()}`;
  return `<form data-form="fin" data-id="${esc(id)}" style="display:grid;gap:12px">
    <div class="grid2">${d.fields.map(([k, label, unit]) => auto(k) ? `<div class="field"><label for="fk-${k}">${esc(label)} (${esc(unit)})</label><input class="input num" id="fk-${k}" value="${esc(fmtAmt(k === "rate" ? finRate(f) : f[k]))}" readonly aria-readonly="true" style="opacity:.75"><span class="hint">${k === "ausstattung" ? "aus der Checkliste unten" : "automatisch aus den Krediten"}</span></div>` : `<div class="field"><label for="fk-${k}">${esc(label)} (${esc(unit)})</label><input class="input num" id="fk-${k}" data-fk="${k}" inputmode="decimal" value="${esc(fmtAmt(f[k]))}"></div>`).join("")}</div>
    <div class="small muted">Berechnung: ${esc(d.how(f))} = <b>${fmtAmt(Math.round(d.calc(f) * 10) / 10)}</b></div>${d.note ? `<div class="small muted">${esc(d.note(f))}</div>` : ""}
    <button class="btn primary" type="submit">Eintragen</button></form>${id === "stLebSum" && typeof carUpgradeHtml === "function" ? carUpgradeHtml() : ""}`;
}

function sparkline(hist) {
  if (hist.length < 2) return `<div class="small muted">Verlauf erscheint ab dem zweiten Messwert.</div>`;
  const W = 300, H = 56, xs = hist.map(p => p[0]), ys = hist.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const px = t => 4 + (x1 > x0 ? (t - x0) / (x1 - x0) : 0.5) * (W - 8), py = v => H - 6 - (y1 > y0 ? (v - y0) / (y1 - y0) : 0.5) * (H - 12);
  const pts = hist.map(p => `${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join(" ");
  const last = hist[hist.length - 1];
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Verlauf der Messwerte"><polyline points="${pts}" fill="none" stroke="var(--gold)" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${px(last[0])}" cy="${py(last[1])}" r="3.5" fill="var(--gold)"/></svg>`;
}

function questBlock(n, detail) {
  const q = questProgress(n), reqs = n.reqs || [];
  let h = `<section><div class="sechead"><h3>${detail ? "Anforderungen" : esc(n.name)}</h3>${detail ? `<button class="link" data-act="editnode" data-id="${esc(n.id)}">Bearbeiten</button>` : `<button class="link" data-act="open" data-id="${esc(n.id)}" data-tab="held">Öffnen</button>`}</div><div class="sheetcard" style="gap:10px">`;
  h += `<div class="small muted">${n.start || n.end ? `Zeitraum ${n.start ? fmtDate(n.start) : "…"} – ${n.end ? fmtDate(n.end) : "offen"} · ` : ""}${pct(q)} erfüllt${!detail ? " · " + esc(nodePath(n.id)) : ""}</div>${bar(q)}`;
  h += reqs.length ? reqs.map(r => { const t = S.tasks[r.task]; return `<div style="display:grid;gap:4px"><div style="display:flex;justify-content:space-between;gap:8px;font-size:14px"><span style="min-width:0;overflow-wrap:anywhere">${esc(t ? t.name : "Gelöschte Aufgabe")}</span><span class="num muted" style="flex:none">${fmtAmt(r.done || 0)} / ${fmtAmt(r.target)} ${esc(t?.unit || "")}</span></div>${bar((r.done || 0) / r.target, "thin")}</div>`; }).join("") : `<div class="small muted">Noch keine Anforderungen. Füge über „Bearbeiten“ Aufgaben mit Zielmenge hinzu.</div>`;
  return h + `</div></section>`;
}
