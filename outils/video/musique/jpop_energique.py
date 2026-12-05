"""« J-pop énergique » : deuxième musique des vidéos, composée avec PyTheory.

Demande du propriétaire (2026-12-04) : deux autres musiques, chacune d'une
ambiance différente, pour choisir selon le thème de la vidéo, « par exemple
J-pop énergique ». Celle-ci : l'énergie d'un générique d'anime ou d'un
refrain de J-pop, pour les vidéos rapides (listes, jeux, villes, fêtes).

Écriture : ré majeur, 160 BPM (un temps = 0,375 s, une mesure = 1,5 s),
38 mesures (57 s) :
  intro : le refrain joué dès la première seconde (4) · couplet (8) ·
  pré-refrain qui monte (4) · refrain (8) · pont (4) · dernier refrain un
  demi-ton plus haut, en mi♭ (8) · fin (2).
Le refrain suit le « 王道進行 » (IV–V–iii–vi, Gmaj7 A F#m7 Bm), la suite
d'accords la plus courante de la J-pop ; la mélodie est originale, sur la
gamme « yonanuki » (ré mi fa# la si) avec des notes qui anticipent le temps.

    python outils/video/musique/jpop_energique.py         # mix + pistes
    python outils/video/musique/jpop_energique.py --mix   # le mix seulement

Sortie (hors de git) : videos/musique/jpop-energique.wav à −16 LUFS (à
poser vers −20 LUFS dans un montage) ; videos/musique/pistes-jpop-energique/
pour l'équilibre. Le moteur et ses corrections : commun.py.
"""
import sys
from pathlib import Path

from pytheory import DrumSound as D

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402

NOM = "jpop-energique"
BPM = 160
INTRO, COUPLET, PRE, REFRAIN1, PONT, REFRAIN2, FIN = 0, 4, 12, 16, 24, 28, 36
MESURES = 38
TOTAL = MESURES * 4
SECTIONS = [("intro", INTRO, COUPLET), ("couplet", COUPLET, PRE), ("pré-refr.", PRE, REFRAIN1),
            ("refrain", REFRAIN1, PONT), ("pont", PONT, REFRAIN2),
            ("refrain 2", REFRAIN2, FIN), ("fin", FIN, MESURES)]
# la fin (accord tenu et arpège du glockenspiel), les mesures qui commencent par
# une cymbale et celles qui finissent par un roulement de toms (jpop_hiver.py,
# la version courte de la vidéo d'hiver, les change)
TONIQUE_FIN, ARPEGE_FIN = "Eb", ["Eb5", "G5", "Bb5", "Eb6"]
CYMBALES = (INTRO, REFRAIN1, REFRAIN1 + 4, PONT, REFRAIN2, REFRAIN2 + 4)
TOMS = (INTRO + 3, REFRAIN1 + 7, PONT + 3, COUPLET + 7)

# --- Harmonie ------------------------------------------------------------------
G_REFRAIN = ["Gmaj7", "A", "F#m7", "Bm", "Gmaj7", "A", "D", "D"]
GRILLE = (G_REFRAIN[:4]
          + ["D", "A/C#", "Bm", "G", "D", "A/C#", "G", "A"]
          + ["Em7", "F#m7", "Gmaj7", ("A7sus4", "A7")]
          + G_REFRAIN
          + ["Gmaj7", "A", "F#m7", "Bb"]
          + ["Abmaj7", "Bb", "Gm7", "Cm", "Abmaj7", "Bb", "Eb", "Eb"]
          + ["Eb", "Eb"])

# accord : (basse, piano en position serrée autour du ré 4)
ACCORDS = {
    "Gmaj7": ("G2", ["B3", "D4", "F#4", "A4"]),   # avec la neuvième
    "A": ("A2", ["A3", "C#4", "E4", "A4"]),
    "A/C#": ("C#2", ["A3", "C#4", "E4", "A4"]),
    "F#m7": ("F#2", ["F#3", "A3", "C#4", "E4"]),
    "Bm": ("B1", ["B3", "D4", "F#4", "B4"]),
    "D": ("D2", ["A3", "D4", "F#4", "A4"]),
    "G": ("G2", ["G3", "B3", "D4", "G4"]),
    "Em7": ("E2", ["G3", "B3", "D4", "E4"]),
    "A7sus4": ("A2", ["A3", "D4", "E4", "G4"]),
    "A7": ("A2", ["A3", "C#4", "E4", "G4"]),
    "Bb": ("Bb2", ["Bb3", "D4", "F4", "Bb4"]),
}
# le dernier refrain, un demi-ton plus haut (mi♭ majeur)
for _d, _e in [("Gmaj7", "Abmaj7"), ("F#m7", "Gm7"), ("Bm", "Cm"), ("D", "Eb")]:
    _b, _v = ACCORDS[_d]
    ACCORDS[_e] = (c.transposer(_b, 1), [c.transposer(n, 1) for n in _v])


