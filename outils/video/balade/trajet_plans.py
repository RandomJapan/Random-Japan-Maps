# -*- coding: utf-8 -*-
"""Les plans du trajet « 17 vrais lieux, une seule caméra » (trajet.py). 132 battements par minute : une coupe, un temps.
Une clé : (temps depuis la coupe d'entrée, œil, vers quoi regarder[, champ]). Repères des lieux : x vers l'est, z vers le sud, en mètres.
On passe une porte un peu après le temps (RETARD) : c'est quand le lieu suivant remplit l'image, juste avant, que l'œil voit la coupe."""
import math

B = 60 / 132  # un temps de la musique
RETARD = 0.07
b = lambda k: k * B + (RETARD if k else 0)


def rect(a, c, y0, y1):
    """Un panneau debout, de a à c (x, z ; de gauche à droite quand on y entre), de y0 à y1."""
    return [[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]]


# La ligne des 123 torii de Motonosumi (motonosumi.js) : la même courbe, du haut (0) jusqu'au roc (L)
LIGNE = [[0, 11.6], [0.2, 9.8], [1.6, 8.0], [4.6, 6.6], [9.2, 5.4], [14.4, 4.2], [19.6, 2.8], [24.6, 1.2], [28.6, -0.8], [30.8, -3.6],
         [30.6, -6.8], [28.2, -9.0], [24.2, -10.3], [18.4, -12.4], [11.8, -15.4], [5.2, -18.8], [-0.6, -22.6], [-5.4, -26.6], [-9.0, -30.6], [-10.4, -32.4]]


def _ligne():
    P, pts = LIGNE, []
    for i in range(len(P) - 1):
        p = [P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]]
        for k in range(40):
            u = k / 40
            pts.append([0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * u + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * u * u + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * u ** 3) for c in (0, 1)])
    pts.append(P[-1]); cum = [0.0]
    for q, r in zip(pts, pts[1:]): cum.append(cum[-1] + math.hypot(r[0] - q[0], r[1] - q[1]))
    return pts, cum


PTS, CUM = _ligne(); L = CUM[-1]
Y_HAUT, Y_ROC = 26.0, 8.6


def torii(reste, haut):
    """Le point de la ligne à tant de mètres de son bout, à cette hauteur au-dessus des marches."""
    s = L - reste
    if s >= L: d = s - L; (x0, z0), (x1, z1) = PTS[-6], PTS[-1]; n = math.hypot(x1 - x0, z1 - z0); return [x1 + (x1 - x0) / n * d, Y_ROC + haut, z1 + (z1 - z0) / n * d]
    i = next(k for k in range(len(CUM) - 1) if CUM[k + 1] >= s); u = (s - CUM[i]) / (CUM[i + 1] - CUM[i])
    return [PTS[i][0] + (PTS[i + 1][0] - PTS[i][0]) * u, Y_HAUT + (Y_ROC - Y_HAUT) * s / L + haut, PTS[i][1] + (PTS[i + 1][1] - PTS[i][1]) * u]


# Le tunnel d'Aogashima : son milieu, sa direction vers le cratère
_T = (-45.7, -34.8); _F = (0.795, 0.606)
ao = lambda d, y, c=0: [_T[0] + _F[0] * d + 0.606 * c, y, _T[1] + _F[1] * d - 0.795 * c]

