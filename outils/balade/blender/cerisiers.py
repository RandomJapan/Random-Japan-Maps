# -*- coding: utf-8 -*-
"""Les cerisiers : A et B, deux vieux arbres au tronc tordu, larges, dont les branches basses s'étirent ; pompon, à fleurs doubles (八重桜), en grosses boules serrées ; pleureur (枝垂桜), aux rideaux de fleurs qui
retombent ; elance, un jeune arbre dressé. Ni écorce ni fleurs sculptées : la matière du jeu les peint. Pour les refaire : fabriquer.py cerisiers."""
from arbres import *
A = {}; TRI = {}
def vieux(graine, p):
    r = np.random.RandomState(graine); u = r.uniform; a0 = u(0, 6)
    T = [(V(0, -.13, 0), .070), (V(0, -.02, 0), .058), (V(.014 * p, .08, .006), .044), (V(.034 * p, .20, -.004), .037), (V(.006 * p, .33, .008), .033), (V(-.016 * p, .47, 0), .024), (V(.012, .64, .01), .013), (V(.02, .82, 0), .005)]
    L = [(D(a0 + i * 1.047 + u(-.14, .14), u(.26, .33), .625 + .055 * (i % 2) + u(-.015, .015)), u(.142, .172), 1., 1.35) for i in range(6)] + [(D(a0 + .5 + i * 1.571, u(.15, .18), u(.765, .80)), u(.140, .158), 1., 1.3) for i in range(4)] + [(V(.02, .870, 0), .128, 1., 1.3)]
    for i in range(3):  # (trois branches basses, qui s'étirent plus loin : deux masses à la suite, jamais une boule au bout d'un bâton)
        an = a0 + .55 + i * 2.09 + u(-.2, .2); y = u(.525, .575); L += [(D(an, .335, y + .015), .120, 1., 1.4), (D(an + .13 * p, .435, y), .102, 1., 1.4), (D(an - .22 * p, .420, y + .03), .080, 1., 1.4)]
    return Arbre([T] + racines(r, 6, .11, .16, .031) + branches(r, T, L, .19, .60), L, touffes(r, L, 17, (.30, .47)))
for n, g, p in (('A', 5, 1), ('B', 12, -1)): A[n] = vieux(g, p); TRI[n] = (1700, 3300)
r = np.random.RandomState(3); T = [(V(0, -.13, 0), .066), (V(0, -.02, 0), .056), (V(.012, .08, .004), .043), (V(.030, .24, -.004), .036), (V(.004, .42, .008), .032), (V(-.018, .60, 0), .026), (V(0, .76, 0), .016), (V(.01, .88, 0), .006)]
lobes = [(V(0, .870, 0), .135, 1.05, 1.5)] + [(D(i * 1.047 + .3, .165, .810 + r.uniform(-.02, .02)), r.uniform(.125, .145), 1.05, 1.4) for i in range(6)] + [(D(i * .5236 + r.uniform(-.08, .08), r.uniform(.285, .315), .705 + .035 * (i % 2)), r.uniform(.092, .108), 1., .80) for i in range(12)]; rid, bois = [], [T] + racines(r, 5, .11, .16, .030)
for i in range(26):  # (le rideau : des mèches fines et serrées ; en haut elles se touchent, une cloche ; en bas chacune finit à sa hauteur)
    an = i * 2 * np.pi / 26 + r.uniform(-.07, .07); u = r.uniform(0, .23) if i % 3 else r.uniform(0, .08); q = r.uniform(.90, 1.05) * (1 if i % 2 else .91); g = r.uniform(.85, 1.1)
    rid.append([(D(an, .325 * q, .69), .046 * g), (D(an, .380 * q, .585 + u * .25), .040 * g), (D(an, .402 * q, .455 + u * .6), .030 * g), (D(an, .409 * q, .340 + u * .85), .021 * g), (D(an, .411 * q, .235 + u), .008)])
    if i % 4 == 0: y0 = .44 + .02 * (i % 5); bois.append([(sur(T, y0)[0], .022), (D(an, .10, y0 + .20), .017), (D(an, .235, .80), .011), (D(an, .345 * q, .690), .0065), (D(an, .392 * q, .54 + u * .4), .0042), (D(an, .409 * q, .32 + u * .85), .0022)])
    elif i % 2 == 0: bois.append([(D(an, .13, .775), .008), (D(an, .25, .79), .0065), (D(an, .355 * q, .675), .0045), (D(an, .400 * q, .47 + u * .6), .0022)])
