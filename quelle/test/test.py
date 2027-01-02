#!/usr/bin/env python3
"""Testpaket für Grind. Vor jedem Update laufen lassen:

  cd quelle && python3 build.py && python3 test/test.py          alles (einige Minuten)
  python3 test/test.py schnell                                   ohne Monatslauf
  python3 test/test.py rage muster                               nur diese Prüfungen

Neue Prüfung: Funktion t_name() schreiben, mit ok(bedingung, "Text") prüfen. Behobene Fehler bekommen hier eine Prüfung, damit sie nicht wiederkommen."""
import re, sys, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from grindtest import App, ROOT

BAD = []; COUNT = 0
def ok(c, txt, info=""):
    global COUNT; COUNT += 1
    if not c: BAD.append(txt); print(f"   ✗ {txt}" + (f"\n       {str(info)[:600]}" if info not in ("", None) else ""))
    return bool(c)
def clean(a, was):
    ok(not a.errs, f"{was}: keine Fehler", a.errs[:4]); L = a.silent(); ok(not L, f"{was}: nichts verschluckt", L[:4])

TABS = ["held", "tasks", "arena", "haus", "loot", "hist", "log", "muster", "tour", "rank", "skills", "sim", "muskel", "saga", "bonus"]
CHARS = ["unternehmer", "kraftsportler", "laeufer", "familienvater", "student", "aussteiger"]
SEE = """([tabs, deep]) => { const bad = [], see = n => { const v = document.querySelector("#view"), W = innerWidth, tx = v.innerText;
    const m = tx.match(/.{0,30}(undefined|NaN|\\[object |Infinity).{0,30}/); if (m) bad.push(n + ": Text „" + m[0].replace(/\\n/g, " ") + "“"); if (v.innerHTML.length < 200) bad.push(n + ": leer");
    if (document.documentElement.scrollWidth > W + 1) bad.push(n + ": breiter als der Bildschirm"); };
  for (const t of tabs) { UI.tab = t; UI.stack = []; render(); see(t); }
  if (deep) { for (const id in S.nodes) { UI.tab = "held"; UI.stack = [id]; render(); see("Seite " + S.nodes[id].name); } UI.stack = []; UI.tab = "held"; render(); }
  return bad; }"""
SHEETS = """() => { const bad = [], run = (n, f) => { try { f(); } catch (e) { bad.push(n + ": " + e.message); return; } const s = document.querySelector(".sheet"); if (s) { const m = s.innerText.match(/.{0,30}(undefined|NaN|\\[object ).{0,30}/); if (m) bad.push(n + ": Text „" + m[0].replace(/\\n/g, " ") + "“"); if (s.scrollWidth > s.clientWidth + 1) bad.push(n + ": zu breit"); } try { closeSheet(); } catch (e) {} };
  for (const id in S.nodes) run("Knoten " + id, () => openNodeEditor(id)); for (const id in S.tasks) { run("Aufgabe " + id, () => openTaskEditor(id)); run("Eintrag " + id, () => openLogSheet(id)); }
  for (const r of RIVALS.filter((x, i) => i % 9 === 0)) run("Duell " + r[0], () => openDuel(r[0])); for (const s of SKILLS) run("Ränge " + s.id, () => openSkRanks(s.id));
  run("Einstellungen", () => openSettings()); run("Status", openStatus); run("Quest", openDq); run("Prüfungen", openJob); run("Tor", openGate); run("Geheim", openSecrets); run("Rückblick", () => openWeekReview()); run("Erinnerungen", openReminders); run("Fasten", openFastSheet); run("Punkte", openSkFlex); run("Gruppen", () => openTourGroups(0)); run("Raid-Stufen", raidStages); run("Pokédex", raidDex);
  return bad; }"""

def t_dateien():
    """Version in App und Service Worker passt, index.html ist der gebaute Stand"""
    v = re.search(r'APP_VERSION = "([\d.]+)"', (ROOT / "src/02_core.js").read_text(encoding="utf-8")).group(1); sw = (ROOT.parent / "sw.js").read_text(encoding="utf-8")
    ok(f"Version {v}" in sw, "sw.js nennt dieselbe Version wie die App", v)
    ok((ROOT.parent / "index.html").read_bytes() == (ROOT / "dist/index.html").read_bytes(), "index.html ist der gebaute Stand (dist/index.html kopieren)")

def t_ansichten():
    """Alle Charaktere, alle Tabs und Knotenseiten: keine Fehler, nichts zu breit, kein „undefined“"""
    for i, c in enumerate(CHARS):
        for size in ((390, 844), (320, 640)) if i % 3 == 0 else ((390, 844),):
            with App(char=c, size=size, dark=i % 2 == 0) as a:
                bad = a.ev(SEE, [TABS, size[0] == 390]); ok(not bad, f"{c} {size[0]} px: Ansichten", bad[:5]); a.page.wait_for_timeout(400); clean(a, f"{c} {size[0]} px")

def t_blaetter():
    """Editoren, Duelle, Ränge und alle übrigen Blätter öffnen"""
    with App(char="familienvater") as a:
        bad = a.ev(SHEETS); ok(not bad, "Blätter", bad[:6]); clean(a, "Blätter")

def t_neu():
    """Neuer Charakter: jeder Tab geht sofort, nach dem Neuladen ist alles noch da (3.228: Schatz stürzte ab)"""
    with App(char=None) as a:
        a.page.fill("#ob-name", "Testheld"); a.page.click("text=Anlegen"); bad = a.ev(SEE, [TABS, True]); ok(not bad, "neuer Charakter: Ansichten", bad[:5])
        tid = a.ev("() => Object.values(S.tasks).find(t => /eiwei/i.test(t.name)).id"); a.ev("id => { logTask(id, 40); }", tid); n = a.ev("() => Object.values(LOGS).flat().length"); a.page.reload(); a.page.wait_for_timeout(300)
        ok(a.ev("() => S && S.character.name") == "Testheld", "Name nach dem Neuladen"); ok(a.ev("() => Object.values(LOGS).flat().length") == n and n > 0, "Eintrag nach dem Neuladen", n); clean(a, "neuer Charakter")

def t_rage():
    """Rage-Modus und Glückssieg geben Gold und den Hinweis; Brolys Zorn stört nicht (3.192 bis 3.227 kaputt)"""
    with App(char="familienvater") as a:
        r = a.ev("""() => { const now = Date.now(), opp = Object.keys(S.tour.lv).find(x => x !== "me"), old = S.tour.res, g = (win, p) => { S.tour.res = { "g1:t": { win, p, t: now - 3600e3, opp } }; rageMem = { k: "" }; touch(); const e = { t: now, xa: [] }; return [goldMult(e), !!tourRageLine(now)]; };
          S.tour.res = {}; rageMem = { k: "" }; touch(); const base = goldMult({ t: now, xa: [] }); const o = { ruhig: tourRageLine(now) === "", wut: g(false, 0.7), rage: g(false, 0.9), aerger: g(false, 0.55), glueck: g(true, 0.2), wind: g(true, 0.45), normal: g(true, 0.8) };
          for (const k in o) if (o[k][0]) o[k][0] = Math.round(o[k][0] / base * 1000) / 1000; S.tour.res = old; touch(); return o; }""")
        want = dict(wut=1.5, rage=2, aerger=1.25, glueck=1.5, wind=1.1)
        for k, v in want.items(): ok(r[k][0] == v and r[k][1], f"{k}: Gold ×{v} und Hinweis", r[k])
        ok(r["normal"] == [1, False] and r["ruhig"], "ohne Anlass kein Zuschlag", r)
        z = a.ev("""() => { const T = tourCreate(S.tour.start), v = []; T.id = "Ttest"; tourCMem.k = ""; tourCalc(T); for (let d = 1; d <= 19; d++) v.push(brolyRage(T, tourAt(T, d, 1))); return v; }"""); ok(all(b >= x for x, b in zip(z, z[1:])), "Brolys Zorn sinkt im Turnier nie", z); clean(a, "Rage")

def t_rueckgaengig():
    """Eintragen und Rückgängig: Gold, Level und Verlauf sind wieder wie vorher"""
    with App(char="familienvater") as a:
        bad = a.ev("""() => { const bad = [], st = () => { touch(); return [goldBalance(), Math.round(model().level * 1e6), Object.values(LOGS).flat().length, skPoints().total]; }; rng = () => 0.5; 0;
          for (const id in S.tasks) { const b = JSON.stringify(st()); const r = logTask(id, S.tasks[id].step || 1); if (!r) continue; undoEntry(r.entry.id); const n = JSON.stringify(st()); if (b !== n) bad.push(S.tasks[id].name + " " + b + " → " + n); } return bad; }"""); ok(not bad, "Rückgängig ist exakt", bad[:4]); clean(a, "Rückgängig")

