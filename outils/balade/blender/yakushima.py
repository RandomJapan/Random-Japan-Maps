# -*- coding: utf-8 -*-
"""Les géants de Yakushima (2026-12-26). Les cèdres de plus de mille ans (屋久杉), chacun d'une seule peau : de grosses cannelures rondes qui sortent du tronc, montent en tournant un peu, et qui en bas
deviennent les racines. geant : celui qu'on retrouve partout (le Yayoi-sugi, les vieux cèdres des sentiers et du bassin), son pied de rayon 1, ses premières branches à 8 ; nidai : le Nidai-ōsugi, né sur
la souche d'un ancien ; kuguri : le Kuguri-sugi, l'arche de ses racines, où l'on passe, et son tronc ; jomon : le Jōmon Sugi, un corps énorme fait de troncs soudés et de loupes, sa tête cassée ;
gajumaru : le figuier-banian des bords de mer de l'île (ガジュマル), ses racines qui tombent des branches. cime_… : leur feuillage, d'une seule peau aussi. roche : un rocher sous son tapis de mousse,
qui coule en langues ; buche : un tronc tombé, mangé par la mousse. geant, roche et buche : le jeu les tourne et les étire ; les autres en mètres. Pour les refaire : fabriquer.py yakushima."""
import numpy as np
from arbres import *
G = {}
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def cordes(d, P, L, k, n=3):
    """Fond dans d des cordes [(point, rayon)…] : les cannelures, les racines, les branches."""
    for c in L:
        q = np.array([p for p, r in c]); g = max(r for p, r in c); a, b = q.min(0), q.max(0)
        d = ajouter(d, P, lambda u: fil(u, c, n, .03), (a + b) / 2, float((b - a).max()) / 2 + g * 1.2, min(k, .8 * g))
    return d
def cannelure(a, R, g, ys, tors, bas=-.55):
    """Une cannelure : du bout de sa racine, loin du pied, jusqu'en haut du tronc. ys : [(hauteur, distance à l'axe, part de sa grosseur)…]"""
    L = [(D(a + .34, R * 1.25, bas), g * .22), (D(a + .23, R * 1.02, -.08), g * .50), (D(a + .11, R * .78, .24), g * .80), (D(a + .04, 1.32, .72), g * 1.02)]
    return L + [(D(a + tors * y, d, y), g * q) for y, d, q in ys]
# ---- le géant : pied de rayon 1
def bois_geant():
    r = np.random.RandomState(7); u = r.uniform; L = []; n = 8
    for i in range(n):
        g = (.44, .32, .40, .30, .46, .34, .38, .31)[i]; R = u(1.95, 2.75)
        L.append(cannelure(i * 2 * np.pi / n + u(-.16, .16), R, g, [(1.55, 1.04, 1.06), (3.1, .78, 1.0), (5.0, .56, .86), (7.6, .44, .70), (10.0, .28, .50)], .060 + u(-.012, .012)))
    B = []
    for k, (y, l, m, g) in enumerate(((7.3, 3.2, 1.6, .30), (8.3, 2.9, 1.9, .28), (9.1, 3.0, 2.0, .25), (9.9, 2.1, 2.3, .21), (6.6, 2.3, .9, .20))):
        a = .7 + k * 2.4; B.append([(D(a, .08, y - .55), g * .9), (D(a, .55, y - .10), g), (D(a + .10, l * .50, y + m * .28), g * .78), (D(a + .26, l * .80, y + m * .66), g * .54), (D(a + .20, l, y + m), g * .24)])
    return [(V(0, -.6, 0), .84), (V(0, .5, 0), .88), (V(.02, 2, 0), .70), (V(.06, 5, .03), .53), (V(.02, 8, .05), .41), (V(-.05, 10.4, .02), .29), (V(-.04, 12.4, 0), .12)], L, B
TG, CG, BG = bois_geant()
def geant(P): d = cordes(fil(P, TG, 3, .05), P, CG, .11); return cordes(d, P, BG, .16)
def etage(c, R, m, a0, r):
    """Une masse de branches de cèdre, en nuage : un milieu rond, des rameaux qui débordent et retombent."""
    u = r.uniform; L = []
    for j in range(m):
        a = a0 + j * 2 * np.pi / m + u(-.15, .15); q = R * u(.86, 1.10); g = .16 * R + .95 * R / m
        L.append([(c + D(a, q * .25, .06 * R), g * .9), (c + D(a, q * .62, .02 * R), g), (c + D(a, q * .92, -.20 * R), g * .72), (c + D(a, q * 1.06, -.42 * R), g * .32)])
    return c, R, L