# Les scènes jouées : du JavaScript, joué juste avant la première image filmée (elan : le temps entre elle et la coupe d'entrée)
# L'averse à Dōgo : les quatre habitants qui s'abritent courent vers la bouche de la galerie ; ceux qui restent ouvrent leur parapluie
PLUIE = """async (elan) => { const V = balade.vie, M = balade.monde(), G = V.refuges.gens; trajet.horloge(); V.forcer({ meteo: 'averse', net: false });
  // (la pluie monte pendant qu'ils attendent ; les parapluies aussi)
  const P = V.parapluies.gens; await trajet.avancer(900, 0.1, () => { for (const g of G) g.delai = 1e9; if (V.E.pluie > 0.1) for (const g of P) if (g.t === 0) g.delai = 1e9; return V.E.pluie > 0.97; });
  const ou = { gamin: [-83.6, 81.6], yukataF: [-89.6, 83.4], yukataH: [-92.0, 82.2], baigneuse: [-86.4, 84.6] };
  // (la lycéenne et le guide attendent sur la place : leur parapluie s'ouvre quand la caméra passe)
  for (const [id, x, z, cap] of [['lyceenne', -87.6, 86.4, 0.9], ['guide', -80.4, 84.6, -0.7]]) { const q = M.passants.find((p) => p.id === id); if (q) Object.assign(q.etat, { x, z, cap, cap0: cap, ronde: null }); }
  for (const g of G) { const c = ou[g.p.id]; if (!c) continue; Object.assign(g.p.etat, { x: c[0], z: c[1], ronde: null, trajet: null, avec: null }); g.refus.clear(); g.essais = 0; g.etat = 'libre'; g.delai = 0; }
  await trajet.avancer(26, 1 / 40); for (const g of P) if (g.t === 0) g.delai = 0.3 + 0.9 * Math.random(); }"""
# Le duel de sumo à Himeji : on le joue jusqu'au dernier tour (chaque fois ce qui bat le rival), et on filme ce tour
SUMO_AVANT = "localStorage.setItem('baladeRole', JSON.stringify({ sumoVu: 2 }))"
SUMO = """async (elan) => { const B = balade, M = B.monde(); trajet.horloge(); window.__sujet = true; Object.assign(B.etat, { x: 1.5, z: 8.6 });
  let ciel = null; (B.scene || M.scene).traverse((n) => { if (n.isHemisphereLight) ciel = n; }); const force = ciel.intensity, c0 = ciel.color.getHex();
  const BAT = { ruse: 'charge', charge: 'garde', garde: 'ruse' }, toucher = (e) => e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  M.lieu.interactions.find((q) => q.id === 'sumo').action(B.jeu);
  let fini = null; await trajet.avancer(60 * 90, 1 / 60, (i) => { const h = document.querySelector('.arene'), T = [...document.querySelectorAll('.technique')].filter((t) => t.offsetParent);
    if (i % 6) return false; if (!T.length) { window.__appuyer(); return false; }
    const veut = BAT[(h.dataset.signe || 'ruse').split(' ')[0]], c = T.filter((t) => !t.classList.contains('pas-prete') && t.querySelector('.genre-rond').classList.contains(veut)).at(-1) || T[0], force = (c.textContent.match(/★/g) || []).length, p = (parseFloat(h.querySelector('.arene-pion.moi').style.left) - 45.5) / 7;
    window.__duel = (window.__duel || '') + ` ${p.toFixed(0)}+${force}`; if (p + force >= 6) { fini = c; return true; } toucher(c); return false; });
  // (le dernier tour ; les attentes entre ses moments, faites pour lire, raccourcies)
  const v = window.setTimeout; window.setTimeout = (f, ms, ...a) => v(f, ms > 600 ? 120 : ms, ...a); console.error('technique', fini.textContent, window.__duel); v(() => toucher(fini), 120); await trajet.avancer(4, 1 / 60);
  // (les éclairs des techniques changent d'un coup la lumière du lieu : au montage, on croit à un défaut ; elle reste celle du jour)
  ciel.color.setHex(c0); for (const k of ['set', 'setHex', 'setRGB', 'copy', 'lerp', 'lerpColors']) ciel.color[k] = function () { return this; };
  Object.defineProperty(ciel, 'intensity', { get: () => force, set() {} }); }"""
