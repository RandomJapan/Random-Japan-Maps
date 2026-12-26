# -*- coding: utf-8 -*-
"""Les Trente Bouddhas (2026-12-26) : les deux gardiens Nio de pierre, le fût des grands cèdres, le rocher et le coussin de mousse. Le sol à y = 0. Pour les refaire : fabriquer.py sanjubutsu.
- agyo (la bouche ouverte, à droite en arrivant) et ungyo (la bouche fermée, à gauche) : debout sur leur bloc de roche (jusqu'à -0,66), ils regardent vers +z ; chacun lève la main du dehors, l'autre
  est du côté du torii. Une seule peau : la statue, son écharpe et sa roche, comme taillées dans la même pierre, usées par la pluie.
- fut : un cèdre de 26 m, 50 cm de rayon à hauteur d'homme, le pied qui s'ouvre en racines ; roche, coussin : rayon 1 à peu près. sanjubutsu.js les tourne et les étire."""
import numpy as np
from sculpture import *
G = {}
def onde(P, a, s):  # l'usure : de larges creux, jamais de petites bosses (on les verrait trembler de loin)
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; return a * (np.sin(x * 5.1 + s) * np.cos(z * 4.7 - s) + .7 * np.sin(y * 6.3 + x * 2.9 + s * 2))
# ---- les gardiens, dans le repère d'Agyō (le torii du côté des x négatifs) ; Ungyō est retourné
def jambes(q):
    d = None
    for s in (-1, 1):
        x = .27 * s; j = fil(q, [((.13 * s, .86, .0), .20), ((.25 * s, .50, .08), .155), ((x, .24, .02), .125), ((x, .08, .03), .10)], 3, .03)
        j = fondre(j, ovale(q, (x, .33, -.02), (.125, .17, .13)), .05); j = fondre(j, ovale(q, (.25 * s, .50, .13), (.12, .11, .10)), .05)
        p = ovale(q, (x + .03 * s, .055, .17), (.125, .095, .21)); j = fondre(j, p, .06)
        for k in range(4): j = fondre(j, ovale(q, (x + .03 * s + (k - 1.5) * .058, .045, .355), (.032, .042, .045)), .018)
        d = j if d is None else np.minimum(d, j)
    return d
def jupe(q):
    """La jupe nouée (裳) : évasée, soufflée vers le dehors, ouverte devant sur les genoux ; ses plis profonds."""
    x, y, z = q[..., 0] - .06 * np.clip(1. - q[..., 1], 0, 1), q[..., 1], q[..., 2]; a = np.arctan2(x, z); t = np.clip((1.06 - y) / .70, 0, 1.2)
    rx = .285 + .20 * t ** .8; rz = .235 + .125 * t ** .8; k = np.sqrt((x / rx) ** 2 + (z / rz) ** 2)
    d = (k - 1) * np.minimum(rx, rz) + .030 * np.clip(t * 1.6, 0, 1) * np.cos(a * 9 + 1.2 * np.sin(y * 4)); ourlet = .42 + .075 * np.cos(a) ** 8 * (z > 0) * 2.1 - .035 * np.cos(a * 9 + .4) + .05 * np.sin(a)
    return np.maximum(np.maximum(d * .8, y - 1.05), ourlet - y)
def torse(q):
    d = ovale(q, (.02, 1.13, .03), (.275, .22, .235)); d = fondre(d, ovale(q, (0, 1.43, .0), (.36, .25, .245)), .12)
    for s in (-1, 1):
        d = fondre(d, ovale(q, (s * .155, 1.485, .165), (.175, .115, .105)), .035); d = fondre(d, ovale(q, (s * .40, 1.565, -.01), (.165, .15, .16)), .07)
        d = fondre(d, boudin(q, (s * .34, 1.64, -.04), (s * .08, 1.78, -.02), .10, .13), .09)
        for y in (1.27, 1.13): d = fondre(d, ovale(q, (s * .075, y, .225), (.075, .060, .050)), .022)
    d = creuser(d, ovale(q, (.0, 1.00 + .03, .27), (.024, .03, .04)), .02)
    return fondre(d, boudin(q, (0, 1.60, .0), (0, 1.86, .03), .175, .175), .07)
