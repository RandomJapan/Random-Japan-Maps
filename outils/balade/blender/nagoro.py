# -*- coding: utf-8 -*-
"""Nagoro, le village des épouvantails (2026-12-26) : de quoi habiller une poupée de chiffon (le bas du corps selon sa pose, la veste, le gilet, le tablier, la tête, les cheveux de laine, les
chapeaux, la moufle), le vieil épouvantail des champs (sa veste sur la croix), une meule de paille, un pan de mur en pierres sèches (石垣), deux bouquets de forêt (des cèdres, des feuillus).
Chaque pièce : une seule peau fermée. Les corps : les pieds à y = 0, les hanches à 0,45, le cou à 0,83, le devant vers +z ; les têtes, cheveux et chapeaux : le cou à y = 0, le milieu de la tête à
0,25 (les mesures de la fonction poupee de nagoro.js). La teinte dit la partie : 0 le tissu, 1 l'autre (la visière, le soulier) ; nagoro.js coupe les triangles sur la frontière, l'arête reste nette.
Pour les refaire : fabriquer.py nagoro."""
import numpy as np
from sculpture import *
G = {}; TON = {}; CT = .25
sm = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
def couper(d, h, k=.012): return -fondre(-d, -h, k)  # (l'intersection arrondie : ce qui dépasse de h = 0 est ôté)
def axes(P): return P[..., 0], P[..., 1], P[..., 2]
def entre(a, b, l=.05): return np.clip(.5 + (b - a) / l, 0, 1)  # (la frontière entre deux volumes : 0,5 là où ils se touchent ; 1 : plutôt a)
def plis(P, n, f=0., h=26.): x, y, z = axes(P); return np.sin(np.arctan2(x, z) * n + y * h + f)
# ---------------------------------------------------------------- le bas du corps
def soulier(P, c, rx=0.):
    q = P - V(*c)
    if rx: co, si = np.cos(rx), np.sin(rx); q = np.stack([q[..., 0], q[..., 1] * co + q[..., 2] * si, -q[..., 1] * si + q[..., 2] * co], -1)
    d = fondre(ovale(q, (0, .002, -.030), (.066, .052, .070)), ovale(q, (0, -.006, .045), (.074, .050, .082)), .045)
    return couper(d, -(q[..., 1] + .046), .010)
POSES = dict(
    debout=lambda s: ([((s * .080, .47, 0), .100), ((s * .094, .28, .014), .090), ((s * .100, .15, .004), .090), ((s * .101, .04, .000), .096)], (s * .101, .050, .036), 0, .092),
    pas=lambda s: ([((s * .080, .47, 0), .100), ((s * .094, .28, s * .075 + .012), .090), ((s * .099, .16, s * .118), .088), ((s * .100, .05, s * .122), .092)], (s * .101, .050, s * .125 + .034), 0, .092),
    assis=lambda s: ([((s * .082, .455, 0), .108), ((s * .104, .445, .150), .098), ((s * .110, .395, .252), .093), ((s * .112, .270, .278), .084), ((s * .112, .120, .272), .088)], (s * .113, .126, .306), 0, .168),
    terre=lambda s: ([((s * .084, .450, 0), .105), ((s * .118, .428, .210), .084), ((s * .134, .415, .370), .080), ((s * .137, .412, .520), .082)], (s * .137, .440, .492), -1.25, None))
def jambes(P, pose, mince=1.):
    d = c = None
    for s in (-1, 1):
        L, S, rx, bas = POSES[pose](s); e = fil(P, [(p, r * (mince if i else 1)) for i, (p, r) in enumerate(L)], 4, .02); q = soulier(P, S, rx)
        e = couper(e, bas - P[..., 1], .010) if bas else couper(e, P[..., 2] - .452, .010)
        d = e if d is None else fondre(d, e, .030); c = q if c is None else np.minimum(c, q)
    return d + .0035 * plis(P, 3, 1.) * (P[..., 1] < .40), c
def pantalon(pose):
    def f(P): d, c = jambes(P, pose); d = fondre(d, ovale(P, (0, .470, -.004), (.186, .105, .165)), .04); return d, c
    return f
def jupe_debout(P):  # la jupe à plis, les bas de laine, les souliers
    x, y, z = axes(P); q = np.hypot(x, z / .94); t = np.clip((.56 - y) / .29, 0, 1); d = (q - (.168 + .128 * t ** 1.15) * (1 + (.045 * t) * plis(P, 9, .4, 0))) * .88
    return couper(couper(d, y - .56), .272 - y, .012)
