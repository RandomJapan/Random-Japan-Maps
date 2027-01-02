# -*- coding: utf-8 -*-
"""Les plans de « Where is this fox running? » (trajet.py, avec TRAJET=renard) : la caméra court derrière Kon, au ras du sol ; à chaque coupe il
est en plein bond, au même endroit de l'image et dans la même pose, et il retombe dans un autre lieu. 160 battements par minute.
Le jeu ne mène plus le renard (etat.mode = 'depart' : ni lui ni le voyageur ne bougent) : COURSE le pose lui-même sur son chemin, image par image,
et la caméra avec lui. route : les points du chemin [x, z] (une courbe lisse passe par eux) ; y : à peu près la hauteur du sol au départ (un pont,
un étage) ; v : sa vitesse (m/s) ; s0 : à combien de mètres du début il est au moment de la coupe ; bonds : [t, durée, hauteur] en plus de ceux des coupes ;
cam : les réglages de la caméra [t, recul, côté (degrés, + à gauche), hauteur, champ]."""
import json
import math

B = 60 / 160
V, BOND, HAUT = 7.2, 0.62, 0.95

COURSE = r"""async (elan) => {
  const o = %s, B = balade, M = B.monde(), W = M.lieu.monde, R = B.renard, K = M.kon, PI = Math.PI;
  trajet.horloge(); window.__sujet = true; B.etat.mode = 'depart';
  M.joueur.objet.visible = false; B.jeu.cacherVoyageur = () => { M.joueur.objet.visible = false; K.objet.visible = true; };
  for (const id of o.sans || []) { const p = M.passants.find((q) => q.id === id); if (p) Object.assign(p.etat, { x: 400, z: 400, ronde: null, trajet: null }); }
  // ---- le chemin : une courbe par les points, mesurée ; le sol sous elle, suivi de proche en proche, puis adouci
  const P = o.route, pts = []; const n = P.length;
  for (let i = 0; i < n - 1; i++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(n - 1, i + 2)]];
    for (let k = 0; k < 60; k++) { const u = k / 60; pts.push([0, 1].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * u + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * u * u + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * u ** 3))); } }
  pts.push(P[n - 1]); const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  // (personne sur son chemin : ceux qui s'y tiennent, ou trop près de la caméra, sont ailleurs)
  if (!o.gens) for (const p of M.passants) if (pts.some((q) => Math.hypot(q[0] - p.etat.x, q[1] - p.etat.z) < 1.5)) Object.assign(p.etat, { x: 400, z: 400, ronde: null, trajet: null });
  const L = cum.at(-1), ou = (s) => { s = Math.max(0, Math.min(L - 1e-4, s)); let i = cum.findIndex((c) => c > s); const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [0, 1].map((c) => pts[i - 1][c] + (pts[i][c] - pts[i - 1][c]) * u); };
  const pas = 0.1, N = Math.ceil(L / pas), brut = []; let y = o.y ?? 60;
  for (let i = 0; i <= N; i++) { const [x, z] = ou(i * pas); y = W.hauteur(x, z, y + (i ? 0.6 : 1)); brut.push(y); }
  if (o.arriere) for (let i = 0, y1 = brut[Math.round(o.arriere / pas)]; i * pas < o.arriere; i++) brut[i] = y1; // (dans un tunnel : la hauteur du sol, prise à sa sortie)
  const doux = (T, r) => T.map((_, i) => { let s = 0, m = 0; for (let k = -r; k <= r; k++) if (T[i + k] != null) { s += T[i + k]; m++; } return s / m; });
  const lire = (T, s) => { const q = Math.max(0, Math.min(T.length - 1.001, s / pas)), i = Math.floor(q); return T[i] + (T[i + 1] - T[i]) * (q - i); };
  const sol = doux(brut, 2), solCam = doux(brut, 14), sommet = brut; window.__sol = brut.filter((_, i) => i %% 10 === 0).map((v) => +v.toFixed(2));
  const cap = (s, d = 0.5) => { const a = ou(s - d), b = ou(s + d); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  // ---- le temps depuis la coupe d'entrée → où il est, sa hauteur (les bonds), sa pente
  const vit = o.vitesse || [[0, o.v]]; const S = (t) => { if (!o.vitesse) return o.s0 + o.v * t; let s = o.s0, T = vit; if (t <= T[0][0]) return s + T[0][1] * (t - T[0][0]);
    for (let i = 0; i < T.length - 1; i++) { const [a, va] = T[i], [b, vb] = T[i + 1], u = Math.min(t, b) - a; s += va * u + (vb - va) * u * u / (2 * (b - a)); if (t <= b) return s; } return s + T.at(-1)[1] * (t - T.at(-1)[0]); };
  const Vt = (t) => (S(t + 0.02) - S(t - 0.02)) / 0.04;
  const bonds = o.bonds, air = (t) => { let h = 0, p = 0; for (const [c, d, H] of bonds) { const u = (t - c) / (d / 2); if (Math.abs(u) < 1) { h = H * (1 - u * u); p = -0.42 * u * Math.min(1, H); } } return [h, p]; };
  const mel = (T, t) => { if (t <= T[0][0]) return T[0].slice(1); for (let i = 0; i < T.length - 1; i++) if (t <= T[i + 1][0]) { let u = (t - T[i][0]) / (T[i + 1][0] - T[i][0]); u = u * u * (3 - 2 * u); return T[i].slice(1).map((v, k) => v + (T[i + 1][k + 1] - v) * u); } return T.at(-1).slice(1); };
  K.objet.rotation.order = 'YXZ'; const t0 = o.t0;
  const poser = (t) => { const s = S(t), [x, z] = ou(s), [h, p] = air(t), dv = 0.3, pente = Math.atan2(lire(sol, s + dv) - lire(sol, s - dv), 2 * dv); R.x = x; R.z = z; R.y = lire(sol, s) + h; R.cap = cap(s); R.vitesse = Math.max(0, Vt(t));
    if (o.tourne) { const [a, z, c] = o.tourne, u = Math.min(1, Math.max(0, (t - a) / (z - a))), e = u * u * (3 - 2 * u); R.cap += Math.atan2(Math.sin(c - R.cap), Math.cos(c - R.cap)) * e; if (u > 0 && u < 1) R.vitesse = 0.9; } // (arrivé, il se retourne)
    K.objet.rotation.x = -(h > 0.02 ? p : pente * 0.9);
    // (le voyageur, caché, tout près : les lieux regardent où il est pour leurs lumières et leurs détails)
    B.etat.x = x; B.etat.z = z; B.etat.y = R.y; return s; };
  const pose = window.studioV3.pose; window.studioV3.pose = (q) => { const t = q + t0, s = poser(t); for (const Q of o.quand || []) if (t >= Q[0] && !Q[2]) { Q[2] = true; K[Q[1]]?.(); } if (o.oeil) { const [x, y, z, a, b2, c2, f] = mel(o.oeil, t); return [[x, y, z], [a, b2, c2], f]; }
    const [recul, cote, haut, champ, vise = 0.42, loin = 1.4] = mel(o.cam, t), a = cap(s, 1.6) + PI + (cote * PI) / 180, h = air(t)[0], yc = lire(solCam, Math.max(0, s - recul * 0.5));
    const X = R.x + Math.sin(a) * recul, Z = R.z + Math.cos(a) * recul, k = Math.cos((cote * PI) / 180); let Y = yc + haut + h * 0.45; const g = W.hauteur(X, Z, Y + 0.6); if (o.garde !== 0 && g < Y + 0.6) Y = Math.max(Y, g + (o.garde ?? 0.3));
    const c = cap(s, 1.6); return [[X, Y, Z], [R.x + Math.sin(c) * loin * k, lire(solCam, s) + vise + h * 0.55, R.z + Math.cos(c) * loin * k], champ]; };
  // ---- sa foulée au même point à chaque coupe : on lit sa phase, on la recale avant la première image filmée
  const A = K.allure; window.studioV3.pose(-elan - t0); await trajet.avancer(80, 1 / 60, () => { poser(-elan); R.vitesse = o.v; });
  if (o.scene) await eval(o.scene)(B, M, elan);
}"""