def ceinture(q):
    d = np.maximum(fondre(torse(q) - .035, jupe(q) - .035, .05), np.abs(q[..., 1] - 1.02 + .05 * np.clip(q[..., 2], 0, 1)) - .055) + .010 * np.abs(np.sin(q[..., 1] * 60))
    n = ovale(q, (.02, 1.00, .29), (.085, .065, .055)); n = fondre(n, fil(q, [((.03, .98, .30), .045), ((.07, .82, .335), .052), ((.06, .64, .385), .055), ((.09, .50, .40), .030)], 3, .02), .03)
    return fondre(d, n, .02)
def poing(q, c, u):  # un poing serré : u, vers où il est tourné
    d = ovale(q, c, (.105, .10, .105))
    for k in range(4): d = fondre(d, ovale(q, (c[0] + (k - 1.5) * .046, c[1] + .012 - .006 * abs(k - 1.5), c[2] + .080), (.029, .062, .048)), .012)
    return fondre(d, boudin(q, (c[0] - .07 * u, c[1] - .035, c[2] + .10), (c[0] + .04 * u, c[1] - .025, c[2] + .125), .032, .028), .014)
def paume(q, c, n, haut, r=1.):
    """Une main ouverte, les doigts serrés : c, le milieu de la paume ; n, vers où elle regarde ; haut, vers où vont les doigts."""
    n = V(*n) / np.linalg.norm(n); h = V(*haut); h = h - n * (h @ n); h /= np.linalg.norm(h); w = np.cross(h, n); e = q - V(*c); a = np.stack([e @ w, e @ h, e @ n], -1) / r
    d = ovale(a, (0, 0, 0), (.100, .105, .052))
    for k in range(4): x = (k - 1.5) * .050; d = fondre(d, fil(a, [((x * .95, .06, .0), .034), ((x * 1.15, .15, -.002), .032), ((x * 1.3, .225 - .018 * abs(k - 1.4), .022), .024)], 2, .01), .012)
    d = fondre(d, fil(a, [((.07, -.03, .02), .040), ((.135, .035, .035), .034), ((.150, .105, .040), .024)], 2, .01), .018); return d * r
def bras(q, ah):
    e = (.43, 1.57, -.01); c = (.69, 1.45, .05) if ah else (.70, 1.40, .04); m = (.63, 1.83, .13) if ah else (.665, 1.72, .17)  # dehors : levé
    b = fil(q, [(e, .145), (tuple((np.array(e) + c) / 2 + (0, .02, .02)), .135), (c, .100), (tuple((np.array(c) + m) / 2 + (.01, 0, .02)), .108), (m, .075)], 3, .03)
    b = fondre(b, poing(q, (m[0], m[1] + .10, m[2] + .02), 1) if ah else paume(q, (m[0], m[1] + .13, m[2] + .03), (-.12, .05, 1), (.05, 1, -.05), 1.12), .04)
    e = (-.43, 1.56, -.01); c = (-.64, 1.22, -.04) if ah else (-.68, 1.27, -.05); m = (-.60, 1.00, .19) if ah else (-.415, 1.04, .22)  # dedans : la paume vers le sol, ou le poing sur la hanche
    a = fil(q, [(e, .145), (tuple((np.array(e) + c) / 2 + (-.01, 0, .02)), .135), (c, .098), (tuple((np.array(c) + m) / 2 + (-.01, 0, .01)), .105), (m, .072)], 3, .03)
    a = fondre(a, paume(q, (m[0], m[1] - .06, m[2] + .09), (0, -.75, .65), (-.1, .3, 1), 1.08) if ah else poing(q, (m[0] + .02, m[1] - .03, m[2] + .08), -1), .04)
    d = np.minimum(a, b)
    for A, B, f in ((V(.69, 1.45, .05), V(.64, 1.82, .14), .72), (V(-.64, 1.22, -.04), V(-.60, 1.0, .19), .68) if ah else (V(-.68, 1.27, -.05), V(-.42, 1.04, .22), .70)):  # les bracelets
        L = np.linalg.norm(B - A); u = (B - A) / L; t = (q - A) @ u - f * L; r = np.linalg.norm(q - A - ((q - A) @ u)[..., None] * u, axis=-1); d = fondre(d, np.maximum(np.maximum(d - .024, np.abs(t) - .030), r - .2), .010)
    return d
