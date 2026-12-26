# -*- coding: utf-8 -*-
"""Aogashima (2026-12-26) : ce qui pousse au bord de la route du cratère. lave et lave2 : deux blocs de lave ronds, coiffés de mousse ; otani : la grande fougère nid d'oiseau (オオタニワタリ), des lanières
vernies en couronne autour d'un cœur ; ashitaba : l'angélique de l'île (明日葉), ses tiges, ses feuilles à trois lobes, ses ombelles jaunes. nappe et nappe2 : la
forêt de la paroi, une douzaine de cimes de toutes les tailles dans une seule peau (sculptées sur la pente) ; bosquet : la même, sept cimes, pour les bords. Chacune d'un seul tenant, son pied à y = 0, large d'environ 2 (un
rayon de 1) ; le jeu la met à sa taille. Pour les refaire : fabriquer.py aogashima."""
import numpy as np
from arbres import *
G = {}
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# ---- la lave : des boules taillées (quelques plans aux arêtes rondes, un peu d'ovale), soudées entre elles ; la mousse, un coussin rebondi posé sur ce qui regarde le ciel
def bloc(P, c, r, graine, haut=1., k=.17):
    R = np.random.RandomState(graine); q = (P - V(*c)) / V(1, haut, 1); d = np.full(q.shape[:-1], -9., np.float32); n = 17
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; s = np.sqrt(1 - y * y); a = i * 2.39996 + graine; u = V(np.cos(a) * s, y, np.sin(a) * s) + R.uniform(-.22, .22, 3).astype(np.float32); u /= np.linalg.norm(u)
        d = -fondre(-d, -(q @ u - r * R.uniform(.80, 1.02)), k * r)
    return .72 * d * min(1, haut) + .28 * ovale(P, c, (r * .96, r * .96 * haut, r * .96)) + .012 * np.sin(P[..., 0] * 9 + graine) * np.sin(P[..., 1] * 11) * np.sin(P[..., 2] * 10)
def rocs(B):
    def f(P):
        d = None
        for b in B: e = bloc(P, *b); d = e if d is None else fondre(d, e, .13)
        return np.maximum(d, -.34 - P[..., 1])
    return f
NUE = dict(lave=rocs([((-.08, .20, .02), .60, 3, .92), ((.56, .06, .16), .40, 8, .90), ((-.48, .02, .42), .34, 12, .85), ((.18, -.04, .56), .27, 21, .9)]),
           lave2=rocs([((-.10, .34, -.04), .62, 5, 1.12), ((.38, .20, .10), .50, 17, 1.0), ((-.30, -.04, .46), .33, 9, .85), ((.50, -.08, .46), .24, 14, .8)]))
def mousse(nom, P):
    u = pente(NUE[nom], P)[..., 1]; return lisse(.30, .62, u + .16 * np.sin(P[..., 0] * 7.3 + 1) * np.cos(P[..., 2] * 6.1) + .10 * np.sin(P[..., 2] * 13 + P[..., 0] * 5) + .10 * lisse(.1, .9, P[..., 1]))
def lave(P): return NUE['lave'](P) - .065 * mousse('lave', P)
def lave2(P): return NUE['lave2'](P) - .065 * mousse('lave2', P)
G['lave'] = dict(m=peau(lave, (-1.1, -.45, -.9), (1.2, 1.1, 1.2), .026, True), n=560)
G['lave2'] = dict(m=peau(lave2, (-1.0, -.45, -1.0), (1.1, 1.45, .95), .026, True), n=620)
# ---- l'ashitaba : une touffe de tiges qui partent du même pied, chacune ouvre trois feuilles à trois lobes ; deux tiges plus hautes portent une ombelle
def plante():
    r = np.random.RandomState(4); tiges, feuilles, ombelles = [], [], []; n = 9
    for i in range(n):
        a = i * 2.39996 + r.uniform(-.2, .2); d = .34 + .40 * (i / (n - 1)) ** .8 + r.uniform(-.03, .03); h = .80 - .42 * (i / (n - 1)) + r.uniform(-.04, .04); u = V(np.sin(a), 0, np.cos(a)); b = u * d + V(0, h, 0)
        tiges.append([(u * .05 - V(0, .12, 0), .034), (u * (d * .28) + V(0, h * .52, 0), .028), (u * (d * .66) + V(0, h * .88, 0), .021), (b, .013)])
        for k, (da, l) in enumerate(((0, .34), (1.25, .27), (-1.25, .27))):
            v = V(np.sin(a + da), 0, np.cos(a + da)); feuilles.append((b + v * .02, v, l * r.uniform(.92, 1.08), .30 if k else .16))
    for a, d, h in ((.9, .13, 1.12), (3.6, .17, .98)):
        u = V(np.sin(a), 0, np.cos(a)); tiges.append([(u * .03 - V(0, .12, 0), .036), (u * d * .5 + V(0, h * .5, 0), .030), (u * d + V(0, h, 0), .020)]); ombelles.append((u * d + V(0, h + .015, 0), .150))
    return tiges, feuilles, ombelles
