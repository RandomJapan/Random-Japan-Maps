"""« Grande aventure » : quatrième musique des vidéos, composée avec PyTheory.

Demande du propriétaire (2026-12-04) : « fais une 4e musique plus dans un
style aventure ». Un thème héroïque d'orchestre, pour les vidéos de voyage,
de randonnée, d'îles, de volcans, de lieux perdus ou spectaculaires, de la
balade 3D : les cors et les violons chantent, les altos galopent, les
timbales et un taiko poussent (la touche japonaise).

Écriture : fa majeur puis sol majeur, 132 BPM (un temps = 0,455 s, une
mesure = 1,82 s), 32 mesures (58 s) :
  fanfare (2), dès la première seconde · thème (8), à 3,6 s · exploration,
  plus douce (8), à 18,2 s · montée (4), à 32,7 s · thème un ton plus haut,
  avec le chœur (8), à 40 s · fin (2), à 54,5 s.
D'abord à 120 BPM ; le propriétaire, après écoute : « vraiment pas mal,
juste si tu pourrais la rendre un peu plus rapide au niveau du rythme ».
Passée à 132 BPM (+10 %), avec un taiko plus serré.
Harmonie : les accords « héroïques » empruntés au mineur (♭VI – ♭VII – I :
ré♭ mi♭ fa, puis mi♭ fa sol) ; l'exploration en mode lydien (sol/fa sur
fa : le si bécarre de l'émerveillement) ; la montée va de si♭ à do, puis
mi♭ et fa pour arriver en sol. La mélodie est originale.

    python outils/video/musique/grande_aventure.py         # mix + pistes
    python outils/video/musique/grande_aventure.py --mix   # le mix seulement

Sortie (hors de git) : videos/musique/grande-aventure.wav à −16 LUFS (à
poser vers −20 LUFS dans un montage) ; videos/musique/pistes-grande-aventure/
pour l'équilibre. Le moteur et ses corrections : commun.py. Pas de hautbois
ni de clarinette : leur vibrato grandit comme celui de la trompette.
"""
import sys
from pathlib import Path

from pytheory import DrumSound as D

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402

NOM = "grande-aventure"
BPM = 132
FANFARE, THEME1, EXPLO, MONTEE, THEME2, FIN = 0, 2, 10, 18, 22, 30
MESURES = 32
TOTAL = MESURES * 4
TRAINE = 5
SECTIONS = [("fanfare", FANFARE, THEME1), ("thème", THEME1, EXPLO),
            ("exploration", EXPLO, MONTEE), ("montée", MONTEE, THEME2),
            ("thème 2", THEME2, FIN), ("fin", FIN, MESURES)]

# --- Harmonie ------------------------------------------------------------------
GRILLE = (["F", ("Db", "Eb")]
          + ["F", "Eb", "Bb", "F", "Db", "Eb", "F", "F"]
          + ["F", "G/F", "F", "G/F", "Dm", "Bb", "Gm7", ("Csus4", "C")]
          + ["Bb", "C", "Eb", "F"]
          + ["G", "F", "C", "G", "Eb", "F", "G", "G"]
          + [("Eb", "F"), "G"])
assert len(GRILLE) == MESURES

# accord : (basse, accord tenu sous la mélodie)
ACCORDS = {
    "F": ("F2", ["F3", "C4", "F4", "A4"]),
    "Eb": ("Eb2", ["Eb3", "Bb3", "Eb4", "G4"]),
    "Bb": ("Bb1", ["F3", "Bb3", "D4", "F4"]),
    "Db": ("Db2", ["Db3", "Ab3", "Db4", "F4"]),
    "G/F": ("F2", ["G3", "B3", "D4", "G4"]),
    "Dm": ("D2", ["D3", "A3", "D4", "F4"]),
    "Gm7": ("G2", ["F3", "Bb3", "D4", "G4"]),
    "Csus4": ("C2", ["C3", "G3", "C4", "F4"]),
    "C": ("C2", ["C3", "G3", "C4", "E4"]),
    "G": ("G2", ["G3", "D4", "G4", "B4"]),
}
# la note des timbales pour chaque accord (leur registre : ré 2 à la 3)
TIMBALE = {"F": "F2", "Eb": "Eb2", "Bb": "Bb2", "Db": "Db2", "G/F": "F2", "Dm": "D2",
           "Gm7": "G2", "Csus4": "C3", "C": "C3", "G": "G2"}


