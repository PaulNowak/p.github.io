/* ========== 3.221 Tab „Arena“ (Pauls Wunsch, 29.12.2026) ==========
   „Erledigen ist ziemlich voll geworden und so richtig passt das mit den Raids und Wochenduellen auch nicht dort hin … neu strukturieren, sodass es
   übersichtlich und sinnhaft ist“. Neue Aufteilung:
   - Held: wer du bist – Profil, Attribute, Entwicklung (Fähigkeiten, Muskelaufbau, Historie), Bonus-Attribut.
   - Erledigen: was du heute tust – Tägliche Quest, Wochenrückblick, nächster Schritt, Tagesziele, Messungen, Bereiche. Von der Arena nur eine Kurzübersicht.
   - Arena (neu): wie du kämpfst – Rang, Rangliste, Turnier, Wochenduell, Raid, Pokédex, Simulation.
   - Haus und Schatz unverändert.
   Die Ticks (Turnier, Wochenduell, Raid) laufen auch über die Kurzübersicht in Erledigen, damit Ergebnisse ohne Besuch der Arena gebucht werden. */
const ARENA_SUB = ["rank", "tour", "sim"];
/* offene Entscheidung: Wochenduell-Herausforderer noch nicht gewählt (bis Dienstag 23:59) */
function arenaTodo(now = Date.now()) { try { const c = S && S.wd && S.wd.cur; return c && !c.pick && !c.res && (!c.offers || c.offers.length) && now <= wdDeadline(c.ws) ? 1 : 0; } catch (e) { return 0; } }
function arenaTodayHtml() {
  if (!S || !S.createdAt) return ""; const rows = [];
  try { const t = typeof tourTileTxt === "function" ? tourTileTxt() : ""; if (t) rows.push(["⚔️", "Turnier", t]); } catch (e) { console.error(e); }
  try { const w = typeof wdTeaser === "function" ? wdTeaser() : null; if (w) rows.push(["🗡️", "Wochenduell", w.tx, w.todo]); } catch (e) { console.error(e); }
  try { const r = typeof raidTeaser === "function" ? raidTeaser() : null; if (r) rows.push(["🐉", "Raid", r.tx, r.todo]); } catch (e) { console.error(e); }
  try { const u = typeof uebTeaser === "function" ? uebTeaser() : null; if (u) rows.push(["★", "Überwindung", u.tx, u.todo, `data-act="logsheet" data-id="${esc(S.ba.task)}"`]); } catch (e) { console.error(e); }   // 3.236: tippen trägt ein
  if (!rows.length) return "";
  return `<section class="sheetcard" style="gap:2px;padding-top:12px;padding-bottom:10px"><div class="eyebrow" style="margin-bottom:4px">Arena</div>${rows.map(([ic, n, tx, todo, act]) => `<button type="button" ${act || 'data-act="tab" data-tab="arena"'} style="display:flex;align-items:center;gap:10px;width:100%;padding:7px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;border-top:1px solid var(--line)"><span style="font-size:18px;flex:none;width:24px;text-align:center">${ic}</span><span class="small" style="flex:1;min-width:0"><b>${n}</b> <span class="${todo ? "" : "muted"}" style="${todo ? "color:var(--gold)" : ""}">${esc(tx)}</span></span><span class="muted" style="flex:none">›</span></button>`).join("")}</section>`;
}
function viewArena() {
  let h = topbar(`<h2>Arena</h2>`);
  try {
    const B = rankBoard(), me = B.find(x => x.me), tr = me ? tierOf(me.L) : null, tt = typeof tourTileTxt === "function" ? tourTileTxt() : "", nC = typeof raidCaught === "function" ? raidCaught().length : 0;
    const b = (act, ic, name, sub) => `<button ${act}><span class="ti" aria-hidden="true">${ICON[ic] || `<span style="font-size:20px;line-height:22px">${ic}</span>`}</span><b>${name}</b><span class="muted num">${esc(sub)}</span></button>`, tab = k => `data-act="tab" data-tab="${k}"`;
    let form = "";   // 3.247: Duellform direkt in der Übersicht, Antippen öffnet das Turnier
    if (tt) try { const f = tourFormNow(), up = !tr || f.rk[0] !== tr[0]; form = `<button type="button" id="arena-form" data-act="touropen" class="small" style="display:block;width:100%;border:0;background:none;color:inherit;font:inherit;font-size:14px;text-align:left;padding:0 10px 8px"><span class="muted">Duellform</span> <b class="num">${fmt(f.w.W * 100)} %</b> <span class="muted">· im Turnier</span> <b class="num">${fmt1(f.Dl)}</b>${up ? ` <b style="color:${f.rk[1]}">${f.rk[0]}</b>` : ""}${f.bo.ueb ? ` ${uebChip(f.bo.ueb)}` : ""}</button>`; } catch (e) { console.error(e); }   // 3.248 (Paul): Rang und „Duelllevel“ stehen schon darüber; Rang hier nur, wenn die Form ihn ändert
    h += `<div class="heldnav" style="margin:0 0 14px"><div class="navgrp" role="group" aria-label="Wettkampf"><div class="eyebrow">${tr ? `<span style="color:${tr[1]}">${esc(tr[0])}</span> · Duelllevel ${fmt1(me.L)}` : "Wettkampf"}</div>${form}<div class="navrow">
      ${b(tab("rank"), "rank", "Rangliste", me ? `#${me.pos} von ${B.length}` : "Ligen")}${tt ? b('data-act="touropen"', "tour", "Turnier", tt.replace(/^(Gruppe .+ · )Platz /, "$1#")) : ""}${b('data-act="raiddex"', "📕", "Pokédex", `${nC} gefangen`)}${b(tab("sim"), "sim", "Simulation", "Was wäre, wenn")}</div></div></div>`;
  } catch (e) { console.error(e); }
  h += (typeof tourCardHtml === "function" ? tourCardHtml() : "") + (typeof wdCardHtml === "function" ? wdCardHtml() : "") + (typeof raidCardHtml === "function" ? raidCardHtml() : "");
  return h;
}
