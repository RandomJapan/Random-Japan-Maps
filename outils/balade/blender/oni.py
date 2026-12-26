# -*- coding: utf-8 -*-
"""Le grand démon rouge de Beppu (かまど地獄), assis sur son chaudron (2026-12-26). Repère : le sol à y = 0, il regarde vers +z ; le siège (le couvercle) à SIEGE.
Chaque pièce : { m : la peau (sculpture.py, peau), n : combien de triangles de près }. Pour le refaire : fabriquer.py oni."""
import numpy as np
from sculpture import *
SIEGE = 2.17; S = V(0, SIEGE, 0); G = {}
# ---- les articulations (droite du démon : x < 0, à gauche pour qui le regarde)
EPAULE = [(-.78, 1.30, -.02), (.78, 1.28, -.02)]; COUDE = [(-1.27, 1.42, .14), (1.17, .80, .20)]; POING = [(-1.17, 1.98, .42), (.84, .655, .74)]
AXE = (V(-1.13, 1.93, .60), V(-1.36, 3.86, .30)); DIR = (AXE[1] - AXE[0]) / np.linalg.norm(AXE[1] - AXE[0])
sur = lambda t: AXE[0] + DIR * t
GENOU = [(-.66, .30, .98), (.66, .30, .98)]; CHEVILLE = [(-.73, -.86, 1.14), (.73, -.86, 1.14)]
def bouche(q):  # un grand rire : les coins remontent
    r = q.copy(); r[..., 1] = q[..., 1] - 0.95 * q[..., 0] ** 2; return r
def membres(q):
    d = np.full(q.shape[:-1], 9., np.float32)
    for i, s in enumerate((-1, 1)):
        h = (s * .30, .27, .05)
        j = boudin(q, h, GENOU[i], .35, .255); j = fondre(j, ovale(q, (s * .47, .40, .52), (.25, .19, .40)), .1); j = fondre(j, ovale(q, (s * .665, .36, 1.06), (.17, .16, .13)), .06)
        m = boudin(q, GENOU[i], CHEVILLE[i], .225, .13); m = fondre(m, ovale(q, (s * .70, -.16, 1.0), (.205, .36, .21)), .09)
        j = fondre(j, m, .08)
        p = ovale(q, (s * .76, -.97, 1.34), (.185, .15, .32)); p = fondre(p, ovale(q, (s * .735, -.96, 1.10), (.14, .15, .15)), .08); j = fondre(j, p, .09)
        for k in range(5): x = s * (.625 + .068 * k); r = (.088, .068, .063, .058, .052)[k]; z = (1.62, 1.645, 1.63, 1.60, 1.555)[k]; j = fondre(j, boudin(q, (x, -.97, z - .13), (x, -1.0, z), r * .95, r), .022)
        d = np.minimum(d, j)
    for i, s in enumerate((-1, 1)):
        e, c, w = map(lambda a: V(*a), (EPAULE[i], COUDE[i], POING[i]))
        b = boudin(q, e, c, .22, .165); b = fondre(b, ovale(q, (e + c) / 2 + V(0, .06, .06) * (1 if i == 0 else .6), (.20, .175, .17)), .09)
        a = boudin(q, c, w, .165, .115); a = fondre(a, ovale(q, c + (w - c) * .33, (.175, .19, .17)), .08)
        d = fondre(d, fondre(b, a, .06), .02 if i else .02)
    return d
def main_droite(q):
    c = sur(.27); u = V(0, 0, 1) - DIR * DIR[2]; u /= np.linalg.norm(u); w = np.cross(DIR, u)
    m = ovale(q, c - u * .085, (.12, .175, .105)); m = fondre(m, boudin(q, POING[0], tuple(c - u * .1), .115, .13), .06)
    for k in range(4):
        o = c + DIR * (.135 - .09 * k); R = .115; pts = [(o + (np.cos(t) * u + np.sin(t) * w) * (R + e), r) for t, e, r in ((-2.5, .0, .046), (-1.75, .012, .053), (-1.0, .018, .050), (-.2, .014, .052), (.6, .010, .048), (1.35, .0, .040))]; m = fondre(m, chaine(q, pts, .012), .011)
    pts = [(c + DIR * .02 + (np.cos(t) * u + np.sin(t) * w) * R + DIR * h, r) for t, R, h, r in ((2.5, .13, -.04, .07), (1.75, .15, .08, .066), (.95, .165, .15, .055))]
    return fondre(m, chaine(q, pts, .02), .025)
