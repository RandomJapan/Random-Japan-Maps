// ================================================================
//  Les animaux du décor dans le style doux (la refonte graphique du 2026-12-22) : les oiseaux, les chats, le shiba, les rainettes…
//  (betes.js), le daim sika et Bunbuku le marchand (personnages.js). Des corps ronds d'un seul tenant, des pelages qui se fondent, des
//  yeux noirs en ovale. Chaque espèce garde ses vraies marques. Rien que des formes : les mêmes morceaux, aux mêmes points d'attache,
//  que ceux du style « encre » ; les mouvements (betes.js, personnages.js) ne changent donc pas.
//  Repère : une bête regarde vers +z ; s : le côté (−1, 1).
// ================================================================
import { rampe } from './allures.js';
import { clairci, coussin, oeil } from './formes.js';
import { bosse, rond, queueTouffue, tache as tacheFine, yeuxSur, museau } from './compagnons.js';

const PI = Math.PI;
const COTES = [-1, 1];
/** Une tache peinte (compagnons.js), plus légère : ces bêtes sont petites à l'image. */
const tache = (THREE, a, f, lon, lat, l, h, c, o = {}) => tacheFine(THREE, a, f, lon, lat, l, h, c, { ...o, n: Math.max(2, Math.ceil((o.n || 8) * 0.6)), m: o.m || 16 });
/** Un boudin lisse le long de points [x, y, z, rayon] : un cou, une patte, une queue. */
function boudin(THREE, a, couleur, points, o = {}, cotes = 9, pas = 14) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), n = points.length - 1, g = new THREE.TubeGeometry(c, pas, 1, cotes, false), q = g.attributes.position;
  for (let i = 0; i <= pas; i++) {
    const p = c.getPointAt(i / pas), k = Math.min(n - 1e-4, c.getUtoTmapping(i / pas) * n), j = Math.floor(k), f = k - j, r = points[j][3] + (points[j + 1][3] - points[j][3]) * f * f * (3 - 2 * f);
    for (let m = 0; m <= cotes; m++) { const b = i * (cotes + 1) + m; q.setXYZ(b, p.x + (q.getX(b) - p.x) * r, p.y + (q.getY(b) - p.y) * r, p.z + (q.getZ(b) - p.z) * r); }
  }
  return a.piece(g, couleur, o);
}
/** La forme de l'autre côté : f reçoit x retourné quand s vaut −1, pour que ses faces regardent toujours dehors. */
const miroir = (s, f) => (x, y, z) => f(s * x, y, z);
/** Les deux yeux peints sur une tête (surface, lon, lat : comme pour les compagnons), avec leur éclat ; fond : l'iris, qui luit la nuit chez le chat. */
function regard(THREE, a, surface, lon, lat, k, { noir = '#1d1517', fond = null, luit = false, eclat = true } = {}) {
  for (const q of yeuxSur(surface, lon, lat, k)) {
    const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(q.r[0], q.r[1], 0, 'YXZ')), pose = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(M); return { x: q.p[0] + v.x, y: q.p[1] + v.y, z: q.p[2] + v.z, rx: q.r[0], ry: q.r[1], ordre: 'YXZ', trait: false }; };
    if (fond) a.ovale(0.05 * k, fond, { ...pose(0, 0, 0), sx: 0.84, sy: 1.1, sz: 0.16, ...(luit ? { sorte: 'lumiere' } : {}) }, 12);
    a.ovale(0.05 * k * (fond ? 0.86 : 1), noir, { ...pose(0, 0, fond ? 0.0035 * k : 0), sx: 0.62, sy: 1.1, sz: 0.2 }, 12);
    if (eclat) a.ovale(0.0115 * k, '#ffffff', { ...pose(-0.008 * k, 0.026 * k, (fond ? 0.0115 : 0.0092) * k), sy: 1.25, sz: 0.3 }, 6);
  }
}
/** Une oreille pointue au bout rond : base au point p, haute de h, large de l, penchée vers le dehors ; le dedans plus clair. */
function pointue(THREE, a, s, p, l, h, c, dedans, dehors = 0.2) {
  const f = (k, avant) => (x, y, z) => { const t = (y + 1) / 2, w = l * k * (1 - 0.8 * t ** 1.4); return [p[0] * s + x * w + s * dehors * h * t, p[1] + h * (k < 1 ? 0.08 + 0.8 * t : t), p[2] + z * 0.32 * w + avant]; };
  rond(THREE, a, c, f(1, 0), {}, 12, 10);
  rond(THREE, a, dedans, f(0.66, l * 0.16), { trait: false }, 10, 8);
}
/** Une aile à plat le long de x (du corps vers le bout) : longue de L, large de l, le bord arrière en plumes. */
const aileron = (THREE, a, s, L, l, c, bout, { plumes = 6, creux = 0.16, fin = 0.62, ep = 0.05, y0 = 0 } = {}) => rond(THREE, a, c, miroir(s, (x, y, z) => {
  const t = (x + 1) / 2, w = l * (1 - 0.45 * t ** 2.2) * (1 + (z < 0 ? creux * Math.abs(Math.sin(t * plumes * PI)) * -z : 0));
  return [s * t * L, y0 + y * l * ep, z * w - 0.12 * l * t * t];
}), { parSommet: (x) => [c, bout, rampe(fin - 0.1, fin + 0.06, Math.abs(x) / L)] }, 26, 6);

// ---------------------------------------------------------------- Aogashima : grives, lézards, chats, papillons, milans
const ROBES = { roux: { poil: '#eba65c', fonce: '#cf7f42', clair: '#fbf2e2' }, pie: { poil: '#3b3539', fonce: '#292427', clair: '#fbf4e8' } };
const teteFelin = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.7, y + 0.35, z - 0.5), 0.8); return [x * 0.103 * (1 + 0.1 * jo), 0.018 + y * 0.086, 0.004 + z * 0.088]; };

