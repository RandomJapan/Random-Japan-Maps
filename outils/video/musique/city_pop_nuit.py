"""« City pop de nuit » : troisième musique des vidéos, composée avec PyTheory.

Demande du propriétaire (2026-12-04) : deux autres musiques, chacune d'une
ambiance différente, pour choisir selon le thème de la vidéo. Celle-ci :
la ville la nuit, détendue et un peu nostalgique, dans le style de la city
pop japonaise des années 80 (piano électrique, basse qui groove, guitare
« cutting », synthé doux), pour les villes, les néons, les trains, les
cafés, les vidéos calmes mais modernes.

Écriture : do majeur, 100 BPM (un temps = 0,6 s, une mesure = 2,4 s),
28 mesures (67 s) :
  intro (2) · refrain (8), dès 4,8 s · couplet au vibraphone (8) ·
  refrain complet, avec cordes et cuivres (8) · fin sur un accord qui reste
  en l'air (2).
Le refrain suit le « 丸サ進行 » (IVmaj7 – III7 – vi7 – v7 I7 : Fmaj7 E7
Am7 Gm7 C7), la suite d'accords de la city pop et de la J-pop d'aujourd'hui ;
le couplet tourne en ii–V–I. Les accords prennent leurs neuvièmes ; la
mélodie est originale.

    python outils/video/musique/city_pop_nuit.py         # mix + pistes
    python outils/video/musique/city_pop_nuit.py --mix   # le mix seulement

Sortie (hors de git) : videos/musique/city-pop-nuit.wav à −16 LUFS (à poser
vers −20 LUFS dans un montage) ; videos/musique/pistes-city-pop-nuit/ pour
l'équilibre. Le moteur et ses corrections : commun.py.
"""
import sys
from pathlib import Path

from pytheory import DrumSound as D

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402

NOM = "city-pop-nuit"
BPM = 100
INTRO, REFRAIN1, COUPLET, REFRAIN2, FIN = 0, 2, 10, 18, 26
MESURES = 28
TOTAL = MESURES * 4
TRAINE = 5
SECTIONS = [("intro", INTRO, REFRAIN1), ("refrain", REFRAIN1, COUPLET),
            ("couplet", COUPLET, REFRAIN2), ("refrain 2", REFRAIN2, FIN), ("fin", FIN, MESURES)]

# --- Harmonie ------------------------------------------------------------------
G_REFRAIN = ["Fmaj7", "E7", "Am7", ("Gm7", "C7"), "Fmaj7", "E7", "Am7", ("Gm7", "C7")]
GRILLE = (["Gm7", "C7"] + G_REFRAIN
          + ["Dm7", "G7", "Cmaj7", "Am7", "Dm7", "G7", ("Em7", "A7"), ("Dm7", "G7")]
          + G_REFRAIN + ["Fmaj7", "Fmaj7"])

# accord : (basse, piano électrique, avec la neuvième — ou la treizième)
ACCORDS = {
    "Fmaj7": ("F2", ["A3", "C4", "E4", "G4"]),
    "E7": ("E2", ["G#3", "B3", "D4", "F#4"]),
    "Am7": ("A2", ["C4", "E4", "G4", "B4"]),
    "Gm7": ("G2", ["Bb3", "D4", "F4", "A4"]),
    "C7": ("C3", ["Bb3", "D4", "E4", "G4"]),
    "Dm7": ("D2", ["F3", "A3", "C4", "E4"]),
    "G7": ("G2", ["F3", "A3", "B3", "E4"]),
    "Cmaj7": ("C3", ["E3", "G3", "B3", "D4"]),
    "Em7": ("E2", ["G3", "B3", "D4", "F#4"]),
    "A7": ("A2", ["G3", "B3", "C#4", "E4"]),
}


def tons(nom):
    b, v = ACCORDS[nom]
    return [b] + v


# --- Mélodies -------------------------------------------------------------------
# Le refrain : les mesures 1 et 5 identiques (le crochet) ; la phrase monte
# jusqu'au la aigu sur Am7, la réponse descend sur Gm7 C7.
REFRAIN = [
    ("A4", .5), ("C5", .5), ("E5", 1.5), ("D5", .5), ("C5", .5), ("A4", .5),
    ("B4", 1.5), ("G#4", .5), ("B4", .5), ("D5", 1), (None, .5),
    ("C5", .5), ("E5", .5), ("G5", 1.5), ("E5", .5), ("A5", 1),
    ("G5", .5), ("F5", .5), ("D5", 1), ("E5", 1), (None, 1),
    ("A4", .5), ("C5", .5), ("E5", 1.5), ("D5", .5), ("C5", .5), ("A4", .5),
    ("B4", .5), ("D5", .5), ("G#5", 1.5), ("E5", .5), ("D5", 1),
    ("C5", 1), ("B4", .5), ("C5", .5), ("E5", 1.5), (None, .5),
    ("D5", .5), ("F5", .5), ("G5", 1), ("E5", 1.5), (None, .5)]
