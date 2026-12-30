// ================================================================
//  Les arbres sculptés dans Blender (2026-12-26), à la demande du propriétaire : « continue avec les daims, le cerisier et les pins, tu peux aussi faire varier les types
//  d'arbres ». Dix-huit essences (outils/balade/blender/ : cerisiers.py, plage.py, pins.py, feuillus.py, cedres.py), chacune haute de 1 : un bois d'un seul tenant, une
//  cime d'une seule peau. Un lieu les plante dans preparer() ; dès lors arbreTouffu, pinNuages et sugi (modeles3d.js) dessinent, dans le style doux, l'une de ces essences, choisie
//  d'après la sorte de l'arbre et sa place : les lieux n'ont rien à changer. Le style à l'encre des visiteurs n'en charge rien.
// ================================================================
import { donnerArbres } from '../modeles3d.js';
import { lireSculpture, poserSculpture } from './sculptures.js';

const E = {}; // { essence: { bois, cime, loin_bois, loin_cime } }
// l'envergure de chaque essence (le rayon de sa cime, pour une hauteur de 1)
const RAYONS = { A: 0.5, B: 0.5, pleureur: 0.43, elance: 0.27, pompon: 0.5, rond: 0.53, ovale: 0.41, penche: 0.44, erable: 0.5, erable2: 0.5, jardin: 0.5, jardin2: 0.6, grand: 0.42, mer: 0.6 };
const CEDRES = ['sugi', 'sugi2', 'sugi3'];
// (le pied de chaque arbre posé : [essence, x, z, h, son envergure au pied, celle de sa cime, y (null : à la hauteur du sol), ry, sa graine] ; elargir)
const PIEDS = [];
const tirer = (x, z, k = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Une couleur assombrie, pour les creux de l'écorce. */
const sombre = (c, q = 0.66) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * q).toString(16).padStart(2, '0')).join('')}`;

/** Lit les fichiers de sculptures/ qu'un lieu demande (des promesses d'import) et les donne à l'atelier. */
export async function planter(...demandes) {
  for (const m of await Promise.all(demandes)) {
    const F = lireSculpture(m.default);
    for (const nom in F) { const [, loin = '', quoi, essence] = /^(loin_)?(bois|cime)_?(.+)$/.exec(nom); (E[essence] ||= {})[loin + quoi] = F[nom]; }
  }
  donnerArbres({ touffu, nuages, cedre, elargir });
}

/**
 * Le lieu construit, on ne marche pas dans les racines : le cercle qui arrête au pied d'un arbre (monde.cercle, posé par le lieu pour les arbres d'avant, plus étroits) s'élargit jusqu'où son bois
 * monte à plus de 20 cm du sol. Un arbre sans cercle (hors d'atteinte) reste sans cercle.
 */
function elargir(monde) {
  const boites = {}, cimes = monde.cimes = [];
  for (const [essence, x, z, h, large, ampleur, y, ry, graine] of PIEDS.splice(0)) {
    // (où est sa cime : une boule aplatie son rayon, son milieu, sa demi-hauteur ; quand la caméra y entre, l'arbre s'efface, balade.js et styles.js, 2026-12-30.
    // Sa graine le nomme : son bois et ses feuilles portent la même, et lui seul s'efface)
    const B = boites[essence] ||= boiteDe(E[essence].cime.sommets), pied = y ?? monde.hauteur(x, z), co = Math.cos(ry), si = Math.sin(ry);
    cimes.push({ x: x + ampleur * (B.x * co + B.z * si), z: z + ampleur * (B.z * co - B.x * si), r: ampleur * B.r, y: pied + h * B.y, dy: h * B.dy, graine });
    const c = monde.cercles.find((q) => Math.hypot(q[0] - x, q[1] - z) < 0.6);
    if (!c) continue;
    const { sommets } = E[essence].bois;
    let r = 0;
    for (let i = 0; i < sommets.length; i += 3) if (sommets[i + 1] * h > 0.2 && sommets[i + 1] * h < 1) r = Math.max(r, Math.hypot(sommets[i], sommets[i + 2]) * large);
    // (le cercle arrête le milieu du voyageur : dix centimètres de plus, pour ses pieds)
    c[2] = Math.max(c[2], r + 0.1);
  }
}

/** La boîte ronde d'une cime sculptée (haute de 1) : son milieu, son rayon, sa demi-hauteur. */
function boiteDe(s) {
  const m = [9, 9, 9], M = [-9, -9, -9];
  for (let i = 0; i < s.length; i++) { m[i % 3] = Math.min(m[i % 3], s[i]); M[i % 3] = Math.max(M[i % 3], s[i]); }
  const x = (m[0] + M[0]) / 2, z = (m[2] + M[2]) / 2;
  let r = 0;
  for (let i = 0; i < s.length; i += 3) r = Math.max(r, Math.hypot(s[i] - x, s[i + 2] - z));
  return { x, z, r, y: (m[1] + M[1]) / 2, dy: (M[1] - m[1]) / 2 };
}

/** Y a-t-il cette essence ? */
export const pousse = (essence) => !!E[essence];

/**
 * Pose un arbre de cette essence, de près et de loin (loin : le dessin de loin seulement). x, y, z : son pied ; h : sa hauteur ; large : son envergure (1 : celle de la sculpture) ; ry ; verts : les teintes de sa cime,
 * une par bouquet, tour à tour ; tronc : la couleur du bois ; sorte, graine : ce que la saison en fait. place : [x, z], où il sera posé (faux : aucun obstacle ne suit son pied).
 */
export function arbre(THREE, a, essence, { x, y = 0, z, h, large = 1, ry = 0, verts, tronc = '#7d5c46', sorte, graine = 0.5 + 0.15 * tirer(...(place || [x, z]), 2), loin = false, place }) {
  if (!loin && place !== false) PIEDS.push([essence, ...(place ?? [x, z]), h, h * large, h * large, place ? null : y, ry, graine]);
  if (a.muet) return a;
  const S = E[essence], pin = sorte === 'conifere', o = { x, y, z, ry, s: h, sx: h * large, sz: h * large, graine }, c2 = sombre(tronc);
  const dessin = (de) => {
    poserSculpture(THREE, a, S[`${de}bois`], tronc, c2, { ...o, arrondi: 0.001, volume: [0, 0, 0, 1e6] });
    const { sommets, index, creux, ton } = S[`${de}cime`], g = new THREE.BufferGeometry(), n = index.length / 3, ombres = new Float32Array(3 * n), boules = new Array(n), couleurs = new Array(n);
    for (let i = 0; i < 3 * n; i++) ombres[i] = 0.42 + 0.58 * Math.min(1, creux[index[i]] / 200);
    for (let t = 0; t < n; t++) { boules[t] = ton[index[3 * t]]; couleurs[t] = verts[boules[t] % verts.length]; }
    g.setAttribute('position', new THREE.BufferAttribute(sommets, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    // (un pin : chaque nuage a sa lumière, et tous le même vert — une nuance par rondeur y dessinait des triangles — ; les autres prennent un peu de celle de toute la cime)
    a.piece(g, verts[0], { ...o, fil: false, sorte, graine, couleurs: verts.length > 1 ? couleurs : undefined, ombres, boules: pin ? undefined : boules, arrondi: pin ? 0.12 : 0.6, volume: pin ? [x, y + 0.55 * h, z, 0.6 * h] : [x, y + 0.7 * h, z, 0.36 * h] });
  };
  if (loin) dessin('loin_'); else { a.niveau(3, () => dessin('')); a.niveau(4, () => dessin('loin_')); }
  return a;
}

/** L'essence d'un arbre : celles qui sont chargées, tirées d'après sa place. */
const choisir = (x, z, liste) => { const L = liste.filter((e) => E[e]); return L[Math.floor(tirer(x, z) * L.length)]; };
const CERISIERS = ['A', 'B', 'pompon', 'A', 'B', 'pleureur', 'pompon', 'elance'], ERABLES = ['erable', 'erable2'], FEUILLUS = ['rond', 'ovale', 'penche', 'rond', 'ovale'];

/** arbreTouffu (modeles3d.js) : les mêmes demandes. Renvoie faux si l'essence n'est pas chargée. */
// (o.place : [x, z], où le lieu le posera, s'il le bâtit autour de l'origine)
function touffu(THREE, a, x0, z0, h, couleurs, o, brun) {
  const [x, z] = o.place || [x0, z0];
  const essence = o.essence ?? (o.sorte === 'houppierCerisier' ? choisir(x, z, CERISIERS) : o.sorte === 'houppierErable' ? choisir(x, z, ERABLES) : h > 11 || o.large > 1.35 ? choisir(x, z, ['rond']) : choisir(x, z, FEUILLUS));
  if (!E[essence]) return false;
  const R = essence === 'elance' ? 1 : (0.25 * (o.large ?? 1) + 0.21) / (RAYONS[essence] ?? 0.5);
  // (ry donné : l'arbre est posé tel quel, à sa hauteur et son envergure ; il a été choisi pour cet endroit)
  arbre(THREE, a, essence, { x: x0, y: o.y ?? 0, z: z0, place: o.place, h: o.ry == null ? h * 1.04 : h, large: o.ry == null ? Math.min(1.25, Math.max(0.8, R)) : o.large ?? 1, ry: o.ry ?? 6.2832 * tirer(z, x, 1), verts: couleurs, tronc: o.tronc ?? brun, sorte: o.sorte, graine: o.graine ?? tirer(x, z, 2), loin: o.loin });
  return true;
}

/** pinNuages (modeles3d.js) : s, sa taille (la hauteur ≈ 0,46 × s) ; sens : de quel côté il penche. */
function nuages(THREE, a, x0, z0, s, sens, o, vert, brun) {
  const [x, z] = o.place ?? [x0, z0];
  const essence = o.essence ?? (s > 11.5 ? choisir(x, z, ['grand', 'mer', 'grand']) : choisir(x, z, ['jardin', 'jardin2']));
  if (!E[essence]) return false;
  arbre(THREE, a, essence, { x: x0, y: o.y ?? 0, z: z0, place: o.place, h: 0.46 * s, large: 0.92, ry: o.ry ?? (sens < 0 ? Math.PI : 0) + 0.7 * (tirer(z, x, 1) - 0.5), verts: [o.vert ?? vert], tronc: o.tronc ?? brun, sorte: 'conifere', graine: tirer(x, z, 2), loin: o.loin });
  return true;
}

/** sugi (modeles3d.js), le cèdre du Japon : rTronc, son tronc ; l0, l'envergure de sa cime (0,235 : la sienne) ; vert et vertFonce : son vert, plus sombre pour un arbre sur deux ; loin : le dessin de loin seulement. */
function cedre(THREE, a, x, z, h, o, vert) {
  const essence = choisir(x, z, CEDRES);
  if (!essence) return false;
  const gros = Math.min(1.6 * h, (o.rTronc ?? 0.15 + 0.014 * h) / 0.0175);
  const graine = tirer(x, z, 2), ry = o.rot ?? 6.2832 * tirer(z, x, 1), large = (h * (o.l0 ?? 0.235)) / 0.235;
  if (!o.loin) PIEDS.push([essence, x, z, h, gros, large, o.y ?? 0, ry, graine]);
  if (a.muet) return true;
  const S = E[essence], tronc = o.tronc ?? '#6a4632', ici = { x, y: o.y ?? 0, z, ry, s: h, graine };
  const [c1, c2] = a.verts(tirer(x, z, 2) < 0.5 ? o.vert ?? vert : o.vertFonce ?? o.vert ?? vert);
  const dessin = (de) => {
    poserSculpture(THREE, a, S[`${de}bois`], tronc, sombre(tronc), { ...ici, sx: gros, sz: gros, arrondi: 0.001, volume: [0, 0, 0, 1e6] });
    const { sommets, index, creux, ton } = S[`${de}cime`], g = new THREE.BufferGeometry(), ombres = new Float32Array(index.length);
    for (let i = 0; i < index.length; i++) ombres[i] = 0.36 + 0.68 * Math.min(1, creux[index[i]] / 200);
    g.setAttribute('position', new THREE.BufferAttribute(sommets, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    a.piece(g, vert, { ...ici, sx: large, sz: large, fil: false, sorte: 'conifere', ombres, arrondi: 0.001, volume: [0, 0, 0, 1e6], parSommet: (px, py, pz, n) => { const u = ton[index[n]] / 255; return [c1, c2, 0.78 * u * u, 0.84 + 0.18 * u]; } });
  };
  if (o.loin) dessin('loin_'); else { a.niveau(3, () => dessin('')); a.niveau(4, () => dessin('loin_')); }
  return true;
}
