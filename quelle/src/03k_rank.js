/* ========== Rangliste mit fiktiven Rivalen (ab 1.91, Pauls Wunsch) ==========
   Eigene, frei erfundene Figuren im Stil von Anime-Heldenrängen (keine bekannten Figuren).
   Level 100 = absolutes Lebensziel (niemand erreicht es). Nach dem Aufbau der App ist Level 30 die Referenz
   (≈ Median, z. B. Status L30 = Ost-Median). Ab 2.01 nachgerechnet mit allen Attributen und Pauls Gewichtung: Gesundheit misst Verhalten ab Nullpunkt
   (Ø Mann ≈ 55–65), Status/Kraft/Ausdauer/Freiheit ≈ 25–30 → Charakter ≈ 38 (37–41). Der Durchschnittsmann liegt also bei etwa 38.
   Rivalen bewegen sich: Grundlevel + Trend pro Woche + ruhige Schwankung (deterministisch, ab 01.12.2026). */
const RIVAL_T0 = new Date(2026, 11, 1).getTime();
/* [ID, Name, Beiname, Grundlevel, Trend/Woche, Schwankung] */
const RIVALS = [
  ["rv01", "Ryūji Kurogane", "Der Unbesiegte", 95.2, 0.01, 0.3],          // 2.11: −2 (Top 3 wachsen erst noch hinein)
  ["rv02", "Takeru Hoshino", "Sternenfaust", 93.1, 0.03, 0.6],
  ["rv03", "Ren Amagiri", "Der Grübler", 43.9, 0.05, 0.8],          // 2.09: von 88,4 (S) herab
  ["rv04", "Daisuke Ōmori", "Der Bremser", 33.6, 0.04, 0.7],          // 2.09: von 82,3 (S) herab
  ["rv05", "Haruto Sakaki", "Sturmläufer", 76.5, 0.08, 1.0],
  ["rv06", "Kenji Arashi", "Donnerfaust", 70.4, 0.06, 1.1],
  ["rv07", "Shō Mikazuki", "Mondjäger", 67.4, 0.10, 1.0],
  ["rv08", "Yūto Kagami", "Spiegelkrieger", 62.0, 0.07, 1.2],
  ["rv09", "Riku Tanabe", "Der Unermüdliche", 58.6, 0.12, 0.9],
  ["rv10", "Kōta Morimoto", "Eisenwille", 64.0, 0.05, 1.3],
  ["rv11", "Sora Fujimura", "Himmelsstürmer", 54.2, 0.09, 1.1],
  ["rv12", "Daichi Kimura", "Felsenherz", 52.6, 0.03, 0.8],
  ["rv13", "Itsuki Nagase", "Der Stille", 51.0, 0.06, 1.0],
  ["rv14", "Hayato Ishida", "Flinker Falke", 49.4, 0.10, 1.4],
  ["rv15", "Tsubasa Ono", "Morgenläufer", 47.8, 0.04, 1.0],
  ["rv16", "Kazuki Yamada", "Der Sammler", 45.5, 0.02, 0.8],
  ["rv17", "Naoki Endō", "Halbherz", 42.6, -0.02, 1.2],
  ["rv18", "Shun Takahashi", "Der Zögerer", 39.4, 0.00, 0.9],
  ["rv19", "Taro Suzuki", "Durchschnittsmann", 38.0, 0.00, 0.5],
  ["rv20", "Hiro Satō", "Der Bequeme", 29.5, -0.03, 0.7],
  ["rv21", "Gorō Matsuda", "Sofa-Ritter", 24.0, -0.02, 0.6],
  ["rv22", "Yasuo Kondō", "Der Schläfer", 17.5, 0.00, 0.5],
  /* Erweiterung 1.93: mehr Rivalen rund um Pauls Bereich (35–65) und einige A/S-Ränge zum Selbst-Umbenennen */
  ["rv51", "Kōjirō Yamakaze", "Bergwind", 85.5, 0.02, 0.6],
  ["rv50", "Tatsuya Hagane", "Stahldrache", 79.0, 0.03, 0.8],
  ["rv48", "Raiden Kuroki", "Blitzschwert", 68.8, 0.05, 1.0],
  ["rv49", "Shinobu Asakura", "Lautloser Schatten", 62.8, 0.07, 1.1],
  ["rv23", "Akira Hondō", "Der Frühaufsteher", 64.2, 0.06, 1.0],
  ["rv24", "Masaru Kitagawa", "Bergbrecher", 63.1, 0.04, 1.1],
  ["rv25", "Ryō Sakurai", "Kirschblütenklinge", 65.6, 0.08, 1.2],
  ["rv26", "Jun Hayashi", "Der Wanderer", 60.1, 0.05, 0.9],
  ["rv27", "Kaito Minami", "Südwind", 59.3, 0.07, 1.3],
  ["rv28", "Shinji Okabe", "Eisenfaust", 57.5, 0.03, 1.0],
  ["rv29", "Takumi Aoyama", "Blauer Berg", 55.4, 0.11, 1.2],
  ["rv30", "Yuki Hanazawa", "Schneefeder", 53.8, 0.06, 1.1],
  ["rv31", "Satoshi Kudō", "Der Rechner", 52.0, 0.04, 0.9],
  ["rv32", "Isamu Nakano", "Mutiges Herz", 50.6, 0.09, 1.3],
  ["rv33", "Tetsuya Mori", "Waldwächter", 49.0, 0.05, 1.0],
  ["rv34", "Hikaru Ueda", "Lichtläufer", 48.3, 0.12, 1.4],
  ["rv35", "Makoto Ikeda", "Der Ehrliche", 46.9, 0.03, 0.8],
  ["rv36", "Ryōta Kaneko", "Goldjunge", 46.2, 0.07, 1.2],
  ["rv37", "Genki Ōta", "Energiebündel", 44.8, 0.10, 1.5],
  ["rv38", "Noboru Fukuda", "Aufsteiger", 44.0, 0.13, 1.0],
  ["rv39", "Yoshirō Ishii", "Steinherz", 42.0, 0.01, 0.9],
  ["rv40", "Keita Murata", "Dorfheld", 41.1, 0.04, 1.1],
  ["rv41", "Tomoya Sasaki", "Der Pünktliche", 38.6, 0.02, 0.8],
  ["rv42", "Akio Hirano", "Feierabendkrieger", 37.4, 0.00, 1.0],
  ["rv43", "Yūsuke Maeda", "Der Vertröster", 36.2, -0.02, 0.9],
  ["rv44", "Kenta Nishida", "Wochenendheld", 35.0, 0.03, 1.4],
  ["rv45", "Hideo Kawai", "Der Gemütliche", 31.8, -0.01, 0.7],
  ["rv46", "Shōta Iwasaki", "Bildschirmmönch", 27.5, -0.03, 0.8],
  ["rv47", "Minoru Takeda", "Der Abgehängte", 21.5, -0.02, 0.6]
];
/* Gezeichnete Avatare (ab 1.93): aus der ID erzeugt – Hautton, Frisur (6 Formen), Haar- und Augenfarbe, Extras (Stirnband, Narbe, Brille, Bart).
   Eigene Bilder (Umbenennen) haben Vorrang. */
const AV_SKIN = ["#F1C7A5", "#E2AE87", "#C98E66", "#9C6B4A"], AV_HAIR = ["#1B1B22", "#3B2A20", "#7A4A2A", "#E8C66A", "#C8CDD8", "#B23A3A", "#2F5DA8", "#2E7D5B", "#F4F1EA", "#6B3FA0"], AV_EYE = ["#2B2B2B", "#3A6FD8", "#2E9E6B", "#B8862B", "#C0392B", "#7B4FC9"];
function rivalSvg(id, ring) {
  const h = k => hashStr(id + ":" + k), pick = (a, k) => a[Math.floor(h(k) * a.length) % a.length];
  const skin = pick(AV_SKIN, "s"), hair = pick(AV_HAIR, "h"), eye = pick(AV_EYE, "e"), style = Math.floor(h("st") * 6) % 6, extra = Math.floor(h("x") * 7) % 7;
  const HAIR = [
    `<path d="M14 30 L18 12 L24 22 L28 8 L33 21 L38 9 L42 22 L48 13 L50 30 Q32 18 14 30Z" fill="${hair}"/>`,
    `<path d="M14 31 Q14 12 32 11 Q50 12 50 31 Q46 20 32 19 Q19 20 14 31Z" fill="${hair}"/>`,
    `<path d="M12 46 Q10 14 32 11 Q54 14 52 46 L46 46 Q48 24 32 21 Q17 24 18 46Z" fill="${hair}"/>`,
    `<path d="M27 6 L37 6 L38 24 L26 24Z" fill="${hair}"/><path d="M15 31 Q16 22 26 20 L26 24 Q19 26 15 31Z M49 31 Q48 22 38 20 L38 24 Q45 26 49 31Z" fill="${hair}" opacity=".6"/>`,
    `<path d="M14 30 Q15 11 34 11 Q52 13 50 30 Q40 15 22 26 Q18 27 14 30Z" fill="${hair}"/><path d="M33 12 Q46 6 54 14 Q46 12 40 17Z" fill="${hair}"/>`,
    `<path d="M15 30 Q15 13 32 12 Q49 13 49 30 L45 26 L41 31 L37 25 L32 31 L27 25 L23 31 L19 26Z" fill="${hair}"/>`
  ];
  const EX = [
    "", "", "",
    `<rect x="14" y="22" width="36" height="5" rx="2" fill="${pick(["#C0392B", "#2F5DA8", "#F4F1EA"], "b")}"/>`,
    `<path d="M40 30 L45 39" stroke="#8B3A3A" stroke-width="1.6" stroke-linecap="round"/>`,
    `<g fill="none" stroke="#1B1B22" stroke-width="1.4"><circle cx="25.5" cy="33" r="4.2"/><circle cx="38.5" cy="33" r="4.2"/><path d="M29.7 33h4.6"/></g>`,
    `<path d="M22 44 Q32 49 42 44" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round"/>`
  ];
  return `<svg viewBox="0 0 64 64" aria-hidden="true" style="width:100%;height:100%;display:block"><rect width="64" height="64" fill="${ring}" opacity=".18"/>
    <path d="M16 64 Q18 50 32 50 Q46 50 48 64Z" fill="${pick(["#2A323D", "#3B4757", "#5A3B2A", "#2E4A3A", "#3D2E57"], "c")}"/>
    <ellipse cx="32" cy="33" rx="15" ry="17" fill="${skin}"/>
    <path d="M23 30.5 L28 29.6 M36 29.6 L41 30.5" stroke="#2B2B2B" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="25.5" cy="33.5" rx="2.4" ry="2.8" fill="${eye}"/><ellipse cx="38.5" cy="33.5" rx="2.4" ry="2.8" fill="${eye}"/>
    <circle cx="26.3" cy="32.6" r=".8" fill="#fff"/><circle cx="39.3" cy="32.6" r=".8" fill="#fff"/>
    <path d="M28 42 Q32 ${h("m") > 0.5 ? 44.5 : 41.5} 36 42" stroke="#7A3B2E" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${HAIR[style]}${EX[extra]}</svg>`;
}

/* Geschätzter Anteil der Männer unter einem Level (ab 2.01: Median ≈ 38, siehe oben; Modellrechnung, keine Messung) */
const MEN_PCT = [[0, 0], [15, 2], [25, 8], [30, 20], [35, 36], [38, 50], [42, 63], [48, 78], [55, 88], [62, 94], [70, 97.5], [80, 99.3], [90, 99.9], [100, 99.99]];
function menPct(L) { for (let i = 1; i < MEN_PCT.length; i++) { const [a, pa] = MEN_PCT[i - 1], [b, pb] = MEN_PCT[i]; if (L <= b) return pa + (pb - pa) * (L - a) / (b - a); } return 99.99; }
function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
/* 3.156 (Pauls Wunsch): Die wachsenden Helden mit festem Pfad lassen sich von Deku mitziehen – wächst Deku schnell, kommen sie schneller
   an ihr Ziel-Level (höchstens bis dorthin) und bleiben 1,5–5 Level hinter ihm: Mirio 1,5 · Shoto 3 · Killua 4 · Gon 5. Liegt ihr Pfad höher, gilt der Pfad. */
const PATH_PULL = { rv09: [1.5, 89], rv54: [3, 84], rv83: [4, 86], rv96: [5, 88] };
const pathPull = (id, pl, dk) => { const q = PATH_PULL[id]; return q && pl != null && dk != null ? Math.max(pl, Math.min(q[1], dk - q[0])) : pl; };
/* 3.169 (Pauls Wunsch): Der Klassen-Zuschlag gehört fest zu den Rivalen – erreichst du eine neue Turnierklasse (oder einen Meister-Stern),
   wachsen alle Rivalen innerhalb von 14 Tagen um den Zuschlag (seit 3.175 Herausforderer +1, Elite +2, Meister +3, je Stern +1). Das gilt für Liga-Duell,
   Rangliste, Rang und Simulation; im Turnier wird der Zuschlag nicht doppelt gezählt (tourLvAt zieht ihn ab, tourNpcT gibt die Klasse dazu).
   Ausgenommen: Erzrivalen (sie wachsen im Verhältnis zu deinem Duelllevel, 3.177). Helden mit festem Pfad: der Pfad wächst mit, der Zug durch Deku bleibt. */
const CLS_RAMP = 14;
const clsBoost = (t = Date.now()) => ((S && S.clsB) || []).reduce((a, x) => a + x.d * clamp((t - x.t0) / Math.max(1, x.t1 - x.t0), 0, 1), 0);
function clsRampAdd(d, t = Date.now()) { if (!d) return; (S.clsB = S.clsB || []).push({ t0: t, t1: t + CLS_RAMP * DAY, d }); }
function rivalLevel(r, t = Date.now(), noSan = false, dk) {   // noSan: Simulation verrät Gon-san nicht vorab (3.151); dk: Dekus Level (Simulation)
  if (r[6] === "arch") return archLevel(r[0], t);   // Erzrivalen (2.02)
  const [id, , , base0, trend, amp] = r, wk = (t - RIVAL_T0) / (7 * DAY), ph = hashStr(id) * 2 * Math.PI; let pl = typeof RIVAL_PATH !== "undefined" ? rivalPathL(id, t) : null;
  const cb = clsBoost(t); if (pl != null) pl += cb;   // 3.169: Pfad wächst mit dem Klassen-Zuschlag
  if (pl != null && PATH_PULL[id] && S && S.rivals && S.rivals.arch) pl = pathPull(id, pl, dk ?? archLevel("rv41", t));   // 3.156
  if (id === "rv96" && typeof GON !== "undefined") { const g = gonSt(); if (g && t >= g.t0 && !(noSan && Date.now() < g.t0)) { if (t < g.t1) return GON.san; const p = (t - g.t1) / (GON.rec * DAY); if (p < 1) pl = GON.low + (pl - GON.low) * p; } }   // 3.131 Gon-san
  const base = pl ?? base0;
  return clamp(Math.min((r[7] || 120) + cb, base + (pl != null ? 0 : trend * wk + cb)) + amp * (0.6 * Math.sin(wk * 0.9 + ph) + 0.4 * Math.sin(wk * 2.3 + ph * 1.7)), 1, 120);   // 3.55: Rivalen über 100 möglich (bis 120); 3.169: + Klassen-Zuschlag
}
/* Eigene Namen, Beinamen und Bilder der Rivalen (ab 1.92, Pauls Wunsch): nur auf dem Gerät und im Backup,
   nie im öffentlichen Code. Eigener Speicher-Schlüssel, damit die Bilder nicht bei jedem Speichern mitgeschrieben werden. */
const KEY_RIVALS = "grind.rivals.v1";
let RIVAL_EDIT = null;
/* 3.232 (Pauls Ja, 30.12.2026): Die Bilder der Rivalen liegen in IndexedDB („grind-rivals“). Im localStorage (Safari: 5 MB für alles) belegten sie drei
   Viertel des Platzes und hätten das Speichern neuer Einträge ab März 2027 verhindert. Dort bleiben nur Namen, Beinamen und je Rivale die Liste _i seiner Bilder.
   - Im Speicher (RIVAL_EDIT) und im Backup ist alles wie vorher vollständig. boot() wartet kurz auf die Bilder.
   - Nichts geht verloren: Erst in IndexedDB schreiben, zurücklesen und vergleichen, dann die Kopie im localStorage weglassen.
   - Sind die Bilder einmal nicht lesbar, bleibt _i stehen und nichts wird gelöscht. Ohne IndexedDB gilt der alte Weg.
   - Alte Sicherungskopien (grind.rivals.v1.vor…) ziehen in den Speicher „old“ um. */
const rvIsPic = v => typeof v === "string" && v.startsWith("data:");
const rvKeys = x => (rvIsPic(x && x.img) ? ["img"] : []).concat(Object.keys((x && x.forms) || {}).filter(k => rvIsPic(x.forms[k])).map(k => "f:" + k));
const rvPic = (x, k) => (k === "img" ? x.img : (x.forms || {})[k.slice(2)]);
const RVDB = { db: null, ready: false, disk: {}, busy: null, again: false,
  open() { return new Promise(res => { try { const r = indexedDB.open("grind-rivals", 1); r.onupgradeneeded = () => { r.result.createObjectStore("img"); r.result.createObjectStore("old"); }; r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => res(null); } catch (e) { res(null); } }); },
  all(st) { return new Promise((res, rej) => { const o = {}, q = this.db.transaction(st, "readonly").objectStore(st).openCursor(); q.onsuccess = () => { const c = q.result; if (c) { o[c.key] = c.value; c.continue(); } else res(o); }; q.onerror = () => rej(q.error); }); },
  write(st, put, del = []) { return new Promise((res, rej) => { const tx = this.db.transaction(st, "readwrite"), o = tx.objectStore(st); for (const k in put) o.put(put[k], k); for (const k of del) o.delete(k); tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => rej(tx.error || new Error("IndexedDB")); }); },
  async load() { try { this.db = await this.open(); if (this.db) { this.disk = await this.all("img"); this.ready = true; } } catch (e) { console.warn("Rivalen-Bilder:", e); }
    if (this.ready && RIVAL_EDIT) this.fill(RIVAL_EDIT); return this.ready; },
  fill(E) { for (const id in E) { const x = E[id]; if (!x || !x._i) continue; const rest = []; for (const k of x._i) { if (rvIsPic(rvPic(x, k))) continue; const v = this.disk[id + "|" + k]; if (!v) rest.push(k); else if (k === "img") x.img = v; else (x.forms = x.forms || {})[k.slice(2)] = v; } if (rest.length) x._i = rest; else delete x._i; } return E; },
  flat(E) { const o = {}; for (const id in E) for (const k of rvKeys(E[id])) o[id + "|" + k] = rvPic(E[id], k); return o; },
  /* Fassung für den localStorage: Bilder, die sicher in IndexedDB liegen, nur als Name in _i */
  slim(E) { const o = {}; for (const id in E) { const x = E[id]; if (!x) continue; const y = Object.assign({}, x), i = new Set(x._i || []); if (x.forms) y.forms = Object.assign({}, x.forms);
      for (const k of rvKeys(x)) if (this.disk[id + "|" + k] === rvPic(x, k)) { i.add(k); if (k === "img") delete y.img; else delete y.forms[k.slice(2)]; } else i.delete(k);
      if (y.forms && !Object.keys(y.forms).length) delete y.forms; if (i.size) y._i = [...i]; else delete y._i; o[id] = y; } return o; },
  save() { if (this.busy) { this.again = true; return this.busy; } return this.busy = this.run().catch(e => { console.warn("Rivalen-Bilder:", e); return false; }).then(ok => { this.busy = null; if (this.again) { this.again = false; return this.save(); } if (!ok && !store.set(KEY_RIVALS, JSON.stringify(this.slim(RIVAL_EDIT || {})))) toast("Speicher voll – Bild konnte nicht gespeichert werden."); return ok; }); },
  async run() { const E = RIVAL_EDIT || {}, F = this.flat(E), put = {}; for (const k in F) if (this.disk[k] !== F[k]) put[k] = F[k];
    if (Object.keys(put).length) { await this.write("img", put); const back = await this.all("img"); for (const k in put) if (back[k] !== put[k]) throw new Error("Kontrolle fehlgeschlagen: " + k); Object.assign(this.disk, put); }
    const L = this.slim(RIVAL_EDIT || {}); if (!store.set(KEY_RIVALS, JSON.stringify(L))) return false;
    const keep = new Set(); for (const id in L) for (const k of L[id]._i || []) keep.add(id + "|" + k); const del = Object.keys(this.disk).filter(k => !keep.has(k)); if (del.length) { await this.write("img", {}, del); for (const k of del) delete this.disk[k]; } return true; },
  /* nach dem Start: Bilder aus dem localStorage und alte Sicherungskopien umziehen */
  async move() { if (!this.ready || PREVIEW || !S) return; try { const raw = store.get(KEY_RIVALS); if (raw && raw.includes("data:")) { rivalEditLoad(); await this.save(); }
      if (!(S.rivals && S.rivals.nm237)) return; const old = store.keys().filter(k => k.startsWith(KEY_RIVALS + ".vor")); if (!old.length) return; const have = await this.all("old"), put = {}, to = {};
      for (const k of old) { const v = store.get(k); to[k] = have[k] != null && have[k] !== v ? k + "~" + Date.now() : k; put[to[k]] = v; } await this.write("old", put); const back = await this.all("old"); for (const k of old) if (back[to[k]] === store.get(k)) store.del(k); } catch (e) { console.warn("Rivalen-Bilder:", e); } },
  async wipe() { RIVAL_EDIT = null; if (!this.ready) return; try { if (this.busy) await this.busy; const a = Object.keys(await this.all("img")), b = Object.keys(await this.all("old")); await this.write("img", {}, a); await this.write("old", {}, b); this.disk = {}; } catch (e) { console.warn("Rivalen-Bilder:", e); } } };
function rivalEditLoad() { if (RIVAL_EDIT) return RIVAL_EDIT; if (PREVIEW) return RIVAL_EDIT = pvRivalPics(); try { RIVAL_EDIT = JSON.parse(store.get(KEY_RIVALS) || "{}") || {}; } catch (e) { RIVAL_EDIT = {}; } return RVDB.fill(RIVAL_EDIT); }
function rivalEditSave(obj) { if (obj) RIVAL_EDIT = RVDB.fill(obj); if (!RVDB.ready || PREVIEW) { const ok = store.set(KEY_RIVALS, JSON.stringify(RIVAL_EDIT || {})); if (!ok) toast("Speicher voll – Bild konnte nicht gespeichert werden."); return ok; }
  const t = JSON.stringify(RVDB.slim(RIVAL_EDIT || {})); if (t.length < 3e5) store.set(KEY_RIVALS, t);   // einzelnes neues Bild sofort sichern; große Mengen (Backup) erst, wenn sie in IndexedDB liegen
  RVDB.save(); return true; }
const rivalName = r => (rivalEditLoad()[r[0]] || {}).name || r[1];
const rivalNick = r => (rivalEditLoad()[r[0]] || {}).nick || rivalNickDefault(r);
const rivalNickDefault = r => r[0] === "rvA2" ? archStage(rivalLevel(r)) : r[0] === "rv41" ? dekuStage(rivalLevel(r)) : r[2];
const rivalImg = (r, ctx) => { const E = rivalEditLoad()[r[0]] || {}; if (E.forms && typeof rivalFormKey === "function") { const k = rivalFormKey(r, ctx); if (k && E.forms[k]) return E.forms[k]; } return E.img || null; };   // 3.192: Bilder je Form
/* 3.194 (Paul: „Liga B ist zu leicht zu erreichen und alle ab einschließlich Yuki sind bereits S-Rang – einen Rang niedriger als im originalen Werk. Die Charaktere sollten
   keine neuen Level bekommen, sondern die Grenzen passend verschoben werden“): B ab 60 statt 55, S ab 78 statt 80. Prüfstein ist die Regel aus 2.43 (eine Liga unter dem
   Rang im Werk): Nationale Jäger und Sondergrad (Reed 79,6, Yuki 78,6) → S; S-Rang-Jäger (schwächster Lim Tae-Gyu 65,5) → A, die Grenze 65 passt also weiter;
   A-Rang-Jäger (Woo Jinchul 64,8, Kim Chul Grundlevel 60) → B; B-Rang-Jäger (Kang Taeshik 54,6) standen teils schon in B und gehören nach C.
   3.196 (Paul: „Ja, das ist noch besser“): C ab 50 statt 40 – C war mit 40 Rivalen sonst mit Abstand die größte Liga. Schwächere (Shinso, Sero, Mineta, vorerst Deku) stehen in D.
   Eine Quelle für tierOf und LEAGUES. Nicht betroffen: Schattengrade, Prüfungen, Stufen von Jinwoo und Deku, Truhen fürs Überholen ab 55. */
/* 3.244 (Paul): „Liga B eher bis 68–70“ → B 60–70, A 70–80, S 80–90 (nach MEN_PCT ≈ Top 7,6 % / 2,5 % / 0,7 %) */
const RANG_AB = [0, 20, 50, 60, 70, 80, 90], RANG_ALT = [0, 20, 40, 55, 65, 80, 90];   // E D C B A S Legende
const RANG_TX = [["E-Rang", "#6E7681"], ["D-Rang", "#95A1AF"], ["C-Rang", "#C8874A"], ["B-Rang", "#5DBE8B"], ["A-Rang", "#4DA8FF"], ["S-Rang", "#A98BFF"], ["Legende", "#E3AE4A"]];
/* 3.200 (Pauls Wunsch): Die Klassen-Zuschläge heben alle Rivalen an – die Rang- und Liga-Grenzen wandern um denselben Betrag mit (rangSh),
   sonst würden am Ende Figuren zu Legenden, die keine sind. Gilt für alle, auch für dich. Die Simulation setzt RANG_SIM auf den Zuschlag ihrer Klasse. */
let RANG_SIM = null;
const rangSh = () => RANG_SIM != null ? RANG_SIM : S && typeof clsBoost === "function" ? clsBoost() : 0;
const rangAb = i => RANG_AB[i] + rangSh();
const tierOf = L => { L -= rangSh(); let k = 0; while (k < 6 && L >= RANG_AB[k + 1]) k++; return RANG_TX[k]; };

/* ---------- Erweiterung 1.95 auf 99 Rivalen + Du = 100 (Pauls Wunsch) ----------
   Zusätzliche Figuren [ID, Name, Beiname, Grundlevel]; Trend und Schwankung werden aus der ID abgeleitet.
   2.18 (Pauls Wunsch, Solo-Leveling-Reihenfolge wie im Werk): Schatten-Großmarschall > Ameisenkönig > Nationale Jäger (Thomas > Liu > Reed)
   > Kommandant der Ritter > S-Rang-Jäger (Go > Cha > Choi > Baek > Hwang) > Statue. Betroffen rv66, rv71, rv75, rv79, rv74, rv06, rv48, rv07, rv80, rv25, rv10, rv49.
   2.09 (Pauls Wunsch): Legenden und S-Rang nur noch bekannte Figuren (auf dem Gerät umbenannt) – die 7 erfundenen dort
   (rv03, rv04, rv54, rv55, rv56, rv58, rv69) stehen jetzt in B, C und D. Danach 6 Legenden, 10 im S-Rang. */
