# -*- coding: utf-8 -*-
"""Ce que coûtent les visages vivants des habitants (visages.js) au processeur, ralenti 4 fois (un téléphone modeste) : aucun, 1, 3 visages, tous animés, dans la foule d'un lieu.
  python -X utf8 -u outils/balade/visages_cout.py dogo,iiyama [--port 8142] [--frein 4]
image : toute l'image (le jeu, le calcul du dessin), sans la carte graphique ; visages : M.visages.maj seul. La médiane de 7 passages de 60 images, les trois réglages mêlés."""
import sys, asyncio
from playwright.async_api import async_playwright
sys.stdout.reconfigure(encoding='utf-8'); A = sys.argv[1:]
if not A: sys.exit(__doc__)
opt = lambda n, d: A[A.index(n) + 1] if n in A else d
MESURE = """async () => { const M = balade.monde(), V = M.visages, e = balade.etat, med = (l) => l.sort((a, b) => a - b)[l.length >> 1], R = {};
  // là où l'on voit trois visages à la fois (les gens les plus entourés d'abord, la caméra de huit côtés)
  const autour = (p) => M.passants.filter((q) => Math.hypot(q.etat.x - p.etat.x, q.etat.z - p.etat.z) < 9).length; let n0 = 0, garde = null;
  const poser = ([p, a]) => { const c = p.etat; e.x = c.x + Math.sin(a) * 2.4; e.z = c.z + Math.cos(a) * 2.4; e.y = M.lieu.monde.hauteur(e.x, e.z, c.y); balade.cam.lacet = a; balade.camera.userData.place = false; };
  for (const p of M.passants.filter((q) => q.perso.objet.visible || !q.dedans).sort((a, b) => autour(b) - autour(a)).slice(0, 14)) for (let k = 0; k < 8 && n0 < 3; k++) { const ou = [p, (k * Math.PI) / 4]; poser(ou); for (let i = 0; i < 3; i++) window.__pas(1 / 30, []); const n = V.portes().length; if (n > n0) { n0 = n; garde = ou; } }
  if (garde) poser(garde); for (let i = 0; i < 30; i++) window.__pas(1 / 30, []);
  const maj = V.maj.bind(V); let somme = 0; V.maj = (...a) => { const t = performance.now(); maj(...a); somme += performance.now() - t; };
  const T = { 0: [], 1: [], 3: [] }, F = { 0: [], 1: [], 3: [] }; let portes = 0;
  for (let k = 0; k < 7; k++) for (const n of [0, 1, 3]) { V.combien = n; for (let i = 0; i < 20; i++) window.__pas(1 / 30, []); somme = 0; const t = performance.now();
    for (let i = 0; i < 60; i++) { if (i % 20 === 0) for (const m of V.masques) if (m.g) m.figure.jouer(['rire', 'surprise', 'joie'][(i / 20) % 3], 1); window.__pas(1 / 30, []); }
    T[n].push((performance.now() - t) / 60); F[n].push(somme / 60); if (n === 3) portes = Math.max(portes, V.portes().length); await new Promise((r) => setTimeout(r, 0)); }
  return { portes, image: [0, 1, 3].map((n) => med(T[n])), visages: [0, 1, 3].map((n) => med(F[n])), gens: V.gens.length }; }"""
async def un(nav, lieu):
    c = await nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True); p = await c.new_page(); p.on('pageerror', lambda e: print('ERREUR', lieu, e))
    await p.goto(f"http://localhost:{opt('--port', '8142')}/balade/?lieu={lieu}&perso=garcon&langue=fr&compagnon=kon&style=doux&demo"); await p.wait_for_function('window.__pret === true', timeout=60000)
    # (la scène d'arrivée d'un lieu, sa caméra fixe : on la passe)
    calme = 0
    for _ in range(90):
        if await p.evaluate("() => { for (let i = 0; i < 4; i++) window.__pas(1 / 30, []); return balade.etat.mode === 'jeu' && !balade.monde().cadre; }"):
            calme += 1
            if calme > 5: break
        else: calme = 0; await p.keyboard.press('KeyE')
        await p.wait_for_timeout(30)
    s = await c.new_cdp_session(p); await s.send('Emulation.setCPUThrottlingRate', {'rate': float(opt('--frein', '4'))})
    r = await p.evaluate(MESURE); im, v = r['image'], r['visages']
    print(f"{lieu:12} {r['gens']:3} habitants, {r['portes']} visages à la fois | image : {im[0]:.2f} / {im[1]:.2f} / {im[2]:.2f} ms (0, 1, 3 visages) | visages seuls : {v[0]:.2f} / {v[1]:.2f} / {v[2]:.2f} ms")
    await c.close()
async def tout():
    async with async_playwright() as pw:
        nav = await pw.chromium.launch(channel='msedge', args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        for l in A[0].split(','): await un(nav, l)
        await nav.close()
asyncio.run(tout())