# Le couplet, plus bas, au vibraphone.
COUPLET_M = [
    ("F4", .5), ("A4", .5), ("C5", 1.5), ("D5", .5), ("C5", 1),
    ("B4", 1.5), ("A4", .5), ("G4", 1), (None, 1),
    ("E4", .5), ("G4", .5), ("B4", 1.5), ("C5", .5), ("D5", 1),
    ("C5", 1.5), ("B4", .5), ("A4", 1), (None, 1),
    ("F4", .5), ("A4", .5), ("C5", 1.5), ("D5", .5), ("C5", 1),
    ("B4", .5), ("D5", .5), ("F5", 1.5), ("E5", .5), ("D5", 1),
    ("E5", .5), ("D5", .5), ("B4", 1), ("C#5", 1), ("A4", 1),
    ("D5", 1), ("C5", .5), ("A4", .5), ("B4", 1), ("D5", 1)]
for _m in (REFRAIN, COUPLET_M):
    assert c.duree_ligne(_m) == 32, c.duree_ligne(_m)


def melodies():
    return {
        "refrain": c.ligne(REFRAIN, REFRAIN1 * 4, vel=92),
        "couplet": c.ligne(COUPLET_M, COUPLET * 4, vel=94),
        "refrain 2": c.ligne(REFRAIN, REFRAIN2 * 4, vel=98),
    }


# Volumes réglés en mesurant les pistes séparées (refrain complet) : la mélodie
# vers −19,5 LUFS, la basse −23,5, le Rhodes −25, la grosse caisse −27, la
# caisse claire (refaite dans commun.py) 8 dB sous la mélodie (le propriétaire
# la trouvait trop forte à 5 dB), la guitare −28, le charleston −31 ; les coups courts (cuivres,
# toms, cymbale) jugés sur leur propre durée.
VOLUMES = {
    "lead": 1.16, "vibra": 0.53, "rhodes": 1.16, "guitare": 2.1, "basse": 0.475,
    "cordes": 0.5, "cuivres": 0.6, "grosse_caisse": 0.89, "caisse": 0.52, "clap": 0.65,
    "charley": 0.8, "percus": 0.9, "cymbale": 0.4, "toms": 0.42,
}
JUSTESSE = [("electric_piano", ["A3", "E4"]), ("vibraphone", ["C5", "G5"]),
            ("clean_guitar", ["E4", "G5"]), ("bass_guitar", ["E2", "A2", "C3"]),
            ("brass_ensemble", ["E5"]), ("string_ensemble", ["G4"])]


def section(m):
    for nom, a, b in SECTIONS:
        if a <= m < b:
            return nom
    return "fin"


def moities(a):
    """Les accords d'une mesure avec leur début (en temps) et leur durée."""
    return [(0, a[0], 2), (2, a[1], 2)] if isinstance(a, tuple) else [(0, a, 4)]


def frappes(part, coups, maxi):
    coups = sorted(coups, key=lambda e: e[0])
    ev = []
    for j, (t, son, v) in enumerate(coups):
        suivant = coups[j + 1][0] if j + 1 < len(coups) else TOTAL + 8
        ev.append((t, son, min(maxi, suivant - t), v))
    c.placer(part, ev, TOTAL)


