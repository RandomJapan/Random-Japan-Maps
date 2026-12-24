// ================================================================
//  Les compagnons du style doux (la refonte graphique du 2026-12-22, d'après les planches du propriétaire,
//  instructions/Refonte-Japon/Planches/03-Personnages.png) : une grosse tête ronde, des yeux noirs en ovale, des joues roses, un
//  sourire, des pattes potelées, un pelage en touffes arrondies. Chacun garde ce qui le fait reconnaître : ses marques, son collier,
//  sa queue. Un seul maillage, qui suit ses os (fondre, allures.js) : le bassin, le poitrail, la tête, les oreilles, la queue en trois
//  bouts, les pattes qui plient, et ses yeux (ouverts, ou fermés de plaisir).
//  Mêmes mesures et mêmes prises que FORMES (personnages.js) : les accessoires, ce qu'on porte sur le dos vont toujours.
// ================================================================
import { amorti, rampe, creerRessort, creerMembre, creerTrotteur, plierJambe } from './allures.js';
import { clairci, oeil, oeilContent } from './formes.js';

const PI = Math.PI, mele = (a, b, t) => a + (b - a) * t;
const borner = (v, a, b) => Math.min(b, Math.max(a, v));
/** Une bosse douce, 1 au point c, 0 au-delà de r. */
export const bosse = (d, r) => { const t = Math.max(0, 1 - (d * d) / (r * r)); return t * t; };

/** Une forme ronde d'un seul tenant : chaque point (x, y, z) d'une boule de rayon 1 va où dit place. */
export const rond = (THREE, a, couleur, place, o = {}, w = 22, h = 16) => (a.muet ? a : a.piece(new THREE.SphereGeometry(1, w, h), couleur, { ...o, deformer: place }));

/**
 * Une queue : un boudin le long de points [x, y, z, rayon], ses touffes en spirale ; elle suit ses trois os (numeros). os : les hauteurs (0 à 1 le long de la
 * queue) où commence chaque os.
 */
export function queueTouffue(THREE, points, { cotes = 14, pas = 26, touffes = 5, creux = 0.1 } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), n = points.length - 1, pos = [], t0 = [];
  const rayon = (t) => { const k = Math.min(n - 1e-4, t * n), i = Math.floor(k), f = k - i, q = f * f * (3 - 2 * f); return points[i][3] + (points[i + 1][3] - points[i][3]) * q; };
  const X = new THREE.Vector3(1, 0, 0), T = new THREE.Vector3(), Y = new THREE.Vector3();
  const anneau = (i) => {
    const t = i / pas, p = c.getPoint(t); c.getTangent(t, T); Y.crossVectors(T, X).normalize();
    return Array.from({ length: cotes }, (_, k) => {
      const a = (k / cotes) * 2 * PI, r = rayon(t) * (1 + creux * Math.sin(touffes * a + t * 9) * Math.sin(PI * Math.min(1, t * 1.15)));
      return [p.x + X.x * Math.cos(a) * r + Y.x * Math.sin(a) * r, p.y + X.y * Math.cos(a) * r + Y.y * Math.sin(a) * r, p.z + X.z * Math.cos(a) * r + Y.z * Math.sin(a) * r, t];
    });
  };
  let A = anneau(0);
  for (let i = 1; i <= pas; i++) {
    const B = anneau(i);
    for (let k = 0; k < cotes; k++) { const l = (k + 1) % cotes; for (const q of [A[k], A[l], B[l], A[k], B[l], B[k]]) { pos.push(q[0], q[1], q[2]); t0.push(q[3]); } }
    A = B;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return { g, courbe: c, t: t0 };
}

/**
 * Une tache peinte sur une forme ronde (une joue, une marque) : elle en suit la peau, un millimètre au-dessus. surface(x, y, z) : la même que celle de rond ; lon,
 * lat : où elle est (radians, 0 : droit devant) ; l, h : ses demi-largeurs (radians) ; o.tourne : son inclinaison ; o.pointe : effilée vers un bout ; o.c2 : la couleur du bord ; o.n, o.m : sa finesse (anneaux, tours).
 */
export function tache(THREE, a, surface, lon, lat, l, h, c, o = {}) {
  if (a.muet) return a;
  const n = o.n || 10, m = o.m || 24, C = Math.cos(o.tourne || 0), S = Math.sin(o.tourne || 0), e = o.e ?? 0.0012, pos = [], bord = [];
  const point = (k, q) => {
    const r = k / n, t = (q / m) * 2 * PI, u0 = Math.cos(t) * r, v0 = Math.sin(t) * r * (1 - (o.pointe || 0) * Math.max(0, u0)), x = u0 * l, y = v0 * h;
    const A = lon + x * C - y * S, B = lat + x * S + y * C, d = [Math.sin(A) * Math.cos(B), Math.sin(B), Math.cos(A) * Math.cos(B)], p = surface(...d), z = surface(0, 0, 0);
    const N = [p[0] - z[0], p[1] - z[1], p[2] - z[2]], L = Math.hypot(...N) || 1;
    return [p[0] + (N[0] / L) * e, p[1] + (N[1] / L) * e, p[2] + (N[2] / L) * e];
  };
  for (let k = 0; k < n; k++) for (let q = 0; q < m; q++) for (const [i, j] of [[k, q], [k + 1, q], [k + 1, q + 1], [k, q], [k + 1, q + 1], [k, q + 1]]) { if (k === 0 && i === 0 && j === q + 1) { pos.push(...point(0, 0)); bord.push(0); continue; } pos.push(...point(i, j)); bord.push(i / n); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const milieu = point(0, 0), loin = point(n, 0), R = Math.hypot(loin[0] - milieu[0], loin[1] - milieu[1], loin[2] - milieu[2]);
  return a.piece(g, c, { trait: false, ...(o.c2 ? { parSommet: (x, y, z) => [c, o.c2, rampe(0.45, 1, Math.hypot(x - milieu[0], y - milieu[1], z - milieu[2]) / R)] } : {}) });
}

/** Les yeux posés sur le crâne (surface : comme rond), à lon et lat radians de chaque côté du milieu : ils regardent où regarde la peau. */
export function yeuxSur(surface, lon, lat, k, o = {}) {
  return [-1, 1].map((s) => {
    const p = (a, b) => surface(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), q = p(s * lon, lat), u = p(s * lon + 0.02, lat), v = p(s * lon, lat + 0.02), U = u.map((x, i) => x - q[i]), V = v.map((x, i) => x - q[i]);
    const N = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], L = Math.hypot(...N), n = N.map((x) => x / L);
    return { p: q.map((x, i) => x - n[i] * 0.0015), r: [-Math.asin(n[1]), Math.atan2(n[0], n[2]), 0], k, ...o };
  });
}

/** Le bout du museau : la truffe et son éclat, les deux arcs du sourire, la bouche ouverte et la langue. y, z : la truffe ; k : la taille. */
export function museau(THREE, a, noir, y, z, k = 1) {
  a.ovale(0.021 * k, noir, { y, z, sx: 1.25, sy: 0.9, sz: 0.7 }, 12).ovale(0.006 * k, '#ffffff', { x: -0.006 * k, y: y + 0.008 * k, z: z + 0.0125 * k, sx: 1.4, sz: 0.4, trait: false }, 8);
  rond(THREE, a, '#8c2f38', (X, Y, Z) => [X * 0.026 * k, y - 0.036 * k + (Y > 0 ? Y * 0.004 : Y * 0.026) * k, z - 0.018 * k + Z * 0.0125 * k + (Y > 0 ? 0.004 : 0.012 * Y) * k], { trait: false }, 12, 8);
  rond(THREE, a, '#f2918f', (X, Y, Z) => [X * 0.017 * k, y - 0.053 * k + Y * 0.0085 * k, z - 0.0205 * k + Z * 0.0115 * k], { trait: false }, 10, 6);
  for (const s of [-1, 1]) a.tube([[s * 0.001, y - 0.016 * k, z + 0.003 * k], [s * 0.012 * k, y - 0.03 * k, z - 0.002 * k], [s * 0.028 * k, y - 0.031 * k, z - 0.012 * k], [s * 0.039 * k, y - 0.022 * k, z - 0.026 * k]], 0.003 * k, '#6b3a34', { cotes: 5, pas: 10, trait: false });
}

/** La façon de courir de chacun (creerTrotteur, allures.js) : la loutre bondit très tôt, le dos rond ; l'esprit trottine sur deux pattes, sans jamais galoper. */
export const ALLURES = {
  kon: { cheville: 0.03 },
  pon: { appui: 0.16, cheville: 0.03, leve: 0.045, cadence: 2.2 },
  chapu: { appui: 0.1, cheville: 0.022, leve: 0.04, trot: [0.5, 1.0], galop: [1.5, 2.6], cadence: 2.3, bond: 1.25 },
  gao: { appui: 0.22, cheville: 0.036 },
  saya: { appui: 0.1, cheville: 0.026, leve: 0.045, trot: [0.3, 0.9], galop: [90, 99], cadence: 2.5 },
};