[
  ["rv52", "Kazuma Hidaka", "Der Ewige", 96.4], ["rv53", "Seiji Amano", "Himmelsrichter", 94.0], ["rv54", "Tenma Kuze", "Der Ehrgeizige", 61.5], ["rv55", "Hyōga Saeki", "Kalter Kopf", 57.8],
  ["rv56", "Rintarō Oki", "Der Weise", 52.3], ["rv57", "Gen Tsurugi", "Klingenmeister", 91.7], ["rv58", "Daigo Kanzaki", "Der Grobe", 46.7], ["rv59", "Toshirō Ebina", "Der stille Riese", 90.3],
  ["rv60", "Kenshin Ōtori", "Phönixflügel", 89.2], ["rv61", "Jūzō Akagi", "Roter Berg", 87.8], ["rv62", "Sōma Hirose", "Klarer Blick", 86.6], ["rv63", "Akihiko Sone", "Der Unbeugsame", 84.9],
  ["rv64", "Raiku Tōyama", "Donnerhall", 84.0], ["rv65", "Mamoru Ise", "Der Beschützer", 83.1], ["rv66", "Kyōsuke Nanba", "Nordlicht", 84.0], ["rv67", "Tadashi Hōjō", "Eiserne Regel", 81.2],
  ["rv68", "Shinsuke Kōda", "Wellenbrecher", 80.6], ["rv69", "Takao Unno", "Tagträumer", 27.4],
  ["rv70", "Isao Kamata", "Der Stratege", 78.4], ["rv71", "Kōsei Arita", "Der Taktgeber", 78.6], ["rv72", "Michio Sano", "Felsenfaust", 76.0], ["rv73", "Haruki Chiba", "Der Ausdauernde", 75.2],
  ["rv74", "Yasuhiro Kōno", "Grauer Wolf", 72.5], ["rv75", "Tōru Ebihara", "Morgenstern", 77.8], ["rv76", "Kenichi Tsuda", "Der Schmied", 71.0], ["rv77", "Ryūnosuke Hata", "Drachenatem", 70.1],
  ["rv78", "Kōhei Sugawara", "Windbrecher", 68.6], ["rv79", "Eita Itami", "Schmerzlos", 75.6], ["rv80", "Shigeru Wada", "Bergführer", 66.2], ["rv81", "Kōki Mutō", "Stahlseele", 65.5],
  ["rv82", "Daisaku Hino", "Funkenschlag", 63.6], ["rv83", "Hirotaka Mizuno", "Wasserläufer", 61.6], ["rv84", "Tsuyoshi Kanda", "Der Starke", 58.0], ["rv85", "Seiichi Ōba", "Pflichtbewusst", 56.6],
  ["rv86", "Junpei Kase", "Der Lernende", 54.6], ["rv87", "Masato Sekine", "Feste Burg", 51.4],
  ["rv88", "Kōji Uchida", "Der Aufschieber", 47.2], ["rv89", "Takeshi Noda", "Gutes Herz", 43.4], ["rv90", "Shūhei Ōishi", "Spätzünder", 39.8],
  ["rv91", "Nobu Ōkubo", "Der Müde", 34.0], ["rv92", "Teruo Hamada", "Snack-König", 32.4], ["rv93", "Masaki Inoue", "Ausreden-Meister", 30.6], ["rv94", "Ichirō Kuroda", "Couchpilot", 28.8],
  ["rv95", "Hisashi Taguchi", "Der Vergessliche", 26.0], ["rv96", "Kazuo Ōno", "Graue Maus", 23.2], ["rv98", "Tatsuo Iida", "Nachteule", 15.5]
  /* 2.05: rv97 „Der Gemächliche“ (doppelt zu „Der Gemütliche“) und rv99 „Der Schlafwandler“ (doppelt zu „Der Schläfer“) entfernt,
     damit es mit den beiden Erzrivalen wieder 100 sind */
].forEach(([id, n, k, b]) => { const h = hashStr(id + ":t"); RIVALS.push([id, n, k, b, b >= 65 ? (h - 0.35) * 0.06 : (h - 0.4) * 0.15, 0.5 + hashStr(id + ":a") * 0.9]); });

/* ---------- Rangliste mit Anime-Figuren (2.31–2.37) ----------
   2.37 (Pauls Korrektur, 12.12.2026): Pauls eigene Auswahl (39 Figuren aus seinem Gerät, Stand 11.12.) bleibt auf ihren bisherigen Plätzen und Levels;
   die übrigen Plätze sind mit Figuren aus Solo Leveling, Hunter x Hunter, My Hero Academia und Jujutsu Kaisen gefüllt (ohne von ihm abgewählte).
   Jinwoos Schatten nicht in den 100: Bellion, Igris, Tank raus; Beru → Ameisenkönig, Tusk → Kargalgan, Iron → Kim Chul, Greed → Hwang Dongsuk.
   Bakugo nur als Erzrivale. Die Grundlevel sind wieder die von vor 2.31 (RIVALS oben). */
/* 2.33 (Pauls Wunsch, 12.12.2026): Jinwoo ist Erzrivale – seine Schatten stehen nicht zusätzlich in den 100. Ersetzt: Bellion → Neferpitou (rv80),
   Beru → Yuki Tsukumo (rv24), Igris → Hajime Kashimo (rv31), Kargalgan/Tusk → Knuckle Bine (rv42), Kim Chul/Iron → Kang Taeshik (rv46).
   Geladene Namen aus der Datei werden auf dem Gerät einmalig getauscht (S.rivals.sw233). [ID, alter Name, neuer Name, Beiname, Typ, Werk] */
const RIVAL_SWAP_233 = [["rv80", "Bellion", "Neferpitou", "Königliche Wache", "A", "Hunter x Hunter"], ["rv24", "Beru", "Yuki Tsukumo", "Sondergrad", "K", "Jujutsu Kaisen"], ["rv31", "Igris", "Hajime Kashimo", "Der Blitzgott", "A", "Jujutsu Kaisen"]];
/* Namen aller 97 Plätze fest im Code (seit 2.35; Stand 2.37). [Name, Beiname, Typ, Werk] */
const RIVAL_NAMES_232 = {
  rv52: ["Satoru Gojō", "The Honoured One", "P", "Jujutsu Kaisen"],
  rv01: ["Sosuke Aizen", "Master of Illusions", "I", "Bleach"],
  rv53: ["Yujiro Hanma", "The Ogre", "K", "Baki"],
  rv02: ["Kisuke Urahara", "The Genius in the Hat", "I", "Bleach"],
  rv57: ["Meruem", "King of the Chimera Ants", "K", "Hunter x Hunter"],
  rv59: ["All Might", "The Symbol of Peace", "K", "My Hero Academia"],
  rv60: ["Isaac Netero", "Ten Thousand Thanks", "A", "Hunter x Hunter"],
  rv61: ["Whitebeard", "The Strongest Man Alive", "K", "One Piece"],
  rv62: ["Yuta Okkotsu", "The Special Grade", "V", "Jujutsu Kaisen"],
  rv51: ["Frieza", "Emperor of the Universe", "K", "Dragon Ball"],
  rv63: ["Toji Fushiguro", "The Sorcerer Killer", "A", "Jujutsu Kaisen"],
  rv64: ["Kenpachi Zaraki", "The Mad Man", "K", "Bleach"],
  rv66: ["Neferpitou", "Königliche Wache", "A", "Hunter x Hunter"],
  rv65: ["Chrollo Lucilfer", "Head of the Spider", "I", "Hunter x Hunter"],
  rv67: ["Ameisenkönig", "The Ant King", "A", "Solo Leveling"],
  rv68: ["Levi Ackermann", "Humanity's Strongest", "A", "Attack on Titan"],
  rv50: ["Yuki Tsukumo", "Sondergrad", "K", "Jujutsu Kaisen"],
  rv71: ["Thomas Andre", "The Goliath", "V", "Solo Leveling"],
  rv70: ["Vegeta", "Prince of All Saiyans", "K", "Dragon Ball"],
  rv75: ["Liu Zhigang", "China's Strongest", "A", "Solo Leveling"],
  rv05: ["Roronoa Zoro", "The Pirate Hunter", "K", "One Piece"],
  rv72: ["Hisoka", "The Magician", "I", "Hunter x Hunter"],
  rv79: ["Christopher Reed", "The Fortress", "K", "Solo Leveling"],
  rv73: ["Byakuya Kuchiki", "Thousand Cherry Blades", "A", "Bleach"],
  rv74: ["Hajime Kashimo", "Der Blitzgott", "A", "Jujutsu Kaisen"],
  rv76: ["Nanami Kento", "The Overtime Slayer", "I", "Jujutsu Kaisen"],
  rv06: ["Go Gunhee", "The Old Lion", "K", "Solo Leveling"],
  rv77: ["Biscuit Oliva", "Mr. Unchained", "K", "Baki"],
  rv48: ["Cha Hae-In", "The Blade Dancer", "A", "Solo Leveling"],
  rv78: ["Silva Zoldyck", "Oberhaupt der Zoldycks", "K", "Hunter x Hunter"],
  rv07: ["Choi Jong-In", "The Ultimate Hunter", "I", "Solo Leveling"],
  rv80: ["Kargalgan", "The High Orc Shaman", "I", "Solo Leveling"],
  rv25: ["Baek Yoonho", "The White Tiger", "K", "Solo Leveling"],
  rv81: ["Hawks", "Wing Hero", "K", "My Hero Academia"],   // 3.104: ersetzt Grimmjow (Pauls Wunsch, MHA-Lücke 64–91 für Dekus Saga)
  rv23: ["Hakari Kinji", "Der Glücksspieler", "V", "Jujutsu Kaisen"],
  rv10: ["Hwang Dong-Su", "The Vengeful Brother", "K", "Solo Leveling"],
  rv82: ["Illumi Zoldyck", "Der Nadelmann", "A", "Hunter x Hunter"],
  rv24: ["Mirko", "Rabbit Hero", "A", "My Hero Academia"],
  rv49: ["Statue of God", "The Smiling Statue", "K", "Solo Leveling"],
  rv08: ["Kurapika", "Der letzte Kurta", "I", "Hunter x Hunter"],
  rv83: ["Killua Zoldyck", "Der Blitz", "A", "Hunter x Hunter"],
  rv54: ["Shoto Todoroki", "Feuer und Eis", "K", "My Hero Academia"],
  rv26: ["Hwang Dongsuk", "Dongsoos großer Bruder", "V", "Solo Leveling"],
  rv27: ["Choso", "Der älteste Bruder", "V", "Jujutsu Kaisen"],
  rv09: ["Mirio Togata", "Lemillion", "A", "My Hero Academia"],
  rv84: ["Kim Chul", "The Iron Wall", "V", "Solo Leveling"],
  rv55: ["Kai Chisaki", "Overhaul", "V", "My Hero Academia"],
  rv28: ["Megumi Fushiguro", "Zehn Schatten", "I", "Jujutsu Kaisen"],
  rv85: ["Shota Aizawa", "Eraser Head", "P", "My Hero Academia"],
  rv29: ["Kite", "Gings Schüler", "P", "Hunter x Hunter"],
  rv86: ["Endeavor", "Flame Hero", "K", "My Hero Academia"],   // 3.104: ersetzt Biscuit Krueger
  rv11: ["Feitan Portor", "Die Pein", "A", "Hunter x Hunter"],
  rv30: ["Mei Mei", "Die Söldnerin", "I", "Jujutsu Kaisen"],
  rv12: ["Best Jeanist", "Der Faserheld", "I", "My Hero Academia"],
  rv56: ["Knuckle Bine", "Der Zinseintreiber", "V", "Hunter x Hunter"],
  rv31: ["Tamaki Amajiki", "Suneater", "V", "My Hero Academia"],
  rv87: ["Kang Taeshik", "Der Assassine", "A", "Solo Leveling"],
  rv13: ["Baruka", "The Ice Elf Chief", "A", "Solo Leveling"],
  rv32: ["Toge Inumaki", "Verfluchte Sprache", "P", "Jujutsu Kaisen"],
  rv14: ["Noritoshi Kamo", "Blutmanipulation", "I", "Jujutsu Kaisen"],
  rv33: ["Nobara Kugisaki", "Hammer und Nägel", "P", "Jujutsu Kaisen"],
  rv34: ["Fumikage Tokoyami", "Dark Shadow", "P", "My Hero Academia"],
  rv15: ["Momo Yaoyorozu", "Die Erschafferin", "I", "My Hero Academia"],
  rv88: ["Eijiro Kirishima", "Red Riot", "V", "My Hero Academia"],
  rv35: ["Panda", "Der Panda mit drei Kernen", "K", "Jujutsu Kaisen"],
  rv58: ["Himiko Toga", "Die Verwandlerin", "A", "My Hero Academia"],
  rv36: ["Shoot McMahon", "Die schwebenden Hände", "P", "Hunter x Hunter"],
  rv16: ["Tenya Iida", "Ingenium", "A", "My Hero Academia"],
  rv37: ["Woo Jinchul", "Der Aufseher", "I", "Solo Leveling"],
  rv38: ["Hitoshi Shinso", "Gehirnwäsche", "I", "My Hero Academia"],
  rv03: ["Ochaco Uraraka", "Uravity", "I", "My Hero Academia"],
  rv89: ["Momo Nishimiya", "Die Besenhexe", "A", "Jujutsu Kaisen"],
  rv17: ["Lim Tae-Gyu", "Der Bogenschütze", "P", "Solo Leveling"],
  rv39: ["Leorio Paradinight", "Der angehende Arzt", "I", "Hunter x Hunter"],
  rv40: ["Kasumi Miwa", "Die Schwertkämpferin", "A", "Jujutsu Kaisen"],
  rv90: ["Present Mic", "Voice Hero", "P", "My Hero Academia"],
  rv18: ["Mai Zenin", "Die Zwillingsschwester", "P", "Jujutsu Kaisen"],
  rv41: ["Izuku Midoriya", "Deku", "K", "My Hero Academia"],   // 3.54: ersetzt Zushi – dritter Erzrivale (wächst aktiv, Bakugo folgt ihm)
  rv19: ["Denki Kaminari", "Chargebolt", "A", "My Hero Academia"],
  rv42: ["Kyoka Jiro", "Earphone Jack", "P", "My Hero Academia"],
  rv43: ["Akainu", "Absolute Justice", "K", "One Piece"],
  rv44: ["Star and Stripe", "America's Number One", "K", "My Hero Academia"],
  rv91: ["Lee Joohee", "Die Heilerin", "I", "Solo Leveling"],
  rv04: ["Escanor", "The Lion's Sin of Pride", "K", "Seven Deadly Sins"],
  rv92: ["Yoo Jinho", "Der treue Freund", "I", "Solo Leveling"],
  rv45: ["Minoru Mineta", "Grape Juice", "P", "My Hero Academia"],
  rv93: ["Cell", "The Perfect Being", "V", "Dragon Ball"],
  rv20: ["Mina Ashido", "Pinky", "A", "My Hero Academia"],
  rv94: ["Song Chiyul", "Der alte Kampflehrer", "I", "Solo Leveling"],
  rv46: ["Hanta Sero", "Cellophane", "A", "My Hero Academia"],
  rv69: ["Mashirao Ojiro", "Tailman", "K", "My Hero Academia"],
  rv95: ["Broly", "The Legendary Super Saiyan", "K", "Dragon Ball"],
  rv21: ["Yuga Aoyama", "Can't Stop Twinkling", "P", "My Hero Academia"],
  rv96: ["Gon Freecss", "Der Junge von Whale Island", "K", "Hunter x Hunter"],   // 3.131: ersetzt Goreinu (Pauls Wunsch)
  rv47: ["Toru Hagakure", "Invisible Girl", "P", "My Hero Academia"],
  rv22: ["Park Heejin", "Magierin der Weißen Tiger", "I", "Solo Leveling"],
  rv98: ["Hanatarō Yamada", "Der Heiler der 4. Division", "I", "Bleach"]   // 3.143: ersetzt Sung Jinah (keine Kämpferin, Pauls Wunsch)
};
const RIVAL_KEEP_237 = ["rv52", "rv01", "rv53", "rv02", "rv57", "rv59", "rv60", "rv61", "rv62", "rv51", "rv63", "rv64", "rv65", "rv67", "rv68", "rv71", "rv70", "rv75", "rv05", "rv72", "rv79", "rv73", "rv76", "rv06", "rv77", "rv48", "rv07", "rv80", "rv25", "rv81", "rv10", "rv49", "rv26", "rv84", "rv13"];   // Pauls eigene Plätze (Bilder aus seiner Sicherung)
for (const r of RIVALS) { const x = RIVAL_NAMES_232[r[0]]; if (x) { r[1] = x[0]; r[2] = x[1]; r[8] = x[2]; r[9] = x[3]; } }
/* 2.39 (Pauls Wunsch „Ränge und Werte genau prüfen“): Grundlevel der aufgefüllten Figuren nach dem Rang im Werk neu gesetzt.
   Solo Leveling nach offiziellem Jäger-Rang (S ≈ 64–70 wie Pauls eigene Auswahl, A ≈ 53–58, B ≈ 41–48, C ≈ 33–37, D ≈ 26, E ≈ 18);
   MHA nach Heldenrangliste und Kämpfen (Best Jeanist Nr. 3 > Aizawa, Mirio > Overhaul/Aizawa); JJK nach Grad und Duellen (Hakari besiegt Kashimo);
   HxH nach Kämpfen (Silva ≈ Chrollo-Nähe, Biscuit/Feitan über Kite). Pauls eigene Figuren bleiben unverändert.
   Korrektur: Greed ist Hwang Dongsoos Schatten (steht schon als Hwang Dong-Su auf rv10), rv26 ist jetzt sein Bruder Hwang Dongsuk (C-Rang). */
const RIVAL_BASE_239 = { rv78: 78, rv23: 74, rv74: 72, rv82: 70, rv86: 66, rv80: 65, rv08: 65, rv27: 64.5, rv24: 64, rv83: 63.8, rv11: 63.3, rv09: 63.2, rv30: 62.5, rv54: 62, rv12: 61, rv28: 60, rv55: 58, rv29: 58, rv84: 57, rv85: 55.5, rv56: 55, rv37: 55, rv31: 54, rv32: 53, rv17: 53, rv36: 52, rv14: 51, rv58: 50.5, rv34: 50, rv35: 50, rv87: 48, rv88: 48, rv03: 47.5, rv33: 47, rv16: 47, rv15: 46, rv90: 43.5, rv19: 43, rv22: 43, rv89: 42, rv91: 41, rv20: 41, rv40: 40.5, rv42: 40, rv46: 39, rv39: 38, rv26: 36, rv41: 34.5, rv94: 34, rv69: 34, rv21: 33, rv45: 32, rv96: 30.5, rv47: 30, rv43: 29, rv44: 26.5, rv92: 26, rv04: 22.5, rv93: 22, rv95: 18, rv98: 12 };
for (const r of RIVALS) if (RIVAL_BASE_239[r[0]] != null) r[3] = RIVAL_BASE_239[r[0]];
/* 2.43 (Pauls Hinweis „Woo Jinchul ist im Anime oberes A, hier C“ und Wunsch „lieber Platz 75–85, wenn es realistisch passt“):
   1) Solo Leveling oben nach fester Regel: eine Liga tiefer als der Jäger-Rang im Werk, innerhalb der Liga nach Stand in der Welt.
      Nationale Jäger (über S) → S− (80–83) · S-Rang → A (66–74) · A-Rang → B (60–64). 2.39 hatte S-Rang bei 64–70 verankert (≈ 1,5 Ligen zu tief).
      Korrekturen: Lim Tae-Gyu ist S-Rang (eher schwacher S), nicht A. Baruka ist ein S-Rang-Monster (stärker als Kim Chul). Woo Jinchul = stärkster A-Rang.
   2) Realismus-Boden unten: Die Skala ist unten an echten Menschen geeicht (Ø Mann 38, Paul ≈ 50 ≈ Top 22 %). Ausgebildete Kämpfer mit Kräften
      (B/C-Rang-Jäger, Kern der Klasse 1-A, Profihelden, Grad 3+, Hunter mit Nen) stehen deshalb über Paul (≥ 51,5). Unter ihm bleiben nur Schwache
      mit Kräften (E/D-Jäger, Prüflinge, schwächste Schüler, Kind) zwischen 36 und 48,5 sowie Nicht-Kämpfer (Jinah, Tonpa, Ijichi).
      Ergebnis: Paul mit Level 48–51 ≈ Platz 80–84 statt ≈ 65. Statue of God (ohne Rang) bleibt. */
const RIVAL_BASE_243 = {
  rv71: 82.5, rv75: 82, rv67: 81.5, rv79: 81, rv06: 74, rv48: 73, rv07: 72.5, rv25: 72, rv10: 71, rv80: 68, rv13: 67.5, rv17: 66.5, rv37: 64, rv84: 60,   // Solo Leveling oben
  rv85: 57, rv31: 56.5, rv56: 56, rv32: 55, rv36: 55, rv87: 55, rv14: 54.5, rv90: 54.5, rv34: 54, rv35: 54, rv88: 53.5, rv58: 53.5,             // über Paul
  rv03: 53, rv16: 53, rv15: 53, rv33: 53, rv22: 53, rv91: 52.5, rv89: 52.5, rv19: 52, rv20: 52, rv18: 52, rv40: 52, rv39: 52, rv26: 52, rv94: 52,
  rv38: 48.5, rv42: 48, rv46: 47.5, rv69: 46.5, rv41: 46, rv21: 45, rv45: 44, rv47: 43, rv96: 42.5, rv43: 42, rv92: 40, rv44: 38, rv95: 36 };   // unter Paul
for (const r of RIVALS) if (RIVAL_BASE_243[r[0]] != null) r[3] = RIVAL_BASE_243[r[0]];
/* 3.143: Hanatarō Yamada ersetzt Sung Jinah – schwacher Shinigami mit Kräften (7. Offizier der Heiler-Division), nach der Regel aus 2.43 unter Paul */
for (const r of RIVALS) if (r[0] === "rv98") r[3] = 43.5;

/* ---------- Trends ausgleichen (ab 1.96, Pauls Wunsch) ----------
   Wer sich nicht verbessert, soll im Rang kaum fallen: Trends zufällig nach oben oder unten (fest je ID),
   danach je Level-Band (15 Level) auf Mittelwert 0 gebracht. Die Gruppe bleibt im Schnitt gleich, einzelne steigen oder fallen. */
(() => {
  const band = r => Math.floor(r[3] / 15), sum = {}, cnt = {};
  for (const r of RIVALS) { r[4] = (hashStr(r[0] + ":t2") - 0.5) * (r[3] >= 65 ? 0.06 : 0.08); /* 2.13: unter 65 halbiert (vorher 0,16) */ sum[band(r)] = (sum[band(r)] || 0) + r[4]; cnt[band(r)] = (cnt[band(r)] || 0) + 1; }
  for (const r of RIVALS) r[4] -= sum[band(r)] / cnt[band(r)];
  /* 2.11 (Pauls Wunsch): Die Top 3 starten 2 Level tiefer und wachsen in etwa einem Jahr wieder hinein (+2 Level / 52 Wochen) */
  for (const r of RIVALS) if (["rv52", "rv01", "rv53"].includes(r[0])) { r[4] = 2 / 52; r[7] = r[3] + 2; }   // 2.12: Deckel = alter Wert, nicht darüber hinaus
})();
/* 3.19 (Pauls Wunsch): Kim Sangshik („Der E-Rang-Veteran“) gehört in Liga E – Grundlevel 18,5 statt 36, kein Trend (ein Veteran stagniert),
   mit seiner Schwankung ≈ 17–20. Nach dem Trend-Ausgleich gesetzt, damit die Trends aller anderen Rivalen gleich bleiben.
   Im laufenden Turnier bleibt er, wie ausgelost (T.lv); ab dem nächsten Turnier mit dem neuen Level. */
for (const r of RIVALS) if (r[0] === "rv95") { r[3] = 18.5; r[4] = 0; }
/* 2.55 (Pauls Wunsch, 13.12.2026): Duelle der Rivalen innerhalb ihrer Welt sollen realistisch ausgehen, z. B. soll Thomas Andre gegen
   andere aus Solo Leveling fast immer gewinnen – aber spannend bleiben. Rivalen kämpfen im Turnier mit Φ(ΔKampfwert / 7,5) plus kleiner
   Tagesform (±1–2): 5 Level Abstand ≈ 75 %, 10 ≈ 91 %. Durchgespielt (Kanon-Paare je Welt, jetzt und in einem Jahr):
   - Solo Leveling: die vier an der Spitze lagen in 1,6 Level (Thomas gegen Liu, Reed, Ameisenkönig 53–58 %). Nach Werk Thomas klar Nr. 1
     der Welt, Liu Nr. 2 (knapp dahinter), Reed Nr. 3. Neu: Thomas S (86,5), Nationale Jäger S− (80–81) wie in der Regel von 2.43.
     Thomas: gegen Liu ≈ 77 %, Reed/Ameisenkönig ≈ 80 %, alle S-Rang-Jäger ≥ 95 %. Korea: Go Gunhee (früher Koreas Stärkster) vor Cha Hae-In,
     dann Choi Jong-In ≈ Baek Yoonho.
   - Hunter x Hunter: Meruem gegen Netero nur 63 % – Netero konnte ihm im Werk nichts anhaben. Meruem 93,5, Netero 87,5 → ≈ 79 %,
     Netero bleibt vor Neferpitou (≈ 67 %) und Chrollo (≈ 71 %).
   - Jujutsu Kaisen: Kashimo (Kampf auf Augenhöhe mit Hakari) war gleichauf mit Nanami → Nanami 69,5 (Kashimo ≈ 62 %).
   - Die übrigen Welten passten (Gojō gegen Yuta 90 %, All Might gegen alle ≥ 97 %, Aizen gegen Urahara 63 %, Whitebeard gegen Zoro 94 %,
     Frieza gegen Vegeta 82 %, Yujiro gegen Oliva 100 %).
   Trends ab Level 60 auf ein Drittel (höchstens ±0,5 Level im Jahr): Mit vollen Trends kippte die Ordnung in ein bis zwei Jahren
   (z. B. Choi schlägt Cha 64 %, Go Gunhee rückt an die Nationalen heran, Todoroki fällt Richtung Kirishima). Gefestigte Figuren bewegen sich langsamer;
   die ruhige Schwankung bleibt. Die Top 3 behalten ihr Wachstum (2.11). Pauls Platz ändert sich nicht (alle Geänderten stehen weit über ihm). */
const RIVAL_BASE_255 = { rv71: 86.5, rv75: 81, rv67: 80.5, rv79: 80, rv06: 75, rv48: 73, rv07: 72, rv25: 71.5, rv10: 75, rv57: 93.5, rv60: 87.5, rv76: 69.5 };   // 3.245 (Paul): Hwang Dong-Su 71 → 75, durch den Boost deutlich über normalen S-Rang-Jägern
for (const r of RIVALS) {
  if (RIVAL_BASE_255[r[0]] != null) r[3] = RIVAL_BASE_255[r[0]];
  if (r[3] >= 60 && !["rv52", "rv01", "rv53"].includes(r[0])) r[4] /= 3;
}
/* 2.96 (Pauls Wunsch, 15.12.2026): Legenden neu geordnet und ohne Sonderwachstum.
   Maßstab wie in der ganzen Rangliste: Stand in der eigenen Welt, bei direkten Fähigkeiten (Unendlichkeit, Unsterblichkeit/Hypnose) zählen diese.
   Gojō ≈ Aizen (Patt, 52 %) > Yujiro (Gipfel seiner Welt, nie richtig verloren; kommt aber nicht durch Unendlichkeit/Hōgyoku)
   ≈ Urahara (Kidō/Siegel gegen Yujiros Körper: offen, 53 %) ≈ Meruem > All Might. Yujiro vor Meruem (55 %) und All Might (67 %).
   Die +2 Level/Jahr der Top 3 (2.11/2.12) fallen weg: Alle sechs wachsen gleich und nur minimal (+0,25 Level/Jahr, Deckel +1),
   damit die Siegchancen untereinander dauerhaft gleich bleiben. Meruem gegen Netero bleibt ≈ 77 %. */
const RIVAL_LEGEND_296 = { rv52: 96.4, rv01: 96.0, rv53: 94.0, rv02: 93.5, rv57: 93.0, rv59: 90.8 };
/* 3.104/3.105: Hawks (Nr. 2, schnellster Held, wenig Durchschlagskraft) 70, Endeavor (Nr. 1 nach All Mights Rücktritt, klar stärker
   als Hawks, aber weit hinter All Mights Bestform 91) 78 */
