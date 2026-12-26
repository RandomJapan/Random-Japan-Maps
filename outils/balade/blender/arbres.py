# -*- coding: utf-8 -*-
"""Ce que partagent les arbres sculptés (2026-12-26 : cerisiers.py, pins.py, feuillus.py) : chacun est haut de 1, son pied à y = 0 (ses racines descendent plus bas, pour une pente) ; le jeu le
met à sa taille. La règle : un tronc d'un seul tenant, des branches qui en sortent dans son fil et portent chacune sa masse de feuillage ; la cime, des volumes ronds et lisibles, un bord vivant.
Un arbre : tronc = [(point, rayon)…], lobes = [(centre, rayon, haut, bas)…] (haut, bas : de combien le dessus et le dessous s'aplatissent). La teinte de la cime : le numéro du lobe."""
import numpy as np
from functools import partial
from sculpture import *
D = lambda an, d, y: V(np.sin(an) * d, y, np.cos(an) * d)
def boule(P, c, r, haut=1., bas=1.3):
    q = P - c; y = q[..., 1]; return np.sqrt(q[..., 0] ** 2 + q[..., 2] ** 2 + np.where(y < 0, y * bas, y * haut) ** 2) - r
def sur(tronc, y):
    """Le point et le rayon du tronc à la hauteur y."""
    for (a, ra), (b, rb) in zip(tronc, tronc[1:]):
        if y <= b[1]: t = max(0, (y - a[1]) / max(b[1] - a[1], 1e-6)); return a + (b - a) * t, ra + (rb - ra) * t
    return tronc[-1]
def racines(r, n, d0, d1, gros, a0=0.):
    L = []
    for i in range(n): an = a0 + i * 2 * np.pi / n + r.uniform(-.3, .3); d = r.uniform(d0, d1); L.append([(D(an, .008, .110), gros * .85), (D(an + .06, d * .42, .036), gros * .80), (D(an + .16, d * .78, -.002), gros * .55), (D(an + .28, d * 1.15, -.040), gros * .30)])
    return L
def branches(r, tronc, lobes, ymin, fin=.62, plat=False, rameaux=3, monte=.95):
    """Une maîtresse branche par lobe écarté du tronc, et des rameaux qui s'ouvrent dedans."""
    L = []
    for c, R, *_ in lobes:
        ys = max(ymin, min(c[1] - .02, c[1] - max(.13, np.hypot(c[0], c[2]) * monte))); A, ra = sur(tronc, ys); h = V(c[0] - A[0], 0, c[2] - A[2]); d = float(np.linalg.norm(h)); bout = V(c[0], c[1] - R * (.24 if plat else .05), c[2])
        if d < .07: continue
        u = h / d; w = V(-u[2], 0, u[0]) * r.uniform(-.10, .10) * d; m = c[1] - ys; g = max(.008, ra * fin)
        M1 = A + h * .30 + w + V(0, m * .36, 0); M2 = A + h * .70 - w * .6 + V(0, m * (.86 if plat else .70), 0)
        L.append([(A - V(0, .02, 0), g), (M1, g * .76), (M2, g * .44), (bout, g * .14)])
        an = np.arctan2(u[0], u[2])
        for k in range(rameaux):
            b = an + (k - (rameaux - 1) / 2) * (1.9 / max(1, rameaux - 1)) + r.uniform(-.2, .2) if rameaux > 1 else an; e = bout + D(b, R * (r.uniform(.42, .60) if plat else r.uniform(.55, .78)), 0) + V(0, R * (.10 if plat else r.uniform(.15, .55)), 0); q = M2 if k % 2 else (M2 + bout) / 2
            L.append([(q - V(0, .006, 0), g * .30), ((q + e) / 2 + V(0, .014, 0), g * .22), (e, max(.0022, g * .10))])
    return L
def touffes(r, lobes, n=15, taille=(.35, .47), ref=.16, bord=.77, dessous=1.62, bas=1.2):
    """Les petites rondeurs qui font le bord de chaque lobe : jamais au milieu d'un autre."""
    F = []
    for i, (c, R, haut, b) in enumerate(lobes):
        N = int(round(n * (R / ref) ** 1.25))
        for k in range(N):
            y = 1 - dessous * (k + .5) / N; q = np.sqrt(max(0, 1 - y * y)); an = k * 2.39996 + i * 1.7; p = c + V(np.cos(an) * q, y / (haut if y > 0 else b) * .95, np.sin(an) * q) * R * (bord + r.uniform(-.05, .05))
            if all(boule(p[None], c2, R2 * .86, h2, b2)[0] > 0 for j, (c2, R2, h2, b2) in enumerate(lobes) if j != i): F.append((p, r.uniform(*taille) * R * (ref / R) ** .3, 1 + (haut - 1) * .55, bas))
    return F
