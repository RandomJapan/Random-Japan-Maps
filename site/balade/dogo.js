// ================================================================
//  Dōgo Onsen (道後温泉), à Matsuyama, dans la préfecture d'Ehime : le quartier des bains (2026-12-06 : le quinzième lieu de la
//  balade ; le propriétaire : « Dōgo Onsen sera la prochaine balade », puis « b, en deux parties, tu peux commencer »).
//  Le lieu a deux parties, comme Udo et Yakushima : ici, le quartier des bains ; de la place Hōjōen, un pousse-pousse mène au
//  sanctuaire Isaniwa (isaniwa.js), en haut de ses 135 marches.
//  — la gare (道後温泉駅, rebâtie en 1986 d'après celle de 1911) et le train Botchan (坊っちゃん列車) sur sa voie ;
//  — la place Hōjōen (放生園) : l'horloge à automates (坊っちゃんカラクリ時計, 1994), le bain de pieds, la statue de Masaoka Shiki ;
//  — la galerie marchande en L (道後商店街, « 道後ハイカラ通り ») ;
//  — l'annexe Asuka-no-Yu (飛鳥乃湯泉, 2017), Tsubaki-no-Yu (椿の湯) et leur cour : le ruisseau d'eau chaude, les camélias ;
//  — le bâtiment principal (道後温泉本館, 1894-1924, bien culturel important) : ses quatre ailes, la tour du tambour (振鷺閣) et son
//    héron blanc, la pierre 玉の石, la porte impériale (御成門) ;
//  — la colline Kanmuriyama (冠山) : la promenade du ciel (空の散歩道) et son bain de pieds au-dessus des toits, le sanctuaire Yu
//    Jinja (湯神社).
//  Les sources (le site officiel des bains dogo.jp, la ville de Matsuyama, l'agence des affaires culturelles, dogo.or.jp) et ce
//  qui n'est pas confirmé sont dans instructions/balade.md, « Dōgo Onsen ». Rien du « Voyage de Chihiro » ; pas de copie de
//  l'installation de fleurs de Mika Ninagawa dans la cour ; les boutiques n'ont pas de vrais noms de marque.
//  Les distances sont resserrées (la galerie fait 250 m dans le vrai) ; les bâtiments gardent leur taille et leur place les uns
//  par rapport aux autres. Les hauteurs de la Honkan sont estimées sur les photos officielles (aucun chiffre officiel trouvé).
//  Repère : x vers l'est, z vers le sud, y vers le haut, en mètres ; l'origine au milieu de la Honkan. cap : devant = (sin, cos).
//  ctx : { THREE, atelier, P (palette), peinture, perso, maillage }.
// ================================================================
import { creerMonde, interactionsBancs, lisse, hasard, bruitDoux } from './monde.js';
import { MATIERES as M } from './textures.js';
import { indiceVu } from './tresors.js';
import { facadeImmeuble, flancImmeuble, flancsLibres } from './assemblages.js';

// Ses arbres, sculptés dans Blender (le style doux ; arbres.js). Un raté du réseau : ceux de l'atelier.
// Le 2026-12-26 aussi : les pierres et les coussins de mousse du Pavillon d'or ; le héron blanc et la statue de Shiki, d'un seul tenant (outils/balade/blender/dogo.py).
let SCULPTURES = null;
let LAMPES = null; // les lampes du style doux (lampes.js, 2026-12-27) : lanterne() et chochin() les prennent d'elles-mêmes ; les autres (lampadaires, perche, bronze…) se demandent ici
let FONTAINES = null; // les fontaines du style doux, sculptées dans Blender (fontaines.js, 2026-12-31) ; un raté du réseau : celles de l'atelier
export async function preparer() {
  const lampes = import('./lampes.js').catch(() => null);
  const fontaines = import('./fontaines.js').then(({ puiser }) => puiser(import('./sculptures/fontaines.js'), import('./sculptures/fontaine-dogo.js'))).catch(() => null);
  const arbres = import('./arbres.js').then(({ planter }) => planter(import('./sculptures/feuillus.js'), import('./sculptures/pins.js'), import('./sculptures/cedres.js')));
  const [{ lireSculpture }, pierres, statues] = await Promise.all([import('./sculptures.js'), import('./sculptures/kinkakuji.js'), import('./sculptures/dogo.js'), arbres]);
  SCULPTURES = { ...lireSculpture(pierres.default), ...lireSculpture(statues.default) };
  LAMPES = await lampes;
  FONTAINES = await fontaines;
}
/** Une statue sculptée, de près et de loin ; teinter(x, y, z, ton) → la couleur d'un point, d'après sa place dans la sculpture. */
function poserStatue(THREE, a, nom, teinter, q) {
  for (const [n, f] of [[3, nom], [4, `loin_${nom}`]]) a.niveau(n, () => {
    const { sommets, index, creux, ton } = SCULPTURES[f], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(sommets, 3)); g.setIndex(new THREE.BufferAttribute(index, 1));
    a.piece(g, teinter(0, 0.5, 0, 0), { nuance: 0, fil: false, arrondi: 0.001, volume: [0, 0, 0, 1e6], ...q, parSommet: (x, y, z, k) => { const i = index[k], c = teinter(sommets[3 * i], sommets[3 * i + 1], sommets[3 * i + 2], ton[i] / 255); return [c, c, 0, 0.45 + 0.55 * Math.min(1, creux[i] / 200)]; } });
  });
  return a;
}

const PI = Math.PI;
const melange = (a, b, t) => a + (b - a) * t;
// (les records des petits jeux : le demi-tour de la locomotive)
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
// Là où l'on marche (des rectangles [x0, x1, z0, z1], au niveau de la rue : y = 0)
const PARVIS = [-122, -38, 75, 100];      // la place de la gare et la place Hōjōen
const GAL_NS = [-93, -87, 5, 75];         // la galerie, du sud (la gare) au nord
const GAL_EO = [-93, -36, -1, 5];         // le coin, puis la galerie vers l'est (la Honkan)
const RUE_O = [-154, -93, -1, 5];         // la rue de l'ouest, devant les deux autres bains
const AVANT = [-154, -93.9, -9, -1];      // le devant dallé d'Asuka-no-Yu et de Tsubaki-no-Yu
const COUR = [-131, -113, -37, -9];       // la cour entre les deux
const PLACE = [-36, 30, -28, 22];         // la place autour de la Honkan, la rue du sud et celle de l'est
// la colline : l'escalier (il monte vers le sud, en face de la Honkan), la promenade du ciel, la cour de Yu Jinja
const YS = 13.2;
const ESC = { x0: 16, x1: 19, z0: 22.3, giron: 0.32, contre: 0.2, n1: 33, palier: 1.8 };
ESC.zp = ESC.z0 + ESC.n1 * ESC.giron;                 // le palier du milieu
ESC.z2 = ESC.zp + ESC.palier;                         // le pied de la seconde volée
ESC.z1 = ESC.z2 + ESC.n1 * ESC.giron;                 // le haut
const TERRASSE = [13, 44, ESC.z1, 56];
const COUR_YU = [44, 74, 44, 74];
// (la boutique de dango, où l'on entre : son lot dans le rang de l'ouest de la galerie, sa porte en z, sa salle devant le comptoir)
const DANGO_PORTE = [24.9875, 28.9875], DANGO_SALLE = [-98.58, -93, 23.22, 30.755];
const ZONES_BAS = [PARVIS, GAL_NS, GAL_EO, RUE_O, AVANT, COUR, PLACE, DANGO_SALLE];
const ZONES_HAUT = [TERRASSE, COUR_YU];
const ESCALIER = [ESC.x0, ESC.x1, 22, ESC.z1 + 0.02];

// La Honkan : l'aile du nord (神の湯本館, trois niveaux), l'entrée (玄関棟, à l'ouest), l'aile du sud (南棟) et son bout de trois niveaux,
// l'aile de l'est (又新殿・霊の湯棟), le cœur (les salles des bains)
const H_N = [-17, 10, -13, -3.5], H_ENT = [-20, -14, -3.5, 11], H_SUD = [-14, 5, 4, 11.5], H_SE = [5, 17, 4, 14.5], H_EST = [10, 19, -11, 4.6], H_COEUR = [-14, 10, -3.5, 4];
// (ce qui arrête : les ailes, et ce que ferment la grille aux hérons au nord et à l'ouest, la bande plantée du sud, le mur blanc de l'est)
const PLEINS = [[-18.4, 10, -15.4, -3.5], H_ENT, [-14, 5, 4, 12.7], H_SE, [10, 20.5, -13, 14.5], H_COEUR];
// (le hall de l'entrée, où l'on entre : la billetterie 札場 ; sa porte à l'ouest)
const HALL = [-19.55, -15.55, 1.45, 7.55], PORTE = [-20.5, -19.5, 3.5, 5.5];
const ASUKA = [-154, -131, -50, -9], TSUBAKI_E = [-113, -93.6, -47, -9], TSUBAKI_N = [-131, -113, -62, -37];
const GARE = [-122, -104, 100, 118];
// (le style doux : on sort de la gare ; l'horloge à automates droit devant, sous les branches d'un grand arbre, la bouche de la galerie à gauche)
const DEPART_DOUX = { x: -97.0, z: 93.5, cap: 1.98 };

/** Peut-on être en x, z ? Les rues, les places et la colline ; pas dans un bâtiment (sauf son hall). */
function dansLeCadre(x, z) {
  for (const Z of ZONES_HAUT) if (dans(Z, x, z)) return true;
  if (dans(ESCALIER, x, z)) return true;
  let ok = false;
  for (const Z of ZONES_BAS) if (dans(Z, x, z)) { ok = true; break; }
  if (!ok) return false;
  if (dans(HALL, x, z) || dans(PORTE, x, z)) return true;
  for (const B of PLEINS) if (dans(B, x, z, 0.27)) return false;
  return true;
}

// ---------------------------------------------------------------- Le relief
/** L'escalier de la colline : sa hauteur en z (le dessus des marches, en pente). */
function hEscalier(z) {
  if (z <= ESC.z0) return 0;
  if (z < ESC.zp) return ((z - ESC.z0) / ESC.giron) * ESC.contre;
  if (z < ESC.z2) return ESC.n1 * ESC.contre;
  if (z < ESC.z1) return (ESC.n1 + (z - ESC.z2) / ESC.giron) * ESC.contre;
  return YS;
}
/** Kanmuriyama (冠山) : la butte boisée, au sud de la Honkan ; son pied au muret de la rue du sud (z 22,3). */
function colline(x, z) {
  const monte = Math.min(z - 22.3, (x - 4.3) * 2.2, (112 - x) * 0.8, 136 - z);
  if (monte <= 0) return 0;
  let h = YS * lisse(0.2, 22.7, monte) + 2.5 * lisse(38, 60, monte) + 0.5 * (bruitDoux(x, z, 9) - 0.5) * lisse(2, 8, monte);
  // les replats : la promenade, la cour du sanctuaire (le sol y revient à plat sur 3 m)
  for (const R of [TERRASSE, COUR_YU]) h = melange(h, YS, lisse(3, 0, dRect(R, x, z)));
  // la tranchée de l'escalier : le sol sous les marches
  const dE = dRect([ESC.x0 - 0.3, ESC.x1 + 0.3, 22.3, ESC.z1], x, z);
  // (en haut, le sol remonte à la terrasse sous les deux dernières marches : à 30 cm sous elles jusqu'au bout, il laissait un creux de
  //  30 cm sur 1,2 m devant la dernière marche, où l'on descendait avant de remonter)
  if (dE < 1.2) h = melange(h, Math.max(0, hEscalier(z) - 0.3 * lisse(ESC.z1, ESC.z1 - 2 * ESC.giron, z)), lisse(1.2, 0, dE));
  return h;
}
/** Les hauteurs autour de Matsuyama, au loin : au nord et à l'est. */
function lointain(x, z) {
  const d = Math.hypot(x, z);
  if (d < 330) return 0;
  const est = lisse(300, 900, x + 0.35 * z) + lisse(500, 1300, -z + 0.2 * x) * 0.8;
  return lisse(330, 700, d) * est * (70 + 90 * bruitDoux(x, z, 260) + 40 * bruitDoux(x + 50, z - 30, 90));
}
function terrain(x, z) {
  if (x > 4 && x < 114 && z > 22 && z < 138) return colline(x, z);
  return lointain(x, z);
}
const ETENDUE = { x0: -1300, x1: 1300, z0: -1300, z1: 1100, pas: 8, fin: { x0: -164, x1: 120, z0: -72, z1: 144, pas: 1 } };
/** Des cases fines là où le sol plie : le pied de la colline, l'escalier, le bord des replats. */
const solDetaille = (x0, z0, x1, z1) => {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (DOUX) return solDetailleDoux(cx, cz);
  return cx > 3 && cx < 78 && cz > 21 && cz < 78;
};
// Le style doux (la V4, 2026-12-26) : vrai seulement quand construire(ctx) l'a demandé ; le sol des visiteurs (à l'encre) ne bouge pas.
let DOUX = false;
// (les plaines du loin, plates, en cases de 16 m au lieu de 8 ; la grille fine finit sur leurs bords. Ce que ça rend, ce sont les arbres, les massifs et l'eau qui le dépensent)
const ETENDUE_DOUCE = { x0: -1300, x1: 1300, z0: -1288, z1: 1112, pas: 16, fin: { x0: -164, x1: 124, z0: -72, z1: 152, pas: 1 } };
/** Les cases fines du style doux : au bord des replats et de l'escalier seulement, pas sous toute la forêt ; et le tour des massifs, dont le bord est rond. */
function solDetailleDoux(cx, cz) {
  if (cx > 3 && cx < 78 && cz > 21 && cz < 78) {
    if (dRect([ESC.x0, ESC.x1, ESC.z0, ESC.z1], cx, cz) < 2.2) return true;
    return [TERRASSE, COUR_YU].some((R) => Math.abs(dRect(R, cx, cz) - 0.6) < 1.4);
  }
  return false;
}
/** Les bâtiments posés sur la ville plate : le sol dessous ne se voit jamais (style doux). */
const SOUS_LES_MURS = [[-16, 9, -12, -4], [-13, 4, 5, 11], [6, 16, 5, 14], [11, 18, -10, 4], [-153, -133, -49, -10], [-121, -105, 102, 117], [-100, -96, 32, 73], [-100, -96, 6, 22], [-84, -80, 14, 73], [-93, -37, -8, -4], [-86, -37, 8, 12],
  [-35, 29, -41, -29], [31, 43, -42, 14], [-35, 3, 24, 34], [-49, -37, -27, -10], [-49, -37, 15, 29], [-153, -102, 7, 15], [-135, -123, 73, 99], [-121, -102, 63, 73], [-77, -39, 62, 73], [-36, -25, 61, 83], [-36, -23, 93, 111], [-102, -39, 111, 122]];
const trouSol = (x0, z0, x1, z1) => DOUX && SOUS_LES_MURS.some((B) => x0 >= B[0] && x1 <= B[1] && z0 >= B[2] && z1 <= B[3]);

// ---------------------------------------------------------------- Le sol, sa couleur
/** Le sol (sa couleur et sa matière, textures.js) en x, z, à la hauteur h. */
function aspectSol(P, x, z, h) {
  const b = bruitDoux(x, z, 5), b2 = bruitDoux(x + 9, z + 4, 1.6);
  // la colline : le sous-bois ; la promenade et la cour du sanctuaire
  if (x > 4 && x < 114 && z > 22.3 && z < 138) {
    if (dans(TERRASSE, x, z, 0.3)) return [b2 > 0.5 ? '#cfc7b4' : '#c6beab', M.dalles];
    if (dans(COUR_YU, x, z, 0.3)) return [b2 > 0.5 ? P.gravier : P.gravierFonce, M.sable];
    if (dans(ESCALIER, x, z, 0.4)) return ['#a9a394', M.pierre];
    return [b > 0.55 ? '#6f8a4e' : '#62804a', M.sousBois];
  }
  // la galerie : ses carreaux clairs entre deux bandes roses ; les places : la pierre ; la cour des bains : le granit pâle
  if (dans(GAL_NS, x, z, 0.4) || dans(GAL_EO, x, z, 0.4)) {
    const bande = Math.abs((dans(GAL_NS, x, z, 0.4) && z > 5 ? x + 90 : z - 2)) > 2.2;
    return [bande ? '#c9a88e' : (b2 > 0.5 ? '#e6dcc8' : '#ded3be'), M.dalles];
  }
  if (DOUX) { const c = dallesDouces(x, z, b, b2); if (c) return c; }
  if (dans(PARVIS, x, z, 0.5)) return [b2 > 0.5 ? '#cdc6b6' : '#c4bcab', M.dalles];
  if (dans(COUR, x, z, 0.3) || dans(AVANT, x, z, 0.3)) return [b2 > 0.5 ? '#d9d5cb' : '#d0ccc1', M.dalles];
  if (dans(PLACE, x, z, 0.5)) {
    // (la rue du sud et celle de l'est : le bitume ; le reste : les dalles de la place)
    if (z > 15.4 || x > 21.2) return [b2 > 0.5 ? '#8f9094' : '#88898d', M.route];
    return [b2 > 0.5 ? '#cfc9bc' : '#c7c1b3', M.dalles];
  }
  if (dans(RUE_O, x, z, 0.5)) return [b2 > 0.5 ? '#bdb8ac' : '#b5b0a4', M.dalles];
  // (la voie du train de Botchan : le ballast)
  if (x > -104.2 && x < -38 && z > 100.3 && z < 104.7) return [b2 > 0.5 ? '#8a8378' : '#7f786e', M.sable];
  // la ville autour : les rues grises, les cours ; au loin, les collines vertes
  if (h > 6) return [b > 0.5 ? '#6f9a58' : '#62904f', M.herbe];
  const d = Math.hypot(x, z);
  if (d > 330) return [b > 0.55 ? '#a9b0a4' : (b > 0.4 ? '#b9b6aa' : '#8fa87e'), M.route];
  return [b2 > 0.5 ? '#9c9c9e' : '#949496', M.route];
}

/** Les places du style doux : des dalles de plusieurs tons, patinées ; de la mousse dans leurs joints au pied des murs, des grilles et des massifs ; un chemin plus clair, de la gare à la
 *  galerie et à l'horloge, là où l'on passe. */
const CHEMINS_DOUX = [[-113, 98.7, -106, 95.6], [-106, 95.6, -91.5, 92.3], [-91.5, 92.3, -76.6, 87], [-98.4, 93.2, -94.2, 81.6], [-94.2, 81.6, -90, 75], [-89.6, 77.4, -76.4, 83.4], [-68.6, 88.4, -62.8, 91.9], [-62.8, 91.9, -38, 88.2]];
const OMBRES_VERTES = [[-99.2, 88.2, 2.2], [-91.6, 85.1, 2.0], [-70, 96, 1.7], [-53.4, 98.2, 1.4], [-58.5, 86.5, 2.4], [-25.6, 12.1, 1.8], [-26.6, -1.5, 1.7], [-127.3, -12.6, 1.1], [-123.6, -17.5, 1.1]];
function dallesDouces(x, z, b, b2) {
  const place = dans(PARVIS, x, z, 0.5), cour = dans(COUR, x, z, 0.3) || dans(AVANT, x, z, 0.3), honkan = dans(PLACE, x, z, 0.5);
  if (!place && !cour && !honkan) return null;
  const grain = hasard(Math.floor(x / 1.5), Math.floor(z / 1.5) + 40);
  let vert = 9;
  for (const [mx, mz, r] of OMBRES_VERTES) vert = Math.min(vert, Math.hypot(x - mx, z - mz) - r);
  if (place) vert = Math.min(vert, z - 75.2, 99.9 - z);
  if (cour) vert = Math.min(vert, x + 131, -113.2 - x);
  if (honkan) vert = Math.min(vert, Math.abs(z + 16.2), 21.9 - z, z + 28, 29.9 - x, Math.abs(x - 20.4) + (z > 15 ? 9 : 0));
  if (honkan && z < -13 && z > -15.3 && x > -18.3 && x < 10 && ![-12, -3.5, 5].some((p) => Math.abs(x - p) < 1.9)) return [b2 > 0.5 ? '#6f8a4e' : '#5a7442', M.mousse];
  if (honkan && x > -18.3 && x < -17 && z > -15 && z < -3.6) return [b2 > 0.5 ? '#6f8a4e' : '#5a7442', M.mousse];
  if (vert < 0.5 + 0.9 * b2) return [grain > 0.5 ? '#a5a88c' : '#979c7e', M.dalles];
  if (place) {
    let d = 9;
    for (const [xa, za, xb, zb] of CHEMINS_DOUX) { const ux = xb - xa, uz = zb - za, t = Math.max(0, Math.min(1, ((x - xa) * ux + (z - za) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(x - xa - t * ux, z - za - t * uz)); }
    if (d < 1.5) return [grain > 0.6 ? '#e2d3b8' : grain > 0.3 ? '#d9c8ab' : '#d0bd9e', M.dalles];
    return [grain > 0.72 ? '#cdc5b2' : grain > 0.42 ? '#bfb6a2' : b > 0.5 ? '#b3aa97' : '#c6bda9', M.dalles];
  }
  if (cour) return [grain > 0.66 ? '#ddd8cb' : grain > 0.33 ? '#cfcabb' : '#c3beae', M.dalles];
  // (la rue, autour : les mêmes dalles, plus sombres)
  if (z > 15.4 || x > 21.2) return [grain > 0.66 ? '#aba496' : grain > 0.33 ? '#a09989' : '#969080', M.dalles];
  return [grain > 0.72 ? '#d6cebd' : grain > 0.42 ? '#c6beac' : b > 0.5 ? '#b8af9c' : '#cbc3b1', M.dalles];
}

/** Ce que le carnet et le menu savent du lieu, sans le construire. */
export const infos = {
  id: 'dogo', carte: 'dogo-onsen-annex-asuka-no-yu', video: '7664666980602957078',
  nom: { en: 'Dōgo Onsen', fr: 'Dōgo Onsen', ja: '道後温泉' }, nomJa: '道後温泉',
  tampons: [
    { id: 'karakuri', motif: 'horloge', ja: 'カラクリ時計', encre: '#b8322a' },
    { id: 'dango', motif: 'dango', ja: '坊っちゃん団子', encre: '#5a8a3a', forme: 'carre' },
    { id: 'asuka', motif: 'tsubaki', ja: '飛鳥乃湯泉', encre: '#c8452e' },
    { id: 'honkan', motif: 'yudama', ja: '神の湯', encre: '#2f5a8a', forme: 'carre' },
    { id: 'sora', motif: 'heron', ja: '空の散歩道', encre: '#3a7a6a' },
  ],
  // (le rôle du compagnon, role.js : ici, un concours de fête)
  role: { jeu: 'concours', talents: ['pon', 'chapu', 'saya'] },
  get textes() { return TEXTES; },
};

/** La nuit : les fenêtres de papier et les lanternes s'allument. */
export const sortesNuit = (P) => ({ [P.shoji]: 'lumiere', [P.shojiCadre]: 'treillis', ...Object.fromEntries(VITRES_CHAUDES.map((c) => [c, 'lumiere'])) });
/** Les papiers des fenêtres de la Honkan dans le style doux : derrière, les salles sont éclairées, même de jour (la façade du nord est toujours à l'ombre). */
const VITRES_CHAUDES = ['#ffecc4', '#fff6e2', '#ffdc9e'];

export function construire(ctx) {
  const { THREE, atelier, P } = ctx;
  const DX = !!ctx.perso?.doux;   // (la V4, 2026-12-26 : ce qui n'existe que dans le style doux ; les visiteurs, à l'encre, gardent le lieu d'avant)
  const fontaine = DX && FONTAINES ? FONTAINES(THREE) : null; // (ses fontaines sculptées et leur eau : fontaines.js)
  DOUX = DX;
  const objets = [], bancs = [], lumieres = [], animes = [], etiquettes = [], vapeurs = [];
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
  };
  // le décor en morceaux (un objet chacun : hors de l'écran, ils ne se dessinent pas)
  const TAILLE_BOIS = DX ? 56 : 30; // (le bois de la colline ; le style doux : moins de morceaux, chacun coûte un dessin par image)
  const morceaux = new Map();
  const morceau = (x, z, taille = 40) => {
    const k = `${taille}:${Math.floor(x / taille)},${Math.floor(z / taille)}`;
    if (!morceaux.has(k)) morceaux.set(k, atelier());
    return morceaux.get(k);
  };
  // (le style doux : la ville au-delà des façades ne porte pas d'ombre ; elle tombait derrière elles, et c'était un dessin de plus pour chacun de ses morceaux)
  const finirDecor = () => { for (const [q, a] of morceaux) poser(a.fin(), 0, 0, { y: 0, ombre: !(DX && /^(60|120):/.test(q)) }); };
  /** Un écriteau (une étiquette peinte) : son texte, sa place, vers où il regarde. */
  const ecrire = (texte, x, y, z, ry, l, h, o = {}) => etiquettes.push({ texte, x, y, z, ry, l, h, fond: o.fond ?? '#f4ecd8', encre: o.encre ?? '#2f2c30', sous: o.sous, vertical: o.vertical, pixels: o.pixels });

  // ---------------------------------------------------------------- Les couleurs
  // le bois brun sombre et le plâtre blanc de la Honkan, ses tuiles grises, le cuivre neuf (brun-rouge) de ses auvents refaits
  // en 2024, le vert-de-gris de ses épis ; le vermillon de l'annexe ; la pierre
  const BOIS = P.boisNoir, BOIS_C = P.boisFonce, BOIS_CLAIR = P.bois, PLATRE = P.platre, TUILE = P.tuileShiro, TUILE2 = P.tuileShiroClaire, TUILE_B = '#565b62';
  const CUIVRE = '#9a5a3c', CUIVRE2 = '#a86848', CUIVRE_F = '#6e3e2a', VERT_GRIS = '#6fa596', OR = '#e2b546';
  const PIERRE = P.pierre, PIERRE_F = P.pierreFonce, GRANIT = '#d6d2c8', GRANIT_F = '#bdb9af';
  const VERMILLON = P.vermillon, VERMILLON_F = P.vermillonFonce, NOIR = '#2f2c30', FONTE = '#26282c', BLANC = '#f6f3ea', ROUGE_VERRE = '#d8342a';
  const CREPIS = ['#e9e2d2', '#d8cfbd', '#cdbfa8', '#e2d6c2', '#bfb4a2', '#d6d9d6', '#c9a98a'];
  const CREPIS_DOUX = ['#ece4d0', '#efe6d0', '#e4d8b8', '#eee3c6', '#d9c4a0', '#f3eee2', '#c9a98a']; // (le style doux : des crépis de paille et d'ocre clair, plus de taupe)
  const VERTS = ['#4f8a4a', '#5a9a52', '#467f46'], CAMELIA = '#2f6a3e', FLEUR_CAMELIA = '#d8344a';
  const o = { THREE, P, hasard, doux: !!ctx.perso?.doux, BOIS, BOIS_C, BOIS_CLAIR, PLATRE, TUILE, TUILE2, TUILE_B, CUIVRE, CUIVRE2, CUIVRE_F, VERT_GRIS, OR, PIERRE, PIERRE_F, GRANIT, GRANIT_F, VERMILLON, VERMILLON_F, NOIR, FONTE, BLANC, CREPIS, VERTS, CAMELIA, FLEUR_CAMELIA, monde, lumieres, repere };


  // ================================================================ Le style doux (la V4, 2026-12-26) : de quoi dessiner les massifs, les pierres et l'eau
  // (le propriétaire : « éviter à tout prix les constructions par blocs » ; les pierres et les coussins de mousse sont ceux du Pavillon d'or, sculptés d'un seul tenant : sculptures/kinkakuji.js)
  const deroulees = new Map();
  /** Une forme sculptée, déroulée une fois pour toutes : ses points, la part de mousse de chaque triangle, l'ombre de ses creux. */
  const derouler = (nom) => {
    if (!deroulees.has(nom)) {
      const { sommets, index, creux, ton } = SCULPTURES[nom], n = index.length, p = new Float32Array(3 * n), ombres = new Float32Array(n), part = new Float32Array(n / 3);
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[3 * i + k] = sommets[3 * index[i] + k]; ombres[i] = 0.35 + 0.65 * Math.min(1, creux[index[i]] / 200); part[Math.floor(i / 3)] += ton[index[i]] / 765; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.gardee = true;
      deroulees.set(nom, { g, ombres, part });
    }
    return deroulees.get(nom);
  };
  const poserForme = (a, nom, q, couleurs) => {
    for (const [n, f] of [[3, nom], [4, `loin_${nom}`]]) a.niveau(n, () => { const { g, ombres, part } = derouler(f); a.piece(g, couleurs(0, 0), { nuance: 0, fil: false, ombres, arrondi: 0.001, volume: [0, 0, 0, 1e6], ...q, couleurs: q.sorte ? undefined : Array.from(part, couleurs) }); });
    return a;
  };
  /** Une pierre : 'dresse' (haute de 1,46 r) ou 'couche' (longue de 2,6 r, haute de 0,55 r), son pied à y ; q : ry, sx, sy, sz, mousse (de 0 à 1). */
  const pierre = (a, nom, x, y, z, r, q = {}) => {
    if (!SCULPTURES) return a.rocher(x, y + r * 0.2, z, r, '#9a9283', { sy: 0.6 });
    const t = hasard(x * 1.3 + 2, z * 0.7), [c1, c2] = [['#9a9283', '#8b8476'], ['#a39b8b', '#9a9283'], ['#a8a59b', '#97948a']][Math.floor(t * 3)], seuil = 1 - (q.mousse ?? 0.45);
    return poserForme(a, nom, { x, y, z, ry: q.ry ?? t * 6.28, sx: r * (q.sx ?? 1), sy: r * (q.sy ?? 1), sz: r * (q.sz ?? 1) }, (v, i) => (v > seuil ? (hasard(i, t) > 0.4 ? '#5f8a3a' : '#78a346') : hasard(i * 3.7, t) > 0.5 ? c1 : c2));
  };
  /** Un arbuste taillé (刈込) : une masse ronde d'un seul tenant ; q : c, sy, fleurs (combien de fleurs de camélia posées dessus), cf (leur couleur). */
  const karikomi = (a, x, y, z, r, q = {}) => {
    const t = hasard(x * 2.1, z * 1.7), c = q.c ?? ['#4c7a38', '#5a8640', '#3f6c34'][Math.floor(t * 3)], ry = t * 6.28, sy = r * (q.sy ?? 1.7);
    if (!SCULPTURES) return a.buisson(x, y + 0.35, z, r, c, { touffu: true });
    poserForme(a, 'coussin', { x, y: y - 0.05, z, ry, sx: r, sy, sz: r, sorte: 'persistant', graine: 0.5, arrondi: 0.25, volume: [x, y + 0.3 * r, z, 0.8 * r] }, () => c);
    if (q.fleurs) {
      const p = derouler('coussin').g.attributes.position.array, n = p.length / 9, cr = Math.cos(ry), sr = Math.sin(ry), pts = [];
      for (let i = 0, essais = 0; i < q.fleurs && essais < 200; essais++) {
        const k = 9 * Math.floor(hasard(essais * 1.7 + x, z + t) * n), m = [0, 1, 2].map((u) => (p[k + u] + p[k + 3 + u] + p[k + 6 + u]) / 3);
        if (m[1] < 0.06) continue;
        const X = m[0] * r, Y = m[1] * sy, Z = m[2] * r, N = Math.hypot(m[0] / r, (m[1] * 1.4) / sy, m[2] / r) || 1;
        pts.push([x + X * cr + Z * sr, y - 0.05 + Y, z - X * sr + Z * cr, (m[0] * cr + m[2] * sr) / r / N, (m[1] * 1.4) / sy / N, (-m[0] * sr + m[2] * cr) / r / N]); i++;
      }
      fleurir(a, pts, q.cf ?? FLEUR_CAMELIA, q.rf ?? 0.075);
    }
    return a;
  };
  /** Des fleurs de camélia posées sur une surface : pts [[x, y, z, la direction où elles regardent]…] ; cinq pétales à peine creux, le cœur jaune. */
  const fleurir = (a, pts, c, r) => a.niveau(3, () => {
    const pos = [], teintes = [];
    pts.forEach(([x, y, z, nx, ny, nz], i) => {
      const l = Math.hypot(nx, nz), ax = l > 0.05 ? [-nz / l, 0, nx / l] : [1, 0, 0], bx = [ny * ax[2] - nz * ax[1], nz * ax[0] - nx * ax[2], nx * ax[1] - ny * ax[0]], rr = r * (0.8 + 0.5 * hasard(i, x)), P5 = [];
      const pt = (an, d, h) => [0, 1, 2].map((u) => [x, y, z][u] + (Math.cos(an) * ax[u] + Math.sin(an) * bx[u]) * d + [nx, ny, nz][u] * h);
      for (let k = 0; k < 5; k++) P5.push(pt(k * 1.2566 + i, rr, 0.035));
      const m = pt(0, 0, 0.012), e = pt(0, 0, 0.05);
      for (let k = 0; k < 5; k++) { pos.push(...m, ...P5[(k + 1) % 5], ...P5[k], ...m, ...P5[k], ...P5[(k + 1) % 5]); teintes.push(k % 2 ? c : melanger(c, '#ffffff', 0.12), c); }
      pos.push(...pt(0, rr * 0.34, 0.04), ...e, ...pt(2.1, rr * 0.34, 0.04), ...pt(2.1, rr * 0.34, 0.04), ...e, ...pt(4.2, rr * 0.34, 0.04), ...pt(4.2, rr * 0.34, 0.04), ...e, ...pt(0, rr * 0.34, 0.04)); teintes.push('#f2c84a', '#f2c84a', '#f2c84a');
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    a.piece(g, c, { couleurs: teintes, trait: false, nuance: 0.02 });
  });
  const melanger = (c, d, t) => `#${[1, 3, 5].map((i) => Math.round(melange(parseInt(c.slice(i, i + 2), 16), parseInt(d.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`;
  /** Une surface à deux faces (des lames, des frondes), d'après ses triangles à une face ; part(y) : de c0 à c1. */
  const deuxFaces = (a, pos, c0, c1, part, q = {}) => {
    const p = [];
    for (let i = 0; i < pos.length; i += 9) p.push(...pos.slice(i, i + 9), pos[i + 3], pos[i + 4], pos[i + 5], pos[i], pos[i + 1], pos[i + 2], pos[i + 6], pos[i + 7], pos[i + 8]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    return a.piece(g, c0, { parSommet: (x, y, z) => [c0, c1, part(x, y, z)], trait: false, nuance: 0.04, sorte: 'persistant', graine: 0.5, ...q });
  };
  /** Une touffe d'herbes hautes : n lames arquées, plus claires vers la pointe. */
  const lames = (a, x, y, z, h, n, large = 1.4, c0 = '#5d9c3a', c1 = '#b9dd6c') => a.niveau(3, () => {
    const pos = [], t0 = hasard(x, z) * 6.28;
    for (let i = 0; i < n; i++) {
      const an = t0 + i * 2.399, e = 0.03 + 0.2 * Math.sqrt(hasard(i, x)), hh = h * (0.7 + 0.5 * hasard(x + i, z)), p = hh * (0.35 + 0.5 * hasard(z, i)), l = (0.022 + 0.012 * hasard(i, z)) * large, cx = Math.sin(an), cz = Math.cos(an), bx = x + cx * e, bz = z + cz * e, ex = cz * l, ez = -cx * l;
      const A = [bx - ex * 1.2, y - 0.03, bz - ez * 1.2], B = [bx + ex * 1.2, y - 0.03, bz + ez * 1.2], C = [bx + cx * p * 0.35 - ex, y + hh * 0.62, bz + cz * p * 0.35 - ez], D = [bx + cx * p * 0.35 + ex, y + hh * 0.62, bz + cz * p * 0.35 + ez], E = [bx + cx * p, y + hh, bz + cz * p];
      pos.push(...A, ...B, ...D, ...A, ...D, ...C, ...C, ...D, ...E);
    }
    deuxFaces(a, pos, c0, c1, (px, py) => Math.min(1, Math.max(0, (py - y) / h)), { sorte: 'herbe' });
  });
  /** Une rosette de frondes arquées (une fougère) : n frondes longues de l, pliées sur leur nervure. */
  const frondes = (a, x, y, z, l, n, q = {}) => a.niveau(3, () => {
    const pos = [], t0 = hasard(x, z) * 6.28, K = 4;
    for (let i = 0; i < n; i++) {
      const an = t0 + (i * 6.2832) / n + 0.25 * hasard(i, x), L = l * (0.82 + 0.3 * hasard(z, i)), e = 0.75 * (0.75 + 0.5 * hasard(i, z)), cx = Math.sin(an), cz = Math.cos(an), P3 = [];
      for (let k = 0; k <= K; k++) {
        const t = k / K, w = L * (q.large ?? 0.15) * (k === K ? 0 : Math.sin(PI * (0.14 + 0.8 * t))), d = L * (t - 0.18 * t * t), h2 = L * (e * t - 0.95 * t * t);
        P3.push([[x + cx * d - cz * w, y + h2 - 0.35 * w, z + cz * d + cx * w], [x + cx * d, y + h2, z + cz * d], [x + cx * d + cz * w, y + h2 - 0.35 * w, z + cz * d - cx * w]]);
      }
      for (let k = 0; k < K; k++) { const [A, B, C] = P3[k], [D, E, F] = P3[k + 1]; pos.push(...A, ...B, ...E, ...B, ...C, ...E); if (k < K - 1) pos.push(...A, ...E, ...D, ...C, ...F, ...E); }
    }
    deuxFaces(a, pos, '#3f7d33', '#7fb948', (px, py, pz) => Math.min(1, Math.hypot(px - x, pz - z) / l));
  });
  /** Une surface tendue sur un contour rond : profil [[le retrait vers le dedans, la hauteur]…], de bas en haut puis vers le dedans ; bord(t, retrait) → [x, z]. */
  const tendre = (a, bord, n, profil, c, q = {}) => {
    const pos = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < profil.length - 1; j++) {
      const P3 = (u, k) => { const [x, z] = bord(u / n, profil[k][0]); return [x, profil[k][1], z]; }, A = P3(i, j), B = P3(i, j + 1), C = P3(i + 1, j), D = P3(i + 1, j + 1);
      pos.push(...A, ...B, ...C, ...B, ...D, ...C);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return a.piece(g, c, { nuance: 0.02, ...q });
  };
  /** Un contour rond : une ellipse un peu carrée (e : 2, une ellipse ; plus : des coins), à peine ondulée (o) ; bord(t, retrait). */
  const contour = (cx, cz, rx, rz, e = 2.4, o1 = 1) => {
    const g = hasard(cx, cz) * 6.28;
    return (t, d = 0) => { const an = t * 6.2832, c = Math.cos(an), s = Math.sin(an), k = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e) * (1 + o1 * (0.05 * Math.sin(2 * an + g) + 0.035 * Math.sin(3 * an + 2 * g))); return [cx + c * Math.max(0, k * rx - d), cz + s * Math.max(0, k * rz - d)]; };
  };
  /** Un massif : sa bordure de granit d'un seul tenant, arrondie, sa butte de mousse, ce qui arrête autour. Renvoie la hauteur de la butte en x, z. */
  const massif = (a, cx, cz, rx, rz, q = {}) => {
    const n = q.n ?? 26, bord = contour(cx, cz, rx, rz, q.e ?? 2.4, q.onde ?? 1), hb = 0.2, lb = 0.2, haut = q.haut ?? 0.3, r0 = Math.min(rx, rz);
    tendre(a, bord, n, [[0, -0.04], [0, hb - 0.05], [0.05, hb], [lb - 0.04, hb], [lb, hb - 0.04], [lb, 0.08]], GRANIT_F, { parSommet: (x, y, z) => ['#a5a08f', '#cfcabd', Math.min(1, Math.max(0, y * 4 + 0.35 * hasard(Math.round(x * 2), Math.round(z * 2))))] });
    const h = (d) => 0.11 + haut * (1 - Math.pow(1 - Math.min(1, d / (0.8 * r0)), 2));
    tendre(a, bord, n, [lb - 0.02, 0.35 * r0, 0.62 * r0, r0 * 0.985].map((d) => [d, h(d - lb)]), '#5f8a3a', { parSommet: (x, y, z) => ['#4a7230', '#83ac4c', bruitDoux(x * 3, z * 3, 1.4)] });
    for (let i = 0, m = 12; i < m; i++) { const [xa, za] = bord(i / m, 0.12), [xb, zb] = bord((i + 1) / m, 0.12); monde.mur(xa, za, xb, zb, 0.26); }
    return (x, z) => h(Math.max(0, r0 * (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)) - lb));
  };
  // l'eau (lieu.courants) : des rubans d'un même dessin, réunis par endroit ; pts [[x, y, z]…] vers l'aval, large(i) : la largeur
  const EAUX = {};
  const rubanEau = (ou, pts, large, donnees, ecume = () => 0) => {
    const E = (EAUX[ou] ||= { pos: [], uv: [], ec: [], sens: [], idx: [], donnees }), k0 = E.pos.length / 3;
    let s = 0;
    pts.forEach((p, i) => {
      const u = pts[Math.max(0, i - 1)], v = pts[Math.min(pts.length - 1, i + 1)], dx = v[0] - u[0], dz = v[2] - u[2], d = Math.hypot(dx, dz) || 1, tx = dx / d, tz = dz / d, l = large(i);
      if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]);
      for (const t of [0, 1]) { const w = (t - 0.5) * l; E.pos.push(p[0] - tz * w, p[1], p[2] + tx * w); E.uv.push(s, t); E.ec.push(ecume(i)); E.sens.push(tx, tz); }
      if (i) { const k = k0 + (i - 1) * 2; E.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
  };
  const courants = () => Object.values(EAUX).map((E) => {
    const g = new THREE.BufferGeometry();
    for (const [nom, v, n] of [['position', E.pos, 3], ['uv', E.uv, 2], ['ecume', E.ec, 1], ['sens', E.sens, 2]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(v, n));
    g.setIndex(E.idx); Object.assign(g.userData, E.donnees);
    return g;
  });
  /** Une lanterne de papier pendue à son fil, et sa lumière du soir. */
  // (le style doux, 2026-12-27 : la ficelle s'arrête à la hauteur « haut », le dessous de ce qui la porte ; elle perçait l'auvent de cuivre du bain)
  const lampion = (a, x, y, z, s = 6.5, c = '#c8402c', lueur = 3.2, haut = y + 0.03 * s + 0.41) => { if (LAMPES) a.chochin(x, y, z, s, c, { haut }); else a.chochin(x, y, z, s, c).cylindre(0.009, 0.009, 0.42, 4, NOIR, { x, y: y + 0.03 * s + 0.2, z, trait: false }); if (lueur) lumieres.push({ x, y, z, halo: 0.34, sol: 0, r: lueur, c: '#ffc890' }); };

  /** Un pot de grès émaillé et sa plante (0 : un camélia taillé, 1 : des herbes, 2 : une fougère), au pied d'une façade. */
  function pot(a, x, z, r, genre, arrete = true) {
    const [c1, c2] = [['#4f6f7c', '#86a4ac'], ['#7a4a38', '#a9705a'], ['#5f6858', '#8f9a84'], ['#3f4652', '#6c7684']][Math.floor(hasard(x, z) * 4)], h = r * 1.5;
    a.piece(new THREE.LatheGeometry([[0.62, 0], [0.8, 0.12], [1, 0.62], [0.96, 0.9], [1.06, 0.96], [1.04, 1.04], [0.88, 1.03], [0.84, 0.9], [0, 0.9]].map(([u, v]) => new THREE.Vector2(u * r, v * h)), 12), c1, { x, y: 0.03, z, arrondi: 0.001, volume: [x, h, z, 2], parSommet: (px, py) => [c1, c2, Math.min(1, Math.max(0, (py / h - 0.45) * 1.6))] });
    if (genre === 0) karikomi(a, x, h - 0.02, z, r * 1.25, { c: CAMELIA, sy: 2.3, fleurs: 8, cf: hasard(z, x) > 0.5 ? FLEUR_CAMELIA : '#f0b8c4', rf: 0.06 });
    else if (genre === 1) lames(a, x, h * 0.9, z, r * 2.6, 13, 1.1); else frondes(a, x, h * 0.9, z, r * 1.9, 9);
    if (arrete) monde.cercle(x, z, r * [1.35, 2.1, 1.9][genre] + 0.16); // (tout le feuillage, pas seulement le pot)
  }
  /** Un camélia (椿, la fleur de Matsuyama) : un feuillu sculpté, étroit et sombre, ses fleurs posées sur sa cime, celles qui sont tombées dessous. */
  function camelia(a, x, z, h, y, cf, essence = 'rond') {
    const R0 = (essence === 'ovale' ? 0.41 : 0.53) * h * 0.86, pts = [];
    a.arbreTouffu(x, z, h, ['#2f6a3e', '#3b7a46', '#2a6238', '#468a4c'], { y: y - 0.05, essence, large: 0.86, sorte: 'persistant', graine: 0.5 });
    for (let i = 0; i < 26; i++) {
      const an = i * 2.399, ph = 0.35 + 1.25 * hasard(i, x), sx = Math.sin(ph) * Math.cos(an), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(an);
      pts.push([x + sx * R0 * 0.93, y + h * 0.66 + sy * h * 0.31, z + sz * R0 * 0.93, sx, sy, sz]);
    }
    fleurir(a, pts, cf, 0.11);
    fleurir(a, Array.from({ length: 7 }, (_, i) => [x + Math.cos(i * 2.1) * (0.35 + 0.09 * i), y + 0.03 - 0.012 * i, z + Math.sin(i * 2.1) * (0.35 + 0.09 * i), 0, 1, 0]), cf, 0.07);
  }
  // la vapeur des bains (湯けむり) : des nappes basses et lentes, qui s'effilochent ; toutes d'un seul maillage. [x, le bas, z, large, haute, force]
  const NAPPES = [];
  const nappe = (x, z, y, l, h, f) => NAPPES.push([x, y, z, l, h, f]);
  /** Les nappes, réunies : chacune, un seul rideau tourné vers la caméra, qui s'efface quand on s'en approche ; un bruit doux y monte lentement. (Les bouffées rondes du moteur se voyaient à
   *  peine de jour, et en boules sur le ciel.) */
  function maillageVapeur() {
    const n = NAPPES.length, pos = new Float32Array(n * 12), coin = new Float32Array(n * 8), gab = new Float32Array(n * 16), idx = [];
    NAPPES.forEach(([x, y, z, l, h, f], i) => {
      for (let k = 0; k < 4; k++) { pos.set([x, y, z], (i * 4 + k) * 3); coin.set([k % 2 - 0.5, k >> 1], (i * 4 + k) * 2); gab.set([l, h, f, (i * 0.618) % 1], (i * 4 + k) * 4); }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    });
    const g = new THREE.BufferGeometry();
    for (const [nom, v, t] of [['position', pos, 3], ['coin', coin, 2], ['gabarit', gab, 4]]) g.setAttribute(nom, new THREE.BufferAttribute(v, t));
    g.setIndex(idx);
    const u = { temps: { value: 0 }, nuit: { value: 0 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
      vertexShader: `attribute vec2 coin; attribute vec4 gabarit; varying vec2 vC; varying vec4 vG;
        void main() {
          vec2 d = cameraPosition.xz - position.xz; float l = max(length(d), 0.01); d /= l;
          vC = coin; vG = gabarit; vG.z *= smoothstep(2.4, 6.0, l) * (1.0 - smoothstep(62.0, 85.0, l));
          vec3 p = position + vec3(d.y, 0.0, -d.x) * coin.x * gabarit.x + vec3(0.0, coin.y * gabarit.y, 0.0);
          gl_Position = vG.z < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float temps, nuit; varying vec2 vC; varying vec4 vG;
        float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float bruit(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {
          vec2 m = vec2(vC.x * vG.x, vC.y * vG.y), p = m + vG.w * 61.0;
          // (des écharpes, plus longues que hautes, penchées, que l'air tord en montant)
          float a0 = bruit(p * 0.55 + vec2(0.05, -0.12) * temps), a1 = bruit(vec2(p.x * 0.9 + p.y * 0.7, p.y * 0.42 - p.x * 0.12) + a0 * 1.5 + vec2(0.04, -0.15) * temps), a2 = bruit(vec2(p.x * 2.1 + p.y * 1.3, p.y * 0.9) + a1 * 1.8 + vec2(-0.06, -0.3) * temps);
          float n = 0.62 * a1 + 0.38 * a2, r = length(vec2(vC.x * 2.05, (vC.y - 0.32) * (vC.y < 0.32 ? 2.6 : 1.45)));
          float a = vG.z * (1.0 - smoothstep(0.0, 1.0, r + 0.6 * (0.5 - n))) * smoothstep(0.12, 0.78, n);
          if (a < 0.012) discard;
          gl_FragColor = vec4(mix(vec3(0.95, 0.97, 1.0), vec3(0.17, 0.2, 0.3), nuit), a);
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 2;
    animes.push({ objet: m, maj(dt, temps, c) { u.temps.value = temps; u.nuit.value = c.nuit; return []; } });
  }
  const CHEMINS = []; // (les axes déjà posés : à un croisement, le second chemin s'arrête au bord du premier)
  /** Un chemin de dalles posé dans le pavage : des pierres de tailles et de teintes différentes, rang après rang, leurs joints moussus, un cordon de petits pavés sombres sur chaque bord. */
  const chemin = (a, pts, large, q = {}) => {
    const courbe = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), !!q.ferme), L = courbe.getLength(), axe = courbe.getSpacedPoints(Math.round(L / 0.5)), y0 = q.y ?? 0, G = pts[0][0] * 3.1 + pts[0][1];
    if (a.muet) { CHEMINS.push({ axe, l: large + 0.4 }); return; }
    const TONS = ['#d6d2c8', '#cfcac0', '#c9c5ba', '#bdb9af', '#b8b1a2', '#c9b8a4', '#a8a59b', '#d6d2c8', '#cdbfa8'], POSES = { pos: [], c: [] }, JOINTS = [], CORDON = { pos: [], c: [] };
    const M4 = (s, d) => { const u = Math.min(1, Math.max(0, s / L)), p = courbe.getPointAt(u), v = courbe.getTangentAt(u); return [p.x - v.z * d, p.z + v.x * d]; };
    const libre = (x, z) => CHEMINS.every(({ axe: A, l }) => A.every((p) => Math.hypot(p.x - x, p.z - z) > l / 2 + 0.42)) && !(q.sauf?.(x, z));
    const pave = (s0, s1, d0, d1, jeu, coin, R, tons) => {
      const [mx, mz] = M4((s0 + s1) / 2, (d0 + d1) / 2);
      if (!libre(mx, mz)) return;
      const g = hasard(mx * 3.3, mz * 2.7), c = tons[Math.floor(g * tons.length)], ls = s1 - s0, ld = d1 - d0, P8 = [[jeu + coin, jeu], [ls - jeu - coin, jeu], [ls - jeu, jeu + coin], [ls - jeu, ld - jeu - coin], [ls - jeu - coin, ld - jeu], [jeu + coin, ld - jeu], [jeu, ld - jeu - coin], [jeu, jeu + coin]].map(([u, v]) => M4(s0 + u, d0 + v));
      for (let k = 1; k < 7; k++) { for (const [x, z] of [P8[0], P8[k + 1], P8[k]]) R.pos.push(x, y0 + 0.042, z); R.c.push(c); }
      const C4 = [[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([s, d]) => M4(s, d));
      for (const k of [0, 2, 1, 0, 3, 2]) JOINTS.push(C4[k][0], y0 + 0.026, C4[k][1]);
    };
    for (let s = 0, r = 0; s < L - 0.2; r++) {
      const ds = Math.min(L - s, [0.4, 0.62, 0.5, 0.78][Math.floor(hasard(r, G) * 4)]), n = Math.max(2, Math.round((large / 2.3) * (ds < 0.45 ? 5 : ds > 0.7 ? 3 : 4))), w = Array.from({ length: n }, (_, i) => 0.7 + 0.8 * hasard(r * 1.3 + i, G + 2)), som = w.reduce((u, v) => u + v, 0);
      let d = -large / 2; for (const v of w) { const e = (v / som) * large; pave(s, s + ds, d, d + e, 0.022, 0.05, POSES, TONS); d += e; }
      s += ds;
    }
    const m = Math.round(L / 0.3); for (const sg of [-1, 1]) for (let i = 0; i < m; i++) pave((i * L) / m, ((i + 1) * L) / m, sg * (large / 2 + 0.11) - 0.09, sg * (large / 2 + 0.11) + 0.09, 0.014, 0.03, CORDON, ['#8e8b81', '#7f7a6f', '#97938a']);
    const geo = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; };
    a.piece(geo(JOINTS), '#7f8a62', { trait: false, nuance: 0.03 }).piece(geo([...POSES.pos, ...CORDON.pos]), '#c9c5ba', { trait: false, nuance: 0.02, couleurs: [...POSES.c, ...CORDON.c] });
    CHEMINS.push({ axe, l: large + 0.4 });
  };
  /** Ce qui est tombé au pied d'un arbre : n pétales ou feuilles, plus serrés vers le milieu ; cs : leurs couleurs. */
  const jonchee = (a, x, z, r, n, cs, y = 0, t = 0.085) => a.muet || a.niveau(3, () => {
    const pos = [], c = [];
    for (let i = 0; i < n; i++) {
      const an = i * 2.399 + x, d = r * Math.pow((i + 0.5) / n, 0.62), px = x + Math.cos(an) * d + 0.3 * (hasard(i, z) - 0.5), pz = z + Math.sin(an) * d + 0.3 * (hasard(x, i) - 0.5), l = t * (0.75 + 0.6 * hasard(i, 5)), b = 6.28 * hasard(i, 7), cx = Math.cos(b) * l, cz = Math.sin(b) * l, h = y + 0.054 + 0.012 * hasard(i, 9);
      const A = [px - cx, h, pz - cz], B = [px + cz * 0.55, h + 0.012, pz - cx * 0.55], C = [px + cx, h + 0.02, pz + cz], D = [px - cz * 0.55, h + 0.006, pz + cx * 0.55];
      pos.push(...A, ...D, ...B, ...B, ...D, ...C); const k = cs[Math.floor(hasard(i, x) * cs.length)]; c.push(k, k);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    a.piece(g, cs[0], { trait: false, nuance: 0.03, couleurs: c });
  });
  const PETALES = ['#d8344a', '#e0566a', '#c02a40'], ROSES = ['#f0b8c4', '#f6d0d8'], FEUILLES_K = ['#b8552e', '#d08a3a', '#9aa84a', '#c86a3a']; // (le camphrier perd au printemps ses vieilles feuilles, rousses)
  /** Le bain de pieds de la place : la margelle ronde d'un seul tenant, l'eau claire sur ses galets moussus, la cuve 湯釜 tournée d'une pièce, un panache de vapeur sous le toit. */
  function bainDePieds(a, X, Z) {
    const bord = contour(X, Z, 2.46, 1.62, 5, 0), n = 36, larg = (x) => { const u = Math.min(1, Math.abs(x) / 2.26); return 2 * 1.42 * Math.pow(1 - Math.pow(u, 5), 0.2); };
    if (fontaine) fontaine.ici(X, 0, Z).poser(a, 'bordPlace', '#b7b1a2', '#8a9266').poser(a, 'yugama', '#b3ac9c', '#868c62'); // (sculptés d'un seul tenant, 2026-12-31 : la margelle de pierres rondes jointives, la cuve 湯釜)
    else tendre(a, bord, n, [[0, 0.02], [0, 0.36], [0.05, 0.42], [0.2, 0.42], [0.25, 0.36], [0.26, 0.05]], GRANIT_F, { parSommet: (x, y, z) => ['#8f9078', '#cbc6b8', Math.min(1, Math.max(0, y * 2.6 + 0.4 * bruitDoux(x * 3, z * 3, 1.1) - 0.1))] });
    tendre(a, bord, n, [[0.25, 0.09], [1.6, 0.09]], '#8f8a78');
    for (let i = 0; i < 22; i++) { const an = i * 2.399, d = 0.5 + 0.42 * hasard(i, 3), [xg, zg] = bord((an / 6.2832) % 1, 0.45 + (1 - d) * 1.5); pierre(a, 'couche', xg, 0.06, zg, 0.12 + 0.11 * hasard(i, 5), { mousse: i % 3 ? 0.3 : 0.7 }); }
    if (!fontaine) {
      // (la cuve : le fût, sa couronne et sa boule 宝珠, un seul profil tourné)
      const profil = [[0.60, 0.1], [0.57, 0.4], [0.50, 0.9], [0.50, 1.02], [0.63, 1.10], [0.64, 1.2], [0.52, 1.28], [0.42, 1.42], [0.36, 1.5], [0.20, 1.53], [0.27, 1.64], [0.28, 1.76], [0.19, 1.92], [0.05, 2.03], [0, 2.06]];
      a.piece(new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), 20), PIERRE, { x: X, y: 0, z: Z, arrondi: 0.001, volume: [X, 1, Z, 4], parSommet: (x, y, z) => ['#7d8067', '#bdb7a8', Math.min(1, Math.max(0, 0.12 + y * 0.75 + 0.5 * (bruitDoux(x * 4 + y * 2, z * 4, 1.2) - 0.5)))] });
      for (let i = 0; i < 4; i++) {
        const t = i * PI / 2 + 0.4, c = Math.cos(t), s = Math.sin(t);
        a.tube([[X + c * 0.46, 0.93, Z + s * 0.46], [X + c * 0.62, 0.95, Z + s * 0.62], [X + c * 0.7, 0.93, Z + s * 0.7]], 0.04, '#8f8a80', { cotes: 6, pas: 4, trait: false }).tube([[X + c * 0.7, 0.94, Z + s * 0.7], [X + c * 0.84, 0.78, Z + s * 0.84], [X + c * 0.9, 0.3, Z + s * 0.9]], 0.026, '#dff4f4', { cotes: 5, pas: 6, trait: false });
      }
    }
    if (!fontaine) rubanEau('place', Array.from({ length: 19 }, (_, i) => [X - 2.24 + (i * 4.48) / 18, 0.31, Z]), (i) => larg(-2.24 + (i * 4.48) / 18), { couleur: '#4fb0b4', largeur: 2.8, dessin: 1 });
    if (fontaine) {
      // (les quatre filets de la cuve, et leurs ronds dans le bassin)
      const f = fontaine.ici(X, 0, Z).eau(0.31, 2.24, 1.4, 5);
      for (let i = 0; i < 4; i++) { const t = i * PI / 2 + 0.4, c = Math.cos(t), s = Math.sin(t), P = (d, y) => [c * d, y, s * d]; f.filet([P(0.74, 0.905), P(0.84, 0.86), P(0.925, 0.65), P(0.96, 0.316)], 0.034, 0.022, 0.26); }
    }
for (const [dx, dz, y, l, h, f] of [[-0.6, 0.6, 0.3, 5.4, 1.9, 0.95], [0.9, -0.6, 0.3, 5.0, 2.2, 0.8], [-2.0, -2.6, 2.2, 6.5, 4.2, 0.6]]) nappe(X + dx, Z + dz, y, l, h, f); // (la dernière déborde du toit : on la voit de la gare)
    vapeurs.push({ x: X, z: Z, y: 0.4, n: 6, haut: 1.6, large: 1.6, taille: 0.7, opacite: 0 }); // (pour son bruit)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) lampion(a, X + sx * 2.2, 2.62, Z + sz * 2.95, 7, sx * sz > 0 ? '#c8402c' : '#f0dcae');
  }
  /** Les massifs de la place Hōjōen : à la sortie de la gare, un vieux camphrier (楠, l'arbre de Matsuyama) dont les branches couvrent l'arrivée ; des camélias et des pierres au milieu de la place. */
  function massifsDeLaPlace(a) {
    const VERT_K = ['#5a9a3e', '#74b04a', '#478a3a', '#86bd54'];
    {
      const x = -99.2, z = 88.2, H = massif(a, x, z, 2.3, 1.75, { haut: 0.34 });
      a.arbreTouffu(x, z, 8.9, VERT_K, { y: H(x, z) - 0.12, essence: 'rond', ry: 2.4, large: 1, graine: 0.5, sorte: 'persistant' });
      monde.cercle(x, z, 0.8);
      pierre(a, 'dresse', x - 1.05, H(x - 1.05, z - 0.55) - 0.06, z - 0.55, 0.5, { ry: 1.1, mousse: 0.6 }); pierre(a, 'couche', x - 1.25, H(x - 1.25, z + 0.35) - 0.05, z + 0.35, 0.42, { ry: 0.6, mousse: 0.75 });
      karikomi(a, x - 0.35, H(x - 0.35, z - 1.15) - 0.03, z - 1.12, 0.56, { c: CAMELIA, fleurs: 12 }); karikomi(a, x + 1.25, H(x + 1.25, z - 0.5) - 0.04, z - 0.5, 0.6, {}); karikomi(a, x + 0.7, H(x + 0.7, z + 1.0) - 0.04, z + 1.0, 0.55, { c: CAMELIA, fleurs: 9, cf: '#f0b8c4' });
      for (const [dx, dz, l] of [[-1.55, -0.1, 0.5], [-0.85, 0.95, 0.52], [0.55, -1.2, 0.42]]) frondes(a, x + dx, H(x + dx, z + dz), z + dz, l, 9);
      for (const [dx, dz, h] of [[-1.5, 0.75, 0.55], [-0.75, -0.9, 0.5], [1.7, 0.3, 0.55], [0.1, 1.35, 0.5]]) lames(a, x + dx, H(x + dx, z + dz), z + dz, h, 11);
    }
    {
      const x = -91.6, z = 85.1, H = massif(a, x, z, 2.2, 1.3, { haut: 0.26 });
      pierre(a, 'dresse', x + 0.75, H(x + 0.75, z + 0.35) - 0.06, z + 0.35, 0.52, { ry: 2.6, mousse: 0.5 }); pierre(a, 'couche', x + 0.05, H(x, z + 0.55) - 0.05, z + 0.55, 0.46, { ry: 0.2, mousse: 0.7 });
      karikomi(a, x - 1.25, H(x - 1.25, z) - 0.03, z - 0.05, 0.6, { c: CAMELIA, fleurs: 14, sy: 1.5 }); karikomi(a, x - 0.25, H(x - 0.25, z - 0.65) - 0.03, z - 0.65, 0.52, { fleurs: 9, cf: '#f4f0ea', sy: 1.4 }); karikomi(a, x + 1.35, H(x + 1.35, z - 0.35) - 0.03, z - 0.35, 0.5, { c: CAMELIA, fleurs: 10, cf: '#f0b8c4', sy: 1.5 });
      for (const [dx, dz, h] of [[-1.65, 0.35, 0.5], [-0.7, 0.75, 0.55], [0.75, -0.75, 0.5], [1.65, 0.3, 0.5]]) lames(a, x + dx, H(x + dx, z + dz), z + dz, h, 10);
    }
    {
      const x = -70, z = 96, H = massif(a, x, z, 1.75, 1.45, { haut: 0.28 });
      a.arbreTouffu(x, z, 7.6, VERT_K, { y: H(x, z) - 0.1, essence: 'penche', ry: 3.1, graine: 0.5, sorte: 'persistant' }); // (il penche vers la gare : de l'autre côté, son feuillage couvrait le haut du spectacle de l'horloge)
      monde.cercle(x, z, 0.6);
      karikomi(a, x - 0.95, H(x - 0.95, z) - 0.03, z + 0.1, 0.45, { fleurs: 7 }); pierre(a, 'couche', x + 0.75, H(x + 0.75, z - 0.5) - 0.05, z - 0.55, 0.38, { mousse: 0.7 }); lames(a, x + 0.2, H(x + 0.2, z - 0.95), z - 0.95, 0.5, 9); frondes(a, x - 0.35, H(x - 0.35, z - 0.8), z - 0.8, 0.42, 8);
    }
    {
      const x = -53.4, z = 98.2, H = massif(a, x, z, 1.6, 1.2, { haut: 0.26 });
      a.arbreTouffu(x, z, 8.8, VERT_K, { y: H(x, z) - 0.1, essence: 'ovale', graine: 0.5, sorte: 'persistant' });
      monde.cercle(x, z, 0.6);
      karikomi(a, x - 0.85, H(x - 0.85, z - 0.3) - 0.03, z - 0.3, 0.42, { c: CAMELIA, fleurs: 9 }); pierre(a, 'couche', x + 0.5, H(x + 0.5, z - 0.6) - 0.05, z - 0.6, 0.34, { mousse: 0.7 }); lames(a, x - 0.1, H(x, z - 0.8), z - 0.8, 0.5, 9); frondes(a, x + 1.05, H(x + 1.0, z), z, 0.4, 8);
    }
    // (les chemins de la place : de la gare à l'horloge, autour d'elle, jusqu'au bain de pieds et à la rue d'Isaniwa ; de la gare à la galerie, de la galerie à l'horloge)
    {
      chemin(a, Array.from({ length: 12 }, (_, i) => [-72 + 4.1 * Math.cos(i * PI / 6), 85 + 4.1 * Math.sin(i * PI / 6)]), 1.7, { ferme: true });
      chemin(a, [[-112.6, 98.7], [-106, 95.6], [-99, 93.9], [-91.5, 92.3], [-84.5, 90.4], [-76.6, 87.0]], 2.4);
      chemin(a, [[-98.4, 93.2], [-97.4, 87.6], [-94.2, 81.6], [-90, 75.9]], 2.2); chemin(a, [[-89.6, 77.4], [-84.6, 80.2], [-76.4, 83.4]], 2.0);
      jonchee(a, -98.6, 90.4, 5.2, 76, FEUILLES_K, 0, 0.075); jonchee(a, -91.4, 85.6, 3.4, 44, [...PETALES, ...ROSES]); jonchee(a, -70, 94.6, 3.6, 44, FEUILLES_K, 0, 0.075); jonchee(a, -54, 96.6, 3.4, 36, FEUILLES_K, 0, 0.075);
      chemin(a, [[-68.6, 88.4], [-62.8, 91.9], [-54, 92.0], [-46, 89.8], [-38.6, 88.2]], 2.2);
    }
    // (au pied des deux bouts de la galerie : une plate-bande étroite ; des lampions sous la poutre de sa bouche)
    for (const [x, rx] of [[-99.7, 1.35], [-83.2, 3.1]]) {
      const z = 75.42, H = massif(a, x, z, rx, 0.58, { e: 5, onde: 0.25, haut: 0.12, n: 30 });
      for (let i = 0, m = Math.round(rx * 1.45); i < m; i++) { const u = x - rx + 0.55 + (i * (2 * rx - 1.1)) / Math.max(1, m - 1); if (i % 3 === 1) { lames(a, u, H(u, z), z, 0.6, 10); frondes(a, u + 0.3, H(u, z), z + 0.12, 0.4, 7); } else karikomi(a, u, H(u, z) - 0.03, z, 0.42 + 0.05 * (i % 2), { c: i % 2 ? undefined : CAMELIA, fleurs: i % 2 ? 0 : 9, cf: i % 4 ? '#f0b8c4' : FLEUR_CAMELIA }); }
    }
    for (let i = -2; i <= 2; i++) lampion(a, -90 + i * 1.15, 4.42 - 0.05 * (2 - Math.abs(i)), 75.3, 7, i % 2 ? '#f0dcae' : '#c8402c', i % 2 ? 0 : 3.4);
  }
  /** Le ruisseau d'eau chaude de la cour : un filet d'eau claire qui serpente entre ses pierres moussues, ses fougères, sa vapeur au ras de l'eau. */
  function ruisseauDoux(a) {
    const courbe = new THREE.CatmullRomCurve3(RUISSEAU.map(([x, z]) => new THREE.Vector3(x, 0, z))), N = 44, L = courbe.getLength(), pts = courbe.getSpacedPoints(N), large = (i) => 1.02 + 0.16 * Math.sin(i * 0.8);
    rubanEau('cour', pts.map((p) => [p.x, 0.1, p.z]), large, { couleur: '#58b0ac', largeur: 1.05, dessin: 1 }, (i) => (i < 2 ? 0.6 : 0));
    for (const s of [-1, 1]) {
      const m = Math.round(L / 0.52);
      for (let j = 0; j < m; j++) {
        const t = (j + 0.5 + 0.3 * (hasard(j, s) - 0.5)) / m, p = courbe.getPointAt(t), d = courbe.getTangentAt(t), g = hasard(j * 3.1, s + 4), e = 0.62 + 0.1 * hasard(j, s + 9), x = p.x - d.z * s * e, z = p.z + d.x * s * e, ry = Math.atan2(-d.z, d.x) + 0.5 * (g - 0.5);
        if (Math.abs(z - PONT.z) < 0.98) continue;
        if (j % 3 === 1) { if (SCULPTURES) poserForme(a, 'coussin', { x, y: 0, z, ry, sx: 0.32, sy: 0.3, sz: 0.24 }, (v) => (v > 0.62 ? '#78a346' : v > 0.4 ? '#6b973f' : '#5f8a3a')); }
        else pierre(a, 'couche', x, 0.0, z, 0.24 + 0.1 * g, { ry, sy: 1.15, sz: 0.85, mousse: 0.35 + 0.4 * hasard(j, 8) });
        if (j % 5 === 1) frondes(a, x + d.z * s * 0.12, 0.1, z - d.x * s * 0.12, 0.3, 7); else if (j % 5 === 3) lames(a, x + d.z * s * 0.14, 0.06, z - d.x * s * 0.14, 0.34, 7, 0.8);
      }
    }
    // (ce qui arrête suit la courbe : dans ses coudes, elle sort un peu des segments du plan)
    for (const p of pts) if (Math.abs(p.z - PONT.z) > 2) monde.cercle(p.x, p.z, 1.0);
    for (let k = 0; k < 5; k++) { const p = courbe.getPointAt(0.08 + k * 0.2); nappe(p.x, p.z, 0.04, 4.4, 1.4 + 0.4 * (k % 2), 0.72); vapeurs.push({ x: p.x, z: p.z, y: 0.12, n: 4, haut: 1.3, large: 0.5, taille: 0.6, opacite: 0 }); }
  }
  /** La façade de l'aile du nord et son bout de l'ouest : sous les balcons, des consoles ; à leurs fenêtres, des stores de bambou (簾) baissés çà et là ; sous l'avant-toit de cuivre, un rang
   *  de lanternes ; au pied, derrière la grille aux hérons, un jardin étroit : des camélias, des boules taillées, des fougères et des pierres. */
  function facadeVivante(a, B, { F2, F3, E1, E2, E3 }) {
    const face = (cote, n, stores, lampes) => {
      const F = faceDe(B, cote), L = F.l / 2, l = F.l / n;
      for (const [r, y, haut] of [[0, F2, E2 - 0.35], [1, F3, E3 - 0.32]]) {
        for (let i = 0; i <= n; i++) a.boite(0.13, 0.2, 0.78, BOIS, F(Math.max(-L + 0.1, Math.min(L - 0.1, -L + i * l)), y - 0.2, 0.4, { trait: false })).boite(0.11, 0.42, 0.11, BOIS, F(Math.max(-L + 0.1, Math.min(L - 0.1, -L + i * l)), y - 0.42, 0.12, { trait: false }));
        for (const i of stores[r]) {
          const u = -L + (i + 0.5) * l, h = 0.62 + 0.45 * hasard(i, r + 3), e = 0.36, m = Math.round(h / 0.13);
          a.boite(l - 0.24, h, 0.02, '#b9a062', F(u, haut - h / 2, e, { trait: false, nuance: 0.03 })).boite(l - 0.2, 0.06, 0.06, '#7a5a3e', F(u, haut - h, e, { trait: false }));
          for (let j = 1; j < m; j++) a.boite(l - 0.24, 0.018, 0.034, '#8f7a45', F(u, haut - (j * h) / m, e, { trait: false }));
          for (const s of [-1, 1]) a.boite(0.05, h, 0.036, '#5f6f4a', F(u + s * (l / 2 - 0.36), haut - h / 2, e, { trait: false }));
        }
      }
      lampes.forEach((u, i) => { const p = F(u, E1 - 0.86, 1.28); lampion(a, p.x, p.y, p.z, 8, i % 2 ? '#f0dcae' : '#c8402c', i % 3 === 1 ? 3.4 : 0, p.y + 0.44); });
    };
    face('n', 14, [[1, 2, 6, 9, 12], [0, 4, 7, 8, 11, 13]], [-12.9, -11.7, -5.5, -4.25, -3.0, 3.0, 4.25, 5.5, 11.7, 12.9]);
    face('o', 5, [[1, 3], [0, 2]], [-3.6, -1.2, 1.2, 3.6]);
    // (le jardin : [x, z, ce qu'on y plante, la taille])
    const plant = [
      [-16.7, -14.25, 'c', 0.5], [-15.6, -14.45, 'k', 0.6], [-14.75, -14.1, 'f', 0.55], [-9.7, -14.3, 'f', 0.55], [-8.9, -14.4, 'k', 0.6], [-7.75, -14.1, 'C', 2.5], [-6.7, -14.5, 'c', 0.55], [-5.95, -14.15, 'f', 0.5],
      [-1.55, -14.5, 'k', 0.45], [3.1, -14.4, 'f', 0.5], [7.35, -14.3, 'f', 0.5], [8.1, -14.5, 'c', 0.55], [9.2, -14.3, 'k', 0.6],
      [-17.75, -13.6, 'f', 0.5], [-17.72, -12.4, 'c', 0.52], [-17.75, -11.0, 'k', 0.55], [-17.7, -9.8, 'f', 0.55], [-17.72, -8.5, 'C', 2.4], [-17.72, -7.2, 'c', 0.5], [-17.75, -6.0, 'k', 0.52], [-17.7, -4.7, 'f', 0.55],
    ];
    plant.forEach(([x, z, sorte, r], i) => {
      if (sorte === 'C') { camelia(a, x, z, r, 0.05, i % 2 ? '#f0b8c4' : FLEUR_CAMELIA, 'ovale'); pierre(a, 'couche', x + 0.5, 0, z - 0.2, 0.3, { mousse: 0.6 }); }
      else if (sorte === 'c') karikomi(a, x, 0, z, r, { c: CAMELIA, fleurs: 12, cf: i % 4 ? FLEUR_CAMELIA : '#f4f0ea', sy: 1.8 });
      else if (sorte === 'k') karikomi(a, x, 0, z, r, { sy: 1.7 });
      else { frondes(a, x, 0.02, z, r, 9); pierre(a, 'dresse', x + 0.3, 0, z + 0.25, 0.32, { mousse: 0.5 }); }
    });
  }
  /** Devant la Honkan : la porte, la tour et le héron restent dégagés depuis la sortie de la galerie. Un petit pin au sud, un massif bas au nord du chemin avec son bassin d'eau chaude (手湯),
   *  les lampions de l'entrée. (Le grand pin d'avant, à (−27,4 ; 7), cachait la tour : essais du 2026-12-26.) */
  function placeDeLaHonkan() {
    {
      const x = -25.6, z = 12.1, a = morceau(x, z), H = massif(a, x, z, 1.9, 1.55, { haut: 0.42 });
      a.arbreTouffu(x, z, 5.6, ['#4f8a45', '#5f9a4c', '#437a3e', '#6ca856'], { y: H(x, z) - 0.12, essence: 'jardin2', ry: 0.4, sorte: 'conifere', graine: 0.5 });
      monde.cercle(x, z, 0.6);
      pierre(a, 'dresse', x - 0.95, H(x - 0.95, z - 0.4) - 0.06, z - 0.4, 0.5, { ry: 1.7, mousse: 0.6 }); pierre(a, 'couche', x - 0.25, H(x - 0.25, z - 0.85) - 0.05, z - 0.85, 0.44, { ry: 0.3, mousse: 0.7 });
      karikomi(a, x + 0.85, H(x + 0.85, z - 0.55) - 0.03, z - 0.55, 0.5, { c: CAMELIA, fleurs: 10 }); karikomi(a, x - 0.7, H(x - 0.7, z + 0.75) - 0.03, z + 0.75, 0.5, {}); lames(a, x - 1.35, H(x - 1.35, z + 0.15), z + 0.15, 0.5, 9); frondes(a, x + 1.2, H(x + 1.2, z + 0.4), z + 0.4, 0.45, 8);
    }
    {
      const x = -26.6, z = -1.5, a = morceau(x, z), H = massif(a, x, z, 2.1, 1.35, { haut: 0.3 }), y = (dx, dz) => H(x + dx, z + dz) - 0.03;
      camelia(a, x + 1.05, z - 0.4, 2.9, y(1.05, -0.4), FLEUR_CAMELIA, 'ovale'); karikomi(a, x + 0.1, y(0.1, -0.75), z - 0.72, 0.5, { sy: 1.5 }); karikomi(a, x + 1.6, y(1.6, 0.25), z + 0.3, 0.42, { c: CAMELIA, fleurs: 10, cf: '#f0b8c4', sy: 1.5 });
      karikomi(a, x - 1.5, y(-1.5, 0.05), z + 0.05, 0.46, { c: CAMELIA, fleurs: 12, cf: '#f4f0ea', sy: 1.4 }); frondes(a, x + 0.75, y(0.75, 0.6), z + 0.62, 0.5, 9); lames(a, x - 0.95, y(-0.95, -0.7), z - 0.7, 0.6, 11); pierre(a, 'dresse', x - 0.85, y(-0.85, -0.3) - 0.03, z - 0.3, 0.46, { ry: 0.9, mousse: 0.5 });
      // (le bassin : une pierre creusée, tournée d'une pièce, l'eau à ras bord, son bec de bambou)
      const X = x - 0.15, Z = z + 0.35, Y = y(-0.15, 0.35);
      a.piece(new THREE.LatheGeometry([[0.4, -0.05], [0.47, 0.18], [0.49, 0.4], [0.46, 0.47], [0.38, 0.47], [0.35, 0.4], [0.3, 0.3]].map(([r, h]) => new THREE.Vector2(r, h)), 16), GRANIT_F, { x: X, y: Y, z: Z, arrondi: 0.001, volume: [X, Y + 0.3, Z, 3], parSommet: (px, py, pz) => ['#7f8a62', '#bdb7a8', Math.min(1, Math.max(0, (py - Y) * 2 + 0.6 * (bruitDoux(px * 5, pz * 5, 1.2) - 0.4)))] });
      a.cylindre(0.38, 0.38, 0.02, 16, '#8fd0cf', { x: X, y: Y + 0.42, z: Z, trait: false, sorte: 'eau' });
      a.tube([[X - 0.75, Y - 0.05, Z - 0.3], [X - 0.75, Y + 0.72, Z - 0.3]], 0.05, '#a8b06a', { cotes: 7, pas: 2 }).tube([[X - 0.8, Y + 0.74, Z - 0.32], [X - 0.16, Y + 0.62, Z - 0.05]], 0.042, '#b9b878', { cotes: 7, pas: 2 }).tube([[X - 0.17, Y + 0.61, Z - 0.05], [X - 0.1, Y + 0.55, Z - 0.02], [X - 0.08, Y + 0.41, Z - 0.01]], 0.02, '#e2f4f2', { cotes: 5, pas: 5, trait: false });
      nappe(X, Z, Y + 0.34, 2.6, 1.9, 1.0); nappe(X + 0.5, Z - 0.7, Y + 0.6, 4.0, 2.6, 0.6);
    }
    // (les chemins : de la galerie à la porte ; le long de la façade du nord ; vers la rue du sud)
    {
      const p = morceau(-28, 0), n = morceau(0, -20, 60);
      chemin(p, [[-36.4, 2], [-31.5, 2.3], [-26.5, 4.0], [-22.6, 4.5]], 3.0); chemin(p, [[-31.6, 0.4], [-32.0, -8], [-28.6, -17.2], [-20.5, -20.4]], 2.2); chemin(p, [[-31.4, 4.2], [-31.2, 9], [-31.4, 14.9]], 2.2);
      chemin(n, [[-20, -20.5], [-8, -20.8], [6, -20.8], [20, -20.2]], 2.2);
      // (la promenade du ciel, en haut de la colline : de l'escalier à la cour du sanctuaire)
      { const h = morceau(30, 51, TAILLE_BOIS); chemin(h, [[17.5, 46.0], [18.6, 49.4], [24, 51.4], [34, 51.2], [43.6, 52.2]], 2.2, { y: YS }); jonchee(h, 34.5, 49.6, 3.2, 30, FEUILLES_K, YS, 0.075); jonchee(h, 26.5, 52.6, 3.0, 26, ROSES, YS); }
      // (la rigole d'eau chaude, au pied de la grille : ses deux bords de granit, l'eau qui file, une grille de fonte de loin en loin, sa vapeur)
      const y = 0.03, zr = -16.02, xr = -19.02, coude = [[10, zr], [xr, zr], [xr, -4.2]];
      for (let i = 0; i < 2; i++) {
        const [xa, za] = coude[i], [xb, zb] = coude[i + 1], l = Math.hypot(xb - xa, zb - za), enX = za === zb, xm = (xa + xb) / 2, zm = (za + zb) / 2, k = i ? p : n;
        for (const s of [-1, 1]) k.boite(enX ? l + (s < 0 ? 0.42 : -0.18) : 0.12, 0.07, enX ? 0.12 : l - (s < 0 ? -0.12 : 0.3), GRANIT_F, { x: enX ? xm + (s < 0 ? -0.09 : 0.09) : xm + s * 0.21, y: 0.035, z: enX ? zm + s * 0.21 : zm + (s < 0 ? 0.03 : 0.12), nuance: 0.05, trait: false });
        for (let j = 0, m = Math.round(l / 3.2); j < m; j++) { const t = (j + 0.5) / m, x = xa + (xb - xa) * t, z = za + (zb - za) * t; for (let g = -4; g <= 4; g++) k.boite(enX ? 0.05 : 0.32, 0.03, enX ? 0.32 : 0.05, FONTE, { x: x + (enX ? g * 0.1 : 0), y: 0.056, z: z + (enX ? 0 : g * 0.1), trait: false }); }
      }
      rubanEau('rue', [...Array.from({ length: 30 }, (_, i) => [10 - i, y, zr]), [xr + 0.1, y, zr], ...Array.from({ length: 12 }, (_, i) => [xr, y, zr + 0.2 + i * 1.05])], () => 0.32, { couleur: '#6fc0be', largeur: 0.32, dessin: 1 });
      for (const [x, z, l] of [[7, -16.4, 5], [1, -16.4, 5], [-5.5, -16.4, 5.5], [-12.5, -16.4, 5], [-19.4, -12.5, 4.5], [-19.4, -7, 4.5]]) nappe(x, z, 0.0, l, 1.45, 0.75);
      jonchee(p, -26.4, -1.4, 3.2, 46, PETALES); jonchee(p, -33, -24.9, 3.4, 40, ['#b8d06a', '#d8c04a', '#e0a83a']); jonchee(n, -8, -16.6, 2.6, 22, ROSES); jonchee(p, -25.6, 11.6, 2.6, 24, PETALES);
    }
    // (au coin des auberges du nord-ouest : un érable dans son massif ; le long du mur du jardin, à l'est : deux plates-bandes de camélias et d'herbes)
    {
      const x = -33.0, z = -24.9, b = morceau(x, z), H = massif(b, x, z, 1.75, 1.6, { haut: 0.3 });
      b.arbreTouffu(x, z, 5.4, ['#7cae4a', '#94c25a', '#6a9c42', '#a4cc68'], { y: H(x, z) - 0.1, essence: 'erable', graine: 0.35 });
      monde.cercle(x, z, 0.5);
      pierre(b, 'dresse', x + 0.75, H(x + 0.75, z + 0.6) - 0.05, z + 0.6, 0.46, { ry: 0.6, mousse: 0.6 }); karikomi(b, x + 0.95, H(x + 0.95, z - 0.4) - 0.03, z - 0.4, 0.46, { c: CAMELIA, fleurs: 9 }); karikomi(b, x - 0.2, H(x - 0.2, z + 1.05) - 0.03, z + 1.0, 0.42, {});
      lames(b, x + 1.25, H(x + 1.25, z + 0.3), z + 0.3, 0.5, 9); frondes(b, x + 0.25, H(x + 0.25, z + 0.7), z + 0.75, 0.42, 8); lames(b, x - 0.9, H(x - 0.9, z + 0.8), z + 0.85, 0.5, 9);
    }
    for (const [z0, z1] of [[-11.9, -3.0], [2.2, 13.4]]) {
      const xc = 21.05, zc = (z0 + z1) / 2, rz = (z1 - z0) / 2, b = morceau(xc, zc), H = massif(b, xc, zc, 0.5, rz, { e: 7, onde: 0.12, haut: 0.1, n: 34 });
      for (let i = 0, m = Math.round(rz * 1.5); i < m; i++) { const w = z0 + 0.6 + (i * (z1 - z0 - 1.2)) / (m - 1), y = H(xc, w) - 0.02; if (i % 4 === 1) lames(b, xc, y, w, 0.65, 11); else if (i % 4 === 3) { pierre(b, 'couche', xc, y - 0.02, w, 0.27, { mousse: 0.6 }); frondes(b, xc - 0.05, y, w + 0.4, 0.36, 7); } else karikomi(b, xc, y, w, 0.36 + 0.05 * (i % 3), { c: i % 3 ? CAMELIA : undefined, fleurs: i % 3 ? 8 : 0, cf: i % 8 === 2 ? '#f4f0ea' : i % 2 ? '#f0b8c4' : FLEUR_CAMELIA }); }
    }
    const e = morceau(-22, 4.5);
    // (le style doux, 2026-12-27 : 60 cm plus à l'est et 25 plus bas, sous la poutre du porche ; elles pendaient à rien, devant lui)
    for (const s of [-1, 1]) for (const k of [0, 1]) lampion(e, LAMPES ? -22.4 : -23.0, (LAMPES ? 2.6 : 2.85) - 0.02 * k, 4.5 + s * (1.55 + (LAMPES ? 0.62 : 0.75) * k), 7.5, k ? '#f0dcae' : '#c8402c', k ? 0 : 3.6, 3.05);
  }

  // ================================================================ LA VILLE AUTOUR : les façades qui ferment les rues
  // (chacune : son emprise [x0, x1, z0, z1], sa hauteur, sa graine ; un bloc pour la caméra ; la face « vers » porte les fenêtres)
  const occupe = [];   // ce qui est bâti ou foulé : les maisons de la ville se posent ailleurs (à la fin)
  const facades = (liste) => {
    for (const [x0, x1, z0, z1, h, graine, vers] of liste) {
      occupe.push([x0, x1, z0, z1]);
      const a = morceau((x0 + x1) / 2, (z0 + z1) / 2, DX ? 80 : 40);
      const hd = DX ? Math.min(h, 6.9 + 2.9 * (Math.max(1, Math.floor((h - 3.2) / 2.9)) - 1)) : h; // (le style doux : pas de grand mur nu au-dessus de ses dernières fenêtres)
      immeuble({ ...o, bains: DX, CREPIS: DX ? CREPIS_DOUX : CREPIS, voisins: [...occupe, ...liste] }, a, x0, x1, z0, z1, hd, graine, vers);
      monde.bloc(x0, x1, z0, z1, -1, hd + 3);
      if (DX) {
        // (de chaque côté de la porte, là où facadeImmeuble la met, et au bout de la façade : des plantes en pot)
        const F = faceDe([x0, x1, z0, z1], vers), uP = (hasard(graine, 13) - 0.5) * F.l * 0.4;
        for (const [u, r] of [[uP - 1.5, 0.24], [uP - 2.0, 0.17], [uP + 1.52, 0.21], [F.l / 2 - 0.7, 0.23]]) { const q = F(u, 0, 0.42); if (dansLeCadre(q.x + Math.sin(q.ry) * 0.7, q.z + Math.cos(q.ry) * 0.7)) pot(a, q.x, q.z, r, Math.floor(hasard(u, graine) * 3)); }
      }
    }
  };
  // autour de la place de la Honkan : les ryokan du nord, ceux de l'est ; au sud, à l'ouest de la colline
  facades([
    [-36, -20, -42, -28.3, 9.5, 1, 's'], [-19.5, -2, -44, -28.3, 12.5, 2, 's'], [-1.5, 14, -41, -28.3, 8.6, 3, 's'], [14.5, 30, -43, -28.3, 11, 4, 's'],
    [30.3, 44, -43, -13, 12, 5, 'o'], [30.3, 46, -12.5, 3, 8.8, 6, 'o'], [30.3, 45, 3.5, 15.4, 10.4, 7, 'o'],
    [-36, -22, 22.3, 36, 9, 8, 'n'], [-21.5, -8, 22.3, 37, 11.8, 9, 'n'], [-7.5, 4, 22.3, 35, 8.4, 10, 'n'],
    [-50, -36.3, -28, -9.3, 10, 11, 'e'], [-50, -36.3, 13.3, 30, 9.2, 12, 'e'],
  ]);
  // la rue de l'ouest : en face des bains (au sud), et son bout
  facades([
    [-154, -140, 5.3, 20, 9.4, 13, 'n'], [-139.5, -124, 5.3, 19, 11.6, 14, 'n'], [-123.5, -110, 5.3, 20, 8.8, 15, 'n'], [-109.5, -101.3, 5.3, 16, 10, 16, 'n'],
    [-170, -154.3, -52, 22, 10.5, 17, 'e'],
  ]);
  // le parvis de la gare : à l'ouest, au nord (de part et d'autre de la bouche de la galerie), à l'est
  facades([
    [-136, -122.3, 72, 100, 10.5, 19, 'e'], [-122, -101.3, 62, 74.7, 8.6, 20, 's'], [-78.7, -60, 60, 74.7, 11.5, 21, 's'], [-59.5, -38, 61, 74.7, 9, 22, 's'],
    [-37.7, -24, 60, 84, 10, 23, 'o'], [-37.7, -22, 92, 112, 9.4, 24, 'o'],
    // (la rue qui part vers le sanctuaire Isaniwa, jusqu'au pied de la colline)
    [-23.5, -9, 70, 84, 8.8, 28, 's'], [-8.5, 3.6, 72, 84, 10.6, 29, 's'], [-21.5, -7, 92, 106, 11, 30, 'n'], [-6.5, 3.6, 92, 104, 8.4, 31, 'n'],
  ]);
  // la ville, plus loin : des toits par-dessus les façades, vus de la promenade du ciel (pas de fenêtres : on n'y va pas)
  {
    for (let i = 0; i < 90; i++) {
      const x = -230 + hasard(i, 1, 7) * 420, z = -150 + hasard(i, 2, 7) * 330, l = 9 + hasard(i, 3, 7) * 12, p = 8 + hasard(i, 4, 7) * 10, h = 5.5 + hasard(i, 5, 7) * 7;
      // (pas sur le quartier lui-même, ni sur la colline)
      if (x + l / 2 > -176 && x - l / 2 < 50 && z + p / 2 > -68 && z - p / 2 < 122) continue;
      if (x + l / 2 > 0 && x - l / 2 < 118 && z + p / 2 > 18 && z - p / 2 < 142) continue;
      const a = morceau(x, z, 120), mur = CREPIS[i % CREPIS.length];
      a.boite(l, h, p, mur, { x, y: h / 2, z, nuance: 0.02 });
      if (i % 3) a.toitJapon(l + 1.2, p + 1.2, 2.2, 0.35, { x, y: h + 0.3, z, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 8, releve: 0.08, epaisseur: 0.07, murs: { l: l / 2, p: p / 2, y: -0.3, c: mur }, chevrons: false });
      else a.boite(l + 0.3, 0.5, p + 0.3, '#b9b4a8', { x, y: h + 0.25, z, nuance: 0.02 });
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
  bornes(30.3, 15.7, 30.3, 22);         // la rue du sud, vers l'est
  bornes(-37.7, 84.3, -37.7, 91.7);     // la rue d'Isaniwa, à l'est du parvis

  // ================================================================ LA HONKAN (道後温泉本館)
  // Trois niveaux au nord (神の湯本館, 1894), deux à l'est (又新殿・霊の湯棟, 1899) et au sud (南棟, 1924), l'entrée à l'ouest (玄関棟, 1924).
  const E1 = 3.6, F2 = 3.85, E2 = 6.6, F3 = 6.85, E3 = 9.6;
  const FAITE_N = E3 + 0.3 + 1.5 + 2.1;   // le faîte de l'aile du nord, où se tient la tour du tambour
  {
    const a = atelier(), k = { ...o, a };
    // (le style doux : le vert-de-gris gagne le cuivre depuis les rives, où l'eau s'attarde ; les fenêtres de papier sont chaudes, plus ou moins)
    if (DX) Object.assign(k, {
      CUIVRE_F: '#5f9c8c', CUIVRE2: '#6a9086',
      patine: (bas, haut) => (x, y, z) => ['#5f9c8c', CUIVRE, Math.min(1, Math.max(0, (y - bas) / haut * 0.8 + 0.7 * (bruitDoux(x * 2.1, z * 2.1, 1.7) - 0.45)))],
      papier: (i, y) => { const g = hasard(i * 1.7, y * 3.1); return g < 0.42 ? VITRES_CHAUDES[1] : g < 0.84 ? VITRES_CHAUDES[0] : VITRES_CHAUDES[2]; },
    });
    const corps = (B, h, c = PLATRE) => { a.boite(B[1] - B[0], h, B[3] - B[2], c, { x: (B[0] + B[1]) / 2, y: h / 2, z: (B[2] + B[3]) / 2, nuance: 0.02 }); monde.bloc(B[0], B[1], B[2], B[3], -1, h + 4.5); };
    /** Le soubassement d'une face : la pierre, puis les planches sombres jusqu'à 1,25 m. */
    const pied = (F, u0, u1) => {
      // (6 mm de moins à chaque bout : au coin, le bout était dans le plan de l'autre mur)
      a.boite(u1 - u0 - 0.012, 0.45, 0.14, GRANIT_F, F((u0 + u1) / 2, 0.225, 0.03));
      a.boite(u1 - u0 - 0.012, 0.8, 0.1, BOIS_C, F((u0 + u1) / 2, 0.85, 0.02, { nuance: 0.03 }));
    };

    // ---------------- l'aile du nord : la longue façade à trois niveaux, ses trois porches (les entrées d'avant 1924), ses deux balcons
    corps(H_N, E3);
    {
      const F = faceDe(H_N, 'n'), L = F.l / 2;
      pied(F, -L, L);
      colombage(k, F, -L, L, 1.25, E1 - 0.35, 9, 'koshi');
      // (les trois porches à pignon cintré 唐破風, de cuivre ; derrière chacun, une porte à claire-voie, fermée)
      for (const u of [-8.5, 0, 8.5]) {
        karahafu(k, F, u, 3.0, 4.4, 2.3);
        a.boite(2.5, 2.5, 0.12, BOIS_C, F(u, 1.25, 0.05));
        for (let i = -3; i <= 3; i++) a.boite(0.07, 2.3, 0.05, BOIS, F(u + i * 0.34, 1.2, 0.12, { trait: false }));
        a.boite(3.0, 0.16, 0.5, GRANIT, F(u, 0.08, 1.1));
      }
      auvent(k, F, -L - 0.9, L + 0.9, E1 + 0.1, 1.5, 0.55);
      // le premier étage et le second : un balcon à rambarde de bois tout du long, les shōji blancs derrière
      for (const [yf, yh] of [[F2, E2 - 0.3], [F3, E3 - 0.3]]) {
        balcon(k, F, -L - 0.5, L + 0.5, yf, 0.8);
        colombage(k, F, -L, L, yf + 0.12, yh, 14, 'shoji');
      }
      auvent(k, F, -L - 0.6, L + 0.6, E2 + 0.1, 1.0, 0.35);
    }
    {
      // son bout de l'ouest (la « façade » des photos, à gauche de l'entrée) : trois niveaux, un pignon cintré sous le grand pignon
      const F = faceDe(H_N, 'o'), L = F.l / 2;
      pied(F, -L, L);
      colombage(k, F, -L, L, 1.25, E1 - 0.35, 3, 'koshi');
      auvent(k, F, -L - 0.9, L, E1 + 0.1, 1.5, 0.55);
      for (const [yf, yh] of [[F2, E2 - 0.3], [F3, E3 - 0.3]]) {
        balcon(k, F, -L - 0.5, L, yf, 0.8);
        colombage(k, F, -L, L, yf + 0.12, yh, 5, 'shoji');
      }
      auvent(k, F, -L - 0.6, L, E2 + 0.1, 1.0, 0.35);
      karahafu(k, F, 0, E3 + 0.25, 3.8, 1.5, { sansPoteaux: true, hk: 0.95 });
    }
    {
      // (son bout de l'est, au-dessus de l'aile basse ; son dos, au-dessus des salles des bains)
      const F = faceDe(H_N, 'e');
      colombage(k, F, -F.l / 2, F.l / 2, E2 + 0.4, E3 - 0.3, 5, 'shoji');
      const D = faceDe(H_N, 's');
      colombage(k, D, -D.l / 2, D.l / 2, E2 - 0.6, E3 - 0.3, 12, 'vitre');
    }
    irimoya(k, H_N, E3, { axe: 'x', deb: DX ? 1.65 : 1.3, retrait: DX ? 3.75 : 3.4, h: 1.5, hg: 2.1 });
    if (DX) facadeVivante(a, H_N, { F2, F3, E1, E2, E3 });

    // ---------------- la tour du tambour 振鷺閣 (Shinrokaku) : sa jupe de cuivre, ses petits carreaux rouges et blancs, son toit évasé, le héron
    {
      const cx = (H_N[0] + H_N[1]) / 2, cz = (H_N[2] + H_N[3]) / 2, y0 = FAITE_N;
      a.cylindre(1.45 * Math.SQRT2, 2.3 * Math.SQRT2, 2.0, 4, CUIVRE, { x: cx, y: y0 + 0.1, z: cz, ry: PI / 4, nuance: 0.03, ...(DX ? { parSommet: (x, y) => ['#5f9c8c', '#8a6a50', Math.min(1, Math.max(0, (y - y0 + 0.6) / 1.6))] } : {}) });
      // (la galerie et sa rambarde, autour du corps)
      const yg = y0 + 1.1;
      a.boite(3.7, 0.1, 3.7, BOIS, { x: cx, y: yg, z: cz });
      for (const [dx, dz, l, ry] of [[0, 1.8, 3.7, 0], [0, -1.8, 3.7, 0], [1.8, 0, 3.7, PI / 2], [-1.8, 0, 3.7, PI / 2]]) {
        a.boite(l, 0.06, 0.06, BOIS, { x: cx + dx, y: yg + 0.5, z: cz + dz, ry }).boite(l, 0.05, 0.05, BOIS, { x: cx + dx, y: yg + 0.26, z: cz + dz, ry, trait: false });
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.boite(0.09, 0.62, 0.09, BOIS, { x: cx + sx * 1.8, y: yg + 0.31, z: cz + sz * 1.8 });
      // (le corps : quatre poteaux, le plâtre, la bande de carreaux — un rouge, un clair)
      const yc = yg + 0.05, hc = 1.75;
      a.boite(2.7, hc, 2.7, PLATRE, { x: cx, y: yc + hc / 2, z: cz, nuance: 0.02 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.boite(0.2, hc, 0.2, BOIS, { x: cx + sx * 1.3, y: yc + hc / 2, z: cz + sz * 1.3 });
      for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const ry = Math.atan2(nx, nz), R = repere(cx + nx * 1.36, cz + nz * 1.36, ry);
        a.boite(2.5, 0.12, 0.06, BOIS, R(0, yc + 0.55, 0)).boite(2.5, 0.12, 0.06, BOIS, R(0, yc + 1.35, 0));
        for (let i = 0; i < 7; i++) a.boite(0.3, 0.68, 0.04, i % 2 ? P.shoji : ROUGE_VERRE, R((i - 3) * 0.34, yc + 0.95, 0, { trait: false, sorte: 'lumiere' }));
      }
      // (le toit en pointe, large et relevé aux coins ; l'épi de vert-de-gris, puis le héron blanc, les ailes ouvertes)
      const yt = yc + hc;
      a.toitJapon(5.2, 5.2, 1.5, 0, { x: cx, y: yt + 0.1, z: cz, tuile: DX ? '#6a9086' : CUIVRE, tuile2: DX ? '#5f9c8c' : CUIVRE2, bord: DX ? '#4f3f38' : CUIVRE_F, rangs: 10, releve: 0.5, epaisseur: 0.08, creux: 2.0, murs: { l: 1.37, p: 1.37, y: -0.12, c: BOIS } });
      a.cylindre(0.12, 0.2, 0.3, 8, VERT_GRIS, { x: cx, y: yt + 1.7, z: cz }).boule(0.2, VERT_GRIS, { x: cx, y: yt + 1.98, z: cz, sy: 0.8 }, 1);
      heron(k, cx, yt + 2.1, cz, DX ? 1.7 : 1.5, DX ? -PI * 0.72 : PI, true); // (style doux : tourné d'un quart vers la place, d'où l'on voit alors ses ailes ouvertes)
      if (DX) lumieres.push({ x: cx - 1.3, y: yt + 2.7, z: cz + 0.5, halo: 0, sol: 0, r: 3.4, c: '#ffe6c0' }); // (la nuit, une lampe l'éclaire)
      lumieres.push({ x: cx, y: yc + 0.95, z: cz - 1.5, halo: 0.7, sol: 0, r: 0, c: '#ff5a48' }, { x: cx - 1.5, y: yc + 0.95, z: cz, halo: 0.7, sol: 0, r: 0, c: '#ff5a48' });
    }

    // ---------------- l'entrée (玄関棟) : l'aile basse de l'ouest, son grand pignon cintré et la plaque 道後温泉 ; dedans, le hall des billets
    {
      const [x0, x1, z0, z1] = H_ENT, HE = 4.8, zn = 1.2, zs = 7.8, xi = -14.2;
      // (les deux bouts pleins ; autour du hall : le mur de l'ouest et sa porte, celui de l'est, le plafond)
      a.boite(x1 - x0, HE, zn - z0, PLATRE, { x: (x0 + x1) / 2, y: HE / 2, z: (z0 + zn) / 2, nuance: 0.02 });
      a.boite(x1 - x0, HE, z1 - zs, PLATRE, { x: (x0 + x1) / 2, y: HE / 2, z: (zs + z1) / 2, nuance: 0.02 });
      a.boite(x1 - xi, HE, zs - zn, PLATRE, { x: (xi + x1) / 2, y: HE / 2, z: (zn + zs) / 2, nuance: 0.02 });
      a.boite(0.2, HE, 3.3 - zn, PLATRE, { x: x0 + 0.1, y: HE / 2, z: (zn + 3.3) / 2, nuance: 0.02 }).boite(0.2, HE, zs - 5.7, PLATRE, { x: x0 + 0.1, y: HE / 2, z: (5.7 + zs) / 2, nuance: 0.02 });
      a.boite(0.2, HE - 2.5, 2.4, PLATRE, { x: x0 + 0.1, y: (HE + 2.5) / 2, z: 4.5, nuance: 0.02 });
      a.boite(xi - x0 - 0.2, 1.7, zs - zn, PLATRE, { x: (x0 + 0.2 + xi) / 2, y: 3.0 + 0.85 + 0.1, z: (zn + zs) / 2, nuance: 0.02 });
      a.boite(xi - x0 - 0.2, 0.1, zs - zn, BOIS_CLAIR, { x: (x0 + 0.2 + xi) / 2, y: 3.05, z: (zn + zs) / 2, nuance: 0.03 });
      monde.bloc(x0, x1, z0, zn, -1, HE + 4); monde.bloc(x0, x1, zs, z1, -1, HE + 4); monde.bloc(xi, x1, zn, zs, -1, HE + 4);
      monde.toit(x0, xi, zn, zs, 3.0, HE + 4);
      // dehors, la face de l'ouest : les planches, le plâtre et ses fenêtres à claire-voie, le cadre de la porte
      const F = faceDe(H_ENT, 'o'), L = F.l / 2, ud = 4.5 - (z0 + z1) / 2;
      pied(F, -L, ud - 1.25); pied(F, ud + 1.25, L);
      colombage(k, F, -L, ud - 1.6, 1.25, HE - 0.35, 3, 'koshi');
      colombage(k, F, ud + 1.6, L, 1.25, HE - 0.35, 2, 'koshi');
      for (const sgn of [-1, 1]) a.boite(0.24, 2.7, 0.24, BOIS, F(ud + sgn * 1.31, 1.35, 0.02));
      a.boite(2.9, 0.26, 0.26, BOIS, F(ud, 2.62, 0.02));
      // (le noren de la porte : court, bleu sombre, la boule de l'eau chaude 湯玉 en blanc)
      for (let i = -1; i <= 1; i++) { a.boite(0.74, 0.55, 0.03, '#2f4468', F(ud + i * 0.78, 2.2, -0.06, { trait: false, nuance: 0.02 })); yudama(k, F(ud + i * 0.78, 2.2, -0.04), 0.13, BLANC); }
      // le grand pignon cintré de l'entrée, sur ses deux poteaux ; la plaque encadrée
      karahafu(k, F, ud, 3.35, 6.6, 2.7, { hk: 1.55, gros: true });
      { const q = F(ud, 3.35 + 0.72, 2.7 - 0.22); a.boite(2.3, 0.78, 0.08, BOIS, q); ecrire('道後温泉', q.x - 0.06, q.y, q.z, -PI / 2, 2.1, 0.62, { fond: '#3a2c22', encre: OR }); }
      for (const sgn of [-1, 1]) { const q = F(ud + sgn * 2.75, 0, 2.4); monde.cercle(q.x, q.z, 0.34, -1, 3); }
      a.boite(6.0, 0.14, 2.6, GRANIT, F(ud, 0.0, 1.35));
      irimoya(k, H_ENT, HE, { axe: 'z', deb: 1.0, retrait: 2.2, h: 1.1, hg: 1.4 });

      // dedans : le sol de pierre, les murs de planches et de plâtre, le comptoir des billets (札場) à l'est, les casiers à chaussures au sud,
      // le passage du noren vers les bains au nord
      const xo = x0 + 0.2;
      a.boite(xi - xo, 0.07, zs - zn, '#b3ab9a', { x: (xo + xi) / 2, y: 0.015, z: (zn + zs) / 2, nuance: 0.03 });
      for (const [zm, s] of [[zn, 1], [zs, -1]]) {
        a.boite(xi - xo, 1.0, 0.06, BOIS_C, { x: (xo + xi) / 2, y: 0.5, z: zm + s * 0.03, nuance: 0.03 });
        a.boite(xi - xo, 0.1, 0.08, BOIS, { x: (xo + xi) / 2, y: 1.05, z: zm + s * 0.04 }).boite(xi - xo, 0.14, 0.08, BOIS, { x: (xo + xi) / 2, y: 2.9, z: zm + s * 0.04 });
      }
      for (const zz of [(zn + 3.3) / 2, (5.7 + zs) / 2]) a.boite(0.06, 1.0, zz < 4 ? 3.3 - zn : zs - 5.7, BOIS_C, { x: xo + 0.03, y: 0.5, z: zz, nuance: 0.03 });
      // (le passage vers les bains : l'ouverture sombre, son cadre, le noren rouge sombre « ゆ »)
      a.boite(1.7, 2.2, 0.05, '#1f1c1e', { x: -17.5, y: 1.1, z: zn + 0.045, trait: false });
      for (const sx of [-1, 1]) a.boite(0.14, 2.3, 0.12, BOIS, { x: -17.5 + sx * 0.92, y: 1.15, z: zn + 0.07 });
      a.boite(2.0, 0.14, 0.12, BOIS, { x: -17.5, y: 2.3, z: zn + 0.07 });
      for (const i of [-1, 0, 1]) a.boite(0.54, 0.9, 0.03, '#8a2f2a', { x: -17.5 + i * 0.56, y: 1.8, z: zn + 0.13, trait: false, nuance: 0.03 });
      ecrire('ゆ', -17.5, 1.82, zn + 0.15, 0, 0.5, 0.5, { fond: '#8a2f2a', encre: BLANC });
      // (les casiers à chaussures 靴箱 : des cases de bois, quelques paires dedans)
      {
        const zc = zs - 0.24;
        a.boite(3.6, 1.5, 0.4, BOIS_CLAIR, { x: -17.6, y: 0.75, z: zc, nuance: 0.03 });
        for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
          const x = -19.2 + i * 0.44 + 0.07, y = 0.22 + j * 0.36;
          a.boite(0.36, 0.28, 0.06, '#3a2c22', { x: x + 0.11, y, z: zc - 0.19, trait: false });
          if (hasard(i, j, 3) > 0.5) a.boite(0.2, 0.07, 0.1, ['#f4f2ea', '#2f2c30', '#8a4a3a', '#3a5a8a'][Math.floor(hasard(i, j, 5) * 4)], { x: x + 0.11, y: y - 0.08, z: zc - 0.2, trait: false });
        }
        monde.mur(-19.4, zc, -15.8, zc, 0.5);
      }
      // (le comptoir : son plateau, sa façade de planches, la cloison à claire-voie au-dessus ; derrière, la dame des billets)
      {
        const xc = -15.1;
        a.boite(0.5, 0.74, 4.0, BOIS_C, { x: xc, y: 0.37, z: 4.5, nuance: 0.03 }).boite(0.62, 0.06, 4.1, BOIS_CLAIR, { x: xc, y: 0.77, z: 4.5 });
        for (const zz of [2.5, 6.5]) a.boite(0.14, 2.24, 0.14, BOIS, { x: xc, y: 1.92, z: zz });
        a.boite(0.14, 0.16, 4.14, BOIS, { x: xc, y: 2.6, z: 4.5 });
        for (let i = 0; i < 9; i++) a.boite(0.05, 0.42, 0.05, BOIS, { x: xc, y: 2.84, z: 2.9 + i * 0.4, trait: false });
        // (la planche des tarifs, les tablettes de bois des billets sur le comptoir)
        a.boite(0.05, 0.7, 1.5, '#e8dcc0', { x: xi - 0.03, y: 2.0, z: 4.5, nuance: 0.02 });
        ecrire('神の湯', xi - 0.07, 2.12, 4.5, -PI / 2, 1.2, 0.34, { fond: '#e8dcc0', encre: '#2f2c30' });
        for (let i = 0; i < 5; i++) a.boite(0.09, 0.02, 0.16, '#d9b98a', { x: xc - 0.08, y: 0.81 + (i % 2) * 0.02, z: 3.4 + i * 0.11, trait: false });
      }
      // (deux lanternes de papier au plafond)
      for (const zz of [3.0, 6.0]) { a.chochin(-17.5, 2.62, zz, 6, '#f4e6c8', { haut: 3.02 }); lumieres.push({ x: -17.5, y: 2.6, z: zz, halo: 0.25, sol: 0, r: 3.4, c: '#ffd9a0', jour: true }); }
    }

    // ---------------- l'aile du sud (南棟) : deux niveaux, la galerie vitrée à l'étage, deux petits pignons sur le toit ; devant, une bande plantée
    corps(H_SUD, E2);
    {
      const F = faceDe(H_SUD, 's'), L = F.l / 2;
      pied(F, -L, L);
      colombage(k, F, -L, L, 1.25, E1 - 0.35, 7, 'koshi');
      auvent(k, F, -L - 0.3, L, E1 + 0.1, 1.1, 0.4, { tuile: true });
      colombage(k, F, -L, L, F2 + 0.3, E2 - 0.3, 12, 'vitre');
      irimoya(k, H_SUD, E2, { axe: 'x', deb: 1.1, retrait: 2.6, h: 1.2, hg: 1.5 });
      // (les deux petits pignons triangulaires 千鳥破風 du pan du sud)
      for (const u of [-4.5, 4.5]) {
        const q = F(u, E2 + 0.75, 0.2);
        a.pignon(2.2, 1.0, 2.6, TUILE, { x: q.x, y: q.y, z: q.z - 0.9, ry: PI / 2, nuance: 0.03 });
        a.pignon(0.06, 0.86, 2.3, PLATRE, { x: q.x, y: q.y + 0.03, z: q.z + 0.18, ry: PI / 2 });
        a.boite(0.1, 0.5, 0.06, BOIS, { x: q.x, y: q.y + 0.35, z: q.z + 0.22, trait: false });
      }
      // (la bande plantée : des azalées taillées, la petite grille de pierre et de fer)
      for (let i = 0; i < 8; i++) if (DX) karikomi(a, -12.6 + i * 2.3, 0.02, 12.05, 0.46 + (i % 3) * 0.05, { fleurs: i % 2 ? 0 : 8, cf: i % 4 ? '#f0b8c4' : FLEUR_CAMELIA }); else a.buisson(-12.6 + i * 2.3, 0.42, 12.15, 0.5, VERTS[i % 3], { touffu: true });
      cloture(k, -14, 12.62, 5, 12.62);
    }
    // ---------------- son bout de l'est, à trois niveaux : le balcon et les fenêtres en cloche (花頭窓) du dernier étage
    corps(H_SE, E3);
    {
      const F = faceDe(H_SE, 's'), L = F.l / 2;
      pied(F, -L, L);
      colombage(k, F, -L, L, 1.25, E1 - 0.35, 4, 'koshi');
      auvent(k, F, -L, L + 0.3, E1 + 0.1, 1.1, 0.4, { tuile: true });
      colombage(k, F, -L, L, F2 + 0.3, E2 - 0.3, 6, 'shoji');
      auvent(k, F, -L - 0.3, L + 0.3, E2 + 0.1, 0.9, 0.3, { tuile: true });
      balcon(k, F, -L - 0.3, L + 0.3, F3, 0.8);
      colombage(k, F, -L, L, F3 + 0.12, E3 - 0.3, 5, 'platre');
      for (let i = 0; i < 5; i++) fenetreCloche(k, F((i - 2) * (F.l / 5), F3 + 1.35, 0.06));
      const O = faceDe(H_SE, 'o');
      colombage(k, O, 0.5, O.l / 2, 1.25, E1 - 0.35, 1, 'koshi');
      colombage(k, O, -O.l / 2, O.l / 2, E2 + 0.5, E3 - 0.3, 4, 'shoji');
      const E = faceDe(H_SE, 'e');
      for (const [y0, y1, sorte] of [[F2 + 0.3, E2 - 0.3, 'shoji'], [F3 + 0.12, E3 - 0.3, 'shoji']]) colombage(k, E, -E.l / 2, E.l / 2, y0, y1, 4, sorte);
      auvent(k, E, -E.l / 2, E.l / 2, E2 + 0.1, 0.9, 0.3, { tuile: true });
      const N = faceDe(H_SE, 'n');
      colombage(k, N, -N.l / 2, N.l / 2, E2 + 0.5, E3 - 0.3, 5, 'vitre');
      irimoya(k, H_SE, E3, { axe: 'x', deb: 1.2, retrait: 3.0, h: 1.4, hg: 1.9 });
    }

    // ---------------- l'aile de l'est (又新殿・霊の湯棟) : son large toit de cuivre ; sur la rue, le mur blanc et la porte impériale 御成門
    corps(H_EST, E2);
    {
      const F = faceDe(H_EST, 'e'), L = F.l / 2;
      colombage(k, F, -L, L, 1.25, E1 - 0.35, 6, 'platre');
      auvent(k, F, -L, L, E1 + 0.1, 1.0, 0.35);
      balcon(k, F, -L, L, F2, 0.7);
      colombage(k, F, -L, L, F2 + 0.12, E2 - 0.3, 9, 'shoji');
      const N = faceDe(H_EST, 'n');
      colombage(k, N, -N.l / 2, N.l / 2, F2 + 0.12, E2 - 0.3, 4, 'shoji');
      irimoya(k, H_EST, E2, { axe: 'z', deb: 1.2, retrait: 2.8, h: 1.3, hg: 1.7, cuivre: true });
      // la porte impériale : ses trois pignons l'un sur l'autre (le cintré, le triangle, l'arc), ses deux vantaux fermés, cloutés d'or
      const zp = -3.2, up = (H_EST[2] + H_EST[3]) / 2 - zp, xm = 20.38;
      karahafu(k, F, up, 3.0, 4.0, 2.5, { hk: 1.0 });
      a.pignon(2.7, 1.5, 4.6, CUIVRE, { x: 19 + 1.25, y: 3.76, z: zp, nuance: 0.03, ...(DX ? { parSommet: k.patine(3.76, 1.5) } : {}) });
      a.pignon(0.06, 1.3, 4.1, PLATRE, { x: 19 + 2.55, y: 3.78, z: zp });
      a.boite(0.08, 0.7, 0.1, BOIS, { x: 19 + 2.6, y: 4.3, z: zp, trait: false });
      for (const sgn of [-1, 1]) {
        a.boite(0.12, 2.6, 1.3, BOIS_C, { x: xm, y: 1.3, z: zp + sgn * 0.66, nuance: 0.03 });
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) a.boule(0.045, OR, { x: xm + 0.07, y: 0.6 + i * 0.8, z: zp + sgn * (0.3 + j * 0.6), trait: false }, 0);
        const q = F(up + sgn * 1.65, 0, 2.2); monde.cercle(q.x, q.z, 0.3, -1, 3);
      }
      a.boite(0.3, 0.3, 3.2, BOIS, { x: xm, y: 2.75, z: zp });
      // le mur blanc le long de la rue (son pied de planches, son chaperon de tuiles), de part et d'autre de la porte ; son retour au nord
      const mur = (xa, za, xb, zb) => {
        const l = Math.hypot(xb - xa, zb - za), ry = Math.atan2(-(zb - za), xb - xa), x = (xa + xb) / 2, z = (za + zb) / 2;
        a.boite(l, 1.9, 0.26, PLATRE, { x, y: 0.95, z, ry, nuance: 0.02 }).boite(l + 0.02, 0.75, 0.3, BOIS_C, { x, y: 0.4, z, ry, nuance: 0.03 });
        a.pignon(l + 0.1, 0.28, 0.66, TUILE, { x, y: 1.9, z, ry, nuance: 0.03 });
      };
      mur(xm, -13, xm, zp - 1.6); mur(xm, zp + 1.6, xm, 14.5); mur(10, -12.87, xm, -12.87);
      // (par-dessus le mur, deux pins du jardin)
      a.pinNuages(18.6, 9.4, 9, 1, { y: 0 }).pinNuages(15.5, -12.1, 7, -1, { y: 0 });
    }

    // ---------------- le cœur : le toit bas des salles des bains, ses deux lanterneaux d'où sort la vapeur (湯気抜き)
    {
      const [x0, x1, z0, z1] = H_COEUR, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, yc = 5.0;
      a.boite(x1 - x0, 0.6, z1 - z0, PLATRE, { x: cx, y: yc - 0.3, z: cz, nuance: 0.02 });
      a.toitJapon(x1 - x0 + 0.4, z1 - z0 + 0.4, 1.3, 0, { x: cx, y: yc + 0.2, z: cz, retrait: 3.0, tuile: TUILE, tuile2: TUILE, bord: TUILE_B, rangs: 20, releve: 0.05, epaisseur: 0.08, murs: { l: (x1 - x0) / 2, p: (z1 - z0) / 2, y: -0.2, c: PLATRE } });
      for (const dx of [-6, 5]) {
        a.boite(2.8, 0.9, 1.5, BOIS, { x: cx + dx, y: yc + 1.9, z: cz, nuance: 0.03 });
        for (let i = 0; i < 3; i++) a.boite(2.9, 0.07, 1.6, BOIS_C, { x: cx + dx, y: yc + 1.65 + i * 0.25, z: cz, trait: false });
        a.pignon(3.3, 0.6, 2.2, TUILE, { x: cx + dx, y: yc + 2.35, z: cz, nuance: 0.03 });
        if (DX) { nappe(cx + dx, cz, yc + 2.0, 7.5, 5.0, 0.95); nappe(cx + dx - 1.4, cz + 0.6, yc + 4.0, 10.0, 7.5, 0.7); }
        vapeurs.push({ x: cx + dx, z: cz, y: yc + 2.6, n: 7, haut: 4.2, large: 0.5, taille: 1.3, opacite: DX ? 0 : 0.35 });
      }
    }

    // ---------------- autour : la grille de fonte aux hérons blancs (au nord et à l'ouest de la grande aile), la pierre 玉の石
    grilleHerons(k, 10, -15.4, -18.4, -15.4);
    grilleHerons(k, -18.4, -15.4, -18.4, -3.5);
    {
      // 玉の石 : la pierre ronde sur son socle, dans son enclos de piquets de bois ; sa planche à gauche, son image à droite ;
      // au-dessus, dans le mur blanc, la fenêtre ovale à croisillons
      const x = 0.75, z = -14.25;
      a.boite(1.5, 0.3, 1.1, GRANIT_F, { x, y: 0.15, z }).boite(1.1, 0.22, 0.8, GRANIT, { x, y: 0.41, z });
      if (DX) a.piece(new THREE.SphereGeometry(0.52, 16, 10), '#8f8a80', { x, y: 0.95, z, sy: 0.92, arrondi: 0.001, volume: [x, 0.95, z, 0.6], parSommet: (px, py, pz) => ['#7f7a6f', '#a9a598', bruitDoux(px * 4 + py * 3, pz * 4, 1.3)] }); else a.rocher(x, 0.95, z, 0.52, '#8f8a80', { sy: 0.92 });
      for (let i = 0; i <= 8; i++) a.boite(0.05, 0.62, 0.05, BOIS_CLAIR, { x: x - 0.9 + i * 0.225, y: 0.31, z: z - 0.72, trait: false });
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) a.boite(0.05, 0.62, 0.05, BOIS_CLAIR, { x: x + sx * 0.9, y: 0.31, z: z - 0.72 + i * 0.24, trait: false });
      a.boite(1.86, 0.05, 0.06, BOIS_CLAIR, { x, y: 0.5, z: z - 0.72 });
      for (const [dx, t, c] of [[-1.65, '玉の石', '#e8dcc0'], [1.65, '', '#d8e2e0']]) {
        a.boite(0.07, 1.25, 0.07, BOIS, { x: x + dx, y: 0.62, z: z - 0.5 }).boite(0.8, 0.56, 0.05, c, { x: x + dx, y: 1.3, z: z - 0.52, nuance: 0.02 });
        if (t) ecrire(t, x + dx, 1.3, z - 0.56, PI, 0.7, 0.26, { fond: c });
      }
      a.piece(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), '#3a2c22', { x, y: 2.35, z: -13.02, rx: PI / 2, sx: 1.5, trait: false });
      for (let i = -2; i <= 2; i++) a.boite(0.035, 0.74 - Math.abs(i) * 0.08, 0.03, BLANC, { x: x + i * 0.2, y: 2.35, z: -13.07, trait: false });
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LA GALERIE MARCHANDE (道後商店街, « 道後ハイカラ通り ») : couverte, en L
  // Ses boutiques (pas de vrais noms de marque : l'enseigne dit ce qu'on y vend) : les lots de chaque rang, du nord au sud ou de l'ouest à l'est.
  // Ce qu'on vend à Dōgo : les Botchan dango, la tarte roulée (タルト), les mikan, les serviettes d'Imabari, le tissu kasuri et les poupées
  // hime-daruma, la vannerie de bambou, la porcelaine de Tobe.
  const RANGS = {
    // (le rang de l'ouest de la branche nord-sud : sa face à l'est ; celui de l'est : sa face à l'ouest ; le rang du nord de la branche
    // est-ouest : sa face au sud ; celui du sud : sa face au nord) ; poteau : où se tient le poteau de la galerie, à la limite de deux lots
    o: { vers: 'e', flancs: ['n', 's'], lot: (a0, a1) => [-101, -93.25, a0, a1], poteau: (t) => [-93.23, t], de: 5.3, a: 74.7, lots: ['tarte', 'ryokan', 'dango', 'rideau', 'serviettes', 'gacha', 'mikan', 'accueil'] },
    e: { vers: 'o', flancs: [null, 's'], lot: (a0, a1) => [-86.75, -79, a0, a1], poteau: (t) => [-86.77, t], de: 13.3, a: 74.7, lots: ['tobe', 'souvenirs', 'rideau', 'kasuri', 'ryokan', 'bambou', 'glaces'] },
    n: { vers: 's', flancs: ['o', 'e'], lot: (a0, a1) => [a0, a1, -9, -1.25], poteau: (t) => [t, -1.23], de: -93.6, a: -36.3, lots: ['rideau', 'serviettes2', 'casiers', 'tarte2', 'ryokan', 'tobe2', 'jus'] },
    s: { vers: 'n', flancs: ['o', 'e'], lot: (a0, a1) => [a0, a1, 5.25, 13], poteau: (t) => [t, 5.23], de: -86.75, a: -36.3, lots: ['kasuri2', 'rideau', 'bambou2', 'gacha', 'ryokan', 'the'] },
  };
  const tenanciers = [];   // ceux qui tiennent boutique : { id, sorte, x, z, cap }
  let DANGO = null;        // la boutique de dango, où l'on entre
  const Y_GAL = 6.3, ACIER = '#f1eee4';
  {
    for (const [nomRang, R] of Object.entries(RANGS)) {
      const n = R.lots.length, pas = (R.a - R.de) / n;
      R.lots.forEach((sorte, i) => {
        const lot = R.lot(R.de + i * pas, R.de + (i + 1) * pas), a = morceau((lot[0] + lot[1]) / 2, (lot[2] + lot[3]) / 2), graine = nomRang.charCodeAt(0) * 7 + i * 13;
        const flancs = [i === 0 && R.flancs[0], i === n - 1 && R.flancs[1]].filter(Boolean);
        const b = boutique({ ...o, a, ecrire }, lot, R.vers, sorte, graine, { flancs, porte: sorte === 'dango' ? [-2, 2] : null });
        if (b.tenancier) tenanciers.push({ id: sorte, sorte: sorte.replace(/\d$/, ''), ...b.tenancier });
        if (sorte === 'dango') DANGO = { lot, ...b };
        else {
          monde.bloc(lot[0], lot[1], lot[2], lot[3], -1, b.h + 3);
          // (une devanture fermée a de l'épaisseur : le rideau, les casiers, la lanterne et le pot du ryokan ; on s'arrête juste devant)
          const base = sorte.replace(/\d$/, '');
          if (base === 'rideau' || base === 'casiers' || base === 'ryokan') {
            const G = faceDe(lot, R.vers), p0 = G(-G.l / 2 + 0.5, 0, 0), p1 = G(G.l / 2 - 0.5, 0, 0);
            monde.mur(p0.x, p0.z, p1.x, p1.z, base === 'ryokan' ? 0.5 : 0.34);
          }
        }
        if (b.lampe) lumieres.push({ ...b.lampe, halo: 0.2, sol: 0, r: 3.4, c: '#ffe2b0', jour: true });
        occupe.push(lot);
      });
      // (les poteaux de la galerie : un à chaque limite de lot, à demi pris dans les murs mitoyens)
      for (let i = 0; i <= n; i++) { const [x, z] = R.poteau(R.de + i * pas); morceau(x, z).cylindre(0.1, 0.12, Y_GAL, 8, ACIER, { x, y: Y_GAL / 2, z }).boite(0.3, 0.16, 0.3, '#8f8a80', { x, y: 0.08, z }); }
    }
    // ---------------- le toit de la galerie : une voûte claire sur ses arceaux blancs, ses bannières et ses lampes
    const a = atelier(), VOUTE = '#e4edf0', FLECHE = 0.95, arc = (px) => FLECHE * Math.cos((px / 3.4) * (PI / 2));
    const voute = (lg, x, z, ry) => {
      const plier = (px, py, pz) => [px, py + arc(px), pz], c = Math.cos(ry), s = Math.sin(ry);
      // (la voûte finit 2 cm avant les bouts, les arceaux et les longerons 1 cm : leurs bouts étaient tous dans le même plan, et dans celui des murs)
      a.piece(new THREE.BoxGeometry(6.8, 0.07, lg - 0.04, 10, 1, 1), VOUTE, { x, y: Y_GAL, z, ry, deformer: plier, trait: false, nuance: 0.02 });
      const n = Math.round(lg / 4.4);
      for (let i = 0; i <= n; i++) {
        const t = -lg / 2 + 0.08 + (i * (lg - 0.16)) / n, px = x + t * s, pz = z + t * c;
        a.piece(new THREE.BoxGeometry(6.9, 0.14, 0.14, 10, 1, 1), ACIER, { x: px, y: Y_GAL - 0.05, z: pz, ry, deformer: plier, trait: false });
        if (i % 2 === 0 || i === n) continue;
        // (pendues à l'arceau : une bannière à la boule de l'eau chaude 湯玉 ; deux lampes rondes au bout de leur tige)
        const cb = ['#b8322a', '#2f5a8a', '#3a7a5a'][((i - 1) / 2) % 3], yb = Y_GAL + arc(0.45) - 0.12 - 0.62;
        a.boite(0.9, 1.25, 0.03, cb, { x: px, y: yb, z: pz, ry, trait: false, nuance: 0.02 });
        for (const f of [-1, 1]) yudama({ ...o, a }, { x: px + f * 0.03 * s, y: yb - 0.1, z: pz + f * 0.03 * c, ry: ry + (f < 0 ? PI : 0), ordre: 'YXZ' }, 0.2, BLANC);
        for (const g of [-1, 1]) {
          const lx = px + g * 1.9 * c, lz = pz - g * 1.9 * s, yh = Y_GAL + arc(1.9) - 0.12;
          a.cylindre(0.014, 0.014, 0.42, 5, ACIER, { x: lx, y: yh - 0.2, z: lz, trait: false }).boule(0.19, '#fff3d6', { x: lx, y: yh - 0.56, z: lz, sorte: 'lampe', trait: false }, 1);
        }
        lumieres.push({ x: px, y: Y_GAL - 0.3, z: pz, halo: 0, sol: 0, r: 7, c: '#ffe9c4', jour: true });
      }
      // (les deux longerons, au pied de la voûte, sur les poteaux)
      for (const g of [-1, 1]) a.boite(0.16, 0.2, lg - 0.03, ACIER, { x: x + g * 3.16 * c, y: Y_GAL - 0.02, z: z - g * 3.16 * s, ry, trait: false });
    };
    voute(70.2, -90, 40.3, 0);          // la branche nord-sud (z 5,2 à 75,4)
    voute(57.6, -64.8, 2, PI / 2);      // la branche est-ouest (x −93,6 à −36)
    // (là où la branche nord-sud bute contre l'autre : un tympan ferme l'arc)
    a.piece(new THREE.BoxGeometry(6.8, 1, 0.06, 10, 1, 1), VOUTE, { x: -90, y: Y_GAL, z: 5.3, deformer: (px, py, pz) => [px, (py + 0.5) * Math.max(0.02, arc(px)), pz], trait: false });
    monde.toit(-93.25, -86.75, 5.25, 75.4, Y_GAL, Y_GAL + 1.6);
    monde.toit(-93.6, -36, -1.25, 5.25, Y_GAL, Y_GAL + 1.6);
    // les trois bouches : une poutre, son panneau des deux côtés
    const bouche = (x, z, ry, texte) => {
      const R = repere(x, z, ry);
      a.boite(6.5, 0.9, 0.16, '#3d4a43', R(0, 5.3, 0)).boite(6.56, 0.1, 0.22, OR, R(0, 5.8, 0, { trait: false })).boite(6.56, 0.1, 0.22, OR, R(0, 4.8, 0, { trait: false }));
      for (const f of [1, -1]) { const q = R(0, 5.3, f * 0.1); ecrire(texte, q.x, q.y, q.z, ry + (f < 0 ? PI : 0), 5.6, 0.62, { fond: '#3d4a43', encre: '#f6e9c8' }); }
    };
    bouche(-90, 75.2, 0, '道後ハイカラ通り');
    bouche(-36.2, 2, PI / 2, '道後ハイカラ通り');
    bouche(-93.4, 2, PI / 2, '道後商店街');
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ---------------- la boutique de dango, où l'on entre : son comptoir vitré, ses bancs au feutre rouge, la bouilloire
  {
    const [x0, x1, z0, z1] = DANGO.lot, a = atelier(), zi0 = z0 + 0.3, zi1 = z1 - 0.3, xf = x0 + 0.5, xd = x1 - 0.2;
    monde.toit(x0, x1, z0, z1, 2.9, DANGO.h + 3);
    monde.bloc(x0, xf, z0, z1, -1, 4); monde.bloc(x0, x1, z0, zi0, -1, 4); monde.bloc(x0, x1, zi1, z1, -1, 4);
    // (ce qui arrête : les deux bouts du mur de devant, de part et d'autre de la porte)
    monde.mur(x1 - 0.1, z0, x1 - 0.1, DANGO_PORTE[0], 0.22); monde.mur(x1 - 0.1, DANGO_PORTE[1], x1 - 0.1, z1, 0.22);
    // le sol de terre battue, le lambris des murs
    a.boite(xd - xf, 0.07, zi1 - zi0, '#a39a88', { x: (xf + xd) / 2, y: 0.015, z: (zi0 + zi1) / 2, nuance: 0.03 });
    for (const [zz, s] of [[zi0, 1], [zi1, -1]]) a.boite(xd - xf, 1.0, 0.06, BOIS_C, { x: (xf + xd) / 2, y: 0.5, z: zz + s * 0.03, nuance: 0.03 }).boite(xd - xf, 0.1, 0.08, BOIS, { x: (xf + xd) / 2, y: 1.05, z: zz + s * 0.04 });
    a.boite(0.06, 1.0, zi1 - zi0, BOIS_C, { x: xf + 0.03, y: 0.5, z: (zi0 + zi1) / 2, nuance: 0.03 });
    // le comptoir vitré au fond (les dango en rang sur leurs plateaux), la marchande derrière ; au mur, l'affiche des trois couleurs
    const xc = xf + 1.3, zc = (zi0 + zi1) / 2;
    a.boite(0.7, 0.5, 3.6, BOIS_CLAIR, { x: xc, y: 0.25, z: zc, nuance: 0.03 }).boite(0.66, 0.22, 3.56, '#cfe0e4', { x: xc, y: 0.61, z: zc, trait: false }).boite(0.74, 0.05, 3.64, BOIS, { x: xc, y: 0.745, z: zc });
    for (let i = 0; i < 6; i++) {
      const zz = zc - 1.45 + i * 0.58;
      if (Math.abs(zz - zc) < 0.4) continue;
      a.boite(0.5, 0.02, 0.34, '#2f2c30', { x: xc, y: 0.78, z: zz, trait: false });
      for (const d of [-0.09, 0.09]) brochette({ ...o, a }, xc, 0.79, zz + d, 0.045, 0);
    }
    a.boite(0.05, 0.9, 1.7, '#f1e7cf', { x: xf + 0.09, y: 2.0, z: zc, nuance: 0.02 });
    for (const [dz, c] of [[-0.48, '#7fae4a'], [0, '#f0d878'], [0.48, '#8a5a3c']]) a.piece(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 14), c, { x: xf + 0.125, y: 2.05, z: zc + dz, rz: PI / 2, trait: false });
    a.boite(0.012, 0.03, 1.5, '#d9c8a0', { x: xf + 0.122, y: 2.05, z: zc, trait: false });
    // (le haut des murs, qui était nu : une poutre tout autour ; d'un côté les planchettes du menu, de l'autre une étagère de boîtes à thé,
    // de théières et de bols)
    for (const [zz, s] of [[zi0, 1], [zi1, -1]]) a.boite(xd - xf - 0.012, 0.12, 0.07, BOIS, { x: (xf + xd) / 2, y: 2.56, z: zz + s * 0.035 });
    a.boite(0.07, 0.12, zi1 - zi0 - 0.16, BOIS, { x: xf + 0.035, y: 2.56, z: zc });
    ['坊っちゃん団子', 'お抹茶', 'みかんジュース'].forEach((t, i) => {
      const x = xf + 2.0 + i * 1.3;
      a.boite(1.1, 0.3, 0.03, BOIS_CLAIR, { x, y: 2.08, z: zi0 + 0.015 }).boite(0.02, 0.2, 0.012, BOIS, { x, y: 2.33, z: zi0 + 0.012, trait: false });
      ecrire(t, x, 2.08, zi0 + 0.036, 0, 0.98, 0.22, { fond: '#ead9b0' });
    });
    {
      const ze = zi1 - 0.13;
      a.boite(2.6, 0.04, 0.24, BOIS_CLAIR, { x: xf + 3.2, y: 1.72, z: ze });
      for (const dx of [-1.1, 1.1]) a.boite(0.04, 0.2, 0.2, BOIS, { x: xf + 3.2 + dx, y: 1.6, z: ze + 0.01 });
      for (let i = 0; i < 4; i++) a.cylindre(0.075, 0.075, 0.2, 10, ['#4a6a3a', '#8a2f2a', '#2f2c30', '#4a6a3a'][i], { x: xf + 2.15 + i * 0.26, y: 1.84, z: ze }).cylindre(0.078, 0.078, 0.03, 10, '#c9a84a', { x: xf + 2.15 + i * 0.26, y: 1.955, z: ze, trait: false });
      for (let i = 0; i < 2; i++) a.boule(0.1, i ? '#3a3a40' : '#7a4a2e', { x: xf + 3.45 + i * 0.36, y: 1.83, z: ze, sy: 0.8 }, 1).cylindre(0.012, 0.018, 0.12, 5, i ? '#3a3a40' : '#7a4a2e', { x: xf + 3.45 + i * 0.36 + 0.12, y: 1.86, z: ze, rz: -1.0 });
      for (let i = 0; i < 3; i++) a.cylindre(0.05, 0.035, 0.07, 8, '#f1ece0', { x: xf + 4.1 + i * 0.14, y: 1.775, z: ze });
    }
    // les deux bancs (床几) au feutre rouge, le long des murs ; entre eux, le brasero et sa bouilloire
    for (const [zz, cap] of [[zi0 + 0.6, 0], [zi1 - 0.6, PI]]) {
      const xb = x1 - 2.6;
      a.boite(2.6, 0.08, 0.7, BOIS_CLAIR, { x: xb, y: 0.42, z: zz }).boite(2.5, 0.03, 0.62, '#c8322a', { x: xb, y: 0.475, z: zz, trait: false, nuance: 0.02 });
      for (const dx of [-1.1, 1.1]) a.boite(0.08, 0.4, 0.6, BOIS_CLAIR, { x: xb + dx, y: 0.2, z: zz });
      bancs.push({ de: [xb - 1.1, zz], a: [xb + 1.1, zz], y: 0.49, cap, vue: cap ? PI + 0.5 : PI - 0.5, dango: true });
      murRect(xb, zz, 1.3, 0.35, 0.2);
    }
    a.cylindre(0.3, 0.24, 0.42, 10, '#5a5048', { x: x1 - 2.6, y: 0.21, z: zc }).cylindre(0.14, 0.16, 0.16, 8, '#2f2c30', { x: x1 - 2.6, y: 0.5, z: zc });
    monde.cercle(x1 - 2.6, zc, 0.5);
    vapeurs.push({ x: x1 - 2.6, z: zc, y: 0.65, n: 4, haut: 1.0, large: 0.12, taille: 0.3, opacite: 0.45 });
    a.cylindre(0.012, 0.012, 0.3, 5, NOIR, { x: x1 - 3.4, y: 2.75, z: zc, trait: false }).chochin(x1 - 3.4, 2.22, zc, 6, '#f4e6c8', { haut: 2.7 });
    lumieres.push({ x: x1 - 3.4, y: 2.3, z: zc, halo: 0.25, sol: 0, r: 4.4, c: '#ffd9a0', jour: true });
    poser(a.fin(), 0, 0, { y: 0 });
    DANGO.marchande = { x: xf + 0.55, z: zc, cap: PI / 2 };
    DANGO.devant = { x: xc + 1.0, z: zc };
  }

  // ================================================================ LA GARE (道後温泉駅) ET LA PLACE HŌJŌEN (放生園)
  // La gare : rebâtie en 1986 d'après celle de 1911, à l'occidentale : deux niveaux, des planches crème, des cadres et des pilastres vert
  // olive sombre, un pignon à fronton percé d'une fenêtre ronde, une crête de fer sur le toit.
  const OLIVE = '#47553a', CREME = '#efe6cc', ARDOISE = '#565b66', ARDOISE2 = '#60656f', ARDOISE_B = '#3f434b';
  {
    const a = atelier(), G = [GARE[0], GARE[1] - 0.3, GARE[2] + 0.3, GARE[3]], F = faceDe(G, 'n'), Fe = faceDe(G, 'e'), l = F.l, H1 = 4.0, H = 7.7;
    const cx = (G[0] + G[1]) / 2, cz = (G[2] + G[3]) / 2;
    a.boite(l, H, G[3] - G[2], CREME, { x: cx, y: H / 2, z: cz, nuance: 0.02 });
    monde.bloc(G[0], G[1], G[2], G[3], -1, H + 6); occupe.push(GARE);
    for (const [Fx, n] of [[F, 5], [Fe, 5]]) {
      const lf = Fx.l, B = (w, ht, pf, c, u, y, e, q) => a.boite(w, ht, pf, c, Fx(u, y, e, q));
      B(lf + 0.1, 0.5, 0.12, GRANIT_F, 0, 0.25, 0.03);
      // (les planches : un trait sombre tous les 28 cm ; les pilastres, le bandeau entre les deux niveaux, la corniche)
      for (let y = 0.78; y < H - 0.3; y += 0.28) B(lf, 0.018, 0.02, '#d2c7a8', 0, y, 0.012, { trait: false });
      for (let i = 0; i <= n; i++) B(0.34, H - 0.5, 0.1, OLIVE, -lf / 2 + 0.17 + (i * (lf - 0.34)) / n, 0.5 + (H - 0.5) / 2, 0.04);
      B(lf + 0.1, 0.3, 0.16, OLIVE, 0, H1, 0.06); B(lf + 0.2, 0.34, 0.24, OLIVE, 0, H - 0.17, 0.09);
      for (let i = 0; i < n; i++) {
        const u = -lf / 2 + 0.17 + ((i + 0.5) * (lf - 0.34)) / n, entree = Fx === F && i === 2;
        for (const [y, hf] of [[2.2, 2.3], [5.75, 2.0]]) {
          if (entree && y < 3) continue;
          B(1.5, hf, 0.1, OLIVE, u, y, 0.03); B(1.3, hf - 0.2, 0.06, P.vitreVille, u, y, 0.065, { trait: false, sorte: 'lumiere' });
          B(0.05, hf - 0.22, 0.03, BLANC, u, y, 0.1, { trait: false }); B(1.28, 0.05, 0.03, BLANC, u, y, 0.1, { trait: false }); B(1.7, 0.1, 0.16, OLIVE, u, y - hf / 2 - 0.03, 0.06);
        }
      }
    }
    // l'entrée : l'ouverture sombre, ses deux portes vitrées, sa marquise sur deux colonnes de fonte, le nom de la gare
    {
      const B = (w, ht, pf, c, u, y, e, q) => a.boite(w, ht, pf, c, F(u, y, e, q));
      B(2.9, 2.9, 0.08, '#2a2c30', 0, 1.45, 0.03, { trait: false }); B(3.2, 0.2, 0.16, OLIVE, 0, 3.0, 0.06);
      for (const s of [-1, 1]) { B(0.16, 3.0, 0.16, OLIVE, s * 1.53, 1.5, 0.06); B(1.1, 2.5, 0.05, P.vitreVille, s * 0.72, 1.3, 0.08, { trait: false, sorte: 'lumiere' }); B(1.2, 0.08, 0.07, OLIVE, s * 0.72, 2.58, 0.09, { trait: false }); B(0.08, 2.6, 0.07, OLIVE, s * 0.14, 1.3, 0.09, { trait: false }); }
      B(6.4, 0.16, 2.3, OLIVE, 0, 3.42, 1.15); B(6.5, 0.1, 2.4, ARDOISE_B, 0, 3.55, 1.15);
      for (const s of [-1, 1]) { const q = F(s * 2.9, 0, 2.05); a.cylindre(0.08, 0.1, 3.34, 8, OLIVE, { x: q.x, y: 1.67, z: q.z }).cylindre(0.16, 0.18, 0.2, 8, OLIVE, { x: q.x, y: 0.1, z: q.z }); monde.cercle(q.x, q.z, 0.3); }
      const qs = F(0, 3.95, 2.3); a.boite(4.6, 0.7, 0.1, '#2f3a2c', qs); ecrire('道後温泉駅', qs.x, qs.y, qs.z - 0.07, PI, 4.2, 0.54, { fond: '#2f3a2c', encre: '#f1e3b6' });
    }
    // le toit d'ardoise à quatre pans, sa crête de fer ; devant, le pignon à fronton et sa fenêtre ronde
    a.toitJapon(l + 1.2, G[3] - G[2] + 1.2, 3.3, 0.5, { x: cx, y: H + 0.3, z: cz, tuile: ARDOISE, tuile2: ARDOISE2, bord: ARDOISE_B, rangs: 14, releve: 0, creux: 1, epaisseur: 0.08, murs: { l: l / 2, p: (G[3] - G[2]) / 2, y: -0.3, c: CREME } });
    {
      const lt = (l + 1.2) * 0.25, pt = (G[3] - G[2] + 1.2) * 0.25, yt = H + 3.62;
      for (const s of [-1, 1]) { a.boite(2 * lt, 0.05, 0.05, FONTE, { x: cx, y: yt + 0.42, z: cz + s * pt, trait: false }).boite(0.05, 0.05, 2 * pt, FONTE, { x: cx + s * lt, y: yt + 0.42, z: cz, trait: false }); }
      for (let i = 0; i <= 16; i++) for (const s of [-1, 1]) {
        a.boite(0.035, 0.5, 0.035, FONTE, { x: cx - lt + (i * 2 * lt) / 16, y: yt + 0.2, z: cz + s * pt, trait: false });
        a.boite(0.035, 0.5, 0.035, FONTE, { x: cx + s * lt, y: yt + 0.2, z: cz - pt + (i * 2 * pt) / 16, trait: false });
      }
      const B = (w, ht, pf, c, u, y, e, q) => a.boite(w, ht, pf, c, F(u, y, e, q));
      B(4.6, 1.5, 1.6, CREME, 0, H + 0.75, -0.8, { nuance: 0.02 });
      a.pignon(1.9, 1.5, 5.2, ARDOISE, { ...F(0, H + 1.5, -0.6), ry: PI / 2 }); a.pignon(0.14, 1.3, 4.5, CREME, { ...F(0, H + 1.5, 0.12), ry: PI / 2 });
      for (const s of [-1, 1]) B(0.3, 1.5, 0.12, OLIVE, s * 2.16, H + 0.75, 0.05);
      B(4.9, 0.2, 0.2, OLIVE, 0, H + 1.5, 0.16);
      a.cylindre(0.62, 0.62, 0.1, 18, OLIVE, F(0, H + 0.78, 0.13, { rx: PI / 2 })).cylindre(0.5, 0.5, 0.06, 18, P.vitreVille, F(0, H + 0.78, 0.17, { rx: PI / 2, trait: false, sorte: 'lumiere' }));
      B(1.0, 0.04, 0.03, BLANC, 0, H + 0.78, 0.205, { trait: false }); B(0.04, 1.0, 0.03, BLANC, 0, H + 0.78, 0.205, { trait: false });
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ---------------- la voie d'exposition, au sud de la place : sa clôture, ses rails, le quai et son abri ; les façades derrière
  const VOIE_Z = 102.7, LOCO = { x: -76, z: VOIE_Z };
  const aVoie = DX ? atelier() : null, aPlace = DX ? atelier() : null; // (le style doux : la voie et la voiture, la place et le socle de l'horloge, un objet chacun ; moins de dessins à chaque image)
  facades([[-103.6, -80, 109.4, 124, 9, 25, 'n'], [-79.5, -58, 109.4, 123, 11.2, 26, 'n'], [-57.5, -38, 109.4, 124, 8.6, 27, 'n']]);
  {
    const a = aVoie || atelier(), k = { ...o, a };
    cloture(k, -104, 100.3, -38.3, 100.3);
    // (les rails et leurs traverses, de la gare au heurtoir ; le heurtoir)
    for (const s of [-1, 1]) a.boite(48, 0.1, 0.07, '#6a6e74', { x: -80, y: 0.1, z: VOIE_Z + s * 0.53, trait: false });
    for (let x = -103.6; x < -56.2; x += 0.62) a.boite(0.2, 0.08, 1.8, '#5a4a3a', { x, y: 0.045, z: VOIE_Z, trait: false, nuance: 0.04 });
    a.boite(0.3, 0.9, 1.9, '#5a4a3a', { x: -55.6, y: 0.45, z: VOIE_Z }).boite(0.12, 0.3, 2.0, '#c8402c', { x: -55.8, y: 0.74, z: VOIE_Z });
    // (le quai : sa bordure, son abri sur poteaux, son banc, le nom de la gare)
    a.boite(53, 0.5, 3.8, '#b9b4a8', { x: -76.5, y: 0.25, z: 106.6, nuance: 0.02 }).boite(52.98, 0.06, 0.3, '#e8d24a', { x: -76.5, y: 0.5, z: 104.95, trait: false });
    for (let x = -100; x <= -54; x += 5.75) a.boite(0.14, 2.9, 0.14, OLIVE, { x, y: 1.95, z: 107.6 }).boite(0.1, 0.1, 2.6, OLIVE, { x, y: 3.3, z: 106.4, rx: -0.12 });
    a.boite(48.5, 0.1, 3.3, ARDOISE, { x: -77, y: 3.42, z: 106.3, rx: -0.12, nuance: 0.03 }).boite(48.54, 0.14, 0.12, ARDOISE_B, { x: -77, y: 3.2, z: 104.68 });
    a.boite(2.2, 0.08, 0.42, BOIS_CLAIR, { x: -90, y: 0.95, z: 107.9 }).boite(0.1, 0.45, 0.4, BOIS_C, { x: -90.9, y: 0.72, z: 107.9 }).boite(0.1, 0.45, 0.4, BOIS_C, { x: -89.1, y: 0.72, z: 107.9 });
    a.boite(2.6, 0.9, 0.08, BLANC, { x: -68, y: 2.1, z: 108.0 }).boite(0.08, 2.1, 0.1, OLIVE, { x: -69.2, y: 1.55, z: 108.0 }).boite(0.08, 2.1, 0.1, OLIVE, { x: -66.8, y: 1.55, z: 108.0 });
    ecrire('道後温泉', -68, 2.2, 107.94, PI, 2.3, 0.5, { fond: '#f6f3ea', encre: '#2f2c30', sous: 'Dōgo Onsen' });
    if (!DX) poser(a.fin(), 0, 0, { y: 0 });
  }
  // ---------------- le train de Botchan (坊っちゃん列車) : la petite locomotive vert sombre et sa voiture « boîte d'allumettes »
  // (la locomotive : 3,9 m × 1,75 m ; elle tourne sur elle-même : au terminus, un vérin la soulève et l'équipage la retourne à la main)
  const loco = (() => {
    const a = atelier(), VERT = '#2f4a3a', VERT2 = '#27402f', LAITON = '#d8a83a', ROUGE = '#b8322a';
    // (le châssis, les deux traverses rouges et leurs tampons)
    a.boite(3.5, 0.24, 1.3, NOIR, { y: 0.62 });
    for (const s of [-1, 1]) { a.boite(0.14, 0.34, 1.7, ROUGE, { x: s * 1.8, y: 0.66 }); for (const t of [-1, 1]) a.cylindre(0.1, 0.1, 0.16, 8, NOIR, { x: s * 1.93, y: 0.7, z: t * 0.52, rz: PI / 2 }); }
    // (les quatre roues, leurs bielles)
    for (const sx of [-0.75, 0.55]) for (const t of [-1, 1]) a.cylindre(0.4, 0.4, 0.1, 14, NOIR, { x: sx, y: 0.42, z: t * 0.56, rx: PI / 2 }).cylindre(0.3, 0.3, 0.12, 12, ROUGE, { x: sx, y: 0.42, z: t * 0.56, rx: PI / 2, trait: false }).cylindre(0.1, 0.1, 0.14, 8, NOIR, { x: sx, y: 0.42, z: t * 0.56, rx: PI / 2, trait: false });
    for (const t of [-1, 1]) a.boite(1.5, 0.07, 0.05, '#9a9da2', { x: -0.1, y: 0.32, z: t * 0.66, trait: false }).boite(0.6, 0.2, 0.24, NOIR, { x: 1.2, y: 0.55, z: t * 0.62 });
    // (la chaudière, la boîte à fumée noire et sa cheminée évasée, le dôme de laiton, la cloche)
    a.cylindre(0.5, 0.5, 2.0, 14, VERT, { x: 0.55, y: 1.3, rz: PI / 2 }).cylindre(0.53, 0.53, 0.42, 14, NOIR, { x: 1.72, y: 1.3, rz: PI / 2 }).cylindre(0.4, 0.4, 0.06, 12, '#3a3c40', { x: 1.95, y: 1.3, rz: PI / 2, trait: false });
    for (const sx of [-0.2, 0.5, 1.2]) a.cylindre(0.512, 0.512, 0.06, 14, LAITON, { x: sx, y: 1.3, rz: PI / 2, trait: false });
    a.cylindre(0.13, 0.15, 0.75, 10, NOIR, { x: 1.72, y: 2.15 }).cylindre(0.24, 0.13, 0.26, 10, NOIR, { x: 1.72, y: 2.62 });
    a.cylindre(0.22, 0.24, 0.3, 10, LAITON, { x: 0.6, y: 1.9 }).boule(0.22, LAITON, { x: 0.6, y: 2.05, sy: 0.7 }, 1).cylindre(0.1, 0.12, 0.2, 8, LAITON, { x: -0.05, y: 1.86 });
    a.boite(1.5, 0.5, 0.3, VERT2, { x: 0.5, y: 0.98, z: 0.6 }).boite(1.5, 0.5, 0.3, VERT2, { x: 0.5, y: 0.98, z: -0.6 });
    a.cylindre(0.12, 0.12, 0.14, 10, LAITON, { x: 2.02, y: 1.95, rz: PI / 2 }).cylindre(0.09, 0.09, 0.15, 8, '#fff3d6', { x: 2.03, y: 1.95, rz: PI / 2, trait: false, sorte: 'lampe' });
    // (l'abri : ses flancs percés, son toit noir bombé, la plaque « 1 »)
    a.boite(1.25, 1.5, 1.7, VERT, { x: -1.05, y: 1.5 }).boite(1.45, 0.1, 1.9, NOIR, { x: -1.05, y: 2.3 }).boite(1.2, 0.08, 1.5, NOIR, { x: -1.05, y: 2.38 });
    for (const t of [-1, 1]) { a.boite(0.7, 0.55, 0.03, '#1f2428', { x: -1.05, y: 1.82, z: t * 0.86, trait: false }); a.boite(0.36, 0.2, 0.03, LAITON, { x: -1.05, y: 1.25, z: t * 0.865, trait: false }); }
    for (const t of [-0.42, 0.42]) a.cylindre(0.17, 0.17, 0.03, 10, '#1f2428', { x: -0.41, y: 1.9, z: t, rz: PI / 2, trait: false });
    const obj = ctx.maillage(a.fin(0, false));
    obj.position.set(LOCO.x, 0, LOCO.z);
    const etat = { cap: 0, v: 0 };
    animes.push({ objet: obj, maj() { obj.rotation.y = etat.cap; return []; } });
    return { obj, etat };
  })();
  monde.bloc(LOCO.x - 2.2, LOCO.x + 2.2, LOCO.z - 2.2, LOCO.z + 2.2, 0, 2.8);
  {
    // (la plaque du vérin sous la locomotive ; la voiture, à l'ouest : ses fenêtres, ses deux plates-formes, son toit)
    const a = aVoie || atelier(), VERT = '#2f4a3a', xv = LOCO.x - 4.6;
    a.cylindre(1.0, 1.0, 0.06, 16, '#6a6e74', { x: LOCO.x, y: 0.09, z: LOCO.z, trait: false });
    a.boite(4.2, 0.2, 1.5, NOIR, { x: xv, y: 0.6, z: VOIE_Z });
    for (const sx of [-1.2, 1.2]) for (const t of [-1, 1]) a.cylindre(0.32, 0.32, 0.1, 12, NOIR, { x: xv + sx, y: 0.34, z: VOIE_Z + t * 0.56, rx: PI / 2 });
    a.boite(3.3, 1.75, 1.8, VERT, { x: xv, y: 1.57, z: VOIE_Z, nuance: 0.02 }).boite(4.3, 0.1, 2.0, '#d9d2c0', { x: xv, y: 2.5, z: VOIE_Z }).boite(3.9, 0.1, 1.5, '#d9d2c0', { x: xv, y: 2.58, z: VOIE_Z });
    for (const t of [-1, 1]) {
      for (let i = 0; i < 4; i++) a.boite(0.6, 0.6, 0.03, '#f1e7cf', { x: xv - 1.2 + i * 0.8, y: 1.85, z: VOIE_Z + t * 0.91, trait: false, sorte: 'lumiere' });
      a.boite(3.3, 0.06, 0.03, '#d8a83a', { x: xv, y: 1.42, z: VOIE_Z + t * 0.915, trait: false });
    }
    for (const s of [-1, 1]) { a.boite(0.05, 0.9, 1.7, NOIR, { x: xv + s * 2.05, y: 1.15, z: VOIE_Z, trait: false }); a.boite(0.4, 1.6, 0.03, '#1f2428', { x: xv + s * 1.655, y: 1.55, z: VOIE_Z, ry: PI / 2, trait: false }); }
    monde.bloc(xv - 2.2, xv + 2.2, VOIE_Z - 1, VOIE_Z + 1, 0, 2.8);
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ---------------- la place Hōjōen : l'horloge à automates, le bain de pieds et sa cuve de pierre, la statue de Shiki, la pierre du héron
  // L'horloge Botchan Karakuri (坊っちゃんカラクリ時計, 1994) : un corps rouge, un toit vert, des cadrans blancs, sur un socle de pierre ;
  // à l'heure, elle monte en musique et montre les personnages de « Botchan ».
  const HORLOGE = { x: -72, z: 85, monte: 0 }, POUSSE = { x: -42.5, z: 88, cap: PI / 2 };
  const horloge = (() => {
    const { x, z } = HORLOGE, ROUGE = '#b8322a', VERT_T = '#4f8a6a', VERT_T2 = '#5a9a78';
    {
      // (ce qui ne bouge pas : le socle à huit pans, la scène du bas et son fût)
      const a = aPlace || atelier();
      a.cylindre(2.3, 2.4, 0.35, 8, GRANIT_F, { x, y: 0.175, z, ry: PI / 8 }).cylindre(1.9, 2.0, 0.6, 8, GRANIT, { x, y: 0.65, z, ry: PI / 8 });
      a.cylindre(0.55, 0.55, 1.7, 10, ROUGE, { x, y: 1.8, z }).cylindre(1.5, 1.5, 0.08, 16, '#2f2c30', { x, y: 0.99, z, trait: false });
      if (!DX) poser(a.fin(), 0, 0, { y: 0 });
      monde.cercle(x, z, 2.55);
    }
    // (le manège du bas : quatre personnages du roman sur leur plateau ; il tourne quand l'horloge est montée)
    const manege = (() => {
      const a = atelier();
      const perso = (ang, robe, bas, coiffe, extra) => {
        const px = Math.sin(ang) * 1.05, pz = Math.cos(ang) * 1.05, R = repere(px, pz, ang);
        a.cylindre(0.1, 0.17, 0.42, 8, bas, R(0, 0.21, 0)).cylindre(0.13, 0.11, 0.3, 8, robe, R(0, 0.55, 0)).boule(0.13, '#f2d2b0', R(0, 0.82, 0), 1);
        a.boule(0.135, coiffe, R(0, 0.86, -0.025, { sy: 0.8 }), 1);
        for (const s of [-1, 1]) a.cylindre(0.035, 0.04, 0.26, 6, robe, R(s * 0.15, 0.55, 0.02, { rz: s * 0.25 }));
        if (extra === 'ombrelle') a.cylindre(0.008, 0.008, 0.5, 4, '#5a4a3a', R(0.2, 0.85, 0.05, { trait: false })).cylindre(0.02, 0.26, 0.1, 10, '#f2c6c6', R(0.2, 1.12, 0.05));
        if (extra === 'casquette') a.cylindre(0.12, 0.13, 0.05, 8, coiffe, R(0, 0.95, 0)).boite(0.16, 0.015, 0.1, coiffe, R(0, 0.93, 0.13));
        if (extra === 'canne') a.cylindre(0.01, 0.01, 0.6, 4, '#3a2c22', R(0.2, 0.3, 0.08, { trait: false }));
      };
      perso(0, '#2c3e66', '#4a4a56', '#2f2c30', 'casquette');     // le jeune professeur venu de Tokyo
      perso(PI / 2, '#f0a8b8', '#c86a8a', '#2f2c30', 'ombrelle');  // la « Madone »
      perso(PI, ROUGE, '#3a3a44', '#2f2c30', 'canne');             // le sous-directeur à la chemise rouge
      perso(-PI / 2, '#8a8a7a', '#6a6a5a', '#d9d9d6', null);       // la vieille servante
      const obj = ctx.maillage(a.fin(0, false));
      obj.position.set(x, 1.03, z);
      return obj;
    })();
    // (ce qui monte : le corps rouge et ses quatre cadrans, le toit vert, la tourelle et son héron)
    const corps = (() => {
      const a = atelier(), k = { ...o, a };
      a.boite(2.5, 2.3, 2.5, ROUGE, { y: 1.15, nuance: 0.02 });
      for (const [ry, sx, sz] of [[0, 0, 1], [PI / 2, 1, 0], [PI, 0, -1], [-PI / 2, -1, 0]]) {
        a.cylindre(0.82, 0.82, 0.06, 20, OR, { x: sx * 1.25, y: 1.3, z: sz * 1.25, rx: PI / 2, ry, ordre: 'YXZ' }).cylindre(0.72, 0.72, 0.07, 20, BLANC, { x: sx * 1.26, y: 1.3, z: sz * 1.26, rx: PI / 2, ry, ordre: 'YXZ', trait: false });
        const R = repere(sx * 1.312, sz * 1.312, ry);
        a.boite(0.05, 0.44, 0.012, NOIR, R(-0.13, 1.45, 0, { rz: 0.62, trait: false })).boite(0.04, 0.6, 0.012, NOIR, R(0.2, 1.42, 0, { rz: -1.05, trait: false })).cylindre(0.05, 0.05, 0.02, 8, NOIR, R(0, 1.3, 0, { rx: PI / 2, trait: false }));
        for (let i = 0; i < 12; i++) a.boite(0.03, 0.1, 0.01, NOIR, R(Math.sin(i * PI / 6) * 0.62, 1.3 + Math.cos(i * PI / 6) * 0.62, 0, { rz: -i * PI / 6, trait: false }));
        for (const s of [-1, 1]) a.boite(0.14, 2.3, 0.1, OR, R(s * 1.18, 1.15, -0.03, { trait: false }));
        a.boite(2.5, 0.12, 0.1, OR, R(0, 0.1, -0.03, { trait: false })).boite(2.5, 0.12, 0.1, OR, R(0, 2.2, -0.03, { trait: false }));
      }
      a.toitJapon(3.7, 3.7, 1.25, 0.34, { y: 2.3 + 0.3, tuile: VERT_T, tuile2: VERT_T2, bord: '#3f6a54', rangs: 9, releve: 0.3, epaisseur: 0.08, murs: { l: 1.25, p: 1.25, y: -0.3, c: ROUGE } });
      a.boite(1.0, 0.9, 1.0, ROUGE, { y: 4.2 }).boite(1.16, 0.1, 1.16, OR, { y: 3.8, trait: false });
      for (const [sx, sz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) a.boite(sx ? 0.03 : 0.62, 0.5, sz ? 0.03 : 0.62, BLANC, { x: sx * 0.505, y: 4.22, z: sz * 0.505, trait: false, sorte: 'lumiere' });
      a.toitJapon(1.9, 1.9, 0.8, 0.12, { y: 4.65 + 0.2, tuile: VERT_T, tuile2: VERT_T2, bord: '#3f6a54', rangs: 6, releve: 0.3, epaisseur: 0.06, murs: { l: 0.5, p: 0.5, y: -0.2, c: ROUGE } });
      a.cylindre(0.04, 0.07, 0.34, 6, OR, { y: 5.8 });
      heron(k, 0, 5.95, 0, 0.75, 0, true);
      const obj = ctx.maillage(a.fin(0, false));
      obj.position.set(x, 1.03, z);
      return obj;
    })();
    const BAS = 1.03, HAUT = 1.03 + 1.62;
    animes.push({ objet: corps, maj(dt, temps) { corps.position.y = BAS + (HAUT - BAS) * lisse(0, 1, HORLOGE.monte); return []; } });
    animes.push({ objet: manege, maj(dt, temps) { if (HORLOGE.monte > 0.02) manege.rotation.y += dt * 0.7 * HORLOGE.monte; return []; } });
    lumieres.push({ x, y: 2.4, z: z - 1.7, halo: 0, sol: 0, r: 5, c: '#ffe2b0' });
    return { corps, manege };
  })();

  {
    const a = aPlace || atelier(), k = { ...o, a };
    // ---- le bain de pieds (足湯) : la cuve de pierre 湯釜 qui a servi à la Honkan de 1891 à 1954, au milieu de son bassin ; deux bancs, un toit
    const X = -58.5, Z = 86.5;
    if (DX) bainDePieds(a, X, Z);
    else {
    a.boite(4.9, 0.42, 0.16, GRANIT_F, { x: X, y: 0.21, z: Z - 1.55, nuance: 0.04 }).boite(4.9, 0.42, 0.16, GRANIT_F, { x: X, y: 0.21, z: Z + 1.55, nuance: 0.04 });
    a.boite(0.16, 0.424, 2.94, GRANIT_F, { x: X - 2.37, y: 0.212, z: Z, nuance: 0.04 }).boite(0.16, 0.424, 2.94, GRANIT_F, { x: X + 2.37, y: 0.212, z: Z, nuance: 0.04 });
    a.boite(4.58, 0.06, 2.94, PIERRE_F, { x: X, y: 0.08, z: Z }).boite(4.58, 0.04, 2.94, '#7cc0c8', { x: X, y: 0.3, z: Z, trait: false });
    // (la cuve : un fût de pierre sculpté, sa couronne, sa boule 宝珠 ; l'eau en sort)
    a.cylindre(0.5, 0.58, 0.9, 12, PIERRE, { x: X, y: 0.6, z: Z, nuance: 0.04 }).cylindre(0.62, 0.52, 0.2, 12, PIERRE_F, { x: X, y: 1.14, z: Z }).cylindre(0.4, 0.5, 0.3, 12, PIERRE, { x: X, y: 1.38, z: Z }).boule(0.26, PIERRE, { x: X, y: 1.7, z: Z, sy: 1.15 }, 1);
    for (let i = 0; i < 4; i++) a.cylindre(0.035, 0.035, 0.2, 6, PIERRE_F, { x: X + Math.cos(i * PI / 2 + 0.4) * 0.56, y: 0.92, z: Z + Math.sin(i * PI / 2 + 0.4) * 0.56, rz: PI / 2, ry: -(i * PI / 2 + 0.4), ordre: 'YXZ', trait: false });
    vapeurs.push({ x: X, z: Z, y: 0.4, n: 6, haut: 1.6, large: 1.6, taille: 0.7, opacite: 0.32 });
    }
    for (const [dz, cap] of [[-1.86, 0], [1.86, PI]]) {
      a.boite(4.4, 0.07, 0.4, BOIS_CLAIR, { x: X, y: 0.445, z: Z + dz });
      for (const u of [-1, 0, 1]) a.boite(0.12, 0.41, 0.32, BOIS_C, { x: X + u * 2.0, y: 0.205, z: Z + dz });
      bancs.push({ de: [X - 2.0, Z + dz], a: [X + 2.0, Z + dz], y: 0.48, cap, vue: 0.4, ashiyu: true });
    }
    murRect(X, Z, 2.5, 2.1, 0.15);
    // (son toit de bardeaux sur quatre poteaux, ses poutres)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { a.boite(0.2, 3.0, 0.2, BOIS, { x: X + sx * 2.9, y: 1.5, z: Z + sz * 2.6 }).boite(0.34, 0.2, 0.34, GRANIT_F, { x: X + sx * 2.9, y: 0.1, z: Z + sz * 2.6 }); monde.cercle(X + sx * 2.9, Z + sz * 2.6, 0.3); }
    a.toitJapon(7.4, 6.8, 1.5, 0.3, { x: X, y: 3.0 + 0.3, z: Z, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 10, releve: 0.14, epaisseur: 0.07, murs: { l: 3.0, p: 2.7, y: -0.3, c: BOIS, plafond: true, cp: BOIS_CLAIR, e: 0.2 } });
    monde.toit(X - 3.6, X + 3.6, Z - 3.3, Z + 3.3, 3.0, 5.2);
    // ---- la statue de Masaoka Shiki en tenue de base-ball (le poète a aimé ce jeu, et lui a donné des mots japonais) : le bronze, sur son socle
    {
      const xs = -47.5, zs = 82.5, R = repere(xs, zs, PI * 0.9), BRONZE = '#5c5346', BRONZE2 = '#6b6152';
      a.boite(1.3, 1.0, 1.3, GRANIT, { x: xs, y: 0.5, z: zs, nuance: 0.03, ...(DX ? { ry: PI * 0.9 } : {}) }).boite(1.5, 0.16, 1.5, GRANIT_F, { x: xs, y: 0.08, z: zs, ...(DX ? { ry: PI * 0.9 } : {}) }); // (le style doux : tourné comme lui, sa plaque s'enfonçait dans la pierre)
      if (DX && SCULPTURES) poserStatue(THREE, a, 'shiki', (x, y, z, v) => (v > 0.8 ? '#6f8274' : v > 0.6 ? '#716a58' : v > 0.35 ? '#655b4b' : '#4f473b'), { x: xs, y: 1.0, z: zs, ry: PI * 0.9, s: 1.02 });
      else {
      for (const s of [-1, 1]) a.cylindre(0.085, 0.1, 0.62, 8, BRONZE, R(s * 0.13, 1.31, 0)).boite(0.16, 0.08, 0.3, BRONZE, R(s * 0.13, 1.04, 0.05));
      a.cylindre(0.2, 0.22, 0.2, 10, BRONZE2, R(0, 1.68, 0)).cylindre(0.21, 0.19, 0.5, 10, BRONZE, R(0, 2.0, 0)).boule(0.17, BRONZE, R(0, 2.42, 0), 1);
      a.cylindre(0.15, 0.175, 0.09, 10, BRONZE2, R(0, 2.54, 0)).boite(0.22, 0.02, 0.14, BRONZE2, R(0, 2.5, 0.17));
      // (la batte, tenue devant lui, le bout posé au sol du socle ; les deux bras qui la tiennent)
      const p0 = R(0.22, 1.02, 0.3), p1 = R(0.2, 1.95, 0.24), e0 = R(0.24, 2.2, 0), e1 = R(-0.24, 2.2, 0);
      a.baton([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.035, BRONZE2, 6).baton([e0.x, e0.y, e0.z], [p1.x, p1.y - 0.08, p1.z], 0.055, BRONZE, 6).baton([e1.x, e1.y, e1.z], [p1.x - 0.02, p1.y - 0.2, p1.z], 0.055, BRONZE, 6);
      }
      const qp = R(0, 0.55, 0.66), ql = R(0, 0.55, 0.695); a.boite(0.8, 0.5, 0.04, '#3a342c', qp); ecrire('正岡子規', ql.x, ql.y, ql.z, PI * 0.9, 0.7, 0.24, { fond: '#3a342c', encre: '#d8c49a' });
      murRect(xs, zs, 0.75, 0.75, 0.2);
    }
    // ---- la pierre du héron (鷺石) : celle où le héron blessé s'est posé, dit la légende ; son enclos de pieux, son écriteau
    {
      const xr = -52, zr = 94.5;
      if (DX) { pierre(a, 'couche', xr, 0.02, zr, 0.78, { ry: 0.5, sy: 1.25, mousse: 0.6 }); pierre(a, 'couche', xr - 0.5, 0, zr + 0.62, 0.32, { ry: 2, mousse: 0.8 }); frondes(a, xr + 0.75, 0.05, zr - 0.5, 0.4, 7); lames(a, xr - 0.75, 0.05, zr - 0.3, 0.45, 9); } else a.rocher(xr, 0.25, zr, 0.75, PIERRE_F, { sy: 0.6, graine: 5 });
      for (let i = 0; i < 10; i++) { const t = (i / 10) * 2 * PI; a.cylindre(0.045, 0.05, 0.5, 6, GRANIT_F, { x: xr + Math.cos(t) * 1.25, y: 0.25, z: zr + Math.sin(t) * 1.25 }); }
      a.tube(Array.from({ length: 11 }, (_, i) => [xr + Math.cos((i / 10) * 2 * PI) * 1.25, 0.42, zr + Math.sin((i / 10) * 2 * PI) * 1.25]), 0.018, FONTE, { cotes: 5, pas: DX ? 30 : 3, trait: false });
      heron(k, xr + 0.1, 0.62, zr, 0.8, -PI * 0.6, false);
      a.boite(0.07, 1.0, 0.07, BOIS, { x: xr - 1.5, y: 0.5, z: zr - 0.9 }).boite(0.5, 0.34, 0.05, BOIS_CLAIR, { x: xr - 1.5 + Math.sin(PI + 0.5) * 0.06, y: 0.95, z: zr - 0.9 + Math.cos(PI + 0.5) * 0.06, ry: 0.5 });
      ecrire('鷺石', xr - 1.5 + Math.sin(PI + 0.5) * 0.1, 0.95, zr - 0.9 + Math.cos(PI + 0.5) * 0.1, PI + 0.5, 0.44, 0.26, { fond: '#e8dcc0' });
      monde.cercle(xr, zr, 1.45); monde.mur(xr - 1.72, zr - 0.78, xr - 1.28, zr - 1.02, 0.26);
    }
    // ---- deux pierres à haïku (句碑), dans leur massif ; des camélias (椿, la fleur de Matsuyama)
    for (const [xq, zq, g] of [[-80.5, 96.6, 3], [-66, 77.6, 7]]) {
      if (DX) {
        pierre(a, 'dresse', xq, 0.05, zq, 0.98, { ry: g, sx: 0.8, sz: 0.5, mousse: 0.35 }); karikomi(a, xq - 1.0, 0, zq + 0.05, 0.5, { c: CAMELIA, fleurs: 9 }); karikomi(a, xq + 1.02, 0, zq + 0.1, 0.44, { c: CAMELIA, fleurs: 7, cf: '#f4f0ea' }); lames(a, xq + 0.55, 0.02, zq + 0.42, 0.42, 8);
        monde.mur(xq - 1.1, zq, xq + 1.1, zq, 0.78); continue;
      }
      a.rocher(xq, 0.55, zq, 0.62, PIERRE, { sy: 1.5, sx: 0.9, sz: 0.5, graine: g }).boite(1.9, 0.16, 1.3, GRANIT_F, { x: xq, y: 0.08, z: zq, nuance: 0.03 });
      a.boite(0.5, 0.04, 0.9, '#d9d5cb', { x: xq, y: 0.9, z: zq + 0.2, rx: PI / 2 - 0.15, trait: false });
      for (const s of [-1, 1]) a.buisson(xq + s * 1.25, 0.3, zq + 0.1, 0.42, CAMELIA, { touffu: true });
      monde.mur(xq - 1.1, zq, xq + 1.1, zq, 0.78);
    }
    // ---- les réverbères à gaz de la place (leur lanterne à quatre vitres), les bancs, deux grands arbres dans leur rond de pierre
    for (const [xl, zl] of [[-98, 78], [-98, 97], [-84, 88], [-64, 96.5], [-64, 78], [-44, 78], [-44, 96.5]]) {
      if (LAMPES) LAMPES.lampadaireRetro(a, xl, 0, zl); // (le style doux, 2026-12-27 : d'un seul tenant, sa lanterne de verre à six pans)
      else a.cylindre(0.05, 0.08, 3.1, 8, FONTE, { x: xl, y: 1.55, z: zl }).cylindre(0.13, 0.16, 0.3, 8, FONTE, { x: xl, y: 0.15, z: zl }).boite(0.3, 0.42, 0.3, '#fff0c8', { x: xl, y: 3.3, z: zl, trait: false, sorte: 'lampe' });
      if (!LAMPES) a.cylindre(0.02, 0.26, 0.2, 4, FONTE, { x: xl, y: 3.62, z: zl, ry: PI / 4 }).boite(0.36, 0.04, 0.36, FONTE, { x: xl, y: 3.08, z: zl, trait: false });
      lumieres.push({ x: xl, y: LAMPES ? 3.12 : 3.3, z: zl, halo: 0.4, sol: 0, r: 6.5, c: '#ffd9a0' });
      monde.cercle(xl, zl, 0.25);
    }
    for (const [xb, zb, cap] of [[-104, 80, PI / 2], [-78, 78.2, 0], [-46.5, 97.3, PI]]) {
      const R = repere(xb, zb, cap);
      a.boite(1.8, 0.07, 0.44, BOIS_CLAIR, R(0, 0.445, 0));
      for (const u of [-0.75, 0.75]) a.boite(0.1, 0.41, 0.36, FONTE, R(u, 0.205, 0));
      const p0 = R(-0.8, 0, 0), p1 = R(0.8, 0, 0);
      bancs.push({ de: [p0.x, p0.z], a: [p1.x, p1.z], y: 0.48, cap });
      monde.mur(p0.x, p0.z, p1.x, p1.z, 0.3);
    }
    if (DX) massifsDeLaPlace(a);
    else for (const [xt, zt] of [[-92, 88], [-70, 96]]) {
      a.cylindre(1.25, 1.3, 0.4, 12, GRANIT_F, { x: xt, y: 0.2, z: zt }).cylindre(1.05, 1.05, 0.06, 12, '#5a6a3e', { x: xt, y: 0.41, z: zt, trait: false });
      a.arbreTouffu(xt, zt, 7.5, VERTS, { y: 0.4 });
      monde.cercle(xt, zt, 1.5);
    }
    // ---- le pousse-pousse (人力車), au bout de la rue qui mène au sanctuaire Isaniwa : sa caisse noire, sa capote, ses deux grandes roues, ses brancards
    {
      const R = repere(POUSSE.x, POUSSE.z, POUSSE.cap);
      poussePousse({ ...o, a }, POUSSE.x, POUSSE.z, POUSSE.cap);
      monde.cercle(POUSSE.x, POUSSE.z, 0.95);
      { const p0 = R(0, 0, 0.9), p1 = R(0, 0, 1.7); monde.mur(p0.x, p0.z, p1.x, p1.z, 0.52); }
    }
    // ---- le plan du quartier, près de la gare
    {
      const R = repere(-101.5, 97.6, 0.5);
      for (const s of [-1, 1]) a.boite(0.1, 2.12, 0.1, BOIS, R(s * 1.0, 1.06, 0));
      a.boite(2.2, 1.3, 0.08, BOIS_C, R(0, 1.45, 0)).boite(2.3, 0.1, 0.3, TUILE_B, R(0, 2.2, 0));
      const q = R(0, 1.45, -0.05); a.boite(2.0, 1.1, 0.02, '#f6f1e2', q);
      for (const [du, dy, lg, ht, c] of [[-0.3, 0.1, 0.9, 0.04, '#c9a88e'], [0.14, 0.24, 0.04, 0.5, '#c9a88e'], [0.55, 0.2, 0.5, 0.3, '#b8322a'], [-0.6, -0.25, 0.5, 0.26, '#8fb08a'], [0.5, -0.28, 0.3, 0.2, '#9ab8d0']]) a.boite(lg, ht, 0.012, c, R(-du, 1.45 + dy, -0.066, { trait: false }));
      monde.mur(R(-1.1, 0, 0).x, R(-1.1, 0, 0).z, R(1.1, 0, 0).x, R(1.1, 0, 0).z, 0.25);
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LES BAINS DE L'OUEST : l'annexe Asuka-no-Yu (飛鳥乃湯泉, 2017) et Tsubaki-no-Yu (椿の湯)
  // L'annexe, dans le style de l'époque d'Asuka : des poteaux vermillon, des murs blancs, des fenêtres à barreaux verts, des tuiles grises,
  // deux 鴟尾 d'or au bout du faîte, une tourelle à huit pans où un héron blanc regarde vers la Honkan. Son entrée donne sur la cour.
  const A_ASUKA = [ASUKA[0] + 0.3, ASUKA[1] - 0.3, ASUKA[2], ASUKA[3] - 0.3];
  const T_EST = [TSUBAKI_E[0] + 0.3, TSUBAKI_E[1] - 0.3, TSUBAKI_E[2], TSUBAKI_E[3] - 0.3], T_NORD = [TSUBAKI_N[0] - 0.3, TSUBAKI_N[1] + 0.3, TSUBAKI_N[2], TSUBAKI_N[3] - 0.3];
  occupe.push(ASUKA, TSUBAKI_E, TSUBAKI_N);
  const Z_ENTREE = -22.915;   // l'entrée de l'annexe, au milieu de la cour (à la place d'un poteau de sa face : deux travées)
  {
    const a = atelier(), k = { ...o, a }, A = A_ASUKA, H1 = 4.3, H = 8.0, VERT_R = '#3f7a5a';
    const cx = (A[0] + A[1]) / 2, cz = (A[2] + A[3]) / 2, W = A[1] - A[0], D = A[3] - A[2];
    a.boite(W, H, D, PLATRE, { x: cx, y: H / 2, z: cz, nuance: 0.02 });
    monde.bloc(A[0], A[1], A[2], A[3], -1, H + 8);
    /** Une fenêtre à barreaux verts (連子窓) dans son cadre vermillon. */
    const renji = (F, u, y, w, h) => {
      a.boite(w + 0.22, h + 0.22, 0.1, VERMILLON, F(u, y, 0.03)).boite(w, h, 0.05, P.shoji, F(u, y, 0.07, { trait: false }));
      const n = Math.round(w / 0.17);
      for (let j = 0; j <= n; j++) a.boite(0.07, h - 0.012, 0.06, VERT_R, F(u - w / 2 + (j * w) / n, y, 0.1, { trait: false }));
    };
    const face = (cote, sauf, uP = null) => {
      const F = faceDe(A, cote), l = F.l, n = Math.round(l / 2.8);
      // (le socle de pierre et la lisse basse s'ouvrent devant la porte, uP ; son poteau du milieu n'y est pas)
      for (const [ua, ub] of uP == null ? [[-l / 2, l / 2]] : [[-l / 2, uP - 2.54], [uP + 2.54, l / 2]]) a.boite(ub - ua + 0.06, 0.6, 0.18, GRANIT_F, F((ua + ub) / 2, 0.3, 0.05)).boite(ub - ua + 0.01, 0.2, 0.14, VERMILLON, F((ua + ub) / 2, 0.72, 0.045));
      for (let i = 0; i <= n; i++) { const u = -l / 2 + 0.145 + (i * (l - 0.29)) / n; if (uP == null || Math.abs(u - uP) > 0.5) a.boite(0.3, H - 0.6, 0.16, VERMILLON, F(u, 0.6 + (H - 0.6) / 2, 0.05)); }
      for (const y of [2.95, H1 - 0.5, H1 + 1.3, H - 0.14]) a.boite(l + 0.01, 0.2, 0.14, VERMILLON, F(0, y, 0.045));
      for (let i = 0; i < n; i++) {
        const u = -l / 2 + 0.15 + ((i + 0.5) * (l - 0.3)) / n;
        if (sauf && sauf(u)) continue;
        if (i % 2 === 0) renji(F, u, 1.95, 1.7, 1.3);
        renji(F, u, 6.55, 1.5, 0.9);
      }
      return F;
    };
    const uE = cz - Z_ENTREE;   // l'entrée, le long de la face de l'est
    const Fe = face('e', (u) => Math.abs(u - uE) < 2.4, uE);
    face('s');
    // l'auvent de tuiles qui ceint le bâtiment entre ses deux niveaux ; le grand toit à croupes et pignons
    a.toitJapon(W + 3.0, D + 3.0, 0.55, 0, { x: cx, y: H1 + 0.32, z: cz, retrait: 1.5, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 22, releve: 0.2, epaisseur: 0.09, murs: { l: W / 2 + 0.015, p: D / 2 + 0.015, y: -0.3, c: PLATRE } });
    irimoya(k, A, H, { axe: 'z', deb: 1.5, retrait: 4.4, h: 1.8, hg: 2.5, epi: OR });
    {
      // (les deux 鴟尾 d'or, au bout du faîte ; la tourelle à huit pans, son toit, son épi, le héron tourné vers l'est)
      const lt = (D + 3.0) / 2 - 4.4, yf = H + 0.3 + 1.8 - 0.04 + 2.5;
      for (const s of [-1, 1]) a.ovale(0.5, OR, { x: cx, y: yf + 0.52, z: cz + s * (lt + 0.42), sx: 0.36, sy: 1.0, sz: 0.62, rx: -s * 0.35 }, 8);
      a.cylindre(1.25, 1.35, 1.7, 8, PLATRE, { x: cx, y: yf + 0.95, z: cz, ry: PI / 8 }).cylindre(1.5, 1.5, 0.14, 8, VERMILLON, { x: cx, y: yf + 0.22, z: cz, ry: PI / 8 });
      for (let i = 0; i < 8; i++) {
        const t = (i * PI) / 4 + PI / 8, t2 = (i * PI) / 4;
        a.boite(0.16, 1.72, 0.16, VERMILLON, { x: cx + Math.cos(t) * 1.3, y: yf + 0.94, z: cz + Math.sin(t) * 1.3, ry: -t });
        a.boite(0.62, 0.8, 0.05, VERT_R, { x: cx + Math.sin(t2) * 1.2, y: yf + 1.05, z: cz + Math.cos(t2) * 1.2, ry: t2, trait: false });
      }
      a.cylindre(0.12, 2.1, 1.15, 8, TUILE, { x: cx, y: yf + 2.36, z: cz, ry: PI / 8, nuance: 0.03 }).cylindre(2.14, 2.14, 0.1, 8, TUILE_B, { x: cx, y: yf + 1.8, z: cz, ry: PI / 8 });
      a.cylindre(0.05, 0.1, 0.4, 6, OR, { x: cx, y: yf + 3.1, z: cz });
      heron(k, cx, yf + 3.28, cz, 1.5, PI / 2, false);
      vapeurs.push({ x: cx - 5, z: cz + 9, y: H + 2.6, n: 5, haut: 4.5, large: 1.2, taille: 1.5, opacite: 0.28 });
    }
    // ---- l'entrée, sur la cour : le porche sur quatre poteaux, l'ouverture et son noren blanc, la planche verte aux lettres d'or
    {
      const B = (w, ht, pf, c, u, y, e, q) => a.boite(w, ht, pf, c, Fe(u, y, e, q));
      B(5.1, 2.86, 0.1, '#2a2622', uE, 1.43, 0.03, { trait: false });
      B(5.1, 0.12, 0.3, GRANIT, uE, 0.06, 0.1);
      for (let i = 0; i < 7; i++) { B(0.68, 1.0, 0.03, BLANC, uE - 2.16 + i * 0.72, 2.34, 0.14, { trait: false, nuance: 0.02 }); if (i % 2 === 0) yudama(k, Fe(uE - 2.16 + i * 0.72, 2.3, 0.16), 0.16, VERMILLON); }
      const qb = Fe(uE, 3.75, 0.1), ql = Fe(uE, 3.75, 0.17);
      a.boite(3.6, 0.9, 0.1, '#2f6a4a', qb).boite(3.76, 0.08, 0.14, OR, Fe(uE, 4.22, 0.1, { trait: false })).boite(3.76, 0.08, 0.14, OR, Fe(uE, 3.28, 0.1, { trait: false }));
      ecrire('飛鳥乃湯泉', ql.x, ql.y, ql.z, ql.ry, 3.3, 0.66, { fond: '#2f6a4a', encre: OR });
      // (le porche : son petit toit de tuiles sur un cadre de poutres vermillon, quatre poteaux sur leur dé)
      const xp = A[1] + 1.6;
      a.toitJapon(4.6, 7.4, 0.9, 0.3, { x: xp, y: 4.75 + 0.3, z: Z_ENTREE, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 9, releve: 0.16, epaisseur: 0.08, murs: { l: 1.6, p: 3.0, y: -0.33, c: VERMILLON, plafond: true, cp: PLATRE, e: 0.22 } });
      for (const sz of [-1, 1]) {
        a.boite(0.26, 4.75, 0.26, VERMILLON, { x: xp + 1.45, y: 2.375, z: Z_ENTREE + sz * 2.85 }).boite(0.42, 0.2, 0.42, GRANIT_F, { x: xp + 1.45, y: 0.1, z: Z_ENTREE + sz * 2.85 });
        monde.cercle(xp + 1.45, Z_ENTREE + sz * 2.85, 0.34);
      }
      a.boite(3.0, 0.14, 6.2, GRANIT, { x: xp - 0.1, y: 0.0, z: Z_ENTREE });
      lumieres.push({ x: xp, y: 3.4, z: Z_ENTREE, halo: 0, sol: 0, r: 5.5, c: '#ffe2b0' });
    }
    // ---- la véranda de bois, le long de l'annexe (on s'y assoit) ; au nord du porche, le bois de camélias (椿の森)
    {
      const xv = A[1] + 0.48;
      a.boite(0.9, 0.08, 9.6, BOIS_CLAIR, { x: xv, y: 0.44, z: -14.9 });
      for (let i = 0; i < 6; i++) a.boite(0.14, 0.4, 0.14, BOIS_C, { x: xv + 0.3, y: 0.2, z: -19.4 + i * 1.8 });
      bancs.push({ de: [xv, -19.2], a: [xv, -10.6], y: 0.48, cap: PI / 2, vue: PI - 0.5 }); // (adossé au mur : la caméra devant lui ; derrière, elle était dans le mur)
      monde.mur(xv, -19.7, xv, -10.1, 0.5);
      const bx0 = A[1] + 0.05, bx1 = A[1] + 1.95, bz0 = -34.6, bz1 = -26.4;
      a.boite(bx1 - bx0, 0.26, bz1 - bz0, GRANIT_F, { x: (bx0 + bx1) / 2, y: 0.13, z: (bz0 + bz1) / 2, nuance: 0.03 }).boite(bx1 - bx0 - 0.3, 0.06, bz1 - bz0 - 0.3, '#5a4a3a', { x: (bx0 + bx1) / 2, y: 0.265, z: (bz0 + bz1) / 2, trait: false });
      if (DX) for (let i = 0; i < 4; i++) {
        // (椿の森 : des camélias, grands et petits ; dessous, des coussins de mousse, des fougères et les fleurs tombées)
        const z = bz0 + 1.1 + i * 2.0, x = (bx0 + bx1) / 2 + (i % 2 ? 0.2 : -0.15), H0 = 0.27;
        if (i % 2 === 0) camelia(a, x, z, 3.1 + i * 0.25, H0, i ? '#f4f0ea' : FLEUR_CAMELIA, 'ovale'); else karikomi(a, x - 0.12, H0, z, 0.56, { c: CAMELIA, sy: 2.6, fleurs: 14 });
        frondes(a, x + 0.45, H0, z + 0.85, 0.42, 7); lames(a, x - 0.4, H0, z + 0.7, 0.4, 7);
      }
      else for (let i = 0; i < 4; i++) {
        const z = bz0 + 1.1 + i * 2.0, x = (bx0 + bx1) / 2 + (i % 2 ? 0.2 : -0.15), r = 0.62 + (i % 2) * 0.12;
        a.cylindre(0.05, 0.07, 0.9, 6, '#5a4a3a', { x, y: 0.7, z }).buisson(x, 1.5, z, r, CAMELIA, { touffu: true });
        for (let j = 0; j < 7; j++) { const t = j * 0.9 + i, ph = 0.5 + ((j * 7) % 5) * 0.14; a.boule(0.07, FLEUR_CAMELIA, { x: x + Math.cos(t) * r * 0.9 * Math.sin(ph + 0.6), y: 1.5 + r * 0.85 * Math.cos(ph + 0.6), z: z + Math.sin(t) * r * 0.9 * Math.sin(ph + 0.6), trait: false }, 0); }
      }
      murRect((bx0 + bx1) / 2, (bz0 + bz1) / 2, (bx1 - bx0) / 2, (bz1 - bz0) / 2, 0.12);
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ---- Tsubaki-no-Yu, le bain des gens du quartier : le style des maisons à entrepôt (蔵屋敷), en L ; des murs blancs sur un bas de carreaux
  // sombres aux joints blancs, des tuiles grises. Son entrée au sud, sur la rue.
  {
    const a = atelier(), k = { ...o, a }, H1 = 3.7, H = 7.2, NAMAKO = '#4a4f58';
    for (const B of [T_EST, T_NORD]) {
      a.boite(B[1] - B[0], H, B[3] - B[2], PLATRE, { x: (B[0] + B[1]) / 2, y: H / 2, z: (B[2] + B[3]) / 2, nuance: 0.02 });
      monde.bloc(B[0], B[1], B[2], B[3], -1, H + 7);
      a.toitJapon(B[1] - B[0] + 2.4, B[3] - B[2] + 2.4, 0.5, 0, { x: (B[0] + B[1]) / 2, y: H1 + 0.3, z: (B[2] + B[3]) / 2, retrait: 1.2, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 18, releve: 0.12, epaisseur: 0.09, murs: { l: (B[1] - B[0]) / 2 + 0.015, p: (B[3] - B[2]) / 2 + 0.015, y: -0.31, c: PLATRE } });
    }
    irimoya(k, T_EST, H, { axe: 'z', deb: 1.2, retrait: 3.8, h: 1.6, hg: 2.2, epi: TUILE_B });
    irimoya(k, T_NORD, H, { axe: 'x', deb: 1.2, retrait: 3.8, h: 1.6, hg: 2.2, epi: TUILE_B });
    /** Un pan de mur de Tsubaki-no-Yu, de u0 à u1 sur la face F : le bas de carreaux, le bandeau, les fenêtres de bois à claire-voie, celles de l'étage. */
    const pan = (F, u0, u1, sauf) => {
      const l = u1 - u0, um = (u0 + u1) / 2;
      a.boite(l, 0.4, 0.14, GRANIT_F, F(um, 0.2, 0.04)).boite(l, 1.3, 0.08, NAMAKO, F(um, 1.05, 0.03, { nuance: 0.02 })).boite(l + 0.01, 0.14, 0.14, BOIS, F(um, 1.76, 0.05));
      for (const y of [0.83, 1.26]) a.boite(l, 0.035, 0.03, BLANC, F(um, y, 0.075, { trait: false }));
      for (let u = u0 + 0.21; u < u1; u += 0.43) a.boite(0.035, 1.3, 0.03, BLANC, F(u, 1.05, 0.075, { trait: false }));
      const n = Math.max(1, Math.round(l / 3.3));
      for (let i = 0; i < n; i++) {
        const u = u0 + ((i + 0.5) * l) / n;
        if (sauf && sauf(u)) continue;
        a.boite(1.9, 1.2, 0.05, P.shoji, F(u, 2.6, 0.02, { trait: false })).boite(2.06, 0.1, 0.1, BOIS, F(u, 3.23, 0.04)).boite(2.06, 0.1, 0.1, BOIS, F(u, 1.97, 0.04));
        for (let j = 0; j <= 12; j++) a.boite(0.045, 1.2, 0.045, BOIS, F(u - 0.95 + (j * 1.9) / 12, 2.6, 0.05, { trait: false }));
        // (à l'étage : la petite fenêtre d'entrepôt, son cadre épais de plâtre, ses barreaux)
        a.boite(1.2, 1.3, 0.14, '#e4ded0', F(u, 5.6, 0.04)).boite(0.86, 0.96, 0.06, '#2f3238', F(u, 5.6, 0.1, { trait: false }));
        for (const d of [-0.22, 0, 0.22]) a.boite(0.05, 0.94, 0.04, '#6a6e74', F(u + d, 5.6, 0.13, { trait: false }));
      }
    };
    const Fs = faceDe(T_EST, 's'), Fo = faceDe(T_EST, 'o'), Fn = faceDe(T_NORD, 's');
    pan(Fs, -Fs.l / 2, -2.31); pan(Fs, 2.31, Fs.l / 2);     // (de chaque côté de la porte : le bas de carreaux ne la traverse pas)
    pan(Fo, -Fo.l / 2 + 9.7, Fo.l / 2);     // (la face de la cour : au nord, elle est prise dans l'aile du nord)
    pan(Fn, -Fn.l / 2, Fn.l / 2);
    // l'entrée, au sud : le porche à pignon, le grand noren indigo au camélia blanc, l'enseigne de bois
    {
      const B = (w, ht, pf, c, u, y, e, q) => a.boite(w, ht, pf, c, Fs(u, y, e, q));
      B(4.2, 2.7, 0.1, '#2a2622', 0, 1.35, 0.03, { trait: false });
      for (const s of [-1, 1]) B(0.22, 2.9, 0.16, BOIS, s * 2.2, 1.45, 0.05);
      B(4.62, 0.2, 0.17, BOIS, 0, 2.8, 0.055);
      for (const s of [-1, 1]) B(0.26, 3.2, 0.26, BOIS, s * 2.3, 1.6, 1.5).boite(0.4, 0.2, 0.4, GRANIT_F, Fs(s * 2.3, 0.1, 1.5));
      for (const s of [-1, 1]) { const q = Fs(s * 2.3, 0, 1.5); monde.cercle(q.x, q.z, 0.32); B(0.22, 0.24, 1.5, BOIS, s * 2.3, 3.1, 0.75); }
      B(5.0, 0.26, 0.24, BOIS, 0, 3.1, 1.5);
      const qp = Fs(0, 3.25, 0.9);
      a.pignon(2.3, 1.2, 5.6, TUILE, { ...qp, ry: PI / 2 }).pignon(0.1, 1.0, 4.6, PLATRE, { ...Fs(0, 3.25, 2.105), ry: PI / 2 });
      a.boite(0.2, 0.2, 2.5, TUILE_B, { ...Fs(0, 4.5, 0.9), ry: 0 });
      for (let i = 0; i < 5; i++) { B(0.8, 1.25, 0.03, '#2c3e66', -1.64 + i * 0.82, 2.0, 0.14, { trait: false, nuance: 0.02 }); }
      for (const i of [1, 3]) { const q = Fs(-1.64 + i * 0.82, 2.0, 0.16); a.cylindre(0.2, 0.2, 0.012, 12, BLANC, { ...q, rx: PI / 2, trait: false }).cylindre(0.07, 0.07, 0.014, 8, '#e8c84a', { ...Fs(-1.64 + i * 0.82, 2.0, 0.17), rx: PI / 2, trait: false }); }
      const qb = Fs(0, 3.72, 2.18), ql = Fs(0, 3.72, 2.24);
      a.boite(2.4, 0.62, 0.08, '#3a2c22', qb); ecrire('椿の湯', ql.x, ql.y, ql.z, ql.ry, 2.0, 0.48, { fond: '#3a2c22', encre: '#f1dfae' });
      a.boite(4.4, 0.14, 1.6, GRANIT, Fs(0, 0.0, 0.8));
      lumieres.push({ x: Fs(0, 0, 1).x, y: 2.8, z: Fs(0, 0, 1).z, halo: 0, sol: 0, r: 5, c: '#ffe2b0' });
      vapeurs.push({ x: T_EST[0] + 6, z: T_EST[2] + 14, y: H + 2.4, n: 5, haut: 4.5, large: 1.2, taille: 1.5, opacite: 0.28 });
    }
    // ---- la galerie couverte, au nord de la cour, le long de l'aile du nord : son appentis de tuiles sur des poteaux vermillon, son banc
    {
      auvent(k, Fn, -Fn.l / 2 + 0.2, Fn.l / 2 - 0.4, 3.35, 2.3, 0.5, { tuile: true });
      for (let i = 0; i < 6; i++) {
        const q = Fn(-Fn.l / 2 + 1.2 + i * 3.2, 0, 2.05);
        a.boite(0.2, 2.86, 0.2, VERMILLON, { x: q.x, y: 1.43, z: q.z }).boite(0.34, 0.18, 0.34, GRANIT_F, { x: q.x, y: 0.09, z: q.z });
        monde.cercle(q.x, q.z, 0.28);
      }
      a.boite(Fn.l - 0.6, 0.16, 0.14, VERMILLON, Fn(-0.1, 2.86, 2.05));
      const xb = -124, zb = T_NORD[3] + 0.5;
      a.boite(4.0, 0.07, 0.44, BOIS_CLAIR, { x: xb, y: 0.445, z: zb });
      for (const u of [-1.7, 0, 1.7]) a.boite(0.12, 0.41, 0.36, BOIS_C, { x: xb + u, y: 0.205, z: zb });
      bancs.push({ de: [xb - 1.7, zb], a: [xb + 1.7, zb], y: 0.48, cap: 0, vue: PI - 0.5 }); // (de même)
      monde.mur(xb - 2, zb, xb + 2, zb, 0.32);
      monde.toit(TSUBAKI_N[0], TSUBAKI_N[1], T_NORD[3], T_NORD[3] + 2.4, 2.8, 4.2);
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ---- la cour (中庭) : le ruisseau d'eau chaude (湯の川) sur ses galets, son petit pont de granit, la source, la stèle (温泉碑), des lanternes
  const RUISSEAU = [[-117.2, -32.4], [-116.5, -28.6], [-117.6, -25], [-118.5, -22], [-119.3, -19], [-118.7, -15.6], [-118.3, -12.2]];
  const SOURCE = { x: RUISSEAU[0][0], z: RUISSEAU[0][1] - 0.5 }, PONT = { x: -118.5, z: -22 };
  {
    const a = atelier(), k = { ...o, a };
    for (let i = 0; i < RUISSEAU.length - 1; i++) {
      const [xa, za] = RUISSEAU[i], [xb, zb] = RUISSEAU[i + 1], l = Math.hypot(xb - xa, zb - za), ry = Math.atan2(xb - xa, zb - za), xm = (xa + xb) / 2, zm = (za + zb) / 2;
      if (!DX) {
      a.boite(1.5, 0.1, l + 0.5, '#8a8478', { x: xm, y: 0.0, z: zm, ry, nuance: 0.04 }).boite(1.0, 0.05, l + 0.4, '#8fd0d0', { x: xm, y: 0.065, z: zm, ry, trait: false });
      // (les galets des deux rives, ceux du lit)
      const n = Math.round(l / 0.42);
      for (let j = 0; j < n; j++) for (const s of [-1, 1]) {
        const t = (j + 0.5) / n, x = xa + (xb - xa) * t + s * Math.cos(ry) * 0.66, z = za + (zb - za) * t - s * Math.sin(ry) * 0.66, g = i * 31 + j * 7 + (s > 0 ? 3 : 0);
        if (Math.abs(z - PONT.z) < 0.85) continue;
        a.rocher(x + (hasard(g, 1) - 0.5) * 0.12, 0.08, z + (hasard(g, 2) - 0.5) * 0.12, 0.17 + hasard(g, 3) * 0.08, hasard(g, 4) > 0.5 ? '#b9b4a8' : '#a39e92', { sy: 0.7, graine: g });
      }
      for (let j = 0; j < 3; j++) a.rocher(xa + (xb - xa) * (0.2 + j * 0.3) + (hasard(i, j + 5) - 0.5) * 0.5, 0.05, za + (zb - za) * (0.2 + j * 0.3), 0.09, '#6f7a78', { sy: 0.5, graine: i * 5 + j });
      }
      // (ce qui arrête : le ruisseau, sauf au pont)
      const coupe = (z) => Math.abs(z - PONT.z) < 1.6;
      if (!coupe(za) && !coupe(zb)) monde.mur(xa, za, xb, zb, 0.9);
      else { if (za < PONT.z - 1.6) monde.mur(xa, za, xa + (xb - xa) * ((PONT.z - 1.6 - za) / (zb - za)), PONT.z - 1.6, 0.9); if (zb > PONT.z + 1.6) monde.mur(xa + (xb - xa) * ((PONT.z + 1.6 - za) / (zb - za)), PONT.z + 1.6, xb, zb, 0.9); }
    }
    if (DX) ruisseauDoux(a);
    else for (const [x, z] of [RUISSEAU[1], RUISSEAU[3], RUISSEAU[5]]) vapeurs.push({ x, z, y: 0.15, n: 4, haut: 1.3, large: 0.5, taille: 0.6, opacite: 0.3 });
    // (la source : une pierre percée d'où l'eau sort, sa louche ; au bout du ruisseau, la grille)
    if (fontaine) {
      // (la pierre percée, sculptée d'un seul tenant, 2026-12-31 : l'eau chaude file dans sa rigole et tombe dans le ruisseau)
      fontaine.ici(SOURCE.x, 0, SOURCE.z + 0.28, 0, 1.3).poser(a, 'becRoche', '#a39d90', '#7f9455').filet([[0, 0.535, 0.40], [0, 0.51, 0.47], [0, 0.36, 0.535], [0, 0.082, 0.57]], 0.040, 0.026, 0.24);
      pierre(a, 'couche', SOURCE.x - 0.55, 0.02, SOURCE.z + 0.2, 0.42, { ry: 1.2, mousse: 0.7 }); pierre(a, 'couche', SOURCE.x + 0.6, 0.02, SOURCE.z + 0.1, 0.36, { ry: 2.2, mousse: 0.5 });
    } else {
      if (DX) { pierre(a, 'dresse', SOURCE.x, 0.02, SOURCE.z - 0.1, 0.72, { ry: 0.4, sy: 0.85, mousse: 0.6 }); pierre(a, 'couche', SOURCE.x - 0.55, 0.02, SOURCE.z + 0.2, 0.42, { ry: 1.2, mousse: 0.7 }); pierre(a, 'couche', SOURCE.x + 0.6, 0.02, SOURCE.z + 0.1, 0.36, { ry: 2.2, mousse: 0.5 }); }
      else a.rocher(SOURCE.x, 0.35, SOURCE.z, 0.7, PIERRE_F, { sy: 0.85, graine: 11 });
      a.cylindre(0.05, 0.05, 0.5, 6, '#9aa55c', { x: SOURCE.x, y: 0.5, z: SOURCE.z + 0.62, rx: PI / 2 - 0.3 });
      a.boite(0.2, 0.3, 0.04, '#8fd0d0', { x: SOURCE.x, y: 0.28, z: SOURCE.z + 0.86, trait: false });
    }
    monde.cercle(SOURCE.x, SOURCE.z, 0.85);
    a.boite(1.5, 0.08, 0.5, '#5a5e64', { x: RUISSEAU[6][0], y: 0.02, z: RUISSEAU[6][1] + 0.3 });
    for (let j = -3; j <= 3; j++) a.boite(0.04, 0.1, 0.46, '#2f3238', { x: RUISSEAU[6][0] + j * 0.2, y: 0.03, z: RUISSEAU[6][1] + 0.3, trait: false });
    // (le pont : une dalle de granit cintrée, ses deux bordures)
    {
      const plier = (x, y, z) => [x, y + 0.26 * Math.cos((x / 1.45) * (PI / 2)), z];
      a.piece(new THREE.BoxGeometry(2.9, 0.16, 1.6, 10, 1, 1), GRANIT, { x: PONT.x, y: 0.0, z: PONT.z, deformer: plier, nuance: 0.03 });
      for (const s of [-1, 1]) a.piece(new THREE.BoxGeometry(2.92, 0.16, 0.16, 10, 1, 1), GRANIT_F, { x: PONT.x, y: 0.14, z: PONT.z + s * 0.73, deformer: (x, y, z) => plier(Math.max(-1.45, Math.min(1.45, x)), y, z).map((v, i) => (i ? v : x)) });
      monde.rampe(PONT.x - 1.45, PONT.x, PONT.z - 0.62, PONT.z + 0.62, 'x', 0.0, 0.34);
      monde.rampe(PONT.x, PONT.x + 1.45, PONT.z - 0.62, PONT.z + 0.62, 'x', 0.34, 0.0);
      // (ses bordures arrêtent : sans elles, on descendait du pont dans l'eau)
      for (const s of [-1, 1]) monde.mur(PONT.x - 1.45, PONT.z + s * 0.98, PONT.x + 1.45, PONT.z + s * 0.98, 0.47);
    }
    // (la stèle de pierre et son socle, son écriteau ; deux lanternes de pierre à l'entrée de la cour)
    {
      const xs = -126.2, zs = -31.5;
      a.boite(1.5, 0.3, 0.9, GRANIT_F, { x: xs, y: 0.15, z: zs, nuance: 0.03 }).rocher(xs, 1.3, zs, 0.62, PIERRE, { sy: 1.9, sx: 0.95, sz: 0.36, graine: 21 });
      for (let j = 0; j < 4; j++) a.boite(0.03, 1.1, 0.012, '#6a665c', { x: xs - 0.27 + j * 0.18, y: 1.4, z: zs + 0.235, trait: false });
      a.boite(0.07, 0.9, 0.07, BOIS, { x: xs + 1.2, y: 0.45, z: zs + 0.3 }).boite(0.56, 0.3, 0.05, BOIS_CLAIR, { x: xs + 1.2, y: 0.85, z: zs + 0.36 });
      ecrire('温泉碑', xs + 1.2, 0.85, zs + 0.395, 0, 0.5, 0.22, { fond: '#e8dcc0' });
      murRect(xs, zs, 0.8, 0.5, 0.15); monde.mur(xs + 0.95, zs + 0.33, xs + 1.45, zs + 0.33, 0.24);
    }
    for (const [x, z] of [[-114.4, -10.2], [-114.3, -31]]) { a.lanterne(x, z, 7, 0); monde.cercle(x, z, 0.45); lumieres.push({ x, y: 1.35, z, halo: 0.3, sol: 0, r: 3.6 }); }
    // (deux camélias en pot de pierre, près du pont ; un grand camélia au nord-est)
    for (const [x, z, h] of [[-127.3, -12.6, 4.6], [-123.6, -17.5, 3.6]]) {
      if (DX) {
        // (le style doux : un rond de mousse dans sa bordure, un camélia sculpté, ses fleurs rouges, celles qui sont tombées ; une fougère, une pierre)
        const H = massif(a, x, z, 1.08, 1.02, { e: 2, haut: 0.16, onde: 0.6 });
        camelia(a, x, z, h, H(x, z), h > 4 ? FLEUR_CAMELIA : '#f0b8c4'); jonchee(a, x, z, 0.62 * h, 30, h > 4 ? PETALES : ROSES);
        pierre(a, 'couche', x + 0.42, H(x + 0.42, z + 0.4) - 0.04, z + 0.4, 0.26, { mousse: 0.6 }); frondes(a, x - 0.45, H(x - 0.45, z + 0.35), z + 0.35, 0.36, 7); lames(a, x + 0.3, H(x + 0.3, z - 0.45), z - 0.45, 0.4, 8);
        continue;
      }
      a.cylindre(1.0, 1.05, 0.34, 10, GRANIT_F, { x, y: 0.17, z }).cylindre(0.85, 0.85, 0.05, 10, '#5a4a3a', { x, y: 0.35, z, trait: false });
      a.arbreTouffu(x, z, h, [CAMELIA, '#356f44', '#2a6238'], { y: 0.34 });
      for (let j = 0; j < 9; j++) { const t = j * 0.7; a.boule(0.085, FLEUR_CAMELIA, { x: x + Math.cos(t) * (0.8 + (j % 3) * 0.2), y: h * (0.55 + (j % 4) * 0.08), z: z + Math.sin(t) * (0.8 + (j % 3) * 0.2), trait: false }, 0); }
      monde.cercle(x, z, 1.2);
    }
    // ---- le devant des bains, sur la rue : le grand panneau de l'annexe, une lanterne devant Tsubaki-no-Yu
    {
      const R = repere(-134.5, -5.4, 0.25);
      for (const s of [-1, 1]) a.boite(0.14, 2.3, 0.14, VERMILLON, R(s * 1.1, 1.15, 0));
      a.boite(2.5, 1.2, 0.1, '#2f6a4a', R(0, 1.6, 0)).boite(2.7, 0.12, 0.34, TUILE_B, R(0, 2.36, 0));
      const q = R(0, 1.6, 0.07); ecrire('飛鳥乃湯泉', q.x, q.y, q.z, 0.25, 2.2, 0.5, { fond: '#2f6a4a', encre: OR, sous: 'Asuka-no-Yu' });
      monde.mur(R(-1.1, 0, 0).x, R(-1.1, 0, 0).z, R(1.1, 0, 0).x, R(1.1, 0, 0).z, 0.25);
    }
    for (const x of [-108.6, -98.2]) { a.lanterne(x, -7.6, 7, 0); monde.cercle(x, -7.6, 0.45); lumieres.push({ x, y: 1.35, z: -7.6, halo: 0.3, sol: 0, r: 3.6 }); }
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LA COLLINE KANMURIYAMA (冠山) : l'escalier, la promenade du ciel, Yu Jinja
  /** Une rambarde de bois (des poteaux, une main courante, une lisse) de (x0, z0) à (x1, z1), au sol y. */
  const rambarde = (a, x0, z0, x1, z1, y) => {
    const l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(l / 1.8)), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
    for (let i = 0; i <= n; i++) a.boite(0.12, 1.1, 0.12, BOIS, { x: x0 + ((x1 - x0) * i) / n, y: y + 0.55, z: z0 + ((z1 - z0) * i) / n, ry });
    a.boite(l + 0.12, 0.08, 0.14, BOIS, { x: xm, y: y + 1.08, z: zm, ry }).boite(l, 0.06, 0.06, BOIS, { x: xm, y: y + 0.6, z: zm, ry, trait: false }).boite(l, 0.06, 0.06, BOIS, { x: xm, y: y + 0.25, z: zm, ry, trait: false });
  };
  {
    const a = atelier(), k = { ...o, a }, MARCHE = '#b9b4a8', MARCHE2 = '#aea99d';
    // ---- le muret de pierre au pied de la colline, le long de la rue du sud (ouvert devant l'escalier)
    for (const [xa, xb] of [[4.3, ESC.x0 - 0.7], [ESC.x1 + 0.7, 30.3]]) a.boite(xb - xa, 0.95, 0.34, GRANIT_F, { x: (xa + xb) / 2, y: 0.4, z: 22.47, nuance: 0.04 }).boite(xb - xa + 0.06, 0.1, 0.44, GRANIT, { x: (xa + xb) / 2, y: 0.92, z: 22.47 });
    // ---- l'escalier : deux volées de 33 marches, un palier ; ses deux bordures de pierre, leur main courante
    const volee = (u0, h0) => {
      for (let i = 0; i < ESC.n1; i++) a.boite(ESC.x1 - ESC.x0, 0.7, ESC.giron, i % 2 ? MARCHE : MARCHE2, { x: (ESC.x0 + ESC.x1) / 2, y: h0 + (i + 1) * ESC.contre - 0.35, z: u0 + (i + 0.5) * ESC.giron, nuance: 0.02 });
      const lz = ESC.n1 * ESC.giron, dh = ESC.n1 * ESC.contre, L = Math.hypot(lz, dh), ang = Math.atan2(dh, lz);
      for (const off of [ESC.x0 - 0.15, ESC.x1 + 0.15]) {
        a.boite(0.3, 1.0, L + 0.3, PIERRE_F, { x: off, y: h0 + dh / 2 + 0.2, z: u0 + lz / 2, rx: -ang, nuance: 0.04 });
        a.baton([off, h0 + 1.25, u0 - 0.1], [off, h0 + dh + 1.25, u0 + lz + 0.1], 0.035, FONTE, 6);
        for (let j = 0; j <= 5; j++) a.cylindre(0.025, 0.025, 0.75, 5, FONTE, { x: off, y: h0 + (dh * j) / 5 + 0.9, z: u0 + (lz * j) / 5, trait: false });
      }
      monde.rampe(ESC.x0, ESC.x1, u0 - ESC.giron / 2, u0 + lz, 'z', h0, h0 + dh, { sol: 'pierre', marches: { u0, giron: ESC.giron, contre: ESC.contre, n: ESC.n1, h0 } });
    };
    volee(ESC.z0, 0);
    volee(ESC.z2, ESC.n1 * ESC.contre);
    {
      const hp = ESC.n1 * ESC.contre, zm = (ESC.zp + ESC.z2) / 2;
      a.boite(ESC.x1 - ESC.x0, 0.7, ESC.palier, MARCHE, { x: (ESC.x0 + ESC.x1) / 2, y: hp - 0.35, z: zm, nuance: 0.02 });
      for (const off of [ESC.x0 - 0.15, ESC.x1 + 0.15]) a.boite(0.31, 1.0, ESC.palier + 0.3, PIERRE_F, { x: off, y: hp + 0.2, z: zm, nuance: 0.04 });
      monde.surface(ESC.x0, ESC.x1, ESC.zp, ESC.z2, hp, { sol: 'pierre' });
    }
    for (const off of [ESC.x0 - 0.15, ESC.x1 + 0.15]) monde.mur(off, ESC.z0 - 0.2, off, ESC.z1, 0.57);
    // (au pied, le poteau de pierre : « 空の散歩道 » ; une lanterne de chaque côté de l'escalier)
    {
      for (const x of [ESC.x0 - 0.5, ESC.x1 + 0.5]) a.boite(0.4, 1.8, 0.4, GRANIT, { x, y: 0.9, z: 22.47, nuance: 0.03 }).boite(0.5, 0.12, 0.5, GRANIT_F, { x, y: 1.86, z: 22.47 });
      ecrire('空の散歩道', ESC.x0 - 0.5, 1.0, 22.25, PI, 0.32, 1.4, { fond: '#d6d2c8', encre: '#2f2c30', vertical: true });
      ecrire('湯神社', ESC.x1 + 0.5, 1.15, 22.25, PI, 0.32, 1.0, { fond: '#d6d2c8', encre: '#2f2c30', vertical: true });
      for (const x of [ESC.x0 - 0.5, ESC.x1 + 0.5]) lumieres.push({ x, y: 2.3, z: 22.6, halo: 0, sol: 0, r: 4.5, c: '#ffe2b0' });
    }

    // ---- la promenade du ciel (空の散歩道), sur le replat : sa rambarde de bois tout autour, son bain de pieds face aux toits de la Honkan
    const [tx0, tx1, tz0, tz1] = TERRASSE, Y = YS;
    rambarde(a, tx0 - 0.3, tz0 - 0.3, ESC.x0 - 0.3, tz0 - 0.3, Y); rambarde(a, ESC.x1 + 0.3, tz0 - 0.3, tx1 - 0.52, tz0 - 0.3, Y);
    rambarde(a, tx0 - 0.3, tz0 - 0.3, tx0 - 0.3, tz1 + 0.3, Y); rambarde(a, tx0 - 0.3, tz1 + 0.3, tx1 - 0.52, tz1 + 0.3, Y);
    {
      const X = 30, Z = 46.1, l = 9.0;
      if (fontaine) {
        // (sculptés, 2026-12-31 : la bordure de pierres rondes, d'un seul tenant ; au bout de l'est, le rocher et sa rigole, d'où l'eau chaude tombe)
        fontaine.ici(X, Y, Z).poser(a, 'bordCiel', '#b7b1a2', '#8a9266').eau(0.32, 4.34, 0.64, 14);
        fontaine.ici(X + l / 2 - 0.55, Y, Z, -PI / 2).poser(a, 'becRoche', '#a39d90', '#7f9455').filet([[0, 0.535, 0.40], [0, 0.515, 0.47], [0, 0.44, 0.52], [0, 0.322, 0.55]], 0.040, 0.028, 0.24);
        a.boite(l - 0.3, 0.06, 1.3, PIERRE_F, { x: X, y: Y + 0.08, z: Z });
      } else {
        a.boite(l, 0.42, 0.16, GRANIT_F, { x: X, y: Y + 0.21, z: Z - 0.72, nuance: 0.04 }).boite(l, 0.42, 0.16, GRANIT_F, { x: X, y: Y + 0.21, z: Z + 0.72, nuance: 0.04 });
        a.boite(0.16, 0.424, 1.6, GRANIT_F, { x: X - l / 2 + 0.08, y: Y + 0.212, z: Z, nuance: 0.04 }).boite(0.16, 0.424, 1.6, GRANIT_F, { x: X + l / 2 - 0.08, y: Y + 0.212, z: Z, nuance: 0.04 });
        a.boite(l - 0.3, 0.06, 1.3, PIERRE_F, { x: X, y: Y + 0.08, z: Z }).boite(l - 0.3, 0.04, 1.3, '#7cc0c8', { x: X, y: Y + 0.3, z: Z, trait: false });
        // (l'eau arrive par un bec de pierre, au bout de l'est)
        a.rocher(X + l / 2 - 0.5, Y + 0.45, Z, 0.36, PIERRE, { sy: 1.1, graine: 4 }).boite(0.1, 0.05, 0.4, '#9aa55c', { x: X + l / 2 - 0.95, y: Y + 0.56, z: Z, ry: PI / 2 });
      }
      vapeurs.push({ x: X, z: Z, y: Y + 0.4, n: 6, haut: 1.3, large: 3.6, taille: 0.6, opacite: 0.3 });
      const zb = Z + 0.8 + 0.21;
      a.boite(l - 0.4, 0.07, 0.4, BOIS_CLAIR, { x: X, y: Y + 0.445, z: zb });
      for (let i = 0; i < 5; i++) a.boite(0.12, 0.41, 0.32, BOIS_C, { x: X - l / 2 + 0.5 + (i * (l - 1.0)) / 4, y: Y + 0.205, z: zb });
      bancs.push({ de: [X - l / 2 + 0.5, zb], a: [X + l / 2 - 0.5, zb], y: Y + 0.48, cap: PI, vue: 0.25, ashiyu: true, ciel: true });
      murRect(X, Z + 0.1, l / 2 + 0.1, 1.1, 0.12);
      // (son toit sur six poteaux)
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
        const px = X + sx * (l / 2 + 0.25), pz = sz < 0 ? Z - 0.95 : Z + 1.75;
        a.boite(0.18, 2.7, 0.18, BOIS, { x: px, y: Y + 1.35, z: pz }).boite(0.3, 0.16, 0.3, GRANIT_F, { x: px, y: Y + 0.08, z: pz });
        monde.cercle(px, pz, 0.28);
      }
      a.toitJapon(l + 2.2, 4.6, 1.1, 0.3, { x: X, y: Y + 2.7 + 0.3, z: Z + 0.4, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 12, releve: 0.12, epaisseur: 0.07, murs: { l: l / 2 + 0.34, p: 1.44, y: -0.3, c: BOIS, plafond: true, cp: BOIS_CLAIR, e: 0.2 } });
      monde.toit(X - l / 2 - 1.1, X + l / 2 + 1.1, Z - 1.9, Z + 2.7, Y + 2.7, Y + 4.4);
    }
    // (la table d'orientation : ce qu'on voit de là ; deux bancs au sud ; un réverbère à chaque bout)
    {
      const xo = 22, zo = 45.75, T = (dx, n, w, q) => ({ x: xo + dx, y: Y + 0.98 + n * 0.878 - w * 0.479, z: zo + n * 0.479 + w * 0.878, rx: 0.5, ...q });
      for (const s of [-1, 1]) a.boite(0.1, 0.9, 0.1, BOIS, { x: xo + s * 0.8, y: Y + 0.45, z: zo });
      a.boite(1.9, 0.06, 0.8, BOIS_C, T(0, 0, 0)).boite(1.7, 0.02, 0.66, '#f6f1e2', T(0, 0.036, 0, { trait: false }));
      // (dessus : les toits de la Honkan dessinés, le bois sombre, le cuivre, le vert-de-gris de la tour)
      for (const [dx, c, w, lg] of [[-0.45, '#5b4537', -0.08, 0.6], [0.1, '#9a5a3c', -0.05, 0.36], [0.5, '#6fa596', -0.12, 0.22], [0, '#8a8f96', 0.12, 1.4]]) a.boite(lg, 0.012, c === '#8a8f96' ? 0.05 : 0.2, c, T(dx, 0.05, w, { trait: false }));
      monde.mur(xo - 0.9, zo, xo + 0.9, zo, 0.4);
      for (const xb of [21, 37]) {
        a.boite(1.8, 0.07, 0.44, BOIS_CLAIR, { x: xb, y: Y + 0.445, z: 55.3 });
        for (const u of [-0.75, 0.75]) a.boite(0.1, 0.41, 0.36, BOIS_C, { x: xb + u, y: Y + 0.205, z: 55.3 });
        bancs.push({ de: [xb - 0.8, 55.3], a: [xb + 0.8, 55.3], y: Y + 0.48, cap: PI, vue: 0.2 });
        monde.mur(xb - 0.9, 55.3, xb + 0.9, 55.3, 0.3);
      }
      for (const [xl, zl] of [[13.9, 46.1], [29, 55.4], [42.4, 46.1]]) {
        if (LAMPES) LAMPES.lampadaireRetro(a, xl, Y, zl);
        else a.cylindre(0.05, 0.08, 3.1, 8, FONTE, { x: xl, y: Y + 1.55, z: zl }).cylindre(0.13, 0.16, 0.3, 8, FONTE, { x: xl, y: Y + 0.15, z: zl }).boite(0.3, 0.42, 0.3, '#fff0c8', { x: xl, y: Y + 3.3, z: zl, trait: false, sorte: 'lampe' });
        if (!LAMPES) a.cylindre(0.02, 0.26, 0.2, 4, FONTE, { x: xl, y: Y + 3.62, z: zl, ry: PI / 4 }).boite(0.36, 0.04, 0.36, FONTE, { x: xl, y: Y + 3.08, z: zl, trait: false });
        lumieres.push({ x: xl, y: Y + (LAMPES ? 3.12 : 3.3), z: zl, halo: 0.4, sol: Y, r: 6.5, c: '#ffd9a0' });
        monde.cercle(xl, zl, 0.25);
      }
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }
  // (le coin de Bunbuku, au bout de l'ouest de la promenade : son lampion rouge)
  const MARCHAND = { x: 13.8, z: 53.5, cap: PI / 2 - 0.5 };   // (dos à la barrière : à 14.9, on passait derrière lui, dans sa boîte à tiroirs)
  {
    const xl = 13.7, zl = 55.3, a = morceau(xl, zl);
    const F = LAMPES?.perche(a, xl, YS, zl, [0, -1]); // (le style doux, 2026-12-27 : l'ancienne lanterne, six centimètres de large, était traversée par sa perche)
    if (!F) a.baton([xl, YS - 0.3, zl], [xl, YS + 2.3, zl], 0.03, '#a89a5e', 6).chochin(xl, YS + 2.06, zl - 0.04, 1.1);
    lumieres.push({ x: xl, y: F ? F[1] : YS + 2.06, z: F ? F[2] : zl - 0.04, halo: 0.42, sol: YS, r: 3.4 });
    monde.cercle(xl, zl, 0.25);
  }

  // ---- Yu Jinja (湯神社), le sanctuaire des sources : Ōkuninushi et Sukunahikona ; le bois sombre, le plâtre blanc, les tuiles grises
  const YU = { x0: 58, x1: 67, z0: 45.4, z1: 55.8, zc: 50.6 };   // la salle de prière (拝殿), face à l'ouest ; l'axe du torii
  {
    const a = atelier(), k = { ...o, a }, Y = YS, [cx0, cx1, cz0, cz1] = COUR_YU;
    // la clôture de pierre (玉垣) tout autour de la cour, ouverte au torii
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
    const xo = cx0 - 0.4, T0 = YU.zc - 1.75, T1 = YU.zc + 1.75, M = 0.4;
    tamagaki(xo, cz0 - M, xo, T0 - 0.35); tamagaki(xo, T1 + 0.35, xo, cz1 + M);
    tamagaki(xo, cz0 - M, cx1 + M, cz0 - M); tamagaki(cx1 + M, cz0 - M, cx1 + M, cz1 + M); tamagaki(xo, cz1 + M, cx1 + M, cz1 + M);
    monde.mur(xo, TERRASSE[2] - 0.3, xo, T0 - 0.25, 0.3); monde.mur(xo, T1 + 0.25, xo, TERRASSE[3] + 0.3, 0.3);
    // le torii de pierre, à l'entrée de la cour : ses deux piliers, ses deux traverses, sa tablette
    {
      for (const z of [T0, T1]) { a.cylindre(0.2, 0.25, 4.3, 10, GRANIT, { x: xo, y: Y + 2.15, z, nuance: 0.03 }).cylindre(0.34, 0.38, 0.3, 10, GRANIT_F, { x: xo, y: Y + 0.15, z }); monde.cercle(xo, z, 0.5); }
      a.piece(new THREE.BoxGeometry(0.42, 0.34, 5.6, 1, 1, 10), GRANIT, { x: xo, y: Y + 4.45, z: YU.zc, deformer: (x, y, z) => [x, y + 0.12 * (z / 2.8) ** 2, z], nuance: 0.03 });
      a.piece(new THREE.BoxGeometry(0.5, 0.14, 5.9, 1, 1, 10), GRANIT_F, { x: xo, y: Y + 4.7, z: YU.zc, deformer: (x, y, z) => [x, y + 0.14 * (z / 2.95) ** 2, z] });
      a.boite(0.3, 0.3, 4.4, GRANIT, { x: xo, y: Y + 3.55, z: YU.zc }).boite(0.1, 0.62, 0.5, '#3a342c', { x: xo, y: Y + 4.0, z: YU.zc });
      ecrire('湯神社', xo - 0.07, Y + 4.0, YU.zc, -PI / 2, 0.4, 0.54, { fond: '#3a342c', encre: OR, vertical: true });
    }
    // l'allée de dalles, du torii à la salle de prière ; les deux chiens-lions, deux lanternes
    a.boite(YU.x0 - 2.4 - cx0, 0.1, 2.4, GRANIT, { x: (cx0 + YU.x0 - 2.4) / 2, y: Y, z: YU.zc, nuance: 0.03 });
    for (const s of [-1, 1]) {
      const zk = YU.zc + s * 2.3, xk = 52.5;
      a.boite(0.8, 0.9, 1.1, GRANIT_F, { x: xk, y: Y + 0.45, z: zk, nuance: 0.03 });
      a.ovale(0.34, PIERRE, { x: xk, y: Y + 1.3, z: zk, sx: 0.8, sy: 1.0, sz: 1.2, ry: -PI / 2 }, 8).boule(0.27, PIERRE, { x: xk - 0.3, y: Y + 1.72, z: zk, sy: 0.95 }, 1).boite(0.2, 0.5, 0.2, PIERRE, { x: xk - 0.26, y: Y + 1.15, z: zk - 0.14 }).boite(0.2, 0.5, 0.2, PIERRE, { x: xk - 0.26, y: Y + 1.15, z: zk + 0.14 });
      a.ovale(0.31, PIERRE_F, { x: xk - 0.22, y: Y + 1.74, z: zk, sx: 0.55, sy: 1.0, sz: 1.0 }, 6);
      murRect(xk, zk, 0.45, 0.6, 0.15);
      a.lanterne(46.4, YU.zc + s * 2.9, 7, Y); monde.cercle(46.4, YU.zc + s * 2.9, 0.45); lumieres.push({ x: 46.4, y: Y + 1.35, z: YU.zc + s * 2.9, halo: 0.3, sol: Y, r: 3.6 });
    }
    // ---- la salle de prière : son plancher sur des dés de pierre, ses poteaux sombres, ses pans de plâtre, son toit ; le pignon du devant
    {
      const B = [YU.x0, YU.x1, YU.z0, YU.z1], Fo = faceDe(B, 'o'), FL = 0.7, H = 4.1;
      a.boite(B[1] - B[0] + 0.5, FL, B[3] - B[2] + 0.5, GRANIT_F, { x: (B[0] + B[1]) / 2, y: Y + FL / 2, z: YU.zc, nuance: 0.03 });
      a.boite(B[1] - B[0], H - FL, B[3] - B[2], PLATRE, { x: (B[0] + B[1]) / 2, y: Y + (H + FL) / 2, z: YU.zc, nuance: 0.02 });
      monde.bloc(B[0] - 0.3, B[1] + 5.4, B[2] - 0.3, B[3] + 0.3, Y - 1, Y + 9);
      murRect((B[0] + B[1]) / 2 + 2.4, YU.zc, (B[1] - B[0]) / 2 + 2.7, (B[3] - B[2]) / 2 + 0.3, 0.2);
      for (const cote of ['o', 'n', 's']) {
        const F = faceDe(B, cote), Fy = (u, y, e, q) => F(u, y + Y, e, q);
        if (cote !== 'o') { colombage(k, Fy, -F.l / 2, F.l / 2, FL + 0.1, H - 0.1, 4, 'koshi'); continue; }
        // (le devant : une travée à claire-voie de chaque côté de l'ouverture, son linteau, le plâtre au-dessus)
        for (const s of [-1, 1]) colombage(k, Fy, s < 0 ? -F.l / 2 : 2.1, s < 0 ? -2.1 : F.l / 2, FL + 0.1, H - 0.1, 1, 'koshi');
        a.boite(4.37, 0.18, 0.14, BOIS, Fy(0, FL + 2.69, 0.045)).boite(4.37, 0.16, 0.13, BOIS, Fy(0, H - 0.1, 0.04));
      }
      // (le devant : l'ouverture sombre au milieu, ses deux battants à claire-voie repliés, la corde sacrée épaisse et ses papiers)
      const Fy = (u, y, e, q) => Fo(u, y + Y, e, q);
      a.boite(4.03, 2.5, 0.1, '#241f1c', Fy(0, FL + 1.35, 0.03, { trait: false }));
      {
        const p = (u, y, e) => { const q = Fy(u, y, e); return [q.x, q.y, q.z]; };
        a.shimenawa([p(-2.2, FL + 2.75, 0.3), p(-1.1, FL + 2.5, 0.34), p(0, FL + 2.42, 0.36), p(1.1, FL + 2.5, 0.34), p(2.2, FL + 2.75, 0.3)], 0.13, [p(-1.3, FL + 2.38, 0.36), p(-0.45, FL + 2.28, 0.38), p(0.45, FL + 2.28, 0.38), p(1.3, FL + 2.38, 0.36)]);
      }
      irimoya(k, B, Y + H, { axe: 'z', deb: 1.3, retrait: 2.6, h: 1.3, hg: 1.7, epi: TUILE_B });
      // (le 向拝 : le pan du toit se prolonge au-dessus des marches, sur une poutre et deux poteaux ; le tronc à offrandes, la corde du grelot)
      {
        const xp = B[0] - 3.0, pente = Math.atan2(0.55, 2.4);
        a.boite(Math.hypot(2.4, 0.55), 0.1, 5.4, TUILE, { x: B[0] - 2.3, y: Y + 4.02, z: YU.zc, rz: pente, nuance: 0.03 }).boite(0.14, 0.16, 5.5, TUILE_B, { x: B[0] - 3.5, y: Y + 3.76, z: YU.zc, rz: pente });
        for (let j = 1; j < 6; j++) a.boite(0.1, 0.05, 5.4, TUILE2, { x: B[0] - 3.5 + j * 0.4, y: Y + 3.75 + j * 0.4 * Math.tan(pente) + 0.07, z: YU.zc, rz: pente, trait: false });
        a.boite(0.24, 0.22, 5.0, BOIS, { x: xp, y: Y + 3.69, z: YU.zc });
        for (const s of [-1, 1]) {
          a.boite(0.26, 3.6, 0.26, BOIS, { x: xp, y: Y + 1.8, z: YU.zc + s * 2.25 }).boite(0.42, 0.2, 0.42, GRANIT_F, { x: xp, y: Y + 0.1, z: YU.zc + s * 2.25 });
          a.boite(Math.hypot(2.9, 0.66), 0.14, 0.14, BOIS, { x: B[0] - 1.5, y: Y + 4.08, z: YU.zc + s * 2.25, rz: pente });
          monde.cercle(xp, YU.zc + s * 2.25, 0.34);
        }
      }
      for (let i = 0; i < 3; i++) a.boite(0.36, FL - i * 0.23, 4.2, GRANIT, { x: B[0] - 0.43 - i * 0.36, y: Y + (FL - i * 0.23) / 2, z: YU.zc, nuance: 0.03 });
      monde.mur(B[0] - 0.9, YU.zc - 2.1, B[0] - 0.9, YU.zc + 2.1, 0.6);
      a.boite(0.7, 0.62, 1.5, BOIS_C, { x: B[0] - 1.9, y: Y + 0.31, z: YU.zc, nuance: 0.03 });
      for (let j = 0; j < 7; j++) a.boite(0.6, 0.03, 0.05, BOIS, { x: B[0] - 1.9, y: Y + 0.635, z: YU.zc - 0.6 + j * 0.2, trait: false });
      monde.mur(B[0] - 1.9, YU.zc - 0.75, B[0] - 1.9, YU.zc + 0.75, 0.45);
      a.baton([B[0] - 1.3, Y + 4.1, YU.zc], [B[0] - 1.4, Y + 1.35, YU.zc], 0.04, '#d8c49a', 6).boule(0.14, OR, { x: B[0] - 1.3, y: Y + 4.05, z: YU.zc }, 1);
      lumieres.push({ x: B[0] - 1.6, y: Y + 2.9, z: YU.zc, halo: 0, sol: Y, r: 5.5, c: '#ffe2b0' });
      // (derrière, le sanctuaire lui-même 本殿, plus petit et plus haut sur son socle)
      const HB = [B[1] + 0.6, B[1] + 5.0, YU.zc - 2.6, YU.zc + 2.6];
      a.boite(HB[1] - HB[0] + 0.5, 1.3, HB[3] - HB[2] + 0.5, GRANIT_F, { x: (HB[0] + HB[1]) / 2, y: Y + 0.65, z: YU.zc, nuance: 0.03 }).boite(HB[1] - HB[0], 3.2, HB[3] - HB[2], BOIS_C, { x: (HB[0] + HB[1]) / 2, y: Y + 2.9, z: YU.zc, nuance: 0.03 });
      irimoya(k, HB, Y + 4.5, { axe: 'z', deb: 1.0, retrait: 1.8, h: 1.1, hg: 1.5, epi: TUILE_B, cmur: BOIS_C });
    }
    // ---- le bassin des ablutions (手水舎), au nord ; l'office (社務所) et ses amulettes, au sud-ouest ; le petit sanctuaire 中嶋神社, au sud
    {
      const X = 50.5, Z = 46.3;
      if (fontaine) {
        // (sculpté d'un seul tenant, 2026-12-31 : un bassin d'apparat sur ses quatre pieds, un cadre en creux sur ses faces ; l'eau sourd au milieu)
        fontaine.ici(X, Y, Z).poser(a, 'bac', '#b7b1a2', '#8a9266').eau(0.665, 0.735, 0.345, 8).ronds(-0.05, 0.665, -0.08, 0.22).louches(a, 0.74, 0.8, [0.08, 0.24], [[-0.36, 0.05], [-0.1, -0.06], [0.2, 0.05], [0.44, -0.05]]);
      } else {
        a.boite(1.7, 0.7, 0.9, PIERRE, { x: X, y: Y + 0.35, z: Z, nuance: 0.04 }).boite(1.4, 0.04, 0.6, '#7cc0c8', { x: X, y: Y + 0.69, z: Z, trait: false }).boite(1.5, 0.05, 0.05, '#c9a55c', { x: X, y: Y + 0.8, z: Z, trait: false });
        for (const d of [-0.4, 0.3]) a.cylindre(0.045, 0.04, 0.08, 8, '#c9a55c', { x: X + d, y: Y + 0.86, z: Z, trait: false }).baton([X + d, Y + 0.86, Z], [X + d + 0.05, Y + 0.84, Z + 0.4], 0.012, '#c9a55c', 4, { trait: false });
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.boite(0.16, 2.4, 0.16, BOIS, { x: X + sx * 1.15, y: Y + 1.2, z: Z + sz * 0.75 });
      a.toitJapon(3.6, 2.8, 0.8, 0.25, { x: X, y: Y + 2.4 + 0.3, z: Z, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 8, releve: 0.14, epaisseur: 0.07, murs: { l: 1.23, p: 0.83, y: -0.3, c: BOIS, plafond: true, cp: BOIS_CLAIR, e: 0.18 } });
      murRect(X, Z, 1.25, 0.85, 0.15);
    }
    const OFFICE = [46.2, 53.2, 66.2, 73.2];
    {
      const B = OFFICE, Fn = faceDe(B, 'n'), H = 3.0;
      a.boite(B[1] - B[0], H, B[3] - B[2], PLATRE, { x: (B[0] + B[1]) / 2, y: Y + H / 2, z: (B[2] + B[3]) / 2, nuance: 0.02 });
      monde.bloc(B[0], B[1], B[2], B[3], Y - 1, Y + 7); murRect((B[0] + B[1]) / 2, (B[2] + B[3]) / 2, (B[1] - B[0]) / 2, (B[3] - B[2]) / 2, 0.25);
      const Fy = (u, y, e, q) => Fn(u, y + Y, e, q);
      colombage({ ...k, a }, Fy, -Fn.l / 2, Fn.l / 2, 0.1, H - 0.1, 3, 'platre');
      const Fe = faceDe(B, 'e'); colombage({ ...k, a }, (u, y, e, q) => Fe(u, y + Y, e, q), -Fe.l / 2, Fe.l / 2, 0.1, H - 0.1, 3, 'koshi');
      // (le guichet des amulettes : l'ouverture, sa tablette, les amulettes en rang, les plaquettes de vœux à côté)
      a.boite(2.6, 1.2, 0.06, '#2a2622', Fy(0, 1.75, 0.03, { trait: false })).boite(2.9, 0.07, 0.5, BOIS_CLAIR, Fy(0, 1.12, 0.22));
      for (let i = 0; i < 8; i++) a.boite(0.12, 0.2, 0.03, VIFS[i % 5], Fy(-1.05 + i * 0.3, 1.27, 0.3, { rx: -0.5, trait: false }));
      a.boite(0.9, 0.22, 0.03, '#f1e7cf', Fy(0, 2.52, 0.07, { trait: false })); const ql = Fy(0, 2.52, 0.09); ecrire('お守り', ql.x, ql.y, ql.z, ql.ry, 0.8, 0.2, { fond: '#f1e7cf' });
      irimoya(k, B, Y + H, { axe: 'x', deb: 0.9, retrait: 1.9, h: 1.0, hg: 1.2, epi: TUILE_B });
    }
    {
      // (les plaquettes de vœux 絵馬, sur leur portique ; le petit sanctuaire, son torii, son nom)
      const R = repere(56.5, 64.2, PI);
      for (const s of [-1, 1]) a.boite(0.1, 1.9, 0.1, BOIS, R(s * 1.2, Y + 0.95, 0));
      a.boite(2.6, 0.08, 0.3, TUILE_B, R(0, Y + 1.95, 0)).boite(2.4, 0.06, 0.06, BOIS, R(0, Y + 1.55, 0)).boite(2.4, 0.06, 0.06, BOIS, R(0, Y + 1.05, 0));
      for (let i = 0; i < 9; i++) for (const yy of [1.4, 0.9]) a.boite(0.2, 0.15, 0.02, '#e2c89a', R(-1.0 + i * 0.25, Y + yy + (i % 2) * 0.03, 0.05, { rz: ((i * 7) % 5 - 2) * 0.05, trait: false }));
      monde.mur(R(-1.2, 0, 0).x, R(-1.2, 0, 0).z, R(1.2, 0, 0).x, R(1.2, 0, 0).z, 0.25);
      const xn = 66, zn = 68.5;
      a.boite(2.2, 0.6, 2.2, GRANIT_F, { x: xn, y: Y + 0.3, z: zn + 1.6, nuance: 0.03 }).boite(1.5, 1.3, 1.5, BOIS_C, { x: xn, y: Y + 1.25, z: zn + 1.6, nuance: 0.03 }).boite(0.8, 0.9, 0.05, BOIS, { x: xn, y: Y + 1.15, z: zn + 0.83 });
      a.toitJapon(2.9, 2.9, 0.9, 0.1, { x: xn, y: Y + 1.9 + 0.3, z: zn + 1.6, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 7, releve: 0.16, epaisseur: 0.07, murs: { l: 0.75, p: 0.75, y: -0.3, c: BOIS_C } });
      for (const s of [-1, 1]) a.cylindre(0.1, 0.12, 2.3, 8, VERMILLON, { x: xn + s * 1.0, y: Y + 1.15, z: zn - 1.2 });
      a.boite(2.7, 0.16, 0.2, VERMILLON, { x: xn, y: Y + 2.36, z: zn - 1.2 }).boite(2.9, 0.1, 0.26, NOIR, { x: xn, y: Y + 2.49, z: zn - 1.2 }).boite(2.2, 0.12, 0.14, VERMILLON, { x: xn, y: Y + 1.95, z: zn - 1.2 });
      for (const s of [-1, 1]) monde.cercle(xn + s * 1.0, zn - 1.2, 0.25);
      a.boite(0.07, 1.1, 0.07, BOIS, { x: xn - 1.7, y: Y + 0.55, z: zn - 1.0 }).boite(0.3, 0.7, 0.05, BOIS_CLAIR, { x: xn - 1.7, y: Y + 0.95, z: zn - 1.06 });
      ecrire('中嶋神社', xn - 1.7, Y + 0.95, zn - 1.095, PI, 0.24, 0.62, { fond: '#e8dcc0', vertical: true });
      monde.cercle(xn - 1.7, zn - 1.0, 0.22); murRect(xn, zn + 1.6, 1.15, 1.15, 0.15);
    }
    poser(a.fin(), 0, 0, { y: 0 });
  }
  // ---- le bois de la colline : des cèdres, des chênes verts, des camphriers ; pas d'arbre haut entre la promenade et la Honkan (la vue)
  {
    const libre = (x, z, m) => dRect(TERRASSE, x, z) > m && dRect(COUR_YU, x, z) > m && dRect([ESC.x0, ESC.x1, 22, ESC.z1], x, z) > m + 1.2;
    let n = 0;
    for (let i = 0; i < 520 && n < 150; i++) {
      const x = 6 + hasard(i, 1, 23) * 106, z = 24 + hasard(i, 2, 23) * 112;
      if (terrain(x, z) < 1.2 || !libre(x, z, 2.6)) continue;
      const vue = z < TERRASSE[2] + 1 && x > 6 && x < 50, a = morceau(x, z, TAILLE_BOIS), y = terrain(x, z), t = hasard(i, 3, 23);
      if (vue) { if (t > 0.45) a.buisson(x, y + 0.35, z, 0.7 + t * 0.6, VERTS[i % 3], { touffu: true }); else a.rocher(x, y + 0.1, z, 0.4 + t, PIERRE_F, { sy: 0.7, graine: i }); n++; continue; }
      if (t < 0.4) a.sugi(x, z, 9 + hasard(i, 4, 23) * 6, { y: y - 0.2, loin: Math.abs(x - 40) > 45 || z > 100 });
      else a.arbreTouffu(x, z, 7 + hasard(i, 4, 23) * 5, [VERTS[i % 3], '#3f7a45', '#356f44'], { y: y - 0.2, loin: Math.abs(x - 40) > 45 || z > 100 });
      monde.cercle(x, z, 0.5);
      n++;
    }
  }

  const h3 = (u, v, w) => hasard(u + w * 17.3, v + w * 5.1);
  // (la pente du nord, entre la rue et la promenade : des azalées taillées en boule, des rochers, de petits arbres en bas seulement, pour
  // laisser la vue sur les toits de la Honkan ; le flanc de l'ouest, raide : des arbres serrés)
  {
    const pasEsc = (x, z) => dRect([ESC.x0 - 0.3, ESC.x1 + 0.3, 22, ESC.z1], x, z) > 1.5;
    for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) {
      const x = 7 + i * 2.9 + (h3(i, j, 41) - 0.5) * 1.8, z = 24.6 + j * 2.9 + (h3(i, j, 42) - 0.5) * 1.8, t = h3(i, j, 43);
      if (x > 43 || z > 43.6 || !pasEsc(x, z)) continue;
      const g = terrain(x, z), a = morceau(x, z, TAILLE_BOIS);
      if (g < 4.6 && t < 0.4) a.arbreTouffu(x, z, 3.6 + h3(i, j, 44) * 1.8, VERTS, { y: g - 0.2 });
      else if (t < 0.78) a.buisson(x, g + 0.3, z, 0.6 + h3(i, j, 45) * 0.55, h3(i, j, 46) > 0.5 ? CAMELIA : VERTS[(i + j) % 3], { touffu: true });
      else if (t < 0.9) a.rocher(x, g + 0.12, z, 0.35 + h3(i, j, 47) * 0.5, PIERRE_F, { sy: 0.7, graine: i * 7 + j });
    }
    for (let j = 0; j < 16; j++) for (const [x0, h0] of [[6.3, 7], [8.9, 8.5]]) {
      const x = x0 + (h3(j, x0, 51) - 0.5) * 1.2, z = 26.5 + j * 3.3 + (h3(j, x0, 52) - 0.5) * 1.6 + (x0 > 7 ? 1.6 : 0);
      if (dRect(TERRASSE, x, z) < 2.4 || z < 27 + (x - 5) * 1.5) continue;
      const g = terrain(x, z), a = morceau(x, z, TAILLE_BOIS), h = h0 + h3(j, x0, 53) * 3;
      // (près de la promenade, un cèdre, étroit : la couronne d'un arbre large, planté plus bas, arrivait sur les dalles à hauteur de jambes)
      if (h3(j, x0, 54) < 0.4 || dRect(TERRASSE, x, z) < 0.56 * h) a.sugi(x, z, h + 1.5, { y: g - 0.3 }); else a.arbreTouffu(x, z, h, [VERTS[j % 3], '#3f7a45', '#356f44'], { y: g - 0.3 });
    }
  }

  // ================================================================ LA VILLE AUTOUR : des maisons simples sur les terrains vides (là où rien n'est bâti)
  {
    const TOITS = [P.tuileShiro, '#6a6f78', '#7a6a5e', '#5e6670', '#8a7868'], MURS = ['#e9e2d0', '#ddd3bd', '#cfc6b4', '#e4d8c2', '#c9bfae', '#d8cdb8'];
    const pris = (x0, x1, z0, z1) => {
      for (const R of occupe) if (x0 < R[1] + 1.2 && x1 > R[0] - 1.2 && z0 < R[3] + 1.2 && z1 > R[2] - 1.2) return true;
      for (const R of [...ZONES_BAS, H_N, H_ENT, H_SUD, H_SE, H_EST, H_COEUR]) if (x0 < R[1] + 2 && x1 > R[0] - 2 && z0 < R[3] + 2 && z1 > R[2] - 2) return true;
      if (x1 > 2.5 && x0 < 116 && z1 > 20 && z0 < 140) return true;      // la colline
      if (x1 > -105 && x0 < -37 && z1 > 99 && z0 < 109.6) return true;   // la voie du train
      return false;
    };
    let n = 0;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 17; j++) {
      const cx = -182 + i * 12.6 + (h3(i, j, 61) - 0.5) * 2.4, cz = -74 + j * 12.2 + (h3(i, j, 62) - 0.5) * 2.4;
      const w = 7.5 + h3(i, j, 63) * 3.2, d = 7 + h3(i, j, 64) * 3.2;
      if (pris(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2)) continue;
      const h = h3(i, j, 65) < 0.3 ? 3.2 : 5.8 + h3(i, j, 66) * 1.2, a = morceau(cx, cz, 60), cm = MURS[Math.floor(h3(i, j, 67) * MURS.length)], ct = TOITS[Math.floor(h3(i, j, 68) * TOITS.length)];
      a.boite(w, h, d, cm, { x: cx, y: h / 2, z: cz, nuance: 0.03, trait: false });
      // (tourné d'un quart de tour, le toit échange sa largeur et sa profondeur : sinon il dépasse d'un côté et laisse un jour de l'autre)
      const tourne = h3(i, j, 71) > 0.5, lt = tourne ? d : w, pt = tourne ? w : d;
      a.toitJapon(lt + 1.2, pt + 1.2, 1.5 + h3(i, j, 69) * 0.6, h3(i, j, 70) > 0.5 ? 0.45 : 0, { x: cx, y: h + 0.3, z: cz, ry: tourne ? PI / 2 : 0, tuile: ct, tuile2: ct, bord: TUILE_B, rangs: 6, releve: 0.1, epaisseur: 0.1, murs: { l: lt / 2, p: pt / 2, y: -0.3, c: cm }, chevrons: false });
      occupe.push([cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2]);
      n++;
    }
  }

  // ================================================================ LE BAIN DE LA HONKAN (神の湯) : la salle où l'on se baigne, au cœur du bâtiment
  // (on n'y marche pas : la dame des billets y mène, on s'y assoit dans l'eau jusqu'aux épaules ; la caméra y est posée)
  const BAIN = { x0: -11.5, x1: -2.5, z0: -2.9, z1: 3.1, sol: 0.3, eau: 0.68, siege: { x: -7.7, z: 0.75 }, oeil: [-5.3, 1.95, 2.75], vers: [-7.5, 0.95, -0.8], cote: { x: -10.3, z: 0.5 } };
  {
    const a = atelier(), B = BAIN, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, L = B.x1 - B.x0, D = B.z1 - B.z0, H = 3.7, DALLE = '#cfcac0', MUR = '#ebe5d6', CARREAU = '#f4f6f4', BLEU = '#3f6a9a';
    // le sol de granit, les quatre murs (le plâtre ; en bas, les carreaux blancs et leur filet bleu), le plafond de bois
    a.boite(L + 0.4, 0.3, D + 0.4, DALLE, { x: cx, y: B.sol - 0.15, z: cz, nuance: 0.03 });
    for (const [x, z, l, d] of [[cx, B.z0 - 0.1, L + 0.4, 0.2], [cx, B.z1 + 0.1, L + 0.4, 0.2], [B.x0 - 0.1, cz, 0.2, D], [B.x1 + 0.1, cz, 0.2, D]]) a.boite(l, H, d, MUR, { x, y: B.sol + H / 2, z, nuance: 0.02, trait: false });
    a.boite(L + 0.4, 0.2, D + 0.4, BOIS_CLAIR, { x: cx, y: B.sol + H + 0.1, z: cz });
    for (let i = 0; i < 5; i++) a.boite(0.14, 0.16, D, BOIS, { x: B.x0 + 1 + i * ((L - 2) / 4), y: B.sol + H - 0.08, z: cz });
    a.boite(L, 1.3, 0.05, CARREAU, { x: cx, y: B.sol + 0.65, z: B.z0 + 0.015, trait: false }).boite(L, 0.07, 0.06, BLEU, { x: cx, y: B.sol + 1.32, z: B.z0 + 0.02, trait: false });
    a.boite(0.05, 1.3, D, CARREAU, { x: B.x0 + 0.015, y: B.sol + 0.65, z: cz, trait: false }).boite(0.06, 0.07, D, BLEU, { x: B.x0 + 0.02, y: B.sol + 1.32, z: cz, trait: false });
    // (au mur du fond : le grand tableau de carreaux de Tobe, blanc et bleu ; à droite, la planche « 坊っちゃん泳ぐべからず »)
    a.boite(3.4, 1.5, 0.05, CARREAU, { x: -7.6, y: B.sol + 2.3, z: B.z0 + 0.02, trait: false }).boite(3.56, 1.66, 0.04, BLEU, { x: -7.6, y: B.sol + 2.3, z: B.z0 + 0.012, trait: false });
    for (const [dy, w] of [[-0.42, 3.0], [-0.2, 2.2], [0.05, 2.7]]) a.piece(new THREE.BoxGeometry(w, 0.05, 0.02, 14, 1, 1), '#7fa6cc', { x: -7.6, y: B.sol + 2.3 + dy, z: B.z0 + 0.05, trait: false, deformer: (x, y, z) => [x, y + 0.05 * Math.sin(x * 4.2 + dy * 9), z] });
    a.boule(0.2, '#c8402c', { x: -6.7, y: B.sol + 2.72, z: B.z0 + 0.04, sz: 0.12 }, 1);
    a.boite(1.7, 0.44, 0.05, '#e8dcc0', { x: -4.5, y: B.sol + 1.95, z: B.z0 + 0.03 });
    ecrire('坊っちゃん泳ぐべからず', -4.5, B.sol + 1.95, B.z0 + 0.075, 0, 1.56, 0.3, { fond: '#e8dcc0', encre: '#2f2c30' });
    // le bassin de granit : sa margelle, son eau ; au milieu du fond, la grande cuve de pierre (湯釜) d'où l'eau coule
    const px0 = -9.7, px1 = -4.9, pz0 = -2.0, pz1 = 1.9, MARGELLE = '#bdb9af';
    for (const [x, z, l, d] of [[(px0 + px1) / 2, pz0 - 0.14, px1 - px0 + 0.56, 0.28], [(px0 + px1) / 2, pz1 + 0.14, px1 - px0 + 0.56, 0.28], [px0 - 0.14, (pz0 + pz1) / 2, 0.28, pz1 - pz0], [px1 + 0.14, (pz0 + pz1) / 2, 0.28, pz1 - pz0]]) a.boite(l, 0.45, d, MARGELLE, { x, y: B.sol + 0.225, z, nuance: 0.03 });
    a.boite(px1 - px0, 0.06, pz1 - pz0, '#8fd0cf', { x: (px0 + px1) / 2, y: B.eau - 0.03, z: (pz0 + pz1) / 2, trait: false });
    {
      const x = -7.3, z = -1.15;
      if (fontaine) {
        // (la cuve sculptée, 2026-12-31 : la même que sur la place, plus grande ; ses quatre filets)
        const f = fontaine.ici(x, B.sol, z, 0, 1.2).poser(a, 'yugama', '#c3bdb0', '#a8a290', { ry: 0.4 - PI / 4 });
        for (let i = 0; i < 4; i++) { const t = i * PI / 2 + PI / 4, c = Math.cos(t), s = Math.sin(t), P = (d, y) => [c * d, y, s * d]; f.filet([P(0.74, 0.905), P(0.80, 0.86), P(0.84, 0.70), P(0.86, (B.eau - B.sol) / 1.2 + 0.004)], 0.034, 0.024, 0.22); }
      } else {
        a.cylindre(0.42, 0.5, 1.75, 12, GRANIT_F, { x, y: B.sol + 0.875, z, nuance: 0.03 }).cylindre(0.72, 0.48, 0.45, 14, GRANIT, { x, y: B.sol + 1.97, z, nuance: 0.03 });
        a.cylindre(0.76, 0.76, 0.1, 14, GRANIT_F, { x, y: B.sol + 2.24, z }).boule(0.5, GRANIT, { x, y: B.sol + 2.4, z, sy: 0.7 }, 2).boule(0.13, GRANIT_F, { x, y: B.sol + 2.82, z }, 1);
        for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI; a.boite(0.05, 0.9, 0.03, '#a8a49a', { x: x + Math.sin(t) * 0.455, y: B.sol + 1.0, z: z + Math.cos(t) * 0.455, ry: t, trait: false }); }
        for (const s of [-1, 1]) a.baton([x + s * 0.5, B.sol + 1.86, z + 0.45], [x + s * 0.62, B.eau, z + 0.95], 0.035, '#c4ecec', 6, { trait: false });
      }
      vapeurs.push({ x, z: z + 1.0, y: B.eau + 0.1, n: 7, haut: 1.9, large: 3.6, taille: 0.75, opacite: 0.34 });
    }
    // (au bord, à l'ouest : les seaux de bois en pile, un tabouret ; au plafond, la lampe)
    for (const [dx, dz, dy] of [[0, 0, 0], [0.36, 0.04, 0], [0.18, 0.02, 0.15]]) a.cylindre(0.17, 0.14, 0.15, 10, '#d9b98a', { x: -10.9 + dx, y: B.sol + 0.075 + dy, z: 2.3 + dz }).cylindre(0.175, 0.175, 0.02, 10, '#a8854e', { x: -10.9 + dx, y: B.sol + 0.11 + dy, z: 2.3 + dz, trait: false });
    a.boite(0.36, 0.26, 0.26, '#d9b98a', { x: -10.7, y: B.sol + 0.13, z: 1.5 });
    a.boite(0.5, 0.26, 0.5, '#fff0c8', { x: cx, y: B.sol + H - 0.25, z: cz + 0.4, trait: false, sorte: 'lampe' }).boite(0.56, 0.05, 0.56, BOIS, { x: cx, y: B.sol + H - 0.1, z: cz + 0.4, trait: false });
    lumieres.push({ x: cx, y: B.sol + H - 0.3, z: cz + 0.4, halo: 0, sol: B.sol, r: 8, c: '#ffe6c0', jour: true });
    poser(a.fin(), 0, 0, { y: 0, ombre: false });
  }

  // ================================================================ LE TABLEAU NOIR (le secret : sur les pas de Botchan), à la bouche de la galerie, côté gare
  // (dans le roman, les élèves écrivent au tableau ce que leur professeur a fait la veille : ici, un dessin à la craie pour chacune des trois choses)
  const TABLEAU = { x: -96.9, z: 76.1 }, EXPLOITS = ['train', 'dango', 'bain'];
  const craies = {}, vus = Object.fromEntries(EXPLOITS.map((e) => [e, indiceVu(`botchan-${e}`)]));
  {
    const a = morceau(TABLEAU.x, TABLEAU.z), { x, z } = TABLEAU, VERT = '#2f4a3c';
    for (const s of [-1, 1]) a.boite(0.07, 1.95, 0.07, BOIS_CLAIR, { x: x + s * 0.72, y: 0.975, z: z + 0.02 }).baton([x + s * 0.72, 1.7, z], [x + s * 0.72, 0, z - 0.62], 0.03, BOIS_CLAIR, 5);
    a.boite(1.76, 1.16, 0.06, BOIS_CLAIR, { x, y: 1.32, z: z + 0.06 }).boite(1.62, 1.02, 0.03, VERT, { x, y: 1.32, z: z + 0.085, trait: false }).boite(1.5, 0.05, 0.12, BOIS_CLAIR, { x, y: 0.76, z: z + 0.12 });
    a.boite(0.1, 0.025, 0.025, '#f4f2ea', { x: x - 0.4, y: 0.8, z: z + 0.14, trait: false }).boite(0.16, 0.05, 0.07, '#8a6a4a', { x: x + 0.45, y: 0.81, z: z + 0.13, trait: false });
    ecrire('坊っちゃん', x, 1.7, z + 0.105, 0, 0.74, 0.17, { fond: VERT, encre: '#f4f2ea' });
    ['一', '二', '三'].forEach((c, i) => ecrire(c, x - 0.52 + i * 0.52, 1.02, z + 0.105, 0, 0.13, 0.13, { fond: VERT, encre: '#f4f2ea' }));
    monde.mur(x - 0.8, z - 0.25, x + 0.8, z - 0.25, 0.42);
    // les trois dessins à la craie (chacun se montre quand la chose est faite) : le petit train, les trois boulettes, le bain
    const C = '#f4f2ea', zc = 0.107, dessin = (e, faire) => { const d = atelier(); faire(d); const o3 = ctx.maillage(d.fin(0, false)); o3.position.set(x, 0, z); craies[e] = o3; animes.push({ objet: o3, maj() { o3.visible = vus[e]; return []; } }); };
    dessin('train', (d) => {
      const u = -0.52, y = 1.36;
      d.boite(0.2, 0.09, 0.012, C, { x: u - 0.02, y, z: zc, trait: false }).boite(0.09, 0.15, 0.012, C, { x: u + 0.1, y: y + 0.03, z: zc, trait: false }).boite(0.035, 0.09, 0.012, C, { x: u - 0.08, y: y + 0.085, z: zc, trait: false });
      for (const w of [-0.07, 0.06]) d.cylindre(0.035, 0.035, 0.012, 10, C, { x: u + w, y: y - 0.065, z: zc, rx: PI / 2, trait: false });
      for (const [dx, dy, r] of [[-0.1, 0.17, 0.022], [-0.13, 0.22, 0.028]]) d.cylindre(r, r, 0.012, 8, C, { x: u + dx, y: y + dy, z: zc, rx: PI / 2, trait: false });
    });
    dessin('dango', (d) => {
      const y = 1.36;
      d.boite(0.014, 0.34, 0.01, C, { x: 0, y: y - 0.02, z: zc - 0.002, rz: 0.5, trait: false });
      [['#bfe0a8', -1], ['#f6efb0', 0], ['#f2c0c0', 1]].forEach(([c, i]) => d.cylindre(0.05, 0.05, 0.012, 12, c, { x: -Math.sin(0.5) * i * 0.1, y: y - 0.02 + Math.cos(0.5) * i * 0.1 + 0.03, z: zc, rx: PI / 2, trait: false }));
    });
    dessin('bain', (d) => {
      const u = 0.52, y = 1.3;
      d.boite(0.26, 0.02, 0.012, C, { x: u, y: y - 0.02, z: zc, trait: false });
      for (const s of [-1, 1]) d.boite(0.02, 0.12, 0.012, C, { x: u + s * 0.12, y: y + 0.03, z: zc, trait: false });
      d.cylindre(0.035, 0.035, 0.012, 10, C, { x: u, y: y + 0.11, z: zc, rx: PI / 2, trait: false });
      for (const s of [-1, 0, 1]) d.boite(0.014, 0.07, 0.012, C, { x: u + s * 0.07, y: y + 0.22, z: zc, rz: 0.3 * (s || 1), trait: false });
    });
  }


  // ================================================================ Les gens, ce qu'on fait
  const passants = [];
  {
    const PEAUX = ['#f4d0b0', '#ecc4a0', '#e0b48c', '#f0c8a6'], NOIRC = '#2a2226', BRUNC = '#4a3428', GRISC = '#8a8680', BLANCC = '#d8d4cc';
    const yukata = (c, ceinture, q) => ({ haut: c, manches: 'kimono', col: '#f4efe2', bas: { sorte: 'jupe', c }, ceinture, chaussures: '#c8a868', semelle: '#8a6a3a', ...q });
    const habit = (haut, bas, q) => ({ haut, manches: 'longues', bas: { sorte: 'pantalon', c: bas }, chaussures: '#2f2c30', semelle: '#2f2c30', ...q });
    const TABLIERS = ['#2f4a7a', '#7a3a2a', '#3f6a4a', '#e8e0cc', '#4a3a5a', '#b8552e'];
    // ---- ceux qui tiennent boutique dans la galerie (derrière leur comptoir)
    tenanciers.filter((t) => t.id !== 'dango').forEach((t, i) => passants.push({
      id: t.id, x: t.x, z: t.z, cap: t.cap,
      tenue: {
        taille: 0.92 + (i % 4) * 0.04, peau: PEAUX[i % 4], cheveux: [NOIRC, BRUNC, GRISC, BLANCC][(i * 3) % 4], coiffure: i % 2 ? 'chignon' : 'court',
        chapeau: i % 3 === 0 ? { sorte: 'bandeau', c: '#f4f0e6' } : i % 3 === 1 ? { sorte: 'foulard', c: TABLIERS[(i + 2) % 6] } : undefined,
        haut: ['#f4efe2', '#d8cdb8', '#c8d4e0'][i % 3], manches: 'longues', tablier: TABLIERS[i % 6], bas: { sorte: 'pantalon', c: '#3a3a44' }, chaussures: '#3a3236', semelle: '#3a3236', yeux: i % 4 === 1 ? 'plisses' : undefined,
      },
    }));
    const bAshiyu = bancs.find((b) => b.ashiyu && !b.ciel);
    passants.push(
      // ---- la gare, la place Hōjōen
      { id: 'chefGare', x: -109.2, z: 99.5, cap: PI, tenue: habit('#2a3550', '#2a3550', { taille: 1.04, peau: PEAUX[1], cheveux: GRISC, chapeau: { sorte: 'casquette', c: '#2a3550', c2: '#d8b84a' }, col: '#f4f0e6' }) },
      { id: 'mecano', x: LOCO.x + 3.4, z: 99.3, cap: PI, tenue: habit('#3a4a5a', '#2f3a4a', { taille: 1.02, peau: PEAUX[2], cheveux: NOIRC, chapeau: { sorte: 'casquette', c: '#2f3a4a', c2: '#2f3a4a' }, tablier: '#2f3a4a' }) },
      { id: 'shafu', x: POUSSE.x - 2.3, z: POUSSE.z + 1.7, cap: PI * 0.85, tenue: { taille: 1.06, peau: PEAUX[2], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'bandeau', c: '#c8402c' }, haut: '#22304a', manches: 'courtes', col: '#f4f0e6', bas: { sorte: 'short', c: '#22304a' }, chaussures: '#22304a', semelle: '#22304a' } },
      { id: 'guide', x: -68.4, z: 81.6, cap: -2.2, tenue: habit('#c8402c', '#3a3a44', { taille: 0.98, peau: PEAUX[0], cheveux: BLANCC, coiffure: 'court', col: '#f4f0e6', lunettes: true, yeux: 'plisses' }) },
      { id: 'lyceenne', x: -49.4, z: 84.3, cap: 2.3, tenue: { taille: 0.94, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'queue', haut: '#f4f2ea', manches: 'longues', col: '#2a3550', bas: { sorte: 'jupe', c: '#2a3550' }, chaussures: '#3a2a22', semelle: '#3a2a22' } },
      { id: 'papi', x: 0, z: 0, cap: 0, assis: 0, tenue: yukata('#5a6a8a', '#2a3550', { taille: 0.9, peau: PEAUX[3], cheveux: BLANCC, coiffure: 'chauve', yeux: 'plisses' }) },
      { id: 'gamin', x: -84, z: 90, cap: 1.5, ronde: [[-84, 90.5], [-64, 92.4], [-62, 80.6], [-82, 79.6]], vitesse: 1.5, attente: [2, 5], tenue: { taille: 0.66, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'ecolier', c: '#f2c443' }, haut: '#f4f2ea', manches: 'courtes', bas: { sorte: 'short', c: '#2a3550' }, chaussures: '#f4f2ea', semelle: '#c8402c' } },
      // ---- la galerie
      { id: 'yukataF', x: -90.6, z: 66, cap: PI, ronde: [[-90.6, 66], [-89.4, 42], [-90.6, 15], [-89.4, 42]], vitesse: 0.7, attente: [4, 9], tenue: yukata('#e8eef4', '#c8402c', { taille: 0.98, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'chignon' }) },
      { id: 'yukataH', x: -80, z: 2.6, cap: PI / 2, ronde: [[-80, 2.6], [-60, 1.4], [-43, 2.8], [-60, 2.8]], vitesse: 0.7, attente: [4, 9], tenue: yukata('#3a4a6a', '#d8cdb8', { taille: 1.08, peau: PEAUX[1], cheveux: NOIRC, coiffure: 'court' }) },
      { id: 'dangoya', x: DANGO.marchande.x, z: DANGO.marchande.z, cap: DANGO.marchande.cap, tenue: { taille: 0.9, peau: PEAUX[3], cheveux: GRISC, coiffure: 'chignon', chapeau: { sorte: 'foulard', c: '#f4f0e6' }, haut: '#6a8a5a', manches: 'kimono', col: '#f4efe2', tablier: '#f4efe2', bas: { sorte: 'jupe', c: '#6a8a5a' }, chaussures: '#f4efe2', semelle: '#c8a868', yeux: 'plisses' } },
      // ---- les deux bains de l'ouest, leur cour
      { id: 'asukaYu', x: -128.9, z: -20.3, cap: PI / 2, tenue: { taille: 0.97, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'chignon', haut: '#b8452e', manches: 'kimono', col: '#f4efe2', bas: { sorte: 'jupe', c: '#b8452e' }, ceinture: '#2f6a4a', chaussures: '#f4efe2', semelle: '#c8a868' } },
      { id: 'tsubakiYu', x: -106.4, z: -6.9, cap: 0, tenue: { taille: 1.03, peau: PEAUX[1], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#2c3e66', manches: 'longues', col: '#f4f0e6', bas: { sorte: 'pantalon', c: '#2a2a34' }, chaussures: '#2a2a30', semelle: '#2a2a30' } },
      { id: 'jardinier', x: -122.6, z: -30.6, cap: 1.0, tenue: habit('#4a6a4a', '#3a3a34', { taille: 1.0, peau: PEAUX[2], cheveux: GRISC, chapeau: { sorte: 'paille', c: '#d8c088', c2: '#5a4a3a' }, yeux: 'plisses', pose: 'balai' }) },
      { id: 'baigneuse', x: -104, z: 2.2, cap: -PI / 2, ronde: [[-104, 2.2], [-126, 1.4], [-146, 2.6], [-126, 2.8]], vitesse: 0.75, attente: [4, 9], tenue: yukata('#f2d8dc', '#7a3a5a', { taille: 0.95, peau: PEAUX[3], cheveux: BRUNC, coiffure: 'queue' }) },
      // ---- la Honkan
      { id: 'fudaba', x: -14.35, z: 4.5, cap: -PI / 2, tenue: { taille: 0.95, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'chignon', haut: '#3a4a6a', manches: 'kimono', col: '#f4efe2', bas: { sorte: 'jupe', c: '#3a4a6a' }, ceinture: '#d8b84a', chaussures: '#f4efe2', semelle: '#c8a868' } },
      { id: 'tambour', x: -23.4, z: 8.6, cap: -PI / 2 - 0.4, tenue: { taille: 1.05, peau: PEAUX[2], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#22304a', manches: 'longues', col: '#f4f0e6', bas: { sorte: 'pantalon', c: '#2a2a34' }, chaussures: '#2a2a30', semelle: '#2a2a30' } },
      { id: 'photographe', x: -30.4, z: -3.6, cap: PI / 2 + 0.2, tenue: habit('#6a7a5a', '#4a4a56', { taille: 1.07, peau: PEAUX[1], cheveux: BRUNC, chapeau: { sorte: 'bob', c: '#d8cdb8' }, appareil: true }) },
      { id: 'promeneuse', x: -1.6, z: -20.6, cap: 0.2, tenue: yukata('#e8e0f0', '#5a4a8a', { taille: 0.96, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'nattes' }) },
      // ---- la colline : la promenade du ciel, Yu Jinja
      { id: 'maman', x: 38.4, z: 46.25, cap: PI, tenue: habit('#a86a8a', '#4a4a56', { taille: 0.97, peau: PEAUX[0], cheveux: BRUNC, coiffure: 'chignon' }) },
      { id: 'petit', x: 39.6, z: 46.3, cap: PI, tenue: { taille: 0.62, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'nattes', haut: '#f2c443', manches: 'longues', bas: { sorte: 'jupe', c: '#c8402c' }, chaussures: '#f4f2ea', semelle: '#c8402c', yeux: 'plisses' } },
      { id: 'miko', x: 52.4, z: 63.4, cap: PI * 0.8, tenue: { taille: 0.96, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'queue', haut: '#f6f3ea', manches: 'kimono', col: '#c8402c', bas: { sorte: 'hakama', c: '#c8402c' }, chaussures: '#f4efe2', semelle: '#c8a868', pose: 'balai' } },
      { id: 'prieur', x: 54.0, z: 52.0, cap: PI / 2, tenue: habit('#6a5a48', '#4a443c', { taille: 0.94, peau: PEAUX[2], cheveux: BLANCC, coiffure: 'court', canne: true, yeux: 'plisses' }) },
    );
    // (le grand-père, assis au bain de pieds de la place, les pieds dans l'eau)
    { const g = passants.find((p) => p.id === 'papi'), b = bAshiyu, f = 0.28; Object.assign(g, { x: b.de[0] + (b.a[0] - b.de[0]) * f, z: b.de[1] + (b.a[1] - b.de[1]) * f, cap: b.cap, assis: b.y }); }
  }

  // ---------------------------------------------------------------- Ce qu'on peut faire (tout passe par `jeu`)
  const comp = (jeu, cle) => jeu.dire(jeu.tx(cle)[jeu.compagnon], 'compagnon');
  // (où est le voyageur : tenu à jour à chaque image, plus bas ; `jeu` ne le donne pas)
  const ICI = { x: HORLOGE.x, z: HORLOGE.z + 5 };
  const parler = (id) => ({ id, passant: id, verbe: 'parler', action: (jeu) => jeu.dire(jeu.txn(id), id) });
  /** Le soir, ou le matin : le tambour de la Honkan (刻太鼓) ; celui qui le bat : ses répliques tambourSoir, tambourMatin. */
  const soirOuMatin = async (jeu, qui) => {
    const r = await jeu.choisir(jeu.tx(jeu.estNuit ? `${qui}Matin` : `${qui}Soir`), [jeu.t('oui'), jeu.t('non')], qui);
    if (r !== 0) return;
    for (let i = 0; i < 6; i++) { jeu.son('creux', { force: 0.8 }); await jeu.attendre(i < 5 ? 520 : 300); }
    await jeu.nuit(!jeu.estNuit);
  };
  /** Une des trois choses que fit Botchan (le secret) : son dessin paraît au tableau noir. */
  const exploit = async (jeu, e) => {
    if (vus[e]) return;
    jeu.voirIndice(`botchan-${e}`);
    vus[e] = true;
    jeu.son('pinceau');
    await jeu.dire(jeu.tx(`exploit_${e}`));
    await jeu.dire(jeu.tx(EXPLOITS.every((q) => vus[q]) ? 'exploitTous' : 'exploitTableau'));
  };
  /** L'horloge à automates : elle monte, ses personnages tournent, elle sonne ; puis elle redescend. */
  const spectacle = async (jeu) => {
    const dx = ICI.x - HORLOGE.x, dz = ICI.z - HORLOGE.z, d = Math.hypot(dx, dz) || 1;
    jeu.cadrer({ de: [HORLOGE.x + (dx / d) * 9.5, 2.6, HORLOGE.z + (dz / d) * 9.5], vers: [HORLOGE.x, 3.7, HORLOGE.z], champ: 50 });
    await jeu.attendre(500);
    HORLOGE.cible = 1;
    for (let i = 0; i < 5; i++) { jeu.son('cloche', { force: 0.5 + 0.08 * i }); await jeu.attendre(680); }
    await jeu.dire(jeu.tx('karakuri'));
    jeu.son('cloche', { force: 0.7 });
    HORLOGE.cible = 0;
    await jeu.attendre(3000);
    jeu.cadrer(null);
    if (!jeu.aTampon('karakuri')) { await jeu.tampon('karakuri'); await comp(jeu, 'karakuriCompagnon'); }
  };
  HORLOGE.cible = 0;
  animes.push({ objet: new THREE.Group(), maj(dt) { const e = HORLOGE.cible - HORLOGE.monte; if (e) HORLOGE.monte += Math.sign(e) * Math.min(Math.abs(e), dt / 3.2); return []; } });
  /** La boutique de dango : on s'assoit sur le banc au feutre rouge, la dame apporte une brochette. */
  const bDango = bancs.find((b) => b.dango);
  const mangerDango = async (jeu) => {
    const deja = jeu.aTampon('dango');
    const r = await jeu.choisir(jeu.tx(!deja ? 'dangoya' : vus.dango ? 'dangoyaEncore' : 'dangoyaDeux'), [jeu.t('oui'), jeu.t('non')], 'dangoya');
    if (r !== 0) return;
    await jeu.fondu(true);
    const mx = (bDango.de[0] + bDango.a[0]) / 2, mz = (bDango.de[1] + bDango.a[1]) / 2;
    jeu.placer(mx + Math.sin(bDango.cap) * 0.7, mz + Math.cos(bDango.cap) * 0.7, bDango.cap + PI);
    jeu.asseoirSurBanc(bDango);
    await jeu.attendre(350);
    await jeu.fondu(false);
    await jeu.manger('dango-botchan', { dit: jeu.tx(deja ? 'dangoMange2' : 'dangoMange'), ancien: 'baguettes' });
    if (!deja) { await jeu.tampon('dango'); await comp(jeu, 'dangoCompagnon'); } else await exploit(jeu, 'dango');
  };
  /** Le bain de la Honkan : la dame des billets y mène ; dans l'eau jusqu'aux épaules, la vapeur ; on peut y nager, comme Botchan. */
  const prendreLeBain = async (jeu) => {
    const r = await jeu.choisir(jeu.tx(jeu.aTampon('honkan') ? 'fudabaEncore' : 'fudaba'), [jeu.tx('fudabaOui'), jeu.t('non')], 'fudaba');
    if (r !== 0) return;
    await jeu.dire(jeu.tx('fudabaBillet'), 'fudaba');
    await jeu.fondu(true);
    jeu.asseoir({ x: BAIN.siege.x, z: BAIN.siege.z, y: BAIN.eau - 0.42, cap: 0, cote: { x: BAIN.cote.x, z: BAIN.cote.z, y: BAIN.sol, cap: PI / 2 } });
    jeu.cadrer({ de: BAIN.oeil, vers: BAIN.vers, champ: 56 });
    jeu.son('plouf');
    await jeu.attendre(800);
    await jeu.fondu(false);
    await jeu.dire(jeu.tx('bain'));
    await comp(jeu, 'bainCompagnon');
    if (!jeu.aTampon('honkan')) await jeu.tampon('honkan');
    const nage = await jeu.choisir(jeu.tx('bainNager'), [jeu.tx('bainNagerOui'), jeu.tx('bainNagerNon')]);
    if (nage === 0) {
      jeu.son('plouf');
      await jeu.attendre(450);
      jeu.son('plouf', { force: 0.7 });
      jeu.cadrer({ de: [-6.6, 1.9, 1.5], vers: [-4.5, BAIN.sol + 1.95, BAIN.z0], champ: 40 });
      await jeu.attendre(900);
      await jeu.dire(jeu.tx('bainPancarte'));
      await exploit(jeu, 'bain');
    }
    await jeu.fondu(true);
    jeu.cadrer(null);
    jeu.asseoir(null);
    await jeu.attendre(400);
    await jeu.fondu(false);
    await jeu.dire(jeu.tx('bainSortie'));
  };
  /**
   * Le petit jeu : tourner la locomotive à la main, comme l'équipage au terminus. Chaque appui pousse ; elle ralentit seule ; il faut qu'elle
   * s'arrête dans l'axe des rails, un demi-tour plus loin (à 8° près). Le temps compte ; plus loin que l'axe : raté.
   */
  const TOUR = { actif: false, pousse: false, a: 0, v: 0, t: 0, de: 0, fin: null, jeu: null, affiche: 0 }, TOL = 0.14;
  const secondes = (t) => t.toFixed(1).replace('.', langueVirgule ? ',' : '.');
  let langueVirgule = false;
  animes.push({
    objet: new THREE.Group(),
    maj(dt, temps, c) {
      const T = TOUR;
      if (c && c.joueur) { ICI.x = c.joueur.x; ICI.z = c.joueur.z; }
      if (!T.actif) return [];
      if (T.pousse) T.t += dt;
      T.v *= Math.exp(-1.25 * dt);
      if (T.v < 0.05) T.v = 0;
      T.a += T.v * dt;
      loco.etat.cap = T.de + T.a;
      if ((T.affiche -= dt) <= 0) { T.affiche = 0.08; T.jeu.chrono(`<b>${secondes(T.t)} s</b>`); }
      if (T.pousse && T.v === 0 && T.a > PI - TOL) { T.actif = false; T.fin(T.a <= PI + TOL ? 'ok' : 'trop'); }
      else if (T.pousse && T.t > 40) { T.actif = false; T.fin('lent'); }   // (personne ne pousse : on n'y reste pas enfermé)
      return [];
    },
  });
  const tournerLaLoco = async (jeu) => {
    const r = await jeu.choisir(jeu.tx(vus.train ? 'mecanoEncore' : 'mecano'), [jeu.t('oui'), jeu.t('non')], 'mecano');
    if (r !== 0) return;
    await jeu.dire(jeu.tx(jeu.tactile ? 'mecanoConsigneTel' : 'mecanoConsigneOrdi'), 'mecano');
    langueVirgule = jeu.tx('virgule') === ',';
    for (;;) {
      jeu.placer(LOCO.x - 4.4, 99.2, 0.5);
      jeu.cadrer({ de: [LOCO.x - 1.5, 7.4, VOIE_Z - 12.5], vers: [LOCO.x - 0.6, 0.8, VOIE_Z - 0.8], champ: 44 });
      Object.assign(TOUR, { actif: true, pousse: false, a: 0, v: 0, t: 0, de: loco.etat.cap, jeu, affiche: 0 });
      for (const c of ['3', '2', '1']) { jeu.chrono(`<b>${c}</b>`); jeu.son('oiseau/top'); await jeu.attendre(650); }
      jeu.son('oiseau/depart');
      jeu.aide(jeu.tx('locoAide'));
      const issue = await new Promise((fin) => {
        TOUR.fin = fin;
        TOUR.pousse = true;
        jeu.capterAppuis(() => { TOUR.v = Math.min(2.6, TOUR.v + 0.2 + Math.min(0.3, TOUR.v * 0.5)); jeu.son('creux', { force: 0.22 }); });
      });
      jeu.capterAppuis(null);
      jeu.aide(null);
      const t = TOUR.t;
      if (issue === 'ok') {
        loco.etat.cap = TOUR.de + PI;
        jeu.son('oiseau/arrivee');
        jeu.son('pschitt', { force: 0.6 });
        await jeu.attendre(900);
        const avant = lireRecord('dogoLoco'), record = avant == null || t < avant;
        if (record) ecrireRecord('dogoLoco', Math.round(t * 10) / 10);
        await jeu.dire(jeu.tx('locoTemps')(secondes(t), t <= 4.5 ? 0 : t <= 6.5 ? 1 : 2), 'mecano');
        await jeu.dire(jeu.tx(record ? (avant == null ? 'locoRecord1' : 'locoRecord') : 'locoRecordNon')(secondes(record ? t : avant)));
      } else {
        jeu.son('oiseau/rate');
        await jeu.attendre(700);
        await jeu.dire(jeu.tx(issue === 'lent' ? 'locoLent' : 'locoTrop'), 'mecano');
        loco.etat.cap = TOUR.de;
      }
      jeu.chrono(null);
      if (issue === 'ok' && !vus.train) { await exploit(jeu, 'train'); await comp(jeu, 'locoCompagnon'); }
      const encore = await jeu.choisir(jeu.tx('locoEncore'), [jeu.t('oui'), jeu.t('non')], 'mecano');
      if (encore !== 0) break;
    }
    // (la caméra reste sur la locomotive jusqu'au bout : on ne la rend qu'ici, le voyageur tourné vers le mécanicien)
    jeu.placer(LOCO.x + 1.7, 99.3, PI / 2);
    jeu.cadrer(null);
  };
  const iBancs = interactionsBancs(bancs);
  // (le bain de pieds de la promenade du ciel : s'y asseoir donne le tampon)
  {
    const b = bancs.find((q) => q.ciel), it = iBancs[bancs.indexOf(b)];
    it.tampon = 'sora';
    it.action = async (jeu) => {
      jeu.asseoirSurBanc(b);
      if (jeu.aTampon('sora')) return;
      await jeu.attendre(1400);
      await jeu.dire(jeu.txn('sora'));
      await jeu.tampon('sora');
      await comp(jeu, 'soraCompagnon');
    };
  }
  const interactions = [
    ...tenanciers.filter((t) => t.id !== 'dango').map((t) => ({ id: t.id, passant: t.id, verbe: 'parler', action: (jeu) => jeu.dire(jeu.txn(t.sorte), t.id) })),
    parler('chefGare'), parler('guide'), parler('lyceenne'), parler('papi'), parler('gamin'), parler('yukataF'), parler('yukataH'), parler('asukaYu'), parler('tsubakiYu'),
    parler('jardinier'), parler('baigneuse'), parler('photographe'), parler('promeneuse'), parler('maman'), parler('petit'), parler('miko'), parler('prieur'),
    {
      // le tireur du pousse-pousse : il emmène au pied des 135 marches du sanctuaire Isaniwa (la seconde partie du lieu)
      id: 'shafu', passant: 'shafu', verbe: 'parler',
      async action(jeu) {
        if (!jeu.peutPartir('isaniwa')) { await jeu.dire(jeu.txn('shafu'), 'shafu'); return; }
        const r = await jeu.choisir(jeu.txn('shafuPret'), [jeu.t('oui'), jeu.t('non')], 'shafu');
        if (r !== 0) { await jeu.dire(jeu.tx('shafuNon'), 'shafu'); return; }
        await jeu.dire(jeu.tx('shafuOui'), 'shafu');
        await jeu.partir('isaniwa', { moyen: 'pousse' });
      },
    },
    { id: 'mecano', passant: 'mecano', verbe: 'parler', action: tournerLaLoco },
    { id: 'tambour', passant: 'tambour', verbe: 'parler', action: (jeu) => soirOuMatin(jeu, 'tambour') },
    { id: 'dangoya', passant: 'dangoya', verbe: 'parler', tampon: 'dango', action: mangerDango },
    { id: 'fudaba', passant: 'fudaba', verbe: 'parler', tampon: 'honkan', action: prendreLeBain },
    {
      // l'horloge à automates (le tampon) : de tout son tour
      id: 'karakuri', x: HORLOGE.x, z: HORLOGE.z + 3.4, rayon: 2.0, haut: 1.6, verbe: 'regarder', vers: [HORLOGE.x, HORLOGE.z], tampon: 'karakuri',
      pres: (x, z) => { const d = Math.hypot(x - HORLOGE.x, z - HORLOGE.z) || 1; return { x: HORLOGE.x + ((x - HORLOGE.x) / d) * 3.4, z: HORLOGE.z + ((z - HORLOGE.z) / d) * 3.4 }; },
      action: spectacle,
    },
    {
      // la source de la cour (le tampon) : la pierre d'où sort l'eau chaude du ruisseau
      id: 'source', x: SOURCE.x + 1.7, z: SOURCE.z + 0.9, rayon: 2.0, haut: 1.3, verbe: 'regarder', vers: [SOURCE.x, SOURCE.z], tampon: 'asuka',
      async action(jeu) {
        await jeu.dire(jeu.txn('source'));
        if (!jeu.aTampon('asuka')) { await jeu.tampon('asuka'); await comp(jeu, 'asukaCompagnon'); }
      },
    },
    {
      // le tableau noir (le secret) : ce qu'a fait Botchan ; les trois dessins faits, le koban
      id: 'tableau', x: TABLEAU.x, z: TABLEAU.z + 1.25, rayon: 1.7, haut: 1.4, verbe: 'regarder', vers: [TABLEAU.x, TABLEAU.z],
      async action(jeu) {
        if (jeu.secretTrouve('botchan')) { await jeu.dire(jeu.tx('tableauFini')); return; }
        if (!EXPLOITS.every((e) => vus[e])) { await jeu.dire([...jeu.tx('tableau'), ...EXPLOITS.map((e) => jeu.tx(vus[e] ? `fait_${e}` : `afaire_${e}`)[0])]); return; }
        await jeu.dire(jeu.tx('tableauTrois'));
        await comp(jeu, 'botchanCompagnon');
        await jeu.dire(jeu.tx('botchanKoban'));
        await jeu.trouverSecret('botchan');
      },
    },
    // ---- ce qu'on regarde
    { id: 'sagiishi', x: -52, z: 96.3, rayon: 1.7, haut: 1.2, verbe: 'regarder', vers: [-52, 94.5], action: (jeu) => jeu.dire(jeu.tx('sagiishi')) },
    { id: 'shiki', x: -48.2, z: 84.3, rayon: 1.6, haut: 1.4, verbe: 'regarder', vers: [-47.5, 82.5], action: (jeu) => jeu.dire(jeu.tx('shiki')) },
    { id: 'yugama', x: -54.9, z: 86.5, rayon: 1.3, haut: 1.3, verbe: 'regarder', vers: [-58.5, 86.5], action: (jeu) => jeu.dire(jeu.tx('yugama')) },
    { id: 'haiku', x: -80.5, z: 95.2, rayon: 1.5, haut: 1.2, verbe: 'lire', vers: [-80.5, 96.6], action: (jeu) => jeu.dire(jeu.tx('haiku')) },
    { id: 'plan', x: -101.5, z: 96.3, rayon: 1.5, haut: 1.4, verbe: 'lire', vers: [-101.5, 97.6], action: (jeu) => jeu.dire(jeu.tx('plan')) },
    { id: 'tama', x: 0.75, z: -16.5, rayon: 1.8, haut: 1.3, verbe: 'regarder', vers: [0.75, -14.25], action: (jeu) => jeu.dire(jeu.tx('tama')) },
    { id: 'stele', x: -125.6, z: -29.9, rayon: 1.5, haut: 1.4, verbe: 'regarder', vers: [-126.2, -31.5], action: (jeu) => jeu.dire(jeu.tx('stele')) },
    {
      // la table d'orientation de la promenade : les toits de la Honkan, la tour du tambour et son héron
      id: 'table', x: 22, z: 46.95, rayon: 1.5, haut: 1.3, verbe: 'regarder', vers: [22, 45.75],
      async action(jeu) {
        jeu.cacherVoyageur(true);
        jeu.cadrer({ de: [21, YS + 2.4, 44.6], vers: [-2, 7, 0], champ: 36 });
        await jeu.attendre(900);
        await jeu.dire(jeu.txn('table'));
        jeu.cadrer(null);
        jeu.cacherVoyageur(false);
      },
    },
    {
      // Yu Jinja : une pièce, deux claquements de mains
      id: 'priere', x: YU.x0 - 3.3, z: YU.zc, rayon: 1.5, haut: 1.3, verbe: 'prier', vers: [YU.x0, YU.zc],
      async action(jeu) {
        await jeu.prier({ dit: jeu.tx('priere') });
      },
    },
    { id: 'nakajima', x: 64.3, z: 66.4, rayon: 1.5, haut: 1.3, verbe: 'regarder', vers: [66, 68.5], action: (jeu) => jeu.dire(jeu.tx('nakajima')) },
    ...iBancs,
  ];
  const actionBete = async (jeu, b) => jeu.dire(jeu.tx(b.id) || jeu.tx(b.sorte));

  if (DX) placeDeLaHonkan();
  // La caméra d'un téléphone droit ; sur la place de la Honkan elle recule et lève un peu les yeux : les toits, la tour, le héron et la porte tiennent ensemble dans l'image.
  // (selon l'endroit où l'on est, sans à-coup ; balade.js relit ce cadre à chaque image)
  const CADRE = { champ: 68, distance: 5.6, tangage: 0.12, haut: 1.35, large: { champ: 54, distance: 6.6, tangage: 0.11, haut: 1.0 } }; // (large : un ordinateur, un téléphone couché)
  if (DX) animes.push({ objet: new THREE.Group(), maj(dt, temps, c) {
    const { x, z } = c.joueur, k = lisse(-39, -34.5, x) * (1 - lisse(-23, -20.4, x)) * lisse(-31, -26, z) * (1 - lisse(15.5, 21, z));
    CADRE.distance = 5.6 + 2.8 * k; CADRE.tangage = 0.12 - 0.07 * k; CADRE.haut = 1.35 + 0.75 * k;
    CADRE.large.distance = 6.6 + 2.6 * k; CADRE.large.tangage = 0.11 - 0.06 * k; CADRE.large.haut = 1.0 + 0.65 * k;
    return [];
  } });
  if (DX) maillageVapeur();
  finirDecor();
  const depart = DX ? { ...DEPART_DOUX } : { x: -110, z: 92, cap: PI * 0.75 };
  return {
    ...infos, textes: TEXTES,
    objets, monde, terrain, etiquettes, passants, fontaines: fontaine ? fontaine.eaux() : [], daims: [], interactions, actionDaim: null, vapeurs, bancs, lumieres, actionBete, animes,
    secret: 'botchan', marchand: MARCHAND, tour: TOUR,
    // (les talents en balade, talents.js : le mandarinier de Pon sur la place, le baquet de Chapu dans la cour des deux bains, la lanterne de
    // Saya dans la cour de Yu Jinja ; des endroits inventés pour le jeu)
    talents: [DX ? { id: 'pon', x: -65.4, z: 94.8 } : { id: 'pon', x: -59.0, z: 95.0 }, { id: 'chapu', x: -113.65, z: -26.5 }, { id: 'saya', x: 47.5, z: 55.2, ry: -PI / 2 }],
    // le concours de fête (concours.js) : l'estrade au sud de la place Hōjōen, le dos à la rue, tournée vers la place (le nord) ; ses trois
    // juges (ceux de concours.js, qui vont de fête en fête), dans l'ordre des épreuves : le rythme (c'est à lui qu'on parle pour monter sur
    // scène), le saut, le charme
    concours: {
      x: -90, z: 97.6, cap: PI,
    },
    // Sumi : sur la place de la gare, dans la fourche entre le chemin de la galerie et celui de l'horloge (à trois pas et demi de chacun), sa toile
    // tournée vers l'arrivée ; son tableau : le mécanicien du train de Botchan
    peintre: DX ? { x: -90.9, z: 88.6, cap: -1.08, tableau: 'untenshi' } : { x: -97, z: 85.6, cap: -1.11, tableau: 'untenshi' },
    sons: ['cloche', 'creux', 'plouf', 'pschitt', 'pinceau', 'saisen', 'claque', 'oiseau/top', 'oiseau/depart', 'oiseau/arrivee', 'oiseau/rate'],
    // (les feux d'artifice : au nord de la Honkan, vus de la place et de la promenade)
    feux: { x: 20, y: 0, z: -120, large: 90, haut: [70, 105], echelle: 1.5, loin: 190 },
    // (les bêtes : un chat roux qui dort sur la promenade, un chat pie dans la cour du sanctuaire ; des milans au-dessus de la colline)
    betes: {
      chats: [{ id: 'chatRoux', x: 24.6, z: 54.6, cap: 2.4, robe: 'roux', dort: true }, { id: 'chatPie', x: 49.2, z: 57.4, cap: -0.8, robe: 'pie' }],
      milans: [{ x: 50, z: 70, r: 38, h: 52, sens: 1 }],
    },
    aspectSol: (x, z, h) => aspectSol(P, x, z, h),
    solDetaille, ...(DX ? { trouSol, courants: courants(), nuagesLeve: 60 } : {}),
    etendue: DX ? ETENDUE_DOUCE : ETENDUE,
    vent: { dir: [0.7, 0.5], force: 0.5 }, oiseaux: ['milan', 'uguisu'], ambiances: ['insectes'],
    brume: [220, 2400],
    flou: [140, 520],
    soleil: [0.52, 0.72, 0.46],
    depart, cadre: DX ? CADRE : null, // (la caméra d'un téléphone droit)
    // (où l'on descend du pousse-pousse en revenant du sanctuaire : devant lui, sur la place)
    arrivee: { x: POUSSE.x - 0.4, z: POUSSE.z - 2.6, cap: -PI / 2 },
    photos: {
      heros: { x: -30, z: 2, cap: PI / 2, lacet: 0.3, tangage: 0.2, distance: 6.2 },
      perso: { x: depart.x, z: depart.z, cap: depart.cap, lacet: 0, tangage: 0.12, distance: 4.4 },
    },
  };
}

// ---------------------------------------------------------------- Les formes du décor (k : { THREE, P, a, les couleurs… })
/**
 * Une face d'un corps de bâtiment B = [x0, x1, z0, z1] ('n', 's', 'e', 'o') : F(u, y, e, o) → la pose d'une pièce (u : le long de la face, de
 * gauche à droite vue de dehors, depuis son milieu ; e : de combien la pièce sort du mur ; son x le long de la face, son z vers dehors) ;
 * F.l : sa longueur.
 */
export function faceDe(B, cote) {
  const [x0, x1, z0, z1] = B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const F = cote === 's' ? (u, y, e = 0, q = {}) => ({ ordre: 'YXZ', ...q, x: cx + u, y, z: z1 + e, ry: 0 })
    : cote === 'n' ? (u, y, e = 0, q = {}) => ({ ordre: 'YXZ', ...q, x: cx - u, y, z: z0 - e, ry: PI })
      : cote === 'e' ? (u, y, e = 0, q = {}) => ({ ordre: 'YXZ', ...q, x: x1 + e, y, z: cz - u, ry: PI / 2 })
        : (u, y, e = 0, q = {}) => ({ ordre: 'YXZ', ...q, x: x0 - e, y, z: cz + u, ry: -PI / 2 });
  F.l = cote === 's' || cote === 'n' ? x1 - x0 : z1 - z0;
  return F;
}

/**
 * Un pan de mur à pans de bois, de u0 à u1 et de y0 à y1 sur la face F, en n travées : les poteaux et les deux lisses de bois sombre devant le
 * plâtre ; dans chaque travée, selon la sorte : 'platre' (rien), 'shoji' (le papier et ses croisillons, qui s'éclaire la nuit), 'vitre'
 * (les carreaux), 'koshi' (une fenêtre de papier derrière une claire-voie de bois), 'planches'.
 */
export function colombage(k, F, u0, u1, y0, y1, n, sorte) {
  const { a, P, BOIS, BOIS_C } = k, l = (u1 - u0) / n, h = y1 - y0, ym = (y0 + y1) / 2, papier = (i) => k.papier?.(i, y0) ?? P.shoji; // (k.papier : la couleur de chaque fenêtre ; la Honkan, style doux)
  for (let i = 0; i <= n; i++) a.boite(0.17, h + 0.16, 0.12, BOIS, F(u0 + i * l, ym, 0.035));
  a.boite(u1 - u0 + 0.17, 0.16, 0.13, BOIS, F((u0 + u1) / 2, y0, 0.04)).boite(u1 - u0 + 0.17, 0.16, 0.13, BOIS, F((u0 + u1) / 2, y1, 0.04));
  if (sorte === 'platre') return;
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 0.5) * l, lf = l - 0.17, hf = h - 0.16;
    if (sorte === 'planches') { a.boite(lf, hf, 0.05, BOIS_C, F(u, ym, 0.015, { nuance: 0.04 })); continue; }
    if (sorte === 'koshi') {
      // (une fenêtre dans le haut de la travée, sa claire-voie de barreaux serrés)
      const hw = Math.min(1.3, hf * 0.62), yw = y1 - 0.2 - hw / 2, lw = Math.min(lf - 0.2, 2.2);
      a.boite(lw, hw, 0.05, papier(i), F(u, yw, 0.015, { trait: false }));
      a.boite(lw + 0.14, 0.09, 0.09, BOIS, F(u, yw - hw / 2, 0.04)).boite(lw + 0.14, 0.09, 0.09, BOIS, F(u, yw + hw / 2, 0.04));
      const nb = Math.max(3, Math.round(lw / 0.17));
      for (let j = 0; j <= nb; j++) a.boite(0.045, hw, 0.05, P.shojiCadre, F(u - lw / 2 + (j * lw) / nb, yw, 0.05, { trait: false }));
      continue;
    }
    a.boite(lf, hf, 0.05, sorte === 'vitre' ? P.vitreVille : papier(i), F(u, ym, 0.015, { trait: false }));
    // (les croisillons : un ou deux montants, une ou deux traverses)
    const nv = lf > 1.5 ? 2 : 1;
    for (let j = 1; j <= nv; j++) a.boite(0.04, hf, 0.03, P.shojiCadre, F(u - lf / 2 + (j * lf) / (nv + 1), ym, 0.045, { trait: false }));
    for (const t of sorte === 'vitre' ? [0.5] : [0.33, 0.67]) a.boite(lf, 0.035, 0.03, P.shojiCadre, F(u, y0 + 0.08 + hf * t, 0.045, { trait: false }));
  }
}

/** Un balcon le long d'une face : son plancher à la hauteur y, qui sort de d ; sa rambarde de bois (les poteaux, deux lisses, les barreaux). */
export function balcon(k, F, u0, u1, y, d) {
  const { a, BOIS } = k, l = u1 - u0, um = (u0 + u1) / 2;
  a.boite(l - 0.012, 0.1, d + 0.1, BOIS, F(um, y - 0.05, d / 2 - 0.05, { nuance: 0.03 }));
  a.boite(l, 0.08, 0.09, BOIS, F(um, y + 0.78, d - 0.05)).boite(l, 0.06, 0.06, BOIS, F(um, y + 0.2, d - 0.05, { trait: false }));
  const n = Math.max(2, Math.round(l / 1.9));
  for (let i = 0; i <= n; i++) a.boite(0.1, 0.9, 0.1, BOIS, F(u0 + (i * l) / n, y + 0.42, d - 0.05));
  const nb = Math.round(l / 0.32);
  for (let i = 0; i <= nb; i++) a.boite(0.035, 0.56, 0.035, BOIS, F(u0 + (i * l) / nb, y + 0.5, d - 0.05, { trait: false }));
  // (les bouts : la rambarde revient au mur)
  for (const u of [u0, u1]) a.boite(0.08, 0.08, d, BOIS, F(u, y + 0.78, d / 2 - 0.05));
}

/** Un auvent (庇) le long d'une face : une plaque en pente, de la hauteur y contre le mur, qui sort de d et descend de bas ; de cuivre, ou de tuiles. */
export function auvent(k, F, u0, u1, y, d, bas, opt = {}) {
  const { a, CUIVRE, CUIVRE_F, TUILE, TUILE_B, BOIS } = k, ang = Math.atan2(bas, d), lp = Math.hypot(bas, d), um = (u0 + u1) / 2;
  // (la plaque s'arrête 6 mm avant chaque bout : au coin d'un mur, son bout était dans le plan de l'autre face ; la rive : 1,5 cm plus haut qu'elle)
  a.boite(u1 - u0 - 0.012, 0.09, lp + 0.1, opt.tuile ? TUILE : CUIVRE, F(um, y - bas / 2, d / 2 - 0.05, { rx: ang, nuance: 0.03, ...(k.patine && !opt.tuile ? { parSommet: k.patine(y - bas, bas) } : {}) }));
  a.boite(u1 - u0 + 0.04, 0.12, 0.1, opt.tuile ? TUILE_B : CUIVRE_F, F(um, y - bas - 0.005, d - 0.03, { rx: ang }));
  // (ses chevrons, dessous)
  const n = Math.max(2, Math.round((u1 - u0) / 1.3));
  for (let i = 0; i <= n; i++) a.boite(0.09, 0.1, lp - 0.1, BOIS, F(u0 + 0.1 + (i * (u1 - u0 - 0.2)) / n, y - bas / 2 - 0.1, d / 2 - 0.08, { rx: ang, trait: false }));
}

/**
 * Un pignon cintré (唐破風, karahafu) sur une face : en u, ses deux bouts à la hauteur y, large de w, qui sort de d ; son toit de cuivre en cloche,
 * sa rive épaisse, son tympan de plâtre, sa poutre et (sauf sansPoteaux) ses deux poteaux sur leur dé de pierre ; un épi de vert-de-gris.
 */
export function karahafu(k, F, u, y, w, d, opt = {}) {
  const { a, THREE, CUIVRE, CUIVRE_F, BOIS, PLATRE, VERT_GRIS, GRANIT_F } = k, hk = opt.hk ?? w * 0.21;
  const courbe = (x) => hk * (0.5 + 0.5 * Math.cos(Math.max(-1, Math.min(1, x / (w / 2))) * PI));
  const plier = (x, yy, z) => [x, yy + courbe(x), z];
  a.piece(new THREE.BoxGeometry(w, 0.1, d + 0.3, 20, 1, 1), CUIVRE, F(u, y + 0.07, d / 2 - 0.15, { deformer: plier, nuance: 0.03, ...(k.patine ? { parSommet: k.patine(y + 0.12, hk) } : {}) }));
  a.piece(new THREE.BoxGeometry(w + 0.12, 0.3, 0.16, 20, 1, 1), CUIVRE_F, F(u, y, d + 0.03, { deformer: plier }));
  a.piece(new THREE.BoxGeometry(w - 0.5, 1, 0.1, 20, 1, 1), PLATRE, F(u, y - 0.1, d - 0.32, { deformer: (x, yy, z) => [x, (yy + 0.5) * Math.max(0.02, courbe(x) + 0.08), z] }));
  a.boite(w - 0.24, 0.24, 0.22, BOIS, F(u, y - 0.2, d - 0.3));
  a.boite(0.16, hk * 0.7, 0.12, BOIS, F(u, y + hk * 0.35, d - 0.26, { trait: false }));
  a.piece(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 6), VERT_GRIS, F(u, y + hk + 0.02, d + 0.12, { rx: PI / 2, trait: false }));
  if (opt.sansPoteaux) {
    // (posé sur un avant-toit : deux consoles vers le mur)
    for (const s of [-1, 1]) a.boite(0.14, 0.14, d, BOIS, F(u + s * (w / 2 - 0.3), y - 0.2, d / 2 - 0.15));
    return;
  }
  const g = opt.gros ? 0.3 : 0.22, sol = opt.sol ?? 0;
  for (const s of [-1, 1]) {
    a.boite(g, y - 0.3 - sol, g, BOIS, F(u + s * (w / 2 - 0.55), (y - 0.3 + sol) / 2, d - 0.3));
    a.boite(g + 0.16, 0.18, g + 0.16, GRANIT_F, F(u + s * (w / 2 - 0.55), sol + 0.09, d - 0.3));
    a.boite(0.16, 0.18, d - 0.3, BOIS, F(u + s * (w / 2 - 0.55), y - 0.42, (d - 0.3) / 2));
  }
}

/**
 * Un toit à croupes et pignons (入母屋) sur les murs B, dont le haut est à y : quatre pans, puis, en haut, deux pans entre deux pignons
 * blancs ; le faîtage et ses deux bouts. opt : axe ('x' ou 'z' : le faîte), deb (le débord), retrait et h (les quatre pans du bas),
 * hg (la hauteur des pignons), cuivre (au lieu des tuiles grises).
 */
export function irimoya(k, B, y, opt = {}) {
  const { a, TUILE, TUILE2, TUILE_B, CUIVRE, CUIVRE2, CUIVRE_F, PLATRE, BOIS, VERT_GRIS } = k;
  const [x0, x1, z0, z1] = B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, enX = opt.axe !== 'z', ry = enX ? 0 : PI / 2, c = Math.cos(ry), s = Math.sin(ry);
  const R = (lx, ly, lz, q = {}) => ({ ordre: 'YXZ', ...q, x: cx + lx * c + lz * s, y: ly, z: cz - lx * s + lz * c, ry: ry + (q.ry || 0) });
  const W = enX ? x1 - x0 : z1 - z0, D = enX ? z1 - z0 : x1 - x0, deb = opt.deb ?? 1.2, Lt = W + 2 * deb, Pt = D + 2 * deb, t = opt.retrait ?? 3, h = opt.h ?? 1.4, hg = opt.hg ?? 1.8;
  const [t1, t2, tb] = opt.cuivre ? [CUIVRE, CUIVRE2, CUIVRE_F] : [TUILE, TUILE2, TUILE_B];
  a.toitJapon(Lt, Pt, h, 0, { ...R(0, y + 0.3, 0), retrait: t, tuile: t1, tuile2: t2, bord: tb, rangs: Math.round(Lt / 1.1), releve: opt.releve ?? 0.26, epaisseur: 0.09, murs: { l: W / 2, p: D / 2, y: -0.3, c: opt.cmur ?? PLATRE } });
  // (les deux pans du haut : deux plaques qui dépassent les pignons de 30 cm ; les pignons blancs en retrait dessous, leur poinçon, leurs rives)
  const lt = Lt / 2 - t, pt = Pt / 2 - t, yh = y + 0.3 + h - 0.04, ang = Math.atan2(hg, pt), Lp = Math.hypot(hg, pt) + 0.35;
  for (const sens of [1, -1]) a.boite(2 * lt + 0.7, 0.12, Lp, t1, R(0, yh + hg / 2 + 0.03 - 0.07 * Math.sin(ang), sens * (pt / 2 + 0.07 * Math.cos(ang)), { rx: sens * ang, nuance: 0.03 }));
  for (const u of [-1, 1]) {
    a.pignon(0.08, hg - 0.1, 2 * pt - 0.24, PLATRE, R(u * (lt - 0.08), yh, 0));
    a.boite(0.1, hg - 0.2, 0.14, BOIS, R(u * (lt - 0.02), yh + (hg - 0.2) / 2, 0, { trait: false }));
    a.boite(0.1, 0.14, 2 * pt - 0.5, BOIS, R(u * (lt - 0.02), yh + 0.1, 0, { trait: false }));
    for (const sens of [1, -1]) a.boite(0.1, 0.2, Lp - 0.1, BOIS, R(u * (lt + 0.31), yh + hg / 2 - 0.12 - 0.07 * Math.sin(ang), sens * (pt / 2 + 0.07 * Math.cos(ang)), { rx: sens * ang }));
    a.piece(new k.THREE.CylinderGeometry(0.2, 0.2, 0.07, 6), opt.epi ?? VERT_GRIS, R(u * (lt + 0.37), yh + hg - 0.42, 0, { rz: PI / 2, trait: false }));
  }
  a.boite(2 * lt + 1.0, 0.3, 0.38, tb, R(0, yh + hg + 0.1, 0));
  for (const u of [-1, 1]) a.boite(0.22, 0.5, 0.5, opt.epi ?? VERT_GRIS, R(u * (lt + 0.5), yh + hg + 0.16, 0));
}

/** Une fenêtre en cloche (花頭窓) : son cadre sombre, son papier en ogive. q : sa pose (son milieu). */
function fenetreCloche(k, q) {
  const { a, P, BOIS, THREE } = k, c = Math.cos(q.ry), s = Math.sin(q.ry), av = (e) => ({ x: q.x + e * s, z: q.z + e * c });
  a.boite(1.0, 1.5, 0.06, BOIS, { ...q });
  a.boite(0.7, 0.8, 0.05, P.shoji, { ...q, ...av(0.03), y: q.y - 0.25, trait: false });
  a.piece(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 14), P.shoji, { ...q, ...av(0.03), y: q.y + 0.15, rx: PI / 2, sy: 1.25, trait: false });
  a.boite(0.035, 1.3, 0.03, P.shojiCadre, { ...q, ...av(0.065), y: q.y - 0.05, trait: false });
}

/** La boule de l'eau chaude (湯玉, l'emblème des bains) : un rond et sa pointe. q : sa pose ; r : son rayon. */
function yudama(k, q, r, c) {
  const { a, THREE } = k;
  a.piece(new THREE.CylinderGeometry(r, r, 0.012, 14), c, { ...q, rx: PI / 2, trait: false });
  a.piece(new THREE.CylinderGeometry(0.001, r * 0.55, r * 0.9, 3), c, { ...q, y: q.y + r * 1.1, sz: 0.05, trait: false });
}

/** Un héron blanc (白鷺), debout en x, y, z, tourné vers cap ; s : sa taille (1 : 80 cm) ; ailes : ouvertes. */
function heron(k, x, y, z, s, cap, ailes) {
  if (DOUX && SCULPTURES) return poserStatue(k.THREE, k.a, ailes ? 'heronVol' : 'heron', (lx, ly, lz) => (ly < 0.37 ? '#4a4a4e' : lz > 0.225 && ly > 0.78 ? '#e0a83a' : '#f7f5ee'), { x, y, z, ry: cap, s });
  const { a, repere, BLANC } = k, R = repere(x, z, cap), JAUNE = '#e0a83a', GRIS = '#4a4a4e';
  const pt = (lx, ly, lz) => { const q = R(lx * s, 0, lz * s); return [q.x, y + ly * s, q.z]; };
  for (const sx of [-1, 1]) a.baton(pt(sx * 0.05, 0, 0), pt(sx * 0.04, 0.34, 0.02), 0.012 * s, GRIS, 5, { trait: false });
  a.ovale(0.16 * s, BLANC, R(0, y + 0.44 * s, -0.02 * s, { sx: 0.72, sy: 0.82, sz: 1.3, rx: -0.35 }), 10);
  a.tube([pt(0, 0.5, 0.14), pt(0, 0.62, 0.22), pt(0, 0.72, 0.15), pt(0, 0.82, 0.17)], 0.03 * s, BLANC, { cotes: 6, pas: 10 });
  a.ovale(0.05 * s, BLANC, R(0, y + 0.84 * s, 0.19 * s, { sz: 1.2 }), 8);
  a.baton(pt(0, 0.84, 0.23), pt(0, 0.8, 0.4), 0.012 * s, JAUNE, 5, { trait: false });
  if (ailes) for (const sx of [-1, 1]) {
    a.boite(0.5 * s, 0.03 * s, 0.26 * s, BLANC, R(sx * 0.3 * s, y + 0.62 * s, -0.04 * s, { rz: sx * 0.55, nuance: 0.02 }));
    a.boite(0.34 * s, 0.025 * s, 0.2 * s, BLANC, R(sx * 0.66 * s, y + 0.78 * s, -0.08 * s, { rz: sx * 0.2, nuance: 0.02 }));
  }
}

/** La grille de fonte de la Honkan, de (x0, z0) à (x1, z1) : ses barreaux noirs, ses boules, et sur un poteau sur trois un héron blanc. */
function grilleHerons(k, x0, z0, x1, z1) {
  const { a, FONTE, GRANIT_F } = k, l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.round(l / 1.7), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
  a.boite(l, 0.28, 0.3, GRANIT_F, { x: xm, y: 0.14, z: zm, ry, nuance: 0.03 });
  for (const y of [0.42, 1.05]) a.boite(l, 0.05, 0.05, FONTE, { x: xm, y, z: zm, ry, trait: false });
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
    a.boite(0.09, 1.0, 0.09, FONTE, { x, y: 0.78, z, ry }).boule(0.075, FONTE, { x, y: 1.34, z, trait: false }, 1);
    if (i % 3 === 1) heronFonte(k, x, 1.4, z, ry + PI);
  }
  const nb = Math.round(l / 0.17), saut = Math.round(nb / n);
  for (let i = 0; i <= nb; i++) if (i % saut) a.boite(0.025, 0.63, 0.025, FONTE, { x: x0 + ((x1 - x0) * i) / nb, y: 0.735, z: z0 + ((z1 - z0) * i) / nb, ry, trait: false });
}
/** Un petit héron blanc de fonte, sur un poteau de la grille. */
function heronFonte(k, x, y, z, cap) {
  const { a, repere, BLANC } = k, R = repere(x, z, cap);
  a.ovale(0.09, BLANC, R(0, y + 0.13, 0, { sx: 0.7, sy: 0.9, sz: 1.3, rx: -0.4 }), 8);
  const q0 = R(0, 0, 0.07), q1 = R(0, 0, 0.12), q2 = R(0, 0, 0.2);
  a.baton([q0.x, y + 0.2, q0.z], [q1.x, y + 0.36, q1.z], 0.02, BLANC, 5, { trait: false }).boule(0.032, BLANC, { x: q1.x, y: y + 0.38, z: q1.z, trait: false }, 0);
  a.baton([q1.x, y + 0.38, q1.z], [q2.x, y + 0.35, q2.z], 0.009, '#e0a83a', 4, { trait: false }).baton([x, y - 0.06, z], [x, y + 0.06, z], 0.012, '#4a4a4e', 4, { trait: false });
}

/** Une petite clôture : des poteaux de pierre, deux barres de fer. */
function cloture(k, x0, z0, x1, z1) {
  const { a, FONTE, GRANIT_F } = k, l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(l / 2.1));
  for (let i = 0; i <= n; i++) a.boite(0.2, 0.8, 0.2, GRANIT_F, { x: x0 + ((x1 - x0) * i) / n, y: 0.4, z: z0 + ((z1 - z0) * i) / n, ry });
  for (const y of [0.34, 0.62]) a.boite(l, 0.05, 0.05, FONTE, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, ry, trait: false });
}

/**
 * Le pousse-pousse (人力車) : sa caisse noire, son siège rouge, sa capote repliée derrière le dossier, ses deux grandes roues à rayons, ses brancards
 * et leur béquille. k : { THREE, a, repere, NOIR } ; x, z, cap : où il est, vers où il regarde. Sans rien qui arrête : au lieu de le poser.
 * (Dōgo Onsen et le sanctuaire Isaniwa : le même, aux deux bouts de la course.)
 */
export function poussePousse(k, x, z, cap) {
  const { THREE, a, repere, NOIR } = k, R = repere(x, z, cap);
  for (const s of [-1, 1]) {
    a.piece(new THREE.TorusGeometry(0.5, 0.03, 6, 20), NOIR, R(s * 0.52, 0.53, 0, { ry: PI / 2 })).cylindre(0.06, 0.06, 0.1, 8, NOIR, R(s * 0.52, 0.53, 0, { rz: PI / 2 }));
    for (let i = 0; i < 6; i++) { const t = (i * PI) / 6; const p0 = R(s * 0.52, 0.53 - Math.cos(t) * 0.5, -Math.sin(t) * 0.5), p1 = R(s * 0.52, 0.53 + Math.cos(t) * 0.5, Math.sin(t) * 0.5); a.baton([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.012, '#8a8a8e', 4, { trait: false }); }
    const b0 = R(s * 0.36, 0.72, 0.3), b1 = R(s * 0.36, 0.86, 1.75); a.baton([b0.x, b0.y, b0.z], [b1.x, b1.y, b1.z], 0.025, NOIR, 6);
  }
  const t0 = R(-0.36, 0.86, 1.75), t1 = R(0.36, 0.86, 1.75); a.baton([t0.x, t0.y, t0.z], [t1.x, t1.y, t1.z], 0.025, NOIR, 6);
  const s0 = R(0, 0.86, 1.75), s1 = R(0, 0.02, 1.62); a.baton([s0.x, s0.y, s0.z], [s1.x, s1.y, s1.z], 0.02, NOIR, 5);
  a.boite(0.84, 0.3, 0.66, NOIR, R(0, 0.82, -0.02)).boite(0.78, 0.1, 0.56, '#b8322a', R(0, 1.0, 0.0, { trait: false })).boite(0.84, 0.62, 0.1, NOIR, R(0, 1.25, -0.33, { rx: -0.14 })).boite(0.76, 0.5, 0.05, '#b8322a', R(0, 1.27, -0.27, { rx: -0.14, trait: false }));
  for (const s of [-1, 1]) a.boite(0.05, 0.3, 0.6, NOIR, R(s * 0.42, 1.08, -0.02));
  a.boite(0.8, 0.05, 0.36, NOIR, R(0, 0.62, 0.42));
  // (la capote repliée derrière le dossier)
  a.cylindre(0.14, 0.14, 0.86, 8, '#3a3a40', R(0, 1.5, -0.45, { rz: PI / 2 }));
}

/**
 * Un immeuble de la ville (un ryokan, un hôtel, une maison de commerce) : son emprise, sa hauteur ; vers : la face qu'on voit de la
 * rue ('n', 's', 'e', 'o'), qui porte les fenêtres et l'auvent ; loin : on n'y va pas (pas de chevrons). Un toit de tuiles posé sur ses murs, ou une terrasse à acrotère.
 */
export function immeuble(o, a, x0, x1, z0, z1, h, graine, vers, loin = false) {
  const { P, hasard, CREPIS, BOIS, TUILE, TUILE2, TUILE_B, NOIR } = o;
  const l = x1 - x0, p = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const mur = CREPIS[Math.floor(hasard(graine, 3) * CREPIS.length)], moderne = hasard(graine, 5) > 0.55 && !o.bains; // (o.bains, le style doux de Dōgo : une ville de bains, des toits de tuiles et du bois, plus de terrasses de béton)
  a.boite(l, h, p, mur, { x: cx, y: h / 2, z: cz, nuance: 0.02 });
  if (moderne) {
    // (une terrasse : l'acrotère, un local technique)
    a.boite(l + 0.3, 0.5, p + 0.3, '#b9b4a8', { x: cx, y: h + 0.25, z: cz, nuance: 0.02 });
    a.boite(Math.min(4, l * 0.3), 1.6, Math.min(3, p * 0.3), '#c9c5ba', { x: cx + l * 0.18, y: h + 1.3, z: cz, nuance: 0.02 });
  } else {
    a.toitJapon(l + 1.3, p + 1.3, Math.min(3.2, 1.6 + 0.12 * Math.min(l, p)), 0.38, { x: cx, y: h + 0.3, z: cz, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 12, releve: 0.1, epaisseur: 0.07, murs: { l: l / 2, p: p / 2, y: -0.3, c: mur }, chevrons: loin ? false : { pas: 0.62 } });
  }
  // la face de la rue : des rangs de fenêtres, un auvent au rez-de-chaussée
  const F = faceDe([x0, x1, z0, z1], vers), large = F.l, etages = Math.max(1, Math.floor((h - 3.2) / 2.9)), n = Math.max(2, Math.floor(large / 3.1));
  // (V3, le style doux : la façade bâtie travée par travée ; de loin, celle d'avant suffit)
  if (o.doux && !loin) {
    facadeImmeuble(o, a, F, [x0, x1, z0, z1], vers, etages, n, moderne, graine);
    for (const c of flancsLibres([x0, x1, z0, z1], vers, o.voisins || [])) flancImmeuble(o, a, faceDe([x0, x1, z0, z1], c), h, etages, moderne, graine);
    return;
  }
  for (let e = 0; e < etages; e++) {
    const y = 4.4 + e * 2.9;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * (large / n);
      a.boite(large / n - 1.0, 1.5, 0.1, BOIS, F(u, y, 0.02));
      a.boite(large / n - 1.16, 1.34, 0.06, hasard(graine + i, e + 9) > 0.3 ? P.shoji : P.vitreVille, F(u, y, 0.055, { trait: false }));
    }
  }
  // (le rez-de-chaussée : un soubassement sombre, un auvent, une porte)
  a.boite(large - 0.6, 2.9, 0.1, moderne ? '#8f8a80' : BOIS, F(0, 1.5, 0.02, { nuance: 0.03 }));
  // (sa hauteur varie de 2 cm d'un immeuble à l'autre : au coin de deux rues, deux auvents se croisaient à la même hauteur)
  a.boite(large - 0.2, 0.16, 1.0, moderne ? NOIR : TUILE_B, F(0, 3.15 + (hasard(graine, 17) - 0.5) * 0.05, 0.45));
  a.boite(1.7, 2.2, 0.06, moderne ? P.vitreVille : P.shoji, F((hasard(graine, 13) - 0.5) * large * 0.4, 1.15, 0.065, { trait: false }));
}

/** Ce que vend chaque sorte de boutique de la galerie : [son enseigne, son comptoir ('vitrine', 'table', 'gradins', 'caisses' ; rien : fermée), son noren]. */
const MARCHANDISES = {
  tarte: ['タルト', 'vitrine', '#8a3a2e'], mikan: ['みかん', 'caisses', '#e08a2a'], serviettes: ['今治タオル', 'table', '#3a6a9a'],
  kasuri: ['伊予かすり', 'table', '#2c3e66'], bambou: ['竹細工', 'gradins', '#5a7a4a'], tobe: ['砥部焼', 'gradins', '#3a5a9a'],
  souvenirs: ['おみやげ', 'table', '#a8322a'], glaces: ['ソフトクリーム', 'vitrine', '#c8607a'], jus: ['みかんジュース', 'vitrine', '#e08a2a'],
  the: ['お茶', 'vitrine', '#4a6a3a'], accueil: ['観光案内所', 'vitrine', null], dango: ['坊っちゃん団子', null, '#7a4a2e'],
  ryokan: ['旅館', null, '#3a4a6a'], gacha: ['ガチャ', null, null], casiers: ['コインロッカー', null, null], rideau: [null, null, null],
};
const PASTELS = ['#f4f1e8', '#bcd4e6', '#f2c6c6', '#cfe3c4', '#f3e2a6', '#d7c6e6'];
const VIFS = ['#c8402c', '#2f6ab0', '#e8b23a', '#3f8a4a', '#d86a8a', '#f4f0e6'];

/** Une brochette de Botchan dango : trois boulettes (matcha, œuf, azuki) sur leur pique. s : le rayon d'une boulette ; ry : le sens de la pique. */
function brochette(k, x, y, z, s, ry) {
  const { a } = k, c = Math.cos(ry), sn = Math.sin(ry);
  ['#7fae4a', '#f0d878', '#8a5a3c'].forEach((col, i) => a.boule(s, col, { x: x + (i - 1) * s * 1.9 * c, y: y + s, z: z - (i - 1) * s * 1.9 * sn, trait: false }, 1));
  a.baton([x - s * 3.2 * c, y + s, z + s * 3.2 * sn], [x + s * 5.4 * c, y + s, z - s * 5.4 * sn], s * 0.14, '#d9c8a0', 4, { trait: false });
}

/**
 * Une marchandise posée en (u, y, e) sur la face F : i, son rang (pour varier). Les sortes : voir MARCHANDISES.
 * Tout est petit et sans trait.
 */
function marchandise(k, F, sorte, i, u, y, e) {
  const { a, THREE, hasard } = k, q = (du, dy, de, o = {}) => F(u + du, y + dy, e + de, { trait: false, ...o });
  const pile = (n, w, h, d, cs) => { for (let j = 0; j < n; j++) a.boite(w - j * 0.006, h, d - j * 0.006, cs[(i + j) % cs.length], q(0, h / 2 + j * h, 0, { nuance: 0.02 })); };
  if (sorte === 'tarte') {
    if (i % 2) { pile(2 + (i % 3), 0.3, 0.07, 0.2, ['#f6f0e2', '#f0e6d0']); a.boite(0.31, 0.02, 0.06, '#b83a2e', q(0, 0.07 * (2 + (i % 3)) + 0.004, 0)); }
    else {
      // (le gâteau roulé : la génoise, la pâte de haricot au yuzu au bout)
      a.cylindre(0.07, 0.07, 0.34, 10, '#e9c877', q(0, 0.07, 0, { rz: PI / 2 })).cylindre(0.045, 0.045, 0.35, 8, '#6a4632', q(0, 0.07, 0, { rz: PI / 2 }));
      a.boite(0.4, 0.015, 0.2, '#f6f0e2', q(0, 0.008, 0));
    }
  } else if (sorte === 'mikan' || sorte === 'jus') {
    if (sorte === 'jus' || i % 3 === 2) {
      // (trois bouteilles de jus)
      for (const d of [-0.1, 0, 0.1]) {
        const c = ['#f0a030', '#f2b84a', '#e88a2a', '#f4c860'][(i + Math.round(d * 10) + 4) % 4];
        a.cylindre(0.035, 0.04, 0.19, 8, c, q(d, 0.095, 0)).cylindre(0.016, 0.03, 0.05, 8, c, q(d, 0.215, 0)).cylindre(0.018, 0.018, 0.02, 8, '#f6f3ea', q(d, 0.25, 0));
      }
    } else {
      // (un panier de mikan)
      a.cylindre(0.17, 0.13, 0.09, 10, '#c9a55c', q(0, 0.045, 0));
      for (let j = 0; j < 7; j++) { const t = j * 2.4 + i; a.boule(0.052, j % 3 ? '#f0902a' : '#f4a436', q(Math.cos(t) * (j ? 0.09 : 0), 0.11 + (j === 0 ? 0.05 : 0), Math.sin(t) * (j ? 0.09 : 0)), 0); }
    }
  } else if (sorte === 'serviettes') {
    if (i % 3 === 1) {
      // (des serviettes roulées, en pyramide)
      for (const [du, dy] of [[-0.075, 0.07], [0.075, 0.07], [0, 0.19]]) a.cylindre(0.07, 0.07, 0.24, 10, PASTELS[(i + Math.round(du * 20) + 3) % PASTELS.length], q(du, dy, 0, { rx: PI / 2 }));
    } else pile(3 + (i % 4), 0.3, 0.045, 0.22, PASTELS);
  } else if (sorte === 'kasuri') {
    if (i % 2) {
      // (une poupée hime-daruma : rouge, ronde, son visage clair)
      a.ovale(0.09, '#c8322a', q(0, 0.1, 0, { sy: 1.15 }), 8).ovale(0.05, '#f6e9d6', q(0, 0.13, 0.055, { sz: 0.5 }), 6);
      a.boite(0.1, 0.012, 0.01, '#e2b546', q(0, 0.06, 0.088));
    } else {
      // (des rouleaux de tissu indigo à motifs blancs)
      for (const [du, dy] of [[-0.07, 0.06], [0.07, 0.06], [0, 0.165]]) {
        a.cylindre(0.06, 0.06, 0.36, 8, ['#2c3e66', '#33487a', '#27365a'][(i + Math.round(du * 20) + 3) % 3], q(du, dy, 0, { rx: PI / 2 }));
        a.cylindre(0.066, 0.066, 0.03, 8, '#e8e6dc', q(du, dy, 0.08, { rx: PI / 2 }));
      }
    }
  } else if (sorte === 'bambou') {
    if (i % 3 === 0) { a.cylindre(0.035, 0.04, 0.3, 8, '#a9b06a', q(-0.08, 0.15, 0)).cylindre(0.03, 0.035, 0.22, 8, '#b9a55c', q(0.07, 0.11, 0)); }
    else {
      // (un panier tressé, et son anse une fois sur deux)
      a.cylindre(0.14, 0.09, 0.13, 10, i % 2 ? '#c9a55c' : '#b8935a', q(0, 0.065, 0)).cylindre(0.145, 0.145, 0.02, 10, '#a8834a', q(0, 0.13, 0));
      if (i % 2) a.piece(new THREE.TorusGeometry(0.13, 0.012, 5, 10, PI), '#a8834a', q(0, 0.13, 0));
    }
  } else if (sorte === 'tobe') {
    if (i % 3 === 0) {
      // (un vase : son col, sa bande bleue)
      a.cylindre(0.05, 0.075, 0.17, 10, '#f4f4f0', q(0, 0.085, 0)).cylindre(0.03, 0.05, 0.06, 10, '#f4f4f0', q(0, 0.2, 0)).cylindre(0.071, 0.077, 0.03, 10, '#3a5a9a', q(0, 0.06, 0));
    } else if (i % 3 === 1) {
      // (une assiette debout : son décor bleu)
      a.cylindre(0.13, 0.13, 0.02, 14, '#f4f4f0', q(0, 0.14, 0, { rx: PI / 2 - 0.25 })).cylindre(0.085, 0.085, 0.022, 12, '#4a6aa8', q(0, 0.14, 0.004, { rx: PI / 2 - 0.25 })).cylindre(0.05, 0.05, 0.024, 10, '#f4f4f0', q(0, 0.14, 0.008, { rx: PI / 2 - 0.25 }));
    } else for (const d of [-0.11, 0.11]) a.cylindre(0.09, 0.05, 0.07, 10, '#f4f4f0', q(d, 0.035, 0)).cylindre(0.092, 0.084, 0.02, 10, '#3a5a9a', q(d, 0.052, 0));
  } else if (sorte === 'souvenirs') {
    if (i % 3 === 2) { a.cylindre(0.012, 0.012, 0.34, 5, '#8a8a8e', q(0, 0.17, 0)); for (let j = 0; j < 6; j++) a.boite(0.05, 0.07, 0.012, VIFS[(i + j) % VIFS.length], q(Math.cos(j * 1.05) * 0.06, 0.12 + (j % 3) * 0.08, Math.sin(j * 1.05) * 0.06)); }
    else pile(2 + (i % 3), 0.28, 0.06, 0.2, VIFS);
  } else if (sorte === 'glaces') {
    // (une glace à l'italienne dans son cornet, sur son support)
    a.cylindre(0.05, 0.014, 0.13, 8, '#d9a860', q(0, 0.105, 0)).cylindre(0.04, 0.05, 0.04, 8, '#8a8a8e', q(0, 0.02, 0));
    const c = i % 2 ? '#f6b860' : '#fff4e0';
    a.boule(0.055, c, q(0, 0.19, 0), 1).boule(0.043, c, q(0, 0.25, 0), 1);
    a.cylindre(0.002, 0.03, 0.07, 6, c, q(0, 0.315, 0));
  } else if (sorte === 'the') {
    if (i % 4 === 3) {
      // (une théière de fonte)
      a.boule(0.085, '#3a2c22', q(0, 0.075, 0, { sy: 0.8 }), 1).cylindre(0.035, 0.04, 0.02, 8, '#2f2c30', q(0, 0.145, 0)).baton([F(u + 0.07, 0, e).x, y + 0.08, F(u + 0.07, 0, e).z], [F(u + 0.15, 0, e).x, y + 0.13, F(u + 0.15, 0, e).z], 0.014, '#3a2c22', 5, { trait: false });
    } else for (const d of [-0.08, 0.08]) {
      const c = ['#3f6a44', '#2f2c30', '#8a2f2a', '#c9a55c'][(i + (d > 0 ? 1 : 0)) % 4];
      a.cylindre(0.06, 0.06, 0.15, 10, c, q(d, 0.075, 0)).cylindre(0.066, 0.066, 0.03, 10, '#e2b546', q(d, 0.165, 0));
    }
  } else if (sorte === 'accueil') {
    pile(1 + (i % 3), 0.21, 0.02, 0.3, VIFS);
  }
}

/**
 * Une boutique de la galerie : son lot [x0, x1, z0, z1], la face qu'elle ouvre sur la galerie (vers), ce qu'elle vend (sorte, voir
 * MARCHANDISES). Son étage (les fenêtres de papier, l'auvent, l'enseigne), son rez-de-chaussée ouvert en renfoncement (le comptoir en
 * travers du devant : c'est lui qui arrête ; les étagères du fond), son toit posé sur ses murs. Les boutiques fermées : un rideau de fer,
 * l'entrée d'un ryokan, des casiers, des machines à capsules. opt.porte : [u0, u1], la boutique où l'on entre (un mur de devant, percé).
 * Renvoie { h, tenancier : { x, z, cap } (où se tient qui la tient), lampe : { x, y, z } }.
 */
function boutique(k, lot, vers, sorte, graine, opt = {}) {
  const { a, P, hasard, BOIS, BOIS_C, BOIS_CLAIR, PLATRE, TUILE, TUILE2, TUILE_B, CREPIS, NOIR, BLANC, OR, ecrire } = k;
  const F = faceDe(lot, vers), l = F.l, [x0, x1, z0, z1] = lot, enX = vers === 'e' || vers === 'o', D = enX ? x1 - x0 : z1 - z0;
  const base = sorte.replace(/\d$/, ''), [enseigne0, comptoir, cNoren] = MARCHANDISES[base];
  const h = 7.3 + hasard(graine, 1) * 1.6, style = Math.floor(hasard(graine, 2) * 3);
  const mur = style === 0 ? PLATRE : style === 1 ? BOIS_C : CREPIS[Math.floor(hasard(graine, 3) * CREPIS.length)];
  const HR = 2.9, R = opt.porte ? D - 0.5 : comptoir ? 2.4 : base === 'gacha' ? 1.5 : 0, lc = l - 0.7;
  const B = (lg, ht, pf, c, u, y, e, q) => a.boite(lg, ht, pf, c, F(u, y, e, q));
  const res = { h };
  // le corps : l'étage, le fond du rez-de-chaussée, les deux murs mitoyens du renfoncement ; le toit
  B(l, h - HR, D, mur, 0, (h + HR) / 2, -D / 2, { nuance: 0.02 });
  B(l, HR, D - R, mur, 0, HR / 2, -(D + R) / 2, { nuance: 0.02 });
  if (R > 0) for (const s of [-1, 1]) B(0.3, HR, R, mur, s * (l / 2 - 0.15), HR / 2, -R / 2, { nuance: 0.02 });
  a.toitJapon(x1 - x0 + (enX ? 0.5 : 0), z1 - z0 + (enX ? 0 : 0.5), 1.7, 0.36, { x: (x0 + x1) / 2, y: h + 0.3, z: (z0 + z1) / 2, tuile: TUILE, tuile2: TUILE2, bord: TUILE_B, rangs: 9, releve: 0.08, epaisseur: 0.07, murs: { l: (x1 - x0) / 2, p: (z1 - z0) / 2, y: -0.3, c: mur } });

  // ---- la façade, au-dessus de l'ouverture : la poutre, l'enseigne, l'auvent, les fenêtres de l'étage
  B(l - 0.3, 0.2, 0.12, style === 2 ? '#8f8a80' : BOIS, 0, HR + 0.02, 0.05);
  const enseigne = base === 'ryokan' ? ['旅館', 'お宿', '温泉宿', 'ホテル'][Math.floor(hasard(graine, 6) * 4)] : enseigne0;
  if (enseigne) {
    const [fond, encre] = [['#3a2c22', '#f1dfae'], ['#f1e7cf', '#2f2c30'], ['#2c3e66', '#f6f3ea'], ['#8a2f2a', '#f6f3ea']][Math.floor(hasard(graine, 4) * 4)];
    const lt = Math.min(lc - 1.2, 0.56 * enseigne.length + 0.5), qb = F(0, 3.42, 0.07), qt = F(0, 3.42, 0.13);
    a.boite(lt + 0.4, 0.66, 0.08, fond, qb);
    a.boite(lt + 0.52, 0.06, 0.1, style === 2 ? '#8f8a80' : BOIS, F(0, 3.78, 0.07)).boite(lt + 0.52, 0.06, 0.1, style === 2 ? '#8f8a80' : BOIS, F(0, 3.06, 0.07));
    ecrire(enseigne, qt.x, qt.y, qt.z, qt.ry, lt, 0.5, { fond, encre });
  }
  if (style === 2) {
    // (un store de toile rayée)
    const d = 0.8, bas = 0.3, ang = Math.atan2(bas, d), c1 = VIFS[Math.floor(hasard(graine, 7) * 5)], n = Math.round((l - 0.4) / 0.5);
    for (let i = 0; i < n; i++) B((l - 0.4) / n, 0.04, Math.hypot(bas, d), i % 2 ? '#f4f0e6' : c1, -(l - 0.4) / 2 + (i + 0.5) * ((l - 0.4) / n), 4.2 - bas / 2, d / 2, { rx: ang, trait: false });
    B(l - 0.36, 0.05, 0.05, '#8a8a8e', 0, 4.2 - bas - 0.01, d - 0.02, { trait: false });
  } else auvent(k, F, -l / 2 + 0.2, l / 2 - 0.2, 4.25, 0.75, 0.28, { tuile: true });
  {
    const n = l > 8.5 ? 3 : 2, lw = style === 2 ? 1.5 : 1.9;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * (l / n);
      B(lw, 1.06, 0.1, style === 2 ? '#8f8a80' : BOIS, u, 5.25, 0.02);
      B(lw - 0.14, 0.92, 0.06, hasard(graine + i, 8) > 0.35 ? P.shoji : P.vitreVille, u, 5.25, 0.055, { trait: false });
      B(0.04, 0.9, 0.03, P.shojiCadre, u, 5.25, 0.085, { trait: false });
      if (style !== 2) for (const t of [-0.16, 0.16]) B(lw - 0.14, 0.03, 0.03, P.shojiCadre, u, 5.25 + t, 0.085, { trait: false });
    }
  }

  // ---- un flanc qu'on voit (le bout d'un rang) : un lambris, une fenêtre à claire-voie, deux affiches, deux fenêtres à l'étage
  for (const cote of opt.flancs || []) {
    const G = faceDe(lot, cote), lg = G.l, C = (w, ht, pf, c, u, y, e, q) => a.boite(w, ht, pf, c, G(u, y, e, q));
    C(lg - 0.1, 1.15, 0.06, style === 1 ? BOIS : BOIS_C, 0, 0.575, 0.02, { nuance: 0.03 });
    C(lg - 0.1, 0.14, 0.1, BOIS, 0, HR + 0.02, 0.04);
    C(2.2, 1.2, 0.05, P.shoji, -lg * 0.2, 1.95, 0.02, { trait: false });
    for (let j = 0; j <= 14; j++) C(0.04, 1.2, 0.04, BOIS, -lg * 0.2 - 1.1 + j * (2.2 / 14), 1.95, 0.05, { trait: false });
    C(2.36, 0.1, 0.1, BOIS, -lg * 0.2, 2.6, 0.03); C(2.36, 0.1, 0.1, BOIS, -lg * 0.2, 1.3, 0.03);
    for (const [du, c] of [[lg * 0.17, VIFS[graine % 5]], [lg * 0.32, VIFS[(graine + 2) % 5]]]) { C(0.78, 1.1, 0.03, '#f4f1e8', du, 1.9, 0.02, { trait: false }); C(0.66, 0.5, 0.012, c, du, 2.08, 0.04, { trait: false }); }
    // (le style doux : un auvent de tuiles entre les deux niveaux, deux lanternes de papier dessous)
    if (DOUX) { auvent(k, G, -lg / 2 + 0.12, lg / 2 - 0.12, 3.98, 0.85, 0.32, { tuile: true }); for (const s of [-1, 1]) { const q = G(s * (lg / 2 - 0.75), 3.0, 0.5); a.chochin(q.x, q.y, q.z, 7, '#c8402c', { haut: 3.8 }); k.lumieres.push({ x: q.x, y: 3.0, z: q.z, halo: 0.34, sol: 0, r: 3.2, c: '#ffc890' }); } }
    for (const u of [-lg * 0.24, lg * 0.24]) { C(1.9, 1.06, 0.1, style === 2 ? '#8f8a80' : BOIS, u, 5.25, 0.02); C(1.76, 0.92, 0.06, P.shoji, u, 5.25, 0.055, { trait: false }); C(0.04, 0.9, 0.03, P.shojiCadre, u, 5.25, 0.085, { trait: false }); }
  }

  // ---- le rez-de-chaussée
  if (base === 'rideau' || base === 'casiers') {
    const lr = l - 1.3;
    B(lr + 0.24, 2.74, 0.1, '#6a6a6e', 0, 1.37, 0.02);
    if (base === 'rideau') {
      // (le rideau de fer baissé : ses lames ; un papier collé dessus)
      B(lr, 2.6, 0.06, '#b9bcc0', 0, 1.3, 0.06, { nuance: 0.02 });
      for (let j = 1; j < 13; j++) B(lr, 0.022, 0.03, '#9a9da2', 0, j * 0.2, 0.085, { trait: false });
      B(0.3, 0.42, 0.012, '#f4f1e8', lr * 0.2, 1.45, 0.096, { trait: false });
      B(lr, 0.14, 0.1, '#8f9296', 0, 0.07, 0.07, { trait: false });
    } else {
      // (les casiers à pièces : trois rangs de portes, leur serrure)
      const n = Math.floor(lr / 0.46), lp = lr / n;
      B(lr, 2.6, 0.06, '#5f6a78', 0, 1.3, 0.06);
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        const u = -lr / 2 + (i + 0.5) * lp, y = 0.5 + j * 0.8;
        B(lp - 0.04, 0.74, 0.03, (i + j) % 5 === 0 ? '#e8b23a' : '#9fb0c2', u, y, 0.1, { trait: false, nuance: 0.02 });
        B(0.05, 0.09, 0.02, '#3a3a40', u + lp * 0.3, y, 0.12, { trait: false });
      }
    }
  } else if (base === 'ryokan') {
    // (l'entrée d'une auberge : sa porte à claire-voie, deux pans de bois à barreaux, le noren, une lanterne de sol, un pot)
    const lp = 2.0;
    B(l - 0.9, 2.74, 0.08, style === 1 ? BOIS : BOIS_C, 0, 1.37, 0.02, { nuance: 0.03 });
    B(lp, 2.2, 0.05, P.shoji, 0, 1.1, 0.065, { trait: false });
    for (let j = 0; j <= 8; j++) B(0.04, 2.18, 0.04, P.shojiCadre, -lp / 2 + (j * lp) / 8, 1.1, 0.09, { trait: false });
    for (const t of [0.7, 1.5]) B(lp, 0.04, 0.04, P.shojiCadre, 0, t, 0.09, { trait: false });
    B(lp + 0.3, 0.14, 0.12, BOIS, 0, 2.27, 0.07);
    for (const s of [-1, 1]) {
      B(0.14, 2.3, 0.12, BOIS, s * (lp / 2 + 0.08), 1.15, 0.07);
      const um = s * (lp / 2 + 0.15 + (l / 2 - 0.6 - lp / 2 - 0.15) / 2), lk = l / 2 - 0.75 - lp / 2;
      B(lk, 1.3, 0.04, P.shoji, um, 1.55, 0.065, { trait: false });
      for (let j = 0; j <= Math.round(lk / 0.14); j++) B(0.04, 1.28, 0.04, BOIS, um - lk / 2 + (j * lk) / Math.round(lk / 0.14), 1.55, 0.09, { trait: false });
    }
    for (const i of [-1, 0, 1]) { B(0.62, 0.62, 0.025, cNoren, i * 0.66, 1.93, 0.125, { trait: false, nuance: 0.03 }); yudama(k, F(i * 0.66, 1.9, 0.14), 0.11, BLANC); }
    // (la lanterne de sol : son cadre, son papier allumé ; le pot et son arbuste)
    B(0.22, 0.56, 0.2, BOIS, -lp / 2 - 0.55, 0.3, 0.14);
    B(0.17, 0.4, 0.21, P.shoji, -lp / 2 - 0.55, 0.32, 0.145, { trait: false, sorte: 'lampe' });
    a.cylindre(0.13, 0.1, 0.24, 8, '#6a5a4a', F(lp / 2 + 0.6, 0.12, 0.17)).buisson(F(lp / 2 + 0.6, 0, 0.17).x, 0.4, F(lp / 2 + 0.6, 0, 0.17).z, 0.17, '#4f8a4a', { touffu: true });
    res.lampe = { x: F(0, 0, 0.5).x, y: 2.3, z: F(0, 0, 0.5).z };
  } else if (base === 'gacha') {
    // (les machines à capsules, sur deux rangs, en travers du devant ; derrière, un mur d'affiches)
    B(l - 0.6, 0.1, R, '#8f887a', 0, 0, -R / 2, { nuance: 0.02 });
    B(l - 0.64, HR - 0.2, 0.04, '#e9e2d2', 0, HR / 2, -R + 0.03, { trait: false });
    for (let i = 0; i < 4; i++) B(0.7, 1.0, 0.012, VIFS[(i + graine) % 5], -lc / 2 + 0.8 + i * ((lc - 1.6) / 3), 1.9, -R + 0.056, { trait: false });
    const n = Math.floor(lc / 0.47), lm = lc / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const u = -lc / 2 + (i + 0.5) * lm, y = 0.12 + j * 0.62, c = VIFS[(i * 2 + j + graine) % 5];
      B(lm - 0.05, 0.6, 0.4, '#f4f1e8', u, y + 0.3, -0.3, { nuance: 0.02 });
      B(lm - 0.07, 0.28, 0.03, '#cfe0e4', u, y + 0.395, -0.09, { trait: false });
      for (let m = 0; m < 3; m++) a.boule(0.045, VIFS[(i + j + m) % 5], F(u - 0.1 + m * 0.1, y + 0.33 + (m % 2) * 0.06, -0.085, { trait: false }), 0);
      B(lm - 0.07, 0.07, 0.03, c, u, y + 0.57, -0.09, { trait: false });
      a.cylindre(0.045, 0.045, 0.04, 8, '#8a8a8e', F(u, y + 0.15, -0.085, { rx: PI / 2, trait: false }));
    }
    B(lc, 0.12, 0.44, '#6a6a6e', 0, 0.06, -0.3);
    res.lampe = { x: F(0, 0, -0.8).x, y: 2.5, z: F(0, 0, -0.8).z };
  } else if (opt.porte) {
    // (la boutique où l'on entre : le mur de devant, percé de sa porte ; de part et d'autre, une fenêtre à claire-voie ; le noren)
    const [u0, u1] = opt.porte;
    for (const [ua, ub] of [[-l / 2 + 0.3, u0], [u1, l / 2 - 0.3]]) {
      const um = (ua + ub) / 2, lg = ub - ua;
      B(lg, HR, 0.2, mur, um, HR / 2, -0.1, { nuance: 0.02 });
      B(lg, 0.9, 0.06, BOIS_C, um, 0.45, 0.02, { nuance: 0.03 });
      B(lg - 0.3, 1.2, 0.05, P.shoji, um, 1.75, 0.02, { trait: false });
      for (let j = 0; j <= Math.round((lg - 0.3) / 0.15); j++) B(0.04, 1.2, 0.04, BOIS, um - (lg - 0.3) / 2 + (j * (lg - 0.3)) / Math.round((lg - 0.3) / 0.15), 1.75, 0.05, { trait: false });
      B(lg - 0.16, 0.1, 0.1, BOIS, um, 2.4, 0.03);
      B(lg - 0.16, 0.1, 0.1, BOIS, um, 1.1, 0.03);
    }
    for (const u of [u0, u1]) B(0.16, HR, 0.24, BOIS, u, HR / 2, -0.1);
    const lo = u1 - u0, n = Math.round(lo / 0.8);
    for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) * (lo / n); B(lo / n - 0.04, 0.7, 0.025, cNoren, u, HR - 0.4, 0.03, { trait: false, nuance: 0.03 }); if (i % 2 === 0) yudama(k, F(u, HR - 0.45, 0.046), 0.12, BLANC); }
  } else {
    // ---- la boutique ouverte : le sol, le fond et ses étagères, le comptoir en travers du devant, les marchandises, le noren, la lampe
    const ye = [0.95, 1.55, 2.15], eF = -R + 0.2, cFond = ['#efe6d0', '#e6dcc4', BOIS_CLAIR][Math.floor(hasard(graine, 9) * 3)];
    B(l - 0.6, 0.1, R, '#8f887a', 0, 0, -R / 2, { nuance: 0.02 });
    B(l - 0.64, HR - 0.1, 0.04, cFond, 0, HR / 2, -R + 0.03, { trait: false, nuance: 0.02 });
    if (base === 'accueil') {
      // (au fond, le grand plan du quartier ; des affiches)
      const qp = F(0, 1.75, -R + 0.07);
      B(3.0, 1.5, 0.05, '#f6f1e2', 0, 1.75, -R + 0.06);
      ecrire('道後温泉 ご案内', qp.x, 2.3, qp.z, qp.ry, 2.2, 0.26, { fond: '#f6f1e2', encre: '#2f2c30' });
      for (const [du, dy, lg, ht, c] of [[-0.6, -0.15, 1.2, 0.05, '#c9a88e'], [0.2, 0.05, 0.05, 0.7, '#c9a88e'], [0.75, -0.3, 0.7, 0.4, '#8fb08a'], [-0.9, -0.42, 0.5, 0.3, '#9ab8d0'], [0.27, -0.42, 0.22, 0.22, '#c8402c']]) B(lg, ht, 0.012, c, du, 1.75 + dy, -R + 0.092, { trait: false });
      for (const s of [-1, 1]) B(0.6, 0.85, 0.012, VIFS[s < 0 ? 1 : 3], s * (lc / 2 - 0.5), 1.8, -R + 0.056, { trait: false });
    } else {
      for (const y of ye) B(lc, 0.04, 0.34, BOIS_CLAIR, 0, y, eF);
      for (const u of [-lc / 2 + 0.02, 0, lc / 2 - 0.02]) B(0.05, 2.25, 0.36, BOIS_CLAIR, u, 1.125, eF);
      const n = Math.floor(lc / 0.62);
      ye.forEach((y, j) => { for (let i = 0; i < n; i++) { const u = -lc / 2 + (i + 0.5) * (lc / n); if (Math.abs(u) > 0.2 && hasard(graine + i * 3, j + 11) > 0.18) marchandise(k, F, base, i + j * 2 + graine, u, y + 0.02, eF + 0.02); } });
    }
    // le comptoir
    const ek = -0.42;
    let yc = 0.97, pas = 0.5, rangs = [[ek, 0.97]];
    if (comptoir === 'vitrine') {
      B(lc, 0.62, 0.6, BOIS_CLAIR, 0, 0.31, ek, { nuance: 0.03 }); B(lc - 0.04, 0.3, 0.56, '#cfe0e4', 0, 0.77, ek, { trait: false }); B(lc, 0.05, 0.62, BOIS, 0, 0.945, ek);
    } else if (comptoir === 'table') {
      const cn = ['#b8322a', '#2c3e66', '#f1e7cf', '#3a6a4a'][Math.floor(hasard(graine, 12) * 4)];
      B(lc, 0.06, 0.66, BOIS_CLAIR, 0, 0.75, ek); B(lc - 0.02, 0.72, 0.03, cn, 0, 0.36, ek + 0.3, { nuance: 0.03 });
      for (const s of [-1, 1]) B(0.06, 0.72, 0.6, BOIS_CLAIR, s * (lc / 2 - 0.05), 0.36, ek);
      rangs = [[ek + 0.13, 0.78], [ek - 0.15, 0.78]]; pas = 0.46;
    } else if (comptoir === 'gradins') {
      for (const [j, e0] of [[0, -0.27], [1, -0.57]]) { B(lc, 0.05, 0.3, BOIS_CLAIR, 0, 0.5 + j * 0.3, e0); B(lc - 0.012, 0.5 + j * 0.3, 0.03, BOIS_C, 0, (0.5 + j * 0.3) / 2, e0 + 0.13, { nuance: 0.03 }); }
      for (const s of [-1, 1]) B(0.05, 0.8, 0.62, BOIS_C, s * (lc / 2 - 0.03), 0.4, ek);
      rangs = [[-0.27, 0.525], [-0.57, 0.825]]; pas = 0.44;
    } else {
      // (des caisses de mikan penchées vers le passant, sur leurs tréteaux)
      const n = Math.floor(lc / 1.12), lk = lc / n, t = 0.3;
      B(lc, 0.5, 0.5, BOIS_C, 0, 0.25, ek - 0.05, { nuance: 0.03 });
      for (let i = 0; i < n; i++) {
        const u = -lc / 2 + (i + 0.5) * lk, yk = 0.7;
        B(lk - 0.1, 0.26, 0.62, '#b8935a', u, yk, ek, { rx: t, nuance: 0.03 });
        const ni = Math.floor((lk - 0.24) / 0.125);
        for (let m = 0; m < ni; m++) for (let r = 0; r < 4; r++) {
          const lz = -0.21 + r * 0.14, hy = 0.15;
          a.boule(0.06, (m + r + i) % 3 ? '#f0902a' : '#f4a436', F(u - (lk - 0.24) / 2 + (m + 0.5) * ((lk - 0.24) / ni), yk + hy * Math.cos(t) - lz * Math.sin(t), ek + hy * Math.sin(t) + lz * Math.cos(t), { trait: false }), 0);
        }
      }
      rangs = [];
    }
    for (const [e0, y0] of rangs) { const n = Math.floor((lc - 0.3) / pas); for (let i = 0; i < n; i++) { const u = -(lc - 0.3) / 2 + (i + 0.5) * ((lc - 0.3) / n); if (comptoir !== 'vitrine' || Math.abs(u) > 0.55) marchandise(k, F, base, i + graine, u, y0, e0); } }
    if (base === 'glaces') {
      // (la grande glace de la devanture, au bout du comptoir)
      const u = lc / 2 - 0.35, c = '#f6b860';
      a.cylindre(0.15, 0.04, 0.4, 10, '#d9a860', F(u, 1.17, ek)).boule(0.17, c, F(u, 1.43, ek), 1).boule(0.135, c, F(u, 1.62, ek), 1).boule(0.095, c, F(u, 1.77, ek), 1).cylindre(0.004, 0.06, 0.13, 6, c, F(u, 1.9, ek));
    }
    // le noren court, en haut de l'ouverture
    if (cNoren) { const n = Math.round(lc / 0.85); for (let i = 0; i < n; i++) { const u = -lc / 2 + (i + 0.5) * (lc / n); B(lc / n - 0.04, 0.5, 0.025, cNoren, u, HR - 0.33, -0.04, { trait: false, nuance: 0.03 }); if (i % 2 === 0) yudama(k, F(u, HR - 0.38, -0.024), 0.1, BLANC); } }
    // la lampe du plafond
    const ql = F(0, 0, -1.3);
    a.cylindre(0.012, 0.012, 0.3, 5, NOIR, { x: ql.x, y: HR - 0.15, z: ql.z, trait: false }).boule(0.15, '#fff3d6', { x: ql.x, y: HR - 0.42, z: ql.z, sorte: 'lampe', trait: false }, 1);
    res.lampe = { x: ql.x, y: HR - 0.45, z: ql.z };
    const qt = F(comptoir === 'vitrine' ? 0 : lc * 0.2, 0, -1.15);
    res.tenancier = { x: qt.x, z: qt.z, cap: qt.ry };
  }
  return res;
}

// @@FORMES (les autres formes du décor : ici)

const TEXTES = {
  fr: {
    noms: {
      tarte: 'La boutique de tartes', serviettes: 'Les serviettes d’Imabari', mikan: 'Les mikan d’Ehime', accueil: 'L’accueil des visiteurs', tobe: 'La poterie de Tobe', souvenirs: 'Les souvenirs', kasuri: 'Les tissus Iyo-kasuri', bambou: 'La vannerie de bambou', glaces: 'Les glaces', jus: 'Le jus de mikan', the: 'Le marchand de thé',
      chefGare: 'Le chef de gare', mecano: 'Le mécanicien', shafu: 'Le tireur de pousse-pousse', guide: 'Le guide bénévole', lyceenne: 'La lycéenne', papi: 'Le grand-père', gamin: 'Le petit garçon', yukataF: 'La promeneuse en yukata', yukataH: 'Le promeneur en yukata', dangoya: 'La dame des dango',
      asukaYu: 'L’hôtesse d’Asuka-no-Yu', tsubakiYu: 'L’employé de Tsubaki-no-Yu', jardinier: 'Le jardinier des camélias', baigneuse: 'La baigneuse', fudaba: 'La dame des billets', tambour: 'L’homme du tambour', photographe: 'Le photographe', promeneuse: 'La promeneuse',
      maman: 'La maman', petit: 'La petite fille', miko: 'La miko', prieur: 'Le vieux monsieur',
    },
    tampons: {
      karakuri: ['L’horloge Botchan Karakuri', 'sur la place Hōjōen, près de la gare : regarder l’horloge sonner'],
      dango: ['Les Botchan dango', 'dans la galerie marchande : goûter les trois boulettes à la boutique de dango'],
      asuka: ['L’annexe Asuka-no-Yu', 'à l’ouest de la galerie : dans la cour entre les deux bains, la source du ruisseau chaud'],
      honkan: ['Le bain de la Honkan', 'au bout de la galerie : prendre un billet à l’entrée du grand bâtiment'],
      sora: ['La promenade du ciel', 'en haut de l’escalier, au sud de la Honkan : le bain de pieds au-dessus des toits'],
    },
    arrivee: ['Te revoilà à Dōgo Onsen, sur la place Hōjōen. L’horloge de Botchan t’attendait !'],
    virgule: ',',
    // ---- la gare, la place Hōjōen
    chefGare: ['Bienvenue à Dōgo Onsen ! La gare a ouvert en 1895. Le bâtiment d’aujourd’hui, de 1986, reprend celui de 1911 : des planches crème, des cadres vert olive.', 'La galerie marchande est juste en face. Tout au bout : la Honkan, le grand bain.'],
    guide: ['L’horloge à automates de Botchan (坊っちゃんカラクリ時計) date de 1994 : elle fête les cent ans de la Honkan.', 'Elle joue à chaque heure, de 8 h à 22 h. Approche-toi et regarde-la bien : elle grandit en musique !'],
    lyceenne: ['C’est Masaoka Shiki (正岡子規), le grand poète de haïku. Il est né ici, à Matsuyama… et il adorait le baseball : regarde sa tenue !'],
    papi: ['Aaah… Ce bain de pieds est gratuit. Son eau coule de la vieille cuve de pierre : elle a servi à la Honkan de 1891 à 1954.', 'Assieds-toi donc, il reste de la place.'],
    gamin: ['Tu as vu le petit train ? Sa fumée, c’est de la vapeur d’eau ! C’est le mécanicien qui me l’a dit.'],
    shafu: ['Pousse-pousse ! On promène les visiteurs dans Dōgo depuis 1982.', 'Le sanctuaire Isaniwa est tout près, à l’est : 135 marches de pierre à monter !'],
    shafuPret: ['Pousse-pousse ! On promène les visiteurs dans Dōgo depuis 1982.', 'Le sanctuaire Isaniwa est à l’est, en haut de 135 marches de pierre. Je t’emmène jusqu’au pied de l’escalier ?'],
    shafuPretNuit: ['Pousse-pousse ! Même la nuit, on roule.', 'Les lanternes du sanctuaire Isaniwa sont allumées. Je t’emmène jusqu’au pied de l’escalier ?'],
    shafuNon: ['Pas de souci. Je reste sur la place, si tu changes d’avis.'],
    shafuOui: ['En route ! Installe-toi, c’est moi qui cours.'],
    mecano: ['Voici le train de Botchan (坊っちゃん列車). Le premier a roulé 67 ans, à partir de 1888 ; celui-ci, sa copie, roule depuis 2001.', 'Dans son roman, Sōseki dit qu’il ressemble à une boîte d’allumettes !', 'Au terminus, un vérin soulève la locomotive, et l’équipage la retourne à la main. Tu m’aides à lui faire faire demi-tour ?'],
    mecanoEncore: ['Encore un demi-tour ? Elle est prête !'],
    mecanoConsigneOrdi: ['Appuie sur A pour pousser. Elle continue toute seule sur son élan !', 'Elle doit s’arrêter pile dans l’axe des rails, un demi-tour plus loin. Si elle dépasse, c’est raté.'],
    mecanoConsigneTel: ['Touche l’écran pour pousser. Elle continue toute seule sur son élan !', 'Elle doit s’arrêter pile dans l’axe des rails, un demi-tour plus loin. Si elle dépasse, c’est raté.'],
    locoAide: 'A (ou un appui sur l’écran) pour pousser : arrête-la dans l’axe des rails !',
    locoTemps: (t, m) => [`« Dans l’axe ! ${t} secondes. ${['Un vrai cheminot : médaille d’or !', 'Joli coup : médaille d’argent !', 'Médaille de bronze. En poussant plus fort au début, tu iras plus vite.'][m]} »`],
    locoRecord1: (t) => [`Ton premier record : ${t} s.`],
    locoRecord: (t) => [`Nouveau record : ${t} s !`],
    locoRecordNon: (t) => [`Ton record reste ${t} s.`],
    locoTrop: ['« Trop loin ! Elle a dépassé les rails. On la remet en place… »'],
    locoLent: ['« Elle est lourde, hein ? On réessaiera quand tu voudras. »'],
    locoEncore: ['On la retourne encore une fois ?'],
    locoCompagnon: { kon: ['« Une locomotive qu’on tourne avec les mains… Elle est vraiment petite comme une boîte d’allumettes. »'], pon: ['« Pon ! J’ai poussé avec mon ventre. Ça compte ? »'], chapu: ['« Chapu ! Elle crache de la vapeur comme une bouilloire. »'], gao: ['« Gao ! Pile dans l’axe. Bien gardé. »'], fuwa: ['« Fuwa… Elle tourne comme une toupie toute douce. »'], saya: ['« Demi-tour… et le voyage peut recommencer. »'] },
    karakuri: ['Une musique commence… et l’horloge se met à grandir ! Le corps rouge monte, et dessous une petite scène apparaît.', 'Les personnages du roman « Botchan » tournent en rond : le jeune professeur, la belle Madone, le sous-directeur à la chemise rouge, la vieille servante.', 'L’horloge joue ainsi à chaque heure, de 8 h à 22 h. Puis tout redescend.'],
    karakuriCompagnon: { kon: ['« Une horloge qui cache un théâtre… J’aimerais voir ses rouages. »'], pon: ['« Pon ! Elle grandit comme moi quand j’ai bien mangé. »'], chapu: ['« Chapu ! Encore, encore ! »'], gao: ['« Gao. Quatre personnages. Aucun ne s’est échappé. »'], fuwa: ['« Fuwa… Ils tournent comme un manège. »'], saya: ['« Une heure passe, et l’histoire recommence. »'] },
    sagiishi: ['La pierre du héron (鷺石). La légende dit qu’un héron blanc à la patte blessée venait se poser ici, près d’une source chaude.', 'Chaque jour, il trempait sa patte dans l’eau. Guéri, il s’est envolé : c’est ainsi qu’on aurait découvert Dōgo Onsen.'],
    shiki: ['Masaoka Shiki (正岡子規), en tenue de baseball. Né à Matsuyama, il a renouvelé le haïku. Ses poèmes sont gravés sur des pierres dans tout le quartier.'],
    yugama: ['La cuve de pierre (湯釜) au milieu du bain de pieds : c’est par elle que l’eau chaude coulait dans le bain de la Honkan, de 1891 à 1954.'],
    haiku: ['Une pierre gravée d’un haïku de Yanagihara Kyokudō : « 春風や ふね伊予に寄りて 道後の湯 ».', 'Le vent du printemps, un bateau qui accoste en Iyo, et le bain de Dōgo.'],
    plan: ['Le plan du quartier. La gare et la place Hōjōen ; la galerie en L ; au bout, la Honkan. À l’ouest, l’annexe Asuka-no-Yu et Tsubaki-no-Yu. Au sud de la Honkan, la colline et sa promenade du ciel.'],
    // ---- la galerie
    tarte: ['La tarte de Matsuyama : un biscuit roulé autour d’une pâte de haricots rouges, parfumée au yuzu. Rien à voir avec une tarte de chez toi !'],
    serviettes: ['Des serviettes d’Imabari, tissées ici, à Ehime. Douces, et elles boivent l’eau d’un coup : parfaites pour le bain !'],
    mikan: ['Ehime est le pays des mikan, les mandarines du Japon. Goûte : celles-ci sont sucrées comme du miel.'],
    accueil: ['Bienvenue à Dōgo ! On dit que c’est le plus vieil onsen du Japon : environ 3 000 ans d’histoire.', 'La galerie s’appelle Dōgo Haikara-dōri (道後ハイカラ通り) : 250 mètres en forme de L, une soixantaine de boutiques.'],
    tobe: ['La porcelaine de Tobe (砥部焼) : blanche, épaisse, peinte au bleu. On la fabrique tout près de Matsuyama. Elle ne casse pas facilement !'],
    souvenirs: ['Des poupées hime-daruma, des porte-bonheur tout ronds… et la marque des bains : le yudama (湯玉), une goutte en forme de joyau.'],
    kasuri: ['L’Iyo-kasuri (伊予絣) : du coton indigo, aux petits motifs blancs teints fil par fil avant le tissage. Une spécialité de Matsuyama.'],
    bambou: ['De la vannerie de bambou d’Iyo. Ces paniers-là, on y met sa serviette et son savon pour aller au bain.'],
    glaces: ['Glace à la mikan, glace au matcha ! Après le bain, c’est encore meilleur.'],
    jus: ['Du jus de mikan, pressé ce matin ! À Ehime, on dit qu’il coule même des robinets.'],
    the: ['Du thé vert et du thé grillé. Un bain, un thé, un dango : voilà une journée parfaite à Dōgo.'],
    yukataF: ['On loge au ryokan d’à côté. Ici, on se promène en yukata d’un bain à l’autre !'],
    yukataFNuit: ['Le soir, la galerie est toute dorée sous ses lanternes. J’adore.'],
    yukataH: ['J’ai fait les trois bains : la Honkan, Tsubaki-no-Yu et l’annexe Asuka-no-Yu. Mon préféré ? Je n’arrive pas à choisir.'],
    dangoya: ['Bienvenue ! Les Botchan dango : trois boulettes sur une brochette. La verte au matcha, la jaune à l’œuf, la brune aux haricots rouges.', 'On les appelle ainsi depuis 1921, à cause du roman de Sōseki : Botchan en raffolait. Tu en veux une assiette ?'],
    dangoyaDeux: ['Encore toi ! Tu sais que Botchan, lui, en a mangé deux assiettes ? Une deuxième ?'],
    dangoyaEncore: ['Deux assiettes, comme Botchan ! Tu en reprends quand même une ?'],
    dangoMange: ['Tu t’assois sur le feutre rouge. Trois boulettes tendres, encore tièdes : le matcha un peu amer, l’œuf tout doux, le haricot sucré.'],
    dangoMange2: ['Une deuxième assiette ! Les trois couleurs y passent encore. C’est toujours aussi bon.'],
    dangoCompagnon: { kon: ['« Trois couleurs, trois goûts… Je garde la verte pour la fin. »'], pon: ['« Pon ! Deux assiettes ? Moi, j’en mangerais sept ! »'], chapu: ['« Chapu… Ça colle aux dents. J’adore ! »'], gao: ['« Gao. Une brochette, c’est aussi une petite lance. »'], fuwa: ['« Fuwa… Elles sont rondes et molles comme moi. »'], saya: ['« Un goût simple, qui n’a pas changé depuis cent ans. »'] },
    // ---- les deux bains de l'ouest, la cour
    asukaYu: ['Bienvenue à l’annexe Asuka-no-Yu (飛鳥乃湯泉) ! Elle a ouvert en 2017, dans le style de l’époque Asuka, il y a 1 400 ans.', 'Elle raconte le Dōgo d’autrefois : on dit que le prince Shōtoku est venu s’y baigner en 596.'],
    tsubakiYu: ['Ici, c’est Tsubaki-no-Yu (椿の湯), le bain des gens du quartier. Il ressemble à un entrepôt de marchand, avec ses tuiles grises.', 'Tsubaki, c’est le camélia : la fleur de la ville de Matsuyama.'],
    jardinier: ['Il y a une vingtaine de sortes de camélias dans cette cour. On l’appelle la forêt de camélias (椿の森).'],
    baigneuse: ['L’eau de Dōgo vient de 18 sources. On les mélange pour qu’elle soit à 42 degrés environ, sans la chauffer ni y ajouter d’eau.', 'Elle est très douce : la peau glisse comme de la soie !'],
    source: ['Le ruisseau d’eau chaude (湯の川) naît ici. Il coule sur des galets, fume, passe sous le petit pont de granit.', 'À côté, la pierre dressée (温泉碑) rappelle une stèle perdue : celle que le prince Shōtoku aurait fait élever quand il est venu à Dōgo.'],
    sourceNuit: ['La nuit, le ruisseau chaud fume sous les lanternes. On entend l’eau courir sur les galets.'],
    asukaCompagnon: { kon: ['« Un ruisseau qui fume… J’y tremperais bien le bout de la queue. »'], pon: ['« Pon ! De l’eau chaude qui coule toute seule. Pas besoin de bouilloire ! »'], chapu: ['« Chapu ! Un ruisseau chaud ! Je veux le même chez moi. »'], gao: ['« Gao. Des camélias, des pierres, de l’eau. Une cour bien gardée. »'], fuwa: ['« Fuwa… La vapeur me chatouille. »'], saya: ['« L’eau vient de très loin sous la terre. Elle a mis longtemps à monter jusqu’ici. »'] },
    stele: ['La pierre des sources (温泉碑). Elle est faite d’après une stèle perdue, l’Iyo-no-yu-no-oka-no-hi (伊予湯岡碑), que le prince Shōtoku aurait élevée ici en 596.'],
    // ---- la Honkan
    fudaba: ['Bienvenue à la Honkan de Dōgo Onsen (道後温泉本館). Elle a été rebâtie en 1894 ; c’est un trésor du Japon depuis 1994.', 'Le bain des dieux (神の湯) est ouvert. Un billet ?'],
    fudabaEncore: ['Te revoilà ! Un autre bain dans le bain des dieux ?'],
    fudabaOui: 'Un billet !',
    fudabaBillet: ['Voici ta plaquette de bois. Les vestiaires sont au fond. Bon bain !'],
    bain: ['Le bain des dieux (神の湯). Tu te glisses dans l’eau jusqu’aux épaules. Aaah… Elle est chaude, et douce comme de la soie.', 'Le bassin est en granit. Au milieu, la grande cuve de pierre (湯釜) laisse couler l’eau de la source. Au mur, des carreaux de porcelaine de Tobe.'],
    bainCompagnon: { kon: ['« Je reste au bord. Un renard mouillé, ça sent le renard mouillé. »'], pon: ['« Pon… Je garde les seaux. Et s’il y a un goûter après, je suis là. »'], chapu: ['« Chapu ! De l’eau chaude ! … Bon, d’accord, je reste sage sur le bord. »'], gao: ['« Gao. Je surveille tes affaires. »'], fuwa: ['« Fuwa… Avec toute cette vapeur, on dirait un nuage. Je suis chez moi. »'], saya: ['« On dit que deux dieux se sont baignés ici. L’eau s’en souvient peut-être. »'] },
    bainNager: ['Le bassin est grand, et il n’y a personne… Tu fais quelques brasses ?'],
    bainNagerOui: 'Je nage !',
    bainNagerNon: 'Je reste sage',
    bainPancarte: ['Plouf ! Trois brasses, un demi-tour… et tu vois la planche au mur : « 坊っちゃん泳ぐべからず ».', '« Botchan, défense de nager ! » Dans le roman de Sōseki, le jeune professeur nageait dans le bain quand il était seul… jusqu’au jour où une affiche le lui a interdit.'],
    bainSortie: ['Tu ressors tout rose et tout léger. Dehors, l’air est frais : on comprend pourquoi les gens viennent ici depuis si longtemps.'],
    tambourSoir: ['Tout en haut, dans la tour Shinrokaku (振鷺閣), il y a un tambour. On le frappe à 6 h, à midi et à 18 h : c’est l’un des cent paysages sonores du Japon.', 'Veux-tu que je batte le tambour du soir ? La nuit, la tour s’allume en rouge.'],
    tambourMatin: ['Bonsoir ! La vitre rouge de la tour brille, tu as vu ? Veux-tu que je batte les six coups du matin ?'],
    photographe: ['La Honkan a trois étages, des toits dans tous les sens, et tout en haut un héron blanc. Je n’arrive pas à tout faire tenir dans ma photo !'],
    photographeNuit: ['La nuit, la vitre rouge de la tour du tambour s’allume. C’est maintenant qu’il faut faire la photo !'],
    promeneuse: ['Tu as vu la pierre ronde derrière la grille ? C’est la Tama-no-ishi (玉の石). J’aime bien son histoire.'],
    tama: ['La Tama-no-ishi (玉の石). La légende raconte que le dieu Ōkuninushi a baigné dans l’eau de Dōgo le petit dieu Sukunahikona, qui était malade.', 'Guéri, Sukunahikona s’est mis à danser sur une pierre. Ce serait celle-ci.'],
    // ---- la colline
    sora: ['La promenade du ciel (空の散歩道). Tu trempes tes pieds dans l’eau chaude, et tu regardes : les toits de la Honkan sont juste en dessous.', 'Tout en haut des toits, la petite tour du tambour et son héron blanc.'],
    soraNuit: ['Les pieds dans l’eau chaude, sous les étoiles. En bas, la Honkan est tout allumée, et la vitre de sa tour brille en rouge.'],
    soraCompagnon: { kon: ['« D’ici, on voit que les toits sont tous différents. Comme si on avait ajouté des maisons les unes aux autres. »'], pon: ['« Pon… Les pieds au chaud, le ventre plein de dango. Je ne bouge plus. »'], chapu: ['« Chapu ! Je mets les pieds… et la tête ! »'], gao: ['« Gao. D’ici, je surveille tout le quartier. »'], fuwa: ['« Fuwa… La vapeur monte jusqu’à nous. »'], saya: ['« Le héron, là-haut, regarde la ville depuis plus de cent ans. »'] },
    table: ['Les toits de la Honkan. Quatre ailes autour d’un cœur, bâties à des époques différentes ; au milieu, la tour Shinrokaku et son héron blanc.'],
    tableNuit: ['La Honkan, la nuit : ses fenêtres de papier allumées, et la vitre rouge de la tour du tambour.'],
    maman: ['On est montées par l’escalier. D’ici, on voit les toits de la Honkan… et on peut tremper ses pieds gratuitement !'],
    petit: ['Regarde ! Il y a un oiseau blanc tout en haut du toit ! Il ne bouge jamais…'],
    miko: ['Bienvenue à Yu Jinja (湯神社), le sanctuaire des sources. On y prie les deux dieux qui ont fait naître l’onsen : Ōkuninushi et Sukunahikona.', 'En 1707, un grand tremblement de terre a arrêté la source. On a prié ici, et l’eau est revenue. Depuis, chaque mois de mars, on remercie les sources.'],
    prieur: ['Je monte ici tous les matins, puis je descends prendre mon bain. Soixante ans que ça dure !'],
    priere: ['Une pièce dans le tronc, deux saluts, deux claquements de mains, un salut. Tu remercies les sources chaudes de Dōgo.'],
    nakajima: ['Un petit sanctuaire à côté de Yu Jinja : 中嶋神社. On y prie le dieu des gâteaux et des agrumes. Les pâtissiers de Shikoku l’ont fondé en 1957.'],
    chatRoux: ['Un chat roux dort au soleil, roulé en boule. Il a choisi la meilleure vue de Dōgo.'],
    chatPie: ['Le chat du sanctuaire. Il te regarde, puis se lèche une patte, très occupé.'],
    // ---- le secret : sur les pas de Botchan
    tableau: ['Un tableau noir. En haut, à la craie : « 坊っちゃん », Botchan. Dans le roman, ses élèves écrivaient au tableau tout ce que leur professeur avait fait la veille à Dōgo !', 'Trois cases, trois choses que Botchan a faites :'],
    afaire_train: ['一 : rien encore. Botchan a pris le petit train. À la gare, le mécanicien a besoin d’aide.'],
    afaire_dango: ['二 : rien encore. Botchan a mangé deux assiettes de dango, pas une !'],
    afaire_bain: ['三 : rien encore. Botchan a nagé dans le bain de la Honkan…'],
    fait_train: ['一 : un petit train dessiné à la craie. C’est fait !'],
    fait_dango: ['二 : une brochette de dango. C’est fait !'],
    fait_bain: ['三 : un baigneur dans son bain. C’est fait !'],
    exploit_train: ['Tu as fait tourner la « boîte d’allumettes » de Botchan !'],
    exploit_dango: ['Deux assiettes de dango, comme Botchan !'],
    exploit_bain: ['Tu as nagé dans le bain, comme Botchan !'],
    exploitTableau: ['On dirait que quelqu’un vient d’écrire au tableau noir, à l’entrée de la galerie, côté gare…'],
    exploitTous: ['Les trois choses de Botchan sont faites ! Va voir le tableau noir, à l’entrée de la galerie, côté gare.'],
    tableauTrois: ['Le train, les dango, le bain : les trois dessins sont là. Et dessous, une main a ajouté à la craie : « 坊っちゃん、また来てね » (Botchan, reviens nous voir !).'],
    botchanCompagnon: { kon: ['« Te voilà devenu un personnage de roman. Il ne manque que les élèves pour se moquer de toi. »'], pon: ['« Pon ! Deux assiettes de dango, c’était ma préférée des trois. »'], chapu: ['« Chapu ! Nager dans le bain… Tu deviens comme moi ! »'], gao: ['« Gao. Botchan disait toujours la vérité. Toi aussi. »'], fuwa: ['« Fuwa… Trois petits dessins, et toute une journée dedans. »'], saya: ['« Un livre de 1906, et on le rejoue encore aujourd’hui. »'] },
    botchanKoban: ['Derrière le tableau noir, quelque chose brille : un koban !'],
    tableauFini: ['Le tableau noir de Botchan : le train, les dango, le bain. Et à la craie : « reviens nous voir ! ».'],
  },
  en: {
    noms: {
      tarte: 'The tart shop', serviettes: 'Imabari towels', mikan: 'Ehime mikan', accueil: 'The visitor centre', tobe: 'Tobe pottery', souvenirs: 'Souvenirs', kasuri: 'Iyo-kasuri cloth', bambou: 'Bamboo ware', glaces: 'Ice cream', jus: 'Mikan juice', the: 'The tea seller',
      chefGare: 'The station master', mecano: 'The engine driver', shafu: 'The rickshaw puller', guide: 'The volunteer guide', lyceenne: 'The schoolgirl', papi: 'The grandpa', gamin: 'The little boy', yukataF: 'The stroller in yukata', yukataH: 'The stroller in yukata', dangoya: 'The dango lady',
      asukaYu: 'The Asuka-no-Yu hostess', tsubakiYu: 'The Tsubaki-no-Yu attendant', jardinier: 'The camellia gardener', baigneuse: 'The bather', fudaba: 'The ticket lady', tambour: 'The drum man', photographe: 'The photographer', promeneuse: 'The stroller',
      maman: 'The mum', petit: 'The little girl', miko: 'The miko', prieur: 'The old gentleman',
    },
    tampons: {
      karakuri: ['The Botchan Karakuri Clock', 'on Hōjōen square, by the station: watch the clock strike'],
      dango: ['Botchan dango', 'in the shopping arcade: taste the three dumplings at the dango shop'],
      asuka: ['The Asuka-no-Yu annex', 'west of the arcade: in the courtyard between the two baths, the spring of the hot stream'],
      honkan: ['The Honkan bath', 'at the end of the arcade: get a ticket at the entrance of the main building'],
      sora: ['The sky promenade', 'up the stairs, south of the Honkan: the foot bath above the roofs'],
    },
    arrivee: ['Back at Dōgo Onsen, on Hōjōen square. The Botchan clock was waiting for you!'],
    virgule: '.',
    chefGare: ['Welcome to Dōgo Onsen! The station opened in 1895. Today’s building, from 1986, copies the one of 1911: cream boards, olive-green frames.', 'The shopping arcade is right across. At the far end: the Honkan, the great bathhouse.'],
    guide: ['The Botchan Karakuri Clock (坊っちゃんカラクリ時計) dates from 1994: it marks the Honkan’s hundredth year.', 'It plays every hour from 8 a.m. to 10 p.m. Step closer and watch: it grows taller to music!'],
    lyceenne: ['That’s Masaoka Shiki (正岡子規), the great haiku poet. He was born here in Matsuyama… and he loved baseball: look at his uniform!'],
    papi: ['Aaah… This foot bath is free. Its water pours from the old stone spout: it served at the Honkan from 1891 to 1954.', 'Sit down, there’s room.'],
    gamin: ['Did you see the little train? Its smoke is just steam! The driver told me.'],
    shafu: ['Rickshaw! We’ve been taking visitors round Dōgo since 1982.', 'Isaniwa shrine is close by, to the east: 135 stone steps to climb!'],
    shafuPret: ['Rickshaw! We’ve been taking visitors round Dōgo since 1982.', 'Isaniwa shrine is to the east, at the top of 135 stone steps. Shall I take you to the foot of the stairs?'],
    shafuPretNuit: ['Rickshaw! We run at night too.', 'The lanterns of Isaniwa shrine are lit. Shall I take you to the foot of the stairs?'],
    shafuNon: ['No problem. I’ll stay on the square if you change your mind.'],
    shafuOui: ['Off we go! Sit back, I do the running.'],
    mecano: ['This is the Botchan train (坊っちゃん列車). The first one ran for 67 years, from 1888; this copy has run since 2001.', 'In his novel, Sōseki says it looks like a matchbox!', 'At the terminus, a jack lifts the locomotive and the crew turn it by hand. Will you help me turn it round?'],
    mecanoEncore: ['Another half-turn? She’s ready!'],
    mecanoConsigneOrdi: ['Press A to push. She keeps going on her own momentum!', 'She must stop right in line with the rails, half a turn on. If she goes past, it’s a miss.'],
    mecanoConsigneTel: ['Tap the screen to push. She keeps going on her own momentum!', 'She must stop right in line with the rails, half a turn on. If she goes past, it’s a miss.'],
    locoAide: 'A (or tap the screen) to push: stop her in line with the rails!',
    locoTemps: (t, m) => [`“In line! ${t} seconds. ${['A true railwayman: gold medal!', 'Nice one: silver medal!', 'Bronze medal. Push harder at the start and you’ll be faster.'][m]}”`],
    locoRecord1: (t) => [`Your first record: ${t} s.`],
    locoRecord: (t) => [`New record: ${t} s!`],
    locoRecordNon: (t) => [`Your record is still ${t} s.`],
    locoTrop: ['“Too far! She went past the rails. Let’s put her back…”'],
    locoLent: ['“She’s heavy, isn’t she? We’ll try again whenever you like.”'],
    locoEncore: ['Shall we turn her once more?'],
    locoCompagnon: { kon: ['“A locomotive you turn by hand… It really is as small as a matchbox.”'], pon: ['“Pon! I pushed with my belly. Does that count?”'], chapu: ['“Chapu! It puffs steam like a kettle.”'], gao: ['“Gao! Right in line. Well guarded.”'], fuwa: ['“Fuwa… It spins like a gentle top.”'], saya: ['“Half a turn… and the journey can start again.”'] },
    karakuri: ['Music starts… and the clock begins to grow! The red body rises, and a little stage appears underneath.', 'The characters of the novel “Botchan” go round and round: the young teacher, the lovely Madonna, the vice-principal in his red shirt, the old servant.', 'The clock plays like this every hour, from 8 a.m. to 10 p.m. Then everything comes back down.'],
    karakuriCompagnon: { kon: ['“A clock hiding a theatre… I’d love to see its gears.”'], pon: ['“Pon! It grows like me after a good meal.”'], chapu: ['“Chapu! Again, again!”'], gao: ['“Gao. Four characters. None got away.”'], fuwa: ['“Fuwa… They turn like a merry-go-round.”'], saya: ['“An hour goes by, and the story starts again.”'] },
    sagiishi: ['The heron stone (鷺石). Legend says a white heron with a hurt leg used to land here, by a hot spring.', 'Every day it soaked its leg in the water. Healed, it flew away: that is how Dōgo Onsen is said to have been found.'],
    shiki: ['Masaoka Shiki (正岡子規), in a baseball uniform. Born in Matsuyama, he renewed the haiku. His poems are carved on stones all over the district.'],
    yugama: ['The stone spout (湯釜) in the middle of the foot bath: hot water flowed through it into the Honkan’s bath from 1891 to 1954.'],
    haiku: ['A stone carved with a haiku by Yanagihara Kyokudō: “春風や ふね伊予に寄りて 道後の湯”.', 'The spring wind, a boat calling at Iyo, and the bath of Dōgo.'],
    plan: ['The district map. The station and Hōjōen square; the L-shaped arcade; at its end, the Honkan. To the west, the Asuka-no-Yu annex and Tsubaki-no-Yu. South of the Honkan, the hill and its sky promenade.'],
    tarte: ['The tart of Matsuyama: a sponge rolled around red-bean paste scented with yuzu. Nothing like the tarts you know!'],
    serviettes: ['Imabari towels, woven here in Ehime. Soft, and they drink water at once: perfect for the bath!'],
    mikan: ['Ehime is the land of mikan, Japan’s mandarins. Taste one: these are as sweet as honey.'],
    accueil: ['Welcome to Dōgo! It is said to be Japan’s oldest onsen: about 3,000 years of history.', 'The arcade is called Dōgo Haikara-dōri (道後ハイカラ通り): 250 metres in an L, about sixty shops.'],
    tobe: ['Tobe ware (砥部焼): white, thick porcelain painted in blue. It is made close to Matsuyama. It doesn’t break easily!'],
    souvenirs: ['Hime-daruma dolls, round lucky charms… and the baths’ emblem: the yudama (湯玉), a drop shaped like a jewel.'],
    kasuri: ['Iyo-kasuri (伊予絣): indigo cotton with small white patterns, dyed thread by thread before weaving. A Matsuyama speciality.'],
    bambou: ['Iyo bamboo ware. These baskets carry your towel and soap to the bath.'],
    glaces: ['Mikan ice cream, matcha ice cream! Even better after a bath.'],
    jus: ['Mikan juice, squeezed this morning! In Ehime, they say it even comes out of the taps.'],
    the: ['Green tea and roasted tea. A bath, a tea, a dango: a perfect day in Dōgo.'],
    yukataF: ['We’re staying at the ryokan next door. Here you stroll in a yukata from one bath to the next!'],
    yukataFNuit: ['In the evening the arcade turns golden under its lanterns. I love it.'],
    yukataH: ['I’ve done all three baths: the Honkan, Tsubaki-no-Yu and the Asuka-no-Yu annex. My favourite? I can’t choose.'],
    dangoya: ['Welcome! Botchan dango: three dumplings on a skewer. The green one is matcha, the yellow one egg, the brown one red bean.', 'They’ve had that name since 1921, after Sōseki’s novel: Botchan loved them. A plate for you?'],
    dangoyaDeux: ['You again! Did you know Botchan ate two plates? A second one?'],
    dangoyaEncore: ['Two plates, just like Botchan! Another one all the same?'],
    dangoMange: ['You sit on the red felt. Three soft dumplings, still warm: slightly bitter matcha, gentle egg, sweet bean.'],
    dangoMange2: ['A second plate! All three colours go again. Just as good.'],
    dangoCompagnon: { kon: ['“Three colours, three tastes… I’ll keep the green one for last.”'], pon: ['“Pon! Two plates? I could eat seven!”'], chapu: ['“Chapu… It sticks to my teeth. I love it!”'], gao: ['“Gao. A skewer is a small spear too.”'], fuwa: ['“Fuwa… They’re round and soft like me.”'], saya: ['“A simple taste, unchanged for a hundred years.”'] },
    asukaYu: ['Welcome to the Asuka-no-Yu annex (飛鳥乃湯泉)! It opened in 2017, in the style of the Asuka period, 1,400 years ago.', 'It tells of ancient Dōgo: Prince Shōtoku is said to have bathed here in 596.'],
    tsubakiYu: ['This is Tsubaki-no-Yu (椿の湯), the locals’ bath. It looks like a merchant’s storehouse, with its grey tiles.', 'Tsubaki means camellia: the flower of the city of Matsuyama.'],
    jardinier: ['There are about twenty kinds of camellia in this courtyard. It’s called the camellia forest (椿の森).'],
    baigneuse: ['Dōgo’s water comes from 18 springs. They are blended to about 42 degrees, never heated, never diluted.', 'It’s very soft: your skin feels like silk!'],
    source: ['The hot stream (湯の川) starts here. It runs over pebbles, steams, and passes under the little granite bridge.', 'Beside it, the standing stone (温泉碑) recalls a lost stele: the one Prince Shōtoku is said to have raised when he came to Dōgo.'],
    sourceNuit: ['At night the hot stream steams under the lanterns. You can hear the water running over the pebbles.'],
    asukaCompagnon: { kon: ['“A stream that steams… I’d dip the tip of my tail in it.”'], pon: ['“Pon! Hot water running all by itself. No kettle needed!”'], chapu: ['“Chapu! A hot stream! I want one at home.”'], gao: ['“Gao. Camellias, stones, water. A well-guarded court.”'], fuwa: ['“Fuwa… The steam tickles me.”'], saya: ['“The water comes from deep under the earth. It took a long time to rise this far.”'] },
    stele: ['The stone of the springs (温泉碑). It is made after a lost stele, the Iyo-no-yu-no-oka-no-hi (伊予湯岡碑), which Prince Shōtoku is said to have raised here in 596.'],
    fudaba: ['Welcome to the Dōgo Onsen Honkan (道後温泉本館). It was rebuilt in 1894 and has been a treasure of Japan since 1994.', 'The bath of the gods (神の湯) is open. A ticket?'],
    fudabaEncore: ['You’re back! Another dip in the bath of the gods?'],
    fudabaOui: 'A ticket!',
    fudabaBillet: ['Here is your wooden tag. The changing rooms are at the back. Enjoy your bath!'],
    bain: ['The bath of the gods (神の湯). You slip into the water up to your shoulders. Aaah… It is hot, and soft as silk.', 'The pool is granite. In the middle, the great stone spout (湯釜) lets the spring water flow. On the wall, tiles of Tobe porcelain.'],
    bainCompagnon: { kon: ['“I’ll stay on the edge. A wet fox smells like a wet fox.”'], pon: ['“Pon… I’ll guard the buckets. And if there’s a snack after, I’m here.”'], chapu: ['“Chapu! Hot water! … All right, I’ll be good on the edge.”'], gao: ['“Gao. I’m watching your things.”'], fuwa: ['“Fuwa… With all this steam it looks like a cloud. I’m at home.”'], saya: ['“Two gods are said to have bathed here. Perhaps the water remembers.”'] },
    bainNager: ['The pool is big, and nobody is around… A few strokes?'],
    bainNagerOui: 'I swim!',
    bainNagerNon: 'I behave',
    bainPancarte: ['Splash! Three strokes, a turn… and you see the board on the wall: “坊っちゃん泳ぐべからず”.', '“Botchan, no swimming!” In Sōseki’s novel, the young teacher swam in the bath when he was alone… until a notice forbade it.'],
    bainSortie: ['You come out all pink and light. Outside the air is cool: no wonder people have been coming here for so long.'],
    tambourSoir: ['High up in the Shinrokaku tower (振鷺閣) there is a drum. It is beaten at 6 a.m., at noon and at 6 p.m.: one of Japan’s hundred soundscapes.', 'Shall I beat the evening drum? At night the tower glows red.'],
    tambourMatin: ['Good evening! The tower’s red glass is glowing, did you see? Shall I beat the six strokes of the morning?'],
    photographe: ['The Honkan has three storeys, roofs in every direction, and a white heron on top. I can’t fit it all in my picture!'],
    photographeNuit: ['At night the red glass of the drum tower lights up. Now is the time for the photo!'],
    promeneuse: ['Did you see the round stone behind the fence? It’s the Tama-no-ishi (玉の石). I like its story.'],
    tama: ['The Tama-no-ishi (玉の石). Legend says the god Ōkuninushi bathed the little god Sukunahikona, who was ill, in Dōgo’s water.', 'Healed, Sukunahikona danced on a stone. This is said to be the one.'],
    sora: ['The sky promenade (空の散歩道). You soak your feet in hot water and look: the Honkan’s roofs are right below.', 'At the top of the roofs, the little drum tower and its white heron.'],
    soraNuit: ['Feet in hot water, under the stars. Below, the Honkan is all lit up, and the glass of its tower glows red.'],
    soraCompagnon: { kon: ['“From here you can see the roofs are all different. As if houses had been added to one another.”'], pon: ['“Pon… Warm feet, a belly full of dango. I’m not moving.”'], chapu: ['“Chapu! Feet in… and head too!”'], gao: ['“Gao. From here I watch the whole district.”'], fuwa: ['“Fuwa… The steam rises all the way up to us.”'], saya: ['“The heron up there has watched the town for over a hundred years.”'] },
    table: ['The roofs of the Honkan. Four wings round a core, built at different times; in the middle, the Shinrokaku tower and its white heron.'],
    tableNuit: ['The Honkan at night: its paper windows lit, and the red glass of the drum tower.'],
    maman: ['We came up the stairs. From here you see the Honkan’s roofs… and you can soak your feet for free!'],
    petit: ['Look! There’s a white bird at the very top of the roof! It never moves…'],
    miko: ['Welcome to Yu Jinja (湯神社), the shrine of the springs. People pray here to the two gods who gave birth to the onsen: Ōkuninushi and Sukunahikona.', 'In 1707 a great earthquake stopped the spring. People prayed here, and the water came back. Ever since, each March, the springs are thanked.'],
    prieur: ['I climb up here every morning, then go down for my bath. Sixty years now!'],
    priere: ['A coin in the box, two bows, two claps, one bow. You thank the hot springs of Dōgo.'],
    nakajima: ['A small shrine beside Yu Jinja: 中嶋神社. People pray here to the god of sweets and citrus. The confectioners of Shikoku founded it in 1957.'],
    chatRoux: ['A ginger cat sleeps in the sun, curled up. It picked the best view in Dōgo.'],
    chatPie: ['The shrine’s cat. It looks at you, then licks a paw, very busy.'],
    tableau: ['A blackboard. At the top, in chalk: “坊っちゃん”, Botchan. In the novel, his pupils wrote on the board everything their teacher had done in Dōgo the day before!', 'Three boxes, three things Botchan did:'],
    afaire_train: ['一: nothing yet. Botchan rode the little train. At the station, the driver needs help.'],
    afaire_dango: ['二: nothing yet. Botchan ate two plates of dango, not one!'],
    afaire_bain: ['三: nothing yet. Botchan swam in the Honkan’s bath…'],
    fait_train: ['一: a little train drawn in chalk. Done!'],
    fait_dango: ['二: a skewer of dango. Done!'],
    fait_bain: ['三: a bather in a bath. Done!'],
    exploit_train: ['You turned Botchan’s “matchbox” round!'],
    exploit_dango: ['Two plates of dango, like Botchan!'],
    exploit_bain: ['You swam in the bath, like Botchan!'],
    exploitTableau: ['It looks as if someone has just written on the blackboard, at the mouth of the arcade, on the station side…'],
    exploitTous: ['Botchan’s three things are done! Go and see the blackboard, at the mouth of the arcade, on the station side.'],
    tableauTrois: ['The train, the dango, the bath: all three drawings are there. And below, a hand has added in chalk: “坊っちゃん、また来てね” (Botchan, come and see us again!).'],
    botchanCompagnon: { kon: ['“You’ve become a character in a novel. Only the pupils are missing to tease you.”'], pon: ['“Pon! Two plates of dango was my favourite of the three.”'], chapu: ['“Chapu! Swimming in the bath… You’re turning into me!”'], gao: ['“Gao. Botchan always told the truth. So do you.”'], fuwa: ['“Fuwa… Three little drawings, and a whole day inside them.”'], saya: ['“A book of 1906, and we still play it out today.”'] },
    botchanKoban: ['Behind the blackboard, something shines: a koban!'],
    tableauFini: ['Botchan’s blackboard: the train, the dango, the bath. And in chalk: “come and see us again!”.'],
  },
  ja: {
    noms: {
      tarte: 'タルトの　みせ', serviettes: '今治タオルの　みせ', mikan: 'みかんの　みせ', accueil: '観光案内所', tobe: '砥部焼の　みせ', souvenirs: 'おみやげの　みせ', kasuri: '伊予かすりの　みせ', bambou: '竹細工の　みせ', glaces: 'アイスの　みせ', jus: 'みかんジュースの　みせ', the: 'お茶の　みせ',
      chefGare: 'えきちょうさん', mecano: 'うんてんしさん', shafu: '人力車の　おにいさん', guide: 'ボランティアガイド', lyceenne: '女子高生', papi: 'おじいさん', gamin: '男の子', yukataF: 'ゆかたの　おねえさん', yukataH: 'ゆかたの　おにいさん', dangoya: 'だんごやの　おばあさん',
      asukaYu: '飛鳥乃湯泉の　おねえさん', tsubakiYu: '椿の湯の　おにいさん', jardinier: 'つばきの　にわしさん', baigneuse: 'ゆあがりの　おねえさん', fudaba: 'ふだばの　おねえさん', tambour: 'たいこの　おにいさん', photographe: 'カメラマン', promeneuse: 'さんぽの　おねえさん',
      maman: 'おかあさん', petit: '女の子', miko: 'みこさん', prieur: 'おじいさん',
    },
    tampons: {
      karakuri: ['坊っちゃんカラクリ時計', 'えきの　そば、放生園：とけいが　なるのを　みる'],
      dango: ['坊っちゃん団子', 'しょうてんがいの　だんごやで　三色だんごを　たべる'],
      asuka: ['飛鳥乃湯泉', 'しょうてんがいの　にし：ふたつの　ゆの　あいだの　なかにわ、ゆの川の　はじまり'],
      honkan: ['本館の　神の湯', 'しょうてんがいの　おく：本館の　いりぐちで　ふだを　かう'],
      sora: ['空の散歩道', '本館の　みなみの　かいだんの　うえ：やねの　うえの　あしゆ'],
    },
    arrivee: ['道後温泉の　放生園に　もどって　きたよ。坊っちゃんの　とけいが　まって　いた！'],
    virgule: '.',
    chefGare: ['道後温泉へ　ようこそ！　この　えきは　1895年に　できた。いまの　えきしゃは　1986年に、1911年の　えきしゃを　そっくりに　たてなおした　ものだよ。', 'しょうてんがいは　すぐ　まえ。その　おくに　本館が　あるよ。'],
    guide: ['坊っちゃんカラクリ時計は　1994年、本館の　100さいを　いわって　つくられた。', 'あさ　8時から　よる　10時まで、1時間ごとに　うごくよ。ちかくで　見て　ごらん。おんがくに　あわせて　せが　のびるんだ！'],
    lyceenne: ['この人は　正岡子規。はいくの　大せんせい。ここ　松山で　生まれたの。やきゅうが　大すきだったから、ユニフォームを　きて　いるんだよ！'],
    papi: ['ああ…　この　あしゆは　ただ　じゃよ。お湯は　むかしの　石の　湯釜から　出て　おる。1891年から　1954年まで　本館で　つかわれた　ものじゃ。', 'まあ　すわりなさい。まだ　あいて　おるよ。'],
    gamin: ['ちいさな　きしゃ、見た？　あの　けむり、ほんとは　ゆげなんだって！　うんてんしさんが　おしえて　くれた。'],
    shafu: ['人力車だよ！　1982年から　道後を　あんない　して　いるんだ。', '伊佐爾波神社は　すぐ　ひがし。石だんが　135だん　あるよ！'],
    shafuPret: ['人力車だよ！　1982年から　道後を　あんない　して　いるんだ。', '伊佐爾波神社は　ひがしに　あるよ。135だんの　石だんの　上だ。石だんの　下まで　のって　いく？'],
    shafuPretNuit: ['人力車だよ！　よるも　はしるんだ。', '伊佐爾波神社の　ちょうちんに　ひが　ついたよ。石だんの　下まで　のって　いく？'],
    shafuNon: ['いいよ。気が　かわったら、ひろばに　いるからね。'],
    shafuOui: ['しゅっぱつ！　すわって　いて。はしるのは　ぼくだ。'],
    mecano: ['これが　坊っちゃん列車。はじめの　きしゃは　1888年から　67年かん　はしった。これは　その　そっくりさんで、2001年から　はしって　いる。', '漱石は　しょうせつで「マッチ箱のような汽車」と　かいたんだ！', 'しゅうてんでは、ジャッキで　きかんしゃを　もちあげて、人の　手で　むきを　かえる。てつだって　くれる？'],
    mecanoEncore: ['もう　いちど　まわす？　じゅんびは　できて　いるよ！'],
    mecanoConsigneOrdi: ['A を　おすと　おせる。いきおいで　しばらく　まわりつづけるよ！', 'はんたいむきに　なって、レールと　まっすぐに　とまれば　せいこう。いきすぎたら　しっぱいだ。'],
    mecanoConsigneTel: ['がめんを　タッチすると　おせる。いきおいで　しばらく　まわりつづけるよ！', 'はんたいむきに　なって、レールと　まっすぐに　とまれば　せいこう。いきすぎたら　しっぱいだ。'],
    locoAide: 'A（または　画面を　タッチ）で　おす：レールに　まっすぐ　とめよう！',
    locoTemps: (t, m) => [`「ぴったり！　${t}びょう。${['りっぱな　てつどういんだ：金メダル！', 'いいね：銀メダル！', '銅メダル。はじめに　つよく　おすと、もっと　はやく　なるよ。'][m]}」`],
    locoRecord1: (t) => [`はじめての　きろく：${t}びょう。`],
    locoRecord: (t) => [`しんきろく：${t}びょう！`],
    locoRecordNon: (t) => [`きろくは　${t}びょうの　まま。`],
    locoTrop: ['「いきすぎ！　レールを　こえて　しまった。もとに　もどそう…」'],
    locoLent: ['「おもいだろう？　また　いつでも　やって　みよう。」'],
    locoEncore: ['もう　いちど　まわす？'],
    locoCompagnon: { kon: ['「手で　まわす　きかんしゃ…　ほんとうに　マッチ箱みたいに　小さいね。」'], pon: ['「ポン！　おなかで　おしたよ。これも　かぞえて　くれる？」'], chapu: ['「チャプ！　やかんみたいに　ゆげを　ふいてる。」'], gao: ['「ガオ！　ぴったり　まっすぐ。よく　まもった。」'], fuwa: ['「フワ…　やさしい　こまみたいに　まわるね。」'], saya: ['「むきを　かえて…　また　たびが　はじまる。」'] },
    karakuri: ['おんがくが　はじまる…　とけいが　のびて　いく！　赤い　からだが　上がって、下に　小さな　ぶたいが　あらわれる。', 'しょうせつ「坊っちゃん」の　人たちが　くるくる　まわる。わかい　せんせい、マドンナ、赤シャツ、ばあやの　清（きよ）。', 'まいじ、あさ　8時から　よる　10時まで。おわると　ぜんぶ　もとに　もどる。'],
    karakuriCompagnon: { kon: ['「げきじょうを　かくした　とけい…　はぐるまを　見て　みたいな。」'], pon: ['「ポン！　たくさん　たべた　ぼくみたいに　大きく　なる。」'], chapu: ['「チャプ！　もういっかい、もういっかい！」'], gao: ['「ガオ。よにん。だれも　にげて　いない。」'], fuwa: ['「フワ…　メリーゴーラウンドみたいに　まわるね。」'], saya: ['「一時間　たつと、ものがたりは　また　はじまる。」'] },
    sagiishi: ['鷺石（さぎいし）。むかし、足を　けがした　白い　さぎが、ここの　あたたかい　いずみに　まい　おりたと　いう。', 'まい日　足を　お湯に　ひたし、なおると　とんで　いった。こうして　道後温泉が　見つかったと　つたえられて　いる。'],
    shiki: ['正岡子規。やきゅうの　ユニフォームすがた。松山で　生まれ、はいくを　あたらしく　した人。まちの　あちこちの　石に　はいくが　ほられて　いる。'],
    yugama: ['あしゆの　まんなかの　湯釜（ゆがま）。1891年から　1954年まで、本館の　おふろに　お湯を　そそいで　いた。'],
    haiku: ['柳原極堂の　はいくが　ほられた　石。「春風や　ふね伊予に寄りて　道後の湯」。', '春の　かぜ、伊予に　つく　ふね、そして　道後の　お湯。'],
    plan: ['まちの　ちず。えきと　放生園、L字の　しょうてんがい、その　おくに　本館。にしに　飛鳥乃湯泉と　椿の湯。本館の　みなみに　おかと　空の散歩道。'],
    tarte: ['松山の　タルト。ゆずの　かおりの　あんこを、カステラで　くるりと　まいた　おかしだよ。'],
    serviettes: ['今治タオル。ここ　愛媛で　おられて　いる。やわらかくて、水を　すぐ　すう。おふろに　ぴったり！'],
    mikan: ['愛媛は　みかんの　くに。たべて　ごらん。はちみつみたいに　あまいよ。'],
    accueil: ['道後へ　ようこそ！　日本で　いちばん　ふるい　温泉と　いわれて　いる。およそ　3000年の　れきしが　あるよ。', 'この　しょうてんがいは　道後ハイカラ通り。L字に　250メートル、おみせは　60けん　ほど。'],
    tobe: ['砥部焼（とべやき）。白くて　あつい　じきに、あいいろの　え。松山の　ちかくで　つくって　いる。われにくいよ！'],
    souvenirs: ['姫だるま、まるい　おまもり…　そして　温泉の　しるし、湯玉（ゆだま）。たからの　たまの　かたちの　しずくだよ。'],
    kasuri: ['伊予かすり。あい色の　もめんに　白い　小さな　もよう。おる　まえに　糸を　そめて　つくる、松山の　めいぶつ。'],
    bambou: ['伊予の　竹細工。この　かごに　タオルと　せっけんを　いれて　おふろに　いくんだ。'],
    glaces: ['みかんアイスに　まっちゃアイス！　おふろあがりは　もっと　おいしいよ。'],
    jus: ['けさ　しぼった　みかんジュース！　愛媛では　じゃぐちからも　出ると　いわれて　いるよ。'],
    the: ['りょくちゃと　ほうじちゃ。おふろ、お茶、だんご。道後の　さいこうの　一日だね。'],
    yukataF: ['となりの　りょかんに　とまって　いるの。ここでは　ゆかたで　お湯から　お湯へ　さんぽ　するのよ！'],
    yukataFNuit: ['よるは　ちょうちんで　しょうてんがいが　きんいろ。大すき。'],
    yukataH: ['本館、椿の湯、飛鳥乃湯泉。みっつ　ぜんぶ　はいった。どれが　いちばんか　きめられないな。'],
    dangoya: ['いらっしゃい！　坊っちゃん団子。くしに　みっつ。みどりは　まっちゃ、きいろは　たまご、ちゃいろは　あずき。', '1921年から　この　名まえ。漱石の　しょうせつの　坊っちゃんが　大すきだったからね。ひとさら　どう？'],
    dangoyaDeux: ['また　きたね！　坊っちゃんは　ふたさら　たべたんだよ。もう　ひとさら？'],
    dangoyaEncore: ['ふたさら、坊っちゃんと　おなじ！　それでも　もう　ひとさら？'],
    dangoMange: ['赤い　もうせんに　すわる。まだ　あたたかい　やわらかな　だんごが　みっつ。ほろにがい　まっちゃ、やさしい　たまご、あまい　あずき。'],
    dangoMange2: ['ふたさらめ！　みっつの　いろを　また　ぺろり。やっぱり　おいしい。'],
    dangoCompagnon: { kon: ['「みっつの　いろ、みっつの　あじ…　みどりは　さいごに　とって　おこう。」'], pon: ['「ポン！　ふたさら？　ぼくなら　ななさら　たべる！」'], chapu: ['「チャプ…　はに　くっつく。大すき！」'], gao: ['「ガオ。くしは　小さな　やりでも　ある。」'], fuwa: ['「フワ…　ぼくみたいに　まるくて　やわらかい。」'], saya: ['「100年　かわらない、すなおな　あじ。」'] },
    asukaYu: ['飛鳥乃湯泉へ　ようこそ！　2017年に　できました。1400年まえの　飛鳥じだいの　つくりです。', 'むかしの　道後の　ものがたり。596年に　聖徳太子が　お湯に　いらしたと　つたわって　います。'],
    tsubakiYu: ['ここは　椿の湯。まちの　人の　おふろだよ。はいいろの　かわらの、くらやしきふうの　たてもの。', 'つばきは　松山市の　花なんだ。'],
    jardinier: ['この　なかにわには　つばきが　20しゅるい　ほど。「椿の森」と　よばれて　いるよ。'],
    baigneuse: ['道後の　お湯は　18の　げんせんから。まぜて　42ど　くらいに　するの。わかさず、水も　たさずにね。', 'とても　やわらかくて、はだが　きぬみたいに　すべすべ！'],
    source: ['湯の川は　ここから　はじまる。小石の　上を　ながれ、ゆげを　あげ、みかげ石の　小さな　はしを　くぐる。', 'となりの　温泉碑は、なくなった　石ぶみを　しのぶ　もの。聖徳太子が　道後に　来た　とき　たてたと　いう。'],
    sourceNuit: ['よる、湯の川が　とうろうの　下で　ゆげを　あげる。小石の　上を　はしる　水の　音が　きこえる。'],
    asukaCompagnon: { kon: ['「ゆげの　出る　小川…　しっぽの　先を　つけて　みたいな。」'], pon: ['「ポン！　ひとりでに　ながれる　お湯。やかんが　いらない！」'], chapu: ['「チャプ！　あたたかい　小川！　うちにも　ほしい。」'], gao: ['「ガオ。つばき、石、水。よく　まもられた　にわだ。」'], fuwa: ['「フワ…　ゆげが　くすぐったい。」'], saya: ['「この　水は　ふかい　土の　下から　来る。ここまで　のぼるのに　長い　時が　かかった。」'] },
    stele: ['温泉碑（おんせんひ）。なくなった　伊予湯岡碑を　もとに　つくられた。596年に　聖徳太子が　ここに　たてたと　いう　石ぶみ。'],
    fudaba: ['道後温泉本館へ　ようこそ。1894年に　たてなおされ、1994年から　国の　たからです。', '神の湯に　はいれますよ。ふだを　おもとめですか？'],
    fudabaEncore: ['おかえりなさい！　もう　いちど　神の湯に？'],
    fudabaOui: 'ふだを　ください！',
    fudabaBillet: ['はい、木の　ふだです。だついじょは　おくです。ごゆっくり！'],
    bain: ['神の湯。かたまで　お湯に　つかる。ああ…　あつくて、きぬみたいに　やわらかい。', 'ゆぶねは　みかげ石。まんなかの　大きな　湯釜から　お湯が　ながれる。かべには　砥部焼の　タイル。'],
    bainCompagnon: { kon: ['「ぼくは　ふちで　まつよ。ぬれた　きつねは　ぬれた　きつねの　においが　するからね。」'], pon: ['「ポン…　おけを　みはって　いる。あとで　おやつが　あるなら　ここに　いるよ。」'], chapu: ['「チャプ！　あたたかい　水！　…わかった、ふちで　おとなしく　する。」'], gao: ['「ガオ。にもつは　ぼくが　見て　いる。」'], fuwa: ['「フワ…　ゆげで　くもみたい。うちに　いるみたい。」'], saya: ['「ふたはしらの　神さまが　ここで　お湯に　つかったと　いう。水は　おぼえて　いるかも　しれない。」'] },
    bainNager: ['ゆぶねは　ひろくて、だれも　いない…　すこし　およぐ？'],
    bainNagerOui: 'およぐ！',
    bainNagerNon: 'おとなしく　する',
    bainPancarte: ['ざぶん！　みかき、くるり…　かべの　ふだが　見えた。「坊っちゃん泳ぐべからず」。', '漱石の　しょうせつで、わかい　せんせいは　だれも　いない　とき　お湯で　およいで　いた。ある日、はりがみで　きんしされて　しまう。'],
    bainSortie: ['ぽかぽか、ピンクいろに　なって　出て　きた。そとの　かぜが　すずしい。むかしから　みんなが　ここに　来る　わけが　わかるね。'],
    tambourSoir: ['いちばん　上の　振鷺閣（しんろかく）に　たいこが　ある。あさ　6時、ひる、ゆうがた　6時に　うつ。日本の　音風景100選の　ひとつだよ。', 'ゆうがたの　たいこを　うとうか？　よるは　とうが　赤く　ひかるよ。'],
    tambourMatin: ['こんばんは！　とうの　赤い　ガラスが　ひかって　いるの、見た？　あさの　六つの　たいこを　うとうか？'],
    photographe: ['本館は　3がいだて。やねが　あっちにも　こっちにも。てっぺんには　白い　さぎ。しゃしんに　ぜんぶ　はいらないよ！'],
    photographeNuit: ['よるは　たいこの　とうの　赤い　ガラスが　ひかる。しゃしんを　とるなら　いまだ！'],
    promeneuse: ['さくの　むこうの　まるい　石、見た？　玉の石（たまのいし）。あの　おはなし、すきなの。'],
    tama: ['玉の石。大国主命が、びょうきの　少彦名命を　道後の　お湯に　いれたと　いう。', 'げんきに　なった　少彦名命は　石の　上で　おどった。それが　この　石だと　つたえられて　いる。'],
    sora: ['空の散歩道。あたたかい　お湯に　足を　つけて　ながめる。本館の　やねが　すぐ　下に　ある。', 'やねの　てっぺんには　小さな　たいこの　とうと　白い　さぎ。'],
    soraNuit: ['ほしの　下で　足を　お湯に。下では　本館に　あかりが　ともり、とうの　ガラスが　赤く　ひかる。'],
    soraCompagnon: { kon: ['「ここから　見ると、やねが　ぜんぶ　ちがう。いえを　つぎたして　いったみたいだ。」'], pon: ['「ポン…　足は　ぽかぽか、おなかは　だんごで　いっぱい。もう　うごかない。」'], chapu: ['「チャプ！　足を　いれて…　あたまも！」'], gao: ['「ガオ。ここから　まちじゅうを　見はる。」'], fuwa: ['「フワ…　ゆげが　ここまで　のぼって　くる。」'], saya: ['「あの　さぎは　100年より　ながく　まちを　見て　いる。」'] },
    table: ['本館の　やね。まんなかを　かこむ　よっつの　むねは、ちがう　時代に　たてられた。まんなかに　振鷺閣と　白い　さぎ。'],
    tableNuit: ['よるの　本館。しょうじの　まどに　あかり、たいこの　とうの　赤い　ガラス。'],
    maman: ['かいだんを　のぼって　きたの。ここから　本館の　やねが　見えるし、ただで　あしゆも　できるのよ！'],
    petit: ['見て！　やねの　てっぺんに　白い　とりが　いる！　ぜんぜん　うごかないよ…'],
    miko: ['湯神社へ　ようこそ。温泉を　ひらいた　ふたはしらの　神さま、大国主命と　少彦名命を　おまつり　して　います。', '1707年の　大じしんで　お湯が　とまりました。ここで　いのると　お湯が　もどった。それから　まいとし　3月に　お湯に　かんしゃ　します。'],
    prieur: ['まいあさ　ここに　のぼって、それから　おふろに　おりる。もう　60年じゃ！'],
    priere: ['おさいせんを　いれ、二れい、二はくしゅ、一れい。道後の　お湯に　ありがとうを　つたえる。'],
    nakajima: ['湯神社の　となりの　小さな　おやしろ：中嶋神社。おかしと　みかんの　神さま。四国の　おかしやさんたちが　1957年に　たてた。'],
    chatRoux: ['ちゃいろの　ねこが　ひなたで　まるく　なって　ねて　いる。道後で　いちばんの　ながめを　えらんだね。'],
    chatPie: ['じんじゃの　ねこ。こっちを　見て、それから　足を　なめる。いそがしそう。'],
    tableau: ['こくばん。上に　チョークで「坊っちゃん」。しょうせつでは、せいとたちが　せんせいの　まえの日の　ことを　ぜんぶ　こくばんに　かいたんだ！', 'みっつの　わく、坊っちゃんが　した　みっつの　こと：'],
    afaire_train: ['一：まだ　なにも　ない。坊っちゃんは　小さな　きしゃに　のった。えきで　うんてんしさんが　てつだいを　まって　いる。'],
    afaire_dango: ['二：まだ　なにも　ない。坊っちゃんは　だんごを　ひとさら　じゃなく　ふたさら　たべた！'],
    afaire_bain: ['三：まだ　なにも　ない。坊っちゃんは　本館の　お湯で　およいだ…'],
    fait_train: ['一：チョークの　小さな　きしゃ。できた！'],
    fait_dango: ['二：だんごの　くし。できた！'],
    fait_bain: ['三：お湯に　つかる　人。できた！'],
    exploit_train: ['坊っちゃんの「マッチ箱」を　まわした！'],
    exploit_dango: ['だんご　ふたさら、坊っちゃんと　おなじ！'],
    exploit_bain: ['お湯で　およいだ、坊っちゃんと　おなじ！'],
    exploitTableau: ['しょうてんがいの　いりぐち、えきの　ほうの　こくばんに、だれかが　なにか　かいたみたい…'],
    exploitTous: ['坊っちゃんの　みっつの　ことが　そろった！　しょうてんがいの　いりぐち、えきの　ほうの　こくばんを　見に　いこう。'],
    tableauTrois: ['きしゃ、だんご、おふろ。みっつの　えが　そろった。その　下に　チョークで「坊っちゃん、また来てね」。'],
    botchanCompagnon: { kon: ['「きみは　しょうせつの　人に　なったね。からかう　せいとが　いない　だけだ。」'], pon: ['「ポン！　だんご　ふたさらが　いちばん　すきだった。」'], chapu: ['「チャプ！　お湯で　およぐ…　ぼくに　にて　きたね！」'], gao: ['「ガオ。坊っちゃんは　いつも　ほんとうの　ことを　いった。きみもだ。」'], fuwa: ['「フワ…　小さな　え　みっつに、まる一日が　はいって　いる。」'], saya: ['「1906年の　本を、いまも　こうして　あそんで　いる。」'] },
    botchanKoban: ['こくばんの　うらで　なにかが　ひかる：小判だ！'],
    tableauFini: ['坊っちゃんの　こくばん。きしゃ、だんご、おふろ。そして　チョークで「また来てね」。'],
  },
};
// (deux boutiques de la même sorte portent le même nom)
for (const L of Object.values(TEXTES)) for (const s of ['tarte', 'serviettes', 'tobe', 'kasuri', 'bambou']) L.noms[`${s}2`] = L.noms[s];