def nuages(P, E, k=.10):
    d = None
    for c, R, L in E:
        f = lambda q: (lambda e: cordes(e, q, L, .10 * R + .03, 2))(boule(q, c + V(0, .10 * R, 0), .66 * R, .95, 1.7))
        if d is None: d = f(P)
        else: d = ajouter(d, P, f, c, R * 1.5, k)
    return d
def etages_de(B, tete, r, R=(1.50, 1.85), m=7): return [etage(b[-1][0] + V(0, .15, 0), r.uniform(*R), m, r.uniform(0, 6), r) for b in B] + [etage(c, q, m, r.uniform(0, 6), r) for c, q in tete]
EG = etages_de(BG, [(V(-.05, 12.6, 0), 1.75), (V(.15, 14.2, .1), 1.15), (V(.1, 10.6, .1), 1.75)], np.random.RandomState(3))
def cime_geant(P): return nuages(P, EG)
# ---- le Nidai-ōsugi (en mètres) : la souche d'un ancien, cassée à 3 m ; le jeune cèdre assis dessus, ses racines qui l'enserrent
def bord(P): a = np.arctan2(P[..., 0], P[..., 2]); return 3.0 - .42 * np.maximum(0, np.sin(a * 3 + 2.1)) - .20 * np.maximum(0, np.sin(a * 7 + .3))
def bois_nidai():
    r = np.random.RandomState(12); u = r.uniform; L = []; n = 7
    for i in range(n):
        a = i * 2 * np.pi / n + u(-.2, .2); g = u(.25, .36); s = u(-.12, .12); R = u(2.1, 2.6)
        L.append([(D(a + .22, R * 1.12, -.6), g * .2), (D(a + .14, R * .92, -.12), g * .5), (D(a + .05, 1.62, .55), g * .9), (D(a + s, 1.38, 1.7), g), (D(a - s, 1.20, 2.75), g * 1.05), (D(a, .74, 3.7), g * 1.05), (D(a + .2, .46, 5.4), g * .85), (D(a + .5, .36, 9), g * .7), (D(a + .8, .24, 14), g * .5)])
    B = [[(p * V(.80, 1.18, .80) + V(0, 6.5, 0), g * .80) for p, g in b] for b in BG]
    return [(V(0, 2.4, 0), .5), (V(0, 3.4, 0), .72), (V(0, 5, 0), .50), (V(.05, 9, 0), .40), (V(0, 14, .04), .29), (V(-.03, 18.6, .02), .18), (V(-.03, 21, 0), .08)], L, B
TN, CN, BN = bois_nidai()
def nidai(P):
    a = np.arctan2(P[..., 0], P[..., 2]); y = P[..., 1]; R = 1.20 + .30 * (1 - lisse(-.2, 1.2, y)) ** 2 + .05 * np.sin(a * 9 + 1.1) + .03 * np.sin(a * 17 + y * 2)
    s = -fondre(-(np.hypot(P[..., 0], P[..., 2]) - R) * .9, -(y - bord(P)) * .8, .10); s = np.maximum(s, -.7 - y)
    d = fondre(s, fil(P, TN, 3, .05), .12); return cordes(cordes(d, P, CN, .10), P, BN, .14)
# ---- le Kuguri-sugi (en mètres) : x en travers du sentier, z le long ; ses deux jambes à 2,15 m du milieu, le passage : 1,36 m de chaque côté, 2,85 m de haut
def bois_kuguri():
    r = np.random.RandomState(21); u = r.uniform; L = []
    for sg in (-1, 1):
        for z, g, e, dz in ((-.52, .33, .9, -1.1), (-.02, .37, 1.6, -.25), (.47, .35, 1.2, .8), (.92, .27, .6, 1.6), (-.98, .27, .4, -1.8)):
            x0 = 2.12 + u(-.05, .20)
            L.append([(V(sg * (x0 + e * 1.25), -1.0, z + dz * 1.15), g * .22), (V(sg * (x0 + e * .85), -.12, z + dz * .8), g * .50), (V(sg * (x0 + e * .30), .50, z + dz * .30), g * .80), (V(sg * (x0 + .02), 1.55, z * 1.0 + .10 * sg), g),
                      (V(sg * 1.92, 2.75, z * .92), g * 1.08), (V(sg * 1.30, 3.62, z * .90 - .10 * sg), g * 1.18), (V(sg * .62, 4.55, z * .78 + .06 * sg), g * 1.12), (V(sg * .44, 6.6, z * .56 + .10 * sg), g * .95), (V(sg * .27, 9.8, z * .42), g * .76), (V(sg * .12, 13.5, z * .28), g * .52)])
    B = [[(p * V(.92, 1.0, .92) + V(0, 6.2, 0), g * .92) for p, g in b] for b in BG]
    return [(V(0, 4.0, 0), .60), (V(0, 4.8, 0), .78), (V(.04, 7, .02), .58), (V(0, 11, .05), .42), (V(-.04, 16, .02), .26), (V(-.03, 18.6, 0), .10)], L, B
