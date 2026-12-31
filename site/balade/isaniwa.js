// ================================================================
//  Le sanctuaire Isaniwa (伊佐爾波神社), à Dōgo, Matsuyama, préfecture d'Ehime (2026-12-07 : le seizième lieu de la balade, la
//  seconde partie de Dōgo Onsen ; le propriétaire : « b, en deux parties, tu peux commencer »). On y vient de la place Hōjōen
//  de Dōgo (dogo.js) en pousse-pousse, et de sa fiche sur la carte.
//  — la rue de pierre 伊佐爾波坂, au pied de la colline : le pousse-pousse, l'étal de Sumi ;
//  — l'escalier de 135 marches de pierre, sa rampe de fer au milieu, ses lanternes ; en haut, la ville et le soleil du soir ;
//  — la cour : le bassin 手水舎 et son bec de bambou, le bureau du sanctuaire, les lanternes blanches au rond rouge, les ema ;
//  — la grande porte à étage 楼門, vermillon, sa plaque « 伊佐尓波神社 » (尓 sur la plaque, 爾 dans le nom officiel) ;
//  — le cloître 回廊 : ses poteaux ronds vermillon, ses fenêtres à barreaux verts, les tablettes de mathématiques 算額 ;
//  — au milieu, le pavillon des prières 申殿 et le sanctuaire 本殿, de style Hachiman (八幡造) : deux toits l'un derrière l'autre.
//  Les sources (dogo.or.jp, le plan réel d'OpenStreetMap et du GSI, la vidéo du propriétaire) et ce qui n'est pas confirmé sont
//  dans instructions/balade.md, « Dōgo Onsen » et « Isaniwa ». Le vœu du seigneur : « un vœu pour une épreuve de tir à l'arc »,
//  rien de plus (les sources ne s'accordent pas). 常盤新田霊社 : ses kanji seulement (sa lecture n'est pas confirmée).
//  L'escalier a ici trois volées de 45 marches (16 cm de haut, 40 cm de giron, comme les vraies) et deux paliers : 135 marches, 21,6 m
//  de haut (22 m dans le vrai). Le cloître garde sa taille (40 m sur 38) et sa place.
//  Repère : x vers l'est (l'escalier monte vers l'est), z vers le sud, y vers le haut, en mètres ; l'origine en haut de l'escalier, dans
//  son axe. cap : devant = (sin, cos). ctx : { THREE, atelier, P (palette), peinture, perso, maillage }.
// ================================================================
import { creerMonde, interactionsBancs, lisse, hasard, bruitDoux } from './monde.js';
import { MATIERES as M } from './textures.js';
import { indiceVu, secretTrouve } from './tresors.js';
import { faceDe, colombage, balcon, auvent, karahafu, irimoya, immeuble, poussePousse } from './dogo.js';

// Ses arbres, sculptés dans Blender (le style doux ; arbres.js). Un raté du réseau : ceux de l'atelier.
// Le 2026-12-26 aussi : les pierres et les coussins de mousse du Pavillon d'or.
let SCULPTURES = null;
let LAMPES = null; // les lampes du style doux (lampes.js, 2026-12-27) : lanterne() et chochin() les prennent d'elles-mêmes ; les autres (lampadaires, perche, bronze…) se demandent ici
let FONTAINES = null; // les fontaines du style doux, sculptées dans Blender (fontaines.js, 2026-12-31) ; un raté du réseau : celles de l'atelier
export async function preparer() {
  const lampes = import('./lampes.js').catch(() => null);
  const fontaines = import('./fontaines.js').then(({ puiser }) => puiser(import('./sculptures/fontaines.js'), import('./sculptures/fontaine-isaniwa.js'))).catch(() => null);
  const arbres = import('./arbres.js').then(({ planter }) => planter(import('./sculptures/feuillus.js'), import('./sculptures/cedres.js')));
  const [{ lireSculpture }, pierres] = await Promise.all([import('./sculptures.js'), import('./sculptures/kinkakuji.js'), arbres]);
  SCULPTURES = lireSculpture(pierres.default);
  LAMPES = await lampes;
  FONTAINES = await fontaines;
}
// Le style doux (la V4, 2026-12-26) : vrai seulement quand construire(ctx) l'a demandé ; le sol des visiteurs (à l'encre) ne bouge pas.
let DOUX = false;

