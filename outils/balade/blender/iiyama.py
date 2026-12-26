# -*- coding: utf-8 -*-
"""La fête de la neige d'Iiyama (2026-12-26) : les sculptures de neige, les kamakura, les lanternes de neige. Le sol à y = 0, le devant vers +z. Pour les refaire : fabriquer.py iiyama.
Chaque sculpture est taillée dans un seul tas de neige tassée : des volumes ronds, fondus ; les traits gravés (yeux clos, moustaches) sont de minces peaux posées dessus (« traits_… »).
- dragon : le dragon qui monte des vagues, à la moitié de sa taille (iiyama.js le pose deux fois plus grand) ; chat : le chat qui salue, sur son socle ; daruma : à demi sorti de son bloc ;
  vieux : le vieil homme au chapeau de paille et sa botte ; jizo, jizo_linge : un Jizō de la rangée, coiffé d'un chapeau de paille ou d'un linge ; lapin et ses deux feuilles ;
- kamakura (R 2,62, porte de 1,12 m), sanctuaire (R 3,9) : une coque épaisse, creuse, au seuil arrondi ; la teinte 1 : le dedans (iiyama.js l'allume la nuit) ;
- lampion : une lanterne de neige, sa niche ; rocher et bonnet : une pierre et la neige posée dessus."""
import numpy as np
from sculpture import *
G = {}; ECHELLE = 2.2
def onde(P, a, s, f=1.):  # la pelle : de larges creux doux
    x, y, z = P[..., 0] * f, P[..., 1] * f, P[..., 2] * f; return a * (np.sin(x * 2.1 + s) * np.cos(z * 1.9 - s) + .7 * np.sin(y * 2.7 + x * 1.3 + s * 2))
