"""Le montage de l'annonce « 17 vrais lieux, une seule caméra » (plan-trajet.md), après trajet.py --film :
    python outils/video/balade/trajet_montage.py voix        # coupe la voix (Flora) phrase par phrase : public/voix/court/tj-*.wav
    python outils/video/balade/trajet_montage.py sons        # les bruitages, par /real-sfx (la banque RJP / Inkami) : public/sfx/trajet-sfx.wav
    python outils/video/balade/trajet_montage.py brouillon [15]   # les premières secondes, à montrer au propriétaire
    python outils/video/balade/trajet_montage.py fond        # assemble les plans de trajet.py : trajet/fond.mp4
    python outils/video/balade/trajet_montage.py son         # l'image ne change pas : seulement le son, remis sur les vidéos déjà rendues
    python outils/video/balade/trajet_montage.py final       # la vidéo, la version sans musique, la miniature, la copie légère
L'image du jeu ne passe pas par Remotion : il dessine les textes sur fond transparent, posés ici sur les images de trajet.py (un seul
encodage, donc net). Son : −20 LUFS, comme les autres vidéos.
"""
import json
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[2]
MONTAGE, SORTIE = ICI / 'montage', RACINE / 'videos/balade'
PUBLIC, TRAVAIL = SORTIE / 'public', SORTIE / 'trajet'
RSFX = r'D:/Business/Sons-RJP-Inkami/real-sfx/rsfx.py'
NOM = 'balade-3d-17-lieux'
CIBLE = -20
B = 60 / 132
# (explorer_montage.py se sert du même outil pour une autre vidéo : il change ces noms)
COMPO, CODE, SIGLE, MUSIQUE, JEU = 'BaladeTrajet', 'trajet', 'tj', 'aventure-trajet.wav', []
IMAGES_MINI = TRAVAIL / 'images/01-himeji/00110.jpg'  # (le château qui surgit)

# La voix : [nom, fichier brut, de, à (s, dans le brut), début dans la vidéo, texte à l'écran, sorte, vitesse]
LIGNES = [
    ('tj-1a', 1, 0.20, 2.17, 0.0, '17 real places in Japan', 'panneau', 1), ('tj-1b', 1, 2.19, 2.92, 2.06, 'One ride.', 'panneau', 1),
    ('tj-2a', 2, 0.10, 2.28, 4.55, 'You can walk through\nevery one of them.', '', 1), ('tj-2b', 2, 2.52, 3.50, 8.2, 'On your phone.', '', 1),
    ('tj-2c', 2, 3.60, 4.45, 12.3, 'For free.', '', 1),
    ('tj-3a', 3, 0.20, 0.86, 32 * B + 0.09, 'Spring', 'saison', 1), ('tj-3b', 3, 0.87, 1.37, 34 * B + 0.07, 'Summer', 'saison', 1),
    ('tj-3c', 3, 1.38, 1.78, 36 * B + 0.07, 'Autumn', 'saison', 1), ('tj-3d', 3, 1.79, 2.26, 38 * B + 0.05, 'Winter', 'saison', 1),
    ('tj-4a', 4, 0.22, 1.51, 17.88, 'Three are brand new.', '', 1.1), ('tj-4b', 4, 1.52, 2.53, 19.15, 'A hot spring town.', '', 1.1),
    ('tj-4c', 4, 2.54, 4.37, 20.17, 'A shrine\nup 135 steps.', '', 1.1), ('tj-4d', 4, 4.38, 6.30, 21.92, 'And a village\nfull of scarecrows.', '', 1.1),
    ('tj-5a', 5, 0.18, 2.30, 24.0, 'When it rains,\npeople run for cover.', '', 1), ('tj-5b', 5, 2.31, 4.49, 26.45, 'Your companion\ncan wrestle sumo.', '', 1),
    ('tj-5c', 5, 4.50, 6.22, 28.8, 'And every place\nhides a secret.', '', 1),
    ('tj-6a', 6, 0.18, 1.89, 30.66, 'Free, link in bio.', '', 1), ('tj-6b', 6, 1.91, 3.20, 33.82, 'Where would you go first?', 'panneau', 1),
]


def ffmpeg(): return shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()


