# -*- coding: utf-8 -*-
"""La côte d'Udo-jingū (2026-12-26). roc, ilot, jumeaux : les gros rochers debout dans la mer, devant le sanctuaire (un pilier, une barque basse — 御船岩 —, deux colonnes sur un socle — 二柱岩 —),
chacun une seule masse usée, ses strates douces, son pied rongé par les vagues ; lavoir : un morceau de « la planche à laver des oni » (鬼の洗濯板), des bancs plats couchés en biais ;
sourcil : les masses de roche en encorbellement au-dessus de la bouche de la grotte ; phenix : le palmier de la côte de Nichinan (フェニックス, Phoenix canariensis), un gros tronc écailleux, une tête
ronde de longues palmes qui retombent. Chacune d'un seul tenant, son pied à y = 0 ; les rochers, lavoir : un rayon d'environ 1, le jeu les tourne et les étire ; sourcil : à l'échelle 10 ; phenix : haut
de 1. Pour les refaire : fabriquer.py udo."""
import numpy as np
from arbres import *
G = {}
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def pan(d, P, n, c, k):
    """Taille d par un pan : ce qui passe c dans la direction n s'en va, l'arête adoucie sur k."""
    n = V(*n); n = n / np.linalg.norm(n); return -fondre(-d, -(P @ n - c), k)
# ---- les rochers debout : une seule masse usée par la mer, des strates douces (ondes larges, à peine creusées), un pied rongé ; trois silhouettes
PENCHE = V(.22, 1, .08) / np.linalg.norm([.22, 1, .08])
def onde(P, a, b, c): return (np.sin(P[..., 0] * a + 1.3) * np.cos(P[..., 2] * b + .4) + np.sin(P[..., 1] * c + P[..., 0] * 1.7 + .9)) * .5
def lit(P): return (P @ PENCHE + .05 * onde(P, 2.1, 1.8, 1.1)) / .37
def use(d, P, k=1.):
    """L'usure : des strates à peine creusées, un pied rongé à hauteur de vague, de grandes bosses molles."""
    f = lit(P) % 1; strate = lisse(.60, .86, f) * (1 - lisse(.90, 1., f))
    return d + k * .012 * strate + .045 * np.exp(-((P[..., 1] - .12) / .11) ** 2) - .035 * onde(P, 2.6, 2.9, 1.9)
def assise(d, P): return np.maximum(d, -.45 - P[..., 1])
def roc(P):
    q = P.copy(); q[..., 0] = P[..., 0] + .10 * P[..., 1]
    d = ovale(q, (.02, .50, 0), (.78, 1.34, .66)); d = fondre(d, ovale(q, (.42, .06, .06), (.70, .66, .62)), .34)
    for n, c in (((.42, 1, .12), 1.52), ((-1, .10, .32), .60), ((.16, .16, 1), .54), ((.70, .42, -.62), .84), ((-.30, .20, -1), .56), ((1, .55, .25), 1.02)): d = pan(d, q, n, c, .17)
    return assise(use(d, P), P)
def ilot(P):
    """Une barque de pierre (御船岩) : longue et basse, la proue relevée."""
    d = ovale(P, (.05, .10, 0), (1.24, .66, .70)); d = fondre(d, ovale(P, (-.56, .40, .02), (.56, .66, .50)), .30)
    for n, c in (((.34, 1, .05), .60), ((-.55, 1, -.1), .98), ((.1, .28, 1), .48), ((.05, .20, -1), .50), ((-1, .35, .2), .98), ((1, .5, .3), 1.0)): d = pan(d, P, n, c, .18)
    return assise(use(d, P, .8), P)
def jumeaux(P):
    """Les deux colonnes (二柱岩) sur un même socle : l'une haute, l'autre plus trapue, leurs têtes taillées en biais."""
    d = ovale(P, (.0, .0, 0), (1.10, .46, .66)); a = ovale(P, (-.40, .56, .0), (.46, 1.20, .50)); b = ovale(P, (.50, .32, .06), (.44, .92, .48))
    for n, c in (((.55, 1, .1), 1.02), ((-1, .20, .2), .74), ((.1, .14, 1), .40)): a = pan(a, P, n, c, .13)
    for n, c in (((-.45, 1, -.1), .62), ((1, .24, .3), .86), ((.1, .12, -1), .36)): b = pan(b, P, n, c, .13)
    d = fondre(d, fondre(a, b, .10), .22); return assise(use(d, P, .9), P)
