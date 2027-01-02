"""« Ancien Japon » en valse, pour « When to visit Japan, month by month »
(2026-12-31, outils/video/balade/plan-travelings.md) : la caméra tourne, la
musique aussi.

Les instruments et les accords d'ancien_japon.py, et son refrain récrit à
trois temps : 80 battements par minute, une mesure = 2,25 s = un mois (135
images). 15 mesures (33,75 s) : le koto seul (1) · douze mois, une couche de
plus tous les trois mois : koto et flûte, puis contrebasse et taiko, puis
harpe et cordes, puis chœur et grelots · la fin (2), dont la dernière mesure
s'éteint pour rejoindre la première (la vidéo tourne en boucle).

    python outils/video/musique/ancien_valse.py --mix

Sortie (hors de git) : videos/musique/ancien-valse.wav à −16 LUFS.
"""
import sys
from pathlib import Path

import numpy as np
from pytheory import DrumSound as D
from pytheory import Score

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ancien_japon as aj  # noqa: E402
import commun as c  # noqa: E402

NOM, BPM, MESURES = "ancien-valse", 80, 15
TOTAL = MESURES * 3
GRILLE = ["Dm", "Dm", "Bbmaj7", "C", "Dm", "Gm7", "Bbmaj7", "C", "Am7", "Dm", "Bbmaj7", "C", "Am7", "Dm", "Dm"]
SECTIONS = [("intro", 0, 1), ("mois", 1, 13), ("fin", 13, 15)]
VOLUMES = {"koto": 0.56, "flute": 0.68, "harpe": 0.32, "cordes": 0.3, "violoncelle": 0.3, "basse": 0.24,
           "choeur": 0.4, "kalimba": 0.32, "bol": 0.3, "taiko": 0.6, "percus": 0.34}
# le refrain d'ancien Japon, à trois temps (gamme hirajoshi de ré, avec le sol du sol mineur évité)
AIR = [("A4", 1), ("D5", 1), ("E5", 1),
       ("F5", 2), ("E5", 1), ("D5", 1), ("Bb4", 1), ("A4", 1), ("E5", 1), ("D5", .5), ("E5", .5), ("A4", 1), ("D5", 2), (None, 1),
       ("D5", .5), ("F5", .5), ("Bb5", 1), ("A5", 1), ("F5", 1), ("D5", 1), ("F5", 1), ("E5", 1), ("D5", .5), ("E5", .5), ("A4", 1), ("E5", 2), ("A4", 1),
       ("A5", 1.5), ("F5", .5), ("A5", 1), ("Bb5", 1), ("A5", .5), ("F5", .5), ("D5", 1), ("E5", 1), ("F5", .5), ("E5", .5), ("D5", 1), ("E5", 2), ("A4", 1),
       ("D5", 3), (None, 3)]
assert c.duree_ligne(AIR) == TOTAL, c.duree_ligne(AIR)


def air():
    ev, t = [], 0.0
    for note, d in AIR:
        if note:
            fort = 0 if t < 3 else 4 if t < 12 else 8
            ev.append((t, note, d, 82 + fort + (8 if t % 3 == 0 else 0) - (5 if d >= 2 else 0)))
        t += d
    return ev


def changements():
    return [m * 3 for m in range(MESURES) if m == 0 or GRILLE[m] != GRILLE[m - 1]] + [TOTAL]


def resonant(parties, evenements, resonance):
    """Les notes pincées, sur plusieurs voix, étouffées juste après un changement d'accord."""
    ch, ev = changements(), sorted(evenements, key=lambda e: e[0])
    for k, part in enumerate(parties):
        liste, pose = ev[k::len(parties)], []
        for i, (t, q, d, v) in enumerate(liste):
            suivant = liste[i + 1][0] if i + 1 < len(liste) else TOTAL + 6
            apres = next((x for x in ch if x > t + 1e-6), TOTAL)
            pose.append((t, q, min(max(d, resonance), suivant - t, max(d, apres + 0.12 - t)), v))
        c.placer(part, pose, TOTAL)