def bloc(P, c, d, r):
    q = np.abs(P - V(*c)) - (V(*d) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def tourne(P, c, ry=0., rx=0., rz=0.):  # le repère d'une pièce tournée autour de c
    q = P - V(*c); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    if ry: x, z = x * np.cos(ry) - z * np.sin(ry), x * np.sin(ry) + z * np.cos(ry)
    if rx: y, z = y * np.cos(rx) + z * np.sin(rx), -y * np.sin(rx) + z * np.cos(rx)
    if rz: x, y = x * np.cos(rz) + y * np.sin(rz), -x * np.sin(rz) + y * np.cos(rz)
    return np.stack([x, y, z], -1)
def sol(d, P, bas=-.353): return np.maximum(d, bas - P[..., 1])
def talus(P, rx, rz, h, y0=-.25):  # la neige tombée au pied de la taille
    return ovale(P, (0, y0, 0), (rx, h - y0, rz))
def gravure(f, traits, e=.028):  # des traits gravés : la peau de f, là où passe chacun d'eux
    def g(P):
        d = None
        for pts in traits: t = fil(P, pts, 4, .01); d = t if d is None else np.minimum(d, t)
        i = d < .3; r = np.maximum(d, .2)
        if i.any(): r[i] = np.maximum(d[i], np.abs(f(P[i])) - e)
        return r
    return g
# ---- le chat qui salue (招き猫) : assis sur un socle rond, une patte levée, une pièce ovale contre le ventre
def chat(P):
    d = ovale(P, (0, 2.25, -.10), (1.30, 1.62, 1.12))
    for s in (-1, 1):
        d = fondre(d, ovale(P, (s * .92, 1.50, .28), (.62, .74, .86)), .25); d = fondre(d, ovale(P, (s * .66, 1.12, 1.02), (.44, .30, .52)), .10)
    d = fondre(d, ovale(P, (0, 4.32, .10), (1.46, 1.14, 1.10)), .16)
    for s in (-1, 1):
        d = fondre(d, ovale(P, (s * .62, 3.98, .70), (.58, .44, .46)), .22); d = fondre(d, ovale(P, (s * .20, 3.96, 1.13), (.24, .19, .16)), .08)
        o = fil(P, [((s * .84, 4.95, .05), .46), ((s * 1.00, 5.45, .06), .30), ((s * 1.10, 5.86, .08), .10)], 4, .05); d = fondre(d, o, .14); d = creuser(d, ovale(P, (s * .98, 5.32, .40), (.20, .32, .20)), .10)
    d = fondre(d, ovale(P, (0, 4.16, 1.27), (.11, .075, .09)), .04)
    d = fondre(d, fil(P, [((1.02, 3.02, .30), .42), ((1.62, 3.42, .62), .38), ((1.74, 4.20, .86), .37), ((1.66, 4.72, 1.02), .44)], 4, .05), .16)  # (la patte qui salue)
    d = fondre(d, ovale(P, (1.64, 4.70, 1.28), (.40, .36, .28)), .10)
    d = fondre(d, fil(P, [((-1.05, 3.00, .30), .42), ((-1.24, 2.46, .86), .36), ((-.62, 2.12, 1.22), .32)], 4, .05), .14)
    q = tourne(P, (.10, 2.06, 1.10), rz=.16); d = fondre(d, ovale(q, (0, 0, 0), (.60, .86, .24)), .05)  # (la pièce ovale)
    d = np.where(np.abs(P[..., 1] - 3.30) < .5, np.minimum(d, d), d)
    s = ovale(P, (0, .30, 0), (2.25, .74, 1.95)); s = np.maximum(s, P[..., 1] - .92); d = fondre(d, s, .12)
    return sol(fondre(d, talus(P, 2.7, 2.4, .32), .25) + onde(P, .022, .6), P)
def collier(P):  # le ruban rouge, noué au cou
    q = tourne(P, (0, 3.30, .02), rx=.10); r = np.sqrt((q[..., 0] / 1.16) ** 2 + (q[..., 2] / 1.03) ** 2); return np.maximum(np.abs(r - 1) * 1.03 - .085, np.abs(q[..., 1]) - .13) * .9
def grelot(P): return fondre(ovale(P, (0, 3.14, 1.18), (.21, .21, .19)), boudin(P, (-.17, 3.10, 1.22), (.17, 3.10, 1.22), .05, .05), .03)
arc = lambda x, y, z, l, h, r, n=5: [((x + l * (2 * k / (n - 1) - 1), y + h * (1 - (2 * k / (n - 1) - 1) ** 2), z), r * (.55 + .45 * (1 - abs(2 * k / (n - 1) - 1)))) for k in range(n)]
def sur(f, p, c):  # le point de la peau de f, vu depuis c, dans la direction de p
    d = V(*p) - V(*c); d = d / np.linalg.norm(d); q, _ = tomber(f, [V(*c) + d * 2.6], tuple(-d)); return tuple(float(x) for x in q[0])
minois = lambda P: fondre(fondre(ovale(P, (0, 4.32, .10), (1.46, 1.14, 1.10)), ovale(P, (.62, 3.98, .70), (.58, .44, .46)), .22), ovale(P, (-.62, 3.98, .70), (.58, .44, .46)), .22)
TR_CHAT = [[(sur(minois, (x, y, z), (0, 4.1, 0)), r) for (x, y, z), r in arc(s * .56, 4.40, 1.02, .27, .20, .085)] for s in (-1, 1)] + [[(sur(minois, (s * a, b, c), (0, 4.0, 0)), .038) for a, b, c in L] for s in (-1, 1) for L in (((.74, 4.06, 1.08), (1.10, 4.10, .82), (1.40, 4.18, .45)), ((.72, 3.90, 1.06), (1.08, 3.84, .84), (1.36, 3.80, .48)))]
G['chat'] = dict(m=peau(chat, (-3.0, -.5, -2.7), (3.0, 6.2, 2.7), .045, True), n=4200); G['collier'] = dict(m=peau(collier, (-1.5, 2.9, -1.4), (1.5, 3.7, 1.4), .03, True), n=300); G['grelot'] = dict(m=peau(grelot, (-.4, 2.8, .9), (.4, 3.5, 1.5), .02, True), n=130)
G['traits_chat'] = dict(m=peau(gravure(chat, TR_CHAT, .04), (-1.7, 3.6, .2), (1.7, 4.9, 1.6), .018), n=420)
# ---- le daruma, à demi sorti de son bloc : rond et fini en haut, brut en bas et à gauche, avec les marches des tailleurs
def boule_d(P): return ovale(P, (.35, 2.72, -.10), (2.18, 2.16, 2.06))
def daruma(P):
    d = boule_d(P); d = creuser(d, ovale(P, (.42, 2.92, 2.02), (1.34, 1.12, .52)), .12); v = ovale(P, (.42, 2.90, 1.42), (1.30, 1.08, .42)); d = fondre(d, v, .05)
    for s in (-1, 1):
        d = fondre(d, fil(P, [((.42 + s * .20, 3.40, 1.92), .10), ((.42 + s * .55, 3.70, 1.92), .17), ((.42 + s * .98, 3.72, 1.70), .15), ((.42 + s * 1.22, 3.46, 1.48), .07)], 4, .03), .06)
        d = fondre(d, ovale(P, (.42 + s * .50, 3.06, 1.80), (.32, .31, .14)), .04)
        d = fondre(d, fil(P, [((.42 + s * .16, 2.50, 1.92), .10), ((.42 + s * .55, 2.40, 1.86), .14), ((.42 + s * .98, 2.62, 1.66), .12), ((.42 + s * 1.12, 2.86, 1.52), .05)], 4, .03), .05)
    d = fondre(d, ovale(P, (.42, 2.74, 1.90), (.20, .20, .17)), .07); d = fondre(d, ovale(P, (.42, 2.16, 1.80), (.34, .10, .10)), .04)
    b = bloc(P, (0, .62, 0), (2.85, 1.0, 2.12), .16); b = fondre(b, bloc(P, (-1.95, 2.35, -.55), (.92, 1.75, 1.42), .14), .10); b = np.minimum(b, bloc(P, (-2.25, 3.0, -.95), (.62, 1.75, .98), .13))
    b = fondre(b, bloc(P, (2.10, 2.10, -.95), (.72, .62, 1.10), .14), .08); d = fondre(d, b + onde(P, .03, 1.1, 1.6), .10)
    return sol(fondre(d, talus(P, 3.2, 2.5, .30), .22) + onde(P, .018, 2.2), P)
TR_DAR = [[((.42 + s * .50 + .24 * np.cos(a), 3.06 + .235 * np.sin(a), 1.92), .036) for a in np.linspace(0, 2 * np.pi, 9)] for s in (-1, 1)] + [[((.42 + x, 2.17 + .05 * np.cos(x * 5), 1.90), .04) for x in np.linspace(-.26, .26, 4)]]
G['daruma'] = dict(m=peau(daruma, (-3.6, -.5, -2.9), (3.6, 5.3, 2.9), .045, True), n=3400); G['traits_daruma'] = dict(m=peau(gravure(daruma, TR_DAR), (-.6, 1.9, 1.4), (1.4, 3.6, 2.4), .018), n=300)
# ---- le vieil homme au chapeau de paille : le buste sous sa cape, la tête, la barbiche ; le chapeau large et pointu ; sa botte de paille
def chapeau(P, c, R, h, e, rx=0., k=.10):  # un chapeau de paille conique : un cône plein, à peine creusé dessous
    q = tourne(P, c, rx=rx); r = np.hypot(q[..., 0], q[..., 2]); y = q[..., 1]; a = np.arctan2(q[..., 0], q[..., 2]); pente = np.hypot(h, R); d = (y * R + r * h - R * h) / pente + .012 * np.cos(a * 18) * np.clip(r / R, 0, 1)
    b = -(y + e + .10 * (1 - np.clip(r / R, 0, 1.2) ** 2) - e * 0); return -fondre(-d, -np.maximum(b, r - R * .985), k)
def vieux(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x - .45, z); r = np.hypot((x - .45) / 1.12, z); t = np.clip(1.75 - y, 0, 2)
    d = (r - (.62 + .62 * t ** .75)) * .72 + .045 * np.cos(a * 13 + .6 * np.sin(y * 5)) * np.clip(t, 0, 1); d = np.maximum(d, y - 1.72)  # (la cape de paille)
    d = fondre(d, ovale(P, (.45, 1.92, .08), (.98, .92, .92)), .16)
    d = fondre(d, ovale(P, (.45, 1.86, 1.06), (.21, .25, .22)), .08)
    for s in (-1, 1):
        d = fondre(d, ovale(P, (.45 + s * .52, 1.78, .72), (.34, .27, .28)), .12); d = fondre(d, fil(P, [((.45 + s * .20, 2.20, .98), .09), ((.45 + s * .48, 2.28, .92), .11), ((.45 + s * .80, 2.12, .74), .06)], 3, .03), .05)
        d = fondre(d, fil(P, [((.45 + s * .06, 1.56, 1.06), .10), ((.45 + s * .36, 1.50, 1.02), .11), ((.45 + s * .66, 1.34, .92), .05)], 3, .03), .05)
    d = fondre(d, fil(P, [((.45, 1.32, .92), .24), ((.45, 1.02, 1.10), .20), ((.50, .66, 1.24), .07)], 4, .05), .08)
    d = fondre(d, chapeau(P, (.45, 2.42, -.02), 2.05, 1.28, .10, -.10), .05)
    q = P - V(-1.78, 0, .35); g = np.hypot(q[..., 0], q[..., 2]); an = np.arctan2(q[..., 0], q[..., 2]); yy = q[..., 1]
    l = .52 + .055 * np.cos((yy - .35) * 7.4) + .13 * np.clip(yy - 2.0, 0, 1) + .12 * np.clip(.4 - yy, 0, 1); b = np.maximum(g - l + .02 * np.cos(an * 12), yy - 2.62 - .06 * np.cos(an * 6)) * .85
    d = fondre(d, b, .07); return sol(fondre(d, ovale(P, (0, -.15, 0), (2.65, .62, 2.1)), .28) + onde(P, .014, 3.1), P)
TR_VX = [arc(.45 + s * .42, 1.98, .95, .17, .07, .05) for s in (-1, 1)]
G['vieux'] = dict(m=peau(vieux, (-3.017, -.5, -2.6), (3.0, 4.2, 2.6), .038, True), n=3700); G['traits_vieux'] = dict(m=peau(gravure(vieux, TR_VX), (-.4, 1.7, .5), (1.3, 2.3, 1.4), .016), n=120)
# ---- un Jizō : la robe qui s'évase, les manches, les mains jointes, le bavoir, la tête ronde ; son chapeau de paille, ou le linge noué
def corps_j(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x, z); r = np.hypot(x, z * 1.08); t = np.clip(1.5 - y, 0, 1.5); d = (r - (.235 + .265 * t ** .6)) * .85 + .016 * np.cos(a * 8) * np.clip(t * 1.4 - .5, 0, 1); d = np.maximum(d, y - 1.52)
    for s in (-1, 1): d = fondre(d, fil(P, [((s * .33, 1.32, .0), .15), ((s * .40, 1.02, .16), .15), ((s * .10, .98, .40), .10)], 3, .03), .06); d = fondre(d, fil(P, [((s * .37, .98, .22), .10), ((s * .33, .62, .27), .08)], 2, .03), .05)
    d = fondre(d, ovale(P, (0, 1.12, .44), (.075, .17, .07)), .03); d = fondre(d, ovale(P, (0, 1.36, .22), (.27, .17, .15)), .04)
    d = fondre(d, ovale(P, (0, 1.80, .02), (.38, .385, .365)), .06)
    for s in (-1, 1): d = fondre(d, ovale(P, (s * .375, 1.74, .0), (.055, .13, .075)), .03); d = fondre(d, ovale(P, (s * .17, 1.70, .25), (.15, .12, .12)), .06)
    return fondre(d, ovale(P, (0, 1.77, .39), (.045, .06, .05)), .03)
def jizo(P): return sol(fondre(fondre(corps_j(P), chapeau(P, (0, 2.02, 0), .72, .44, .03, -.08, .05), .03), ovale(P, (0, -.05, 0), (.66, .17, .64)), .08), P, -.203)
def jizo_linge(P):
    d = corps_j(P); l = np.maximum(ovale(P, (0, 1.84, -.02), (.435, .43, .415)), .57 * P[..., 2] - (P[..., 1] - 1.74)); d = fondre(d, l, .02)
    d = fondre(d, fil(P, [((-.36, 1.68, .10), .05), ((-.20, 1.47, .27), .055), ((0, 1.42, .34), .07), ((.20, 1.47, .27), .055), ((.36, 1.68, .10), .05)], 4, .02), .02); d = fondre(d, ovale(P, (.09, 1.35, .37), (.05, .10, .04)), .02); d = fondre(d, ovale(P, (-.07, 1.34, .37), (.045, .09, .04)), .02)
    return sol(fondre(d, ovale(P, (0, -.05, 0), (.66, .17, .64)), .08), P, -.203)
TR_JZ = [[(p, r) for p, r in arc(s * .155, 1.80, .36, .075, -.03, .022)] for s in (-1, 1)] + [arc(0, 1.655, .36, .06, -.022, .017)]
for nom in ('jizo', 'jizo_linge'): G[nom] = dict(m=peau(globals()[nom], (-.95, -.3, -.95), (.95, 2.7, .95), .016, True), n=1150)
G['traits_jizo'] = dict(m=peau(gravure(corps_j, TR_JZ, .012), (-.35, 1.5, .1), (.35, 2.0, .5), .007), n=110)
# ---- le lapin de neige (雪うさぎ) : un demi-œuf, plus étroit vers le museau ; ses feuilles, ses yeux de baies
def lapin(P):
    k = 1 - .10 * np.clip(P[..., 2] / 2.05, -1, 1); q = np.stack([P[..., 0] / k, P[..., 1] / (1 - .06 * np.clip(P[..., 2] / 2.05, -1, 1)), P[..., 2]], -1); d = ovale(q, (0, .50, 0), (1.32, 1.32, 2.02)) * .92
    return sol(fondre(d, talus(P, 1.62, 2.3, .22), .25) + onde(P, .012, .3), P)
def feuilles(P):
    d = None
    for s in (-1, 1):
        q = tourne(P, (s * .44, 1.80, .30), ry=s * .20, rx=-.40); u = q[..., 2] / .95; l = .30 * np.sqrt(np.clip(1 - u * u, 0, 1)) * (1 - .25 * u); c = .10 * q[..., 0] ** 2 / .09 + .12 * u * u
        e = np.maximum(np.abs(q[..., 1] - c) - .035, np.maximum(np.abs(q[..., 0]) - l, np.abs(q[..., 2]) - .95)) * .7; e = fondre(e, boudin(q, (0, .02, -1.05), (0, .10, .7), .035, .015), .03); d = e if d is None else np.minimum(d, e)
    return d
def baies(P): return np.minimum(*[ovale(P, (s * .66, 1.16, 1.36), (.15, .15, .15)) for s in (-1, 1)])
G['lapin'] = dict(m=peau(lapin, (-1.9, -.5, -2.6), (1.9, 2.1, 2.6), .035, True), n=700); G['feuilles'] = dict(m=peau(feuilles, (-1.2, 1.2, -1.1), (1.2, 2.8, 1.7), .018), n=240); G['baies'] = dict(m=peau(baies, (-1., .9, 1.1), (1., 1.5, 1.7), .02), n=90)
# ---- le dragon qui monte des vagues (昇り龍), à demi-taille : la tête à l'ouest (-x), haute ; trois boucles, la crête, deux pattes, la perle ; les vagues qui s'enroulent sur le devant
DOS = [((4.75, .10, -.10), .10), ((4.35, .85, -.05), .20), ((3.75, 1.18, .05), .27), ((3.05, .75, .20), .33), ((2.45, .40, .15), .37), ((1.80, .95, -.05), .40), ((1.10, 1.52, -.15), .42), ((.35, 1.20, -.10), .44), ((-.30, .55, .05), .45), ((-1.05, .62, .20), .45), ((-1.70, 1.35, .15), .44), ((-2.30, 1.98, .10), .40), ((-2.90, 2.05, .25), .37), ((-3.35, 1.85, .42), .36)]
def courbe(pts, n):
    a = np.array([[*p, r] for p, r in pts], np.float64); a = np.vstack([2 * a[0] - a[1], a, 2 * a[-1] - a[-2]]); L = []
    for i in range(1, len(a) - 2):
        for t in np.arange(n) / n: L.append(.5 * (2 * a[i] + (a[i + 1] - a[i - 1]) * t + (2 * a[i - 1] - 5 * a[i] + 4 * a[i + 1] - a[i + 2]) * t ** 2 + (3 * a[i] - a[i - 1] - 3 * a[i + 1] + a[i + 2]) * t ** 3))
    return np.array(L)
def tete_d(P):
    q = tourne(P, (-3.62, 1.92, .55), ry=.22, rz=.06); d = ovale(q, (0, .06, 0), (.56, .46, .46)); d = fondre(d, bloc(q, (-.72, -.02, 0), (.62, .19, .30), .14), .16); d = fondre(d, ovale(q, (-1.22, .10, 0), (.24, .20, .32)), .10)
    m = fil(q, [((.05, -.34, 0), .24), ((-.50, -.50, 0), .19), ((-1.02, -.52, 0), .17), ((-1.24, -.44, 0), .13)], 3, .04); m = fondre(m, ovale(q, (-.70, -.52, 0), (.52, .11, .27)), .06); d = fondre(d, m, .10)
    d = fondre(d, fil(q, [((-.55, -.30, 0), .10), ((-.95, -.36, 0), .10), ((-1.30, -.30, 0), .05)], 3, .02), .03)
    for s in (-1, 1):
        d = fondre(d, ovale(q, (-1.32, .24, s * .17), (.11, .10, .10)), .05); d = fondre(d, ovale(q, (-.36, .30, s * .33), (.17, .15, .11)), .05); d = fondre(d, fil(q, [((-.70, .36, s * .30), .06), ((-.36, .50, s * .36), .10), ((.05, .46, s * .42), .06)], 3, .02), .05)
        for k in range(3): d = fondre(d, boudin(q, (-.62 - k * .22, -.12, s * .25), (-.64 - k * .22, -.34, s * .25), .055, .015), .03)
        d = fondre(d, fil(q, [((.18, .36, s * .24), .13), ((.62, .78, s * .34), .11), ((1.05, .98, s * .46), .08), ((1.42, 1.30, s * .50), .04)], 4, .03), .06); d = fondre(d, fil(q, [((.66, .80, s * .35), .08), ((.70, 1.14, s * .42), .04)], 2, .02), .04)
        d = fondre(d, fil(q, [((-1.22, .02, s * .30), .07), ((-1.52, .22, s * .62), .06), ((-1.30, .66, s * .84), .055), ((-.92, .74, s * .92), .03)], 4, .02), .04)
        for k, (yy, l) in enumerate(((.30, .85), (.0, .95), (-.28, .80))): d = fondre(d, fil(q, [((.20, yy, s * .34), .17), ((.62, yy + .06, s * .50), .13), ((.30 + l, yy - .04 + .08 * k, s * .62), .035)], 3, .03), .07)
    return d
def crete(P):
    c = courbe(DOS, 3); d = None
    for i in range(3, len(c) - 3, 2):
        p, t = c[i, :3], c[i + 1, :3] - c[i - 1, :3]; t = t / np.linalg.norm(t); n = V(0, 1, 0) - t * t[1]; n = n / np.linalg.norm(n); r = c[i, 3]
        if p[1] + r < .55: continue
        a = p + n * r * .85; b = p + n * (r + .36) + t * -.16; e = boudin(P, a, b, .15, .03); d = e if d is None else fondre(d, e, .04)
    return d
def vagues(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; h = .50 + .07 * np.sin(x * 1.7 + .6) + .05 * np.cos(z * 2.6 + x); d = np.maximum(np.maximum(np.abs(x) - 5.02, np.abs(z) - 1.08), y - h) * .8; d = d - .05
    for k in range(9):  # (la crête d'une vague qui s'enroule, grande une fois sur deux)
        g = 1. if k % 2 == 0 else .74; c = V(-4.45 + k * 1.11, .04, 1.06 if k % 2 == 0 else 1.13); L = []
        for i in range(9): an = 2.95 - i * .62; rr = g * (.60 - .052 * i); L.append(((c[0] + rr * np.cos(an) * .92, c[1] + .10 + g * .16 + rr * np.sin(an) * .80, c[2]), g * (.115 - .006 * i)))
        d = ajouter(d, P, lambda q: fil(q, L, 3, .03), (c[0], .35, c[2]), 1.1, .05)
    for k in range(6): c = (-3.9 + k * 1.62, .46, -.55 + .25 * (k % 2)); d = ajouter(d, P, lambda q: ovale(q, c, (.62, .20, .36)), c, .8, .14)
    return d
def patte(P, c, s):  # une patte posée, trois griffes
    d = fil(P, [((c[0] + .55, c[1] + .55, c[2] - .42), .22), ((c[0] + .12, c[1] + .42, c[2] - .10), .18), ((c[0], c[1] + .10, c[2] + .10), .15)], 3, .03)
    for k in (-1, 0, 1): d = fondre(d, fil(P, [((c[0] - .02, c[1] + .10, c[2] + .10), .11), ((c[0] - .22, c[1] + .14, c[2] + .14 + k * .17), .085), ((c[0] - .36, c[1] - .02, c[2] + .16 + k * .22), .025)], 3, .02), .04)
    return d
def dragon(P):
    c = courbe(DOS, 3); d = chaine(P, [(tuple(q[:3]), max(q[3], .02)) for q in c], .02)
    d = fondre(d, crete(P), .06); d = fondre(d, tete_d(P), .14); d = fondre(d, vagues(P), .10)
    d = fondre(d, patte(P, (-2.05, .62, .80), 1), .07); d = fondre(d, patte(P, (1.10, .56, .62), 1), .07); d = fondre(d, ovale(P, (-2.72, .86, .86), (.27, .28, .27)), .06)  # (la perle)
    return sol(d + .4 * onde(P, .012, .9, 2.), P, -.203)
def traits_dragon(P):
    q = tourne(P, (-3.62, 1.92, .55), ry=.22, rz=.06); d = None
    for s in (-1, 1):
        for c, r in (((-.40, .30, s * .45), (.085, .075, .05)), ((-1.42, .25, s * .18), (.05, .045, .05))): e = ovale(q, c, r); d = e if d is None else np.minimum(d, e)
    return d
G['dragon'] = dict(m=peau(dragon, (-5.5, -.3, -1.5), (5.4, 3.7, 1.8), .026, True), n=7800); G['traits_dragon'] = dict(m=peau(traits_dragon, (-5.4, 1.6, -.2), (-3.6, 2.7, 1.5), .012), n=120)
# ---- le kamakura : un tas de neige tassée, creusé ; le dehors un peu bosselé, le pied qui s'évase, le seuil arrondi
def hutte(R, r, h, porte, hp, s):
    hi = h - (R - r) * .95
    def dome(P, Rr, H):  # (plus droit en bas qu'une demi-sphère, comme les vrais)
        k = np.hypot(P[..., 0], P[..., 2]) / Rr; y = np.clip(P[..., 1], 0, None) / H; return ((k ** 2.5 + y ** 2.5 + 1e-9) ** (1 / 2.5) - 1) * min(Rr, H) * .92
    def f(P):
        d = dome(P, R - .06, h - .06) + onde(P, .045, s, 1.25) * np.clip(P[..., 1] * 1.5, .25, 1); d = np.maximum(d, -.15 - P[..., 1]) if False else d
        d = fondre(d, ovale(P, (0, -.30, 0), (R + .28, .62, R + .28)), .22)
        for c in (-1, 1): d = fondre(d, ovale(P, (c * (porte + .62), .0, R - .32), (.44, .58, .44)), .30)  # (la neige sortie en creusant, de chaque côté de la porte)
        c = np.maximum(dome(P, r, hi), -.6 - P[..., 1]); x, y, z = P[..., 0], P[..., 1], P[..., 2]; k = porte * .9
        q = np.stack([np.abs(x) - (porte - k), y - (hp - k)], -1); t = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - k; t = np.maximum(t, -(z - r * .55)); c = np.minimum(c, t)  # (la porte : un tunnel voûté)
        return sol(creuser(d, c, .13), P, -.163)
    return f
kamakura = hutte(2.62, 2.0, 2.78, .60, 1.55, .4); sanctuaire = hutte(3.9, 2.75, 3.9, 1.07, 2.15, 1.7)
G['kamakura'] = dict(m=peau(kamakura, (-3.3, -.4, -3.3), (3.3, 3.3, 3.3), .05, True), n=1500); G['sanctuaire'] = dict(m=peau(sanctuaire, (-4.6, -.4, -4.6), (4.6, 4.5, 4.6), .07, True), n=1700)
# ---- la lanterne de neige : un petit tas rond, sa niche ; la pierre et son bonnet
def lampion(P):
    d = ovale(P, (0, .10, 0), (.34, .56, .32)); d = fondre(d, ovale(P, (0, -.05, 0), (.46, .16, .44)), .10); q = np.stack([P[..., 0], np.clip(P[..., 1] - .22, 0, None), P[..., 2] * 0], -1); n = np.maximum(np.linalg.norm(q, axis=-1) - .145, .10 - P[..., 1]); n = np.maximum(n, -.02 - P[..., 2])
    return sol(creuser(d, n, .035), P, -.123)
G['lampion'] = dict(m=peau(lampion, (-.6, -.2, -.6), (.6, .9, .6), .014, True), n=210)
def rocher(P):
    d = ovale(P, (.10, .05, 0), (.98, .62, .74)); d = fondre(d, ovale(P, (-.52, .0, .22), (.60, .44, .58)), .14)
    for n, c in (((.10, 1, .10), .56), ((-.6, 1, .25), .58), ((.2, .3, 1), .70), ((-.8, .35, .7), .80), ((1, .35, .2), .98)): n = V(*n) / np.linalg.norm(n); d = -fondre(-d, -(P @ n - c), .06)
    return sol(d, P, -.35)
def bonnet(P):
    d = ovale(P, (.06, .33, .02), (.88, .34, .66)); d = fondre(d, ovale(P, (-.44, .29, .16), (.50, .28, .44)), .16); return np.maximum(d + .5 * onde(P * .7, .02, .7), .22 - P[..., 1])
G['rocher'] = dict(m=peau(rocher, (-1.5, -.5, -1.1), (1.5, 1., 1.2), .035, True), n=130); G['bonnet'] = dict(m=peau(bonnet, (-1.5, .1, -1.1), (1.5, 1., 1.2), .035, True), n=120)
def scene(P, base=None):  # l'ombre des creux : la forme elle-même, et le sol à son pied (rien pour ce qui est posé dessus)
    f = dict(chat=chat, daruma=daruma, vieux=vieux, jizo=jizo, jizo_linge=jizo_linge, lapin=lapin, dragon=dragon, kamakura=kamakura, sanctuaire=sanctuaire, lampion=lampion, rocher=rocher, bonnet=bonnet).get(base); return np.minimum(f(P), P[..., 1]) if f else P[..., 1] * 0 + 9
def teinte(nom, v, n, k):
    """1 : la neige à l'ombre (les creux, le dessous) ; pour les huttes : 1, le dedans ; pour le lampion : 1, la niche."""
    x, y, z = v.T
    if nom in ('kamakura', 'sanctuaire'):
        R, r = (2.62, 2.0) if nom == 'kamakura' else (3.9, 2.75); h, hi = (2.78, 2.78 - .62 * .95) if nom == 'kamakura' else (3.9, 3.9 - 1.15 * .95); q = (np.hypot(x, z) / ((R + r) / 2)) ** 2.5 + (np.clip(y, 0, None) / ((h + hi) / 2)) ** 2.5; return (q < 1).astype(np.float32)
    if nom == 'lampion': return ((np.hypot(x, z) < .27) & (z < .25) & (y > .03) & (y < .42)).astype(np.float32)
    return np.clip((.92 - k) * 1.9 + .35 * np.clip(-n[:, 1], 0, 1) + .10 * np.sin(y * 5.2 + x * 2.3) * np.sin(z * 3.1 + x * 1.7), 0, 1).astype(np.float32)
BLANC, TRAIT = 'dfe8f6', '5b78ac'
COULEURS = {k: (TRAIT if k.startswith('traits') else BLANC) for k in G}; COULEURS.update(collier='c8372d', baies='c8372d', grelot='e8b23a', feuilles='3f8a4a', rocher='6f7681')
LOIN = dict(chat=620, daruma=480, vieux=560, jizo=190, jizo_linge=190, lapin=110, dragon=1500, kamakura=300, sanctuaire=380, lampion=36, rocher=40, bonnet=36, collier=60)
CALOTTES = (); MIETTES = {}; LISSER = {k: (0 if k.startswith('traits') or k in ('feuilles',) else 1) for k in G}
DECALE = dict(chat=0, collier=0, grelot=0, traits_chat=0, daruma=7.2, traits_daruma=7.2, vieux=14, traits_vieux=14, jizo=18.2, traits_jizo=18.2, jizo_linge=20, lapin=23, feuilles=23, baies=23, dragon=-10.5, traits_dragon=-10.5, kamakura=28, sanctuaire=36.5, lampion=42, rocher=44, bonnet=44)
VUES = (('dragon', (-10.5, 3.2, 14), (-10.5, 1.4, 0), 40), ('tete', (-15.5, 2.6, 4.2), (-13.9, 1.9, .5), 42), ('chat', (1.5, 3.4, 13), (0, 2.9, 0), 58), ('daruma', (6.2, 3.0, 11.5), (7.2, 2.3, 0), 58), ('vieux', (13.4, 2.6, 9.5), (14, 1.8, 0), 58), ('jizo', (20.4, 2.6, 10), (20.6, 1.2, 0), 52), ('hutte', (29.5, 2.6, 11), (28, 1.2, 0), 52), ('grand', (38.6, 3.0, 13), (37.6, 1.5, 0), 48), ('petit', (43, 1.0, 3.4), (43, .3, 0), 50))
