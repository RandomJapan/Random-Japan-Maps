# -*- coding: utf-8 -*-
"""Les chameaux des dunes de Tottori (2026-12-26) : un chameau de Bactriane, deux bosses, comme ceux de la らくだや. Le corps, les bosses, le cou, la tête et les pattes ne font qu'une peau :
tottori.js (creerChameau) la plie autour des mêmes articulations qu'avant (les hanches à 1,12 ; les genoux ; la base du cou à (0 ; 1,40 ; 0,82) ; la tête à (0 ; 2,16 ; 1,66)). Repère : le sol à
y = 0, il regarde vers +z ; 2,3 m en haut des bosses. Les volumes d'un diorama, la silhouette d'un animé : un corps rond, de gros genoux, une grande tête aux longs cils, un sourire de travers ;
la laine en coussins (les bosses, la gorge, les manchettes), jamais de poils. Son tapis, son assise, son licou sont taillés sur sa peau. Pour le refaire : fabriquer.py tottori."""
import numpy as np
from sculpture import *
G = {}; SIEGE = 0; COTES = (-1, 1); ECHELLE = .8
def cote(P): q = P.copy(); q[..., 0] = np.abs(q[..., 0]); return q  # (les deux côtés pareils : on n'en dessine qu'un)
def tronc(q):
    d = ovale(q, (0, 1.345, .02), (.430, .430, .80)); d = fondre(d, ovale(q, (0, 1.300, .56), (.375, .450, .44)), .16); d = fondre(d, ovale(q, (0, 1.350, -.60), (.385, .400, .42)), .16)
    return fondre(d, fil(q, [((0, 1.56, -.92), .060), ((0, 1.38, -1.075), .042), ((0, 1.12, -1.13), .034), ((0, .98, -1.135), .055), ((0, .84, -1.120), .020)]), .05)  # (la queue et sa touffe)
def bosse(q, z, h, dx):
    p = q.copy(); p[..., 2] = (q[..., 2] - z) * .92
    d = ovale(p, (0, 1.58, 0), (.330, .42, .325)); d = fondre(d, ovale(p, (dx * .5, 1.78, .005), (.262, .40, .262)), .10)
    for (x, y, z2, r) in ((.10, 1.505, .06, .115), (-.09, 1.485, .07, .110), (.02, 1.49, -.12, .120), (0, 1.565, .01, .120)): d = fondre(d, ovale(p, (dx * .8 + x, y + h, z2), (r, r * .82, r)), .05)  # (le bonnet de laine, en coussins)
    return d
def pattes(q):
    av = fil(q, [((.215, 1.26, .600), .185), ((.262, 1.02, .620), .140), ((.270, .86, .625), .112), ((.270, .70, .622), .080), ((.270, .565, .628), .083), ((.270, .44, .620), .060), ((.270, .27, .618), .054), ((.270, .13, .625), .064)])
    av = fondre(av, ovale(q, (.272, .930, .628), (.140, .135, .150)), .04)  # (la manchette de laine)
    ar = fil(q, [((.200, 1.27, -.640), .225), ((.255, 1.02, -.600), .172), ((.270, .80, -.548), .108), ((.270, .64, -.545), .080), ((.270, .540, -.560), .080), ((.270, .42, -.565), .060), ((.270, .27, -.585), .053), ((.270, .13, -.605), .062)])
    d = np.minimum(av, ar)
    for z in (.660, -.570):
        p = ovale(q, (.270, .052, z), (.128, .072, .168)); p = np.maximum(p, -q[..., 1] + .004); d = fondre(d, creuser(p, boudin(q, (.270, .075, z + .17), (.270, .0, z + .10), .010, .014), .02), .05)
    return d
COU = [((0, 1.38, .74), .250), ((0, 1.275, 1.00), .205), ((0, 1.275, 1.24), .172), ((0, 1.44, 1.455), .148), ((0, 1.74, 1.570), .130), ((0, 2.02, 1.620), .124), ((0, 2.17, 1.660), .130)]
def cou(q):
    d = fil(q, COU)
    for (y, z, r) in ((1.17, 1.12, .130), (1.215, 1.36, .125), (1.42, 1.555, .110), (1.66, 1.655, .092)): d = fondre(d, ovale(q, (0, y, z), (.115, r, r)), .035)  # (la barbe, en coussins)
    return d
