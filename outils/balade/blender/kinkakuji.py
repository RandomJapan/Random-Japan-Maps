# -*- coding: utf-8 -*-
"""Les pierres du jardin du Pavillon d'or (2026-12-26) : la pierre debout (立石), la pierre couchée (伏石) et le coussin de mousse. Rayon : à peu près 1 ; le sol à y = 0, le pied dessous.
Des volumes ronds, coupés de quelques pans doux : une seule peau. kinkakuji.js les tourne et les étire. Pour les refaire : fabriquer.py kinkakuji."""
import numpy as np
from sculpture import *
G = {}
def pan(d, P, n, c, k):
    """Taille d par un pan : ce qui passe c dans la direction n s'en va, l'arête adoucie sur k."""
    n = V(*n); n = n / np.linalg.norm(n); return -fondre(-d, -(P @ n - c), k)
def grain(P, a, s):  # (de larges creux, jamais de petites bosses : on les verrait trembler de loin)
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; return a * (np.sin(x * 3.1 + s) * np.cos(z * 2.7 - s) + .6 * np.sin(y * 4.3 + x * 1.9 + s * 2))
def dresse(P):  # haute, un peu penchée, une épaule à droite, le dos en pente
    q = P.copy(); q[..., 0] = P[..., 0] - .16 * P[..., 1]
    d = ovale(q, (0, .55, 0), (.70, 1.22, .60)); d = fondre(d, ovale(q, (.42, .22, .10), (.52, .72, .50)), .16); d = fondre(d, ovale(q, (-.34, -.02, .22), (.50, .46, .46)), .14)
    for n, c in (((.25, 1, .18), 1.46), ((-1, .30, .25), .66), ((.45, .25, 1), .74), ((-.35, .1, 1), .66), ((1, .62, -.1), 1.06), ((.2, .35, -1), .66), ((-.8, .2, -.9), .66)): d = pan(d, q, n, c, .07)
    return np.maximum(d + grain(P, .030, .7), -.42 - P[..., 1])
def couche(P):  # longue et basse, deux marches, le bout levé
    q = P.copy(); q[..., 1] = P[..., 1] - .10 * P[..., 0]
    d = ovale(q, (.25, .10, 0), (1.12, .58, .62)); d = fondre(d, ovale(q, (-.62, .0, .10), (.68, .44, .56)), .12); d = fondre(d, ovale(q, (.45, -.05, .38), (.55, .36, .40)), .10)
    for n, c in (((-.1, 1, .06), .50), ((-.42, 1, .3), .60), ((.1, .22, 1), .60), ((-.6, .25, .8), .76), ((1, .28, .25), 1.16), ((.1, .3, -1), .52), ((-1, .35, -.2), 1.14)): d = pan(d, q, n, c, .06)
    return np.maximum(d + grain(P, .026, 2.1), -.34 - P[..., 1])
def coussin(P):  # un tapis de mousse : trois bosses fondues, le bord qui rentre sous le sol
    d = ovale(P, (-.30, -.10, .05), (.82, .52, .70)); d = fondre(d, ovale(P, (.52, -.12, -.18), (.60, .42, .54)), .20); d = fondre(d, ovale(P, (.18, -.12, .52), (.52, .36, .42)), .18)
    return np.maximum(d + grain(P, .018, 1.3), -.20 - P[..., 1])
G['dresse'] = dict(m=peau(dresse, (-1.5, -.6, -1.2), (1.6, 2.1, 1.3), .035, True), n=230)
G['couche'] = dict(m=peau(couche, (-1.8, -.5, -1.0), (1.8, 1.1, 1.2), .035, True), n=210)
G['coussin'] = dict(m=peau(coussin, (-1.5, -.35, -1.1), (1.5, .7, 1.3), .035, True), n=120)
def scene(P, base=None):  # l'ombre des creux : la forme elle-même, et le sol à son pied
    return np.minimum(globals()[base](P), P[..., 1] + .10) if base in G else P[..., 1] + 9
def teinte(nom, v, n, k):
    """La mousse (1) : sur ce qui regarde le ciel, un peu au pied ; rien sur les faces."""
    x, y, z = v.T
    if nom == 'coussin': return np.clip(.35 + 1.1 * y + .2 * np.sin(x * 3 + z * 2), 0, 1).astype(np.float32)
    o = np.clip((n[:, 1] - .62) / .22, 0, 1) * np.clip(.55 + .75 * np.sin(x * 2.6 + 1.1) * np.cos(z * 2.2 - .4) + .3, 0, 1)
    o = np.maximum(o, np.clip((.14 - y) / .16, 0, 1) * (.65 + .35 * np.sin(x * 4 + z * 3)))
    return np.clip(o, 0, 1).astype(np.float32)
# (l'aperçu de Blender seulement ; les couleurs du jeu sont dans kinkakuji.js) ; de loin : combien de triangles
COULEURS = dict(dresse='9a9283', couche='a39b8b', coussin='6f8f3b'); LOIN = dict(dresse=44, couche=40, coussin=26); CALOTTES = (); MIETTES = {}; LISSER = dict(dresse=3, couche=3, coussin=3)
DECALE = dict(dresse=-2.2, couche=0.6, coussin=3.4)
VUES = (('face', (.6, 2.2, 9), (.6, .4, 0), 62), ('34', (5.6, 3.4, 7), (.6, .4, 0), 62), ('dos', (-3.4, 2.8, -8), (.6, .4, 0), 62), ('dresse', (-3.6, 1.6, 4.2), (-2.2, .6, 0), 60), ('couche', (1.8, 1.7, 4.2), (.6, .3, 0), 60), ('coussin', (4.4, 1.6, 3.6), (3.4, .2, 0), 60))
