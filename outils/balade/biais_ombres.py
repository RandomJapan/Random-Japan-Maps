# -*- coding: utf-8 -*-
"""Les ombres du soleil jugées contre une image de référence (la même vue, une carte d'ombres de 8192 points) : combien de points sont sombres à tort (une surface qui
se zèbre de sa propre ombre, un toit entier à l'ombre) et combien ont perdu leur ombre (une ombre décollée, trop floue). La balade V3, 2026-12-24.
    python -X utf8 outils/balade/biais_ombres.py [--port 8123] [--dossier D] [--scenes 0,3] [--planches]
Pour chaque scène, en Économie (512 points, 24 m) et en Élevé (2048 points, 42 m) : le réglage du jeu (« jeu »), et celui de la V2 (« V2 » : le même nombre partout, du mauvais
côté quand la profondeur est inversée). --planches : la référence et les deux images côte à côte, dans D."""
import io, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]
opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
PORT, D = opt('--port', '8123'), Path(opt('--dossier') or tempfile.mkdtemp())
# lieu, heure, de et vers (x, hauteur au-dessus du sol sous « de », z), champ
SCENES = [('himeji', 16.95, (0, 1.5, 38.5), (0, 0.3, 28), 50), ('himeji', 12, (0, 1.5, 38.5), (0, 0.3, 28), 50), ('himeji', 17.4, (-2.2, 1.5, 13.6), (-2, 2.2, 0), 50),
          ('gokayama', 16.95, (27, 6, -40), (24, 3, -16), 50), ('beppu', 16.95, (20, 9, 14), (30, 2, 2), 50), ('dogo', 17.3, (-30, 1.6, 4), (-18, 3, -4), 55),
          ('nagoro', 17.3, (-36, 2.4, 6), (-54, 1.8, 6), 46), ('nagoro', 12, (14, 7, -24), (12, 3, -40), 50), ('isaniwa', 16.95, (3, 1.6, 0), (12, 2.5, 0), 50),
          ('motonosumi', 16.95, (2, 1.8, 20), (0, 2, 4), 50), ('udo', 16.95, (-88, 1.8, 2), (-70, 2, 1), 50), ('tsubosaka', 16.95, (-60, 2, -30), (-44, 4, -34), 50)]
SEL = [int(k) for k in opt('--scenes').split(',')] if opt('--scenes') else list(range(len(SCENES)))
# (la règle du jeu : appliquerQualite, balade.js ; à garder pareille)
POSE = """([c, q, sorte]) => { const M = balade.monde(), o = M.soleil.shadow, h = M.lieu.monde.hauteur(c[2][0], c[2][2]), portee = q === 'eco' ? 24 : 42, vraie = q === 'eco' ? 512 : 2048;
  const taille = sorte === 'ref' ? 8192 : vraie, point = 2 * portee / taille, sens = balade.rendu.capabilities.reversedDepthBuffer ? 1 : -1;
  Object.assign(o.camera, { left: -portee, right: portee, top: portee, bottom: -portee }); o.camera.updateProjectionMatrix();
  if (o.mapSize.x !== taille) { o.mapSize.setScalar(taille); o.map?.dispose(); o.map = null; }
  o.bias = sorte === 'V2' ? -0.0005 : sens * (sorte === 'ref' ? 0.015 : 0.02) / 299;
  o.normalBias = sorte === 'V2' ? 0.05 : sorte === 'ref' ? 0.008 : point * Math.min(1, 0.4 + 6.5 * point);
  balade.jeu.cadrer({ de: [c[2][0], h + c[2][1], c[2][2]], vers: [c[3][0], h + c[3][1], c[3][2]], champ: c[4], entier: true });
  for (let i = 0; i < 2; i++) window.__pas(0, []); }"""
gris = lambda i: np.asarray(i.convert('L'), dtype=np.int16)
large = lambda m: np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3))) > 127  # (un défaut de plus d'un point de large)
def une(k):
    c, r = SCENES[k], {}
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        p = nav.new_context(viewport={'width': 1120, 'height': 630}).new_page()
        p.on('pageerror', lambda e: print('ERREUR', c[0], str(e)[:300], flush=True))
        p.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')")
        p.goto(f'http://localhost:{PORT}/balade/?lieu={c[0]}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&heure={c[1]}&meteo=clair&saison=printemps&graine=7&vent=0.2&rencontre=non&gele=oui&qualite=eleve')
        p.wait_for_function('window.__pret === true', timeout=90000)
        p.add_style_tag(content='body > :not(canvas):not(:has(canvas)) { visibility: hidden !important; }')
        p.evaluate('() => balade.jeu.cacherVoyageur(true)')
        for q in ('eco', 'eleve'):
            vues = {}
            for s in ('ref', 'V2', 'jeu'):
                p.evaluate(POSE, [c, q, s]); vues[s] = Image.open(io.BytesIO(p.screenshot())).convert('RGB')
            for s in ('V2', 'jeu'):
                d = gris(vues[s]) - gris(vues['ref']); r[q, s] = [large(d < -14).mean() * 100, large(d > 14).mean() * 100]
            if '--planches' in A:
                D.mkdir(parents=True, exist_ok=True); P = Image.new('RGB', (1120 * 3, 630))
                for i, s in enumerate(('ref', 'V2', 'jeu')): P.paste(vues[s], (1120 * i, 0))
                P.save(D / f'{k:02d}-{c[0]}-{c[1]}-{q}.jpg', quality=88)
        nav.close()
    return k, r
t0 = time.time()
with ThreadPoolExecutor(4) as ex: R = dict(ex.map(une, SEL))
for q in ('eco', 'eleve'):
    print(f'\n{q} : % de l’image sombre à tort / sans son ombre{"":10}V2{"":18}jeu')
    for k in SEL + [None]:
        v = {s: (R[k][q, s] if k is not None else [sum(R[j][q, s][i] for j in SEL) / len(SEL) for i in (0, 1)]) for s in ('V2', 'jeu')}
        print(f"{SCENES[k][0] + ' ' + str(SCENES[k][1]) + ' h' if k is not None else 'MOYENNE':46}" + ''.join(f'{v[s][0]:7.2f} / {v[s][1]:5.2f}     ' for s in ('V2', 'jeu')))
print(f'\n{time.time() - t0:.0f} s', D if '--planches' in A else '')