for (const r of RIVALS) if (r[0] === "rv81") r[3] = 70; else if (r[0] === "rv86") r[3] = 78;
/* 3.106–3.113 (Pauls Wunsch): Mirio und Shoto wachsen in ihrer Rolle weiter (Stützpunkte, dazwischen linear, danach fest):
   Mirio (Potenzial zur Nummer 1, All Mights Nachfolger): 57 heute → 75 Ende 2028 → 85 Ende 2030 → 89 Ende 2032.
   Shoto (übertrifft seinen Vater): 55,5 → 74 Ende 2028 → 80 Ende 2030 (vor Endeavor 78) → 84 Ende 2032. Unabhängig von deinem Tempo. */
/* 3.145 (Pauls Hinweis „Mirio hat Klasse 1-A allein besiegt“): Start 63 statt 57 – zwischen Best Jeanist (60,7) und Mirko (64,8),
   klar vor Overhaul, Aizawa und Tamaki; gegen den Kern von 1-A ≈ 89–94 %. Ziele danach unverändert. Rückwirkend ab 22.12. (kein Sprung). */
const RIVAL_PATH = { rv09: [["2026-12-22", 63], ["2028-12-31", 75], ["2030-12-31", 85], ["2032-12-31", 89]], rv54: [["2026-12-22", 55.5], ["2028-12-31", 74], ["2030-12-31", 80], ["2032-12-31", 84]],
  /* 3.131 (Pauls Wunsch): Gon und Killua wachsen als Hauptfiguren unabhängig von dir – beide um 2030/31 an Silva, Chrollo und Neferpitou vorbei,
     Gon 2032 knapp unter Netero (87), Killua dicht dahinter; Meruem (93) bleibt der Stärkste in Hunter x Hunter. */
  rv96: [["2026-12-24", 62], ["2028-12-31", 72], ["2030-12-31", 82], ["2032-12-31", 88]], rv83: [["2026-12-24", 64], ["2028-12-31", 73], ["2030-12-31", 81], ["2032-12-31", 86]],
  /* 3.191 (Pauls Wunsch „Frieza ist ein absolutes Ausnahmetalent“): wurde nach wenigen Monaten Training golden und wächst weiter Richtung Black Frieza –
     85,5 heute → 87,5 Ende 2028 → 89 Ende 2030 → 90 Ende 2032 (Legende, weiter unter Broly). Cell (82) bleibt als „perfekte“ Form stehen. */
  rv51: [["2026-12-27", 85.5], ["2028-12-31", 87.5], ["2030-12-31", 89], ["2032-12-31", 90]] };
/* 3.131 Gon-san (Pauls Wunsch): Irgendwann in den nächsten 12 Monaten (zufällig, gespeichert in S.rivals.gon) rutscht Gon in den Gon-san-Zustand –
   Level 99, niemand kennt sein Limit. Er bleibt so lange darin, dass er ein ganzes Turnier bestreiten kann (bis zum Ende des ersten Turniers,
   das nach dem Beginn ausgelost wird). Danach hat er sein Nen verloren: Level 45, in 18 Monaten zurück auf seinem Pfad. */
const GON = { id: "rv96", san: 99, low: 45, rec: 548 };
const gonSt = () => (typeof S !== "undefined" && S && S.rivals && S.rivals.gon) || null;
function gonPlan(now = Date.now()) {
  const t0 = dayStart(now + (7 + Math.random() * 358) * DAY) + Math.floor(6 + Math.random() * 16) * 3600000;
  let s = tourStartFor(t0 + 5 * DAY); if (dayAdd(s, -5) < t0) s = dayAdd(s, TOUR.cycle);
  return { t0, t1: dayAdd(s, TOUR.days) };
}
const rpT = d => { const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd, 12).getTime(); };
function pathAt(P, t) { if (t <= rpT(P[0][0])) return P[0][1];
  for (let k = 1; k < P.length; k++) { const a = rpT(P[k - 1][0]), b = rpT(P[k][0]); if (t <= b) return P[k - 1][1] + (P[k][1] - P[k - 1][1]) * (t - a) / (b - a); } return P[P.length - 1][1]; }
function rivalPathL(id, t) { const P = RIVAL_PATH[id]; return P ? pathAt(P, t) : null; }
for (const r of RIVALS) if (RIVAL_PATH[r[0]]) { r[4] = 0; r[7] = 120; }
for (const r of RIVALS) if (RIVAL_LEGEND_296[r[0]] != null) { r[3] = RIVAL_LEGEND_296[r[0]]; r[4] = 0.25 / 52; r[7] = r[3] + 5; }   // 3.55: Deckel +5 statt +1 – die Größten wachsen langsam über 100 (Gojō in etwa 15 Jahren)
/* 3.187 (Pauls Auswahl 27.12.): Fünf starke Gegner für die Spitze statt Kim Sangshik, Ijichi, Tonpa, Junpei und Ponzu, die für ihn kein Ziel mehr waren.
   Eingeordnet nach den Leveln der jetzigen Spitze (Rivalen untereinander: Φ(Abstand / 7,5)):
   - Broly 93,5: überwältigt Vegeta (78) und Goku zugleich und schlägt Golden Frieza (85,5 → 86 %), verliert erst gegen eine Fusion. Patt mit Urahara, Meruem und
     Yujiro (94, nie besiegt, bleibt knapp davor); gegen Unendlichkeit und Hypnose (Gojō, Aizen) nur gut ein Drittel.
   - Cell 82 (3.188 mit 86 statt Makima 91 – Paul: „Alle in der Liste außer ihr sind wirklich Legenden“; 3.189 auf 82, Paul: „Cell sollte nicht über Frieza stehen“ –
     perfekt heißt: er wächst nicht mehr, Frieza ist das Ausnahmetalent, das nach wenigen Monaten Training golden wurde): besiegt Vegeta (78,4 → 68 %), Goku gibt gegen ihn auf,
     erst Gohan stoppt ihn. Klar unter Frieza (85,5 → 32 %: die Namek-Form schlägt er, die goldene nicht), weit unter Broly.
   - Escanor 90: mittags „The One“ (ein Hieb gegen Meliodas), nachts schwach – der Schnitt liegt knapp unter All Might. Größere Schwankung (±1,8).
   - Star and Stripe 88: Nummer 1 der USA, New Order; an rohe Kraft von All Might kommt sie nicht heran (35 %), klar über Endeavor (91 %).
   - Akainu 86,5: hält im Werk gegen Whitebeard (87,8) mit, bleibt knapp dahinter (43 %); klar über Zoro (91 %).
   Legenden wachsen wie die übrigen (+0,25 im Jahr, höchstens +5), Star and Stripe, Akainu und Cell bleiben gleich. */
const RIVAL_NEW_187 = { rv95: [93.5, 1], rv93: [82, 0.8], rv04: [90, 1.8], rv44: [88, 0.8], rv43: [86.5, 0.7] };   // Level, Schwankung
for (const r of RIVALS) { const x = RIVAL_NEW_187[r[0]]; if (!x) continue; r[3] = x[0]; r[5] = x[1]; r[4] = x[0] >= 90 ? 0.25 / 52 : 0; r[7] = x[0] >= 90 ? x[0] + 5 : undefined; }
/* 3.193 (Pauls Wunsch): Broly in Grundform „etwas schwächer, sodass er nur als Legendärer Super-Saiyajin Legende ist und sonst S oder sogar A“ – 86 statt 93,5,
   wächst wie die Legenden (+0,25 im Jahr), bleibt in Grundform aber unter 90. Legende wird er nur mit Zorn im Turnier (+2 je Niederlage, 03z_formen.js). */
for (const r of RIVALS) if (r[0] === "rv95") { r[3] = 84.5; r[4] = 0.25 / 52; r[7] = 89.5; }   // 3.197: 84,5 statt 86 (öfter Niederlagen → mehr Zorn)
/* 3.188 (Paul: „Nach den bisherigen Änderungen sollte Yuta etwas höher bewertet werden“): 89 statt 86,6. Zweitstärkster heutiger Jujuzist hinter Gojō (96,4 → 16 % für Yuta),
   vor Netero (87,5), Whitebeard (87,8) und Star and Stripe (88), knapp unter den Legenden Escanor (90) und All Might (90,8). */
for (const r of RIVALS) if (r[0] === "rv62") { r[3] = 89; r[4] = 0; }
/* Die fünf Ausgeschiedenen leben unter eigener Kennung weiter: im laufenden Turnier (T.alt), in der Schattenarmee, in Historie und Hall of Fame.
   [Kennung, Name, Beiname, Level, Trend, Schwankung, , , Typ, Werk] */
const RIVAL_GONE = [["rv95_alt", "Kim Sangshik", "Der E-Rang-Veteran", 18.5, 0, 1, , , "I", "Solo Leveling"], ["rv93_alt", "Kiyotaka Ijichi", "Der Assistent", 22, 0, 1, , , "I", "Jujutsu Kaisen"],
  ["rv04_alt", "Tonpa", "Der Neulingsbrecher", 22.5, 0, 0.7, , , "I", "Hunter x Hunter"], ["rv44_alt", "Junpei Yoshino", "Der Außenseiter", 38, 0, 1.4, , , "I", "Jujutsu Kaisen"], ["rv43_alt", "Ponzu", "Die Bienenhüterin", 42, 0, 0.9, , , "I", "Hunter x Hunter"]];
const RIVAL_PROF_ALT = { rv95_alt: [3,3,4,5,4], rv93_alt: [1,2,2,6,4], rv04_alt: [3,4,5,6,5], rv44_alt: [2,3,3,5,5], rv43_alt: [3,5,3,7,6] };
const RIVAL_SWAP_187 = Object.keys(RIVAL_NEW_187), rvAny = id => RIVALS.find(x => x[0] === id) || RIVAL_GONE.find(x => x[0] === id);
/* Eigene Namen und Bilder der alten Figuren ziehen mit um */
function rivalSwapEdits() { try { const E = rivalEditLoad(); let ch = false; for (const id of RIVAL_SWAP_187) if (E && E[id]) { if (!E[id + "_alt"]) E[id + "_alt"] = E[id]; delete E[id]; ch = true; } if (ch) rivalEditSave(); } catch (e) {} }
function rivalSwap187() {   // Migration rulesV 87
  rivalSwapEdits(); const mv = o => { if (o) for (const id of RIVAL_SWAP_187) if (o[id] != null) { o[id + "_alt"] = o[id]; delete o[id]; } }, R = S.rivals, X = S.shadow;
  if (R) { mv(R.passed); const A = R.arch, out = l => Array.isArray(l) ? l.filter(id => !RIVAL_SWAP_187.includes(id)) : l;
    if (A) { if (A.dkPass) A.dkPass = out(A.dkPass); if (A.jwPass) A.jwPass = out(A.jwPass); for (const k in A.grPass || {}) A.grPass[k] = out(A.grPass[k]); } }
  if (X) { mv(X.s); mv(X.c); }
  for (const h of S.hof || []) mv(h.pl);   // Hall of Fame: frühere Plätze bleiben bei den alten Figuren
  for (const h of S.hallLog || []) if (RIVAL_SWAP_187.includes(h.opp)) h.opp += "_alt";
  for (const c of S.ch || []) if (c.re && c.re.k === "rv" && c.re.ids) c.re.ids = c.re.ids.map(id => RIVAL_SWAP_187.includes(id) ? id + "_alt" : id);
  const T = S.tour; if (T && T.lv) T.alt = Object.fromEntries(RIVAL_SWAP_187.filter(id => T.lv[id] != null).map(id => [id, 1]));   // laufendes Turnier: alte Figuren kämpfen zu Ende
}
/* 3.188: ein für Makima gesetztes Bild oder ein eigener Name soll nicht bei Cell stehen (wird vorher gesichert) */
function dropRv93Edit() { try { const E = rivalEditLoad(); if (E && E.rv93) { store.set("grind.rivals.v1.vor3188", JSON.stringify({ rv93: E.rv93 })); delete E.rv93; rivalEditSave(); } } catch (e) {} }

/* ---------- Erzrivalen: Wachstumsmodell (3.177, Pauls Wunsch „von der Logik nochmal neu anfangen“) ----------
   Anlass: Bis 3.176 richteten sie sich nach dem Charakter-Level und der besten Woche der letzten 4 Wochen. Gekämpft wird aber mit dem Duelllevel, und das
   liegt durch Ausrüstung, Fähigkeiten und Form höher (Simulation Ende 2027: Level 75,9, Duelllevel 84,6 → 88 % gegen Jinwoo auf Level 76).
   Maßstab ist jetzt R = dein Duelllevel bei deiner durchschnittlichen Form der letzten 4 Wochen (gezählt zwischen 50 und 70 %), über etwa eine Woche geglättet. Jeder Rivale hat drei Eigenschaften:
   1. path – sein eigener Weg (Level je Datum), unabhängig von dir.
   2. Abstand – sein Ziel ist R + lead. Liegt sein Weg über dir, ist er bis zu hi Level vor dir; bist du weiter als sein Weg, fällt er höchstens lo Level zurück.
      Dazwischen gleitend (a je Level Unterschied). So bleibt jedes Duell offen, egal wie schnell du wächst.
   3. sp – sein Klettertempo: höchstens sp × rvF(Level) Level pro Woche (oben wird es zäher). Näher am Ziel schließt er in tau Wochen etwa ⅔ des Rests.
   Folgen: Ein Sprung (neue Waffe, Fähigkeit) verschafft dir einige Wochen Vorsprung. Stehst du still, stehen sie knapp vor dir auch. Fällst du zurück, warten sie;
   ihre Level sinken nie. Form über 70 % bleibt dein Vorteil, denn weiter ziehen sie nicht mit; unter 50 % ist sie dein Nachteil.
   Die Zeit-Schranken (90 nicht vor Ende Februar 2028 …), Stagnations-Regeln und die beste Woche entfallen: über 90 kommen sie nur, wenn du dort ankommst.
   Zustand S.rivals.arch = {t, P = R zuletzt, R = geglättet, Rn/Rk = Zwischenspeicher, bk, jw, dk, h: {Tag: [bk, jw, dk, R]}, msg, chest, ahead, mv}. */
const ARCH = { gap: 1.5, start: 10 }, DEKU = { start: 46.4 };
/* 3.182 (Pauls Wahl: harte Obergrenzen nach dem Potenzial der Figuren): Jinwoo als Schattenmonarch fast an der Spitze (118, klar über Gojō 97,5),
   Deku mit One For All 100 % / Symbol of Peace knapp über Gojō (100), Bakugo knapp darunter (97). Jeweils + fester Klassen-Zuschlag (clsBoost),
   damit sie mit allen anderen Rivalen mitwachsen. Darunter folgen sie wie seit 3.177 deinem Duelllevel; liegst du darüber, gewinnst du die Duelle klar. */
const ARCH_CAP = { jw: 118, dk: 100, bk: 97 };
const RVG = { v: 177, w: [0.5, 0.7], sm: 1, tau: 2, max: 120, bkHi: 3, hys: 0.5,
  jw: { sp: 2.1, a: 0.4, hi: 2.7, lo: 3, path: [["2026-12-26", 70], ["2027-12-31", 90], ["2028-12-31", 96], ["2029-12-31", 100.5], ["2030-12-31", 104], ["2032-12-31", 109]] },
  dk: { sp: 1.7, a: 0.35, hi: 2, lo: 3.5, path: [["2026-12-26", 66], ["2027-12-31", 87], ["2028-12-31", 93], ["2029-12-31", 97], ["2030-12-31", 100], ["2032-12-31", 104]] } };
const RVG_F = [[0, 1.5], [20, 1], [40, 0.75], [55, 0.55], [65, 0.45], [80, 0.35], [90, 0.25], [100, 0.15]];   // Klettern wird nach oben zäher
const rvF = L => RVG_F.filter(x => L >= x[0]).pop()[1];
const rvLead = (m, R, t) => { const x = m.a * (pathAt(m.path, t) - R); return x >= 0 ? m.hi * Math.tanh(x / m.hi) : m.lo * Math.tanh(x / m.lo); };
/* Ziele bei geglättetem Duelllevel R (D: Dekus jetziges Level). Bakugo läuft Deku mit wechselndem Abstand nach (bkOff), höchstens bkHi vor dir.
   Solange Deku selbst noch weit von seinem Ziel weg ist, misst sich Bakugo schon direkt an dir (u gleitet von 0 auf 1). */
function rvGoals(R, t, D) { const jw = R + rvLead(RVG.jw, R, t), dk = R + rvLead(RVG.dk, R, t), gap = Math.max(0, dk - D), u = clamp((gap - 1.5) / 2, 0, 1);
  return { jw, dk, bk: Math.min(R + RVG.bkHi, D + u * gap + bkOff(D, t)) }; }
const bkStep = (L, goal, dw) => goal <= L ? L : Math.min(goal, L + Math.max(1, RVG.dk.sp * rvF(L)) * dw);   // Bakugo zieht zügig nach (mindestens 1 Level pro Woche)
const rvMove = (L, goal, m, dw) => goal <= L ? L : Math.min(RVG.max, L + Math.min((goal - L) * (1 - Math.exp(-dw / RVG.tau)), m.sp * rvF(L) * dw));   // dw in Wochen; Level sinken nie
/* Deine durchschnittliche Form der letzten 4 Wochen (volle Tage), gezählt zwischen 50 und 70 % */
const rvForm = W => clamp(W, RVG.w[0], RVG.w[1]);
function archForm(now = Date.now()) {
  try { const h = tourWDays(dayAdd(dayStart(now), -1)), t0 = dayAdd(dayStart(now), -28); let n = 0, a = 0; for (const k in h) if (+k >= t0 && h[k] && h[k].W >= 0) { a += h[k].W; n++; } if (n) return a / n; } catch (e) {}
  return RVG.w[0];
}
/* Dein Duelllevel bei dieser Form. Neu gerechnet nur, wenn sich Attribute, Form, Fähigkeiten oder Ausrüstung merklich ändern (Rk). */
function archRef(now = Date.now()) {
  const A = S.rivals && S.rivals.arch;
  try {
    const v = tourMyVec(), w = Math.round(rvForm(archForm(now)) * 100) / 100, sk = typeof skParams === "function" ? skParams(now) : null, gs = typeof gearSk === "function" ? gearSk() : null;
    const key = Math.round(hashStr(JSON.stringify([APP_VERSION, duelVer(), v.map(x => Math.round(x * 5)), w, sk, gs], (k, x) => typeof x === "number" ? Math.round(x * 100) / 100 : x)) * 4294967296).toString(36);
    if (A && A.Rk === key && A.Rn > 0) return A.Rn;
    const Tp = tourTp(duelF(v), tourWb(w, 0), 0), L = duelRate(tourShift(v, Tp), Tp, sk, gs).L;
    if (A) { A.Rk = key; A.Rn = L; } return L;
  } catch (e) { return (A && A.Rn) || model().level; }
}
RIVALS.push(["rvA1", "Raiden Akagami", "Der Klassenrivale", 0, 0, 0, "arch"], ["rvA2", "Shun Kagemura", "", 0, 0, 0, "arch"]);
/* 3.54 (Pauls Wunsch 20.12.): Deku ersetzt Zushi (Platz rv41) und ist dritter Erzrivale, Start bei Zushis Level 46,4. Bakugo (rvA1) ist Dekus Rivale:
   Sein Ziel ist Dekus Level plus ein langsam schwankender Abstand (3.155, bkOff): im Mittel +1,2 bis Deku 55, +0,6 bei 65, −0,2 bei 75, −1,1 bei 85, −1,2 ab 95,
   dazu eine Welle von ±1,5 (45 und 110 Tage). Je näher Deku an 85 kommt, desto öfter liegt er vorn, aber auch danach schlägt Bakugo mal zurück. */
{ const z = RIVALS.find(r => r[0] === "rv41"); if (z) z[6] = "arch"; }
const BK_LEAD = 85;   // 3.115: One For All 100 % (Saga-Meldung)
const BK_M = [[55, 1.2], [65, 0.6], [75, -0.2], [85, -1.1], [95, -1.2]], BK_A = 1.5;
const bkMean = D => { if (D <= BK_M[0][0]) return BK_M[0][1]; for (let i = 1; i < BK_M.length; i++) if (D <= BK_M[i][0]) { const [a, x] = BK_M[i - 1], [b, y] = BK_M[i]; return x + (y - x) * (D - a) / (b - a); } return BK_M[BK_M.length - 1][1]; };
const bkWave = t => { const d = t / DAY; return 0.6 * Math.sin(2 * Math.PI * d / 45 + 1.3) + 0.4 * Math.sin(2 * Math.PI * d / 110 + 4.1); };
const bkOff = (D, t) => bkMean(D) + BK_A * bkWave(t);
const DEKU_STAGES = [[0, "Deku"], [55, "Full Cowling"], [65, "Shoot Style"], [75, "Blackwhip"], [85, "One For All 100 %"], [92, "Symbol of Peace"]];
const dekuStage = L => DEKU_STAGES.filter(s => L >= s[0]).pop()[1];
const isArch = r => !!r && r[6] === "arch";
const ARCH_STAGES = [[0, "The Weakest Hunter"], [30, "The Awakened"], [50, "The Player"], [65, "Shadow Commander"], [80, "Lord of Shadows"], [90, "The Shadow King"]];
const archStage = L => ARCH_STAGES.filter(s => L >= s[0]).pop()[1];
function archTick(now = Date.now()) {
  S.rivals = S.rivals || { passed: {} }; const R = archRef(now);
  let A = S.rivals.arch;
  if (!A) A = S.rivals.arch = { t: now, P: R, R, mv: RVG.v, bk: R + ARCH.gap, jw: ARCH.start, h: {}, msg: {}, chest: {} };
  if (A.mv !== RVG.v) { A.mv = RVG.v; A.R = A.P = R; delete A.ahead; delete A.r4; delete A.best; delete A.M; }   // 3.177: neuer Maßstab, die Stände bleiben
  archStep(A, R, now);
  A.h[dayKey(now)] = [A.bk, A.jw, A.dk, R].map(x => Math.round(x * 100) / 100);
  const ks = Object.keys(A.h).sort(); while (ks.length > 1100) delete A.h[ks.shift()];   // ab 2.04 ~3 Jahre (Verlauf in der Historie)
  return A;
}
/* Fortschreibung von A.t bis now bei Duelllevel R (archRef), höchstens tagesweise. Auch für die Simulation (3.151). */
function archStep(A, R, now) {
  if (A.dk == null) A.dk = DEKU.start; if (A.R == null) A.R = R;
  const span = Math.max(0, now - A.t), n = clamp(Math.ceil(span / DAY), 1, 800), dw = span / n / (7 * DAY);
  if (span > 0) for (let i = 1; i <= n; i++) {
    A.R += (R - A.R) * (1 - Math.exp(-dw / RVG.sm)); const t = A.t + span * i / n, g = rvGoals(A.R, t, A.dk);
    A.jw = rvMove(A.jw, g.jw, RVG.jw, dw); A.dk = rvMove(A.dk, g.dk, RVG.dk, dw); A.bk = bkStep(A.bk, rvGoals(A.R, t, A.dk).bk, dw);
    const cb = typeof clsBoost === "function" ? clsBoost(t) : 0;   // 3.182: Obergrenzen wachsen mit dem Klassen-Zuschlag wie alle Rivalen
    A.jw = Math.min(A.jw, ARCH_CAP.jw + cb); A.dk = Math.min(A.dk, ARCH_CAP.dk + cb); A.bk = Math.min(A.bk, ARCH_CAP.bk + cb);
  }
  if (!A.dkLead && A.dk >= BK_LEAD) A.dkLead = now;   // nur für die Saga-Meldung „One For All 100 %“
  A.P = R; A.t = Math.max(A.t, now);
  return A;
}
function archLevel(id, t) {
  const A = S && S.rivals && S.rivals.arch, i = id === "rvA1" ? 0 : id === "rvA2" ? 1 : 2;
  if (!A) return i === 1 ? ARCH.start : i === 2 ? DEKU.start : archRef() + ARCH.gap;
  const cur = i === 0 ? A.bk : i === 1 ? A.jw : (A.dk ?? DEKU.start);
  if (t >= A.t - 3600e3) return cur;
  const k = dayKey(t), ks = Object.keys(A.h).sort(); let v = null;
  for (const x of ks) { if (x <= k) v = A.h[x]; else break; }
  const pick = h => h && h[i] != null ? h[i] : i === 2 ? DEKU.start : cur;
  return v ? pick(v) : ks.length ? pick(A.h[ks[0]]) : cur;
}
/* ---------- Ligen (ab 1.95, seit 3.184 nach Duelllevel) ---------- */
/* 2.06 (Pauls Wunsch „Level 10 ist der niedrigste Rang, Level 50 noch kein B“): E-Liga unter 20, D 20–40 (Ø Mann ≈ 38), C 40–55, B 55–65;
   3.194/3.196: C ab 50, B ab 60, S ab 78 (RANG_AB). Alte Liga-Indizes werden einmalig umgerechnet (lgMigrate), damit kein falscher Aufstieg gemeldet wird. */
