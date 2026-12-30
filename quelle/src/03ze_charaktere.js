/* ========== Beispiel-Charaktere der Vorschau (3.227, Pauls Wunsch, 30.12.2026) ==========
   „… sodass eine Vorschau von verschieden auswählbaren Stereotypen von Männern möglich ist … z. B. einen erfolgreichen Geschäftsmann und der hat dann
   unter anderem viel Status … wichtig ist, dass die gezeigten Daten dann nichts mehr mit mir zu tun haben.“
   Alle Angaben sind frei erfunden und stehen nur hier. Aus jedem Eintrag baut 03zf_vorschau.js einen vollständigen Spielstand.
   Neuer Charakter: Eintrag in PV_CHARS ergänzen, sonst nichts.

   Felder: fin (Euro-Angaben), base (Grundkosten pro Monat), pers (Personen im Haushalt), work (Arbeitsvertrag), food (Lebensmittel-Vorrat in Tagen)
   dev = Berufs-Messwert statt „Softwareanalyse“ (null = kein Beruf) · kraft/aus = [Wert vor 6 Monaten, Wert jetzt] · hp = Level der Gesundheits-Talente
   marks = Körperwerte · day = Alltag (Gewohnheiten) · haus = Etagen, Bereiche, Aufgaben, Ordnungsliebe disc (0–1), help = Anteil, den andere erledigen
   ba = Bonus-Attribut · tour = Tag im laufenden Turnier und frühere Plätze (ältester zuerst) · raid = gefangene Pokémon · grow = Zuwachs der Attribute in 6 Monaten */
const PV_KRAFT = [["111", "Hex Bar Kreuzheben", 80, 220], ["113", "Kniebeugen", 65, 160], ["115", "Klimmzüge", 65, 140], ["5ec37f29", "Dips", 75, 160], ["112", "Farmers Walk (30 s)", 48, 145], ["114", "Überkopfdrücken", 35, 80]];
const PV_AUS = [["2e9072ac", "5 km", 1900, 1200, "s"], ["1a52b79d", "1 km", 330, 210, "s"], ["5e9f28c6", "Heart Rate Recovery", 18, 35, "Schläge/min"]];