def tons(nom):
    b, v = ACCORDS[nom]
    return [b] + v


# --- Mélodies -------------------------------------------------------------------
# L'appel de la fanfare : la tête du thème (fa – do – do), puis ré♭ mi♭.
APPEL = [("F4", 1.5), ("C5", .5), ("C5", 2), ("Ab4", 1), ("Db5", 1), ("Bb4", 1), ("Eb5", 1)]
# Le thème : un saut de quinte, puis la phrase monte par ré♭ et mi♭ jusqu'au
# la aigu sur fa (le sommet), et se pose.
THEME = [
    ("F4", 1.5), ("C5", .5), ("C5", 2),
    ("Bb4", 1), ("G4", .5), ("Bb4", .5), ("Eb5", 2),
    ("D5", 1.5), ("C5", .5), ("Bb4", 1), ("F4", 1),
    ("A4", 3), ("C5", 1),
    ("Ab4", 1.5), ("Db5", .5), ("F5", 2),
    ("Eb5", 1.5), ("F5", .5), ("G5", 2),
    ("A5", 3), ("G5", .5), ("F5", .5),
    ("F5", 2), (None, 2)]
# L'exploration, au violon seul (doublé au célesta) : le si bécarre sur sol/fa.
EXPLO_M = [
    ("C5", 1), ("A4", 1), ("C5", 1), ("F5", 1),
    ("D5", 2), ("B4", 1), ("G4", 1),
    ("A4", 1), ("C5", 1), ("F5", 1.5), ("E5", .5),
    ("D5", 3), (None, 1),
    ("A4", 1), ("D5", 1), ("F5", 1), ("A5", 1),
    ("F5", 1.5), ("D5", .5), ("Bb4", 2),
    ("Bb4", 1), ("D5", 1), ("G5", 1.5), ("F5", .5),
    ("F5", 2), ("E5", 2)]
# La montée : la tête du thème sur chaque accord, de plus en plus haut.
APPELS = [("F4", 1.5), ("Bb4", .5), ("Bb4", 2), ("G4", 1.5), ("C5", .5), ("C5", 2),
          ("Bb4", 1.5), ("Eb5", .5), ("Eb5", 2), ("C5", 1.5), ("F5", .5), ("F5", 2)]
FIN_M = [("Eb5", 1.5), ("Eb5", .5), ("F5", 2), ("G5", 4)]
assert c.duree_ligne(APPEL) == 8 and c.duree_ligne(FIN_M) == 8
assert c.duree_ligne(THEME) == 32 and c.duree_ligne(EXPLO_M) == 32 and c.duree_ligne(APPELS) == 16


