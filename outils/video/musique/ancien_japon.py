"""« Ancien Japon » : thème musical pour les vidéos, composé avec PyTheory.

Demande du propriétaire (2026-12-04) : une nouvelle musique « ancien Japon »,
plus calme que l'ancienne (le thème à 120 BPM des vidéos du jeu et de Japan
Daily), avec beaucoup d'instruments qui s'accordent, entraînante, qui reste
en tête. Inspirations données : « Yue Po » (Herons) et « Sakuya3 » ; la
mélodie est originale (aucune n'a été copiée), seul le style est repris :
koto, flûte en bambou, cordes douces, bol de temple, percussions légères.

Écriture : ré mineur, mélodie sur la gamme hirajoshi de ré (ré, mi, fa, la,
si♭), 84 BPM, 28 mesures (80 s) :
  intro (2) · A : le refrain (8) · B : le koto chante (8) · A' : le refrain
  complet (8) · fin (2).
Le refrain arrive à 5,7 s ; un passage de 15 s pris n'importe où reste
joli, pour couper dans les vidéos.

    python outils/video/musique/ancien_japon.py            # mix + pistes séparées
    python outils/video/musique/ancien_japon.py --mix      # le mix seulement

Sorties (videos/, hors de git) : videos/musique/ancien-japon.wav (−16 LUFS,
crête ≤ −1,5 dBTP ; à poser vers −20 LUFS dans un montage, comme les autres
musiques) et videos/musique/pistes/<instrument>.wav, au même gain, pour
vérifier l'équilibre. Aucun droit à payer, aucun crédit : la partition est
originale et tout le son est calculé (PyTheory, licence MIT).

Quatre réglages du moteur de PyTheory 0.59 (voir preparer_moteur) :
- son bus de sortie compresse puis remet chaque rendu au même niveau crête,
  ce qui empêchait de comparer les instruments : il est remplacé par le seul
  retrait du continu, le niveau est réglé ici ;
- une note pincée (koto, harpe, kalimba, bol) s'arrête net à la fin de sa
  durée écrite, avec un clic : ces notes sont réparties sur plusieurs voix
  pour qu'elles résonnent (placer_resonant), étouffées juste après un
  changement d'accord, et leurs 40 dernières millisecondes sont fondues ;
- son koto (Karplus-Strong) sonne trop haut, de +5 cents dans le grave à
  +49 cents (un quart de ton) au ré 6 : chaque note est réaccordée ;
- le vibrato de sa flûte grandit sans fin (±90 cents après 2 s) : la flûte
  est refaite (shakuhachi).
Pour vérifier la justesse : une note seule rendue, sa fréquence mesurée par
FFT sur la partie tenue (koto, harpe, kalimba, flûte à moins de 2 cents).
"""
import importlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from pytheory import Chord, DrumSound, Score, Tone

RACINE = Path(__file__).resolve().parents[3]
SORTIE = RACINE / "videos" / "musique"
BPM = 84
MESURES = 28
TOTAL = MESURES * 4  # en temps
TAUX = 44100
CIBLE_LUFS = -16.0
CRETE_MAX = -1.5  # dBTP

# --- Harmonie --------------------------------------------------------------
INTRO = ["Dm", "Bbmaj7"]
GRILLE_A = ["Dm", "Bbmaj7", "C", "Dm", "Dm", "Bbmaj7", "C", "Dm"]
GRILLE_B = ["Bbmaj7", "C", "Am7", "Dm", "Gm7", "Bbmaj7", "C", "C"]
FIN = ["Dm", "Dm"]
GRILLE = INTRO + GRILLE_A + GRILLE_B + GRILLE_A + FIN
DEBUT_A1, DEBUT_B, DEBUT_A2, DEBUT_FIN = 2, 10, 18, 26  # en mesures

