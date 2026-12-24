# -*- coding: utf-8 -*-
"""Les ombres du soleil jugées contre une image de référence (la même vue, une carte d'ombres de 8192 points) : combien de points sont sombres à tort (une surface qui
se zèbre de sa propre ombre, un toit entier à l'ombre) et combien ont perdu leur ombre (une ombre décollée, trop floue). La balade V3, 2026-12-24.
    python -X utf8 outils/balade/biais_ombres.py [--port 8123] [--dossier D] [--scenes 0,3] [--planches] [--style encre [--avant 8140]]
Pour chaque scène, en Économie (512 points, 24 m) et en Élevé (2048 points, 42 m) : le réglage du jeu (« jeu »), et celui de la V2 (« V2 » : le même nombre partout, du mauvais
côté quand la profondeur est inversée). --planches : la référence et les deux images côte à côte, dans D.
--style encre (celui des visiteurs, la V3.1) : la carte d'un téléphone (1024 points) et celle d'un ordinateur (2048), 42 m ; « avant » : la même vue servie par une autre
version du site (--avant PORT). Ce style n'a pas d'heure (le soleil du lieu) et sa carte d'ombres suit le voyageur : on le place dans la vue, à 8 m au plus. Les dernières
colonnes : le grain (la part des surfaces éclairées que la carte d'ombres raye finement, en deçà du seuil des deux premières) ; la part de l'image à l'ombre : à zéro, la scène ne prouve rien. Une matière qui ne se compile pas arrête tout (sa vue, vide, servirait de référence)."""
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
ENCRE, AVANT = opt('--style') == 'encre', opt('--avant')
QUALITES, AUTRE = (('tel', 'ordi') if ENCRE else ('eco', 'eleve')), 'avant' if ENCRE else 'V2'
SEL = [int(k) for k in opt('--scenes').split(',')] if opt('--scenes') else list(range(len(SCENES)))
# (la règle du jeu : appliquerQualite, balade.js ; à garder pareille)
POSE = """([c, q, sorte]) => { const M = balade.monde(), o = M.soleil.shadow, h = M.lieu.monde.hauteur(c[2][0], c[2][2]), portee = q === 'eco' ? 24 : 42, vraie = { eco: 512, eleve: 2048, tel: 1024, ordi: 2048 }[q], encre = q === 'tel' || q === 'ordi'; // (tel, ordi : --style encre)
  const taille = sorte === 'ref' ? 8192 : vraie, point = 2 * portee / taille, sens = balade.rendu.capabilities.reversedDepthBuffer ? 1 : -1;
  Object.assign(o.camera, { left: -portee, right: portee, top: portee, bottom: -portee }); o.camera.updateProjectionMatrix();
  if (o.mapSize.x !== taille) { o.mapSize.setScalar(taille); o.map?.dispose(); o.map = null; }
  M.soleil.castShadow = sorte !== 'nue';
  const vieux = sorte === 'V2' || sorte === 'avant';
  o.bias = vieux ? -0.0005 : sens * (sorte === 'ref' ? 0.015 : 0.02) / 299;
  o.normalBias = vieux ? 0.05 : sorte === 'ref' ? 0.008 : point * Math.min(1, 0.4 + 6.5 * point);
  if (encre) { const e = balade.etat, dx = c[3][0] - c[2][0], dz = c[3][2] - c[2][2], part = Math.min(1, 8 / Math.hypot(dx, dz));
    e.x = c[2][0] + dx * part; e.z = c[2][2] + dz * part; e.y = M.lieu.monde.hauteur(e.x, e.z); }
  balade.jeu.cadrer({ de: [c[2][0], h + c[2][1], c[2][2]], vers: [c[3][0], h + c[3][1], c[3][2]], champ: c[4], entier: true });
  for (let i = 0; i < 2; i++) window.__pas(0, []); }"""