# La trouvaille : le voyageur lève un koban au sommet du petit volcan d'Aogashima (la récompense de tous les secrets : elle n'en dit aucun)
TRESOR = """async (elan) => { const B = balade, M = B.monde(), W = M.lieu.monde; trajet.horloge(); window.__sujet = true; Object.assign(B.etat, { x: 4.4, z: 12.9, cap: 0.05 }); B.etat.y = W.hauteur(4.4, 12.9, 40);
  Object.assign(B.renard, { x: 5.3, z: 12.8, y: W.hauteur(5.3, 12.8, 40), cap: 0.05 }); await trajet.avancer(60, 1 / 30); B.etat.cap = 0.05;
  M.finale.reglerFlou(700, 2500); B.cam.lacet = 0.12;
  setTimeout(() => B.jeu.trouver('koban'), (elan + 0.25) * 1000); }"""

PLANS = [
    dict(nom='01-himeji', lieu='himeji', de=0, a=b(8),
         cles=[(-0.5, [1.2, 2.5, 53], [0, 3.2, 26]), (0, [0.9, 2.3, 44], [0, 3.4, 20]), (0.7, [0.7, 2.0, 31], [0, 4, 8]), (1.15, [0.5, 2.0, 21.5], [0, 8, -20]), (1.6, [0.1, 3.0, 13.5], [0, 19, -49], 76),
               (2.2, [0, 6.6, 6.5], [0, 22, -49], 70), (2.74, [0, 13.6, -3], [0, 18, -49], 78), (3.13, [0, 15.4, -23], [0, 12.4, -49]), (3.44, [0, 11.5, -44], [0, 11.4, -60]), (3.706, [0, 11.7, -60.9], [0, 11.8, -75]), (4.05, [0, 11.7, -61.6], [0, 11.8, -75])],
         sortie=dict(genre='vantaux')),
    dict(nom='02-itsukushima', lieu='itsukushima', de=b(8), a=b(10), avant=0.55,
         cles=[(-0.7, [8, 3.2, -146], [0, 6, -72]), (0, [4.5, 1.7, -109], [0, 6.5, -72]), (0.45, [3.6, 1.3, -88], [0.8, 6.5, -72]), (0.7, [4.0, 1.7, -77.6], [2.6, 4.2, -60]), (0.8, [4.15, 2.1, -73.8], [4.9, 2.8, -68]), (0.892, [4.3, 2.5, -71.15], [5.3, 2.62, -70.4]), (1.3, [4.2, 3, -62], [5, 3, -50])],
         sortie=dict(genre='glisse', vers='gauche')),
    dict(nom='03-motonosumi', lieu='motonosumi', de=b(10), a=b(12), avant=0.55,
         cles=[(t, torii(r, 1.42), torii(r - 7, 1.25)) for t, r in ((-0.7, 35.5), (-0.35, 31.3), (0, 27.1), (0.3, 23.5), (0.6, 19.9), (0.809, 17.3))] + [(0.881, [1.517, 13.17, -22.068], [1.18, 13.17, -22.3], 42), (1.25, [1.51, 13.17, -22.073], [1.173, 13.17, -22.305], 42)],
         sortie=dict(genre='glisse', vers='droite')),
    dict(nom='04-takachiho', lieu='takachiho', de=b(12), a=b(14), avant=0.65,
         cles=[(-0.8, [3, -13, 60], [-4, -12, 12]), (0, [1.8, -15.35, 36], [-7, -10.5, 9]), (0.45, [-0.2, -15.2, 21.5], [-8.8, -9.6, 8.8]), (0.72, [-3.4, -14.2, 13.6], [-12, -10.4, 8.6]), (0.909, [-6.6, -12.9, 10.7], [-19, -11.6, 8]), (1.3, [-8, -12, 9.8], [-20, -11, 8])],
         sortie=dict(genre='brume')),
    dict(nom='05-beppu', lieu='beppu', de=b(14), a=b(16), avant=0.25,
         cles=[(-0.5, [-47, 6, -41], [-30, 5, -24]), (0, [-38.5, 5.6, -31.5], [-22, 4.6, -14]), (0.4, [-29, 4.8, -25.4], [-13, 4.2, -15]), (0.7, [-19.4, 4.2, -19], [-9, 4.6, -13.4]), (0.909, [-12, 4.2, -15], [-2, 5, -9.6]), (1.25, [-8, 4.4, -12.8], [2, 5, -7.4])],
         sortie=dict(genre='nuage', avance=5, n=8, montee=9)),
    dict(nom='06-aogashima', lieu='aogashima', de=b(16), a=b(18), avant=0.5,
         cles=[(-0.6, ao(108, 47, 8), ao(40, 12)), (0, ao(80, 34, 5), ao(20, 6)), (0.4, ao(43, 14, -3.4), ao(0, 3.4)), (0.6, ao(24, 4.2, -3.7), ao(-6, 3)), (0.7, ao(14.5, 2.4, -3.0), ao(-10, 2.9)), (0.78, ao(6, 2.5, -1.1), ao(-14, 2.8)), (0.85, ao(-0.6, 2.7), ao(-20, 2.8)), (0.909, ao(-5.8, 2.75), ao(-26, 2.75)), (1.25, ao(-24, 2.8), ao(-44, 2.8))],
         sortie=dict(genre='tunnel', avance=8, n=10)),
    dict(nom='07-gokayama', lieu='gokayama', de=b(18), a=b(20), avant=0.55,
         cles=[(-0.7, [-72, 30, -66], [-20, 5, -30]), (0, [-42, 22.4, -53], [0, 4, -28]), (0.24, [-25, 18.6, -45.6], [12, 3, -27]), (0.42, [-11, 13.8, -38.6], [20, 2, -26]), (0.56, [0.5, 9.6, -33], [24, 1.8, -26]), (0.715, [11.6, 3.5, -27.2], [26, 2.8, -26]), (0.785, [16.2, 3.05, -26.2], [31, 2.95, -26]), (0.85, [20.1, 3.0, -26], [34, 3.0, -26]), (0.909, [20.98, 3.0, -26], [34, 3.0, -26]), (1.25, [21.04, 3.0, -26], [34, 3.0, -26])],
         sortie=dict(genre='vantaux', tissu=1)),
    dict(nom='08-sanjubutsu', lieu='sanjubutsu', de=b(20), a=b(21.5), avant=0.45, conditions=dict(heure=10),
         cles=[(-0.55, [-0.5, 5.6, 38], [0, 7, 22]), (0, [-0.25, 5.8, 28.5], [0, 7.2, 14]), (0.4, [-0.6, 6.1, 22.2], [-1.0, 7, 12]), (0.55, [-1.2, 6.5, 19.2], [-2.3, 6.9, 14.5]), (0.666, [-1.65, 6.7, 17.25], [-2.6, 6.85, 16.5]), (1.0, [-1.4, 6.8, 14], [-2, 7, 8])],
         sortie=dict(genre='glisse', vers='gauche', bord='pierre')),
    dict(nom='09-tsubosaka', lieu='tsubosaka', de=b(21.5), a=b(23), avant=0.45,
         cles=[(-0.55, [-52, 15.8, 8.6], [-28, 18.5, 11.4]), (0, [-47, 15.6, 9.2], [-27, 19.4, 11.7]), (0.35, [-40.4, 17.1, 10.3], [-27, 20.4, 11.8]), (0.682, [-29.45, 20.3, 11.7], [-20, 20.9, 11.8]), (1.0, [-19, 21, 11.8], [-9, 21, 11.8])], couvre=True),
    dict(nom='10-udo', lieu='udo', de=b(23), a=b(25),
         cles=[(-0.3, [36, 17.6, -32], [26, 18, -32.6]), (0, [30.6, 15.8, -32.3], [22, 15.9, -32.6], 44), (0.13, [29.8, 13.2, -32.4], [20.5, 11.6, -32.6], 68), (0.3, [28, 9.2, -32.5], [16, 7, -32.6]), (0.62, [23, 6.6, -32.6], [12, 6.5, -32.6]), (0.909, [15.5, 6.5, -32.6], [2, 6.5, -32.6]), (1.25, [6, 6.5, -32.6], [-8, 6.5, -32.6])],
         sortie=dict(genre='brume', uni=1)),
    dict(nom='11-yakushima', lieu='yakushima', de=b(25), a=b(28), avant=0.52,
         cles=[(-0.7, [60.6, 32.2, 66.9], [76, 30.4, 66.3]), (0, [66.6, 31.4, 66.6], [80, 29.8, 66.2]), (0.42, [73.6, 30.2, 66.25], [82, 29.4, 66.2]), (0.72, [78.1, 29.1, 66.2], [83, 30.4, 66.2]), (0.98, [80.1, 29.3, 66.5], [80.7, 33, 66.3]), (1.2, [80.25, 30.4, 66.55], [80.3, 40, 65.9]), (1.364, [80.25, 31.6, 66.5], [80.25, 44, 65.8]), (1.7, [80.25, 36, 66.4], [80.25, 50, 65.8])],
         porte=dict(coins=[[76, 32.4, 70.5], [85, 32.4, 70.5], [85, 32.4, 62], [76, 32.4, 62]], ouvre=-0.62)),
    dict(nom='12-tottori', lieu='tottori', de=b(28), a=b(30), avant=0.65,
         cles=[(-0.7, [34, 21, 24], [34, 46, 16]), (0, [32, 33, 0], [31.4, 56, -12]), (0.22, [30.6, 38, -10.6], [30, 50, -28]), (0.5, [29.1, 44.4, -25], [28.8, 38.6, -32.4]), (0.79, [28.3, 47.6, -36.5], [27.9, 42.6, -46]), (0.909, [27.4, 48.8, -50.9], [27, 47.8, -65]), (1.25, [27, 50, -76], [26, 48, -90])],
         porte=dict(coins=rect((-90, -52), (150, -52), 20, 160), ouvre=-0.24)),
    dict(nom='13-iiyama', lieu='iiyama', de=b(30), a=b(32), avant=0.35, conditions=dict(heure=19.2, meteo='neige'),
         cles=[(-0.5, [2.4, 24.5, -268], [2, 16.5, -278]), (-0.2, [1.8, 21, -281], [1.2, 15.5, -292]), (0, [1.2, 18.4, -291], [0, 16, -312]), (0.38, [-0.3, 16.5, -309], [-5, 15.4, -324]), (0.6, [-5, 17.0, -317.4], [-9.2, 14.9, -330]), (0.72, [-8.3, 15.8, -323.4], [-9.6, 14.7, -332]), (0.81, [-9.25, 14.95, -327], [-9.7, 14.9, -336]), (0.909, [-9.6, 15.15, -331.3], [-9.9, 15.6, -340]), (1.25, [-9.65, 15.2, -331.8], [-9.9, 15.6, -340])],
         sortie=dict(genre='brume', uni=1)),
]
# Le Pavillon d'or : un seul mouvement, filmé quatre fois ; chaque saison en garde deux temps
OR = [(-0.6, [43.5, 3.8, 60], [6, 4, 8]), (0, [36.5, 3.0, 50.5], [1, 5, 0]), (0.5, [30.2, 2.1, 42.2], [0, 5.4, 0], 76), (1.8, [22.6, 1.6, 33.5], [0, 5.6, 0], 64), (2.75, [17.4, 1.9, 27.4], [0, 5.6, 0], 64), (3.12, [13.6, 2.4, 21.8], [0, 5.0, 0], 70), (3.4, [4.6, 2.7, 11.4], [-0.4, 2.6, 0], 80), (3.54, [1.0, 2.0, 5.8], [-0.4, 1.5, -2]), (3.62, [-0.2, 1.36, 2.8], [-0.2, 1.34, -6]), (4.0, [-0.2, 1.36, 2.7], [-0.2, 1.33, -6])]
for i, (nom, cond) in enumerate((('printemps', dict(saison='printemps')), ('ete', dict(saison='ete', heure=20.5)), ('automne', dict(saison='automne', heure=17.2)), ('hiver', dict(saison='hiver', meteo='neige')))):
    PLANS.append(dict(nom=f'14{"abcd"[i]}-kinkakuji-{nom}', lieu='kinkakuji', de=b(32 + 2 * i), a=b(34 + 2 * i), origine=b(32), cles=OR, conditions=cond, **(dict(avant=0.55) if i == 0 else dict(sortie=dict(genre='vantaux')) if i == 3 else {})))
