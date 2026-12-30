"""Gemeinsame Hilfen für die Tests: startet die gebaute App (quelle/dist/index.html) in einem Browser mit eigener, gestellter Uhr.
Braucht: pip install playwright && playwright install chromium"""
import json, pathlib, re
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist" / "index.html"
URL = "https://grind.test/index.html"   # https: sonst fehlen crypto.subtle und Passkeys (Sperre, 03zh)
CLOCK = """(() => { const RD = Date; let clk = %s; const real0 = performance.now();
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(FD.now()); } static now() { return Math.round(window.__clkFix ? clk : clk + performance.now() - real0); } }
  window.Date = FD; window.__clk = t => { clk = t; window.__clkFix = true; }; })();"""


class App:
    """with App(char="student") as a: a.ev("() => model().level")
    char: Beispiel-Charakter der Vorschau, None = eigener (leerer) Stand. inject: JS, das direkt vor boot() läuft."""

    def __init__(self, char="familienvater", start="2027-01-13T10:00", inject="", size=(390, 844), dark=True, ls=None):
        self.char, self.start, self.inject, self.size, self.dark, self.ls = char, start, inject, size, dark, ls or {}
        self.errs = []

    def __enter__(self):
        self.pw = sync_playwright().start(); self.browser = self.pw.chromium.launch()
        self.ctx = self.browser.new_context(viewport={"width": self.size[0], "height": self.size[1]}, service_workers="block", timezone_id="Europe/Berlin", locale="de-DE",
                                            color_scheme="dark" if self.dark else "light", has_touch=True)
        self.page = self.ctx.new_page(); self.page.set_default_timeout(600000)
        self.page.on("pageerror", lambda e: self.errs.append("Fehler: " + str(e)[:400]))
        self.page.on("console", lambda m: self.errs.append("Konsole: " + m.text[:400]) if m.type == "error" and "404" not in m.text else None)
        html = DIST.read_text(encoding="utf-8")
        # Stille catch-Blöcke melden sich im Test: Was die App sonst verschluckt, landet in window.__still
        html = re.sub(r"catch \((\w+)\) \{\s*\}", r"catch (\1) { (window.__still = window.__still || []).push(String((\1 && \1.stack) || \1).split('\\n').slice(0, 3).map(z => z.trim().replace(/\\(?http.*/, '')).join(' < ')); }", html)
        if self.inject: i = html.rindex("\nboot();"); html = html[:i] + "\n" + self.inject + html[i:]
        self.page.route("**/*", lambda r: r.fulfill(status=200, content_type="text/html; charset=utf-8", body=html) if r.request.url.startswith(URL) else r.fulfill(status=404, body=""))
        from datetime import datetime
        from zoneinfo import ZoneInfo
        ms = int(datetime.fromisoformat(self.start).replace(tzinfo=ZoneInfo("Europe/Berlin")).timestamp() * 1000)
        self.ctx.add_init_script(CLOCK % ms)
        ls = dict(self.ls)
        if self.char: ls["grind.preview.v1"] = self.char
        if ls: self.ctx.add_init_script("try { if (!sessionStorage.getItem('gt')) { sessionStorage.setItem('gt', '1'); const L = %s; for (const k in L) localStorage.setItem(k, L[k]); } } catch (e) {}" % json.dumps(ls))
        self.page.goto(URL); self.page.wait_for_function("typeof render === 'function' && document.querySelector('#view').innerHTML.length > 0")
        return self

    def __exit__(self, *a):
        self.browser.close(); self.pw.stop()

    def ev(self, js, arg=None):
        return self.page.evaluate(js, arg)

    def load_backup(self, path):
        obj = json.loads(pathlib.Path(path).read_text(encoding="utf-8")); self.ev("o => { restoreBackup(o); render(); }", obj)

    def silent(self):
        """Verschluckte Fehler. Bekannt und harmlos: Form vor dem ersten Turnier (Aufbau der Vorschau), Teilen-Abbruch."""
        L = self.ev("() => window.__still || []"); return sorted({x for x in L if not ("reading 'start'" in x and "tourWDays" in x)})

    def shot(self, path, full=False):
        self.page.screenshot(path=str(path), full_page=full)