function visageChat(THREE, a, robe, ferme = false) {
  const R = ROBES[robe], poil = rond(THREE, a, R.poil, teteFelin, { parSommet: (x, y) => [R.fonce, R.poil, rampe(-0.07, 0.0, y)] }, 22, 16);
  // le roux est tigré (trois traits au front, deux aux joues) ; le noir et blanc a le bas du visage blanc, une pointe qui monte entre les yeux
  if (robe === 'roux') {
    for (const k of [-1, 0, 1]) tache(THREE, a, teteFelin, k * 0.2, 0.78, 0.045, 0.2, R.fonce, { n: 5, e: 0.001, tourne: -k * 0.12 });
    for (const s of COTES) for (const k of [0, 1]) tache(THREE, a, teteFelin, s * 1.35, -0.1 - k * 0.24, 0.24, 0.05, R.fonce, { n: 5, e: 0.001 });
    tache(THREE, a, teteFelin, 0, -0.42, 0.5, 0.34, R.clair, { n: 8, e: 0.0012, c2: R.poil });
  } else {
    tache(THREE, a, teteFelin, 0, -0.42, 0.72, 0.42, R.clair, { n: 9, e: 0.0012 });
    tache(THREE, a, teteFelin, 0, 0.12, 0.5, 0.15, R.clair, { n: 8, e: 0.0014, tourne: PI / 2, pointe: 0.9 });
  }
  for (const s of COTES) {
    rond(THREE, a, R.clair, (x, y, z) => [s * 0.015 + x * 0.021, -0.012 + y * 0.016, 0.086 + z * 0.015], { trait: false }, 10, 8);
    pointue(THREE, a, s, [0.058, 0.064, -0.004], 0.04, 0.078, R.poil, '#f0a7a0', 0.22);
    tache(THREE, a, teteFelin, s * 0.86, -0.2, 0.16, 0.1, '#f0968c', { n: 5, e: 0.0016, c2: robe === 'roux' ? R.poil : '#c98f86' });
    for (const k of [-1, 0, 1]) a.tube([[s * 0.03, -0.01 + k * 0.005, 0.093], [s * 0.075, -0.01 + k * 0.014, 0.092], [s * 0.118, -0.016 + k * 0.022, 0.074]], 0.0014, '#fffaf0', { cotes: 3, pas: 5, trait: false });
    a.tube([[0, -0.014, 0.1005], [s * 0.008, -0.023, 0.1], [s * 0.021, -0.02, 0.0965]], 0.0017, '#6b3a34', { cotes: 4, pas: 6, trait: false });
  }
  a.ovale(0.0088, '#ea8a8a', { y: -0.004, z: 0.1, sx: 1.3, sy: 0.8, sz: 0.6, trait: false }, 8);
  if (!ferme) regard(THREE, a, teteFelin, 0.45, 0.06, 0.52, { fond: '#cfe06a', luit: true });
  else for (const s of COTES) a.piece(new THREE.TorusGeometry(0.0155, 0.0032, 4, 10, PI), '#3a2a28', { x: s * 0.043, y: 0.012, z: 0.0855, ry: s * 0.45, trait: false });
  return poil;
}
/** Un quadrupède assis : le corps en poire, le poitrail clair, les pattes de devant droites, les cuisses rondes et les pattes de derrière. */
function assis(THREE, a, { poil, ombre, clair, haut, large, ecart = 0.045, patte = 0.027, pied = null }) {
  const corps = (x, y, z) => { const w = large * (1 - 0.3 * y - 0.06 * y * y); return [x * w, haut * 0.51 + y * haut * 0.5, -0.03 + z * w * 1.12 + 0.03 * (y + 1)]; };
  rond(THREE, a, poil, corps, { parSommet: (x, y) => [ombre, poil, rampe(0.0, haut * 0.45, y)] }, 20, 16);
  tache(THREE, a, corps, 0, 0.62, 0.56, 0.78, clair, { n: 12, m: 22, e: 0.0014, tourne: -PI / 2, pointe: 0.0 });
  for (const s of COTES) {
    rond(THREE, a, poil, (x, y, z) => { const t = (1 - y) / 2; return [s * (ecart + 0.004 * t) + x * patte * (1.12 - 0.22 * t), 0.016 + (1 - t) * haut * 0.58, haut * 0.31 + 0.02 * t + z * patte * (1.15 - 0.2 * t)]; }, { parSommet: (x, y) => [pied || poil, poil, rampe(0.03, 0.075, y)] }, 12, 12);
    rond(THREE, a, pied || clair, (x, y, z) => [s * (ecart + 0.004) + x * patte * 1.12, Math.max(0.002, 0.018 + y * 0.018), haut * 0.31 + 0.036 + z * patte * 1.5], {}, 12, 8);
    rond(THREE, a, poil, (x, y, z) => [s * large * 0.78 + x * large * 0.42, Math.max(0.003, haut * 0.24 + y * haut * 0.25), -0.015 + z * large * 0.68], { parSommet: (x, y) => [ombre, poil, rampe(0.0, haut * 0.35, y)] }, 14, 10);
    rond(THREE, a, pied || clair, (x, y, z) => [s * large * 0.86 + x * patte * 0.95, Math.max(0.002, 0.016 + y * 0.016), large * 0.62 + z * patte * 1.5], {}, 12, 8);
  }
}
/** Le même, couché en boule : le corps en galet, la tête posée devant, à droite. */
function chatCouche(THREE, atelier, robe) {
  const R = ROBES[robe], a = atelier(), galet = (x, y, z) => [x * 0.19, 0.078 + y * 0.08, -0.01 + z * 0.15];
  rond(THREE, a, R.poil, galet, { parSommet: (x, y, z) => { const b = robe === 'roux' ? 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 7) : 0; return [R.fonce, R.poil, Math.min(rampe(-0.01, 0.07, y), 1 - 0.75 * rampe(0.55, 0.85, b) * rampe(0.05, 0.1, y))]; } }, 28, 14);
  if (robe === 'pie') tache(THREE, a, galet, 0.2, -0.05, 0.6, 0.3, R.clair, { n: 7, e: 0.0014 });
  // la tête, tournée vers le devant et un peu penchée ; la queue qui l'entoure
  const t = atelier(); visageChat(THREE, t, robe, true);
  const g = t.fin(0, false).geometrie; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0.1, 0.082, 0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.25, -0.16)), new THREE.Vector3(1, 1, 1)));
  boudin(THREE, a, R.poil, [[-0.17, 0.045, -0.06, 0.03], [-0.19, 0.036, 0.06, 0.031], [-0.1, 0.034, 0.165, 0.03], [0.01, 0.032, 0.2, 0.026], [0.05, 0.03, 0.205, 0.012]], { parSommet: (x, y, z) => [R.poil, robe === 'roux' ? R.fonce : R.clair, rampe(-0.08, 0.0, x) * rampe(0.1, 0.16, z)] }, 9, 18);
  return { a, tete: g };
}