def tons(nom):
    """Les notes de l'accord (pour la vérification des frottements)."""
    b, v = ACCORDS[nom]
    return [b] + v


def decalage(t):
    return 1 if t >= REFRAIN2 * 4 else 0


# --- Mélodies (note, durée en temps), écrites d'un trait ------------------------
# Le refrain : la phrase 1 revient telle quelle (mesures 1 et 5), c'est le
# crochet ; la phrase 2 la répète sur fa# mineur ; la 3 repart plus haut.
P1 = [("A4", .5), ("D5", .5), ("E5", .5), ("F#5", 1), ("E5", .5), ("D5", .5),
      ("E5", 1.5), ("C#5", .5), ("A4", 1), ("B4", .5), ("C#5", 1)]
P2 = [("A4", .5), ("C#5", .5), ("E5", .5), ("F#5", 1), ("E5", .5), ("C#5", .5),
      ("D5", 1.5), ("B4", .5), ("C#5", .5), ("D5", .5), ("F#5", 1.5)]
P3 = [("A4", .5), ("D5", .5), ("E5", .5), ("F#5", 1), ("E5", .5), ("D5", .5),
      ("E5", 1.5), ("E5", .5), ("F#5", .5), ("A5", 1.5), ("B5", .5)]
P4 = [("A5", 1), ("F#5", .5), ("E5", .5), ("D5", .5), ("E5", .5), ("F#5", 1),
      ("D5", 3), (None, 1)]
REFRAIN = P1 + P2 + P3 + P4
# Le pont : la phrase 1, puis une montée qui mène au mi♭.
PONT_M = P1 + [("A4", .5), ("C#5", .5), ("E5", .5), ("F#5", 1), ("E5", .5), ("C#5", 1),
               ("Bb4", .5), ("C5", .5), ("D5", .5), ("F5", .5), ("G5", .5), ("F5", .5), ("Bb5", 1)]
# Le couplet, plus bas et plus léger (deux fois la même phrase, fin variée).
COUPLET_M = [
    ("F#4", .5), ("A4", .5), ("A4", .5), ("B4", .5), ("A4", 1), (None, 1),
    ("E4", .5), ("A4", .5), ("A4", .5), ("B4", .5), ("C#5", 1), (None, 1),
    ("D5", .5), ("C#5", .5), ("B4", .5), ("A4", .5), ("B4", 1), ("F#4", 1),
    ("B4", 1.5), ("A4", .5), ("G4", 1), (None, 1),
    ("F#4", .5), ("A4", .5), ("A4", .5), ("B4", .5), ("A4", 1), (None, 1),
    ("E4", .5), ("A4", .5), ("A4", .5), ("B4", .5), ("C#5", .5), ("E5", 1.5),
    ("D5", 1), ("B4", .5), ("A4", .5), ("B4", 1), ("D5", 1),
    ("C#5", 1.5), ("B4", .5), ("A4", 1), (None, 1)]
# Le pré-refrain : des notes longues qui montent marche par marche.
PRE_M = [("B4", 1), ("D5", 1), ("E5", 1.5), ("D5", .5),
         ("C#5", 1), ("E5", 1), ("F#5", 1.5), ("E5", .5),
         ("D5", 1), ("F#5", 1), ("G5", 1.5), ("F#5", .5),
         ("A5", 2), ("G5", .5), ("E5", .5), (None, 1)]

for _m, _n in [(REFRAIN, 32), (PONT_M, 16), (COUPLET_M, 32), (PRE_M, 16)]:
    assert c.duree_ligne(_m) == _n, (_n, c.duree_ligne(_m))