def main_gauche(q):
    m = ovale(q, (.71, .625, .93), (.165, .095, .18)); m = fondre(m, boudin(q, POING[1], (.75, .63, .88), .115, .105), .07)
    for k in range(4): x = .585 + .086 * k; r = .050 if k < 3 else .044; m = fondre(m, chaine(q, [((x, .625, 1.00), r * .95), ((x - .004, .600, 1.15), r * 1.08), ((x - .008, .48, 1.255), r), ((x - .01, .365, 1.262), r * .8)], .012), .011)
    return fondre(m, chaine(q, [((.60, .60, .84), .062), ((.485, .555, .95), .058), ((.435, .475, 1.05), .046)], .02), .03)
def tete(q):
    d = ovale(q, (0, 2.17, .10), (.50, .46, .46)); d = fondre(d, ovale(q, (0, 1.88, .24), (.49, .31, .36)), .12)
    for s in (-1, 1):
        d = fondre(d, ovale(q, (s * .31, 2.03, .40), (.17, .13, .13)), .07)
        d = creuser(d, ovale(q, (s * .20, 2.205, .60), (.135, .095, .12)), .05)
        d = fondre(d, chaine(q, [((s * .055, 2.235, .60), .072), ((s * .20, 2.325, .585), .082), ((s * .39, 2.41, .42), .06)], .03), .04)
        o = q.copy(); o[..., 2] = (q[..., 2] - .06) * 1.9 + .06
        d = fondre(d, chaine(o, [((s * .44, 2.05, .08), .15), ((s * .62, 2.15, .04), .12), ((s * .84, 2.30, -.02), .025)], .04), .04)
        d = creuser(d, ovale(q, (s * .60, 2.13, .13), (.10, .055, .05)), .03)
    d = fondre(d, ovale(q, (0, 2.10, .58), (.075, .13, .10)), .05); d = fondre(d, ovale(q, (0, 2.045, .67), (.10, .085, .10)), .04)
    for s in (-1, 1): d = fondre(d, ovale(q, (s * .105, 2.02, .60), (.078, .062, .08)), .03); d = creuser(d, ovale(q, (s * .055, 1.985, .70), (.032, .03, .045)), .015)
    for s in (-1, 1):
        c = V(s * .195, 2.19, .505); n = V(-s * .42, .84, .22); n /= np.linalg.norm(n); e = q - c; d = fondre(d, np.maximum(np.linalg.norm(e, axis=-1) - .138, .052 - e @ n), .022)
        n = V(s * .10, -.95, .12); n /= np.linalg.norm(n); d = fondre(d, np.maximum(np.linalg.norm(e, axis=-1) - .134, .082 - e @ n), .02)
    b = bouche(q); d = fondre(d, ovale(b, (0, 1.79, .46), (.41, .225, .17)), .06); d = fondre(d, ovale(q, (0, 1.545, .45), (.20, .13, .15)), .10)
    d = creuser(d, ovale(b, (0, 1.79, .68), (.335, .145, .27)), .03)
    levre = [((.345 * np.cos(t), 1.79 + .155 * np.sin(t), .435 + .175 * np.sqrt(max(0, 1 - (.345 * np.cos(t) / .43) ** 2))), .027 if np.sin(t) > 0 else .034) for t in np.linspace(0, 2 * np.pi, 19)]
    return fondre(d, chaine(b, levre, .01), .028)