G['roc'] = dict(m=peau(roc, (-1.35, -.6, -1.05), (1.35, 2.0, 1.05), .027, True), n=820)
G['ilot'] = dict(m=peau(ilot, (-1.45, -.6, -1.0), (1.45, 1.4, 1.0), .027, True), n=760)
G['jumeaux'] = dict(m=peau(jumeaux, (-1.4, -.6, -1.0), (1.4, 1.9, 1.0), .027, True), n=1000)
# ---- la planche à laver : des bancs plats et larges, couchés l'un sur l'autre en biais (une longue pente douce, puis une marche), larges de PAS_C en moyenne, jamais deux pareils ; le motif revient tous les quatre bancs ; la marche vers +z
PAS_C = .50
def banc(P):
    x, z = P[..., 0], P[..., 2]; s = (z + .05 * np.sin(x * 1.5 + .5) + .02 * np.sin(x * 3.7)) / PAS_C + 20; s = s + .30 * np.sin(np.pi * s / 2 + .6) + .13 * np.sin(np.pi * s + 1.9); i = np.floor(s).astype(int); f = s - i; g = (np.sin(i * 12.9898 + 1.3) * 43758.5453) % 1; g2 = (np.sin(i * 78.233 + 2.1) * 43758.5453) % 1
    return i, f, g, g2
def lavoir(P):
    x, z = P[..., 0], P[..., 2]; i, f, g, g2 = banc(P)
    p = np.clip(f / .82, 0, 1) ** .55 * (1 - lisse(.85, .97, f))
    # (chaque banc cassé en deux ou trois dalles, une fente fine entre elles, l'une un peu plus basse que l'autre)
    pas = 2.0 + 1.4 * g; u = x + g2 * 3; b = np.floor(u / pas); w = (u / pas) % 1; h2 = (np.sin(b * 39.3 + i * 17.7) * 43758.5453) % 1; fente = 1 - .5 * np.exp(-((np.minimum(w, 1 - w) * pas) / .035) ** 2)
    long = 1.02 + .40 * g; bout = 1 - lisse(long - .55, long + .05, np.abs(x + .34 * (g2 - .5))); bord = 1 - lisse(1.0, 1.10, np.abs(z))
    h = -.05 + (.15 + .05 * h2) * p * fente * bout * bord
    r = np.sqrt((x / 1.45) ** 2 + (z / 1.14) ** 2); h = h - .20 * lisse(.93, 1.05, r)
    return np.maximum(np.maximum((P[..., 1] - h) * .60, r - 1.05), -.34 - P[..., 1])
G['lavoir'] = dict(m=peau(lavoir, (-1.65, -.45, -1.3), (1.65, .35, 1.3), .016, True), n=1100)
# ---- le sourcil de la grotte : de grandes masses rondes autour de la bouche, en encorbellement (x : vers la mer ; le contour : archeGrotte, udo.js, en dizaines de mètres ; y = 0 à son pied)
def arche(t):
    az = .94 * (1 + .04 * np.sin(t * 4.3 + .6)); ay = .855 * (1 + .05 * np.sin(t * 3.1 + 1.1)) * (1 - .05 * np.cos(t)); return -np.cos(t) * az, np.sin(t) ** .42 * ay
TA = np.linspace(.10, 3.04, 420); ZA, YA = arche(TA)
def bouche(P):
    """La place d'un point autour de la bouche : t, le long de son contour ; rho, sa distance au contour (négative dedans)."""
    best = np.full(P.shape[:-1], 1e9, np.float32); t = np.zeros(P.shape[:-1], np.float32)
    for k in range(len(TA)): e = (P[..., 2] - ZA[k]) ** 2 + (P[..., 1] - YA[k]) ** 2; i = e < best; best[i] = e[i]; t[i] = TA[k]
    # (dedans ou dehors : comparé au contour, vu du milieu de la bouche)
    a = np.arctan2(P[..., 1] - .30, P[..., 2]); A = np.arctan2(YA - .30, ZA); r = np.hypot(P[..., 2], P[..., 1] - .30); R = np.interp(-a, -A, np.hypot(ZA, YA - .30)); return t, np.sqrt(best) * np.sign(r - R)
