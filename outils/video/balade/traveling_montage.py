"""Le montage des trois vidéos en travelling du 2026-12-31 (plan-travelings.md), après trajet.py --film (TRAJET=annee, renard, train, wagon) :
    python outils/video/balade/traveling_montage.py annee|renard|train fond | voix | sons | brouillon [30] | son | final | miniature | copies
Chaque étape est celle de trajet_montage.py, dont c'est l'outil. La voix brute (Flora, « Sulafat » rapide, une prise par vidéo) :
videos/balade/voix-traveling/<film>.wav. La musique : outils/video/musique/{ancien_valse,jpop_renard,city_pop_train}.py.
  annee  : la caméra tourne, un mois par mesure de valse (2,25 s), un calendrier dont on arrache les feuilles ;
  renard : la caméra court derrière Kon, un lieu par saut (1,5 s), une bande où chaque lieu laisse une empreinte ;
  train  : la caméra glisse de côté, neuf arrêts (2,4 s) vus de la fenêtre d'un wagon (train_fond.py l'assemble)."""
import json
import os
import subprocess
import sys

import numpy as np

import trajet_montage as T

FILM = sys.argv.pop(1)
T.brut = lambda n: T.SORTIE / f'voix-traveling/{n}.wav'
T.IMAGES_MINI = T.SORTIE / FILM / 'miniature.jpg'
M = {'annee': 2.25, 'renard': 1.5, 'train': 2.4}[FILM]  # une mesure
DUREE = {'annee': 15 * M, 'renard': 20 * M, 'train': 13 * M}[FILM]
CODE = FILM
T.NOM = {'annee': 'when-to-visit-japan', 'renard': 'where-is-this-fox-running', 'train': 'one-night-train-across-japan'}[FILM]
T.COMPO, T.CODE, T.SIGLE = {'annee': 'BaladeAnnee', 'renard': 'BaladeRenard', 'train': 'BaladeTrain'}[FILM], CODE, {'annee': 'an', 'renard': 'rn', 'train': 'tr'}[FILM]
T.MUSIQUE = {'annee': 'ancien-valse.wav', 'renard': 'jpop-renard.wav', 'train': 'city-pop-train.wav'}[FILM]
T.TRAVAIL = T.SORTIE / FILM; T.TRAVAIL.mkdir(exist_ok=True)
T.B = DUREE / 80  # (trajet_montage.py compte 80 temps)
m = lambda k: k * M  # la mesure k, en secondes

