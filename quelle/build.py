# Baut ../index.html aus den Teilen in src/. Aufruf: python3 quelle/build.py
import pathlib
here = pathlib.Path(__file__).resolve().parent
src = here / "src"
head = (src/"01_head.html").read_text(encoding="utf-8")
body = (src/"00_body.html").read_text(encoding="utf-8")
js = "\n".join((src/f).read_text(encoding="utf-8") for f in ["02_core.js","03_store.js","03b_daily.js","03c_rebase.js","04_views.js","05_views2.js","06_sheets.js","07_app.js"])
js = js.replace("boot();", 'document.querySelectorAll(".ti").forEach(s => s.outerHTML = ICON[s.dataset.icon]);\nboot();')
html = head + body + "<script>\n" + js + "\n</script>\n</body>\n</html>\n"
(here.parent / "index.html").write_text(html, encoding="utf-8")
print(len(html.encode()), "bytes")