def t_sicherung():
    """Backup-Rundreise in einen leeren Browser ergibt denselben Stand"""
    Q = "() => { touch(); return JSON.stringify([Math.round(model().level * 1e6), goldBalance(), skPoints().total, Object.values(LOGS).flat().length, S.tour && S.tour.id, Object.keys(S.raid.dex).length]); }"
    with App(char="kraftsportler") as a: bk = a.ev("() => JSON.parse(JSON.stringify(backupData()))"); q = a.ev(Q)
    with App(char=None) as b:
        b.ev("o => { restoreBackup(o); }", bk); q2 = b.ev("() => { touch(); return JSON.stringify([goldBalance(), Object.values(LOGS).flat().length, S.tour && S.tour.id, Object.keys(S.raid.dex).length]); }")
        import json; x = json.loads(q); ok(json.loads(q2) == [x[1], x[3], x[4], x[5]], "Gold, Verlauf, Turnier und Pokédex gleich", (q, q2)); b.page.reload(); b.page.wait_for_timeout(400); bad = b.ev(SEE, [TABS, False]); ok(not bad, "geladenes Backup: Ansichten", bad[:4]); clean(b, "Backup")

def t_vorschau():
    """Vorschau liest und schreibt den eigenen Stand nicht"""
    with App(char="student", ls={"grind.state.v1": '{"marker":"GEHEIM"}', "grind.log.2027-01": '[{"name":"GEHEIM"}]'}) as a:
        b = a.ev("() => JSON.stringify(localStorage)"); a.ev(SEE, [TABS, False]); a.ev("() => { const id = Object.keys(S.tasks)[0]; logTask(id, 1); saveState(); }")
        ok(a.ev("() => JSON.stringify(localStorage)") == b, "Gerätespeicher unverändert"); ok("GEHEIM" not in a.ev("() => JSON.stringify(S) + JSON.stringify(LOGS) + document.body.innerText"), "nichts Eigenes sichtbar"); clean(a, "Vorschau")

def t_rivalenbilder():
    """Eigene Rivalen (Name, Beiname, Bild, Bilder je Form) kommen in der Vorschau vollständig an (3.227: Deku, Broly, Gon, Escanor und sechs weitere fehlten)"""
    import json
    with App(char="student") as a: F = a.ev("() => Object.fromEntries(RIVALS.map(r => [r[0], RIVAL_FORMS[r[0]] ? RIVAL_FORMS[r[0]].list().map(f => f[0]) : []]))")
    pic = lambda t: f"data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' id='{t}'/%3E"
    E = {i: {"name": "N" + i, "nick": "B" + i, "img": pic(i), **({"forms": {k: pic(i + "-" + k) for k in ks}} if ks else {})} for i, ks in F.items()}
    for c in CHARS:
        with App(char=c, ls={"grind.rivals.v1": json.dumps(E)}) as a:
            r = a.ev("""E => { const same = () => Object.keys(E).filter(id => JSON.stringify(E[id]) !== JSON.stringify(rivalEditLoad()[id])), out = { start: same() }; for (const t of ["held", "arena", "tour", "rank", "loot"]) { UI.tab = t; UI.stack = []; render(); } out.danach = same();
              out.form = Object.keys(RIVAL_FORMS).filter(id => { const x = RIVALS.find(y => y[0] === id), k = rivalFormKey(x); return rivalImg(x) !== (k ? E[id].forms[k] : E[id].img); }); return out; }""", E)
            ok(not r["start"] and not r["danach"] and not r["form"], f"{c}: Bilder und Namen der Rivalen", r)

def t_sperre():
    """Sperre am Ausgang der Vorschau: nur mit richtiger PIN zurück, Wartezeit nach 5 Versuchen, in der Vorschau nicht abschaltbar"""
    with App(char=None) as a:
        P = a.page; P.fill("#ob-name", "Testheld"); P.click("text=Anlegen"); P.wait_for_timeout(300); a.ev("() => { document.querySelectorAll('#levelup').forEach(e => e.remove()); openPvlSet(); }")
        def pin(s):
            for x in s: P.click(f".pvlk[data-k='{x}']")
            P.wait_for_function("!PVL.busy"); P.wait_for_timeout(80)
        lock = lambda: a.ev("() => pvlGet()"); pv = lambda: a.ev("() => localStorage.getItem('grind.preview.v1')")
        def rein(c): a.ev("c => localStorage.setItem('grind.preview.v1', c)", c); P.reload(); P.wait_for_function("typeof render === 'function' && document.querySelector('#view').innerHTML.length > 0")
        def raus(): P.click(".pvbtn"); P.click(".sheet [data-act=pvend]"); P.wait_for_timeout(150)
        pin("1234"); pin("4826"); pin("4827"); ok(lock() is None, "leichte und verschiedene PINs werden abgelehnt"); pin("4826"); pin("4826"); L = lock(); ok(L and "4826" not in str(L), "PIN nur als Prüfwert gespeichert", L)
        rein("student"); a.ev("""() => { for (const x of ["pvloff", "pvloff", "pvlfaceoff", "pvlset", "pvlface", "wipe", "wipe", "pvstart"]) { const b = document.createElement("button"); b.dataset.act = x; document.body.appendChild(b); b.click(); b.click(); b.remove(); } closeSheet(); }""")
        P.wait_for_timeout(300); ok(pv() == "student" and lock() and lock()["hash"] == L["hash"], "in der Vorschau lässt sich die Sperre nicht ändern"); raus(); ok(pv() == "student" and P.query_selector(".pvlpad"), "Ausgang fragt nach der PIN")
        for x in ("1111", "1112"): pin(x)
        P.reload(); P.wait_for_timeout(500); raus()
        for x in ("1113", "1114", "1115"): pin(x)
        pin("4826"); ok(pv() == "student" and lock()["fails"] == 5 and lock()["until"], "Wartezeit nach 5 Versuchen, auch über Neuladen hinweg", lock())
        a.ev("() => { const L = pvlGet(); L.until = 0; L.reset = Date.now() - 25 * 3600e3; pvlPut(L); window.fetch = async () => ({ headers: new Headers({ date: new Date(Date.now() - 3600e3 * 24).toUTCString() }) }); openPvlReset(); }")
        P.click("[data-act=pvlrdone]"); P.wait_for_timeout(200); ok(pv() == "student" and lock(), "24 Stunden zählen nach Internet-Uhrzeit"); P.click("[data-act=pvlback]"); pin("4826"); P.wait_for_function("!localStorage.getItem('grind.preview.v1') && S && S.character")
        ok(a.ev("() => S.character.name") == "Testheld" and lock()["fails"] == 0, "richtige PIN führt ins eigene Profil"); ok(not a.errs, "Sperre: keine Fehler", a.errs[:4])

def t_analyse():
    """Analyse ist bei keinem Beispiel-Charakter klar die beste Fähigkeit (bis 3.234 auf Rang 10 bei 5 von 6), alte Kampfberichte bleiben gleich"""
    for c in CHARS:
        with App(char=c) as a:
            r = a.ev("""() => { const A = tourMyVec(), K = duelF(A), W = sp => { let w = 0; dlRefs().map(rvProf).forEach((pr, j) => { for (const g of SK_GAPS) { const B = duelFit(pr, K + g, 200), r = duelRng(7919 * (j + 1) + g); for (let k = 0; k < 160; k++) if (duelFight(A, B, r, null, sp)) w++; } }); return w / (dlRefs().length * 160) * 100 * SK_W; }, b = W(null);
              return [5, 10].map(R => { const L = SKILLS.map(d => [d.id, W(skP(d, R)) - b]), n = L.find(x => x[0] === "ana")[1], o = Math.max(...L.filter(x => x[0] !== "ana").map(x => x[1])); return [R, Math.round(n), Math.round(o)]; }); }""")
            for R, n, o in r: ok(n <= o * 1.1 + 3, f"{c}: Analyse Rang {R} nicht klar vorn", (n, o))
    with App(char="unternehmer") as a:
        ok(a.ev("""() => { const A = [63, 27, 49, 70, 47], B = [80, 60, 60, 50, 60], g0 = DUEL2_P.ana, h = g => { DUEL2_P.ana = g; const r = duelRng(77); let s = ""; for (let i = 0; i < 200; i++) { const l = []; duelFight2(A, B, r, l, { tac: 0.4, dfb: 0.7 }, { dfb: 0.5 }); s += l.length + ","; } return s; }, x = h(999) === h(25); DUEL2_P.ana = g0; return x; }"""), "gespeicherte Kämpfe vor 3.235 laufen nach der alten Regel")