const LEAGUES = ["E", "D", "C", "B", "A", "S", "L"].map((k, i) => [k, k === "L" ? "Legenden" : "Liga " + k, RANG_AB[i], RANG_AB[i + 1] ?? 101, RANG_TX[i][1]]);
const RV_MOVED_209 = ["rv03", "rv04", "rv54", "rv55", "rv56", "rv58", "rv69"];
function lgMigrate() {
  const R = S && S.rivals; if (!R) return;
  if (R.init && (R.rvV || 0) < 3) {   // 2.09: herabgesetzte Rivalen, die jetzt unter dir stehen, still als überholt merken (keine Truhenflut)
    const L = model().level, now = Date.now(); R.passed = R.passed || {};
    for (const id of RV_MOVED_209) { const r = RIVALS.find(x => x[0] === id); if (r && !R.passed[id] && L > rivalLevel(r, now)) R.passed[id] = R.init; }
    R.rvV = 3; saveState();
  }
  if (R.init && (R.rvV || 0) < 7) {   // 2.31/2.37/2.39/2.43: neue Grundlevel. Wer jetzt unter dir steht, gilt still als überholt; wer wieder vor dir
    const L = model().level, now = Date.now(), X = S.shadow || {}; R.passed = R.passed || {};   // steht, kann erneut überholt werden (Truhe). Erweckte Schatten bleiben.
    for (const r of RIVALS) { if (isArch(r)) continue; const below = L > rivalLevel(r, now);
      if (below && !R.passed[r[0]]) R.passed[r[0]] = R.init;
      else if (!below && R.passed[r[0]] && !(X.s && X.s[r[0]])) { delete R.passed[r[0]]; if (X.c) delete X.c[r[0]]; } }
    R.rvV = 7; saveState();
  }
  if (!R.nm235) {   // 2.35: alle Namen kommen aus dem Code. Alte eigene Namen (oft auf falschen Plätzen, z. B. „Bellion“) werden entfernt;
    const E = rivalEditLoad(), old = JSON.parse(JSON.stringify(E)); let ch = false;   // eigene Bilder ziehen zur Figur mit gleichem Namen. Sicherung vorher.
    const words = s => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length >= 3);
    const list = RIVALS.filter(r => !isArch(r)), imgs = {};
    for (const [oid, ed] of Object.entries(old)) { if (!ed || /^rvA/.test(oid)) continue;
      if (ed.img) { const ws = words(ed.name || (RIVALS.find(r => r[0] === oid) || [])[1]); let best = null, bs = 0;
        for (const r of list) { const fw = words(r[1]), sc = fw.filter(w => ws.includes(w)).length + (fw.join(" ") === ws.join(" ") ? 1 : 0); if (sc > bs) { bs = sc; best = r; } }
        if (best && !imgs[best[0]]) imgs[best[0]] = ed.img; }
      delete E[oid]; ch = true; }
    for (const id in imgs) E[id] = { img: imgs[id] };
    if (ch) { try { store.set("grind.rivals.v1.vor235", JSON.stringify(old)); } catch (e) {} rivalEditSave(); }
    R.nm235 = 1; R.nm232 = 1; R.sw233 = 1; saveState();
  }
  if (!R.nm237) {   // 2.37: Pauls eigene Bilder wieder auf seine Plätze (aus der Sicherung vor 2.35); sonst Bilder nach Namen zuordnen. Erzrivalen bleiben.
    const E = rivalEditLoad(), cur = JSON.parse(JSON.stringify(E)), NE = {};
    let old = null; try { old = JSON.parse(store.get("grind.rivals.v1.vor235") || "null"); } catch (e) {}
    for (const id in cur) if (/^rvA/.test(id)) NE[id] = cur[id];
    if (old) { for (const id of RIVAL_KEEP_237) if (old[id] && old[id].img) NE[id] = { img: old[id].img }; }
    else { const words = s => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length >= 3);
      for (const [oid, ed] of Object.entries(cur)) { if (!ed || !ed.img || /^rvA/.test(oid)) continue; const ws = words(ed.name || (RIVALS.find(r => r[0] === oid) || [])[1]); let best = null, bs = 0;
        for (const r of RIVALS) { if (isArch(r)) continue; const fw = words(r[1]), sc = fw.filter(w => ws.includes(w)).length + (fw.join(" ") === ws.join(" ") ? 1 : 0); if (sc > bs) { bs = sc; best = r; } }
        if (best && !NE[best[0]]) NE[best[0]] = { img: ed.img }; } }
    try { store.set("grind.rivals.v1.vor237", JSON.stringify(cur)); } catch (e) {}
    for (const k of Object.keys(E)) delete E[k]; Object.assign(E, NE); rivalEditSave();
    R.nm237 = 1; R.nm236 = 1; saveState();
  }
  if (!R.sw233) {   // 2.33: Schatten von Jinwoo aus den 100 – geladene Namen tauschen, Bild der alten Figur fällt weg (Sicherung)
    const E = rivalEditLoad(); let ch = false;
    for (const [id, old, nm, nick, t, w] of RIVAL_SWAP_233) { const ed = E[id]; if (!ed || !ed.name) continue;
      if (ed.name.toLowerCase().includes(old.toLowerCase())) { if (!ch) try { store.set("grind.rivals.v1.vor233", JSON.stringify(E)); } catch (e) {} E[id] = { name: nm, nick, t, w }; ch = true; } }
    if (ch) rivalEditSave(); R.sw233 = 1; saveState();
  }
  if (!R.nm232) {   // 2.32: Plätze 64–97 – alte eigene Namen dort ersetzen (Bild nur behalten, wenn es zur selben Figur gehört). Sicherung vorher.
    const E = rivalEditLoad(); let ch = false;
    try { if (Object.keys(RIVAL_NAMES_232).some(id => E[id])) store.set("grind.rivals.v1.vor232", JSON.stringify(E)); } catch (e) {}
    for (const id in RIVAL_NAMES_232) { const ed = E[id]; if (!ed) continue;
      const same = (ed.name || "").toLowerCase() === RIVAL_NAMES_232[id][0].toLowerCase();
      if (same && !ed.nick) continue;
      if (same || !ed.name) E[id] = ed.img ? { img: ed.img } : undefined; else delete E[id];
      if (!E[id]) delete E[id]; ch = true; }
    if (ch) rivalEditSave(); R.nm232 = 1; saveState();
  }
  if (R.lgV === 2) return;
  if (R.league != null) R.league = leagueIdx(model().level);   // still neu einordnen
  if (R.wk && R.wk.li != null) R.wk.li = Math.min(LEAGUES.length - 1, R.wk.li + 1);
  for (const w of R.weeks || []) if (w.li != null) w.li = Math.min(LEAGUES.length - 1, w.li + 1);
  R.lgV = 2; saveState();
}
const leagueIdx = L => { L -= rangSh(); return L >= RANG_AB[6] ? LEAGUES.length - 1 : Math.max(0, LEAGUES.findIndex(g => L >= g[2] && L < g[3])); };   // 3.200: Grenzen + Klassen-Zuschlag   // 3.177: auch über 101 Legende
const leagueOf = L => LEAGUES[leagueIdx(L)];

/* 3.184 (Pauls Zustimmung 27.12.): Die Rangliste zählt nach Duelllevel – Reihenfolge, Liga, Aufstieg, Überholen, Wochenrennen und Rang. Bis 3.183 stand Paul
   mit seinem Level zwischen Rivalen, deren Level praktisch ihr Duelllevel ist. Maßstab ist archRef (Durchschnittsform der letzten 4 Wochen, gezählt 50–70 %),
   damit der Platz nicht mit der Tagesform springt; derselbe Wert gilt für die Erzrivalen (3.177). */
function rankBoard(t = Date.now()) {
  const me = { id: "me", name: S.character.name || "Du", nick: (S.character.title || rankFor(model().level)[1]), L: archRef(t), lv: model().level, me: true };
  const list = RIVALS.map(r => ({ id: r[0], name: rivalName(r), nick: rivalNick(r), L: rivalLevel(r, t), r })).concat([me]).sort((a, b) => b.L - a.L);
  list.forEach((x, i) => x.pos = i + 1);
  return list;
}

/* ---------- Wochenrennen (ab 1.95) ----------
   Teilnehmer: Rivalen deiner Liga zu Wochenbeginn (höchstens 24, die nächsten am Level). Gewertet: XP dieser Woche (Mo–So).
   Rivalen-XP: Wochenziel = deine Ø-Woche der letzten 4 Wochen (mind. 8.000, ohne Verlauf 25.000) × 0,45–1,55 (fest je Rivale und Woche),
   über die Tage ungleich verteilt. Am Ende: Platz 1 episch, 2–3 selten, obere Hälfte gewöhnlich. */
/* 3.240 (Pauls Einwand 30.12.: „passt von den Erfahrungspunkten noch nicht wirklich zu dem Levelanstieg, den ich diese Woche hatte“): Renn-XP
   Bisher zählte nur die Summe der Einträge. Die misst Umsatz: Verfall zwischen den Einträgen ist nie ein Minus, und beim Haus brachte Liegenlassen und
   Aufholen viel XP, Ordnung halten fast keine. Zusammenhang mit dem Levelanstieg der Woche in drei simulierten Verläufen: −0,01 bis 0,41, jetzt 0,78 bis 0,97.
   Renn-XP = Einträge ohne Haus (weekXpOf, mit Leistungs- und Arbeits-XP) + Haus nach Aufwand (60 XP je Minute, nur soweit fällig) + Levelanstieg seit
   Montag × 20.000. Ein Verlust zählt halb (−10.000 je Level), sonst stünde nach einer schwachen Woche trotz Arbeit 0 da. Gezählt werden höchstens 5 Level.
   Gilt nur fürs Rennen, die XP der Einträge bleiben unverändert. */
const WR = { min: 60, lv: 20000, minus: 10000, cap: 5 };
let wrMem = { ver: -1 };
/* Fällig: volle Minuten ab dem halben Abstand seit dem letzten Mal (egal, wer es erledigt hat), davor anteilig – doppelt eintragen bringt nichts */
function raceOrdMin(t, e) { const I = Math.max(1, +t.ord.d || 7) / Math.max(1, ordGoal(t.ord)) * DAY; let last = 0; for (const [tt, id] of ordTimes(t.id)) if (id !== e.id && tt <= e.t && tt > last) last = tt; return ordMin(t) * (last ? clamp((e.t - last) / (I / 2), 0, 1) : 1); }
function raceWeek(ws) {
  if (wrMem.ver !== ver || wrMem.S !== S) wrMem = { ver, S, w: {} };
  const end = ws + 7 * DAY, live = Date.now() < end; let r = wrMem.w[ws];
  if (!r) {
    r = { ein: 0, min: 0 }; for (const mk of new Set([monthKey(ws), monthKey(end - 1)])) for (const e of LOGS[mk] || []) { if (e.his || e.t < ws || e.t >= end) continue;
      const t = e.k === "task" ? S.tasks[e.task] : null; if (t && t.ord) r.min += raceOrdMin(t, e); else r.ein += weekXpOf(e); }
    const a = histAt(ws - 1), b = histAt(end - 1); r.l0 = a ? a.c : null; r.l1 = b ? b.c : null; wrMem.w[ws] = r;
  }
  const l1 = live ? model().level : r.l1, dl = r.l0 != null && l1 != null ? clamp(l1 - r.l0, -WR.cap, WR.cap) : 0, ein = Math.round(r.ein), haus = Math.round(r.min * WR.min), lv = Math.round(dl * (dl < 0 ? WR.minus : WR.lv));
  return { ein, min: Math.round(r.min), haus, dl, lv, xp: Math.max(0, ein + haus + lv) };
}
const myWeekXp = ws => raceWeek(ws).xp;
function weekBase(ws) { const v = [1, 2, 3, 4].map(k => myWeekXp(ws - k * 7 * DAY)).filter(x => x > 0); return v.length ? Math.max(8000, v.reduce((a, b) => a + b, 0) / v.length) : 25000; }
function rivalWeekXp(id, ws, base, t) {
  /* Erzrivalen (2.03): gleichmäßige Grundwoche (1,0 × Basis) + ihr echter Level-Zuwachs seit Wochenbeginn als XP – wer schneller wächst, holt mehr XP */
  /* 3.136 (Pauls Wunsch): Die stark wachsenden Hauptfiguren liegen im Wochenrennen in der Regel weit vorn.
     Erzrivalen 1,3–1,9 × Basis + Level-Zuwachs (hängt an deinem Tempo), Mirio/Shoto/Gon/Killua (feste Pfade) 1,5–2,2 × Basis + Pfad-Zuwachs;
     übrige Rivalen wie bisher 0,45–1,55 × Basis. Zuwachs höchstens 1 × Basis pro Woche. */
  const arch = id === "rvA1" || id === "rvA2" || id === "rv41", path = !arch && typeof RIVAL_PATH !== "undefined" && !!RIVAL_PATH[id], h = hashStr(id + ":w" + ws), tt = Math.min(t, Date.now());
  const grow = Math.min(base, arch ? Math.max(0, archLevel(id, tt) - archLevel(id, ws - 1)) * WR.lv : path ? Math.max(0, pathPull(id, rivalPathL(id, tt), archLevel("rv41", tt)) - pathPull(id, rivalPathL(id, ws), archLevel("rv41", ws))) * WR.lv : 0);   // 3.156: mit Dekus Zug · 3.240: gleicher Wert je Level wie bei dir
  const W = base * (arch ? 1.3 + 0.6 * h : path ? 1.5 + 0.7 * h : 0.45 + 1.1 * h), sh = [0, 1, 2, 3, 4, 5, 6].map(d => 0.3 + hashStr(id + ":" + ws + ":" + d)), tot = sh.reduce((a, b) => a + b, 0);
  const el = clamp((t - ws) / DAY, 0, 7), d0 = Math.floor(el); let s = 0; for (let d = 0; d < Math.min(d0, 7); d++) s += sh[d]; if (d0 < 7) s += sh[d0] * (el - d0);
  return Math.round(W * s / tot + grow);
}
function weekSetup(ws) {
  const L = archRef(), li = leagueIdx(L), base = weekBase(ws);
  const lv = {}; for (const r of RIVALS) lv[r[0]] = rivalLevel(r, ws);
  const near = l => l.sort((a, b) => Math.abs(lv[a[0]] - L) - Math.abs(lv[b[0]] - L)).map(r => r[0]);
  let ids = near(RIVALS.filter(r => leagueIdx(lv[r[0]]) === li || (isArch(r) && Math.abs(lv[r[0]] - L) <= 5))).slice(0, 24);
  if (ids.length < 8) ids = near(RIVALS.slice()).slice(0, 12);
  return { ws, li, base, ids, v: 2 };
}
function weekBoard(wk, t = Date.now()) {
  const list = wk.ids.map(id => { const r = RIVALS.find(x => x[0] === id); return r && { id, r, name: rivalName(r), nick: rivalNick(r), xp: rivalWeekXp(id, wk.ws, wk.base, t) }; }).filter(Boolean)
    .concat([{ id: "me", me: true, name: S.character.name || "Du", nick: "Du", xp: myWeekXp(wk.ws) }]).sort((a, b) => b.xp - a.xp);
  list.forEach((x, i) => x.pos = i + 1); return list;
}
const weekPrize = (pos, n) => pos === 1 ? 3 : pos <= 3 ? 2 : pos <= Math.ceil(n / 2) ? 1 : 0;
function weekTick(now = Date.now()) {
  const ws = weekStart(now); S.rivals = S.rivals || { passed: {} }; lgMigrate();
  let msg = null;
  if (S.rivals.wk && S.rivals.wk.v !== 2) { S.rivals.wk.v = 2; S.rivals.wk.base = weekBase(S.rivals.wk.ws); saveState(); }   // 3.240: laufendes Rennen auf Renn-XP umstellen, auch den Maßstab der Rivalen
  if (S.rivals.wk && S.rivals.wk.ws < ws) {   // Woche vorbei: werten
    const wk = S.rivals.wk, b = weekBoard(wk, wk.ws + 7 * DAY), me = b.find(x => x.me), tier = weekPrize(me.pos, b.length);
    (S.rivals.weeks = S.rivals.weeks || []).push({ ws: wk.ws, pos: me.pos, n: b.length, li: wk.li, xp: me.xp });
    if (S.rivals.weeks.length > 60) S.rivals.weeks.shift();
    if (tier && goldCfg().on) addChest(S, tier, `Wochenrennen: Platz ${me.pos} in ${LEAGUES[wk.li][1]}`);
    msg = `🏁 Woche beendet: Platz ${me.pos} von ${b.length} in ${LEAGUES[wk.li][1]}${tier && goldCfg().on ? `<br>${["", "Truhe", "Seltene Truhe", "Epische Truhe"][tier]} gefunden.` : ""}`;
    S.rivals.wk = null;
  }
  if (!S.rivals.wk) { S.rivals.wk = weekSetup(ws); saveState(); }
  return msg;
}

const rvTier = L => { L -= rangSh(); return L >= RANG_AB[5] ? 3 : L >= 55 ? 2 : 1; };   // Truhe fürs erste Überholen
/* Überholen und Ligen: beim ersten Mal still einordnen; danach je neu überholtem Rivalen Truhe + Meldung, Aufstieg in eine neue Liga = epische Truhe */
function rankTick() {
  if (!S || !S.createdAt || !S.rulesV) return null;   // erst nach den Migrationen (sonst falsches Startlevel)
  if (S.chRecheck && S.rivals && S.rivals.init && typeof chestRecheck === "function") { const since = S.chRecheck; delete S.chRecheck; const gone = chestRecheck(since); saveState(); if (gone.length) setTimeout(() => toast(`↩ ${gone.length} ${gone.length === 1 ? "Truhe" : "Truhen"} aus den zurückgenommenen Körperwerten wieder abgezogen (${gone.map(c => esc(c.why)).join(", ")}).`), 1200); }   // 3.08
  const L = model().level, now = Date.now(); S.rivals = S.rivals || { passed: {} }; S.rivals.passed = S.rivals.passed || {};
  if (!S.rivals.init) { S.rivals.lgV = 2; S.rivals.rvV = 7; } lgMigrate();
  const fresh = !S.rivals.init, got = [], out = { got, msgs: [] };
  /* Neu hinzugekommene Rivalen (Erweiterungen) werden wie beim ersten Öffnen still eingeordnet */
  if (!S.rivals.known) S.rivals.known = fresh ? [] : RIVALS.filter(r => +r[0].slice(2) <= 22).map(r => r[0]);
  let changed = false;
  /* Erzrivalen (2.02): eigene Fortschreibung und eigene Meldungen, nicht in „passed“ (man kann sie mehrmals überholen) */
  const A0 = S.rivals.arch, prev = A0 ? { bk: A0.bk, jw: A0.jw, dk: A0.dk ?? DEKU.start, P: A0.mv === RVG.v ? A0.P : null, day: !!(A0.h && A0.h[dayKey(now)]) } : null, A = archTick(now), R = A.P;   // R: dein Duelllevel bei Durchschnittsform (3.177)
  if (prev && !fresh) { try { const sg = archSaga(prev, A, R, now, R); if (sg.length) { changed = true; for (const e of sg.slice().sort((a, b) => (b.w === "sh") - (a.w === "sh")).slice(0, 4)) out.msgs.push("📖 " + e.tx); } } catch (e) { console.error(e); } }
  if (!prev || !prev.day || Math.abs(prev.bk - A.bk) >= 0.005 || Math.abs(prev.jw - A.jw) >= 0.005) changed = true;
  /* 3.177: verglichen wird mit deinem Duelllevel. Ein Wechsel zählt erst ab 0,5 Leveln Abstand, damit es bei Gleichstand nicht hin und her springt. */
  const ah = A.ahead = A.ahead || {}, set0 = (id, x, P) => { if (ah[id] == null) { ah[id] = x > P ? 1 : 0; changed = true; } };
  if (prev && prev.P != null) { set0("rvA1", prev.bk, prev.P); set0("rvA2", prev.jw, prev.P); set0("rv41", prev.dk, prev.P); } else { set0("rvA1", A.bk, R); set0("rvA2", A.jw, R); set0("rv41", A.dk, R); }
  if (prev && !fresh) for (const [id, cur] of [["rvA1", A.bk], ["rvA2", A.jw], ["rv41", A.dk]]) {
    const r = RIVALS.find(x => x[0] === id), nm = esc(rivalName(r)), day = dayKey(now), wasAhead = !!ah[id], isAhead = wasAhead ? cur > R - RVG.hys : cur >= R + RVG.hys;
    if (wasAhead === isAhead) continue; ah[id] = isAhead ? 1 : 0; changed = true;
    if (A.msg[id + (isAhead ? "b" : "a")] === day) continue;
    A.msg[id + (isAhead ? "b" : "a")] = day; changed = true;
    if (!isAhead) {   // du ziehst vorbei
      const tier = id === "rvA2" ? 3 : id === "rv41" ? 2 : 1, ws = weekStart(now), gift = goldCfg().on && A.chest[id] !== ws;
      if (gift) { A.chest[id] = ws; addChest(S, tier, `Erzrivale überholt: ${rivalName(r)}`).re = { k: "arch", id, ws }; }
      out.msgs.push(`⚔ Du hast ${nm} überholt!${id === "rvA1" ? " Er bleibt an Deku dran – halte dein Tempo." : " Er braucht jetzt einige Wochen, um nachzuziehen."}${gift ? `<br>${tier === 3 ? "Epische Truhe" : "Truhe"} gefunden.` : ""}`);
    } else out.msgs.push(id === "rvA1" ? `⚔ ${nm} ist wieder vor dir. Hol ihn dir zurück!` : `⚔ ${nm} hat dich überholt. ${id === "rv41" ? "Er wird mit jeder Woche stärker." : "Er misst sich an deinem Duelllevel."} Ein Schub bei Werten, Fähigkeiten oder Ausrüstung bringt dich wieder vorbei.`);
  }
  /* 3.184: einmaliger Wechsel von Level auf Duelllevel. Wer dadurch neu unter dir steht, gilt als überholt (Zeit = Start der Rangliste, damit Historie und
     Geheime Quests nichts davon merken) und wartet aufs Erwecken. Dafür eine Sammeltruhe im Wert der einzelnen Truhen. */
  if (S.rivals.dlV !== 1) { S.rivals.dlV = 1; changed = true;
    const nw = fresh ? [] : RIVALS.filter(r => !isArch(r) && S.rivals.known.includes(r[0]) && !S.rivals.passed[r[0]] && R > rivalLevel(r, now));
    if (nw.length) { const pl = x => 1 + RIVALS.filter(r => rivalLevel(r, now) > x).length, mid = t => (CHEST_TIERS[t].loot[0] + CHEST_TIERS[t].loot[1]) / 2;
      for (const r of nw) { S.rivals.passed[r[0]] = S.rivals.init; shadowCand(r[0], now); }
      const V = nw.reduce((a, r) => a + mid(rvTier(rivalLevel(r, now))), 0), tier = [5, 4, 3, 2, 1].find(t => mid(t) <= V + 1e-9) || 1; let c = null;
      if (goldCfg().on) { c = addChest(S, tier, `Rangliste nach Duelllevel: ${nw.length} ${nw.length === 1 ? "Rivale" : "Rivalen"} überholt`, V / mid(tier)); c.re = { k: "rv", ids: nw.map(r => r[0]) }; delete c.src; }
      out.msgs.push(`⚔ Die Rangliste zählt jetzt nach deinem <b>Duelllevel</b>: Platz <b>${pl(R)}</b> statt ${pl(L)}. Damit hast du ${nw.length === 1 ? "einen weiteren Rivalen" : `${nw.length} weitere Rivalen`} überholt.${c ? `<br>${esc(chestName(c))} gefunden.` : ""}${slOn("army") ? "<br>Bereit zum Erwecken: Rangliste → Armee" : ""}`); } }
  for (const r of RIVALS) { if (isArch(r)) continue; const isNew = !S.rivals.known.includes(r[0]); if (isNew) { S.rivals.known.push(r[0]); changed = true; }
    if (S.rivals.passed[r[0]]) continue; if (R > rivalLevel(r, now)) { S.rivals.passed[r[0]] = isNew && !fresh ? (S.rivals.init || now) : now; changed = true; if (!fresh && !isNew) { got.push(r); shadowCand(r[0], now); } } }   // Schatten-Kandidat (2.23)
  const li = leagueIdx(R);
  /* 3.194: neue Grenzen – Liga still neu einordnen. lgTop = höchste Liga, für die es schon eine Aufstiegstruhe gab (keine zweite beim Wiederaufstieg);
     vorhandene Aufstiegstruhen werden weiter an der alten Grenze gemessen (chestRecheck). */
  if (!(S.rivals.lgAb >= 2)) { const war = S.rivals.lgAb, old = S.rivals.league; S.rivals.lgAb = 2; changed = true;   // 1: B und S (3.194) · 2: dazu C (3.196)
    for (const c of S.ch || []) if (c.re && c.re.k === "lg" && c.re.ab == null) c.re.ab = RANG_ALT[c.re.li];
    if (old != null && !fresh) { S.rivals.lgTop = Math.max(old, S.rivals.lgTop ?? -1); if (li < old) S.rivals.league = li;
      const neu = [2, 3, 5].filter(i => war === 1 ? i === 2 : true).map(i => `<b>${LEAGUES[i][0]} ab ${RANG_AB[i]}</b> (vorher ${RANG_ALT[i]})`).join(", ");
      out.msgs.push(`⚖ Neue Liga-Grenzen: ${neu}.<br>Du stehst mit Duelllevel ${fmt1(R)} in ${li === 6 ? "den Legenden" : `<b>${LEAGUES[li][1]}${leagueMod(R)}</b>, noch ${fmt1(LEAGUES[li][3] - R)} bis ${li === 5 ? "zu den Legenden" : LEAGUES[li + 1][1]}`}.`); } }
  /* 3.244: A ab 70 und S ab 80 – wer dadurch tiefer steht, wird still eingeordnet; lgTop verhindert eine zweite Aufstiegstruhe, vorhandene Truhen behalten ihre Grenze (re.ab) */
  if (S.rivals.lgAb !== 3) { const old = S.rivals.league; S.rivals.lgAb = 3; changed = true;
    if (old != null && !fresh) { S.rivals.lgTop = Math.max(old, S.rivals.lgTop ?? -1); if (li < old) S.rivals.league = li;
      out.msgs.push(`⚖ Neue Liga-Grenzen: <b>B 60–70</b>, <b>A 70–80</b>, <b>S 80–90</b>.`); } }
  /* 3.198 (Paul: „Nimm mir auch die knapp über 1200 Gold aus dem falschen Aufstieg in Liga B wieder weg und setze die Belohnung zurück“): Die Truhe für den Aufstieg
     an der alten Grenze (55) geht samt Inhalt zurück, einmalig. Ab 60 gibt es sie neu und voll, deshalb bleibt kein anteiliger Rest stehen. */
  if (S.rivals.lgB0 !== 1) { S.rivals.lgB0 = 1; changed = true;
    const alt = c => c.re ? c.re.k === "lg" && c.re.li === 3 && c.re.ab === RANG_ALT[3] : c.why === `Aufstieg: ${LEAGUES[3][1]}`;
    if (!fresh && R < RANG_AB[3]) { const weg = revokeChestWhere(alt), g = weg.reduce((x, c) => x + (c.open ? c.g || 0 : 0), 0); if (S.rivals.lgTop === 3) S.rivals.lgTop = 2; touch();
      if (weg.length) out.msgs.push(`↩ Aufstieg in Liga B zurückgesetzt: Epische Truhe zurückgenommen${g ? `, <b>−${fmt(g)} Gold</b>` : ""}${weg.some(c => c.open && c.art) ? " und das Artefakt daraus" : ""}.<br>Ab Duelllevel ${RANG_AB[3]} bekommst du sie neu.`); }
    else for (const c of S.ch || []) if (alt(c) && c.re) c.re.ab = RANG_AB[3]; }
  if (S.rivals.league == null) { S.rivals.league = li; changed = true; }
  else if (li > S.rivals.league) { S.rivals.league = li; changed = true; if (!fresh) { const neu = goldCfg().on && li > (S.rivals.lgTop ?? -1); if (neu) { addChest(S, 3, `Aufstieg: ${LEAGUES[li][1]}`).re = { k: "lg", li, ab: rangAb(li) }; S.rivals.lgTop = li; } out.msgs.push(`⬆ Aufstieg in die ${LEAGUES[li][1]}!${neu ? "<br>Epische Truhe gefunden." : ""}`); } }
  try { shadowSeed(R, now); } catch (e) {}   // 2.23: bereits überholte Rivalen einmalig zum Erwecken anbieten
  const wm = weekTick(now); if (wm && !fresh) out.msgs.push(wm);
  if (fresh) { S.rivals.init = now; saveState(); return null; }
  if (got.length > 25) got.length = 0;   // Umbau der Rivalen: still einordnen. Bis 3.183 schon ab 6, aber nach Duelllevel sind solche Sprünge echt (neue Waffe, Fähigkeit): eine Truhe für alle
  if (got.length) { const top = got.slice().sort((a, b) => b[3] - a[3])[0], tier = rvTier(rivalLevel(top, now)), nms = got.map(r => esc(rivalName(r)));
    if (goldCfg().on) addChest(S, tier, `Rivale überholt: ${rivalName(top)}`).re = { k: "rv", ids: got.map(r => r[0]) };
    out.msgs.push(`⚔ Du hast ${nms.length > 5 ? `${nms.slice(0, 4).join(", ")} und ${nms.length - 4} weitere` : nms.join(", ")} überholt!${goldCfg().on ? "<br>Truhe gefunden." : ""}${slOn("army") ? "<br>Bereit zum Erwecken: Rangliste → Armee" : ""}`); }
  if (changed || out.msgs.length) saveState();
  return out.msgs.length ? out : null;
}
function rankTickToast() { const m = []; try { const o = rankTick(); if (o) m.push(...o.msgs); } catch (e) {} try { const n = typeof skCurveNews === "function" ? skCurveNews() : null; if (n) m.unshift(n); } catch (e) {} if (m.length) setTimeout(() => toast(m.join("<br><br>")), 400); }

