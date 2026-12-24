# -*- coding: utf-8 -*-
"""Le scintillement d'une vue quand la caméra glisse très lentement de côté (3 mm par image) : les pixels qui changent puis reviennent
(A → B → A) d'une image à la suivante. La balade en ?demo, image par image (window.__pas(0) : ni vent, ni eau, ni passants, seule la caméra
bouge) : le compte est le même d'une fois sur l'autre, on peut comparer deux réglages au pixel près. Une carte de chaleur par vue (en rouge,
les pixels qui scintillent) dans le dossier.
    python -u outils/balade/scintille.py dossier --lieu gokayama [--images 24] [--pas 0.003] --config "encre=style=encre" --config "doux=style=doux" VUE...
VUE : nom=x,z,cap (le voyageur posé là, la caméra du jeu derrière lui, puis elle glisse), ou nom=ex,ey,ez:x,y,z (l'œil et ce qu'il regarde, en
mètres du monde : une face signalée par coplanaires.py ; le voyageur est posé à l'écart, sous l'œil) ; --config nom=paramètres de l'adresse.
(2026-12-01, le style doux : sans l'ombre au creux, avec elle, et le style « encre », dans les mêmes vues.)"""
import sys, io
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
def opt(n, d=None):
    if n in ARGS:
        i = ARGS.index(n); v = ARGS[i + 1]; del ARGS[i:i + 2]; return v
    return d
def opts(n):
    r = []
    while n in ARGS:
        i = ARGS.index(n); r.append(ARGS[i + 1]); del ARGS[i:i + 2]
    return r
LIEU, NB, PAS, PORT = opt('--lieu') or sys.exit(__doc__), int(opt('--images', '24')), float(opt('--pas', '0.003')), opt('--port', '8123')
CONFIGS = [c.split('=', 1) for c in opts('--config')] or [['tel quel', '']]
if len(ARGS) < 2: sys.exit(__doc__)
D = Path(ARGS[0]); D.mkdir(parents=True, exist_ok=True); VUES = ARGS[1:]
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for nomc, params in CONFIGS:
        ctx = nav.new_context(viewport={'width': 1280, 'height': 720}); p = ctx.new_page()
        p.on('pageerror', lambda e: print('ERREUR page :', str(e)[:300]))
        url = f'http://localhost:{PORT}/balade/?lieu={LIEU}&perso=fille&langue=fr&compagnon=kon&demo' + ('&' + params if params else '')
        p.goto(url); p.evaluate("localStorage.clear(); localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(url)
        p.wait_for_function('window.__pret === true', timeout=180000)
        p.add_style_tag(content='.aide, .rappel-compagnon, .bulle-action, .dialogue { display: none !important; }')
        for v in VUES:
            nom, spec = v.split('='); oeil = None
            if ':' in spec: oeil, cible = [[float(t) for t in q.split(',')] for q in spec.split(':')]; x, z, cap = oeil[0], oeil[2], 0
            else: x, z, cap = [float(t) for t in spec.split(',')]
            p.evaluate(f"balade.jeu.cadrer(null); balade.jeu.placer({x}, {z}, {cap}); balade.jeu.cameraDerriere(0); for (let i = 0; i < 40; i++) window.__pas(1 / 60); void 0")
            if oeil: p.evaluate(f"balade.jeu.cacherVoyageur(true); balade.jeu.cadrer({{ de: {oeil}, vers: {cible}, champ: 45, entier: true }}); window.__pas(0); window.__pas(0); void 0")
            c = p.evaluate("""(() => { const c = balade.camera, d = new (c.position.constructor)(); c.getWorldDirection(d); const r = d.clone().cross(c.up).normalize();
              return { p: c.position.toArray(), d: d.toArray(), r: r.toArray(), champ: c.fov }; })()""")
            ims = []
            for k in range(NB):
                de = [c['p'][i] + c['r'][i] * PAS * k for i in range(3)]; vers = [de[i] + c['d'][i] * 20 for i in range(3)]
                p.evaluate(f"balade.jeu.cadrer({{ de: {de}, vers: {vers}, champ: {c['champ']} }}); window.__pas(0); window.__pas(0); void 0")
                ims.append(np.asarray(Image.open(io.BytesIO(p.screenshot())).convert('RGB')).astype(np.int16))
            A = np.stack(ims)
            d1 = np.abs(A[1:-1] - A[:-2]).max(axis=3); d2 = np.abs(A[2:] - A[1:-1]).max(axis=3); d3 = np.abs(A[2:] - A[:-2]).max(axis=3)
            scint = (d1 > 14) & (d2 > 14) & (d3 < 7)
            compte = scint.sum(axis=0)
            print(f'{LIEU} {nom:12s} {nomc:14s} : {int(scint.sum()):7d} scintillements en {NB} images, {int((compte > 0).sum()):6d} pixels touchés, {int((compte > 2).sum()):5d} plus de deux fois', flush=True)
            base = (A[0] * 0.35).astype(np.uint8); base[..., 0] = np.maximum(base[..., 0], np.clip(compte * 60, 0, 255).astype(np.uint8))
            Image.fromarray(base).save(D / f'{LIEU}_{nom}_{nomc}.png')
        ctx.close()
    nav.close()