export function formesAogashima({ THREE, atelier }) {
  // la grive des îles d'Izu : la tête noire, le bec et le tour de l'œil jaunes, le dos brun, le ventre roux
  const G = { dos: '#6b563f', ventre: '#e2783a', tete: '#2b2629', bec: '#f2c038', pattes: '#d2ab6c' };
  const grive = atelier(), ventru = (x, y, z) => [x * 0.056 * (1 - 0.12 * Math.max(0, -z)), 0.088 + y * 0.053 + 0.016 * z, -0.004 + z * 0.084];
  rond(THREE, grive, G.dos, ventru, { parSommet: (x, y, z) => [G.ventre, G.dos, rampe(0.082, 0.1, y - 0.2 * Math.max(0, -z - 0.02))] }, 20, 14);
  const tg = (x, y, z) => [x * 0.045, 0.146 + y * 0.043, 0.062 + z * 0.046];
  rond(THREE, grive, G.tete, tg, {}, 18, 12);
  rond(THREE, grive, G.bec, (x, y, z) => { const t = (z + 1) / 2; return [x * 0.013 * (1 - t * 0.85), 0.14 + y * 0.01 * (1 - t * 0.8) - 0.004 * t, 0.1 + t * 0.042]; }, {}, 10, 8);
  regard(THREE, grive, tg, 0.72, 0.1, 0.27, { fond: G.bec });
  rond(THREE, grive, G.dos, (x, y, z) => { const t = (1 - z) / 2; return [x * (0.018 + 0.014 * t), 0.1 + y * 0.008 - 0.01 * t, -0.07 - t * 0.085]; }, {}, 12, 8);
  for (const s of COTES) {
    grive.tube([[s * 0.018, 0.05, -0.002], [s * 0.02, 0.022, -0.006], [s * 0.02, 0.006, 0.004]], 0.0042, G.pattes, { cotes: 5, pas: 6, trait: false });
    for (const k of [-1, 0, 1]) grive.tube([[s * 0.02, 0.005, 0.002], [s * 0.02 + k * 0.009, 0.003, 0.022]], 0.003, G.pattes, { cotes: 4, pas: 3, trait: false });
  }
  const aileGrive = (s) => { const a = atelier(); aileron(THREE, a, s, 0.112, 0.034, '#7a634a', '#4b3c2f', { plumes: 4, ep: 0.2 }); return a.fin(0, false); };
  // le lézard d'Okada : le dos brun aux deux rayures dorées, la queue bleue des jeunes (à part)
  const lezard = atelier(), dosL = '#54433a';
  boudin(THREE, lezard, dosL, [[0, 0.02, -0.078, 0.012], [0, 0.024, -0.03, 0.024], [0, 0.024, 0.03, 0.025], [0, 0.027, 0.07, 0.018], [0, 0.03, 0.09, 0.02]], { parSommet: (x, y) => ['#e2d3b2', dosL, rampe(0.008, 0.018, y)] }, 12, 16);
  const tl = (x, y, z) => [x * 0.024, 0.031 + y * 0.018, 0.1 + z * 0.031]; rond(THREE, lezard, dosL, tl, { parSommet: (x, y) => ['#e2d3b2', dosL, rampe(0.02, 0.028, y)] }, 14, 10);
  regard(THREE, lezard, tl, 1.05, 0.3, 0.2);
  for (const s of COTES) {
    lezard.tube([[s * 0.012, 0.0435, -0.06], [s * 0.014, 0.0465, 0.0], [s * 0.012, 0.044, 0.06], [s * 0.011, 0.0475, 0.09]], 0.0028, '#f0cf72', { cotes: 5, pas: 10, trait: false });
    for (const z of [0.045, -0.04]) { lezard.tube([[s * 0.016, 0.02, z], [s * 0.036, 0.017, z + 0.002], [s * 0.05, 0.004, z + 0.014]], 0.0062, dosL, { cotes: 6, pas: 7, trait: false }); lezard.ovale(0.0085, dosL, { x: s * 0.053, y: 0.004, z: z + 0.018, sy: 0.45, sz: 1.25, trait: false }, 8); }
  }
  const queueLezard = atelier(); boudin(THREE, queueLezard, '#4a97ea', [[0, 0.02, 0.006, 0.0135], [0.004, 0.019, -0.05, 0.0125], [-0.006, 0.014, -0.11, 0.008], [0.004, 0.008, -0.165, 0.002]], { parSommet: (x, y, z) => [dosL, '#4a97ea', rampe(-0.002, -0.03, z)] }, 9, 14);
  const chat = (robe) => { const a = atelier(), R = ROBES[robe]; assis(THREE, a, { poil: R.poil, ombre: R.fonce, clair: R.clair, haut: 0.27, large: 0.115 }); return a.fin(0, false); };
  const teteChat = (robe) => { const a = atelier(); visageChat(THREE, a, robe); return a.fin(0, false); };
  const queueChat = (robe) => { const a = atelier(), R = ROBES[robe]; boudin(THREE, a, R.poil, [[0, 0, 0.01, 0.022], [0.01, -0.004, -0.1, 0.024], [0.03, -0.004, -0.2, 0.024], [0.09, 0.0, -0.28, 0.024], [0.15, 0.012, -0.3, 0.014]], { parSommet: (x) => [R.poil, robe === 'roux' ? R.fonce : R.clair, rampe(0.06, 0.1, x)] }, 10, 20); return a.fin(0, false); };
  const couche = (robe) => { const { a, tete } = chatCouche(THREE, atelier, robe); return fondu(THREE, a.fin(0, false), tete); };
  // l'asagimadara, le grand papillon voyageur : les ailes bleu pâle veinées de noir, l'arrière brun-roux ; un seul morceau par aile
  const corpsPapillon = atelier(); boudin(THREE, corpsPapillon, '#38302f', [[0, 0, -0.026, 0.002], [0, 0, -0.012, 0.0042], [0, 0.001, 0.008, 0.0056], [0, 0.001, 0.02, 0.0052], [0, 0.001, 0.027, 0.002]], {}, 7, 10);
  for (const s of COTES) corpsPapillon.tube([[s * 0.002, 0.002, 0.024], [s * 0.008, 0.007, 0.036], [s * 0.014, 0.008, 0.044]], 0.0008, '#38302f', { cotes: 3, pas: 5, trait: false });
  const feuilleAile = (a, s, cx, cz, l, h, tourne, clair, bord) => { const C = Math.cos(tourne), S = Math.sin(tourne); rond(THREE, a, clair, miroir(s, (x, y, z) => { const e = 1 + 0.16 * x, u = x * l, v = z * h * e; return [s * (cx + u * C - v * S), y * 0.0011, cz + u * S + v * C]; }), { trait: false, parSommet: (x, y, z) => { const X = s * x - cx, Z = z - cz, u = (X * C + Z * S) / l, v = (-X * S + Z * C) / h, r = Math.hypot(u, v), nerf = Math.abs(Math.sin(Math.atan2(v, u + 1.3) * 9)); return [clair, bord, Math.max(rampe(0.62, 0.86, r), 0.75 * rampe(0.35, 0.1, nerf) * rampe(0.2, 0.5, r))]; } }, 28, 8); };
  const ailePapillon = (s) => { const a = atelier(); feuilleAile(a, s, 0.032, 0.015, 0.033, 0.021, 0.42, '#dff3fa', '#2b2a30'); feuilleAile(a, s, 0.023, -0.016, 0.023, 0.02, -0.5, '#dff3fa', '#a9522f'); return a.fin(0, false); };
  // le milan noir : brun, la queue en fourche, la tache claire sous le bout des ailes
  const milan = atelier(), B = '#7a5f48', BF = '#584536';
  boudin(THREE, milan, B, [[0, 0.0, -0.26, 0.03], [0, 0.0, -0.1, 0.075], [0, 0.01, 0.06, 0.088], [0, 0.03, 0.19, 0.066], [0, 0.04, 0.25, 0.07], [0, 0.035, 0.3, 0.03]], { parSommet: (x, y) => ['#a68a6a', B, rampe(-0.06, 0.02, y)] }, 12, 20);
  const tm = (x, y, z) => [x * 0.068, 0.042 + y * 0.062, 0.24 + z * 0.072]; rond(THREE, milan, '#94785c', tm, {}, 14, 10); regard(THREE, milan, tm, 0.8, 0.12, 0.42);
  boudin(THREE, milan, '#f2c038', [[0, 0.034, 0.295, 0.02], [0, 0.03, 0.325, 0.016], [0, 0.01, 0.342, 0.003]], {}, 8, 8);
  for (const s of COTES) rond(THREE, milan, BF, (x, y, z) => { const t = (1 - z) / 2; return [s * (0.02 + 0.07 * t) + x * (0.022 + 0.024 * t), y * 0.011, -0.2 - t * 0.2]; }, {}, 12, 6);
  const aileMilan = (s) => { const a = atelier(); aileron(THREE, a, s, 0.82, 0.15, B, BF, { plumes: 7, creux: 0.35, ep: 0.1, fin: 0.7 }); tache(THREE, a, miroir(s, (x, y, z) => [s * (0.58 + x * 0.15), -0.012 + 0.006 * y, z * 0.05 - 0.02]), 0, -PI / 2 + 0.02, 1.2, 1.2, '#d8c3a0', { n: 3, e: 0.004, c2: B }); return a.fin(0, false); };
  return {
    grive: grive.fin(0, false), aileGrive: [aileGrive(1), aileGrive(-1)], lezard: lezard.fin(0, false), queueLezard: queueLezard.fin(0, false),
    chat: { roux: chat('roux'), pie: chat('pie') }, teteChat: { roux: teteChat('roux'), pie: teteChat('pie') }, queueChat: { roux: queueChat('roux'), pie: queueChat('pie') }, chatCouche: { roux: couche('roux'), pie: couche('pie') },
    corpsPapillon: corpsPapillon.fin(0, false), ailePapillon: [ailePapillon(1), ailePapillon(-1)], milan: milan.fin(0, false), aileMilan: [aileMilan(1), aileMilan(-1)],
  };
}
/** Une géométrie finie, plus d'autres déjà finies elles aussi : un seul maillage. */
function fondu(THREE, fin, ...autres) {
  const G = [fin.geometrie, ...autres], g = new THREE.BufferGeometry();
  for (const nom of Object.keys(fin.geometrie.attributes)) {
    const A = G.map((x) => x.attributes[nom]), l = A[0].itemSize, t = new A[0].array.constructor(A.reduce((n, x) => n + x.count * l, 0));
    let i = 0; for (const x of A) { t.set(x.array, i); i += x.array.length; }
    g.setAttribute(nom, new THREE.BufferAttribute(t, l, A[0].normalized));
  }
  return { ...fin, geometrie: g };
}