def corps(P):
    q = P - S
    d = ovale(q, (0, .30, 0), (.64, .36, .50)); d = fondre(d, ovale(q, (0, .68, .16), (.665, .50, .55)), .16); d = fondre(d, ovale(q, (0, 1.14, .0), (.70, .42, .43)), .18)
    for s in (-1, 1):
        d = fondre(d, ovale(q, (s * .29, 1.20, .27), (.31, .20, .215)), .05)
        d = fondre(d, boudin(q, (s * .60, 1.36, -.08), (s * .12, 1.64, -.02), .15, .22), .12)
        d = fondre(d, ovale(q, (s * .76, 1.31, -.02), (.27, .27, .26)), .10)
    d = fondre(d, boudin(q, (0, 1.35, -.02), (0, 1.75, .08), .31, .30), .12)
    d = fondre(d, membres(q), .07); d = fondre(d, tete(q), .06)
    d = np.minimum(d, 9); d = fondre(d, main_droite(q), .03); d = fondre(d, main_gauche(q), .018)
    d = creuser(d, ovale(q, (0, .60, .715), (.045, .055, .05)), .04)
    return np.maximum(d, -1.07 - q[..., 1])  # la plante des pieds, à plat sur la pierre
G['peau'] = dict(m=peau(corps, (-1.85, 1.0, -.75), (1.55, 5.0, 1.85), .0135, True), n=6000, f='corps')
# ---- le pagne en peau de tigre : la peau, épaissie, autour des hanches et du haut des cuisses, le bas en dents molles
def dessous(P):  # le corps, l'étoffe tendue entre les cuisses
    q = P - S; return fondre(corps(P) - .036, ovale(q, (0, .22, .40), (.36, .20, .34)), .10)
def pagne(P):
    q = P - S; x, y, z = q[..., 0], q[..., 1], q[..., 2]; ourlet = .735 + .022 * np.sin(x * 21 + 1) + .016 * np.sin(y * 27) - .10 * np.clip(.3 - np.abs(x), 0, .3)
    d = np.maximum(dessous(P), y - (.60 - .08 * np.clip(z, 0, 1))); d = np.maximum(d, z - ourlet); d = np.maximum(d, np.abs(x) - 1.02); return np.maximum(d, -.03 - y)
G['pagne'] = dict(m=peau(pagne, (-1.2, 2.0, -.8), (1.2, 3.0, 1.05), .017, True), n=1300)
def rayures(P):  # des virgules noires, à peine en relief, prises dans l'étoffe
    q = P - S; x, y, z = q[..., 0], q[..., 1], q[..., 2]; f = (z * .95 + y * .95 + .045 * np.sin(x * 6 + 1) + .02 * np.sin(x * 15)) / .165; k = np.floor(f); e = np.abs(f - k - .5) * .165
    l = .040 * np.sin(x * 7.4 + (y - z) * 8.5 + k * 2.4) + .004; return np.maximum(np.maximum(pagne(P) - .007, (e - l) * .7), np.maximum(np.maximum(.07 - y, np.abs(y - .30) - .24), np.minimum(.24 - np.abs(x), z - .30) * .7))
G['rayures'] = dict(m=peau(rayures, (-1.2, 2.0, -.8), (1.2, 3.0, 1.05), .0125), n=1250)
def ceinture(P):
    q = P - S; x, y, z = q[..., 0], q[..., 1], q[..., 2]; haut = .625 - .07 * np.clip(z, 0, 1); t = ovale(q, (0, .30, 0), (.64, .36, .50)); t = fondre(t, ovale(q, (0, .68, .16), (.665, .50, .55)), .16)
    d = np.maximum(t - .062 - .006 * np.sin(y * 95), np.abs(y - haut + .007 * np.sin(x * 11)) - .050)
    n = np.minimum(ovale(q, (0, .555, .775), (.095, .078, .075)), np.minimum(chaine(q, [((.02, .54, .78), .05), ((.13, .41, .81), .045), ((.17, .25, .80), .03)], .02), chaine(q, [((-.02, .54, .78), .05), ((-.11, .39, .81), .045), ((-.12, .20, .80), .03)], .02))); return fondre(d, n, .025)
