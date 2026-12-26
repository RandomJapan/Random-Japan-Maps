# -*- coding: utf-8 -*-
"""Tsubosaka-dera (2026-12-26) : les statues venues d'Inde, le lotus, la vie du Bouddha en bas-relief, l'hortensia. Pour les refaire : fabriquer.py tsubosaka.
- assis (le grand Bouddha, Monju, Fugen, les petits) et debout (le Kannon) : hauts de 3, posés à y = 0, tournés vers +z ; couche : long de 3, la tête vers -x, le visage vers +z, sur son coussin.
  Une seule peau chacun. La tête est grosse et penchée : on les regarde d'en bas.
- lotus : le socle de pétales, rayon 1, haut de 0,5 ; r_… : les sept scènes (5,4 m sur 2,75), leur dalle derrière z = 0 ; hortensia : le massif, rayon 1, ses boules de fleurs (teinte 1)."""
import os, sys, subprocess, tempfile, numpy as np
from sculpture import *
G = {}
K = 3  # (les statues, décrites hautes de 1, sont rendues hautes de 3 : à la soudure, Blender confond les points à moins d'un dixième de millimètre)
grand = lambda f, b, h, pas: peau(lambda P: f(P / K) * K, tuple(K * x for x in b), tuple(K * x for x in h), K * pas, True)
doux = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def tourner(P, c, rx):  # pencher en avant autour de c
    q = P - V(*c); C, S = np.cos(rx), np.sin(rx); return np.stack([q[..., 0], q[..., 1] * C + q[..., 2] * S, -q[..., 1] * S + q[..., 2] * C], -1)
# ---- l'allègement à la loupe : avant lui, le visage et les mains sont grossis (ils comptent donc plus), puis remis à leur taille. L'allègement commun, le même partout, cassait les visages. (pair : les deux moitiés allégées pareil, sinon la bouche part de travers)
ALLEGER = """
import bpy, sys, numpy as np
e, s = sys.argv[-2:]; q = np.load(e); me = bpy.data.meshes.new('m'); me.from_pydata(q['v'].tolist(), [], q['t'].tolist()); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob)
d = ob.modifiers.new('a', 'DECIMATE'); d.ratio = min(1, int(q['n']) / len(me.polygons)); d.use_collapse_triangulate = True; d.use_symmetry = bool(q['pair']); d.symmetry_axis = 'X'
o = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); o.calc_loop_triangles(); np.savez(s, v=np.array([p.co[:] for p in o.vertices], np.float32), t=np.array([f.vertices[:] for f in o.loop_triangles]))
"""
def loupe(v, c, r, s, retour=False):  # autour de c, tout grossit s fois jusqu'à r ; plus loin, tout s'écarte d'autant
    e = v - np.array(c) * K; n = np.maximum(np.linalg.norm(e, axis=1), 1e-9); r = r * K; m = np.where(n < r * s, n / s, n - (s - 1) * r) if retour else np.where(n < r, n * s, n + (s - 1) * r); return np.array(c) * K + e * (m / n)[:, None]
class Fine(dict):
    """Une forme dont la peau est calculée, lissée, puis allégée ici, à la loupe : cible, ses triangles ; loupes : (centre, rayon, fois). (fabriquer.py : n = 0, il n'y touche plus)"""
    def __getitem__(s, c):
        if c != 'm': return dict.__getitem__(s, c)
        from sculpture import calculer; from scipy.sparse import coo_matrix; v, t = calculer(*dict.__getitem__(s, 'm')); v = v.astype(np.float64); L = dict.__getitem__(s, 'loupes'); D = tempfile.mkdtemp()
        i, j = np.r_[t[:, 0], t[:, 1], t[:, 2]], np.r_[t[:, 1], t[:, 2], t[:, 0]]; A = coo_matrix((np.ones(len(i)), (i, j)), shape=(len(v),) * 2).tocsr(); g = np.asarray(A.sum(1)); 
        for _ in range(2): v = .5 * v + .5 * (A @ v) / g
        for l in L: v = loupe(v, *l)
        np.savez(D + '/e.npz', v=v, t=t, n=dict.__getitem__(s, 'cible'), pair=dict.get(s, 'pair', False))
        subprocess.run([os.environ.get('BLENDER', 'D:/Applis/Blender/blender.exe'), '--background', '--factory-startup', '--python-expr', ALLEGER, '--', D + '/e.npz', D + '/s.npz'], capture_output=True, check=True); q = np.load(D + '/s.npz'); v = q['v'].astype(np.float64)
        for l in L[::-1]: v = loupe(v, *l, True)
        return v.astype(np.float32), q['t']
# ---- la tête, dans son repère : le milieu du visage à l'origine, le menton à -1, le regard vers +z. Ronde et large, les joues pleines, le menton net ; les yeux mi-clos, deux arcs, un petit sourire
def crane(q, simple=False):
    if simple: return fondre(ovale(q, (0, .14, -.12), (1.0, .98, .98)), ovale(q, (0, -.22, .04), (.90, .80, .90)), .22)  # (les petites statues : un œuf lisse)
    d = fondre(ovale(q, (0, .14, -.12), (1.0, .98, .98)), ovale(q, (0, -.32, .06), (.88, .62, .82)), .16)
    for s in (-1, 1): d = fondre(d, ovale(q, (s * .46, -.34, .40), (.44, .40, .43)), .14)
    d = fondre(d, ovale(q, (0, -.79, .46), (.28, .18, .25)), .20)
    for s in (-1, 1): d = fondre(d, ovale(q, (s * .41, -.05, .695), (.32, .20, .17)), .12)  # la paupière, pleine
    return d
def devant(f, pts, z0=2.):  # des points du visage (x, y), posés sur sa peau : (x, y, z), en regardant de face
    p = np.array([[x, y, z0] for x, y in pts], np.float32)
    for _ in range(60): p[:, 2] -= np.maximum(f(p), -.1) * .7
    return [tuple(float(c) for c in a) for a in p]
