"""« Grande aventure » en version courte, pour l'annonce de la grande mise à
jour de la balade 3D (2026-12-31, outils/video/balade/plan-trajet.md).

Les mêmes instruments, accords et mélodies que grande_aventure.py, rangés en
20 mesures (36,4 s, une mesure = 1,818 s) pour suivre le film :
  intro (2, 0 → 3,6 s, Himeji) · thème (8, 3,6 → 18,2 s, les douze lieux et
  le Pavillon d'or) · exploration (3, 18,2 → 23,6 s, les trois nouveaux) ·
  montée (2, 23,6 → 27,3 s) · thème un ton plus haut (3, 27,3 → 32,7 s) ·
  fin (2, 32,7 → 36,4 s), le dernier accord sur l'écran de fin.

    python outils/video/musique/aventure_trajet.py --mix   # le mix seulement
    python outils/video/musique/verifier.py aventure_trajet

Sortie (hors de git) : videos/musique/aventure-trajet.wav à −16 LUFS.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import commun as c  # noqa: E402
import grande_aventure as g  # noqa: E402

g.NOM = "aventure-trajet"
g.INTRO, g.THEME1, g.EXPLO, g.MONTEE, g.THEME2, g.FIN, g.MESURES = 0, 2, 10, 13, 15, 18, 20
g.TOTAL = g.MESURES * 4
g.SECTIONS = [("intro", 0, 2), ("thème", 2, 10), ("exploration", 10, 13), ("montée", 13, 15), ("thème 2", 15, 18), ("fin", 18, 20)]
g.GRILLE = (["F", ("Bb", "C")]
            + ["F", "C/E", "Dm", "Bb", "Gm7", "C", "F", ("Bb", "C")]
            + ["Dm", "Bb", "F"]
            + ["Am7", ("Dsus4", "D")]                 # la fin de la montée : ii – V de sol
            + ["G", "D/F#", ("Em", "C")]
            + [("C", "D"), "G"])
assert len(g.GRILLE) == g.MESURES

EXPLO_C = g.EXPLO_M[:10]                               # trois mesures : ré mineur, si♭, fa
APPELS_C = g.APPELS[6:]                                # la tête du thème sur la mineur puis ré
THEME2_C = g.THEME[:7] + [("F5", 1.5), ("E5", .5), ("D5", 2)]  # la première phrase, qui se pose sur mi mineur – do
assert c.duree_ligne(EXPLO_C) == 12 and c.duree_ligne(APPELS_C) == 8 and c.duree_ligne(THEME2_C) == 12


def melodies():
    montee = [(t, n, d, v + 10 * int((t - g.MONTEE * 4) // 4)) for t, n, d, v in c.ligne(APPELS_C, g.MONTEE * 4, vel=84)]
    return {
        "thème": g.nuancer(c.ligne(g.THEME, g.THEME1 * 4, vel=90), g.THEME1 * 4, 8, elan=6),
        "exploration": g.nuancer(c.ligne(EXPLO_C, g.EXPLO * 4, vel=84, decalage=-12), g.EXPLO * 4, 3),
        "montée": montee,
        "thème 2": g.nuancer(c.ligne(THEME2_C, g.THEME2 * 4, vel=99, decalage=2), g.THEME2 * 4, 3, elan=4),
        "fin": c.ligne(g.FIN_M, g.FIN * 4, vel=104),
    }


g.melodies = melodies
# ce module se présente comme grande_aventure changé (pour commun.produire et verifier.py)
globals().update({k: v for k, v in vars(g).items() if not k.startswith("__")})

if __name__ == "__main__":
    c.produire(sys.modules[__name__])