const PI = Math.PI;
const melange = (a, b, t) => a + (b - a) * t;
// (les records des petits jeux : la course de l'escalier)
const CLE_RECORDS = 'baladeRecords';
const lireRecord = (cle) => { try { return JSON.parse(localStorage.getItem(CLE_RECORDS))?.[cle] ?? null; } catch { return null; } };
const ecrireRecord = (cle, v) => { try { const r = JSON.parse(localStorage.getItem(CLE_RECORDS)) || {}; r[cle] = v; localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch { /* navigation privée */ } };
/** La distance au bord d'un rectangle [x0, x1, z0, z1] (négative dedans). */
const dRect = ([x0, x1, z0, z1], x, z) => {
  const qx = Math.max(x0 - x, x - x1), qz = Math.max(z0 - z, z - z1);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
};
const dans = ([x0, x1, z0, z1], x, z, m = 0) => x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m;

// ---------------------------------------------------------------- Le plan
// L'escalier : trois volées de 45 marches, deux paliers ; il monte vers l'est, de la rue (y = 0) à la cour (YH)
const GIRON = 0.4, CONTRE = 0.16, N1 = 45, PALIER = 2.4, LV = N1 * GIRON, DEMI = 3.5;
const X_PIED = -(3 * LV + 2 * PALIER);                                             // −58,8 : le nez de la première marche
const VOLEES = [0, 1, 2].map((i) => ({ x0: X_PIED + i * (LV + PALIER), h0: i * N1 * CONTRE }));
const YH = 3 * N1 * CONTRE;                                                        // 21,6 : la cour du sanctuaire
const YC = YH + 0.9;                                                               // le sol du cloître, cinq marches plus haut
// Là où l'on marche (des rectangles [x0, x1, z0, z1])
const RUE = [-96, X_PIED, -4.5, 4.5];           // la rue de pierre, au pied
const RECOIN = [-76.5, -69.5, -9.2, -4.5];      // le renfoncement de l'étal de Sumi
const ESCALIER = [X_PIED, 0, -DEMI, DEMI];
const PARVIS = [0, 13.2, -10.2, 18];            // la cour, devant la porte
const PERRON = { x0: 12.8, n: 5, giron: 0.34, contre: 0.18, demi: 2.6 };   // les cinq marches de la porte : x 12,8 → 14,5
const PORTE = [14.5, 20.5, -5.5, 5.5], PASSAGE = [14.5, 20.5, -1.8, 1.8];   // la porte à étage, et sa travée du milieu, où l'on passe
const CLOITRE = [14.5, 54.5, -19, 19];          // le dehors du cloître
const AN_EXT = [15.3, 53.7, -18.2, 18.2];       // ses galeries : entre le mur du dehors…
const COURS = [20, 49.5, -14, 14];              // … et les deux cours de gravier, où l'on ne va pas
const DALLES = [20, 28, -9.33, 9.33];           // sauf le dallage du milieu, devant le pavillon des prières
const SHINDEN = [28.6, 34.6, -4.6, 4.6];        // le pavillon des prières (申殿)
const ROKA = [34.6, 38.2, -1.7, 1.7];           // son couloir (廊下)
const GEDEN = [38.2, 42.8, -7.2, 7.2], NAIDEN = [42.8, 47.4, -7.2, 7.2];   // le sanctuaire (本殿) : la salle du devant (外殿), celle du fond (内殿)
const BUREAU = [1.6, 12, -17.5, -10.6];         // le bureau du sanctuaire (社務所)
const PLATEAU = [0, 60, -24, 24];
const PLACETTE = [-78.6, -73.4, 3.6, 7.6];      // (le style doux : le pied du grand arbre, entre deux maisons de la rue)

/** Peut-on être en x, z ? La rue, l'escalier, la cour, le passage de la porte, les galeries du cloître et son dallage. */
function dansLeCadre(x, z) {
  if (dans(RUE, x, z) || dans(RECOIN, x, z) || dans(ESCALIER, x, z) || dans(PARVIS, x, z)) return true;
  if (x >= PERRON.x0 && x <= 14.6 && Math.abs(z) <= PERRON.demi) return true;
  if (dans(PASSAGE, x, z)) return true;
  if (dans(PORTE, x, z)) return false;
  if (dans(DALLES, x, z)) return true;
  return dans(AN_EXT, x, z) && !dans(COURS, x, z);
}

// ---------------------------------------------------------------- Le relief
/** L'escalier : sa hauteur en x (le dessus des marches, en pente). */
function hEscalier(x) {
  if (x <= X_PIED) return 0;
  for (const v of VOLEES) {
    if (x < v.x0) return v.h0;
    if (x < v.x0 + LV) return v.h0 + ((x - v.x0) / GIRON) * CONTRE;
  }
  return YH;
}
/** La colline du sanctuaire : son versant de l'ouest (la pente de l'escalier), le replat, le bois derrière ; ses flancs retombent au nord et au sud. */
function colline(x, z) {
  const az = Math.abs(z);
  let h = x < 0 ? YH * Math.max(0, (x - X_PIED) / -X_PIED) : YH + 4 * lisse(62, 120, x);
  h *= lisse(120, 42, az) * lisse(300, 170, x);
  h += 0.9 * (bruitDoux(x, z, 11) - 0.5) * lisse(1, 9, Math.min(x - X_PIED, 120 - az)) * lisse(2, 10, dRect(PLATEAU, x, z));
  // le replat : la cour et le cloître (le sol y revient à plat sur 4 m) ; le cloître, 90 cm plus haut, sur son soubassement
  h = melange(h, YH, lisse(4, 0, dRect(PLATEAU, x, z)));
  h += (YC - YH) * lisse(0.5, 0, dRect(CLOITRE, x, z));
  // la tranchée de l'escalier : le sol sous les marches
  if (x < 0) {
    const dE = dRect([X_PIED, 0, -DEMI - 0.4, DEMI + 0.4], x, z);
    if (dE < 1.2) h = melange(h, Math.max(0, hEscalier(x) - 0.3), lisse(1.2, 0, dE));
  }
  return Math.max(0, h);
}
/** Les hauteurs autour de Matsuyama, au loin : au nord, à l'est, au sud ; rien à l'ouest (la ville, jusqu'à la mer). */
function lointain(x, z) {
  if (DOUX) return lointainDoux(x, z);
  const d = Math.hypot(x - 60, z);
  if (d < 420) return 0;
  return lisse(420, 820, d) * lisse(-260, 240, x) * (60 + 90 * bruitDoux(x, z, 260) + 40 * bruitDoux(x + 50, z - 30, 90));
}
// (le style doux : ce qu'on voit d'en haut, plus près qu'en vrai — au sud-ouest, la colline Katsuyama (勝山) et le château de Matsuyama ; à l'ouest, la mer Intérieure et ses îles)
const CHATEAU = { x: -470, z: 66, h: 50 }, RIVAGE = -660, ILES = [[-1080, -112, 120, 74], [-1190, 30, 100, 40], [-1130, 215, 130, 50], [-1200, -330, 150, 56]];
const rivage = (z) => RIVAGE + 40 * (bruitDoux(3, z, 130) - 0.5) - 0.05 * Math.abs(z);
function lointainDoux(x, z) {
  const d = Math.hypot(x - 60, z), n = bruitDoux(x, z, 260), n2 = bruitDoux(x + 50, z - 30, 90);
  let h = d < 420 ? 0 : lisse(420, 820, d) * lisse(-260, 240, x) * (60 + 90 * n + 40 * n2);
  // (au nord et au sud, des collines plus loin que la ville : la plaine s'ouvre vers la mer)
  if (x > -900) h = Math.max(h, lisse(430, 800, -z) * (50 + 80 * n) * lisse(-760, -480, x), lisse(560, 980, z) * (60 + 90 * n) * lisse(-760, -400, x));
  const c = Math.hypot((x - CHATEAU.x) * 1.15, (z - CHATEAU.z) * 0.8) * (1 + 0.24 * (n2 - 0.5));
  if (c < 104) h = Math.max(h, CHATEAU.h * lisse(104, 16, c));
  if (x < -1000) for (const [xi, zi, r, hi] of ILES) { const e = Math.hypot(x - xi, (z - zi) * 0.72) / r; if (e < 1) h = Math.max(h, hi * (1 - e) ** 1.25 * (0.86 + 0.28 * n2)); }
  // (la mer monte un peu vers le large : à cette échelle, on ne la verrait que d'un trait)
  if (x < RIVAGE) h = Math.max(h, (RIVAGE - x) * 0.011);
  return h;
}
function terrain(x, z) {
  if (x > X_PIED - 1 && x < 302 && Math.abs(z) < 121) return colline(x, z);
  return lointain(x, z);
}
const ETENDUE = { x0: -1300, x1: 1300, z0: -1200, z1: 1200, pas: 8, fin: { x0: -100, x1: 66, z0: -30, z1: 30, pas: 1 } };
// (le style doux : le sol du loin en cases de 16 m au lieu de 8, les bords de la grille fine tombent sur les leurs ; et les cases fines là seulement où le sol plie. Ce que ça rend, ce sont
// les arbres, le sous-bois et la ville qui le dépensent)
const ETENDUE_DOUCE = { x0: -1300, x1: 1308, z0: -1200, z1: 1200, pas: 16, fin: { x0: -100, x1: 60, z0: -32, z1: 32, pas: 1 } };
/** Des cases fines là où le sol plie : la tranchée de l'escalier, le bord de la cour, le soubassement du cloître. */
const solDetaille = (x0, z0, x1, z1) => {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (DOUX) return (cx > X_PIED - 1.5 && cx < 1 && Math.abs(Math.abs(cz) - 4.4) < 1.2) || Math.abs(dRect(CLOITRE, cx, cz)) < 1;
  return cx > X_PIED - 3 && cx < 58 && Math.abs(cz) < 22;
};

// ---------------------------------------------------------------- Le sol, sa couleur
/** Le sol (sa couleur et sa matière, textures.js) en x, z, à la hauteur h. */
function aspectSol(P, x, z, h) {
  const b = bruitDoux(x, z, 5), b2 = bruitDoux(x + 9, z + 4, 1.6);
  if (DOUX) { const c = solDoux(x, z, h, b, b2); if (c) return c; }
  // le cloître : ses galeries dallées, le dallage du milieu ; ses deux cours de gravier clair
  if (dans(CLOITRE, x, z, 0.3)) {
    if (dans(COURS, x, z, -0.15) && !dans(DALLES, x, z, 0.15)) return [b2 > 0.5 ? P.gravier : P.gravierFonce, M.sable];
    return [b2 > 0.5 ? '#cfc9bc' : '#c7c1b3', M.dalles];
  }
  // la cour : la terre battue claire ; l'allée de dalles de l'escalier à la porte
  if (dans(PLATEAU, x, z, 1)) {
    if (x < 13.4 && Math.abs(z) < 1.9) return [b2 > 0.5 ? '#c9c3b6' : '#c0baad', M.dalles];
    return [b2 > 0.5 ? '#d9ceb6' : '#d1c5ab', M.sable];
  }
  if (x > X_PIED - 0.5) {
    if (dans(ESCALIER, x, z, 0.5)) return ['#a9a394', M.pierre];
    if (h > 0.25) return [b > 0.55 ? '#6f8a4e' : '#62804a', M.sousBois];
  }
  // la rue de pierre, au pied (et son prolongement vers Dōgo Onsen), le renfoncement de l'étal
  if ((Math.abs(z) < 4.7 && x < X_PIED + 0.5 && x > -152) || dans(RECOIN, x, z, 0.2)) return [b2 > 0.5 ? '#bdb8ac' : '#b5b0a4', M.dalles];
  // la ville autour ; au loin, les collines vertes
  if (h > 6) return [b > 0.5 ? '#6f9a58' : '#62904f', M.herbe];
  if (Math.hypot(x, z) > 380) return [b > 0.55 ? '#a9b0a4' : (b > 0.4 ? '#b9b6aa' : '#8fa87e'), M.route];
  return [b2 > 0.5 ? '#9c9c9e' : '#949496', M.route];
}

/** Le sol du style doux : la rue (la terre et la mousse des joints, sous ses dalles), le sous-bois. */
function solDoux(x, z, h, b, b2) {
  const az = Math.abs(z), g = hasard(Math.floor(x * 2), Math.floor(z * 2));
  if (x < X_PIED + 0.5 && x > X_PIED - 40 && (az < 4.75 || dans(RECOIN, x, z, 0.2) || dans(PLACETTE, x, z, 0.3))) {
    const bord = az > 3.3 ? lisse(3.3, 4.3, az) : 0;
    if (bord + 0.5 * b2 > 0.62) return [g > 0.5 ? '#7f9a4c' : '#6f8c44', M.mousse];
    return [b2 > 0.5 ? '#9a8c70' : '#8d8067', M.terre];
  }
  // (la cour : un gravier clair, balayé ; la mousse contre la clôture, autour du camphrier et au pied du cloître ; les galeries et les deux cours du cloître)
  if (dans(CLOITRE, x, z, 0.3)) return dans(COURS, x, z, -0.15) && !dans(DALLES, x, z, 0.15) ? [b2 > 0.5 ? '#e6dbc0' : '#ddd0b2', M.sable] : ['#8a7f6a', M.terre];
  if (dans(PLATEAU, x, z, 1) && x < 14.6) {
    if (x < 13.4 && az < 1.98) return ['#8f846c', M.terre];
    const m = Math.min(x + 0.4 - 0.55, 18.4 - z - 0.7, z + 10.5 - 0.6, 13.2 - x, Math.hypot(x - 9.3, z - 14.1) - 2.7) + (x < 1.7 && az < DEMI + 1.2 ? 2 : 0) + (z < -10 && x > 4.4 && x < 8.8 ? 2 : 0);
    if (m < 0.75 * b2 + 0.35 * (b - 0.5)) return [g > 0.5 ? '#7f9f48' : '#6e8f42', M.mousse];
    return [g > 0.6 ? '#ebe0c6' : g > 0.25 ? '#e2d5b8' : '#d8c9a9', M.sable];
  }
  // (la rue qui continue vers Dōgo, qu'on ne voit que de loin : des dalles chaudes)
  if (az < 4.7 && x <= X_PIED - 40 && x > -152) return [g > 0.66 ? '#cdbfa3' : g > 0.33 ? '#bfb196' : '#b3a58b', M.dalles];
  if (x > X_PIED - 0.5 && x < 62 && h > 0.25 && !dans(ESCALIER, x, z, 0.5)) {
    if (b2 > 0.56) return [b > 0.5 ? '#7f9f48' : '#6e8f42', M.mousse];
    return [b > 0.6 ? '#8a7a4c' : b > 0.42 ? '#7a7a44' : '#6f7f42', M.sousBois];
  }
  // (au loin : la mer, les îles et les collines boisées, la plaine entre les toits)
  if (x < rivage(z) && h < (RIVAGE - x) * 0.011 + 1.2) return [bruitDoux(x * 0.25, z, 40) > 0.52 ? '#8fc2dd' : '#79b0d4', 0];
  if (h > 5 && (x < X_PIED - 2 || Math.abs(z) > 125 || x > 310)) return [b > 0.5 ? '#6f9f56' : '#5f8f4c', M.sousBois];
  if (x < X_PIED - 2 || Math.abs(z) > 121) return [b > 0.6 ? '#a9ab84' : b > 0.4 ? '#b8ae93' : '#8fa56a', M.route];
  return null;
}

/** Ce que le carnet et le menu savent du lieu, sans le construire. */
export const infos = {
  id: 'isaniwa', carte: 'isaniwa-jinja', video: '7682821897662352662',
  nom: { en: 'Isaniwa Shrine', fr: 'Isaniwa-jinja', ja: '伊佐爾波神社' }, nomCourt: { en: 'Isaniwa', fr: 'Isaniwa' }, nomJa: '伊佐爾波神社',
  tampons: [
    { id: 'ishidan', motif: 'ishidan', ja: '百三十五段', encre: '#8a6a3a' },
    { id: 'temizu', motif: 'hishaku', ja: '手水舎', encre: '#2f6a8a', forme: 'carre' },
    { id: 'romon', motif: 'romon', ja: '楼門', encre: '#c8452e' },
    { id: 'sanpai', motif: 'hachiman', ja: '八幡造', encre: '#5a3a8a', forme: 'carre' },
    { id: 'sangaku', motif: 'sangaku', ja: '算額', encre: '#3a7a5a' },
  ],
  // (le rôle du compagnon, role.js : ici, un sumo des compagnons)
  role: { jeu: 'sumo', talents: ['kon', 'gao', 'fuwa'] },
  get textes() { return TEXTES; },
};

/** La nuit : les fenêtres de papier et les lanternes s'allument. */
export const sortesNuit = (P) => ({ [P.shoji]: 'lumiere', [P.shojiCadre]: 'treillis' });

export function construire(ctx) {
  const { THREE, atelier, P } = ctx;
  const objets = [], bancs = [], lumieres = [], animes = [], etiquettes = [];
  const DX = !!ctx.perso?.doux;   // (la V4, 2026-12-26 : ce qui n'existe que dans le style doux ; les visiteurs, à l'encre, gardent le lieu d'avant)
  const fontaine = DX && FONTAINES ? FONTAINES(THREE) : null; // (ses fontaines sculptées et leur eau : fontaines.js)
  DOUX = DX;
  const D = DX ? outilsDoux(THREE, SCULPTURES) : null;
  const ARBRE = { x: -76, z: 5.1, h: 14.6, large: 1.0, ry: 3.7 };   // (le style doux : le grand camphrier de la rue)
  const monde = creerMonde({ terrain, cadre: dansLeCadre, profond: null, pente: null });
  const poser = (fin, x, z, o = {}) => objets.push({ fin, x, z, y: o.y ?? terrain(x, z), ry: o.ry || 0, ombre: o.ombre !== false, trait: o.trait !== false, dedans: o.dedans, avant: o.avant, recoit: o.recoit });
  /** Un repère tourné : la pose (x, y, z, ry) d'une pièce donnée dans le repère d'un objet posé en x0, z0, tourné de ry0. */
  const repere = (x0, z0, ry0 = 0) => {
    const c = Math.cos(ry0), s = Math.sin(ry0);
    return (lx, y, lz, o = {}) => ({ ordre: 'YXZ', ...o, x: x0 + lx * c + lz * s, y, z: z0 - lx * s + lz * c, ry: ry0 + (o.ry || 0) });
  };
  /** Ce qui arrête autour d'un rectangle dessiné (cx, cz, demi-longueurs hx, hz) : quatre murs minces, 27 cm autour. */
  const murRect = (cx, cz, hx, hz, marge = 0.27, bas, haut) => {
    const X = hx + marge - 0.1, Z = hz + marge - 0.1;
    monde.mur(cx - X, cz - Z, cx + X, cz - Z, 0.1, bas, haut); monde.mur(cx - X, cz + Z, cx + X, cz + Z, 0.1, bas, haut);
    monde.mur(cx - X, cz - Z, cx - X, cz + Z, 0.1, bas, haut); monde.mur(cx + X, cz - Z, cx + X, cz + Z, 0.1, bas, haut);
    // (et le dedans, plein : sans lui, le rectangle est creux, et le contrôle des pieds y « entre » depuis une action toute proche)
    if (X >= Z) monde.mur(cx - X + Z, cz, cx + X - Z, cz, Z - 0.02, bas, haut); else monde.mur(cx, cz - Z + X, cx, cz + Z - X, X - 0.02, bas, haut);
  };
  // le décor en morceaux (un objet chacun : hors de l'écran, ils ne se dessinent pas)
  const morceaux = new Map();
  const morceau = (x, z, taille = 40) => {
    const k = `${taille}:${Math.floor(x / taille)},${Math.floor(z / taille)}`;
    if (!morceaux.has(k)) morceaux.set(k, atelier());
    return morceaux.get(k);
  };
  // (le style doux : le loin ne porte pas d'ombre, un dessin de moins pour chacun de ses morceaux)
  const finirDecor = () => { for (const [q, a] of morceaux) poser(a.fin(), 0, 0, { y: 0, ombre: !(DX && /^(120|240):/.test(q)) }); };
  /** Un écriteau (une étiquette peinte) : son texte, sa place, vers où il regarde. */
  const ecrire = (texte, x, y, z, ry, l, h, o = {}) => etiquettes.push({ texte, x, y, z, ry, l, h, fond: o.fond ?? '#f4ecd8', encre: o.encre ?? '#2f2c30', sous: o.sous, vertical: o.vertical, pixels: o.pixels });
  /** Un objet à part (qu'on montre, qu'on cache, qu'on fait bouger) : ce qu'un atelier a fait, posé en x, y, z. */
  const aPart = (a, x, y, z) => { const m = ctx.maillage(a.fin(0, false)); m.position.set(x, y, z); return m; };

  // ---------------------------------------------------------------- Les couleurs
  // le vermillon des poteaux et des poutres, le plâtre blanc, les barreaux verts des fenêtres, les tuiles grises de la porte et du
  // cloître, l'écorce de cyprès brune des toits du sanctuaire, l'or des ferrures ; le violet et le blanc des rideaux au blason
  const VERMILLON = P.vermillon, VERMILLON_F = P.vermillonFonce, PLATRE = P.platre, TUILE = P.tuileShiro, TUILE2 = P.tuileShiroClaire, TUILE_B = '#565b62';
  const VERT = '#3f7a62', VERT_F = '#2f5f4c', OR = '#e2b546', NOIR = '#2f2c30', FONTE = '#26282c', BLANC = '#f6f3ea', VIOLET = '#5a3a8a';
  const PIERRE = P.pierre, PIERRE_F = P.pierreFonce, GRANIT = '#d6d2c8', GRANIT_F = '#bdb9af', MOUSSE = '#7a8a5a';
  /** Une lanterne de pierre du talus de l'escalier, haute de h, sur une pierre à six pans qui descend dans la pente (le dessus à 20 cm du sol y). */
  const lanterneDeTalus = (a, x, y, z, h) => LAMPES.lanternePierre(a.cylindre(0.43, 0.5, 0.95, 6, PIERRE_F, { x, y: y - 0.275, z }), x, y + 0.2, z, h, { mousse: 0.5 });
  const ECORCE = '#6f5a48', ECORCE2 = '#665240', ECORCE_B = '#4a3a2e', BOIS_BRUT = P.bois, BOIS_SOMBRE = P.boisFonce, FER = '#8a8d92';
  const CREPIS = ['#e9e2d2', '#d8cfbd', '#cdbfa8', '#e2d6c2', '#bfb4a2', '#d6d9d6', '#c9a98a'];
  const VERTS = ['#4f8a4a', '#5a9a52', '#467f46'];
  const CREPIS_DOUX = ['#ece4d0', '#efe6d0', '#e4d8b8', '#eee3c6', '#d9c4a0', '#f3eee2', '#c9a98a']; // (le style doux : des crépis de paille et d'ocre clair, ceux de Dōgo)
  const communs = { THREE, P, hasard, doux: !!ctx.perso?.doux, PLATRE, TUILE, TUILE2, TUILE_B, VERT_GRIS: OR, OR, PIERRE, PIERRE_F, GRANIT, GRANIT_F, NOIR, FONTE, BLANC, CREPIS, VERTS, monde, lumieres, repere };
  // (le sanctuaire : son bois est vermillon, son cuivre vert-de-gris ; la ville : son bois est brun sombre)
  const o = { ...communs, BOIS: VERMILLON, BOIS_C: VERMILLON_F, BOIS_CLAIR: BOIS_BRUT, CUIVRE: '#5f9a84', CUIVRE2: '#6aa890', CUIVRE_F: '#3f6f5e', VERMILLON, VERMILLON_F };
  const oVille = { ...communs, BOIS: P.boisNoir, BOIS_C: P.boisFonce, BOIS_CLAIR: BOIS_BRUT };

  // ================================================================ LA VILLE, AU PIED : la rue de pierre 伊佐爾波坂 et ses façades
  // (chacune : son emprise [x0, x1, z0, z1], sa hauteur, sa graine, la face qui porte les fenêtres ; un bloc pour la caméra, sauf au loin)
  const facades = (liste) => {
    for (const [x0, x1, z0, z1, h, graine, vers, plein] of liste) {
      immeuble({ ...oVille, bains: DX, CREPIS: DX ? CREPIS_DOUX : CREPIS, voisins: liste }, morceau((x0 + x1) / 2, (z0 + z1) / 2), x0, x1, z0, z1, h, graine, vers, plein === false);
      if (plein !== false) monde.bloc(x0, x1, z0, z1, -1, h + 3);
    }
  };
  // la rue où l'on marche : au nord (et le renfoncement de l'étal de Sumi, entre deux maisons, une troisième au fond), au sud
  // (le style doux : des maisons basses à toits de tuiles, d'où la forêt dépasse ; au sud, un grand camphrier entre deux d'entre elles)
  if (DX) facades([
    [-96.5, -86, -17, -4.8, 6.6, 41, 's'], [-85.6, -76.8, -18, -4.8, 6.3, 42, 's'], [-78.4, -67.6, -22, -9.5, 6.8, 43, 's'], [-69.2, -60.2, -14, -4.8, 6.3, 44, 's'],
    [-96.5, -88.4, 4.8, 15, 6.6, 45, 'n'], [-88, -78.8, 4.8, 16, 6.3, 46, 'n'], [-73.2, -66.8, 4.8, 15, 6.4, 40, 'n'], [-66.4, -60.2, 4.8, 13, 6.2, 47, 'n'],
  ]); else facades([
    [-96.5, -86, -17, -4.8, 9.4, 41, 's'], [-85.6, -76.8, -18, -4.8, 8.2, 42, 's'], [-78.4, -67.6, -22, -9.5, 10.6, 43, 's'], [-69.2, -59.6, -16, -4.8, 9, 44, 's'],
    [-96.5, -84.5, 4.8, 16, 10.2, 45, 'n'], [-84.1, -72, 4.8, 17, 8.6, 46, 'n'], [-71.6, -59.6, 4.8, 15, 9.6, 47, 'n'],
  ]);
  // (la rue continue vers l'ouest, jusqu'à la place Hōjōen de Dōgo Onsen : on n'y va pas à pied, le pousse-pousse y mène)
  facades([
    [-110, -96.9, -16, -4.8, 8.8, 48, 's', false], [-124, -110.4, -17, -4.8, 10.4, 49, 's', false], [-138, -124.4, -15, -4.8, 9, 50, 's', false], [-151, -138.4, -16, -4.8, 11, 51, 's', false],
    [-109, -96.9, 4.8, 15, 9.6, 52, 'n', false], [-123, -109.4, 4.8, 17, 8.4, 53, 'n', false], [-137, -123.4, 4.8, 16, 10.8, 54, 'n', false], [-151, -137.4, 4.8, 15, 9.2, 55, 'n', false],
    [-168, -152, -14, 14, 10.5, 56, 'e', false],
  ]);
  // la ville, plus loin : des toits jusqu'à l'horizon, vus du haut de l'escalier (pas de fenêtres : on n'y va pas)
  if (DX) villeDouce(); else {
    const toit = (i, x, z) => {
      const l = 9 + hasard(i, 3.3) * 12, p = 8 + hasard(i, 4.4) * 10, h = 5.5 + hasard(i, 5.5) * 7, a = morceau(x, z, 120), mur = CREPIS[i % CREPIS.length];
      a.boite(l, h, p, mur, { x, y: h / 2, z, nuance: 0.02 });
      if (i % 3) a.toitJapon(l + 1.2, p + 1.2, 2.2, 0.35, { x, y: h + 0.3, z, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 8, releve: 0.08, epaisseur: 0.07, murs: { l: l / 2, p: p / 2, y: -0.3, c: mur }, chevrons: false });
      else a.boite(l + 0.3, 0.5, p + 0.3, '#b9b4a8', { x, y: h + 0.25, z, nuance: 0.02 });
    };
    for (let i = 0; i < 150; i++) {
      const x = -470 + hasard(i, 1.1) * 395, z = -250 + hasard(i, 2.2) * 500;
      if (Math.abs(z) < 30 && x > -182) continue;      // (la rue et ses façades)
      toit(i, x, z);
    }
    // (de part et d'autre de la colline, au nord et au sud)
    for (let i = 150; i < 200; i++) {
      const x = -60 + hasard(i, 1.1) * 230, z = (i % 2 ? 1 : -1) * (134 + hasard(i, 2.2) * 110);
      toit(i, x, z);
    }
  }
  /**
   * La ville du style doux, vue d'en haut : des centaines de petits toits à deux pentes, rangés le long de ses rues, tous tournés à peu près pareil, des arbres entre eux, quelques
   * hôtels ; la colline du château et son donjon ; au bout, la mer. Chaque maison : ses murs, son toit, une douzaine de triangles.
   */
  function villeDouce() {
    const TOITS = [['#5f6873', '#8b949c'], ['#6b7078', '#9a9ea2'], ['#7a5a4a', '#a88268'], ['#59646c', '#7f8d94'], ['#6a5c54', '#94857a']], MURS = ['#f1e6cf', '#e6d5b6', '#f6efe0', '#dcc6a2', '#e9dccb'];
    const maison = (a, x, z, l, p, h, ry, g, pres) => {
      if (a.muet) return;
      const c = Math.cos(ry), s = Math.sin(ry), w = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c], pos = [], cs = [], L = l / 2, Q = p / 2, hf = h + p * 0.32, d = 0.7;
      const quad = (A, B, C2, E, c1, c2 = c1) => { pos.push(...A, ...B, ...C2, ...A, ...C2, ...E); cs.push(c1, c1, c2, c1, c2, c2); };
      const mur = MURS[Math.floor(hasard(g, 3.1) * 5)], mur2 = '#cdb99a', [t1, t2] = TOITS[Math.floor(hasard(g, 4.3) * 5)];
      // (le toit le long de u ; quatre murs, deux pignons ; les pans débordent)
      for (const e of [1, -1]) {
        quad(w(-L * e, 0, Q * e), w(L * e, 0, Q * e), w(L * e, h, Q * e), w(-L * e, h, Q * e), e > 0 ? mur : mur2, mur);
        const A = w(L * e, 0, Q * e), B = w(L * e, 0, -Q * e); quad(A, B, w(L * e, h, -Q * e), w(L * e, h, Q * e), mur, mur); pos.push(...w(L * e, h, Q * e), ...w(L * e, h, -Q * e), ...w(L * e, hf, 0)); cs.push(mur, mur, mur);
        quad(w((-L - d) * e, h - 0.3, (Q + d) * e), w((L + d) * e, h - 0.3, (Q + d) * e), w((L + d) * e, hf + 0.2, 0), w((-L - d) * e, hf + 0.2, 0), t1, t2);
        if (pres) for (let i = 0, n = Math.floor(l / 3); i < n; i++) for (const y of h > 5 ? [1.6, 4.3] : [1.6]) { const u = (i - (n - 1) / 2) * 2.9 * e; quad(w(u - 0.8 * e, y - 0.6, (Q + 0.04) * e), w(u + 0.8 * e, y - 0.6, (Q + 0.04) * e), w(u + 0.8 * e, y + 0.6, (Q + 0.04) * e), w(u - 0.8 * e, y + 0.6, (Q + 0.04) * e), '#5a4a3c', '#6f5c4a'); }
      }
      a.piece(D.geo(pos), '#f2ead6', { parSommet: (px, py, pz, k) => [cs[k], cs[k], 0], nuance: 0, trait: false });
      // (du côté du sanctuaire, une ou deux fenêtres de papier, parfois éteintes : la nuit, la ville s'allume)
      if (hasard(g, 9.9) > 0.2) {
        const cote = Math.abs(c) > 0.7, r = pres ? 0.62 : 0.95, D2 = (cote ? L : Q) + 0.07, n = !cote && l > 9 ? 2 : 1, o = [];
        for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * l * 0.42 + (hasard(g, 12) - 0.5), y = h - (cote ? 0.5 : 1.35), e = cote ? (u, v) => w(D2, v, -u) : (u, v) => w(u, v, D2); o.push(...e(q - r, y - 0.6), ...e(q + r, y - 0.6), ...e(q + r, y + 0.6), ...e(q - r, y - 0.6), ...e(q + r, y + 0.6), ...e(q - r, y + 0.6)); }
        a.piece(D.geo(o), P.shoji, { nuance: 0, trait: false });
      }
    };
    const bouquet = (a, x, z, r, y = 0) => { const v = ['#5f8f42', '#6f9f4c', '#4f7f3e', '#7fa850'][Math.floor(hasard(x, z) * 4)]; a.boule(r, v, { x, y: y + r * 0.55, z, sy: 0.85, ry: x, sorte: 'persistant', graine: 0.5, trait: false }, 0).boule(r * 0.7, v, { x: x + r * 0.8, y: y + r * 0.4, z: z + r * 0.5, ry: z, sorte: 'persistant', graine: 0.5, trait: false }, 0); };
    let g = 0;
    // ---- le quartier de Dōgo, derrière les façades de la rue
    for (let x = -72; x > -166; x -= 15.5) for (let z = -112; z <= 112; z += 14) {
      g++;
      if (Math.abs(z) < (x > -84 ? 32 : 25)) continue;
      const xx = x + (hasard(g, 1.1) - 0.5) * 4, zz = z + (hasard(g, 2.2) - 0.5) * 3;
      if (hasard(g, 6.6) > 0.8) morceau(xx, zz, 120).arbreTouffu(xx, zz, 7 + 4 * hasard(g, 7.1), ['#5f9440', '#74a84c'], { y: -0.1, loin: true, sorte: 'persistant', graine: 0.5 });
      else maison(morceau(xx, zz, 120), xx, zz, 8 + 4.5 * hasard(g, 3.3), 7 + 2.5 * hasard(g, 4.4), 3.4 + 3 * Math.round(hasard(g, 5.5)), (hasard(g, 8.8) > 0.5 ? 0 : PI / 2) + 0.04, g, true);
    }
    // ---- la plaine, jusqu'à la mer : ses toits de plus en plus serrés à l'œil
    for (let d = 176; d < 660; d += 15 + d * 0.018) for (let z = -(50 + d * 0.72); z < 50 + d * 0.72; z += 15 + d * 0.014) {
      g++;
      const x = -d + (hasard(g, 1.1) - 0.5) * 7, zz = z + (hasard(g, 2.2) - 0.5) * 6;
      if (x < rivage(zz) + 14 || terrain(x, zz) > 0.8) continue;
      const t = hasard(g, 6.6), a = morceau(x, zz, 240);
      if (t > 0.8) bouquet(a, x, zz, 5 + 4 * hasard(g, 7.1));
      else if (t > 0.775 && Math.abs(zz) > 34) { const h = 14 + 13 * hasard(g, 5.5), l = 16 + 8 * hasard(g, 3.3); a.boite(l * 0.6, h, l, MURS[g % 5], { x, y: h / 2, z: zz, nuance: 0, trait: false }); for (let y = 3; y < h - 1; y += 3) a.boite(l * 0.6 + 0.3, 1.1, l * 0.9, '#8f9aa4', { x, y, z: zz, nuance: 0, trait: false }); a.boite(l * 0.6 + 0.6, 0.6, l + 0.6, '#b9ab98', { x, y: h, z: zz, nuance: 0, trait: false }); { const o = [], X = x + l * 0.3 + 0.22; for (let y = 3; y < h - 1; y += 3) for (let i = -2; i <= 2; i++) if (hasard(g + y, i) > 0.5) { const z1 = zz + i * l * 0.17 + 0.9, z2 = z1 - 1.8; o.push(X, y - 0.5, z1, X, y - 0.5, z2, X, y + 0.5, z2, X, y - 0.5, z1, X, y + 0.5, z2, X, y + 0.5, z1); } a.piece(D.geo(o), P.shoji, { nuance: 0, trait: false }); } }
      else maison(a, x, zz, 10 + 6 * hasard(g, 3.3) + d * 0.004, 8 + 3 * hasard(g, 4.4), 3.6 + 3 * Math.round(hasard(g, 5.5)), (hasard(g, 8.8) > 0.4 ? 0 : PI / 2) + 0.12 * Math.sin(zz / 90), g, false);
    }
    // ---- les lampadaires de ses rues : un mât, sa lampe ; de jour, on ne les remarque pas
    for (let i = 0; i < 90; i++) {
      const d = 150 + 430 * Math.pow(hasard(i, 1.9), 0.8), x = -d, z = (hasard(i, 3.7) - 0.5) * (90 + d * 1.25); if (terrain(x, z) > 0.8) continue;
      morceau(x, z, 240).boite(0.22, 9, 0.22, '#6a625a', { x, y: 4.5, z, nuance: 0, trait: false }).boite(0.8, 0.7, 0.8, P.shoji, { x, y: 9.3, z, nuance: 0, trait: false });
    }
    // ---- la colline du château (勝山) : sa forêt, ses murs blancs, son donjon à trois toits
    for (let i = 0; i < 130; i++) {
      const t = i * 2.4, r = 14 + 92 * Math.sqrt((i + 0.5) / 130), x = CHATEAU.x + (Math.cos(t) * r) / 1.15, z = CHATEAU.z + (Math.sin(t) * r) / 0.8;
      if (r > 22 || Math.cos(t) < 0) bouquet(morceau(x, z, 240), x, z, 6.5 + 3 * hasard(i, 2.7), terrain(x, z) - 1.5);
    }
    {
      const a = morceau(CHATEAU.x, CHATEAU.z, 240), { x, z } = CHATEAU, y = CHATEAU.h - 1, q = PI / 4, R2 = Math.SQRT1_2, BLC = '#f6f1e4', SOMBRE = '#4a4440', T1 = '#5a636d';
      const bloc = (dx, dz, l, h, p, y0, c) => a.boite(p, h, l, c, { x: x + dx, y: y + y0 + h / 2, z: z + dz, nuance: 0, trait: false });
      const toit = (dx, dz, l, p, h, y0, f = 0.45) => a.cylindre(f * R2, R2, 1, 4, T1, { x: x + dx, y: y + y0 + h / 2, z: z + dz, ry: 0, sx: p, sy: h, sz: l, nuance: 0, trait: false, deformer: (px, py, pz) => { const c = Math.cos(q), s = Math.sin(q); return [px * c + pz * s, py, -px * s + pz * c]; } });
      // (les murs de pierre et les longs murs blancs)
      a.cylindre(0.92 * R2, 1.08 * R2, 1, 4, '#a39a86', { x, y: y + 2, z, sx: 34, sy: 10, sz: 62, nuance: 0, trait: false, deformer: (px, py, pz) => { const c = Math.cos(q), s = Math.sin(q); return [px * c + pz * s, py, -px * s + pz * c]; } });
      bloc(14, 0, 54, 4, 2.4, 7, BLC); toit(14, 0, 56, 4.4, 1.8, 11, 0.4);
      for (const s of [-1, 1]) { bloc(12, s * 25, 8, 7, 7, 7, BLC); toit(12, s * 25, 10.5, 9.5, 3, 14, 0.35); }
      // (le donjon : du bois sombre en bas, du plâtre blanc, trois toits)
      bloc(0, 5, 19, 6, 15, 7, SOMBRE); bloc(0, 5, 19.2, 3, 15.2, 13, BLC); toit(0, 5, 25, 21, 3.4, 16, 0.62);
      bloc(0, 5, 14, 4.5, 11, 18.5, BLC); toit(0, 5, 20, 17, 3, 23, 0.55);
      bloc(0, 5, 9.5, 4.5, 7.5, 25, BLC); toit(0, 5, 15, 12.5, 4.6, 29.5, 0.16);
      bloc(-2, -13, 9, 7, 8, 7, SOMBRE); bloc(-2, -13, 9.2, 3, 8.2, 14, BLC); toit(-2, -13, 13, 11.5, 3.6, 17, 0.3);
    }
  }
  /** Des bornes de pierre reliées par une chaîne : le bout d'une rue où l'on ne va pas. */
  const bornes = (x0, z0, x1, z1) => {
    const a = morceau((x0 + x1) / 2, (z0 + z1) / 2), l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(l / 1.6));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
      a.cylindre(0.11, 0.13, 0.78, 8, GRANIT_F, { x, y: 0.39, z }).boule(0.13, GRANIT_F, { x, y: 0.8, z, sy: 0.6 }, 1);
      if (i < n) {
        const xb = x0 + ((x1 - x0) * (i + 1)) / n, zb = z0 + ((z1 - z0) * (i + 1)) / n;
        a.tube([[x, 0.66, z], [(x + xb) / 2, 0.5, (z + zb) / 2], [xb, 0.66, zb]], 0.02, FONTE, { cotes: 5, pas: 8, trait: false });
      }
    }
  };
  bornes(-96.3, -4.5, -96.3, 4.5);

  // ---- le pousse-pousse (人力車) et son tireur, au bout de la rue : il ramène à la place Hōjōen de Dōgo Onsen
  // (le style doux : à l'ombre du grand arbre, prêt à repartir vers Dōgo ; on le voit en arrivant)
  const POUSSE = DX ? { x: -69.6, z: 3.25, cap: -PI / 2 } : { x: -92.2, z: -2.5, cap: PI / 2 };
  {
    const a = morceau(POUSSE.x, POUSSE.z);
    poussePousse({ ...oVille, a }, POUSSE.x, POUSSE.z, POUSSE.cap);
    monde.cercle(POUSSE.x, POUSSE.z, 0.95);
    { const R = repere(POUSSE.x, POUSSE.z, POUSSE.cap), p0 = R(0, 0, 0.9), p1 = R(0, 0, 1.7); monde.mur(p0.x, p0.z, p1.x, p1.z, 0.52); }
  }
  // ---- la rue : deux réverbères, un banc au pied de l'escalier, le poteau « 伊佐爾波坂 », des pots de fleurs devant les maisons
  {
    const a = morceau(-80, 0);
    for (const [xl, zl] of [[-88, 4.1], [-66, -4.1]]) {
      if (LAMPES) LAMPES.lampadaireRetro(a, xl, 0, zl); // (le style doux, 2026-12-27 : d'un seul tenant, sa lanterne de verre à six pans)
      else a.cylindre(0.05, 0.08, 3.1, 8, FONTE, { x: xl, y: 1.55, z: zl }).cylindre(0.13, 0.16, 0.3, 8, FONTE, { x: xl, y: 0.15, z: zl }).boite(0.3, 0.42, 0.3, '#fff0c8', { x: xl, y: 3.3, z: zl, trait: false, sorte: 'lampe' });
      if (!LAMPES) a.cylindre(0.02, 0.26, 0.2, 4, FONTE, { x: xl, y: 3.62, z: zl, ry: PI / 4 }).boite(0.36, 0.04, 0.36, FONTE, { x: xl, y: 3.08, z: zl, trait: false });
      lumieres.push({ x: xl, y: LAMPES ? 3.12 : 3.3, z: zl, halo: 0.4, sol: 0, r: 6.5, c: '#ffd9a0' });
      monde.cercle(xl, zl, 0.25);
    }
    {
      // (le banc, contre la façade du sud : on y regarde l'escalier)
      const xb = -64.5, zb = 4.05;
      a.boite(1.8, 0.07, 0.44, BOIS_BRUT, { x: xb, y: 0.445, z: zb });
      for (const u of [-0.75, 0.75]) a.boite(0.1, 0.41, 0.36, FONTE, { x: xb + u, y: 0.205, z: zb });
      // (la grand-mère est assise du côté de l'ouest : on s'assoit sur la place libre, à côté d'elle ; devant elle, c'est à elle qu'on parle)
      bancs.push({ de: [xb + 0.25, zb], a: [xb + 0.8, zb], y: 0.48, cap: PI, vue: -1.77 });   // (adossé à la façade : la caméra de côté, à l'ouest, vers l'escalier ; derrière, elle se collait à la tête)
      monde.mur(xb - 0.9, zb, xb + 0.9, zb, 0.3);
    }
    // (le poteau de bois de la rue, à l'entrée : son nom)
    a.boite(0.2, 2.1, 0.2, BOIS_SOMBRE, { x: -94.6, y: 1.05, z: 3.9 }).boite(0.28, 0.08, 0.28, BOIS_SOMBRE, { x: -94.6, y: 2.14, z: 3.9 });
    ecrire('伊佐爾波坂', -94.6 + 0.105, 1.25, 3.9, PI / 2, 0.17, 1.2, { fond: P.boisFonce, encre: '#f4ecd8', vertical: true });
    monde.cercle(-94.6, 3.9, 0.4);
    for (const [xp, zp, c] of DX ? [] : [[-82.4, -4.25, '#d8344a'], [-80.9, -4.25, '#e8a03a'], [-78.2, 4.25, '#c86aa0'], [-62.4, -4.25, '#e8e0f0']]) {
      a.cylindre(0.2, 0.15, 0.3, 8, '#9a5a3c', { x: xp, y: 0.15, z: zp }).buisson(xp, 0.42, zp, 0.24, '#4f8a4a', { touffu: true }).boule(0.09, c, { x: xp + 0.08, y: 0.6, z: zp + 0.05, trait: false }, 0).boule(0.08, c, { x: xp - 0.1, y: 0.56, z: zp - 0.04, trait: false }, 0);
      monde.cercle(xp, zp, 0.42);
    }
  }

  // ================================================================ Le style doux (la V4, 2026-12-26) : le sol de la rue, le grand camphrier, ses bords fleuris
  if (DX) rueDouce();
  function rueDouce() {
    const Y = 0.058;
    // ---- le dallage : de grandes pierres usées au milieu, là où l'on passe ; une rangée de bordure de chaque côté ; au-delà, la terre, la mousse, les plantes
    const usure = (x, z) => 0.25 + 0.75 * Math.exp(-(((z - 0.3) / 1.7) ** 2));
    for (const [x0, x1] of [[-96.4, -78], [-78, X_PIED - 0.02]]) {
      const a = morceau((x0 + x1) / 2, 0);
      D.dallage(a, x0, x1, -3.25, 3.25, Y, { usure, tons: [['#b39c78', '#e2d0aa'], ['#a89070', '#d6c29c'], ['#bfa888', '#ecdcba'], ['#ae9484', '#dcc6b2'], ['#a89e88', '#d2c8b0']] });
      for (const s of [-1, 1]) D.dallage(a, x0, x1, s < 0 ? -3.55 : 3.27, s < 0 ? -3.27 : 3.55, Y + 0.012, { large: [0.28, 0.28], long: [0.7, 1.5], tons: [['#8f8674', '#b9ad95'], ['#877d6c', '#aca088']], saute: (x) => s > 0 && x > PLACETTE[0] - 0.2 && x < PLACETTE[1] + 0.2 });
      // (les bords : quelques pas de pierre devant les portes)
      D.dallage(a, x0, x1, -4.6, -3.62, Y - 0.01, { saute: (x, z) => hasard(Math.floor(x / 2.4), 3) > 0.42, tons: [['#8d8a72', '#b8ad90']], large: [0.42, 0.55], long: [0.5, 0.9] });
      D.dallage(a, x0, x1, 3.62, 4.6, Y - 0.01, { saute: (x, z) => hasard(Math.floor(x / 2.4), 8) > 0.42 || (x > PLACETTE[0] - 0.4 && x < PLACETTE[1] + 0.4), tons: [['#8d8a72', '#b8ad90']], large: [0.42, 0.55], long: [0.5, 0.9] });
    }
    // ---- au pied des façades : des plates-bandes de mousse, de fougères, d'azalées ; devant les portes, des pots
    for (const [x0, x1, s] of [[-95.1, -93.0, -1], [-84.8, -82.4, -1], [-80.6, -77.3, -1], [-68.4, -66.9, -1], [-65.0, -61.2, -1], [-91.6, -89.2, 1], [-87.2, -84.4, 1], [-82.4, -79.7, 1], [-63.2, -62.0, 1]]) {
      const xm = (x0 + x1) / 2, a = morceau(xm, 0), z = s * 4.42, h = D.massif(a, xm, 0, z, (x1 - x0) / 2, 0.36, { e: 5, onde: 0.2, haut: 0.1, n: 18, lb: 0.12, hb: 0.16 });
      monde.mur(x0, z, x1, z, 0.44);
      for (let x = x0 + 0.4, j = 0; x < x1 - 0.2; x += 0.52, j++) {
        const t = hasard(x * 1.9, s), y = h(x, z) - 0.02, zz = z + (hasard(j, x) - 0.5) * 0.12;
        if (t < 0.42) D.fougere(a, x, y, zz, 0.46, 8); else if (t < 0.8) D.coussin(a, x, y, zz, 0.32, { fleurs: t < 0.55 ? ['#e8567e', '#f28aa6'] : t < 0.68 ? ['#ffffff', '#f6eef0'] : ['#b06ac0', '#c890d4'], n: 14, rf: 0.055 }); else D.lames(a, x, y, zz, 0.55, 14, 1.2);
      }
    }
    // ---- des feuilles du camphrier tombées sur la pierre, plus serrées sous l'arbre et contre les bords
    {
      const pts = [];
      for (let j = 0; j < 210; j++) { const c = hasard(j, 1.7), x = j % 3 ? ARBRE.x + (hasard(j, 2.3) - 0.35) * 17 : -92 + 33 * hasard(j, 4.1), z = j % 3 ? 3.4 - 6.4 * c * c : (j % 2 ? 1 : -1) * (3.5 - 1.2 * c * c); if (!dans(PLACETTE, x, z, 0.1)) pts.push([x, Y + 0.004, z]); }
      D.feuilles(morceau(-76, 5), pts, ['#b5542e', '#d08a3a', '#8f9a3a', '#c8702e', '#6f8f3a']);
    }
    // ---- le grand camphrier, dans son massif de mousse entre deux maisons ; ses branches passent au-dessus de la rue
    {
      const a = morceau(-76, 5), [x0, x1, z0, z1] = PLACETTE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const h = D.massif(a, cx, 0, cz, (x1 - x0) / 2, (z1 - z0) / 2, { e: 4, onde: 0.3, haut: 0.3, monde });
      a.arbreTouffu(ARBRE.x, ARBRE.z, ARBRE.h, ['#4f8a3a', '#6aa544', '#7fb54e', '#3f7a38'], { y: 0.2, essence: 'rond', large: ARBRE.large, ry: ARBRE.ry, sorte: 'persistant', graine: 0.5, tronc: '#7a5f49' });
      monde.cercle(ARBRE.x, ARBRE.z, 0.9); monde.cercle(-73.8, 4.1, 0.3);
      for (const [x, z, l] of [[-77.9, 4.3, 0.75], [-74.3, 4.35, 0.7], [-77.6, 6.6, 0.8], [-74.6, 6.4, 0.7]]) D.fougere(a, x, h(x, z), z, l, 9);
      for (const [x, z, q] of [[-78, 5.4, 0.42], [-74, 5.3, 0.36]]) D.pierre(a, 'dresse', x, h(x, z) - 0.05, z, q, { mousse: 0.6 });
    }
  }

  // ================================================================ L'ESCALIER : 135 marches de pierre, en trois volées ; sa rampe de fer au milieu
  // Les marches sont de pierre brute, larges de 7 m ; deux bordures de pierre ; au pied, deux piliers gravés et une grosse pierre.
  const RATELIERS = [];   // (les râteliers de lanternes des paliers : [x, z, y])
  {
    const a = atelier(), MARCHE = '#b9b4a8', MARCHE2 = '#aea99d', ang = Math.atan2(CONTRE, GIRON), dh = N1 * CONTRE, L = Math.hypot(LV, dh);
    for (const [iv, v] of VOLEES.entries()) {
      if (DX) D.volee(a, v, N1, GIRON, CONTRE, DEMI);
      else for (let i = 0; i < N1; i++) a.boite(GIRON, 0.7, 2 * DEMI, (i + iv) % 2 ? MARCHE : MARCHE2, { x: v.x0 + (i + 0.5) * GIRON, y: v.h0 + (i + 1) * CONTRE - 0.35, z: 0, nuance: 0.035 });
      // (les deux bordures, en pente ; la rampe du milieu : ses poteaux à boule, sa main courante)
      if (DX) for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
        const f = (i + 0.5) / 10, t = hasard(i + iv * 10, s + 4), l = (L + 0.3) / 10 - 0.012, q = f - 0.5;
        const mou = (x, y, z) => { const haut = lisse(-0.02, 0.1, y - (v.h0 + dh * ((x - v.x0) / LV) + 0.6)); return Math.min(0.92, haut * lisse(0.42, 0.62, bruitDoux(x * 2, z * 9 + iv, 1.5) + 0.12 * t)); };
        a.piece(new THREE.BoxGeometry(l, 1.0, 0.4 + 0.02 * t, 5, 3, 2), PIERRE_F, { x: v.x0 + LV / 2 + q * (L + 0.3) * Math.cos(ang), y: v.h0 + dh / 2 + 0.2 + q * (L + 0.3) * Math.sin(ang), z: s * (DEMI + 0.2), rz: ang, nuance: 0, parSommet: (x, y, z) => { const m = mou(x, y, z); return m > 0.3 ? ['#a99f8b', '#6f8f42', m, 1] : [t > 0.5 ? '#a99f8b' : '#b6ab95', '#c9bea6', t * 0.8, 0.94 + 0.1 * t]; } });
      }
      else for (const s of [-1, 1]) a.boite(L + 0.3, 1.0, 0.4, PIERRE_F, { x: v.x0 + LV / 2, y: v.h0 + dh / 2 + 0.2, z: s * (DEMI + 0.2), rz: ang, nuance: 0.04 });
      a.baton([v.x0 + 0.6, v.h0 + 2 * CONTRE + 0.92, 0], [v.x0 + LV - 0.6, v.h0 + dh - CONTRE + 0.92, 0], 0.028, FER, 6);
      for (let j = 0; j < 6; j++) {
        const i = 1 + j * 8.4, x = v.x0 + (Math.floor(i) + 0.5) * GIRON, y = v.h0 + (Math.floor(i) + 1) * CONTRE;
        a.cylindre(0.035, 0.04, 1.0, 6, FER, { x, y: y + 0.5, z: 0 }).boule(0.07, FER, { x, y: y + 1.05, z: 0 }, 1);
      }
      monde.rampe(v.x0 - GIRON / 2, v.x0 + LV, -DEMI, DEMI, 'x', v.h0, v.h0 + dh, { sol: 'pierre', marches: { u0: v.x0, giron: GIRON, contre: CONTRE, n: N1, h0: v.h0 } });
      monde.mur(v.x0 + 0.5, 0, v.x0 + LV - 0.5, 0, 0.32);
      // (le palier d'après, sauf en haut : la cour)
      if (iv < 2) {
        const xp = v.x0 + LV, hp = v.h0 + dh, xm = xp + PALIER / 2;
        if (DX) { a.boite(PALIER, 0.6, 2 * DEMI, '#6a624f', { x: xm, y: hp - 0.32, z: 0, nuance: 0 }); D.dallage(a, xp, xp + PALIER + 0.02, -DEMI, DEMI, hp + 0.004, { usure: () => 0.6, large: [0.7, 0.9] }); }
        else a.boite(PALIER, 0.7, 2 * DEMI, MARCHE, { x: xm, y: hp - 0.35, z: 0, nuance: 0.03 });
        for (const s of [-1, 1]) a.boite(PALIER + 0.3, 1.0, 0.41, PIERRE_F, { x: xm, y: hp + 0.2, z: s * (DEMI + 0.2), nuance: 0.04 });
        monde.surface(xp, xp + PALIER, -DEMI, DEMI, hp, { sol: 'pierre' });
        for (const s of [-1, 1]) RATELIERS.push([xm, s * (DEMI + 1.35), hp, s]);
      }
    }
    for (const s of [-1, 1]) monde.mur(X_PIED - 0.2, s * (DEMI + 0.2), 0.2, s * (DEMI + 0.2), 0.47);
    // ---- au pied : deux piliers de pierre gravés (le nom du sanctuaire sur celui du nord), une grosse pierre, le muret au pied du talus
    for (const s of [-1, 1]) {
      const zp = s * 4.05;
      a.boite(0.5, 2.6, 0.5, GRANIT, { x: X_PIED - 0.45, y: 1.3, z: zp, nuance: 0.03 }).boite(0.7, 0.3, 0.7, GRANIT_F, { x: X_PIED - 0.45, y: 0.15, z: zp }).cylindre(0.02, 0.36, 0.3, 4, GRANIT_F, { x: X_PIED - 0.45, y: 2.75, z: zp, ry: PI / 4 });
      monde.cercle(X_PIED - 0.45, zp, 0.6);
      a.boite(0.5, 1.1, 0.5, PIERRE_F, { x: X_PIED + 0.05, y: 0.5, z: s * 4.1, nuance: 0.04 });
    }
    ecrire('伊佐爾波神社', X_PIED - 0.45 - 0.255, 1.45, -4.05, -PI / 2, 0.34, 1.9, { fond: GRANIT, encre: '#3a3630', vertical: true });
    a.rocher(X_PIED - 2.3, 0.45, 3.85, 0.6, PIERRE, { sy: 1.25, sx: 1.2, sz: 0.7, graine: 6 });
    monde.cercle(X_PIED - 2.3, 3.85, 0.85);
    // (le style doux, 2026-12-27 : la lanterne sur sa pierre à six pans, enfoncée dans le talus)
    // ---- le long des volées, sur le talus : une lanterne de pierre de chaque côté, au milieu de chaque volée
    for (const v of VOLEES) for (const s of [-1, 1]) {
      const x = v.x0 + LV / 2, z = s * 5.0, y = terrain(x, z);
      if (LAMPES) lanterneDeTalus(a, x, y, z, 1.75);
      else a.boite(1.0, 0.5, 1.0, PIERRE_F, { x, y: y - 0.05, z, nuance: 0.04 }).lanterne(x, z, 7, y + 0.2);
      lumieres.push({ x, y: y + (LAMPES ? 1.4 : 1.55), z, halo: 0.3, sol: y, r: 3.6 });
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }
  /**
   * Un râtelier de lanternes de papier (提灯) : sur son socle de pierre, deux poteaux, un petit toit de cuivre vert ; dessous, n lanternes
   * blanches au rond rouge. En x, z, au sol y, tourné de ry (ses lanternes se suivent le long de son x) ; l : sa longueur.
   */
  const ratelier = (a, x, z, y, ry, n, l) => {
    const R = repere(x, z, ry), LANT = '#f8f4ea';
    // (le style doux : le socle descend dans le talus ; du côté du bas, son coin pendait à 40 cm de l'herbe, 2026-12-24)
    if (o.doux) a.boite(l + 0.5, 1.7, 0.9, PIERRE_F, R(0, y - 0.55, 0, { nuance: 0.04 })); else a.boite(l + 0.5, 0.6, 0.9, PIERRE_F, R(0, y, 0, { nuance: 0.04 }));
    for (const u of [-1, 1]) a.boite(0.14, 2.3, 0.14, BOIS_SOMBRE, R(u * (l / 2 + 0.05), y + 1.3, 0));
    a.boite(l + 0.3, 0.1, 0.12, BOIS_SOMBRE, R(0, y + 2.1, 0)).pignon(l + 0.9, 0.34, 1.1, o.CUIVRE, R(0, y + 2.42, 0, { nuance: 0.03 })).boite(l + 0.94, 0.07, 1.14, o.CUIVRE_F, R(0, y + 2.4, 0));
    for (let i = 0; i < n; i++) {
      // (le style doux, 2026-12-27 : un rien plus serrées ; les deux du bout touchaient les poteaux)
      const u = (i - (n - 1) / 2) * (l / n) * (LAMPES ? 0.94 : 1), q = R(u, 0, 0);
      a.chochin(q.x, y + 1.72, q.z, LAMPES ? 6.8 : 7.5, LANT, { haut: y + 2.17 });
      a.baton([q.x, y + 2.05, q.z], [q.x, y + 1.95, q.z], 0.012, NOIR, 4, { trait: false });
      for (const s of [-1, 1]) if (LAMPES) LAMPES.rond(a, q.x, y + 1.72, q.z, 6.8, [s * Math.sin(ry), s * Math.cos(ry)], 0.115, '#d8342a'); else a.piece(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 12), '#d8342a', R(u, y + 1.72, s * 0.222, { rx: PI / 2, trait: false, sorte: 'lumiere' }));
    }
    lumieres.push({ x, y: y + 1.72, z, halo: 0.34, sol: y, r: 4.2, c: '#ffe2b0' });
  };
  {
    const a = atelier();
    for (const [x, z, y] of RATELIERS) ratelier(a, x, z, y, 0, 3, 1.8);
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LA COUR, en haut de l'escalier
  const CHOZU = { x: 4.4, z: 8.6 }, CAMPHRIER = { x: 9.3, z: 14.1 }, GUICHET = { x: 6.6, z: -10.6 };
  const MARCHAND = { x: 3.5, z: 16.1, cap: PI - 0.8 };
  {
    const a = atelier(), k = { ...o, a }, kB = { ...oVille, a }, Y = YH;
    // ---- la clôture de pierre (玉垣) : au bord de l'ouest, au-dessus du talus (ouverte en haut de l'escalier), au sud, et de part et d'autre du bureau
    const poteauxPoses = new Set();   // (à un coin, deux pans ont le même poteau : on ne le pose qu'une fois)
    const tamagaki = (x0, z0, x1, z1) => {
      const l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(l / 0.62)), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
      a.boite(l + 0.3, 0.3, 0.42, GRANIT_F, { x: xm, y: Y + 0.15, z: zm, ry, nuance: 0.03 });
      for (let i = 0; i <= n; i++) {
        const px = x0 + ((x1 - x0) * i) / n, pz = z0 + ((z1 - z0) * i) / n, cle = `${px.toFixed(2)},${pz.toFixed(2)}`;
        if (poteauxPoses.has(cle)) continue;
        poteauxPoses.add(cle);
        a.boite(0.2, 1.05, 0.2, i % 6 === 0 ? GRANIT_F : GRANIT, { x: px, y: Y + 0.8, z: pz, ry, nuance: 0.03 });
      }
      a.boite(l, 0.1, 0.12, GRANIT_F, { x: xm, y: Y + 0.75, z: zm, ry, trait: false }).boite(l, 0.1, 0.12, GRANIT_F, { x: xm, y: Y + 1.1, z: zm, ry, trait: false });
    };
    tamagaki(-0.4, -10.5, -0.4, -DEMI - 0.6); tamagaki(-0.4, DEMI + 0.6, -0.4, 18.4); tamagaki(-0.4, 18.4, 13.5, 18.4);
    tamagaki(-0.4, -10.5, BUREAU[0] - 0.1, -10.5); tamagaki(BUREAU[1] + 0.1, -10.5, 13.5, -10.5);
    // (en haut de l'escalier, deux gros poteaux de pierre ferment la clôture)
    for (const s of [-1, 1]) { a.boite(0.46, 1.7, 0.46, GRANIT, { x: -0.4, y: Y + 0.85, z: s * (DEMI + 0.36), nuance: 0.03 }).cylindre(0.02, 0.33, 0.26, 4, GRANIT_F, { x: -0.4, y: Y + 1.83, z: s * (DEMI + 0.36), ry: PI / 4 }); }
    monde.mur(-0.4, -10.5, -0.4, -DEMI - 0.2, 0.52); monde.mur(-0.4, DEMI + 0.2, -0.4, 18.4, 0.52);

    // ---- le soubassement du cloître (90 cm de pierre) et les cinq marches de la porte, entre deux joues de pierre
    {
      const [cx0, cx1, cz0, cz1] = CLOITRE, hb = YC - Y + 0.35, yb = Y - 0.3 + hb / 2;
      for (const [zA, zB] of [[cz0 - 0.55, -PERRON.demi - 0.45], [PERRON.demi + 0.45, cz1 + 0.55]]) a.boite(0.62, hb, zB - zA, PIERRE_F, { x: cx0 - 0.26, y: yb, z: (zA + zB) / 2, nuance: 0.04 });
      a.boite(0.62, hb, cz1 - cz0 + 1.1, PIERRE_F, { x: cx1 + 0.26, y: yb, z: 0, nuance: 0.04 });
      for (const s of [-1, 1]) a.boite(cx1 - cx0 - 0.1, hb, 0.62, PIERRE_F, { x: (cx0 + cx1) / 2, y: yb, z: s * (cz1 + 0.26), nuance: 0.04 });
      for (let i = 0; i < PERRON.n; i++) a.boite(PERRON.giron, 0.5, 2 * PERRON.demi, i % 2 ? '#c2bdb1' : '#b9b4a8', { x: PERRON.x0 + (i + 0.5) * PERRON.giron, y: Y + (i + 1) * PERRON.contre - 0.25, z: 0, nuance: 0.03 });
      for (const s of [-1, 1]) a.boite(1.9, 1.3, 0.4, GRANIT_F, { x: 13.6, y: Y + 0.55, z: s * (PERRON.demi + 0.25), nuance: 0.03 }).boite(2.0, 0.1, 0.5, GRANIT, { x: 13.6, y: Y + 1.24, z: s * (PERRON.demi + 0.25) });
      monde.rampe(PERRON.x0 - PERRON.giron / 2, 14.5, -PERRON.demi, PERRON.demi, 'x', Y, YC, { sol: 'pierre', marches: { u0: PERRON.x0, giron: PERRON.giron, contre: PERRON.contre, n: PERRON.n, h0: Y } });
      for (const s of [-1, 1]) monde.mur(12.7, s * (PERRON.demi + 0.25), 14.5, s * (PERRON.demi + 0.25), 0.47);
      // (au pied du soubassement, de part et d'autre du perron : une bande d'azalées taillées)
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { if (DX) { const z = s * (4.1 + i * 1.45); D.coussin(a, 13.55, Y, z, 0.62, { fleurs: i % 2 ? ['#e8567e', '#f28aa6'] : ['#ffffff', '#f6eef0'], n: 22 }); if (i < 4) D.fougere(a, 13.5, Y, z + s * 0.75, 0.5, 8); } else a.buisson(13.62, Y + 0.3, s * (4.2 + i * 1.45), 0.5, i % 2 ? '#4f8a4a' : '#467f46', { touffu: true }); }
    }

    // ---- le bureau du sanctuaire (社務所), au nord : son guichet des amulettes (授与所) ouvert sur la cour, son toit de tuiles
    {
      const [bx0, bx1, bz0, bz1] = BUREAU, H = 3.1, g0 = GUICHET.x - 1.6, g1 = GUICHET.x + 1.6, zf = bz1 - 1.2;
      const corps = (x0, x1, z0, z1) => a.boite(x1 - x0, H, z1 - z0, PLATRE, { x: (x0 + x1) / 2, y: Y + H / 2, z: (z0 + z1) / 2, nuance: 0.02 });
      corps(bx0, bx1, bz0, zf); corps(bx0, g0, zf, bz1); corps(g1, bx1, zf, bz1);
      for (const B of [[bx0, g0, zf, bz1], [g1, bx1, zf, bz1]]) { const F = faceDe(B, 's'); colombage(kB, F, -F.l / 2, F.l / 2, Y + 0.5, Y + H - 0.35, 2, 'koshi'); a.boite(F.l, 0.5, 0.1, P.boisFonce, F(0, Y + 0.25, 0.02, { nuance: 0.03 })); }
      { const F = faceDe(BUREAU, 'o'); colombage(kB, F, -F.l / 2, F.l / 2, Y + 0.5, Y + H - 0.35, 3, 'koshi'); a.boite(F.l, 0.5, 0.1, P.boisFonce, F(0, Y + 0.25, 0.02, { nuance: 0.03 })); }
      { const F = faceDe(BUREAU, 'e'); colombage(kB, F, -F.l / 2, F.l / 2, Y + 0.5, Y + H - 0.35, 3, 'platre'); a.boite(F.l, 0.5, 0.1, P.boisFonce, F(0, Y + 0.25, 0.02, { nuance: 0.03 })); }
      // (le guichet : son comptoir de bois, le plancher et le fond sombres, les amulettes de couleur sur leurs présentoirs, le rideau blanc au blason violet)
      a.boite(g1 - g0, 0.72, 0.34, P.bois, { x: GUICHET.x, y: Y + 0.36, z: bz1 - 0.17, nuance: 0.03 }).boite(g1 - g0 + 0.1, 0.05, 0.5, P.boisFonce, { x: GUICHET.x, y: Y + 0.745, z: bz1 - 0.2 });
      a.boite(g1 - g0, 0.1, 1.19, P.boisFonce, { x: GUICHET.x, y: Y + 0.05, z: zf + 0.595, trait: false }).boite(g1 - g0, H - 0.2, 0.06, '#4a3a30', { x: GUICHET.x, y: Y + H / 2, z: zf + 0.035, trait: false });
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) a.boite(0.3, 0.2, 0.05, ['#c8402c', '#e2b546', '#5a3a8a', '#3f7a62', '#f6f3ea', '#d86a8a'][(i + j * 2) % 6], { x: g0 + 0.4 + i * 0.48, y: Y + 1.5 + j * 0.42, z: zf + 0.09, rx: -0.2, trait: false });
      for (let i = 0; i < 7; i++) a.boite(0.16, 0.05, 0.22, ['#c8402c', '#f6f3ea', '#e2b546', '#5a3a8a'][i % 4], { x: g0 + 0.35 + i * 0.42, y: Y + 0.795, z: bz1 - 0.2, ry: 0.2 * ((i % 3) - 1), trait: false });
      a.boite(g1 - g0, 0.5, 0.04, BLANC, { x: GUICHET.x, y: Y + 2.5, z: bz1 + 0.03, trait: false });
      for (const u of [-0.9, 0, 0.9]) tomoe(k, { x: GUICHET.x + u, y: Y + 2.5, z: bz1 + 0.055, ry: 0 }, 0.17, VIOLET);
      a.boite(g1 - g0 + 0.3, 0.16, 0.16, P.boisNoir, { x: GUICHET.x, y: Y + 2.83, z: bz1 + 0.02 });
      a.boite(1.5, 0.4, 0.06, P.boisFonce, { x: GUICHET.x, y: Y + 3.2, z: bz1 + 0.06 });
      ecrire('授与所', GUICHET.x, Y + 3.2, bz1 + 0.095, 0, 1.3, 0.32, { fond: P.boisFonce, encre: '#f4ecd8' });
      lumieres.push({ x: GUICHET.x, y: Y + 2.3, z: bz1 - 0.6, halo: 0, sol: Y, r: 4.6, c: '#ffe6c0', jour: true });
      a.toitJapon(bx1 - bx0 + 1.8, bz1 - bz0 + 1.8, 1.7, 0.42, { x: (bx0 + bx1) / 2, y: Y + H + 0.3, z: (bz0 + bz1) / 2, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 13, releve: 0.14, epaisseur: 0.08, murs: { l: (bx1 - bx0) / 2, p: (bz1 - bz0) / 2, y: -0.3, c: PLATRE } });
      monde.bloc(bx0, bx1, bz0, zf, Y - 1, Y + 8); monde.bloc(bx0, g0, zf, bz1, Y - 1, Y + 8); monde.bloc(g1, bx1, zf, bz1, Y - 1, Y + 8);
    }

    // ---- le bassin des ablutions (手水舎), au sud de l'escalier : quatre poteaux, un toit ; la pierre moussue, le bec de bambou, les louches
    {
      const { x, z } = CHOZU;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        a.boite(0.2, 2.6, 0.2, BOIS_SOMBRE, { x: x + sx * 1.6, y: Y + 1.3, z: z + sz * 1.2 }).boite(0.34, 0.16, 0.34, GRANIT_F, { x: x + sx * 1.6, y: Y + 0.08, z: z + sz * 1.2 });
        monde.cercle(x + sx * 1.6, z + sz * 1.2, 0.34);
      }
      a.toitJapon(4.8, 4.0, 1.1, 0.3, { x, y: Y + 2.6 + 0.3, z, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 10, releve: 0.14, epaisseur: 0.07, murs: { l: 1.7, p: 1.3, y: -0.3, c: BOIS_SOMBRE, plafond: true, cp: BOIS_BRUT, e: 0.2 } });
      monde.toit(x - 2.4, x + 2.4, z - 2.0, z + 2.0, Y + 2.6, Y + 4.2);
      // (la pierre creusée, sa mousse au pied, l'eau ; le bambou vertical et son bec, d'où l'eau coule ; la barre de bambou et ses trois louches)
      if (fontaine) {
        // (sculptée d'un seul tenant, 2026-12-31 : la vieille pierre longue, la mousse à son pied ; le bec de bambou à l'est, trois louches du côté où l'on arrive.
        //  L'eau à la hauteur d'avant : un des ronds du secret y flotte, OU_RONDS.eau)
        const f = fontaine.ici(x, Y, z, PI).poser(a, 'vasque', '#a39d90', '#6f8f48').eau(0.732, 0.875, 0.34, 4.6);
        f.bec(a, -1.2, -0.02, PI / 2, 1.08, 0.732, { rond: 0.19 }).louches(a, 0.775, 0.93, [0.13, 0.28], [[-0.22, 0.06], [0.08, -0.05], [0.62, 0.07]]);
        monde.cercle(x + 1.2, z, 0.24);
      } else {
        a.boite(2.0, 0.72, 0.9, PIERRE, { x, y: Y + 0.36, z, nuance: 0.05 }).boite(2.06, 0.14, 0.96, MOUSSE, { x, y: Y + 0.07, z, nuance: 0.05, trait: false }).boite(1.7, 0.03, 0.62, '#7cc0c8', { x, y: Y + 0.715, z, trait: false });
        a.boite(1.76, 0.08, 0.06, PIERRE_F, { x, y: Y + 0.74, z: z - 0.34, trait: false }).boite(1.76, 0.08, 0.06, PIERRE_F, { x, y: Y + 0.74, z: z + 0.34, trait: false });
        a.cylindre(0.045, 0.05, 1.25, 7, '#9aa55c', { x: x + 1.15, y: Y + 0.62, z }).baton([x + 1.2, Y + 1.12, z], [x + 0.55, Y + 0.98, z], 0.035, '#a9b46a', 7).baton([x + 0.57, Y + 0.97, z], [x + 0.55, Y + 0.74, z], 0.012, '#bfe4ea', 5, { trait: false });
        a.baton([x - 0.85, Y + 0.8, z - 0.1], [x + 0.4, Y + 0.8, z - 0.1], 0.02, '#a9b46a', 6);
        for (const [u, r] of [[-0.6, 0.3], [-0.2, -0.2], [0.2, 0.25]]) a.cylindre(0.055, 0.05, 0.08, 8, BOIS_BRUT, { x: x + u, y: Y + 0.85, z: z - 0.1 + 0.02 }).baton([x + u, Y + 0.85, z - 0.08], [x + u + Math.sin(r) * 0.36, Y + 0.86, z + 0.28], 0.009, BOIS_BRUT, 5, { trait: false });
      }
      murRect(x, z, fontaine ? 1.06 : 1.0, fontaine ? 0.5 : 0.45);
      a.boite(0.07, 1.0, 0.07, BOIS_SOMBRE, { x: x - 2.1, y: Y + 0.5, z: z - 1.55 }).boite(0.5, 0.3, 0.05, BOIS_BRUT, { x: x - 2.1, y: Y + 0.95, z: z - 1.6 });
      ecrire('手水舎', x - 2.1, Y + 0.95, z - 1.63, PI, 0.44, 0.24, { fond: '#e8dcc0' });
      monde.cercle(x - 2.1, z - 1.55, 0.36);
    }

    // ---- le grand camphrier (楠) et sa corde sacrée, dans son rond de pierre ; le coin de Bunbuku à côté, sous ses branches
    {
      const { x, z } = CAMPHRIER;
      if (DX) {
        const h = D.massif(a, x, Y, z, 1.95, 1.8, { e: 2.2, haut: 0.3, n: 30 });
        for (const [u, v, q] of [[-2.0, 0.3, 0.62], [0.9, 2.0, 0.45], [-1.4, -1.6, 0.4]]) monde.cercle(x + u, z + v, q);   // (ses racines, qui sortent du massif)
        for (const [u, v, l] of [[-1.35, -0.5, 0.5], [-0.9, 1.0, 0.55], [1.25, -0.7, 0.55], [0.4, -1.25, 0.45], [1.2, 0.8, 0.5]]) D.fougere(a, x + u, h(x + u, z + v) - 0.02, z + v, l, 8);
      }
      else a.cylindre(1.7, 1.75, 0.36, 14, GRANIT_F, { x, y: Y + 0.18, z }).cylindre(1.5, 1.5, 0.06, 14, '#5a6a3e', { x, y: Y + 0.37, z, trait: false });
      // (le style doux : plus haut et moins étalé ; ses branches traversaient le grand toit de la porte ; 2026-12-24)
      if (DX) a.arbreTouffu(x, z, 13.6, ['#4f8a3a', '#6aa544', '#7fb54e', '#3f7a38'], { y: Y + 0.3, essence: 'rond', large: 1.05, ry: 2.4, sorte: 'persistant', graine: 0.5, tronc: '#7a5f49' });
      else a.arbreTouffu(x, z, ctx.perso?.doux ? 14.6 : 13.5, ['#3f7a45', '#4f8a4a', '#356f44'], { y: Y + 0.36, rTronc: 0.62, large: ctx.perso?.doux ? 1.12 : 1.5, graine: 0.31 });
      const corde = []; for (let i = 0; i <= 12; i++) { const t = (i / 12) * 2 * PI; corde.push([x + Math.cos(t) * 0.72, Y + 1.75 + 0.03 * Math.sin(t * 3), z + Math.sin(t) * 0.72]); }
      a.shimenawa(corde, 0.05, [0, 2, 4, 6, 8, 10].map((i) => { const t = (i / 12) * 2 * PI; return [x + Math.cos(t) * 0.8, Y + 1.66, z + Math.sin(t) * 0.8]; }));
      monde.cercle(x, z, 2.0);
    }
    {
      const xl = 2.1, zl = 17.3;
      const F = LAMPES?.perche(a, xl, Y, zl, [0, -1]); // (le style doux, 2026-12-27 : une vraie lanterne au bout d'une perche qui se courbe)
      if (!F) a.baton([xl, Y - 0.3, zl], [xl, Y + 2.3, zl], 0.03, '#a89a5e', 6).chochin(xl, Y + 2.06, zl - 0.04, 1.1);
      lumieres.push({ x: xl, y: F ? F[1] : Y + 2.06, z: F ? F[2] : zl - 0.04, halo: 0.42, sol: Y, r: 3.4 });
      monde.cercle(xl, zl, 0.25);
      // (la boîte à tiroirs de Bunbuku dépasse dans son dos du rond que le moteur lui donne : on n'y marche pas)
      monde.cercle(MARCHAND.x - Math.sin(MARCHAND.cap) * 0.5, MARCHAND.z - Math.cos(MARCHAND.cap) * 0.5, 0.5);
    }

    // ---- devant la porte : deux lanternes de pierre ; au nord, le râtelier des lanternes blanches au rond rouge ; au sud, les ema
    for (const s of [-1, 1]) { a.lanterne(10.7, s * 3.9, 9, Y); monde.cercle(10.7, s * 3.9, 0.6); lumieres.push({ x: 10.7, y: Y + (LAMPES ? 1.37 : 1.75), z: s * 3.9, halo: 0.34, sol: Y, r: 4.2 }); }
    ratelier(a, 12.45, -7.0, Y + 0.3, PI / 2, 6, 4.4);
    monde.mur(12.45, -9.4, 12.45, -4.6, 0.72);
    {
      // (le portique des ema 絵馬掛け : deux poteaux, un petit toit, trois barres où pendent les tablettes de bois)
      const xe = 12.5, ze = 7.0, l = 4.4;
      for (const s of [-1, 1]) { a.boite(0.16, 2.2, 0.16, BOIS_SOMBRE, { x: xe, y: Y + 1.1, z: ze + s * (l / 2) }); monde.cercle(xe, ze + s * (l / 2), 0.36); }
      a.pignon(l + 0.8, 0.3, 1.0, BOIS_SOMBRE, { x: xe, y: Y + 2.2, z: ze, ry: PI / 2 });
      for (const [j, yb] of [[0, 1.75], [1, 1.3], [2, 0.85]]) {
        a.boite(0.05, 0.05, l, BOIS_BRUT, { x: xe, y: Y + yb, z: ze, trait: false });
        for (let i = 0; i < 17; i++) {
          const zz = ze - l / 2 + 0.22 + i * 0.245, pen = (hasard(i, j + 60) - 0.5) * 0.3;
          a.boite(0.022, 0.15, 0.2, hasard(i, j + 70) > 0.3 ? '#e2c48e' : '#d6b47a', { x: xe - 0.05, y: Y + yb - 0.14, z: zz, rx: pen, trait: false });
          a.boite(0.026, 0.035, 0.07, ['#c8402c', '#5a3a8a', '#2f2c30'][(i + j) % 3], { x: xe - 0.055, y: Y + yb - 0.13, z: zz, rx: pen, trait: false });
        }
      }
      monde.mur(xe, ze - l / 2, xe, ze + l / 2, 0.5);
      ecrire('絵馬', xe - 0.09, Y + 2.02, ze, -PI / 2, 0.6, 0.26, { fond: '#e8dcc0' });
    }
    // ---- deux bancs tournés vers l'ouest, au bord de la cour : la ville, le soleil du soir
    for (const zb of [-7.6, 12.4]) {
      const xb = 1.15;
      a.boite(0.44, 0.07, 1.9, BOIS_BRUT, { x: xb, y: Y + 0.445, z: zb });
      for (const u of [-0.8, 0.8]) a.boite(0.36, 0.41, 0.1, P.boisFonce, { x: xb, y: Y + 0.205, z: zb + u });
      bancs.push({ de: [xb, zb - 0.85], a: [xb, zb + 0.85], y: Y + 0.48, cap: -PI / 2, vue: 0.25 });
      monde.mur(xb, zb - 0.95, xb, zb + 0.95, 0.36);   // (0,3 : les pieds à 8 cm de l'assise)
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LA PORTE À ÉTAGE (楼門) : vermillon, ses tuiles grises, sa plaque aux lettres d'or
  const E1 = 4.4, E2 = E1 + 2.85;   // le haut du rez-de-chaussée, celui de l'étage (au-dessus du sol du cloître)
  {
    const a = atelier(), k = { ...o, a }, [px0, px1, pz0, pz1] = PORTE, ZB = 2.15;
    // ---- les deux travées des côtés (fermées : du plâtre, une fenêtre à barreaux verts devant et derrière), les gros poteaux ronds
    for (const s of [-1, 1]) {
      const B = s < 0 ? [px0 + 0.35, px1 - 0.35, pz0 + 0.3, -ZB] : [px0 + 0.35, px1 - 0.35, ZB, pz1 - 0.3];
      a.boite(B[1] - B[0], E1, B[3] - B[2], PLATRE, { x: (B[0] + B[1]) / 2, y: YC + E1 / 2, z: (B[2] + B[3]) / 2, nuance: 0.02 });
      for (const cote of ['o', 'e']) {
        const F = faceDe(B, cote), L = F.l / 2;
        a.boite(F.l, 0.4, 0.08, VERMILLON_F, F(0, YC + 0.2, 0.025, { nuance: 0.03 })).boite(F.l, 0.12, 0.1, VERMILLON, F(0, YC + 1.05, 0.04)).boite(F.l, 0.12, 0.1, VERMILLON, F(0, YC + 2.75, 0.04));
        a.boite(F.l - 0.3, 1.58, 0.04, VERT_F, F(0, YC + 1.9, 0.012, { trait: false }));
        for (let j = 0; j < 10; j++) a.boite(0.08, 1.58, 0.05, VERT, F(-L + 0.2 + (j * (F.l - 0.4)) / 9, YC + 1.9, 0.04, { trait: false }));
      }
      // (vers le passage : le plâtre et une lisse)
      { const F = faceDe(B, s < 0 ? 's' : 'n'); a.boite(F.l, 0.4, 0.08, VERMILLON_F, F(0, YC + 0.2, 0.025, { nuance: 0.03 })).boite(F.l, 0.12, 0.1, VERMILLON, F(0, YC + 2.75, 0.04)); }
      monde.bloc(px0, px1, s < 0 ? pz0 : ZB - 0.2, s < 0 ? -ZB + 0.2 : pz1, YC - 1.5, YC + 13);
      monde.mur(px0 - 0.1, s * ZB, px1 + 0.1, s * ZB, 0.5);
    }
    for (const x of [px0 + 0.3, (px0 + px1) / 2, px1 - 0.3]) for (const z of [pz0 + 0.3, -ZB, ZB, pz1 - 0.3]) {
      a.cylindre(0.25, 0.27, E1, 12, VERMILLON, { x, y: YC + E1 / 2, z, nuance: 0.02 }).cylindre(0.36, 0.38, 0.14, 12, GRANIT_F, { x, y: YC + 0.07, z });
    }
    // (les poutres sous l'étage, tout autour et en travers ; le plafond du passage ; le seuil)
    for (const x of [px0 + 0.3, px1 - 0.3]) a.boite(0.34, 0.5, pz1 - pz0, VERMILLON, { x, y: YC + E1 - 0.4, z: 0 });
    for (const z of [pz0 + 0.3, -ZB, ZB, pz1 - 0.3]) a.boite(px1 - px0 - 0.34, 0.44, 0.3, VERMILLON, { x: (px0 + px1) / 2, y: YC + E1 - 0.43, z });
    a.boite(px1 - px0 - 0.4, 0.1, 2 * ZB - 0.3, BOIS_BRUT, { x: (px0 + px1) / 2, y: YC + E1 - 0.58, z: 0, trait: false });
    a.boite(0.3, 0.16, 2 * ZB - 0.5, VERMILLON_F, { x: (px0 + px1) / 2, y: YC + 0.02, z: 0 });
    // ---- le rideau violet au blason blanc (左三つ巴), en haut du passage ; deux lanternes de papier dessous
    {
      const F = faceDe(PORTE, 'o');
      a.boite(2 * ZB - 0.5, 1.0, 0.04, VIOLET, F(0, YC + 3.25, -0.28, { nuance: 0.02 }));
      for (const u of [-1.1, 0, 1.1]) tomoe(k, F(u, YC + 3.22, -0.255), 0.3, BLANC);
      for (const u of [-1.25, 1.25]) {
        const q = F(u, YC + 2.45, -0.75);
        a.chochin(q.x, q.y, q.z, 8, '#f8f4ea').baton([q.x, q.y + 0.25, q.z], [q.x, YC + E1 - 0.65, q.z], 0.012, NOIR, 4, { trait: false });
        if (LAMPES) LAMPES.rond(a, q.x, q.y, q.z, 8, [-1, 0], 0.12, '#d8342a'); else a.piece(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 12), '#d8342a', { x: q.x - 0.236, y: q.y, z: q.z, rz: PI / 2, trait: false, sorte: 'lumiere' });
        lumieres.push({ x: q.x, y: q.y, z: q.z, halo: 0.3, sol: YC, r: 4.4, c: '#ffe2b0', jour: true });
      }
    }
    monde.toit(px0 - 0.2, px1 + 0.2, -ZB, ZB, YC + 3.6, YC + 13);
    // ---- l'avant-toit du rez-de-chaussée, devant et derrière ; au milieu du devant, son pignon cintré (唐破風)
    {
      const kT = { ...k, CUIVRE: TUILE, CUIVRE2: TUILE2, CUIVRE_F: TUILE_B };
      const Fo = faceDe(PORTE, 'o'), Fe = faceDe(PORTE, 'e'), L = Fo.l / 2;
      auvent(kT, Fo, -L - 0.5, -2.45, YC + E1 + 0.12, 1.5, 0.5); auvent(kT, Fo, 2.45, L + 0.5, YC + E1 + 0.12, 1.5, 0.5);
      karahafu(kT, Fo, 0, YC + E1 - 0.3, 5.0, 1.75, { sansPoteaux: true, hk: 0.7 });
      auvent(kT, Fe, -L - 0.5, L + 0.5, YC + E1 + 0.12, 1.5, 0.5);
    }
    // ---- l'étage : son plancher qui déborde, son balcon à rambarde tout autour, ses murs blancs à poteaux vermillon ; la plaque
    const HAUT = [px0 + 0.8, px1 - 0.8, pz0 + 0.8, pz1 - 0.8], YE = YC + E1 + 0.25;
    a.boite(px1 - px0 + 0.5, 0.25, pz1 - pz0 + 0.5, VERMILLON_F, { x: (px0 + px1) / 2, y: YC + E1 + 0.125, z: 0, nuance: 0.02 });
    a.boite(HAUT[1] - HAUT[0], E2 - E1 - 0.25, HAUT[3] - HAUT[2], PLATRE, { x: (HAUT[0] + HAUT[1]) / 2, y: (YE + YC + E2) / 2, z: 0, nuance: 0.02 });
    for (const cote of ['o', 'e', 'n', 's']) {
      const F = faceDe(HAUT, cote), L = F.l / 2;
      colombage(k, F, -L, L, YE + 0.1, YC + E2 - 0.2, cote === 'o' || cote === 'e' ? 5 : 3, 'platre');
      if (cote === 'o' || cote === 'e') balcon(k, F, -L - 0.95, L + 0.95, YE, 0.95); else balcon(k, F, -L, L, YE, 0.95);
    }
    {
      const F = faceDe(HAUT, 'o');
      // (devant la rambarde du balcon, pendue à l'avant-toit par deux tiges : derrière la rambarde, on n'en voyait d'en bas que le haut)
      const EP = 1.08, YP = YE + 1.78;
      a.boite(0.95, 1.8, 0.1, '#3a2a22', F(0, YP, EP)).boite(1.11, 0.1, 0.14, OR, F(0, YP + 0.95, EP)).boite(1.11, 0.1, 0.14, OR, F(0, YP - 0.95, EP));
      for (const u of [-0.52, 0.52]) a.boite(0.08, 1.9, 0.14, OR, F(u, YP, EP));
      for (const u of [-0.4, 0.4]) a.boite(0.04, 0.3, 0.04, NOIR, F(u, YP + 1.14, EP, { trait: false }));
      const q = F(0, YP, EP + 0.056);
      ecrire('伊佐尓波神社', q.x, q.y, q.z, -PI / 2, 0.62, 1.64, { fond: '#3a2a22', encre: OR, vertical: true });
    }
    // (le style doux : les consoles 斗栱 sous le balcon et sous le grand toit — un dé, un bras qui sort, un bras le long du mur, trois petits dés aux bouts dorés — et les ferrures des poteaux)
    if (DX) {
      const console3 = (F, u, y, e, s) => {
        a.boite(0.3 * s, 0.2 * s, 0.3 * s, VERMILLON_F, F(u, y, e, { trait: false })).boite(0.16 * s, 0.17 * s, 0.86 * s, VERMILLON, F(u, y + 0.18 * s, e + 0.3 * s, { trait: false })).boite(1.02 * s, 0.17 * s, 0.16 * s, VERMILLON, F(u, y + 0.18 * s, e, { trait: false }));
        a.boite(0.165 * s, 0.13 * s, 0.03, OR, F(u, y + 0.18 * s, e + 0.74 * s, { trait: false }));
        for (const [du, de] of [[-0.42, 0], [0.42, 0], [0, 0.6]]) a.boite(0.2 * s, 0.15 * s, 0.2 * s, VERMILLON_F, F(u + du * s, y + 0.34 * s, e + de * s, { trait: false }));
      };
      for (const cote of ['o', 'e']) {
        const B = faceDe(PORTE, cote), H = faceDe(HAUT, cote);
        for (const z of [-4.9, -3.5, 3.5, 4.9]) console3(B, z, YC + E1 - 0.34, 0.1, 0.8);
        for (let i = 0; i <= 5; i++) { const u = (i / 5 - 0.5) * (H.l - 0.3); if (cote === 'e' || Math.abs(u) > 1) console3(H, u, YC + E2 - 0.42, 0.14, 1); }
        for (const z of [pz0 + 0.3, -ZB, ZB, pz1 - 0.3]) for (const y of [0.42, 2.75]) a.cylindre(0.275, 0.275, 0.13, 12, OR, { x: cote === 'o' ? px0 + 0.3 : px1 - 0.3, y: YC + y, z, trait: false });
      }
      // (sous l'avant-toit de derrière, on voyait les tuiles par-dessous : un plafond de planches)
      { const Fe = faceDe(PORTE, 'e'), ang = Math.atan2(0.5, 1.5); a.boite(Fe.l + 0.8, 0.03, 1.5, '#c39a66', Fe(0, YC + E1 - 0.29, 0.72, { rx: ang, trait: false })); }
    }
    irimoya(k, HAUT, YC + E2, { axe: 'z', deb: 1.8, retrait: 3.0, h: 1.35, hg: 1.8, releve: 0.34, epi: OR });
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LE CLOÎTRE (回廊) : ses galeries autour des deux cours de gravier
  const HM = 2.9;   // la hauteur de ses murs (au-dessus de son sol)
  const TABLETTE = { x: 54.2, z: 0 };   // (le secret : la tablette inachevée, au milieu de la galerie du fond)
  {
    const a = atelier(), k = { ...o, a }, [cx0, cx1, cz0, cz1] = CLOITRE, EP = 0.3, [ix0, ix1, iz0, iz1] = COURS;
    /**
     * Une paroi du cloître, sur la face F d'un mur : ses poteaux vermillon, sa plinthe, sa poutre ; dans chaque travée, une fenêtre à
     * barreaux verts (連子窓), sauf les travées pleines (où pendent les tablettes).
     */
    const paroi = (F, pleine = () => false) => {
      const n = Math.round(F.l / 2.5), l = F.l / n, L = F.l / 2;
      for (let i = 0; i <= n; i++) a.boite(0.22, HM, 0.1, VERMILLON, F(-L + i * l, YC + HM / 2, 0.03));
      a.boite(F.l, 0.32, 0.07, VERMILLON_F, F(0, YC + 0.16, 0.022, { nuance: 0.03 })).boite(F.l, 0.3, 0.13, VERMILLON, F(0, YC + HM - 0.15, 0.045));
      for (let i = 0; i < n; i++) {
        const u = -L + (i + 0.5) * l, lf = l - 0.22;
        if (pleine(u)) continue;
        a.boite(lf, 0.09, 0.09, VERMILLON, F(u, YC + 1.0, 0.035)).boite(lf, 0.09, 0.09, VERMILLON, F(u, YC + 2.2, 0.035));
        a.boite(lf, 1.11, 0.04, VERT_F, F(u, YC + 1.6, 0.012, { trait: false }));
        for (let j = 0; j < 8; j++) a.boite(0.075, 1.11, 0.05, VERT, F(u - lf / 2 + ((j + 0.5) * lf) / 8, YC + 1.6, 0.04, { trait: false }));
      }
    };
    const murs = { n: [cx0, cx1, cz0, cz0 + EP], s: [cx0, cx1, cz1 - EP, cz1], e: [cx1 - EP, cx1, cz0 + EP, cz1 - EP], on: [cx0, cx0 + EP, cz0 + EP, PORTE[2]], os: [cx0, cx0 + EP, PORTE[3], cz1 - EP] };
    for (const B of Object.values(murs)) {
      a.boite(B[1] - B[0], HM - 0.012, B[3] - B[2], PLATRE, { x: (B[0] + B[1]) / 2, y: YC + (HM - 0.012) / 2, z: (B[2] + B[3]) / 2, nuance: 0.02 });
      monde.bloc(B[0] - 0.05, B[1] + 0.05, B[2] - 0.05, B[3] + 0.05, YC - 1.5, YC + HM + 0.2);
    }
    // (dehors : des fenêtres partout ; dedans : pleines là où pendent les tablettes de mathématiques, au nord, les grands ema, au sud, la tablette du fond)
    paroi(faceDe(murs.n, 'n')); paroi(faceDe(murs.s, 's')); paroi(faceDe(murs.e, 'e')); paroi(faceDe(murs.on, 'o')); paroi(faceDe(murs.os, 'o'));
    paroi(faceDe(murs.n, 's'), (u) => u > -9 && u < 9.5); paroi(faceDe(murs.s, 'n'), (u) => u > -9.5 && u < 9); paroi(faceDe(murs.e, 'o'), (u) => Math.abs(u) < 3.7);
    paroi(faceDe(murs.on, 'e')); paroi(faceDe(murs.os, 'e'));
    // ---- du côté des cours : les poteaux ronds vermillon sur leur dé de pierre, la poutre qu'ils portent, la barrière basse entre eux
    const poteau = (x, z) => { a.cylindre(0.16, 0.17, HM, 10, VERMILLON, { x, y: YC + HM / 2, z, nuance: 0.02 }).cylindre(0.25, 0.27, 0.12, 10, GRANIT_F, { x, y: YC + 0.06, z }); };
    const barriere = (x0, z0, x1, z1, p0 = false, p1 = false) => {
      const l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
      a.boite(l, 0.07, 0.07, VERMILLON, { x: xm, y: YC + 0.52, z: zm, ry, trait: false }).boite(l, 0.05, 0.05, VERMILLON, { x: xm, y: YC + 0.27, z: zm, ry, trait: false });
      // (un petit poteau à chaque bout où ne se tient pas un poteau rond, et au milieu des longues portées)
      for (const [f, oui] of [[0, p0], [0.5, l > 2.6], [1, p1]]) if (oui) a.boite(0.1, 0.62, 0.1, VERMILLON, { x: x0 + (x1 - x0) * f, y: YC + 0.31, z: z0 + (z1 - z0) * f, ry });
      monde.mur(x0, z0, x1, z1, 0.3);
    };
    const NX = 12, NZ = 12, px = (i) => ix0 + ((ix1 - ix0) * i) / NX, pz = (j) => iz0 + ((iz1 - iz0) * j) / NZ;
    for (let i = 0; i <= NX; i++) { poteau(px(i), iz0); poteau(px(i), iz1); if (i < NX) { barriere(px(i), iz0, px(i + 1), iz0); barriere(px(i), iz1, px(i + 1), iz1); } }
    for (let j = 1; j < NZ; j++) { poteau(ix1, pz(j)); if (Math.abs(pz(j)) > 9) poteau(ix0, pz(j)); }
    for (let j = 0; j < NZ; j++) {
      barriere(ix1, pz(j), ix1, pz(j + 1));
      if (Math.min(Math.abs(pz(j)), Math.abs(pz(j + 1))) > 9) barriere(ix0, pz(j), ix0, pz(j + 1));
    }
    // (les poutres : au-dessus des poteaux, le long des cours ; et en travers de chaque galerie, d'un poteau au mur)
    for (const z of [iz0, iz1]) a.boite(ix1 - ix0 + 0.3, 0.3, 0.26, VERMILLON, { x: (ix0 + ix1) / 2, y: YC + HM - 0.15, z });
    a.boite(0.26, 0.3, iz1 - iz0 - 0.3, VERMILLON, { x: ix1, y: YC + HM - 0.15, z: 0 });
    for (const s of [-1, 1]) a.boite(0.26, 0.3, iz1 - PORTE[3] - 0.3, VERMILLON, { x: ix0, y: YC + HM - 0.15, z: s * (iz1 + PORTE[3]) / 2 });
    for (let i = 0; i <= NX; i++) for (const s of [-1, 1]) a.boite(0.2, 0.24, iz0 - cz0 - 0.2, VERMILLON, { x: px(i), y: YC + HM - 0.2, z: s * (iz1 + cz1) / 2, trait: false });
    for (let j = 1; j < NZ; j++) { a.boite(cx1 - ix1 - 0.2, 0.24, 0.2, VERMILLON, { x: (ix1 + cx1) / 2, y: YC + HM - 0.2, z: pz(j), trait: false }); if (Math.abs(pz(j)) > 6) a.boite(ix0 - cx0 - 0.2, 0.24, 0.2, VERMILLON, { x: (ix0 + cx0) / 2, y: YC + HM - 0.2, z: pz(j), trait: false }); }
    // ---- le dallage du milieu : sa barrière vers les cours (ouverte vers les deux galeries de l'ouest)
    {
      const [dx0, dx1, dz0, dz1] = DALLES;
      for (const s of [-1, 1]) {
        barriere(dx0, s * dz1, dx1 + 0.3, s * dz1, false, true);
        barriere(dx1 + 0.3, s * dz1, dx1 + 0.3, s * (SHINDEN[3] + 0.3), false, true);
      }
    }
    // (le style doux : un plafond de planches claires sous les toits des galeries — on y voyait les tuiles par-dessous —, un sol de dalles usées, du gravier ratissé dans les deux cours, autour
    // d'îles de mousse)
    if (DX) {
      const yp = YC + HM + 0.004, plafond = (x0, x1, z0, z1, long) => {
        const pos = [], de = [], n = Math.max(1, Math.round((long ? z1 - z0 : x1 - x0) / 0.36));
        for (let i = 0; i < n; i++) { const [xa, xb, za, zb] = long ? [x0, x1, z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n - 0.012] : [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n - 0.012, z0, z1], t = hasard(i, x0 + z0); pos.push(xa, yp, za, xb, yp, za, xb, yp, zb, xa, yp, za, xb, yp, zb, xa, yp, zb); for (let j = 0; j < 6; j++) de.push(t); }
        a.piece(D.geo(pos), '#c39a66', { parSommet: (x, y, z, q) => ['#a87c4c', '#d8ae76', de[q]], nuance: 0, trait: false, fil: long ? 0 : 2 });
      };
      plafond(cx0 + EP, cx1 - EP, cz0 + EP, iz0 + 0.1, true); plafond(cx0 + EP, cx1 - EP, iz1 - 0.1, cz1 - EP, true); plafond(ix1 - 0.1, cx1 - EP, iz0 + 0.1, iz1 - 0.1, false);
      for (const s of [-1, 1]) plafond(cx0 + EP, ix0 + 0.1, s < 0 ? iz0 + 0.1 : PORTE[3], s < 0 ? PORTE[2] : iz1 - 0.1, false);
      const TONS = [['#a3937a', '#dccba8'], ['#96876f', '#cdbc9a'], ['#ad9a7c', '#e4d3b0'], ['#a08a78', '#d6c0aa']], sol = (x0, x1, z0, z1, q) => D.dallage(a, x0, x1, z0, z1, YC + 0.046, { tons: TONS, large: [0.62, 0.95], long: [0.8, 1.5], ...q });
      sol(cx0 + EP, cx1 - EP, cz0 + EP, iz0 + 0.28, { usure: (x, z) => 0.3 + 0.7 * Math.exp(-(((z + 16.1) / 1.0) ** 2)) }); sol(cx0 + EP, cx1 - EP, iz1 - 0.28, cz1 - EP, { usure: (x, z) => 0.3 + 0.7 * Math.exp(-(((z - 16.1) / 1.0) ** 2)) });
      sol(ix1 - 0.28, cx1 - EP, iz0 + 0.3, iz1 - 0.3); for (const s of [-1, 1]) sol(cx0 + EP, ix0 + 0.28, s < 0 ? iz0 + 0.3 : PORTE[3], s < 0 ? PORTE[2] : iz1 - 0.3);
      sol(PORTE[0], DALLES[1] + 0.3, DALLES[2] - 0.1, DALLES[3] + 0.1, { usure: (x, z) => 0.2 + 0.8 * Math.exp(-((z / 1.8) ** 2)), saute: (x, z) => x < PORTE[1] && Math.abs(z) > 1.9 });
      // ---- les deux cours : [x, z, rx, rz] de chaque île
      const ILOTS = [[24.4, -11.7, 1.5, 1.0], [36.2, -10.6, 2.2, 1.25], [46.2, -11.3, 1.6, 1.0], [38.6, 10.9, 2.3, 1.25], [46.6, 11.4, 1.5, 0.95], [23.8, 11.8, 1.4, 0.9]];
      for (const s of [-1, 1]) D.ratisser(a, ix0 + 0.3, ix1 - 0.3, s < 0 ? iz0 + 0.45 : 7.95, s < 0 ? -7.95 : iz1 - 0.45, YC + 0.034, ILOTS, (x, z) => Math.abs(z) > (x < DALLES[1] + 0.7 ? DALLES[3] + 0.35 : 7.95) && Math.abs(z) < iz1 - 0.3 && !(Math.abs(x - 30.4) < 2.6 && Math.abs(z - 10.9) < 1.7) && !ILOTS.some(([xi, zi, rx, rz]) => Math.hypot((x - xi) / rx, (z - zi) / rz) < 1.04));
      for (const [x, z, rx, rz] of ILOTS) {
        const h = D.massif(a, x, YC, z, rx, rz, { margelle: false, haut: 0.34, hb: 0.2 }), g = hasard(x, z), P = (nom, u, v, r, q) => D.pierre(a, nom, x + u * rx, h(x + u * rx, z + v * rz) - 0.08, z + v * rz, r, q);
        P('dresse', -0.3 + 0.2 * g, 0, 0.42 + 0.14 * g, { mousse: 0.4, sy: 1.15 }); P('couche', 0.32, 0.25, 0.4, { mousse: 0.45 }); if (rx > 1.9) P('dresse', 0.08, -0.3, 0.3, { mousse: 0.5 });
        D.coussin(a, x + rx * 0.55, h(x + rx * 0.55, z - rz * 0.2) - 0.03, z - rz * 0.2, 0.42, { fleurs: g > 0.5 ? ['#e8567e', '#f28aa6'] : ['#ffffff', '#f6eef0'], n: 14 }); D.fougere(a, x - rx * 0.62, h(x - rx * 0.62, z + rz * 0.3) - 0.02, z + rz * 0.3, 0.42, 8);
      }
    }
    // ---- les toits des galeries : deux pans de tuiles grises tout du long, leurs coins en biais ; à l'ouest, ils butent contre la porte
    {
      const D = 0.8, yb = YC + HM + 0.05, h = 1.25, yh = yb + h;
      const O = [cx0 - D, cx1 + D, cz0 - D, cz1 + D], I = [ix0 + D, ix1 - D, iz0 + D, iz1 - D], R = [(cx0 + ix0) / 2, (cx1 + ix1) / 2, (cz0 + iz0) / 2, (cz1 + iz1) / 2];
      for (const s of [0, 1]) {
        // (le nord et le sud)
        const zo = s ? O[3] : O[2], zr = s ? R[3] : R[2], zi = s ? I[3] : I[2];
        versant(k, [O[0], zo], [O[1], zo], [R[0], zr], [R[1], zr], yb, yh); versant(k, [I[0], zi], [I[1], zi], [R[0], zr], [R[1], zr], yb, yh);
        a.boite(R[1] - R[0] + 0.3, 0.26, 0.36, TUILE_B, { x: (R[0] + R[1]) / 2, y: yh + 0.05, z: zr });
        // (l'ouest, en deux morceaux, de chaque côté de la porte)
        const zp = s ? PORTE[3] : PORTE[2], zro = s ? R[3] : R[2], zoo = s ? O[3] : O[2], zio = s ? I[3] : I[2];
        versant(k, [O[0], zoo], [O[0], zp], [R[0], zro], [R[0], zp], yb, yh); versant(k, [I[0], zio], [I[0], zp], [R[0], zro], [R[0], zp], yb, yh);
        a.boite(0.36, 0.26, Math.abs(zro - zp) + 0.15, TUILE_B, { x: R[0], y: yh + 0.05, z: (zro + zp) / 2 });
      }
      versant(k, [O[1], O[2]], [O[1], O[3]], [R[1], R[2]], [R[1], R[3]], yb, yh); versant(k, [I[1], I[2]], [I[1], I[3]], [R[1], R[2]], [R[1], R[3]], yb, yh);
      a.boite(0.36, 0.26, R[3] - R[2] + 0.3, TUILE_B, { x: R[1], y: yh + 0.05, z: 0 });
      // (pour la caméra : sous les toits, on reste sous eux)
      monde.toit(cx0, cx1, cz0, iz0, YC + HM, yh + 0.5); monde.toit(cx0, cx1, iz1, cz1, YC + HM, yh + 0.5); monde.toit(ix1, cx1, iz0, iz1, YC + HM, yh + 0.5);
      monde.toit(cx0, ix0, iz0, PORTE[2], YC + HM, yh + 0.5); monde.toit(cx0, ix0, PORTE[3], iz1, YC + HM, yh + 0.5);
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LE PAVILLON DES PRIÈRES (申殿), SON COULOIR (廊下), LE SANCTUAIRE (本殿)
  const SAISEN = { x: 27.72 };   // le tronc des offrandes, devant le pavillon
  {
    const a = atelier(), k = { ...o, a }, kE = { ...k, TUILE: ECORCE, TUILE2: ECORCE2, TUILE_B: ECORCE_B };
    // ---- le pavillon des prières : ouvert vers la porte ; ses poteaux vermillon, sa barrière de bois, son rideau blanc au blason violet
    {
      const [x0, x1, z0, z1] = SHINDEN, FL = 0.5, H = 3.9, xm = (x0 + x1) / 2;
      a.boite(x1 - x0 + 0.6, FL, z1 - z0 + 0.6, GRANIT_F, { x: xm, y: YC + FL / 2, z: 0, nuance: 0.03 });
      a.boite(x1 - x0 - 0.2, 0.06, z1 - z0 - 0.2, BOIS_BRUT, { x: xm, y: YC + FL + 0.03, z: 0, trait: false });
      for (const s of [-1, 1]) a.boite(x1 - x0, H - FL, 0.2, PLATRE, { x: xm, y: YC + (H + FL) / 2, z: s * (z1 - 0.1), nuance: 0.02 });
      a.boite(0.2, H - FL, z1 - z0 - 0.4, PLATRE, { x: x1 - 0.1, y: YC + (H + FL) / 2, z: 0, nuance: 0.02 }).boite(0.05, 2.3, 2.2, '#3a2a22', { x: x1 - 0.225, y: YC + FL + 1.15, z: 0, trait: false });
      a.boite(x1 - x0 - 0.1, 0.14, z1 - z0 - 0.1, BOIS_BRUT, { x: xm, y: YC + H - 0.07, z: 0, trait: false });
      for (const cote of ['n', 's', 'e']) { const F = faceDe(SHINDEN, cote); colombage(k, F, -F.l / 2, F.l / 2, YC + FL + 0.08, YC + H - 0.3, 3, 'platre'); }
      // (le devant : quatre poteaux ronds, la poutre, la barrière basse ; la corde sacrée et ses papiers ; le rideau)
      for (const z of [z0 + 0.1, -1.55, 1.55, z1 - 0.1]) a.cylindre(0.18, 0.19, H - FL, 10, VERMILLON, { x: x0 + 0.1, y: YC + (H + FL) / 2, z, nuance: 0.02 });
      a.boite(0.34, 0.36, z1 - z0 + 0.3, VERMILLON, { x: x0 + 0.1, y: YC + H - 0.18, z: 0 });
      a.boite(0.07, 0.07, z1 - z0 - 0.3, VERMILLON, { x: x0 + 0.1, y: YC + FL + 0.95, z: 0, trait: false }).boite(0.07, 0.07, z1 - z0 - 0.3, VERMILLON, { x: x0 + 0.1, y: YC + FL + 0.2, z: 0, trait: false });
      for (let i = 0; i < 44; i++) { const z = z0 + 0.3 + i * ((z1 - z0 - 0.6) / 43); if (Math.abs(Math.abs(z) - 1.55) > 0.2) a.boite(0.045, 0.75, 0.045, VERMILLON, { x: x0 + 0.1, y: YC + FL + 0.575, z, trait: false }); }
      a.boite(0.04, 0.7, z1 - z0 - 0.5, BLANC, { x: x0 - 0.1, y: YC + H - 0.75, z: 0, trait: false });
      for (const z of [-3.05, 0, 3.05]) tomoe(k, { x: x0 - 0.125, y: YC + H - 0.75, z, ry: -PI / 2 }, 0.24, VIOLET);
      {
        const pts = [], sh = [];
        for (let i = 0; i <= 12; i++) { const z = z0 + 0.25 + (i * (z1 - z0 - 0.5)) / 12; pts.push([x0 - 0.16, YC + H - 1.2 - 0.12 * Math.sin((i / 12) * PI), z]); if (i % 2 === 1) sh.push([x0 - 0.16, YC + H - 1.28 - 0.12 * Math.sin((i / 12) * PI), z]); }
        a.shimenawa(pts, 0.045, sh);
      }
      // (dedans : le grand tambour sur son pied, la table des offrandes, le miroir, les branches de sakaki)
      a.cylindre(0.55, 0.55, 0.62, 14, '#8a4a2a', { x: 30.4, y: YC + FL + 1.3, z: 2.75, rz: PI / 2, nuance: 0.03 });
      for (const sx of [-1, 1]) a.cylindre(0.5, 0.5, 0.02, 14, '#eadfc4', { x: 30.4 + sx * 0.32, y: YC + FL + 1.3, z: 2.75, rz: PI / 2, trait: false });
      for (const sz of [-1, 1]) a.boite(0.5, 0.8, 0.09, P.boisNoir, { x: 30.4, y: YC + FL + 0.4, z: 2.75 + sz * 0.42 });
      a.boite(0.9, 0.8, 2.2, BLANC, { x: 33.3, y: YC + FL + 0.4, z: 0, nuance: 0.02 }).boite(0.96, 0.05, 2.26, VIOLET, { x: 33.3, y: YC + FL + 0.82, z: 0, trait: false });
      for (const z of [-0.7, 0, 0.7]) a.boite(0.28, 0.2, 0.28, BOIS_BRUT, { x: 33.2, y: YC + FL + 0.95, z }).boule(0.09, z ? '#f6f3ea' : '#e8a03a', { x: 33.2, y: YC + FL + 1.13, z, trait: false }, 1);
      a.cylindre(0.32, 0.32, 0.03, 16, OR, { x: 33.75, y: YC + FL + 1.6, z: 0, rz: PI / 2, trait: false }).boite(0.1, 0.5, 0.5, P.boisNoir, { x: 33.75, y: YC + FL + 1.1, z: 0 });
      for (const s of [-1, 1]) a.cylindre(0.07, 0.05, 0.3, 8, BLANC, { x: 33.3, y: YC + FL + 1.0, z: s * 1.0 }).buisson(33.3, YC + FL + 1.38, s * 1.0, 0.24, '#2f6a3e', { touffu: true });
      lumieres.push({ x: 31.4, y: YC + 2.9, z: 0, halo: 0, sol: YC + FL, r: 6.5, c: '#ffe6c0', jour: true });
      irimoya(kE, SHINDEN, YC + H, { axe: 'x', deb: 1.3, retrait: 2.7, h: 1.25, hg: 1.7, releve: 0.3, epi: OR });
      monde.bloc(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, YC - 1.5, YC + 11);
      // (le tronc des offrandes 賽銭箱, sur le dallage : ses barres de bois dessus)
      a.boite(0.76, 0.74, 1.8, P.boisFonce, { x: SAISEN.x, y: YC + 0.37, z: 0, nuance: 0.03 }).boite(0.84, 0.08, 1.88, P.boisNoir, { x: SAISEN.x, y: YC + 0.78, z: 0 });
      for (let i = 0; i < 6; i++) a.boite(0.6, 0.03, 0.06, BOIS_BRUT, { x: SAISEN.x, y: YC + 0.835, z: -0.7 + i * 0.28, trait: false });
      ecrire('奉納', SAISEN.x - 0.385, YC + 0.4, 0, -PI / 2, 0.9, 0.42, { fond: P.boisFonce, encre: OR });
      murRect(SAISEN.x, 0, 0.38, 0.9);
    }
    // ---- le couloir, du pavillon au sanctuaire
    {
      const [x0, x1, z0, z1] = ROKA, FL = 0.7, H = 3.2;
      a.boite(x1 - x0, FL, z1 - z0 + 0.4, GRANIT_F, { x: (x0 + x1) / 2, y: YC + FL / 2, z: 0, nuance: 0.03 }).boite(x1 - x0, H - FL, z1 - z0, PLATRE, { x: (x0 + x1) / 2, y: YC + (H + FL) / 2, z: 0, nuance: 0.02 });
      for (const cote of ['n', 's']) { const F = faceDe(ROKA, cote); colombage(k, F, -F.l / 2 + 0.2, F.l / 2 - 0.2, YC + FL + 0.08, YC + H - 0.25, 2, 'platre'); }
      toitDeuxPans(kE, [x0 - 0.5, x1 + 0.5, z0, z1], YC + H, 0.95, { axe: 'x', debs: [0.7, 0.7], debPignon: 0, pignons: false, epaisseur: 0.16 });
      monde.bloc(x0, x1, z0 - 0.3, z1 + 0.3, YC - 1.5, YC + 8);
    }
    // ---- le sanctuaire, de style Hachiman (八幡造) : deux salles l'une derrière l'autre, chacune sous son toit ; entre les deux toits, la gouttière
    {
      const HONDEN = [GEDEN[0], NAIDEN[1], GEDEN[2], GEDEN[3]], [x0, x1, z0, z1] = HONDEN, FL = 1.0, H = 4.7;
      // (le socle : 2 cm en retrait du bord de la galerie de bois, et la galerie 12 mm au-dessus de lui : au même plan, ils scintillaient)
      a.boite(x1 - x0 + 1.2, FL, z1 - z0 + 1.36, GRANIT_F, { x: (x0 + x1) / 2, y: YC + FL / 2, z: 0, nuance: 0.04 });
      for (const B of [GEDEN, NAIDEN]) {
        a.boite(B[1] - B[0], H - FL, B[3] - B[2], PLATRE, { x: (B[0] + B[1]) / 2, y: YC + (H + FL) / 2, z: 0, nuance: 0.02 });
        for (const cote of ['n', 's']) { const F = faceDe(B, cote); colombage(k, F, -F.l / 2, F.l / 2, YC + FL + 0.1, YC + H - 0.25, 2, 'platre'); }
      }
      { const F = faceDe(NAIDEN, 'e'); colombage(k, F, -F.l / 2, F.l / 2, YC + FL + 0.1, YC + H - 0.25, 5, 'platre'); }
      { const F = faceDe(GEDEN, 'o'); colombage(k, F, -F.l / 2, -2.2, YC + FL + 0.1, YC + H - 0.25, 2, 'platre'); colombage(k, F, 2.2, F.l / 2, YC + FL + 0.1, YC + H - 0.25, 2, 'platre'); }
      // (la galerie de bois tout autour, sa rambarde ; les ferrures dorées en haut des poteaux des pignons)
      for (const cote of ['n', 's']) { const F = faceDe(HONDEN, cote); balcon(k, F, -F.l / 2 - 0.7, F.l / 2 + 0.7, YC + FL + 0.012, 0.7); for (const u of [-F.l / 2, 0, F.l / 2]) a.boite(0.22, 0.2, 0.06, OR, F(u, YC + H - 0.4, 0.11, { trait: false })); }
      { const F = faceDe(HONDEN, 'e'); balcon(k, F, -F.l / 2, F.l / 2, YC + FL + 0.012, 0.7); }
      toitDeuxPans(kE, GEDEN, YC + H, 2.05, { axe: 'z', debs: [1.0, 0], debPignon: 1.1, epaisseur: 0.2, epi: OR });
      toitDeuxPans(kE, NAIDEN, YC + H, 2.05, { axe: 'z', debs: [0, 1.0], debPignon: 1.1, epaisseur: 0.2, epi: OR });
      a.boite(0.3, 0.14, z1 - z0 + 2.4, ECORCE_B, { x: GEDEN[1], y: YC + H + 0.13, z: 0, nuance: 0.02 });
      monde.bloc(x0 - 0.6, x1 + 0.6, z0 - 0.7, z1 + 0.7, YC - 1.5, YC + 11);
    }
    // ---- dans la cour du sud, un petit sanctuaire : 常盤新田霊社 (ses kanji seulement). Tourné vers l'ouest, vers qui entre : son socle de pierre et sa
    // marche, ses deux vantaux de bois sombre, son tronc, son toit d'écorce dont le pan de devant avance, son torii de bois
    {
      const xs = 31, zs = 10.9, B = [xs - 0.6, xs + 0.6, zs - 0.8, zs + 0.8];
      a.boite(2.0, 0.5, 2.4, GRANIT_F, { x: xs, y: YC + 0.25, z: zs, nuance: 0.04 }).boite(0.5, 0.25, 1.2, GRANIT_F, { x: xs - 1.25, y: YC + 0.125, z: zs, nuance: 0.04 });
      a.boite(1.2, 1.5, 1.6, PLATRE, { x: xs, y: YC + 1.25, z: zs, nuance: 0.02 });
      {
        const F = faceDe(B, 'o');
        colombage(k, F, -0.79, 0.79, YC + 0.55, YC + 1.9, 1, 'planches');
        for (const u of [-0.27, 0.27]) a.boite(0.5, 1.02, 0.05, P.boisFonce, F(u, YC + 1.16, 0.06, { nuance: 0.03 }));
        a.boite(0.1, 0.1, 0.04, OR, F(0, YC + 1.16, 0.1, { trait: false })).boite(0.62, 0.26, 0.26, P.boisFonce, F(0, YC + 0.63, 0.2));
      }
      for (const cote of ['n', 's', 'e']) { const F = faceDe(B, cote); colombage(k, F, -F.l / 2 + 0.01, F.l / 2 - 0.01, YC + 0.55, YC + 1.9, 1, 'platre'); }
      toitDeuxPans(kE, B, YC + 2.0, 0.7, { axe: 'z', debs: [0.8, 0.4], debPignon: 0.35, epaisseur: 0.1, epi: OR });
      for (const sz of [-1, 1]) a.cylindre(0.07, 0.08, 1.9, 8, VERMILLON, { x: xs - 2.3, y: YC + 0.95, z: zs + sz * 0.75 });
      a.boite(0.14, 0.12, 2.0, VERMILLON, { x: xs - 2.3, y: YC + 1.9, z: zs }).boite(0.1, 0.09, 1.6, VERMILLON, { x: xs - 2.3, y: YC + 1.55, z: zs });
      murRect(xs - 0.25, zs, 1.25, 1.2);
      for (const sz of [-1, 1]) monde.cercle(xs - 2.3, zs + sz * 0.75, 0.3);
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ DANS LES GALERIES : les tablettes de mathématiques (算額), les grands ema, la tablette inachevée
  // (la tablette d'exercice et le rond de la table : au milieu d'une travée des poteaux ronds de la cour ; en face d'un poteau, il passait entre la caméra et le voyageur)
  const EXERCICE = { x: 38.44, z: -17.75 }, TABLE = { x: 35.1, z: 18.05 };
  // (les trois ronds de bois du secret : au bord du bassin, sur la bordure du premier palier, sur la table de la galerie du sud)
  const RONDS = ['eau', 'palier', 'table'];
  const OU_RONDS = { eau: [CHOZU.x - 0.45, YH + 0.752, CHOZU.z + 0.13], palier: [VOLEES[0].x0 + LV + PALIER / 2, VOLEES[1].h0 + 0.73, DEMI + 0.2], table: [TABLE.x + 0.9, YC + 0.8, TABLE.z - 0.05] };
  const MAILLE_ROND = {}; // (le voyageur les lève dans sa main quand il les trouve)
  const pris = Object.fromEntries(RONDS.map((r) => [r, indiceVu(`tomoe-${r}`)]));
  const etatSecret = { pose: secretTrouve('tomoe') };
  {
    const a = atelier(), k = { ...o, a };
    /** Une tablette de bois pendue au mur (son cadre sombre, son toit en chevron), sur la face F en u, y ; l, h : sa taille ; ce qu'elle montre : des figures. */
    const tablette = (F, u, y, l, h, fond, figures) => {
      a.boite(l + 0.12, h + 0.12, 0.05, P.boisNoir, F(u, y, 0.03)).boite(l, h, 0.03, fond, F(u, y, 0.055, { trait: false, nuance: 0.03 }));
      // (chaque figure 4 mm devant la précédente : au même plan, deux figures l'une sur l'autre scintillaient)
      figures.forEach(([du, dv, r, c, sorte], i) => {
        const e = 0.078 + i * 0.004;
        if (sorte === 'carre') a.boite(r * 2, r * 2, 0.012, c, F(u + du, y + dv, e, { trait: false }));
        else if (sorte === 'triangle') a.piece(new THREE.CylinderGeometry(r, r, 0.012, 3), c, F(u + du, y + dv, e, { rx: PI / 2, trait: false }));
        else a.piece(new THREE.CylinderGeometry(r, r, 0.012, 24), c, F(u + du, y + dv, e, { rx: PI / 2, trait: false }));
      });
    };
    const ROUGE = '#c8402c', BLEU = '#2f5a8a', JAUNE = '#e2b546', BLC = '#f4ecd8', BOIS1 = '#d8bc8a', BOIS2 = '#c8a874', VIEUX = '#9a7c54';
    // ---- la galerie du nord : sept tablettes de mathématiques sur le mur ; la plus vieille (1803), sombre ; devant, la tablette d'exercice sur son pied
    {
      const F = faceDe([CLOITRE[0], CLOITRE[1], CLOITRE[2], CLOITRE[2] + 0.3], 's');
      const FIG = [
        [[-0.3, 0, 0.26, BLC], [-0.3, 0, 0.13, ROUGE], [0.34, -0.05, 0.2, BLEU, 'carre'], [0.34, -0.05, 0.14, BLC]],
        [[0, -0.02, 0.28, ROUGE, 'triangle'], [0, -0.08, 0.12, BLC], [-0.5, 0.05, 0.1, BLEU], [0.5, 0.05, 0.1, BLEU]],
        [[-0.38, 0, 0.22, BLC], [0.02, 0, 0.16, JAUNE], [0.3, 0, 0.11, ROUGE], [0.5, 0, 0.07, BLEU]],
        [[0, 0, 0.27, BLEU, 'carre'], [0, 0, 0.26, BLC], [-0.13, 0.12, 0.1, ROUGE], [0.13, -0.12, 0.1, JAUNE]],
        [[-0.3, -0.02, 0.24, BLC, 'triangle'], [0.3, 0, 0.24, BLC], [0.3, 0, 0.17, ROUGE, 'carre']],
        [[-0.45, 0, 0.13, ROUGE], [-0.15, 0, 0.13, BLC], [0.15, 0, 0.13, BLEU], [0.45, 0, 0.13, JAUNE]],
        [[0, 0, 0.26, BLC], [-0.11, 0.065, 0.12, ROUGE], [0.11, 0.065, 0.12, BLEU], [0, -0.125, 0.12, JAUNE]],
        [[-0.32, 0, 0.22, ROUGE, 'carre'], [-0.32, 0, 0.2, BLC], [0.3, 0, 0.24, BLEU, 'triangle'], [0.3, -0.06, 0.1, BLC]],
      ];
      FIG.forEach((fig, i) => tablette(F, -8.75 + i * 2.5, YC + 1.72 + (i % 2) * 0.1, i === 2 ? 1.25 : 1.5, i === 2 ? 0.62 : 0.72, i === 2 ? VIEUX : (i % 2 ? BOIS1 : BOIS2), fig));
      // (la tablette d'exercice des visiteurs, sur son chevalet : un escalier dessiné, un petit pèlerin)
      const { x, z } = EXERCICE, Fe = faceDe([x - 0.8, x + 0.8, z - 0.05, z + 0.05], 's');
      for (const sx of [-1, 1]) a.boite(0.07, 1.78, 0.07, P.boisFonce, { x: x + sx * 0.7, y: YC + 0.89, z: z - 0.01 });
      a.boite(1.5, 0.95, 0.04, BOIS1, Fe(0, YC + 1.25, 0, { nuance: 0.03 }));
      for (let i = 0; i < 5; i++) a.boite(0.2, 0.08 + i * 0.08, 0.012, '#8a8478', Fe(-0.5 + i * 0.2, YC + 0.9 + (0.08 + i * 0.08) / 2, 0.027, { trait: false }));
      a.piece(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 12), ROUGE, Fe(-0.5, YC + 1.045, 0.027, { rx: PI / 2, trait: false }));
      ecrire('135', x + 0.42, YC + 1.48, z + 0.076, 0, 0.5, 0.26, { fond: BOIS1 });
      monde.mur(x - 0.8, z, x + 0.8, z, 0.34);
      lumieres.push({ x: 33, y: YC + 2.5, z: -16.3, halo: 0, sol: YC, r: 7, c: '#ffe6c0' }, { x: 40, y: YC + 2.5, z: -16.3, halo: 0, sol: YC, r: 7, c: '#ffe6c0' });
    }
    // ---- la galerie du sud : quatre grands ema peints (des chevaux, un bateau, des guerriers : des aplats de couleur), une longue table, un banc
    {
      const F = faceDe([CLOITRE[0], CLOITRE[1], CLOITRE[3] - 0.3, CLOITRE[3]], 'n');
      const PEINT = [
        [[-0.2, -0.05, 0.3, '#5a4030'], [0.12, 0.18, 0.14, '#5a4030'], [-0.45, -0.3, 0.07, '#5a4030', 'carre'], [0.02, -0.3, 0.07, '#5a4030', 'carre'], [0.5, 0.2, 0.1, ROUGE]],
        [[0, -0.2, 0.34, BLEU, 'carre'], [0, -0.02, 0.3, '#8a5a3a', 'triangle'], [0, 0.22, 0.16, BLC, 'carre']],
        [[-0.4, -0.05, 0.2, ROUGE], [0, -0.05, 0.2, BLEU], [0.4, -0.05, 0.2, '#3a7a5a'], [-0.4, 0.22, 0.09, '#f0c8a6'], [0, 0.22, 0.09, '#f0c8a6'], [0.4, 0.22, 0.09, '#f0c8a6']],
        [[0.1, -0.05, 0.3, BLC], [-0.2, 0.18, 0.14, BLC], [0.36, -0.3, 0.07, BLC, 'carre'], [-0.1, -0.3, 0.07, BLC, 'carre'], [-0.5, 0.22, 0.1, JAUNE]],
      ];
      PEINT.forEach((fig, i) => tablette(F, -8.75 + i * 5, YC + 1.75, 1.9, 1.05, ['#e6d2a8', '#d6c8a8', '#e0cfa6', '#7a5a8a'][i], fig));
      const { x, z } = TABLE;
      a.boite(3.2, 0.06, 0.6, BOIS_BRUT, { x, y: YC + 0.74, z, nuance: 0.03 });
      for (const sx of [-1, 1]) a.boite(0.08, 0.72, 0.5, P.boisFonce, { x: x + sx * 1.45, y: YC + 0.36, z });
      // (dessus : le livre des visiteurs, un pinceau dans son pot)
      a.boite(0.5, 0.04, 0.36, '#f4ecd8', { x: x - 0.5, y: YC + 0.79, z, ry: 0.1, trait: false }).cylindre(0.05, 0.05, 0.12, 8, '#3a342c', { x: x - 0.05, y: YC + 0.83, z: z + 0.1 }).baton([x - 0.05, YC + 0.85, z + 0.1], [x - 0.02, YC + 1.02, z + 0.06], 0.008, '#8a6a3a', 4, { trait: false });
      monde.mur(x - 1.6, z, x + 1.6, z, 0.52);
      const xb = 26, zb = 18.05;
      a.boite(1.9, 0.07, 0.44, BOIS_BRUT, { x: xb, y: YC + 0.445, z: zb });
      for (const u of [-0.8, 0.8]) a.boite(0.1, 0.41, 0.36, P.boisFonce, { x: xb + u, y: YC + 0.205, z: zb });
      // (la dame est assise du côté de l'est : la place libre est à l'ouest)
      bancs.push({ de: [xb - 0.85, zb], a: [xb - 0.3, zb], y: YC + 0.48, cap: PI, vue: -1.77 });   // (adossé au mur de la galerie : la caméra de côté, dans la galerie)
      monde.mur(xb - 0.95, zb, xb + 0.95, zb, 0.36);
      lumieres.push({ x: 30, y: YC + 2.5, z: 16.3, halo: 0, sol: YC, r: 7, c: '#ffe6c0' }, { x: 40, y: YC + 2.5, z: 16.3, halo: 0, sol: YC, r: 7, c: '#ffe6c0' });
    }
    // ---- la galerie du fond : la tablette inachevée (le secret) ; un grand cercle tracé à l'encre, trois creux ronds ; une tablette de chaque côté
    {
      const F = faceDe([CLOITRE[1] - 0.3, CLOITRE[1], CLOITRE[2], CLOITRE[3]], 'o');
      tablette(F, 0, YC + 1.7, 1.5, 1.5, '#e6d6ae', [[0, 0, 0.66, '#3a342c'], [0, 0, 0.63, '#e6d6ae'], ...[0, 1, 2].map((i) => [Math.sin((i * 2 * PI) / 3) * 0.3, Math.cos((i * 2 * PI) / 3) * 0.3, 0.25, '#bfa87a'])]);
      tablette(F, -2.5, YC + 1.75, 1.3, 0.7, BOIS2, [[-0.3, 0, 0.2, BLC], [0.25, 0, 0.2, ROUGE, 'triangle']]);
      tablette(F, 2.5, YC + 1.75, 1.3, 0.7, BOIS1, [[0.3, 0, 0.2, BLC, 'carre'], [-0.25, 0, 0.2, BLEU]]);
      lumieres.push({ x: 52, y: YC + 2.5, z: 0, halo: 0, sol: YC, r: 6, c: '#ffe6c0' });
    }
    poser(a.fin(), 0, 0, { y: 0 });
    // ---- les trois ronds de bois : chacun à sa place tant qu'on ne l'a pas ramassé ; puis sur la tablette, quand on les y a posés
    /** Un rond de bois peint d'une virgule violette (巴), à plat (son dessus vers le haut), en x, z dans l'atelier qa ; tourne : sa virgule tournée d'autant. */
    const rond = (qa, x = 0, z = 0, tourne = 0) => {
      qa.piece(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 18), '#f4ecd8', { x, z, nuance: 0.02 });
      // (une vraie virgule, à plat sur le rond, 4 mm au-dessus : sa tête, sa queue qui s'effile)
      qa.piece(new THREE.ShapeGeometry(formeVirgule(THREE, 0.19), 10), VIOLET, { x, y: 0.024, z, rx: -PI / 2, rz: tourne, trait: false });
    };
    for (const r of RONDS) {
      const [x, y, z] = OU_RONDS[r], d = atelier();
      rond(d);
      const m = aPart(d, x, y, z);
      MAILLE_ROND[r] = m;
      animes.push({ objet: m, maj() { m.visible = !pris[r]; return []; } });
    }
    {
      // (sur la tablette : les trois ronds dans leurs creux, leurs virgules en rond : le blason 左三つ巴)
      const d = atelier();
      [0, 1, 2].forEach((i) => { const t = (i * 2 * PI) / 3; rond(d, Math.cos(t) * 0.3, Math.sin(t) * 0.3, -t); });
      const m = aPart(d, CLOITRE[1] - 0.3 - 0.106, YC + 1.7, 0);
      m.rotation.z = PI / 2;
      animes.push({ objet: m, maj() { m.visible = etatSecret.pose; return []; } });
    }
  }

  // ================================================================ CE QUI ARRÊTE au bord de la cour : la clôture du nord et celle du sud, les azalées au pied du cloître
  monde.mur(-0.4, -10.5, BUREAU[0], -10.5, 0.52); monde.mur(BUREAU[1], -10.5, 13.5, -10.5, 0.52); monde.mur(-0.4, 18.4, 13.5, 18.4, 0.52);
  for (const s of [-1, 1]) monde.mur(13.62, s * 3.7, 13.62, s * 10.5, 0.77);

  // ================================================================ LE BOIS de la colline : des feuillus toujours verts et des cèdres, serrés le long de l'escalier
  if (DX) boisDoux(); else {
    const FEUILLUS = [['#3f7a45', '#4f8a4a', '#356f44'], ['#4a8448', '#5a9a52', '#3f7a45'], ['#3a7048', '#467f46', '#2f6540']];
    const libre = (x, z) => {
      if (x > -3.5 && x < 58.5 && Math.abs(z) < 23) return false;      // la cour, le cloître
      if (x < 3 && Math.abs(z) < 8) return false;                      // l'escalier, et ce qu'on voit d'en haut
      if (x > 33 && x < 53 && z < -22 && z > -34) return false;        // (la clairière d'où l'on regarde les deux toits)
      return terrain(x, z) > 1.2 || x > 10;
    };
    const planter = (x, z, i, loin) => {
      if (!libre(x, z)) return;
      const a = morceau(x, z, loin ? 80 : 40), y = terrain(x, z) - 0.15;
      if (hasard(i, 7.7) > 0.62) a.sugi(x, z, 12 + hasard(i, 8.8) * 7, { y, loin });
      else a.arbreTouffu(x, z, 8 + hasard(i, 9.9) * 6, FEUILLUS[i % 3], { y, loin, graine: hasard(i, 3.1) });
    };
    let i = 0;
    // (près : tous les 6,5 m, un peu de travers)
    for (let x = -54; x <= 84; x += 6.5) for (let z = -52; z <= 52; z += 6.5) { i++; planter(x + (hasard(i, 1.3) - 0.5) * 4.2, z + (hasard(i, 2.6) - 0.5) * 4.2, i, false); }
    // (plus loin, sur les flancs de la colline : tous les 13 m, sans leur détail)
    for (let x = -50; x <= 240; x += 13) for (let z = -108; z <= 108; z += 13) {
      i++;
      if (x <= 87 && Math.abs(z) <= 55) continue;
      const xx = x + (hasard(i, 1.3) - 0.5) * 9, zz = z + (hasard(i, 2.6) - 0.5) * 9;
      if (terrain(xx, zz) > 2.5) planter(xx, zz, i, true);
    }
  }

  /**
   * Le bois du style doux : le long de l'escalier, des camphriers, des érables et de grands cèdres, chacun à sa place, leurs cimes au-dessus des bordures ; dessous, les fougères, les
   * azalées, les pierres moussues, d'autres lanternes de pierre. Plus loin, moins d'arbres et plus grands ; au-delà de la première haie, leur dessin de loin.
   */
  function boisDoux() {
    const VERTS_D = [['#4f8a3a', '#6aa544', '#3f7a38'], ['#3f7440', '#5a9648', '#6ba552'], ['#5d9440', '#83b850', '#4a8440'], ['#2f6a3e', '#47833f', '#5a9548']], ERABLES = [['#7fae48', '#98c058', '#6a9c40'], ['#8fb54c', '#a9c860', '#769f44']];
    const kusu = (x, z, h, i, loin) => morceau(x, z, loin ? 120 : 30).arbreTouffu(x, z, h, VERTS_D[Math.floor(hasard(i, 4.7) * 4)], { y: terrain(x, z) - 0.12, essence: ['ovale', 'penche', 'rond', 'ovale'][Math.floor(hasard(i, 5.3) * 4)], loin, graine: 0.5, large: 0.92 + 0.2 * hasard(i, 1.1), ry: hasard(i, 6.1) * 6.28, sorte: 'persistant', tronc: ['#7a5f49', '#6a5442', '#86705a'][i % 3] });
    const momiji = (x, z, h, i) => morceau(x, z, 30).arbreTouffu(x, z, h, ERABLES[i % 2], { y: terrain(x, z) - 0.1, essence: i % 2 ? 'erable' : 'erable2', large: 1.1, ry: hasard(i, 6.1) * 6.28, sorte: 'houppierErable', tronc: '#6e5a48' });
    const sugi = (x, z, h, i, loin) => morceau(x, z, loin ? 120 : 30).sugi(x, z, h, { y: terrain(x, z) - 0.15, loin, vert: '#4c7f45', vertFonce: '#3d6f42', rTronc: 0.24 + 0.014 * h, l0: 0.25 });
    let i = 0;
    // (près du haut, rien ne dépasse la cour : de ses deux bancs et de sa balustrade, on voit la ville)
    const vue = (x, z) => YH + 1.1 - terrain(x, z);
    // ---- les deux haies de l'escalier (la porte reste dans la trouée, vue d'en bas ; la ville aussi, vue d'en haut)
    for (const s of [-1, 1]) {
      for (let x = -55.5; x < -2; x += 6.3) {
        i++;
        const xx = x + (hasard(i, 1.3) - 0.5) * 2.4 + (s > 0 ? 2 : 0), z = s * (7.9 + 1.5 * hasard(i, 2.6)), k = (i * 5 + (s > 0 ? 1 : 0)) % 7;
        if (xx > -27) { if (xx < -11) momiji(xx, z + s * 1.2, Math.min(7.4, vue(xx, z)), i); continue; }
        if (k === 2 || k === 5) momiji(xx, z, 6.4 + 1.6 * hasard(i, 9.9), i); else if (k === 4) sugi(xx, z + s * 1.6, Math.min(15 + 4 * hasard(i, 8.8), vue(xx, z)), i); else kusu(xx, z + s * 0.6, 9 + 3.2 * hasard(i, 9.9), i);
      }
      for (let x = -52; x < 0; x += 7.6) { i++; const xx = x + (hasard(i, 1.3) - 0.5) * 3, z = s * (15.2 + 2.4 * hasard(i, 2.6)); if (xx > -30) { if (vue(xx, z) > 4.5) (i % 2 ? momiji : kusu)(xx, z, vue(xx, z), i); continue; } if (hasard(i, 7.7) > 0.45) sugi(xx, z, Math.min(16 + 6 * hasard(i, 8.8), vue(xx, z) + 1.5), i); else kusu(xx, z, Math.min(12 + 3 * hasard(i, 9.9), vue(xx, z) + 1), i); }
      for (let x = -48; x < 2; x += 9.4) { i++; const xx = x + (hasard(i, 1.3) - 0.5) * 4, z = s * (24 + 3 * hasard(i, 2.6)); if (xx > -26) { kusu(xx, z, 9 + 4 * hasard(i, 9.9), i); continue; } if (hasard(i, 7.7) > 0.5) sugi(xx, z, 17 + 6 * hasard(i, 8.8), i); else kusu(xx, z, 13 + 3 * hasard(i, 9.9), i); }
    }
    // ---- autour de la cour et du cloître : de grands arbres dont les cimes passent au-dessus des toits
    const clairiere = (x, z) => x > 29 && x < 57 && z < -20 && z > -38;   // (d'où l'on regarde les deux toits du sanctuaire)
    for (const s of [-1, 1]) for (let x = 2; x < 62; x += 7.4) { i++; const xx = x + (hasard(i, 1.3) - 0.5) * 3, z = s * (24.2 + 2.6 * hasard(i, 2.6)); if (clairiere(xx, z)) continue; if (hasard(i, 7.7) > 0.5) sugi(xx, z, 15 + 5 * hasard(i, 8.8), i); else kusu(xx, z, 12 + 3 * hasard(i, 9.9), i); }
    for (let z = -20; z <= 20; z += 7.6) { i++; const xx = 61.5 + 3 * hasard(i, 1.3); if (hasard(i, 7.7) > 0.4) sugi(xx, z, 17 + 5 * hasard(i, 8.8), i); else kusu(xx, z, 13 + 3 * hasard(i, 9.9), i); }
    // ---- plus loin, sur les flancs de la colline : leur dessin de loin
    for (let x = -50; x <= 150; x += 11) for (let z = -104; z <= 104; z += 11) {
      i++;
      const xx = x + (hasard(i, 1.3) - 0.5) * 7, zz = z + (hasard(i, 2.6) - 0.5) * 7;
      if ((xx < 71 && Math.abs(zz) < 31) || clairiere(xx, zz) || terrain(xx, zz) < 2.5) continue;
      if (hasard(i, 7.7) > 0.5) sugi(xx, zz, 15 + 7 * hasard(i, 8.8), i, true); else kusu(xx, zz, 11 + 5 * hasard(i, 9.9), i, true);
    }
    // ---- le sous-bois, le long des bordures : des fougères, des azalées, des pierres moussues, des herbes ; et d'autres lanternes de pierre
    const pris2 = [];
    for (const v of VOLEES) for (const s of [-1, 1]) for (const f of [0.14, 0.5, 0.86]) {
      // (le style doux, 2026-12-27 : la première paire 80 cm plus haut ; celle de gauche était dans le pied d'un arbre)
      const x = v.x0 + LV * f + (LAMPES && v === VOLEES[0] && f === 0.14 ? 0.8 : 0), z = s * 5.0, y = terrain(x, z);
      pris2.push([x, z, 1.05]);
      if (f === 0.5) continue;   // (celle du milieu y est déjà)
      const m = morceau(x, z, 30);
      if (LAMPES) lanterneDeTalus(m, x, y, z, 1.6); else m.boite(1.0, 0.5, 1.0, PIERRE_F, { x, y: y - 0.05, z, nuance: 0.04 }).lanterne(x, z, 6.4, y + 0.2);
      lumieres.push({ x, y: y + (LAMPES ? 1.3 : 1.45), z, halo: 0.28, sol: y, r: 3.2 });
    }
    for (const [x, z] of RATELIERS) pris2.push([x, z, 1.7]);
    for (const s of [-1, 1]) for (let x = X_PIED + 0.9, j = 0; x < -1; x += 0.95 + 0.5 * hasard(j, s), j++) {
      const z = s * (4.45 + (j % 3) * 0.85 + 0.6 * hasard(j, 4 + s)), t = hasard(x * 1.7, z * 2.3), y = terrain(x, z), a = morceau(x, z, 30);
      if (pris2.some(([a1, b1, r1]) => Math.hypot(a1 - x, b1 - z) < r1)) continue;
      if (t < 0.46) D.fougere(a, x, y - 0.02, z, 0.62 + 0.35 * hasard(j, 9), 8, { pente: 0.367 });
      else if (t < 0.66) D.coussin(a, x, y - 0.02, z, 0.5 + 0.22 * hasard(j, 7), t < 0.6 ? { fleurs: j % 2 ? ['#e8567e', '#f07a9a'] : ['#f6eef0', '#ffffff'] } : {});
      else if (t < 0.86) D.pierre(a, t < 0.76 ? 'dresse' : 'couche', x, y - 0.12, z, 0.34 + 0.24 * hasard(j, 5), { mousse: 0.62 });
      else D.lames(a, x, y, z, 0.6 + 0.3 * hasard(j, 3), 16);
    }
    for (const s of [-1, 1]) for (let x = X_PIED + 2, j = 0; x < -2; x += 2.3, j++) {
      const z = s * (8 + 4.5 * hasard(j, 14 + s)), t = hasard(x * 1.7, z * 2.3), y = terrain(x, z), a = morceau(x, z, 30);
      if (t < 0.6) D.fougere(a, x, y - 0.02, z, 0.8 + 0.4 * hasard(j, 9), 8, { pente: 0.367 }); else D.pierre(a, 'dresse', x, y - 0.2, z, 0.5 + 0.4 * hasard(j, 5), { mousse: 0.7 });
    }
    // ---- des feuilles tombées sur les marches, surtout dans les coins
    for (const [iv, v] of VOLEES.entries()) {
      const pts = [];
      for (let j = 0; j < 90; j++) { const k = Math.floor(hasard(j, iv + 0.7) * N1), c = hasard(j, iv + 5.1), z = (hasard(iv, j) > 0.5 ? 1 : -1) * (j % 4 ? 3.42 - 0.8 * c * c : 0.6 + 2.6 * c); pts.push([v.x0 + (k + 0.25 + 0.55 * hasard(j, 2.2)) * GIRON, v.h0 + (k + 1) * CONTRE + 0.006, z]); }
      D.feuilles(morceau(v.x0 + LV / 2, 4, 30), pts);
    }
  }

  // ================================================================ La cour du style doux : l'allée de pierre, les pas japonais, ce qui pousse le long de la clôture ; un érable dans l'angle
  if (DX) {
    const a = morceau(6, 4, 20), Y = YH + 0.05, usure = (x, z) => 0.3 + 0.7 * Math.exp(-((z / 1.1) ** 2));
    D.dallage(a, 0.12, 12.78, -1.6, 1.6, Y, { usure, large: [0.5, 0.72], long: [0.6, 1.2] });
    for (const s of [-1, 1]) D.dallage(a, 0.12, 12.78, s < 0 ? -1.92 : 1.63, s < 0 ? -1.63 : 1.92, Y + 0.01, { large: [0.29, 0.29], long: [0.7, 1.5], tons: [['#a39a86', '#d0c4ab'], ['#978d7a', '#c2b59b']] });
    // (des pas japonais, de l'allée au bassin et au guichet)
    for (const [x0, z0, x1, z1, n] of [[4.2, 2.45, 4.5, 6.7, 6], [7.9, -2.45, 7.1, -9.6, 9], [8.6, 2.5, 10.9, 6.2, 6]]) for (let i = 0; i < n; i++) {
      const f = i / (n - 1), x = x0 + (x1 - x0) * f + (i % 2 ? 0.16 : -0.16), z = z0 + (z1 - z0) * f, r = 0.3 + 0.07 * hasard(i, x0), pos = [];
      for (let k = 0; k < 9; k++) { const q = (u) => { const an = (u / 9) * 6.2832, e = r * (0.9 + 0.2 * hasard(u % 9, i + x0)); return [x + Math.cos(an) * e * 1.15, Y - 0.004, z + Math.sin(an) * e * 0.9]; }; pos.push(x, Y + 0.008, z, ...q(k + 1), ...q(k)); }
      a.piece(D.geo(pos), '#b9b4a8', { parSommet: (px, py, pz) => ['#a89c86', '#d6cab0', 0.4 + 0.6 * hasard(i, 3)], nuance: 0, trait: false });
    }
    // ---- derrière la balustrade de l'ouest, au bord du talus : des azalées en fleurs et des fougères, plus basses qu'elle ; la ville reste dégagée
    for (const s of [-1, 1]) for (let z = DEMI + 1.7, j = 0; z < (s < 0 ? 10.4 : 18); z += 0.95 + 0.4 * hasard(j, s), j++) {
      const x = -1.35 - 0.5 * hasard(j, 6 + s), zz = s * z, y = terrain(x, zz), b = morceau(-10, zz, 30);
      if (j % 3 === 1) D.fougere(b, x, y, zz, 0.85, 9, { pente: 0.3 }); else D.coussin(b, x, y, zz, 0.62, { sy: 1.5, fleurs: j % 2 ? ['#e8567e', '#f28aa6'] : ['#ffffff', '#f6eef0'], n: 20 });
    }
    // ---- dans l'angle du sud-est, un massif : un érable, une lanterne de pierre, des fougères
    {
      const x = 12.15, z = 16.9, h = D.massif(a, x, YH, z, 1.15, 1.15, { e: 3, monde, haut: 0.22 });
      a.arbreTouffu(x - 0.35, z + 0.3, 5.0, ['#7fae48', '#98c058', '#6a9c40'], { y: YH + 0.2, essence: 'erable2', large: 0.72, ry: 1.1, sorte: 'houppierErable', tronc: '#6e5a48' });
      if (LAMPES) LAMPES.lanternePierre(a, x + 0.45, h(x + 0.45, z - 0.4), z - 0.4, 1.45, { mousse: 0.6 }); else a.lanterne(x + 0.45, z - 0.4, 4.6, h(x + 0.45, z - 0.4)); lumieres.push({ x: x + 0.45, y: YH + 1.15, z: z - 0.4, halo: 0.24, sol: YH, r: 2.6 });
      for (const [u, v] of [[-0.8, -0.1], [-0.2, -0.75], [0.75, 0.45]]) D.fougere(a, x + u, h(x + u, z + v) - 0.02, z + v, 0.45, 8);
    }
    // ---- autour de la cour, dehors : de quoi habiller le pied de la clôture du sud et le bois du nord
    for (let x = 0.6, j = 0; x < 13; x += 1.15, j++) { const z = 19.3 + 0.4 * hasard(j, 2), y = terrain(x, z), b = morceau(x, 25, 30); if (j % 3) D.fougere(b, x, y, z, 0.9, 8); else D.coussin(b, x, y, z, 0.6); }
    // ---- la clairière d'où l'on regarde les deux toits : des fougères et des pierres, plus de terre nue
    for (let j = 0; j < 46; j++) { const x = 31 + 25 * hasard(j, 1.3), z = -20.9 - 5.2 * hasard(j, 2.9), y = terrain(x, z), b = morceau(x, -25, 30); if (hasard(j, 4) < 0.62) D.fougere(b, x, y - 0.02, z, 0.7 + 0.4 * hasard(j, 5), 8); else if (hasard(j, 4) < 0.84) D.coussin(b, x, y, z, 0.6 + 0.3 * hasard(j, 5)); else D.pierre(b, 'dresse', x, y - 0.12, z, 0.4 + 0.3 * hasard(j, 6)); }
  }

  // ================================================================ LES GRELOTS de la course (鈴) : un poteau vermillon sur la bordure de chaque palier, sa grappe de grelots dorés
  const GRELOTS = [
    { x: VOLEES[0].x0 + LV + 0.55, z: -(DEMI + 0.2), y: VOLEES[1].h0, t: 9 },
    { x: VOLEES[1].x0 + LV + 0.55, z: DEMI + 0.2, y: VOLEES[2].h0, t: 9 },
  ];
  {
    const a = atelier();
    for (const g of GRELOTS) {
      const s = Math.sign(g.z);
      g.zs = g.z - s * 0.5;   // (là où pend la grappe, au-dessus des marches)
      a.boite(0.12, 1.62, 0.12, VERMILLON, { x: g.x, y: g.y + 0.7 + 0.81, z: g.z }).boite(0.1, 0.1, 0.66, VERMILLON, { x: g.x, y: g.y + 2.2, z: g.z - s * 0.28 }).boite(0.22, 0.06, 0.22, o.CUIVRE_F, { x: g.x, y: g.y + 2.35, z: g.z });
      const d = atelier();
      d.baton([0, 0, 0], [0, -0.14, 0], 0.012, '#c8402c', 5, { trait: false });
      for (let i = 0; i < 6; i++) { const t = (i / 6) * 2 * PI; d.boule(0.045, OR, { x: Math.cos(t) * 0.065, y: -0.19 - (i % 2) * 0.075, z: Math.sin(t) * 0.065 }, 1); }
      d.boite(0.04, 0.3, 0.01, '#c8402c', { x: -0.022, y: -0.42, trait: false }).boite(0.04, 0.26, 0.01, BLANC, { x: 0.022, y: -0.4, z: 0.012, trait: false });
      const m = aPart(d, g.x, g.y + 2.15, g.zs);
      animes.push({ objet: m, maj(dt) { g.t += dt; m.rotation.x = g.t < 4 ? 0.5 * Math.sin(g.t * 11) * Math.exp(-g.t * 1.8) : 0; return []; } });
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ Les gens, ce qu'on fait
  const passants = [];
  {
    const PEAUX = ['#f4d0b0', '#ecc4a0', '#e0b48c', '#f0c8a6'], NOIRC = '#2a2226', BRUNC = '#4a3428', GRISC = '#8a8680', BLANCC = '#d8d4cc';
    const habit = (haut, bas, q) => ({ haut, manches: 'longues', bas: { sorte: 'pantalon', c: bas }, chaussures: '#2f2c30', semelle: '#2f2c30', ...q });
    const kimono = (c, ceinture, q) => ({ haut: c, manches: 'kimono', col: '#f4efe2', bas: { sorte: 'jupe', c }, ceinture, chaussures: '#c8a868', semelle: '#8a6a3a', ...q });
    passants.push(
      // ---- la rue du bas
      { id: 'shafu', ...(DX ? { x: POUSSE.x + 2.2, z: POUSSE.z - 1.25, cap: -PI / 2 - 0.35 } : { x: POUSSE.x + 2.6, z: POUSSE.z - 0.9, cap: 0.5 }), tenue: { taille: 1.06, peau: PEAUX[2], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'bandeau', c: '#c8402c' }, haut: '#22304a', manches: 'courtes', col: '#f4f0e6', bas: { sorte: 'short', c: '#22304a' }, chaussures: '#22304a', semelle: '#22304a' } },
      { id: 'ecolier', x: X_PIED - 2.4, z: -2.5, cap: -PI / 2, tenue: { taille: 0.72, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'ecolier', c: '#f2c443' }, haut: '#f4f2ea', manches: 'courtes', bas: { sorte: 'short', c: '#2a3550' }, chaussures: '#f4f2ea', semelle: '#c8402c', sac: { sorte: 'randoseru', c: '#2f4a7a', c2: '#1f2a4a' } } },
      { id: 'obaasan', x: -64.9, z: 4.05, cap: PI, assis: 0.48, tenue: kimono('#7a6a8a', '#d8cdb8', { taille: 0.88, peau: PEAUX[3], cheveux: BLANCC, coiffure: 'chignon', yeux: 'plisses' }) },
      { id: 'promeneur', ...(DX ? { x: -95.2, z: 2.3, cap: PI / 2, ronde: [[-95.2, 2.3], [-91.2, 2.3], [-91.2, 1.3], [-95.2, 1.3]] } : { x: -88, z: 3.0, cap: PI / 2, ronde: [[-88, 3.0], [-68, 3.0], [-68, 2.0], [-88, 2.0]] }), vitesse: 0.7, attente: [4, 9], tenue: kimono('#4a5a4a', '#e8dcc0', { taille: 1.06, peau: PEAUX[1], cheveux: GRISC, coiffure: 'court' }) },
      // ---- l'escalier
      { id: 'grimpeur', x: VOLEES[2].x0 - PALIER / 2, z: -2.4, cap: -PI / 2, tenue: habit('#6a8a9a', '#4a4a56', { taille: 1.05, peau: PEAUX[1], cheveux: BRUNC, coiffure: 'court', manches: 'courtes', sac: { sorte: 'dos', c: '#b8552e' } }) },
      // ---- la cour
      { id: 'photographe', x: 1.25, z: -5.2, cap: -PI / 2, tenue: habit('#6a7a5a', '#4a4a56', { taille: 1.07, peau: PEAUX[1], cheveux: GRISC, chapeau: { sorte: 'bob', c: '#d8cdb8' }, appareil: true }) },
      { id: 'allumeur', x: 11.1, z: -6.4, cap: -1.1, tenue: { taille: 1.0, peau: PEAUX[2], cheveux: GRISC, coiffure: 'court', haut: '#f4f0e6', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: '#6a8a6a' }, chaussures: '#f4efe2', semelle: '#c8a868', yeux: 'plisses' } },
      { id: 'miko', x: GUICHET.x, z: GUICHET.z - 0.75, cap: 0, tenue: { taille: 0.96, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'queue', haut: '#f6f3ea', manches: 'kimono', col: '#c8402c', bas: { sorte: 'hakama', c: '#c8402c' }, chaussures: '#f4efe2', semelle: '#c8a868' } },
      { id: 'touriste', x: 11.2, z: 8.3, cap: 1.9, tenue: habit('#d86a8a', '#e8e0cc', { taille: 0.97, peau: PEAUX[0], cheveux: BRUNC, coiffure: 'queue', chapeau: { sorte: 'paille', c: '#e8d8a8', c2: '#c8402c' } }) },
      { id: 'fidele', ...(DX ? { x: 8.4, z: 2.0, cap: PI / 2, ronde: [[8.4, 2.0], [12.2, 2.0], [12.2, -2.0], [8.4, -2.0]] } : { x: 4.6, z: 2.0, cap: PI / 2, ronde: [[4.6, 2.0], [12.4, 2.0], [12.4, -2.0], [4.6, -2.0]] }), vitesse: 0.65, attente: [5, 10], tenue: habit('#b8869a', '#5a5a66', { taille: 0.94, peau: PEAUX[3], cheveux: GRISC, coiffure: 'chignon' }) },
      // ---- le cloître
      { id: 'guji', x: 24.4, z: -6.2, cap: -PI / 2 + 0.5, tenue: { taille: 1.05, peau: '#e8bf98', cheveux: '#3a3a3a', coiffure: 'court', chapeau: { sorte: 'eboshi', c: '#1e1e22' }, haut: '#f4f0e6', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: VIOLET }, chaussures: '#1e1e22', semelle: '#1e1e22', yeux: 'plisses' } },
      { id: 'wasan', x: 34.6, z: -16.2, cap: -PI / 2, tenue: habit('#5a5a4a', '#3a3a34', { taille: 1.0, peau: PEAUX[1], cheveux: GRISC, coiffure: 'court', col: '#f4f0e6', lunettes: true }) },
      { id: 'lyceen', x: 41.7, z: -16.5, cap: PI, tenue: { taille: 0.98, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'court', haut: '#22283a', manches: 'longues', col: '#f4f2ea', bas: { sorte: 'pantalon', c: '#22283a' }, chaussures: '#2a2226', semelle: '#2a2226', sac: { sorte: 'dos', c: '#3a4a5a' } } },
      { id: 'dame', x: 26.35, z: 18.05, cap: PI, assis: YC + 0.48, tenue: kimono('#8aa0b8', '#f2e2b0', { taille: 0.93, peau: PEAUX[3], cheveux: GRISC, coiffure: 'chignon' }) },
    );
  }

  // ---------------------------------------------------------------- Ce qu'on peut faire (tout passe par `jeu`)
  const comp = (jeu, cle) => jeu.dire(jeu.tx(cle)[jeu.compagnon], 'compagnon');
  const parler = (id) => ({ id, passant: id, verbe: 'parler', action: (jeu) => jeu.dire(jeu.txn(id), id) });
  /** L'allumeur de lanternes : le soir, ou le matin. */
  const soirOuMatin = async (jeu) => {
    const r = await jeu.choisir(jeu.tx(jeu.estNuit ? 'allumeurMatin' : 'allumeurSoir'), [jeu.t('oui'), jeu.t('non')], 'allumeur');
    if (r !== 0) return;
    for (let i = 0; i < 3; i++) { jeu.son('claque', { force: 0.5 }); await jeu.attendre(420); }
    await jeu.nuit(!jeu.estNuit);
  };
  /** Un des trois ronds de bois du secret : on le ramasse. */
  const ramasser = async (jeu, r) => {
    if (pris[r]) return;
    await jeu.saisir();
    jeu.voirIndice(`tomoe-${r}`);
    pris[r] = true;
    jeu.son('oiseau/trouve');
    await jeu.trouver(null, { dit: jeu.tx(`rond_${r}`) });
    await jeu.dire(jeu.tx(RONDS.every((q) => pris[q]) ? 'rondTous' : 'rondTablette'));
  };

  /**
   * Le petit jeu : la course des grelots. Du pied de l'escalier à la cour, 135 marches ; en chemin, faire sonner le grelot du premier
   * palier (au nord) et celui du second (au sud) : il suffit de passer dessous. Le temps compte. L'écolier donne le départ ; puis on est
   * libre (une action tient le voyageur immobile : c'est ce qui suit, à chaque image, qui compte le temps et qui voit l'arrivée).
   */
  const COURSE = { active: false, t: 0, vu: [false, false], jeu: null, affiche: 0, faite: false }, T_OR = 15, T_ARGENT = 20;   // (mesuré, outils/balade/voyage_isaniwa.py : 12,0 s en courant au plus court, 23,0 s en marchant)
  let virgule = false;
  const secondes = (t) => t.toFixed(1).replace('.', virgule ? ',' : '.');
  const finCourse = async (jeu, issue) => {
    jeu.aide(null);
    const t = COURSE.t;
    if (issue === 'ok') {
      jeu.son('oiseau/arrivee');
      await jeu.attendre(700);
      const avant = lireRecord('isaniwaMontee'), record = avant == null || t < avant;
      if (record) ecrireRecord('isaniwaMontee', Math.round(t * 10) / 10);
      await jeu.dire(jeu.tx('courseTemps')(secondes(t), t <= T_OR ? 0 : t <= T_ARGENT ? 1 : 2));
      await jeu.dire(jeu.tx(record ? (avant == null ? 'courseRecord1' : 'courseRecord') : 'courseRecordNon')(secondes(record ? t : avant)));
      if (!COURSE.faite) { COURSE.faite = true; await comp(jeu, 'courseCompagnon'); }
    } else {
      jeu.son('oiseau/rate');
      await jeu.attendre(500);
      await jeu.dire(jeu.tx(issue === 'cloche' ? 'courseCloche' : issue === 'lent' ? 'courseLent' : 'courseParti'));
    }
    jeu.chrono(null);
  };
  animes.push({
    objet: new THREE.Group(),
    maj(dt, temps, c) {
      const C = COURSE;
      if (!C.active || !c || !c.joueur) return [];
      const j = c.joueur;
      C.t += dt;
      GRELOTS.forEach((g, i) => {
        if (C.vu[i] || Math.hypot(j.x - g.x, j.z - g.zs) > 1.5) return;
        C.vu[i] = true; g.t = 0;
        C.jeu.son('oiseau/grelots', { force: 2.4 }); C.jeu.son('cloche', { force: 0.3 });
      });
      if ((C.affiche -= dt) <= 0) { C.affiche = 0.08; C.jeu.chrono(`<b>${secondes(C.t)} s</b> · ${C.vu.filter(Boolean).length}/2`); }
      const fini = j.x >= 0.2 && Math.abs(j.z) < DEMI + 1, lent = C.t > 150, parti = j.x < X_PIED - 14;
      if (fini || lent || parti) { C.active = false; c.scene((jeu) => finCourse(jeu, fini ? (C.vu.every(Boolean) ? 'ok' : 'cloche') : lent ? 'lent' : 'parti')); }
      return [];
    },
  });
  const lancerCourse = async (jeu) => {
    const r = await jeu.choisir(jeu.tx(lireRecord('isaniwaMontee') != null ? 'ecolierEncore' : 'ecolier'), [jeu.t('oui'), jeu.t('non')], 'ecolier');
    if (r !== 0) return;
    await jeu.dire(jeu.tx('courseConsigne'), 'ecolier');
    virgule = jeu.tx('virgule') === ',';
    jeu.placer(X_PIED - 1.3, -1.6, PI / 2);
    Object.assign(COURSE, { active: false, t: 0, vu: [false, false], jeu, affiche: 0 });
    for (const c of ['3', '2', '1']) { jeu.chrono(`<b>${c}</b>`); jeu.son('oiseau/top'); await jeu.attendre(650); }
    jeu.son('oiseau/depart');
    jeu.aide(jeu.tx('courseAide'));
    COURSE.active = true;
  };

  const iBancs = interactionsBancs(bancs);
  const interactions = [
    parler('obaasan'), parler('grimpeur'), parler('photographe'), parler('miko'), parler('touriste'), parler('guji'), parler('wasan'), parler('lyceen'), parler('dame'), parler('promeneur'), parler('fidele'),
    { id: 'ecolier', passant: 'ecolier', verbe: 'parler', action: lancerCourse },
    { id: 'allumeur', passant: 'allumeur', verbe: 'parler', action: soirOuMatin },
    {
      // le tireur du pousse-pousse : il ramène à la place Hōjōen de Dōgo Onsen
      id: 'shafu', passant: 'shafu', verbe: 'parler',
      async action(jeu) {
        if (!jeu.peutPartir('dogo')) { await jeu.dire(jeu.tx('shafuBientot'), 'shafu'); return; }
        const r = await jeu.choisir(jeu.txn('shafu'), [jeu.t('oui'), jeu.t('non')], 'shafu');
        if (r !== 0) { await jeu.dire(jeu.tx('shafuNon'), 'shafu'); return; }
        await jeu.dire(jeu.tx('shafuOui'), 'shafu');
        await jeu.partir('dogo', { moyen: 'pousse' });
      },
    },
    {
      // en haut de l'escalier (le tampon) : on se retourne ; les 135 marches, la ville jusqu'à la mer
      id: 'ishidan', x: 1.1, z: 0, rayon: 1.5, haut: 1.3, verbe: 'regarder', vers: [-6, 0], tampon: 'ishidan', si: () => !COURSE.active,
      async action(jeu) {
        jeu.cacherVoyageur(true);
        jeu.cadrer({ de: [3.2, YH + 3.4, 0], vers: [-70, 0, 0], champ: 46 });
        await jeu.attendre(900);
        await jeu.dire(jeu.txn('ishidan'));
        jeu.cadrer(null);
        jeu.cacherVoyageur(false);
        if (!jeu.aTampon('ishidan')) { await jeu.tampon('ishidan'); await comp(jeu, 'ishidanCompagnon'); }
      },
    },
    {
      // le bassin (le tampon) : on se rince les mains, la gauche, la droite, la bouche
      id: 'temizu', x: CHOZU.x + 0.25, z: CHOZU.z - 1.0, rayon: 1.2, haut: 1.2, verbe: 'laver', vers: [CHOZU.x + 0.25, CHOZU.z], tampon: 'temizu',
      async action(jeu) {
        jeu.son('plouf', { force: 0.4 });
        await jeu.attendre(600);
        jeu.son('plouf', { force: 0.3 });
        await jeu.attendre(700);
        await jeu.dire(jeu.tx('temizu'));
        if (!jeu.aTampon('temizu')) { await jeu.tampon('temizu'); await comp(jeu, 'temizuCompagnon'); }
      },
    },
    {
      // la porte à étage (le tampon) : sa plaque aux lettres d'or, où le nom s'écrit avec 尓
      id: 'romon', x: 10.4, z: 0, rayon: 1.4, haut: 1.4, verbe: 'regarder', vers: [14.5, 0], tampon: 'romon',
      async action(jeu) {
        jeu.cacherVoyageur(true);
        jeu.cadrer({ de: [5.2, YC + E1 + 2.4, 0.4], vers: [15.2, YC + E1 + 1.3, 0], champ: 44 });
        await jeu.attendre(900);
        await jeu.dire(jeu.tx('romon'));
        jeu.cadrer(null);
        jeu.cacherVoyageur(false);
        if (!jeu.aTampon('romon')) { await jeu.tampon('romon'); await comp(jeu, 'romonCompagnon'); }
      },
    },
    {
      // devant le pavillon des prières (le tampon) : une pièce, deux claquements de mains ; puis les deux toits du sanctuaire, vus de côté
      id: 'sanpai', x: SAISEN.x - 0.95, z: 0, rayon: 1.4, haut: 1.3, verbe: 'prier', vers: [SAISEN.x, 0], tampon: 'sanpai',
      async action(jeu) {
        await jeu.prier({ dit: jeu.tx('sanpai') });
        const debout = window.innerHeight > window.innerWidth;
        await jeu.fondu(true);
        jeu.cacherVoyageur(true);
        jeu.cadrer({ de: [GEDEN[1], YC + 7.2, -27.5], vers: [GEDEN[1], YC + 4.6, 0], champ: debout ? 74 : 40 });
        await jeu.attendre(300);
        await jeu.fondu(false);
        await jeu.dire(jeu.tx('hachiman'));
        await jeu.fondu(true);
        jeu.cadrer(null);
        jeu.cacherVoyageur(false);
        await jeu.attendre(250);
        await jeu.fondu(false);
        if (!jeu.aTampon('sanpai')) { await jeu.tampon('sanpai'); await comp(jeu, 'sanpaiCompagnon'); }
      },
    },
    {
      // la tablette d'exercice de la galerie du nord (le tampon) : un problème, comme sur les tablettes de mathématiques
      id: 'sangaku', x: EXERCICE.x, z: EXERCICE.z + 1.0, rayon: 1.3, haut: 1.4, verbe: 'lire', vers: [EXERCICE.x, EXERCICE.z], tampon: 'sangaku',
      async action(jeu) {
        if (jeu.aTampon('sangaku')) { await jeu.dire(jeu.tx('sangakuDeja')); return; }
        await jeu.dire(jeu.tx('sangakuLire'));
        const r = await jeu.choisir(jeu.tx('sangakuQuestion'), jeu.tx('sangakuChoix'));
        if (r !== 1) { jeu.son('oiseau/rate'); await jeu.dire(jeu.tx('sangakuFaux')); return; }
        jeu.son('pinceau');
        await jeu.dire(jeu.tx('sangakuJuste'));
        await jeu.tampon('sangaku');
        await comp(jeu, 'sangakuCompagnon');
      },
    },
    // ---- le secret : les trois ronds de bois (on les voit de loin, à leur place), la tablette inachevée de la galerie du fond
    { id: 'rond-eau', x: OU_RONDS.eau[0], z: CHOZU.z + 1.0, rayon: 1.0, haut: 1.0, verbe: 'ramasser', vers: [OU_RONDS.eau[0], OU_RONDS.eau[2]], objet: () => MAILLE_ROND.eau, si: () => !pris.eau, action: (jeu) => ramasser(jeu, 'eau') },
    { id: 'rond-palier', x: OU_RONDS.palier[0], z: DEMI - 0.75, rayon: 1.1, haut: 1.0, verbe: 'ramasser', vers: [OU_RONDS.palier[0], OU_RONDS.palier[2]], objet: () => MAILLE_ROND.palier, si: () => !pris.palier && !COURSE.active, action: (jeu) => ramasser(jeu, 'palier') },
    { id: 'rond-table', x: OU_RONDS.table[0], z: TABLE.z - 0.7, rayon: 1.0, haut: 1.0, verbe: 'ramasser', vers: [OU_RONDS.table[0], OU_RONDS.table[2]], objet: () => MAILLE_ROND.table, si: () => !pris.table, action: (jeu) => ramasser(jeu, 'table') },
    {
      id: 'tablette', x: TABLETTE.x - 1.1, z: 0, rayon: 1.4, haut: 1.5, verbe: 'regarder', vers: [TABLETTE.x, 0],
      async action(jeu) {
        // (la caméra dans la galerie, de trois quarts : derrière le voyageur, elle serait dans la cour, un poteau rond en plein milieu)
        const debout = window.innerHeight > window.innerWidth;
        jeu.cacherVoyageur(true);
        jeu.cadrer({ de: [TABLETTE.x - 3.3, YC + 1.75, 1.4], vers: [TABLETTE.x, YC + 1.68, 0], champ: debout ? 62 : 40 });
        await jeu.attendre(700);
        const fin = () => { jeu.cadrer(null); jeu.cacherVoyageur(false); };
        if (jeu.secretTrouve('tomoe')) { etatSecret.pose = true; await jeu.dire(jeu.tx('tabletteFini')); fin(); return; }
        if (!RONDS.every((r) => pris[r])) { await jeu.dire([...jeu.tx('tablette'), ...RONDS.map((r) => jeu.tx(pris[r] ? `fait_${r}` : `afaire_${r}`)[0])]); fin(); return; }
        await jeu.dire(jeu.tx('tablettePoser'));
        for (let i = 0; i < 3; i++) { jeu.son('creux', { force: 0.6 }); await jeu.attendre(380); }
        etatSecret.pose = true;
        jeu.son('magie');
        await jeu.attendre(900);
        await jeu.dire(jeu.tx('tabletteTrois'));
        fin();
        await comp(jeu, 'tomoeCompagnon');
        await jeu.dire(jeu.tx('tomoeKoban'));
        await jeu.trouverSecret('tomoe');
      },
    },
    // ---- ce qu'on regarde, ce qu'on lit
    { id: 'pilier', x: X_PIED - 1.6, z: -3.3, rayon: 1.3, haut: 1.4, verbe: 'lire', vers: [X_PIED - 0.45, -4.05], action: (jeu) => jeu.dire(jeu.tx('pilier')) },
    { id: 'camphrier', x: CAMPHRIER.x - 1.9, z: CAMPHRIER.z - 1.9, rayon: 1.5, haut: 1.4, verbe: 'regarder', vers: [CAMPHRIER.x, CAMPHRIER.z], action: (jeu) => jeu.dire(jeu.tx('camphrier')) },
    { id: 'ema', x: 11.3, z: 6.2, rayon: 1.2, haut: 1.3, verbe: 'lire', vers: [12.5, 6.2], action: (jeu) => jeu.dire(jeu.tx('ema')) },
    { id: 'lanternes', x: 11.2, z: -8.4, rayon: 1.2, haut: 1.4, verbe: 'regarder', vers: [12.45, -8.4], action: (jeu) => jeu.dire(jeu.txn('lanternes')) },
    { id: 'vieille', x: 30.75, z: -17.4, rayon: 1.3, haut: 1.5, verbe: 'regarder', vers: [30.75, -18.7], action: (jeu) => jeu.dire(jeu.tx('vieille')) },
    { id: 'grandsEma', x: 38.25, z: 17.3, rayon: 1.4, haut: 1.5, verbe: 'regarder', vers: [38.25, 18.7], action: (jeu) => jeu.dire(jeu.tx('grandsEma')) },
    { id: 'tokiwa', x: 27.3, z: 8.75, rayon: 1.3, haut: 1.3, verbe: 'regarder', vers: [31, 10.9], action: (jeu) => jeu.dire(jeu.tx('tokiwa')) },
    ...iBancs,
  ];
  const actionBete = async (jeu, b) => jeu.dire(jeu.tx(b.id) || jeu.tx(b.sorte));

  finirDecor();
  // (le style doux : on arrive un peu plus bas dans la rue ; l'escalier entier, la porte tout en haut dans la trouée des arbres, le grand camphrier à droite, l'étal de Sumi à gauche)
  const depart = DX ? { x: -84.5, z: 0.2, cap: PI / 2 } : { x: -82, z: 0.6, cap: PI / 2 };
  return {
    ...infos, textes: TEXTES,
    objets, monde, terrain, etiquettes, passants, fontaines: fontaine ? fontaine.eaux() : [], daims: [], interactions, actionDaim: null, vapeurs: [], bancs, lumieres, actionBete, animes,
    secret: 'tomoe', marchand: MARCHAND, course: COURSE,
    // (les talents en balade, talents.js : le tas de terre de Kon sur l'esplanade, la jarre de Gao dans la cour, le nichoir de Fuwa près de la
    // balustrade ; des endroits inventés pour le jeu)
    talents: [{ id: 'kon', x: 5.5, z: 11.2 }, { id: 'gao', x: 18.6, z: 6.42 }, { id: 'fuwa', x: 1.2, z: 5.0, ry: PI / 2 }],
    // le sumo des compagnons (sumo.js) : le cercle au nord de la cour, devant le bureau du sanctuaire ; le joueur à l'ouest, le rival à l'est, la
    // caméra au sud (elle regarde le bureau) ; la bannière contre le bureau. Le rival : un garçon en happi de fête, son tanuki (ou son renard, si
    // le joueur a pris Pon)
    sumo: {
      x: 6.4, z: -6.9, cap: PI / 2, cote: -1, rayon: 1.6, banniere: [9.6, -9.75],
    },
    // Sumi : dans le renfoncement de la rue, entre deux maisons, sa toile tournée vers ceux qui montent vers l'escalier ; son tableau : le tireur de pousse-pousse
    // (le style doux : au bord de la rue, devant son renfoncement ; on le voit en arrivant)
    peintre: DX ? { x: -72, z: -4.3, cap: -1.0, tableau: 'shafu' } : { x: -73, z: -7.3, cap: -0.5, tableau: 'shafu' },
    // (des rais de soleil sous le grand camphrier et entre les arbres, le long des bordures)
    ...(DX ? { rais: [[-56, -6.4], [-51, 6.2], [-45.5, -6.0], [-33, 6.4], [-28, -6.2]].map(([x, z], i) => ({ x, z, haut: 9, r0: 0.35, r1: 1.2 + 0.3 * (i % 2), force: 0.07 })) } : {}),
    cadre: DX ? { champ: 61, distance: 6, tangage: 0.12, haut: 1.3, large: { champ: 54, distance: 6.4, tangage: 0.12, haut: 1.05 } } : null,
    sons: ['cloche', 'creux', 'plouf', 'pinceau', 'saisen', 'claque', 'oiseau/top', 'oiseau/depart', 'oiseau/arrivee', 'oiseau/rate', 'oiseau/grelots', 'oiseau/trouve'],
    // (les feux d'artifice : au-dessus de la ville, à l'ouest, vus du haut de l'escalier et de la rue)
    feux: { x: -230, y: 0, z: 10, large: 110, haut: [75, 115], echelle: 1.7, loin: 260 },
    // (les bêtes : un chat qui dort devant le bureau du sanctuaire ; des milans au-dessus de la colline)
    betes: {
      chats: [{ id: 'chatSanctuaire', x: 2.6, z: -9.3, cap: 1.9, robe: 'pie', dort: true }],
      milans: [{ x: 20, z: 0, r: 46, h: 62, sens: 1 }, { x: -40, z: 30, r: 30, h: 48, sens: -1 }],
    },
    aspectSol: (x, z, h) => aspectSol(P, x, z, h),
    solDetaille,
    etendue: DX ? ETENDUE_DOUCE : ETENDUE,
    vent: { dir: [-0.8, 0.3], force: 0.4 }, oiseaux: ['milan', 'uguisu'], ambiances: ['insectes'],
    brume: DX ? [200, 2500] : [260, 2600],
    flou: DX ? [420, 1500] : [150, 560],
    // (la fin de l'après-midi : le soleil bas, à l'ouest, dans l'axe de l'escalier ; la pierre et le vermillon dorés)
    // (le style doux : un peu plus haut, pour que la rue et l'escalier soient au soleil, sous l'ombre tachetée du grand camphrier)
    soleil: DX ? [-0.66, 0.68, 0.2] : [-0.78, 0.42, 0.3],
    jour: DX ? { lumiere: { ciel: '#d2dcf0', sol: '#f0d6a2', ambiance: 1.62, soleil: '#ffe2b4', force: 2.7 }, cielHaut: '#6ea4e6', horizon: '#f4e4c8' } : { lumiere: { ciel: '#c6d6f2', sol: '#e6cf9c', ambiance: 1.45, soleil: '#ffdcae', force: 2.6 }, cielHaut: '#7fa6dc', horizon: '#f6d9b0' },
    // (monter les 135 marches : un peu moins vite)
    allure: (x, z, dx) => (x > X_PIED && x < 0 && dx > 0.3 ? 0.84 : 1),
    depart,
    // (en pousse-pousse, de Dōgo Onsen : on descend à côté de lui, au bout de la rue)
    arrivee: DX ? { x: POUSSE.x - 6, z: 0.4, cap: PI / 2 } : { x: POUSSE.x + 6, z: POUSSE.z + 3.4, cap: PI / 2 },
    photos: {
      heros: { x: 8.6, z: 0, cap: PI / 2, lacet: 0.25, tangage: 0.16, distance: 6.4 },
      perso: { x: depart.x, z: depart.z, cap: depart.cap, lacet: 0, tangage: 0.12, distance: 4.4 },
    },
  };
}

