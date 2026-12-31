"""« City pop de nuit » en version de 31 s, pour « Imagine one night train
across Japan » (2026-12-31, outils/video/balade/plan-travelings.md).

Les mêmes instruments, accords et mélodies que city_pop_nuit.py, en 13
mesures (une mesure = 2,4 s : un arrêt du train) : l'intro du piano
électrique (2) · le couplet au vibraphone, tout le voyage de nuit (8) · le
lever du soleil : la première phrase du refrain, au vibraphone, sur l'accord
qui reste en l'air (3).

    python outils/video/musique/city_pop_train.py --mix
    python outils/video/musique/verifier.py city_pop_train

Sortie (hors de git) : videos/musique/city-pop-train.wav à −16 LUFS.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import city_pop_nuit as n  # noqa: E402
import commun as c  # noqa: E402

n.NOM = "city-pop-train"
n.INTRO, n.COUPLET, n.FIN, n.MESURES = 0, 2, 10, 13
n.REFRAIN1 = n.REFRAIN2 = 10            # pas de refrain entier
n.TOTAL = n.MESURES * 4
n.SECTIONS = [("intro", 0, 2), ("couplet", 2, 10), ("fin", 10, 13)]
n.GRILLE = ["Gm7", "C7"] + ["Dm7", "G7", "Cmaj7", "Am7", "Dm7", "G7", ("Em7", "A7"), ("Dm7", "G7")] + ["Fmaj7"] * 3
assert len(n.GRILLE) == n.MESURES
FIN_M = [("A4", .5), ("C5", .5), ("E5", 1.5), ("D5", .5), ("C5", .5), ("A4", 1.5)]


def melodies():
    return {
        "refrain": [],
        "couplet": c.ligne(n.COUPLET_M, n.COUPLET * 4, vel=94) + c.ligne(FIN_M, n.FIN * 4 + 4, vel=84),
        "refrain 2": [],
    }


n.melodies = melodies
# (les cuivres du refrain, comptés depuis REFRAIN2, tomberaient après la fin)
_placer = c.placer
c.placer = lambda part, ev, total: _placer(part, [e for e in ev if e[0] < total], total)
globals().update({k: v for k, v in vars(n).items() if not k.startswith("__")})

if __name__ == "__main__":
    c.produire(sys.modules[__name__])
    # le dernier accord revient pour la dernière question, et sonne jusqu'au dernier tunnel
    c.reprendre(n.NOM, 10 * 2.4, 12 * 2.4, 3.4, 0.6)