def tete(p, ah):
    """Grosse (le style diorama), taillée à grands traits qu'on lit de loin : des yeux ronds et saillants, creusés autour, des sourcils en flammes, un nez large."""
    K = 1.24; O = V(0, 1.80, .02); q = (p - O) / K + O
    d = ovale(q, (0, 2.10, .05), (.290, .285, .27)); d = fondre(d, ovale(q, (0, 1.93, .10), (.262, .17, .215)), .07)
    for s in (-1, 1):
        d = creuser(d, ovale(q, (s * .135, 2.100, .330), (.112, .090, .085)), .025); d = fondre(d, ovale(q, (s * .185, 1.965, .215), (.095, .075, .085)), .03)
        d = fondre(d, np.linalg.norm(q - V(s * .132, 2.095, .238), axis=-1) - .084, .007); d = creuser(d, ovale(q, (s * .116, 2.084, .335), (.040, .042, .046)), .006)
        d = fondre(d, fil(q, [((s * .030, 2.165, .330), .036), ((s * .110, 2.225, .310), .046), ((s * .215, 2.265, .225), .042), ((s * .290, 2.335, .110), .012)], 3, .02), .020)
        d = fondre(d, fil(q, [((s * .285, 2.13, .02), .050), ((s * .335, 2.17, -.01), .054), ((s * .340, 2.03, .0), .048), ((s * .310, 1.87, .02), .044)], 3, .02), .03)
        d = fondre(d, ovale(q, (s * .062, 1.990, .325), (.052, .042, .050)), .02)
    d = fondre(d, ovale(q, (0, 2.025, .325), (.050, .090, .072)), .025)
    if ah:  # « A » : la bouche grande ouverte, un rang de dents en haut, la langue
        c = V(0, 1.830, .235); d = fondre(d, ovale(q, tuple(c), (.205, .150, .115)), .03); d = creuser(d, ovale(q, (0, 1.835, .360), (.150, .098, .150)), .014)
        d = fondre(d, ovale(q, (0, 1.775, .255), (.095, .034, .070)), .010); d = fondre(d, np.maximum(ovale(q, (0, 1.900, .270), (.125, .042, .062)), .006 * np.cos(q[..., 0] * 125) - .034 + (1.900 - q[..., 1])), .006)
    else:  # « Un » : les lèvres serrées, les coins qui tombent
        d = fondre(d, ovale(q, (0, 1.840, .235), (.190, .110, .100)), .03); d = creuser(d, fil(q, [((-.170, 1.795, .235), .016), ((-.085, 1.852, .335), .020), ((0, 1.864, .350), .020), ((.085, 1.852, .335), .020), ((.170, 1.795, .235), .016)], 3, .01), .010)
        d = fondre(d, fil(q, [((-.130, 1.860, .265), .020), ((0, 1.905, .325), .030), ((.130, 1.860, .265), .020)], 3, .01), .012); d = fondre(d, fil(q, [((-.115, 1.790, .270), .024), ((0, 1.812, .330), .034), ((.115, 1.790, .270), .024)], 3, .01), .012)
    d = fondre(d, ovale(q, (0, 1.735, .185), (.11, .06, .085)), .03)
    # les cheveux tirés vers le haut, leur lisière ; le chignon et son lien
    c = np.maximum(ovale(q, (0, 2.13, .02), (.318, .320, .300)), 2.300 - .36 * np.clip(-q[..., 2] + .10, 0, 1) + .20 * np.abs(q[..., 0]) ** 1.5 - q[..., 1]) + .007 * np.sin(np.arctan2(q[..., 0], q[..., 2]) * 14); d = fondre(d, c, .012)
    d = fondre(d, boudin(q, (0, 2.40, .0), (0, 2.48, -.01), .095, .095), .03); return fondre(d, ovale(q, (0, 2.555, -.02), (.140, .105, .130)), .02) * K