TIGES, FEUILLES, OMBELLES = plante()
def feuille(P, c, v, l, tombe):  # trois lobes à plat, un peu bombés, qui retombent vers le bout
    q = P - c; w = V(-v[2], 0, v[0]); x = q @ v; z = q @ w; y = q[..., 1] + tombe * np.maximum(x, 0) ** 2 / l * .9 + .10 * np.abs(z) - .004; d = None
    for a, s, g in ((0, 1., .40), (.85, .66, .34), (-.85, .66, .34)):
        ca, sa = np.cos(a), np.sin(a); xx = x * ca + z * sa; zz = -x * sa + z * ca; L = l * s
        e = ovale(np.stack([xx, y, zz], -1), (L * .56, 0, 0), (L * .56, .022, L * g)); d = e if d is None else fondre(d, e, .016)
    return d
def ashitaba(P):
    d = ovale(P, (0, -.03, 0), (.13, .10, .13))
    for t in TIGES: B = [np.min([p for p, _ in t], 0), np.max([p for p, _ in t], 0)]; d = ajouter(d, P, lambda q: fil(q, t, 3, .006), (B[0] + B[1]) / 2, float((B[1] - B[0]).max()) / 2 + .06, .018)
    for c, v, l, b in FEUILLES: d = ajouter(d, P, lambda q: feuille(q, c, v, l, b), c + v * l * .5, l * .95, .014)
    for c, R in OMBELLES: d = ajouter(d, P, lambda q: ovale(q, c, (R, R * .42, R)) + .012 * np.sin(q[..., 0] * 62) * np.sin(q[..., 2] * 62), c, R * 1.1, .012)
    return d
G['ashitaba'] = dict(m=peau(ashitaba, (-1.25, -.25, -1.25), (1.25, 1.35, 1.25), .0105, True), n=1500)
# ---- la fougère nid d'oiseau : un cœur rond, une grille de sept colonnes et trois rangs ; chaque case s'ouvre en une longue lanière (la nervure du dessous, un bord, celle du dessus, l'autre bord), qui
# monte, s'élargit, puis retombe. Une seule peau, fermée : les points sont partagés de l'une à l'autre
def nid():
    r = np.random.RandomState(11); N = 7; v, t, ton = [], [], []
    def pt(p, c): v.append(p); ton.append(c); return len(v) - 1
    A = [[pt([R * np.sin(i * 2 * np.pi / N), y, R * np.cos(i * 2 * np.pi / N)], .05) for i in range(N)] for R, y in ((.105, -.16), (.125, -.03), (.110, .09), (.050, .17))]  # (le cœur, de bas en haut)
    bas, haut = pt([0, -.18, 0], 0), pt([0, .19, 0], .1)
    for i in range(N): t += [[bas, A[0][(i + 1) % N], A[0][i]], [haut, A[-1][i], A[-1][(i + 1) % N]]]
    for j, (L0, M0, T0, W0) in enumerate(((1.02, .34, .52, .175), (.86, .66, .36, .165), (.52, .88, .12, .140))):  # (chaque rang : portée, montée, retombée, largeur)
        for i in range(N):
            anneau = [A[j][i], A[j][(i + 1) % N], A[j + 1][(i + 1) % N], A[j + 1][i]]; o = np.mean([v[q] for q in anneau], 0); ph = r.uniform(0, 6)
            an = (i + .5 + .36 * j) * 2 * np.pi / N + r.uniform(-.12, .12); k = r.uniform(.90, 1.08); L, M, T, W = L0 * k, M0 * r.uniform(.92, 1.08), T0 * r.uniform(.85, 1.15), W0 * r.uniform(.92, 1.06)
            u, w = np.array([np.sin(an), 0, np.cos(an)]), np.array([np.cos(an), 0, -np.sin(an)]); C = lambda s: o + u * (L - .10) * (1.08 * s - .08 * s * s) + np.array([0, M * (1.7 * s - .7 * s * s) - T * s ** 3, 0])
            for n, s in enumerate((.14, .34, .56, .78, .93)):
                l = W * (.40 + .60 * lisse(0, .5, s)) * (1 - .62 * lisse(.70, 1, s)); on = .12 * l * np.sin(ph + n * 2.2); p = C(s)
                suiv = [pt(p - np.array([0, .035, 0]), .10 + .35 * s), pt(p + w * l + np.array([0, .26 * l - on, 0]), .16 + .55 * s), pt(p, .34 + .62 * s), pt(p - w * l + np.array([0, .26 * l + on, 0]), .16 + .55 * s)]
                for x in range(4): y = (x + 1) % 4; t += [[anneau[x], anneau[y], suiv[y]], [anneau[x], suiv[y], suiv[x]]]
                anneau = suiv
            p = pt(C(1.03) + np.array([0, .01, 0]), .92); t += [[anneau[x], anneau[(x + 1) % 4], p] for x in range(4)]
    return np.array(v, np.float32), np.array(t), np.array(ton, np.float32)
