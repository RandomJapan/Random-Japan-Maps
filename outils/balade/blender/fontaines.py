# -*- coding: utf-8 -*-
"""Les fontaines (2026-12-31), à la demande du propriétaire : « Modélise en 3D toutes les fontaines et remplace-les ». Chacune est taillée d'un seul tenant : la pierre et son creux, ses
moulures, ses bosses ; les dragons de bronze, les lions de sable, la louche et le bec de bambou. Le devant (celui qui vient se laver les mains) vers +z, le sol à y = 0, en mètres.
L'eau n'est pas ici : elle bouge (site/balade/fontaines.js, creerEauFontaines dans balade.js). Un fichier par lieu, pour qu'aucun ne charge les fontaines des autres :
    python -X utf8 fabriquer.py fontaines:udo DOSSIER [--rendu] [--jeu]     → site/balade/sculptures/fontaine-udo.js ; fontaines:commun → la louche et le bec"""
import os, numpy as np
from sculpture import *
PARTIE = os.environ.get('PARTIE', 'commun'); TOUT = {}
# ---------------------------------------------------------------- de quoi tailler
def boite(P, c, demi, r):
    q = np.abs(P - V(*c)) - (V(*demi) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def rond2(x, z, a, b, n):
    """La distance (à peu près) au bord d'un rectangle rond (n = 2 : un ovale ; n = 6 : presque un rectangle)."""
    k = (np.abs(x / a) ** n + np.abs(z / b) ** n) ** (1 / n); g = (np.abs(x / a) ** (2 * n - 2) / a ** 2 + np.abs(z / b) ** (2 * n - 2) / b ** 2) ** .5 / np.maximum(k, 1e-4) ** (n - 1)
    return np.where(k > .35, (k - 1) / np.maximum(g, 1e-3), (k - 1) * min(a, b))
def dresse(d2, y, y0, y1, r):
    """Un contour monté de y0 à y1, ses arêtes arrondies de r."""
    q = np.stack([d2 + r, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r], -1); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def bosses(P, a, f, g=0.):
    """La main du tailleur de pierre : de larges bosses douces."""
    x, y, z = P[..., 0] * f, P[..., 1] * f, P[..., 2] * f
    return a * (np.sin(x * 1.0 + 1.7 * np.sin(z * .9 + g) + g) * np.cos(z * 1.2 + 1.3 * np.sin(y * 1.1 + g)) + .55 * np.sin(y * 2.1 + x * 1.3 + 2 * g) * np.cos(z * 2.3 - g))
def tourne(P, prof, c=(0, 0, 0)):
    """Un profil fermé [rayon, hauteur], tourné autour de l'axe : sa distance signée."""
    p = np.stack([np.hypot(P[..., 0] - c[0], P[..., 2] - c[2]), P[..., 1] - c[1]], -1); v = np.array(prof, np.float32); d = np.full(p.shape[:-1], 1e9, np.float32); s = np.ones(p.shape[:-1], np.float32)
    for i in range(len(v)):
        a, b = v[i], v[i - 1]; e = b - a; w = p - a; q = w - e * np.clip((w @ e) / float(e @ e), 0, 1)[..., None]; d = np.minimum(d, (q ** 2).sum(-1))
        c1, c2, c3 = p[..., 1] >= a[1], p[..., 1] < b[1], e[0] * w[..., 1] > e[1] * w[..., 0]; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)
def galet(P, c, r, g=0.): q = P - V(*c); return ovale(P + bosses(P, .012, 7, g)[..., None] * V(1, .6, 1), c, r) if g else ovale(P, c, r)
def roche(P, c, r, g, n=13, k=.16):
    """Une vraie pierre : des pans tirés au sort tout autour, leurs arêtes usées (et non un œuf)."""
    h = np.random.default_rng(int(g * 1000)); i = np.arange(n) + .5; a = np.arccos(1 - 2 * i / n); b = 2.399963 * i + h.uniform(0, 6.28); D = np.stack([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)], -1) + h.normal(0, .16, (n, 3))
    D /= np.linalg.norm(D, axis=1, keepdims=True); H = h.uniform(.70, .96, n); q = (P - V(*c)) / V(*r); d = q @ V(*D[0]) - H[0]
    for m in range(1, n): d = -fondre(-d, -(q @ V(*D[m]) - H[m]), k)
    return np.maximum(d, np.linalg.norm(q, axis=-1) - 1.12) * min(r)
def forme(nom, f, bas, haut, pas, n, loin, c='9a958a', seule=True, lisser=1): TOUT[nom] = dict(m=peau(f, bas, haut, pas, seule), n=n, loin=loin, c=c, f=f, lisser=lisser)
# ---------------------------------------------------------------- commun : la louche (柄杓), le bec de bambou (筧)
def louche(P):  # le godet, creux, à l'origine ; le manche le traverse et part vers +z
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = np.hypot(x, z); d = dresse(r - .050 + .004 * (y < 0), y, -.036, .036, .008); d = creuser(d, np.maximum(r - .040, -(y + .026)), .004)
    return fondre(d, boudin(P, (0, .006, -.052), (0, .020, .46), .0095, .0085), .006)
forme('louche', louche, (-.07, -.05, -.08), (.07, .06, .49), .0036, 260, 60, 'd8c08a')
def bec(P):  # le montant et ses nœuds, le bambou couché qui sort de lui et verse vers +z, taillé en biseau ; un lien de corde au coude
    d = boudin(P, (0, -.06, 0), (0, 1.075, 0), .050, .046); y = P[..., 1]; r = np.hypot(P[..., 0], P[..., 2])
    for h in (.26, .58, .86): d = fondre(d, np.sqrt((r - .047) ** 2 + (y - h) ** 2) - .011, .010)
    a, b = V(0, 1.015, -.13), V(0, .900, .60); e = (b - a) / np.linalg.norm(b - a); q = P - a; s = q @ e; rr = np.linalg.norm(q - s[..., None] * e, axis=-1); L = float(np.linalg.norm(b - a))
    t = dresse(rr - .036, s, 0, L, .008); t = fondre(t, np.sqrt((rr - .034) ** 2 + (s - .40) ** 2) - .010, .008); d = fondre(d, t, .014)
    d = fondre(d, np.sqrt(np.maximum(r - .050, 0) ** 2 + np.maximum(np.abs(y - .925) - .030, 0) ** 2) - .012, .006)
    k = np.maximum(rr - .024, L - .10 - s); return np.maximum(np.maximum(d, -k), (P - V(0, .925, .575)) @ V(0, .42, .91) - .004)
