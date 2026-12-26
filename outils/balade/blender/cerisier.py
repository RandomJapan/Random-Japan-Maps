# -*- coding: utf-8 -*-
"""Deux vieux cerisiers en fleurs (2026-12-26), hauts de 1 : le jeu les met à leur taille. Le style de la balade, les volumes d'un diorama et la lumière d'un animé : un tronc d'un seul tenant, évasé en
racines, dont les maîtresses branches sortent sans raccord ; une cime en gros bouquets ronds, portée par ces branches, aux creux bien marqués ; ni écorce ni fleurs sculptées (la matière du jeu les peint).
La teinte de la cime : le numéro du bouquet. Pour les refaire : fabriquer.py cerisier."""
import numpy as np
from functools import partial
from sculpture import *
G = {}; ARBRES = {}; ECHELLE = .13
def arbre(graine, penche):
    r = np.random.RandomState(graine); u = lambda a, b: a + (b - a) * r.rand(); P = lambda an, d, y: V(np.sin(an) * d, y, np.cos(an) * d)
    T = [(V(0, -.05, 0), .052), (V(.012 * penche, .07, .008), .041), (V(.030 * penche, .19, -.004), .035), (V(.006 * penche, .32, .006), .032), (V(-.012 * penche, .46, 0), .023), (V(.012, .62, .012), .013), (V(.02, .78, 0), .005)]
    bois = [T]; lobes = []; a0 = u(0, 6)
    for i in range(5):  # les racines
        an = a0 + i * 1.257 + u(-.3, .3); d = u(.10, .15); bois.append([(P(an, .012, .055), .030), (P(an + .1, d * .55, .010), .021), (P(an + .25, d, -.020), .009)])
    for i in range(5):  # les maîtresses branches, chacune sous son bouquet
        an = a0 + .5 + i * 1.257 + u(-.22, .22); d = u(.27, .35); y = u(.61, .73); y0 = .21 + .035 * ((i * 2) % 5); t = V(.02 * penche, 0, 0)
        c = [(P(an, .004, y0) + t, .026), (P(an - .12, d * .30, y0 + .115), .0225), (P(an + .10, d * .66, y - .115), .017), (P(an, d, y + .035), .007)]; bois.append(c)
        lobes.append((P(an, d * 1.03, y + .045), u(.150, .185)))
        for s in (-1, 1):  # deux rameaux
            q = c[2][0]; an2 = an + s * u(.75, 1.1); e = q + P(an2, u(.10, .13), u(.10, .13)); bois.append([(q - V(0, .012, 0), .012), ((q + e) / 2 + V(0, .012, 0), .009), (e, .004)])
            lobes.append((e + P(an2, .012, .012), u(.092, .118) if s > 0 else u(.078, .092)))
    lobes += [(V(.02, .845, 0), .150), (P(a0 + 1.1, .15, .80), .150), (P(a0 + 3.2, .16, .775), .155), (P(a0 + 5.2, .15, .81), .145)]
    for i in range(3): an = a0 + 1.13 + i * 2.1 + u(-.2, .2); lobes.append((P(an, u(.42, .47), u(.585, .64)), u(.085, .105)))
    fleurs = []  # les petites touffes qui font le bord de chaque bouquet
    for n, (c, R) in enumerate(lobes):
        N = int(round(15 * (R / .16) ** 1.3))
        for i in range(N):
            y = 1 - 1.62 * (i + .5) / N; q = np.sqrt(max(0, 1 - y * y)); an = i * 2.39996 + n * 1.7; p = c + V(np.cos(an) * q, y * .94, np.sin(an) * q) * R * u(.72, .82)
            if all(np.linalg.norm(p - c2) > R2 * .86 for m, (c2, R2) in enumerate(lobes) if m != n): fleurs.append((p, u(.056, .076) * (R / .16) ** .7))
    return dict(bois=bois, lobes=lobes, fleurs=fleurs)
for nom, g, p in (('A', 5, 1), ('B', 12, -1)): ARBRES[nom] = arbre(g, p)
def bois(P, nom):
    d = None
    for c in ARBRES[nom]['bois']: e = chaine(P, [(tuple(a), r) for a, r in c], .02); d = e if d is None else fondre(d, e, .024)
    a = np.arctan2(P[..., 0], P[..., 2]); return d - .0022 * np.sin(a * 5 + P[..., 1] * 16)  # (le tronc se tord un peu)
def boule(P, c, r, bas): q = P - c; y = q[..., 1]; return np.sqrt(q[..., 0] ** 2 + q[..., 2] ** 2 + np.where(y < 0, y * bas, y) ** 2) - r
def cime(P, nom):
    A = ARBRES[nom]; d = None
    for c, r in A['lobes']: e = boule(P, c, r * .93, 1.45); d = e if d is None else fondre(d, e, .028)
    for c, r in A['fleurs']: d = fondre(d, boule(P, c, r, 1.25), .017)
    return d
for nom in ARBRES:
    G['bois' + nom] = dict(m=peau(partial(bois, nom=nom), (-.66, -.13, -.66), (.66, 1.0, .66), .0068, True), n=1700)
    G['cime' + nom] = dict(m=peau(partial(cime, nom=nom), (-.80, .34, -.80), (.80, 1.16, .80), .0088, True), n=2700)
def scene(P, base=None): return cime(P, base[-1]) if base.startswith('cime') else np.minimum(bois(P, base[-1]), cime(P, base[-1]) + .02)
def teinte(nom, v, n, k):
    if nom.startswith('cime'): return np.argmin([boule(v, c, r, 1.3) for c, r in ARBRES[nom[-1]]['lobes']], axis=0).astype(np.float32) / 255
    return np.clip((.9 - k) * 1.4, 0, 1).astype(np.float32)
COULEURS = dict(boisA='5a4334', cimeA='f6b6cb', boisB='5a4334', cimeB='f6b6cb'); LOIN = dict(boisA=230, cimeA=560, boisB=230, cimeB=560); MIETTES = {}; LISSER = dict(cimeA=2, cimeB=2); CALOTTES = (); DECALE = dict(boisB=1.5, cimeB=1.5)
VUES = (('face', (.75, .62, 4.6), (.75, .52, 0), 72), ('haut', (2.6, 1.9, 3.6), (.75, .5, 0), 55), ('dessous', (.35, .12, 1.7), (.05, .55, 0), 38), ('tronc', (-.5, .35, 1.3), (0, .3, 0), 45), ('dosB', (2.9, .7, -2.2), (1.5, .55, 0), 55), ('cimeA', (.9, .95, 1.5), (0, .7, 0), 60))