def plan(nom, lieu, de, a, route, s0=4.5, y=None, v=V, bonds=(), cam=None, avant=0.0, conditions=None, fin=True, **k):
    D = a - de
    C = cam or [[-1, 1.75, 0, 0.72, 74], [D + 1, 1.75, 0, 0.72, 74]]
    o = dict(route=route, y=y, v=v, s0=s0, t0=-avant, cam=C, bonds=[[0, BOND, HAUT]] * (de > 0) + [list(b) for b in bonds] + ([[D, BOND, HAUT]] if fin else []), **{q: k.pop(q) for q in ('sans', 'garde', 'vitesse', 'arriere', 'tourne', 'oeil', 'gens', 'quand') if q in k})
    x, z = route[0]
    return dict(nom=nom, lieu=lieu, de=de, a=a, avant=avant, conditions=conditions or {}, scene=COURSE % json.dumps(o), sans_cles=True,
                cles=[(-avant, [x, (y or 5) + 1, z], [route[-1][0], y or 5, route[-1][1]], 74), (D + 0.3, [x, (y or 5) + 1, z + 0.01], [route[-1][0], y or 5, route[-1][1]], 74)], **k)

b = lambda t: t * B
# (la caméra : derrière lui aux coupes, la même partout ; entre les deux, elle passe sur le côté, une fois à gauche, une fois à droite)
def cote(D, a, recul=2.4, haut=0.6, champ=66, loin=0.25): return [[0.05, 1.75, 0, 0.72, 74, 0.42, 1.4], [D * 0.5, recul, a, haut, champ, 0.42, loin], [D - 0.05, 1.75, 0, 0.72, 74, 0.42, 1.4]]
PLANS = [
    plan('01-himeji', 'himeji', 0, b(4), [[0, 46], [0, 34], [0, 22], [0, 10]], s0=4.5, y=3, sans=['touriste'], cam=[[-1, 1.75, 0, 0.72, 74, 0.9, 1.4], [0.6, 1.75, 0, 0.72, 74, 0.9, 1.4], [1.45, 1.75, 0, 0.72, 74, 0.42, 1.4]]),
    plan('02-itsukushima', 'itsukushima', b(4), b(8), [[6.6, -10.5], [6.4, -18], [4.6, -25], [0, -40]], s0=3.4, y=2.4, conditions=dict(heure=17.6)),
    plan('03-iiyama', 'iiyama', b(8), b(12), [[0, -304], [0, -316], [0, -328], [0, -344]], s0=3, y=18, conditions=dict(heure=18.5, meteo='neige')),
    plan('04-tottori', 'tottori', b(12), b(16), [[62, -30], [50, -34], [38, -40], [24, -46]], s0=3, y=50, conditions=dict(heure=17.6), cam=cote(b(4), -40)),
    plan('05-kinkakuji', 'kinkakuji', b(16), b(20), [[44, 14], [33, 6.4], [24.6, 0], [18, -8]], s0=3, y=5, conditions=dict(saison='automne', heure=16.8), sans=['kimono', 'touriste']),
    plan('06-gokayama', 'gokayama', b(20), b(24), [[13.6, -36], [10, -30], [3, -14], [0, 4]], s0=3, y=6, cam=cote(b(4), 40)),
    plan('07-dogo', 'dogo', b(24), b(28), [[-58, 2.8], [-46, 2.6], [-34, 2.5], [-22, 2.4]], s0=3, y=2, conditions=dict(heure=17.9)),
    plan('08-yakushima', 'yakushima', b(28), b(32), [[41, 94.5], [45.5, 90.5], [50, 86.5], [55, 81.5], [60, 76.5]], s0=3, y=26.5, conditions=dict(saison='ete')),
    plan('09-bouddhas', 'sanjubutsu', b(32), b(36), [[0, 30], [0, 22], [0, 14], [0, 6]], s0=3.4, y=6, conditions=dict(heure=10), sans=['randonneur', 'visiteur', 'guide']),
    plan('10-nagoro', 'nagoro', b(36), b(40), [[4, 6], [-8, 6], [-20, 6], [-34, 6]], s0=3, y=2, conditions=dict(saison='automne', heure=15.5), cam=cote(b(4), -34)),
    plan('11-aogashima', 'aogashima', b(40), b(44), [[-51.5, -39.2], [-45.7, -34.8], [-37.7, -28.7], [-29.8, -22.7]], s0=1.8, y=1.4, arriere=9),
    plan('12-torii', 'motonosumi', b(44), b(56), [[-13, -35.4], [-10.4, -32.4], [-9.0, -30.6], [-5.4, -26.6], [-0.6, -22.6], [5.2, -18.8], [11.8, -15.4], [18.4, -12.4], [24.2, -10.3], [28.2, -9.0], [30.6, -6.8], [30.8, -3.6], [28.6, -0.8], [24.6, 1.2], [19.6, 2.8]], s0=3, y=10, v=9, conditions=dict(heure=17.4), fin=False),
    # l'arrivée : il court jusqu'au petit sanctuaire, s'arrête entre les deux renards de pierre, se retourne et s'assoit
    plan('13-maison', 'motonosumi', b(56), b(80), [[-0.6, 15], [-2.6, 19], [-4.8, 22.2], [-6.5, 23.15]], s0=3.7, y=26, avant=0.3, conditions=dict(heure=17.4), fin=False,
         vitesse=[[0, 6.5], [0.7, 6.0], [1.35, 0]], tourne=[1.35, 1.85, math.pi / 2 - 0.12],
         oeil=[[0, 1.2, 27.0, 17.2, -2.6, 26.2, 20.0, 66], [0.7, 0.2, 26.95, 20.6, -5.0, 26.3, 22.3, 62], [1.6, -2.4, 26.7, 24.0, -6.5, 26.5, 23.1, 58], [9, -4.0, 26.42, 23.3, -6.6, 26.66, 23.1, 50]], quand=[[4.9, 'secouer'], [7.6, 'sauter']]),
]
