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
function rivalLevel(r, t = Date.now()) {
  if (r[6] === "arch") return archLevel(r[0], t);   // Erzrivalen (2.02)
  const [id, , , base, trend, amp] = r, wk = (t - RIVAL_T0) / (7 * DAY), ph = hashStr(id) * 2 * Math.PI;
  return clamp(Math.min(r[7] || 99.6, base + trend * wk) + amp * (0.6 * Math.sin(wk * 0.9 + ph) + 0.4 * Math.sin(wk * 2.3 + ph * 1.7)), 1, 99.6);
}
/* Eigene Namen, Beinamen und Bilder der Rivalen (ab 1.92, Pauls Wunsch): nur auf dem Gerät und im Backup,
   nie im öffentlichen Code. Eigener Speicher-Schlüssel, damit die Bilder nicht bei jedem Speichern mitgeschrieben werden. */
const KEY_RIVALS = "grind.rivals.v1";
let RIVAL_EDIT = null;
function rivalEditLoad() { if (RIVAL_EDIT) return RIVAL_EDIT; try { RIVAL_EDIT = JSON.parse(store.get(KEY_RIVALS) || "{}") || {}; } catch (e) { RIVAL_EDIT = {}; } return RIVAL_EDIT; }
function rivalEditSave(obj) { if (obj) RIVAL_EDIT = obj; const ok = store.set(KEY_RIVALS, JSON.stringify(RIVAL_EDIT || {})); if (!ok) toast("Speicher voll – Bild konnte nicht gespeichert werden."); return ok; }
const rivalName = r => (rivalEditLoad()[r[0]] || {}).name || r[1];
const rivalNick = r => (rivalEditLoad()[r[0]] || {}).nick || rivalNickDefault(r);
const rivalNickDefault = r => r[0] === "rvA2" ? archStage(rivalLevel(r)) : r[2];
const rivalImg = r => (rivalEditLoad()[r[0]] || {}).img || null;
const tierOf = L => L >= 90 ? ["Legende", "#E3AE4A"] : L >= 80 ? ["S-Rang", "#A98BFF"] : L >= 65 ? ["A-Rang", "#4DA8FF"] : L >= 55 ? ["B-Rang", "#5DBE8B"] : L >= 40 ? ["C-Rang", "#C8874A"] : L >= 20 ? ["D-Rang", "#95A1AF"] : ["E-Rang", "#6E7681"];   // 2.06: E-Rang neu, C/B später (Pauls Wunsch)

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

/* ---------- 2.31: Rangliste ganz mit Anime-Figuren (Pauls Wunsch, 12.12.2026) ----------
   97 Plätze nach der Liste „Anime-Rivalen v4“ (Projekt-Doku): 62 Figuren ab Level 65 (v3 ohne Bakugo, dazu Bellion, Liu, Reed, Go
   nach Pauls Solo-Leveling-Reihenfolge), darunter 35 aus Solo Leveling, Hunter x Hunter, My Hero Academia und Jujutsu Kaisen.
   Im öffentlichen Code bleiben die erfundenen Namen; die echten Namen kommen als private Datei aufs Gerät (rivalPackImport).
   Zuordnung: die bisherige Reihenfolge der IDs nach Grundlevel bleibt erhalten. Top 3 (rv52, rv01, rv53) wie seit 2.11 je −2, wachsen in ~1 Jahr hinein. */
const RIVAL_BASE_231 = { rv52: 95, rv01: 94, rv53: 94, rv02: 95, rv57: 95, rv59: 95, rv60: 94, rv61: 94, rv62: 92, rv51: 90, rv63: 90, rv64: 89, rv66: 89, rv65: 88, rv67: 88, rv68: 87, rv50: 86, rv71: 86, rv70: 85, rv75: 85, rv05: 85, rv72: 85, rv79: 85, rv73: 84, rv74: 84, rv76: 84, rv06: 84, rv77: 83, rv48: 82, rv78: 81, rv07: 81, rv80: 80, rv25: 80, rv81: 80, rv23: 79, rv10: 79, rv82: 79, rv24: 78, rv49: 78, rv08: 78, rv83: 77, rv54: 77, rv26: 77, rv27: 76, rv09: 76, rv84: 76, rv55: 75, rv28: 75, rv85: 75, rv29: 75, rv86: 74, rv11: 74, rv30: 73, rv12: 73, rv56: 73, rv31: 76, rv87: 71, rv13: 71, rv32: 70, rv14: 67, rv33: 66, rv34: 65, rv15: 64, rv88: 64, rv35: 63, rv58: 63, rv36: 62, rv16: 62, rv37: 61, rv38: 60, rv03: 60, rv89: 59, rv17: 57, rv39: 56, rv40: 54, rv90: 54, rv18: 53, rv41: 53, rv19: 50, rv42: 49, rv43: 48, rv44: 47, rv91: 47, rv04: 46, rv92: 45, rv45: 44, rv93: 44, rv20: 42, rv94: 36, rv46: 34, rv69: 32, rv95: 30, rv21: 28, rv96: 24, rv47: 22, rv22: 21, rv98: 15 };
for (const r of RIVALS) if (RIVAL_BASE_231[r[0]] != null) r[3] = RIVAL_BASE_231[r[0]];
/* 2.36: Ameisenkönig (rv24), Kargalgan (rv42), Kim Chul (rv46) wieder drin – raus sind nur Schatten (Bellion, Beru, Igris, Tusk, Iron).
   2.33 (Pauls Wunsch, 12.12.2026): Jinwoo ist Erzrivale – seine Schatten stehen nicht zusätzlich in den 100. Ersetzt: Bellion → Neferpitou (rv80),
   Beru → Yuki Tsukumo (rv24), Igris → Hajime Kashimo (rv31), Kargalgan/Tusk → Knuckle Bine (rv42), Kim Chul/Iron → Kang Taeshik (rv46).
   Geladene Namen aus der Datei werden auf dem Gerät einmalig getauscht (S.rivals.sw233). [ID, alter Name, neuer Name, Beiname, Typ, Werk] */