def brut(n): return TRAVAIL / f'voix/brut-{n}.wav'


def voix():
    import soundfile as sf
    d = PUBLIC / 'voix/court'; d.mkdir(parents=True, exist_ok=True); lignes = []
    for nom, n, de, a, debut, texte, sorte, vite in LIGNES:
        x, r = sf.read(brut(n)); x = x if x.ndim == 1 else x.mean(1); x = x[int(de * r):int(a * r)].copy()
        k = int(0.008 * r); x[:k] *= np.linspace(0, 1, k); k = int(0.03 * r); x[-k:] *= np.linspace(1, 0, k)
        # chaque phrase à la même force (la valeur efficace de ce qui sonne)
        e = np.abs(x) > np.abs(x).max() * 0.05; x *= min(0.115 / np.sqrt((x[e] ** 2).mean()), 0.89 / np.abs(x).max())
        f = d / f'{nom}.wav'; sf.write(f, x, r)
        if vite != 1:
            g = d / f'{nom}-v.wav'; subprocess.run([ffmpeg(), '-v', 'error', '-y', '-i', str(f), '-af', f'atempo={vite}', str(g)], check=True); g.replace(f)
        y, r = sf.read(f); fin = debut + len(y) / r
        lignes.append(dict(nom=nom, debut=round(debut, 3), fin=round(fin, 3), texte=texte, **({'sorte': sorte} if sorte else {}))); print(f'{nom} {debut:6.2f} → {fin:6.2f}  {texte!r}')
    for p, q in zip(lignes, lignes[1:]):
        if p['fin'] + 0.08 > q['debut']: print('  ! trop serré :', p['nom'], p['fin'], q['nom'], q['debut'])
    (MONTAGE / f'src/{CODE}-voix.json').write_text(json.dumps({'lignes': lignes}, ensure_ascii=False, indent=1), encoding='utf-8')


# Les bruitages : [t (s), sorte, force, numéro de la banque, durée] ; un souffle à chaque passage, jamais deux fois le même de suite
def evenements():
    p = lambda k: k * B + 0.02
    b = lambda k: k * B + 0.07
    ev = [(0.02, 'whoosh', .45, 106, 1.6), (0.92, 'whoosh', .5, 107), (p(8), 'whoosh', .55, 105)]
    for i, k in enumerate((10, 12, 14, 16, 18, 20, 21.5, 23, 25, 28, 30, 32)):
        ev.append((round(p(k), 3), 'whoosh', .5, (108, 7, 111, 114, 9, 120, 113, 125, 110, 121, 124, 107)[i]))
    for i, k in enumerate((34, 36, 38)): ev.append((round(k * B, 3), 'paper', .5, (80, 84, 81)[i]))
    for i, k in enumerate((40, 44, 48, 52)): ev.append((round(p(k), 3), 'whoosh', .55, (106, 114, 125, 121)[i]))
    ev.append((round(40 * B + 0.17, 3), 'click', .6, 145))
    # le monde vivant : le choc du sumo et l'envol du rival, la trouvaille, l'envol de la caméra
    ev += [(round(p(58), 3), 'whoosh', .5, 111), (27.43, 'hit', .35, 52), (27.86, 'whoosh', .4, 124), (round(p(63), 3), 'whoosh', .5, 110), (29.42, 'chime', .45, 67), (30.36, 'whoosh', .55, 105)]
    # la fin : la carte de papier, la fiche, le doigt, la porte, le panneau, le tampon
    ev += [(round(p(70), 3), 'paper', .5, 81), (round(b(71), 3), 'paper', .5, 85), (round(b(73.5), 3), 'click', .55, 131), (round(b(73.5) + 0.12, 3), 'whoosh', .5, 120), (round(b(74.15), 3), 'paper', .4, 84), (round(b(75), 3), 'click', .6, 145), (35.75, 'whoosh', .45, 7)]
    return sorted(ev)


def rsfx(*a, cwd, verifier=True): subprocess.run([sys.executable, RSFX, *map(str, a)], cwd=cwd, check=verifier)