def jupe_assise(P):  # le tissu sur les cuisses, qui retombe aux genoux
    x, y, z = axes(P); d = fondre(ovale(P, (0, .462, .060), (.236, .112, .235)), ovale(P, (0, .425, .225), (.222, .118, .105)), .07); d = fondre(d, ovale(P, (0, .350, .275), (.212, .110, .070)), .05)
    return couper(d + .006 * np.sin(x * 46 + 1) * sm(.46, .30, y), .286 - y + .010 * np.sin(x * 30), .012)
def bas_jupe(assise):
    j = jupe_assise if assise else jupe_debout
    def f(P): d, c = jambes(P, 'assis' if assise else 'debout', .70); return j(P), d, c
    return f
def robe(assise):  # le yukata : une longue robe droite, le pan de devant croisé
    def f(P):
        x, y, z = axes(P)
        if assise: d = fondre(jupe_assise(P), couper(ovale(P, (0, .300, .262), (.206, .205, .082)), .150 - y, .012), .05)
        else:
            t = np.clip((.58 - y) / .5, 0, 1); r = .174 + .028 * np.sin(t * 2.6) + .010 * t; d = (np.hypot(x, z / .92) - r * (1 + .018 * plis(P, 5, 1., 3.))) * .92; d = couper(couper(d, y - .58), .070 - y, .012)
            d = fondre(d, fil(P, [((.020, .56, .160), .012), ((.055, .34, .186), .015), ((.060, .09, .184), .014)], 4, .01), .016)
        c = np.minimum(*[soulier(P, (s * (.100 if assise else .076), .126 if assise else .048, .300 if assise else .070)) for s in (-1, 1)]); return d, c
    return f
BAS = dict(b_debout=pantalon('debout'), b_pas=pantalon('pas'), b_assis=pantalon('assis'), b_terre=pantalon('terre'), j_debout=bas_jupe(False), j_assise=bas_jupe(True), r_debout=robe(False), r_assise=robe(True))
def reunis(f, k=.012):
    def g(P):
        L = f(P); d = L[0]
        for e in L[1:]: d = fondre(d, e, k)
        return d
    return g
def ton_bas(f):  # 0 : le tissu ; 0,5 : les bas ; 1 : les souliers
    def g(P):
        L = f(P); c = L[-1]
        if len(L) == 2: return entre(c, L[0])
        return .5 * entre(np.minimum(L[1], c), L[0]) + .5 * entre(c, np.minimum(L[1], L[0]))
    return g
BOITES = dict(b_debout=((-.27, -.03, -.24), (.27, .62, .24)), b_pas=((-.27, -.03, -.32), (.27, .62, .34)), b_assis=((-.27, .04, -.24), (.27, .62, .48)), b_terre=((-.28, .28, -.24), (.28, .62, .66)), j_debout=((-.36, -.03, -.34), (.36, .62, .34)),
              j_assise=((-.30, .04, -.24), (.30, .62, .48)), r_debout=((-.27, -.03, -.26), (.27, .64, .28)), r_assise=((-.30, .04, -.24), (.30, .62, .48)))
for n, f in BAS.items(): G[n] = dict(m=peau(reunis(f), *BOITES[n], .0065, True), n=dict(j_debout=420, r_debout=330, r_assise=330).get(n, 400)); TON[n] = ton_bas(f)
# ---------------------------------------------------------------- la veste, le gilet, le tablier
def tronc(P, e=0.):  # le corps bourré : le ventre rond, les épaules tombantes
    d = fondre(ovale(P, (0, .545, .006), (.196 + e, .170 + e, .176 + e)), ovale(P, (0, .680, -.002), (.178 + e, .140 + e, .156 + e)), .06); return fondre(d, boudin(P, (-.118, .752, -.004), (.118, .752, -.004), .076 + e, .076 + e), .05)
def veste(P):
    x, y, z = axes(P); d = tronc(P) + .0045 * plis(P, 4, .6, 21.) + .003 * plis(P, 7, 2., -34.)
    q = np.hypot(x, z / .90); d = fondre(d, np.hypot(q - .188, (y - .452) * .8) - .017, .030); d = couper(d, .436 - y, .010)  # (l'ourlet, un peu évasé)
    return fondre(d, np.hypot(np.hypot(x, z / .92) - .068, y - .823) - .017, .022)  # (le tour du cou)
def gilet(P):
    x, y, z = axes(P); d = tronc(P, .016) + .003 * plis(P, 5, 0, 16.); d = couper(d, .449 - y, .012)
    ouvert = np.maximum(np.abs(x) - (.026 + .20 * np.clip(y - .60, 0, 1)), .02 - z); d = couper(d, -ouvert, .012); return couper(d, -ovale(P, (0, .845, 0), (.112, .070, .104)), .012)
