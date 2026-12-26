# -*- coding: utf-8 -*-
"""Le cap de Motonosumi (2026-12-26) : la roche usée par la mer du Japon, et ce qui pousse au vent. strate : une grosse masse ronde, le dos plat et doux, des lits larges qui font à peine un bourrelet
(les durs) ou un creux (les tendres), le pied rongé par les vagues ; pilier : la même roche, debout, une épaule ronde d'un côté (les mâchoires du souffle du dragon) ; fourre : un buisson des falaises
(tobira, 海桐), couché et arrondi par le vent, ses coussins dans une seule peau. Aucune cassure ni arête vive (le coordinateur, le même jour : « ils font encore polygones »). Chacune d'un seul tenant, son
pied à y = 0, un rayon d'environ 1 ; le jeu les tourne et les étire. Pour les refaire : fabriquer.py motonosumi."""
import numpy as np
from arbres import *
G = {}
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def dos(d, P, n, c, k):
    """Aplatit d par le dessus ou le côté : ce qui passe c dans la direction n s'use, sur une longue rondeur k (jamais une arête)."""
    n = V(*n); n = n / np.linalg.norm(n); return -fondre(-d, -(P @ n - c), k)
# ---- les lits de la roche : des couches larges, un peu penchées et ondulées ; des bourrelets et des creux ronds, d'épaisseurs inégales
PENCHE = V(.22, 1, -.12) / np.linalg.norm([.22, 1, -.12])
def lit(P, ep):
    """La hauteur dans les lits, en lits (à virgule)."""
    return (P @ PENCHE + .045 * np.sin(P[..., 0] * 2.1 + 1.1) * np.cos(P[..., 2] * 1.7)) / ep
def lits(P, ep, creux):
    s = lit(P, ep) + .16 * np.sin(lit(P, ep) * 2.4); return creux * (.5 + .5 * np.cos(2 * np.pi * s)) ** 1.5
def ronge(P, y, h, creux):
    """L'encoche des vagues, au pied."""
    return creux * np.exp(-((P[..., 1] - y) / h) ** 2)
def strate(P):
    d = ovale(P, (.04, .10, 0), (1.02, .60, .84)); d = fondre(d, ovale(P, (-.40, .26, -.10), (.60, .46, .58)), .30); d = fondre(d, ovale(P, (.56, .02, .30), (.52, .44, .50)), .26)
    d = dos(d, P, (.14, 1, -.07), .64, .22); d = dos(d, P, (-.3, .1, 1), .78, .20)
    return np.maximum(d + lits(P, .27, .062) * lisse(.60, .44, P[..., 1]) + ronge(P, -.02, .11, .07), -.40 - P[..., 1])
def pilier(P):
    q = P.copy(); q[..., 0] = P[..., 0] - .10 * P[..., 1] + .05 * np.sin(P[..., 1] * 2.2)
    d = ovale(q, (-.06, .58, 0), (.64, 1.02, .58)); d = fondre(d, ovale(q, (.44, .16, .14), (.54, .66, .52)), .30); d = fondre(d, ovale(q, (-.42, .0, .26), (.48, .46, .46)), .26)
    d = dos(d, q, (.20, 1, .10), 1.44, .26)
    return np.maximum(d + lits(P, .34, .064) * lisse(1.42, 1.20, P[..., 1]) + ronge(P, .02, .13, .08), -.45 - P[..., 1])
G['strate'] = dict(m=peau(strate, (-1.4, -.55, -1.2), (1.5, 1.1, 1.2), .024, True), n=620)
G['pilier'] = dict(m=peau(pilier, (-1.3, -.6, -1.1), (1.5, 2.0, 1.1), .027, True), n=700)
# ---- le buisson des falaises : une douzaine de coussins serrés, plus hauts d'un côté (l'abri), qui finissent en pente douce face au vent
def coussins():
    r = np.random.RandomState(8); C = []
    for R, x, z, m in ((.46, .18, -.06, .16), (.40, -.34, .10, .07), (.36, .52, .28, .05), (.34, .02, .46, .02), (.32, -.20, -.44, .04), (.30, .58, -.32, .04), (.28, -.66, -.18, -.02), (.26, -.56, .46, -.03), (.24, .30, .70, -.05), (.22, .84, .02, -.04)):
        C.append((V(x, R * .36 + m, z), R, 1.12, 1.0))
    return C, touffes(r, C, 9, (.34, .50), ref=.34, bord=.72, dessous=1.2, bas=1.)
CO, TO = coussins()
def fourre(P):
    d = ovale(P, (.04, -.16, .02), (1.0, .26, .84))
    for c, R, h, b in CO: d = ajouter(d, P, lambda q: boule(q, c, R, h, b), c, 1.35 * R, .040)
    for c, R, h, b in TO: d = ajouter(d, P, lambda q: boule(q, c, R, h, b), c, 1.3 * R, .022)
    return np.maximum(d, -.26 - P[..., 1])
G['fourre'] = dict(m=peau(fourre, (-1.25, -.4, -1.1), (1.35, 1.0, 1.25), .021, True), n=760)
def scene(P, base=None): return np.minimum(globals()[base](P), P[..., 1] + (.10 if base != 'fourre' else .06))
def teinte(nom, v, n, k):
    """La roche : le lit de chaque point (0 à 1, des bandes) ; le buisson : un vert par coussin, plus clair en haut."""
    if nom == 'fourre':
        D = np.array([boule(v, c, R, h, b) for c, R, h, b in CO]); i = D.argmin(0); c = np.array([q[0] for q in CO]); R = np.array([q[1] for q in CO]); g = (np.sin(i * 12.9898 + 4.1) * 43758.5453) % 1
        return (.45 * g + .55 * np.clip((v[:, 1] - c[i, 1]) / R[i] * .6 + .45, 0, 1)).astype(np.float32)
    s = lit(v, .27 if nom == 'strate' else .34); s = s + .16 * np.sin(s * 2.4); return (.62 - .38 * np.cos(2 * np.pi * s) * .9 + .16 * np.sin(np.floor(s + .5) * 2.7)).clip(0, 1).astype(np.float32)
COULEURS = dict(strate='b59a86', pilier='a88f82', fourre='5f9a45'); LOIN = dict(strate=230, pilier=250, fourre=150); LISSER = dict(strate=4, pilier=4, fourre=2)
CALOTTES = (); MIETTES = {}; ECHELLE = .5; DECALE = dict(strate=0, pilier=3.0, fourre=6.0)
VUES = [('strate', (1.7, 1.7, 3.4), (0, .25, 0), 42), ('dos', (-1.9, 1.3, -3.2), (0, .25, 0), 42), ('pilier', (4.9, 1.6, 3.9), (3.0, .65, 0), 42), ('pilier2', (1.0, 1.4, -3.6), (3.0, .65, 0), 42), ('fourre', (7.6, 1.5, 3.2), (6.0, .2, 0), 42), ('fourre2', (4.6, .8, 3.0), (6.0, .2, 0), 42)]