// ---------------------------------------------------------------- Gokayama et Himeji : hérons, aigrettes, rainettes, libellules, shiba
export function formesGokayama({ THREE, atelier }) {
  // le héron cendré, ou l'aigrette toute blanche : le cou en S d'un seul trait, le corps en goutte, les longues plumes de la poitrine
  const echassier = (R) => {
    const a = atelier(), corps = (x, y, z) => { const ar = Math.max(0, -z), k = 1 - 0.5 * ar ** 1.6; return [x * 0.098 * k, 0.6 + y * 0.1 * k + z * 0.03, z * 0.2]; };
    rond(THREE, a, R.gris, corps, { parSommet: (x, y) => [R.blanc, R.gris, rampe(0.53, 0.6, y)] }, 20, 14);
    boudin(THREE, a, R.blanc, [[0, 0.6, 0.1, 0.06], [0, 0.68, 0.18, 0.046], [0, 0.78, 0.215, 0.036], [0, 0.88, 0.185, 0.032], [0, 0.96, 0.165, 0.032], [0, 1.02, 0.2, 0.036]], { parSommet: (x, y, z) => { const r = R.raie ? rampe(0.012, 0.004, Math.abs(x)) * rampe(0.68, 0.72, y) * rampe(0.95, 0.9, y) * rampe(0.0, 0.012, z - (0.2 - 0.55 * Math.abs(y - 0.78) ** 1.4)) : 0; return [R.blanc, R.raie || R.blanc, r]; } }, 12, 26);
    const t = (x, y, z) => [x * 0.047, 1.03 + y * 0.045, 0.205 + z * 0.062]; rond(THREE, a, R.blanc, t, {}, 18, 12);
    rond(THREE, a, R.bec, (x, y, z) => { const u = (z + 1) / 2; return [x * 0.017 * (1 - u * 0.9), 1.022 + y * 0.016 * (1 - u * 0.88) - 0.006 * u, 0.25 + u * 0.165]; }, {}, 10, 12);
    regard(THREE, a, t, 0.72, 0.12, 0.3, { fond: '#f0cc52' });
    // la huppe : deux longues plumes de la nuque ; le jabot
    for (const s of COTES) boudin(THREE, a, R.huppe, [[s * 0.022, 1.055, 0.19, 0.009], [s * 0.02, 1.05, 0.12, 0.0085], [s * 0.014, 1.01, 0.05, 0.005], [s * 0.01, 0.975, 0.02, 0.001]], { trait: false }, 6, 10);
    for (let k = -2; k <= 2; k++) boudin(THREE, a, k % 2 ? R.blanc : R.gris, [[k * 0.013, 0.68, 0.195 - 0.006 * Math.abs(k), 0.012], [k * 0.017, 0.6, 0.205 - 0.008 * Math.abs(k), 0.011], [k * 0.018, 0.52 + 0.016 * Math.abs(k), 0.185, 0.002]], { trait: false }, 6, 8);
    rond(THREE, a, R.fonce, (x, y, z) => { const u = (1 - z) / 2; return [x * 0.034, 0.575 + y * 0.014 - 0.05 * u, -0.15 - u * 0.14]; }, {}, 12, 8);
    for (const s of COTES) {
      boudin(THREE, a, R.pattes, [[s * 0.038, 0.56, -0.005, 0.022], [s * 0.043, 0.44, 0.0, 0.0125], [s * 0.046, 0.29, -0.014, 0.0135], [s * 0.05, 0.14, -0.002, 0.0098], [s * 0.052, 0.012, 0.006, 0.0105]], {}, 7, 16);
      for (const k of [-1, 0, 1]) boudin(THREE, a, R.pattes, [[s * 0.052, 0.034, 0.0, 0.0095], [s * 0.052 + k * 0.022, 0.026, 0.05, 0.008], [s * 0.052 + k * 0.036, 0.018, 0.085, 0.003]], { trait: false }, 5, 6);
    }
    const aile = (s) => { const w = atelier(); aileron(THREE, w, s, 0.71, 0.17, R.gris, R.bout, { plumes: 7, creux: 0.3, ep: 0.09, fin: 0.72 }); return w.fin(0, false); };
    return { corps: a.fin(0, false), ailes: [aile(1), aile(-1)] };
  };
  const cendre = echassier({ gris: '#b3bec6', fonce: '#8a96a0', blanc: '#f6f7f3', bec: '#ecc350', pattes: '#c2a866', huppe: '#2f2b33', raie: '#3a3640', bout: '#4a4a58' });
  const blanche = echassier({ gris: '#fbfaf4', fonce: '#ebe9e2', blanc: '#fffefa', bec: '#f0bd3e', pattes: '#3a3538', huppe: '#fbfaf4', raie: null, bout: '#f1f0ea' });
  // la rainette : ronde, les yeux en bosse sur le dessus, le ventre crème, un sourire
  const ra = atelier(), V = '#79c44e', VO = '#58a03a', RC = '#eef0b8', cr = (x, y, z) => [x * 0.032 * (1 + 0.12 * z), 0.024 + y * 0.022 + 0.004 * z, z * 0.04];
  rond(THREE, ra, V, cr, { parSommet: (x, y) => [RC, V, rampe(0.012, 0.022, y)] }, 18, 12);
  for (const s of COTES) {
    const o = (x, y, z) => [s * 0.019 + x * 0.0125, 0.045 + y * 0.0125, 0.022 + z * 0.0125]; rond(THREE, ra, V, o, {}, 10, 8);
    ra.ovale(0.0088, '#1d1a16', { x: s * 0.0225, y: 0.047, z: 0.0305, sx: 0.8, sy: 1.0, sz: 0.5, ry: s * 0.35, trait: false }, 10).ovale(0.0026, '#ffffff', { x: s * 0.0225 - 0.0015, y: 0.0508, z: 0.0348, trait: false }, 6);
    boudin(THREE, ra, V, [[s * 0.022, 0.02, -0.018, 0.013], [s * 0.043, 0.017, 0.0, 0.0125], [s * 0.04, 0.009, -0.026, 0.0068], [s * 0.046, 0.004, 0.006, 0.0055]], { parSommet: (x, y) => [VO, V, rampe(0.004, 0.018, y)] }, 8, 14);
    boudin(THREE, ra, V, [[s * 0.022, 0.02, 0.022, 0.0085], [s * 0.032, 0.011, 0.031, 0.0065], [s * 0.03, 0.004, 0.044, 0.0055]], {}, 7, 8);
    for (const [px, pz] of [[0.03, 0.047], [0.047, 0.011]]) for (const k of [-1, 0, 1]) ra.ovale(0.0034, V, { x: s * px + k * 0.0055, y: 0.0028, z: pz + 0.004 - 0.0015 * Math.abs(k), sy: 0.7, trait: false }, 6);
    ra.tube([[0, 0.0235, 0.041], [s * 0.012, 0.0225, 0.039], [s * 0.023, 0.0265, 0.0335]], 0.0011, '#4a7a34', { cotes: 4, pas: 6, trait: false });
  }
  // la libellule rouge : l'abdomen en perles, les gros yeux, quatre ailes de verre au bout ambré
  const li = atelier();
  boudin(THREE, li, '#e2482f', [[0, 0.001, 0.012, 0.0052], [0, 0.001, -0.004, 0.0044], [0, 0.0, -0.03, 0.0046], [0, -0.001, -0.052, 0.0036], [0, -0.0015, -0.06, 0.001]], {}, 7, 14);
  rond(THREE, li, '#c43a26', (x, y, z) => [x * 0.0085, 0.001 + y * 0.0088, 0.0155 + z * 0.012], {}, 10, 8);
  for (const s of COTES) li.ovale(0.0064, '#7a2f2a', { x: s * 0.0052, y: 0.002, z: 0.0295 }, 8).ovale(0.0018, '#ffffff', { x: s * 0.0066, y: 0.0062, z: 0.0335, trait: false }, 5);
  const aileLi = (s) => { const a = atelier(); for (const [z0, l, h, t] of [[0.012, 0.064, 0.0072, 0.16], [0.001, 0.058, 0.0086, -0.14]]) rond(THREE, a, '#eef7fa', miroir(s, (x, y, z) => { const u = (x + 1) / 2; return [s * u * l, y * 0.0007, z0 + u * l * t + z * h * (0.72 + 0.34 * u)]; }), { trait: false, parSommet: (x) => ['#eef7fa', '#d9a45c', rampe(0.82, 0.93, Math.abs(x) / l)] }, 16, 6); return a.fin(0, false); };
  // le shiba du minshuku : roux, le poitrail, les joues et les sourcils crème, la queue enroulée sur le dos
  const P = '#e79a52', F = '#c97838', CR = '#fdf3e0', NZ = '#2a2022';
  const ch = atelier(); assis(THREE, ch, { poil: P, ombre: F, clair: CR, haut: 0.32, large: 0.128, ecart: 0.052, patte: 0.03, pied: CR });
  const boucle = Array.from({ length: 9 }, (_, i) => { const t = i / 8, A = -0.6 - t * 4.6, r = 0.066 * (1 - 0.42 * t); return [0.012 + 0.03 * t, 0.26 + 0.02 * t + r * Math.sin(A) + 0.03, -0.155 + r * Math.cos(A) * 0.95, 0.03 * (1 - 0.35 * t) * (t > 0.95 ? 0.4 : 1)]; });
  boudin(THREE, ch, P, boucle, { parSommet: (x) => [P, CR, rampe(0.026, 0.036, x)] }, 10, 26);
  const tc = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.72, y + 0.4, z - 0.45), 0.8); return [x * 0.107 * (1 + 0.16 * jo), 0.006 + y * 0.092, 0.002 + z * 0.09]; };
  const teteShiba = (dort) => {
    const a = atelier(); rond(THREE, a, P, tc, { parSommet: (x, y) => [F, P, rampe(-0.085, -0.01, y)] }, 22, 16);
    for (const s of COTES) {
      tache(THREE, a, tc, s * 0.62, -0.36, 0.42, 0.36, CR, { n: 8, e: 0.0013 }); tache(THREE, a, tc, s * 0.38, 0.44, 0.11, 0.075, CR, { n: 5, e: 0.0014, tourne: s * 0.3 });
      tache(THREE, a, tc, s * 0.95, -0.16, 0.15, 0.1, '#f2a08c', { n: 5, e: 0.0024, c2: '#f6c6a8' });
      pointue(THREE, a, s, [0.06, 0.062, -0.004], 0.042, 0.082, P, '#fbdcc0', 0.16);
    }
    rond(THREE, a, CR, (x, y, z) => [x * 0.045, -0.024 + y * 0.034, 0.078 + z * 0.044], {}, 14, 10);
    museau(THREE, a, NZ, -0.006, 0.119, 0.68);
    if (!dort) regard(THREE, a, tc, 0.44, 0.1, 0.5); else for (const s of COTES) a.piece(new THREE.TorusGeometry(0.0155, 0.0034, 4, 10, PI), '#3a2a28', { x: s * 0.043, y: 0.012, z: 0.0835, ry: s * 0.45, trait: false });
    return a.fin(0, false);
  };
  const cc = atelier(), pain = (x, y, z) => [x * 0.135, 0.09 + y * 0.09, -0.03 + z * 0.2];
  rond(THREE, cc, P, pain, { parSommet: (x, y) => [F, P, rampe(0.0, 0.08, y)] }, 22, 14); tache(THREE, cc, pain, 0, -0.1, 0.5, 0.4, CR, { n: 7, e: 0.0014 });
  boudin(THREE, cc, P, boucle.map(([x, y, z, r]) => [x, y - 0.115, z - 0.03, r]), { parSommet: (x) => [P, CR, rampe(0.026, 0.036, x)] }, 10, 24);
  for (const s of COTES) { boudin(THREE, cc, P, [[s * 0.07, 0.045, 0.1, 0.034], [s * 0.066, 0.03, 0.2, 0.029], [s * 0.06, 0.026, 0.28, 0.028], [s * 0.06, 0.024, 0.305, 0.012]], { parSommet: (x, y, z) => [P, CR, rampe(0.2, 0.25, z)] }, 9, 12); rond(THREE, cc, P, (x, y, z) => [s * 0.105 + x * 0.05, Math.max(0.003, 0.055 + y * 0.055), -0.1 + z * 0.085], {}, 12, 8); }
  const dodo = teteShiba(true).geometrie; dodo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, 0.115, 0.19), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, 0)), new THREE.Vector3(1, 1, 1)));
  return {
    heron: cendre.corps, aileHeron: cendre.ailes, aigrette: blanche.corps, aileAigrette: blanche.ailes, rainette: ra.fin(0, false), libellule: li.fin(0, false), aileLibellule: [aileLi(1), aileLi(-1)],
    chien: ch.fin(0, false), teteChien: teteShiba(false), chienCouche: fondu(THREE, cc.fin(0, false), dodo),
  };
}