gris = lambda i: np.asarray(i.convert('L'), dtype=np.int16)
large = lambda m: np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3))) > 127  # (un défaut de plus d'un point de large)
def grain(vue, nue, ref):
    """Les fines rayures sur ce qui est au soleil, loin du bord des ombres : ce que l'ombre change à l'image, moins sa moyenne alentour."""
    tour = lambda m: np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(15))) > 127
    d, ombre = vue - nue, ref - nue < -10
    clair = ~ombre & ~(tour(ombre) & tour(~ombre))
    autour = np.asarray(Image.fromarray(np.clip(d + 128, 0, 255).astype('uint8')).filter(ImageFilter.MedianFilter(7)), dtype=np.int16) - 128
    return (abs(d - autour) > 2)[clair].mean() * 100 if clair.any() else 0.0
def une(k):
    c, r = SCENES[k], {}
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        def ouvrir(port):
            p = nav.new_context(viewport={'width': 1120, 'height': 630}).new_page()
            p.on('pageerror', lambda e: print('ERREUR', c[0], str(e)[:300], flush=True))
            p.on('console', lambda m: FAUTES.append(f'{c[0]} : {m.text[:300]}') if m.type == 'error' and 'Shader' in m.text else None)
            p.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')")
            p.goto(f'http://localhost:{port}/balade/?lieu={c[0]}&perso=fille&langue=fr&compagnon=kon&style={"encre" if ENCRE else "doux"}&demo&heure={c[1]}&meteo=clair&saison=printemps&graine=7&vent=0.2&rencontre=non&gele=oui&qualite=eleve')
            p.wait_for_function('window.__pret === true', timeout=90000)
            p.add_style_tag(content='body > :not(canvas):not(:has(canvas)) { visibility: hidden !important; }')
            p.evaluate('() => balade.jeu.cacherVoyageur(true)')
            return p
        p = ouvrir(PORT); pages = {AUTRE: ouvrir(AVANT)} if ENCRE and AVANT else {}
        for q in QUALITES:
            vues = {}
            for s in ('ref', 'nue', AUTRE, 'jeu'):
                w = pages.get(s, p); w.evaluate(POSE, [c, q, s]); vues[s] = Image.open(io.BytesIO(w.screenshot())).convert('RGB')
            r[q, 'part'] = large(gris(vues['nue']) - gris(vues['ref']) > 14).mean() * 100
            for s in (AUTRE, 'jeu'):
                d = gris(vues[s]) - gris(vues['ref']); r[q, s] = [large(d < -14).mean() * 100, large(d > 14).mean() * 100, grain(gris(vues[s]), gris(vues['nue']), gris(vues['ref']))]
            if '--planches' in A:
                D.mkdir(parents=True, exist_ok=True); P = Image.new('RGB', (1120 * 3, 630))
                for i, s in enumerate(('ref', AUTRE, 'jeu')): P.paste(vues[s], (1120 * i, 0))
                P.save(D / f'{k:02d}-{c[0]}-{c[1]}-{q}.jpg', quality=88)
        nav.close()
    return k, r
t0, FAUTES = time.time(), []
with ThreadPoolExecutor(4) as ex: R = dict(ex.map(une, SEL))
if FAUTES: sys.exit('Une matière ne se compile pas, la mesure ne vaut rien : ' + FAUTES[0])
for q in QUALITES:
    print(f'\n{q} : % de l’image sombre à tort / sans son ombre / grain{"":4}{AUTRE:27}{"jeu":23}à l’ombre')
    for k in SEL + [None]:
        v = {s: (R[k][q, s] if k is not None else [sum(R[j][q, s][i] for j in SEL) / len(SEL) for i in (0, 1, 2)]) for s in (AUTRE, 'jeu')}
        print(f"{SCENES[k][0] + ' ' + str(SCENES[k][1]) + ' h' if k is not None else 'MOYENNE':46}" + ''.join(f'{v[s][0]:7.2f} / {v[s][1]:5.2f} / {v[s][2]:5.2f}    ' for s in (AUTRE, 'jeu')) + (f"{R[k][q, 'part']:6.1f}" if k is not None else ''))
print(f'\n{time.time() - t0:.0f} s', D if '--planches' in A else '')