G['ceinture'] = dict(m=peau(ceinture, (-1.05, 2.25, -.85), (1.05, 2.95, 1.05), .0145, True), n=560)
# ---- les bracelets d'or : la même peau, épaissie, sur une courte longueur du membre
def anneaux(P):
    q = P - S; d = np.full(q.shape[:-1], 9., np.float32); c = corps(P) - .030
    for a, b, f, e in ((COUDE[0], POING[0], .78, .052), (COUDE[1], POING[1], .72, .052), (GENOU[0], CHEVILLE[0], .86, .060), (GENOU[1], CHEVILLE[1], .86, .060), (EPAULE[0], COUDE[0], .66, .045)):
        a, b = V(*a), V(*b); L = np.linalg.norm(b - a); u = (b - a) / L; t = (q - a) @ u - f * L; r = np.linalg.norm(q - a - ((q - a) @ u)[..., None] * u, axis=-1)
        d = np.minimum(d, np.maximum(np.maximum(c + .010 * (np.abs(t) / e) ** 4, np.abs(t) - e), r - .27))
    return d
G['or_'] = dict(m=peau(anneaux, (-1.65, 1.1, -.4), (1.45, 4.4, 1.6), .0135), n=900)
# ---- la chevelure : une seule masse de grosses boucles, prise sur le crâne
def meches():
    M = []; N = 58
    for i in range(N):
        y = 1 - 1.72 * (i + .5) / N; r = np.sqrt(max(0, 1 - y * y)); a = i * 2.39996; v = V(np.cos(a) * r, y, np.sin(a) * r)
        if v[2] > .62 - .5 * max(0, y - .35) or (v[2] > .18 and v[1] < .50): continue
        c = V(0, 2.22, .02) + v * V(.47, .43, .42); f = V(v[0] * .55, .22 + .35 * max(0, y), -.75); f = f - v * (f @ v) * .55; f /= np.linalg.norm(f); w = np.cross(v, f); g = .05 * np.sin(i * 1.9); l = .37 + .10 * np.sin(i * 2.7) - .10 * max(0, v[2])
        M.append([(c - f * .05, .125), (c + f * l * .38 + v * .085 + w * g, .110), (c + f * l * .75 + v * .09 + w * g * 1.6 - V(0, .03, 0), .068), (c + f * l * 1.10 + v * .13 + w * g * 1.2 - V(0, .05, 0), .010)])
    for x in (-.30, -.15, 0, .15, .30): M.append([(V(x, 2.52 - .55 * x * x, .27 - .5 * x * x), .085), (V(x * 1.1, 2.66 - .6 * x * x, .20 - .5 * x * x), .08), (V(x * 1.2, 2.74 - .6 * x * x, .06 - .4 * x * x), .05), (V(x * 1.25, 2.80 - .6 * x * x, -.06), .010)])
    for s in (-1, 1): M.append([(V(s * .45, 2.36, .17), .10), (V(s * .485, 2.18, .19), .072), (V(s * .475, 2.02, .235), .046), (V(s * .455, 1.90, .285), .010)])
    return M
MECHES = meches()
def cheveux(P):
    q = P - S; d = ovale(q, (0, 2.24, -.03), (.505, .455, .43)); av = q[..., 2] - (.27 - .55 * q[..., 0] ** 2); d = np.maximum(d, np.where(q[..., 1] < 2.5, av, av - (q[..., 1] - 2.5) * .2))
    for m in MECHES: d = fondre(d, chaine(q, m, .03), .022)
    return d
G['cheveux'] = dict(m=peau(cheveux, (-1.0, 3.6, -1.05), (1.0, 5.35, .75), .0165, True), n=1900)
def cornes(P):
    q = P - S; d = np.full(q.shape[:-1], 9., np.float32)
    for s in (-1, 1):
        pts = [((s * .20, 2.52, .24), .105), ((s * .27, 2.72, .27), .09), ((s * .33, 2.90, .25), .066), ((s * .345, 3.06, .19), .04), ((s * .32, 3.19, .11), .010)]; e = chaine(q, pts, .02); d = np.minimum(d, e + .010 * (.5 + .5 * np.cos((q[..., 1] - 2.5) * 78)) * np.clip((3.06 - q[..., 1]) * 5, 0, 1))
    return d
