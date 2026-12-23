"""Les bruitages des trois vidéos « sans voiture » (plan.md), par /real-sfx avec la banque RJP / Inkami (toujours par son lanceur
rsfx.py), comme sons_boucles.py. Les dossiers de travail : videos/carte/calendrier/sfx-sv-<video>/, avec brouillon.mp4 (la vidéo avec
sa musique, sans voix, à la moitié de la taille : npx remotion render SansVoiture<Video> … --props='{"bgm":true,"voix":false}' --scale=0.5).
    python outils/video/sansvoiture/sons.py [ine nachi shimonada]
La piste va dans public/sfx/sv-<video>-sfx.wav ; puis SFX[<video>] = true dans SansVoiture.tsx.
"""
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'calendrier'))
import sons_aoga_styles as base  # noqa: E402

CAL, lancer = base.CAL, base.lancer
PAPIERS = [80, 85, 81, 84, 82]  # le cartouche de papier qui arrive : une feuille différente à chaque scène
# (battements par minute, [(temps de la scène, [les temps de ses lignes ajoutées])]) comme dans SansVoiture.tsx
GRILLES = {'ine': (84, [(3, []), (4, []), (6, [2, 4]), (3, []), (6, [2, 3.5]), (6, [2.5])]),
           'nachi': (132, [(5, []), (5, []), (9, [4, 6]), (11, [5]), (7, [3.75]), (7, [4])]),
           'shimonada': (84, [(3, []), (5, []), (5, [3]), (4, []), (5, [2.5]), (5, [3.5])])}


def evenements(video):
    bpm, scenes = GRILLES[video]
    s, ev, t = 60 / bpm, [], 0
    for k, (duree, lignes) in enumerate(scenes):
        if k:
            ev.append((round(t * s - .03, 3), 'paper', .55, PAPIERS[k % 5]))
        for a in lignes:  # une ligne d'horaire de plus : un coup de tampon, comme sur un billet
            ev.append((round((t + a) * s, 3), 'click', .5, 145))
        if k == 2:  # le trajet : l'air du départ, puis le crayon qui trace la ligne du train, et celle du bus
            ev += [(round(t * s, 3), 'whoosh', .5, 106, 2.4), (round(t * s + .22, 3), 'click', .4, 96)]
            if video != 'shimonada':
                ev.append((round((t + lignes[0]) * s + .16, 3), 'click', .4, 96))
        t += duree
    ev.append((.04, 'whoosh', .45, 124))  # la question
    if video == 'nachi':  # le piège : le mot « trap », puis le train qui part avant le bus
        ev += [(round(5 * s + 1.15, 3), 'hit', .6, 52), (round((19 + 5) * s, 3), 'hit', .8, 50)]
    if video == 'ine':  # le thé versé
        ev.append((round(14 * s + .05, 3), 'pop', .5, 40))
    if video == 'shimonada':  # le train déjà parti
        ev.append((round(4 * s, 3), 'whoosh', .45, 107))
    return sorted(ev, key=lambda e: e[0])


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    for video in [a for a in sys.argv[1:] if a in GRILLES] or list(GRILLES):
        d, nom = CAL / f'sfx-sv-{video}', f'sv-{video}'
        (d / 'work').mkdir(parents=True, exist_ok=True)
        liste = evenements(video)
        (d / 'evenements.json').write_text(json.dumps(
            [{'t': e[0], 'type': e[1], 'g': e[2], **({'len': e[4]} if len(e) > 4 else {})} for e in liste], indent=1), encoding='utf-8')
        (d / 'work' / 'choix.json').write_text(json.dumps(
            [{'at': e[0], 'label': e[1], 'set': {'id': e[3], **({'highpass': 150} if e[1] == 'hit' else {})}} for e in liste], indent=1), encoding='utf-8')
        lancer('from_cues.py', 'evenements.json', '--video', 'brouillon.mp4', '--out', 'work/cues.json', '--ui', 'library', cwd=d)
        lancer('sheet.py', 'apply', 'work/cues.json', 'work/choix.json', cwd=d)
        lancer('sheet.py', 'gain', 'work/cues.json', '--db', '6' if video == 'ine' else '3', cwd=d)
        if any(e[1] == 'hit' for e in liste):
            lancer('sheet.py', 'gain', 'work/cues.json', '--db', '-4', '--role', 'hit', cwd=d)
        lancer('mix.py', 'work/cues.json', '--out', f'result/{nom}_sfx.mp4', '--duck', '--no-match-layer', cwd=d)
        lancer('critique.py', f'result/{nom}_sfx_resolved_cues.json', f'result/{nom}_sfx_sfx_track.wav', cwd=d, verifier=False)
        shutil.copy(d / 'result' / f'{nom}_sfx_sfx_track.wav', CAL / 'public' / 'sfx' / f'{nom}-sfx.wav')
        print('→', CAL / 'public' / 'sfx' / f'{nom}-sfx.wav', flush=True)


if __name__ == '__main__':
    main()
