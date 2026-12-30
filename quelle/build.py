import pathlib
src = pathlib.Path("src")
head = (src/"01_head.html").read_text(encoding="utf-8")
body = (src/"00_body.html").read_text(encoding="utf-8")
js = "\n".join((src/f).read_text(encoding="utf-8") for f in ["02_core.js","03_store.js","03b_daily.js","03c_rebase.js","03e_training.js","03f_reward.js","03g_health.js","03h_ordnung.js","03i_history.js","03j_idle.js","03k_rank.js","03l_backup.js","03m_system.js","03n_kredit.js","03o_ausstattung.js","03p_tore.js","03q_fokus.js","03r_turnier.js","03s_fasten.js","03t_waffen.js","03u_bonus.js","03v_skill.js","03w_sim.js","03x_muskel.js","03y_arena.js","03z_formen.js","03zb_wochenduell.js","03zc_raid.js","03zd_arenatab.js","03ze_charaktere.js","03zf_vorschau.js","04_views.js","05_views2.js","06_sheets.js","07_app.js"])
js = js.replace("boot();", 'document.querySelectorAll(".ti").forEach(s => s.outerHTML = ICON[s.dataset.icon]);\nboot();')
html = head + body + "<script>\n" + js + "\n</script>\n</body>\n</html>\n"
pathlib.Path("dist/index.html").write_text(html, encoding="utf-8")
print(len(html.encode()), "bytes")
