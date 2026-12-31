"""« J-pop énergique » en version de 30 s, pour « Explore Japan with this game »
(2026-12-31, outils/video/balade/plan-explorer.md).

Les mêmes instruments, accords et mélodies que jpop_energique.py, rangés en
20 mesures (30 s, une mesure = 1,5 s = 90 images à 60 images/s), pour que
chaque coupe du montage tombe sur un temps :
  intro, la phrase du refrain dès la première image (2 mesures, 0 → 3 s :
  l'accroche) · pré-refrain (4, 3 → 9 s : le compagnon, la balade) · refrain
  entier (8, 9 → 21 s : ce qu'on fait) · la fin du pont, qui monte (2, 21 →
  24 s : le feu d'artifice) · la troisième phrase du refrain un demi-ton plus
  haut (2, 24 → 27 s : la carte) · fin en mi bémol, l'accord tenu (2).

    python outils/video/musique/jpop_explorer.py --mix   # le mix seulement
    python outils/video/musique/verifier.py jpop_explorer

Sortie (hors de git) : videos/musique/jpop-explorer.wav à −16 LUFS.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402
import jpop_energique as j  # noqa: E402

# construire() de jpop_energique lit ses noms dans son propre module : on les y change.
PONT0, REFRAIN20 = j.PONT, j.REFRAIN2
G_PONT, G_FINAL = j.GRILLE[PONT0 + 2:PONT0 + 4], j.GRILLE[REFRAIN20 + 4:REFRAIN20 + 6]
j.NOM = "jpop-explorer"
j.INTRO, j.PRE, j.REFRAIN1, j.PONT, j.REFRAIN2, j.FIN, j.MESURES = 0, 2, 6, 14, 16, 18, 20
j.COUPLET = j.PRE                       # pas de couplet
j.TOTAL = j.MESURES * 4
j.SECTIONS = [("intro", 0, 2), ("pré-refr.", 2, 6), ("refrain", 6, 14), ("pont", 14, 16), ("refrain 2", 16, 18), ("fin", 18, 20)]
j.GRILLE = (["Gmaj7", "A"]
            + ["Em7", "F#m7", "Gmaj7", ("A7sus4", "A7")]
            + j.G_REFRAIN
            + G_PONT + G_FINAL
            + ["Eb", "Eb"])
j.TONIQUE_FIN, j.ARPEGE_FIN = "Eb", ["Eb5", "G5", "Bb5", "Eb6"]
j.CYMBALES = (0, 6, 10, 16)             # le début, le refrain, sa deuxième moitié, le demi-ton plus haut
j.TOMS = (1, 9, 13, 17)
assert len(j.GRILLE) == j.MESURES, len(j.GRILLE)
MONTEE = j.PONT_M[-13:]                 # (les deux dernières mesures du pont : elles mènent au mi bémol)
assert c.duree_ligne(MONTEE) == 8 and c.duree_ligne(j.P3) == 8


def melodies():
    return {
        "intro": c.ligne(j.P1, 0, vel=92),
        "couplet": [],
        "pré-refrain": c.ligne(j.PRE_M, j.PRE * 4, vel=80),
        "refrain": c.ligne(j.REFRAIN, j.REFRAIN1 * 4, vel=98),
        "pont": c.ligne(MONTEE, j.PONT * 4, vel=92),
        "refrain 2": c.ligne(j.P3, j.REFRAIN2 * 4, vel=102, decalage=1),
    }


j.melodies = melodies
# ce module se présente comme jpop_energique changé (pour commun.produire et verifier.py)
globals().update({k: v for k, v in vars(j).items() if not k.startswith("__")})

if __name__ == "__main__":
    c.produire(sys.modules[__name__])