/** Les formes douces des compagnons (sorte : « vol », un corps qui flotte et ondule ; « deux », debout sur deux jambes ; sinon, à quatre pattes). */
export const FORMES_DOUCES = {
  // Kon, le renard blanc d'Inari : le dedans des oreilles rose, les marques rouges du front et des yeux, le bavoir rouge et son grelot doré, la queue en
  // panache recourbée, au bout rouge
  kon({ THREE, atelier, P }) {
    const W = P.renard, O = '#d9d3e6', R = P.renardRouge, ROSE = '#f4a6a4', JOUE = '#f7aba2';
    // le pelage : blanc, ses creux d'un gris violet très clair (les ombres des planches), jamais de gris plat
    const pelage = (bas, haut) => (x, y) => [O, W, rampe(bas, haut, y)];
    // le corps, un œuf couché : la croupe ronde, le poitrail bombé, le ventre rentré
    const corps = rond(THREE, atelier(), W, (x, y, z) => {
      const av = Math.max(0, z), ar = Math.max(0, -z);
      return [x * (0.122 + 0.012 * ar - 0.012 * av), 0.262 + y * (0.115 + 0.012 * av) + 0.03 * av * av - (y < 0 ? 0.012 * (1 - z * z) * y : 0), -0.012 + z * 0.198];
    }, { parSommet: pelage(0.14, 0.25) }, 24, 18);
    // le jabot : trois touffes rondes sur le poitrail, sous le bavoir
    for (const [x, y, z, r] of [[-0.05, 0.222, 0.148, 0.045], [0.05, 0.222, 0.148, 0.045], [0, 0.205, 0.166, 0.05]]) corps.ovale(r, W, { x, y, z, sx: 0.85, sy: 1.25, sz: 0.75, rx: -0.35, parSommet: pelage(0.16, 0.24) }, 12);
    // la tête : une grosse boule un peu large, les joues en touffes, le museau court, la truffe, le sourire
    const crane = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.82, y + 0.42, z - 0.2), 0.75); return [x * 0.172 * (1 + 0.1 * jo), 0.098 + y * 0.156, 0.05 + z * 0.155]; };
    const tete = rond(THREE, atelier(), W, crane, { parSommet: pelage(-0.045, 0.05) }, 26, 20);
    rond(THREE, tete, W, (x, y, z) => [x * 0.07, 0.046 + y * 0.05, 0.172 + z * 0.07], { parSommet: pelage(-0.005, 0.03) }, 16, 12);
    tete.ovale(0.021, P.noir, { y: 0.066, z: 0.238, sx: 1.25, sy: 0.9, sz: 0.7 }, 12).ovale(0.006, '#ffffff', { x: -0.006, y: 0.074, z: 0.2505, sx: 1.4, sz: 0.4, trait: false }, 8);
    // (la bouche : deux arcs sous la truffe, et la langue rose dans le sourire)
    rond(THREE, tete, '#8c2f38', (x, y, z) => [x * 0.029, 0.032 + (y > 0 ? y * 0.004 : y * 0.03), 0.2175 + z * 0.0125 + (y > 0 ? 0.004 : 0.009 * y)], { trait: false }, 12, 8);
    rond(THREE, tete, '#f2918f', (x, y, z) => [x * 0.019, 0.0125 + y * 0.0095, 0.2155 + z * 0.0115], { trait: false }, 10, 6);
    for (const s of [-1, 1]) {
      tete.tube([[s * 0.001, 0.05, 0.2425], [s * 0.012, 0.036, 0.2375], [s * 0.03, 0.036, 0.226], [s * 0.041, 0.045, 0.211]], 0.0032, '#7a3a3a', { cotes: 5, pas: 10, trait: false })
        // la touffe de la joue, en deux pointes rondes
        .piece(new THREE.SphereGeometry(1, 12, 10), W, { deformer: (x, y, z) => { const k = 0.5 + 0.5 * x; return [s * (0.13 + 0.062 * x), 0.03 - 0.022 * k * k + y * 0.034 * (1 - 0.55 * k), 0.03 + z * 0.042 * (1 - 0.4 * k)]; }, parSommet: pelage(-0.01, 0.045) });
      // la joue rose ; la marque rouge au coin de l'œil, celle des renards des sanctuaires
      tache(THREE, tete, crane, s * 0.74, -0.32, 0.2, 0.135, JOUE, { c2: '#fff4f2' });
      tache(THREE, tete, crane, s * 0.79, 0.26, 0.125, 0.052, R, { tourne: s > 0 ? 0.62 : PI - 0.62, pointe: 0.55 });
    }
    // la goutte rouge du front
    tache(THREE, tete, crane, 0, 0.6, 0.15, 0.075, R, { tourne: PI / 2, pointe: 0.6 });
    // la houppe, entre les oreilles
    for (const [x, rz, k] of [[-0.022, 0.5, 0.8], [0.004, -0.1, 1], [0.028, -0.6, 0.75]]) tete.ovale(0.024 * k, W, { x, y: 0.262, z: 0.035, sx: 0.75, sy: 1.5, rz }, 10);
    // une oreille : un grand triangle rond, bombé derrière, creusé et rose devant
    const oreille = (s) => {
      const a = atelier(), place = (k, e) => (x, y, z) => { const h = 0.5 + 0.5 * y, l = Math.sqrt(Math.max(0, 1 - y * y)), large = (0.062 * (1 - h) ** 0.75 + 0.012) * k; return [(x / (l || 1)) * large * Math.min(1, l * 2.4), -0.02 + h * 0.178 * (e ? 0.86 : 1) + (e ? 0.016 : 0), (z / (l || 1)) * (e ? 0.006 : 0.024) * Math.min(1, l * 2.4) * (1 - 0.5 * h) + (e ? 0.0205 * (1 - 0.5 * h) : 0)]; };
      a.piece(new THREE.SphereGeometry(1, 16, 14), W, { deformer: place(1, false), parSommet: (x, y) => [W, W, 1] })
        .piece(new THREE.SphereGeometry(1, 14, 12), ROSE, { deformer: place(0.66, true), trait: false, parSommet: (x, y) => ['#ec7f80', ROSE, rampe(0.0, 0.1, y)] });
      return { p: [s * 0.098, 0.208, 0.03], r: [-0.06, s * 0.34, -s * 0.27], a };
    };
    // une patte : la cuisse ronde, le bas potelé, le chausson
    const patte = (avant) => {
      const a = atelier(), T = avant ? 0.044 : 0.057, pts = [[0.045, 0.012], [0.03, T * 0.8], [0.0, T], [-0.04, T * 0.96], [-0.08, avant ? 0.041 : 0.044], [-0.115, 0.036], [-0.15, 0.0345], [-0.172, 0.036]];
      a.piece(new THREE.LatheGeometry([...pts].reverse().map(([y, r]) => new THREE.Vector2(r, y)), 14), W, { sx: 0.92, sz: avant ? 1.02 : 1.16, parSommet: pelage(-0.17, -0.09) });
      rond(THREE, a, W, (x, y, z) => [x * 0.042 * (1 + 0.1 * z), -0.183 + (y > 0 ? y * 0.03 : y * 0.022), 0.012 + z * 0.052], { parSommet: (x, y) => [O, W, rampe(-0.2, -0.18, y)] }, 14, 10);
      for (const x of [-0.014, 0.014]) a.tube([[x, -0.166, 0.054], [x, -0.18, 0.0625], [x, -0.194, 0.06]], 0.0022, '#cfc6d6', { cotes: 4, pas: 5, trait: false });
      return a;
    };
    const Q = queueTouffue(THREE, [[0, 0, 0.02, 0.034], [0, 0.03, -0.06, 0.05], [0, 0.11, -0.115, 0.082], [0, 0.215, -0.105, 0.098], [0, 0.3, -0.045, 0.078], [0, 0.335, 0.018, 0.034], [0, 0.337, 0.04, 0.002]]);
    const queue = atelier().piece(Q.g, W, { parSommet: (x, y, z) => { const bout = rampe(0.262, 0.272, y - 0.35 * z + 0.012 * Math.sin(5 * Math.atan2(x, z + 0.06))); return bout > 0.5 ? [clairci(R, 0.12), R, rampe(0.3, 0.36, y)] : [O, W, rampe(0.0, 0.11, y)]; } });
    return {
      corps, tete: { p: [0, 0.335, 0.115], a: tete }, oreilles: [oreille(-1), oreille(1)],
      yeux: [-1, 1].map((s) => ({ p: [s * 0.0665, 0.108, 0.1885], r: [0.05, s * 0.42, 0], k: 0.62 })),
      queue: { p: [0, 0.29, -0.172], a: queue, os: [[0, 0, 0], [0, 0.1, -0.11], [0, 0.23, -0.1]] },
      patte, avant: { x: 0.066, y: 0.21, z: 0.1 }, arriere: { x: 0.074, y: 0.205, z: -0.118 }, l1: 0.095, l2: 0.08, cheville: 0.03,
      echine: [0, 0.27, 0.0], accroupi: 0.095, pente: -0.46, redresse: -0.06, assise: { avant: 0.085, arriere: -0.045 }, allure: ALLURES.kon,
      accessoires: {
        cou: { c: [0, 0.335, 0.118], rx: PI / 2 - 0.5, r: 0.1 }, devant: [0, 0.29, 0.21], crane: { p: [0, 0.236, 0.03], r: 0.115 }, foulard: '#2f6fb0',
        bandana: { r: 0.103, tube: 0.021 }, triangle: [0, 0.272, 0.226], triangleR: 0.075, collier: false, grelot: [0, 0.246, 0.232], grelotR: 0.034, dos: [0, 0.375, -0.06],
      },
      // son collier, son bavoir et son grelot : sur le poitrail
      parure(a) {
        a.piece(new THREE.TorusGeometry(0.099, 0.0135, 8, 26), R, { y: 0.332, z: 0.116, rx: PI / 2 - 0.5 });
        rond(THREE, a, R, (x, y, z) => { const b = 0.5 - 0.5 * y; return [x * 0.076 * (0.72 + 0.42 * b), 0.268 + y * 0.058, 0.202 + z * 0.014 - 0.016 * (x * x) - 0.012 * b * b]; }, { rx: 0, parSommet: (x, y) => [clairci('#c93a26', 0.02), R, rampe(0.215, 0.245, y)] }, 18, 12);
        a.boule(0.024, P.grelot, { y: 0.243, z: 0.222 }, 2).boite(0.027, 0.0045, 0.006, '#7a5a20', { y: 0.238, z: 0.2445, trait: false }).boule(0.0045, '#7a5a20', { y: 0.23, z: 0.2435, trait: false }, 0);
      },
    };
  },
  // Pon, le tanuki, comme les statues à la porte des auberges : tout rond, le masque brun autour des yeux, le ventre crème, les pattes sombres, sa feuille
  // sur la tête (celle qui lui sert à se changer), la grosse queue au bout noir. Il s'assoit sur son derrière et se tambourine le ventre
  pon({ THREE, atelier, P }) {
    const B = clairci(P.tanuki, 0.08), BC = clairci(P.tanukiClair, 0.12), D = P.tanukiFonce, CR = P.tanukiCreme, V = clairci(P.tanukiVentre, 0.15), MASQUE = '#5f4636', OMBRE = '#7a5d47', F1 = P.feuilleTanuki, F2 = '#3f7a35';
    const pelage = (bas, haut) => (x, y) => [OMBRE, B, rampe(bas, haut, y)];
    const tronc = (x, y, z) => { const av = Math.max(0, z), bas = Math.max(0, -y); return [x * (0.152 + 0.012 * bas - 0.02 * av), 0.268 + y * (0.14 - 0.008 * av) + 0.034 * av * av, -0.018 + z * (0.185 + 0.008 * bas)]; };
    const corps = rond(THREE, atelier(), B, tronc, { parSommet: pelage(0.13, 0.26) }, 26, 20);
    // (le ventre : une grande tache crème, du poitrail au bas du ventre : c'est elle qu'on voit quand il est assis)
    tache(THREE, corps, tronc, 0, -0.62, 0.66, 0.88, V, { c2: CR, n: 14, e: 0.0025 });
    const crane = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.84, y + 0.4, z - 0.25), 0.8); return [x * 0.176 * (1 + 0.12 * jo), 0.092 + y * 0.15, 0.045 + z * 0.152]; };
    const tete = rond(THREE, atelier(), B, crane, { parSommet: pelage(-0.05, 0.05) }, 28, 22);
    for (const s of [-1, 1]) {
      // le masque, qui tombe vers la joue ; le sourcil crème ; la touffe claire de la joue
      tache(THREE, tete, crane, s * 0.52, -0.03, 0.36, 0.25, MASQUE, { tourne: s > 0 ? -0.5 : PI + 0.5, n: 14, e: 0.0016 });
      tache(THREE, tete, crane, s * 0.36, 0.43, 0.15, 0.085, CR, { tourne: s > 0 ? 0.25 : -0.25 });
      tache(THREE, tete, crane, s * 0.86, -0.36, 0.15, 0.1, '#e79a86', { c2: '#b98268', e: 0.0026 });
      tete.piece(new THREE.SphereGeometry(1, 12, 10), BC, { deformer: (x, y, z) => { const k = 0.5 + 0.5 * x; return [s * (0.136 + 0.066 * x), 0.028 - 0.03 * k * k + y * 0.042 * (1 - 0.5 * k), 0.012 + z * 0.044 * (1 - 0.4 * k)]; }, parSommet: (x, y) => [B, BC, rampe(-0.01, 0.05, y)] });
    }
    rond(THREE, tete, CR, (x, y, z) => [x * 0.068, 0.036 + y * 0.047, 0.163 + z * 0.066], { parSommet: (x, y) => ['#e2d0b0', CR, rampe(-0.01, 0.03, y)] }, 16, 12);
    museau(THREE, tete, P.noir, 0.056, 0.2265, 1.12);
    // une oreille : ronde, sombre au bord, crème dedans
    const oreille = (s) => {
      const a = atelier();
      rond(THREE, a, D, (x, y, z) => [x * 0.05, 0.03 + y * 0.052, z * 0.024], {}, 16, 12);
      rond(THREE, a, CR, (x, y, z) => [x * 0.031, 0.026 + y * 0.034, 0.0155 + z * 0.0115], { trait: false }, 14, 10);
      return { p: [s * 0.107, 0.2, 0.02], r: [-0.05, s * 0.3, -s * 0.42], a };
    };
    // la feuille, posée de travers : bombée, sa nervure, sa queue
    const feuille = (u, v) => { const l = 0.068 * Math.sin(PI * Math.min(1, u * 0.94 + 0.03)) ** 0.8; return [v * l, 0.022 * Math.sin(PI * u) - 0.02 * v * v, (u - 0.5) * 0.215]; };
    tete.piece(new THREE.SphereGeometry(1, 14, 10), F1, { x: 0.012, y: 0.254, z: 0.035, rx: -0.3, ry: 0.5, rz: 0.2, ordre: 'YXZ', deformer: (x, y, z) => { const u = 0.5 + 0.5 * z, l = Math.sqrt(Math.max(1e-4, 1 - z * z)), q = feuille(u, x / l); return [q[0], q[1] + y * 0.006, q[2]]; }, parSommet: (x, y, z) => [clairci(F1, 0.18), F1, rampe(0.0, 0.035, Math.abs(x))] })
      .piece(new THREE.CylinderGeometry(1, 1, 1, 6, 10), F2, { x: 0.012, y: 0.254, z: 0.035, rx: -0.3, ry: 0.5, rz: 0.2, ordre: 'YXZ', trait: false, deformer: (x, y, z) => { const u = 0.62 + y * 1.1, q = feuille(Math.min(1, u), 0); return [x * 0.0036, q[1] + 0.0065 + z * 0.003 - 0.02 * Math.max(0, 0.15 - u), (u - 0.5) * 0.215]; } });
    const patte = (avant) => {
      const a = atelier(), T = avant ? 0.047 : 0.062, pts = [[0.05, 0.012], [0.032, T * 0.82], [0.0, T], [-0.035, T * 0.95], [-0.07, avant ? 0.044 : 0.049], [-0.1, 0.0405], [-0.125, 0.039], [-0.14, 0.04]];
      a.piece(new THREE.LatheGeometry([...pts].reverse().map(([y, r]) => new THREE.Vector2(r, y)), 14), D, { sx: 0.94, sz: avant ? 1.02 : 1.12, parSommet: (x, y) => [D, avant ? MASQUE : B, rampe(-0.075, -0.015, y)] });
      rond(THREE, a, D, (x, y, z) => [x * 0.045 * (1 + 0.1 * z), -0.149 + (y > 0 ? y * 0.032 : y * 0.021), 0.012 + z * 0.055], {}, 14, 10);
      // (les coussinets : on les voit quand il est assis, les pattes devant lui)
      if (!avant) { a.ovale(0.019, '#c98f7c', { y: -0.1665, z: 0.002, sx: 1.15, sy: 0.3, trait: false }, 10); for (const x of [-0.019, 0, 0.019]) a.ovale(0.0078, '#c98f7c', { x, y: -0.1645, z: 0.036 - Math.abs(x) * 0.35, sy: 0.4, trait: false }, 8); }
      return a;
    };
    const Q = queueTouffue(THREE, [[0, 0, 0.03, 0.04], [0, 0.0, -0.045, 0.066], [0, 0.012, -0.115, 0.088], [0, 0.045, -0.185, 0.08], [0, 0.085, -0.235, 0.048], [0, 0.1, -0.262, 0.003]], { touffes: 6, creux: 0.07 });
    const queue = atelier().piece(Q.g, B, { parSommet: (x, y, z) => { const k = rampe(-0.168, -0.186, z + 0.01 * Math.sin(6 * Math.atan2(x, y))); return k > 0.5 ? [D, MASQUE, rampe(-0.05, 0.08, y)] : [OMBRE, B, rampe(-0.07, 0.02, y)]; } });
    return {
      corps, tete: { p: [0, 0.352, 0.108], a: tete }, oreilles: [oreille(-1), oreille(1)],
      yeux: yeuxSur(crane, 0.42, 0.085, 0.6, { noir: '#1d1214' }), queue: { p: [0, 0.255, -0.185], a: queue, os: [[0, 0, 0], [0, 0.01, -0.09], [0, 0.05, -0.18]] },
      patte, avant: { x: 0.083, y: 0.175, z: 0.09 }, arriere: { x: 0.088, y: 0.178, z: -0.105 }, l1: 0.08, l2: 0.066, cheville: 0.03,
      echine: [0, 0.27, 0.0], accroupi: 0.052, pente: -0.86, redresse: -0.1, assise: { sorte: 'derriere', jambes: [-1.42, 0.36, 0.12], mains: [-0.75, 0.42, -0.95] }, allure: ALLURES.pon, tambour: true, danseBras: [-0.75, 0.4],
      accessoires: { cou: { c: [0, 0.345, 0.1], rx: PI / 2 - 0.42, r: 0.112 }, devant: [0, 0.292, 0.196], crane: { p: [0, 0.262, 0.02], r: 0.13 }, foulard: '#c8302c', dos: [0, 0.4, -0.06], bandana: { r: 0.118, tube: 0.024 }, triangle: [0, 0.228, 0.196], triangleR: 0.08, grelot: [0, 0.212, 0.206], grelotR: 0.03 },
    };
  },
  // Chapu, la loutre de rivière : un long corps souple, la gorge claire, le large museau et ses moustaches, de petites oreilles rondes, les pattes palmées, la
  // grosse queue qui s'effile, le foulard bleu à pois blancs. Quand elle attend, elle se dresse sur ses pattes arrière
  chapu({ THREE, atelier, P }) {
    const B = clairci(P.loutre, 0.1), D = P.loutreFonce, CR = clairci(P.loutreCreme, 0.12), BL = P.foulard, OMBRE = '#66432c';
    const pelage = (bas, haut) => (x, y) => [OMBRE, B, rampe(bas, haut, y)];
    const tronc = (x, y, z) => { const ar = Math.max(0, -z), e = Math.sqrt(Math.max(0, 1 - z ** 6)) / Math.sqrt(Math.max(1e-4, 1 - z * z)); return [x * e * (0.092 + 0.012 * bosse(z + 0.45, 0.6)), 0.158 + y * e * (0.084 + 0.012 * bosse(z + 0.45, 0.6)) + 0.03 * Math.max(0, z) ** 2, -0.03 + z * 0.275 + 0.01 * ar]; };
    const corps = rond(THREE, atelier(), B, tronc, { parSommet: (x, y, z) => { const v = rampe(0.045, 0.02, Math.abs(x)) * rampe(0.12, 0.095, y - 0.03 * rampe(0.0, 0.2, z)); return v > 0.02 ? [B, CR, v] : [OMBRE, B, rampe(0.09, 0.17, y)]; } }, 26, 26);
    const crane = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.7, y + 0.45, z - 0.45), 0.85); return [x * 0.142 * (1 + 0.14 * jo), 0.075 + y * 0.115, 0.045 + z * 0.128]; };
    const tete = rond(THREE, atelier(), B, crane, { parSommet: pelage(-0.03, 0.05) }, 26, 20);
    // la gorge et le bas des joues, crème ; le museau : deux grosses babines rondes
    tache(THREE, tete, crane, 0, -0.62, 0.72, 0.42, CR, { n: 12, e: 0.0014 });
    for (const s of [-1, 1]) {
      rond(THREE, tete, CR, (x, y, z) => [s * 0.03 + x * 0.045, 0.036 + y * 0.036, 0.148 + z * 0.047], { parSommet: (x, y) => ['#e0cda9', CR, rampe(0.0, 0.03, y)] }, 14, 10);
      for (const [x, y] of [[0.03, 0.04], [0.045, 0.03], [0.034, 0.022]]) tete.ovale(0.0032, '#a98a6a', { x: s * x, y, z: 0.1945 - (x - 0.03) * 0.75, sz: 0.4, trait: false }, 6);
      for (const k of [-1, 0, 1]) tete.tube([[s * 0.05, 0.034 + k * 0.008, 0.18], [s * 0.1, 0.034 + k * 0.022, 0.178], [s * 0.148, 0.026 + k * 0.034, 0.155]], 0.0018, P.moustache, { cotes: 4, pas: 6, trait: false });
      tache(THREE, tete, crane, s * 0.78, -0.2, 0.15, 0.1, '#e08f78', { c2: '#a8704e', e: 0.0024 });
    }
    tete.ovale(0.021, P.noir, { y: 0.066, z: 0.19, sx: 1.35, sy: 0.85, sz: 0.7 }, 12).ovale(0.0055, '#ffffff', { x: -0.007, y: 0.073, z: 0.2025, sx: 1.4, sz: 0.4, trait: false }, 8);
    rond(THREE, tete, '#8c2f38', (x, y, z) => [x * 0.02, 0.0 + y * 0.018, 0.169 + z * 0.012 + 0.004 * y], { trait: false }, 10, 8);
    rond(THREE, tete, '#f2918f', (x, y, z) => [x * 0.0135, -0.007 + y * 0.0085, 0.173 + z * 0.0105], { trait: false }, 10, 6);
    const oreille = (s) => { const a = atelier(); rond(THREE, a, D, (x, y, z) => [x * 0.032, 0.012 + y * 0.032, z * 0.018], {}, 12, 10); rond(THREE, a, '#c98f7c', (x, y, z) => [x * 0.018, 0.01 + y * 0.019, 0.0115 + z * 0.009], { trait: false }, 10, 8); return { p: [s * 0.116, 0.142, 0.02], r: [-0.05, s * 0.45, -s * 0.85], a }; };
    const patte = (avant) => {
      const a = atelier(), T = avant ? 0.037 : 0.05, pts = [[0.04, 0.01], [0.026, T * 0.8], [0.0, T], [-0.03, T * 0.92], [-0.055, 0.0315], [-0.078, 0.0285], [-0.09, 0.029]];
      a.piece(new THREE.LatheGeometry([...pts].reverse().map(([y, r]) => new THREE.Vector2(r, y)), 12), B, { sz: avant ? 1 : 1.15, parSommet: (x, y) => [D, B, rampe(-0.075, -0.03, y)] });
      // (la main palmée : large, trois doigts ronds)
      rond(THREE, a, D, (x, y, z) => [x * 0.036 * (1 + 0.22 * z), -0.0955 + (y > 0 ? y * 0.021 : y * 0.0135), 0.016 + z * (avant ? 0.04 : 0.052)], {}, 14, 8);
      for (const x of [-0.022, 0, 0.022]) a.ovale(0.0125, D, { x, y: -0.099, z: (avant ? 0.052 : 0.062) - Math.abs(x) * 0.35, sy: 0.75 }, 8);
      return a;
    };
    const Q = queueTouffue(THREE, [[0, 0, 0.05, 0.05], [0, -0.004, -0.05, 0.053], [0, -0.012, -0.15, 0.042], [0, -0.018, -0.25, 0.026], [0, -0.018, -0.325, 0.013], [0, -0.018, -0.35, 0.002]], { creux: 0 });
    const queue = atelier().piece(Q.g, B, { parSommet: (x, y, z) => [D, B, rampe(-0.33, -0.12, z) * rampe(-0.05, 0.01, y)] });
    const pois = (x, y, z) => { const u = Math.atan2(x, z - 0.2) * 5.5, v = y * 62 + Math.floor(u) * 0.5; return Math.hypot(u - Math.floor(u) - 0.5, v - Math.floor(v) - 0.5) < 0.24 ? P.foulardPois : BL; };
    return {
      corps, tete: { p: [0, 0.198, 0.232], a: tete }, oreilles: [oreille(-1), oreille(1)], yeux: yeuxSur(crane, 0.47, 0.12, 0.52),
      queue: { p: [0, 0.158, -0.285], a: queue, os: [[0, 0, 0], [0, -0.008, -0.11], [0, -0.016, -0.22]] },
      patte, avant: { x: 0.062, y: 0.118, z: 0.145 }, arriere: { x: 0.066, y: 0.122, z: -0.2 }, l1: 0.055, l2: 0.042, cheville: 0.022,
      echine: [0, 0.16, -0.02], mou: 0.17, accroupi: 0.094, pente: -1.08, redresse: -0.2, assise: { sorte: 'debout', arriere: -0.17, mains: [-0.95, 0.3, -0.75] }, danseBras: [-1.7, -0.2],
      allure: ALLURES.chapu,
      accessoires: {
        cou: { c: [0, 0.182, 0.178], rx: -0.16, r: 0.093 }, devant: [0, 0.12, 0.25], crane: { p: [0, 0.178, 0.02], r: 0.1 }, foulard: '#e8b941', dos: [0, 0.24, -0.06],
        bandana: { r: 0.094, tube: 0.028 }, triangle: [0, 0.074, 0.222], triangleR: 0.074, collier: false, grelot: [0, 0.062, 0.232], grelotR: 0.027,
      },
      // son foulard bleu à pois : le tour de cou, la pointe devant, le nœud derrière
      parure(a) {
        a.piece(new THREE.TorusGeometry(0.093, 0.022, 10, 30), BL, { y: 0.182, z: 0.178, rx: -0.16, teinte: pois });
        rond(THREE, a, BL, (x, y, z) => { const b = 0.5 - 0.5 * y; return [x * 0.07 * (1.05 - 0.78 * b), 0.112 - b * 0.09 + z * 0.006, 0.226 - b * 0.042 + z * 0.011 - 0.022 * x * x]; }, { teinte: pois }, 18, 14);
        for (const s of [-1, 1]) a.ovale(0.026, BL, { x: s * 0.024, y: 0.284, z: 0.166, sx: 1.2, sy: 0.7, sz: 0.7, rz: s * 0.4 }, 10);
        a.ovale(0.0145, clairci(BL, 0.15), { y: 0.285, z: 0.164 }, 8);
      },
    };
  },
  // Gao, le shisa des toits d'Okinawa, en terre vernissée orange : la crinière en boucles rondes, la gueule ouverte et ses crocs (celui qui crie « a »), les
  // gros yeux ronds sous des sourcils bouclés, la queue en flamme. Il s'assoit droit, comme un gardien
  gao({ THREE, atelier, P }) {
    const O = clairci(P.shisa, 0.1), OF = P.shisaFonce, CR = P.shisaCreme, OMBRE = '#b9652f', BC = clairci(OF, 0.12), pelage = (bas, haut) => (x, y) => [OMBRE, O, rampe(bas, haut, y)];
    const tronc = (x, y, z) => { const av = Math.max(0, z), ar = Math.max(0, -z); return [x * (0.13 + 0.022 * av - 0.004 * ar), 0.288 + y * (0.122 + 0.02 * av) + 0.03 * av * av, -0.015 + z * 0.198]; };
    const corps = rond(THREE, atelier(), O, tronc, { parSommet: pelage(0.15, 0.27) }, 24, 18);
    tache(THREE, corps, tronc, 0, -0.45, 0.6, 0.7, CR, { n: 12, e: 0.002 });
    // une boucle de crinière : une boule, et dessus sa spirale
    const boucle = (a, x, y, z, r, rx = 0, ry = 0) => { a.ovale(r, BC, { x, y, z, sz: 0.8, rx, ry, ordre: 'YXZ', parSommet: (X, Y) => [OF, BC, rampe(y - r * 0.8, y + r * 0.6, Y)] }, 12); const n = [Math.sin(ry) * Math.cos(rx), -Math.sin(rx), Math.cos(ry) * Math.cos(rx)]; a.piece(new THREE.TorusGeometry(r * 0.46, r * 0.13, 5, 14, PI * 1.6), clairci(OF, -0.18), { x: x + n[0] * r * 0.66, y: y + n[1] * r * 0.66, z: z + n[2] * r * 0.66, rx, ry, rz: 0.6, ordre: 'YXZ', trait: false }); };
    for (let k = 0; k < 7; k++) { const t = (k / 6 - 0.5) * 2.5; boucle(corps, Math.sin(t) * 0.118, 0.295 - 0.03 * Math.cos(t), 0.1 + Math.cos(t) * 0.095, 0.038, 0.1, t); }
    for (const z of [0.0, -0.075, -0.145]) boucle(corps, 0, 0.41 + z * 0.11, z, 0.034, -PI / 2 + 0.1, 0);
    const crane = (x, y, z) => [x * 0.165, 0.09 + y * 0.145, 0.045 + z * 0.15];
    const tete = rond(THREE, atelier(), O, crane, { parSommet: pelage(-0.03, 0.06) }, 26, 20);
    // la crinière, tout autour de la face
    for (let k = 0; k < 13; k++) { const t = (k / 13) * 2 * PI; boucle(tete, Math.sin(t) * 0.158, 0.088 + Math.cos(t) * 0.14, 0.012, 0.047, -Math.cos(t) * 0.45, Math.sin(t) * 0.55); }
    for (let k = 0; k < 9; k++) { const t = ((k + 0.5) / 9) * 2 * PI; boucle(tete, Math.sin(t) * 0.118, 0.092 + Math.cos(t) * 0.112, -0.064, 0.05, PI + 0.7 * Math.cos(t), -0.75 * Math.sin(t)); }
    boucle(tete, 0, 0.095, -0.102, 0.052, 0, PI);
    // le museau large, la gueule ouverte, la langue, quatre crocs ronds
    rond(THREE, tete, CR, (x, y, z) => [x * 0.085 * (1 + 0.08 * bosse(y, 0.6)), 0.05 + y * 0.042, 0.165 + z * 0.06], { parSommet: (x, y) => ['#e2c791', CR, rampe(0.01, 0.045, y)] }, 18, 12);
    rond(THREE, tete, '#7a1c1c', (x, y, z) => [x * 0.056, 0.0 + y * 0.036, 0.178 + z * 0.03 + 0.012 * y], { trait: false }, 16, 12);
    rond(THREE, tete, '#e8776f', (x, y, z) => [x * 0.034, -0.0165 + y * 0.013, 0.188 + z * 0.026], { trait: false }, 12, 8);
    rond(THREE, tete, CR, (x, y, z) => [x * 0.066, -0.034 + y * 0.018, 0.16 + z * 0.042], { parSommet: () => ['#e2c791', CR, 0.6] }, 14, 8);
    tete.ovale(0.03, '#3a2622', { y: 0.083, z: 0.219, sx: 1.4, sy: 0.8, sz: 0.65 }, 12).ovale(0.006, '#ffffff', { x: -0.01, y: 0.094, z: 0.2365, sx: 1.4, sz: 0.4, trait: false }, 8);
    for (const s of [-1, 1]) {
      tete.piece(new THREE.ConeGeometry(0.0115, 0.034, 8), '#fffaf0', { x: s * 0.036, y: 0.016, z: 0.21, rx: PI, trait: false }).piece(new THREE.ConeGeometry(0.0095, 0.026, 8), '#fffaf0', { x: s * 0.026, y: -0.012, z: 0.206, trait: false });
      boucle(tete, s * 0.064, 0.172, 0.152, 0.03, -0.35, s * 0.4);
      tache(THREE, tete, crane, s * 0.86, -0.18, 0.16, 0.11, '#f0896a', { c2: O, e: 0.0024 });
    }
    const oreille = (s) => { const a = atelier(); rond(THREE, a, O, (x, y, z) => { const h = 0.5 + 0.5 * y; return [x * 0.034 * (1.15 - 0.5 * h), -0.01 + h * 0.085, z * 0.017]; }, { parSommet: () => [OMBRE, O, 0.8] }, 12, 10); rond(THREE, a, '#7a3a26', (x, y, z) => { const h = 0.5 + 0.5 * y; return [x * 0.02 * (1.15 - 0.5 * h), 0.004 + h * 0.056, 0.0105 + z * 0.009]; }, { trait: false }, 10, 8); return { p: [s * 0.135, 0.19, 0.045], r: [0, s * 0.4, -s * 0.85], a }; };
    const patte = (avant) => {
      const a = atelier(), T = avant ? 0.052 : 0.066, pts = [[0.05, 0.012], [0.032, T * 0.82], [0.0, T], [-0.045, T * 0.95], [-0.09, 0.0485], [-0.13, 0.043], [-0.165, 0.0425], [-0.19, 0.044]];
      a.piece(new THREE.LatheGeometry([...pts].reverse().map(([y, r]) => new THREE.Vector2(r, y)), 14), O, { sz: avant ? 1.02 : 1.14, parSommet: pelage(-0.18, -0.07) });
      rond(THREE, a, CR, (x, y, z) => [x * 0.05 * (1 + 0.1 * z), -0.199 + (y > 0 ? y * 0.035 : y * 0.026), 0.014 + z * 0.06], { parSommet: (x, y) => ['#e2c791', CR, rampe(-0.215, -0.19, y)] }, 14, 10);
      for (const x of [-0.017, 0.017]) a.tube([[x, -0.18, 0.062], [x, -0.196, 0.0725], [x, -0.212, 0.069]], 0.0025, '#a8683a', { cotes: 4, pas: 5, trait: false });
      return a;
    };
    const Q = queueTouffue(THREE, [[0, 0, 0.02, 0.036], [0, 0.05, -0.055, 0.046], [0, 0.13, -0.085, 0.066], [0, 0.215, -0.07, 0.074], [0, 0.29, -0.025, 0.046], [0, 0.345, 0.03, 0.003]], { touffes: 4, creux: 0.16 });
    const queue = atelier().piece(Q.g, O, { parSommet: (x, y) => [O, BC, rampe(0.08, 0.26, y)] });
    for (const [y, z, r] of [[0.13, -0.142, 0.03], [0.215, -0.138, 0.034], [0.285, -0.075, 0.026]]) boucle(queue, 0, y, z, r, 0, PI);
    const blanc = (a, k) => a.ovale(0.05 * k * 1.28, '#fffaf0', { z: -0.0035, sx: 0.86, sy: 1.02, sz: 0.2, trait: false }, 14);
    return {
      corps, tete: { p: [0, 0.378, 0.118], a: tete }, oreilles: [oreille(-1), oreille(1)], yeux: yeuxSur(crane, 0.4, 0.17, 0.62, { fond: blanc }),
      queue: { p: [0, 0.305, -0.18], a: queue, os: [[0, 0, 0], [0, 0.1, -0.075], [0, 0.215, -0.07]] },
      patte, avant: { x: 0.08, y: 0.235, z: 0.1 }, arriere: { x: 0.084, y: 0.232, z: -0.115 }, l1: 0.108, l2: 0.09, cheville: 0.036,
      echine: [0, 0.29, 0.0], accroupi: 0.108, pente: -0.54, redresse: -0.12, assise: { avant: 0.075, arriere: -0.03 }, allure: ALLURES.gao,
      accessoires: { cou: { c: [0, 0.375, 0.115], rx: PI / 2 - 0.5, r: 0.13 }, devant: [0, 0.29, 0.232], crane: { p: [0, 0.243, 0.015], r: 0.14 }, foulard: '#2f8a5a', dos: [0, 0.43, -0.06], bandana: { r: 0.128, tube: 0.022 }, triangle: [0, 0.212, 0.232], triangleR: 0.08, grelot: [0, 0.2, 0.238], grelotR: 0.034 },
    };
  },
  // Fuwa, le bébé dragon des mers : il flotte ; un long corps blanc nacré qui ondule d'un seul tenant, le ventre crème, la crinière turquoise, de petites
  // cornes dorées, de longues moustaches, quatre pattes potelées, sa perle entre les griffes
  fuwa({ THREE, atelier, P }) {
    const W = P.dragon, CR = P.dragonCreme, T = P.dragonCrin, TC = clairci(T, 0.3), OR = P.dragonCorne, OMBRE = '#cfd6ea', Y = 0.42;
    const nacre = (y0, h) => (x, y) => { const v = (y - y0) / h; return v < -0.3 ? [CR, W, rampe(-0.5, -0.28, v)] : [OMBRE, W, rampe(-0.3, 0.25, v)]; };
    const corps = rond(THREE, atelier(), W, (x, y, z) => [x * 0.086, Y + y * 0.086 + 0.02 * Math.max(0, z), 0.045 + z * 0.12], { parSommet: nacre(Y, 0.086) }, 22, 18);
    // le corps qui ondule : un boudin de six os, sa crête, la flamme du bout
    const long = [[0, 0, 0.05, 0.074], [0, 0, -0.06, 0.083], [0, 0, -0.18, 0.075], [0, 0, -0.3, 0.061], [0, 0, -0.42, 0.045], [0, 0, -0.52, 0.03], [0, 0, -0.56, 0.004]], Q = queueTouffue(THREE, long, { creux: 0, pas: 34 });
    const queue = atelier().piece(Q.g, W, { parSommet: (x, y, z) => nacre(0, 0.085 + 0.1 * Math.min(0, z + 0.06))(x, y) });
    const flamme = (a, x, y, z, r, h, rx, rz = 0) => a.piece(new THREE.SphereGeometry(1, 10, 10), T, { x, y, z, rx, rz, ordre: 'ZXY', deformer: (X, U, V) => { const k = 0.5 + 0.5 * U; return [X * r * 0.55 * (1.2 - k), k * h, V * r * (1.25 - k)]; }, parSommet: () => [T, TC, 0.35] });
    for (let i = 0; i < 6; i++) flamme(queue, 0, 0.066 - i * 0.0085, -0.03 - i * 0.078, 0.034 - i * 0.003, 0.082 - i * 0.007, -0.75);
    for (const [rx, rz, h] of [[-1.5, 0, 0.16], [-1.1, 0.5, 0.12], [-1.1, -0.5, 0.12], [-2.0, 0, 0.11]]) flamme(queue, 0, 0, -0.52, 0.036, h, rx, rz);
    const crane = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.75, y + 0.4, z - 0.35), 0.8); return [x * 0.14 * (1 + 0.1 * jo), 0.06 + y * 0.122, 0.04 + z * 0.13]; };
    const tete = rond(THREE, atelier(), W, crane, { parSommet: (x, y) => [OMBRE, W, rampe(-0.05, 0.03, y)] }, 26, 20);
    rond(THREE, tete, W, (x, y, z) => [x * 0.076, 0.03 + y * 0.047, 0.142 + z * 0.072], { parSommet: (x, y) => [CR, W, rampe(0.004, 0.022, y)] }, 18, 14);
    rond(THREE, tete, '#8c2f38', (x, y, z) => [x * 0.024, 0.004 + y * 0.016, 0.1905 + z * 0.0125 + 0.008 * y], { trait: false }, 10, 8);
    rond(THREE, tete, '#f2918f', (x, y, z) => [x * 0.016, -0.003 + y * 0.0075, 0.1915 + z * 0.0115], { trait: false }, 10, 6);
    for (const s of [-1, 1]) {
      const C = queueTouffue(THREE, [[s * 0.056, 0.155, 0.02, 0.018], [s * 0.066, 0.195, -0.005, 0.0155], [s * 0.076, 0.235, -0.04, 0.01], [s * 0.078, 0.262, -0.065, 0.002]], { creux: 0, cotes: 10, pas: 10 });
      tete.piece(C.g, OR, { parSommet: (x, y) => ['#d9a94e', OR, rampe(0.16, 0.22, y)] })
        .ovale(0.0052, '#5a5068', { x: s * 0.022, y: 0.05, z: 0.211, sz: 0.5, trait: false }, 8)
        .tube([[s * 0.05, 0.034, 0.196], [s * 0.11, 0.05, 0.205], [s * 0.17, 0.012, 0.17], [s * 0.2, -0.045, 0.14]], 0.0042, T, { cotes: 5, pas: 14, trait: false });
      tache(THREE, tete, crane, s * 0.76, -0.22, 0.19, 0.13, '#f7aeb4', { c2: '#fbeef2' });
    }
    for (const [x, y, z, r, h, rx, rz] of [[0, 0.165, 0.03, 0.036, 0.075, -0.35, 0], [0, 0.155, -0.03, 0.04, 0.09, -0.95, 0], [0, 0.11, -0.07, 0.042, 0.095, -1.4, 0], [-0.06, 0.115, -0.05, 0.034, 0.08, -1.2, 0.55], [0.06, 0.115, -0.05, 0.034, 0.08, -1.2, -0.55], [0, 0.05, -0.08, 0.036, 0.085, -1.7, 0]]) flamme(tete, x, y, z, r, h, rx, rz);
    const oreille = (s) => { const a = atelier(); rond(THREE, a, T, (x, y, z) => { const h = 0.5 + 0.5 * y; return [x * 0.034 * Math.sin(PI * Math.min(1, h * 0.8 + 0.15)) + 0.012 * h * h, -0.01 + h * 0.105, z * 0.011]; }, { parSommet: (x, y) => [TC, T, rampe(0.0, 0.08, y)] }, 12, 12); return { p: [s * 0.128, 0.085, 0.015], r: [0, s * 0.5, -s * 1.05], a }; };
    const patte = (avant, i) => {
      const a = atelier();
      a.piece(new THREE.LatheGeometry([[-0.066, 0.0195], [-0.04, 0.0225], [-0.012, 0.03], [0.012, 0.026], [0.026, 0.006]].map(([y, r]) => new THREE.Vector2(r, y)), 12), W, { parSommet: () => [OMBRE, W, 0.75] });
      rond(THREE, a, W, (x, y, z) => [x * 0.025, -0.074 + y * 0.019, 0.007 + z * 0.028], { parSommet: () => [OMBRE, W, 0.85] }, 12, 8);
      for (const k of [-1, 0, 1]) a.piece(new THREE.ConeGeometry(0.0062, 0.02, 7), OR, { x: k * 0.0135, y: -0.079, z: 0.038 - Math.abs(k) * 0.004, rx: PI / 2 + 0.35, trait: false });
      if (i === 1) a.boule(0.032, '#dff2ff', { y: -0.105, z: 0.034 }, 2).ovale(0.009, '#ffffff', { x: -0.01, y: -0.093, z: 0.0595, sz: 0.4, trait: false }, 8);
      return a;
    };
    return {
      sorte: 'vol', Y, corps, tete: { p: [0, Y + 0.05, 0.128], a: tete }, oreilles: [oreille(-1), oreille(1)], yeux: yeuxSur(crane, 0.46, 0.1, 0.6),
      queue: { p: [0, Y, -0.03], a: queue, os: [0, -0.085, -0.17, -0.255, -0.34, -0.425] }, patte, l1: 0.036, l2: 0.03,
      pattes: [[-0.062, Y - 0.035, 0.095], [0.062, Y - 0.035, 0.095], [-0.052, -0.035, -0.03, 2], [0.052, -0.035, -0.03, 2]],
      accessoires: { cou: { c: [0, Y + 0.025, 0.1], rx: PI / 2 - 0.55, r: 0.088 }, devant: [0, Y - 0.03, 0.17], crane: { p: [0, 0.172, 0.01], r: 0.1 }, foulard: '#e889a8', dos: [0, Y + 0.082, -0.09], bandana: { r: 0.09, tube: 0.02 }, triangle: [0, Y - 0.055, 0.176], triangleR: 0.055 },
    };
  },
  // Saya, l'esprit d'un vieil arbre (un kodama) : un petit bonhomme de bois clair veiné, la calotte de mousse, la pousse à deux feuilles qui ballotte, la
  // collerette de feuilles, des bras de brindilles ; ses yeux luisent comme des lucioles. Il trottine sur deux petites jambes
  saya({ THREE, atelier, P }) {
    const B = clairci(P.kodamaBois, 0.14), BF = P.kodamaFonce, M = P.kodamaMousse, FE = P.kodamaFeuille, VEINE = clairci(BF, 0.38);
    // (les veines du bois : de larges ondes sombres, du haut en bas)
    const veines = (x, y, z) => [B, VEINE, 0.85 * rampe(0.55, 0.9, Math.cos(7 * Math.atan2(x, z) + 9 * y + 1.6 * Math.sin(14 * y)))];
    const corps = rond(THREE, atelier(), B, (x, y, z) => { const b = 0.5 - 0.5 * y; return [x * (0.088 + 0.028 * b), 0.21 + y * 0.105, z * (0.08 + 0.024 * b)]; }, { parSommet: veines }, 34, 18);
    corps.ovale(0.022, BF, { y: 0.195, z: 0.093, sy: 1.15, sz: 0.35, trait: false }, 12).ovale(0.013, clairci(BF, -0.3), { y: 0.195, z: 0.0975, sy: 1.2, sz: 0.3, trait: false }, 10);
    const lobe = (a, c, o, l, h, creux = 0.25) => a.piece(new THREE.SphereGeometry(1, 12, 10), c, { ...o, deformer: (x, y, z) => { const u = 0.5 + 0.5 * z, k = Math.sin(PI * Math.min(1, u * 0.9 + 0.06)) ** 0.75, e = Math.sqrt(Math.max(1e-4, 1 - z * z)); return [(x / e) * l * k, y * 0.006 + h * creux * Math.sin(PI * u) - 0.25 * l * (x / e) ** 2, u * h]; }, parSommet: (x, y, z) => [clairci(c, 0.22), c, rampe(0.0, l * 0.5, Math.abs(x))] });
    for (let k = 0; k < 9; k++) { const t = (k / 9) * 2 * PI + 0.2; lobe(corps, k % 2 ? FE : M, { x: Math.sin(t) * 0.045, y: 0.312, z: Math.cos(t) * 0.04, ry: t, rx: 0.42, ordre: 'YXZ' }, 0.04, 0.098); }
    const crane = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.8, y + 0.35, z - 0.3), 0.8); return [x * 0.158 * (1 + 0.07 * jo), 0.118 + y * 0.14, z * 0.146]; };
    const tete = rond(THREE, atelier(), B, crane, { parSommet: veines }, 36, 22);
    // la calotte de mousse : des coussinets ronds, sa frange au-dessus des yeux
    rond(THREE, tete, M, (x, y, z) => { const q = crane(x, Math.max(y, 0.27 + 0.1 * Math.sin(6 * Math.atan2(x, z)) - 0.37 * Math.max(0, -z)), z), b = 1.055 + 0.022 * Math.sin(x * 11) * Math.sin(z * 10); return [q[0] * b, 0.118 + (q[1] - 0.118) * b, q[2] * b]; }, { parSommet: (x, y, z) => [clairci(M, -0.12), clairci(M, 0.16), rampe(0.13, 0.25, y + 0.01 * Math.sin(x * 60) * Math.sin(z * 60))] }, 34, 20);
    for (const [x, z, r] of [[-0.075, 0.07, 0.034], [0.06, 0.085, 0.03], [0.09, -0.03, 0.036], [-0.08, -0.05, 0.036], [0.01, -0.09, 0.034]]) tete.ovale(r, clairci(M, 0.1), { x, y: 0.118 + 0.14 * Math.sqrt(Math.max(0, 1 - (x / 0.158) ** 2 - (z / 0.146) ** 2)) + 0.004, z, sy: 0.55, parSommet: () => [M, clairci(M, 0.24), 0.6] }, 10);
    tete.tube([[0, 0.255, 0], [0.004, 0.29, 0.0], [0.012, 0.318, 0.004]], 0.0085, FE, { cotes: 7, pas: 6 });
    rond(THREE, tete, '#8c4a34', (x, y, z) => [x * 0.022, 0.062 + (y > 0 ? y * 0.005 : y * 0.017), 0.1355 + z * 0.009 + 0.006 * y], { trait: false }, 12, 8);
    for (const s of [-1, 1]) tache(THREE, tete, crane, s * 0.74, -0.26, 0.19, 0.125, '#f2a183', { c2: B });
    // les deux feuilles de la pousse : elles ballottent (ses « oreilles »)
    const oreille = (s) => { const a = atelier(); lobe(a, FE, { ry: s * PI / 2, rx: 0, ordre: 'YXZ' }, 0.036, 0.1, 0.22); return { p: [0.012, 0.316, 0.004], r: [0, 0, s * 0.42], a }; };
    const bras = () => {
      const a = atelier().piece(new THREE.LatheGeometry([[-0.125, 0.0115], [-0.1, 0.0135], [-0.05, 0.015], [0.0, 0.019], [0.014, 0.008]].map(([y, r]) => new THREE.Vector2(r, y)), 10), clairci(BF, 0.14), { parSommet: () => [BF, clairci(BF, 0.25), 0.55] });
      for (const [x, z, r] of [[0.02, 0.006, 0.0075], [-0.018, 0.008, 0.0075], [0.002, 0.022, 0.007]]) a.tube([[0, -0.12, 0], [x * 0.6, -0.138, z * 0.7], [x, -0.155, z]], r, clairci(BF, 0.14), { cotes: 6, pas: 5 });
      lobe(a, FE, { x: 0.01, y: -0.03, z: 0.012, rx: 0.5, ry: 0.5, ordre: 'YXZ' }, 0.016, 0.042);
      return a;
    };
    const jambe = () => { const a = atelier().piece(new THREE.LatheGeometry([[-0.085, 0.036], [-0.06, 0.034], [-0.03, 0.037], [0.0, 0.04], [0.025, 0.012]].map(([y, r]) => new THREE.Vector2(r, y)), 14), B, { parSommet: (x, y) => [VEINE, B, rampe(-0.08, -0.02, y)] }); rond(THREE, a, BF, (x, y, z) => [x * 0.042, -0.092 + (y > 0 ? y * 0.028 : y * 0.018), 0.012 + z * 0.054], { parSommet: () => [BF, clairci(BF, 0.25), 0.4] }, 14, 10); return a; };
    const luit = (a, k) => a.ovale(0.05 * k * 0.62, P.kodamaOeil, { y: -0.0125 * k / 0.66, z: 0.0032, sx: 0.66, sy: 0.92, sz: 0.2, trait: false }, 14);
    return {
      sorte: 'deux', corps, tete: { p: [0, 0.318, 0.0], a: tete }, oreilles: [oreille(-1), oreille(1)], yeux: yeuxSur(crane, 0.42, -0.03, 0.74, { noir: '#2c3626', devant: luit }),
      patte: (avant) => (avant ? bras() : jambe()), bras: { x: 0.094, y: 0.262, z: 0.0, l1: 0.055, l2: 0.055 }, jambes: { x: 0.048, y: 0.118, z: 0.0, l1: 0.052, l2: 0.044 }, cheville: 0.026, accroupi: 0.046,
      allure: ALLURES.saya, danseBras: [-2.5, -0.35],
      accessoires: { cou: { c: [0, 0.325, 0.0], rx: PI / 2, r: 0.09 }, devant: [0, 0.29, 0.1], crane: { p: [0, 0.262, 0.0], r: 0.115 }, foulard: '#e8732e', dosTete: [0, 0.262, -0.01], bandana: { r: 0.098, tube: 0.022 }, triangle: [0, 0.272, 0.118], triangleR: 0.062, grelot: [0, 0.27, 0.118], grelotR: 0.026 },
    };
  },
};