TK, CK, BK = bois_kuguri()
def passage(P): return (((np.abs(P[..., 0]) / 1.42) ** 2.15 + (np.maximum(P[..., 1], 0) / 3.05) ** 2.15) ** (1 / 2.15) - 1) * 1.3
def kuguri(P):
    d = fondre(fil(P, TK, 3, .05), ovale(P, (0, 3.75, 0), (1.72, 1.30, .50)), .20)  # (la voûte : le passage y taille son arc, rond d'une jambe à l'autre)
    return creuser(cordes(cordes(d, P, CK, .085), P, BK, .14), passage(P), .10)
# ---- le Jōmon Sugi (en mètres) : plusieurs troncs soudés, tordus, des loupes ; à 13 m la tête cassée et de très grosses branches
def bois_jomon():
    r = np.random.RandomState(618); u = r.uniform; L = []; n = 10
    for i in range(n):
        a = i * 2 * np.pi / n + u(-.14, .14); g = (.95, .62, .84, .70, 1.0, .60, .88, .72, .92, .58)[i]; R = u(4.0, 5.3); w = u(-.16, .16); h = u(.92, 1.10)
        L.append([(D(a + .30, R * 1.12, -1.0), g * .16), (D(a + .22, R * .92, -.10), g * .32), (D(a + .11, R * .70, .40), g * .52), (D(a, 2.22, 1.7), g * .92), (D(a + w, 1.98, 3.8 * h), g * 1.02), (D(a - w * .6, 1.62, 6.2 * h), g * .92), (D(a + w * .8, 1.28, 8.8 * h), g * .80), (D(a + .1, .92, 11.2 * h), g * .60), (D(a + .2, .55, 13.4), g * .34)])
    LO = [(D(u(0, 6.283), 1, 0), u(1.0, 9.5), u(.42, .78)) for _ in range(17)]; B = []
    for k, (y, l, m, g) in enumerate(((9.6, 4.6, 2.6, .74), (11.0, 5.0, 3.4, .70), (12.0, 4.0, 4.4, .62), (10.4, 4.4, 2.2, .60), (12.8, 3.0, 5.2, .54), (11.6, 4.6, 3.0, .56), (8.4, 2.6, 1.2, .44))):
        a = .35 + k * 2.4; B.append([(D(a, .15, y - 1.0), g), (D(a, 1.05, y - .15), g), (D(a + .16, l * .50, y + m * .22), g * .80), (D(a + .34, l * .78, y + m * .62), g * .56), (D(a + .24, l, y + m), g * .24)])
    return [(V(0, -1.2, 0), 2.1), (V(0, 1.0, 0), 2.2), (V(.1, 4, .05), 1.85), (V(.15, 7.5, .10), 1.42), (V(0, 10.5, .05), 1.02), (V(-.12, 13, 0), .66), (V(-.10, 14.3, 0), .34)], L, B, LO
TJ, CJ, BJ, LO = bois_jomon()
def jomon(P):
    d = cordes(cordes(fil(P, TJ, 3, .08), P, CJ, .20), P, BJ, .30)
    for q, y, g in LO: R = 2.62 - .135 * y; c = q * R + V(0, y, 0); d = ajouter(d, P, lambda p: ovale(p, c, (g * .85, g * 1.15, g * .85)), c, g * 1.3, .24)
    a = np.arctan2(P[..., 0], P[..., 2]); y = P[..., 1]; return d - .035 * np.sin(a * 19 + 2.2 * np.sin(y * .75) + y * .5) * lisse(.2, 1.2, y) * (1 - lisse(9, 12, y))