// ---------------------------------------------------------------- Takachiho : les coqs et les poules
export function formesCoqs({ THREE, atelier }) {
  const oiseau = (poule) => {
    const a = atelier(), C = poule ? '#c89668' : '#c9652f', B = poule ? '#eecfa4' : '#34433e', CL = poule ? '#e8c394' : '#f2b248', CF = poule ? '#cf9f6c' : '#dc8a34', RG = '#e2443c', JA = '#f0be3c';
    const corps = (x, y, z) => { const ar = Math.max(0, -z); return [x * 0.098 * (1 - 0.2 * ar), 0.235 + y * 0.1 + 0.05 * ar ** 2, z * 0.142]; };
    rond(THREE, a, C, corps, { parSommet: (x, y) => [B, C, rampe(0.185, 0.225, y)] }, 20, 14);
    // le camail : il s'évase du cou sur les épaules, le bas en mèches
    boudin(THREE, a, CL, [[0, 0.45, 0.115, 0.043], [0, 0.4, 0.108, 0.05], [0, 0.34, 0.088, 0.068], [0, 0.285, 0.066, 0.084], [0, 0.262, 0.06, 0.05]], { parSommet: (x, y, z) => [CF, CL, rampe(0.27, 0.36, y + 0.012 * Math.sin(Math.atan2(x, z - 0.07) * 9))] }, 18, 18);
    const t = (x, y, z) => [x * 0.05, 0.445 + y * 0.05, 0.12 + z * 0.052]; rond(THREE, a, CL, t, {}, 18, 12);
    for (const s of COTES) tache(THREE, a, t, s * 0.75, -0.05, 0.42, 0.44, RG, { n: 7, e: 0.0012, c2: CL });
    regard(THREE, a, t, 0.7, 0.16, 0.3);
    rond(THREE, a, JA, (x, y, z) => { const u = (z + 1) / 2; return [x * 0.017 * (1 - u * 0.88), 0.438 + y * 0.014 * (1 - u * 0.8) - 0.01 * u * u, 0.162 + u * 0.05]; }, {}, 10, 8);
    // la crête (cinq dents, trois chez la poule) et les barbillons
    const n = poule ? 3 : 5; for (let k = 0; k < n; k++) { const u = k / (n - 1), h = (poule ? 0.016 : 0.032) * (0.7 + 0.5 * Math.sin(PI * u)); rond(THREE, a, RG, (x, y, z) => [x * 0.0085, 0.487 + 0.004 * Math.sin(PI * u) + y * h, 0.085 + u * 0.066 - 0.012 * Math.max(0, y) + z * (poule ? 0.013 : 0.0125) * (1 - 0.3 * Math.max(0, y))], {}, 10, 8); }
    for (const s of COTES) rond(THREE, a, RG, (x, y, z) => [s * 0.012 + x * 0.01, 0.398 + y * (poule ? 0.016 : 0.029), 0.162 + z * 0.012], {}, 10, 8);
    for (const s of COTES) {
      rond(THREE, a, poule ? '#a8794f' : '#95552e', (x, y, z) => { const ar = Math.max(0, -z); return [s * (0.082 - 0.018 * ar) + x * 0.022, 0.25 + y * 0.062 * (1 - 0.35 * ar) + 0.012 * z, -0.008 + z * 0.098]; }, { parSommet: (x, y, z) => [poule ? '#a8794f' : '#95552e', poule ? '#8c6240' : '#3f6b54', rampe(-0.03, -0.075, z)] }, 14, 10);
      boudin(THREE, a, JA, [[s * 0.034, 0.17, 0.0, 0.026], [s * 0.037, 0.1, -0.006, 0.0125], [s * 0.04, 0.05, 0.0, 0.0115], [s * 0.04, 0.012, 0.006, 0.0115]], { parSommet: (x, y) => [JA, C, rampe(0.115, 0.14, y)] }, 8, 12);
      for (const [k, l] of [[-1, 0.05], [0, 0.06], [1, 0.05]]) boudin(THREE, a, JA, [[s * 0.04, 0.01, 0.0, 0.0095], [s * 0.04 + k * 0.018, 0.008, l * 0.6, 0.008], [s * 0.04 + k * 0.028, 0.005, l, 0.002]], { trait: false }, 5, 6);
      boudin(THREE, a, JA, [[s * 0.04, 0.01, 0.0, 0.0085], [s * 0.04, 0.006, -0.032, 0.002]], { trait: false }, 5, 5);
    }
    if (poule) for (const k of [-1, 0, 1]) rond(THREE, a, k ? '#a8794f' : '#8c6240', (x, y, z) => { const u = (y + 1) / 2; return [k * 0.018 + x * 0.014, 0.28 + u * 0.125, -0.115 - u * 0.055 - Math.abs(k) * 0.006 + z * 0.032 * (0.55 + 0.6 * u)]; }, {}, 10, 8);
    else for (const [x, h, l, c] of [[-0.034, 0.19, 0.33, '#2f4a40'], [0, 0.27, 0.42, '#3f7a5c'], [0.034, 0.19, 0.33, '#2f4a40'], [-0.018, 0.13, 0.27, '#3f7a5c'], [0.018, 0.13, 0.27, '#2f4a40'], [0, 0.17, 0.24, '#2b3a36']]) boudin(THREE, a, c, [[x * 0.6, 0.27, -0.09, 0.022], [x * 1.1, 0.3 + h, -0.1 - l * 0.42, 0.026], [x * 1.35, 0.27 + h * 0.75, -0.1 - l * 0.82, 0.02], [x * 1.5, 0.17 + h * 0.15, -0.1 - l, 0.002]], {}, 8, 18);
    return a.fin(0, false);
  };
  return { coq: oiseau(false), poule: oiseau(true) };
}

