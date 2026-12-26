# -*- coding: utf-8 -*-
"""Les pins : jardin et jardin2, taillés en nuages (niwaki), le second avec sa longue branche basse ; grand, le pin noir des remparts et des rivages, haut, ses nuages en étages ; mer, penché par le vent, au bord de l'eau.
Ils penchent vers +x. Un nuage : une galette bombée, presque plate dessous, au bord rond. Pour les refaire : fabriquer.py pins."""
from arbres import *
A = {}; TRI = {}
def nuage(r, x, y, z, R):
    """Un nuage d'aiguilles : un grand lobe et quatre ou cinq plus petits, tous à plat sur la même assise."""
    L = [(V(x, y, z), R * .80, 1.60, 2.7)]; n = 5 if R > .12 else 4; a = r.uniform(0, 6)
    for i in range(n): an = a + i * 2 * np.pi / n + r.uniform(-.25, .25); q = R * r.uniform(.44, .56); L.append((V(x, y - R * .04 + r.uniform(-.01, .012), z) + D(an, R * r.uniform(.56, .66), 0), q, 1.25, 2.2))
    return L
def pin(graine, T, nuages, n0, ymin, fin=.42):
    r = np.random.RandomState(graine); lobes = [l for q in nuages for l in nuage(r, *q)]; centres = [(V(x, y, z), R, 1, 1) for x, y, z, R in nuages]
    F = touffes(r, lobes, 12, (.44, .56), .10, .80, dessous=1.22, bas=1.45)
    return Arbre([T] + racines(r, 5, .10, .15, n0 * .5) + branches(r, T, centres, ymin, fin, plat=True, monte=.42), lobes, F, fondu=.020, tuft=.012, tors=.0028)
t = lambda L: [(V(*p), q) for *p, q in L]
A['jardin'] = pin(2, t([(0, -.13, 0, .084), (0, -.01, 0, .070), (.05, .11, .01, .056), (.105, .25, .02, .049), (.050, .42, .02, .040), (-.050, .58, 0, .031), (-.020, .75, -.02, .021), (.03, .91, 0, .007)]),
    [(.33, .37, .05, .185), (-.28, .50, -.05, .195), (.25, .63, -.08, .170), (-.21, .765, .07, .150), (.03, .935, 0, .160), (.05, .46, .26, .135), (-.03, .56, -.27, .135)], .070, .14); TRI['jardin'] = (1300, 2500)
A['jardin2'] = pin(9, t([(0, -.13, 0, .080), (0, -.01, 0, .068), (.07, .10, -.01, .056), (.15, .23, -.01, .048), (.14, .40, .02, .040), (.05, .56, .02, .032), (.04, .74, 0, .021), (.09, .90, 0, .007)]),
    [(.56, .30, .02, .150), (.36, .37, -.06, .150), (-.20, .47, .04, .185), (.33, .60, .08, .165), (-.10, .72, -.09, .150), (.09, .925, 0, .165), (.10, .50, -.26, .130), (.20, .78, .14, .115)], .068, .13); TRI['jardin2'] = (1400, 2600)
A['grand'] = pin(5, t([(0, -.10, 0, .052), (0, -.01, 0, .044), (.028, .13, 0, .034), (.055, .30, .01, .029), (.008, .50, .02, .024), (-.036, .68, 0, .018), (0, .84, -.01, .011), (.012, .955, 0, .004)]),
    [(.25, .50, .04, .145), (-.23, .59, -.05, .155), (.21, .70, -.09, .135), (-.19, .79, .08, .130), (.13, .88, .05, .110), (.012, .965, 0, .115), (.0, .56, .23, .125), (.02, .68, -.24, .115), (-.36, .50, .08, .095), (-.06, .83, -.13, .095)], .044, .30, .46); TRI['grand'] = (1300, 2700)
A['mer'] = pin(13, t([(0, -.13, 0, .078), (0, -.01, 0, .064), (.045, .10, 0, .053), (.14, .24, .02, .045), (.245, .40, .01, .038), (.30, .57, -.01, .030), (.315, .74, 0, .019), (.35, .89, 0, .006)]),
    [(.70, .53, .05, .160), (.02, .56, .05, .165), (.60, .70, -.09, .140), (.12, .74, -.07, .145), (.36, .925, 0, .150), (.33, .60, .25, .135), (.35, .56, -.27, .130), (.86, .60, -.05, .095), (.47, .82, .13, .105)], .064, .20); TRI['mer'] = (1400, 2800)
installer(globals(), A, TRI, couleurs={n: '5d9a46' for n in A}, loin=(120, 420))
VUES = VUES + [('dessous', (-.4, .05, .9), (.05, .6, 0), 38), ('profil', (2.9, .5, .3), (0, .5, 0), 60)]
