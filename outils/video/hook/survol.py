"""Le hook satellite d'un lieu : 2,7 s qui partent du haut du Japon et plongent jusqu'au lieu, d'après ses seules coordonnées.

Le propriétaire le faisait à la main dans Google Earth Studio, pour chaque vidéo ; il a demandé le 22/12/2026 que son Outil
Prépa TikTok le fasse tout seul. Google n'ouvre pas ses vues satellite et 3D aux comptes européens (Map Tiles API, depuis le
08/07/2025) : ici, les images sont libres, sans compte ni clé.
  - de très haut : Blue Marble (NASA) ;
  - la région : Landsat 8, publié par le GSI (国土地理院, l'institut géographique du Japon) ;
  - de près : les photos aériennes du GSI (zoom 18, environ 50 cm par pixel), agrandies autour du lieu par Real-ESRGAN ;
  - le relief : Mapterhorn (le même que la carte).
Le GSI demande qu'on le cite et qu'on dise que l'image est retouchée. Rien n'est écrit dans la vidéo (le propriétaire, 22/12/2026 :
« Enlève la ») : le crédit va dans la description du post, l'outil de préparation le met dans infos.txt. --credit l'écrit à l'image.
Sentinel-2 cloudless (EOX) est écarté : payant pour un usage commercial.

    python outils/video/hook/survol.py --lieux demandes.json          (l'Outil Prépa : [{nom, lat, lng, sortie}])
    python outils/video/hook/survol.py "Nom" 33.811 130.932 sortie.mp4
Options : --duree 2.7 --zoom 19.7 --incline 46 --cap 0 --realesrgan CHEMIN --ffmpeg CHEMIN --cache DOSSIER --images 12 (un essai : une planche)
"""
import argparse
import io
import json
import math
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ICI = Path(__file__).resolve().parent
LARGEUR, HAUTEUR, IPS = 1080, 1920, 30
BORD = 110  # la page est plus grande que la vidéo : MapLibre oublie parfois une rangée de tuiles au bord quand le relief est branché
CREDIT = 'Imagery: GSI Japan (edited), Landsat 8, NASA'
SOURCES = {
    'terre': 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
    'landsat': 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
    'photo': 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
    'relief': 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
}
TYPES = {'.jpg': 'image/jpeg', '.webp': 'image/webp'}
MER = (0.19, 0.38, 0.60)  # le bleu de la mer de Blue Marble, une fois éclaircie
AUTOUR = 2  # tuiles de zoom 18 agrandies de chaque côté du lieu (5 × 5, environ 600 m)


def tuile(lat, lng, z):
    n = 2 ** z
    r = math.radians(lat)
    return (lng + 180) / 360 * n, (1 - math.asinh(math.tan(r)) / math.pi) / 2 * n


def coin(x, y, z):
    n = 2 ** z
    return x / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))