// ---------------------------------------------------------------- Le daim sika (le corps ; le cou et la tête, qui pivotent en (0 ; 0,86 ; 0,3))
export function formesDaim({ THREE, atelier, P, maillageUni: ctxUni }, male) {
  const D = clairci(P.daim, 0.14), O = '#a4683c', CR = '#fff6e4', PA = '#b57d4e', NO = '#33262a';
  const c = atelier(), tronc = (x, y, z) => { const av = Math.max(0, z), ar = Math.max(0, -z); return [x * 0.2 * (1 + 0.05 * ar), 0.78 + y * (0.2 + 0.012 * ar + (y < 0 ? 0.02 * av - 0.035 * bosse(z + 0.25, 0.7) : 0)) + 0.02 * av, z * 0.4]; };
  rond(THREE, c, D, tronc, { parSommet: (x, y, z) => { const ligne = rampe(0.05, 0.02, Math.abs(x)) * rampe(0.9, 0.95, y); return ligne > 0.02 ? [D, O, ligne] : [CR, D, rampe(0.6, 0.7, y)]; } }, 28, 20);
  // le miroir blanc de la croupe, cerclé de noir ; la petite queue ; les rangées de taches de l'été
  tache(THREE, c, tronc, PI, 0.06, 0.62, 0.5, NO, { n: 8, e: 0.0016, c2: D }); tache(THREE, c, tronc, PI, 0.05, 0.5, 0.4, CR, { n: 8, e: 0.0034 });
  // (V4 : la queue et les deux oreilles à part, chacune son os : elles frémissent)
  const queue = ctxUni ? atelier() : c;
  boudin(THREE, queue, CR, [[0, 0.88, -0.375, 0.03], [0, 0.87, -0.425, 0.034], [0, 0.81, -0.445, 0.026], [0, 0.765, -0.44, 0.006]], { parSommet: (x, y, z) => [CR, O, rampe(-0.432, -0.45, z)] }, 9, 10);
  for (const s of COTES) for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const z = 0.27 - k * 0.1 - r * 0.035, lat = 0.98 - r * 0.33, lon = Math.atan2(s * Math.sqrt(Math.max(0.04, 1 - (z / 0.4) ** 2)), z / 0.4); tache(THREE, c, tronc, lon, lat, 0.075 / Math.max(0.45, Math.cos(lat)), 0.062, CR, { n: 2, m: 8, e: 0.0018 }); }
  // (chaque patte dans son atelier à elle : personnages.js en fait un os ; hanches : autour de quoi elle tourne)
  const tronc_ = ctxUni ? c.fin(0, false) : null, hanches = [], pattes = [];
  for (const [x, z, ar] of [[-0.115, 0.23, 0], [0.115, 0.23, 0], [-0.12, -0.25, 1], [0.12, -0.25, 1]]) {
    const k = ctxUni ? atelier() : c;
    hanches.push([x * 0.85, 0.72, z]);
    boudin(THREE, k, D, ar ? [[x * 0.8, 0.8, z + 0.02, 0.112], [x, 0.66, z + 0.012, 0.094], [x, 0.5, z + 0.012, 0.05], [x, 0.37, z - 0.055, 0.036], [x, 0.22, z - 0.036, 0.024], [x, 0.12, z - 0.028, 0.023], [x, 0.075, z - 0.018, 0.029]] : [[x * 0.8, 0.8, z - 0.01, 0.1], [x, 0.66, z + 0.004, 0.076], [x, 0.5, z + 0.012, 0.044], [x, 0.375, z + 0.018, 0.036], [x, 0.22, z + 0.008, 0.024], [x, 0.12, z + 0.006, 0.023], [x, 0.075, z + 0.014, 0.029]], { parSommet: (X, y) => [PA, D, rampe(0.3, 0.5, y)] }, 10, 22);
    rond(THREE, k, NO, (X, y, Z) => [x + X * 0.037, 0.036 + y * 0.037 * (1 - 0.3 * Z), z + (ar ? -0.006 : 0.026) + Z * 0.048], {}, 12, 8);
    if (ctxUni) pattes.push(k.fin(0, false));
  }
  const t = atelier(), oreilles = ctxUni ? COTES.map(() => atelier()) : null;
  boudin(THREE, t, D, [[0, -0.105, -0.085, 0.004], [0, -0.085, -0.065, 0.075], [0, -0.03, -0.02, 0.12], [0, 0.06, 0.06, 0.11], [0, 0.17, 0.16, 0.09], [0, 0.29, 0.26, 0.08], [0, 0.36, 0.32, 0.07]], { parSommet: (x, y, z) => [CR, D, 1 - (1 - rampe(0.03, 0.0, z - y * 0.93 - 0.035)) * rampe(0.05, 0.16, z)] }, 14, 22);
  const crane = (x, y, z) => { const m = Math.max(0, z - 0.1) / 0.9, k = 1 - 0.5 * m ** 1.1; return [x * 0.138 * k, 0.395 + y * 0.128 * k - 0.052 * m, 0.375 + z * (0.132 + 0.108 * m)]; };
  rond(THREE, t, D, crane, { parSommet: (x, y, z) => [CR, D, rampe(0.3, 0.35, y + 0.18 * Math.max(0, z - 0.52))] }, 24, 18);
  rond(THREE, t, NO, (x, y, z) => [x * 0.032, 0.361 + y * 0.022, 0.606 + z * 0.018], {}, 12, 8); t.ovale(0.0065, '#ffffff', { x: -0.008, y: 0.371, z: 0.62, sx: 1.4, sz: 0.4, trait: false }, 6);
  for (const s of COTES) {
    t.tube([[0, 0.336, 0.612], [s * 0.011, 0.317, 0.6], [s * 0.034, 0.32, 0.57]], 0.003, '#7a5040', { cotes: 5, pas: 7, trait: false });
    tache(THREE, t, crane, s * 1.02, -0.2, 0.16, 0.11, '#f0a48c', { n: 5, e: 0.0022, c2: D }); tache(THREE, t, crane, s * 0.8, 0.56, 0.13, 0.06, CR, { n: 5, e: 0.0016, tourne: s * 0.3 });
    // les grandes oreilles en feuille, claires dedans
    const f = (k, e) => (x, y, z) => { const u = (y + 1) / 2, w = 0.05 * k * Math.sin(PI * (0.14 + 0.82 * u)) ** 0.8; return [s * (0.105 + u * 0.14 * (k < 1 ? 0.94 : 1)) + x * w * 0.35, 0.468 + u * 0.078 + x * -s * w * 0.8, 0.335 + z * 0.014 * k + e]; };
    const to = oreilles ? oreilles[s < 0 ? 0 : 1] : t;
    rond(THREE, to, D, f(1, 0), { parSommet: (x) => [D, O, rampe(0.185, 0.235, Math.abs(x))] }, 14, 12); rond(THREE, to, '#fbdcc6', f(0.68, 0.0085), { trait: false }, 12, 10);
    if (male) { const B = '#f0e2c2'; boudin(THREE, t, B, [[s * 0.05, 0.46, 0.34, 0.021], [s * 0.1, 0.58, 0.31, 0.018], [s * 0.135, 0.7, 0.27, 0.015], [s * 0.15, 0.82, 0.24, 0.006]], {}, 9, 16); boudin(THREE, t, B, [[s * 0.075, 0.52, 0.325, 0.014], [s * 0.095, 0.55, 0.4, 0.012], [s * 0.1, 0.6, 0.445, 0.004]], {}, 8, 10); boudin(THREE, t, B, [[s * 0.12, 0.65, 0.285, 0.013], [s * 0.155, 0.69, 0.35, 0.01], [s * 0.165, 0.74, 0.39, 0.003]], {}, 8, 10); }
  }
  regard(THREE, t, crane, 0.9, 0.16, 0.86, { noir: '#20171a' });
  return { corps: ctxUni ? null : c.fin(0, false), tronc: tronc_, pattes, hanches, cou: t.fin(0, false), queue: ctxUni ? queue.fin(0, false) : null, oreilles: oreilles?.map((o) => o.fin(0, false)) };
}

/**
 * Le daim sculpté dans Blender (2026-12-26 ; sculptures/daim.js), à la place des volumes assemblés de formesDaim : une seule peau, qui plie autour des mêmes articulations. Le lieu où
 * il vit le charge avant de se construire (preparer : itsukushima.js) et le donne ici ; sans lui (ou sans le style doux), celui de formesDaim.
 */