# ---- la voix : nom, fichier, de, à (s, dans la prise), début dans la vidéo, texte ; les textes à l'écran sont dans les compositions
MOIS = [(1.50, 3.52), (3.60, 5.56), (5.68, 7.70), (7.90, 9.88), (9.96, 11.80), (11.94, 13.92), (14.08, 16.12), (16.24, 18.30), (18.44, 20.68), (20.76, 22.72), (22.80, 25.02), (25.34, 27.50)]
T.LIGNES = {
    'annee': [('an-00', 'annee', 0.0, 1.32, 0.05, 'When should you visit Japan?', '', 1),
              *[(f'an-{i + 1:02d}', 'annee', a, z, m(i + 1) + 0.03, f'mois {i + 1}', '', 1.07 if i in (8, 10, 11) else 1) for i, (a, z) in enumerate(MOIS)],
              ('an-13', 'annee', 27.62, 28.62, m(13) + 0.05, 'Which month is yours?', '', 1), ('an-14', 'annee', 28.64, 30.24, 30.42, 'Walk through them all in my game.', '', 1),
              ('an-15', 'annee', 30.28, 30.98, 32.12, 'Link in bio.', '', 1)],
    'renard': [('rn-01', 'renard', 0.0, 1.28, 0.05, "Where's this fox running?", '', 1), ('rn-02', 'renard', 1.48, 4.50, 1.55, 'Every time he jumps, he lands in another place in Japan.', '', 1),
               ('rn-03', 'renard', 4.66, 5.84, 4.75, 'They are all real.', '', 1), ('rn-04', 'renard', 6.30, 7.0, 9.05, 'Do you know this one?', '', 1), ('rn-05', 'renard', 7.04, 7.84, 12.08, 'And this one?', '', 1),
               ('rn-06', 'renard', 7.92, 9.22, 16.62, "He's almost home.", '', 1), ('rn-07', 'renard', 9.76, 10.72, 21.12, 'Motonosumi Shrine.', '', 1),
               ('rn-08', 'renard', 10.73, 13.48, 22.2, 'It was built because a white fox asked for it in a dream.', '', 1), ('rn-09', 'renard', 13.74, 14.64, 25.12, 'Twelve places.', '', 1),
               ('rn-10', 'renard', 14.76, 15.92, 26.12, 'How many did you recognize?', '', 1), ('rn-11', 'renard', 16.18, 17.36, 27.38, 'Follow him in my game.', '', 1), ('rn-12', 'renard', 17.42, 18.20, 28.7, 'Link in bio.', '', 1)],
    'train': [('tr-01', 'train', 0.0, 2.92, 0.12, 'Imagine one night train across all of Japan.', '', 1), ('tr-02', 'train', 2.98, 4.62, 3.2, 'Next stop, Gokayama.', '', 1),
              ('tr-03', 'train', 4.78, 5.92, m(3) + 0.06, 'The Golden Pavilion.', '', 1), ('tr-04', 'train', 6.06, 6.92, m(4) + 0.06, 'Himeji Castle.', '', 1), ('tr-05', 'train', 7.06, 8.18, m(5) + 0.06, 'The Tottori dunes.', '', 1),
              ('tr-06', 'train', 8.32, 9.02, m(6) + 0.06, 'Itsukushima.', '', 1), ('tr-07', 'train', 9.14, 10.04, m(7) + 0.06, 'Dogo hot springs.', '', 1), ('tr-08', 'train', 10.14, 10.76, m(8) + 0.06, 'Beppu.', '', 1),
              ('tr-09', 'train', 10.78, 12.72, m(9) + 0.06, 'And sunrise, at Udo Shrine.', '', 1), ('tr-10', 'train', 12.92, 14.56, 24.0, "This train doesn't exist.", '', 1), ('tr-11', 'train', 14.70, 16.38, 25.74, 'But every stop is real.', '', 1),
              ('tr-12', 'train', 16.60, 18.34, 27.5, 'Walk through them, free, in my game.', '', 1), ('tr-13', 'train', 18.46, 19.74, 29.36, 'Where would you get off?', '', 1)],
}[FILM]


# ---- les bruitages de la banque RJP / Inkami : [t, sorte, force, numéro, durée]
def evenements():
    tour = lambda L, i: L[i % len(L)]
    W = (113, 109, 114, 125, 108, 110, 111, 121)
    if FILM == 'annee':
        ev = [(round(m(k) + 0.01, 3), 'paper', .55, tour((80, 81, 82, 84, 85), k)) for k in range(1, 14)] + [(round(m(k) + 0.02, 3), 'whoosh', .3, tour(W, k)) for k in range(1, 14)]
        return sorted(ev + [(0.02, 'whoosh', .3, 106, 1.5), (round(m(14), 3), 'paper', .55, 81), (round(m(14) + 0.12, 3), 'paper', .6, 145)])
    if FILM == 'renard':
        ev = [(round(m(k) + 0.01, 3), 'whoosh', .4, tour(W, k)) for k in (*range(1, 12), 14)] + [(round(m(k) + 0.16, 3), 'paper', .4, 145) for k in range(1, 12)]
        ev += [(t, 'paper', .35, i) for t, i in ((1.62, 84), (9.0, 82), (12.0, 80), (18.02, 84), (21.1, 81), (22.16, 84), (25.05, 82))] + [(28.6, 'paper', .75, 145), (28.5, 'whoosh', .35, 121)]
        return sorted(ev)
    ev = [(round(m(k) - 0.18, 3), 'whoosh', .42, tour((125, 114, 125, 121), k)) for k in range(2, 10)] + [(round(m(k) - 0.06, 3), 'paper', .3, tour((82, 84), k)) for k in range(2, 10)]
    return sorted(ev + [(3.08, 'chime', .4, 142), (24.0, 'paper', .3, 84), (25.7, 'paper', .3, 82), (27.46, 'paper', .3, 84), (29.32, 'paper', .3, 82), (29.55, 'paper', .7, 145), (30.98, 'whoosh', .42, 114)])