def trait(f, pts, rayons): return [(p, r) for p, r in zip(devant(f, pts), rayons)]
OEIL = [trait(crane, [(s * x, y) for x, y in ((.12, -.11), (.24, -.185), (.41, -.215), (.58, -.17), (.70, -.07))], (.030, .050, .058, .050, .026)) for s in (-1, 1)]
SOURCIL = [trait(crane, [(s * x, y) for x, y in ((.13, .22), (.28, .345), (.47, .375), (.66, .30), (.79, .16))], (.050, .056, .060, .054, .046)) for s in (-1, 1)]
def masque(q, simple=False):  # le nez, petit ; les lèvres, à peine
    d = fondre(crane(q, simple), fil(q, [((0, .16, .84), .040), ((0, -.10, .90), .062), ((0, -.265, .925), .098)], 4, .02), .11); return d if simple else fondre(d, ovale(q, (0, -.57, .75), (.27, .15, .13)), .14)
BOUCHE = trait(masque, ((-.27, -.465), (-.15, -.535), (0, -.560), (.15, -.535), (.27, -.465)), (.034, .042, .045, .042, .034))
SOURCIL = [[((x, y, z - e), r) for ((x, y, z), r), e in zip(l, (.055, .025, .02, .03, .06))] for l in SOURCIL]  # (leurs bouts rentrent dans la peau)
OEIL_PETIT = [trait(lambda q: crane(q, True), [(s * x, y) for x, y in ((.17, -.10), (.28, -.175), (.42, -.205), (.56, -.175), (.67, -.10))], (.050, .062, .066, .062, .048)) for s in (-1, 1)]  # (les petites statues : deux arcs, larges)
def yeux(q, simple=False): O = OEIL_PETIT if simple else OEIL; return np.minimum(fil(q, O[0], 4, .01), fil(q, O[1], 4, .01))
def bouche(q): return fil(q, BOUCHE, 4, .01)
def oreilles(d, q, k=.05):
    for s in (-1, 1): d = fondre(d, fil(q, [((s * .97, .20, -.14), .085), ((s * 1.04, .02, -.12), .105), ((s * 1.01, -.30, -.06), .090), ((s * .97, -.62, .00), .105), ((s * .94, -.82, .03), .095)], 4, .02), k)
    return d
def visage(q, simple=False):
    d = oreilles(masque(q, simple), q)
    if simple: return creuser(d, yeux(q, True), .02)
    for s in (-1, 1): d = fondre(d, np.linalg.norm(q - V(s * .090, -.285, .875), axis=-1) - .068, .08); d = fondre(d, fil(q, SOURCIL[s > 0], 4, .02), .06)
    d = creuser(d, yeux(q), .03); d = creuser(d, bouche(q), .03)
    return fondre(d, np.linalg.norm(q - V(*devant(crane, [(0, .44)])[0]), axis=-1) - .078, .02)
def bille(u, pas, haut):  # des boucles rondes, rangées en rangs réguliers sur une boule (u : la direction)
    lat = np.arcsin(np.clip(u[..., 1], -1, 1)); lon = np.arctan2(u[..., 0], u[..., 2]); i = np.round(lat / pas); b = np.zeros(lat.shape, np.float32)
    for r in (-1, 0, 1):
        l = (i + r) * pas; n = np.maximum(1, np.round(2 * np.pi * np.cos(np.clip(l, -1.57, 1.57)) / pas)); w = 2 * np.pi / n; dl = (np.mod(lon / w + .5 * (i + r), 1) - .5) * w; b = np.maximum(b, np.sqrt(np.clip(1 - ((lat - l) ** 2 + (dl * np.cos(l)) ** 2) / (.60 * pas) ** 2, 0, 1)))
    return b * haut
def bord(q):  # la naissance des cheveux : haute et ronde devant, derrière les oreilles, basse dans la nuque
    a = np.abs(np.arctan2(q[..., 0], q[..., 2] + .12)); return .66 - .06 * np.cos(a * 1.6) * (a < 1) - .56 * doux(.85, 1.50, a) - .62 * doux(1.55, 2.5, a)
def boucles(q, simple=False):  # le crâne aux boucles en coquilles (螺髪), la bosse de la sagesse (肉髻)
    c, r = V(0, .20, -.14), V(1.06, 1.05, 1.06); c2, r2 = V(0, 1.13, -.16), V(.55, .43, .55); u = lambda c: (lambda e: e / np.maximum(np.linalg.norm(e, axis=-1, keepdims=True), 1e-6))(q - c); d = ovale(q, c, r); e = ovale(q, c2, r2)
    if not simple: d = d - bille(u(c), .255, .115) + .04; e = e - bille(u(c2), .44, .105) + .04
    return fondre(-fondre(-d, -(bord(q) - q[..., 1]), .05), e, .05)
def coiffe(q, simple=False):  # les cheveux tirés, le haut chignon, le diadème à trois fleurons (cinq de près)
    x, y, z = q[..., 0], q[..., 1], q[..., 2]; a = np.arctan2(x, z + .12); c = -fondre(-(ovale(q, (0, .20, -.14), (1.05, 1.02, 1.05)) - (0 if simple else .016 * np.cos(a * 16))), -(bord(q) - y), .05)
    c = fondre(c, fil(q, [((0, 1.0, -.15), .46), ((0, 1.30, -.18), .40), ((0, 1.52, -.20), .30)], 3, .05), .10)
    r = np.hypot(x / 1.02, (z + .12) / 1.04); c = fondre(c, np.maximum(np.abs(r - 1.02) - .085, np.abs(y - .66 - .05 * np.cos(a)) - .115), .03)
    for i in (-1, 0, 1) if simple else range(-2, 3):
        an = i * (.75 if simple else .52); h = (.74, .54, .36)[abs(i)]; p = V(np.sin(an) * 1.02, 0, -.12 + np.cos(an) * 1.04); e = q - p; u = e[..., 0] * np.cos(an) - e[..., 2] * np.sin(an); w = e[..., 0] * np.sin(an) + e[..., 2] * np.cos(an)
        t = np.clip((y - .68) / h, 0, 1.2); c = fondre(c, np.maximum(np.maximum(np.abs(u) - (.30 if simple else .235) * np.sqrt(np.clip(1.02 - t ** 1.7, 0, 1)) - .01, np.abs(w + .10 * t) - .085), np.maximum(.60 - y, y - .70 - h)), .04)
    return c if simple else fondre(c, np.linalg.norm(q - V(0, .92, 1.01), axis=-1) - .13, .03)