let DAIM = null; // { poser (poserSculpture), formes (lireSculpture) }
export function donnerDaim(sculpte) { DAIM = sculpte; }
export function daimSculpte({ THREE, atelier, P, maillageUni }, male) {
  if (!DAIM || !maillageUni) return null;
  const F = DAIM.formes, D = clairci(P.daim, 0.14), O = '#a4683c', CR = '#fff6e4', PA = '#b57d4e', NO = '#33262a', L = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // (où passe le milieu du cou, à chaque hauteur : devant, la gorge claire ; derrière, la raie sombre)
  const COU = [[0.79, 0.19], [0.92, 0.31], [1.05, 0.418], [1.165, 0.525], [1.235, 0.62]], axe = (y) => { let k = 0; while (k < 3 && y > COU[k + 1][0]) k++; const [a, b] = [COU[k], COU[k + 1]]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); };
  const pelage = (x, y, z) => {
    const l = Math.abs(x);
    if (y < 0.52) return [PA, D, L(0.26, 0.5, y)];
    if (l > 0.15 && y > 1.3) return [D, O, 0.8 * L(0.19, 0.25, l)];
    const devant = z - axe(y), ventre = L(0.54, 0.6, y) * (1 - L(0.655, 0.73, y)) * (1 - L(0.05, 0.12, l)), gorge = y < 1.2 && z < 0.66 ? L(0.035, 0.085, devant) * L(0.8, 0.95, y) * (1 - L(0.045, 0.085, l)) : 0, menton = z > 0.6 && y > 1.05 ? 1 - L(1.175, 1.214, y) : 0;
    const clair = Math.max(ventre, gorge, menton);
    if (clair > 0.01) return [D, CR, clair];
    return [D, O, 0.85 * (1 - L(0.018, 0.075, l)) * (y < 1.15 && z < 0.5 ? Math.max(L(0.9, 0.955, y), 0) * (1 - L(-0.07, -0.02, devant)) : 0.35 * L(1.3, 1.37, y))];
  };
  const a = atelier(), q = atelier(), poser = (ou, nom, c, o = {}) => DAIM.poser(THREE, ou, F[nom], c, c, { trait: false, ...o });
  poser(a, 'peau', D, { selon: pelage });
  for (const [nom, c] of [['sabots', NO], ['taches', CR], ['cercle', NO], ['miroir', CR], ['dedans', '#fbdcc6'], ['joues', '#eea58a'], ['yeux', '#20171a'], ['eclats', '#ffffff'], ['truffe', NO], ...(male ? [['bois', '#f0e2c2']] : [])]) poser(a, nom, c);
  poser(q, 'queue', CR, { selon: (x, y, z) => [CR, O, 0.8 * L(-0.432, -0.462, z)] });
  // les os que suit chaque point : 0 le corps, 1 le cou, 2 à 5 les pattes, 7 et 8 les oreilles, 9 la naissance du cou (à mi-chemin : l'encolure plie sans se pincer)
  const habiller = (geo) => {
    const p = geo.attributes.position, os = new Uint8Array(p.count * 4), poids = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.abs(x), k = i * 4, s = (y - 0.86) * 0.8 + (z - 0.3) * 0.6;
      const oreille = y > 1.29 && y < 1.36 + 0.75 * l ? L(0.1, 0.15, l) : 0, patte = (1 - L(0.54, 0.74, y)) * L(0.015, 0.06, l) * (z > 0 ? L(0.06, 0.13, z) : L(-0.04, -0.11, z));
      if (oreille) { os.set([1, x > 0 ? 8 : 7, 0, 0], k); poids.set([1 - oreille, oreille, 0, 0], k); }
      else if (patte) { os.set([0, 2 + (z > 0 ? 0 : 2) + (x > 0 ? 1 : 0), 0, 0], k); poids.set([1 - patte, patte, 0, 0], k); }
      else { const u = L(-0.06, 0.07, s), v = L(0.05, 0.2, s); os.set([0, 9, 1, 0], k); poids.set([1 - u, u * (1 - v), u * v, 0], k); }
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(os, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(poids, 4));
  };
  return { peau: a.fin(0, false), queue: q.fin(0, false), membre: { habiller }, hanches: [[-0.098, 0.72, 0.23], [0.098, 0.72, 0.23], [-0.102, 0.72, -0.25], [0.102, 0.72, -0.25]] };
}