def tablier(assise):
    j = jupe_assise if assise else jupe_debout
    def f(P):
        x, y, z = axes(P); corps = fondre(tronc(P, .017), j(P) - .013, .05)
        large = np.where(y > .575, .112, .165 + (.12 if assise else .26) * np.clip(.575 - y, 0, .3)); r = np.maximum(np.maximum(np.abs(x) - large, .035 - z), y - .742); r = np.maximum(r, (.312 if assise else .300) + .010 * np.sin(x * 40) - y)
        d = couper(corps, r, .014); b = couper(tronc(P, .020), np.abs(y - .574) - .019, .010); return fondre(d, b, .010)
    return f
def col(P):  # les deux pointes d'un col de chemise
    d = np.hypot(np.hypot(P[..., 0], P[..., 2] / .95) - .079, (P[..., 1] - .822) * .8) - .014
    for s in (-1, 1): d = fondre(d, fil(P, [((s * .030, .826, .078), .020), ((s * .058, .796, .116), .024), ((s * .086, .752, .136), .012)], 3, .01), .014)
    return d
def echarpe(P):  # un tour de cou épais, un pan qui tombe
    x, y, z = axes(P); a = np.arctan2(x, z); d = np.hypot(np.hypot(x, z / .95) - .108, (y - .832 - .010 * np.sin(2 * a + 1)) * .92) - (.044 + .006 * np.sin(5 * a)); d = fondre(d, ovale(P, (.050, .800, .140), (.045, .042, .036)), .02)
    q = fil(np.stack([x, y, (z - .165) / .55 + .165], -1), [((.052, .80, .160), .034), ((.066, .70, .186), .044), ((.074, .590, .200), .046)], 3, .01); return fondre(d, couper(q, .575 - y, .008) * .7, .016)
def obi(P):
    d = couper(tronc(P, .020), np.abs(P[..., 1] - .556) - .052, .010)
    for s in (-1, 1): d = fondre(d, ovale(P, (s * .070, .580, -.205), (.078, .058, .036)), .02)
    return fondre(d, ovale(P, (0, .575, -.215), (.030, .040, .036)), .010)
def cartable(P):  # le sac d'écolier : bombé, son rabat, ses bretelles sur les épaules
    x, y, z = axes(P); q = np.stack([np.abs(x) - .118, np.abs(y - .630) - .132, np.abs(z + .245) - .052], -1); d = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .034
    d = fondre(d, couper(d - .012, .640 + .10 * x * x - y, .006), .004)
    for s in (-1, 1): d = fondre(d, fil(P, [((s * .095, .775, -.200), .019), ((s * .108, .838, -.060), .019), ((s * .106, .790, .108), .019), ((s * .118, .660, .176), .018), ((s * .175, .560, .060), .016), ((s * .130, .545, -.190), .016)], 4, .008), .010)
    return d
for n, k in (('col', 170), ('echarpe', 260), ('obi', 210), ('cartable', 330)): G[n] = dict(m=peau(globals()[n], (-.28, .44, -.38), (.28, .94, .30), .0060, True), n=k)
G['veste'] = dict(m=peau(veste, (-.26, .38, -.24), (.26, .90, .24), .006, True), n=380); G['gilet'] = dict(m=peau(gilet, (-.27, .38, -.25), (.27, .92, .25), .006, True), n=300)
G['t_debout'] = dict(m=peau(tablier(False), (-.36, .24, -.25), (.36, .82, .36), .0065, True), n=330); G['t_assis'] = dict(m=peau(tablier(True), (-.32, .24, -.25), (.32, .82, .40), .0065, True), n=340)
def moufle(P):  # le poignet à l'origine, les doigts vers +z, le pouce vers +x
    d = fondre(ovale(P, (0, 0, .052), (.050, .037, .064)), ovale(P, (0, -.002, .012), (.038, .034, .040)), .03); d = fondre(d, fil(P, [((.022, .004, .018), .019), ((.050, .008, .046), .020), ((.058, .010, .076), .014)], 3, .01), .014)
    return fondre(d, np.hypot(np.hypot(P[..., 0], P[..., 1]) - .036, P[..., 2] + .012) - .012, .012)  # (le bord serré)
G['moufle'] = dict(m=peau(moufle, (-.08, -.07, -.06), (.10, .07, .15), .0032, True), n=130)
# ---------------------------------------------------------------- la tête : un sac de toile bourré, le nez pincé, le cou froncé sous sa ficelle
def tete(P):
    x, y, z = axes(P); u = (y - CT) / .275; e = np.where(u < 0, 1 - .15 * u * u, 1 - .04 * u * u); d = ovale(np.stack([x / e, y, z / e], -1), (0, CT, 0), (.275, .283, .264)) * .93
    for s in (-1, 1): d = fondre(d, ovale(P, (s * .128, CT - .072, .140), (.092, .078, .090)), .09)
    d = fondre(d, ovale(P, (0, CT - .205, .098), (.090, .050, .090)), .06)  # (le menton)
    d = fondre(d, ovale(P, (0, CT - .022, .262), (.034, .029, .028)), .030)
    d = d + .0030 * np.sin(x * 21 + 1.3) * np.cos(y * 19 + z * 13) ; a = np.arctan2(x, z); q = np.hypot(x, z)
    d = fondre(d, boudin(P, (0, .10, 0), (0, .012, 0), .078, .064), .030)
    c = np.maximum(np.abs(y + .018 + .55 * (q - .062)) - .010, q - (.108 + .012 * np.sin(9 * a))); return fondre(d, c * .8, .014)  # (la fronce)