const RIVAL_SWAP_233 = [["rv80", "Bellion", "Neferpitou", "Königliche Wache", "A", "Hunter x Hunter"], ["rv24", "Beru", "Yuki Tsukumo", "Sondergrad", "K", "Jujutsu Kaisen"], ["rv31", "Igris", "Hajime Kashimo", "Der Blitzgott", "A", "Jujutsu Kaisen"]];
/* 2.32: Plätze 64–97 fest im Code. 2.35 (Pauls Wunsch, 12.12.2026): ALLE 97 Plätze tragen ihre Namen fest im Code, ohne Datei. [Name, Beiname, Typ, Werk] */
const RIVAL_NAMES_232 = {
  rv52: ["Ryomen Sukuna", "König der Flüche", "K", "Jujutsu Kaisen"],
  rv01: ["Yujiro Hanma", "Der Oger", "K", "Baki"],
  rv53: ["Yoriichi Tsugikuni", "Urvater der Atmung", "A", "Demon Slayer"],
  rv02: ["Gol D. Roger", "König der Piraten", "P", "One Piece"],
  rv57: ["Sosuke Aizen", "Herr der Illusion", "I", "Bleach"],
  rv59: ["Madara Uchiha", "Geist der Uchiha", "V", "Naruto"],
  rv60: ["Satoru Gojo", "Der Stärkste", "P", "Jujutsu Kaisen"],
  rv61: ["Meruem", "König der Chimären-Ameisen", "I", "Hunter x Hunter"],
  rv62: ["Shanks", "Der Rote", "P", "One Piece"],
  rv51: ["Isaac Netero", "10.000 Schläge Dank", "A", "Hunter x Hunter"],
  rv63: ["Whitebeard", "Der stärkste Mann der Welt", "V", "One Piece"],
  rv64: ["DIO", "The World", "A", "JoJo"],
  rv66: ["Kisuke Urahara", "Der Mann mit dem Plan", "I", "Bleach"],
  rv65: ["Kaido", "Das stärkste Geschöpf", "V", "One Piece"],
  rv67: ["Beerus", "Gott der Zerstörung", "K", "Dragon Ball"],
  rv68: ["Garou", "Der Heldenjäger", "A", "One Punch Man"],
  rv50: ["All Might", "Symbol des Friedens", "K", "My Hero Academia"],
  rv71: ["Jiren", "Der Unbezwingbare", "V", "Dragon Ball"],
  rv70: ["Kokushibo", "Oberer Mond 1", "A", "Demon Slayer"],
  rv75: ["Frieza", "Der Imperator", "I", "Dragon Ball"],
  rv05: ["Tomura Shigaraki", "Der Zerfall", "V", "My Hero Academia"],
  rv72: ["Tatsumaki", "Tornado des Schreckens", "P", "One Punch Man"],
  rv79: ["Musashi Miyamoto", "Der Schwertheilige", "P", "Baki"],
  rv73: ["Itachi Uchiha", "Der Schattenwächter", "I", "Naruto"],
  rv74: ["Dracule Mihawk", "Falkenauge", "P", "One Piece"],
  rv76: ["King Bradley", "Das ultimative Auge", "P", "Fullmetal Alchemist"],
  rv06: ["Genryusai Yamamoto", "Generalkommandant", "K", "Bleach"],
  rv77: ["Yuta Okkotsu", "Sondergrad", "V", "Jujutsu Kaisen"],
  rv48: ["Chrollo Lucilfer", "Kopf der Spinne", "I", "Hunter x Hunter"],
  rv78: ["Pain", "Gott des Regens", "I", "Naruto"],
  rv07: ["Boros", "Herrscher des Universums", "V", "One Punch Man"],
  rv80: ["Neferpitou", "Königliche Wache", "A", "Hunter x Hunter"],
  rv25: ["Kenpachi Zaraki", "Der Kampfbesessene", "K", "Bleach"],
  rv81: ["Toji Fushiguro", "Der Zauberer-Killer", "A", "Jujutsu Kaisen"],
  rv23: ["Might Guy", "Grünes Biest von Konoha", "A", "Naruto"],
  rv10: ["Vegeta", "Prinz der Saiyajins", "K", "Dragon Ball"],
  rv82: ["Mahito", "Fluch aus Menschenhass", "I", "Jujutsu Kaisen"],
  rv24: ["Ameisenkönig", "König der Ameisen von Jeju", "A", "Solo Leveling"],
  rv49: ["Akaza", "Oberer Mond 3", "K", "Demon Slayer"],
  rv08: ["Levi Ackermann", "Stärkster Soldat", "A", "Attack on Titan"],
  rv83: ["Ulquiorra Cifer", "Cuarta Espada", "V", "Bleach"],
  rv54: ["Pickle", "Der Urzeitmensch", "K", "Baki"],
  rv26: ["Endeavor", "Flammenheld Nr. 1", "K", "My Hero Academia"],
  rv27: ["Thomas Andre", "Goliath", "V", "Solo Leveling"],
  rv09: ["Hawks", "Flügelheld Nr. 2", "A", "My Hero Academia"],
  rv84: ["Dabi", "Blaue Flammen", "V", "My Hero Academia"],
  rv31: ["Hajime Kashimo", "Der Blitzgott", "A", "Jujutsu Kaisen"],
  rv55: ["Liu Zhigang", "Klinge Chinas", "A", "Solo Leveling"],
  rv28: ["Hisoka", "Der Magier", "I", "Hunter x Hunter"],
  rv85: ["Rakan", "Monarch der Fänge", "A", "Solo Leveling"],
  rv29: ["Aoi Todo", "Boogie Woogie", "K", "Jujutsu Kaisen"],
  rv86: ["Christopher Reed", "Nationaler Jäger der USA", "K", "Solo Leveling"],
  rv11: ["Doppo Orochi", "Der Tigertöter", "K", "Baki"],
  rv30: ["Byakuya Kuchiki", "Senbonzakura", "P", "Bleach"],
  rv12: ["Roronoa Zoro", "Der Piratenjäger", "K", "One Piece"],
  rv56: ["Maki Zenin", "Himmlische Fessel", "A", "Jujutsu Kaisen"],
  rv87: ["Go Gunhee", "Präsident der Jägervereinigung", "V", "Solo Leveling"],
  rv13: ["Nanami Kento", "Feind der Überstunden", "I", "Jujutsu Kaisen"],
  rv32: ["Cha Hae-In", "S-Rang-Jägerin", "A", "Solo Leveling"],
  rv14: ["Biscuit Oliva", "Mr. Unchained", "K", "Baki"],
  rv33: ["Stain", "Der Heldenmörder", "P", "My Hero Academia"],
  rv34: ["Grimmjow Jaegerjaquez", "Sexta Espada", "K", "Bleach"],
  rv15: ["Choi Jong-In", "Der Flammenmagier", "I", "Solo Leveling"],
  rv88: ["Kurapika", "Der letzte Kurta", "I", "Hunter x Hunter"],
  rv35: ["Killua Zoldyck", "Der Blitz", "A", "Hunter x Hunter"],
  rv58: ["Shoto Todoroki", "Feuer und Eis", "V", "My Hero Academia"],
  rv36: ["Baek Yoonho", "Der Weiße Tiger", "K", "Solo Leveling"],
  rv16: ["Choso", "Der älteste Bruder", "V", "Jujutsu Kaisen"],
  rv37: ["Mirio Togata", "Lemillion", "A", "My Hero Academia"],
  rv38: ["Megumi Fushiguro", "Zehn Schatten", "I", "Jujutsu Kaisen"],
  rv03: ["Hwang Dongsoo", "Der Scavenger", "K", "Solo Leveling"],
  rv89: ["Kai Chisaki", "Overhaul", "I", "My Hero Academia"],
  rv17: ["Shota Aizawa", "Eraser Head", "P", "My Hero Academia"],
  rv39: ["Statue Gottes", "Die lächelnde Statue", "V", "Solo Leveling"],
  rv40: ["Kite", "Gings Schüler", "P", "Hunter x Hunter"],
  rv90: ["Biscuit Krueger", "Die Meisterin", "K", "Hunter x Hunter"],
  rv18: ["Feitan Portor", "Die Pein", "A", "Hunter x Hunter"],
  rv41: ["Mei Mei", "Die Söldnerin", "I", "Jujutsu Kaisen"],
  rv19: ["Tamaki Amajiki", "Suneater", "V", "My Hero Academia"],
  rv42: ["Kargalgan", "Ork-Schamane", "I", "Solo Leveling"],
  rv43: ["Toge Inumaki", "Verfluchte Sprache", "P", "Jujutsu Kaisen"],
  rv44: ["Noritoshi Kamo", "Blutmanipulation", "I", "Jujutsu Kaisen"],
  rv91: ["Nobara Kugisaki", "Hammer und Nägel", "P", "Jujutsu Kaisen"],
  rv04: ["Fumikage Tokoyami", "Dark Shadow", "P", "My Hero Academia"],
  rv92: ["Eijiro Kirishima", "Red Riot", "V", "My Hero Academia"],
  rv45: ["Panda", "Der Panda mit drei Kernen", "V", "Jujutsu Kaisen"],
  rv93: ["Himiko Toga", "Die Verwandlerin", "A", "My Hero Academia"],
  rv20: ["Tenya Iida", "Ingenium", "A", "My Hero Academia"],
  rv94: ["Ochaco Uraraka", "Uravity", "P", "My Hero Academia"],
  rv46: ["Kim Chul", "Der Eiserne", "V", "Solo Leveling"],
  rv69: ["Leorio Paradinight", "Der angehende Arzt", "I", "Hunter x Hunter"],
  rv95: ["Mai Zenin", "Die Zwillingsschwester", "P", "Jujutsu Kaisen"],
  rv21: ["Zushi", "Wings Schüler", "A", "Hunter x Hunter"],
  rv96: ["Junpei Yoshino", "Der Außenseiter", "I", "Jujutsu Kaisen"],
  rv47: ["Yoo Jinho", "Der treue Freund", "I", "Solo Leveling"],
  rv22: ["Minoru Mineta", "Grape Juice", "V", "My Hero Academia"],
  rv98: ["Kiyotaka Ijichi", "Der Assistent", "I", "Jujutsu Kaisen"]
};
for (const r of RIVALS) { const x = RIVAL_NAMES_232[r[0]]; if (x) { r[1] = x[0]; r[2] = x[1]; r[8] = x[2]; r[9] = x[3]; } }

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

