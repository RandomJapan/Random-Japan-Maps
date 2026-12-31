# -*- coding: utf-8 -*-
"""Atelier local de travelling dans la balade 3D : composer un mouvement de caméra, le vérifier, le filmer. Rien n'est ajouté au jeu : l'atelier vit dans une
fenêtre d'Edge ouverte par ce script, et les plans sont de simples fichiers JSON (le format : en tête de travelling.js).

Le site doit tourner en local (python -m http.server 8123 --directory site ; --port pour un autre). Depuis la racine du dépôt :
  python outils/video/balade/travelling.py nagoro                                  l'atelier, sur le plan tout prêt du lieu (travellings/nagoro.json)
  python outils/video/balade/travelling.py nagoro --plan plans-travelling/nagoro-001.json
  python outils/video/balade/travelling.py nagoro --controle                       ce que la caméra frôle, et si ce qu'elle regarde reste visible
  python outils/video/balade/travelling.py nagoro --reperes DOSSIER                cinq cadres du plan, en 16:9 et en 9:16, sur une planche
  python outils/video/balade/travelling.py nagoro --film nagoro.mp4 [--format 9:16] [--fps 30]     le film, sans son, sans texte, sans bouton

Enregistrer dans l'atelier écrit un nouveau fichier dans plans-travelling/ (jamais par-dessus un autre ; ce dossier et les films restent hors de git).
Le film se fait image par image et peut être lent : sa cadence n'est pas celle du jeu. À la fin, les sauts et les scintillements sont comptés.

Pour une vidéo rapide (essayé le 31/12/2026) :
- les plans tout prêts durent 8 s, à allure régulière. Un plan nerveux de 2 à 3 s s'écrit avec "allure": "cles" et un champ large (60 à 70) :
  le modèle est travellings/himeji-rapide.json (sous la porte, puis le donjon ; aucun saut, 1,6 % de points qui scintillent) ;
- le même trajet sous une autre saison, une autre heure ou une autre météo donne des images qui se superposent (--saison automne --heure 17.2 ;
  --saison hiver --meteo neige ; --heure 20.5) : on peut couper de l'une à l'autre sur un temps. Le Pavillon d'or s'y prête bien ;
- les escaliers filmés vite clignotent (Tottori, Isaniwa) : y ralentir, ou regarder plus haut que les marches ;
- une seule fenêtre à la fois sur « python -m http.server » : à deux, il refuse des fichiers et la page ne finit jamais de charger.
"""
from pathlib import Path
from urllib.parse import urlencode
import argparse, base64, io, json, re, shutil, subprocess, sys, tempfile
from playwright.sync_api import Error, sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')
ICI = Path(__file__).resolve().parent
PRETS = ICI / 'travellings'
FORMATS = {'16:9': (1920, 1080), '9:16': (1080, 1920)}
# (ce qui n'est écrit ni dans le plan ni dans la commande)
CONDITIONS = dict(heure=16.5, meteo='clair', graine=7, saison=None, vent=None, qualite='eleve')

