/* ========== 3.183 Lategame-Belohnungen für Turniersiege (Pauls Wunsch, 27.12.2026) ==========
   Anlass: Jeder Turniersieg macht ab „Meister“ alle Gegner dauerhaft stärker (Meister-Stern +1). Gold allein gleicht das irgendwann nicht mehr aus.
   1. Meister-Erfahrung (+0,5 Kampfwert je Stern) – 3.185 auf Pauls Wunsch wieder entfernt: Mit allen Boni zusammen wurden Siege kaum noch schwerer.
   2. Relikte: Für jeden Turniersieg wählst du eins aus drei zufälligen (nicht kaufbar). Höchstens 3 ausgerüstet, gleiche Relikte steigen bis Stufe 3.
      Sie wirken wie Ausrüstung voll im Kampf (über gearSk) und zählen ins Duelllevel.
   3. Fähigkeitspunkte: je Turniersieg +10 in den freien Topf (skPoints).
   4. Siegesserie: jeder Sieg in Folge +10 % Siegprämie (2. Sieg in Folge +10 %, 3. +20 % …), Seriensieger-Titel in der Ruhmeshalle.
   5. Prestige: ab Meister ★5 / ★10 / ★20 Titel und goldener Rahmen ums Profilbild, auch in der Ruhmeshalle. Kein Kampfvorteil. */
const ARENA = { skWin: 10, streak: 0.1, relEq: 3, relMax: 3, relLastHp: 0.15 };
const PREST = [[20, "Unsterblicher Champion", 3], [10, "Legende der Arena", 2], [5, "Großmeister", 1]];
const prestOf = st => PREST.find(x => st >= x[0]) || null;
const prestNow = () => (S ? prestOf(tourStarsOf(tourWinsNow())) : null);
const arenaSkPts = () => ARENA.skWin * tourWinsNow();
const prestCls = () => { const p = prestNow(); return p ? ` prest${p[2]}` : ""; };

/* Relikte – 3.185 halbiert, 3.186 auf 80 % der Werte von 3.183 (Pauls Entscheidung nach Rechnung). Drei Relikte auf Stufe 3 brachten in 3.183 zusammen +37 Prozentpunkte
   (≈ 7–8 Gegner-Level). Ein Turniersieg macht die Gegner +1 Level (−7 Prozentpunkte im engen Kampf) – die Relikte gleichen davon nur einen Teil aus. */