const PV_CHARS = [
  {
    id: "unternehmer", ic: "👨‍💼", typ: "Der erfolgreiche Geschäftsmann", name: "Viktor Stein", age: 47, cm: 184, kg: 91, accent: "gold", bg: ["#3A2C12", "#C79A3A"],
    tx: "Geschäftsführer, Villa am See, volles Konto, leerer Kalender nur im Urlaub.", plus: "Status, Vermögen", minus: "Freizeit, Schlaf",
    fin: { brutto: 185000, ruecklagen: 420000, sachwerte: 95000, hauswert: 1150000, auto: 92000, passiv: 3900, einspeisung: 0, stromkosten: 210, heizkosten: 340, wasser: 60, strom: 0, benzin: 0, gas: 0, heizbasis: 1 },
    loans: [["Immobilienkredit Villa", 310000, 2.1, 2450, 1]], base: 5200, pers: 2, car: "buy", carRate: 420, work: { hours: 55, ho: false, commute: 1 }, ot: 2.5, food: 12,
    dev: { name: "Strategie & Abschlüsse", ic: "🤝", h: 6.6, note: "Nur Arbeit, die das Unternehmen voranbringt: Verhandlungen, Strategie, Abschlüsse. E-Mails und Routine-Termine zählen nicht." },
    kraft: { "111": [85, 95], "113": [66, 72], "115": [78, 82], "5ec37f29": [82, 88], "112": [55, 62], "114": [35, 38] }, aus: { "2e9072ac": [1790, 1680], "1a52b79d": [318, 300], "5e9f28c6": [20, 22] },
    hp: { ghLymph1: 24, ghSchlaf: 46, ghErnaeh: 52, ghTraini: 50, ghHautHa: 76 }, marks: { bp: [139, 88], waist: 101, kfa: 24.5, rhr: 64, kgw: -0.15 },
    day: { bed: 23.9, bedSd: 0.7, sleep: 6.2, steps: 5800, prot: 98, fib: 17, veg: 2.4, water: 1.8, sweet: 22, junk: 0.08, alc: 6, caf: [[7.4, 1], [10.5, 1], [14.6, 0.8]], meal: 20.6, light: 9, screen: 0.4, suppl: ["Vitamin D3", "Omega-3"], supplP: 0.75, mob: 0.1, sets: { 1: [["druecken", 4], ["beine", 3]], 5: [["ziehen", 4], ["heben", 2]] }, zone: { 6: [45, 1], 2: [25, 0] } },
    haus: { name: "Villa am See", disc: 0.93, help: 0.8, floors: [["eg", "Erdgeschoss"], ["og", "Obergeschoss"], ["dg", "Souterrain"], ["haus", "Haus & Garage"], ["garten", "Garten & Pool"]],
      zones: [["eg", "Küche"], ["eg", "Wohnhalle"], ["eg", "Esszimmer"], ["eg", "Gäste-WC"], ["og", "Schlafzimmer"], ["og", "Bad en suite"], ["og", "Arbeitszimmer"], ["dg", "Heimkino"], ["dg", "Weinkeller"], ["dg", "Wellness"], ["haus", "Garage"], ["haus", "Fenster & Technik"], ["garten", "Rasen & Hecken"], ["garten", "Pool & Terrasse"]],
      tasks: [[0, "Küche und Kochinsel reinigen", 1, 3, 15], [0, "Weinkühlschrank und Geräte pflegen", 30, 1, 15], [1, "Böden saugen und wischen", 3, 3, 40], [1, "Kamin reinigen", 14, 1, 20, , [10, 4]], [2, "Tafel polieren", 7, 1, 10], [3, "Gäste-WC putzen", 4, 2, 10], [4, "Bettwäsche wechseln", 7, 2, 10], [4, "Anzüge in die Reinigung geben", 7, 2, 10], [5, "Bad gründlich putzen", 4, 3, 25], [6, "Schreibtisch frei räumen", 3, 2, 5], [6, "Unterlagen ablegen", 14, 2, 20], [7, "Heimkino saugen", 14, 1, 15], [8, "Weinbestand prüfen", 30, 1, 10], [9, "Sauna reinigen", 14, 2, 20], [10, "Auto waschen lassen", 14, 1, 10], [11, "Fenster putzen", 60, 2, 90], [11, "Alarmanlage testen", 30, 2, 5], [12, "Rasen mähen", 7, 3, 60, , [3, 10]], [12, "Hecken schneiden", 60, 1, 60, , [4, 9]], [13, "Pool reinigen", 7, 2, 25, , [5, 9]], [13, "Terrasse fegen", 14, 1, 15]] },
    equip: [["kueche", "Einbauküche mit Kochinsel", 32000, "Kochen, Gäste, Wochenende – das Herz des Hauses."], ["wohnen", "Heimkino mit Dolby Atmos", 14500, "Filmabende mit Geschäftsfreunden."], ["schlaf", "Sauna im Souterrain", 9800, "Abschalten nach langen Tagen."], ["wohnen", "Designer-Ledersessel", 4200, "Der Platz für das Glas Rotwein am Abend."], ["mobil", "Golfausrüstung", 3600, "Die besten Abschlüsse macht man auf dem Platz."], ["haus", "Smart-Home-Anlage", 7400, "Licht, Heizung und Alarm per Fingertipp."]],
    ideas: [["mobil", "Motorboot", 38000, "Liegeplatz ist schon reserviert."], ["fit", "Eigener Trainingsraum", 9000, "Weniger Ausreden vor dem Training."]],
    ba: { name: "Golf", ab: "GLF", task: "Golf spielen", unit: "Std", step: 0.5, mastery: 2000, prior: 290, day: 6, amt: 4, to: "S2", r: 4 },
    tour: { day: 14, log: [52, 41, 33, 18, 12] }, raid: ["quappo", "psiana", "glurak", "garados", "tohaido", "aquana"], raidBest: 3, wd: "WLWWLW", weeks: [9, 14, 7, 11, 5, 8],
    gear: { waffe: 0, ruestung: 1, amulett: 2, ring: 1 }, perks: { goldader: 4, zins: 4, feilschen: 2, siegpraemie: 2, schmied: 1, erfahrung: 1 }, skills: [["vorb", 5]], slot: [1, 0, 0, 0, 0],
    arts: { aRing: 4, aFeder: 3, aKompass: 1, aKelch: 1, aSchl: 2 }, gold: 48650, shop: [["Neue Armbanduhr", 60000, "Belohnung nach dem nächsten großen Abschluss."], ["Golfwochenende", 9000, "Zwei Tage ohne Telefon."], ["Zigarrenabend", 1200, ""]],
    grow: { "8ade31d0": 5, S1: 9, "6bc7c5ac": 6, fdd59cf2: 5, S2: 7 }
  },
  {
    id: "kraftsportler", ic: "🏋️‍♂️", typ: "Der Bodybuilder", name: "Marco Brandt", age: 31, cm: 183, kg: 102, accent: "red", bg: ["#3B1210", "#E5493D"],
    tx: "Personal Trainer, sechs Einheiten pro Woche, Reis und Hähnchen im Sechserpack.", plus: "Kraft, Ernährung", minus: "Ausdauer, Vermögen",
    fin: { brutto: 41000, ruecklagen: 21000, sachwerte: 17000, hauswert: 0, auto: 24000, passiv: 0, einspeisung: 0, stromkosten: 78, heizkosten: 72, wasser: 48, strom: 0.5, benzin: 0, gas: 0, heizbasis: 1 },
    loans: [], base: 1950, pers: 1, car: "buy", carRate: 280, work: { hours: 38, ho: false, commute: 0.6 }, ot: 0.5, food: 24,
    dev: { name: "Kundentraining", ic: "🥇", h: 5.8, note: "Stunden mit Kunden auf der Fläche: Trainingspläne, Technik, Betreuung. Thekendienst und Aufräumen zählen nicht." },
    kraft: { "111": [225, 245], "113": [178, 195], "115": [142, 150], "5ec37f29": [170, 185], "112": [148, 165], "114": [88, 97] }, aus: { "2e9072ac": [1960, 1880], "1a52b79d": [338, 328], "5e9f28c6": [22, 24] },
    hp: { ghLymph1: 57, ghSchlaf: 78, ghErnaeh: 90, ghTraini: 98, ghHautHa: 66 }, marks: { bp: [127, 79], waist: 88, kfa: 11.5, rhr: 56, kgw: 0.22 },
    day: { bed: 22.4, bedSd: 0.35, sleep: 8.2, steps: 11200, prot: 212, fib: 33, veg: 4.4, water: 4.1, sweet: 6, junk: 0.03, alc: 0.3, caf: [[6.6, 1], [12.8, 1.5]], meal: 19.4, light: 22, screen: 0.6, suppl: ["Creatin", "Vitamin D3", "Omega-3", "Magnesium"], supplP: 0.95, mob: 0.5, sets: { 0: [["druecken", 8], ["seit", 3]], 1: [["ziehen", 8], ["iso", 3]], 2: [["beine", 9], ["heben", 3]], 3: [["druecken", 6], ["iso", 4]], 4: [["ziehen", 6], ["tragen", 3]], 5: [["beine", 5], ["heben", 5], ["seit", 3]] }, zone: { 6: [25, 0] } },
    haus: { name: "3-Zimmer-Wohnung mit Home-Gym", disc: 0.74, help: 0, floors: [["eg", "Wohnung"], ["og", "Home-Gym"], ["haus", "Keller & Auto"]],
      zones: [["eg", "Küche"], ["eg", "Wohnzimmer"], ["eg", "Schlafzimmer"], ["eg", "Bad"], ["eg", "Flur"], ["og", "Geräte"], ["og", "Boden & Spiegel"], ["haus", "Kellerabteil"], ["haus", "Auto"]],
      tasks: [[0, "Meal-Prep-Boxen spülen", 1, 3, 10], [0, "Herd und Reiskocher putzen", 5, 2, 10], [0, "Kühlschrank auswischen", 21, 1, 15], [1, "Aufräumen und saugen", 4, 3, 15], [1, "Staub wischen", 14, 1, 10], [2, "Bett beziehen", 14, 2, 10], [2, "Sportwäsche waschen", 7, 3, 15, 3], [3, "Bad putzen", 7, 3, 20], [3, "Handtücher wechseln", 4, 1, 3], [4, "Sporttaschen ausräumen", 2, 2, 5], [5, "Hanteln zurückräumen", 2, 2, 5], [5, "Geräte abwischen", 7, 2, 10], [6, "Gummiboden wischen", 7, 2, 15], [6, "Spiegel putzen", 14, 1, 8], [7, "Kellerabteil ordnen", 90, 1, 40], [8, "Auto aussaugen", 30, 1, 20]] },
    equip: [["fit", "Power Rack mit Latzug", 2900, "Schwere Kniebeugen ohne Anstehen."], ["fit", "Hantelset bis 50 kg", 3400, "Alles griffbereit, 365 Tage im Jahr."], ["kueche", "Reiskocher und Küchenwaage", 180, "Jede Mahlzeit auf das Gramm genau."], ["schlaf", "Boxspringbett", 2200, "Muskeln wachsen im Schlaf."], ["wohnen", "Massagepistole", 260, "Für Beine nach dem Beintag."]],
    ideas: [["fit", "Beinpresse", 3200, "Der letzte Baustein im Home-Gym."], ["schlaf", "Infrarotkabine", 2800, "Regeneration im Winter."]],
    ba: { name: "Meal Prep", ab: "KOC", task: "Vorkochen", unit: "Mal", step: 1, mastery: 2000, prior: 420, day: 6, amt: 2, to: "6bc7c5ac", r: 5 },
    tour: { day: 17, log: [28, 14, 9, 3, 1] }, raid: ["machomei", "skaraborn", "quappo", "relaxo", "turtok", "scherox", "flamara", "raikou", "impergator"], raidBest: 4, wd: "WWWLWW", weeks: [3, 5, 2, 6, 1, 4],
    gear: { waffe: 4, stiefel: 1, ruestung: 3, amulett: 1, ring: 1 }, perks: { goldader: 3, fund: 2, glueck: 2, rekord: 3, bestaetigt: 2, siegpraemie: 2, erfahrung: 2, luecke: 1 }, skills: [["bers", 7], ["vern", 6], ["haut", 5]], slot: [1, 3, 1, 1, 0],
    arts: { aHantel: 5, aGuertel: 4, aKraeut: 2, aStiefel: 1 }, relic: { klinge: 1 }, gold: 21340, shop: [["Neuer Trainingsgürtel", 2500, "Leder, 10 mm."], ["Cheat Day", 800, "Einmal alles, was sonst nicht auf dem Plan steht."], ["Trainingslager auf Mallorca", 26000, "Eine Woche nur Eisen und Sonne."]],
    grow: { "8ade31d0": 13, S1: 4, "6bc7c5ac": 9, fdd59cf2: 4, S2: 3 }
  },
  {
    id: "laeufer", ic: "🏃‍♂️", typ: "Der Marathonläufer", name: "Jonas Reiter", age: 36, cm: 181, kg: 68, accent: "cyan", bg: ["#0C2E36", "#2FD3B0"],
    tx: "Ingenieur, sammelt Kilometer statt Dinge, um 5:40 Uhr schon auf der Strecke.", plus: "Ausdauer, Gesundheit", minus: "Kraft, Lebensstandard",
    fin: { brutto: 68000, ruecklagen: 74000, sachwerte: 14000, hauswert: 0, auto: 9500, passiv: 90, einspeisung: 0, stromkosten: 52, heizkosten: 64, wasser: 90, strom: 2, benzin: 0, gas: 0, heizbasis: 2 },
    loans: [], base: 1720, pers: 1, car: "buy", carRate: 120, work: { hours: 37, ho: true, commute: 0.5 }, ot: 0.5, food: 31,
    dev: { name: "Konstruktion", ic: "📐", h: 6.1, note: "Konzentrierte Arbeit am Entwurf: Berechnen, Zeichnen, Prüfen. Besprechungen zählen nicht." },
    kraft: { "111": [102, 110], "113": [78, 85], "115": [84, 88], "5ec37f29": [86, 90], "112": [64, 70], "114": [39, 42] }, aus: { "2e9072ac": [1105, 1050], "1a52b79d": [194, 186], "5e9f28c6": [40, 44] },
    hp: { ghLymph1: 61, ghSchlaf: 86, ghErnaeh: 86, ghTraini: 95, ghHautHa: 50 }, marks: { bp: [114, 71], waist: 77, kfa: 9.8, rhr: 42, kgw: -0.03 },
    day: { bed: 21.9, bedSd: 0.25, sleep: 8.4, steps: 19500, prot: 118, fib: 41, veg: 5.6, water: 3.4, sweet: 12, junk: 0.05, alc: 0.8, caf: [[6.9, 0.6], [9.8, 1]], meal: 18.9, light: 34, screen: 0.75, suppl: ["Vitamin D3", "Omega-3", "Magnesium"], supplP: 0.85, mob: 0.65, sets: { 1: [["beine", 3], ["heben", 3]], 4: [["druecken", 3], ["ziehen", 3], ["tragen", 2]] }, zone: { 0: [50, 1], 2: [60, 1], 3: [45, 1], 5: [40, 1], 6: [110, 1] } },
    haus: { name: "Altbauwohnung", disc: 0.86, help: 0.1, floors: [["eg", "Wohnung"], ["haus", "Gemeinschaft"], ["garten", "Balkon"]],
      zones: [["eg", "Küche"], ["eg", "Wohnzimmer"], ["eg", "Schlafzimmer"], ["eg", "Bad"], ["eg", "Laufschrank"], ["haus", "Fahrradkeller"], ["haus", "Treppenhaus"], ["garten", "Balkon"]],
      tasks: [[0, "Küche aufräumen", 1, 3, 10], [0, "Herd und Spüle putzen", 7, 2, 10], [0, "Kühlschrank auswischen", 30, 1, 15], [1, "Dielen saugen", 4, 3, 15], [1, "Dielen wischen", 14, 2, 20], [1, "Pflanzen gießen", 5, 1, 5], [2, "Bett beziehen", 14, 2, 10], [2, "Lüften und Staub wischen", 7, 1, 8], [3, "Bad putzen", 7, 3, 20], [4, "Laufsachen waschen", 7, 3, 10, 3], [4, "Laufschuhe reinigen", 14, 1, 10], [5, "Rad putzen und Kette ölen", 21, 1, 20], [6, "Treppenhausdienst", 28, 2, 20], [7, "Balkon fegen", 21, 1, 8, , [3, 10]]] },
    equip: [["mobil", "Rennrad", 3900, "Für die Tage zwischen den Läufen."], ["mobil", "GPS-Laufuhr", 650, "Puls, Pace, Höhenmeter."], ["fit", "Vier Paar Laufschuhe", 620, "Straße, Bahn, Trail, Wettkampf."], ["schlaf", "Gute Matratze", 1300, "Neun Stunden sind Teil des Trainings."], ["kueche", "Mixer", 380, "Der Smoothie nach dem langen Lauf."]],
    ideas: [["fit", "Laufband", 2400, "Für Glatteis und Gewitter."], ["fit", "Kompressionsstiefel", 700, "Schnellere Beine nach dem Marathon."]],
    ba: { name: "Bergtouren", ab: "BER", task: "Höhenmeter-Tour", unit: "Std", step: 1, mastery: 2000, prior: 360, day: 5, amt: 3, to: "S1", r: 3 },
    tour: { day: 12, log: [33, 22, 16, 9, 7] }, raid: ["blitza", "arkani", "aquana", "lapras", "nachtara", "tornupto", "zapdos", "suicune"], raidBest: 4, wd: "WWLWWW", weeks: [4, 2, 7, 3, 3, 2],
    gear: { waffe: 0, stiefel: 2, ruestung: 1, amulett: 0, ring: 1 }, perks: { goldader: 3, zins: 2, asket: 1, praemie: 2, routine: 2, siegpraemie: 1 }, skills: [["blitz", 5], ["unv", 3]], slot: [1, 1, 0, 0, 0],
    arts: { aStiefel: 5, aAtem: 4, aKelch: 2, aBesen: 1, aKraeut: 2 }, gold: 17920, shop: [["Startplatz Berglauf", 6000, "42 km und 1.800 Höhenmeter."], ["Neue Laufschuhe", 2200, ""], ["Sonntag ohne Wecker", 600, "Einmal nicht vor Sonnenaufgang los."]],
    grow: { "8ade31d0": 5, S1: 12, "6bc7c5ac": 8, fdd59cf2: 4, S2: 4 }
  },
  {
    id: "familienvater", ic: "👨‍👧‍👦", typ: "Der Familienvater", name: "Thomas Berg", age: 42, cm: 181, kg: 89, accent: "green", bg: ["#143321", "#5DBE8B"],
    tx: "Projektleiter, drei Kinder, Doppelhaushälfte und immer eine Brotdose zu wenig.", plus: "Ausgeglichen, Status", minus: "Freizeit, Schlaf",
    fin: { brutto: 64000, ruecklagen: 28000, sachwerte: 9000, hauswert: 385000, auto: 21000, passiv: 0, einspeisung: 0, stromkosten: 125, heizkosten: 145, wasser: 130, strom: 0, benzin: 5, gas: 5, heizbasis: 1 },
    loans: [["Baufinanzierung", 241500, 1.9, 1180, 1]], base: 2650, pers: 5, car: "buy", carRate: 260, work: { hours: 39, ho: false, commute: 0.8 }, ot: 1.5, food: 18,
    dev: { name: "Projektarbeit", ic: "📋", h: 5.1, note: "Ungestörte Arbeit an den eigenen Projekten. Besprechungen und E-Mails zählen nicht." },
    kraft: { "111": [108, 120], "113": [80, 90], "115": [90, 92], "5ec37f29": [90, 95], "112": [66, 75], "114": [42, 45] }, aus: { "2e9072ac": [1810, 1720], "1a52b79d": [324, 312], "5e9f28c6": [21, 23] },
    hp: { ghLymph1: 35, ghSchlaf: 60, ghErnaeh: 62, ghTraini: 56, ghHautHa: 40 }, marks: { bp: [129, 84], waist: 97, kfa: 22, rhr: 62, kgw: -0.2 },
    day: { bed: 23.1, bedSd: 0.6, sleep: 6.8, steps: 8900, prot: 112, fib: 24, veg: 3.4, water: 2.2, sweet: 26, junk: 0.12, alc: 2, caf: [[7, 1], [9.6, 1], [13.2, 0.8]], meal: 19.3, light: 15, screen: 0.3, suppl: ["Vitamin D3", "Magnesium"], supplP: 0.7, mob: 0.2, sets: { 1: [["druecken", 4], ["ziehen", 3]], 3: [["beine", 4], ["heben", 3]], 6: [["tragen", 3], ["ziehen", 2]] }, zone: { 5: [40, 1], 2: [20, 0] } },
    haus: { name: "Doppelhaushälfte", disc: 0.7, help: 0.4, floors: [["eg", "Erdgeschoss"], ["og", "1. Stock"], ["dg", "Keller"], ["haus", "Ums Haus"], ["garten", "Garten"]],
      zones: [["eg", "Wohnküche"], ["eg", "Wohnzimmer"], ["eg", "Diele"], ["og", "Kinderbad"], ["og", "Elternzimmer"], ["og", "Kinderzimmer"], ["dg", "Waschküche"], ["dg", "Hobbykeller"], ["haus", "Carport"], ["haus", "Tonnen & Technik"], ["garten", "Spielwiese"], ["garten", "Beete"]],
      tasks: [[0, "Brotdosen spülen und Küche klarmachen", 1, 3, 15], [0, "Esstisch und Kinderstühle abwischen", 1, 2, 5], [0, "Backofen reinigen", 45, 1, 25], [1, "Spielzeug wegräumen", 2, 2, 10], [1, "Teppich saugen", 4, 2, 15], [2, "Schuhe und Ranzen sortieren", 2, 2, 5], [3, "Kinderbad putzen", 5, 3, 20], [4, "Betten beziehen", 14, 2, 15], [5, "Kinderzimmer aufräumen (gemeinsam)", 4, 2, 20], [5, "Hochbett absaugen", 21, 1, 10], [6, "Waschmaschine laufen lassen", 7, 3, 10, 5], [6, "Socken zusammenlegen", 7, 1, 15], [7, "Werkbank aufräumen", 30, 1, 25], [8, "Familienauto aussaugen", 21, 1, 25], [9, "Tonnen rausstellen", 14, 2, 5], [9, "Regenrinne prüfen", 180, 1, 40], [10, "Rasen mähen", 10, 3, 45, , [3, 10]], [10, "Laub vom Trampolin holen", 14, 1, 15, , [10, 12]], [11, "Hochbeet jäten", 14, 2, 20, , [4, 10]]] },
    equip: [["mobil", "Lastenrad", 5200, "Drei Kinder, ein Einkauf, kein Parkplatz."], ["kueche", "Großer Geschirrspüler", 900, "Läuft zweimal am Tag."], ["haus", "Trampolin im Garten", 550, "Eine Stunde Ruhe für 550 €."], ["haus", "Gasgrill", 780, "Samstags mit den Nachbarn."], ["wohnen", "Großes Familiensofa", 2400, "Platz für fünf und ein Kissenlager."]],
    ideas: [["haus", "Mähroboter", 1200, "Eine Stunde mehr am Samstag."], ["schlaf", "Lichtwecker", 120, "Sanfter als drei Kinder um 6 Uhr."]],
    ba: { name: "Grillmeister", ab: "GRL", task: "Grillen", unit: "Mal", step: 1, mastery: 2000, prior: 150, day: 5, amt: 1, to: "fdd59cf2", r: 3 },
    tour: { day: 15, log: [78, 66, 60, 48, 41] }, raid: ["quappo", "rizeros", "bisaflor", "nachtara"], raidBest: 2, wd: "LWLWWL", weeks: [12, 9, 15, 10, 8, 11],
    gear: { waffe: 1, stiefel: 1, ruestung: 2, amulett: 1, ring: 0 }, perks: { goldader: 2, praemie: 3, blitz: 2, rueckblick: 1, feilschen: 1 }, skills: [["ana", 3], ["unv", 3]], slot: [1, 1, 0, 0, 0],
    arts: { aBesen: 3, aSchl: 3, aKiste: 2, aKelch: 1 }, gold: 6480, shop: [["Ein Abend ohne Kinder", 2500, "Babysitter ist gebucht."], ["Ausschlafen bis neun", 900, ""], ["Neue Werkbank", 7000, "Für den Hobbykeller."]],
    grow: { "8ade31d0": 7, S1: 8, "6bc7c5ac": 9, fdd59cf2: 5, S2: 4 }
  },
  {
    id: "student", ic: "👨‍🎓", typ: "Der Student und Zocker", name: "Leon Vogt", age: 23, cm: 179, kg: 74, accent: "violet", bg: ["#25143D", "#A988DD"],
    tx: "Siebtes Semester, WG-Zimmer, Tiefkühlpizza und um drei Uhr noch eine letzte Runde.", plus: "Freizeit, Gaming", minus: "Status, Schlaf, Ordnung",
    fin: { brutto: 12800, ruecklagen: 1900, sachwerte: 1400, hauswert: 0, auto: 0, passiv: 0, einspeisung: 0, stromkosten: 24, heizkosten: 28, wasser: 9, strom: 0.2, benzin: 0, gas: 0, heizbasis: 1 },
    loans: [], base: 880, pers: 1, car: null, carRate: 0, work: { hours: 21, ho: false, commute: 0.4 }, ot: 0, food: 5,
    dev: { name: "Lernen & Vorlesungen", ic: "🎓", h: 5.3, note: "Prüfungsphase! Zeit am Stoff: Vorlesung, Skript, Übungsblätter. Mensa und Kaffeepausen zählen nicht." },
    kraft: { "111": [75, 88], "113": [55, 66], "115": [74, 78], "5ec37f29": [74, 80], "112": [44, 52], "114": [30, 34] }, aus: { "2e9072ac": [1910, 1800], "1a52b79d": [330, 312], "5e9f28c6": [21, 24] },
    hp: { ghLymph1: 17, ghSchlaf: 36, ghErnaeh: 30, ghTraini: 18, ghHautHa: 14 }, marks: { bp: [124, 78], waist: 87, kfa: 21, rhr: 71, kgw: 0.15 },
    day: { bed: 25.9, bedSd: 1, sleep: 7.1, steps: 5200, prot: 66, fib: 12, veg: 1.1, water: 1.3, sweet: 55, junk: 0.5, alc: 7, caf: [[11.4, 1.5], [17.5, 1.5]], meal: 23.2, light: 6, screen: 0.12, suppl: ["Vitamin D3"], supplP: 0.3, mob: 0.03, sets: { 2: [["druecken", 3], ["iso", 2]] }, zone: { 4: [20, 0] } },
    haus: { name: "WG-Zimmer", disc: 0.08, help: 0.15, floors: [["eg", "Mein Zimmer"], ["haus", "WG"]],
      zones: [["eg", "Schreibtisch & Setup"], ["eg", "Bett"], ["eg", "Boden"], ["haus", "WG-Küche"], ["haus", "WG-Bad"], ["haus", "Pfand & Müll"]],
      tasks: [[0, "Tassen und Dosen wegräumen", 2, 2, 5], [0, "Tastatur und Monitor putzen", 14, 1, 5], [1, "Bett beziehen", 14, 2, 10], [2, "Klamotten vom Boden räumen", 3, 2, 5], [2, "Zimmer saugen", 7, 3, 10], [3, "Abwasch (WG-Plan)", 2, 3, 15], [3, "Kühlschrankfach ausmisten", 14, 1, 10], [4, "Bad putzen (WG-Plan)", 14, 3, 25], [5, "Pfand wegbringen", 14, 2, 15], [5, "Müll runterbringen", 3, 2, 5], [1, "Wäsche waschen", 10, 3, 15]] },
    equip: [["wohnen", "Gaming-PC", 1450, "Teurer als alles andere im Zimmer zusammen."], ["wohnen", "144-Hz-Monitor", 280, "Man sieht den Unterschied. Wirklich."], ["wohnen", "Gaming-Stuhl", 190, "Auch für die Bachelorarbeit."], ["kueche", "Pizzaofen vom Flohmarkt", 25, "Bestes Preis-Leistungs-Verhältnis."]],
    ideas: [["schlaf", "Verdunkelungsvorhang", 60, "Damit der Schlaf bis elf Uhr hält."], ["mobil", "Gebrauchtes Fahrrad", 150, "Zur Uni in acht Minuten."]],
    ba: { name: "Gaming", ab: "GMG", task: "Ranked spielen", unit: "Std", step: 0.5, mastery: 2000, prior: 1150, day: 0, amt: 3, to: "S2", r: 3, daily: 1 },
    tour: { day: 13, log: [97, 94, 90, 88, 84] }, raid: [], raidBest: 0, wd: "LLWLLL", weeks: [5, 9, 8, 6, 10, 7],
    gear: { waffe: 1, stiefel: 0, ring: 2 }, perks: { fund: 1, glueck: 1 }, skills: [["sinn", 4]], slot: [1, 0, 0, 0, 0],
    arts: { aKompass: 1 }, gold: 870, shop: [["Neues Spiel", 1500, "Nur wenn die Hausarbeit abgegeben ist."], ["Pizza bestellen", 250, ""], ["Konzertkarte", 3000, ""]],
    grow: { "8ade31d0": 8, S1: 9, "6bc7c5ac": 4, fdd59cf2: 1, S2: 2 }
  },
  {
    id: "aussteiger", ic: "🧔‍♂️", typ: "Der finanziell freie Aussteiger", name: "Henrik Lund", age: 55, cm: 182, kg: 78, accent: "blue", bg: ["#10261C", "#4FC2CF"],
    tx: "Hat mit 50 aufgehört zu arbeiten: Holzhaus am Waldrand, Werkstatt, voller Vorratskeller.", plus: "Freiheit, Vorräte, Ruhe", minus: "Einkommen",
    fin: { brutto: 30000, ruecklagen: 655000, sachwerte: 38000, hauswert: 285000, auto: 6500, passiv: 2950, einspeisung: 65, stromkosten: 30, heizkosten: 55, wasser: 420, strom: 28, benzin: 20, gas: 22, heizbasis: 45 },
    loans: [], base: 1450, pers: 1, car: "buy", carRate: 90, work: { hours: 8, ho: true, commute: 0 }, ot: 0, food: 105,
    dev: null,
    kraft: { "111": [122, 130], "113": [92, 100], "115": [97, 100], "5ec37f29": [100, 105], "112": [90, 100], "114": [47, 50] }, aus: { "2e9072ac": [1610, 1530], "1a52b79d": [284, 272], "5e9f28c6": [27, 30] },
    hp: { ghLymph1: 54, ghSchlaf: 90, ghErnaeh: 88, ghTraini: 86, ghHautHa: 60 }, marks: { bp: [117, 74], waist: 85, kfa: 14.5, rhr: 52, kgw: 0.02 },
    day: { bed: 22, bedSd: 0.2, sleep: 8.7, steps: 14800, prot: 124, fib: 38, veg: 6, water: 3, sweet: 8, junk: 0.01, alc: 0.6, caf: [[7.8, 0.6]], meal: 17.9, light: 60, screen: 0.92, suppl: ["Vitamin D3", "Magnesium"], supplP: 0.9, mob: 0.6, sets: { 0: [["beine", 4], ["tragen", 3]], 2: [["ziehen", 4], ["heben", 3]], 4: [["druecken", 4], ["tragen", 3]], 6: [["heben", 3]] }, zone: { 1: [45, 0], 3: [40, 1], 5: [70, 0] } },
    haus: { name: "Holzhaus am Waldrand", disc: 0.92, help: 0, floors: [["eg", "Haus"], ["og", "Werkstatt"], ["haus", "Vorrat & Technik"], ["garten", "Hof & Garten"]],
      zones: [["eg", "Wohnküche"], ["eg", "Schlafkammer"], ["eg", "Bad"], ["eg", "Ofenecke"], ["og", "Hobelbank"], ["og", "Holzlager"], ["haus", "Vorratskeller"], ["haus", "Solaranlage"], ["garten", "Gemüsebeete"], ["garten", "Hühnerstall"], ["garten", "Obstbäume"]],
      tasks: [[0, "Küche aufräumen", 1, 3, 10], [0, "Dielen fegen", 3, 2, 10], [1, "Bett beziehen", 14, 2, 10], [2, "Bad putzen", 7, 3, 15], [3, "Ofen auskehren", 3, 2, 10, , [10, 4]], [3, "Brennholz holen", 2, 2, 10, , [10, 4]], [4, "Werkbank frei räumen", 4, 2, 10], [4, "Werkzeug schärfen", 21, 1, 30], [5, "Holz stapeln", 14, 2, 45], [6, "Vorräte prüfen und umräumen", 30, 2, 25], [6, "Eingemachtes beschriften", 30, 1, 10], [7, "Solarmodule abkehren", 30, 1, 20], [8, "Beete pflegen", 5, 3, 30, , [3, 10]], [9, "Hühnerstall ausmisten", 7, 3, 20], [9, "Eier einsammeln", 1, 1, 5], [10, "Bäume schneiden", 90, 2, 60, , [11, 3]]] },
    equip: [["haus", "Solaranlage mit Speicher", 14500, "Strom auch dann, wenn im Dorf das Licht ausgeht."], ["haus", "Holzofen mit Backfach", 5200, "Wärme, Brot und Feierabend."], ["fit", "Hobelbank und Handwerkzeug", 3100, "Möbel statt Abos."], ["kueche", "Einkochtöpfe und Räucherofen", 640, "Der Sommer im Glas."]],
    ideas: [["haus", "Gewächshaus", 2600, "Tomaten schon im Mai."], ["mobil", "E-Bike", 2900, "Zehn Kilometer bis zum nächsten Laden."]],
    ba: { name: "Holzhandwerk", ab: "HOL", task: "In der Werkstatt", unit: "Std", step: 0.5, mastery: 2000, prior: 900, day: 3, amt: 3, to: "8ade31d0", r: 6 },
    tour: { day: 16, log: [31, 22, 14, 11, 6] }, raid: ["nachtara", "psiana", "meganie", "bisaflor", "lapras", "gewaldro", "aquana", "relaxo", "suicune", "arktos", "entei", "dragoran"], raidBest: 4, wd: "WWWWLW", weeks: [2, 3, 1, 4, 2, 1],
    gear: { waffe: 0, stiefel: 0, ruestung: 1, ring: 2 }, perks: { goldader: 4, zins: 4, spuersinn: 2, praemie: 3, asket: 3, routine: 1 }, skills: [["sinn", 4]], slot: [1, 0, 0, 0, 0],
    arts: { aKompass: 5, aKiste: 5, aBesen: 3, aKelch: 3, aAtem: 2 }, gold: 63200, shop: [["Neues Hobeleisen", 1800, "Aus Japan."], ["Drei Tage in der Hütte", 2400, "Ohne Empfang."], ["Imkerkurs", 5000, "Der nächste Schritt zur Selbstversorgung."]],
    fast: 1, grow: { "8ade31d0": 5, S1: 7, "6bc7c5ac": 8, fdd59cf2: 4, S2: 9 }
  }
];
