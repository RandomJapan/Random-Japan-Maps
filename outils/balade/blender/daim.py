# -*- coding: utf-8 -*-
"""Le daim sika (2026-12-26) : une biche ; les bois du mâle à part. Le corps, le cou, la tête, les oreilles et les pattes ne font qu'une peau : personnages.js la plie autour des mêmes articulations
qu'avant (le cou à (0 ; 0,86 ; 0,30), les hanches à 0,72, la queue à (0 ; 0,88 ; −0,375)). Repère : le sol à y = 0, il regarde vers +z. Les volumes d'un diorama, la silhouette d'un animé : un corps
rond, le ventre rentré, des pattes fines, une grande tête douce ; pas de poils ni de muscles. Ses taches, son miroir et ses yeux sont posés sur la peau (pastille). Pour le refaire : fabriquer.py daim."""
import numpy as np
from sculpture import *
G = {}; SIEGE = 0; COTES = (-1, 1); ECHELLE = .42
def cote(P): q = P.copy(); q[..., 0] = np.abs(q[..., 0]); return q  # (les deux côtés pareils : on n'en dessine qu'un)
def tronc(q):
    d = ovale(q, (0, .800, .165), (.166, .182, .205)); d = fondre(d, ovale(q, (0, .800, -.03), (.160, .152, .27)), .10); d = fondre(d, ovale(q, (0, .806, -.215), (.172, .178, .190)), .10)
    return fondre(d, ovale(q, (0, .765, .300), (.098, .125, .095)), .08)
def pattes(q):
    av = fil(q, [((.088, .76, .205), .098), ((.110, .635, .222), .070), ((.115, .50, .238), .0475), ((.115, .385, .246), .0415), ((.115, .24, .236), .0305), ((.115, .125, .234), .0300), ((.115, .066, .244), .035)])
    ar = fil(q, [((.082, .765, -.215), .122), ((.112, .635, -.205), .094), ((.120, .505, -.238), .057), ((.120, .405, -.296), .0420), ((.120, .24, -.284), .0315), ((.120, .125, -.274), .0305), ((.120, .066, -.262), .035)])
    return np.minimum(av, ar)
def oreille(q):
    o = q.copy(); o[..., 2] = (q[..., 2] - .628) * 1.75 + .628
    d = fil(o, [((.070, 1.318, .628), .034), ((.118, 1.352, .628), .045), ((.172, 1.386, .620), .055), ((.226, 1.420, .610), .036), ((.262, 1.444, .604), .010)])
    c = q.copy(); c[..., 2] = (q[..., 2] - .672) * .85 + .672; return creuser(d, chaine(c, [((.120, 1.357, .676), .022), ((.172, 1.388, .672), .032), ((.222, 1.418, .660), .014)], .02), .016)
def tete(q):
    d = ovale(q, (0, 1.262, .648), (.124, .116, .124)); d = fondre(d, ovale(q, (.042, 1.222, .716), (.074, .068, .074)), .05)
    d = fondre(d, fil(q, [((0, 1.240, .700), .088), ((0, 1.222, .785), .067), ((0, 1.208, .850), .0505)]), .05)
    d = fondre(d, ovale(q, (.062, 1.312, .712), (.046, .030, .040)), .035)  # (l'arcade)
    d = creuser(d, chaine(q, [((0, 1.180, .902), .003), ((.024, 1.174, .884), .004), ((.050, 1.186, .838), .003)], .004), .009)  # (la bouche, un trait doux)
    return fondre(d, oreille(q), .024)
def cou(q): return fil(q, [((0, .790, .190), .130), ((0, .920, .310), .115), ((0, 1.050, .418), .095), ((0, 1.165, .525), .084), ((0, 1.235, .620), .086)])
def corps(P):
    q = cote(P); d = tronc(q); d = fondre(d, cou(q), .075); d = fondre(d, tete(q), .045); return fondre(d, pattes(q), .040)
G['peau'] = dict(m=peau(corps, (-.30, .012, -.48), (.30, 1.52, .98), .0074, True), n=3000)
def finesse(x, y, z): t = max(0, min(1, (z + y - 1.62) / .22)); return .62 * (1 - t) + .04 * t if y > .45 else .42  # (la tête et les pattes gardent plus de points)
def sabot(q, x, z):
    d = ovale(q, (x, .034, z + .012), (.043, .050, .056)); d = fondre(d, boudin(q, (x, .075, z), (x, .04, z + .006), .034, .038), .02); d = np.maximum(d, -q[..., 1])
    return creuser(d, boudin(q, (x, .055, z + .078), (x, -.01, z + .072), .007, .011), .01)  # (fendu devant)
G['sabots'] = dict(m=peau(lambda P: None, None, None, .006), n=520)
def sabots(P): q = cote(P); return np.minimum(sabot(q, .115, .246), sabot(q, .120, -.260))
G['sabots']['m'] = peau(sabots, (-.19, -.02, -.35), (.19, .13, .34), .0055)
def queue(P): return fil(P, [((0, .892, -.352), .032), ((0, .868, -.405), .040), ((0, .806, -.436), .034), ((0, .748, -.434), .010)])
G['queue'] = dict(m=peau(queue, (-.07, .70, -.50), (.07, .97, -.29), .006, True), n=170)
def bois(P):
    q = cote(P); d = fil(q, [((.046, 1.345, .640), .024), ((.092, 1.455, .612), .0205), ((.140, 1.575, .580), .0175), ((.150, 1.700, .552), .0065)])
    d = fondre(d, fil(q, [((.070, 1.405, .624), .017), ((.092, 1.436, .700), .014), ((.098, 1.492, .748), .0055)]), .018)
    return fondre(d, fil(q, [((.124, 1.530, .594), .0165), ((.158, 1.570, .655), .013), ((.170, 1.628, .700), .0052)]), .018)