# ---- les sons du jeu, à leur place : [t, fichier, volume, durée (une ambiance : elle s'efface au bout)]
def jeu():
    if FILM == 'annee':
        a = lambda k, f, v: (m(k), f'boucle-{f}.wav', v, M)
        J = [a(0, 'vagues', .5), a(1, 'vagues', .6), (2.75, 'oiseau-mouette.wav', .4), a(2, 'ventDoux', .6), a(3, 'vapeur', .5), (7.0, 'tambour.wav', .45), (7.75, 'tambour.wav', .45), (9.3, 'oiseau-uguisu.wav', .6),
             (11.45, 'rame.wav', .7), (12.55, 'rame.wav', .6), a(7, 'vagues', .5), a(7, 'insectes', .3), *[(round(18.1 + 0.75 * i, 3), 'oiseau-grelots.wav', .32) for i in range(3)],
             *[(round(20.5 + 0.375 * i, 3), 'oiseau-clac.wav', .4) for i in range(5)], a(10, 'feuilles', .5), (24.9, 'oiseau-goutte.wav', .5), (25.9, 'oiseau-goutte.wav', .4),
             *[(round(m(12) + t + 0.06, 3), 'feu-boum.wav', v) for t, v in ((0.1, .75), (0.55, .6), (0.95, .7), (1.35, .6))], (28.0, 'feu-crepite.wav', .5), (m(13), 'boucle-vagues.wav', .5, 4.4)]
    elif FILM == 'renard':
        J, i = [], 0
        for k in range(14):
            de, a = (m(k) + (0.3 if k else 0.05), m(k) + (1.24 if k < 11 else 1.5)); a = 22.3 if k == 13 else a
            for t in np.arange(de, a, M / 8): J.append((round(float(t), 3), f"pas-{'sable' if k in (2, 3) else 'herbe'}-{i % 2}.wav", .4)); i += 1
        for t in np.arange(21.05, 22.3, M / 8): J.append((round(float(t), 3), f'pas-herbe-{i % 2}.wav', .4)); i += 1
        J = [x for x in J if not (21.0 <= x[0] < 21.05)]
        J += [(0.3, 'cri-kon.wav', .5), (22.8, 'cri-kon.wav', .6), (25.9, 'ebrouer.wav', .6), (28.6, 'cri-kon.wav', .6), (1.5, 'boucle-vagues.wav', .5, 1.5), (3.0, 'boucle-ventDoux.wav', .5, 1.5), (10.5, 'boucle-feuilles.wav', .4, 1.5), (16.5, 'boucle-vagues.wav', .35, 13.3)]
    else:
        J = [(25.15, 'cri-kon.wav', .5), (m(9), 'boucle-vagues.wav', .35, 9.4)]
    # les vagues, le vent, la vapeur : un bruit continu, dans la même bande que les mots ; 13 dB sous la voix (réglées à la main, elles la couvraient)
    return sorted((t, f, _ambiance(f) if f.startswith('boucle-') else v, *d) for t, f, v, *d in J)


def _ambiance(f, cible=-37.0):
    import soundfile as sf
    from scipy.signal import butter, sosfiltfilt
    x, r = sf.read(T.PUBLIC / 'sfx-jeu' / f); x = x.mean(1) if x.ndim > 1 else x
    y = sosfiltfilt(butter(4, [300, 4000], 'band', fs=r, output='sos'), x)
    return round(float(2 * 10 ** (cible / 20) / np.sqrt((y ** 2).mean())), 3)