class Images:
    """Les tuiles, gardées sur le disque, et leur étalonnage : chaque région a été photographiée un autre jour, avec une autre
    brume ; sans lui, l'image change de couleur d'un coup au milieu du plongeon."""

    def __init__(self, cache, lat, lng):
        self.cache, self.lat, self.lng = Path(cache), lat, lng
        self.verrous, self.verrou = {}, threading.Lock()
        self.net, self.mers, self.sols = {}, {}, {}
        self.reglages, self.foret = {}, np.array((0.17, 0.25, 0.15), np.float32)
        self.etalonner()

    def brute(self, nom, z, x, y):
        """Le fichier d'une tuile (None : elle n'existe pas, en pleine mer ou hors du Japon)."""
        f = self.cache / nom / str(z) / str(x) / f'{y}.bin'
        with self.verrou:
            v = self.verrous.setdefault(f, threading.Lock())
        with v:
            if f.exists():
                return f.read_bytes() or None
            octets = b''
            for essai in range(3):
                try:
                    q = urllib.request.Request(SOURCES[nom].format(z=z, x=x, y=y), headers={'User-Agent': 'survol/1.0'})
                    with urllib.request.urlopen(q, timeout=20) as r:
                        octets = r.read()
                    break
                except urllib.error.HTTPError as e:
                    if e.code in (400, 404):
                        break
                    time.sleep(0.6 * (essai + 1))
                except OSError:
                    time.sleep(0.6 * (essai + 1))
            else:
                return None  # le réseau : on ne le retient pas
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(octets)
            return octets or None

    def pixels(self, nom, z, x, y):
        o = self.brute(nom, z, x, y)
        return None if o is None else np.asarray(Image.open(io.BytesIO(o)).convert('RGB'), np.float32) / 255

    def mosaique(self, nom, z, autour):
        x, y = (int(v) for v in tuile(self.lat, self.lng, z))
        cases = [(i, j) for j in range(-autour, autour + 1) for i in range(-autour, autour + 1)]
        with ThreadPoolExecutor(8) as ex:
            tuiles = list(ex.map(lambda c: self.pixels(nom, z, x + c[0], y + c[1]), cases))
        n = 2 * autour + 1
        im, plein = np.zeros((n * 256, n * 256, 3), np.float32), np.zeros((n * 256, n * 256), bool)
        for (i, j), t in zip(cases, tuiles):
            if t is not None:
                a, b = (j + autour) * 256, (i + autour) * 256
                im[a:a + 256, b:b + 256], plein[a:a + 256, b:b + 256] = t, True
        return im, plein, (x - autour, y - autour)

    def etalonner(self):
        """Les photos aériennes : la brume enlevée (le point noir de chaque couleur), une lumière moyenne constante, des couleurs
        un peu plus franches. Landsat est ensuite rapproché de ces couleurs-là."""
        im, plein, (x0, y0) = self.mosaique('photo', 15, 2)
        mer = np.block([[self.large(15, x0 + i, y0 + j) for i in range(5)] for j in range(5)])
        terre = plein & (mer < 0.3) & (im.sum(-1) > 0.03)  # sans la mer ni les bords noirs des photos
        vus = im[terre] if terre.sum() > 4000 else im[plein]
        if len(vus):
            noir = np.percentile(vus, 0.6, axis=0) * 0.85
            noir = 0.45 * noir + 0.55 * noir.min()  # surtout le même pour les trois couleurs : sinon une forêt vire au turquoise
            blanc = np.maximum(np.percentile(vus, 99.6, axis=0), noir + 0.35)
            blanc = 0.35 * blanc + 0.65 * blanc.max()
            t = np.clip((vus - noir) / (blanc - noir), 0, 1)
            moyenne = float(np.clip(t.mean(), 0.05, 0.9))
            gamma = float(np.clip(math.log(0.37) / math.log(moyenne), 0.55, 1.25))
            self.reglages['photo'] = (noir, blanc, gamma, 1.22)
            loin, pl, _ = self.mosaique('landsat', 13, 1)
            pres, pp, _ = self.mosaique('photo', 14, 2)
            if pl.any() and pp.any():
                a, b = loin[pl], self.appliquer('photo', pres[pp])
                a, b = a[a.min(-1) < 0.42], b[b.min(-1) < 0.62]  # sans la neige ni les nuages
                if len(a) > 2000 and len(b) > 2000:
                    self.reglages['landsat'] = (a.mean(0), a.std(0), b.mean(0), b.std(0))
                    self.foret = np.median(self.appliquer('landsat', a), axis=0)

    def appliquer(self, nom, t):
        if nom == 'terre':  # plus clair : Blue Marble est très sombre à côté des deux autres
            t = np.clip(t, 0, 1) ** 0.76
            g = t.mean(-1, keepdims=True)
            return np.clip(g + (t - g) * 0.94 + np.array([0.01, 0.01, 0.02], np.float32), 0, 1)
        r = self.reglages.get(nom)
        if r is None:
            return t
        if nom == 'photo':
            noir, blanc, gamma, sat = r
            t = np.clip((t - noir) / (blanc - noir), 0, 1) ** gamma
            g = t.mean(-1, keepdims=True)
            return np.clip(g + (t - g) * sat, 0, 1).astype(np.float32)
        ma, sa, mb, sb = r
        vers = (t - ma) * np.clip(sb / np.maximum(sa, 0.02), 0.7, 1.5) + mb
        t = np.clip(0.4 * t + 0.6 * vers, 0, 1)
        # les forêts de Landsat tirent sur le bleu-vert : leur bleu est ramené sous leur vert (les villes, claires, ne changent pas)
        plafond = 0.3 * t[..., 0] + 0.58 * t[..., 1]
        sombre = np.clip((0.5 - t.mean(-1)) / 0.2, 0, 1)
        t[..., 2] += (np.minimum(t[..., 2], plafond) - t[..., 2]) * 0.8 * sombre
        return t.astype(np.float32)

    def servie(self, nom, z, x, y):
        if nom == 'net':
            return self.net.get((z, x, y))
        if nom == 'relief':
            return self.brute(nom, z, x, y)
        t = self.prete(nom, z, x, y)
        return None if t is None else jpg(t)

    def prete(self, nom, z, x, y):
        """Une tuile étalonnée. Les photos commencent au zoom 14 : celles du 13 sont faites avec, pour quitter Landsat plus tôt."""
        if nom == 'photo' and z == 13:
            quarts = [(i, j, self.prete('photo', 14, 2 * x + i, 2 * y + j)) for i in (0, 1) for j in (0, 1)]
            if all(q is None for _, _, q in quarts):
                return None
            t = self.prete('landsat', 13, x, y)
            t = np.broadcast_to(np.array(MER, np.float32), (256, 256, 3)).copy() if t is None else t.copy()
            for i, j, q in quarts:
                if q is not None:
                    t[j * 128:j * 128 + 128, i * 128:i * 128 + 128] = q.reshape(128, 2, 128, 2, 3).mean((1, 3))
            return t
        brut = self.pixels(nom, z, x, y)
        if brut is None:
            return None
        t = self.appliquer(nom, brut)
        if nom == 'terre':
            return t
        if nom == 'landsat':
            t = self.sans_neige(t, brut, z, x, y)
        return self.mer_unie(t, z, x, y)

    def sol(self, z, x, y):
        """La hauteur du sol d'une tuile de relief (512 × 512, en mètres ; None : pas de tuile, c'est le large)."""
        cle = ('sol', z, x, y)
        with self.verrou:
            v = self.verrous.setdefault(cle, threading.Lock())
        with v:
            if cle not in self.sols:
                o = self.brute('relief', z, x, y)
                if o is not None:
                    t = np.asarray(Image.open(io.BytesIO(o)).convert('RGB').resize((512, 512), Image.NEAREST), np.float32)
                    o = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
                self.sols[cle] = o
        return self.sols[cle]

    @staticmethod
    def morceau(image, k, x, y):
        """La part d'une tuile (x, y) dans une image de sa tuile parente, k zooms plus haut, en 256 × 256."""
        c = image.width / 2 ** k
        i, j = (x - (x >> k << k)) * c, (y - (y >> k << k)) * c
        return np.asarray(image.resize((256, 256), Image.BILINEAR, box=(i, j, i + c, j + c)), np.float32)

    def large(self, z, x, y):
        """Où est la mer dans cette tuile, de 0 (la terre et le bord de l'eau) à 1 (le large), d'après le relief (0 m, ou pas de
        tuile). Près des côtes (environ 250 m), l'eau garde ses vraies couleurs : le bleu uni arrive en fondu."""
        k = max(0, z - 12)
        cle = (z - k, x >> k, y >> k)
        with self.verrou:
            v = self.verrous.setdefault(cle, threading.Lock())
        with v:
            if cle not in self.mers:
                zr, xr, yr = cle
                eau = np.full((1536, 1536), 255, np.uint8)  # avec les huit voisines : sinon le flou s'arrête net au bord de la tuile
                for i in range(3):
                    for j in range(3):
                        haut = self.sol(zr, xr + i - 1, yr + j - 1)
                        if haut is not None:
                            eau[j * 512:j * 512 + 512, i * 512:i * 512 + 512] = (haut <= 0.05) * 255
                flou = {12: 11, 11: 6, 10: 3}.get(zr, 1.5)
                m = np.asarray(Image.fromarray(eau[448:1088, 448:1088]).filter(ImageFilter.GaussianBlur(flou)), np.float32)[64:576, 64:576] / 255
                self.mers[cle] = Image.fromarray((np.clip((m - 0.55) / 0.42, 0, 1) * 255).astype(np.uint8))
        return self.morceau(self.mers[cle], k, x, y) / 255

    def sans_neige(self, t, brut, z, x, y):
        """Landsat : une image d'hiver à côté d'une image d'été fait une grande plaque blanche aux bords droits (Asahidake). En
        montagne (au-dessus de 200 m), le blanc prend le vert des forêts d'à côté, avec les ombres du relief. Les photos
        aériennes, juste après, montrent la vraie neige des sommets."""
        blanc = np.clip((brut.min(-1) - 0.40) / 0.22, 0, 1)
        if blanc.max() <= 0:
            return t
        k = max(0, z - 12)
        haut = self.sol(z - k, x >> k, y >> k)
        if haut is None:
            return t
        haut = self.morceau(Image.fromarray(haut), k, x, y)
        blanc = blanc * np.clip((haut - 150) / 150, 0, 1)
        blanc = np.asarray(Image.fromarray((blanc * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255
        pente = np.diff(haut, axis=1, append=haut[:, -1:]) + np.diff(haut, axis=0, append=haut[-1:])  # éclairé du nord-ouest
        metres = 40075017 * math.cos(math.radians(self.lat)) / 2 ** z / 256
        ombre = np.clip(1.05 - 0.9 * pente / metres, 0.55, 1.6)
        vert = self.foret * ombre[..., None]
        return np.clip(t + (vert - t) * blanc[..., None], 0, 1).astype(np.float32)

    def mer_unie(self, t, z, x, y):
        """Le large, d'un seul bleu (celui de Blue Marble). Sans ça, la mer est faite de bandes prises des jours différents
        (turquoise, bleu nuit, violet), de nuages, et du bord droit des photos aériennes autour des îles."""
        # la même force à tous les zooms : la caméra penchée en montre deux ou trois à la fois, côte à côte
        # (et pas 93 % comme au début : il restait des rectangles et des nuages pâles autour d'Aogashima)
        part = self.large(z, x, y)
        return np.clip(t + (np.array(MER, np.float32) - t) * part[..., None], 0, 1).astype(np.float32)

    def agrandir(self, realesrgan, travail):
        """Les tuiles de zoom 19 et 20 autour du lieu : les photos de zoom 18 agrandies quatre fois par Real-ESRGAN (celui de
        l'Outil Prépa). Rend leurs limites pour MapLibre, ou None : sans lui, l'arrivée est seulement un peu plus floue."""
        im, plein, (x0, y0) = self.mosaique('photo', 18, AUTOUR)
        if plein.mean() < 0.98:
            return None  # pas de photo de zoom 18 ici (certaines îles)
        entree, sortie = travail / 'net-in.png', travail / 'net-out.png'
        n = 2 * AUTOUR + 1
        im = self.appliquer('photo', im)
        for j in range(n):
            for i in range(n):
                c = np.s_[j * 256:j * 256 + 256, i * 256:i * 256 + 256]
                im[c] = self.mer_unie(im[c], 18, x0 + i, y0 + j)
        base = Image.fromarray((im * 255).astype(np.uint8))
        base.save(entree)
        r = subprocess.run([str(realesrgan), '-i', str(entree), '-o', str(sortie), '-n', 'realesrgan-x4plus', '-s', '4'],
                           capture_output=True, cwd=str(Path(realesrgan).parent))
        if r.returncode or not sortie.exists():
            print('  (Real-ESRGAN n\'a pas marché : l\'arrivée sera un peu moins nette)', flush=True)
            return None
        # l'agrandissement lisse trop par endroits (des arbres en aquarelle, un toit flou à côté d'un toit net) : un tiers de la
        # photo d'origine et un peu de netteté redonnent partout le même grain
        grand = Image.open(sortie).convert('RGB')
        grand = Image.blend(grand, base.resize(grand.size, Image.BICUBIC), 0.33).filter(ImageFilter.UnsharpMask(3.2, 95, 2))
        for z, cote in ((20, n * 4), (19, n * 2)):
            g = grand if grand.width == cote * 256 else grand.resize((cote * 256, cote * 256), Image.LANCZOS)
            k = 2 ** (z - 18)
            for j in range(cote):
                for i in range(cote):
                    o = io.BytesIO()
                    g.crop((i * 256, j * 256, i * 256 + 256, j * 256 + 256)).save(o, 'JPEG', quality=93, subsampling=0)
                    self.net[(z, x0 * k + i, y0 * k + j)] = o.getvalue()
        (ouest, nord), (est, sud) = coin(x0, y0, 18), coin(x0 + n, y0 + n, 18)
        return [ouest + 1e-7, sud + 1e-7, est - 1e-7, nord - 1e-7]


def jpg(t):
    o = io.BytesIO()
    Image.fromarray((t * 255 + 0.5).astype(np.uint8)).save(o, 'JPEG', quality=94, subsampling=0)
    return o.getvalue()


class Serveur:
    """La page et ses tuiles, servies ici : plusieurs à la fois, sans questions d'origine."""

    def __init__(self, images, page=ICI / 'survol.html'):
        class Main(BaseHTTPRequestHandler):
            protocol_version = 'HTTP/1.1'

            def log_message(self, *a):
                pass

            def do_GET(self):
                chemin = self.path.split('?')[0].strip('/')
                corps, sorte = None, 'text/html; charset=utf-8'
                if chemin == '':
                    corps = Path(page).read_bytes()
                elif chemin.startswith('t/'):
                    _, nom, z, x, y = chemin.split('/')
                    y, ext = y.split('.')
                    corps, sorte = images.servie(nom, int(z), int(x), int(y)), TYPES['.' + ext]
                self.send_response(200 if corps else 404)
                self.send_header('Content-Type', sorte)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Length', str(len(corps or b'')))
                self.end_headers()
                try:
                    self.wfile.write(corps or b'')
                except OSError:
                    pass

        class Service(ThreadingHTTPServer):
            daemon_threads = True
            request_queue_size = 128  # Edge ouvre dix-huit connexions d'un coup : avec 5 (la règle), des carrés manquent

            def handle_error(self, *a):  # une connexion fermée par Edge n'est pas une erreur
                pass

        self.httpd = Service(('127.0.0.1', 0), Main)

    def __enter__(self):
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
        return f'http://127.0.0.1:{self.httpd.server_address[1]}/'

    def __exit__(self, *a):
        self.httpd.shutdown()


def ffmpeg(o):
    exe = o.ffmpeg or shutil.which('ffmpeg')
    if not exe:
        raise RuntimeError('ffmpeg est introuvable')
    return exe


def filmer(nav, lieu, o, travail):
    t0 = time.time()
    images = Images(o.cache, lieu['lat'], lieu['lng'])
    if 'photo' not in images.reglages:
        raise RuntimeError(f"pas de photo aérienne à {lieu['lat']}, {lieu['lng']} : les coordonnées sont-elles au Japon ?")
    net = images.agrandir(o.realesrgan, travail) if o.realesrgan and Path(o.realesrgan).exists() else None
    zoom = o.zoom if net else min(o.zoom, 17.6)
    reglages = {'lat': lieu['lat'], 'lng': lieu['lng'], 'zoom': zoom, 'incline': o.incline, 'cap': o.cap, 'relief': True, 'net': net, 'credit': CREDIT if o.credit else ''}
    n = o.images or round(o.duree * IPS)
    vues = travail / 'images'
    vues.mkdir()
    with Serveur(images) as adresse:
        page = nav.new_page(viewport={'width': LARGEUR + 2 * BORD, 'height': HAUTEUR + 2 * BORD}, device_scale_factor=1)
        page.add_init_script(f'window.REGLAGES = {json.dumps(reglages)};')
        manques = []
        page.on('console', lambda m: manques.append(m.text[:200]) if m.type in ('log', 'error') and '404' not in m.text else None)
        page.on('pageerror', lambda e: manques.append(str(e)))
        page.goto(adresse)
        page.wait_for_function('window.charge', timeout=60000)
        t1 = time.time()
        for i in range(n):
            page.evaluate(f'image({i / (n - 1)})')
            page.screenshot(path=str(vues / f'{i:04}.jpg'), type='jpeg', quality=96,
                            clip={'x': BORD, 'y': BORD, 'width': LARGEUR, 'height': HAUTEUR})
        page.close()
    if manques:  # un carré manquant se verrait : on recommence
        raise RuntimeError(f'{len(manques)} problème(s) dans la page : {manques[0]}')
    print(f'  ({t1 - t0:.0f} s de préparation, {time.time() - t1:.0f} s pour {n} images)', flush=True)
    sortie = Path(lieu['sortie'])
    sortie.parent.mkdir(parents=True, exist_ok=True)
    entree = [ffmpeg(o), '-v', 'error', '-y', '-framerate', str(IPS), '-i', str(vues / '%04d.jpg')]
    if o.images:
        subprocess.run([*entree, '-vf', f'scale=330:-2,tile=6x{math.ceil(n / 6)}', '-frames:v', '1', '-update', '1', str(sortie)], check=True)
    else:
        brouillon = travail / 'hook.mp4'
        subprocess.run([*entree, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
                        '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                        '-movflags', '+faststart', str(brouillon)], check=True)
        shutil.move(str(brouillon), str(sortie))
    print(f"  {lieu['nom']} : hook satellite fait en {time.time() - t0:.0f} s", flush=True)


def coordonnees_du_sheet(lieux):
    """Les coordonnées de ceux qui n'en ont pas dans leur demande : celles du Google Sheet (la même recherche que l'écran de fin)."""
    if all('lat' in l for l in lieux):
        return
    sys.path.insert(0, str(ICI.parent / 'captcha'))
    import fabriquer
    sheet = fabriquer.fiches()
    for l in lieux:
        f = None if 'lat' in l else fabriquer.fiche(sheet, l['nom'])
        if f:
            l['lat'], l['lng'] = (float(v) for v in f['Coordonnées GPS'].split(','))
        elif 'lat' not in l:
            print(f"  {l['nom']} : pas de hook, je n'ai pas ses coordonnées. Ajoute-les à sa ligne dans ta liste "
                  "(« Nom - 日本語 - 34.2275, 131.3036 ») et relance.", flush=True)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('lieu', nargs='*', help='nom lat lng sortie.mp4')
    p.add_argument('--lieux', help='un fichier JSON : [{nom, lat, lng, sortie}]')
    p.add_argument('--duree', type=float, default=2.7)
    p.add_argument('--zoom', type=float, default=19.7)
    p.add_argument('--incline', type=float, default=46)
    p.add_argument('--cap', type=float, default=0)
    p.add_argument('--credit', action='store_true', help="écrire le crédit des images dans la vidéo")
    p.add_argument('--realesrgan')
    p.add_argument('--ffmpeg')
    p.add_argument('--cache', help='un dossier où garder les tuiles (sinon elles sont effacées à la fin)')
    p.add_argument('--images', type=int, default=0)
    o = p.parse_args()
    if o.lieux:
        lieux = json.loads(Path(o.lieux).read_text(encoding='utf-8'))
    else:
        nom, lat, lng, sortie = o.lieu
        lieux = [{'nom': nom, 'lat': float(lat), 'lng': float(lng), 'sortie': sortie}]
    from playwright.sync_api import sync_playwright
    coordonnees_du_sheet(lieux)
    rates = sum('lat' not in l for l in lieux)
    lieux = [l for l in lieux if 'lat' in l]
    with sync_playwright() as pw, tempfile.TemporaryDirectory(prefix='survol-tuiles-') as tuiles:
        o.cache = o.cache or tuiles
        for lieu in lieux:
            for essai in (1, 2):  # Edge peut ne pas démarrer ou se fermer : relancé une fois
                nav = None
                try:
                    with tempfile.TemporaryDirectory(prefix='survol-') as t:
                        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
                        filmer(nav, lieu, o, Path(t))
                    break
                except Exception as e:  # noqa: BLE001
                    print(f"  {lieu['nom']} : le hook satellite a raté (essai {essai}/2 : {str(e).splitlines()[0][:200]})", flush=True)
                    rates += essai == 2
                finally:
                    if nav:
                        nav.close()
    return 1 if rates else 0


if __name__ == '__main__':
    sys.exit(main())