G['bois'] = dict(m=peau(bois, (-.22, 1.29, .48), (.22, 1.75, .80), .0055), n=620)
# ---- ce qui se pose sur la peau : les taches de l'été (trois rangs par côté, un peu en désordre), le miroir blanc de la croupe, cerclé de noir, le dedans des oreilles, les yeux, la truffe
r = np.random.RandomState(4); L = []
for s in COTES:
    for rang, (angle, n, z0, pas) in enumerate(((22, 7, .245, .088), (47, 7, .215, .086), (72, 6, .150, .088))):
        for k in range(n):
            a = np.radians(angle + r.uniform(-4, 4)); z = z0 - k * pas + r.uniform(-.012, .012); t = r.uniform(.016, .0215); sens = V(-s * np.sin(a), -np.cos(a), 0)
            L.append(pastille(corps, V(0, .80, z) - sens * .30, tuple(sens), t * .86, t * 1.12, m=7, e=.0032, haut=(0, 0, 1)))
G['taches'] = dict(m=reunir(L), n=0)
coeur = lambda a: 1 + .10 * np.cos(2 * a) - .07 * np.sin(a)
G['cercle'] = dict(m=pastille(corps, (0, .835, -.8), (0, 0, 1), .098, .122, m=18, rangs=3, e=.0045, bord=coeur), n=0)
G['miroir'] = dict(m=pastille(corps, (0, .830, -.8), (0, 0, 1), .080, .102, m=18, rangs=3, e=.0085, bord=coeur), n=0)
def dedans(s):  # (une feuille, plus étroite que l'oreille, posée dans son creux)
    v, t = [], []; N = 7
    for i in range(N):
        u = i / (N - 1); c = V(.112 + .122 * u, 1.349 + .076 * u, .80); w = .034 * np.sin(np.pi * (.10 + .84 * u)) ** .8; d = V(-.53, .85, 0)
        for k in (-1, 0, 1): p = c + d * w * k; v.append((s * p[0], p[1], p[2]))
    for i in range(N - 1):
        for k in (0, 1): A, B, C, D = 3 * i + k, 3 * i + k + 1, 3 * i + 3 + k, 3 * i + 4 + k; t += [[A, C, D], [A, D, B]] if s > 0 else [[A, D, C], [A, B, D]]
    return tomber(corps, v, (0, 0, -1), .0062)[0], np.array(t)
G['dedans'] = dict(m=reunir([dedans(s) for s in COTES]), n=0)
def oeil(s, l, h, ep, dx=0, dy=0, sort=0):
    p, n = tomber(corps, [(s * .30, 1.268, .840)], (-s * .82, 0, -.57)); a, b = repere(n[0]); return lentille(p[0] + a * dx + b * dy + n[0] * sort, n[0], l, h, ep, *((12, 6) if l > .015 else (7, 4)))
G['yeux'] = dict(m=reunir([oeil(s, .0265, .0395, .0095) for s in COTES]), n=0)
G['eclats'] = dict(m=reunir([oeil(s, .0078, .0100, .0030, -.0070, .0165, .0076) for s in COTES]), n=0)
G['joues'] = dict(m=reunir([pastille(corps, (s * .30, 1.208, .820), (-s * .86, 0, -.50), .025, .016, m=9, e=.0035) for s in COTES]), n=0)
def truffe(P): q = cote(P); d = ovale(q, (0, 1.229, .886), (.034, .023, .021)); return creuser(d, ovale(q, (.016, 1.226, .909), (.007, .005, .008)), .005)
G['truffe'] = dict(m=peau(truffe, (-.05, 1.18, .85), (.05, 1.26, .93), .0034, True), n=150)
def scene(P, base=None):
    d = corps(P); d = np.minimum(d, queue(P) + .004)
    return d if base not in ('sabots', 'bois', 'truffe') else np.minimum(d, dict(sabots=sabots, bois=bois, truffe=truffe)[base](P))
def teinte(nom, v, n, k): return np.zeros(len(v), np.float32)  # (ses couleurs : animaux.js, d'après la place de chaque point)
COULEURS = dict(peau='d49a63', sabots='33262a', queue='fff6e4', bois='f0e2c2', taches='fff6e4', cercle='33262a', miroir='fff6e4', dedans='fbdcc6', yeux='20171a', eclats='ffffff', joues='f0a48c', truffe='33262a')
LOIN = {}; MIETTES = {}; LISSER = {}; CALOTTES = ('taches', 'cercle', 'miroir', 'dedans', 'joues'); TOURNEES = CALOTTES; FEU = ('yeux', 'eclats', 'truffe')
VUES = (('face', (1.5, 1.35, 3.0), (0, .80, .1), 62), ('profil', (3.4, 1.0, .1), (0, .82, .12), 62), ('dos', (-1.7, 1.6, -2.7), (0, .75, 0), 60), ('tete', (.55, 1.42, 1.75), (0, 1.27, .68), 72), ('museau', (0, 1.3, 1.8), (0, 1.27, .68), 72), ('dessous', (1.9, .25, 1.6), (0, .6, 0), 55))
