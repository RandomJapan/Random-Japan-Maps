"""Les bruitages de « Japan Daily » version 2 (Daily2.tsx, 2026-12-12), par /real-sfx avec la banque RJP / Inkami (toujours par
son lanceur rsfx.py). Les moments sont les mêmes d'un épisode à l'autre : une seule piste, faite sur le brouillon du jour 6, sert à
tous (public/sfx/daily2-sfx.wav). Dossier de travail : videos/carte/daily/sfx-daily2/.
    python outils/video/daily/sons_daily2.py brouillon   # le brouillon du jour 6 (musique, sans bruitages, ×0,5)
    python outils/video/daily/sons_daily2.py sons        # liste, choix, gain, mélange, critique ; la piste dans public/sfx/
Puis finir.py.
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
MONTAGE = ICI / 'montage'
DAILY = ICI.parents[2] / 'videos' / 'carte' / 'daily'
DOSSIER = DAILY / 'sfx-daily2'
RSFX = r'D:/Business/Sons-RJP-Inkami/real-sfx/rsfx.py'

# [t (s), type, gain, id de la banque (library_index.json), durée] ; les temps de Daily2.tsx (160 BPM : un temps = 0,375 s)
EV = [
    (0.02, 'paper', .9, 145), (1.125, 'paper', .9, 145), (2.25, 'paper', .9, 145),  # le sceau 3, 2, 1 : un seul tampon
    (3.0, 'whoosh', .5, 114),                                  # la coupe sur la carte
    (3.2, 'whoosh', .3, 117),                                  # la région s'allume
    (3.375, 'paper', .55, 80),                                 # le cartouche de l'indice
    (6.0, 'click', .8, 4),                                     # l'image figée : l'appareil photo
    (6.375, 'paper', .55, 84),                                 # « Comment your guess »
    (9.0, 'whoosh', .6, 105, 1.6),                             # la plongée
    (9.7, 'pop', .4, 139),                                     # l'épingle du lieu
    (10.5, 'hit', .4, 58), (10.5, 'paper', .55, 81),           # le nom
    (12.0, 'whoosh', .45, 121),                                # le plus beau plan
    (15.0, 'whoosh', .45, 125),                                # retour sur la carte
    (15.2, 'whoosh', .45, 106, 3.5),                           # le recul jusqu'au Japon
    (15.375, 'paper', .55, 82),                                # « Today's mystery place »
    (18.0, 'paper', .55, 85),                                  # « It's free · link in bio »
    (21.0, 'paper', 1.0, 145),                                 # le sceau 日 sur l'accord final
]
GAIN = 3  # dB, comme les styles d'Aogashima


def lancer(*a, verifier=True):
    print('·', ' '.join(str(x) for x in a[:4]), flush=True)
    subprocess.run([sys.executable, RSFX, *map(str, a)], cwd=DOSSIER, check=verifier)


def brouillon():
    DOSSIER.mkdir(parents=True, exist_ok=True)
    (MONTAGE / 'out').mkdir(exist_ok=True)
    props = MONTAGE / 'out' / 'props-sfx.json'
    props.write_text(json.dumps({'jour': 6, 'bgm': True, 'sfx': False}), encoding='utf-8')
    env = {**os.environ, 'TMP': str(DAILY / 'tmp'), 'TEMP': str(DAILY / 'tmp')}
    base = [shutil.which('npx'), 'remotion', 'render', 'src/index.ts', 'Day6', str(DOSSIER / 'brouillon.mp4'), f'--props={props}',
            '--scale=0.5', '--crf=24', '--offthreadvideo-cache-size-in-bytes=2000000000', '--log=error']
    for opts in (['--concurrency=4', '--timeout=120000'], ['--concurrency=2', '--timeout=300000']):
        if subprocess.run(base + opts, cwd=MONTAGE, env=env).returncode == 0:
            break
        print('… nouvel essai plus lent', flush=True)
    else:
        sys.exit('échec du brouillon')
    print('→', DOSSIER / 'brouillon.mp4', flush=True)


def sons():
    (DOSSIER / 'work').mkdir(parents=True, exist_ok=True)
    ev = [{'t': e[0], 'type': e[1], 'g': e[2], **({'len': e[4]} if len(e) > 4 else {})} for e in EV]
    (DOSSIER / 'evenements.json').write_text(json.dumps(ev, indent=1), encoding='utf-8')
    choix = [{'at': e[0], 'label': e[1], 'set': {'id': e[3], **({'highpass': 140} if e[3] in (106, 58) else {})}} for e in EV]
    (DOSSIER / 'work' / 'choix.json').write_text(json.dumps(choix, indent=1), encoding='utf-8')
    lancer('from_cues.py', 'evenements.json', '--video', 'brouillon.mp4', '--out', 'work/cues.json', '--ui', 'library')
    lancer('sheet.py', 'apply', 'work/cues.json', 'work/choix.json')
    lancer('sheet.py', 'gain', 'work/cues.json', '--db', str(GAIN))
    lancer('sheet.py', 'gain', 'work/cues.json', '--db', '-4', '--role', 'hit')
    lancer('mix.py', 'work/cues.json', '--out', 'result/daily2_sfx.mp4', '--duck', '--no-match-layer')
    lancer('critique.py', 'result/daily2_sfx_resolved_cues.json', 'result/daily2_sfx_sfx_track.wav', verifier=False)  # sort 1 si un axe < 8
    (DAILY / 'public' / 'sfx').mkdir(parents=True, exist_ok=True)
    shutil.copy(DOSSIER / 'result' / 'daily2_sfx_sfx_track.wav', DAILY / 'public' / 'sfx' / 'daily2-sfx.wav')
    print('→', DAILY / 'public' / 'sfx' / 'daily2-sfx.wav', flush=True)


if __name__ == '__main__':
    brouillon() if sys.argv[1:2] == ['brouillon'] else sons()