forme('bec', bec, (-.09, -.13, -.18), (.09, 1.15, .66), .0058, 620, 120, '8fae52')
# ---------------------------------------------------------------- le dragon (龍)
def dans(P, o, f, u, s):
    """Le repère d'une tête : l'origine o, le museau vers f, le dessus vers u, la taille s."""
    f = V(*f); f = f / np.linalg.norm(f); u = V(*u); u = u - f * float(u @ f); u = u / np.linalg.norm(u); q = P - V(*o); return np.stack([q @ np.cross(u, f), q @ u, q @ f], -1) / s
def tete(P, o, f, u, s):  # le front bombé, les sourcils, le long museau et ses narines, la gueule ouverte (l'eau en sort), les bois, les oreilles, la crinière, les moustaches, la barbiche
    Q = dans(P, o, f, u, s); m = np.linalg.norm(Q - V(0, 0, .05), axis=-1) < 1.25; R = np.full(m.shape, .3, np.float32) + (np.linalg.norm(Q - V(0, 0, .05), axis=-1) - 1.25); q = Q[m]
    d = ovale(q, (0, .03, -.02), (.27, .25, .33)); d = fondre(d, ovale(q, (0, .035, .38), (.200, .125, .33)), .10); d = fondre(d, ovale(q, (0, .115, .62), (.165, .095, .115)), .06)
    d = fondre(d, fil(q, [((0, -.13, .02), .15), ((0, -.27, .30), .105), ((0, -.335, .56), .080)], 3, .02), .07)
    for c in (-1, 1):
        d = fondre(d, ovale(q, (c * .165, .215, .13), (.10, .065, .150)), .035); d = fondre(d, ovale(q, (c * .085, .185, .67), (.050, .045, .050)), .025); d = creuser(d, ovale(q, (c * .085, .185, .735), (.026, .024, .034)), .010)
        d = fondre(d, fil(q, [((c * .11, .22, -.06), .070), ((c * .19, .44, -.26), .056), ((c * .26, .58, -.55), .044), ((c * .25, .70, -.80), .026)], 4, .01), .035); d = fondre(d, fil(q, [((c * .20, .47, -.30), .048), ((c * .33, .62, -.28), .036), ((c * .39, .74, -.34), .022)], 3, .01), .02)
        d = fondre(d, fil(q, [((c * .24, .07, -.10), .070), ((c * .40, .11, -.22), .062), ((c * .52, .19, -.36), .022)], 3, .01), .03)
        d = fondre(d, fil(q, [((c * .20, -.02, -.12), .13), ((c * .35, -.07, -.42), .085), ((c * .40, .02, -.70), .026)], 4, .01), .05); d = fondre(d, fil(q, [((c * .17, -.19, -.02), .11), ((c * .29, -.35, -.28), .072), ((c * .28, -.43, -.54), .024)], 4, .01), .05)
        d = fondre(d, fil(q, [((c * .15, .06, .62), .042), ((c * .33, -.02, .74), .036), ((c * .50, .05, .66), .032), ((c * .60, .20, .50), .024)], 5, .008), .02)
        d = fondre(d, ovale(q, (c * .105, -.075, .60), (.026, .060, .028)), .012)
    d = fondre(d, fil(q, [((0, .20, -.20), .12), ((0, .27, -.50), .075), ((0, .40, -.76), .024)], 4, .01), .05); d = fondre(d, fil(q, [((0, -.36, .50), .070), ((0, -.52, .44), .052), ((0, -.63, .52), .024)], 4, .01), .03)
    R[m] = d; return R * s
def corps(P, pts, dos, ailerons=.036, e=.085):
    """Le corps : une courbe et son rayon ; dos(i) : vers où poussent les ailerons ; ils se suivent, ronds, tout du long."""
    d = fil(P, pts, 5, .004); a = np.array([[*p, r] for p, r in pts]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(a[:, :3], axis=0), axis=1))]
    for t in np.arange(e, s[-1] - .10, e):
        p = np.array([np.interp(t, s, a[:, k]) for k in range(4)]); h = V(*dos(p[:3], t / s[-1])); h = h / np.linalg.norm(h); r = p[3]; q = V(*(p[:3] + h * (r + ailerons * .9)))
        d = ajouter(d, P, lambda w, p=p, h=h, r=r, q=q: boudin(w, tuple(p[:3] + h * r * .6), tuple(q), r * .42, r * .14), tuple(p[:3] + h * r), r + ailerons, .012)
    return d
def patte(P, ep, coude, main, vers, s=1.):
    d = fil(P, [(ep, .058 * s), (coude, .044 * s), (main, .032 * s)], 4, .01); d = fondre(d, ovale(P, main, (.040 * s, .028 * s, .040 * s)), .015); v = V(*vers); v = v / np.linalg.norm(v); w = np.cross(V(0, 1, 0), v)
    for k in (-1, 0, 1): q = V(*main) + v * .058 * s + w * k * .040 * s; d = fondre(d, fil(P, [(main, .022 * s), (tuple(q + V(0, .010, 0)), .018 * s), (tuple(q + v * .036 * s - V(0, .022, 0)), .008 * s)], 3, .005), .008)
    return d