// ================================================================ De quoi dessiner le style doux (la V4, 2026-12-26 ; le propriétaire : « éviter à tout prix les constructions par blocs »)
/**
 * Les pierres et les coussins de mousse sont ceux du Pavillon d'or, sculptés d'un seul tenant dans Blender (sculptures/kinkakuji.js) ; les fougères, les herbes, les dalles et les
 * marches sont des surfaces à la main. S : les sculptures lues (preparer) ; null : un raté du réseau, on s'en passe.
 */
function outilsDoux(THREE, S) {
  const deroulees = new Map(), geo = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos instanceof Float32Array ? pos : new Float32Array(pos), 3)); return g; };
  const LISSE = { nuance: 0, fil: false, arrondi: 0.001, volume: [0, 0, 0, 1e6] };
  /** Une forme sculptée, déroulée une fois pour toutes : ses points, la teinte de chaque triangle, l'ombre de ses creux. */
  const derouler = (nom) => {
    if (!deroulees.has(nom)) {
      const { sommets, index, creux, ton } = S[nom], n = index.length, p = new Float32Array(3 * n), ombres = new Float32Array(n), part = new Float32Array(n / 3);
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[3 * i + k] = sommets[3 * index[i] + k]; ombres[i] = 0.4 + 0.6 * Math.min(1, creux[index[i]] / 200); part[Math.floor(i / 3)] += ton[index[i]] / 765; }
      const g = geo(p); g.gardee = true;
      deroulees.set(nom, { g, ombres, part });
    }
    return deroulees.get(nom);
  };
  const forme = (a, nom, q, couleurs) => {
    for (const [n, f] of [[3, nom], [4, `loin_${nom}`]]) a.niveau(n, () => { const { g, ombres, part } = derouler(f); a.piece(g, couleurs(0, 0), { ...LISSE, ombres, ...q, couleurs: q.sorte ? undefined : Array.from(part, couleurs) }); });
    return a;
  };
  /** Une pierre moussue : 'dresse' (haute de 1,46 r) ou 'couche' (longue de 2,6 r, haute de 0,55 r), son pied à y ; q : ry, sx, sy, sz, mousse (de 0 à 1). */
  const pierre = (a, nom, x, y, z, r, q = {}) => {
    if (!S) return a.rocher(x, y + r * 0.2, z, r, '#9a9283', { sy: 0.6 });
    const t = hasard(x * 1.3 + 2, z * 0.7), [c1, c2] = [['#9a9283', '#8b8476'], ['#a39b8b', '#9a9283'], ['#a8a59b', '#97948a']][Math.floor(t * 3)], seuil = 1 - (q.mousse ?? 0.5);
    return forme(a, nom, { x, y, z, ry: q.ry ?? t * 6.28, sx: r * (q.sx ?? 1), sy: r * (q.sy ?? 1), sz: r * (q.sz ?? 1) }, (v, i) => (v > seuil ? (hasard(i, t) > 0.4 ? '#5f8a3a' : '#78a346') : hasard(i * 3.7, t) > 0.5 ? c1 : c2));
  };
  /** Une azalée taillée, un coussin de feuilles d'un seul tenant ; q : c, sy ; fleurs : la couleur de ses fleurs, posées dessus. */
  const coussin = (a, x, y, z, r, q = {}) => {
    const t = hasard(x * 2.1, z * 1.7), c = q.c ?? ['#4c7a38', '#5a8640', '#3f6c34'][Math.floor(t * 3)], sy = r * (q.sy ?? 1.7), ry = t * 6.28;
    if (!S) return a.buisson(x, y + 0.35 * r, z, r, c, { touffu: true });
    forme(a, 'coussin', { x, y: y - 0.05, z, ry, sx: r, sy, sz: r, sorte: 'persistant', graine: 0.5, arrondi: 0.25, volume: [x, y + 0.3 * r, z, 0.8 * r] }, () => c);
    if (q.fleurs) {
      const p = derouler('coussin').g.attributes.position.array, n = p.length / 9, cr = Math.cos(ry), sr = Math.sin(ry), pts = [];
      for (let e = 0; e < 90 && pts.length < (q.n ?? 16); e++) {
        const k = 9 * Math.floor(hasard(e * 1.7 + x, z + t) * n), m = [0, 1, 2].map((u) => (p[k + u] + p[k + 3 + u] + p[k + 6 + u]) / 3);
        if (m[1] < 0.06) continue;
        const X = m[0] * r, Z = m[2] * r, N = Math.hypot(m[0] / r, (m[1] * 1.4) / sy, m[2] / r) || 1;
        pts.push([x + X * cr + Z * sr, y - 0.05 + m[1] * sy, z - X * sr + Z * cr, (m[0] * cr + m[2] * sr) / r / N, (m[1] * 1.4) / sy / N, (-m[0] * sr + m[2] * cr) / r / N]);
      }
      fleurir(a, pts, q.fleurs, q.rf ?? 0.07);
    }
    return a;
  };
  /** Des fleurs posées sur une surface : pts [[x, y, z, la direction où elles regardent]…] : cinq pétales à peine creux. */
  const fleurir = (a, pts, c, r) => a.niveau(3, () => {
    const pos = [], teintes = [];
    pts.forEach(([x, y, z, nx, ny, nz], i) => {
      const l = Math.hypot(nx, nz), ax = l > 0.05 ? [-nz / l, 0, nx / l] : [1, 0, 0], bx = [ny * ax[2] - nz * ax[1], nz * ax[0] - nx * ax[2], nx * ax[1] - ny * ax[0]], rr = r * (0.8 + 0.5 * hasard(i, x)), P = [];
      const pt = (an, d, h) => [0, 1, 2].map((u) => [x, y, z][u] + (Math.cos(an) * ax[u] + Math.sin(an) * bx[u]) * d + [nx, ny, nz][u] * h);
      for (let k = 0; k < 5; k++) P.push(pt(k * 1.2566 + i, rr, 0.035));
      const m = pt(0, 0, 0.008);
      for (let k = 0; k < 5; k++) { pos.push(...m, ...P[(k + 1) % 5], ...P[k], ...m, ...P[k], ...P[(k + 1) % 5]); teintes.push(c[k % c.length], c[0]); }
    });
    if (pos.length) a.piece(geo(pos), c[0], { couleurs: teintes, trait: false, nuance: 0.02 });
  });
  /** Une surface à deux faces (des lames, des frondes), d'après ses triangles à une face ; part(x, y, z) : de c0 à c1. */
  const deuxFaces = (a, pos, c0, c1, part, q = {}) => {
    const p = [];
    for (let i = 0; i < pos.length; i += 9) p.push(...pos.slice(i, i + 9), pos[i + 3], pos[i + 4], pos[i + 5], pos[i], pos[i + 1], pos[i + 2], pos[i + 6], pos[i + 7], pos[i + 8]);
    return a.piece(geo(p), c0, { parSommet: (x, y, z) => [c0, c1, part(x, y, z)], trait: false, nuance: 0.04, sorte: 'persistant', graine: 0.5, ...q });
  };
  /** Une touffe d'herbes hautes : n lames arquées, plus claires vers la pointe. */
  const lames = (a, x, y, z, h, n, large = 1.4, c0 = '#4f8a36', c1 = '#b4d868') => a.niveau(3, () => {
    const pos = [], t0 = hasard(x, z) * 6.28;
    for (let i = 0; i < n; i++) {
      const an = t0 + i * 2.399, e = 0.03 + 0.2 * Math.sqrt(hasard(i, x)), hh = h * (0.7 + 0.5 * hasard(x + i, z)), p = hh * (0.35 + 0.5 * hasard(z, i)), l = (0.022 + 0.012 * hasard(i, z)) * large, cx = Math.sin(an), cz = Math.cos(an), bx = x + cx * e, bz = z + cz * e, ex = cz * l, ez = -cx * l;
      const A = [bx - ex * 1.2, y - 0.04, bz - ez * 1.2], B = [bx + ex * 1.2, y - 0.04, bz + ez * 1.2], C = [bx + cx * p * 0.35 - ex, y + hh * 0.62, bz + cz * p * 0.35 - ez], D = [bx + cx * p * 0.35 + ex, y + hh * 0.62, bz + cz * p * 0.35 + ez], E = [bx + cx * p, y + hh, bz + cz * p];
      pos.push(...A, ...B, ...D, ...A, ...D, ...C, ...C, ...D, ...E);
    }
    deuxFaces(a, pos, c0, c1, (px, py) => Math.min(1, Math.max(0, (py - y) / h)), { sorte: 'herbe' });
  });
  /** Une fougère : n frondes arquées longues de l, pliées sur leur nervure ; de loin, trois larges. pente : de combien le sol monte par mètre, vers les x. */
  const fougere = (a, x, y, z, l, n, q = {}) => {
    if (a.muet) return a;
    const c0 = q.c0 ?? '#3f7d33', c1 = q.c1 ?? '#86bf4c', pente = q.pente ?? 0;
    const dessin = (m, K, large) => {
      const pos = [], t0 = hasard(x, z) * 6.28;
      for (let i = 0; i < m; i++) {
        const an = t0 + (i * 6.2832) / m + 0.25 * hasard(i, x), L = l * (0.82 + 0.3 * hasard(z, i)), e = 0.75 * (0.75 + 0.5 * hasard(i, z)), cx = Math.sin(an), cz = Math.cos(an), P = [];
        for (let k = 0; k <= K; k++) {
          const t = k / K, w = L * large * (k === K ? 0 : Math.sin(PI * (0.14 + 0.8 * t))), d = L * (t - 0.18 * t * t), h = L * (e * t - 0.95 * t * t) + pente * cx * d;
          P.push([[x + cx * d - cz * w, y + h - 0.35 * w, z + cz * d + cx * w], [x + cx * d, y + h, z + cz * d], [x + cx * d + cz * w, y + h - 0.35 * w, z + cz * d - cx * w]]);
        }
        for (let k = 0; k < K; k++) { const [A, B, C] = P[k], [D, E, F] = P[k + 1]; pos.push(...A, ...B, ...E, ...B, ...C, ...E); if (k < K - 1) pos.push(...A, ...E, ...D, ...C, ...F, ...E); }
      }
      deuxFaces(a, pos, c0, c1, (px, py, pz) => Math.min(1, Math.hypot(px - x, pz - z) / l));
    };
    a.niveau(3, () => dessin(n, 4, q.large ?? 0.15)); a.niveau(4, () => dessin(Math.min(n, 5), 2, 0.26));
    return a;
  };
  /** Une surface tendue sur un contour rond : profil [[le retrait vers le dedans, la hauteur]…], de bas en haut puis vers le dedans ; bord(t, retrait) → [x, z]. */
  const tendre = (a, bord, n, profil, c, q = {}) => {
    const pos = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < profil.length - 1; j++) {
      const P = (u, k) => { const [x, z] = bord(u / n, profil[k][0]); return [x, profil[k][1], z]; }, A = P(i, j), B = P(i, j + 1), C = P(i + 1, j), D = P(i + 1, j + 1);
      pos.push(...A, ...B, ...C, ...B, ...D, ...C);
    }
    return a.piece(geo(pos), c, { nuance: 0.02, ...q });
  };
  /** Un contour rond : une ellipse un peu carrée (e : 2, une ellipse ; plus : des coins), à peine ondulée ; bord(t, retrait). */
  const contour = (cx, cz, rx, rz, e = 2.4, onde = 1) => {
    const g = hasard(cx, cz) * 6.28;
    return (t, d = 0) => { const an = t * 6.2832, c = Math.cos(an), s = Math.sin(an), k = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e) * (1 + onde * (0.05 * Math.sin(2 * an + g) + 0.035 * Math.sin(3 * an + 2 * g))); return [cx + c * Math.max(0, k * rx - d), cz + s * Math.max(0, k * rz - d)]; };
  };
  /** Une bordure de pierres taillées, une à une le long d'un contour : chacune sa longueur, sa hauteur, son ton, ses arêtes adoucies ; la mousse en gagne quelques-unes. */
  const bordure = (a, bord, y0, hb, lb) => {
    const M = 160, P = [], cum = [0], pos = [], de = [], C = [['#8f8674', '#c9bea6'], ['#857c6b', '#b8ac94'], ['#9a8f7c', '#d6cab2'], ['#94897c', '#c6b9a8']];
    for (let i = 0; i <= M; i++) { P.push(bord(i / M)); if (i) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
    const L = cum[M], tDe = (s) => { let i = 1; while (i < M && cum[i] < s) i++; return (i - 1 + (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1])) / M; }, nb = Math.max(6, Math.round(L / 0.42));
    for (let k = 0; k < nb; k++) {
      const g = hasard(k + P[0][0], P[0][1]), s0 = (L * (k + 0.16 * (hasard(k, L) - 0.5) * (k ? 1 : 0))) / nb, s1 = (L * (k + 1 + (k < nb - 1 ? 0.16 * (hasard(k + 1, L) - 0.5) : 0))) / nb, h = y0 + hb * (0.9 + 0.22 * g), T = [s0 + 0.008, s0 + 0.05, s1 - 0.05, s1 - 0.008].map(tDe);
      // (sa coupe, de dehors en dedans ; aux deux bouts, un peu plus basse)
      const coupe = (t, b) => [[0, y0 - 0.05], [0.004 + b, h - 0.045 - b], [0.035 + b, h - b], [lb - 0.03, h - b], [lb, h - 0.05]].map(([d, y]) => { const [x, z] = bord(t, d); return [x, y, z]; }), S = [coupe(T[0], 0.018), coupe(T[1], 0), coupe(T[2], 0), coupe(T[3], 0.018)];
      const pousser = (...v) => { for (const q of v) { pos.push(...q); de.push(k); } };
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) pousser(S[i][j], S[i][j + 1], S[i + 1][j], S[i][j + 1], S[i + 1][j + 1], S[i + 1][j]);
      for (let j = 1; j < 4; j++) { pousser(S[0][0], S[0][j + 1], S[0][j]); pousser(S[3][0], S[3][j], S[3][j + 1]); }
    }
    a.piece(geo(pos), '#b9b4a8', { nuance: 0, parSommet: (x, y, z, i) => { const k = de[i], u = Math.min(1, Math.max(0, (y - y0) / hb)), m = hasard(k, 7.7) > 0.62 ? u * lisse(0.4, 0.6, bruitDoux(x * 4, z * 4, 1.2)) : 0, [c1, c2] = C[k % 4]; return m > 0.3 ? [c1, '#7f9f48', m, 1] : [c1, c2, Math.min(1, 0.15 + 0.85 * u * (0.7 + 0.4 * hasard(k, 3)))]; } });
  };
  /** Un massif : sa bordure de pierres (margelle : false, aucune), sa butte de mousse, posé à la hauteur y0. Rend h(x, z), la hauteur de la butte. */
  const massif = (a, cx, y0, cz, rx, rz, q = {}) => {
    const n = q.n ?? 26, bord = contour(cx, cz, rx, rz, q.e ?? 2.4, q.onde ?? 1), nu = q.margelle === false, hb = q.hb ?? 0.2, lb = nu ? 0 : q.lb ?? 0.2, haut = q.haut ?? 0.3, r0 = Math.min(rx, rz), bas = nu ? -0.06 : 0.11;
    if (!nu) bordure(a, bord, y0, hb, lb);
    const h = (d) => bas + (hb - 0.2) + haut * (1 - Math.pow(1 - Math.min(1, d / (0.8 * r0)), 2));
    tendre(a, bord, n, [nu ? 0 : lb - 0.02, 0.35 * r0, 0.62 * r0, r0 * 0.985].map((d) => [d, y0 + h(d - lb)]), '#5f8a3a', { parSommet: (x, y, z) => ['#4f7a34', '#8ab34e', bruitDoux(x * 3, z * 3, 1.4)] });
    if (q.monde) for (let i = 0, m = 12; i < m; i++) { const [xa, za] = bord(i / m, 0.12), [xb, zb] = bord((i + 1) / m, 0.12); q.monde.mur(xa, za, xb, zb, 0.26); }
    return (x, z) => y0 + h(Math.max(0, r0 * (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)) - lb));
  };
  /** Des feuilles tombées : pts [[x, y, z]…], de petits losanges à plat, un peu relevés. */
  const feuilles = (a, pts, couleurs = ['#b5542e', '#d08a3a', '#a8923a', '#c8702e'], r = 0.07) => a.niveau(3, () => {
    const pos = [], teintes = [];
    pts.forEach(([x, y, z], i) => {
      const an = hasard(x * 3, z * 5) * 6.28, c = Math.cos(an) * r, s = Math.sin(an) * r, h = 0.012 + 0.03 * hasard(z, x), A = [x - c, y + 0.012, z - s], B = [x - s * 0.5, y + h, z + c * 0.5], C = [x + c, y + 0.014, z + s], D = [x + s * 0.5, y + 0.012, z - c * 0.5];
      pos.push(...A, ...B, ...C, ...A, ...C, ...D); const k = couleurs[Math.floor(hasard(i, x) * couleurs.length)]; teintes.push(k, k);
    });
    if (pos.length) a.piece(geo(pos), couleurs[0], { couleurs: teintes, trait: false, nuance: 0.03 });
  });
  /**
   * Un dallage de pierres de toutes tailles, à la hauteur y, sur le sol plus sombre qu'on voit dans ses joints : des rangs le long de x, chacun sa largeur, ses dalles aux coins
   * cassés, chacune son ton ; usure(x, z) de 0 à 1 : plus claire là où l'on passe ; saute(x, z) : pas de dalle là. tons : [sombre, clair]…
   */
  const dallage = (a, x0, x1, z0, z1, y, q = {}) => {
    const pos = [], de = [], tons = q.tons ?? [['#a89c86', '#d8ccb2'], ['#9f9480', '#cbbfa6'], ['#b3a78f', '#e2d6bc'], ['#a59a8a', '#cfc5b2']], usure = q.usure ?? (() => 0.5), J = q.joint ?? 0.035, larg = q.large ?? [0.42, 0.7], long = q.long ?? [0.5, 1.1];
    let z = z0, rang = 0;
    while (z < z1 - 0.05) {
      let w = melange(larg[0], larg[1], hasard(rang, x0 + 3.1)); if (z1 - z - w < larg[0] * 0.7) w = z1 - z;
      let x = x0 - hasard(rang, z0 + 1.7) * 0.8, i = 0;
      while (x < x1 - 0.05) {
        let l = melange(long[0], long[1], hasard(i, rang + 0.37 + x0)); if (x1 - x - l < long[0] * 0.6) l = x1 - x;
        const xa = Math.max(x, x0), xb = x + l, cx = (xa + xb) / 2, cz = z + w / 2;
        if (xb - xa > 0.2 && !q.saute?.(cx, cz)) {
          const g = (k) => 0.03 + 0.07 * hasard(x + k * 1.3, z * 2.1 + k), hy = y + (hasard(x, z) - 0.5) * 0.012, A = xa + J / 2, B = xb - J / 2, C = z + J / 2, D = z + w - J / 2, k = [g(0), g(1), g(2), g(3)];
          const P = [[A + k[0], C], [B - k[1], C], [B, C + k[1]], [B, D - k[2]], [B - k[2], D], [A + k[3], D], [A, D - k[3]], [A, C + k[0]]];
          const [c1, c2] = tons[Math.floor(hasard(x * 1.9, z * 1.1) * tons.length)], u = usure(cx, cz) * 0.62 + 0.38 * hasard(z, x);
          for (let j = 1; j < 7; j++) { pos.push(P[0][0], hy, P[0][1], P[j + 1][0], hy, P[j + 1][1], P[j][0], hy, P[j][1]); for (let s = 0; s < 3; s++) de.push([c1, c2, u]); }
        }
        x += l; i++;
      }
      z += w; rang++;
    }
    return pos.length ? a.piece(geo(pos), '#b9b4a8', { parSommet: (px, py, pz, n) => de[n], trait: false, nuance: 0 }) : a;
  };
  /**
   * Une volée de marches de pierre usées : chacune en pierres de longueurs différentes, au nez cassé ; plus claires là où l'on passe, de part et d'autre de la rampe, moussues dans les
   * coins. La même place et la même taille que les marches d'avant : on monte pareil. v : { x0, h0 } ; n marches ; demi : leur demi-largeur.
   */
  const volee = (a, v, n, giron, contre, demi) => {
    const pos = [], de = [], quad = (P, Q, R, S, cs) => { pos.push(...P, ...Q, ...R, ...P, ...R, ...S); de.push(cs[0], cs[1], cs[2], cs[0], cs[2], cs[3]); };
    const TONS = [['#8f8472', '#d9ccb0'], ['#978b78', '#cfc2a6'], ['#867c6c', '#c6baa0'], ['#9c917e', '#e0d4ba']], VERT = '#64803c';
    for (let i = 0; i < n; i++) {
      const x = v.x0 + i * giron, y0 = v.h0 + i * contre, y1 = y0 + contre;
      // (le fond, 14 mm en retrait : le noir des joints)
      { const c = Array(4).fill(['#5a5344', '#5a5344', 0]); quad([x + 0.014, y0, -demi], [x + 0.014, y0, demi], [x + 0.014, y1 - 0.014, demi], [x + 0.014, y1 - 0.014, -demi], c); quad([x + 0.014, y1 - 0.014, -demi], [x + 0.014, y1 - 0.014, demi], [x + giron + 0.02, y1 - 0.014, demi], [x + giron + 0.02, y1 - 0.014, -demi], c); }
      for (let z = -demi, j = 0; z < demi - 0.05; j++) {
        let l = 0.8 + 0.95 * hasard(i * 1.3 + v.x0, j * 2.7); if (demi - z - l < 0.6) l = demi - z;
        const za = z + 0.009, zb = z + l - 0.009, e = (hasard(i, j + v.h0) - 0.5) * 0.012, r = 0.018 + 0.016 * hasard(j, i), xa = x + e, h = y1 + (hasard(j * 3, i) - 0.5) * 0.007, [c1, c2] = TONS[Math.floor(hasard(i * 2.3, j * 1.9 + v.x0) * 4)], q = hasard(j * 5.1, i * 3.3);
        const u = (zz) => { const az = Math.abs(zz); return 0.25 + 0.4 * Math.exp(-(((az - 1.6) / 1.0) ** 2)) + 0.3 * q; }, mou = (zz) => (q > 0.35 ? 0.85 : 0.25) * lisse(2.75, 3.4, Math.abs(zz) + 0.25 * q);
        const T = (zz, k) => { const m = mou(zz); return m > 0.45 ? [c1, VERT, Math.min(1, m), 0.85 + 0.25 * k] : [c1, c2, Math.min(1, u(zz) * k)]; };
        const bas = [T(za, 0.35), T(zb, 0.35)], nez = [T(za, 1.5), T(zb, 1.5)], fond = [T(za, 0.75), T(zb, 0.75)];
        quad([xa, y0 - 0.01, za], [xa, y0 - 0.01, zb], [xa, h - r, zb], [xa, h - r, za], [bas[0], bas[1], nez[1], nez[0]]);
        quad([xa, h - r, za], [xa, h - r, zb], [xa + r, h, zb], [xa + r, h, za], [nez[0], nez[1], nez[1], nez[0]]);
        quad([xa + r, h, za], [xa + r, h, zb], [x + giron + 0.02, h, zb], [x + giron + 0.02, h, za], [nez[0], nez[1], fond[1], fond[0]]);
        z += l;
      }
    }
    return a.piece(geo(pos), '#b9b4a8', { parSommet: (px, py, pz, k) => de[k], trait: false, nuance: 0 });
  };
  /** Du gravier ratissé : des sillons le long de x, tous les pas mètres, qui s'écartent autour des îles [x, z, rx, rz] ; libre(x, z) : là où il y en a. */
  const ratisser = (a, x0, x1, z0, z1, y, iles, libre, pas = 0.3) => {
    const pos = [], cs = [], N = Math.round((x1 - x0) / 0.55), C = ['#cdbf9f', '#f6ecd4'];
    const zDe = (x, z) => { let q = z; for (const [xi, zi, rx, rz] of iles) { const u = (x - xi) / rx, e = Math.exp(-u * u * 0.55), v = (z - zi) / rz; q += Math.sign(v || 1) * rz * 1.12 * e * Math.exp(-Math.abs(v) * 0.75); } return q; };
    for (let z = z0; z <= z1; z += pas) for (let i = 0; i < N; i++) {
      const xa = x0 + ((x1 - x0) * i) / N, xb = x0 + ((x1 - x0) * (i + 1)) / N, za = zDe(xa, z), zb = zDe(xb, z);
      if (!libre(xa, za) || !libre(xb, zb)) continue;
      const l = pas * 0.42, A = [xa, y, za - l], B = [xb, y, zb - l], C2 = [xb, y + 0.045, zb], E = [xa, y + 0.045, za], F = [xb, y, zb + l], G = [xa, y, za + l];
      pos.push(...A, ...E, ...C2, ...A, ...C2, ...B, ...E, ...G, ...F, ...E, ...F, ...C2); cs.push(0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1);
    }
    return a.piece(geo(pos), '#e2dccd', { parSommet: (x, y1, z, k) => [C[0], C[1], cs[k]], nuance: 0, trait: false });
  };
  return { ratisser, geo, forme, pierre, coussin, fleurir, deuxFaces, lames, fougere, tendre, contour, massif, feuilles, dallage, volee, LISSE };
}

