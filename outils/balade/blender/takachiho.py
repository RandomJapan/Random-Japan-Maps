# -*- coding: utf-8 -*-
"""Les parois de basalte de la gorge de Takachiho (le style doux, V4) : trois pans, chacun d'une seule peau, d'environ 7 m de long. Des orgues de basalte : des colonnes serrées de largeurs inégales, cassées à des
hauteurs inégales (des gradins où pousse la mousse), en avancée au-dessus de l'eau par endroits. Le jeu les répète, retournées ou non, pliées le long du pied de la gorge (takachiho.js, parois).
1 unité = 10 m. x : le long de la paroi ; y : de 0 (sous le lit de la rivière) à 2 (le bord, là-haut) ; z : vers l'eau (0 : le pied de la paroi, dans la roche en dessous de 0).
Pour les refaire : fabriquer.py takachiho."""
import numpy as np
from sculpture import *
L = .72; PROF = -.27  # (la longueur d'un pan, et jusqu'où il entre dans la roche)
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def dur(a, b, k):  # (le plus grand des deux, l'arête arrondie)
    return -fondre(-a, -b, k)
class Pan:
    """avance(x, y) : de combien la paroi avance vers l'eau ; dessus(r, i, x) : la hauteur d'une colonne du rang r (0 : au bord de l'eau) ; courbe(x, y) : les colonnes s'inclinent ; jeu : le décalage des tambours."""
    def __init__(s, graine, avance, dessus, courbe=None, jeu=.012, manque=()):
        r = np.random.RandomState(graine); u = r.uniform; s.avance, s.courbe = avance, courbe; S = []
        for rang, (z, pas) in enumerate(((-.060, .142), (-.150, .150), (-.235, .165))):
            x = -.02 + u(-.03, .03); i = 0
            while x < L + .04:
                l = pas * u(.62, 1.40); S.append(dict(x=x + l / 2, z=z + u(-.010, .010), l=l, rang=rang, i=i)); x += l; i += 1
        s.S = S
        for c in S:
            c['h'] = dessus(c['rang'], c['i'], c['x'], u); c['pente'] = (u(-.22, .22), u(.02, .30) if c['rang'] < 2 else u(-.05, .10)); c['a'] = u(-.34, .34)
            y, J = 0., []  # (les tambours : les colonnes se cassent en travers, et chaque bout est un peu décalé)
            while y < 2: y += u(.26, .62); J.append((y, u(-1, 1) * jeu, u(-.05, .05)))
            c['J'] = J
    def __call__(s, P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        if s.courbe is not None: x = x + s.courbe(x, y)
        d = np.full(x.shape, 9., np.float32); noyau = d.copy(); A = s.avance(x, y)
        for c in s.S:
            k = np.full(x.shape, -9., np.float32)
            for q in s.S:  # (les cellules de Voronoï : à mi-chemin des voisines)
                if q is c: continue
                ex, ez = q['x'] - c['x'], q['z'] - c['z']; e = float(np.hypot(ex, ez))
                if e > .42: continue
                k = np.maximum(k, ((x - (c['x'] + q['x']) / 2) * ex + (z - (c['z'] + q['z']) / 2) * ez) / e)
            off = np.zeros(x.shape, np.float32); tour = off.copy(); bas = 0.
            for (h, o, t) in c['J']: m = (y >= bas) & (y < h); off[m] = o; tour[m] = t; bas = h
            av = A + off; f = np.full(x.shape, -9., np.float32); R = c['l'] * .5
            for b in (-1.02, 0, 1.02):  # (devant, trois faces : la moitié d'un prisme)
                an = c['a'] + tour + b; f = dur(f, (x - c['x']) * np.sin(an) + (z - c['z']) * np.cos(an) - (R * (.70 if b == 0 else .90) + (av if b == 0 else av * np.cos(b) + .004)), .012)
            cote = np.maximum(k + .0018, f) if c['rang'] == 0 else np.maximum(k + .0018, f - .0)
            haut = y - (c['h'] + c['pente'][0] * (x - c['x']) + c['pente'][1] * (c['z'] - z)); d = np.minimum(d, dur(cote, haut * .92, .020))
            noyau = np.minimum(noyau, np.maximum(np.maximum(k - .030, f + .020), haut + .022))  # (derrière les joints, la roche pleine : jamais de fente)
        d = fondre(d, noyau, .010)
        bord = np.maximum(np.maximum(-x, x - L), np.maximum(PROF - z, .02 - y)); return dur(d, bord, .010)
# --- le contrefort : une grande avancée au milieu, au-dessus de l'eau, les colonnes du devant cassées à mi-hauteur de part et d'autre
def av_a(x, y):
    t = lisse(.0, .16, x) * (1 - lisse(L - .18, L, x)); return .115 * t * lisse(1.10, 1.46, y) * (1 - .55 * lisse(1.62, 1.95, y)) - .012 * lisse(.30, .36, y) * (1 - lisse(.44, .54, y))
def de_a(r, i, x, u):
    if r == 2: return 1.985 + u(-.02, .035)
    if r == 1: return 1.885 + u(-.05, .05)
    m = abs(x - L / 2) / (L / 2); return (1.76 if m < .50 else 1.56 if m < .8 else 1.40) + u(-.07, .08)
# --- la niche : des gradins cassés, les colonnes couchées en éventail
def av_b(x, y):
    t = np.exp(-((x - .40) / .17) ** 2); return -.050 * t * lisse(.62, .80, y) * (1 - lisse(1.22, 1.44, y)) + .045 * lisse(.05, .2, x) * (1 - lisse(L - .2, L - .05, x)) * lisse(1.22, 1.52, y) - .012 * lisse(.30, .36, y) * (1 - lisse(.44, .54, y))
def de_b(r, i, x, u):
    if r == 2: return 1.98 + u(-.025, .035)
    if r == 1: return (1.86 if x < .45 else 1.70) + u(-.06, .06)
    return (1.62, 1.30, 1.04, 1.40, 1.72, 1.36, 1.58)[min(i, 6)] + u(-.05, .05)
co_b = lambda x, y: .070 * lisse(.05, .22, x) * (1 - lisse(L - .22, L - .05, x)) * lisse(.55, 1.75, y)
# --- le pan droit : sans avancée, ses dessus au ras du bord (l'escalier, le ponton, le seuil de la cascade s'y appuient)
av_c = lambda x, y: -.010 * lisse(.30, .36, y) * (1 - lisse(.44, .54, y))
def de_c(r, i, x, u): return (1.972 if r == 0 else 1.985) + u(-.012, .018)
Q = dict(contrefort=Pan(5, av_a, de_a, jeu=.014), gradins=Pan(12, av_b, de_b, co_b, jeu=.013), droit=Pan(31, av_c, de_c, jeu=.006))
G = {n: dict(m=peau(q, (-.03, -.02, PROF - .03), (L + .03, 2.09, .21), pas, True), n=t) for (n, q), t, pas in zip(Q.items(), (1750, 1850, 1150), (.0079, .0090, .0085))}
LOIN = dict(contrefort=430, gradins=450, droit=300); COULEURS = {n: '7c7268' for n in G}; DECALE = {n: i * .72 for i, n in enumerate(G)}
MIETTES = {}; LISSER = {n: 1 for n in G}; CALOTTES = (); ECHELLE = .55
def scene(P, base): return Q[base](P)
def teinte(nom, v, n, k):
    """Le ton de la colonne : chacune a sa pierre, de la plus sombre (0) à la plus claire (1)."""
    q = Q[nom]; x = v[:, 0] + (q.courbe(v[:, 0], v[:, 1]) if q.courbe is not None else 0); d = np.stack([np.hypot(x - c['x'], v[:, 2] - c['z']) for c in q.S], -1); g = np.random.RandomState(7).uniform(0, 1, 60); return g[d.argmin(1)].astype(np.float32)
VUES = [('face', (1.08, 1.0, 3.6), (1.08, 1.0, 0), 45), ('biais', (-.9, 1.7, 2.2), (1.0, 1.05, 0), 45), ('bas', (.5, .45, 1.6), (.9, 1.2, 0), 35), ('haut', (1.5, 2.7, 1.6), (.9, 1.6, -.05), 40), ('contrefort', (-.1, 1.5, 1.4), (.36, 1.3, 0), 45), ('gradins', (.8, 1.7, 1.4), (1.08, 1.35, 0), 45)]