def construire(score):
    V, A = VOLUMES, aj.ARPEGES
    # le koto : six croches par mesure, il tourne du début à la fin
    ev = []
    for m, nom in enumerate(GRILLE):
        if m == MESURES - 1:
            ev += [(m * 3 + k * .5, n, 3 - k * .5, 66 - 6 * k) for k, n in enumerate(["D3", "A3", "D4"])]
            continue
        for k, n in enumerate([A[nom][i] for i in (0, 1, 2, 3, 4, 3)]):
            ev.append((m * 3 + k * .5, n, .5, 86 if k == 0 else 66 if k % 2 == 0 else 58))
    resonant(aj.voix(score, "koto", 5, instrument="koto", volume=V["koto"], pan=-0.25, reverb=0.3, reverb_type="hall", lowpass=7000, humanize=0.2), ev, 2.2)
    # la flûte : l'air, dès la première image
    c.placer(score.part("flute", instrument="flute", volume=V["flute"], pan=0.12, reverb=0.4, reverb_type="hall", noise_mix=0.05, lowpass=9000, humanize=0.2), air(), TOTAL)
    # la contrebasse sur le premier temps, puis la quinte (dès avril : les trois premiers mois sont légers)
    ev = []
    for m in range(1, 14):
        f, q = aj.FONDAMENTALE[GRILLE[m]], aj.QUINTE[GRILLE[m]]
        ev.append((m * 3, f + "2", 2 if m >= 4 else 3, 92 if m >= 4 else 78))
        if m >= 4 and m < 13: ev.append((m * 3 + 2, q + "2", 1, 66))
    c.placer(score.part("basse", instrument="upright_bass", volume=V["basse"], lowpass=800, humanize=0.2), ev, TOTAL)
    # la harpe : une montée au début de chaque mois, dès juillet
    ev = []
    for m in range(7, 14):
        for k, n in enumerate([c.transposer(x, 12) for x in aj.VOICINGS[GRILLE[m]]]): ev.append((m * 3 + k * .25, n, .25, 52 + 6 * k))
    resonant(aj.voix(score, "harpe", 4, instrument="harp", volume=V["harpe"], pan=0.35, humanize=0.2), ev, 2.4)
    # les cordes, de plus en plus présentes ; le violoncelle dès juillet ; le chœur dès octobre
    c.placer(score.part("cordes", instrument="string_ensemble", volume=V["cordes"], lowpass=4000, reverb=0.45, reverb_type="hall", humanize=0.2),
             [(m * 3, aj.VOICINGS[GRILLE[m]], 3, 40 + 2.6 * m if m < 13 else 56 - 14 * (m - 13)) for m in range(1, MESURES)], TOTAL)
    c.placer(score.part("violoncelle", instrument="cello", volume=V["violoncelle"], pan=-0.1, reverb=0.35, reverb_type="hall", humanize=0.2),
             [(m * 3, aj.FONDAMENTALE[GRILLE[m]] + "2", 3, 62) for m in range(7, 14)], TOTAL)
    c.placer(score.part("choeur", instrument="choir", volume=V["choeur"], lowpass=3500, envelope="pad"), [(m * 3, aj.VOICINGS[GRILLE[m]][1:], 3, 60) for m in range(10, 14)], TOTAL)
    # le kalimba : un écho sur les deuxième et troisième temps des mois d'été et d'automne
    ev = []
    for m in range(4, 13):
        h = [c.transposer(x, 12) for x in aj.VOICINGS[GRILLE[m]][-2:]]
        ev += [(m * 3 + 1, h[0], 1, 60), (m * 3 + 2, h[1], 1, 56)]
    resonant(aj.voix(score, "kalimba", 3, instrument="kalimba", volume=V["kalimba"], pan=0.4, humanize=0.2), ev, 1.5)
    c.placer(score.part("bol", instrument="singing_bowl", volume=V["bol"], pan=-0.3), [(0, "D5", 12, 66), (12, "D5", 9, 62), (21, "D5", 9, 64), (30, "D5", 9, 66), (39, "D5", 6, 64)], TOTAL)
    # le taiko : UN, deux, trois ; les bois sur deux et trois ; les grelots dès octobre
    ev = []
    for m in range(1, 14):
        t, k = m * 3, (0 if m < 4 else 8 if m < 7 else 14 if m < 10 else 20)
        ev += [(t, D.LOW_TOM, 1 if m >= 4 else 3, 72 + k)]
        if m >= 4 and m < 13: ev += [(t + 1, D.MID_TOM, 1, 34 + k / 2), (t + 2, D.MID_TOM, 1, 38 + k / 2)]
    c.placer(score.part("taiko", volume=V["taiko"], reverb=0.35, reverb_type="hall", lowpass=2500, humanize=0.1), ev, TOTAL)
    ev = [(0, D.WIND_CHIMES, 3, 56)]
    for m in range(1, 13):
        t = m * 3
        if m < 4: ev += [(t + 1, D.CLAVE, 1, 34), (t + 2, D.CLAVE, 1, 38)]
        elif m < 10: ev += [(t + k * .5, D.SHAKER, .5, 40 if k % 2 else 26) for k in range(6)]
        else: ev += [(t + k * .5, D.TAMBOURINE if k in (2, 4) else D.SHAKER, .5, 44 if k in (2, 4) else 30) for k in range(6)]
    ev.append((39, D.WIND_CHIMES, 4, 54))
    c.placer(score.part("percus", volume=V["percus"], reverb=0.3, reverb_type="hall", highpass=300, humanize=0.1), ev, TOTAL)
    return score


def rendre(p, seul=None):
    """Comme commun.rendre, avec des mesures à trois temps."""
    c.preparer_moteur()
    score = Score("4/4", bpm=BPM, drum_humanize=0.15)
    construire(score)
    if seul: score.parts = {n: q for n, q in score.parts.items() if n.split("~")[0] == seul}
    score.ring_out(4)
    son = score.render().astype(np.float64)
    e = int(c.TAUX * 0.01); son[:e] *= np.linspace(0, 1, e)[:, None]
    fin = int(c.TAUX * TOTAL * 60 / BPM)
    if len(son) > fin: son[fin:] *= np.linspace(1, 0, len(son) - fin)[:, None] ** 2
    return son


if __name__ == "__main__":
    c.rendre = rendre
    c.produire(sys.modules[__name__])