/* ---------- Ansicht ---------- */
function rrowHtml(x, extra, now) {
  const tr = tierOf(x.tcL != null ? x.tcL : x.L != null ? x.L : model().level), img = x.me ? null : rivalImg(x.r), tag = x.me ? "div" : "button";
  return `<${tag} class="rrow${x.me ? " me" : ""}"${x.me ? "" : ` data-act="duel" data-id="${x.id}" aria-label="Duell gegen ${esc(x.name)}"`} style="--tc:${tr[1]}"><span class="rpos num">${x.pos}</span><span class="ravatar" aria-hidden="true">${x.me ? avatarHtml() : img ? `<img src="${img}" alt="">` : rivalSvg(x.id, tr[1])}</span>
    <span class="rmain"><b>${esc(x.name)}${x.me ? " (Du)" : ""}</b><span class="small muted">${!x.me && isArch(x.r) ? `<span class="rarch">⚔ Erzrivale</span> · ` : ""}${esc(x.nick)}${x.L != null ? ` · <span style="color:${tr[1]};white-space:nowrap">${tr[0]}</span>${x.me && x.lv != null && !x.sim ? ` <span class="num">(Level ${fmt1(x.lv)})</span>` : ""}` : ""}</span></span>${extra}</${tag}>`;
}
function lvExtra(x, now, L7) {
  const d7 = x.me ? (L7 == null ? null : x.L - L7) : x.L - rivalLevel(x.r, now - 7 * DAY);
  return `<span class="rlv"><b class="num">${fmt1(x.L)}</b>${d7 == null || Math.abs(d7) < 0.05 ? `<span class="small muted num">±0</span>` : `<span class="small num" style="color:${d7 > 0 ? "var(--ok)" : "var(--warn)"}">${d7 > 0 ? "▲" : "▼"}${fmt1(Math.abs(d7))}</span>`}</span>`;
}
const rankSeg = cur => `<div class="seg" role="group" aria-label="Rangliste" style="margin-bottom:14px">${[["liga", "Übersicht"], ["woche", "Woche"], ["alle", `Alle ${RIVALS.length + 1}`], ...(slOn("army") ? [["armee", "Armee"]] : [])].map(([k, l]) => `<button type="button" data-act="rankview" data-id="${k}" aria-pressed="${k === cur}">${l}</button>`).join("")}</div>`;
function viewRank() {
  weekTick();
  const view = ["liga", "woche", "alle", ...(slOn("army") ? ["armee"] : [])].includes(UI.rankView) ? UI.rankView : "liga";
  let h = viewHeldSub(`<span style="font-size:14px;letter-spacing:0">Rangliste</span>`, () => rankSeg(view), true);   // 3.174: eigener Umschalter genügt
  const now = Date.now(), list = rankBoard(now), me = list.find(x => x.me), L = me.L, li = leagueIdx(L), lg = LEAGUES[li];
  const L7 = ((S.rivals.arch && S.rivals.arch.h || {})[dayKey(now - 7 * DAY)] || [])[3] ?? null, top = `Top ${fmt1(100 - menPct(model().level))} %`;   // Duelllevel vor 7 Tagen (aufgezeichnet seit 3.177); Männer-Vergleich weiter nach Level
  if (view === "woche") return h + viewWeek(now);
  if (view === "armee") return h + viewArmy();   // Schattenarmee (2.23)
  const sh = rangSh(), range = g => `Duelllevel ${fmt1(g[2] + sh)}${g[3] > 100 ? "+" : "–" + fmt1(g[3] + sh)}`;
  if (view === "alle") {   // 3.184: je Liga zum Aufklappen, nur deine ist offen
    h += `<div class="small muted" style="margin-bottom:10px"><b style="color:var(--ink)">Platz ${me.pos} von ${list.length}</b> nach Duelllevel · nach Level ${top} aller Männer (Schätzung).<span class="erk"> Liga antippen zum Auf- und Zuklappen, Rivale antippen zum Duell.</span></div>`;
    for (let gi = LEAGUES.length - 1; gi >= 0; gi--) { const g = LEAGUES[gi], xs = list.filter(x => leagueIdx(x.L) === gi); if (!xs.length) continue; const key = "rg" + g[0], n = xs.filter(x => !x.me).length; let b = "", med = false;
      for (const x of xs) { if (!med && x.L < 38 && g[2] < 38 && g[3] > 38) { med = true; b += `<div class="rmedian"><span>Ø Mann (Median) ≈ Level 38</span></div>`; } b += rrowHtml(x, lvExtra(x, now, L7), now); }
      h += `<details class="rgrp" data-ui="${key}"${(UI[key] ?? gi === li) ? " open" : ""}><summary class="rleague" style="--lc:${g[4]}"><b>${esc(g[1])}</b><span class="small muted">${g[2]}${g[3] > 100 ? "+" : "–" + g[3]} · ${n} ${n === 1 ? "Rivale" : "Rivalen"}${gi === li ? " und du" : ""}</span></summary><div class="rlist">${b}</div></details>`; }
    return h;
  }
  /* Übersicht (bis 3.183 „Liga“ mit der ganzen Liga darunter) */
  const mates = list.filter(x => leagueIdx(x.L) === li), myPos = mates.findIndex(x => x.me) + 1, above = list[me.pos - 2], below = list[me.pos];
  const up = li < LEAGUES.length - 1 ? lg[3] + rangSh() - L : null;
  h += `<div class="sheetcard" style="gap:12px;border-color:color-mix(in srgb,${lg[4]} 50%,var(--line))">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div><div class="eyebrow" style="color:${lg[4]}">Platz nach Duelllevel</div><div class="bignum num" style="font-size:44px;white-space:nowrap">#${me.pos}<small style="font-size:18px"> von ${list.length}</small></div></div>
      <div style="text-align:right"><div style="font-size:18px;font-weight:800;color:${lg[4]}">${esc(lg[1])}</div><div class="small muted num">#${myPos} von ${mates.length} · ${top} der Männer</div></div></div>
    ${up != null ? `<div class="rivalnext"><span class="small muted">Aufstieg in die ${esc(LEAGUES[li + 1][1])} ab Duelllevel ${fmt1(lg[3] + rangSh())}</span><b class="num">noch ${fmt1(up)} (du: ${fmt1(L)})</b>${bar(clamp((L - lg[2]) / (lg[3] - lg[2]), 0, 1), "thin xp")}</div>` : `<div class="rivalnext"><b>Du bist bei den Legenden.</b><span class="small muted">Dein Duelllevel: ${fmt1(L)}</span></div>`}
    ${above ? `<div class="small muted">Nächster Gegner: <b style="color:var(--ink)">${esc(above.name)}</b>, noch ${fmt1(above.L - L)}${below ? ` · hinter dir: <b style="color:var(--ink)">${esc(below.name)}</b> (${fmt1(L - below.L)})` : ""}</div>` : ""}
  </div>`;
  /* In deiner Nähe: 5 über dir, 3 unter dir. Siegchancen wie im Liga-Duell, nach dem Rendern gerechnet (nearRun) */
  const near = list.slice(Math.max(0, me.pos - 6), me.pos + 3);
  h += `<section><div class="sechead"><h3>In deiner Nähe</h3><span class="small muted">Siegchance heute</span></div><div class="rlist">${near.map(x => rrowHtml(x, x.me ? `<span class="rlv"><b class="num">${fmt1(x.L)}</b></span>` : `<span class="rlv"><b class="num">${fmt1(x.L)}</b><span class="small num" id="nr-${x.id}">${nearTxt(nearP(x.id))}</span></span>`, now)).join("")}</div>
    <button class="btn" style="margin-top:10px" data-act="rankview" data-id="alle">Alle ${list.length} ansehen</button></section>`;
  setTimeout(() => nearRun(near.filter(x => !x.me).map(x => x.id)), 60);
  h += archCardHtml(list, L);
  const top3 = list.slice(0, 3);
  h += `<section><div class="sechead"><h3>Die Spitze</h3><span class="small muted">Duelllevel</span></div><div class="rtop3">${top3.map(x => { const tr = tierOf(x.L), img = x.me ? null : rivalImg(x.r); return `<button class="rtop" data-act="${x.me ? "" : "duel"}" data-id="${x.id}" style="--tc:${tr[1]}"><span class="ravatar">${x.me ? avatarHtml() : img ? `<img src="${img}" alt="">` : rivalSvg(x.id, tr[1])}</span><b>${esc(x.name)}</b><span class="small num" style="color:${tr[1]}">#${x.pos} · ${fmt1(x.L)}</span></button>`; }).join("")}</div></section>`;
  return h + `<details class="erk small"${UI.rankHow ? " open" : ""} data-ui="rankHow" style="margin-top:14px"><summary class="muted" style="cursor:pointer">So zählt die Rangliste</summary><div class="erk muted" style="display:grid;gap:6px;margin-top:6px">
    <span>Dein Platz richtet sich nach deinem <b>Duelllevel</b>: Werte, Ausrüstung, Fähigkeiten und deine Durchschnittsform der letzten 4 Wochen (${fmt(archForm() * 100)} %). Gezählt wird die Form nur zwischen ${fmt(RVG.w[0] * 100)} und ${fmt(RVG.w[1] * 100)} %, damit dein Platz nicht mit der Tagesform springt. Im Duell zählt die Form von heute, darum kann das Duelllevel dort etwas anders sein.</span>
    <span>Bei den Rivalen liegt das Duelllevel praktisch auf ihrem Level. Sie bewegen sich mit der Zeit.</span>
    <span>Ligen: ${LEAGUES.map((g, i) => { const a = fmt1(g[2] + rangSh()), b = fmt1(g[3] + rangSh()); return i === 0 ? `E bis ${b}` : i === 6 ? `Legenden ab ${a}` : `${g[0]} ${a}–${b}`; }).join(" · ")}.${rangSh() >= 0.05 ? ` Alle Grenzen +${fmt1(rangSh())} durch den Klassen-Zuschlag.` : ""} Die Figuren stehen etwa einen Rang unter ihrem Rang im Original.</span>
    <span>Überholst du einen zum ersten Mal, gibt es eine Truhe. Der Aufstieg in eine neue Liga bringt eine epische Truhe.</span></div></details>`;
}
/* Siegchancen „In deiner Nähe“: dieselbe Rechnung wie duelSim, ohne Hebel. Zwischengespeichert, solange Kampfprofil (Rk), Form und Stunde gleich bleiben */
let nearMem = { k: "", p: {} };
function nearP(id) { const k = [((S.rivals || {}).arch || {}).Rk, Math.round(duelW() * 500), Math.floor(Date.now() / 3600e3), duelVer()].join("|"); if (nearMem.k !== k || nearMem.S !== S) nearMem = { k, S, p: {} }; return nearMem.p[id]; }
const nearTxt = p => p == null ? "…" : `<span style="color:${p >= 0.5 ? "var(--ok)" : "var(--muted)"}">Sieg ${p > 0 && p < 0.005 ? "<1" : p < 1 && p > 0.995 ? ">99" : Math.round(p * 100)} %</span>`;
function nearRun(ids) {
  const id = ids.find(x => nearP(x) == null && document.getElementById("nr-" + x)); if (!id) return;
  try { const r = RIVALS.find(x => x[0] === id), now = Date.now(), d = duelStats(r, now), B = duelVec(d, "rv"); nearP(id);
    nearMem.p[id] = duelOdds(duelVec(d, "me"), B, d.L, duelSeed(r, now), { W: duelW(now), skO: typeof skParams === "function" ? skParams(now) : null, gs: typeof gearSk === "function" ? gearSk() : null, skB: typeof rivalSk === "function" ? rivalSk(B, d.L, id) : null }).p;
  } catch (e) { return; }
  const el = document.getElementById("nr-" + id); if (el) el.innerHTML = nearTxt(nearMem.p[id]);
  setTimeout(() => nearRun(ids), 15);
}
function viewWeek(now) {
  const wk = S.rivals.wk, b = weekBoard(wk, now), me = b.find(x => x.me), n = b.length, end = wk.ws + 7 * DAY, left = end - now, rw = raceWeek(wk.ws), sg = x => `${x < 0 ? "−" : "+"}${fmt(Math.abs(x))}`;
  const dd = Math.floor(left / DAY), hh = Math.floor((left % DAY) / 3600e3), above = b[me.pos - 2];
  let h = `<div class="sheetcard" style="gap:12px"><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap"><div><div class="eyebrow">Wochenrennen</div><div class="bignum num" style="font-size:44px;white-space:nowrap">#${me.pos}<small style="font-size:18px"> von ${n}</small></div></div>
    <div style="text-align:right;margin-left:auto"><div class="num" style="font-size:18px;font-weight:800;white-space:nowrap">${fmt(me.xp)} XP</div><div class="small muted">endet in ${dd ? `${dd} T ` : ""}${hh} h</div></div></div>
    ${above ? `<div class="rivalnext"><span class="small muted">Nächster Platz</span><b>${esc(above.name)}</b><span class="small">noch <b class="num">${fmt(above.xp - me.xp + 1)}</b> XP</span></div>` : `<div class="rivalnext"><b>Du führst diese Woche!</b><span class="small muted">Halte den Vorsprung bis Sonntag.</span></div>`}
    <div class="small" style="display:grid;grid-template-columns:1fr auto;gap:4px 12px"><span class="muted">📈 Levelanstieg seit Montag (${rw.dl < 0 ? "−" : "+"}${fmt1(Math.abs(rw.dl))})</span><b class="num" style="text-align:right">${sg(rw.lv)}</b><span class="muted">🧹 Haus (${fmt(rw.min)} min)</span><b class="num" style="text-align:right">${sg(rw.haus)}</b><span class="muted">⚡ Übrige Einträge</span><b class="num" style="text-align:right">${sg(rw.ein)}</b></div>
    <div class="small muted">Preise am Sonntagabend: Platz 1 epische Truhe, Platz 2–3 seltene, obere Hälfte gewöhnliche.</div>
    <details class="erk duelhow"><summary class="small muted">So zählt das Wochenrennen</summary><div class="erk small muted" style="display:grid;gap:6px;margin-top:6px"><span>Von Montag bis Sonntag zählt vor allem, was du an Level gewinnst: Jedes Level bringt ${fmt(WR.lv)} XP, ein verlorenes kostet ${fmt(WR.minus)}. Hausarbeit zählt nach Aufwand mit ${WR.min} XP je Minute, sobald die Aufgabe wieder dran ist. Dazu kommen die XP deiner übrigen Einträge.</span><span>Neue Kraft- und Ausdauerwerte bringen zusätzlich 💪 Leistungs-XP: ein Rekord etwa ${fmt(Math.round(wk.base * 0.08 / 500) * 500)}, ein Fortschritt etwa ${fmt(Math.round(wk.base * 0.04 / 500) * 500)} (je Übung zählt in 28 Tagen nur das beste Ergebnis).</span><span>Die Rivalen richten sich nach deiner Durchschnittswoche (${fmt(wk.base)} XP) und schaffen 45–155 % davon, Erzrivalen mehr.</span><span>Nicht zu verwechseln mit deinem Liga-Platz (nach Duelllevel, Reiter „Übersicht“). Montag beginnt ein neues Rennen mit den Rivalen deiner Liga.</span></div></details></div>`;
  h += `<section><div class="sechead"><h3>Diese Woche</h3><span class="small muted">Mo–So</span></div><div class="rlist">`;
  b.forEach(x => {
    if (x.pos === 4) h += `<div class="rzone up"><span>Plätze 1–3: seltene und epische Truhe</span></div>`;
    if (x.pos === Math.ceil(n / 2) + 1) h += `<div class="rzone down"><span>Bis hier: gewöhnliche Truhe</span></div>`;
    const xr = Object.assign({}, x, { L: null, tcL: x.me ? archRef(now) : rivalLevel(x.r, now) });
    h += rrowHtml(xr, `<span class="rlv"><b class="num" style="font-size:17px">${fmt(x.xp)}</b><span class="small muted">XP</span></span>`, now);
  });
  h += `</div></section>`;
  const past = (S.rivals.weeks || []).slice(-6).reverse();
  if (past.length) h += `<section><div class="sechead"><h3>Letzte Wochen</h3></div><div class="sheetcard" style="gap:6px">${past.map(w => `<div style="display:flex;justify-content:space-between;gap:8px"><span>Woche ab ${esc(fmtShort(w.ws))}</span><span class="num"><b>Platz ${w.pos}</b> von ${w.n} · ${esc(LEAGUES[w.li][1])}</span></div>`).join("")}</div></section>`;
  return h;
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='rankview']"); if (!b) return; UI.rankView = b.dataset.id; render(); });

/* Rivalen bearbeiten (Name, Beiname, Bild) */
function openRivalEdit(id) {
  const r = RIVALS.find(x => x[0] === id); if (!r) return;
  const ed = rivalEditLoad()[id] || {}, img = ed.img;
  openSheet(`${sheetHead(rivalName(r), "Rivale bearbeiten")}
    <form data-form="rival" style="display:grid;gap:14px">
      <div style="display:flex;align-items:center;gap:14px"><span class="ravatar" style="width:72px;height:72px;font-size:22px;--tc:${tierOf(rivalLevel(r))[1]}">${img ? `<img src="${img}" alt="">` : rivalSvg(id, tierOf(rivalLevel(r))[1])}</span>
        <div style="display:grid;gap:8px"><label class="btn" style="width:auto;padding:9px 14px">Bild wählen<input type="file" accept="image/*" id="rv-file" style="display:none"></label>${img ? `<button type="button" class="link small" data-act="rivalimgdel" data-id="${id}">Bild entfernen</button>` : ""}</div></div>
      ${typeof rivalFormsHtml === "function" ? rivalFormsHtml(id) : ""}
      <div class="field"><label for="rv-name">Name</label><input class="input" id="rv-name" value="${esc(rivalName(r))}"></div>
      <div class="field"><label for="rv-nick">Beiname</label><input class="input" id="rv-nick" value="${esc(rivalNick(r))}"></div>
      <div class="small muted">${isArch(r) ? `Erzrivale: Sein Level richtet sich nach deinem Duelllevel. ${id === "rvA1" ? "Er ist Dekus Rivale, die Führung zwischen den beiden wechselt." : id === "rvA2" ? "Er klettert von ganz unten nach oben und misst sich dann dauerhaft mit dir." : "Bakugo ist sein Rivale; Mirio, Shoto, Killua und Gon lassen sich von ihm mitziehen."}` : `Level und Entwicklung bleiben wie sie sind (Grundlevel ${fmt1(r[3])}).${typeof rivalFxNote === "function" && rivalFxNote(id) ? " " + rivalFxNote(id) : ""}`} Name und Bild speichert nur dein Handy, im Backup sind sie enthalten.</div>
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">Speichern</button>${ed.name || ed.nick || ed.img || ed.forms ? `<button class="btn" type="button" data-act="rivalreset" data-id="${id}">Original</button>` : ""}</div>
    </form>`, { kind: "rival", id });
}
function readRivalImg(file, id, fk) {   // fk: Form (3.192)
  const fr = new FileReader();
  fr.onload = () => { const im = new Image(); im.onload = () => {
    const s = Math.min(im.width, im.height), c = document.createElement("canvas"); c.width = c.height = 128;
    c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 128, 128);
    const E = rivalEditLoad(), u = c.toDataURL("image/jpeg", 0.8); E[id] = Object.assign({}, E[id], fk ? { forms: Object.assign({}, (E[id] || {}).forms, { [fk]: u }) } : { img: u });
    if (rivalEditSave()) { render(); openRivalEdit(id); toast("Bild gespeichert"); } };
    im.onerror = () => toast("Dieses Bildformat kann der Browser nicht lesen. Versuche JPG oder PNG.");
    im.src = fr.result; };
  fr.readAsDataURL(file);
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id, E = () => rivalEditLoad();
  if (a === "rivaledit") openRivalEdit(id);
  else if (a === "rivalimgdel") { if (E()[id]) delete E()[id].img; rivalEditSave(); render(); openRivalEdit(id); }
  else if (a === "rivalreset") { if (!armed(b, "Wirklich zurücksetzen?")) return; delete E()[id]; rivalEditSave(); render(); closeSheet(); toast("Original wiederhergestellt"); }
});
document.addEventListener("change", ev => { if (ev.target.id === "rv-file" && ev.target.files[0] && sheetCtx && sheetCtx.kind === "rival") readRivalImg(ev.target.files[0], sheetCtx.id); });
document.addEventListener("submit", ev => {
  const f = ev.target.closest('form[data-form="rival"]'); if (!f) return; ev.preventDefault();
  const id = sheetCtx.id, r = RIVALS.find(x => x[0] === id), name = $("#rv-name").value.trim(), nick = $("#rv-nick").value.trim(), E = rivalEditLoad();
  E[id] = Object.assign({}, E[id], { name: name && name !== r[1] ? name : undefined, nick: nick && nick !== rivalNickDefault(r) ? nick : undefined });
  if (!E[id].name && !E[id].nick && !E[id].img && !E[id].forms) delete E[id];
  rivalEditSave(); render(); closeSheet(); toast("Gespeichert");
});

/* ---------- Liga prominent auf der Startseite (ab 1.98, Pauls Wunsch) ----------
   Statt „XP diese Woche / Tagesziele / Tage in Folge“: Liga-Wappen, Platz in der Liga, Weg zum Aufstieg, Wochenrennen.
   Tagesziele, Serie und Wochen-XP bleiben als kleine Chips. */
/* Feinstufe im Wappen (2.07, Pauls Wunsch): unteres Drittel der Liga „−“ (frisch aufgestiegen), oberes Drittel „+“ (kurz vor dem Aufstieg) */
function leagueMod(L) { const g = leagueOf(L); if (g[0] === "L") return ""; const f = (L - rangSh() - g[2]) / (g[3] - g[2]); return f < 1 / 3 ? "−" : f >= 2 / 3 ? "+" : ""; }
function leagueEmblem(lg, size = 64, mod = "") {
  const sym = lg[0] === "L" ? "★" : lg[0] + mod;
  return `<svg viewBox="0 0 64 72" width="${size}" height="${Math.round(size * 1.125)}" aria-hidden="true" class="lgemblem" style="--lc:${lg[4]}">
    <defs><linearGradient id="lg-${lg[0]}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lg[4]}" stop-opacity=".95"/><stop offset="1" stop-color="${lg[4]}" stop-opacity=".45"/></linearGradient></defs>
    <path d="M32 3 L59 15 V38 C59 54 46 64 32 69 C18 64 5 54 5 38 V15 Z" fill="url(#lg-${lg[0]})" stroke="${lg[4]}" stroke-width="2"/>
    <path d="M32 10 L53 19 V38 C53 50 43 58 32 62 C21 58 11 50 11 38 V19 Z" fill="rgba(0,0,0,.28)"/>
    <text x="32" y="${lg[0] === "L" ? 46 : 47}" text-anchor="middle" font-family="var(--f-display)" font-weight="800" font-size="${lg[0] === "L" ? 28 : mod ? 25 : 30}" fill="#fff">${sym}</text></svg>`;
}
/* Startseite neu (1.99, Pauls Rückmeldung „zu voll“): eine Identität, ein Ziel, eine Wochenschleife.
   Liga + Platz sitzen unter dem Namen (statt Klassen-Raute und „noch x % bis Level“); darunter nur der Aufstiegs-Balken
   und das Wochenrennen. Gesamtplatz, Top-%, nächster Gegner, Tagesziele und Serie stehen in Rangliste bzw. Erledigen. */
function leagueNow() {
  const now = Date.now(), list = rankBoard(now), me = list.find(x => x.me), li = leagueIdx(me.L), mates = list.filter(x => leagueIdx(x.L) === li);
  return { now, list, me, L: me.L, li, lg: LEAGUES[li], mates, pos: mates.findIndex(x => x.me) + 1 };
}
function leagueLineHtml() {
  if (!S || !S.createdAt || !S.rulesV) return "";
  const k = leagueNow();
  return `<button class="lgline" data-act="rankopen" data-id="liga" style="--lc:${k.lg[4]}" aria-label="${esc(k.lg[1])}${leagueMod(k.L) ? (leagueMod(k.L) === "+" ? ", kurz vor dem Aufstieg" : ", frisch aufgestiegen") : ""}, Platz ${k.pos} von ${k.mates.length}, Rangliste öffnen">${leagueEmblem(k.lg, 40, leagueMod(k.L))}<span class="lgline-txt"><span class="lgline-name">${esc(k.lg[1])}<span class="lgline-sub"> · Duelllevel ${fmt1(k.L)}</span></span><span class="lgline-pos num">#${k.pos}<small> von ${k.mates.length}</small></span></span></button>`;
}
function leagueHeroHtml() {
  if (!S || !S.createdAt || !S.rulesV) return "";
  try { weekTick(); } catch (e) {}
  const k = leagueNow(), sh = rangSh(), up = k.li < LEAGUES.length - 1 ? k.lg[3] + sh - k.L : null, prog = clamp((k.L - sh - k.lg[2]) / (k.lg[3] - k.lg[2]), 0, 1);
  const wk = S.rivals && S.rivals.wk, wb = wk ? weekBoard(wk, k.now) : null, wme = wb ? wb.find(x => x.me) : null, wab = wme && wb[wme.pos - 2], half = wb ? Math.ceil(wb.length / 2) : 0;
  const prize = !wme ? "" : wme.pos === 1 ? "Epische Truhe" : wme.pos <= 3 ? "Seltene Truhe" : wme.pos <= half ? "Truhe" : `Truhe ab #${half}`;
  return `<div class="lghero2" style="--lc:${k.lg[4]}">
    ${dqLineHtml()}
    ${jobLineHtml()}
    ${gateLineHtml()}
    ${up != null ? `<div class="lgup"><div class="small" style="display:flex;justify-content:space-between;gap:8px"><span class="muted">Aufstieg in die ${esc(LEAGUES[k.li + 1][1])}</span><b class="num">noch ${fmt1(up)} Duelllevel</b></div>${bar(prog, "thin xp")}</div>` : `<div class="small muted">Höchste Liga erreicht – Level 100 bleibt das Ziel.</div>`}
    ${wme ? `<button class="lgweek" data-act="rankopen" data-id="woche"><span class="lgweek-pos num">#${wme.pos}</span><span class="lgweek-main"><b>Wochenrennen</b><span class="small muted num">${wab ? `noch ${fmt(wab.xp - wme.xp + 1)} XP bis #${wme.pos - 1}` : "Du führst!"}</span></span><span class="lgweek-prize small${wme.pos > half ? " muted" : ""}">${prize}</span></button>` : ""}
    ${archLineHtml(k.L)}
    ${shadowLineHtml()}
  </div>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='rankopen']"); if (!b) return; UI.rankView = b.dataset.id; UI.tab = "rank"; render(); scrollTop0(); });

/* ---------- Erzrivalen in der Ansicht (2.02) ---------- */
/* ---------- Saga der Erzrivalen (3.70, Pauls Wunsch) ----------
   Meilensteine von Deku und Jinwoo werden als Ereignis gemeldet (Toast) und in der Erzrivalen-Karte als „Saga“ gesammelt:
   - Deku überholt erstmals eine Figur aus My Hero Academia, erreicht eine neue Stufe (Full Cowling …), Bakugo und Deku überholen sich gegenseitig.
   - Jinwoo steigt einen Jäger-Rang auf (E → D → … → S → Legende), erreicht eine neue Stufe (The Awakened …) oder überholt erstmals
     eine Figur aus Solo Leveling. Jede Meldung sagt, wo du im Vergleich stehst. A.ev = [{t, w, tx}] (höchstens 40). */
/* 3.71 (Pauls Wunsch): Jinwoos Schatten. Erreicht er das Level, auf dem er den Gegner im Werk besiegt hätte, holt er sich dessen Schatten
   (Reihenfolge wie im Werk: Jobwechsel → Rotes Tor → Dämonenschloss → Ork-Raid → Hwang Dongsuk → Jeju → Erbe des Schattenmonarchen).
   [Level, Schatten, Gegner, Ort]; A.jwSh = erhaltene Schatten. */
