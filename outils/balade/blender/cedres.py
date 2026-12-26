# -*- coding: utf-8 -*-
"""Les cèdres du Japon (杉, sugi) : trois arbres hauts et étroits, hauts de 1. Un tronc droit au pied évasé ; une cime d'une seule peau, faite d'étages de branches rondes et retombantes : chaque étage déborde de celui du dessus,
son bord est festonné, un creux d'ombre le sépare du suivant (sur les planches : des masses, jamais des cônes empilés). La teinte de la cime : du tronc (0) au bout des branches (1). Il y en a des forêts entières : peu de triangles.
Pour les refaire : fabriquer.py cedres."""
from arbres import *
A = {}; TRI = {}
class Cedre(Arbre):
    """etages : [(y, rayon, [une branche : (point, rayon)…])]. Dans un étage tout se fond ; d'un étage à l'autre, presque pas : le creux reste."""
    def __init__(s, bois, etages, tors=.0008):
        s.etages = etages; Arbre.__init__(s, bois, [(V(0, .945, 0), .030, .40, .8)] + [(V(0, y, 0), R, .8, 1) for y, R, _ in etages], [], tors=tors, rideaux=[c for *_, L in etages for c in L])
    def dcime(s, P):
        d = None  # (la pointe : le haut du dernier étage, qui s'effile)
        for y, R, L in s.etages[::-1]:
            e = boule(P, V(0, y + .012 + .10 * R, 0), .62 * R + .010, .95, 1.5)
            for c in L: e = fondre(e, fil(P, c, 3, .010), .014)
            d = fondre(e, fil(P, [(V(0, y - .01, 0), .040), (V(0, y + .055, 0), .024), (V(0, y + .115, 0), .005)], 3, .012), .030) if d is None else fondre(d, e, .005)
        return d
def cedre(graine, n, R0, bas, k=7, haut=.86):
    r = np.random.RandomState(graine); u = r.uniform; T = [(V(0, -.10, 0), .036), (V(0, -.012, 0), .030), (V(0, .035, 0), .0215), (V(.002, .14, 0), .0175), (V(-.002, .40, 0), .0125), (V(0, .75, 0), .006), (V(0, .90, 0), .002)]; E = []
    for i in range(n):
        t = i / (n - 1); y = bas + (haut - bas) * t ** .90; R = (R0 * (1 - t) ** .80 + .044) * u(.94, 1.06); m = max(5, k - int(t * 2.6)); a0 = i * 2.4 + u(0, 1); L = []; ox, oz = u(-.10, .10, 2) * R
        for j in range(m):
            an = a0 + j * 2 * np.pi / m + u(-.12, .12); q = R * u(.84, 1.08); g = .016 + 1.55 * R / m; o = V(ox, 0, oz)
            L.append([(D(an, q * .22, y + .10 * R + .022) + o, g * .85), (D(an, q * .60, y + .010) + o, g), (D(an, q * .90, y - .012 - .17 * R) + o, g * .74), (D(an, q * 1.04, y - .020 - .34 * R) + o, g * .34)])
        E.append((y, R, L))
    return Cedre([T] + [c for c in racines(r, 5, .05, .07, .014)], E)
A['sugi'] = cedre(4, 7, .150, .285); A['sugi2'] = cedre(11, 6, .172, .250); A['sugi3'] = cedre(23, 8, .132, .330)
for n in A: TRI[n] = (260, 1500)
installer(globals(), A, TRI, couleurs={n: '4f8a4a' for n in A}, loin=(44, 190), pas=(.0050, .0066))
def teinte(nom, v, n, k):  # (vers le bout des branches : plus loin du tronc que la moyenne à cette hauteur)
    if not nom.startswith('cime'): return np.clip((.9 - k) * 1.4, 0, 1).astype(np.float32)
    d = np.hypot(v[:, 0], v[:, 2]); e = .035 + .19 * np.clip(1 - v[:, 1], 0, .74); return np.clip((d / e - .40) / .60, 0, 1).astype(np.float32)
ECHELLE = .07
VUES = [(n, (i * 1.35 - .3, .30, 1.75), (i * 1.35, .48, 0), 40) for i, n in enumerate(A)] + [('dessous', (-.25, .06, .55), (0, .5, 0), 60), ('pres', (.2, .55, .75), (0, .5, 0), 40), ('dessus', (.4, 1.5, .8), (0, .5, 0), 40)]
