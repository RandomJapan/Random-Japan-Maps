"""Les bruitages des quatre autres styles de la vidéo Aogashima (plan-aogashima-styles.md), par /real-sfx avec la banque
RJP / Inkami (toujours par son lanceur rsfx.py). Les dossiers de travail : videos/carte/calendrier/sfx-aoga-<style>/.
    python outils/video/calendrier/sons_aoga_styles.py brouillons [Style...]  # les brouillons (musique, sans voix, ×0,5)
    python outils/video/calendrier/sons_aoga_styles.py sons [Style...]        # liste, choix, gain, mélange, critique ;
                                                                              # la piste copiée dans public/sfx/aoga-<style>-sfx.wav
Puis SFX = true dans le .tsx du style, et finir.py.
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[3]
MONTAGE = RACINE / 'outils/video/calendrier/montage'
CAL = RACINE / 'videos/carte/calendrier'
RSFX = r'D:/Business/Sons-RJP-Inkami/real-sfx/rsfx.py'

# [t (s), type, gain, id, len] ; les numéros : la banque (library_index.json)
EV = {
    'AogaTexte': [
        (0.05, 'whoosh', .75, 106, 1.8), (1.817, 'whoosh', .35, 113), (3.633, 'whoosh', .5, 114), (5.0, 'whoosh', .35, 109),
        (6.367, 'whoosh', .5, 125), (7.733, 'whoosh', .35, 7), (9.083, 'whoosh', .5, 107), (10.45, 'hit', .45, 58),
        (11.817, 'whoosh', .5, 121), (13.183, 'whoosh', .35, 113), (14.55, 'hit', 1.0, 53), (16.367, 'whoosh', .35, 9),
        (18.183, 'whoosh', .5, 114), (20.0, 'whoosh', .35, 110), (21.817, 'whoosh', .5, 125), (22.17, 'whoosh', .7, 105, 2.4),
        (25.0, 'whoosh', .45, 124, 2.6), (28.183, 'whoosh', .5, 107)],
    'AogaCarnet': [
        (0.05, 'whoosh', .5, 106, 2.7), (3.563, 'paper', .55, 85), (6.297, 'paper', .55, 80), (9.013, 'paper', .55, 81),
        (11.747, 'paper', .55, 84), (14.48, 'paper', .55, 82), (14.55, 'hit', .8, 53), (18.113, 'paper', .55, 85),
        (21.747, 'paper', .55, 80), (22.17, 'whoosh', .45, 105, 2.4), (24.93, 'paper', .55, 84), (25.05, 'whoosh', .35, 124, 2.6),
        (28.113, 'paper', .55, 81), (28.617, 'paper', 1.0, 145)],
    'AogaCarte': [
        (0.05, 'whoosh', .45, 106, 2.7), (3.633, 'paper', .55, 80), (6.367, 'paper', .55, 84), (9.083, 'paper', .55, 82),
        (11.817, 'paper', .55, 81), (14.55, 'paper', .55, 85), (14.55, 'hit', 1.0, 53), (18.183, 'paper', .55, 80),
        (21.817, 'paper', .55, 82), (22.17, 'whoosh', .7, 105, 2.4), (25.0, 'paper', .55, 84), (25.05, 'whoosh', .45, 124, 2.6),
        (28.183, 'paper', .6, 81)],
    'AogaDoc': [
        (0.05, 'whoosh', .55, 106, 3.0), (3.983, 'whoosh', .28, 117), (7.633, 'whoosh', .28, 107), (10.817, 'whoosh', .28, 125),
        (15.0, 'hit', .6, 54), (18.983, 'whoosh', .28, 110), (22.633, 'whoosh', .28, 117), (23.08, 'whoosh', .5, 105, 2.4),
        (26.4, 'whoosh', .3, 124, 2.6), (29.9, 'whoosh', .28, 125)],
}
# le gain d'ensemble (dB) avant le mélange : la critique de la 1re version de AogaTexte (+7) trouvait les sons 4 dB au-dessus
# de la musique (baissée de 7 dB sous les phrases, même sans voix)
GAIN = {'AogaTexte': 3, 'AogaCarnet': 3, 'AogaCarte': 3, 'AogaDoc': 3}
NOMS = {'AogaTexte': 'aoga-texte', 'AogaCarnet': 'aoga-carnet', 'AogaCarte': 'aoga-carte', 'AogaDoc': 'aoga-doc'}


def lancer(*a, cwd, verifier=True):
    print('·', ' '.join(str(x) for x in a[:4]), flush=True)
    subprocess.run([sys.executable, RSFX, *map(str, a)], cwd=cwd, check=verifier)


def brouillons():
    props = MONTAGE / 'out' / 'props-sfx.json'
    props.write_text(json.dumps({'bgm': True, 'voix': False}), encoding='utf-8')
    env = {**os.environ, 'TMP': str(CAL / 'tmp'), 'TEMP': str(CAL / 'tmp')}
    choix = [a for a in sys.argv[2:]] or list(NOMS)
    for comp in choix:
        nom = NOMS[comp]
        d = CAL / f'sfx-{nom}'
        d.mkdir(exist_ok=True)
        base = [shutil.which('npx'), 'remotion', 'render', 'src/index.ts', comp, str(d / 'brouillon.mp4'), f'--props={props}',
                '--scale=0.5', '--crf=24', '--offthreadvideo-cache-size-in-bytes=2000000000', '--log=error']
        # comme finir.py : un 2e essai plus lent si la lecture de la grande prise de la carte dépasse le délai
        for opts in (['--concurrency=4', '--timeout=120000'], ['--concurrency=2', '--timeout=300000']):
            if subprocess.run(base + opts, cwd=MONTAGE, env=env).returncode == 0:
                break
            print('… nouvel essai plus lent', flush=True)
        else:
            sys.exit(f'échec du brouillon {comp}')
        print('→', d / 'brouillon.mp4', flush=True)


def sons(choix):
    for comp in choix:
        nom = NOMS[comp]
        d = CAL / f'sfx-{nom}'
        (d / 'work').mkdir(parents=True, exist_ok=True)
        ev = [{'t': e[0], 'type': e[1], 'g': e[2], **({'len': e[4]} if len(e) > 4 else {})} for e in EV[comp]]
        (d / 'evenements.json').write_text(json.dumps(ev, indent=1), encoding='utf-8')
        (d / 'work' / 'choix.json').write_text(json.dumps([{'at': e[0], 'label': e[1], 'set': {'id': e[3], **({'highpass': 140} if comp == 'AogaDoc' and e[1] == 'hit' else {})}} for e in EV[comp]], indent=1), encoding='utf-8')
        lancer('from_cues.py', 'evenements.json', '--video', 'brouillon.mp4', '--out', 'work/cues.json', '--ui', 'library', cwd=d)
        lancer('sheet.py', 'apply', 'work/cues.json', 'work/choix.json', cwd=d)
        lancer('sheet.py', 'gain', 'work/cues.json', '--db', str(GAIN[comp]), cwd=d)
        lancer('sheet.py', 'gain', 'work/cues.json', '--db', '-4', '--role', 'hit', cwd=d)
        lancer('mix.py', 'work/cues.json', '--out', f'result/{nom}_sfx.mp4', '--duck', '--no-match-layer', cwd=d)
        lancer('critique.py', f'result/{nom}_sfx_resolved_cues.json', f'result/{nom}_sfx_sfx_track.wav', cwd=d, verifier=False)  # sort 1 si un axe < 8
        shutil.copy(d / 'result' / f'{nom}_sfx_sfx_track.wav', CAL / 'public' / 'sfx' / f'{nom}-sfx.wav')
        print('→', CAL / 'public' / 'sfx' / f'{nom}-sfx.wav', flush=True)


if __name__ == '__main__':
    if sys.argv[1] == 'brouillons':
        brouillons()
    else:
        sons([a for a in sys.argv[2:]] or list(NOMS))