G['cornes'] = dict(m=peau(cornes, (-.6, 4.5, -.1), (.6, 5.5, .6), .0125), n=460)
def sourcils(P):  # deux flammes
    q = P - S; d = np.full(q.shape[:-1], 9., np.float32)
    for s in (-1, 1):
        e = chaine(q, [((s * .075, 2.275, .650), .030), ((s * .19, 2.375, .650), .050), ((s * .32, 2.455, .565), .046), ((s * .43, 2.535, .45), .028), ((s * .50, 2.63, .36), .006)], .03)
        e = fondre(e, chaine(q, [((s * .24, 2.41, .635), .040), ((s * .33, 2.52, .585), .026), ((s * .385, 2.60, .53), .006)], .02), .02); d = np.minimum(d, e)
    return d
G['sourcils'] = dict(m=peau(sourcils, (-.65, 4.3, .2), (.65, 4.95, .85), .0095), n=360)
# ---- la gueule : le fond, la langue ; les dents du haut, les crocs du bas, plantés dans la mâchoire
def fond(P): b = bouche(P - S); return ovale(b, (0, 1.79, .47), (.35, .165, .12))
G['gueule'] = dict(m=peau(fond, (-.5, 3.6, .25), (.5, 4.4, .85), .02), n=170)
def langue(P): b = bouche(P - S); return ovale(b, (0, 1.695, .575), (.155, .052, .10)) + .012 * np.exp(-(b[..., 0] / .02) ** 2)
G['langue'] = dict(m=peau(langue, (-.3, 3.7, .4), (.3, 4.1, .9), .014), n=130)
def dents(P):  # plantées dans la gencive ; les deux crocs du bas sortent de la mâchoire et passent devant la lèvre du haut
    b = bouche(P - S); d = np.full(b.shape[:-1], 9., np.float32); z = lambda x: .588 - .95 * x * x
    for k in range(-2, 3): x = k * .071; d = np.minimum(d, ovale(b, (x, 1.905, z(x)), (.0365, .066, .030)))
    for k in range(-2, 3): x = k * .066; d = np.minimum(d, ovale(b, (x, 1.655, z(x) - .012), (.034, .050, .028)))
    for s in (-1, 1):
        d = np.minimum(d, chaine(b, [((s * .196, 1.900, .515), .034), ((s * .194, 1.855, .550), .033), ((s * .188, 1.765, .575), .006)], .01))
        d = np.minimum(d, chaine(b, [((s * .238, 1.690, .470), .040), ((s * .250, 1.755, .560), .044), ((s * .268, 1.850, .618), .032), ((s * .284, 1.955, .636), .006)], .015))
    return d
G['dents'] = dict(m=peau(dents, (-.45, 3.65, .3), (.45, 4.45, .85), .0085), n=700)
def ongles(P):
    q = P - S; d = np.full(q.shape[:-1], 9., np.float32)
    for s in (-1, 1):
        for k in range(5): x = s * (.625 + .068 * k); r = (.088, .068, .063, .058, .052)[k]; z = (1.62, 1.645, 1.63, 1.60, 1.555)[k]; d = np.minimum(d, ovale(q, (x, -.975, z + r * .62), (r * .62, r * .55, r * .72)))
    for k in range(4): x = .575 + .086 * k; d = np.minimum(d, ovale(q, (x, .355, 1.287), (.032, .045, .03)))
    return d
G['ongles'] = dict(m=peau(ongles, (-1.1, 1.0, 1.0), (1.1, 2.7, 1.9), .0125), n=400)
# ---- les yeux : un globe, l'iris doré et la pupille en calottes qui suivent sa courbe
for nom, a0, a1, R in (('oeil', .70, 1.75, .118), ('iris', .33, .72, .1195), ('pupille', 0, .34, .121), ('eclat', 0, .13, .1235)):
    vs, ts, o = [], [], 0
    for s in (-1, 1):
        c = V(s * .195, 2.19, .505) + S; av = V(-s * .10, -.08, 1) + (V(-.30, .30, 0) if nom == 'eclat' else 0); av /= np.linalg.norm(av); u = np.cross(V(0, 1, 0), av); u /= np.linalg.norm(u); w = np.cross(av, u); m, n = (3, 14) if nom == 'oeil' else (1, 7 if nom == 'eclat' else 14)
        for j in range(m + 1):
            t = a0 + (a1 - a0) * j / m
            for i in range(n): p = 2 * np.pi * i / n; vs.append(c + R * (np.cos(t) * av + np.sin(t) * (np.cos(p) * u + np.sin(p) * w)))
        for j in range(m):
            for i in range(n): a, b, e, f = o + j * n + i, o + j * n + (i + 1) % n, o + (j + 1) * n + i, o + (j + 1) * n + (i + 1) % n; ts += [[a, e, b], [b, e, f]]
        o += (m + 1) * n
    G[nom] = dict(m=(np.array(vs, np.float32), np.array(ts)), n=0)