class Arbre:
    def __init__(s, bois, lobes, fleurs, fondu=.028, tuft=.017, tors=.0022, rideaux=()): s.bois, s.lobes, s.fleurs, s.fondu, s.tuft, s.tors, s.rideaux = bois, lobes, fleurs, fondu, tuft, tors, rideaux
    def dbois(s, P):
        d = fil(P, s.bois[0], 4, .006)
        for c in s.bois[1:]: B = [np.min([p for p, q in c], 0), np.max([p for p, q in c], 0)]; d = ajouter(d, P, lambda q: fil(q, c, 3, .006), (B[0] + B[1]) / 2, float((B[1] - B[0]).max()) / 2 + 2 * c[0][1] + .05, min(.024, .55 * c[0][1] + .006))
        a = np.arctan2(P[..., 0], P[..., 2]); return d - s.tors * np.sin(a * 5 + P[..., 1] * 16)
    def dcime(s, P):
        d = None
        for c, r, h, b in s.lobes: e = boule(P, c, r * .94, h, b); d = e if d is None else fondre(d, e, s.fondu)
        for c in s.rideaux: B = [np.min([p for p, q in c], 0), np.max([p for p, q in c], 0)]; d = ajouter(d, P, lambda q: fil(q, c, 3, .01), (B[0] + B[1]) / 2, float((B[1] - B[0]).max()) / 2 + .13, .020)
        for c, r, h, b in s.fleurs: d = ajouter(d, P, lambda q: boule(q, c, r, h, b), c, 1.25 * r, s.tuft)
        return d
    def numero(s, v):
        L = [boule(v, c, r, h, b) for c, r, h, b in s.lobes] + [fil(v, c, 2, .01) for c in s.rideaux]; return np.argmin(L, axis=0).astype(np.float32) / 255
    def boite(s):
        E = [(c, r * 1.25 + .03) for c, r, *_ in s.lobes + s.fleurs] + [(p, q * 1.3 + .03) for c in s.rideaux for p, q in c]; return tuple(min(c[k] - r for c, r in E) for k in range(3)), tuple(max(c[k] + r for c, r in E) for k in range(3))
    def boite_bois(s): E = [(p, r * 1.6 + .03) for c in s.bois for p, r in c]; return tuple(min(c[k] - r for c, r in E) for k in range(3)), tuple(max(c[k] + r for c, r in E) for k in range(3))
def installer(M, arbres, tri, vues=None, couleurs=None, loin=(110, 380), pas=(.0066, .0088)):
    """Ce que fabriquer.py attend d'un fichier de formes. arbres : { nom : Arbre } ; tri : { nom : (triangles du bois, de la cime) }."""
    N = list(arbres); G, C, L, S, E = {}, {}, {}, {}, {}
    for i, n in enumerate(N):
        A = arbres[n]; G['bois_' + n] = dict(m=peau(A.dbois, *A.boite_bois(), pas[0], True), n=tri[n][0]); G['cime_' + n] = dict(m=peau(A.dcime, *A.boite(), pas[1]), n=tri[n][1])
        C['bois_' + n] = '6a4f3c'; C['cime_' + n] = (couleurs or {}).get(n, 'f6b6cb'); L['bois_' + n], L['cime_' + n] = loin; S['cime_' + n] = 2; E['bois_' + n] = E['cime_' + n] = i * 1.35
    base = lambda b: arbres[b.split('_', 1)[1]]
    def scene(P, b=None): A = base(b); return A.dcime(P) if b.startswith('cime') else np.minimum(A.dbois(P), A.dcime(P) + .02)
    def teinte(nom, v, n, k): return base(nom).numero(v) if nom.startswith('cime') else np.clip((.9 - k) * 1.4, 0, 1).astype(np.float32)
    M.update(G=G, COULEURS=C, LOIN=L, LISSER=S, DECALE=E, ECHELLE=.13, MIETTES={k: 40 for k in G if k.startswith('cime')}, CALOTTES=(), scene=scene, teinte=teinte,
             VUES=vues or [(n, (i * 1.35 - .5, .42, 2.0), (i * 1.35, .50, 0), 46) for i, n in enumerate(N)])