def sons():
    d = TRAVAIL / 'sfx'; (d / 'work').mkdir(parents=True, exist_ok=True); L = evenements()
    subprocess.run([ffmpeg(), '-v', 'error', '-y', '-i', str(TRAVAIL / 'fond.mp4'), '-i', str(RACINE / 'videos/musique' / MUSIQUE), '-vf', 'scale=540:960', '-c:v', 'libx264', '-crf', '26', '-preset', 'veryfast', '-c:a', 'aac', '-shortest', str(d / 'brouillon.mp4')], check=True)
    fin = float(subprocess.run([shutil.which('ffprobe'), '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(d / 'brouillon.mp4')], capture_output=True, text=True).stdout)
    L = [e for e in L if e[0] < fin - 0.3]
    (d / 'evenements.json').write_text(json.dumps([{'t': e[0], 'type': e[1], 'g': e[2], **({'len': e[4]} if len(e) > 4 else {})} for e in L], indent=1), encoding='utf-8')
    (d / 'work/choix.json').write_text(json.dumps([{'at': e[0], 'label': e[1], 'set': {'id': e[3], **({'highpass': 140} if e[1] == 'hit' else {})}} for e in L], indent=1), encoding='utf-8')
    shutil.rmtree(d / 'result', ignore_errors=True)
    rsfx('from_cues.py', 'evenements.json', '--video', 'brouillon.mp4', '--out', 'work/cues.json', '--ui', 'library', cwd=d)
    rsfx('sheet.py', 'apply', 'work/cues.json', 'work/choix.json', cwd=d)
    rsfx('sheet.py', 'gain', 'work/cues.json', '--db', '3', cwd=d)
    rsfx('mix.py', 'work/cues.json', '--out', 'result/trajet_sfx.mp4', '--duck', '--no-match-layer', cwd=d)
    rsfx('critique.py', 'result/trajet_sfx_resolved_cues.json', 'result/trajet_sfx_sfx_track.wav', cwd=d, verifier=False)
    (PUBLIC / 'sfx').mkdir(exist_ok=True); shutil.copy(d / 'result/trajet_sfx_sfx_track.wav', PUBLIC / f'sfx/{CODE}-sfx.wav')
    tapis(PUBLIC / f'sfx/{CODE}-sfx.wav')


# L'averse de Dōgo : une vraie pluie (n° 146 de la banque ; Openverse, CC0, choisie par le propriétaire le 2026-12-31). /real-sfx pose des bruits
# courts : ce tapis-là, qui suit la scène, est ajouté ici. Forte à l'arrivée, plus basse sous la voix, étouffée sous la verrière de la galerie.
PLUIE = 'D:/Business/Sons-RJP-Inkami/Openverse/water-rain/heavy-rain-clear_dersinnsspace_435221.mp3'


def pluie(piste):
    import soundfile as sf
    from scipy.signal import butter, sosfilt
    x, r = sf.read(piste, always_2d=True); t0, t1 = 52 * B - 0.05, 58 * B + 0.03; n = int((t1 - t0) * r)
    brut = subprocess.run([ffmpeg(), '-v', 'error', '-ss', '6', '-t', str(t1 - t0 + 0.5), '-i', PLUIE, '-f', 'f32le', '-ac', '2', '-ar', str(r), '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(brut, np.float32).reshape(-1, 2)[:n].astype(float); y /= np.sqrt((y ** 2).mean()); t = t0 + np.arange(n) / r
    db = lambda v: 10 ** (v / 20); a = lambda *P: np.interp(t, [p[0] for p in P], [p[1] for p in P])[:, None]
    dehors = sosfilt(butter(2, 250, 'high', fs=r, output='sos'), y, axis=0); dedans = sosfilt(butter(2, 1500, 'low', fs=r, output='sos'), y, axis=0)
    # (les niveaux, en dB dans la vidéo finie ; la piste des bruitages y est doublée, puis baissée d'environ 1,5 dB)
    fort = db(a((23.9, -16.5), (24.05, -22), (25.0, -22), (25.45, -55))); sourd = db(a((25.0, -55), (25.4, -26), (26.12, -26), (26.25, -23)))
    y = (dehors * fort + dedans * sourd) * a((t0, 0), (t0 + 0.12, 1), (t1 - 0.14, 1), (t1, 0)) / 2 / db(-1.5)
    i = int(t0 * r); x[i:i + n] += y if x.shape[1] == 2 else y.mean(1, keepdims=True); sf.write(piste, x, r); print(f'pluie : {t0:.2f} → {t1:.2f} s, pic de la piste {np.abs(x).max():.2f}')


def tapis(piste): pluie(piste)  # (les ambiances, ajoutées à la piste des bruitages)


def npx(*a):
    t = TRAVAIL / 'tmp'; t.mkdir(parents=True, exist_ok=True)
    subprocess.run([shutil.which('npx'), 'remotion', *map(str, a)], cwd=MONTAGE, check=True, shell=True, env={**os.environ, 'TMP': str(t), 'TEMP': str(t)})


def paquet():
    """Le montage prêt à rendre, avec seulement ses fichiers à lui (le dossier public entier pèse des gigaoctets : il serait recopié)."""
    d = TRAVAIL / 'public'; shutil.rmtree(d, ignore_errors=True)
    (PUBLIC / 'musique').mkdir(exist_ok=True); shutil.copy(RACINE / 'videos/musique' / MUSIQUE, PUBLIC / 'musique' / MUSIQUE)
    for x in [*(PUBLIC / 'ui').glob(f'{SIGLE}-fiche.png'), PUBLIC / 'musique' / MUSIQUE, PUBLIC / f'sfx/{CODE}-sfx.wav', *(PUBLIC / 'voix/court').glob(f'{SIGLE}-*.wav'), *(PUBLIC / 'sfx-jeu' / j for j in JEU)]:
        y = d / x.relative_to(PUBLIC); y.parent.mkdir(parents=True, exist_ok=True); shutil.copy(x, y)
    npx('bundle', f'--out-dir=out/paquet-{CODE}', f'--public-dir={d}', '--log=error')


def volume(f):
    import re
    x = subprocess.run([ffmpeg(), '-hide_banner', '-i', str(f), '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    return float(json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', x).group(0))['input_i'])


def rendre(images, versions, sorties, crf=16):
    """images : le nombre d'images ; versions : bgm ou non ; sorties : les fichiers finis."""
    out = TRAVAIL / 'rendu'; out.mkdir(exist_ok=True); textes = out / 'textes'; shutil.rmtree(textes, ignore_errors=True)
    paquet()
    def props(nom, **k): f = out / f'props-{nom}.json'; f.write_text(json.dumps(k), encoding='utf-8'); return f'--props={f}'
    taches = [lambda: npx('render', f'out/paquet-{CODE}', COMPO, textes, '--sequence', '--image-format=png', '--muted', f'--frames=0-{images - 1}', props('textes', bgm=False, fond=False), '--concurrency=6', '--log=error')]
    for bgm in versions: taches.append(lambda bgm=bgm: npx('render', f'out/paquet-{CODE}', COMPO, out / f'son-{int(bgm)}.wav', '--codec=wav', f'--frames=0-{images - 1}', props(f'son{int(bgm)}', bgm=bgm, fond=False), '--log=error'))
    with ThreadPoolExecutor(3) as ex: list(ex.map(lambda t: t(), taches))
    # (une image toute pleine, la fiche en grand, sort sans transparence : on la lui rend, sinon ffmpeg change de format en route)
    import cv2
    for x in textes.glob('*.png'):
        with open(x, 'rb') as o: sorte = o.read(26)[25]
        if sorte != 6: i = cv2.imread(str(x)); cv2.imwrite(str(x), cv2.cvtColor(i, cv2.COLOR_BGR2BGRA))
    premier = sorted(textes.glob('*.png'))[0].name; motif = premier.replace(''.join(c for c in premier if c.isdigit()), f'%0{sum(c.isdigit() for c in premier)}d')
    gain = CIBLE - volume(out / f'son-{int(versions[0])}.wav')
    for bgm, f in zip(versions, sorties):
        subprocess.run([ffmpeg(), '-v', 'error', '-y', '-i', str(TRAVAIL / 'fond.mp4'), '-framerate', '60', '-i', str(textes / motif), '-i', str(out / f'son-{int(bgm)}.wav'),
                        '-filter_complex', '[1:v]scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuva420p[t];[0:v][t]overlay=format=yuv420,format=yuv420p[v]', '-map', '[v]', '-map', '2:a', '-frames:v', str(images),
                        '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'high', '-r', '60', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                        '-af', f'volume={gain:.2f}dB,alimiter=limit=0.8:level=false', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', str(f)], check=True)
        print('→', f, f'(gain {gain:+.1f} dB)', flush=True)


def son():
    """Seulement le son : rendu à part, puis remis sur l'image des vidéos finies et de leurs copies légères, sans la toucher."""
    out = TRAVAIL / 'rendu'; n = round(80 * B * 60); paquet()
    def une(bgm): f = out / f'props-son{int(bgm)}.json'; f.write_text(json.dumps(dict(bgm=bgm, fond=False)), encoding='utf-8'); npx('render', f'out/paquet-{CODE}', COMPO, out / f'son-{int(bgm)}.wav', '--codec=wav', f'--frames=0-{n - 1}', f'--props={f}', '--log=error')
    with ThreadPoolExecutor(2) as ex: list(ex.map(une, (True, False)))
    gain = CIBLE - volume(out / 'son-1.wav')
    for bgm, x in ((True, ''), (False, '-sans-musique')):
        for f in (SORTIE / f'{NOM}{x}.mp4', SORTIE / 'apercus' / f'{NOM}{x}-leger.mp4'):
            g = f.with_suffix('.neuf.mp4')
            subprocess.run([ffmpeg(), '-v', 'error', '-y', '-i', str(f), '-i', str(out / f'son-{int(bgm)}.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', f'volume={gain:.2f}dB,alimiter=limit=0.8:level=false', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', str(g)], check=True)
            g.replace(f); print('→', f.name, f'(gain {gain:+.1f} dB)', flush=True)


def miniature():
    d = TRAVAIL / 'public'; shutil.copy(IMAGES_MINI, d / 'miniature.jpg'); npx('bundle', f'--out-dir=out/paquet-{CODE}', f'--public-dir={d}', '--log=error')
    npx('still', f'out/paquet-{CODE}', f'{COMPO}Miniature', SORTIE / f'{NOM}-miniature.jpg', '--image-format=jpeg', '--jpeg-quality=92', '--log=error')


def copies():
    """Les copies légères (moins de 30 Mo), pour les envoyer sur le téléphone."""
    def une(x): subprocess.run([ffmpeg(), '-v', 'error', '-y', '-i', str(SORTIE / f'{NOM}{x}.mp4'), '-c:v', 'libx264', '-preset', 'slow', '-b:v', '5700k', '-maxrate', '14M', '-bufsize', '20M', '-c:a', 'copy', '-movflags', '+faststart', str(SORTIE / 'apercus' / f'{NOM}{x}-leger.mp4')], check=True)
    with ThreadPoolExecutor(2) as ex: list(ex.map(une, ('', '-sans-musique')))


def fond(jusqua=999): subprocess.run([sys.executable, '-X', 'utf8', str(ICI / 'trajet.py'), '--monte', str(TRAVAIL / 'fond.mp4'), '--jusqua', str(jusqua)], check=True)


def main():
    sys.stdout.reconfigure(encoding='utf-8'); a = sys.argv[1:]
    if a[0] == 'voix': voix()
    elif a[0] == 'fond': fond(*a[1:])
    elif a[0] == 'sons': sons()
    elif a[0] == 'son': son()
    elif a[0] == 'brouillon':
        n = round(float(a[1] if len(a) > 1 else 15) * 60); (SORTIE / 'apercus').mkdir(exist_ok=True); rendre(n, [True], [SORTIE / 'apercus' / f'{NOM}-brouillon.mp4'], 19)
    elif a[0] == 'final':
        n = round(80 * B * 60); rendre(n, [True, False], [SORTIE / f'{NOM}.mp4', SORTIE / f'{NOM}-sans-musique.mp4']); miniature(); (SORTIE / 'apercus').mkdir(exist_ok=True)
        copies()
    elif a[0] == 'miniature': miniature()
    elif a[0] == 'copies': copies()


if __name__ == '__main__': main()
