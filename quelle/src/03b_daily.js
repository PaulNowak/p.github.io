/* ========== Tägliche Aufgaben (Dailies) mit Bonus ==========
   Plan pro Aufgabe: t.daily = { "0": Ziel Mo, "2": Ziel Mi, … } (Wochentag Mo = 0).
   Wird das Tagesziel erreicht, gibt es Bonus-XP auf dieselben Skills. Sind alle Dailies des Tages erfüllt,
   kommt der Bonus „Perfekter Tag“ dazu. Jeder perfekte Tag in Folge erhöht beide Boni (Serie).
   Boni sind eigene Verlaufseinträge (k: "bonus") und verschwinden automatisch, wenn ihre Bedingung entfällt. */
const WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const wdOf = t => (new Date(t).getDay() + 6) % 7;
const DAILY_DEFAULTS = { on: true, bonus: 25, perfect: 25, streakStep: 5, streakMax: 50 };
const dailyCfg = () => Object.assign({}, DAILY_DEFAULTS, (S && S.settings.daily) || {});
const isDaily = t => !!(t && t.daily && Object.keys(t.daily).length);
const dailyTarget = (t, day) => (isDaily(t) && t.daily[wdOf(day)] != null ? +t.daily[wdOf(day)] : null);
const dailiesOn = day => Object.values(S.tasks).filter(t => dailyTarget(t, day) != null);
const dailyDaysLabel = t => { const ks = Object.keys(t.daily || {}).map(Number).sort(); if (ks.length === 7) return "Jeden Tag"; if (ks.join() === "0,1,2,3,4") return "Mo–Fr"; if (ks.join() === "5,6") return "Wochenende"; return ks.map(k => WD[k]).join(" "); };

function dayAmount(taskId, day) {
  const d0 = dayStart(day), d1 = d0 + DAY; let s = 0;
  for (const e of LOGS[monthKey(d0)] || []) if (e.k === "task" && !e.his && e.task === taskId && e.t >= d0 && e.t < d1) s += e.a;
  return s;
}
const dailyDone = (t, day) => { const g = dailyTarget(t, day); return g != null && dayAmount(t.id, day) >= g - 1e-9; };
function perfectDay(day) { const ds = dailiesOn(day); return ds.length > 0 && ds.every(t => dailyDone(t, day)); }
function firstLogDay() { const ks = Object.keys(LOGS).filter(k => (LOGS[k] || []).length).sort(); return ks.length ? new Date(ks[0] + "-01T00:00").getTime() : Infinity; }
/* Perfekte Tage in Folge vor „day“. Tage ohne geplante Dailies werden übersprungen und brechen die Serie nicht. */
function dailyStreak(day) {
  const first = firstLogDay(); let d = dayStart(day) - DAY, n = 0;
  for (let k = 0; k < 400 && d >= first; k++, d -= DAY) { if (!dailiesOn(d).length) continue; if (!perfectDay(d)) break; n++; }
  return n;
}
const streakExtra = day => { const c = dailyCfg(); return Math.min(c.streakMax, dailyStreak(day) * c.streakStep); };

/* XP-Anteile einer Aufgabe auf ihre Skills, mit Faktor */
function linkParts(t, amount, factor) {
  const m = model(), out = [];
  for (const l of t.links || []) {
    const n = S.nodes[l.node];
    if (!n || (m.kids[n.id] || []).length || (n.kind || "xp") !== "xp") continue;
    const g = Math.round(amount * linkXpPerUnit(l) * factor * 100) / 100;
    if (g) out.push([n.id, g]);
  }
  return out;
}
const sumX = x => (x || []).reduce((s, v) => s + v[1], 0);
function revertXp(e) { for (const [nid, g] of e.x || []) { const n = S.nodes[nid]; if (n) n.xp = Math.max(0, (n.xp || 0) - g); } }

