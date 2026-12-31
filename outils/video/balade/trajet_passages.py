# -*- coding: utf-8 -*-
"""Les passages du trajet (trajet.py) : comment on sort d'un lieu et comment on entre dans le suivant.
Le propriétaire, sur la première version (2026-12-31) : « les transitions […] apparaissent trop tôt » : le lieu suivant se voyait déjà, comme sur
un écran, dans la porte qu'on n'avait pas encore passée. Ici, l'ouverture garde ce qu'il y a vraiment derrière elle ; la caméra fonce
jusqu'à ce qu'une matière du lieu (bois, pilier, tissu, eau, pierre) remplisse toute l'image, et c'est elle qui s'écarte sur le suivant.

    sortie=dict(genre=…, avance=6, n=9)     avance : la matière commence à s'écarter tant d'images avant la coupe ; n : en tant d'images
      vantaux   s'ouvre en deux, du milieu (deux battants, un shōji ; tissu=1 : deux pans, le bas s'écarte d'abord)
      glisse    sort d'un côté (vers = gauche, droite, haut ; bord = droit, pierre, tissu)
      tunnel    le noir du fond grandit jusqu'à remplir l'image, puis le jour éclate en quatre images (fuite = le point de fuite, de 0 à 1)
      brume     s'éclaircit (l'eau par filets ; uni=1 : d'un bloc, le noir d'une salle ou la lumière d'un igloo, l'œil qui s'habitue)
      nuage     un nuage de vapeur monte sur l'image (montee images avant), puis se troue
"""
import math
from functools import lru_cache

import cv2
import numpy as np

POSES = 16  # (le flou de mouvement : tant de poses pendant la moitié d'une image, comme au tournage)


def fenetre(p):
    """[première image du passage, première image d'après) du plan p, en images du film ; None sans passage."""
    q = p.get('sortie')
    if not q: return None
    a = round(p['a'] * 60) - q.get('avance', 6)
    return a, a + q.get('n', 9)


def montee(p): return p.get('sortie', {}).get('montee', 0)


@lru_cache(8)
def bruit(l, h, gx, gy, graine):
    """Un bruit doux de 0 à 1, à grain gx × gy sur l'image, sur trois tailles."""
    r = np.random.default_rng(graine); s = np.zeros((h, l), np.float32)
    for k in range(3): s += cv2.resize(r.random((max(2, gy * 2 ** k), max(2, gx * 2 ** k)), np.float32), (l, h), interpolation=cv2.INTER_CUBIC) / 2 ** k
    s = (s - s.min()) / (s.max() - s.min())
    return s


@lru_cache(2)
def grille(l, h):
    x, y = np.meshgrid(np.arange(l, dtype=np.float32) + 0.5, np.arange(h, dtype=np.float32) + 0.5)
    return x, y


doux = lambda u: u * u * (3 - 2 * u)