def oreille(q): return fil(q, [((.110, 2.315, 1.635), .038), ((.165, 2.350, 1.610), .048), ((.212, 2.385, 1.590), .038), ((.242, 2.410, 1.578), .010)])
def tete(q):
    d = ovale(q, (0, 2.215, 1.750), (.166, .158, .200)); d = fondre(d, fil(q, [((0, 2.190, 1.83), .134), ((0, 2.145, 1.99), .110), ((0, 2.120, 2.090), .102)]), .06)
    d = fondre(d, ovale(q, (.046, 2.128, 2.150), (.066, .064, .066)), .022); d = fondre(d, ovale(q, (0, 2.040, 2.110), (.074, .042, .076)), .014)  # (les deux moitiés de la lèvre, puis la lèvre du bas)
    d = fondre(d, ovale(q, (.098, 2.302, 1.812), (.062, .036, .070)), .035)  # (l'arcade)
    d = creuser(d, chaine(q, [((0, 2.072, 2.225), .010), ((.055, 2.072, 2.185), .012), ((.098, 2.086, 2.085), .011), ((.118, 2.122, 1.985), .006)], .008), .014)  # (la bouche, un sourire)
    d = creuser(d, boudin(q, (.026, 2.168, 2.222), (.062, 2.192, 2.190), .012, .009), .012)  # (la narine)
    d = fondre(d, ovale(q, (0, 2.375, 1.700), (.075, .060, .085)), .03); d = fondre(d, ovale(q, (.055, 2.355, 1.655), (.060, .050, .070)), .03)  # (la houppe)
    return fondre(d, oreille(q), .024)
def sansBosses(P):
    q = cote(P); return fondre(tronc(q), pattes(q), .085)
def corps(P):
    q = cote(P); d = fondre(tronc(q), np.minimum(bosse(P, .46, .60, .045), bosse(P, -.50, .56, -.055)), .10); d = fondre(d, cou(q), .11); d = fondre(d, tete(q), .05); return fondre(d, pattes(q), .085)
G['peau'] = dict(m=peau(corps, (-.56, -.03, -1.24), (.56, 2.50, 2.36), .0115, True), n=3300)
def finesse(x, y, z): t = max(0, min(1, (z + .5 * y - 2.60) / .22)); return .72 * (1 - t) + .05 * t if y > .62 else .50  # (la tête et les pieds gardent plus de points)
# ---- son harnais, taillé sur lui : le tapis entre les bosses, la sangle, l'assise et sa poignée, le licou
def tapis(P):
    q = cote(P); bord = np.maximum(np.abs(P[..., 2] + .02) - .245, 1.150 - P[..., 1]); return -fondre(-(sansBosses(P) - .034), -bord, .02)
G['tapis'] = dict(m=peau(tapis, (-.56, 1.09, -.32), (.56, 1.86, .30), .011, True), n=380)
def bandes(L, ts, e=.005):  # (des bandes de tissu, posées sur le tapis d'un flanc à l'autre : tous leurs points tombent ensemble)
    P = np.array([(.95 * np.sin(t), 1.345 + .95 * np.cos(t), z) for b in L for t in ts for z in b], np.float32); S = np.stack([-P[:, 0], 1.345 - P[:, 1], 0 * P[:, 0]], 1); S /= np.linalg.norm(S, axis=1, keepdims=True)
    for _ in range(40): P = P + S * (tapis(P) * .85)[:, None]
    P = P - S * e; n = len(ts); t = np.array([q for i in range(n - 1) for q in ([2 * i, 2 * i + 3, 2 * i + 2], [2 * i, 2 * i + 1, 2 * i + 3])])
    return P.astype(np.float32), np.vstack([t + 2 * n * k for k in range(len(L))])