def t_rennen():
    """Wochenrennen folgt dem Levelanstieg; Hausarbeit zählt nach Aufwand und nur, wenn sie fällig ist (bis 3.239: Liegenlassen und Aufholen brachte am meisten)"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { window.__clk(Date.now()); const ws = weekStart(Date.now()), x0 = raceWeek(ws), H = S.hist, k = Object.keys(H).filter(d => H[d].t < ws).sort().pop(), c0 = H[k].c, L = model().level, at = d => { H[k].c = L - d; ver++; return raceWeek(ws); };
          const up = at(1), nul = at(0), dn = at(-1), max = at(9); H[k].c = c0; ver++;
          const t = ordTasks().find(t => ordActive(t.ord, Date.now()) && ordTimes(t.id).length), m0 = raceWeek(ws).min; for (const mk in LOGS) LOGS[mk] = LOGS[mk].filter(e => e.task !== t.id || e.t < Date.now() - 40 * DAY); touch();
          const m1 = raceWeek(ws).min; logTask(t.id, 1); const m2 = raceWeek(ws).min; window.__clk(Date.now() + 60e3); logTask(t.id, 1); const m3 = raceWeek(ws).min; ordTasks(); const h0 = raceWeek(ws).haus;
          const wk = S.rivals.wk; delete wk.v; wk.base = 1; weekTick(); return { up: up.lv, nul: nul.lv, dn: dn.lv, max: max.lv, min: ordMin(t), first: m2 - m1, second: m3 - m2, sum: up.xp === Math.max(0, up.ein + up.haus + up.lv), base: S.rivals.wk.base === weekBase(ws) && S.rivals.wk.base > 1000, neg: dn.xp >= 0 }; }""")
        ok(abs(r["up"] - 20000) < 300 and abs(r["nul"]) < 300 and abs(r["dn"] + 10000) < 300 and abs(r["max"] - 100000) < 300, "ein Level mehr bringt 20.000, ein verlorenes kostet 10.000, höchstens 5 zählen", r)
        ok(abs(r["first"] - r["min"]) <= 1 and r["second"] <= 1, "Hausarbeit zählt ihre Minuten, sofort wiederholt nichts", r); ok(r["sum"] and r["neg"] and r["base"], "Summe stimmt, laufendes Rennen wird umgestellt", r); clean(a, "Rennen")

def t_kalender():
    """Zeitumstellung, Monatsende, Silvester und Schalttag"""
    for d in ("2027-03-28T02:30", "2027-10-31T02:30", "2028-02-29T23:50", "2026-12-31T23:59", "2027-01-01T00:01"):
        with App(char="laeufer", start=d) as a: bad = a.ev(SEE, [TABS, False]); ok(not bad, f"{d}: Ansichten", bad[:4]); clean(a, d)

def t_muster():
    """Muster: findet eingebaute Zusammenhänge, behauptet bei Zufall nichts, Fehlerquote stimmt"""
    with App(char="familienvater") as a:
        n = a.ev("() => mzGet().R.filter(r => r.lv === 2).length"); ok(n == 0, "erfundener Zufalls-Alltag: kein „deutlich“", n)
        c = a.ev("""() => { const rnd = pvRnd("eich"), T0 = dayStart(Date.now()), g = () => { let s = 0; for (let i = 0; i < 12; i++) s += rnd(); return s - 6; };
          const run = (n, ph, ef) => { let f = 0; const N = 500; for (let k = 0; k < N; k++) { const x = [], y = [], d = []; let u = 0, v = 0; for (let i = 0; i < n; i++) { u = ph * u + g(); v = ph * v + g() + ef * u; x.push(u); y.push(v); d.push(dayAdd(T0, i - n)); } if (mzTest(x, y, d).p < 0.05) f++; } return 100 * f / N; };
          return { z26: run(26, 0, 0), z90: run(90, 0, 0), a90: run(90, 0.6, 0), t60: run(60, 0, 0.5), p: mzP(2.228, 10) }; }""")
        ok(all(c[k] <= 9 for k in ("z26", "z90", "a90")), "Zufall wird selten für ein Muster gehalten (Soll 5 %, höchstens 9 %)", c); ok(c["t60"] >= 80, "echter Zusammenhang wird meist gefunden", c); ok(abs(c["p"] - 0.05) < 0.0005, "p-Wert der t-Verteilung", c["p"])
        f = a.ev("""() => { const al = S.nodes.ghClean1.srcParts[2][0], sl = S.nodes.ghSchDau.src[0], by = {}; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task") (by[dayStart(e.t)] = by[dayStart(e.t)] || []).push(e);
          for (const d in by) if ((by[dayAdd(+d, -1)] || []).some(e => e.task === al)) { const s = by[d].find(e => e.task === sl); if (s) s.a = Math.max(4, s.a - 1.2); } touch(); UI.tab = "muster"; render(); const r = mzGet().R.find(r => r.o === "schlaf" && r.F.n === "Alkohol"); return [r.lv, r.hi < r.lo, document.querySelector("#view").innerText.includes("Alkohol, ohne")]; }"""); ok(f == [2, True, True], "eingebauter Alkohol-Effekt wird richtig herum gezeigt", f); clean(a, "Muster")

def t_lockruf():
    """Lockruf bringt nur Pokémon in Reichweite, sonst gilt die normale Reihenfolge (3.231: gute Form wurde bestraft)"""
    with App(char="kraftsportler") as a:
        r = a.ev("""() => { const now = Date.now(), dl0 = raidDayDL, ar0 = archRef, lvOf = ri => { for (let L = 5; L < 130; L += 0.5) if (RANG_TX.indexOf(tierOf(L)) === ri) return L; }, st = raidState(), out = []; st.cur = null;
          for (let ri = 1; ri <= 5; ri++) for (let best = 1; best <= 5; best++) for (let dl = 50; dl <= 90; dl += 2.5) for (const f of [0.6, 0.85]) { const L = lvOf(ri); archRef = () => L; raidDayDL = () => dl; st.best = best; const s = raidStage(2, f, now); if (!s.star) { out.push([ri, 0, 0, dl, 0]); continue; } const M = raidPick(s.star, s.max); out.push([s.rankCap, M.st, raidMonLv(M), dl, s.lockUp ? 1 : 0, s.far ? 1 : 0, s.star]); }
          raidDayDL = dl0; archRef = ar0; return out; }""")
        L = [x for x in r if x[4]]; far = [x for x in r if len(x) > 5 and x[5]]
        ok(L and all(x[2] <= x[3] + 2 + 1e-9 for x in L), "mit Lockruf nie mehr als 2 über dem Duelllevel", [x for x in L if x[2] > x[3] + 2][:4]); ok(all(x[1] == x[0] + 1 for x in L), "Lockruf bringt genau eine Stufe über dem Rang"); ok(far and all(x[1] <= x[0] for x in far), "außer Reichweite: Stufe nach Rang", far[:3])
        t = a.ev("""() => { const t0 = archRef, d0 = raidDayDL, s0 = raidRef; let L4 = 5; while (RANG_TX.indexOf(tierOf(L4)) !== 4) L4 += 0.5; archRef = () => L4; raidDayDL = () => 70; raidRef = () => 0.85; raidState().best = 4; raidStages(); const x = document.querySelector(".sheet").innerText; closeSheet(); archRef = t0; raidDayDL = d0; raidRef = s0; return x; }"""); ok("noch zu stark" in t and re.search(r"greift ab Duelllevel \d+", t) and "stehst bei 70" in t and "undefined" not in t, "Blatt Raid-Stufen erklärt es", t[-500:]); clean(a, "Lockruf")

