"""Les bruitages des vidéos « boucles ouvertes » des autres lieux (plan-boucles-lieux.md, montage/src/Boucles.tsx), par /real-sfx avec
la banque RJP / Inkami (toujours par son lanceur rsfx.py), comme sons_aoga_styles.py. Les dossiers de travail :
videos/carte/calendrier/sfx-boucles-<lieu>/.
    python outils/video/calendrier/sons_boucles.py brouillons [lieu...]  # les brouillons (musique, sans voix, ×0,5)
    python outils/video/calendrier/sons_boucles.py sons [lieu...]        # liste, choix, gain, mélange, critique ;
                                                                         # la piste copiée dans public/sfx/boucles-<lieu>-sfx.wav
Puis SFX[<lieu>] = true dans Boucles.tsx, et finir.py.
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import sons_aoga_styles as base

MONTAGE, CAL, lancer = base.MONTAGE, base.CAL, base.lancer
# les temps de chaque plan, comme dans Boucles.tsx : (battements par minute, [temps de chaque phrase, fin comprise])
GRILLES = {'miyajima': (132, [7, 4, 6, 10, 6, 6, 9, 7, 7, 6]), 'himeji': (132, [7, 6, 5, 5, 7, 9, 9, 8, 7, 6]),
           'kinkakuji': (84, [5, 4, 3, 3, 4, 5, 4, 5, 5, 4]), 'nagoro': (84, [5, 4, 4, 4, 4, 5, 6, 5, 5, 4]),
           # les cinq suivantes (2026-12-21, plan-boucles-lieux-2.md)
           'takachiho': (132, [7, 5, 4, 6, 8, 7, 7, 7, 6, 6]), 'tottori': (132, [9, 6, 5, 4, 7, 6, 6, 7, 6, 6]),
           'gokayama': (84, [4, 3, 5, 4, 4, 3, 4, 5, 4, 4]), 'beppu': (132, [5, 6, 5, 6, 5, 5, 8, 7, 7, 6]),
           'nikko': (84, [4, 4, 4, 4, 6, 4, 5, 5, 4, 4])}
PAPIERS = [80, 85, 81, 84, 82]  # le cartouche de papier qui arrive : une feuille différente à chaque phrase
# un coup sourd sur la phrase la plus forte (numéro de la phrase)
COUPS = {'miyajima': 4, 'himeji': 5, 'kinkakuji': 2, 'nagoro': 6, 'takachiho': 3, 'tottori': 4, 'gokayama': 3, 'beppu': 5, 'nikko': 5}
# les lieux sans balade : leur fiche dans la carte, et la vitesse de sa prise dans Boucles.tsx (pour les deux appuis du doigt)
FICHES = {'nagoro': 1.1, 'nikko': 1.4}


def coupes(lieu):
    bpm, temps = GRILLES[lieu]
    c = [0]
    for t in temps:
        c.append(c[-1] + t)
    return [round(x * 3600 / bpm) / 60 for x in c]


def evenements(lieu):
    c = coupes(lieu)
    ev = []
    if lieu == 'himeji':  # pas de zoom satellite : l'air sous le drone qui approche
        ev.append((0.05, 'whoosh', .4, 124, 2.6))
    else:  # la plongée satellite
        ev.append((0.05, 'whoosh', .5, 106, 2.7))
    for k in range(1, len(c) - 1):
        ev.append((round(c[k] - .03, 3), 'paper', .55, PAPIERS[k % 5]))
    n = COUPS[lieu] - 1
    aventure = GRILLES[lieu][0] == 132  # « Grande aventure » : le coup plus fort, d'un autre son qu'« ancien Japon »
    ev.append((c[n], 'hit', .8 if aventure else .6, 53 if aventure else 54))
    ev.append((round(c[7] + .35, 3), 'whoosh', .6, 105, 2.4))  # le recul de la carte
    if lieu in FICHES:  # les deux appuis sur la fiche
        ev += [(round(c[8] + (a - .15) / FICHES[lieu], 3), 'click', .5, None) for a in (.45, 1.9)]
    else:
        ev.append((round(c[8] + .05, 3), 'whoosh', .4, 124, 2.6))  # le vent pendant la descente dans la balade
    return sorted(ev, key=lambda e: e[0])


def brouillons(choix):
    props = MONTAGE / 'out' / 'props-sfx.json'
    props.write_text(json.dumps({'bgm': True, 'voix': False}), encoding='utf-8')
    env = {**os.environ, 'TMP': str(CAL / 'tmp'), 'TEMP': str(CAL / 'tmp')}
    for lieu in choix:
        d = CAL / f'sfx-boucles-{lieu}'
        d.mkdir(exist_ok=True)
        commande = [shutil.which('npx'), 'remotion', 'render', 'src/index.ts', lieu.capitalize(), str(d / 'brouillon.mp4'),
                    f'--props={props}', '--scale=0.5', '--crf=24', '--offthreadvideo-cache-size-in-bytes=2000000000', '--log=error']
        for opts in (['--concurrency=4', '--timeout=120000'], ['--concurrency=2', '--timeout=300000']):
            if subprocess.run(commande + opts, cwd=MONTAGE, env=env).returncode == 0:
                break
            print('… nouvel essai plus lent', flush=True)
        else:
            sys.exit(f'échec du brouillon {lieu}')
        print('→', d / 'brouillon.mp4', flush=True)


def sons(choix):
    for lieu in choix:
        d, nom = CAL / f'sfx-boucles-{lieu}', f'boucles-{lieu}'
        (d / 'work').mkdir(parents=True, exist_ok=True)
        liste = evenements(lieu)
        (d / 'evenements.json').write_text(json.dumps(
            [{'t': e[0], 'type': e[1], 'g': e[2], **({'len': e[4]} if len(e) > 4 else {})} for e in liste], indent=1), encoding='utf-8')
        (d / 'work' / 'choix.json').write_text(json.dumps(
            [{'at': e[0], 'label': e[1], 'set': {'id': e[3]}} for e in liste if e[3]], indent=1), encoding='utf-8')
        lancer('from_cues.py', 'evenements.json', '--video', 'brouillon.mp4', '--out', 'work/cues.json', '--ui', 'library', cwd=d)
        lancer('sheet.py', 'apply', 'work/cues.json', 'work/choix.json', cwd=d)
        lancer('sheet.py', 'gain', 'work/cues.json', '--db', '3', cwd=d)
        lancer('sheet.py', 'gain', 'work/cues.json', '--db', '-4', '--role', 'hit', cwd=d)
        lancer('mix.py', 'work/cues.json', '--out', f'result/{nom}_sfx.mp4', '--duck', '--no-match-layer', cwd=d)
        lancer('critique.py', f'result/{nom}_sfx_resolved_cues.json', f'result/{nom}_sfx_sfx_track.wav', cwd=d, verifier=False)
        shutil.copy(d / 'result' / f'{nom}_sfx_sfx_track.wav', CAL / 'public' / 'sfx' / f'{nom}-sfx.wav')
        print('→', CAL / 'public' / 'sfx' / f'{nom}-sfx.wav', flush=True)


if __name__ == '__main__':
    {'brouillons': brouillons, 'sons': sons}[sys.argv[1]](sys.argv[2:] or list(GRILLES))