def matiere(q, X, v):
    """La matière au moment v (0 : elle remplit l'image, 1 : elle est sortie) : (image, ce qu'elle cache, de 0 à 1)."""
    h, l = X.shape[:2]; x, y = grille(l, h); g = q['genre']; e = l / 1080
    fx, fy = q.get('fuite', (0.5, 0.5)); cx, cy = fx * l, fy * h
    if g in ('vantaux', 'glisse'):
        s = 1 + 0.22 * v; bord = q.get('bord', 'tissu' if q.get('tissu') else 'droit'); ep = (10 + 16 * v) * e  # (l'épaisseur du bord)
    if g == 'vantaux':
        w = doux(v) * (l / 2 + 60 * e)
        if bord == 'tissu': w = w * (0.55 + 0.75 * (y / h)) * (1 + 0.45 * v) + 10 * e * np.sin(y / h * 9 + 5 * v) * v
        gauche = x < cx; loin = np.where(gauche, cx - x, x - cx) - w  # (à combien du bord du battant)
        # (un tissu se tasse en s'écartant)
        t = 1 + (0.7 * v if bord == 'tissu' else 0); sx = np.where(gauche, cx - loin * t / s, cx + loin * t / s)
    elif g == 'glisse':
        vers = q['vers']; k = 0.3 * v + 0.7 * v * v
        if vers == 'haut':
            d = k * (h * 1.16)
            if bord == 'tissu': d = d * (0.86 + 0.24 * np.cos((x / l - 0.5) * 2.4)) + 16 * e * np.sin(x / l * 7 + 6 * v) * min(1, 4 * v)
            loin = h - y - d; return _pose(X, x, cy + (y + d - cy) / s, cx, s, loin, ep)
        d = k * (l * 1.16)
        if bord == 'pierre': d = d + (bruit(l, h, 1, 5, 11) - 0.5) * 260 * e * min(1, 3 * v)
        else: d = d + q.get('pente', 0) * (y - cy) * min(1, 3 * v)
        loin = (l - x - d) if vers == 'gauche' else (x - d); sx = cx + ((x + d if vers == 'gauche' else x - d) - cx) / s
    elif g == 'tunnel':
        s = 1 + 5 * v ** 2; w = (v - 0.5) / 0.5; r = 0.05 * l * math.exp(3.9 * w) if w > 0 else 1e-3
        dx, dy = (x - cx) / r, (y - cy) / r; loin = np.where(dy < -0.35, np.hypot(dx, dy + 0.35) - 1, np.maximum(np.abs(dx) - 1, dy - 0.9))
        return _pose(X, cx + (x - cx) / s, cy + (y - cy) / s, cx, 1, loin * r, 0.06 * r)
    elif g == 'brume':
        s = 1 + 0.35 * v
        a = 1 - doux(v) if q.get('uni') else np.clip((bruit(l, h, 16, 2, 5) + 1 - 2 * v) * 2.4, 0, 1)
        im = cv2.remap(X, cx + (x - cx) / s, cy + (y - cy) / s, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return im, np.broadcast_to(np.float32(a), (h, l))
    return _pose(X, sx, cy + (y - cy) / s, None, 1, loin, ep)


def _pose(X, sx, sy, cx, s, loin, ep):
    if cx is not None and s != 1: sx = cx + (sx - cx) / s
    im = cv2.remap(X, np.float32(sx), np.float32(np.broadcast_to(sy, X.shape[:2])), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    # (la tranche : la même matière, dans l'ombre)
    im = im * np.where((loin >= 0) & (loin < ep), 0.55, 1.0).astype(np.float32)[:, :, None]
    return im, np.clip(loin + 0.5, 0, 1).astype(np.float32)


@lru_cache(1)
def bouffees():
    """Les bouffées du nuage : (x, y, rayon, distance au milieu) sur une image de 1 × 16/9, en désordre."""
    r = np.random.default_rng(12); L = [((i + 0.5 + r.uniform(-0.4, 0.4)) / 4, (j + 0.5 + r.uniform(-0.4, 0.4)) / 4.2, r.uniform(0.27, 0.37)) for i in range(4) for j in range(8)]
    r.shuffle(L); return [(x, y, a, min(1, math.hypot(x - 0.5, y - 1.0) / 1.0)) for x, y, a in L]


def nuage(l, h, p, f):
    """La vapeur à l'image f, faite de bouffées rondes comme celles du jeu : elles gonflent depuis le bassin, puis s'écartent depuis le milieu."""
    d, fin = fenetre(p); m = montee(p); t = min(1, (f - d + m + 1) / m); v = max(0, (f - d + 0.5) / (fin - d)); k = 3
    x, y = grille(l // k, h // k); x = x * k / l; y = y * k / l; A = np.zeros_like(x); C = np.zeros((*x.shape, 3), np.float32); clair, ombre = np.float32([253, 251, 247]), np.float32([222, 214, 206])
    for bx, by, r, loin in bouffees():
        a = min(1, max(0, (t - 0.55 * loin) / 0.4)) * min(1, max(0, 1 + 0.75 * loin - 1.75 * v))
        if a <= 0: continue
        z = 1 + 0.9 * v + 0.03 * max(0, f - d + m); q = r * (0.45 + 0.75 * a) * (1 + 0.5 * v); dx = x - 0.5 - (bx - 0.5) * z; dy = y - 1.0 - (by - 1.0) * z
        w = np.clip((1 - np.hypot(dx, dy) / q) * 2.4, 0, 1); w = doux(w) * min(1, 1.6 * a); u = np.clip(0.55 - 0.6 * dy / q, 0, 1)[:, :, None]
        C = C * (1 - w[:, :, None]) + (ombre + (clair - ombre) * u) * w[:, :, None]; A = A + (1 - A) * w
    C = C / np.maximum(A, 1e-3)[:, :, None]
    return cv2.resize(C, (l, h), interpolation=cv2.INTER_CUBIC), np.clip(cv2.resize(A, (l, h), interpolation=cv2.INTER_CUBIC), 0, 1)


def passer(p, X, f, N):
    """L'image f du film pendant le passage du plan p : sa matière X (sa dernière image) sur le lieu suivant N."""
    q = p['sortie']; d, fin = fenetre(p); n = fin - d; N = N.astype(np.float32); h, l = N.shape[:2]
    if q['genre'] == 'nuage':
        c, a = nuage(l, h, p, f)
        return np.clip(N * (1 - a[:, :, None]) + c * a[:, :, None], 0, 255).astype(np.uint8)
    X = X.astype(np.float32); somme = np.zeros_like(N)
    for j in range(POSES):
        im, a = matiere(q, X, min(1.0, (f - d + 0.45 + 0.5 * j / POSES) / n)); a = a[:, :, None]
        somme += N * (1 - a) + im * a
    return np.clip(somme / POSES, 0, 255).astype(np.uint8)


def couvrir(p, A, f):
    """Avant le passage : la vapeur qui monte (genre nuage)."""
    c, a = nuage(A.shape[1], A.shape[0], p, f)
    return np.clip(A * (1 - a[:, :, None]) + c * a[:, :, None], 0, 255).astype(np.uint8)