# Accords tenus (cordes, chœur), en registre medium.
VOICINGS = {
    "Dm": ["D3", "A3", "D4", "F4"],
    "Bbmaj7": ["Bb2", "F3", "A3", "D4"],
    "C": ["C3", "G3", "C4", "E4"],
    "Am7": ["A2", "E3", "G3", "C4"],
    "Gm7": ["G2", "D3", "F3", "Bb3"],
}
# Koto : un arpège de croches par accord. Les cordes résonnent les unes sur
# les autres : aucun demi-ton voisin (quintes et secondes ouvertes, le son
# d'un koto accordé). Ré mineur sans mi : le fa du refrain, tenu sur le
# 3e temps, frottait contre lui (une neuvième mineure).
ARPEGES = {
    "Dm": ["D3", "A3", "D4", "F4", "A4", "F4", "D4", "A3"],
    "Bbmaj7": ["Bb2", "F3", "Bb3", "D4", "F4", "D4", "Bb3", "F3"],
    "C": ["C3", "G3", "C4", "E4", "G4", "E4", "C4", "G3"],
    "Am7": ["A2", "E3", "A3", "C4", "E4", "C4", "A3", "E3"],
    "Gm7": ["G2", "D3", "G3", "Bb3", "D4", "Bb3", "G3", "D3"],
}
FONDAMENTALE = {"Dm": "D", "Bbmaj7": "Bb", "C": "C", "Am7": "A", "Gm7": "G"}
QUINTE = {"Dm": "A", "Bbmaj7": "F", "C": "G", "Am7": "E", "Gm7": "D"}

# --- Mélodies (note, durée en temps) ----------------------------------------
# Le refrain, à la flûte. Les mesures 1 et 5 sont identiques (c'est ce qui
# reste en tête) ; la phrase 2 monte jusqu'au la aigu puis retombe comme la 1.
REFRAIN = [
    [("A4", 1), ("D5", .5), ("E5", .5), ("F5", 1.5), ("E5", .5)],
    [("D5", 1), ("A4", .5), ("Bb4", .5), ("A4", 2)],
    [("E5", 1), ("D5", .5), ("E5", .5), ("A4", 2)],
    [("D5", 3), (None, 1)],
    [("A4", 1), ("D5", .5), ("E5", .5), ("F5", 1.5), ("E5", .5)],
    [("D5", .5), ("F5", .5), ("A5", 2), ("Bb5", .5), ("A5", .5)],
    [("E5", 1), ("F5", .5), ("E5", .5), ("D5", 1), ("A4", 1)],
    [("D5", 3), (None, 1)],
]
# La partie B : le koto chante plus haut, la flûte répond en notes longues.
CHANT_B = [
    [("D5", .5), ("F5", .5), ("A5", 1), ("F5", .5), ("D5", .5), ("F5", 1)],
    [("E5", .5), ("D5", .5), ("E5", 1), ("D5", .5), ("A4", .5), ("E5", 1)],
    [("E5", 1), ("A5", 1), ("E5", .5), ("D5", .5), ("A4", 1)],
    [("F5", .5), ("E5", .5), ("D5", 2), ("A4", 1)],
    [("D5", .5), ("F5", .5), ("Bb5", 1), ("A5", .5), ("F5", .5), ("D5", 1)],
    [("F5", .5), ("A5", .5), ("D6", 1.5), ("Bb5", .5), ("A5", 1)],
    [("A5", 1), ("E5", 1), ("D5", 1), ("E5", 1)],
    [("E5", 2), (None, 2)],
]
REPONSE_B = [  # flûte, mesures 5 à 8 de B
    [("D5", 2), ("Bb4", 2)],
    [("F5", 2), ("D5", 2)],
    [("E5", 2), ("C5", 2)],
    [("E5", 3), ("A4", 1)],
]
# Le kalimba remplit le silence au bout des phrases du refrain, dans A'.
CASCADE = [("A5", .5), ("F5", .5), ("E5", .5), ("D5", .5)]

# Volumes des instruments (réglés en mesurant les pistes séparées).
VOLUMES = {
    "koto": 0.56, "flute": 0.68, "koto_chant": 1.35, "harpe": 0.3,
    "cordes": 0.3, "violoncelle": 0.3, "basse": 0.21, "choeur": 0.4,
    "kalimba": 0.3, "bol": 0.3, "taiko": 0.55, "percus": 0.32,
}
PINCES = {"pluck_wave", "harp_wave", "kalimba_wave",
          "singing_bowl_strike_wave", "singing_bowl_ring_wave"}