def construire(score):
    V = VOLUMES
    ici = sys.modules[__name__]
    m = melodies()

    # --- Mélodie du refrain : un synthé carré doux (impulsion à 25 %),
    # avec un écho d'une croche pointée.
    lead = score.part("lead", synth="pulse", envelope="bowed", volume=V["lead"], detune=6,
                      lowpass=3200, delay=0.2, delay_time=0.45, delay_feedback=0.3,
                      reverb=0.3, reverb_type="hall", humanize=0.2, pan=0.05)
    c.placer(lead, m["refrain"] + m["refrain 2"], TOTAL)

    # --- Vibraphone : le couplet ; il double le refrain complet ; un écho à la fin.
    ev = [(t, n, d, v) for t, n, d, v in m["couplet"]]
    ev += [(t, n, d, v - 26) for t, n, d, v in m["refrain 2"]]
    ev += [(FIN * 4 + k * .5, n, 1, 62 - 6 * k) for k, n in enumerate(["A4", "C5", "E5", "G5"])]
    c.placer_resonant(ici, c.voix(score, "vibra", 3, instrument="vibraphone", volume=V["vibra"],
                      pan=0.3, reverb=0.35, reverb_type="hall", humanize=0.2), ev, 1.5,
                      etouffer=False)

    # --- Piano électrique (Rhodes) : accords décalés sur « 1, et de 2, et de 3 » ;
    # dans l'intro et la fin, des accords égrenés qui sonnent.
    comp, roule = [], []
    for mm, a in enumerate(GRILLE):
        t0 = mm * 4
        s = section(mm)
        if s in ("intro", "fin"):
            if s == "fin" and mm != FIN:
                continue
            for k, n in enumerate(ACCORDS[a][1] + [c.transposer(ACCORDS[a][1][1], 12)]):
                roule.append((t0 + k * .12, n, 8 if s == "fin" else 4 - k * .12, 62 - 3 * k))
            continue
        douceur = -8 if s == "couplet" else 0
        if isinstance(a, tuple):
            comp += [(t0, ACCORDS[a[0]][1], 1.5, 78 + douceur), (t0 + 1.5, ACCORDS[a[0]][1], .5, 64 + douceur),
                     (t0 + 2, ACCORDS[a[1]][1], 1.5, 74 + douceur), (t0 + 3.5, ACCORDS[a[1]][1], .5, 62 + douceur)]
        else:
            v = ACCORDS[a][1]
            comp += [(t0, v, 1.5, 78 + douceur), (t0 + 1.5, v, 1, 66 + douceur), (t0 + 2.5, v, 1.5, 70 + douceur)]
    reglage = dict(instrument="electric_piano", volume=V["rhodes"], pan=-0.15, reverb=0.3,
                   reverb_type="hall", humanize=0.2)
    c.placer_resonant(ici, c.voix(score, "rhodes", 5, **reglage), comp + roule, 1.5)

    # --- Guitare claire « cutting » : petits accords aigus à contretemps
    # (couplet et refrain complet).
    ev = []
    for mm, a in enumerate(GRILLE):
        if section(mm) not in ("couplet", "refrain 2"):
            continue
        for debut, nom, d in moities(a):
            haut = [c.transposer(n, 12) for n in ACCORDS[nom][1][1:]]
            for p, v in [(.5, 74), (1.5, 70), (1.75, 52)] if d == 2 else \
                    [(.5, 74), (1.5, 70), (1.75, 52), (2.5, 72), (3.5, 70)]:
                ev.append((mm * 4 + debut + p, haut, .25, v))
    gtr = score.part("guitare", instrument="clean_guitar", volume=V["guitare"], pan=-0.45,
                     highpass=250, lowpass=6000, humanize=0.15)
    c.placer(gtr, ev, TOTAL)

    # --- Basse : fondamentale, octave, quinte, avec des croches qui groovent.
    ev = []
    for mm, a in enumerate(GRILLE):
        t0 = mm * 4
        s = section(mm)
        if mm == INTRO:
            continue
        if s == "fin":
            if mm == FIN:
                ev.append((t0, "F2", 8, 96))
            continue
        dv = -8 if s == "couplet" else 0
        if isinstance(a, tuple):
            r1, r2 = ACCORDS[a[0]][0], ACCORDS[a[1]][0]
            ev += [(t0, r1, 1, 100 + dv), (t0 + 1.5, c.transposer(r1, 12), .5, 82 + dv),
                   (t0 + 2, r2, 1, 96 + dv), (t0 + 3, c.transposer(r2, 7), .5, 80 + dv),
                   (t0 + 3.5, c.transposer(r2, 12), .5, 78 + dv)]
        else:
            r = ACCORDS[a][0]
            ev += [(t0, r, 1, 100 + dv), (t0 + 1.5, c.transposer(r, 12), .5, 84 + dv),
                   (t0 + 2, r, .75, 92 + dv), (t0 + 2.75, r, .25, 66 + dv),
                   (t0 + 3, c.transposer(r, 7), .5, 82 + dv), (t0 + 3.5, c.transposer(r, 12), .5, 80 + dv)]
    basse = score.part("basse", instrument="bass_guitar", volume=V["basse"], saturation=0.15,
                       sub_osc=0, highpass=40, humanize=0.1)
    c.placer(basse, ev, TOTAL)

    # --- Cordes (refrain complet, et l'accord de fin) et cuivres (deux coups
    # dans les silences de la mélodie).
    evc, evb = [], []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        if s == "refrain 2" or mm == FIN:
            for debut, nom, d in moities(a):
                evc.append((mm * 4 + debut, [c.transposer(n, 12) for n in ACCORDS[nom][1][1:]],
                            8 if mm == FIN else d, 58))
    for mm in (REFRAIN2 + 3, REFRAIN2 + 7):
        haut = [c.transposer(n, 12) for n in ["Bb3", "D4", "E4"]]  # do 9 (C7)
        if mm == REFRAIN2 + 3:
            evb.append((mm * 4 + 3, haut, .3, 90))
        evb.append((mm * 4 + 3.5, haut, .5, 96))
    c.placer(score.part("cordes", instrument="string_ensemble", volume=V["cordes"],
                        reverb=0.4, reverb_type="hall", humanize=0.2), evc, TOTAL)
    c.placer(score.part("cuivres", instrument="brass_ensemble", envelope="organ",
                        volume=V["cuivres"], pan=0.2, reverb=0.25, reverb_type="plate",
                        humanize=0.1), evb, TOTAL)

    # --- Batterie ---
    kick, caisse, clap, charley, percus, cymb, toms = [], [], [], [], [], [], []
    percus.append((0, D.WIND_CHIMES, 62))
    for mm in range(MESURES):
        t0 = mm * 4
        s = section(mm)
        if s == "intro":
            charley += [(t0 + k * .25, D.CLOSED_HAT, 44 if k % 2 == 0 else 28) for k in range(16)]
            if mm == INTRO + 1:
                kick += [(t0, D.KICK, 96), (t0 + 2.5, D.KICK, 86)]
                caisse += [(t0 + 3 + k * .25, D.SNARE, 50 + 10 * k) for k in range(4)]
            continue
        if s == "fin":
            if mm == FIN:
                kick.append((t0, D.KICK, 104))
                cymb.append((t0, D.CRASH, 90))
                percus.append((t0 + 1, D.WIND_CHIMES, 58))
            continue
        plein = s == "refrain 2"
        kick += [(t0, D.KICK, 104), (t0 + 2.5, D.KICK, 92)]
        if s != "couplet":
            kick.append((t0 + .75, D.KICK, 78))
        caisse += [(t0 + 1, D.SNARE, 92 if s != "couplet" else 82),
                   (t0 + 3, D.SNARE, 96 if s != "couplet" else 84),
                   (t0 + 2.75, D.SNARE, 30)]
        if plein:
            clap += [(t0 + 1, D.CLAP, 80), (t0 + 3, D.CLAP, 84)]
            percus += [(t0 + k + .5, D.TAMBOURINE, 62) for k in range(4)]
        pas = .25 if s != "couplet" else .5
        n = int(4 / pas)
        for k in range(n):
            t = t0 + k * pas
            ouvert = (mm % 2 == 1) and abs(t - t0 - 3.5) < 1e-6
            charley.append((t, D.OPEN_HAT if ouvert else D.CLOSED_HAT,
                            72 if (k * pas) % 1 == 0 else 58 if (k * pas) % .5 == 0 else 38))
        if mm in (REFRAIN1, REFRAIN2, REFRAIN2 + 4):
            cymb.append((t0, D.CRASH, 92))
        if mm == REFRAIN2 - 1:  # roulement de toms avant le refrain complet
            for k, son in enumerate([D.HIGH_TOM, D.MID_TOM, D.MID_TOM, D.LOW_TOM]):
                toms.append((t0 + 3 + k * .25, son, 84 + 4 * k))
            caisse = [e for e in caisse if not (t0 + 3 <= e[0] < t0 + 4)]
            charley = [e for e in charley if not (t0 + 3 <= e[0] < t0 + 4)]
    batterie = [("grosse_caisse", kick, 2, dict(highpass=45)),
                ("caisse", caisse, 2, dict(reverb=0.25, reverb_type="plate")),
                ("clap", clap, 2, dict(reverb=0.25, reverb_type="plate")),
                ("charley", charley, 1, dict(highpass=400, pan=0.25)),
                ("percus", percus, 8, dict(highpass=400, pan=-0.3, reverb=0.2, reverb_type="hall")),
                ("cymbale", cymb, 8, dict(highpass=300, pan=-0.15)),
                ("toms", toms, 2, dict(reverb=0.2, reverb_type="plate", pan=0.1))]
    for nom, coups, maxi, reglages in batterie:
        frappes(score.part(nom, volume=V[nom], humanize=0.1, **reglages), coups, maxi)
    return score


if __name__ == "__main__":
    c.produire(sys.modules[__name__])