def melodies():
    montee = [(t, n, d, v + 4 * int((t - MONTEE * 4) // 4))
              for t, n, d, v in c.ligne(APPELS, MONTEE * 4, vel=86)]
    return {
        "fanfare": c.ligne(APPEL, FANFARE * 4, vel=98),
        "thème": c.ligne(THEME, THEME1 * 4, vel=96),
        "exploration": c.ligne(EXPLO_M, EXPLO * 4, vel=88),
        "montée": montee,
        "thème 2": c.ligne(THEME, THEME2 * 4, vel=102, decalage=2),
        "fin": c.ligne(FIN_M, FIN * 4, vel=104),
    }


# Volumes réglés en mesurant les pistes séparées : les violons (toute la
# mélodie) vers −19 LUFS, au moins 5 dB au-dessus du reste dans chaque partie ;
# les timbales, d'abord aussi fortes que la mélodie, baissées de 6 dB ; le galop
# et le taiko vers −26 et −28 LUFS pour l'élan ; les côtés 11 dB sous le centre.
VOLUMES = {
    "violons": 1.0, "cors": 0.8, "cuivres": 0.8, "galop": 1.2, "cordes": 0.45,
    "violoncelles": 0.5, "contrebasses": 0.5, "timbales": 0.3, "harpe": 0.36,
    "celesta": 0.55, "glock": 0.4, "choeur": 0.4, "taiko": 0.55, "caisse": 0.35, "cymbale": 1.0,
}
JUSTESSE = [("violin", ["A4", "A5"]), ("french_horn", ["F3", "A4"]), ("viola", ["C4"]),
            ("cello", ["F3"]), ("contrabass", ["F2"]), ("string_ensemble", ["C4"]),
            ("brass_ensemble", ["F4"]), ("timpani", ["F2", "C3"]), ("harp", ["F4", "C6"]),
            ("celesta", ["C6"]), ("glockenspiel", ["G6"]), ("choir", ["A4"])]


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
    themes = ("thème", "montée", "thème 2")

    # --- Violons : toute la mélodie (avec les cors dans la fanfare et la montée).
    ev = m["fanfare"] + m["thème"] + m["exploration"] + m["montée"] + m["thème 2"] + m["fin"]
    c.placer(score.part("violons", instrument="violin", detune=0, volume=V["violons"],
                        lowpass=9000, pan=-0.05, reverb=0.25, reverb_type="hall",
                        humanize=0.2), ev, TOTAL)

    # --- Cors : l'appel de la fanfare, le thème une octave plus bas, les
    # appels de la montée, la fin.
    bas = [(t, c.transposer(n, -12), d, v) for t, n, d, v in m["thème"] + m["thème 2"] + m["fin"]]
    c.placer(score.part("cors", instrument="french_horn", envelope="bowed", volume=V["cors"],
                        lowpass=3000, pan=0.08, reverb=0.3, reverb_type="hall", humanize=0.2),
             m["fanfare"] + bas + m["montée"], TOTAL)

    # --- Cuivres : les coups de la fanfare, de la montée, des fins de phrase, de la fin.
    ev = [(0, ACCORDS["F"][1], 1.5, 110),
          (4, ACCORDS["Db"][1], 1, 96), (5.5, ACCORDS["Db"][1], .5, 90), (6, ACCORDS["Eb"][1], 2, 104)]
    for k, a in enumerate(GRILLE[MONTEE:THEME2]):
        t0 = (MONTEE + k) * 4
        ev += [(t0, ACCORDS[a][1], 1.5, 70 + 8 * k), (t0 + 2, ACCORDS[a][1], 1.5, 66 + 8 * k)]
    for mm, v in ((THEME1 + 7, 82), (THEME2 + 3, 92), (THEME2 + 7, 98)):
        a = ACCORDS[GRILLE[mm]][1]
        ev += [(mm * 4 + 2, a, .5, v), (mm * 4 + 2.75, a, .25, v - 10), (mm * 4 + 3, a, 1, v + 4)]
    t0 = FIN * 4
    ev += [(t0, ACCORDS["Eb"][1], 1, 100), (t0 + 1.5, ACCORDS["Eb"][1], .5, 94),
           (t0 + 2, ACCORDS["F"][1], 2, 106), (t0 + 4, ACCORDS["G"][1], 3.5, 112)]
    c.placer(score.part("cuivres", instrument="brass_ensemble", envelope="bowed",
                        volume=V["cuivres"], pan=-0.05, spread=0.2, lowpass=4500, reverb=0.35, reverb_type="hall",
                        humanize=0.1), ev, TOTAL)

    # --- Altos au galop (croche, deux doubles) sur la quinte de l'accord.
    ev = []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        if s not in themes and s != "fanfare":
            continue
        dv = 4 * (mm - MONTEE) if s == "montée" else 6 if s == "thème 2" else 0
        for debut, nom, d in moities(a):
            n = ACCORDS[nom][1][1]
            for b in range(d):
                t = mm * 4 + debut + b
                if t == 0:
                    continue  # le premier temps : le coup de la fanfare seul
                ev += [(t, n, .5, 84 + dv), (t + .5, n, .25, 60 + dv), (t + .75, n, .25, 66 + dv)]
    c.placer(score.part("galop", instrument="viola", envelope="staccato", detune=0,
                        volume=V["galop"], pan=0.1, reverb=0.25, reverb_type="hall",
                        humanize=0.1), ev, TOTAL)

    # --- Cordes : l'accord tenu (doux dans l'exploration, qui monte dans la montée).
    ev = []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        if s == "fanfare":
            continue
        v = {"thème": 64, "exploration": 56, "montée": 58 + 6 * (mm - MONTEE),
             "thème 2": 72, "fin": 74}[s]
        for debut, nom, d in moities(a):
            ev.append((mm * 4 + debut, ACCORDS[nom][1], d, v))
    c.placer(score.part("cordes", instrument="string_ensemble", volume=V["cordes"], spread=0.25,
                        reverb=0.4, reverb_type="hall", humanize=0.2), ev, TOTAL)

    # --- Violoncelles : la basse à l'octave, au pas de marche dans les thèmes ;
    # contrebasses : la basse tenue.
    evc, evb = [], []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        t0 = mm * 4
        if s in ("thème", "thème 2") or (s == "fanfare" and mm > FANFARE):
            if isinstance(a, tuple):
                r1, r2 = (c.transposer(ACCORDS[x][0], 12) for x in a)
                evc += [(t0, r1, 1.5, 90), (t0 + 1.5, r1, .5, 70), (t0 + 2, r2, 2, 88)]
            else:
                r = c.transposer(ACCORDS[a][0], 12)
                evc += [(t0, r, 1.5, 90), (t0 + 1.5, r, .5, 70), (t0 + 2, r, 1, 84), (t0 + 3, r, 1, 78)]
        elif s == "montée":
            r = c.transposer(ACCORDS[a][0], 12)
            evc += [(t0 + k * .5, r, .5, 72 + 4 * (mm - MONTEE) + (8 if k % 2 == 0 else 0)) for k in range(8)]
        else:
            for debut, nom, d in moities(a):
                evc.append((t0 + debut, c.transposer(ACCORDS[nom][0], 12), d, 72))
        for debut, nom, d in moities(a):
            evb.append((t0 + debut, ACCORDS[nom][0], d, 72 if s == "exploration" else 90))
    c.placer(score.part("violoncelles", instrument="cello", volume=V["violoncelles"], pan=0.15,
                        reverb=0.3, reverb_type="hall", humanize=0.15), evc, TOTAL)
    c.placer(score.part("contrebasses", instrument="contrabass", sub_osc=0, highpass=40,
                        volume=V["contrebasses"], reverb=0.25, reverb_type="hall",
                        humanize=0.1), evb, TOTAL)

    # --- Timbales : la fondamentale de l'accord, sur 1 et 3, et des roulements
    # avant chaque grande entrée.
    ev = []
    for mm, a in enumerate(GRILLE):
        s = section(mm)
        t0 = mm * 4
        if s == "exploration":
            if mm % 2 == 0:
                ev.append((t0, TIMBALE[a if isinstance(a, str) else a[0]], 4, 62))
            continue
        for debut, nom, d in moities(a):
            ev.append((t0 + debut, TIMBALE[nom], 2, 100 if debut == 0 else 84))
            if d == 4:
                ev.append((t0 + 2, TIMBALE[nom], 2, 80))
    for fin_roul, note in ((THEME1 * 4, "Eb2"), (THEME2 * 4, "F2"), (FIN * 4 + 4, "F2")):
        ev = [e for e in ev if not (fin_roul - 1 <= e[0] < fin_roul)]
        ev += [(fin_roul - 1 + k * .25, note, .25, 70 + 9 * k) for k in range(4)]
    ev = sorted(e for e in ev if e[0] <= FIN * 4 + 4)
    ev[-1] = (ev[-1][0], ev[-1][1], 4, 110)  # le dernier coup sonne toute la mesure
    ev = [(t, n, min(d, (ev[j + 1][0] if j + 1 < len(ev) else TOTAL) - t), v)
          for j, (t, n, d, v) in enumerate(ev)]
    c.placer(score.part("timbales", instrument="timpani", volume=V["timbales"], highpass=45, lowpass=4000,
                        reverb=0.25, reverb_type="hall",
                        humanize=0.1), ev, TOTAL)

    # --- Harpe : arpèges dans l'exploration, et une montée en doubles à la
    # fin du premier thème.
    ev = []
    for mm in range(EXPLO, MONTEE):
        for debut, nom, d in moities(GRILLE[mm]):
            v = ACCORDS[nom][1]
            motif = [v[0], v[1], v[2], v[3], c.transposer(v[0], 12), v[3], v[2], v[1]]
            for k in range(int(d * 2)):
                ev.append((mm * 4 + debut + k * .5, motif[k % 8], .5, 70 if k % 2 == 0 else 60))
    t0 = (THEME1 + 7) * 4 + 2
    for k, n in enumerate(["F3", "A3", "C4", "F4", "A4", "C5", "F5", "A5"]):
        ev.append((t0 + k * .25, n, .25, 56 + 5 * k))
    c.placer_resonant(ici, c.voix(score, "harpe", 3, instrument="harp", volume=V["harpe"], lowpass=7000,
                                  pan=0.2, reverb=0.35, reverb_type="hall", humanize=0.15),
                      ev, 1.5)

    # --- Célesta : la mélodie de l'exploration, une octave plus haut ;
    # glockenspiel : il fait briller le second thème et la fin.
    ev = [(t, c.transposer(n, 12), d, v - 30) for t, n, d, v in m["exploration"]]
    c.placer_resonant(ici, c.voix(score, "celesta", 2, instrument="celesta", volume=V["celesta"],
                                  pan=-0.15, reverb=0.35, reverb_type="hall", humanize=0.15),
                      ev, 1.0, etouffer=False)
    ev = [(t, c.transposer(n, 12), d, v - 34) for t, n, d, v in m["thème 2"] + m["fin"]]
    c.placer_resonant(ici, c.voix(score, "glock", 2, instrument="glockenspiel", volume=V["glock"],
                                  pan=0.15, reverb=0.3, reverb_type="hall", humanize=0.15),
                      ev, 1.0, etouffer=False)

    # --- Chœur (« ah ») : le second thème et la fin.
    ev = []
    for mm in range(THEME2, MESURES):
        for debut, nom, d in moities(GRILLE[mm]):
            ev.append((mm * 4 + debut, ACCORDS[nom][1], d, 70 if mm < FIN else 76))
    c.placer(score.part("choeur", instrument="choir", volume=V["choeur"], spread=0.15, humanize=0.1),
             ev, TOTAL)

    # --- Percussions : taiko (tom grave) au pas des violoncelles, « don-doko »
    # toutes les deux mesures ; caisse claire en roulement à la fin de la montée ; cymbale aux
    # grandes entrées seulement.
    taiko, caisse, cymb = [], [], []
    T = D.LOW_TOM
    for mm in range(MESURES):
        t0 = mm * 4
        s = section(mm)
        if s == "exploration":
            if mm % 4 == 2:
                taiko.append((t0, T, 64))
            continue
        if s == "fin":
            if mm == FIN:
                taiko += [(t0, T, 100), (t0 + 1.5, T, 84), (t0 + 2, T, 104)]
            else:
                taiko.append((t0, T, 112))
            continue
        if s == "montée":
            taiko += [(t0 + k * .5, T, 62 + 6 * (mm - MONTEE) + (10 if k % 2 == 0 else 0)) for k in range(8)]
            continue
        taiko += [(t0, T, 96), (t0 + 1.5, T, 64), (t0 + 2, T, 80)]
        if mm % 2 == 1:  # « don-doko » toutes les deux mesures
            taiko += [(t0 + 3, T, 70), (t0 + 3.5, T, 66), (t0 + 3.75, T, 74)]
        else:
            taiko.append((t0 + 3, T, 70))
    t0 = (THEME2 - 1) * 4
    caisse += [(t0 + k * .25, D.SNARE, 40 + 4 * k) for k in range(16)]
    for mm in (FANFARE, THEME1, THEME2, MESURES - 1):
        cymb.append((mm * 4, D.CRASH, 92))
    batterie = [("taiko", taiko, 2, dict(reverb=0.35, reverb_type="hall", lowpass=2500, highpass=50)),
                ("caisse", caisse, 1, dict(reverb=0.3, reverb_type="hall", pan=-0.1)),
                ("cymbale", cymb, 8, dict(highpass=300, lowpass=9000, pan=0.15, reverb=0.3,
                                          reverb_type="hall"))]
    for nom, coups, maxi, reglages in batterie:
        frappes(score.part(nom, volume=V[nom], humanize=0.1, **reglages), coups, maxi)
    return score


if __name__ == "__main__":
    c.produire(sys.modules[__name__])
