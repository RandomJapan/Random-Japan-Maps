# -*- coding: utf-8 -*-
"""La voiture du train de nuit (trajet.py, avec TRAJET=wagon) : un décor bâti avec l'atelier du jeu, haut dans le ciel d'un lieu, où le voyageur et
Kon, assis, regardent par la fenêtre. La vitre est une porte de trajet.py : chaque image est dessinée deux fois (la vitre noire, puis grise), et leur
différence dit ce qui est derrière elle : train_montage.py y pose ce que filme train_plans.py. Ce train n'est pas dans le jeu."""
DUREE = 31.2
O = (0.0, 300.0, 60.0)  # (le coin du ciel où l'on bâtit : le sol du wagon sous la fenêtre)
F = dict(l=0.76, bas=0.86, haut=2.10)  # la vitre

SCENE = r"""async (elan) => {
  const B = balade, M = B.monde(), T = M.ctx.THREE, R = B.renard, K = M.kon, J = M.joueur, PI = Math.PI, [ox, oy, oz] = %s, F = %s;
  window.__sujet = true; B.etat.mode = 'depart';
  const a = M.ctx.atelier(), BOIS = '#7b5a3e', FONCE = '#54392a', CLAIR = '#a9835a', LAITON = '#cfa85a', VELOURS = '#2f6b64', VELOURS2 = '#1d5652', ROUGE = '#a8321f', CREME = '#efe0bd';
  const W = 1.5; // (demi-largeur du mur)
  // ---- le mur de la fenêtre : dessous, dessus, les côtés ; des lames, une plinthe
  a.boite(2 * W, F.bas, 0.08, BOIS, { y: F.bas / 2, z: -0.04 });
  a.boite(2 * W, 1.6, 0.08, BOIS, { y: F.haut + 0.8, z: -0.04 });
  for (const s of [-1, 1]) a.boite(W - F.l, F.haut - F.bas, 0.08, BOIS, { x: s * (F.l + W) / 2, y: (F.bas + F.haut) / 2, z: -0.04 });
  for (let i = -9; i <= 9; i++) a.boite(0.012, F.bas - 0.14, 0.012, FONCE, { x: i * 0.16, y: (F.bas - 0.14) / 2, z: 0.004, trait: false });
  // ---- le cadre de la vitre, sa tablette, la barre du milieu (basse : la vue reste libre)
  const c = 0.055;
  for (const s of [-1, 1]) a.boite(c, F.haut - F.bas + 2 * c, 0.07, CLAIR, { x: s * (F.l + c / 2), y: (F.bas + F.haut) / 2, z: 0.02 });
  a.boite(2 * F.l + 2 * c, c, 0.07, CLAIR, { y: F.haut + c / 2, z: 0.02 });
  a.boite(2 * F.l + 0.3, 0.05, 0.34, CLAIR, { y: F.bas - 0.025, z: 0.15 });
  a.boite(2 * F.l + 0.3, 0.02, 0.03, LAITON, { y: F.bas - 0.05, z: 0.325, trait: false });
  // ---- au-dessus : une moulure, le porte-bagages de laiton, deux anneaux de cuir
  a.boite(2 * W, 0.05, 0.06, FONCE, { y: F.haut + 0.17, z: 0.02 });
  // ---- les rideaux, retenus sur les côtés : des plis arrondis
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) a.cylindre(0.024, 0.03, F.haut - F.bas - 0.02, 8, i %% 2 ? '#e6d3a6' : CREME, { x: s * (F.l - 0.012 - i * 0.034), y: (F.bas + F.haut) / 2, z: 0.05 + (i %% 2) * 0.012 });
  for (const s of [-1, 1]) a.boite(0.15, 0.045, 0.075, ROUGE, { x: s * (F.l - 0.062), y: F.bas + 0.42, z: 0.056 });
  // ---- la banquette de velours, vue de dos : l'assise, un dossier bas, ses boutons, son bois
  a.boite(2 * W, 0.16, 0.5, VELOURS, { y: 0.18, z: 0.74 });
  a.boite(2 * W, 0.34, 0.14, VELOURS2, { y: 0.27, z: 1.04 });
  a.boite(2 * W, 0.05, 0.17, CLAIR, { y: 0.455, z: 1.04 });
  for (let i = -4; i <= 4; i++) a.boule(0.016, LAITON, { x: i * 0.2, y: 0.32, z: 1.115, sz: 0.5, trait: false }, 1);
  a.boite(2 * W, 0.04, 3, FONCE, { y: -0.02, z: 1.4 });
  const g = M.ctx.maillage(a.fin(), true, true); g.position.set(ox, oy, oz); M.groupe.add(g); g.updateMatrixWorld(true);
  // ---- eux deux : le voyageur sur la banquette, Kon assis sur la tablette
  Object.defineProperty(B.etat, 'y', { get: () => oy + 0.26 - 0.38, set() {} }); // (le jeu le poserait par terre, 300 m plus bas)
  J.asseoir(true); J.porter('tete', 'aucune');
  const poser = (t) => {
    Object.assign(B.etat, { x: ox - 0.33, z: oz + 0.70, cap: PI + 0.16 * Math.sin(t * 0.7) * Math.max(0, Math.sin(t * 0.31)), mode: 'depart' });
    // (vers la fin, Kon se retourne vers nous)
    const u = Math.min(1, Math.max(0, (t - 24.9) / 0.5)), e = u * u * (3 - 2 * u);
    Object.assign(R, { x: ox + 0.36, z: oz + 0.17, y: oy + F.bas, cap: PI - 0.35 + 0.22 * Math.sin(t * 0.9) + e * (PI - 0.15), vitesse: u > 0 && u < 1 ? 0.5 : 0 });
  };
  const pose = window.studioV3.pose; window.studioV3.pose = (q) => { poser(q); return pose(q); };
  await trajet.avancer(120, 1 / 60, () => poser(0));
}"""
x, y, z = O
COINS = [[x - F['l'] - 0.03, y + F['bas'] - 0.03, z - 0.06], [x + F['l'] + 0.03, y + F['bas'] - 0.03, z - 0.06], [x + F['l'] + 0.03, y + F['haut'] + 0.03, z - 0.06], [x - F['l'] - 0.03, y + F['haut'] + 0.03, z - 0.06]]
OEIL, VERS = [x, y + 1.17, z + 3.2], [x, y + 1.15, z]
import json
PLANS = [dict(nom='wagon', lieu='himeji', de=0, a=DUREE, avant=0, poses=1, conditions=dict(heure=17.0), scene=SCENE % (json.dumps(O), json.dumps(F)), sans_cles=True,
              cles=[(0, OEIL, VERS, 50), (DUREE, OEIL, VERS, 50)], porte=dict(coins=COINS, ouvre=0, glisse=0))]
