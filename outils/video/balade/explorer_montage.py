"""Le montage de « Explore Japan with this game » (plan-explorer.md), après explorer.py et trajet_carte.py --ex :
    python outils/video/balade/explorer_montage.py fond      # met les prises bout à bout, chaque coupe sur un temps : explorer/fond.mp4
    python outils/video/balade/explorer_montage.py voix | sons | brouillon [30] | son | final      (comme trajet_montage.py, dont c'est l'outil)
La voix brute (Flora, « Sulafat » rapide) : videos/balade/voix-explorer/b.wav. La musique : outils/video/musique/jpop_explorer.py."""
import json
import subprocess
import sys

import numpy as np

import trajet_montage as T

B = 60 / 160  # un temps de « J-pop énergique »
T.B, T.NOM, T.COMPO, T.CODE, T.SIGLE, T.MUSIQUE = B, 'explore-japan-with-this-game', 'BaladeExplorer', 'explorer', 'ex', 'jpop-explorer.wav'
T.TRAVAIL = T.SORTIE / 'explorer'; T.TRAVAIL.mkdir(exist_ok=True)
T.brut = lambda n: T.SORTIE / f'voix-explorer/{n}.wav'
RUSHES, PAS = T.PUBLIC / 'rushes', json.loads((T.MONTAGE / 'src/explorer-pas.json').read_text(encoding='utf-8'))
PORTE = 71 * B + 0.07  # le doigt a touché « Visit in 3D » : la fiche s'ouvre sur Itsukushima (Explorer.tsx)
k = lambda t: t * B

T.LIGNES = [  # nom, fichier, de, à (s), début dans la vidéo, texte (les mots sont dessinés par Explorer.tsx)
    ('ex-01', 'b', 0.0, 1.68, 0.04, 'Explore Japan with this game', '', 1), ('ex-02', 'b', 1.72, 2.74, 3.1, 'Pick a travel buddy', '', 1),
    ('ex-03', 'b', 2.78, 3.82, 6.1, 'Walk wherever you want', '', 1), ('ex-04', 'b', 3.84, 5.04, 9.12, 'Row under a waterfall', '', 1),
    ('ex-05', 'b', 5.10, 6.28, 12.1, 'Sandboard down a dune', '', 1), ('ex-06', 'b', 6.32, 7.78, 14.33, 'Eat hot pot in a snow hut', '', 1),
    ('ex-07', 'b', 7.80, 9.14, 16.6, 'Your buddy even does sumo', '', 1), ('ex-08', 'b', 9.16, 9.94, 18.8, 'Collect stamps', '', 1),
    ('ex-09', 'b', 9.95, 10.64, 19.7, 'Win outfits', '', 1), ('ex-10', 'b', 10.65, 12.0, 21.1, 'Stay for the fireworks', '', 1),
    ('ex-11', 'b', 12.08, 13.29, 24.08, '17 real places', '', 1), ('ex-12', 'b', 13.29, 14.8, 25.42, 'Free, no download', '', 1),
    ('ex-13', 'b', 14.83, 15.5, 27.35, 'Link in bio', '', 1), ('ex-14', 'b', 15.58, 16.8, 28.22, 'Where would you go first?', '', 1),
]

# L'image : [le temps où elle commence, la prise, l'instant de la prise] ; None : la course continue sur le même pied que dans le lieu d'avant
PLANS = [
    (0, 'ex-itsukushima', 80 * B - PORTE), (2, 'ex-himeji', None), (3, 'ex-iiyama', None), (4, 'ex-motonosumi', None), (5, 'ex-tottori', None), (6, 'ex-kinkakuji', None), (7, 'ex-mino', None),
    (8, 'ex-amis', 0.05), (16, 'ex-gokayama', 0.55), (18, 'ex-bouddhas', 0.75), (20, 'ex-nagoro', 0.75), (22, 'ex-dogo-jour', 0.7),
    (24, 'ex-gorge', 0.2), (28, 'ex-barque', 1.2), (32, 'ex-planche', 0.8), (38, 'ex-igloo', 0.0), (40, 'ex-fondue', 0.5), (44, 'ex-sumo', 0.0), (46, 'ex-sumo', 1.62),
    (50, 'ex-tampon', 0.02), (52, 'ex-tenues', 0.59), (56, 'ex-feux', 0.0), (64, 'ex-carte', 0.0), (PORTE / B, 'ex-itsukushima', 0.0),
]