for i in range(10): an = i * .6283 + .25; rid.append([(D(an, .20, .70), .056), (D(an, .262, .58), .044), (D(an, .285, .46 + .05 * (i % 3)), .030), (D(an, .29, .36 + .05 * (i % 3)), .010)])
fl = touffes(r, lobes, 14, (.32, .46))
for j, c in enumerate(rid[:26]):  # (des grappes tout le long de chaque mèche, d'un côté puis de l'autre)
    for k in range(10):
        t = .25 + k * .38; i = min(3, int(t)); f = t - i; p = c[i][0] + (c[i + 1][0] - c[i][0]) * f; q = c[i][1] + (c[i + 1][1] - c[i][1]) * f; an = np.arctan2(p[0], p[2]) + (1.4 if (k + j) % 2 else -1.4) * r.uniform(.4, 1.1); fl.append((p + D(an, q * .55, 0), max(.0135, q * r.uniform(.78, 1.0)), 1., .9))
A['pleureur'] = Arbre(bois, lobes, fl, rideaux=rid, tuft=.010); TRI['pleureur'] = (1300, 4600)
r = np.random.RandomState(8); T = [(V(0, -.12, 0), .044), (V(0, 0, 0), .035), (V(.008, .10, 0), .027), (V(.014, .28, .004), .0225), (V(-.004, .50, 0), .0175), (V(.004, .74, 0), .010), (V(0, .92, 0), .004)]
lobes = [(D(i * 1.571 + .2, .135, .455 + .02 * (i % 2)), .118, 1., 1.4) for i in range(4)] + [(D(i * 1.571 + .95, .140, .625 + .025 * (i % 2)), .130, 1., 1.3) for i in range(4)] + [(D(i * 2.094 + .4, .085, .785), .120, 1., 1.3) for i in range(3)] + [(V(0, .905, 0), .092, .95, 1.3)]
A['elance'] = Arbre([T] + racines(r, 4, .06, .09, .018) + branches(r, T, lobes, .17, .56, monte=1.6), lobes, touffes(r, lobes, 14, (.32, .47), ref=.13)); TRI['elance'] = (900, 2200)
r = np.random.RandomState(21); T = [(V(0, -.13, 0), .072), (V(0, -.01, 0), .056), (V(-.015, .09, .008), .045), (V(-.030, .21, 0), .039), (V(.008, .33, .008), .034), (V(.020, .47, 0), .024), (V(0, .64, 0), .013), (V(0, .80, 0), .005)]
lobes = [(D(i * 1.047 + r.uniform(-.15, .15), r.uniform(.34, .385), .545 + .045 * (i % 2)), r.uniform(.125, .145), 1., 1.15) for i in range(6)] + [(D(i * 1.257 + .5, r.uniform(.20, .235), .705 + .03 * (i % 2)), r.uniform(.130, .148), 1., 1.15) for i in range(5)] + [(D(i * 2.094 + .1, .095, .845), .125, 1., 1.15) for i in range(3)] + [(D(1.1, .40, .475), .105, 1., 1.15), (D(1.32, .455, .455), .088, 1., 1.15), (D(3.9, .39, .490), .105, 1., 1.15), (D(3.68, .450, .465), .084, 1., 1.15), (V(0, .62, 0), .16, 1., 1.2)]
A['pompon'] = Arbre([T] + racines(r, 5, .11, .15, .030) + branches(r, T, lobes, .19, .60), lobes, touffes(r, lobes, 20, (.30, .38), .14, .80, bas=1.05), fondu=.014, tuft=.024); TRI['pompon'] = (1500, 2700)
installer(globals(), A, TRI)
VUES = VUES + [('dessous', (1.0, .12, .8), (0, .6, 0), 42)]