G['tete'] = dict(m=peau(tete, (-.34, -.09, -.32), (.34, .60, .34), .0066, True), n=700)
# ---------------------------------------------------------------- les cheveux de laine
def ouverture(P, h=0., l=1.): return ovale(P, (0, CT - .118 + h, .275), (.262 * l, .285, .225))
def meche(P, u, v0, v1, r, w=.0):
    L = []
    for i in range(4): t = i / 3; v = v0 + (v1 - v0) * t; a = u * (.55 + .45 * t) + w * t * t; L.append(((.284 * np.sin(a) * np.cos(v), CT + .286 * np.sin(v), -.006 + .280 * np.cos(a) * np.cos(v)), r * (.8 + .35 * np.sin(np.pi * (.25 + .6 * t)))))
    return fil(P, L, 3, .01)
def calotte(P, frange, raie=.3):
    d = couper(ovale(P, (0, CT + .004, -.014), (.295, .300, .288)), -ouverture(P), .018)
    for u in ((-.62, -.31, 0, .31, .62) if frange else (-.80, -.52, -.24, .06, .36, .66)):
        d = fondre(d, meche(P, u, 1.05, .46 if frange else .56 + .14 * np.exp(-((u - raie) / .28) ** 2) - .10 * abs(u), .040, 0 if frange else (u - raie) * .22), .012)
    return d
def nuque(d, P, h=0.): x, y, z = axes(P); return couper(d, CT - .055 + h + .42 * z - y, .020)
def laine(P): return .0035 * np.sin(np.arctan2(P[..., 0], P[..., 2] + .02) * 26 + P[..., 1] * 9)
def h_court(P): return nuque(calotte(P, False), P) + laine(P)
def cascade(P, bas):  # les cheveux lâchés, repliés au bout, ouverts sur le visage
    x, y, z = axes(P); d = ovale(P, (0, CT - .02, -.030), (.302, .22, .272)); d = fondre(d, ovale(P, (0, CT - .5 * bas - .03, -.052), (.292, .5 * bas + .04, .236)), .06); d = couper(d, CT - bas - y, .035)
    return couper(d, -ovale(P, (0, CT - .20, .235), (.232, .44, .270)), .018)
def h_carre(P): return fondre(calotte(P, True), cascade(P, .235), .012) + laine(P)
def h_long(P): return fondre(calotte(P, False), cascade(P, .40), .012) + laine(P)
def h_chignon(P): d = nuque(calotte(P, False, .0), P); return fondre(d, ovale(P, (0, CT + .262, -.150), (.108, .088, .102)), .014) + laine(P)
def natte(P):
    d = r = None
    for s in (-1, 1):
        for i, (dx, dy, dz, q) in enumerate(((.262, -.02, -.03, .056), (.292, -.095, -.012, .053), (.312, -.170, .006, .048), (.322, -.238, .020, .042), (.326, -.330, .030, .034))):
            e = ovale(P, (s * dx, CT + dy, dz), (q, q * (1.25 if i == 4 else .95), q)); d = e if d is None else fondre(d, e, .010)
        e = ovale(P, (s * .325, CT - .284, .026), (.042, .020, .042)); r = e if r is None else np.minimum(r, e)
    return d, r
def h_nattes(P): d, r = natte(P); return fondre(fondre(nuque(calotte(P, True), P, -.01), d, .012), r, .008) + laine(P) * .7
TON['h_nattes'] = lambda P: entre(natte(P)[1], np.minimum(natte(P)[0], calotte(P, True)), .03)
for n, b, k in (('h_court', -.20, 330), ('h_carre', -.10, 400), ('h_long', -.24, 420), ('h_chignon', -.20, 380), ('h_nattes', -.20, 530)): G[n] = dict(m=peau(globals()[n], (-.40, b, -.36), (.40, .66, .36), .0070 if n == 'h_nattes' else .0066, True), n=k)
# ---------------------------------------------------------------- les chapeaux
def bord(P, y0, chute, R, p=1.5, ep=.012, onde=.013, pente=-.05):
    x, y, z = axes(P); r = np.hypot(x, z); a = np.arctan2(x, z); h = y0 - chute * (r / R) ** p + onde * np.sin(3 * a + .8) * (r / R) ** 2 - pente * z; return couper(np.abs(y - h) * .9 - ep, r - R * (1 + .012 * np.sin(5 * a)), .010)