/** Les poids d'un morceau qui passe d'un os à l'autre : deux(x, y, z) → [os a, os b, part de b]. */
const poidsDe = (THREE, deux) => ({ habiller(geo) {
  const p = geo.attributes.position, n = p.count, I = new Uint8Array(n * 4), W = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const [a, b, t] = deux(p.getX(i), p.getY(i), p.getZ(i)); I[i * 4] = a; I[i * 4 + 1] = b; W[i * 4] = 1 - t; W[i * 4 + 1] = t; }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  return geo;
} });
const fin = (a) => a.fin(0, false).geometrie;
const pivotDans = (THREE) => (p, parent) => { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); parent.add(g); return g; };

/** La tête d'un compagnon, ses oreilles, ses yeux : leurs os (dans l'ordre : la tête, 2 oreilles, 2 yeux, 2 yeux contents), leurs morceaux, leur vie. */
function creerTete(ctx, F, tete) {
  const { THREE, atelier } = ctx, G = pivotDans(THREE), pose = (q) => { const g = G(q.p, tete); g.rotation.set(...q.r); return g; };
  const oreilles = F.oreilles.map(pose), yeux = F.yeux.map(pose), contents = F.yeux.map(pose), os = [tete, ...oreilles, ...yeux, ...contents];
  const rOreille = [creerRessort(150, 9), creerRessort(130, 8)], rTete = creerRessort(80, 11);
  let regard = 0, content = 0, prochain = 1.5 + Math.random() * 3, ferme = 0, tic = 2 + Math.random() * 4, ticQui = 0, ticT = 0, coup = 0, tCoup = 3, coupVise = 0;
  return {
    oreilles, yeux, contents, os, get content() { return content; },
    /** n0 : le numéro du premier de ses os. */
    morceaux(n0) {
      const place = (g) => g.matrixWorld.clone(), m = [{ geo: fin(F.tete.a), matrice: place(tete), os: n0 }];
      F.oreilles.forEach((q, i) => m.push({ geo: fin(q.a), matrice: place(oreilles[i]), os: n0 + 1 + i }));
      F.yeux.forEach((q, i) => {
        const a = atelier();
        q.fond?.(a, q.k);
        oeil(a, i ? 1 : -1, { k: q.k, ...(q.noir ? { noir: q.noir } : {}) });
        q.devant?.(a, q.k);
        m.push({ geo: fin(a), matrice: place(yeux[i]), os: n0 + 3 + i });
        m.push({ geo: fin(oeilContent(THREE, atelier())).scale(q.k * 0.95, q.k * 0.95, q.k * 0.95), matrice: place(contents[i]), os: n0 + 5 + i });
      });
      return m;
    },
    fermer() { for (const g of contents) g.scale.setScalar(1e-4); },
    /** calme : 1 à l'arrêt ; penche : de combien le corps qui la porte est penché ; vy : sa vitesse en hauteur ; couche : les oreilles couchées par la vitesse. */
    maj(dt, temps, o, { calme, penche, vy, couche = 0, virage = 0, A = 0, leve = 0 }) {
      // elle reste droite quand le corps tangue, regarde autour d'elle ou ce qu'on lui montre, s'incline
      tCoup -= dt;
      if (tCoup < 0) { tCoup = 2.2 + Math.random() * 4.5; coupVise = Math.random() < 0.35 ? 0 : (Math.random() - 0.5) * 1.1; }
      coup = amorti(coup, coupVise * calme, 5, dt);
      regard = amorti(regard, o.regard == null ? coup : borner(o.regard, -1.15, 1.15), 7, dt);
      content = amorti(content, o.content ? 1 : 0, 14, dt);
      const hoche = rTete.maj(dt, vy * 0.09);
      tete.rotation.set(-penche * 0.9 + hoche + leve - (o.eveil ? 0.1 * o.eveil : 0) + 0.025 * Math.sin(temps * 1.3) * calme - 0.06 * content, regard + borner(virage * 0.09, -0.3, 0.3), 0.13 * Math.sin(temps * 0.7) * A + 0.16 * content * Math.sin(temps * 5), 'YXZ');
      // les oreilles : couchées par la vitesse, ballottées par les bonds, un petit tic de temps en temps
      tic -= dt;
      if (tic < 0) { tic = 2.5 + Math.random() * 5; ticQui = Math.random() < 0.5 ? 0 : 1; ticT = 0.32; }
      ticT = Math.max(0, ticT - dt);
      oreilles.forEach((g, i) => {
        const r = F.oreilles[i].r, x = rOreille[i].maj(dt, -couche - vy * 0.42 - 0.35 * content + (o.eveil ? 0.34 * o.eveil : 0));
        g.rotation.set(r[0] + x, r[1], r[2] + (i === ticQui && ticT > 0 ? (i ? -1 : 1) * 0.35 * Math.sin((ticT / 0.32) * PI * 3) : 0));
      });
      // les yeux : ils clignent ; contents, deux arcs
      prochain -= dt;
      if (prochain <= 0) { ferme = 0.13; prochain = 2.4 + Math.random() * 3.2; }
      ferme = Math.max(0, ferme - dt);
      const rit = content > 0.5;
      for (const g of yeux) { if (rit) g.scale.setScalar(1e-4); else g.scale.set(1, ferme > 0 ? 0.1 : 1, 1); }
      for (const g of contents) g.scale.setScalar(rit ? 1 : 1e-4);
    },
  };
}

