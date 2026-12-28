# -*- coding: utf-8 -*-
"""Quand le téléphone reprend la carte graphique (reprise.js, V4.1) : l'image est coupée exprès (WEBGL_lose_context) en pleine promenade ; la page doit se rouvrir toute seule, le
voyageur à la même place, sans refaire les présentations. Coupée deux fois de suite : le mot « Ton appareil ne peut pas… », avec le chemin de la carte. Et le monde garde sa vitesse sous 20 images par seconde (style doux).
    python -X utf8 -u outils/balade/image_perdue.py [--port 8123] [--lieu tsubosaka]          (une minute)"""
import sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
LIEU = opt('--lieu', 'tsubosaka'); bon = True
def dire(ok, quoi):
    global bon; bon &= bool(ok); print('ok ' if ok else 'NON', quoi, flush=True)
COUPER = "() => { const g = balade.rendu.getContext(); window.__marque = 1; g.getExtension('WEBGL_lose_context').loseContext(); }"
OU = "() => ({ x: balade.etat.x, z: balade.etat.z, y: balade.etat.y, cap: balade.etat.cap, mode: balade.etat.mode })"
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'])
    for style in ('doux', 'encre'):
        ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True); ctx.add_init_script(f"localStorage.setItem('modeDev', '{'oui' if style == 'doux' else 'non'}'); localStorage.setItem('baladePerso', 'fille'); localStorage.setItem('baladeCompagnon', 'kon')")
        p = ctx.new_page(); fautes = []; p.on('pageerror', lambda e: fautes.append(str(e)))
        p.goto(f"http://localhost:{opt('--port', '8123')}/balade/?lieu={LIEU}&langue=fr&compagnon=kon&style={style}"); p.wait_for_function('window.__pret === true', timeout=60000)
        # en promenade, à douze mètres du départ
        for _ in range(40):
            if p.evaluate("balade.etat.mode") == 'jeu': break
            p.keyboard.press('Enter'); p.wait_for_timeout(250)
        p.keyboard.down('KeyW'); p.wait_for_timeout(5000); p.keyboard.up('KeyW'); p.wait_for_timeout(500); a = p.evaluate(OU)
        p.evaluate(COUPER); p.wait_for_function('!window.__marque && window.__pret === true', timeout=60000); p.wait_for_timeout(500); b = p.evaluate(OU)
        d = ((a['x'] - b['x']) ** 2 + (a['z'] - b['z']) ** 2 + (a['y'] - b['y']) ** 2) ** 0.5
        dire(d < 0.6 and b['mode'] == 'jeu', f"{style} : l'image coupée, la page rouverte, le voyageur à {d:.2f} m d'où il était, mode « {b['mode']} »")
        p.evaluate(COUPER); p.wait_for_timeout(1500)
        dire('ne peut pas' in p.inner_text('.chargement'), f"{style} : coupée une seconde fois : « {p.inner_text('.chargement')[:80]!r} »")
        dire(not fautes, f'{style} : aucune erreur {fautes[:2]}'); ctx.close()
        # la vitesse du monde, une image toutes les 90 ms (la boucle est ralentie, pas l'ordinateur)
        ctx = nav.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True); ctx.add_init_script(f"localStorage.setItem('modeDev', '{'oui' if style == 'doux' else 'non'}'); localStorage.setItem('baladePerso', 'fille'); window.__lent = 0; const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => window.__lent ? setTimeout(() => f(performance.now()), window.__lent) : raf(f)")
        p = ctx.new_page(); p.goto(f"http://localhost:{opt('--port', '8123')}/balade/?lieu={LIEU}&langue=fr&compagnon=kon&style={style}"); p.wait_for_function('window.__pret === true', timeout=60000)
        for _ in range(40):
            if p.evaluate("balade.etat.mode") == 'jeu': break
            p.keyboard.press('Enter'); p.wait_for_timeout(250)
        V = []
        for lent in (0, 90):
            p.evaluate("(l) => { window.__lent = l; }", lent); p.wait_for_timeout(300); p.keyboard.down('KeyW'); p.wait_for_timeout(1200)
            V.append(p.evaluate("() => new Promise((r) => { const e = balade.etat, a = [e.x, e.z], t = performance.now(); setTimeout(() => r(Math.hypot(e.x - a[0], e.z - a[1]) / (performance.now() - t) * 1000), 1500); })")); p.keyboard.up('KeyW'); p.wait_for_timeout(300)
        r = V[1] / max(V[0], 1e-6); dire(r > 0.85 if style == 'doux' else r < 0.75, f"{style} : à 11 images par seconde, le voyageur avance à {100 * r:.0f} % de sa vitesse ({V[0]:.2f} puis {V[1]:.2f} m/s)"); ctx.close()
    nav.close()
print('tout va bien' if bon else 'À CORRIGER')