const RELICS = [
  { id: "sturm", ic: "⚡", name: "Sturmband", k: "ini", v: 0.16, t: v => `+${fmt1(v * 100)} % Chance auf den ersten Schlag` },
  { id: "nebel", ic: "🌫", name: "Nebelschleier", k: "decoy", v: 0.048, t: v => `${fmt1(v * 100)} % der gegnerischen Treffer gehen ins Leere` },
  { id: "spiegel", ic: "🪞", name: "Spiegelscherbe", k: "dfb", v: 0.056, t: v => `${fmt1(v * 100)} % der Angriffe wehrst du mit deinem besten Wert ab, höchstens ${DUEL2_P.ana} Level über dem passenden` },
  { id: "karte", ic: "🗺", name: "Kriegskarte", k: "tac", v: 0.064, t: v => `+${fmt1(v * 100)} Prozentpunkte Taktik` },
  { id: "schuppe", ic: "🐉", name: "Drachenschuppe", k: "haut", v: 0.048, t: v => `${fmt1(v * 100)} % weniger Schaden` },
  { id: "henker", ic: "🗡", name: "Henkersklinge", k: "ko", v: 0.016, t: v => `${fmt1(v * 100)} % je Treffer sofort K.o.` },
  { id: "konter", ic: "🔁", name: "Konterring", k: "counter", v: 0.08, t: v => `${fmt1(v * 100)} % Konter nach gegnerischem Treffer` },
  { id: "wind", ic: "💨", name: "Windschritt", k: "extra", v: 0.08, t: v => `${fmt1(v * 100)} % Chance nachzusetzen` },
  { id: "phoenix", ic: "🔥", name: "Phönixfeder", k: "last", v: 0.16, t: v => `${fmt1(v * 100)} % Chance, einen K.o. mit 15 % Lebenspunkten zu überstehen` },
  { id: "falke", ic: "🎯", name: "Falkenauge", k: "crit", v: 0.056, t: v => `+${fmt1(v * 100)} Prozentpunkte Volltreffer` },
  { id: "leben", ic: "💎", name: "Lebensstein", k: "hpA", v: 3.2, t: v => `+${fmt1(v * (duelVer() === 2 ? DUEL2_P.gh : 1))} Lebenspunkte` },
  { id: "klinge", ic: "⚔", name: "Meisterklinge", k: "dmgA", v: 0.8, t: v => `+${fmt1(v * (duelVer() === 2 ? DUEL2_P.gd : 1))} Schaden je Treffer` },
  { id: "feder", ic: "🪶", name: "Leichte Feder", k: "agiA", v: 3.2, t: v => `+${fmt1(v)} Tempo` }
];
const relDef = id => RELICS.find(r => r.id === id);
const relState = () => { S.relic = S.relic || { own: {}, eq: [], pend: [] }; const R = S.relic; R.own = R.own || {}; R.eq = (R.eq || []).filter(id => R.own[id]); R.pend = R.pend || []; return R; };
const relLv = id => (S && S.relic && S.relic.own && S.relic.own[id]) || 0;
/* Kampfwirkung der ausgerüsteten Relikte (eq: Liste der ausgerüsteten; ohne Angabe die echten) */
function relicSk(eq, own) {
  const R = S && S.relic; eq = eq || (R && R.eq) || []; own = own || (R && R.own) || {}; let out = null;
  for (const id of eq) { const d = relDef(id), lv = own[id] || 0; if (!d || !lv) continue; out = out || {}; out[d.k] = (out[d.k] || 0) + d.v * lv; if (d.k === "last") out.lastHp = ARENA.relLastHp; if (d.k === "dfb") out.dfbG = 1; }   // dfbG: gleiche Grenze wie Analyse (3.235)
  return out;
}
/* Drei zufällige Relikte zur Auswahl (fest je Sieg), nur solche unter Stufe 3 */
function relOffer(seed) {
  const R = relState(), open = RELICS.filter(r => (R.own[r.id] || 0) < ARENA.relMax);
  return open.map(r => [r.id, tourHash("rel", seed, r.id)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]);
}
function relGrant(seed) { const R = relState(), o = relOffer(seed); if (o.length) R.pend.push(o); return o.length; }
function relPick(i, id) {
  const R = relState(), o = R.pend[i]; if (!o || !o.includes(id)) return "Diese Auswahl gibt es nicht mehr.";
  R.own[id] = Math.min(ARENA.relMax, (R.own[id] || 0) + 1); R.pend.splice(i, 1);
  if (!R.eq.includes(id) && R.eq.length < ARENA.relEq) R.eq.push(id);
  touch(); saveState(); return null;
}
function relToggle(id) {
  const R = relState(); if (!R.own[id]) return "Noch nicht gefunden.";
  if (R.eq.includes(id)) R.eq = R.eq.filter(x => x !== id); else { if (R.eq.length >= ARENA.relEq) return `Höchstens ${ARENA.relEq} Relikte gleichzeitig – nimm erst eins ab.`; R.eq.push(id); }
  touch(); saveState(); return null;
}
/* Siegchance-Wirkung eines Relikts im engen Kampf (wie die Ausrüstung: voll, gegen gleich starke Gegner) */
let relOddsMem = { k: "", v: {} };
function relOdds(id, lv) {
  const d = relDef(id); if (!d || !lv) return 0; const A = tourMyVec(), k = `${ver}|${A.map(x => Math.round(x)).join(",")}`; if (relOddsMem.k !== k) relOddsMem = { k, v: {} };
  const key = id + lv; if (relOddsMem.v[key] != null) return relOddsMem.v[key];
  const K = duelF(A), run = sp => { let w = 0, n = 0; skRefProfs().forEach((pr, j) => { const B = duelFit(pr, K, 200), rnd = duelRng(7919 * (j + 1) + 3); for (let i = 0; i < 60; i++) { if (duelFight(A, B, rnd, null, sp || undefined)) w++; n++; } }); return w / n; };
  const sp = { [d.k]: d.v * lv }; if (d.k === "last") sp.lastHp = ARENA.relLastHp; if (d.k === "dfb") sp.dfbG = 1;
  return (relOddsMem.v[key] = run(sp) - run(null));
}
function relicHtml() {
  if (!S || !tourWinsNow() && !(S.relic && Object.keys(S.relic.own || {}).length)) return `<section><div class="sechead"><h3>🏺 Relikte</h3><span class="small muted">nur durch Turniersiege</span></div><div class="erk sheetcard small muted">Für jeden Turniersieg wählst du ein Relikt aus drei zufälligen – nicht kaufbar. Bis zu ${ARENA.relEq} wirken gleichzeitig voll im Kampf, gleiche Relikte steigen bis Stufe ${ARENA.relMax}.</div></section>`;
  const R = relState(); let h = `<section><div class="sechead"><h3>🏺 Relikte</h3><span class="small muted">${R.eq.length} von ${ARENA.relEq} ausgerüstet · nur durch Turniersiege</span></div>`;
  R.pend.forEach((o, i) => { h += `<div class="sheetcard goldcard" style="gap:8px"><b>🏆 Relikt für deinen Turniersieg – wähle eins</b><div class="relgrid">${o.map(id => { const d = relDef(id), lv = (R.own[id] || 0) + 1;
    return `<button class="relbtn" data-act="relpick" data-id="${i}:${id}"><span class="relic">${d.ic}</span><b>${esc(d.name)}${lv > 1 ? ` · Stufe ${lv}` : ""}</b><span class="small muted">${esc(d.t(d.v * lv))}</span></button>`; }).join("")}</div></div>`; });
  const own = RELICS.filter(d => R.own[d.id]);
  if (own.length) h += `<div class="list">${own.map(d => { const lv = R.own[d.id], on = R.eq.includes(d.id), g = relOdds(d.id, lv);
    return `<div class="task reward"><div class="main"><div class="title">${d.ic} ${esc(d.name)} <span class="small muted">Stufe ${lv}/${ARENA.relMax}</span></div><div class="sub">${esc(d.t(d.v * lv))} · enger Kampf <span class="num" style="color:var(--ok)">${oddsTxt(g * 100)}</span></div></div>
      <button class="btn${on ? "" : " gold"}" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="reltoggle" data-id="${d.id}"${!on && R.eq.length >= ARENA.relEq ? " disabled" : ""}>${on ? "Ablegen" : "Anlegen"}</button></div>`; }).join("")}</div>`;
  return h + `</section>`;
}
/* Ruhmeshalle-Kopf: Prestige-Titel und Seriensieger */
function arenaHallHead() {
  const p = prestNow(), sb = (S && S.tourStreakBest) || 0, sc = (S && S.tourStreak) || 0, st = tourStarsOf(tourWinsNow()), nx = PREST.slice().reverse().find(x => st < x[0]);
  const a = [p ? `<b style="color:#F2C14E">👑 ${esc(p[1])}</b>` : "", sb >= 2 ? `<b style="color:#FF8A3D">🔥 Seriensieger ×${sb}</b>${sc >= 2 && sc < sb ? ` <span class="muted">(läuft: ×${sc})</span>` : sc >= 2 ? ` <span class="muted">(läuft)</span>` : ""}` : ""].filter(Boolean);
  return (a.length || nx ? `<div class="small" style="margin:8px 0 0">${a.join(" · ")}${nx ? `${a.length ? " · " : ""}<span class="muted">nächster Titel: ${esc(nx[1])} ab Meister ★${nx[0]}</span>` : ""}</div>` : "") + (typeof wdHallLine === "function" ? wdHallLine() : "") + (typeof raidHallLine === "function" ? raidHallLine() : "");   // 3.203, 3.204
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id || "";
  if (a === "relpick") { const [i, rid] = id.split(":"); const d = relDef(rid); if (!armed(b, `${d ? d.name : "Relikt"} wählen?`)) return; const err = relPick(+i, rid); if (err) { toast(esc(err)); return; } render(); toast(`🏺 ${d.ic} ${esc(d.name)} · Stufe ${relLv(rid)}${S.relic.eq.includes(rid) ? " · ausgerüstet" : ""}`); }
  else if (a === "reltoggle") { const err = relToggle(id); if (err) { toast(esc(err)); return; } render(); }
});