/* 3.72 (Pauls Wunsch): Level an den Gegnern in der Rangliste ausgerichtet – Jinwoo braucht etwa 2 Level mehr als der Besiegte
   (Hwang Dongsuk 52,3 · Kim Chul 60,4 · Baruka 67,7 · Kargalgan 68,2 · Hwang Dong-Su 75 (3.245) · Ameisenkönig 80,6). Greed ist der Schatten von
   Hwang Dong-Su (bis 3.71 falsch Hwang Dongsuk). Hwang Dongsuk fällt vor dem Jobwechsel – Sieg ohne Schatten (5. Feld = kein Schatten). */
const JW_SHADOWS = [[54.5, "Hwang Dongsuk", "Hwang Dongsuk", "Hinterhalt im C-Rang-Dungeon", 1], [57, "Igris", "Blutroter Kommandant Igris", "Jobwechsel-Prüfung"],
  [62.5, "Iron", "Kim Chul", "Rotes Tor"], [64, "Tank", "Eisbär-Anführer", "Rotes Tor"], [67, "Kaisel", "Wyvern Kaisellin", "Dämonenschloss"],
  [70.5, "Tusk", "Hochork-Schamane Kargalgan", "Ork-Raid"], [77, "Greed", "Hwang Dong-Su", "Rache der Hwang-Brüder"],
  [82.5, "Beru", "Ameisenkönig", "Insel Jeju"], [92, "Bellion", "Großmarschall Bellion", "Erbe des Schattenmonarchen"]];
const JW_SH = JW_SHADOWS.filter(x => !x[4]);
function jwSkillHtml(A) {
  if (typeof JW_SK === "undefined") return "";
  const r = rivalSkRank(A.jw), on = typeof jwSkList === "function" ? jwSkList(A.jw, r) : [], nx = JW_SK.find(x => x[0] > A.jw);
  const cur = on.length && r ? on.map(([d, , f]) => `${d.ic} ${esc(d.name)} <span class="muted">${fmt(f * 100)} %</span>`).join(" · ") : `<span class="muted">noch keine – Fähigkeiten wirken ab Level 43 (Rang 1)</span>`;
  return `<div class="small" style="margin:-2px 0 4px 4px">✨ <b>Fähigkeiten${r ? ` Rang ${r}` : ""}</b>: ${cur}${nx ? `<span class="muted"> · nächste: ${nx[3]} ${esc(nx[1])} ab Level ${nx[0]}</span>` : ""}</div>`;
}
function jwShadowHtml(A) {
  const have = JW_SH.filter(x => (A.jwSh || []).includes(x[1])), nx = JW_SHADOWS.find(x => !(A.jwSh || []).includes(x[1]));
  const nxt = nx ? nx[4] ? `nächster Sieg: ${esc(nx[2])} (${esc(nx[3])}) ab Level ${fmt1(nx[0])}` : `nächster: ${esc(nx[1])} (${esc(nx[2])}, ${esc(nx[3])}) ab Level ${fmt1(nx[0])}` : "";
  return `<div class="small" style="margin:-2px 0 8px 4px">🌑 <b>Schatten ${have.length}/${JW_SH.length}</b>${have.length ? `: ${have.map(x => esc(x[1])).join(", ")}` : ""}${nx ? `<span class="muted"> · ${nxt}, noch ${fmt1(Math.max(0, nx[0] - A.jw))}</span>` : ""}</div>`;
}
const SAGA_WORLD = { rv41: "My Hero Academia", rvA2: "Solo Leveling" };
function sagaPassable(id) { const w = SAGA_WORLD[id]; return RIVALS.filter(r => !isArch(r) && r[0] !== id && r[9] === w); }
/* 3.112 (Pauls Wunsch): Mirio und Shoto wachsen bis Ende 2028 – jedes erste Überholen in der Rangliste kommt in die Saga
   (mehrere auf einmal zusammengefasst), mit ihrem neuen Platz. A.grPass[id] = schon Überholte. */
const SAGA_GROW = ["rv09", "rv54", "rv96", "rv83"];   // 3.131: + Gon und Killua
function gonSagaEv(A, L, now) {
  const g = gonSt(), r = RIVALS.find(x => x[0] === GON.id), ev = []; if (!g || !r) return ev; const nm = `<b>${esc(rivalName(r))}</b>`;
  if (now >= g.t0 && !A.gon1) { A.gon1 = now; ev.push({ w: "gon", tx: `${nm} – Gon-san! Aus Wut und Verzweiflung opfert Gon sein ganzes Potenzial und wird erwachsen: Level ${GON.san}${(() => { const pl = 1 + RIVALS.filter(x => x[0] !== GON.id && rivalLevel(x, now) > GON.san).length; return pl === 1 ? ", an der Spitze der Rangliste" : ` – Platz ${pl} der Rangliste`; })()}. Niemand kennt sein Limit. Der Zustand hält bis ${new Date(g.t1).toLocaleDateString("de-DE")} – lang genug für ein ganzes Turnier.` }); }
  if (now >= g.t1 && !A.gon2) { A.gon2 = now; const Lg = rivalLevel(r, now); A.grPass = A.grPass || {}; A.grPass[GON.id] = RIVALS.filter(x => x[0] !== GON.id && rivalLevel(x, now) < Lg).map(x => x[0]);
    ev.push({ w: "gon", tx: `Der Preis von Gon-san: ${nm} hat sein Nen verloren und fällt auf Level ${fmt1(Lg)} – ${sagaGap(Lg, L)}. Er kämpft sich in etwa 18 Monaten zurück.` }); }
  if (now >= g.t1 + GON.rec * DAY && !A.gon3) { A.gon3 = now; ev.push({ w: "gon", tx: `${nm} hat sein Nen zurück – Level ${fmt1(rivalLevel(r, now))}, wieder auf seinem Weg nach oben.` }); }
  return ev;
}
function sagaGrowEv(A, L, now) {
  const ev = []; A.grPass = A.grPass || {};
  for (const id of SAGA_GROW) { const g = RIVALS.find(x => x[0] === id); if (!g) continue; const Lg = rivalLevel(g, now);
    if (!A.grPass[id]) { A.grPass[id] = RIVALS.filter(r => r[0] !== id && rivalLevel(r, now) < Lg).map(r => r[0]); continue; }   // 3.131: neu dabei – still einordnen
    if (id === GON.id) { const gs = gonSt(); if (gs && now >= gs.t0 && now < gs.t1) continue; }   // im Gon-san-Zustand meldet gonSagaEv
    const seen = A.grPass[id];
    const nw = RIVALS.filter(r => r[0] !== id && !seen.includes(r[0]) && rivalLevel(r, now) < Lg).map(r => ({ r, L: rivalLevel(r, now) })).sort((a, b) => a.L - b.L);
    if (!nw.length) continue; for (const x of nw) seen.push(x.r[0]);
    const place = 1 + RIVALS.filter(r => r[0] !== id && rivalLevel(r, now) > Lg).length + (L > Lg ? 1 : 0);
    ev.push({ w: "gr", tx: `${esc(rivalName(g))} macht Boden gut: überholt ${sagaNames(nw)} – jetzt Platz ${place} der Rangliste (Level ${fmt1(Lg)}${Lg > L ? `, ${fmt1(Lg - L)} vor dir` : `, ${fmt1(L - Lg)} hinter dir`}).` }); }
  return ev;
}
function sagaSeed(A, now) {
  if (A.shV !== 2) { A.shV = 2; A.jwSh = null; }   // 3.72: neue Level, still neu einordnen
  if (!A.jwSh) A.jwSh = JW_SHADOWS.filter(x => A.jw >= x[0]).map(x => x[1]);   // 3.71: bisher Erreichtes still
  if (!A.grPass) { A.grPass = {}; for (const id of SAGA_GROW) { const g = RIVALS.find(x => x[0] === id); if (g) A.grPass[id] = RIVALS.filter(r => r[0] !== id && rivalLevel(r, now) < rivalLevel(g, now)).map(r => r[0]); } }   // 3.112: still einordnen
  if (A.sagaV) return; A.sagaV = 1; A.ev = A.ev || [];
  A.dkPass = sagaPassable("rv41").filter(r => rivalLevel(r, now) <= (A.dk ?? DEKU.start)).map(r => r[0]);
  A.jwPass = sagaPassable("rvA2").filter(r => rivalLevel(r, now) <= A.jw).map(r => r[0]);
}
/* Neu überholte Figuren, aufsteigend nach Level; mehrere auf einmal werden zu einer Meldung zusammengefasst */
function sagaNew(seen, pool, x, now) { const out = []; for (const r of pool) { if (seen.includes(r[0])) continue; const Lr = rivalLevel(r, now); if (x >= Lr) { seen.push(r[0]); out.push({ r, L: Lr }); } } return out.sort((a, b) => a.L - b.L); }
function sagaNames(l) { const n = l.map(x => `<b>${esc(rivalName(x.r))}</b>`); if (n.length === 1) return n[0]; const k = n.length > 4 ? n.slice(-3) : n.slice(0, -1); const last = n.length > 4 ? `${n.length - 3} weiteren` : n[n.length - 1]; return n.length > 4 ? `${k.join(", ")} und ${last}` : `${k.join(", ")} und ${last}`; }
const sagaGapD = (x, R) => sagaGap(x, R).replace("Level", "Duelllevel");   // 3.177: Erzrivalen gegen dein Duelllevel
function sagaGap(x, L) { const d = x - L; return Math.abs(d) < 0.05 ? "gleichauf mit dir" : d > 0 ? `${fmt1(d)} Level vor dir` : `${fmt1(-d)} Level hinter dir`; }
function archSaga(prev, A, L, now, R) {   // R: dein Duelllevel bei Durchschnittsform (archRef), L: Level (Rangliste)
  sagaSeed(A, now); const ev = [], dk = A.dk ?? DEKU.start, nD = esc(rivalName(RIVALS.find(x => x[0] === "rv41"))), nJ = esc(rivalName(RIVALS.find(x => x[0] === "rvA2"))), nB = esc(rivalName(RIVALS.find(x => x[0] === "rvA1")));
  /* Deku */
  if (dekuStage(dk) !== dekuStage(prev.dk)) ev.push({ w: "dk", tx: `${nD} erreicht <b>${esc(dekuStage(dk))}</b> (Level ${fmt1(dk)}) – ${sagaGapD(dk, R)}.` });
  const pD = sagaNew(A.dkPass, sagaPassable("rv41"), dk, now);
  if (pD.length) { const top = pD[pD.length - 1]; ev.push({ w: "dk", tx: `${nD} ist an ${sagaNames(pD)} vorbei${pD.length === 1 ? ` (Level ${fmt1(top.L)})` : ""} – ${top.L > R ? `${pD.length === 1 ? "" : `${esc(rivalName(top.r))} ist `}${fmt1(top.L - R)} Level über deinem Duelllevel. Zieh nach!` : pD.length === 1 ? "den hast du schon hinter dir." : "die hast du schon hinter dir."}` }); }
  const bkWas = prev.bk > prev.dk, bkNow = A.bk > dk;
  if (A.dkLead && !A.dkLeadEv) { A.dkLeadEv = now; ev.push({ w: "dk", tx: `${nD} erreicht <b>One For All 100 %</b> – ab jetzt liegt er meist vor ${nB}, aber Bakugo kann sich die Führung zwischendurch zurückholen. ${nD} ist ${sagaGapD(dk, R)}.` }); }
  if (bkWas && !bkNow) ev.push({ w: "dk", tx: `${nD} hat <b>${nB}</b> überholt!${dk < BK_LEAD ? " Bakugo wird zurückschlagen" : ""} – ${nD} ist ${sagaGapD(dk, R)}.` });   // 3.155
  if (!bkWas && bkNow) ev.push({ w: "bk", tx: `${nB} hat sich <b>${nD}</b> zurückgeholt – ${sagaGapD(A.bk, R)}.` });
  /* Jinwoo */
  const tW = tierOf(prev.jw)[0], tN = tierOf(A.jw)[0];
  if (tW !== tN) ev.push({ w: "jw", tx: `${nJ} steigt auf: <b>${esc(tN)}</b>-Jäger (Level ${fmt1(A.jw)}) – ${sagaGapD(A.jw, R)}.` });
  if (archStage(A.jw) !== archStage(prev.jw)) ev.push({ w: "jw", tx: `${nJ} wird <b>${esc(archStage(A.jw))}</b> – ${A.jw > R ? "er ist an dir vorbei." : "noch liegst du vorn."}` });
  const pJ = sagaNew(A.jwPass, sagaPassable("rvA2"), A.jw, now);
  if (pJ.length) ev.push({ w: "jw", tx: `${nJ} hat ${sagaNames(pJ)} eingeholt${pJ.length === 1 ? ` (Level ${fmt1(pJ[0].L)})` : ""} – ${sagaGapD(A.jw, R)}.` });
  for (const x of JW_SHADOWS) if (A.jw >= x[0] && !A.jwSh.includes(x[1])) { A.jwSh.push(x[1]); const n = JW_SH.filter(y => A.jwSh.includes(y[1])).length;
    ev.push({ w: "sh", tx: x[4] ? `${nJ} besiegt <b>${esc(x[2])}</b> (${esc(x[3])}) – noch ohne Schatten, die Schattenextraktion kommt erst mit dem Jobwechsel. ${sagaGapD(A.jw, R)[0].toUpperCase() + sagaGapD(A.jw, R).slice(1)}.`
      : `„Erhebe dich.“ ${nJ} besiegt ${esc(x[2])} (${esc(x[3])}) und holt sich den Schatten <b>${esc(x[1])}</b> – ${n}/${JW_SH.length} Schatten, ${sagaGapD(A.jw, R)}.` }); }
  if (typeof JW_SK !== "undefined") for (const x of JW_SK) if (x[0] > 0 && prev.jw < x[0] && A.jw >= x[0]) ev.push({ w: "jw", tx: `${nJ} erlernt <b>${x[3]} ${esc(x[1])}</b> – ${esc(x[2])}.` });   // 3.73
  ev.push(...sagaGrowEv(A, L, now));   // 3.112
  ev.push(...gonSagaEv(A, L, now));    // 3.131
  for (const e of ev) e.t = now;
  A.ev = A.ev.concat(ev).slice(-40);
  return ev;
}
function sagaNext(A) {
  const out = [], now = Date.now(), dk = A.dk ?? DEKU.start, nm = id => esc(rivalName(RIVALS.find(x => x[0] === id)));
  const ds = DEKU_STAGES.find(x => x[0] > dk); if (ds) out.push(`🟢 ${nm("rv41")}: ${esc(ds[1])} bei ${ds[0]}`);
  const pr = sagaPassable("rv41").filter(r => !(A.dkPass || []).includes(r[0])).map(r => [r, rivalLevel(r, now)]).filter(x => x[1] > dk).sort((a, b) => a[1] - b[1])[0];
  if (pr) out.push(`🟢 überholt ${esc(rivalName(pr[0]))} in ${fmt1(pr[1] - dk)}`);
  if (!A.dkLead) out.push(`💥 ${nm("rv41")} liegt ab Level ${BK_LEAD} meist vor ${nm("rvA1")}`);   // 3.115/3.155
  const jw = A.jw || 0, sh = typeof JW_SHADOWS !== "undefined" ? JW_SHADOWS.find(x => !(A.jwSh || []).includes(x[1])) : null, js = ARCH_STAGES.find(x => x[0] > jw), jk = typeof JW_SK !== "undefined" ? JW_SK.find(x => x[0] > jw) : null;
  const cand = [js && [js[0], `${esc(js[1])}`], sh && [sh[0], sh[4] ? `Sieg über ${esc(sh[2])}` : `Schatten ${esc(sh[1])}`], jk && [jk[0], `${jk[3]} ${esc(jk[1])}`]].filter(Boolean).sort((a, b) => a[0] - b[0])[0];
  if (cand) out.push(`🔷 ${nm("rvA2")}: ${cand[1]} bei ${fmt1(cand[0])} (jetzt ${fmt1(jw)})`);
  return out;
}
function sagaHtml(A, max = 4) {
  const ev = (A && A.ev || []).slice(-max).reverse();
  const ic = { dk: "🟢", jw: "🔷", sh: "🌑", bk: "💥", gr: "⬆️", gon: "⚡" };
  /* 3.100: immer sichtbar – ohne Ereignisse (oder darunter) die nächsten Meilensteine von Deku und Jinwoo */
  const nx = A ? sagaNext(A) : [];
  const nextH = nx.length ? `<div class="small muted" style="margin-top:2px">Als Nächstes: ${nx.join(" · ")}</div>` : "";
  if (!ev.length) return `<div class="sheetcard" style="gap:6px;margin-top:4px"><div class="small" style="font-weight:600">📖 Saga</div><div class="small muted">Noch keine Ereignisse – hier erscheinen die Meilensteine von Deku, Bakugo und Jinwoo und wenn Mirio oder Shoto in der Rangliste aufsteigen.</div>${nextH}</div>`;
  return `<div class="sheetcard" style="gap:6px;margin-top:4px"><div class="small" style="font-weight:600">📖 Saga</div>${ev.map(e => `<div class="small" style="display:flex;gap:8px"><span aria-hidden="true">${ic[e.w] || "⚔"}</span><span>${e.tx} <span class="muted">· ${esc(fmtDay(e.t))}</span></span></div>`).join("")}${nextH}</div>`;
}
function archInfo() {   // 3.177: Abstände zu deinem Duelllevel bei Durchschnittsform
  const A = S.rivals && S.rivals.arch; if (!A) return null;
  const r1 = RIVALS.find(x => x[0] === "rvA1"), r2 = RIVALS.find(x => x[0] === "rvA2"), r3 = RIVALS.find(x => x[0] === "rv41"), dk = A.dk ?? DEKU.start, R = archRef();
  return { A, R, r1, r2, r3, dk, n1: rivalName(r1), n2: rivalName(r2), n3: rivalName(r3), d1: A.bk - R, d2: A.jw - R, d3: dk - R };
}
function archCardHtml(list, L) {
  const k = archInfo(); if (!k) return "";
  const row = (r, d, txt) => { const x = list.find(y => y.id === r[0]); return rrowHtml(x, `<span class="rlv"><b class="num">${fmt1(x.L)}</b><span class="small num" style="color:${d > 0 ? "var(--warn)" : "var(--ok)"}">${d > 0 ? "+" : "−"}${fmt1(Math.abs(d))}</span></span>`, Date.now()) + `<div class="small muted" style="margin:-2px 0 8px 4px">${txt}</div>`; };
  const g = rvGoals(k.A.R ?? k.R, Date.now(), k.dk), pace = (x, goal, m) => ((m ? rvMove(x, goal, m, 1 / 7) : bkStep(x, goal, 1 / 7)) - x) * 7;
  const st = (x, goal, m) => { const p = pace(x, goal, m), d = goal - x; return p < 0.05 ? m ? "wartet auf dich: Er ist an seinem Ziel und wächst erst weiter, wenn du wächst." : "wartet, bis Deku nachzieht." : `steigt gerade ${fmt1(p)} Level pro Woche. ${d > 6 ? `Er klettert so schnell er kann, bis er bei dir ist (Ziel zurzeit Level ${fmt1(goal)}).` : `Sein Ziel zurzeit: Level ${fmt1(goal)}, also ${Math.abs(goal - k.R) < 0.05 ? "genau auf deiner Höhe" : `${fmt1(Math.abs(goal - k.R))} ${goal > k.R ? "über" : "unter"} dir`}.`}`; };
  const bd = k.A.bk - k.dk, t1 = `${st(k.A.bk, g.bk)} ${bd > 0.05 ? `${fmt1(bd)} Level vor Deku` : bd < -0.05 ? `${fmt1(-bd)} Level hinter Deku` : "Gleichauf mit Deku"}, die Führung wechselt.`;
  const how = `<details class="erk small" data-ui="archHow"${UI.archHow ? " open" : ""} style="margin:4px 0 8px 4px"><summary class="muted">So wachsen sie</summary><div class="erk muted" style="display:grid;gap:6px;margin-top:6px">
    <span>Maßstab ist dein <b>Duelllevel</b> mit Werten, Ausrüstung, Fähigkeiten und deiner <b>Durchschnittsform der letzten 4 Wochen</b> (${fmt(archForm() * 100)} %), jetzt ${fmt1(k.R)}. Gezählt wird die Form nur zwischen ${fmt(RVG.w[0] * 100)} und ${fmt(RVG.w[1] * 100)} %: Bist du besser in Form, bleibt das dein Vorteil.</span>
    <span>Jeder hat einen eigenen Weg. Liegt der über dir, geht ${esc(k.n2)} bis zu ${fmt1(RVG.jw.hi)} und ${esc(k.n3)} bis zu ${fmt1(RVG.dk.hi)} Level vor dir her. Bist du weiter, bleiben sie höchstens ${fmt1(RVG.jw.lo)} bzw. ${fmt1(RVG.dk.lo)} Level zurück.</span>
    <span>Nach einem Sprung (neue Waffe, Fähigkeit, Wert) hast du etwa 3 bis 4 Wochen Vorsprung, dann sind sie wieder da. Stehst du still, stehen sie auch. Ihre Level sinken nie.</span>
    <span>Mirio, Shoto, Killua und Gon haben feste Wege und lassen sich von ${esc(k.n3)} mitziehen.</span></div></details>`;
  return `<section><div class="sechead"><h3>⚔ Erzrivalen</h3><span class="small muted num">Abstand zu Duelllevel ${fmt1(k.R)}</span></div><div class="rlist">${row(k.r2, k.d2, `${esc(k.n2)} ${st(k.A.jw, g.jw, RVG.jw)}`)}${jwSkillHtml(k.A)}${jwShadowHtml(k.A)}${row(k.r3, k.d3, `${esc(k.n3)} ${st(k.dk, g.dk, RVG.dk)}`)}${row(k.r1, k.d1, `${esc(k.n1)} ${t1}`)}</div>${how}${`<button class="sheetcard" style="text-align:left;width:100%;gap:4px;margin-top:4px" data-act="tab" data-tab="saga"><b>📖 Saga ›</b><span class="small muted">${(() => { const e = (k.A.ev || []).slice(-1)[0]; return e ? `Zuletzt: ${e.tx.replace(/<[^>]+>/g, "").slice(0, 90)}${e.tx.replace(/<[^>]+>/g, "").length > 90 ? " …" : ""}` : "Meilensteine deiner Erzrivalen und der Hauptfiguren"; })()}</span></button>`}</section>`;
}
function archLineHtml() {
  const k = archInfo(); if (!k) return "";
  const f = (n, d) => `<span><b>${esc(n.split(" ").pop())}</b> <span class="num" style="color:${d > 0 ? "var(--warn)" : "var(--ok)"}">${d > 0 ? "+" : "−"}${fmt1(Math.abs(d))}</span></span>`;
  return `<button class="lgarch small" data-act="rankopen" data-id="liga" aria-label="Erzrivalen: Abstand zu deinem Duelllevel, in der Rangliste öffnen"><span class="muted">⚔ Erzrivalen</span>${f(k.n1, k.d1)}${f(k.n2, k.d2)}${f(k.n3, k.d3)}</button>`;
}

/* ---------- Anime-Namen als private Datei (2.31) ----------
   Die echten Namen stehen nicht im öffentlichen Code. Paul lädt eine JSON-Datei {typ: "grind-rivalen", rivalen: [{id, name, beiname, werk, typ}]};
   sie landet wie eigene Namen im Gerätespeicher (KEY_RIVALS, auch im Backup). Eigene Bilder ziehen mit um, wenn der alte Name zur neuen Figur
   passt (gemeinsame Wörter). Vorher wird der alte Stand unter grind.rivals.v1.vor231 gesichert. Erzrivalen bleiben unberührt. */
function rivalPackImport(obj) {
  const list = obj && (obj.rivalen || obj.list);
  if (!Array.isArray(list) || !list.length) throw new Error("In der Datei stehen keine Rivalen.");
  const E = rivalEditLoad(), old = JSON.parse(JSON.stringify(E));
  try { store.set("grind.rivals.v1.vor231", JSON.stringify(old)); } catch (e) {}
  const words = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length >= 3);
  const imgs = {}; let lost = 0;
  for (const [oid, ed] of Object.entries(old)) { if (!ed || !ed.img || /^rvA/.test(oid)) continue;
    const ws = words(ed.name); let best = null, bs = 0;
    for (const f of list) { const fw = words(f.name), sc = fw.filter(w => ws.includes(w)).length + (fw.join(" ") === ws.join(" ") ? 1 : 0); if (sc > bs) { bs = sc; best = f; } }
    if (best && !imgs[best.id]) imgs[best.id] = ed.img; else lost++; }
  let n = 0;
  for (const f of list) { if (!f || !f.id || /^rvA/.test(f.id) || !RIVALS.some(r => r[0] === f.id)) continue;
    const ed = { name: String(f.name || "").slice(0, 60) || undefined, nick: String(f.beiname || f.nick || "").slice(0, 60) || undefined, t: f.typ || undefined, w: f.werk || undefined, img: imgs[f.id] };
    E[f.id] = ed; n++; }
  rivalEditSave(); return { n, moved: Object.keys(imgs).length, lost };
}
function rivalPackHtml() {
  const E = rivalEditLoad(), n = RIVALS.filter(r => !isArch(r) && E[r[0]] && E[r[0]].w).length;
  return `<div class="sheetcard" style="gap:8px;margin-bottom:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="small">${n ? `<b>Anime-Namen geladen</b> <span class="muted">(${n} Figuren)</span>` : `<b>Echte Namen fehlen noch</b><br><span class="muted">Lade die Datei „grind-rivalen-anime.json“.</span>`}</span>
    <label class="btn" style="width:auto;padding:8px 12px;font-size:14px">${n ? "Neu laden" : "Datei laden"}<input type="file" accept=".json,application/json" id="rv-pack" style="display:none"></label></div></div>`;
}
document.addEventListener("change", ev => {
  if (ev.target.id !== "rv-pack" || !ev.target.files[0]) return;
  const fr = new FileReader();
  fr.onload = () => { try { const r = rivalPackImport(JSON.parse(fr.result)); render(); toast(`<b>${r.n} Rivalen benannt</b>${r.moved ? `<br>${r.moved} ${r.moved === 1 ? "eigenes Bild" : "eigene Bilder"} übernommen` : ""}${r.lost ? `<br>${r.lost} ${r.lost === 1 ? "Bild passte" : "Bilder passten"} zu keiner Figur (gesichert)` : ""}`); } catch (e) { toast("Diese Datei passt nicht: " + esc(e.message || "")); } };
  fr.readAsText(ev.target.files[0]);
});

/* ---------- Duell (2.31, Profile 2.34) ----------
   2.34 (Pauls Wunsch): jede Figur hat ein eigenes Profil (1–10 je Wert: STR Kraft, AGI Tempo/Ausdauer, VIT Zähigkeit, INT Verstand, PER Wahrnehmung),
   z. B. Kenpachi stark in Kraft, Ausdauer und Zähigkeit, schwach im Verstand. Rivalen-Level = gewichtete Summe der SORTIERTEN Werte:
   stärkster 35 %, zweiter 25 %, dritter 18 %, vierter 12 %, schwächster 10 % – die Top-Eigenschaften zählen mehr. Die Werte werden so verschoben
   (Profil × 10 + Abstand, 1–100), dass diese Formel genau das Level des Rivalen ergibt. Ohne Profil: alte Regel (feste Abweichung + Typ). */