def melodies():
    """Les mélodies posées dans le temps (pour construire et vérifier)."""
    return {
        "intro": c.ligne(P1 + P2, INTRO * 4, vel=92),
        "couplet": c.ligne(COUPLET_M, COUPLET * 4, vel=86),
        "pré-refrain": c.ligne(PRE_M, PRE * 4, vel=80),
        "refrain": c.ligne(REFRAIN, REFRAIN1 * 4, vel=98),
        "pont": c.ligne(PONT_M, PONT * 4, vel=92),
        "refrain 2": c.ligne(REFRAIN, REFRAIN2 * 4, vel=102, decalage=1),
    }


# Volumes réglés en mesurant les pistes séparées : la mélodie 4 à 5 dB au-dessus
# de la basse (la plus forte de l'accompagnement), la guitare et la grosse caisse
# 2 dB sous la basse, le piano et les cordes 4 à 5 dB sous elle. La caisse claire
# (refaite dans commun.py) 8 dB sous la mélodie : le propriétaire la trouvait
# trop forte à 5 dB.
VOLUMES = {
    "lead": 1.51, "lead_couplet": 1.8, "glock": 0.5, "piano": 0.77, "guitare": 0.2,
    "basse": 0.39, "cordes": 0.4, "nappe": 0.42, "grosse_caisse": 0.53, "caisse": 0.33,
    "clap": 0.4, "charley": 0.47, "tambourin": 0.43, "cymbale": 0.5, "toms": 0.56,
}
JUSTESSE = [("synth_lead", ["A4", "E5"]), ("glockenspiel", ["A5"]), ("piano", ["D4", "A4"]),
            ("crunch_guitar", ["G3", "D4"]), ("bass_guitar", ["B1", "D2", "A2"]),
            ("string_ensemble", ["F#4"])]


def frappes(part, coups, maxi):
    """Coups de batterie (temps, son, vélocité) : chacun sonne jusqu'au
    suivant de sa partie (au plus « maxi » temps)."""
    coups = sorted(coups, key=lambda e: e[0])
    ev = []
    for j, (t, son, v) in enumerate(coups):
        suivant = coups[j + 1][0] if j + 1 < len(coups) else TOTAL + 8
        ev.append((t, son, min(maxi, suivant - t), v))
    c.placer(part, ev, TOTAL)


def section(m):
    for nom, a, b in SECTIONS:
        if a <= m < b:
            return nom
    return "fin"