# ---- la massue de fer : un fût à huit pans qui s'élargit, ses bagues, ses clous à quatre faces pris dans les pans, la poignée lacée
def repere_massue(v): u = np.cross(DIR, V(0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(u, DIR); return (AXE[0] + S + v[:, 1:2] * DIR + v[:, 0:1] * u + v[:, 2:3] * -w)
L = float(np.linalg.norm(AXE[1] - AXE[0])); rf = lambda y: .115 + (.215 - .115) * np.clip((y - .62) / (L - .62), 0, 1)
v, t = tour([(0, .60), (.135, .60), (.150, .63), (.150, .68), (rf(.70), .70), (rf(L * .985), L * .985), (.235, L * .985), (.24, L), (.225, L + .05), (.12, L + .09), (0, L + .10)], 16); 
v8 = v.copy(); a = np.arctan2(v[:, 0], v[:, 2]); r = np.hypot(v[:, 0], v[:, 2]); p8 = np.pi / 8; k = np.cos(p8) / np.cos((a + 10 * np.pi) % (2 * p8) - p8); m = (v[:, 1] > .69) & (v[:, 1] < L * .99) & (r < .23); v8[m, 0] *= k[m]; v8[m, 2] *= k[m]
vs, ts = [v8], [t]; o = len(v8)
for j in range(6):
    y = .86 + (L - 1.0) * j / 5.6; 
    for i in range(8):
        a = (i + (.5 if False else 0)) * np.pi / 4 + np.pi / 8 * 0; R = rf(y) * .955; n_ = V(np.sin(a), 0, np.cos(a)); tg = V(np.cos(a), 0, -np.sin(a)); e = .036 + .016 * (y / L)
        c = V(0, y, 0) + n_ * (R - .02); q = [c + (tg * sx + V(0, 1, 0) * sy) * e for sx, sy in ((-1, 0), (0, -1), (1, 0), (0, 1))]; vs.append(np.array(q + [c + n_ * (e * 1.05 + .02)], np.float32)); ts.append(np.array([[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]) + o); o += 5
G['massue'] = dict(m=(repere_massue(np.concatenate(vs)), np.concatenate(ts)), n=0)
pr = [(0, -.06), (.085, -.06), (.10, -.03), (.085, .01)]; y = .01
while y < .60: pr += [(.066, y + .012), (.074, y + .035), (.066, y + .058)]; y += .058
v, t = tour(pr + [(.066, .64)], 8); G['poignee'] = dict(m=(repere_massue(v), t), n=0)
# ---- le chaudron de fonte, sa lèvre épaisse ; ses deux anses, prises dans la panse ; le couvercle de bois
G['chaudron'] = dict(m=tour([(.55, .90), (.80, 1.0), (.97, 1.16), (1.08, 1.38), (1.125, 1.62), (1.10, 1.82), (1.035, 1.94), (1.02, 1.99), (1.06, 2.03), (1.13, 2.06), (1.155, 2.10), (1.13, 2.145), (1.05, 2.15), (1.0, 2.11)], 30), n=0)
ANSE = [((1.02 + .34 * np.sin(np.pi * k / 10), 1.60 + .13 * np.sin(np.pi * k / 10), -.25 * np.cos(np.pi * k / 10)), .058 + .034 * abs(1 - k / 5) ** 3) for k in range(11)]
def anses(P):
    q = P.copy(); q[..., 0] = np.abs(q[..., 0]); return chaine(q, ANSE, .02)
G['anses'] = dict(m=peau(anses, (-1.6, 1.3, -.5), (1.6, 2.1, .5), .015), n=560)
def couvercle(P):
    r = np.hypot(P[..., 0], P[..., 2]); d = np.maximum(r - 1.025, np.abs(P[..., 1] - 2.125) - .05) - .012; g = np.abs((P[..., 0] + 10.13) % .26 - .13); return d + .02 * np.clip(1 - g / .014, 0, 1) * (P[..., 1] > 2.12)
G['couvercle'] = dict(m=peau(couvercle, (-1.15, 2.0, -1.15), (1.15, 2.3, 1.15), .024), n=520)
# ---- le fourneau : de grosses pierres jointes, un arc devant, la braise au fond
def pierres(P, relief=True):
    r = np.hypot(P[..., 0], P[..., 2]); y = P[..., 1]; a = np.arctan2(P[..., 0], P[..., 2]); R = 1.80 - .07 * y; d = np.maximum(r - R, np.abs(y - .37) - .73) ; d = np.where((r - R > -.08) & (np.abs(y - .37) > .65), np.hypot(np.maximum(r - R + .08, 0), np.maximum(np.abs(y - .37) - .65, 0)) - .08, d)
    if relief:
        rang = np.floor((y + .36) / .365); f = (y + .36) / .365 - rang; h = np.minimum(f, 1 - f) * .365; b = (a / (2 * np.pi) + .5) * 13 + rang * .5 + .25 * np.sin(rang * 5); g = b - np.floor(b); l = np.minimum(g, 1 - g) * 2 * np.pi * R / 13
        e = np.minimum(h, l); id_ = np.floor(b) * 7.3 + rang * 13.1; d = d + .055 * np.exp(-(e / .032) ** 2) * (r > 1.2) + .03 * np.sin(id_ * 2.1) * (r > 1.45)
    c = np.maximum(np.where(y > .36, np.hypot(P[..., 0], y - .36) - .40, np.abs(P[..., 0]) - .40), .95 - P[..., 2]); c = np.maximum(c, .02 - y); return creuser(d, c, .05)
G['fourneau'] = dict(m=peau(pierres, (-1.98, -.45, -1.98), (1.98, 1.25, 1.98), .032), n=1900)
def braise(P): q = P.copy(); return np.maximum(ovale(q, (0, .02, 1.12), (.42, .27, .44)) + .035 * np.sin(q[..., 0] * 24) * np.sin(q[..., 2] * 21 + 1), -.1 - q[..., 1])
G['braise'] = dict(m=peau(braise, (-.6, -.25, .5), (.6, .5, 1.8), .025), n=230)
# ---- l'ombre des creux et la teinte, lues dans les volumes eux-mêmes
def scene(P, base=None):  # tout ce qui fait de l'ombre
    r = np.hypot(P[..., 0], P[..., 2]); d = np.minimum(corps(P), pierres(P))
    d = np.minimum(d, np.minimum(np.maximum(r - 1.10, np.abs(P[..., 1] - 1.56) - .50), np.maximum(r - 1.025, np.abs(P[..., 1] - 2.12) - .05)))
    if (P[..., 1] > 3.4).any(): d = np.minimum(d, cheveux(P))
    b = P[..., 1]; return np.minimum(d, pagne(P)) if ((b > 1.9) & (b < 3.2)).any() else d
def teinte(nom, v, n, k):
    """De la première couleur (0) à la seconde (1), sommet par sommet."""
    x, y, z = v.T; q = y - SIEGE; o = np.zeros(len(v), np.float32)
    if nom == 'peau':  # plus sombre dans les creux, au bout des membres et des oreilles
        o = np.clip((.92 - k) * 1.5, 0, .8) + .45 * np.clip((-.72 - q) / .3, 0, 1) + .35 * np.clip((np.abs(x) - .62) / .2, 0, 1) * (q > 1.85) * (np.abs(x) < .95) + .5 * np.exp(-((x / .13) ** 2 + ((q - 2.045) / .11) ** 2 + ((z - .70) / .10) ** 2))
    elif nom == 'cornes': o = np.clip(1 - (q - 2.52) / .42, 0, 1) * .8 + .35 * np.clip((q - 3.02) / .17, 0, 1)
    elif nom == 'cheveux': r = np.linalg.norm((v - S - V(0, 2.24, .02)) / V(.50, .46, .45), axis=1); o = np.clip((r - 1.12) / .55, 0, 1)
    elif nom == 'pagne': o = np.clip((.95 - k) * 1.3, 0, .7)
    elif nom == 'dents': o = np.clip((1.93 - (q - .95 * x * x)) * 2, 0, 0) + np.clip(np.abs((q - .95 * x * x) - 1.80) / .14 - .55, 0, 1) * .6
    elif nom == 'chaudron': o = np.clip((1.45 - y) / .5, 0, 1)
    elif nom == 'couvercle': o = .5 + .5 * np.sin(np.floor((x + 10.13) / .26) * 2.4); o = np.where(y < 2.13, 1, o * .7)
    elif nom == 'fourneau':
        r = np.hypot(x, z); a = np.arctan2(x, z); g = np.floor((y + .36) / .365); b = np.floor((a / (2 * np.pi) + .5) * 13 + g * .5 + .25 * np.sin(g * 5)); o = .32 + .32 * np.sin((b * 7.3 + g * 13.1) * 2.1); o = np.where((z > .9) & (np.abs(x) < .46) & (y < .82), 1, o)
    elif nom == 'braise': o = .5 + .5 * np.sin(x * 24) * np.sin(z * 21 + 1)
    return np.clip(o, 0, 1).astype(np.float32)
# les couleurs (l'aperçu de Blender seulement : celles du jeu sont dans beppu.js) et ce qui reste de loin : combien de triangles
COULEURS = dict(peau='d9482f', pagne='e8a42a', rayures='2b2024', ceinture='8a5a2c', or_='e9b93c', cheveux='2b2024', cornes='f0e2bd', sourcils='2b2024', gueule='4a1216', langue='d2605a', dents='fbf6ea', ongles='f2dcae', oeil='fff3cf', iris='e8a21c', pupille='1c1216', eclat='ffffff', massue='4d4a50', poignee='7a4a2a', chaudron='3e3a38', anses='4a4643', couvercle='b98a58', fourneau='9a9184', braise='ff7a2a')
LOIN = dict(peau=1000, pagne=240, ceinture=80, or_=170, cheveux=300, cornes=90, sourcils=60, gueule=50, dents=160, oeil=80, iris=28, pupille=28, massue=190, poignee=90, chaudron=300, anses=90, couvercle=110, fourneau=480, braise=50)
FEU = ('braise',)  # ce qui brûle : aucune ombre non plus
CALOTTES = ('oeil', 'iris', 'pupille', 'eclat')  # des calottes ouvertes, tournées vers l'avant ; aucune ombre dans les creux
MIETTES = dict(rayures=700)  # les morceaux plus petits (en sommets, avant l'allègement) s'enlèvent
LISSER = dict(peau=2, fourneau=2, cheveux=2, rayures=2)  # combien de passes (1 sinon)
def finesse(x, y, z):  # la peau : 1, on allège à plein ; près de 0, on garde les détails (le visage, les mains, les pieds)
    h = y - SIEGE
    if h > 1.5 and z > .05 and abs(x) < .55: return .06
    if h > 1.5 and abs(x) < .95: return .35
    if x < -.95 and 1.9 < h < 2.6 or .3 < x < 1 and .3 < h < .75 and z > .7: return .10
    return .45 if h < -.8 else 1.
VUES = (('face', (0, 3.0, 9), (-.1, 2.75, 0), 60), ('34', (5.6, 3.6, 7), (-.1, 2.75, 0), 60), ('cote', (9, 3.0, .6), (0, 2.75, .1), 60), ('dos', (-3.4, 3.4, -8), (-.1, 2.75, 0), 60), ('visage', (.9, 4.35, 3.6), (0, 4.28, .2), 75), ('mains', (-1.8, 3.3, 4.6), (-.35, 3.35, .5), 62))
