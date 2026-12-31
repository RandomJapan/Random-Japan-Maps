# -*- coding: utf-8 -*-
"""Le visage du voyageur pendant le jeu (manger, prier, courir, la pluie, la nuit…), image après image, le nom de son expression sur chacune.
  python -X utf8 outils/balade/visages_moments.py SORTIE.jpg --scenes manger,prier --perso fille [--lieu nagoro] [--pas 0.35] [--duree 6]"""
import sys, asyncio, time
from pathlib import Path
RACINE = Path(__file__).resolve().parents[2]; sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]
def opt(n, d=None): return A[A.index(n) + 1] if n in A else d
sys.argv = ['refonte', str(Path(A[0]).parent), 'persos', '--port', opt('--port', '8142'), '--lieu', opt('--lieu', 'nagoro')] + (['--tenue', opt('--tenue')] if opt('--tenue') else [])
sys.path.insert(0, str(RACINE / 'outils' / 'balade'))
src = (RACINE / 'outils/balade/refonte.py').read_text(encoding='utf-8')
src = src[:src.index('\nasync def principal') if '\nasync def principal' in src else src.rindex('\nasync def ')]
G = {'__name__': 'x', '__doc__': ''}; exec(compile(src, 'refonte', 'exec'), G)
from PIL import Image
from playwright.async_api import async_playwright
import io
SORTIE = Path(A[0]); PAS = float(opt('--pas', '0.35')); DUREE = float(opt('--duree', '6')); LARG = int(opt('--larg', '230')); ZOOM = float(opt('--zoom', '1'))
W, H = [int(v) for v in opt('--taille', '420x900').split('x')]
SC = {
 'manger': "balade.jeu.manger('%s')" % opt('--plat', 'dango'), 'prier': "balade.jeu.prier()", 'temple': "balade.jeu.prier({ sorte: 'temple' })", 'trouver': "balade.jeu.trouver('koban')",
 'course': None, 'danse': "balade.commencerDanse()", 'dire': "balade.jeu.dire(['Bonjour ! Quelle belle journée !', 'Tu viens de loin ?', 'Ah… je vois.'])", 'marche': None, 'arret': None,
 'pluie': "balade.vie.forcer({ meteo: 'averse', heure: 14 })", 'hiver': "balade.changerSaison('hiver'); balade.vie.forcer({ saison: 'hiver', meteo: 'neige', heure: 14 })", 'vent': "balade.vie.forcer({ vent: 1, heure: 15 })", 'nuit': "balade.vie.forcer({ heure: 22 })",
 'peur': "balade.jeu.expression('peur', 3)",
}
async def scene(nav, nom, perso):
    p = await G['demo'](nav, perso, (W, H)); ims = []
    await p.evaluate("""() => { const M = balade.monde(), e = balade.etat, r = balade.renard, D = M.lieu.depart, X = D.x + 0.4, Z = D.z + 3; Object.assign(e, { x: X, z: Z, cap: 2.4, vx: 0, vz: 0, vitesse: 0 }); e.y = M.lieu.monde.hauteur(X, Z); Object.assign(r, { x: X - 1, z: Z + 1 });
      for (const q of M.passants) if (Math.hypot(q.etat.x - X, q.etat.z - Z) < 6) { q.etat.x = 64; q.etat.z = -64; } for (let i = 0; i < 20; i++) window.__pas(1 / 30, []); }""")
    if SC[nom]: await p.evaluate("(() => { " + SC[nom] + "; })()")
    t = 0; k = 0; touches = "['ArrowUp', 'ShiftLeft']" if nom == 'course' else "['ArrowUp']" if nom == 'marche' else '[]'
    while t < DUREE:
        await p.evaluate(("""async ([n, touches]) => { for (let i = 0; i < n; i++) { window.__pas(1 / 30, touches); await new Promise((r) => setTimeout(r, VITE)); } }""").replace("VITE", opt("--vite", "24")), [max(1, round(PAS * 30)), eval(touches)]); t += PAS; k += 1
        if nom in ('course', 'marche', 'arret', 'dire', 'pluie', 'hiver', 'vent', 'nuit'): await p.evaluate("() => { Object.assign(balade.cam, { lacet: balade.etat.cap + 0.3, distance: 2.6, tangage: 0.1 }); balade.camera.userData.place = false; window.__pas(0, []); }")
        q = await p.evaluate("""() => { const M = balade.monde(), o = M.joueur.objet, v = balade.camera.position.clone(); o.updateWorldMatrix(true, true); let t = null; o.traverse((m) => { if (m.geometry?.boundingSphere && m.geometry.boundingSphere.radius === 0.3 && m.material === m.material && m.castShadow === false && m.geometry.index?.count > 800 && !t) t = m; });
          v.set(0, 0.25, 0.1).applyMatrix4(t.matrixWorld); const d = v.distanceTo(balade.camera.position); v.project(balade.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, r: 0.62 / d / Math.tan(balade.camera.fov * Math.PI / 360) * innerHeight / 2, n: M.joueur.visageDuMoment }; }""")
        im = Image.open(io.BytesIO(await p.screenshot())).convert('RGB'); r = q['r'] * ZOOM
        im = im.crop((int(q['x'] - r), int(q['y'] - r), int(q['x'] + r), int(q['y'] + r))).resize((LARG * 2, LARG * 2), Image.LANCZOS)
        ims.append((f"{nom} {t:.1f} {q['n']}", im))
    await p.context.close(); return ims
async def tout():
    async with async_playwright() as pw:
        nav = await pw.chromium.launch(channel='msedge', args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        noms = opt('--scenes', 'manger').split(','); L = []
        for i in range(0, len(noms), 2): L += await asyncio.gather(*[scene(nav, n, opt('--perso', 'fille') if (i + j) % 2 == 0 else opt('--perso2', 'garcon')) for j, n in enumerate(noms[i:i + 2])])
        await nav.close()
    G['planche']([i for l in L for i in l], SORTIE, int(opt('--col', '9')), LARG)
asyncio.run(tout())
