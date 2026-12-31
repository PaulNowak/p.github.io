/* ========== Sperre am Ausgang der Vorschau (3.230, Pauls Wunsch, 30.12.2026) ==========
   Paul: „dass jemand aus dem Vorschau-Modus nur durch ein Passwort oder Ähnliches wieder in mein echtes Profil kommen kann“. Gewählt: Face ID, PIN als Ersatz.
   - Eingerichtet wird nur im eigenen Profil (nie in der Vorschau, sonst könnte ein Gast Paul aussperren). Danach gilt sie bei jeder Vorschau, auch nach Neustart.
   - PIN: 4 Ziffern, gespeichert nur als PBKDF2-Prüfwert. Ab dem 5. Fehlversuch Wartezeit 1, 5, 15, dann je 60 Minuten; sie überlebt das Neuladen.
   - Face ID: Passkey auf dem Gerät (WebAuthn), ohne Server. Geht immer, auch während einer Wartezeit.
   - PIN vergessen: nach 24 Stunden ohne PIN zurück. Die Zeit kommt von GitHub (Date-Kopfzeile), damit Verstellen der iPhone-Uhr nichts bringt.
   - Grenze: Bildschirmsperre, keine Verschlüsselung. Der Schlüssel liegt nicht im Backup und wird bei „Alles löschen“ mit entfernt.
   KEY_PVLOCK wird direkt gelesen und geschrieben, weil store in der Vorschau nur PV_MEM kennt. */
const KEY_PVLOCK = "grind.pvlock.v1";
const PVL = { len: 4, it: 200000, free: 5, waits: [60e3, 300e3, 900e3, 3600e3], reset: DAY, face: false, buf: "", first: "", busy: false, facing: 0, waiting: false, tick: 0 }   /* facing: Beginn der laufenden Face-ID-Abfrage (gegen Doppeltippen) */;
function pvlGet() { try { const L = JSON.parse(localStorage.getItem(KEY_PVLOCK) || "null"); return L && L.hash ? L : null; } catch (e) { return null; } }
function pvlPut(L) { try { if (L) localStorage.setItem(KEY_PVLOCK, JSON.stringify(L)); else localStorage.removeItem(KEY_PVLOCK); return true; } catch (e) { return false; } }
const pvlCan = () => !!(window.crypto && crypto.subtle);
const pvlB64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), pvlBin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pvlRnd = n => crypto.getRandomValues(new Uint8Array(n));
async function pvlHash(pin, salt, it) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]); return pvlB64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: pvlBin(salt), iterations: it }, k, 256)); }
const pvlHow = L => L && L.cred ? "Face ID oder PIN" : "PIN";
/* Verbleibende Wartezeit; nie länger als die höchste Stufe, falls die Uhr zwischendurch falsch ging */
const pvlWait = L => L && L.until ? clamp(L.until - Date.now(), 0, PVL.waits[PVL.waits.length - 1]) : 0;