const DUEL_TYPE = { K: "STR", A: "AGI", V: "VIT", I: "INT", P: "PER" };
const DUEL_ORDER = ["STR", "AGI", "VIT", "INT", "PER"], DUEL_W = [0.35, 0.25, 0.18, 0.12, 0.10];
const RIVAL_PROFILE = { rv52: [8,9,8,9,10], rv01: [8,8,8,10,10], rv53: [10,9,10,6,9], rv02: [6,7,7,10,9], rv57: [10,9,9,10,8], rv59: [10,9,7,6,7], rv60: [8,10,7,8,9], rv61: [10,6,10,6,7], rv62: [8,8,9,7,7], rv51: [9,9,8,8,6], rv63: [8,10,7,7,9], rv64: [10,8,10,2,6], rv66: [8,10,7,6,9], rv65: [6,7,6,10,9], rv67: [9,10,9,6,8], rv68: [6,10,6,7,9], rv50: [10,6,7,7,6], rv71: [9,5,10,5,5], rv70: [9,8,8,6,6], rv75: [7,10,6,6,8], rv05: [9,7,9,2,6], rv72: [6,8,8,9,9], rv79: [9,6,7,5,6], rv73: [6,9,6,8,8], rv74: [8,10,6,5,7], rv76: [7,6,7,9,7], rv06: [8,5,8,8,6], rv77: [10,4,9,5,4], rv48: [6,9,5,6,8], rv78: [9,8,9,7,8], rv07: [5,5,5,9,7], rv80: [6,5,6,8,7], rv25: [8,7,8,4,7], rv81: [6,10,5,8,10], rv23: [8,7,10,5,6], rv10: [9,6,7,3,5], rv82: [6,8,6,8,8], rv24: [9,10,7,3,8], rv49: [9,5,9,4,6], rv08: [6,7,5,9,8], rv83: [6,10,6,8,8], rv54: [8,6,6,7,6], rv26: [6,4,8,4,5], rv27: [6,6,9,6,7], rv09: [7,9,7,6,9], rv84: [7,5,8,3,5], rv55: [5,6,8,8,6], rv28: [5,6,5,8,8], rv85: [4,7,5,8,9], rv29: [6,7,6,7,8], rv86: [10,7,9,7,7], rv11: [6,9,5,6,7], rv30: [5,6,5,9,8], rv12: [5,6,5,8,8], rv56: [7,5,8,4,6], rv31: [6,5,8,4,6], rv87: [4,8,3,5,7], rv13: [6,10,5,6,8], rv32: [3,5,4,6,8], rv14: [4,6,5,8,7], rv33: [5,6,6,6,7], rv34: [5,6,5,6,8], rv15: [4,5,4,10,6], rv88: [7,5,9,3,4], rv35: [8,5,8,4,5], rv58: [4,8,4,6,7], rv36: [5,6,5,6,8], rv16: [5,9,5,6,5], rv37: [6,6,6,7,7], rv38: [4,5,4,8,6], rv03: [4,5,5,6,6], rv89: [3,8,3,6,7], rv17: [5,6,4,5,9], rv39: [5,4,5,7,5], rv40: [4,7,4,4,6], rv90: [5,4,5,6,8], rv18: [3,5,3,5,7], rv41: [9,9,7,9,7], rv19: [6,7,4,2,5], rv42: [4,5,4,6,9], rv43: [10,6,9,6,7], rv44: [9,8,8,9,7], rv91: [2,3,4,6,6], rv04: [10,5,9,5,6], rv92: [2,3,4,6,4], rv45: [2,4,3,4,5], rv93: [9,9,10,8,7], rv20: [5,7,5,3,5], rv94: [5,3,4,7,6], rv46: [4,6,4,5,5], rv69: [6,5,5,4,4], rv95: [10,9,10,4,7], rv21: [4,4,3,4,5], rv96: [9,8,9,4,9], rv47: [2,5,3,4,6], rv22: [3,6,4,8,6], rv98: [2,5,5,7,5], rvA1: [8,9,7,7,7], rvA2: [9,9,8,7,9] };
/* 3.55: Verschiebung (Level) je Profil, damit die Kampfstärke in Duell 2.0 dem Level entspricht – gemessen gegen das Referenzfeld, Stand 20.12.2026 (Rivalen ab Level 72) */
const RIVAL_FIT2 = {rv01: 3.3, rv02: 4.9, rv05: 10.7, rv06: 4.6, rv07: 4.4, rv51: 5.1, rv50: 4.5, rv48: 6.3, rv23: 6.3, rv52: 3.5, rv53: 7.5, rv57: 2.7, rv59: 6.1, rv60: 4.6, rv61: 6.6, rv62: 3.2, rv63: 5.6, rv64: 13.3, rv65: 5.6, rv66: 7.1, rv67: 6.4, rv68: 7.1, rv70: 5.3, rv71: 7.3, rv72: 4, rv73: 4.9, rv74: 7.1, rv75: 6.1, rv78: 3.2, rv79: 4.9, rv95: 9.4, rv93: 4, rv04: 9.6, rv44: 2.5, rv43: 6.1};   // die letzten fünf: 3.187
const duelF = v => [...v].sort((a, b) => b - a).reduce((a, x, i) => a + x * DUEL_W[i], 0);
function duelFit(prof, L, cap = 100) { const raw = prof.map(x => x * 10); let sh = 0, v = raw;   // cap > 100 nur im Turnier (Turnierklassen, 2.89)
  for (let k = 0; k < 14; k++) { v = raw.map(x => clamp(x + sh, 1, cap)); sh += L - duelF(v); }
  return raw.map(x => clamp(x + sh, 1, cap)); }
function rivalLv(r, t = Date.now()) { return isArch(r) ? archLevel(r[0], t) : rivalLevel(r, t); }
function duelStats(r, now = Date.now(), sc = null, wd = null) {   // sc: Simulation (3.151) – eigenes Kampfprofil und Level des Rivalen am gewählten Tag; wd: Wochenduell (3.205, Gegner mit Wochenform)
  const m = model(), me = sysStats(now), L = wd ? wd.To : (sc ? sc.rivalL(r) + (sc.tcT || 0) : rivalLv(r, now)), prof = RIVAL_PROFILE[r[0]];   // 3.159: Simulation mit Turnierklasse (Gegner +T)
  const cl = s => sc ? sc.vec[Math.max(0, DUEL_ORDER.indexOf(s.ab))] : typeof combatL === "function" ? combatL(s.ab, s.L) : s.L;   // Ausrüstung und Kampferfahrung (2.48)
  if (prof) { const v = rivalFitVec(r[0], prof, L); return { L, prof: true, rows: me.map(s => ({ ab: s.ab, name: s.name, me: cl(s), rv: v[Math.max(0, DUEL_ORDER.indexOf(s.ab))] })) }; }
  const typ = DUEL_TYPE[(rivalEditLoad()[r[0]] || {}).t || r[8]] || null;
  const rows = me.map(s => { let o = (hashStr(r[0] + ":" + s.ab) - 0.5) * 16; if (typ) o += s.ab === typ ? 9 : -2.25; return { ab: s.ab, name: s.name, me: cl(s), o, w: m.info[s.id]?.share || 0 }; });
  const W = rows.reduce((a, x) => a + x.w, 0) || 1, mean = rows.reduce((a, x) => a + x.o * x.w, 0) / W;
  for (const x of rows) x.rv = clamp(L + x.o - mean, 1, 100);
  return { L, rows };
}
/* ---------- Rundenkampf (2.38, Pauls Wunsch „realistischere Duell-Logik“) ----------
   Statt Werte nebeneinander: ein simulierter Kampf, 1.000-mal gespielt → Siegchance. Beide Seiten nach derselben Regel:
   - Kampfwert = Top-Gewichtung 35/25/18/12/10 % (beim Rivalen = sein Level; bei Paul aus seinen Attributen).
   - Jeder kämpft mit seinen Stärken: bestes Attribut in 35 % der Aktionen, zweitbestes 25 % … schwächstes 10 %.
   - Rollen: STR Wucht (gegen Härte), AGI Tempo (gegen Tempo; entscheidet den ersten Schlag), VIT Härte (Lebenspunkte; Druck gegen Wucht),
     INT Taktik (Chance INT/250, die größte Lücke zu wählen; gegen Instinkt), PER Instinkt (Volltreffer PER/400 = doppelter Schaden; gegen Taktik).
   - 2.42 (Pauls Wunsch „realistischer, gegen All Might 0 %“): Die Skala endet bei 100, Level sind Abstände (≈ 15 Level = eine Standardabweichung
     der Männer, siehe MEN_PCT), keine Verhältnisse. Darum zählt der Abstand, und der wirkt stark:
     Angriff = eigener Kampfwert + 40 % der Abweichung des eingesetzten Attributs davon; Abwehr ebenso mit dem Gegen-Attribut.
     Trefferchance logistisch (Angriff − Abwehr)/12; Schaden (6 + Wert/10) × e^((Angriff − Abwehr)/15) × 0,5–1,5.
   - Lebenspunkte 30 + 0,2 × Härte; nach 30 Zügen gewinnt, wer anteilig mehr übrig hat.
   Abgestimmt (Testläufe mit Zufallsprofilen, Level 30 und 55): gleicher Kampfwert ≈ 48 %, Spezialist gegen Allrounder ≈ 54 %,
   3 Level dahinter ≈ 30–39 %, 5 ≈ 22–27 %, 10 ≈ 6–11 %, 15 ≈ 2–3,5 %, 20 ≈ 0,4–1,4 %, 30 ≈ 0 %. Bis 2.41 waren es bei 30 Level Abstand noch ≈ 4 %.
   Zufall mit festem Startwert je Rivale und Tag → die Chance springt nicht beim erneuten Öffnen. */
const DUEL_ROLE = ["Wucht", "Tempo", "Härte", "Taktik", "Instinkt"], DUEL_CTR = [2, 1, 0, 4, 3];
/* 2.54 (Pauls Wunsch): Im Spiel (Duelle, Turnier, Statusfenster, Waffenkammer) nur STR/AGI/VIT/INT/PER und die Kampfrolle,
   nie die echten Attributnamen (Kraft, Freiheit …). Die stehen nur noch auf der echten Seite (Held, Werte, Prüfungs-Ziel). */
const duelRole = ab => DUEL_ROLE[DUEL_ORDER.indexOf(ab)] || "";
const DUEL_P = { hb: 30, hv: 0.2, ini: 40, sc: 12, be: 0.4, tau: 15, tac: 250, crit: 400, n: 1000 };
function duelRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function duelPlan(v) { const o = [0, 1, 2, 3, 4].sort((a, b) => v[b] - v[a]), p = [0, 0, 0, 0, 0]; o.forEach((i, r) => { p[i] = DUEL_W[r]; }); return p; }
/* 3.23 Spezialfähigkeiten: Kampf mit Fähigkeiten von Seite 0 (Paul). Ohne Fähigkeiten läuft exakt der alte Kampf (gleiche Zufallsfolge). */
function duelFightSk(A, B, rnd, log, sk) {
  const P = DUEL_P, S2 = [A, B], K = [duelF(A), duelF(B)], H = [P.hb + P.hv * A[2] + (sk.hpA || 0), P.hb + P.hv * B[2]], hp = H.slice(), pl = [duelPlan(A), duelPlan(B)];   // sk.hpA: Rüstung (3.40)
  const bBest = [0, 1, 2, 3, 4].reduce((b, k) => B[k] > B[b] ? k : b, 0), aTop = Math.max(...A), seen = {}, mark = (s, r, t) => { if (log && !seen[s]) { seen[s] = 1; log.push({ k: "sk", s, r, t }); } };
  let zer = 0, myHits = 0, lastUsed = false;
  let t = rnd() < Math.min(1, 1 / (1 + Math.exp(-(A[1] + (sk.agiA || 0) - B[1]) / P.ini)) + (sk.ini || 0)) ? 0 : 1;   // sk.agiA: Stiefel (3.40)
  if (log) log.push({ k: "start", t });
  for (let r = 1; r <= 30; r++) {
    let again = true, ctr = false;
    while (again) {
      again = false;
      const strong = t === 1 && sk.dfb ? rnd() < sk.dfb : false;   // 3.31 Analyse: Abwehr mit deinem besten Wert
      if (strong) mark("dfb", r, 0);
      const x = S2[t], y = S2[1 - t], def = i => K[1 - t] + P.be * ((strong ? aTop : y[DUEL_CTR[i]]) - K[1 - t]) - (t === 0 ? zer : 0), att = i => K[t] + P.be * (x[i] - K[t]) - (t === 1 && r >= 3 && sk.ana && i === bBest ? sk.ana : 0);
      if (sk.ana && r === 3) mark("ana", r, 0);
      const tacP = x[3] / P.tac + (t === 0 && r >= 3 && sk.ana ? sk.ana / 100 : 0) + (t === 0 && sk.tac ? sk.tac : 0);   // sk.tac: Analyse ab 3.31 (ab Zug 1)
      let i, tac = false;
      if (rnd() < tacP) { tac = true; i = [0, 1, 2, 3, 4].reduce((b, k) => att(k) - def(k) > att(b) - def(b) ? k : b, 0); }
      else { let u = rnd(); i = 0; while (i < 4 && (u -= pl[t][i]) > 0) i++; }
      const e = att(i) - def(i);
      if (rnd() < 1 / (1 + Math.exp(-e / P.sc))) {
        if (t === 1 && sk.decoy && rnd() < sk.decoy) { mark("decoy", r, 1); }
        else {
          let d = (6 + x[i] / 10 + (t === 0 ? (sk.dmgA || 0) : 0)) * Math.exp(e / P.tau) * (0.5 + rnd()); const crit = rnd() < x[4] / P.crit + (t === 0 ? (sk.crit || 0) : 0);   // sk.dmgA: Waffe (3.42)
          if (crit) d *= t === 0 ? 2 + (sk.weak || 0) : 2; if (crit && t === 0 && sk.weak) mark("weak", r, 0);
          if (t === 0 && sk.bers) { const f = 1 + sk.bers * (1 - Math.max(0, hp[0]) / H[0]); d *= f; if (f >= 1.5) mark("bers", r, 0); }
          if (t === 1 && sk.haut) d *= 1 - sk.haut;
          let ko1 = false; if (t === 0 && sk.ko && rnd() < sk.ko) { d = 1e9; ko1 = true; mark("ko", r, 0); }
          hp[1 - t] -= d; if (log) log.push({ k: "hit", t, i, p: Math.min(1, d / H[1 - t]), crit, tac, r, sk: ko1 ? "ko" : undefined });
          if (t === 0 && sk.zerm) { zer += sk.zerm; if (++myHits === 3) mark("zerm", r, 0); }
          if (t === 1 && hp[0] <= 0 && sk.last && !lastUsed && rnd() < sk.last) { hp[0] = H[0] * (sk.lastHp || 0.1); lastUsed = true; mark("last", r, 0); }
          if (hp[1 - t] <= 0) { if (log) log.push({ k: "ko", t, r }); return t === 0; }
          if (t === 0 && sk.extra && rnd() < sk.extra) { mark("extra", r, 0); again = true; continue; }
          if (t === 1 && sk.counter && rnd() < sk.counter) { mark("counter", r, 0); t = 0; again = true; ctr = true; continue; }
        }
      }
    }
    if (ctr) t = 1;
    t = 1 - t;
  }
  const w = hp[0] / H[0] > hp[1] / H[1]; if (log) log.push({ k: "time", t: w ? 0 : 1 }); return w;
}
/* 3.48 Duell 2.0 (Pauls Entscheidung 20.12.): Rollen statt Rang. Das alte System bleibt als Backup (Optionen → „Klassisches Duell“).
   dv: 1 = klassisch, 2 = Duell 2.0; ohne Angabe gilt die Einstellung. */
const duelVer = () => S && S.settings && S.settings.duel1 ? 1 : 2;
function duelFight(A, B, rnd, log, sk, dv, skB) { return (dv || duelVer()) === 2 ? duelFight2(A, B, rnd, log, sk, skB) : duelFight1(A, B, rnd, log, sk); }
/* Duell 2.0 – jedes Attribut wirkt über seine Rolle (Simulation und Abstimmung: Projekt-Dokument grind-duell-2-0-simulation):
   STR Wucht = Schaden × e^((STR−50)/60) · VIT Härte = Lebenspunkte 50 × e^((VIT−50)/60) · AGI Tempo = Aktionen pro Zeit × e^((AGI−50)/90)
   INT Taktik = Lücke finden (0,15 + 0,006 × (INT−50)) und Treffsicherheit · PER Instinkt = Volltreffer (0,15 + 0,018 × (PER−50)) und Ausweichen.
   Angriff gegen Abwehr direkt aus den Attributen (Gegenwerte wie DUEL_CTR), ohne Kampfwert-Anker. Zeitachse statt fester Züge: Der Schnellere
   handelt öfter und meist zuerst; nach 30 Zeiteinheiten entscheidet der Anteil der Lebenspunkte. Level-Abstände wie im alten Kampf
   (5 dahinter ≈ 15 %, 10 ≈ 3 %, 30 chancenlos). Fähigkeiten und Ausrüstung (sk) wirken für Seite 0 (Paul). gh/gd: Rüstung/Waffe in Duell 2.0. */
const DUEL2_P = { hl: 1, sc: 30, tau: 45, tS: 60, tV: 60, tA: 90, hb: 50, d0: 8, tac0: 0.15, tacS: 0.006, crit0: 0.15, critS: 0.018, acc: 60, pe: 60, T: 30, gh: 0.88, gd: 0.54, ana: 25 };   // gh/gd: Mythisch (Summe eng + 5 dahinter) Rüstung Paul 19 → 23, ausgeglichen 26 → 21 · Waffe 29 → 33, 33 → 29
/* 3.55: symmetrisch – skB = Fähigkeiten des Gegners (Rivalen-Fähigkeiten nach Level). Ausrüstung (hpA, dmgA, agiA) nur bei Paul. */
function duelFight2(A, B, rnd, log, sk, skB) {
  const P = DUEL2_P, S2 = [A, B], SK = [sk || {}, skB || {}], pl = [duelPlan(A), duelPlan(B)];
  /* 3.163 (Pauls Idee): Lebenspunkte steigen mit dem Level – je Kampfwert-Level über 50 +1 LP (beide Seiten, also hat ein stärkerer Gegner
     auch mehr). So bleiben Kämpfe auf hohem Level ähnlich lang wie heute (ausgeglichen 95: 4,0 → 5,8 Treffer), Comeback-Fähigkeiten behalten ihren Wert. */
  const hL = v => P.hl * Math.max(0, duelF(v) - 50);
  const H = [P.hb * Math.exp((A[2] - 50) / P.tV) + (SK[0].hpA || 0) * P.gh + hL(A), P.hb * Math.exp((B[2] - 50) / P.tV) + hL(B)], hp = H.slice();
  const sp = [Math.exp((A[1] + (SK[0].agiA || 0) - 50) / P.tA), Math.exp((B[1] - 50) / P.tA)], nx = [(0.5 + rnd()) / sp[0], (0.5 + rnd()) / sp[1]];
  const in0 = SK[0].ini && rnd() < SK[0].ini, in1 = SK[1].ini && rnd() < SK[1].ini; if (in0 && !in1) nx[0] = 0; else if (in1 && !in0) nx[1] = 0;   // Blitzstart: zuerst
  const bBest = [0, 1, 2, 3, 4].reduce((b, k) => B[k] > B[b] ? k : b, 0), top = [Math.max(...A), Math.max(...B)], seen = {};
  const mark = (s, r, side) => { const k = s + side; if (log && !seen[k]) { seen[k] = 1; log.push({ k: "sk", s, r, t: side, o: side === 1 ? 1 : undefined }); } };
  const dmgM = [(P.d0 + (SK[0].dmgA || 0) * P.gd) / P.d0, 1], tb = [clamp(P.tac0 + P.tacS * (A[3] - 50), 0, 0.9), clamp(P.tac0 + P.tacS * (B[3] - 50), 0, 0.9)];
  const cb = [clamp(P.crit0 + P.critS * (A[4] - 50), 0.01, 0.8), clamp(P.crit0 + P.critS * (B[4] - 50), 0.01, 0.8)], ds = [Math.exp((A[0] - 50) / P.tS), Math.exp((B[0] - 50) / P.tS)];
  const hb0 = [(A[3] - B[3]) / P.acc - (B[4] - 50) / P.pe, (B[3] - A[3]) / P.acc - (A[4] - 50) / P.pe], zer = [0, 0], hits = [0, 0], lastU = [false, false];
  if (log) log.push({ k: "start", t: nx[0] <= nx[1] ? 0 : 1 });
  for (let g = 0; g < 800; g++) {
    const t = nx[0] <= nx[1] ? 0 : 1, o = 1 - t, now = nx[t]; if (now > P.T) break;
    nx[t] = now + (0.6 + 0.8 * rnd()) / sp[t];
    const r = Math.min(30, Math.floor(now) + 1), x = S2[t], y = S2[o], a = SK[t], d = SK[o];
    const strong = d.dfb ? rnd() < d.dfb : false;   // Analyse: Abwehr mit dem besten Wert
    /* 3.235 (Pauls Einwand): der beste Wert hilft höchstens P.ana Level über dem passenden. Gilt nur mit dfbG – ältere gespeicherte Kämpfe laufen nach der alten Regel */
    const dG = d.dfbG ? P.ana : 999, df = k => (strong ? Math.min(top[o], y[DUEL_CTR[k]] + dG) : y[DUEL_CTR[k]]) - zer[t];
    if (strong) mark("dfb", r, o);
    if (SK[0].ana && r >= 3) mark("ana", r, 0);
    const anaA = t === 1 && r >= 3 && SK[0].ana ? SK[0].ana : 0;   // alte Analyse-Regel (nur für Wiederholungen)
    const tacP = tb[t] + (a.tac || 0) + (t === 0 && r >= 3 && SK[0].ana ? SK[0].ana / 100 : 0);
    let i = 0, tac = false;
    if (rnd() < tacP) { tac = true; let bv = -1e9; for (let k = 0; k < 5; k++) { const v = x[k] - (k === bBest ? anaA : 0) - df(k); if (v > bv) { bv = v; i = k; } } }
    else { let u = rnd(); while (i < 4 && (u -= pl[t][i]) > 0) i++; }
    const e = x[i] - (i === bBest ? anaA : 0) - df(i);
    if (rnd() < 1 / (1 + Math.exp(-(e / P.sc + hb0[t] - (d.eva || 0))))) {   // eva: Sechster Sinn weicht aus
      if (d.decoy && rnd() < d.decoy) { mark("decoy", r, o); continue; }
      let dm = P.d0 * dmgM[t] * ds[t] * Math.exp(e / P.tau) * (0.5 + rnd());
      const crit = rnd() < cb[t] + (a.crit || 0);
      if (crit) dm *= 2 + (a.weak || 0); if (crit && a.weak) mark("weak", r, t);
      if (a.bers) { const f = 1 + a.bers * (1 - Math.max(0, hp[t]) / H[t]); dm *= f; if (f >= 1.5) mark("bers", r, t); }
      if (a.rage) { const f = 1 + a.rage * (r - 1); dm *= f; if (f >= 1.3) mark("rage", r, t); }   // 3.192 Brolys Kampfrausch: jeder Zug härter
      if (d.haut) dm *= 1 - d.haut;
      let ko1 = false; if ((a.ko || a.koS) && (!a.koStr || i === 0) && rnd() < Math.min(0.75, (a.ko || 0) + (i === 0 ? a.koS || 0 : 0))) { dm = 1e9; ko1 = true; mark("ko", r, t); }
      hp[o] -= dm; if (log) log.push({ k: "hit", t, i, p: Math.min(1, dm / H[o]), crit, tac, r, sk: ko1 ? "ko" : undefined });
      if (a.zerm) { zer[t] += a.zerm; if (++hits[t] === 3) mark("zerm", r, t); }
      if (hp[o] <= 0 && d.last && !lastU[o] && rnd() < d.last) { hp[o] = H[o] * (d.lastHp || 0.1); lastU[o] = true; mark("last", r, o); }
      if (hp[o] <= 0) { if (log) log.push({ k: "ko", t, r }); return t === 0; }
      if (a.extra && rnd() < a.extra) { mark("extra", r, t); nx[t] = now; }   // Blitzstart: nachsetzen
      if (d.counter && rnd() < d.counter) { mark("counter", r, o); nx[o] = Math.min(nx[o], now); }   // Sechster Sinn: Konter
    } else if (log) log.push({ k: "miss", t, i, r });   // 3.146: Fehlschläge für den Kampfbericht (wer wirklich zuerst angegriffen hat)
  }
  const w = hp[0] / H[0] > hp[1] / H[1]; if (log) log.push({ k: "time", t: w ? 0 : 1 }); return w;
}
function duelFight1(A, B, rnd, log, sk) {
  if (sk) return duelFightSk(A, B, rnd, log, sk);
  const P = DUEL_P, S = [A, B], K = [duelF(A), duelF(B)], H = [P.hb + P.hv * A[2], P.hb + P.hv * B[2]], hp = H.slice(), pl = [duelPlan(A), duelPlan(B)];
  let t = rnd() < 1 / (1 + Math.exp(-(A[1] - B[1]) / P.ini)) ? 0 : 1;
  if (log) log.push({ k: "start", t });
  for (let r = 1; r <= 30; r++) {
    const x = S[t], y = S[1 - t], def = i => K[1 - t] + P.be * (y[DUEL_CTR[i]] - K[1 - t]), att = i => K[t] + P.be * (x[i] - K[t]);
    let i, tac = false;
    if (rnd() < x[3] / P.tac) { tac = true; i = [0, 1, 2, 3, 4].reduce((b, k) => att(k) - def(k) > att(b) - def(b) ? k : b, 0); }
    else { let u = rnd(); i = 0; while (i < 4 && (u -= pl[t][i]) > 0) i++; }
    const e = att(i) - def(i);
    if (rnd() < 1 / (1 + Math.exp(-e / P.sc))) {
      let d = (6 + x[i] / 10) * Math.exp(e / P.tau) * (0.5 + rnd()); const crit = rnd() < x[4] / P.crit; if (crit) d *= 2;
      hp[1 - t] -= d; if (log) log.push({ k: "hit", t, i, p: d / H[1 - t], crit, tac, r });
    }
    if (hp[1 - t] <= 0) { if (log) log.push({ k: "ko", t, r }); return t === 0; }
    t = 1 - t;
  }
  const w = hp[0] / H[0] > hp[1] / H[1]; if (log) log.push({ k: "time", t: w ? 0 : 1 }); return w;
}
/* 3.40: Fähigkeiten und Kampfwirkung von Rüstung/Stiefel zusammenführen (null, wenn keins von beiden) */
const fightSk = (a, g) => { if (!a && !g) return null; const o = Object.assign({}, a || {}); for (const k in g || {}) o[k] = k === "lastHp" ? Math.max(o[k] || 0, g[k]) : (o[k] || 0) + g[k]; return o; };   // 3.183: Ausrüstung/Relikte addieren sich zu den Fähigkeiten
function duelChance(A, B, seed, n = DUEL_P.n, sk, dv, skB) { const rnd = duelRng(seed), v = dv || duelVer(); let w = 0; for (let k = 0; k < n; k++) if (duelFight(A, B, rnd, null, sk, v, skB)) w++; return w / n; }
function duelVec(d, key) { const hi = duelVer() === 2 ? 200 : 100; return DUEL_ORDER.map(ab => { const x = d.rows.find(y => y.ab === ab); return x ? clamp(x[key], 1, hi) : 1; }); }
/* 3.55 (Duell 2.0): Rivalen-Attribute über 100 (keine Grenze mehr, die Spitzen-Profile abschneidet – z. B. Urahara INT 114, Aizen 107).
   Ab Level 75 wird das Profil zusätzlich so verschoben, dass die Kampfstärke im neuen Kampf dem Level entspricht (RIVAL_FIT2, voll ab Level 85);
   sonst wären Spitzen-Profile wie Yujiro oder Urahara deutlich schwächer als ihr Level. */
function rivalFitVec(id, prof, L) { if (duelVer() !== 2) return duelFit(prof, L); const w = clamp((L - 75) / 10, 0, 1); return duelFit(prof, L + w * (RIVAL_FIT2[id] || 0), 200); }
/* 3.140 (Pauls Wunsch): Eine Siegchance überall – das Liga-Duell rechnet wie das Turnier: Kampfwert mit deiner Turnierform von heute,
   ⅔ Rundenkampf + ⅓ Rivalen-Formel, Ausrüstung und Fähigkeiten voll. Gegner mit seinem Level von heute (im Turnier: Level bei der Auslosung). */