def tete(P, c, k, penche, kannon=False, simple=False):
    n = np.linalg.norm(P - V(*c), axis=-1); d = (n - 2 * k).astype(np.float32); i = n < 3 * k  # (loin d'elle, sa distance à peu près : six fois plus rapide)
    if i.any(): q = tourner(P[i], c, penche) / k; d[i] = fondre(visage(q, simple), coiffe(q, simple) if kannon else boucles(q, simple), .03) * k
    return d
def main(q, c, u, h, n, r):
    """Une main ouverte aux doigts joints : c, la paume ; u, en travers ; h, vers où vont les doigts ; n, vers où elle regarde."""
    e = q - V(*c); a = np.stack([e @ V(*u), e @ V(*h), e @ V(*n)], -1) / r; d = ovale(a, (0, 0, 0), (.50, .56, .24))
    for k in range(4): x = (k - 1.5) * .25; d = fondre(d, fil(a, [((x * .95, .30, 0), .155), ((x, .80, .02), .150), ((x * 1.02, 1.28 - .10 * abs(k - 1.4), .05), .115)], 2, .03), .05)
    return fondre(d, fil(a, [((.42, -.10, .08), .17), ((.66, .28, .14), .15), ((.70, .62, .16), .11)], 2, .03), .07) * r
def pli(t):  # un pli : large et rond dessus, étroit au fond (t : sa place, un pli par unité)
    c = np.abs(np.sin(np.pi * t)); return np.sqrt(c * c + .02) - .75
# ---- le Bouddha assis : les épaules lisses, trois ou quatre plis larges en U sur la poitrine, d'autres le long des jambes croisées ; les mains l'une sur l'autre dans le giron
TETE_ASSIS = ((0, .812, .055), .150, .20)
def buste(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = fondre(ovale(P, (0, .33, -.03), (.205, .27, .150)), ovale(P, (0, .455, -.005), (.225, .150, .150)), .09)
    return d - .0150 * pli((y - 1.9 * x * x) / .066 + .35) * doux(.0, .06, z) * doux(.215, .25, y) * doux(.50, .455, y - .30 * np.abs(x))
COL = [((-.092, .615, -.030), .018), ((-.110, .560, .070), .020), ((-.070, .490, .135), .021), ((0, .458, .150), .021), ((.070, .490, .135), .021), ((.110, .560, .070), .020), ((.092, .615, -.030), .018)]
def assis(P, simple=False):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); d = buste(P)
    for s in (-1, 1): d = fondre(d, fil(P, [((s * .02, .555, -.02), .085), ((s * .13, .545, -.022), .092), ((s * .225, .505, -.02), .096), ((s * .300, .395, -.005), .090), ((s * .325, .290, .045), .086)], 4, .03), .04)
    # les manches : l'avant-bras vers le giron, l'étoffe qui tombe sur la cuisse, deux larges plis
    for s in (-1, 1):
        m = fil(P, [((s * .325, .290, .045), .086), ((s * .290, .240, .135), .074), ((s * .205, .222, .215), .058), ((s * .125, .222, .255), .044)], 4, .03); m = fondre(m, ovale(P, (s * .300, .185, .110), (.105, .115, .140)), .05)
        d = fondre(d, m - .0110 * pli((ax * .55 - y * .85 + z * .35) / .075) * doux(.36, .26, y) * doux(.17, .22, ax), .035)
    # les jambes croisées : la droite devant ; les plis suivent les tibias
    j = ovale(P, (0, .078, .040), (.455, .100, .270))
    for s in (-1, 1): j = fondre(j, ovale(P, (s * .345, .095, .150), (.145, .098, .155)), .06)
    j = fondre(j, fil(P, [((.38, .092, .200), .082), ((.18, .080, .290), .076), ((-.06, .062, .325), .058)], 4, .03), .03); j = fondre(j, fil(P, [((-.38, .092, .205), .084), ((-.16, .102, .305), .080), ((.10, .092, .335), .064), ((.21, .080, .315), .050)], 4, .03), .012)
    j = j - .0120 * pli((y - .34 * x * x + .04 * x) / .058 + .2) * doux(.14, .24, z) * doux(.47, .38, ax) * doux(.012, .035, y)
    d = fondre(d, j, .025)
    # la poitrine nue dans le col en U, son bord rond
    d = fondre(d, ovale(P, (0, .535, .010), (.105, .105, .105)), .02); d = fondre(d, fil(P, COL, 4, .008), .008)
    # les mains, l'une sur l'autre, penchées vers nous : les quatre doigts de la droite, les pouces qui se touchent au-dessus (定印)
    d = fondre(d, ovale(P, (0, .185, .245), (.225, .060, .085)), .02)  # (l'étoffe sous les mains : pas de jour entre elles et les jambes)
    for s in (-1, 1): d = fondre(d, ovale(P, (s * .088, .222, .282), (.062, .046, .040)), .012)
    for k in range(4): d = fondre(d, boudin(P, (-.066, .252 - k * .0225, .296 + k * .0085), (.078 - .012 * abs(k - 1), .256 - k * .0235, .298 + k * .0085), .0165, .0140), .0040)
    for s in (-1, 1): d = fondre(d, fil(P, [((s * .108, .262, .284), .022), ((s * .056, .290, .296), .019), ((s * .009, .296, .302), .0165)], 4, .01), .008)
    c, k, a = TETE_ASSIS; d = fondre(d, boudin(P, (0, .52, -.012), (0, .72, .030), .080, .070), .025)
    if not simple:
        for h in (.618, .640): d = creuser(d, np.hypot(np.hypot(x, z - .012) - .078, y - h + .25 * z) - .003, .005)
    return np.maximum(fondre(d, tete(P, c, k, a, False, simple), .008), -.015 - y)