/* Boni eines Tages abgleichen: fehlende vergeben, ungültige zurücknehmen. Gibt neu vergebene Boni zurück. */
function syncBonuses(time) {
  if (!S) return [];
  const d0 = dayStart(time), mk = monthKey(d0), list = (LOGS[mk] = LOGS[mk] || []), cfg = dailyCfg(), added = [];
  let changed = false;
  for (const e of list.filter(e => e.k === "bonus" && e.day === d0)) {
    const t = S.tasks[e.task];
    const valid = e.kind === "daily" ? !!t && dailyDone(t, d0) : perfectDay(d0);
    if (!valid) { revertXp(e); if (typeof chestRevertArt === "function") { for (const c of e.ch || []) chestRevertArt(c); UNDO_BONUS_CH += (e.ch || []).length + revokeChestsOf(e.id).length; } list.splice(list.indexOf(e), 1); changed = true; }   // 2.59: Truhen des Bonus mit zurück
  }
  if (cfg.on) {
    const ds = dailiesOn(d0);
    if (ds.length) {
      const extra = streakExtra(d0), t0 = Math.min(Math.max(time, d0), d0 + DAY - 1);
      const has = (kind, tid) => list.some(e => e.k === "bonus" && e.day === d0 && e.kind === kind && (kind !== "daily" || e.task === tid));
      const give = (kind, t, x, pct) => {
        for (const [nid, g] of x) S.nodes[nid].xp = (S.nodes[nid].xp || 0) + g;
        const e = { id: uid(), t: t0, k: "bonus", kind, task: t ? t.id : null, day: d0, pct, x, target: t ? dailyTarget(t, d0) : null, name: kind === "daily" ? t.name : "Perfekter Tag" };
        rewardBonus(e);   // Gold, beim perfekten Tag zusätzlich eine seltene Truhe
        list.push(e); added.push(e); changed = true;
      };
      for (const t of ds) if (dailyDone(t, d0) && !has("daily", t.id)) { const pct = cfg.bonus + extra, x = linkParts(t, dailyTarget(t, d0), pct / 100); if (x.length) give("daily", t, x, pct); }
      if (ds.every(t => dailyDone(t, d0)) && !has("perfect")) {
        const pct = cfg.perfect + extra, agg = {};
        for (const t of ds) for (const [nid, g] of linkParts(t, dailyTarget(t, d0), pct / 100)) agg[nid] = Math.round(((agg[nid] || 0) + g) * 100) / 100;
        const x = Object.entries(agg); if (x.length) give("perfect", null, x, pct);
      }
    }
  }
  if (changed) { saveState(); saveLog(mk); }
  return added;
}


/* ---------- Editor: Wochentage und Tagesziele ---------- */
function dailyEditor(t) {
  const d = t.daily || {}, b = dailyCfg().bonus;
  return `<div class="field"><span class="lbl">Täglich planen (Tagesziel je Wochentag)</span>
    <div class="wdgrid">${WD.map((w, k) => { const on = d[k] != null; return `<div class="wdcol"><button type="button" class="wdbtn" data-act="wdtoggle" data-k="${k}" aria-pressed="${on}">${w}</button><input class="input num wdin" id="te-wd-${k}" inputmode="decimal" placeholder="–" value="${on ? esc(fmtAmt(d[k])) : ""}" ${on ? "" : "disabled"} aria-label="Tagesziel ${w}"></div>`; }).join("")}</div>
    <div class="btnrow" style="gap:14px"><button type="button" class="link" data-act="wdpreset" data-p="all">Jeden Tag</button><button type="button" class="link" data-act="wdpreset" data-p="work">Mo–Fr</button><button type="button" class="link" data-act="wdpreset" data-p="none">Nicht täglich</button></div>
    <span class="erk hint">Erreichst du das Tagesziel, gibt es ${b} % Bonus-XP (plus Serienbonus). Geplante Aufgaben erscheinen unter Erledigen oben bei „Heute“.</span></div>`;
}
function readDaily(step) {
  const out = {};
  for (let k = 0; k < 7; k++) {
    const btn = document.querySelector(`[data-act="wdtoggle"][data-k="${k}"]`);
    if (btn && btn.getAttribute("aria-pressed") === "true") { const v = parseNum($("#te-wd-" + k).value); out[k] = v > 0 ? v : step; }
  }
  return Object.keys(out).length ? out : null;
}
function wdSet(k, on) {
  const btn = document.querySelector(`[data-act="wdtoggle"][data-k="${k}"]`), inp = $("#te-wd-" + k); if (!btn) return;
  btn.setAttribute("aria-pressed", on); inp.disabled = !on;
  if (on && !inp.value) { const other = [...document.querySelectorAll(".wdin")].find(x => !x.disabled && x.value); inp.value = other ? other.value : ($("#te-step")?.value || "1"); }
  if (!on) inp.value = "";
}

