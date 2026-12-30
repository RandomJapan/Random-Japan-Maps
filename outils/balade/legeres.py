# -*- coding: utf-8 -*-
"""Les versions légères (niveaux.js, V4.1) se voient-elles ? À chaque endroit du chemin de parcours.py, la même image avec et sans elles, dans la même page, au même instant.
    python -X utf8 -u outils/balade/legeres.py DOSSIER --lieux beppu,gokayama [--palier 6] [--parts 0.04,0.35,0.7] [--port 8142] [--heure 9] [--seuil 1.5]
Dit la part de points qui changent (plus de 12 sur 255) et l'écart moyen, et range dans DOSSIER une planche par endroit : sans, avec, l'écart × 4. --seuil : un autre écart permis, en pixels."""
import io, re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
if not A or A[0].startswith('-'): sys.exit(__doc__)
D = Path(A[0]); D.mkdir(parents=True, exist_ok=True)
PALIER, PARTS, SEUIL = int(opt('--palier', '6')), [float(v) for v in opt('--parts', '0.04,0.35,0.7').split(',')], opt('--seuil')
CHEMIN = re.search(r'CHEMIN = """(.*?)"""', (Path(__file__).parent / 'parcours.py').read_text(encoding='utf-8'), re.S).group(1)
PRET = """async (pal) => { const q = await import('./qualite.js'); window.SEUIL = q.PALIERS[pal].ecart; Object.assign(q.PALIERS[0], q.PALIERS[pal]); balade.paliers.choisir('eleve');
 const N = balade.monde().niveaux, vrai = N.choisir; N.choisir = (c, d, h, s) => vrai(c, d, h, window.FORCE ?? s); }"""
ALLER = """(u) => { const pts = (CHEMIN)().pts, aller = pts.slice(0, Math.ceil(pts.length / 2)), m = balade.monde().lieu.monde, e = balade.etat; let y = e.y; const i = Math.min(aller.length - 8, Math.max(2, Math.floor(aller.length * u))), [x, z] = aller[i], [vx, vz] = aller[i + 6];
 for (let k = 0; k <= i; k++) y = m.hauteur(aller[k][0], aller[k][1], y + 0.4); Object.assign(e, { x, z, y, vx: 0, vz: 0, cap: Math.atan2(vx - x, vz - z) }); balade.cam.lacet = e.cap + Math.PI; balade.camera.userData.place = false; for (let k = 0; k < 40; k++) window.__pas(1 / 60); }""".replace('CHEMIN', CHEMIN)
def un(lieu):
    L = []
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        p = nav.new_context(viewport={'width': 412, 'height': 780}, device_scale_factor=2.625, is_mobile=True, has_touch=True).new_page()
        u = f"http://localhost:{opt('--port', '8142')}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&chantier=oui&heure={opt('--heure', '9')}&meteo=clair&graine=7&gele=oui"
        p.goto(u); p.evaluate("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(u); p.wait_for_function('window.__pret === true', timeout=60000)
        p.wait_for_function('window.chantier ? chantier.tranquille.then(() => new Promise((r) => setTimeout(r, 400, true))) : true', timeout=60000); p.evaluate(PRET, PALIER)
        p.add_style_tag(content='body > :not(canvas):not(:has(canvas)) { visibility: hidden !important; }')
        photo = lambda f: (p.evaluate(f"window.FORCE = {f}; for (let i = 0; i < 3; i++) window.__pas(0); void 0"), Image.open(io.BytesIO(p.screenshot())).convert('RGB'))[1]
        for u in PARTS:
            p.evaluate(ALLER, u); sans, sans2, avec = photo('0'), photo('0'), photo(SEUIL or 'undefined')
            a, b, t = (np.asarray(i).astype(int) for i in (sans, avec, sans2)); e = np.abs(a - b).max(axis=2); bruit = np.abs(a - t).max(axis=2)
            L.append(f'{lieu:12s} part {u} : {100 * (e > 12).mean():5.2f} % des points changent, écart moyen {e.mean():.2f} (témoin {bruit.mean():.2f})')
            w, h = sans.size; planche = Image.new('RGB', (w * 3, h)); planche.paste(sans, (0, 0)); planche.paste(avec, (w, 0)); planche.paste(Image.fromarray(np.clip(e * 4, 0, 255).astype('uint8')), (2 * w, 0)); planche.save(D / f'{lieu}_p{PALIER}_{u}.png')
        nav.close()
    return L
with ThreadPoolExecutor(3) as ex:
    for L in ex.map(un, opt('--lieux', 'beppu').split(',')): print('\n'.join(L), flush=True)