def plans():
    """[image de début, image de fin, prise, première image de la prise], et les pas du voyageur dans la vidéo : [t, pied]."""
    L, pas = [], []
    for i, (t, prise, de) in enumerate(PLANS):
        a, z = round(k(t) * 60), round((k(PLANS[i + 1][0]) if i + 1 < len(PLANS) else 80 * B) * 60)
        if de is None:
            # où en est la foulée à la coupe : le dernier pied posé, et la part du pas suivant déjà faite
            p, q, d = L[-1][2], PAS[L[-1][2]], (L[-1][3] + a - L[-1][0]) / 60; j = max(n for n in range(len(q) - 1) if q[n][0] <= d); part = (d - q[j][0]) / (q[j + 1][0] - q[j][0]); Q = PAS[prise]
            n = next(n for n in range(len(Q) - 1) if Q[n][0] > 0.48 and Q[n][1] == q[j][1]); de = Q[n][0] + part * (Q[n + 1][0] - Q[n][0])
        L.append((a, z, prise, round(de * 60))); pas += [(round(a / 60 + s - round(de * 60) / 60, 3), pied) for s, pied in PAS.get(prise, []) if a / 60 <= a / 60 + s - round(de * 60) / 60 < z / 60 and t < 8]
    return L, pas


def fond(*_):
    L, _ = plans(); entrees, filtres = [], []
    for i, (a, z, prise, de) in enumerate(L):
        entrees += ['-i', str(RUSHES / f'{prise}.mp4')]; filtres.append(f'[{i}:v]trim=start_frame={de}:end_frame={de + z - a},setpts=PTS-STARTPTS,fps=60,format=yuv420p[v{i}]'); print(f'{a / 60:6.2f} → {z / 60:6.2f}  {prise} à partir de {de / 60:.2f}')
    subprocess.run([T.ffmpeg(), '-v', 'error', '-y', *entrees, '-filter_complex', ';'.join(filtres) + ';' + ''.join(f'[v{i}]' for i in range(len(L))) + f'concat=n={len(L)}:v=1[v]', '-map', '[v]', '-c:v', 'libx264', '-preset', 'fast', '-crf', '8', '-r', '60',
                    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', str(T.TRAVAIL / 'fond.mp4')], check=True)
    n = subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(T.TRAVAIL / 'fond.mp4')], capture_output=True, text=True).stdout.strip(); print('images :', n); assert n.strip(',') == '1800', n


