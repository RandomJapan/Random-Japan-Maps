"""Le trajet d'une vidéo « sans voiture » (plan.md) : la ligne rouge du train, puis celle du bus, sur la vue satellite du hook
(outils/video/hook/survol.py : NASA, Landsat 8 et GSI, sans Google), avec le nom de la gare où l'on change.

    python outils/video/sansvoiture/trajet.py ine nachi shimonada     # les trois plans, 60 images/s, l'un après l'autre
    python outils/video/sansvoiture/trajet.py ine --images 8          # un essai : une planche de 8 images

Les tracés (traces.json) viennent d'OpenStreetMap par BRouter (profils « rail » et « car-fast »), simplifiés ; entre Shin-Osaka et
Tennoji, BRouter faisait le tour par Kobe : la ligne du Kuroshio y est posée à la main. Les plans vont dans
videos/carte/calendrier/public/clips/<video>/trajet.mp4, avec le montage des autres (sansvoiture dans ../calendrier/montage).
"""
import json
import math
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[2]
sys.path.insert(0, str(ICI.parent / 'hook'))
import survol  # noqa: E402

IPS, BORD = 60, 110
CLIPS = RACINE / 'videos/carte/calendrier/public/clips'
CACHE = RACINE / 'videos/carte/SansVoiture/tuiles'
KOTO, AVENTURE = 60 / 84, 60 / 132  # un temps des deux musiques, en secondes
# duree : jusqu'à la coupe ; temps : le début et la fin de chaque tronçon ; depart : quand la caméra commence à s'approcher
# vues : [au début, à la fin] : {zoom, incline, cap, ancre, ecran} ; arrets : t = quand le nom apparaît, cote : g, d, h ou b
TRAJETS = {
    'ine': {'duree': 4 * KOTO, 'depart': 1.3 * KOTO, 'temps': [[0, 2 * KOTO], [2 * KOTO, 3.85 * KOTO]],
            'vues': [{'zoom': 9.15, 'incline': 38, 'cap': 0, 'ancre': [135.40, 35.33], 'ecran': [500, 905]},
                     {'zoom': 11.25, 'incline': 46, 'cap': 8, 'ancre': [135.235, 35.62], 'ecran': [520, 940]}],
            'arrets': [{'nom': 'Kyoto', 'lng': 135.75877, 'lat': 34.98561, 't': 0, 'cote': 'b'},
                       {'nom': 'Amanohashidate', 'lng': 135.18226, 'lat': 35.5581, 't': 1.8 * KOTO, 'cote': 'd'},
                       {'nom': 'Ine', 'lng': 135.28647, 'lat': 35.67488, 't': 0, 'cote': 'h'}]},
    'nachi': {'duree': 6 * AVENTURE, 'depart': 2.6 * AVENTURE, 'temps': [[0, 4 * AVENTURE], [4 * AVENTURE, 5.8 * AVENTURE]],
              'vues': [{'zoom': 8.2, 'incline': 36, 'cap': 0, 'ancre': [135.52, 34.10], 'ecran': [500, 940]},
                       {'zoom': 11.5, 'incline': 46, 'cap': -8, 'ancre': [135.917, 33.652], 'ecran': [520, 930]}],
              'arrets': [{'nom': 'Shin-Osaka', 'lng': 135.5002, 'lat': 34.7335, 't': 0, 'cote': 'd'},
                         {'nom': 'Kii-Katsuura', 'lng': 135.94161, 'lat': 33.6283, 't': 3.6 * AVENTURE, 'cote': 'b'},
                         {'nom': 'Nachi Waterfall', 'lng': 135.88932, 'lat': 33.67276, 't': 0, 'cote': 'h'}]},
    'shimonada': {'duree': 3 * KOTO, 'depart': 0.9 * KOTO, 'temps': [[0, 2.8 * KOTO]],
                  'vues': [{'zoom': 10.9, 'incline': 40, 'cap': 0, 'ancre': [132.67, 33.745], 'ecran': [540, 960]},
                           {'zoom': 11.6, 'incline': 50, 'cap': -14, 'ancre': [132.605, 33.668], 'ecran': [500, 960]}],
                  'arrets': [{'nom': 'Matsuyama', 'lng': 132.75089, 'lat': 33.84019, 't': 0, 'cote': 'h'},
                             {'nom': 'Shimonada', 'lng': 132.58969, 'lat': 33.65555, 't': 0, 'cote': 'b'}]},
}


def filmer(nav, video, essai):
    t0 = time.time()
    r = TRAJETS[video]
    traces = json.loads((ICI / 'traces.json').read_text())[video]
    but = r['arrets'][-1]
    images = survol.Images(CACHE, but['lat'], but['lng'])
    reglages = {**r, 'troncons': traces, 'bord': BORD}
    n = essai or math.ceil(r['duree'] * IPS) + 8  # quelques images de plus que la coupe
    with tempfile.TemporaryDirectory(prefix='trajet-', dir=CACHE.parent) as t, survol.Serveur(images, ICI / 'trajet.html') as adresse:
        page = nav.new_page(viewport={'width': 1080 + 2 * BORD, 'height': 1920 + 2 * BORD}, device_scale_factor=1)
        page.add_init_script(f'window.REGLAGES = {json.dumps(reglages)};')
        soucis = []
        page.on('console', lambda m: soucis.append(m.text[:200]) if m.type in ('log', 'error') and '404' not in m.text else None)
        page.on('pageerror', lambda e: soucis.append(str(e)))
        page.goto(adresse)
        page.wait_for_function('window.charge', timeout=60000)
        for i in range(n):
            s = r['duree'] * i / (n - 1) if essai else min(r['duree'], i / IPS)
            e = page.evaluate(f'image({s})')
            if essai:
                print(video, f'{s:.2f} s', e, flush=True)
            page.screenshot(path=f'{t}/{i:04}.jpg', type='jpeg', quality=96, clip={'x': BORD, 'y': BORD, 'width': 1080, 'height': 1920})
        page.close()
        if soucis:
            raise RuntimeError(f'{len(soucis)} problème(s) dans la page : {soucis[0]}')
        entree = ['ffmpeg', '-v', 'error', '-y', '-framerate', str(IPS), '-i', f'{t}/%04d.jpg']
        if essai:
            sortie = CACHE.parent / f'essai-trajet-{video}.jpg'
            subprocess.run([*entree, '-vf', f'scale=480:-2,tile=4x{math.ceil(n / 4)}', '-frames:v', '1', '-update', '1', '-q:v', '3', str(sortie)], check=True)
        else:
            sortie = CLIPS / video / 'trajet.mp4'
            sortie.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run([*entree, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
                            '-g', '15', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', str(sortie)], check=True)
    print(f'→ {sortie} ({n} images, {time.time() - t0:.0f} s)', flush=True)


def main():
    from playwright.sync_api import sync_playwright
    essai = int(sys.argv[sys.argv.index('--images') + 1]) if '--images' in sys.argv else 0
    CACHE.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        for video in [a for a in sys.argv[1:] if a in TRAJETS] or list(TRAJETS):
            nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
            try:
                filmer(nav, video, essai)
            finally:
                nav.close()


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