# ---------------------------------------------------------------- Takachiho : le bassin taillé, le dragon enroulé sur son rocher ; le tonneau et le baquet des nouilles
def bacT(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2] - .04; b = bosses(P, .0045, 9, .7)
    d = dresse(rond2(x, z, .92, .46, 9), y, -.05, .24, .035); d = fondre(d, dresse(rond2(x, z, .82, .385, 9), y, .15, .56, .03), .05); d = fondre(d, dresse(rond2(x, z, .90, .455, 9), y, .46, .625, .030), .045)
    d = creuser(d, dresse(rond2(x, z, .755, .315, 7), y, .30, .95, .05), .030)
    d = creuser(d, boudin(P, (.40, .675, .36), (.40, .660, .66), .060, .060), .035)  # (l'encoche par où l'eau déborde)
    r = ovale(P + bosses(P, .035, 6.5, 2.)[..., None], (-.62, .30, -.85), (.41, .56, .50)); return fondre(d, r, .06) + b
def SP(c, R, y0, y1, a0, tours, n, g0, g1):
    """Un corps qui s'enroule autour de son rocher (un ovale de centre c, de rayons R), posé sur lui : de la queue, fine, vers le cou."""
    L = []
    for t in np.linspace(0, 1, n): y, g, a = y0 + (y1 - y0) * t, g0 + (g1 - g0) * min(1, t * 2.4), a0 + tours * 6.2832 * t; k = max(1 - ((y - c[1]) / R[1]) ** 2, .05) ** .5; L.append(((c[0] + (R[0] * k + g * .35) * np.sin(a), y, c[2] + (R[2] * k + g * .35) * np.cos(a)), g))
    return L
CT = SP((-.62, .30, -.85), (.41, .56, .50), .06, .74, 1.3, 1.35, 17, .020, .078) + [((-.60, .93, -.98), .080), ((-.55, 1.12, -1.00), .078), ((-.50, 1.27, -.88), .072), ((-.49, 1.33, -.70), .066)]
dosT = lambda p, t: (p[0] + .62, .55, p[2] + .88) if t < .72 else (0, .5 + (p[1] - 1.1) * 3, -1)
def dragonT(P):
    d = corps(P, CT, dosT); d = fondre(d, tete(P, (-.485, 1.33, -.58), (.10, -.42, 1), (0, 1, 0), .30), .03)
    return fondre(d, patte(P, (-.50, .88, -.84), (-.24, .84, -.66), (-.27, .650, -.42), (.12, 0, 1), 1.15), .025)
def oeil(P0, o, f, u, s):
    f = V(*f); f = f / np.linalg.norm(f); u = V(*u); u = u - f * float(u @ f); u = u / np.linalg.norm(u); w = np.cross(u, f)
    return lambda P: np.minimum(*[ovale(dans(P, o, f, u, s), (c * .185, .125, .225), (.062, .070, .070)) * s for c in (-1, 1)])
def fut(P, r, h, bombe, n, bord=.05):  # des douves, un cercle creux en haut
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x, z); R = r * (1 + bombe * (1 - (2 * y / h - 1) ** 2)); k = np.abs((a / 6.2832 * n) % 1 - .5) * 2
    d = dresse(np.hypot(x, z) - R + .010 * np.clip((k - .80) / .20, 0, 1), y, 0, h, .012); return creuser(d, np.maximum(np.hypot(x, z) - R + .035, (h - bord) - y), .006)
def cercles(P, r, h, bombe, ys):  # deux cordes tressées
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x, z); d = None
    for q in ys: R = r * (1 + bombe * (1 - (2 * q / h - 1) ** 2)) + .008; e = np.sqrt((np.hypot(x, z) - R) ** 2 + (y - q) ** 2) - .019 - .004 * np.sin(a * 26 + (y - q) * 90); d = e if d is None else np.minimum(d, e)
    return d
if PARTIE == 'takachiho':
    forme('bac', bacT, (-1.12, -.36, -1.40), (1.0, .98, .56), .0125, 1900, 260); forme('dragon', dragonT, (-1.18, .0, -1.48), (-.02, 1.72, -.04), .0070, 4300, 520, '4f7a66')
    forme('yeux', oeil(None, (-.485, 1.33, -.58), (.10, -.42, 1), (0, 1, 0), .30), (-.62, 1.22, -.64), (-.34, 1.46, -.42), .0036, 90, 24, 'e8c86a', False)
    forme('tonneau', lambda P: fut(P, .375, .95, .06, 18, .04), (-.45, -.04, -.45), (.45, 1.0, .45), .0085, 1100, 150, 'a87a48'); forme('tonneau_cercles', lambda P: cercles(P, .375, .95, .06, (.20, .74)), (-.46, .1, -.46), (.46, .84, .46), .0068, 620, 110, 'c8a868', False)
    forme('baquet', lambda P: fut(P, .315, .36, .02, 14, .07), (-.36, -.04, -.36), (.36, .42, .36), .0070, 760, 110, 'a87a48'); forme('baquet_cercles', lambda P: cercles(P, .315, .36, .02, (.10,)), (-.37, .02, -.37), (.37, .18, .37), .0062, 300, 60, 'c8a868', False)