# ---- les bruitages de la banque RJP / Inkami : [t, sorte, force, numéro, durée]
def evenements():
    ev = [(round(k(t) + 0.01, 3), 'whoosh', .3, n) for t, n in zip(range(2, 8), (113, 109, 114, 125, 113, 108))]
    ev += [(3.01, 'whoosh', .4, 107), *[(round(3 + t - 0.05, 3), 'click', .45, n) for t, n in zip((0.3, 0.68, 1.05, 1.43, 1.62, 1.81), (133, 131, 133, 131, 133, 131))], (5.2, 'click', .6, 140), (5.27, 'hit', .35, 66)]
    ev += [(6.01, 'whoosh', .35, 114), (6.76, 'whoosh', .3, 109), (7.51, 'whoosh', .3, 108), (8.26, 'whoosh', .3, 110)]
    ev += [(9.02, 'water', .5, 42), (11.7, 'water', .45, 42), (12.17, 'whoosh', .55, 39), (13.3, 'whoosh', .35, 124), (13.42, 'chime', .4, 142)]
    ev += [(14.26, 'whoosh', .4, 117), (17.0, 'click', .6, 140), (17.27, 'whoosh', .45, 121), (17.8, 'hit', .5, 50), (17.95, 'whoosh', .45, 125), (18.6, 'hit', .27, 52)]
    ev += [(19.12, 'paper', .8, 145), *[(round(k(t) + 0.01, 3), 'paper', .5, n) for t, n in zip((52, 53, 54, 55), (80, 84, 82, 81))]]
    ev += [(24.02, 'whoosh', .4, 106, 1.5), (24.72, 'whoosh', .4, 7), (25.42, 'paper', .5, 85), (26.625, 'click', .6, 131), (26.74, 'whoosh', .5, 120), (27.35, 'paper', .4, 84), (28.22, 'paper', .5, 81), (28.6, 'paper', .7, 145)]
    return sorted(ev)


# ---- ce que la banque n'a pas, le jeu l'a : ses propres sons (pas, rames, cri de Kon, gerbes…), à leur place : [t, fichier, volume]
GERBES = [(0, 1), (0.375, .7), (0.75, .75), (1.125, .7), (1.5, 1), (1.875, .75), (2.25, 1.15), (2.8, .7)]


def jeu():
    _, pas = plans()
    J = [(t, f"pas-{'sable' if t < 0.75 or k(5) <= t < k(6) else 'herbe'}-{i % 2}.wav", .5) for i, (t, _) in enumerate(pas)]
    J += [(5.45, 'cri-kon.wav', .7), (9.25, 'rame.wav', .7), (10.4, 'rame.wav', .7), (11.0, 'plouf.wav', .4), (15.5, 'slurp.wav', .8), (17.35, 'cri-kon.wav', .6), (18.0, 'cri-gao.wav', .6)]
    J += [(round(21 + t, 3), 'feu-boum.wav', .8 * v) for t, v in GERBES] + [(22.2, 'feu-crepite.wav', .5), (23.4, 'feu-crepite.wav', .6)]
    return sorted(J)


def tapis(piste):
    """La chute de Manai, de 9 à 12 s : la grosse pluie de la banque, assourdie (un grondement d'eau continu), qui grandit quand on s'approche."""
    import soundfile as sf
    from scipy.signal import butter, sosfilt
    x, r = sf.read(piste, always_2d=True); t0, t1 = 8.98, 12.02; n = int((t1 - t0) * r); t = t0 + np.arange(n) / r
    y = np.frombuffer(subprocess.run([T.ffmpeg(), '-v', 'error', '-ss', '20', '-t', str(t1 - t0 + 0.5), '-i', T.PLUIE, '-f', 'f32le', '-ac', '2', '-ar', str(r), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)[:n].astype(float)
    y = sosfilt(butter(2, [90, 2600], 'band', fs=r, output='sos'), y, axis=0); y /= np.sqrt((y ** 2).mean())
    y *= (10 ** (np.interp(t, [t0, t0 + 0.1, 11.4, t1 - 0.12, t1], [-60, -27, -22, -21, -60]) / 20) / 2)[:, None]
    i = int(t0 * r); x[i:i + n] += y if x.shape[1] == 2 else y.mean(1, keepdims=True); sf.write(piste, x, r); print('chute posée, pic de la piste', round(np.abs(x).max(), 2))


T.fond, T.evenements, T.tapis = fond, evenements, tapis
T.JEU = sorted({f for _, f, _ in jeu()})
T.IMAGES_MINI = T.TRAVAIL / 'miniature.jpg'

if __name__ == '__main__':
    (T.MONTAGE / 'src/explorer-jeu.json').write_text(json.dumps([[t, f'sfx-jeu/{f}', v] for t, f, v in jeu()]), encoding='utf-8')
    T.main()