def arguments():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('lieu', nargs='?', default='nagoro')
    ap.add_argument('--plan', type=Path, help='Un plan JSON (sinon travellings/<lieu>.json)')
    ap.add_argument('--vierge', action='store_true', help='Partir de la vue du jeu, sans plan')
    ap.add_argument('--port', type=int, default=8123)
    ap.add_argument('--navigateur', help='Chemin de Chrome, Edge ou Chromium')
    ap.add_argument('--format', choices=FORMATS, default='16:9')
    ap.add_argument('--largeur', type=int); ap.add_argument('--hauteur', type=int)
    ap.add_argument('--film', type=Path, help='Nouveau MP4, sans son')
    ap.add_argument('--fps', type=int, choices=[12, 15, 24, 25, 30, 50, 60], default=30)
    ap.add_argument('--vues', type=Path, help='Exporter une image par clé')
    ap.add_argument('--reperes', type=Path, help='Cinq cadres en 16:9 et cinq en 9:16, sur une planche')
    ap.add_argument('--controle', action='store_true', help='Vérifier le chemin, sans filmer')
    ap.add_argument('--rayon', type=float, default=0.3, help='Rayon de la petite boule autour de la caméra, en mètres')
    ap.add_argument('--heure', type=float); ap.add_argument('--meteo', choices='clair nuageux vent bruine averse brume neige'.split())
    ap.add_argument('--graine', type=int); ap.add_argument('--saison', choices='printemps ete automne hiver'.split())
    ap.add_argument('--vent', type=float); ap.add_argument('--qualite', choices='eleve equilibre eco'.split())
    a = ap.parse_args()
    if not re.fullmatch('[a-z0-9_-]+', a.lieu) or not (ICI.parents[2] / 'site' / 'balade' / (a.lieu + '.js')).is_file():
        ap.error('Identifiant de lieu invalide.')
    a.largeur, a.hauteur = a.largeur or FORMATS[a.format][0], a.hauteur or FORMATS[a.format][1]
    if any(v < 160 or v > 4096 or v % 2 for v in (a.largeur, a.hauteur)): ap.error('Hauteur et largeur paires, de 160 à 4096.')
    if a.heure is not None and not 0 <= a.heure < 24: ap.error('Heure de 0 à moins de 24.')
    if a.film and (a.film.exists() or a.film.suffix.lower() != '.mp4'): ap.error('Indiquer un nouveau fichier .mp4.')
    if a.plan is None and not a.vierge and (PRETS / f'{a.lieu}.json').is_file(): a.plan = PRETS / f'{a.lieu}.json'
    a.contenu = json.loads(a.plan.read_text(encoding='utf-8-sig')) if a.plan else None
    ecrites = (a.contenu or {}).get('conditions') or {}
    # (la commande d'abord, puis le plan, puis les réglages habituels)
    a.conditions = {k: next((v for v in (getattr(a, k), ecrites.get(k), d) if v is not None), None) for k, d in CONDITIONS.items()}
    a.editeur = not (a.film or a.vues or a.reperes or a.controle)
    return a

def injection():
    # La même interpolation que les autres films : lue dans plans.js, pas recopiée. Arrêt clair si elle y change de forme.
    chemin = re.search(r'^    chemin\(cles, t\) \{.*?^    \},', (ICI / 'plans.js').read_text(encoding='utf-8'), re.M | re.S)
    if not chemin: raise RuntimeError('Adapter la lecture de chemin(cles, t) au nouveau plans.js.')
    return (ICI / 'travelling.js').read_text(encoding='utf-8').replace('/*CHEMIN*/', chemin[0], 1)

def ouvrir(p, a):
    p.add_init_script("""localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui');
    let g=12345; Math.random=()=> (g=g*16807%2147483647)/2147483647;""")
    q = dict(lieu=a.lieu, style='doux', perso='fille', langue='fr', compagnon='kon', demo=1, rencontre='non', gele='oui', **{k: v for k, v in a.conditions.items() if v is not None})
    try: p.goto(f'http://127.0.0.1:{a.port}/balade/?{urlencode(q)}', wait_until='domcontentloaded')
    except Error: raise SystemExit(f'Le site ne répond pas sur le port {a.port}. Le lancer d’abord : python -m http.server {a.port} --directory site')
    p.wait_for_function('window.__pret === true', timeout=150000)
    try: r = p.evaluate(injection(), dict(plan=a.contenu, lieu=a.lieu, editeur=a.editeur, conditions=a.conditions, rayon=a.rayon))
    except Error as e: raise SystemExit(f'Plan refusé ({a.plan}). ' + str(e).splitlines()[0].replace('Page.evaluate: Error: ', ''))
    print(f"{a.lieu} : {r['duree']} s, {r['cles']} clés, {r['dimensions'][0]} × {r['dimensions'][1]} | " + ', '.join(f'{k} {v}' for k, v in a.conditions.items() if v is not None), flush=True)
    if 'gene' in r: dire_gene(r['gene'])
    return r