const duelSeed = (r, now = Date.now()) => Math.floor(hashStr(r[0] + ":" + toDateInput(now)) * 4294967296);
/* 3.152 (Pauls Hinweis: gleiches Level, aber eindeutige Duelle): Fähigkeiten beider Seiten zählen zu SK_W (vorher deine voll, die des Gegners zu ⅔
   im Rundenkampf). Zusammen mit der halben Form-Wirkung (TOUR_GF 0,4) hat ein gleich starker Erzrivale wieder etwa 20–45 %.
   Teile: ohne alles (pR0) · mit Ausrüstung (pG0) · + Fähigkeiten des Gegners (pGB) · + deine (pAll). */
const SK_W = 0.6;
function duelParts(A, B, seed, n, skO, gs, skB) {
  const pR0 = duelChance(A, B, seed, n), pG0 = gs ? duelChance(A, B, seed, n, gs) : pR0, pGB = skB ? duelChance(A, B, seed, n, gs || undefined, undefined, skB) : pG0;
  const pAll = skO ? duelChance(A, B, seed, n, fightSk(skO, gs), undefined, skB) : pGB;
  return { pR0, gD: pG0 - pR0, bD: SK_W * (pGB - pG0), skD: SK_W * (pAll - pGB) };
}
function duelOdds(Av, B, To, seed, o, n = DUEL_P.n) {   // o: {W Form, skO Fähigkeiten, gs Rüstung/Waffe, skB Fähigkeiten des Gegners}
  const tour = typeof tourTp === "function" && typeof tourShift === "function", KW = duelF(Av), Tp = tour ? tourTp(KW, tourWb(o.W, o.gap || 0), o.dT || 0) : KW, A = tour ? tourShift(Av, Tp) : Av;   // 3.205: Tränke (gap, dT) fürs Wochenduell
  return Object.assign(duelOddsT(A, Tp, B, To, seed, o, n), { A, KW, Tp });
}
function duelOddsT(A, Tp, B, To, seed, o, n) {   // A: Kampfprofil mit Form, Tp: Kampfwert dazu
  const tour = typeof tourPhi === "function", q = duelParts(A, B, seed, n, o.skO, o.gs, o.skB), mix = tour ? TOUR.mix : 0, pF = tour ? tourPhi((Tp - To) / TOUR.npcSd) : q.pR0;
  const base = (1 - mix) * q.pR0 + mix * pF + q.gD + q.bD;
  return { p: clamp(base + q.skD, 0, 1), p0: clamp(base, 0, 1) };
}
/* ---------- Duelllevel (3.166, Pauls Hinweis: gleicher Kampfwert 97,6, aber 78 % Siegchance) ----------
   Der Kampfwert kennt nur Attribute, Form und Attribut-Ausrüstung. Fähigkeiten, Waffe, Rüstung und das Zusammenspiel der Werte fehlten in der Anzeige.
   Duelllevel = das Level, auf dem ein Feld aus 25 echten Rivalen (mit ihren Fähigkeiten auf diesem Level) genau 50 : 50 gegen diesen Kämpfer steht.
   Gerechnet mit derselben Siegchance wie im Duell (duelOddsT) und für beide Seiten gleich; über alle Rivalen liegt es im Schnitt auf ihrem Level.
   Die Siegchancen selbst ändern sich dadurch nicht. s: wie viele Duelllevel Abstand einer Streuung entsprechen (für die Erwartung im Duell-Blatt). */
const DL_N = 60, dlMem = new Map();
const rvProf = id => RIVAL_PROF_ALT[id] || RIVAL_PROFILE[id];
const dlRefs = () => Object.keys(RIVAL_PROFILE).filter((_, i) => i % 4 === 0).map(id => RIVAL_PROF_ALT[id + "_alt"] ? id + "_alt" : id);   // 3.187: die Messlatte bleibt dieselbe
const phiInv = p => { p = clamp(p, 0.002, 0.998); let a = -4, b = 4; for (let i = 0; i < 34; i++) { const m = (a + b) / 2; if (tourPhi(m) < p) a = m; else b = m; } return (a + b) / 2; };
const dlKey = (A, Tp, skO, gs) => JSON.stringify([duelVer(), A.map(x => Math.round(x * 10)), Math.round(Tp * 10), skO || 0, gs || 0]);
function duelRate(A, Tp, skO, gs) {
  const key = dlKey(A, Tp, skO, gs), hit = dlMem.get(key); if (hit) return hit;
  A = A.map(x => Math.round(x * 10) / 10); Tp = Math.round(Tp * 10) / 10; const refs = dlRefs();
  const z = X => { let s = 0; refs.forEach((id, j) => { const B = rivalFitVec(id, rvProf(id), X); s += duelOddsT(A, Tp, B, X, 7919 * (j + 1), { skO, gs, skB: typeof rivalSk === "function" ? rivalSk(B, X, id) : null }, DL_N).p; }); return phiInv(s / refs.length); };
  let x0 = clamp(Tp, 3, 190), z0 = z(x0), sl = -0.14, x1 = clamp(x0 + z0 * 7, 3, 190);
  for (let i = 0; i < 4 && Math.abs(x1 - x0) > 0.08; i++) { const z1 = z(x1), q = (z1 - z0) / (x1 - x0); if (q < -0.05 && q > -0.4) sl = q; x0 = x1; z0 = z1; x1 = clamp(x1 - z1 / sl, 3, 190); }
  const v = { L: Math.round(x1 * 10) / 10, s: clamp(-1 / sl, 4, 12) }; dlMem.set(key, v); while (dlMem.size > 700) dlMem.delete(dlMem.keys().next().value); return v;
}
const dlSign = d => `${d < 0 ? "−" : "+"}${fmt1(Math.abs(d))}`;
/* ---------- Kopf jedes Duells (3.180, Pauls Wunsch „optisch ansprechender“): Liga, Simulation und Turnier gleich ----------
   Oben die beiden Kämpfer mit Siegchance oder Ergebnis, darunter der Chance-Balken (Marke = 50 %), dann eine gespiegelte Tafel:
   Duelllevel groß, darunter woraus es sich zusammensetzt (Kampfwert + Form + … = Duelllevel, die angezeigten Zahlen gehen genau auf).
   o: {me, rv: {pic, name, tr: Rang, sub}, big, col, word: Text statt Zahl, cap, p, note, dl: [ich, Gegner], dlName, rows: [[Name, links, rechts] …]} */
function vsHtml(o) {
  const side = x => `<div class="vsf" style="--tc:${x.tr[1]}"><span class="ravatar">${x.pic}</span><b class="vsn">${x.name}</b><span class="vsr">${x.tr[0]}</span>${x.sub ? `<span class="small muted vss">${x.sub}</span>` : ""}</div>`;
  const pc = clamp(o.p * 100, 1.5, 100), col = o.p >= 0.5 ? "var(--ok)" : o.p >= 0.2 ? "var(--gold2, #E3AE4A)" : "var(--warn)", rows = (o.rows || []).filter(Boolean), [a, b] = o.dl;
  const v = (x, r) => `<span class="num${r}">${x == null || x === "" ? `<span class="muted">–</span>` : x}</span>`;
  return `<div class="vs">${side(o.me)}<div class="vsc"><span class="num${o.word ? " word" : ""}" style="color:${o.col || "var(--ink)"}">${o.big}</span><span class="small muted">${o.cap}</span></div>${side(o.rv)}</div>
    <div class="vsbar" role="img" aria-label="Siegchance ${Math.round(o.p * 100)} Prozent"><i style="width:${pc.toFixed(1)}%;background:${col}"></i></div>${o.note ? `<div class="small muted vsnote">${o.note}</div>` : ""}
    <div class="sheetcard vst"><span class="num vsl${a >= b ? " hi" : ""}">${fmt1(a)}</span><span class="vsk"><b>${o.dlName || "Duelllevel"}</b></span><span class="num vsl${b > a ? " hi" : ""}">${fmt1(b)}</span>${rows.length ? `<i class="vsline"></i>` : ""}${rows.map(([n, x, y]) => `${v(x, "")}<span class="vsk">${n}</span>${v(y, "")}`).join("")}</div>`;
}
const vsD = d => Math.abs(d) < 0.05 ? "±0" : dlSign(d), vsR = x => Math.round(x * 10) / 10;
/* Fähigkeiten des Gegners als kleine Marken (alle haben denselben Rang) */
function vsSkills(v, L, id, name, was) { const l = typeof rivalSkList === "function" ? rivalSkList(v, L, id) : []; if (!l.length) return "";
  return `<div class="vssk"><span class="small muted">${esc(name)} ${was ? "kämpfte" : "kämpft"} mit Fähigkeiten auf <b>Rang\u00a0${l[0][1]}</b></span><div>${l.map(([d, , f]) => `<span class="skch"><span aria-hidden="true">${d.ic}</span> ${esc(d.name)} <span class="muted num">${fmt(f * 100)} %</span></span>`).join("")}</div></div>`; }
/* Passt die Siegchance nicht zum Abstand der Duelllevel, liegt es am Zusammenspiel der Kampfstile */
function dlStyleTxt(p, me, rv, rn) { const e = tourPhi((me.L - rv.L) / me.s), d = Math.round((p - e) * 100); return Math.abs(d) < 8 ? "" : `${d > 0 ? `Der Kampfstil von ${rn} liegt dir` : `Der Kampfstil von ${rn} liegt dir nicht`}: Nach Duelllevel wären es etwa ${fmt(e * 100)} %.`; }
function duelSim(r, d, now = Date.now(), sc = null, wd = null) {
  const A0 = duelVec(d, "me"), B = duelVec(d, "rv"), seed = duelSeed(r, now), skO = sc ? sc.skO : typeof skParams === "function" ? (wd ? skParams(wd.t, true) : skParams(now)) : null, gs = sc ? sc.gs : typeof gearSk === "function" ? gearSk() : null, sk = fightSk(skO, gs), skB = typeof rivalSk === "function" ? rivalSk(B, d.L, r[0]) : null;
  const W = wd ? wd.W : sc ? sc.W : duelW(now), o = { W, skO, gs, skB, gap: wd ? wd.gap : 0, dT: wd ? wd.dT : 0 }, calc = Av => duelOdds(Av, B, d.L, seed, o);
  const c = calc(A0), p = c.p, p0 = skO ? c.p0 : p, A = c.A;
  // bester Hebel: welches eigene Attribut +5 bringt am meisten (gleicher Zufall → fairer Vergleich)
  let lever = null;
  DUEL_ORDER.forEach((ab, i) => { if (!d.rows.some(y => y.ab === ab) || A0[i] >= 100) return; const a2 = A0.slice(); a2[i] = Math.min(100, a2[i] + 5); const q = calc(a2).p; if (!lever || q > lever.q) lever = { ab, i, q }; });
  if (lever && lever.q - p < 0.005) lever = null;
  // Kampfbericht: ein Kampf mit dem wahrscheinlicheren Ausgang
  const want = p >= 0.5, rnd = duelRng(seed ^ 0x5bd1e995); let log = [];
  for (let k = 0; k < 40; k++) { const l = []; if (duelFight(A, B, rnd, l, sk, undefined, skB) === want) { log = l; break; } if (!k) log = l; }
  return { p, p0, sk, skO, gs, skB, A, B, K: c.Tp, KW: c.KW, W, lever, log };
}
const duelW = (now = Date.now()) => { try { if (S.tour && typeof tourWAt === "function") return tourWAt(now).W; } catch (e) {} return 0.5; };   // Form im Liga-Duell
const DUEL_HOW = ["mit voller Wucht", "mit Tempo", "mit Dauerdruck", "mit einem taktischen Zug", "aus dem Instinkt"];
function duelReport(log, rows, rname) {
  const R = esc(rname);
  const line = e => { const pct = Math.round(Math.min(1, e.p) * 100);
    if (e.t === 0) { const w = `mit ${DUEL_ROLE[e.i]} (${DUEL_ORDER[e.i]})`;
      return `Zug ${e.r}: ${e.crit ? `Du landest einen Volltreffer ${w}` : e.tac ? `Du findest eine Lücke und triffst ${w}` : `Du triffst ${w}`} – ${R} verliert ${pct} % der Lebenspunkte.`; }
    const w = DUEL_HOW[e.i];
    return `Zug ${e.r}: ${e.crit ? `${R} landet einen Volltreffer ${w}` : e.tac ? `${R} findet deine Lücke und trifft ${w}` : `${R} trifft ${w}`} – du verlierst ${pct} % deiner Lebenspunkte.`; };
  const out = [], st = log.find(e => e.k === "start"), end = log[log.length - 1], winner = end ? end.t : 0;
  if (st) out.push([0, st.t === 0 ? "Du bist schneller und greifst zuerst an." : `${R} ist schneller und greift zuerst an.`]);
  const best = t => log.filter(e => e.k === "hit" && e.t === t).sort((a, b) => b.p - a.p)[0];
  const pos = e => e.r + (log.indexOf(e) + 1) / 1e5;   // 3.94: innerhalb eines Zugs in der echten Reihenfolge
  for (const t of [1 - winner, winner]) { const e = best(t); if (e) out.push([pos(e), line(e)]); }
  /* 3.146 (Pauls Hinweis): Der erste Angriff steht immer im Bericht – auch wenn er danebengeht oder nicht der stärkste Treffer war.
     Sonst wirkte es so, als hätte der Langsamere zuerst angegriffen. „Zug“ ist ein Zeitabschnitt, in dem beide handeln können. */
  const fa = log.find(e => e.k === "hit" || e.k === "miss");
  if (fa && !(fa.k === "hit" && [best(0), best(1)].includes(fa))) out.push([pos(fa), fa.k === "hit" ? line(fa) : fa.t === 0 ? `Zug ${fa.r}: Du greifst mit ${DUEL_ROLE[fa.i]} an, aber ${R} weicht aus.` : `Zug ${fa.r}: ${R} greift ${DUEL_HOW[fa.i]} an, du weichst aus.`]);
  const SKL = { ko: "💥 Vernichtungsschlag – ein Treffer, sofort K.o.", decoy: `🎩 Vorbereitet – der Treffer von ${R} geht ins Leere.`, last: "🛡 Unverwüstlich – du gehst zu Boden und stehst wieder auf.", extra: "⚡ Blitzstart – du setzt sofort nach.", counter: "👁 Sechster Sinn – du spürst den Angriff und konterst sofort.", ana: `🧠 Analyse – du hast ${R} durchschaut.`, dfb: `🧠 Analyse – du fängst den Angriff von ${R} dort ab, wo du am stärksten bist.`, bers: "🔥 Berserker – angeschlagen schlägst du umso härter zu.", zerm: `🌀 Zermürben – die Abwehr von ${R} bröckelt.`, weak: "🎯 Schwachstelle – dein Volltreffer sitzt genau." };
  const SKO = { ko: "vern", bers: "bers", extra: "blitz", zerm: "zerm", decoy: "vorb", dfb: "ana", last: "unv", counter: "sinn", weak: "schw" };   // 3.55: Fähigkeiten des Gegners
  /* 3.94 (Pauls Hinweis): Fähigkeiten, die einen Treffer verstärken oder auslösen (Schwachstelle, Berserker, Vernichtungsschlag, Analyse,
     Vorbereitet), stehen VOR dem Treffer ihres Zugs; Folgen eines Treffers (Zermürben, Unverwüstlich, Blitzstart, Konter) danach. */
  const SK_PRE = { weak: 1, bers: 1, ko: 1, dfb: 1, ana: 1, rage: 1 }, skAt = e => { const i = log.indexOf(e);
    if (SK_PRE[e.s]) { const j = log.findIndex((h, k) => k > i && h.k === "hit" && h.t === e.t && h.r === e.r); if (j >= 0) return e.r + (j + 0.5) / 1e5; }   // direkt vor dem eigenen Treffer
    return e.r + (i + 1) / 1e5; };
  for (const e of log) if (e.k === "sk" && e.o && e.s === "rage") out.push([skAt(e), `Zug ${e.r}: ${R} gerät in 🔥 Kampfrausch – jeder Schlag trifft härter.`]);   // 3.192
  for (const e of log) if (e.k === "sk" && e.o && SKO[e.s]) { const d = skDef(SKO[e.s]); out.push([skAt(e), `Zug ${e.r}: ${R} setzt ${d.ic} ${esc(d.name)} ein.`]); }
  for (const e of log) if (e.k === "sk" && !e.o && SKL[e.s]) out.push([skAt(e), `Zug ${e.r}: ${SKL[e.s]}`]);   // Fähigkeiten (3.23)
  if (end && end.k === "ko") out.push([end.r + 0.9, `Zug ${end.r}: K.o. – ${winner === 0 ? "du gewinnst" : R + " gewinnt"}.`]);
  else if (end) out.push([99, `Nach 30 Zügen ${winner === 0 ? "stehst du besser da und gewinnst" : "steht " + R + " besser da und gewinnt"} nach Punkten.`]);
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
/* Tempo je Woche: dein Duelllevel (Tagesstände seit 3.177, mindestens 7, höchstens 28 Tage) gegen das des Rivalen im selben Zeitraum */
function duelTrend(r, now = Date.now()) {
  const H = (S.rivals && S.rivals.arch && S.rivals.arch.h) || {}; let d = 0; for (let k = 28; k >= 7; k--) if (((H[dayKey(now - k * DAY)] || [])[3]) != null) { d = k; break; }
  return { my: d ? (archRef(now) - H[dayKey(now - d * DAY)][3]) / d * 7 : null, rv: (rivalLv(r, now) - rivalLv(r, now - 28 * DAY)) / 4 };
}
function openDuel(id, sc = null, wd = null) {   // sc: Simulation (3.151); 3.200: Rang-Grenzen der simulierten Klasse; wd: Wochenduell (3.205)
  if (sc && RANG_SIM == null && typeof simTcT === "function") { RANG_SIM = simTcT(sc.tc); try { return openDuel(id, sc); } finally { RANG_SIM = null; } }
  const r = RIVALS.find(x => x[0] === id); if (!r) return;
  const now = Date.now(), m = model(), L = sc ? sc.L : m.level, d = duelStats(r, now, sc, wd), tr = tierOf(sc ? simRvRate(sc, r) : d.L), img = rivalImg(r), w = rivalEditLoad()[id] || {};
  const gap = d.L - (sc ? L : archRef(now)), t = duelTrend(r, now), sim = duelSim(r, d, now, sc, wd), rn = rivalName(r);
  if (wd && wd.p != null) { const dl = wd.p - sim.p; sim.p = clamp(sim.p + dl, 0, 1); sim.p0 = clamp(sim.p0 + dl, 0, 1); if (sim.lever) sim.lever.q = clamp(sim.lever.q + dl, 0, 1); }   // gleiche Zahl wie auf der Karte
  const pc = Math.round(sim.p * 100);
  const pTxt = pc < 1 && sim.p > 0 ? "<1" : pc > 99 && sim.p < 1 ? ">99" : String(pc), pCol = sim.p >= 0.5 ? "var(--ok)" : "var(--ink)";
  let fc = "";
  if (wd) fc = wd.fc || "";
  else if (sc) fc = simDuelTxt(r, sc, sim, d);
  else if (gap > 0) { const rel = t.my == null ? null : t.my - t.rv;
    fc = rel != null && rel > 0.005 ? `Bei deinem Tempo der letzten Wochen (${t.my >= 0 ? "+" : "−"}${fmt1(Math.abs(t.my))} Duelllevel pro Woche) holst du ${esc(rn)} in der Rangliste in etwa <b class="num">${fmt(Math.ceil(gap / rel))} ${Math.ceil(gap / rel) === 1 ? "Woche" : "Wochen"}</b> ein.`
      : t.my == null ? `In der Rangliste fehlen dir <b class="num">${fmt1(gap)} Duelllevel</b>.` : `Bei deinem Tempo der letzten Wochen holst du ${esc(rn)} in der Rangliste nicht ein. Dir fehlen <b class="num">${fmt1(gap)} Duelllevel</b>.`; }
  else fc = `In der Rangliste liegst du <b class="num">${fmt1(-gap)} Duelllevel</b> vorn${t.my != null && t.rv > t.my + 0.005 ? `, aber ${esc(rn)} ist gerade schneller (${fmt1(t.rv)} gegen ${fmt1(Math.max(0, t.my))} pro Woche)` : ""}.`;
  const lv = sim.lever, dMe = duelRate(sim.A, sim.K, sim.skO, sim.gs), dRv = duelRate(sim.B, d.L, sim.skB, null), stTxt = dlStyleTxt(sim.p, dMe, dRv, esc(rn));   // 3.166
  const lvTxt = lv ? `Bester Hebel: <b style="color:var(--ink)">${esc(lv.ab)} +5</b> → Siegchance <b class="num" style="color:var(--ink)">${Math.round(lv.q * 100)} %</b> (${DUEL_ROLE[lv.i]}).` : sim.p < 0.995 ? "Kein einzelnes Attribut +5 bringt hier spürbar mehr – hier zählt dein Gesamtlevel." : "";
  const rep = duelReport(sim.log, d.rows, rn), tcT = (sc && sc.tcT) || 0, skPc = sim.sk ? Math.round((sim.p - sim.p0) * 100) : 0;
  const bars = x => { const mc = x.me >= x.rv ? "var(--ok)" : "var(--muted)", rc = x.rv > x.me ? tr[1] : "var(--muted)", role = DUEL_ROLE[DUEL_ORDER.indexOf(x.ab)];
    return `<div class="duelrow"><span class="duelname"><b style="color:var(--ink)">${esc(x.ab)}</b><span>${role}</span></span><span class="num" style="color:${x.me >= x.rv ? "var(--ok)" : "inherit"}">${Math.floor(x.me)}</span>
      <span class="duelbars"><i class="l"><b style="width:${Math.min(100, x.me).toFixed(1)}%;background:${mc}"></b></i><i><b style="width:${Math.min(100, x.rv).toFixed(1)}%;background:${rc}"></b></i></span><span class="num r" style="color:${x.rv > x.me ? tr[1] : "inherit"}">${Math.floor(x.rv)}</span></div>`; };
  openSheet(`${sheetHead(wd ? "Wochenduell" : sc ? "Duell simuliert" : "Duell", `${wd ? esc(wd.when) + " · " : sc ? simDateTxt(sc.t) + " · " : ""}${tr[0]}${w.w || r[9] ? " · " + (w.w || r[9]) : ""}`)}
    <div class="duel">
      ${vsHtml({ me: { pic: avatarHtml(), name: "Du", tr: tierOf(dMe.L), sub: `Level ${fmt1(L)}` }, rv: { pic: img ? `<img src="${img}" alt="">` : rivalSvg(id, tr[1]), name: esc(rn), tr, sub: esc(sc ? simNick(r, d.L) : rivalNick(r)) },
        big: `${pTxt}<small>%</small>`, col: pCol, cap: "Siegchance", p: sim.p, note: skPc ? `Deine Fähigkeiten bringen <b style="color:var(--${skPc > 0 ? "ok" : "warn"})">${skPc > 0 ? "+" : "−"}${Math.abs(skPc)}</b> Prozentpunkte` : "",
        dl: [dMe.L, dRv.L], rows: [["Kampfwert", fmt1(vsR(sim.KW)), fmt1(vsR(d.L) - vsR(tcT))], ["Form", `${vsD(vsR(sim.K) - ((wd && wd.ueb) || 0) - vsR(sim.KW))} <span class="small muted">${fmt(sim.W * 100)} %</span>`, ""], wd && wd.ueb ? ["★ Überwindung", vsD(wd.ueb), ""] : null, Math.abs(tcT) >= 0.05 ? ["Klasse", "", vsD(tcT)] : null, ["Fähigkeiten & Stil", vsD(dMe.L - vsR(sim.K)), vsD(dRv.L - vsR(d.L))]] })}
      ${sim.skB ? vsSkills(sim.B, d.L, r[0], rn) : ""}
      ${typeof rivalFxNote === "function" && rivalFxNote(id) ? `<div class="sheetcard small" style="gap:4px">${rivalFxNote(id)}</div>` : ""}
      ${rep.length ? `<div class="sheetcard duelrep" style="gap:6px"><b class="small" style="color:var(--ink)">Kampfbericht</b>${rep.map(x => `<span class="small">${x}</span>`).join("")}</div>` : ""}
      <div class="sheetcard" style="gap:12px">${d.rows.map(bars).join("")}</div>
      ${wd && wd.extra ? wd.extra : ""}
      ${!sc && typeof hofCardHtml === "function" ? hofCardHtml(id) : ""}
      <div class="sheetcard duelfc" style="gap:6px">${stTxt ? `<span class="small">${stTxt}</span>` : ""}${lvTxt ? `<span class="small">${lvTxt}</span>` : ""}<span class="small muted">${fc}</span></div>
      <details class="erk duelhow"><summary class="small muted">So wird gerechnet</summary>
        <p class="small muted">Ihr kämpft Zug um Zug, 1.000-mal – daraus kommt die Siegchance (am selben Tag gleich). Beide kämpfen mit ihren Stärken: das beste Attribut kommt in 35 % der Aktionen zum Einsatz, dann 25, 18, 12 und 10 %. Nach derselben Gewichtung entsteht der Kampfwert.</p>
        <p class="small muted"><b>Duelllevel</b> = Kampfwert + Form + alles, was der Kampfwert nicht zeigt: Fähigkeiten, Waffe, Rüstung und wie gut die Werte zusammenspielen. Gemessen wird für euch beide gleich: Auf welchem Level steht es gegen 25 echte Rivalen mit ihren Fähigkeiten 50 : 50? Gleiches Duelllevel heißt also im Schnitt 50 : 50. Je nach Kampfstil des Gegners sind es ein paar Punkte mehr oder weniger.</p>
        <p class="small muted">${duelVer() === 2 ? `Duell 2.0 – jedes Attribut wirkt über seine Rolle: STR = Wucht (mehr Schaden) · AGI = Tempo (öfter und meist zuerst handeln) · VIT = Härte (mehr Lebenspunkte) · INT = Taktik (Lücken finden, besser treffen) · PER = Instinkt (Volltreffer, ausweichen). Jeder Angriff trifft auf den passenden Gegenwert. Nach 30 Zügen entscheiden die verbliebenen Lebenspunkte.` : `Klassisches Duell (Backup): STR = Wucht (gegen Härte) · AGI = Tempo (erster Schlag, gegen Tempo) · VIT = Härte (Lebenspunkte, Druck gegen Wucht) · INT = Taktik (sucht die größte Lücke, gegen Instinkt) · PER = Instinkt (Volltreffer, gegen Taktik).`} Waffe: fester Schaden auf jeden Treffer · Rüstung: feste Lebenspunkte.</p>
        <p class="small muted">Die Skala endet bei 100 – niemand ist „doppelt so gut“. Entscheidend ist der Abstand: etwa 15 Level trennen den Durchschnitt von den besten 12 %. Ein Treffer gelingt eher und trifft härter, je weiter Angriff über der Abwehr liegt (Kampfwert plus 40 % der Stärke oder Schwäche im eingesetzten Wert). Faustregel: 5 Duelllevel dahinter ≈ 25 %, 10 ≈ 8 %, 20 ≈ 1 %, ab 30 praktisch chancenlos. Die Rangliste zählt nach deinem Duelllevel mit Durchschnittsform.</p></details>
      <div class="btnrow">${sc || wd ? `<button class="btn" data-act="close" style="flex:1">Schließen</button>` : `<button class="btn" data-act="simrival" data-id="${esc(id)}" style="flex:1">In der Simulation</button><button class="btn" data-act="rivaledit" data-id="${esc(id)}" style="flex:1">Name und Bild ändern</button>`}</div>
    </div>`, { kind: "duel", id });
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='duel']"); if (!b || !S) return; openDuel(b.dataset.id); });