/* ---------- Erzrivalen (ab 2.02, Pauls Wunsch) ----------
   Zwei Rivalen, die auf dich reagieren statt einer festen Kurve zu folgen. Namen im Code neutral;
   eigene Namen und Bilder wie bei allen Rivalen nur auf dem Gerät und im Backup.
   - Klassenrivale (rvA1): startet 1,5 Level über dir. Solange er vorn liegt, wächst er nur, wenn du einen neuen Höchststand
     erreichst, und dann nur halb so viel wie du – stehst du still, steht er auch. Überholst du ihn, holt er auf, höchstens so
     schnell wie deine beste Woche, bis er wieder 1,5 Level vor dir liegt.
   - Spiegel (rvA2): startet bei Level 10 und wächst stetig mit dem 1,05-Fachen deiner besten Woche (ab 2.03 gebremst, siehe archJwCap).
   Beste Woche = größter Level-Zuwachs innerhalb von 7 Tagen in den Tages-Schnappschüssen (S.hist), höchstens 5 Level;
   der Höchstwert bleibt gemerkt. Zustand in S.rivals.arch = {t, P, M, bk, jw, chase, best, h: {Tag: [bk, jw]} (bis ~3 Jahre), msg: {}, chest: {}}. */
/* base (2.13): Grundtempo des Spiegels in Level/Woche, auch ohne Bestwoche */
const ARCH = { gap: 1.5, slow: 0.5, start: 10, mult: 1.05, cap: 5, base: 0.2, goals: [[new Date(2028, 1, 29, 23, 59).getTime(), 90], [new Date(2029, 11, 31, 23, 59).getTime(), 99]] };
/* Spiegel-Bremse (2.03, Pauls Wunsch): höchstens so schnell, dass er Ende 2027 (ab 2.16: Ende Februar 2028) Level 90 erreicht (danach Ende 2029 Level 99) –
   er wächst schnell, braucht aber eine ganze Weile, bis er mit den ganz Großen kämpfen kann. */
/* Abnehmender Grenznutzen (2.15, Pauls Wunsch): Je höher sein Rang, desto langsamer steigt er. Sein Tempo zählt in „Aufwand“
   (= Level im D-Rang); pro Level braucht er im E-Rang 1/1,5, im D-Rang 1, im C-Rang 1/0,8 … Aufwand. Beispiel: 3 Level/Woche im E,
   2 im D, 1,5 im C, 1,1 im B, 0,9 im A, 0,7 im S (Werte ab 2.17). Die Bremse rechnet in Aufwand: höchstens so viel, dass er Ende Februar 2028 Level 90 erreicht. */
const ARCH_F = [[0, 1.5], [20, 1], [40, 0.75], [55, 0.55], [65, 0.45], [80, 0.35], [90, 0.2]];   // 2.17: C 1,5, oben weniger gebremst (B 1,1 · A 0,9 · S 0,7 Level/Woche); Level 90 Ende Februar 2028
const archF = L => ARCH_F.filter(x => L >= x[0]).pop()[1];
function archEffort(a, b) { let e = 0, L = a; while (L < b - 1e-9) { const nb = Math.min(b, (ARCH_F.find(x => x[0] > L) || [100])[0]); e += (nb - L) / archF(L); L = nb; } return e; }
function archAdvance(L, e) { while (e > 1e-12 && L < 99.5) { const f = archF(L), nb = Math.min(99.5, (ARCH_F.find(x => x[0] > L) || [100])[0]), need = (nb - L) / f; if (e <= need) return L + e * f; e -= need; L = nb; } return Math.min(L, 99.5); }
function archJwCap(jw, now) { const g = ARCH.goals.find(x => x[0] > now && jw < x[1]); if (!g) return 0; return archEffort(jw, g[1]) / Math.max(1, (g[0] - now) / (7 * DAY)); }   // Aufwand pro Woche
RIVALS.push(["rvA1", "Raiden Akagami", "Der Klassenrivale", 0, 0, 0, "arch"], ["rvA2", "Shun Kagemura", "", 0, 0, 0, "arch"]);
const isArch = r => !!r && r[6] === "arch";
const ARCH_STAGES = [[0, "The Weakest Hunter"], [30, "The Awakened"], [50, "The Player"], [65, "Shadow Commander"], [80, "Lord of Shadows"], [90, "The Shadow King"]];
const archStage = L => ARCH_STAGES.filter(s => L >= s[0]).pop()[1];
function archBest() {
  const A = S.rivals.arch, H = S.hist || {}, ks = Object.keys(H).sort(); let b = 0;
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = H[ks[i]], c = H[ks[j]]; if (c.t - a.t > 7.5 * DAY) break; b = Math.max(b, c.c - a.c); }
  A.best = clamp(Math.max(A.best || 0, b), 0, ARCH.cap); return A.best;
}
/* 2.14 (Pauls Wunsch): Für den Spiegel zählt nur die beste Woche der letzten 4 Wochen – wächst du langsamer, wird er wieder langsamer */
function archRecent(now = Date.now()) {
  const H = S.hist || {}, ks = Object.keys(H).sort().filter(k => H[k].t >= now - 28 * DAY); let b = 0;
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = H[ks[i]], c = H[ks[j]]; if (c.t - a.t > 7.5 * DAY) break; b = Math.max(b, c.c - a.c); }
  return S.rivals.arch.r4 = clamp(b, 0, ARCH.cap);
}
function archTick(P, now = Date.now()) {
  S.rivals = S.rivals || { passed: {} };
  let A = S.rivals.arch;
  if (!A) A = S.rivals.arch = { t: now, P, M: P, bk: Math.min(99.5, P + ARCH.gap), jw: ARCH.start, best: 0, h: {}, msg: {}, chest: {} };
  const R = archBest(), dw = Math.max(0, now - A.t) / (7 * DAY), dM = Math.max(0, P - A.M);
  if (A.bk <= A.P) A.chase = true;                                         // du bist vorbei: er jagt dich
  if (A.chase) { A.bk += Math.min(R * dw, Math.max(0, P + ARCH.gap - A.bk)); if (A.bk >= P + ARCH.gap - 0.01) A.chase = false; }   // höchstens so schnell wie deine beste Woche, bis 1,5 Level vor dir
  else A.bk += ARCH.slow * dM;                                              // vorn: wächst nur mit deinen neuen Höchstständen, halb so viel
  A.jw = archAdvance(A.jw, Math.min(Math.max(ARCH.base, ARCH.mult * archRecent(now)), archJwCap(A.jw, now)) * dw);
  A.bk = clamp(A.bk, 1, 99.5); A.jw = clamp(A.jw, 1, 99.5); A.M = Math.max(A.M, P); A.P = P; A.t = now;
  A.h[dayKey(now)] = [Math.round(A.bk * 100) / 100, Math.round(A.jw * 100) / 100];
  const ks = Object.keys(A.h).sort(); while (ks.length > 1100) delete A.h[ks.shift()];   // ab 2.04 ~3 Jahre (Verlauf in der Historie)
  return A;
}
function archLevel(id, t) {
  const A = S && S.rivals && S.rivals.arch, i = id === "rvA1" ? 0 : 1;
  if (!A) return i ? ARCH.start : model().level + ARCH.gap;
  const cur = i ? A.jw : A.bk;
  if (t >= A.t - 3600e3) return cur;
  const k = dayKey(t), ks = Object.keys(A.h).sort(); let v = null;
  for (const x of ks) { if (x <= k) v = A.h[x]; else break; }
  return v ? v[i] : ks.length ? A.h[ks[0]][i] : cur;
}
/* ---------- Ligen (ab 1.95, nach Level) ---------- */
/* 2.06 (Pauls Wunsch „Level 10 ist der niedrigste Rang, Level 50 noch kein B“): E-Liga unter 20, D 20–40 (Ø Mann ≈ 38), C 40–55, B 55–65;
   A, S und Legenden unverändert. Alte Liga-Indizes werden einmalig umgerechnet (lgMigrate), damit kein falscher Aufstieg gemeldet wird. */
