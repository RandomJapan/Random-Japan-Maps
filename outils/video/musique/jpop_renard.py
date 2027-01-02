"""« J-pop énergique » en version de 30 s, pour « Where is this fox running? »
(2026-12-31, outils/video/balade/plan-travelings.md).

Les mêmes instruments, accords et mélodies que jpop_energique.py, rangés
autrement que dans jpop_explorer.py, en 20 mesures (une mesure = 1,5 s : le
renard change de lieu à chacune) :
  l'accroche, la phrase du refrain (2) · la fin du couplet, plus légère (4) ·
  le pré-refrain, qui monte (4) · une mesure qui mène au mi bémol (1) · le
  refrain un demi-ton plus haut dès le tunnel de torii, à 16,5 s (6) · la
  fin, l'accord tenu, quand il est arrivé (3).

    python outils/video/musique/jpop_renard.py --mix   # le mix seulement
    python outils/video/musique/verifier.py jpop_renard

Sortie (hors de git) : videos/musique/jpop-renard.wav à −16 LUFS.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402
import jpop_energique as j  # noqa: E402

j.NOM = "jpop-renard"
j.INTRO, j.COUPLET, j.PRE, j.PONT, j.REFRAIN2, j.FIN, j.MESURES = 0, 2, 6, 10, 11, 17, 20
j.REFRAIN1 = j.PONT                     # pas de premier refrain
j.TOTAL = j.MESURES * 4
j.SECTIONS = [("intro", 0, 2), ("couplet", 2, 6), ("pré-refr.", 6, 10), ("pont", 10, 11), ("refrain 2", 11, 17), ("fin", 17, 20)]
j.GRILLE = (["Gmaj7", "A"] + ["D", "A/C#", "G", "A"]
            + ["Em7", "F#m7", "Gmaj7", ("A7sus4", "A7")] + ["Bb"]
            + ["Abmaj7", "Bb", "Gm7", "Cm", "Abmaj7", "Bb"] + ["Eb"] * 3)
j.TONIQUE_FIN, j.ARPEGE_FIN = "Eb", ["Eb5", "G5", "Bb5", "Eb6"]
j.CYMBALES = (0, 11, 15)
j.TOMS = (1, 9, 10, 16)
assert len(j.GRILLE) == j.MESURES, len(j.GRILLE)
SUITE = j.COUPLET_M[22:]                # la deuxième phrase du couplet
VERS_MIB = j.PONT_M[-7:]                # la dernière mesure du pont : elle mène au mi bémol
assert c.duree_ligne(SUITE) == 16 and c.duree_ligne(VERS_MIB) == 4


def melodies():
    return {
        "intro": c.ligne(j.P1, 0, vel=94),
        "couplet": c.ligne(SUITE, j.COUPLET * 4, vel=88),
        "pré-refrain": c.ligne(j.PRE_M, j.PRE * 4, vel=82),
        "refrain": [],
        "pont": c.ligne(VERS_MIB, j.PONT * 4, vel=92),
        "refrain 2": c.ligne(j.P1 + j.P2 + j.P3, j.REFRAIN2 * 4, vel=102, decalage=1),
    }


j.melodies = melodies
# ce module se présente comme jpop_energique changé (pour commun.produire et verifier.py)
globals().update({k: v for k, v in vars(j).items() if not k.startswith("__")})

if __name__ == "__main__":
    c.produire(sys.modules[__name__])
    # le dernier accord revient avec le dernier bond de Kon, et sonne jusqu'au bout
    c.reprendre(j.NOM, 17 * 1.5, 19 * 1.5, 3.0, 0.8)