/** Le corps qui bouge d'un compagnon doux : celui de sa sorte. */
export function creerCorpsDoux(ctx, F) { return F.sorte === 'vol' ? creerCorpsVolant(ctx, F) : F.sorte === 'deux' ? creerCorpsDebout(ctx, F) : creerCorpsQuatre(ctx, F); }

/**
 * Le corps qui bouge d'un compagnon doux à quatre pattes. Il pose { racine, tete, corps, avant, dos, animer(dt, vitesse, temps, o) } ; o : { nage, cap, regard
 * (de combien tourner la tête vers ce qu'il regarde, ou null), assis (true : il peut s'asseoir), content }.
 */
function creerCorpsQuatre(ctx, F) {
  const { THREE, atelier } = ctx;
  const G = pivotDans(THREE);
  const racine = new THREE.Group(), bascule = new THREE.Group();
  racine.add(bascule);
  const [bx, by, bz] = [0, F.arriere.y, F.arriere.z];
  bascule.position.set(bx, by, bz);
  const corps = G([-bx, -by, -bz], bascule), avant = G(F.echine, corps), E = F.echine;
  const dansAvant = (p) => [p[0] - E[0], p[1] - E[1], p[2] - E[2]];
  const poitrail = G([-E[0], -E[1], -E[2]], avant); // (le repère du corps, qui suit le poitrail : le collier, les accessoires)
  const tete = G(dansAvant(F.tete.p), avant);
  const T = creerTete(ctx, F, tete);
  const queues = []; F.queue.os.forEach((p, i) => { const q = i ? F.queue.os[i - 1] : [0, 0, 0]; queues.push(i ? G([p[0] - q[0], p[1] - q[1], p[2] - q[2]], queues[i - 1]) : G(F.queue.p, corps)); });
  const membres = [], hanches = [];
  for (const [ar, x] of [[false, -1], [false, 1], [true, -1], [true, 1]]) {
    const q = ar ? F.arriere : F.avant, p = [x * q.x, q.y, q.z], g = ar ? G(p, corps) : G(dansAvant(p), avant);
    hanches.push(g);
    membres.push(creerMembre(THREE, g, F.l1, F.l2, { mou: 0.04, mouBout: 0.012 }));
  }
  // les os, dans l'ordre : 0 le corps, 1 le poitrail, 2 la tête, 3-4 les oreilles, 5-6 les yeux, 7-8 les yeux contents, 9-11 la queue, 12… les pattes
  const os = [corps, poitrail, ...T.os, ...queues, ...membres.flatMap((m) => [m.haut, m.bas, m.bout])];
  racine.updateMatrixWorld(true);
  const inverses = os.map((g) => g.matrixWorld.clone().invert()), place = (g) => g.matrixWorld.clone();
  const morceaux = [], poids = (deux) => poidsDe(THREE, deux), mou = F.mou ?? 0.085;
  // (le corps d'un seul tenant : l'arrière suit le bassin, l'avant le poitrail ; la queue passe d'un os au suivant)
  morceaux.push({ geo: fin(F.corps), matrice: null, os: { membre: poids((x, y, z) => [0, 1, rampe(E[2] - mou, E[2] + mou, z)]), numeros: [0, 1] } });
  if (F.parure) { const a = atelier(); F.parure(a); morceaux.push({ geo: fin(a), matrice: null, os: 1 }); }
  morceaux.push(...T.morceaux(2));
  const K = F.queue.os, long = (p, i) => { const a = K[i], b = K[i + 1]; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / n; };
  morceaux.push({ geo: fin(F.queue.a), matrice: place(queues[0]), os: { membre: poids((x, y, z) => { const u = long([x, y, z], 0), w = long([x, y, z], 1); return u < 1 && w < 0.5 ? [0, 1, rampe(0.55, 1.35, u)] : [1, 2, rampe(0.55, 1.35, w)]; }), numeros: [9, 10, 11] } });
  membres.forEach((m, i) => morceaux.push({ geo: fin(F.patte(i < 2)), matrice: place(hanches[i]), os: { membre: m, numeros: [12 + i * 3, 13 + i * 3, 14 + i * 3] } }));
  const peau = ctx.maillageUni(morceaux, os, inverses, racine);
  racine.add(peau);
  T.fermer();

  // ---- Le mouvement
  const allure = creerTrotteur(F.allure);
  const rQueue = [creerRessort(70, 7), creerRessort(60, 5.5), creerRessort(50, 4.6)];
  const S = { hanche: 0, genou: 0, pied: 0 };
  const AS = F.assise, libres = !!AS.mains, derriere = AS.sorte === 'derriere';
  let assis = 0, phaseQueue = 0, yAvant = 0;
  /** Où est une hanche (z, y), le corps penché de t et le dos plié de e, la bascule à la hauteur h. */
  const ou = (q, devant, h, t, e) => {
    let y = q.y, z = q.z;
    if (devant) { const dy = y - E[1], dz = z - E[2], c = Math.cos(e), s = Math.sin(e); y = E[1] + dy * c - dz * s; z = E[2] + dy * s + dz * c; }
    const dy = y - by, dz = z - bz, c = Math.cos(t), s = Math.sin(t);
    return [h + dy * c - dz * s, bz + dy * s + dz * c];
  };
  return {
    racine, bascule, corps, poitrail, avant, tete, oreilles: T.oreilles, queues, membres, hanches, peau, allure,
    get assis() { return assis; },
    animer(dt, vitesse, temps, o = {}) {
      const a = allure.avancer(dt, o.nage ? 0 : vitesse, { cap: o.cap }), calme = 1 - a.elan, respire = Math.sin(temps * 2.4);
      assis = amorti(assis, o.assis !== false && !o.nage && vitesse < 0.12 ? 1 : 0, vitesse < 0.12 ? 5 : 11, dt);
      const A = assis * assis * (3 - 2 * assis);
      // le corps : assis, la croupe descend au sol, le poitrail se redresse ; debout, il respire, il suit l'allure
      const h = by + a.bassin - (by - F.accroupi) * A + 0.0025 * respire * calme, t = a.tangage + F.pente * A, e = a.echine + F.redresse * A + 0.012 * respire * calme;
      bascule.position.set(0, h, bz);
      bascule.rotation.set(t, 0, a.roulis);
      avant.rotation.set(e, borner(a.virage * 0.05, -0.22, 0.22), 0);
      for (let i = 0; i < 4; i++) {
        const dev = i < 2, q = dev ? F.avant : F.arriere, [hy, hz] = ou(q, dev, h, t, dev ? e : 0), p = a.pattes[i], s = i % 2 ? 1 : -1;
        // (assis, celles de devant droites sous le poitrail, celles de derrière pliées, de chaque côté)
        let z = mele(q.z + p.z, dev ? AS.avant ?? q.z : AS.arriere ?? q.z, A), y = p.y, pe = p.p * (1 - A);
        if (o.nage) { const w = temps * 7 + (i === 0 || i === 3 ? 0 : PI); z = q.z + 0.07 * Math.cos(w); y = 0.06 + 0.035 * Math.sin(w); pe = 0.6; }
        if (dev) plierJambe(F.l1, F.l2, hy, z - hz, y, pe, S);
        else { plierJambe(F.l1, F.l2, hy, hz - z, y, -pe, S); S.hanche = -S.hanche; S.genou = -S.genou; S.pied = -S.pied; }
        const m = membres[i];
        m.haut.rotation.x = S.hanche - t - (dev ? e : 0); m.haut.rotation.z = s * (dev ? 0.03 : 0.3) * A;
        m.bas.rotation.x = S.genou; m.bout.rotation.x = S.pied; m.bout.rotation.z = -m.haut.rotation.z;
        // (les pattes de devant libres quand il se dresse ou s'assoit sur son derrière : posées sur le ventre ; celles de derrière du tanuki, devant lui)
        if (dev && libres && A > 0) { const [x1, z1, c1] = AS.mains; m.haut.rotation.x = mele(m.haut.rotation.x, x1 - t - e, A); m.haut.rotation.z = -s * z1 * A; m.bas.rotation.x = mele(S.genou, c1, A); m.bout.rotation.x = mele(S.pied, 0.2, A); m.bout.rotation.z = 0; }
        if (!dev && derriere && A > 0) { const [x1, z1, c1] = AS.jambes; m.haut.rotation.x = mele(m.haut.rotation.x, x1 - t, A); m.haut.rotation.z = s * z1 * A; m.bas.rotation.x = mele(S.genou, c1, A); m.bout.rotation.x = mele(S.pied, -0.1, A); m.bout.rotation.z = 0; }
      }
      const vy = dt > 0 ? borner((bascule.position.y - yAvant) / dt, -1.6, 1.6) : 0; yAvant = bascule.position.y;
      T.maj(dt, temps, o, { calme, penche: t + e, vy, couche: 0.5 * a.galop + 0.16 * a.elan, virage: a.virage, A, leve: 0.05 * a.galop });
      const content = T.content;
      // la queue : elle bat (plus vite quand il est content), traîne dans les virages, ondule au galop
      phaseQueue += dt * (2.1 + 4.2 * Math.min(1, vitesse / 3) + 7 * content);
      const bat = Math.sin(phaseQueue) * (0.2 + 0.1 * a.elan + 0.22 * content), tire = borner(-a.virage * 0.13, -0.7, 0.7);
      queues.forEach((g, i) => {
        const x = rQueue[i].maj(dt, vy * 0.22 * (i + 1) + (i ? 0 : -0.42 * a.elan + 0.2 * A) + (i ? -0.12 : -0.18) * a.galop);
        g.rotation.set(x - (i ? 0 : t), (i ? 0.6 : 1) * (bat * Math.cos(i * 0.7) + tire), 0);
      });
      return a.pose;
    },
  };
}