const LEAGUES = [["E", "Liga E", 0, 20, "#6E7681"], ["D", "Liga D", 20, 40, "#95A1AF"], ["C", "Liga C", 40, 55, "#C8874A"], ["B", "Liga B", 55, 65, "#5DBE8B"], ["A", "Liga A", 65, 80, "#4DA8FF"], ["S", "Liga S", 80, 90, "#A98BFF"], ["L", "Legenden", 90, 101, "#E3AE4A"]];
const RV_MOVED_209 = ["rv03", "rv04", "rv54", "rv55", "rv56", "rv58", "rv69"];
function lgMigrate() {
  const R = S && S.rivals; if (!R) return;
  if (R.init && (R.rvV || 0) < 3) {   // 2.09: herabgesetzte Rivalen, die jetzt unter dir stehen, still als überholt merken (keine Truhenflut)
    const L = model().level, now = Date.now(); R.passed = R.passed || {};
    for (const id of RV_MOVED_209) { const r = RIVALS.find(x => x[0] === id); if (r && !R.passed[id] && L > rivalLevel(r, now)) R.passed[id] = R.init; }
    R.rvV = 3; saveState();
  }
  if (R.init && (R.rvV || 0) < 4) {   // 2.31: neue Grundlevel (Anime-Liste). Wer jetzt unter dir steht, gilt still als überholt; wer wieder vor dir
    const L = model().level, now = Date.now(), X = S.shadow || {}; R.passed = R.passed || {};   // steht, kann erneut überholt werden (Truhe). Erweckte Schatten bleiben.
    for (const r of RIVALS) { if (isArch(r)) continue; const below = L > rivalLevel(r, now);
      if (below && !R.passed[r[0]]) R.passed[r[0]] = R.init;
      else if (!below && R.passed[r[0]] && !(X.s && X.s[r[0]])) { delete R.passed[r[0]]; if (X.c) delete X.c[r[0]]; } }
    R.rvV = 4; saveState();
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
  if (!R.nm236) {   // 2.36: Ameisenkönig, Kargalgan und Kim Chul wieder da (nur ihre Schatten Beru, Tusk, Iron bleiben draußen).
    const E = rivalEditLoad(); let ch = false;   // Eigene Bilder aus den Sicherungen von 2.33/2.35 zurückholen, wenn der alte Name passt.
    const olds = ["grind.rivals.v1.vor235", "grind.rivals.v1.vor233"].map(k => { try { return JSON.parse(store.get(k) || "null") || {}; } catch (e) { return {}; } });
    const want = [["rv24", /beru|ameisenk/i], ["rv42", /kargalgan|tusk/i], ["rv46", /kim chul|\biron\b/i]];
    for (const [id, rx] of want) { if (E[id] && E[id].img) continue;
      for (const O of olds) { const hit = Object.values(O).find(ed => ed && ed.img && rx.test((ed.name || "") + " " + (ed.nick || ""))); if (hit) { E[id] = { img: hit.img }; ch = true; break; } } }
    if (ch) rivalEditSave(); R.nm236 = 1; saveState();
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
const leagueIdx = L => Math.max(0, LEAGUES.findIndex(g => L >= g[2] && L < g[3]));
const leagueOf = L => LEAGUES[leagueIdx(L)];

function rankBoard(t = Date.now()) {
  const me = { id: "me", name: S.character.name || "Du", nick: (S.character.title || rankFor(model().level)[1]), L: model().level, me: true };
  const list = RIVALS.map(r => ({ id: r[0], name: rivalName(r), nick: rivalNick(r), L: rivalLevel(r, t), r })).concat([me]).sort((a, b) => b.L - a.L);
  list.forEach((x, i) => x.pos = i + 1);
  return list;
}

/* ---------- Wochenrennen (ab 1.95) ----------
   Teilnehmer: Rivalen deiner Liga zu Wochenbeginn (höchstens 24, die nächsten am Level). Gewertet: XP dieser Woche (Mo–So).
   Rivalen-XP: Wochenziel = deine Ø-Woche der letzten 4 Wochen (mind. 8.000, ohne Verlauf 25.000) × 0,45–1,55 (fest je Rivale und Woche),
   über die Tage ungleich verteilt. Am Ende: Platz 1 episch, 2–3 selten, obere Hälfte gewöhnlich. */
function myWeekXp(ws) { let s = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (!e.his && e.t >= ws && e.t < ws + 7 * DAY) s += xpOf(e); return s; }
function weekBase(ws) { const v = [1, 2, 3, 4].map(k => myWeekXp(ws - k * 7 * DAY)).filter(x => x > 0); return v.length ? Math.max(8000, v.reduce((a, b) => a + b, 0) / v.length) : 25000; }
function rivalWeekXp(id, ws, base, t) {
  /* Erzrivalen (2.03): gleichmäßige Grundwoche (1,0 × Basis) + ihr echter Level-Zuwachs seit Wochenbeginn als XP – wer schneller wächst, holt mehr XP */
  const arch = id === "rvA1" || id === "rvA2", grow = arch ? Math.max(0, archLevel(id, Math.min(t, Date.now())) - archLevel(id, ws - 1)) * XP_PER_LEVEL : 0;
  const W = base * (arch ? 1 : 0.45 + 1.1 * hashStr(id + ":w" + ws)), sh = [0, 1, 2, 3, 4, 5, 6].map(d => 0.3 + hashStr(id + ":" + ws + ":" + d)), tot = sh.reduce((a, b) => a + b, 0);
  const el = clamp((t - ws) / DAY, 0, 7), d0 = Math.floor(el); let s = 0; for (let d = 0; d < Math.min(d0, 7); d++) s += sh[d]; if (d0 < 7) s += sh[d0] * (el - d0);
  return Math.round(W * s / tot + grow);
}
function weekSetup(ws) {
  const L = model().level, li = leagueIdx(L), base = weekBase(ws);
  let ids = RIVALS.filter(r => leagueIdx(rivalLevel(r, ws)) === li).sort((a, b) => Math.abs(rivalLevel(a, ws) - L) - Math.abs(rivalLevel(b, ws) - L)).slice(0, 24).map(r => r[0]);
  if (ids.length < 8) ids = RIVALS.slice().sort((a, b) => Math.abs(rivalLevel(a, ws) - L) - Math.abs(rivalLevel(b, ws) - L)).slice(0, 12).map(r => r[0]);
  return { ws, li, base, ids };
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

/* Überholen und Ligen: beim ersten Mal still einordnen; danach je neu überholtem Rivalen Truhe + Meldung, Aufstieg in eine neue Liga = epische Truhe */
function rankTick() {
  if (!S || !S.createdAt || !S.rulesV) return null;   // erst nach den Migrationen (sonst falsches Startlevel)
  const L = model().level, now = Date.now(); S.rivals = S.rivals || { passed: {} };
  if (!S.rivals.init) { S.rivals.lgV = 2; S.rivals.rvV = 4; } lgMigrate();
  const fresh = !S.rivals.init, got = [], out = { got, msgs: [] };
  /* Neu hinzugekommene Rivalen (Erweiterungen) werden wie beim ersten Öffnen still eingeordnet */
  if (!S.rivals.known) S.rivals.known = fresh ? [] : RIVALS.filter(r => +r[0].slice(2) <= 22).map(r => r[0]);
  let changed = false;
  /* Erzrivalen (2.02): eigene Fortschreibung und eigene Meldungen, nicht in „passed“ (man kann sie mehrmals überholen) */
  const A0 = S.rivals.arch, prev = A0 ? { bk: A0.bk, jw: A0.jw, P: A0.P, day: !!(A0.h && A0.h[dayKey(now)]) } : null, A = archTick(L, now);
  if (!prev || !prev.day || Math.abs(prev.bk - A.bk) >= 0.005 || Math.abs(prev.jw - A.jw) >= 0.005) changed = true;
  if (prev && !fresh) for (const [id, was, cur] of [["rvA1", prev.bk, A.bk], ["rvA2", prev.jw, A.jw]]) {
    const r = RIVALS.find(x => x[0] === id), nm = esc(rivalName(r)), day = dayKey(now), wasAhead = was > prev.P, isAhead = cur > L;
    if (wasAhead === isAhead || A.msg[id + (isAhead ? "b" : "a")] === day) continue;
    A.msg[id + (isAhead ? "b" : "a")] = day; changed = true;
    if (!isAhead) {   // du ziehst vorbei
      const tier = id === "rvA2" ? 3 : 1, ws = weekStart(now), gift = goldCfg().on && A.chest[id] !== ws;
      if (gift) { A.chest[id] = ws; addChest(S, tier, `Erzrivale überholt: ${rivalName(r)}`); }
      out.msgs.push(`⚔ Du hast ${nm} überholt!${id === "rvA1" ? " Jetzt holt er auf – halte dein Tempo." : " Du warst schneller als je zuvor."}${gift ? `<br>${tier === 3 ? "Epische Truhe" : "Truhe"} gefunden.` : ""}`);
    } else out.msgs.push(id === "rvA1" ? `⚔ ${nm} ist wieder vor dir. Hol ihn dir zurück!` : `⚔ ${nm} hat dich überholt. Nur eine neue Bestwoche bringt dich wieder heran.`);
  }
  for (const r of RIVALS) { if (isArch(r)) continue; const isNew = !S.rivals.known.includes(r[0]); if (isNew) { S.rivals.known.push(r[0]); changed = true; }
    if (S.rivals.passed[r[0]]) continue; if (L > rivalLevel(r, now)) { S.rivals.passed[r[0]] = isNew && !fresh ? (S.rivals.init || now) : now; changed = true; if (!fresh && !isNew) { got.push(r); shadowCand(r[0], now); } } }   // Schatten-Kandidat (2.23)
  const li = leagueIdx(L);
  if (S.rivals.league == null) { S.rivals.league = li; changed = true; }
  else if (li > S.rivals.league) { S.rivals.league = li; changed = true; if (!fresh) { if (goldCfg().on) addChest(S, 3, `Aufstieg: ${LEAGUES[li][1]}`); out.msgs.push(`⬆ Aufstieg in die ${LEAGUES[li][1]}!${goldCfg().on ? "<br>Epische Truhe gefunden." : ""}`); } }
  try { shadowSeed(L, now); } catch (e) {}   // 2.23: bereits überholte Rivalen einmalig zum Erwecken anbieten
  const wm = weekTick(now); if (wm && !fresh) out.msgs.push(wm);
  if (fresh) { S.rivals.init = now; saveState(); return null; }
  if (got.length > 5) got.length = 0;   // Sprung (z. B. Backup geladen, Umbau): still einordnen statt Truhenflut
  if (got.length) { const top = got.slice().sort((a, b) => b[3] - a[3])[0], tL = rivalLevel(top, now), tier = tL >= 80 ? 3 : tL >= 55 ? 2 : 1;
    if (goldCfg().on) addChest(S, tier, `Rivale überholt: ${rivalName(top)}`);
    out.msgs.push(`⚔ Du hast ${got.map(r => esc(rivalName(r))).join(", ")} überholt!${goldCfg().on ? "<br>Truhe gefunden." : ""}${slOn("army") ? "<br>Bereit zum Erwecken: Rangliste → Armee" : ""}`); }
  if (changed || out.msgs.length) saveState();
  return out.msgs.length ? out : null;
}
function rankTickToast() { try { const o = rankTick(); if (o) setTimeout(() => toast(o.msgs.join("<br><br>")), 400); } catch (e) {} }

/* ---------- Ansicht ---------- */
function rrowHtml(x, extra, now) {
  const tr = tierOf(x.tcL != null ? x.tcL : x.L != null ? x.L : model().level), img = x.me ? null : rivalImg(x.r), tag = x.me ? "div" : "button";
  return `<${tag} class="rrow${x.me ? " me" : ""}"${x.me ? "" : ` data-act="duel" data-id="${x.id}" aria-label="Duell gegen ${esc(x.name)}"`} style="--tc:${tr[1]}"><span class="rpos num">${x.pos}</span><span class="ravatar" aria-hidden="true">${x.me ? avatarHtml() : img ? `<img src="${img}" alt="">` : rivalSvg(x.id, tr[1])}</span>
    <span class="rmain"><b>${esc(x.name)}${x.me ? " (Du)" : ""}</b><span class="small muted">${!x.me && isArch(x.r) ? `<span class="rarch">⚔ Erzrivale</span> · ` : ""}${esc(x.nick)}${x.L != null ? ` · <span style="color:${tr[1]}">${tr[0]}</span>` : ""}</span></span>${extra}</${tag}>`;
}
function lvExtra(x, now, L7) {
  const d7 = x.me ? (L7 == null ? null : x.L - L7) : x.L - rivalLevel(x.r, now - 7 * DAY);
  return `<span class="rlv"><b class="num">${fmt1(x.L)}</b>${d7 == null || Math.abs(d7) < 0.05 ? `<span class="small muted num">±0</span>` : `<span class="small num" style="color:${d7 > 0 ? "var(--ok)" : "var(--warn)"}">${d7 > 0 ? "▲" : "▼"}${fmt1(Math.abs(d7))}</span>`}</span>`;
}
const rankSeg = cur => `<div class="seg" role="group" aria-label="Rangliste" style="margin-bottom:14px">${[["liga", "Liga"], ["woche", "Woche"], ["alle", `Alle ${RIVALS.length + 1}`], ...(slOn("army") ? [["armee", "Armee"]] : [])].map(([k, l]) => `<button type="button" data-act="rankview" data-id="${k}" aria-pressed="${k === cur}">${l}</button>`).join("")}</div>`;
function viewRank() {
  weekTick();
  const view = ["liga", "woche", "alle", ...(slOn("army") ? ["armee"] : [])].includes(UI.rankView) ? UI.rankView : "liga";
  let h = topbar(subTop("rank")) + subSwitch("rank") + rankSeg(view);
  const now = Date.now(), list = rankBoard(now), me = list.find(x => x.me), L = me.L, li = leagueIdx(L), lg = LEAGUES[li];
  const H = S.hist || {}, L7 = H[toDateInput(now - 7 * DAY)] ? H[toDateInput(now - 7 * DAY)].c : null;
  if (view === "woche") return h + viewWeek(now);
  if (view === "armee") return h + viewArmy();   // Schattenarmee (2.23)
  if (view === "alle") {
    h += `<div class="small muted" style="margin-bottom:10px">Platz ${me.pos} von ${list.length} · Top ${fmt1(100 - menPct(L))} % aller Männer (Schätzung). Antippen öffnet das Duell.</div><div class="rlist">`;
    let cur = null, median = false;
    for (const x of list) { const g = leagueOf(x.L); if (g !== cur) { cur = g; h += `<div class="rleague" style="--lc:${g[4]}"><b>${esc(g[1])}</b><span class="small muted">Level ${g[2]}${g[3] > 100 ? "+" : "–" + g[3]}</span></div>`; }
      if (!median && x.L < 38) { median = true; h += `<div class="rmedian"><span>Ø Mann (Median) ≈ Level 38</span></div>`; }
      h += rrowHtml(x, lvExtra(x, now, L7), now); }
    return h + `</div>`;
  }
  /* Liga */
  const mates = list.filter(x => leagueIdx(x.L) === li), myPos = mates.findIndex(x => x.me) + 1, above = mates[myPos - 2] || list[me.pos - 2], below = mates[myPos] || list[me.pos];
  const up = li < LEAGUES.length - 1 ? lg[3] - L : null;
  h += `<div class="sheetcard" style="gap:12px;border-color:color-mix(in srgb,${lg[4]} 50%,var(--line))">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div><div class="eyebrow" style="color:${lg[4]}">${esc(lg[1])} · nach Level</div><div class="bignum num" style="font-size:44px;white-space:nowrap">#${myPos}<small style="font-size:18px"> von ${mates.length}</small></div></div>
      <div style="text-align:right"><div class="num" style="font-size:18px;font-weight:800">#${me.pos} von ${list.length}</div><div class="small muted">gesamt · Top ${fmt1(100 - menPct(L))} % der Männer</div></div></div>
    ${up != null ? `<div class="rivalnext"><span class="small muted">Aufstieg in die ${esc(LEAGUES[li + 1][1])} ab Level ${lg[3]}</span><b class="num">noch ${fmt1(up)} Level ≈ ${fmt(Math.ceil(up * XP_PER_LEVEL))} XP</b>${bar(clamp((L - lg[2]) / (lg[3] - lg[2]), 0, 1), "thin xp")}</div>` : `<div class="rivalnext"><b>Du bist bei den Legenden.</b><span class="small muted">Level 100 bleibt das Ziel.</span></div>`}
    ${above && !above.me ? `<div class="small muted">Nächster Gegner: <b style="color:var(--ink)">${esc(above.name)}</b>, noch ${fmt1(above.L - L)} Level${below && !below.me ? ` · hinter dir: <b style="color:var(--ink)">${esc(below.name)}</b> (${fmt1(L - below.L)})` : ""}</div>` : ""}
  </div>` + archCardHtml(list, L);
  const top3 = list.slice(0, 3);
  h += `<section><div class="sechead"><h3>Die Spitze</h3><span class="small muted">Level 100 = Lebensziel</span></div><div class="rtop3">${top3.map(x => { const tr = tierOf(x.L), img = rivalImg(x.r); return `<button class="rtop" data-act="${x.me ? "" : "duel"}" data-id="${x.id}" style="--tc:${tr[1]}"><span class="ravatar">${img ? `<img src="${img}" alt="">` : rivalSvg(x.id, tr[1])}</span><b>${esc(x.name)}</b><span class="small num" style="color:${tr[1]}">#${x.pos} · ${fmt1(x.L)}</span></button>`; }).join("")}</div></section>`;
  h += `<section><div class="sechead"><h3>${esc(lg[1])}</h3><span class="small muted">Level ${lg[2]}${lg[3] > 100 ? "+" : "–" + lg[3]}</span></div><div class="rlist">`;
  if (up != null) h += `<div class="rzone up"><span>▲ Aufstieg ab Level ${lg[3]}</span></div>`;
  mates.forEach((x, i) => { h += rrowHtml(Object.assign({}, x, { pos: i + 1 }), lvExtra(x, now, L7), now); });
  if (li > 0) h += `<div class="rzone down"><span>▼ darunter ${esc(LEAGUES[li - 1][1])} (unter Level ${lg[2]})</span></div>`;
  return h + `</div><div class="small muted" style="margin-top:10px">Die Rivalen bewegen sich mit der Zeit. Überholst du einen zum ersten Mal, gibt es eine Truhe; der Aufstieg in eine neue Liga bringt eine epische Truhe. Antippen öffnet das Duell (dort auch Name und Bild ändern).</div></section>`;
}
function viewWeek(now) {
  const wk = S.rivals.wk, b = weekBoard(wk, now), me = b.find(x => x.me), n = b.length, end = wk.ws + 7 * DAY, left = end - now;
  const dd = Math.floor(left / DAY), hh = Math.floor((left % DAY) / 3600e3), above = b[me.pos - 2];
  let h = `<div class="sheetcard" style="gap:12px"><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div><div class="eyebrow">Wochenrennen · nach XP dieser Woche</div><div class="bignum num" style="font-size:44px;white-space:nowrap">#${me.pos}<small style="font-size:18px"> von ${n}</small></div></div>
    <div style="text-align:right"><div class="num" style="font-size:18px;font-weight:800">${fmt(me.xp)} XP</div><div class="small muted">endet in ${dd ? `${dd} T ` : ""}${hh} h</div></div></div>
    ${above ? `<div class="rivalnext"><span class="small muted">Nächster Platz</span><b>${esc(above.name)}</b><span class="small">noch <b class="num">${fmt(above.xp - me.xp + 1)}</b> XP</span></div>` : `<div class="rivalnext"><b>Du führst diese Woche!</b><span class="small muted">Halte den Vorsprung bis Sonntag.</span></div>`}
    <div class="small muted">Nicht zu verwechseln mit deinem Liga-Platz (nach Level, Reiter „Liga“). Preise am Sonntagabend: Platz 1 epische Truhe, Platz 2–3 seltene, obere Hälfte gewöhnliche. Gezählt werden die XP dieser Woche. Montag beginnt ein neues Rennen mit den Rivalen deiner Liga.</div></div>`;
  h += `<section><div class="sechead"><h3>Diese Woche</h3><span class="small muted">Mo–So</span></div><div class="rlist">`;
  b.forEach(x => {
    if (x.pos === 4) h += `<div class="rzone up"><span>Plätze 1–3: seltene und epische Truhe</span></div>`;
    if (x.pos === Math.ceil(n / 2) + 1) h += `<div class="rzone down"><span>Bis hier: gewöhnliche Truhe</span></div>`;
    const xr = Object.assign({}, x, { L: null, tcL: x.me ? model().level : rivalLevel(x.r, now) });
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
      <div class="field"><label for="rv-name">Name</label><input class="input" id="rv-name" value="${esc(rivalName(r))}"></div>
      <div class="field"><label for="rv-nick">Beiname</label><input class="input" id="rv-nick" value="${esc(rivalNick(r))}"></div>
      <div class="small muted">${isArch(r) ? `Erzrivale: Sein Level folgt deinem Wachstum. ${id === "rvA1" ? "Er bleibt knapp vor dir und holt höchstens so schnell auf wie deine beste Woche." : "Er wächst mit dem 1,05-Fachen deiner besten Woche der letzten 4 Wochen (mindestens 0,2 Level pro Woche), aber höchstens so, dass er Ende Februar 2028 Level 90 erreicht."}` : `Level und Entwicklung bleiben wie sie sind (Grundlevel ${fmt1(r[3])}).`} Name und Bild speichert nur dein Handy, im Backup sind sie enthalten.</div>
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">Speichern</button>${ed.name || ed.nick || ed.img ? `<button class="btn" type="button" data-act="rivalreset" data-id="${id}">Original</button>` : ""}</div>
    </form>`, { kind: "rival", id });
}
function readRivalImg(file, id) {
  const fr = new FileReader();
  fr.onload = () => { const im = new Image(); im.onload = () => {
    const s = Math.min(im.width, im.height), c = document.createElement("canvas"); c.width = c.height = 128;
    c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 128, 128);
    const E = rivalEditLoad(); E[id] = Object.assign({}, E[id], { img: c.toDataURL("image/jpeg", 0.8) });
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
  if (!E[id].name && !E[id].nick && !E[id].img) delete E[id];
  rivalEditSave(); render(); closeSheet(); toast("Gespeichert");
});

/* ---------- Liga prominent auf der Startseite (ab 1.98, Pauls Wunsch) ----------
   Statt „XP diese Woche / Tagesziele / Tage in Folge“: Liga-Wappen, Platz in der Liga, Weg zum Aufstieg, Wochenrennen.
   Tagesziele, Serie und Wochen-XP bleiben als kleine Chips. */
/* Feinstufe im Wappen (2.07, Pauls Wunsch): unteres Drittel der Liga „−“ (frisch aufgestiegen), oberes Drittel „+“ (kurz vor dem Aufstieg) */
function leagueMod(L) { const g = leagueOf(L); if (g[0] === "L") return ""; const f = (L - g[2]) / (g[3] - g[2]); return f < 1 / 3 ? "−" : f >= 2 / 3 ? "+" : ""; }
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
  return `<button class="lgline" data-act="rankopen" data-id="liga" style="--lc:${k.lg[4]}" aria-label="${esc(k.lg[1])}${leagueMod(k.L) ? (leagueMod(k.L) === "+" ? ", kurz vor dem Aufstieg" : ", frisch aufgestiegen") : ""}, Platz ${k.pos} von ${k.mates.length}, Rangliste öffnen">${leagueEmblem(k.lg, 40, leagueMod(k.L))}<span class="lgline-txt"><span class="lgline-name">${esc(k.lg[1])}<span class="lgline-sub"> · nach Level</span></span><span class="lgline-pos num">#${k.pos}<small> von ${k.mates.length}</small></span></span></button>`;
}
function leagueHeroHtml() {
  if (!S || !S.createdAt || !S.rulesV) return "";
  try { weekTick(); } catch (e) {}
  const k = leagueNow(), up = k.li < LEAGUES.length - 1 ? k.lg[3] - k.L : null, prog = clamp((k.L - k.lg[2]) / (k.lg[3] - k.lg[2]), 0, 1);
  const wk = S.rivals && S.rivals.wk, wb = wk ? weekBoard(wk, k.now) : null, wme = wb ? wb.find(x => x.me) : null, wab = wme && wb[wme.pos - 2], half = wb ? Math.ceil(wb.length / 2) : 0;
  const prize = !wme ? "" : wme.pos === 1 ? "Epische Truhe" : wme.pos <= 3 ? "Seltene Truhe" : wme.pos <= half ? "Truhe" : `Truhe ab #${half}`;
  return `<div class="lghero2" style="--lc:${k.lg[4]}">
    ${dqLineHtml()}
    ${jobLineHtml()}
    ${gateLineHtml()}
    ${up != null ? `<div class="lgup"><div class="small" style="display:flex;justify-content:space-between;gap:8px"><span class="muted">Aufstieg in die ${esc(LEAGUES[k.li + 1][1])}</span><b class="num">noch ${fmt1(up)} Level</b></div>${bar(prog, "thin xp")}</div>` : `<div class="small muted">Höchste Liga erreicht – Level 100 bleibt das Ziel.</div>`}
    ${wme ? `<button class="lgweek" data-act="rankopen" data-id="woche"><span class="lgweek-pos num">#${wme.pos}</span><span class="lgweek-main"><b>Wochenrennen</b><span class="small muted num">${wab ? `noch ${fmt(wab.xp - wme.xp + 1)} XP bis #${wme.pos - 1}` : "Du führst!"}</span></span><span class="lgweek-prize small${wme.pos > half ? " muted" : ""}">${prize}</span></button>` : ""}
    ${archLineHtml(k.L)}
    ${shadowLineHtml()}
  </div>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='rankopen']"); if (!b) return; UI.rankView = b.dataset.id; UI.tab = "rank"; render(); window.scrollTo(0, 0); });

/* ---------- Erzrivalen in der Ansicht (2.02) ---------- */
function archInfo(L) {
  const A = S.rivals && S.rivals.arch; if (!A) return null;
  const r1 = RIVALS.find(x => x[0] === "rvA1"), r2 = RIVALS.find(x => x[0] === "rvA2"), R = A.best || 0, R4 = A.r4 || 0;
  return { A, R, R4, r1, r2, n1: rivalName(r1), n2: rivalName(r2), d1: A.bk - L, d2: A.jw - L };
}
function archCardHtml(list, L) {
  const k = archInfo(L); if (!k) return "";
  const row = (r, d, txt) => { const x = list.find(y => y.id === r[0]); return rrowHtml(x, `<span class="rlv"><b class="num">${fmt1(x.L)}</b><span class="small num" style="color:${d > 0 ? "var(--warn)" : "var(--ok)"}">${d > 0 ? "+" : "−"}${fmt1(Math.abs(d))}</span></span>`, Date.now()) + `<div class="small muted" style="margin:-2px 0 8px 4px">${txt}</div>`; };
  const t1 = Math.abs(k.d1) < 0.05 ? `liegt gleichauf mit dir. Ein neuer Höchststand bringt dich vorbei.` : k.d1 > 0 ? `liegt ${fmt1(k.d1)} Level vor dir. Er wächst nur mit deinen neuen Höchstständen – und nur halb so viel wie du.` : `Du liegst ${fmt1(-k.d1)} Level vorn. Er holt auf, höchstens ${fmt1(k.R)} Level pro Woche – so schnell wie deine beste Woche.`;
  const want = ARCH.mult * k.R4, eff = Math.min(Math.max(ARCH.base, want), archJwCap(k.A.jw, Date.now())), jr = eff * archF(k.A.jw);
  const t2 = `wächst ${fmt1(jr)} Level pro Woche (${want < ARCH.base ? `Grundtempo; deine beste Woche der letzten 4 Wochen: ${fmt1(k.R4)}` : `deine beste Woche der letzten 4 Wochen: ${fmt1(k.R4)}`}${eff < want - 0.05 ? "; gebremst: Level 90 erst Ende Februar 2028" : ""}). Je höher sein Rang, desto langsamer steigt er.${k.d2 > 0 ? " Einholen kannst du ihn nur mit einer neuen Bestwoche." : ""}`;
  return `<section><div class="sechead"><h3>⚔ Erzrivalen</h3><span class="small muted">folgen deinem Wachstum</span></div><div class="rlist">${row(k.r1, k.d1, `${esc(k.n1)} ${t1}`)}${row(k.r2, k.d2, `${esc(k.n2)} ${t2}`)}</div></section>`;
}
function archLineHtml(L) {
  const k = archInfo(L); if (!k) return "";
  const f = (n, d) => `<span><b>${esc(n.split(" ").pop())}</b> <span class="num" style="color:${d > 0 ? "var(--warn)" : "var(--ok)"}">${d > 0 ? "+" : "−"}${fmt1(Math.abs(d))}</span></span>`;
  return `<button class="lgarch small" data-act="rankopen" data-id="liga" aria-label="Erzrivalen in der Rangliste öffnen"><span class="muted">⚔ Erzrivalen</span>${f(k.n1, k.d1)}${f(k.n2, k.d2)}</button>`;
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
const RIVAL_PROFILE = { rv52: [10,9,9,9,9], rv01: [10,9,10,6,9], rv53: [9,10,8,7,10], rv02: [9,8,9,7,10], rv57: [8,8,8,10,10], rv59: [9,8,9,8,10], rv60: [8,9,8,9,10], rv61: [10,9,9,10,8], rv62: [8,8,8,8,10], rv51: [8,10,7,8,9], rv63: [10,6,10,6,7], rv64: [9,9,9,7,8], rv66: [6,7,7,10,9], rv65: [10,6,10,4,6], rv67: [10,9,9,6,8], rv68: [9,9,9,6,9], rv50: [10,9,7,6,7], rv71: [10,8,10,5,8], rv70: [8,9,8,6,9], rv75: [9,9,8,8,6], rv05: [8,7,10,6,6], rv72: [7,7,5,7,10], rv79: [8,9,7,8,10], rv73: [5,7,4,10,10], rv74: [8,8,7,6,10], rv76: [7,10,6,7,10], rv06: [10,6,8,7,7], rv77: [8,8,9,7,7], rv48: [6,7,6,10,9], rv78: [6,5,6,9,10], rv07: [10,9,10,4,6], rv80: [8,10,7,6,9], rv25: [10,8,10,2,6], rv81: [8,10,7,7,9], rv23: [8,10,8,4,6], rv10: [9,8,8,6,6], rv82: [5,7,10,8,6], rv24: [9,10,9,6,8], rv49: [9,9,10,3,7], rv08: [6,10,6,7,9], rv83: [7,8,9,7,7], rv54: [10,6,10,1,7], rv26: [9,6,8,6,6], rv27: [9,5,10,5,5], rv09: [4,10,4,8,10], rv84: [8,5,4,6,6], rv31: [8,10,6,5,7], rv55: [7,10,6,6,8], rv28: [6,8,8,9,9], rv85: [7,10,6,5,9], rv29: [9,7,8,8,6], rv86: [9,6,7,5,6], rv11: [8,7,7,6,8], rv30: [6,9,6,8,8], rv12: [9,7,9,2,6], rv56: [8,9,7,5,8], rv87: [8,5,8,8,6], rv13: [7,6,7,9,7], rv32: [6,9,5,6,8], rv14: [10,4,9,5,4], rv33: [5,9,6,5,8], rv34: [8,9,8,3,7], rv15: [5,5,5,9,7], rv88: [6,7,5,9,8], rv35: [6,10,6,8,8], rv58: [8,6,6,7,6], rv36: [8,7,8,4,7], rv16: [6,6,9,6,7], rv37: [7,9,7,6,9], rv38: [5,6,5,8,8], rv03: [9,6,7,3,5], rv89: [5,6,8,8,6], rv17: [4,7,5,8,9], rv39: [9,5,9,4,6], rv40: [6,7,6,7,8], rv90: [9,6,7,8,6], rv18: [6,9,5,6,7], rv41: [5,6,5,9,8], rv19: [6,5,8,4,6], rv42: [6,5,6,8,7], rv43: [3,5,4,6,8], rv44: [4,6,5,8,7], rv91: [5,6,6,6,7], rv04: [5,6,5,6,8], rv92: [7,5,9,3,4], rv45: [8,5,8,4,5], rv93: [4,8,4,6,7], rv20: [5,9,5,6,5], rv94: [4,5,5,6,6], rv46: [7,5,8,3,5], rv69: [5,4,5,7,5], rv95: [3,5,3,5,7], rv21: [5,6,5,4,5], rv96: [2,3,3,5,5], rv47: [2,3,4,6,4], rv22: [2,4,3,4,5], rv98: [1,2,2,6,4], rvA1: [8,9,7,7,7], rvA2: [9,9,8,7,9] };
const duelF = v => [...v].sort((a, b) => b - a).reduce((a, x, i) => a + x * DUEL_W[i], 0);
function duelFit(prof, L) { const raw = prof.map(x => x * 10); let sh = 0, v = raw;
  for (let k = 0; k < 12; k++) { v = raw.map(x => clamp(x + sh, 1, 100)); sh += L - duelF(v); }
  return raw.map(x => clamp(x + sh, 1, 100)); }
function rivalLv(r, t = Date.now()) { return isArch(r) ? archLevel(r[0], t) : rivalLevel(r, t); }
function duelStats(r, now = Date.now()) {
  const m = model(), me = sysStats(now), L = rivalLv(r, now), prof = RIVAL_PROFILE[r[0]];
  if (prof) { const v = duelFit(prof, L); return { L, prof: true, rows: me.map(s => ({ ab: s.ab, name: s.name, me: s.L, rv: v[Math.max(0, DUEL_ORDER.indexOf(s.ab))] })) }; }
  const typ = DUEL_TYPE[(rivalEditLoad()[r[0]] || {}).t || r[8]] || null;
  const rows = me.map(s => { let o = (hashStr(r[0] + ":" + s.ab) - 0.5) * 16; if (typ) o += s.ab === typ ? 9 : -2.25; return { ab: s.ab, name: s.name, me: s.L, o, w: m.info[s.id]?.share || 0 }; });
  const W = rows.reduce((a, x) => a + x.w, 0) || 1, mean = rows.reduce((a, x) => a + x.o * x.w, 0) / W;
  for (const x of rows) x.rv = clamp(L + x.o - mean, 1, 100);
  return { L, rows };
}
function duelTrend(r, now = Date.now()) {
  const H = S.hist || {}, old = H[toDateInput(now - 28 * DAY)], my = old ? (model().level - old.c) / 4 : null;
  return { my, rv: (rivalLv(r, now) - rivalLv(r, now - 28 * DAY)) / 4 };
}
function openDuel(id) {
  const r = RIVALS.find(x => x[0] === id); if (!r) return;
  const now = Date.now(), m = model(), L = m.level, d = duelStats(r, now), tr = tierOf(d.L), img = rivalImg(r), w = rivalEditLoad()[id] || {};
  const win = d.rows.filter(x => x.me > x.rv + 0.05).length, lose = d.rows.filter(x => x.rv > x.me + 0.05).length, gap = d.L - L, t = duelTrend(r, now);
  const lead = d.rows.filter(x => x.rv > x.me).sort((a, b) => (a.rv - a.me) - (b.rv - b.me))[0], mine = d.rows.filter(x => x.me > x.rv).sort((a, b) => (b.me - b.rv) - (a.me - a.rv))[0];
  let fc = "";
  if (gap > 0) { const rel = t.my == null ? null : t.my - t.rv;
    fc = rel != null && rel > 0.005 ? `Bei deinem Tempo der letzten 4 Wochen (${t.my >= 0 ? "+" : "−"}${fmt1(Math.abs(t.my))} Level/Woche) holst du ${esc(rivalName(r))} in etwa <b class="num">${fmt(Math.ceil(gap / rel))} ${Math.ceil(gap / rel) === 1 ? "Woche" : "Wochen"}</b> ein.`
      : t.my == null ? `Dir fehlen <b class="num">${fmt1(gap)} Level</b> ≈ ${fmt(Math.ceil(gap * XP_PER_LEVEL))} XP.` : `Bei deinem Tempo der letzten 4 Wochen holst du ${esc(rivalName(r))} nicht ein. Dir fehlen <b class="num">${fmt1(gap)} Level</b> ≈ ${fmt(Math.ceil(gap * XP_PER_LEVEL))} XP.`; }
  else fc = `Du liegst <b class="num">${fmt1(-gap)} Level</b> vorn${t.my != null && t.rv > t.my + 0.005 ? `, aber ${esc(rivalName(r))} ist gerade schneller (${fmt1(t.rv)} gegen ${fmt1(Math.max(0, t.my))} Level/Woche)` : ""}.`;
  const bars = x => { const mc = x.me >= x.rv ? "var(--ok)" : "var(--muted)", rc = x.rv > x.me ? tr[1] : "var(--muted)";
    return `<div class="duelrow"><span class="duelname"><b style="color:var(--ink)">${esc(x.ab)}</b><span>${esc(x.name)}</span></span><span class="num" style="color:${x.me >= x.rv ? "var(--ok)" : "inherit"}">${Math.floor(x.me)}</span>
      <span class="duelbars"><i class="l"><b style="width:${x.me.toFixed(1)}%;background:${mc}"></b></i><i><b style="width:${x.rv.toFixed(1)}%;background:${rc}"></b></i></span><span class="num r" style="color:${x.rv > x.me ? tr[1] : "inherit"}">${Math.floor(x.rv)}</span></div>`; };
  openSheet(`${sheetHead("Duell", `${tr[0]}${w.w || r[9] ? " · " + (w.w || r[9]) : ""}`)}
    <div class="duel">
      <div class="duelhead"><div><span class="ravatar" style="width:64px;height:64px">${avatarHtml()}</span><b style="display:block;margin-top:6px">Du</b><span class="num" style="font-size:22px;font-weight:800">${fmt1(L)}</span></div>
        <div class="num" style="font-size:26px;font-weight:800">${win} : ${lose}</div>
        <div><span class="ravatar" style="width:64px;height:64px;--tc:${tr[1]}">${img ? `<img src="${img}" alt="">` : rivalSvg(id, tr[1])}</span><b style="display:block;margin-top:6px;overflow-wrap:anywhere">${esc(rivalName(r))}</b><span class="num" style="font-size:22px;font-weight:800;color:${tr[1]}">${fmt1(d.L)}</span></div></div>
      <div class="small muted" style="text-align:center">${esc(rivalNick(r))}</div>
      <div class="sheetcard" style="gap:12px">${d.rows.map(bars).join("")}</div>
      <div class="sheetcard" style="gap:6px"><span class="small">${fc}</span>
        ${lead ? `<span class="small muted">Am nächsten dran: <b style="color:var(--ink)">${esc(lead.name)}</b> (${fmt1(lead.rv - lead.me)} Level dahinter).</span>` : ""}
        ${mine ? `<span class="small muted">Deine Stärke: <b style="color:var(--ink)">${esc(mine.name)}</b> (+${fmt1(mine.me - mine.rv)}).</span>` : ""}</div>
      <p class="small muted" style="margin:0">Gewertet wird nach Level. Bei Rivalen zählen die Stärken mehr: stärkster Wert 35 %, zweiter 25 %, dritter 18 %, vierter 12 %, schwächster 10 %. Dein Level ergibt sich wie immer aus deinen Attribut-Anteilen.</p>
      <div class="btnrow"><button class="btn" data-act="rivaledit" data-id="${esc(id)}" style="flex:1">Name und Bild ändern</button></div>
    </div>`, { kind: "duel", id });
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='duel']"); if (!b || !S) return; openDuel(b.dataset.id); });