# ---- les ambiances faites avec la vraie pluie de la banque (et un vrai train, plus bas), posées sur la piste des bruitages
def _pluie(r, n, de, bande):
    from scipy.signal import butter, sosfilt
    y = np.frombuffer(subprocess.run([T.ffmpeg(), '-v', 'error', '-ss', str(de), '-t', str(n / r + 0.5), '-i', T.PLUIE, '-f', 'f32le', '-ac', '2', '-ar', str(r), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
    y = np.resize(y, (n, 2)); y = sosfilt(butter(2, bande, 'band', fs=r, output='sos'), y, axis=0); return y / np.sqrt((y ** 2).mean())


# Le roulement du wagon : un vrai trajet en train enregistré de l'intérieur (n° 147 de la banque ; Openverse, CC0, téléchargé avec l'accord du
# propriétaire le 2027-01-01). Il est presque tout dans le grave : ses médiums sont remontés, sinon un téléphone n'en rend rien.
TRAIN = 'D:/Business/Sons-RJP-Inkami/Openverse/wheels-train/train-interior-ride_gecop_525058.mp3'


def _wagon(r, n, bande, de=8.0, egal=0.6):
    """Une bande du vrai roulement, à 0 dB ; egal : ses montées de moteur sont gardées, mais adoucies (sinon elles passent sur la voix)."""
    from scipy.signal import butter, sosfilt, sosfiltfilt
    y = np.frombuffer(subprocess.run([T.ffmpeg(), '-v', 'error', '-ss', str(de), '-t', str(n / r + 0.5), '-i', TRAIN, '-f', 'f32le', '-ac', '2', '-ar', str(r), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)[:n].astype(float)
    assert len(y) == n, 'enregistrement trop court'
    y = sosfilt(butter(4, bande, 'band', fs=r, output='sos'), y, axis=0); y /= np.sqrt((y ** 2).mean(0))
    if bande[1] < 300: y = np.repeat(y.mean(1, keepdims=True), 2, 1)  # (le grave au milieu : ses deux côtés sont en désaccord, un téléphone les annulerait)
    force = np.sqrt(sosfiltfilt(butter(1, 0.5, fs=r, output='sos'), (y ** 2).mean(1)).clip(1e-3)); y /= force[:, None] ** egal
    return y / np.sqrt((y ** 2).mean())


def tapis(piste):
    import soundfile as sf
    x, r = sf.read(piste, always_2d=True); db = lambda v: 10 ** (np.asarray(v, float) / 20) / 2  # (le chiffre écrit est 6 dB au-dessus du niveau dans la vidéo)
    n = int(DUREE * r)
    if len(x) < n: x = np.vstack([x, np.zeros((n - len(x), x.shape[1]))])
    def pose(t0, t1, y): i = int(t0 * r); y = y[:min(len(y), len(x) - i)]; x[i:i + len(y)] += y if x.shape[1] == 2 else y.mean(1, keepdims=True)
    if FILM == 'annee':  # la chute de Manai en mai, la bruine de Yakushima en juin
        for k, bande, v in ((5, [90, 2600], -27), (6, [400, 9000], -29)):
            q = int(M * r); t = np.arange(q) / r; pose(m(k), m(k + 1), _pluie(r, q, 18 + 4 * k, bande) * db(np.interp(t, [0, 0.08, M - 0.1, M], [-60, v, v, -60]))[:, None])
    if FILM == 'train':  # le vrai roulement, plus fort et plus clair dans les tunnels ; les joints des rails, « ta-tan », deux fois par mesure (un choc de la banque : cet enregistrement n'en a pas de réguliers)
        q = n; t = np.arange(q) / r; tunnel = np.zeros(q)
        for k in [*range(2, 10), 13]: tunnel = np.maximum(tunnel, np.interp(t, [m(k) - 0.34, m(k) - 0.2, m(k), m(k) + 0.16], [0, 1, 1, 0]))
        bords = np.interp(t, [0, 0.25, DUREE - 0.5, DUREE], [0, 1, 1, 0])
        parle = np.zeros(q)  # (sous la voix, 16 dB plus bas qu'elle : à 13, « Beppu » se comprenait moins ; entre deux phrases, le train revient)
        for l in json.loads((T.MONTAGE / f'src/{CODE}-voix.json').read_text(encoding='utf-8'))['lignes']: parle = np.maximum(parle, np.interp(t, [l['debut'] - 0.2, l['debut'], l['fin'], l['fin'] + 0.35], [0, 1, 1, 0]))
        libre = 8 * (1 - parle) * (1 - tunnel)
        pose(0, DUREE, sum(_wagon(r, q, bande) * db(v + libre + dv * tunnel)[:, None] for bande, v, dv in (([35, 190], -30, 7), ([190, 500], -32, 8), ([500, 1600], -35, 11))) * bords[:, None])
        choc, r2 = sf.read(CHOC, always_2d=True); choc = choc[:int(0.3 * r2)].mean(1)
        if r2 != r: choc = np.interp(np.arange(int(len(choc) * r / r2)) * r2 / r, np.arange(len(choc)), choc)
        from scipy.signal import butter, sosfilt
        choc = sosfilt(butter(2, [70, 900], 'band', fs=r, output='sos'), choc); choc *= np.exp(-np.arange(len(choc)) / r / 0.06); choc /= np.abs(choc).max()
        for k in range(26):
            for d, v in ((0, -17), (0.15, -20)):
                s0 = k * M / 2 + 0.3 + d
                if s0 < DUREE - 0.4: pose(s0, 0, np.repeat((choc * db(v))[:, None], 2, 1))
    sf.write(piste, x, r); print('ambiances posées, pic de la piste', round(np.abs(x).max(), 2))


CHOC = 'D:/Business/Sons-RJP-Inkami/Mixkit/impact/hit-weak.mp3'  # (un vrai choc sourd de la banque)


def fond(jusqua=999):
    if FILM == 'train': import train_fond; train_fond.assembler(T.TRAVAIL / 'fond.mp4', DUREE)
    else: subprocess.run([sys.executable, '-X', 'utf8', str(T.ICI / 'trajet.py'), '--monte', str(T.TRAVAIL / 'fond.mp4'), '--jusqua', str(jusqua)], check=True, env={**os.environ, 'TRAJET': FILM})
    n = subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(T.TRAVAIL / 'fond.mp4')], capture_output=True, text=True).stdout.strip(' ,\n'); print('images :', n, '/', round(DUREE * 60))


_voix = T.voix


def voix():
    """Chaque réplique à la même force dans la bande où l'on comprend les mots (300 à 4 000 Hz) : entre deux phrases d'une même prise, il y avait 6 dB."""
    import soundfile as sf
    from scipy.signal import butter, sosfiltfilt
    _voix(); j = T.MONTAGE / f'src/{CODE}-voix.json'; d = json.loads(j.read_text(encoding='utf-8'))
    for l in d['lignes']:
        x, r = sf.read(T.PUBLIC / f"voix/court/{l['nom']}.wav"); y = sosfiltfilt(butter(4, [300, 4000], 'band', fs=r, output='sos'), x)
        l['v'] = round(float(np.clip(10 ** (-23.0 / 20) / np.sqrt((y ** 2).mean()), 0.8, min(1.9, 1.05 / np.abs(x).max()))), 2)
    print('forces :', [l['v'] for l in d['lignes']]); j.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')


T.fond, T.evenements, T.tapis, T.voix = fond, evenements, tapis, voix
T.JEU = sorted({x[1] for x in jeu()})

if __name__ == '__main__':
    (T.MONTAGE / f'src/{CODE}-jeu.json').write_text(json.dumps([[x[0], f'sfx-jeu/{x[1]}', *x[2:]] for x in jeu()]), encoding='utf-8')
    T.main()