NID = nid()
G['otani'] = dict(m=(NID[0], NID[1]), n=0)
# ---- la forêt de la paroi, sculptée sur sa pente (PENTE : ce qu'elle monte pour 1 en largeur ; x : le long de la paroi, z : vers le bas) : des cimes de toutes les tailles, chacune faite de
# plusieurs masses (en dôme, étalée ou dressée), sans dessous : leur flanc tombe dans la cime d'en bas ; deux ou trois dépassent ; entre elles, des creux d'ombre. 1 : 6 m environ
PENTE = 1.5
def cime(r, c, R, sorte):
    """Une cime : ses masses [(centre, rayon, haut, bas)] ; bas < 1 : le dessous s'allonge vers le sol."""
    n = 6; a0 = r.uniform(0, 6); f = dict(dome=(.50, .02, 1.05), etale=(.68, -.10, 1.45), dresse=(.36, -.22, .72))[sorte]
    L = [(V(*c), R * (.80 if sorte != 'dresse' else .70), f[2], .62)]
    for k in range(n): a = a0 + k * 2 * np.pi / n + r.uniform(-.35, .35); q = R * r.uniform(.42, .64); L.append((V(*c) + D(a, R * f[0] * r.uniform(.85, 1.2), R * (f[1] + r.uniform(-.22, .24))), q, f[2] * r.uniform(.9, 1.1), .62))
    if sorte == 'dresse': L += [(V(*c) + V(R * r.uniform(-.1, .1), R * .55, R * r.uniform(-.1, .1)), R * .50, .75, .7), (V(*c) + V(R * r.uniform(-.1, .1), R * 1.02, 0), R * .30, .7, .7)]
    else: L.append((V(*c) + V(R * r.uniform(-.25, .25), R * (.42 if sorte == 'dome' else .22), R * r.uniform(-.25, .25)), R * r.uniform(.42, .55), f[2], .7))
    return L
def canopee(graine, grandes, n=15, l=1., petite=.15):
    """Les grandes cimes d'abord, serrées ; puis, dans le plus grand vide qui reste, une cime de la taille de ce vide, jusqu'à n."""
    r = np.random.RandomState(graine); C = []; k = np.hypot(1, PENTE); A = r.uniform(-1, 1, (9000, 2)); A = A[(A ** 2).sum(1) < 1]
    for R, sorte, monte in grandes:
        B = A * V(1.22 * l - R * .55, 1.08 * l - R * .55); g = np.min([np.hypot(B[:, 0] - q[0], B[:, 1] - q[1]) - .74 * (R + q[2]) for q in C], 0) if C else np.zeros(len(B)); x, m = B[np.where(g >= 0, g, 9 - g).argmin()]; C.append((x, m, R, sorte, monte))
    while len(C) < n:
        B = A * V(1.10, .98) * l; g = np.min([np.hypot(B[:, 0] - q[0], B[:, 1] - q[1]) - .62 * q[2] for q in C], 0); i = g.argmax(); R = float(np.clip(g[i] / .72, petite, .34)); C.append((*B[i], R, ('dome', 'etale', 'dome', 'dresse')[len(C) % 4], r.uniform(0, .09)))
    return [cime(r, (x, m * PENTE / k + R * .22 + monte, -m / k + R * .10), R * 1.12, sorte) for x, m, R, sorte, monte in C]
CIMES = dict(nappe=canopee(8, ((.54, 'dome', .04), (.46, 'etale', .02), (.38, 'dome', .16), (.36, 'dresse', .06), (.34, 'etale', 0))), nappe2=canopee(41, ((.62, 'etale', .03), (.44, 'dome', .20), (.40, 'dome', 0), (.33, 'dresse', .02)), 14),
             bosquet=canopee(17, ((.60, 'dome', .06), (.50, 'etale', .0), (.44, 'dome', .10), (.34, 'dome', 0)), 7, .92, .26))
