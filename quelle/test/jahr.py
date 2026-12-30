#!/usr/bin/env python3
"""Jahressimulation der Balance mit den echten App-Funktionen (siehe jahr.js).

  python3 quelle/test/jahr.py --char familienvater --days 365
  python3 quelle/test/jahr.py --backup /pfad/grind-backup.json --out ergebnis.json

Ein Backup enthält persönliche Daten und gehört nicht ins Repository.
"""
import argparse, json, sys, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from grindtest import App

ap = argparse.ArgumentParser()
ap.add_argument("--char", default="familienvater"); ap.add_argument("--backup"); ap.add_argument("--inject", help="zusätzliches JS vor dem Start (z. B. eigenes Profil)")
ap.add_argument("--start", default="2027-01-04T06:00"); ap.add_argument("--days", type=int, default=365)
ap.add_argument("--q", type=float, default=1.0); ap.add_argument("--skip", type=float, default=0.0); ap.add_argument("--grow", type=float, default=8); ap.add_argument("--save", type=float, default=500)
ap.add_argument("--raise_", type=float, default=0.03); ap.add_argument("--haus", type=float, default=45); ap.add_argument("--tier", type=int, default=1); ap.add_argument("--seed", type=int, default=1)
ap.add_argument("--nobuy", action="store_true"); ap.add_argument("--out")
a = ap.parse_args()
inj = pathlib.Path(a.inject).read_text(encoding="utf-8") if a.inject else ""
o = dict(q=a.q, skip=a.skip, grow=a.grow, save=a.save, **{"raise": a.raise_}, haus=a.haus, tier=a.tier, seed=a.seed, buy=not a.nobuy)
with App(char=None if a.backup else a.char, start=a.start, inject=inj) as app:
    if a.backup: app.load_backup(a.backup)
    app.page.add_script_tag(path=str(pathlib.Path(__file__).parent / "jahr.js"))
    app.ev("() => { window.setTimeout = () => 0; }")
    t = time.time()
    for k in range(0, a.days, 14):
        app.page.evaluate("([o, a, b]) => jsRun(o, a, b)", [o, k, min(a.days, k + 14)])
        if k % 56 == 0: print(f"Tag {k:3d} · {time.time() - t:5.0f} s", file=sys.stderr, flush=True)
    r = app.ev("() => jsReport()"); r["opt"] = o; r["char"] = a.backup and "Backup" or a.char; r["errs"] = app.errs[:20]
txt = json.dumps(r, ensure_ascii=False)
if a.out: pathlib.Path(a.out).write_text(txt, encoding="utf-8")
else: print(txt)
