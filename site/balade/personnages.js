// ================================================================
//  Les personnages de la balade 3D : le voyageur (garçon ou fille), son compagnon (choisi au début de chaque
//  visite : Kon le renard d'Inari, Pon le tanuki ou Chapu la loutre, des créatures à nous), les daims
//  d'Itsukushima et les passants (habillés chacun de sa tenue : creerPersonnage). Chacun est fait de formes
//  simples (l'atelier des modèles 3D), en morceaux articulés pour marcher : jambes, bras, tête, queue.
//  Le 2026-10-23, le propriétaire a demandé de refaire le renard et les deux voyageurs « mieux faits » : ils ont
//  maintenant de vrais visages (des yeux qui clignent), des cheveux en mèches, des habits en plusieurs pièces.
//  ctx : { THREE, atelier (un atelier vide à chaque appel), P (la palette du style), maillage(fin) → Object3D }.
// ================================================================

import { formesDaim, daimSculpte, formesMarchand } from './animaux.js';
import { amenerMain, amorti, BRAS, creerJupe, creerMarcheur, creerMembre, creerRessort, JAMBE } from './allures.js';
import * as FD from './formes.js';
import { creerFondu, creerPosture, GESTES } from './postures.js';
import { creerHumeur, creerVisage } from './expressions.js';
import { creerCorpsDoux, FORMES_DOUCES } from './compagnons.js';

/** Un pivot (articulation) placé en x, y, z, avec ses morceaux. */
function pivot(ctx, x, y, z, ...morceaux) {
  const g = new ctx.THREE.Group();
  g.position.set(x, y, z);
  for (const m of morceaux) if (m) g.add(m);
  return g;
}

/**
 * Une forme allongée et courbe (une queue touffue…) pour l'atelier : un cylindre plié le long de la courbe de
 * Bézier p0 → p1 → p2 (dans le plan y-z), de rayon R × profil(t) (t : 0 à la base, 1 au bout).
 */
function fuseau(THREE, [p0, p1, p2], R, profil, cotes = 12, anneaux = 14) {
  const g = new THREE.CylinderGeometry(1, 1, 1, cotes, anneaux).toNonIndexed();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5, u = 1 - t, x = p.getX(i), z = p.getZ(i);
    const c = [0, 1, 2].map((k) => u * u * p0[k] + 2 * u * t * p1[k] + t * t * p2[k]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]), dz = 2 * u * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2]);
    const l = Math.hypot(dy, dz) || 1, r = R * profil(t);
    // (le repère qui suit la courbe : x, la tangente, et x × tangente : il reste direct, les faces vers l'extérieur)
    p.setXYZ(i, c[0] + x * r, c[1] - z * r * (dz / l), c[2] + z * r * (dy / l));
  }
  return g;
}

/** Un atelier dont les cylindres et les boîtes ont des rangs tous les 2,5 cm : un membre fait d'eux plie au coude ou au genou sans se casser. */
function plusDeRangs(THREE, a) {
  const n = (h) => Math.max(1, Math.ceil(Math.abs(h) / 0.025));
  a.cylindre = (rh, rb, h, cotes, c, o) => a.piece(new THREE.CylinderGeometry(rh, rb, h, cotes, n(h)), c, o);
  a.boite = (l, h, p, c, o) => a.piece(new THREE.BoxGeometry(l, h, p, 1, n(h), 1), c, o);
  return a;
}

/** Les yeux qui clignent : toutes les 2,5 à 5,5 s, fermés 0,13 s (yeux : des groupes, écrasés en hauteur). */
function cligneur(yeux) {
  let prochain = 1 + Math.random() * 3, ferme = 0;
  return (dt) => {
    prochain -= dt;
    if (prochain <= 0) { ferme = 0.13; prochain = 2.5 + Math.random() * 3; }
    ferme = Math.max(0, ferme - dt);
    for (const o of yeux) o.scale.y = ferme > 0 ? 0.12 : 1;
  };
}

/**
 * Le voyageur (garçon ou fille), plus fin que les passants. Un visage : de grands yeux (l'iris, son reflet clair en
 * bas, la pupille, deux reflets, le trait des cils) qui clignent, des sourcils, un petit nez, un sourire, les joues
 * roses ; des cheveux en mèches. Le garçon : casquette bicolore, cheveux en pointes, veste ouverte sur un tee-shirt,
 * ceinture, short à revers, baskets ; sur son sac, un tapis de sol roulé. La fille : chapeau de paille au ruban et à
 * la fleur, frange et couettes nouées de rubans, chemisier au col marin et son nœud, jupe plissée, chaussettes
 * hautes et babies ; un porte-bonheur pend à son sac. Le même squelette que les passants (hanches à 0,42 m, épaules
 * à 0,75, cou à 0,82). Renvoie { objet, animer(dt, vitesse, temps), saluer(), asseoir(oui), porter(place, id),
 * danser(oui), geste(nom) } ; animer renvoie le pied qui vient de se poser (1, −1) ou 0.
 * Les habits sont en morceaux (le haut, le bas, le cou, le sac ; les bras et les jambes chacun le sien) : une tenue
 * achetée au marchand (2026-10-23 : happi, yukata, kimono d'or, armure) remplace ceux qu'elle couvre (HABITS).
 */
/**
 * Le mino (蓑) : la cape de paille des paysans de la montagne contre la pluie et la neige (Gokayama, 2026-10-23), sur
 * les épaules et le dos, en trois rangs de paille qui se recouvrent comme des tuiles, le bas effiloché ; ouverte
 * devant (les bras en sortent) ; un col de corde tressée, noué devant. Dans l'atelier a, autour d'un buste dont les
 * épaules sont à la hauteur y (0,78 pour le voyageur), plus large de k.
 */
export function capeMino(THREE, a, { y = 0.78, k = 1 } = {}) {
  const PI = Math.PI, PA = '#c9a65a', PB = '#a8874a', PC = '#d9bd78';
  const paille = (c1, c2, n) => (x, py, z) => (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * n + Math.sin(py * 40) * 0.3) % 2 ? c1 : c2);
  // (de bas en haut : chaque rang par-dessus le haut du précédent, plus large que lui là où ils se recouvrent)
  for (const [y0, y1, r0, r1, n] of [[-0.48, -0.18, 0.37, 0.27, 46], [-0.32, -0.08, 0.335, 0.25, 42], [-0.18, 0.01, 0.3, 0.21, 36]]) {
    const h = y1 - y0;
    const effiloche = (x, py, z) => [x, py + (py < -h / 2 + 0.001 ? -0.035 * (0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 23)) : 0), z];
    a.piece(new THREE.CylinderGeometry(r1 * k, r0 * k, h, n, 3, true, PI - 1.95, 3.9), PA, { y: y + (y0 + y1) / 2, deformer: effiloche, teinte: paille(PA, PB, n) })
      // l'envers (vu par devant, sous les bras) : le même rang, retourné, un rien plus petit
      .piece(new THREE.CylinderGeometry(r1 * k - 0.012, r0 * k - 0.012, h, n, 1, true, PI - 1.95, 3.9), PB, { y: y + (y0 + y1) / 2, sx: -1, trait: false });
  }
  a.piece(new THREE.TorusGeometry(0.2 * k, 0.022, 5, 22), PC, { y: y - 0.005, rx: PI / 2, teinte: (x, py, z) => (Math.floor(Math.atan2(x, z) * 9) % 2 ? PC : PB) });
  for (const s of [-1, 1]) a.baton([s * 0.03, y - 0.015, 0.2 * k], [s * 0.05, y - 0.12, 0.215 * k], 0.009, PB, 4);
  return a;
}

/**
 * Une plume de cormoran (鵜, Udo, 2026-10-31) dans l'atelier a : une lame qui s'amincit en pointe, de base (la hampe) à
 * pointe, sa face vers normale ; bombée de bombe (en m, au milieu), roulée de roulis autour de sa longueur (deux voisines
 * qui se recouvrent ne sont pas dans le même plan) ; c, sa couleur ; bout, celle de son bout, après finBout (de 0 à 1 : les
 * plumes du dos du cormoran sont bronze, bordées de noir) ; rachis : la tige claire sur le dessus ; profil : sa largeur à chaque
 * rang de sommets, de la hampe à la pointe. Le toit de la hutte d'Udo, ses plumes à ramasser, la cape.
 */
export function plumeCormoran(THREE, a, { base, pointe, normale, large, epais = 0.012, c, bout = null, finBout = 0.64, roulis = 0, bombe = 0, rachis = false, trait = true, profil = [0.34, 1, 0.78, 0.1] }) {
  const B = new THREE.Vector3(...base), Y = new THREE.Vector3(...pointe).sub(B), l = Y.length();
  Y.normalize();
  const N = new THREE.Vector3(...normale), Z = N.clone().addScaledVector(Y, -N.dot(Y)).normalize();
  if (roulis) Z.applyAxisAngle(Y, roulis);
  const X = new THREE.Vector3().crossVectors(Y, Z), base4 = new THREE.Matrix4().makeBasis(X, Y, Z);
  // (u : 0 à la hampe, 1 à la pointe ; la largeur à chaque rang de sommets, profil : par défaut, la hampe étroite, le plus large
  // au premier tiers, la pointe ; bombée au milieu, vers le dehors)
  const n = profil.length - 1;
  const forme = (g, largeur) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) / l + 0.5;
      p.setXYZ(i, p.getX(i) * (largeur ? profil[Math.round(u * n)] : 1), p.getY(i), p.getZ(i) + bombe * Math.sin(Math.PI * Math.min(1, Math.max(0, u))));
    }
    return g.applyMatrix4(base4).translate(B.x + (Y.x * l) / 2, B.y + (Y.y * l) / 2, B.z + (Y.z * l) / 2);
  };
  const le = (x, y, z) => ((x - B.x) * Y.x + (y - B.y) * Y.y + (z - B.z) * Y.z) / l;
  a.piece(forme(new THREE.BoxGeometry(large, l, epais, 1, n, 1), true), c, { nuance: 0.04, trait, teinte: bout ? (x, y, z) => (le(x, y, z) > finBout ? bout : c) : undefined });
  // (la tige : posée sur le dessus, de la hampe aux 86 %)
  if (rachis) a.piece(forme(new THREE.BoxGeometry(0.009, l * 0.86, 0.008, 1, 3, 1).translate(0, -0.07 * l, epais / 2 + 0.004), false), '#d8d2c0', { nuance: 0, trait: false });
  return a;
}

/**
 * La cape en plumes de cormoran (Udo, 2026-10-31 : la récompense de ses tampons, choisie par le propriétaire : « La cape en
 * plumes de cormoran ») : sur les épaules et le dos, quatre rangs de plumes qui se recouvrent comme des écailles, bronze
 * bordées de noir (le dos du cormoran, le 鵜 qui a donné son nom à Udo), le plus haut par-dessus le suivant ; un col de petites
 * plumes blanches (les joues blanches du cormoran) ; dessous, une doublure sombre. Ouverte devant (les bras en sortent), comme
 * le mino, autour d'un buste aux épaules à la hauteur y, plus large de k. Les deux rangs du bas en six morceaux qui s'écartent
 * quand on court (animerCape) : ourlet, [{ a (dans le repère de son pivot), pivot: [x, y, z], axe: [x, y, z], t }] ; le reste,
 * haut (un atelier). Les angles : t depuis l'avant (x = r sin t, z = r cos t), la cape de t0 à t1, le dos en π. (Sans tige
 * blanche sur chaque plume : soixante tiges faisaient des rayures, comme une pomme de pin, 2026-10-31.)
 */
/**
 * L'ombrelle de Shan-shan (Tottori, 2026-11-02 : la récompense de ses tampons, choisie par le propriétaire) : le parapluie à grelots de la grande fête
 * d'été de Tottori. Une toile de papier en cône bas, rouge, une couronne d'or et une de blanc vers la pointe, ses baleines de bambou dessus et dessous,
 * un anneau de grelots tout autour (ils pendent à part, pour se balancer), le manche de bambou. Son axe est y ; y = 0 : la main.
 * Renvoie { toile, grelots, manche } : trois ateliers.
 */
export function ombrelleShanshan(THREE, atelier) {
  const PI = Math.PI, toile = atelier(), grelots = atelier(), manche = atelier(), H = 1.06, R = 0.66, N = 20, BAMBOU = '#c8a860', ROUGE = '#d8402c', ROUGE2 = '#c4382a', OR = '#f2c443', BLANC = '#f4efe2';
  // le dessus et le dessous : un cône un peu bombé, secteur par secteur ; rouge au bord, puis or, rouge, blanc vers la pointe
  const bombe = (r) => 0.3 * (1 - (r / R) ** 1.45), pos = [], cols = [];
  const anneaux = [[0.02, BLANC], [0.14, ROUGE], [0.32, OR], [0.42, ROUGE], [0.6, ROUGE2], [R, ROUGE]];
  for (let k = 0; k < N; k++) {
    const a0 = (k / N) * 2 * PI, a1 = ((k + 1) / N) * 2 * PI, am = (a0 + a1) / 2;
    for (let i = 0; i + 1 < anneaux.length; i++) {
      const [r0] = anneaux[i], [r1, c] = anneaux[i + 1], y0 = H + bombe(r0), y1 = H + bombe(r1), rm = r1 * 0.985;
      // (la toile se creuse entre deux baleines : le bord festonne)
      const p00 = [Math.cos(a0) * r0, y0, Math.sin(a0) * r0], p01 = [Math.cos(a1) * r0, y0, Math.sin(a1) * r0], p10 = [Math.cos(a0) * r1, y1, Math.sin(a0) * r1], p11 = [Math.cos(a1) * r1, y1, Math.sin(a1) * r1], m1 = [Math.cos(am) * rm, y1 - 0.012, Math.sin(am) * rm];
      for (const [q, couleur] of [[[p00, p01, p10], c], [[p01, m1, p10], c], [[p01, p11, m1], c]]) { pos.push(...q[0], ...q[1], ...q[2]); cols.push(couleur); pos.push(q[0][0], q[0][1] - 0.006, q[0][2], q[2][0], q[2][1] - 0.006, q[2][2], q[1][0], q[1][1] - 0.006, q[1][2]); cols.push(c === ROUGE || c === ROUGE2 ? '#b8862a' : c); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  toile.piece(g, ROUGE, { couleurs: cols, nuance: 0.012 });
  for (let k = 0; k < N; k++) {
    const a = (k / N) * 2 * PI, c = Math.cos(a), s = Math.sin(a);
    // les baleines, dessus (une fine ligne d'encre brune) et dessous, les petites jambes qui rejoignent le manche
    for (let i = 0; i < 3; i++) { const r0 = 0.02 + (i / 3) * (R - 0.02), r1 = 0.02 + ((i + 1) / 3) * (R - 0.02); toile.baton([c * r0, H + bombe(r0) + 0.006, s * r0], [c * r1, H + bombe(r1) + 0.006, s * r1], 0.0055, '#6a3a22', 3, { trait: false }); toile.baton([c * r0, H + bombe(r0) - 0.014, s * r0], [c * r1, H + bombe(r1) - 0.014, s * r1], 0.007, BAMBOU, 3, { trait: false }); }
    if (k % 2 === 0) toile.baton([0, H - 0.08, 0], [c * R * 0.44, H + bombe(R * 0.44) - 0.016, s * R * 0.44], 0.006, BAMBOU, 3, { trait: false });
    grelots.ovale(0.024, OR, { x: c * R, y: H + bombe(R) - 0.052, z: s * R }, 6).baton([c * R, H + bombe(R) - 0.006, s * R], [c * R, H + bombe(R) - 0.036, s * R], 0.003, '#6a3a22', 3, { trait: false });
  }
  toile.cylindre(0.03, 0.035, 0.05, 8, '#3a2a22', { y: H + 0.31 }).ovale(0.03, OR, { y: H + 0.36 }, 7);
  manche.cylindre(0.016, 0.018, H + 0.42, 8, BAMBOU, { y: (H + 0.42) / 2 - 0.12 });
  for (const y of [0.18, 0.5, 0.82]) manche.cylindre(0.02, 0.02, 0.018, 8, '#a88a48', { y, trait: false });
  manche.cylindre(0.021, 0.021, 0.14, 8, '#7a3a26', { y: -0.04, trait: false });
  return { toile, grelots, manche };
}

/**
 * Les pièces d'hiver du calendrier de l'Avent de la carte (2026-11-22 ; tenues.js, noelTenue) : l'écharpe, le sac de cadeaux, la
 * lanterne (le bonnet de Père Noël et les lunettes flocons sont dans creerHeros, FORMES).
 *
 * L'écharpe rouge (case du 5 décembre) : tricotée à côtes, un gros tour de cou sous le menton (la grosse tête cache le cou, comme
 * pour le collier de magatama), et ses deux pans qui pendent sur la poitrine, à gauche, rayés de blanc près du bas, frangés. Autour
 * d'un buste (comme le collier : rayon(y), aplati, avant) ; large : le tour plus large de tant (posé sur le col d'une cape).
 */
export function echarpeNoel(THREE, a, { avant = 0.014, rayon = (y) => 0.15 + 0.022 * Math.min(1, Math.max(0, (0.8 - y) / 0.25)), aplati = 0.9 } = {}, large = 0) {
  const PI = Math.PI, R1 = '#d23a2e', R2 = '#b93027', BLANC = '#f6f1e6';
  const Y = 0.797 + large * 0.25, rb = rayon(0.8), rx = rb + 0.026 + large, rz = rb * aplati + 0.03 + large, tr = 0.043;
  // le tour du cou : un anneau couché, un peu plus bas devant ; des côtes (une maille sur deux plus sombre, autour)
  const pts = [];
  for (let k = 0; k < 24; k++) { const t = (k / 24) * 2 * PI; pts.push(new THREE.Vector3(Math.sin(t) * rx, Y - 0.014 * Math.cos(t), Math.cos(t) * rz)); }
  a.piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, tr, 10, true), R1, { teinte: (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 56) % 2 ? R1 : R2) });
  // le devant du buste en (x, y)
  const buste = (x, y) => { const r = rayon(y); return aplati * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) + avant; };
  // un pan : une bande de laine large l, épaisse e, du haut (x0, y0) au bas (x1, y1), couchée sur le buste (dz : un peu devant) ;
  // deux rayures blanches près du bas, des rangs de mailles, la frange
  const pan = (x0, y0, x1, y1, l, e, dz) => {
    const g = new THREE.BoxGeometry(l, 1, e, 2, 12, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = 0.5 - p.getY(i), x = x0 + (x1 - x0) * s + p.getX(i), y = y0 + (y1 - y0) * s;
      p.setXYZ(i, x, y, buste(x, y) + e / 2 + 0.004 + dz + p.getZ(i));
    }
    const h = y0 - y1;
    a.piece(g, R1, { teinte: (x, y) => { const v = (y - y1) / h; return (v > 0.09 && v < 0.16) || (v > 0.22 && v < 0.29) ? BLANC : Math.floor(y * 90) % 2 ? R1 : R2; } });
    for (let k = 0; k < 5; k++) {
      const x = x1 + (-0.5 + (k + 0.5) / 5) * l * 0.9, z = buste(x, y1) + e / 2 + 0.004 + dz;
      a.baton([x, y1 + 0.006, z], [x + (x1 - x0) * 0.1, y1 - 0.028, z + 0.004], 0.0045, R1, 4, { trait: false });
    }
  };
  pan(0.072, Y - 0.03, 0.094, 0.5, 0.07, 0.02, 0.006);
  pan(0.112, Y - 0.035, 0.13, 0.6, 0.056, 0.018, 0);
  // le nœud, d'où sortent les pans, contre le tour du cou
  a.ovale(0.036, R1, { x: 0.1, y: Y - 0.05, z: buste(0.1, Y - 0.05) + 0.03, sx: 1.15, sy: 0.85, sz: 0.7 }, 10);
  return a;
}

/**
 * Le sac de cadeaux du Père Noël (case du 16 décembre) : un gros sac de toile sur le dos, à la place du sac à dos, penché vers
 * l'épaule gauche et un peu en arrière ; il est ouvert en haut (le propriétaire, 2026-11-22 : « un peu ouverte en haut et qu'on
 * voie les cadeaux qui sont à l'intérieur ») : son col froncé, sa cordelette rouge et blanche desserrée, dont les deux bouts
 * pendent dans le dos du sac, son bord roulé, plissé ; dedans, dans l'ombre, quatre paquets dont on voit le haut. (D'abord un col
 * noué, d'où trois paquets sortaient à côté de la tête.) Dans le repère du corps ; les bretelles, selon le buste : sanglesHotte.
 * Tout reste sous 0,92 m, où descend le couvre-nuque du casque de samouraï (à 47 cm autour de la tête : il reste ouvert dessous ;
 * l'ancien col noué, plus haut, le traversait). Renvoie { sac, paquets } : deux ateliers.
 */
export function hotteNoel(THREE, atelier) {
  const TOILE = '#c8a066', TOILE2 = '#b9925a', ROUGE = '#e2402e', BLANC = '#f6f1e6', V = (x, y, z) => new THREE.Vector3(x, y, z), a = atelier(), b = atelier();
  // le repère du sac : son axe (y) penché vers l'épaule gauche et en arrière, aplati contre le dos (z)
  const POS = V(0.05, 0.6, -0.37), ROT = new THREE.Euler(-0.28, 0, -0.2), AP = 0.74;
  const Q = new THREE.Quaternion().setFromEuler(ROT), M = new THREE.Matrix4().compose(POS, Q, V(1, 1, AP)), Mi = M.clone().invert();
  const place = { x: POS.x, y: POS.y, z: POS.z, rx: ROT.x, ry: ROT.y, rz: ROT.z, sz: AP };
  // le profil du sac (y, rayon) : le fond, la panse, le col froncé (la cordelette en y = 0,2), le bord, un peu évasé
  const PROFIL = [[-0.25, 0], [-0.238, 0.085], [-0.2, 0.16], [-0.13, 0.212], [-0.05, 0.238], [0.03, 0.236], [0.1, 0.208], [0.155, 0.165], [0.195, 0.138], [0.222, 0.142], [0.25, 0.154]];
  const rayon = (y) => {
    for (let i = 1; i < PROFIL.length; i++) if (y <= PROFIL[i][0]) { const [y0, r0] = PROFIL[i - 1], [y1, r1] = PROFIL[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); }
    return PROFIL[PROFIL.length - 1][1];
  };
  const borne = (v) => Math.min(1, Math.max(0, v));
  // la toile : bosselée par ce qu'il y a dedans sous le col ; au-dessus de la cordelette, des plis, et le bord qui ondule
  const forme = (x, y, z) => {
    const t = Math.atan2(x, z);
    const bosse = (0.065 * Math.sin(t * 3 + y * 9) + 0.04 * Math.sin(t * 5 - y * 14)) * borne((0.17 - y) / 0.05);
    const k = 1 + bosse + 0.075 * Math.sin(t * 8 + 0.6) * borne((y - 0.19) / 0.06);
    return [x * k, y + 0.016 * Math.sin(t * 5 + 1.3) * borne((y - 0.2) / 0.05), z * k];
  };
  const local = (x, y, z) => V(x, y, z).applyMatrix4(Mi);
  a.piece(new THREE.LatheGeometry(PROFIL.map(([y, r]) => new THREE.Vector2(r, y)), 28), TOILE, {
    ...place, deformer: forme,
    teinte: (x, y, z) => {
      const l = local(x, y, z), t = Math.atan2(l.x, l.z);
      // (froncée sous la cordelette : des plis qui montent vers elle ; le bord, ses plis ; ailleurs, le grain de la toile)
      if (l.y > 0.12 && l.y < 0.2) return Math.floor(t * 4.5 + 20) % 2 ? TOILE : TOILE2;
      if (l.y >= 0.2) return Math.sin(t * 8 + 0.6) < -0.35 ? TOILE2 : TOILE;
      return Math.floor((x * 0.6 + y) * 38 + 100) % 2 ? TOILE : TOILE2;
    },
  });
  // le dedans : la toile vue de l'intérieur (le profil pris de haut en bas : ses faces tournées vers l'axe), de plus en plus sombre,
  // et le fond de l'ombre, sous les paquets, qui le ferme (bien en dedans de la toile : plus bas, ses bosses le faisaient ressortir)
  const DEDANS = [[0.247, 0.146], [0.222, 0.132], [0.195, 0.126], [0.16, 0.142], [0.12, 0.162]];
  a.piece(new THREE.LatheGeometry(DEDANS.map(([y, r]) => new THREE.Vector2(r, y)), 28), '#8a6a44', {
    ...place, deformer: forme, trait: false,
    teinte: (x, y, z) => { const ly = local(x, y, z).y; return ly > 0.205 ? '#8a6a44' : ly > 0.16 ? '#6e5236' : '#4f3b27'; },
  })
    .piece(new THREE.CircleGeometry(0.162, 28).rotateX(-Math.PI / 2).translate(0, 0.12, 0), '#3f2f20', { ...place, deformer: forme, trait: false });
  // le bord, roulé : un boudin le long du haut de la toile
  const bord = [];
  for (let k = 0; k < 28; k++) { const t = (k / 28) * 2 * Math.PI, r = rayon(0.248) - 0.002; bord.push(V(...forme(Math.sin(t) * r, 0.248, Math.cos(t) * r))); }
  a.piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bord, true), 56, 0.011, 6, true), TOILE, { ...place, sz: AP });
  // la cordelette desserrée, rouge et blanche, autour du col ; un nœud lâche, et ses deux bouts qui pendent dans le dos du sac,
  // un petit nœud au bout de chacun
  const torsade = (x, y, z) => (Math.floor((x + y + z) * 55 + 100) % 2 ? ROUGE : BLANC);
  const surToile = (t, y, ecart) => { const r = rayon(y) + ecart; return V(...forme(Math.sin(t) * r, y, Math.cos(t) * r)); };
  const tour = [];
  for (let k = 0; k < 24; k++) tour.push(surToile((k / 24) * 2 * Math.PI, 0.2, 0.006));
  a.piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tour, true), 48, 0.011, 6, true), ROUGE, { ...place, teinte: torsade });
  const TN = Math.PI - 0.55, monde = (p) => p.clone().applyMatrix4(M);
  const noeud = monde(surToile(TN, 0.2, 0.016));
  a.ovale(0.02, ROUGE, { x: noeud.x, y: noeud.y, z: noeud.z, sx: 1.2, sy: 0.9, sz: 0.8 }, 8);
  for (const [dt, bas, balance] of [[-0.07, -0.02, -0.012], [0.08, 0.035, 0.01]]) {
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const y = 0.2 - ((0.2 - bas) * k) / 6;
      pts.push(monde(surToile(TN + dt * (k / 6) ** 0.7, y, 0.014 + 0.006 * (k / 6))).add(V(balance * (k / 6) ** 2, 0, 0)).toArray());
    }
    a.tube(pts, 0.0085, ROUGE, { cotes: 6, pas: 20, teinte: torsade });
    const [x, y, z] = pts[pts.length - 1];
    a.ovale(0.016, ROUGE, { x, y: y - 0.006, z }, 7);
  }
  // les paquets, dans le sac : une boîte, deux rubans en croix (un peu plus larges qu'elle), un nœud dessus ; placés dans le repère du
  // sac (leur centre suit son aplatissement, eux non)
  const paquet = (c, ruban, l, h, p, centre, rx, ry, rz, rond = false) => {
    const q = Q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))), e = new THREE.Euler().setFromQuaternion(q);
    const o = centre.clone().applyMatrix4(M), pl = { x: o.x, y: o.y, z: o.z, rx: e.x, ry: e.y, rz: e.z };
    if (rond) b.cylindre(l / 2, l / 2, h, 14, c, pl).cylindre(l / 2 + 0.003, l / 2 + 0.003, 0.02, 14, ruban, pl).boite(0.02, h + 0.004, l + 0.004, ruban, pl);
    else b.boite(l, h, p, c, pl).boite(l + 0.004, h + 0.004, 0.022, ruban, pl).boite(0.022, h + 0.004, p + 0.004, ruban, pl);
    const haut = V(0, h / 2 + 0.01, 0).applyQuaternion(q).add(o);
    for (const s of [-1, 1]) {
      const n = V(s * 0.017, 0, 0).applyQuaternion(q).add(haut), en = new THREE.Euler().setFromQuaternion(q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * 0.5))));
      b.ovale(0.016, ruban, { x: n.x, y: n.y, z: n.z, rx: en.x, ry: en.y, rz: en.z, sx: 1.4, sy: 0.75, sz: 0.55 }, 8);
    }
  };
  paquet('#3f9a64', '#d8302c', 0.1, 0.1, 0.1, V(-0.04, 0.228, 0.025), 0.15, 0.5, 0.22);
  paquet('#3f6fc4', '#f2c443', 0.085, 0.12, 0.08, V(0.058, 0.225, -0.01), -0.12, 0.9, -0.28);
  paquet('#d8302c', '#f6f1e6', 0.07, 0.07, 0.07, V(0.0, 0.215, -0.07), 0.3, 0.2, 0.08);
  paquet('#8a4fb0', '#f2c443', 0.085, 0.06, 0, V(-0.075, 0.2, -0.045), -0.25, 0.3, 0.35, true);
  return { sac: a, paquets: b };
}
/**
 * Le petit épouvantail porté sur le dos (おんぶかかし : Nagoro, 2026-12-16 : la récompense de ses cinq tampons ; mon premier choix, pas encore
 * celui du propriétaire), à la place du sac à dos : il regarde derrière (la caméra du jeu voit son visage へのへのもへじ), les bras ouverts sur leur
 * bâton, un brin de paille au bout des manches ; un chapeau de paille au ruban rouge, une veste bleue rapiécée. Dans le repère du corps ; les
 * bretelles, selon le buste : sanglesHotte. Tout reste sous 0,92 m, comme le sac de cadeaux.
 */
export function kakashiDos(THREE, atelier) {
  const a = atelier(), PI = Math.PI, BAMBOU = '#c8a860', PAILLE = '#e2c684', PAILLE2 = '#cfae64', BLEU = '#4a6a9a', BLEU2 = '#3f5c88', TOILE = '#f4e6cc', NOIR = '#2a2420', ROUGE = '#c8402c', Z = -0.275;
  // la croix : le piquet qui dépasse en bas, le bâton des bras
  a.baton([0, 0.33, Z], [0, 0.72, Z], 0.012, BAMBOU, 6).baton([-0.25, 0.648, Z], [0.25, 0.648, Z], 0.0105, BAMBOU, 6);
  // la veste : le corps, les manches larges ; ses pans croisés, sa ceinture de corde, deux pièces cousues
  a.piece(new THREE.CylinderGeometry(0.073, 0.1, 0.235, 14, 4), BLEU, { y: 0.565, z: Z, sz: 0.74, teinte: (x, y) => (Math.floor((x + 1) * 46) % 3 === 0 ? BLEU2 : BLEU) });
  for (const s of [-1, 1]) {
    a.cylindre(0.046, 0.034, 0.135, 10, BLEU, { x: s * 0.125, y: 0.64, z: Z, rz: s * PI / 2 });
    for (let k = 0; k < 6; k++) { const t = (k / 6) * 2 * PI; a.baton([s * 0.185, 0.645 + 0.012 * Math.sin(t), Z + 0.012 * Math.cos(t)], [s * (0.226 + 0.012 * (k % 2)), 0.64 + 0.032 * Math.sin(t), Z + 0.032 * Math.cos(t)], 0.0045, k % 2 ? PAILLE : PAILLE2, 4, { trait: false }); }
    a.baton([s * 0.046, 0.675, Z - 0.046], [-s * 0.012, 0.585, Z - 0.07], 0.0085, '#f4efe2', 5, { trait: false });
  }
  a.piece(new THREE.TorusGeometry(0.088, 0.0095, 6, 22).rotateX(PI / 2), PAILLE2, { y: 0.532, z: Z, sz: 0.78 });
  a.boite(0.05, 0.046, 0.006, '#e8a040', { x: 0.034, y: 0.49, z: Z - 0.072, ry: -0.3, rx: 0.1, trait: false }).boite(0.036, 0.034, 0.006, '#c86a5a', { x: -0.05, y: 0.6, z: Z - 0.052, ry: 0.55, trait: false });
  // la paille qui sort sous la veste
  for (let k = 0; k < 12; k++) { const t = (k / 12) * 2 * PI; a.baton([0.07 * Math.sin(t), 0.46, Z + 0.05 * Math.cos(t)], [0.09 * Math.sin(t), 0.405 - 0.012 * (k % 3), Z + 0.066 * Math.cos(t)], 0.006, k % 2 ? PAILLE : PAILLE2, 4, { trait: false }); }
  // la tête de toile, son cou noué ; le visage, tourné vers l'arrière : へ へ の の も へ じ
  const YT = 0.765, RT = 0.076, devant = (x, y, e = 0.002) => [-x, YT + y, Z - 0.94 * Math.sqrt(Math.max(0, RT * RT - x * x - y * y)) - e];
  a.ovale(RT, TOILE, { y: YT, z: Z, sz: 0.94 }, 14).piece(new THREE.TorusGeometry(0.036, 0.011, 6, 14).rotateX(PI / 2), ROUGE, { y: 0.693, z: Z });
  const trait = (pts, g = 0.0034) => a.tube(pts.map(([x, y]) => devant(x, y)), g, NOIR, { cotes: 4, pas: pts.length * 4, trait: false });
  for (const s of [-1, 1]) { trait([[s * 0.048, 0.019], [s * 0.031, 0.029], [s * 0.012, 0.018]]); trait([[s * 0.03, 0.012], [s * 0.037, 0.0], [s * 0.028, -0.005], [s * 0.023, 0.004], [s * 0.032, 0.01]], 0.003); }
  trait([[-0.002, 0.008], [-0.003, -0.014], [0.006, -0.019], [0.01, -0.011]], 0.003); trait([[-0.01, -0.003], [0.01, -0.003]], 0.0026); trait([[-0.021, -0.037], [-0.004, -0.029], [0.024, -0.038]]);
  // le chapeau de paille : le bord, la calotte, le ruban
  const chapeau = (r, y) => [r, y];
  a.piece(new THREE.LatheGeometry([chapeau(0, 0.083), chapeau(0.03, 0.079), chapeau(0.056, 0.056), chapeau(0.066, 0.026), chapeau(0.128, 0.0), chapeau(0.126, -0.006), chapeau(0.062, 0.016)].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 20), PAILLE, { y: YT + 0.045, z: Z, rx: -0.1, teinte: (x, y, z) => (Math.floor(Math.hypot(x, z - Z) * 120) % 3 === 0 ? PAILLE2 : PAILLE) })
    .piece(new THREE.CylinderGeometry(0.0635, 0.0685, 0.016, 20, 1, true), ROUGE, { y: YT + 0.078, z: Z - 0.003, rx: -0.1 });
  // les deux cordes qui le tiennent aux bretelles
  for (const s of [-1, 1]) a.baton([s * 0.09, 0.79, -0.2], [s * 0.1, 0.652, Z + 0.01], 0.009, '#8a5a3a', 5);
  return a;
}
/** Les bretelles du sac de cadeaux : deux cordes du haut du sac, par-dessus les épaules, qui descendent sur la poitrine (sur le buste de la tenue). */
export function sanglesHotte(THREE, a, { avant = 0.014, rayon = (y) => 0.15 + 0.022 * Math.min(1, Math.max(0, (0.8 - y) / 0.25)), aplati = 0.9 } = {}) {
  const devant = (x, y) => { const r = rayon(y); return aplati * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) + avant + 0.012; };
  const rb = rayon(0.8), epaule = 0.795 + 0.42 * rb * Math.sqrt(Math.max(0, 1 - (0.105 / rb) ** 2)) + 0.01;
  for (const s of [-1, 1]) {
    a.tube([[s * 0.09, 0.79, -0.2], [s * 0.104, epaule - 0.004, -0.09], [s * 0.106, epaule, 0], [s * 0.104, 0.78, devant(0.104, 0.78)], [s * 0.1, 0.7, devant(0.1, 0.7)], [s * 0.097, 0.62, devant(0.097, 0.62)]], 0.011, '#8a5a3a', { cotes: 6, pas: 30 });
  }
  return a;
}

/**
 * La lanterne de papier (chōchin, 提灯 ; case du 19 décembre) : tenue au bout d'une courte perche de bambou, devant soi, comme pour
 * éclairer le chemin ; le papier crème sur ses côtes de bambou, deux bandes rouges, les couvercles laqués noirs, le gland rouge. Le
 * papier luit la nuit (sorte 'lumiere') ; sa lumière tombe autour (balade.js : une lampe qui suit la lanterne). Renvoie { perche,
 * lanterne } : la perche le long de y depuis la main (y = 0) ; la lanterne pendue sous y = 0 (son crochet), son milieu en y = LANTERNE.y.
 */
export const LANTERNE = { perche: 0.42, y: -0.185 };
export function lanterneChochin(THREE, atelier) {
  const perche = atelier(), lanterne = atelier(), BAMBOU = '#c8a860', NOIR = '#2a2420', PAPIER = '#f8e7bb', COTE = '#ecd39a', ROUGE = '#d8302c', L = LANTERNE.perche;
  perche.cylindre(0.011, 0.012, L + 0.08, 8, BAMBOU, { y: (L + 0.08) / 2 - 0.08 })
    .cylindre(0.015, 0.015, 0.11, 8, '#5a3a26', { y: -0.01, trait: false });
  for (const y of [0.16, 0.32]) perche.cylindre(0.014, 0.014, 0.012, 8, '#a88a48', { y, trait: false });
  // (le bout recourbé, où pend la lanterne)
  perche.baton([0, L - 0.004, 0], [0, L + 0.012, -0.03], 0.006, NOIR, 5);
  // la cordelette, le couvercle du haut et son anneau
  lanterne.baton([0, 0, 0], [0, -0.05, 0], 0.003, NOIR, 4, { trait: false })
    .cylindre(0.052, 0.056, 0.026, 14, NOIR, { y: -0.062 })
    .piece(new THREE.TorusGeometry(0.012, 0.003, 4, 10), NOIR, { y: -0.046, trait: false });
  // le papier : un tonneau sur ses côtes ; rouge près des couvercles ; il luit
  const Ym = LANTERNE.y, R = 0.098, H = 0.21;
  lanterne.piece(new THREE.SphereGeometry(R, 18, 14), PAPIER, {
    y: Ym, sy: H / (2 * R) * 1.02, sorte: 'lumiere', trait: true,
    deformer: (x, y, z) => { const f = Math.min(1, 0.82 + 0.18 * Math.cos((y / R) * 1.4)); return [x * f, y, z * f]; },
    teinte: (x, y) => { const v = (y - Ym) / (H / 2); return Math.abs(Math.abs(v) - 0.72) < 0.07 ? ROUGE : Math.floor((v + 1) * 7.5) % 2 ? PAPIER : COTE; },
  });
  lanterne.cylindre(0.05, 0.046, 0.022, 14, NOIR, { y: Ym - H / 2 - 0.006 })
    .cylindre(0.008, 0.008, 0.012, 6, NOIR, { y: Ym - H / 2 - 0.022, trait: false })
    .cylindre(0.012, 0.006, 0.06, 6, ROUGE, { y: Ym - H / 2 - 0.058 });
  return { perche, lanterne };
}

/**
 * L'arc et le carquois de Hachiman (弓と矢筒 : le sanctuaire Isaniwa ; le 2026-12-30, le propriétaire a demandé une autre récompense que la flèche
 * porte-bonheur tenue à la main, trop petite : celle-ci se voit de dos, comme on voit le voyageur presque tout le temps), à la place du sac à dos.
 * Isaniwa est un sanctuaire de Hachiman, le dieu des archers. Un carquois de laque vermillon cerclé d'or, le médaillon aux trois virgules (三つ巴) ;
 * cinq flèches aux plumes blanches barrées de rouge, dont une hamaya, la flèche qui « brise le malheur », avec son grelot et sa tablette de bois ;
 * l'arc de laque noire, ligaturé de rouge et de blanc, sa poignée au tiers (l'arc japonais, 弓, est plus long en haut), entre le carquois et le dos.
 * Dans le repère du corps ; la sangle, selon le buste : sangleCarquois. Tout passe à côté de la tête.
 */
const CARQUOIS = { bas: [-0.115, 0.385, -0.262], haut: [0.148, 0.735, -0.262] };
export function carquoisHachiman(THREE, atelier) {
  const a = atelier(), PI = Math.PI, ROUGE = '#cf3f2a', NOIR = '#2a2420', OR = '#e2b23a', BLANC = '#f6f1e6', BOIS = '#e0c08a';
  const V = (q) => new THREE.Vector3(...q), B = V(CARQUOIS.bas), Y = V(CARQUOIS.haut).sub(B), L = Y.length(), Z = new THREE.Vector3(0, 0, -1), X = new THREE.Vector3();
  Y.normalize(); X.crossVectors(Y, Z).normalize();
  const M = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(B), ici = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M).toArray();
  const poser = (g, c, o) => a.piece(g.applyMatrix4(M), c, o);
  // le tube : un seul profil (le fond bombé, le ventre, l'ouverture évasée, sa lèvre rentrée), peint par bandes
  const profil = [[0, -0.012], [0.034, -0.01], [0.049, 0.004], [0.053, 0.03], [0.05, L * 0.45], [0.054, L * 0.82], [0.062, L - 0.004], [0.059, L + 0.006], [0.05, L], [0.046, L - 0.05], [0, L - 0.055]];
  const bande = (y) => (y < 0.05 || y > L - 0.062 ? NOIR : ROUGE);
  poser(new THREE.LatheGeometry(new THREE.SplineCurve(profil.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(44), 22), ROUGE, { teinte: (x, y, z) => bande(new THREE.Vector3(x, y, z).sub(B).dot(Y)) });
  for (const [y, r] of [[0.052, 0.0535], [L - 0.062, 0.0565], [L + 0.002, 0.061]]) poser(new THREE.TorusGeometry(r, 0.0048, 6, 26).rotateX(PI / 2).translate(0, y, 0), OR);
  // le médaillon : un disque noir au bord d'or, trois virgules d'or qui tournent
  const yM = L * 0.47, zM = 0.0505;
  poser(new THREE.CylinderGeometry(0.0375, 0.041, 0.012, 24).rotateX(PI / 2).translate(0, yM, zM - 0.002), NOIR);
  poser(new THREE.TorusGeometry(0.0385, 0.0042, 6, 26).translate(0, yM, zM + 0.003), OR);
  for (let k = 0; k < 3; k++) {
    const t0 = (k * 2 * PI) / 3 + 0.4, pts = [];
    poser(new THREE.SphereGeometry(0.0098, 12, 8).scale(1, 1, 0.45).translate(0.0145 * Math.cos(t0), yM + 0.0145 * Math.sin(t0), zM + 0.005), OR, { trait: false });
    for (let i = 0; i <= 6; i++) { const u = i / 6, t = t0 + 0.25 + u * 1.45, r = 0.0185 + 0.0095 * u; pts.push(new THREE.Vector3(r * Math.cos(t), yM + r * Math.sin(t), zM + 0.0055)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0062, 5), A = g.attributes.position;   // (la queue de la virgule : de plus en plus fine)
    for (let s = 0; s <= 10; s++) { const q = new THREE.CatmullRomCurve3(pts).getPointAt(s / 10), f = 1 - 0.78 * (s / 10); for (let c = 0; c <= 5; c++) { const n = s * 6 + c; A.setXYZ(n, q.x + (A.getX(n) - q.x) * f, q.y + (A.getY(n) - q.y) * f, q.z + (A.getZ(n) - q.z) * f); } }
    poser(g, OR, { trait: false });
  }
  // les cinq flèches, en éventail : la hampe, l'encoche dorée, trois plumes, blanches à deux barres rouges (cinq bandes chacune)
  const BARBES = [[0, 0.03, 0.012, 0.03, BLANC], [0.03, 0.046, 0.03, 0.032, '#c8402c'], [0.046, 0.068, 0.032, 0.032, BLANC], [0.068, 0.084, 0.032, 0.031, '#c8402c'], [0.084, 0.118, 0.031, 0.008, BLANC]];
  const barbe = ([y0, y1, l0, l1]) => { const s = new THREE.Shape(); s.moveTo(0.004, y0); s.lineTo(l0, y0); s.lineTo(l1, y1); s.lineTo(0.004, y1); s.lineTo(0.004, y0); return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }).translate(0, 0, -0.002); };
  const FL = [[-0.026, 0.004, 0.118, -0.16], [0.0, 0.02, 0.16, -0.03], [0.026, 0.0, 0.128, 0.15], [-0.012, -0.022, 0.186, -0.07], [0.016, -0.022, 0.198, 0.07]];
  FL.forEach(([x, z, h, rz], k) => {
    const N = new THREE.Matrix4().makeRotationZ(-rz).setPosition(x, L - 0.03, z), pose = (g, c, o) => poser(g.applyMatrix4(N), c, o);
    pose(new THREE.CylinderGeometry(0.0062, 0.0062, h + 0.04, 7).translate(0, (h - 0.04) / 2 + 0.02, 0), k % 2 ? '#e8dcc0' : BLANC);
    pose(new THREE.SphereGeometry(0.0088, 8, 6).translate(0, h + 0.042, 0), OR);
    for (let i = 0; i < 3; i++) for (const q of BARBES) pose(barbe(q).rotateY((i * 2 * PI) / 3 + 0.5 + k).translate(0, h - 0.092, 0), q[4], { trait: q[4] === BLANC });
  });
  // la hamaya : son grelot et sa petite tablette, pendus à deux cordelettes rouges devant le carquois
  const noeud = ici(0.03, L + 0.03, 0.012), gr = [noeud[0] + 0.022, noeud[1] - 0.1, -0.345], em = [noeud[0] - 0.036, noeud[1] - 0.118, -0.345];
  for (const q of [gr, em]) a.tube([noeud, [(noeud[0] + q[0]) / 2, noeud[1] - 0.022, -0.335], [q[0], q[1] + 0.02, q[2]]], 0.0036, '#c8402c', { cotes: 5, pas: 10, trait: false });
  a.boule(0.0185, OR, { x: gr[0], y: gr[1] + 0.004, z: gr[2] }, 2).boite(0.024, 0.0045, 0.006, NOIR, { x: gr[0], y: gr[1] - 0.004, z: gr[2] - 0.0165, trait: false });
  const ema = new THREE.Shape(); ema.moveTo(-0.027, -0.018); ema.lineTo(0.027, -0.018); ema.lineTo(0.027, 0.011); ema.lineTo(0, 0.024); ema.lineTo(-0.027, 0.011); ema.lineTo(-0.027, -0.018);
  a.piece(new THREE.ExtrudeGeometry(ema, { depth: 0.007, bevelEnabled: false }).translate(em[0], em[1], em[2] - 0.0035), BOIS).cylindre(0.009, 0.009, 0.002, 12, '#c8402c', { x: em[0], y: em[1] - 0.001, z: em[2] - 0.0045, rx: PI / 2, trait: false });
  // l'arc, dans l'autre sens : le bois courbé, ses deux bouts qui repartent, la corde ; la poignée au tiers, les ligatures
  // (en bas, il s'écarte de la jupe et des jambes ; en haut, il s'arrête sous les couettes)
  const P = [[0.232, 0.352, -0.24], [0.196, 0.366, -0.234], [0.092, 0.452, -0.208], [0.0, 0.572, -0.196], [-0.088, 0.698, -0.196], [-0.18, 0.812, -0.198], [-0.27, 0.89, -0.202], [-0.308, 0.9, -0.204]], C = new THREE.CatmullRomCurve3(P.map((q) => new THREE.Vector3(...q)));
  a.tube(P, 0.0115, NOIR, { cotes: 7, pas: 40 });
  const lie = (u, l, c, r) => { const n = 3, q = []; for (let i = 0; i <= n; i++) q.push(C.getPointAt(Math.min(1, Math.max(0, u + (l * (i / n - 0.5))))).toArray()); a.tube(q, r, c, { cotes: 7, pas: 4, trait: false }); };
  lie(0.36, 0.13, '#c8402c', 0.0142);
  for (const u of [0.07, 0.16, 0.24, 0.5, 0.6, 0.7, 0.8, 0.9]) { lie(u, 0.018, '#c8402c', 0.0132); lie(u + 0.02, 0.012, BLANC, 0.0131); }
  a.tube([[0.226, 0.354, -0.24], [0.045, 0.539, -0.197], [-0.303, 0.901, -0.204]], 0.0032, BLANC, { cotes: 5, pas: 12, trait: false });
  return a;
}
/** Sa sangle : une tresse rouge du haut du carquois, par-dessus l'épaule, en travers de la poitrine, puis sous l'autre bras jusqu'au bas du carquois (sur le buste de la tenue). */
export function sangleCarquois(THREE, a, { avant = 0.014, rayon = (y) => 0.15 + 0.022 * Math.min(1, Math.max(0, (0.8 - y) / 0.25)), aplati = 0.9 } = {}) {
  const devant = (x, y) => { const r = rayon(y); return aplati * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) + avant + 0.01; };
  const rb = rayon(0.8), epaule = 0.795 + 0.42 * rb * Math.sqrt(Math.max(0, 1 - (0.105 / rb) ** 2)) + 0.01, r = rayon(0.58) + 0.014, pts = [[0.118, 0.7, -0.222], [0.112, 0.785, -0.165], [0.106, epaule - 0.002, -0.08], [0.104, epaule, 0], [0.098, 0.78, devant(0.098, 0.78)]];
  // (elle reste au-dessus de la taille : une jupe évasée la couperait)
  for (let k = 1; k <= 5; k++) { const x = 0.098 - 0.042 * k, y = 0.78 - 0.037 * k; pts.push([x, y, devant(x, y)]); }
  pts.push([-r * 0.97, 0.575, 0.05], [-r, 0.566, -0.03], [-r * 0.84, 0.555, -0.125], [-0.075, 0.53, -0.19], [-0.02, 0.515, -0.216]);
  a.tube(pts, 0.0125, '#b8341f', { cotes: 6, pas: 48 });
  return a;
}

/**
 * Le shamisen de Sawaichi (Tsubosaka-dera, 2026-11-05 : la récompense de ses tampons, choisie par le propriétaire) : le luth à trois cordes que
 * jouait Sawaichi, le mari aveugle du 壺坂霊験記. Le corps carré (胴) aux côtés un peu bombés, tendu de peau blanche devant et derrière, son
 * cadre de bois sombre ; le long manche (棹) sans frettes ; la tête (天神) recourbée en arrière, ses trois chevilles d'ivoire (糸巻) ; le
 * chevalet (駒) ; les trois cordes de soie. Le plectre en éventail (撥), à part. Son axe : y, le long du manche ; y = 0 : le pied du manche, juste
 * au-dessus du corps (dont le milieu est en y = SHAMISEN.yC) ; la peau regarde vers +z. Renvoie { instrument, plectre } : deux ateliers ; le
 * plectre : y = 0 au milieu du poing, la lame vers −y, son bord à SHAMISEN.plectre du poing, sa largeur en x.
 */
export const SHAMISEN = { yC: -0.15, e: 0.06, plectre: 0.1 };
export function shamisenSawaichi(THREE, atelier) {
  const instrument = atelier(), plectre = atelier(), BOIS = '#3a2418', BOIS2 = '#4a2e1e', PEAU = '#f2ece0', IVOIRE = '#efe6cc', SOIE = '#f6eed4';
  // (à la taille du voyageur, grosse tête comprise : un peu plus grand que nature, sinon on ne le lisait pas, un bâton et un triangle ; le corps
  // moins épais que nature : tenu devant les habits, il faut que les mains l'atteignent, 2026-11-08)
  const l = 0.21, h = 0.22, { e, yC } = SHAMISEN;
  // le corps : le cadre (quatre côtés bombés), la peau devant et derrière, un peu en retrait
  instrument.piece(new THREE.BoxGeometry(l, h, e, 3, 3, 1), BOIS, { y: yC, deformer: (px, py, pz) => [px * (1 + 0.08 * (1 - (2 * py / h) ** 2)), py * (1 + 0.06 * (1 - (2 * px / l) ** 2)), pz], nuance: 0.02 });
  for (const s of [-1, 1]) instrument.boite(l - 0.016, h - 0.016, 0.004, PEAU, { y: yC, z: s * (e / 2 + 0.001), trait: false });
  // le manche, la tête recourbée, les chevilles
  instrument.boite(0.024, 0.54, 0.024, BOIS2, { y: 0.2, nuance: 0.02 })
    .boite(0.03, 0.09, 0.036, BOIS, { y: 0.505, z: -0.012, rx: -0.35 });
  for (const [yy, s] of [[0.475, 1], [0.505, -1], [0.535, 1]]) instrument.cylindre(0.008, 0.01, 0.09, 6, IVOIRE, { x: s * 0.03, y: yy, z: -0.014, rz: Math.PI / 2 });
  // le chevalet sur la peau, les trois cordes jusqu'à la tête
  instrument.boite(0.034, 0.008, 0.008, IVOIRE, { y: yC - 0.035, z: e / 2 + 0.006, trait: false });
  for (const dx of [-0.007, 0, 0.007]) instrument.boite(0.002, 0.65, 0.002, SOIE, { x: dx, y: 0.14, z: e / 2 + 0.009, trait: false });
  // le plectre : son manche dans le poing ; la lame qui s'évase jusqu'à son bord droit, large et mince, couleur d'écaille (il était à l'envers,
  // le large contre la main, et blanc sur la peau blanche, 2026-11-08)
  const L = SHAMISEN.plectre;
  plectre.cylindre(0.008, 0.0095, 0.06, 6, '#2a1c12', { y: 0.004 })
    .piece(new THREE.BoxGeometry(1, L - 0.024, 1), '#e0ad52', {
      y: -(L + 0.024) / 2, nuance: 0.02,
      deformer: (x, y, z) => { const f = 0.5 - y / (L - 0.024); return [x * (0.022 + 0.07 * f), y, z * (0.011 - 0.007 * f)]; },
    });
  return { instrument, plectre };
}

/**
 * Le shamisen tenu (2026-11-08, le propriétaire : « quand le personnage commence à jouer il passe à travers les vêtements et la main passe
 * dedans ») : devant soi, en marchant comme pour en jouer (pendu à la main, son manche entrait dans la tête et le corps dans la jupe). La pose
 * passe devant toutes les tenues : la jupe, l'obi, la jupe de lames de l'armure, les pompons et la conque de l'étole du yamabushi ; avec des
 * bras d'une pièce, la main à 0,31 m de l'épaule. Trouvée par le calcul, d'après le devant de chaque tenue, case par case. Dans le repère du
 * corps : centre, le milieu du corps de l'instrument ; manche, vers sa tête ; peau, où elle regarde (redressée à angle droit du manche) ;
 * prise, où la main gauche tient le manche (depuis son pied) ; frappe, où le bord du plectre touche les cordes, et main, où est la main droite
 * (x, y de l'instrument ; sa distance aux cordes suit de la longueur du plectre) ; epaules, les épaules avancées ; ecart, un peu écartées (les
 * manches passent à côté des pattes de la cape du loup, sur la poitrine).
 */
export const JEU_SHAMISEN = {
  centre: [-0.277, 0.46, 0.405], manche: [0.925, 0.362, -0.114], peau: [-0.241, 0.791, 0.562],
  prise: 0.41, frappe: [-0.067, -0.086], main: [-0.14, -0.08], epaules: 0.085, ecart: 0.012,
};

export function capeCormoran(THREE, atelier, { y = 0.8, k = 1 } = {}) {
  const PI = Math.PI, t0 = PI - 1.95, t1 = PI + 1.95;
  const BRONZE = ['#6b5a3a', '#5e5034', '#73603e', '#52492f'], NOIR = '#29271f', BLANC = '#f3f0e6', BLANC2 = '#dcd6c6';
  // le rayon de la cape à la hauteur yy (évasée vers le bas, comme le mino) ; chaque rang 1,5 cm au-dessus du précédent
  const r = (yy) => (0.212 + (y - yy) * 0.36) * k;
  const hasardP = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const haut = atelier(), ourlet = [];
  // les rangs, du bas vers le haut : [pointe, base, largeur, nombre]
  const RANGS = [[y - 0.46, y - 0.25, 0.104, 16], [y - 0.36, y - 0.16, 0.1, 15], [y - 0.25, y - 0.07, 0.094, 14], [y - 0.15, y + 0.005, 0.086, 13]];
  // (le pivot de l'ourlet, les deux rangs du bas : à la hauteur des pointes du troisième rang, sur la ligne des plumes du
  // deuxième ; ce qui est au-dessus, sous le troisième rang, rentre un peu quand le bas s'écarte : la doublure du bas est plus
  // en dedans)
  const [yt1, yb1] = RANGS[1], yp = RANGS[2][0] + 0.012, rp = r(yb1) + 0.015 + (r(yt1) + 0.012 - r(yb1)) * ((yb1 - yp) / (yb1 - yt1));
  RANGS.forEach(([yt, yb, large, n], i) => {
    const dr = 0.015 * i, morceaux = i <= 1 ? 6 : 1;
    for (let j = 0; j < n; j++) {
      const t = t0 + ((j + 0.5) / n) * (t1 - t0), s = Math.sin(t), c = Math.cos(t);
      const rb = r(yb) + dr, rt = r(yt) + dr + 0.012;
      const plume = {
        base: [rb * s, yb, rb * c], pointe: [rt * s, yt, rt * c], normale: [s, 0.36, c], large: large * k, epais: 0.011, c: BRONZE[Math.floor(hasardP(i * 31 + j) * 4)],
        bout: NOIR, finBout: 0.7, roulis: (j % 2 ? 0.09 : -0.09), bombe: 0.007,
      };
      if (morceaux === 1) { plumeCormoran(THREE, haut, plume); continue; }
      // (les deux rangs du bas : en six morceaux, chacun son pivot au milieu du morceau ; il tourne autour de la tangente : les
      // pointes s'écartent vers le dehors)
      const m = Math.floor((j / n) * morceaux);
      if (!ourlet[m]) {
        const tm = t0 + ((m + 0.5) / morceaux) * (t1 - t0);
        ourlet[m] = { a: atelier(), pivot: [rp * Math.sin(tm), yp, rp * Math.cos(tm)], axe: [-Math.cos(tm), 0, Math.sin(tm)], t: tm };
      }
      const o = ourlet[m], [px, py, pz] = o.pivot;
      plumeCormoran(THREE, o.a, { ...plume, base: [plume.base[0] - px, plume.base[1] - py, plume.base[2] - pz], pointe: [plume.pointe[0] - px, plume.pointe[1] - py, plume.pointe[2] - pz] });
    }
  });
  // le col : de petites plumes blanches tout autour du cou (sauf devant), par-dessus le haut du dernier rang
  for (let j = 0; j < 16; j++) {
    const t = PI - 2.3 + ((j + 0.5) / 16) * 4.6, s = Math.sin(t), c = Math.cos(t), rb = 0.168 * k, rt = 0.206 * k;
    plumeCormoran(THREE, haut, { base: [rb * s, y + 0.045, rb * c], pointe: [rt * s, y - 0.05, rt * c], normale: [s, 0.9, c], large: 0.062 * k, epais: 0.01, c: BLANC, bout: BLANC2, roulis: j % 2 ? 0.1 : -0.1, bombe: 0.005 });
  }
  // la doublure sombre (vue par devant, sous les bras) : deux bandes de cône tournées vers l'intérieur, un rien en dedans des
  // plumes ; la basse avec l'ourlet (dans le morceau du milieu, elle ne bouge pas : l'ourlet s'écarte d'elle)
  const DOUBLURE = '#23282a';
  for (const [ya, yb, dedans] of [[y - 0.2, y + 0.01, 0.012], [y - 0.44, y - 0.18, 0.05]]) {
    const h = yb - ya;
    haut.piece(new THREE.CylinderGeometry(r(yb) - dedans, r(ya) - dedans, h, 26, 1, true, t0, t1 - t0), DOUBLURE, { y: (ya + yb) / 2, sx: -1, trait: false });
  }
  return { haut, ourlet };
}

/** Les petits outils du pelage du loup : un vecteur de longueur 1 ; le produit de deux vecteurs ; un nombre tiré d'une graine (toujours le même). */
const norme3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const croix3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hasardL = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// le pelage d'un loup gris, du dessous (0) au dos (1) : crème, gris fauve, gris, gris sombre, presque noir
const TONS_LOUP = ['#f3f0e7', '#d9d3c7', '#afaca5', '#83848a', '#5f6169'];
/** La couleur du pelage en d (0 à 1), en couleurs de travail, à mélanger sommet par sommet. */
const tonLoup = (THREE) => {
  const T = TONS_LOUP.map((c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; });
  return (d) => { const v = Math.min(0.999, Math.max(0, d)) * (T.length - 1), i = Math.floor(v), f = v - i; return [0, 1, 2].map((k) => T[i][k] + (T[i + 1][k] - T[i][k]) * f); };
};
/**
 * Un pelage : des touffes de poils, longues, effilées, dans une seule pièce sans trait d'encre (leur dessous, vu d'en bas, c'est la coque du trait, sombre).
 * Ni leurs normales ni leurs couleurs ne sont celles de leurs facettes : la normale est celle de la forme d'en dessous (N, un peu au hasard : toute la fourrure
 * s'éclaire d'un bloc, et le bord de l'ombre y fait des dents, de touffe en touffe) ; la couleur va de la racine, sombre, à la pointe, claire, et du milieu aux bords
 * (sans ça : du papier déchiré ; en rangs de lames : la cape de plumes, 2026-11-02). o : l'origine de la pièce (un morceau de l'ourlet : son pivot).
 * À poser dans l'atelier avant toute autre pièce (poser).
 */
function fourrure(THREE, o = [0, 0, 0]) {
  const pos = [], nor = [], col = [], US = [0, 0.3, 0.62, 1], LARGEURS = [0.6, 1, 0.72, 0], BOMBES = [0.7, 1, 0.7, 0];
  return {
    /** Une touffe : de B à la pointe P, courbée par M, couchée sur la surface de normale N ; c0, c1 : la couleur de sa racine, de sa pointe (tonLoup). */
    touffe(B, M, P, N, large, c0, c1) {
      const anneaux = US.map((u, i) => {
        const v = 1 - u, C = [0, 1, 2].map((k) => v * v * B[k] + 2 * v * u * M[k] + u * u * P[k] - o[k]);
        const T = norme3([0, 1, 2].map((k) => 2 * v * (M[k] - B[k]) + 2 * u * (P[k] - M[k]))), X = norme3(croix3(T, N)), w = (large / 2) * LARGEURS[i], h = large * 0.3 * BOMBES[i];
        const c = [0, 1, 2].map((k) => c0[k] + (c1[k] - c0[k]) * u);
        const som = (p, s, e) => ({ p, n: norme3([N[0] + X[0] * s + T[0] * 0.35 * u, N[1] + X[1] * s + T[1] * 0.35 * u, N[2] + X[2] * s + T[2] * 0.35 * u]), c: [c[0] * e, c[1] * e, c[2] * e] });
        return { L: som([C[0] - X[0] * w, C[1] - X[1] * w, C[2] - X[2] * w], -0.7, 0.86), H: som([C[0] + N[0] * h, C[1] + N[1] * h, C[2] + N[2] * h], 0, 1), R: som([C[0] + X[0] * w, C[1] + X[1] * w, C[2] + X[2] * w], 0.7, 0.86) };
      });
      const tri = (...vs) => { for (const v of vs) { pos.push(...v.p); nor.push(...v.n); col.push(...v.c); } };
      for (let i = 0; i < 3; i++) {
        const a = anneaux[i], b = anneaux[i + 1];
        tri(a.L, a.H, b.H);
        tri(a.H, a.R, b.R);
        if (i < 2) { tri(a.L, b.H, b.L); tri(a.H, b.R, b.H); }
      }
    },
    /** Une mèche : deux brins, de la même racine, qui s'écartent au bout, l'un plus court (une seule grosse touffe, en forme de feuille, c'est une plume). */
    meche(B, M, P, N, large, c0, c1, g) {
      const X = norme3(croix3([P[0] - B[0], P[1] - B[1], P[2] - B[2]], N)), w = large * 0.62, court = 0.68 + 0.22 * hasardL(g), de = (q, s, e = 1) => [0, 1, 2].map((k) => q[k] + X[k] * s * large + (B[k] + (q[k] - B[k]) * e - q[k]));
      this.touffe(de(B, -0.2), de(M, -0.25), de(P, -0.42), N, w, c0, c1);
      this.touffe(de(B, 0.2), de(M, 0.25, court), de(P, 0.42, court), N, w, c0.map((v) => v * 0.97), c1.map((v) => v * 0.97));
    },
    poser(a) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      a.piece(g, TONS_LOUP[2], { trait: false });
      const fin = a.fin;
      a.fin = (d, p) => { const f = fin(d, p); f.geometrie.attributes.normal.array.set(nor); f.geometrie.attributes.color.array.set(col); return f; };
      return a;
    },
  };
}

/**
 * La cape du loup (Yakushima : la récompense de ses tampons, choisie par le propriétaire à la place du chapeau-champignon). Le 2026-11-02, il la
 * trouvait trop proche de la cape de plumes (la même cloche, en rangs de lames) : « il faudrait que ça ressemble plus à une fourrure de loup ».
 * C'est maintenant une peau de loup jetée sur les épaules : un pelage de longues touffes, sans rangs, qui s'écartent de la ligne du dos ; le dos gris sombre,
 * les flancs gris et fauves, les bords crème, comme un loup gris ; une crinière sur les épaules, une queue touffue au bout noir (queue), le cuir de la peau
 * dedans (les deux pattes de devant pendent sur la poitrine, avec les crocs : collierCrocs) ; la capuche : la tête du loup, endormie, ses oreilles ; levée sur la
 * tête quand on n'a pas de chapeau (capucheTete, dans le repère de la tête : cy, son milieu ; r, son rayon), couchée dans le dos sinon (capucheDos). Ouverte
 * devant, comme le mino. Le bas du pelage en six morceaux qui s'écartent quand on court (animerCape). Renvoie { haut, ourlet, queue, capucheDos, capucheTete } (des ateliers).
 */
export function capeLoup(THREE, atelier, { y = 0.8, cy = 0.25, r: rt = 0.3 } = {}) {
  const PI = Math.PI, t0 = PI - 1.78, t1 = PI + 1.78, ton = tonLoup(THREE), serre = (v, a, b) => Math.min(b, Math.max(a, v));
  const CUIR = '#b7a386', ENCRE = '#2c282c', OREILLE = '#d9cdbd', NOIR = '#3b3b42', [CREME, FAUVE, GRIS, SOMBRE, TRES_SOMBRE] = TONS_LOUP;
  /** La racine et la pointe d'une touffe : d, sa place sur le loup ; un peu au hasard, quelques poils plus sombres ou plus clairs. */
  const couleurs = (d, g) => {
    const h = hasardL(g), n = (hasardL(g + 0.5) - 0.5) * 0.09 + (h < 0.13 ? 0.15 : h > 0.9 ? -0.13 : 0);
    return [ton(d + n + 0.16), ton(d + n - 0.05)];
  };
  /** La couleur de la coque sous le poil, en d : un peu plus sombre que lui. */
  const dessousDe = (d) => TONS_LOUP[serre(Math.round((d + 0.25) * 4), 0, 4)];
  const piecePleine = (a, pos, c, o) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); a.piece(geo, c, o); };

  // ---- la peau : un cône un peu aplati (rayon, AX, AZ), le bas plus long au milieu du dos (yBas) ; sur(t, yy, plus) : un point à l'angle t depuis l'avant (le dos en π)
  const AX = 1.12, AZ = 1.12, rayon = (yy) => 0.24 + (y - yy) * 0.2, yBas = (t) => y - 0.43 + 0.09 * ((t - PI) / 1.78) ** 2;
  const sur = (t, yy, plus = 0) => { const r = rayon(yy) + plus; return [AX * r * Math.sin(t), yy, AZ * r * Math.cos(t)]; };
  const NORM = (t, g, m = 0.2) => norme3([Math.sin(t) / AX + (hasardL(g) - 0.5) * 0.26, m + (hasardL(g + 0.1) - 0.5) * 0.26, Math.cos(t) / AZ + (hasardL(g + 0.2) - 0.5) * 0.26]);
  // (le poil le plus sombre au milieu du dos ; du bruit lent, pour des groupes de longues touffes au bas)
  const dorsal = (t) => Math.max(0, 1 - Math.abs(t - PI) / 1.78) ** 0.8;
  const bruit = (t) => 0.5 + 0.28 * Math.sin(t * 6.3 + 1) + 0.22 * Math.sin(t * 14.1 + 2.3);
  const yp = y - 0.25, haut = atelier(), Fh = fourrure(THREE), ourlet = [];
  const morceau = (t) => {
    const m = Math.min(5, Math.floor(((t - t0) / (t1 - t0)) * 6));
    if (!ourlet[m]) {
      const tm = t0 + ((m + 0.5) / 6) * (t1 - t0), pivot = sur(tm, yp, 0.012);
      ourlet[m] = { a: atelier(), F: fourrure(THREE, pivot), pivot, axe: [-Math.cos(tm), 0, Math.sin(tm)], t: tm };
    }
    return ourlet[m];
  };
  // les touffes du pelage, sans rangs : une grille tirée au hasard, de haut en bas ; elles s'écartent de la ligne du dos
  let g = 0;
  for (let yy = y - 0.04; yy > y - 0.5; yy -= 0.046) {
    const n = Math.round(((t1 - t0) * rayon(yy) * 1.03) / 0.046);
    for (let j = 0; j < n; j++) {
      g += 1;
      const t = t0 + ((j + 0.5 + (hasardL(g) - 0.5) * 0.95) / n) * (t1 - t0), yb = yy + (hasardL(g + 0.3) - 0.5) * 0.045, ybas = yBas(t);
      if (yb < ybas + 0.03) continue;
      const cote = serre((t - PI) / 0.5, -1, 1), r = rayon(yb);
      let L = 0.14 + 0.09 * hasardL(g + 0.4);
      // (ce qui descend jusqu'au bas : il le dépasse, plus ou moins, par groupes : un bas effiloché, pas une frange régulière)
      const auBord = yb - L < ybas + 0.03;
      if (auBord) L = yb - ybas + 0.015 + 0.11 * bruit(t) * (0.4 + 0.6 * hasardL(g + 0.45));
      const dt = (cote * (0.08 + 0.2 * hasardL(g + 0.5)) * L + (hasardL(g + 0.55) - 0.5) * 0.035) / r, t2 = serre(t + dt, t0 - 0.03, t1 + 0.03), tm = t + (t2 - t) * 0.45 + ((hasardL(g + 0.6) - 0.5) * 0.02) / r;
      const B = sur(t, yb, 0.006), M = sur(tm, yb - L * 0.5, 0.022), P = sur(t2, yb - L, 0.02 + 0.02 * hasardL(g + 0.65) + (auBord ? 0.012 : 0));
      const d = dorsal(t) * (0.62 + 0.42 * Math.min(1, (yb - ybas) / 0.3)), large = (0.046 + 0.022 * hasardL(g + 0.7)) * (auBord ? 1.1 : 1), [c0, c1] = couleurs(d, g + 0.8);
      (yb < yp ? morceau(t).F : Fh).meche(B, M, P, NORM(t, g), large, c0, c1, g + 0.9);
    }
  }
  // la crinière, sur les épaules : trois couches de longues touffes qui partent du cou
  for (const [r0, y0, r1, L0, nb, dec] of [[0.17, y + 0.055, 0.3, 0.27, 34, 0], [0.155, y + 0.075, 0.28, 0.22, 30, 0.5], [0.14, y + 0.09, 0.25, 0.17, 26, 0.2]]) {
    for (let j = 0; j < nb; j++) {
      g += 1;
      const t = PI - 2 + ((j + dec + (hasardL(g) - 0.5) * 0.7) / nb) * 4, s = Math.sin(t), c = Math.cos(t), dd = Math.abs(t - PI), L = L0 * (0.82 + 0.36 * hasardL(g + 0.4)) * (dd > 1.6 ? 0.72 : 1), cote = serre((t - PI) / 0.5, -1, 1);
      const t2 = t + cote * (0.04 + 0.1 * hasardL(g + 0.5)), r2 = r0 + (r1 - r0) * (0.85 + 0.3 * hasardL(g + 0.6)), rm = r0 + (r2 - r0) * 0.78, tm = t + (t2 - t) * 0.4;
      const [c0, c1] = couleurs(Math.max(0, 1 - dd / 2.05) ** 0.9 * 0.96, g + 0.8);
      Fh.touffe([AX * r0 * s, y0, AZ * r0 * c], [AX * rm * Math.sin(tm), y0 - L * 0.24, AZ * rm * Math.cos(tm)], [AX * r2 * Math.sin(t2), y0 - L * 0.86, AZ * r2 * Math.cos(t2)], NORM(t, g, 0.62), 0.05 + 0.024 * hasardL(g + 0.7), c0, c1);
    }
  }
  // le bord de la peau, devant : un bourrelet de poil crème, de longues touffes tournées vers l'avant (de face, des touffes vues par la tranche faisaient des lames)
  for (const s of [-1, 1]) {
    const te = PI + s * 1.76;
    for (let j = 0; j < 9; j++) {
      g += 1;
      const yb = y - 0.015 - j * 0.042 + (hasardL(g) - 0.5) * 0.02, L = 0.13 + 0.05 * hasardL(g + 0.3), ybas = yBas(te), yf = Math.max(ybas - 0.05 - 0.05 * hasardL(g + 0.35), yb - L), N = norme3([Math.sin(te) * 0.75, 0.15, Math.cos(te) * 0.75 + 0.75]), [c0, c1] = couleurs(0.06, g + 0.8);
      Fh.touffe(sur(te, yb, 0.012), sur(te - s * 0.01, (yb + yf) / 2, 0.03), sur(te + s * 0.015, yf, 0.026), N, 0.05 + 0.016 * hasardL(g + 0.5), c0, c1);
    }
  }
  Fh.poser(haut);
  // le dessous, d'un seul tenant : il donne son trait d'encre au dehors de la cape ; son poil plus sombre, entre les touffes ; dedans, le cuir
  {
    const N = 30, M = 6, posC = [], colC = [], posD = [];
    const A = (i, j) => { const t = t0 + (i / N) * (t1 - t0), yy = y + 0.02 + (yBas(t) - y - 0.02) * (j / M); return { t, yy }; };
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const q = [A(i, j), A(i + 1, j), A(i + 1, j + 1), A(i, j + 1)], E = q.map((p) => sur(p.t, p.yy)), D = q.map((p) => sur(p.t, p.yy, -0.012));
        posC.push(...E[0], ...E[3], ...E[2], ...E[0], ...E[2], ...E[1]);
        const c = dessousDe(dorsal(q[0].t) * 0.8);
        colC.push(c, c);
        posD.push(...D[0], ...D[2], ...D[3], ...D[0], ...D[1], ...D[2]);
      }
    }
    piecePleine(haut, posC, GRIS, { couleurs: colC });
    piecePleine(haut, posD, CUIR, { trait: false });
  }
  /** Un boudin de fourrure le long de points : le col, le bord de la capuche (un tube un peu bosselé, sous les touffes). */
  const boudin = (a, pts, R, c, n = 16) => {
    const C = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), PAS = 60, COTES = 7;
    const geo = new THREE.TubeGeometry(C, PAS, R, COTES, false), p = geo.attributes.position, cc = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const rang = Math.floor(i / (COTES + 1)), f = rang / PAS;
      C.getPoint(f, cc);
      const b = 0.9 + 0.12 * Math.sin(f * n * PI) + 0.07 * Math.sin(f * n * 2.7 * PI + 1), fin = Math.min(1, Math.min(f, 1 - f) * 16);
      p.setXYZ(i, cc.x + (p.getX(i) - cc.x) * b * fin, cc.y + (p.getY(i) - cc.y) * b * fin, cc.z + (p.getZ(i) - cc.z) * b * fin);
    }
    a.piece(geo, c, { nuance: 0.012 });
  };
  // le col, sous la crinière : il lui donne son volume et son trait ; le bourrelet du bord de la peau
  {
    const pts = [];
    for (let j = 0; j <= 16; j++) { const u = PI - 1.92 + (j / 16) * 3.84; pts.push([AX * 0.18 * Math.sin(u), y + 0.014, AZ * 0.18 * Math.cos(u)]); }
    boudin(haut, pts, 0.07, GRIS, 10);
    for (const s of [-1, 1]) {
      const te = PI + s * 1.77, b = [];
      for (let j = 0; j <= 6; j++) b.push(sur(te, y - 0.01 + (yBas(te) - y - 0.03) * (j / 6), 0.004));
      boudin(haut, b, 0.024, FAUVE, 5);
    }
  }
  for (const o of ourlet) o.F.poser(o.a);

  // ---- la queue : un fuseau touffu qui pend du bas du dos, gris, le dessous clair, le bout noir ; son pivot à la base (elle balance, animerCape)
  const queue = { a: atelier(), pivot: sur(PI, y - 0.3, 0.03) };
  {
    const Fq = fourrure(THREE), Q = (f) => { const v = 1 - f; return [0.012 * Math.sin(f * 4), -0.36 * f, -0.14 * v * f - 0.02 * f * f]; }, Rq = (f) => 0.018 + 0.078 * Math.sin(Math.min(1, f * 1.15) * PI) ** 0.7;
    const noirL = ton(1);
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        g += 1;
        const f = (i + (j % 3) / 3) / 9, f2 = Math.min(1.1, f + 0.3 + 0.08 * hasardL(g + 0.1)), a = (j / 9) * 2 * PI + i * 0.45, s = Math.sin(a), c = Math.cos(a);
        const C1 = Q(f), C2 = Q((f + f2) / 2), C3 = Q(Math.min(1, f2)), r1 = Rq(f) * 0.9, r2 = Rq((f + f2) / 2) * 1.08, r3 = Rq(Math.min(1, f2)) * 0.86 + (f2 > 1 ? -0.012 : 0.006);
        // (le dessus gris, le dessous clair ; le bout noir, comme un loup, peu à peu)
        const base = 0.46 + 0.22 * c, k0 = serre((f - 0.52) / 0.2, 0, 1), k1 = serre((f2 - 0.72) / 0.2, 0, 1), mele = (q, k) => [0, 1, 2].map((m) => q[m] + (noirL[m] * 0.72 - q[m]) * k), n = (hasardL(g + 0.6) - 0.5) * 0.08;
        Fq.touffe([C1[0] + r1 * s, C1[1], C1[2] + r1 * c], [C2[0] + r2 * s, C2[1], C2[2] + r2 * c], [C3[0] + r3 * s, C3[1] - (f2 > 1 ? 0.03 : 0), C3[2] + r3 * c], norme3([s + (hasardL(g) - 0.5) * 0.2, 0.1, c + (hasardL(g + 0.2) - 0.5) * 0.2]), 0.036 + 0.016 * hasardL(g + 0.4), mele(ton(base + n + 0.12), k0), mele(ton(base + n - 0.04), k1));
      }
    }
    Fq.poser(queue.a);
    const noyau = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((f) => new THREE.Vector3(...Q(f))));
    const tube = new THREE.TubeGeometry(noyau, 14, 1, 7, false), p = tube.attributes.position, cc = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const f = Math.floor(i / 8) / 14, r = Rq(f) * 0.86 * Math.min(1, (1 - f) * 7 + 0.1);
      noyau.getPoint(f, cc);
      p.setXYZ(i, cc.x + (p.getX(i) - cc.x) * r, cc.y + (p.getY(i) - cc.y) * r, cc.z + (p.getZ(i) - cc.z) * r);
    }
    queue.a.piece(tube, GRIS, { teinte: (x, yy) => (yy < -0.2 ? NOIR : GRIS) });
  }

  // ---- la tête du loup, endormie : le dessus du museau, sombre, le dessous crème, la truffe, les yeux fermés en biais ; dans le repère { x, y, z, rx, ry, s }, le museau vers +z
  const teteLoup = (a, q) => {
    const poser = (geo, c, trait = true) => a.piece(geo, c, { ...q, trait });
    const boule = (r, x, yy, z, sx, sy, sz, n = 10) => new THREE.SphereGeometry(r, n, Math.max(5, n - 3)).scale(sx, sy, sz).translate(x, yy, z);
    poser(boule(0.13, 0, 0.038, 0, 0.92, 0.62, 1), GRIS);
    poser(boule(0.094, 0, 0.012, 0.1, 0.76, 0.56, 1.42), '#a3a29d');
    poser(boule(0.07, 0, 0.038, 0.13, 0.46, 0.42, 1.25, 8), SOMBRE, false);
    poser(boule(0.076, 0, -0.03, 0.11, 0.76, 0.46, 1.4), CREME);
    poser(boule(0.03, 0, 0.012, 0.238, 1.05, 0.78, 0.8, 8), NOIR, false);
    poser(new THREE.BoxGeometry(0.008, 0.024, 0.008).translate(0, -0.02, 0.232), ENCRE, false);
    for (const s of [-1, 1]) {
      poser(new THREE.BoxGeometry(0.066, 0.01, 0.014).rotateZ(s * 0.34).rotateY(s * 0.62).translate(s * 0.074, 0.058, 0.09), ENCRE, false);
      poser(boule(0.016, s * 0.068, 0.098, 0.03, 1.4, 0.62, 0.7, 6), CREME, false);
    }
    return a;
  };
  /** Une oreille de loup, un triangle aux côtés bombés : le dos sombre, le dedans clair (du côté sens) ; O, son pied. */
  const oreilleLoup = (a, O, s, e = 1, sens = 1) => {
    const bombe = (h) => (x, yy, z) => { const v = yy / h + 0.5, l = 1 + 0.42 * Math.sin(PI * Math.min(1, v)); return [x * l, yy, z * l]; };
    a.piece(new THREE.ConeGeometry(0.098 * e, 0.19 * e, 7, 3), SOMBRE, { x: O[0], y: O[1] + 0.075 * e, z: O[2], sz: 0.58, rz: -s * 0.3, ry: s * 0.25, deformer: bombe(0.19 * e), teinte: (x, yy) => (yy > O[1] + 0.12 * e ? TRES_SOMBRE : SOMBRE) });
    a.piece(new THREE.ConeGeometry(0.058 * e, 0.125 * e, 6, 2), OREILLE, { x: O[0] - s * 0.002 * e, y: O[1] + 0.06 * e, z: O[2] + sens * 0.042 * e, sz: 0.24, rz: -s * 0.3, ry: s * 0.25, deformer: bombe(0.125 * e), trait: false });
  };

  // ---- la capuche couchée dans le dos : la tête du loup qui dort, tournée vers l'arrière, les oreilles dressées, du poil autour
  const capucheDos = atelier();
  {
    const Fd = fourrure(THREE), Cy = y - 0.02, Cz = -0.285, RX = 0.2, RY = 0.165, RZ = 0.125;
    const ici = (a, b, plus = 0) => [(RX + plus) * Math.sin(a) * Math.cos(b), Cy + (RY + plus) * Math.sin(b), Cz - (RZ + plus) * Math.cos(a) * Math.cos(b)];
    for (let j = 0; j < 104; j++) {
      g += 1;
      // (a, b : tirés sur la moitié de boule tournée vers l'arrière ; le poil part du museau, en éventail, et la pesanteur le tire)
      const a = (hasardL(g) - 0.5) * 3.1, b = (hasardL(g + 0.2) - 0.5) * 2.7, loin = Math.hypot(a, b) || 1;
      if (loin < 0.42) continue;
      const da = a / loin, db = b / loin - 0.55, L = 0.42 + 0.24 * hasardL(g + 0.3), n = norme3([Math.sin(a) * Math.cos(b) + (hasardL(g + 0.4) - 0.5) * 0.24, Math.sin(b) + (hasardL(g + 0.5) - 0.5) * 0.24, -Math.cos(a) * Math.cos(b)]);
      const [c0, c1] = couleurs(0.76 - 0.5 * Math.abs(Math.sin(a)) - 0.16 * (b < -0.2 ? 1 : 0), g + 0.8);
      Fd.touffe(ici(a, b, 0.004), ici(a + da * L * 0.5, b + db * L * 0.5, 0.016), ici(a + da * L, b + db * L, 0.014 + 0.014 * hasardL(g + 0.55)), n, 0.032 + 0.016 * hasardL(g + 0.6), c0, c1);
    }
    Fd.poser(capucheDos);
    capucheDos.ovale(1, GRIS, { y: Cy, z: Cz, sx: RX, sy: RY, sz: RZ }, 12);
    teteLoup(capucheDos, { x: 0, y: Cy - 0.02, z: Cz - RZ + 0.045, ry: PI, rx: -0.46, s: 0.8 });
    for (const s of [-1, 1]) oreilleLoup(capucheDos, [s * 0.115, Cy + 0.115, Cz - 0.03], s, 0.74, -1);
  }

  // ---- la capuche levée : une coque ajustée à la tête, ouverte sur le visage ; du poil qui part du front, passe sur le crâne et descend dans la nuque ; plus sombre sur la ligne
  // du crâne, clair sur les joues et autour du visage ; sur le front, la tête du loup qui dort, ses oreilles
  const capucheTete = atelier(), RC = rt + 0.05;
  const dir = (l, b) => [Math.sin(l) * Math.cos(b), Math.sin(b), Math.cos(l) * Math.cos(b)];
  const bossele = (l, b) => 1 + 0.012 * Math.sin(l * 7 + b * 6) + 0.01 * Math.sin(l * 13 - b * 9);
  const dehors = (D, plus = 0) => { const R = RC + plus; return [D[0] * R, cy + 0.01 + D[1] * R * 1.02, -0.016 + D[2] * R]; };
  const pt = (l, b, plus = 0) => { const D = dir(l, b), R = RC * bossele(l, b) + plus; return [D[0] * R, cy + 0.01 + D[1] * R * 1.02, -0.016 + D[2] * R]; };
  const visage = (l, b) => (l / 1.12) ** 2 + ((b + 0.04) / 0.8) ** 2;
  const dessous = (l) => -0.62 - 0.55 * (Math.abs(l) / PI);
  // (d'où part le poil : le milieu du front ; il s'en éloigne, et la pesanteur le tire vers le bas)
  const FRONT = dir(0, 0.72);
  const flot = (D) => {
    const pd = D[0] * FRONT[0] + D[1] * FRONT[1] + D[2] * FRONT[2], loin = [pd * D[0] - FRONT[0], pd * D[1] - FRONT[1], pd * D[2] - FRONT[2]];
    return norme3([loin[0] + D[0] * D[1] * 0.45, loin[1] + (-1 + D[1] * D[1]) * 0.45, loin[2] + D[2] * D[1] * 0.45]);
  };
  // (la place sur le loup : sombre sur la ligne du crâne, clair vers les joues et le visage)
  const surCrane = (D, l, b) => { const pres = Math.max(0, 1 - (visage(l, b) - 1) / 1.1), bas = serre((0.15 - b) / 0.9, 0, 1); return Math.max(0, 1 - Math.abs(D[0]) / 0.92) ** 0.9 * (1 - 0.85 * pres) * (0.68 + 0.36 * (1 - bas)) + 0.05; };
  {
    const Ft = fourrure(THREE);
    for (let b = 1.46; b > -1.3; b -= 0.165) {
      const n = Math.max(3, Math.round((2 * PI * RC * Math.cos(b)) / 0.066));
      for (let j = 0; j < n; j++) {
        g += 1;
        const l0 = -PI + ((j + 0.5 + (hasardL(g) - 0.5) * 0.9) / n) * 2 * PI, b0 = Math.min(1.5, b + (hasardL(g + 0.2) - 0.5) * 0.16);
        if (b0 < dessous(l0) - 0.02 || visage(l0, b0) < 1.04) continue;
        const D = dir(l0, b0), F = flot(D), bas = serre((0.15 - b0) / 0.9, 0, 1), L = (0.15 + 0.08 * hasardL(g + 0.3)) * (1 + 0.32 * bas), lat = (hasardL(g + 0.35) - 0.5) * 0.14, X = norme3(croix3(D, F));
        const fin = norme3([0, 1, 2].map((k) => D[k] + (F[k] + X[k] * lat) * (L / RC))), mil = norme3([0, 1, 2].map((k) => D[k] + (F[k] + X[k] * lat * 0.2) * (L / RC) * 0.5));
        // (pas de pointe dans l'ouverture du visage : sous le museau, des piquants sur la frange)
        if (visage(Math.atan2(fin[0], fin[2]), Math.asin(fin[1])) < 1.2) continue;
        const n2 = norme3([D[0] + (hasardL(g + 0.4) - 0.5) * 0.24, D[1] + (hasardL(g + 0.45) - 0.5) * 0.24, D[2] + (hasardL(g + 0.5) - 0.5) * 0.24]), [c0, c1] = couleurs(surCrane(D, l0, b0), g + 0.8);
        Ft.meche(dehors(D, 0.004), dehors(mil, 0.016 + 0.006 * bas), dehors(fin, 0.014 + 0.016 * hasardL(g + 0.55) + 0.024 * bas), n2, 0.056 + 0.024 * hasardL(g + 0.6), c0, c1, g + 0.9);
      }
    }
    // autour du visage : de fines touffes crème, qui partent du bord et suivent le poil voisin, de longueurs inégales (couchées droit vers l'arrière, en échelle, elles faisaient des plumes)
    for (let j = 0; j < 58; j++) {
      g += 1;
      const u = -2.62 + ((j + 0.5 + (hasardL(g) - 0.5) * 0.9) / 58) * 5.24, l = 1.17 * Math.sin(u), b = -0.04 + 0.85 * Math.cos(u), D = dir(l, b), F = flot(D), L = (0.07 + 0.08 * hasardL(g + 0.2)) * (Math.abs(u) < 1.2 ? 0.8 : 1) / RC, dl = Math.sin(u), db = Math.cos(u), X = dir(l + dl * 0.2, b + db * 0.2);
      // (jamais vers le visage : en haut, le poil qui part du front y descendait, des pointes sur la frange)
      const hors = [0, 1, 2].map((k) => (X[k] - D[k]) * 5), vers = F[0] * hors[0] + F[1] * hors[1] + F[2] * hors[2] > 0.2 ? F : norme3(hors);
      const pli = (f) => norme3([0, 1, 2].map((k) => D[k] + (vers[k] * 0.8 + hors[k] * 0.4) * L * f));
      const d = (Math.abs(u) < 1.2 ? 0.28 : 0.06) + (hasardL(g + 0.25) - 0.5) * 0.06;
      Ft.touffe(dehors(D, 0.03), dehors(pli(0.5), 0.034), dehors(pli(1), 0.012 + 0.016 * hasardL(g + 0.3)), norme3(pli(0.5)), 0.03 + 0.016 * hasardL(g + 0.5), ton(d + 0.1), ton(d - 0.04));
    }
    Ft.poser(capucheTete);
  }
  // la coque : le dehors (le poil plus sombre, entre les touffes), et le dedans, autour des ouvertures
  {
    const N = 26, M = 13, posC = [], colC = [], posD = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const l0 = -PI + (i / N) * 2 * PI, l1 = -PI + ((i + 1) / N) * 2 * PI, b0 = -PI / 2 + 0.2 + (j / M) * (PI - 0.2), b1 = -PI / 2 + 0.2 + ((j + 1) / M) * (PI - 0.2), lm = (l0 + l1) / 2, bm = (b0 + b1) / 2;
        if (visage(lm, bm) < 1 || bm < dessous(lm)) continue;
        // (un sommet dans l'ouverture du visage : ramené sur son bord ; sans ça, un bord en escalier, sous le boudin)
        const net = (l, b) => { const v = visage(l, b); return v < 1 ? pt(l / Math.sqrt(v), (b + 0.04) / Math.sqrt(v) - 0.04) : pt(l, b); };
        const A = net(l0, b0), B = net(l1, b0), C = net(l1, b1), E = net(l0, b1), c = dessousDe(surCrane(dir(lm, bm), lm, bm));
        // (les faces vers le dehors : d'une latitude à l'autre, dans le sens de la longitude)
        posC.push(...A, ...B, ...C, ...A, ...C, ...E);
        colC.push(c, c);
        if (visage(lm, bm) < 2.1 || bm < dessous(lm) + 0.42) {
          const dd = (P) => [P[0] * 0.965, cy + 0.01 + (P[1] - cy - 0.01) * 0.965, -0.016 + (P[2] + 0.016) * 0.965];
          posD.push(...dd(A), ...dd(C), ...dd(B), ...dd(A), ...dd(E), ...dd(C));
        }
      }
    }
    piecePleine(capucheTete, posC, GRIS, { couleurs: colC });
    piecePleine(capucheTete, posD, CUIR, { trait: false });
  }
  // le bord : un boudin de fourrure autour du visage, d'une joue à l'autre, par-dessus la tête
  {
    const pts = [];
    for (let j = 0; j <= 24; j++) {
      const u = -2.62 + (j / 24) * 5.24, l = 1.17 * Math.sin(u), b = -0.04 + 0.85 * Math.cos(u), d = dir(l, b);
      pts.push([d[0] * RC * 1.005, cy + 0.01 + d[1] * RC * 1.005, -0.016 + d[2] * RC * 1.005]);
    }
    boudin(capucheTete, pts, 0.04, CREME, 7);
  }
  for (const s of [-1, 1]) oreilleLoup(capucheTete, pt(s * 0.92, 0.94, 0.018), s, 1.16);
  const M0 = pt(0, 0.82, -0.012);
  teteLoup(capucheTete, { x: 0, y: M0[1], z: M0[2], rx: 0.3 });
  return { haut, ourlet, queue, capucheDos, capucheTete };
}

/**
 * Le collier de crocs de la cape du loup : un cordon de cuir autour du cou, qui retombe sur la poitrine (comme le collier de magatama : mêmes
 * mesures, BUSTES), et cinq crocs d'ivoire pendus devant, le plus grand au milieu ; de chaque côté, une patte de devant du loup qui pend de la crinière, couchée sur la
 * poitrine, ses doigts et ses griffes. On ne le porte que si rien d'autre n'est au cou.
 */
export function collierCrocs(THREE, a, { bas = 0.735, avant = 0.014, rayon = (y) => 0.15 + 0.022 * Math.min(1, Math.max(0, (0.8 - y) / 0.25)), aplati = 0.9 } = {}) {
  const PI = Math.PI, CUIR = '#6a4a30', IVOIRE = '#f2e6c4', BOUT = '#d9c79c', NOIR = '#3b3b42', ton = tonLoup(THREE), F = fourrure(THREE);
  const buste = (x, y) => { const r = rayon(y); return aplati * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)); };
  // les pattes : d'abord leur poil (fourrure, la première pièce de l'atelier)
  const patteX = (y) => 0.112 + 0.01 * Math.sin((0.8 - y) * 5), patteZ = (x, y) => Math.max(0.1, buste(x, y) + avant + 0.02);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 22; j++) {
      const yb = 0.81 - (j % 11) * 0.021, a0 = -1.1 + (j / 21) * 2.2 + (hasardL(j * 3.1 + s) - 0.5) * 0.3, L = 0.075 + 0.04 * hasardL(j * 1.7 + s), yf = Math.max(0.585, yb - L), sa = Math.sin(a0), ca = Math.cos(a0), R0 = 0.033;
      const point = (yy, plus) => { const x = s * patteX(yy); return [x + sa * (R0 + plus), yy, patteZ(x, yy) + ca * (R0 + plus) * 0.8]; };
      F.touffe(point(yb, 0), point((yb + yf) / 2, 0.012), point(yf, 0.004), norme3([sa, 0.1, ca]), 0.03 + 0.012 * hasardL(j * 2.3 + s), ton(0.2 + 0.1 * hasardL(j + s)), ton(0.02 + 0.08 * hasardL(j * 1.3 + s)));
    }
  }
  F.poser(a);
  for (const s of [-1, 1]) {
    const pts = [0.815, 0.76, 0.7, 0.64, 0.6].map((yy) => { const x = s * patteX(yy); return [x, yy, patteZ(x, yy)]; });
    a.tube(pts, 0.03, TONS_LOUP[1], { cotes: 7, pas: 10 });
    const [px, py, pz] = pts[4], z = (dx) => pz + 0.012 - Math.abs(dx) * 0.2;
    a.ovale(0.046, TONS_LOUP[0], { x: px, y: py - 0.026, z: z(0), sx: 0.96, sy: 0.84, sz: 0.72 }, 8);
    for (const k of [-1, 0, 1]) {
      a.ovale(0.0185, TONS_LOUP[0], { x: px + k * 0.027, y: py - 0.066 + Math.abs(k) * 0.008, z: z(0) + 0.022, sy: 1.1, sz: 0.85 }, 6);
      a.cone(0.0072, 0.022, 4, NOIR, { x: px + k * 0.028, y: py - 0.091 + Math.abs(k) * 0.008, z: z(0) + 0.028, rx: PI + 0.25, trait: false });
    }
  }
  const point = (t) => {
    const c = Math.cos(t), devant = Math.max(0, -c), d2 = devant * devant;
    const x = Math.sin(t) * (0.1 - 0.045 * d2), y = 0.84 + (bas - 0.84) * d2;
    const derriere = -0.07 * Math.max(0, c), w = Math.min(1, Math.max(0, -c / 0.3));
    return [x, y, derriere * (1 - w) + (buste(x, y) + avant) * w];
  };
  const tour = [];
  for (let k = 0; k <= 32; k++) tour.push(point((k / 32) * 2 * PI));
  a.tube(tour, 0.0065, CUIR, { cotes: 5, pas: 64, trait: false });
  for (const [e, u] of [[-0.9, 0.78], [-0.46, 0.92], [0, 1.15], [0.46, 0.92], [0.9, 0.78]]) {
    const [x, y, z] = point(PI + e), L = 0.072 * u, inc = -e * 0.28;
    // (un croc : pointé vers le bas, un peu tourné vers le milieu ; son talon pris dans le cordon)
    a.cone(0.0155 * u, L, 6, IVOIRE, { x: x + Math.sin(inc) * L * 0.46, y: y - Math.cos(inc) * L * 0.46 - 0.002, z: z + 0.008, rx: PI, rz: inc, teinte: (px, py) => (py < y - L * 0.68 ? BOUT : IVOIRE) })
      .ovale(0.0105 * u, CUIR, { x, y: y + 0.002, z: z + 0.006, sy: 0.7, trait: false }, 6);
  }
  return a;
}

/**
 * Le collier de magatama (勾玉, Takachiho, 2026-10-25) : les joyaux en forme de virgule des dieux du Japon (le collier
 * suspendu à l'arbre sacré devant la grotte d'Amaterasu, avec le miroir). Un cordon autour du cou qui retombe sur la
 * poitrine, des perles de cornaline et de cristal, trois magatama de jade, le plus grand au milieu. bas : la hauteur du bas
 * du cordon ; avant : son écart devant le buste ; rayon(y) : le rayon du buste à la hauteur y (le tee-shirt, le chemisier,
 * une tenue : un cylindre aplati devant, d'aplati).
 */
export function collierMagatama(THREE, a, { bas = 0.735, avant = 0.014, rayon = (y) => 0.15 + 0.022 * Math.min(1, Math.max(0, (0.8 - y) / 0.25)), aplati = 0.9 } = {}) {
  const PI = Math.PI, CORDE = '#7a2a24', JADE = '#3f9a64', JADE2 = '#6cc28a';
  // le devant du buste à la hauteur y, à l'écart x du milieu
  const buste = (x, y) => {
    const r = rayon(y);
    return aplati * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2));
  };
  // le point du cordon à l'angle t (0 : derrière la nuque, π : en bas, devant) : autour du cou (caché sous la grosse tête),
  // puis sur la poitrine en U, à avant du buste
  const point = (t) => {
    const c = Math.cos(t), devant = Math.max(0, -c), d2 = devant * devant;
    const x = Math.sin(t) * (0.1 - 0.045 * d2), y = 0.84 + (bas - 0.84) * d2;
    const derriere = -0.07 * Math.max(0, c), w = Math.min(1, Math.max(0, -c / 0.3));
    return [x, y, derriere * (1 - w) + (buste(x, y) + avant) * w];
  };
  const tour = [];
  for (let k = 0; k <= 32; k++) tour.push(point((k / 32) * 2 * PI));
  a.tube(tour, 0.0065, CORDE, { cotes: 5, pas: 64, trait: false });
  // les perles : cornaline (orangée) et cristal, de chaque côté, entre les petits magatama et le cou (devant les magatama,
  // elles les cachaient) ; le cordon nu de l'un à l'autre
  [0.86, 1.06, 1.26].forEach((e, k) => {
    for (const s of [-1, 1]) {
      const [x, y, z] = point(PI + s * e);
      a.boule(0.0095, k % 2 ? '#e8f2ee' : '#d8642a', { x, y, z: z + 0.003, trait: false }, 1);
    }
  });
  // les magatama : la forme des « virgules » du yin et du yang (une tête ronde, percée, et une queue qui s'effile en
  // s'enroulant), en jade poli (les bords arrondis), suspendus au cordon par leur trou ; le grand au milieu, un petit de
  // chaque côté, la queue tournée vers le milieu. (La première version, une virgule en tube vue de face avec un point
  // sombre, ressemblait à une petite grenouille verte.) En unités de u : haute de 3,9, large de 3, le trou en (0,1 ; 1).
  const contour = [];
  const arc = (cx, cy, r, a0, a1, n, depuis = 0) => { for (let k = depuis; k <= n; k++) { const t = a0 + ((a1 - a0) * k) / n; contour.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
  // (le dos : le grand demi-cercle, du bout de la queue jusqu'en haut ; la tête, autour de son côté ; le creux : le
  // petit demi-cercle jusqu'au bout de la queue, émoussé, sinon l'arrondi des bords s'y croiserait)
  arc(0, 0, 2, -PI / 2 + 0.35, PI / 2, 16);
  arc(0, 1, 1, PI / 2, (3 * PI) / 2, 12, 1);
  arc(0, -1, 1, PI / 2, -PI / 2 + 0.5, 10, 1);
  const magatama = (x, y, z, u, sens, rz) => {
    const forme = new THREE.Shape(contour.map(([px, py]) => new THREE.Vector2(px * sens, py)));
    const trou = new THREE.Path();
    trou.absarc(0.1 * sens, 1, 0.48, 0, 2 * PI, true);
    forme.holes.push(trou);
    const g = new THREE.ExtrudeGeometry(forme, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.32, bevelSize: 0.18, bevelSegments: 2, curveSegments: 10 });
    // (le trou sur le cordon : la forme se place sous lui, un peu devant, et le cordon passe derrière elle)
    g.translate(-0.1 * sens, -1, -0.3 + 0.62);
    a.piece(g, JADE, { x, y, z, rz, s: u, teinte: (px, py) => (py > y - 0.4 * u ? JADE2 : JADE) });
  };
  const [, yb, zb] = point(PI);
  magatama(0, yb, zb, 0.0125, 1, 0);
  for (const s of [-1, 1]) {
    const [x, y, z] = point(PI + s * 0.6);
    magatama(x, y, z, 0.0082, s, s * 0.22);
  }
  return a;
}

/**
 * Le relief de ce qu'on porte sur le buste (2026-10-30) : pour un point (x, y), le z du tissu le plus en avant (sens 1) ou
 * le plus en arrière (sens −1), d'après les triangles de ses géométries (geos, posées comme le buste) ; null à côté. Une
 * grille de 5 mm, lue au plus haut des quatre points voisins : ce qu'on y pose ne s'y enfonce pas. L'étole du yamabushi s'y
 * couche : elle suit chaque tenue (les revers de la veste, le col du happi, le croisé d'un kimono, la cuirasse).
 */
export function reliefBuste(geos, sens = 1) {
  const X0 = -0.26, Y0 = 0.36, PAS = 0.005, NX = 105, NY = 117, z = new Float32Array(NX * NY).fill(-Infinity);
  for (const geo of geos) {
    const p = geo.attributes.position.array;
    for (let k = 0; k < p.length; k += 9) {
      const ax = p[k], ay = p[k + 1], az = p[k + 2] * sens, bx = p[k + 3], by = p[k + 4], bz = p[k + 5] * sens, cx = p[k + 6], cy = p[k + 7], cz = p[k + 8] * sens;
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-12) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - X0) / PAS)), i1 = Math.min(NX - 1, Math.floor((Math.max(ax, bx, cx) - X0) / PAS));
      const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - Y0) / PAS)), j1 = Math.min(NY - 1, Math.floor((Math.max(ay, by, cy) - Y0) / PAS));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const x = X0 + i * PAS, y = Y0 + j * PAS, l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
          if (l1 < -1e-6 || l2 < -1e-6 || l1 + l2 > 1 + 1e-6) continue;
          const v = l1 * az + l2 * bz + (1 - l1 - l2) * cz;
          if (v > z[j * NX + i]) z[j * NX + i] = v;
        }
      }
    }
  }
  return (x, y) => {
    const i = Math.floor((x - X0) / PAS), j = Math.floor((y - Y0) / PAS);
    let m = -Infinity;
    for (let b = j; b <= j + 1; b++) for (let a = i; a <= i + 1; a++) if (a >= 0 && b >= 0 && a < NX && b < NY && z[b * NX + a] > m) m = z[b * NX + a];
    return m === -Infinity ? null : m * sens;
  };
}

/**
 * L'étole du yamabushi (結袈裟) et sa conque (法螺貝) : la récompense des Trente Bouddhas (2026-10-29). Refaite le 2026-10-30
 * (le propriétaire : « Tu peux faire le collier mieux que ça » : six boules grises à facettes en deux chaînes, une bande
 * qu'on ne voyait pas, une conque en damier) comme le vrai yuigesa : une bande de brocart (金襴 : violet, liserée et semée
 * de losanges d'or) passée derrière la nuque, qui descend en deux bandes sur la poitrine ; six pompons de coton (梵天, les
 * six perfections), quatre devant et deux dans le dos ; la conque (une trompette des mers) pendue à la hanche droite par un
 * cordon tressé. devant(x, y), dos(x, y) : le relief de ce qu'on porte (reliefBuste), où la bande se couche et où la conque
 * s'appuie ; arriere : l'atelier de ce qui est dans le dos (à part : le sac le cache), ou null (les longs cheveux de la fille
 * le couvrent). x < 0 : la droite du voyageur.
 */
export function etoleYamabushi(THREE, a, { devant, dos = null, arriere = null }) {
  const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const VIOLET = '#5e3d86', VIOLET2 = '#432a62', OR = '#d9ab45', OR2 = '#a87d2c', OR3 = '#efc95e', COTON = '#faf7f0', BLANC = '#f4f0e6';
  // la bande : large de W, épaisse de E, un liseré d'or de B de chaque côté ; JEU : son écart au tissu
  const W = 0.036, E = 0.006, B = 0.0065, JEU = 0.003;
  /**
   * Une ligne [[x, y]…] couchée sur le relief f (sens 1 devant, −1 dans le dos) : des points { p, n } (n vers le dehors).
   * Sous toute sa largeur, le tissu (cinq points) donne sa pente en travers et la hauteur où rien ne dépasse dessous ;
   * le long de la ligne, cette hauteur est lissée sans jamais descendre sous elle.
   */
  const coucher = (ligne, f, sens) => {
    const appuis = ligne.map(([x, y]) => {
      const us = [-2, -1, 0, 1, 2].map((k) => k * (W / 4 + 0.001)), zs = us.map((u) => f(x + u, y));
      const pris = us.map((u, k) => [u, zs[k] === null ? null : zs[k] * sens]).filter(([, v]) => v !== null);
      if (!pris.length) return [0.15, 0];
      const moy = pris.reduce((s, [, v]) => s + v, 0) / pris.length;
      const pente = Math.max(-0.6, Math.min(0.6, pris.reduce((s, [u, v]) => s + u * (v - moy), 0) / (pris.reduce((s, [u]) => s + u * u, 0) || 1)));
      return [Math.max(...pris.map(([u, v]) => v - pente * u)) + JEU, pente];
    });
    const n = ligne.length, voisin = (t, i) => t[Math.min(n - 1, Math.max(0, i))];
    const appui = appuis.map(([h]) => h), pentes = appuis.map(([, s]) => s);
    const haut = appui.map((v, i) => Math.max(v, voisin(appui, i - 1), voisin(appui, i + 1)));
    const z = haut.map((v, i) => Math.max(appui[i], 0.25 * voisin(haut, i - 1) + 0.5 * v + 0.25 * voisin(haut, i + 1)));
    return ligne.map(([x, y], i) => {
      const gy = (voisin(z, i + 1) - voisin(z, i - 1)) / (voisin(ligne, i + 1)[1] - voisin(ligne, i - 1)[1] || 1);
      const gx = 0.25 * voisin(pentes, i - 1) + 0.5 * pentes[i] + 0.25 * voisin(pentes, i + 1);
      return { p: V(x, y, z[i] * sens), n: V(-gx, -gy, sens).normalize() };
    });
  };
  /**
   * Une bande le long de points { p, n } : le dessus en trois (un liseré d'or, le violet, un liseré), les côtés, le dessous,
   * fermée aux deux bouts ; des losanges d'or semés sur le violet, un tous les trois points, là où on la voit (sous le menton).
   */
  const bande = (at, pts) => {
    const pos = [], couleurs = [], tri = (A, Bv, C, c) => { pos.push(A.x, A.y, A.z, Bv.x, Bv.y, Bv.z, C.x, C.y, C.z); couleurs.push(c); };
    const sections = pts.map(({ p, n }, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].p.clone().sub(pts[Math.max(i - 1, 0)].p).normalize();
      const nn = n.clone().addScaledVector(t, -n.dot(t)).normalize(), b = V().crossVectors(t, nn);
      const dessous = [-W / 2, W / 2].map((u) => p.clone().addScaledVector(b, u));
      const dessus = [-W / 2, -W / 2 + B, W / 2 - B, W / 2].map((u) => p.clone().addScaledVector(nn, E).addScaledVector(b, u));
      return { p, t, n: nn, b, dessous, dessus };
    });
    for (let i = 0; i + 1 < sections.length; i++) {
      const s0 = sections[i], s1 = sections[i + 1];
      for (let k = 0; k < 3; k++) {
        const c = k === 1 ? VIOLET : OR;
        tri(s0.dessus[k], s0.dessus[k + 1], s1.dessus[k + 1], c);
        tri(s0.dessus[k], s1.dessus[k + 1], s1.dessus[k], c);
      }
      tri(s0.dessous[0], s1.dessous[1], s0.dessous[1], VIOLET2);
      tri(s0.dessous[0], s1.dessous[0], s1.dessous[1], VIOLET2);
      tri(s0.dessous[1], s1.dessous[1], s1.dessus[3], OR2);
      tri(s0.dessous[1], s1.dessus[3], s0.dessus[3], OR2);
      tri(s0.dessous[0], s0.dessus[0], s1.dessus[0], OR2);
      tri(s0.dessous[0], s1.dessus[0], s1.dessous[0], OR2);
    }
    const d = sections[0], f = sections[sections.length - 1];
    tri(d.dessous[0], d.dessus[3], d.dessus[0], OR2);
    tri(d.dessous[0], d.dessous[1], d.dessus[3], OR2);
    tri(f.dessous[0], f.dessus[0], f.dessus[3], OR2);
    tri(f.dessous[0], f.dessus[3], f.dessous[1], OR2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    at.piece(g, VIOLET, { couleurs });
    // (les losanges : 1,5 mm devant le violet, pas dans son plan)
    const l = [];
    sections.forEach(({ p, t, n, b }, i) => {
      if (i % 3 !== 1 || p.y > 0.8) return;
      const c = p.clone().addScaledVector(n, E + 0.0015), h = t.clone().multiplyScalar(0.0075), w = b.clone().multiplyScalar(0.0058);
      const [A, Bv, C, D] = [c.clone().sub(h), c.clone().add(w), c.clone().add(h), c.clone().sub(w)];
      for (const q of [A, Bv, C, A, C, D]) l.push(q.x, q.y, q.z);
    });
    if (l.length) {
      const gl = new THREE.BufferGeometry();
      gl.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
      at.piece(gl, OR3, { trait: false });
    }
  };
  /**
   * Un pompon de coton (梵天) en c, de rayon R hors tout : douze grosses touffes rondes autour d'un cœur, tournées au hasard
   * (graine), le contour festonné comme un petit nuage.
   */
  const pompon = (at, c, R, graine, finesse) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(graine * 1.7, graine * 2.3, graine * 0.9));
    const touffes = [], ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, d = V();
    for (let i = 0; i < ico.count; i++) { d.fromBufferAttribute(ico, i).normalize(); if (!touffes.some((t) => t.distanceTo(d) < 1e-3)) touffes.push(d.clone()); }
    for (const t of touffes) t.applyQuaternion(q);
    // (dans la direction d : la plus loin des touffes, des boules de rayon 0,56 à 0,5 du centre, ou le cœur, 0,82)
    const loin = (dd) => {
      let r = 0.82;
      for (const t of touffes) { const ct = dd.dot(t), h = 0.25 * (1 - ct * ct); if (ct > 0 && h < 0.3136) r = Math.max(r, 0.5 * ct + Math.sqrt(0.3136 - h)); }
      return (r * R) / 1.06;
    };
    const g = new THREE.IcosahedronGeometry(1, finesse), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const r = loin(d); p.setXYZ(i, d.x * r, d.y * r, d.z * r); }
    at.piece(g, COTON, { x: c.x, y: c.y, z: c.z });
  };

  // les deux bandes de devant, du bas de la poitrine jusque sous le menton (un peu plus écartées en haut : elles passent en
  // dedans des bretelles du sac), puis derrière la nuque, sous la grosse tête : on ne le voit pas
  const ys = Array.from({ length: 19 }, (_, k) => 0.645 + k * 0.01);
  const [aDroite, aGauche] = [-1, 1].map((s) => coucher(ys.map((y) => [s * (0.0545 + (0.0135 * (y - 0.6)) / 0.22), y]), devant, 1));
  const epaule = (s, zh) => [
    { p: V(s * 0.071, 0.842, zh * 0.6), n: V(0, 0.6, 0.8) }, { p: V(s * 0.076, 0.868, 0), n: V(s * 0.2, 1, 0) }, { p: V(s * 0.062, 0.874, -0.06), n: V(s * 0.3, 0.8, -0.5) },
  ];
  bande(a, [...aDroite, ...epaule(-1, aDroite.at(-1).p.z), { p: V(0, 0.872, -0.082), n: V(0, 0.6, -0.8) }, ...epaule(1, aGauche.at(-1).p.z).reverse(), ...[...aGauche].reverse()]);
  // les quatre pompons de devant : au bas des bandes (cachant leur bout ; plus bas, ceux de la fille entraient dans le bout
  // des bretelles de son sac, qui avancent) et sur la poitrine ; posés sur la bande à la hauteur y
  const surBande = (cote, y) => {
    const i = Math.min(cote.length - 2, Math.max(0, Math.floor((y - ys[0]) / 0.01))), t = (y - ys[i]) / 0.01;
    return [cote[i].p.clone().lerp(cote[i + 1].p, t), cote[i].n.clone().lerp(cote[i + 1].n, t).normalize()];
  };
  [aDroite, aGauche].forEach((cote, s) => {
    for (const [y, R, graine] of [[0.672, 0.034, 1], [0.765, 0.033, 2]]) {
      const [p, n] = surBande(cote, y);
      pompon(a, p.addScaledVector(n, E + 0.92 * R), R, graine + 3 * s, 6);
    }
  });
  // dans le dos : deux bandes qui descendent de la nuque sur les omoplates, un pompon au bout de chacune
  if (arriere && dos) {
    const yd = Array.from({ length: 13 }, (_, k) => 0.835 - k * 0.01);
    for (const s of [-1, 1]) {
      const ligne = coucher(yd.map((y) => [s * (0.082 + (0.01 * (0.835 - y)) / 0.12), y]), dos, -1);
      bande(arriere, [{ p: V(s * 0.068, 0.874, -0.05), n: V(s * 0.2, 0.8, -0.5) }, ...ligne]);
      const { p, n } = ligne[11];
      pompon(arriere, p.clone().addScaledVector(n, E + 0.92 * 0.032), 0.032, 7 + s, 4);
    }
  }

  // la conque : une trompette des mers (Charonia), sa spire en tours bosselés, crème marquée de brun, son ouverture orangée
  // (un creux) bordée d'une lèvre blanche, l'embouchure laquée au bout de la pointe ; faite le long de +y (la pointe en haut,
  // l'ouverture vers +z : v = 0), longue de L ; 44 × 22 cases (à 36 × 18, les bords des couleurs faisaient des pixels)
  const L = 0.165, RM = 0.042, NU = 44, NV = 22, XC = -0.13, YC = 0.47;
  const lisse = (b0, b1, v) => { const t = Math.min(1, Math.max(0, (v - b0) / (b1 - b0))); return t * t * (3 - 2 * t); };
  const tours = (u) => (u < 0.62 ? 7 * (u / 0.62) ** 0.85 : 7 + 2.2 * (u - 0.62));
  // (u : de la pointe, 0, au bout du canal, 1 ; v : le tour ; → [rayon, couleur])
  const coquille = (u, v) => {
    const phi = tours(u) - v / (2 * PI), s = phi - Math.floor(phi), spire = 1 - lisse(0.5, 0.72, u);
    let r = u < 0.6 ? 0.005 + (RM - 0.005) * (u / 0.6) ** 1.15 : RM * (1 - 0.72 * ((u - 0.6) / 0.4) ** 1.5);
    r *= (1 - spire * 0.17 * (1 - Math.sin(PI * s) ** 0.6)) * (1 + 0.07 * spire * Math.max(0, Math.cos(v * 9)) ** 6 * Math.sin(PI * s) ** 2);
    const dv = Math.atan2(Math.sin(v), Math.cos(v)), e = ((u - 0.79) / 0.17) ** 2 + (dv / 0.95) ** 2;
    if (e < 1) return [r * (0.6 + 0.4 * e), '#e8925a'];
    if (e < 1.5) return [r * (1 + 0.13 * (1 - Math.abs(e - 1.25) / 0.25)), '#f7f0e3'];
    // (des bandes brunes : sur la spire, au bas de chaque tour ; sur le dernier tour, trois bandes ; rompues en croissants)
    const brun = (u < 0.62 ? s > 0.55 && s < 0.85 : (u * 9) % 1 > 0.5 && (u * 9) % 1 < 0.78) && Math.sin(v * 3 + u * 20) > -0.4;
    return [r, brun ? (Math.sin(v * 5 - u * 9) > 0.5 ? '#7a4426' : '#a8673e') : '#eee0c5'];
  };
  const rmax = (u) => { let m = 0; for (let j = 0; j < 36; j++) m = Math.max(m, coquille(u, (j / 36) * 2 * PI)[0]); return m; };
  const grille = Array.from({ length: NU + 1 }, (_, i) => Array.from({ length: NV }, (_, j) => {
    const u = i / NU, v = (j / NV) * 2 * PI, [r] = coquille(u, v);
    return [r * Math.sin(v), L * (0.5 - u), r * Math.cos(v)];
  }));
  const pts = [], couleurs = [], tri = (A, Bv, C, c) => { pts.push(...A, ...Bv, ...C); couleurs.push(c); };
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const j1 = (j + 1) % NV, c = coquille((i + 0.5) / NU, ((j + 0.5) / NV) * 2 * PI)[1];
      tri(grille[i][j], grille[i + 1][j], grille[i + 1][j1], c);
      tri(grille[i][j], grille[i + 1][j1], grille[i][j1], c);
    }
  }
  for (let j = 0; j < NV; j++) {
    const j1 = (j + 1) % NV;
    tri([0, L / 2 + 0.003, 0], grille[0][j], grille[0][j1], '#d9c8a8');
    tri([0, -L / 2 - 0.004, 0], grille[NU][j1], grille[NU][j], '#e8d8bc');
  }
  // penchée comme le tissu derrière elle (la jupe qui s'évase : sa pente, du haut au bas de la conque), la pointe un peu
  // vers le milieu, l'ouverture devant et un peu en dehors ; assez en avant pour ne rien toucher, le long de son axe
  const zh = devant(XC, YC + 0.07), zb = devant(XC, YC - 0.07), k = zh !== null && zb !== null ? (zh - zb) / 0.14 : -0.2;
  const Y = V(0.2, 1, k).normalize(), Z = V(-0.4, 0, 1), X = V();
  Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  let zc = 0.15;
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, r = rmax(u) + 0.005, q = Y.clone().multiplyScalar(L * (0.5 - u));
    for (const dx of [-r, 0, r]) { const zt = devant(XC + q.x + dx, YC + q.y); if (zt !== null) zc = Math.max(zc, zt + r - q.z); }
  }
  const repere = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(XC, YC, zc);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  a.piece(g.applyMatrix4(repere), '#eee0c5', { couleurs })
    // l'embouchure (吹口) laquée de noir, sa bague de laiton
    .piece(new THREE.CylinderGeometry(0.0072, 0.0082, 0.024, 10).translate(0, L / 2 + 0.012, 0).applyMatrix4(repere), '#2b2522')
    .piece(new THREE.CylinderGeometry(0.0095, 0.0095, 0.006, 10).translate(0, L / 2 + 0.004, 0).applyMatrix4(repere), '#c99c48');
  // le cordon tressé, violet et blanc : deux tours autour de la coquille, noué de côté, puis jusqu'au bas de la bande de
  // droite (il en sort sous son pompon)
  const tresse = (x, y, z) => (Math.floor((x + y * 1.3 + z) * 150 + 1000) % 2 ? VIOLET : BLANC);
  for (const u of [0.28, 0.5]) a.piece(new THREE.TorusGeometry(rmax(u) + 0.0035, 0.0035, 5, 22).rotateX(PI / 2).translate(0, L * (0.5 - u), 0).applyMatrix4(repere), VIOLET, { teinte: tresse });
  const S = aDroite[0].p.clone().addScaledVector(aDroite[0].n, E / 2), c28 = V(0, L * 0.22, 0).applyMatrix4(repere), vers = S.clone().sub(c28);
  const vK = Math.atan2(vers.dot(X), vers.dot(Z)), K = c28.clone().addScaledVector(X, Math.sin(vK) * (rmax(0.28) + 0.006)).addScaledVector(Z, Math.cos(vK) * (rmax(0.28) + 0.006));
  // (le cordon pend un peu entre les deux, et passe devant ce qu'il croise : la ceinture d'une robe, le bas du haut)
  const cordon = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
    const q = S.clone().lerp(K, t);
    q.y -= 0.012 * Math.sin(PI * t);
    const zt = t > 0 && t < 1 ? devant(q.x, q.y) : null;
    if (zt !== null) q.z = Math.max(q.z, zt + 0.009);
    return q.toArray();
  });
  a.tube(cordon, 0.0042, VIOLET, { cotes: 5, pas: 18, teinte: tresse })
    .boule(0.0085, VIOLET, { x: K.x, y: K.y, z: K.z }, 1);
  return a;
}

/**
 * Le masque du grand tengu (2026-11-20, Iiyama), posé sur le visage d'une tête de rayon 0,3 (son centre 0,25 au-dessus du cou) : celui du grand
 * danseur de Narazawa (k = 1) et la récompense du voyageur. Rouge, les pommettes, les gros sourcils blancs en bataille, les yeux d'or, le long nez
 * qui pointe un peu vers le haut, la bouche serrée sous la moustache blanche, la barbe blanche qui descend sous le menton.
 */
function masqueTengu(THREE, a, k = 1) {
  const PI = Math.PI, CY = 0.25, RG = '#c8372d', RGF = '#b02e25', BL = '#f4f0e6', N = '#2a2420';
  const q = (x, y, z, o = {}) => ({ ...o, x: x * k, y: CY + (y - CY) * k, z: z * k });
  a.ovale(0.22 * k, RG, q(0, 0.19, 0.13, { sx: 1.08, sy: 1.18, sz: 0.95 }), 16);
  for (const s of [-1, 1]) {
    a.ovale(0.062 * k, RG, q(s * 0.125, 0.15, 0.29, { sy: 0.8, sz: 0.62 }), 8)
      .ovale(0.072 * k, BL, q(s * 0.1, 0.335, 0.282, { sx: 1.5, sy: 0.55, sz: 0.55, rz: s * 0.5 }), 8)
      .ovale(0.04 * k, '#f2c443', q(s * 0.082, 0.255, 0.318, { sx: 1.25, sy: 0.85, sz: 0.4, trait: false }), 8)
      .ovale(0.018 * k, N, q(s * 0.082, 0.255, 0.335, { sz: 0.4, trait: false }), 6)
      .ovale(0.05 * k, BL, q(s * 0.062, 0.1, 0.318, { sx: 1.45, sy: 0.5, sz: 0.5, rz: -s * 0.32 }), 8);
  }
  a.piece(new THREE.CylinderGeometry(0.032 * k, 0.058 * k, 0.42 * k, 9), RGF, q(0, 0.21, 0.5, { rx: PI / 2 - 0.12 }))
    .boule(0.034 * k, RGF, q(0, 0.235, 0.71), 1)
    .boite(0.15 * k, 0.022 * k, 0.016 * k, '#3a1414', q(0, 0.072, 0.318, { trait: false }))
    .ovale(0.09 * k, BL, q(0, -0.03, 0.25, { sx: 1.25, sy: 1.6, sz: 0.55 }), 10);
  return a;
}

export function creerHeros(ctx, sorte = 'garcon') {
  const { THREE, atelier, P, maillage } = ctx;
  const PI = Math.PI, fille = sorte === 'fille', PEAU = P.peau, H = fille ? P.cheveuxFille : P.cheveux;
  // (danseur : tout le corps, jambes comprises, pour danser : il tourne sur lui-même, il saute)
  const racine = new THREE.Group(), danseur = new THREE.Group(), corps = new THREE.Group();
  racine.add(danseur);
  danseur.add(corps);
  // (le style doux, la refonte graphique du 2026-12-22 : D, ses formes (formes.js) ; des membres qui plient (allures.js, creerMembre) ;
  // surMembre : le maillage d'un morceau de bras ou de jambe, sur son pivot ; prise(i) : où s'accroche ce que tient la main i)
  const D = ctx.doux ? FD.formesVoyageur(ctx, fille) : null, membres = { jambes: [], bras: [] };
  const surMembre = (haut, fin) => { const mb = haut.userData.membre, m = mb ? ctx.maillagePliant(fin, mb) : maillage(fin); haut.add(m); return m; };
  const atelierMembre = D ? () => plusDeRangs(THREE, atelier()) : atelier;
  const prise = (i) => bras[i].userData.membre?.prise ?? bras[i];

  // les jambes (pivot à la hanche)
  const jambesBase = [];
  const jambes = [-1, 1].map((s) => {
    if (D) {
      const j = pivot(ctx, s * 0.085, JAMBE.hanche, 0), mb = creerMembre(THREE, j, JAMBE.cuisse, JAMBE.tibia, { seuilBout: 0.03 });
      j.userData.membre = mb;
      membres.jambes.push(mb);
      jambesBase.push(surMembre(j, D.jambe(s).fin(0, false)));
      danseur.add(j);
      return j;
    }
    const a = atelier();
    if (fille) {
      a.cylindre(0.05, 0.045, 0.22, 10, PEAU, { y: -0.13 })
        .cylindre(0.049, 0.046, 0.15, 10, P.chaussette, { y: -0.295 })
        .cylindre(0.051, 0.051, 0.022, 10, P.chaussetteBord, { y: -0.225 })
        .ovale(0.068, P.chaussuresFille, { y: -0.368, z: 0.03, sx: 0.92, sy: 0.56, sz: 1.42 }, 12)
        .boite(0.104, 0.016, 0.026, P.chaussuresFille, { y: -0.338, z: 0.0 })
        .ovale(0.072, P.semelleFille, { y: -0.396, z: 0.03, sx: 0.95, sy: 0.2, sz: 1.45 }, 12);
    } else {
      a.cylindre(0.08, 0.074, 0.15, 12, P.short, { y: -0.06 })
        .cylindre(0.083, 0.083, 0.03, 12, P.shortFonce, { y: -0.13 })
        .cylindre(0.05, 0.044, 0.19, 10, PEAU, { y: -0.22 })
        .cylindre(0.047, 0.047, 0.06, 10, P.chaussette, { y: -0.32 })
        .ovale(0.072, P.chaussures, { y: -0.364, z: 0.035, sx: 0.95, sy: 0.6, sz: 1.45 }, 12)
        .ovale(0.06, P.basket, { y: -0.372, z: 0.09, sx: 0.98, sy: 0.52, sz: 0.85 }, 10)
        .ovale(0.077, P.semelle, { y: -0.397, z: 0.035, sx: 0.98, sy: 0.22, sz: 1.45 }, 12);
    }
    const m = maillage(a.fin(0, false));
    jambesBase.push(m);
    const j = pivot(ctx, s * 0.085, 0.42, 0, m);
    danseur.add(j);
    return j;
  });

  // le buste : le bas (jupe, short), le haut (chemisier, tee-shirt et veste), le cou, le sac (chacun à part : une
  // tenue en cache certains)
  const bas = D ? D.bas() : atelier(), haut = D ? D.haut() : atelier(), cou = D ? D.cou() : atelier(), b = D ? D.sac() : atelier(), foulard = D && fille ? D.foulard() : atelier();
  if (D) {
    // (déjà faits)
  } else if (fille) {
    // la jupe plissée (des plis qui s'ouvrent vers le bas, d'un bleu et d'un bleu plus sombre), sa ceinture
    const plis = (x, y, z) => { const t = Math.atan2(x, z), f = (0.11 - y) / 0.22, k = 1 + 0.06 * f * (0.5 + 0.5 * Math.cos(12 * t)); return [x * k, y, z * k]; };
    bas.piece(new THREE.CylinderGeometry(0.168, 0.285, 0.22, 48, 2), P.jupe, { y: 0.445, deformer: plis, teinte: (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) * 24) / (2 * PI)) % 2 ? P.jupe : P.jupeFonce) })
      .cylindre(0.171, 0.171, 0.032, 18, P.jupeFonce, { y: 0.556 });
    haut.cylindre(0.145, 0.166, 0.25, 16, P.chemisier, { y: 0.68, sz: 0.9 })
      .ovale(0.155, P.chemisier, { y: 0.795, sy: 0.42, sz: 0.9 }, 16)
      // le col marin : le rabat carré dans le dos, sa rayure ; devant, en V
      .boite(0.27, 0.16, 0.018, P.col, { y: 0.755, z: -0.142, rx: 0.18 })
      .boite(0.25, 0.02, 0.022, P.colRayure, { y: 0.692, z: -0.131, rx: 0.18 });
    cou.cylindre(0.05, 0.056, 0.08, 10, PEAU, { y: 0.815 });
    // le « foulard » : le devant du col marin et le nœud rouge, ses deux boucles, ses deux pans (à part : le collier de
    // magatama le remplace)
    for (const s of [-1, 1]) {
      foulard.boite(0.046, 0.17, 0.016, P.col, { x: s * 0.058, y: 0.748, z: 0.137 + s * 0.002, rz: s * 0.5, rx: -0.22 })
        .ovale(0.034, P.noeud, { x: s * 0.036, y: 0.688, z: 0.158, sx: 1.3, sy: 0.78, sz: 0.45, rz: -s * 0.25 }, 10)
        .boite(0.026, 0.07, 0.01, P.noeud, { x: s * 0.018, y: 0.645, z: 0.156 + s * 0.0015, rz: s * 0.25, rx: -0.15 });
    }
    foulard.ovale(0.017, P.noeud, { y: 0.688, z: 0.168, sz: 0.6 }, 8);
  } else {
    // le short et sa ceinture, le tee-shirt ; la veste ouverte devant (un cylindre ouvert : le tee-shirt se voit
    // entre ses revers), ses épaules, son col relevé derrière la nuque
    bas.cylindre(0.178, 0.19, 0.13, 16, P.short, { y: 0.475 })
      .cylindre(0.181, 0.181, 0.035, 16, P.ceinture, { y: 0.54 })
      .boite(0.05, 0.034, 0.012, P.boucle, { y: 0.54, z: 0.183, trait: false });
    haut.cylindre(0.15, 0.172, 0.25, 16, P.tshirt, { y: 0.675, sz: 0.9 })
      .piece(new THREE.CylinderGeometry(0.163, 0.185, 0.27, 20, 1, true, 0.6, 2 * PI - 1.2), P.veste, { y: 0.66, sz: 0.9 })
      .ovale(0.162, P.veste, { y: 0.795, sy: 0.42, sz: 0.9 }, 16)
      .piece(new THREE.TorusGeometry(0.06, 0.013, 4, 12, PI), P.tshirt, { y: 0.83, z: 0.03, rx: -1.25, rz: PI })
      .boite(0.22, 0.07, 0.035, P.vesteFonce, { y: 0.845, z: -0.072, rx: -0.35 });
    cou.cylindre(0.052, 0.058, 0.08, 10, PEAU, { y: 0.815 });
    for (const s of [-1, 1]) haut.boite(0.044, 0.23, 0.016, P.vesteFonce, { x: s * 0.088, y: 0.672, z: 0.13, ry: s * 0.62, rz: -s * 0.06 });
  }
  // le sac à dos : le corps arrondi en haut, le rabat, la poche de devant et ses boucles, les bretelles
  const SAC = fille ? P.sacFille : P.sac, SACF = fille ? P.sacFilleFonce : P.sacFonce;
  if (!D) {
  b.boite(0.27, 0.27, 0.12, SAC, { y: 0.655, z: -0.225 })
    .ovale(0.135, SAC, { y: 0.79, z: -0.225, sy: 0.42, sz: 0.46 }, 12)
    .boite(0.278, 0.14, 0.128, SACF, { y: 0.755, z: -0.226 })
    .boite(0.2, 0.12, 0.05, SAC, { y: 0.6, z: -0.305 })
    .boite(0.206, 0.04, 0.056, SACF, { y: 0.655, z: -0.305 });
  for (const s of [-1, 1]) {
    b.boite(0.032, 0.05, 0.012, P.boucle, { x: s * 0.07, y: 0.716, z: -0.292, trait: false })
      .baton([s * 0.1, 0.8, -0.17], [s * 0.105, 0.868, 0.0], 0.022, P.sangle, 5)
      .baton([s * 0.105, 0.866, -0.005], [s * 0.098, 0.62, 0.155], 0.022, P.sangle, 5);
  }
  if (fille) {
    // un porte-bonheur (omamori) rouge qui pend sur le côté du sac
    b.baton([0.13, 0.72, -0.2], [0.15, 0.62, -0.21], 0.004, P.boucle, 3, { trait: false })
      .boite(0.035, 0.05, 0.012, P.noeud, { x: 0.152, y: 0.6, z: -0.21 });
  } else {
    // le tapis de sol roulé, sanglé sur le sac
    b.cylindre(0.05, 0.05, 0.33, 12, P.tapis, { y: 0.865, z: -0.235, rz: PI / 2 });
    for (const s of [-1, 1]) b.cylindre(0.053, 0.053, 0.02, 12, P.sangle, { x: s * 0.09, y: 0.865, z: -0.235, rz: PI / 2 });
  }
  }
  // (le style doux : la jupe a ses quatre pans, que les genoux poussent ; faite autour de la taille, à 0,55 m)
  const jupe = D && fille ? { avant: creerRessort(60, 8), cote: creerRessort(60, 8), pans: creerJupe(THREE, pivot(ctx, 0, 0.55, 0)) } : null;
  if (jupe) jupe.pans.haut.add(ctx.maillagePliant(bas.fin(0, false), jupe.pans).children[0]);
  jupe?.pans.haut.children.unshift(jupe.pans.haut.children.pop());
  const mBas = jupe ? jupe.pans.haut : maillage(bas.fin(0, false)), mHaut = maillage(haut.fin(0, false)), mSac = maillage(b.fin(0, false));
  corps.add(mBas, mHaut, maillage(cou.fin(0, false)), mSac);
  // (le style doux : le sac balance un peu après les épaules, et rebondit à peine)
  const rSac = D ? [creerRessort(85, 6.5), creerRessort(150, 9)] : null;
  // (le foulard de la fille : on ne le voit qu'avec son chemisier, et sans rien au cou : le collier le remplace, sinon
  // il se perdait entre le nœud rouge et le col blanc, 2026-10-25)
  const mFoulard = fille ? maillage(foulard.fin(0, false)) : null;
  if (mFoulard) corps.add(mFoulard);
  let auCou = false;
  const majFoulard = () => { if (mFoulard) mFoulard.visible = mHaut.visible && !auCou; };

  // les bras (pivot à l'épaule) : la manche, l'avant-bras, la main et son pouce
  const main = (a, s, c = PEAU) => (D ? a.ovale(0.053, c, { y: -0.306, sx: 0.95, sy: 1.08 }, 12).ovale(0.022, c, { x: -s * 0.03, y: -0.292, z: 0.034, sy: 1.45, rx: 0.35 }, 8)
    : a.ovale(0.048, c, { y: -0.31, sx: 0.78, sy: 1.08 }, 10).ovale(0.02, c, { x: -s * 0.022, y: -0.288, z: 0.03, sy: 1.4, rx: 0.3 }, 6));
  const brasBase = [];
  const bras = [-1, 1].map((s) => {
    if (D) {
      const br = pivot(ctx, s * 0.205, 0.75, 0), mb = creerMembre(THREE, br, BRAS.haut, BRAS.bas);
      br.userData.membre = mb;
      membres.bras.push(mb);
      br.rotation.z = s * 0.12;
      brasBase.push(surMembre(br, D.bras(s).fin(0, false)));
      corps.add(br);
      return br;
    }
    const a = atelier();
    if (fille) {
      a.ovale(0.072, P.chemisier, { y: -0.045, sy: 0.95 }, 12)
        .cylindre(0.06, 0.06, 0.025, 12, P.col, { y: -0.1 })
        .cylindre(0.043, 0.039, 0.17, 8, PEAU, { y: -0.19 });
      if (s === 1) a.piece(new THREE.TorusGeometry(0.041, 0.009, 4, 12), P.noeud, { y: -0.255, rx: PI / 2, trait: false });
    } else {
      a.cylindre(0.065, 0.061, 0.15, 12, P.veste, { y: -0.06 })
        .cylindre(0.068, 0.068, 0.032, 12, P.vesteFonce, { y: -0.13 })
        .cylindre(0.043, 0.039, 0.15, 8, PEAU, { y: -0.215 });
    }
    main(a, s);
    const m = maillage(a.fin(0, false));
    brasBase.push(m);
    const br = pivot(ctx, s * 0.205, 0.75, 0, m);
    br.rotation.z = s * 0.12;
    corps.add(br);
    return br;
  });

  // la tête (pivot au cou) : le visage est une boule de rayon R, centrée CY au-dessus du cou ; ce qu'on y pose
  // (yeux, sourcils, bouche…) est tourné vers le dehors de la boule (surVisage)
  const R = 0.3, CY = 0.25;
  const surVisage = (lx, ly, ecart = 0) => {
    const ry = Math.asin(lx / R), rx = -Math.asin(ly / (R * Math.cos(ry))), z = Math.sqrt(R * R - lx * lx - ly * ly) + ecart;
    return { x: lx, y: CY + ly, z, rx, ry };
  };
  const t = D ? D.tete() : atelier()
    .ovale(R, PEAU, { y: CY, sx: 1.04, deformer: (x, y, z) => (y < 0 ? [x * (1 + 0.16 * (y / R)), y * 1.04, z * (1 + 0.05 * (y / R))] : [x, y, z]) }, 22);
  if (!D) {
  for (const s of [-1, 1]) {
    t.ovale(0.052, PEAU, { x: s * 0.302, y: CY - 0.03, sx: 0.5, sz: 0.8 }, 8)
      // les sourcils, les joues
      .piece(new THREE.TorusGeometry(0.043, fille ? 0.0058 : 0.0072, 3, 9, PI * 0.62), P.sourcils, { ...surVisage(s * 0.108, 0.072, 0.002), rz: PI * 0.19 - s * 0.08, trait: false })
      .ovale(0.036, P.joue, { ...surVisage(s * 0.168, -0.088, -0.004), sx: 1.3, sy: 0.62, sz: 0.25, trait: false }, 8);
  }
  t.ovale(0.012, P.nez, { ...surVisage(0, -0.07, -0.002), sz: 0.6, trait: false }, 6)
    .piece(new THREE.TorusGeometry(0.022, 0.0055, 4, 9, PI * 0.72), P.bouche, { ...surVisage(0, -0.112, 0.001), rz: PI * 1.14, trait: false });
  if (fille) {
    // la calotte de cheveux ; la frange en mèches ; deux longues mèches devant les oreilles
    t.piece(new THREE.SphereGeometry(0.318, 22, 12, 0, 2 * PI, 0, PI * 0.62), H, { y: CY, rx: -0.4 });
    for (const [x, rz, l] of [[-0.2, 0.55, 0.15], [-0.132, 0.32, 0.18], [-0.066, 0.12, 0.19], [0.0, -0.03, 0.17], [0.066, -0.14, 0.19], [0.132, -0.32, 0.18], [0.2, -0.55, 0.15]]) {
      t.cone(0.056, l, 4, H, { x, y: CY + 0.16, z: 0.262 - Math.abs(x) * 0.4, rx: PI - 0.34, rz, sz: 0.42 });
    }
    for (const s of [-1, 1]) t.cone(0.05, 0.27, 5, H, { x: s * 0.258, y: CY - 0.03, z: 0.1, rx: PI - 0.06, rz: s * 0.07, sz: 0.55 });
  } else {
    // la calotte, des pointes sous la casquette sur le front, devant les oreilles et sur la nuque
    t.piece(new THREE.SphereGeometry(0.318, 22, 12, 0, 2 * PI, 0, PI * 0.6), H, { y: CY, rx: -0.48 });
    for (const [x, rz, l] of [[-0.18, 0.55, 0.13], [-0.09, 0.24, 0.16], [0.0, -0.04, 0.15], [0.09, -0.3, 0.16], [0.18, -0.6, 0.12]]) {
      t.cone(0.062, l, 4, H, { x, y: CY + 0.15, z: 0.262 - Math.abs(x) * 0.35, rx: PI - 0.6, rz, sz: 0.5 });
    }
    for (const s of [-1, 1]) t.cone(0.05, 0.13, 4, H, { x: s * 0.27, y: CY + 0.04, z: 0.07, rx: PI - 0.15, rz: s * 0.22, sz: 0.5 });
    for (const x of [-0.11, 0, 0.11]) t.cone(0.06, 0.13, 4, H, { x, y: CY - 0.09, z: -0.255, rx: PI + 0.55, sz: 0.6 });
  }
  }
  const mTete = maillage(t.fin(0, false)), tete = pivot(ctx, 0, 0.82, 0, mTete);
  corps.add(tete);

  // la fille : les cheveux qui tombent dans le dos, les couettes nouées de rubans rouges, qui frisent au bout (à part : la capuche du loup les rentre, majCapuche)
  let couettes = null, brins = null;
  if (D && fille) {
    // (le style doux : chaque couette sur son attache, un ressort la balance)
    couettes = new THREE.Group();
    brins = [-1, 1].map((s) => {
      const g = pivot(ctx, s * 0.292, CY - 0.165, -0.055, maillage(D.couette(s).fin(0, false)));
      couettes.add(g);
      return { g, s, avant: creerRessort(75, 7.5), cote: creerRessort(75, 7.5) };
    });
    tete.add(couettes);
  } else if (fille) {
    const a = atelier().ovale(0.27, H, { y: CY - 0.11, z: -0.1, sx: 1.08, sy: 1.12, sz: 0.62 }, 16);
    for (const s of [-1, 1]) {
      a.ovale(0.064, H, { x: s * 0.31, y: CY - 0.25, z: -0.1, sx: 0.85, sy: 2.0, rz: s * 0.18 }, 10)
        .ovale(0.046, H, { x: s * 0.355, y: CY - 0.39, z: -0.09, sy: 1.35, rz: s * 0.55 }, 8)
        .ovale(0.042, P.ruban, { x: s * 0.305, y: CY - 0.06, z: -0.14, sx: 0.45, sy: 0.75, sz: 1.2, rx: -0.6 }, 8)
        .ovale(0.042, P.ruban, { x: s * 0.305, y: CY - 0.13, z: -0.05, sx: 0.45, sy: 0.75, sz: 1.2, rx: 0.6 }, 8)
        .boule(0.024, P.ruban, { x: s * 0.31, y: CY - 0.1, z: -0.09 }, 1);
    }
    couettes = maillage(a.fin(0, false));
    tete.add(couettes);
  }

  // les yeux (à part : ils clignent) : des disques plats posés sur le visage
  // (le style doux : un visage vivant, expressions.js : les yeux, les sourcils, la bouche et les joues d'un seul tenant)
  const figure = D ? creerVisage(THREE, { fille, peau: PEAU, sourcils: fille ? '#5e3521' : P.sourcils, materiel: mTete.children[0].material }) : null;
  if (figure) tete.add(figure.objet);
  const yeux = D ? [] : [-1, 1].map((s) => {
    const a = atelier(), q = surVisage(s * 0.104, -0.022, 0.001), cercle = (r, c, o) => a.piece(new THREE.CircleGeometry(r, 18), c, { trait: false, ...o });
    cercle(0.05, fille ? P.irisFille : P.iris, { sx: 0.84, sy: 1.22 });
    cercle(0.034, fille ? P.irisFilleClair : P.irisClair, { y: -0.03, z: 0.001, sx: 0.95, sy: 0.5 });
    cercle(0.027, P.pupille, { y: 0.006, z: 0.002, sx: 0.8, sy: 1.12 });
    cercle(0.015, P.reflet, { x: s * 0.014, y: 0.026, z: 0.003 });
    cercle(0.0075, P.reflet, { x: -s * 0.012, y: -0.024, z: 0.003 });
    a.piece(new THREE.TorusGeometry(0.047, fille ? 0.0095 : 0.0078, 4, 14, PI), P.cils, { y: 0.004, z: 0.003, sx: 0.9, sy: 1.24, sz: 0.5, trait: false });
    if (fille) a.cone(0.011, 0.036, 4, P.cils, { x: s * 0.046, y: 0.05, z: 0.003, rz: -s * 0.95, sz: 0.5, trait: false });
    const g = pivot(ctx, q.x, q.y, q.z, maillage(a.fin(0, false), false));
    g.rotation.set(q.rx, q.ry, 0);
    tete.add(g);
    return g;
  });
  const cligner = cligneur(yeux);
  /** Le visage de son geste (expressions.js : 'normal', 'content', 'paisible'…), redit à chaque image ; et sa mâchoire, quand il mange : la bouche de repos, de côté et en hauteur. */
  const visage = (nom) => figure?.geste(nom), machoire = (l, h) => figure?.machoire(l, h);

  // le couvre-chef, à part (incliné d'un bloc, en arrière) : la casquette (son devant blanc, le Fuji rouge, la
  // visière qui s'arrondit, le bouton) ; le chapeau de paille (bord et calotte tournés, en rangs de paille ; le
  // ruban, son nœud et ses pans, une fleur)
  const c = D ? D.coiffe() : atelier();
  if (D) {
    // (déjà faite)
  } else if (fille) {
    const profil = [[0.001, 0.182], [0.15, 0.178], [0.205, 0.162], [0.232, 0.125], [0.243, 0.07], [0.25, 0.015], [0.3, 0.008], [0.35, -0.004], [0.4, -0.02], [0.44, -0.038], [0.468, -0.052], [0.47, -0.064], [0.44, -0.052], [0.4, -0.034], [0.35, -0.018], [0.3, -0.006], [0.25, 0.0], [0.24, -0.02]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(); // (de bas en haut : les faces vers le dehors)
    c.piece(new THREE.LatheGeometry(profil, 36), P.chapeau, { teinte: (x, y, z) => (Math.floor(Math.hypot(x, z) / 0.05 + (y > 0.02 ? y / 0.04 : 0)) % 2 ? P.chapeau : P.chapeauFonce) })
      .cylindre(0.253, 0.257, 0.05, 28, P.ruban, { y: 0.04 });
    // le nœud derrière, ses pans ; la fleur sur le côté
    c.ovale(0.05, P.ruban, { x: -0.06, y: 0.045, z: -0.25, sx: 1.2, sy: 0.6, sz: 0.4 }, 8)
      .ovale(0.05, P.ruban, { x: 0.06, y: 0.045, z: -0.25, sx: 1.2, sy: 0.6, sz: 0.4 }, 8)
      .boite(0.03, 0.12, 0.01, P.ruban, { x: -0.03, y: -0.02, z: -0.262, rz: 0.2 })
      .boite(0.03, 0.12, 0.01, P.ruban, { x: 0.03, y: -0.02, z: -0.262, rz: -0.2 });
    const fa = 0.75, fx = Math.sin(fa) * 0.262, fz = Math.cos(fa) * 0.262;
    for (let k = 0; k < 5; k++) {
      const ak = (k / 5) * 2 * PI;
      c.ovale(0.026, P.fleur, { x: fx + Math.sin(fa) * 0.004 + Math.cos(fa) * Math.cos(ak) * 0.028, y: 0.045 + Math.sin(ak) * 0.028, z: fz + Math.cos(fa) * 0.004 - Math.sin(fa) * Math.cos(ak) * 0.028, sz: 0.35, ry: fa, trait: false }, 8);
    }
    c.ovale(0.016, P.fleurCoeur, { x: fx + Math.sin(fa) * 0.012, y: 0.045, z: fz + Math.cos(fa) * 0.012, sz: 0.6, ry: fa, trait: false }, 6);
  } else {
    c.piece(new THREE.SphereGeometry(0.333, 24, 9, 0, 2 * PI, 0, PI / 2), P.casquette, { sy: 0.86 })
      .piece(new THREE.CylinderGeometry(0.235, 0.235, 0.024, 22, 1, false, -PI / 2, PI), P.visiere, { y: 0.018, z: 0.2, rx: 0.06, deformer: (x, y, z) => [x, y - 0.045 * (x / 0.235) ** 2, z] })
      .boule(0.03, P.casquette, { y: 0.288 }, 1)
      .piece(new THREE.CircleGeometry(0.056, 20), P.casquetteFace, { y: 0.166, z: 0.276, rx: -0.68, trait: false })
      .piece(new THREE.CircleGeometry(0.034, 3), P.basket, { y: 0.1642, z: 0.2801, rz: PI / 2, rx: -0.68, sy: 0.8, trait: false })
      .boite(0.09, 0.03, 0.02, P.visiere, { y: 0.06, z: -0.33, rx: 0.15 });
  }
  const coiffe = pivot(ctx, 0, fille ? CY + 0.215 : CY + 0.075, fille ? -0.01 : -0.004, maillage(c.fin(0, false)));
  coiffe.rotation.x = fille ? -0.14 : -0.16;
  tete.add(coiffe);

  // Les pièces de tenue (tenues.js), faites la première fois qu'on les porte, dans le repère de la tête.
  // vers(dx, dy, dz) : la rotation qui couche l'axe d'un cône (y) dans cette direction
  const vers = (dx, dy, dz) => { const l = Math.hypot(dx, dy, dz); return { rx: Math.atan2(dz / l, dy / l), rz: -Math.asin(dx / l) }; };
  // tête nue : le garçon a des épis sur le dessus (la casquette les cachait)
  let dessus = null;
  if (!fille) {
    const a = atelier();
    for (const [x, y, z, d, l] of [[0, 0.3, 0.07, [0, 0.8, -0.6], 0.15], [0.12, 0.27, 0.05, [0.5, 0.75, -0.45], 0.13], [-0.12, 0.27, 0.05, [-0.5, 0.75, -0.45], 0.13],
      [0, 0.25, -0.13, [0, 0.55, -0.85], 0.14], [0.13, 0.2, -0.16, [0.45, 0.35, -0.85], 0.12], [-0.13, 0.2, -0.16, [-0.45, 0.35, -0.85], 0.12]]) {
      const n = Math.hypot(...d);
      a.cone(0.06, l, 4, H, { x: x + (d[0] / n) * l * 0.4, y: CY + y + (d[1] / n) * l * 0.4, z: z + (d[2] / n) * l * 0.4, ...vers(...d), sz: 0.55 });
    }
    dessus = maillage(a.fin(0, false));
    dessus.visible = false;
    tete.add(dessus);
  }
  const FORMES = {
    // les bois de daim : un serre-tête brun, deux oreilles de daim, deux bois à trois andouillers (comme les daims de Miyajima)
    bois() {
      const a = atelier(), r = 0.335, inc = -0.3, o = [0, CY - 0.02, -0.03];
      // un point du serre-tête (angle th depuis le côté droit, dans son plan incliné vers l'arrière), un peu au-dessus (ecart)
      const sur = (th, ecart = 0) => {
        const x = Math.cos(th) * (r + ecart), y = Math.sin(th) * (r + ecart);
        return [o[0] + x, o[1] + y * Math.cos(inc), o[2] + y * Math.sin(inc)];
      };
      a.piece(new THREE.TorusGeometry(r, 0.018, 6, 26, PI), '#8a5a3a', { x: o[0], y: o[1], z: o[2], rx: inc });
      for (const s of [-1, 1]) {
        // l'oreille : une feuille couchée vers le dehors, rose dedans
        const [ox, oy, oz] = sur(s > 0 ? 0.62 : PI - 0.62, 0.03);
        a.ovale(0.065, '#b98250', { x: ox, y: oy, z: oz, sx: 0.5, sy: 1.25, sz: 0.28, ...vers(s * 0.85, 0.5, 0.05) }, 10)
          .ovale(0.045, '#f2b3a3', { x: ox + s * 0.004, y: oy + 0.004, z: oz + 0.016, sx: 0.4, sy: 1.15, sz: 0.2, ...vers(s * 0.85, 0.5, 0.05), trait: false }, 8);
        // le bois : la perche qui monte en s'écartant, un andouiller vers l'avant, une fourche au bout
        const [bx, by, bz] = sur(s > 0 ? 1.18 : PI - 1.18, 0.005);
        const B = [bx, by, bz], M1 = [bx + s * 0.06, by + 0.13, bz - 0.03], T = [bx + s * 0.125, by + 0.26, bz - 0.06];
        const BOIS = '#e2c596';
        a.boule(0.03, '#c7a06a', { x: bx, y: by, z: bz }, 1)
          .baton(B, M1, 0.024, BOIS, 6).baton(M1, T, 0.02, BOIS, 6)
          .baton(M1, [M1[0] + s * 0.005, M1[1] + 0.09, M1[2] + 0.075], 0.016, BOIS, 6)
          .baton(T, [T[0] + s * 0.06, T[1] + 0.075, T[2] + 0.025], 0.015, BOIS, 6)
          .baton(T, [T[0] - s * 0.025, T[1] + 0.085, T[2] - 0.045], 0.015, BOIS, 6);
        for (const p of [M1, T]) a.boule(0.022, BOIS, { x: p[0], y: p[1], z: p[2] }, 1);
        for (const p of [[M1[0] + s * 0.005, M1[1] + 0.09, M1[2] + 0.075], [T[0] + s * 0.06, T[1] + 0.075, T[2] + 0.025], [T[0] - s * 0.025, T[1] + 0.085, T[2] - 0.045]]) {
          a.boule(0.016, BOIS, { x: p[0], y: p[1], z: p[2] }, 1);
        }
      }
      return a;
    },
    // la coiffe du héron blanc (Himeji, le « Héron blanc ») : un héron perché sur la tête comme un chapeau, le corps blanc
    // et ses ailes repliées, le cou en S qui se dresse devant, la tête au bec jaune, l'œil noir, la petite huppe ; derrière,
    // les longues plumes de la parade (les aigrettes) qui retombent
    heron() {
      const a = atelier(), B = '#fbfaf6', AILE = '#ecebe4', J = '#f2c443', N = '#2a2420', y = CY + 0.31;
      a.ovale(0.13, B, { y, z: -0.02, sx: 0.85, sy: 0.62, sz: 1.35 }, 14);
      for (const s of [-1, 1]) a.ovale(0.12, AILE, { x: s * 0.1, y: y + 0.02, z: -0.05, sx: 0.36, sy: 0.55, sz: 1.3, ry: s * 0.12, rz: -s * 0.25 }, 12);
      // le cou, la tête, le bec, les yeux, la huppe
      a.tube([[0, y + 0.02, 0.12], [0, y + 0.1, 0.16], [0, y + 0.19, 0.12], [0, y + 0.27, 0.14], [0, y + 0.31, 0.19]], 0.028, B, { cotes: 8, pas: 18 });
      const T = [0, y + 0.32, 0.22];
      a.ovale(0.046, B, { x: T[0], y: T[1], z: T[2], sx: 0.82, sy: 0.8, sz: 1.25 }, 10)
        .cone(0.015, 0.12, 6, J, { x: 0, y: T[1] - 0.006, z: T[2] + 0.1, rx: PI / 2 + 0.12 });
      for (const s of [-1, 1]) a.ovale(0.009, N, { x: s * 0.034, y: T[1] + 0.01, z: T[2] + 0.022, trait: false }, 6);
      for (const s of [-1, 1]) a.tube([[s * 0.01, T[1] + 0.02, T[2] - 0.03], [s * 0.02, T[1] + 0.05, T[2] - 0.11], [s * 0.03, T[1] + 0.01, T[2] - 0.19]], 0.006, B, { cotes: 4, pas: 8 });
      // les aigrettes : trois longues plumes fines qui montent du dos, puis retombent en arrière
      for (const [dx, k] of [[-0.05, 0.9], [0, 1.05], [0.05, 0.9]]) {
        a.tube([[dx * 0.5, y + 0.03, -0.14], [dx, y + 0.13 * k, -0.27], [dx * 1.6, y + 0.12 * k, -0.4], [dx * 2.2, y + 0.01, -0.47]], 0.009, B, { cotes: 5, pas: 14 });
      }
      return a;
    },
    // la serviette de bain (Dōgo Onsen, 2026-12-07) : la petite serviette blanche des baigneurs, pliée en long et posée sur le haut de la tête ;
    // elle épouse le crâne (ses bouts retombent un peu), un pli par-dessus vers l'avant ; une raie bleue à chaque bout, et sur le pli la goutte
    // en joyau des bains (湯玉). Les cheveux restent visibles dessous.
    serviette() {
      const a = atelier(), B = '#fbfaf6', BLEU = '#3a6ea8', y0 = CY + 0.318, k = 1.5;
      // une couche pliée : une boîte qui suit la rondeur de la tête (cx, cy, cz : son milieu, cy au-dessus du sommet du crâne)
      const plie = (l, h, p, c, cx, cy, cz, o = {}) => {
        const g = new THREE.BoxGeometry(l, h, p, 8, 1, 4);
        g.translate(cx, cy, cz);
        a.piece(g, c, { ...o, deformer: (x, y, z) => [x, y0 + y - k * (x * x + z * z), z] });
      };
      plie(0.33, 0.04, 0.2, B, 0, 0.018, -0.01);
      plie(0.33, 0.024, 0.105, B, 0, 0.048, 0.035, { nuance: 0.02 });
      for (const s of [-1, 1]) {
        plie(0.016, 0.046, 0.206, BLEU, s * 0.125, 0.018, -0.01, { trait: false });
        plie(0.016, 0.03, 0.111, BLEU, s * 0.125, 0.048, 0.035, { trait: false });
      }
      a.ovale(0.022, BLEU, { y: y0 + 0.0595 - k * 0.035 * 0.035, z: 0.035, sy: 0.13, trait: false, deformer: (x, y, z) => (z < 0 ? [x * (1 + (z / 0.022) * 0.9), y, z * 1.6] : [x, y, z]) }, 10);
      return a;
    },
    // les cornes d'oni (Beppu) : un serre-tête en peau de tigre (jaune rayé de noir), et, dessus, deux cornes rouges qui
    // montent en s'écartant et se recourbent un peu vers l'avant, leur pointe ivoire
    cornes() {
      const a = atelier(), r = 0.335, inc = -0.3, o = [0, CY - 0.02, -0.03];
      const sur = (th, ecart = 0) => {
        const x = Math.cos(th) * (r + ecart), y = Math.sin(th) * (r + ecart);
        return [o[0] + x, o[1] + y * Math.cos(inc), o[2] + y * Math.sin(inc)];
      };
      a.piece(new THREE.TorusGeometry(r, 0.024, 6, 26, PI), '#e8a42a', { x: o[0], y: o[1], z: o[2], rx: inc, teinte: (px, py) => (Math.floor(Math.atan2(py - o[1], px) * 7 + 50) % 2 ? '#e8a42a' : '#2a2420') });
      for (const s of [-1, 1]) {
        const B = sur(s > 0 ? 1.12 : PI - 1.12, 0.01);
        // la corne : un tube qui s'affine, de la base (sur le serre-tête) à la pointe
        const pts = [B, [B[0] + s * 0.03, B[1] + 0.07, B[2] + 0.005], [B[0] + s * 0.06, B[1] + 0.14, B[2] + 0.025], [B[0] + s * 0.07, B[1] + 0.2, B[2] + 0.06]];
        a.tronc(pts, [0.05, 0.04, 0.027, 0.012], '#d9482f', 8);
        a.cone(0.014, 0.05, 6, '#f2e6c8', { x: pts[3][0] + s * 0.004, y: pts[3][1] + 0.018, z: pts[3][2] + 0.012, ...vers(s * 0.2, 1, 0.5) });
        a.boule(0.05, '#e8a42a', { x: B[0], y: B[1] - 0.005, z: B[2], sy: 0.6 }, 1);
      }
      return a;
    },
    // les oreilles de renard blanc (Motonosumi : le renard du rêve qui fit naître le sanctuaire) : un serre-tête blanc, deux
    // grandes oreilles pointues qui se dressent en s'écartant, rouges dedans (comme les renards d'Inari) ; la queue, elle, est
    // sur le corps (queueRenard)
    renard() {
      const a = atelier(), r = 0.335, inc = -0.3, o = [0, CY - 0.02, -0.03], B = '#fbf8f0';
      const sur = (th, ecart = 0) => {
        const x = Math.cos(th) * (r + ecart), y = Math.sin(th) * (r + ecart);
        return [o[0] + x, o[1] + y * Math.cos(inc), o[2] + y * Math.sin(inc)];
      };
      a.piece(new THREE.TorusGeometry(r, 0.022, 6, 26, PI), B, { x: o[0], y: o[1], z: o[2], rx: inc });
      // (une oreille : une feuille pointue épaisse de 3 cm ; devant, 2 mm en avant de sa face, son creux rouge)
      const feuille = (l, h, y0 = 0) => { const f = new THREE.Shape(); f.moveTo(-l, y0); f.quadraticCurveTo(-l * 0.8, h * 0.5, 0, h); f.quadraticCurveTo(l * 0.8, h * 0.5, l, y0); f.lineTo(-l, y0); return f; };
      const gO = new THREE.ExtrudeGeometry(feuille(0.078, 0.25), { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015);
      const gD = new THREE.ExtrudeGeometry(feuille(0.046, 0.2, 0.03), { depth: 0.004, bevelEnabled: false }).translate(0, 0, 0.016);
      for (const s of [-1, 1]) {
        const [ex, ey, ez] = sur(s > 0 ? 0.95 : PI - 0.95, 0.01), dir = vers(s * 0.4, 1, -0.1);
        a.piece(gO.clone(), B, { x: ex, y: ey - 0.02, z: ez, ...dir }).piece(gD.clone(), '#e0533e', { x: ex, y: ey - 0.02, z: ez, ...dir, trait: false })
          .boule(0.042, B, { x: ex, y: ey, z: ez, sy: 0.6 }, 1);
      }
      return a;
    },
    // les lunettes étoiles : deux étoiles dorées, des verres violets avec un reflet, le pont, les branches jusqu'aux oreilles
    etoiles() {
      const a = atelier();
      const forme = (R, r) => {
        const f = new THREE.Shape();
        for (let k = 0; k < 10; k++) {
          const t = (k * PI) / 5, l = k % 2 ? r : R;
          f[k ? 'lineTo' : 'moveTo'](Math.sin(t) * l, Math.cos(t) * l);
        }
        return f;
      };
      for (const s of [-1, 1]) {
        const q = surVisage(s * 0.106, -0.018, 0.02), place = { x: q.x, y: q.y, z: q.z, rx: q.rx, ry: q.ry };
        const cadre = forme(0.074, 0.038);
        cadre.holes.push(forme(0.052, 0.026));
        a.piece(new THREE.ExtrudeGeometry(cadre, { depth: 0.014, bevelEnabled: false }), '#f4c12e', place)
          .piece(new THREE.ShapeGeometry(forme(0.054, 0.027)), '#4b3f8f', { ...place, z: q.z + 0.006, trait: false })
          .boite(0.008, 0.032, 0.002, '#ffffff', { ...place, x: q.x - s * 0.004 - 0.016, y: q.y + 0.012, z: q.z + 0.0075, rz: -0.6, trait: false })
          // la branche : du bord de l'étoile à l'oreille, en contournant la tête
          .baton([s * 0.168, CY - 0.008, q.z - 0.045], [s * 0.292, CY + 0.004, 0.17], 0.009, '#f4c12e', 5)
          .baton([s * 0.292, CY + 0.004, 0.17], [s * 0.322, CY + 0.012, 0.02], 0.009, '#f4c12e', 5);
      }
      const g = surVisage(0, -0.005, 0.02);
      return a.baton([-0.045, g.y, g.z - 0.004], [0.045, g.y, g.z - 0.004], 0.009, '#f4c12e', 5);
    },
    // (2026-11-22, le calendrier de l'Avent de la carte) le bonnet de Père Noël (la case du 24, les six Jizō) : rouge, son bord de
    // fourrure blanche bouclée sur le front, sa pointe qui retombe en arrière et sur le côté, son pompon ; un peu penché en arrière,
    // comme la casquette (dans son repère : y vers le haut, le bord en y = 0)
    bonnetNoel() {
      const a = atelier(), ROUGE = '#c8302c', BL = '#fbf8f2', BL2 = '#e9e4da', R0 = 0.312;
      // la fourrure : un anneau bosselé
      a.piece(new THREE.TorusGeometry(R0, 0.058, 9, 36), BL, {
        rx: PI / 2,
        deformer: (x, y, z) => {
          const f = Math.atan2(y, x), cx = R0 * Math.cos(f), cy = R0 * Math.sin(f), ox = x - cx, oy = y - cy, ps = Math.atan2(z, ox * Math.cos(f) + oy * Math.sin(f));
          const k = 1 + 0.12 * Math.sin(f * 11 + ps * 3) * Math.cos(f * 7 - ps * 2);
          return [cx + ox * k, cy + oy * k, z * k];
        },
        teinte: (x, y, z) => (Math.sin(x * 61 + z * 47) * Math.sin(y * 70 + x * 13) > 0.2 ? BL2 : BL),
      });
      // le bonnet : un tronc rouge qui s'affine et se courbe, de la fourrure à la pointe
      const P = [[0, 0, 0], [0, 0.12, -0.012], [0, 0.235, -0.045], [0.012, 0.33, -0.105], [0.05, 0.385, -0.19], [0.105, 0.37, -0.265], [0.145, 0.315, -0.31]];
      a.tronc(P, [0.29, 0.252, 0.195, 0.135, 0.085, 0.052, 0.032], ROUGE, 18, { teinte: (x, y, z) => (z < -0.13 && y < 0.3 ? '#b42a26' : ROUGE) });
      // le pompon, bouclé
      const [px, py, pz] = P[P.length - 1];
      a.piece(new THREE.IcosahedronGeometry(0.066, 2), BL, {
        x: px + 0.012, y: py - 0.03, z: pz - 0.012,
        deformer: (x, y, z) => { const l = Math.hypot(x, y, z) || 1, k = 1 + 0.14 * Math.sin((x / l) * 9 + (z / l) * 5) * Math.cos((y / l) * 8); return [x * k, y * k, z * k]; },
        teinte: (x, y, z) => (Math.sin(x * 90 + y * 70) > 0.3 ? BL2 : BL),
      });
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, 0));
      return { a, p: [0, CY + 0.125, -0.012], q: [q.x, q.y, q.z, q.w] };
    },
    // les lunettes flocons (la case du 11) : deux verres ronds bleu glacier, cerclés de blanc, et autour de chacun les six branches
    // d'un flocon de neige, longues et fines, chacune avec deux petites branches en V et une pointe en losange ; le pont, les branches
    // jusqu'aux oreilles. (D'abord des branches courtes et épaisses : de près, des roues dentées.)
    flocons() {
      const a = atelier(), BL = '#f2fbff', VERRE = '#8fc8ea', pont = [];
      const anneau = new THREE.Shape().absarc(0, 0, 0.05, 0, 2 * PI, false);
      anneau.holes.push(new THREE.Path().absarc(0, 0, 0.04, 0, 2 * PI, true));
      for (const s of [-1, 1]) {
        const q = surVisage(s * 0.106, -0.018, 0.02), place = { x: q.x, y: q.y, z: q.z, rx: q.rx, ry: q.ry };
        const plan = new THREE.Euler(q.rx, q.ry, 0), C = new THREE.Vector3(q.x, q.y, q.z);
        // (un point du plan du verre : u à droite, v en haut, w devant)
        const dans = (u, v, w = 0) => new THREE.Vector3(u, v, w).applyEuler(plan).add(C);
        a.piece(new THREE.ExtrudeGeometry(anneau, { depth: 0.012, bevelEnabled: false, curveSegments: 18 }), BL, place)
          .piece(new THREE.CircleGeometry(0.041, 20), VERRE, { ...place, z: q.z + 0.006, trait: false });
        const h = dans(-s * 0.004 - 0.016, 0.013, 0.0075);
        a.boite(0.008, 0.03, 0.002, '#ffffff', { x: h.x, y: h.y, z: h.z, rx: q.rx, ry: q.ry, rz: -0.6, trait: false });
        for (let k = 0; k < 6; k++) {
          const t = (k * PI) / 3 + PI / 6, cu = Math.cos(t), sv = Math.sin(t);
          // la branche, de l'anneau vers le dehors ; ses deux petites branches en V
          const m = dans(cu * 0.071, sv * 0.071, 0.006), bout = dans(cu * 0.097, sv * 0.097, 0.006);
          a.boite(0.0075, 0.046, 0.008, BL, { x: m.x, y: m.y, z: m.z, rx: q.rx, ry: q.ry, rz: t - PI / 2 })
            .boite(0.011, 0.011, 0.008, BL, { x: bout.x, y: bout.y, z: bout.z, rx: q.rx, ry: q.ry, rz: t + PI / 4 });
          // (les petites branches : du milieu de la branche, vers le dehors, à 43° d'elle)
          for (const e of [-1, 1]) {
            const tb = t + e * 0.75, b = dans(cu * 0.073 + Math.cos(tb) * 0.011, sv * 0.073 + Math.sin(tb) * 0.011, 0.006);
            a.boite(0.0055, 0.022, 0.007, BL, { x: b.x, y: b.y, z: b.z, rx: q.rx, ry: q.ry, rz: tb - PI / 2 });
          }
        }
        // la branche des lunettes, d'un seul tenant : du cercle (elle part de son épaisseur, côté oreille) à l'oreille, en contournant
        // la tête (le propriétaire, 2026-11-22 : les branches et le milieu « tout attachés » ; elles flottaient à côté des cercles)
        const E = dans(s * 0.046, 0.004, 0.006), E2 = dans(s * 0.068, 0.005, -0.004);
        a.tube([E.toArray(), E2.toArray(), [s * 0.25, CY - 0.006, 0.226], [s * 0.298, CY + 0.004, 0.15], [s * 0.322, CY + 0.012, 0.02]], 0.0075, BL, { cotes: 6, pas: 20 })
          .ovale(0.0085, BL, { x: s * 0.322, y: CY + 0.012, z: 0.02 }, 6);
        // (le pont part du bord du cercle côté nez)
        pont.push(dans(-s * 0.046, 0.006, 0.006));
      }
      // le pont, en arc au-dessus du nez, d'un cercle à l'autre
      const g = surVisage(0, 0, 0.022);
      return a.tube([pont[0].toArray(), [0, g.y + 0.004, g.z], pont[1].toArray()], 0.0075, BL, { cotes: 6, pas: 12 });
    },
    // le casque de samouraï (kabuto) : le bol de fer à côtes et son bouton, la visière, le couvre-nuque en trois lames
    // laquées de rouge, ses deux ailerons retournés, les cornes dorées (kuwagata) et le soleil du cimier
    kabuto() {
      const a = atelier(), FER = '#3f3d4a', ROUGE = '#b8322a', OR = '#e8b941', y0 = CY + 0.035;
      a.piece(new THREE.SphereGeometry(0.348, 28, 10, 0, 2 * PI, 0, PI * 0.52), FER, {
        y: y0, sy: 0.92, teinte: (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 28) % 2 ? FER : '#55526a'),
      })
        .cylindre(0.045, 0.06, 0.04, 12, OR, { y: y0 + 0.32 })
        .piece(new THREE.CylinderGeometry(0.33, 0.33, 0.024, 24, 1, false, -PI * 0.42, PI * 0.84), FER, { y: y0 + 0.01, z: 0.07, rx: 0.12, deformer: (x, y, z) => [x, y - 0.05 * (x / 0.33) ** 2, z] });
      // le couvre-nuque : trois lames de plus en plus larges, autour des côtés et du dos (ouvert devant) ; des lacets bleus
      for (const [k, dy, r0, r1] of [[0, -0.02, 0.35, 0.39], [1, -0.085, 0.385, 0.43], [2, -0.15, 0.42, 0.47]]) {
        const t0 = 0.85 + k * 0.04, tl = 2 * PI - 1.7 - k * 0.08;
        a.piece(new THREE.CylinderGeometry(r0, r1, 0.072, 26, 1, true, t0, tl), ROUGE, { y: y0 + dy })
          .piece(new THREE.CylinderGeometry((r0 + r1) / 2 + 0.006, (r0 + r1) / 2 + 0.008, 0.014, 26, 1, true, t0, tl), '#3a5ab0', { y: y0 + dy - 0.012, trait: false });
      }
      // les ailerons, retournés vers l'avant de chaque côté du visage, bordés d'or
      for (const s of [-1, 1]) {
        a.boite(0.13, 0.15, 0.022, ROUGE, { x: s * 0.33, y: y0 - 0.06, z: 0.16, ry: s * 0.95, rz: -s * 0.12 })
          .boite(0.142, 0.016, 0.026, OR, { x: s * 0.33, y: y0 + 0.018, z: 0.16, ry: s * 0.95, rz: -s * 0.12 });
        // une corne : de la base, au-dessus de la visière, elle monte en s'écartant et se recourbe au bout
        a.baton([s * 0.05, y0 + 0.13, 0.3], [s * 0.15, y0 + 0.36, 0.33], 0.022, OR, 6)
          .baton([s * 0.15, y0 + 0.36, 0.33], [s * 0.2, y0 + 0.52, 0.29], 0.018, OR, 6)
          .boule(0.022, OR, { x: s * 0.2, y: y0 + 0.52, z: 0.29 }, 1);
      }
      return a.cylindre(0.065, 0.065, 0.02, 20, OR, { y: y0 + 0.16, z: 0.31, rx: PI / 2 - 0.25 })
        .cylindre(0.04, 0.04, 0.022, 20, '#d8302c', { y: y0 + 0.162, z: 0.316, rx: PI / 2 - 0.25, trait: false });
    },
    // le masque de renard des fêtes (kitsune) : blanc, le museau, les oreilles rouges dedans, les marques rouges et les
    // yeux fendus ; porté de côté sur la tête, comme les enfants aux fêtes d'été
    masque() {
      const a = atelier(), B = '#fbf8f2', RG = '#d8302c', N = '#2a2420';
      a.ovale(0.1, B, { sx: 0.95, sy: 1.12, sz: 0.48 }, 14)
        .cone(0.045, 0.085, 10, B, { y: -0.03, z: 0.055, rx: PI / 2 })
        .ovale(0.014, N, { y: -0.03, z: 0.1, sx: 1.2 }, 6)
        .boite(0.03, 0.007, 0.01, RG, { y: -0.066, z: 0.068, trait: false })
        .ovale(0.012, RG, { y: 0.075, z: 0.042, sy: 1.8, sz: 0.5, trait: false }, 6);
      for (const s of [-1, 1]) {
        a.cone(0.036, 0.09, 6, B, { x: s * 0.058, y: 0.115, z: -0.008, rz: -s * 0.32 })
          .cone(0.022, 0.06, 6, RG, { x: s * 0.058, y: 0.11, z: 0.006, rz: -s * 0.32, sz: 0.5, trait: false })
          .boite(0.042, 0.009, 0.01, N, { x: s * 0.042, y: 0.02, z: 0.047, rz: s * 0.38, trait: false })
          .boite(0.04, 0.007, 0.01, RG, { x: s * 0.047, y: 0.046, z: 0.043, rz: s * 0.55, trait: false });
      }
      // (sur le côté droit de la tête, un peu en haut, tourné vers le dehors)
      const p = new THREE.Vector3(-0.2, 0.15, 0), l = Math.sqrt(R * R - p.x * p.x - p.y * p.y);
      p.z = l;
      const n = p.clone().normalize(), haut = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
      const m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(haut, n), haut, n);
      const q = new THREE.Quaternion().setFromRotationMatrix(m);
      p.addScaledVector(n, 0.035);
      return { a, p: [p.x, CY + p.y, p.z], q: [q.x, q.y, q.z, q.w] };
    },
    // le masque du grand tengu de Narazawa (la fête de la neige d'Iiyama, 2026-11-20 : la récompense de ses tampons, choisie par le propriétaire),
    // porté sur le visage comme le danseur : rouge, les pommettes, les gros sourcils blancs en bataille, les yeux d'or, le long nez qui pointe, la
    // bouche serrée sous la moustache blanche, la barbe blanche. (Le même jour, d'abord un petit masque sur le côté de la tête, comme aux fêtes ;
    // le propriétaire : « plus gros, et qui recouvre le visage, comme le tengu qui fait la danse ».)
    tengu() {
      return { a: masqueTengu(THREE, atelier(), 0.96), p: [0, 0, 0], q: [0, 0, 0, 1] };
    },
  };
  const pieces = {}, portees = {};

  // ---- Les ailes du phénix (le Pavillon d'or, 2026-10-26 : la récompense de ses tampons, choisie par le propriétaire) : deux
  // ailes d'or, comme celles du phénix du toit, attachées entre les omoplates (sur le dos, à la place du sac). Chacune : l'os,
  // des couvertures arrondies, six plumes du bras qui retombent, sept longues rémiges en éventail au bout ; chaque plume d'or
  // finit en orange puis en rouge, comme une flamme (sans ce bout de feu, des plumes toutes dorées ressemblaient à une cape de
  // paille). Repliées au repos (le poignet haut derrière l'épaule, les plumes qui retombent le long du dos, comme des ailes
  // d'ange), entrouvertes en marchant, grandes ouvertes et battantes en courant, déployées quand on saute, qu'on danse ou qu'on
  // fait « Ouais ! ». Chaque aile pivote à sa racine (ordre 'YZX' : déployée dans son plan, puis rabattue vers l'arrière).
  /** Une plume de base à pointe (une lame qui s'amincit), d'or, son bout orange (bout) puis rouge (pointe) si on les donne. */
  const plumeAile = (a, base, pointe, w, t, c, bout = null, rouge = null) => {
    const Y = new THREE.Vector3(...pointe).sub(new THREE.Vector3(...base)), l = Y.length();
    Y.normalize();
    const Z = new THREE.Vector3(0, 0, 1).addScaledVector(Y, -Y.z).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
    const g = new THREE.BoxGeometry(w, l, t, 1, 3, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getY(i) / l + 0.5; p.setX(i, p.getX(i) * (1 - 0.6 * u * u)); }
    g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Y, Z));
    g.translate((base[0] + pointe[0]) / 2, (base[1] + pointe[1]) / 2, (base[2] + pointe[2]) / 2);
    const le = (x, y, z) => ((x - base[0]) * Y.x + (y - base[1]) * Y.y + (z - base[2]) * Y.z) / l;
    a.piece(g, c, { nuance: 0.03, teinte: bout ? (x, y, z) => { const u = le(x, y, z); return u > 0.72 ? rouge : u > 0.45 ? bout : c; } : undefined });
  };
  const ailePhenix = (s) => {
    const a = atelier(), O = '#e7b940', O2 = '#d9a52e', O3 = '#f4cf5c', F1 = '#f08a2c', F2 = '#e0482a';
    a.baton([0, 0, 0], [s * 0.2, 0.06, 0], 0.024, O2, 6).baton([s * 0.2, 0.06, 0], [s * 0.36, 0.1, -0.012], 0.017, O2, 5);
    // les rémiges : du dehors (un peu relevées) vers le bas, plus courtes vers l'intérieur ; une sur deux un rien en arrière
    for (let k = 0; k < 7; k++) {
      const base = [s * (0.36 - 0.022 * k), 0.1 - 0.008 * k, -0.012 - (k % 2) * 0.008], ang = 0.3 - k * 0.24, l = 0.46 - 0.026 * k;
      plumeAile(a, base, [base[0] + s * Math.cos(ang) * l, base[1] + Math.sin(ang) * l, base[2] - 0.02], 0.085, 0.013, k % 2 ? O : O3, F1, F2);
    }
    // les plumes du bras, qui retombent (leur bout orange)
    for (let k = 0; k < 6; k++) {
      const base = [s * (0.05 + 0.04 * k), 0.012 + 0.008 * k, 0.004 + (k % 2) * 0.006], l = 0.24 + 0.012 * k;
      plumeAile(a, base, [base[0] + s * 0.05, base[1] - l, base[2] - 0.01], 0.07, 0.012, k % 2 ? O2 : O, F1, F1);
    }
    // les couvertures : de petites plumes rondes sur l'os
    for (let k = 0; k < 5; k++) a.ovale(0.045, O3, { x: s * (0.05 + 0.065 * k), y: 0.03 + 0.012 * k, z: 0.012, sy: 0.6, sz: 0.35, rz: s * 0.4 }, 8);
    return a;
  };
  let ailes = null, ouverture = 0, phaseAile = 0;
  const animerAiles = (dt, vitesse, fete) => {
    if (!ailes || !ailes.objet.visible) return;
    const court = vitesse > 4.4, voulu = fete || court ? 1 : vitesse > 0.4 ? 0.28 : 0, bat = fete ? 0.55 : court ? 1 : vitesse > 0.4 ? 0.25 : 0.06;
    ouverture += (voulu - ouverture) * Math.min(1, dt * 5);
    phaseAile += dt * 2 * PI * (0.35 + 2.2 * bat);
    const f = Math.sin(phaseAile) * (0.04 + 0.42 * bat);
    // (repliées : l'os relevé de 25° et rabattu presque contre le dos, les bouts sous le haut de la tête, sinon on dirait des
    // cornes de face ; ouvertes : l'os un peu relevé, en travers)
    ailes.cotes.forEach((g, i) => {
      const s = i ? 1 : -1;
      g.rotation.set(0, s * (1.25 - 1.11 * ouverture), s * (0.45 - 0.12 * ouverture + f), 'YZX');
    });
  };
  // la cape en plumes de cormoran (Udo, 2026-10-31) : le haut, sur les épaules ; l'ourlet, six morceaux qui s'écartent (un peu
  // en marchant, plus en courant, grand ouvert quand on saute, qu'on danse ou qu'on fait « Ouais ! »), plus au dos que sur les
  // côtés, et qui battent chacun à son tour (la phase avance à chaque image)
  // (la cape du loup, Yakushima : pareil ; capeL, sa capuche à part : capuche, couchée dans le dos ou levée sur la tête)
  let cape = null, capeL = null, ecartCape = 0, phaseCape = 0, leveQueue = 0, ombrelle = null, ombrellePortee = false, ombrelleRangee = false, aCheval = false;
  // (la lanterne du calendrier de l'Avent de la carte, 2026-11-22 : tenue comme l'ombrelle, rangée comme elle ; voir porter et animer)
  let lanterne = null, lanternePortee = false;
  // (le shamisen de Sawaichi, Tsubosaka : tenu devant soi, en travers du corps, en marchant aussi ; à l'arrêt, au bout de 2,2 s, on en joue : un air
  // à nous, dans la gamme in ; permis : seulement quand on joue (pas pendant un dialogue) ; noteCompte : à chaque coup de plectre, la note)
  let shamisen = null, shamisenPorte = false, shamisenPermis = false, jeuShamisen = 0, immobile = 0, noteCompte = 0, noteIdx = 0, tempsNote = 0, coupPlectre = 0, iNote = 0;
  const visee = new THREE.Vector3();
  const AIR_SHAMISEN = [[3, 1], [4, 1], [3, 1], [2, 2], [3, 1], [0, 1], [1, 1], [2, 2], [2, 1], [4, 1], [5, 1], [4, 1], [3, 2], [2, 1], [1, 1], [0, 3]];
  // (le bras qui tient l'ombrelle : presque à l'horizontale, le poing devant l'épaule)
  const BRAS_OMBRELLE = -1.32;
  // (le bras qui tient la perche de la lanterne : tendu devant, baissé de 34° (la perche, le long de son z, monte alors de 34° devant soi))
  const BRAS_LANTERNE = -0.6;
  const animerCape = (dt, vitesse, fete, souffle = 0) => {
    const C = cape?.objet.visible ? cape : capeL?.objet.visible ? capeL : null;
    if (!C) return;
    const vif = fete || vitesse > 4.4, voulu = Math.max(fete ? 0.5 : vif ? 0.36 : vitesse > 0.4 ? 0.12 : 0, 0.3 * souffle);
    ecartCape += (voulu - ecartCape) * Math.min(1, dt * 4);
    phaseCape += dt * 2 * PI * (vif ? 2.6 : 1.2);
    const bat = (vif ? 0.06 : 0.02) * Math.min(1, ecartCape / 0.1);
    for (const m of C.ourlet) {
      const dos = 0.55 - 0.45 * Math.cos(m.t);
      m.g.quaternion.setFromAxisAngle(m.axe, Math.max(0, ecartCape * dos + bat * Math.sin(phaseCape + m.t * 2.3)));
    }
    // (la queue du loup : elle balance ; elle se lève en arrière quand on court ; assis, elle passerait à travers le banc)
    if (C.queue) {
      leveQueue += ((fete ? 0.8 : vif ? 0.62 : vitesse > 0.4 ? 0.24 : 0.07) - leveQueue) * Math.min(1, dt * 4);
      C.queue.rotation.set(leveQueue, Math.sin(phaseCape * 0.5) * (vif ? 0.24 : 0.1), 0, 'YXZ');
      C.queue.visible = !assis;
    }
  };
  // la queue de renard (Motonosumi : elle vient avec les oreilles, la pièce de tête « renard ») : des touffes blanches le long
  // d'une courbe qui part du bas du dos, s'écarte en arrière et remonte, le bout doré ; son pivot, à la base, balance en
  // marchant (la phase s'ajoute à chaque image : jamais le temps multiplié par ce qui varie)
  let queue = null, phaseQueue = 0;
  const queueRenard = () => {
    const a = atelier(), Q = [[0, 0, 0], [0.02, -0.06, -0.15], [0.06, 0.03, -0.31], [0.07, 0.21, -0.39], [0.04, 0.38, -0.36]];
    for (let k = 0; k < 11; k++) {
      const f = k / 10, i = Math.min(3, Math.floor(f * 4)), g = f * 4 - i, q = Q[i].map((v, c) => v + (Q[i + 1][c] - v) * g), r = 0.085 + 0.045 * Math.sin(f * PI) - 0.035 * f;
      a.ovale(r, k > 8 ? '#e8b941' : '#fbf8f0', { x: q[0], y: q[1], z: q[2], sy: 1.2 }, 10);
    }
    const g = new THREE.Group();
    g.position.set(0, 0.45, -0.14);
    g.add(maillage(a.fin(0, false)));
    return g;
  };
  const animerQueue = (dt, vitesse) => {
    if (!queue || teteId !== 'renard') return;
    // (assis, elle passerait à travers le dossier : comme celle du loup ; et à travers le sac de cadeaux du calendrier de l'Avent, sur le dos)
    queue.visible = !assis && !dosEncombre();
    const allure = Math.min(1, vitesse / 4);
    phaseQueue += dt * (1.5 + 2.5 * allure);
    queue.rotation.set(-0.15 * allure, Math.sin(phaseQueue) * (0.12 + 0.22 * allure), Math.sin(phaseQueue * 0.5) * 0.05, 'YXZ');
  };

  // ---- Les tenues entières (achetées au marchand, tresors.js) : chacune dit ce qu'elle remplace. haut : le buste (le
  // haut, et le bas aussi pour une robe) ; bras(s), jambes(s) : leurs morceaux (sinon ceux de tous les jours) ; garde :
  // ce qu'on garde de tous les jours ('bas', 'sac') ; long : une robe jusqu'aux chevilles (on marche à petits pas)
  /** La main gantée, l'avant-bras nu d'une manche courte… : une manche de couleur c sur le haut du bras (longueur l). */
  const manche = (a, r0, r1, l, c, o = {}) => a.cylindre(r0, r1, l, 12, c, { y: -l / 2 + 0.01, ...o });
  // (les motifs, triangle par triangle : un tirage pour chaque case)
  const tirer = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  /**
   * Des motifs semés sur un tissu (vu déplié : u, autour du corps, en mètres ; v, la hauteur) : des pastilles rondes
   * d'un rayon r, une par case de côté pas, un peu décalées au hasard ; couleurs : tirées au sort (null : rien).
   */
  const seme = (pas, r, couleurs, part = 0.55) => (x, y, z) => {
    const u = (Math.atan2(x, z) + PI) * 0.21, i = Math.floor(u / pas), j = Math.floor(y / pas);
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const a = i + di, b = j + dj;
        if (tirer(a, b + 7) > part) continue;
        const cu = (a + 0.25 + 0.5 * tirer(a, b)) * pas, cv = (b + 0.25 + 0.5 * tirer(b, a)) * pas;
        if (Math.hypot(u - cu, y - cv) < r) return couleurs[Math.floor(tirer(a * 3, b * 5) * couleurs.length)];
      }
    }
    return null;
  };
  /** Une robe (yukata, kimono) : le buste, la jupe jusqu'à mi-mollet, les épaules, le col croisé, la ceinture. */
  // (le style doux : le bas de la robe suit les jambes, sur quatre pans, comme une jupe : jupeRobe ; il pend de la taille, à 0,55 m. Un genou le traversait en courant, 2026-12-22)
  const jupeRobe = ({ tissu, motif, col }) => () => atelier()
    .piece(new THREE.CylinderGeometry(0.203, 0.27, 0.43, 72, 24), tissu, { y: -0.225, sz: 0.94, teinte: (x, y, z) => motif(x, y + 0.55, z) ?? tissu })
    .baton([-0.092, -0.03, 0.189], [-0.1, -0.42, 0.25], 0.008, col, 4, { trait: false });
  const robe = (a, { tissu, motif, col, eri = null, obi, obiCordon, noeud }) => {
    const t = (x, y, z) => motif(x, y, z) ?? tissu;
    a.piece(new THREE.CylinderGeometry(0.168, 0.205, 0.31, 72, 18), tissu, { y: 0.655, sz: 0.92, teinte: t });
    if (!D) a.piece(new THREE.CylinderGeometry(0.205, 0.27, 0.39, 72, 22), tissu, { y: 0.305, sz: 0.94, teinte: t });
    a.ovale(0.168, tissu, { y: 0.795, sy: 0.42, sz: 0.92, teinte: t }, 24);
    // le col : le bord croisé, gauche sur droite (et le col blanc dessous, sur un kimono) ; la ligne du croisé jusqu'en bas
    if (eri) for (const s of [-1, 1]) a.boite(0.034, 0.2, 0.014, eri, { x: s * 0.05, y: 0.735, z: 0.146 + (s > 0 ? 0.003 : 0), rz: s * 0.55, rx: -0.2 });
    for (const s of [-1, 1]) a.boite(0.04, 0.24, 0.016, col, { x: s * 0.064 - 0.006, y: 0.71, z: 0.152 + (s > 0 ? 0.004 : 0), rz: s * 0.5, rx: -0.18 });
    a.baton([-0.09, 0.62, 0.17], D ? [-0.092, 0.52, 0.187] : [-0.1, 0.13, 0.25], 0.008, col, 4, { trait: false })
      .cylindre(0.207, 0.207, 0.105, 24, obi, { y: 0.575, sz: 0.94 })
      .piece(new THREE.TorusGeometry(0.205, 0.008, 4, 28), obiCordon, { y: 0.575, rx: PI / 2, sy: 0.94, trait: false });
    noeud(a);
    return a;
  };
  /** Les manches d'un kimono : le haut du bras, la grande poche de la manche qui pend, l'avant-bras, la main. */
  const manchesKimono = (s, tissu, doublure) => {
    const a = atelierMembre();
    a.cylindre(0.07, 0.076, 0.2, 12, tissu, { y: -0.09 })
      .boite(0.064, 0.29, 0.2, tissu, { x: s * 0.008, y: -0.185, z: -0.045 })
      .boite(0.07, 0.03, 0.205, doublure, { x: s * 0.008, y: -0.32, z: -0.045, trait: false })
      .cylindre(0.04, 0.038, 0.12, 8, PEAU, { y: -0.24 });
    return main(a, s);
  };
  /**
   * Les mêmes, retroussées : on relève ses manches pour jouer du shamisen (sinon, le bras levé, la grande poche qui pend passait à travers
   * l'instrument, 2026-11-08) : le haut du bras, la manche roulée au-dessus du coude, sa doublure, l'avant-bras nu, la main.
   */
  const manchesRetroussees = (s, tissu, doublure) => {
    const a = atelierMembre();
    // (roulée haut, au-dessus du coude : plus bas, son bourrelet touchait le collier de crocs du loup sur un yukata)
    a.cylindre(0.07, 0.075, 0.11, 12, tissu, { y: -0.045 })
      .cylindre(0.079, 0.079, 0.03, 12, doublure, { y: -0.108 })
      .cylindre(0.042, 0.038, 0.2, 8, PEAU, { y: -0.21 });
    return main(a, s);
  };
  /** Des pieds nus (sous une robe) dans des sandales : geta (de bois, deux dents) ou zōri (plates). */
  const piedsSandales = (s, { chaussette, sandale, laniere, geta = false }) => {
    const a = atelierMembre();
    a.cylindre(0.046, 0.042, 0.2, 10, PEAU, { y: -0.2 })
      .ovale(0.05, chaussette, { y: -0.355, z: 0.03, sx: 0.9, sy: 0.55, sz: 1.4 }, 10);
    if (chaussette !== PEAU) a.cylindre(0.044, 0.044, 0.06, 10, chaussette, { y: -0.32 });
    if (geta) {
      a.boite(0.1, 0.028, 0.21, sandale, { y: -0.384, z: 0.03 })
        .boite(0.09, 0.03, 0.026, sandale, { y: -0.41, z: -0.03 })
        .boite(0.09, 0.03, 0.026, sandale, { y: -0.41, z: 0.09 });
    } else a.boite(0.1, 0.03, 0.22, sandale, { y: -0.405, z: 0.03 });
    return a.boite(0.012, 0.012, 0.07, laniere, { y: -0.362, z: 0.075, trait: false })
      .boite(0.075, 0.012, 0.014, laniere, { y: -0.36, z: 0.045, trait: false });
  };
  const HABITS = {
    // la veste des fêtes (happi) : indigo, le col blanc qui descend devant, la ceinture rouge et blanche ; les manches
    // larges jusqu'au coude ; par-dessus le short (ou la jupe) de tous les jours, et le sac reste
    happi() {
      const a = atelier(), IND = '#2f4a8a', BL = '#f3efe4', y0 = fille ? 0.5 : 0.405, r1 = fille ? 0.218 : 0.206;
      a.piece(new THREE.CylinderGeometry(0.172, r1, 0.81 - y0, 22, 2), IND, {
        y: (0.81 + y0) / 2, sz: 0.92, teinte: (x, y) => (y < y0 + 0.045 ? BL : IND),
      })
        .ovale(0.172, IND, { y: 0.8, sy: 0.42, sz: 0.92 }, 16)
        .cylindre(r1 - 0.012, r1 - 0.006, 0.05, 22, '#c8302c', { y: y0 + 0.13, sz: 0.93, teinte: (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) * 22) / (2 * PI) + y * 60) % 2 ? '#c8302c' : BL) });
      for (const s of [-1, 1]) a.boite(0.042, 0.42, 0.014, BL, { x: s * 0.05, y: 0.62, z: 0.168 + (s > 0 ? 0.004 : 0), rz: s * 0.16, rx: -0.07 });
      return {
        haut: a, garde: ['bas', 'sac'],
        bras: (s) => { const b = atelierMembre(); manche(b, 0.074, 0.086, 0.16, IND).cylindre(0.088, 0.088, 0.03, 12, BL, { y: -0.155 }).cylindre(0.043, 0.039, 0.15, 8, PEAU, { y: -0.222 }); return main(b, s); },
        // (retroussées pour le shamisen : évasées, elles frôlaient les pattes de la cape du loup, sur la poitrine)
        brasRetrousses: (s) => { const b = atelierMembre(); manche(b, 0.072, 0.077, 0.11, IND).cylindre(0.079, 0.079, 0.026, 12, BL, { y: -0.103 }).cylindre(0.043, 0.039, 0.2, 8, PEAU, { y: -0.205 }); return main(b, s); },
      };
    },
    // le yukata d'été : bleu nuit à fleurs roses et blanches (la fille), indigo à fines rayures (le garçon) ; la ceinture
    // jaune nouée en grand nœud dans le dos (la fille) ou petite et nouée de côté (le garçon) ; les geta
    yukata() {
      const fond = fille ? '#2f3f75' : '#33456e';
      // (la fille : des fleurs rondes roses, blanches et bleu pâle ; le garçon : de fines rayures blanches, droites)
      const motif = fille ? seme(0.085, 0.026, ['#f7b4c6', '#f7b4c6', '#fbf6ea', '#9fc4e8'], 0.6)
        : (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 72) % 4 === 0 ? '#dfe5ee' : null);
      const OBI = fille ? '#f2c443' : '#c9b48a';
      const col = fille ? '#26335f' : '#28385a', a = robe(atelier(), {
        tissu: fond, motif, col, obi: OBI, obiCordon: fille ? '#e0453a' : '#3a3236',
        noeud: (n) => {
          if (fille) {
            n.ovale(0.075, OBI, { x: -0.1, y: 0.6, z: -0.235, sx: 1.3, sy: 0.75, sz: 0.45, rz: 0.2 }, 10)
              .ovale(0.075, OBI, { x: 0.1, y: 0.6, z: -0.235, sx: 1.3, sy: 0.75, sz: 0.45, rz: -0.2 }, 10)
              .ovale(0.04, OBI, { y: 0.59, z: -0.24, sz: 0.6 }, 8)
              .boite(0.06, 0.16, 0.02, OBI, { x: -0.03, y: 0.49, z: -0.236, rz: 0.12 })
              .boite(0.06, 0.13, 0.02, OBI, { x: 0.04, y: 0.5, z: -0.233, rz: -0.15 });
          } else n.boite(0.07, 0.05, 0.03, OBI, { x: 0.12, y: 0.575, z: 0.17, ry: 0.6 }).boite(0.025, 0.09, 0.012, OBI, { x: 0.13, y: 0.52, z: 0.172, ry: 0.6 });
        },
      });
      return {
        haut: a, long: true, jupe: jupeRobe({ tissu: fond, motif, col }),
        bras: (s) => manchesKimono(s, fond, fille ? '#f7b4c6' : '#28385a'),
        brasRetrousses: (s) => manchesRetroussees(s, fond, fille ? '#f7b4c6' : '#28385a'),
        jambes: (s) => piedsSandales(s, { chaussette: PEAU, sandale: '#c9a06a', laniere: '#c8302c', geta: true }),
      };
    },
    // le kimono d'or : un brocart doré aux nuages blancs et aux fleurs rouges, le col blanc dessous, la ceinture rouge
    // rayée d'or ; des chaussettes blanches (tabi) et des sandales rouges (zōri)
    kimonoOr() {
      const OR = '#f0c447', ROUGE = '#c8302c';
      // (des nuages blancs qui ondulent en bandes, des fleurs rouges et blanches semées dessus)
      const fleurs = seme(0.07, 0.022, [ROUGE, ROUGE, '#fbf6ea'], 0.45);
      const motif = (x, y, z) => {
        const t = Math.atan2(x, z), n = Math.sin(t * 4 + y * 22) * 0.6 + Math.sin(t * 2 - y * 9) * 0.4;
        if (Math.abs(n - 0.55) < 0.12) return '#fbf6ea';
        return fleurs(x, y, z);
      };
      const a = robe(atelier(), {
        tissu: OR, motif, col: ROUGE, eri: '#fbf6ea', obi: '#b8322a', obiCordon: '#f4d26a',
        noeud: (n) => n.boite(0.2, 0.09, 0.06, '#b8322a', { y: 0.585, z: -0.225 })
          .boite(0.202, 0.012, 0.062, '#f4d26a', { y: 0.585, z: -0.225, trait: false })
          .boite(0.13, 0.13, 0.04, '#b8322a', { y: 0.5, z: -0.225 }),
      });
      return {
        haut: a, long: true, jupe: jupeRobe({ tissu: OR, motif, col: ROUGE }),
        bras: (s) => manchesKimono(s, OR, ROUGE),
        brasRetrousses: (s) => manchesRetroussees(s, OR, ROUGE),
        jambes: (s) => piedsSandales(s, { chaussette: '#fbf8f2', sandale: '#b8322a', laniere: '#f4d26a' }),
      };
    },
    // l'armure de samouraï (ōyoroi) : la cuirasse laquée de rouge en rangs lacés d'or, le col de fer, la jupe de lames
    // lacées de bleu, les grandes épaulières, les manches de fer sur le tissu sombre ; dessous, le pantalon large, les
    // jambières laquées et les sandales de paille (le casque, kabuto, se porte sur la tête)
    armure() {
      const a = atelier(), ROUGE = '#b8322a', RF = '#8f2620', OR = '#e8b941', FER = '#3f3d4a', BLEU = '#3a5ab0', NUIT = '#2a2f4a';
      // (douze rangs : un rang de lamelles rouges, un rang lacé, sombre, piqué d'or)
      const rangs = (x, y, z) => { const k = Math.floor((y - 0.5) / (0.31 / 12)); return k % 2 ? (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 26) % 2 ? OR : RF) : ROUGE; };
      a.piece(new THREE.CylinderGeometry(0.185, 0.192, 0.31, 26, 12), ROUGE, { y: 0.655, sz: 0.9, teinte: rangs })
        .ovale(0.19, FER, { y: 0.8, sy: 0.4, sz: 0.9 }, 16)
        .piece(new THREE.TorusGeometry(0.075, 0.025, 6, 16), FER, { y: 0.83, rx: PI / 2 })
        .cylindre(0.196, 0.196, 0.03, 26, OR, { y: 0.505, sz: 0.91 });
      // la jupe de lames (kusazuri), tout autour, un peu écartée
      for (let k = 0; k < 7; k++) {
        const t = (k / 7) * 2 * PI + 0.2, x = Math.sin(t) * 0.2, z = Math.cos(t) * 0.19;
        a.piece(new THREE.BoxGeometry(0.15, 0.2, 0.024, 1, 5, 1), ROUGE, {
          x, y: 0.41, z, ry: t, rx: -0.18, ordre: 'YXZ',
          teinte: (px, py) => (Math.floor((py - 0.31) / 0.04) % 2 ? BLEU : ROUGE),
        });
      }
      return {
        haut: a,
        bras: (s) => {
          const b = atelierMembre();
          b.cylindre(0.064, 0.06, 0.15, 12, NUIT, { y: -0.06 })
            .cylindre(0.047, 0.044, 0.15, 10, NUIT, { y: -0.215 })
            .cylindre(0.05, 0.047, 0.09, 10, FER, { y: -0.23, teinte: (px, py) => (Math.floor(py * 70) % 2 ? FER : OR) });
          return main(b, s, '#3a3236');
        },
        // l'épaulière (sode) : une grande plaque lacée, un peu écartée du bras ; à part : sous une cape, on l'enlève (majEpaulieres)
        epaulieres: (s) => atelier().piece(new THREE.BoxGeometry(0.026, 0.28, 0.23, 1, 7, 1), ROUGE, { x: s * 0.09, y: -0.12, rz: s * 0.34, teinte: (px, py) => (Math.floor((py + 0.26) / 0.04) % 2 ? BLEU : ROUGE) }),
        jambes: (s) => {
          const j = atelierMembre();
          j.cylindre(0.086, 0.078, 0.24, 12, NUIT, { y: -0.12 })
            .cylindre(0.06, 0.056, 0.13, 10, '#2a2a30', { y: -0.285, teinte: (px, py, pz) => (Math.abs(Math.atan2(px, pz)) < 0.18 ? OR : '#2a2a30') })
            .ovale(0.052, '#2a2a30', { y: -0.36, z: 0.03, sx: 0.92, sy: 0.55, sz: 1.42 }, 10)
            .boite(0.1, 0.022, 0.22, '#d9c08a', { y: -0.405, z: 0.03 })
            .boite(0.075, 0.012, 0.014, '#a8874a', { y: -0.37, z: 0.04, trait: false });
          return j;
        },
      };
    },
  };
  const habits = {};
  let habitPorte = null, long = false;
  // le collier de magatama : posé sur le buste de ce qu'on porte (avec le buste des habits de tous les jours, il
  // s'enfonçait à moitié dans le happi, les robes et l'armure) ; un par buste, fait la première fois
  const entre = (y, y0, y1) => Math.min(1, Math.max(0, (y0 - y) / (y0 - y1)));
  const robeBuste = { rayon: (y) => 0.168 + 0.037 * entre(y, 0.81, 0.5), aplati: 0.92, bas: 0.74, avant: 0.024 };
  const BUSTES = {
    'habit-defaut': fille ? { rayon: (y) => 0.145 + 0.021 * entre(y, 0.805, 0.555), aplati: 0.9, bas: 0.752, avant: 0.024 }
      : { rayon: (y) => 0.15 + 0.022 * entre(y, 0.8, 0.55), aplati: 0.9, bas: 0.722, avant: 0.014 },
    happi: { rayon: (y) => 0.172 + ((fille ? 0.218 : 0.206) - 0.172) * entre(y, 0.81, fille ? 0.5 : 0.405), aplati: 0.92, bas: 0.74, avant: 0.024 },
    yukata: robeBuste, kimonoOr: robeBuste,
    armure: { rayon: (y) => 0.185 + 0.007 * entre(y, 0.81, 0.5), aplati: 0.9, bas: 0.74, avant: 0.026 },
  };
  const colliers = {}, dosEtoles = {};
  let habitCourant = 'habit-defaut';
  const majCollier = () => {
    for (const m of [...Object.values(colliers), ...Object.values(dosEtoles)]) m.visible = false;
    if (!auCou) {
      // (rien au cou, avec la cape du loup : ses crocs)
      if (capeL && dosPorte === capeL.objet) {
        const k = BUSTES[habitCourant] ? habitCourant : 'habit-defaut', cle = `crocs:${k}`;
        if (!colliers[cle]) { colliers[cle] = maillage(collierCrocs(THREE, atelier(), BUSTES[k]).fin(0, false)); corps.add(colliers[cle]); }
        colliers[cle].visible = true;
      }
      return;
    }
    // (au cou : le collier de magatama, à la mesure du buste de la tenue ; ou l'étole et la conque du yamabushi, couchées
    // sur le relief de ce qu'on porte : le haut de la tenue, et le bas qu'elle garde, devant lequel pend la conque ; et le
    // mino, dont le col de corde et ses cordons passent devant la poitrine, ou le haut de la cape de plumes de cormoran et son
    // col : l'étole se pose dessus)
    const surDos = auCou !== 'yamabushi' || !dosPorte ? null : dosPorte === pieces.mino ? ['mino', pieces.mino] : cape && dosPorte === cape.objet ? ['cormoran', cape.haut] : capeL && dosPorte === capeL.objet ? ['loup', capeL.haut] : null;
    // (l'écharpe : sur le col du mino ou d'une cape, son tour de cou s'élargit)
    const surCape = auCou === 'echarpe' && !!dosPorte && (dosPorte === pieces.mino || dosPorte === cape?.objet || dosPorte === capeL?.objet);
    const k = auCou === 'yamabushi' || BUSTES[habitCourant] ? habitCourant : 'habit-defaut', cle = `${auCou}:${k}${surDos ? ':' + surDos[0] : ''}${surCape ? ':cape' : ''}`;
    if (!colliers[cle]) {
      if (auCou === 'yamabushi') {
        const h = habits[k], geos = [...(h ? [h.meshes[0], ...(h.garde.includes('bas') ? [mBas] : [])] : [mHaut, mBas]), ...(surDos ? [surDos[1]] : [])].map((m) => m.children[0].geometry);
        // (ses habits sont encore des coquilles vides, chantier.js : l'étole se couche dessus dès qu'ils arrivent)
        if (geos.some((g) => g.userData.vide)) { ctx.apres(majCollier); return; }
        const a = atelier(), arriere = fille ? null : atelier();
        etoleYamabushi(THREE, a, { devant: reliefBuste(geos, 1), dos: arriere ? reliefBuste(geos, -1) : null, arriere });
        colliers[cle] = maillage(a.fin(0, false));
        if (arriere) { dosEtoles[cle] = maillage(arriere.fin(0, false)); corps.add(dosEtoles[cle]); }
      } else if (auCou === 'echarpe') colliers[cle] = maillage(echarpeNoel(THREE, atelier(), BUSTES[k], surCape ? 0.05 : 0).fin(0, false));
      else colliers[cle] = maillage(collierMagatama(THREE, atelier(), BUSTES[k]).fin(0, false));
      corps.add(colliers[cle]);
    }
    colliers[cle].visible = true;
    // (les pompons du dos de l'étole, quand rien ne les couvre : le sac, le mino, les ailes)
    if (dosEtoles[cle]) dosEtoles[cle].visible = !sacGarde && !dosPorte;
  };
  // le sac à dos : la tenue le garde ou non (garde : 'sac'), et le mino le cache (sur le dos, à sa place) ; et le dos de
  // l'étole avec lui (majCollier)
  let sacGarde = true, dosPorte = null;
  /** A-t-on sur le dos une chose épaisse, tenue par des bretelles (le sac de cadeaux, le petit épouvantail de Nagoro) ? */
  const dosEncombre = () => !!dosPorte && (dosPorte === pieces.hotte || dosPorte === pieces.kakashi || dosPorte === pieces.carquois);
  // la capuche de la cape du loup : levée sans chapeau (tête nue), couchée dans le dos sinon, ou avec le masque de renard, posé sur le côté de la tête (il sortait à moitié de la fourrure) ;
  // levée, elle cache les épis du garçon et rentre les couettes de la fille
  let teteId = 'defaut', yeuxId = 'aucune';
  const majCapuche = () => {
    const portee = capeL && dosPorte === capeL.objet, levee = portee && teteId === 'nue' && yeuxId !== 'masque' && yeuxId !== 'tengu';
    if (capeL) { capeL.dos.visible = portee && !levee; capeL.tete.visible = !!levee; }
    if (dessus) dessus.visible = teteId !== 'defaut' && teteId !== 'kabuto' && teteId !== 'heron' && teteId !== 'bonnetNoel' && !levee;
    if (couettes) couettes.visible = !levee;
  };
  // (les bretelles du sac de cadeaux et du petit épouvantail, la sangle du carquois : sur le buste de ce qu'on porte, comme le collier ; une par buste, faite la première fois)
  const sangles = {};
  const majSangles = () => {
    for (const m of Object.values(sangles)) m.visible = false;
    if (!dosEncombre()) return;
    const b = BUSTES[habitCourant] ? habitCourant : 'habit-defaut', seule = dosPorte === pieces.carquois, k = seule ? `${b}-carquois` : b;
    if (!sangles[k]) { sangles[k] = maillage((seule ? sangleCarquois : sanglesHotte)(THREE, atelier(), BUSTES[b]).fin(0, false)); corps.add(sangles[k]); }
    sangles[k].visible = true;
  };
  const majSac = () => { mSac.visible = sacGarde && !dosPorte; majSangles(); majCollier(); };
  // les épaulières de l'armure : sous le mino ou une cape, elles ressortaient à travers (2026-11-02) ; les ailes, elles, ne les couvrent pas
  const majEpaulieres = () => { for (const m of habitPorte?.epaulieres ?? []) m.visible = !dosPorte || dosPorte === ailes?.objet || dosEncombre(); };
  /** Mettre la tenue id (HABITS ; 'habit-defaut' ou inconnue : les habits de tous les jours). */
  function habiller(id) {
    if (habitPorte) for (const m of [...habitPorte.meshes, ...habitPorte.retrousses]) m.visible = false;
    const f = HABITS[id];
    // (le collier suit, dans majSac : une fois les morceaux de la tenue faits, l'étole se couche sur eux)
    habitCourant = f ? id : 'habit-defaut';
    if (!f) {
      mHaut.visible = mBas.visible = true;
      majFoulard();
      sacGarde = true;
      majSac();
      for (const m of [...brasBase, ...jambesBase]) m.visible = true;
      habitPorte = null;
      long = false;
      return;
    }
    if (!habits[id]) {
      const d = f(), meshes = [maillage(d.haut.fin(0, false))];
      corps.add(meshes[0]);
      if (d.bras) bras.forEach((br, i) => meshes.push(surMembre(br, d.bras(i ? 1 : -1).fin(0, false))));
      if (d.jambes) jambes.forEach((j, i) => meshes.push(surMembre(j, d.jambes(i ? 1 : -1).fin(0, false))));
      const epaulieres = d.epaulieres ? bras.map((br, i) => { const m = maillage(d.epaulieres(i ? 1 : -1).fin(0, false)); br.add(m); meshes.push(m); return m; }) : [];
      // (les manches retroussées, pour jouer du shamisen : à la place des manches, le temps qu'on le tient ; animer)
      const retrousses = d.brasRetrousses ? bras.map((br, i) => { const m = surMembre(br, d.brasRetrousses(i ? 1 : -1).fin(0, false)); m.visible = false; return m; }) : [];
      let pans = null;
      if (D && d.jupe) {
        pans = creerJupe(THREE, pivot(ctx, 0, 0.55, 0), { z0: 0.19, pente: 0.146, bas: 0.44, r: 0.062, pli: 0.24 });
        const m = ctx.maillagePliant(d.jupe().fin(0, false), pans).children[0];
        pans.haut.add(m); corps.add(pans.haut); meshes.push(m);
      }
      habits[id] = { meshes, pans, epaulieres, retrousses, manches: d.bras ? meshes.slice(1, 3) : [], garde: d.garde || [], bras: !!d.bras, jambes: !!d.jambes, long: !!d.long };
    }
    const h = habits[id];
    for (const m of h.meshes) m.visible = true;
    mHaut.visible = false;
    majFoulard();
    mBas.visible = h.garde.includes('bas');
    sacGarde = h.garde.includes('sac');
    majSac();
    for (const m of brasBase) m.visible = !h.bras;
    for (const m of jambesBase) m.visible = !h.jambes;
    long = h.long;
    habitPorte = h;
    majEpaulieres();
  }

  // ---- La danse des fêtes (bon-odori), réglée sur l'air de la fête (musique.js : 112 battements par minute). Des
  // poses clés [temps, bras droit [rx, rz], bras gauche [rx, rz], tour du corps, penché, jambe droite, jambe gauche] ;
  // entre deux, le mouvement est adouci. Quatre mesures : creuser et lancer (comme les mineurs du Tankō-bushi), deux
  // claps et un tour sur soi, le balancement les bras en l'air, les mains qui ondulent et un saut.
  // (les bras levés s'écartent en V : avec cette grosse tête, un bras levé tout droit y entrait, 2026-10-23)
  const DANSE = [
    [0, [-2.25, -1.2], [0.15, 0.25], 0.28, 0, -0.28, 0.05], [1, [-2.4, -1.3], [0.05, 0.2], 0.3, 0, -0.1, 0],
    [2, [0.15, -0.25], [-2.25, 1.2], -0.28, 0, 0.05, -0.28], [3, [0.05, -0.2], [-2.4, 1.3], -0.3, 0, 0, -0.1],
    [4, [-1.35, 0.42], [-1.35, -0.42], 0, 0, 0, 0], [4.5, [-1.2, -0.35], [-1.2, 0.35], 0, 0, 0.1, 0.1],
    [5, [-1.35, 0.42], [-1.35, -0.42], 0, 0, 0, 0], [5.5, [-0.4, -1.3], [-0.4, 1.3], 0, 0, 0, 0],
    [7.5, [-0.4, -1.3], [-0.4, 1.3], 0, 0, 0, 0],
    [8, [-2.35, -1.3], [0.35, 0.65], 0, -0.13, 0.15, -0.05], [9, [0.35, -0.65], [-2.35, 1.3], 0, 0.13, -0.05, 0.15],
    [10, [-2.35, -1.3], [0.35, 0.65], 0, -0.13, 0.15, -0.05], [11, [0.35, -0.65], [-2.35, 1.3], 0, 0.13, -0.05, 0.15],
    [12, [-1.55, -0.15], [-1.55, 0.15], 0.2, 0, -0.15, 0.1], [13, [-1.55, -0.15], [-1.55, 0.15], -0.2, 0, 0.1, -0.15],
    [14, [0.3, -2.08], [0.3, 2.08], 0, 0, -0.25, -0.25], [15, [-0.6, -0.2], [-0.6, 0.2], 0, 0, 0, 0], [16, [-2.25, -1.2], [0.15, 0.25], 0.28, 0, -0.28, 0.05],
  ];
  const lisseDanse = (t) => t * t * (3 - 2 * t);
  function poseDanse(b) {
    const u = ((b % 16) + 16) % 16;
    let k = 0;
    while (k < DANSE.length - 2 && DANSE[k + 1][0] <= u) k++;
    const A = DANSE[k], B = DANSE[k + 1], f = lisseDanse(Math.min(1, (u - A[0]) / (B[0] - A[0])));
    const m = (i, j) => (j === undefined ? A[i] + (B[i] - A[i]) * f : A[i][j] + (B[i][j] - A[i][j]) * f);
    bras[0].rotation.x = m(1, 0); bras[0].rotation.z = m(1, 1);
    bras[1].rotation.x = m(2, 0); bras[1].rotation.z = m(2, 1);
    // (les mains qui ondulent : les poignets n'existent pas, les bras se balancent vite)
    if (u >= 12 && u < 14) { const o = Math.sin(b * PI * 2) * 0.35; bras[0].rotation.z += o; bras[1].rotation.z += o; }
    corps.rotation.y = m(3);
    danseur.rotation.z = m(4);
    jambes[0].rotation.x = m(5);
    jambes[1].rotation.x = m(6);
    // un tour sur soi (temps 5,5 à 7,5) ; un petit rebond à chaque temps ; le saut du temps 14
    danseur.rotation.y = u >= 5.5 && u < 7.5 ? lisseDanse((u - 5.5) / 2) * 2 * PI : 0;
    danseur.position.y = 0.035 * Math.abs(Math.sin(PI * b)) + (u >= 13.6 && u < 14.6 ? 0.16 * Math.sin(PI * (u - 13.6)) : 0);
    tete.rotation.z = -m(4) * 1.5 + Math.sin(PI * b) * 0.05;
    tete.rotation.x = -0.08;
  }

  // ---- Les gestes : les poses de l'appareil photo, creuser (le trésor d'Aogashima), poser une offrande
  /** Le geste g au temps t (secondes depuis qu'il a commencé). */
  function poseGeste(g, t) {
    const B = bras[0], G = bras[1];
    // (les bras levés s'écartent en V, à côté de la tête : levés tout droit, ils entraient dedans, 2026-10-23 ;
    // le cœur se fait des deux mains devant la poitrine)
    if (g === 'victoire') {
      // le bras droit levé (« Ouais ! »), le poing qui bat, la tête penchée, l'autre main sur la hanche
      B.rotation.x = 0.3; B.rotation.z = -2.04 - 0.07 * Math.sin(t * 6);
      G.rotation.x = 0.1; G.rotation.z = 0.75;
      tete.rotation.z = -0.12; danseur.rotation.z = 0.04;
    } else if (g === 'saut') {
      const s = Math.max(0, Math.sin(t * PI * 1.6));
      danseur.position.y = 0.3 * s;
      B.rotation.x = G.rotation.x = -0.3 + 0.6 * s; B.rotation.z = -0.12 - 1.98 * s; G.rotation.z = 0.12 + 1.98 * s;
      jambes[0].rotation.x = jambes[1].rotation.x = 0.35 * s;
    } else if (g === 'salut') {
      // une grande révérence
      corps.rotation.x = 0.62; tete.rotation.x = 0.25;
      B.rotation.x = G.rotation.x = 0.15; B.rotation.z = -0.05; G.rotation.z = 0.05;
    } else if (g === 'coeur') {
      // les deux mains qui se rejoignent devant la poitrine : un cœur ; la tête penchée de côté
      B.rotation.x = G.rotation.x = -1.05; B.rotation.z = 0.74; G.rotation.z = -0.74;
      tete.rotation.z = 0.16 + 0.04 * Math.sin(t * 2);
    } else if (g === 'coucou') {
      // la main levée de côté, qui fait au revoir
      B.rotation.x = -0.45; B.rotation.z = -2.0 + 0.2 * Math.sin(t * 9);
      G.rotation.x = 0; tete.rotation.z = -0.1;
    } else if (g === 'creuser') {
      // penché en avant, les mains qui grattent la terre l'une après l'autre
      corps.rotation.x = 0.62; corps.position.y = -0.06; tete.rotation.x = 0.35;
      B.rotation.x = -0.75 - 0.55 * Math.sin(t * 7); G.rotation.x = -0.75 - 0.55 * Math.sin(t * 7 + PI);
      B.rotation.z = -0.05; G.rotation.z = 0.05;
      jambes[0].rotation.x = -0.25; jambes[1].rotation.x = 0.25;
    } else if (g === 'prier') {
      // au sanctuaire : deux saluts profonds, deux battements de mains, un dernier salut (comme on prie au Japon) ;
      // ensuite, les mains jointes
      const s1 = [[0, 0.9], [1.0, 0.9], [3.3, 1.0]].reduce((v, [d, l]) => v + Math.sin(Math.min(1, Math.max(0, (t - d) / l)) * PI), 0);
      corps.rotation.x = 0.55 * s1; tete.rotation.x = 0.2 * s1;
      const mains = lisseDanse(Math.min(1, Math.max(0, (t - 1.85) / 0.2))), clap = (t > 2.15 && t < 2.32) || (t > 2.62 && t < 2.79) ? 1 : 0;
      B.rotation.x = G.rotation.x = -1.1 * mains;
      B.rotation.z = (0.42 + 0.32 * (t > 3.2 ? 1 : clap)) * mains - 0.05 * (1 - mains);
      G.rotation.z = -B.rotation.z;
    } else if (g === 'washi') {
      // faire une feuille de papier : le cadre (sukigeta) tenu des deux mains au-dessus de la cuve, qu'on balance
      // d'avant en arrière pour étaler les fibres
      const o = Math.sin(t * 5.2);
      corps.rotation.x = 0.34 + 0.05 * o; tete.rotation.x = 0.3;
      B.rotation.x = G.rotation.x = -1.0 - 0.2 * o; B.rotation.z = 0.3; G.rotation.z = -0.3;
    } else if (g === 'kokiriko') {
      // la danse de la kokiriko : les bras qui montent et descendent devant soi (comme la sasara qu'on fait claquer),
      // un pas de côté, le corps qui tourne un peu (environ 100 battements par minute)
      const b = t * (100 / 60) * PI, s = 0.5 + 0.5 * Math.sin(b), d = Math.sin(b / 2);
      B.rotation.x = G.rotation.x = -0.7 - 1.05 * s; B.rotation.z = 0.28; G.rotation.z = -0.28;
      danseur.rotation.y = 0.32 * d;
      jambes[0].rotation.x = 0.28 * Math.max(0, d); jambes[1].rotation.x = 0.28 * Math.max(0, -d);
      danseur.position.y = 0.03 * Math.abs(Math.sin(b));
      tete.rotation.z = 0.07 * d;
    } else if (g === 'planche') {
      // debout sur la planche de sable (Tottori) : les genoux pliés, le corps de côté, les bras écartés pour tenir l'équilibre
      const o = Math.sin(t * 2.1);
      B.rotation.x = -0.25 + 0.08 * o; G.rotation.x = -0.25 - 0.08 * o; B.rotation.z = -1.05 + 0.1 * o; G.rotation.z = 1.05 + 0.1 * o;
      jambes[0].rotation.x = -0.35; jambes[1].rotation.x = 0.28;
      corps.rotation.x = 0.1; tete.rotation.x = -0.06; danseur.position.y = -0.05 + 0.012 * o;
    } else if (g === 'grimper') {
      // monter à une échelle : les mains l'une au-dessus de l'autre, devant le visage (pas dedans : la tête est
      // grosse), les genoux qui montent tour à tour
      const o = Math.sin(t * 7.5);
      B.rotation.x = -1.75 - 0.22 * o; G.rotation.x = -1.75 + 0.22 * o; B.rotation.z = 0.32; G.rotation.z = -0.32;
      jambes[0].rotation.x = -0.55 * Math.max(0, o); jambes[1].rotation.x = -0.55 * Math.max(0, -o);
      corps.rotation.x = -0.06; tete.rotation.x = -0.12;
    } else if (g === 'offrir') {
      // se pencher et poser quelque chose devant soi, des deux mains
      const s = Math.sin(Math.min(1, t / 1.2) * PI);
      corps.rotation.x = 0.55 * s; tete.rotation.x = 0.3 * s;
      B.rotation.x = G.rotation.x = -1.05 * s; B.rotation.z = 0.1; G.rotation.z = -0.1;
    } else if (g === 'boire') {
      // boire à petites gorgées (le thé de Tsubosaka, 2026-11-10) : les deux mains montent la tasse (tenir) jusqu'à la bouche, la tête se penche un peu en
      // arrière le temps des gorgées, puis tout redescend
      const m = lisseDanse(Math.min(1, t / 0.7)) * (t < 2.4 ? 1 : Math.max(0, 1 - (t - 2.4) / 0.5));
      B.rotation.x = G.rotation.x = -0.55 - 1.35 * m; B.rotation.z = 0.5 * m; G.rotation.z = -0.5 * m;
      tete.rotation.x = -0.14 * m * (t > 0.9 && t < 2.3 ? 1 + 0.4 * Math.sin((t - 0.9) * 6) : 1);
    } else if (g === 'baguettes') {
      // attraper des nouilles au vol (Takachiho) : le bol dans la main gauche, la droite plonge ses baguettes dans le
      // bambou, puis remonte
      const u = Math.min(1, t / 0.35), plonge = Math.sin(u * PI);
      B.rotation.x = -1.0 - 0.5 * plonge; B.rotation.z = 0.3 + 0.12 * plonge;
      G.rotation.x = -0.85; G.rotation.z = -0.32;
      corps.rotation.x = 0.06 + 0.2 * plonge; tete.rotation.x = 0.18 + 0.1 * plonge;
    }
  }

  let phase = 0, salut = 0, foulee = 0, assis = false, auSol = false, danse = false, tDanse = 0, geste = null, tGeste = 0, rame = null, poignees = null, enMain = null, enMainLeve = false;
  // ---- Le style doux : les mêmes états (marcher, tenir, jouer, s'asseoir, ramer, danser, faire un geste), avec des genoux et des coudes,
  // des pieds qui ne glissent pas (creerMarcheur) et un fondu d'une pose à la suivante
  let objetPris = null, optionsGeste = {}, finGeste = null;
  const marcheur = D ? creerMarcheur() : null, K = D ? creerPosture(THREE, { danseur, corps, jambes, bras, tete, membres }) : null;
  const fondu = D ? creerFondu(THREE, [danseur, corps, tete, ...jambes, ...bras, ...membres.jambes.flatMap((m) => [m.bas, m.bout]), ...membres.bras.flatMap((m) => [m.bas, m.bout])]) : null;
  // (où il regarde, au repos : il tourne la tête de temps en temps, jamais au même rythme)
  const regard = { x: 0, y: 0, vx: 0, vy: 0, attente: 2 };
  let rafaleVue = 0, versCuriosite = 0, etire = false;
  const humeur = figure && creerHumeur(figure), yeuxVers = [0, 0], etatVisage = {};
  const mainChapeau = new THREE.Vector3(fille ? 0.335 : 0.29, fille ? 1.125 : 1.15, fille ? 0.09 : 0.13), brasTendu = { haut: null, bas: null, l1: 0, l2: 0 }; // (dans le repère du buste : le bord du chapeau de paille, la visière)
  function animerDoux(dt, vitesse, temps, o) {
    const fete = danse || geste === 'saut' || geste === 'victoire', B = bras[0], G = bras[1];
    fondu.avant(assis ? `assis${rame !== null ? ':rame' : ''}${aCheval ? ':cheval' : ''}${geste ? ':' + geste : ''}` : danse ? 'danse' : geste ? `geste:${geste}` : 'debout', assis || danse ? 0.28 : 0.2);
    figure.geste(null);
    animerAiles(dt, vitesse, fete);
    animerCape(dt, vitesse, fete, o.vent ? Math.hypot(o.vent[0], o.vent[1]) : 0);
    animerQueue(dt, vitesse);
    K.remise();
    const m = marcheur.avancer(dt, assis || danse || geste ? 0 : vitesse, { cap: o.cap, long, sol: assis || danse || geste ? null : o.sol, lourd: o.lourd });
    const elan = m.elan, calme = 1 - elan, deux = Math.sin(4 * PI * m.phase), pose = m.pose < 0 ? 0 : m.pose ? 1 : -1;
    K.marcher(m);
    // au repos : il respire, passe son poids d'un pied sur l'autre
    const respire = Math.sin(temps * 2.1), poids = Math.sin(temps * 0.43) * calme;
    if (calme > 0) {
      // (les épaules suivent un peu la tête quand il regarde ailleurs)
      K.buste(m.penche + 0.012 * respire * calme, m.roulis, m.torsion + 0.24 * regard.y, m.bassin + (0.004 * respire - 0.006) * calme);
      B.rotation.z -= 0.025 * respire * calme; G.rotation.z += 0.025 * respire * calme;
    }
    if (elan < 0.02 && (assis || danse || geste)) K.planter([0.012], [-0.006]);
    const penche = K.poids(dt, temps, elan < 0.02 && !assis && !danse && !geste);
    if ((regard.attente -= dt) <= 0) {
      const loin = Math.random() < 0.6;
      regard.vy = loin ? (Math.random() - 0.5) * 0.9 : 0;
      regard.vx = loin ? (Math.random() - 0.55) * 0.22 : 0;
      regard.attente = loin ? 0.9 + Math.random() * 1.8 : 1.6 + Math.random() * 3.6;
    }
    regard.y = amorti(regard.y, regard.vy * calme, 6, dt);
    regard.x = amorti(regard.x, regard.vx * calme, 6, dt);
    salut = Math.max(0, salut - dt * 0.9);
    const courbe = Math.sin(Math.min(1, salut) * PI) * 0.5;
    if (courbe) { K.buste(corps.rotation.x + courbe, corps.rotation.z, corps.rotation.y); }
    // la tête : elle reste droite quand le buste se penche, elle suit le virage, elle rebondit d'un rien
    tete.rotation.set(-m.penche * 0.72 + 0.03 * deux * elan * (0.5 + 0.5 * m.course) + regard.x + courbe * 0.3, regard.y - m.torsion * 0.8 + Math.max(-0.35, Math.min(0.35, m.virage * 0.07)), -m.roulis * 0.6 + penche);

    // ce qu'il tient à la main droite : le bras tendu (l'objet est réglé pour lui), le coude droit
    const libre = !danse && !geste && rame === null, ombrelleEnMain = ombrellePortee && !ombrelleRangee && libre, tendre = (x, z) => { B.rotation.x = x; B.rotation.z = z; K.coude(0, 0); };
    if (ombrelle) ombrelle.objet.visible = ombrelleEnMain;
    const leverOmbrelle = () => tendre(BRAS_OMBRELLE - corps.rotation.x * 0.8 + deux * 0.025 * elan, 0.04);
    if (ombrelleEnMain) {
      leverOmbrelle();
      ombrelle.tourne.rotation.y += dt * (0.25 + 0.5 * elan);
      ombrelle.gr.rotation.x = deux * 0.02 * elan;
      ombrelle.gr.rotation.z = Math.cos(4 * PI * m.phase - 0.6) * 0.02 * elan;
    }
    if (enMain && enMainLeve && libre && !ombrelleEnMain) tendre(-1.25 - corps.rotation.x * 0.6 + deux * 0.03 * elan, 0.04);
    const shamisenEnMain = shamisenPorte && libre && !assis;
    if (habitPorte?.retrousses.length) {
      for (const q of habitPorte.retrousses) q.visible = shamisenEnMain;
      for (const q of habitPorte.manches) q.visible = !shamisenEnMain;
    }
    if (shamisen) {
      shamisen.objet.visible = shamisen.plectre.visible = shamisenEnMain;
      immobile = elan < 0.04 && shamisenPermis ? immobile + dt : 0;
      jeuShamisen = Math.max(0, Math.min(1, jeuShamisen + (shamisenEnMain && immobile > 2.2 ? dt * 2.5 : -dt * 4)));
      if (shamisenEnMain) {
        let leve = 0.035;
        if (jeuShamisen > 0.5) {
          if (!shamisen.enJeu) { shamisen.enJeu = true; tempsNote = 0.1; }
          tempsNote += dt;
          if (tempsNote >= AIR_SHAMISEN[iNote % AIR_SHAMISEN.length][1] * 0.3) { tempsNote = 0; iNote++; noteIdx = AIR_SHAMISEN[iNote % AIR_SHAMISEN.length][0]; noteCompte++; coupPlectre = 1; }
          const reste = AIR_SHAMISEN[iNote % AIR_SHAMISEN.length][1] * 0.3 - tempsNote, f = Math.max(0, Math.min(1, tempsNote / 0.09, reste / 0.08));
          leve *= f * f * (3 - 2 * f);
        } else shamisen.enJeu = false;
        coupPlectre = Math.max(0, coupPlectre - dt * 6);
        // (les épaules un peu en avant ; la main va à son point, le coude plie)
        for (const br of bras) { br.position.z = JEU_SHAMISEN.epaules; br.position.x += Math.sign(br.position.x) * JEU_SHAMISEN.ecart; }
        amenerMain(membres.bras[1], shamisen.prise);
        shamisen.plectre.position.copy(shamisen.main).addScaledVector(shamisen.leve, leve);
        amenerMain(membres.bras[0], shamisen.plectre.position);
        if (jeuShamisen > 0) {
          tete.rotation.x += jeuShamisen * (0.04 + 0.03 * coupPlectre);
          tete.rotation.y = tete.rotation.y * (1 - jeuShamisen) - 0.08 * jeuShamisen;
        }
      }
    }
    const lanterneEnMain = lanternePortee && !ombrelleRangee && libre && !enMain;
    if (lanterne) lanterne.objet.visible = lanterneEnMain;
    const tenirLanterne = () => {
      tendre(BRAS_LANTERNE - corps.rotation.x * 0.8 + deux * 0.025 * elan, -0.1);
      lanterne.pivot.rotation.set(-(B.rotation.x + corps.rotation.x) + Math.sin(2 * PI * m.phase) * 0.14 * elan + Math.sin(temps * 1.3) * 0.03 * calme, 0, -B.rotation.z + Math.cos(2 * PI * m.phase) * 0.05 * elan, 'ZXY');
    };
    if (lanterneEnMain) tenirLanterne();

    if (finGeste !== null && (tGeste >= finGeste || vitesse > 0.35)) { geste = null; finGeste = null; if (objetPris) { danseur.remove(objetPris); objetPris = null; } }
    let rendu = pose;
    if (assis) {
      rendu = 0;
      K.asseoir(0.07 * Math.sin(temps * 1.7) * Math.max(0, Math.sin(temps * 0.31)));
      if (courbe) K.buste(courbe, 0, 0, 0.02);
      // (à même le sol, sur une natte ou une nappe : les jambes allongées devant lui, un peu écartées)
      if (auSol) for (let i = 0; i < 2; i++) { jambes[i].rotation.x = -1.5; jambes[i].rotation.z = (i ? 1 : -1) * 0.2; K.genou(i, 0.1); K.pied(i, 0.12); }
      if (aCheval) {
        for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; jambes[i].rotation.x = -0.62; jambes[i].rotation.z = s * 0.92; K.genou(i, 0.55); bras[i].rotation.x = -0.82; bras[i].rotation.z = -s * 0.2; K.coude(i, -0.3); }
      }
      if (ombrelleEnMain) leverOmbrelle();
      if (lanterneEnMain) tenirLanterne();
      // (dans la barque aussi : il lâche les rames le temps de lever sa trouvaille)
      if (rame !== null && !GESTES[geste]?.assis) {
        // (o = −1 : l'attaque, les bras tendus, les genoux pliés ; o = 1 : la fin du coup, les coudes tirés en arrière, les jambes qui poussent)
        const c = Math.sin(rame), tire = 0.5 + 0.5 * c;
        if (poignees) K.ramer(c, poignees);
        else K.buste(0.06 - 0.24 * c, 0, 0, 0.02);
        for (let i = 0; i < 2 && !poignees; i++) { const s = i ? 1 : -1; bras[i].rotation.x = -1.35 + 0.65 * tire; bras[i].rotation.z = -s * 0.42; K.coude(i, -0.12 - 0.3 * tire); jambes[i].rotation.x = -1.32 + 0.12 * c; K.genou(i, 0.75 - 0.35 * c); }
        tete.rotation.set(0.1 * Math.sin(rame - 0.5), 0, 0);
      } else if (geste) {
        tGeste += dt;
        const j = [0, 1].map((i) => [jambes[i].rotation.x, membres.jambes[i].bas.rotation.x]);
        for (let i = 0; i < 2; i++) K.coude(i, -0.1);
        // (manger, brandir, se recueillir : le même geste, assis ; les jambes ne bougent pas)
        if (GESTES[geste]?.assis) { Object.assign(optionsGeste, { objet: objetPris, visage, machoire, assis: true }); GESTES[geste].poser(K, tGeste, optionsGeste); } else {
          poseGeste(geste, tGeste);
          j.forEach(([h, g], i) => { jambes[i].rotation.x = h; K.genou(i, g); });
          tete.rotation.y = 0;
        }
      }
    } else if (danse) {
      rendu = 0;
      tDanse += dt * (112 / 60);
      K.remise();
      for (let i = 0; i < 2; i++) K.coude(i, -0.28);
      poseDanse(tDanse);
      for (let i = 0; i < 2; i++) K.genou(i, 0.12 + Math.abs(jambes[i].rotation.x) * 1.3);
      tete.rotation.y = 0;
    } else if (geste) {
      rendu = 0;
      tGeste += dt;
      K.remise();
      const g = GESTES[geste];
      if (g) {
        Object.assign(optionsGeste, { objet: objetPris, visage, machoire, assis: false });
        g.poser(K, tGeste, optionsGeste);
      } else {
        for (let i = 0; i < 2; i++) K.coude(i, -0.12);
        poseGeste(geste, tGeste);
        for (let i = 0; i < 2; i++) K.genou(i, Math.max(0, Math.abs(jambes[i].rotation.x) * 1.5 - 0.1));
        tete.rotation.y = 0;
      }
    }
    // (le temps vivant : vie.js) une bourrasque : la tête se baisse et se tourne un peu, les yeux se plissent, une main tient le chapeau si elle est libre ;
    // quelque chose de drôle sur l'eau : il regarde, il sourit
    rafaleVue = amorti(rafaleVue, o.vent && libre && !assis ? Math.max(0, Math.min(1, (Math.hypot(o.vent[0], o.vent[1]) - 0.8) / 0.35)) : 0, 5, dt);
    versCuriosite = amorti(versCuriosite, o.regard == null || geste || danse || assis ? 0 : Math.max(-1.05, Math.min(1.05, o.regard)) * calme, 6, dt);
    if (Math.abs(versCuriosite) > 0.01) tete.rotation.y += versCuriosite - regard.y * Math.min(1, Math.abs(versCuriosite) * 3);
    if (rafaleVue > 0.01) {
      tete.rotation.x += 0.16 * rafaleVue;
      tete.rotation.z += 0.1 * rafaleVue * Math.sign(o.vent?.[1] || 1);
      if (coiffe.visible && !shamisenEnMain && !enMain) {
        const a = G.rotation.x, z = G.rotation.z;
        // (le bras est court et le bord du chapeau est haut : il s'étire un peu, comme dans un dessin animé, le temps du geste)
        const k = Math.min(1, rafaleVue * 1.6), M1 = membres.bras[1], long = Math.min(1.36, Math.max(1, mainChapeau.distanceTo(G.position) / (M1.l1 + M1.l2 + 0.03)));
        amenerMain(Object.assign(brasTendu, { haut: M1.haut, bas: M1.bas, l1: M1.l1 * long, l2: M1.l2 * long }), mainChapeau, 0.04 * long);
        G.scale.y = 1 + (long - 1) * k; etire = true;
        G.rotation.x = a + (G.rotation.x - a) * k; G.rotation.z = z + (G.rotation.z - z) * k;
      }
    } else if (etire) { G.scale.y = 1; etire = false; }
    // son visage (expressions.js) : les yeux partent avant la tête vers ce qu'il regarde ; ils suivent les lignes qu'il lit
    const curieux = o.regard == null || geste || danse || assis ? null : o.regard, haut = GESTES[geste] && !GESTES[geste].assis ? -(optionsGeste.vise ?? 0) * 1.2 : -regard.vx * 3 * calme;
    yeuxVers[0] = geste === 'lire' ? 0.8 * Math.sin(tGeste * 3.4) : o.objectif != null ? o.objectif * 1.1 : curieux === null ? (regard.vy - regard.y) * 2.4 * calme + regard.vy * 0.5 * calme : (curieux - versCuriosite) * 1.6 + curieux * 0.45;
    yeuxVers[1] = haut;
    humeur(dt, Object.assign(etatVisage, { vitesse, assis, cheval: aCheval, danse, tDanse, geste, tGeste, rame, lourd: o.lourd, rafale: rafaleVue, sourire: o.sourire, yeux: yeuxVers, air: o.air }));
    fondu.apres(dt);
    // ce qui suit en retard : les couettes, la jupe
    const vent = m.vitesse / 6.6;
    if (brins) {
      for (const b of brins) {
        b.g.rotation.x = b.avant.maj(dt, (o.vent ? 0.75 * o.vent[0] : 0) + 0.95 * vent * vent + 0.12 * vent + corps.rotation.x * 0.3 - tete.rotation.x * 0.5 + 0.22 * deux * elan * (0.4 + 0.6 * m.course) + 0.012 * m.acceleration);
        b.g.rotation.z = b.cote.maj(dt, (o.vent ? 0.55 * o.vent[1] : 0) + b.s * (0.05 + 0.2 * vent) + m.virage * 0.05 + 0.02 * poids);
      }
    }
    if (mSac.visible) {
      // (autour des épaules, à 0,8 m : les bretelles glissent sur la poitrine, sans y entrer)
      const a = rSac[0].maj(dt, 0.05 * Math.sin(2 * PI * m.phase - 0.5) * elan * (0.45 + 0.55 * m.course) + 0.014 * m.virage), h = rSac[1].maj(dt, 0.005 * (1 + Math.sin(4 * PI * m.phase - 1.1)) * elan * (0.25 + 0.75 * m.course));
      mSac.rotation.z = a;
      mSac.position.set(0.8 * Math.sin(a), 0.8 * (1 - Math.cos(a)) + Math.max(-0.003, h), 0);
    }
    if (jupe && mBas.visible) {
      mBas.rotation.set(-corps.rotation.x * 0.45 + jupe.avant.maj(dt, (o.vent ? 0.1 * o.vent[0] : 0) + 0.1 * vent + 0.007 * m.acceleration), 0, -corps.rotation.z * 0.6 + jupe.cote.maj(dt, 0.035 * Math.sin(2 * PI * m.phase) * elan + m.virage * 0.015));
      for (let i = 0; i < 2; i++) jupe.pans.suivre(i, jambes[i].rotation.x, membres.jambes[i].bas.rotation.x, corps.rotation.x + mBas.rotation.x);
    }
    if (habitPorte?.pans) for (let i = 0; i < 2; i++) habitPorte.pans.suivre(i, jambes[i].rotation.x, membres.jambes[i].bas.rotation.x, corps.rotation.x, assis && aCheval ? jambes[i].rotation.z : 0);
    return rendu;
  }

  return {
    objet: racine,
    /** Porte-t-il l'ombrelle de Shan-shan ? (ses grelots, à chaque pas : balade.js, unPas) */
    get aOmbrelle() { return !!ombrelle?.objet.visible; },
    /** Tient-il la lanterne du calendrier de l'Avent ? Si oui, v reçoit la position de son papier dans le monde (sa lumière : balade.js). */
    lanterneMonde(v) { if (!lanterne?.objet.visible || !racine.visible) return false; lanterne.centre.getWorldPosition(v); return true; },
    /** Tient-il le shamisen de Sawaichi ? Où en est son air (compte : un de plus à chaque coup de plectre ; note : 0 à 5, de la plus grave) ? */
    get aShamisen() { return shamisenPorte; },
    get noteShamisen() { return { compte: noteCompte, note: noteIdx }; },
    /** On peut en jouer (oui : on se promène ; non : un dialogue, une scène) ; s'il le tient. */
    permettreShamisen(oui) { shamisenPermis = oui; },
    /** L'ombrelle rangée (oui : le temps d'un siège du télésiège, d'une descente en planche), ou de nouveau à la main ; s'il la porte. */
    rangerOmbrelle(oui) { ombrelleRangee = oui; },
    /** À califourchon (oui) : les jambes de part et d'autre du dos d'un chameau, les mains devant lui ; ou assis, comme sur un banc. */
    aCheval(oui) { aCheval = oui; if (!oui) jambes[0].rotation.z = jambes[1].rotation.z = 0; },
    /** Une petite courbette (on lui parle, il remercie…). */
    saluer() { salut = 1; },
    /**
     * Ramer (Takachiho, 2026-10-25) : assis dans la barque, tourné vers l'arrière comme les rameurs, les mains sur les deux
     * rames ; phase (radians) : où en est le coup de rame (les bras tendus vers l'avant à l'attaque, puis tirés vers la
     * poitrine, le corps qui se penche et se redresse) ; null : plus de rames.
     */
    ramer(p, mains = null) { rame = p; poignees = mains; },
    /** Assis sur un banc (oui) ou debout : les jambes tendues devant (la racine posée à la hauteur du siège moins ASSIS). */
    /** Assis (oui), ou à même le sol, les jambes allongées (parTerre). */
    asseoir(oui, parTerre = false) { assis = oui; auSol = !!oui && parTerre; },
    /** La danse des fêtes (oui), ou plus ; t0 : où en est la musique (en battements), pour danser en mesure. */
    danser(oui, t0 = 0) { danse = oui; tDanse = t0; },
    /** Un geste ('victoire', 'saut', 'salut', 'coeur', 'coucou', 'creuser', 'offrir', 'prier', 'washi', 'kokiriko', 'grimper', 'baguettes', 'boire'), ou null. */
    geste(g) { if (g !== geste) tGeste = 0; geste = g; finGeste = null; if (D && !g && objetPris) this.prendre(null); },
    /** Laisser son geste aller au bout, puis revenir au repos ; il s'interrompt dès qu'on marche (le style doux ; l'autre : tout de suite). */
    finirGeste() { if (D && GESTES[geste]?.duree && !assis) finGeste = tGeste < GESTES[geste].duree ? GESTES[geste].duree : tGeste; else this.geste(null); },
    /** Tenir un objet (un Object3D, bâti autour de la main) dans la main droite, ou plus rien (null) : la tasse de thé de Tsubosaka, le temps du geste « boire ». Il suit la main. */
    // (o.leve : le bras reste levé tant qu'on le tient, en marchant aussi : une torche ; voir animer)
    tenir(objet, o = {}) { if (enMain && enMain !== objet) prise(0).remove(enMain); enMain = objet; enMainLeve = !!(objet && o.leve); if (objet) prise(0).add(objet); },
    /**
     * Porter la pièce id (tenues.js) à sa place ('tete', 'yeux', 'habit', 'dos', 'cou') : sur la tête, elle remplace la casquette ou
     * le chapeau ('defaut' : les remettre ; 'nue' : rien) ; 'aucune' : rien sur les yeux ; 'habit-defaut' : les habits de
     * tous les jours ; sur le dos, le sac ('sac') ou le mino. (Ce qu'on laisse sous ses pas et ce que porte le compagnon
     * ne sont pas sur le voyageur.)
     */
    porter(place, id) {
      if (place === 'habit') { habiller(id); return; }
      // à la main : rien, ou l'ombrelle de Shan-shan (Tottori) : le manche dans le poing (la main du bras droit, au bout de son pivot), la toile au-dessus de la tête ; elle tourne doucement, ses grelots se
      // balancent. (2026-11-03 : « elle est mal tenue dans la main… elle traverse son bras » : elle était posée sur l'avant-bras, à 20 cm de l'épaule, la main à 31 cm ; et « un objet tenu à la main », à
      // sa place à elle : une cape en même temps.) Le bras est levé dans animer ; rangée pendant un geste qui prend les deux mains
      if (place === 'main') {
        ombrellePortee = id === 'ombrelle';
        shamisenPorte = id === 'shamisen';
        lanternePortee = id === 'lanterne';
        // (la lanterne : la perche part du poing, le long du z du bras (un peu vers le dehors et le haut) ; la lanterne pend à son bout,
        // sur un pivot fixé au bras, qui défait la pente du bras et du buste à chaque image (animer) : elle pend droit)
        if (lanternePortee && !lanterne) {
          const o = lanterneChochin(THREE, atelier), objet = new THREE.Group(), perche = maillage(o.perche.fin(0, false)), pivotL = new THREE.Group(), centre = new THREE.Object3D();
          const dir = new THREE.Vector3(-0.08, 0.05, 1).normalize(), main = new THREE.Vector3(0, -0.312, 0);
          perche.position.copy(main);
          perche.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          pivotL.position.copy(main).addScaledVector(dir, LANTERNE.perche).add(new THREE.Vector3(0, 0.012, -0.03).applyQuaternion(perche.quaternion));
          pivotL.add(maillage(o.lanterne.fin(0, false)), centre);
          centre.position.y = LANTERNE.y;
          objet.add(perche, pivotL);
          prise(0).add(objet);
          lanterne = { objet, pivot: pivotL, centre };
        }
        if (lanterne) lanterne.objet.visible = lanternePortee;
        if (shamisenPorte && !shamisen) {
          // (l'instrument et le plectre : dans le repère du corps, placés à chaque image)
          const o = shamisenSawaichi(THREE, atelier), objet = maillage(o.instrument.fin(0, false)), plectre = maillage(o.plectre.fin(0, false));
          corps.add(objet, plectre);
          shamisen = { objet, plectre };
        }
        if (shamisenPorte) {
          // (la pose, JEU_SHAMISEN, préparée chaque fois qu'on le prend)
          const { objet, plectre } = shamisen;
          const J = JEU_SHAMISEN, Y = new THREE.Vector3(...J.manche).normalize(), Z = new THREE.Vector3(...J.peau), X = new THREE.Vector3();
          Z.addScaledVector(Y, -Z.dot(Y)).normalize();
          X.crossVectors(Y, Z);
          objet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
          objet.position.set(...J.centre).addScaledVector(Y, -SHAMISEN.yC);
          const enInstr = (x, y, z) => objet.position.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z);
          // le bord du plectre sur les cordes ; la main à la longueur du plectre de là, au-dessus du bord haut du corps ; le plectre, de la main
          // vers les cordes, son bord en travers d'elles
          const [px, py] = J.frappe, [hx, hy] = J.main, zc = SHAMISEN.e / 2 + 0.011;
          const frappe = enInstr(px, py, zc), main = enInstr(hx, hy, zc + Math.sqrt(Math.max(0, SHAMISEN.plectre ** 2 - (hx - px) ** 2 - (hy - py) ** 2)));
          // (le bord du plectre à plat sur les cordes : à angle droit du plectre et de la peau)
          const Yp = main.clone().sub(frappe).normalize(), Xp = new THREE.Vector3().crossVectors(Z, Yp).normalize();
          if (Xp.dot(X) < 0) Xp.negate();
          plectre.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xp, Yp, new THREE.Vector3().crossVectors(Xp, Yp)));
          // (le coup : la main et le plectre s'écartent des cordes, vers l'avant de la peau et un peu vers le manche)
          Object.assign(shamisen, { prise: enInstr(0, J.prise, 0), main, leve: Z.clone().addScaledVector(Y, 0.4).normalize() });
        }
        if (shamisen) shamisen.objet.visible = shamisen.plectre.visible = shamisenPorte;
        if (ombrellePortee && !ombrelle) {
          const o = ombrelleShanshan(THREE, atelier), objet = new THREE.Group(), tourne = new THREE.Group(), gr = maillage(o.grelots.fin(0, false));
          objet.add(maillage(o.manche.fin(0, false)), tourne);
          tourne.add(maillage(o.toile.fin(0, false)), gr);
          objet.position.set(0, -0.312, 0);
          // (l'axe, dans le repère du bras levé à BRAS_OMBRELLE : vers le haut, un peu en arrière et vers l'extérieur : il passe loin de la tête, et la toile la couvre)
          objet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.27, 0.34, 0.9).normalize());
          ombrelle = { objet, tourne, gr };
          prise(0).add(objet);
        }
        if (ombrelle) ombrelle.objet.visible = ombrellePortee;
        return;
      }
      // sur le dos : le sac de tous les jours ('sac'), ou le mino (la cape de paille de Gokayama), qui le cache
      if (place === 'dos') {
        if (dosPorte) dosPorte.visible = false;
        dosPorte = null;
        // (les pièces du dos, pour ce qui se pose dessus)
        if (id === 'mino') {
          if (!pieces.mino) { pieces.mino = maillage(capeMino(THREE, atelier()).fin(0, false)); corps.add(pieces.mino); }
          pieces.mino.visible = true;
          dosPorte = pieces.mino;
        }
        // le sac de cadeaux du Père Noël (le calendrier de l'Avent de la carte) ; ses bretelles : majSangles
        if (id === 'hotte') {
          if (!pieces.hotte) {
            const h = hotteNoel(THREE, atelier);
            pieces.hotte = new THREE.Group();
            pieces.hotte.add(maillage(h.sac.fin(0, false)), maillage(h.paquets.fin(0, false)));
            corps.add(pieces.hotte);
          }
          pieces.hotte.visible = true;
          dosPorte = pieces.hotte;
        }
        // le petit épouvantail (Nagoro) ; ses bretelles : majSangles
        if (id === 'kakashi') {
          if (!pieces.kakashi) { pieces.kakashi = maillage(kakashiDos(THREE, atelier).fin(0, false)); corps.add(pieces.kakashi); }
          pieces.kakashi.visible = true;
          dosPorte = pieces.kakashi;
        }
        // l'arc et le carquois de Hachiman (Isaniwa) ; sa sangle : majSangles
        if (id === 'carquois') {
          if (!pieces.carquois) { pieces.carquois = maillage(carquoisHachiman(THREE, atelier).fin(0, false)); corps.add(pieces.carquois); }
          pieces.carquois.visible = true;
          dosPorte = pieces.carquois;
        }
        // les ailes du phénix (le Pavillon d'or) : deux pivots entre les omoplates
        if (id === 'ailes') {
          if (!ailes) {
            const objet = new THREE.Group();
            const cotes = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.07, 0.76, -0.15); g.add(maillage(ailePhenix(s).fin(0, false))); objet.add(g); return g; });
            ailes = { objet, cotes };
            corps.add(objet);
            animerAiles(1, 0, false);
          }
          ailes.objet.visible = true;
          dosPorte = ailes.objet;
        }
        // la cape en plumes de cormoran (Udo) : le haut sur les épaules, l'ourlet en six morceaux, chacun sur son pivot
        if (id === 'cormoran') {
          if (!cape) {
            const objet = new THREE.Group(), c = capeCormoran(THREE, atelier), haut = maillage(c.haut.fin(0, false));
            objet.add(haut);
            const ourlet = c.ourlet.map((o) => { const g = pivot(ctx, ...o.pivot, maillage(o.a.fin(0, false))); objet.add(g); return { g, axe: new THREE.Vector3(...o.axe), t: o.t }; });
            cape = { objet, haut, ourlet };
            corps.add(objet);
          }
          cape.objet.visible = true;
          dosPorte = cape.objet;
        }
        // la cape du loup (Yakushima) : comme celle de plumes ; sa queue ; sa capuche (majCapuche)
        if (id === 'loup') {
          if (!capeL) {
            const objet = new THREE.Group(), c = capeLoup(THREE, atelier, { cy: CY, r: R }), haut = maillage(c.haut.fin(0, false));
            objet.add(haut);
            const ourlet = c.ourlet.map((o) => { const g = pivot(ctx, ...o.pivot, maillage(o.a.fin(0, false))); objet.add(g); return { g, axe: new THREE.Vector3(...o.axe), t: o.t }; });
            const dos = maillage(c.capucheDos.fin(0, false)), teteC = maillage(c.capucheTete.fin(0, false));
            objet.add(dos);
            tete.add(teteC);
            const qu = pivot(ctx, ...c.queue.pivot, maillage(c.queue.a.fin(0, false)));
            objet.add(qu);
            capeL = { objet, haut, ourlet, dos, tete: teteC, queue: qu };
            corps.add(objet);
          }
          capeL.objet.visible = true;
          dosPorte = capeL.objet;
        }
        majCapuche();
        majSac();
        majEpaulieres();
        return;
      }
      // au cou : rien ('cou-rien'), le collier de magatama (Takachiho), l'étole et la conque du yamabushi (les Trente Bouddhas)
      if (place === 'cou') {
        auCou = id === 'magatama' || id === 'yamabushi' || id === 'echarpe' ? id : false;
        majCollier();
        majFoulard();
        return;
      }
      if (place !== 'tete' && place !== 'yeux') return;
      if (place === 'tete') {
        coiffe.visible = id === 'defaut';
        teteId = id;
        majCapuche();
        if (id === 'renard' && !queue) { queue = queueRenard(); corps.add(queue); }
        if (queue) queue.visible = id === 'renard' && !dosEncombre();
      } else {
        yeuxId = id;
        // (le masque du grand tengu couvre tout son visage)
        if (figure) figure.objet.visible = id !== 'tengu';
        majCapuche();
      }
      if (portees[place]) portees[place].visible = false;
      portees[place] = null;
      if (!FORMES[id]) return;
      if (!pieces[id]) {
        const f = FORMES[id]();
        if (f.a) {
          // (une pièce placée et tournée : le masque, sur le côté de la tête)
          pieces[id] = maillage(f.a.fin(0, false));
          pieces[id].position.set(...f.p);
          pieces[id].quaternion.set(...f.q);
        } else pieces[id] = maillage(f.fin(0, false));
        // (le style doux : ses yeux sont plus bas ; les lunettes tournent autour du milieu de la tête, elles restent posées sur le visage)
        if (D && (id === 'etoiles' || id === 'flocons')) { const a = 0.175, p = pieces[id]; p.rotation.x = a; p.position.set(0, CY - CY * Math.cos(a), -CY * Math.sin(a)); }
        tete.add(pieces[id]);
      }
      pieces[id].visible = true;
      portees[place] = pieces[id];
    },
    /** Une expression (expressions.js), pendant duree secondes ; nom null : plus rien. Sans effet dans l'ancien style. */
    expression(nom, o = {}) { if (!(o.douce && figure?.occupe)) figure?.jouer(nom, o.duree, o); },
    /** L'expression d'une photo, tant qu'on n'en choisit pas une autre (null : la sienne). */
    imposerVisage(nom) { figure?.imposer(nom); },
    get visageDuMoment() { return figure?.nom ?? null; },
    /** Ce que son geste prend (un Object3D, dans son repère), et où (o : y, z, haut). */
    prendre(objet, o = {}) { if (objetPris && objetPris !== objet) danseur.remove(objetPris); objetPris = objet; optionsGeste = o; if (objet) danseur.add(objet); },
    /** D'où en est son geste (secondes), et ce qu'on en sait (GESTES : duree, effet) ; null : pas de geste à durée. */
    get gesteEnCours() { return geste && GESTES[geste] ? { nom: geste, t: tGeste, effet: GESTES[geste].effet, duree: GESTES[geste].duree } : null; },
    /** Où se pose le pied, devant lui, au moment du pas (les empreintes). */
    get pasDevant() { return D ? 0.16 : 0.12; },
    animer(dt, vitesse, temps, o = {}) {
      if (D) return animerDoux(dt, vitesse, temps, o);
      cligner(dt);
      animerAiles(dt, vitesse, danse || geste === 'saut' || geste === 'victoire');
      animerCape(dt, vitesse, danse || geste === 'saut' || geste === 'victoire');
      animerQueue(dt, vitesse);
      const marche = Math.min(1, vitesse / 3.2);
      phase += dt * (5 + vitesse * 1.9);
      const f = Math.floor((phase - PI / 2) / PI);
      let pose = 0;
      if (f !== foulee) { foulee = f; if (marche > 0.3) pose = f & 1 ? -1 : 1; }
      // (dans une robe, à petits pas)
      const sw = Math.sin(phase) * (long ? 0.36 : 0.62) * marche;
      jambes[0].rotation.x = sw;
      jambes[1].rotation.x = -sw;
      bras[0].rotation.x = -sw * 0.85;
      bras[1].rotation.x = sw * 0.85;
      bras[0].rotation.z = -0.12;
      bras[1].rotation.z = 0.12;
      // (l'ombrelle : le bras droit levé, le poing devant l'épaule ; la toile tourne, plus vite quand on marche ; les grelots se balancent en retard. Rangée pendant ce qui prend les deux mains : la
      // danse, un geste, les rames, un siège de télésiège)
      const ombrelleEnMain = ombrellePortee && !ombrelleRangee && !danse && !geste && rame === null;
      if (ombrelle) ombrelle.objet.visible = ombrelleEnMain;
      const leverOmbrelle = () => {
        bras[0].rotation.x = BRAS_OMBRELLE + Math.sin(phase * 2) * 0.03 * marche;
        bras[0].rotation.z = 0.04;
      };
      if (ombrelleEnMain) {
        leverOmbrelle();
        ombrelle.tourne.rotation.y += dt * (0.25 + 0.5 * marche);
        ombrelle.gr.rotation.x = Math.sin(phase * 2 - 0.6) * 0.02 * marche;
        ombrelle.gr.rotation.z = Math.cos(phase * 2 - 0.6) * 0.02 * marche;
      }
      // (un objet porté à bout de bras, tenir(objet, { leve: true }) : la torche que donne le grand tengu d'Iiyama, 2026-11-20. Le bras droit levé
      // devant soi, le poing un peu sous l'épaule, en marchant aussi ; pas pendant un geste, la danse ni les rames)
      if (enMain && enMainLeve && !danse && !geste && rame === null && !ombrelleEnMain) {
        bras[0].rotation.x = -1.25 + Math.sin(phase * 2) * 0.03 * marche;
        bras[0].rotation.z = 0.04;
      }
      // (le shamisen : tenu devant soi, en marchant aussi (JEU_SHAMISEN) : la main gauche autour du manche, la droite et son plectre au-dessus des
      // cordes ; à l'arrêt, au bout de 2,2 s, on en joue : à chaque note, le bord du plectre touche les cordes, puis remonte et redescend pour la
      // suivante. Les bras visent leur point : rotation.z = asin(dx), rotation.x = atan2(−dz, −dy) ; ils s'allongent ou raccourcissent d'un rien
      // (scale.y) pour que la main y soit juste ; les épaules un peu en avant)
      const shamisenEnMain = shamisenPorte && !danse && !geste && rame === null && !assis;
      bras.forEach((br, i) => { br.scale.y = 1; br.position.set(i ? 0.205 : -0.205, 0.75, 0); });
      // (les manches d'un kimono, retroussées tant qu'on le tient)
      if (habitPorte?.retrousses.length) {
        for (const m of habitPorte.retrousses) m.visible = shamisenEnMain;
        for (const m of habitPorte.manches) m.visible = !shamisenEnMain;
      }
      if (shamisen) {
        shamisen.objet.visible = shamisen.plectre.visible = shamisenEnMain;
        immobile = marche < 0.04 && shamisenPermis ? immobile + dt : 0;
        jeuShamisen = Math.max(0, Math.min(1, jeuShamisen + (shamisenEnMain && immobile > 2.2 ? dt * 2.5 : -dt * 4)));
        if (shamisenEnMain) {
          let leve = 0.035;
          if (jeuShamisen > 0.5) {
            // (la première note après un temps de plectre levé)
            if (!shamisen.enJeu) { shamisen.enJeu = true; tempsNote = 0.1; }
            tempsNote += dt;
            if (tempsNote >= AIR_SHAMISEN[iNote % AIR_SHAMISEN.length][1] * 0.3) { tempsNote = 0; iNote++; noteIdx = AIR_SHAMISEN[iNote % AIR_SHAMISEN.length][0]; noteCompte++; coupPlectre = 1; }
            const reste = AIR_SHAMISEN[iNote % AIR_SHAMISEN.length][1] * 0.3 - tempsNote, f = Math.max(0, Math.min(1, tempsNote / 0.09, reste / 0.08));
            leve *= f * f * (3 - 2 * f);
          } else shamisen.enJeu = false;
          coupPlectre = Math.max(0, coupPlectre - dt * 6);
          const viser = (br, cible) => {
            br.position.z = JEU_SHAMISEN.epaules;
            br.position.x += Math.sign(br.position.x) * JEU_SHAMISEN.ecart;
            const d = visee.copy(cible).sub(br.position), k = d.length();
            d.divideScalar(k);
            br.rotation.z = Math.asin(Math.max(-1, Math.min(1, d.x)));
            br.rotation.x = Math.atan2(-d.z, -d.y);
            br.scale.y = k / 0.31;
          };
          viser(bras[1], shamisen.prise);
          shamisen.plectre.position.copy(shamisen.main).addScaledVector(shamisen.leve, leve);
          viser(bras[0], shamisen.plectre.position);
        }
      }
      danseur.position.y = 0;
      danseur.rotation.set(0, 0, 0);
      corps.rotation.y = 0;
      const respire = Math.sin(temps * 2.2) * 0.008 * (1 - marche);
      salut = Math.max(0, salut - dt * 0.9);
      const courbe = Math.sin(Math.min(1, salut) * PI) * 0.5;
      corps.position.y = Math.abs(Math.cos(phase)) * 0.045 * marche + respire;
      corps.rotation.x = 0.08 * marche + courbe;
      tete.rotation.x = -0.05 * marche + Math.sin(temps * 1.1) * 0.02 * (1 - marche) + courbe * 0.3;
      tete.rotation.z = Math.sin(phase) * 0.04 * marche;
      // (les couettes et le chapeau suivent la tête ; au repos, elle regarde un peu autour d'elle)
      tete.rotation.y = Math.sin(temps * 0.37) * 0.12 * (1 - marche);
      // (en jouant du shamisen : on regarde ses mains, et la tête marque chaque note)
      // (à peine : penchée, la capuche du loup descendait sur le bras droit)
      if (shamisen && shamisenEnMain && jeuShamisen > 0) {
        tete.rotation.x += jeuShamisen * (0.04 + 0.03 * coupPlectre);
        tete.rotation.y = tete.rotation.y * (1 - jeuShamisen) - 0.08 * jeuShamisen;
      }
      // (la lanterne : le bras droit tendu devant, baissé, la perche qui monte devant soi ; la lanterne pend droit (son pivot défait la
      // pente du bras, puis celle du buste : ordre ZXY) et se balance un peu à chaque pas, et doucement à l'arrêt. Rangée comme l'ombrelle :
      // pendant un geste, la danse, les rames, sur un siège de télésiège, avec la torche du tengu ou ce qu'on tient dans la main)
      const lanterneEnMain = lanternePortee && !ombrelleRangee && !danse && !geste && rame === null && !enMain;
      if (lanterne) lanterne.objet.visible = lanterneEnMain;
      const tenirLanterne = () => {
        bras[0].rotation.x = BRAS_LANTERNE + Math.sin(phase * 2) * 0.025 * marche;
        bras[0].rotation.z = -0.1;
        lanterne.pivot.rotation.set(-(bras[0].rotation.x + corps.rotation.x) + Math.sin(phase) * 0.14 * marche + Math.sin(temps * 1.3) * 0.03 * (1 - marche), 0,
          -bras[0].rotation.z + Math.cos(phase) * 0.05 * marche, 'ZXY');
      };
      if (lanterneEnMain) tenirLanterne();
      if (assis) {
        jambes[0].rotation.x = jambes[1].rotation.x = -1.3;
        bras[0].rotation.x = bras[1].rotation.x = -0.55;
        corps.rotation.x = -0.05 + courbe;
        // (à califourchon : les cuisses de part et d'autre du dos, un peu en avant ; les mains à la poignée)
        if (aCheval) {
          jambes[0].rotation.x = jambes[1].rotation.x = -0.42;
          jambes[0].rotation.z = -0.92; jambes[1].rotation.z = 0.92;
          bras[0].rotation.x = bras[1].rotation.x = -0.95;
          bras[0].rotation.z = 0.2; bras[1].rotation.z = -0.2;
        }
        if (ombrelleEnMain) leverOmbrelle();
        if (lanterneEnMain) tenirLanterne();
        if (rame !== null) {
          // (o = −1 : l'attaque, les pelles du côté de la proue ; o = 1 : la fin du coup, du côté de la poupe — balade.js, piloter)
          // à l'attaque, penché vers la poupe, les bras tendus, les genoux pliés ; puis il tire : les poignées vers la
          // poitrine, le buste qui se redresse en arrière, les jambes qui poussent ; la tête suit un peu en retard
          const o = Math.sin(rame), tire = 0.5 + 0.5 * o;
          bras[0].rotation.x = bras[1].rotation.x = -1.35 + 0.65 * tire;
          bras[0].rotation.z = 0.42; bras[1].rotation.z = -0.42;
          corps.rotation.x = 0.04 - 0.24 * o;
          tete.rotation.x = 0.1 * Math.sin(rame - 0.5);
          jambes[0].rotation.x = jambes[1].rotation.x = -1.15 + 0.2 * o;
          return 0;
        }
        // (un geste, même assis : prendre le miroir depuis la barque)
        if (geste) { tGeste += dt; poseGeste(geste, tGeste); jambes[0].rotation.x = jambes[1].rotation.x = -1.3; tete.rotation.y = 0; return 0; }
      } else if (danse) {
        tDanse += dt * (112 / 60);
        poseDanse(tDanse);
        tete.rotation.y = 0;
        return 0;
      } else if (geste) {
        tGeste += dt;
        poseGeste(geste, tGeste);
        tete.rotation.y = 0;
        return 0;
      }
      return assis ? 0 : pose;
    },
  };
}

/**
 * Un passant, environ 1,35 m × taille (une grosse tête : 2,5 têtes de haut, comme les héros des jeux japonais),
 * habillé selon sa tenue. Une tenue dit : taille (1 : 1,35 m), peau, cheveux, coiffure
 * ('court', 'nattes', 'queue', 'chignon', 'chauve'), chapeau { sorte : 'casquette', 'soleil', 'paille',
 * 'eboshi', 'ecolier', 'foulard', 'bob', 'bandeau' ; c, c2 }, haut, manches ('courtes', 'longues', 'kimono'),
 * col (le col croisé d'un kimono), bas { sorte : 'short', 'jupe', 'hakama', 'pantalon' ; c, c2 }, chaussures,
 * semelle, sac { sorte : 'dos', 'randoseru' ; c, c2 }, tablier, lunettes, appareil (photo, au cou), canne,
 * yeux ('plisses' : un sourire). pose 'peindre' (2026-11-19, le peintre d'Inkami : un pinceau à la main, devant son chevalet ; repos : baissé).
 * Pour ce peintre, fait à l'image du propriétaire d'après sa photo (2026-11-19) : chapeau 'taches' (son chapeau de polaire blanche à taches
 * grises : chapeauTaches), barbe (sa couleur : le collier, le menton, la moustache, et les cheveux courts sur la nuque : barbeCourte),
 * sourcils 'epais', colRond (la couleur du tee-shirt qui dépasse du pull).
 * Pour le nō (Itsukushima) : coiffure 'kazura' (la longue perruque noire et son bandeau), chapeau 'tengan' (la
 * petite couronne d'or), masque (le masque blanc d'une jeune femme, ko-omote), pose ('seiza' : assis sur les
 * talons ; 'danse' : l'acteur, son éventail ; 'jouer' : un musicien, assis aussi) et instrument ('fue', la flûte ;
 * 'kotsuzumi', le tambour d'épaule ; 'otsuzumi', celui de la hanche ; 'taiko', sur son support ; 'eventail', fermé
 * devant soi).
 * Pour Gokayama (2026-10-23) : chapeau 'sugegasa' (le chapeau de paille conique), mino (la cape de paille, sur le dos),
 * instrument 'sasara' (la binzasara : des lamelles de bois enfilées en arc, qu'on fait claquer) ou 'kokiriko' (les deux
 * baguettes de bambou), pose 'kokiriko' (le danseur, debout) ou 'balai' (balayer la cour du sanctuaire).
 * Pour le kagura de Takachiho (2026-10-25) : masque 'okame' (le visage rond et rieur d'Uzume, la déesse qui dansa devant la
 * grotte) ou 'tajikarao' (le dieu de la force, rouge, les yeux d'or), coiffure 'criniere' (sa grande crinière), instrument
 * 'suzu' (les grelots en grappe, dans la main droite, et le gohei de papier dans la gauche), pose 'kagura' (danser) ;
 * pose 'ramer' (assis dans une barque).
 * Pour Kinkaku-ji (2026-10-26) : coiffure 'rase' (le crâne rasé d'un moine : pas un cheveu), pose 'drapeau' (la guide lève
 * son petit drapeau) ou 'tailler' (le jardinier et ses cisailles), instrument 'pinceau' (écrire, assis).
 * Pour Motonosumi (2026-10-29) : pose 'peche' (la canne tenue à deux mains, immobile) ; ligne { loin, bas } : où sa ligne
 * entre dans l'eau, en mètres depuis ses pieds (loin devant lui, bas plus bas) ; le passant ne se tourne pas en parlant
 * (fixe, monde.js) : sa ligne reste dans l'eau.
 * Pour la fête de la neige d'Iiyama (2026-11-20) : doudoune (sa couleur : un manteau matelassé par-dessus le buste ; doudoune2 : sa fermeture),
 * echarpe (un gros tour de cou, noué devant, deux pans ; echarpe2 : ses franges), chapeau 'bonnet' (à pompon : c, le bonnet ; c2, le revers et
 * le pompon) ou 'oreilles' (une chapka, ses rabats sur les oreilles) ; pour le grand tengu de Narazawa : masque 'tengu' (masqueTengu : rouge, le
 * long nez, les sourcils, la moustache et la barbe blancs), coiffure 'tengu' (la longue chevelure dans le dos et le tokin noir), bonbons (la
 * couleur des six pompons du yuigesa), pose 'torche' (une torche de plus de deux mètres, levée devant lui et sur sa droite puis abattue :
 * T.repos la dresse à côté de lui, T.moulinet dit où en est le geste, 1 quand elle frappe la neige ; son bout est un Object3D nommé
 * 'torche-bout', pour y poser la flamme).
 * Renvoie { objet, animer(dt, vitesse, temps), saluer(), asseoir(oui) }.
 */
// (la pose 'peche' : le bras droit levé de PECHE_BRAS, sans bouger ; la canne monte de PECHE_ANGLE au-dessus de l'horizontale ;
// sa longueur depuis la main ; la ligne est calculée pour cette pose)
const PECHE_BRAS = -0.95, PECHE_ANGLE = 0.55, PECHE_CANNE = 3.3;

/** Des triangles (des points [x, y, z], trois par trois) → une forme pour atelier().piece. */
function formeDe(THREE, tri) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
  return g;
}

/**
 * Le chapeau du peintre d'Inkami (chapeau { sorte: 'taches', c, c2, c3 } ; 2026-11-19, le propriétaire : « le personnage qui est en train de
 * faire le tableau doit être plus reconnaissable […] un personnage vraiment atypique […] une photo de moi avec un chapeau que tu peux essayer
 * d'utiliser pour me reproduire dans le jeu ») : un chapeau de polaire blanche à taches grises — une calotte haute et molle, un gros bord
 * roulé tout autour, bien plus large que la tête ; des taches ovales sur le bord (une rangée dehors, une dessus) et sur la calotte.
 * Dans le repère de la tête (son milieu à y = 0,25, son rayon 0,3). Le bord et la calotte sont deux surfaces écrites ici (bord(a, t),
 * calotte(a, e) : a, le tour de la tête, 0 devant) ; les taches sont des morceaux de ces mêmes surfaces, 3 mm au-dessus : elles épousent le
 * chapeau comme un imprimé (des bosses posées dessus décollaient sur le bord, trop courbe).
 */
function chapeauTaches(THREE, t, H) {
  const PI = Math.PI;
  const BLANC = H.c || '#f6f3ec', GRIS = [H.c2 || '#8e9096', H.c3 || '#7c7f87'];
  // le bord : un boudin (son grand rayon RM, son petit rayon RT, un peu aplati) qui ondule à peine ; le chapeau penche (K) : le devant relevé
  const RM = 0.325, RT = 0.105, APLATI = 0.93, YB = 0.447, K = 0.09;
  const vague = (a) => 0.011 * Math.sin(3 * a + 0.8) + 0.006 * Math.sin(5 * a + 2.1);
  const bord = (a, tt, e = 0) => {
    const r = RM + (RT + e) * Math.cos(tt), x = r * Math.sin(a), z = r * Math.cos(a);
    return [x, YB + (RT + e) * APLATI * Math.sin(tt) + vague(a) + K * z, z];
  };
  // la calotte : un dôme plus haut que large, deux lobes à peine marqués (un chapeau mou), le sommet un peu en arrière
  const RC = 0.3, HC = 0.335, YC = 0.44, ARRIERE = 0.05;
  const calotte = (a, el, e = 0) => {
    const k = (RC + e) * (1 + 0.03 * Math.sin(2 * a + 0.6) * Math.cos(el)), s = Math.sin(el);
    const x = k * Math.cos(el) * Math.sin(a), z = k * Math.cos(el) * Math.cos(a) - ARRIERE * s * s;
    return [x, YC + (HC + e) * s + K * z, z];
  };
  t.piece(new THREE.TorusGeometry(RM, RT, 12, 24), BLANC, {
    nuance: 0.02,
    // (l'anneau naît dans le plan xy, son axe en z : (x, y, z) → (x, z, −y), une vraie rotation — l'autre sens le retournait, l'intérieur dehors)
    deformer: (x, y, z) => { const a = Math.atan2(x, -y); return [x, YB + z * APLATI + vague(a) + K * -y, -y]; },
  }).piece(new THREE.SphereGeometry(1, 20, 7, 0, 2 * PI, 0, PI * 0.56), BLANC, {
    nuance: 0.02,
    deformer: (x, y, z) => calotte(Math.atan2(x, z), Math.asin(Math.max(-1, Math.min(1, y)))),
  });
  // une tache : un disque dans le repère de sa surface (a0, v0 : son milieu ; l, h : ses demi-largeurs en mètres), au bord un peu irrégulier
  const tri = [], couleurs = [];
  const tache = (S, a0, v0, l, h, parA, parV, graine) => {
    const N = 9, c = GRIS[graine % 2], p0 = S(a0, v0, 0.003), anneaux = [0.55, 1].map((k) => Array.from({ length: N }, (_, i) => {
      const f = (i / N) * 2 * PI + graine, r = k * (1 + 0.13 * Math.sin(3 * f + graine * 1.7));
      return S(a0 + (r * l * Math.cos(f)) / parA, v0 + (r * h * Math.sin(f)) / parV, 0.003);
    }));
    // (vers le dehors : le milieu de la tache, vu depuis l'axe du chapeau)
    const dehors = [p0[0], p0[1] - (S === calotte ? YC : YB), p0[2]];
    const face = (A, B, C) => {
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[0] * dehors[0] + n[1] * dehors[1] + n[2] * dehors[2] < 0) tri.push(A, C, B); else tri.push(A, B, C);
      couleurs.push(c);
    };
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      face(p0, anneaux[0][i], anneaux[0][j]);
      face(anneaux[0][i], anneaux[1][i], anneaux[1][j]);
      face(anneaux[0][i], anneaux[1][j], anneaux[0][j]);
    }
  };
  // le bord : quatorze taches dehors, plus hautes que larges, une sur deux plus petite ; sept dessus, entre elles
  for (let i = 0; i < 14; i++) tache(bord, (i / 14) * 2 * PI + 0.1, -0.12 + 0.1 * Math.sin(i * 2.3), i % 2 ? 0.03 : 0.037, i % 2 ? 0.044 : 0.058, RM + RT, RT, i + 1);
  for (let i = 0; i < 7; i++) tache(bord, ((i + 0.5) / 7) * 2 * PI + 0.25, 0.95 + 0.08 * Math.sin(i * 1.9), 0.03, 0.03, RM + RT * 0.6, RT, i + 21);
  // la calotte : huit grosses taches au-dessus du bord, cinq plus haut, une au sommet
  for (let i = 0; i < 8; i++) tache(calotte, (i / 8) * 2 * PI + 0.4, 0.56 + 0.07 * Math.sin(i * 2.9), i % 2 ? 0.052 : 0.04, i % 2 ? 0.04 : 0.05, RC * Math.cos(0.56), HC, i + 31);
  for (let i = 0; i < 5; i++) tache(calotte, ((i + 0.5) / 5) * 2 * PI, 0.98 + 0.05 * Math.sin(i * 1.3), 0.036, 0.034, RC * Math.cos(0.98), HC, i + 41);
  tache(calotte, 0.7, 1.42, 0.03, 0.03, RC * 0.5, HC, 50);
  t.piece(formeDe(THREE, tri), GRIS[0], { couleurs, trait: false, nuance: 0.015 });
}

/**
 * La barbe courte du peintre d'Inkami (barbe : sa couleur ; 2026-11-19, d'après la photo du propriétaire) : le collier le long de la mâchoire,
 * d'une patte à l'autre (il monte devant chaque oreille jusque sous le chapeau), le menton couvert, et la moustache qui fait le tour de la
 * bouche pour le rejoindre ; derrière, les cheveux courts sur la nuque (avec coiffure 'rase' : le chapeau cache le reste).
 * o : { R, CY, machoire, surVisage } de la tête.
 */
function barbeCourte(THREE, t, C, { R, CY, machoire, surVisage }) {
  const PI = Math.PI;
  // un point de la peau de la tête (a : le tour, 0 devant ; y : la hauteur depuis son milieu), e au-dessus d'elle
  const peau = (a, y, e = 0.006) => {
    const r = Math.sqrt(Math.max(0, R * R - y * y)), x = r * Math.sin(a), z = r * Math.cos(a), [mx, my, mz] = machoire(x, y, z);
    return [(mx + (e * x) / R) * 1.04, CY + my + (e * y) / R, mz + (e * z) / R];
  };
  // (une courbe par points : [u, valeur], adoucie d'un point à l'autre)
  const courbe = (pts) => (u) => {
    let i = 0;
    while (i < pts.length - 2 && u > pts[i + 1][0]) i++;
    const [u0, v0] = pts[i], [u1, v1] = pts[i + 1], f = Math.max(0, Math.min(1, (u - u0) / (u1 - u0)));
    return v0 + (v1 - v0) * f * f * (3 - 2 * f);
  };
  // le collier : du menton (u = 0) à la patte devant l'oreille (u = 1) ; son haut passe sous la bouche et sous les joues, puis monte ; son bas
  // suit la mâchoire
  const A = 1.42, haut = courbe([[0, -0.143], [0.3, -0.158], [0.6, -0.15], [0.74, -0.128], [0.87, -0.02], [1, 0.11]]);
  // (sous le menton, le bas se referme au pôle de la tête : un petit anneau y laissait un point de peau)
  const bas = courbe([[0, -R], [0.12, -R], [0.35, -0.272], [0.6, -0.222], [0.8, -0.178], [1, -0.13]]);
  // (les rangs sont espacés en angle depuis le pôle du bas, pas en hauteur : à hauteurs égales, le premier rang couvrait 34° d'un seul
  // tenant, sa corde passait 13 mm sous la peau — plus que les 6 mm d'écart — et la peau ressortait au milieu de la barbe, sous le menton)
  const NA = 40, NV = 4, tri = [];
  const angle = (y) => Math.acos(Math.max(-1, Math.min(1, -y / R)));
  const pt = (i, j) => {
    const a = -A + (2 * A * i) / NA, u = Math.abs(a) / A, f0 = angle(bas(u)), f1 = angle(haut(u));
    return peau(a, -R * Math.cos(f0 + ((f1 - f0) * j) / NV));
  };
  const meme = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-6;
  for (let i = 0; i < NA; i++) {
    for (let j = 0; j < NV; j++) {
      const p00 = pt(i, j), p10 = pt(i + 1, j), p11 = pt(i + 1, j + 1), p01 = pt(i, j + 1);
      // (a croît vers la droite de la tête, v vers le haut : vus de dehors, dans le sens inverse des aiguilles d'une montre ; au pôle, les
      // points du bas se confondent : pas de triangle sans surface)
      if (!meme(p00, p10)) tri.push(p00, p10, p11);
      tri.push(p00, p11, p01);
    }
  }
  t.piece(formeDe(THREE, tri), C, { trait: false, nuance: 0.02 });
  // la moustache : un arc au-dessus de la bouche, dont les deux bouts descendent jusqu'au menton
  t.piece(new THREE.TorusGeometry(0.047, 0.0105, 4, 12, PI * 1.24), C, { ...surVisage(0, -0.139, -0.003), rz: -PI * 0.12, sz: 0.55, trait: false });
  // les cheveux courts sur la nuque, d'une oreille à l'autre, jusque sous le chapeau
  t.piece(new THREE.SphereGeometry(R * 1.027, 12, 4, PI * 1.06, PI * 0.88, PI * 0.36, PI * 0.42), C, { y: CY, sx: 1.04, deformer: machoire, nuance: 0.02 });
}
export function creerPersonnage(ctx, T) {
  const { THREE, atelier, P, maillage } = ctx;
  const PI = Math.PI;
  const racine = new THREE.Group();
  const corps = new THREE.Group();
  const echelle = new THREE.Group(); // la taille, sans toucher à la position ni au cap de la racine
  echelle.scale.setScalar(T.taille || 1);
  racine.add(echelle);
  echelle.add(corps);
  const bas = T.bas || { sorte: 'short', c: P.short };
  const jambeCouleur = bas.sorte === 'pantalon' ? bas.c : T.peau;
  const long = bas.sorte === 'hakama';
  // assis sur les talons (seiza) : tout le corps descend, les jambes repliées dessous, cachées par le hakama
  const seiza = T.pose === 'seiza' || T.pose === 'jouer';
  if (seiza) echelle.position.y = -0.3 * (T.taille || 1);

  // (le style doux, la refonte graphique du 2026-12-22 : D, ses formes (formes.js, formesHabitant) ; ses articulations plient (allures.js) ; tous ses
  // morceaux ne font qu'un maillage à la fin : morceaux, chacun avec l'os qu'il suit)
  const D = ctx.doux ? FD.formesHabitant(ctx, T) : null, membres = { jambes: [], bras: [] }, morceaux = [], danseur = new THREE.Group();
  const OS = { corps: 0, tete: 1, yeux: 2, bouche: 3, bras: [4, 7], jambes: [10, 13], taille: 16 }, YT = 0.82;
  const placer = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  /** Un membre : ses os, et l'atelier de ce qu'il porte (des rangs serrés : il plie). */
  const membreDoux = (sorte, i, haut, l1, l2, o, dessiner) => {
    const mb = creerMembre(THREE, haut, l1, l2, o), k = OS[sorte][i];
    membres[sorte].push(mb);
    morceaux.push({ geo: dessiner(plusDeRangs(THREE, atelier())).fin(0, false).geometrie, matrice: placer(haut.position.x, haut.position.y, 0), os: { membre: mb, numeros: [k, k + 1, k + 2] } });
    return haut;
  };
  if (D) { echelle.add(danseur); danseur.add(corps); }
  // (le style doux : le balai est un os à lui, tenu à deux mains, la paille au sol ; au bout du bras, il s'enfonçait dedans, 2026-12-22 ; balayer)
  const balai = D && T.pose === 'balai' ? pivot(ctx, 0, 0, 0) : null, BALAI = 0.86;
  let coupBalai = 0;   // (−1 à 1 : le coup de balai, de droite à gauche)
  if (balai) danseur.add(balai);
  const versBas = new THREE.Vector3(0, -1, 0), bout = new THREE.Vector3(), sens = new THREE.Vector3(), poing = new THREE.Vector3(), versCorpsM = new THREE.Matrix4();
  const balayer = (o) => {
    bout.set(-0.3 + 0.26 * o, 0.012, 0.42 - 0.05 * o * o); sens.set(0.01 + 0.03 * o, 0.79, 0.215); sens.subVectors(bout, sens).normalize();
    balai.position.copy(bout).addScaledVector(sens, -BALAI); balai.quaternion.setFromUnitVectors(versBas, sens);
    corps.updateMatrix(); versCorpsM.copy(corps.matrix).invert();
    for (const [i, d] of [[0, 0.24], [1, 0.05]]) { poing.copy(balai.position).addScaledVector(sens, d).applyMatrix4(versCorpsM); K.main(i, poing.x, poing.y, poing.z); }
  };

  // les jambes (pivot à la hanche) et leurs chaussures
  const jambes = [-1, 1].map((s, i) => {
    if (D) {
      const j = pivot(ctx, s * 0.085, JAMBE.hanche, 0);
      danseur.add(j);
      return membreDoux('jambes', i, j, JAMBE.cuisse, JAMBE.tibia, { seuilBout: 0.03 }, (a) => (seiza ? a : D.jambe(a, s)));
    }
    const a = atelier()
      .cylindre(0.064, 0.058, 0.3, 10, jambeCouleur, { y: -0.16 })
      .ovale(0.085, T.chaussures, { y: -0.35, z: 0.035, sx: 0.95, sy: 0.62, sz: 1.35 }, 12)
      .ovale(0.088, T.semelle, { y: -0.39, z: 0.035, sx: 0.97, sy: 0.22, sz: 1.38 }, 12);
    const j = pivot(ctx, s * 0.085, 0.42, 0, maillage(a.fin(0, false)));
    echelle.add(j);
    return j;
  });

  // le buste : le haut, le bas (short, jupe, hakama, pantalon), le col, le tablier, le sac, l'appareil photo
  // (2026-10-24 : le buste plus plat devant-derrière, la taille un peu marquée, comme le voyageur)
  const taille = (x, y, z) => { const k = 1 - 0.07 * Math.exp(-(((y + 0.06) / 0.1) ** 2)); return [x * k, y, z * k]; };
  const b = D ? D.buste(atelier()) : atelier()
    .piece(new THREE.CylinderGeometry(0.155, 0.19, 0.34, 16, 4), T.haut, { y: 0.6, sz: 0.9, deformer: taille })
    .ovale(0.158, T.haut, { y: 0.77, sy: 0.45, sz: 0.9 }, 14)
    .cylindre(0.05, 0.056, 0.08, 10, T.peau, { y: 0.815 });
  // l'obi, la large ceinture d'un kimono (sauf sous un hakama, qui la cache), et son nœud dans le dos
  if (!D && T.manches === 'kimono' && !long) {
    const OB = T.obi || T.col || '#3a2c24';
    b.cylindre(0.172, 0.178, 0.1, 16, OB, { y: 0.55, sz: 0.92 })
      .boite(0.2, 0.09, 0.07, OB, { y: 0.56, z: -0.18 })
      .cylindre(0.174, 0.174, 0.012, 16, T.haut, { y: 0.552, sz: 0.93, trait: false });
  }
  // à genoux : les cuisses vers l'avant, les genoux, les tibias repliés dessous, les pieds sous les fesses, semelles en l'air et
  // orteils vers l'arrière ; sous un hakama, rien ne se voit, seulement ses plis. (2026-11-01, Udo, « la grand-mère… elle a les jambes
  // à l'envers » : d'un seul morceau depuis la hanche, ses jambes partaient à l'horizontale derrière elle, les semelles à l'air.)
  if (seiza) {
    for (const j of jambes) j.visible = false;
    if (!long) {
      const pli = atelier(), hautJ = bas.c || jambeCouleur;
      for (const s of [-1, 1]) {
        pli.fut([s * 0.085, 0.455, 0.0], [s * 0.105, 0.415, 0.29], 0.082, 0.068, hautJ, 10)
          .ovale(0.07, hautJ, { x: s * 0.105, y: 0.4, z: 0.3, sy: 0.92 }, 10)
          .fut([s * 0.105, 0.36, 0.29], [s * 0.09, 0.35, -0.07], 0.058, 0.046, jambeCouleur, 10)
          .ovale(0.085, T.chaussures, { x: s * 0.085, y: 0.345, z: -0.12, sx: 0.9, sy: 0.55, sz: 1.3 }, 12)
          .ovale(0.088, T.semelle, { x: s * 0.085, y: 0.385, z: -0.12, sx: 0.92, sy: 0.2, sz: 1.33 }, 12);
      }
      if (D) morceaux.push({ geo: pli.fin(0, false).geometrie, matrice: null, os: OS.corps });
      else echelle.add(maillage(pli.fin(0, false)));
    }
  }
  let evase = null;
  if (D) {
    // (la jupe, le hakama, le tablier : quatre pans que les genoux poussent ; à genoux, d'un bloc)
    if (D.evase) {
      evase = creerJupe(THREE, pivot(ctx, 0, 0.55, 0), D.evase.options);
      corps.add(evase.haut);
      morceaux.push({ geo: D.evase.dessiner(atelier()).fin(0, false).geometrie, matrice: placer(0, 0.55, 0), os: { membre: evase, numeros: [16, 17, 18, 19, 20] } });
    }
  } else if (bas.sorte === 'jupe') b.cylindre(0.17, 0.27, 0.2, 14, bas.c, { y: 0.44 });
  else if (long) {
    // le hakama : une large jupe-culotte plissée jusqu'aux chevilles
    b.piece(new THREE.CylinderGeometry(0.2, 0.31, 0.5, 16), bas.c, { y: 0.29, teinte: (x, y, z) => (Math.floor((Math.atan2(x, z) + PI) * 2.6) % 2 ? bas.c : bas.c2 || bas.c) })
      .cylindre(0.2, 0.2, 0.05, 16, bas.c, { y: 0.53 });
  } else b.cylindre(0.19, 0.2, 0.15, 14, bas.c, { y: 0.47 });
  if (T.col && !D) {
    // le col croisé (gauche sur droite) du kimono
    for (const s of [-1, 1]) b.boite(0.05, 0.24, 0.02, T.col, { x: s * 0.04, y: 0.7, z: 0.165, rz: s * 0.42, trait: false });
  }
  // le yuigesa des yamabushi (le grand tengu d'Iiyama, 2026-11-20) : deux bandes sur la poitrine et leurs six gros pompons, trois de chaque côté
  if (T.bonbons) {
    for (const s of [-1, 1]) {
      b.boite(0.045, 0.3, 0.02, T.col || T.bonbons, { x: s * 0.09, y: 0.665, z: 0.158, rx: -0.06, trait: false });
      for (const [y, z] of [[0.765, 0.17], [0.665, 0.178], [0.565, 0.188]]) b.ovale(0.042, T.bonbons, { x: s * 0.09, y, z, sz: 0.8 }, 8);
    }
  }
  // le col rond d'un tee-shirt qui dépasse d'un pull (le peintre d'Inkami, 2026-11-19) : un croissant clair au bas du cou, devant, posé sur le
  // haut de la poitrine (le menton cache le cou)
  if (T.colRond) b.piece(new THREE.TorusGeometry(0.158, 0.013, 4, 8, PI * 0.5), T.colRond, { y: 0.8, rx: PI / 2 + 0.45, rz: PI / 4, trait: false });
  if (T.tablier && !D) {
    // le tablier (2026-10-24 : une plaque plate qui flottait devant le buste, comme une feuille tenue à la main) : un pan
    // courbe qui suit le devant du corps, de la taille aux genoux (plus ample sur une jupe), et sa ceinture nouée
    const bas0 = bas.sorte === 'jupe' || long ? 0.32 : 0.25, haut0 = bas.sorte === 'jupe' || long ? 0.2 : 0.215;
    b.piece(new THREE.CylinderGeometry(haut0, bas0, 0.42, 14, 2, true, -0.95, 1.9), T.tablier, { y: 0.41 })
      .cylindre(0.2, 0.2, 0.035, 16, T.tablier, { y: 0.61, sz: 0.93 });
  }
  if (D) {
    // (déjà faits)
  } else if (T.sac?.sorte === 'dos') {
    b.ovale(0.17, T.sac.c, { y: 0.62, z: -0.2, sx: 1.0, sy: 1.08, sz: 0.55 }, 12)
      .ovale(0.12, T.sac.c, { y: 0.72, z: -0.24, sx: 1.12, sy: 0.4, sz: 0.5 }, 10)
      .boite(0.16, 0.05, 0.02, T.sac.c2, { y: 0.6, z: -0.29 })
      .boite(0.05, 0.03, 0.012, P.or, { y: 0.6, z: -0.3, trait: false });
    for (const s of [-1, 1]) b.boite(0.045, 0.3, 0.02, T.sac.c2, { x: s * 0.1, y: 0.66, z: 0.16, rx: -0.12 });
  } else if (T.sac?.sorte === 'randoseru') {
    // le cartable des écoliers japonais : une boîte rigide, son rabat arrondi
    b.boite(0.3, 0.32, 0.16, T.sac.c, { y: 0.64, z: -0.24 })
      .piece(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12, 1, false, 0, PI), T.sac.c, { y: 0.78, z: -0.24, rz: PI / 2, sx: 0.5 })
      .boite(0.06, 0.06, 0.01, P.or, { y: 0.6, z: -0.325, trait: false });
    for (const s of [-1, 1]) b.boite(0.045, 0.3, 0.02, T.sac.c, { x: s * 0.1, y: 0.66, z: 0.16, rx: -0.12 });
  }
  if (T.mino) capeMino(THREE, b, { y: 0.79, k: 1.04 });
  // les habits d'hiver (2026-11-20, la fête de la neige d'Iiyama) : la doudoune (un manteau matelassé, plus ample que le buste, qui descend sur les
  // hanches ; ses piqûres en travers, son col montant) et l'écharpe (nouée au cou, un pan qui pend devant)
  if (T.doudoune && !D) {
    b.piece(new THREE.CylinderGeometry(0.172, 0.215, 0.43, 16, 4), T.doudoune, { y: 0.57, sz: 0.92, deformer: (x, y, z) => { const k = 1 + 0.035 * Math.cos(y * 44); return [x * k, y, z * k]; } })
      .ovale(0.172, T.doudoune, { y: 0.785, sy: 0.42, sz: 0.92 }, 14)
      .cylindre(0.075, 0.09, 0.07, 12, T.doudoune, { y: 0.835 });
    b.boite(0.014, 0.4, 0.012, T.doudoune2 || '#2f2c30', { y: 0.58, z: 0.186, trait: false });
  }
  if (T.echarpe && !D) {
    // (un gros tour de cou, le nœud devant, deux pans arrondis de longueurs inégales qui s'écartent, des franges au plus long ; un seul pan
    // plat et droit, une boîte, se lisait comme une planchette pendue au cou)
    b.piece(new THREE.TorusGeometry(0.116, 0.056, 7, 16), T.echarpe, { y: 0.838, rx: PI / 2 })
      .ovale(0.052, T.echarpe, { x: 0.03, y: 0.8, z: 0.17, sy: 0.82, sz: 0.8 }, 8)
      .cylindre(0.046, 0.056, 0.2, 9, T.echarpe, { x: 0.074, y: 0.69, z: 0.176, sz: 0.42, rz: 0.16 })
      .cylindre(0.042, 0.05, 0.12, 9, T.echarpe, { x: -0.006, y: 0.735, z: 0.17, sz: 0.42, rz: -0.24 })
      .cylindre(0.057, 0.06, 0.032, 9, T.echarpe2 || T.echarpe, { x: 0.0915, y: 0.582, z: 0.176, sz: 0.42, rz: 0.16, trait: false });
  }
  if (T.appareil && !D) {
    b.boite(0.14, 0.09, 0.06, '#2a2a30', { y: 0.62, z: 0.2 })
      .cylindre(0.032, 0.032, 0.05, 10, '#3a3a44', { y: 0.62, z: 0.25, rx: PI / 2 })
      .ovale(0.016, '#9fd0e8', { y: 0.62, z: 0.276, trait: false }, 6);
    for (const s of [-1, 1]) b.boite(0.015, 0.2, 0.012, '#2a2a30', { x: s * 0.07, y: 0.73, z: 0.17, rz: -s * 0.3, trait: false });
  }
  // les instruments du nō, tenus devant soi ou posés (les mains suivent : voir animer)
  const I = T.instrument;
  const sablier = (h) => (x, y, z) => { const k = 0.55 + 0.45 * ((2 * y) / h) ** 2; return [x * k, y, z * k]; };
  if (I === 'fue') b.cylindre(0.016, 0.016, 0.42, 6, '#3a2420', { x: 0.14, y: 0.93, z: 0.28, rz: PI / 2, ry: -0.35 });
  else if (I === 'kotsuzumi') {
    // le petit tambour en sablier, sur l'épaule droite : deux peaux, le corps laqué, les cordes orange
    const o = { y: 0.89, z: 0.1, rz: PI / 2 + 0.3 };
    b.cylindre(0.1, 0.1, 0.03, 12, '#f3ead8', { ...o, x: -0.17, y: 0.86 }).cylindre(0.1, 0.1, 0.03, 12, '#f3ead8', { ...o, x: -0.37, y: 0.92 })
      .piece(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), '#2a1a14', { ...o, x: -0.27, deformer: sablier(0.2) })
      .baton([-0.17, 0.83, 0.18], [-0.37, 0.89, 0.18], 0.012, '#e8732e', 4, { trait: false });
  } else if (I === 'otsuzumi') {
    const o = { y: 0.5, z: 0.06, rz: PI / 2 };
    b.cylindre(0.11, 0.11, 0.03, 12, '#f3ead8', { ...o, x: 0.2 }).cylindre(0.11, 0.11, 0.03, 12, '#f3ead8', { ...o, x: 0.42 })
      .piece(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 10), '#2a1a14', { ...o, x: 0.31, deformer: sablier(0.22) });
  } else if (I === 'taiko') {
    // le tambour plat sur son petit support, devant les genoux
    b.cylindre(0.16, 0.16, 0.12, 14, '#3a2420', { y: 0.46, z: 0.36, rx: -0.25 })
      .cylindre(0.165, 0.165, 0.02, 14, '#f3ead8', { y: 0.53, z: 0.34, rx: -0.25, trait: false });
    for (const s of [-1, 1]) b.baton([s * 0.12, 0.3, 0.42], [s * 0.1, 0.44, 0.3], 0.015, '#3a2420', 4);
  } else if (I === 'eventail') {
    // l'éventail fermé, posé à plat devant les genoux (le chœur)
    b.boite(0.3, 0.025, 0.04, '#3a2420', { y: 0.32, z: 0.3, ry: 0.1 });
  }
  if (D) morceaux.push({ geo: b.fin(0, false).geometrie, matrice: null, os: OS.corps });
  else corps.add(maillage(b.fin(0, false)));
  // la sasara (binzasara) de la kokiriko : une centaine de lamelles de bois enfilées en arc (ici, une vingtaine), tenue
  // par ses deux poignées ; elle monte, descend et claque pendant la danse (voir animer)
  let sasara = null;
  if (I === 'sasara') {
    const sa = atelier();
    for (let k = 0; k <= 22; k++) {
      const a = PI * (k / 22);
      sa.boite(0.011, 0.11, 0.045, k % 2 ? '#e8d29a' : '#d9bf80', { x: Math.cos(a) * 0.15, y: Math.sin(a) * 0.15, rz: a - PI / 2, trait: k % 4 === 0 });
    }
    for (const sx of [-1, 1]) {
      sa.cylindre(0.017, 0.017, 0.09, 6, '#5a3a24', { x: sx * 0.15, y: -0.04 })
        .baton([sx * 0.15, -0.085, 0], [sx * 0.17, -0.2, 0.02], 0.006, sx > 0 ? '#d8302c' : '#f3efe4', 3, { trait: false });
    }
    sasara = pivot(ctx, 0, 0.6, 0.25, maillage(sa.fin(0, false)));
    corps.add(sasara);
  }

  // les bras (pivot à l'épaule) : manche, avant-bras, main ; les larges manches d'un kimono
  const bras = [-1, 1].map((s, i) => {
    const a = D ? D.bras(plusDeRangs(THREE, atelier()), s) : atelier();
    // (2026-10-24 : la manche de kimono qui pend, arrondie ; la main a son pouce, comme celle du voyageur)
    const main = (y) => a.ovale(0.05, T.peau, { y, z: 0.01, sx: 0.8, sy: 1.08 }, 10).ovale(0.021, T.peau, { x: -s * 0.024, y: y + 0.024, z: 0.035, sy: 1.4, rx: 0.3, trait: false }, 6);
    if (D) {
      // (déjà faits)
    } else if (T.manches === 'kimono') {
      a.cylindre(0.07, 0.075, 0.22, 10, T.haut, { y: -0.1 })
        .ovale(0.15, T.haut, { x: s * 0.015, y: -0.17, z: -0.03, sx: 0.5, sy: 0.95, sz: 0.78 }, 12)
        .cylindre(0.05, 0.05, 0.06, 10, T.col || T.haut, { y: -0.245, trait: false });
      main(-0.29);
    } else {
      const longues = T.manches === 'longues';
      a.cylindre(0.06, 0.065, longues ? 0.26 : 0.13, 10, T.haut, { y: longues ? -0.11 : -0.05 })
        .cylindre(0.045, 0.05, 0.17, 8, longues ? T.haut : T.peau, { y: -0.18 });
      if (!longues) a.cylindre(0.066, 0.066, 0.025, 10, T.haut, { y: -0.115, trait: false });
      main(-0.3);
    }
    if (T.canne && s === 1) a.baton([0, -0.3, 0.02], [0.02, -0.72, 0.12], 0.022, '#7a5232', 6);
    if (T.pose === 'danse' && s === -1) {
      // l'éventail ouvert du nō (chūkei) : un demi-disque doré au cœur rouge, tenu par la main
      a.piece(new THREE.CircleGeometry(0.3, 14, -PI * 0.35, PI * 0.7), P.or, { y: -0.3, z: 0.05, rx: -PI / 2, ry: PI / 2, teinte: (x, y, z) => (Math.hypot(x, z) < 0.12 ? '#c8372d' : P.or) })
        .baton([0, -0.3, 0.02], [0, -0.3, 0.32], 0.012, '#3a2420', 4, { trait: false });
    }
    if (T.instrument === 'taiko') a.baton([0, -0.3, 0.02], [0, -0.32, 0.26], 0.012, '#3a2420', 4, { trait: false });
    if (T.instrument === 'suzu' && s === -1) {
      // les grelots du kagura (kagura-suzu) : un manche, trois étages de petites cloches d'or autour d'une tige, et les
      // rubans des cinq couleurs qui pendent du manche
      a.baton([0, -0.28, 0.02], [0, -0.5, 0.02], 0.011, '#c8302c', 5, { trait: false });
      for (const [y, n, r] of [[-0.44, 7, 0.036], [-0.475, 5, 0.026], [-0.505, 3, 0.014]]) {
        for (let k = 0; k < n; k++) a.boule(0.014, P.or, { x: Math.cos((k / n) * 2 * PI) * r, y, z: 0.02 + Math.sin((k / n) * 2 * PI) * r, trait: false }, 1);
      }
      ['#2f6fb0', '#f2c443', '#e8452e', '#f4f0e6', '#5aa64a'].forEach((c, k) => a.boite(0.012, 0.2, 0.004, c, { x: (k - 2) * 0.012, y: -0.18, z: 0.035 + (k % 2) * 0.004, rz: (k - 2) * 0.06, trait: false }));
    }
    if (T.instrument === 'suzu' && s === 1) {
      // le gohei : un bâton blanc d'où pendent des bandes de papier pliées en zigzag
      a.baton([0, -0.28, 0.02], [0, -0.66, 0.02], 0.01, '#f4f0e6', 5, { trait: false });
      for (const dx of [-1, 1]) for (let k = 0; k < 4; k++) a.boite(0.05, 0.05, 0.006, '#fbfaf4', { x: dx * (0.03 + (k % 2) * 0.02), y: -0.6 + k * 0.045, z: 0.02, rz: dx * (k % 2 ? 0.4 : -0.4), trait: false });
    }
    // les baguettes de la kokiriko : deux bâtons de bambou peints, un dans chaque main
    if (T.instrument === 'kokiriko') a.baton([0, -0.3, 0.02], [-s * 0.02, -0.34, 0.25], 0.011, '#d8c27a', 5, { trait: false }).boite(0.026, 0.026, 0.03, '#d8302c', { x: -s * 0.018, y: -0.337, z: 0.21, trait: false });
    // (le Pavillon d'or, 2026-10-26) le petit drapeau de la guide, levé ; les longues cisailles du jardinier qui taille un pin ;
    // le pinceau du moine des goshuin
    // (le bâton et les lames prolongent le bras au-delà de la main : le bras levé, ils montent)
    if (T.pose === 'drapeau' && s === -1) a.baton([0, -0.3, 0.02], [0, -1.22, 0.04], 0.009, '#3a3a40', 4).boite(0.006, 0.14, 0.22, '#e8702a', { y: -1.12, z: 0.15, trait: false }).boule(0.016, '#e8b941', { y: -1.24, z: 0.04, trait: false }, 0);
    if (T.pose === 'tailler' && s === -1) {
      for (const d of [-1, 1]) a.baton([d * 0.01, -0.3, 0.03], [d * 0.035, -0.78, 0.05], 0.01, '#a8b0b8', 4, { trait: false });
      a.baton([0, -0.27, 0.03], [0, -0.36, 0.03], 0.018, '#7a5232', 5);
    }
    // (2026-11-19, Sumi, le peintre d'Inkami : pose 'peindre') son pinceau prolonge la main : le manche de bambou, la touffe noire d'encre
    if (T.pose === 'peindre' && s === -1) a.baton([0, -0.27, 0.03], [0, -0.52, 0.03], 0.009, '#b89a5e', 5, { trait: false }).cone(0.017, 0.075, 6, '#15100e', { y: -0.555, z: 0.03, rx: PI, trait: false });
    if (T.instrument === 'pinceau' && s === -1) a.baton([0, -0.3, 0.03], [0.01, -0.25, 0.2], 0.008, '#4a3020', 4, { trait: false }).cone(0.012, 0.04, 5, '#1c1714', { x: 0.01, y: -0.255, z: 0.215, rx: PI / 2, trait: false });
    // la canne à pêche (la main droite, la gauche dessous) : la poignée de liège, le scion, le moulinet sous la canne ; la
    // ligne, de la pointe jusqu'à l'eau visée (T.ligne), droite (2026-10-29, Motonosumi : sa canne lui sortait de la tête, et
    // la ligne tombait sur les rochers)
    if (T.pose === 'peche' && s === -1) {
      const ca = Math.cos(PECHE_BRAS), sa = Math.sin(PECHE_BRAS), k = T.taille || 1;
      // (du corps au bras, tourné de PECHE_BRAS autour de x, et retour)
      const versBras = ([x, y, z]) => [x, y * ca + z * sa, -y * sa + z * ca], versCorps = ([x, y, z]) => [x, y * ca - z * sa, y * sa + z * ca];
      const d = versBras([0, Math.sin(PECHE_ANGLE), Math.cos(PECHE_ANGLE)]), h = [0, -0.3, 0.03], pt = (f) => h.map((v, i) => v + d[i] * f);
      a.baton(pt(-0.3), pt(0.22), 0.022, '#c8a070', 5).baton(pt(0.22), pt(PECHE_CANNE), 0.011, '#2a2a30', 5, { trait: false });
      const sous = versBras([0, -Math.cos(PECHE_ANGLE), Math.sin(PECHE_ANGLE)]), m = pt(0.12).map((v, i) => v + sous[i] * 0.07);
      a.cylindre(0.045, 0.045, 0.05, 10, '#9aa0a6', { x: m[0], y: m[1], z: m[2], rz: PI / 2, trait: false });
      if (T.ligne) {
        // (la pointe dans le corps : l'épaule, plus la pointe tournée ; le point d'eau, à la même distance de côté que l'épaule)
        const p = versCorps(pt(PECHE_CANNE)), pointe = [s * 0.205 + p[0], 0.75 + p[1], p[2]], eau = [s * 0.205, -T.ligne.bas / k, T.ligne.loin / k];
        const v = versBras(eau.map((c, i) => c - pointe[i])), b = pt(PECHE_CANNE);
        a.baton(b, b.map((c, i) => c + v[i]), 0.004, '#eef0ee', 3, { trait: false });
      }
    }
    // le balai de bambou (la main droite) : le long manche, la touffe de brindilles au bout
    if (T.pose === 'balai' && s === -1 && !D) {
      a.baton([0, -0.28, 0.02], [0.06, -0.92, 0.36], 0.014, '#b8955a', 5)
        .cone(0.13, 0.36, 9, '#c9a65a', { x: 0.075, y: -1.06, z: 0.43, rx: PI - 0.5, sz: 0.4 });
    }
    // la grande torche du tengu de Narazawa (2026-11-20, Iiyama : plus de deux mètres) : une perche dans le prolongement du bras, et au bout une
    // botte de paille et de roseaux liée de cordes, plus large vers sa pointe ; sa flamme et ses braises : le lieu (iiyama.js), au repère « torche-bout »
    if (T.pose === 'torche' && s === -1) {
      a.baton([0, -0.14, 0.03], [0, -1.72, 0.03], 0.022, '#6a4a30', 6)
        .cylindre(0.065, 0.135, 0.66, 9, '#c8a65a', { y: -2.03, z: 0.03 });
      for (const y of [-1.8, -2.0, -2.2]) a.cylindre(0.1 + (-1.8 - y) * 0.09, 0.105 + (-1.8 - y) * 0.09, 0.03, 9, '#8a6a3a', { y, z: 0.03, trait: false });
    }
    const br = pivot(ctx, s * 0.205, 0.75, 0, D ? null : maillage(a.fin(0, false)));
    if (D) membreDoux('bras', i, br, BRAS.haut, BRAS.bas, {}, () => a);
    br.rotation.z = s * 0.12;
    corps.add(br);
    if (T.pose === 'torche' && s === -1) { const bout = new THREE.Object3D(); bout.name = 'torche-bout'; bout.position.set(0, -2.3, 0.03); (D ? membres.bras[0].prise : br).add(bout); }
    return br;
  });

  // la tête (pivot au cou) : le visage (2026-10-24, comme celui du voyageur : la mâchoire qui s'affine, de grands yeux
  // — l'iris, son reflet clair en bas, la pupille, deux reflets, le trait des cils —, ou plissés en arc pour les
  // anciens ; des sourcils de la couleur des cheveux, un petit nez, un sourire, les joues roses), cheveux, chapeau,
  // lunettes. Les yeux ne clignent pas (ils seraient des morceaux à part : plus d'appels de dessin par passant).
  const R = 0.3, CY = 0.25;
  const surVisage = (lx, ly, ecart = 0) => {
    const ry = Math.asin(lx / R), rx = -Math.asin(ly / (R * Math.cos(ry))), z = Math.sqrt(R * R - lx * lx - ly * ly) + ecart;
    return { x: lx, y: CY + ly, z, rx, ry };
  };
  const machoire = (x, y, z) => (y < 0 ? [x * (1 + 0.14 * (y / R)), y * 1.03, z * (1 + 0.05 * (y / R))] : [x, y, z]);
  const t = D ? D.tete(atelier()) : atelier()
    .ovale(R, T.peau, { y: CY, sx: 1.04, deformer: machoire }, 18)
    .ovale(0.05, T.peau, { x: -0.3, y: 0.22, sz: 0.6 }, 8)
    .ovale(0.05, T.peau, { x: 0.3, y: 0.22, sz: 0.6 }, 8);
  const SOURCILS = T.coiffure === 'chauve' || /^#[cdef]/i.test(T.cheveux || '') ? '#8a7f74' : T.cheveux;
  const cercle = (r, c, o, n = 14) => t.piece(new THREE.CircleGeometry(r, n), c, { trait: false, ...o });
  if (!D) for (const s of [-1, 1]) {
    t.ovale(0.034, P.joue, { ...surVisage(s * 0.168, -0.088, -0.004), sx: 1.3, sy: 0.62, sz: 0.25, trait: false }, 8);
    // (sourcils 'epais' : deux barres pleines, presque droites, un peu plus basses vers le nez — ceux du peintre d'Inkami ; sinon un arc fin)
    if (T.sourcils === 'epais') t.ovale(0.05, SOURCILS, { ...surVisage(s * 0.108, 0.072, 0), sx: 1, sy: 0.3, sz: 0.13, rz: s * 0.07, trait: false }, 8);
    else t.piece(new THREE.TorusGeometry(0.042, 0.0068, 3, 8, PI * 0.6), SOURCILS, { ...surVisage(s * 0.108, 0.075, 0.002), rz: PI * 0.2 - s * 0.08, trait: false });
    if (T.masque) continue;
    const q = surVisage(s * 0.104, -0.022, 0.001), sur = (dx, dy, dz) => {
      // (un point du plan de l'œil, tourné comme lui : la rotation y, puis x, comme les angles d'Euler « XYZ »)
      const cy = Math.cos(q.ry), sy = Math.sin(q.ry), cx = Math.cos(q.rx), sx = Math.sin(q.rx);
      const x1 = dx * cy + dz * sy, z1 = -dx * sy + dz * cy;
      return { x: q.x + x1, y: q.y + dy * cx - z1 * sx, z: q.z + dy * sx + z1 * cx, rx: q.rx, ry: q.ry };
    };
    if (T.yeux === 'plisses') {
      // les yeux plissés d'un sourire : un arc
      t.piece(new THREE.TorusGeometry(0.034, 0.008, 3, 9, PI * 0.8), P.oeil, { ...sur(0, -0.01, 0.002), rz: PI * 0.1, trait: false });
    } else {
      cercle(0.042, P.oeil, { ...sur(0, 0, 0), sx: 0.84, sy: 1.2 });
      cercle(0.028, T.iris || '#8a5a3a', { ...sur(0, -0.024, 0.001), sx: 0.95, sy: 0.5 });
      cercle(0.022, '#1a1214', { ...sur(0, 0.005, 0.002), sx: 0.8, sy: 1.1 });
      cercle(0.012, P.reflet, { ...sur(s * 0.012, 0.022, 0.003) }, 10);
      cercle(0.006, P.reflet, { ...sur(-s * 0.01, -0.02, 0.003) }, 8);
      t.piece(new THREE.TorusGeometry(0.04, 0.0068, 3, 12, PI), P.oeil, { ...sur(0, 0.003, 0.003), sx: 0.9, sy: 1.22, sz: 0.5, trait: false });
    }
  }
  if (!T.masque && !D) {
    t.ovale(0.011, '#f0b796', { ...surVisage(0, -0.07, -0.002), sz: 0.6, trait: false }, 6)
      .piece(new THREE.TorusGeometry(0.021, 0.0055, 3, 8, PI * 0.72), '#a8443c', { ...surVisage(0, -0.112, 0.001), rz: PI * 1.14, trait: false });
  }
  if (T.lunettes && !D) {
    for (const s of [-1, 1]) t.piece(new THREE.TorusGeometry(0.06, 0.009, 4, 14), '#3a3236', { x: s * 0.105, y: 0.22, z: 0.29, trait: false });
    t.boite(0.07, 0.012, 0.01, '#3a3236', { y: 0.235, z: 0.3, trait: false });
  }
  if (T.masque === 'okame') {
    // le masque d'Okame (Uzume, la déesse qui dansa devant la grotte d'Amaterasu) : un visage tout rond, les joues
    // pleines et roses, les yeux plissés de rire, les deux sourcils peints en haut du front, la toute petite bouche rouge
    const MQ = '#fbf6ee';
    t.ovale(0.212, MQ, { y: 0.2, z: 0.115, sx: 1.12, sy: 1.08, sz: 0.95 }, 16);
    for (const s of [-1, 1]) {
      t.ovale(0.07, '#f2b4ab', { x: s * 0.115, y: 0.13, z: 0.25, sx: 1.15, sy: 0.85, sz: 0.4, trait: false }, 10)
        .piece(new THREE.TorusGeometry(0.03, 0.007, 3, 9, PI * 0.8), '#2a2420', { x: s * 0.07, y: 0.235, z: 0.312, rz: PI * 0.1, trait: false })
        .ovale(0.022, '#2a2420', { x: s * 0.065, y: 0.36, z: 0.285, sx: 1.3, sy: 0.7, sz: 0.4, trait: false }, 6);
    }
    t.ovale(0.016, '#c8372d', { y: 0.085, z: 0.31, sx: 1.2, sy: 0.75, sz: 0.5, trait: false }, 6);
  } else if (T.masque === 'tajikarao') {
    // le masque de Tajikarao (le dieu de la force, qui arracha la porte de la grotte) : rouge, les sourcils épais froncés,
    // les grands yeux d'or, le gros nez, la bouche ouverte qui crie, ses dents
    const MQ = '#c8402c';
    t.ovale(0.212, MQ, { y: 0.2, z: 0.12, sx: 1.06, sy: 1.14, sz: 0.95 }, 16);
    for (const s of [-1, 1]) {
      t.boite(0.12, 0.034, 0.03, '#2a2420', { x: s * 0.075, y: 0.315, z: 0.29, rz: s * 0.38 })
        .ovale(0.036, '#f2c443', { x: s * 0.075, y: 0.245, z: 0.3, sx: 1.25, sy: 0.9, sz: 0.4, trait: false }, 8)
        .ovale(0.016, '#2a2420', { x: s * 0.075, y: 0.245, z: 0.316, sz: 0.4, trait: false }, 6);
    }
    t.ovale(0.045, '#b8362a', { y: 0.17, z: 0.315, sx: 1.25, sy: 0.85, sz: 0.65 }, 8)
      .ovale(0.05, '#3a1414', { y: 0.075, z: 0.29, sx: 1.6, sy: 0.75, sz: 0.5, trait: false }, 8)
      .boite(0.1, 0.018, 0.012, '#f4f0e6', { y: 0.098, z: 0.312, trait: false });
  } else if (T.masque === 'tengu') {
    // le masque du grand tengu (2026-11-20, le grand tengu de Narazawa, à la fête de la neige d'Iiyama) : masqueTengu
    masqueTengu(THREE, t, 1);
  } else if (T.masque) {
    // le masque blanc (ko-omote) : un ovale un peu plus petit que le visage, les sourcils peints haut sur le
    // front, les yeux fendus, la petite bouche rouge
    const MQ = '#f7f1e6';
    t.ovale(0.2, MQ, { y: 0.21, z: 0.12, sy: 1.28, sz: 0.95 }, 14);
    for (const s of [-1, 1]) {
      t.ovale(0.028, '#2a2420', { x: s * 0.075, y: 0.37, z: 0.27, sy: 0.55, sz: 0.4, trait: false }, 6)
        .boite(0.06, 0.012, 0.01, '#2a2420', { x: s * 0.08, y: 0.24, z: 0.305, rz: s * 0.12, trait: false });
    }
    t.ovale(0.022, '#c8372d', { y: 0.075, z: 0.29, sx: 1.4, sy: 0.6, sz: 0.5, trait: false }, 6);
  }
  const C1 = T.cheveux;
  // (la crinière du kagura, la chevelure du grand tengu, la perruque du nō : les mêmes dans les deux styles ; le reste, formes.js)
  const coiffeD = D && !['criniere', 'tengu', 'kazura'].includes(T.coiffure);
  if (coiffeD) D.cheveux(t);
  else if (T.coiffure === 'chauve') {
    // le crâne dégarni : une couronne de cheveux derrière et sur les côtés, d'une tempe à l'autre, au-dessus des oreilles
    // (un peu plus bas derrière, vers la nuque), ses deux bouts arrondis ; le front et le visage dégagés. (Avant le
    // 2026-10-29, l'arc tournait du mauvais côté : la couronne passait devant le visage, à la hauteur des yeux — « la
    // calvitie au milieu des yeux » — et s'ouvrait derrière.)
    const ARC = PI * 1.2, PENTE = 0.2, RC = 0.27, Y0 = CY + 0.05, zb = -RC * Math.cos(ARC / 2);
    t.piece(new THREE.TorusGeometry(RC, 0.065, 8, 18, ARC), C1, { y: Y0, rx: PI / 2 - PENTE, rz: -PI / 2 - ARC / 2 });
    for (const s of [-1, 1]) t.ovale(0.065, C1, { x: s * RC * Math.sin(ARC / 2), y: Y0 + zb * Math.sin(PENTE), z: zb * Math.cos(PENTE) }, 10);
    // sous elle, derrière les oreilles, les cheveux descendent jusqu'à la nuque (seule, de dos, on aurait dit un bandeau)
    t.piece(new THREE.SphereGeometry(R * 1.027, 10, 5, PI * 1.11, PI * 0.78, PI * 0.5, PI * 0.28), C1, { y: CY, sx: 1.04, deformer: machoire });
  } else if (T.coiffure !== 'rase') {
    // une calotte inclinée vers l'arrière (le front dégagé) et des mèches sur le front
    t.piece(new THREE.SphereGeometry(0.318, 18, 10, 0, 2 * PI, 0, PI * 0.56), C1, { y: 0.25, rx: -0.42 });
    for (const [x, rz, l] of [[-0.17, 0.5, 0.13], [-0.085, 0.24, 0.16], [0, 0, 0.15], [0.085, -0.26, 0.16], [0.17, -0.52, 0.13]]) {
      t.cone(0.06, l, 4, C1, { x, y: CY + 0.16, z: 0.258 - Math.abs(x) * 0.35, rx: PI - 0.55, rz, sz: 0.5 });
    }
    for (const s of [-1, 1]) t.cone(0.045, 0.12, 4, C1, { x: s * 0.27, y: CY + 0.03, z: 0.07, rx: PI - 0.15, rz: s * 0.2, sz: 0.5 });
  }
  if (coiffeD) {
    // (déjà faite)
  } else if (T.coiffure === 'nattes') {
    t.ovale(0.27, C1, { y: 0.14, z: -0.1, sx: 1.05, sy: 1.0, sz: 0.85 }, 14);
    for (const s of [-1, 1]) t.ovale(0.075, C1, { x: s * 0.29, y: 0.02, z: -0.04, sy: 1.6 }, 10).ovale(0.03, P.ruban, { x: s * 0.29, y: 0.14, z: -0.03 }, 8);
  } else if (T.coiffure === 'queue') {
    // les longs cheveux noués bas dans le dos par un papier blanc (les miko)
    t.ovale(0.27, C1, { y: 0.16, z: -0.1, sx: 1.05, sy: 1.0, sz: 0.85 }, 14)
      .baton([0, -0.02, -0.24], [0, -0.42, -0.26], 0.065, C1, 8)
      .boite(0.1, 0.07, 0.04, P.blanc, { y: -0.08, z: -0.29 });
  } else if (T.coiffure === 'chignon') {
    t.ovale(0.26, C1, { y: 0.17, z: -0.1, sx: 1.05, sz: 0.85 }, 14).boule(0.11, C1, { y: 0.5, z: -0.2 }, 1);
  } else if (T.coiffure === 'criniere') {
    // la crinière du kagura : une grande masse de cheveux qui se dresse autour du masque et retombe dans le dos
    t.ovale(0.3, C1, { y: 0.2, z: -0.08, sx: 1.12, sy: 1.06, sz: 0.95 }, 14)
      .boite(0.52, 0.72, 0.1, C1, { y: -0.24, z: -0.26, rx: 0.1 });
    for (let k = 0; k < 15; k++) {
      // des mèches en pointe, tout autour du haut et de l'arrière de la tête
      const a = -PI * 0.92 + (k / 14) * PI * 1.84, e = 0.25 + 0.55 * ((k * 0.618) % 1);
      const dx = Math.sin(a) * Math.cos(e), dy = Math.sin(e), dz = -Math.cos(a) * Math.cos(e) * 0.9 - 0.1;
      const l = 0.22 + 0.1 * ((k * 0.37) % 1), n = Math.hypot(dx, dy, dz);
      t.cone(0.075, l, 4, C1, { x: (dx / n) * (0.3 + l * 0.35), y: CY + (dy / n) * (0.3 + l * 0.35), z: (dz / n) * (0.3 + l * 0.35), rx: Math.acos(dy / n) * (dz > 0 ? 1 : -1), rz: -Math.atan2(dx, dy) * 0.6, sz: 0.55 });
    }
  } else if (T.coiffure === 'tengu') {
    // la grande chevelure du grand tengu (2026-11-20, Iiyama) : une masse sur le crâne, qui déborde autour du masque, et de longues mèches en
    // pointe qui tombent dans le dos (seulement dans le dos : sur les côtés, ses bras qui tournoient les traversaient) ; sur le front, le tokin
    // noir des yamabushi, le petit bonnet à douze plis. (Avant, la crinière en épis du kagura, brune : une boule hérissée autour du masque.)
    t.ovale(0.31, C1, { y: 0.25, z: -0.07, sx: 1.13, sy: 1.04, sz: 0.98 }, 14);
    for (let k = 0; k < 9; k++) {
      const a = -0.9 + (k / 8) * 1.8, l = 0.5 + 0.14 * ((k * 0.618) % 1), x = Math.sin(a) * 0.25, z = -Math.cos(a) * 0.24 - 0.07;
      t.cone(0.09, l, 5, C1, { x, y: CY - 0.02 - l / 2, z, rx: PI - 0.12, rz: -x * 0.4, sz: 0.55 });
    }
    t.cylindre(0.07, 0.085, 0.085, 12, '#1e1c22', { y: CY + 0.31, z: 0.15, rx: 0.41 }).boule(0.03, '#f4f0e6', { y: CY + 0.365, z: 0.174 }, 1);
  } else if (T.coiffure === 'kazura') {
    // la perruque du nō : de longs cheveux noirs qui tombent dans le dos, et le bandeau rouge et or
    t.ovale(0.28, C1, { y: 0.14, z: -0.09, sx: 1.06, sy: 1.02, sz: 0.88 }, 14)
      .boite(0.4, 0.62, 0.08, C1, { y: -0.2, z: -0.24, rx: 0.08 })
      .piece(new THREE.TorusGeometry(0.315, 0.022, 5, 22), '#c8372d', { y: 0.37, rx: PI / 2 - 0.22, teinte: (x) => (Math.floor(x * 30 + 50) % 3 ? '#c8372d' : P.or) });
  }
  const H = T.chapeau, chapeauD = D && H ? FD.couvreChef(THREE, atelier, H, P) : null;
  if (chapeauD) morceaux.push({ geo: chapeauD.fin.geometrie, matrice: chapeauD.matrice.premultiply(placer(0, YT, 0)), os: OS.tete });
  else if (H?.sorte === 'casquette') {
    t.piece(new THREE.SphereGeometry(0.33, 18, 8, 0, 2 * PI, 0, PI / 2), H.c, { y: 0.32, rx: -0.14 })
      .piece(new THREE.CylinderGeometry(0.23, 0.23, 0.024, 18, 1, false, -PI / 2, PI), H.c2, { y: 0.35, z: 0.2, rx: -0.12 })
      .boule(0.035, H.c2, { y: 0.655, z: -0.045 }, 1);
  } else if (H?.sorte === 'soleil' || H?.sorte === 'paille') {
    t.cylindre(0.46, 0.46, 0.022, 24, H.c, { y: 0.47, rx: -0.12 })
      .cylindre(0.235, 0.27, 0.17, 20, H.c, { y: 0.56, z: -0.012, rx: -0.12 })
      .cylindre(0.276, 0.276, 0.05, 20, H.c2, { y: 0.51, z: -0.008, rx: -0.12 });
  } else if (H?.sorte === 'eboshi') {
    // le haut chapeau noir laqué des prêtres shintō, et son cordon blanc
    t.piece(new THREE.CylinderGeometry(0.15, 0.2, 0.42, 14), H.c, { y: 0.66, z: -0.05, rx: -0.2, sz: 0.75 })
      .boule(0.12, H.c, { y: 0.86, z: -0.1, sz: 0.6 }, 1)
      .baton([-0.27, 0.25, 0.04], [0, 0.0, 0.2], 0.012, P.blanc, 4).baton([0.27, 0.25, 0.04], [0, 0.0, 0.2], 0.012, P.blanc, 4);
  } else if (H?.sorte === 'ecolier') {
    // le chapeau jaune des écoliers japonais, pour qu'on les voie de loin
    t.piece(new THREE.SphereGeometry(0.335, 18, 8, 0, 2 * PI, 0, PI / 2), H.c, { y: 0.3, rx: -0.1, sy: 0.85 })
      .cylindre(0.4, 0.4, 0.02, 20, H.c, { y: 0.32, rx: -0.1 });
  } else if (H?.sorte === 'foulard') {
    t.piece(new THREE.SphereGeometry(0.33, 18, 8, 0, 2 * PI, 0, PI * 0.55), H.c, { y: 0.3, rx: -0.3 })
      .cone(0.09, 0.14, 4, H.c, { y: 0.28, z: -0.3, rx: -PI / 2 - 0.4 });
  } else if (H?.sorte === 'bob') {
    t.cylindre(0.26, 0.31, 0.2, 18, H.c, { y: 0.55, rx: -0.1 }).cylindre(0.42, 0.42, 0.02, 20, H.c, { y: 0.46, rx: -0.1 });
  } else if (H?.sorte === 'tengan') {
    // la petite couronne d'or des êtres célestes (la danse de « Hagoromo »)
    t.cylindre(0.13, 0.15, 0.05, 12, P.or, { y: 0.55, z: 0.03, rx: -0.2 })
      .cone(0.05, 0.13, 6, P.or, { y: 0.64, z: 0.05 })
      .boule(0.035, '#e8452e', { y: 0.72, z: 0.06 }, 1);
  } else if (H?.sorte === 'sugegasa') {
    // le chapeau de paille conique des paysans (sugegasa), et son cordon sous le menton
    t.cone(0.52, 0.26, 20, H.c, { y: 0.63, rx: -0.08, teinte: (x, y, z) => (Math.floor(Math.hypot(x, z) / 0.06) % 2 ? H.c : H.c2 || H.c) })
      .baton([-0.27, 0.42, 0.04], [0, 0.02, 0.17], 0.008, '#5a3a24', 4, { trait: false }).baton([0.27, 0.42, 0.04], [0, 0.02, 0.17], 0.008, '#5a3a24', 4, { trait: false });
  } else if (H?.sorte === 'bandeau') {
    t.piece(new THREE.TorusGeometry(0.31, 0.035, 5, 20), H.c, { y: 0.38, rx: PI / 2 - 0.25 })
      .boite(0.08, 0.06, 0.06, H.c, { y: 0.44, z: -0.3 });
  } else if (H?.sorte === 'taches') {
    chapeauTaches(THREE, t, H);
  } else if (H?.sorte === 'bonnet') {
    // le bonnet de laine (Iiyama, 2026-11-20) : enfoncé jusqu'aux oreilles, son revers, son pompon
    t.piece(new THREE.SphereGeometry(0.335, 18, 8, 0, 2 * PI, 0, PI * 0.5), H.c, { y: 0.3, rx: -0.13, sy: 0.98 })
      .piece(new THREE.TorusGeometry(0.325, 0.048, 6, 20), H.c2 || H.c, { y: 0.305, rx: PI / 2 - 0.13 })
      .boule(0.088, H.c2 || '#f4f2ea', { y: 0.665, z: -0.045 }, 1);
  } else if (H?.sorte === 'oreilles') {
    // le bonnet à rabats (les oreilles au chaud), son revers de fourrure claire
    t.piece(new THREE.SphereGeometry(0.335, 18, 8, 0, 2 * PI, 0, PI * 0.5), H.c, { y: 0.3, rx: -0.13, sy: 0.92 })
      .piece(new THREE.TorusGeometry(0.325, 0.05, 6, 20), H.c2 || '#e8e0d0', { y: 0.305, rx: PI / 2 - 0.13 });
    for (const s of [-1, 1]) t.ovale(0.12, H.c, { x: s * 0.31, y: 0.16, z: -0.02, sx: 0.4, sy: 1.25, sz: 0.9 }, 8);
  }
  if (T.barbe) barbeCourte(THREE, t, T.barbe, { R, CY, machoire, surVisage });
  const tete = pivot(ctx, 0, 0.82, 0, D ? null : maillage(t.fin(0, false)));
  corps.add(tete);
  let K = null, fondu = null, marcheur = null, visageBouche = null, visageYeux = null, visageTraits = null, vivant = null, peau = null;
  if (D) {
    const y1 = CY + FD.YEUX.y, y2 = CY - 0.148;
    visageYeux = pivot(ctx, 0, y1, 0); visageBouche = pivot(ctx, 0, y2, 0); visageTraits = pivot(ctx, 0, CY, 0);
    tete.add(visageYeux, visageBouche, visageTraits);
    morceaux.push({ geo: t.fin(0, false).geometrie, matrice: placer(0, YT, 0), os: OS.tete });
    if (!T.masque) {
      const q = FD.surVisage(0, -0.148, 0.006);
      morceaux.push({ geo: D.yeux(atelier()).fin(0, false).geometrie, matrice: placer(0, YT, 0), os: OS.yeux },
        { geo: D.bouche(atelier()).fin(0, false).geometrie, matrice: placer(q.x, YT + q.y, q.z).multiply(new THREE.Matrix4().makeRotationX(q.rx)), os: OS.bouche });
    }
    const os = [corps, tete, visageYeux, visageBouche, ...membres.bras.flatMap((m) => [m.haut, m.bas, m.bout]), ...membres.jambes.flatMap((m) => [m.haut, m.bas, m.bout]), ...(evase ? [evase.haut, ...evase.pans] : []), ...(balai ? [balai] : []), visageTraits];
    if (!T.masque) morceaux.push({ geo: D.traits(atelier()).fin(0, false).geometrie, matrice: placer(0, YT, 0), os: os.length - 1 });
    if (balai) {
      const a = atelier().baton([0, 0, 0], [0, -0.62, 0], 0.0125, '#c9a765', 8);
      for (let k = 0; k < 13; k++) { const t = (k / 13) * 2 * Math.PI, w = 0.55 + 0.45 * ((k * 7) % 5) / 4; a.baton([0.012 * Math.sin(t), -0.55, 0.012 * Math.cos(t)], [0.105 * Math.sin(t) * w, -BALAI + 0.014 * ((k * 3) % 4), 0.05 * Math.cos(t) * w], 0.011, k % 3 ? '#b98f4e' : '#a27a40', 5, { trait: false }); }
      for (const y of [-0.575, -0.62]) a.cylindre(0.024, 0.027, 0.018, 10, '#7a5636', { y, trait: false });
      morceaux.push({ geo: a.fin(0, false).geometrie, matrice: null, os: os.length - 2 });
    }
    // (leur place au repos, dans le repère du personnage : son inverse, pour la peau)
    const repos = [[0, 0, 0], [0, YT, 0], [0, YT + y1, 0], [0, YT + y2, 0], ...[-1, 1].flatMap((s) => [0.75, 0.75 - BRAS.haut, 0.75 - BRAS.haut - BRAS.bas].map((y) => [s * 0.205, y, 0])),
      ...[-1, 1].flatMap((s) => [JAMBE.hanche, JAMBE.hanche - JAMBE.cuisse, JAMBE.cheville].map((y) => [s * 0.085, y, 0])), ...(evase ? [[0, 0.55, 0], ...evase.pans.map((p) => [0, 0.55, p.position.z])] : []), ...(balai ? [[0, 0, 0]] : []), [0, YT + CY, 0]];
    peau = ctx.maillageUni(morceaux, os, repos.map(([x, y, z]) => placer(-x, -y, -z)), racine);
    echelle.add(peau);
    K = creerPosture(THREE, { danseur, corps, jambes, bras, tete, membres });
    marcheur = creerMarcheur();
    fondu = creerFondu(THREE, [danseur, corps, tete, ...jambes, ...bras, ...membres.jambes.flatMap((m) => [m.bas, m.bout]), ...membres.bras.flatMap((m) => [m.bas, m.bout])]);
    visageBouche.scale.set(D.sourit ? 1 : 0.001, D.sourit ? 1 : 0.001, 1);
  }

  let phase = 0, salut = 0, foulee = 0, assis = false;
  const decalage = (T.taille || 1) * 7.3 + (T.haut?.length || 0);

  // ---- Le style doux : la base de chaque image (la marche, l'attente, la parole), avant sa pose à lui (T.pose, la même que dans l'autre style)
  const vie = D ? { clin: 1 + Math.random() * 4, ferme: 0, regardX: 0, regardY: 0, vx: 0, vy: 0, attente: Math.random() * 3, parle: 0, geste: null, t: 0, objet: null, options: {} } : null;
  const mainsAttente = (i, k) => {
    // (les mains jointes devant, dans le dos, ou une main sur la hanche : mêlé à ce que fait le bras)
    const s = i ? 1 : -1, V = bras[i].rotation, B = membres.bras[i].bas.rotation, x0 = V.x, z0 = V.z, b0 = B.x;
    if (D.attente === 1) K.main(i, s * 0.034, 0.545, evase ? 0.235 : 0.215);
    else if (D.attente === 2) { V.x = 0.52; V.z = -s * 0.3; B.x = -0.62; }
    else if (D.attente === 3 && i === 1) { V.x = 0.3; V.z = 0.78; B.x = -1.35; membres.bras[i].bas.rotation.y = -1.15 * k; }
    V.x = x0 + (V.x - x0) * k; V.z = z0 + (V.z - z0) * k; B.x = b0 + (B.x - b0) * k;
  };
  const baseDouce = (dt, vitesse, temps, o) => {
    const m = marcheur.avancer(dt, assis || seiza ? 0 : vitesse / (T.taille || 1), { cap: o.cap, long }), calme = 1 - m.elan, respire = Math.sin(temps * 2.1 + decalage);
    K.remise();
    K.marcher(m);
    K.buste(m.penche + 0.012 * respire * calme + (D.vieux && T.canne ? 0.1 : 0), m.roulis, m.torsion + (T.pose || assis || seiza ? 0 : 0.2 * vie.regardY * calme), m.bassin + (0.004 * respire - 0.006) * calme);
    // (à genoux, assis, dans une pose à lui ou sur sa canne : il garde son aplomb)
    const debout = m.elan < 0.02, penche = K.poids(dt, temps + decalage * 5, debout && !assis && !seiza && !T.pose && !T.canne);
    if (debout && (assis || seiza || T.pose || T.canne)) K.planter([0.012], [-0.006]);
    // les yeux : un clignement de temps en temps, parfois deux de suite
    if ((vie.clin -= dt) < 0) { vie.ferme = 0.13; vie.clin = Math.random() < 0.2 ? 0.28 : 1.8 + Math.random() * 4.2; }
    vie.ferme = Math.max(0, vie.ferme - dt);
    visageYeux.scale.y = vie.ferme && !D.vieux ? Math.max(0.08, Math.abs(vie.ferme / 0.065 - 1)) : 1;
    // le regard : vers le joueur s'il est tout près (o.regard : l'angle), sinon ici et là, chacun à son rythme
    if ((vie.attente -= dt) < 0) { const loin = Math.random() < 0.55; vie.vy = loin ? (Math.random() - 0.5) * 1.1 : 0; vie.vx = loin ? (Math.random() - 0.6) * 0.2 : 0; vie.attente = 1.2 + Math.random() * 3.8; }
    const vise = o.regard != null && calme > 0.5;
    vie.regardY = amorti(vie.regardY, vise ? o.regard : vie.vy * calme, 5, dt); vie.regardX = amorti(vie.regardX, vise ? 0 : vie.vx * calme, 5, dt);
    // la parole : une main qui accompagne, la tête qui approuve, la bouche qui s'ouvre et se ferme
    vie.parle = amorti(vie.parle, o.parle ? 1 : 0, 7, dt);
    const dit = vie.parle > 0.02 ? vie.parle : 0, u = temps * 2.4 + decalage, bas0 = D.sourit ? 1 : 0.001, h = 0.35 + 0.75 * Math.abs(Math.sin(temps * 9 + 1.7 * Math.sin(temps * 3.1)));
    visageBouche.scale.set(bas0 + (1 - bas0) * dit, bas0 + (h - bas0) * dit, 1);
    if (vivant) { visageYeux.scale.setScalar(1e-4); visageBouche.scale.setScalar(1e-4); } else if (visage) visageYeux.scale.x = visageYeux.scale.z = 1;
    if (visage) Object.assign(visage.etat, { vitesse, parle: !!o.parle && !o.cause, cause: !!o.cause, avec: !!o.avec, fuit: !!o.fuit, abrite: averse.k > 0.5, regard: o.regard ?? null, vers: vie.vy * calme, tourne: vie.regardY, leve: vie.regardX });
    if (!seiza && !assis && !T.pose) {
      if (D.attente && calme > 0) for (let i = 0; i < 2; i++) if (!(T.canne && i === 1)) mainsAttente(i, calme * (1 - 0.9 * dit));
      if (dit) {
        const V = bras[0].rotation, B = membres.bras[0].bas.rotation, k = dit * calme;
        V.x += (-0.5 - 0.22 * Math.sin(u) - V.x) * k; V.z += (-0.2 - 0.1 * Math.sin(u * 0.7) - V.z) * k; B.x += (-1.25 + 0.28 * Math.sin(u + 0.8) - B.x) * k;
      }
      if (T.canne) { bras[1].rotation.x = -0.14 + (bras[1].rotation.x) * 0.25; bras[1].rotation.z = 0.12; K.coude(1, 0); }
    }
    tete.rotation.set(-m.penche * 0.7 + vie.regardX + 0.05 * dit * Math.sin(u * 1.3), vie.regardY - m.torsion * 0.8, -m.roulis * 0.6 + penche + 0.03 * dit * Math.sin(u * 0.8));
    return m;
  };
  /** La fin de chaque image : le buste penche autour des hanches, les pans du tissu, le fondu avec la pose d'avant. */
  const finirDouce = (dt) => {
    if (T.pose && !assis && !seiza) {
      const { x, y, z } = corps.rotation, hausse = corps.position.y;
      if (poseLibre) { K.buste(x, z, y, Math.min(hausse, 0.03)); if (balai) balayer(coupBalai); if (!jambes[0].rotation.x && !jambes[1].rotation.x) K.planter([0.02], [-0.02]); }
    }
    // (un parapluie à la main, parapluies.js : ce bras-là le tient, quoi que fasse le reste)
    if (averse.k > 0.01) {
      const b = bras[averse.i], m = membres.bras[averse.i].bas.rotation, x = m.x, y = m.y;
      averse.q.copy(b.quaternion);
      K.main(averse.i, averse.x, averse.y, averse.z);
      averse.r.copy(b.quaternion);
      b.quaternion.slerpQuaternions(averse.q, averse.r, averse.k);
      m.x = x + (m.x - x) * averse.k; m.y = y * (1 - averse.k);
    }
    fondu.apres(dt);
    if (evase && !seiza) for (let i = 0; i < 2; i++) evase.suivre(i, jambes[i].rotation.x, membres.jambes[i].bas.rotation.x, corps.rotation.x);
  };
  let poseLibre = false;
  const averse = D ? { k: 0, i: 0, x: 0, y: 0, z: 0, q: new THREE.Quaternion(), r: new THREE.Quaternion() } : null;
  let rangee = null;

  // Le visage vivant qu'on lui prête quand il est tout près (visages.js) : où il se pose, à quoi il ressemble, ce que fait l'habitant à cette image.
  // mettre : ce visage prend la place du sien (ses yeux, sa bouche, ses joues, ses sourcils se referment dans sa tête), ou, null, le lui rend
  const visage = D && !T.masque ? {
    objet: racine, tete, ancien: D.vieux, clos: !D.sourit, enfant: (T.taille || 1) < 0.85, pose: T.instrument === 'fue' ? 'fue' : T.pose,
    etat: { vitesse: 0, parle: false, cause: false, avec: false, fuit: false, abrite: false, regard: null, vers: 0, tourne: 0, leve: 0 },
    habit: { peau: T.peau, sourcils: D.sourcils, levres: D.sourit ? null : '#a8433e', ancien: D.vieux, bouche: T.barbe ? 0.66 : 0.85, // (la barbe : sa bouche tient dans le rond de la moustache)
      trait: T.sourcils === 'epais' ? { haut: 0.047, long: 0.048, ep: 0.0135, leve: 0.6, arche: 0.15, pente: 0.08 } : { haut: 0.043, long: 0.0295, ep: 0.0062, leve: 0.7, arche: 1, pente: 0 } },
    mettre(objet) {
      vivant = objet;
      visageTraits.scale.setScalar(objet ? 1e-4 : 1);
      if (objet) { echelle.add(objet); objet.skeleton = peau.skeleton; objet.bindMatrix.makeTranslation(0, YT, 0); }
    },
  } : null;
  if (visage) ctx.visages?.push(visage);

  const perso = {
    objet: racine, visage,
    ...(D && {
      /** Ce qu'il tient au-dessus de lui (parapluies.js) : objet, dans le repère du buste ; i : la main (0 : la droite), qui va en x, y, z. */
      porter(objet, i, x, y, z) { corps.add(objet); Object.assign(averse, { i, x, y, z }); },
      /** Le bras se lève (1) ou revient (0). */
      abriter(k) { averse.k = k; },
      /** Il laisse ce qu'il faisait (balayer, tailler) et s'y remet : son balai n'est plus là. */
      ranger(oui) {
        if (oui === (rangee !== null)) return;
        if (oui) { rangee = T.pose; T.pose = null; } else { T.pose = rangee; rangee = null; }
        if (balai) balai.scale.setScalar(oui ? 0.001 : 1);
      },
      /** Sa tête et son chapeau, au repos, dans le repère du buste : { large (de l'axe au bord), bord (à quelle hauteur), points } ; un point sur trois. */
      mesurer() {
        let M = null;
        racine.traverse((m) => {
          const n = m.isSkinnedMesh ? m.skeleton.bones.indexOf(tete) : -1, g = m.geometry;
          if (n < 0 || M) return;
          M = { large: 0, bord: 1.17, points: [] };
          const P = g.attributes.position, I = g.attributes.skinIndex;
          for (let k = 0; k < P.count; k++) {
            if (I.getX(k) !== n) continue;
            const x = P.getX(k), y = P.getY(k);
            if (y > 0.85 && Math.abs(x) > M.large) { M.large = Math.abs(x); M.bord = Math.max(1.05, y); }
            if (k % 3 === 0 && y > 1.1) M.points.push([x, y, P.getZ(k)]);
          }
        });
        return M;
      },
    }),
    /** Une petite courbette (on lui parle, il remercie…). */
    saluer() { salut = 1; },
    /** Assis sur un banc (oui) ou debout : les jambes tendues devant (la racine posée à la hauteur du siège moins ASSIS). */
    asseoir(oui) { assis = oui; },
    /**
     * vitesse : m/s au sol (0 : à l'arrêt) ; temps : secondes. Renvoie le pied qui vient de se poser (1 : la
     * jambe de x > 0, la gauche ; −1 : la droite), ou 0 : un pied touche le sol au bout de chaque balancement.
     */
    animer(dt, vitesse, temps, o = {}) {
      if (!D) return perso.poser(dt, vitesse, temps, o);
      fondu.avant(assis ? 'assis' : vie.geste ? vie.geste : T.pose ? (T.repos ? 'repos' : 'pose') : 'debout', 0.25);
      const pose = perso.poser(dt, vitesse, temps, o);
      finirDouce(dt);
      return pose;
    },
    poser(dt, vitesse, temps, o) {
      const marche = Math.min(1, vitesse / 3.2);
      let pose = 0;
      const respire = Math.sin(temps * 2.2) * 0.008 * (1 - marche);
      salut = Math.max(0, salut - dt * 0.9);
      const courbe = Math.sin(Math.min(1, salut) * PI) * 0.5;
      if (D) {
        const m = baseDouce(dt, vitesse, temps, o);
        pose = m.pose < 0 ? 0 : m.pose ? 1 : -1;
        poseLibre = !!T.pose && !assis && !seiza;
        if (poseLibre) {
          // (sa pose à lui : écrite pour des bras tendus, elle part d'un corps droit)
          const y = tete.rotation.y;
          K.remise();
          for (let i = 0; i < 2; i++) K.coude(i, 0);
          if (marche > 0.02) K.marcher(m);
          corps.position.y = respire; corps.position.z = 0; corps.rotation.set(0.08 * marche + courbe, 0, 0);
          tete.rotation.set(Math.sin(temps * 1.1) * 0.02 + courbe * 0.3, T.pose === 'peche' ? 0 : y * 0.4, 0);
        } else if (courbe) { K.buste(corps.rotation.x + courbe, corps.rotation.z, corps.rotation.y); tete.rotation.x += courbe * 0.3; }
      } else {
        phase += dt * (5 + vitesse * 1.9);
        const f = Math.floor((phase - PI / 2) / PI);
        if (f !== foulee) { foulee = f; if (marche > 0.3) pose = f & 1 ? -1 : 1; }
        const sw = Math.sin(phase) * (long ? 0.4 : 0.62) * marche;
        jambes[0].rotation.x = sw;
        jambes[1].rotation.x = -sw;
        bras[0].rotation.x = -sw * 0.85;
        bras[1].rotation.x = sw * 0.85;
        corps.position.y = Math.abs(Math.cos(phase)) * 0.045 * marche + respire;
        corps.rotation.x = 0.08 * marche + courbe;
        tete.rotation.x = -0.05 * marche + Math.sin(temps * 1.1) * 0.02 * (1 - marche) + courbe * 0.3;
        tete.rotation.z = Math.sin(phase) * 0.04 * marche;
      }
      if (assis) {
        // sur un banc : les jambes devant, un peu tombantes, les mains sur les cuisses
        if (D) {
          K.asseoir(0.06 * Math.sin(temps * 1.6 + decalage) * Math.max(0, Math.sin(temps * 0.27 + decalage)));
          if (courbe) K.buste(courbe, 0, 0, 0.02);
        } else {
          jambes[0].rotation.x = jambes[1].rotation.x = -1.3;
          bras[0].rotation.x = bras[1].rotation.x = -0.55;
          corps.rotation.x = -0.05 + courbe;
        }
        if (T.pose === 'ramer') {
          // un promeneur qui rame (Takachiho) : le même mouvement que le voyageur, à son rythme (la même phase que ses rames :
          // takachiho.js, promeneurs ; la poussée plus vive que le retour)
          const ph = temps * 2.6 + decalage, o = Math.sin(ph + 0.35 * Math.sin(ph)), tire = 0.5 + 0.5 * o;
          bras[0].rotation.x = bras[1].rotation.x = -1.35 + 0.65 * tire;
          bras[0].rotation.z = 0.42; bras[1].rotation.z = -0.42;
          if (D && T.poignees) K.ramer(o, T.poignees);
          else if (D) { K.buste(0.04 - 0.24 * o, 0, 0, 0.02); for (let i = 0; i < 2; i++) { K.coude(i, -0.1 - 0.3 * tire); K.genou(i, 0.9); } }
          else corps.rotation.x = 0.04 - 0.24 * o;
        }
        return 0;
      }
      if (seiza) {
        // sur les talons : les jambes repliées dessous, les mains sur les genoux (ou sur l'instrument)
        jambes[0].rotation.x = jambes[1].rotation.x = PI / 2 - 0.05;
        bras[0].rotation.x = bras[1].rotation.x = -0.5;
        bras[0].rotation.z = -0.12; bras[1].rotation.z = 0.12;
        if (D) { corps.rotation.set(0, 0, 0); corps.position.set(0, 0, 0); for (let i = 0; i < 2; i++) K.coude(i, I ? 0 : -0.55); if (!I) bras[0].rotation.x = bras[1].rotation.x = -0.28; }
        corps.rotation.x = 0.04 + courbe;
        corps.position.y = respire;
        // les coups du musicien : vifs, de temps en temps (chacun à son rythme)
        const coup = (u) => { const f = (u % 1 + 1) % 1; return f < 0.12 ? Math.sin((f / 0.12) * PI) : 0; };
        const c = coup(temps * 0.55 + decalage);
        if (I === 'fue') {
          // la flûte à la bouche, tenue des deux mains vers la gauche du musicien
          bras[1].rotation.x = -1.45; bras[1].rotation.z = 0.35;
          bras[0].rotation.x = -1.35; bras[0].rotation.z = -0.55;
        } else if (I === 'kotsuzumi') {
          // la main gauche tient le tambour sur l'épaule droite, la droite le frappe de côté
          bras[1].rotation.x = -2.0; bras[1].rotation.z = -0.9;
          bras[0].rotation.x = -0.9 - 0.5 * c; bras[0].rotation.z = -0.5;
        } else if (I === 'otsuzumi') {
          bras[1].rotation.x = -0.6; bras[1].rotation.z = 0.25;
          bras[0].rotation.x = -1.2 - 0.4 * c; bras[0].rotation.z = 0.6 - 0.5 * c;
        } else if (I === 'taiko') {
          const c2 = coup(temps * 0.55 + decalage + 0.5);
          bras[0].rotation.x = -0.75 - 0.5 * c; bras[1].rotation.x = -0.75 - 0.5 * c2;
        } else if (I === 'kokiriko') {
          // les deux baguettes qu'on frappe l'une contre l'autre, en mesure (« kon, kon »)
          const k = coup(temps * (100 / 60) + decalage);
          bras[0].rotation.x = bras[1].rotation.x = -1.05;
          bras[0].rotation.z = -0.16 - 0.32 * (1 - k); bras[1].rotation.z = 0.16 + 0.32 * (1 - k);
        } else if (I === 'pinceau') {
          // écrire au pinceau, penché sur la feuille : la main droite trace, la gauche tient le cahier
          bras[0].rotation.x = -0.95 + 0.07 * Math.sin(temps * 3.1 + decalage); bras[0].rotation.z = 0.12 + 0.1 * Math.sin(temps * 1.7 + decalage);
          bras[1].rotation.x = -0.75; bras[1].rotation.z = -0.25;
          corps.rotation.x = 0.16 + courbe;
        }
        return 0;
      }
      if (T.pose === 'danse') {
        // le nō : des gestes lents ; l'éventail (main droite) se lève, montre au loin, redescend ; le corps reste droit
        const u = temps * 0.42 + decalage;
        bras[0].rotation.x = -0.35 - 0.95 * (0.5 + 0.5 * Math.sin(u)) - 0.4 * marche;
        bras[0].rotation.z = -0.25 - 0.3 * (0.5 + 0.5 * Math.sin(u * 0.7 + 1));
        bras[1].rotation.x = -0.35 - 0.2 * (0.5 + 0.5 * Math.sin(u + 2));
        corps.rotation.x = 0.06 + courbe;
        tete.rotation.x = 0.05 + Math.sin(u * 0.5) * 0.08;
      } else if (T.pose === 'kokiriko') {
        // la danse de la kokiriko : des pas glissés de côté, le corps qui tourne, la sasara qu'on lève et qu'on abaisse
        // en la faisant claquer (« jararan »), au rythme de la chanson (environ 100 battements par minute)
        const b = temps * (100 / 60) * PI + decalage, s = 0.5 + 0.5 * Math.sin(b), d = Math.sin(b / 2);
        bras[0].rotation.x = bras[1].rotation.x = -0.75 - 1.05 * s;
        bras[0].rotation.z = -0.3; bras[1].rotation.z = 0.3;
        if (sasara) {
          sasara.rotation.x = 0.25 - 0.95 * s;
          sasara.position.set(0, 0.6 + 0.22 * s, 0.25 + 0.06 * s);
          sasara.scale.x = 0.86 + 0.14 * Math.abs(Math.sin(b * 2));
        }
        corps.rotation.y = 0.35 * d;
        jambes[0].rotation.x = 0.25 * Math.max(0, d); jambes[1].rotation.x = 0.25 * Math.max(0, -d);
        corps.position.y = 0.03 * Math.abs(Math.sin(b)) + respire;
        tete.rotation.z = 0.08 * d;
      } else if (T.pose === 'drapeau') {
        // la guide lève son petit drapeau pour que son groupe la suive (le bras en V, à côté de la grosse tête), et l'agite un peu
        bras[0].rotation.x = -2.2 - 0.1 * Math.sin(temps * 2.3 + decalage); bras[0].rotation.z = -0.75;
      } else if (T.pose === 'tailler') {
        // tailler un pin perché sur l'escabeau : les bras levés devant, les cisailles qui coupent par petits coups
        const c = Math.max(0, Math.sin(temps * 5.5 + decalage));
        bras[0].rotation.x = -1.95 - 0.12 * c; bras[1].rotation.x = -1.8; bras[0].rotation.z = 0.2; bras[1].rotation.z = -0.35;
        corps.rotation.x = -0.05 + courbe; tete.rotation.x = -0.2;
      } else if (T.pose === 'peche') {
        // pêcher : la canne tenue à deux mains, immobile (sa ligne est dans l'eau) ; il regarde au bout de sa ligne, la tête qui
        // bouge un peu ; un salut ne fait que hocher la tête
        bras[0].rotation.x = PECHE_BRAS; bras[0].rotation.z = 0;
        bras[1].rotation.x = -0.62; bras[1].rotation.z = -0.34;
        corps.rotation.x = 0; corps.rotation.y = 0;
        tete.rotation.x = 0.14 + Math.sin(temps * 0.6 + decalage) * 0.03 + courbe * 0.4;
        tete.rotation.y = Math.sin(temps * 0.23 + decalage) * 0.15;
      } else if (T.pose === 'balai') {
        // balayer : le balai va et vient de côté, le corps penché qui suit
        const u = temps * 1.6 + decalage, o = Math.sin(u);
        bras[0].rotation.x = -0.55 + 0.25 * o; bras[1].rotation.x = -0.8 + 0.2 * o;
        bras[0].rotation.z = -0.2 + 0.3 * o; bras[1].rotation.z = 0.4 + 0.25 * o;
        corps.rotation.y = 0.3 * o; corps.rotation.x = 0.2 + courbe;
        if (balai) { coupBalai = o; corps.rotation.y = 0.16 * o; }
      } else if (T.pose === 'kagura') {
        if (T.masque === 'tajikarao') {
          // Tajikarao : la force ; il cherche la porte de la grotte, la saisit à pleins bras et l'arrache, en frappant le
          // plancher du pied
          // les poses clés [moment du cycle de 4,2 s, bras (rx), écart des bras (rz), buste penché, hauteur (accroupi)]
          const CLES = [[0, -1.0, 0.35, 0.05, 0], [0.4, -1.55, 0.25, 0.32, -0.07], [0.5, -2.3, 1.05, -0.22, 0.03], [0.8, -2.25, 1.0, -0.2, 0.03], [1, -1.0, 0.35, 0.05, 0]];
          const f = (((temps + decalage) / 4.2) % 1 + 1) % 1;
          let k = 0;
          while (k < CLES.length - 2 && f > CLES[k + 1][0]) k++;
          const A = CLES[k], Bc = CLES[k + 1], v = (f - A[0]) / (Bc[0] - A[0]), w = v * v * (3 - 2 * v), m = (i) => A[i] + (Bc[i] - A[i]) * w;
          const tient = f > 0.5 && f < 0.8 ? 0.03 * Math.sin(temps * 38) : 0;
          bras[0].rotation.x = bras[1].rotation.x = m(1) + tient;
          bras[0].rotation.z = -m(2); bras[1].rotation.z = m(2);
          corps.rotation.x = m(3) + courbe; corps.rotation.y = 0.25 * Math.sin((temps + decalage) * 0.6);
          // (le pied qui frappe le plancher en arrachant la porte)
          const frappe = f > 0.44 && f < 0.56 ? Math.sin(((f - 0.44) / 0.12) * PI) : 0;
          jambes[0].rotation.x = -0.45 * frappe; jambes[1].rotation.x = 0.1 * frappe;
          corps.position.y = m(4) + respire;
        } else {
          // Uzume : la danse lente ; le bras droit levé fait frémir les grelots, le gauche balance le gohei ; elle tourne
          const u = temps * 0.7 + decalage, s2 = 0.5 + 0.5 * Math.sin(u), b = (temps + decalage) * (92 / 60) * PI;
          bras[0].rotation.x = -1.9 - 0.4 * s2 + 0.05 * Math.sin(temps * 26); bras[0].rotation.z = -0.35;
          bras[1].rotation.x = -0.6 - 0.8 * (1 - s2); bras[1].rotation.z = 0.5;
          corps.rotation.y = 0.5 * Math.sin(u * 0.5); corps.rotation.x = 0.04 + courbe;
          tete.rotation.z = 0.12 * Math.sin(u);
          // (les genoux qui plient sur les temps de la musique, un pied puis l'autre qui s'élève : elle danse en mesure)
          corps.position.y = -0.03 * Math.abs(Math.sin(b)) + respire;
          jambes[0].rotation.x = -0.3 * Math.max(0, Math.sin(b / 2)); jambes[1].rotation.x = -0.3 * Math.max(0, -Math.sin(b / 2));
        }
      } else if (T.pose === 'washi') {
        // faire le papier (nagashi-zuki, 2026-10-24) : les deux mains tiennent le bord du cadre pendu au-dessus de la cuve
        // et le balancent d'avant en arrière, le corps penché qui suit (le même sinus que le cadre : gokayama.js)
        const o = Math.sin(temps * 1.8);
        bras[0].rotation.x = bras[1].rotation.x = -1.2 - 0.12 * o;
        bras[0].rotation.z = -0.1; bras[1].rotation.z = 0.1;
        corps.rotation.x = 0.16 + 0.04 * o + courbe;
      } else if (T.pose === 'peindre') {
        // peindre debout devant son chevalet (2026-11-19, Sumi) : le bras droit tendu vers la toile, de petits coups de pinceau lents, puis un
        // temps où il regarde ; T.repos (on lui parle : inkami.js) : le pinceau baissé
        if (T.repos) { bras[0].rotation.x = -0.4; bras[0].rotation.z = 0.06; bras[1].rotation.z = 0; }
        else {
          const u = temps * 0.9 + decalage, geste = Math.max(0, Math.sin(u)) ** 0.6;
          bras[0].rotation.x = -1.2 - 0.16 * Math.sin(u * 2.3) * geste; bras[0].rotation.z = 0.08 + 0.14 * Math.sin(u * 1.7) * geste;
          bras[1].rotation.x = -0.3; bras[1].rotation.z = -0.12;
          tete.rotation.x = -0.05 + 0.04 * Math.sin(u * 0.5) + courbe * 0.3;
        }
      } else if (T.pose === 'torche') {
        // le grand tengu (2026-11-20, Iiyama) : la torche tenue à deux mains, levée par-dessus la tête puis abattue devant lui, en grands moulinets ;
        // le corps suit, les genoux plient à chaque coup. T.repos : la torche tenue droite devant lui (on lui parle). T.moulinet : où en est le
        // geste (le lieu le lit pour ses braises : au plus bas, la torche frappe la neige)
        // (2026-11-20, le propriétaire : « ses bras vont dans sa tête ». Les deux bras montaient jusque derrière la tête en se rejoignant au-dessus
        // d'elle : la torche se lève maintenant devant lui et sur sa droite, jamais plus haut que 40° au-dessus de l'horizon, le bras qui la tient
        // écarté du corps ; le gauche accompagne la perche plus bas ; le buste tourne avec le geste.)
        if (T.repos) {
          // (la torche dressée à sa droite, comme une bannière, la flamme au-dessus de lui)
          bras[0].rotation.x = -2.5; bras[0].rotation.z = -0.62; bras[1].rotation.x = -1.1; bras[1].rotation.z = -0.25;
          corps.rotation.x = courbe; corps.rotation.y = 0; T.moulinet = 0;
        } else {
          // (o : au plus haut, 1 ; au plus bas, −1, la torche rase la neige devant lui et frappe : T.moulinet = 1)
          const u = temps * 2.3 + decalage, o = Math.sin(u + 0.4 * Math.sin(u)), haut = 0.5 + 0.5 * o;
          bras[0].rotation.x = -1.38 - 1.0 * haut; bras[0].rotation.z = -0.16 - 0.22 * (0.5 + 0.5 * Math.sin(u * 0.5));
          bras[1].rotation.x = -0.95 - 0.45 * haut; bras[1].rotation.z = -0.3;
          corps.rotation.y = -0.38 * Math.sin(u * 0.5);
          corps.rotation.x = 0.13 * (1 - haut) + courbe;
          corps.position.y = -0.045 * (1 - haut) + respire;
          jambes[0].rotation.x = -0.28 * (1 - haut); jambes[1].rotation.x = 0.2 * (1 - haut);
          tete.rotation.x = 0.08 * (1 - haut) - 0.06;
          T.moulinet = -o;
        }
      }
      return pose;
    },
  };
  return perso;
}

// ---------------------------------------------------------------- Les compagnons
/** Les compagnons qu'on choisit au début de chaque visite (2026-10-23), comme les trois créatures du début des jeux. */
export const COMPAGNONS = ['kon', 'pon', 'chapu'];
/** Les compagnons secrets (2026-10-23) : on les achète au marchand (tresors.js) ; ensuite, on les choisit comme les autres. */
export const COMPAGNONS_SECRETS = ['gao', 'fuwa', 'saya'];

/**
 * La forme de chaque compagnon : le corps, la tête, les yeux (à part : ils clignent), les quatre pattes (avant
 * gauche, avant droite, arrière gauche, arrière droite), la queue ; chaque pièce avec son pivot [x, y, z]. bascule :
 * le point [y, z] autour duquel le corps se dresse (assis, debout).
 */
const FORMES = {
  // Kon, le renard messager d'Inari : blanc, le poitrail en jabot, le bavoir rouge et son grelot, les grandes oreilles
  // au dedans rouge, les marques rouges des statues des sanctuaires, la queue en panache au bout rouge
  kon({ THREE, atelier, P }) {
    const PI = Math.PI, W = P.renard, CR = P.renardOmbre, R = P.renardRouge;
    const corps = atelier()
      .ovale(0.15, W, { y: 0.3, z: -0.03, sx: 0.74, sy: 0.78, sz: 1.5 }, 16)
      .ovale(0.12, CR, { y: 0.252, z: -0.02, sx: 0.6, sy: 0.48, sz: 1.3 }, 12)
      .ovale(0.105, W, { y: 0.34, z: 0.15, sx: 0.95, sy: 1.15, sz: 0.85 }, 12)
      .ovale(0.075, W, { y: 0.42, z: 0.18, sy: 1.35, rx: -0.5 }, 10);
    for (const [x, dz] of [[-0.045, 0], [0, 0.012], [0.045, 0.004]]) corps.cone(0.032, 0.1, 5, W, { x, y: 0.25 + dz, z: 0.2 + dz, rx: PI - 0.45 });
    corps.ovale(0.1, R, { y: 0.36, z: 0.24, sx: 1.05, sy: 0.85, sz: 0.3, rx: 0.35 }, 12)
      .boule(0.024, P.grelot, { y: 0.305, z: 0.278 }, 1)
      .boite(0.026, 0.004, 0.006, '#7a5a20', { y: 0.298, z: 0.3, trait: false })
      .piece(new THREE.TorusGeometry(0.08, 0.01, 4, 16), R, { y: 0.42, z: 0.19, rx: PI / 2 - 0.5 });
    const tete = atelier()
      .ovale(0.118, W, { y: 0.05, sx: 1.06, sy: 0.92 }, 16)
      .ovale(0.062, W, { y: -0.015, z: 0.12, sx: 0.82, sy: 0.66, sz: 1.55, rx: -0.12 }, 12)
      .ovale(0.042, CR, { y: -0.045, z: 0.1, sx: 0.85, sy: 0.5, sz: 1.3 }, 10)
      .ovale(0.021, P.noir, { y: 0.0, z: 0.215, sx: 1.25, sy: 0.85 }, 8)
      .ovale(0.012, R, { y: 0.118, z: 0.1, sx: 0.8, sy: 1.4, sz: 0.4, trait: false }, 6);
    for (const s of [-1, 1]) {
      tete.cone(0.04, 0.11, 5, W, { x: s * 0.1, y: -0.01, z: 0.0, rz: -s * (PI / 2 + 0.45) })
        .cone(0.03, 0.08, 5, W, { x: s * 0.093, y: -0.05, z: 0.03, rz: -s * (PI / 2 + 0.85) })
        .cone(0.058, 0.2, 8, W, { x: s * 0.07, y: 0.2, z: -0.02, sz: 0.5, rz: -s * 0.24, ry: s * 0.3 })
        .cone(0.038, 0.14, 8, R, { x: s * 0.074, y: 0.19, z: -0.003, sz: 0.3, rz: -s * 0.24, ry: s * 0.3, trait: false })
        .boite(0.05, 0.011, 0.01, R, { x: s * 0.093, y: 0.07, z: 0.08, rz: s * 0.6, ry: s * 0.62, trait: false });
    }
    const yeux = [-1, 1].map((s) => ({
      p: [s * 0.052, 0.052, 0.107], r: [0, s * 0.43, s * 0.32],
      a: atelier().piece(new THREE.CircleGeometry(0.024, 14), P.oeilBete, { sx: 1.5, sy: 0.85, trait: false })
        .piece(new THREE.CircleGeometry(0.008, 8), P.reflet, { x: s * 0.008, y: 0.006, z: 0.002, trait: false }),
    }));
    const patte = (avant) => {
      const a = atelier();
      if (avant) a.ovale(0.045, W, { y: -0.025, sy: 1.3, sz: 1.05 }, 10).cylindre(0.032, 0.027, 0.19, 8, W, { y: -0.11 }).ovale(0.037, CR, { y: -0.212, z: 0.014, sy: 0.6, sz: 1.3 }, 8);
      else a.ovale(0.062, W, { y: -0.03, sy: 1.3, sz: 1.1 }, 10).cylindre(0.027, 0.024, 0.2, 8, W, { y: -0.14, z: -0.02 }).ovale(0.033, CR, { y: -0.245, sy: 0.6, sz: 1.25 }, 8);
      return a;
    };
    // la queue en panache : grosse au milieu, pointue au bout (rouge), relevée derrière
    const queue = atelier().piece(fuseau(THREE, [[0, 0, 0], [0, 0.02, -0.27], [0, 0.37, -0.3]], 0.11, (t) => (t < 0.58 ? 0.35 + 0.65 * Math.sin((t / 0.58) * (PI / 2)) : Math.max(0, Math.cos(((Math.min(1, t) - 0.58) / 0.42) * (PI / 2))) ** 0.7)), W, { teinte: (x, y) => (y > 0.27 ? R : W) });
    return {
      corps, tete: { p: [0, 0.48, 0.22], a: tete }, yeux, queue: { p: [0, 0.33, -0.22], a: queue },
      pattes: [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => ({ p: sz > 0 ? [sx * 0.065, 0.24, 0.15] : [sx * 0.075, 0.27, -0.14], a: patte(sz > 0) })),
      bascule: [0, 0],
      // (où vont ses accessoires : le tour du cou [centre, inclinaison, rayon], le devant du cou, le haut de la tête)
      // (Kon a déjà son collier rouge, son bavoir et son grelot : le foulard couvre le collier et pend devant le bavoir ;
      // le grand grelot remplace le sien)
      accessoires: {
        cou: { c: [0, 0.42, 0.19], rx: PI / 2 - 0.5, r: 0.082 }, devant: [0, 0.395, 0.272], crane: { p: [0, 0.16, -0.01], r: 0.112 }, foulard: '#2f6fb0',
        bandana: { r: 0.083, tube: 0.019 }, triangle: [0, 0.365, 0.302], triangleR: 0.07, collier: false, grelot: [0, 0.303, 0.288], grelotR: 0.04, dos: [0, 0.41, -0.05],
      },
    };
  },
  // Pon, le tanuki : rond, brun gris, la bande sombre des épaules, le masque noir autour des yeux et le museau
  // clair, le gros ventre (qu'il tambourine, comme dans les contes), la feuille sur la tête (celle qui lui sert à
  // se transformer), les pattes noires, la queue touffue au bout sombre
  pon({ THREE, atelier, P }) {
    const PI = Math.PI, B = P.tanuki, BC = P.tanukiClair, D = P.tanukiFonce, CR = P.tanukiCreme;
    const corps = atelier()
      .ovale(0.19, B, { y: 0.28, z: -0.02, sx: 0.95, sy: 0.9, sz: 1.1 }, 16)
      .ovale(0.15, P.tanukiVentre, { y: 0.255, z: 0.085, sx: 0.85, sy: 0.92, sz: 0.62 }, 14)
      .ovale(0.12, D, { y: 0.405, z: 0.04, sx: 1.25, sy: 0.38, sz: 0.75 }, 12)
      .ovale(0.085, B, { y: 0.41, z: 0.12, sy: 1.1 }, 10);
    const tete = atelier()
      .ovale(0.13, B, { y: 0.03, sx: 1.12, sy: 0.95 }, 16)
      .ovale(0.066, CR, { y: -0.02, z: 0.1, sx: 1.15, sy: 0.78, sz: 0.95 }, 12)
      .ovale(0.022, P.noir, { y: 0.005, z: 0.162, sx: 1.3, sy: 0.85 }, 8)
      .piece(new THREE.TorusGeometry(0.016, 0.0035, 3, 8, PI * 0.8), '#5a3a30', { y: -0.04, z: 0.158, rz: PI * 1.1, trait: false });
    for (const s of [-1, 1]) {
      tete.ovale(0.046, D, { x: s * 0.058, y: 0.022, z: 0.1, sx: 1.35, sz: 0.45, rz: -s * 0.45, ry: s * 0.45 }, 10)
        .ovale(0.022, CR, { x: s * 0.05, y: 0.08, z: 0.106, sy: 0.6, sz: 0.4 }, 8)
        .cone(0.04, 0.1, 5, BC, { x: s * 0.125, y: -0.03, z: 0.02, rz: -s * (PI / 2 + 0.5) })
        .ovale(0.045, D, { x: s * 0.088, y: 0.125, z: -0.02, sz: 0.45, rz: -s * 0.35 }, 10)
        .ovale(0.026, CR, { x: s * 0.088, y: 0.12, z: -0.004, sz: 0.3, rz: -s * 0.35, trait: false }, 8);
    }
    // la feuille, posée de travers sur la tête : sa nervure, sa queue
    tete.ovale(0.075, P.feuilleTanuki, { x: 0.02, y: 0.17, z: 0.01, sx: 0.6, sy: 0.12, sz: 1.4, rx: -0.3, ry: 0.45, rz: 0.2 }, 10)
      .boite(0.007, 0.008, 0.19, '#3f7a35', { x: 0.02, y: 0.181, z: 0.01, rx: -0.3, ry: 0.45, rz: 0.2, trait: false })
      .baton([0.067, 0.205, -0.08], [0.08, 0.235, -0.115], 0.006, '#3f7a35', 4, { trait: false });
    const yeux = [-1, 1].map((s) => ({
      p: [s * 0.058, 0.025, 0.122], r: [0, s * 0.42, 0],
      a: atelier().piece(new THREE.CircleGeometry(0.017, 12), P.oeilBete, { trait: false })
        .piece(new THREE.CircleGeometry(0.007, 8), P.reflet, { x: s * 0.006, y: 0.006, z: 0.002, trait: false }),
    }));
    const patte = (avant) => {
      const a = atelier();
      if (avant) a.cylindre(0.042, 0.038, 0.12, 8, D, { y: -0.06 }).ovale(0.042, D, { y: -0.14, z: 0.012, sy: 0.6, sz: 1.2 }, 8);
      else a.ovale(0.075, B, { y: -0.03, sy: 1.1 }, 10).cylindre(0.04, 0.036, 0.1, 8, D, { y: -0.12 }).ovale(0.044, D, { y: -0.17, z: 0.015, sy: 0.6, sz: 1.25 }, 8);
      return a;
    };
    const queue = atelier().piece(fuseau(THREE, [[0, 0, 0], [0, -0.07, -0.17], [0, -0.01, -0.3]], 0.078, (t) => (t < 0.7 ? 0.6 + 0.4 * Math.sin((t / 0.7) * (PI / 2)) : Math.max(0, Math.cos(((Math.min(1, t) - 0.7) / 0.3) * (PI / 2))) ** 0.6)), B, { teinte: (x, y, z) => (z < -0.24 ? D : B) });
    return {
      corps, tete: { p: [0, 0.47, 0.14], a: tete }, yeux, queue: { p: [0, 0.27, -0.2], a: queue },
      pattes: [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => ({ p: sz > 0 ? [sx * 0.09, 0.17, 0.12] : [sx * 0.1, 0.2, -0.11], a: patte(sz > 0) })),
      bascule: [0.11, -0.12],
      accessoires: { cou: { c: [0, 0.415, 0.105], rx: PI / 2 - 0.2, r: 0.1 }, devant: [0, 0.385, 0.2], crane: { p: [0, 0.155, -0.005], r: 0.125 }, foulard: '#c8302c', dos: [0, 0.44, -0.06] },
    };
  },
  // Chapu, la loutre de rivière (kawauso, qui se change elle aussi en humain dans les contes) : un long corps
  // souple brun, la gorge claire, la tête ronde et ses moustaches, de petites oreilles, des pattes palmées, la
  // grosse queue qui s'effile ; un foulard bleu à pois blancs noué au cou
  chapu({ THREE, atelier, P }) {
    const PI = Math.PI, B = P.loutre, D = P.loutreFonce, CR = P.loutreCreme, BL = P.foulard;
    const pois = (x, y, z) => (Math.floor(x * 70 + 50) % 3 === 0 && Math.floor(y * 70 + 50) % 2 === 0 ? P.foulardPois : BL);
    const corps = atelier()
      .ovale(0.11, B, { y: 0.16, z: -0.04, sx: 0.9, sy: 0.84, sz: 2.5 }, 16)
      .ovale(0.085, CR, { y: 0.15, z: 0.14, sx: 0.85, sy: 0.85, sz: 1.2 }, 12)
      .ovale(0.075, B, { y: 0.205, z: 0.245, sz: 1.15, rx: -0.45 }, 12)
      .piece(new THREE.TorusGeometry(0.072, 0.02, 6, 16), BL, { y: 0.215, z: 0.25, rx: PI / 2 - 0.45 })
      .piece(new THREE.ConeGeometry(0.07, 0.11, 3), BL, { y: 0.15, z: 0.31, rx: PI + 0.35, sz: 0.3, teinte: pois })
      .ovale(0.024, BL, { y: 0.255, z: 0.18, sx: 1.4 }, 8);
    const tete = atelier()
      .ovale(0.088, B, { y: 0.0, sx: 1.12, sy: 0.88, sz: 1.05 }, 14)
      .ovale(0.058, CR, { y: -0.028, z: 0.07, sx: 1.35, sy: 0.7, sz: 0.9 }, 12)
      .ovale(0.02, P.noir, { y: -0.004, z: 0.12, sx: 1.4, sy: 0.85, sz: 0.7 }, 8)
      .piece(new THREE.TorusGeometry(0.014, 0.003, 3, 8, PI * 0.8), '#5a3a30', { y: -0.042, z: 0.118, rz: PI * 1.1, trait: false });
    for (const s of [-1, 1]) {
      tete.ovale(0.022, D, { x: s * 0.08, y: 0.045, z: -0.025, sz: 0.55 }, 8);
      // les moustaches, de chaque côté du museau
      for (const k of [-1, 0, 1]) tete.baton([s * 0.045, -0.02 + k * 0.008, 0.1], [s * 0.14, -0.012 + k * 0.022, 0.085], 0.0022, P.moustache, 3, { trait: false });
    }
    const yeux = [-1, 1].map((s) => ({
      p: [s * 0.044, 0.028, 0.077], r: [-0.3, s * 0.48, 0],
      a: atelier().piece(new THREE.CircleGeometry(0.016, 12), P.oeilBete, { trait: false })
        .piece(new THREE.CircleGeometry(0.006, 8), P.reflet, { x: s * 0.005, y: 0.005, z: 0.002, trait: false }),
    }));
    const patte = (avant) => {
      const a = atelier();
      if (avant) a.ovale(0.031, B, { y: -0.03, sy: 1.5 }, 8).ovale(0.033, D, { y: -0.088, z: 0.012, sx: 1.1, sy: 0.6, sz: 1.25 }, 8);
      else a.ovale(0.055, B, { y: -0.01 }, 10).ovale(0.04, D, { y: -0.1, z: 0.03, sx: 1.2, sy: 0.45, sz: 1.55 }, 8);
      return a;
    };
    const queue = atelier().piece(fuseau(THREE, [[0, 0, 0], [0, -0.05, -0.2], [0, -0.09, -0.4]], 0.075, (t) => 1 - 0.85 * t), B, { teinte: (x, y, z) => (z < -0.3 ? D : B) });
    return {
      corps, tete: { p: [0, 0.25, 0.32], a: tete }, yeux, queue: { p: [0, 0.15, -0.3], a: queue },
      pattes: [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => ({ p: sz > 0 ? [sx * 0.07, 0.11, 0.16] : [sx * 0.08, 0.12, -0.2], a: patte(sz > 0) })),
      bascule: [0.06, -0.2],
      // (Chapu a déjà son foulard bleu : le foulard jaune le recouvre, le grelot y est pendu)
      accessoires: {
        cou: { c: [0, 0.215, 0.25], rx: PI / 2 - 0.45, r: 0.072 }, devant: [0, 0.2, 0.322], crane: { p: [0, 0.075, -0.01], r: 0.085 }, foulard: '#e8b941', dos: [0, 0.245, -0.06],
        bandana: { r: 0.072, tube: 0.023 }, triangle: [0, 0.15, 0.314], triangleR: 0.075, collier: false, grelot: [0, 0.125, 0.337], grelotR: 0.028,
      },
    };
  },
  // ---- Les trois compagnons secrets (2026-10-23 : on les achète au marchand avec les koban des secrets)
  // Gao, le shisa : le lion-chien gardien des toits d'Okinawa, en terre cuite vernissée orange ; la crinière en boucles
  // autour de la face et sur la poitrine, la gueule ouverte et ses crocs (le gardien qui crie « a »), de gros yeux ronds
  // sous des sourcils bouclés, la queue en flamme bouclée
  gao({ THREE, atelier, P }) {
    const PI = Math.PI, O = P.shisa, OF = P.shisaFonce, CR = P.shisaCreme;
    const boucle = (a, x, y, z, r, o = {}) => a.piece(new THREE.TorusGeometry(r, r * 0.42, 6, 14), OF, { x, y, z, ...o });
    const corps = atelier()
      .ovale(0.16, O, { y: 0.29, z: -0.02, sx: 0.86, sy: 0.8, sz: 1.35 }, 16)
      .ovale(0.12, CR, { y: 0.25, z: 0.06, sx: 0.72, sy: 0.66, sz: 0.95 }, 12)
      .ovale(0.115, O, { y: 0.37, z: 0.14, sx: 1.0, sy: 1.1, sz: 0.9 }, 12);
    for (let k = 0; k < 9; k++) {
      const t = (k / 8 - 0.5) * 2.6;
      boucle(corps, Math.sin(t) * 0.118, 0.43 + Math.cos(t) * 0.03, 0.15 + Math.cos(t) * 0.07, 0.032, { ry: t, rx: 0.3 });
    }
    for (const z of [0.0, -0.1, -0.2]) boucle(corps, 0, 0.405, z, 0.03, { rx: PI / 2 });
    const tete = atelier()
      .ovale(0.13, O, { y: 0.04, sx: 1.12, sy: 0.96 }, 16)
      .ovale(0.075, CR, { y: -0.025, z: 0.1, sx: 1.3, sy: 0.75, sz: 0.95 }, 12)
      .ovale(0.03, '#3a2a28', { y: 0.015, z: 0.178, sx: 1.45, sy: 0.8 }, 8)
      .ovale(0.052, '#7a1c1c', { y: -0.058, z: 0.135, sx: 1.25, sy: 0.55, sz: 0.55 }, 10)
      .ovale(0.028, '#d8605a', { y: -0.07, z: 0.152, sx: 1.3, sy: 0.5, sz: 0.5, trait: false }, 8);
    for (const s of [-1, 1]) {
      tete.cone(0.012, 0.032, 5, '#fbf6ea', { x: s * 0.036, y: -0.04, z: 0.168, rx: PI, trait: false })
        .cone(0.011, 0.026, 5, '#fbf6ea', { x: s * 0.03, y: -0.09, z: 0.158, trait: false })
        .piece(new THREE.TorusGeometry(0.03, 0.012, 5, 12, PI * 1.4), OF, { x: s * 0.06, y: 0.118, z: 0.088, rz: s > 0 ? -0.3 : PI + 0.3 })
        .ovale(0.04, OF, { x: s * 0.118, y: 0.1, z: -0.02, sx: 0.5, sy: 0.9, rz: -s * 0.6 }, 8);
    }
    // la crinière autour de la face : des touffes, et sur chacune une boucle
    for (let k = 0; k < 12; k++) {
      const t = (k / 12) * 2 * PI;
      tete.boule(0.044, OF, { x: Math.sin(t) * 0.135, y: 0.035 + Math.cos(t) * 0.122, z: -0.04, sz: 0.7 }, 1);
      boucle(tete, Math.sin(t) * 0.142, 0.035 + Math.cos(t) * 0.128, -0.004, 0.02);
    }
    const yeux = [-1, 1].map((s) => ({
      p: [s * 0.058, 0.06, 0.12], r: [0, s * 0.4, 0],
      a: atelier().piece(new THREE.CircleGeometry(0.029, 14), '#fbf6ea', { trait: false })
        .piece(new THREE.CircleGeometry(0.018, 12), P.oeilBete, { y: -0.004, z: 0.001, trait: false })
        .piece(new THREE.CircleGeometry(0.006, 8), P.reflet, { x: s * 0.006, y: 0.002, z: 0.002, trait: false }),
    }));
    const patte = (avant) => {
      const a = atelier();
      if (avant) a.ovale(0.052, O, { y: -0.03, sy: 1.3 }, 10).cylindre(0.04, 0.036, 0.18, 8, O, { y: -0.12 }).ovale(0.046, CR, { y: -0.215, z: 0.018, sy: 0.6, sz: 1.25 }, 8);
      else a.ovale(0.075, O, { y: -0.03, sy: 1.25, sz: 1.1 }, 10).cylindre(0.036, 0.034, 0.17, 8, O, { y: -0.14 }).ovale(0.043, CR, { y: -0.236, z: 0.015, sy: 0.6, sz: 1.25 }, 8);
      return a;
    };
    const queue = atelier().piece(fuseau(THREE, [[0, 0, 0], [0, 0.22, -0.08], [0, 0.3, 0.05]], 0.058, (t) => 0.55 + 0.45 * Math.sin(Math.min(1, t) * PI)), O, { teinte: (x, y) => (y > 0.2 ? OF : O) })
      .boule(0.05, OF, { y: 0.3, z: 0.05 }, 1);
    for (const [y, z] of [[0.31, 0.07], [0.24, -0.07], [0.34, -0.01]]) boucle(queue, 0, y, z, 0.033, { ry: PI / 2 });
    return {
      corps, tete: { p: [0, 0.5, 0.21], a: tete }, yeux, queue: { p: [0, 0.33, -0.21], a: queue },
      pattes: [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => ({ p: sz > 0 ? [sx * 0.072, 0.24, 0.15] : [sx * 0.082, 0.27, -0.14], a: patte(sz > 0) })),
      bascule: [0, 0],
      accessoires: { cou: { c: [0, 0.432, 0.17], rx: PI / 2 - 0.45, r: 0.112 }, devant: [0, 0.405, 0.28], crane: { p: [0, 0.125, -0.035], r: 0.14 }, foulard: '#2f8a5a', dos: [0, 0.42, -0.05] },
    };
  },
  // Fuwa, le bébé dragon des mers (un petit Ryūjin) : un long corps blanc nacré qui ondule (des anneaux, animés par
  // creerCompagnon), le ventre crème, la crinière turquoise le long du dos, de petites cornes dorées, de longues
  // moustaches, quatre petites pattes griffues ; il flotte au-dessus du sol, une perle dans la patte avant droite
  fuwa({ THREE, atelier, P }) {
    const PI = Math.PI, W = P.dragon, CR = P.dragonCreme, T = P.dragonCrin, OR = P.dragonCorne;
    const Y = 0.42; // (la hauteur où il flotte)
    const corps = atelier()
      .ovale(0.085, W, { y: Y, z: 0.05, sx: 0.95, sy: 0.95, sz: 1.35 }, 14)
      .ovale(0.066, CR, { y: Y - 0.032, z: 0.07, sx: 0.8, sy: 0.6, sz: 1.2 }, 10)
      .cone(0.028, 0.085, 5, T, { y: Y + 0.088, z: 0.03, rx: -0.55 });
    // les anneaux du corps, de plus en plus fins jusqu'au bout de la queue (une flamme turquoise)
    const N = 7, anneaux = [];
    for (let i = 0; i < N; i++) {
      const r = 0.076 * (1 - i * 0.1), a = atelier().ovale(r, W, { sz: 1.35 }, 12).ovale(r * 0.75, CR, { y: -r * 0.38, sx: 0.8, sy: 0.6, sz: 1.25 }, 8);
      a.cone(r * 0.4, r * 1.05, 5, T, { y: r * 1.0, z: -0.01, rx: -0.6 });
      if (i === N - 1) for (const [rx, ry] of [[-1.35, 0], [-1.6, 0.5], [-1.6, -0.5], [-1.9, 0]]) a.cone(0.03, 0.13, 5, T, { z: -0.07, y: 0.01, rx, ry, ordre: 'YXZ' });
      anneaux.push({ p: [0, Y, -0.045 - i * 0.072], a });
    }
    const tete = atelier()
      .ovale(0.086, W, { y: 0.02, sx: 1.0, sy: 0.88, sz: 1.15 }, 14)
      .ovale(0.058, W, { y: -0.01, z: 0.085, sx: 1.05, sy: 0.72, sz: 1.15 }, 12)
      .ovale(0.04, CR, { y: -0.036, z: 0.092, sx: 1.1, sy: 0.45, sz: 1.1 }, 10)
      .piece(new THREE.TorusGeometry(0.018, 0.004, 3, 8, PI * 0.8), '#5a3a40', { y: -0.042, z: 0.146, rz: PI * 1.1, trait: false });
    for (const s of [-1, 1]) {
      tete.ovale(0.008, '#3a3040', { x: s * 0.022, y: 0.006, z: 0.152, trait: false }, 5)
        .baton([s * 0.035, 0.08, -0.02], [s * 0.06, 0.155, -0.075], 0.012, OR, 5)
        .baton([s * 0.05, 0.125, -0.05], [s * 0.088, 0.142, -0.03], 0.008, OR, 4)
        .baton([s * 0.036, -0.012, 0.13], [s * 0.12, -0.03, 0.16], 0.005, T, 4, { trait: false })
        .baton([s * 0.12, -0.03, 0.16], [s * 0.19, -0.085, 0.12], 0.004, T, 4, { trait: false })
        .cone(0.026, 0.06, 4, T, { x: s * 0.082, y: 0.045, z: -0.03, rz: -s * 1.2, sz: 0.4 });
    }
    for (const [y, z, rx] of [[0.075, -0.06, -0.9], [0.04, -0.09, -1.2], [0.0, -0.1, -1.5]]) tete.cone(0.03, 0.09, 5, T, { y, z, rx });
    const yeux = [-1, 1].map((s) => ({
      p: [s * 0.042, 0.04, 0.087], r: [-0.1, s * 0.48, 0],
      a: atelier().piece(new THREE.CircleGeometry(0.024, 14), P.oeilBete, { sy: 1.1, trait: false })
        .piece(new THREE.CircleGeometry(0.008, 8), P.reflet, { x: s * 0.007, y: 0.007, z: 0.002, trait: false })
        .piece(new THREE.CircleGeometry(0.004, 6), P.reflet, { x: -s * 0.008, y: -0.008, z: 0.002, trait: false }),
    }));
    // une petite patte à trois griffes ; perle : la perle des dragons, dans la patte
    const patte = (perle) => {
      const a = atelier().ovale(0.03, W, { y: -0.018, sy: 1.3 }, 8).cylindre(0.018, 0.016, 0.06, 6, W, { y: -0.06 }).ovale(0.022, CR, { y: -0.094, z: 0.01, sy: 0.7, sz: 1.1 }, 8);
      for (const k of [-1, 0, 1]) a.cone(0.006, 0.022, 4, OR, { x: k * 0.012, y: -0.1, z: 0.03, rx: PI / 2 + 0.4, trait: false });
      if (perle) a.boule(0.028, '#d8f0ff', { y: -0.105, z: 0.045, sorte: 'lumiere' }, 1);
      return a;
    };
    return {
      corps, tete: { p: [0, Y + 0.075, 0.15], a: tete }, yeux, queue: null, anneaux,
      // (les pattes de derrière tiennent au troisième anneau : elles suivent ses ondulations)
      pattes: [{ p: [-0.058, Y - 0.04, 0.08], a: patte(false) }, { p: [0.058, Y - 0.04, 0.08], a: patte(true) }, { p: [-0.05, -0.035, 0], a: patte(false), anneau: 3 }, { p: [0.05, -0.035, 0], a: patte(false), anneau: 3 }],
      bascule: [Y, 0], vol: true,
      accessoires: { cou: { c: [0, Y + 0.005, 0.075], rx: PI / 2 - 0.55, r: 0.07 }, devant: [0, Y - 0.04, 0.13], crane: { p: [0, 0.1, -0.025], r: 0.08 }, foulard: '#e889a8', triangleR: 0.05, dos: [0, Y + 0.058, -0.09] },
    };
  },
  // Saya, l'esprit d'un vieil arbre (un kodama : dans les contes, c'est lui qui répond, en écho, dans la forêt) : un
  // petit bonhomme de bois clair veiné, une calotte de mousse et une pousse à deux feuilles sur la tête, une collerette de
  // feuilles, des bras de brindilles ; ses yeux brillent comme des lucioles. Il marche sur deux petites jambes de racines
  saya({ THREE, atelier, P }) {
    const PI = Math.PI, B = P.kodamaBois, BF = P.kodamaFonce, M = P.kodamaMousse, F = P.kodamaFeuille;
    // (les veines du bois : une bande sombre sur trois, le long des facettes)
    const veines = (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 16) % 3 === 0 ? BF : B);
    const corps = atelier()
      .ovale(0.11, B, { y: 0.2, sx: 0.92, sy: 1.0, sz: 0.85, teinte: veines }, 16)
      .ovale(0.026, BF, { y: 0.19, z: 0.092, sz: 0.5, trait: false }, 8);
    for (let k = 0; k < 7; k++) {
      const t = (k / 7) * 2 * PI;
      corps.ovale(0.05, k % 2 ? F : M, { x: Math.sin(t) * 0.078, y: 0.298, z: Math.cos(t) * 0.07, sx: 0.55, sy: 0.18, sz: 1.2, ry: t, rx: 0.5, ordre: 'YXZ' }, 8);
    }
    const tete = atelier()
      .ovale(0.12, B, { y: 0.1, sx: 1.06, sy: 0.96, teinte: veines }, 16)
      .piece(new THREE.SphereGeometry(0.136, 16, 6, 0, 2 * PI, 0, PI * 0.4), M, { y: 0.105, rx: -0.15, deformer: (x, y, z) => { const b = 1 + 0.03 * (1 + Math.sin(x * 60) * Math.sin(z * 55)); return [x * b, y * b, z * b]; } })
      .ovale(0.016, '#5a3a2a', { y: 0.04, z: 0.116, sx: 1.4, sy: 0.7, sz: 0.5, trait: false }, 6)
      .baton([0, 0.22, -0.01], [0.012, 0.31, 0.0], 0.008, F, 5);
    for (const s of [-1, 1]) tete.ovale(0.04, F, { x: 0.012 + s * 0.036, y: 0.312, z: 0, sx: 1.4, sy: 0.15, sz: 0.65, rz: s * 0.45 }, 8);
    const yeux = [-1, 1].map((s) => ({
      p: [s * 0.044, 0.108, 0.112], r: [0, s * 0.36, 0],
      a: atelier().piece(new THREE.CircleGeometry(0.03, 14), '#3a4a2a', { trait: false })
        .piece(new THREE.CircleGeometry(0.022, 14), P.kodamaOeil, { z: 0.001, trait: false, sorte: 'lumiere' })
        .piece(new THREE.CircleGeometry(0.007, 8), P.reflet, { x: s * 0.006, y: 0.007, z: 0.002, trait: false }),
    }));
    const bras = () => atelier().cylindre(0.016, 0.013, 0.13, 6, BF, { y: -0.065 })
      .baton([0, -0.125, 0], [0.025, -0.16, 0.01], 0.007, BF, 4).baton([0, -0.125, 0], [-0.022, -0.158, 0.012], 0.007, BF, 4).baton([0, -0.125, 0], [0, -0.165, 0.026], 0.007, BF, 4)
      .ovale(0.022, F, { x: 0.012, y: -0.03, z: 0.014, sx: 0.5, sy: 1.2, sz: 0.15 }, 6);
    const jambe = () => atelier().cylindre(0.034, 0.04, 0.08, 8, B, { y: -0.04, teinte: veines }).ovale(0.042, BF, { y: -0.088, z: 0.015, sy: 0.55, sz: 1.3 }, 8);
    return {
      corps, tete: { p: [0, 0.31, 0.0], a: tete }, yeux, queue: null,
      pattes: [{ p: [-0.112, 0.27, 0.0], a: bras() }, { p: [0.112, 0.27, 0.0], a: bras() }, { p: [-0.05, 0.11, 0], a: jambe() }, { p: [0.05, 0.11, 0], a: jambe() }],
      bascule: [0.1, 0], bipede: true,
      accessoires: { cou: { c: [0, 0.312, 0.0], rx: PI / 2, r: 0.09 }, devant: [0, 0.29, 0.09], crane: { p: [0, 0.235, 0], r: 0.11 }, foulard: '#e8732e', dosTete: [0, 0.232, -0.01] },
    };
  },
};

/** Les accessoires d'un compagnon (tenues.js, place « compagnon »), faits la première fois qu'il les porte. A : ses mesures ; corps, tete : où ils s'accrochent. Renvoie porter(id). */
function accessoiresDe(ctx, A, corps, tete) {
  const { THREE, atelier, maillage } = ctx, PI = Math.PI, accessoires = {};
  let accessoire = null;
  const FORMES_ACC = {
    // un foulard noué au cou, à pois blancs, sa pointe qui tombe devant
    // (A.bandana : son anneau { r, tube } ; A.triangle, A.triangleR : sa pointe, si le compagnon en a besoin d'autres)
    'cp-bandana'() {
      const a = atelier(), c = A.foulard, pois = (x, y, z) => (Math.floor(x * 90 + 50) % 3 === 0 && Math.floor(y * 90 + 50) % 3 === 0 && Math.floor(z * 90 + 50) % 2 === 0 ? '#fbf6ea' : c);
      const b = A.bandana || {}, t = A.triangle || [A.devant[0], A.devant[1] - 0.035, A.devant[2] + 0.01], tr = A.triangleR ?? 0.06;
      a.piece(new THREE.TorusGeometry(b.r ?? A.cou.r + 0.012, b.tube ?? 0.022, 6, 18), c, { x: A.cou.c[0], y: A.cou.c[1], z: A.cou.c[2], rx: A.cou.rx, teinte: pois })
        .piece(new THREE.ConeGeometry(tr, tr * 1.83, 3), c, { x: t[0], y: t[1], z: t[2], rx: PI + 0.35, sz: 0.3, teinte: pois });
      return { a, sur: corps };
    },
    // un petit chapeau de paille conique (comme ceux des statues de tanuki), ses rangs de paille
    'cp-chapeau'() {
      const a = atelier(), r = A.crane.r * 1.4;
      a.piece(new THREE.ConeGeometry(r, r * 0.42, 20, 2), '#e6c87a', { x: A.crane.p[0], y: A.crane.p[1] + r * 0.16, z: A.crane.p[2], rx: -0.12, teinte: (x, y, z) => (Math.floor(Math.hypot(x - A.crane.p[0], z - A.crane.p[2]) / (r * 0.18)) % 2 ? '#e6c87a' : '#c9a65a') })
        .boule(r * 0.08, '#c9a65a', { x: A.crane.p[0], y: A.crane.p[1] + r * 0.38, z: A.crane.p[2] - 0.004 }, 1);
      return { a, sur: tete };
    },
    // un collier rouge et un gros grelot doré (comme ceux des sanctuaires) ; A.collier false : il a déjà de quoi le
    // pendre (le collier de Kon, le foulard de Chapu) ; A.grelot, A.grelotR : où et de quelle taille
    'cp-grelot'() {
      const a = atelier(), g = A.grelot || [A.devant[0], A.devant[1] - 0.03, A.devant[2] + 0.012], gr = A.grelotR ?? 0.033, k = gr / 0.033;
      if (A.collier !== false) a.piece(new THREE.TorusGeometry(A.cou.r + 0.006, 0.011, 5, 18), '#d8302c', { x: A.cou.c[0], y: A.cou.c[1], z: A.cou.c[2], rx: A.cou.rx });
      a.boule(gr, '#e8b941', { x: g[0], y: g[1], z: g[2] }, 1)
        .boite(0.05 * k, 0.005 * k, 0.012 * k, '#7a5a20', { x: g[0], y: g[1] - 0.008 * k, z: g[2] + 0.028 * k, trait: false })
        .boule(0.008 * k, '#7a5a20', { x: g[0], y: g[1] - 0.018 * k, z: g[2] + 0.03 * k, trait: false }, 0);
      return { a, sur: corps };
    },
  };
  return (id) => {
    if (accessoire) accessoire.visible = false;
    accessoire = null;
    if (!FORMES_ACC[id] || !A) return;
    if (!accessoires[id]) {
      const { a, sur } = FORMES_ACC[id]();
      accessoires[id] = maillage(a.fin(0, false));
      sur.add(accessoires[id]);
    }
    accessoire = accessoires[id];
    accessoire.visible = true;
  };
}

/** Un compagnon du style doux (compagnons.js) : les mêmes gestes que creerCompagnon, et la même interface. */
function compagnonDoux(ctx, espece, o = {}) {
  const { THREE } = ctx, PI = Math.PI, F = FORMES_DOUCES[espece](ctx), C = creerCorpsDoux(ctx, F);
  const racine = new THREE.Group(), danseur = C.racine, dos = new THREE.Group();
  racine.add(danseur);
  if (F.accessoires.dosTete) { dos.position.set(...F.accessoires.dosTete); C.tete.add(dos); } else { dos.position.set(...(F.accessoires.dos || [0, 0.4, 0])); C.corps.add(dos); }
  const porter = accessoiresDe(ctx, F.accessoires, C.poitrail, C.tete);
  let porte = false, secousse = 0, saut = 0, danse = false, tDanse = 0, joie = 0, queueCote = 0, tambour = 0, prochainTambour = 6 + Math.random() * 6;
  return {
    objet: racine, espece, dos, porter,
    queueSurLeCote(oui, cote = 1) { queueCote = oui ? cote : 0; },
    porterSurLeDos(oui) { porte = oui; },
    secouer() { secousse = 1; },
    sauter() { saut = 1; joie = 1.1; },
    danser(oui, t0 = 0) { danse = oui; tDanse = t0; },
    /** cap : vers où il va (il se penche dans les virages) ; regard : de combien tourner la tête vers ce qu'il regarde (radians), ou rien. */
    animer(dt, vitesse, temps, nage = false, cap = null, regard = null, eveil = 0) {
      joie = Math.max(0, joie - dt);
      const pose = C.animer(dt, vitesse, temps, { nage, cap, regard, eveil, assis: eveil < 0.4 && !porte && !danse && saut <= 0, content: danse || joie > 0 });
      danseur.position.y = 0; danseur.rotation.set(0, 0, 0); danseur.scale.set(1, 1, 1);
      if (danse) {
        // en mesure : il saute, se balance, et tourne sur lui-même à la fin de chaque phrase
        tDanse += dt * (112 / 60);
        const b = tDanse, u = ((b % 16) + 16) % 16, r = Math.abs(Math.sin(PI * b));
        danseur.position.y = 0.08 * r; danseur.rotation.z = 0.16 * Math.sin(PI * b * 0.5);
        danseur.scale.set(1 + 0.05 * (1 - r) ** 3, 1 - 0.07 * (1 - r) ** 3, 1 + 0.05 * (1 - r) ** 3);
        if (u >= 5.5 && u < 7.5) danseur.rotation.y = ((u - 5.5) / 2) * 2 * PI;
        // (ceux qui ont les mains libres dansent avec : la loutre et l'esprit les bras en l'air, le tanuki en se tapant sur le ventre)
        if (F.danseBras) for (let i = 0; i < 2; i++) { const g = C.membres[i], [x, z] = F.danseBras; g.haut.rotation.set(x - 0.5 * (i ? r : 1 - r), 0, (i ? -1 : 1) * z); g.bas.rotation.x = -0.35; }
      }
      // le tanuki se tambourine le ventre de temps en temps (pon, poko, pon) ; o.tambour : le son
      if (F.tambour) {
        if (C.assis > 0.9 && !danse) prochainTambour -= dt; else { prochainTambour = Math.max(prochainTambour, 3); tambour = 0; }
        if (prochainTambour <= 0) { tambour = 1.2; prochainTambour = 9 + Math.random() * 8; }
        if (tambour > 0) {
          const avant = tambour, coup = (w) => Math.max(0, Math.sin(w * PI * 5));
          tambour = Math.max(0, tambour - dt);
          const k = Math.min(1, (1.2 - tambour) * 8, tambour * 8);
          for (let i = 0; i < 2; i++) { const g = C.membres[i]; g.haut.rotation.x -= 0.6 * k * coup(tambour + (i ? 0.2 : 0)); g.bas.rotation.x -= 0.15 * k; }
          for (const x of [1.0, 0.8, 0.6, 0.4, 0.2]) if (avant > x && tambour <= x) o.tambour?.();
        }
      }
      if (saut > 0) {
        // un bond de joie : il se ramasse, s'étire en l'air, s'écrase un peu en touchant le sol
        saut = Math.max(0, saut - dt / 0.62);
        const u = 1 - saut, air = Math.max(0, Math.sin(PI * Math.min(1, Math.max(0, (u - 0.16) / 0.66)))), bas = Math.max(0, Math.sin(PI * Math.min(1, u / 0.18))) + Math.max(0, Math.sin(PI * Math.min(1, Math.max(0, (u - 0.8) / 0.2))));
        danseur.position.y += 0.24 * air;
        danseur.scale.set(1 + 0.08 * bas - 0.05 * air, 1 - 0.14 * bas + 0.08 * air, 1 + 0.08 * bas - 0.05 * air);
      }
      if (secousse > 0) {
        // il s'ébroue : le corps d'un côté puis de l'autre, la tête et la queue plus fort
        secousse = Math.max(0, secousse - dt / 0.9);
        const s = Math.sin((1 - secousse) * 0.9 * 2 * PI * 8.6) * Math.sin(secousse * PI) * 0.4;
        C.bascule.rotation.z += s; C.tete.rotation.z += s * 0.9; if (C.queues[0]) C.queues[0].rotation.y += s * (C.queues.length > 3 ? 0.5 : 1.4);
        for (const [i, g] of C.oreilles.entries()) g.rotation.z += s * (i ? 0.9 : 0.8);
      }
      // (contre un dossier : la queue à plat sur l'assise, de côté)
      if (queueCote && C.queues.length === 3) { C.queues[0].rotation.set(0.9, queueCote * 1.7, 0); C.queues[1].rotation.y = queueCote * 0.3; }
      return nage ? 0 : pose;
    },
  };
}

/**
 * Un compagnon (FORMES), environ 0,5 m. Il trotte (la loutre bondit, le dos qui ondule ; Saya marche sur ses deux
 * jambes ; Fuwa flotte et ondule), s'assoit quand il attend (le tanuki sur son derrière, et de temps en temps il se
 * tambourine le ventre ; la loutre se dresse sur ses pattes arrière et regarde autour d'elle ; le shisa se tient droit
 * comme les gardiens des toits), cligne des yeux, s'ébroue en sortant de l'eau ; la loutre nage. Il danse avec le
 * voyageur (danser), et porte un accessoire acheté au marchand (porter : un foulard, un petit chapeau de paille, un
 * grelot). Renvoie { objet, espece, animer(dt, vitesse, temps, nage), secouer(), sauter(), danser(oui), porter(id) } ;
 * animer renvoie 1 ou −1 quand une paire de pattes se pose, sinon 0 (toujours 0 en nageant, et pour Fuwa qui vole).
 * o.tambour() : Pon se tape sur le ventre (pour le son).
 */
export function creerCompagnon(ctx, espece, o = {}) {
  if (ctx.doux && FORMES_DOUCES[espece]) return compagnonDoux(ctx, espece, o);
  const { THREE, atelier, maillage } = ctx;
  const PI = Math.PI, F = FORMES[espece](ctx);
  const racine = new THREE.Group(), bascule = new THREE.Group(), corps = new THREE.Group();
  const [by, bz] = F.bascule;
  bascule.position.set(0, by, bz);
  corps.position.set(0, -by, -bz);
  racine.add(bascule);
  bascule.add(corps);
  corps.add(maillage(F.corps.fin(0, false)));
  const tete = pivot(ctx, ...F.tete.p, maillage(F.tete.a.fin(0, false)));
  corps.add(tete);
  const yeux = F.yeux.map((y) => {
    const g = pivot(ctx, ...y.p, maillage(y.a.fin(0, false), false));
    g.rotation.set(...y.r);
    tete.add(g);
    return g;
  });
  // (Fuwa : les anneaux de son corps, qui ondulent)
  const anneaux = (F.anneaux || []).map((q) => { const g = pivot(ctx, ...q.p, maillage(q.a.fin(0, false))); corps.add(g); return { g, p: q.p }; });
  const pattes = F.pattes.map((q) => { const g = pivot(ctx, ...q.p, maillage(q.a.fin(0, false))); (q.anneau !== undefined ? anneaux[q.anneau].g : corps).add(g); return g; });
  const queue = F.queue ? pivot(ctx, ...F.queue.p, maillage(F.queue.a.fin(0, false))) : new THREE.Group();
  corps.add(queue);
  const cligner = cligneur(yeux);
  // (2026-11-01, Yakushima : le petit esprit monte sur son dos ; Saya le porte sur sa tête. Tant qu'il porte quelqu'un, il reste debout : assis,
  // la loutre dressée sur ses pattes ou le tanuki sur son derrière l'auraient couché sur le dos)
  const dos = new THREE.Group();
  if (F.accessoires.dosTete) { dos.position.set(...F.accessoires.dosTete); tete.add(dos); } else { dos.position.set(...(F.accessoires.dos || [0, 0.45, 0])); corps.add(dos); }
  let porte = false;

  const porter = accessoiresDe(ctx, F.accessoires, corps, tete);

  let phase = 0, assis = 1, foulee = 0, secousse = 0, saut = 0, tambour = 0, prochainTambour = 6 + Math.random() * 6, danse = false, tDanse = 0;
  // (la queue qui bat, les anneaux de Fuwa qui ondulent : leur phase avance de dt × leur rythme. 2026-10-26, « quand il se
  // déplace, sa queue tremble » : c'était sin(temps × rythme), le rythme suivant l'allure ; en marchant, l'allure bouge un peu
  // à chaque image, et la phase sautait de temps × l'écart, de plus en plus fort au fil de la partie)
  let phaseQueue = 0, phaseVol = 0, queueCote = 0;
  const loutre = espece === 'chapu', tanuki = espece === 'pon', vol = !!F.vol, bipede = !!F.bipede;
  return {
    objet: racine,
    espece,
    /** Assis contre un dossier (oui) : sa queue passe à côté de lui, le long de l'assise ; côté : −1 ou 1 (vers où, dans son repère). Sans cela, elle sortait par derrière (2026-11-03, le télésiège de Tottori). */
    queueSurLeCote(oui, cote = 1) { queueCote = oui ? cote : 0; },
    /** Là où l'on monte sur lui ; porter(oui) : il porte quelqu'un (il ne s'assoit plus). */
    dos,
    porterSurLeDos(oui) { porte = oui; },
    /** Il s'ébroue (en sortant de l'eau). */
    secouer() { secousse = 1; },
    /** Un petit bond de joie (on vient de le choisir). */
    sauter() { saut = 1; },
    /** Il danse avec le voyageur (oui), en mesure (t0 : en battements). */
    danser(oui, t0 = 0) { danse = oui; tDanse = t0; },
    /** Porter l'accessoire id ('cp-bandana', 'cp-chapeau', 'cp-grelot' ; sinon rien de plus). */
    porter,
    animer(dt, vitesse, temps, nage = false) {
      cligner(dt);
      const allure = nage ? 0 : Math.min(1, vitesse / 3);
      phase += dt * (nage ? 7 + vitesse * 1.5 : loutre ? 6 + vitesse * 2.6 : bipede ? 7 + vitesse * 3.4 : 6 + vitesse * 3);
      phaseQueue += dt * (2 + (loutre ? 5 : 4) * allure);
      phaseVol += dt * (2.6 + 4 * allure);
      const f = Math.floor((phase - PI / 2) / PI);
      let pose = 0;
      if (f !== foulee) { foulee = f; if (allure > 0.3) pose = f & 1 ? -1 : 1; }
      // assis quand il attend (pas dans l'eau)
      assis += ((allure < 0.05 && !nage && !porte ? 1 : 0) - assis) * Math.min(1, dt * 4);
      const sw = Math.sin(phase) * (loutre ? 0.55 : tanuki ? 0.6 : bipede ? 0.75 : 0.7) * allure;
      const [ag, ad, rg, rd] = pattes;
      if (loutre) { ag.rotation.x = ad.rotation.x = sw; rg.rotation.x = rd.rotation.x = -sw; } // elle bondit : les pattes par paires
      else if (bipede) { rg.rotation.x = sw; rd.rotation.x = -sw; ag.rotation.x = -sw * 0.8; ad.rotation.x = sw * 0.8; } // il marche : bras et jambes opposés
      else { ag.rotation.x = rd.rotation.x = sw; ad.rotation.x = rg.rotation.x = -sw; } // ils trottent : en diagonale
      for (const p of pattes) p.rotation.z = 0;
      bascule.position.y = by;
      bascule.rotation.z = 0;
      bascule.rotation.y = 0;
      tete.rotation.set(0, 0, 0);
      queue.rotation.set(0, 0, 0);
      if (nage) {
        // la loutre nage : le corps à plat, la tête levée, les pattes qui pagaient, la queue qui ondule
        const p = Math.sin(phase * 1.4) * 0.6;
        bascule.rotation.x = -0.1;
        ag.rotation.x = rd.rotation.x = 0.6 + p;
        ad.rotation.x = rg.rotation.x = 0.6 - p;
        tete.rotation.x = -0.25;
        queue.rotation.y = Math.sin(temps * 5) * 0.35;
        corps.position.y = -by + Math.sin(temps * 3) * 0.01;
      } else if (vol) {
        // Fuwa flotte : il monte et descend doucement, son corps ondule (plus vite quand il avance), ses petites
        // pattes pagaient dans l'air ; au repos, il se penche un peu en arrière et regarde autour de lui
        bascule.rotation.x = -0.12 * assis + 0.1 * allure;
        corps.position.y = -by + 0.035 * Math.sin(temps * 2.1) + 0.04 * assis;
        anneaux.forEach(({ g, p }, i) => {
          const k = (i + 1) / anneaux.length;
          g.position.x = p[0] + (0.035 + 0.03 * allure) * Math.sin(phaseVol - i * 0.85) * k;
          g.position.y = p[1] + 0.03 * Math.sin(phaseVol * 0.8 - i * 0.9) * k;
          g.rotation.y = 0.5 * Math.cos(phaseVol - i * 0.85) * k;
        });
        for (const [i, q] of pattes.entries()) q.rotation.x = 0.5 + 0.45 * Math.sin(temps * 6 + i * 1.7);
        tete.rotation.x = 0.15 * assis + Math.sin(temps * 1.3) * 0.06;
        tete.rotation.y = Math.sin(temps * 0.6) * 0.4 * assis;
        tete.rotation.z = Math.sin(temps * 1.1) * 0.08;
      } else if (bipede) {
        // Saya : il se dandine en marchant ; au repos, il s'assoit par terre, les jambes devant lui, et balance la tête
        bascule.rotation.z = Math.sin(phase) * 0.12 * allure;
        corps.position.y = -by + Math.abs(Math.cos(phase)) * 0.025 * allure - 0.085 * assis;
        rg.rotation.x += -1.35 * assis; rd.rotation.x += -1.35 * assis;
        ag.rotation.x += -0.35 * assis; ad.rotation.x += -0.35 * assis;
        ag.rotation.z = -0.25 * assis; ad.rotation.z = 0.25 * assis;
        tete.rotation.z = Math.sin(temps * 0.9) * 0.12 * assis;
        tete.rotation.x = Math.sin(temps * 1.3) * 0.04;
      } else if (loutre) {
        // debout sur ses pattes arrière quand elle attend, les pattes avant devant la poitrine ; en courant, le dos ondule
        bascule.rotation.x = -1.15 * assis + Math.sin(phase) * 0.14 * allure;
        rg.rotation.x += 1.15 * assis; rd.rotation.x += 1.15 * assis;
        ag.rotation.x += 0.75 * assis; ad.rotation.x += 0.75 * assis;
        tete.rotation.x = 1.0 * assis + Math.sin(temps * 1.3) * 0.05;
        tete.rotation.y = Math.sin(temps * 0.8) * 0.55 * assis;
        queue.rotation.x = 1.1 * assis;
        queue.rotation.y = Math.sin(phaseQueue) * (0.15 + 0.2 * allure);
        corps.position.y = -by + Math.abs(Math.cos(phase)) * 0.04 * allure;
      } else if (tanuki) {
        // le tanuki assis sur son derrière, droit comme les statues, les pattes arrière devant lui, celles de devant
        // sur le ventre ; il se dandine en marchant
        bascule.rotation.x = -0.62 * assis;
        bascule.rotation.z = Math.sin(phase) * 0.09 * allure;
        bascule.position.y = by - 0.1 * assis;
        corps.position.y = -by + Math.abs(Math.cos(phase)) * 0.03 * allure;
        rg.rotation.x -= 0.95 * assis; rd.rotation.x -= 0.95 * assis;
        rg.rotation.z = -0.45 * assis; rd.rotation.z = 0.45 * assis;
        ag.rotation.x -= 0.15 * assis; ad.rotation.x -= 0.15 * assis;
        ag.rotation.z = 0.2 * assis; ad.rotation.z = -0.2 * assis;
        tete.rotation.x = 0.5 * assis + Math.sin(temps * 1.3) * 0.04;
        tete.rotation.z = Math.sin(temps * 0.7) * 0.1 * assis;
        queue.rotation.y = Math.sin(phaseQueue) * (0.3 + 0.25 * allure);
        queue.rotation.x = 0.55 * assis;
        // Pon se tambourine le ventre de temps en temps (pon, poko, pon) ; pas en dansant
        if (assis > 0.9 && !danse) prochainTambour -= dt; else prochainTambour = Math.max(prochainTambour, 3);
        if (prochainTambour <= 0) { tambour = 1.2; prochainTambour = 9 + Math.random() * 8; }
        if (tambour > 0) {
          const avant = tambour;
          tambour = Math.max(0, tambour - dt);
          const coup = (u) => Math.max(0, Math.sin(u * PI * 2 * 2.5));
          ag.rotation.x = -0.75 - 0.4 * coup(tambour); ad.rotation.x = -0.75 - 0.4 * coup(tambour + 0.2);
          ag.rotation.z = 0.45; ad.rotation.z = -0.45;
          for (const t of [1.0, 0.8, 0.6, 0.4, 0.2]) if (avant > t && tambour <= t) o.tambour?.();
        }
      } else {
        // assis : l'arrière-train descend, les pattes avant tendues (le shisa, plus droit : un gardien)
        const droit = espece === 'gao' ? 1.25 : 1;
        bascule.rotation.x = -0.32 * assis * droit;
        corps.position.y = -by - 0.04 * assis + Math.abs(Math.cos(phase)) * 0.03 * allure;
        rg.rotation.x += 1.1 * assis; rd.rotation.x += 1.1 * assis;
        ag.rotation.x += 0.3 * assis * droit; ad.rotation.x += 0.3 * assis * droit;
        tete.rotation.x = 0.3 * assis * droit + Math.sin(temps * 1.3) * 0.04;
        tete.rotation.z = Math.sin(temps * 0.7) * 0.12 * assis;
        queue.rotation.y = Math.sin(phaseQueue) * (0.35 + 0.25 * allure);
        queue.rotation.x = 0.2 * assis;
      }
      // la danse : il saute en mesure, se balance, et tourne sur lui-même à la fin de chaque phrase
      if (danse) {
        tDanse += dt * (112 / 60);
        const b = tDanse, u = ((b % 16) + 16) % 16, rebond = Math.abs(Math.sin(PI * b));
        bascule.position.y += (vol ? 0.05 : 0.08) * rebond;
        bascule.rotation.z = 0.2 * Math.sin(PI * b * 0.5);
        tete.rotation.z = -0.25 * Math.sin(PI * b * 0.5);
        if (u >= 5.5 && u < 7.5) bascule.rotation.y = ((u - 5.5) / 2) * 2 * PI;
        if (tanuki) { ag.rotation.x = -0.75 - 0.4 * rebond; ad.rotation.x = -0.75 - 0.4 * (1 - rebond); }
        else if (loutre || bipede) { ag.rotation.x = -1.6 - 0.6 * rebond; ad.rotation.x = -1.6 - 0.6 * (1 - rebond); }
        queue.rotation.y = Math.sin(PI * b * 2) * 0.6;
      }
      // un bond de joie
      if (saut > 0) {
        saut = Math.max(0, saut - dt / 0.5);
        bascule.position.y = by + Math.sin((1 - saut) * PI) * 0.22;
      }
      // il s'ébroue : le corps tourne vite autour de son échine, d'un côté puis de l'autre, la tête plus fort
      corps.rotation.z = 0;
      if (secousse > 0) {
        secousse = Math.max(0, secousse - dt / 0.9);
        const s = Math.sin((1 - secousse) * 0.9 * 2 * PI * 8.6) * Math.sin(secousse * PI) * 0.45;
        corps.rotation.z = s;
        tete.rotation.z += s * 0.8;
        queue.rotation.y += s * 1.5;
      }
      // (contre un dossier : la queue à plat sur l'assise, de côté ; elle ne bat presque plus)
      // (celle du shisa, en flamme bouclée, monte trop haut : elle passerait quand même à travers le dossier)
      if (queueCote) { queue.rotation.y = queueCote * (1.95 + 0.05 * Math.sin(phaseQueue)); queue.rotation.x = 0; queue.rotation.z = 0; }
      queue.visible = !(queueCote && espece === 'gao');
      return nage || vol ? 0 : pose;
    },
  };
}

/** Un daim sika (une biche ; le mâle a de petits bois). Il broute. Renvoie { objet, animer(dt, temps) }. */
export function creerDaim(ctx, male = false, decalage = 0) {
  const { THREE, atelier, P, maillage } = ctx;
  const racine = new THREE.Group();
  // (couché, la nuit : tout le corps descend, les pattes repliées dessous, dans le sol)
  const corps = new THREE.Group();
  racine.add(corps);
  // (2026-10-24, « améliore les animaux ») le corps : un ovoïde sculpté (le poitrail profond devant, le ventre rentré,
  // la croupe ronde), la raie sombre du dos, les rangées de taches blanches du pelage d'été du cerf sika, le miroir
  // blanc de la croupe cerclé de noir et la petite queue ; les pattes en deux morceaux (le haut charnu, le bas fin et
  // plus sombre, le jarret des pattes de derrière qui part en arrière) et leurs sabots noirs
  const sculpte = ctx.doux ? daimSculpte(ctx, male) : null, doux = sculpte || (ctx.doux ? formesDaim(ctx, male) : null);   // (le style doux : animaux.js ; sculpté dans Blender, ou à défaut assemblé)
  const PATTE = '#a06d42', DOS = '#9c6538';
  const corpsDaim = (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1, fz = z / l, fy = y / l;
    const k = 1 + 0.08 * Math.max(0, fz) * (1 - Math.abs(fy)) - (fy < 0 ? 0.17 * (1 - Math.abs(fz)) * -fy : 0);
    return [x * k, y * (k + 0.05 * Math.max(0, fz)), z];
  };
  const c = atelier()
    .ovale(0.3, P.daim, { y: 0.78, sx: 0.72, sy: 0.72, sz: 1.35, deformer: corpsDaim }, 16)
    .ovale(0.05, DOS, { y: 0.985, z: 0.02, sx: 0.8, sy: 0.25, sz: 6.5, trait: false }, 8)
    .ovale(0.13, P.noir, { y: 0.82, z: -0.385, sx: 1.12, sy: 1.02, sz: 0.4 }, 10)
    .ovale(0.115, P.daimClair, { y: 0.82, z: -0.395, sx: 1.1, sz: 0.4, trait: false }, 10)
    .ovale(0.05, P.daimClair, { y: 0.9, z: -0.42, sx: 0.7, sy: 1.3, sz: 0.45, rx: -0.4 }, 8)
    .boite(0.015, 0.07, 0.012, P.noir, { y: 0.9, z: -0.445, rx: -0.4, trait: false });
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const z = 0.28 - k * 0.09;
      c.ovale(0.024, P.daimClair, { x: sx * (0.1 + 0.02 * Math.sin(k)), y: 0.965, z, sy: 0.35, trait: false }, 6)
        .ovale(0.02, P.daimClair, { x: sx * 0.17, y: 0.9, z: z - 0.04, sy: 0.4, sx: 0.6, trait: false }, 6);
    }
  }
  for (const [x, z, arriere] of [[-0.12, 0.25, false], [0.12, 0.25, false], [-0.12, -0.26, true], [0.12, -0.26, true]]) {
    const genou = [x, 0.38, z + (arriere ? -0.06 : 0.01)];
    c.ovale(0.075, P.daim, { x, y: 0.62, z: z + (arriere ? -0.02 : 0.02), sx: 0.75, sy: 1.5, sz: 0.95 }, 8)
      .fut([x, 0.66, z], genou, 0.042, 0.03, P.daim, 6)
      .boule(0.03, PATTE, { x: genou[0], y: genou[1], z: genou[2] }, 1)
      .fut(genou, [x, 0.04, z + 0.01], 0.026, 0.02, PATTE, 6)
      .ovale(0.03, P.noir, { x, y: 0.025, z: z + 0.02, sy: 0.75, sz: 1.2 }, 6);
  }
  if (!doux || !ctx.maillageUni) corps.add(maillage(doux ? doux.corps : c.fin(0, false)));
  // le cou part de l'épaule, vers l'avant et le haut ; pour brouter, il pivote jusqu'au sol. La tête : le crâne, le
  // museau qui s'affine, la truffe noire et la bouche, la gorge claire ; les yeux sombres et leur reflet ; les grandes
  // oreilles bordées de sombre, claires dedans ; le mâle a des bois à trois pointes (comme les cerfs sika)
  const t = atelier()
    .fut([0, -0.06, -0.06], [0, 0.31, 0.3], 0.11, 0.075, P.daim, 9)
    .ovale(0.12, P.daim, { y: 0.37, z: 0.37, sx: 0.95, sy: 0.95, sz: 1.1 }, 12)
    .ovale(0.085, P.daim, { y: 0.33, z: 0.49, sx: 0.85, sy: 0.82, sz: 1.35 }, 10)
    .ovale(0.042, P.noir, { y: 0.335, z: 0.6, sx: 1.05, sy: 0.85 }, 8)
    .boite(0.07, 0.008, 0.06, '#5a3a28', { y: 0.27, z: 0.56, trait: false })
    .ovale(0.075, P.daimClair, { y: 0.25, z: 0.36, sx: 0.85, sy: 0.6, sz: 0.85 }, 8)
    .ovale(0.06, P.daimClair, { y: 0.18, z: 0.26, sx: 0.9, sy: 0.9, sz: 0.5 }, 8);
  for (const s of [-1, 1]) {
    t.ovale(0.095, DOS, { x: s * 0.125, y: 0.47, z: 0.31, sx: 0.55, sz: 0.26, rz: s * 0.8 }, 8)
      .ovale(0.072, '#f6e7cc', { x: s * 0.13, y: 0.47, z: 0.325, sx: 0.42, sz: 0.12, rz: s * 0.8, trait: false }, 8)
      .ovale(0.026, '#1e1416', { x: s * 0.088, y: 0.405, z: 0.455, sx: 0.8, sy: 1.0, sz: 0.6 }, 8)
      .ovale(0.008, P.reflet, { x: s * 0.098, y: 0.418, z: 0.47, trait: false }, 5)
      .ovale(0.016, P.daimClair, { x: s * 0.085, y: 0.44, z: 0.43, sx: 1.6, sy: 0.6, sz: 0.5, trait: false }, 6);
    if (male) {
      const B = '#e8d9b8', b0 = [s * 0.05, 0.46, 0.36], b1 = [s * 0.11, 0.62, 0.32], b2 = [s * 0.15, 0.78, 0.25];
      t.fut(b0, b1, 0.02, 0.016, B, 6).fut(b1, b2, 0.016, 0.009, B, 5)
        .boule(0.016, B, { x: b1[0], y: b1[1], z: b1[2] }, 1)
        .fut(b1, [s * 0.15, 0.68, 0.44], 0.012, 0.006, B, 5)
        .fut([s * 0.07, 0.52, 0.35], [s * 0.1, 0.56, 0.45], 0.011, 0.005, B, 5);
    }
  }
  // (le style doux, 2026-12-23 : d'un seul maillage, les quatre pattes à part ; il marche, il court)
  const uni = doux && ctx.maillageUni, cou = pivot(ctx, 0, 0.86, 0.3, ...(uni ? [] : [maillage(doux ? doux.cou : t.fin(0, false))]));
  corps.add(cou);
  const pattes = uni ? doux.hanches.map(([x, y, z]) => { const g = new THREE.Group(); g.position.set(x, y, z); corps.add(g); return g; }) : [];
  const osDaim = uni ? [new THREE.Group(), new THREE.Group(), new THREE.Group()] : [], demi = sculpte ? new THREE.Group() : null;
  if (uni) {
    const [queue, ...oreilles] = osDaim;
    corps.clear(); corps.add(cou, ...pattes);
    // (V4 : la queue ; les oreilles, une à chaque côté du crâne)
    queue.position.set(0, 0.88, -0.375); corps.add(queue);
    oreilles.forEach((g, i) => { g.position.set((i ? 1 : -1) * 0.105, 0.468, 0.335); cou.add(g); });
    racine.updateMatrixWorld(true);
    const os = [corps, cou, ...pattes, queue, ...oreilles], un = new THREE.Matrix4();
    if (sculpte) {
      // (sculpté : une seule peau ; l'os de plus, à la naissance du cou, tourne à moitié)
      demi.position.copy(cou.position); corps.add(demi); os.push(demi); demi.updateMatrixWorld(true);
      racine.add(ctx.maillageUni([{ geo: doux.peau.geometrie, matrice: null, os: { membre: doux.membre, numeros: os.map((g, i) => i) } }, { geo: doux.queue.geometrie, matrice: null, os: 6 }], os, os.map((g) => g.matrixWorld.clone().invert()), racine));
    } else racine.add(ctx.maillageUni([{ geo: doux.tronc.geometrie, matrice: un, os: 0 }, { geo: doux.cou.geometrie, matrice: cou.matrixWorld.clone(), os: 1 }, ...doux.pattes.map((q, i) => ({ geo: q.geometrie, matrice: un, os: 2 + i })), { geo: doux.queue.geometrie, matrice: un, os: 6 }, ...doux.oreilles.map((q, i) => ({ geo: q.geometrie, matrice: cou.matrixWorld.clone(), os: 7 + i }))], os, os.map((g) => g.matrixWorld.clone().invert()), racine));
  }
  let phase = 0, pente = 0;
  const pas = [0, 0, 0, 0], queue = uni ? osDaim[0] : null, oreilles = uni ? osDaim.slice(1) : [];
  return {
    objet: racine,
    /** couche : 0 debout, 1 couché (la nuit ; il somnole, la tête tournée sur le côté). */
    animer(dt, temps, couche = 0, mouv = null) {
      if (mouv && pattes.length) {
        // (la foulée suit la vitesse : le pied ne glisse pas ; au trot, les pattes avancent en diagonale ; mouv : faune.js, { v, vers, eveil })
        const A = mouv.v > 0.05 ? Math.min(0.62, 0.3 + 0.075 * mouv.v) : 0, taille = racine.scale.x;
        if (A) phase += (mouv.v * dt * 2 * Math.PI) / (4 * 0.72 * Math.sin(A) * taille);
        pattes.forEach((g, i) => { const vise = A * Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)); pas[i] += (vise - pas[i]) * Math.min(1, dt * (A ? 24 : 9)); });
      }
      const eveil = mouv ? mouv.eveil * (1 - 0.5 * couche) : 0, bond = mouv ? Math.min(1, mouv.v / 4.6) : 0;
      // il broute : le cou descend, reste, remonte ; une oreille qui bouge
      const cycle = (temps * 0.25 + decalage) % 1;
      let bas = (cycle < 0.45 ? Math.min(1, cycle / 0.08) : Math.max(0, 1 - (cycle - 0.45) / 0.1)) * (1 - eveil), elan = 0;
      if (uni) {
        // (V4 : toutes les dix secondes ; la tête prend un peu d'élan, descend en une seconde, broute, remonte et dépasse à peine avant de se poser. Elle tombait et
        // se relevait en un tiers de seconde, d'un trait)
        const s = (temps + decalage * 41) % 10.2, doux1 = (v) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); }, bosse1 = (v) => (v > 0 && v < 1 ? Math.sin(Math.PI * v) ** 2 : 0);
        bas = doux1((s - 0.4) / 1.1) * (1 - doux1((s - 6.1) / 1.25)) * (1 - eveil);
        elan = (bosse1(s / 0.8) * 0.09 + bosse1((s - 6.9) / 1.1) * 0.08) * (1 - eveil) * (1 - couche);
      }
      corps.position.y = -0.57 * couche + 0.07 * bond * Math.abs(Math.sin(phase));
      cou.rotation.x = (1.85 * bas + Math.sin(temps * 3 + decalage * 7) * 0.03 * bas) * (1 - couche) + (0.75 + Math.sin(temps * 0.6 + decalage * 4) * 0.04) * couche;
      cou.rotation.y = 0.25 * Math.sin(temps * 0.4 + decalage * 5) * (1 - bas) * (1 - couche) + (decalage > 0.45 ? 0.6 : -0.6) * couche;
      if (eveil > 0.001) { cou.rotation.y += (mouv.vers - cou.rotation.y) * eveil; cou.rotation.x += (-0.12 - 0.1 * bond - cou.rotation.x) * eveil * (1 - 0.6 * couche); }
      if (uni) {
        cou.rotation.x -= elan;
        if (demi) demi.quaternion.identity().slerp(cou.quaternion, 0.5);
        // il suit la pente du sol (faune.js) ; pour brouter, une patte de devant avance, le poids passe à l'arrière
        pente += ((mouv?.pente || 0) * (1 - couche) - pente) * Math.min(1, dt * 6);
        corps.rotation.x = -pente;
        if (!(mouv?.v > 0.05)) { const f = Math.min(1, dt * 9); pas[1] += (-0.2 * bas - pas[1]) * f; pas[2] += (0.1 * bas - pas[2]) * f; }
        // (couché : les pattes de devant repliées sous le poitrail, celles de derrière sous le ventre ; elles s'enfonçaient toutes droites dans le sol)
        pattes.forEach((g, i) => { g.rotation.x = pas[i] * (1 - couche) + (i < 2 ? 1.5 : -1.42) * couche; });
        // une oreille frémit, puis l'autre ; dressées vers celui qui approche ; la queue bat par moments
        oreilles.forEach((g, i) => { const c = (temps * 0.31 + decalage * 3 + i * 0.43) % 1, v = c < 0.07 ? Math.sin((c / 0.07) * Math.PI * 2) * 0.45 : 0, k = i ? 1 : -1; g.rotation.set(-0.15 * eveil + 0.25 * bas, k * (v - 0.35 * eveil), k * (0.18 * eveil - 0.22 * bas)); });
        const q = (temps * 0.17 + decalage * 2) % 1;
        queue.rotation.set(0.25 * eveil + 0.4 * bond, q < 0.14 ? Math.sin((q / 0.14) * Math.PI * 5) * 0.4 : 0, 0);
      }
    },
  };
}

/**
 * Bunbuku, le marchand ambulant (2026-10-23) : un vieux tanuki debout, gros ventre et grand chapeau de paille comme les
 * statues de Shigaraki, la bouteille de saké dans une main, son livre de comptes dans l'autre ; sur le dos, la boîte
 * à tiroirs des colporteurs et son fanion « 小判 » (il n'accepte que les koban). Son nom vient du conte de la bouilloire
 * enchantée (Bunbuku chagama). Environ 1,35 m. Il se dandine, respire, lève sa bouteille de temps en temps, cligne des
 * yeux et regarde qui s'approche. Renvoie { objet, animer(dt, temps, vers) (vers : l'angle du joueur, ou null), saluer() }.
 */
export function creerMarchand(ctx) {
  const { THREE, atelier, maillage } = ctx;
  const PI = Math.PI, BR = '#8f6f50', FO = '#4a3a30', CR = '#efe3cc', VE = '#e6d2ae', IND = '#33456e', BOIS = '#b8875a';
  const racine = new THREE.Group(), corps = new THREE.Group();
  racine.add(corps);
  const doux = ctx.doux ? formesMarchand(ctx) : null;   // (le style doux : animaux.js)
  const c = atelier()
    .ovale(0.075, FO, { x: -0.12, y: 0.05, z: 0.05, sy: 0.6, sz: 1.3 }, 10).ovale(0.075, FO, { x: 0.12, y: 0.05, z: 0.05, sy: 0.6, sz: 1.3 }, 10)
    .cylindre(0.075, 0.08, 0.2, 10, FO, { x: -0.12, y: 0.15 }).cylindre(0.075, 0.08, 0.2, 10, FO, { x: 0.12, y: 0.15 })
    .ovale(0.3, BR, { y: 0.52, sx: 1.05, sy: 1.08, sz: 0.92 }, 18)
    .ovale(0.22, FO, { y: 0.8, z: -0.02, sx: 1.2, sy: 0.4, sz: 0.85 }, 14)
    // le gilet indigo sans manches, ouvert sur le ventre
    .piece(new THREE.CylinderGeometry(0.27, 0.315, 0.32, 22, 1, true, 0.85, 2 * PI - 1.7), IND, { y: 0.7, sz: 0.95, teinte: (x, y) => (y > 0.84 ? '#f3efe4' : IND) })
    // la queue touffue, au bout sombre
    .ovale(0.11, BR, { y: 0.24, z: -0.3, sx: 0.8, sy: 0.7, sz: 1.5, rx: 0.6 }, 10).ovale(0.07, FO, { y: 0.16, z: -0.44, sx: 0.85, sz: 1.2, rx: 0.6 }, 8);
  // la boîte à tiroirs sur le dos, son petit toit, ses bretelles ; le fanion « 小判 »
  c.boite(0.5, 0.62, 0.3, BOIS, { y: 0.75, z: -0.42 })
    .pignon(0.6, 0.12, 0.38, '#6a4a30', { y: 1.06, z: -0.42 });
  // ses tiroirs, au dos : trois rangs de deux, chacun sa poignée de laiton
  for (const y of [0.55, 0.74, 0.93]) {
    for (const x of [-0.115, 0.115]) c.boite(0.2, 0.15, 0.02, '#9a6a42', { x, y, z: -0.575 }).boule(0.014, '#e8b941', { x, y, z: -0.59, trait: false }, 0);
  }
  for (const s of [-1, 1]) {
    c.baton([s * 0.14, 1.0, -0.3], [s * 0.18, 0.86, -0.12], 0.025, '#6a4a30', 5);
    for (const y of [0.53, 0.68, 0.83, 0.98]) c.boule(0.016, '#e8b941', { x: s * 0.12, y, z: -0.265, trait: false }, 0);
  }
  c.baton([0.2, 1.05, -0.5], [0.2, 1.62, -0.52], 0.012, '#6a4a30', 5)
    .boite(0.004, 0.16, 0.26, '#c8302c', { x: 0.2, y: 1.5, z: -0.39 })
    .boite(0.014, 0.09, 0.09, '#fbf6ea', { x: 0.2, y: 1.5, z: -0.35, trait: false });   // (5 mm devant le rouge de chaque côté : à 1 mm, le carré blanc scintillait de loin)
  corps.add(maillage(doux ? doux.corps : c.fin(0, false)));
  // le gros ventre (à part : il respire)
  const ventre = maillage(doux ? doux.ventre : atelier().ovale(0.25, VE, { z: 0.1, sx: 0.92, sy: 0.95, sz: 0.75 }, 16).fin(0, false));
  ventre.position.y = 0.47;
  corps.add(ventre);
  // les bras : la bouteille de saké (tokkuri) dans la main gauche, le livre de comptes dans la droite
  const bras = [-1, 1].map((s, k) => {
    const a = atelier().cylindre(0.065, 0.058, 0.3, 10, FO, { y: -0.13 }).ovale(0.07, FO, { y: -0.3, sy: 0.9 }, 10);
    if (s > 0) {
      a.baton([0, -0.33, 0.04], [0, -0.42, 0.05], 0.008, '#c8302c', 4, { trait: false })
        .ovale(0.075, '#efe6cf', { y: -0.5, z: 0.06, sy: 1.15 }, 12).cylindre(0.022, 0.03, 0.08, 10, '#efe6cf', { y: -0.4, z: 0.06 })
        .boite(0.07, 0.06, 0.005, '#3a3236', { y: -0.5, z: 0.137, trait: false });
    } else a.boite(0.03, 0.22, 0.16, '#f3ead8', { y: -0.32, z: 0.08, rx: -0.2 }).boite(0.04, 0.05, 0.17, '#3f6aa0', { y: -0.22, z: 0.06, rx: -0.2, trait: false });   // (la bande à 5 mm de la couverture : à 1 mm, elle scintillait)
    const b = pivot(ctx, s * 0.3, 0.72, 0.02, maillage(doux ? doux.bras[k] : a.fin(0, false)));
    b.rotation.z = s * 0.35;
    b.rotation.x = -0.25;
    corps.add(b);
    return b;
  });
  // la tête : la face claire, le masque sombre autour des yeux, les gros sourcils blancs d'un vieux tanuki, le grand
  // chapeau de paille (kasa) et sa jugulaire
  const t = atelier()
    .ovale(0.22, BR, { y: 0.1, sx: 1.12, sy: 0.95 }, 18)
    .ovale(0.11, CR, { y: 0.04, z: 0.17, sx: 1.25, sy: 0.75, sz: 0.85 }, 12)
    .ovale(0.036, '#2a2224', { y: 0.085, z: 0.268, sx: 1.3, sy: 0.85 }, 8)
    .piece(new THREE.TorusGeometry(0.034, 0.007, 3, 10, PI * 0.8), '#5a3a30', { y: 0.0, z: 0.262, rz: PI * 1.1, trait: false })
    .cone(0.03, 0.08, 5, '#f4efe6', { y: -0.04, z: 0.22, rx: PI - 0.4 });
  for (const s of [-1, 1]) {
    t.ovale(0.075, FO, { x: s * 0.085, y: 0.12, z: 0.15, sx: 1.25, sz: 0.5, rz: -s * 0.4, ry: s * 0.45 }, 10)
      .ovale(0.042, '#f4efe6', { x: s * 0.09, y: 0.215, z: 0.17, sx: 1.4, sy: 0.55, sz: 0.5, rz: s * 0.2 }, 8)
      .ovale(0.065, FO, { x: s * 0.17, y: 0.27, z: -0.03, sz: 0.45, rz: -s * 0.4 }, 8)
      .baton([s * 0.2, 0.05, 0.02], [s * 0.05, -0.1, 0.15], 0.006, '#e9dcb8', 4, { trait: false });
  }
  t.piece(new THREE.ConeGeometry(0.44, 0.16, 26, 2), '#e6c87a', { y: 0.37, z: -0.01, rx: -0.12, teinte: (x, y, z) => (Math.floor(Math.hypot(x, z + 0.01) / 0.055) % 2 ? '#e6c87a' : '#c9a65a') })
    .boule(0.03, '#c9a65a', { y: 0.46, z: -0.02 }, 1);
  const tete = pivot(ctx, 0, 0.92, 0.06, maillage(doux ? doux.tete : t.fin(0, false)));
  corps.add(tete);
  const yeux = doux ? doux.yeux.map((q) => { const g = pivot(ctx, ...q.p, maillage(q.g, false)); g.rotation.set(q.r[0], q.r[1], 0, 'YXZ'); tete.add(g); return g; }) : [-1, 1].map((s) => {
    const a = atelier().piece(new THREE.CircleGeometry(0.022, 12), '#1e1418', { trait: false }).piece(new THREE.CircleGeometry(0.007, 8), '#ffffff', { x: s * 0.006, y: 0.007, z: 0.001, trait: false });
    const g = pivot(ctx, s * 0.085, 0.13, 0.205, maillage(a.fin(0, false), false));
    g.rotation.set(-0.15, s * 0.4, 0);
    tete.add(g);
    return g;
  });
  const cligner = cligneur(yeux);
  let salut = 0, bouteille = 7, regard = 0;
  return {
    objet: racine,
    saluer() { salut = 1; },
    animer(dt, temps, vers = null) {
      cligner(dt);
      corps.rotation.z = Math.sin(temps * 1.1) * 0.035;
      ventre.scale.set(1 + Math.sin(temps * 1.6) * 0.015, 1 + Math.sin(temps * 1.6) * 0.02, 1);
      // de temps en temps, il lève sa bouteille de saké (et la redescend)
      bouteille -= dt;
      if (bouteille < -1.6) bouteille = 8 + Math.random() * 6;
      const leve = bouteille < 0 ? Math.sin((-bouteille / 1.6) * PI) : 0;
      bras[1].rotation.x = -0.25 - 1.2 * leve;
      salut = Math.max(0, salut - dt * 0.9);
      corps.rotation.x = Math.sin(Math.min(1, salut) * PI) * 0.35;
      // il tourne la tête vers le voyageur qui s'approche
      regard += ((vers === null ? 0 : Math.max(-0.9, Math.min(0.9, vers))) - regard) * Math.min(1, dt * 3);
      tete.rotation.y = regard + Math.sin(temps * 0.4) * 0.06;
      tete.rotation.x = -0.05 + leve * -0.12;
    },
  };
}