/** Celui qui flotte (Fuwa) : la tête, le poitrail et ses deux pattes, puis un long corps qui ondule sur ses os, comme un ruban dans l'eau. */
function creerCorpsVolant(ctx, F) {
  const { THREE, atelier } = ctx, G = pivotDans(THREE), Y = F.Y, K = F.queue.os, N = K.length;
  const racine = new THREE.Group(), bascule = G([0, Y, 0], racine), corps = G([0, -Y, 0], bascule), poitrail = corps, tete = G(F.tete.p, corps), T = creerTete(ctx, F, tete);
  const queues = K.map(() => null);
  K.forEach((z, i) => { queues[i] = i ? G([0, 0, z - K[i - 1]], queues[i - 1]) : G(F.queue.p, corps); });
  const hanches = F.pattes.map(([x, y, z, q]) => G([x, y, z], q == null ? corps : queues[q])), membres = hanches.map((g) => creerMembre(THREE, g, F.l1, F.l2, { mou: 0.02, mouBout: 0.008 }));
  // les os : 0 le poitrail, 1-7 la tête, 8… le corps qui ondule, puis les pattes
  const os = [corps, ...T.os, ...queues, ...membres.flatMap((m) => [m.haut, m.bas, m.bout])], n1 = 1 + T.os.length;
  racine.updateMatrixWorld(true);
  const inverses = os.map((g) => g.matrixWorld.clone().invert()), place = (g) => g.matrixWorld.clone(), morceaux = [{ geo: fin(F.corps), matrice: null, os: 0 }, ...T.morceaux(1)];
  if (F.parure) { const a = atelier(); F.parure(a); morceaux.push({ geo: fin(a), matrice: null, os: 0 }); }
  const pas = K[0] - K[1];
  morceaux.push({ geo: fin(F.queue.a), matrice: place(queues[0]), os: { membre: poidsDe(THREE, (x, y, z) => { const u = borner(-z / pas + 0.5, 0, N - 0.001), i = Math.floor(u); return [i, Math.min(N, i + 1), u - i]; }), numeros: [0, ...queues.map((_, i) => n1 + i)] } });
  membres.forEach((m, i) => morceaux.push({ geo: fin(F.patte(i < 2, i)), matrice: place(hanches[i]), os: { membre: m, numeros: [0, 1, 2].map((k) => n1 + N + i * 3 + k) } }));
  const peau = ctx.maillageUni(morceaux, os, inverses, racine);
  racine.add(peau); T.fermer();
  let elan = 0, repos = 1, phase = Math.random() * 6, phaseVol = Math.random() * 6, virage = 0, capAvant = null, yAvant = Y;
  return {
    racine, bascule, corps, poitrail, tete, oreilles: T.oreilles, queues, membres, hanches, peau,
    get assis() { return repos; },
    animer(dt, vitesse, temps, o = {}) {
      elan = amorti(elan, Math.min(1, vitesse / 3.2), 6, dt);
      repos = amorti(repos, vitesse < 0.12 ? 1 : 0, 4, dt);
      if (o.cap != null && dt > 0) { const e = capAvant == null ? 0 : Math.atan2(Math.sin(o.cap - capAvant), Math.cos(o.cap - capAvant)); virage = amorti(virage, borner(e / dt, -6, 6), 7, dt); capAvant = o.cap; }
      phase += dt * (2.4 + 4.4 * elan + 3 * T.content); phaseVol += dt * (1.9 + 1.2 * elan);
      // il monte et descend doucement ; au repos, redressé ; en avançant, allongé, la tête en avant
      bascule.position.y = Y + 0.032 * Math.sin(phaseVol) + 0.05 * repos;
      const t = -0.3 * repos + 0.1 * elan + 0.05 * Math.sin(phaseVol + 1);
      bascule.rotation.set(t, 0.05 * Math.sin(phase + 0.6) * (0.4 + elan), borner(-virage * 0.09, -0.35, 0.35));
      const vy = dt > 0 ? borner((bascule.position.y - yAvant) / dt, -1, 1) : 0; yAvant = bascule.position.y;
      // l'onde court de la tête au bout de la queue, de plus en plus ample
      queues.forEach((g, i) => {
        const k = 0.35 + 0.65 * (i / (N - 1));
        g.rotation.set((i ? 0 : -t * 0.4) + (0.1 + 0.05 * elan) * k * Math.sin(phaseVol * 1.3 - i * 0.8) + 0.1 * repos * (i < 3 ? -0.9 : 1.5), (0.17 + 0.13 * elan) * k * Math.sin(phase - i * 0.95) + borner(-virage * 0.045, -0.22, 0.22), 0);
      });
      membres.forEach((m, i) => { const w = Math.sin(temps * (3 + 4 * elan) + i * 1.9), dev = i < 2; m.haut.rotation.set((dev ? -0.55 : 0.35) + 0.75 * elan + 0.2 * w - t * 0.5, 0, (i % 2 ? 1 : -1) * 0.16); m.bas.rotation.x = -0.5 + 0.2 * w; m.bout.rotation.x = 0.25; });
      T.maj(dt, temps, o, { calme: 1 - elan, penche: t, vy: vy * 2, couche: 0.55 * elan, virage, A: repos });
      return 0;
    },
  };
}