EJ = etages_de(BJ, [(V(-.1, 17.0, 0), 3.1), (V(.6, 19.6, .3), 2.1), (V(.2, 14.6, .2), 2.7)], np.random.RandomState(8), (2.3, 2.95), 8)
def cime_jomon(P): return nuages(P, EJ, .16)
# ---- le banian (en mètres) : un faisceau de racines soudées, cinq maîtresses branches presque à plat, des racines qui en tombent
def bois_gajumaru():
    r = np.random.RandomState(31); u = r.uniform; L = []; n = 11; B = []; A = []
    for i in range(n):
        a = i * 2 * np.pi / n + u(-.2, .2); g = u(.15, .27); R = u(1.3, 2.3); w = u(-.5, .5)
        L.append([(D(a + .2, R * 1.15, -.5), g * .25), (D(a + .12, R * .85, -.05), g * .55), (D(a, R * .48, .32), g * .85), (D(a + w * .4, .50, 1.0), g), (D(a + w, .38, 1.9), g * 1.05), (D(a + w * 1.5, .30, 2.9), g)])
    for k, (l, m, g) in enumerate(((3.9, 2.0, .34), (3.3, 2.3, .30), (3.7, 1.8, .32), (2.9, 2.5, .28), (3.4, 2.1, .30))):
        a = .4 + k * 2 * np.pi / 5 + u(-.15, .15); b = [(D(a, .1, 2.1), g * .95), (D(a, .55, 2.75), g), (D(a + .10, l * .48, 2.9 + m * .42), g * .74), (D(a - .06, l * .78, 2.9 + m * .66), g * .50), (D(a + .06, l, 2.9 + m), g * .30), (D(a + .10, l * 1.10, 3.15 + m), g * .16)]; B.append(b)
        for f, bas in ((.33, -.4), (.58, 2.25), (.74, 2.7)) if k % 2 == 0 else ((.30, -.4), (.50, 2.5), (.70, 2.3)):
            p = D(a + .06, l * f, 2.75 + m * f * .72); A.append([(p + V(0, .1, 0), .10), (p + V(u(-.08, .08), -.5, u(-.08, .08)), .060), (V(p[0] + u(-.14, .14), max(bas + .5, .9), p[2] + u(-.14, .14)), .050), (V(p[0] + u(-.16, .16), bas, p[2] + u(-.16, .16)), .085 if bas < 0 else .020)])
    return [(V(0, -.4, 0), .5), (V(0, 1.0, 0), .46), (V(.05, 2.4, 0), .42), (V(0, 3.6, .05), .30), (V(.1, 5.0, .1), .14)], L, B, A
TB, CB, BB, AB = bois_gajumaru()
def gajumaru(P): return cordes(cordes(cordes(fil(P, TB, 3, .05), P, CB, .07), P, BB, .12), P, AB, .05)
_r = np.random.RandomState(5)
LB = [(b[-2][0] + V(0, .20, 0), _r.uniform(1.50, 1.80), 1.45, 1.75) for b in BB] + [(V(.1, 6.1, .1), 2.15, 1.35, 1.7)]
FB = touffes(np.random.RandomState(6), LB, n=11, taille=(.36, .48), ref=1.7, bord=.80, dessous=1.45)
def cime_gajumaru(P):
    d = None
    for c, R, h, b in LB: e = boule(P, c, R * .95, h, b); d = e if d is None else fondre(d, e, .20)
    for c, R, h, b in FB: d = ajouter(d, P, lambda q: boule(q, c, R, h, b), c, 1.3 * R, .10)
    return d
# ---- le rocher moussu : un bloc de granite usé ; son tapis, épais sur le dessus, qui descend en langues rondes
PIERRES = [((0, .16, 0), (.80, .56, .66)), ((.42, .02, .20), (.50, .44, .48)), ((-.44, .04, -.14), (.46, .48, .50))]
def pierre(P):
    d = None
    for c, r in PIERRES: e = ovale(P, c, r); d = e if d is None else fondre(d, e, .10)
    return d
def tapis(P):
    a = np.arctan2(P[..., 0], P[..., 2]); ourlet = .16 + .17 * np.sin(a * 5 + .7) + .09 * np.sin(a * 9 + 2.0)  # (jusqu'où il descend, tout autour)
    return -fondre(-(pierre(P) - .085 - .030 * np.sin(P[..., 0] * 9 + 1) * np.cos(P[..., 2] * 8)), -(ourlet - P[..., 1]) * .75, .07)