ARC = [((.70 * np.sin(t), 2.16 + .68 * np.cos(t) + .020 * np.sin(t * 7), -.21 + .02 * np.sin(t * 5)), .098 + .016 * np.cos(t * 3)) for t in np.linspace(-2.25, 2.25, 17)]
def echarpe(q):
    """L'écharpe céleste (天衣) : un large ruban, en anneau derrière la tête, pris aux épaules ; ses pans tombent le long du corps jusqu'à la roche."""
    e = q.copy(); e[..., 2] = (q[..., 2] + .21) * 1.7 - .21; d = fil(e, ARC, 2, .02)
    for s in (-1, 1): d = fondre(d, fil(e, [((s * .50, 1.72, -.21), .100), ((s * .52, 1.40, -.24), .092), ((s * .43, 1.05, -.24), .088), ((s * .49, .72, -.25), .100), ((s * .44, .36, -.24), .105), ((s * .40, -.04, -.22), .120)], 3, .03), .05)
    return d
def socle(q):  # le bloc de roche sous leurs pieds : carré, ses arêtes usées, taillé à grands pans
    e = np.abs(q - V(0, -.36, .02)) - V(.42, .30, .34); d = np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - .075
    for n, c in (((.35, 1, .12), .13), ((-.5, 1, .2), .16), ((1, .16, .45), .50), ((-1, .10, .5), .53), ((.3, .55, 1), .33), ((.75, .1, 1), .60), ((-.6, -.1, 1), .64), ((0, .3, -1), .36)): n = V(*n) / np.linalg.norm(n); d = -fondre(-d, -(q @ n - c), .03)
    return np.maximum(d + onde(q, .016, 1.7), -.66 - q[..., 1])
def garde(P, ah):
    q = P if ah else P * V(-1, 1, 1); d = fondre(jambes(q), jupe(q), .02); d = fondre(d, torse(q), .03); d = fondre(d, ceinture(q), .015); d = fondre(d, bras(q, ah), .05); d = fondre(d, tete(q, ah), .035)
    d = fondre(d, echarpe(q), .03); return fondre(d + onde(q, .0045, .4 if ah else 2.3), socle(q), .05)
