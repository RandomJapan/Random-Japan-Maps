# -*- coding: utf-8 -*-
"""Dōgo Onsen (2026-12-26) : le héron blanc de la légende, posé (sur sa pierre, sur la tourelle de l'annexe, en petit sur la grille) et les ailes levées (sur la tour du tambour, sur
l'horloge) ; la statue du poète Masaoka Shiki en tenue de base-ball. Le devant vers +z, les pieds à y = 0 ; le héron haut de 0,9, le poète de 1,62. Une seule peau chacun ; leurs couleurs
(les pattes, le bec) : dogo.js, d'après la place de chaque point. Pour les refaire : fabriquer.py dogo."""
import numpy as np
from sculpture import *
G = {}
def corps_h(P):  # un œuf penché, la queue en pointe, le cou en S, la tête fine et son bec
    d = ovale(P, (0, .455, -.01), (.105, .115, .185)); d = fondre(d, ovale(P, (0, .50, .09), (.080, .095, .095)), .05)
    d = fondre(d, fil(P, [((0, .43, -.12), .075), ((0, .37, -.24), .040), ((0, .335, -.32), .012)], 3, .02), .04)
    d = fondre(d, fil(P, [((0, .52, .12), .055), ((0, .60, .205), .036), ((0, .69, .175), .028), ((0, .77, .125), .026), ((0, .835, .165), .030)], 4, .01), .03)
    d = fondre(d, ovale(P, (0, .845, .185), (.036, .038, .056)), .02)
    d = fondre(d, fil(P, [((0, .848, .22), .017), ((0, .835, .30), .012), ((0, .815, .39), .005)], 3, .004), .008)
    return fondre(d, fil(P, [((0, .870, .15), .010), ((0, .865, .08), .008), ((0, .835, .02), .004)], 3, .004), .010)  # (l'aigrette)
def pattes(P):
    d = None
    for s in (-1, 1):
        e = fil(P, [((s * .045, .40, -.01), .026), ((s * .043, .22, -.028), .0145), ((s * .043, .02, .0), .0135)], 3, .004)
        for dx, dz in ((0, .075), (.045, .055), (-.045, .055), (0, -.05)): e = fondre(e, boudin(P, (s * .043, .012, 0), (s * .043 + dx, .010, dz), .013, .009), .008)
        d = e if d is None else np.minimum(d, e)
    return d
def heron(P): return fondre(corps_h(P), pattes(P), .020)
def ailes(P):  # deux ailes levées : le bras, puis une nappe de plumes qui s'amincit et finit en doigts ronds
    d = None
    for s in (-1, 1):
        e = fil(P, [((s * .05, .52, .03), .050), ((s * .26, .70, .05), .036), ((s * .46, .80, .01), .026), ((s * .74, .98, -.06), .012)], 4, .01)
        for k in range(7):
            t = k / 6; x = .14 + .56 * t; y = .60 + .36 * t - .05 * np.sin(t * 3.1); L = .27 - .07 * t; e = fondre(e, ovale(P, (s * x, y - .020, -.13 + .02 * t), (.100, .030, L)), .055)
        d = e if d is None else np.minimum(d, e)
    return d