// ---------------------------------------------------------------- Les formes du décor (k : { THREE, a, les couleurs… })
/**
 * Un pan de toit, du bord e0 → e1 (à la hauteur yb) au faîte r0 → r1 (à yh) : des points [x, z]. Ses rangs de tuiles de deux teintes, son
 * creux (plus raide en haut), son épaisseur, le bandeau de son bord et ses deux bouts. opt : epaisseur, creux.
 */
function versant(k, e0, e1, r0, r1, yb, yh, opt = {}) {
  const { a, THREE, TUILE, TUILE2, TUILE_B } = k, ep = opt.epaisseur ?? 0.09, creux = opt.creux ?? 1.3, nv = 4;
  // (vu de dessus, le pan se parcourt dans le sens qui met sa face dehors)
  const sens = (e1[1] - e0[1]) * (r1[0] - e0[0]) - (e1[0] - e0[0]) * (r1[1] - e0[1]) >= 0;
  const [E0, E1, R0, R1] = sens ? [e0, e1, r0, r1] : [e1, e0, r1, r0];
  const nu = Math.max(2, Math.round(Math.hypot(E1[0] - E0[0], E1[1] - E0[1]) / 0.75));
  const pt = (u, v, dessous) => {
    const ex = E0[0] + (E1[0] - E0[0]) * u, ez = E0[1] + (E1[1] - E0[1]) * u, rx = R0[0] + (R1[0] - R0[0]) * u, rz = R0[1] + (R1[1] - R0[1]) * u;
    return [ex + (rx - ex) * v, yb + (yh - yb) * v ** creux - (dessous ? ep : 0), ez + (rz - ez) * v];
  };
  const tri = [], couleurs = [];
  for (let i = 0; i < nu; i++) {
    const t = i % 2 ? TUILE2 : TUILE, u0 = i / nu, u1 = (i + 1) / nu;
    for (let j = 0; j < nv; j++) {
      const v0 = j / nv, v1 = (j + 1) / nv;
      const A = pt(u0, v0), B = pt(u1, v0), C = pt(u1, v1), D = pt(u0, v1);
      tri.push(A, B, C, A, C, D); couleurs.push(t, t);
      const a2 = pt(u0, v0, true), b2 = pt(u1, v0, true), c2 = pt(u1, v1, true), d2 = pt(u0, v1, true);
      tri.push(a2, c2, b2, a2, d2, c2); couleurs.push(TUILE_B, TUILE_B);
    }
    const A = pt(u0, 0), B = pt(u1, 0), a2 = pt(u0, 0, true), b2 = pt(u1, 0, true);
    tri.push(a2, b2, B, a2, B, A); couleurs.push(TUILE_B, TUILE_B);
  }
  for (let j = 0; j < nv; j++) {
    const v0 = j / nv, v1 = (j + 1) / nv;
    { const A = pt(0, v0), D = pt(0, v1), a2 = pt(0, v0, true), d2 = pt(0, v1, true); tri.push(A, D, d2, A, d2, a2); couleurs.push(TUILE_B, TUILE_B); }
    { const B = pt(1, v0), C = pt(1, v1), b2 = pt(1, v0, true), c2 = pt(1, v1, true); tri.push(B, b2, c2, B, c2, C); couleurs.push(TUILE_B, TUILE_B); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
  a.piece(g, TUILE, { couleurs, nuance: 0.03 });
}

/**
 * Un toit à deux pans (切妻) sur les murs B = [x0, x1, z0, z1], dont le haut est à y ; h : la hauteur du faîte au-dessus d'eux. opt : axe ('x'
 * ou 'z' : le faîte), debs ([a, b] : le débord de chaque pan ; 0 : le pan s'arrête au mur, contre un autre toit), debPignon (le débord
 * aux deux bouts), pignons (false : pas de pignon de plâtre), epaisseur, epi (la couleur des bouts du faîte).
 */
function toitDeuxPans(k, B, y, h, opt = {}) {
  const { a, TUILE_B, PLATRE, BOIS } = k, [x0, x1, z0, z1] = B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, enX = opt.axe !== 'z', ry = enX ? 0 : PI / 2, c = Math.cos(ry), s = Math.sin(ry);
  const R = (lx, ly, lz, q = {}) => ({ ordre: 'YXZ', ...q, x: cx + lx * c + lz * s, y: ly, z: cz - lx * s + lz * c, ry: ry + (q.ry || 0) });
  const w = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
  const W = enX ? x1 - x0 : z1 - z0, D = enX ? z1 - z0 : x1 - x0, [dA, dB] = opt.debs ?? [0.8, 0.8], dp = opt.debPignon ?? 0.6, ep = opt.epaisseur ?? 0.12, pente = h / (D / 2), L = W / 2 + dp;
  for (const [sens, d] of [[-1, dA], [1, dB]]) versant(k, w(-L, sens * (D / 2 + d)), w(L, sens * (D / 2 + d)), w(-L, 0), w(L, 0), y + 0.04 - pente * d * 0.55, y + h, { epaisseur: ep });
  a.boite(2 * L + 0.3, 0.24, 0.32, TUILE_B, R(0, y + h + 0.05, 0));
  if (opt.epi) for (const u of [-1, 1]) a.boite(0.16, 0.36, 0.4, opt.epi, R(u * (L + 0.2), y + h + 0.08, 0));
  if (opt.pignons === false) return;
  for (const u of [-1, 1]) {
    a.pignon(0.12, h - ep - 0.04, D - 0.08, PLATRE, R(u * (W / 2 - 0.06), y, 0));
    a.boite(0.1, h - ep - 0.2, 0.16, BOIS, R(u * (W / 2 + 0.01), y + (h - ep - 0.2) / 2, 0, { trait: false }));
    a.boite(0.1, 0.16, D - 0.3, BOIS, R(u * (W / 2 + 0.01), y + 0.1, 0, { trait: false }));
  }
}

/** Le blason aux trois virgules (左三つ巴) : trois ronds et leur queue, qui tournent. q : sa pose (son milieu, { x, y, z, ry }) ; r : son rayon. */
function tomoe(k, q, r, c) {
  const { a, THREE } = k, ry = q.ry || 0;
  // (à plat, 5 mm devant sa pose ; d'abord trois ronds par virgule : de près, on aurait dit des gouttes, pas des virgules)
  for (let i = 0; i < 3; i++) a.piece(new THREE.ShapeGeometry(formeVirgule(THREE, r), 10), c, { ordre: 'YXZ', x: q.x + Math.sin(ry) * 0.005, y: q.y, z: q.z + Math.cos(ry) * 0.005, ry, rz: (i * 2 * PI) / 3, trait: false });
}
/**
 * Une virgule du blason (巴), à plat (une forme, autour de 0, 0 : le milieu du blason) : sa tête ronde, sa queue qui s'effile le long du
 * cercle du blason. r : le rayon du blason.
 */
function formeVirgule(THREE, r) {
  const h = 0.36 * r, d = 0.5 * r, R = d + h, D = 1.85, N = 14, pts = [];
  for (let i = 0; i <= N; i++) pts.push([Math.cos((i / N) * D) * R, Math.sin((i / N) * D) * R]);                       // le dehors, de la tête au bout de la queue
  for (let i = N - 1; i >= 0; i--) { const t = i / N, q = R - 2 * h * (1 - t) ** 1.4; pts.push([Math.cos(t * D) * q, Math.sin(t * D) * q]); }   // le dedans, du bout à la tête
  for (let i = 1; i < 8; i++) { const p = PI + (i / 8) * PI; pts.push([d + Math.cos(p) * h, Math.sin(p) * h]); }       // le dos de la tête
  const f = new THREE.Shape();
  f.moveTo(...pts[0]);
  for (const p of pts.slice(1)) f.lineTo(...p);
  return f;
}

const TEXTES = {
  fr: {
    noms: { shafu: 'Le tireur de pousse-pousse', ecolier: 'L’écolier', obaasan: 'La grand-mère', promeneur: 'Le promeneur', fidele: 'L’habituée', grimpeur: 'Le randonneur', photographe: 'Le photographe', allumeur: 'L’allumeur de lanternes', miko: 'La miko', touriste: 'La voyageuse', guji: 'Le prêtre', wasan: 'Le professeur de maths', lyceen: 'Le lycéen', dame: 'La dame en kimono' },
    tampons: {
      ishidan: ['Les 135 marches', 'en haut du grand escalier de pierre : se retourner vers la ville'],
      temizu: ['Le bassin des ablutions', 'dans la cour, au sud de l’escalier : se rincer les mains au bec de bambou'],
      romon: ['La porte à étage', 'devant la grande porte vermillon : lever les yeux vers sa plaque aux lettres d’or'],
      sanpai: ['Les deux toits', 'dans le cloître, devant le pavillon des prières : faire une prière'],
      sangaku: ['Les tablettes de maths', 'dans la galerie du nord du cloître : résoudre le problème de la tablette d’exercice'],
    },
    arrivee: ['Te voilà au pied du sanctuaire Isaniwa. Le tireur reprend son souffle : la rue montait un peu !'],
    virgule: ',',
    // ---- la rue du bas
    shafu: ['Alors, ce sanctuaire ? 135 marches, ça réveille les mollets !', 'Je te ramène à Dōgo Onsen, sur la place de l’horloge ?'],
    shafuNuit: ['Les lanternes sont allumées là-haut, tu as vu ?', 'Je te ramène à Dōgo Onsen ? La place est jolie, la nuit.'],
    shafuNon: ['Prends ton temps. Je ne bouge pas d’ici.'],
    shafuOui: ['Monte ! Accroche-toi : ça descend jusqu’à la place.'],
    shafuBientot: ['La rue de Dōgo Onsen est fermée aujourd’hui. Reviens bientôt !'],
    obaasan: ['Je m’assois ici tous les soirs. Le soleil se couche juste en face de l’escalier.', 'En octobre, du 5 au 7, c’est la fête d’automne. Le dernier jour, devant la gare, on cogne les sanctuaires portatifs l’un contre l’autre !'],
    obaasanNuit: ['Bonsoir. Les lanternes au rond rouge sont allumées : monte les voir.'],
    pilier: ['Un pilier de pierre gravé : « 伊佐爾波神社 », Isaniwa-jinja.', 'Devant toi, 135 marches de pierre. Tout en haut, le sanctuaire.'],
    // ---- la course des grelots
    ecolier: ['Tu vois l’escalier ? 135 marches ! Moi, je le monte en courant tous les jours après l’école.', 'On fait la course ? En chemin, il faut faire sonner les deux grelots : celui du premier palier, à gauche, et celui du second, à droite.'],
    ecolierEncore: ['Encore une course jusqu’en haut ? N’oublie pas les deux grelots !'],
    courseConsigne: ['À « partez », monte ! Passe sous le grelot du premier palier, à gauche, puis sous celui du second, à droite.', 'Le chrono s’arrête en haut, dans la cour.'],
    courseAide: 'Monte ! Les deux grelots : à gauche, puis à droite.',
    courseTemps: (t, m) => [`En haut ! ${t} secondes. ${['Les deux grelots ont sonné, et quelle vitesse : médaille d’or !', 'Belle montée : médaille d’argent !', 'Médaille de bronze. En coupant au plus court d’un grelot à l’autre, tu iras plus vite.'][m]}`],
    courseRecord1: (t) => [`Ton premier record : ${t} s.`],
    courseRecord: (t) => [`Nouveau record : ${t} s !`],
    courseRecordNon: (t) => [`Ton record reste ${t} s.`],
    courseCloche: ['Tu es en haut… mais il manque un grelot ! La course ne compte pas.', 'L’écolier t’attend en bas pour recommencer.'],
    courseLent: ['Le temps est passé depuis longtemps… L’écolier, en bas, veut bien recommencer.'],
    courseParti: ['Tu t’es éloigné de l’escalier : la course s’arrête là.'],
    courseCompagnon: { kon: ['« Cent trente-cinq marches. Je les ai comptées. Deux fois. »'], pon: ['« Pon… Mon ventre a sonné plus fort que les grelots. »'], chapu: ['« Chapu ! On redescend et on recommence ? »'], gao: ['« Gao. Pas fatigué. »'], fuwa: ['« Fuwa… Moi, je suis monté en flottant. »'], saya: ['« Un grelot s’entend de loin. Là-haut, on t’a sûrement entendu monter. »'] },
    // ---- l'escalier, la cour
    grimpeur: ['Ouf… deux volées de faites. Je reprends mon souffle… et j’admire la vue.', 'On dit 135 marches. J’en ai compté 90 jusqu’ici : le compte est bon !'],
    photographe: ['D’ici, on voit toute la ville. J’attends que le soleil touche les toits.', 'Retourne-toi au milieu, en haut des marches : c’est la plus belle photo.'],
    photographeNuit: ['La ville s’allume, fenêtre après fenêtre. Je reste encore un peu.'],
    allumeurSoir: ['Ces lanternes blanches au rond rouge, je les allume une à une quand le jour baisse.', 'Veux-tu que je les allume maintenant ? La nuit tombera sur le sanctuaire.'],
    allumeurMatin: ['Bonsoir ! Elles brillent bien, n’est-ce pas ? Veux-tu que je les éteigne ? Le jour reviendra.'],
    miko: ['Bienvenue au sanctuaire Isaniwa. Ici, on vénère l’empereur Ōjin, l’empereur Chūai, l’impératrice Jingū et les trois déesses de Munakata.', 'Notre blason, ce sont trois virgules qui tournent : le « hidari mitsudomoe » (左三つ巴). Tu le verras sur les rideaux.'],
    touriste: ['J’écris mon vœu sur une tablette de bois, un ema. Mais que demander ?', 'Peut-être des mollets solides, pour redescendre les 135 marches…'],
    camphrier: ['Un très grand camphrier, ceint d’une corde sacrée. Ses feuilles sentent bon quand on les froisse.'],
    ema: ['Des dizaines de petites tablettes de bois : les ema. « Réussir mon examen », « Que maman guérisse », « Monter les marches sans m’arrêter »…'],
    lanternes: ['Des lanternes de papier blanc, peintes d’un rond rouge comme un soleil. Le soir, on les allume.'],
    lanternesNuit: ['Les lanternes au rond rouge brillent dans la nuit.'],
    chatSanctuaire: ['Un chat dort devant le bureau du sanctuaire. Il n’ouvre qu’un œil : tu n’es pas l’heure du repas.'],
    // ---- les tampons
    ishidan: ['Tu te retournes. Les 135 marches de pierre plongent vers la rue, et la ville s’étend jusqu’à l’horizon.', 'Le soleil du soir dore la pierre.'],
    ishidanNuit: ['Tu te retournes. Les 135 marches descendent dans la nuit, entre les lanternes. Au loin, la ville brille.'],
    ishidanCompagnon: { kon: ['« D’ici, on voit qui monte bien avant qu’il arrive. Pratique. »'], pon: ['« Pon ! En bas, ça sent le dango… Non ? J’ai rêvé ? »'], chapu: ['« Chapu ! Le soleil tombe dans la ville comme dans un bain ! »'], gao: ['« Gao. Haut. »'], fuwa: ['« Fuwa… Les toits ont l’air de petites vagues. »'], saya: ['« Cent trente-cinq marches pour laisser la ville derrière soi. »'] },
    temizu: ['L’eau coule d’un bec de bambou. Tu prends une louche : la main gauche, la main droite, puis la bouche.', 'Te voilà prêt à entrer.'],
    temizuCompagnon: { kon: ['« La gauche, la droite, la bouche. Je retiens. »'], pon: ['« Pon ? Ça ne se boit pas ? Dommage. »'], chapu: ['« Chapu ! Chapu ! Encore une louche ! »'], gao: ['« Gao. Froide. »'], fuwa: ['« Fuwa… Le bambou chante en coulant. »'], saya: ['« On se présente propre devant les dieux. C’est la moindre des politesses. »'] },
    romon: ['La grande porte à étage (楼門), toute vermillon sous ses tuiles grises.', 'Sur la plaque, en lettres d’or : « 伊佐尓波神社 ». Le troisième signe s’écrit 尓 sur la plaque, et 爾 dans le nom officiel. C’est le même mot !', 'Sur le rideau violet : le blason aux trois virgules.'],
    romonCompagnon: { kon: ['« 尓 et 爾… Deux façons d’écrire le même mot. Les humains aiment compliquer. »'], pon: ['« Pon ! Rouge comme une pomme d’amour. »'], chapu: ['« Chapu ! Le rideau danse ! »'], gao: ['« Gao. Grande porte. »'], fuwa: ['« Fuwa… Les trois virgules tournent, si on les regarde longtemps. »'], saya: ['« Une porte à étage, comme celle d’un palais. Ici, les dieux sont bien logés. »'] },
    sanpai: ['Une pièce dans le tronc. Deux saluts, deux claquements de mains, un salut.', 'Tu fermes les yeux un instant.'],
    hachiman: ['Vu de côté, le sanctuaire a deux toits, l’un derrière l’autre, qui se rejoignent au milieu : la salle du devant et celle du fond.', 'C’est le style Hachiman (八幡造). Isaniwa en est l’un des trois grands exemples, avec Iwashimizu Hachiman-gū et Usa Jingū.'],
    sanpaiCompagnon: { kon: ['« Deux toits pour un seul sanctuaire. Une entrée et un salon, en somme. »'], pon: ['« Pon… J’ai demandé un grand repas. Chut. »'], chapu: ['« Chapu ! La pluie doit couler entre les deux toits ! »'], gao: ['« Gao. Vœu fait. »'], fuwa: ['« Fuwa… Mon vœu s’est envolé par-dessus le toit. »'], saya: ['« Trois grands sanctuaires bâtis ainsi dans tout le Japon. Nous sommes devant l’un d’eux. »'] },
    guji: ['Le sanctuaire que tu vois a été rebâti de 1664 à 1667 par le seigneur Matsudaira Sadanaga.', 'On raconte qu’il avait fait un vœu pour une épreuve de tir à l’arc. Son vœu exaucé, il a tenu parole.', 'Le sanctuaire du fond, la porte et le cloître sont classés biens culturels importants.'],
    // ---- les galeries du cloître
    wasan: ['Ces tablettes sont des « sangaku » (算額) : des problèmes de géométrie peints sur bois et offerts au sanctuaire.', 'Il y en a 22 ici. La plus ancienne date de 1803 !', 'Essaie la tablette d’exercice, juste là. Elle est plus facile.'],
    lyceen: ['Un cercle dans un triangle dans un cercle… Les gens d’autrefois résolvaient ça sans calculatrice !'],
    promeneur: ['Je sors du bain, et je monte au sanctuaire. Enfin… je regarde d’abord l’escalier.', '135 marches. Je les compte à chaque fois, et je me trompe à chaque fois.'],
    fidele: ['Je viens ici chaque semaine. Je dis bonjour au grand camphrier, puis je fais le tour de la cour.', 'Marche doucement : ici, même les pigeons prennent leur temps.'],
    dame: ['Je viens m’asseoir ici quand il fait chaud. Le vent passe par les fenêtres à barreaux verts.', 'As-tu regardé le sanctuaire de côté ? Il a deux toits.'],
    vieille: ['Une tablette plus sombre que les autres, usée par le temps. La plus ancienne du sanctuaire date de 1803.'],
    grandsEma: ['De grands ema peints, offerts au sanctuaire. « Ema » veut dire « cheval peint » : autrefois, on offrait un vrai cheval !'],
    tokiwa: ['Dans la cour, un petit sanctuaire sous son toit d’écorce : 常盤新田霊社.'],
    sangakuLire: ['Une tablette d’exercice, pour les visiteurs. Dessus, un escalier et un petit pèlerin rouge.', '« Un pèlerin monte 3 marches toutes les 2 secondes. L’escalier a 135 marches. »'],
    sangakuQuestion: ['« En combien de secondes arrive-t-il en haut ? »'],
    sangakuChoix: ['60 secondes', '90 secondes', '135 secondes'],
    sangakuFaux: ['« Hmm… Compte encore », dit le professeur. « Combien de fois 3 marches dans 135 ? »'],
    sangakuJuste: ['« 135 ÷ 3 = 45, et 45 × 2 = 90. Juste ! » Tu traces la réponse au pinceau.'],
    sangakuDeja: ['Ta réponse est toujours là, au pinceau : 90 secondes.'],
    sangakuCompagnon: { kon: ['« 90. Je l’avais avant toi. Presque. »'], pon: ['« Pon… 135 marches, ça fait combien de dango ? »'], chapu: ['« Chapu ! Et s’il glisse, le pèlerin ? »'], gao: ['« Gao. Quatre-vingt-dix. »'], fuwa: ['« Fuwa… Offrir un problème aux dieux… Ils doivent bien s’amuser. »'], saya: ['« On remerciait les dieux d’avoir trouvé une belle solution. Savoir est une offrande. »'] },
    // ---- le secret : la tablette aux trois virgules
    rond_eau: ['Un rond de bois flotte dans le bassin ! Une virgule violette est peinte dessus. Tu le repêches.'],
    rond_palier: ['Un rond de bois, posé sur la bordure du palier. Une virgule violette est peinte dessus. Tu le ramasses.'],
    rond_table: ['Sur la table, à côté du livre des visiteurs : un rond de bois peint d’une virgule violette. Tu le prends.'],
    rondTablette: ['Ce rond a juste la taille d’un creux… Au fond du cloître, une tablette attend ses pièces.'],
    rondTous: ['Trois ronds, trois virgules ! Il est temps d’aller voir la tablette, au fond du cloître.'],
    tablette: ['Une tablette pas comme les autres : un grand cercle tracé à l’encre, et trois creux ronds, vides.', 'Dessous, au pinceau : « Trois virgules se courent après. Qui les ramènera ? »'],
    afaire_eau: ['Un creux vide. « La première a soif : elle est là où l’on se rince les mains. »'],
    afaire_palier: ['Un creux vide. « La deuxième s’est arrêtée en chemin : au premier palier de l’escalier, sur la bordure du sud. »'],
    afaire_table: ['Un creux vide. « La troisième lit par-dessus les épaules : sur la table de la galerie du sud. »'],
    fait_eau: ['Le rond du bassin : dans ta poche.'],
    fait_palier: ['Le rond du palier : dans ta poche.'],
    fait_table: ['Le rond de la table : dans ta poche.'],
    tablettePoser: ['Tu poses les trois ronds dans les creux. Ils s’emboîtent : clac, clac, clac.'],
    tabletteTrois: ['Les trois virgules se suivent en rond : c’est le blason du sanctuaire, le « hidari mitsudomoe » (左三つ巴) !', 'La tablette est finie.'],
    tomoeCompagnon: { kon: ['« Trois virgules qui se poursuivent. Aucune ne gagne. J’aime bien. »'], pon: ['« Pon ! On dirait trois têtards. »'], chapu: ['« Chapu ! Ça tourne comme l’eau dans un bassin ! »'], gao: ['« Gao. Rangé. »'], fuwa: ['« Fuwa… Ça tourne, ça tourne… »'], saya: ['« Le mitsudomoe. On le voit sur les tambours et sur les tuiles, partout au Japon. »'] },
    tomoeKoban: ['Derrière la tablette, quelque chose glisse et tinte : un koban !'],
    tabletteFini: ['La tablette aux trois virgules. Elles se courent après sans jamais se rattraper.'],
  },
  en: {
    noms: { shafu: 'The rickshaw puller', ecolier: 'The schoolboy', obaasan: 'The grandma', promeneur: 'The stroller', fidele: 'The regular', grimpeur: 'The hiker', photographe: 'The photographer', allumeur: 'The lantern lighter', miko: 'The shrine maiden', touriste: 'The traveller', guji: 'The priest', wasan: 'The maths teacher', lyceen: 'The student', dame: 'The lady in kimono' },
    tampons: {
      ishidan: ['The 135 steps', 'at the top of the great stone stairs: turn round toward the town'],
      temizu: ['The water basin', 'in the forecourt, south of the stairs: rinse your hands at the bamboo spout'],
      romon: ['The two-storey gate', 'in front of the great vermilion gate: look up at its plaque with golden letters'],
      sanpai: ['The two roofs', 'inside the cloister, in front of the prayer hall: say a prayer'],
      sangaku: ['The maths tablets', 'in the north gallery of the cloister: solve the problem on the practice tablet'],
    },
    arrivee: ['Here you are at the foot of Isaniwa shrine. The puller catches his breath: the street was a little uphill!'],
    virgule: '.',
    shafu: ['So, how was the shrine? 135 steps: that wakes the calves up!', 'Shall I take you back to Dōgo Onsen, to the clock square?'],
    shafuNuit: ['The lanterns are lit up there, did you see?', 'Shall I take you back to Dōgo Onsen? The square is pretty at night.'],
    shafuNon: ['Take your time. I’m not going anywhere.'],
    shafuOui: ['Hop on! Hold tight: it’s downhill all the way to the square.'],
    shafuBientot: ['The street to Dōgo Onsen is closed today. Come back soon!'],
    obaasan: ['I sit here every evening. The sun sets right in front of the stairs.', 'In October, from the 5th to the 7th, it’s the autumn festival. On the last day, in front of the station, the portable shrines are rammed against each other!'],
    obaasanNuit: ['Good evening. The lanterns with the red sun are lit: go up and see them.'],
    pilier: ['A carved stone pillar: “伊佐爾波神社”, Isaniwa-jinja.', 'Ahead of you, 135 stone steps. At the very top, the shrine.'],
    ecolier: ['See those stairs? 135 steps! I run up them every day after school.', 'Want to race? On the way you have to ring both bells: the one on the first landing, on the left, and the one on the second, on the right.'],
    ecolierEncore: ['Another race to the top? Don’t forget the two bells!'],
    courseConsigne: ['On “go”, climb! Pass under the bell of the first landing, on the left, then under the one of the second, on the right.', 'The clock stops at the top, in the forecourt.'],
    courseAide: 'Climb! Both bells: left, then right.',
    courseTemps: (t, m) => [`At the top! ${t} seconds. ${['Both bells rang, and what speed: gold medal!', 'A fine climb: silver medal!', 'Bronze medal. Take the shortest way from one bell to the other and you’ll be faster.'][m]}`],
    courseRecord1: (t) => [`Your first record: ${t} s.`],
    courseRecord: (t) => [`New record: ${t} s!`],
    courseRecordNon: (t) => [`Your record is still ${t} s.`],
    courseCloche: ['You’re at the top… but one bell is missing! The race doesn’t count.', 'The schoolboy is waiting at the bottom to start again.'],
    courseLent: ['Time ran out long ago… The schoolboy, down below, is happy to start again.'],
    courseParti: ['You walked away from the stairs: the race stops here.'],
    courseCompagnon: { kon: ['“One hundred and thirty-five steps. I counted them. Twice.”'], pon: ['“Pon… My tummy rang louder than the bells.”'], chapu: ['“Chapu! Shall we go down and do it again?”'], gao: ['“Gao. Not tired.”'], fuwa: ['“Fuwa… I floated up.”'], saya: ['“A bell carries far. Up there, they surely heard you coming.”'] },
    grimpeur: ['Phew… two flights done. I’m catching my breath… and enjoying the view.', 'They say 135 steps. I’ve counted 90 so far: it adds up!'],
    photographe: ['You can see the whole town from here. I’m waiting for the sun to touch the roofs.', 'Turn round in the middle, at the top of the steps: that’s the best picture.'],
    photographeNuit: ['The town lights up, window after window. I’ll stay a little longer.'],
    allumeurSoir: ['These white lanterns with a red sun: I light them one by one when the day fades.', 'Shall I light them now? Night will fall on the shrine.'],
    allumeurMatin: ['Good evening! They shine nicely, don’t they? Shall I put them out? Day will come back.'],
    miko: ['Welcome to Isaniwa shrine. Here we honour Emperor Ōjin, Emperor Chūai, Empress Jingū and the three Munakata goddesses.', 'Our crest is three commas chasing each other: the “hidari mitsudomoe” (左三つ巴). You’ll see it on the curtains.'],
    touriste: ['I’m writing my wish on a wooden tablet, an ema. But what should I ask for?', 'Strong calves, maybe, to get back down the 135 steps…'],
    camphrier: ['A very tall camphor tree with a sacred rope around it. Its leaves smell good when you rub them.'],
    ema: ['Dozens of little wooden tablets: ema. “Pass my exam”, “Get well soon, Mum”, “Climb the steps without stopping”…'],
    lanternes: ['White paper lanterns painted with a red circle, like a sun. They are lit in the evening.'],
    lanternesNuit: ['The lanterns with the red sun glow in the night.'],
    chatSanctuaire: ['A cat sleeps in front of the shrine office. It opens one eye only: you are not dinner time.'],
    ishidan: ['You turn round. The 135 stone steps plunge toward the street, and the town stretches to the horizon.', 'The evening sun turns the stone to gold.'],
    ishidanNuit: ['You turn round. The 135 steps go down into the night, between the lanterns. Far away, the town glitters.'],
    ishidanCompagnon: { kon: ['“From here you can see who’s coming long before they arrive. Handy.”'], pon: ['“Pon! It smells of dango down there… No? Was I dreaming?”'], chapu: ['“Chapu! The sun drops into the town like into a bath!”'], gao: ['“Gao. High.”'], fuwa: ['“Fuwa… The roofs look like little waves.”'], saya: ['“One hundred and thirty-five steps to leave the town behind.”'] },
    temizu: ['Water runs from a bamboo spout. You take a ladle: the left hand, the right hand, then the mouth.', 'Now you are ready to go in.'],
    temizuCompagnon: { kon: ['“Left, right, mouth. Noted.”'], pon: ['“Pon? You don’t drink it? Shame.”'], chapu: ['“Chapu! Chapu! One more ladle!”'], gao: ['“Gao. Cold.”'], fuwa: ['“Fuwa… The bamboo sings as it runs.”'], saya: ['“One comes clean before the gods. It is only polite.”'] },
    romon: ['The great two-storey gate (楼門), all vermilion under its grey tiles.', 'On the plaque, in golden letters: “伊佐尓波神社”. The third character is written 尓 on the plaque, and 爾 in the official name. It is the same word!', 'On the purple curtain: the crest with three commas.'],
    romonCompagnon: { kon: ['“尓 and 爾… Two ways to write one word. Humans love to complicate things.”'], pon: ['“Pon! Red as a candy apple.”'], chapu: ['“Chapu! The curtain is dancing!”'], gao: ['“Gao. Big gate.”'], fuwa: ['“Fuwa… The three commas spin, if you look long enough.”'], saya: ['“A gate with an upper floor, like a palace’s. The gods are well housed here.”'] },
    sanpai: ['A coin in the box. Two bows, two claps, one bow.', 'You close your eyes for a moment.'],
    hachiman: ['From the side, the shrine has two roofs, one behind the other, meeting in the middle: the front hall and the back hall.', 'This is the Hachiman style (八幡造). Isaniwa is one of its three great examples, with Iwashimizu Hachiman-gū and Usa Jingū.'],
    sanpaiCompagnon: { kon: ['“Two roofs for one shrine. A hallway and a living room, so to speak.”'], pon: ['“Pon… I asked for a big meal. Shh.”'], chapu: ['“Chapu! The rain must run between the two roofs!”'], gao: ['“Gao. Wish made.”'], fuwa: ['“Fuwa… My wish flew away over the roof.”'], saya: ['“Three great shrines built this way in all Japan. We are standing before one of them.”'] },
    guji: ['The shrine you see was rebuilt from 1664 to 1667 by the lord Matsudaira Sadanaga.', 'It is said he had made a vow before an archery trial. His wish granted, he kept his word.', 'The sanctuary at the back, the gate and the cloister are Important Cultural Properties.'],
    wasan: ['These tablets are “sangaku” (算額): geometry problems painted on wood and offered to the shrine.', 'There are 22 of them here. The oldest dates from 1803!', 'Try the practice tablet, just there. It is easier.'],
    lyceen: ['A circle in a triangle in a circle… People in the old days solved that without a calculator!'],
    promeneur: ['Fresh out of the bath, and off to the shrine. Well… first I look at the stairs.', '135 steps. I count them every time, and I get it wrong every time.'],
    fidele: ['I come here every week. I say hello to the big camphor tree, then I walk round the court.', 'Walk slowly: here, even the pigeons take their time.'],
    dame: ['I come and sit here when it is hot. The wind comes through the green-barred windows.', 'Have you looked at the sanctuary from the side? It has two roofs.'],
    vieille: ['A tablet darker than the others, worn by time. The oldest one in the shrine dates from 1803.'],
    grandsEma: ['Large painted ema, offered to the shrine. “Ema” means “painted horse”: long ago, people offered a real horse!'],
    tokiwa: ['In the court, a small shrine under its bark roof: 常盤新田霊社.'],
    sangakuLire: ['A practice tablet, for visitors. On it, a flight of stairs and a little red pilgrim.', '“A pilgrim climbs 3 steps every 2 seconds. The stairs have 135 steps.”'],
    sangakuQuestion: ['“In how many seconds does he reach the top?”'],
    sangakuChoix: ['60 seconds', '90 seconds', '135 seconds'],
    sangakuFaux: ['“Hmm… Count again,” says the teacher. “How many times does 3 go into 135?”'],
    sangakuJuste: ['“135 ÷ 3 = 45, and 45 × 2 = 90. Correct!” You brush in the answer.'],
    sangakuDeja: ['Your answer is still there, in brush strokes: 90 seconds.'],
    sangakuCompagnon: { kon: ['“90. I had it before you. Almost.”'], pon: ['“Pon… 135 steps, how many dango is that?”'], chapu: ['“Chapu! What if the pilgrim slips?”'], gao: ['“Gao. Ninety.”'], fuwa: ['“Fuwa… Offering a problem to the gods… They must have fun.”'], saya: ['“People thanked the gods for a fine solution. Knowledge is an offering.”'] },
    rond_eau: ['A wooden disc is floating in the basin! A purple comma is painted on it. You fish it out.'],
    rond_palier: ['A wooden disc, lying on the kerb of the landing. A purple comma is painted on it. You pick it up.'],
    rond_table: ['On the table, beside the visitors’ book: a wooden disc painted with a purple comma. You take it.'],
    rondTablette: ['This disc is just the size of a hollow… At the back of the cloister, a tablet is waiting for its pieces.'],
    rondTous: ['Three discs, three commas! Time to go and see the tablet at the back of the cloister.'],
    tablette: ['A tablet unlike the others: a large circle drawn in ink, and three round hollows, empty.', 'Below, in brush strokes: “Three commas chase one another. Who will bring them back?”'],
    afaire_eau: ['An empty hollow. “The first one is thirsty: it is where hands are rinsed.”'],
    afaire_palier: ['An empty hollow. “The second one stopped on the way: on the first landing of the stairs, on the south kerb.”'],
    afaire_table: ['An empty hollow. “The third one reads over shoulders: on the table of the south gallery.”'],
    fait_eau: ['The disc from the basin: in your pocket.'],
    fait_palier: ['The disc from the landing: in your pocket.'],
    fait_table: ['The disc from the table: in your pocket.'],
    tablettePoser: ['You set the three discs in the hollows. They fit: click, click, click.'],
    tabletteTrois: ['The three commas follow each other in a ring: the shrine’s crest, the “hidari mitsudomoe” (左三つ巴)!', 'The tablet is finished.'],
    tomoeCompagnon: { kon: ['“Three commas chasing each other. None wins. I like that.”'], pon: ['“Pon! They look like three tadpoles.”'], chapu: ['“Chapu! It swirls like water in a basin!”'], gao: ['“Gao. Tidy.”'], fuwa: ['“Fuwa… Round and round…”'], saya: ['“The mitsudomoe. You see it on drums and roof tiles all over Japan.”'] },
    tomoeKoban: ['Behind the tablet, something slides and clinks: a koban!'],
    tabletteFini: ['The tablet with three commas. They chase each other and never catch up.'],
  },
  ja: {
    noms: { shafu: '人力車の　おにいさん', ecolier: '小学生', obaasan: 'おばあさん', promeneur: 'さんぽの　おじさん', fidele: 'いつもの　おばさん', grimpeur: 'ハイカー', photographe: 'カメラマン', allumeur: 'ちょうちんの　おじさん', miko: 'みこさん', touriste: 'たびの　おねえさん', guji: 'かんぬしさん', wasan: '数学の　先生', lyceen: '高校生', dame: 'きものの　おばさん' },
    tampons: {
      ishidan: ['135だんの　石だん', '大きな　石だんの　上：まちの　ほうを　ふりかえる'],
      temizu: ['手水舎', 'けいだい、石だんの　みなみ：竹の　くちから　出る　水で　手を　あらう'],
      romon: ['楼門（ろうもん）', '赤い　大きな　もんの　まえ：金いろの　もじの　がくを　見上げる'],
      sanpai: ['ふたつの　やね', 'かいろうの　中、申殿の　まえ：おまいりを　する'],
      sangaku: ['算額（さんがく）', 'かいろうの　北がわ：れんしゅうの　算額の　もんだいを　とく'],
    },
    arrivee: ['伊佐爾波神社の　石だんの　下に　ついたよ。人力車の　おにいさんは　ひといき。みちが　すこし　のぼりだったからね！'],
    virgule: '.',
    shafu: ['じんじゃは　どうだった？　135だん、あしが　めを　さますだろう！', '道後温泉の　とけいの　ひろばまで　おくろうか？'],
    shafuNuit: ['上の　ちょうちんに　ひが　ついたね、見た？', '道後温泉まで　おくろうか？　よるの　ひろばも　きれいだよ。'],
    shafuNon: ['ゆっくり　して　いって。ここで　まって　いるよ。'],
    shafuOui: ['のって！　しっかり　つかまって。ひろばまで　ずっと　くだりだ。'],
    shafuBientot: ['きょうは　道後温泉への　みちが　しまって　いるんだ。また　きてね！'],
    obaasan: ['まいばん　ここに　すわるの。おひさまが　石だんの　ましょうめんに　しずむのよ。', '10月の　5日から　7日は　あきまつり。さいごの　日は　えきの　まえで　おみこしを　ぶつけあうの。「はちあわせ」と　いうのよ！'],
    obaasanNuit: ['こんばんは。赤い　まるの　ちょうちんに　ひが　ついたよ。のぼって　見て　おいで。'],
    pilier: ['石の　はしらに　ほって　ある：「伊佐爾波神社」。いさにわじんじゃ。', 'めの　まえに　石だんが　135だん。いちばん　上が　じんじゃだ。'],
    ecolier: ['この　石だん、見える？　135だん！　ぼくは　まいにち　がっこうの　あと　はしって　のぼるんだ。', 'きょうそう　しよう？　とちゅうで　すずを　ふたつ　ならすんだよ。ひとつめの　おどりばの　ひだり、ふたつめの　おどりばの　みぎ。'],
    ecolierEncore: ['もういちど　上まで　きょうそう　する？　すず　ふたつを　わすれないで！'],
    courseConsigne: ['「スタート」で　のぼって！　ひとつめの　おどりばの　ひだりの　すず、ふたつめの　おどりばの　みぎの　すずの　下を　とおるんだ。', '上の　けいだいに　ついたら　タイムが　とまるよ。'],
    courseAide: 'のぼれ！　すずは　ふたつ：ひだり、つぎに　みぎ。',
    courseTemps: (t, m) => [`ついた！　${t}びょう。${['すずは　ふたつとも　なった。すごい　はやさ：金メダル！', 'いい　のぼり：銀メダル！', '銅メダル。すずから　すずへ　いちばん　ちかい　みちを　いくと、もっと　はやく　なるよ。'][m]}`],
    courseRecord1: (t) => [`はじめての　きろく：${t}びょう。`],
    courseRecord: (t) => [`しんきろく：${t}びょう！`],
    courseRecordNon: (t) => [`きろくは　${t}びょうの　まま。`],
    courseCloche: ['上に　ついた…　でも　すずが　ひとつ　たりない！　こんかいは　きろくに　ならないよ。', '小学生が　下で　まって　いる。もういちど　やろう。'],
    courseLent: ['じかんが　たちすぎたよ…　下の　小学生は　もういちど　やっても　いいって。'],
    courseParti: ['石だんから　はなれたので、きょうそうは　ここまで。'],
    courseCompagnon: { kon: ['「135だん。かぞえたよ。にかい。」'], pon: ['「ポン…　すずより　ぼくの　おなかの　ほうが　大きく　なった。」'], chapu: ['「チャプ！　おりて　もういっかい　やる？」'], gao: ['「ガオ。つかれて　いない。」'], fuwa: ['「フワ…　ぼくは　ふわふわ　うかんで　のぼったよ。」'], saya: ['「すずの　音は　とおくまで　とどく。上では　きっと　きみの　足音が　きこえて　いた。」'] },
    grimpeur: ['ふう…　ふたつぶん　のぼった。ちょっと　ひとやすみ…　ながめも　いいしね。', '135だんと　いうけど、ここまでで　90だん　かぞえた。あって　いるね！'],
    photographe: ['ここから　まちが　ぜんぶ　見える。おひさまが　やねに　さわるのを　まって　いるんだ。', '石だんの　上の　まんなかで　ふりかえって　ごらん。いちばん　いい　しゃしんに　なるよ。'],
    photographeNuit: ['まちの　まどに　ひとつずつ　あかりが　つく。もうすこし　ここに　いるよ。'],
    allumeurSoir: ['赤い　まるの　白い　ちょうちんは、日が　くれると　わたしが　ひとつずつ　ともすんだ。', 'いま　ともそうか？　じんじゃに　よるが　くるよ。'],
    allumeurMatin: ['こんばんは！　よく　ひかって　いるだろう？　けそうか？　あさが　もどって　くるよ。'],
    miko: ['伊佐爾波神社へ　ようこそ。おうじんてんのう、ちゅうあいてんのう、じんぐうこうごう、そして　むなかたの　三人の　めがみさまを　おまつり　して　います。', 'ごしんもんは　まがたまの　ような　かたちが　みっつ　まわる「左三つ巴（ひだりみつどもえ）」。まくに　ついて　いますよ。'],
    touriste: ['木の　いた、絵馬に　ねがいごとを　かくの。でも　なにを　おねがい　しよう？', '135だんを　おりられる　じょうぶな　あし、かな…'],
    camphrier: ['とても　大きな　クスノキ。しめなわが　まいて　ある。はっぱを　もむと　いい　においが　する。'],
    ema: ['小さな　木の　いたが　たくさん：絵馬だ。「しけんに　うかりますように」「おかあさんが　げんきに　なりますように」「石だんを　とまらずに　のぼれますように」…'],
    lanternes: ['白い　かみの　ちょうちん。おひさまみたいな　赤い　まるが　かいて　ある。ゆうがたに　ひを　ともす。'],
    lanternesNuit: ['赤い　まるの　ちょうちんが　よるに　ひかって　いる。'],
    chatSanctuaire: ['しゃむしょの　まえで　ねこが　ねて　いる。かためだけ　あけた。きみは　ごはんの　じかんじゃ　ないからね。'],
    ishidan: ['ふりかえる。135だんの　石だんが　みちへ　おちて　いき、まちが　ずっと　むこうまで　ひろがって　いる。', 'ゆうひが　石を　金いろに　そめる。'],
    ishidanNuit: ['ふりかえる。135だんの　石だんが　とうろうの　あいだを　よるの　中へ　おりて　いく。とおくで　まちが　ひかって　いる。'],
    ishidanCompagnon: { kon: ['「ここからなら、のぼって　くる　人が　ずっと　まえに　見える。べんりだ。」'], pon: ['「ポン！　下から　だんごの　においが…　しない？　ゆめ　かな？」'], chapu: ['「チャプ！　おひさまが　おふろみたいに　まちに　つかって　いく！」'], gao: ['「ガオ。たかい。」'], fuwa: ['「フワ…　やねが　小さな　なみみたい。」'], saya: ['「135だんで、まちを　うしろに　おいて　いく。」'] },
    temizu: ['竹の　くちから　水が　ながれる。ひしゃくを　とって、ひだり手、みぎ手、さいごに　口。', 'これで　おまいりの　じゅんびが　できた。'],
    temizuCompagnon: { kon: ['「ひだり、みぎ、口。おぼえた。」'], pon: ['「ポン？　のまないの？　ざんねん。」'], chapu: ['「チャプ！　チャプ！　もう　いっぱい！」'], gao: ['「ガオ。つめたい。」'], fuwa: ['「フワ…　竹が　うたいながら　ながれて　いる。」'], saya: ['「かみさまの　まえには　きれいに　なって　いく。それが　れいぎだ。」'] },
    romon: ['にかいだての　大きな　もん、楼門（ろうもん）。ぜんぶ　しゅいろで、やねは　はいいろの　かわら。', 'がくには　金いろの　もじで「伊佐尓波神社」。三つめの　じは　がくでは「尓」、ただしい　なまえでは「爾」。おなじ　ことばだよ！', 'むらさきの　まくには　三つ巴の　しるし。'],
    romonCompagnon: { kon: ['「尓と　爾…　ひとつの　ことばに　ふたつの　かきかた。にんげんは　むずかしく　するのが　すきだ。」'], pon: ['「ポン！　りんごあめみたいに　赤い。」'], chapu: ['「チャプ！　まくが　おどって　いる！」'], gao: ['「ガオ。大きい　もん。」'], fuwa: ['「フワ…　じっと　見て　いると　三つ巴が　まわるよ。」'], saya: ['「ごてんのような　にかいだての　もん。ここの　かみさまは　いい　すまいだ。」'] },
    sanpai: ['おさいせんを　ひとつ。二れい、二はくしゅ、一れい。', 'すこしの　あいだ　目を　とじる。'],
    hachiman: ['よこから　見ると、ほんでんには　やねが　ふたつ。まえと　うしろに　ならんで、まんなかで　つながって　いる。まえの　へやと　おくの　へやだ。', 'これが　八幡造（はちまんづくり）。伊佐爾波神社は、石清水八幡宮、宇佐神宮と　ならぶ　三つの　だいひょうの　ひとつ。'],
    sanpaiCompagnon: { kon: ['「ひとつの　じんじゃに　やねが　ふたつ。げんかんと　いま、という　ところか。」'], pon: ['「ポン…　ごちそうを　おねがい　した。ないしょ。」'], chapu: ['「チャプ！　あめは　ふたつの　やねの　あいだを　ながれるんだね！」'], gao: ['「ガオ。おねがい　した。」'], fuwa: ['「フワ…　ぼくの　おねがいは　やねを　こえて　とんで　いった。」'], saya: ['「日本じゅうで　三つの　大きな　おやしろが　この　つくり。その　ひとつの　まえに　いる。」'] },
    guji: ['いまの　おやしろは、1664年から　1667年に　とのさまの　松平定長（まつだいら　さだなが）が　たてなおした　ものです。', 'ゆみの　しあいの　まえに　がんを　かけたと　つたえられて　います。ねがいが　かない、やくそくを　まもったのです。', 'ほんでん、楼門、かいろうは　くにの　じゅうようぶんかざいです。'],
    wasan: ['この　いたは「算額（さんがく）」。ずけいの　もんだいを　木に　かいて、じんじゃに　おさめた　ものだよ。', 'ここには　22まい　ある。いちばん　ふるいのは　1803年！', 'そこの　れんしゅうの　算額を　やって　ごらん。やさしいよ。'],
    lyceen: ['まるの　中に　さんかく、その　中に　まる…　むかしの　人は　でんたく　なしで　といたんだ！'],
    promeneur: ['おふろあがりに　じんじゃへ　おまいり。…そのまえに、石だんを　ながめるんだ。', '135だん。まいかい　かぞえて、まいかい　まちがえる。'],
    fidele: ['まいしゅう　ここに　来るの。大きな　くすのきに　あいさつして、けいだいを　ひとまわり。', 'ゆっくり　あるいてね。ここでは　ハトも　のんびりよ。'],
    dame: ['あつい　日は　ここに　すわりに　くるの。みどりの　こうしの　まどから　かぜが　とおるのよ。', 'おやしろを　よこから　見た？　やねが　ふたつ　あるのよ。'],
    vieille: ['ほかより　くろずんだ　いた。じかんが　たって　すりへって　いる。この　じんじゃで　いちばん　ふるい　算額は　1803年の　もの。'],
    grandsEma: ['じんじゃに　おさめられた　大きな　絵馬。「絵馬」は「えに　かいた　うま」。むかしは　ほんものの　うまを　おさめたんだ！'],
    tokiwa: ['にわに、ひわだの　やねの　小さな　おやしろ：常盤新田霊社。'],
    sangakuLire: ['おまいりの　人の　ための　れんしゅうの　算額。石だんと　小さな　赤い　たびびとが　かいて　ある。', '「たびびとは　2びょうで　3だん　のぼる。石だんは　135だん。」'],
    sangakuQuestion: ['「上に　つくまで　なんびょう？」'],
    sangakuChoix: ['60びょう', '90びょう', '135びょう'],
    sangakuFaux: ['「うーん…　もういちど　かぞえて　ごらん」と　先生。「135の　中に　3は　いくつ　ある？」'],
    sangakuJuste: ['「135 ÷ 3 = 45、45 × 2 = 90。せいかい！」ふでで　こたえを　かいた。'],
    sangakuDeja: ['ふでで　かいた　こたえが　のこって　いる：90びょう。'],
    sangakuCompagnon: { kon: ['「90。きみより　さきに　わかった。ほとんど。」'], pon: ['「ポン…　135だんは　だんご　なんぼん　ぶん？」'], chapu: ['「チャプ！　たびびとが　すべったら　どうなるの？」'], gao: ['「ガオ。きゅうじゅう。」'], fuwa: ['「フワ…　かみさまに　もんだいを　おくる…　かみさまも　たのしいだろうね。」'], saya: ['「いい　こたえが　見つかった　ことを　かみさまに　かんしゃ　した。まなびも　おそなえだ。」'] },
    rond_eau: ['手水の　水に　木の　まるい　いたが　うかんで　いる！　むらさきの　ともえ（巴）の　えが　かいて　ある。すくいあげた。'],
    rond_palier: ['おどりばの　ふちの　石に　木の　まるい　いた。むらさきの　ともえ（巴）の　えが　かいて　ある。ひろった。'],
    rond_table: ['つくえの　上、きちょうの　よこに　木の　まるい　いた。むらさきの　ともえ（巴）の　えが　かいて　ある。もらって　いこう。'],
    rondTablette: ['この　まるは　くぼみに　ぴったりの　大きさ…　かいろうの　おくで、いたが　まって　いる。'],
    rondTous: ['まるが　みっつ、ともえが　みっつ！　かいろうの　おくの　いたを　見に　いこう。'],
    tablette: ['ほかとは　ちがう　いた。すみで　かいた　大きな　まると、からっぽの　まるい　くぼみが　みっつ。', '下に　ふでで：「みっつの　ともえが　おいかけっこ。だれが　つれもどす？」'],
    afaire_eau: ['からっぽの　くぼみ。「ひとつめは　のどが　かわいた。手を　あらう　ところに　いる。」'],
    afaire_palier: ['からっぽの　くぼみ。「ふたつめは　とちゅうで　とまった。石だんの　ひとつめの　おどりば、みなみの　ふちの　上。」'],
    afaire_table: ['からっぽの　くぼみ。「みっつめは　人の　かたごしに　よんで　いる。みなみの　かいろうの　つくえの　上。」'],
    fait_eau: ['手水の　まる：ポケットの　中。'],
    fait_palier: ['おどりばの　まる：ポケットの　中。'],
    fait_table: ['つくえの　まる：ポケットの　中。'],
    tablettePoser: ['みっつの　まるを　くぼみに　はめる。カチ、カチ、カチ。'],
    tabletteTrois: ['みっつの　ともえが　わに　なって　おいかけあう。この　じんじゃの　ごしんもん、「左三つ巴（ひだりみつどもえ）」だ！', 'いたが　できあがった。'],
    tomoeCompagnon: { kon: ['「おいかけあう　みっつの　ともえ。だれも　かたない。きらいじゃ　ない。」'], pon: ['「ポン！　おたまじゃくしが　さんびき　みたい。」'], chapu: ['「チャプ！　手水の　水みたいに　ぐるぐる　まわる！」'], gao: ['「ガオ。かたづいた。」'], fuwa: ['「フワ…　まわる、まわる…」'], saya: ['「三つ巴。たいこにも　かわらにも、日本じゅうで　見かける　しるしだ。」'] },
    tomoeKoban: ['いたの　うらで　なにかが　すべって　チリンと　なった：小判だ！'],
    tabletteFini: ['三つ巴の　いた。おいかけあって、いつまでも　おいつかない。'],
  },
};
