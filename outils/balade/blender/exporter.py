# -*- coding: utf-8 -*-
"""De la sculpture au jeu : l'ombre des creux et la teinte de chaque sommet, puis un fichier compact. appelé par fabriquer.py"""
import sys, pickle, base64, zlib, numpy as np, importlib
nom, dossier, sortie = sys.argv[1:4]; O = importlib.import_module(nom); S = pickle.load(open(dossier + '/leger.pkl', 'rb')); ECH = getattr(O, 'ECHELLE', 1); PAS = .0005 * min(1, ECH * 2); V = O.V  # (ECHELLE : les ombres des creux, à la taille de la forme)
def normales(v, t):
    n = np.zeros_like(v); f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def ombre(v, n, base):
    o = np.zeros(len(v), np.float32)
    for h, p in ((.035, .20), (.09, .26), (.20, .26), (.42, .22)): h *= ECH; o += p * np.clip((h - O.scene(v + n * h, base)) / h, 0, 1.15)
    return np.clip(1 - .80 * o + .05 * np.clip(n[:, 1], 0, 1), .30, 1.05)
def morton(c):
    q = ((c - c.min(0)) / (np.ptp(c, 0).max() + 1e-9) * 1023).astype(np.uint64); m = np.zeros(len(c), np.uint64)
    for b in range(10):
        for k in range(3): m |= ((q[:, k] >> np.uint64(b)) & np.uint64(1)) << np.uint64(3 * b + k)
    return np.argsort(m, kind='stable')
def plans(a): a = a.astype(np.uint16); return (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()
zig = lambda d: np.where(d >= 0, 2 * d, -2 * d - 1)
tout, octets, total = [], b'', 0
for cle, (v, t) in S.items():
    if cle.replace('loin_', '') in O.CALOTTES:  # (des calottes ouvertes : vers l'avant)
        g = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); sens = g[:, 2].sum()
    else: sens = np.einsum('ij,ij->', v[t[:, 0]] - v.mean(0), np.cross(v[t[:, 1]] - v.mean(0), v[t[:, 2]] - v.mean(0)))
    if sens < 0 and cle.replace('loin_', '') not in getattr(O, 'TOURNEES', ()): t = t[:, ::-1]  # (TOURNEES : des taches déjà dans le bon sens)
    n = normales(v, t); base = cle.replace('loin_', ''); k = ombre(v, n, base); m = O.teinte(base, v, n, k)
    if base in O.CALOTTES: k = np.full(len(v), 1., np.float32)
    if base in getattr(O, 'FEU', ()): k = np.full(len(v), 1.05, np.float32)
    t = t[morton(v[t].mean(1))]; vu = {}; ordre = []
    I = np.empty(t.size, np.int64)
    for i, s in enumerate(t.ravel()):
        if s not in vu: vu[s] = len(ordre); ordre.append(s)
        I[i] = vu[s]
    haut = np.maximum.accumulate(np.r_[-1, I[:-1]]) + 1; codes = haut - I; q = np.round(v[ordre] / PAS).astype(np.int64); d = np.diff(q, axis=0, prepend=0)
    octets += plans(codes) + b''.join(plans(zig(d[:, a])) for a in range(3)) + np.round(np.clip(k[ordre], 0, 1.27) * 200).astype(np.uint8).tobytes() + np.round(np.clip(m[ordre], 0, 1) * 255).astype(np.uint8).tobytes()
    tout.append([cle, len(ordre), len(t)]); total += len(t)
js = f"// Fabriqué dans Blender (outils/balade/blender/{nom}.py) : ne pas modifier à la main. Une forme sculptée, lue par sculptures.js.\nexport default {{ pas: {PAS}, parts: {str([list(x) for x in tout]).replace(chr(39), chr(34))}, octets: '{base64.b64encode(octets).decode()}' }};\n"
open(sortie, 'w', encoding='utf-8', newline='\n').write(js); print(total, 'triangles,', len(js) // 1024, 'Ko, compressé', len(zlib.compress(js.encode(), 9)) // 1024, 'Ko')
