# -*- coding: utf-8 -*-
"""De quoi sculpter une forme d'un seul tenant : des volumes simples fondus les uns dans les autres (distance signée, union lissée), dont on tire UNE peau fermée."""
import numpy as np
from skimage import measure
V = lambda *a: np.array(a, dtype=np.float32)
def fondre(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def ajouter(d, P, f, centre, rayon, k):
    """fondre(d, f(P), k), calculé seulement là où cela change quelque chose : près du volume ajouté (beaucoup plus rapide quand il y en a cent)."""
    i = np.abs(P - V(*centre)).max(-1) < rayon + 1.3 * k
    if i.any(): d[i] = fondre(d[i], f(P[i]), k)
    return d
def creuser(a, b, k):
    return -fondre(-a, b, k)
def ovale(P, c, r):
    q = P - V(*c); r = V(*r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def boudin(P, a, b, ra, rb):
    a, b = V(*a), V(*b); d = b - a; t = np.clip(((P - a) @ d) / float(d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def chaine(P, pts, k=0.02):
    d = None
    for (a, ra), (b, rb) in zip(pts, pts[1:]): e = boudin(P, a, b, ra, rb); d = e if d is None else fondre(d, e, k)
    return d
def fil(P, pts, n=4, k=.004):
    """Une chaîne sans bosse à ses nœuds : une courbe qui passe par tous les points (une patte, un cou, une branche, une corne)."""
    a = np.array([[*p, r] for p, r in pts], np.float64); a = np.vstack([2 * a[0] - a[1], a, 2 * a[-1] - a[-2]]); L = []
    for i in range(1, len(a) - 2):
        for t in np.arange(n) / n: L.append(.5 * (2 * a[i] + (a[i + 1] - a[i - 1]) * t + (2 * a[i - 1] - 5 * a[i] + 4 * a[i + 1] - a[i + 2]) * t ** 2 + (3 * a[i] - a[i - 1] - 3 * a[i + 1] + a[i + 2]) * t ** 3))
    L.append(a[-2]); return chaine(P, [(tuple(q[:3]), max(q[3], .001)) for q in L], k)
def peau(*a): return a  # (calculée plus tard, chacune dans son processus : fabriquer.py)
def calculer(f, bas, haut, pas, seule=False, B=8):
    """La surface de f = 0, en triangles tournés vers le dehors (calculée par petits cubes, seulement près de la surface) ; seule : on ne garde que la plus grande peau (pas de bulle au-dedans)."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = [int(np.ceil((h - b) / pas / B)) * B for b, h in zip(bas, haut)]; ax = [b + pas * np.arange(k, dtype=np.float32) for b, k in zip(bas, n)]
    D = np.empty(n, np.float32); m = [k // B for k in n]; I = np.stack(np.meshgrid(*[np.arange(k) for k in m], indexing='ij'), -1).reshape(-1, 3)
    c = V(*bas) + ((I * B + (B - 1) / 2) * pas).astype(np.float32); d = np.concatenate([f(c[k:k + 40000]) for k in range(0, len(c), 40000)]); actif = np.abs(d) < B * pas * .866 * 1.9 + .03
    D[:] = np.repeat(np.repeat(np.repeat(np.sign(d).reshape(m), B, 0), B, 1), B, 2)
    g = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing='ij'), -1).reshape(-1, 3); J = I[actif] * B
    for k in range(0, len(J), 400):
        q = (J[k:k + 400, None] + g[None]).reshape(-1, 3); D[q[:, 0], q[:, 1], q[:, 2]] = f(V(*bas) + (q * pas).astype(np.float32))
    assert min(D[0].min(), D[-1].min(), D[:, 0].min(), D[:, -1].min(), D[:, :, 0].min(), D[:, :, -1].min()) > 0, 'la forme touche le bord de la boîte'
    v, t, _, _ = measure.marching_cubes(D, 0, spacing=(pas,) * 3, gradient_direction='ascent'); v = v + V(*bas)
    if seule:
        _, l = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(len(v),) * 2)); g = l == np.bincount(l).argmax(); r = np.cumsum(g) - 1; t = r[t[g[t[:, 0]]]]; v = v[g]
    return v.astype(np.float32), t
def tour(prof, n, ferme=True):
    """Un profil [rayon, hauteur] de bas en haut, tourné ; fermé au bout quand le rayon est nul."""
    v = np.array([[r * np.sin(2 * np.pi * i / n), y, r * np.cos(2 * np.pi * i / n)] for r, y in prof for i in range(n)], np.float32); t = []
    for j in range(len(prof) - 1):
        for i in range(n): a, b, c, d = j * n + i, j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n; t += [[a, b, d], [a, d, c]]
    return v, np.array(t)
def pente(f, P, e=1e-3):
    """La direction qui sort de la forme, en chaque point."""
    g = np.stack([f(P + V(*d)) - f(P - V(*d)) for d in ((e, 0, 0), (0, e, 0), (0, 0, e))], -1); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def tomber(f, P, sens, dehors=0.):
    """Des points lancés dans une direction jusqu'à la peau de f, puis écartés d'elle : une tache, un œil, une truffe se posent sur la forme, pas à côté."""
    P = np.atleast_2d(np.array(P, np.float32)); d = np.broadcast_to(V(*sens) / np.linalg.norm(sens), P.shape)
    for _ in range(90): P = P + d * (f(P) * .8)[:, None]
    n = pente(f, P); return P + n * dehors, n
def repere(n, haut=(0, 1, 0)):
    """Deux directions à plat sur la peau, dont la seconde monte."""
    h = V(*haut); a = np.cross(h, n); a /= max(np.linalg.norm(a), 1e-6); return a, np.cross(n, a)
def pastille(f, p, sens, l, h, m=8, rangs=1, e=.0025, haut=(0, 1, 0), bord=None):
    """Une tache peinte, posée sur la peau de f : un ovale de demi-largeur l et de demi-hauteur h (bord(angle) : son contour)."""
    c, n = tomber(f, [p], sens); a, b = repere(n[0], haut); pts = [c[0]]; t = [[0, 1 + i, 1 + (i + 1) % m] for i in range(m)]
    for r in range(1, rangs + 1):
        for i in range(m): an = 2 * np.pi * i / m; k = r / rangs * (bord(an) if bord else 1); pts.append(c[0] + a * np.cos(an) * l * k + b * np.sin(an) * h * k)
    for r in range(rangs - 1):
        for i in range(m): A, B, C, D = 1 + r * m + i, 1 + r * m + (i + 1) % m, 1 + (r + 1) * m + i, 1 + (r + 1) * m + (i + 1) % m; t += [[A, C, D], [A, D, B]]
    q = np.array(pts, np.float32) + n[0] * .06; q, _ = tomber(f, q, tuple(-n[0]), e); return q, np.array(t)
def lentille(p, n, l, h, ep, m=10, rangs=6, haut=(0, 1, 0)):
    """Un ovale bombé (un œil), à plat sur la direction n."""
    a, b = repere(n, haut); v, t = tour([[np.sin(np.pi * i / rangs), -np.cos(np.pi * i / rangs)] for i in range(1, rangs)], m); k = len(v)
    v = np.vstack([v, [[0, -1, 0], [0, 1, 0]]]); t = np.vstack([t, [[k, (i + 1) % m, i] for i in range(m)], [[k + 1, k - m + i, k - m + (i + 1) % m] for i in range(m)]])
    return (p + v[:, :1] * a * l + v[:, 2:] * b * h + v[:, 1:2] * n * ep).astype(np.float32), t
def reunir(L):
    """Plusieurs petites peaux dans une seule pièce."""
    v, t, k = [], [], 0
    for a, b in L: v.append(a); t.append(b + k); k += len(a)
    return np.vstack(v).astype(np.float32), np.vstack(t)