def paille_(P): c = couper(ovale(P, (0, CT + .150, -.006), (.252, .222, .250)), CT + .10 - P[..., 1], .01); return bord(P, CT + .172, .088, .50), c
def c_paille(P): b, c = paille_(P); return fondre(b, c, .018)
def ton_paille(P): x, y, z = axes(P); return np.clip(.5 + (.030 - np.abs(y - (CT + .212 + .05 * z))) / .05, 0, 1) * (np.hypot(x, z) < .282)
def attache(P):  # les pans qui descendent sur les joues, le nœud sous le menton
    d = None
    for s in (-1, 1):
        e = fil(P, [((s * .272, CT - .02, .050), .030), ((s * .238, CT - .145, .095), .030), ((s * .120, CT - .245, .140), .026), ((0, CT - .272, .158), .022)], 4, .01); e = fondre(e, fil(P, [((0, CT - .275, .170), .020), ((s * .055, CT - .305, .185), .026), ((s * .085, CT - .345, .180), .018)], 3, .008), .012); d = e if d is None else fondre(d, e, .012)
    return fondre(d, ovale(P, (0, CT - .272, .172), (.032, .028, .026)), .010)
def coiffe(P, l=1.): return couper(ovale(P, (0, CT + .006, -.012), (.306, .308, .300)), -ouverture(P, -.012, l), .016) + .003 * plis(P, 5, 1., 14.)
def c_foulard(P): d = nuque(coiffe(P), P, -.06); d = fondre(d, ovale(P, (0, CT - .185, -.225), (.120, .125, .055)), .05); return fondre(d, attache(P), .025)
def visiere(P):  # le grand bord de toile, d'une joue à l'autre
    x, y, z = axes(P); q = np.stack([x, y - CT - .012, z], -1); r = np.hypot(q[..., 0], q[..., 1]); h = z - .115; R = .290 + .34 * np.clip(h, -.02, .2); d = np.abs(r - R) * .9 - .013; d = couper(couper(d, z - .250 - .22 * np.maximum(q[..., 1], 0), .012), .100 - z, .012); return couper(d, -(q[..., 1] + .165), .020)
def c_fichu(P): d = nuque(coiffe(P), P, -.10); d = fondre(d, ovale(P, (0, CT - .235, -.150), (.235, .165, .130)) + .006 * plis(P, 7, 0, 0), .06); d = fondre(d, visiere(P), .022); return fondre(d, attache(P), .025)
def bouton(P, y, z=-.03): return ovale(P, (0, y, z), (.026, .018, .026))
def visor(P, y, z0, l, p, chute=.9): x = P[..., 0]; q = np.stack([x, P[..., 1] + chute * x * x + .10 * (P[..., 2] - z0), P[..., 2]], -1); return ovale(q, (0, y, z0), (l, .019, p))
def casquette_(P): d = ovale(P, (0, CT + .060, -.016), (.306, .280, .300)); d = couper(d, CT + .062 - .10 * P[..., 2] - P[..., 1], .014) + .003 * plis(P, 6, 0, 0); return d, np.minimum(visor(P, CT + .098, .262, .200, .165), bouton(P, CT + .342))
def kepi_(P):
    x, y, z = axes(P); b = couper(couper((np.hypot(x, z + .014) - .299) * .98, y - (CT + .20), .012), CT + .055 - .10 * z - y, .012); d = fondre(ovale(P, (0, CT + .215, -.020), (.352, .105, .336)), ovale(P, (0, CT + .30, -.03), (.26, .06, .25)), .05); return d, fondre(b, visor(P, CT + .092, .262, .205, .165), .012)
def bob_(P): c = ovale(P, (0, CT + .085, -.012), (.292, .232, .288)); c = couper(couper(c, P[..., 1] - (CT + .292), .035), CT + .055 - P[..., 1], .01); return c, couper(bord(P, CT + .128, .100, .405, 1.6, .012, .012, -.06), -(np.hypot(P[..., 0], P[..., 2]) - .20), .01)
def bonnet_(P):
    x, y, z = axes(P); d = couper(ovale(P, (0, CT + .030, -.016), (.300, .300, .296)), CT + .075 - .24 * z - y, .012) + .006 * np.cos(np.arctan2(x, z) * 15) * sm(.33, .20, y - CT); t = np.hypot((np.hypot(x, z + .016) - .285), (y - (CT + .092 - .24 * z)) * .8) - .034
    return d, np.minimum(t + .004 * np.cos(np.arctan2(x, z) * 15), ovale(P, (0, CT + .345, -.060), (.072, .068, .072)) + .005 * np.sin(x * 80) * np.sin(y * 80) * np.sin(z * 80))