/* ---------- Face ID (Passkey) ---------- */
if (window.PublicKeyCredential && navigator.credentials && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(x => { PVL.face = !!x; }, () => {});
async function pvlFaceNew() {   // feste user.id: ein erneutes Einrichten ersetzt den alten Passkey, statt einen zweiten anzulegen
  const c = await navigator.credentials.create({ publicKey: { challenge: pvlRnd(32), rp: { name: "Grind" }, user: { id: new TextEncoder().encode("grind-vorschau"), name: "Grind Vorschau", displayName: "Grind Vorschau" },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], timeout: 60000, attestation: "none", authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" } } });
  return pvlB64(c.rawId);
}
async function pvlFaceAsk(L) {   // geprüft wird lokal: richtiger Passkey, diese Anfrage, Person wirklich erkannt (UV-Bit)
  const ch = pvlRnd(32), c = await navigator.credentials.get({ publicKey: { challenge: ch, timeout: 60000, userVerification: "required", allowCredentials: [{ type: "public-key", id: pvlBin(L.cred), transports: ["internal"] }] } });
  const d = JSON.parse(new TextDecoder().decode(c.response.clientDataJSON)), a = new Uint8Array(c.response.authenticatorData), b = pvlB64(ch).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return pvlB64(c.rawId) === L.cred && d.type === "webauthn.get" && d.challenge === b && (a[32] & 4) === 4;
}
async function pvlFaceTry() {
  const L = pvlGet(); if (!L || !L.cred || Date.now() - PVL.facing < 2000) return; PVL.facing = Date.now(); let ok = false;
  try { ok = await pvlFaceAsk(L); } catch (e) { ok = false; }
  PVL.facing = 0; if (ok) pvlOpen(); else if (!pvlWait(pvlGet())) pvlMsg("Face ID hat nicht geklappt. Gib deine PIN ein oder versuch es noch einmal.");
}

/* ---------- Ziffernfeld ---------- */
function pvlSheet(mode, title, eyebrow, lead, foot) {
  $("#toast")?.remove(); PVL.buf = ""; const L = pvlGet(), face = mode === "auf" && L && L.cred, key = (k, t, l) => `<button type="button" class="pvlk${l ? " alt" : ""}" data-act="pvlkey" data-k="${k}"${l ? ` aria-label="${l}"` : ""}>${t}</button>`;
  openSheet(`${sheetHead(title, eyebrow)}<div class="pvl"><p class="small muted" id="pvl-lead">${lead}</p><div class="pvldots" id="pvl-dots" role="img" aria-label="0 von ${PVL.len} Ziffern">${"<i></i>".repeat(PVL.len)}</div><p class="small" id="pvl-msg" role="status" aria-live="polite"></p>
    <div class="pvlpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => key(n, n)).join("")}${face ? `<button type="button" class="pvlk alt" data-act="pvlgo" aria-label="Mit Face ID öffnen"><span style="font-size:13px;font-weight:700;line-height:1.15">Face<br>ID</span></button>` : "<span></span>"}${key(0, 0)}${key("back", "⌫", "Letzte Ziffer löschen")}</div>${foot || ""}</div>`, { kind: "pvlock", mode });
}
function pvlMsg(t, bad) { const e = $("#pvl-msg"); if (e) { e.textContent = t; e.style.color = bad ? "var(--warn)" : ""; } }
function pvlDots() { const d = $("#pvl-dots"); if (!d) return; [...d.children].forEach((x, i) => x.classList.toggle("on", i < PVL.buf.length)); d.setAttribute("aria-label", `${PVL.buf.length} von ${PVL.len} Ziffern`); }
function pvlFail(t) { PVL.buf = ""; pvlDots(); pvlMsg(t, true); const d = $("#pvl-dots"); if (d) { d.classList.remove("no"); void d.offsetWidth; d.classList.add("no"); } }
const pvlClock = ms => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };
function pvlTick() {   // Wartezeit herunterzählen, solange das Ziffernfeld offen ist
  clearInterval(PVL.tick); const run = () => { const p = $(".pvlpad"); if (!p || !sheetCtx || sheetCtx.kind !== "pvlock" || sheetCtx.mode !== "auf") { clearInterval(PVL.tick); return; }
    const w = pvlWait(pvlGet()); p.classList.toggle("off", w > 0); if (w > 0) pvlMsg(`Zu viele Versuche. Nächster Versuch in ${pvlClock(w)}.`, true); else { if (PVL.waiting) pvlMsg("Du kannst es wieder versuchen."); clearInterval(PVL.tick); } PVL.waiting = w > 0; };
  PVL.waiting = false; PVL.tick = setInterval(run, 500); run();
}
function pvlKey(k) {
  const c = sheetCtx; if (PVL.busy || !c || c.kind !== "pvlock") return; if (c.mode === "auf" && pvlWait(pvlGet()) > 0) return;
  if (k === "back") PVL.buf = PVL.buf.slice(0, -1); else if (/^\d$/.test(k) && PVL.buf.length < PVL.len) PVL.buf += k; else return;
  pvlMsg(""); pvlDots(); if (PVL.buf.length === PVL.len) { PVL.busy = true; pvlDone(c.mode, PVL.buf).catch(e => { console.error(e); pvlFail("Das hat nicht geklappt. Bitte noch einmal."); }).then(() => { PVL.busy = false; }); }
}
async function pvlDone(mode, pin) {
  if (mode === "auf") {
    const L = pvlGet(); if (!L) return pvSwitch(null);
    if (await pvlHash(pin, L.salt, L.it) === L.hash) return pvlOpen();
    L.fails = (L.fails || 0) + 1; const x = L.fails - PVL.free; L.until = x >= 0 ? Date.now() + PVL.waits[Math.min(x, PVL.waits.length - 1)] : 0; pvlPut(L);
    pvlFail(x >= 0 ? "" : `Falsche PIN. Noch ${-x} ${x === -1 ? "Versuch" : "Versuche"}, dann gibt es eine Wartezeit.`); if (x >= 0) pvlTick(); return;
  }
  if (PREVIEW) return;
  if (mode === "neu") {
    if (/^(\d)\1+$/.test(pin) || "0123456789".includes(pin) || "9876543210".includes(pin)) return pvlFail("Zu leicht zu erraten. Nimm eine andere PIN.");
    PVL.first = pin; pvlSheet("neu2", "PIN wiederholen", "Sperre", "Tippe dieselbe PIN noch einmal ein."); return;
  }
  if (pin !== PVL.first) { PVL.first = ""; openPvlSet(); pvlFail("Die beiden PINs waren verschieden. Fang noch einmal an."); return; }
  const old = pvlGet(), salt = pvlB64(pvlRnd(16)), L = { v: 1, salt, it: PVL.it, hash: await pvlHash(pin, salt, PVL.it), cred: old && old.cred || null, fails: 0, until: 0, reset: 0 }; PVL.first = "";
  if (!pvlPut(L)) return pvlFail("Der Speicher ist voll. Die Sperre wurde nicht eingerichtet.");
  if (PVL.face && !L.cred) openPvlFace(); else { openSettings("data"); toast(old ? "PIN geändert" : "🔒 Sperre ist an"); }
}

/* ---------- Einrichten (nur im eigenen Profil) ---------- */
function openPvlSet() { if (PREVIEW) return; if (!pvlCan()) { toast("Die Sperre geht nur über die sichere Adresse (https)."); return; } pvlSheet("neu", pvlGet() ? "PIN ändern" : "Neue PIN", "Sperre", `${PVL.len} Ziffern. Nimm am besten nicht den Code deines iPhones.`); }
function openPvlFace() {
  openSheet(`${sheetHead("Auch mit Face ID?", "Sperre")}<div style="display:grid;gap:14px"><p style="margin:0">🔒 Deine PIN ist gespeichert. Mit Face ID kommst du schneller zurück, und du hast einen zweiten Weg, falls du die PIN vergisst.</p>
    <p class="small muted" style="margin:0">Dein iPhone legt dafür einen Passkey mit dem Namen „Grind Vorschau“ an. Dein Gesicht sieht die App nie.</p><button type="button" class="btn primary" data-act="pvlface">Face ID einrichten</button><button type="button" class="btn" data-act="pvlskip">Nur PIN verwenden</button></div>`, { kind: "pvlface" });
}
async function pvlFaceSet() {
  if (PREVIEW || Date.now() - PVL.facing < 2000) return; const L = pvlGet(); if (!L) return; PVL.facing = Date.now(); let id = null;
  try { id = await pvlFaceNew(); } catch (e) { id = null; }
  PVL.facing = 0; const N = pvlGet(); if (!N) return; if (id) { N.cred = id; pvlPut(N); } openSettings("data"); toast(id ? "🔒 Face ID ist eingerichtet" : "Face ID hat nicht geklappt. Die PIN gilt trotzdem.");
}
function pvlSettingsHtml() {   // Einstellungen → Daten → Vorschau
  const L = pvlGet();
  if (PREVIEW) return L ? `<p class="small muted" style="margin:0">🔒 Zurück geht es nur mit ${pvlHow(L)}.</p>` : "";
  if (!L) return `<button type="button" class="btn" data-act="pvlset">🔒 Sperre einrichten</button><p class="erk small muted" style="margin:0">Dann kommt man aus der Vorschau nur mit Face ID oder PIN zurück zu deinen Daten.</p>`;
  return `<p class="small" style="margin:0">🔒 <b>Sperre ist an.</b> Aus der Vorschau geht es nur mit ${pvlHow(L)} zurück zu deinen Daten.</p><div class="btnrow"><button type="button" class="btn" data-act="pvlset">PIN ändern</button>${L.cred ? `<button type="button" class="btn" data-act="pvlfaceoff">Face ID entfernen</button>` : PVL.face ? `<button type="button" class="btn" data-act="pvlface">Face ID hinzufügen</button>` : ""}<button type="button" class="btn" data-act="pvloff">Sperre ausschalten</button></div>`;
}
const pvlMenuHtml = () => PREVIEW ? "" : pvlGet() ? `<p class="small muted" style="margin:0">🔒 Sperre ist an: zurück nur mit ${pvlHow(pvlGet())}.</p>` : `<div style="display:grid;gap:8px"><p class="small muted" style="margin:0">Noch ohne Sperre: Jeder kann aus der Vorschau zu deinen Daten wechseln.</p><button type="button" class="btn" data-act="pvlset">🔒 Sperre einrichten</button></div>`;

/* ---------- Vorschau verlassen ---------- */
function pvLeave() { const L = pvlGet(); if (!L || !PREVIEW) return pvSwitch(null); openPvlAuf(); if (L.cred) pvlFaceTry(); }   // Face ID direkt im Antippen starten, sonst fragt iOS nicht
function openPvlAuf() { pvlSheet("auf", "Zurück zu meinen Daten", "Gesperrt", "Gib deine PIN ein.", `<button type="button" class="link" data-act="pvlreset" style="justify-self:center">PIN vergessen?</button>`); pvlTick(); }
function pvlOpen() { const L = pvlGet(); if (L) { L.fails = 0; L.until = 0; L.reset = 0; pvlPut(L); } pvSwitch(null); }
/* Zeit von GitHub statt vom Gerät. HEAD geht am Offline-Cache (sw.js) vorbei direkt ins Netz */
async function pvlNetTime() { const r = await fetch("sw.js?z=" + Date.now(), { method: "HEAD", cache: "no-store" }), t = Date.parse(r.headers.get("date") || ""); if (!t) throw new Error("keine Zeit"); return t; }
function openPvlReset(msg) {
  const L = pvlGet(); if (!L) return; const at = L.reset ? L.reset + PVL.reset : 0, free = at && Date.now() >= at, when = at ? new Date(at).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
  openSheet(`${sheetHead("PIN vergessen", "Gesperrt")}<div style="display:grid;gap:14px"><p style="margin:0">${!at ? `Du kannst die Sperre ohne PIN aufheben, aber erst nach 24 Stunden. So kommt niemand schnell daran vorbei. Deine Daten bleiben erhalten.${L.cred ? " Mit Face ID geht es sofort." : ""}` : free ? "Die 24 Stunden sind um. Du kannst die Sperre jetzt aufheben und danach eine neue PIN einrichten." : `Die Wartezeit läuft. Ab <b>${esc(when)} Uhr</b> kannst du die Sperre hier aufheben.`}</p>
    <p class="small" id="pvl-rmsg" role="status" style="margin:0;color:var(--warn)">${msg ? esc(msg) : ""}</p>${!at ? `<button type="button" class="btn primary" data-act="pvlrstart">24 Stunden Wartezeit starten</button>` : free ? `<button type="button" class="btn primary" data-act="pvlrdone">Sperre aufheben</button>` : ""}<button type="button" class="btn" data-act="pvlback">Zurück zur PIN</button></div>`, { kind: "pvlreset" });
}
async function pvlResetGo(done) {
  if (PVL.busy) return; PVL.busy = true; let t = 0; try { t = await pvlNetTime(); } catch (e) { t = 0; } PVL.busy = false;
  const L = pvlGet(); if (!L) return; if (!t) return openPvlReset("Dafür braucht die App kurz Internet.");
  if (!done) { if (!L.reset) { L.reset = Math.max(t, Date.now()); pvlPut(L); } return openPvlReset(); }
  if (!L.reset || t < L.reset + PVL.reset) return openPvlReset("Laut Internet-Uhrzeit sind die 24 Stunden noch nicht um."); pvlPut(null); pvSwitch(null);
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='pvl']"); if (!b) return; ev.preventDefault(); ev.stopImmediatePropagation();
  switch (b.dataset.act) {
    case "pvlkey": pvlKey(b.dataset.k); break;
    case "pvlgo": pvlFaceTry(); break;
    case "pvlreset": openPvlReset(); break; case "pvlback": openPvlAuf(); break; case "pvlrstart": pvlResetGo(false); break; case "pvlrdone": pvlResetGo(true); break;
    case "pvlset": openPvlSet(); break; case "pvlface": pvlFaceSet(); break; case "pvlskip": openSettings("data"); toast("🔒 Sperre ist an"); break;
    case "pvlfaceoff": if (!PREVIEW) { const L = pvlGet(); if (L) { L.cred = null; pvlPut(L); } openSettings("data"); toast("Face ID entfernt. Die PIN gilt weiter."); } break;
    case "pvloff": if (!PREVIEW) { if (!armed(b, "Wirklich ausschalten?")) return; pvlPut(null); openSettings("data"); toast("Sperre ist aus"); } break;
  }
}, true);
document.addEventListener("keydown", ev => { if (!sheetCtx || sheetCtx.kind !== "pvlock" || ev.metaKey || ev.ctrlKey || ev.altKey) return; if (/^\d$/.test(ev.key)) { ev.preventDefault(); pvlKey(ev.key); } else if (ev.key === "Backspace") { ev.preventDefault(); pvlKey("back"); } });