def nappe(P, nom='nappe'):
    k = np.hypot(1, PENTE); Q = np.stack([P[..., 0], (P[..., 1] + PENTE * P[..., 2]) / k, (PENTE * P[..., 1] - P[..., 2]) / k], -1)  # (le long, ce qui sort de la pente, vers le haut)
    d = ovale(Q, (0, -.24, 0), (1.22, .30, 1.06) if nom != 'bosquet' else (1.10, .30, .96))
    for L in CIMES[nom]:
        c, R = L[0][0], L[0][1]; e = lambda q: __import__('functools').reduce(lambda a, m: fondre(a, boule(q, *m), .16 * R), L[1:], boule(q, *L[0]))
        d = ajouter(d, P, e, c, 2.3 * R, .05)
    return np.maximum(d, -.40 - Q[..., 1])
def nappe2(P): return nappe(P, 'nappe2')
def bosquet(P): return nappe(P, 'bosquet')
G['nappe'] = dict(m=peau(nappe, (-1.75, -1.75, -1.35), (1.75, 1.95, 1.35), .023, True), n=1800)
G['nappe2'] = dict(m=peau(nappe2, (-1.75, -1.75, -1.35), (1.75, 1.95, 1.35), .023, True), n=1700)
G['bosquet'] = dict(m=peau(bosquet, (-1.75, -1.75, -1.35), (1.75, 1.95, 1.35), .025, True), n=640)
# ---- l'ombre des creux et la teinte
def scene(P, base=None):
    if base == 'otani': return np.full(P.shape[:-1], 9., np.float32)  # (sa teinte suffit : sombre au cœur, claire au bout)
    return {'lave': lave, 'lave2': lave2, 'ashitaba': ashitaba, 'nappe': nappe, 'nappe2': nappe2, 'bosquet': bosquet}[base](P)
def teinte(nom, v, n, k):
    """lave : la roche (0), la mousse (1). otani : du cœur au bout. ashitaba : 0 à 0,7, du pied aux feuilles ; 1, les ombelles."""
    x, y, z = v.T
    if nom in CIMES:  # chaque cime a son vert (de 0 à 0,6), plus clair vers le haut
        D = np.array([np.min([boule(v, *m) for m in L], 0) for L in CIMES[nom]]); i = D.argmin(0); c = np.array([L[0][0] for L in CIMES[nom]]); R = np.array([L[0][1] for L in CIMES[nom]]); g = (np.sin(i * 12.9898 + 4.1) * 43758.5453) % 1
        return (.62 * g + .38 * np.clip((v[:, 1] - c[i, 1]) / R[i] * .5 + .4, 0, 1)).astype(np.float32)
    if nom.startswith('lave'): return mousse(nom, v).astype(np.float32)
    if nom == 'otani':
        from scipy.spatial import cKDTree
        return NID[2][cKDTree(NID[0]).query(v)[1]]
    o = .7 * np.clip((y - .05) / .75, 0, 1) * np.clip(k * 1.1, .5, 1); jaune = np.min([ovale(v, c, (R, R * .42, R)) for c, R in OMBELLES], 0) < .03
    return np.where(jaune, 1., o).astype(np.float32)
COULEURS = dict(lave='7f8a55', lave2='7f8a55', otani='5da63c', ashitaba='4f9a3c', nappe='4f9a45', nappe2='4f9a45', bosquet='4f9a45')
LOIN = dict(lave=110, lave2=120, otani=200, ashitaba=170, nappe=400, nappe2=380, bosquet=170)
LISSER = dict(lave=2, lave2=2, ashitaba=1, nappe=2, nappe2=2, bosquet=2)
MIETTES = {}; CALOTTES = (); ECHELLE = .5; DECALE = dict(lave=0, lave2=2.4, otani=4.8, ashitaba=7.2, nappe=10.6, nappe2=14.4, bosquet=18.2)
VUES = [('lave', (1.6, 1.7, 3.3), (0, .36, 0), 42), ('otani', (5.7, 1.9, 3.3), (4.8, .36, 0), 42), ('ashitaba', (8.1, 1.7, 3.3), (7.2, .36, 0), 42), ('nappe', (10.9, .9, 5.4), (10.6, .1, 0), 42), ('nappe2', (14.1, .9, 5.4), (14.4, .1, 0), 42), ('bosquet', (18.0, .9, 5.0), (18.2, .1, 0), 42)]