G['assis'] = Fine(pair=True, m=grand(assis, (-.56, -.06, -.36), (.56, 1.12, .52), .0036), n=0, cible=10400, loupes=[(TETE_ASSIS[0], .24, 2.7), ((0, .24, .30), .15, 1.5)])
G['assisPetit'] = Fine(pair=True, m=grand(lambda P: assis(P, True), (-.56, -.06, -.36), (.56, 1.12, .52), .0042), n=0, cible=2600, loupes=[(TETE_ASSIS[0], .22, 5.)])
# ---- le Kannon debout : la longue robe, l'écharpe qui fait deux boucles devant et tombe des coudes, la main levée, le vase
TETE_KANNON = ((0, .862, .026), .083, .24)
def debout(P, simple=False):
    y = P[..., 1]; q = P.copy(); q[..., 0] = P[..., 0] - .010 * np.sin(np.clip(y, 0, .8) * 4.2); x, z = q[..., 0], q[..., 2]; a = np.arctan2(x / 1.15, z); n = 5 if simple else 7
    t = np.clip((.60 - y) / .60, 0, 1.05); rx = .080 + .046 * t ** 1.25; rz = .064 + .044 * t ** 1.25
    d = np.maximum((np.sqrt((x / rx) ** 2 + (z / rz) ** 2) - 1) * np.minimum(rx, rz) * .92 - .0085 * (.15 + .85 * t) * pli(a * n / np.pi), y - .64); d = np.maximum(d, .012 - y)
    for s in (-1, 1): d = fondre(d, ovale(q, (s * .042, .012, .098), (.034, .024, .052)), .010)
    d = np.maximum(d, -.012 - y)
    b = ovale(q, (0, .650, .0), (.088, .110, .068)); b = fondre(b, ovale(q, (0, .705, .004), (.104, .066, .074)), .03)
    for s in (-1, 1): b = fondre(b, ovale(q, (s * .100, .725, -.004), (.048, .040, .046)), .03)
    d = fondre(d, b, .025)
    d = fondre(d, np.maximum(np.abs(np.sqrt((x / .088) ** 2 + (z / .072) ** 2) - 1) * .07 - .008, np.abs(y - .585) - .014), .008)  # la ceinture, son nœud, ses deux pans
    d = fondre(d, ovale(q, (0, .585, .074), (.024, .018, .016)), .008)
    d = fondre(d, fil(q, [((0, .575, .076), .014), ((.001, .51, .083), .018), ((0, .455, .089), .012)], 3, .01), .014)
    # les bras, leurs manches ; la droite levée devant la poitrine, la gauche tient le vase
    d = fondre(d, fil(q, [((-.112, .728, -.004), .044), ((-.146, .640, .000), .042), ((-.150, .575, .030), .040), ((-.122, .610, .085), .030), ((-.105, .645, .108), .022)], 4, .02), .022)
    d = fondre(d, main(q, (-.100, .682, .118), (1, 0, 0), (0, 1, 0), (0, 0, 1), .038), .010)
    d = fondre(d, fil(q, [((.112, .728, -.004), .044), ((.148, .640, -.004), .042), ((.154, .560, .020), .040), ((.132, .535, .080), .029), ((.112, .528, .108), .022)], 4, .02), .022)
    v = fil(q, [((.104, .442, .118), .020), ((.104, .468, .118), .031), ((.104, .500, .118), .024), ((.104, .540, .118), .013), ((.104, .572, .118), .014), ((.104, .584, .118), .021)], 3, .006); d = fondre(d, v, .006)
    d = fondre(d, ovale(q, (.108, .528, .134), (.034, .021, .017)), .008)
    # l'écharpe céleste (天衣) : des épaules, deux boucles devant la robe, puis des coudes jusqu'aux pieds
    for h, l, r in ((.395, .118, .0135), (.255, .128, .0145)):
        d = fondre(d, fil(q, [((-l - .018, h + .165, .020), r), ((-l * .80, h + .060, .070), r), ((-l * .40, h + .010, .100), r * 1.1), ((0, h - .004, .108), r * 1.15), ((l * .40, h + .010, .100), r * 1.1), ((l * .80, h + .060, .070), r), ((l + .018, h + .165, .020), r)], 4, .008), .012)
    for s in (-1, 1):
        d = fondre(d, fil(q, [((s * .158, .575, .010), .032), ((s * .168, .47, .004), .030), ((s * .160, .34, .010), .026), ((s * .162, .21, .004), .027), ((s * .150, .09, .010), .028), ((s * .152, .012, .012), .022)], 4, .012), .026)
        if not simple: d = fondre(d, fil(q, [((s * .064, .805, -.030), .015), ((s * .084, .762, .022), .013), ((s * .090, .715, .052), .009), ((s * .086, .680, .062), .005)], 3, .008), .008)  # les cheveux sur les épaules
    d = np.maximum(d, -.012 - y)
    d = fondre(d, fil(q, [((-.062, .765, .040), .0085), ((-.040, .725, .076), .0095), ((0, .708, .086), .0120), ((.040, .725, .076), .0095), ((.062, .765, .040), .0085)], 4, .004), .005)
    c, k, a = TETE_KANNON; d = fondre(d, boudin(q, (0, .72, -.004), (0, .81, .014), .042, .038), .018)
    return fondre(d, tete(q, c, k, a, True, simple), .005)