def casque_(P):
    x, y, z = axes(P); d = couper(ovale(P, (0, CT + .030, -.006), (.322, .318, .326)), CT + .050 + .06 * z - y, .010); b = couper(ovale(P, (0, CT + .055, .030), (.348, .024, .368)), -(np.hypot(x, z) - .20), .01); n = couper(ovale(P, (0, CT + .036, -.006), (.030, .332, .335)), CT + .12 - y, .015); return fondre(d, b, .014), n
def c_voile(P): d = couper(ovale(P, (0, CT + .030, -.018), (.372, .366, .350)), -ovale(P, (0, CT - .115, .300), (.268, .330, .260)), .025); d = fondre(d, ovale(P, (0, CT - .16, -.075), (.330, .200, .235)), .07); return couper(couper(d, -ovale(P, (0, CT - .26, .240), (.235, .40, .270)), .025), CT - .315 - P[..., 1], .02)
def deux(f, k=.010): return lambda P: fondre(*f(P), k)
DEUX = dict(c_casquette=casquette_, c_kepi=kepi_, c_bob=bob_, c_bonnet=bonnet_, c_casque=casque_)
for n, f in DEUX.items(): G[n] = dict(m=peau(deux(f), (-.46, .0, -.46), (.46, .72, .46), .0077 if n == 'c_bonnet' else .0072, True), n=dict(c_bonnet=370, c_bob=340).get(n, 300)); TON[n] = (lambda f: lambda P: (lambda a, b: entre(b, a, .04))(*f(P)))(f)
G['c_paille'] = dict(m=peau(c_paille, (-.56, .16, -.56), (.56, .68, .56), .0075, True), n=460); TON['c_paille'] = ton_paille
for n, k in (('c_foulard', 420), ('c_fichu', 560), ('c_voile', 300)): G[n] = dict(m=peau(globals()[n], (-.42, -.20, -.42), (.42, .68, .42), .0070, True), n=k)
# ---------------------------------------------------------------- le vieil épouvantail des champs : la veste de coton sur la croix de bois (haut de 1,3 ; la croix à 1,10)
def kakashi(P):
    x, y, z = axes(P); q = np.stack([x, y, z / .74], -1); d = boudin(q, (0, 1.06, 0), (0, .66, 0), .150, .235); d = fondre(d, boudin(P, (-.16, 1.115, 0), (.16, 1.115, 0), .078, .078), .07)
    for s in (-1, 1): e = fil(P, [((s * .10, 1.12, 0), .092), ((s * .34, 1.105, .004), .090), ((s * .62, 1.085, 0), .094)], 4, .02); e = fondre(e, ovale(P, (s * .43, 1.000, 0), (.185, .125, .060)), .05); d = fondre(d, couper(e, s * x - .600, .012), .05)
    d = d + .008 * plis(P, 5, .4, 8.) * sm(1.08, .75, y); d = couper(d, .600 + .022 * np.sin(np.arctan2(x, z) * 7) - y, .014)
    d = fondre(d, np.maximum(np.abs(y - .800 - .02 * x) - .020, tronc_k(P)), .014)
    for s in (-1, 1): d = fondre(d, fil(P, [((s * .070, 1.180, .050), .020), ((s * .030, 1.05, .122), .018), ((-.030, .84, .160), .014)], 4, .01), .010)  # (le col croisé)
    return d
def tronc_k(P): return (np.hypot(P[..., 0], P[..., 2] / .74) - .214) * .8
G['kakashi'] = dict(m=peau(kakashi, (-.72, .54, -.28), (.72, 1.28, .30), .0090, True), n=520); TON['kakashi'] = lambda P: np.clip(.5 + (.028 - np.abs(P[..., 1] - .800 - .02 * P[..., 0])) / .06, 0, 1)
# ---------------------------------------------------------------- la meule : des gerbes dressées, serrées par une corde, les épis en bouquet au-dessus (haute de 1, le pied de 0,36)
def meule(P):
    x, y, z = axes(P); a = np.arctan2(x, z); q = np.hypot(x, z); r = np.interp(y, [-.05, .02, .30, .62, .72, .80, .90, .99, 1.02], [.355, .365, .285, .165, .112, .128, .165, .110, .01]); b = 1 + .050 * np.sin(11 * a + 2.2 * np.sin(y * 5)) + .035 * np.sin(17 * a + 1.7)
    d = (q - r * b) * .86; d = couper(couper(d, y - 1.0 + .16 * q * q * 9, .02), -.02 - y, .01); return fondre(d, np.hypot(q - .118, y - .722) - .020, .010)
