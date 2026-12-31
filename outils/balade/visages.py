# -*- coding: utf-8 -*-
"""Les expressions du voyageur (expressions.js), de près, côte à côte : une planche.
  python -X utf8 outils/balade/visages.py SORTIE.jpg --noms normal,joie,rire [--perso fille,garcon] [--noms a,b] [--angles 0,0.6] [--tenue json] [--dist 1.55] [--larg 300] [--essai dossier]"""
import sys, asyncio, math, json
from pathlib import Path
RACINE = Path(__file__).resolve().parents[2]; sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]
def opt(n, d=None): return A[A.index(n) + 1] if n in A else d
sys.argv = ['refonte', str(Path(A[0]).parent), 'persos', '--port', opt('--port', '8142'), '--lieu', opt('--lieu', 'nagoro')] + (['--tenue', opt('--tenue')] if opt('--tenue') else [])
sys.path.insert(0, str(RACINE / 'outils' / 'balade'))
src = (RACINE / 'outils/balade/refonte.py').read_text(encoding='utf-8')
src = src[:src.index('\nasync def principal') if '\nasync def principal' in src else src.rindex('\nasync def ')]
G = {'__name__': 'x', '__doc__': ''}
exec(compile(src, 'refonte', 'exec'), G)
from PIL import Image
from playwright.async_api import async_playwright
SORTIE = Path(A[0]); ANGLES = [float(x) for x in opt('--angles', '0').split(',')]; DIST = float(opt('--dist', '1.55')); LARG = int(opt('--larg', '300'))
NOMS = opt('--noms', 'normal').split(',')
async def un(nav, perso):
    p = await G['demo'](nav, perso, (520, 520)); ims = []
    await p.evaluate("""() => { const M = balade.monde(), e = balade.etat, r = balade.renard, D = M.lieu.depart, X = D.x + 0.4, Z = D.z + 3; Object.assign(e, { x: X, z: Z, cap: 2.4, vx: 0, vz: 0, vitesse: 0 }); e.y = M.lieu.monde.hauteur(X, Z); M.kon.objet.visible = false; Object.assign(r, { x: X - 5, z: Z + 5 });
      for (const q of M.passants) if (Math.hypot(q.etat.x - X, q.etat.z - Z) < 6) { q.etat.x = 64; q.etat.z = -64; } }""")
    for nom in NOMS:
        for da in ANGLES:
            await p.evaluate("""([nom, da, dist]) => { const M = balade.monde(), e = balade.etat, a = 2.4 + da; window.__visage = nom;
              const V = { x: e.x, y: e.y + 1.07, z: e.z };
              balade.jeu.cadrer({ de: [V.x + Math.sin(a) * dist, V.y + 0.1 * dist, V.z + Math.cos(a) * dist], vers: [V.x, V.y, V.z], champ: 32 });
              if (M.joueur.expression) { M.joueur.expression(nom, { duree: 99, net: true }); window.__pas(0, []); }
              else { window.__pas(0.001, []); M.joueur.visage(nom); for (let i = 0; i < 3; i++) window.__pas(0, []); M.joueur.visage(nom); balade.rendu.render; } }""", [nom, da, DIST])
            f = SORTIE.with_name(f'_{SORTIE.stem}-{perso}-{nom}-{da}.png'); await p.screenshot(path=str(f)); ims.append((f'{nom} {da:g}' if len(ANGLES) > 1 else nom, Image.open(f).convert('RGB'))); f.unlink()
    await p.context.close(); return ims
async def tout():
    async with async_playwright() as pw:
        nav = await pw.chromium.launch(channel='msedge', args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        L = await asyncio.gather(*[un(nav, q) for q in opt('--perso', 'fille,garcon').split(',')])
        await nav.close()
    ims = [i for l in L for i in l]; G['planche'](ims, SORTIE, int(opt('--col', str(min(8, len(L[0]))))), LARG)
asyncio.run(tout())