JOINTS = ((.66, .5), (1.12, -.4), (1.72, .45), (2.24, -.5), (2.66, .3))
def avance(t, rho):
    """Combien la roche avance vers la mer : une lèvre épaisse et ronde, qui rejoint la paroi 5 à 6 m plus haut ; quatre plis doux la partagent en grandes masses."""
    haut = lisse(.34, 1.0, t) * (1 - lisse(2.20, 2.80, t)); a = .05 + .25 * haut * (1 + .22 * np.sin(t * 3.1 + .6))
    p = lisse(-.03, .13, rho) * (1 - lisse(.14, .62, rho + .05 * np.sin(t * 5 + 1))); x = a * p
    for t0, b in JOINTS: x = x - .062 * haut * np.exp(-((t - t0 - b * (rho - .1)) / .085) ** 2) * p
    return x + .020 * haut * np.sin(rho * 13 + 2 * np.sin(t * 2.3)) * p
def sourcil(P):
    # (en bas et tout autour, elle recule derrière la paroi : elle en sort en pente douce, sans marche)
    t, rho = bouche(P); x = avance(t, rho) - .16 * (1 - lisse(.46, .82, P[..., 1])) - .07 * lisse(.22, .58, rho); d = (P[..., 0] - x) * .62
    d = -fondre(-d, rho + .036 + .012 * np.sin(t * 7), .055); d = -fondre(-d, .60 - rho, .03); return np.maximum(np.maximum(d, -.14 - P[..., 0]), .30 - P[..., 1])
G['sourcil'] = dict(m=peau(sourcil, (-.20, .22, -1.62), (.42, 1.62, 1.62), .017, True), n=2000)
# ---- le palmier phénix : le tronc, le cœur renflé où naissent les palmes, et les palmes, en cloche
def palmes():
    r = np.random.RandomState(5); L = []
    for n, leve, l, a0 in ((5, 1.18, .36, .2), (8, .72, .46, .0), (8, .22, .46, .4), (6, -.28, .34, .1)):
        for k in range(n):
            a = a0 + k * 2 * np.pi / n + r.uniform(-.12, .12); e = leve + r.uniform(-.08, .08); l2 = l * r.uniform(.94, 1.08); c = V(0, .640, 0) + D(a, .02, 0)
            m = c + D(a, np.cos(e) * l2 * .55, np.sin(e) * l2 * .55 + .035); b = c + D(a + r.uniform(-.1, .1), np.cos(e) * l2 * .98 + .03, np.sin(e) * l2 * .50 - .13 - .06 * np.cos(e)); L.append((c, m, b, r.uniform(0, 1)))
    return L
PALMES = palmes(); NP = 14
def palme(P, c, m, b, ph):
    t = np.linspace(0, 1, NP + 1)[:, None]; C = (1 - t) ** 2 * c + 2 * t * (1 - t) * m + t * t * b; best = np.full(P.shape[:-1], 1e9, np.float32); sortie = np.full(P.shape[:-1], 1e9, np.float32)
    h = V(b[0] - c[0], 0, b[2] - c[2]); h = h / np.linalg.norm(h); S = V(-h[2], 0, h[0])
    for k in range(NP):
        d = C[k + 1] - C[k]; L2 = float(d @ d); T = d / np.sqrt(L2); N = np.cross(S, T); q = P - C[k]; f = np.clip((q @ d) / L2, 0, 1); q = q - f[..., None] * d; e = np.linalg.norm(q, axis=-1); i = e < best
        if not i.any(): continue
        tt = (k + f) / NP; s = q @ S; n = q @ N; u = q @ T; a = np.abs(s); sc = ((tt * 9 + ph - a * 9) % 1)
        w = (.007 + .054 * np.sin(np.pi * np.clip(tt * .93 + .05, 0, 1)) ** .75) * (1 - .46 * sc * lisse(.1, .3, tt)); ep = .0112 * (1 - .25 * tt)
        n = n + a * .34; k0 = np.sqrt((s / w) ** 2 + (n / ep) ** 2); k1 = np.sqrt((s / w ** 2) ** 2 + (n / ep ** 2) ** 2); v = np.where(np.abs(u) > 1e-4, np.sqrt(np.maximum(k0 * (k0 - 1) / np.maximum(k1, 1e-6), 0) ** 2 + u * u), k0 * (k0 - 1) / np.maximum(k1, 1e-6)); best[i] = e[i]; sortie[i] = v[i]
    return sortie