def shakuhachi(hz, n, crete):
    """La flûte, refaite : celle de PyTheory ajoute son vibrato à la
    fréquence multipliée par le temps (sin(2π(f + vib)·t)), si bien qu'il
    grandit tout au long de la note (±90 cents après 2 s). Ici la phase est
    intégrée : vibrato de ±12 cents à 5 Hz, qui s'installe après 0,3 s ;
    une attaque qui monte vers la note depuis 30 cents plus bas en 60 ms
    (le geste d'une flûte en bambou) ; souffle autour de la note et un peu
    d'air à l'attaque."""
    from scipy.signal import butter, lfilter
    t = np.arange(n) / TAUX
    rng = np.random.default_rng(int(hz * 100) % 2**31)
    profondeur = (2 ** (12 / 1200) - 1) * np.clip((t - 0.3) / 0.5, 0, 1)
    montee = 2 ** (-0.3 / 12 * np.exp(-t / 0.06))
    f = hz * montee * (1 + profondeur * np.sin(2 * np.pi * 5.0 * t))
    phase = 2 * np.pi * np.cumsum(f) / TAUX
    onde = (0.7 * np.sin(phase) + 0.12 * np.sin(2 * phase + 0.4)
            + 0.1 * np.sin(3 * phase + 1.1) + 0.03 * np.sin(4 * phase + 2.0))
    souffle = rng.normal(0, 0.15, n)
    bw = max(100, hz * 0.3)
    b, a = butter(2, [max(20, hz - bw), min(TAUX / 2 - 1, hz + bw)], btype="band", fs=TAUX)
    onde += lfilter(b, a, souffle)
    b, a = butter(2, 2500, btype="high", fs=TAUX)  # l'air de l'attaque
    onde += lfilter(b, a, rng.normal(0, 0.05, n)) * np.exp(-t / 0.08)
    onde /= max(1e-9, np.abs(onde).max())
    return (crete * onde).astype(np.int16)


def preparer_moteur():
    # (importlib : « pytheory.play » désigne aussi une fonction du paquet)
    jeu = importlib.import_module("pytheory.play")
    jeu._master_bus = lambda s, **_: np.stack(
        [jeu._dc_block(s[:, 0]), jeu._dc_block(s[:, 1])], axis=1)
    if getattr(jeu, "_fondu_ancien_japon", False):
        return
    origine = jeu._synth_wave_cached

    def corrigee(synth_fn, hz, n_samples, skw):
        nom = getattr(synth_fn, "__name__", "")
        if nom == "flute_wave":
            return shakuhachi(hz, n_samples, jeu.SAMPLE_PEAK)
        if nom not in PINCES:
            return origine(synth_fn, hz, n_samples, skw)
        if nom == "pluck_wave":
            # Karplus-Strong de PyTheory : une boucle de int(44100/hz)
            # échantillons, qui sonne à 44100/(période − 0,5) Hz : trop haut,
            # jusqu'à un quart de ton dans l'aigu (mesuré : ré 6 +49 cents).
            # On fabrique la note puis on l'étire du rapport d'erreur.
            r = (jeu.SAMPLE_RATE / (int(jeu.SAMPLE_RATE / hz) - 0.5)) / hz
            m = int(np.ceil(n_samples / r)) + 2
            brute = origine(synth_fn, hz, m, skw)
            onde = np.interp(np.arange(n_samples) / r, np.arange(len(brute)),
                             brute.astype(np.float64))
        else:
            brute = origine(synth_fn, hz, n_samples, skw)
            onde = brute.astype(np.float64)
        n = min(len(onde) // 4, int(TAUX * 0.04))
        if n > 8:  # fondu de fin (calculé en flottants : l'onde est en entiers)
            onde[-n:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, n))
        return onde.astype(brute.dtype)

    jeu._synth_wave_cached = corrigee
    jeu._fondu_ancien_japon = True


def accord(noms):
    return Chord([Tone.from_string(n) for n in noms])


def placer(part, evenements):
    """Pose des évènements (début en temps, quoi, durée, vélocité) sur une
    partie, avec les silences entre eux. « quoi » : une note, une liste de
    notes (accord) ou un DrumSound."""
    curseur = 0.0
    for debut, quoi, duree, vel in sorted(evenements, key=lambda e: e[0]):
        if debut < curseur - 1e-6:
            raise ValueError(f"{part.name} : chevauchement à {debut}")
        if debut > curseur + 1e-6:
            part.rest(debut - curseur)
        if isinstance(quoi, DrumSound):
            part.hit(quoi, duree, velocity=vel)
        elif isinstance(quoi, list):
            part.add(accord(quoi), duree, velocity=vel)
        else:
            part.add(quoi, duree, velocity=vel)
        curseur = debut + duree
    if curseur < TOTAL:
        part.rest(TOTAL - curseur)