G['meule'] = dict(m=peau(meule, (-.46, -.08, -.46), (.46, 1.10, .46), .0095, True), n=420); TON['meule'] = lambda P: np.clip(.5 + (.026 - np.abs(P[..., 1] - .722)) / .06, 0, 1)
# ---------------------------------------------------------------- le mur en pierres sèches : long de 2,4 (x), haut de 1, épais de 0,55, la face vers +z, penchée ; les pans se posent bout à bout
def pierres(graine, rangs, L=2.4):
    r = np.random.RandomState(graine); S = []; y = -.06
    for k, h in enumerate(rangs):
        n = int(round(L / (h * r.uniform(1.25, 1.55)))); w = r.uniform(.75, 1.3, n); w *= L / w.sum(); x = -L / 2 + (k % 2) * .13 - .06
        for i in range(n): S.append((x + w[i] / 2, y + h / 2 + r.uniform(-.018, .018), w[i] / 2, h / 2, r.uniform(-.025, .035), r.uniform(-.12, .12), r.uniform(0, 1))); x += w[i]
        y += h * .94
    return S
def mur_de(S, H, ep):
    def f(P):
        x, y, z = axes(P); fruit = .10 * np.clip(y, 0, None); d = np.maximum(np.maximum(np.abs(x) - 1.18, np.abs(z + .10 + fruit * .5) - ep * .26), np.maximum(y - H * .84, .02 - y)); t = np.full(P.shape[:-1], .3, np.float32); dm = np.full(P.shape[:-1], 9., np.float32)
        for (cx, cy, a, b, e, rot, ton) in S:
            c, s = np.cos(rot), np.sin(rot); X = (x - cx) * c + (y - cy) * s; Y = -(x - cx) * s + (y - cy) * c; Z = z + fruit - e + .03
            q = ((np.abs(X / (a * 1.03)) ** 3.4 + np.abs(Y / (b * 1.05)) ** 3.4 + np.abs(Z / (ep * .5)) ** 3.4) ** (1 / 3.4) - 1) * min(a, b, ep * .5) * .92; t = np.where(q < dm, ton, t); dm = np.minimum(dm, q); d = fondre(d, q, .018)
        return d, t
    return f
MURS = dict(mur=mur_de(pierres(5, (.36, .30, .26, .20)), 1.0, .56), muret=mur_de(pierres(12, (.25, .19)), .42, .44))
for n, (h, k) in dict(mur=(1.16, 560), muret=(.58, 300)).items(): G[n] = dict(m=peau((lambda f: lambda P: f(P)[0])(MURS[n]), (-1.44, -.16, -.48), (1.44, h, .44), .0137, True), n=k)
# ---------------------------------------------------------------- la forêt des pentes : un bouquet de cèdres, un bouquet de feuillus (larges de 2, hauts d'environ 1, le pied à y = 0)
def cime(P, c, h, r, a0):  # un cèdre : des étages de branches rondes qui débordent les uns des autres, la pointe fine
    d = None; n = 5
    for i in range(n):
        t = i / (n - 1); y = c[1] + h * (.20 + .66 * t); R = r * (1 - t) ** .85 + .045 * r; e = ovale(P, (c[0], y + .05 * h, c[2]), (R * .74, h * .13, R * .74))
        for j in range(5): an = a0 + i * 1.9 + j * 1.2566; e = fondre(e, ovale(P, (c[0] + np.sin(an) * R * .62, y - .030 * h, c[2] + np.cos(an) * R * .62), (R * .44, h * .085, R * .44)), .05 * r + .004)
        d = e if d is None else fondre(d, e, .012)
    return fondre(d, fil(P, [((c[0], c[1] + h * .80, c[2]), .16 * r), ((c[0], c[1] + h * 1.0, c[2]), .03 * r)], 2, .01), .03)
def cedraie(P):
    r = np.random.RandomState(8); d = None
    for i in range(11): an = i * 2.4; e = ovale(P, (.86 * np.sin(an) * (.35 + .06 * i), -.02, .52 * np.cos(an) * (.35 + .06 * i)), (.27, .20 + .05 * (i % 3), .24)); d = e if d is None else fondre(d, e, .05)
    for i, (x, z, h) in enumerate(((-.72, .06, .86), (-.44, -.24, 1.12), (-.30, .26, .80), (-.02, -.06, 1.24), (.18, .32, .74), (.34, -.26, 1.04), (.52, .10, .92), (.80, -.06, .78))): d = fondre(d, cime(P, (x, 0, z), h, r.uniform(.24, .30), r.uniform(0, 6)), .018)
    return couper(d, -.10 - P[..., 1], .01)