def dire_gene(gene):
    for g in gene:
        quand = f"{g['de']:.1f}" + (f" à {g['a']:.1f}" if g['a'] > g['de'] else '')
        print(f"  {'voulu ' if g['voulu'] else 'ALERTE'} {quand} s | {g['sorte']} : {g['quoi']}" + (f", {g['cote']}" if g['cote'] else '') + (f" ({g['d'] * 100:.0f} cm)" if g['sorte'] == 'contact' else ''))
    if not any(not g['voulu'] for g in gene): print('  chemin libre, cible visible' + (' (hors les passages voulus)' if gene else ''))

image = lambda p, t, dt=0: base64.b64decode(p.evaluate('([t, dt]) => window.studioV3.image(t, dt)', [t, dt]))

def reperes(p, a, r):
    """Le premier cadre, trois sur le chemin et le dernier, dans les deux formats."""
    from PIL import Image, ImageDraw
    a.reperes.mkdir(parents=True, exist_ok=True)
    T = [r['duree'] * k / 4 for k in range(5)]
    planche = Image.new('RGB', (5 * 480, 270 + 854), '#111')
    for j, (nom, taille) in enumerate((('16-9', (960, 540)), ('9-16', (540, 960)))):
        p.set_viewport_size(dict(width=taille[0], height=taille[1])); p.wait_for_timeout(400)
        if j: print('  en 9:16'); dire_gene(p.evaluate('() => window.studioV3.controle()'))
        for i, t in enumerate(T):
            im = Image.open(io.BytesIO(image(p, t))).convert('RGB'); im.thumbnail((480, 270) if not j else (480, 854))
            planche.paste(im, (i * 480 + (480 - im.width) // 2, 270 * j))
            ImageDraw.Draw(planche).text((i * 480 + 6, 270 * j + 6), f'{a.lieu} {nom} {t:.1f} s', fill='#ffe08a')
    f = a.reperes / f'{a.lieu}.jpg'; planche.save(f, quality=88); print(' ', f)

class Regard:
    """Compare chaque image à la précédente : un saut (l'image change bien plus que ses voisines), un scintillement (des points qui changent puis reviennent)."""
    def __init__(self): self.g, self.e, self.s = [], [], []
    def voir(self, donnees):
        import numpy as np
        from PIL import Image
        g = np.asarray(Image.open(io.BytesIO(donnees)).convert('L').reduce(4), dtype=np.int16)
        if self.g:
            self.e.append(float(np.abs(g - self.g[-1]).mean()))
            if len(self.g) > 1: self.s.append(float(((np.abs(self.g[-1] - g) > 24) & (np.abs(self.g[-1] - self.g[-2]) > 24) & (np.abs(g - self.g[-2]) < 8)).mean() * 100))
        self.g = (self.g + [g])[-2:]
    def bilan(self, fps):
        import statistics as st
        sauts = [i for i in range(2, len(self.e) - 2) if self.e[i] > 3 * max(0.35, st.median(self.e[max(0, i - 6):i] + self.e[i + 1:i + 7]))]
        print(f"  sauts : {[round((i + 1) / fps, 2) for i in sauts] or 'aucun'} | points qui scintillent : {st.mean(self.s):.2f} % en moyenne, {max(self.s):.2f} % au pire")

def sortir(p, a, r):
    if a.reperes: reperes(p, a, r)
    if a.vues:
        a.vues.mkdir(parents=True, exist_ok=True)
        for i, t in enumerate(r['temps']):
            with (a.vues / f'{a.lieu}-{i + 1:02}.jpg').open('xb') as f: f.write(image(p, t))
    if not a.film: return
    if r['dimensions'] != [a.largeur, a.hauteur]: raise RuntimeError('Résolution interne différente. Vérifier le réglage de qualité.')
    ff = shutil.which('ffmpeg')
    if not ff:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
    a.film.parent.mkdir(parents=True, exist_ok=True)
    n, regard = max(2, round(a.fps * r['duree']) + 1), Regard()
    with tempfile.TemporaryDirectory(dir=a.film.parent, prefix='prise-') as tmp:
        stage = Path(tmp) / 'rush.mp4'
        proc = subprocess.Popen([ff, '-v', 'error', '-f', 'image2pipe', '-framerate', str(a.fps), '-c:v', 'mjpeg', '-i', '-', '-an', '-c:v', 'libx264',
                                 '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(stage)], stdin=subprocess.PIPE)
        try:
            avant = p.evaluate('() => window.balade.rendu.getPixelRatio()')
            for i in range(n):
                d = image(p, i * r['duree'] / (n - 1), 1 / a.fps if i else 0)
                proc.stdin.write(d); regard.voir(d)
                if i % (a.fps * 2) == 0: print(f'  image {i + 1} / {n}', flush=True)
            proc.stdin.close()
            if proc.wait(): raise RuntimeError('Encodage interrompu')
            if p.evaluate('() => window.balade.rendu.getPixelRatio()') != avant: print('  ALERTE : la finesse de l’image a changé pendant le film')
            with stage.open('rb') as src, a.film.open('xb') as dest: shutil.copyfileobj(src, dest)
        finally:
            if proc.poll() is None: proc.kill(); proc.wait()
    print(f'{a.film} : {n} images'); regard.bilan(a.fps)

def attendre(p, tour):
    """Jusqu'à la fermeture de la fenêtre. Ce que demande un bouton se fait ici, pas pendant l'appel de la page : Playwright s'y bloquerait."""
    try:
        while not p.is_closed(): tour(); p.wait_for_timeout(120)
    except Error:
        if not p.is_closed(): raise

def main():
    a = arguments()
    navigateur = dict(executable_path=a.navigateur) if a.navigateur else (dict(channel='msedge') if sys.platform == 'win32' else {})
    with sync_playwright() as pw:
        b = pw.chromium.launch(**navigateur, headless=not a.editeur, args=['--ignore-gpu-blocklist'] + (['--enable-gpu', '--use-angle=d3d11'] if sys.platform == 'win32' else []))
        try:
            # (l'atelier : la même forme d'image, à la taille d'une fenêtre ; 1290 de large, ou 860 de haut)
            def taille(l, h):
                k = min(1, 1290 / l if l > h else 860 / h) if a.editeur else 1
                return dict(width=round(l * k), height=round(h * k))
            p = b.new_page(viewport=taille(a.largeur, a.hauteur), device_scale_factor=1)
            p.on('pageerror', lambda e: print('Erreur de la page', e))
            def sauvegarde(d):
                # Le navigateur de travail est éphémère : c'est Python qui écrit le plan, toujours dans un nouveau fichier.
                dest = Path.cwd() / 'plans-travelling'; dest.mkdir(exist_ok=True)
                for n in range(1, 10000):
                    f = dest / f'{a.lieu}-{n:03}.json'
                    try:
                        with f.open('x', encoding='utf-8') as fp: json.dump(d, fp, ensure_ascii=False, indent=1, allow_nan=False)
                        print('Plan enregistré dans', f, flush=True); return f'plans-travelling/{f.name}'
                    except FileExistsError: continue
                raise RuntimeError('Ranger les prises existantes')
            demandes = []
            def tour():
                while demandes: p.set_viewport_size(taille(*FORMATS['9:16' if demandes.pop(0) == 'portrait' else '16:9']))
            if a.editeur:
                p.expose_function('sauverPlanV3', sauvegarde)
                p.expose_function('formatV3', lambda f: demandes.append(f))
            r = ouvrir(p, a)
            if a.editeur: print('Fermer la fenêtre pour quitter.', flush=True); attendre(p, tour)
            else: sortir(p, a, r)
        finally: b.close()
if __name__ == '__main__': main()