def roche(P): return np.maximum(np.minimum(pierre(P), tapis(P)), -.42 - P[..., 1])
# ---- le tronc tombé, long de 2 (de -1 à 1, le long de z) ; son bois cannelé au bout, la mousse en selle dessus
def bois_mort(P):
    a = np.arctan2(P[..., 0], P[..., 1]); r = np.hypot(P[..., 0], P[..., 1]); d = (r - .150 - .012 * np.sin(a * 6 + P[..., 2] * 2) + .012 * P[..., 2]) * .9; d = -fondre(-d, -(np.abs(P[..., 2]) - 1.0 + .05 * np.sin(a * 3 + 1)), .02)
    return np.maximum(d, .05 - np.maximum(0, .95 - np.abs(P[..., 2])) * 0 - np.hypot(r, np.maximum(0, .94 - np.abs(P[..., 2]))))
def selle(P):
    ourlet = .020 + .050 * np.sin(P[..., 2] * 9 + np.sign(P[..., 0]) * 1.3) + .025 * np.sin(P[..., 2] * 17 + 2); r = np.hypot(P[..., 0], P[..., 1]); d = r - .178 - .012 * np.sin(P[..., 2] * 13); d = -fondre(-d, -(np.abs(P[..., 2]) - .93), .04)
    return -fondre(-d, -(ourlet - P[..., 1]) * .8, .03)
def buche(P): return np.minimum(bois_mort(P), selle(P))
# ---- la futaie (en mètres) : un cèdre de deux cents ans, au fût nu et droit, le pied en racines ; ses premières masses à 11 m, sa cime large et plate, qui touche celle du voisin
def bois_futaie():
    r = np.random.RandomState(44); u = r.uniform; L = []; n = 6
    for i in range(n):
        a = i * 2 * np.pi / n + u(-.2, .2); g = (.20, .15, .18, .14, .21, .16)[i]; R = u(1.15, 1.75)
        L.append([(D(a + .36, R * 1.15, -.60), g * .22), (D(a + .22, R * .86, -.07), g * .52), (D(a + .10, R * .52, .26), g * .92), (D(a + .03, .54, .85), g * 1.08), (D(a, .41, 2.1), g), (D(a + .14, .31, 4.6), g * .84), (D(a + .30, .20, 8.2), g * .60)])
    B = []
    for k, (y, l, m, g) in enumerate(((10.2, 3.3, 1.5, .15), (11.2, 3.2, 1.7, .15), (12.0, 3.5, 1.4, .14), (12.8, 2.9, 1.9, .13), (13.7, 2.8, 1.6, .12), (14.6, 2.0, 1.8, .11))):
        a = .4 + k * 2.4; B.append([(D(a, .04, y - .45), g), (D(a, .40, y - .10), g), (D(a + .10, l * .50, y + m * .34), g * .76), (D(a + .22, l * .82, y + m * .74), g * .50), (D(a + .18, l, y + m), g * .24)])
    for a, y, l, g in ((1.1, 4.9, .75, .060), (3.6, 6.4, 1.05, .062), (5.4, 7.7, .80, .055), (2.3, 8.9, 1.0, .055)): B.append([(D(a, .10, y - .06), g), (D(a, .45, y + .02), g * .9), (D(a + .12, l, y - .10), g * .45)])  # (des branches mortes)
    return [(V(0, -.6, 0), .56), (V(0, .5, 0), .50), (V(.03, 2.2, 0), .40), (V(.08, 5, .03), .345), (V(.02, 8.5, .06), .30), (V(-.06, 11.5, .02), .25), (V(-.02, 14.5, 0), .17), (V(0, 16.8, 0), .07)], L, B
TF, CF, BF = bois_futaie()
def futaie(P): return cordes(cordes(fil(P, TF, 3, .04), P, CF, .07), P, BF, .07)
def coussin(c, R, m, a0, r):
    """Une masse de branches vue d'en dessous : large, plate, le bord en rondeurs qui retombent un peu."""
    u = r.uniform; L = []
    for j in range(m): a = a0 + j * 2 * np.pi / m + u(-.18, .18); q = R * u(.84, 1.08); g = .20 * R + .85 * R / m; L.append([(c + D(a, q * .25, .04 * R), g * .9), (c + D(a, q * .64, .0), g), (c + D(a, q * .98, -.20 * R), g * .66)])
    return c, R, L