G['debout'] = Fine(m=grand(debout, (-.24, -.04, -.17), (.24, 1.07, .21), .0025), n=0, cible=8400, loupes=[(TETE_KANNON[0], .135, 3.8), ((-.10, .70, .118), .06, 1.8)])
G['deboutPetit'] = Fine(m=grand(lambda P: debout(P, True), (-.24, -.04, -.17), (.24, 1.07, .21), .0030), n=0, cible=2800, loupes=[(TETE_KANNON[0], .125, 7.)])
# ---- le Bouddha couché (涅槃) : sur le côté droit, la tête sur la main, le visage vers +z ; le flanc lisse, cinq longs plis de l'épaule aux chevilles
TETE_COUCHE = ((-.413, .124, .008), .064, .08); debout_ = lambda P: np.stack([P[..., 1] - .124 + 0., -(P[..., 0] + .413), P[..., 2]], -1) + V(0, 0, 0)
def couche(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    d = fil(P, [((-.270, .112, -.002), .092), ((-.180, .106, .000), .094), ((-.060, .092, .000), .080), ((.050, .096, .000), .085), ((.180, .080, .002), .070), ((.310, .066, .004), .054), ((.420, .058, .004), .046)], 5, .03)
    d = fondre(d, ovale(P, (-.245, .150, -.004), (.085, .070, .068)), .05); dessus = np.interp(x, (-.30, -.18, -.06, .05, .18, .31, .43), (.215, .205, .178, .184, .154, .122, .104)).astype(np.float32)
    d = d - .0135 * pli(np.clip(y / dessus, 0, 1.3) * 3.6 + .15 * np.sin(x * 7) + .3) * doux(-.27, -.12, x) * doux(.445, .40, x) * doux(-.01, .02, z) * (.55 + .45 * doux(.44, .1, x))
    d = fondre(d, fil(P, [((.428, .014, .030), .015), ((.436, .056, .050), .017), ((.430, .100, .026), .016), ((.426, .108, -.022), .014)], 4, .01), .010)  # l'ourlet
    for h in (.034, .086):  # les pieds joints, leurs orteils
        d = fondre(d, ovale(P, (.458, h, .030), (.026, .024, .062)), .012)
        for k in range(5): d = fondre(d, np.linalg.norm(P - V(.462, h + (k - 2) * .0092, .093 - .003 * abs(k - 1.5)), axis=-1) - .0088, .006)
    # le bras gauche le long du flanc, lisse, la main à plat sur la cuisse ; le droit replié, la paume sous la joue
    d = fondre(d, fil(P, [((-.285, .178, .010), .046), ((-.200, .176, .040), .040), ((-.105, .160, .062), .034), ((-.010, .152, .072), .026)], 5, .012), .014)
    d = fondre(d, ovale(P, (.022, .146, .080), (.036, .026, .015)), .008)
    for k in range(4): d = fondre(d, boudin(P, (.036, .128 + k * .0125, .083 - abs(k - 1) * .001), (.090 - .005 * abs(k - 2), .120 + k * .0125, .078), .0078, .0064), .0025)
    d = fondre(d, fil(P, [((-.300, .045, .030), .040), ((-.255, .040, .105), .036), ((-.320, .046, .092), .030), ((-.378, .050, .070), .020)], 4, .012), .016)
    c = np.abs(P - V(-.425, .022, -.002)) - V(.074, .012, .066); d2 = np.linalg.norm(np.maximum(c, 0), axis=-1) + np.minimum(c.max(-1), 0) - .018 + .010 * doux(.0, .09, np.abs(x + .425)) - .004; d = fondre(d, d2, .008)  # le coussin
    d = fondre(d, ovale(P, (-.405, .058, .050), (.046, .012, .032)), .006)
    d = fondre(d, boudin(P, (-.36, .122, .000), (-.27, .118, -.002), .034, .046), .014)
    t = np.stack([y - .124, -(x + .413), z - .008], -1)  # la tête : son haut vers -x, sa gauche vers +y
    return np.maximum(fondre(d, tete(t, (0, 0, 0), TETE_COUCHE[1], TETE_COUCHE[2]), .005), -.004 - y)
G['couche'] = Fine(m=grand(couche, (-.56, -.03, -.13), (.52, .29, .18), .0023), n=0, cible=7400, loupes=[(TETE_COUCHE[0], .10, 5.), ((.05, .145, .08), .05, 1.6), ((.462, .06, .08), .06, 1.5)])
# ---- le socle de lotus : deux rangs de pétales, un seul bloc
def lotus(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = np.hypot(x, z); a = np.arctan2(x, z); d = np.maximum(r - .80 - .06 * np.clip(y / .5, 0, 1), np.maximum(-.02 - y, y - .44))
    for n, dec, r0, h0, h1, l in ((12, 0, .88, .02, .34, .230), (12, .5, .80, .14, .50, .215)):
        an = (np.mod(a / (2 * np.pi) * n + dec, 1) - .5) * 2 * np.pi / n; u = np.sin(an) * r; w = np.cos(an) * r; t = np.clip((y - h0) / (h1 - h0), -.3, 1.3)
        la = l * np.clip(1.05 - np.clip(t, 0, 1.05) ** 2.2, 0, 1) ** .62 * (.80 + .30 * np.clip(t, 0, 1)); m = np.clip(np.abs(u) / np.maximum(la, 1e-3), 0, 1); rc = r0 + .13 * np.clip(t, 0, 1.2) ** 1.6 + .045 * np.sin(np.pi * np.clip(t, 0, 1))
        d = fondre(d, np.maximum(np.maximum(np.abs(u) - la, np.maximum(h0 - .03 - y, y - h1)) * .75, np.abs(w - rc + .05) - .055 * (1.15 - m ** 2)), .010)
    return np.maximum(np.maximum(d, -.02 - y), y - .50)
G['lotus'] = dict(m=peau(lotus, (-1.12, -.08, -1.12), (1.12, .60, 1.12), .0145, True), n=1500)
# ---- la vie du Bouddha (仏伝図) : sept scènes ; x de 0 à 560, y du haut (0) vers le bas (300) comme sur le dessin de l'autre style ; ici en mètres
E = 2.75 / 300; LX = 5.4 / E
class Scene:
    gros = 0.
    def __init__(s): s.L = []
    def plus(s, f, c, r, k=.02): e = max(1., s.gros / .11); s.L.append(((lambda q: f(np.stack([q[..., 0], q[..., 1], (q[..., 2] - .05) * e + .05], -1)) / e ** .5) if e > 1 else f, c, r, k))  # (une grosse figure reste plate : c'est un bas-relief)
    def pt(s, x, y, z=0.): return (x * E - 2.7, (300 - y) * E, z)
    def boule(s, x, y, r, z=.05, ep=1., k=.02, ry=None):
        c = s.pt(x, y, z); R = (r * E, (ry or r) * E, r * E * ep); s.plus(lambda q: ovale(q, c, R), c, max(R), k)
    def fil(s, pts, k=.02, n=3):
        p = [(s.pt(x, y, z), r * E) for x, y, r, z in pts]; m = np.mean([a for a, _ in p], 0); R = max(np.abs(np.array(a) - m).max() + r for a, r in p); s.plus(lambda q: fil(q, p, n, .01), m, R, k)
    def tete(s, x, y, k, aureole, z):
        if aureole:
            c = s.pt(x, y, .0); r = 27 * k * E; s.plus(lambda q: np.maximum(np.hypot(q[..., 0] - c[0], q[..., 1] - c[1]) - r, np.abs(q[..., 2] - .035) - .030 - .016 * (np.hypot(q[..., 0] - c[0], q[..., 1] - c[1]) > r * .80)), c, r + .05, .006)
        s.boule(x, y, 16 * k, z, .95, .01, 17.5 * k); s.boule(x, y - 17 * k, 8 * k, z - .01, 1, .01)
    def debout(s, *a, **o): s.gros = 14 * E * (a[2] if len(a) > 2 else 1.); s._debout(*a, **o); s.gros = 0.
    def assis(s, *a, **o): s.gros = 14 * E * (a[2] if len(a) > 2 else 1.); s._assis(*a, **o); s.gros = 0.
    def _debout(s, x, y, k=1., aureole=False, bras=1, z=.055):
        s.tete(x, y - 108 * k, k, aureole, z + .035)
        s.fil([(x, y - 86 * k, 17 * k, z), (x, y - 60 * k, 15 * k, z + .012), (x, y - 30 * k, 18 * k, z), (x, y - 8 * k, 21 * k, z - .01)], .02)
        s.fil([(x + 15 * k, y - 84 * k, 6.5 * k, z), (x + 24 * k, y - 62 * k, 6 * k, z + .02), (x + 8 * k, y - (72 if bras else 50) * k, 5 * k, z + .09)], .012)
        s.fil([(x - 15 * k, y - 84 * k, 6.5 * k, z), (x - 24 * k, y - 60 * k, 6 * k, z + .02), (x - 9 * k, y - (56 if bras else 50) * k, 5 * k, z + .09)], .012)
        for u in (-1, 1): s.fil([(x + u * 7 * k, y - 48 * k, 3.4 * k, z + .115 * k ** .5), (x + u * 10 * k, y - 8 * k, 3.4 * k, z + .125 * k ** .5)], .012)
    def _assis(s, x, y, k=1., aureole=False, z=.05):
        s.tete(x, y - 78 * k, k, aureole, z + .035); s.fil([(x, y - 58 * k, 18 * k, z), (x, y - 34 * k, 17 * k, z), (x, y - 18 * k, 18 * k, z)], .02)
        s.fil([(x - 32 * k, y - 10 * k, 9.5 * k, z), (x, y - 9 * k, 11 * k, z + .03), (x + 32 * k, y - 10 * k, 9.5 * k, z)], .02)
        for u in (-1, 1): s.fil([(x + u * 17 * k, y - 57 * k, 7 * k, z), (x + u * 25 * k, y - 34 * k, 6.5 * k, z + .01), (x + u * 7 * k, y - 23 * k, 5 * k, z + .08)], .012)
    def arbre(s, x, y, k=1.):
        s.fil([(x - 3 * k, y, 9 * k, .02), (x + 2 * k, y - 60 * k, 6 * k, .03), (x, y - 125 * k, 6 * k, .03)], .02)
        for dx, dy, r in ((0, -148, 30), (-34, -138, 23), (34, -138, 23), (-20, -168, 24), (22, -170, 24), (-52, -128, 15), (52, -128, 15)): s.boule(x + dx * k, y + dy * k, r * k, .035, .55, .022, r * .82 * k)
    def cheval(s, x, y, k=1.):
        s.fil([(x - 40 * k, y - 62 * k, 17 * k, .06), (x, y - 58 * k, 17 * k, .07), (x + 38 * k, y - 64 * k, 17 * k, .06)], .02)
        for dx, g in ((-42, -3), (-28, 5), (28, -3), (42, 8)): s.fil([(x + dx * k, y - 52 * k, 7.5 * k, .05 + .01 * g / 5), (x + (dx + g) * k, y - 26 * k, 5 * k, .06), (x + (dx + g * .3) * k, y - 3 * k, 5 * k, .05)], .015)
        s.fil([(x + 44 * k, y - 72 * k, 13 * k, .06), (x + 60 * k, y - 100 * k, 9.5 * k, .07), (x + 72 * k, y - 116 * k, 9 * k, .07), (x + 88 * k, y - 102 * k, 6 * k, .08)], .02); s.fil([(x - 56 * k, y - 68 * k, 6 * k, .05), (x - 70 * k, y - 48 * k, 6 * k, .05), (x - 70 * k, y - 22 * k, 3 * k, .04)], .015); s.fil([(x + 66 * k, y - 122 * k, 3.5 * k, .08), (x + 64 * k, y - 133 * k, 2.5 * k, .08)], .01)
    def cerf(s, x, y, k=1.):
        s.fil([(x - 16 * k, y - 28 * k, 9 * k, .05), (x + 14 * k, y - 28 * k, 9 * k, .05), (x + 24 * k, y - 46 * k, 5.5 * k, .06), (x + 34 * k, y - 50 * k, 4.5 * k, .07)], .015)
        for dx in (-17, -9, 9, 16): s.fil([(x + dx * k, y - 22 * k, 4 * k, .05), (x + dx * k, y - 2 * k, 3.4 * k, .05)], .01)
        for u in (0, 7): s.fil([(x + (24 + u) * k, y - 52 * k, 2.8 * k, .06), (x + (20 + u * 1.4) * k, y - 72 * k, 2.6 * k, .05)], .01)
    def nuage(s, x, y, k=1.):
        for dx, r in ((-28, 12), (-9, 17), (12, 15), (30, 10)): s.boule(x + dx * k, y, r * k, .02, .5, .02, r * .7 * k)
    def lotus(s, x, y, k=1.):
        for a in (-.95, -.48, 0, .48, .95): s.fil([(x, y, 3 * k, .04), (x + np.sin(a) * 14 * k, y - np.cos(a) * 14 * k, 5.2 * k, .045), (x + np.sin(a) * 26 * k, y - np.cos(a) * 26 * k, 2 * k, .05)], .008)
    def boite(s, x0, y0, x1, y1, z, k=.012):
        a, b = s.pt(x0, y1), s.pt(x1, y0); c = V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z / 2); h = V((b[0] - a[0]) / 2, (b[1] - a[1]) / 2, z / 2) - .012
        def f(q): e = np.abs(q - c) - h; return np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - .012
        s.plus(f, c, float(max(h)) + .02, k)
    def maison(s, x, y, l, h):
        s.boite(x - l / 2, y - h, x + l / 2, y, .07); s.boite(x - l * .16, y - h * .55, x + l * .16, y, .10); s.fil([(x - l * .72, y - h + 4, 5, .07), (x - l * .3, y - h - l * .16, 9, .08), (x, y - h - l * .40, 6, .08), (x + l * .3, y - h - l * .16, 9, .08), (x + l * .72, y - h + 4, 5, .07)], .02)
        s.boule(x, y - h - 4, l * .34, .04, .5, .02, l * .22)
    def __call__(s, P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; e = np.stack([np.abs(x) - 2.70, np.abs(y - 1.375) - 1.375, np.abs(z + .05) - .05], -1); d = np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) + .006 * np.cos(x * 11 + np.sin(y * 7)) * np.cos(y * 12 + np.sin(x * 5)) * (z > -.05)
        for f, c, r, k in s.L: d = ajouter(d, P, f, c, r, k)
        cadre = np.maximum(np.maximum(np.maximum(np.abs(x) - 2.70, np.abs(y - 1.375) - 1.375), np.abs(z - .035) - .055), np.minimum(2.62 - np.abs(x), np.minimum(y - .075, 2.675 - y))); d = fondre(d, cadre, .008)
        return np.maximum(np.maximum(d, np.maximum(z - .185, -.10 - z)), np.maximum(np.abs(x) - 2.70, np.abs(y - 1.375) - 1.375))
def scenes():
    L = LX; S = {}
    def neuve(nom): s = Scene(); S[nom] = s; s.nuage(L * .2, 34); s.nuage(L * .78, 42, .8); return s
    s = neuve('naissance'); s.arbre(L * .30, 285); s.debout(L * .30 + 22, 280, 1.15); s.debout(L * .62, 274, .62, True, z=.07); s.fil([(L * .62 + 12, 226, 4, .10), (L * .62 + 16, 190, 3.4, .10)], .01); s.debout(L * .80, 280, .98); s.debout(L * .12, 282, .92); s.debout(L * .47, 284, .74); s.lotus(L * .62, 292, 1.25); s.lotus(L * .54, 292, .9); s.lotus(L * .70, 292, .9)
    s = neuve('portes'); s.maison(L * .14, 288, 66, 130); s.debout(L * .31, 284, .92); s.fil([(L * .31 + 30, 286, 3.6, .08), (L * .31 + 28, 170, 3.4, .08)], .01)
    s.boite(L * .55 - 44, 206, L * .55 + 66, 246, .12); s.debout(L * .55 + 10, 212, .66, True)
    for dx in (-14, 42):
        c = s.pt(L * .55 + dx, 262, .0); r = 24 * E; s.plus(lambda q, c=c, r=r: np.maximum(np.minimum(np.maximum(np.hypot(q[..., 0] - c[0], q[..., 1] - c[1]) - r, r * .74 - np.hypot(q[..., 0] - c[0], q[..., 1] - c[1])), np.minimum(np.abs(np.cos(np.arctan2(q[..., 0] - c[0], q[..., 1] - c[1]) * 3)) * np.hypot(q[..., 0] - c[0], q[..., 1] - c[1]) * .33 - .016, np.hypot(q[..., 0] - c[0], q[..., 1] - c[1]) - .045)), np.maximum(np.hypot(q[..., 0] - c[0], q[..., 1] - c[1]) - r, np.abs(q[..., 2] - .08) - .06)), c, r + .1, .006)
    s.cheval(L * .82, 286, .92); s.debout(L * .43, 286, .70)
    s = neuve('depart'); s.maison(L * .13, 288, 74, 122); s.cheval(L * .45, 266, 1.18); s.debout(L * .45, 202, .74, True, z=.085); s.boule(L * .82, 66, 27, .02, .4); s.debout(L * .72, 284, .84); s.nuage(L * .40, 288, 1.3); s.nuage(L * .56, 290, 1.0)
    s = neuve('ascese'); s.arbre(L * .15, 288, .95); s.assis(L * .5, 284, 1.45, True); s.arbre(L * .86, 288, .85); s.assis(L * .29, 288, .72); s.assis(L * .71, 288, .72); s.nuage(L * .5, 288, 1.7)
    s = neuve('eveil'); s.arbre(L * .5, 300, 1.50); s.assis(L * .5, 280, 1.30, True, z=.085); s.lotus(L * .5, 296, 1.3); s.lotus(L * .43, 296, 1.0); s.lotus(L * .57, 296, 1.0)
    for x, k in ((.12, .92), (.25, .74), (.88, .92), (.75, .74)): s.debout(L * x, 284, k)
    s = neuve('sermon'); s.assis(L * .5, 262, 1.35, True); s.boite(L * .5 - 66, 262, L * .5 + 66, 288, .10); s.boule(L * .5, 96, 25, .01, .35)
    for dx in (-.32, -.19, .19, .32): s.assis(L * (.5 + dx), 288, .76)
    s.cerf(L * .08, 288, 1.15); s.cerf(L * .90, 288, 1.15)
    s = neuve('nirvana'); s.arbre(L * .10, 288, 1.05); s.arbre(L * .90, 288, 1.05); s.boite(L * .22, 214, L * .78, 250, .13)
    s.fil([(L * .32, 196, 15, .09), (L * .42, 194, 21, .10), (L * .54, 198, 18, .10), (L * .66, 202, 14, .09), (L * .74, 205, 11, .09)], .03); s.tete(L * .27, 194, 1.15, True, .10); s.fil([(L * .36, 182, 6, .15), (L * .46, 186, 6, .17), (L * .54, 190, 5, .16)], .015)
    for dx in (-.19, -.065, .065, .19): s.assis(L * (.5 + dx), 290, .62, z=.08)
    s.boule(L * .5, 74, 20, .01, .4)
    return S
SCENES = scenes(); globals().update({'r_' + n: s for n, s in SCENES.items()})
for n in SCENES: G['r_' + n] = dict(m=peau(SCENES[n], (-2.80, -.10, -.16), (2.80, 2.85, .28), .022, True), n=1500)
# ---- l'hortensia : un massif bas et rond, ses feuilles en écailles ; ses fleurs en boules serrées de petits fleurons
TETES = [(0, .74, .10, .30), (-.44, .60, .34, .27), (.46, .58, .28, .28), (.08, .48, .72, .27), (-.62, .42, -.22, .26), (.58, .46, -.34, .26), (-.10, .62, -.52, .27), (-.72, .24, .34, .22), (.76, .24, .12, .22)]
def fleurs(P):
    d = np.full(P.shape[:-1], 9., np.float32)
    for i, (x, y, z, r) in enumerate(TETES):
        q = P - V(x, y, z); n = np.linalg.norm(q, axis=-1); u = q / np.maximum(n, 1e-6)[..., None]; a = np.arctan2(u[..., 0], u[..., 2]) + i; e = u[..., 1]; d = np.minimum(d, n - r - .026 * np.cos(a * 7) * np.cos(e * 8.5 + i))
    return d
def hortensia(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x, z); d = ovale(P, (0, .20, 0), (.92, .56, .86)) - .085 * np.abs(np.cos(a * 5 + 4 * y)) * np.abs(np.cos(y * 7 + a * 2)) + .03; return np.maximum(fondre(d, fleurs(P), .02), -.04 - y)
G['hortensia'] = dict(m=peau(hortensia, (-1.15, -.12, -1.15), (1.15, 1.22, 1.15), .020, True), n=1000)
def scene(P, base=None):
    f = globals().get(base and base.replace('Petit', '')); simple = base and base.endswith('Petit'); g = base and base.replace('Petit', '') in ('assis', 'debout', 'couche')
    return np.minimum((f(P / K, True) if simple else f(P / K)) * K if g else f(P), P[..., 1] + .10) if base in G else P[..., 1] + 9
def teinte(nom, v, n, k):
    """0 : la pierre claire ; 1 : la patine (les creux, ce qui regarde le ciel, le pied, les cheveux) ; les scènes : leur fond ; l'hortensia : ses fleurs."""
    simple = nom.endswith('Petit'); nom = nom.replace('Petit', '')
    if nom in ('assis', 'debout', 'couche'): v = v / K
    x, y, z = v.T; b = .5 + .5 * np.sin(x * 9.3 + 1.1 + y * 6.1) * np.cos(z * 8.9 - .4 + y * 5.3)
    if nom == 'hortensia': return (fleurs(v) < .045).astype(np.float32)
    if nom[:2] == 'r_': return np.clip((.040 - z) / .03, 0, 1).astype(np.float32)
    c = np.clip((.80 - k) / .35, 0, 1); h = np.clip((n[:, 1] - .6) / .3, 0, 1) * b * .45
    if nom == 'lotus': return np.clip(c * .8 + h * .5 + np.clip((.10 - y) / .2, 0, 1) * b, 0, 1).astype(np.float32)
    if nom == 'couche': q = tourner(np.stack([y - .124, -(x + .413), z - .008], -1), (0, 0, 0), TETE_COUCHE[2]) / TETE_COUCHE[1]; pied = 0
    else: o, r, a = TETE_ASSIS if nom == 'assis' else TETE_KANNON; q = tourner(v, o, a) / r; pied = np.clip((.08 - y) / .10, 0, 1) * b if nom == 'assis' else np.clip((.16 - y) / .20, 0, 1) * b
    f = visage(q, simple); g = coiffe(q, simple) if nom == 'debout' else boucles(q, simple); tet = (np.abs(q) < 2.4).all(-1) & (np.minimum(f, g) < .10); chev = tet & (g < f)
    o = np.where(tet, np.where(chev, .55, c * .35), np.maximum(np.maximum(c * .7, h), pied))
    e = yeux(q, simple); o = np.where(tet, np.maximum(o, np.clip((.012 - e) / .05, 0, 1) if simple else (e < .014)), o)  # les yeux mi-clos, la bouche : un trait sombre, qu'on lit de loin
    if not simple: o = np.where(tet & (bouche(q) < .012), .9, o)
    return np.clip(o, 0, 1).astype(np.float32)
ECHELLE = 1
COULEURS = {k: 'd6d0c0' for k in G}; COULEURS['hortensia'] = '8a86c8'; LOIN = dict(assis=800, debout=800, couche=600, assisPetit=260, deboutPetit=280, lotus=170, hortensia=150, **{'r_' + n: 300 for n in SCENES}); CALOTTES = (); MIETTES = {}; LISSER = {k: 1 for k in G}
DECALE = dict(assisPetit=-9.6, deboutPetit=-12, assis=0, debout=3.3, couche=-3.6, lotus=6.2, hortensia=9, **{'r_' + n: 12 + 6 * i for i, n in enumerate(SCENES)})
VUES = (('assis', (1.05, .30, 7.2), (0, 1.56, 0), 60), ('visage', (.30, 1.5, 3.0), (0, 2.34, .15), 70), ('debout', (4.35, .15, 6.6), (3.3, 1.56, 0), 60), ('kannon', (3.54, 1.65, 2.16), (3.3, 2.52, .09), 70), ('couche', (-3.75, 1.35, 5.7), (-3.6, .30, 0), 48), ('tete', (-4.65, .66, 1.86), (-4.8, .33, 0), 60),
        ('lotus', (6.2, 1.5, 4.4), (6.2, .2, 0), 60), ('hortensia', (9.0, 1.7, 4.0), (9.0, .45, 0), 60), ('sermon', (42, 1.4, 9.), (42, 1.375, 0), 60), ('petit', (-9.3, 1.6, 7.2), (-9.6, 1.5, 0), 55), ('petitk', (-11.7, 1.6, 7.2), (-12, 1.5, 0), 55), ('eveil', (36, 1.4, 9.), (36, 1.375, 0), 60)) 