/** Celui qui marche debout (Saya) : deux jambes, deux bras de brindilles ; il trottine, s'assoit par terre. */
function creerCorpsDebout(ctx, F) {
  const { THREE, atelier } = ctx, G = pivotDans(THREE), J = F.jambes, B = F.bras, H = J.y;
  const racine = new THREE.Group(), bascule = G([0, H, 0], racine), corps = G([0, -H, 0], bascule), poitrail = corps, tete = G(F.tete.p, corps), T = creerTete(ctx, F, tete);
  const hanches = [[-B.x, B.y, B.z], [B.x, B.y, B.z], [-J.x, J.y, J.z], [J.x, J.y, J.z]].map((p) => G(p, corps));
  const membres = hanches.map((g, i) => creerMembre(THREE, g, i < 2 ? B.l1 : J.l1, i < 2 ? B.l2 : J.l2, { mou: 0.022, mouBout: 0.008 }));
  const os = [corps, ...T.os, ...membres.flatMap((m) => [m.haut, m.bas, m.bout])], n1 = 1 + T.os.length;
  racine.updateMatrixWorld(true);
  const inverses = os.map((g) => g.matrixWorld.clone().invert()), morceaux = [{ geo: fin(F.corps), matrice: null, os: 0 }, ...T.morceaux(1)];
  membres.forEach((m, i) => morceaux.push({ geo: fin(F.patte(i < 2, i)), matrice: hanches[i].matrixWorld.clone(), os: { membre: m, numeros: [0, 1, 2].map((k) => n1 + i * 3 + k) } }));
  const peau = ctx.maillageUni(morceaux, os, inverses, racine);
  racine.add(peau); T.fermer();
  const allure = creerTrotteur(F.allure), S = { hanche: 0, genou: 0, pied: 0 };
  let assis = 0, yAvant = 0;
  return {
    racine, bascule, corps, poitrail, tete, oreilles: T.oreilles, queues: [], membres, hanches, peau, allure,
    get assis() { return assis; },
    animer(dt, vitesse, temps, o = {}) {
      const a = allure.avancer(dt, o.nage ? 0 : vitesse, { cap: o.cap }), calme = 1 - a.elan, vite = rampe(2.6, 5.5, a.vitesse);
      assis = amorti(assis, o.assis !== false && !o.nage && vitesse < 0.12 ? 1 : 0, vitesse < 0.12 ? 5 : 11, dt);
      const A = assis * assis * (3 - 2 * assis), h = H + a.bassin - (H - F.accroupi) * A + 0.002 * Math.sin(temps * 2.2) * calme, t = 0.1 * a.elan + 0.16 * vite - 0.1 * A, roulis = a.roulis * 1.9;
      bascule.position.y = h; bascule.rotation.set(t, 0, roulis);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, p = a.pattes[2 + i], m = membres[2 + i], hy = h + s * J.x * roulis;
        plierJambe(J.l1, J.l2, hy, p.z, p.y, p.p, S);
        // (assis par terre, les jambes devant lui)
        m.haut.rotation.set(mele(S.hanche - t, -1.42 - t, A), 0, s * 0.3 * A - roulis * (1 - A)); m.bas.rotation.x = mele(S.genou, 0.08, A); m.bout.rotation.x = mele(S.pied, -0.05, A);
        // les bras : opposés aux jambes ; quand il file, écartés comme des ailes
        const b = membres[i], q = a.pattes[3 - i].z / 0.055;
        b.haut.rotation.set((-0.75 * q * a.elan + 0.55 * vite) * (1 - A) - 0.45 * A - t, 0, s * (0.2 + 0.75 * vite + 0.12 * A + 0.05 * Math.sin(temps * 1.7 + i))); b.bas.rotation.x = -0.25 - 0.35 * a.elan * (1 - vite) - 0.35 * A;
      }
      const vy = dt > 0 ? borner((h - yAvant) / dt, -1.2, 1.2) : 0; yAvant = h;
      T.maj(dt, temps, o, { calme, penche: t, vy, couche: 0.45 * vite + 0.12 * a.elan, virage: a.virage, A });
      tete.rotation.z += 0.05 * Math.sin(temps * 0.9) * A - roulis * 0.5;
      return a.pose;
    },
  };
}