def tronc(P):
    a = np.arctan2(P[..., 0], P[..., 2]); y = P[..., 1]; d = fil(P, [(V(0, -.10, 0), .066), (V(0, .0, 0), .058), (V(.006, .12, 0), .050), (V(.010, .30, .004), .048), (V(.004, .50, 0), .051), (V(0, .585, 0), .057)], 4, .008)
    # (les cicatrices des palmes tombées : des écailles en quinconce, à peine en relief ; plus fortes sous la tête)
    ec = np.cos(a * 5 + y * 60) * np.cos(a * 5 - y * 60); d = d - (.0050 + .004 * lisse(.42, .58, y)) * ec
    return fondre(d, boule(P, V(0, .600, 0), .066, 1.0, .85) - .004 * ec, .02)
def phenix(P):
    d = tronc(P)
    for c, m, b, ph in PALMES:
        B = [np.min([c, m, b], 0), np.max([c, m, b], 0)]; d = ajouter(d, P, lambda q: palme(q, c, m, b, ph), (B[0] + B[1]) / 2, float((B[1] - B[0]).max()) / 2 + .075, .009)
    return d
G['phenix'] = dict(m=peau(phenix, (-.7213, -.1807, -.7191), (.72, 1.20, .72), .0056, True), n=2800)
def scene(P, base=None): return globals()[base](P) if base == 'sourcil' else np.minimum(globals()[base](P), P[..., 1] + (.12 if base != 'phenix' else .02))
def teinte(nom, v, n, k):
    """les rochers : la strate de chaque point, fondue ; lavoir : 0 dans les sillons et sur les marches, 1 sur les dalles ; sourcil : 0 contre la paroi, 1 là où la roche avance le plus ; phenix : sous .30 le tronc, au-dessus une palme (chacune la sienne)."""
    if nom in ('roc', 'ilot', 'jumeaux'): return (.5 - .5 * np.cos(2 * np.pi * lit(v))).astype(np.float32)
    if nom == 'lavoir': return (np.clip((v[:, 1] + .055) / .11, 0, 1) * np.clip((n[:, 1] - .35) / .45, .25, 1)).astype(np.float32)
    if nom == 'sourcil': return np.clip(v[:, 0] / .30, 0, 1).astype(np.float32)
    D2 = np.array([palme(v, *p) for p in PALMES]); i = D2.argmin(0); g = (np.sin(i * 12.9898 + 4.1) * 43758.5453) % 1; bois = tronc(v) < D2.min(0) + .002
    return np.where(bois, .28 * np.clip((k - .4) * 1.6, 0, 1), .34 + .66 * np.clip(.62 * g + .38 * np.clip((v[:, 1] - .45) / .5, 0, 1), 0, 1)).astype(np.float32)
COULEURS = dict(roc='a8957c', ilot='a8957c', jumeaux='a8957c', lavoir='9a9080', sourcil='b8a37e', phenix='6f9a48'); LOIN = dict(roc=150, ilot=140, jumeaux=190, lavoir=200, sourcil=700, phenix=620); LISSER = dict(roc=1, ilot=1, jumeaux=1, lavoir=1, sourcil=1, phenix=1)
CALOTTES = (); MIETTES = {}; ECHELLE = .5; DECALE = dict(roc=0, lavoir=3.4, phenix=6.2, ilot=9.4, jumeaux=12.8, sourcil=16.0)
VUES = [('roc', (2.3, 1.5, 4.2), (0, .75, 0), 42), ('ilot', (11.4, 1.3, 3.9), (9.4, .4, 0), 42), ('jumeaux', (11.6, 1.2, 4.0), (12.8, .55, 0), 42), ('lavoir', (4.6, 1.5, 2.9), (3.4, -.05, 0), 42), ('lavoir2', (1.4, .7, -1.9), (3.4, -.05, 0), 42), ('sourcil', (19.6, .55, .3), (16, .72, 0), 42), ('sourcil2', (18.4, .1, -1.9), (16, .8, 0), 42), ('phenix', (7.1, .45, 1.9), (6.2, .52, 0), 42), ('phenix2', (5.5, .08, 1.3), (6.2, .55, 0), 38)]