// ---------------------------------------------------------------- Bunbuku, le marchand : un vieux tanuki debout, comme les statues de Shigaraki
//  (le corps, le ventre qui respire, les deux bras, la tête : mêmes pivots que creerMarchand, personnages.js)
export function formesMarchand({ THREE, atelier }) {
  const BR = '#a5815d', OM = '#7c5d42', FO = '#594539', CR = '#f8ecd6', VE = '#f3e2c2', IND = '#40578c', BL = '#fbf6ea', BOIS = '#c9976a', BF = '#8a5f3e', OR = '#f0c552', RG = '#d8423a';
  const large = (Y) => Math.sqrt(Math.max(0, 1 - Y * Y)) * (1 - 0.17 * Y), tronc = (x, y, z) => { const k = 1 - 0.17 * y; return [x * 0.31 * k, 0.5 + y * 0.335, z * 0.275 * k - 0.005]; };
  const c = atelier();
  rond(THREE, c, BR, tronc, { parSommet: (x, y) => [OM, BR, rampe(0.18, 0.42, y)] }, 22, 14);
  for (const s of COTES) {
    rond(THREE, c, FO, (x, y, z) => [s * 0.125 + x * 0.085, 0.15 + y * 0.12, 0.02 + z * 0.095], {}, 14, 10);
    rond(THREE, c, FO, (x, y, z) => [s * 0.135 + x * 0.082, Math.max(0.004, 0.05 + y * 0.05), 0.075 + z * 0.125], {}, 16, 10);
    for (const k of [-1, 0, 1]) rond(THREE, c, '#f0b9a4', (x, y, z) => [s * 0.135 + k * 0.036 + x * 0.014, 0.05 + 0.012 * (1 - Math.abs(k)) + y * 0.014, 0.193 - 0.012 * Math.abs(k) + z * 0.009], { trait: false }, 8, 6);
  }
  // le gilet indigo, ouvert sur le ventre, son bord blanc
  const O = 0.82, bandes = [], rayon = (y, e) => { const w = large((y - 0.5) / 0.335); return [0.31 * w + e, 0.275 * w + e]; };
  for (let i = 0; i <= 6; i++) bandes.push(new THREE.Vector2(1, 0.5 + 0.34 * (i / 6)));
  for (let i = 6; i >= 5; i--) bandes.push(new THREE.Vector2(0.94, 0.5 + 0.34 * (i / 6)));
  c.piece(new THREE.LatheGeometry(bandes, 24, O, 2 * PI - 2 * O), IND, { deformer: (x, y, z) => { const L = Math.hypot(x, z), [a, b] = rayon(y, L > 0.97 ? 0.02 : 0.002); return [(x / L) * a, y, (z / L) * b - 0.005]; }, parSommet: (x, y) => ['#33466f', IND, rampe(0.5, 0.66, y)] });
  const bordure = (phi, y) => { const [a, b] = rayon(y, 0.018); return [Math.sin(phi) * a, y, Math.cos(phi) * b - 0.005, 0.0135]; };
  for (const s of COTES) boudin(THREE, c, BL, [0.505, 0.6, 0.7, 0.79, 0.84].map((y) => bordure(s * O, y)), {}, 8, 14);
  // la queue touffue, au bout sombre
  c.piece(queueTouffue(THREE, [[0, 0.3, -0.2, 0.05], [0, 0.23, -0.32, 0.105], [0, 0.21, -0.45, 0.125], [0, 0.26, -0.56, 0.085], [0, 0.31, -0.6, 0.012]], { cotes: 12, pas: 16, touffes: 4, creux: 0.09 }).g, BR, { parSommet: (x, y, z) => [BR, FO, rampe(-0.45, -0.5, z)] });
  // la boîte à tiroirs sur le dos, son toit, ses six tiroirs aux boutons de laiton ; le fanion
  c.piece(coussin(THREE, 0.5, 0.62, 0.3, 0.028), BOIS, { y: 0.77, z: -0.44, parSommet: (x, y) => ['#a97a50', BOIS, rampe(0.46, 0.72, y)] });
  c.piece(coussin(THREE, 0.58, 0.05, 0.37, 0.022), BF, { y: 1.09, z: -0.44 }).piece(coussin(THREE, 0.46, 0.05, 0.27, 0.022), BF, { y: 1.13, z: -0.44 });
  for (const y of [0.57, 0.76, 0.95]) for (const x of [-0.115, 0.115]) c.piece(coussin(THREE, 0.2, 0.155, 0.03, 0.013, 2), '#dcae7e', { x, y, z: -0.594 }).ovale(0.0165, OR, { x, y, z: -0.617, trait: false }, 10);
  for (const s of COTES) boudin(THREE, c, BF, [[s * 0.15, 1.02, -0.3, 0.02], [s * 0.17, 0.93, -0.16, 0.022], [s * 0.185, 0.86, 0.02, 0.022], [s * 0.21, 0.74, 0.13, 0.022], [s * 0.24, 0.6, 0.125, 0.02]], {}, 8, 16);
  c.baton([0.2, 1.08, -0.5], [0.2, 1.66, -0.52], 0.012, BF, 8).ovale(0.02, OR, { x: 0.2, y: 1.67, z: -0.52 }, 10);
  rond(THREE, c, RG, (x, y, z) => { const n = (v) => Math.sign(v) * Math.abs(v) ** 0.35, q = Math.max(Math.abs(y), Math.abs(z)), L = Math.hypot(y, z) || 1, Y = (n(y / L) * q) , Z = (n(z / L) * q); return [0.2 + 0.012 * Math.sin((Z + 1) * 2.6) + x * 0.006, 1.54 + Y * 0.085, -0.38 + Z * 0.13]; }, {}, 16, 14);
  for (const s of COTES) c.ovale(0.042, BL, { x: 0.2 + s * 0.0105 + 0.0095, y: 1.54, z: -0.36, sx: 0.16, trait: false }, 14);
  // le ventre, tout rond, le nombril en croix des vieux tanukis de céramique
  const v = atelier(), V = (x, y, z) => [x * 0.245, y * 0.255, 0.105 + z * 0.195]; rond(THREE, v, VE, V, { parSommet: (x, y) => ['#dcc29a', VE, rampe(-0.22, -0.02, y)] }, 24, 18);
  tache(THREE, v, V, 0, -0.12, 0.09, 0.022, '#c9a271', { n: 4, e: 0.002 }); tache(THREE, v, V, 0, -0.12, 0.022, 0.09, '#c9a271', { n: 4, e: 0.003 });
  // les bras : la bouteille de saké à gauche, le livre de comptes à droite
  const bras = COTES.map((s) => {
    const a = atelier(); boudin(THREE, a, FO, [[-s * 0.05, 0.03, 0, 0.066], [0, -0.03, 0.0, 0.074], [0, -0.14, 0.005, 0.066], [0, -0.26, 0.012, 0.06]], {}, 12, 14);
    rond(THREE, a, FO, (x, y, z) => [x * 0.07, -0.305 + y * 0.07, 0.02 + z * 0.072], {}, 14, 10);
    if (s > 0) {
      boudin(THREE, a, RG, [[-0.02, -0.33, 0.075, 0.008], [0.0, -0.36, 0.09, 0.008], [0.004, -0.4, 0.085, 0.008]], { trait: false }, 6, 8);
      const pot = [[-0.6, 0.001], [-0.598, 0.045], [-0.585, 0.066], [-0.55, 0.083], [-0.5, 0.082], [-0.455, 0.056], [-0.425, 0.03], [-0.4, 0.023], [-0.372, 0.026], [-0.36, 0.036], [-0.355, 0.034], [-0.36, 0.02], [-0.4, 0.001]].map(([y, r]) => new THREE.Vector2(r, y));
      a.piece(new THREE.LatheGeometry(pot, 20), '#f4ead2', { z: 0.085, parSommet: (x, y) => ['#a9764c', '#f4ead2', rampe(-0.41, -0.43, y)] });
      a.ovale(0.034, RG, { y: -0.52, z: 0.1655, sz: 0.2, rx: 0.1, trait: false }, 14).ovale(0.022, BL, { y: -0.52, z: 0.1712, sz: 0.2, rx: 0.1, trait: false }, 12);
    } else a.piece(coussin(THREE, 0.05, 0.24, 0.17, 0.012), '#3f6aa8', { y: -0.33, z: 0.085, rx: -0.2 }).piece(coussin(THREE, 0.034, 0.228, 0.165, 0.008), BL, { y: -0.334, z: 0.094, rx: -0.2, trait: false }).piece(coussin(THREE, 0.056, 0.13, 0.04, 0.006, 2), BL, { y: -0.325, z: 0.11, rx: -0.2, trait: false });
    return a.fin(0, false);
  });
  // la tête : le masque sombre, le museau crème, les gros sourcils et la barbiche blancs, les oreilles rondes sous le grand chapeau de paille
  const t = atelier(), cr = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.75, y + 0.42, z - 0.4), 0.85); return [x * 0.25 * (1 + 0.12 * jo), 0.11 + y * 0.205, 0.0 + z * 0.215]; };
  rond(THREE, t, BR, cr, { parSommet: (x, y) => [OM, BR, rampe(-0.08, 0.08, y)] }, 24, 16);
  for (const s of COTES) {
    tache(THREE, t, cr, s * 0.46, 0.05, 0.36, 0.27, FO, { n: 9, e: 0.0016, tourne: -s * 0.45 }); tache(THREE, t, cr, s * 0.86, -0.32, 0.17, 0.11, '#ee9880', { n: 5, e: 0.0032, c2: '#b98261' });
    rond(THREE, t, FO, (x, y, z) => [s * 0.2 + x * 0.062, 0.255 + y * 0.062, -0.02 + z * 0.032], {}, 14, 10); rond(THREE, t, '#e8b79c', (x, y, z) => [s * 0.2 + x * 0.036, 0.252 + y * 0.036, 0.002 + z * 0.018], { trait: false }, 10, 8);
    for (const [k, l] of [[0, 1], [1, 0.8]]) boudin(THREE, t, BL, [[s * (0.052 + k * 0.03), 0.222 + k * 0.006, 0.187 - k * 0.012, 0.014], [s * (0.09 + k * 0.03), 0.236 - k * 0.004, 0.182 - k * 0.018, 0.019 * l], [s * (0.13 + k * 0.03), 0.222 - k * 0.012, 0.166 - k * 0.022, 0.014 * l], [s * (0.155 + k * 0.03), 0.196 - k * 0.016, 0.155 - k * 0.026, 0.003]], { trait: false }, 8, 10);
    boudin(THREE, t, '#efe0b8', [[s * 0.245, 0.27, 0.0, 0.0075], [s * 0.252, 0.12, 0.05, 0.0075], [s * 0.2, -0.0, 0.11, 0.0075], [s * 0.07, -0.085, 0.13, 0.0075]], { trait: false }, 6, 16);
  }
  rond(THREE, t, CR, (x, y, z) => [x * 0.118, 0.04 + y * 0.082, 0.17 + z * 0.095], {}, 18, 14);
  museau(THREE, t, '#33262a', 0.085, 0.256, 1.5);
  for (const k of [-1, 0, 1]) boudin(THREE, t, BL, [[k * 0.02, -0.035, 0.2, 0.024], [k * 0.026, -0.08, 0.205, 0.021], [k * 0.02, -0.13 + 0.018 * Math.abs(k), 0.2, 0.003]], { trait: false }, 8, 10);
  const kasa = [[0.012, 0.185], [0.05, 0.176], [0.12, 0.146], [0.22, 0.094], [0.34, 0.032], [0.43, -0.008], [0.452, -0.012], [0.455, -0.022], [0.43, -0.026], [0.34, 0.01], [0.22, 0.066], [0.12, 0.11], [0.001, 0.13]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
  t.piece(new THREE.LatheGeometry(kasa, 28), '#f2d78c', { y: 0.305, z: -0.01, rx: -0.12, deformer: (x, y, z) => [x, y, z], parSommet: (x, y, z) => { const R = Math.hypot(x, z + 0.01); return ['#f4dc96', '#d3ac5e', rampe(0.35, 0.75, 0.5 + 0.5 * Math.sin(R * 105)) * 0.8]; } });
  t.ovale(0.03, '#d3ac5e', { y: 0.492, z: -0.033 }, 10);
  const yeux = yeuxSur(cr, 0.4, 0.08, 0.82).map((q) => ({ ...q, g: oeil(atelier(), 1, { noir: '#1d1417', k: 0.82 }).fin(0, false) }));
  return { corps: c.fin(0, false), ventre: v.fin(0, false), bras, tete: t.fin(0, false), yeux };
}