def construire(score):
    V = VOLUMES
    fort = {"intro", "refrain", "pont", "refrain 2"}

    # --- Mélodies ---
    lead = score.part("lead", synth="saw", envelope="bowed", volume=V["lead"], detune=8,
                      lowpass=5500, delay=0.18, delay_time=0.28, delay_feedback=0.25,
                      reverb=0.25, reverb_type="plate", humanize=0.2, pan=0.05)
    m = melodies()
    ev = m["intro"] + m["pré-refrain"] + m["refrain"] + m["pont"] + m["refrain 2"]
    c.placer(lead, ev, TOTAL)

    couplet = score.part("lead_couplet", instrument="synth_lead", volume=V["lead_couplet"],
                         lowpass=4200, delay=0.2, delay_time=0.28, delay_feedback=0.25,
                         reverb=0.2, reverb_type="plate", humanize=0.2, pan=-0.05)
    c.placer(couplet, m["couplet"], TOTAL)

    # Glockenspiel : la mélodie une octave plus haut, dans les passages forts.
    ev = [(t, c.transposer(n, 12), d, v - 20)
          for t, n, d, v in m["intro"] + m["refrain"] + m["pont"] + m["refrain 2"]]
    ev += [(FIN * 4 + k * .5, n, .5, 70 - 6 * k)
           for k, n in enumerate(ARPEGE_FIN)]
    c.placer_resonant(sys.modules[__name__], c.voix(score, "glock", 2, **dict(
        instrument="glockenspiel", volume=V["glock"], pan=0.3, reverb=0.25,
        reverb_type="plate", humanize=0.2)), ev, 1.5, etouffer=False)

    # --- Piano : 3-3-2 (temps 1, le « et » de 2, temps 4) ; noires dans le
    # pré-refrain ; un accord tenu à la fin.
    ev = []
    for mm, a in enumerate(GRILLE):
        t0 = mm * 4
        s = section(mm)
        if s == "fin":
            if mm == FIN:
                ev.append((t0, ACCORDS[TONIQUE_FIN][1], 8, 92))
            continue
        if isinstance(a, tuple):  # la « kime » avant le refrain
            ev += [(t0, ACCORDS[a[0]][1], 1.5, 96), (t0 + 1.5, ACCORDS[a[0]][1], .5, 90),
                   (t0 + 2, ACCORDS[a[1]][1], 2, 100)]
            continue
        v = ACCORDS[a][1]
        if s == "pré-refr.":
            ev += [(t0 + k, v, 1, 64 + 6 * k + 4 * (mm - PRE)) for k in range(4)]
        else:
            base = 84 if s in fort else 70
            ev += [(t0, v, 1.5, base + 6), (t0 + 1.5, v, 1.5, base), (t0 + 3, v, 1, base - 4)]
    c.placer_resonant(sys.modules[__name__], c.voix(score, "piano", 2, instrument="piano",
                      volume=V["piano"], pan=0.2, reverb=0.2, reverb_type="hall",
                      humanize=0.2), ev, 1.5)

    # --- Guitare saturée : croches étouffées sur la fondamentale + quinte
    # (passages forts), accords tenus dans le pré-refrain.
    gtr = score.part("guitare", instrument="crunch_guitar", volume=V["guitare"], pan=-0.35,
                     lowpass=5000, highpass=120, humanize=0.15)
    ev = []
    for mm, a in enumerate(GRILLE):
        t0 = mm * 4
        s = section(mm)
        noms = a if isinstance(a, tuple) else (a, a)
        if s == "pré-refr.":
            for k, nom in enumerate(a if isinstance(a, tuple) else (a,)):
                b = c.transposer(ACCORDS[nom][0], 12)
                d = 2 if isinstance(a, tuple) else 4
                ev.append((t0 + 2 * k, [b, c.transposer(b, 7), c.transposer(b, 12)], d, 78))
            continue
        if s not in fort or mm == FIN:
            continue
        for k in range(8):
            nom = noms[0] if k < 4 else noms[1]
            b = c.transposer(ACCORDS[nom][0], 12)
            ev.append((t0 + k * .5, [b, c.transposer(b, 7)], .4, 80 if k % 2 == 0 else 66))
    c.placer(gtr, ev, TOTAL)

    # --- Basse : croches sur la fondamentale ; au refrain elle saute à l'octave.
    # (pas de sous-octave : sous le si 1 elle tomberait à 31 Hz, qu'aucun
    # téléphone ne joue et qui mange la marge du mix)
    basse = score.part("basse", instrument="bass_guitar", volume=V["basse"], saturation=0.2,
                       sub_osc=0, highpass=40, humanize=0.1)
    ev = []
    for mm, a in enumerate(GRILLE):
        t0 = mm * 4
        s = section(mm)
        if s == "fin":
            if mm == FIN:
                ev.append((t0, ACCORDS[TONIQUE_FIN][0], 6, 100))
            continue
        if isinstance(a, tuple):  # la « kime » : la basse frappe avec le piano
            b = ACCORDS[a[0]][0]
            ev += [(t0, b, 1.5, 104), (t0 + 1.5, b, .5, 96), (t0 + 2, b, 2, 108)]
            continue
        for k in range(8):
            b = ACCORDS[a][0]
            if s in ("refrain", "refrain 2", "pont", "intro") and k % 2 == 1:
                b = c.transposer(b, 12)
            ev.append((t0 + k * .5, b, .5, 96 if k % 2 == 0 else 82))
    c.placer(basse, ev, TOTAL)

    # --- Cordes et nappe : accords tenus, du pré-refrain à la fin.
    cordes = score.part("cordes", instrument="string_ensemble", volume=V["cordes"],
                        reverb=0.35, reverb_type="hall", humanize=0.2)
    nappe = score.part("nappe", instrument="synth_pad", volume=V["nappe"], lowpass=3500,
                       reverb=0.3, reverb_type="hall")
    evc, evn = [], []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        if s in ("intro", "couplet"):
            continue
        for k, nom in enumerate(a if isinstance(a, tuple) else (a,)):
            d = 2 if isinstance(a, tuple) else 4
            t = mm * 4 + 2 * k
            haut = [c.transposer(n, 12) for n in ACCORDS[nom][1][1:]]
            if s == "fin":
                if mm == FIN:
                    evc.append((t, haut, 8, 80))
                continue
            vc = 54 + 5 * (mm - PRE) if s == "pré-refr." else 74
            evc.append((t, haut, d, vc))
            if s in ("refrain", "refrain 2", "pont"):
                evn.append((t, ACCORDS[nom][1], d, 70))
    c.placer(cordes, evc, TOTAL)
    c.placer(nappe, evn, TOTAL)

    # --- Batterie ---
    kick, caisse, clap, charley, tamb, cymb, toms = [], [], [], [], [], [], []
    for mm in range(MESURES):
        t0 = mm * 4
        s = section(mm)
        if s == "fin":
            if mm == FIN:
                kick.append((t0, D.KICK, 120))
                caisse.append((t0, D.SNARE, 110))
                cymb.append((t0, D.CRASH, 110))
            continue
        if s in fort:
            kick += [(t0 + k, D.KICK, 112 if k % 2 == 0 else 104) for k in range(4)]
            caisse += [(t0 + 1, D.SNARE, 104), (t0 + 3, D.SNARE, 108)]
            clap += [(t0 + 1, D.CLAP, 90), (t0 + 3, D.CLAP, 94)]
            charley += [(t0 + k * .5, D.OPEN_HAT if k == 7 else D.CLOSED_HAT,
                         84 if k % 2 == 0 else 64) for k in range(8)]
            tamb += [(t0 + k + .5, D.TAMBOURINE, 70) for k in range(4)]
        elif s == "couplet":
            kick += [(t0, D.KICK, 106), (t0 + 1.5, D.KICK, 84), (t0 + 2, D.KICK, 100)]
            caisse += [(t0 + 1, D.SNARE, 88), (t0 + 3, D.SNARE, 92)]
            charley += [(t0 + k * .5, D.CLOSED_HAT, 72 if k % 2 == 0 else 50) for k in range(8)]
        elif s == "pré-refr.":
            if mm < PRE + 3:
                kick += [(t0 + k, D.KICK, 104) for k in range(4)]
                caisse += [(t0 + 1, D.SNARE, 94), (t0 + 3, D.SNARE, 98)]
                charley += [(t0 + k * .5, D.CLOSED_HAT, 76 if k % 2 == 0 else 58) for k in range(8)]
            else:  # la « kime » puis un roulement de caisse claire qui monte
                kick += [(t0, D.KICK, 112), (t0 + 1.5, D.KICK, 104)]
                cymb.append((t0, D.CRASH, 96))
                caisse += [(t0 + 2 + k * .25, D.SNARE, 60 + 6 * k) for k in range(8)]
        # cymbale au début des sections fortes, roulements de toms en fin de section
        if mm in CYMBALES:
            cymb.append((t0, D.CRASH, 104))
        if mm in TOMS:
            for k, son in enumerate([D.HIGH_TOM, D.HIGH_TOM, D.MID_TOM, D.LOW_TOM]):
                toms.append((t0 + 3 + k * .25, son, 96 + 4 * k))
            kick = [e for e in kick if not (t0 + 3 <= e[0] < t0 + 4)]
            caisse = [e for e in caisse if not (t0 + 3 <= e[0] < t0 + 4)]
            clap = [e for e in clap if not (t0 + 3 <= e[0] < t0 + 4)]
    batterie = [("grosse_caisse", kick, 2, dict(highpass=45)), ("caisse", caisse, 2, dict(reverb=0.2, reverb_type="plate")),
                ("clap", clap, 2, dict(reverb=0.2, reverb_type="plate")),
                ("charley", charley, 1, dict(highpass=400, pan=0.25)),
                ("tambourin", tamb, 1, dict(highpass=500, pan=-0.3)),
                ("cymbale", cymb, 8, dict(highpass=300, pan=-0.15)),
                ("toms", toms, 2, dict(reverb=0.2, reverb_type="plate", pan=0.1))]
    for nom, coups, maxi, reglages in batterie:
        frappes(score.part(nom, volume=V[nom], humanize=0.1, **reglages), coups, maxi)
    return score


if __name__ == "__main__":
    c.produire(sys.modules[__name__])