_r9 = np.random.RandomState(9)
EF = [coussin(b[-1][0] + V(0, .15, 0), _r9.uniform(2.25, 2.7), 6, _r9.uniform(0, 6), _r9) for b in BF[:6]] + [coussin(V(-.1, 17.0, .1), 2.0, 6, .4, _r9), coussin(V(.3, 14.5, -.2), 2.5, 6, 1.1, _r9)]
def cime_futaie(P): return nuages(P, EF, .16)
# ---- l'amas : des blocs de granite tombés les uns contre les autres, sous un seul tapis de mousse qui coule de l'un à l'autre
BLOCS = [((0, .30, 0), (.92, .74, .80)), ((1.05, .10, .28), (.70, .52, .62)), ((-.98, .14, .22), (.76, .60, .66)), ((.42, .02, .95), (.60, .40, .50)), ((-.46, .06, -.86), (.70, .48, .54)), ((1.55, -.04, -.42), (.52, .36, .46)), ((-1.62, -.02, -.40), (.50, .34, .44))]
def blocs(P):
    d = None
    for c, q in BLOCS: e = ovale(P, c, q); d = e if d is None else fondre(d, e, .05)
    return d
def nappe(P):
    a = np.arctan2(P[..., 0], P[..., 2]); d = None
    for c, q in BLOCS: e = ovale(P, c, q) - .07; d = e if d is None else fondre(d, e, .30)
    ourlet = .13 + .15 * np.sin(a * 7 + .4) + .10 * np.sin(a * 13 + 1.7) - .10 * np.hypot(P[..., 0], P[..., 2]); return -fondre(-(d - .025 * np.sin(P[..., 0] * 6 + 1) * np.cos(P[..., 2] * 6.5)), -(ourlet - P[..., 1]) * .75, .08)
def amas(P): return np.maximum(np.minimum(blocs(P), nappe(P)), -.40 - P[..., 1])
# ---- les racines qui courent sur la mousse : elles sortent d'une butte, se croisent, plongent ; la mousse les couvre presque toutes
def lianes():
    r = np.random.RandomState(77); u = r.uniform; L = []; n = 9
    for i in range(n):
        a = i * 2 * np.pi / n + u(-.2, .2); g = u(.10, .17); R = u(1.7, 2.7); w = u(-.55, .55); h = u(.10, .22)
        L.append([(D(a, .15, .34), g * 1.1), (D(a + w * .3, R * .28, .30), g), (D(a + w, R * .52, h), g * .88), (D(a + w * .5, R * .76, h * .75), g * .66), (D(a - w * .2, R * .94, .0), g * .44), (D(a - w * .3, R * 1.04, -.22), g * .22)])
    return L
