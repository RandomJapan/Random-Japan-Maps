# -*- coding: utf-8 -*-
"""De quoi sculpter une forme d'un seul tenant : des volumes simples fondus les uns dans les autres (distance signée, union lissée), dont on tire UNE peau fermée."""
import numpy as np
from skimage import measure
V = lambda *a: np.array(a, dtype=np.float32)
def fondre(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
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