def t_raid():
    """Raid 2.0 (3.239): Attacken, Schwierigkeit, Team mit Einsätzen, Sammlungen und Training"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        g = a.ev("""() => { const bad = [], n = {}; let pos = {}; for (const M of RAID_MON) for (let w = 0; w < 40; w++) { const R = { id: M.id, ws: w * 14 * DAY }, A = raidAtks(R), D = Object.keys(A).map(Number), K = Object.values(A).sort().join(); D.forEach(d => pos[d] = 1);
            if (K !== "erhol,hyper,schild" || D.includes(0) || D.some(d => d >= (M.days || 7)) || A[Math.max(...D)] === "hyper" || JSON.stringify(A) !== JSON.stringify(raidAtks(R))) bad.push([M.id, w, A]); }
          const G = PK_SETS.flatMap(x => x[2]), R0 = ["a", "b", "s"].flatMap(k => PK_ROLE[k]); return { bad: bad.slice(0, 3), pos: Object.keys(pos).length, sets: G.length === new Set(G).size && G.every(raidMon), roles: R0.length === RAID_MON.length && RAID_MON.every(m => R0.includes(m.id)), ps: ["dragoran", "despotar", "metagross", "brutalanda"].map(x => raidMon(x).st), bst: RAID_MON.every(m => PK_BST[m.id]) }; }""")
        ok(not g["bad"] and g["pos"] == 6, "drei Attacken je Raid, nie am Montag, Hyperstrahl nie zuletzt, fest", g); ok(g["sets"] and g["roles"] and g["bst"], "Sammlungen und Rollen vollständig, nichts doppelt", g); ok(g["ps"] == [4, 4, 4, 4], "Pseudo-Legendäre sind ★4", g["ps"])
        k = a.ev("""() => { const o = {}, at0 = raidAtks, run = (A, ss, use = {}, x = {}) => { raidAtks = () => A; const R = Object.assign({ id: "aquana", ws: 0, B: 60, BH: 66, use, team: [] }, x), r = raidRun(R, ss, ss.map(() => 60)); raidAtks = at0; return r.days.map(d => [Math.round(d.dm * 10) / 10, d.he, d.ll]); };
          o.basis = run({}, [.7, .7]); o.hyLow = run({ 1: "hyper" }, [.7, .59, .7]); o.hyMid = run({ 1: "hyper" }, [.7, .6, .7]); o.hyHi = run({ 1: "hyper" }, [.7, .8, .7]); o.hy40 = run({ 1: "hyper" }, [.7, .3]);
          o.erLow = run({ 0: "erhol" }, [.5]); o.erHi = run({ 0: "erhol" }, [.8]); o.scLow = run({ 0: "schild" }, [.5]); o.scHi = run({ 0: "schild" }, [.85]); o.ang = run({}, [.7], { 0: "blitza" }); o.besch = run({ 0: "hyper" }, [.3], { 0: "nachtara" }); o.stoer = run({ 0: "erhol" }, [.3], { 0: "psiana" }); o.hart = run({}, [.7], {}, { hard: true }); return o; }""")
        want = dict(basis=[[14.3, 0, 0]] * 2, hyLow=[[14.3, 0, 0], [14.3, 0, 1], [14.3, 0, 0]], hyMid=[[14.3, 0, 0]] * 3, hyHi=[[14.3, 0, 0], [14.3, 0, 0], [18.6, 0, 0]], hy40=[[14.3, 0, 0], [14.3, 5, 1]], erLow=[[14.3, 10, 0]], erHi=[[18.6, 0, 0]], scLow=[[7.1, 0, 0]], scHi=[[18.6, 0, 0]], ang=[[18.6, 0, 0]], besch=[[14.3, 5, 0]], stoer=[[14.3, 0, 1]], hart=[[8.6, 0, 0]])
        for n, v in want.items(): ok(k[n] == v, f"Rechnung „{n}“", (k[n], v))
        h = a.ev("""() => { const st = raidState(), now = Date.now(), ws = weekStart(now); st.cur = null; st.hist = []; for (const id of ["blitza", "nachtara", "psiana", "relaxo"]) st.dex[id] = { seen: 1, caught: now - 9 * DAY }; delete st.skip; st.best = 3; RAID.first = ws; window.__clk(ws + 10 * 3600e3); raidTick(); const R = st.cur; UI.tab = "arena"; render(); const click = q => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, o = { id: R.id, B: R.B, BH: R.BH, dl: raidDayDL(clamp(R.ref, .3, .97), Date.now(), 1, null) };
          o.hard = click('[data-act="raidhard"][data-v="1"]') && R.hard; R.team = []; render(); click('[data-act="raidteam"]'); for (const id of ["blitza", "nachtara", "psiana", "relaxo"]) click(`[data-act="raidteamset"][data-id="${id}"]`); o.team = R.team.slice(); o.sheet = document.querySelector(".sheet").innerText; closeSheet(); render();
          click('[data-act="raiduse"][data-id="blitza"]'); o.use = Object.assign({}, R.use); o.second = click('[data-act="raiduse"][data-id="nachtara"]'); click('[data-act="raiduse"][data-id="blitza"]'); o.back = Object.assign({}, R.use); click('[data-act="raiduse"][data-id="blitza"]');
          const d1 = raidCalc(R).today.dm; st.dex.blitza.tr = 2; touch(); o.fix = Math.abs(raidCalc(R).today.dm - d1) < 1e-9; st.dex.blitza.tr = 0; window.__clk(dayAdd(ws, 2) + 10 * 3600e3); touch(); render(); o.late = !!document.querySelector('[data-act="raidhard"],[data-act="raidteam"]'); o.weg = !!document.querySelector('[data-act="raiduse"][data-id="blitza"]'); o.da = !!document.querySelector('[data-act="raiduse"][data-id="nachtara"]'); o.st = JSON.stringify([R.res || null, R.use, R.dl]); return o; }""")
        ok(h["hard"] and abs(h["BH"] - max(h["B"], h["dl"]) - 3) < 0.11, "Hart liegt 3 über dem Höheren von beiden", h); ok(h["team"] == ["blitza", "nachtara", "psiana"] and "undefined" not in h["sheet"], "Team höchstens 3", h["team"]); ok(h["use"] == {"0": "blitza"} and not h["second"] and h["back"] == {}, "ein Einsatz am Tag, zurücknehmbar", h)
        ok(h["fix"], "Training ändert gesetzte Einsätze nicht"); ok(not h["late"] and not h["weg"] and h["da"], "nach Dienstag gesperrt, verbrauchter Einsatz weg, andere da", [h["late"], h["weg"], h["da"], h["st"]])
        w = a.ev("""() => { const st = raidState(), R = st.cur, o = {}; R.use = {}; R.uf = {}; const at0 = raidAtks; raidAtks = () => ({ 3: "erhol" }); const at = h => { window.__clk(dayAdd(R.ws, 2) + h * 3600e3); touch(); render(); return document.querySelector("#view").innerText; }; o.vor = at(17.5).includes("Morgen: Erholung"); o.nach = at(18.1).includes("Morgen: Erholung"); raidAtks = at0; return o; }""")
        ok(not w["vor"] and w["nach"], "Attacke erst am Vorabend ab 18 Uhr sichtbar", w)
        s = a.ev("""() => { const st = raidState(), o = {}, p0 = skPoints().total, now = Date.now(); st.cur = null; for (const id of ["aquana", "flamara"]) st.dex[id] = { seen: 1, caught: now }; touch(); o.evoli = skPoints().total - p0; delete st.dex.nachtara.caught; touch(); o.vier = skPoints().total - p0; st.cnt = { 2: 0 }; o.pick = raidPick(2).id; st.hist = [{ id: "nachtara", ws: 0, res: {} }]; o.nicht2 = raidPick(2).id; st.dex.nachtara.caught = now; st.hist = []; touch();
          o.arm = pkTrain("metagross"); const mk = monthKey(now), geld = { id: "geld", t: now, k: "tour", his: true, name: "", g: 40000 }; (LOGS[mk] = LOGS[mk] || []).push(geld); touch(); const b0 = goldBalance(), f0 = raidUseF("blitza"), u0 = raidUses("blitza"), e = [1, 2, 3].map(() => pkTrain("blitza")); o.lv = pkTr("blitza"); o.cost = b0 - goldBalance(); o.f = Math.round((raidUseF("blitza") - f0) * 100) / 100; o.uses = [u0, raidUses("blitza")]; o.voll = pkTrain("blitza"); o.undo1 = undoEntry(e[0].id); o.undo3 = undoEntry(e[2].id); o.lv2 = pkTr("blitza"); o.b2 = b0 - goldBalance();
          raidMonSheet("blitza"); o.tx = document.querySelector(".sheet").innerText; closeSheet(); raidDex(); o.dex = document.querySelector(".sheet").innerText; closeSheet(); UI.tab = "arena"; render(); return o; }""")
        ok(s["evoli"] == 3 and s["vier"] == 0, "vollständige Sammlung = 3 Fähigkeitspunkte", s); ok(s["pick"] == "nachtara" and s["nicht2"] != "nachtara", "Fehlende kommen bevorzugt, nicht zweimal hintereinander", s); ok(s["arm"] == "Erst fangen." and s["lv"] == 3 and s["cost"] == 31000 and s["f"] == 0.3 and s["uses"] == [1, 2] and s["voll"] == "Schon voll trainiert.", "Training: drei Stufen, Preis, Wirkung", s)
        ok(s["undo1"] is False and s["undo3"] is True and s["lv2"] == 2 and s["b2"] == 11000, "nur die letzte Stufe rückgängig, Gold zurück", s); ok("Stufe 2 von 3" in s["tx"] and "Sammlungen · 1 von 9" in s["dex"] and not re.search("undefined|NaN", s["tx"] + s["dex"]), "Blätter zeigen Training und Sammlungen", s["dex"][:300]); clean(a, "Raid")

def t_ueberwindung():
    """★ Überwindung: Stufen, Dauer, nötige Menge, wirkt im Turnier, Wochenduell und Raid, nicht in Rangliste und Lockruf (3.236)"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        a.ev("""() => { window.uebSet = (days, hour = 9) => { const id = S.ba.task; for (const mk in LOGS) LOGS[mk] = LOGS[mk].filter(e => !(e.task === id && !e.his)); const d0 = dayStart(Date.now());
          for (const [k, m] of days) { const t = dayAdd(d0, -k) + hour * 3600e3, mk = monthKey(t); (LOGS[mk] = LOGS[mk] || []).push({ id: uid(), t, k: "task", task: id, name: "x", unit: "Min", a: m, x: [], q: [] }); } touch(); };
          Object.assign(S.ba, { mastery: 120000, t0: dayAdd(dayStart(Date.now()), -200) }); Object.assign(S.tasks[S.ba.task], { unit: "Min", step: 5 }); touch(); }""")
        r = a.ev("""() => { const v = L => { uebSet(L); const u = uebAt(); return [u.v, u.n, u.today]; }, seq = (from, n, m = 30) => [...Array(n)].map((_, i) => [from + i, m]);
          return { nichts: v([]), heute: v([[0, 30]]), gestern: v([[1, 30]]), vorgestern: v([[2, 30]]), zwei: v(seq(0, 2)), drei: v(seq(0, 3)), dreiGestern: v(seq(1, 3)), sechs: v(seq(0, 6)), sieben: v(seq(0, 7)), dreissig: v(seq(1, 30)), luecke: v([[0, 30], [2, 30], [3, 30]]), wenig: v([[0, 5]]), zweimal: v([[0, 5], [0, 5]]), halb: v([[0, 15]].concat(seq(2, 5))), unterHalb: v([[0, 14]].concat(seq(2, 5))) }; }""")
        want = dict(nichts=[0, 0, False], heute=[2, 1, True], gestern=[2, 1, False], vorgestern=[0, 0, False], zwei=[2, 2, True], drei=[3, 3, True], dreiGestern=[3, 3, False], sechs=[3, 6, True], sieben=[4, 7, True], dreissig=[4, 30, False], luecke=[2, 1, True], wenig=[0, 0, False], zweimal=[2, 1, True], halb=[2, 1, True], unterHalb=[0, 0, False])
        for k, v in want.items(): ok(r[k] == v, f"Stand „{k}“", (r[k], v))
        z = a.ev("""() => { uebSet([[0, 30]], 9); const d0 = dayStart(Date.now()), at = h => uebAt(d0 + h * 3600e3).v; const o = [at(8.9), at(9.1), at(47.9), at(48.1)]; const pre = S.ba.on; S.ba.on = false; S.ba.pre = true; touch(); o.push(uebAt().v); S.ba.on = pre; delete S.ba.pre; touch(); return o; }""")
        ok(z == [0, 2, 2, 0, 2], "gilt ab dem Eintrag bis zum Ende des nächsten Tages, auch vorbereitet", z)
        w = a.ev("""() => { const now = Date.now(), L = {}, T = S.tour, c = tourCalc(T), n = tourNext(T, c, now), so = wdFight(weekStart(now)), reg = { pot: 0 }; const q = () => ({ t: tourChance(T, n.k, n.opp, n.day, 0.8, now), w: wdBoosts(so, "x"), wh: wdBoosts(now, "x"), r: raidDayDL(0.7, now), r0: raidDayDL(0.7, now, 0), m: raidLockMax(0.7, now), rang: archRef(now), duel: duelSim(RIVALS[20], duelStats(RIVALS[20], now), now).p });
          uebSet([]); const A = q(); uebSet([0, 1, 2, 3, 4, 5, 6].map(k => [k, 30])); const B = q(); return { tp: B.t.Tp - A.t.Tp, p: B.t.p - A.t.p, so: B.w.dT - A.w.dT, heute: B.wh.dT - A.wh.dT, raid: B.r - A.r, regi: B.r0 - A.r0, lock: B.m - A.m, lvl: B.rang - A.rang, liga: B.duel - A.duel, soVirt: uebAt(so, uebTil(so)).v }; }""")
        ok(3.9 <= w["tp"] <= 4.4 and w["p"] > 0.05, "Turnier +4", w); ok(w["so"] == 0 and abs(w["heute"] - 4) < 1e-9 and w["soVirt"] == 4, "Wochenduell nur, wenn sie am Sonntag noch gilt", w)
        ok(3.3 <= w["raid"] <= 4.7 and 3.3 <= w["regi"] <= 4.7, "Raid ≈ +4, auch wo Tränke nicht wirken", w); ok(abs(w["lock"]) < 0.35 and abs(w["lvl"]) < 0.35 and abs(w["liga"]) < 0.03, "Rangliste, Lockruf und Liga-Duell ohne Schub", w)
        u = a.ev("""() => { uebSet([]); const v0 = uebAt().v, r = logTask(S.ba.task, 30), v1 = uebAt().v; undoEntry(r.entry.id); return [v0, v1, uebAt().v]; }"""); ok(u == [0, 2, 0], "Eintragen und Rückgängig", u)
        s = a.ev("""() => { const tk = S.tasks[S.ba.task], out = []; for (const [unit, step, mas] of [["Sekunden", 5, 7200000], ["Sek", 300, 100000], ["s", 1, 5000], ["Seiten", 1, 40000]]) { Object.assign(tk, { unit, step }); S.ba.mastery = mas; uebSet([]); out.push(uebNeed(dayStart(Date.now()))); }
          Object.assign(tk, { unit: "Sek", step: 5 }); uebSet([[0, 59]]); out.push(uebAt().v); uebSet([[0, 60]]); out.push(uebAt().v); uebSet([[1, 300], [2, 300], [3, 300]]); out.push(uebNeed(dayStart(Date.now()))); return out; }""")
        ok(s == [60, 60, 60, 3, 0, 2, 150], "in Sekunden gemessen mindestens 60", s)
        s = a.ev("""() => { const q = (L) => { uebSet(L); const u = uebAt(); return [u.v, u.tv, u.n]; }, D = (m, n = 10, f = 0) => [...Array(n)].map((_, i) => [i + f, m]);
          return [q(D(60)), q(D(180)), q(D(300)), q(D(300, 3)), q([[0, 150]].concat(D(300, 9, 1))), q([[0, 60]].concat(D(100, 9, 1))), q(D(300, 9, 1)), uebTeaser().tx]; }""")
        ok(s[:7] == [[2, 2, 10], [3, 3, 10], [4, 4, 10], [3, 3, 3], [4, 2, 10], [2, 2, 10], [4, 0, 9]], "60 Sekunden bringen höchstens +2, ab 180 +3, ab 300 +4; der Vortag gilt weiter", s)
        bad = a.ev(SEE, [["tasks", "arena", "tour", "bonus"], False]); ok(not bad, "Ansichten", bad); clean(a, "Überwindung")

def t_ladung():
    """Künftige Kämpfe rechnen mit der Ladung von jetzt, vergangene mit der von damals (3.231: Wochenduell zeigte zu niedrige Chancen)"""
    with App(char="familienvater", start="2027-01-11T09:00") as a:
        r = a.ev("""() => { const now = Date.now(), so = wdFight(weekStart(now)), q = t => SK_AB.map(ab => skCharge(ab, t)); const J = q(now), Z = q(so), V = q(now - 20 * DAY); const alt = [...Array(5)].map((_, i) => q(now - i * DAY)); return { J, Z, gleich: JSON.stringify(skParams(so)) === JSON.stringify(skParams(now)), wechsel: new Set(alt.map(x => x.map(y => y.toFixed(2)).join())).size, V }; }""")
        ok(r["J"] == r["Z"] and r["gleich"], "Sonntag = Stand jetzt", r); ok(r["wechsel"] > 1, "Vergangenheit bleibt eigenständig", r); clean(a, "Ladung")

RV_LS = "() => { let n = 0; for (const k of Object.keys(localStorage)) if (k.startsWith('grind.rivals')) n += localStorage[k].length; return n; }"
RV_ALL = "() => JSON.stringify(rivalEditLoad(), (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v)"
def t_schillerbild():
    """Schillernd gefangen: eigenes zweites Bild, sonst überall das normale (3.241)"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""async () => { const o = {}, st = raidState(), ws = weekStart(Date.now()), src = h => (h.match(/<img src="([^"]*)"/) || [])[1], file = c => new File([c], c + ".gif", { type: "image/gif" });
          delete st.skip; st.cur = null; st.best = 3; RAID.first = ws; window.__clk(ws + 10 * 3600e3); raidTick(); S.settings.pkImg = true; const R = st.cur, id = R.id, M = raidMon(id), sh = id + "*";
          st.dex[id] = { seen: 1, caught: Date.now() }; await readMonImg(file("normal"), id, "mon"); closeSheet(); const n = PKDB.map[id];
          raidMonSheet(id); o.keinKnopf = !document.querySelector(`.sheet [data-pkimg="${sh}"]`); closeSheet();
          await readMonImg(file("bunt"), sh, "mon"); const s = PKDB.map[sh]; o.zwei = !!s && s !== n && PKDB.map[id] === n; o.blatt = document.querySelector(".sheet").innerText.includes(M.n); closeSheet();
          o.ungefangen = src(monAvatar(id)) === n; st.dex[id].shiny = Date.now(); o.avatar = src(monAvatar(id)) === s;
          raidMonSheet(id); o.dexBild = document.querySelector(".sheet .rd-mon img").getAttribute("src") === s; o.knopf = !!document.querySelector(`.sheet [data-act="raidimgdel"][data-id="${sh}"]`); closeSheet();
          const hero = () => { touch(); UI.tab = "arena"; render(); const i = document.querySelector("#view .rd-mon img"); return i && i.getAttribute("src"); };
          o.laufend = hero() === n; R.hard = true; R.res = { win: true, shiny: true, caught: true, day: 1, balls: 3, cp: 0.9, g: 100, hp: 0, lives: 2, t: Date.now() }; o.sieg = hero() === s;
          R.res.shiny = false; o.normalSieg = hero() === n; R.res.shiny = true; await PKDB.put(sh, null); o.ohne = hero() === n && document.querySelector("#view").innerText.includes("Schillernd-Bild wählen") && !!document.querySelector(`#view [data-pkimg="${sh}"]`) && src(monAvatar(id)) === n; return o; }""")
        ok(all(r.values()), "Schillernd-Bild nur im schillernden Fall", r); clean(a, "Schillerbild")

def t_kurz():
    """„Kurze Texte“ blendet Erklärungen aus, nie Knöpfe oder Eingaben; ausgeschaltet ist alles wie vorher (3.242)"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { const o = { in: [], len: {} }, chk = w => document.querySelectorAll(".erk button, .erk input, .erk select, .erk textarea, .erk [data-act]").forEach(e => o.in.push([w, e.outerHTML.slice(0, 90)]));
          const vis = () => (document.querySelector("#view").innerText || "").length;
          for (const t of ["held", "tasks", "arena", "haus", "schatz", "hist", "muster"]) { UI.tab = t; S.settings.kurz = false; render(); chk(t); const x = vis(); S.settings.kurz = true; render(); o.len[t] = [x, vis()]; }
          for (const [n, f] of [["dex", raidDex], ["stufen", raidStages]]) { f(); chk(n); closeSheet(); }
          o.klasse = document.documentElement.classList.contains("kurz"); o.weg = [...document.querySelectorAll(".erk")].every(e => e.getClientRects().length === 0); S.settings.kurz = false; render(); o.aus = !document.documentElement.classList.contains("kurz"); return o; }""")
        ok(not r["in"], "keine Knöpfe in Erklärungen", r["in"][:5]); ok(r["klasse"] and r["weg"] and r["aus"], "an und aus", r); ok(sum(k for k, v in r["len"].values()) > sum(v for k, v in r["len"].values()), "weniger Text", r["len"]); print("    Zeichen aus → an:", r["len"]); clean(a, "Kurz")

def t_maenner():
    """Simulation zeigt, in welchem Anteil der Männer man mit dem simulierten Level läge, und rechnet beim Ändern mit (3.243)"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { UI.tab = "sim"; render(); const tx = () => document.getElementById("so-men").textContent, soll = L => "Top " + fmt1(100 - menPct(L)) + " %", N = model().level, o = { a: tx().includes(soll(N)) };
          const i = document.querySelector('[data-sim^="a:"]'), v0 = tx(); i.value = "95"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); simRefresh(); const D = simD(), E = simEval(D); o.neu = E.L > N && tx().includes(soll(E.L)) && tx().includes("heute " + soll(N)); o.tx = [v0, tx()]; return o; }""")
        ok(r["a"] and r["neu"], "Anteil der Männer in der Simulation", r); clean(a, "Männervergleich")

def t_ligen():
    """B 60–70, A 70–80, S 80–90; beim Umstellen wird still eingeordnet, ohne Truhe und ohne zweite beim Wiederaufstieg (3.244)"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { const sh = rangSh(), n = L => leagueOf(L + sh)[0], o = { g: [59.9, 60, 69.9, 70, 79.9, 80, 90].map(n).join("") };
          rankTick(); const R = duelRef ? null : null; S.rivals.lgAb = 2; S.rivals.league = 5; S.rivals.lgTop = 5; const k = S.ch.length, m = rankTick(); o.still = S.rivals.lgAb === 3 && S.rivals.league <= 5 && S.rivals.lgTop === 5 && S.ch.filter(c => /^Aufstieg/.test(c.why || "")).length <= S.ch.slice(0, k).filter(c => /^Aufstieg/.test(c.why || "")).length; return o; }""".replace("const R = duelRef ? null : null; ", ""))
        ok(r["g"] == "CBBAASL" and r["still"], "neue Liga-Grenzen", r); clean(a, "Ligen")

def t_simueb():
    """3.246: ★ Überwindung in der Simulation - wählbar, aus Einträgen gerechnet, hebt das Duelllevel, nicht die Siegchancen"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { if (!baTask()) baPrepare({ name: "Knorpel", ab: "KON", task: Object.keys(S.tasks)[0], mastery: 2000 }); const tk = baTask(), N = simEval(simNew()), D = Object.assign(simNew(), { ov: { "ba:u": 4 } }), E = simEval(D);
          E.rate(); const u = E.uRate(), d = E.rate().L, live0 = simUeb(simNew(), Date.now());
          logTask(tk.id, uebNeed(dayStart(Date.now())) * 3, Date.now()); const live1 = simUeb(simNew(), Date.now());
          UI.tab = "sim"; UI.simV = "ein"; render(); const h = document.body.innerHTML;
          return { u, d, live0, live1, key: E.key === N.key, sel: !!document.getElementById("si-ba:u"), btn: !!document.querySelector('#so-ueb [data-act="logsheet"]') }; }""")
        ok(abs(r["u"] - r["d"] - 4) < 1.5, "Stufe +4 hebt das Duelllevel um etwa 4", r)
        ok(r["live0"] == 0 and r["live1"] > 0, "Eintrag von heute zählt in der Simulation", r)
        ok(r["key"], "Siegchancen bleiben ohne Zuschlag", r); ok(r["sel"] and r["btn"], "Auswahl und Eintragen sichtbar", r)
        clean(a, "simueb")

def t_arenaform():
    """3.247: Die Arena-Übersicht zeigt die Duellform mit denselben Werten wie die Turnier-Seite, auch bei kurzen Texten"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { UI.tab = "arena"; render(); const el = document.getElementById("arena-form"), tx = el ? el.innerText : ""; S.settings.kurz = true; render(); const k = !!document.getElementById("arena-form");
          const f = tourFormNow(); el && document.getElementById("arena-form").click(); const page = document.body.innerText; return { tx, k, tr: tierOf(rankBoard().find(x => x.me).L)[0], w: fmt(f.w.W * 100), dl: fmt1(f.Dl), rk: f.rk[0], page }; }""")
        ok(all(x in r["tx"] for x in (r["w"] + " %", r["dl"])), "Form und Turnierwert stehen in der Übersicht", r["tx"])
        ok("Duelllevel" not in r["tx"] and (r["rk"] not in r["tx"] or r["rk"] != r["tr"]), "kein doppelter Rang und kein doppeltes „Duelllevel“", r)
        ok(r["k"], "auch bei kurzen Texten sichtbar")
        ok("Deine Turnierform" in r["page"] and r["dl"] in r["page"], "Antippen führt ins Turnier mit gleichem Duelllevel")
        clean(a, "arenaform")

def t_pflege7():
    """3.249: Haut & Haare zählt die letzten 7 Tage statt Mo-So - Sonntag erledigt bleibt Montag erledigt, Gold früher anteilig"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { const n = S.nodes.ghDermHa, tid = n.src[0], it = healthItem("ghDermHa"), now = Date.now(), d0 = dayStart(now);
          for (const mk in LOGS) LOGS[mk] = LOGS[mk].filter(e => e.task !== tid); touch();
          const open0 = careDue(n.src, 1, now); logTask(tid, 1, d0 - 3 * DAY + 10 * 3600e3);   // Sonntag
          const due = careDue(n.src, 1, now), v = healthValue("ghDermHa", now); UI.tab = "tasks"; render();
          const again = healthGold({ k: "task", task: tid, a: 1, t: now }), later = d0 + 4 * DAY + 11 * 3600e3;
          return { open0, due: due && careDueTxt(due), v, open1: careDue(n.src, 1, later), tx: careDueTxt(d0 + 4 * DAY) }; }""")
        ok(r["open0"] is None and r["due"] == r["tx"], "Sonntag erledigt: bis zum nächsten Sonntag erledigt", r)
        ok(r["v"] > 0 and r["open1"] is None, "zählt im Wert und ist nach 7 Tagen wieder offen", r)
        g = a.ev("""() => { const src = S.nodes.ghDermHa.src, d0 = dayStart(Date.now()), at = k => healthGold({ k: "task", task: src[0], a: 1, t: dayStart(d0 - 3 * DAY + k * DAY + DAY / 2) + 11 * 3600e3 });
          UI.tab = "tasks"; render(); return { g: [0, 1, 3, 6, 7, 20].map(at), html: document.body.innerText }; }""")
        ok(g["g"] == [0, 1, 4, 9, 10, 10], "Gold anteilig nach Tagen seit dem letzten Mal", g["g"])
        ok("jetzt +4 Gold" in g["html"], "Karte nennt das anteilige Gold")
        clean(a, "pflege7")

def t_bilder():
    """Rivalen-Bilder ziehen verlustfrei nach IndexedDB um und lassen sich auch bei Fehlern nicht verlieren (3.232)"""
    import json, random; rnd = random.Random(4); pic = lambda n=9000: "data:image/jpeg;base64," + "".join(rnd.choices("ABCDEFGHabcdefgh0123456789+/", k=n))
    E = {f"rv{i:02d}": {"img": pic()} for i in range(1, 80)}; E["rvA2"] = {"name": "Mein Jäger ⚔", "img": pic(), "forms": {"s0": pic(), "s3": pic()}}; E["rv05"]["nick"] = "Nick"; soll = json.dumps({k: dict(sorted(v.items())) for k, v in sorted(E.items())}, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    with App(char=None) as q: q.page.fill("#ob-name", "Bild"); q.page.click("text=Anlegen"); q.page.wait_for_timeout(300); q.ev("() => { S.rivals.nm237 = S.rivals.nm236 = S.rivals.nm235 = S.rivals.sw233 = S.rivals.nm232 = 1; saveState(); }"); st = q.ev("() => localStorage['grind.state.v1']")
    ls = {"grind.state.v1": st, "grind.rivals.v1": json.dumps(E), "grind.rivals.v1.vor235": json.dumps({"alt": pic()})}
    with App(char=None, ls=ls) as a:
        ok(a.ev(RV_ALL) == soll, "beim ersten Start alles da"); a.page.wait_for_timeout(2500); n = a.ev(RV_LS); ok(n < 6000, "localStorage ist frei", n); ok(a.ev("async () => Object.keys(await RVDB.all('old')).length") == 1, "alte Sicherungskopie ist umgezogen")
        a.page.reload(); a.page.wait_for_timeout(500); ok(a.ev(RV_ALL) == soll, "nach dem Neuladen Bild für Bild gleich"); ok(json.loads(a.ev("() => JSON.stringify(backupData().rivals)")) == E, "Backup enthält alle Bilder")
        neu = pic(); a.ev("u => { const E = rivalEditLoad(); E.rv01.img = u; delete E.rv02.img; delete E.rv03; rivalEditSave(); }", neu); a.page.wait_for_timeout(500); a.page.reload(); a.page.wait_for_timeout(500)
        ok(a.ev("() => rivalEditLoad().rv01.img") == neu and a.ev("() => !rivalEditLoad().rv02?.img && !rivalEditLoad().rv03") and a.ev("() => Object.keys(RVDB.disk).length") == 80, "ändern und löschen bleiben", a.ev("() => Object.keys(RVDB.disk).length"))
        a.ev("r => { restoreBackup(Object.assign(backupData(), { rivals: r })); }", E); a.page.wait_for_timeout(900); a.page.reload(); a.page.wait_for_timeout(500); ok(a.ev(RV_ALL) == soll, "Backup laden bringt alle Bilder zurück"); ok(a.ev(RV_LS) < 6000, "auch danach ist localStorage frei")
        a.ev("() => { localStorage['grind.preview.v1'] = 'student'; }"); a.page.reload(); a.page.wait_for_timeout(600); ok(a.ev("() => [rivalEditLoad().rv40.img, rivalEditLoad().rvA2.forms.s3]") == [E["rv40"]["img"], E["rvA2"]["forms"]["s3"]], "Vorschau zeigt die eigenen Bilder"); a.ev("() => { delete localStorage['grind.preview.v1']; }")
        clean(a, "Bilder")
        a.ctx.add_init_script("if (sessionStorage.kaputt) IDBFactory.prototype.open = () => { throw new Error('gesperrt'); };"); a.ev("() => { sessionStorage.kaputt = 1; }"); a.page.reload(); a.page.wait_for_timeout(600); a.ev("u => { const E = rivalEditLoad(); E.rv10 = Object.assign({}, E.rv10, { img: u }); E.rv11.name = 'Neu'; rivalEditSave(); }", neu); a.ev("() => { delete sessionStorage.kaputt; }"); a.page.reload(); a.page.wait_for_timeout(1500)
        r = a.ev("() => [rivalEditLoad().rv10.img, rivalEditLoad().rv11.name, rivalEditLoad().rv11.img, rivalEditLoad().rv40.img]"); ok(r == [neu, "Neu", E["rv11"]["img"], E["rv40"]["img"]], "IndexedDB zeitweise gesperrt: nichts verloren, Änderungen bleiben")
    with App(char=None, ls=ls, inject="RVDB.write = async function () { throw new Error('voll'); };") as b:
        b.page.wait_for_timeout(2500); ok(b.ev("() => localStorage['grind.rivals.v1'].length") > 500000, "schlägt das Umziehen fehl, bleibt das Original"); b.page.reload(); b.page.wait_for_timeout(400); ok(b.ev(RV_ALL) == soll, "und alle Bilder sind weiter da")
    with App(char=None, ls=ls, inject="RVDB.all = (f => async function (s) { const o = await f.call(this, s); if (window.__move) for (const k in o) { o[k] = 'x'; break; } window.__move = 1; return o; })(RVDB.all);") as c:
        c.page.wait_for_timeout(2500); ok(c.ev("() => localStorage['grind.rivals.v1'].length") > 500000, "liest die Kontrolle etwas anderes zurück, bleibt das Original")

LG_ALL = "() => JSON.stringify(Object.keys(LOGS).filter(k => LOGS[k].length).sort().map(k => [k, LOGS[k]]))"
LG_ST = "() => JSON.stringify(Object.entries(localStorage).sort().map(([k, v]) => { if (k !== 'grind.state.v1') return [k, v]; const o = JSON.parse(v); delete o.seen; delete o.seenSnap; return [k, o]; }))"   # ohne „zuletzt gesehen“, das schreibt die App beim Schließen
LG_LS = "() => Object.keys(localStorage).filter(k => k.startsWith('grind.log.')).map(k => k.slice(10)).sort()"
def t_verlauf():
    """Ältere Monate des Verlaufs ziehen verlustfrei nach IndexedDB um; nie ein halber Verlauf, auch bei Fehlern (3.233)"""
    import json
    from datetime import datetime
    def mon(y, m, n=60, fill=""): return [{"id": f"x{y}{m}{i}", "t": int(datetime(y, m, 1 + i % 27, 10, i % 60).timestamp() * 1000), "k": "note", "name": "Eintrag ä🏅 " + str(i) + fill, "his": True} for i in range(n)]
    with App(char=None, start="2027-01-13T10:00") as q: q.page.fill("#ob-name", "Log"); q.page.click("text=Anlegen"); q.page.wait_for_timeout(300); q.ev("() => saveState()"); st = q.ev("() => localStorage['grind.state.v1']")
    M = {f"{y}-{m:02d}": sorted(mon(y, m), key=lambda e: e["t"]) for y, m in [(2026, 8), (2026, 9), (2026, 10), (2026, 11), (2026, 12), (2027, 1)]}; ls = {"grind.state.v1": st, **{"grind.log." + k: json.dumps(v, ensure_ascii=False) for k, v in M.items()}}
    wait = lambda a, ms=600: a.page.wait_for_timeout(ms)
    def neu(a, ms=700): a.page.reload(); a.page.wait_for_function("typeof LOGDB === 'object' && LOGDB.shut"); wait(a, ms)
    with App(char=None, start="2027-01-13T10:00", ls=ls) as a:
        soll = a.ev(LG_ALL); wait(a, 2600); ok(a.ev(LG_LS) == ["2026-12", "2027-01"], "nur laufender und voriger Monat bleiben", a.ev(LG_LS)); ok(a.ev(LG_ALL) == soll, "im Betrieb unverändert")
        neu(a); ok(a.ev(LG_ALL) == soll and "2026-08" in soll, "nach dem Neuladen Eintrag für Eintrag gleich"); ok(a.ev("() => JSON.stringify(backupData().logs)").count("Eintrag") == 360, "Backup enthält den ganzen Verlauf")
        a.ev("() => { LOGS['2026-08'][0].name = 'GEÄNDERT'; saveLog('2026-08'); }"); neu(a, 100); ok(a.ev("() => LOGS['2026-08'][0].name") == "GEÄNDERT", "Änderung an altem Monat übersteht sofortiges Neuladen"); wait(a, 2600); ok("2026-08" not in a.ev(LG_LS), "und zieht wieder um"); neu(a); ok(a.ev("() => LOGS['2026-08'][0].name") == "GEÄNDERT" and a.ev("() => LOGS['2026-08'].length") == 60, "danach noch da")
        a.ev("() => { LOGS['2026-09'] = []; saveLog('2026-09'); }"); neu(a, 100); ok(a.ev("() => !(LOGS['2026-09'] || []).length"), "gelöschter Monat kommt nicht zurück"); wait(a, 2600); ok(a.ev("async () => !('2026-09' in await LOGDB.read()) && !LOGDB.idx['2026-09']"), "und ist aufgeräumt")
        gross = {f"2026-{m:02d}": mon(2026, m, 300, "z" * 1000) for m in range(1, 12)}; gross["2027-01"] = M["2027-01"]
        a.ev("L => { const b = JSON.parse(JSON.stringify(backupData())); b.logs = L; restoreBackup(b); render(); }", gross); wait(a, 1500); s1 = a.ev(LG_ALL); ok(a.ev(LG_LS) == ["2027-01"], "großes Backup (3,5 Mio. Zeichen) landet in IndexedDB", a.ev(LG_LS)); neu(a); ok(a.ev(LG_ALL) == s1 and s1.count("Eintrag") == 3360, "und ist nach dem Neuladen vollständig")
        a.ev("() => { for (const mk in LOGS) { LOGS[mk][0].name = 'MIG'; saveLog(mk); } }"); wait(a, 1500); neu(a); ok(a.ev("() => Object.values(LOGS).every(l => l.some(e => e.name === 'MIG'))") and not a.ev("() => LOGDB.stale.length"), "alle Monate auf einmal ändern (Migration) passt"); wait(a, 1500); ok(a.ev(LG_LS) == ["2027-01"], "localStorage danach frei", a.ev(LG_LS))
        s2 = a.ev(LG_ALL); clean(a, "Verlauf")
        a.ctx.add_init_script("if (sessionStorage.kaputt) { const o = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n, v) { if (n === 'grind-logs') throw new Error('gesperrt'); return o.call(this, n, v); }; }")
        vor = a.ev(LG_ST); a.ev("() => { sessionStorage.kaputt = 1; }"); a.page.reload(); a.page.wait_for_selector("#lb-go"); wait(a, 400); ok(a.ev("() => S === null") and a.ev(LG_ST) == vor, "nicht lesbar: App startet nicht und schreibt nichts")
        a.page.click("#lb-go"); a.page.click("#lb-go"); a.page.wait_for_function("LOGDB.shut"); wait(a); a.ev("() => { const e = JSON.parse(JSON.stringify(LOGS['2027-01'][0])); e.id = 'neu1'; e.t = new Date(2026, 4, 5, 9).getTime(); (LOGS['2026-05'] = LOGS['2026-05'] || []).push(e); saveLog('2026-05'); }"); ok(a.ev("async () => await autoSave()") is False, "keine Tagessicherung mit halbem Verlauf")
        a.ev("() => { delete sessionStorage.kaputt; }"); neu(a, 2600); neu(a); r = json.loads(a.ev(LG_ALL)); alt = json.loads(s2); mai = dict(r)["2026-05"]; ok(len(mai) == 301 and any(e["id"] == "neu1" for e in mai) and [x for x in r if x[0] != "2026-05"] == [x for x in alt if x[0] != "2026-05"], "wieder lesbar: alles da, neuer Eintrag dazu", len(mai))
        a.ev("() => { localStorage['grind.preview.v1'] = 'student'; }"); v = a.ev(LG_ST); neu(a, 2600); ok(a.ev(LG_ST) == v and "Eintrag ä" not in a.ev("() => JSON.stringify(LOGS)"), "Vorschau liest und schreibt ihn nicht"); a.ev("() => { delete localStorage['grind.preview.v1']; }"); neu(a); ok(a.ev(LG_ALL).count("Eintrag") > 3000, "nach der Vorschau alles da")
        a.ev("() => { for (const k of store.keys()) if (k.startsWith('grind.')) store.del(k); S = null; LOGS = {}; LOGDB.drop(); }"); neu(a, 100); ok(a.ev("() => Object.keys(LOGS).length") == 0, "alles löschen: nichts kommt zurück"); wait(a, 2600); ok(a.ev("async () => Object.keys(await LOGDB.read()).length") == 0, "auch IndexedDB ist leer")
    for was, inj in {"Schreiben scheitert": "LOGDB.write = async () => { throw new Error('voll'); };", "Kontrolle liest etwas anderes": "LOGDB.read = (f => async function (k) { const o = await f.call(this, k); if (k) for (const x in o) o[x] = 'x'; return o; })(LOGDB.read);"}.items():
        with App(char=None, start="2027-01-13T10:00", ls=ls, inject=inj) as b: wait(b, 2600); ok(len(b.ev(LG_LS)) == 6 and b.ev(LG_ALL) == soll, was + ": Original bleibt"); neu(b); ok(b.ev(LG_ALL) == soll, was + ": nach dem Neuladen alles da")
    with App(char=None, start="2027-01-13T10:00", ls=ls, inject="if (sessionStorage.lahm) LOGDB.read = (f => async function (k) { await new Promise(r => setTimeout(r, 4000)); return f.call(this, k); })(LOGDB.read);") as c:
        wait(c, 2600); c.ev("() => { sessionStorage.lahm = 1; }"); c.page.reload(); c.page.wait_for_selector("#logblock"); ok(c.ev("() => S === null"), "langsam: wartet statt halb zu starten"); c.page.wait_for_function("LOGDB.shut"); ok(c.ev(LG_ALL) == soll and not c.ev("() => !!document.getElementById('logblock')"), "startet dann vollständig von selbst")

def t_tempo():
    """Der Start bleibt schnell: Tagesziele rechnen nur den gefragten Tag, mit genau denselben Werten (3.234: ein halbes Jahr Verlauf brauchte 20 s)"""
    with App(char="familienvater", start="2027-01-13T10:00") as a:
        r = a.ev("""() => { window.__clk(Date.now()); const n = S.nodes.ghLicht1; if (!(n.src || []).some(t => timedOf(healthItem("ghLicht1"), t) === "screen")) { S.tasks.tScreen = Object.assign({}, S.tasks[n.src[0]], { id: "tScreen", name: "Bildschirm aus", unit: "×", count: 0 }); n.src = n.src.concat("tScreen"); } const it = healthItem("ghLicht1"), T = dayStart(Date.now()), tids = (n.src || []).filter(t => timedOf(it, t)), bad = []; let c = 0;
          const bz = (S.nodes.ghBettZt.src || [])[0], sc = tids.find(t => timedOf(it, t) === "screen");
          for (let k = 0; k < 330; k++) { const d = dayAdd(T, -k), add = (task, h) => { const t = new Date(d); t.setHours(0, Math.round(h * 60)); if (t.getTime() > Date.now()) return; const mk = monthKey(t.getTime()); (LOGS[mk] = LOGS[mk] || []).push({ id: "q" + k + task, t: t.getTime(), k: "task", task, a: 1, x: [], q: [] }); };
            if (sc && k % 5) add(sc, [21.5, 22.2, 24.5, 25.8, 12, 11.98][k % 6]); if (bz && k % 7) add(bz, [22.5, 23.9, 25.5, 26][k % 4]); } touch();
          for (let k = 0; k < 330; k++) { const d = dayAdd(T, -k); for (const tid of tids) { c++; const x = timedDays(it, tid, d, Date.now())[d] || 0, y = timedDays(it, tid, d, Date.now(), d)[d] || 0; if (x !== y) bad.push([d, tid, x, y]); } }
          let calls = 0; const f = screenNight; screenNight = function (...z) { calls++; return f(...z); }; dayGoalCache = {}; serieCache = { key: "" }; goalStreak(); screenNight = f; return { bad: bad.slice(0, 5), c, calls, sc: !!sc }; }""")
        ok(r["sc"] and r["c"] > 600 and not r["bad"], "nur der gefragte Tag: gleiche Werte wie die volle Rechnung", r); ok(0 < r["calls"] <= 2 * 331, "höchstens zwei Nächte je Tag der Serie statt aller", r["calls"]); clean(a, "Tempo")

def t_monat():
    """Fünf Wochen mit echten Funktionen weiterspielen: Turnier, Wochenduell und Raid werden abgerechnet"""
    with App(char="familienvater", start="2027-01-04T06:00") as a:
        a.page.add_script_tag(path=str(ROOT / "test/jahr.js")); a.ev("() => { window.setTimeout = () => 0; }"); a.page.evaluate("o => jsRun(o, 0, 35)", {"q": 1, "skip": 0, "grow": 8, "save": 300, "raise": 0.03, "haus": 45, "tier": 1, "seed": 1, "buy": True}); r = a.ev("() => jsReport()")
        ok(any(t[1] for t in r["tours"]), "Turnier abgerechnet", r["tours"]); ok(len(r["wd"]) >= 4, "Wochenduelle abgerechnet", len(r["wd"])); ok(len(r["raids"]) >= 2, "Raids abgerechnet", r["raids"]); ok(all(x["bal"] >= 0 for x in r["rows"]), "Gold nie im Minus")
        ok(abs(r["b0"] + sum(r["G"].values()) - sum(r["spend"].values()) - r["bal"]) <= 2, "Kontostand = Einnahmen − Ausgaben", (r["b0"], r["bal"])); clean(a, "Monatslauf")

ALL = {k[2:]: v for k, v in list(globals().items()) if k.startswith("t_")}
if __name__ == "__main__":
    want = [x for x in sys.argv[1:] if x in ALL] or [k for k in ALL if not ("schnell" in sys.argv and k == "monat")]
    for k in want:
        n0, t0 = len(BAD), time.time(); print(f"· {k}: {ALL[k].__doc__.splitlines()[0]}", flush=True)
        try: ALL[k]()
        except Exception as e: BAD.append(k); print(f"   ✗ Abbruch: {str(e)[:600]}")
        print(f"   {'✓' if len(BAD) == n0 else '✗'} {time.time() - t0:.0f} s", flush=True)
    print(f"\n{'ALLES GRÜN' if not BAD else f'{len(BAD)} FEHLER'} · {COUNT} Prüfungen"); sys.exit(1 if BAD else 0)