G['rayures'] = dict(m=bandes([(-.235 + .066 * k, -.235 + .066 * k + .033) for k in range(7)], np.linspace(-1.86, 1.86, 17)), n=0)
G['bordure'] = dict(m=reunir([bandes([(-.262, .222)], np.linspace(s * 1.84, s * 2.02, 2), .009) for s in (1, -1)]), n=0)
def sangle(P): return np.maximum(sansBosses(P) - .022, np.abs(P[..., 2] + .02) - .032)
G['sangle'] = dict(m=peau(sangle, (-.56, .82, -.10), (.56, 1.86, .06), .0085, True), n=260)
def assise(P): return ovale(P, (0, 1.835, -.02), (.255, .070, .185))
G['assise'] = dict(m=peau(assise, (-.30, 1.72, -.25), (.30, 1.95, .22), .010, True), n=220)
def poignee(P): return fil(P, [((-.19, 1.80, .125), .017), ((-.195, 2.02, .150), .017), ((-.15, 2.10, .160), .017), ((0, 2.125, .163), .017), ((.15, 2.10, .160), .017), ((.195, 2.02, .150), .017), ((.19, 1.80, .125), .017)])
G['poignee'] = dict(m=peau(poignee, (-.25, 1.75, .08), (.25, 2.17, .21), .0065, True), n=200)
def licou(P):
    q = cote(P); t = tete(q); muserolle = np.maximum(t - .010, np.abs((P[..., 2] - 2.000) * .97 + (P[..., 1] - 2.14) * .22) - .017)
    montant = np.maximum(t - .010, np.maximum(np.abs((P[..., 1] - 2.120) * .97 - (P[..., 2] - 2.0) * .20) - .013, np.maximum(1.72 - P[..., 2], P[..., 2] - 2.0))); return np.minimum(muserolle, montant)
G['licou'] = dict(m=peau(licou, (-.26, 1.94, 1.64), (.26, 2.34, 2.08), .0060, True), n=420)
# ---- les yeux, leurs éclats, leurs cils ; les joues ; le dedans des oreilles
def oeil(s, l, h, ep, dx=0, dy=0, sort=0):
    p, n = tomber(corps, [(s * .40, 2.232, 1.935)], (-s * .84, 0, -.48)); a, b = repere(n[0]); return lentille(p[0] + a * dx + b * dy + n[0] * sort, n[0], l, h, ep, *((12, 6) if l > .02 else (7, 4)))
G['yeux'] = dict(m=reunir([oeil(s, .037, .051, .014) for s in COTES]), n=0)
G['eclats'] = dict(m=reunir([oeil(s, .0115, .0145, .0045, -.0105, .0210, .0108) for s in COTES]), n=0)
def cils(P):
    q = cote(P); L = None
    for (a, l) in ((-.020, .040), (.006, .048), (.032, .042)):
        d = boudin(q, (.166 - a * .35, 2.276, 1.842 + a), (.166 - a * .35 + l * .80, 2.276 + l * .50, 1.852 + a * 1.4), .0085, .0035); L = d if L is None else fondre(L, d, .006)
    return fondre(L, boudin(q, (.170, 2.270, 1.808), (.148, 2.272, 1.886), .011, .011), .008)
G['cils'] = dict(m=peau(cils, (-.26, 2.23, 1.77), (.26, 2.35, 1.95), .0045), n=280)
G['joues'] = dict(m=reunir([pastille(corps, (s * .40, 2.140, 1.900), (-s * .92, 0, -.30), .038, .026, m=9, e=.005) for s in COTES]), n=0)
def scene(P, base=None): return corps(P)
def teinte(nom, v, n, k): return np.zeros(len(v), np.float32)  # (ses couleurs : tottori.js, d'après la place de chaque point)
COULEURS = dict(peau='c4965e', tapis='f4efe2', sangle='c8402c', rayures='2a2a2e', bordure='c8402c', assise='c8402c', poignee='7a6a52', licou='c8402c', yeux='1e1a18', eclats='ffffff', cils='4a3222', joues='e0a07c')
LOIN = {}; MIETTES = {}; LISSER = {}; CALOTTES = ('joues', 'rayures', 'bordure'); TOURNEES = CALOTTES; FEU = ('yeux', 'eclats')
VUES = (('face', (2.4, 1.9, 5.6), (0, 1.25, .35), 58), ('profil', (6.2, 1.5, .5), (0, 1.2, .5), 58), ('dos', (-3.2, 2.6, -4.6), (0, 1.15, .1), 58), ('tete', (1.35, 2.35, 3.3), (0, 2.14, 1.86), 95), ('museau', (0, 2.2, 4.2), (0, 2.12, 1.9), 95), ('dessous', (3.4, .5, 3.6), (0, 1.0, .2), 52))
