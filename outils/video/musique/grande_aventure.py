"""« Grande aventure » : quatrième musique des vidéos, composée avec PyTheory.

Demande du propriétaire (2026-12-04) : « fais une 4e musique plus dans un
style aventure ». Pour les vidéos de voyage, de randonnée, d'îles, de
volcans, de lieux perdus ou spectaculaires, de la balade 3D.

Ses écoutes :
1. à 120 BPM : « vraiment pas mal, juste si tu pourrais la rendre un peu plus
   rapide au niveau du rythme » → 132 BPM (+10 %) ;
2. à 132 BPM : « Fait en sorte que la musique ressemble moins à "une musique
   de jeu vidéo" et ce sera bon » → réécrite comme une musique de film, de
   documentaire de voyage :
   - l'harmonie : plus de ♭VI – ♭VII – I (ré♭ mi♭ fa, mi♭ fa sol), la cadence
     de victoire des jeux Nintendo, ni de mode lydien (sol/fa sur fa), l'autre
     cliché des jeux d'aventure. À la place : une basse qui descend (fa, mi,
     ré, si♭ : I – V6 – vi – IV), ii – V – I, une cadence rompue (do → ré
     mineur) avant l'exploration, une modulation par le ii (la mineur, ré) ;
   - les timbres : plus de glockenspiel ni de célesta (des jouets), plus de
     fanfare ni de coups de cuivres, plus d'altos au galop. Un piano en
     croches porte le rythme (l'ostinato des musiques de film et de
     documentaire), groupées 3 + 3 + 2 comme les violoncelles et le taiko ;
     l'exploration est chantée par un violoncelle seul sous des arpèges de
     piano ;
   - le jeu : chaque phrase enfle et retombe, le second thème plus fort que le
     premier, et deux notes voisines n'ont jamais tout à fait la même force ;
   - l'orchestre grandit : le premier thème aux violons sur le piano ; le
     second avec les altos à l'octave, les cors tenus et le chœur.

Écriture : fa majeur puis sol majeur, 132 BPM (un temps = 0,455 s, une
mesure = 1,82 s), 32 mesures (58 s) :
  intro (2), le piano et les tambours dès la première seconde · thème (8),
  à 3,6 s · exploration, plus douce (8), à 18,2 s · montée (4), à 32,7 s ·
  thème un ton plus haut, avec le chœur (8), à 40 s · fin (2), à 54,5 s.
La mélodie est originale ; sa tête (le saut de quinte fa – do) est celle des
premières versions.

    python outils/video/musique/grande_aventure.py         # mix + pistes
    python outils/video/musique/grande_aventure.py --mix   # le mix seulement

Sortie (hors de git) : videos/musique/grande-aventure.wav à −16 LUFS (à
poser vers −20 LUFS dans un montage) ; videos/musique/pistes-grande-aventure/
pour l'équilibre. Le moteur et ses corrections : commun.py. Pas de hautbois
ni de clarinette : leur vibrato grandit comme celui de la trompette.
"""
import math
import sys
from pathlib import Path

import numpy as np
from pytheory import DrumSound as D

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402

NOM = "grande-aventure"
BPM = 132
INTRO, THEME1, EXPLO, MONTEE, THEME2, FIN = 0, 2, 10, 18, 22, 30
MESURES = 32
TOTAL = MESURES * 4
TRAINE = 5
SECTIONS = [("intro", INTRO, THEME1), ("thème", THEME1, EXPLO),
            ("exploration", EXPLO, MONTEE), ("montée", MONTEE, THEME2),
            ("thème 2", THEME2, FIN), ("fin", FIN, MESURES)]

# --- Harmonie ------------------------------------------------------------------
GRILLE = (["F", ("Bb", "C")]
          + ["F", "C/E", "Dm", "Bb", "Gm7", "C", "F", ("Bb", "C")]
          + ["Dm", "Bb", "F", "C", "Dm", "Bb", "Gm7", ("Csus4", "C")]
          + ["Bb", "C", "Am7", ("Dsus4", "D")]
          + ["G", "D/F#", "Em", "C", "Am7", "D", "G", "G"]
          + [("C", "D"), "G"])
assert len(GRILLE) == MESURES