def agyo(P): return garde(P, True)
def ungyo(P): return garde(P, False)
for nom in ('agyo', 'ungyo'): G[nom] = dict(m=peau(globals()[nom], (-1.05, -.80, -.70), (1.05, 3.10, .75), .0125, True), n=5200)
# ---- le fût d'un cèdre centenaire : droit, cannelé, le pied ouvert en grosses racines qui filent dans la mousse
RAC = [(a, l, g) for a, l, g in ((.35, 1.45, .25), (1.35, 1.15, .19), (2.25, 1.60, .26), (3.45, 1.20, .20), (4.30, 1.50, .24), (5.45, 1.15, .19))]
def fut(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; h = np.clip(y, 0, 26); a = np.arctan2(x, z); r = np.hypot(x - .10 * np.sin(h * .16), z - .07 * np.sin(h * .21 + 1))
    R = .50 - .0135 * h + .30 * np.exp(-np.clip(y + .15, 0, 9) / .55); c = .055 * np.exp(-h / 9) + .010; d = (r - R - c * np.cos(a * 7 + .25 * np.sin(h * .5) + .4) * (.6 + .4 * np.sin(a * 2 + 1))) * .85
    for an, l, g in RAC:
        k = lambda s, h, w=0.: (np.sin(an + w) * s, h, np.cos(an + w) * s); d = ajouter(d, P, lambda q: fil(q, [(k(.34, .95), g * .8), (k(.62, .38), g * 1.05), (k(.62 + (l - .62) * .5, .10, .10), g * .85), (k(l, -.10, .22), g * .5), (k(l + .3, -.34, .28), g * .3)], 3, .03), k(l * .6, .3), l * .75, .12)
    return np.maximum(np.maximum(d, y - 26), -.75 - y)
G['fut'] = dict(m=peau(fut, (-2.1, -.9, -2.1), (2.1, 26.2, 2.1), .05, True), n=620)
# ---- le rocher moussu : bas, une épaule, un replat ; le coussin de mousse
def pan(d, P, n, c, k): n = V(*n) / np.linalg.norm(n); return -fondre(-d, -(P @ n - c), k)
def roche(P):
    d = ovale(P, (.10, .10, 0), (.98, .74, .74)); d = fondre(d, ovale(P, (-.52, .02, .22), (.60, .50, .58)), .14); d = fondre(d, ovale(P, (.42, .0, .38), (.54, .42, .44)), .12)
    for n, c in (((.10, 1, .10), .66), ((-.6, 1, .25), .66), ((.2, .3, 1), .72), ((-.8, .35, .7), .82), ((1, .35, .2), 1.0), ((.1, .3, -1), .60), ((.8, .8, .5), .98)): d = pan(d, P, n, c, .06)
    return np.maximum(d + .6 * onde(P * .6, .040, 1.1), -.40 - P[..., 1])
def coussin(P):
    d = ovale(P, (-.36, -.10, .04), (.74, .46, .62)); d = fondre(d, ovale(P, (.50, -.12, -.10), (.60, .38, .52)), .20); d = fondre(d, ovale(P, (.06, -.12, .40), (.58, .32, .40)), .18); return np.maximum(d + .5 * onde(P * .5, .03, .7), -.22 - P[..., 1])
G['roche'] = dict(m=peau(roche, (-1.5, -.6, -1.1), (1.5, 1.2, 1.2), .035, True), n=220)
G['coussin'] = dict(m=peau(coussin, (-1.5, -.35, -1.0), (1.5, .6, 1.2), .035, True), n=90)
def scene(P, base=None):  # l'ombre des creux : la forme elle-même, et le sol à son pied
    return np.minimum(globals()[base](P), P[..., 1] + (.80 if base in ('agyo', 'ungyo') else .16)) if base in G else P[..., 1] + 9
def teinte(nom, v, n, k):
    """La mousse (1) : ce qui regarde le ciel, le pied, les plis du bas ; jamais le visage ni la poitrine."""
    x, y, z = v.T; b = .5 + .5 * np.sin(x * 5.3 + 1.1 + y * 2.1) * np.cos(z * 4.9 - .4 + y * 1.3)
    if nom == 'coussin': return np.clip(.30 + 1.3 * y + .2 * np.sin(x * 3 + z * 2), 0, 1).astype(np.float32)
    if nom == 'fut': return np.clip(.55 + .45 * np.cos(np.arctan2(x, z) * 7 + .4) - .25 * np.clip(1 - y / 1.5, 0, 1), 0, 1).astype(np.float32)  # (les cannelures : plus claires sur leur dos)
    if nom == 'roche': return np.clip(np.clip((n[:, 1] - .45) / .30, 0, 1) * (.45 + .8 * b) + np.clip((.10 - y) / .2, 0, 1) * b, 0, 1).astype(np.float32)
    o = np.clip((n[:, 1] - .55) / .30, 0, 1) * (.25 + .9 * b); visage = (np.abs(x) < .40) & (y > 1.68) & (y < 2.42) & (z > .10); o = np.where(visage, o * .15, o)
    o = np.maximum(o, np.clip((.10 - y) / .35, 0, 1) * (.35 + .75 * b)); o = np.maximum(o, np.clip((.75 - y) / .5, 0, 1) * np.clip(b * 1.6 - .75, 0, 1)); return np.clip(o, 0, 1).astype(np.float32)
# (l'aperçu de Blender seulement ; les couleurs du jeu sont dans sanjubutsu.js) ; de loin : combien de triangles
COULEURS = dict(agyo='9a9d90', ungyo='9a9d90', fut='6a4a36', roche='8e9387', coussin='5f7f48'); LOIN = dict(agyo=800, ungyo=800, fut=70, roche=44, coussin=20); CALOTTES = (); MIETTES = {}; LISSER = dict(agyo=1, ungyo=1, fut=1, roche=3, coussin=3)
DECALE = dict(agyo=1.25, ungyo=-1.25, fut=5.5, roche=9.5, coussin=12.5)
VUES = (('face', (0, 1.4, 8.2), (0, 1.1, 0), 60), ('34', (5.2, 2.0, 6.4), (0, 1.1, 0), 60), ('dos', (-4.2, 2.6, -6.8), (0, 1.1, 0), 60), ('agyo', (.9, 2.2, 3.0), (1.25, 2.1, .1), 60), ('ungyo', (-.9, 2.2, 3.0), (-1.25, 2.1, .1), 60), ('reste', (9.0, 3.4, 10), (9.0, 1.4, 0), 38))
