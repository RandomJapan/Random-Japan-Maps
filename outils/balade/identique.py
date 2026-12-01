# -*- coding: utf-8 -*-
"""Ce qu'un simple visiteur voit est-il resté le même, au pixel près, après un changement du moteur réservé au mode développeur ?
La balade en ?demo (image par image, rien ne bouge), sans le mode développeur : avec les fichiers du dernier commit (servis à la place
des nouveaux), puis avec les nouveaux ; les mêmes vues de chaque lieu (le départ et deux choses qu'on y regarde), comparées pixel à pixel.
    python -u outils/balade/identique.py dossier [--lieux a,b] [--nuit] [--temoin] [--fichiers site/balade/x.js,site/y.js]
Ce qui diffère n'est pas forcément le rendu : les mouettes, les passants, le compagnon tirent leur place au hasard. --temoin compare le
dernier commit à lui-même : les mêmes vues y diffèrent d'autant. Une vue à 0 pixel prouve que rien n'a changé ; les écarts sont dessinés
dans le dossier. (2026-12-01, le style doux en mode développeur : le style « encre » des visiteurs, inchangé.)"""
import sys, io, re, subprocess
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
def drapeau(n):
    if n in ARGS: ARGS.remove(n); return True
    return False
NUIT, TEMOIN, PORT = drapeau('--nuit'), drapeau('--temoin'), opt('--port', '8123')
DEPOT = Path(__file__).resolve().parents[2]
FICHIERS = (opt('--fichiers') or 'site/balade/balade.js,site/balade/styles.js,site/balade/textures.js,site/modeles3d.js').split(',')
AVANT = {f: subprocess.run(['git', '-C', str(DEPOT), 'show', f'HEAD:{f}'], capture_output=True).stdout for f in FICHIERS}
TOUS = re.findall(r'\w+', re.search(r'const LIEUX = Object\.fromEntries\(Object\.entries\(\{([^}]*)\}', (DEPOT / 'site/balade/balade.js').read_text(encoding='utf-8')).group(1))
choisis = (opt('--lieux') or ','.join(TOUS)).split(',')
if not ARGS: sys.exit(__doc__)
D = Path(ARGS[0]); D.mkdir(parents=True, exist_ok=True)
def servir(corps): return lambda route: route.fulfill(body=corps, content_type='application/javascript')
VUES = """(() => { const L = balade.monde().lieu;
  return [[L.depart.x, L.depart.z, L.depart.cap], ...L.interactions.filter((i) => i.x != null && i.verbe === 'regarder').slice(0, 2).map((i) => [i.x, i.z, 1])]; })()"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    pire, nulles, vues = 0, 0, 0
    for lieu in choisis:
        ims = {}
        for version in ('avant', 'apres'):
            ctx = nav.new_context(viewport={'width': 1280, 'height': 720}); p = ctx.new_page()
            p.on('pageerror', lambda e: print('ERREUR page :', str(e)[:300]))
            if version == 'avant' or TEMOIN:
                for f, corps in AVANT.items(): ctx.route('**/' + f[len('site/'):] + '*', servir(corps))
            url = f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&demo'
            p.goto(url); p.evaluate("localStorage.clear(); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(url)
            p.wait_for_function('window.__pret === true', timeout=180000)
            if NUIT: p.evaluate("balade.jeu.nuit(true); for (let i = 0; i < 240; i++) window.__pas(1 / 60); void 0")
            ims[version] = []
            for (x, z, cap) in p.evaluate(VUES):
                p.evaluate(f"balade.jeu.placer({x}, {z}, {cap}); balade.jeu.cameraDerriere(0); for (let i = 0; i < 4; i++) window.__pas(0); void 0")
                ims[version].append(np.asarray(Image.open(io.BytesIO(p.screenshot())).convert('RGB')).astype(np.int16))
            ctx.close()
        for k, (a, b) in enumerate(zip(ims['avant'], ims['apres'])):
            d = np.abs(a - b).max(axis=2); n = int((d > 0).sum()); pire = max(pire, n); vues += 1; nulles += n == 0
            print(f'{lieu:12s} vue {k} : {n:7d} pixels différents (écart le plus grand {int(d.max())})', flush=True)
            if n: Image.fromarray(np.clip(d * 20, 0, 255).astype(np.uint8)).save(D / f'{lieu}_{k}_ecart.png')
    nav.close()
    print(f'{nulles} vues sur {vues} sans aucun pixel différent ; la pire : {pire} pixels')