# accord : (basse, accord tenu ; le piano l'égrène de la note grave à l'aiguë)
ACCORDS = {
    "F": ("F2", ["F3", "C4", "F4", "A4"]),
    "C/E": ("E2", ["E3", "G3", "C4", "E4"]),
    "Dm": ("D2", ["D3", "A3", "D4", "F4"]),
    "Bb": ("Bb1", ["F3", "Bb3", "D4", "F4"]),
    "Gm7": ("G2", ["G3", "Bb3", "D4", "F4"]),
    "Csus4": ("C2", ["C3", "G3", "C4", "F4"]),
    "C": ("C2", ["E3", "G3", "C4", "E4"]),
    "Am7": ("A2", ["A3", "C4", "E4", "G4"]),
    "Dsus4": ("D2", ["D3", "A3", "D4", "G4"]),
    "D": ("D2", ["D3", "A3", "D4", "F#4"]),
    "G": ("G2", ["G3", "D4", "G4", "B4"]),
    "D/F#": ("F#2", ["F#3", "A3", "D4", "F#4"]),
    "Em": ("E2", ["E3", "B3", "E4", "G4"]),
}
# la note des timbales pour chaque accord (leur registre : ré 2 à do 3)
TIMBALE = {"F": "F2", "C/E": "C3", "Dm": "D2", "Bb": "Bb2", "Gm7": "G2", "Csus4": "C3",
           "C": "C3", "Am7": "A2", "Dsus4": "D2", "D": "D2", "G": "G2", "D/F#": "D2", "Em": "E2"}


def tons(nom):
    b, v = ACCORDS[nom]
    return [b] + v


# --- Mélodies -------------------------------------------------------------------
# Le thème : le saut de quinte, puis la basse descend sous la phrase (fa, mi,
# ré, si♭) ; la seconde phrase monte par ii – V jusqu'au la aigu sur fa.
THEME = [
    ("F4", 1.5), ("C5", .5), ("C5", 2),
    ("D5", 1), ("G4", .5), ("C5", .5), ("E5", 2),
    ("F5", 1.5), ("E5", .5), ("D5", 1), ("A4", 1),
    ("D5", 3), ("C5", 1),
    ("Bb4", 1.5), ("D5", .5), ("F5", 2),
    ("E5", 1.5), ("F5", .5), ("G5", 2),
    ("A5", 3), ("G5", .5), ("F5", .5),
    ("F5", 2), (None, 2)]
# L'exploration, au violoncelle seul (une octave plus bas qu'écrit ici).
EXPLO_M = [
    ("A4", 1), ("D5", 1), ("F5", 1.5), ("E5", .5),
    ("D5", 2), ("Bb4", 1), ("F4", 1),
    ("A4", 1), ("C5", 1), ("F5", 2),
    ("E5", 1.5), ("D5", .5), ("E5", 2),
    ("A4", 1), ("D5", 1), ("F5", 1), ("A5", 1),
    ("F5", 1.5), ("D5", .5), ("Bb4", 2),
    ("Bb4", 1), ("D5", 1), ("G5", 1.5), ("F5", .5),
    ("F5", 2), ("E5", 2)]
# La montée : la tête du thème sur chaque accord, de plus en plus haut.
APPELS = [("F4", 1.5), ("Bb4", .5), ("Bb4", 2), ("G4", 1.5), ("C5", .5), ("C5", 2),
          ("A4", 1.5), ("E5", .5), ("E5", 2), ("D5", 1.5), ("A5", .5), ("A5", 2)]
FIN_M = [("E5", 1.5), ("E5", .5), ("F#5", 2), ("G5", 4)]
assert c.duree_ligne(FIN_M) == 8 and c.duree_ligne(APPELS) == 16
assert c.duree_ligne(THEME) == 32 and c.duree_ligne(EXPLO_M) == 32


def nuancer(ev, debut, mesures, ampleur=8, elan=0):
    """Chaque phrase de quatre mesures enfle puis retombe (± ampleur/2), et
    la ligne gagne « elan » de vélocité de son début à sa fin."""
    sortie = []
    for t, n, d, v in ev:
        x = (t - debut) / 16 % 1
        v += ampleur * (math.sin(math.pi * x) - 0.5) + elan * (t - debut) / (mesures * 4)
        sortie.append((t, n, d, v))
    return sortie


def vivant(ev, graine, ecart=3):
    """Deux notes voisines n'ont jamais tout à fait la même force (fixé par
    la graine : le rendu est le même à chaque fois)."""
    rng = np.random.default_rng(graine)
    return [(t, n, d, v + rng.integers(-ecart, ecart + 1)) for t, n, d, v in ev]


