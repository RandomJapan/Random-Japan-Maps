# -*- coding: utf-8 -*-
"""Ce qu'un simple visiteur voit est-il resté le même, au pixel près, après un changement du moteur réservé au mode développeur ?
La balade en ?demo (image par image, rien ne bouge), sans le mode développeur : avec les fichiers du dernier commit (servis à la place
des nouveaux), puis avec les nouveaux ; les mêmes vues de chaque lieu (le départ et deux choses qu'on y regarde), comparées pixel à pixel.
    python -u outils/balade/identique.py dossier [--lieux a,b] [--nuit] [--temoin] [--fichiers site/balade/x.js,site/y.js]
Ce qui diffère n'est pas forcément le rendu : les mouettes, les passants, le compagnon tirent leur place au hasard. --temoin compare le
dernier commit à lui-même : les mêmes vues y diffèrent d'autant. Une vue à 0 pixel prouve que rien n'a changé ; les écarts sont dessinés
dans le dossier. --port-avant 8143 : la version « avant » est servie sur ce port-là (un site entier, page comprise), au lieu d'être tirée de git. (2026-12-01, le style doux en mode développeur : le style « encre » des visiteurs, inchangé.)"""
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
NUIT, TEMOIN, PORT = drapeau('--nuit'), drapeau('--temoin'), opt('--port', '8123'); PORT_AVANT = opt('--port-avant')
DEPOT = Path(__file__).resolve().parents[2]
# (par défaut : tous les .js du site changés depuis le dernier commit)
import os
REF = os.environ.get('REF', 'HEAD')  # (la version « avant » : le dernier commit, ou celui que donne la variable REF)
CHANGES = [f for f in subprocess.run(['git', '-C', str(DEPOT), 'diff', '--name-only', REF, '--', 'site'], capture_output=True, text=True).stdout.split() if f.endswith('.js')]
FICHIERS = (opt('--fichiers') or ','.join(CHANGES) or 'site/balade/balade.js').split(',')
# (2026-12-22 : le même tirage au sort des deux côtés, dans l'ordre où le jeu le demande : les oiseaux, les passants sont aux mêmes places)
GRAINE = """(() => { const tirage = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Math.random = tirage(20261222); window.__noms = tirage(1); })()"""
# (three.js tire au sort le nom de chaque objet : à part, sinon un objet de plus déplacerait tous les oiseaux)
def noms_a_part(route):
    r = route.fetch(); t = r.text(); k = t.index('function generateUUID('); route.fulfill(response=r, body=t[:k] + t[k:k + 900].replace('Math.random()', '__noms()') + t[k + 900:])
AVANT = {f: subprocess.run(['git', '-C', str(DEPOT), 'show', f'{REF}:{f}'], capture_output=True).stdout for f in FICHIERS}
ESSAI = re.findall(r'\w+', re.search(r'const EN_ESSAI = \[([^\]]*)\]', (DEPOT / 'site/balade/balade.js').read_text(encoding='utf-8')).group(1))
TOUS = [l for l in re.findall(r'^  (\w+): \{', (DEPOT / 'site/balade/lieux-infos.js').read_text(encoding='utf-8'), re.M) if l not in ESSAI]  # (les lieux publics)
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
            ctx = nav.new_context(viewport={'width': 1280, 'height': 720}); ctx.add_init_script(GRAINE); ctx.route('**/three.core.js*', noms_a_part); p = ctx.new_page()
            p.on('pageerror', lambda e: print('ERREUR page :', str(e)[:300]))
            p.on('crash', lambda _, v=version, l=lieu: print(f'PLANTAGE du navigateur : {l}, version « {v} »', flush=True))
            if (version == 'avant' or TEMOIN) and not PORT_AVANT:
                for f, corps in AVANT.items(): ctx.route('**/' + f[len('site/'):] + '*', servir(corps))
            url = f'http://localhost:{PORT_AVANT if version == "avant" and PORT_AVANT else PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&demo' + os.environ.get('SUITE', '') + (os.environ.get('SUITE_APRES', '') if version == 'apres' else '')  # (SUITE='&style=doux' : la même comparaison dans le style doux ; SUITE_APRES : pour la seconde version seulement)
            p.goto(url); p.evaluate("localStorage.clear(); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(url)
            for essai in range(4):  # (un chargement resté bloqué, deux outils lancés en même temps : on recharge)
                try: p.wait_for_function('window.__pret === true', timeout=40000); break
                except Exception:
                    if essai == 3: raise
                    p.goto(url)
            p.add_style_tag(content='body > :not(canvas):not(:has(canvas)) { visibility: hidden !important; }'); p.evaluate('document.fonts.ready.then(() => 0)')  # (le décor seul : un ruban qui passe ne compte pas)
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
            if n:  # (et l'endroit, avant à gauche, après à droite, agrandi quatre fois)
                ys, xs = np.nonzero(d > 0); y, x = int(np.median(ys)), int(np.median(xs)); bout = [Image.fromarray(q[max(0, y - 60):y + 60, max(0, x - 80):x + 80].astype(np.uint8)) for q in (a, b)]
                W = Image.new('RGB', (bout[0].width * 8 + 8, bout[0].height * 4)); [W.paste(q.resize((q.width * 4, q.height * 4), Image.NEAREST), (i * (q.width * 4 + 8), 0)) for i, q in enumerate(bout)]; W.save(D / f'{lieu}_{k}_zoom.png')
    nav.close()
    print(f'{nulles} vues sur {vues} sans aucun pixel différent ; la pire : {pire} pixels')