def heronVol(P): return fondre(heron(P), ailes(P), .035)
def shiki(P):  # les pieds écartés, la culotte bouffante et les longues chaussettes, la chemise ceinturée, la casquette ; les deux mains sur le pommeau de la batte posée devant lui
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = None
    for s in (-1, 1):
        e = ovale(P, (s * .150, .045, .055), (.080, .058, .145)); e = fondre(e, fil(P, [((s * .145, .08, .0), .058), ((s * .142, .26, -.005), .072), ((s * .135, .40, .0), .068)], 3, .02), .04)
        e = fondre(e, fil(P, [((s * .135, .42, .0), .098), ((s * .120, .56, .005), .112), ((s * .085, .70, .0), .110)], 3, .03), .025); d = e if d is None else fondre(d, e, .035)
    d = fondre(d, ovale(P, (0, .76, .0), (.200, .110, .145)), .05); d = fondre(d, ovale(P, (0, .98, .005), (.205, .235, .150)), .035); d = fondre(d, ovale(P, (0, 1.135, -.005), (.230, .085, .125)), .06)
    r = np.sqrt((x / .200) ** 2 + (z / .150) ** 2); d = fondre(d, np.maximum(np.abs(r - 1) * .16 - .016, np.abs(y - .795) - .024), .012)  # (la ceinture)
    for s in (-1, 1): d = fondre(d, fil(P, [((s * .225, 1.13, .0), .072), ((s * .300, .985, .075), .066), ((s * .215, .885, .185), .056), ((s * .055, .900, .265), .044)], 4, .01), .03)
    d = fondre(d, ovale(P, (0, .915, .285), (.070, .072, .062)), .03)  # (les deux mains, l'une sur l'autre)
    d = fondre(d, fil(P, [((0, .97, .290), .034), ((0, .90, .292), .024), ((0, .55, .310), .036), ((0, .22, .325), .050), ((0, .03, .335), .046)], 4, .01), .012)  # (la batte)
    d = fondre(d, boudin(P, (0, 1.17, .0), (0, 1.27, .005), .068, .066), .04); d = fondre(d, ovale(P, (0, 1.395, .015), (.160, .170, .158)), .035)
    for s in (-1, 1): d = fondre(d, ovale(P, (s * .158, 1.375, .0), (.022, .040, .032)), .015); d = fondre(d, ovale(P, (s * .062, 1.392, .160), (.026, .014, .014)), .012); d = fondre(d, ovale(P, (s * .066, 1.428, .156), (.034, .010, .014)), .012)
    d = fondre(d, ovale(P, (0, 1.362, .176), (.020, .026, .020)), .015); d = fondre(d, ovale(P, (0, 1.300, .160), (.038, .010, .014)), .012)
    c = np.maximum(ovale(P, (0, 1.475, .0), (.176, .125, .176)), 1.455 - y); d = fondre(d, c, .012); v = ovale(P, (0, 1.468, .175), (.120, .016, .105)); d = fondre(d, v, .015); return fondre(d, ovale(P, (0, 1.604, .0), (.022, .014, .022)), .010)
G['heron'] = dict(m=peau(heron, (-.22, -.03, -.42), (.22, .98, .48), .0055, True), n=620)
G['heronVol'] = dict(m=peau(heronVol, (-1.0, -.03, -.60), (1.0, 1.15, .48), .0065, True), n=900)
G['shiki'] = dict(m=peau(shiki, (-.50, -.06, -.36), (.50, 1.72, .50), .0085, True), n=1900)
def scene(P, base=None): return np.minimum(globals()[base](P), P[..., 1] + .06) if base in G else P[..., 1] + 9
def teinte(nom, v, n, k):
    if nom != 'shiki': return np.zeros(len(v), np.float32)
    return np.clip(.5 + .5 * n[:, 1] + .12 * np.sin(v[:, 0] * 23 + v[:, 1] * 17) - .25 * np.clip(.3 - v[:, 1], 0, 1), 0, 1).astype(np.float32)  # (le bronze, plus vert sur ce qui regarde le ciel)
COULEURS = dict(heron='f4f2ea', heronVol='f4f2ea', shiki='6b6152'); LOIN = dict(heron=130, heronVol=190, shiki=260); CALOTTES = (); MIETTES = {}; LISSER = dict(heron=1, heronVol=1, shiki=1)
DECALE = dict(heron=-1.5, heronVol=0, shiki=1.5)
VUES = (('face', (0, 1.4, 6), (0, .75, 0), 62), ('34', (3.4, 2.0, 5), (0, .75, 0), 62), ('dos', (-3.0, 2.0, -5), (0, .75, 0), 62), ('heron', (.1, .9, 1.9), (-1.5, .5, 0), 60), ('vol', (1.0, 1.3, 2.4), (0, .6, 0), 60), ('shiki', (2.4, 1.5, 2.9), (1.5, .85, 0), 60))