# ---------------------------------------------------------------- Tsubosaka : la vasque aux pétales de lotus, le dragon dressé qui la garde
def vasqueL(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; f = .80 + .20 * np.clip((y - .10) / .42, 0, 1) ** .7; a = np.arctan2(x / .82, z / .50); n = 18; u = (a / 6.2832 * n) % 1 - .5; v = np.clip((y - .13) / .36, 0, 1)
    d = dresse(rond2(x / f, z / f, .80, .50, 3.6), y, .02, .60, .04); bord = np.abs(u) * 2 - np.sqrt(np.clip(1 - v ** 3, 0, 1)) * .93  # (un pétale : un ovale pointu, bombé en son milieu)
    d = d - .020 * np.clip(-bord * 3.0, 0, 1) * np.clip((y - .10) / .05, 0, 1) * np.clip((.52 - y) / .04, 0, 1); d = fondre(d, dresse(rond2(x, z, .80, .50, 3.6), y, .52, .68, .035), .025); d = fondre(d, dresse(rond2(x, z, .72, .44, 5), y, -.05, .11, .03), .03)
    d = creuser(d, dresse(rond2(x, z, .665, .365, 3.4), y, .34, 1.0, .05), .032); r = ovale(P + bosses(P, .030, 7, .4)[..., None], (0, .36, -.80), (.38, .68, .27)); return fondre(d, r, .05) + bosses(P, .003, 11, 1.)
CB = SP((0, .36, -.80), (.38, .68, .27), .05, .92, 3.6, -1.55, 19, .020, .074) + [((-.10, 1.12, -.88), .076), ((-.05, 1.33, -.92), .074), ((0, 1.50, -.82), .068), ((.01, 1.55, -.66), .062)]
dosB = lambda p, t: (p[0], .55, p[2] + .80) if t < .74 else (0, .5 + (p[1] - 1.3) * 3, -1)
def dragonB(P):
    d = corps(P, CB, dosB); d = fondre(d, tete(P, (.01, 1.55, -.56), (0, -.55, 1), (0, 1, 0), .30), .03)
    for c in (-1, 1): d = fondre(d, patte(P, (c * .09, 1.00, -.80), (c * .235, .93, -.70), (c * .20, .715, -.46), (c * .1, 0, 1), 1.30), .035)
    return d
if PARTIE == 'tsubosaka':
    forme('vasque', vasqueL, (-.95, -.44, -1.16), (.95, 1.12, .60), .0115, 2700, 300); forme('dragon', dragonB, (-.62, .0, -1.34), (.62, 1.98, -.02), .0070, 4200, 520, '4e7a6a')
    forme('yeux', oeil(None, (.01, 1.55, -.56), (0, -.55, 1), (0, 1, 0), .30), (-.12, 1.42, -.62), (.14, 1.68, -.38), .0036, 90, 24, 'e8c86a', False)
# ---------------------------------------------------------------- Himeji : つくばい, la pierre basse du jardin de thé et ses pierres de service
def tsukubai(P):  # la pierre à eau, basse et ronde ; devant, la pierre plate où l'on s'accroupit ; de côté, celle de la lampe et celle du seau
    y = P[..., 1]; W = P + bosses(P, .018, 5.2, 1.3)[..., None] * V(1, .5, 1); d = roche(W, (0, .16, 0), (.60, .52, .54), 1.7, 14, .22); d = -fondre(-d, .49 - y, .05); d = creuser(d, ovale(P, (.0, .50, .02), (.29, .235, .26)), .045)
    for c, r, g in (((.02, .015, .84), (.46, .12, .31), 2.1), ((-.68, .06, .36), (.28, .27, .24), 3.3), ((.72, .04, .34), (.27, .20, .25), 4.6), ((.54, .05, -.50), (.30, .30, .24), 5.2), ((-.40, .02, -.62), (.27, .19, .22), 6.4)): d = fondre(d, roche(W, c, r, g), .020)
    a = np.arctan2(P[..., 0], P[..., 2]); f = 1 + .10 * np.sin(a * 3 + .6) + .05 * np.sin(a * 7 + 1); return fondre(d, ovale(P / np.stack([f, f * 0 + 1, f], -1), (0, -.10, .12), (.90, .128, .90)), .03)  # (la mousse où elles sont plantées)
if PARTIE == 'himeji': forme('vasque', tsukubai, (-1.16, -.52, -1.06), (1.16, .60, 1.30), .0125, 2300, 300)
# ---------------------------------------------------------------- Kinkaku-ji : 巌下水, le rocher qui suinte et son creux ; 銀河泉, la margelle de la source
def gankasui(P):
    W = P + bosses(P, .03, 3.1, .8)[..., None] * V(1, .7, 1); d = roche(W, (-.14, .42, -.98), (1.42, 1.12, .92), 3.1, 17, .14); d = fondre(d, roche(W, (.86, .22, -.62), (.66, .66, .60), 7.7), .04); d = fondre(d, roche(W, (-1.02, .20, -.50), (.56, .56, .52), 9.2), .04)
    d = creuser(d, ovale(P, (.0, .60, -.04), (.40, .52, .36)), .10)  # (la niche d'où l'eau sort)
    b = roche(W, (0, .06, .18), (.62, .38, .48), 5.5, 13, .22); b = -fondre(-b, .36 - P[..., 1], .04); d = fondre(d, b, .05); d = creuser(d, ovale(P, (0, .37, .16), (.35, .20, .25)), .035)
    return fondre(d, ovale(P, (.0, .80, -.38), (.20, .050, .16)), .05)  # (la lèvre de pierre où perle l'eau)
def gingasen(P):  # quatre pierres longues, posées en moulinet, soudées
    y = P[..., 1]; d = None
    for x0, x1, z0, z1, h, g in ((-.92, .66, -.76, -.50, .13, 1.), (.66, .92, -.76, .50, .11, 2.), (-.66, .92, .50, .76, .12, 3.), (-.92, -.66, -.50, .76, .10, 4.)):
        e = boite(P, ((x0 + x1) / 2, (h - .55) / 2, (z0 + z1) / 2), ((x1 - x0) / 2, (h + .55) / 2, (z1 - z0) / 2), .055) + bosses(P, .007, 8, g); d = e if d is None else fondre(d, e, .014)
    return d
if PARTIE == 'kinkakuji': forme('rocher', gankasui, (-1.85, -.95, -2.15), (1.75, 1.75, .85), .020, 2100, 260); forme('margelle', gingasen, (-1.0, -.62, -.85), (1.0, .20, .85), .0125, 1060, 150)
# ---------------------------------------------------------------- Beppu : 飲泉, la vasque que l'eau des sources a couverte de dépôts ; les bains de pieds
def nomiyu(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x, z)
    d = tourne(P, [(0, -.06), (.30, -.06), (.31, .04), (.25, .13), (.215, .22), (.27, .33), (.375, .42), (.405, .50), (.385, .575), (.33, .585), (.29, .54), (.24, .44), (0, .41)]) - .012
    c = .030 * np.clip(np.sin(a * 5 + .6) * .6 + np.sin(a * 11 + 1.) * .5, 0, 1) * np.clip((y - .10) / .15, 0, 1) * np.clip((.575 - y) / .06, 0, 1); d = d - c  # (les coulées de sel, sous le bord)
    for cc, r, g in (((.33, .02, .22), (.20, .12, .17), 1.2), ((-.34, .02, .16), (.18, .13, .17), 2.4), ((.05, .0, -.38), (.24, .15, .16), 3.1), ((-.22, .0, -.30), (.15, .11, .14), 4.4)): d = fondre(d, galet(P, cc, r, g), .035)
    return d
def margelle(L, l, h, larg, bloc, g=0.):
    """Un long bassin : sa bordure en pierres rondes jointives, soudées d'un seul tenant ; L, l : ses demi-côtés au-dehors."""
    def f(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; dl = np.abs(z) - l > np.abs(x) - L  # (sur un long côté ?)
        s = np.where(dl, x + 50 * L * (z > 0), z + 90 * L + 50 * L * (x > 0)); lon = np.where(dl, 2 * L, 2 * l); nb = np.maximum(np.round(lon / bloc), 1); o = np.where(dl, x + L, z + l) / lon * nb; k = np.clip(np.floor(o), 0, nb - 1); u = o - k; joint = np.minimum(u, 1 - u) * lon / nb
        hh = np.sin(k * 12.9898 + np.where(dl, np.sign(z) * 3.1, np.sign(x) * 7.7) + g) * 43758.5453; hh = hh - np.floor(hh); creux = .016 * np.exp(-(joint / .026) ** 2)
        d2 = np.maximum(rond2(x, z, L, l, 14), -rond2(x, z, L - larg, l - larg, 14)); return dresse(d2 + creux + .006 * hh, y, -.12, h - .022 * hh * 1.0, .045) + creux * .8 + bosses(P, .005, 9, g)
    return f
if PARTIE == 'beppu':
    forme('nomiyu', nomiyu, (-.62, -.22, -.62), (.62, .66, .50), .0082, 1900, 260); forme('bordRue', margelle(2.22, .82, .36, .24, .50, .3), (-2.32, -.2, -.92), (2.32, .45, .92), .017, 2100, 300); forme('bordKamado', margelle(1.62, .52, .28, .20, .46, 1.9), (-1.72, -.2, -.62), (1.72, .37, .62), .015, 1700, 240)
# ---------------------------------------------------------------- Motonosumi : une longue pierre de la côte, usée, creusée d'un ovale
def pierreM(P):
    y = P[..., 1]; W = P + bosses(P, .022, 4.6, 2.7)[..., None] * V(1, .4, 1); f = 1 - .10 * np.clip((y - .28) / .4, 0, 1) - .06 * np.clip((.20 - y) / .2, 0, 1); d = dresse(rond2(W[..., 0] / f, W[..., 2] / f, .76, .42, 3.2), y, -.05, .67, .09)
    d = -fondre(-d, -roche(W, (0, .26, 0), (1.12, .74, .70), 8.3, 16, .10), .04); d = creuser(d, ovale(P, (.03, .68, .02), (.53, .24, .265)), .050); return creuser(d, ovale(P, (.30, .70, .36), (.085, .075, .20)), .04)
if PARTIE == 'motonosumi': forme('vasque', pierreM, (-.86, -.12, -.52), (.86, .78, .52), .0100, 1700, 240)
# ---------------------------------------------------------------- Udo : une vasque en barque, comme celles des pêcheurs, sur ses deux cales
def vagues(P):  # une pierre ronde et basse ; la mer tout autour, deux rangs de vagues en relief
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; f = .90 + .10 * np.clip(y / .55, 0, 1) ** .8; d2 = rond2(x / f, z / f, .84, .47, 2.7); a = np.arctan2(x / .84, z / .47); d = dresse(d2, y, -.05, .665, .060)
    c1, c2 = (1 - np.abs(np.sin(a * 5 + .3 * np.sin(a * 5)))) ** 1.3, (1 - np.abs(np.cos(a * 5 + .3 * np.sin(a * 5 + 1)))) ** 1.3
    d = d - .030 * np.clip((.30 + .17 * c1 - y) / .030, 0, 1) - .034 * np.clip((.10 + .16 * c2 - y) / .030, 0, 1)
    d = fondre(d, dresse(rond2(x, z, .86, .49, 2.7), y, .575, .69, .045), .03); return creuser(d, dresse(rond2(x, z, .70, .335, 2.6), y, .36, 1.1, .08), .040) + bosses(P, .004, 8, 1.6)
if PARTIE == 'udo': forme('vasque', vagues, (-1.02, -.14, -.64), (1.02, .80, .64), .0100, 2300, 280)
# ---------------------------------------------------------------- Yakushima : un bloc de granite de l'île, rond, moussu, creusé en son dessus ; une petite pierre pour poser le pied
def granite(P):
    y = P[..., 1]; W = P + bosses(P, .022, 3.9, 4.1)[..., None] * V(1, .7, 1); d = roche(W, (.04, .22, 0), (.92, .62, .60), 2.9, 14, .24); d = fondre(d, roche(W, (-.66, .26, -.10), (.44, .62, .46), 6.1, 13, .20), .04); d = -fondre(-d, np.where(P[..., 0] > -.45, .62, .62 + (-.45 - P[..., 0]) * 1.2) - y, .05)
    d = creuser(d, ovale(P, (.10, .63, .02), (.45, .24, .265)), .050); d = creuser(d, ovale(P, (.34, .66, .36), (.10, .085, .24)), .04)
    for c, r, g in (((.36, .0, .70), (.36, .12, .24), 1.4), ((-.58, .02, .52), (.25, .20, .20), 2.8), ((.92, .02, -.06), (.24, .22, .25), 3.9)): d = fondre(d, roche(W, c, r, g), .02)
    return d
if PARTIE == 'yakushima': forme('vasque', granite, (-1.26, -.60, -.78), (1.26, 1.06, 1.04), .0115, 2000, 270)
# ---------------------------------------------------------------- Dōgo : la cuve 湯釜 ; le bassin à pieds du sanctuaire Yu ; les bordures des bains de pieds, le bec de roche
def yugama(P):  # le fût renflé, sa ceinture, la corolle à deux rangs, le joyau 宝珠 ; quatre becs
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x, z); u = (a / 6.2832 * 10) % 1; pet = 1 - (2 * np.abs(u - .5)) ** 2.6  # (dix larges pétales de lotus)
    d = tourne(P, [(0, -.04), (.58, -.04), (.60, .06), (.56, .20), (.535, .55), (.50, .88), (.46, 1.0), (.50, 1.06), (0, 1.06)]) - .012; d = fondre(d, np.sqrt((np.hypot(x, z) - .53) ** 2 * 1.2 + (y - .80) ** 2) - .032, .015)
    d = fondre(d, tourne(P, [(0, 1.0), (.47, 1.0), (.60, 1.10), (.665, 1.22), (.66, 1.27), (.54, 1.31), (0, 1.31)]) - .012 - .052 * (pet - .35) * np.clip((y - 1.02) / .16, 0, 1) * np.clip((1.36 - y) / .08, 0, 1), .02)
    d = fondre(d, tourne(P, [(0, 1.27), (.52, 1.28), (.45, 1.40), (.33, 1.47), (.24, 1.50), (0, 1.50)]) - .012, .02); d = fondre(d, tourne(P, [(0, 1.44), (.17, 1.47), (.255, 1.58), (.285, 1.70), (.255, 1.81), (.16, 1.92), (.06, 2.02), (0, 2.08)]) - .006, .025)
    for i in range(4): t = i * np.pi / 2 + .4; c, s = np.cos(t), np.sin(t); d = fondre(d, fil(P, [((c * .44, .92, s * .44), .085), ((c * .60, .945, s * .60), .070), ((c * .74, .91, s * .74), .056)], 3, .01), .03); d = creuser(d, boudin(P, (c * .66, .925, s * .66), (c * .84, .88, s * .84), .032, .034), .008)
    return d + bosses(P, .002, 7, 2.)
def bacY(P):  # un bassin d'apparat : quatre pieds, un cadre en creux sur ses faces, un rebord
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = dresse(rond2(x, z, .82, .43, 11), y, .13, .66, .03); d = fondre(d, dresse(rond2(x, z, .87, .475, 11), y, .60, .74, .030), .03); d = fondre(d, dresse(rond2(x, z, .86, .465, 11), y, .13, .21, .022), .02)
    for c in (-1, 1):
        for e in (-1, 1): d = fondre(d, boite(P, (c * .66, .05, e * .30), (.165, .12, .135), .030), .035)
        d = np.maximum(d, -(boite(P, (c * .385, .415, 0), (.305, .125, .70), .05) + 9 * (np.abs(z) < .405)))
    d = creuser(d, dresse(rond2(x, z, .725, .335, 8), y, .40, 1.1, .05), .030); return fondre(d, dresse(rond2(x, z, .70, .34, 9), y, -.06, .035, .015), .012) + bosses(P, .003, 10, .2)
def becR(P):  # au bout du bain du ciel : un rocher, une rigole d'où l'eau chaude tombe (vers +z)
    d = roche(P, (0, .34, -.12), (.50, .54, .40), 2.2, 13, .10); d = fondre(d, roche(P, (.36, .10, .04), (.27, .30, .25), 3.7, 11, .10), .03); d = fondre(d, roche(P, (-.37, .12, .0), (.25, .26, .27), 4.9, 11, .10), .03); d = fondre(d, boudin(P, (0, .50, .0), (0, .465, .36), .115, .085), .03)
    return creuser(d, boudin(P, (0, .60, -.02), (0, .535, .50), .055, .055), .02)
def margelleO(P):  # la bordure de la place : le même travail, sur un rond allongé
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; e = rond2(x, z, 2.46, 1.62, 5); a = np.arctan2(z / 1.62, x / 2.46); s = a / 6.2832 * 24; k = np.floor(s); u = np.minimum(s - k, 1 - s + k) * .54; hh = np.sin(k * 12.9898) * 43758.5453; hh = hh - np.floor(hh); c = .016 * np.exp(-(u / .026) ** 2)
    return dresse(np.maximum(e, -(e + .26)) + c + .006 * hh, y, -.10, .43 - .02 * hh, .05) + c * .8 + bosses(P, .005, 9, .9)
if PARTIE == 'dogo':
    forme('yugama', yugama, (-.95, -.12, -.95), (.95, 2.16, .95), .0125, 3600, 420); forme('bac', bacY, (-.98, -.14, -.58), (.98, .82, .58), .0115, 2400, 260)
    forme('bordPlace', margelleO, (-2.6, -.2, -1.76), (2.6, .55, 1.76), .019, 2300, 340); forme('bordCiel', margelle(4.5, .80, .43, .20, .56, .5), (-4.6, -.2, -.9), (4.6, .53, .9), .020, 2900, 420); forme('becRoche', becR, (-.76, -.26, -.66), (.76, 1.02, .56), .0125, 1100, 140)
# ---------------------------------------------------------------- Isaniwa : une vieille pierre longue, équarrie à la main, la mousse à son pied
def pierreI(P):
    y = P[..., 1]; W = P + bosses(P, .020, 5.4, .9)[..., None] * V(1, .4, 1); f = 1 - .05 * np.clip((y - .35) / .4, 0, 1); d = dresse(rond2(W[..., 0] / f, W[..., 2] / f, 1.02, .47, 5.5), y, -.05, .775, .055)
    d = creuser(d, dresse(rond2(P[..., 0], P[..., 2], .86, .325, 4.6), y, .46, 1.2, .07), .040); d = creuser(d, ovale(P, (-.55, .81, .44), (.10, .075, .20)), .04)
    return fondre(d, dresse(rond2(W[..., 0], W[..., 2], 1.08, .53, 4.5), y, -.08, .075, .045), .05)
if PARTIE == 'isaniwa': forme('vasque', pierreI, (-1.22, -.16, -.68), (1.22, .88, .68), .0120, 1900, 250)
# ---------------------------------------------------------------- Nagoro : le bac de pierre du village, sa planche à laver ; le robinet de cuivre sur sa borne
def bacN(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = dresse(rond2(x, z, .56, .31, 8), y, -.04, .635, .035); d = creuser(d, dresse(rond2(x, z, .465, .22, 7), y, .30, 1.0, .05), .02)
    p = np.maximum(boite(P, (.36, .47, .0), (.15, .15, .25), .02), (y - .60) - (.30 - x) * .9 * 0 + (.36 - x) * .55) + .006 * np.sin(x * 120) * (y > .4); d = fondre(d, p, .02); return fondre(d, dresse(rond2(x, z, .60, .35, 8), y, -.06, .07, .02), .02) + bosses(P, .004, 9, 3.)
def borne(P):
    y = P[..., 1]; f = 1 - .16 * np.clip(y / 1.1, 0, 1); d = dresse(rond2(P[..., 0] / f, P[..., 2] / f, .085, .085, 6), y, -.06, 1.12, .02); return fondre(d, ovale(P, (0, 0, 0), (.16, .07, .16)), .03)
def robinet(P):  # le corps qui sort de la borne, le bec courbe, la croix
    d = fil(P, [((0, .96, .02), .024), ((0, .965, .13), .024), ((0, .955, .20), .022), ((0, .89, .235), .020), ((0, .84, .238), .021)], 4, .006); d = fondre(d, boudin(P, (0, .97, .12), (0, 1.045, .12), .024, .016), .008); d = fondre(d, np.sqrt((np.hypot(P[..., 0], P[..., 2] - .238) - .018) ** 2 + (P[..., 1] - .838) ** 2) - .009, .005)
    for v in ((.055, 0), (0, .055)): d = fondre(d, boudin(P, (-v[0], 1.05, .12 - v[1]), (v[0], 1.05, .12 + v[1]), .013, .013), .006)
    return d
if PARTIE == 'nagoro': forme('bac', bacN, (-.70, -.12, -.44), (.70, .72, .44), .0088, 1300, 190); forme('borne', borne, (-.2, -.12, -.2), (.2, 1.18, .2), .0085, 260, 60); forme('robinet', robinet, (-.08, .80, -.02), (.08, 1.09, .28), .0040, 520, 90, 'b8903c')
# ---------------------------------------------------------------- Tottori : la cour des Lions, en sable : le bassin à douze pans porté par douze lions
OEIL_L, NEZ_L = [(c * .048, .468, .306) for c in (-1, 1)], (0, .424, .366)
def lionT(P): return np.min([ovale(P, o, (.0165, .0215, .012)) for o in OEIL_L] + [ovale(P, NEZ_L, (.030, .018, .016))], 0)  # (ses deux yeux et son nez, incrustés)
def lion(P):  # debout sur ses quatre pattes ; la crinière en neuf mèches larges, une vraie tête dedans : le front, les joues, le museau, les yeux et le nez en relief
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = boite(P, (0, .275, -.05), (.100, .095, .215), .075); d = fondre(d, ovale(P, (0, .285, .125), (.125, .150, .115)), .05)
    for c in (-1, 1):
        d = fondre(d, fil(P, [((c * .075, .25, .14), .052), ((c * .080, .13, .150), .043), ((c * .080, .035, .155), .042)], 3, .01), .025); d = fondre(d, ovale(P, (c * .080, .026, .190), (.050, .030, .066)), .015)
        d = fondre(d, ovale(P, (c * .080, .235, -.175), (.058, .105, .092)), .03); d = fondre(d, fil(P, [((c * .085, .17, -.20), .050), ((c * .085, .08, -.215), .038), ((c * .085, .035, -.195), .040)], 3, .01), .02); d = fondre(d, ovale(P, (c * .085, .026, -.160), (.048, .028, .062)), .015)
    d = fondre(d, ovale(P, (0, .430, .120), (.165, .170, .110)), .03)
    for k in range(9): t = (k + .5) / 9 * 6.2832; d = fondre(d, ovale(P, (.142 * np.sin(t), .435 + .146 * np.cos(t), .165), (.058, .058, .070)), .022)
    d = fondre(d, ovale(P, (0, .440, .235), (.112, .112, .085)), .008); d = fondre(d, ovale(P, (0, .395, .315), (.070, .046, .062)), .028)  # (une figure ronde et lisse : les yeux et le nez sont posés dessus, lionT)
    for c in (-1, 1): d = fondre(d, ovale(P, (c * .104, .552, .200), (.040, .042, .030)), .012)
    return fondre(d, fil(P, [((0, .30, -.25), .026), ((.03, .20, -.292), .022), ((.085, .14, -.262), .020), ((.120, .20, -.215), .026)], 4, .008), .015)
def douze(P, r, cote=12):
    a = np.arctan2(P[..., 0], P[..., 2]); k = np.pi / cote; b = (a + k) % (2 * k) - k; return np.hypot(P[..., 0], P[..., 2]) * np.cos(b) - r
def bassinL(P):  # la marche à douze pans et sa rigole ; le pied ; la grande vasque à douze pans, son bandeau gravé ; la colonnette et son bouton
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = np.hypot(x, z); a = np.arctan2(x, z); d = dresse(douze(P, 1.52), y, -.05, .16, .03); d = fondre(d, dresse(douze(P, 1.44), y, .05, .30, .035), .02); d = creuser(d, np.sqrt((r - .74) ** 2 + (y - .31) ** 2) - .05, .02)
    d = fondre(d, tourne(P, [(0, .2), (.34, .2), (.30, .34), (.22, .46), (.24, .60), (.40, .70), (0, .70)]) - .01, .02)
    v = dresse(douze(P, .90 + .06 * np.clip((y - .70) / .3, 0, 1)), y, .685, 1.02, .04); v = v + .012 * (np.sin(a * 48) > .2) * np.clip(1 - np.abs(y - .86) / .07, 0, 1); d = fondre(d, v, .03); d = creuser(d, dresse(r - .80, y, .84, 1.4, .06), .02)
    return fondre(d, tourne(P, [(0, .8), (.13, .8), (.10, .95), (.075, 1.10), (.12, 1.18), (.26, 1.24), (.27, 1.28), (.10, 1.29), (.09, 1.36), (.12, 1.44), (.08, 1.53), (0, 1.56)]) - .008, .02)
if PARTIE == 'tottori': forme('lion', lion, (-.24, -.06, -.36), (.24, .68, .44), .0062, 900, 100, 'dcb98a'); forme('lion_traits', lionT, (-.09, .38, .27), (.09, .51, .40), .0036, 110, 40, '5a4630', seule=False); forme('bassin', bassinL, (-1.7, -.12, -1.7), (1.7, 1.64, 1.7), .020, 2600, 420, 'd2ae7e')
# ---------------------------------------------------------------- pour fabriquer.py
if PARTIE != 'commun': TOUT.pop('louche'); TOUT.pop('bec')
G = {k: dict(m=q['m'], n=q['n']) for k, q in TOUT.items()}; COULEURS = {k: q['c'] for k, q in TOUT.items()}; LOIN = {k: q['loin'] for k, q in TOUT.items()}; LISSER = {k: q['lisser'] for k, q in TOUT.items()}; MIETTES = {}; CALOTTES = (); TOURNEES = (); FEU = ('yeux', 'lion_traits', 'louche', 'tonneau_cercles', 'baquet_cercles')  # (trop petits pour l'ombre des creux : elle les noircissait)
POSEES = dict(yeux='dragon', tonneau_cercles='tonneau', baquet_cercles='baquet', robinet='borne', lion_traits='lion')  # (ce qui se pose sur une autre pièce : pour les ombres et la photo)
AVEC = {('takachiho', 'dragon'): 'bac', ('tsubosaka', 'dragon'): 'vasque'}
def scene(P, base=None):
    if base not in TOUT: return P[..., 1] + 9
    d = TOUT[base]['f'](P); q = POSEES.get(base) or AVEC.get((PARTIE, base)); d = np.minimum(d, TOUT[q]['f'](P)) if q else d; return np.minimum(d, P[..., 1] + .02)
def teinte(nom, v, n, k):
    """1 : la seconde couleur (la mousse sur la pierre, le vert-de-gris sur le bronze, le nœud du bambou)."""
    x, y, z = v.T; b = .5 + .5 * np.sin(x * 6.1 + 1.3 + y * 3) * np.cos(z * 5.3 - .7 + y * 2)
    if nom in ('dragon', 'robinet'): return np.clip(.42 + .50 * n[:, 1] + .18 * np.sin(x * 21 + y * 17), 0, 1).astype(np.float32)
    if nom == 'lion':  # (la crinière et le corps plus sombres, la figure claire)
        P = v.astype(np.float32); figure = np.clip(1.15 - np.minimum(ovale(P, (0, .440, .245), (.112, .112, .085)), ovale(P, (0, .395, .315), (.074, .050, .066))) / .012, 0, 1); return np.maximum(figure * .95, .18 + .34 * n[:, 1].clip(0, 1)).astype(np.float32)
    if nom == 'lion_traits': return np.zeros(len(v), np.float32)
    if nom == 'louche': return np.where((np.hypot(x, z) < .0425) & (y > -.032) & (y < .034), 1, np.where(z > .06, .35, .15 + .2 * n[:, 1].clip(0, 1))).astype(np.float32)  # (le dedans du godet, plus sombre)
    if nom in ('tonneau', 'baquet', 'tonneau_cercles', 'baquet_cercles', 'yeux', 'bassin'): return np.clip(.45 + .4 * n[:, 1] + .15 * np.sin(np.arctan2(x, z) * 9), 0, 1).astype(np.float32)
    if nom == 'bec': return np.clip(1 - np.min([np.abs(y - h) for h in (.26, .58, .86)], 0) / .022, 0, 1).astype(np.float32)
    pied = np.clip(1 - y / (.26 + .20 * b), 0, 1); haut = np.clip((n[:, 1] - .55) / .35, 0, 1) * np.clip(b * 1.5 - .55, 0, 1)
    if nom == 'nomiyu': return np.clip(np.clip(1.25 - np.abs(y - .50) / .22, 0, 1) * (.55 + .45 * np.sin(np.arctan2(x, z) * 5 + .6)) + .35 * pied, 0, 1).astype(np.float32)
    f = dict(yugama=.55, bac=.55, borne=.3).get(nom, .8); f = 1.0 if nom in ('rocher',) or PARTIE in ('himeji', 'yakushima', 'isaniwa') else f; return np.clip(f * np.maximum(pied * (.5 + .5 * b) * 1.25, haut * .9), 0, 1).astype(np.float32)
_ = {'commun': dict(louche=(.5, 0, 0)), 'dogo': {}}; DECALE = {k: i * 0. for i, k in enumerate(TOUT)}
if PARTIE in ('beppu', 'dogo', 'nagoro', 'kinkakuji', 'commun', 'tottori', 'takachiho'):  # (la photo : les pièces côte à côte)
    o = 0
    for k in TOUT:
        if k in POSEES or (PARTIE, k) in AVEC: DECALE[k] = DECALE[POSEES.get(k) or AVEC[(PARTIE, k)]]; continue
        L = -TOUT[k]['m'][1][0], TOUT[k]['m'][2][0]; o += L[0]; DECALE[k] = o; o += L[1] + .15
X0 = min(DECALE[k] + q['m'][1][0] for k, q in TOUT.items()); X1 = max(DECALE[k] + q['m'][2][0] for k, q in TOUT.items()); CX, LX = (X0 + X1) / 2, X1 - X0; HT = max(q['m'][2][1] for q in TOUT.values()); Dv = max(LX * 1.25, HT * 2.0) + .6
VUES = (('face', (CX, HT * .5 + .55 * Dv * .5, Dv), (CX, HT * .40, 0), 50), ('34', (CX + Dv * .7, HT * .5 + Dv * .42, Dv * .75), (CX, HT * .36, 0), 50), ('gauche', (CX - Dv * .8, HT * .5 + Dv * .30, Dv * .62), (CX, HT * .36, 0), 50),
        ('haut', (CX, Dv * 1.05, Dv * .35), (CX, .2, 0), 50), ('dos', (CX - Dv * .4, HT * .5 + Dv * .35, -Dv * .95), (CX, HT * .38, 0), 50), ('pres', (CX + LX * .22, HT * .75 + Dv * .16, Dv * .52), (CX, HT * .55, 0), 50))