def voix(score, nom, n, **reglages):
    """n parties identiques (« nom~1 »…) pour faire résonner un instrument."""
    return [score.part(f"{nom}~{k + 1}", **reglages) for k in range(n)]


def changement_accord(t):
    """Le temps où l'accord change après t (la fin du morceau sinon)."""
    m = int(t // 4) + 1
    while m < MESURES and GRILLE[m] == GRILLE[m - 1]:
        m += 1
    return m * 4


def placer_resonant(parties, evenements, resonance):
    """Notes pincées qui résonnent : réparties à tour de rôle sur les voix,
    chacune dure « resonance » temps, ou jusqu'à la note suivante de sa voix ;
    elle est étouffée juste après un changement d'accord, comme un musicien
    pose la main sur ses cordes (sinon elle frotte contre l'accord suivant)."""
    ev = sorted(evenements, key=lambda e: e[0])
    for k, part in enumerate(parties):
        liste = ev[k::len(parties)]
        allongees = []
        for j, (debut, quoi, duree, vel) in enumerate(liste):
            suivant = liste[j + 1][0] if j + 1 < len(liste) else debut + 99
            etouffee = changement_accord(debut) + 0.12
            longueur = min(max(duree, resonance), suivant - debut, max(duree, etouffee - debut))
            allongees.append((debut, quoi, longueur, vel))
        placer(part, allongees)


def phrase(mesures, mesure0, vel=88, accent=8):
    """Une liste de mesures (note, durée) en évènements ; la première note de
    chaque mesure un peu plus forte, les notes longues un peu plus douces."""
    ev = []
    for i, m in enumerate(mesures):
        t = (mesure0 + i) * 4
        for j, (note, d) in enumerate(m):
            if note is not None:
                v = vel + (accent if j == 0 else 0) - (6 if d >= 2 else 0)
                ev.append((t, note, d, v))
            t += d
    return ev


def construire():
    score = Score("4/4", bpm=BPM, drum_humanize=0.15)
    V = VOLUMES

    # Koto : l'arpège qui tient tout le morceau (le moteur entraînant).
    reglage = dict(instrument="koto", volume=V["koto"], pan=-0.25, reverb=0.3,
                   reverb_type="hall", lowpass=7000, humanize=0.2)
    ev = []
    for m, nom in enumerate(GRILLE):
        if m == MESURES - 1:  # dernière mesure : un accord égrené qui sonne
            for k, n in enumerate(["D3", "A3", "D4", "F4", "A4"]):
                ev.append((m * 4 + k * .25, n, 4 - k * .25, 72 - 4 * k))
            continue
        douceur = -20 if DEBUT_B <= m < DEBUT_A2 else 0  # sous le chant de B
        for k, n in enumerate(ARPEGES[nom]):
            v = (84 if k == 0 else 68 if k % 2 == 0 else 60) + douceur
            ev.append((m * 4 + k * .5, n, .5, v))
    placer_resonant(voix(score, "koto", 5, **reglage), ev, 2.5)

    # Flûte en bambou (souffle léger) : le refrain, puis la réponse de B.
    flute = score.part("flute", instrument="flute", volume=V["flute"], pan=0.12,
                       reverb=0.4, reverb_type="hall", noise_mix=0.05,
                       lowpass=9000, humanize=0.2)
    ev = phrase(REFRAIN, DEBUT_A1, vel=84)
    ev += phrase(REPONSE_B, DEBUT_B + 4, vel=70)
    ev += phrase(REFRAIN, DEBUT_A2, vel=92)
    ev.append((DEBUT_FIN * 4 + 4, "D5", 4, 66))  # dernière note, tenue
    placer(flute, ev)

    # Koto chanteur (partie B), au-dessus de l'arpège.
    reglage = dict(instrument="koto", volume=V["koto_chant"], pan=0.2,
                   reverb=0.35, reverb_type="hall", lowpass=8000, humanize=0.2)
    placer_resonant(voix(score, "koto_chant", 3, **reglage),
                    phrase(CHANT_B, DEBUT_B, vel=96), 1)

    # Harpe : un arpège montant au début des mesures de B, et une sur deux de A'.
    reglage = dict(instrument="harp", volume=V["harpe"], pan=0.35, humanize=0.2)
    ev = []
    for m in list(range(DEBUT_B, DEBUT_A2)) + list(range(DEBUT_A2, DEBUT_FIN, 2)):
        montee = [Tone.from_string(n).add(12).full_name for n in VOICINGS[GRILLE[m]]]
        for k, n in enumerate(montee):
            ev.append((m * 4 + k * .25, n, .25, 52 + 6 * k))
    placer_resonant(voix(score, "harpe", 4, **reglage), ev, 3)

    # Cordes : des accords tenus, de plus en plus présents.
    cordes = score.part("cordes", instrument="string_ensemble", volume=V["cordes"],
                        lowpass=4000, reverb=0.45, reverb_type="hall", humanize=0.2)
    ev = []
    for m, nom in enumerate(GRILLE):
        v = 40 if m < DEBUT_A1 else 52 if m < DEBUT_B else 62 if m < DEBUT_A2 else 70
        if m >= DEBUT_FIN:
            v = 56 if m == DEBUT_FIN else 44
        ev.append((m * 4, VOICINGS[nom], 4, v))
    placer(cordes, ev)

    # Violoncelle : une basse tenue dans B et A'.
    cello = score.part("violoncelle", instrument="cello", volume=V["violoncelle"],
                       pan=-0.1, reverb=0.35, reverb_type="hall", humanize=0.2)
    placer(cello, [(m * 4, FONDAMENTALE[GRILLE[m]] + "2", 4, 60 if m < DEBUT_A2 else 66)
                   for m in range(DEBUT_B, DEBUT_FIN + 1)])

    # Contrebasse pincée : le pas tranquille (fondamentale, rebond, quinte).
    basse = score.part("basse", instrument="upright_bass", volume=V["basse"],
                       lowpass=800, humanize=0.2)
    ev = []
    for m in range(DEBUT_A1, DEBUT_FIN):
        f = FONDAMENTALE[GRILLE[m]]
        ev += [(m * 4, f + "2", 1.5, 92), (m * 4 + 1.5, f + "2", .5, 66),
               (m * 4 + 2, QUINTE[GRILLE[m]] + "2", 2, 78)]
    ev.append((DEBUT_FIN * 4, "D2", 4, 80))
    placer(basse, ev)

    # Chœur très doux, seulement dans le refrain complet.
    choeur = score.part("choeur", instrument="choir", volume=V["choeur"], lowpass=3500,
                           envelope="pad")
    placer(choeur, [(m * 4, VOICINGS[GRILLE[m]][1:], 4, 60)
                    for m in range(DEBUT_A2, DEBUT_FIN)])

    # Kalimba : la petite cascade au bout des phrases de A', puis le début du
    # refrain en écho, très doux, dans la fin.
    reglage = dict(instrument="kalimba", volume=V["kalimba"], pan=0.4, humanize=0.2)
    ev = []
    for m in (DEBUT_A2 + 3, DEBUT_A2 + 7):
        t = m * 4 + 2
        for n, d in CASCADE:
            ev.append((t, n, d, 74))
            t += d
    t = DEBUT_FIN * 4
    for n, d in REFRAIN[0]:
        ev.append((t, n, d, 58))
        t += d
    placer_resonant(voix(score, "kalimba", 3, **reglage), ev, 2)

    # Bol de temple (rin) : le début de chaque partie, et la toute fin.
    bol = score.part("bol", instrument="singing_bowl", volume=V["bol"], pan=-0.3)
    temps = [0, DEBUT_A1, DEBUT_B, DEBUT_A2, MESURES - 1]
    placer(bol, [(m * 4, "D5", (temps[i + 1] - m) * 4 if i + 1 < len(temps) else 8,
                  70 if m < MESURES - 1 else 60) for i, m in enumerate(temps)])

    # Taiko (tom grave) : une pulsation douce, un peu plus présente dans A'.
    taiko = score.part("taiko", volume=V["taiko"], reverb=0.35, reverb_type="hall",
                       lowpass=2500, humanize=0.1)
    ev = []
    T, M = DrumSound.LOW_TOM, DrumSound.MID_TOM
    for m in range(DEBUT_A1, DEBUT_FIN + 1):
        t = m * 4
        if m >= DEBUT_FIN:
            ev.append((t, T, 4, 80))
        elif m < DEBUT_B:
            ev += [(t, T, 2, 78), (t + 2, T, 2, 56)]
        elif m < DEBUT_A2:
            ev += [(t, T, 1.5, 80), (t + 1.5, T, .5, 48), (t + 2, T, 2, 64)]
        else:
            ev += [(t, T, 1.5, 90), (t + 1.5, T, .5, 54), (t + 2, T, 1.5, 74),
                   (t + 3.5, M, .5, 46)]
    placer(taiko, ev)

    # Petites percussions : shaker en croches (B et A'), bois frappés
    # (hyoshigi) au bout des phrases de A, carillon et bâton de pluie aux passages.
    percus = score.part("percus", volume=V["percus"], reverb=0.3,
                        reverb_type="hall", highpass=300, humanize=0.1)
    ev = [(0, DrumSound.WIND_CHIMES, 4, 60)]
    for m in range(DEBUT_B, DEBUT_FIN):
        if m == DEBUT_A2 - 1:
            ev.append((m * 4, DrumSound.RAINSTICK_SLOW, 4, 62))
            continue
        for k in range(8):
            ev.append((m * 4 + k * .5, DrumSound.SHAKER, .5, 40 if k % 2 else 28))
    for m in (DEBUT_A1 + 3, DEBUT_A1 + 7):
        ev += [(m * 4 + 3, DrumSound.CLAVE, .5, 56), (m * 4 + 3.5, DrumSound.CLAVE, .5, 44)]
    ev.append((DEBUT_FIN * 4, DrumSound.WIND_CHIMES, 4, 52))
    placer(percus, ev)

    return score


def mesurer(chemin):
    """Sonie intégrée (LUFS) et crête vraie (dBTP) mesurées par ffmpeg."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(chemin),
                        "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8",
                       errors="replace")
    lufs = crete = None
    for ligne in r.stderr.splitlines()[-20:]:
        ligne = ligne.strip()
        if ligne.startswith("I:"):
            lufs = float(ligne.split()[1])
        if ligne.startswith("Peak:"):
            crete = float(ligne.split()[1])
    return lufs, crete


def ecrire(chemin, son):
    chemin.parent.mkdir(parents=True, exist_ok=True)
    wavfile.write(chemin, TAUX, (np.clip(son, -1, 1) * 32767).astype(np.int16))


def rendre(seul=None):
    """Le son de la partition, avant mastering ; « seul » : un instrument."""
    score = construire()
    if seul:
        score.parts = {n: p for n, p in score.parts.items() if n.split("~")[0] == seul}
    score.ring_out(4)
    son = score.render().astype(np.float64)
    debut = int(TAUX * 0.01)  # 10 ms d'entrée, pour ne pas commencer par un clic
    son[:debut] *= np.linspace(0, 1, debut)[:, None]
    fin = int(TAUX * (TOTAL * 60 / BPM))  # fondu sur la traîne
    if len(son) > fin:
        son[fin:] *= np.linspace(1, 0, len(son) - fin)[:, None] ** 2
    return son


def main():
    preparer_moteur()
    son = rendre()
    brut = SORTIE / "ancien-japon-brut.wav"
    echelle = 0.5 / max(1e-9, np.abs(son).max())
    ecrire(brut, son * echelle)
    lufs, crete = mesurer(brut)
    brut.unlink()
    gain = CIBLE_LUFS - lufs
    if crete + gain > CRETE_MAX:
        print(f"attention : il manque {crete + gain - CRETE_MAX:.1f} dB de marge,"
              " le mix sera moins fort que la cible")
        gain = CRETE_MAX - crete
    facteur = echelle * 10 ** (gain / 20)
    final = SORTIE / "ancien-japon.wav"
    ecrire(final, son * facteur)
    lufs2, crete2 = mesurer(final)
    print(f"mix : {final}  {len(son) / TAUX:.1f} s  {lufs2} LUFS  crête {crete2} dBTP")
    if "--mix" in sys.argv:
        return
    bilan = {}
    for nom in VOLUMES:
        chemin = SORTIE / "pistes" / f"{nom}.wav"
        ecrire(chemin, rendre(nom) * facteur)
        bilan[nom] = mesurer(chemin)
        print(f"  {nom:12s} {bilan[nom][0]} LUFS  crête {bilan[nom][1]} dBTP")
    (SORTIE / "pistes" / "bilan.json").write_text(json.dumps(bilan, indent=1))


if __name__ == "__main__":
    main()