def melodies():
    montee = [(t, n, d, v + 5 * int((t - MONTEE * 4) // 4))
              for t, n, d, v in c.ligne(APPELS, MONTEE * 4, vel=80)]
    return {
        "thème": nuancer(c.ligne(THEME, THEME1 * 4, vel=90), THEME1 * 4, 8, elan=6),
        "exploration": nuancer(c.ligne(EXPLO_M, EXPLO * 4, vel=84, decalage=-12), EXPLO * 4, 8),
        "montée": montee,
        "thème 2": nuancer(c.ligne(THEME, THEME2 * 4, vel=98, decalage=2), THEME2 * 4, 8, elan=6),
        "fin": c.ligne(FIN_M, FIN * 4, vel=104),
    }


# Volumes réglés en mesurant les pistes séparées (verifier.py).
VOLUMES = {
    "violons": 1.0, "altos": 0.55, "violoncelle": 0.9, "piano": 0.5, "cordes": 0.45,
    "violoncelles": 0.5, "contrebasses": 0.5, "cors": 0.8, "choeur": 0.4,
    "timbales": 0.3, "taiko": 0.55, "caisse": 0.35, "cymbale": 1.0,
}
JUSTESSE = [("violin", ["A4", "A5"]), ("viola", ["A3", "C4"]), ("cello", ["F3", "A3"]),
            ("contrabass", ["F2"]), ("string_ensemble", ["C4"]), ("piano", ["F3", "A4"]),
            ("french_horn", ["F3", "A4"]), ("timpani", ["F2", "C3"]), ("choir", ["A4"])]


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


def ostinato(mm, a, base):
    """Le piano en croches groupées 3 + 3 + 2 (grave, quinte, octave ×2,
    puis la tierce et l'octave), une octave au-dessus de l'accord tenu (il
    s'entend sur un téléphone) ; quatre croches par demi-mesure."""
    ev = []
    for debut, nom, d in moities(a):
        v = [c.transposer(n, 12) for n in ACCORDS[nom][1]]
        motif = [0, 1, 2, 0, 1, 2, 3, 2] if d == 4 else [0, 1, 2, 3]
        for k, i in enumerate(motif):
            accent = 14 if (d == 4 and k in (0, 3, 6)) or (d == 2 and k == 0) else 0
            ev.append((mm * 4 + debut + k * .5, v[i], .5, base + accent))
    return ev


def construire(score):
    V = VOLUMES
    ici = sys.modules[__name__]
    m = melodies()

    # --- Violons : les thèmes, la montée, la fin. L'exploration se tait pour
    # le violoncelle seul.
    ev = vivant(m["thème"] + m["montée"] + m["thème 2"] + m["fin"], 1)
    c.placer(score.part("violons", instrument="violin", detune=0, volume=V["violons"],
                        vel_to_filter=5000, lowpass=10000, pan=-0.05, reverb=0.3, reverb_type="hall",
                        humanize=0.2), ev, TOTAL)

    # --- Altos : la mélodie une octave plus bas, quand l'orchestre grandit
    # (la montée, le second thème, la fin).
    ev = [(t, c.transposer(n, -12), d, v - 8) for t, n, d, v in m["montée"] + m["thème 2"] + m["fin"]]
    c.placer(score.part("altos", instrument="viola", detune=0, volume=V["altos"], pan=0.1, vel_to_filter=3500,
                        reverb=0.3, reverb_type="hall", humanize=0.2), vivant(ev, 2), TOTAL)

    # --- Violoncelle seul : le chant de l'exploration.
    c.placer(score.part("violoncelle", instrument="cello", volume=V["violoncelle"], pan=-0.05, vel_to_filter=3000,
                        reverb=0.3, reverb_type="hall", humanize=0.2),
             vivant(m["exploration"], 3), TOTAL)

    # --- Piano : l'ostinato en croches partout, sauf l'exploration (des arpèges
    # doux, une octave plus haut) et le dernier accord, tenu.
    ev = []
    for mm, a in enumerate(GRILLE[:MESURES - 1]):
        s = section(mm)
        if s == "exploration":
            for debut, nom, d in moities(a):
                v = [c.transposer(n, 12) for n in ACCORDS[nom][1]]
                motif = [v[0], v[1], v[2], v[3], c.transposer(v[0], 12), v[3], v[2], v[1]]
                for k in range(int(d * 2)):
                    ev.append((mm * 4 + debut + k * .5, motif[k % 8], .5, 62 if k % 2 == 0 else 52))
            continue
        base = {"intro": 62 + 6 * mm, "thème": 64, "montée": 62 + 5 * (mm - MONTEE),
                "thème 2": 70, "fin": 74}[s]
        ev += ostinato(mm, a, base)
    ev = vivant(ev, 4, ecart=4)
    ev.append((FIN * 4 + 4, ACCORDS["G"][1] + ["G5"], 4, 96))
    c.placer_resonant(ici, c.voix(score, "piano", 3, instrument="piano", volume=V["piano"], pan=-0.1,
                                  vel_to_filter=6000, lowpass=9000, reverb=0.3, reverb_type="hall", humanize=0.1),
                      ev, 1.0)

    # --- Cordes : l'accord tenu, qui enfle avec la musique.
    ev = []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        v = {"intro": 62 + 8 * mm, "thème": 60 + (4 if mm >= THEME1 + 4 else 0), "exploration": 54,
             "montée": 58 + 6 * (mm - MONTEE), "thème 2": 70, "fin": 74}[s]
        for debut, nom, d in moities(a):
            ev.append((mm * 4 + debut, ACCORDS[nom][1], d, v))
    c.placer(score.part("cordes", instrument="string_ensemble", volume=V["cordes"], spread=0.25,
                        reverb=0.4, reverb_type="hall", humanize=0.2), ev, TOTAL)

    # --- Violoncelles : la basse à l'octave, en 3 + 3 + 2 (noire pointée,
    # noire pointée, noire) ; en croches dans la montée ; tenue dans
    # l'exploration. Contrebasses : la basse tenue.
    evc, evb = [], []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        t0 = mm * 4
        if s == "exploration" or mm == MESURES - 1:
            for debut, nom, d in moities(a):
                evc.append((t0 + debut, c.transposer(ACCORDS[nom][0], 12), d, 66))
        elif s == "montée":
            r = c.transposer(ACCORDS[a if isinstance(a, str) else a[1]][0], 12)
            evc += [(t0 + k * .5, r, .5, 70 + 4 * (mm - MONTEE) + (8 if k % 2 == 0 else 0)) for k in range(8)]
        elif isinstance(a, tuple):
            r1, r2 = (c.transposer(ACCORDS[x][0], 12) for x in a)
            evc += [(t0, r1, 1.5, 88), (t0 + 1.5, r1, .5, 70), (t0 + 2, r2, 1, 82), (t0 + 3, r2, 1, 76)]
        else:
            r = c.transposer(ACCORDS[a][0], 12)
            evc += [(t0, r, 1.5, 88), (t0 + 1.5, r, 1.5, 76), (t0 + 3, r, 1, 80)]
        for debut, nom, d in moities(a):
            evb.append((t0 + debut, ACCORDS[nom][0], d, 70 if s == "exploration" else 88))
    c.placer(score.part("violoncelles", instrument="cello", volume=V["violoncelles"], pan=0.15, vel_to_filter=2000,
                        reverb=0.3, reverb_type="hall", humanize=0.15), vivant(evc, 5), TOTAL)
    c.placer(score.part("contrebasses", instrument="contrabass", sub_osc=0, highpass=40,
                        volume=V["contrebasses"], reverb=0.25, reverb_type="hall",
                        humanize=0.1), evb, TOTAL)

    # --- Cors : des accords tenus, doux et sombres (jamais la mélodie ni des
    # coups), qui enflent dans la montée et portent le second thème.
    ev = []
    for mm in range(MONTEE, MESURES):
        s = section(mm)
        v = {"montée": 56 + 7 * (mm - MONTEE), "thème 2": 66, "fin": 78}[s]
        for debut, nom, d in moities(GRILLE[mm]):
            ev.append((mm * 4 + debut, ACCORDS[nom][1][:3], d, v))
    c.placer(score.part("cors", instrument="french_horn", envelope="bowed", volume=V["cors"],
                        lowpass=1500, pan=0.12, reverb=0.35, reverb_type="hall", humanize=0.15),
             ev, TOTAL)

    # --- Chœur (« ah ») : le second thème et la fin.
    ev = []
    for mm in range(THEME2, MESURES):
        for debut, nom, d in moities(GRILLE[mm]):
            ev.append((mm * 4 + debut, ACCORDS[nom][1], d, 70 if mm < FIN else 76))
    c.placer(score.part("choeur", instrument="choir", volume=V["choeur"], spread=0.15, humanize=0.1),
             ev, TOTAL)

    # --- Timbales : un coup au début de chaque phrase de deux mesures, le
    # 3 + 3 + 2 dans la montée, des roulements avant les grandes entrées.
    ev = []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        t0 = mm * 4
        premier = a if isinstance(a, str) else a[0]
        if s == "exploration":
            if mm % 2 == 0:
                ev.append((t0, TIMBALE[premier], 4, 60))
        elif s == "montée":
            dernier = a if isinstance(a, str) else a[1]
            ev += [(t0, TIMBALE[premier], 1.5, 72 + 8 * (mm - MONTEE)),
                   (t0 + 1.5, TIMBALE[premier], 1.5, 64 + 8 * (mm - MONTEE)),
                   (t0 + 3, TIMBALE[dernier], 1, 68 + 8 * (mm - MONTEE))]
        elif s == "fin":
            if mm == FIN:
                ev += [(t0, TIMBALE["C"], 2, 96), (t0 + 2, TIMBALE["D"], 2, 100)]
        elif (mm - THEME1) % 2 == 0 or mm == INTRO:
            ev.append((t0, TIMBALE[premier], 4, 104 if mm == INTRO else 90))
    for fin_roul, note in ((THEME1 * 4, "C3"), (THEME2 * 4, "D2"), (FIN * 4 + 4, "D2")):
        ev = [e for e in ev if not (fin_roul - 1 <= e[0] < fin_roul)]
        ev += [(fin_roul - 1 + k * .25, note, .25, 66 + 9 * k) for k in range(4)]
    ev.append((FIN * 4 + 4, "G2", 4, 110))  # le dernier coup sonne toute la mesure
    ev = sorted(ev)
    ev = [(t, n, min(d, (ev[j + 1][0] if j + 1 < len(ev) else TOTAL) - t), v)
          for j, (t, n, d, v) in enumerate(ev)]
    c.placer(score.part("timbales", instrument="timpani", volume=V["timbales"], highpass=45, lowpass=4000,
                        reverb=0.3, reverb_type="hall", humanize=0.1), ev, TOTAL)

    # --- Percussions : le taiko (tom grave) en 3 + 3 + 2 avec les violoncelles
    # et le piano, une croche de plus toutes les deux mesures ; caisse claire en
    # roulement à la fin de la montée ; cymbale aux grandes entrées seulement.
    taiko, caisse, cymb = [], [], []
    T = D.LOW_TOM
    for mm in range(MESURES):
        t0 = mm * 4
        s = section(mm)
        if s == "exploration":
            if mm % 4 == 2:
                taiko.append((t0, T, 62))
            continue
        if s == "fin":
            if mm == FIN:
                taiko += [(t0, T, 100), (t0 + 1.5, T, 84), (t0 + 2, T, 104)]
            else:
                taiko.append((t0, T, 112))
            continue
        if s == "montée":
            taiko += [(t0 + k * .5, T, 56 + 6 * (mm - MONTEE) + (10 if k % 2 == 0 else 0)) for k in range(8)]
            continue
        taiko += [(t0, T, 96), (t0 + 1.5, T, 66), (t0 + 3, T, 78)]
        if mm % 2 == 1:
            taiko.append((t0 + 3.5, T, 70))
    taiko = [(t, s, v + d) for (t, s, v), (_, _, _, d) in
             zip(taiko, vivant([(0, 0, 0, 0)] * len(taiko), 6, ecart=4))]
    t0 = (THEME2 - 1) * 4
    caisse += [(t0 + k * .25, D.SNARE, 38 + 4 * k) for k in range(16)]
    for mm in (THEME1, THEME2, MESURES - 1):
        cymb.append((mm * 4, D.CRASH, 90))
    batterie = [("taiko", taiko, 2, dict(reverb=0.35, reverb_type="hall", lowpass=2500, highpass=50)),
                ("caisse", caisse, 1, dict(reverb=0.3, reverb_type="hall", pan=-0.1)),
                ("cymbale", cymb, 8, dict(highpass=300, lowpass=9000, pan=0.15, reverb=0.3,
                                          reverb_type="hall"))]
    for nom, coups, maxi, reglages in batterie:
        frappes(score.part(nom, volume=V[nom], humanize=0.1, **reglages), coups, maxi)
    return score


if __name__ == "__main__":
    c.produire(sys.modules[__name__])