RL = lianes()
def racines_koke(P): d = ovale(P, (0, -.05, 0), (1.15, .36, 1.05)); d = cordes(d, P, RL, .10); return np.maximum(d - .012 * np.sin(P[..., 0] * 7) * np.cos(P[..., 2] * 7), -.24 - P[..., 1])
def boite(L, m): q = np.array([p for c in L for p, r in c]); g = max(r for c in L for p, r in c); return tuple(q.min(0) - g * m - .25), tuple(q.max(0) + g * m + .25)
def boite_cime(E, m=1.75): c = np.array([e[0] for e in E]); R = max(e[1] for e in E); return tuple(c.min(0) - R * m), tuple(c.max(0) + R * m)
G['geant'] = dict(m=peau(geant, *boite([TG] + CG + BG, 1.3), .085, True), n=1700)
G['cime_geant'] = dict(m=peau(cime_geant, *boite_cime(EG), .11, True), n=1500)
G['nidai'] = dict(m=peau(nidai, *boite([TN] + CN + BN, 1.3), .10, True), n=1900)
G['kuguri'] = dict(m=peau(kuguri, *boite([TK] + CK + BK, 1.3), .095, True), n=2300)
G['jomon'] = dict(m=peau(jomon, *boite([TJ] + CJ + BJ, 1.4), .13, True), n=3000)
G['cime_jomon'] = dict(m=peau(cime_jomon, *boite_cime(EJ), .19, True), n=2000)
G['gajumaru'] = dict(m=peau(gajumaru, *boite([TB] + CB + BB + AB, 1.5), .045, True), n=2400)
G['cime_gajumaru'] = dict(m=peau(cime_gajumaru, tuple(min(c[k] - 1.25 * R for c, R, *_ in LB + FB) for k in range(3)), tuple(max(c[k] + 1.25 * R for c, R, *_ in LB + FB) for k in range(3)), .085, True), n=1500)
G['futaie'] = dict(m=peau(futaie, *boite([TF] + CF + BF, 1.4), .055, True), n=460)
G['cime_futaie'] = dict(m=peau(cime_futaie, *boite_cime(EF), .13, True), n=1040)
G['amas'] = dict(m=peau(amas, (-2.3, -.50, -1.6), (2.3, 1.35, 1.7), .045, True), n=680)
G['racines_koke'] = dict(m=peau(racines_koke, (-3.2, -.32, -3.2), (3.2, .75, 3.2), .036, True), n=720)
G['roche'] = dict(m=peau(roche, (-1.25, -.60, -1.15), (1.30, 1.05, 1.15), .032, True), n=460)
G['buche'] = dict(m=peau(buche, (-.32, -.32, -1.2), (.32, .32, 1.2), .016, True), n=420)
BOIS = dict(geant=(TG, .55), nidai=(TN, .45), kuguri=(TK, .60), jomon=(TJ, 1.7), gajumaru=(TB, .3), futaie=(TF, .25))
def scene(P, base=None): return np.minimum(globals()[base](P), P[..., 1] + .02) if not base.startswith('cime') and base != 'buche' else globals()[base](P)
def teinte(nom, v, n, k):
    """Le bois : 0 au fond des cannelures, 1 sur leur dos ; une cime : le bout des rameaux, le dessus ; roche, buche : 0 la pierre ou le bois, 1 la mousse."""
    if nom == 'roche': return (tapis(v) < pierre(v) + .004).astype(np.float32)
    if nom == 'amas': return (nappe(v) < blocs(v) + .004).astype(np.float32)
    if nom == 'racines_koke': return np.clip((n[:, 1] + .05) / .45, 0, 1).astype(np.float32)
    if nom == 'buche': return (selle(v) < bois_mort(v) + .002).astype(np.float32)
    if nom.startswith('cime'):
        if nom == 'cime_gajumaru': L = [boule(v, c, r, h, b) for c, r, h, b in LB]; return np.clip(.25 + .75 * n[:, 1] + .12 * (np.argmin(L, 0) % 3), 0, 1).astype(np.float32)
        E = dict(cime_geant=EG, cime_jomon=EJ, cime_futaie=EF)[nom]; q = np.stack([np.sqrt(((v - e[0]) ** 2 * V(1, .35, 1)).sum(-1)) / e[1] for e in E]).min(0); return np.clip((q - .45) / .60, 0, 1).astype(np.float32)
    return np.clip((k - .30) / .62, 0, 1).astype(np.float32)
COULEURS = dict(geant='8a5f45', cime_geant='4f7a42', nidai='8a5f45', kuguri='8a5f45', jomon='94806c', cime_jomon='4f7a42', gajumaru='8f8270', cime_gajumaru='4f8a3a', roche='6f9a40', buche='6f9a40', futaie='8a5f45', cime_futaie='4f7a42', amas='6f9a40', racines_koke='6f9a40')
LOIN = dict(futaie=110, cime_futaie=360, amas=150, racines_koke=170, geant=330, cime_geant=760, nidai=420, kuguri=560, jomon=900, cime_jomon=520, gajumaru=620, cime_gajumaru=560, roche=90, buche=90); LISSER = {k: 1 for k in COULEURS}
CALOTTES = (); MIETTES = {}; ECHELLE = 1.2
DECALE = dict(geant=0, cime_geant=0, nidai=9, kuguri=18, jomon=31, cime_jomon=31, gajumaru=46, cime_gajumaru=46, roche=56, buche=59, futaie=68, cime_futaie=68, amas=78, racines_koke=84)
VUES = [('geant', (6, 5.2, 21), (0, 7, 0), 46), ('nidai', (6, 3.2, 12), (9, 3.6, 0), 46), ('kuguri', (15, 2.0, 11), (18, 4.0, 0), 50), ('jomon', (27, 3.0, 22), (31, 9, 0), 50), ('gajumaru', (41, 2.6, 12), (46, 3.6, 0), 46), ('roche', (57.4, 2.4, 5.0), (57.4, .1, 0), 50), ('futaie', (72, 2.4, 25), (68, 10, 0), 50), ('amas', (81.5, 5.5, 13.0), (81, .1, 0), 50)]
