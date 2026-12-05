"""« J-pop énergique » en version courte, pour la vidéo d'hiver de la carte
(2026-12-05, outils/video/calendrier/plan-hiver.md).

Les mêmes instruments, accords et mélodies que jpop_energique.py, rangés en
16 mesures (24 s, une mesure = 1,5 s = 90 images à 60 images/s), pour que
chaque coupe du montage tombe sur un début de mesure :
  intro, la phrase du refrain dès la première image (2 mesures, 0 → 3 s) ·
  pré-refrain qui monte, avec la « kime » et le roulement de caisse claire
  (4, 3 → 9 s) · refrain entier (8, 9 → 21 s) · fin en ré, l'accord tenu (2).
Pas de couplet, de pont ni de dernier refrain un demi-ton plus haut : la fin
reste en ré majeur.

    python outils/video/musique/jpop_hiver.py --mix   # le mix seulement
    python outils/video/musique/verifier.py jpop_hiver

Sortie (hors de git) : videos/musique/jpop-hiver.wav à −16 LUFS.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402
import jpop_energique as j  # noqa: E402

# construire() de jpop_energique lit ses noms dans son propre module : on les y change.
j.NOM = "jpop-hiver"
j.INTRO, j.PRE, j.REFRAIN1, j.FIN, j.MESURES = 0, 2, 6, 14, 16
j.COUPLET = j.PRE                       # pas de couplet
j.PONT = j.FIN                          # ni de pont
j.REFRAIN2 = j.MESURES                  # ni de dernier refrain (decalage() reste à 0)
j.TOTAL = j.MESURES * 4
j.SECTIONS = [("intro", 0, 2), ("pré-refr.", 2, 6), ("refrain", 6, 14), ("fin", 14, 16)]
j.GRILLE = (["Gmaj7", "A"]
            + ["Em7", "F#m7", "Gmaj7", ("A7sus4", "A7")]
            + j.G_REFRAIN
            + ["D", "D"])
j.TONIQUE_FIN, j.ARPEGE_FIN = "D", ["D5", "F#5", "A5", "D6"]
j.CYMBALES = (0, 6, 10)                 # le début, le refrain, sa deuxième moitié
j.TOMS = (1, 9, 13)                     # avant la carte, avant la balade, avant la fin
assert len(j.GRILLE) == j.MESURES


def melodies():
    return {
        "intro": c.ligne(j.P1, 0, vel=92),
        "couplet": [],
        "pré-refrain": c.ligne(j.PRE_M, j.PRE * 4, vel=80),
        "refrain": c.ligne(j.REFRAIN, j.REFRAIN1 * 4, vel=98),
        "pont": [],
        "refrain 2": [],
    }


j.melodies = melodies
# ce module se présente comme jpop_energique changé (pour commun.produire et verifier.py)
globals().update({k: v for k, v in vars(j).items() if not k.startswith("__")})

if __name__ == "__main__":
    c.produire(sys.modules[__name__])