PLANS += [
    dict(nom='15-dogo', lieu='dogo', de=b(40), a=b(44), avant=0.6, conditions=dict(heure=17.7),
         cles=[(-0.7, [-66, 1.8, 3.4], [-34, 3, 2]), (0, [-46, 1.8, 3], [-20, 5, 0]), (0.6, [-35, 3.4, 2.5], [-6, 10, -5]), (1.15, [-24.5, 12.4, -2.4], [-4.9, 15.4, -8.16]), (1.52, [-13.5, 16.7, -6.9], [-4.9, 15.2, -8.16]), (1.8, [-5.18, 15.3, -8.16], [6, 15.3, -8.16]), (2.1, [-5.12, 15.3, -8.16], [6, 15.3, -8.16])],
         sortie=dict(genre='vantaux', tissu=1)),
    dict(nom='16-isaniwa', lieu='isaniwa', de=b(44), a=b(48), avant=0.6,
         cles=[(-0.7, [-66, 6.2, 0], [-34, 14, 0]), (0, [-52, 7.6, 0], [-10, 25, 0]), (0.7, [-34, 14.8, 0], [6, 27, 0]), (1.3, [-12, 23.6, 0], [17, 26.4, 0]), (1.6, [3.6, 24.3, 0], [18, 25.7, 0]), (1.74, [10.9, 25.2, 0], [24, 25.6, 0]), (1.8, [14.36, 25.62, 0], [28, 25.62, 0]), (2.1, [14.4, 25.62, 0], [28, 25.62, 0])],
         sortie=dict(genre='glisse', vers='haut', tissu=1)),
    dict(nom='17-nagoro', lieu='nagoro', de=b(48), a=b(52), avant=0.6,
         cles=[(-0.7, [16, 3.6, 9], [-14, 1.6, 6]), (0, [0, 2.1, 6.4], [-34, 2.2, 6]), (0.5, [-16, 1.7, 6], [-42, 1.6, 9]), (0.85, [-29, 1.5, 7.3], [-41.6, 1.05, 11]), (1.15, [-36.4, 1.4, 7.4], [-44.6, 1.1, 10.4]), (1.42, [-43, 1.5, 6.9], [-56, 1.7, 6.6]), (1.65, [-47.8, 1.7, 7.2], [-58, 1.9, 7.5]), (1.8, [-51.04, 1.85, 7.63], [-58, 1.85, 7.65]), (2.1, [-51.06, 1.85, 7.63], [-58, 1.85, 7.65])],
         sortie=dict(genre='glisse', vers='gauche')),
    # ---- le monde vivant : des scènes jouées par le jeu (trajet.py : scene, temps)
    dict(nom='18-pluie', lieu='dogo', de=b(52), a=b(58), avant=0.6, conditions=dict(heure=16.4), temps=1.5, scene=PLUIE,
         cles=[(-0.7, [-72, 1.9, 101], [-88, 2.6, 78]), (0, [-81.2, 1.35, 90.4], [-89.6, 2.2, 74]), (0.7, [-85.4, 1.05, 85.6], [-90, 1.7, 73]), (1.5, [-88.4, 1.15, 79.6], [-90, 1.5, 70]), (2.1, [-89.7, 1.6, 75.6], [-90, 3.0, 62]), (2.45, [-89.95, 3.9, 68.6], [-90, 6.0, 58]), (2.71, [-90, 6.27, 62.6], [-90, 6.3, 50]), (3.1, [-90, 6.27, 62.57], [-90, 6.3, 50])],
         sortie=dict(genre='glisse', vers='haut', tissu=1)),
    dict(nom='19-sumo', lieu='himeji', de=b(58), a=b(63), avant=0.6, conditions=dict(heure=15.5), scene=SUMO, avant_page=SUMO_AVANT,
         cles=[(-0.7, [-2.6, 2.9, 14.5], [1.2, 0.9, 4.7]), (0, [-2.0, 1.75, 7.6], [1.4, 0.7, 4.7], 80), (0.5, [0.1, 1.3, 6.75], [1.75, 0.78, 4.1], 60), (0.75, [1.2, 1.26, 6.85], [1.85, 0.74, 3.6], 58), (1.0, [2.3, 1.25, 6.7], [1.3, 0.72, 3.0], 56), (1.45, [3.5, 1.55, 6.2], [1.15, 0.8, 1.8], 66), (1.98, [-6.4, 3.9, -1.6], [-10, 4.4, -13]), (2.17, [-8.7, 4.6, -7.4], [-9, 4.7, -16]), (2.256, [-8.95, 4.75, -10.2], [-8.05, 4.75, -11.0]), (2.6, [-9, 4.75, -16], [-9, 4.75, -30])],
         sortie=dict(genre='glisse', vers='droite', des=1.45)),
    dict(nom='20-tresor', lieu='aogashima', de=b(63), a=b(70), avant=0.6, conditions=dict(heure=15), scene=TRESOR,
         cles=[(-0.7, [0, 21, 44], [4.4, 12, 12]), (0, [2.4, 13.6, 21.5], [4.4, 12, 12.6]), (0.55, [3.4, 12.4, 16.2], [4.3, 12.35, 12.6], 66), (1.15, [4.6, 12.55, 15.9], [4.25, 12.6, 12.6], 64), (1.5, [4.9, 12.9, 16.1], [4.2, 12.6, 12.5], 66), (1.8, [5.3, 16.5, 19.5], [4.3, 11.6, 11.5], 72), (2.35, [5, 52, 54], [4.6, 5, 7], 78), (3.182, [2, 165, 160], [2, 0, 6], 70), (3.6, [0, 250, 240], [0, 0, 6], 70)]),
    # ---- la fin : la vraie carte (trajet_carte.py), sa fiche et son bouton (Trajet.tsx), puis le retour devant Himeji ; la dernière image
    # rejoint la première (la vidéo boucle)
    dict(nom='21-carte', de=b(70), a=b(73.5), prise='tj-carte.mp4'),
    dict(nom='22-retour', lieu='himeji', de=b(73.5), a=80 * B,
         cles=[(-0.3, [14.6, 18.2, 58], [2, 17, -40], 58), (0, [13.6, 17.8, 58], [2, 17, -40], 58), (1.2, [8.6, 12.8, 59.5], [1, 15.5, -40], 62), (1.95, [3.6, 5.9, 58.6], [0.2, 9, -10], 74), (2.3834, [1.2, 2.5, 53], [0, 3.2, 26]), (2.8834, [0.9, 2.3, 44], [0, 3.4, 20]), (3.5834, [0.7, 2.0, 31], [0, 4, 8])]),
]
# Un plan à SORTIE a rempli l'image de sa matière quand elle commence à s'écarter (trajet_passages.py), un peu avant la coupe : ses clés sont
# écrites pour la coupe, on les resserre d'autant ; et le plan suivant commence avec elle.
for _k, _p in enumerate(PLANS):
    if 'sortie' not in _p: continue
    _av = _p['sortie'].get('avance', 6) / 60; _o = _p.get('origine', _p['de']); _t0 = max(_p['de'] - _o, _p['sortie'].get('des', 0)); _D = _p['a'] - _o
    _p['cles'] = [(t if t <= _t0 else round(_t0 + (t - _t0) * (_D - _t0 - _av) / (_D - _t0), 4), *r) for t, *r in _p['cles']]
    if not PLANS[_k + 1].get('scene'): PLANS[_k + 1]['avant'] = max(_av + 1 / 60, 0.1)