def feuillee(P):
    d = None
    for i in range(12): an = i * 2.4; e = ovale(P, (.84 * np.sin(an) * (.35 + .06 * i), .02, .56 * np.cos(an) * (.35 + .06 * i)), (.28, .22 + .05 * (i % 3), .26)); d = e if d is None else fondre(d, e, .05)
    r = np.random.RandomState(3)
    for x, z, h, R in ((-.66, .06, .40, .34), (-.28, -.26, .60, .36), (-.22, .28, .36, .30), (.12, .0, .56, .38), (.44, -.24, .46, .32), (.50, .26, .32, .28), (.78, .0, .34, .28)):
        e = ovale(P, (x, h, z), (R, R * .80, R))
        for k in range(7): an = k * 2.4 + x * 5; ph = .35 + .9 * r.uniform(); e = fondre(e, ovale(P, (x + np.sin(an) * np.sin(ph) * R * .72, h + np.cos(ph) * R * .60, z + np.cos(an) * np.sin(ph) * R * .72), (R * .42, R * .36, R * .42)), .035)
        d = fondre(d, e, .020)
    return couper(d, -.10 - P[..., 1], .01)
G['cedraie'] = dict(m=peau(cedraie, (-1.18, -.16, -.86), (1.18, 1.44, .92), .015, True), n=900); G['feuillee'] = dict(m=peau(feuillee, (-1.2, -.16, -.86), (1.2, 1.24, .92), .016, True), n=560)
# ----------------------------------------------------------------
def scene(P, base=None):
    if base not in G: return P[..., 1] + 9
    d = G[base]['m'][0](P); return np.minimum(d, P[..., 1] + .03) if base in ('mur', 'muret', 'meule', 'cedraie', 'feuillee') else d
def teinte(nom, v, n, k):
    if nom in TON: return np.asarray(TON[nom](v), np.float32)
    if nom in MURS: m = np.clip((n[:, 1] - .45) * 2.2 + .5 * np.sin(v[:, 0] * 5.1 + 2) * np.sin(v[:, 1] * 6 + v[:, 0] * 2.3), 0, 1) * (v[:, 1] > .06); return np.where(m > .55, .8 + .2 * m, .62 * MURS[nom](v)[1]).astype(np.float32)  # (jusqu'à 0,62 : le gris de la pierre ; au-delà : la mousse)
    if nom in ('cedraie', 'feuillee'): return np.clip(.25 + .55 * n[:, 1] + .30 * (v[:, 1] - .4) + .5 * (k - .75), 0, 1).astype(np.float32)
    return np.zeros(len(v), np.float32)
LOIN = {n: round(g['n'] * .34) for n, g in G.items()}; LOIN.update(tete=230, moufle=44, cedraie=264, feuillee=170, mur=150, muret=84, c_paille=150, kakashi=170)
COULEURS = {n: 'c9b89a' for n in G}; COULEURS.update(tete='f2e6d2', moufle='f4f1e8', mur='9a9283', muret='9a9283', meule='dcc07c', cedraie='4f8a4a', feuillee='6aa04a', kakashi='5a6a8a', c_paille='dcc07c', veste='8ab0a0', gilet='d8702e')
for n in G:
    if n[:2] == 'h_': COULEURS[n] = '5a4438'
CALOTTES = (); MIETTES = {}; LISSER = {n: 1 for n in G}; LISSER.update(tete=2, cedraie=1)
RANGS = [['b_debout', 'b_pas', 'b_assis', 'b_terre', 'j_debout', 'j_assise', 'r_debout', 'r_assise'], ['veste', 'gilet', 't_debout', 't_assis', 'col', 'echarpe', 'obi', 'cartable'], ['tete', 'moufle', 'h_court', 'h_carre'], ['h_long', 'h_chignon', 'h_nattes', 'c_paille', 'c_foulard', 'c_fichu', 'c_casquette', 'c_kepi'], ['c_bob', 'c_bonnet', 'c_casque', 'c_voile', 'kakashi', 'meule'], ['mur', 'muret', 'cedraie', 'feuillee']]
PAS_ = [.8, .7, .9, 1.15, 1.35, 3.]; DECALE = {}; x0 = 0; VUES = []
for r, (R_, p) in enumerate(zip(RANGS, PAS_)):
    m = (len(R_) - 1) * p / 2; c = 0.
    for i, n in enumerate(R_): DECALE[n] = x0 + i * p
    y = (.3, .6, .25, .3, .5, .45)[r]; l = len(R_) * p
    VUES += [(f'r{r}g', (x0 + m * .45 + .6, y + .55, 1.0 * l * .55), (x0 + m * .45, y, 0), 42), (f'r{r}d', (x0 + m * 1.55 + .6, y + .55, 1.0 * l * .55), (x0 + m * 1.55, y, 0), 42)]
    x0 += l + 4
VUES = [(n, tuple(map(float, a)), tuple(map(float, b)), l) for n, a, b, l in VUES]
