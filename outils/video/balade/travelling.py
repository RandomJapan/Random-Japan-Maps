"""Atelier local de travelling. Depuis la racine du dépôt, après avoir lancé le serveur de site/.
python outils/video/balade/travelling.py nagoro
python outils/video/balade/travelling.py nagoro --film pont.mp4 --fps 30 --largeur 1280 --hauteur 720
Les plans personnels sont de simples fichiers JSON. Aucun fichier du jeu n'est modifié.
"""
from pathlib import Path
from urllib.parse import urlencode
import argparse, base64, json, os, re, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
ICI = Path(__file__).resolve().parent
def arguments():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('lieu', nargs='?', default='nagoro')
    ap.add_argument('--plan', type=Path)
    ap.add_argument('--port', type=int, default=8123)
    ap.add_argument('--navigateur', help='Chemin de Chrome, Edge ou Chromium')
    ap.add_argument('--largeur', type=int, default=1280)
    ap.add_argument('--hauteur', type=int, default=720)
    ap.add_argument('--film', type=Path, help='Nouveau MP4, sans son')
    ap.add_argument('--fps', type=int, choices=[12, 15, 24, 25, 30, 50, 60], default=30)
    ap.add_argument('--vues', type=Path, help='Exporter une vue de contrôle par clé')
    ap.add_argument('--heure', type=float, default=16.5)
    ap.add_argument('--meteo', default='clair', choices='clair nuageux vent bruine averse brume neige'.split())
    ap.add_argument('--graine', type=int, default=7)
    a = ap.parse_args()
    if not re.fullmatch('[a-z0-9_-]+',a.lieu) or not (ICI.parents[2]/'site'/'balade'/(a.lieu+'.js')).is_file():
        ap.error('Identifiant de lieu invalide.')
    if any(v < 160 or v > 4096 or v % 2 for v in (a.largeur,a.hauteur)) or not 0 <= a.heure < 24:
        ap.error('Hauteur et largeur paires, 160 à 4096. Heure de 0 à moins de 24.')
    if a.film and (a.film.exists() or a.film.suffix.lower() != '.mp4'):
        ap.error('Indiquer un nouveau fichier .mp4.')
    return a
def injection():
    # Même interpolation que les anciens films. Arrêt explicite si plans.js change de signature.
    plans = (ICI/'plans.js').read_text(encoding='utf-8')
    chemin = re.search(r'^    chemin\(cles, t\) \{.*?^    \},', plans, re.M | re.S)
    if not chemin: raise RuntimeError('Adapter la lecture de chemin(cles, t) au nouveau plans.js.')
    return (ICI/'travelling.js').read_text(encoding='utf-8').replace('/*CHEMIN*/',chemin[0],1)
def ouvrir(p,a):
    p.add_init_script("""localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui');
    let g=12345; Math.random=()=> (g=g*16807%2147483647)/2147483647;""")
    q = urlencode(dict(lieu=a.lieu,style='doux',perso='fille',langue='fr',compagnon='kon',demo=1,
                       heure=a.heure,meteo=a.meteo,graine=a.graine,rencontre='non'))
    p.goto(f'http://127.0.0.1:{a.port}/balade/?{q}',wait_until='domcontentloaded')
    p.wait_for_function('window.__pret === true', timeout=150000)
    plan = json.loads(a.plan.read_text(encoding='utf-8-sig')) if a.plan else None
    r = p.evaluate(injection(),dict(plan=plan,lieu=a.lieu,editeur=not(a.film or a.vues)))
    print('Plan',a.lieu, r['duree'],'s |',r['dimensions'], 'px |',r['cles'],'clés',flush=True)
    if r['blocs']: print('Vérifier la caméra, proche d’un volume ou du terrain aux secondes', r['blocs'])
    return r
def sortir(p,a,r):
    if a.vues:
        a.vues.mkdir(parents=True,exist_ok=True)
        for i,t in enumerate(r['temps']):
            path = a.vues/f'{a.lieu}-{i+1:02}.jpg'
            data = p.evaluate('t => window.studioV3.image(t,0)',t)
            with path.open('xb') as f: f.write(base64.b64decode(data))
    if not a.film: return
    if r['dimensions'] != [a.largeur,a.hauteur]:
        raise RuntimeError('Résolution interne différente. Vérifier le réglage de qualité.')
    ff = shutil.which('ffmpeg')
    if not ff:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
    a.film.parent.mkdir(parents=True,exist_ok=True)
    n = max(2, round(a.fps * r['duree']))
    with tempfile.TemporaryDirectory(dir=a.film.parent,prefix='prise-') as tmp:
        stage = Path(tmp)/'rush.mp4'
        cmd = [ff,'-v','error','-f','image2pipe','-framerate',str(a.fps),'-c:v','mjpeg','-i','-',
               '-an','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(stage)]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        try:
            for i in range(n):
                t = i*r['duree']/(n-1)
                data = p.evaluate('arg => window.studioV3.image(...arg)',[t,1/a.fps if i else 0])
                proc.stdin.write(base64.b64decode(data))
                if i%a.fps == 0: print('Image',i+1,'/',n,flush=True)
            proc.stdin.close()
            if proc.wait(): raise RuntimeError('Encodage interrompu')
            with stage.open('rb') as src, a.film.open('xb') as dest: shutil.copyfileobj(src,dest)
        finally:
            if proc.poll() is None: proc.kill();proc.wait()
    print(a.film, n, 'images')
def main():
    a = arguments()
    browser = dict(executable_path=a.navigateur) if a.navigateur else (dict(channel='msedge') if sys.platform=='win32' else {})
    with sync_playwright() as pw:
        b = pw.chromium.launch(**browser,headless=bool(a.film or a.vues))
        try:
            p = b.new_page(viewport=dict(width=a.largeur,height=a.hauteur),device_scale_factor=1)
            p.on('pageerror',lambda e: print('Erreur de la page',e))
            def sauvegarde(d):
                # Le navigateur de travail est éphémère. Le plan est sauvegardé par Python.
                dest = Path.cwd() / 'plans-travelling'
                dest.mkdir(exist_ok=True)
                for k in range(1,10000):
                    f=dest/f'{a.lieu}-{k:03}.json'
                    try:
                        with f.open('x',encoding='utf-8') as fp:
                            json.dump(d,fp,ensure_ascii=False,indent=2,allow_nan=False)
                        print('Plan enregistré dans',f,flush=True)
                        return f.name
                    except FileExistsError: continue
                raise RuntimeError('Ranger les prises existantes')
            if not (a.film or a.vues): p.expose_function('sauverPlanV3',sauvegarde)
            r=ouvrir(p,a)
            if a.film or a.vues: sortir(p,a,r)
            else:
                print('Fermer la fenêtre pour quitter.',flush=True)
                p.wait_for_event('close',timeout=0)
        finally:
            b.close()
if __name__ == '__main__': main()
