// ================================================================
//  Nagoro, le village des épouvantails (名頃かかしの里), vallée d'Iya, ville de Miyoshi, préfecture de Tokushima (2026-12-16 : le
//  dix-septième lieu de la balade ; le propriétaire : « Tu peux faire une nouvelle balade qui sera Village des épouvantails de Nagoro :
//  utilise la même méthodologie que les autres pour créer ce lieu »). Une route de montagne, une rivière, une poignée de maisons, et
//  des habitants de tissu partout.
//  — au nord, la route est fermée par un chantier (ses ouvriers sont des épouvantails) ; l'abribus et ses voyageurs qui attendent ;
//  — le champ de paille et ses paysans, la vieille maison et sa longue véranda (縁側) où une rangée d'épouvantails prend le soleil ;
//  — l'atelier かかし工房, dans l'ancienne école maternelle, où l'on fabrique le sien ; le poteau « かかしの里 » ;
//  — le pont sur la rivière Iya (祖谷川), l'école fermée en 2012 : sa classe, son gymnase en fête ;
//  — au sud, le bord de la route au-dessus de la rivière, et le barrage au fond de la vallée.
//  Les sources (miyoshi-city.jp, miyoshi-tourism.jp, le plan réel d'OpenStreetMap et du GSI, la vidéo du propriétaire) et ce qui n'est
//  pas confirmé sont dans instructions/balade.md, « Nagoro ». Le vrai village s'étire sur 600 m de route : il est ici resserré sur 150 m,
//  dans le même ordre, et ses bâtiments gardent leur place les uns par rapport aux autres. Les gens et leurs histoires sont inventés.
//  Repère : x vers l'est, z vers le sud, y vers le haut, en mètres ; la route descend la carte du nord au sud, la rivière est à l'ouest
//  d'elle, l'école de l'autre côté. cap : devant = (sin, cos). ctx : { THREE, atelier, P (palette), peinture, perso, maillage }.
// ================================================================
import { creerMonde, interactionsBancs, lisse, hasard, bruitDoux } from './monde.js';
import { MATIERES as M } from './textures.js';
import { indiceVu, secretTrouve } from './tresors.js';
import { colombage, faceDe } from './dogo.js';
import { chevronsPans, fenetreCreuse, piedPierre, soubassement } from './assemblages.js';

// Ses arbres, ses poupées, ses pierres, sculptés dans Blender (le style doux ; arbres.js, sculptures.js). Un raté du réseau : ceux de l'atelier.
let SCULPTURES = null;
let LAMPES = null; // les lampes du style doux (lampes.js, 2026-12-27) : lanterne() et chochin() les prennent d'elles-mêmes ; les autres (lampadaires, perche, bronze…) se demandent ici
let FONTAINES = null; // les fontaines du style doux, sculptées dans Blender (fontaines.js, 2026-12-31) ; un raté du réseau : celles de l'atelier
export async function preparer() {
  const lampes = import('./lampes.js').catch(() => null);
  const fontaines = import('./fontaines.js').then(({ puiser }) => puiser(import('./sculptures/fontaines.js'), import('./sculptures/fontaine-nagoro.js'))).catch(() => null);
  const arbres = import('./arbres.js').then((m) => m.planter(import('./sculptures/cerisiers.js'), import('./sculptures/feuillus.js'), import('./sculptures/cedres.js')));
  try {
    const [{ lireSculpture }, formes, pierres] = await Promise.all([import('./sculptures.js'), import('./sculptures/nagoro.js'), import('./sculptures/kinkakuji.js')]);
    SCULPTURES = { ...lireSculpture(pierres.default), ...lireSculpture(formes.default) };
  } catch { SCULPTURES = null; }
  await arbres;
  LAMPES = await lampes;
  FONTAINES = await fontaines;
}

const PI = Math.PI;
const melange = (a, b, t) => a + (b - a) * t;
// (le record du lancer de balles, et l'épouvantail qu'on a fabriqué : gardés d'une visite à l'autre)
const lireCle = (cle) => { try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; } };
const ecrireCle = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée */ } };
const lireRecord = (cle) => lireCle('baladeRecords')?.[cle] ?? null;
const ecrireRecord = (cle, v) => ecrireCle('baladeRecords', { ...(lireCle('baladeRecords') || {}), [cle]: v });
const CLE_MIEN = 'baladeEpouvantail';
/** La distance au bord d'un rectangle [x0, x1, z0, z1] (négative dedans). */
const dRect = ([x0, x1, z0, z1], x, z) => {
  const qx = Math.max(x0 - x, x - x1), qz = Math.max(z0 - z, z - z1);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
};
const dans = ([x0, x1, z0, z1], x, z, m = 0) => x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m;

// ---------------------------------------------------------------- Le plan
/** Une ligne douce qui passe par tous les points [x, z] (Catmull-Rom), n pas par segment ; s : la longueur depuis le début. */
function ligneDouce(pts, n) {
  const L = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      L.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  L.push(pts[pts.length - 1].slice());
  let s = 0;
  L.forEach((p, i) => { if (i) s += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); p[2] = s; });
  return L;
}
/** Le point de la ligne le plus proche de x, z : sa distance d, sa longueur s, de quel côté on est (c : 1 à l'est, −1 à l'ouest). */
// (le relief et le sol la demandent près d'un million de fois : pour chaque carré de 8 m, on ne garde que les morceaux de la ligne qui peuvent être les plus proches — la même réponse)
const VOISINS = new WeakMap(), CARRE = 8;
// (le style doux, la V4, 2026-12-26 : construire le dit au relief et au sol, qui y ont leurs croupes, leurs bords rongés)
let DOUX = false;
function voisinsDe(L, x, z) {
  let cases = VOISINS.get(L); if (!cases) VOISINS.set(L, cases = new Map());
  const cle = Math.floor(x / CARRE) * 4096 + Math.floor(z / CARRE); let V = cases.get(cle); if (V) return V;
  const cx = (Math.floor(x / CARRE) + 0.5) * CARRE, cz = (Math.floor(z / CARRE) + 0.5) * CARRE, D = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], f = Math.min(1, Math.max(0, ((cx - a[0]) * dx + (cz - a[1]) * dz) / (dx * dx + dz * dz)));
    D.push(Math.sqrt((cx - a[0] - f * dx) ** 2 + (cz - a[1] - f * dz) ** 2));
  }
  const loin = Math.min(...D) + CARRE * 1.4143; // (deux demi-diagonales du carré)
  cases.set(cle, V = D.flatMap((d, i) => (d <= loin ? [i] : []))); return V;
}
function versLigne(L, x, z) {
  let d2 = Infinity, s = 0, c = 1;
  for (const i of voisinsDe(L, x, z)) {
    const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], vx = x - a[0], vz = z - a[1];
    const f = Math.min(1, Math.max(0, (vx * dx + vz * dz) / (dx * dx + dz * dz))), ex = vx - f * dx, ez = vz - f * dz, q = ex * ex + ez * ez;
    if (q < d2) { d2 = q; s = a[2] + f * (b[2] - a[2]); c = dx * vz - dz * vx < 0 ? 1 : -1; }
  }
  return { d: Math.sqrt(d2), s, c };
}
/** Le point de la ligne à la longueur s, décalé de e mètres vers l'est (négatif : vers l'ouest), et son cap (vers le sud de la route). */
function surLigne(L, s, e = 0) {
  let i = 1;
  while (i < L.length - 1 && L[i][2] < s) i++;
  const a = L[i - 1], b = L[i], l = b[2] - a[2], f = (s - a[2]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  return { x: a[0] + (b[0] - a[0]) * f + dz * e, z: a[1] + (b[1] - a[1]) * f - dx * e, cap: Math.atan2(dx, dz) };
}
// La route nationale 439, qui suit la vallée ; la rivière Iya, en contrebas, à l'ouest d'elle
const ROUTE = ligneDouce([[-33, -190], [-28, -150], [-22, -114], [-17, -88], [-12, -64], [-7, -40], [-2, -16], [2.5, 6], [8, 24], [17, 37], [30, 45.5], [47, 50], [70, 53], [110, 56], [170, 50]], 6);
const RIVIERE = ligneDouce([[-64, -200], [-56, -152], [-47, -114], [-40, -88], [-34, -64], [-28, -40], [-23, -16], [-19, 6], [-12, 28], [0, 47], [18, 61], [40, 69], [64, 73], [96, 76], [170, 70]], 6);
const enZ = (L, z) => { let i = 1; while (i < L.length - 1 && L[i][1] < z) i++; return L[i - 1][2] + ((z - L[i - 1][1]) / (L[i][1] - L[i - 1][1])) * (L[i][2] - L[i - 1][2]); };
const enX = (L, x) => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; return L[i - 1][2] + ((x - L[i - 1][0]) / (L[i][0] - L[i - 1][0])) * (L[i][2] - L[i - 1][2]); };
const S_NORD = enZ(ROUTE, -86), S_SUD = enZ(ROUTE, 47.6);          // la route où l'on marche : du chantier du nord à celui du sud
const DEMI_ROUTE = 2.6, BORD = 3.2;                                // la chaussée, et l'accotement où l'on peut encore marcher
const DEMI_EAU = 4.4, Y_EAU = -5.3;
// Les endroits à plat (des rectangles [x0, x1, z0, z1]) : y = 0, sauf la terrasse du champ et de la vieille maison
const ARRET = [-22.4, -12, -77, -66];                              // l'abribus, au bord de la rivière
const ETAL = [-13, -3.4, -79, -65.5];                              // l'étal de Sumi, de l'autre côté de la route
const YT = 0.9;                                                    // la terrasse, sur son mur de pierre
const CHAMP = [-4.2, 17, -63.5, -44.2];                            // le champ de paille
const COUR_M = [2.4, 21, -41, -19];                                // la cour de la vieille maison
const MONTEE = [-4.6, 1, -44.2, -41];                              // la rampe qui y monte, entre les deux
const PALIER = [1, 21, -44.2, -41];                                // le chemin entre le champ et la maison
const MINKA = [8.4, 18.4, -37.5, -23.5];                           // la vieille maison ; sa véranda, devant (à l'ouest)
const ENGAWA = [7.0, 8.4, -36.9, -24.1];
const ATELIER = [9, 21, -14.4, -4.4];                              // l'atelier かかし工房 (l'ancienne école maternelle), et sa véranda
const VERANDA = [7.1, 9, -14.4, -4.4];
const PLACE = [0, 23, -16, 9.3];                                   // le centre : le gravier devant l'atelier, le parking
const MAISON2 = [17.5, 27, 13.5, 23];                              // la maison aux murs de tôle bleue
const COUR2 = [5.5, 17.5, 9.9, 25];
const PONT = { z: 6, x0: -30.4, x1: 0.4, demi: 1.9, y: 0.06 };
const TERRAIN_ECOLE = [-82, -18, -40, 38];                         // le terrain de l'école, à l'ouest de la rivière (à 12 m de son milieu)
const D_COUR = 12;
const ECOLE = [-64, -54.5, -9, 21];
const PORCHE = [-54.5, -51.4, 4.2, 7.8];
const YE = 0.45;                                                   // le plancher de l'école et du gymnase, trois marches plus haut
const HALL = [-63.7, -54.7, 1.6, 10.2], CLASSE = [-63.7, -54.7, 10.4, 20.7];
const GYM = [-66.2, -48, -35.2, -14.6], SALLE_G = [-65.9, -48.3, -34.9, -14.9];
const PORTE_G = [-22.4, -19.2];                                    // la porte du gymnase, sur sa façade de l'est
const YA = 0.36;                                                   // le plancher de l'atelier, deux marches plus haut
const SALLE_A = [9.2, 20.8, -14.2, -4.6];
// Le bord de la route, au sud, au-dessus de la rivière (Bunbuku, un banc) : du côté de l'ouest, sur 9 m
const BAIE = { s0: enZ(ROUTE, 28), s1: enZ(ROUTE, 43.5), large: 8.4 };

/** Le terrain de l'école : à l'ouest de la rivière, à plus de 12 m de son milieu. */
const surEcole = (x, z, m = 0) => {
  if (!dans(TERRAIN_ECOLE, x, z, m)) return false;
  const r = versLigne(RIVIERE, x, z);
  return r.c < 0 && r.d >= D_COUR - m;
};
/** La cour de l'école où l'on marche : devant l'école et le gymnase. */
const COUR_E = { x0: -54.5, z0: -36.4, z1: 36.6 };
const dansCourEcole = (x, z) => x >= COUR_E.x0 && z >= COUR_E.z0 && z <= COUR_E.z1 && !dans(GYM, x, z) && surEcole(x, z);

/** Peut-on être en x, z ? La route et ses bords, la terrasse, la place, l'atelier, le pont, la cour de l'école, ses salles, le gymnase. */
function dansLeCadre(x, z) {
  if (dans(ATELIER, x, z)) return dans(SALLE_A, x, z) || (x < SALLE_A[0] + 0.1 && Math.abs(z + 9.4) < 1.2);
  if (dans(ARRET, x, z) || dans(ETAL, x, z) || dans(MONTEE, x, z) || dans(PALIER, x, z) || dans(COUR_M, x, z)) return true;
  if ((dans(PLACE, x, z) || dans(COUR2, x, z)) && versLigne(ROUTE, x, z).c > 0) return true;
  if (Math.abs(z - PONT.z) <= PONT.demi && x >= PONT.x0 - 1.6 && x <= PONT.x1 + 0.4) return true;
  if (x < -40) {
    if (dans(PORCHE, x, z, 0.3) || dans(HALL, x, z) || dans(CLASSE, x, z) || dans(SALLE_G, x, z)) return true;
    if (Math.abs(x + 59.2) < 4.5 && Math.abs(z - 10.3) < 0.2) return true;
    if (x > SALLE_G[1] - 0.1 && x <= GYM[1] + 0.1 && z > PORTE_G[0] && z < PORTE_G[1]) return true;
  }
  if (x < -18 && dansCourEcole(x, z)) return true;
  const r = versLigne(ROUTE, x, z);
  if (r.s < S_NORD || r.s > S_SUD) return false;
  return r.d <= BORD || (r.c < 0 && r.s > BAIE.s0 && r.s < BAIE.s1 && r.d <= BAIE.large);
}

// ---------------------------------------------------------------- Le relief
/** La vallée sans les hommes : le lit de la rivière, ses berges, un replat de chaque côté, puis les versants raides et boisés. */
function vallee(x, z) {
  const r = versLigne(RIVIERE, x, z), d = r.d;
  if (d < DEMI_EAU) return Y_EAU - 0.35 - 0.55 * (1 - (d / DEMI_EAU) ** 2);
  const village = lisse(-112, -84, z) * lisse(86, 46, z), est = r.c > 0;
  const haut = est ? 15.5 : 10.6, replat = est ? melange(21, 47, village) : melange(15, 50, village);
  let h = melange(Y_EAU - 0.35, 0, lisse(0, 1, Math.min(1, (d - DEMI_EAU) / (haut - DEMI_EAU)) ** 0.85));
  const m = Math.max(0, d - replat);
  // (les versants : 30 degrés sur 170 m, puis plus doux ; des vallons, des croupes)
  h += 0.56 * Math.min(m, 170) + 0.24 * Math.max(0, m - 170);
  const bosse = lisse(4, 40, m);
  // (doux : des éperons qui descendent l'un après l'autre jusqu'à la vallée, un ravin entre deux ; au-dessus, des sommets et des cols, pas une crête droite)
  if (DOUX && m > 5) h += croupes(m, r.s + (est ? 0 : 37), x, z);
  return h + bosse * (26 * (bruitDoux(x, z, 70) - 0.5) + 9 * (bruitDoux(x + 31, z - 17, 24) - 0.5)) + 0.5 * lisse(0, 6, m) * (bruitDoux(x, z, 6) - 0.5);
}
/** Les éperons et les ravins des versants : à m mètres du replat, à la longueur s de la vallée. */
function croupes(m, s, x, z) {
  const u = s / 64 + 0.55 * (bruitDoux(x, z, 95) - 0.5) + 0.12 * Math.sin(m / 31), k = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2;       // (0 : le fil de l'éperon ; 1 : le fond du ravin)
  return lisse(5, 42, m) * (13 - 27 * Math.pow(k, 1.6)) * (1 + 0.5 * lisse(60, 150, m)) + lisse(40, 150, m) * 58 * (bruitDoux(x - 60, z + 25, 150) - 0.42);
}
/** Les endroits mis à plat : [rectangle, hauteur, sur combien de mètres le sol naturel le rejoint]. */
const PLATS = [[ARRET, 0, 3.5], [ETAL, 0, 5], [PLACE, 0, 6], [COUR2, 0, 5], [[9, 30, 10, 26], 0, 6]];
const TERRASSE = [CHAMP, COUR_M, PALIER];
function terrain(x, z) {
  let h = vallee(x, z);
  if (z < -205 || z > 110 || x < -110 || x > 175) return h;
  // l'école
  const rE = dRect(TERRAIN_ECOLE, x, z);
  if (rE < 8) { const r = versLigne(RIVIERE, x, z); if (r.c < 0) h = melange(h, 0, lisse(8, 0, Math.max(rE, 0)) * lisse(D_COUR - 4.5, D_COUR - 0.6, r.d)); }
  for (const [R, y, e] of PLATS) { const d = dRect(R, x, z); if (d < e) h = melange(h, y, lisse(e, 0, d)); }
  // la terrasse du champ et de la vieille maison : à l'ouest et au sud, son mur (dessiné) ; à l'est, le versant
  let t = Infinity;
  for (const R of TERRASSE) t = Math.min(t, dRect(R, x, z));
  if (t < 6) {
    const devant = x < 2.5 || z > -19.2;
    h = melange(h, YT, devant ? lisse(0.3, 0, t) : lisse(6, 0, t));
  }
  if (dans(MONTEE, x, z, 0.2)) h = YT * Math.min(1, Math.max(0, (x - MONTEE[0]) / (MONTEE[1] - MONTEE[0]))) - 0.02;
  // la route (dans le village, sa chaussée est le sol lui-même, peint : aspectSol) et le bord du sud
  const q = versLigne(ROUTE, x, z);
  if (q.d < 10.5) {
    const e = q.c > 0 ? 2.2 : 4.5;
    h = melange(h, -0.004, lisse(BORD + e, BORD + 0.15, q.d));
    if (q.c < 0 && q.s > BAIE.s0 - 3 && q.s < BAIE.s1 + 3) h = melange(h, -0.004, lisse(BAIE.large + 2.4, BAIE.large + 0.2, q.d) * lisse(BAIE.s0 - 3, BAIE.s0, q.s) * lisse(BAIE.s1 + 3, BAIE.s1, q.s));
  }
  return h;
}
const ETENDUE = { x0: -600, x1: 600, z0: -600, z1: 600, pas: 8, fin: { x0: -88, x1: 56, z0: -104, z1: 72, pas: 1 } };
/** Des cases fines là où le sol plie : la terrasse et sa rampe, les bords de la route. */
const solDetaille = (x0, z0, x1, z1) => {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (cx > -7 && cx < 23 && cz > -66 && cz < -17) return TERRASSE.some((R) => Math.abs(dRect(R, cx, cz)) < 1.4) || dans(MONTEE, cx, cz, 1.2);
  return cz > -92 && cz < 54 && Math.abs(versLigne(ROUTE, cx, cz).d - 3.6) < 1.2;
};

// ---------------------------------------------------------------- Le sol, sa couleur
const ARBRES_SOL = [];
/** Les graviers du style doux : la teinte d'origine → la sienne, rosée. */
const ROSE = { '#cfc8b8': '#d9c3b6', '#c3bcab': '#ceb6aa', '#c9c1ae': '#d6bfb0', '#bcb49f': '#cab2a3', '#d8cfba': '#e0cbbb', '#cdc3ab': '#d5beae', '#bfb7a2': '#c9b3a4', '#b0a78f': '#bca596' };
/** Le sol (sa couleur et sa matière, textures.js) en x, z, à la hauteur h. */
function aspectSol(P, x, z, h) {
  const b = bruitDoux(x, z, 5), b2 = bruitDoux(x + 9, z + 4, 1.6);
  if (x < -108 || x > 70 || z < -125 || z > 92) return [b > 0.5 ? '#5f8f4c' : '#557f46', M.sousBois];
  const riv = versLigne(RIVIERE, x, z);
  if (riv.d < DEMI_EAU + 0.5) return [b2 > 0.5 ? '#8f9284' : '#7c8073', M.estran];
  if (DOUX && riv.d < DEMI_EAU + 3.4 && h < -2.6) { const k = riv.d - DEMI_EAU + 2.6 * (bruitDoux(x + 5, z, 5.5) - 0.5) + 0.9 * (b2 - 0.5); return k < 1.5 ? [b2 > 0.5 ? '#c4c0ae' : '#b1ad9b', M.estran] : [b2 > 0.5 ? '#7fae55' : '#6f9e4b', M.herbe]; } // (des galets au bord de l'eau, puis l'herbe qui descend)
  if (riv.d < DEMI_EAU + 3.4 && h < -2.6) return [b2 > 0.45 ? '#b9b5a6' : '#a5a294', M.roche];
  // la route, d'un bout à l'autre : elle passe devant les places, jamais dessous
  const r = versLigne(ROUTE, x, z);
  if (DOUX) { const c = routeUsee(x, z, r, b, b2); if (c) return c; } else if (r.d < DEMI_ROUTE + 0.3) return [b > 0.62 ? '#85878a' : b2 > 0.66 ? '#95979a' : '#8d8f91', M.route];
  // les endroits où l'on vit : le gravier, la terre battue ; le champ et sa paille ; la cour de l'école
  if (dans(PLACE, x, z, 0.3) || dans(COUR2, x, z, 0.2)) return [b2 > 0.5 ? '#cfc8b8' : '#c3bcab', M.sable];
  if (DOUX && (dans(ARRET, x, z) || dans(ETAL, x, z, 0.2)) && bruitDoux(x + 3, z - 9, 2.4) > (r.d < 4.4 ? 0.62 : 0.5)) return [b2 > 0.5 ? '#8fc060' : '#7fb054', M.herbe];
  if (dans(ARRET, x, z) || dans(ETAL, x, z, 0.2)) return [b2 > 0.5 ? '#c9c1ae' : '#bcb49f', M.sable];
  if (dans(CHAMP, x, z, 0.1)) {
    const rang = Math.abs(((x * 0.9 + 40) % 1.35) - 0.67) < 0.2;
    return [b > 0.6 ? '#d9bf82' : rang ? '#a98a58' : (b2 > 0.5 ? '#cfb274' : '#c2a466'), M.terre];
  }
  if (dans(COUR_M, x, z, 0.1) || dans(PALIER, x, z) || dans(MONTEE, x, z, 0.1)) return [b2 > 0.5 ? '#cdbd9a' : '#c1b08c', M.terre];
  if (surEcole(x, z, 0.4) && x > -70) {
    if (x < COUR_E.x0 + 0.2 && !dans(GYM, x, z, 1)) return [b > 0.5 ? '#86b45c' : '#79a852', M.herbe];
    const bord = riv.d < D_COUR + 2.2 || z > 33.5 || z < -34;
    if (bord && b > 0.35) return [b2 > 0.5 ? '#93bf66' : '#86b45c', M.herbe];
    return [b2 > 0.5 ? '#d8cfba' : '#cdc3ab', M.sable];
  }
  if (!DOUX && r.d < BORD + 0.5 && r.s > S_NORD - 20 && r.s < S_SUD + 40) return [b2 > 0.5 ? '#bfb7a2' : '#b0a78f', M.sable];
  if (r.c < 0 && r.s > BAIE.s0 - 0.5 && r.s < BAIE.s1 + 0.5 && r.d < BAIE.large + 0.3) return [b2 > 0.5 ? '#c9c1ae' : '#bcb49f', M.sable];
  for (const [ax, az, ar] of ARBRES_SOL) if (Math.abs(x - ax) < ar && Math.abs(z - az) < ar) return [b2 > 0.5 ? '#6f9650' : '#648a49', M.sousBois];
  // l'herbe du printemps ; plus haut, le sous-bois
  const m = r.c > 0 ? r.d : riv.d;
  if (m > 36 || h > 7) return [b > 0.5 ? '#648f4d' : '#587f45', M.sousBois];
  return [b > 0.55 ? '#93c763' : (b2 > 0.5 ? '#84bb57' : '#7ab04f'), M.herbe];
}

/** (doux) La route du village : une chaussée étroite, que l'herbe et le gravier mangent sur ses bords, rapiécée de goudron neuf, passée au milieu ; à côté, l'accotement. */
function routeUsee(x, z, r, b, b2) {
  const n = bruitDoux(x - 5, z + 8, 0.9), e = r.d + 0.75 * (b2 - 0.5) + 0.35 * (n - 0.5), village = r.s > S_NORD - 20 && r.s < S_SUD + 40;
  if (!village) return r.d < DEMI_ROUTE - 0.4 ? [b > 0.6 ? '#8a8b89' : '#94958f', M.route] : null;
  if (e < 1.92) {
    const piece = bruitDoux(x * 0.6 + 40, z * 0.6 - 12, 2.6);
    if (e > 1.66 && n > 0.5) return ['#a8a290', M.route];
    return [piece > 0.7 ? '#8b8c8a' : Math.abs(r.d - 0.95) < 0.34 ? '#b0aea5' : b > 0.6 ? '#9c9b95' : '#a5a39a', M.route];
  }
  if (r.d < BORD + 0.5 && !dans(PLACE, x, z, 0.3) && !dans(COUR2, x, z, 0.2) && !(r.c < 0 && r.s > BAIE.s0 - 0.5 && r.s < BAIE.s1 + 0.5) && !dans(ARRET, x, z) && !dans(ETAL, x, z, 0.2)) return e < 2.12 && n > 0.45 ? ['#c3b7a0', M.sable] : [b2 > 0.5 ? '#8fc060' : '#7fb054', M.herbe];
  return null;
}

/** Ce que le carnet et le menu savent du lieu, sans le construire. */
export const infos = {
  id: 'nagoro', carte: 'nagoro-scarecrow-village', video: '7671004930932477206',
  nom: { en: 'Nagoro Scarecrow Village', fr: 'Village des épouvantails de Nagoro', ja: '名頃かかしの里' }, nomCourt: { en: 'Nagoro', fr: 'Nagoro' },
  // (dans une phrase : « Te revoilà au village des épouvantails de Nagoro » ; textes.js, aLieu, deLieu)
  phrase: { fr: 'le village des épouvantails de Nagoro' }, nomJa: '名頃かかしの里',
  tampons: [
    { id: 'abribus', motif: 'abribus', ja: 'バスを待つ', encre: '#2f6a8a' },
    { id: 'engawa', motif: 'engawa', ja: '縁側', encre: '#8a5a2a', forme: 'carre' },
    { id: 'kobo', motif: 'kobo', ja: 'かかし工房', encre: '#c8452e' },
    { id: 'kyoshitsu', motif: 'henohe', ja: 'へのへのもへじ', encre: '#2f6a4a', forme: 'carre' },
    { id: 'taiiku', motif: 'tamaire', ja: '玉入れ', encre: '#b03a6a' },
  ],
  // (le rôle du compagnon, role.js : ici, le concours de fête, après le sumo d'Isaniwa)
  role: { jeu: 'concours', talents: ['kon', 'chapu', 'fuwa'] },
  get textes() { return TEXTES; },
};

/** La nuit : les fenêtres de papier et les lanternes s'allument. */
export const sortesNuit = (P) => ({ [P.shoji]: 'lumiere', [P.shojiCadre]: 'treillis' });

export function construire(ctx) {
  const { THREE, atelier, P } = ctx;
  DOUX = !!ctx.perso?.doux;
  const fontaine = DOUX && FONTAINES ? FONTAINES(THREE) : null; // (ses fontaines sculptées et leur eau : fontaines.js)
  const objets = [], bancs = [], lumieres = [], animes = [], etiquettes = [], courants = [], rochersPont = [];
  const monde = creerMonde({ terrain, cadre: dansLeCadre, profond: null, pente: null });
  const poser = (fin, x, z, o = {}) => objets.push({ fin, x, z, y: o.y ?? terrain(x, z), ry: o.ry || 0, ombre: o.ombre !== false, trait: o.trait !== false, dedans: o.dedans, avant: o.avant, recoit: o.recoit });
  /** Un repère tourné : la pose (x, y, z, ry) d'une pièce donnée dans le repère d'un objet posé en x0, z0, tourné de ry0. */
  const repere = (x0, z0, ry0 = 0) => {
    const c = Math.cos(ry0), s = Math.sin(ry0);
    return (lx, y, lz, o = {}) => ({ ordre: 'YXZ', ...o, x: x0 + lx * c + lz * s, y, z: z0 - lx * s + lz * c, ry: ry0 + (o.ry || 0) });
  };
  /** Ce qui arrête autour d'un rectangle dessiné (cx, cz, demi-longueurs hx, hz) : quatre murs minces, 27 cm autour, et son dedans plein. */
  const murRect = (cx, cz, hx, hz, marge = 0.27, bas, haut) => {
    const X = hx + marge - 0.1, Z = hz + marge - 0.1;
    monde.mur(cx - X, cz - Z, cx + X, cz - Z, 0.1, bas, haut); monde.mur(cx - X, cz + Z, cx + X, cz + Z, 0.1, bas, haut);
    monde.mur(cx - X, cz - Z, cx - X, cz + Z, 0.1, bas, haut); monde.mur(cx + X, cz - Z, cx + X, cz + Z, 0.1, bas, haut);
    if (X >= Z) monde.mur(cx - X + Z, cz, cx + X - Z, cz, Z - 0.02, bas, haut); else monde.mur(cx, cz - Z + X, cx, cz + Z - X, X - 0.02, bas, haut);
  };
  // le décor en morceaux (un objet chacun : hors de l'écran, ils ne se dessinent pas)
  const morceaux = new Map();
  const morceau = (x, z, taille = 34) => {
    const k = `${taille}:${Math.floor(x / taille)},${Math.floor(z / taille)}`;
    if (!morceaux.has(k)) morceaux.set(k, atelier());
    return morceaux.get(k);
  };
  const finirDecor = () => { for (const a of morceaux.values()) poser(a.fin(), 0, 0, { y: 0 }); };
  /** Un écriteau (une étiquette peinte) : son texte, sa place, vers où il regarde. */
  const ecrire = (texte, x, y, z, ry, l, h, o = {}) => etiquettes.push({ texte, x, y, z, ry, l, h, fond: o.fond === undefined ? '#f4ecd8' : o.fond, encre: o.encre ?? '#2f2c30', sous: o.sous, vertical: o.vertical, pixels: o.pixels, lumineux: o.lumineux });
  /** Un objet à part (qu'on montre, qu'on cache, qu'on fait bouger) : ce qu'un atelier a fait, posé en x, y, z. */
  const aPart = (a, x, y, z) => { const m = ctx.maillage(a.fin(0, false)); m.position.set(x, y, z); return m; };
  // les vitres vues du dedans : la clarté du jour ; la nuit, on n'y voit que le bleu du dehors
  const VITRES = [];
  const vitreJour = (l, h, p, q) => VITRES.push([l, h, p, q]);
  const poserVitres = () => {
    // (deux jeux dans la matière du décor, qui s'efface devant la caméra : on montre l'un ou l'autre)
    const [J, N] = [['#d4eaf0', 'lumiere'], ['#22335a', undefined]].map(([c, sorte]) => { const v = atelier(); for (const [l, h, p, q] of VITRES) v.boite(l, h, p, c, { ...q, trait: false, sorte }); const m = aPart(v, 0, 0, 0); m.traverse((o) => { o.receiveShadow = false; o.castShadow = false; }); return m; });
    animes.push({ objet: J, maj(dt, temps, c) { J.visible = c.nuit < 0.5; return []; } }, { objet: N, maj(dt, temps, c) { N.visible = c.nuit >= 0.5; return []; } });
  };

  // ---------------------------------------------------------------- Les couleurs
  // la tôle rouille des vieux toits, la tôle bleue, les planches crème de l'atelier, le béton de l'école, ses fenêtres vertes, son porche orange
  const BOIS = P.bois, BOIS_F = P.boisFonce, BOIS_N = P.boisNoir, BOIS_G = P.boisGris, PLATRE = P.platre, PIERRE = P.pierre, PIERRE_F = P.pierreFonce, MOUSSE = '#7f9056';
  const ROUILLE = '#a35a40', ROUILLE2 = '#95503a', ROUILLE_B = '#6e3c2c', TOLE_B = '#5f86a8', TOLE_B2 = '#557a9c', TOLE_G = '#8f979a', TOLE_G2 = '#848c90', CREME = '#eee3c6', CREME2 = '#e4d8b8', BLANC = '#f6f3ea';
  const BETON = '#d6d0c2', BETON2 = '#cbc5b6', BETON_F = '#aaa495', VERT_F = '#4f8f72', VERT_F2 = '#3f7a60', ORANGE = '#d9663c', FER = '#8a8d92', FONTE = '#3a3c42', GARDE = '#f0eee6', ASPHALTE = '#85888a', ASPHALTE2 = '#8c8f90';
  const PLANCHER = '#c39a66', PLANCHER2 = '#b88e5a', GYM_SOL = '#b0603f', GYM_SOL2 = '#a85a3b', TUILE = P.tuileShiro, TUILE2 = P.tuileShiroClaire, TUILE_B = '#565b62', JONQUILLE = '#f7d23a', JONQUILLE2 = '#f2b52a';
  const K = { THREE, doux: !!ctx.perso?.doux }, K_LOIN = { ...K, leger: true };
  // (toutes les poupées posées dans le décor : leur nombre se lit au registre de l'atelier)
  let nPoupees = 0;
  /** Une poupée du décor, et ce qui arrête autour d'elle (r : son rayon ; 0 : rien, un siège ou un champ l'arrête déjà). */
  const poupeeEn = (x, y, z, cap, T = {}, r = 0.42, a = null) => {
    nPoupees++;
    if (r) monde.cercle(x, z, r + (DX ? 0.13 : 0.07), y - 1, y + 2);
    const A = a || morceau(x, z);
    if (!K.doux) return poupee(K, A, x, y, z, cap, T);
    // (deux poupées au même endroit : la fine, vue de près ; la légère, cinq fois moins de triangles, au loin)
    A.niveau(2, () => poupee(K_LOIN, A, x, y, z, cap, T));
    return A.niveau(1, () => poupee(K, A, x, y, z, cap, T));
  };

  // ================================================================ (la V4, 2026-12-26) De quoi dessiner la vallée du style doux : des formes sculptées d'un seul tenant, des herbes, la brume
  const DX = DOUX, geo3 = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pos instanceof Float32Array ? new THREE.BufferAttribute(pos, 3) : new THREE.Float32BufferAttribute(pos, 3)); return g; };
  const PEAU = { nuance: 0, fil: false, trait: false, arrondi: 0.001, volume: [0, 0, 0, 1e6] };
  /** Une forme sculptée, posée en x, y, z, tournée de ry, à l'échelle sx, sy, sz ; peindre(ton, i) : la couleur d'un triangle, ou [c1, c2, t] d'un sommet (parSommet) ; q.pente : [gx, gz], elle suit le sol. */
  const forme = (a, nom, { x, y, z, ry = 0, s = 1, sx = s, sy = s, sz = s, pente, niveaux = [[3, nom], [4, `loin_${nom}`]], teinter, sommet, ...q }) => {
    if (a.muet) return a;
    const c = Math.cos(ry), d = Math.sin(ry);
    for (const [n, f] of niveaux) a.niveau(n, () => {
      const { sommets: S, index, creux, ton } = SCULPTURES[f], N = index.length, p = new Float32Array(3 * N), ombres = new Float32Array(N), cols = [];
      for (let i = 0; i < N; i++) {
        const k = 3 * index[i], u = S[k] * sx, v = S[k + 2] * sz, X = u * c + v * d, Z = -u * d + v * c;
        p[3 * i] = x + X; p[3 * i + 1] = y + S[k + 1] * sy + (pente ? pente[0] * X + pente[1] * Z : 0); p[3 * i + 2] = z + Z; ombres[i] = 0.4 + 0.6 * Math.min(1, creux[index[i]] / 200);
      }
      if (sommet) { a.piece(geo3(p), sommet(0)[0], { ...PEAU, ...q, parSommet: (px, py, pz, i) => [...sommet(ton[index[i]] / 255), ombres[i]] }); return; }
      for (let i = 0; i < N; i += 3) cols.push(teinter((ton[index[i]] + ton[index[i + 1]] + ton[index[i + 2]]) / 765, i / 3));
      a.piece(geo3(p), cols[0], { ...PEAU, ...q, couleurs: cols, ombres });
    });
    return a;
  };
  /** Un mur de pierres sèches entre deux points : des pans sculptés, retournés l'un sur deux, un peu de mousse. */
  const murSec = (A, B, h, y = 0, o = {}) => {
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / 2.2)), ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]), bas = h < 0.5, nom = bas ? 'muret' : 'mur', TONS = ['#8f897c', '#a59e8f', '#b5aea0', '#9c9488'];
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, x = A[0] + (B[0] - A[0]) * f, z = A[1] + (B[1] - A[1]) * f, g = hasard(x * 1.7, z * 2.3), tourne = o.face ? (o.face < 0 ? PI : 0) : g > 0.5 ? PI : 0;
      forme(morceau(x, z), nom, { x, y: y - 0.05, z, ry: ry + tourne, sx: (l / n / 2.4) * 1.03, sy: (h + 0.04) / (bas ? 0.42 : 0.99), sz: bas ? 0.8 : 0.95, teinter: (v, k) => (v > 0.85 ? '#87ab4f' : v > 0.62 ? '#b9b3a3' : TONS[Math.floor(v * 6.4) % 4]) });
    }
  };
  const mele = melerCouleurs;
  /** Une pierre : 'dresse' (haute de 1,46 r) ou 'couche' (longue de 2,6 r, haute de 0,55 r). */
  const pierreDouce = (a, nom, x, y, z, r, q = {}) => {
    const t = hasard(x * 1.3 + 2, z * 0.7), [c1, c2] = q.cs ?? [['#9a9a94', '#878a88'], ['#a8a59b', '#97948a'], ['#8f9698', '#7f878a']][Math.floor(t * 3)], seuil = 1 - (q.mousse ?? 0.4);
    return forme(a, nom, { x, y, z, ry: q.ry ?? t * 6.28, sx: r * (q.sx ?? 1), sy: r * (q.sy ?? 1), sz: r * (q.sz ?? 1), niveaux: q.niveaux, teinter: (v, i) => (v > seuil ? '#6a963f' : v > seuil * 0.55 ? c1 : c2) });
  };
  /** Une surface à deux faces (des lames, des frondes) ; part(x, y, z) : de c0 à c1. */
  const deuxFaces = (a, pos, c0, c1, part, q = {}) => {
    const p = [];
    for (let i = 0; i < pos.length; i += 9) p.push(...pos.slice(i, i + 9), pos[i + 3], pos[i + 4], pos[i + 5], pos[i], pos[i + 1], pos[i + 2], pos[i + 6], pos[i + 7], pos[i + 8]);
    return a.piece(geo3(p), c0, { parSommet: (x, y, z) => [c0, c1, part(x, y, z)], trait: false, nuance: 0.04, sorte: 'persistant', graine: 0.5, ...q });
  };
  /** Une touffe d'herbes : n lames arquées, plus claires vers la pointe. */
  const lames = (a, x, y, z, h, n, large = 1.4, c0 = '#5d9c3a', c1 = '#b9dd6c', etale = 0.2) => a.muet ? a : a.niveau(3, () => {
    const pos = [], t0 = hasard(x, z) * 6.28;
    for (let i = 0; i < n; i++) {
      const an = t0 + i * 2.399, e = 0.03 + etale * Math.sqrt(hasard(i, x)), hh = h * (0.7 + 0.5 * hasard(x + i, z)), p = hh * (0.35 + 0.5 * hasard(z, i)), l = (0.022 + 0.012 * hasard(i, z)) * large, cx = Math.sin(an), cz = Math.cos(an), bx = x + cx * e, bz = z + cz * e, ex = cz * l, ez = -cx * l;
      const A = [bx - ex * 1.2, y - 0.03, bz - ez * 1.2], B = [bx + ex * 1.2, y - 0.03, bz + ez * 1.2], C = [bx + cx * p * 0.35 - ex, y + hh * 0.62, bz + cz * p * 0.35 - ez], D = [bx + cx * p * 0.35 + ex, y + hh * 0.62, bz + cz * p * 0.35 + ez];
      pos.push(...A, ...B, ...D, ...A, ...D, ...C, ...C, ...D, bx + cx * p, y + hh, bz + cz * p);
    }
    deuxFaces(a, pos, c0, c1, (px, py) => Math.min(1, Math.max(0, (py - y) / h)), { sorte: 'herbe' });
  });
  /** Une rosette de frondes arquées (une fougère) : n frondes longues de l, pliées sur leur nervure. */
  const frondes = (a, x, y, z, l, n, q = {}) => a.muet ? a : a.niveau(3, () => {
    const pos = [], t0 = hasard(x, z) * 6.28, N = 4;
    for (let i = 0; i < n; i++) {
      const an = t0 + (i * 6.2832) / n + 0.25 * hasard(i, x), L = l * (0.82 + 0.3 * hasard(z, i)), e = 0.75 * (0.75 + 0.5 * hasard(i, z)), cx = Math.sin(an), cz = Math.cos(an), P3 = [];
      for (let k = 0; k <= N; k++) { const t = k / N, w = L * (q.large ?? 0.15) * (k === N ? 0 : Math.sin(PI * (0.14 + 0.8 * t))), d = L * (t - 0.18 * t * t), h2 = L * (e * t - 0.95 * t * t); P3.push([[x + cx * d - cz * w, y + h2 - 0.35 * w, z + cz * d + cx * w], [x + cx * d, y + h2, z + cz * d], [x + cx * d + cz * w, y + h2 - 0.35 * w, z + cz * d - cx * w]]); }
      for (let k = 0; k < N; k++) { const [A, B, C] = P3[k], [D, E, F] = P3[k + 1]; pos.push(...A, ...B, ...E, ...B, ...C, ...E); if (k < N - 1) pos.push(...A, ...E, ...D, ...C, ...F, ...E); }
    }
    deuxFaces(a, pos, '#3f7d33', '#7fb948', (px, py, pz) => Math.min(1, Math.hypot(px - x, pz - z) / l));
  });
  /** De petites fleurs des bords de route, posées sur leurs tiges : pts [[x, y, z]…] ; cinq pétales, un cœur. */
  const fleurettes = (a, pts, c, r, coeur = '#f7d23a') => a.muet ? a : a.niveau(3, () => {
    const pos = [], cols = [];
    pts.forEach(([x, y, z], i) => {
      const ax = 0.35 * (hasard(i, x) - 0.5), az = 0.35 * (hasard(z, i) - 0.5), rr = r * (0.8 + 0.4 * hasard(i, z)), pt = (an, d, h) => { const u = Math.cos(an) * d, v = Math.sin(an) * d; return [x + u, y + h - ax * u - az * v, z + v]; };
      for (let k = 0; k < 5; k++) { const an = k * 1.2566 + i; pos.push(...pt(0, 0, 0), ...pt(an + 0.52, rr, 0.012), ...pt(an - 0.52, rr, 0.012)); cols.push(k % 2 ? c : mele(c, '#ffffff', 0.2)); }
      for (let k = 0; k < 3; k++) { pos.push(...pt(0, 0, 0.03), ...pt((k + 1) * 2.094, rr * 0.36, 0.014), ...pt(k * 2.094, rr * 0.36, 0.014)); cols.push(coeur); }
    });
    if (pos.length) a.piece(geo3(pos), c, { couleurs: cols, trait: false, nuance: 0.02 });
  });
  // la caméra du style doux ; dans une pièce, elle remonte et regarde moins haut : dehors, on veut le ciel et les versants, dedans, pas la moitié de l'écran en plafond
  const DEHORS = { distance: 5.6, tangage: 0.13, haut: 1.25 }, DEDANS = { distance: 5.6, tangage: 0.26, haut: 0.2 }, CADRE = { champ: 71, ...DEHORS, large: { champ: 54, distance: 6.4, tangage: 0.13, haut: 0.85 } };
  if (DX) {
    let k = 0;
    animes.push({ objet: new THREE.Group(), maj(dt, temps, c) {
      const { x, z } = c.joueur, but = dans(ATELIER, x, z) || dans(GYM, x, z) || (x > HALL[0] - 0.3 && x < ECOLE[1] + 0.2 && z > HALL[2] - 0.3 && z < ECOLE[3]) ? 1 : 0;
      k += (but - k) * (1 - Math.exp(-dt * 3));
      for (const q of ['distance', 'tangage', 'haut']) { CADRE[q] = DEHORS[q] + (DEDANS[q] - DEHORS[q]) * k; }
      CADRE.large.tangage = 0.13 + 0.09 * k; CADRE.large.haut = 0.85 - 0.65 * k;
      return [];
    } });
  }
  // le soleil qui entre par les fenêtres : une nappe claire au plancher, ses croisillons, et l'air qui poudroie entre les deux (plus rasant que le soleil du dehors : la nappe doit tomber au milieu de la pièce, pas au pied du mur). FENETRES : [x, le milieu y, z, 'x' ou 'z' (le mur), largeur, hauteur, y du plancher, carreaux]
  const FENETRES = [[CLASSE[0] + 0.05, YE + 1.75, 12, 'z', 2.5, 1.3, YE, 3], [CLASSE[0] + 0.05, YE + 1.75, 18, 'z', 2.5, 1.3, YE, 3], [HALL[0] + 0.05, YE + 1.75, 6, 'z', 2.7, 1.3, YE, 3], ...[0, 1, 2, 3].map((i) => [SALLE_G[0] + ((i + 0.5) * (SALLE_G[1] - SALLE_G[0])) / 4, 4.35, SALLE_G[2] + 0.05, 'x', 3.0, 1.25, YE, 4]), [15, YA + 1.55, SALLE_A[2] + 0.05, 'x', 3.5, 1.15, YA, 4]];
  function rayons() {
    const pos = [], uv = [], prm = [], idx = [], coin = (p, u, v, s, i, n) => { pos.push(...p); uv.push(u, v); prm.push(s, i * 0.37, n); };
    FENETRES.forEach(([x, y, z, mur, l, h, sol, n], i) => {
      const D = mur === 'z' ? [0.8, -0.5, 0.3] : [0.3, -0.5, 0.8], P = (u, yy) => [x + (mur === 'x' ? u * l : 0), yy, z + (mur === 'z' ? u * l : 0)], bas = (p) => { const t = (p[1] - sol - 0.016) / 0.5; return [p[0] + D[0] * t, sol + 0.016, p[2] + D[2] * t]; };
      const quad = (A, B, C, E, s) => { const k = pos.length / 3; coin(A, 0, 0, s, i, n); coin(B, 1, 0, s, i, n); coin(C, 0, 1, s, i, n); coin(E, 1, 1, s, i, n); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
      const a0 = P(-0.5, y - h / 2), a1 = P(0.5, y - h / 2), b0 = P(-0.5, y + h / 2), b1 = P(0.5, y + h / 2);
      quad(bas(a0), bas(a1), bas(b0), bas(b1), 0);
      for (const f of [0.06, 0.38, 0.7, 0.96]) { const p = P(-0.5, y - h / 2 + f * h), q = P(0.5, y - h / 2 + f * h); quad(bas(p), bas(q), p, q, 1); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('prm', new THREE.Float32BufferAttribute(prm, 3)); g.setIndex(idx);
    const u = { temps: { value: 0 }, nuit: { value: 0 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
      vertexShader: 'attribute vec3 prm; varying vec2 vU; varying vec3 vP, vM; void main() { vU = uv; vP = prm; vM = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float temps, nuit; varying vec2 vU; varying vec3 vP, vM;
        float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        void main() {
          float a;
          if (vP.x < 0.5) {
            vec2 q = vec2(vU.x * vP.z, vU.y * 2.0), b = abs(fract(q + 0.5) - 0.5);
            a = 0.44 * smoothstep(0.03, 0.07, b.x) * smoothstep(0.02, 0.05, b.y) * smoothstep(0.0, 0.03, vU.x) * smoothstep(1.0, 0.97, vU.x) * smoothstep(0.0, 0.03, vU.y) * smoothstep(1.0, 0.97, vU.y);
          } else {
            a = 0.085 * smoothstep(0.0, 0.12, vU.x) * smoothstep(1.0, 0.88, vU.x) * (0.35 + 0.65 * vU.y) * (0.8 + 0.2 * sin(vU.x * 21.0 + vP.y * 9.0 + temps * 0.2));
            // (la poussière : des grains qui montent lentement dans la lumière)
            vec3 c = vec3(vM.x, vM.y - temps * 0.035, vM.z) * 7.0, i = floor(c); float g = h3(i);
            a += step(0.965, g) * (1.0 - smoothstep(0.05, 0.16, length(fract(c) - 0.5))) * (0.4 + 0.3 * sin(temps * 1.3 + g * 90.0)) * smoothstep(0.0, 0.2, vU.x) * smoothstep(1.0, 0.8, vU.x);
          }
          a *= 1.0 - smoothstep(0.0, 0.5, nuit);
          if (a < 0.006) discard;
          gl_FragColor = vec4(1.0, 0.93, 0.70, a);
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 2; m.visible = false;
    // (dessiné seulement quand la caméra est dans l'une des trois pièces, ou à leur porte)
    animes.push({ objet: m, maj(dt, temps, c) { const o = c.oeil; m.visible = c.nuit < 0.5 && (dans(ATELIER, o.x, o.z, 1.5) || dans(GYM, o.x, o.z, 1.5) || dans(ECOLE, o.x, o.z, 1.5)); u.temps.value = temps; u.nuit.value = c.nuit; return []; } });
  }
  if (DX) rayons();
  /** Une boîte aux arêtes rondes, d'une seule peau (une valise, un coussin, un sac) : l, h, p, le rayon r de ses coins. */
  const galet = (a, l, h, p, r, c, q = {}) => {
    if (a.muet) return a;
    const g = new THREE.BoxGeometry(2, 2, 2, 4, 4, 4).toNonIndexed(), P3 = g.attributes.position, D = [l / 2, h / 2, p / 2];
    for (let i = 0; i < P3.count; i++) {
      const v = [P3.getX(i), P3.getY(i), P3.getZ(i)], w = v.map((e) => Math.sign(e) * (Math.abs(e) > 0.75 ? 1 : Math.abs(e) > 0.25 ? 0.72 : 0)), n = v.map((e, k) => (Math.abs(e) > 0.75 ? Math.sign(e) : 0)), m = Math.hypot(...n) || 1;
      const pt = w.map((e, k) => (Math.abs(e) === 1 ? Math.sign(e) * (D[k] - r) + (n[k] / m) * r : e * (D[k] - r)));
      P3.setXYZ(i, ...pt);
    }
    return a.piece(g, c, { ...PEAU, ...q });
  };
  /** Une vieille valise de carton : ses coins ronds, ses deux sangles, sa poignée. */
  function valise(a, x, y, z, ry, c) {
    const R = repere(x, z, ry);
    galet(a, 0.56, 0.38, 0.2, 0.05, c, R(0, y + 0.19, 0)); for (const u of [-0.15, 0.15]) galet(a, 0.045, 0.395, 0.215, 0.02, '#4a3020', R(u, y + 0.19, 0));
    const p = [-0.08, -0.05, 0, 0.05, 0.08].map((u, i) => { const q = R(u, y + 0.375 + [0, 0.045, 0.055, 0.045, 0][i], 0); return [q.x, q.y, q.z]; }); if (!a.muet) a.tube(p, 0.014, '#4a3020', { cotes: 5, pas: 8, trait: false });
  }
  // la brume de la vallée : des nappes basses et lentes, accrochées aux versants, toutes d'un seul maillage. [x, le bas, z, large, haute, force]
  const NAPPES = [];
  function maillageBrume() {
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
          vC = coin; vG = gabarit; vG.z *= smoothstep(26.0, 48.0, l);
          vec3 p = position + vec3(d.y, 0.0, -d.x) * coin.x * gabarit.x + vec3(0.0, coin.y * gabarit.y, 0.0);
          gl_Position = vG.z < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float temps, nuit; varying vec2 vC; varying vec4 vG;
        float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float bruit(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {
          vec2 m = vec2(vC.x * vG.x, vC.y * vG.y) * 0.09, p = m + vG.w * 61.0;
          float a0 = bruit(p * vec2(0.7, 1.5) + vec2(0.012, 0.0) * temps), n = 0.6 * a0 + 0.4 * bruit(p * vec2(1.6, 3.4) + a0 + vec2(0.02, -0.01) * temps);
          float r = length(vec2(vC.x * 2.0, (vC.y - 0.36) * (vC.y < 0.36 ? 2.7 : 1.56))), a = vG.z * pow(1.0 - smoothstep(0.0, 1.0, r + 0.5 * (0.5 - n)), 1.4) * smoothstep(0.1, 0.7, n + 0.15);
          if (a < 0.012) discard;
          gl_FragColor = vec4(mix(vec3(0.90, 0.96, 1.0), vec3(0.13, 0.17, 0.27), nuit), a);
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 2;
    animes.push({ objet: m, maj(dt, temps, c) { const o = c.oeil; u.temps.value = temps; u.nuit.value = c.nuit; m.visible = !dans(ECOLE, o.x, o.z) && !dans(GYM, o.x, o.z) && !dans(ATELIER, o.x, o.z); return []; } });
  }

  // ================================================================ LA ROUTE : sa chaussée, ses deux lignes blanches, le caniveau, la glissière
  {
    const bande = (e0, e1, y, c, s0, s1, q = {}) => {
      const tri = [], cols = [], pas = 1.6, n = Math.ceil((s1 - s0) / pas);
      for (let i = 0; i < n; i++) {
        const A = surLigne(ROUTE, s0 + ((s1 - s0) * i) / n, e0), B = surLigne(ROUTE, s0 + ((s1 - s0) * i) / n, e1), C = surLigne(ROUTE, s0 + ((s1 - s0) * (i + 1)) / n, e1), D = surLigne(ROUTE, s0 + ((s1 - s0) * (i + 1)) / n, e0);
        const yA = typeof y === 'function' ? y(A) : y, yB = typeof y === 'function' ? y(D) : y;
        tri.push([A.x, yA, A.z], [D.x, yB, D.z], [C.x, yB, C.z], [A.x, yA, A.z], [C.x, yB, C.z], [B.x, yA, B.z]);
        const cc = Array.isArray(c) ? c[Math.floor(hasard(i, e0) * c.length)] : c;
        cols.push(cc, cc);
        if (q.bords) for (const [U, W, sens] of [[A, D, 1], [B, C, -1]]) {
          const u0 = [U.x, yA, U.z], u1 = [W.x, yB, W.z], d0 = [U.x, yA - 0.16, U.z], d1 = [W.x, yB - 0.16, W.z];
          if (sens > 0) tri.push(u0, d0, d1, u0, d1, u1); else tri.push(u0, d1, d0, u0, u1, d1);
          cols.push('#74777a', '#74777a');
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
      return [g, cols];
    };
    // (les deux lignes de bout en bout, par tronçons de 25 m ; la chaussée, hors du village seulement, où elle suit la pente : dans le village, c'est
    // le sol, peint en asphalte)
    const total = ROUTE[ROUTE.length - 1][2], yR = (p) => (p.z < -100 || p.x > 62 ? terrain(p.x, p.z) + 0.06 : 0);
    // (doux : trois tronçons par dessin)
    for (let s = 4, k = 0, a = null; s < total - 4; s += 25, k++) {
      const s1 = Math.min(total - 4, s + 25); if (!DOUX || k % 3 === 0) a = atelier();
      const M0 = surLigne(ROUTE, s, 0), M1 = surLigne(ROUTE, s1, 0);
      if (M0.z < -86 || M1.x > 50) { const large = DOUX ? DEMI_ROUTE - 0.5 : DEMI_ROUTE, [g, c] = bande(-large, large, (p) => Math.max(yR(p), p.z < -88 || p.x > 52 ? terrain(p.x, p.z) + 0.02 : -0.2), [ASPHALTE, ASPHALTE2, '#81848a'], s, s1, { bords: true }); a.piece(g, ASPHALTE, { couleurs: c, trait: false, nuance: 0.02 }); }
      if (DOUX) {
        // (la peinture passée des deux lignes, en morceaux : le reste s'est usé)
        for (const e of [-1.62, 1.62]) for (let u = s, i = 0; u < s1 - 0.5; i++) {
          const l = 0.5 + 1.9 * hasard(u, e), plein = hasard(e + i, u * 1.7) > 0.36, u1 = Math.min(s1, u + l);
          if (plein) { const w = 0.03 + 0.022 * hasard(i, u), [g] = bande(e - w, e + w, (p) => Math.max(yR(p) + 0.012, (p.z > -104 && p.x < 56 ? terrain(p.x, p.z) + 0.03 : -1) + 0.016), '#d6d4ca', u, u1); a.piece(g, '#d6d4ca', { trait: false, nuance: 0.05 }); }
          u = u1 + (plein ? 0 : 0.4);
        }
      } else for (const e of [-DEMI_ROUTE + 0.22, DEMI_ROUTE - 0.22]) { const [g, c] = bande(e - 0.065, e + 0.065, (p) => Math.max(yR(p) + 0.012, (p.z > -104 && p.x < 56 ? terrain(p.x, p.z) + 0.03 : -1) + 0.016), '#f1efe8', s, s1); a.piece(g, '#f1efe8', { couleurs: c, trait: false, nuance: 0.02 }); }
      if (!DOUX || k % 3 === 2 || s + 25 >= total - 4) poser(a.fin(), 0, 0, { y: 0, ombre: false, recoit: true });
    }
    monde.chemin(ROUTE.filter((p) => p[2] > S_NORD - 8 && p[2] < S_SUD + 8).map((p) => [p[0], p[1], 0]), DEMI_ROUTE, { sol: 'pierre' });
  }
  /** Une glissière de tubes blancs (ガードパイプ) le long des points [x, z] : ses poteaux, ses trois tubes, et ce qui arrête devant. */
  const glissiere = (pts, o = {}) => {
    const h = o.h ?? 0.86, yy = (q) => o.y ?? terrain(q[0], q[1]);
    for (let i = 0; i + 1 < pts.length; i++) {
      const A = pts[i], B = pts[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / 2.1)), a = morceau((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
      const yA = yy(A), yB = yy(B);
      for (let j = 0; j <= n; j++) {
        if (j === n && i + 2 < pts.length) continue;
        const f = j / n, x = A[0] + (B[0] - A[0]) * f, z = A[1] + (B[1] - A[1]) * f, y = yA + (yB - yA) * f;
        // (le style doux : des poteaux ronds plus épais, coiffés d'un bouton, et des tubes plus gros : la rambarde se lit de loin)
        if (DX) a.cylindre(0.078, 0.082, h + 0.27, 10, GARDE, { x, y: y + (h - 0.25) / 2 + 0.03, z }).boule(0.108, GARDE, { x, y: y + h + 0.05, z, sy: 0.55 }, 2);
        else a.cylindre(0.05, 0.05, h + 0.25, 7, GARDE, { x, y: y + (h - 0.25) / 2 + 0.02, z }).boule(0.056, GARDE, { x, y: y + h + 0.02, z, sy: 0.6 }, 1);
      }
      for (const k of DX ? [0.93, 0.6, 0.27] : [0.97, 0.66, 0.35]) a.baton([A[0], yA + h * k, A[1]], [B[0], yB + h * k, B[1]], DX ? 0.043 : 0.028, GARDE, DX ? 8 : 6);
      monde.mur(A[0], A[1], B[0], B[1], 0.34, o.bas, o.haut);
    }
  };
  /** La ligne décalée de e mètres d'une ligne, entre deux longueurs, un point tous les pas mètres. */
  const parallele = (L, s0, s1, e, pas = 4.2) => { const n = Math.max(1, Math.round((s1 - s0) / pas)); return Array.from({ length: n + 1 }, (_, i) => { const q = surLigne(L, s0 + ((s1 - s0) * i) / n, e); return [q.x, q.z]; }); };
  {
    // (du côté de la rivière : du chantier à l'abribus, de l'abribus au pont, du pont au bord du sud, et tout autour de lui)
    const sA = enZ(ROUTE, ARRET[2]), sB = enZ(ROUTE, ARRET[3]), sP0 = enZ(ROUTE, PONT.z - PONT.demi - 0.15), sP1 = enZ(ROUTE, PONT.z + PONT.demi + 0.15), E = -(BORD + 0.28);
    const av = parallele(ROUTE, S_NORD - 1.2, sA, E), coinN = [ARRET[0] - 0.25, ARRET[2]], coinS = [ARRET[0] - 0.25, ARRET[3]];
    glissiere([...av, [av[av.length - 1][0] - 0.3, ARRET[2]], coinN, coinS, [surLigne(ROUTE, sB, E).x, ARRET[3]], ...parallele(ROUTE, sB + 0.6, sP0, E)]);
    glissiere(parallele(ROUTE, sP1, BAIE.s0, E));
    const b0 = surLigne(ROUTE, BAIE.s0, -(BAIE.large + 0.25)), b1 = surLigne(ROUTE, BAIE.s1, -(BAIE.large + 0.25));
    glissiere([[surLigne(ROUTE, BAIE.s0, E).x, surLigne(ROUTE, BAIE.s0, E).z], [b0.x, b0.z], ...parallele(ROUTE, BAIE.s0, BAIE.s1, -(BAIE.large + 0.25), 3.4).slice(1, -1), [b1.x, b1.z], ...parallele(ROUTE, BAIE.s1, S_SUD + 1.2, E)]);
  }
  /** Un mur de pierres sèches (石垣) le long des points [x, z], haut de h (ou h(i)), son pied en y, l'épaisseur e ; ses pierres, deux tons et de la mousse. */
  const murPierre = (pts, h, y = 0, o = {}) => {
    const e = o.e ?? 0.42;
    if (DX && SCULPTURES) {
      for (let i = 0; i + 1 < pts.length; i++) { murSec(pts[i], pts[i + 1], h, y, o); if (o.arrete !== false) monde.mur(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], e / 2 + 0.36, o.bas, o.haut); }
      return;
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const A = pts[i], B = pts[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]), cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2, a = morceau(cx, cz);
      const nl = Math.max(1, Math.round(l / 0.62)), nh = Math.max(1, Math.round(h / 0.3));
      for (let v = 0; v < nh; v++) for (let u = 0; u < nl; u++) {
        const q = hasard(i * 31 + u * 7.3, v * 5.1 + A[0]), dec = v % 2 ? 0.5 : 0, lu = (l / nl) * (0.94 + 0.1 * q);
        const uu = Math.min(l - lu / 2 + 0.05, Math.max(lu / 2 - 0.05, ((u + 0.5 + dec * 0.6) * l) / nl)) - l / 2;
        // (son épaisseur, par crans : deux pierres voisines n'ont jamais le même nu)
        a.boite(lu, h / nh + 0.02, e * (0.9 + 0.02 * (Math.floor(q * 7) + (u % 2) * 0.5 + (v % 2) * 0.25)), q > 0.82 ? MOUSSE : q > 0.45 ? PIERRE : PIERRE_F, { ordre: 'YXZ', x: cx + Math.cos(ry) * uu, y: y + ((v + 0.5) * h) / nh + (u % 2) * 0.014 + (i % 2) * 0.007 + q * 0.005, z: cz - Math.sin(ry) * uu, ry: ry + (q - 0.5) * 0.07, nuance: 0.07 });
      }
      if (o.arrete !== false) monde.mur(A[0], A[1], B[0], B[1], e / 2 + 0.31, o.bas, o.haut);
    }
  };
  /** Une touffe de jonquilles : des feuilles en lames, trois à cinq fleurs jaunes à cœur orange. */
  const jonquilles = (x, z, o = {}) => {
    const a = morceau(x, z), y = o.y ?? terrain(x, z), g = hasard(x * 3.3, z * 1.7), n = o.n ?? 3 + Math.floor(g * 3);
    for (let i = 0; i < n + 2; i++) { const u = (i / (n + 2)) * 2 * PI + g * 5, r = 0.05 + 0.05 * hasard(i, g), h = 0.24 + 0.1 * hasard(g, i); a.cone(0.018, h, 3, i % 2 ? '#5f9a4a' : '#4f8a42', { x: x + Math.sin(u) * r, y: y + h / 2 - 0.02, z: z + Math.cos(u) * r, rx: Math.cos(u) * 0.28, rz: -Math.sin(u) * 0.28, trait: false, sorte: 'herbe' }); }
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 2 * PI + g * 9, r = 0.07 + 0.07 * hasard(i, g + 1), h = 0.3 + 0.09 * hasard(g, i + 5), fx = x + Math.sin(u) * r, fz = z + Math.cos(u) * r, c = i % 3 ? JONQUILLE : '#f9e27a';
      a.cone(0.055, 0.022, 6, c, { x: fx, y: y + h, z: fz, rx: PI * 0.5 - 0.35 + Math.cos(u) * 0.2, ry: u, ordre: 'YXZ', trait: false }).cylindre(0.026, 0.018, 0.04, 6, JONQUILLE2, { ordre: 'YXZ', x: fx + Math.sin(u) * 0.026, y: y + h + 0.008, z: fz + Math.cos(u) * 0.026, ry: u, rx: PI * 0.5 - 0.35, trait: false });
    }
  };
  // ---- du côté de la colline : le mur de pierre au bord de la route, là où rien ne s'ouvre ; au-dessus, l'herbe et les jonquilles
  {
    const cote = (z0, z1, h, d = 0) => murPierre(parallele(ROUTE, enZ(ROUTE, z0), enZ(ROUTE, z1), BORD + 0.3 + d, 3), h);
    cote(-87.5, ETAL[2] - 0.2, 0.78);
    cote(ETAL[3] + 0.2, CHAMP[2] + 0.3, 0.7);
    // (autour du renfoncement de l'étal, et de la cour de la maison bleue)
    const x0 = surLigne(ROUTE, enZ(ROUTE, ETAL[2]), BORD).x;
    murPierre([[x0, ETAL[2] - 0.3], [ETAL[1] + 0.3, ETAL[2] - 0.3], [ETAL[1] + 0.3, ETAL[3] + 0.3], [surLigne(ROUTE, enZ(ROUTE, ETAL[3]), BORD).x, ETAL[3] + 0.3]], 0.86);
    // la terrasse : son mur de 90 cm, à l'ouest du champ, puis de la cour de la vieille maison
    murPierre([[CHAMP[1] + 0.2, CHAMP[2] - 0.25], [CHAMP[0] - 0.22, CHAMP[2] - 0.25], [CHAMP[0] - 0.22, CHAMP[3] + 0.16], [MONTEE[1], CHAMP[3] + 0.16]], YT + 0.06);
    murPierre([[MONTEE[1] - 0.1, MONTEE[3] + 0.16], [COUR_M[0] - 0.22, COUR_M[2] + 0.16], [COUR_M[0] - 0.22, COUR_M[3] + 0.24], [COUR_M[1] + 0.3, COUR_M[3] + 0.24]], YT + 0.06);
    murPierre([[MONTEE[0] + 0.5, MONTEE[3] + 0.16], [MONTEE[1] - 0.1, MONTEE[3] + 0.16]], 0.5);
    // (entre la route et la terrasse : le talus d'herbe, ses jonquilles)
    for (let i = 0; i < 150; i++) {
      const z = -64 + hasard(i, 1.1) * 45, s = enZ(ROUTE, z), e = BORD + 0.5 + hasard(i, 2.2) * 2.6, q = surLigne(ROUTE, s, e);
      if (TERRASSE.some((R) => dRect(R, q.x, q.z) < 0.55) || dRect(MONTEE, q.x, q.z) < 0.5) continue;
      jonquilles(q.x, q.z);
    }
    for (let i = 0; i < 70; i++) { const z = -87 + hasard(i, 4.1) * 22, q = surLigne(ROUTE, enZ(ROUTE, z), BORD + 0.75 + hasard(i, 5.2) * 1.5); if (dRect(ETAL, q.x, q.z) > 0.6) jonquilles(q.x, q.z); }
    // (la bordure du talus, au bord de la route : des pierres basses)
    const basse = (z0, z1) => murPierre(parallele(ROUTE, enZ(ROUTE, z0), enZ(ROUTE, z1), BORD + 0.18, 2.6), 0.3, -0.02, { e: 0.3 });
    basse(CHAMP[2] + 0.4, MONTEE[2] - 0.1); basse(MONTEE[3] + 0.3, -16.2);
    // au sud de la place : un muret jusqu'à la cour de la maison bleue, puis jusqu'au chantier
    const q0 = surLigne(ROUTE, enZ(ROUTE, 9.6), BORD + 0.1);
    murPierre([[surLigne(ROUTE, enZ(ROUTE, PLACE[2] - 0.2), BORD + 0.1).x, PLACE[2] - 0.22], [PLACE[1] + 0.25, PLACE[2] - 0.22], [PLACE[1] + 0.25, 9.6], [q0.x, 9.6]], 0.6);
    const sY = enZ(ROUTE, COUR2[3] + 0.3);
    murPierre([[COUR2[1] + 0.35, COUR2[3] + 0.3], [surLigne(ROUTE, sY, BORD + 0.3).x, COUR2[3] + 0.3], ...parallele(ROUTE, sY + 1, S_SUD + 1.2, BORD + 0.3, 3)], 0.72);
    for (let i = 0; i < 80; i++) { const s = sY + 1.5 + hasard(i, 6.1) * (S_SUD - sY), q = surLigne(ROUTE, s, BORD + 0.8 + hasard(i, 7.2) * 1.7); jonquilles(q.x, q.z); }
  }
  // ---- les deux chantiers (工事中) : la même barrière, ses cônes, son panneau, ses lampes ; ses ouvriers sont des épouvantails
  const chantier = (s, sens, texte) => {
    const O = surLigne(ROUTE, s), cap = O.cap + (sens > 0 ? 0 : PI), R = repere(O.x, O.z, cap), a = morceau(O.x, O.z), J = '#f2c230', N = '#2c2c30';
    for (const u of [-2.05, 0, 2.05]) {
      for (const dy of [0.42, 0.86]) for (let i = 0; i < 8; i++) a.boite(0.2, 0.17, 0.045, i % 2 ? N : J, R(u - 0.7 + i * 0.2, dy, 0, { trait: i === 0 }));
      for (const v of [-0.72, 0.72]) a.boite(0.06, 1.0, 0.06, '#d8d4ca', R(u + v, 0.5, -0.055)).boite(0.07, 0.05, 0.6, '#d8d4ca', R(u + v, 0.03, -0.05));
      a.cylindre(0.06, 0.06, 0.13, 8, '#e8442e', R(u, 1.04, 0, { sorte: 'lampe' }));
    }
    for (const u of [-2.95, 2.95]) a.cone(0.17, 0.62, 10, ORANGE, R(u, 0.36, 0.25)).cylindre(0.1, 0.125, 0.12, 10, BLANC, R(u, 0.42, 0.25, { trait: false })).boite(0.4, 0.05, 0.4, ORANGE, R(u, 0.037, 0.27));
    // (le panneau, derrière : la route est barrée)
    a.boite(1.7, 1.15, 0.05, BLANC, R(-1.5, 1.95, -1.15)).boite(0.06, 1.5, 0.06, FER, R(-2.15, 0.75, -1.19)).boite(0.06, 1.5, 0.06, FER, R(-0.85, 0.75, -1.19));
    { const q = R(-1.5, 2.12, -1.118); ecrire(texte, q.x, q.y, q.z, cap, 1.5, 0.5, { fond: '#f6f3ea', encre: '#c8302c' }); }
    { const q = R(-1.5, 1.62, -1.118); ecrire('ご協力ありがとうございます', q.x, q.y, q.z, cap, 1.5, 0.22, { fond: '#f6f3ea' }); }
    const A = R(-3.4, 0, 0.05), B = R(3.4, 0, 0.05);
    monde.mur(A.x, A.z, B.x, B.z, 0.5);
    return R;
  };
  {
    const OUVRIER = (c, q) => ({ haut: c, gilet: '#e8702a', bandes: '#f2ee8a', bas: '#4a5a6a', chaussures: '#3a342c', chapeau: { sorte: 'casque', c: '#f4f2ea', c2: '#3f8a5a' }, ...q });
    const RN = chantier(S_NORD - 1.6, 1, '工事中　通行止'), RS = chantier(S_SUD + 1.6, -1, 'この先　通行止');
    const poste = (R, lx, lz, dc, T) => { const q = R(lx, 0, lz, { ry: dc }); poupeeEn(q.x, 0, q.z, q.ry, T, 0); };
    poste(RN, 1.1, -0.9, 0.1, OUVRIER('#5f7aa0', { bras: ['bas', 'coucou'], chapeau: { sorte: 'casque', c: '#3f7ac0', c2: '#f4f2ea' } }));
    poste(RN, 2.3, -1.3, -0.5, OUVRIER('#c8443a', { bras: 'croises', moustache: true }));
    poste(RN, -0.2, -2.6, 0.4, OUVRIER('#7a8a5a', { porte: 'houe', penche: 0.35, yeux: 'boutons' }));
    poste(RS, 1.5, -0.95, -0.15, OUVRIER('#5f7aa0', { bras: ['coucou', 'bas'], lunettes: true }));
    poste(RS, 0.2, -1.8, 0.3, OUVRIER('#8a6a9a', { bras: 'croises', vieux: true, chapeau: { sorte: 'casque', c: '#f2c230', c2: '#2c2c30' } }));
  }

  // ================================================================ LA RIVIÈRE IYA (祖谷川) : son eau qui court, ses galets, ses rochers ; le barrage au fond
  {
    const s0 = 8, s1 = enX(RIVIERE, 78) - 3, pas = 1.2, n = Math.floor((s1 - s0) / pas), pos = [], uv = [], ec = [], sens = [], idx = [];
    for (let i = 0; i <= n; i++) {
      // (elle coule du sud vers le nord : du barrage vers l'aval ; uv.x grandit dans le sens du courant)
      const s = s1 - i * pas, A = surLigne(RIVIERE, s, DEMI_EAU + 0.5), B = surLigne(RIVIERE, s, -(DEMI_EAU + 0.5)), c = surLigne(RIVIERE, s), tx = -Math.sin(c.cap), tz = -Math.cos(c.cap);
      for (const [q, t] of [[A, 0], [B, 1]]) { pos.push(q.x, Y_EAU, q.z); uv.push(i * pas, t); ec.push(0.07 + 0.13 * hasard(i >> 2, 3)); sens.push(tx, tz); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('ecume', new THREE.Float32BufferAttribute(ec, 1)); g.setAttribute('sens', new THREE.Float32BufferAttribute(sens, 2)); g.setIndex(idx);
    // (doux : le vert émeraude de l'Iya. L'eau dessinée ajoute elle-même son turquoise, le même partout (balade.js) : la teinte donnée ici est plus verte qu'une vraie couleur, sans bleu, pour que le mélange tombe juste)
    g.userData = { couleur: DX ? new THREE.Color().setRGB(-0.12, 0.42, -0.42, THREE.LinearSRGBColorSpace) : '#4f9a92', largeur: 2 * DEMI_EAU, vif: true, dessin: !!ctx.perso?.doux };
    courants.push(g);
    // les rochers : dans l'eau et sur les berges
    for (let i = 0; i < 150; i++) {
      const s = enZ(RIVIERE, -108) + hasard(i, 1.7) * (s1 - enZ(RIVIERE, -108)), bord = i % 3 > 0, e = (hasard(i, 2.9) > 0.5 ? 1 : -1) * (bord ? DEMI_EAU + 0.2 + hasard(i, 3.3) * 2.6 : hasard(i, 3.3) * (DEMI_EAU - 0.6));
      const q = surLigne(RIVIERE, s, e), r = 0.35 + hasard(i, 4.1) ** 2 * (bord ? 1.1 : 0.8);
      if (Math.abs(q.z - PONT.z) < 3.4 && Math.abs(e) > 3) continue;
      if (Math.abs(q.z - PONT.z) < 34) rochersPont.push([q.x, q.z, r]);
      if (DX && SCULPTURES) { if (i % 4 < 3) pierreDouce(morceau(q.x, q.z, 64), i % 3 ? 'couche' : 'dresse', q.x, Math.max(terrain(q.x, q.z), Y_EAU - 0.3) - 0.14, q.z, r * 1.25 + (Math.abs(q.z - PONT.z) > 3.4 && i % 5 === 0 ? 0.9 : 0), { mousse: bord ? 0.4 : 0.15, sy: i % 3 ? 1.35 : 1 }); continue; }
      morceau(q.x, q.z, 60).rocher(q.x, Math.max(terrain(q.x, q.z), Y_EAU - 0.25) + r * 0.2, q.z, r, hasard(i, 5) > 0.5 ? '#a9a596' : '#97948a', { sy: 0.7, graine: i });
    }
  }
  // ---- le barrage de Nagoro, en amont : son mur de béton, ses deux vannes, son tablier
  {
    const s = enX(RIVIERE, 78), O = surLigne(RIVIERE, s), R = repere(O.x, O.z, O.cap + PI), a = atelier(), H = 14, L = 46, y0 = Y_EAU - 2;
    a.piece(new THREE.BoxGeometry(L, H, 5, 12, 5, 1), BETON, R(0, y0 + H / 2, 0, { deformer: (x, y, z) => [x, y, z > 0 ? z + (0.5 - y / H) * 4.2 : z], nuance: 0.05, teinte: (x, y, z) => (hasard(Math.round(x * 0.7 + z * 0.7), Math.round(y)) > 0.7 ? BETON2 : y < -3 ? BETON_F : BETON) }));
    for (const u of [-5.2, 5.2]) a.boite(6, 4.6, 0.5, '#5a7f86', R(u, y0 + H - 2.2, 2.9, { nuance: 0.04 })).boite(6.2, 0.3, 0.7, BETON_F, R(u, y0 + H - 4.6, 3.0));
    for (const u of [-9, 0, 9]) a.boite(1.5, 8.6, 6.4, BETON2, R(u, y0 + H + 0.2, 0.4, { nuance: 0.04 }));
    a.boite(22, 0.5, 3.4, BETON2, R(0, y0 + H + 4.6, 0.2)).boite(22, 0.9, 0.16, GARDE, R(0, y0 + H + 5.2, 1.8));
    for (const u of [-9, 0, 9]) a.boite(2.6, 2.4, 3.2, CREME, R(u, y0 + H + 5.9, 0)).boite(3.0, 0.3, 3.6, TOLE_G, R(u, y0 + H + 7.2, 0));
    poser(a.fin(), 0, 0, { y: 0 });
  }

  // ================================================================ LE PONT DE L'ÉCOLE : son tablier de béton, ses garde-corps blancs (les mêmes tubes qu'au bord de la route)
  {
    const a = morceau(-15, PONT.z), l = PONT.x1 - PONT.x0, cx = (PONT.x0 + PONT.x1) / 2;
    a.boite(l, 0.5, 2 * PONT.demi + 0.5, BETON, { x: cx, y: PONT.y - 0.25, z: PONT.z, nuance: 0.03 }).boite(l - 0.02, 0.5, 1.4, BETON_F, { x: cx, y: PONT.y - 0.74, z: PONT.z });
    for (const s of [-1, 1]) {
      const z = PONT.z + s * (PONT.demi + 0.08);
      a.boite(l + 0.06, 0.2, 0.34, BETON2, { x: cx, y: PONT.y + 0.1, z, nuance: 0.04 });
      glissiere([[PONT.x1 + 0.1, z], [cx, z], [PONT.x0 - 0.1, z]], { y: PONT.y + 0.16, h: 0.8 });
      // (les quatre dés, aux bouts : le nom du pont n'est pas confirmé, on n'en écrit pas)
      for (const x of [PONT.x0 - 0.2, PONT.x1 + 0.2]) { a.boite(0.42, 1.1, 0.42, BETON, { x, y: 0.5, z, nuance: 0.03 }).boite(0.5, 0.1, 0.5, BETON2, { x, y: 1.08, z }); monde.cercle(x, z, 0.5); }
    }
    for (const x of [-12.6, -25.2]) a.boite(1.1, 6.2, 3.0, BETON2, { x, y: -3.3, z: PONT.z, nuance: 0.05 });
    monde.surface(PONT.x0 - 0.05, PONT.x1 + 0.05, PONT.z - PONT.demi - 0.2, PONT.z + PONT.demi + 0.2, PONT.y, { sol: 'pierre' });
  }

  // ================================================================ L'ABRIBUS : des planches, un toit de tôle, un long banc ; ses voyageurs attendent un bus qui ne vient pas
  const ABRI = { x0: -21.7, x1: -18.8, z0: -74.6, z1: -68.4 }, BANC_A = { x: -21.2, y: 0.42, libre: -70.95 };
  const tenues = habits();
  let voisin = null;                                                   // (la poupée d'à côté : deux têtes, l'une regarde la route, l'autre le voyageur)
  {
    const { x0, x1, z0, z1 } = ABRI, a = morceau(x0 + 1, (z0 + z1) / 2), B = [x0, x1, z0, z1], cz = (z0 + z1) / 2;
    const O = faceDe(B, 'o'), N = faceDe(B, 'n'), S = faceDe(B, 's');
    a.boite(x1 - x0 + 0.5, 0.2, z1 - z0 + 0.3, BETON, { x: (x0 + x1) / 2 + 0.1, y: -0.04, z: cz, nuance: 0.03 });
    monde.surface(x0, x1 + 0.35, z0 - 0.15, z1 + 0.15, 0.06, { sol: 'pierre' });
    for (const z of [z0 + 0.07, cz, z1 - 0.07]) a.boite(0.13, 2.3, 0.13, BOIS_F, { x: x0 + 0.07, y: 1.2, z });
    for (const z of [z0 + 0.07, z1 - 0.07]) a.boite(0.13, 2.72, 0.13, BOIS_F, { x: x1 - 0.07, y: 1.4, z });
    a.boite(0.12, 0.16, z1 - z0 + 0.5, BOIS_F, { x: x1 - 0.07, y: 2.7, z: cz }).boite(0.12, 0.14, z1 - z0 + 0.5, BOIS_F, { x: x0 + 0.07, y: 2.28, z: cz });
    pan(a, O, -(z1 - z0) / 2, (z1 - z0) / 2, 0.06, 2.22, -0.04, 0.02, BOIS_G, BOIS, { pas: 0.24 });
    for (const [F, s] of [[N, 1], [S, -1]]) pan(a, F, s > 0 ? -1.25 : -1.45, s > 0 ? 1.45 : 1.25, 0.06, 2.22, -0.05, 0.01, BOIS_G, BOIS, { pas: 0.24 });
    // (le toit : une seule pente, vers la rivière)
    a.piece(new THREE.BoxGeometry(x1 - x0 + 1.5, 0.07, z1 - z0 + 0.9, 1, 1, 16), ROUILLE, { x: (x0 + x1) / 2 + 0.2, y: 2.66, z: cz, rz: 0.15, nuance: 0.04, teinte: (x, y, z) => (Math.floor((z - z0 + 9) / 0.44) % 2 ? ROUILLE : ROUILLE2) });
    // le banc, ses pieds ; les papiers punaisés au fond
    a.boite(0.52, 0.07, z1 - z0 - 0.3, BOIS, { x: -21.28, y: BANC_A.y - 0.035, z: cz });
    for (let z = z0 + 0.6; z < z1; z += 1.25) a.boite(0.44, BANC_A.y - 0.12, 0.08, BOIS_F, { x: -21.28, y: 0.06 + (BANC_A.y - 0.13) / 2, z });
    for (const [z, y, l, h, c, r] of [[-73.6, 1.5, 0.42, 0.56, '#f6f1e4', 0.03], [-73.0, 1.42, 0.3, 0.42, '#f2e6c8', -0.05], [-72.2, 1.56, 0.5, 0.36, '#f6f1e4', 0.02], [-69.7, 1.46, 0.36, 0.5, '#f6f1e4', -0.03], [-69.1, 1.6, 0.3, 0.3, '#f2dcd2', 0.06]]) a.boite(0.012, h, l, c, { x: x0 + 0.055, y, z, rx: r, trait: false });
    ecrire('天空の村', x0 + 0.072, 1.56, -72.2, PI / 2, 0.44, 0.3, { fond: null, encre: '#3a5a7a' });
    ecrire('時刻表', x0 + 0.072, 1.66, -73.6, PI / 2, 0.34, 0.14, { fond: null });
    for (let i = 0; i < 5; i++) a.boite(0.01, 0.018, 0.3, '#8a8a90', { x: x0 + 0.064, y: 1.54 - i * 0.055, z: -73.6, trait: false });
    // l'enseigne, sur la poutre de devant ; le poteau d'arrêt
    a.boite(0.05, 0.4, 2.5, BOIS_N, { x: x1 + 0.06, y: 2.42, z: cz + 0.3 });
    ecrire('かかしの里　バス停', x1 + 0.092, 2.42, cz + 0.3, PI / 2, 2.3, 0.32, { fond: null, encre: '#f6efe0' });
    { const q = [-18.1, -67.2]; a.cylindre(0.03, 0.035, 2.2, 8, FER, { x: q[0], y: 1.1, z: q[1] }).cylindre(0.24, 0.26, 0.14, 12, BETON_F, { x: q[0], y: 0.07, z: q[1] }).cylindre(0.27, 0.27, 0.04, 20, '#f4f1e8', { x: q[0], y: 2.2, z: q[1], rx: PI / 2 }).cylindre(0.2, 0.2, 0.05, 18, '#d24a3a', { x: q[0], y: 2.2, z: q[1], rx: PI / 2, trait: false }); a.boite(0.36, 0.5, 0.03, '#f4f1e8', { x: q[0], y: 1.5, z: q[1] + 0.03 }); ecrire('かかしの里', q[0], 1.62, q[1] + 0.05, 0, 0.33, 0.12, { fond: null }); ecrire('名頃下 →', q[0], 1.42, q[1] + 0.05, 0, 0.33, 0.12, { fond: null, encre: '#c8452e' }); monde.cercle(q[0], q[1], 0.45); }
    // ce qui arrête : le fond et les côtés, le banc et les jambes de ceux qui y sont assis ; la caméra ne les traverse pas
    monde.mur(x0, z0, x0, z1, 0.3); monde.mur(x0, z0, x1 - 0.55, z0, 0.3); monde.mur(x0, z1, x1 - 0.55, z1, 0.3);
    for (const z of [z0 + 0.07, z1 - 0.07]) monde.cercle(x1 - 0.07, z, 0.33);
    monde.mur(BANC_A.x + 0.12, z0 + 0.5, BANC_A.x + 0.12, z1 - 0.5, 0.5);
    monde.bloc(x0 - 0.1, x0 + 0.06, z0, z1, 0, 2.3); monde.bloc(x0, x1 - 0.2, z0 - 0.1, z0 + 0.06, 0, 2.4); monde.bloc(x0, x1 - 0.2, z1 - 0.06, z1 + 0.1, 0, 2.4);
    monde.toit(x0 - 0.5, x1 + 0.9, z0 - 0.45, z1 + 0.45, 2.36, 2.95);
    // les voyageurs : la place libre est entre le quatrième et le cinquième
    const T = [tenues.manteau, tenues.yukataGris, tenues.ecoliere, null, tenues.costume, tenues.mamie];
    [-73.95, -73.2, -72.5, -71.72, -70.18, -69.4].forEach((z, i) => { if (T[i]) poupeeEn(BANC_A.x, BANC_A.y, z, PI / 2 + (i === 5 ? -0.12 : 0), { ...T[i], assis: true, sol: 0.06 }, 0); });
    voisin = [0, 1].map((k) => { const b = atelier(); poupee(K, b, 0, 0, 0, PI / 2, { ...tenues.pecheur, assis: true, sol: -0.36, graine: 0.41, tete: k ? [0.0, 1.12, 0.06] : [0.06, 0.06, -0.04] }); const m = aPart(b, BANC_A.x, BANC_A.y, -71.72); m.visible = !k; return m; });
    nPoupees++;
    // un dernier, debout au bord de la route, sa valise à la main
    // (doux : tournée vers celui qui arrive, elle le salue ; la même place à dix pas près)
    if (DX) {
      poupeeEn(-17.35, 0, -74.9, 2.62, { ...tenues.voyageuse, bras: ['bas', 'coucou'], tete: [0.02, 0.1, 0.12] });
      valise(a, -17.95, 0.02, -74.75, 2.4, '#9a5f3a'); monde.cercle(-17.95, -74.75, 0.42); monde.cercle(-17.5, -74.95, 0.62);
    } else {
    poupeeEn(-17.6, 0, -75.4, 1.35, { ...tenues.voyageuse, tete: [0.02, 0.5, 0] });
    a.boite(0.5, 0.36, 0.2, '#8a5a3a', { x: -18.15, y: 0.2, z: -75.65, ry: 1.35 }).boite(0.16, 0.05, 0.04, '#3a2a20', { x: -18.15, y: 0.41, z: -75.65, ry: 1.35, trait: false });
    monde.cercle(-18.15, -75.65, 0.5);
    }
    lumieres.push({ x: -20.2, y: 2.2, z: cz, halo: 0.5, sol: 0.02, r: 3.4, c: '#ffd49a' });
    a.cylindre(0.1, 0.16, 0.12, 10, '#f4efe0', { x: -20.2, y: 2.3, z: cz, sorte: 'lampe' });
  }

  // ================================================================ LE CHAMP DE PAILLE (on n'y entre pas : 畑に入らないでください) et ses paysans
  {
    const y = YT, a = morceau(6, -54);
    // la clôture basse de bambou, au bord du chemin
    const zc = CHAMP[3] + 0.3;
    for (let x = MONTEE[1] + 0.5; x <= PALIER[1]; x += 1.55) a.cylindre(0.035, 0.04, 0.9, 6, '#b8a868', { x, y: y + 0.4, z: zc });
    for (const h of [0.42, 0.74]) a.baton([MONTEE[1] + 0.2, y + h, zc], [PALIER[1] + 0.2, y + h, zc], 0.022, '#c8b878', 6);
    monde.mur(MONTEE[1] + 0.22, zc, PALIER[1] + 0.2, zc, 0.36);
    // le séchoir à gerbes (ハデ) : trois poteaux, deux perches, la paille à cheval
    const hade = (x0, x1, z) => {
      for (const x of [x0, (x0 + x1) / 2, x1]) { a.baton([x - 0.28, y, z - 0.3], [x + 0.04, y + 2.2, z], 0.04, BOIS_G, 6); a.baton([x + 0.28, y, z + 0.3], [x - 0.04, y + 2.2, z], 0.04, BOIS_G, 6); }
      for (const h of [1.1, 2.0]) {
        a.baton([x0 - 0.5, y + h, z], [x1 + 0.5, y + h, z], 0.045, '#a08458', 6);
        for (let x = x0 - 0.3, i = 0; x < x1 + 0.35; x += 0.23, i++) for (const s of [-1, 1]) a.cone(0.13, 0.72, 6, hasard(i, h + s) > 0.5 ? PAILLE : '#cfae66', { x, y: y + h - 0.28, z: z + s * 0.12, rx: s * 0.2, nuance: 0.1 });
      }
    };
    hade(7.5, 13.5, -59.6);
    // les meules en cône (コエグロ)
    if (DX && SCULPTURES) {
      for (const [x, z, h] of [[3.6, -60.4, 2.1], [1.0, -58.2, 1.8], [15.2, -54.6, 2.2]]) { forme(a, 'meule', { x, y: y - 0.04, z, ry: x * 2, sx: h * 1.02, sz: h * 1.02, sy: h, teinter: (v, i) => (v > 0.5 ? '#a8834a' : hasard(i, x) > 0.6 ? '#cfae66' : hasard(i, z) > 0.5 ? '#e6cd8c' : PAILLE) }); monde.cercle(x, z, 0.95); }
      // (le chaume resté en rangs)
      for (let i = 0; i < 6; i++) for (let j = 0; j < 13; j++) { const x = -3.2 + j * 1.18 + 0.3 * hasard(i, j), z = -62.3 + i * 1.32 + 0.16 * (hasard(j, i) - 0.5); if (Math.hypot(x - 3.6, z + 60.4) < 1.3 || Math.hypot(x - 1, z + 58.2) < 1.2 || (x > 6.6 && x < 14.4 && Math.abs(z + 59.6) < 0.8)) continue; lames(morceau(x, z), x, y + 0.03, z, 0.15, 5, 1.7, '#b8924e', '#ecd494', 0.07); }
    } else for (const [x, z, h] of [[3.6, -60.4, 2.1], [1.0, -58.2, 1.8], [15.2, -54.6, 2.2]]) {
      a.cone(0.9, h, 12, PAILLE, { x, y: y + h / 2, z, nuance: 0.12, deformer: (px, py, pz) => { const r = 1 + 0.1 * Math.sin(Math.atan2(px, pz) * 5); return [px * r, py, pz * r]; } }).cone(0.4, h * 0.4, 10, '#c8a860', { x, y: y + h * 0.9, z, nuance: 0.1 }).cylindre(0.03, 0.03, 0.5, 5, BOIS, { x, y: y + h * 1.05, z });
    }
    // un bout de potager : six billons verts, leurs tuteurs
    for (let i = 0; i < 5; i++) { const x = 11.5 + i * 1.05; a.boite(0.6, 0.16, 5.4, '#8a6a44', { x, y: y + 0.04, z: -49, nuance: 0.08 }); for (let j = 0; j < 9; j++) a.houppe(0.15, j % 2 ? '#7fae52' : '#6fa047', { x, y: y + 0.2, z: -51.3 + j * 0.57, sorte: 'herbe', trait: false }, 0); }
    // ---- ceux qui y travaillent
    const champ = (x, z, cap, T) => poupeeEn(x, y, z, cap, T, 0);
    champ(-2.6, -60.6, -1.9, { ...tenues.vieux, porte: 'deuxCannes', penche: 0.42, tete: [-0.3, 0, 0.05] });                         // (le vieil homme courbé sur ses deux bâtons, au bord de la route)
    champ(-2.2, -57.4, -1.5, { ...tenues.paysanneRouge, porte: 'houe', penche: 0.5, tete: [-0.1, 0.2, 0] });
    champ(3.2, -55.4, -0.5, { ...tenues.paysanne, porte: 'houe', penche: 0.55 });
    champ(5.6, -54.2, -0.9, { ...tenues.paysan, porte: 'houe', penche: 0.4 });
    champ(8.3, -58.2, 0.4, { ...tenues.paysanneBleue, bras: ['haut', 'haut'], tete: [-0.3, 0, 0] });                                 // (elle étend la paille)
    champ(11.9, -58.0, -0.3, { ...tenues.paysan2, bras: ['tenir', 'tenir'], porte: 'fagot' });
    // les trois porteuses de fagots, en file, au bord de la route
    champ(-2.8, -53.6, -2.6, { ...tenues.paysanneBleue, porte: 'fagot', tete: [0, 0.2, 0.1] });
    champ(-2.5, -52.0, -2.6, { ...tenues.paysanneRouge, porte: 'fagot', tete: [0.1, -0.3, -0.1] });
    champ(-2.2, -50.4, -2.6, { ...tenues.paysanne, porte: 'fagot', tete: [-0.05, 0.3, 0.1] });
    // la pause : une table basse, une bouilloire, trois convives par terre
    a.boite(1.3, 0.07, 0.8, BOIS, { x: 2.6, y: y + 0.32, z: -48.6 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.boite(0.07, 0.3, 0.07, BOIS_F, { x: 2.6 + sx * 0.55, y: y + 0.15, z: -48.6 + sz * 0.32 });
    a.boite(2.8, 0.03, 2.3, '#7fa0b8', { x: 2.6, y: y + 0.02, z: -48.5, trait: false });
    a.ovale(0.11, '#8a8f94', { x: 2.5, y: y + 0.44, z: -48.6, sy: 0.8 }, 10).anneau(0.08, 0.012, '#5a5f64', { x: 2.5, y: y + 0.56, z: -48.6 });
    for (const [dx, dz] of [[-0.35, 0.2], [0.35, 0.22], [0.3, -0.2]]) a.cylindre(0.04, 0.03, 0.07, 8, '#f0ead8', { x: 2.6 + dx, y: y + 0.39, z: -48.6 + dz });
    champ(1.5, -48.7, PI / 2, { ...tenues.vieux, assis: 'terre', bras: ['genoux', 'joue'] });
    champ(3.75, -48.4, -PI / 2, { ...tenues.paysanne, assis: 'terre', bras: 'genoux' });
    champ(2.5, -49.75, 0, { ...tenues.enfantJaune, assis: 'terre', bras: ['haut', 'genoux'] });
    // le bonhomme des champs à l'ancienne, au milieu de la paille, et son cousin
    epouvantail(K, a, 8.6, y, -50.6, -0.6, '#4a5f8a'); epouvantail(K, a, -0.6, y, -46.4, -2.2, '#8a4a44');
    // l'écriteau, au bord du chemin
    a.boite(0.09, 1.3, 0.09, BOIS_F, { x: 3.2, y: y + 0.65, z: zc + 0.02 }).boite(1.5, 0.5, 0.05, BOIS, { x: 3.2, y: y + 1.22, z: zc + 0.09 });
    ecrire('畑に入らないでください', 3.2, y + 1.22, zc + 0.12, 0, 1.4, 0.36, { fond: '#f4ecd8' });
  }

  // ================================================================ LA VIEILLE MAISON : le chaume sous la tôle, le long avant-toit, la véranda (縁側) et sa rangée d'épouvantails
  const YV = YT + 0.45, X_V = ENGAWA[0] + 0.24;                        // (le dessus de la véranda ; où ils sont assis)
  const DORMEUR = { x: X_V, z: -27.55 }, PLACE_V = { z: -28.5 };
  const RANGEE = [];                                                   // (les poupées qu'on regarde une à une : [z, clé du texte])
  {
    const [x0, x1, z0, z1] = MINKA, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = morceau(cx, cz), b = morceau(cx, cz + 34), y = YT, H = 2.9;
    const O = faceDe(MINKA, 'o'), E = faceDe(MINKA, 'e'), N = faceDe(MINKA, 'n'), S = faceDe(MINKA, 's'), k = { a, P, BOIS: BOIS_F, BOIS_C: BOIS };
    // le soubassement de pierre, le corps ; devant, une niche ouverte (les futons, vus du dehors)
    const nz0 = cz - 6.6, nz1 = cz - 4.5;
    a.boite(x1 - x0 + 0.2, 0.36, z1 - z0 + 0.2, PIERRE_F, { x: cx, y: y + 0.12, z: cz, nuance: 0.07 });
    a.boite(x1 - x0 - 1.3, H - 0.3, z1 - z0, PLATRE, { x: cx + 0.65, y: y + 0.3 + (H - 0.3) / 2, z: cz, nuance: 0.02 });
    a.boite(1.3, H - 0.3, nz0 - z0, PLATRE, { x: x0 + 0.65, y: y + 0.3 + (H - 0.3) / 2, z: (z0 + nz0) / 2, nuance: 0.02 }).boite(1.3, H - 0.3, z1 - nz1, PLATRE, { x: x0 + 0.65, y: y + 0.3 + (H - 0.3) / 2, z: (z1 + nz1) / 2, nuance: 0.02 }).boite(1.3, 0.5, nz1 - nz0, PLATRE, { x: x0 + 0.65, y: y + H - 0.25, z: (nz0 + nz1) / 2 });
    a.boite(1.28, 0.1, nz1 - nz0, '#c8bf86', { x: x0 + 0.66, y: y + 0.4, z: (nz0 + nz1) / 2, trait: false });
    for (let i = 0; i < 6; i++) a.boite(0.95, 0.15, 1.5, ['#e8a0b4', '#8fb4d8', '#f2e6d2', '#e8a0b4', '#7a9ac8', '#f0d8dc'][i], { x: x0 + 0.72, y: y + 0.53 + i * 0.155, z: (nz0 + nz1) / 2 + (hasard(i, 3) - 0.5) * 0.06, nuance: 0.05, deformer: (px, py, pz) => [px, py * (1 - 0.35 * Math.abs(pz / 0.75) ** 4), pz] });
    // les façades : le papier des shoji sur la véranda, les planches et le plâtre ailleurs
    colombage(k, O, -7, -6.6, y + 0.45, y + H - 0.55, 1, 'planches');
    colombage(k, O, -4.5, 5.0, y + 0.45, y + H - 0.55, 5, 'shoji'); colombage(k, O, 5.0, 7, y + 0.45, y + H - 0.55, 1, 'planches');
    for (const F of [N, S]) { colombage(k, F, -F.l / 2, F.l / 2, y + 0.35, y + 1.4, 5, 'planches'); colombage(k, F, -F.l / 2, F.l / 2, y + 1.4, y + H - 0.1, 5, 'platre'); }
    colombage(k, E, -7, 7, y + 0.35, y + 1.4, 7, 'planches'); colombage(k, E, -7, 7, y + 1.4, y + H - 0.1, 7, 'platre');
    fenetre({ P, doux: DX }, a, S, 2, y + 1.98, 1.45, 0.8, { vitre: P.shoji, e: 0.03 }); fenetre({ P, doux: DX }, a, N, -2, y + 1.98, 1.45, 0.8, { vitre: P.shoji, e: 0.03 });   // (au milieu d'une travée : un poteau passait devant)
    // (le style doux : le rang de pierres sous les murs, un dé de pierre sous chaque poteau de la véranda)
    if (DX) soubassement(a, [x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1], y - 0.1, 0.44, [PIERRE, PIERRE_F, PIERRE, '#b9b3a3', MOUSSE], { cotes: 'nse', avance: 0.09 });
    // la véranda : ses lames, ses pilotis, la pierre où l'on quitte ses chaussures (et les socques posées dessus)
    const [vx0, vx1, vz0, vz1] = ENGAWA, vc = (vz0 + vz1) / 2;
    for (let i = 0; i < 5; i++) a.boite((vx1 - vx0) / 5 - 0.012, 0.06, vz1 - vz0, i % 2 ? PLANCHER : PLANCHER2, { x: vx0 + ((i + 0.5) * (vx1 - vx0)) / 5, y: YV - 0.03, z: vc });
    a.boite(0.07, 0.12, vz1 - vz0, BOIS_F, { x: vx0 + 0.05, y: YV - 0.12, z: vc });
    for (let z = vz0 + 0.3; z < vz1; z += 1.8) a.boite(0.1, 0.4, 0.1, BOIS_F, { x: vx0 + 0.1, y: y + 0.18, z }).cylindre(0.13, 0.16, 0.08, 8, PIERRE, { x: vx0 + 0.1, y: y + 0.03, z });
    if (DX) for (let z = vz0 + 0.3; z < vz1; z += 1.8) piedPierre(a, vx0 + 0.1, y - 0.02, z, 0.18, PIERRE, { h: 0.17 });
    for (const z of [vz0 + 0.1, -34.55, -32.4, -30.15, -28.02, -25.9, vz1 - 0.1]) a.boite(0.13, H - 0.62, 0.13, BOIS_F, { x: vx0 + 0.14, y: YV + (H - 0.62) / 2 - 0.02, z });   // (jamais devant quelqu'un, ni devant la place libre)
    a.boite(0.15, 0.18, vz1 - vz0 + 0.2, BOIS_F, { x: vx0 + 0.14, y: YV + H - 0.62, z: vc });
    a.boite(0.62, 0.2, 1.5, PIERRE, { x: vx0 - 0.38, y: y + 0.08, z: PLACE_V.z - 0.1, nuance: 0.07 });
    for (const dz of [-0.42, -0.2]) a.boite(0.28, 0.035, 0.11, '#b88a52', { x: vx0 - 0.4, y: y + 0.21, z: PLACE_V.z + dz }).boite(0.04, 0.05, 0.1, '#c8402c', { x: vx0 - 0.46, y: y + 0.235, z: PLACE_V.z + dz, trait: false });
    // le caniveau de pierre, devant, et ses jonquilles ; on le passe sur la pierre
    // le toit : le long auvent de tôle, puis le grand toit raide (le chaume est dessous)
    b.toitJapon(z1 - z0 + 2.4, x1 - x0 + 4.2, 1.25, 0.5, { retrait: 2.3, creux: 1.15, releve: 0.02, epaisseur: 0.12, rangs: 34, tuile: ROUILLE, tuile2: ROUILLE2, bord: ROUILLE_B, x: cx, y: y + H - 0.24, z: cz, ry: PI / 2, murs: { l: (z1 - z0) / 2 + 0.014, p: (x1 - x0) / 2 + 0.014, y: 0.2, c: PLATRE, plafond: false } });
    b.toitJapon(z1 - z0 - 0.9, x1 - x0 - 0.5, 4.5, 0.5, { retrait: (x1 - x0 - 0.5) / 2 - 0.2, creux: 1.12, releve: 0, epaisseur: 0.3, rangs: 30, tuile: ROUILLE2, tuile2: ROUILLE, bord: '#8a6a44', avant: ROUILLE_B, x: cx, y: y + H + 0.78, z: cz, ry: PI / 2 });
    b.boite(0.75, 0.42, z1 - z0 - 9.2, ROUILLE_B, { x: cx, y: y + H + 5.3, z: cz }).boite(1.0, 0.12, z1 - z0 - 8.9, ROUILLE, { x: cx, y: y + H + 5.55, z: cz });
    for (const s of [-1, 1]) b.boite(0.95, 0.75, 0.2, ROUILLE_B, { x: cx, y: y + H + 5.3, z: cz + s * ((z1 - z0) / 2 - 4.5) });
    // ce qui arrête : la maison, la véranda et ceux qui y sont assis (leurs genoux dépassent de 35 cm)
    murRect(cx, cz, (x1 - x0) / 2 + 0.08, (z1 - z0) / 2 + 0.08);
    monde.mur(vx0 + 0.2, vz0 + 0.25, vx0 + 0.2, vz1 - 0.25, 0.72); monde.mur(vx0 + 0.5, vz0 + 0.1, vx1, vz0 + 0.1, 0.4); monde.mur(vx0 + 0.5, vz1 - 0.1, vx1, vz1 - 0.1, 0.4);
    monde.bloc(x0 - 0.05, x1 + 0.05, z0 - 0.05, z1 + 0.05, y - 1, y + H + 5.4); monde.toit(vx0 - 0.9, x0, z0 - 0.9, z1 + 0.9, y + H - 0.35, y + H + 1.3);
    monde.bloc(x0 - 0.5, x1 + 1.6, z0 - 1, z1 + 1, y + H, y + H + 5);
    // ---- la rangée : huit épouvantails, une place libre pour s'asseoir, et quelqu'un qui n'en est pas un
    const T = [[-36.2, 'mamie'], [-35.1, 'fleurie'], [-34.0, 'papi'], [-32.95, 'ecolierBleu'], [-31.85, 'tricot'], [-30.7, 'peintre'], [-29.6, 'cuisiniere'], null, [-26.45, 'facteur'], [-25.35, 'musicien']];
    T.forEach((t, i) => {
      if (!t) return;
      const [z, cle] = t;
      poupeeEn(X_V, YV, z, -PI / 2 + (hasard(i, 8) - 0.5) * 0.3, { ...tenues[cle], assis: true, sol: y }, 0);
      RANGEE.push([z, cle]);
    });
    a.boite(0.4, 0.05, 0.55, '#c8402c', { x: X_V + 0.1, y: YV + 0.03, z: PLACE_V.z, trait: false });                      // (le coussin de la place libre)
    // un plateau de thé, une courge, un éventail, entre eux
    a.cylindre(0.2, 0.18, 0.03, 12, '#7a3a2a', { x: X_V + 0.2, y: YV + 0.02, z: -30.15 }).cylindre(0.045, 0.035, 0.07, 8, '#8fb0a0', { x: X_V + 0.14, y: YV + 0.07, z: -30.2 }).ovale(0.075, '#5a6a5a', { x: X_V + 0.28, y: YV + 0.1, z: -30.1, sy: 0.85 }, 10);
    a.ovale(0.15, '#d8883a', { x: X_V + 0.25, y: YV + 0.11, z: -33.5, sy: 0.72, nuance: 0.1 }, 10);
    // l'appentis du bois, au dos ; la cour : un évier de pierre et son robinet, des pots, une corde à linge
    for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) a.cylindre(0.095, 0.095, 0.8, 7, hasard(i, j) > 0.5 ? '#b08a5c' : '#9a7448', { x: x1 + 0.5, y: y + 0.12 + i * 0.185, z: cz - 3.4 + j * 0.2 + (i % 2) * 0.1, rz: PI / 2, nuance: 0.08 });
    murRect(x1 + 0.5, cz - 2.6, 0.42, 1.05);
    const L0 = [4.1, -22.4], L1 = [4.1, -19.9];
    for (const [x, z] of [L0, L1]) { a.cylindre(0.04, 0.05, 2.0, 7, BOIS_F, { x, y: y + 1, z }).cylindre(0.16, 0.2, 0.14, 8, PIERRE, { x, y: y + 0.06, z }); monde.cercle(x, z, 0.42); }
    a.baton([L0[0], y + 1.9, L0[1] - 0.3], [L1[0], y + 1.9, L1[1] + 0.3], 0.025, '#b8a868', 6); monde.mur(L0[0], L0[1], L1[0], L1[1], 0.36);   // (le linge qui sèche : on en fait le tour)
    for (const [dz, c, h, l] of [[0.45, '#f4f0e6', 0.8, 0.5], [1.2, '#8fb4d8', 0.95, 0.6], [1.95, '#e8a0b4', 0.7, 0.5]]) a.boite(0.03, h, l, c, { x: L0[0], y: y + 1.88 - h / 2, z: L0[1] + dz, deformer: (px, py, pz) => [px + 0.03 * Math.sin(pz * 9), py, pz] });
    lumieres.push({ x: vx0 + 0.6, y: YV + 1.9, z: cz - 1, halo: 0.6, sol: 0.04 + y, r: 4.5, c: '#ffcf8f' });
    a.chochin(vx0 + 0.3, YV + 1.72, -28.5, 6, '#f4e6c8', { haut: YV + 2.6 });
  }

  // ================================================================ L'ATELIER かかし工房 (l'ancienne école maternelle) : les planches crème, la véranda aux poteaux blancs, sa grande table
  const PORTE_A = { z: -9.4, l: 2.0 };
  {
    const [x0, x1, z0, z1] = ATELIER, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = morceau(cx, cz), H = 3.3, y = YA, F = faceDe(ATELIER, 'o'), Fi = [['e', faceDe(ATELIER, 'e')], ['n', faceDe(ATELIER, 'n')], ['s', faceDe(ATELIER, 's')]], LC = '#5f9a86';
    const L2 = (z1 - z0) / 2, ud = PORTE_A.z - cz, e0 = -0.2;
    a.boite(x1 - x0 + 0.1, 0.5, z1 - z0 + 0.1, BETON_F, { x: cx, y: 0.06, z: cz, nuance: 0.04 });
    // les murs (20 cm) : pleins derrière et sur les côtés (une fenêtre chacun), la porte et deux fenêtres devant
    const mur = (f, u0, u1, ya, yb) => pan(a, f, u0, u1, ya, yb, e0, 0, CREME, CREME2, { pas: 0.17 });
    mur(F, -L2, ud - 1, y - 0.05, y + H); mur(F, ud + 1, L2, y - 0.05, y + H); mur(F, ud - 1, ud + 1, y + 2.3, y + H);
    for (const [, f] of Fi) mur(f, -f.l / 2, f.l / 2, y - 0.05, y + H);
    for (const u of [ud - 2.5, ud + 2.5]) fenetre({ P, doux: DX }, a, F, u, y + 1.55, 2.0, 1.25, { c: BLANC, e: 0.02, appui: BLANC, n: 2 });
    fenetre({ P, doux: DX }, a, Fi[2][1], -2.4, y + 1.55, 3.0, 1.2, { c: BLANC, e: 0.02, appui: BLANC }); fenetre({ P, doux: DX }, a, Fi[2][1], 2.4, y + 1.55, 3.0, 1.2, { c: BLANC, e: 0.02, appui: BLANC });
    fenetre({ P, doux: DX }, a, Fi[1][1], 0, y + 1.55, 3.6, 1.2, { c: BLANC, e: 0.02, appui: BLANC });
    // la porte : son cadre, ses deux vantaux ouverts contre le mur
    for (const s of [-1, 1]) a.boite(0.12, 2.36, 0.3, BLANC, F(ud + s * 1.02, y + 1.16, -0.08)).boite(0.95, 2.2, 0.05, LC, F(ud + s * 1.56, y + 1.12, 0.08)).boite(0.7, 0.9, 0.03, P.vitreVille, F(ud + s * 1.56, y + 1.6, 0.11, { trait: false }));
    a.boite(2.2, 0.14, 0.3, BLANC, F(ud, y + 2.36, -0.08));
    // la véranda : son plancher, ses quatre poteaux blancs, sa rambarde, le bord du toit
    const [vx0, vx1] = VERANDA, um = (VERANDA[2] + VERANDA[3]) / 2;
    a.boite(vx1 - vx0, 0.12, z1 - z0, PLANCHER2, { x: (vx0 + vx1) / 2, y: y - 0.06, z: um, nuance: 0.05 }).boite(vx1 - vx0 - 0.1, 0.3, z1 - z0 - 0.1, BETON_F, { x: (vx0 + vx1) / 2 + 0.04, y: y - 0.26, z: um });
    const XP = vx0 + 0.12;
    for (const z of [z0 + 0.1, PORTE_A.z - 1.45, PORTE_A.z + 1.45, z1 - 0.1]) a.boite(0.15, 2.55, 0.15, BLANC, { x: XP, y: y + 1.27, z }).boite(0.22, 0.1, 0.22, BLANC, { x: XP, y: y + 0.06, z });
    a.boite(0.16, 0.2, z1 - z0 + 0.2, BLANC, { x: XP, y: y + 2.62, z: um });
    for (const [za, zb] of [[z0 + 0.1, PORTE_A.z - 1.45], [PORTE_A.z + 1.45, z1 - 0.1]]) {
      a.boite(0.08, 0.08, zb - za, BLANC, { x: XP, y: y + 0.82, z: (za + zb) / 2 }).boite(0.06, 0.06, zb - za, BLANC, { x: XP, y: y + 0.14, z: (za + zb) / 2 });
      for (let z = za + 0.28; z < zb - 0.1; z += 0.28) a.boite(0.04, 0.66, 0.04, BLANC, { x: XP, y: y + 0.48, z, trait: false });
      monde.mur(XP, za, XP, zb, 0.32);
    }
    for (const z of [z0 + 0.04, z1 - 0.04]) { a.boite(vx1 - vx0 - 0.2, 0.08, 0.08, BLANC, { x: (vx0 + vx1) / 2 + 0.05, y: y + 0.82, z: z + (z < cz ? 0.06 : -0.06) }); for (let x = vx0 + 0.4; x < vx1; x += 0.28) a.boite(0.04, 0.76, 0.04, BLANC, { x, y: y + 0.42, z: z + (z < cz ? 0.06 : -0.06), trait: false }); monde.mur(vx0 + 0.1, z, vx1, z, 0.32); }
    // deux marches devant la porte
    for (const [x, h] of [[vx0 - 0.2, 0.24], [vx0 - 0.58, 0.12]]) a.boite(0.4, h + 0.1, 2.5, BETON, { x, y: h / 2 - 0.05, z: PORTE_A.z, nuance: 0.03 });
    monde.rampe(vx0 - 0.78, vx0 + 0.02, PORTE_A.z - 1.25, PORTE_A.z + 1.25, 'x', 0, y, { sol: 'pierre' });
    monde.surface(vx0, vx1 + 0.25, z0, z1, y, { sol: 'bois' });
    // le toit de tôle verte à deux pans, et celui de la véranda
    toitPans({ a, THREE, P, doux: DX }, [x0, x1, z0, z1], y + H, 2.3, { axe: 'z', deb: 0.35, debP: 0.6, c: LC, c2: '#56907c', bord: '#3f7364', pignon: CREME });
    { const g = new THREE.BoxGeometry(vx1 - vx0 + 0.75, 0.08, z1 - z0 + 1.0, 1, 1, 26); a.piece(g, LC, { x: (vx0 + vx1) / 2 - 0.2, y: y + 2.92, z: um, rz: 0.17, nuance: 0.04, teinte: (px, py, pz) => (Math.floor((pz + 99) / 0.42) % 2 ? LC : '#56907c') }); }
    // l'enseigne : une planche, accrochée sous le bord du toit de la véranda
    a.boite(0.06, 0.62, 2.6, BOIS_N, { x: vx0 - 0.02, y: y + 2.28, z: PORTE_A.z }); ecrire('かかし工房', vx0 - 0.055, y + 2.28, PORTE_A.z, -PI / 2, 2.4, 0.5, { fond: null, encre: '#f6efe0' });
    for (const dz of [-1.0, 1.0]) a.boite(0.02, 0.14, 0.02, FONTE, { x: vx0 - 0.02, y: y + 2.62, z: PORTE_A.z + dz, trait: false });
    monde.bloc(vx0 - 0.12, vx0 + 0.08, PORTE_A.z - 1.35, PORTE_A.z + 1.35, y + 1.9, y + 2.66);          // (la caméra passe dessous : ses lettres ne s'effacent pas comme le bois)
    // ce qui arrête : les murs dehors, dedans ; la caméra reste dans la pièce
    const m = (ax, az, bx, bz, r = 0.3) => monde.mur(ax, az, bx, bz, r);
    m(x0 - 0.02, z0, x0 - 0.02, PORTE_A.z - 1.12, 0.26); m(x0 - 0.02, PORTE_A.z + 1.12, x0 - 0.02, z1, 0.26); m(x0, z0 - 0.02, x1, z0 - 0.02); m(x1 + 0.02, z0, x1 + 0.02, z1); m(x0, z1 + 0.02, x1, z1 + 0.02);
    const X0 = x0 + 0.2, X1 = x1 - 0.2, Z0 = z0 + 0.2, Z1 = z1 - 0.2;
    m(X0, Z0, X0, PORTE_A.z - 1.12, 0.24); m(X0, PORTE_A.z + 1.12, X0, Z1, 0.24); m(X0, Z0, X1, Z0, 0.24); m(X1, Z0, X1, Z1, 0.24); m(X1, Z1, X0, Z1, 0.24);
    monde.surface(X0 - 0.25, X1, Z0, Z1, y, { sol: 'bois' });
    for (const [xa, xb, za, zb] of [[x0 - 0.02, x0 + 0.22, z0, PORTE_A.z - 1], [x0 - 0.02, x0 + 0.22, PORTE_A.z + 1, z1], [x0, x1, z0 - 0.02, z0 + 0.22], [x0, x1, z1 - 0.22, z1 + 0.02], [x1 - 0.22, x1 + 0.02, z0, z1]]) monde.bloc(xa, xb, za, zb, 0, y + H);
    monde.bloc(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, y + H - 0.05, y + H + 2.2); monde.toit(x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2, y + H - 0.1, y + H + 2.2);
    monde.toit(vx0 - 0.6, x0, z0 - 0.5, z1 + 0.5, y + 2.7, y + 3.3);

    // ---- dedans (dessiné seulement quand la caméra est tout près) : le parquet, les murs clairs, la grande table et ses matériaux
    const d = atelier(), DED = DX ? [-32, 42, -46, 28] : [x0 - 22, x1 + 1.5, z0 - 12, z1 + 14];
    for (let i = 0; i < 25; i++) d.boite(X1 - X0, 0.05, (Z1 - Z0) / 25 - 0.006, i % 2 ? PLANCHER : PLANCHER2, { x: (X0 + X1) / 2, y: y - 0.025, z: Z0 + ((i + 0.5) * (Z1 - Z0)) / 25, nuance: 0.05, trait: false });
    d.boite(X1 - X0, 0.04, Z1 - Z0, '#efe6d0', { x: (X0 + X1) / 2, y: y + H - 0.12, z: (Z0 + Z1) / 2, trait: false });
    for (let i = 1; i < 5; i++) d.boite(0.16, 0.22, Z1 - Z0, BOIS, { x: X0 + (i * (X1 - X0)) / 5, y: y + H - 0.26, z: (Z0 + Z1) / 2 });
    const MURC = '#f2ead6', GI = { o: (z, yy, e) => ({ x: X0 + e, y: yy, z, ry: PI / 2 }), e: (z, yy, e) => ({ x: X1 - e, y: yy, z, ry: -PI / 2 }), n: (x, yy, e) => ({ x, y: yy, z: Z0 + e, ry: 0 }), s: (x, yy, e) => ({ x, y: yy, z: Z1 - e, ry: PI }) };
    for (const [g, c, l] of [['n', (X0 + X1) / 2, X1 - X0], ['s', (X0 + X1) / 2, X1 - X0], ['e', (Z0 + Z1) / 2, Z1 - Z0]]) d.boite(l, H - 0.14, 0.02, MURC, { ...GI[g](c, y + (H - 0.14) / 2, 0.012), trait: false }).boite(l, 0.85, 0.02, '#cfe0d2', { ...GI[g](c, y + 0.425, 0.03), trait: false }).boite(l, 0.06, 0.04, BOIS, { ...GI[g](c, y + 0.87, 0.035), trait: false });
    for (const [za, zb] of [[Z0, PORTE_A.z - 1], [PORTE_A.z + 1, Z1]]) d.boite(zb - za, H - 0.14, 0.02, MURC, { ...GI.o((za + zb) / 2, y + (H - 0.14) / 2, 0.012), trait: false });
    d.boite(2, H - 0.14 - 2.3, 0.02, MURC, { ...GI.o(PORTE_A.z, y + 2.3 + (H - 0.14 - 2.3) / 2, 0.012), trait: false });
    const fenI = (g, c, l) => { vitreJour(l, 1.2, 0.02, GI[g](c, y + 1.55, 0.035)); for (const s of [-1, 1]) d.boite(0.08, 1.36, 0.06, BLANC, { ...(g === 'o' || g === 'e' ? GI[g](c + s * (l / 2 + 0.04), y + 1.55, 0.04) : GI[g](c + s * (l / 2 + 0.04), y + 1.55, 0.04)) }).boite(l, 0.08, 0.06, BLANC, GI[g](c, y + 1.55 + s * 0.64, 0.04)); d.boite(0.05, 1.2, 0.05, BLANC, { ...GI[g](c, y + 1.55, 0.05), trait: false }); };
    fenI('s', cx - 2.4, 3.0); fenI('s', cx + 2.4, 3.0); fenI('n', cx, 3.6); fenI('o', PORTE_A.z - 2.5, 2.0); fenI('o', PORTE_A.z + 2.5, 2.0);
    // la grande table, au milieu (miyoshi-city.jp : « la table de travail au centre, les habits et les matériaux autour »)
    const TA = { x: 14.6, z: -9.6, l: 3.8, p: 1.5, h: 0.74 };
    d.boite(TA.l, 0.07, TA.p, BOIS, { x: TA.x, y: y + TA.h - 0.035, z: TA.z, nuance: 0.05 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) d.boite(0.09, TA.h - 0.07, 0.09, BOIS_F, { x: TA.x + sx * (TA.l / 2 - 0.15), y: y + (TA.h - 0.07) / 2, z: TA.z + sz * (TA.p / 2 - 0.15) });
    murRect(TA.x, TA.z, TA.l / 2, TA.p / 2, 0.27);
    const yt = y + TA.h;
    for (let i = 0; i < 7; i++) d.boite(0.56, 0.025, 0.4, i % 2 ? '#d8d6ce' : '#c9c7be', { x: TA.x + 1.35, y: yt + 0.014 + i * 0.027, z: TA.z + 0.3, ry: (hasard(i, 2) - 0.5) * 0.25 });           // (les journaux)
    d.ovale(0.2, TOILE[1], { x: TA.x - 0.2, y: yt + 0.2, z: TA.z - 0.1 }, 14);                                                                          // (une tête en cours, encore sans visage)
    for (const s of [-1, 1]) d.cylindre(0.02, 0.02, 0.01, 8, FIL, { x: TA.x - 0.2 - 0.195, y: yt + 0.23, z: TA.z - 0.1 + s * 0.07, rz: PI / 2, trait: false });
    d.boite(0.34, 0.16, 0.24, '#c8402c', { x: TA.x - 1.1, y: yt + 0.08, z: TA.z + 0.35 }).boite(0.32, 0.04, 0.22, '#f2e0c0', { x: TA.x - 1.1, y: yt + 0.17, z: TA.z + 0.35, trait: false });
    for (let i = 0; i < 6; i++) d.cylindre(0.035, 0.035, 0.07, 8, ['#e0453a', '#3a7ac0', '#f2c443', '#4f9a5a', '#2a2a30', '#f4f0e6'][i], { x: TA.x - 1.5 + (i % 3) * 0.1, y: yt + 0.035, z: TA.z - 0.2 + Math.floor(i / 3) * 0.12 });
    d.boite(0.5, 0.06, 0.36, '#8fb4d8', { x: TA.x + 0.6, y: yt + 0.03, z: TA.z - 0.4 }).boite(0.46, 0.05, 0.34, '#e8a0b4', { x: TA.x + 0.62, y: yt + 0.085, z: TA.z - 0.39 });
    for (const [x, z, c] of [[-1.2, 1.15, '#c8402c'], [0.2, 1.2, '#4f9a5a'], [1.2, 1.15, '#3a7ac0'], [-0.6, -1.2, '#f2c443']]) { const X = TA.x + x, Z = TA.z + z; d.cylindre(0.17, 0.17, 0.05, 10, c, { x: X, y: y + 0.42, z: Z }); for (let i = 0; i < 3; i++) { const u = i * 2.1; d.baton([X + Math.sin(u) * 0.1, y + 0.4, Z + Math.cos(u) * 0.1], [X + Math.sin(u) * 0.17, y, Z + Math.cos(u) * 0.17], 0.018, BOIS_F, 5); } monde.cercle(X, Z, 0.43); }
    // le mur du fond : les étagères d'habits pliés, les chapeaux ; les charpentes de bois appuyées au mur, deux poupées sans visage
    const EX = X1 - 0.24;
    for (const h of [0.45, 1.0, 1.55, 2.1]) d.boite(0.42, 0.04, 5.2, BOIS, { x: EX, y: y + h, z: -8.2 });
    for (const z of [-10.8, -8.2, -5.6]) d.boite(0.44, 2.2, 0.05, BOIS_F, { x: EX, y: y + 1.1, z });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
      const z = -10.45 + i * 0.64, h = [0.02, 0.47, 1.02, 1.57][r], n = 2 + Math.floor(hasard(r, i) * 3);
      if (r === 3 && i % 2) { d.ovale(0.15, TOILE[i % 4], { x: EX - 0.02, y: y + h + 0.16, z }, 10); continue; }                                        // (des têtes finies, qui attendent leur corps)
      for (let j = 0; j < n; j++) d.boite(0.34, 0.085, 0.46, ['#8a9ab0', '#c86a5a', '#e8d8b0', '#6a8a6a', '#b08ab0', '#f2c443', '#5a6a8a', '#e8a0b4'][Math.floor(hasard(r * 9 + i, j) * 8)], { x: EX - 0.01, y: y + h + 0.05 + j * 0.09, z, nuance: 0.07 });
    }
    monde.mur(EX + 0.02, -10.7, EX + 0.02, -5.7, 0.5);
    ecrire('いらなくなった服', EX - 0.24, y + 2.3, -8.2, -PI / 2, 2.2, 0.3, { fond: '#f4ecd8', lumineux: true });
    for (const [z, l] of [[-12.2, 0.0], [-12.75, 0.06], [-13.3, -0.04]]) { const X = X1 - 0.35; d.baton([X - 0.1, y, z], [X + 0.24, y + 1.5, z], 0.025, '#b08a5a', 5); d.baton([X + 0.1, y + 1.05, z - 0.3], [X + 0.1, y + 1.05 + l, z + 0.3], 0.022, '#b08a5a', 5); d.ovale(0.12, '#d8d6ce', { x: X + 0.05, y: y + 0.75, z, sy: 1.5, nuance: 0.14 }, 8); }
    monde.mur(X1 - 0.3, -13.4, X1 - 0.3, -12.1, 0.5);
    // au mur du nord : le registre (かかし基本台帳) sur son pupitre, des photos ; la machine à coudre sous la fenêtre
    d.boite(0.9, 0.05, 0.5, BOIS, { x: 11.4, y: y + 0.95, z: Z0 + 0.42, rx: 0.3 }).boite(0.12, 0.92, 0.12, BOIS_F, { x: 11.4, y: y + 0.46, z: Z0 + 0.4 }).boite(0.5, 0.06, 0.36, BOIS_F, { x: 11.4, y: y + 0.03, z: Z0 + 0.4 });
    for (const s of [-1, 1]) d.boite(0.36, 0.03, 0.4, '#f8f4e8', { x: 11.4 + s * 0.185, y: y + 0.995, z: Z0 + 0.43, rx: 0.3, rz: s * 0.06, trait: false });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) d.boite(0.26, 0.006, 0.012, '#6a6a78', { x: 11.4 + s * 0.185, y: y + 1.058 - i * 0.0165, z: Z0 + 0.3 + i * 0.052, rx: 0.3, trait: false });
    monde.cercle(11.4, Z0 + 0.4, 0.72);
    ecrire('かかし基本台帳', 11.4, y + 2.0, Z0 + 0.05, 0, 1.5, 0.28, { fond: '#f4ecd8', lumineux: true });
    d.boite(1.1, 0.06, 0.55, BOIS, { x: cx + 0.2, y: y + 0.7, z: Z0 + 0.34 }); for (const s of [-1, 1]) d.boite(0.06, 0.68, 0.45, FONTE, { x: cx + 0.2 + s * 0.48, y: y + 0.34, z: Z0 + 0.34 });
    d.boite(0.44, 0.1, 0.18, '#2a2a30', { x: cx + 0.2, y: y + 0.78, z: Z0 + 0.34 }).boite(0.1, 0.26, 0.14, '#2a2a30', { x: cx + 0.38, y: y + 0.94, z: Z0 + 0.34 }).boite(0.42, 0.09, 0.12, '#2a2a30', { x: cx + 0.22, y: y + 1.06, z: Z0 + 0.34 }).cylindre(0.09, 0.09, 0.03, 12, '#c8a24a', { x: cx + 0.46, y: y + 0.96, z: Z0 + 0.34, rz: PI / 2 });
    murRect(cx + 0.2, Z0 + 0.34, 0.55, 0.28);
    // la grand-mère de tissu et l'enfant, à l'entrée ; un dormeur contre l'étagère ; une couturière au travail
    poupeeEn(10.15, y, -5.5, -2.2, { ...tenues.mamie, porte: 'canne' }, 0.42, d); poupeeEn(10.85, y, -5.35, -2.4, { ...tenues.enfantRouge, bras: ['coucou', 'bas'] }, 0.36, d);
    poupeeEn(19.1, y, -4.95 + 0.05, PI, { ...tenues.papi, assis: 'terre', yeux: 'fermes', penche: -0.12, tete: [0.25, 0, 0.3] }, 0, d); monde.mur(19.1, -5.0, 19.1, -5.55, 0.36);
    d.boite(0.42, 0.05, 0.36, BOIS, { x: cx + 0.2, y: y + 0.42, z: Z0 + 1.12 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) d.boite(0.05, 0.42, 0.05, BOIS_F, { x: cx + 0.2 + sx * 0.17, y: y + 0.21, z: Z0 + 1.12 + sz * 0.14 });
    poupeeEn(cx + 0.2, y + 0.445, Z0 + 1.1, PI, { ...tenues.couturiere, assis: true, bras: ['tenir', 'tenir'], penche: 0.18 }, 0.5, d);
    poser(d.fin(), 0, 0, { y: 0, dedans: DED, recoit: false });
    lumieres.push({ x: TA.x, y: y + 2.6, z: TA.z, halo: 0.7, sol: y + 0.02, r: 4.6, c: '#ffe0a8' });
    { const b = atelier(); for (const x of [12.4, 16.8]) b.cylindre(0.02, 0.02, 0.4, 5, FONTE, { x, y: y + H - 0.4, z: TA.z }).cone(0.3, 0.2, 12, '#f2ece0', { x, y: y + H - 0.66, z: TA.z, sorte: 'lampe' }); poser(b.fin(), 0, 0, { y: 0, dedans: DED }); }
    // sous la véranda : deux bancs, leurs gardiens de tissu ; l'un des deux garde une place
    for (const [zb, occ] of [[-13.0, [[-13.7, tenues.fleurie], [-13.02, tenues.papi]]], [-5.9, [[-5.35, tenues.tricot]]]]) {
      a.boite(0.42, 0.06, 2.1, BOIS, { x: x0 - 0.32, y: y + 0.42, z: zb }); for (const s of [-1, 1]) a.boite(0.36, 0.4, 0.07, BOIS_F, { x: x0 - 0.32, y: y + 0.2, z: zb + s * 0.8 });
      for (const [z, T] of occ) poupeeEn(x0 - 0.32, y + 0.45, z, -PI / 2, { ...T, assis: true, sol: y }, 0);
      if (occ.length > 1) monde.mur(x0 - 0.35, zb - 0.8, x0 - 0.35, zb + 0.8, 0.62);
      else { monde.mur(x0 - 0.35, -5.35, x0 - 0.35, -5.1, 0.62); bancs.push({ de: [x0 - 0.32, -6.7], a: [x0 - 0.32, -6.0], y: y + 0.45, cap: -PI / 2, vue: PI + 0.55 }); monde.mur(x0 - 0.35, -6.75, x0 - 0.35, -5.6, 0.36); }
    }
  }

  // ================================================================ L'ÉCOLE (l'ancienne école primaire de Nagoro, fermée en 2012) : deux étages de béton, le porche orange et son horloge, la classe
  const PE = { z: 6, l: 2.2 }, PC = { x: -59.2, l: 1.7 };              // (la porte du hall ; celle de la classe)
  const DED_E = DX ? [-78, 12, -40, 50] : [-72, -38, -8, 32];                                    // (le dedans ne se dessine que d'ici : ses fenêtres sont claires dehors, pleines ; en doux, de plus loin : par la porte ouverte, on voyait la pièce vide, 2026-12-27)
  const TABLEAU = { x: -59.2, y: YE + 1.62, z: CLASSE[3] - 0.06, l: 5.2, h: 1.24 };
  const BUREAU = { x: -57.75, z: 16.7 };                               // (le bureau vide, près de l'allée)
  const ABSENTE = {};                                                  // (ce qui change quand la petite est revenue)
  {
    const [x0, x1, z0, z1] = ECOLE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = morceau(cx, cz, 60), H1 = 3.55, H = 7.0;
    const E = faceDe(ECOLE, 'e'), O = faceDe(ECOLE, 'o'), N = faceDe(ECOLE, 'n'), S = faceDe(ECOLE, 's'), uz = (z) => cz - z;
    // l'étage (plein), le bout du nord (plein), et autour du hall et de la classe, des murs de 20 cm
    a.boite(x1 - x0, H - H1, z1 - z0, BETON, { x: cx, y: (H + H1) / 2, z: cz, nuance: 0.025 });
    a.boite(x1 - x0, H1, HALL[2] - 0.2 - z0, BETON, { x: cx, y: H1 / 2, z: (z0 + HALL[2] - 0.2) / 2, nuance: 0.025 });
    const mE = (za, zb, ya = 0, yb = H1) => a.boite(0.2, yb - ya, zb - za, BETON, { x: x1 - 0.1, y: (ya + yb) / 2, z: (za + zb) / 2, nuance: 0.025 });
    mE(HALL[2] - 0.2, PE.z - PE.l / 2); mE(PE.z + PE.l / 2, z1 - 0.3); mE(PE.z - PE.l / 2, PE.z + PE.l / 2, YE + 2.35); mE(PE.z - PE.l / 2, PE.z + PE.l / 2, 0, YE - 0.02);
    a.boite(0.3, H1, z1 - HALL[2] - 0.1, BETON, { x: x0 + 0.15, y: H1 / 2, z: (HALL[2] - 0.5 + z1) / 2, nuance: 0.025 }).boite(x1 - x0, H1, 0.3, BETON, { x: cx, y: H1 / 2, z: z1 - 0.15, nuance: 0.025 }).boite(x1 - x0, H1, 0.2, BETON, { x: cx, y: H1 / 2, z: HALL[2] - 0.1, nuance: 0.025 });
    a.boite(x1 - x0 + 0.12, 0.3, z1 - z0 + 0.12, BETON_F, { x: cx, y: 0.12, z: cz, nuance: 0.04 });
    // le bandeau épais du toit plat, l'auvent entre les étages, les piliers en relief
    a.boite(x1 - x0 + 0.9, 0.75, z1 - z0 + 0.9, BETON2, { x: cx, y: H + 0.37, z: cz, nuance: 0.025 }).boite(x1 - x0 + 0.5, 0.1, z1 - z0 + 0.5, BETON_F, { x: cx, y: H + 0.8, z: cz });
    // (couché le long de la façade : tourné, il traversait l'école et sortait de 15 m au-dessus de la cour, devant l'horloge ; 2026-12-24)
    a.boite(z1 - z0 - 0.06, 0.16, 0.55, BETON2, E(0, 3.62, 0.26));
    for (let i = 0; i <= 10; i++) { const u = -15 + i * 3; if (Math.abs(u) < 1.6) continue; a.boite(0.34, H - 0.3, 0.16, BETON2, E(u + (i === 0 ? 0.2 : i === 10 ? -0.2 : 0), (H + 0.3) / 2, 0.07)); }
    const fen = (F, u, y, l, q = {}) => fenetre({ P, doux: DX }, a, F, u, y, l, q.h ?? 1.35, { c: VERT_F, vitre: '#9cc0cc', e: 0.01, appui: BETON2, n: q.n ?? 3 });
    for (let i = 0; i < 10; i++) { const u = -13.5 + i * 3; fen(E, u, 5.35, 2.35); if (Math.abs(u) > 2) fen(E, u, YE + 1.75, 2.35); }
    for (let i = 0; i < 5; i++) for (const y of [YE + 1.75, 5.35]) fen(O, -12 + i * 6, y, 3.2);
    for (const F of [N, S]) for (const u of [-2.6, 2.6]) for (const y of [YE + 1.75, 5.35]) if (!(F === S && y < 3)) fen(F, u, y, 2.6);
    // le porche orange : deux piles, le linteau, la terrasse ; l'horloge, au-dessus
    { const [px0, px1, pz0, pz1] = PORCHE, pz = (pz0 + pz1) / 2;
      a.boite(px1 - px0 + 0.3, 0.42, pz1 - pz0 + 0.5, ORANGE, { x: (px0 + px1) / 2 + 0.1, y: 3.35, z: pz, nuance: 0.03 });
      for (const z of [pz0 + 0.2, pz1 - 0.2]) { a.boite(0.42, 3.2, 0.42, ORANGE, { x: px1 - 0.25, y: 1.6, z, nuance: 0.03 }); a.boite(0.2, 3.2, 0.42, ORANGE, { x: px0 + 0.1, y: 1.6, z, nuance: 0.03 }); monde.cercle(px1 - 0.25, z, 0.5); }
      if (DX) {
        const xm = (px0 + px1) / 2 + 0.1;
        a.boite(px1 - px0 + 0.5, 0.09, pz1 - pz0 + 0.7, VERT_F, { x: xm, y: 3.6, z: pz }).boite(0.14, 0.13, pz1 - pz0 - 0.5, '#b8522e', { x: px1 - 0.05, y: 3.09, z: pz });
        for (const z of [pz0 + 0.2, pz1 - 0.2]) { piedPierre(a, px1 - 0.25, YE - 0.02, z, 0.42, BETON_F, { h: 0.3, large: 1.42 }); a.boite(0.54, 0.12, 0.54, '#b8522e', { x: px1 - 0.25, y: 3.09, z }); }
      }
      a.boite(px1 - px0, YE, pz1 - pz0, BETON2, { x: (px0 + px1) / 2, y: YE / 2 - 0.005, z: pz, nuance: 0.03 });
      for (let i = 0; i < 2; i++) a.boite(0.36, YE - 0.15 * (i + 1), pz1 - pz0, BETON, { x: px1 + 0.18 + i * 0.36, y: (YE - 0.15 * (i + 1)) / 2, z: pz, nuance: 0.03 });
      monde.rampe(px1 - 0.02, px1 + 0.98, pz0, pz1, 'x', YE, 0, { sol: 'pierre' });
      monde.surface(px0 - 0.4, px1, pz0, pz1, YE, { sol: 'pierre' });
      for (const z of [pz0 - 0.02, pz1 + 0.02]) { a.boite(px1 - px0 - 0.5, 0.06, 0.06, GARDE, { x: (px0 + px1) / 2, y: YE + 0.84, z: z + (z < pz ? 0.16 : -0.16) }).boite(px1 - px0 - 0.5, 0.06, 0.06, GARDE, { x: (px0 + px1) / 2, y: YE + 0.45, z: z + (z < pz ? 0.16 : -0.16) }); monde.mur(px0, z + (z < pz ? 0.12 : -0.12), px1, z + (z < pz ? 0.12 : -0.12), 0.3); }
      a.cylindre(0.62, 0.62, 0.1, 24, '#f6f3ea', E(0, 4.45, 0.36, { rx: PI / 2 })).anneau(0.62, 0.045, FONTE, E(0, 4.45, 0.42));
      for (let i = 0; i < 12; i++) a.boite(0.03, i % 3 ? 0.06 : 0.11, 0.015, FONTE, E(Math.sin((i / 6) * PI) * 0.51, 4.45 + Math.cos((i / 6) * PI) * 0.51, 0.42, { rz: -(i / 6) * PI, trait: false }));
      a.boite(0.045, 0.34, 0.02, FONTE, E(0.07, 4.57, 0.43, { rz: -0.55, trait: false })).boite(0.03, 0.48, 0.02, FONTE, E(-0.11, 4.65, 0.445, { rz: 0.5, trait: false }));
      a.boite(0.5, 0.5, 0.2, ORANGE, E(0, 3.85, 0.18));
      // la planche du nom, verticale, sur la pile ; la porte ouverte
      a.boite(0.05, 1.9, 0.36, '#d8b484', { x: px1 - 0.01, y: YE + 1.5, z: pz1 - 0.2 }); ecrire('名頃小学校', px1 + 0.022, YE + 1.5, pz1 - 0.2, PI / 2, 0.3, 1.75, { fond: null, vertical: true });
      for (const s of [-1, 1]) a.boite(0.05, 2.25, 1.05, VERT_F, { x: x1 - 0.32, y: YE + 1.13, z: PE.z + s * (PE.l / 2 + 0.56) }).boite(0.03, 1.5, 0.8, '#c6dde2', { x: x1 - 0.345, y: YE + 1.35, z: PE.z + s * (PE.l / 2 + 0.56), trait: false });
      for (const s of [-1, 1]) a.boite(0.26, 2.4, 0.1, VERT_F2, { x: x1 - 0.1, y: YE + 1.2, z: PE.z + s * (PE.l / 2 - 0.02) });
      a.boite(0.26, 0.1, PE.l, VERT_F2, { x: x1 - 0.1, y: YE + 2.34, z: PE.z });
      // (les deux élèves et le grand bonhomme de tissu, sur la terrasse)
      poupeeEn(px1 - 0.75, YE, pz0 + 0.75, PI / 2 - 0.2, { ...tenues.directeur, taille: 1.16 }, 0.42); poupeeEn(px0 + 0.9, YE, pz1 - 0.7, PI / 2 + 0.3, { ...tenues.ecoliere, bras: ['bas', 'coucou'] }, 0.36);
    }
    // ce qui arrête, dehors : tout le tour, sauf la porte
    const XE = x1 + 0.1;
    monde.mur(XE, z0, XE, PORCHE[2] + 0.1, 0.3); monde.mur(XE, PORCHE[3] - 0.1, XE, z1, 0.3); monde.mur(x0, z1 + 0.05, x1, z1 + 0.05, 0.3);
    monde.mur(x1 - 0.1, PORCHE[2], x1 - 0.1, PE.z - PE.l / 2 - 0.1, 0.26); monde.mur(x1 - 0.1, PE.z + PE.l / 2 + 0.1, x1 - 0.1, PORCHE[3], 0.26);
    // (la caméra : les murs, le plafond)
    monde.bloc(x0, x1, z0, HALL[2] - 0.05, 0, H + 0.8); monde.bloc(x0 - 0.05, x0 + 0.32, HALL[2], z1, 0, H1); monde.bloc(x0, x1, z1 - 0.32, z1 + 0.05, 0, H1);
    monde.bloc(x1 - 0.22, x1 + 0.02, HALL[2] - 0.2, PE.z - PE.l / 2, 0, H1); monde.bloc(x1 - 0.22, x1 + 0.02, PE.z + PE.l / 2, z1, 0, H1);
    monde.toit(x0 - 0.4, x1 + 0.4, z0 - 0.4, z1 + 0.4, H1 - 0.05, H + 0.9); monde.toit(PORCHE[0], PORCHE[1] + 0.2, PORCHE[2] - 0.3, PORCHE[3] + 0.3, 3.1, 3.6);
    monde.bloc(HALL[0], PC.x - PC.l / 2, HALL[3] - 0.02, CLASSE[2] + 0.02, 0, H1); monde.bloc(PC.x + PC.l / 2, HALL[1], HALL[3] - 0.02, CLASSE[2] + 0.02, 0, H1);
    // dedans, pour le marcheur : les sols, les murs des deux pièces
    monde.surface(HALL[0] - 0.1, HALL[1] + 0.25, HALL[2] - 0.1, CLASSE[3] + 0.1, YE, { sol: 'bois' });
    const piece = ([a0, a1, b0, b1], trous) => { for (const [ax, az, bx, bz] of trous) monde.mur(ax, az, bx, bz, 0.24); void a0; void a1; void b0; void b1; };
    piece(HALL, [[HALL[0], HALL[2], HALL[1], HALL[2]], [HALL[0], HALL[2], HALL[0], HALL[3]], [HALL[1], HALL[2], HALL[1], PE.z - PE.l / 2 - 0.1], [HALL[1], PE.z + PE.l / 2 + 0.1, HALL[1], HALL[3]]]);
    piece(CLASSE, [[CLASSE[0], CLASSE[3], CLASSE[1], CLASSE[3]], [CLASSE[0], CLASSE[2], CLASSE[0], CLASSE[3]], [CLASSE[1], CLASSE[2], CLASSE[1], CLASSE[3]]]);
    monde.mur(HALL[0], 10.3, PC.x - PC.l / 2 - 0.12, 10.3, 0.34); monde.mur(PC.x + PC.l / 2 + 0.12, 10.3, HALL[1], 10.3, 0.34);

    // ---- le dedans : les planchers, les murs clairs, les plinthes vertes
    const d = atelier(), MUR_E = '#f4efe0', hP = H1 - YE - 0.14;
    for (const [R, n] of [[HALL, 21], [CLASSE, 25]]) {
      for (let i = 0; i < n; i++) d.boite(R[1] - R[0] + 0.16, 0.05, (R[3] - R[2] + 0.2) / n - 0.006, i % 2 ? PLANCHER : PLANCHER2, { x: (R[0] + R[1]) / 2 + 0.06, y: YE - 0.025, z: R[2] - 0.1 + ((i + 0.5) * (R[3] - R[2] + 0.2)) / n, trait: false, nuance: 0.05 });
      d.boite(R[1] - R[0], 0.04, R[3] - R[2], DX ? '#ffeecb' : '#f2ede0', { x: (R[0] + R[1]) / 2, y: H1 - 0.1, z: (R[2] + R[3]) / 2, trait: false });
      // (doux : un plafond de planches et ses baguettes, comme dans les vieilles écoles ; on le voit plus, la caméra est basse)
      if (DX) for (let z = R[2] + 0.55; z < R[3] - 0.2; z += 0.92) d.boite(R[1] - R[0], 0.05, 0.07, '#c08c58', { x: (R[0] + R[1]) / 2, y: H1 - 0.14, z, trait: false });
    }
    /** Le lambris d'un mur du dedans, vu de la pièce : de c0 à c1, au droit p ; dir : 'n' 's' 'e' 'o' (le côté de la pièce où il est). */
    const lambris = (dir, p, c0, c1, ya = 0, yb = hP) => {
      const l = c1 - c0, m = (c0 + c1) / 2, s = dir === 'n' || dir === 'o' ? 1 : -1, pose = (y, e) => (dir === 'n' || dir === 's' ? { x: m, y: YE + y, z: p + s * e, ry: 0 } : { x: p + s * e, y: YE + y, z: m, ry: PI / 2 });
      d.boite(l, yb - ya, 0.02, MUR_E, { ...pose((ya + yb) / 2, 0.012), trait: false });
      if (ya === 0) d.boite(l, 0.8, 0.02, '#c8dccb', { ...pose(0.4, 0.028), trait: false }).boite(l, 0.07, 0.04, BOIS, { ...pose(0.83, 0.034), trait: false });
    };
    lambris('n', HALL[2], HALL[0], HALL[1]); lambris('o', HALL[0], HALL[2], HALL[3]); lambris('o', CLASSE[0], CLASSE[2], CLASSE[3]); lambris('s', CLASSE[3], CLASSE[0], CLASSE[1]);
    lambris('e', HALL[1], HALL[2], PE.z - PE.l / 2); lambris('e', HALL[1], PE.z + PE.l / 2, HALL[3]); lambris('e', HALL[1], PE.z - PE.l / 2, PE.z + PE.l / 2, 2.38); lambris('e', CLASSE[1], CLASSE[2], CLASSE[3]);
    for (const [dir, p] of [['s', HALL[3]], ['n', CLASSE[2]]]) { lambris(dir, p, HALL[0], PC.x - PC.l / 2); lambris(dir, p, PC.x + PC.l / 2, HALL[1]); lambris(dir, p, PC.x - PC.l / 2, PC.x + PC.l / 2, 2.2); }
    d.boite(PC.x - PC.l / 2 - HALL[0], H1 - YE, 0.18, MUR_E, { x: (HALL[0] + PC.x - PC.l / 2) / 2, y: (H1 + YE) / 2, z: 10.3, trait: false }).boite(HALL[1] - PC.x - PC.l / 2, H1 - YE, 0.18, MUR_E, { x: (HALL[1] + PC.x + PC.l / 2) / 2, y: (H1 + YE) / 2, z: 10.3, trait: false }).boite(PC.l, H1 - YE - 2.2, 0.18, MUR_E, { x: PC.x, y: YE + 2.2 + (H1 - YE - 2.2) / 2, z: 10.3, trait: false });
    for (const s of [-1, 1]) d.boite(0.1, 2.25, 0.3, BOIS, { x: PC.x + s * (PC.l / 2 + 0.02), y: YE + 1.12, z: 10.3 }); d.boite(PC.l + 0.24, 0.12, 0.3, BOIS, { x: PC.x, y: YE + 2.245, z: 10.3 });
    a.boite(0.7, 0.22, 0.04, '#f6f3ea', { x: PC.x + 1.5, y: YE + 2.35, z: 10.15, trait: false }); ecrire('五年生', PC.x + 1.5, YE + 2.35, 10.125, PI, 0.62, 0.18, { fond: null });
    // les fenêtres, vues du dedans (claires, aux cadres verts) : à la place de celles du dehors
    const fenD = (dir, p, c, l) => { const s = dir === 'e' ? -1 : 1, q = (y, dz, e) => ({ x: p + s * e, y: YE + y, z: c + dz, ry: PI / 2 }); vitreJour(l, 1.35, 0.03, q(1.75, 0, 0.03)); for (const u of [-1, 1]) d.boite(0.09, 1.53, 0.08, VERT_F, q(1.75, u * (l / 2 + 0.045), 0.05)).boite(l, 0.09, 0.08, VERT_F, q(1.75 + u * 0.72, 0, 0.05)); for (const u of [-1 / 6, 1 / 6]) d.boite(0.06, 1.35, 0.05, VERT_F, { ...q(1.75, u * l, 0.06), trait: false }); d.boite(l, 0.05, 0.045, VERT_F, { ...q(2.0, 0, 0.058), trait: false }); };
    for (const z of [13.5, 16.5, 19.5 - 0.2]) fenD('e', CLASSE[1], z, 2.35); fenD('e', HALL[1], 3.1, 1.9); fenD('o', CLASSE[0], 12, 2.6); fenD('o', CLASSE[0], 18, 2.6); fenD('o', HALL[0], 6, 2.8);
    // ---- le hall : les casiers à chaussures, les chaussons, le panneau de l'histoire, l'escalier fermé
    { const X = HALL[0] + 0.28; d.boite(0.46, 1.3, 2.6, BOIS, { x: X, y: YE + 0.65, z: 3.2 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { d.boite(0.03, 0.26, 0.36, BOIS_N, { x: X + 0.225, y: YE + 0.2 + i * 0.3, z: 2.18 + j * 0.41, trait: false }); if (hasard(i, j) > 0.35) d.boite(0.12, 0.07, 0.2, ['#f4f2ea', '#e8e4d8', '#c8402c', '#3a6a9a'][Math.floor(hasard(j, i) * 4)], { x: X + 0.2, y: YE + 0.11 + i * 0.3, z: 2.18 + j * 0.41, trait: false }); } monde.mur(X, 1.9, X, 4.5, 0.5); }
    d.boite(1.9, 1.2, 0.05, BOIS_F, { x: -56.6, y: YE + 1.55, z: HALL[2] + 0.06 }).boite(1.8, 1.1, 0.03, '#f4ecd8', { x: -56.6, y: YE + 1.55, z: HALL[2] + 0.09, trait: false }); ecrire('名頃小学校のあゆみ', -56.6, YE + 1.95, HALL[2] + 0.112, 0, 1.5, 0.2, { fond: null });
    for (let i = 0; i < 6; i++) d.boite(0.7, 0.02, 0.01, '#8a8a90', { x: -57.0, y: YE + 1.72 - i * 0.1, z: HALL[2] + 0.11, trait: false }); d.boite(0.62, 0.46, 0.01, '#b8c8b0', { x: -56.15, y: YE + 1.5, z: HALL[2] + 0.11 }).boite(0.4, 0.2, 0.012, BETON, { x: -56.15, y: YE + 1.45, z: HALL[2] + 0.115, trait: false });
    for (let i = 0; i < 7; i++) d.boite(1.5, 0.19 * (i + 1), 0.3, i % 2 ? PLANCHER : PLANCHER2, { x: -62.9, y: YE + 0.095 * (i + 1), z: 7.2 + i * 0.3, nuance: 0.05 }); d.baton([-62.1, YE + 0.9, 7.0], [-62.1, YE + 2.2, 9.1], 0.035, BOIS_F, 6).cylindre(0.05, 0.05, 1.0, 8, BOIS_F, { x: -62.1, y: YE + 0.5, z: 7.0 }).cylindre(0.05, 0.05, 1.0, 8, BOIS_F, { x: -63.5, y: YE + 0.5, z: 7.0 }).baton([-62.1, YE + 0.8, 7.0], [-63.5, YE + 0.8, 7.0], 0.025, '#c8402c', 6);
    murRect(-62.8, 8.5, 0.85, 1.6, 0.27);
    poupeeEn(-61.0, YE, 2.5, 0.5, { ...tenues.maitresse, bras: ['bas', 'coucou'] }, 0.42, d);
    poupeeEn(-55.5, YE, 9.3, -2.4, { ...tenues.enfantVert, porte: 'ballon' }, 0.4, d);
    // ---- la classe : le tableau vert, l'estrade, les bureaux (deux par deux), les élèves, les parents au fond
    const T = TABLEAU;
    d.boite(T.l + 0.2, T.h + 0.2, 0.05, BOIS, { x: T.x, y: T.y, z: T.z - 0.01 }).boite(T.l, T.h, 0.03, '#2f5a48', { x: T.x, y: T.y, z: T.z - 0.045, trait: false, nuance: 0.03 }).boite(T.l, 0.05, 0.14, BOIS, { x: T.x, y: T.y - T.h / 2 - 0.08, z: T.z - 0.09 });
    for (let i = 0; i < 4; i++) d.boite(0.09, 0.02, 0.02, ['#f6f3ea', '#f2c443', '#e8a0b4', '#f6f3ea'][i], { x: T.x - 1 + i * 0.3, y: T.y - T.h / 2 - 0.045, z: T.z - 0.1, trait: false });
    ecrire('四月　日直　かかし', T.x - 1.95, T.y + 0.05, T.z - 0.066, PI, 1.1, 0.2, { fond: null, encre: '#cfcdc2', lumineux: true });
    d.boite(0.9, 0.95, 0.5, BOIS, { x: T.x - 2.6, y: YE + 0.475, z: 19.3 }).boite(1.0, 0.05, 0.6, BOIS_F, { x: T.x - 2.6, y: YE + 0.97, z: 19.3 }); murRect(T.x - 2.6, 19.3, 0.5, 0.3);
    poupeeEn(T.x - 2.6, YE, 20.0, PI, { ...tenues.maitre, porte: 'livre' }, 0.3, d);
    /** Un bureau d'écolier et sa chaise (tournés vers le tableau, au sud). */
    const bureau = (x, z, c) => {
      d.boite(0.66, 0.05, 0.46, '#d0a468', { x, y: YE + 0.62, z, nuance: 0.05 }).boite(0.58, 0.12, 0.38, '#8a8f94', { x, y: YE + 0.53, z, trait: false });
      for (const s of [-1, 1]) { d.baton([x + s * 0.28, YE, z + 0.18], [x + s * 0.28, YE + 0.5, z + 0.1], 0.016, FER, 5, { trait: false }).baton([x + s * 0.28, YE, z - 0.18], [x + s * 0.28, YE + 0.5, z - 0.1], 0.016, FER, 5, { trait: false }); d.baton([x + s * 0.16, YE, z - 0.34], [x + s * 0.16, YE + 0.36, z - 0.38], 0.014, FER, 5, { trait: false }).baton([x + s * 0.16, YE, z - 0.74], [x + s * 0.16, YE + 0.78, z - 0.7], 0.014, FER, 5, { trait: false }); }
      d.boite(0.38, 0.035, 0.36, '#d0a468', { x, y: YE + 0.37, z: z - 0.54 }).boite(0.38, 0.18, 0.03, '#d0a468', { x, y: YE + 0.7, z: z - 0.72 });
      if (c) d.boite(0.34, 0.012, 0.24, c, { x: x + 0.05, y: YE + 0.652, z, ry: 0.1, trait: false });
    };
    const COLS = [-62.15, -60.65, BUREAU.x, -56.25], RANGS = [13.5, 15.1, BUREAU.z], ELEVES = { '0,0': 'ecolierBleu', '1,0': 'ecoliere', '3,0': 'enfantJaune', '0,1': 'enfantVert', '2,1': 'ecolierRouge', '3,1': 'ecoliereRose', '0,2': 'ecoliereCarreaux', '1,2': 'ecolierBleu2' };
    COLS.forEach((x, i) => RANGS.forEach((z, j) => {
      bureau(x, z, hasard(i, j) > 0.3 ? ['#f8f4e8', '#e8d8b0', '#b8d0e0'][(i + j) % 3] : null);
      const c = ELEVES[`${i},${j}`];
      if (c) poupeeEn(x, YE + 0.385, z - 0.52, (hasard(i, j + 4) - 0.5) * 0.3, { ...tenues[c], assis: true, sol: YE, bras: [['devant', 'devant'], ['devant', 'haut'], ['devant', 'joue']][(i * 2 + j) % 3] }, 0, d);
    }));
    for (const z of RANGS) for (const [xa, xb] of [[COLS[0], COLS[1]], [COLS[2], COLS[3]]]) murRect((xa + xb) / 2, z - 0.25, (xb - xa) / 2 + 0.34, 0.5, 0.24);
    d.boite(0.17, 0.3, 0.3, '#c8302c', { x: BUREAU.x + 0.36, y: YE + 0.38, z: BUREAU.z - 0.08 }).boite(0.18, 0.18, 0.31, '#d8403a', { x: BUREAU.x + 0.36, y: YE + 0.45, z: BUREAU.z - 0.08, trait: false });   // (son cartable rouge, accroché)
    // au fond : les parents debout, l'étagère des livres et les cartables ; au mur, les calligraphies et les dessins
    [['tricot', -62.9], ['costume', -62.05], ['manteau', -56.7], ['papi', -55.85]].forEach(([c, x], i) => poupeeEn(x, YE, 11.05, (i - 1.5) * -0.08, { ...tenues[c], bras: i === 1 ? 'croises' : 'bas' }, 0.4, d));
    [['名頃', -62.9], ['天空', -62.15], ['かかし', -61.4], ['友だち', -57.0], ['春の山', -56.25], ['ふるさと', -55.5]].forEach(([t, x]) => { d.boite(0.46, 0.86, 0.012, '#fbf8ef', { x, y: YE + 2.1, z: CLASSE[2] + 0.034, trait: false }); ecrire(t, x, YE + 2.1, CLASSE[2] + 0.045, 0, 0.34, 0.76, { fond: null, encre: '#1f1c20', vertical: true }); });
    for (let i = 0; i < 4; i++) { const z = 14.1 + i * 0.62, c = ['#8fc0e0', '#f2d27a', '#a8d090', '#f0b0b8'][i]; d.boite(0.012, 0.4, 0.5, '#fbf8ef', { x: CLASSE[0] + 0.036, y: YE + 1.75, z, trait: false }).boite(0.012, 0.3, 0.4, c, { x: CLASSE[0] + 0.04, y: YE + 1.75, z, trait: false }).cylindre(0.07, 0.07, 0.012, 10, '#f6f0dc', { x: CLASSE[0] + 0.044, y: YE + 1.76, z, rz: PI / 2, trait: false }); }
    // sous les fenêtres de l'est, des étagères basses : les livres et les pots de la classe, les parapluies et les chaussons du hall
    // (elles tiennent le voyageur à 90 cm des vitres : la caméra, derrière lui, reste dans la pièce)
    const etagere = (za, zb, genre) => {
      const x = CLASSE[1] - 0.25, l = zb - za, zc = (za + zb) / 2, n = Math.max(2, Math.round(l / 0.9));
      d.boite(0.42, 0.04, l, BOIS, { x, y: YE + 0.76, z: zc }).boite(0.4, 0.04, l - 0.06, BOIS, { x, y: YE + 0.06, z: zc, trait: false }).boite(0.03, 0.72, l - 0.06, BOIS_F, { x: x + 0.18, y: YE + 0.39, z: zc, trait: false }).boite(0.36, 0.025, l - 0.06, BOIS, { x, y: YE + 0.42, z: zc, trait: false });
      for (let i = 0; i <= n; i++) d.boite(0.4, 0.74, 0.04, BOIS, { x: x - 0.005, y: YE + 0.38, z: za + 0.03 + (i * (l - 0.06)) / n });
      for (let i = 0; i < n; i++) for (const yy of [0.08, 0.435]) {
        let z = za + 0.1 + (i * (l - 0.06)) / n; const fin = za + ((i + 0.86) * (l - 0.06)) / n;
        if (genre === 'livres') for (let k = 0; z < fin; k++) { const e = 0.035 + 0.03 * hasard(i * 9 + k, yy * 50), h = 0.2 + 0.07 * hasard(k, i + yy * 40); if (hasard(k + 3, i * 5 + yy * 30) > 0.12) d.boite(0.2, h, e, ['#c8402c', '#3a6a9a', '#e8d8b0', '#5a8a5a', '#d8983a', '#7a5a8a', '#f2ece0'][Math.floor(hasard(i + k * 3, yy * 70) * 6.99)], { x: x - 0.02, y: YE + yy + h / 2, z: z + e / 2, trait: false }); z += e + 0.006; }
        else for (let k = 0; k < 3; k++) if (hasard(i + k, yy * 60 + 2) > 0.3) for (const s of [-1, 1]) d.boite(0.22, 0.07, 0.085, ['#f4f2ea', '#c8402c', '#3a6a9a'][(i + k) % 3], { x: x - 0.02, y: YE + yy + 0.035, z: z + 0.06 + k * 0.25 + s * 0.052, trait: false });
      }
      monde.mur(x, za + 0.1, x, zb - 0.1, 0.6);
    };
    etagere(11.7, 20.3, 'livres'); etagere(1.8, 4.6, 'chaussons'); etagere(7.4, 8.7, 'chaussons');
    for (const [z, c] of [[12.4, '#e8a0b4'], [14.9, '#f2c443'], [17.9, '#e8e4f0'], [2.4, '#f2c443']]) d.cylindre(0.1, 0.075, 0.15, 10, '#b8633c', { x: CLASSE[1] - 0.25, y: YE + 0.855, z }).ovale(0.14, '#6f9a54', { x: CLASSE[1] - 0.25, y: YE + 1.0, z, sy: 0.7, nuance: 0.1 }, 8).boule(0.045, c, { x: CLASSE[1] - 0.3, y: YE + 1.09, z: z - 0.05, trait: false }, 1).boule(0.045, c, { x: CLASSE[1] - 0.22, y: YE + 1.1, z: z + 0.06, trait: false }, 1);
    d.cylindre(0.22, 0.22, 0.14, 14, '#7a98a8', { x: CLASSE[1] - 0.25, y: YE + 0.85, z: 16.4 }).boule(0.05, '#e8702a', { x: CLASSE[1] - 0.3, y: YE + 0.93, z: 16.38, trait: false }, 1);   // (le bocal du poisson rouge)
    poser(d.fin(), 0, 0, { y: 0, dedans: DED_E, recoit: false });
    lumieres.push({ x: T.x, y: YE + 2.6, z: 15.5, halo: 0.7, sol: YE + 0.02, r: 5, c: '#fff0cc' }, { x: -58.5, y: YE + 2.6, z: 5.5, halo: 0.6, sol: YE + 0.02, r: 4, c: '#fff0cc' });
    { const b = atelier(); for (const [x, z] of [[-61.4, 13.6], [-57, 13.6], [-61.4, 17.6], [-57, 17.6], [-59.2, 5.9]]) b.boite(1.3, 0.07, 0.22, '#f8f6ee', { x, y: H1 - 0.18, z, sorte: 'lampe' }); poser(b.fin(), 0, 0, { y: 0, dedans: DED_E }); }
    // ---- ce qui change quand la petite est revenue : les deux phrases du tableau
    ABSENTE.bureau = { x: BUREAU.x, y: YE + 0.385, z: BUREAU.z - 0.52 };
    // (la craie du tableau : son texte change quand elle est là, on redessine les étiquettes)
    ABSENTE.ardoise = { texte: secretTrouve('absente') ? '全員出席' : '本日の欠席　一名', x: T.x + 1.95, y: T.y + 0.2, z: T.z - 0.066, ry: PI, l: 1.15, h: 0.24, fond: null, encre: '#cfcdc2', lumineux: true };   // (la craie, claire : lisible aussi la nuit)
    etiquettes.push(ABSENTE.ardoise);
    // le couloir vitré entre l'école et le gymnase
    { const l = [x0 + 2, x1 - 0.35, GYM[3], z0], b = morceau(cx, cz, 60), c = (l[2] + l[3]) / 2, F = faceDe(l, 'e'), LB = '#eef0ec'; b.boite(l[1] - l[0], 3.3, l[3] - l[2], LB, { x: (l[0] + l[1]) / 2, y: 1.65, z: c, nuance: 0.02 }).boite(l[1] - l[0] + 0.5, 0.22, l[3] - l[2] - 0.02, BETON2, { x: (l[0] + l[1]) / 2 + 0.05, y: 3.4, z: c }); for (const u of [-1.5, 0, 1.5]) fenetre({ P, doux: DX }, b, F, u, 1.6, 1.25, 2.3, { c: BLANC, vitre: '#9cc0cc', n: 2 }); monde.mur(l[1], l[2], l[1], l[3], 0.3); monde.bloc(l[0], l[1], l[2], l[3], 0, 3.5); }
  }

  // ================================================================ LE GYMNASE : la fête du sport, le cercle de l'Awa Odori, la mariée sur l'estrade
  const DED_G = DX ? [-78, 12, -56, 20] : [GYM[0] - 2, GYM[1] + 15, GYM[2] - 3, GYM[3] + 9], PANIER = { x: -51.8, z: -29.6, y: YE + 2.55 }, ROND = { x: -57.6, z: -24.6, r: 2.5 };
  {
    const [x0, x1, z0, z1] = GYM, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = morceau(cx, cz, 60), H = 5.6, e = 0.3, zp = (PORTE_G[0] + PORTE_G[1]) / 2, lp = PORTE_G[1] - PORTE_G[0], CG = '#e6e2d6', CG2 = '#ddd8ca';
    const E = faceDe(GYM, 'e'), N = faceDe(GYM, 'n'), S = faceDe(GYM, 's'), O = faceDe(GYM, 'o');
    const boite = (xa, xb, za, zb, ya, yb, c = CG) => a.boite(xb - xa, yb - ya, zb - za, c, { x: (xa + xb) / 2, y: (ya + yb) / 2, z: (za + zb) / 2, nuance: 0.025 });
    boite(x0, x1, z0, z0 + e, 0, H); boite(x0, x1, z1 - e, z1, 0, H); boite(x0, x0 + e, z0 + e, z1 - e, 0, H);
    boite(x1 - e, x1, z0 + e, PORTE_G[0], 0, H); boite(x1 - e, x1, PORTE_G[1], z1 - e, 0, H); boite(x1 - e, x1, PORTE_G[0], PORTE_G[1], YE + 2.7, H);
    a.boite(x1 - x0 + 0.1, 0.5, z1 - z0 + 0.1, BETON_F, { x: cx, y: 0.06, z: cz, nuance: 0.04 });
    toitPans({ a, THREE, P, doux: DX }, [x0, x1, z0, z1], H, 2.3, { axe: 'x', deb: 0.7, debP: 0.5, c: '#5f8f96', c2: '#57858c', bord: '#3f666c', pignon: CG2, onde: 0.6 });
    for (const F of [E, N, S]) for (let i = 0; i < 4; i++) { const u = -F.l / 2 + ((i + 0.5) * F.l) / 4; fenetre({ P, doux: DX }, a, F, u, 4.35, 3.1, 1.3, { c: VERT_F, vitre: '#9cc0cc', e: 0.01, n: 4 }); }
    for (const F of [E, N, S, O]) for (let i = 0; i <= 4; i++) { const u = -F.l / 2 + (i * F.l) / 4, b = i === 0 ? 0.2 : i === 4 ? -0.2 : 0; if (DX && F === E && F(u + b, 1, 0).z > PORTE_G[0] - 0.3 && F(u + b, 1, 0).z < PORTE_G[1] + 0.3) continue; /* (doux : pas de pilier au milieu de la porte) */ a.boite(0.4, H - 0.2, 0.18, CG2, F(u + b, H / 2, 0.08)); }
    // la porte : ses deux vantaux coulissés, son auvent, ses trois marches ; la banderole
    for (const s of [-1, 1]) a.boite(0.07, 2.6, lp / 2, VERT_F, { x: x1 + 0.12, y: YE + 1.3, z: zp + s * (lp * 0.75 + 0.06) }).boite(0.03, 1.0, lp / 2 - 0.4, '#c6dde2', { x: x1 + 0.162, y: YE + 1.75, z: zp + s * (lp * 0.75 + 0.06), trait: false });
    a.boite(1.5, 0.14, lp + 3.4, BETON2, { x: x1 + 0.75, y: YE + 2.95, z: zp }).boite(0.12, 0.12, lp * 2 + 0.3, FONTE, { x: x1 + 0.1, y: YE + 2.66, z: zp });
    a.boite(1.3, YE, lp + 1.0, BETON2, { x: x1 + 0.65, y: YE / 2 - 0.005, z: zp, nuance: 0.03 }); for (let i = 0; i < 2; i++) a.boite(0.36, YE - 0.15 * (i + 1), lp + 1.0, BETON, { x: x1 + 1.48 + i * 0.36, y: (YE - 0.15 * (i + 1)) / 2, z: zp, nuance: 0.03 });
    monde.surface(x1 - 0.5, x1 + 1.3, PORTE_G[0] - 0.5, PORTE_G[1] + 0.5, YE, { sol: 'pierre' }); monde.rampe(x1 + 1.28, x1 + 2.28, PORTE_G[0] - 0.5, PORTE_G[1] + 0.5, 'x', YE, 0, { sol: 'pierre' });
    { const L = 5.4, b = morceau(cx, cz, 60); b.boite(0.05, 0.8, L, '#fbf6ea', { x: x1 + 0.28, y: YE + 4.05 - 0.45, z: zp }); ecrire('かかしの大運動会', x1 + 0.31, YE + 3.6, zp, PI / 2, L - 0.4, 0.6, { fond: null, encre: '#c8302c' }); }
    // ce qui arrête, dehors et dedans ; la caméra
    const XG = x1 + 0.05, X0 = SALLE_G[0], X1 = SALLE_G[1], Z0 = SALLE_G[2], Z1 = SALLE_G[3];
    monde.mur(XG, z0, XG, PORTE_G[0] - 0.1, 0.3); monde.mur(XG, PORTE_G[1] + 0.1, XG, z1, 0.3); monde.mur(x0, z0, x1, z0, 0.3); monde.mur(x0, z1, x1, z1, 0.3);
    monde.surface(X0, X1 + 0.35, Z0, Z1, YE, { sol: 'bois' });
    for (const [ax, az, bx, bz] of [[X0, Z0, X1, Z0], [X0, Z1, X1, Z1], [X0, Z0, X0, Z1], [X1, Z0, X1, PORTE_G[0] - 0.1], [X1, PORTE_G[1] + 0.1, X1, Z1]]) monde.mur(ax, az, bx, bz, 0.24);
    for (const [xa, xb, za, zb] of [[x0, x1, z0 - 0.05, z0 + e + 0.02], [x0, x1, z1 - e - 0.02, z1 + 0.05], [x0 - 0.05, x0 + e + 0.02, z0, z1], [x1 - e - 0.02, x1 + 0.02, z0, PORTE_G[0]], [x1 - e - 0.02, x1 + 0.02, PORTE_G[1], z1]]) monde.bloc(xa, xb, za, zb, 0, H);
    monde.toit(x0 - 0.7, x1 + 0.7, z0 - 0.8, z1 + 0.8, H - 0.1, H + 2.6);

    // ---- dedans : le parquet rouge-brun et ses lignes, les murs blancs, les fermes du toit, les lampions en guirlandes
    const d = atelier(), b = atelier(), xm = (X0 + X1) / 2, zm = (Z0 + Z1) / 2;
    for (let i = 0; i < 40; i++) d.boite(X1 - X0, 0.05, (Z1 - Z0) / 40 - 0.006, i % 2 ? GYM_SOL : GYM_SOL2, { x: xm, y: YE - 0.025, z: Z0 + ((i + 0.5) * (Z1 - Z0)) / 40, nuance: 0.04, trait: false });
    d.boite(0.32, 0.05, lp, GYM_SOL2, { x: X1 + 0.15, y: YE - 0.027, z: zp, trait: false });
    const ligne = (xa, za, xb, zb, c) => d.boite(Math.max(0.06, xb - xa), 0.012, Math.max(0.06, zb - za), c, { x: (xa + xb) / 2, y: YE + 0.007, z: (za + zb) / 2, trait: false });
    for (const [xa, za, xb, zb] of [[X0 + 4.6, Z0 + 1.4, X1 - 1.2, Z0 + 1.4], [X0 + 4.6, Z1 - 1.0, X1 - 1.2, Z1 - 1.0], [X0 + 4.6, Z0 + 1.4, X0 + 4.6, Z1 - 1.0], [X1 - 1.26, Z0 + 1.4, X1 - 1.26, Z1 - 1.0]]) ligne(xa, za, xb, zb, '#f4f1e6');
    const pl = (l, h, p) => d.boite(l, 5.0, p, '#f0ece0', { x: h[0], y: YE + 2.5, z: h[1], trait: false });
    pl(X1 - X0, [xm, Z0 + 0.012], 0.02); pl(X1 - X0, [xm, Z1 - 0.012], 0.02); pl(0.02, [X0 + 0.012, zm], Z1 - Z0); d.boite(0.02, 5, PORTE_G[0] - Z0, '#f0ece0', { x: X1 - 0.012, y: YE + 2.5, z: (Z0 + PORTE_G[0]) / 2, trait: false }).boite(0.02, 5, Z1 - PORTE_G[1], '#f0ece0', { x: X1 - 0.012, y: YE + 2.5, z: (Z1 + PORTE_G[1]) / 2, trait: false }).boite(0.02, 5 - 2.7, lp, '#f0ece0', { x: X1 - 0.012, y: YE + 2.7 + 1.15, z: zp, trait: false });
    for (const [z, s] of [[Z0, 1], [Z1, -1]]) { d.boite(X1 - X0, 1.5, 0.03, '#c9a06a', { x: xm, y: YE + 0.75, z: z + s * 0.035, trait: false, nuance: 0.05 }); for (let i = 0; i < 4; i++) { const x = X0 + ((i + 0.5) * (X1 - X0)) / 4; vitreJour(3.1, 1.3, 0.03, { x, y: 4.35, z: z + s * 0.03 }); for (const u of [-1, 1]) d.boite(0.1, 1.5, 0.08, VERT_F, { x: x + u * 1.6, y: 4.35, z: z + s * 0.05 }).boite(3.1, 0.1, 0.08, VERT_F, { x, y: 4.35 + u * 0.7, z: z + s * 0.05 }); for (const u of [-0.78, 0, 0.78]) d.boite(0.06, 1.3, 0.05, VERT_F, { x: x + u, y: 4.35, z: z + s * 0.055, trait: false }); } }
    d.boite(0.03, 1.5, PORTE_G[0] - Z0 - 0.02, '#c9a06a', { x: X1 - 0.035, y: YE + 0.75, z: (Z0 + PORTE_G[0]) / 2, trait: false, nuance: 0.05 }).boite(0.03, 1.5, Z1 - PORTE_G[1] - 0.02, '#c9a06a', { x: X1 - 0.035, y: YE + 0.75, z: (Z1 + PORTE_G[1]) / 2, trait: false, nuance: 0.05 });
    // (le dessous du toit : deux pans clairs, sous les fermes de bois)
    const pente = 2.3 / ((z1 - z0) / 2), sousToit = (z) => H + 2.3 - Math.abs(z - cz) * pente - 0.06;
    for (const s of [-1, 1]) { const lg = (Z1 - Z0) / 2 / Math.cos(Math.atan(pente)); d.boite(X1 - X0, 0.03, lg, '#e2d6bc', { x: xm, y: (sousToit(cz) + sousToit(Z1)) / 2, z: cz + (s * (Z1 - Z0)) / 4, rx: s * Math.atan(pente), trait: false, nuance: 0.03 }); }
    for (let i = 0; i < 5; i++) {
      const x = X0 + 1.6 + (i * (X1 - X0 - 3.2)) / 4;
      d.boite(0.16, 0.2, Z1 - Z0 - 0.04, BOIS, { x, y: H - 0.2, z: zm });
      for (const s of [-1, 1]) { d.baton([x, H - 0.25, zm + s * (Z1 - Z0 - 0.3) / 2], [x, sousToit(cz) - 0.12, zm], 0.08, BOIS, 4); for (const f of [0.33, 0.66]) { const z = zm + s * f * ((Z1 - Z0) / 2); d.baton([x, H - 0.2, z], [x, sousToit(z) - 0.06, z], 0.05, BOIS, 4); } }
      d.baton([x, H - 0.2, zm], [x, sousToit(cz) - 0.1, zm], 0.06, BOIS, 4);
    }
    const guirlande = (A, B, n) => {
      const P0 = [], f = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - 0.55 * (1 - (2 * t - 1) ** 2), A[2] + (B[2] - A[2]) * t];
      for (let i = 0; i <= 8; i++) P0.push(f(i / 8));
      b.tube(P0, 0.012, '#3a3430', { pas: 16, cotes: 4, trait: false });
      for (let i = 0; i < n; i++) { const q = f((i + 0.5) / n); b.cylindre(0.1, 0.1, 0.03, 8, '#2a2226', { x: q[0], y: q[1] - 0.05, z: q[2], trait: false }).ovale(0.19, i % 2 ? '#f6f0e2' : '#e0402e', { x: q[0], y: q[1] - 0.24, z: q[2], sy: 1.15, sorte: 'lumiere' }, 10).cylindre(0.09, 0.09, 0.03, 8, '#2a2226', { x: q[0], y: q[1] - 0.46, z: q[2], trait: false }); }
    };
    for (const [xa, xb] of [[X0 + 4.5, X1 - 0.3]]) for (const z of [Z0 + 3.4, zm - 3.0, zm + 2.0, Z1 - 3.4]) guirlande([xa, H - 0.3, z], [xb, H - 0.3, z], 7);
    // les fanions, d'un mur à l'autre
    for (const x of [X0 + 7.5, X1 - 4.6]) { b.baton([x, H - 0.4, Z0 + 0.1], [x, H - 0.4, Z1 - 0.1], 0.01, '#3a3430', 4, { trait: false }); for (let z = Z0 + 0.5, i = 0; z < Z1 - 0.3; z += 0.62, i++) b.boite(0.01, 0.3, 0.4, ['#e0402e', '#f2c443', '#3a7ac0', '#f6f3ea', '#4f9a5a'][i % 5], { x, y: H - 0.57, z, trait: false }); }
    // ---- l'estrade (à l'ouest) : le rideau rouge, le paravent d'or, les mariés, leurs témoins
    const XS = X0 + 3.4, ZS0 = Z0 + 3.2, ZS1 = Z1 - 3.2, YS = YE + 0.85;
    d.boite(XS - X0, 0.85, ZS1 - ZS0, '#b98a54', { x: (X0 + XS) / 2, y: YE + 0.425, z: (ZS0 + ZS1) / 2, nuance: 0.05 }).boite(XS - X0 + 0.08, 0.06, ZS1 - ZS0 + 0.1, PLANCHER, { x: (X0 + XS) / 2 + 0.03, y: YS + 0.0, z: (ZS0 + ZS1) / 2 });
    const YSs = YS + 0.03;
    for (const [z, l] of [[ZS0 - 0.6, 1.6], [ZS1 + 0.6, 1.6]]) for (let i = 0; i < 7; i++) d.cylindre(0.13, 0.15, 3.7, 8, i % 2 ? '#a82c30' : '#b83a3c', { x: XS - 0.35 + (i % 2) * 0.06, y: YS + 1.75, z: z - l / 2 + (i * l) / 6, nuance: 0.04 });
    d.boite(0.3, 0.7, ZS1 - ZS0 + 2.8, '#a82c30', { x: XS - 0.32, y: YS + 3.5, z: (ZS0 + ZS1) / 2 }); for (let i = 0; i < 26; i++) d.boite(0.05, 0.14, 0.3, '#e2b84a', { x: XS - 0.15, y: YS + 3.1, z: ZS0 - 1.2 + i * ((ZS1 - ZS0 + 2.4) / 25), trait: false });
    for (let i = 0; i < 6; i++) d.boite(0.05, 1.7, 0.95, i % 2 ? '#e2b84a' : '#d8aa3c', { x: X0 + 0.75 + (i % 2) * 0.14, y: YSs + 0.85, z: zm - 2.3 + i * 0.92, ry: i % 2 ? 0.16 : -0.16 });
    d.boite(1.1, 0.04, 4.6, '#c8302c', { x: X0 + 1.75, y: YSs + 0.02, z: zm, trait: false });
    const scene = (z, c, T, x = X0 + 1.8) => poupeeEn(x, YSs + 0.04, z, PI / 2, { ...T, ...c }, 0, d);
    for (const s of [-1, 1]) d.boite(0.6, 0.16, 0.66, '#7a3a6a', { x: X0 + 1.75, y: YSs + 0.12, z: zm + s * 0.5 });
    poupeeEn(X0 + 1.75, YSs + 0.2, zm + 0.5, PI / 2 - 0.12, { ...tenues.mariee, assis: 'terre' }, 0, d); poupeeEn(X0 + 1.75, YSs + 0.2, zm - 0.5, PI / 2 + 0.12, { ...tenues.marie, assis: 'terre' }, 0, d);
    scene(zm - 2.0, {}, tenues.yukataGris); scene(zm + 2.0, {}, tenues.kimonoNoir); scene(zm + 3.0, { bras: ['haut', 'haut'] }, tenues.enfantRouge);
    for (const s of [-1, 1]) d.cylindre(0.12, 0.14, 0.5, 10, '#f2c443', { x: X0 + 2.4, y: YSs + 0.25, z: zm + s * 1.25 }).houppe(0.3, '#4f8a4a', { x: X0 + 2.4, y: YSs + 0.75, z: zm + s * 1.25 }, 1);
    ecrire('寿', X0 + 0.7, YSs + 2.3, zm, PI / 2, 0.8, 0.8, { fond: '#c8302c', encre: '#f2d27a' });
    monde.bloc(X0, XS, ZS0, ZS1, 0, YS); monde.mur(XS - 0.1, Z0, XS - 0.1, Z1, 0.42);
    // (de chaque côté de l'estrade, la cloison et la porte de la coulisse)
    for (const [za, zb, s] of [[Z0, ZS0 + 0.25, 1], [ZS1 - 0.25, Z1, -1]]) {
      const x = XS - 0.62, ya = YE - 0.02, g = new THREE.BufferGeometry(), hA = sousToit(za) - 0.05, hB = sousToit(zb) - 0.05;
      g.setAttribute('position', new THREE.Float32BufferAttribute([x, ya, za, x, hB, zb, x, ya, zb, x, ya, za, x, hA, za, x, hB, zb], 3));
      const zP = s > 0 ? za + 0.95 : zb - 0.95;
      d.piece(g, '#ece6d6', { trait: false }).boite(0.03, 1.5, zb - za, '#c9a06a', { x: x + 0.02, y: YE + 0.75, z: (za + zb) / 2, trait: false, nuance: 0.05 });
      d.boite(0.06, 2.1, 0.95, VERT_F, { x: x + 0.05, y: YE + 1.05, z: zP }).boite(0.03, 0.6, 0.5, '#d4eaf0', { x: x + 0.085, y: YE + 1.6, z: zP, trait: false }).boule(0.045, '#d8d4c8', { x: x + 0.11, y: YE + 1.0, z: zP - s * 0.36 }, 1);
      monde.bloc(X0, x, Math.min(za, zb), Math.max(za, zb), 0, H);
    }
    // ---- au milieu, le cercle de l'Awa Odori (« かかし連 ») : dix danseurs, les bras levés, autour d'un tambour
    for (let i = 0; i < 10; i++) {
      const u = (i / 10) * 2 * PI + 0.2, x = ROND.x + Math.sin(u) * ROND.r, z = ROND.z + Math.cos(u) * ROND.r * 0.94, T = tenues[`danse${i % 5}`];
      poupeeEn(x, YE, z, u + PI / 2 + 0.25, { ...T, bras: i % 2 ? ['haut', 'coucou'] : ['coucou', 'haut'], pas: true, penche: 0.12, tete: [-0.1, 0.25, (i % 2 ? 1 : -1) * 0.12] }, 0.42, d);
    }
    d.cylindre(0.42, 0.42, 0.85, 16, '#8a3a2a', { x: ROND.x, y: YE + 0.95, z: ROND.z, rz: PI / 2 }); for (const s of [-1, 1]) d.cylindre(0.43, 0.43, 0.06, 16, '#f2e6cc', { x: ROND.x + s * 0.42, y: YE + 0.95, z: ROND.z, rz: PI / 2 }).boite(0.1, 0.55, 0.7, BOIS_F, { x: ROND.x + s * 0.25, y: YE + 0.28, z: ROND.z }); monde.cercle(ROND.x, ROND.z, 0.8);
    // ---- le long du mur du sud : le tir à la corde (綱引き), trois contre trois
    const zc = Z1 - 1.75; d.baton([X0 + 5.6, YE + 0.64, zc], [X1 - 2.0, YE + 0.64, zc], 0.035, '#d8b878', 7); const xc = (X0 + 5.6 + X1 - 2) / 2; d.boite(0.05, 0.24, 0.1, '#e0402e', { x: xc, y: YE + 0.55, z: zc }); d.boite(0.06, 0.012, 1.1, '#f4f1e6', { x: xc, y: YE + 0.008, z: zc, trait: false });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) poupeeEn(xc + s * (1.3 + i * 0.95), YE, zc + 0.16, -s * PI / 2, { ...tenues[['sport0', 'sport1'][(s + 1) / 2]], bras: 'tirer', penche: -0.32, pas: true, graine: 0.1 * i + (s + 1) * 0.2, vieux: i === 1, chapeau: { sorte: 'bandeau', c: s > 0 ? '#e0402e' : '#f6f3ea' } }, 0.42, d);
    monde.mur(xc - 3.4, zc + 0.1, xc + 3.4, zc + 0.1, 0.34);
    // ---- le lancer de balles (玉入れ) : le panier au bout de sa perche, les balles par terre, deux lanceurs
    d.cylindre(0.045, 0.05, PANIER.y - YE, 8, '#e8e4d8', { x: PANIER.x, y: (PANIER.y + YE) / 2, z: PANIER.z }).cylindre(0.4, 0.46, 0.1, 14, BOIS_F, { x: PANIER.x, y: YE + 0.05, z: PANIER.z });
    d.piece(new THREE.CylinderGeometry(0.46, 0.28, 0.5, 14, 1, true), '#c8a25a', { x: PANIER.x, y: PANIER.y + 0.25, z: PANIER.z, nuance: 0.12 }).piece(new THREE.CylinderGeometry(0.45, 0.27, 0.5, 14, 1, true), '#9a7438', { x: PANIER.x, y: PANIER.y + 0.25, z: PANIER.z, deformer: (x, y, z) => [-x, y, z], trait: false }).cylindre(0.28, 0.28, 0.03, 14, '#9a7438', { x: PANIER.x, y: PANIER.y + 0.02, z: PANIER.z }).anneau(0.46, 0.028, '#8a6430', { x: PANIER.x, y: PANIER.y + 0.5, z: PANIER.z, rx: PI / 2 });
    monde.cercle(PANIER.x, PANIER.z, 0.72);
    for (let i = 0; i < 14; i++) { const u = hasard(i, 1) * 2 * PI, r = 0.9 + hasard(i, 2) * 1.3; d.boule(0.075, i % 2 ? '#e0402e' : '#f6f3ea', { x: PANIER.x + Math.sin(u) * r, y: YE + 0.07, z: PANIER.z + Math.cos(u) * r }, 1); }
    poupeeEn(PANIER.x - 1.9, YE, PANIER.z - 1.5, 0.9, { ...tenues.enfantRouge, bras: ['haut', 'haut'], tete: [-0.35, 0, 0] }, 0.38, d); poupeeEn(PANIER.x + 1.6, YE, PANIER.z - 1.9, -0.7, { ...tenues.enfantVert, bras: ['coucou', 'haut'], tete: [-0.35, 0, 0] }, 0.38, d);
    // ---- les spectateurs, sur le banc du mur du nord ; l'horloge, le score
    d.boite(5.6, 0.06, 0.4, BOIS, { x: X0 + 8.0, y: YE + 0.36, z: Z0 + 0.6 }); for (let i = 0; i < 4; i++) d.boite(0.07, 0.34, 0.34, BOIS_F, { x: X0 + 5.5 + i * 1.66, y: YE + 0.17, z: Z0 + 0.6 });
    ['manteau', 'papi', 'fleurie', 'ecolierRouge', 'costume', 'mamie'].forEach((c, i) => poupeeEn(X0 + 5.7 + i * 0.92, YE + 0.39, Z0 + 0.62, (hasard(i, 6) - 0.5) * 0.5, { ...tenues[c], assis: true, sol: YE, bras: i % 3 === 0 ? ['tenir', 'tenir'] : undefined }, 0, d)); monde.mur(X0 + 5.5, Z0 + 0.65, X0 + 10.6, Z0 + 0.65, 0.62);
    d.cylindre(0.42, 0.42, 0.06, 20, '#f6f3ea', { x: X1 - 0.06, y: 4.5, z: Z1 - 2.3, rz: PI / 2 }).boite(0.02, 0.24, 0.03, FONTE, { x: X1 - 0.1, y: 4.6, z: Z1 - 2.3, trait: false }).boite(0.02, 0.03, 0.2, FONTE, { x: X1 - 0.1, y: 4.5, z: Z1 - 2.4, trait: false });
    poser(d.fin(), 0, 0, { y: 0, dedans: DED_G, recoit: false }); poser(b.fin(), 0, 0, { y: 0, dedans: DED_G, recoit: false });
    lumieres.push({ x: ROND.x, y: YE + 4, z: ROND.z, halo: 0.9, sol: YE + 0.02, r: 7, c: '#ffd9a0' }, { x: PANIER.x - 1.5, y: YE + 4, z: PANIER.z + 3, halo: 0.8, sol: YE + 0.02, r: 6, c: '#ffd9a0' });
  }

  // ================================================================ LA COUR DE L'ÉCOLE : la clôture, les haies, la balançoire, la course, le mât
  const BALANCOIRE = { x: -45.6, z: -5.4 };
  {
    const zP = [PONT.z - PONT.demi - 0.2, PONT.z + PONT.demi + 0.2], pts = [];
    for (let s = 0; s < RIVIERE[RIVIERE.length - 1][2]; s += 0.6) { const q = surLigne(RIVIERE, s, -(D_COUR - 0.28)); if (q.z > COUR_E.z0 - 0.4 && q.z < COUR_E.z1 + 0.4 && q.x < TERRAIN_ECOLE[1] + 0.5) pts.push([q.x, q.z]); }
    const coupe = (z0, z1) => { const L = pts.filter((p) => p[1] >= z0 && p[1] <= z1), R = []; let d = 99; for (let i = 0; i < L.length; i++) { if (i) d += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (d > 4 || i === L.length - 1) { R.push(L[i]); d = 0; } } return R; };
    const nord = coupe(-99, zP[0]), sud = coupe(zP[1], 99);
    glissiere([...nord, [PONT.x0 - 0.15, zP[0]]]); glissiere([[PONT.x0 - 0.15, zP[1]], ...sud]);
    // au nord et au sud, un muret ; à l'ouest, la haie
    murPierre([[GYM[1], COUR_E.z0 - 0.3], [nord[0][0], COUR_E.z0 - 0.3]], 0.7);
    murPierre([[COUR_E.x0 - 0.4, COUR_E.z1 + 0.3], [sud[sud.length - 1][0] + 0.2, COUR_E.z1 + 0.3]], 0.7);
    for (let z = ECOLE[3] + 0.7; z < COUR_E.z1; z += 0.85) morceau(-55, z).houppe(0.62, z % 1.7 > 0.85 ? '#5f9048' : '#548541', { x: COUR_E.x0 - 0.55, y: 0.45, z, sorte: 'persistant', sy: 1.05 }, 1);
    monde.mur(COUR_E.x0 - 0.5, ECOLE[3], COUR_E.x0 - 0.5, COUR_E.z1 + 0.2, 0.75);
    // la balançoire : un portique de tubes, deux sièges ; le bac à sable ; les barres fixes
    const a = morceau(BALANCOIRE.x, BALANCOIRE.z), { x, z } = BALANCOIRE, TB = '#e0803a';
    for (const s of [-1, 1]) for (const t of [-1, 1]) a.baton([x + s * 1.75, 0, z + t * 0.8], [x + s * 1.6, 2.3, z], 0.045, TB, 7);
    a.baton([x - 1.7, 2.3, z], [x + 1.7, 2.3, z], 0.05, TB, 8);
    for (const u of [-0.75, 0.75]) { a.boite(0.5, 0.05, 0.22, BOIS, { x: x + u, y: 0.46, z }); for (const s of [-1, 1]) a.baton([x + u + s * 0.22, 0.47, z], [x + u + s * 0.2, 2.28, z], 0.012, FER, 4, { trait: false }); monde.mur(x + u - 0.2, z, x + u + 0.2, z, 0.38); }
    for (const s of [-1, 1]) monde.mur(x + s * 1.7, z - 0.8, x + s * 1.7, z + 0.8, 0.32);
    a.boite(3.4, 0.22, 0.18, BETON2, { x: -50.2, y: 0.08, z: -7.4 }).boite(3.4, 0.22, 0.18, BETON2, { x: -50.2, y: 0.08, z: -4.6 }).boite(0.18, 0.2, 2.62, BETON2, { x: -51.81, y: 0.08, z: -6 }).boite(0.18, 0.2, 2.62, BETON2, { x: -48.59, y: 0.08, z: -6 }).boite(3.2, 0.08, 2.7, '#e8d8ac', { x: -50.2, y: 0.07, z: -6, trait: false, nuance: 0.06 });
    poupeeEn(-50.8, 0.11, -6.3, 0.7, { ...tenues.enfantJaune, assis: 'terre', bras: ['devant', 'haut'] }, 0.5); a.cone(0.35, 0.3, 10, '#dcc890', { x: -49.8, y: 0.22, z: -5.6 }).cylindre(0.1, 0.07, 0.16, 8, '#e0453a', { x: -49.4, y: 0.19, z: -6.4 });
    monde.cercle(-49.8, -5.6, 0.55);
    // la course (徒競走) : les couloirs à la craie, trois coureurs, le ruban d'arrivée, le starter
    const b = morceau(-38, 16);
    for (let i = 0; i <= 3; i++) b.boite(0.08, 0.02, 13, '#fbf8f0', { x: -44.2 + i * 1.5, y: 0.036, z: 17, trait: false }); for (const q of [10.5, 23.5]) b.boite(4.58, 0.02, 0.08, '#fbf8f0', { x: -41.95, y: 0.038, z: q, trait: false });
    [['sport0', 12.6, 0.72], ['sport1', 14.4, 0.72], ['enfantVert', 11.6, 1]].forEach(([c, zz, t], i) => poupeeEn(-43.45 + i * 1.5, 0, zz, PI + (i - 1) * 0.05, { ...tenues[c], taille: (tenues[c].taille ?? 1) * t, pas: true, penche: 0.22, bras: [['tenir', 'bas'], ['haut', 'haut'], ['bas', 'tenir']][i], bouche: 'ronde' }, 0.4));
    for (const s of [-1, 1]) { poupeeEn(-41.95 + s * 2.75, 0, 10.5, s > 0 ? -PI / 2 : PI / 2, { ...(s > 0 ? tenues.maitresse : tenues.costume), bras: s > 0 ? ['bas', [[0.3, 0.64, 0.12], [0.16, 0.74, 0.36]]] : [[[0.3, 0.64, 0.12], [0.16, 0.74, 0.36]], 'bas'] }, 0.42); }
    b.tube([[-44.4, 0.76, 10.5], [-41.95, 0.68, 10.5], [-39.5, 0.76, 10.5]], 0.018, '#e0402e', { pas: 10, cotes: 4 }); monde.mur(-44.4, 10.5, -39.5, 10.5, 0.26);
    poupeeEn(-45.4, 0, 22.6, 2.6, { ...tenues.maitre, bras: ['haut', 'bas'], bouche: 'ronde' }, 0.42);
    // les grosses balles du jeu 大玉転がし, la rouge et la blanche, et ceux qui les poussent
    for (const [zz, c, qui, pas] of [[-9.9, '#d8402e', ['sport1', 'enfantRouge'], 0], [-12.2, '#f6f2e8', ['sport0', 'enfantVert'], 0.9]]) {
      const xx = -41.9 - pas, g = morceau(xx, zz);
      g.piece(new THREE.SphereGeometry(0.68, 20, 12).rotateZ(PI / 2), c, { x: xx, y: 0.68, z: zz, teinte: (X, Y, Z) => (Math.floor((Math.atan2(Z - zz, Y - 0.68) / PI + 1) * 10 + 0.01) % 5 === 0 ? (pas ? '#d8402e' : '#f6f2e8') : c), nuance: 0.02 });
      monde.cercle(xx, zz, 0.95);
      qui.forEach((t, i) => poupeeEn(xx - 1.04, 0, zz + (i - 0.5) * 0.78, PI / 2 + (i - 0.5) * 0.12, { ...tenues[t], pas: true, penche: 0.3, bras: ['devant', 'devant'], bouche: 'ronde' }, 0.4));
    }
    // les guirlandes de fanions de la fête, du haut du mât : vers l'école, le gymnase et un grand bambou (plus haut que tout ce qui marche)
    { const g = atelier(); g.cylindre(0.045, 0.06, 4.9, 8, '#8fae4a', { x: -36.4, y: 2.4, z: 1.2 }); monde.cercle(-36.4, 1.2, 0.36);
      for (const [B, n] of [[[-54.3, 6.0, 14.6], 13], [[-47.9, 5.1, -15.0], 14], [[-36.4, 4.75, 1.2], 11], [[-36.0, 4.4, 18.6], 18]]) {
        const A = [-48.6, 7.1, 0.6], P0 = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - 1.0 * 4 * t * (1 - t) * 0.55, A[2] + (B[2] - A[2]) * t], ry = Math.atan2(-(B[2] - A[2]), B[0] - A[0]), q = [];
        for (let i = 0; i <= 12; i++) q.push(P0(i / 12)); g.tube(q, 0.01, '#5a5650', { cotes: 3, pas: 14, trait: false });
        for (let i = 0; i < n; i++) { const t = (i + 0.7) / (n + 0.4), [X, Y, Z] = P0(t), c = ['#e0453a', '#3a7ac0', '#f2c443', '#f6f2e8', '#4f9a5a'][i % 5], c2 = ['#f6f2e8', '#f2c443', '#3a7ac0', '#e0453a', '#f6f2e8'][i % 5]; g.boite(0.5, 0.34, 0.014, c, { x: X, y: Y - 0.19, z: Z, ry, trait: false, nuance: 0.02 }).boite(0.18, 0.345, 0.034, c2, { x: X, y: Y - 0.19, z: Z, ry, trait: false, nuance: 0.02 }); }
      }
      poser(g.fin(), 0, 0, { y: 0, trait: false }); }
    // le mât, le rocher et les buissons du jardin de l'entrée (des deux côtés du porche), une jardinière de tissu
    for (const s of [-1, 1]) {
      const zz = PORCHE[s > 0 ? 3 : 2] + s * 3.2, q = morceau(-52, zz);
      q.rocher(-52.4, 0.2, zz, 0.75, '#a5a194', { graine: 3 + s }).rocher(-51.7, 0.1, zz + 1.0, 0.45, '#b4b0a2', { graine: 5 + s });
      q.buisson(-52.9, 0.25, zz - 1.15, 0.6, '#5f9048', { touffu: true }).buisson(-52.2, 0.2, zz + 1.9, 0.5, '#6f9f52', { touffu: true });
      for (let i = 0; i < 8; i++) jonquilles(-52.0 + hasard(i, s) * 0.5, zz - 1.7 + i * 0.2 + (i > 3 ? 2.2 : 0), { y: 0 });
      // (ce qui arrête : chaque rocher, chaque buisson, ses fleurs)
      for (const [x, dz, r] of [[-52.4, 0, 1.12], [-51.75, 1.0, 0.8], [-52.9, -1.15, 0.95], [-52.2, 1.9, 0.85], [-51.75, -1.45, 0.55]]) monde.cercle(x, zz + dz, r);
    }
    poupeeEn(-50.4, 0, 12.1, -1.2, { ...tenues.paysanneBleue, penche: 0.6, porte: 'houe' }, 0.5); monde.cercle(-50.95, 12.42, 0.5);
    { const q = morceau(-49, 2); q.cylindre(0.05, 0.07, 7.4, 8, '#e8e6de', { x: -48.6, y: 3.7, z: 0.6 }).boule(0.1, '#e2b84a', { x: -48.6, y: 7.46, z: 0.6 }, 1).cylindre(0.3, 0.36, 0.3, 10, BETON2, { x: -48.6, y: 0.12, z: 0.6 }); monde.cercle(-48.6, 0.6, 0.6); }
    // le panneau de l'école : 綾野月美 et le premier épouvantail
    { const q = morceau(-33.4, 10.6), R = repere(-34.0, 10.4, 2.5); for (const s of [-1, 1]) q.boite(0.1, 1.9, 0.1, BOIS_F, R(s * 0.95, 0.95, 0)); q.boite(1.9, 1.05, 0.06, BOIS, R(0, 1.35, 0)).boite(2.3, 0.1, 0.5, ROUILLE, R(0, 1.98, 0)); const c = R(0, 1.62, 0.034), c2 = R(0, 1.28, 0.034); ecrire('名頃かかしの里', c.x, c.y, c.z, 2.5, 1.6, 0.3, { fond: '#f4ecd8' }); ecrire('天空の村　標高およそ九〇〇メートル', c2.x, c2.y, c2.z, 2.5, 1.7, 0.2, { fond: '#f4ecd8' }); monde.mur(R(-0.95, 0, 0).x, R(-0.95, 0, 0).z, R(0.95, 0, 0).x, R(0.95, 0, 0).z, 0.3); }
  }

  // ================================================================ LA PLACE : le poteau « かかしの里 », le bus, le socle où l'on plante l'épouvantail qu'on a fabriqué
  const POTEAU = { x: 5.2, z: 1.6 }, BUS = { x: 17.6, z: 3.2, ry: -PI / 2 - 0.12 }, SOCLE = { x: 7.4, z: 5.6, cap: -2.0 }, ROBINET = { x: 20.8, z: -1.5 };
  {
    const a = morceau(POTEAU.x, POTEAU.z), { x, z } = POTEAU, R = repere(x, z, -PI / 2);
    // le grand poteau de bois, son nom de haut en bas, entre les deux assis
    a.boite(0.36, 3.5, 0.3, '#b98a58', R(0, 1.72, 0, { nuance: 0.06 })).boite(0.44, 0.1, 0.38, BOIS_F, R(0, 3.5, 0)).rocher(x + 0.1, 0.08, z + 0.42, 0.34, PIERRE, { graine: 2 }).rocher(x - 0.05, 0.06, z - 0.42, 0.3, PIERRE_F, { graine: 5 });
    { const q = R(0, 1.95, 0.155); ecrire('かかしの里', q.x, q.y, q.z, -PI / 2, 0.3, 2.5, { fond: null, encre: '#f8f0de', vertical: true }); }
    for (const [u, c, T] of [[-1.15, 0.12, tenues.fleurie], [1.15, -0.12, tenues.paysanneOrange]]) {
      const q = R(u, 0, 0.02, { ry: c });
      a.boite(0.5, 0.05, 0.46, BOIS, { ...q, y: 0.4 }).boite(0.5, 0.5, 0.05, BOIS, { ...R(u, 0.72, -0.2, { ry: c }) }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = R(u + sx * 0.2, 0.2, 0.02 + sz * 0.18); a.boite(0.05, 0.4, 0.05, BOIS_F, p); }
      poupeeEn(q.x, 0.425, q.z, q.ry, { ...T, assis: true, sol: 0 }, 0.62);
    }
    monde.mur(x, z - 0.5, x, z + 0.5, 0.48);
    // le petit bus du village, garé ; son chauffeur attend à côté
    const b = morceau(BUS.x, BUS.z), RB = repere(BUS.x, BUS.z, BUS.ry);
    petitBus(b, RB, 0.0); { const q = RB(0, 2.28, 3.09); ecrire('名頃', q.x, q.y, q.z, BUS.ry, 1.3, 0.22, { fond: null, encre: '#ffcf5a' }); const q2 = RB(1.015, 0.92, -0.95); ecrire('みよし市営バス', q2.x, q2.y, q2.z, BUS.ry + PI / 2, 2.3, 0.22, { fond: null, encre: '#f4f2ea' }); }
    { const A = RB(0, 0, -2.2), B = RB(0, 0, 2.2); monde.mur(A.x, A.z, B.x, B.z, 1.28); const c = [RB(-1, 0, -3.05), RB(1, 0, -3.05), RB(-1, 0, 3.05), RB(1, 0, 3.05)]; for (let i = 0; i < 4; i++) monde.cercle(c[i].x, c[i].z, 0.3); monde.mur(c[0].x, c[0].z, c[1].x, c[1].z, 0.26); monde.mur(c[2].x, c[2].z, c[3].x, c[3].z, 0.26); monde.bloc(BUS.x - 3.1, BUS.x + 3.1, BUS.z - 1.0, BUS.z + 1.0, 0, 2.5); }
    // le socle : une planche ronde et son piquet ; on y plante le sien (l'atelier)
    a.cylindre(0.46, 0.52, 0.12, 16, BOIS, { x: SOCLE.x, y: 0.06, z: SOCLE.z }).cylindre(0.48, 0.48, 0.03, 16, BOIS_F, { x: SOCLE.x, y: 0.125, z: SOCLE.z, trait: false }).cylindre(0.025, 0.03, 0.75, 6, BOIS_G, { x: SOCLE.x - Math.sin(SOCLE.cap) * 0.3, y: 0.45, z: SOCLE.z - Math.cos(SOCLE.cap) * 0.3 });
    { const q = repere(SOCLE.x, SOCLE.z, SOCLE.cap)(0.78, 0.5, 0.25); a.boite(0.05, 0.6, 0.05, BOIS_F, { x: q.x, y: 0.3, z: q.z }).boite(0.6, 0.26, 0.04, BOIS, { ordre: 'YXZ', x: q.x, y: 0.62, z: q.z, ry: SOCLE.cap }); ecrire('あなたのかかし', q.x + Math.sin(SOCLE.cap) * 0.025, 0.62, q.z + Math.cos(SOCLE.cap) * 0.025, SOCLE.cap, 0.54, 0.16, { fond: null, encre: '#f6efe0' }); monde.cercle(q.x, q.z, 0.4); }
    monde.cercle(SOCLE.x, SOCLE.z, 0.76);
    // l'évier de pierre et son robinet, le tuyau, deux seaux, contre le mur de l'est
    if (fontaine) {
      // (sculptés, 2026-12-31 : le bac de pierre et sa planche à laver, la borne et son robinet de cuivre, qui goutte)
      const f = fontaine.ici(ROBINET.x + 1.68, 0, ROBINET.z, -PI / 2).poser(a, 'bac', BETON2, '#7d8a5a').poser(a, 'borne', BETON, '#7d8a5a', { z: -0.36, x: -0.1 }).poser(a, 'robinet', '#b8873a', '#e0b868', { z: -0.36, x: -0.1 });
      f.eau(0.50, 0.48, 0.235, 7).ronds(-0.1, 0.50, -0.12, 0.13);
    } else a.boite(0.6, 0.62, 1.1, BETON2, { x: ROBINET.x + 1.75, y: 0.3, z: ROBINET.z, nuance: 0.04 }).boite(0.44, 0.06, 0.9, '#6f9aa4', { x: ROBINET.x + 1.75, y: 0.6, z: ROBINET.z, trait: false }).boite(0.1, 1.1, 0.1, BETON, { x: ROBINET.x + 2.05, y: 0.55, z: ROBINET.z }).cylindre(0.022, 0.022, 0.2, 6, FER, { x: ROBINET.x + 1.94, y: 0.96, z: ROBINET.z, rz: PI / 2 });
    for (const dz of [0.85, 1.25]) a.cylindre(0.17, 0.13, 0.28, 12, dz > 1 ? '#3a7ac0' : '#8f979a', { x: ROBINET.x + 1.8, y: 0.14, z: ROBINET.z + dz });
    murRect(ROBINET.x + 1.75, ROBINET.z + 0.3, 0.32, 1.2);
    // ---- deux habitants de plus : un livreur et son vélo, un enfant qui montre le chemin de l'école
    const V = { x: 2.9, z: -7.2, cap: 2.95 }, RV = repere(V.x, V.z, V.cap), CV = '#3a7a6a';
    for (const u of [-0.56, 0.56]) a.anneau(0.33, 0.022, '#2a2a2c', RV(0, 0.35, u, { ry: PI / 2 })).cylindre(0.03, 0.03, 0.1, 8, FER, RV(0, 0.35, u, { rz: PI / 2 }));
    const bv = (p, q, r = 0.018, c = CV) => { const A = RV(...p), B = RV(...q); a.baton([A.x, A.y, A.z], [B.x, B.y, B.z], r, c, 6); };
    bv([0, 0.35, -0.56], [0, 0.32, -0.02]); bv([0, 0.32, -0.02], [0, 0.78, -0.18]); bv([0, 0.35, -0.56], [0, 0.7, -0.16]); bv([0, 0.32, -0.02], [0, 0.78, 0.38]); bv([0, 0.72, -0.16], [0, 0.82, 0.36]); bv([0, 0.35, 0.56], [0, 0.98, 0.36]); bv([-0.24, 0.98, 0.3], [0.24, 0.98, 0.3], 0.016, FER); a.boite(0.15, 0.05, 0.25, '#2a2a2c', RV(0, 0.82, -0.18)).boite(0.34, 0.24, 0.26, '#c8a25a', RV(0, 0.94, 0.56));
    { const q = RV(0.42, 0, 0.08, { ry: -0.5 }); poupeeEn(q.x, 0, q.z, q.ry, { ...tenues.facteur, bras: ['tenir', 'coucou'] }, 0.42); } { const A = RV(0, 0, -0.7), B = RV(0, 0, 0.7); monde.mur(A.x, A.z, B.x, B.z, 0.34); }
    poupeeEn(1.55, 0, 8.55, -1.75, { ...tenues.ecolierRouge, bras: ['bas', [[0.32, 0.72, 0.12], [0.4, 0.76, 0.4]]] }, 0.38);                        // (il montre le pont)
  }
  // l'épouvantail qu'on a fabriqué : sur son socle
  const groupeMien = new THREE.Group(); groupeMien.position.set(SOCLE.x, 0.145, SOCLE.z);
  const MIEN = { choix: lireCle(CLE_MIEN), mesh: null };
  /** Fabrique (ou refait) l'épouvantail du visiteur : choix [chapeau, habit, visage], de 0 à 2. */
  const faireMien = (choix) => {
    if (MIEN.mesh) { groupeMien.remove(MIEN.mesh); MIEN.mesh.traverse?.((m) => m.geometry?.dispose()); }
    const [ch, hb, vi] = choix, b = atelier();
    poupee(K, b, 0, 0, 0, SOCLE.cap, {
      ...[{ haut: rayures('#4a6a9a', '#e8e4d4', 0.07), bas: '#5a6a8a', tablier: '#8a5a3a' }, { yukata: true, haut: fleurs('#e87a8a', '#f8e0e4', '#f2c443', '#ffffff'), bas: '#e87a8a', obi: '#f2c443' }, { haut: '#3a3e4c', bas: '#3a3e4c', col: '#f6f3ea', echarpe: '#c8402c' }][hb],
      chapeau: [{ sorte: 'paille', c2: '#c8402c' }, { sorte: 'fichu', c: fleurs('#6a9ac0', '#f6f3ea', '#f2c443') }, { sorte: 'casquette', c: '#f2c443', c2: '#3a7ac0' }][ch],
      ...[{ yeux: 'boutons', bouche: 'sourire' }, { yeux: 'fermes', bouche: 'sourire' }, { yeux: 'ronds', bouche: 'ronde' }][vi],
      bras: ['bas', 'coucou'], tete: [0.02, 0.08, 0.06], graine: 0.3, paille: true,
    });
    MIEN.choix = choix; MIEN.mesh = aPart(b, 0, 0, 0); groupeMien.add(MIEN.mesh);
  };
  if (Array.isArray(MIEN.choix) && MIEN.choix.length === 3 && MIEN.choix.every((n) => n >= 0 && n <= 2)) faireMien(MIEN.choix); else MIEN.choix = null;
  animes.push({ objet: groupeMien, maj: () => [] });
  for (const m of voisin) animes.push({ objet: m, maj: () => [] });

  // ================================================================ LA MAISON AUX MURS DE TÔLE BLEUE, sa pile de bois et le goûter devant
  {
    const [x0, x1, z0, z1] = MAISON2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = morceau(cx, cz), H = 4.6, O = faceDe(MAISON2, 'o'), N = faceDe(MAISON2, 'n'), S = faceDe(MAISON2, 's'), E = faceDe(MAISON2, 'e');
    a.boite(x1 - x0, H, z1 - z0, TOLE_B, { x: cx, y: H / 2, z: cz, nuance: 0.03 }).boite(x1 - x0 + 0.12, 0.5, z1 - z0 + 0.12, BETON_F, { x: cx, y: 0.12, z: cz, nuance: 0.04 });
    for (const F of [O, N, S, E]) { for (let u = -F.l / 2 + 0.2; u < F.l / 2; u += 0.4) a.boite(0.2, H - 0.42, 0.03, TOLE_B2, F(u, H / 2 + 0.19, 0.01, { trait: false, nuance: 0.05 })); for (const s of [-1, 1]) a.boite(0.2, H - 0.3, 0.1, BLANC, F(s * (F.l / 2 - 0.06), H / 2 + 0.1, 0.02)); }
    for (const [u, y, l, h] of [[-2.6, 1.5, 2.0, 1.2], [2.9, 1.5, 1.6, 1.0], [-2.6, 3.65, 1.8, 0.9], [2.4, 3.65, 1.8, 0.9]]) fenetre({ P, doux: DX }, a, O, u, y, l, h, { c: '#8a8f94', vitre: P.vitreVille, e: 0.04, n: 2, traverse: false });
    fenetre({ P, doux: DX }, a, N, 0, 2.0, 2.4, 1.1, { c: '#8a8f94', e: 0.04, n: 2 }); fenetre({ P, doux: DX }, a, S, 0, 2.0, 2.4, 1.1, { c: '#8a8f94', e: 0.04, n: 2 });
    a.boite(1.62, 2.1, 0.08, '#c9b48c', O(0.35, 1.3, 0.05)).boite(0.7, 1.5, 0.04, '#e8e4d4', O(-0.05, 1.45, 0.1, { trait: false })).boite(0.7, 1.5, 0.04, '#e8e4d4', O(0.75, 1.45, 0.1, { trait: false })).boite(2.2, 0.1, 1.0, ROUILLE, O(0.35, 2.62, 0.5, { rx: 0.14 })).boite(1.8, 0.2, 0.7, PIERRE, O(0.35, 0.1, 0.4));
    { const q = O(1.5, 1.9, 0.08); a.boite(0.2, 0.34, 0.12, '#c8302c', q); }
    toitPans({ a, THREE, P, doux: DX }, MAISON2, H, 2.2, { axe: 'z', deb: 0.7, debP: 0.6, c: ROUILLE, c2: ROUILLE2, bord: ROUILLE_B, pignon: TOLE_B });
    murRect(cx, cz, (x1 - x0) / 2 + 0.06, (z1 - z0) / 2 + 0.06); monde.mur(x0 - 0.35, cz + 0.35 - 0.8, x0 - 0.35, cz + 0.35 + 0.8, 0.5); monde.bloc(x0, x1, z0, z1, 0, H + 2.2);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) a.cylindre(0.1, 0.1, 0.5, 7, hasard(i, j + 3) > 0.5 ? '#b08a5c' : '#9a7448', { x: x0 - 0.3, y: 0.11 + i * 0.185, z: z1 - 2.75 + j * 0.205 + (i % 2) * 0.1, rz: PI / 2, nuance: 0.08 });
    murRect(x0 - 0.3, z1 - 1.6, 0.26, 1.25);
    // les murets qui ferment la cour (au nord et au sud de la maison)
    murPierre([[COUR2[1] + 0.32, 9.6], [COUR2[1] + 0.32, z0 - 0.15]], 0.5); murPierre([[COUR2[1] + 0.32, z1 + 0.15], [COUR2[1] + 0.32, COUR2[3] + 0.3]], 0.72);
    // le goûter (でこまわし) : une bobine de câble en guise de table, quatre convives sur des rondins, une place pour s'asseoir
    const T = { x: 12.6, z: 18.4 };
    a.cylindre(0.72, 0.72, 0.07, 18, BOIS, { x: T.x, y: 0.62, z: T.z }).cylindre(0.3, 0.3, 0.5, 12, BOIS_F, { x: T.x, y: 0.33, z: T.z }).cylindre(0.62, 0.62, 0.07, 18, BOIS, { x: T.x, y: 0.05, z: T.z });
    a.cylindre(0.26, 0.22, 0.05, 14, '#f0ead8', { x: T.x - 0.1, y: 0.68, z: T.z + 0.05 });
    for (let i = 0; i < 3; i++) { const zz = T.z - 0.06 + i * 0.1; a.baton([T.x - 0.42, 0.74, zz], [T.x + 0.3, 0.74, zz], 0.011, '#d8b878', 4, { trait: false }); for (let j = 0; j < 3; j++) a.boule(0.052, ['#c8a060', '#efe4cc', '#8a7a70'][j], { x: T.x - 0.2 + j * 0.13, y: 0.75, z: zz }, 1); }
    for (const [dx, dz] of [[-0.45, -0.35], [0.45, 0.3], [0.35, -0.45]]) a.cylindre(0.04, 0.03, 0.08, 8, '#8fb0a0', { x: T.x + dx, y: 0.695, z: T.z + dz });
    [[0.2, tenues.vieux], [1.45, tenues.fleurie], [2.75, tenues.papi], [3.95, tenues.enfantJaune]].forEach(([u, t], i) => { const X = T.x + Math.sin(u) * 1.28, Z = T.z + Math.cos(u) * 1.28; a.cylindre(0.22, 0.24, 0.4, 10, '#8a6a48', { x: X, y: 0.2, z: Z }).cylindre(0.19, 0.19, 0.02, 10, '#d8b88a', { x: X, y: 0.405, z: Z, trait: false }); poupeeEn(X, 0.41, Z, u + PI, { ...t, assis: true, sol: 0, bras: i === 1 ? ['devant', 'haut'] : ['devant', 'genoux'] }, 0.5); });
    { const u = 5.2, X = T.x + Math.sin(u) * 1.34, Z = T.z + Math.cos(u) * 1.34; a.cylindre(0.22, 0.24, 0.4, 10, '#8a6a48', { x: X, y: 0.2, z: Z }).cylindre(0.19, 0.19, 0.02, 10, '#d8b88a', { x: X, y: 0.405, z: Z, trait: false }); monde.cercle(X, Z, 0.4); bancs.push({ de: [X - 0.02, Z], a: [X + 0.02, Z], y: 0.41, cap: u + PI, vue: 0.5 }); }
    monde.cercle(T.x, T.z, 1.0);
    // deux vieilles jarres, un arrosoir
    for (const [x, z, r] of [[16.6, 11.1, 0.34], [15.8, 10.9, 0.26]]) { a.cylindre(r * 0.72, r * 0.8, 0.5 * r * 3, 12, '#8a5a3e', { x, y: r * 0.75, z }).cylindre(r, r * 0.72, r * 0.6, 12, '#7a4c34', { x, y: r * 1.7, z }); monde.cercle(x, z, r + 0.28); }
  }

  // ================================================================ LE BORD DE LA ROUTE, au sud : un banc au-dessus de la rivière, le pêcheur ; Bunbuku
  const bBaie = surLigne(ROUTE, (BAIE.s0 + BAIE.s1) / 2 + 2.6, -6.6), MARCHAND_P = surLigne(ROUTE, BAIE.s0 + 3.0, -6.6);
  const MARCHAND = { x: MARCHAND_P.x, z: MARCHAND_P.z, cap: MARCHAND_P.cap + PI / 2 - 0.35 };
  {
    const { x, z, cap } = bBaie, R = repere(x, z, cap - PI / 2), a = morceau(x, z);
    a.boite(2.0, 0.06, 0.44, BOIS, R(0, 0.43, 0)).boite(2.0, 0.34, 0.05, BOIS, R(0, 0.72, -0.24, { rx: -0.12 })); for (const s of [-1, 1]) a.boite(0.08, 0.42, 0.4, FONTE, R(s * 0.8, 0.21, 0)).boite(0.06, 0.5, 0.05, FONTE, R(s * 0.8, 0.62, -0.27, { rx: -0.12 }));
    const A = R(-0.95, 0, -0.04), B = R(0.95, 0, -0.04); monde.mur(A.x, A.z, B.x, B.z, 0.36);
    const d = R(0.6, 0, 0), e = R(-0.55, 0, 0); poupeeEn(e.x, 0.46, e.z, cap - PI / 2, { ...tenues.papi, assis: true, sol: 0, tete: [0.02, 0.25, 0.05] }, 0); bancs.push({ de: [d.x - 0.02, d.z], a: [d.x + 0.02, d.z], y: 0.46, cap: cap - PI / 2, vue: 0.4 });
    // le pêcheur, assis sur le muret au bout de la baie, sa ligne vers l'eau
    const q = surLigne(ROUTE, BAIE.s1 - 1.6, -(BAIE.large - 0.75)), RP = repere(q.x, q.z, q.cap - PI / 2); a.cylindre(0.24, 0.26, 0.42, 10, '#8a6a48', RP(0, 0.21, 0)); poupeeEn(q.x, 0.43, q.z, q.cap - PI / 2, { ...tenues.pecheur, assis: true, sol: 0, porte: 'canneAPeche', fil: -2.4 }, DX ? 0.56 : 0.5);
    { const s = RP(0.62, 0.14, 0.1); a.cylindre(0.16, 0.13, 0.28, 12, '#3a7ac0', s); monde.cercle(s.x, s.z, 0.42); }
    // l'écriteau du barrage
    const t = surLigne(ROUTE, BAIE.s1 - 4.6, -(BAIE.large - 0.4)), RT = repere(t.x, t.z, t.cap + PI / 2); for (const s of [-1, 1]) a.boite(0.07, 1.15, 0.07, BOIS_F, RT(s * 0.55, 0.57, 0)); a.boite(1.4, 0.62, 0.05, BOIS, RT(0, 0.98, 0.02, { rx: -0.2 })); { const p = RT(0, 1.0, 0.055); etiquettes.push({ texte: '名頃ダム', sous: 'DAM', x: p.x, y: p.y, z: p.z, ry: t.cap + PI / 2, l: 1.25, h: 0.48, fond: '#f4ecd8', encre: '#2f4a5a', incline: -0.2 }); }
    { const A2 = RT(-0.6, 0, 0), B2 = RT(0.6, 0, 0); monde.mur(A2.x, A2.z, B2.x, B2.z, 0.3); }
  }
  if (DX) monde.cercle(13.75, 43.5, 0.24); // (la manche de celui qui est assis au bout du banc)
  const DAM_VUE = surLigne(ROUTE, BAIE.s1 - 4.6, -(BAIE.large - 1.5));

  // ================================================================ LES CERISIERS : le long de la rivière, dans la cour, autour des maisons (la saison du lieu : le printemps)
  const ROSES = ['#6f9a4c', '#7aa654', '#668f46'], TRONC_C = ctx.perso?.doux ? '#7a5140' : '#5a4334';
  const cerisier = (x, z, h, o = {}) => {
    const y = o.y ?? terrain(x, z);
    morceau(x, z).arbreTouffu(x, z, h, ROSES, { y, bas: y - 0.4, sorte: 'houppierCerisier', caduc: true, graine: hasard(x, z), tronc: TRONC_C, large: o.large ?? 1.28 });
    ARBRES_SOL.push([x, z, 0.8]);
    if (o.arrete !== false) monde.cercle(x, z, 0.061 * h + 0.2);
  };
  // (dans la cour de l'école ; sur la place ; dans la cour de la vieille maison)
  for (const [x, z, h] of [[-35.6, 18.6, 6.4], [-33.2, 26.6, 6.8], [-30.8, 33.6, 6.2], [-51.8, 25.6, 6.6], [-43.2, -14.2, 6.6], [-42.6, -32.6, 6.0], [-52.6, 33.8, 5.8], [21.4, 7.3, 5.4]]) cerisier(x, z, h, { y: dans(COUR_M, x, z, 0.5) ? YT : 0 });
  // (la vieille maison : au coin de la cour et au bout du chemin, à l'écart du toit, dont leurs branches traversaient l'avant-toit ; 2026-12-24)
  // (doux : deux mètres plus à l'est : la caméra, plus basse, avait son tronc devant elle au panneau du champ)
  cerisier(DX ? 5.1 : 3.3, DX ? -41.0 : -40.2, 5.2, { y: YT, large: 1.02 }); cerisier(23.1, -41.2, 5.6, { large: 1.15 });
  // (doux : le vieux cerisier de l'arrivée, au bord du renfoncement de l'étal ; ses branches passent au-dessus de la route)
  if (DX) {
    cerisier(-10.3, -75.2, 8.6, { y: 0, large: 1.16 });
    // (derrière la rambarde, de loin en loin, ils font de l'ombre à la route)
    { const q = surLigne(ROUTE, enZ(ROUTE, -57.5), -5.4); cerisier(q.x, q.z, 8.2, { large: 1.2, arrete: false }); }
    for (const [z, e, h] of [[-34, -5.6, 8.4], [-20, -5.6, 7.8], [16, -5.4, 7.6]]) { const q = surLigne(ROUTE, enZ(ROUTE, z), e), y = terrain(q.x, q.z); morceau(q.x, q.z).arbreTouffu(q.x, q.z, h, ['#8fbf58', '#7fae50', '#a6cc68'], { y, bas: y - 1, graine: 0.52 + 0.47 * hasard(q.x, q.z), sorte: 'feuillu', large: 1.2 }); ARBRES_SOL.push([q.x, q.z, 0.8]); }
  }
  // (hors des chemins : sur les berges, sur les talus)
  for (const [x, z, h] of [[-19.5, -52, 6.4], [-16.6, -40, 6.8], [-14.8, -28.5, 6.2], [-12.2, -15, 6.6], [-9.8, -4.6, 6.0], [-5.6, 17.2, 6.2], [0.4, 29.6, 6.0], [-1.2, -70.5, 7.0], [1.2, -77.5, 6.6], [24.4, -44, 6.6], [26.2, -30, 6.2], [-42.8, 41.4, 7.2], [-30, 42.6, 6.8], [30.4, 27.2, 7.0], [22.6, 28.8, 6.2], [-20.6, -90.5, 6.4], [40.5, 37.5, 6.6], [-68.6, 26, 7], [27.6, 8.6, 6.4]]) cerisier(x, z, h, { arrete: false });

  // ================================================================ LA FORÊT : les cèdres (sugi) serrés des versants, des feuillus au vert tendre, quelques cerisiers de montagne
  {
    const TENDRES = [['#8fb85a', '#7fae52', '#a2c468'], ['#7fa850', '#94ba5e', '#729c4a'], ['#a8c872', '#8fb85a', '#7fa850']], SUGIS = ['#3f6f48', '#36633f', '#47784c'];
    const libre = (x, z, m) => {
      const r = versLigne(ROUTE, x, z), v = versLigne(RIVIERE, x, z);
      if (r.d < 6.5 + m || v.d < 8.5 + m) return false;
      if (r.c < 0 && r.d < BAIE.large + 2.5 + m && r.s > BAIE.s0 - 2 && r.s < BAIE.s1 + 2) return false;
      if (dans(ETAL, x, z, 2 + m) || dans(ARRET, x, z, 3 + m) || dans(CHAMP, x, z, 3 + m) || dans(COUR_M, x, z, 3.2 + m) || dans(PLACE, x, z, 3 + m) || dans([5, 29, 9, 27], x, z, 2.4 + m)) return false;
      if (dans([-70, -18, -42, 42], x, z, 1 + m) && v.c < 0) return false;
      // (le pont et ses deux bouts ; le talus derrière l'atelier et la maison du chauffeur : rien qui pousse dans un toit)
      if (Math.abs(z - PONT.z) < PONT.demi + 4.2 + m && x > PONT.x0 - 6 && x < PONT.x1 + 8) return false;
      // (devant le barrage, et ce qu'on en voit du bord de la route : dégagé)
      if (x > 10 && x < 88 && v.d < 22 && z > 50) return false;
      return true;
    };
    let i = 0;
    const planter = (x, z, loin) => {
      const y = terrain(x, z), a = morceau(x, z, loin ? 90 : 44), t = hasard(i, 7.7), h = 11 + hasard(i, 8.8) * 8;
      if (t > 0.42) a.sugi(x, z, h, { y, bas: y - 1.2, loin, vert: SUGIS[i % 3], vertFonce: SUGIS[(i + 1) % 3] });
      else if (t > 0.1 || loin) a.arbreTouffu(x, z, 7 + hasard(i, 9.9) * 5, TENDRES[i % 3], { y, bas: y - 1, loin, graine: hasard(i, 3.1), sorte: t > 0.3 ? 'feuillu' : undefined });
      else a.arbreTouffu(x, z, 7.5 + hasard(i, 9.9) * 2, ROSES, { y, bas: y - 1, loin: true, sorte: 'houppierCerisier', tronc: TRONC_C, graine: hasard(i, 3.1) });
    };
    // (près, à moins de 45 m de là où l'on marche : tous les 5,5 m ; plus loin : tous les 10 m, sans leur détail)
    const pres = (x, z) => { const r = versLigne(ROUTE, x, z); return (r.s > S_NORD - 18 && r.s < S_SUD + 14 && r.d < 42) || dans([-76, -18, -48, 48], x, z, 6); };
    if (DX && SCULPTURES) foretDouce(libre);
    else {
    for (let x = -96; x <= 80; x += 5.6) for (let z = -120; z <= 90; z += 5.6) { i++; const X = x + (hasard(i, 1.3) - 0.5) * 3.8, Z = z + (hasard(i, 2.6) - 0.5) * 3.8; if (pres(X, Z) && libre(X, Z, 0)) planter(X, Z, false); }
    for (let x = -250; x <= 270; x += 10.5) for (let z = -290; z <= 270; z += 10.5) { i++; const X = x + (hasard(i, 1.3) - 0.5) * 7, Z = z + (hasard(i, 2.6) - 0.5) * 7; if (!pres(X, Z) && libre(X, Z, 1) && (X > -150 || hasard(i, 5.5) > 0.4)) planter(X, Z, true); }
    }
    // les buissons et les fougères au bord des murets, là où la marche s'arrête
    for (let k = 0; k < 120; k++) {
      const s = S_NORD + hasard(k, 11) * (S_SUD - S_NORD), q = surLigne(ROUTE, s, BORD + 1.3 + hasard(k, 12) * 2.4);
      if (dans(ETAL, q.x, q.z, 1.2) || dans(CHAMP, q.x, q.z, 0.6) || dans(COUR_M, q.x, q.z, 0.6) || dans(MONTEE, q.x, q.z, 1) || dans(PLACE, q.x, q.z, 0.8) || dans(COUR2, q.x, q.z, 0.8) || dans([5, 29, 9, 27], q.x, q.z, 0.5)) continue;
      const r = 0.35 + hasard(k, 13) * 0.4; morceau(q.x, q.z).houppe(r, TENDRES[k % 3][k % 2], { x: q.x, y: terrain(q.x, q.z) + r * 0.5, z: q.z, sorte: 'buisson' }, 0);
    }
  }

  /** (doux) La forêt : au bord, de grands arbres un par un ; derrière, des bouquets sculptés d'un seul tenant, par peuplements (les cèdres plantés sur les éperons, les feuillus dans les ravins, des cerisiers
   *  de montagne par groupes), qui suivent la pente ; de plus en plus grands vers les crêtes. */
  function foretDouce(libre) {
    const CEDRES = [['#2f6a45', '#6aa254'], ['#2a5f44', '#578f50'], ['#38744a', '#7fb05c'], ['#2c6650', '#629a62']], FEUILLUS = [['#457c44', '#7fae58'], ['#4f8546', '#90bb60'], ['#3f7446', '#72a455'], ['#5c8544', '#9db95f']], FLEURIS = [['#d47a9f', '#f4b8cf'], ['#dc8cae', '#f8c6d8']];
    const VERTS = [['#3f7a48', '#356b40'], ['#37704a', '#2f6242'], ['#4a854a', '#3d7443'], ['#3b7550', '#326648']], TENDRES = [['#8fbf58', '#7fae50', '#a6cc68'], ['#7fae50', '#98c25e', '#729f4a'], ['#a8cc6e', '#8fbf58', '#bcd87c']];
    // (l'écart à ce qui se visite)
    const ecart = (x, z) => Math.min(versLigne(ROUTE, x, z).s > S_NORD - 14 ? versLigne(ROUTE, x, z).d - BORD : 60, dRect([-70, -20, -40, 38], x, z), dRect(CHAMP, x, z), dRect(COUR_M, x, z), dRect(PLACE, x, z), dRect(COUR2, x, z));
    /** Ce qui pousse là : 'c' des cèdres, 'f' des feuillus, 'r' des cerisiers. */
    const genre = (x, z, g, s = 0) => { if (s < 7 && bruitDoux(x + 70, z - 30, 19) > 0.95) return 'r'; const n = bruitDoux(x + 11, z - 23, 34) + 0.22 * (g - 0.5); return n > 0.36 ? 'c' : 'f'; };
    const lointains = new Map(), lointain = (x, z) => { const k = `${Math.floor(x / 150)},${Math.floor(z / 150)}`; if (!lointains.has(k)) lointains.set(k, atelier()); return lointains.get(k); }; // (sans ombre portée : elle ne se verrait pas)
    const bouquet = (x, z, s, loin, g) => {
      const e = 0.8 * s, y = terrain(x, z), px = (terrain(x + e, z) - terrain(x - e, z)) / (2 * e), pz = (terrain(x, z + e) - terrain(x, z - e)) / (2 * e), t0 = genre(x, z, g, s), t = t0 === 'f' && Math.hypot(px, pz) > 0.66 ? 'c' : t0; // (des cèdres où c'est raide : un bouquet de feuillus y dépassait dans le vide)
      const raide = t === 'c' ? 0.72 : 0.38, borne = (v) => Math.max(-raide, Math.min(raide, v)), pente = [borne(px), borne(pz)], nom = t === 'c' ? 'cedraie' : 'feuillee', cs = (t === 'c' ? CEDRES : t === 'r' ? FLEURIS : FEUILLUS), [c0, c1] = cs[Math.floor(hasard(g, 3.3) * cs.length)];
      forme(loin ? lointain(x, z) : morceau(x, z, 64), nom, { x, y: y - (t === 'c' ? 0.1 : 0.2) * s, z, ry: g * 6.28, sx: s * (t === 'r' ? 0.62 : 1), sz: s * (t === 'r' ? 0.66 : 1.15), sy: s * (t === 'r' ? 0.95 : t === 'c' ? 1.0 + 0.45 * hasard(g, 8) : 0.86 + 0.3 * hasard(g, 8)), pente, sommet: (v) => [c0, c1, v], sorte: t === 'c' ? 'conifere' : t === 'r' ? 'cerisier' : 'feuillu', graine: 0.52 + 0.47 * g, niveaux: loin ? [[0, `loin_${nom}`]] : undefined });
    };
    let i = 0;
    // le premier rang : des arbres entiers, à moins de 17 m des chemins ; serrés chez les cèdres, plus larges chez les feuillus
    for (let x = -96; x <= 80; x += 5.8) for (let z = -124; z <= 92; z += 5.8) {
      i++; const X = x + (hasard(i, 1.3) - 0.5) * 4.4, Z = z + (hasard(i, 2.6) - 0.5) * 4.4, d = ecart(X, Z), g = hasard(i, 7.7);
      if (d > 17 || !libre(X, Z, 0)) continue;
      const t = genre(X, Z, g), y = terrain(X, Z), a = morceau(X, Z); if (t === 'f' && hasard(i, 4.4) > 0.62) continue;
      if (t === 'c') a.sugi(X, Z, 12 + 10 * hasard(i, 8.8), { y, bas: y - 1.2, vert: VERTS[i % 4][0], vertFonce: VERTS[i % 4][1] });
      else if (t === 'f') a.arbreTouffu(X, Z, 7 + hasard(i, 9.9) * 5, TENDRES[i % 3], { y, bas: y - 1, graine: 0.52 + 0.47 * hasard(i, 3.1), sorte: 'feuillu' });
      else a.arbreTouffu(X, Z, 6.5 + hasard(i, 9.9) * 2.4, ROSES, { y, bas: y - 1, sorte: 'houppierCerisier', tronc: TRONC_C, graine: hasard(i, 3.1) });
    }
    // derrière : les bouquets
    for (const [pas, s0, s1, d0, d1, loin] of [[7.6, 4.7, 6.2, 13, 46, false], [12.6, 8.4, 11.6, 46, 135, true], [25, 17, 23, 135, 330, true]])
      for (let x = -340; x <= 340; x += pas) for (let z = -340; z <= 330; z += pas) {
        i++; const X = x + (hasard(i, 1.3) - 0.5) * pas * 0.7, Z = z + (hasard(i, 2.6) - 0.5) * pas * 0.7, d = ecart(X, Z), s = s0 + (s1 - s0) * hasard(i, 6.1);
        if (d < d0 || d >= d1 || X < -299 || !libre(X, Z, s * 0.85)) continue; // (plus à l'ouest, derrière la crête : on ne le voit de nulle part)
        bouquet(X, Z, s, loin || d > 21, hasard(i, 9.2));
      }
    for (const a of lointains.values()) poser(a.fin(), 0, 0, { y: 0, ombre: false });
    // la brume du matin : des bancs au-dessus de la rivière, au nord et au sud, et dans les ravins des versants
    for (const [x, z, h, l, ht, f] of [[-60, -170, 2, 60, 14, 0.75], [-44, -128, 1, 46, 11, 0.6], [30, 92, 3, 60, 13, 0.7], [-6, 104, 8, 64, 14, 0.7], [66, 88, 4, 60, 14, 0.7], [44, 118, 16, 70, 15, 0.6], [-36, 92, 10, 60, 13, 0.6], [70, -30, 10, 58, 13, 0.55], [84, 24, 12, 62, 14, 0.55], [62, -84, 9, 56, 12, 0.55], [-112, -40, 9, 60, 13, 0.6], [-118, 26, 10, 64, 14, 0.6], [-100, 74, 10, 60, 13, 0.6], [12, 150, 26, 90, 18, 0.55], [-70, 140, 26, 90, 18, 0.5]]) NAPPES.push([x, terrain(x, z) + h - 4, z, l, ht, f]);
    maillageBrume();
  }

  // ================================================================ DES ÉPOUVANTAILS EN PLUS, au fil de la route
  {
    // deux amoureux assis de dos sur le muret, face à la rivière (près du pont)
    const q = surLigne(ROUTE, enZ(ROUTE, -23), -2.9), a = morceau(q.x, q.z), cap = q.cap - PI / 2, R = repere(q.x, q.z, cap);
    a.boite(1.5, 0.4, 0.44, BETON2, R(0, 0.2, 0, { nuance: 0.04 }));
    { const A = R(-0.32, 0, 0), B = R(0.32, 0, 0); poupeeEn(A.x, 0.41, A.z, cap + 0.1, { ...tenues.amoureuse, assis: true, sol: 0, cote: -0.1, tete: [0, 0.1, -0.3] }, 0); poupeeEn(B.x, 0.41, B.z, cap - 0.1, { ...tenues.amoureux, assis: true, sol: 0, cote: 0.08, tete: [0, -0.1, 0.22] }, 0); const C = R(-0.6, 0, 0.05), D = R(0.6, 0, 0.05); monde.mur(C.x, C.z, D.x, D.z, 0.5); }
    // une bande de trois enfants, dont un au mouchoir blanc, contre le mur du champ
    const p = surLigne(ROUTE, enZ(ROUTE, -33.5), 2.55); [[-0.62, 'sport0', 0.3], [0.0, 'ecolierBleu2', 0], [0.62, 'enfantRouge', -0.3]].forEach(([u, c, d]) => { const w = surLigne(ROUTE, enZ(ROUTE, -33.5) + u, 2.95); poupeeEn(w.x, 0, w.z, p.cap - PI / 2 + d, { ...tenues[c] }, 0.36); });
    // la vieille dame à la citrouille, sur le muret, en haut de la rampe ; l'ouvrier en combinaison rouge qui salue, à l'entrée du pont
    { const z = -39.4, x = COUR_M[0] + 0.62; morceau(x, z).boite(0.5, 0.4, 0.5, PIERRE, { x, y: YT + 0.2, z, nuance: 0.07 }); poupeeEn(x, YT + 0.41, z, -PI / 2 + 0.3, { ...tenues.mamie, assis: true, sol: YT, porte: 'citrouille' }, 0.52); }
    poupeeEn(0.25, 0, PONT.z + 3.3, 1.9, { haut: '#d8483a', bas: '#d8483a', chaussures: '#3a342c', chapeau: { sorte: 'casque', c: '#f4f2ea', c2: '#d8483a' }, bras: ['bas', 'coucou'], moustache: true }, 0.42);
    // celui qui regarde la rivière, les coudes sur le garde-corps du pont
    poupeeEn(-16.4, PONT.y, PONT.z - PONT.demi + 0.42, PI, { ...tenues.papi, penche: 0.22, bras: ['devant', 'devant'] }, 0.4);
  }
  if (DX && SCULPTURES) { arrivee(); maisons(); }
  /** (doux) L'arrivée : ceux qui attendent au bord de la route regardent celui qui vient ; l'herbe et les fleurs qui mangent les bords de la chaussée. */
  function arrivee() {
    // (au poteau du bus, un tronc couché pour banc : une grand-mère, un petit qui lève les bras, un grand-père ; ils ne comptent pas au registre, comme tout ce que le style doux ajoute)
    const B = { x: -16.65, z: -67.75, cap: 3.06 }, R = repere(B.x, B.z, B.cap), a = morceau(B.x, B.z);
    const plus = (x, y, z, cap, T, r = 0.42) => { const n = nPoupees; poupeeEn(x, y, z, cap, T, r); nPoupees = n; };
    tronc(a, R(-0.95, 0.2, 0), R(0.95, 0.21, 0), 0.2, '#7a5a40', '#d8b080');
    { const p = R(-0.62, 0, 0.02), q = R(0.62, 0, 0.02), e = R(0, 0, 0.03); plus(e.x, 0.4, e.z, B.cap, { ...tenues.enfantJaune, assis: true, sol: 0, bras: ['haut', 'haut'], tete: [-0.1, 0, 0.06], bouche: 'ronde' }, 0); plus(p.x, 0.38, p.z, B.cap + 0.06, { ...tenues.fleurie, assis: true, sol: 0, tete: [0.02, -0.08, 0.16], bras: ['genoux', 'coucou'] }, 0); plus(q.x, 0.38, q.z, B.cap - 0.05, { ...tenues.vieux, assis: true, sol: 0, porte: 'canne', tete: [0.0, 0.1, -0.1] }, 0); }
    { const A = R(-0.85, 0, 0.06), C = R(0.85, 0, 0.06); monde.mur(A.x, A.z, C.x, C.z, 0.5); }
    // (le bonhomme à l'ancienne, au coin du champ, les bras grands ouverts au-dessus du mur)
    { const x = -6.3, z = -57.6; epouvantail(K, morceau(x, z), x, terrain(x, z) - 0.05, z, -2.75, '#4a5f8a', 1.5); }
    // la chaussée rapiécée : des pièces de goudron neuf aux coins ronds, leur cordon de bitume ; des fissures qu'on a comblées, où l'herbe pousse un peu
    {
      const sol = (q) => terrain(q.x, q.z) + 0.05, PIECES = [];
      for (const [z, e, l, w] of [[-77.6, 0.85, 0.62, 0.42], [-69.0, -0.75, 0.5, 0.5], [-60.4, 0.7, 0.8, 0.4], [-50.4, -0.8, 0.55, 0.42], [-39.0, 0.8, 0.62, 0.45], [-30.4, -0.6, 0.85, 0.42], [-21.2, 0.8, 0.55, 0.42], [-8.4, -0.75, 0.75, 0.42], [13.4, 0.7, 0.65, 0.45], [27.8, -0.7, 0.6, 0.42]]) {
        const s0 = enZ(ROUTE, z), N = 20, pt = (j, k) => { const i = j % N, an = (i / N) * 2 * PI, c = Math.cos(an), d = Math.sin(an), g = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.42), q = surLigne(ROUTE, s0 + g(c) * (l + k) + 0.05 * Math.sin(i * 2.1), e + g(d) * (w + k) + 0.04 * Math.sin(i * 1.7 + z)); return [q.x, sol(q), q.z]; }, c0 = surLigne(ROUTE, s0, e), a2 = morceau(c0.x, c0.z), P1 = [], P2 = [];
        PIECES.push([s0, e, l + 0.3, w + 0.3]);
        for (let i = 0; i < N; i++) { P1.push(c0.x, sol(c0), c0.z, ...pt(i, 0), ...pt(i + 1, 0)); P2.push(...pt(i, 0), ...pt(i, 0.035), ...pt(i + 1, 0.035), ...pt(i, 0), ...pt(i + 1, 0.035), ...pt(i + 1, 0)); }
        if (!a2.muet) a2.piece(geo3(P1), '#93938f', { trait: false, nuance: 0.03 }).piece(geo3(P2), '#7e7e7b', { trait: false, nuance: 0.03 });
      }
      for (let i = 0; i < 15; i++) {
        const s0 = S_NORD + 4 + ((i + 0.6 * hasard(i, 31.1)) / 15) * (S_SUD - S_NORD - 6), e0 = -1.25 + 2.5 * hasard(i, 32.7), sens = hasard(i, 33.3) > 0.5 ? 1 : -1, n = 7, L = [];
        for (let k = 0; k <= n; k++) { const s = s0 + k * 0.34, e = Math.max(-1.42, Math.min(1.42, e0 + sens * k * 0.12 + 0.24 * (hasard(i, k + 40) - 0.5))); if (PIECES.some(([ps, pe, pl, pw]) => Math.abs(s - ps) < pl && Math.abs(e - pe) < pw)) break; L.push([s, e]); }
        if (L.length < 4) continue;
        const pos = [], P = (s, e) => { const q = surLigne(ROUTE, s, e); return [q.x, sol(q), q.z]; };
        for (let k = 0; k + 1 < L.length; k++) { const w0 = k ? 0.014 : 0.003, w1 = k + 2 < L.length ? 0.014 : 0.003, [s, e] = L[k], [s1, e1] = L[k + 1]; pos.push(...P(s, e - w0), ...P(s1, e1 + w1), ...P(s1, e1 - w1), ...P(s, e - w0), ...P(s, e + w0), ...P(s1, e1 + w1)); }
        const q = surLigne(ROUTE, L[2][0], L[2][1]), a2 = morceau(q.x, q.z); if (a2.muet) continue;
        a2.piece(geo3(pos), '#7c7b76', { trait: false, nuance: 0.02 });
        if (i % 2 && Math.abs(L[2][1]) > 0.8) lames(a2, q.x, terrain(q.x, q.z) + 0.03, q.z, 0.12, 5, 1.2, '#6fa445', '#b9dd6c', 0.1);
      }
    }
    // les bords de la route : des touffes, des pissenlits, des violettes ; plus serrés au pied des murets et des poteaux
    for (let i = 0; i < 330; i++) {
      const s = S_NORD - 2 + hasard(i, 21.3) * (S_SUD - S_NORD + 4), cote = hasard(i, 22.1) > 0.5 ? 1 : -1, d = 2.15 + 1.25 * Math.pow(hasard(i, 23.7), 0.6), q = surLigne(ROUTE, s, cote * d);
      if (bruitDoux(q.x, q.z, 4.5) < 0.36 || dans(PLACE, q.x, q.z, 0.4) || dans(COUR2, q.x, q.z, 0.3) || Math.abs(q.z - PONT.z) < 3 || (cote < 0 && s > BAIE.s0 - 1 && s < BAIE.s1 + 1) || dans([-19.2, -15.5, -75.5, -67], q.x, q.z) || Math.hypot(q.x + 8.4, q.z + 66.4) < 2.2) continue;
      const b = morceau(q.x, q.z), y = terrain(q.x, q.z) + 0.02, h = 0.125 + 0.045 * hasard(i, 24.2);
      lames(b, q.x, y, q.z, h, 8 + (i % 4), 0.95, '#6fa845', i % 3 ? '#b4da6a' : '#cfe37c', 0.085);
      if (i % 3 === 0) { const c = [['#f6cf3a', 0.05], ['#a884d8', 0.042], ['#fbfaf4', 0.05]][Math.floor(hasard(i, 25.9) * 3)]; fleurettes(b, Array.from({ length: 4 }, (_, k) => [q.x + 0.24 * (hasard(k, i) - 0.5), y + 0.07 + 0.08 * hasard(i, k), q.z + 0.24 * (hasard(i, k + 3) - 0.5)]), c[0], c[1], c[0] === '#f6cf3a' ? '#e8a82a' : '#f7d23a'); }
    }
  }
  /** Une gerbe de paille debout, serrée par sa corde, d'une seule peau. */
  function gerbe(a, x, y, z, h, q = {}) {
    if (a.muet) return a;
    const n = 14, P = [[0.0, 0.17], [0.3, 0.145], [0.58, 0.085], [0.66, 0.092], [0.74, 0.1], [1, 0.2]], pos = [], cols = [], g = x * 3 + z, c = Math.cos(q.ry ?? 0), d = Math.sin(q.ry ?? 0), p = q.penche ?? 0;
    const pt = (i, j) => { const an = ((j % n) / n) * 2 * PI + g, [t, r] = P[i], k = r * h * (1 + (i === 2 || i === 3 ? 0 : 0.16 * (hasard(j % n, i + g) - 0.5))), hh = t * h + (i === 5 ? 0.1 * h * (hasard(j % n, g) - 0.5) : 0), X = Math.cos(an) * k + p * hh, Z = Math.sin(an) * k; return [x + X * c + Z * d, y + hh, z - X * d + Z * c]; };
    for (let i = 0; i < 5; i++) for (let j = 0; j < n; j++) { pos.push(...pt(i, j), ...pt(i + 1, j + 1), ...pt(i, j + 1), ...pt(i, j), ...pt(i + 1, j), ...pt(i + 1, j + 1)); const k = i === 2 ? '#a8834a' : j % 3 === 0 ? '#c9a55c' : j % 3 === 1 ? '#ecd494' : PAILLE; cols.push(k, k); }
    const m = [x + p * h * 0.9 * c, y + h * 0.88, z - p * h * 0.9 * d]; for (let j = 0; j < n; j++) { pos.push(...m, ...pt(5, j + 1), ...pt(5, j)); cols.push(j % 2 ? '#c9a55c' : '#b8924e'); }
    return a.piece(geo3(pos), PAILLE, { ...PEAU, couleurs: cols });
  }
  /** (doux) Ce qui vit contre les murs : le bois fendu, les outils, les légumes pendus, les pots ; des coins et des gouttières, là où un mur était tout nu. */
  function maisons() {
    const TERRES = ['#b8683f', '#a55a38', '#c47a4c'], VIF = ['#e8604c', '#f2b23a', '#f4eee2', '#c86ab0'];
    const pot = (x, y, z, r, i) => { const b = morceau(x, z); if (b.muet) return; b.cylindre(r, r * 0.74, r * 1.5, 12, TERRES[i % 3], { x, y: y + r * 0.75, z, nuance: 0.05 }); lames(b, x, y + r * 1.45, z, r * 1.7, 9, 1.8, '#4f8a3a', '#9cca5c', r * 0.8); fleurettes(b, Array.from({ length: 6 }, (_, k) => [x + r * 1.1 * Math.sin(k * 2.4 + i) * (0.4 + 0.1 * k), y + r * (2.7 + 0.5 * hasard(k, i)), z + r * 1.1 * Math.cos(k * 2.4 + i) * (0.4 + 0.1 * k)]), VIF[i % 4], r * 0.62, '#f7d23a'); };
    // des bûches fendues, empilées contre un mur : (x0, x1) le long de x, le pied y, le mur en z, vers s
    const buches = (x0, x1, y, z, s, h) => { const b = morceau(x0, z), r = 0.095; b.niveau(3, () => { for (let j = 0; j * r * 1.75 < h; j++) for (let x = x0 + (j % 2 ? r : 0), i = 0; x <= x1; x += r * 2.04, i++) { const k = 0.88 + 0.2 * hasard(i, j + z), c = ['#8a6440', '#7a5638', '#96704a'][Math.floor(hasard(j, i) * 3)]; b.cylindre(r * k, r * k, 0.42, 7, c, { x, y: y + r + j * r * 1.75, z: z + s * (0.25 + 0.05 * hasard(i, j)), rx: PI / 2, ry: 0, nuance: 0.05, trait: false }).cylindre(r * k * 0.8, r * k * 0.8, 0.012, 7, hasard(i, j) > 0.5 ? '#e2bd8a' : '#d2a874', { x, y: y + r + j * r * 1.75, z: z + s * (0.25 + 0.05 * hasard(i, j) + 0.214), rx: PI / 2, trait: false }); } });
      b.niveau(4, () => b.boite(x1 - x0, h, 0.4, '#b48c5e', { x: (x0 + x1) / 2, y: y + h / 2, z: z + s * 0.24, nuance: 0.12 }));
      for (const x of [x0 - 0.14, x1 + 0.14]) b.baton([x, y - 0.05, z + s * 0.24], [x, y + h + 0.22, z + s * 0.24], 0.035, BOIS_F, 6); monde.mur(x0 - 0.1, z + s * 0.24, x1 + 0.1, z + s * 0.24, 0.68); };
    const oignons = (x, y, z, n, s) => { const b = morceau(x, z); if (b.muet) return; b.baton([x, y + 0.1, z], [x, y - n * 0.075, z], 0.012, '#c9a55c', 4, { trait: false }); b.niveau(3, () => { for (let i = 0; i < n; i++) b.ovale(0.062, i % 3 ? '#d8944a' : '#c67c3a', { x: x + (i % 2 ? 0.045 : -0.045), y: y - i * 0.075, z: z + s * (0.03 + 0.03 * (i % 3 === 0)), sy: 0.9, trait: false }, 8); }); b.niveau(4, () => b.ovale(0.085, '#d0883f', { x, y: y - n * 0.037, z, sy: n * 0.5, trait: false }, 6)); };
    const daikons = (x0, x1, y, z, s) => { const b = morceau(x0, z), n = Math.round((x1 - x0) / 0.23); if (b.muet) return; b.baton([x0 - 0.15, y, z + s * 0.06], [x1 + 0.15, y, z + s * 0.06], 0.022, '#b8a868', 6, { trait: false }); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, l = 0.27 + 0.05 * hasard(i, x0); b.ovale(0.068, i % 4 === 1 ? '#efe8d4' : '#faf7ec', { x, y: y - 0.12 - l, z: z + s * 0.07, sy: l / 0.068, trait: false }, 7).ovale(0.045, '#6f9e4b', { x, y: y - 0.06, z: z + s * 0.07, sy: 1.7, trait: false }, 6); } };
    // (un manche contre le mur, et son outil : 'rateau', 'pelle', 'balai')
    const outil = (x, y, z, s, h, sorte) => { const b = morceau(x, z); if (b.muet) return; const zz = (t) => z + s * (0.26 - 0.2 * t); b.baton([x, y, zz(0)], [x + 0.05, y + h, zz(1)], 0.018, '#a08458', 6); if (sorte === 'rateau') for (let i = -4; i <= 4; i++) b.baton([x + 0.05, y + h, zz(1)], [x + 0.05 + i * 0.05, y + h + 0.32 - 0.008 * i * i, zz(1) + s * 0.01], 0.008, '#c8b06a', 3, { trait: false }); else if (sorte === 'balai') gerbe(b, x, y + 0.02, z + s * 0.24, 0.42); else b.ovale(0.1, '#7f8a8e', { x: x + 0.055, y: y + h + 0.1, z: zz(1), sy: 1.5, sz: 0.16 }, 8); };
    // ---- l'atelier : ses coins blancs, ses descentes, et au nord, face à la route, le mur qu'on voit en arrivant
    {
      const [x0, x1, z0, z1] = ATELIER, y = YA, a = morceau(x0, z0);
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) a.boite(0.2, 3.3, 0.2, BLANC, { x: x + (x === x0 ? 0.05 : -0.05), y: y + 1.62, z: z + (z === z0 ? 0.05 : -0.05), nuance: 0.02 });
      if (!a.muet) for (const [z, s] of [[z0, -1], [z1, 1]]) a.tube([[x1 - 0.3, y + 3.2, z + s * 0.5], [x1 - 0.3, y + 3.02, z + s * 0.16], [x1 - 0.3, y + 2.6, z + s * 0.1], [x1 - 0.3, 0.1, z + s * 0.1]], 0.05, '#dcd6c6', { cotes: 8, pas: 14 });
      buches(9.6, 12.8, 0.04, z0, -1, 1.12);
      for (const x of [10.0, 10.45, 10.9]) oignons(x, y + 2.75, z0 - 0.09, 9, -1);
      daikons(17.4, 20.0, y + 2.75, z0 - 0.02, -1);
      outil(17.9, 0.04, z0, -1, 1.5, 'rateau'); outil(18.5, 0.04, z0, -1, 1.35, 'pelle'); outil(19.1, 0.04, z0, -1, 1.45, 'balai'); monde.mur(17.8, z0 - 0.15, 19.2, z0 - 0.15, 0.4);
      // (la paille du prochain habitant, contre la rambarde ; des pots le long du mur du sud)
      [[6.62, -5.3, 1.15], [6.55, -5.95, 1.05], [6.66, -6.5, 1.2]].forEach(([x, z, h]) => gerbe(morceau(x, z), x, 0.02, z, h, { penche: 0.1 })); monde.mur(6.62, -6.45, 6.62, -5.3, 0.36);
      [[10.6, 0.17], [11.1, 0.13], [15.0, 0.19], [15.5, 0.14], [20.2, 0.18]].forEach(([x, r], i) => pot(x, 0.03, z1 + 0.32, r, i)); monde.mur(10.6, z1 + 0.25, 11.1, z1 + 0.25, 0.36); monde.mur(15.0, z1 + 0.25, 15.5, z1 + 0.25, 0.38); monde.cercle(20.2, z1 + 0.25, 0.38);
    }
    // ---- la vieille maison : au nord, face au champ, le bois et les outils ; au sud, les légumes d'hiver
    {
      const [x0, , z0, z1] = MINKA, y = YT;
      buches(11.4, 13.6, y + 0.03, z0 - 0.06, -1, 0.95); outil(14.5, y + 0.03, z0 - 0.08, -1, 1.45, 'rateau'); outil(15.0, y + 0.03, z0 - 0.08, -1, 1.3, 'pelle'); monde.mur(14.4, z0 - 0.2, 15.1, z0 - 0.2, 0.4);
      for (const x of [15.9, 16.3, 16.7, 17.1]) oignons(x, y + 2.25, z0 - 0.15, 8, -1);
      for (const u of [1.1, 1.5, 1.9, 5.2, 5.6]) oignons(x0 + u, y + 2.25, z1 + 0.14, 8, 1);
      [[x0 + 0.7, 0.18], [x0 + 1.25, 0.14]].forEach(([x, r], i) => pot(x, y + 0.03, z1 + 0.42, r, i + 2)); monde.mur(x0 + 0.7, z1 + 0.36, x0 + 1.25, z1 + 0.36, 0.36);
    }
    // ---- la maison bleue : ses pots de fleurs, de part et d'autre de la porte
    [[MAISON2[0] - 0.42, 15.0, 0.18], [MAISON2[0] - 0.4, 15.5, 0.13], [MAISON2[0] - 0.42, 21.6, 0.19]].forEach(([x, z, r], i) => { pot(x, 0.03, z, r, i + 1); monde.cercle(x, z, r + 0.24); });
    // ---- les berges : des fougères et des herbes hautes entre les rochers, de part et d'autre du pont
    for (let i = 0; i < 190; i++) {
      const s = enZ(RIVIERE, -84) + hasard(i, 51.3) * (enZ(RIVIERE, 44) - enZ(RIVIERE, -84)), e = (hasard(i, 52.9) > 0.5 ? 1 : -1) * (DEMI_EAU + 1.5 + 4.6 * hasard(i, 53.1)), q = surLigne(RIVIERE, s, e), y = terrain(q.x, q.z);
      if (Math.abs(q.z - PONT.z) < 2.8 || y > -0.7) continue;
      const b = morceau(q.x, q.z, 64); if (i % 3 === 0) frondes(b, q.x, y + 0.02, q.z, 0.75 + 0.4 * hasard(i, 54), 8); else lames(b, q.x, y + 0.02, q.z, 0.45 + 0.35 * hasard(i, 55), 9, 2.0, '#4f8a3c', i % 2 ? '#a9d264' : '#c4dc78', 0.3);
    }
  }
  /** Un tronc couché, d'une seule peau : son écorce, ses deux coupes claires. */
  function tronc(a, A, B, r, c, coupe) {
    if (a.muet) return;
    const v = new THREE.Vector3(B.x - A.x, B.y - A.y, B.z - A.z), l = v.length(), n = 12, m = 6, pos = [], cols = [], U = v.clone().normalize(), X = new THREE.Vector3(0, 1, 0).cross(U).normalize(), Y = U.clone().cross(X);
    const pt = (i, j, k = 1) => { const an = (j / n) * 2 * PI, q = r * k * (1 + 0.07 * Math.sin(an * 3 + i * 1.3) + 0.05 * Math.sin(i * 2.1 + A.x)), u = (i / m) * l; return [0, 1, 2].map((e) => [A.x, A.y, A.z][e] + U.getComponent(e) * u + (X.getComponent(e) * Math.cos(an) + Y.getComponent(e) * Math.sin(an)) * q); };
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { pos.push(...pt(i, j), ...pt(i, j + 1), ...pt(i + 1, j + 1), ...pt(i, j), ...pt(i + 1, j + 1), ...pt(i + 1, j)); const g = hasard(j, 3) > 0.5 ? c : melerCouleurs(c, '#3a2a20', 0.22); cols.push(g, g); }
    a.piece(geo3(pos), c, { ...PEAU, couleurs: cols });
    for (const [i, s] of [[0, -1], [m, 1]]) { const p = [], k = []; for (const [r0, r1, q] of [[0, 0.45, coupe], [0.45, 0.8, melerCouleurs(coupe, c, 0.25)], [0.8, 1, c]]) for (let j = 0; j < n; j++) { const F = (x, y, z) => (s > 0 ? p.push(...x, ...y, ...z) : p.push(...x, ...z, ...y)); if (r0) { F(pt(i, j, r0), pt(i, j, r1), pt(i, j + 1, r1)); k.push(q); F(pt(i, j, r0), pt(i, j + 1, r1), pt(i, j + 1, r0)); k.push(q); } else { F(pt(i, 0, 0), pt(i, j, r1), pt(i, j + 1, r1)); k.push(q); } } a.piece(geo3(p), coupe, { nuance: 0, trait: false, fil: false, couleurs: k }); }
  }
  finirDecor();

  poserVitres();
  // ================================================================ LES LAMPADAIRES de la route (la vallée est noire, la nuit)
  const lampadaire = (s, e, y = 0) => {
    const q = surLigne(ROUTE, s, e), v = e > 0 ? -1 : 1, B = surLigne(ROUTE, s, e + v * 1.1), a = atelier();
    // (le style doux, 2026-12-27 : la lampe de campagne, son bras courbe et sa cloche d'émail d'un seul tenant)
    if (LAMPES) LAMPES.lampadaireCampagne(a, q.x, y, q.z, [B.x - q.x, B.z - q.z], { h: 4.2, bras: 1.1 });
    else a.cylindre(0.05, 0.08, 4.6, 8, FER, { x: q.x, y: y + 2.3, z: q.z }).baton([q.x, y + 4.5, q.z], [B.x, y + 4.7, B.z], 0.035, FER, 6).boite(0.5, 0.09, 0.2, '#e8e6de', { x: B.x, y: y + 4.69, z: B.z, ry: q.cap }).boite(0.4, 0.04, 0.14, '#fff3d0', { x: B.x, y: y + 4.64, z: B.z, ry: q.cap, sorte: 'lampe', trait: false });
    poser(a.fin(), 0, 0, { y: 0 });
    lumieres.push({ x: B.x, y: y + (LAMPES ? 3.52 : 4.6), z: B.z, halo: 0.8, sol: 0.03, r: 6.5, c: '#ffe2ae' });
    monde.cercle(q.x, q.z, 0.36);
  };
  // (le style doux, 2026-12-27 : la troisième 3,5 m plus au nord, sa tête était dans les feuilles d'un arbre ; la sixième 20 cm devant le garde-corps, pas dedans)
  for (const [z, e] of [DX ? [-84.7, 3.05] : [-80.5, 3.05], [-60, -3.05], [LAMPES ? -39.5 : -36, -3.05], [-17.4, 3.05], [1.2, -3.05], [12, LAMPES ? -2.85 : -3.05], [27, -3.05], [44, 3.05]]) lampadaire(enZ(ROUTE, z), e);
  for (const x of [-9.5, -21.5]) { const a = atelier(), z = PONT.z + PONT.demi + 0.08; if (LAMPES) LAMPES.lampadaireGlobe(a, x, PONT.y + 0.15, z, { h: 2.45, c: GARDE }); else a.cylindre(0.04, 0.05, 2.5, 8, GARDE, { x, y: PONT.y + 1.4, z }).boule(0.17, '#fff3d0', { x, y: PONT.y + 2.75, z, sorte: 'lampe' }, 2); poser(a.fin(), 0, 0, { y: 0 }); lumieres.push({ x, y: PONT.y + 2.7, z: z - 0.2, halo: 0.7, sol: PONT.y + 0.02, r: 3.6, c: '#ffe2ae' }); }
  lumieres.push({ x: PORCHE[1] - 0.9, y: 2.9, z: PE.z, halo: 0.7, sol: YE + 0.02, r: 4.5, c: '#ffd9a0' }, { x: GYM[1] + 0.9, y: 3.0, z: -20.8, halo: 0.7, sol: YE + 0.02, r: 4.5, c: '#ffd9a0' }, { x: 8.0, y: YA + 2.4, z: PORTE_A.z, halo: 0.7, sol: YA + 0.02, r: 4.0, c: '#ffd9a0' });
  { const a = atelier(); a.boite(0.5, 0.08, 0.5, '#fff3d0', { x: PORCHE[1] - 0.9, y: 3.1, z: PE.z, sorte: 'lampe' }).boite(0.4, 0.08, 1.2, '#fff3d0', { x: GYM[1] + 0.9, y: YE + 2.85, z: -20.8, sorte: 'lampe' }).chochin(8.0, YA + 2.35, PORTE_A.z - 0.9, 7, '#f4e6c8', { haut: YA + 2.93 }).chochin(8.0, YA + 2.35, PORTE_A.z + 0.9, 7, '#f4e6c8', { haut: YA + 2.93 }); poser(a.fin(), 0, 0, { y: 0 }); }

  // ================================================================ LE DESSIN au tableau de la classe : へのへのもへじ, un trait après l'autre
  const VISAGE = { n: 0, t: 1, traits: [] };
  {
    const S = [
      [[[-0.37, 0.2], [-0.24, 0.32], [-0.07, 0.19]]],
      [[[-0.19, 0.12], [-0.22, 0.02], [-0.275, -0.02], [-0.285, 0.06], [-0.23, 0.13], [-0.14, 0.12], [-0.115, 0.04], [-0.175, -0.03]]],
      [[[0.07, 0.2], [0.2, 0.32], [0.37, 0.19]]],
      [[[0.21, 0.12], [0.18, 0.02], [0.125, -0.02], [0.115, 0.06], [0.17, 0.13], [0.26, 0.12], [0.285, 0.04], [0.225, -0.03]]],
      [[[0.0, 0.09], [-0.015, -0.06], [0.0, -0.16], [0.06, -0.165], [0.08, -0.1]], [[-0.07, 0.0], [0.06, 0.01]], [[-0.07, -0.07], [0.06, -0.06]]],
      [[[-0.17, -0.31], [-0.04, -0.22], [0.18, -0.32]]],
      [[[-0.47, 0.47], [-0.52, 0.1], [-0.47, -0.28], [-0.22, -0.5], [0.14, -0.52], [0.42, -0.36], [0.52, -0.06]], [[0.52, 0.34], [0.57, 0.26]], [[0.62, 0.38], [0.67, 0.3]]],
    ];
    // (la craie ne prend ni l'ombre ni la nuit, comme les deux phrases du tableau : on la lit toujours)
    const CRAIE = new THREE.MeshBasicMaterial({ color: '#dcdacf' });
    for (const traits of S) {
      const b = atelier();
      for (const L of traits) b.tube(L.map(([u, v]) => [-u, v, 0]), 0.0155, '#f8f5ea', { cotes: 4, pas: Math.max(6, L.length * 5), trait: false });
      const m = aPart(b, TABLEAU.x, TABLEAU.y - 0.02, TABLEAU.z - 0.066); m.scale.z = 0.35; m.visible = false; m.traverse((q) => { if (q.isMesh) { q.material = CRAIE; q.receiveShadow = false; q.castShadow = false; } });
      VISAGE.traits.push(m);
    }
    const fraction = (m, f) => m.traverse((q) => { if (q.geometry) { const n = q.geometry.index ? q.geometry.index.count : q.geometry.attributes.position.count; q.geometry.setDrawRange(0, Math.floor((n * f) / 3) * 3); } });
    if (lireCle('baladeHenohe')) VISAGE.n = 7;
    VISAGE.traits.forEach((m, i) => animes.push({
      objet: m,
      maj(dt) {
        if (i === 0 && VISAGE.t < 1) VISAGE.t = Math.min(1, VISAGE.t + dt / 0.75);
        const f = i < VISAGE.n - 1 ? 1 : i === VISAGE.n - 1 ? VISAGE.t : 0;
        m.visible = f > 0;
        if (m.visible && m.userData.f !== f) { m.userData.f = f; fraction(m, f); }
        return [];
      },
    }));
  }

  // ================================================================ LE DORMEUR de la véranda : la bulle au bout de son nez (鼻提灯) gonfle et dégonfle avec son souffle
  const REVEIL = { fait: indiceVu('nagoro-dormeur') };
  {
    const b = atelier(); b.boule(0.1, '#dceef6', { trait: false, nuance: 0 }, 2);
    const m = aPart(b, DORMEUR.x - 0.36, YV + 0.72, DORMEUR.z + 0.05);
    animes.push({ objet: m, maj(dt, temps) { const s = 0.28 + 0.72 * (0.5 - 0.5 * Math.cos(temps * 1.6)); m.visible = !REVEIL.fait; m.scale.setScalar(s); m.position.x = DORMEUR.x - 0.3 - 0.1 * s; return []; } });
  }

  // ================================================================ LE LANCER DE BALLES (玉入れ) : huit balles, la jauge, l'arc de la balle
  const TIR = { actif: false, t: 0, vitesse: 1, balle: null, vol: [], vise: false }, BALLES = [];
  {
    for (let i = 0; i < 8; i++) {
      const b = atelier(); b.boule(0.08, i % 2 ? '#f6f3ea' : '#e0402e', {}, 2);
      const m = aPart(b, PANIER.x, YE - 3, PANIER.z); m.visible = false; BALLES.push(m);
      animes.push({
        objet: m,
        maj(dt) {
          const v = TIR.vol[i];
          if (!v) { m.visible = false; return []; }
          m.visible = true;
          v.t = Math.min(1, v.t + dt / v.d);
          const k = v.t;
          m.position.set(v.de[0] + (v.vers[0] - v.de[0]) * k, v.de[1] + (v.vers[1] - v.de[1]) * k + v.haut * 4 * k * (1 - k), v.de[2] + (v.vers[2] - v.de[2]) * k);
          m.rotation.x = k * 9;
          return [];
        },
      });
    }
    const suivi = new THREE.Group();
    animes.push({ objet: suivi, maj(dt) { if (TIR.actif && TIR.vise) { TIR.t += dt * TIR.vitesse; const el = document.querySelector('.tir-curseur'); if (el) el.style.left = `${valeurTir() * 100}%`; } return []; } });
  }
  /** Où en est le curseur, de 0 à 1 (il va et vient). */
  function valeurTir() { return 1 - Math.abs(2 * ((TIR.t / 1.5) % 1) - 1); }

  // ================================================================ LE SECRET : la petite absente (une poupée au bonnet rouge, sans cartable, qui change de place quand on ne la regarde plus)
  const LIEUX_ABSENTE = [
    { x: -3.1, z: MONTEE[3] + 0.16, y: 0.5, cap: -2.3, ou: [-4.9, -41.6] },                                       // sur le muret, au pied de la rampe
    { x: PONT.x0 - 0.2, z: PONT.z + PONT.demi + 0.08, y: 1.13, cap: -0.9, ou: [PONT.x0 - 1.0, PONT.z + 0.75] },   // sur le dé du pont, du côté de l'école
    { x: BALANCOIRE.x + 0.75, z: BALANCOIRE.z, y: 0.485, cap: PI, ou: [BALANCOIRE.x + 0.75, BALANCOIRE.z - 1.35] }, // sur la balançoire
    { x: GYM[1] + 0.72, z: -17.5, y: 0.52, cap: 1.9, ou: [GYM[1] + 1.75, -17.0] },                                 // sur une caisse, à côté du gymnase
    { x: ATELIER[0] - 0.32, z: -12.34, y: YA + 0.45, cap: -PI / 2, ou: [ATELIER[0] - 1.45, -12.3], cote: 0.3, d: 2.9, range: [ATELIER[0] - 0.95, -11.2] },               // sur le banc de la véranda de l'atelier
    { x: ABSENTE.bureau.x, z: ABSENTE.bureau.z, y: ABSENTE.bureau.y, cap: 0, ou: [BUREAU.x - 1.15, BUREAU.z - 0.5], fin: true },
  ];
  /**
   * Ses traces, à voir en plein jour depuis les chemins (2026-12-30, demande du propriétaire : des indices) : un fil de laine rouge, sorti de sa
   * manche, qui va d'elle au chemin par où l'on arrive, un pompon tous les deux ou trois mètres. Ses points [x, z] ou [x, z, hauteur].
   */
  const eR = (z, e) => { const q = surLigne(ROUTE, enZ(ROUTE, z), e); return [q.x, q.z]; };
  const FILS = [
    [[-3.3, -40.99, 0.5], [-3.42, -41.12, 0.03], [-4.9, -42.4], eR(-45.5, 2.7), eR(-50, 1.6), eR(-55, 2.4), eR(-60, 1.2), eR(-63, 0.2)],
    [[PONT.x0 - 0.1, PONT.z + PONT.demi + 0.02, 1.0], [PONT.x0 + 0.12, PONT.z + PONT.demi - 0.32, 0.1], [-27, 7.35, 0.1], [-22, 7.0, 0.1], [-16, 7.3, 0.1], [-11, 6.7, 0.1], [-6, 6.9, 0.1]],
    [[BALANCOIRE.x + 0.8, BALANCOIRE.z + 0.1], [-44.3, -3.9], [-42, -1.6], [-39.4, 0.2], [-36.6, 2.4], [-33.6, 4.6]],
    [[GYM[1] + 1.1, -17.3], [-45.6, -15.6], [-44.6, -12.6], [-44.8, -9.4], [-42.6, -6.2], [-40.2, -3.4]],
    [[ATELIER[0] - 0.42, -11.75, YA + 0.03], [7.5, -11.6, YA + 0.03], [6.98, -11.5, YA + 0.03], [6.8, -11.45, 0.03], [4.6, -9.6], [3.6, -6], [2.4, -2.4], [1.7, 2.2]],
    [[-59.2, 11.6, YE + 0.03], [-59.2, 9.6, YE + 0.03], [-57.8, 7.0, YE + 0.03], [-54.6, 6.1, YE + 0.03], [-51.6, 6.1, YE + 0.03]],
  ];
  const PETITE = { etape: 0, part: false, mesh: [], fils: [], vue: 0 };
  {
    const b = atelier();
    b.boite(0.6, 0.5, 0.6, '#b98a54', { x: LIEUX_ABSENTE[3].x, y: 0.25, z: LIEUX_ABSENTE[3].z, nuance: 0.06 }).boite(0.64, 0.05, 0.64, BOIS, { x: LIEUX_ABSENTE[3].x, y: 0.49, z: LIEUX_ABSENTE[3].z }); poser(b.fin(), 0, 0, { y: 0 });
    monde.cercle(LIEUX_ABSENTE[3].x, LIEUX_ABSENTE[3].z, 0.6);
    while (PETITE.etape < 5 && indiceVu(`absente-${PETITE.etape + 1}`)) PETITE.etape++;
    LIEUX_ABSENTE.forEach((L, i) => {
      const c = atelier();
      poupee(K, c, 0, 0, 0, L.cap, { taille: 0.72, haut: '#f2e4d0', col: '#c8302c', jupe: '#b83a34', bas: '#f0e6d8', chaussures: '#7a3a2a', chapeau: { sorte: 'bonnet', c: '#d8342c', c2: '#f8f2e6' }, echarpe: '#d8342c', coiffure: 'nattes', ruban: '#f8f2e6', frange: true, yeux: 'boutons', graine: 0.22, assis: true, sol: -0.3, bras: i === 5 ? ['devant', 'devant'] : 'genoux', tete: [0.02, 0.12, 0.08] });
      {
        // le fil : une ligne souple sur le sol, et ses pompons
        const f = atelier(), F = FILS[i].map(([x, z, y]) => [x, y ?? terrain(x, z) + 0.035, z]), Q = [];
        for (let k = 1; k < F.length; k++) {
          const [p, q] = [F[k - 1], F[k]], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / 0.55)), sol = FILS[i][k - 1][2] === undefined && FILS[i][k][2] === undefined;
          for (let v = k === 1 ? 0 : 1; v <= n; v++) { const w = v / n, o = l > 1 ? 0.13 * Math.sin((k * 7 + v) * 1.05) * Math.sin(w * PI) : 0, x = melange(p[0], q[0], w) + (o * (q[2] - p[2])) / l, z = melange(p[2], q[2], w) - (o * (q[0] - p[0])) / l; Q.push([x, sol ? terrain(x, z) + 0.035 : melange(p[1], q[1], w), z]); }
        }
        f.tube(Q, 0.024, '#d8342c', { cotes: 4, pas: Q.length * 2, trait: false });
        let reste = 1.2;
        for (let k = 1; k < Q.length; k++) {
          reste -= Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][2] - Q[k - 1][2]);
          if (reste < 0 || k === Q.length - 1) { reste = 2.5; f.boule(0.105, '#d8342c', { x: Q[k][0], y: Q[k][1] + 0.07, z: Q[k][2], sy: 0.92 }, 2); }
        }
        const g = aPart(f, 0, 0, 0); g.visible = false; PETITE.fils.push(g); animes.push({ objet: g, maj: () => [] });
      }
      const m = aPart(c, L.x, L.y, L.z); m.visible = false; if (L.fin) m.traverse((q) => { q.receiveShadow = false; }); PETITE.mesh.push(m);
      animes.push({
        objet: m,
        maj(dt, temps, ctxA) {
          if (i === 0 && PETITE.part) {
            // (elle s'en va dès qu'on s'éloigne et que la caméra ne la voit plus, ou qu'on est loin)
            // (son fil part avec elle : ses deux bouts non plus ne se voient pas ; ni l'endroit où elle arrive)
            const A = LIEUX_ABSENTE[PETITE.etape], B = LIEUX_ABSENTE[Math.min(5, PETITE.etape + 1)], j = ctxA.joueur, o = ctxA.oeil;
            const cache = (x, z, loin) => Math.hypot(j.x - x, j.z - z) > loin || (j.x - o.x) * (x - o.x) + (j.z - o.z) * (z - o.z) < 0;
            const F = FILS[PETITE.etape], b = F[F.length - 1];
            if (Math.hypot(j.x - A.x, j.z - A.z) > 4 && cache(A.x, A.z, 26) && cache(b[0], b[1], 14) && cache(B.x, B.z, 26)) { PETITE.part = false; PETITE.etape = Math.min(5, PETITE.etape + 1); }
          }
          m.visible = PETITE.etape === i;
          PETITE.fils[i].visible = m.visible && !(i === 5 && secretTrouve('absente'));
          if (!m.visible || L.fin) return [];
          // au milieu de tous ces immobiles, elle se dandine un instant, puis s'arrête ; de près, plus rien ne bouge : « un, deux, trois, soleil »
          const j = ctxA.joueur, d = Math.hypot(j.x - L.x, j.z - L.z), k = (temps % 3.4) / 1.5, a = d > 5 && d < 40 && k < 1 ? 0.17 * Math.sin(k * PI) * Math.sin(temps * 9) : 0;
          m.rotation.set(a * Math.sin(L.cap), 0, a * Math.cos(L.cap));
          m.position.y = L.y + Math.abs(a) * 0.12;
          // (personne n'est obligé de lire le tableau de la classe : la première fois qu'on la voit de près, le compagnon la remarque)
          if (i === 0 && !PETITE.vue && d < 7.5 && !indiceVu('absente-1') && ctxA.scene && (L.x - j.x) * (j.x - ctxA.oeil.x) + (L.z - j.z) * (j.z - ctxA.oeil.z) > 0) {
            PETITE.vue = 1;
            ctxA.scene(async (jeu) => { if (PETITE.etape === 0 && !PETITE.part) await jeu.dire(jeu.tx('absenteRemarque')[jeu.compagnon], 'compagnon'); });
          }
          return [];
        },
      });
    });
  }

  // ================================================================ LES GENS
  const passants = [];
  {
    const PEAUX = ['#f4d0b0', '#ecc4a0', '#e0b48c', '#f0c8a6'], NOIRC = '#2a2226', BRUNC = '#4a3428', GRISC = '#8a8680', BLANCC = '#d8d4cc';
    const habit = (haut, bas, q) => ({ haut, manches: 'longues', bas: { sorte: 'pantalon', c: bas }, chaussures: '#2f2c30', semelle: '#2f2c30', ...q });
    const rue = (z, e) => { const q = surLigne(ROUTE, enZ(ROUTE, z), e); return [q.x, q.z]; };
    passants.push(
      // ---- la route
      // (doux : sa tournée commence cinq mètres plus loin : l'étal de Sumi, déplacé, reste seul)
      { id: 'factrice', x: rue(DX ? -57 : -62, 1.1)[0], z: rue(DX ? -57 : -62, 1.1)[1], cap: 0.2, ronde: [rue(DX ? -57 : -62, 1.1), rue(-40, 1.1), rue(-20, 1.1), rue(-2, 1.1), rue(-2, -1.0), rue(-20, -0.9), rue(-40, -0.9), rue(DX ? -57 : -62, -0.9)], vitesse: 1.0, attente: [3, 7], tenue: { taille: 1.0, peau: PEAUX[1], cheveux: BRUNC, coiffure: 'queue', chapeau: { sorte: 'casquette', forme: 'facteur', c: '#2c5aa8', c2: '#234a8c' }, haut: '#2f60ae', manches: 'longues', col: '#f4f0e6', cravate: '#2a3560', boutons: '#f2c443', bas: { sorte: 'pantalon', c: '#2c5499' }, chaussures: '#4a3530', semelle: '#33262a', sac: { sorte: 'dos', c: '#8a5a34' }, sacoche: { c: '#f0b93a', c2: '#d9962a' } } },
      { id: 'fermier', x: 4, z: -42.7, cap: PI / 2, ronde: [[4, -42.9], [17.5, -42.9], [17.5, -42.1], [4, -42.1]], vitesse: 0.65, attente: [4, 9], tenue: habit('#6a7a5a', '#5a564e', { taille: 0.98, peau: PEAUX[2], cheveux: BLANCC, coiffure: 'court', chapeau: { sorte: 'paille', c: '#e2c684', c2: '#4a3a2a' }, yeux: 'plisses', tablier: '#4a5a6a' }) },
      // ---- la vieille maison : la grand-mère de la cour ; le dormeur, au milieu des épouvantails
      { id: 'obaachan', x: 5.3, z: -24.2, cap: 2.3, tenue: { taille: 0.88, peau: PEAUX[3], cheveux: BLANCC, coiffure: 'chignon', haut: '#8a7aa0', manches: 'kimono', col: '#f4efe2', bas: { sorte: 'jupe', c: '#5a5468' }, tablier: '#f4ecdc', chaussures: '#c8a868', semelle: '#8a6a3a', yeux: 'plisses' } },
      { id: 'dormeur', x: DORMEUR.x, z: DORMEUR.z, cap: -PI / 2, assis: YV, fixe: true, tenue: { taille: 1.0, peau: '#f0dcc2', cheveux: GRISC, coiffure: 'court', chapeau: { sorte: 'paille', c: '#e2c684', c2: '#3a5a7a' }, haut: '#7a8a9a', manches: 'longues', bas: { sorte: 'pantalon', c: '#5a5a52' }, chaussures: '#4a4a44', semelle: '#33332f', yeux: 'plisses' } },
      // ---- la place, l'atelier
      { id: 'chauffeur', x: 14.2, z: 5.6, cap: -2.2, tenue: habit('#e8ecec', '#3a4456', { taille: 1.04, peau: PEAUX[1], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'casquette', c: '#33507a', c2: '#22304a' }, col: '#33507a' }) },
      { id: 'benevole', x: 12.15, z: -11.35, cap: -1.2, dedans: [0, 23, -19, 0], tenue: { taille: 0.97, peau: PEAUX[0], cheveux: BRUNC, coiffure: 'chignon', haut: '#c86a5a', manches: 'longues', bas: { sorte: 'pantalon', c: '#4a5a74' }, tablier: '#e8dcc0', chaussures: '#e8e4d8', semelle: '#b8b4a8', lunettes: true } },
      // ---- l'école
      { id: 'eleve', x: -60.6, z: 5.9, cap: 1.35, dedans: [-74, -36, -10, 34], tenue: habit('#5a8a7a', '#4a4a56', { taille: 1.05, peau: PEAUX[1], cheveux: NOIRC, coiffure: 'court', col: '#f4f0e6' }) },
      { id: 'danseuse', x: -53.1, z: -24.3, cap: 1.0, dedans: [-70, -30, -40, -4], tenue: { taille: 0.98, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'chignon', haut: '#e8607a', manches: 'kimono', col: '#f8f0e4', bas: { sorte: 'jupe', c: '#e8607a' }, obi: '#f2c443', chaussures: '#c8a868', semelle: '#8a6a3a' } },
      { id: 'touriste', x: -36.6, z: 12.6, cap: -2.2, tenue: habit('#d8a04a', '#4a5f80', { taille: 1.02, peau: PEAUX[0], cheveux: BRUNC, coiffure: 'court', manches: 'courtes', chapeau: { sorte: 'bob', c: '#e8e0cc' }, appareil: true, sac: { sorte: 'dos', c: '#5a7a5a' } }) },
      { id: 'gamin', x: -43.2, z: -2.4, cap: 0.6, ronde: [[-43.2, -2.4], [-38.6, -2.2], [-38.2, 2.6], [-43.4, 2.2]], vitesse: 1.5, attente: [1.5, 4], tenue: { taille: 0.72, peau: PEAUX[0], cheveux: NOIRC, coiffure: 'court', chapeau: { sorte: 'casquette', c: '#4f9a6a' }, haut: '#f2c443', manches: 'courtes', bas: { sorte: 'short', c: '#3a5a94' }, chaussures: '#f4f2ea', semelle: '#c8402c' } },
      { id: 'randonneuse', x: bBaie.x + Math.sin(bBaie.cap) * 2.4 + 0.6, z: bBaie.z + Math.cos(bBaie.cap) * 2.4, cap: bBaie.cap - 1.2, tenue: habit('#7a5a9a', '#4a4a56', { taille: 1.0, peau: PEAUX[1], cheveux: BRUNC, coiffure: 'queue', chapeau: { sorte: 'bob', c: '#b8a0c8' }, sac: { sorte: 'dos', c: '#d8703a' } }) },
    );
  }

  // ================================================================ CE QU'ON PEUT FAIRE
  const comp = (jeu, cle) => jeu.dire(jeu.tx(cle)[jeu.compagnon], 'compagnon');
  const parler = (id) => ({ id, passant: id, verbe: 'parler', action: (jeu) => jeu.dire(jeu.txn(id), id) });
  /** Ceux qui l'ont vue passer (2026-12-30) : après leur phrase, où elle est, là, maintenant ; à chaque nouvel endroit, les uns le disent d'une façon, les autres d'une autre. */
  const DIT = new Map();
  const temoin = async (jeu, id) => {
    if (jeu.secretTrouve('absente')) return;
    const i = Math.min(5, PETITE.etape + (PETITE.part ? 1 : 0)), cle = `${i}-${id}`;
    if (!DIT.has(cle)) DIT.set(cle, [...DIT.keys()].filter((k) => k.startsWith(`${i}-`)).length % 2);
    await jeu.dire(jeu.tx('absenteTemoin')[i][DIT.get(cle)], id);
  };
  const parlerVue = (id) => ({ id, passant: id, verbe: 'parler', action: async (jeu) => { await jeu.dire(jeu.txn(id), id); await temoin(jeu, id); } });
  const debout = () => window.innerHeight > window.innerWidth;
  // (un téléphone tenu couché : peu de hauteur, le texte en bas, les panneaux en haut)
  const couche = () => window.innerHeight <= 430 && !debout();
  const lireTexte = (id, x, z, vers, cle, o = {}) => ({ id, x, z, rayon: 1.3, haut: 1.4, verbe: 'lire', vers, action: (jeu) => jeu.dire(jeu.tx(cle ?? id)), ...o });
  const regarder = (id, x, z, vers, cle, o = {}) => lireTexte(id, x, z, vers, cle, { verbe: 'regarder', ...o });
  /**
   * De plus près : la caméra devant quelqu'un d'assis (ou une poupée), de trois quarts, le voyageur sur le côté de l'image (derrière lui, son dos
   * cachait celui qu'on regarde). q : { x, y (son siège), z, cap } ; o.cote : 1 à sa droite, -1 à sa gauche ; o.d : la distance ; o.range :
   * [x, z], où le voyageur se pousse, si la place manque.
   */
  const dePres = async (jeu, q, faire, o = {}) => {
    const p = debout(), d = (o.d ?? 2.5) * (p ? 1.25 : 1), R = repere(q.x, q.z, q.cap), c = R((o.cote ?? 1) * d * 0.72, 0, d * 0.78);
    if (o.range) jeu.placer(...o.range, Math.atan2(q.x - o.range[0], q.z - o.range[1]));
    jeu.cadrer({ de: [c.x, q.y + (o.haut ?? 0.95), c.z], vers: [q.x, q.y + (o.vise ?? 0.5), q.z], champ: p ? 46 : 38 });
    const r = await faire();
    jeu.cadrer(null);
    return r;
  };
  /** La grand-mère : le soir, ou le matin. */
  const soirOuMatin = async (jeu) => {
    if (!DIT.has(`${Math.min(5, PETITE.etape + (PETITE.part ? 1 : 0))}-obaachan`)) await temoin(jeu, 'obaachan');
    const r = await jeu.choisir(jeu.tx(jeu.estNuit ? 'obaachanMatin' : 'obaachanSoir'), [jeu.t('oui'), jeu.t('non')], 'obaachan');
    if (r !== 0) return;
    await jeu.nuit(!jeu.estNuit);
  };

  /** Le tampon de l'abribus : on s'assoit à la place libre ; un battement de paupières, et le voisin vous regarde. */
  const attendreLeBus = async (jeu, b) => {
    jeu.asseoirSurBanc(b);
    if (jeu.aTampon('abribus')) return;
    // (de face : le voyageur et ses voisins, qui regardent la route ; puis de plus près, quand il rouvre les yeux)
    const p = debout(), zm = (BANC_A.libre - 71.72) / 2;
    jeu.cadrer({ de: [BANC_A.x + (p ? 5.6 : 4.4), 1.75, zm + 1.3], vers: [BANC_A.x, 1.0, zm], champ: p ? 54 : 44 });
    await jeu.attendre(1500);
    await jeu.dire(jeu.tx('busAttente'));
    await jeu.fondu(true);
    voisin[0].visible = false; voisin[1].visible = true;
    jeu.cadrer({ de: [BANC_A.x + (p ? 3.3 : 2.7), 1.3, zm + 0.5], vers: [BANC_A.x, 0.98, zm + 0.02], champ: p ? 46 : 36 });
    await jeu.attendre(450);
    await jeu.fondu(false);
    jeu.son('creux', { force: 0.5 });
    await jeu.attendre(900);
    await jeu.dire(jeu.tx('busVoisin'));
    jeu.cadrer(null);
    await jeu.tampon('abribus');
    await comp(jeu, 'busCompagnon');
  };
  /** Le dormeur, au milieu de la rangée. */
  const reveiller = async (jeu) => {
    if (!REVEIL.fait) {
      const leve = await dePres(jeu, { x: DORMEUR.x, y: YV, z: DORMEUR.z, cap: -PI / 2 }, async () => {
        await jeu.dire(jeu.tx('dormeurDoute'));
        const r = await jeu.choisir(jeu.tx('dormeurQuestion'), jeu.tx('dormeurChoix'));
        if (r !== 0) return false;
        REVEIL.fait = true; jeu.voirIndice('nagoro-dormeur');
        jeu.son('pouf', { force: 0.6 });
        await jeu.attendre(350);
        await jeu.dire(jeu.tx('dormeurReveil'), 'dormeur');
        return true;
      }, { d: 2.7 });
      if (!leve) return;
      if (!jeu.aTampon('engawa')) { await jeu.tampon('engawa'); await comp(jeu, 'engawaCompagnon'); }
      return;
    }
    if (!jeu.aTampon('engawa')) { await jeu.dire(jeu.tx('dormeurReveil'), 'dormeur'); await jeu.tampon('engawa'); await comp(jeu, 'engawaCompagnon'); return; }
    await dePres(jeu, { x: DORMEUR.x, y: YV, z: DORMEUR.z, cap: -PI / 2 }, () => jeu.dire(jeu.txn('dormeur'), 'dormeur'), { d: 2.7 });
  };
  /** L'atelier : trois choix, et l'épouvantail du visiteur prend sa place au bord de la route. */
  const fabriquer = async (jeu) => {
    const r0 = await jeu.choisir(jeu.tx(MIEN.choix ? 'benevoleEncore' : 'benevole'), [jeu.t('oui'), jeu.t('non')], 'benevole');
    if (r0 !== 0) { await jeu.dire(jeu.tx('benevoleNon'), 'benevole'); return; }
    await jeu.dire(jeu.tx('atelierCorps'), 'benevole');
    for (let i = 0; i < 3; i++) { jeu.son('papier', { force: 0.6 }); await jeu.attendre(330); }
    const choix = [];
    for (const q of ['Visage', 'Habit', 'Chapeau']) { choix.unshift(await jeu.choisir(jeu.tx(`atelier${q}`), jeu.tx(`atelier${q}Choix`), 'benevole')); jeu.son(q === 'Visage' ? 'pinceau' : 'papier', { force: 0.7 }); await jeu.attendre(380); }
    const sur = choix.map((n) => (n >= 0 && n <= 2 ? n : 0));
    await jeu.dire(jeu.tx('atelierFini'), 'benevole');
    await jeu.fondu(true);
    faireMien(sur); ecrireCle(CLE_MIEN, sur);
    jeu.cacherVoyageur(true);
    const R = repere(SOCLE.x, SOCLE.z, SOCLE.cap), de = R(0.9, debout() ? 1.75 : 1.5, debout() ? 4.2 : 3.2);
    jeu.cadrer({ de: [de.x, de.y, de.z], vers: [SOCLE.x, 0.88, SOCLE.z], champ: debout() ? 50 : 38 });
    await jeu.attendre(350);
    await jeu.fondu(false);
    jeu.son('oiseau/trouve');
    await jeu.attendre(700);
    await jeu.dire(jeu.tx('atelierPlace'));
    await jeu.fondu(true);
    jeu.cadrer(null); jeu.cacherVoyageur(false);
    await jeu.attendre(250);
    await jeu.fondu(false);
    if (!jeu.aTampon('kobo')) { await jeu.tampon('kobo'); await comp(jeu, 'koboCompagnon'); }
  };
  /** La classe : les sept lettres du visage へのへのもへじ ; à trois d'entre elles, c'est au visiteur de dire laquelle vient. */
  const dessiner = async (jeu) => {
    if (jeu.aTampon('kyoshitsu')) { const r = await jeu.choisir(jeu.tx('henoheEncore'), [jeu.t('oui'), jeu.t('non')]); if (r !== 0) return; }
    VISAGE.n = 0; VISAGE.t = 1;
    await jeu.dire(jeu.tx('henoheIntro'));
    jeu.cacherVoyageur(true);
    jeu.cadrer({ de: [TABLEAU.x + 0.25, TABLEAU.y + 0.06, TABLEAU.z - (debout() ? 3.0 : 2.7)], vers: [TABLEAU.x, TABLEAU.y - (couche() ? 0.17 : 0.02), TABLEAU.z], champ: debout() ? 46 : couche() ? 48 : 36 });
    await jeu.attendre(700);
    const tracer = async () => { VISAGE.n++; VISAGE.t = 0; jeu.son('pinceau', { force: 0.8 }); await jeu.attendre(820); };
    for (let i = 0; i < 4; i++) await tracer();
    for (const [q, bon] of [['Nez', 1], ['Bouche', 0], ['Tour', 2]]) {
      for (;;) {
        const r = await jeu.choisir(jeu.tx(`henohe${q}`), jeu.tx(`henohe${q}Choix`));
        if (r === bon) break;
        jeu.son('oiseau/rate');
        await jeu.dire(jeu.tx('henoheFaux'));
      }
      await tracer();
    }
    jeu.son('oiseau/trouve');
    ecrireCle('baladeHenohe', 1);
    await jeu.attendre(600);
    await jeu.dire(jeu.tx('henoheFini'));
    jeu.cadrer(null); jeu.cacherVoyageur(false);
    if (!jeu.aTampon('kyoshitsu')) { await jeu.tampon('kyoshitsu'); await comp(jeu, 'henoheCompagnon'); }
  };
  /** Le lancer de balles : huit balles ; la jauge va et vient, on lance quand le curseur est dans le vert. */
  const lancerBalles = async (jeu) => {
    const r = await jeu.choisir(jeu.tx('balles'), [jeu.t('oui'), jeu.t('non')]);
    if (r !== 0) return;
    await jeu.dire(jeu.tx(jeu.tactile ? 'ballesConsigneTel' : 'ballesConsigneOrdi'));
    const J = { x: PANIER.x, z: PANIER.z + 2.75 }, p = debout();
    for (;;) {
      jeu.placer(J.x, J.z, PI, YE);
      // (sur un écran en hauteur, serré : le panier et le voyageur entre la jauge et les boutons)
      jeu.cadrer(p ? { de: [PANIER.x + 1.2, YE + 1.45, PANIER.z + 7.2], vers: [PANIER.x + 0.05, YE + 1.17, PANIER.z + 1.2], champ: 30 } : couche() ? { de: [PANIER.x + 2.2, YE + 1.8, PANIER.z + 8.2], vers: [PANIER.x - 0.1, YE + 2.85, PANIER.z], champ: 54 }
        : { de: [PANIER.x + 2.6, YE + 2.1, PANIER.z + 6.2], vers: [PANIER.x - 0.1, YE + 2.15, PANIER.z + 0.4], champ: 47 });
      TIR.vol = []; TIR.actif = true; TIR.jeu = jeu;
      let dedans = 0;
      for (let i = 0; i < 8; i++) {
        TIR.vitesse = 1 + i * 0.09; TIR.t = hasard(i, 4.4) * 0.5; TIR.vise = true;
        jeu.chrono(`<b>${dedans}</b> <small>/ 8</small><span class="tir-piste"><i class="tir-zone"></i><i class="tir-curseur"></i></span><small>${jeu.tx('ballesReste')(8 - i)}</small>`);
        jeu.aide(jeu.tx('ballesAide'));
        const v = await new Promise((fin) => { jeu.capterAppuis(() => { jeu.capterAppuis(null); fin(valeurTir()); }); });
        TIR.vise = false;
        const e = v - 0.5, bien = Math.abs(e) < 0.17, bord = !bien && Math.abs(e) < 0.26;
        jeu.geste('offrir'); jeu.son('caillou', { force: 0.4 });
        // (trop court : elle retombe devant ; trop long : elle passe par-dessus ; presque : elle touche le bord)
        const y1 = PANIER.y + 0.36, bas = YE + 0.08, long = bien ? 0 : bord ? Math.sign(e) * 0.52 : e * 3.6, cx = PANIER.x + (hasard(i, 9) - 0.5) * 0.24;
        TIR.vol[i] = { t: 0, d: bien || bord ? 0.72 : 0.95, de: [J.x + 0.15, YE + 1.35, J.z - 0.25], vers: [cx, bien ? y1 : bord ? PANIER.y + 0.5 : bas, PANIER.z - long], haut: bien ? 1.0 : bord ? 0.95 : 1.75 };
        await jeu.attendre(bien || bord ? 720 : 950);
        if (bien) { dedans++; jeu.son('oiseau/trouve', { force: 0.6 }); TIR.vol[i] = { t: 0, d: 0.2, de: TIR.vol[i].vers, vers: [cx, PANIER.y + 0.1 + (dedans % 4) * 0.05, PANIER.z + (hasard(i, 5) - 0.5) * 0.3], haut: 0 }; }
        else { jeu.son(bord ? 'creux' : 'caillou', { force: 0.4 }); if (bord) TIR.vol[i] = { t: 0, d: 0.5, de: TIR.vol[i].vers, vers: [cx + 0.3, bas, PANIER.z - Math.sign(e) * 1.0], haut: 0.25 }; }
        jeu.geste(null);
        await jeu.attendre(320);
      }
      jeu.aide(null);
      jeu.chrono(`<b>${dedans}</b> <small>/ 8</small>`);
      const avant = lireRecord('nagoroBalles'), record = avant == null || dedans > avant;
      if (record) ecrireRecord('nagoroBalles', dedans);
      jeu.son(dedans >= 4 ? 'oiseau/arrivee' : 'oiseau/top');
      await jeu.attendre(500);
      await jeu.dire(jeu.tx('ballesFin')(dedans, dedans >= 7 ? 0 : dedans >= 4 ? 1 : 2));
      if (avant != null) await jeu.dire(jeu.tx(record ? 'ballesRecord' : 'ballesRecordNon')(record ? dedans : avant));
      jeu.chrono(null);
      if (!jeu.aTampon('taiiku')) { await jeu.tampon('taiiku'); await comp(jeu, 'ballesCompagnon'); }
      const encore = await jeu.choisir(jeu.tx('ballesEncore'), [jeu.t('oui'), jeu.t('non')]);
      if (encore !== 0) break;
    }
    TIR.actif = false; TIR.vol = [];
    jeu.placer(J.x + 0.4, J.z + 0.5, PI, YE);
    jeu.cadrer(null);
  };
  /** La danseuse : quelques pas d'Awa Odori avec elle. */
  const danser = async (jeu) => {
    const r = await jeu.choisir(jeu.tx('danseuse'), [jeu.t('oui'), jeu.t('non')], 'danseuse');
    if (r !== 0) { await jeu.dire(jeu.tx('danseuseNon'), 'danseuse'); return; }
    await jeu.dire(jeu.tx('danseuseOui'), 'danseuse');
    // (la caméra passe devant : le voyageur, la danseuse et la troupe, de face)
    { const D = passants.find((q) => q.id === 'danseuse'), R = repere(D.x, D.z, D.cap), a = R(-1.15, 0, 0), m = R(-0.55, 0, 0), c = R(-0.2, 0, debout() ? 4.3 : 3.9);
      jeu.placer(a.x, a.z, D.cap, YE);
      jeu.cadrer({ de: [c.x, YE + 1.7, c.z], vers: [m.x, YE + 0.85, m.z], champ: debout() ? 58 : 48 }); }
    jeu.danserCompagnon(true);
    for (let k = 0; k < 8; k++) { if (k % 2 === 0) jeu.geste(k % 4 ? 'coucou' : 'victoire'); jeu.son(`oiseau/shamisen${[2, 3, 5, 3, 2, 1, 2, 0][k]}`); await jeu.attendre(430); }
    jeu.geste(null);
    jeu.danserCompagnon(false);
    await jeu.dire(jeu.tx('danseuseFin'), 'danseuse');
    jeu.cadrer(null);
  };
  /** La petite absente, là où elle est : où se tournent ses yeux. */
  const voirAbsente = async (jeu) => {
    const i = PETITE.etape;
    jeu.voirIndice(`absente-${i + 1}`);
    await dePres(jeu, LIEUX_ABSENTE[i], () => jeu.dire(jeu.tx('absente')[i]), { d: LIEUX_ABSENTE[i].d ?? 2.4, haut: 0.85, vise: 0.36, cote: LIEUX_ABSENTE[i].cote, range: LIEUX_ABSENTE[i].range });
    if (i === 0) await comp(jeu, 'absenteCompagnon');
    PETITE.part = true;
  };
  /** Son bureau, dans la classe : vide, ou non. */
  const bureauVide = async (jeu) => {
    if (PETITE.etape < 5) { await jeu.dire(jeu.tx(PETITE.etape || PETITE.part ? 'bureauCherche' : 'bureauVide')); return; }
    if (jeu.secretTrouve('absente')) { await jeu.dire(jeu.tx('bureauFini')); return; }
    const R = repere(ABSENTE.bureau.x, ABSENTE.bureau.z, 0), de = R(-1.35, 0, 2.3);
    jeu.cacherVoyageur(true);
    jeu.cadrer({ de: [de.x, YE + 1.5, de.z], vers: [ABSENTE.bureau.x, YE + 0.85, ABSENTE.bureau.z + 0.1], champ: debout() ? 52 : 38 });
    await jeu.attendre(900);
    await jeu.dire(jeu.tx('bureauRevenue'));
    ABSENTE.ardoise.texte = '全員出席'; lieu.redessiner?.();
    jeu.son('pinceau');
    jeu.cadrer({ de: [TABLEAU.x - 0.4, TABLEAU.y + 0.1, TABLEAU.z - 3.4], vers: [TABLEAU.x + 0.9, TABLEAU.y, TABLEAU.z], champ: debout() ? 56 : 40 });
    await jeu.attendre(1100);
    await jeu.dire(jeu.tx('bureauAppel'));
    jeu.son('cloche');
    await jeu.attendre(500);
    jeu.cadrer(null); jeu.cacherVoyageur(false);
    await comp(jeu, 'bureauCompagnon');
    await jeu.dire(jeu.tx('absenteKoban'));
    await jeu.trouverSecret('absente');
  };

  // la place libre de l'abribus : un banc comme les autres, qui donne le tampon
  const bBus = { de: [BANC_A.x, BANC_A.libre - 0.05], a: [BANC_A.x, BANC_A.libre + 0.05], y: BANC_A.y, cap: PI / 2, vue: PI - 0.5 };   // (adossé au mur : la caméra devant, vers les voyageurs)
  bancs.push(bBus);
  bancs.push({ de: [X_V, PLACE_V.z - 0.05], a: [X_V, PLACE_V.z + 0.05], y: YV + 0.055, cap: -PI / 2, vue: PI + 0.5 });
  const iBancs = interactionsBancs(bancs);
  { const it = iBancs[bancs.indexOf(bBus)]; it.tampon = 'abribus'; it.action = (jeu) => attendreLeBus(jeu, bBus); }

  const interactions = [
    ...['factrice', 'fermier', 'chauffeur', 'eleve', 'touriste', 'gamin', 'randonneuse'].map(parlerVue),
    { id: 'obaachan', passant: 'obaachan', verbe: 'parler', action: soirOuMatin },
    { id: 'dormeur', passant: 'dormeur', verbe: 'regarder', tampon: 'engawa', action: reveiller },
    { id: 'benevole', passant: 'benevole', verbe: 'parler', tampon: 'kobo', action: fabriquer },
    { id: 'danseuse', passant: 'danseuse', verbe: 'parler', action: danser },
    { id: 'kokuban', x: TABLEAU.x, z: 18.9, rayon: 1.5, haut: 1.5, verbe: 'regarder', vers: [TABLEAU.x, TABLEAU.z], tampon: 'kyoshitsu', action: dessiner },
    { id: 'tamaire', x: PANIER.x, z: PANIER.z + 1.5, rayon: 1.6, haut: 1.5, verbe: 'lancer', vers: [PANIER.x, PANIER.z], tampon: 'taiiku', action: lancerBalles },
    // ---- les épouvantails de la véranda, un à un
    ...RANGEE.map(([z, cle]) => ({ id: `rangee-${cle}`, x: X_V - 1.15, z, rayon: 0.75, haut: 1.3, verbe: 'regarder', vers: [X_V, z], action: (jeu) => dePres(jeu, { x: X_V, y: YV, z, cap: -PI / 2 }, () => jeu.dire(jeu.tx(`rangee_${cle}`))) })),
    // ---- le secret : la petite, là où elle est ; son bureau
    ...LIEUX_ABSENTE.slice(0, 5).map((L, i) => ({ id: `absente-${i}`, x: L.ou[0], z: L.ou[1], rayon: 1.3, haut: L.y + 0.9, verbe: 'regarder', vers: [L.x, L.z], si: () => PETITE.etape === i && !PETITE.part, action: voirAbsente })),
    { id: 'bureau', x: BUREAU.x - 1.1, z: BUREAU.z - 0.3, rayon: 1.1, haut: 1.2, verbe: 'regarder', vers: [BUREAU.x, BUREAU.z - 0.3], action: bureauVide },
    // ---- ce qu'on lit
    lireTexte('arret', -17.3, -67.0, [-18.1, -67.2]),
    lireTexte('champ', 3.2, YT_ZC() + 1.05, [3.2, YT_ZC()]),
    lireTexte('registre', 11.4, SALLE_A[2] + 1.35, [11.4, SALLE_A[2]]),
    lireTexte('histoire', -56.6, HALL[2] + 1.05, [-56.6, HALL[2]]),
    lireTexte('village', repere(-34.0, 10.4, 2.5)(0, 0, 1.15).x, repere(-34.0, 10.4, 2.5)(0, 0, 1.15).z, [-34.0, 10.4]),
    lireTexte('barrage', DAM_VUE.x, DAM_VUE.z, [surLigne(ROUTE, BAIE.s1 - 4.6, -(BAIE.large - 0.4)).x, surLigne(ROUTE, BAIE.s1 - 4.6, -(BAIE.large - 0.4)).z]),
    // ---- ce qu'on regarde
    regarder('poteau', POTEAU.x - 1.2, POTEAU.z, [POTEAU.x, POTEAU.z]),
    regarder('mien', SOCLE.x + Math.sin(SOCLE.cap) * 1.35, SOCLE.z + Math.cos(SOCLE.cap) * 1.35, [SOCLE.x, SOCLE.z], null, { action: (jeu) => jeu.dire(jeu.tx(MIEN.choix ? 'mien' : 'mienVide')) }),
    regarder('epouvantail', -0.35, YT_ZC() + 1.0, [-0.6, -46.4], null, { x: 1.4 }),
    regarder('mariage', SALLE_G[0] + 4.35, (SALLE_G[2] + SALLE_G[3]) / 2, [SALLE_G[0], (SALLE_G[2] + SALLE_G[3]) / 2]),
    regarder('corde', -54.4, SALLE_G[3] - 2.55, [-54.4, SALLE_G[3] - 1.5]),
    regarder('gouter', 12.6, 16.8, [12.6, 18.4]),
    regarder('tetes', SALLE_A[1] - 1.15, -6.9, [SALLE_A[1], -6.9]),
    regarder('coureurs', -41.95, 9.3, [-41.95, 12]),
    regarder('pecheurT', surLigne(ROUTE, BAIE.s1 - 1.6, -(BAIE.large - 2.0)).x, surLigne(ROUTE, BAIE.s1 - 1.6, -(BAIE.large - 2.0)).z, [surLigne(ROUTE, BAIE.s1 - 1.6, -(BAIE.large - 0.75)).x, surLigne(ROUTE, BAIE.s1 - 1.6, -(BAIE.large - 0.75)).z]),
    regarder('chantier', surLigne(ROUTE, S_NORD + 0.35).x, surLigne(ROUTE, S_NORD + 0.35).z, [surLigne(ROUTE, S_NORD - 2).x, surLigne(ROUTE, S_NORD - 2).z]),
    regarder('chantierSud', surLigne(ROUTE, S_SUD - 0.35).x, surLigne(ROUTE, S_SUD - 0.35).z, [surLigne(ROUTE, S_SUD + 2).x, surLigne(ROUTE, S_SUD + 2).z]),
    ...iBancs,
  ];
  /** Les bêtes : le chat de la véranda de l'atelier, le shiba de la maison bleue. */
  const actionBete = async (jeu, b) => jeu.dire(jeu.tx(b.id) || jeu.tx(b.sorte));

  // (le temps vivant : où quelque chose peut remuer dans l'eau près du pont ; jamais sur un rocher, ni sous le tablier)
  const pointsPont = [];
  for (let z = PONT.z - 26; z <= PONT.z + 26; z += 1.4) for (const e of [-2.4, 0, 2.4]) {
    const q = surLigne(RIVIERE, enZ(RIVIERE, z), e);
    if (Math.abs(q.z - PONT.z) > 3.6 && rochersPont.every(([x, zz, rr]) => Math.hypot(q.x - x, q.z - zz) > rr + 0.9)) pointsPont.push([q.x, q.z]);
  }
  // (ce qui cache l'eau, du pont : les poteaux de sa rambarde, ses deux lampadaires, ses quatre dés, le pêcheur de tissu : [x, z, rayon, bas, haut])
  const poteauxPont = [[-16.4, PONT.z - PONT.demi + 0.42, 0.35, 0, 1.5]];
  for (const s of [-1, 1]) {
    const z = PONT.z + s * (PONT.demi + 0.08), cx = (PONT.x0 + PONT.x1) / 2;
    for (const [a, b] of [[PONT.x1 + 0.1, cx], [cx, PONT.x0 - 0.1]]) { const n = Math.round(Math.abs(a - b) / 2.1); for (let j = 0; j <= n; j++) poteauxPont.push([a + ((b - a) * j) / n, z, 0.11, -0.2, 1.15]); }
    for (const x of [PONT.x0 - 0.2, PONT.x1 + 0.2]) poteauxPont.push([x, z, 0.3, -0.2, 1.2]);
  }
  for (const x of [-9.5, -21.5]) poteauxPont.push([x, PONT.z + PONT.demi + 0.08, 0.08, -0.2, 2.9]);
  const D0 = surLigne(ROUTE, S_NORD + 6, 0.2), depart = DX ? { x: -15.3, z: -80, cap: 0.125 } : { x: D0.x, z: D0.z, cap: D0.cap };
  const lieu = {
    ...infos, textes: TEXTES,
    objets, monde, terrain, etiquettes, passants, fontaines: fontaine ? fontaine.eaux() : [], daims: [], interactions, actionDaim: null, vapeurs: [], bancs, lumieres, actionBete, animes, courants,
    // (la saison du lieu : le printemps, les cerisiers en fleur, comme dans la vidéo du propriétaire ; le calendrier magique la change le temps de la visite, 2026-12-30)
    saison: 'printemps',
    secret: 'absente', marchand: MARCHAND,
    // (dans le carnet, une fois qu'on l'a vue : où regardaient ses yeux)
    piste: () => { const i = PETITE.etape - (PETITE.part ? 0 : 1); return i < 0 ? null : ['absentePiste', Math.min(4, i)]; },
    // (les talents en balade, talents.js : des endroits inventés pour le jeu)
    talents: [{ id: 'kon', x: 10.6, z: 1.4 }, { id: 'chapu', x: 19.9, z: -1.9 }, { id: 'fuwa', x: -37.4, z: -9.8, ry: PI / 2 }],
    // le concours de fête (concours.js) : l'estrade au sud de la cour de l'école, tournée vers le pont d'où l'on arrive
    concours: { x: -42.6, z: 30.4, cap: PI },
    // Sumi : de l'autre côté de la route, en face de l'abribus, sa toile tournée vers ceux qui arrivent ; son tableau : la factrice
    // (doux : un peu plus loin dans le renfoncement, pour qu'on voie tout l'étal depuis l'arrivée, sous le cerisier)
    peintre: DX ? { x: -8.4, z: -66.4, cap: -2.6, tableau: 'haitatsu' } : { x: -8.1, z: -71.4, cap: -2.2, tableau: 'haitatsu' },
    sons: ['papier', 'pinceau', 'creux', 'caillou', 'cloche', 'pouf', 'oiseau/top', 'oiseau/arrivee', 'oiseau/rate', 'oiseau/trouve', 'oiseau/shamisen0', 'oiseau/shamisen1', 'oiseau/shamisen2', 'oiseau/shamisen3', 'oiseau/shamisen5'],
    // (les feux d'artifice : au sud-est, là où la vallée s'ouvre et où la crête est la plus basse ; la hauteur part du versant, 57 m)
    feux: { x: 130, y: 0, z: 170, large: 120, haut: [46, 84], echelle: 2.2, loin: 200 },
    betes: {
      chats: [{ id: 'chatAtelier', x: 3.7, z: -13.6, cap: 2.2, robe: 'roux', dort: true }, { id: 'chatEcole', x: -49.6, z: 8.9, cap: 1.2, robe: 'pie' }],
      chiens: [{ id: 'shiba', x: 9.2, z: 21.8, cap: -1.2 }],
      papillons: [[-2, -56], [3, -44], [4.5, -30], [-38, 20], [-50, -2], [12, 12]],
      milans: [{ x: -10, z: -20, r: 44, h: 62, sens: 1 }, { x: -40, z: 40, r: 30, h: 52, sens: -1 }],
      herons: [[[-27.2, -44], [-15.2, 16]]],
    },
    // (le style doux : le gravier et la terre battue du village, beige rosé, comme sur les planches de la refonte)
    aspectSol: ctx.perso?.doux ? (x, z, h) => { const [c, m] = aspectSol(P, x, z, h); return [m === M.sable ? ROSE[c] ?? c : c, m]; } : (x, z, h) => aspectSol(P, x, z, h),
    solDetaille,
    etendue: ETENDUE,
    vent: { dir: [0.5, 0.75], force: 0.5 }, oiseaux: ['uguisu', 'milan'], ambiances: ['riviere'],
    // Un Japon vivant (vie.js, 2026-12-23 ; en essai) : le soleil se couche derrière l'école, la pluie du printemps passe, chacun a son toit ; la rivière, sous le pont, a
    // un habitant qu'on ne voit presque jamais (une scène imaginée pour le jeu, pas une légende du village)
    vivant: {
      climat: { printemps: { clair: 4, nuageux: 1.5, averse: 3, vent: 2 } },
      lumiere: { couchant: [-1, 0.12], levant: [1, -0.3], bas: 14 },
      gens: ['factrice', 'fermier', 'gamin', 'touriste', 'randonneuse', 'chauffeur'],
      // (sous un vrai toit, jamais devant une porte : l'abribus, l'avant-toit de la vieille maison, la véranda de l'atelier, le porche de l'école, l'avant-toit du gymnase)
      abris: [
        { x: -19.3, z: -70.4, cap: PI / 2 }, { x: -19.3, z: -73.6, cap: PI / 2 }, { x: 6.3, z: -37.3, cap: -PI / 2 }, { x: 6.3, z: -24.6, cap: -PI / 2 },
        { x: 8.0, z: -5.8, cap: -PI / 2 }, { x: 7.8, z: -13.9, cap: -PI / 2 }, { x: -52.3, z: 7.0, cap: PI / 2, qui: ['gamin', 'touriste'] }, { x: -53.2, z: 5.2, cap: PI / 2, qui: ['gamin', 'touriste'] },
        { x: -47.7, z: -17, cap: PI / 2, qui: ['gamin', 'touriste'] },
      ],
      ponts: [[PONT.x0, PONT.x1, PONT.z - PONT.demi - 0.3, PONT.z + PONT.demi + 0.3, 0.3]],
      poteaux: poteauxPont,
      curiosites: [{ x0: PONT.x0, x1: PONT.x1, z0: PONT.z - 3, z1: PONT.z + 3, vers: pointsPont, y: Y_EAU }],
      kappa: { points: pointsPont, y: Y_EAU, secteur: (x, z) => x > PONT.x0 - 2 && x < PONT.x1 + 2 && Math.abs(z - PONT.z) < 5 },
      sec: (x, z, r) => dans(PLACE, x, z, r) && Math.hypot(x - MARCHAND.x, z - MARCHAND.z) < 2,
    },
    brume: DX ? [70, 1000] : [170, 1500],
    // (le cadre du style doux : la caméra plus basse, le ciel et les versants entrent dans l'image du téléphone)
    cadre: DX ? CADRE : null,
    flou: [130, 520],
    // (une matinée d'avril à 900 m : une lumière claire, un ciel pâle au-dessus des crêtes)
    soleil: [-0.42, 0.7, -0.5],
    jour: { lumiere: { ciel: '#cfe2f6', sol: DX ? '#ecdcc0' : '#d8dcae', ambiance: 1.5, soleil: '#fff2d8', force: 2.7 }, ...(ctx.perso?.doux ? { cielHaut: '#3a97f0', horizon: '#d8effc' } : { cielHaut: '#6fa8dc', horizon: '#e2eef2' }) },
    depart,
    photos: {
      heros: { x: 0.6, z: -1.5, cap: 0.35, lacet: PI + 0.9, tangage: 0.14, distance: 5.6 },
      perso: { x: depart.x, z: depart.z, cap: depart.cap, lacet: 0, tangage: 0.12, distance: 4.4 },
    },
    nPoupees,
    boiteBasse: true,
  };
  return lieu;
}
/** Le bord de la clôture du champ (pour se placer devant). */
function YT_ZC() { return CHAMP[3] + 0.3; }

// ---------------------------------------------------------------- Les poupées de tissu (かかし)
// Grandeur nature, comme les vraies : une charpente de bois, du papier journal, de vieux habits, une tête de tissu rembourrée dont le nez est
// pincé par quelques points. Les mêmes proportions que les passants (personnages.js), mais un visage de toile écrue, des yeux cousus, une
// bouche de fil, des gants de coton. Tout est fondu dans le décor (des pièces d'atelier, pas des personnages animés).
const TOILE = ['#f2e6d2', '#efe0c8', '#f5ead9', '#ecdcc2'], FIL = '#3a2c2a', FIL_ROUGE = '#b04a42', GANT = '#f4f1e8', FICELLE = '#b08a5a', PAILLE = '#dcc07c';
/** Des motifs de tissu (la couleur d'un triangle, d'après son centre dans le repère de la pièce). */
// (motif : la même étoffe pour les poupées sculptées du style doux, [le genre, le pas, ses couleurs] : etoffe)
const carreaux = (c1, c2, t = 0.07) => Object.assign((x, y, z) => ((Math.floor((Math.atan2(x, z) * 0.17) / t + 99) + Math.floor(y / t + 99)) % 2 ? c1 : c2), { motif: ['carreaux', t * 1.3, c1, c2] });
const rayures = (c1, c2, t = 0.06) => Object.assign((x, y) => (Math.floor(y / t + 99) % 2 ? c1 : c2), { motif: ['rayures', t * 1.25, c1, c2] });
const fleurs = (c, ...q) => Object.assign((x, y, z) => { const h = hasard(Math.round(x * 31), Math.round(y * 29 + z * 17)); return h > 0.62 ? q[Math.floor(h * 97) % q.length] : c; }, { motif: ['fleurs', 0, c, ...q] });
const rapiece = (...q) => Object.assign((x, y, z) => q[Math.floor(hasard(Math.floor(Math.atan2(x, z) * 1.6 + 9), Math.floor(y * 8 + 40)) * q.length)], { motif: ['pieces', 0.13, ...q] });
/** La couleur unie d'un habit (pour les manches et les jambes, trop fines pour un motif). */
const unie = (c) => (typeof c === 'function' ? c(0.02, 0.01, 0.1) : c);

// Les bras, du côté droit (x > 0), dans le repère du buste : l'épaule, puis [le coude, la main]
const BRAS = {
  bas: [[0.262, 0.6, 0.0], [0.262, 0.44, 0.05]],
  genoux: [[0.262, 0.62, 0.07], [0.12, 0.52, 0.235]],
  devant: [[0.258, 0.63, 0.09], [0.1, 0.62, 0.26]],
  tenir: [[0.262, 0.63, 0.1], [0.2, 0.62, 0.27]],
  croises: [[0.256, 0.61, 0.09], [-0.05, 0.64, 0.22]],
  haut: [[0.4, 0.9, 0.06], [0.425, 1.13, 0.14]],
  coucou: [[0.37, 0.84, 0.05], [0.47, 1.07, 0.08]],
  tirer: [[0.2, 0.66, 0.16], [0.05, 0.66, 0.34]],
  ecarte: [[0.38, 0.76, 0.0], [0.56, 0.76, 0.02]],
  joue: [[0.27, 0.64, 0.1], [0.2, 0.8, 0.24]],
};

/**
 * Une poupée dans l'atelier a, debout en x, y, z (y : le sol, ou le dessus du siège si T.assis), tournée vers cap. T :
 * - taille (1 : un adulte ; 0,7 : un enfant), assis (true ; 'terre' : les jambes devant, à plat), penche (le buste en avant, rad), cote (sur le
 *   côté), tete [rx, ry, rz], bras : le nom d'une pose de BRAS, ou [gauche, droite] ;
 * - haut, bas, jupe, yukata, tablier, gilet, obi, echarpe, gants, chaussures ; chapeau { sorte, c, c2 } ; cheveux, coiffure ;
 * - yeux ('boutons', 'fermes', 'ronds'), bouche ('sourire', 'ronde', 'droite'), lunettes, moustache ;
 * - sac ('dos' | 'randoseru', sacC), porte : ce qu'elle tient ('canne', 'houe', 'canneAPeche', 'fagot', 'citrouille', 'livre', 'balai', 'bebe').
 */
function poupee(k, a, x, y, z, cap, T = {}) {
  // (doux, le style doux, 2026-12-22 : les mêmes poupées de tissu, plus rondes — la tête, les épaules, les moufles à pouce, les gros souliers —, une frange
  // de laine, des yeux ovales, un képi gonflé pour le facteur)
  const { THREE } = k, doux = !!k.doux, leger = !!k.leger, N = (n) => (leger ? Math.max(5, Math.round(n * 0.42)) : n), t = T.taille ?? 1, g = T.graine ?? hasard(x * 3.1 + 7, z * 2.7 - 3), V = (q) => new THREE.Vector3(...q);
  const m4 = (p, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
  const y0 = T.assis ? y + (0.07 - 0.42) * t : y;
  const racine = m4([x, y0, z], 0, cap, 0, t);
  const buste = racine.clone().multiply(m4([0, 0.45, 0], T.penche || 0, 0, T.cote || 0)).multiply(m4([0, -0.45, 0]));
  const [tx, ty, tz] = T.tete || [0.04 + (g - 0.5) * 0.12, (hasard(g, 3) - 0.5) * 0.5, (hasard(g, 5) - 0.5) * 0.26];
  const tete = buste.clone().multiply(m4([0, 0.83, 0], tx, ty, tz));
  /** Une pièce : sa forme, son repère (racine, buste ou tête), sa pose dans ce repère, sa couleur ou son motif. */
  const mettre = (R, geo, c, o = {}) => {
    if (a.muet) return;
    const q = geo.index ? geo.toNonIndexed() : geo, p = q.attributes.position;
    if (o.deformer) for (let i = 0; i < p.count; i++) p.setXYZ(i, ...o.deformer(p.getX(i), p.getY(i), p.getZ(i)));
    let couleurs = null;
    if (typeof c === 'function') {
      couleurs = [];
      for (let i = 0; i < p.count; i += 3) couleurs.push(c((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3));
    }
    const L = new THREE.Matrix4().compose(V([o.x || 0, o.y || 0, o.z || 0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    q.applyMatrix4(R.clone().multiply(L));
    a.piece(q, couleurs ? couleurs[0] : c, { couleurs: couleurs || undefined, trait: o.trait, nuance: o.nuance ?? 0.045 });
  };
  const vers = (R, q) => V(q).applyMatrix4(R).toArray();
  // (un atelier muet, chantier.js : rien à tailler, seulement où sont ses mains et sa tête)
  const M = !!a.muet, ovale = (R, r, c, o, n = 10) => M || mettre(R, new THREE.SphereGeometry(r, N(doux ? n + 3 : n), Math.max(leger ? 3 : 4, Math.round(N(doux ? n + 3 : n) * 0.7))), c, o);
  const boite = (R, l, h, p, c, o) => M || mettre(R, new THREE.BoxGeometry(l, h, p), c, o);
  const cyl = (R, rh, rb, h, n, c, o, ny = 1) => M || mettre(R, new THREE.CylinderGeometry(rh, rb, h, N(n), ny), c, o);
  const baton = (R, p, q, r, c, n = 5, trait = true) => a.baton(vers(R, p), vers(R, q), r * t, c, n, { trait });
  const peau = TOILE[Math.floor(g * 97) % TOILE.length], haut = T.haut ?? '#8a9ab0', bas = T.bas ?? '#4a4e5a', cb = unie(bas), ch = unie(haut);
  const chaussures = T.chaussures ?? '#3a3a40', kimono = !!T.yukata;

  if (doux && SCULPTURES) return porter(habiller({ k, a, T, t, g, leger, racine, buste, tete, vers, mettre, baton, haut, bas, chaussures, kimono, peau }));

  // ---- les jambes : debout, assises (le genou plié), ou devant soi, à plat
  for (const s of [-1, 1]) {
    const P0 = [s * 0.088, 0.44, 0], [P1, P2, F] = T.assis === 'terre' ? [[s * 0.12, 0.43, 0.24], [s * 0.135, 0.4, 0.45], [s * 0.135, 0.44, 0.5]]
      : T.assis ? [[s * 0.105, 0.435, 0.235], [s * 0.11, 0.17, 0.265], [s * 0.112, 0.13, 0.3]] : [[s * 0.095, 0.25, T.pas ? s * 0.07 : 0.012], [s * 0.098, 0.08, T.pas ? s * 0.12 : 0], [s * 0.1, 0.052, 0.035 + (T.pas ? s * 0.12 : 0)]];
    if (!(kimono && !T.assis)) a.tronc([P0, P1, P2].map((q) => vers(racine, q)), (doux ? [0.084, 0.076, 0.07] : [0.078, 0.068, 0.06]).map((r) => r * t), cb, N(doux ? 10 : 7));
    if (doux && !leger) { const plat = T.assis === 'terre', h = plat ? [0, 0.004, 0.03] : [0, -0.026, 0.004]; ovale(racine, 0.092, '#4a3a34', { x: F[0] + h[0], y: F[1] + h[1], z: F[2] + h[2], sy: 0.26, sz: 1.4, rx: plat ? -1.2 : 0 }, 9); }
    ovale(racine, doux ? 0.09 : 0.082, chaussures, { x: F[0], y: F[1], z: F[2], sx: 0.92, sy: 0.64, sz: 1.35, rx: T.assis === 'terre' ? -1.2 : 0 }, 8);
  }
  // ---- le bas : le pantalon, la jupe, la longue robe du yukata ; assis, le tissu qui couvre les cuisses
  if (kimono) {
    if (T.assis) ovale(racine, 0.235, haut, { y: 0.44, z: 0.1, sy: 0.5, sz: 1.12 }, 10);
    else mettre(racine, new THREE.CylinderGeometry(0.185, 0.2, 0.42, leger ? 8 : 12, 3), haut, { y: 0.31, sz: 0.88 });
  } else if (T.jupe) {
    if (T.assis) ovale(racine, 0.24, T.jupe, { y: 0.45, z: 0.1, sy: 0.46, sz: 1.14 }, 10);
    else mettre(racine, doux ? new THREE.CylinderGeometry(0.206, 0.285, 0.25, N(20), leger ? 1 : 2) : new THREE.CylinderGeometry(0.17, 0.27, 0.25, 12, 2), T.jupe, { y: 0.4 });
  } else if (doux) cyl(racine, 0.17, 0.184, 0.16, 16, bas, { y: 0.435, sz: 0.94 });
  else cyl(racine, 0.188, 0.196, 0.16, 12, bas, { y: 0.465, sz: 0.94 });
  // ---- le buste, les épaules, rembourrés de papier journal (un peu bosselés) ; le cou serré par une ficelle
  const bosses = (px, py, pz) => { const r = 1 + 0.05 * Math.sin(px * 23 + g * 9) * Math.cos(py * 19 + g * 5); return [px * r, py, pz * r]; };
  mettre(buste, new THREE.CylinderGeometry(doux ? 0.162 : 0.158, doux ? 0.2 : 0.192, 0.35, N(doux ? 18 : 12), leger ? 2 : 4), haut, { y: 0.6, sz: 0.92, deformer: bosses });
  ovale(buste, doux ? 0.164 : 0.16, haut, { y: doux ? 0.765 : 0.77, sy: doux ? 0.56 : 0.46, sz: 0.92 }, doux ? 14 : 10);
  cyl(buste, 0.062, 0.068, 0.1, 8, peau, { y: 0.83 });
  if (!leger) cyl(buste, 0.074, 0.074, 0.022, 8, FICELLE, { y: 0.842, trait: false });
  if (T.paille && !leger) for (let i = 0; i < 5; i++) { const u = (i / 5) * 2 * PI + g * 6; baton(buste, [Math.sin(u) * 0.06, 0.85, Math.cos(u) * 0.06], [Math.sin(u) * 0.15, 0.8 + 0.03 * (i % 2), Math.cos(u) * 0.15], 0.006, PAILLE, 3, false); }
  if (kimono) { cyl(buste, 0.178, 0.186, 0.1, 12, T.obi || '#c8402c', { y: 0.555, sz: 0.94 }); for (const s of [-1, 1]) boite(buste, 0.045, 0.22, 0.018, T.col || '#f4f0e6', { x: s * 0.038, y: 0.71, z: 0.158, rz: s * 0.42, trait: false }); if (!T.assis) boite(buste, 0.19, 0.1, 0.06, T.obi || '#c8402c', { y: 0.565, z: -0.185 }); }
  else if (T.col) for (const s of [-1, 1]) boite(buste, 0.075, 0.05, 0.02, T.col, { x: s * 0.05, y: 0.795, z: 0.13, rz: s * 0.5, rx: -0.5, trait: false });
  if (T.boutons && leger) { /* (trop petits au loin) */ } else if (T.boutons && doux && T.croise) {
    // (le facteur : la veste croisée, deux rangs de boutons dorés, la cravate entre les revers)
    for (const s of [-1, 1]) for (const dy of [0.68, 0.605, 0.53]) ovale(buste, 0.017, T.boutons, { x: s * 0.055, y: dy, z: 0.158 + (0.68 - dy) * 0.08, sz: 0.6, trait: false }, 6);
    boite(buste, 0.034, 0.09, 0.014, '#2a2f4a', { y: 0.755, z: 0.158, rx: -0.2, trait: false }); ovale(buste, 0.021, '#2a2f4a', { y: 0.797, z: 0.15, sz: 0.7, trait: false }, 6);
    for (const s of [-1, 1]) boite(buste, 0.05, 0.15, 0.012, T.revers, { x: s * 0.056, y: 0.752, z: 0.15, rz: s * 0.42, rx: -0.22, trait: false });
  } else if (T.boutons) for (const dy of [0.68, 0.6, 0.52]) cyl(buste, 0.014, 0.014, 0.012, 8, T.boutons, { y: dy, z: 0.172 + (0.68 - dy) * 0.07, rx: PI / 2, trait: false });
  if (T.gilet) { mettre(buste, new THREE.CylinderGeometry(0.172, 0.203, 0.32, 12, 1, true, 0.24, 2 * PI - 0.48), T.gilet, { y: 0.61, sz: 0.96 }); ovale(buste, 0.172, T.gilet, { y: 0.765, z: -0.008, sy: 0.42, sz: 0.94 }, 10); }
  if (T.bandes) for (const s of [-1, 1]) boite(buste, 0.035, 0.3, 0.014, T.bandes, { x: s * 0.085, y: 0.62, z: 0.182, rx: -0.09, trait: false });
  if (T.tablier) { const q = T.jupe ? 0.03 : 0; if (T.assis) ovale(racine, 0.21 + q, T.tablier, { y: 0.47, z: 0.13, sx: 0.86, sy: 0.44, sz: 1.06 }, 10); else mettre(racine, new THREE.CylinderGeometry(0.205, 0.235 + q * 1.4, 0.34, 10, 2, true, -0.9, 1.8), T.tablier, { y: 0.42 }); cyl(buste, 0.196, 0.196, 0.035, 12, unie(T.tablier), { y: 0.57, sz: 0.96 }); mettre(buste, new THREE.CylinderGeometry(0.176, 0.2, 0.2, 8, 1, true, -0.62, 1.24), T.tablier, { y: 0.66, sz: 0.98 }); }
  if (T.echarpe) { mettre(buste, new THREE.TorusGeometry(0.108, 0.048, leger ? 4 : 6, leger ? 7 : 12), T.echarpe, { y: 0.835, rx: PI / 2 }); boite(buste, 0.085, 0.2, 0.03, unie(T.echarpe), { x: 0.06, y: 0.7, z: 0.18, rz: 0.12, rx: -0.08 }); }

  // ---- les bras : la manche, la main de coton blanc et son poignet serré
  const poses = Array.isArray(T.bras) ? T.bras : T.bras ? [T.bras, T.bras] : T.porte === 'houe' ? [[[0.22, 0.66, 0.12], [0.02, 0.72, 0.21]], [[0.25, 0.62, 0.12], [0.09, 0.56, 0.3]]]
    : T.porte === 'deuxCannes' ? ['tenir', 'tenir'] : T.porte === 'canne' ? [null, 'tenir'] : T.porte === 'canneAPeche' ? ['tenir', 'tirer'] : T.porte === 'balai' ? [[[0.22, 0.68, 0.12], [0.06, 0.74, 0.22]], [[0.25, 0.62, 0.12], [0.06, 0.55, 0.27]]]
      : ['citrouille', 'livre', 'ballon'].includes(T.porte) ? ['devant', 'devant'] : T.porte === 'fagot' ? ['tenir', 'tenir'] : [null, null], mains = [];
  [-1, 1].forEach((s, i) => {
    const def = T.assis ? 'genoux' : 'bas', [C, H] = (Array.isArray(poses[i]) ? poses[i] : BRAS[poses[i] || def]).map(([px, py, pz]) => [px * s, py, pz]);
    const E = [s * 0.19, 0.765, 0], lm = 0.85, Hm = C.map((v, j) => v + (H[j] - v) * lm);
    a.tronc([E, C, Hm].map((q) => vers(buste, q)), (doux ? [0.074, 0.07, 0.062] : [0.07, 0.062, 0.054]).map((r) => r * t), ch, N(doux ? 10 : 7));
    if (doux && !leger) { ovale(buste, 0.077, ch, { x: E[0], y: E[1] - 0.004, z: E[2] }, 8); const v = [H[0] - C[0], H[1] - C[1], H[2] - C[2]], l = Math.hypot(...v) || 1; ovale(buste, 0.03, T.gants ?? GANT, { x: H[0] - s * 0.045, y: H[1] + 0.018 - (v[1] / l) * 0.02, z: H[2] + 0.03 }, 5); }
    if (kimono) ovale(buste, 0.12, haut, { x: (C[0] + H[0]) / 2, y: (C[1] + H[1]) / 2 - 0.05, z: (C[2] + H[2]) / 2, sx: 0.62, sy: 1.05, sz: 0.9 }, 8);
    ovale(buste, doux ? 0.069 : 0.06, T.gants ?? GANT, { x: H[0], y: H[1], z: H[2], sx: 0.9 }, 8);
    mains.push(H);
  });

  // ---- la tête : un sac de toile rembourré, plus étroit au menton, posé sur le cou
  const RT = 0.275, forme = (px, py, pz) => { const u = py / RT, e = u < 0 ? 1 - 0.16 * u * u : 1 - 0.04 * u * u, b = 1 + (doux ? 0.012 : 0.022) * Math.sin(px * 17 + g * 20) * Math.cos(py * 13 + pz * 11); return [px * e * b, py * 1.03 * b, pz * e * b * 0.96]; };
  const CT = 0.25;                                                     // (le milieu de la tête, au-dessus du cou)
  mettre(tete, new THREE.SphereGeometry(RT, N(doux ? 24 : 16), leger ? 8 : doux ? 17 : 11), peau, { y: CT, deformer: forme, nuance: 0.03 });
  /** Le point du visage dans la direction (u : à droite, v : en haut, en radians), e mètres devant la toile, et sa pose tournée vers dehors. */
  const visage = (u, v, e = 0.004) => {
    const d = [Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)], q = forme(d[0] * RT, d[1] * RT, d[2] * RT);
    return { x: q[0] + d[0] * e, y: CT + q[1] + d[1] * e, z: q[2] + d[2] * e, ry: u, rx: -v };
  };
  const fil = (pts, r, c) => a.tube(pts.map(([u, v]) => { const q = visage(u, v, 0.003); return vers(tete, [q.x, q.y, q.z]); }), r * t, c, { cotes: leger ? 3 : 4, pas: leger ? pts.length - 1 : pts.length * 2, trait: false });
  const yeux = T.yeux ?? (g > 0.72 ? 'fermes' : 'boutons');
  for (const s of [-1, 1]) {
    const u = s * 0.4, v = 0.06;
    if (yeux === 'fermes') fil([[u - 0.13, v - 0.02], [u - 0.06, v + 0.06], [u + 0.06, v + 0.06], [u + 0.13, v - 0.02]], doux ? 0.0115 : 0.0085, FIL);
    else if (doux && yeux !== 'ronds') {
      // (deux gros boutons ovales, bombés, leur reflet, et la croix du fil qui les tient)
      ovale(tete, 0.043, '#2a2226', { ...visage(u, v, 0.002), sx: 0.8, sy: 1.22, sz: 0.36, trait: false, nuance: 0 }, 9);
      if (!leger) ovale(tete, 0.011, '#fbf8f0', { ...visage(u - 0.045, v + 0.085, 0.013), sz: 0.5, trait: false, nuance: 0 }, 4);
    }
    else {
      const q = visage(u, v, 0.006), r = yeux === 'ronds' ? 0.047 : 0.036;
      if (yeux === 'ronds') cyl(tete, r, r, 0.012, 12, '#fbf8f0', { ...q, rx: q.rx + PI / 2, trait: false });
      cyl(tete, r * (yeux === 'ronds' ? 0.62 : 1), r * (yeux === 'ronds' ? 0.62 : 1), 0.016, 10, '#2a2226', { ...visage(u, v, yeux === 'ronds' ? 0.012 : 0.008), rx: q.rx + PI / 2, trait: false });
      cyl(tete, 0.009, 0.009, 0.004, 6, '#f6f2ea', { ...visage(u + 0.035, v + 0.045, yeux === 'ronds' ? 0.022 : 0.018), rx: q.rx + PI / 2, trait: false });
    }
    // (les sourcils de laine)
    if (T.sourcils !== false && !leger) fil([[u - 0.14, v + 0.24 + (T.sourcils === 'fronces' ? s * 0.05 : 0)], [u, v + 0.29], [u + 0.14, v + 0.24 - (T.sourcils === 'fronces' ? s * 0.05 : 0)]], T.vieux ? 0.012 : 0.008, T.vieux ? '#b8b2a6' : FIL);
    // (les joues roses, deux ronds de tissu)
    if (T.joues !== false && doux) ovale(tete, 0.05, '#f0a698', { ...visage(s * 0.66, -0.2, 0), sx: 1.12, sy: 0.82, sz: 0.09, trait: false, nuance: 0.02 }, 9);
    else if (T.joues !== false) cyl(tete, 0.034, 0.034, 0.006, 10, '#eeb2a0', { ...visage(s * 0.62, -0.22, 0.002), rx: 0.22 + PI / 2, trait: false, nuance: 0.02 });
  }
  ovale(tete, 0.034, peau, { ...visage(0, -0.07, 0.006), sy: 0.82, sz: 0.9 }, 7);       // (le nez, pincé par quelques points)
  const bouche = T.bouche ?? 'sourire';
  if (bouche === 'ronde') cyl(tete, 0.03, 0.03, 0.01, 9, FIL_ROUGE, { ...visage(0, -0.4, 0.004), rx: 0.4 + PI / 2, trait: false });
  else {
    const cr = bouche === 'droite' ? 0 : 0.085;
    fil([[-0.21, -0.35], [-0.1, -0.35 - cr * 0.75], [0, -0.35 - cr], [0.1, -0.35 - cr * 0.75], [0.21, -0.35]], doux ? 0.0115 : 0.0085, FIL_ROUGE);
    if (!leger) for (const u of [-0.14, 0, 0.14]) fil([[u, -0.35 - cr * (1 - Math.abs(u) * 3) - 0.045], [u, -0.35 - cr * (1 - Math.abs(u) * 3) + 0.045]], 0.0055, FIL);
  }
  if (T.moustache) for (const s of [-1, 1]) fil([[0, -0.2], [s * 0.14, -0.23], [s * 0.24, -0.3]], 0.016, T.vieux ? '#d8d4cc' : FIL);
  if (T.lunettes) { for (const s of [-1, 1]) mettre(tete, new THREE.TorusGeometry(0.058, 0.007, leger ? 3 : 4, leger ? 7 : 14), '#2a2a30', { ...visage(s * 0.4, 0.05, 0.026), trait: false }); fil([[-0.2, 0.08], [0.2, 0.08]], 0.007, '#2a2a30'); }

  // ---- les cheveux de laine, puis le chapeau
  const cc = T.vieux ? '#d2cdc2' : (T.cheveux ?? ['#2e2624', '#3a2c26', '#4a3a30'][Math.floor(g * 31) % 3]), C0 = T.chapeau, cou = C0?.sorte;
  const calotte = (r, c, angle, o = {}) => mettre(tete, new THREE.SphereGeometry(r, N(doux ? 22 : 14), leger ? 4 : doux ? 8 : 6, 0, 2 * PI, 0, angle), c, { y: CT, sy: 1.03, ...o });
  if (T.coiffure !== 'chauve' && !['foulard', 'fichu'].includes(cou)) {
    calotte(0.288, cc, PI * 0.47, { rx: -0.42, nuance: 0.1 });
    if (doux && !T.frange && !leger) {
      // (des mèches de laine couchées sur le front, partagées d'un côté ; sous un chapeau, elles dépassent un peu)
      const bas = C0 ? 0.52 : 0.6, raie = g > 0.5 ? 0.3 : -0.3;
      for (let i = 0; i < 6; i++) { const u = -0.78 + i * 0.312, v = bas + 0.16 * Math.exp(-(((u - raie) / 0.3) ** 2)) - 0.1 * Math.abs(u); ovale(tete, 0.074, cc, { ...visage(u, v, -0.008), rz: (u - raie) * 0.7, sx: 0.82, sy: 1.3, sz: 0.42, nuance: 0.1 }, 6); }
      for (const s of [-1, 1]) ovale(tete, 0.07, cc, { ...visage(s * 1.12, 0.14, -0.012), sx: 0.7, sy: 1.5, sz: 0.45, nuance: 0.1 }, 6);
    }
    if (doux && (T.coiffure === 'long' || T.coiffure === 'carre')) {
      // (une nappe de laine qui épouse la nuque et se referme en rond au bout)
      const lg = T.coiffure === 'long' ? 0.4 : 0.25, P1 = [[0.215, -lg], [0.262, -lg + 0.018], [0.29, -lg + 0.07], [0.298, -lg * 0.5], [0.292, 0], [0.27, 0.09]];
      mettre(tete, new THREE.LatheGeometry(P1.map(([r, py]) => new THREE.Vector2(r, py)), N(14), PI * 0.33, PI * 1.34), cc, { y: CT, z: -0.012, nuance: 0.1 });
      for (const s of [-1, 1]) a.tronc([[s * 0.245, CT + 0.06, 0.13], [s * 0.262, CT - lg * 0.45, 0.13], [s * 0.238, CT - lg + 0.03, 0.1]].map((q) => vers(tete, q)), [0.05, 0.055, 0.03].map((r) => r * t), cc, N(7));
    } else if (T.coiffure === 'long' || T.coiffure === 'carre') mettre(tete, new THREE.CylinderGeometry(0.284, 0.262, T.coiffure === 'long' ? 0.36 : 0.22, 12, 2, true, PI * 0.36, PI * 1.28), cc, { y: CT - (T.coiffure === 'long' ? 0.17 : 0.1), z: -0.012, nuance: 0.1 });
    if (T.coiffure === 'chignon') ovale(tete, 0.1, cc, { y: CT + 0.24, z: -0.16, nuance: 0.1 }, 8);
    if (T.coiffure === 'nattes') for (const s of [-1, 1]) { a.tronc([[s * 0.25, CT - 0.02, -0.05], [s * 0.31, CT - 0.16, 0], [s * 0.3, CT - 0.32, 0.03]].map((q) => vers(tete, q)), [0.045, 0.04, 0.026].map((r) => r * t), cc, 6); ovale(tete, 0.035, T.ruban ?? '#e0453a', { x: s * 0.303, y: CT - 0.29, z: 0.025, sy: 0.6 }, 6); }
    if (T.frange) for (const u of [-0.42, -0.14, 0.14, 0.42]) ovale(tete, 0.062, cc, { ...visage(u, 0.62, 0.006), sy: 1.25, sz: 0.4, nuance: 0.1 }, 6);
  }
  if (C0) {
    const c = C0.c, c2 = C0.c2 ?? '#8a4a3a';
    if (cou === 'paille') {
      mettre(tete, new THREE.CylinderGeometry(0.2, 0.52, 0.16, N(doux ? 26 : 16), leger ? 1 : 2, true), c ?? PAILLE, { y: CT + 0.17, rx: -0.06, nuance: 0.09, deformer: (px, py, pz) => [px, py + 0.012 * Math.sin(Math.atan2(px, pz) * 3 + g * 9), pz] });
      mettre(tete, new THREE.CylinderGeometry(0.2, 0.515, 0.15, N(doux ? 26 : 16), 1, true), '#b99a5c', { y: CT + 0.155, rx: -0.06, sx: 0.985, sz: 0.985, deformer: (px, py, pz) => [-px, py + 0.012 * Math.sin(Math.atan2(-px, pz) * 3 + g * 9), pz], trait: false });
      mettre(tete, new THREE.SphereGeometry(0.215, N(14), leger ? 3 : 5, 0, 2 * PI, 0, PI / 2), c ?? PAILLE, { y: CT + 0.2, rx: -0.06, sy: 0.82, nuance: 0.09 });
      cyl(tete, 0.212, 0.222, 0.05, 14, c2, { y: CT + 0.23, rx: -0.06, trait: false });
    } else if (cou === 'casquette' && doux) {
      // (le tour de tête, le dessus gonflé qui retombe autour — très gonflé pour le képi du facteur —, la visière bombée)
      const G1 = C0.gonfle ? 1 : 0, P1 = G1 ? [[0.0, 0.335], [0.15, 0.325], [0.27, 0.28], [0.345, 0.205], [0.362, 0.135], [0.335, 0.08], [0.292, 0.055]] : [[0.0, 0.312], [0.12, 0.302], [0.215, 0.262], [0.278, 0.19], [0.303, 0.105], [0.304, 0.05], [0.298, 0.02]];
      mettre(tete, new THREE.LatheGeometry(P1.slice().reverse().map(([r, py]) => new THREE.Vector2(r, py)), N(22)), c, { y: CT + (G1 ? 0.035 : 0.045), z: -0.015, rx: G1 ? -0.2 : -0.2, nuance: 0.02 });
      if (G1) cyl(tete, 0.294, 0.296, 0.075, 22, c2, { y: CT + 0.085, z: -0.014, rx: -0.16 });
      ovale(tete, G1 ? 0.2 : 0.215, c2, { y: CT + (G1 ? 0.128 : 0.125), z: G1 ? 0.172 : 0.165, rx: G1 ? -0.04 : 0.06, sx: 1.06, sy: 0.13, sz: 0.84 }, 14);
      if (!G1) ovale(tete, 0.024, c2, { y: CT + 0.335, z: -0.055, sy: 0.7 }, 6);
      if (G1) ovale(tete, 0.032, '#e2b84a', { y: CT + 0.175, z: 0.322, sz: 0.4, trait: false }, 8);
    } else if (cou === 'casquette') {
      calotte(0.296, c, PI * 0.46, { rx: -0.16 });
      mettre(tete, new THREE.CylinderGeometry(0.2, 0.215, 0.024, 12, 1, false, -PI * 0.5, PI), c2, { y: CT + 0.075, z: 0.2, rx: 0.16, sz: 1.05 });
      ovale(tete, 0.022, c2, { y: CT + 0.3, z: -0.045 }, 6);
    } else if (cou === 'bob') {
      calotte(0.292, c, PI * 0.42, { rx: -0.08 });
      mettre(tete, new THREE.CylinderGeometry(0.272, 0.385, 0.12, N(doux ? 24 : 14), 1, true), c2 === '#8a4a3a' ? c : c2, { y: CT + 0.05, rx: -0.05, nuance: 0.05 });
      mettre(tete, new THREE.CylinderGeometry(0.268, 0.38, 0.115, N(doux ? 24 : 14), 1, true), unie(c), { y: CT + 0.045, rx: -0.05, deformer: (px, py, pz) => [-px, py, pz], trait: false });
    } else if (cou === 'foulard' || cou === 'fichu') {
      // (la serviette nouée sous le menton, ou le bonnet de toile à fleurs des champs, son grand bord et son pan dans le cou)
      calotte(0.293, c, PI * 0.42, { rx: -0.3 });
      mettre(tete, new THREE.SphereGeometry(0.291, 13, 5, PI * 0.71, PI * 1.58, PI * 0.28, PI * 0.54), c, { y: CT, sy: 1.03 });
      if (cou === 'fichu') {
        // (le bord : un cône ouvert autour du visage, sauf sous le menton)
        mettre(tete, new THREE.CylinderGeometry(0.37, 0.28, 0.2, 13, 1, true, PI * 0.3, PI * 1.4), c, { y: CT + 0.02, z: 0.19, rx: PI / 2 - 0.16, nuance: 0.05 });
        mettre(tete, new THREE.CylinderGeometry(0.365, 0.275, 0.195, 13, 1, true, PI * 0.3, PI * 1.4), unie(c), { y: CT + 0.02, z: 0.19, rx: PI / 2 - 0.16, deformer: (px, py, pz) => [-px, py, pz], trait: false });
      }
      for (const s of [-1, 1]) ovale(tete, 0.045, unie(c), { x: s * 0.045, y: CT - 0.285, z: 0.12, sy: 0.6, rz: s * 0.5 }, 6);
    } else if (cou === 'bonnet') {
      calotte(0.3, c, PI * 0.46, { rx: -0.2, nuance: 0.08 });
      mettre(tete, new THREE.TorusGeometry(0.278, 0.034, leger ? 4 : 6, leger ? 8 : 14), c2, { y: CT + 0.085, z: -0.018, rx: PI / 2 - 0.2 });
      ovale(tete, 0.065, c2, { y: CT + 0.33, z: -0.07 }, 8);
    } else if (cou === 'casque') {
      calotte(0.315, c, PI * 0.47, { rx: -0.1, nuance: 0.02 });
      cyl(tete, 0.325, 0.34, 0.025, 16, c, { y: CT + 0.045, z: 0.015, rx: 0.06, sz: 1.06 });
      boite(tete, 0.05, 0.05, 0.4, c2, { y: CT + 0.315, z: -0.03, rx: 0.08, trait: false });
      for (const s of [-1, 1]) fil([[s * 0.95, 0.1], [s * 0.8, -0.5], [s * 0.25, -0.95]], 0.008, '#3a3a40');
    } else if (cou === 'bandeau') mettre(tete, new THREE.TorusGeometry(0.276, 0.026, leger ? 3 : 5, leger ? 8 : 16), c, { y: CT + 0.1, rx: PI / 2 - 0.12 });
    else if (cou === 'voile') {
      // (la mariée : le grand bonnet blanc, 綿帽子)
      calotte(0.35, c, PI * 0.42, { rx: -0.25, y: CT - 0.01 });
      mettre(tete, new THREE.SphereGeometry(0.348, 14, 5, PI * 0.74, PI * 1.52, PI * 0.28, PI * 0.46), c, { y: CT - 0.01, sy: 1.04 });
    }
  }
  return porter(mains);
  // ---- ce qu'on porte, ce qu'on tient
  function porter(mains) {
  if (doux && SCULPTURES) { /* (le sac est du corps : habiller) */ } else if (T.sac === 'randoseru') { boite(buste, 0.3, 0.32, 0.16, T.sacC ?? '#c8302c', { y: 0.64, z: -0.25 }); boite(buste, 0.31, 0.2, 0.17, T.sacC ?? '#c8302c', { y: 0.71, z: -0.252, trait: false, nuance: 0.1 }); for (const s of [-1, 1]) boite(buste, 0.04, 0.3, 0.016, T.sacC ?? '#c8302c', { x: s * 0.1, y: 0.66, z: 0.165, rx: -0.12, trait: false }); }
  if (T.sac === 'dos' && !(doux && SCULPTURES)) { ovale(buste, 0.17, T.sacC ?? '#6a7a4a', { y: 0.63, z: -0.2, sy: 1.1, sz: 0.6 }, 9); for (const s of [-1, 1]) boite(buste, 0.04, 0.3, 0.016, '#4a3a2a', { x: s * 0.1, y: 0.66, z: 0.165, rx: -0.12, trait: false }); }
  const [G, D] = mains, ySol = T.sol ?? (T.assis ? y - 0.3 : y), av = [Math.sin(cap), Math.cos(cap)];
  if (T.porte === 'canne') { const A = vers(buste, [D[0], D[1] + 0.06, D[2]]); a.baton(A, [A[0] + av[0] * 0.06, ySol, A[2] + av[1] * 0.06], 0.018 * t, '#7a5a3a', 6); }
  if (T.porte === 'deuxCannes') for (const H of [G, D]) { const A = vers(buste, [H[0], H[1] + 0.06, H[2]]); a.baton(A, [A[0] + av[0] * 0.05, ySol, A[2] + av[1] * 0.05], 0.018 * t, '#8a6a44', 6); }
  if (T.porte === 'houe') { const A = vers(buste, G), B = vers(buste, D), e = [0, 1, 2].map((j) => B[j] - A[j]), l = Math.hypot(...e) || 1, f = (y + 0.04 - B[1]) / ((e[1] / l) || -0.4), P1 = [0, 1, 2].map((j) => B[j] + (e[j] / l) * Math.min(1.5, Math.max(0.2, f))), P0 = [0, 1, 2].map((j) => A[j] - (e[j] / l) * 0.3); a.baton(P0, P1, 0.016, '#a07a4c', 6).boite(0.16, 0.02, 0.2, '#6a6e74', { ordre: 'YXZ', x: P1[0], y: P1[1] + 0.01, z: P1[2], ry: cap, rx: 0.5 }); }
  if (T.porte === 'canneAPeche') { const A = vers(buste, D), v = [Math.sin(cap), Math.cos(cap)], B = [A[0] + v[0] * 1.9, A[1] + 0.95, A[2] + v[1] * 1.9], fy = T.fil ?? A[1] - 2.6; a.baton(vers(buste, [D[0], D[1] - 0.05, D[2] - 0.16]), B, 0.011, '#8a6a3a', 5).baton(B, [B[0] + v[0] * 0.2, fy, B[2] + v[1] * 0.2], 0.004, '#e8e6e0', 3, { trait: false }); }
  if (T.porte === 'fagot') for (let i = 0; i < 11; i++) { const u = (i / 11) * 2 * PI, r = i ? 0.085 : 0; baton(buste, [-0.55, 0.6 + r * Math.sin(u), 0.3 + r * Math.cos(u)], [0.55, 0.62 + r * Math.sin(u + 0.4), 0.3 + r * Math.cos(u + 0.4)], 0.019, ['#8a6a48', '#7a5a3c', '#a08058'][i % 3], 5); }
  if (T.porte === 'fagot') for (const px of [-0.3, 0.3]) mettre(buste, new THREE.TorusGeometry(0.108, 0.012, 4, 12), PAILLE, { x: px, y: 0.61, z: 0.3, ry: PI / 2 });
  if (T.porte === 'citrouille') { ovale(buste, 0.14, '#e2a43a', { y: 0.6, z: 0.32, sy: 0.76, nuance: 0.1 }, 10); cyl(buste, 0.014, 0.02, 0.06, 5, '#6a7a3a', { y: 0.72, z: 0.32 }); }
  if (T.porte === 'livre') { for (const s of [-1, 1]) boite(buste, 0.15, 0.2, 0.018, '#f6f1e4', { x: s * 0.073, y: 0.665, z: 0.32, ry: s * 0.25, rx: -0.5, trait: false }); boite(buste, 0.31, 0.22, 0.012, '#3a6a9a', { y: 0.655, z: 0.336, rx: -0.5 }); }
  if (T.porte === 'ballon') ovale(buste, 0.12, (px, py, pz) => ['#e8483a', '#f4f0e6', '#3a7ac0', '#f2c443'][Math.floor((Math.atan2(px, pz) / PI + 1) * 3) % 4], { y: 0.61, z: 0.34 }, 12);
  if (T.porte === 'balai') { const A = vers(buste, G), B = vers(buste, D), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = (y + 0.22 - B[1]) / (e[1] || -0.2), Q = [B[0] + Math.sin(cap) * 0.25, y + 0.24, B[2] + Math.cos(cap) * 0.25]; void f; a.baton([A[0], A[1] + 0.25, A[2]], Q, 0.015, '#c8a860', 6).cone(0.12, 0.26, 8, '#a8843c', { x: Q[0], y: y + 0.12, z: Q[2] }); }
  if (T.porte === 'bebe') { mettre(buste, new THREE.SphereGeometry(0.13, 10, 7), '#e8a0a8', { y: 0.66, z: -0.24, sy: 1.25 }); ovale(buste, 0.115, peau, { y: 0.87, z: -0.27, x: 0.05 }, 10); mettre(buste, new THREE.SphereGeometry(0.122, 10, 5, 0, 2 * PI, 0, PI * 0.5), '#f2d2a0', { y: 0.875, x: 0.05, z: -0.275 }); for (const s of [-1, 1]) boite(buste, 0.05, 0.34, 0.016, '#8a4a5a', { x: s * 0.09, y: 0.66, z: 0.17, rz: s * 0.3, rx: -0.1, trait: false }); }
  return { mains: mains.map((H) => vers(buste, H)), tete: vers(tete, [0, 0.25, 0]) };
  }
}

// ---- le corps sculpté des poupées (le style doux, la V4, 2026-12-26 ; le propriétaire : « éviter à tout prix les constructions par blocs »). Chaque vêtement est une seule peau cousue, avec
// ses plis et son ourlet, qui passe sous le suivant ; la manche épaule la veste et finit sur la moufle ; les cheveux et le chapeau coiffent la tête (sculptures/nagoro.js).
const ETOFFES = new Map(), RAYONS = new Map(), DEVANTS = new Map();
const melerCouleurs = (c, d, t) => `#${[1, 3, 5].map((i) => Math.round(melange(parseInt(c.slice(i, i + 2), 16), parseInt(d.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`;
/** Une pièce sculptée, déroulée une fois pour toutes et coupée net là où elle change de couleur : à ses frontières (sa teinte : le soulier, la visière…), puis le long des raies ou des carreaux de son
 *  étoffe. Renvoie ses points, l'ombre de ses creux, et pour chaque triangle sa partie (zone) et sa case du motif (i, j). */
function etoffe(nom, genre = '', pas = 0) {
  const cle = `${nom} ${genre} ${pas}`;
  if (ETOFFES.has(cle)) return ETOFFES.get(cle);
  const { sommets, index, creux, ton } = SCULPTURES[nom], base = nom.replace('loin_', ''), seuils = /^j_/.test(base) ? [0.25, 0.75] : /^(b_|r_|c_(casq|kepi|bob|bonnet|paille)|h_nattes|kakashi|meule)/.test(base) ? [0.5] : [];
  let tris = [];
  for (let i = 0; i < index.length; i += 3) tris.push([0, 1, 2].map((j) => { const s = index[i + j]; return [sommets[3 * s], sommets[3 * s + 1], sommets[3 * s + 2], base === 'tete' ? 0.86 + 0.14 * Math.min(1, creux[s] / 200) : 0.42 + 0.58 * Math.min(1, creux[s] / 200), ton[s] / 255]; }));
  const avant = (A, B) => A[0] < B[0] || (A[0] === B[0] && (A[1] < B[1] || (A[1] === B[1] && A[2] < B[2])));
  const couper = (val, s, large = 9) => {
    const R = [];
    for (const T of tris) {
      const v = T.map(val), d = v.map((q) => q - s), n = d.filter((q) => q >= 0).length;
      if (!n || n === 3 || Math.max(...v) - Math.min(...v) > large) { R.push(T); continue; }
      const i = d.findIndex((q) => (q >= 0) === (n === 1)), [A, B, C] = [T[i], T[(i + 1) % 3], T[(i + 2) % 3]];
      // (la coupe d'une arête, comptée toujours dans le même sens : ses deux triangles gardent le même point)
      const coupe = (U, W) => { if (avant(W, U)) [U, W] = [W, U]; const a = val(U) - s, b = val(W) - s, q = Math.min(0.96, Math.max(0.04, a / (a - b))); return U.map((e, k) => e + (W[k] - e) * q); };
      const M1 = coupe(A, B), M2 = coupe(A, C);
      R.push([A, M1, M2], [M1, B, C], [M1, C, M2]);
    }
    tris = R;
  };
  const milieu = (T, val) => (val(T[0]) + val(T[1]) + val(T[2])) / 3, tour = (p) => Math.atan2(p[0], p[2]) * 0.19;
  for (const s of seuils) couper((p) => p[4], s);
  if (pas) {
    let y0 = Infinity, y1 = -Infinity;
    for (const T of tris) for (const p of T) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let i = Math.ceil(y0 / pas); i * pas < y1; i++) couper((p) => p[1], i * pas);
    if (genre !== 'rayures') for (let i = Math.ceil(-0.59 / pas); i * pas < 0.59; i++) couper(tour, i * pas, 0.4);
  }
  const n = tris.length, pos = new Float32Array(9 * n), ombres = new Float32Array(3 * n), cases = [];
  tris.forEach((T, i) => {
    T.forEach((p, j) => { pos[9 * i + 3 * j] = p[0]; pos[9 * i + 3 * j + 1] = p[1]; pos[9 * i + 3 * j + 2] = p[2]; ombres[3 * i + j] = p[3]; });
    const q = milieu(T, (p) => p[4]);
    cases.push([seuils.filter((s) => q > s).length, pas ? Math.floor(milieu(T, (p) => p[1]) / pas) + 99 : 0, pas ? Math.floor(milieu(T, tour) / pas) + 99 : 0]);
  });
  const E = { pos, ombres, cases };
  ETOFFES.set(cle, E);
  return E;
}
/** Jusqu'où va la tête sculptée dans la direction (u : à droite, v : en haut), depuis son milieu : ce que l'on coud sur le visage touche la toile. */
function rayonTete(u, v) {
  const cle = Math.round(u * 500) * 4096 + Math.round(v * 500);
  if (RAYONS.has(cle)) return RAYONS.get(cle);
  const { pos } = etoffe('tete'), d = [Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)];
  let r = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const ax = pos[i], ay = pos[i + 1] - 0.25, az = pos[i + 2], e1 = [pos[i + 3] - ax, pos[i + 4] - 0.25 - ay, pos[i + 5] - az], e2 = [pos[i + 6] - ax, pos[i + 7] - 0.25 - ay, pos[i + 8] - az];
    const px = d[1] * e2[2] - d[2] * e2[1], py = d[2] * e2[0] - d[0] * e2[2], pz = d[0] * e2[1] - d[1] * e2[0], det = e1[0] * px + e1[1] * py + e1[2] * pz;
    if (Math.abs(det) < 1e-12) continue;
    const U = -(ax * px + ay * py + az * pz) / det; if (U < -1e-6 || U > 1.000001) continue;
    const qx = -(ay * e1[2] - az * e1[1]), qy = -(az * e1[0] - ax * e1[2]), qz = -(ax * e1[1] - ay * e1[0]), W = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (W < -1e-6 || U + W > 1.000001) continue;
    r = Math.max(r, (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det);
  }
  RAYONS.set(cle, r || 0.27);
  return r || 0.27;
}
/** Le devant d'un vêtement sculpté en (x, y) : là où l'on coud un bouton. */
function devantDe(nom, x, y) {
  const cle = `${nom} ${x} ${y}`;
  if (!DEVANTS.has(cle)) {
    const { pos } = etoffe(nom); let z = 0.15;
    for (let i = 0; i < pos.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.subarray(i, i + 9), D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(D) < 1e-12) continue;
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D, q = u * az + v * bz + (1 - u - v) * cz;
      if (u >= 0 && v >= 0 && u + v <= 1 && q > z) z = q;
    }
    DEVANTS.set(cle, z);
  }
  return DEVANTS.get(cle);
}
/** Habille une poupée (poupee, qui en donne la pose) ; renvoie la place de ses deux mains. */
function habiller({ k, a, T, t, g, leger, racine, buste, tete, vers, mettre, baton, haut, bas, chaussures, kimono, peau }) {
  const { THREE } = k, assis = !!T.assis, V = (q) => new THREE.Vector3(...q);
  const geo = (pos) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos instanceof Float32Array ? pos : new Float32Array(pos), 3)); return G; };
  const PEAU = { fil: false, trait: false, nuance: 0, arrondi: 0.001, volume: [0, 0, 0, 1e6] };
  /** Des points posés dans le repère R. */
  const placer = (R, p) => { const e = R.elements, q = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i], p[i + 1], p[i + 2]]; q[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } return q; };
  /** La couleur d'une étoffe dans la case (i, j) de son motif ; de loin, leur mélange. */
  const teinte = (c, i, j) => {
    if (typeof c !== 'function') return c;
    const [genre, , ...q] = c.motif ?? ['', 0, unie(c)];
    if (genre === 'rayures') return leger ? melerCouleurs(q[0], q[1], 0.4) : q[i % 2];
    if (genre === 'carreaux') return leger ? melerCouleurs(q[0], q[1], 0.45) : (i + j) % 2 ? melerCouleurs(q[0], q[1], 0.5) : q[i % 2];
    if (genre === 'pieces') return leger ? q[0] : q[Math.floor(hasard(i * 1.7, j * 2.3 + 4) * q.length)];
    return q[0];
  };
  /** Une pièce sculptée dans le repère R ; cs : la couleur de chaque partie (la première peut être une étoffe). */
  const vetir = (R, nom, cs, { R2, tasse } = {}) => {
    if (a.muet) return;
    const m = typeof cs[0] === 'function' ? cs[0].motif : null, E = etoffe(leger ? `loin_${nom}` : nom, leger || !m?.[1] ? '' : m[0], leger || !m?.[1] ? 0 : m[1]);
    let { pos, cases, ombres } = E;
    if (tasse) {
      // (les cheveux sous un chapeau : ceux du dessus n'y sont pas, les autres y sont serrés)
      const garde = cases.map((_, i) => Math.min(pos[9 * i + 1], pos[9 * i + 4], pos[9 * i + 7]) < 0.4), f = (n) => (_, i) => garde[Math.floor(i / n)];
      cases = cases.filter(f(1)); ombres = ombres.filter(f(3)); pos = pos.filter(f(9));
      for (let i = 0; i < pos.length; i += 3) { const q = 1 - 0.1 * lisse(0.3, 0.38, pos[i + 1]); pos[i] *= q; pos[i + 2] *= q; pos[i + 1] = Math.min(pos[i + 1], 0.45); }
    }
    let q = placer(R, pos);
    // (le tablier de qui se penche : sa bavette suit le buste, son pan reste devant les jambes)
    if (R2) { const w = placer(R2, pos); q = q.map((v, i) => { const y = pos[i - (i % 3) + 1]; return melange(w[i], v, lisse(0.44, 0.58, y)); }); }
    const cols = cases.map(([z, i, j]) => (z ? unie(cs[z] ?? cs[0]) : teinte(cs[0], i, j)));
    a.piece(geo(q), cols[0], { ...PEAU, couleurs: cols, ombres });
    if (!leger && m?.[0] === 'fleurs') semer(R, nom, m.slice(3));
  };
  /** Les petites fleurs d'une étoffe : cousues à plat, à peine au-dessus d'elle. */
  const semer = (R, nom, q) => {
    const E = etoffe(nom), n = E.cases.length, p = [], cols = [], faits = [];
    for (let e = 0; e < 130 && faits.length < (nom === 'c_fichu' ? 30 : 16); e++) {
      const i = Math.floor(hasard(e * 1.9 + 3, 7.3) * n); if (E.cases[i][0]) continue;
      const [A, B, C] = [0, 3, 6].map((u) => V([E.pos[9 * i + u], E.pos[9 * i + u + 1], E.pos[9 * i + u + 2]])), m = A.clone().add(B).add(C).divideScalar(3), N = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
      if (N.y > 0.8 || N.y < -0.5 || faits.some((f) => f.distanceTo(m) < 0.075)) continue;
      const U = V([-N.z, 0, N.x]).normalize(), W = N.clone().cross(U), r = 0.026, pt = (an) => m.clone().addScaledVector(U, Math.cos(an) * r).addScaledVector(W, Math.sin(an) * r).addScaledVector(N, 0.004).toArray(), c = m.clone().addScaledVector(N, 0.007).toArray();
      for (let s = 0; s < 5; s++) { p.push(...c, ...pt(e + s * 1.2566), ...pt(e + (s + 1) * 1.2566)); cols.push(q[faits.length % q.length]); }
      faits.push(m);
    }
    if (p.length) a.piece(geo(placer(R, p)), cols[0], { ...PEAU, couleurs: cols });
  };

  // ---- le bas du corps, d'un seul tenant : les jambes et les souliers, sous le pantalon, la jupe ou le yukata
  if (kimono) vetir(racine, assis ? 'r_assise' : 'r_debout', [haut, chaussures]);
  else if (T.jupe) vetir(racine, assis ? 'j_assise' : 'j_debout', [T.jupe, bas, chaussures]);
  else vetir(racine, T.assis === 'terre' ? 'b_terre' : assis ? 'b_assis' : T.pas ? 'b_pas' : 'b_debout', [bas, chaussures]);
  // ---- la veste ; par-dessus, le gilet, le tablier, le col, l'écharpe, la ceinture, le sac
  vetir(buste, 'veste', [haut]);
  if (T.gilet) vetir(buste, 'gilet', [T.gilet]);
  if (T.tablier) vetir(buste, assis ? 't_assis' : 't_debout', [T.tablier], { R2: T.penche ? racine : null });
  if (kimono) vetir(buste, 'obi', [T.obi || '#c8402c']);
  if (T.echarpe) vetir(buste, 'echarpe', [T.echarpe]); else if (T.col || kimono) vetir(buste, 'col', [T.col || '#f4f0e6']);
  if (T.sac) vetir(buste, 'cartable', [T.sacC ?? (T.sac === 'dos' ? '#6a7a4a' : '#c8302c')]);
  if (!leger && !a.muet) {
    const rond = (x, y, r, c) => { const z = devantDe(T.gilet ? 'gilet' : 'veste', x, y), p = []; for (let i = 0; i < 7; i++) { const u = (i / 7) * 2 * PI, w = ((i + 1) / 7) * 2 * PI; p.push(x, y, z + 0.011, x + Math.sin(w) * r, y + Math.cos(w) * r, z - 0.001, x + Math.sin(u) * r, y + Math.cos(u) * r, z - 0.001); } a.piece(geo(placer(buste, p)), c, { ...PEAU }); };
    if (T.boutons) for (const y of [0.7, 0.62, 0.54]) for (const x of T.croise ? [-0.055, 0.055] : [0]) rond(x, y, 0.019, T.boutons);
    if (T.bandes) for (const s of [-1, 1]) for (const y of [0.52, 0.6, 0.68]) mettre(buste, new THREE.BoxGeometry(0.036, 0.086, 0.01), T.bandes, { x: s * 0.085, y, z: devantDe('gilet', s * 0.085, y) + 0.002, rx: -(devantDe('gilet', s * 0.085, y - 0.04) - devantDe('gilet', s * 0.085, y + 0.04)) / 0.08, trait: false });
    if (T.paille) for (let i = 0; i < 7; i++) { const u = (i / 7) * 2 * PI + g * 6; baton(buste, [Math.sin(u) * 0.05, 0.86, Math.cos(u) * 0.05], [Math.sin(u) * 0.165, 0.805 + 0.035 * (i % 3), Math.cos(u) * 0.155], 0.0065, PAILLE, 3, false); }
  }

  // ---- les bras : la manche d'une seule peau, de l'épaule au poignet, et la moufle de coton qui en sort
  const poses = Array.isArray(T.bras) ? T.bras : T.bras ? [T.bras, T.bras] : T.porte === 'houe' ? [[[0.22, 0.66, 0.12], [0.02, 0.72, 0.21]], [[0.25, 0.62, 0.12], [0.09, 0.56, 0.3]]]
    : T.porte === 'deuxCannes' ? ['tenir', 'tenir'] : T.porte === 'canne' ? [null, 'tenir'] : T.porte === 'canneAPeche' ? ['tenir', 'tirer'] : T.porte === 'balai' ? [[[0.22, 0.68, 0.12], [0.06, 0.74, 0.22]], [[0.25, 0.62, 0.12], [0.06, 0.55, 0.27]]]
      : ['citrouille', 'livre', 'ballon'].includes(T.porte) ? ['devant', 'devant'] : T.porte === 'fagot' ? ['tenir', 'tenir'] : [null, null];
  const mains = [];
  [-1, 1].forEach((s, i) => {
    const def = assis ? 'genoux' : 'bas', [C, H] = (Array.isArray(poses[i]) ? poses[i] : BRAS[poses[i] || def]).map(([px, py, pz]) => [px * s, py, pz]);
    mains.push(H);
    if (a.muet) return;
    // (un arc souple, qui passe par le coude : un bras de chiffon n'a pas d'os)
    const E = [s * 0.128, 0.752, -0.004], F = C.map((v, j) => v + (H[j] - v) * 0.8), Q = C.map((v, j) => 2 * v - (E[j] + F[j]) / 2), en = (u) => E.map((v, j) => (1 - u) * (1 - u) * v + 2 * u * (1 - u) * Q[j] + u * u * F[j]);
    const anneaux = leger ? [[0, 0.07], [0.3, 0.079], [0.65, 0.07], [1, 0.072]] : [[0, 0.066], [0.16, 0.084], [0.34, 0.078], [0.5, 0.073], [0.66, 0.071], [0.84, 0.069], [0.95, 0.077], [1, 0.073]], m = leger ? 6 : 9, L = [];
    let X = V([s, 0.4, 0]).normalize();
    anneaux.forEach(([u, r]) => {
      const p = en(u), z = V(en(Math.min(1, u + 0.02))).sub(V(en(Math.max(0, u - 0.02)))).normalize(); X = X.clone().addScaledVector(z, -X.dot(z)).normalize(); const Y = z.clone().cross(X), A = [];
      for (let j = 0; j < m; j++) {
        const an = (j / m) * 2 * PI, n = X.clone().multiplyScalar(Math.cos(an)).addScaledVector(Y, Math.sin(an)), q = r * (leger || u === 0 ? 1 : 1 + 0.045 * Math.sin(an * 2 + u * 17 + g * 9));
        // (la manche du yukata pend, plus bas vers le poignet)
        A.push([p[0] + n.x * q, p[1] + n.y * q - (kimono ? Math.max(0, -n.y) * 0.15 * u * u : 0), p[2] + n.z * q]);
      }
      L.push(A);
    });
    const bout = en(1), avantBout = en(0.93), fin = L[L.length - 1].map((q) => q.map((v, j) => avantBout[j] + (v - bout[j]) * 0.66)); L.push(fin);
    const p = [], cols = [], raies = typeof haut === 'function' && haut.motif?.[0] !== 'fleurs';
    for (let r = 0; r + 1 < L.length; r++) for (let j = 0; j < m; j++) { const j1 = (j + 1) % m, A = L[r][j], B = L[r][j1], D = L[r + 1][j], F1 = L[r + 1][j1]; p.push(...A, ...B, ...F1, ...A, ...F1, ...D); const c = teinte(haut, raies && r < 7 ? r : 0, 0); cols.push(c, c); }
    for (const [A, c, sens] of [[L[0], en(0), -1], [fin, avantBout, 1]]) for (let j = 0; j < m; j++) { const j1 = (j + 1) % m; p.push(...c, ...(sens > 0 ? A[j] : A[j1]), ...(sens > 0 ? A[j1] : A[j])); cols.push(teinte(haut, 0, 0)); }
    a.piece(geo(placer(buste, p)), cols[0], { ...PEAU, couleurs: cols });
    // (la moufle : dans l'axe de l'avant-bras, le pouce vers le dedans)
    const z = V(bout).sub(V(en(0.8))).normalize(), pouce = Math.abs(z.y) > 0.72 ? V([-s * 0.35, 0, 1]) : V([-s, 0.7, 0]), x = pouce.addScaledVector(z, -pouce.dot(z)).normalize(), M = new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(...bout.map((v, j) => v - z.getComponent(j) * 0.012));
    vetir(buste.clone().multiply(M), 'moufle', [T.gants ?? GANT]);
  });

  // ---- la tête : le sac de toile bourré, son cou froncé sous la ficelle ; le visage, cousu dessus
  vetir(tete, 'tete', [peau]);
  if (!a.muet) {
    if (!leger) mettre(tete, new THREE.TorusGeometry(0.066, 0.011, 4, 9), FICELLE, { y: 0.004, rx: PI / 2, trait: false });
    const point = (u, v, e) => { const c = Math.cos(v), r = rayonTete(u, v) + e; return [Math.sin(u) * c * r, 0.25 + Math.sin(v) * r, Math.cos(u) * c * r]; };
    /** Une pastille de tissu cousue sur le visage, qui en suit la rondeur ; bombe : de combien elle est rembourrée. */
    const pastille = (u, v, ru, rv, c, bombe = 0.004, n = 10, pli = 0) => {
      const q = [], N = leger ? 6 : n, au = (i, f, e) => { const an = (i / N) * 2 * PI, x = Math.cos(an) * ru * f, y = Math.sin(an) * rv * f; return point(u + x + y * pli, v + y, e); }, m = point(u, v, bombe);
      for (let i = 0; i < N; i++) { const A = au(i, 1, 0.0025), B = au(i + 1, 1, 0.0025); if (leger) { q.push(...m, ...A, ...B); continue; } const D = au(i, 0.66, bombe * 0.82 + 0.0012), F = au(i + 1, 0.66, bombe * 0.82 + 0.0012); q.push(...m, ...D, ...F, ...D, ...A, ...B, ...D, ...B, ...F); }
      a.piece(geo(placer(tete, q)), c, { ...PEAU });
    };
    /** Un fil cousu : une petite cordelette aplatie, d'un point à l'autre. */
    const fil = (pts, l, c, e = 0.006) => {
      const P3 = []; for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < (leger ? 1 : 2); j++) P3.push(j ? [0, 1].map((x) => (pts[i][x] + pts[i + 1][x]) / 2 + ((pts[i][x] + pts[i + 1][x]) - (pts[Math.max(0, i - 1)][x] + pts[Math.min(pts.length - 1, i + 2)][x])) / 16) : pts[i]); P3.push(pts[pts.length - 1]);
      const q = [], R = P3.map((p, i) => { const A = P3[Math.max(0, i - 1)], B = P3[Math.min(P3.length - 1, i + 1)], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, w = (l / 0.27) * (i === 0 || i === P3.length - 1 ? 0.55 : 1), nx = -((B[1] - A[1]) / d) * w, ny = ((B[0] - A[0]) / d) * w; return [point(p[0] + nx, p[1] + ny, 0.0005), point(p[0], p[1], e), point(p[0] - nx, p[1] - ny, 0.0005)]; });
      for (let i = 0; i + 1 < R.length; i++) for (const j of [0, 1]) q.push(...R[i][j], ...R[i][j + 1], ...R[i + 1][j + 1], ...R[i][j], ...R[i + 1][j + 1], ...R[i + 1][j]);
      a.piece(geo(placer(tete, q)), c, { ...PEAU });
    };
    const yeux = T.yeux ?? (g > 0.72 ? 'fermes' : 'boutons');
    for (const s of [-1, 1]) {
      const u = s * 0.4, v = 0.05;
      if (yeux === 'fermes') fil([[u - 0.15, v - 0.03], [u - 0.075, v + 0.055], [u + 0.075, v + 0.055], [u + 0.15, v - 0.03]], 0.0105, FIL, 0.009);
      else if (yeux === 'ronds') { pastille(u, v, 0.19, 0.19, '#fbf8f0', 0.005); pastille(u, v, 0.11, 0.115, '#2a2226', 0.014, 9); if (!leger) pastille(u - 0.04, v + 0.05, 0.034, 0.034, '#fbf8f0', 0.0165, 5); }
      else { pastille(u, v, 0.125, 0.195, '#2a2226', 0.014, 11); if (!leger) pastille(u - 0.04, v + 0.082, 0.040, 0.046, '#fbf8f0', 0.0165, 6); }
      if (T.sourcils !== false && !leger) fil([[u - 0.14, v + 0.27 + (T.sourcils === 'fronces' ? s * 0.05 : 0)], [u, v + 0.32], [u + 0.14, v + 0.27 - (T.sourcils === 'fronces' ? s * 0.05 : 0)]], T.vieux ? 0.012 : 0.008, T.vieux ? '#b8b2a6' : FIL);
      if (T.joues !== false) pastille(s * 0.68, -0.2, 0.175, 0.13, '#f2b3a4', 0.004, 13);
    }
    const bouche = T.bouche ?? 'sourire';
    if (bouche === 'ronde') pastille(0, -0.4, 0.1, 0.1, FIL_ROUGE, 0.006, 9);
    else {
      const cr = bouche === 'droite' ? 0 : 0.085;
      fil([[-0.21, -0.34], [-0.11, -0.34 - cr * 0.8], [0, -0.34 - cr], [0.11, -0.34 - cr * 0.8], [0.21, -0.34]], 0.0095, FIL_ROUGE, 0.008);
      // (les deux points qui tiennent le fil, aux coins du sourire)
      if (!leger) for (const s of [-1, 1]) fil([[s * 0.235, -0.385], [s * 0.215, -0.335], [s * 0.2, -0.285]], 0.006, FIL_ROUGE, 0.0085);
    }
    if (T.moustache) for (const s of [-1, 1]) fil([[s * 0.01, -0.19], [s * 0.14, -0.215], [s * 0.26, -0.3]], 0.018, T.vieux ? '#d8d4cc' : FIL, 0.016);
    if (T.lunettes) { for (const s of [-1, 1]) { const q = point(s * 0.4, 0.04, 0.024); mettre(tete, new THREE.TorusGeometry(0.062, 0.0075, leger ? 3 : 4, leger ? 7 : 14), '#2a2a30', { x: q[0], y: q[1], z: q[2], ry: s * 0.36, rx: -0.04, trait: false }); } const A = point(-0.17, 0.07, 0.03), B = point(0.17, 0.07, 0.03); baton(tete, A, B, 0.0075, '#2a2a30', 4, false); }
  }
  // ---- les cheveux de laine, puis le chapeau
  const cc = T.vieux ? '#d2cdc2' : (T.cheveux ?? ['#3a2e2a', '#4a372e', '#5a463a'][Math.floor(g * 31) % 3]), C0 = T.chapeau, cou = C0?.sorte;
  if (T.coiffure !== 'chauve' && !['foulard', 'fichu', 'voile'].includes(cou)) vetir(tete, { long: 'h_long', carre: 'h_carre', nattes: 'h_nattes', chignon: C0 && cou !== 'bandeau' ? 'h_court' : 'h_chignon' }[T.coiffure] ?? 'h_court', [cc, T.ruban ?? '#e0453a'], { tasse: !!C0 && cou !== 'bandeau' });
  if (C0) {
    const c = C0.c, c2 = C0.c2 ?? '#8a4a3a';
    if (cou === 'bandeau') mettre(tete, new THREE.TorusGeometry(0.29, 0.024, leger ? 3 : 5, leger ? 9 : 18), c, { y: 0.36, z: -0.012, rx: PI / 2 - 0.1, trait: false });
    else vetir(tete, { paille: 'c_paille', casquette: C0.gonfle ? 'c_kepi' : 'c_casquette', bob: 'c_bob', foulard: 'c_foulard', fichu: 'c_fichu', bonnet: 'c_bonnet', casque: 'c_casque', voile: 'c_voile' }[cou], cou === 'paille' ? [c ?? PAILLE, c2] : [c, c2 === '#8a4a3a' ? unie(c) : c2]);
    if (C0.gonfle) mettre(tete, new THREE.SphereGeometry(0.03, 7, 5), '#e2b84a', { y: 0.42, z: 0.3, sz: 0.5, trait: false });
  }
  return mains;
}

/** Un épouvantail des champs, à l'ancienne (一本足) : une jambe de bois, les bras en croix, une tête de toile au visage へのへのもへじ, un chapeau pointu. */
function epouvantail(k, a, x, y, z, cap, c = '#5a6a8a', s = 1.12) {
  if (k.doux && SCULPTURES) { epouvantailSculpte(k, a, x, y, z, cap, c, s); return; }
  const { THREE } = k, R = (lx, ly, lz, o = {}) => ({ ordre: 'YXZ', ...o, x: x + lx * Math.cos(cap) + lz * Math.sin(cap), y: y + ly, z: z - lx * Math.sin(cap) + lz * Math.cos(cap), ry: cap + (o.ry || 0) });
  a.cylindre(0.028, 0.035, 1.5, 6, '#8a6a48', R(0, 0.75, 0)).cylindre(0.024, 0.024, 1.3, 6, '#8a6a48', R(0, 1.1, 0, { rz: PI / 2 }));
  a.piece(new THREE.CylinderGeometry(0.17, 0.25, 0.55, 10, 3), c, R(0, 0.98, 0, { sz: 0.7, nuance: 0.08 }));
  for (const s of [-1, 1]) { a.cylindre(0.085, 0.075, 0.42, 8, c, R(s * 0.36, 1.1, 0, { rz: PI / 2 })); for (let i = 0; i < 5; i++) { const u = (i / 5) * 2 * PI; const A = R(s * 0.57, 1.1 + 0.02 * Math.sin(u), 0.02 * Math.cos(u)), B = R(s * 0.74, 1.08 + 0.07 * Math.sin(u), 0.07 * Math.cos(u)); a.baton([A.x, A.y, A.z], [B.x, B.y, B.z], 0.007, PAILLE, 3, { trait: false }); } }
  a.boule(0.2, TOILE[0], R(0, 1.48, 0, { sy: 1.05 }), 2).cone(0.42, 0.26, 14, PAILLE, R(0, 1.72, 0, { nuance: 0.1 })).cylindre(0.1, 0.12, 0.06, 8, FICELLE, R(0, 1.3, 0, { trait: false }));
  for (const s of [-1, 1]) a.boite(0.09, 0.012, 0.01, FIL, R(s * 0.075, 1.56, 0.185, { rz: -s * 0.3, trait: false })).cylindre(0.02, 0.02, 0.01, 8, FIL, R(s * 0.075, 1.5, 0.188, { rx: PI / 2, trait: false }));
  a.boite(0.012, 0.07, 0.01, FIL, R(0, 1.47, 0.2, { trait: false })).boite(0.09, 0.012, 0.01, FIL, R(0, 1.39, 0.185, { trait: false }));
}

/** Le même, sculpté : sa veste de coton croisée sur la perche, serrée d'une corde, la paille qui sort des manches ; sa tête de toile et son grand chapeau ; ヘ ヘ, ノ, ヘ cousus au fil noir. */
function epouvantailSculpte(k, a, x, y, z, cap, c, s) {
  if (a.muet) return;
  const { THREE } = k, m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, cap, 0.05)), new THREE.Vector3(s, s, s)), tete = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 1.2, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0, -0.1)), new THREE.Vector3(0.86, 0.86, 0.86)));
  const vers = (R, q) => new THREE.Vector3(...q).applyMatrix4(R).toArray(), PEAU = { fil: false, trait: false, nuance: 0, arrondi: 0.001, volume: [0, 0, 0, 1e6] };
  a.baton(vers(m, [0, -0.1, 0]), vers(m, [0, 1.25, 0]), 0.036 * s, '#8a6a48', 7).baton(vers(m, [-0.7, 1.09, 0]), vers(m, [0.7, 1.09, 0]), 0.03 * s, '#8a6a48', 6);
  for (const [n, pre] of [[3, ''], [4, 'loin_']]) a.niveau(n, () => {
    for (const [R, nom, cs] of [[m, 'kakashi', [c, FICELLE]], [tete, 'tete', [TOILE[0]]], [tete, 'c_paille', [PAILLE, '#7a3a2a']]]) {
      const E = etoffe(pre + nom), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(E.pos.slice(), 3)); g.applyMatrix4(R);
      a.piece(g, cs[0], { ...PEAU, couleurs: E.cases.map(([q]) => cs[q] ?? cs[0]), ombres: E.ombres });
    }
  });
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const u = (i / 9) * 2 * PI; a.baton(vers(m, [e * 0.56, 1.085 + 0.035 * Math.sin(u), 0.035 * Math.cos(u)]), vers(m, [e * (0.74 + 0.05 * (i % 3)), 1.06 + 0.1 * Math.sin(u), 0.1 * Math.cos(u)]), 0.0085 * s, i % 2 ? PAILLE : '#cfae66', 3, { trait: false }); }
  for (let i = 0; i < 12; i++) { const u = (i / 12) * 2 * PI; a.baton(vers(m, [0.17 * Math.sin(u), 0.64, 0.13 * Math.cos(u)]), vers(m, [0.25 * Math.sin(u), 0.44 + 0.05 * (i % 3), 0.2 * Math.cos(u)]), 0.0085 * s, i % 2 ? PAILLE : '#cfae66', 3, { trait: false }); }
  const pt = (u, v) => { const r = rayonTete(u, v) + 0.004; return vers(tete, [Math.sin(u) * Math.cos(v) * r, 0.25 + Math.sin(v) * r, Math.cos(u) * Math.cos(v) * r]); }, fil = (L, r) => a.tube(L.map(([u, v]) => pt(u, v)), r * s, FIL, { cotes: 4, pas: L.length * 2, trait: false });
  for (const e of [-1, 1]) { fil([[e * 0.4 - 0.17, 0.2], [e * 0.4 - 0.03, 0.3], [e * 0.4 + 0.18, 0.17]], 0.011); a.ovale(0.036 * s, FIL, { x: pt(e * 0.38, 0.02)[0], y: pt(e * 0.38, 0.02)[1], z: pt(e * 0.38, 0.02)[2], trait: false }, 7); }
  fil([[0.05, 0.02], [0.02, -0.12], [-0.07, -0.2]], 0.01); fil([[-0.18, -0.42], [-0.02, -0.32], [0.2, -0.44]], 0.011);
}

// ---------------------------------------------------------------- Les morceaux de maison
/**
 * Un toit à deux pans de tôle sur les murs B [x0, x1, z0, z1] : le dessous du pan touche le haut des murs en y, le faîte est à y + h. o : axe du
 * faîte ('x' | 'z'), deb (ce qui dépasse à l'égout), debP (aux pignons), ep, c, c2 (les deux teintes des ondes), bord, pignon (la couleur
 * des triangles du bout ; null : rien), onde (la largeur d'une onde).
 */
function toitPans(k, B, y, h, o = {}) {
  const { a, THREE } = k, [x0, x1, z0, z1] = B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, enX = o.axe !== 'z', ry = enX ? 0 : PI / 2, co = Math.cos(ry), si = Math.sin(ry);
  const R = (lx, ly, lz, q = {}) => ({ ordre: 'YXZ', ...q, x: cx + lx * co + lz * si, y: ly, z: cz - lx * si + lz * co, ry: ry + (q.ry || 0) });
  const L = (enX ? x1 - x0 : z1 - z0) + 2 * (o.debP ?? 0.5), p = (enX ? z1 - z0 : x1 - x0) / 2, deb = o.deb ?? 0.6, ep = o.ep ?? 0.1, ang = Math.atan2(h, p), onde = o.onde ?? 0.42, n = Math.max(4, Math.round(L / onde));
  const lg = (p + deb) / Math.cos(ang);
  for (const s of [-1, 1]) {
    const milieu = (p + deb) / 2, ym = y + h - milieu * Math.tan(ang) + (ep / 2) / Math.cos(ang), geo = new THREE.BoxGeometry(L, ep, lg, n, 1, 1), g = geo.toNonIndexed(), q = g.attributes.position, cols = [];
    for (let i = 0; i < q.count; i += 3) {
      const mx = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, my = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3;
      cols.push(my > ep * 0.45 ? (Math.floor(((mx + L / 2) / L) * n) % 2 ? o.c2 : o.c) : o.bord);
    }
    a.piece(g, o.c, R(0, ym, s * milieu, { rx: s * ang, couleurs: cols, nuance: 0.04 }));
  }
  a.boite(L + 0.06, 0.12, 0.34, o.faite ?? o.bord, R(0, y + h + ep / Math.cos(ang) + 0.01, 0));
  if (o.pignon) for (const s of [-1, 1]) a.pignon(0.14, h - 0.04, 2 * p - 0.06, o.pignon, R(s * ((enX ? x1 - x0 : z1 - z0) / 2 - 0.08), y, 0));
  if (k.doux && k.P) chevronsPans(a, R, L, p, deb, ang, y, o.chevron ?? k.P.boisFonce, k.P.mortier);
  return R;
}
/** Un pan de mur sur la face F, de u0 à u1, de y0 à y1, de e0 à e1 (vers dehors), en lames c / c2 : couchées (l'épaisseur pas), ou debout (o.debout). */
function pan(a, F, u0, u1, y0, y1, e0, e1, c, c2 = c, o = {}) {
  const l = u1 - u0, h = y1 - y0, pas = o.pas ?? 0.2, n = Math.max(1, Math.round((o.debout ? l : h) / pas));
  a.boite(l, h, e1 - e0, c, F((u0 + u1) / 2, (y0 + y1) / 2, (e0 + e1) / 2, { nuance: o.nuance ?? 0.04, trait: o.trait }));
  if (c2 !== c) for (let i = 0; i < n; i++) {
    // (une lame sur deux, un centimètre devant : leur ombre dessine les planches)
    if (i % 2) continue;
    // (un peu moins haute que sa place : en haut et en bas du pan, son bord ne se confond pas avec celui du fond)
    if (o.debout) a.boite(l / n, h - 0.02, 0.02, c2, F(u0 + ((i + 0.5) * l) / n, (y0 + y1) / 2, e1 + 0.004, { trait: false, nuance: 0.05 }));
    else a.boite(l - 0.02, h / n - 0.008, 0.02, c2, F((u0 + u1) / 2, y0 + ((i + 0.5) * h) / n, e1 + 0.004, { trait: false, nuance: 0.05 }));
  }
}
/** Une fenêtre sur la face F : son cadre, ses vitres, ses croisillons (nu travées), l'appui. (y : son milieu ; e : le nu du mur.) */
function fenetre(k, a, F, u, y, l, h, o = {}) {
  const { P } = k, c = o.c ?? P.shojiCadre, e = o.e ?? 0, n = o.n ?? Math.max(2, Math.round(l / 0.95)), v = o.vitre ?? P.vitreVille;
  if (k.doux) { fenetreCreuse(a, F, u, y, l, h, { ...o, c, e, n, vitre: v }); return; }
  a.boite(l, h, 0.05, v, F(u, y, e + 0.02, { trait: false }));
  for (const s of [-1, 1]) a.boite(0.09, h + 0.18, 0.1, c, F(u + s * (l / 2 + 0.045), y, e + 0.03)).boite(l, 0.09, 0.1, c, F(u, y + s * (h / 2 + 0.045), e + 0.03));
  for (let i = 1; i < n; i++) a.boite(0.055, h, 0.05, c, F(u - l / 2 + (i * l) / n, y, e + 0.05, { trait: false }));
  if (o.traverse !== false) a.boite(l, 0.05, 0.045, c, F(u, y + h * (o.haut ?? 0.18), e + 0.05, { trait: false }));
  if (o.appui) a.boite(l + 0.3, 0.07, 0.2, o.appui, F(u, y - h / 2 - 0.12, e + 0.08));
}
/** Le bus du village (un petit autocar blanc à bande verte), long de 6,2 m, son avant vers +z du repère R ; y : la chaussée. */
function petitBus(a, R, y) {
  const BLANC = '#f2f1ec', VERT = '#4f9a78', VITRE = '#35454f', PNEU = '#2a2a2c';
  a.boite(2.0, 1.86, 6.1, BLANC, R(0, y + 1.43, 0, { nuance: 0.02 })).boite(2.02, 0.3, 6.12, VERT, R(0, y + 0.92, 0)).boite(1.96, 0.3, 5.9, '#3a3d42', R(0, y + 0.42, 0)).boite(1.86, 0.14, 5.5, BLANC, R(0, y + 2.42, -0.1));
  for (const s of [-1, 1]) {
    for (const [z, l] of s > 0 ? [[-2.2, 1.1], [-0.95, 1.1], [2.15, 0.7]] : [[-2.2, 1.1], [-0.95, 1.1], [0.3, 1.1], [1.56, 1.1]]) a.boite(0.04, 0.7, l, VITRE, R(s * 1.005, y + 1.82, z, { trait: false }));
    for (const z of [-1.9, 2.0]) a.cylindre(0.39, 0.39, 0.24, 12, PNEU, R(s * 0.9, y + 0.39, z, { rz: PI / 2 })).cylindre(0.2, 0.2, 0.26, 10, '#b8bcc0', R(s * 0.9, y + 0.39, z, { rz: PI / 2, trait: false }));
  }
  a.boite(1.76, 0.84, 0.05, VITRE, R(0, y + 1.8, 3.05, { trait: false })).boite(1.66, 0.68, 0.05, VITRE, R(0, y + 1.83, -3.05, { trait: false }));
  a.boite(0.05, 1.72, 0.94, '#dfe1e2', R(1.01, y + 1.26, 1.08)).boite(0.05, 0.78, 0.74, VITRE, R(1.022, y + 1.7, 1.08, { trait: false }));
  for (const s of [-1, 1]) a.boite(0.36, 0.16, 0.06, '#f8e9a8', R(s * 0.68, y + 0.8, 3.06, { sorte: 'lumiere', trait: false })).boite(0.3, 0.14, 0.06, '#c8372d', R(s * 0.7, y + 0.88, -3.06, { trait: false }));
  a.boite(1.46, 0.26, 0.05, '#2a2a2c', R(0, y + 2.28, 3.06, { trait: false }));
}

/** Les habits des poupées (les mêmes servent à plusieurs, avec d'autres gestes) : de vieux vêtements donnés, jamais deux pareils côte à côte. */
function habits() {
  const PANT = '#5a6478', JEAN = '#4a5f80', KAKI = '#7a7a52', NOIR = '#33343c', BLANC = '#f4f1e8';
  const paille = (c2) => ({ sorte: 'paille', c2 }), fichu = (c, ...q) => ({ sorte: 'fichu', c: q.length ? fleurs(c, ...q) : c }), casquette = (c, c2) => ({ sorte: 'casquette', c, c2: c2 ?? c });
  const enfant = (q) => ({ taille: 0.7, chaussures: BLANC, frange: true, vieux: false, ...q });
  return {
    // ---- les anciens, les paysans
    vieux: { haut: '#e8883a', gilet: '#d8702e', bas: KAKI, chapeau: { sorte: 'bob', c: BLANC, c2: '#e8e4d4' }, vieux: true, moustache: true, chaussures: '#4a5a3a' },
    papi: { haut: '#8a8f78', gilet: '#6a5a44', bas: '#6a6458', chapeau: { sorte: 'bob', c: '#b8a888', c2: '#a89878' }, vieux: true, lunettes: true },
    mamie: { haut: fleurs('#7a6a94', '#d8c8e4', '#e8a0b4'), bas: '#5a5468', tablier: carreaux('#f2e6d8', '#8a5a5a', 0.05), vieux: true, coiffure: 'chignon', chaussures: '#4f7a4a' },
    fleurie: { haut: '#3f4a64', bas: fleurs('#6a4a6a', '#e8a0b4', '#f2d27a'), chapeau: fichu('#6a94c4', BLANC, '#f2c443', '#3a5a94'), tablier: '#c8d4dc', vieux: true },
    paysanne: { haut: rayures('#f2e8d8', '#b86a5a', 0.05), bas: fleurs('#4a5a7a', '#c8d4e8', '#e8a0b4'), tablier: '#e8dcc0', chapeau: fichu('#f2d8dc', '#d8607a', '#8ab06a'), chaussures: '#3a4a3a' },
    paysanneRouge: { haut: '#c8483e', bas: fleurs('#5a4a5a', '#e8c0c8'), tablier: carreaux('#f4ecd8', '#6a8ab0', 0.05), chapeau: fichu(BLANC, '#e0607a', '#6a9a5a'), chaussures: '#3a4a3a' },
    paysanneBleue: { haut: carreaux('#5a7aa8', '#c8d8e8', 0.06), bas: '#4a4e5e', tablier: '#f2e6c8', chapeau: paille('#3a5a94'), chaussures: '#3a4a3a', coiffure: 'carre' },
    paysanneOrange: { haut: carreaux('#d8884a', '#f2dcb4', 0.06), jupe: carreaux('#8a5a4a', '#d8b08a', 0.06), bas: '#6a5a5a', chapeau: { sorte: 'bob', c: '#e8803a', c2: '#d86a2a' }, coiffure: 'carre' },
    paysan: { haut: '#6a8a5a', bas: KAKI, chapeau: paille('#4a3a2a'), echarpe: BLANC, chaussures: '#3a3a34', paille: true },
    paysan2: { haut: rapiece('#5a6a8a', '#7a8aa4', '#4a5a7a', '#8a7a6a'), bas: '#5a564e', chapeau: paille('#7a3a2a'), moustache: true, chaussures: '#3a3a34', paille: true },
    pecheur: { haut: '#e8e0c8', gilet: '#8a8a5a', bas: KAKI, chapeau: { sorte: 'bob', c: '#6a7a4a', c2: '#5a6a3e' }, moustache: true },
    // ---- ceux du village
    tricot: { haut: rayures('#b84a5a', '#f2e0d0', 0.045), jupe: '#6a5a7a', bas: '#8a7a8a', coiffure: 'carre', lunettes: true },
    cuisiniere: { haut: '#f2e8da', jupe: '#8a9ab0', bas: '#c8bca8', tablier: carreaux('#f6f0e0', '#d86a5a', 0.055), chapeau: { sorte: 'foulard', c: carreaux('#d86a5a', '#f6f0e0', 0.07) } },
    couturiere: { haut: '#8ab0a0', jupe: fleurs('#4a5a6a', '#d8c8a0', '#c87a7a'), bas: '#a89a8a', tablier: '#e8dcc8', coiffure: 'chignon', lunettes: true, vieux: true },
    peintre: { haut: '#e8d8b0', bas: '#7a5a3a', chapeau: { sorte: 'bonnet', c: '#8a3a3a', c2: '#a84a44' }, echarpe: '#3a6a8a', moustache: true },
    facteur: { haut: '#3a5a8a', col: BLANC, bas: '#2f4a74', chapeau: { ...casquette('#3a5a8a', '#22304a'), gonfle: true }, boutons: '#e2b84a', croise: true, revers: '#456a9e', sac: 'dos', sacC: '#8a5a34' },
    musicien: { haut: '#2f3a4a', bas: NOIR, chapeau: { sorte: 'bob', c: '#4a4a52', c2: '#3a3a42' }, echarpe: '#e2b84a', lunettes: true },
    costume: { haut: '#3f4654', bas: '#3f4654', col: BLANC, chaussures: '#22222a', lunettes: true },
    manteau: { haut: '#9a5a4a', jupe: '#7a463a', bas: '#4a3a3a', col: '#e8d8c0', chapeau: { sorte: 'bob', c: '#7a463a', c2: '#6a3a30' }, coiffure: 'carre', boutons: '#e8d8c0' },
    voyageuse: { haut: '#d8b84a', jupe: '#4a6a8a', bas: '#c8b8a0', chapeau: paille('#3a6a9a'), coiffure: 'long', echarpe: '#e8ece8' },
    amoureuse: { haut: '#e89ab4', jupe: '#e48aa8', bas: '#d8c8bc', chapeau: paille('#4a8ac8'), coiffure: 'long' },
    amoureux: { haut: '#2c2e36', bas: JEAN, chapeau: casquette('#f2c443', '#e2b032') },
    // ---- l'école
    directeur: { haut: BLANC, col: '#e8e4d8', bas: '#5a6070', chapeau: paille('#33343c'), coiffure: 'court', lunettes: true },
    maitre: { haut: '#6a7a9a', col: BLANC, bas: '#4a4e5a', lunettes: true, coiffure: 'court' },
    maitresse: { haut: '#f0e4d0', gilet: '#5a8a7a', jupe: '#4a5a74', bas: '#c8b8a4', coiffure: 'carre' },
    ecoliere: enfant({ haut: BLANC, col: '#33507a', jupe: '#33507a', bas: '#e8dccc', coiffure: 'nattes', sac: 'randoseru', chapeau: { sorte: 'bob', c: '#f2c443', c2: '#e8b432' } }),
    ecoliereRose: enfant({ haut: '#f0a8bc', jupe: '#8a6aa4', bas: '#e8dccc', coiffure: 'nattes', ruban: '#f2c443' }),
    ecoliereCarreaux: enfant({ haut: carreaux('#e8e0cc', '#c86a5a', 0.05), jupe: '#4a5a7a', bas: '#e8dccc', coiffure: 'carre' }),
    ecolierBleu: enfant({ haut: '#4a7ab8', bas: '#3a4560', chapeau: casquette('#3a5a94', '#f2c443'), coiffure: 'court', sac: 'randoseru', sacC: '#2a2a34' }),
    ecolierBleu2: enfant({ haut: rayures('#f2ece0', '#3a6aa4', 0.05), bas: '#5a5a4a', coiffure: 'court', chapeau: { sorte: 'foulard', c: BLANC } }),
    ecolierRouge: enfant({ haut: '#d84a40', bas: '#3a4560', coiffure: 'court', chapeau: casquette('#d84a40', '#f4f1e8') }),
    enfantJaune: enfant({ haut: '#f2c443', bas: JEAN, chapeau: casquette('#5a9a6a', '#4a8a5a') }),
    enfantVert: enfant({ haut: '#5aa070', bas: '#7a5a3a', coiffure: 'court', echarpe: '#f2e0b0' }),
    enfantRouge: enfant({ haut: rayures('#e8584a', '#f8ecd8', 0.05), jupe: '#3a5a94', bas: '#e8dccc', coiffure: 'nattes', ruban: '#3a7ac0' }),
    sport0: { haut: BLANC, col: '#3a6ab0', bas: '#3a6ab0', chaussures: BLANC, chapeau: { sorte: 'bandeau', c: BLANC } },
    sport1: { haut: BLANC, col: '#c8402c', bas: '#b83a34', chaussures: BLANC, coiffure: 'carre', chapeau: { sorte: 'bandeau', c: '#e0402e' } },
    // ---- la fête
    yukataGris: { yukata: true, haut: rayures('#5a6478', '#a8b4c0', 0.05), bas: '#5a6478', obi: '#2f3440', vieux: true, chaussures: '#8a6a44' },
    kimonoNoir: { yukata: true, haut: Object.assign((x, y, z) => (y < -0.06 && hasard(Math.round(x * 24), Math.round(z * 24 + y * 20)) > 0.6 ? '#e2b84a' : '#2c2a34'), { motif: ['fleurs', 0, '#2c2a34', '#e2b84a', '#d8a83a'] }), bas: '#2c2a34', obi: '#d8b060', coiffure: 'chignon', chaussures: '#e8e0d0' },
    danse0: { yukata: true, haut: fleurs('#f4f1ea', '#3a6ab0', '#6a9ad0'), bas: '#f4f1ea', obi: '#c8402c', coiffure: 'chignon', chaussures: '#b88a52' },
    danse1: { yukata: true, haut: rayures('#2f5a9a', '#e8eef4', 0.07), bas: '#2f5a9a', obi: '#f2c443', chapeau: { sorte: 'bandeau', c: BLANC }, chaussures: '#b88a52' },
    danse2: { yukata: true, haut: fleurs('#e8607a', '#f8e4e8', '#f2d27a'), bas: '#e8607a', obi: '#4a8a6a', coiffure: 'carre', chaussures: '#b88a52' },
    danse3: { yukata: true, haut: fleurs('#3a3f6a', '#e8a0c0', '#c8d4e8'), bas: '#3a3f6a', obi: '#e8d8a0', coiffure: 'chignon', chaussures: '#b88a52' },
    danse4: { yukata: true, haut: carreaux('#5a9a8a', '#e8f0e4', 0.06), bas: '#5a9a8a', obi: '#8a3a5a', vieux: true, chaussures: '#b88a52' },
    mariee: { yukata: true, haut: '#fbf8f2', bas: '#fbf8f2', obi: '#f4ecdc', col: '#f0d8d4', chapeau: { sorte: 'voile', c: '#fdfbf6' }, chaussures: BLANC },
    marie: { yukata: true, haut: '#26262e', bas: '#4a4a56', obi: '#e8e4d8', col: BLANC, chaussures: BLANC },
  };
}

// ---------------------------------------------------------------- Les textes (les faits viennent de miyoshi-city.jp et de miyoshi-tourism.jp ; les gens, le registre et le secret sont inventés)
const TEXTES = {
  fr: {
    noms: { factrice: 'La factrice', fermier: 'Le fermier', obaachan: 'La grand-mère', dormeur: 'Le dormeur', chauffeur: 'Le chauffeur du bus', benevole: 'La bénévole', eleve: 'L’ancien élève', danseuse: 'La danseuse', touriste: 'Le voyageur', gamin: 'Le petit garçon', randonneuse: 'La randonneuse' },
    tampons: {
      abribus: ['L’abribus', 'au début de la route : s’asseoir à la place libre, parmi ceux qui attendent'],
      engawa: ['Le dormeur', 'à la vieille maison : sur la véranda, trouver celui qui n’est pas un épouvantail'],
      kobo: ['L’atelier', 'dans l’atelier des épouvantails : fabriquer le sien'],
      kyoshitsu: ['Le visage au tableau', 'à l’école, dans la classe : finir le visage en sept lettres'],
      taiiku: ['La fête des sports', 'au gymnase de l’école : lancer les balles dans le panier'],
    },
    arrivee: ['Te voilà à Nagoro, tout au fond de la vallée d’Iya, à environ 900 mètres d’altitude.', 'Ici vivent une poignée d’habitants… et plus de 300 épouvantails. Ouvre l’œil : certains sont très ressemblants !'],
    // ---- l'abribus
    busAttente: ['Tu t’assois. Personne ne dit rien. Le bus ne vient pas.', 'Tu fermes les yeux une seconde…'],
    busVoisin: ['Dis… Ta voisine ne regardait pas la route, tout à l’heure ?', 'Maintenant, c’est toi qu’elle regarde. Avec un grand sourire cousu.'],
    busCompagnon: { kon: ['« Elle n’a pas bougé. Je l’ai surveillée. Enfin… presque tout le temps. »'], pon: ['« Pon… Elle a peut-être un gâteau dans son sac ? »'], chapu: ['« Chapu ! Bonjour, madame ! … Elle ne répond pas. »'], gao: ['« Gao. Même pas peur. … Un peu. »'], fuwa: ['« Fuwa… Elle attend depuis longtemps. Elle est patiente. »'], saya: ['« Les objets faits avec soin finissent par nous regarder. C’est une vieille histoire. »'] },
    arret: ['« かかしの里 バス停 » : l’arrêt du village des épouvantails.', 'Ce n’est pas un vrai arrêt ! Le vrai, 名頃下, est un peu plus loin, devant l’école.'],
    // ---- les gens
    factrice: ['Bonjour ! Ici, je distribue le courrier à tout le monde. Enfin… à ceux qui savent lire.', 'La première semaine, j’ai salué un épouvantail pendant trois jours. Il ne répondait jamais : je le croyais fâché !'],
    factriceNuit: ['Ma tournée est finie, mais je fais encore un tour. La nuit, dans les phares, ils ont tous l’air de marcher.'],
    fermier: ['Ici, on cultive la pomme de terre « gōshi-imo » et le sarrasin.', 'Les gerbes sèchent sur les grands râteliers de bois. On les appelle « hade ».'],
    fermierNuit: ['Le champ est bien gardé, la nuit. Huit paires d’yeux, et pas une qui se ferme !'],
    chauffeur: ['Le bus, c’est le lien avec la ville. Il faut changer en route : la vallée est longue !', 'Plus haut, il y a le mont Miune, 1 894 mètres. Les randonneurs descendent ici.'],
    chauffeurNuit: ['Plus de bus ce soir. Demain matin, j’aurai sûrement des passagers. Des vrais, j’espère !'],
    eleve: ['J’étais à l’école ici, petit. La cour me paraissait immense.', 'Elle a fermé le 31 mars 2012. Va voir la classe, au fond : les élèves y sont encore, à leur façon.'],
    eleveNuit: ['La nuit, l’école vide ne fait pas peur. Elle a l’air de dormir.'],
    touriste: ['J’ai demandé mon chemin à un monsieur, là-bas. Très poli. Il m’a laissé parler dix minutes.', 'C’était un épouvantail.'],
    touristeNuit: ['Je voulais partir avant la nuit… mais c’est encore plus beau maintenant. Et un peu plus inquiétant.'],
    gamin: ['On joue à « un, deux, trois, soleil » ! Moi contre eux.', 'Ils ne bougent jamais. Je perds à chaque fois !'],
    gaminNuit: ['J’ai le droit de rester encore un peu. Eux, ils n’ont même pas d’heure pour se coucher !'],
    randonneuse: ['La rivière, là-dessous, c’est l’Iya-gawa. Le grand mur, au fond, c’est le barrage de Nagoro.', 'Celui qui pêche n’a rien pris de la journée. Normal : il est rempli de papier journal.'],
    randonneuseNuit: ['Écoute : la rivière et le vent. C’est tout.'],
    obaachanSoir: ['Assieds-toi sur la véranda si tes jambes fatiguent. Il reste un coussin rouge. Ils ne prennent pas de place, tu verras.', 'Veux-tu attendre le soir avec nous ?'],
    obaachanMatin: ['On est bien, le soir, en compagnie. Veux-tu rester jusqu’au matin ?'],
    // ---- la véranda de la vieille maison
    rangee_mamie: ['Registre : « Madame Plis. Connaît tous les potins du village. N’en répète aucun. »'],
    rangee_fleurie: ['Registre : « Madame Bleuet. A planté ses choux avant tout le monde. Attend toujours qu’ils poussent. »'],
    rangee_papi: ['Registre : « Monsieur Sieste. Dit qu’il réfléchit. » … Il a des boutons à la place des yeux : ce n’est pas lui qui dort.'],
    rangee_ecolierBleu: ['Registre : « Le petit Ao. A fini ses devoirs. Depuis longtemps. »'],
    rangee_tricot: ['Registre : « Mademoiselle Maille. Tricote une écharpe pour l’hiver prochain. Ou celui d’après. »'],
    rangee_peintre: ['Registre : « Monsieur Pinceau. Peint la montagne d’en face. Elle pose bien : elle ne bouge pas non plus. »'],
    rangee_cuisiniere: ['Registre : « Madame Soba. Ses nouilles sont les meilleures de la vallée. Personne n’y a encore goûté. »'],
    rangee_facteur: ['Registre : « Monsieur Timbre. Garde une lettre dans son sac. Il a oublié pour qui. »'],
    rangee_musicien: ['Registre : « Monsieur Tempo. Joue très doucement. Tends l’oreille… Non ? Plus doucement encore. »'],
    dormeurDoute: ['Un chapeau de paille, des joues rondes… Tiens. Une bulle gonfle et dégonfle au bout de son nez.', 'Les épouvantails ne font pas de bulles. Si ?'],
    dormeurQuestion: ['Que fais-tu ?'],
    dormeurChoix: ['« Bonjour ! »', 'Le laisser dormir'],
    dormeurReveil: ['Hein ? Quoi ? Ah… Bonjour ! Je me suis assis cinq minutes pour leur tenir compagnie.', 'C’est la troisième fois cette semaine qu’on me prend en photo !'],
    dormeur: ['Ils ont une qualité rare : ils écoutent jusqu’au bout.', 'Il reste une place, sur le coussin rouge. Essaie de ne pas bouger, pour voir.'],
    dormeurNuit: ['Je rentrerai tout à l’heure. On est si bien, ici, sous la lanterne.'],
    engawaCompagnon: { kon: ['« Il respirait. Moi, je l’avais remarqué tout de suite. »'], pon: ['« Pon ! Une sieste au soleil… Il a raison. »'], chapu: ['« Chapu ! Une bulle ! Elle n’a pas éclaté ! »'], gao: ['« Gao. J’ai sursauté. Un peu. »'], fuwa: ['« Fuwa… Il rêvait peut-être qu’il était un épouvantail. »'], saya: ['« Parmi les immobiles, celui qui respire est le plus étrange. »'] },
    // ---- l'atelier
    benevole: ['Bienvenue à l’atelier des épouvantails (かかし工房) ! Avant, c’était l’école maternelle.', 'Tout est fait avec de vieux vêtements donnés. Veux-tu fabriquer ton épouvantail ?'],
    benevoleEncore: ['Ton épouvantail se plaît bien, dehors. Veux-tu en fabriquer un autre ? Il prendra sa place.'],
    benevoleNon: ['Reviens quand tu veux. Les aiguilles ne sont pas pressées.'],
    atelierCorps: ['D’abord, le corps : une croix de bois, puis du papier journal. Il en faut plus de 80 feuilles !', 'Et pour le nez, on pince le tissu avec quelques points de couture.'],
    atelierVisage: ['Quel visage ?'],
    atelierVisageChoix: ['Des yeux en boutons', 'Les yeux fermés, tout doux', 'Des yeux tout ronds, étonnés'],
    atelierHabit: ['Que porte-t-il ?'],
    atelierHabitChoix: ['Un tablier et une chemise rayée', 'Un yukata à fleurs', 'Une veste et une écharpe rouge'],
    atelierChapeau: ['Et sur la tête ?'],
    atelierChapeauChoix: ['Un chapeau de paille', 'Un fichu à fleurs', 'Une casquette jaune'],
    atelierFini: ['Voilà ! En vrai, il faut environ deux jours pour en faire un. Dehors, il tient à peu près deux ans.', 'Allons lui trouver une place.'],
    atelierPlace: ['Ton épouvantail salue la route, au bord de la place. Il sera là à ta prochaine visite.'],
    koboCompagnon: { kon: ['« Il te ressemble. Le sourire, surtout. »'], pon: ['« Pon ! Tu m’en fais un avec un gros ventre ? »'], chapu: ['« Chapu ! Il me fait coucou ! Coucou ! »'], gao: ['« Gao. Nouveau copain. »'], fuwa: ['« Fuwa… J’ai glissé un brin de paille dans sa poche. Pour la chance. »'], saya: ['« Deux ans dehors, sous la pluie et la neige. C’est un gardien courageux. »'] },
    registre: ['« かかし基本台帳 » : le registre des épouvantails. Chacun a son nom, son caractère, son histoire.', 'Une page est vierge : « Petite fille, bonnet rouge. Ne tient pas en place. »'],
    tetes: ['Des têtes rondes attendent leur corps sur l’étagère. Elles ont déjà l’air de bavarder.'],
    mien: ['Ton épouvantail ! Il salue les voitures. Il n’en passe pas beaucoup, mais il les salue toutes.'],
    mienVide: ['« あなたのかかし » : ton épouvantail. Le socle est vide. L’atelier est juste derrière, la maison crème à la véranda.'],
    // ---- l'école
    histoire: ['« L’histoire de l’école de Nagoro ». L’école a fermé le 31 mars 2012.', 'Ses deux derniers élèves étaient en cinquième année. Ils ont fabriqué leurs propres épouvantails : ils sont assis dans la classe.'],
    village: ['« 天空の村 » : le village du ciel. Pendant la construction du barrage, plus de 300 personnes vivaient ici. Il y avait des auberges, des boutiques, un coiffeur…', 'Ayano Tsukimi (綾野月美), de retour dans la vallée en 2002, sème des graines : rien ne pousse. La faute aux oiseaux ? Un épouvantail !', 'Ce premier épouvantail ressemblait à son père. Les voisins s’y trompaient : ils lui disaient bonjour.'],
    coureurs: ['Trois coureurs sur la ligne. Le drapeau est levé. Personne ne part jamais en avance !'],
    henoheIntro: ['Au tableau, quelqu’un a commencé un dessin : un visage écrit avec des lettres.', 'Regarde : へ et へ pour les sourcils, の et の pour les yeux…'],
    henoheNez: ['Quelle lettre fait le nez ?'],
    henoheNezChoix: ['し', 'も', 'ん'],
    henoheBouche: ['Et la bouche, un peu boudeuse ?'],
    henoheBoucheChoix: ['へ', 'ろ', 'い'],
    henoheTour: ['Et la dernière, qui fait le tour du visage ?'],
    henoheTourChoix: ['つ', 'ひ', 'じ'],
    henoheFaux: ['Hmm… Ce ne serait pas très ressemblant. Essaie encore !'],
    henoheFini: ['へのへのもへじ ! « He-no-he-no-mo-he-ji » : sept lettres, un visage.', 'Au Japon, tous les enfants savent le dessiner. On le voit souvent sur la tête des épouvantails.'],
    henoheEncore: ['Le visage en sept lettres est au tableau. L’effacer et recommencer ?'],
    henoheCompagnon: { kon: ['« Il te regarde d’un drôle d’air. Je l’aime bien. »'], pon: ['« Pon ! On dirait moi avant le déjeuner. »'], chapu: ['« Chapu ! He-no-he-no… encore ! »'], gao: ['« Gao. Sourcils. »'], fuwa: ['« Fuwa… Moi, il suffit d’un rond. »'], saya: ['« Sept signes, et quelqu’un est là. L’écriture est une magie. »'] },
    // ---- le gymnase
    balles: ['« Tama-ire » (玉入れ) : on lance des balles dans un grand panier perché. C’est le jeu des fêtes de l’école.', 'Les épouvantails ont déjà tout raté. À toi ?'],
    ballesConsigneOrdi: ['Huit balles. Le point va et vient : appuie sur A (ou clique) quand il passe dans le vert.', 'À gauche du vert, la balle retombe trop court ; à droite, elle passe par-dessus.'],
    ballesConsigneTel: ['Huit balles. Le point va et vient : touche l’écran quand il passe dans le vert.', 'À gauche du vert, la balle retombe trop court ; à droite, elle passe par-dessus.'],
    ballesAide: 'Lance quand le point est dans le vert !',
    ballesReste: (n) => (n > 1 ? `${n} balles` : 'dernière balle'),
    ballesFin: (n, m) => [`${n} sur 8 ! ${['Le panier déborde : les épouvantails en restent sans voix.', 'Joli score : ton équipe applaudit… en silence.', 'Le panier est haut ! Attends bien le vert, et lance sans te presser.'][m]}`],
    ballesRecord: (n) => [`Nouveau record : ${n} sur 8 !`],
    ballesRecordNon: (n) => [`Ton record reste ${n} sur 8.`],
    ballesEncore: ['On ramasse les balles et on recommence ?'],
    ballesCompagnon: { kon: ['« J’aurais visé un peu plus à gauche. Facile à dire, d’ici. »'], pon: ['« Pon ! J’ai rattrapé une balle avec mon ventre. »'], chapu: ['« Chapu ! Encore ! Encore ! »'], gao: ['« Gao. Panier haut. »'], fuwa: ['« Fuwa… J’aurais pu les poser dedans, en volant. »'], saya: ['« Rouge contre blanc, comme dans les batailles d’autrefois. En plus joyeux. »'] },
    danseuse: ['C’est l’Awa Odori, la danse de notre région, Tokushima ! Ici, la troupe s’appelle « Kakashi-ren ».', 'Deux temps, les mains en l’air… Tu danses avec nous ?'],
    danseuseNon: ['Une autre fois ! La troupe ne bouge pas d’ici.'],
    danseuseOui: ['Allez ! Les mains en l’air, et un, et deux !'],
    danseuseFin: ['Très bien ! Tu es le plus souple de la troupe. Les autres sont un peu raides…'],
    mariage: ['Sur la scène, un mariage : les mariés, la famille, et le rideau rouge et blanc des grands jours.'],
    corde: ['Le tir à la corde (綱引き). Personne ne gagne, personne ne lâche. Cela peut durer des années.'],
    // ---- la route, la place, les champs
    champ: ['« 畑に入らないでください » : n’entre pas dans les champs, s’il te plaît.', 'Les photos, depuis la route, c’est avec plaisir !'],
    epouvantail: ['Un épouvantail à l’ancienne : deux bâtons en croix et un vieux chapeau. Le grand-père de tous les autres.'],
    poteau: ['« かかしの里 », Kakashi no Sato : le village des épouvantails.', 'Les deux du poteau accueillent tout le monde. Ils sont là depuis ce matin. Et hier. Et avant-hier.'],
    gouter: ['Un goûter de « dekomawashi » : tofu, pomme de terre et konjac en brochette, grillés avec du miso.', 'Il reste un rondin libre. Le plat, lui, est toujours plein.'],
    pecheurT: ['Le pêcheur surveille sa ligne. Le poisson surveille le pêcheur. Match nul.'],
    barrage: ['« 名頃ダム » : le barrage de Nagoro, 37 mètres de haut, bâti au début des années 1960.', 'Des centaines de personnes vivaient alors dans le village.'],
    chantier: ['La route est barrée. Les ouvriers ne travaillent pas très vite : ce sont des épouvantails.', 'Par là, la route 439 redescend vers la vallée d’Iya.'],
    chantierSud: ['La route est barrée ici aussi. Par là, on monte vers le double pont de lianes et le mont Tsurugi.'],
    chatAtelier: ['Le chat de l’atelier dort sur le pas de la porte. Lui aussi pourrait passer pour un faux… mais il ronronne.'],
    chatEcole: ['Le chat de l’école te suit des yeux. Le dernier élève à venir tous les jours !'],
    shiba: ['Le shiba surveille le goûter. Il est le seul à avoir essayé de manger les brochettes.'],
    // ---- le secret : la petite absente
    absente: [
      ['Une petite fille de chiffon, un bonnet rouge, des nattes. Son étiquette dit : « 5e année ».', 'Que fait-elle toute seule ici ? Ses yeux de boutons fixent le pont qui mène à l’école.'],
      ['Encore elle ! Elle était au bord du champ, tout à l’heure… Pas de doute.', 'Maintenant, ses yeux regardent la cour. On dirait qu’elle a envie de faire de la balançoire.'],
      ['La balançoire bouge encore un peu. Il n’y a pas de vent.', 'La petite au bonnet rouge regarde du côté du gymnase : la fête des sports !'],
      ['Assise sur une caisse, devant le gymnase. Elle a un bout de fil rouge qui dépasse de la manche.', 'Ses yeux cherchent, de l’autre côté du pont… l’atelier où l’on recoud les épouvantails.'],
      ['Sur le banc de l’atelier ! Sa manche est recousue, bien proprement. Par qui ?', 'Dans sa main, un petit papier : « Je suis prête. Je retourne en classe. »'],
    ],
    absenteRemarque: { kon: ['« Attends. Sur le muret, la petite au bonnet rouge… Elle vient de bouger. Allons la voir. »'], pon: ['« Pon ! La petite au bonnet rouge, sur le muret… Elle a gigoté ! On va voir ? »'], chapu: ['« Chapu ! Là, sur le muret ! Le bonnet rouge a bougé ! »'], gao: ['« Gao… Le bonnet rouge, sur le muret. Ça a bougé. Va voir. Moi, je regarde d’ici. »'], fuwa: ['« Fuwa… Sur le muret, quelqu’un se dandine. Un bonnet rouge. Approchons. »'], saya: ['« Tous sont immobiles ici. Sauf une : le bonnet rouge, sur le muret. »'] },
    absenteTemoin: [
      [['Dis, tu n’aurais pas vu une petite au bonnet rouge ? Elle laisse traîner un fil de laine partout.', 'Je crois qu’elle est assise sur le muret, au bord de la route, entre le champ et la vieille maison.'], ['Ce fil rouge, par terre, au bord de la route ? Il mène au muret, sous la vieille maison. Va voir qui est au bout !']],
      [['La petite au bonnet rouge ? Elle a filé vers la rivière. Regarde au bout du pont, du côté de l’école.'], ['Il y a un fil de laine rouge sur le pont de l’école. Quelqu’un est assis au bout, je crois.']],
      [['La petite au bonnet rouge ? Je l’ai aperçue dans la cour de l’école. Près de la balançoire.'], ['La balançoire de l’école grince toute seule… Enfin, toute seule. Avec un bonnet rouge dessus.']],
      [['La petite au bonnet rouge ? Du côté du gymnase. Elle a trouvé une caisse pour s’asseoir.'], ['Un fil rouge traverse la cour de l’école, jusqu’au gymnase. Il est de plus en plus long, son fil !']],
      [['La petite au bonnet rouge ? Elle est revenue par ici. Elle attend sur le banc de l’atelier, sous la véranda.'], ['Sa manche était tout effilochée. Je parie qu’elle est à l’atelier, celui où l’on recoud les épouvantails.']],
      [['La petite au bonnet rouge ? Elle est repassée par le pont, bien droite. Je crois qu’elle retourne en classe.'], ['Va voir dans la classe de l’école, au premier rang. J’ai entendu quelqu’un tirer une chaise.']],
    ],
    absentePiste: ['La petite au bonnet rouge regardait le pont qui mène à l’école.', 'La petite au bonnet rouge regardait la cour, vers la balançoire.', 'La petite au bonnet rouge regardait du côté du gymnase.', 'La petite au bonnet rouge cherchait des yeux l’atelier des épouvantails.', 'La petite au bonnet rouge retourne en classe.'],
    absenteCompagnon: { kon: ['« Je note : elle était là. On vérifiera en repassant. »'], pon: ['« Pon… Elle a cligné ? Non. Si ? »'], chapu: ['« Chapu ! On la suit ! »'], gao: ['« Gao. … Je reste derrière toi. »'], fuwa: ['« Fuwa… Elle fait l’école buissonnière. »'], saya: ['« Elle ne bouge que si l’on ne regarde pas. Allons-nous-en, pour voir. »'] },
    bureauVide: ['Un bureau vide, au premier rang. Le cahier est ouvert, le crayon est taillé.', 'Au tableau : « Absents aujourd’hui : une élève. » Où peut-elle bien être ? Elle est sûrement dehors, par ce beau temps…'],
    bureauCherche: ['Son bureau est toujours vide. La petite au bonnet rouge se promène encore dans le village.', 'Chaque fois, elle regarde l’endroit où elle veut aller.'],
    bureauRevenue: ['Elle est revenue ! Assise bien droite à son bureau, le bonnet rouge un peu de travers.'],
    bureauAppel: ['Au tableau, la craie a changé toute seule : « 全員出席 ». Toute la classe est là.'],
    bureauFini: ['La petite au bonnet rouge est à sa place. Son cahier est couvert de dessins : un pont, une balançoire, une caisse, une aiguille.'],
    bureauCompagnon: { kon: ['« Présente. Affaire classée. »'], pon: ['« Pon ! Et c’est l’heure de la cantine ? »'], chapu: ['« Chapu ! Bienvenue en classe ! »'], gao: ['« Gao. Contente. Moi aussi. »'], fuwa: ['« Fuwa… Demain, elle ressortira peut-être. »'], saya: ['« Elle voulait seulement qu’on la cherche. Comme tout le monde. »'] },
    absenteKoban: ['Dans le casier du bureau, quelque chose tinte : un koban, emballé dans un papier. « Merci de m’avoir cherchée. »'],
  },
  en: {
    noms: { factrice: 'The mail carrier', fermier: 'The farmer', obaachan: 'The grandma', dormeur: 'The sleeper', chauffeur: 'The bus driver', benevole: 'The volunteer', eleve: 'The former pupil', danseuse: 'The dancer', touriste: 'The traveller', gamin: 'The little boy', randonneuse: 'The hiker' },
    tampons: {
      abribus: ['The bus shelter', 'at the start of the road: sit in the free seat, among those who are waiting'],
      engawa: ['The sleeper', 'at the old house: on the veranda, find the one who is not a scarecrow'],
      kobo: ['The workshop', 'in the scarecrow workshop: make your own'],
      kyoshitsu: ['The face on the board', 'at the school, in the classroom: finish the seven-letter face'],
      taiiku: ['Sports day', 'in the school gym: throw the balls into the basket'],
    },
    arrivee: ['Here you are in Nagoro, deep in the Iya Valley, about 900 metres up.', 'A handful of people live here… and more than 300 scarecrows. Keep your eyes open: some are very lifelike!'],
    busAttente: ['You sit down. Nobody says a word. No bus comes.', 'You close your eyes for a second…'],
    busVoisin: ['Wait… Wasn’t your neighbour watching the road just now?', 'Now she is watching you. With a big stitched smile.'],
    busCompagnon: { kon: ['“She didn’t move. I kept watch. Well… nearly all the time.”'], pon: ['“Pon… Maybe she has a cake in her bag?”'], chapu: ['“Chapu! Hello, madam! … She won’t answer.”'], gao: ['“Gao. Not scared. … A little.”'], fuwa: ['“Fuwa… She has been waiting a long time. She is patient.”'], saya: ['“Things made with care end up looking back at us. It is an old story.”'] },
    arret: ['“かかしの里 バス停”: the scarecrow village bus stop.', 'It isn’t a real stop! The real one, 名頃下, is a little further on, in front of the school.'],
    factrice: ['Hello! I bring the mail to everyone here. Well… to everyone who can read.', 'My first week, I greeted a scarecrow three days in a row. It never answered: I thought it was cross with me!'],
    factriceNuit: ['My round is over, but I’m taking one last walk. At night, in the headlights, they all seem to be moving.'],
    fermier: ['We grow “gōshi-imo” potatoes and buckwheat here.', 'The sheaves dry on those tall wooden racks. We call them “hade”.'],
    fermierNuit: ['The field is well guarded at night. Eight pairs of eyes, and not one of them ever closes!'],
    chauffeur: ['The bus is our link to town. You have to change on the way: it’s a long valley!', 'Higher up is Mount Miune, 1,894 metres. Hikers get off here.'],
    chauffeurNuit: ['No more buses tonight. I’ll have passengers in the morning. Real ones, I hope!'],
    eleve: ['I went to school here as a child. The yard seemed enormous.', 'It closed on 31 March 2012. Go and see the classroom at the end: the pupils are still there, in their own way.'],
    eleveNuit: ['An empty school isn’t scary at night. It just looks asleep.'],
    touriste: ['I asked a man over there for directions. Very polite. He let me talk for ten minutes.', 'He was a scarecrow.'],
    touristeNuit: ['I meant to leave before dark… but it’s even more beautiful now. And a little more eerie.'],
    gamin: ['We’re playing “red light, green light”! Me against them.', 'They never move. I lose every time!'],
    gaminNuit: ['I’m allowed to stay up a bit longer. They don’t even have a bedtime!'],
    randonneuse: ['The river down there is the Iya. The big wall at the end is the Nagoro dam.', 'That one fishing hasn’t caught a thing all day. No wonder: he’s stuffed with newspaper.'],
    randonneuseNuit: ['Listen: the river and the wind. That’s all.'],
    obaachanSoir: ['Sit on the veranda if you’re tired. There’s a red cushion left. They don’t take up much room, you’ll see.', 'Would you like to wait for the evening with us?'],
    obaachanMatin: ['Evenings are nice in good company. Will you stay until morning?'],
    rangee_mamie: ['Register: “Mrs Pleat. Knows all the village gossip. Repeats none of it.”'],
    rangee_fleurie: ['Register: “Mrs Cornflower. Planted her cabbages before anyone else. Still waiting for them to grow.”'],
    rangee_papi: ['Register: “Mr Nap. Says he is thinking.” … He has buttons for eyes: he’s not the one asleep.'],
    rangee_ecolierBleu: ['Register: “Little Ao. Has finished his homework. A long time ago.”'],
    rangee_tricot: ['Register: “Miss Stitch. Knitting a scarf for next winter. Or the one after.”'],
    rangee_peintre: ['Register: “Mr Brush. Paints the mountain opposite. It’s a good model: it doesn’t move either.”'],
    rangee_cuisiniere: ['Register: “Mrs Soba. Her noodles are the best in the valley. Nobody has tasted them yet.”'],
    rangee_facteur: ['Register: “Mr Stamp. Keeps a letter in his bag. Has forgotten who it’s for.”'],
    rangee_musicien: ['Register: “Mr Tempo. Plays very softly. Listen… No? Even softer than that.”'],
    dormeurDoute: ['A straw hat, round cheeks… Hang on. A bubble is swelling and shrinking at the tip of his nose.', 'Scarecrows don’t blow bubbles. Do they?'],
    dormeurQuestion: ['What do you do?'],
    dormeurChoix: ['“Hello!”', 'Let him sleep'],
    dormeurReveil: ['Huh? What? Oh… hello! I sat down for five minutes to keep them company.', 'That’s the third time this week someone has taken my picture!'],
    dormeur: ['They have a rare quality: they listen right to the end.', 'There’s a seat left, on the red cushion. Try not to move, just to see.'],
    dormeurNuit: ['I’ll go home in a while. It’s so nice here, under the lantern.'],
    engawaCompagnon: { kon: ['“He was breathing. I noticed straight away.”'], pon: ['“Pon! A nap in the sun… He’s right.”'], chapu: ['“Chapu! A bubble! It didn’t pop!”'], gao: ['“Gao. I jumped. A little.”'], fuwa: ['“Fuwa… Maybe he was dreaming he was a scarecrow.”'], saya: ['“Among the motionless, the one who breathes is the strangest.”'] },
    benevole: ['Welcome to the scarecrow workshop (かかし工房)! This used to be the nursery school.', 'Everything is made from donated old clothes. Would you like to make your own scarecrow?'],
    benevoleEncore: ['Your scarecrow is happy out there. Would you like to make another one? It will take its place.'],
    benevoleNon: ['Come back whenever you like. Needles are never in a hurry.'],
    atelierCorps: ['First, the body: a wooden cross, then newspaper. It takes more than 80 sheets!', 'And for the nose, you pinch the cloth with a few stitches.'],
    atelierVisage: ['Which face?'],
    atelierVisageChoix: ['Button eyes', 'Eyes gently closed', 'Round, surprised eyes'],
    atelierHabit: ['What does it wear?'],
    atelierHabitChoix: ['An apron and a striped shirt', 'A flowered yukata', 'A jacket and a red scarf'],
    atelierChapeau: ['And on its head?'],
    atelierChapeauChoix: ['A straw hat', 'A flowered headscarf', 'A yellow cap'],
    atelierFini: ['There! A real one takes about two days to make. Outdoors, it lasts about two years.', 'Let’s find it a spot.'],
    atelierPlace: ['Your scarecrow waves at the road, at the edge of the square. It will be there on your next visit.'],
    koboCompagnon: { kon: ['“It looks like you. Especially the smile.”'], pon: ['“Pon! Will you make me one with a big belly?”'], chapu: ['“Chapu! It’s waving at me! Hello!”'], gao: ['“Gao. New friend.”'], fuwa: ['“Fuwa… I slipped a bit of straw in its pocket. For luck.”'], saya: ['“Two years outdoors, in rain and snow. A brave guardian.”'] },
    registre: ['“かかし基本台帳”: the scarecrow register. Each one has a name, a character, a story.', 'One page is blank: “Little girl, red hat. Won’t sit still.”'],
    tetes: ['Round heads wait on the shelf for their bodies. They already seem to be chatting.'],
    mien: ['Your scarecrow! It waves at the cars. Not many go by, but it waves at every one.'],
    mienVide: ['“あなたのかかし”: your scarecrow. The stand is empty. The workshop is just behind, the cream house with the veranda.'],
    histoire: ['“The story of Nagoro school”. The school closed on 31 March 2012.', 'Its last two pupils were fifth-graders. They made their own scarecrows, and these sit in the classroom.'],
    village: ['“天空の村”: the village in the sky. While the dam was being built, more than 300 people lived here. There were inns, shops, a barber…', 'Ayano Tsukimi (綾野月美) came back to the valley in 2002 and sowed some seeds: nothing grew. Birds, perhaps? A scarecrow, then!', 'That first scarecrow looked like Ayano’s father. The neighbours were fooled: they said hello to it.'],
    coureurs: ['Three runners on the line. The flag is up. No false starts here, ever!'],
    henoheIntro: ['Someone has started a drawing on the board: a face written with letters.', 'Look: へ and へ for the eyebrows, の and の for the eyes…'],
    henoheNez: ['Which letter makes the nose?'],
    henoheNezChoix: ['し', 'も', 'ん'],
    henoheBouche: ['And the mouth, a little sulky?'],
    henoheBoucheChoix: ['へ', 'ろ', 'い'],
    henoheTour: ['And the last one, going round the face?'],
    henoheTourChoix: ['つ', 'ひ', 'じ'],
    henoheFaux: ['Hmm… That wouldn’t look much like a face. Try again!'],
    henoheFini: ['へのへのもへじ! “He-no-he-no-mo-he-ji”: seven letters, one face.', 'Every child in Japan can draw it. You often see it on scarecrows’ heads.'],
    henoheEncore: ['The seven-letter face is on the board. Wipe it off and start again?'],
    henoheCompagnon: { kon: ['“It’s giving you a funny look. I like it.”'], pon: ['“Pon! That’s me before lunch.”'], chapu: ['“Chapu! He-no-he-no… again!”'], gao: ['“Gao. Eyebrows.”'], fuwa: ['“Fuwa… For me, one circle is enough.”'], saya: ['“Seven signs, and someone is there. Writing is a kind of magic.”'] },
    balles: ['“Tama-ire” (玉入れ): you throw balls into a tall basket. It’s the school sports day game.', 'The scarecrows have missed every shot. Your turn?'],
    ballesConsigneOrdi: ['Eight balls. The dot moves back and forth: press A (or click) when it crosses the green.', 'Left of the green, the ball falls short; right of it, it flies over.'],
    ballesConsigneTel: ['Eight balls. The dot moves back and forth: tap the screen when it crosses the green.', 'Left of the green, the ball falls short; right of it, it flies over.'],
    ballesAide: 'Throw when the dot is in the green!',
    ballesReste: (n) => (n > 1 ? `${n} balls` : 'last ball'),
    ballesFin: (n, m) => [`${n} out of 8! ${['The basket is overflowing: the scarecrows are speechless.', 'Nice score: your team is clapping… in silence.', 'That basket is high! Wait for the green, and take your time.'][m]}`],
    ballesRecord: (n) => [`New record: ${n} out of 8!`],
    ballesRecordNon: (n) => [`Your record is still ${n} out of 8.`],
    ballesEncore: ['Shall we pick up the balls and go again?'],
    ballesCompagnon: { kon: ['“I’d have aimed a little to the left. Easy to say from here.”'], pon: ['“Pon! I caught one with my tummy.”'], chapu: ['“Chapu! Again! Again!”'], gao: ['“Gao. High basket.”'], fuwa: ['“Fuwa… I could have floated up and dropped them in.”'], saya: ['“Red against white, as in the battles of old. Only merrier.”'] },
    danseuse: ['This is Awa Odori, the dance of our region, Tokushima! Our troupe here is called “Kakashi-ren”.', 'Two beats, hands in the air… Will you dance with us?'],
    danseuseNon: ['Another time! The troupe isn’t going anywhere.'],
    danseuseOui: ['Come on! Hands up, and one, and two!'],
    danseuseFin: ['Very good! You’re the most supple of the troupe. The others are a bit stiff…'],
    mariage: ['On the stage, a wedding: the couple, the family, and the red and white curtain of great days.'],
    corde: ['The tug-of-war (綱引き). Nobody wins, nobody lets go. This could last for years.'],
    champ: ['“畑に入らないでください”: please don’t walk into the fields.', 'Photos from the road are most welcome!'],
    epouvantail: ['An old-style scarecrow: two crossed sticks and an old hat. The grandfather of all the others.'],
    poteau: ['“かかしの里”, Kakashi no Sato: the village of scarecrows.', 'The two by the post welcome everyone. They’ve been here since this morning. And yesterday. And the day before.'],
    gouter: ['A snack of “dekomawashi”: tofu, potato and konjac on a skewer, grilled with miso.', 'There’s one log left to sit on. The dish, though, is always full.'],
    pecheurT: ['The angler watches the line. The fish watches the angler. It’s a draw.'],
    barrage: ['“名頃ダム”: the Nagoro dam, 37 metres high, built in the early 1960s.', 'Hundreds of people lived in the village back then.'],
    chantier: ['The road is closed. The workers aren’t very fast: they’re scarecrows.', 'That way, Route 439 goes back down the Iya Valley.'],
    chantierSud: ['The road is closed here too. That way, it climbs to the double vine bridges and Mount Tsurugi.'],
    chatAtelier: ['The workshop cat sleeps on the doorstep. It could pass for a fake too… but it purrs.'],
    chatEcole: ['The school cat follows you with its eyes. The last pupil who comes every day!'],
    shiba: ['The shiba keeps an eye on the snack. It’s the only one who has tried to eat the skewers.'],
    absente: [
      ['A little rag girl with a red hat and plaits. Her label says: “5th grade”.', 'What is she doing here all alone? Her button eyes stare at the bridge to the school.'],
      ['Her again! She was by the field a moment ago… You’re sure of it.', 'Now her eyes are on the school yard. She seems to fancy a go on the swing.'],
      ['The swing is still moving a little. There is no wind.', 'The girl in the red hat is looking toward the gym: sports day!'],
      ['Sitting on a crate outside the gym. A bit of red thread sticks out of her sleeve.', 'Her eyes search, across the bridge… for the workshop where scarecrows are mended.'],
      ['On the workshop bench! Her sleeve has been neatly sewn up. By whom?', 'In her hand, a slip of paper: “I’m ready. I’m going back to class.”'],
    ],
    absenteRemarque: { kon: ['“Wait. On the low wall, the little girl in the red hat… She just moved. Let’s go and see.”'], pon: ['“Pon! The little one in the red hat, on the wall… She wiggled! Shall we go and see?”'], chapu: ['“Chapu! There, on the wall! The red hat moved!”'], gao: ['“Gao… The red hat, on the wall. It moved. You go. I’ll watch from here.”'], fuwa: ['“Fuwa… Someone is wiggling on the low wall. A red hat. Let’s go closer.”'], saya: ['“Everyone here keeps still. Except one: the red hat, on the low wall.”'] },
    absenteTemoin: [
      [['Say, have you seen a little girl in a red hat? She leaves a trail of wool everywhere.', 'I think she’s sitting on the low wall by the road, between the field and the old house.'], ['That red thread along the road? It leads to the low wall, below the old house. Go and see who’s at the end!']],
      [['The little girl in the red hat? She went off towards the river. Look at the far end of the bridge, on the school side.'], ['There’s a red woollen thread on the school bridge. Someone is sitting at the end of it, I think.']],
      [['The little girl in the red hat? I spotted her in the schoolyard. Near the swing.'], ['The school swing creaks all by itself… Well, not quite by itself. There’s a red hat on it.']],
      [['The little girl in the red hat? Over by the gym. She found a crate to sit on.'], ['A red thread runs across the schoolyard to the gym. It keeps getting longer, that thread!']],
      [['The little girl in the red hat? She came back this way. She’s waiting on the workshop bench, on the veranda.'], ['Her sleeve was all frayed. I bet she’s at the workshop, where they mend the scarecrows.']],
      [['The little girl in the red hat? She crossed the bridge again, sitting up very straight. I think she’s going back to class.'], ['Go and look in the school classroom, in the front row. I heard someone pull out a chair.']],
    ],
    absentePiste: ['The little girl in the red hat was looking at the bridge to the school.', 'The little girl in the red hat was looking at the yard, towards the swing.', 'The little girl in the red hat was looking towards the gym.', 'The little girl in the red hat was looking for the scarecrow workshop.', 'The little girl in the red hat is going back to class.'],
    absenteCompagnon: { kon: ['“Noted: she was here. We’ll check on the way back.”'], pon: ['“Pon… Did she blink? No. Yes?”'], chapu: ['“Chapu! Let’s follow her!”'], gao: ['“Gao. … I’ll stay behind you.”'], fuwa: ['“Fuwa… She’s playing truant.”'], saya: ['“She only moves when no one is looking. Let us walk away, and see.”'] },
    bureauVide: ['An empty desk in the front row. The notebook is open, the pencil is sharp.', 'On the board: “Absent today: one pupil.” Where can she be? Outside, surely, in this fine weather…'],
    bureauCherche: ['Her desk is still empty. The girl in the red hat is wandering around the village.', 'Each time, she looks at the place where she wants to go next.'],
    bureauRevenue: ['She’s back! Sitting up straight at her desk, the red hat a little crooked.'],
    bureauAppel: ['On the board, the chalk has changed by itself: “全員出席”. The whole class is present.'],
    bureauFini: ['The girl in the red hat is in her seat. Her notebook is full of drawings: a bridge, a swing, a crate, a needle.'],
    bureauCompagnon: { kon: ['“Present. Case closed.”'], pon: ['“Pon! So is it lunchtime now?”'], chapu: ['“Chapu! Welcome to class!”'], gao: ['“Gao. She’s happy. Me too.”'], fuwa: ['“Fuwa… Maybe she’ll go out again tomorrow.”'], saya: ['“She only wanted someone to look for her. As we all do.”'] },
    absenteKoban: ['Something clinks inside the desk: a koban, wrapped in paper. “Thank you for coming to find me.”'],
  },
  ja: {
    noms: { factrice: 'ゆうびんやさん', fermier: 'のうかの　おじさん', obaachan: 'おばあちゃん', dormeur: 'いねむりの　おじさん', chauffeur: 'バスの　うんてんしゅ', benevole: 'ボランティアさん', eleve: 'むかしの　生徒', danseuse: 'おどりの　おねえさん', touriste: '旅の人', gamin: '男の子', randonneuse: '山のぼりの　人' },
    tampons: {
      abribus: ['かかしの　バスてい', 'みちの　はじめ：まって　いる　人たちの　あいだの、あいた　せきに　すわる'],
      engawa: ['いねむり', 'ふるい　いえの　えんがわ：かかしじゃ　ない　人を　見つける'],
      kobo: ['かかし工房', 'かかし工房の　中：じぶんの　かかしを　つくる'],
      kyoshitsu: ['へのへのもへじ', '学校の　きょうしつ：こくばんの　かおを　さいごまで　かく'],
      taiiku: ['大運動会', '学校の　たいいくかん：玉入れを　する'],
    },
    arrivee: ['ここは　名頃。祖谷の　谷の　いちばん　おく、高さ　やく900メートルの　村だよ。', 'すんで　いる　人は　すこし…　かかしは　300より　たくさん！　よく　見てね。人に　そっくりな　かかしも　いるよ。'],
    busAttente: ['こしを　おろした。だれも　なにも　いわない。バスも　こない。', 'ちょっとだけ　めを　つぶる…'],
    busVoisin: ['あれ…　となりの　人、さっきは　みちの　ほうを　見て　いたよね？', 'いまは　きみを　見て　いる。ぬいめの　口で、にっこりと。'],
    busCompagnon: { kon: ['「うごいて　いないよ。ちゃんと　見はって　いた。…ほとんど　ずっと。」'], pon: ['「ポン…　かばんの　中に　おかし、はいって　ないかな？」'], chapu: ['「チャプ！　こんにちは！　…へんじが　ないよ。」'], gao: ['「ガオ。こわく　ない。…ちょっとだけ。」'], fuwa: ['「フワ…　ずっと　まって　いるんだね。えらいなあ。」'], saya: ['「こころを　こめて　つくった　ものは、やがて　こちらを　見つめかえす。むかしから　そう　いう。」'] },
    arret: ['「かかしの里　バス停」。', 'でも　ほんものの　バスていじゃ　ないよ！　ほんものは　「名頃下」。もうすこし　さき、学校の　まえに　ある。'],
    factrice: ['こんにちは！　みんなに　てがみを　くばって　います。…じが　よめる　みんなにね。', 'はじめの　しゅう、みっかかん　かかしに　あいさつ　したの。へんじが　ないから、おこって　いるのかと　おもった！'],
    factriceNuit: ['しごとは　おわったけれど、もう　ひとまわり。よるは、ライトの　中で　みんな　あるいて　いるように　見えるの。'],
    fermier: ['この　へんでは　「ごうしいも」と　そばを　つくって　いるよ。', 'かりとった　ものは　木の　たなで　ほす。「ハデ」って　いうんだ。'],
    fermierNuit: ['よるの　はたけも　あんしんだ。ずっと　あいて　いる　めが、こんなに　あるからね！'],
    chauffeur: ['バスは　まちと　村を　つないで　いるんだ。とちゅうで　のりかえだよ。なにしろ　ながい　谷だから！', 'この　上には　三嶺が　ある。1894メートル。山のぼりの　人は　ここで　おりるんだ。'],
    chauffeurNuit: ['こんやの　バスは　もう　ないよ。あしたの　あさは　おきゃくさんが　いるはず。…ほんものの　人だと　いいな！'],
    eleve: ['ぼくは　この　学校に　かよって　いたんだ。こうていが　とても　ひろく　見えたなあ。', '2012年の　3月31日に　休校に　なった。おくの　きょうしつを　見て　おいで。生徒たちは　いまも　いるよ。'],
    eleveNuit: ['よるの　学校は　こわく　ないよ。ねむって　いるだけさ。'],
    touriste: ['あそこの　人に　みちを　きいたんだ。とても　れいぎ正しい　人で、10ぷんも　はなしを　きいて　くれた。', 'かかしだった。'],
    touristeNuit: ['くらく　なる　まえに　かえる　つもりだったけど…　よるは　もっと　きれいだ。ちょっと　ドキドキ　するけどね。'],
    gamin: ['「だるまさんが　ころんだ」を　して　いるんだ！　ぼく　たい　みんな。', 'みんな　ぜんぜん　うごかない。ぼく、いつも　まけちゃう！'],
    gaminNuit: ['もうすこし　あそんで　いいって。かかしは　ねる　じかんが　ないんだよ。いいなあ！'],
    randonneuse: ['下を　ながれて　いるのは　祖谷川。おくの　大きな　かべは　名頃ダムです。', 'あの　つりの　人、きょうは　いっぴきも　つれて　いないんです。中みが　しんぶんしですからね。'],
    randonneuseNuit: ['きいて。川の　音と、風の　音。それだけ。'],
    obaachanSoir: ['つかれたら　えんがわに　おすわり。赤い　ざぶとんが　ひとつ　あいて　いるよ。みんな　しずかだから。', 'いっしょに　よるを　まつかい？'],
    obaachanMatin: ['みんなと　いる　よるは　いいもんだねえ。あさまで　いるかい？'],
    rangee_mamie: ['台帳：「しわこさん。村の　うわさを　ぜんぶ　しって　いる。だれにも　いわない。」'],
    rangee_fleurie: ['台帳：「あおばなさん。だれよりも　さきに　キャベツを　うえた。まだ　めが　出るのを　まって　いる。」'],
    rangee_papi: ['台帳：「うとうとさん。かんがえごとを　して　いる、と　いう。」…めは　ボタンだ。ねて　いるのは　この　人じゃ　ない。'],
    rangee_ecolierBleu: ['台帳：「あおくん。しゅくだいは　おわって　いる。ずっと　まえに。」'],
    rangee_tricot: ['台帳：「あみこさん。つぎの　ふゆの　マフラーを　あんで　いる。その　つぎの　ふゆかも。」'],
    rangee_peintre: ['台帳：「ふでおさん。むかいの　山を　かく。山も　うごかないから、いい　モデルだ。」'],
    rangee_cuisiniere: ['台帳：「そばこさん。そばは　谷で　いちばん　おいしい。まだ　だれも　たべて　いない。」'],
    rangee_facteur: ['台帳：「きってさん。かばんに　てがみが　一つう。だれあてか　わすれた。」'],
    rangee_musicien: ['台帳：「ひょうしさん。とても　しずかに　ひく。きこえた？　…もっと　しずかだよ。」'],
    dormeurDoute: ['むぎわらぼうしに、まるい　ほっぺ…　あれ？　はなの　さきで　あわが　ふくらんだり　しぼんだり　して　いる。', 'かかしは　はなちょうちんを　出さない。…よね？'],
    dormeurQuestion: ['どう　する？'],
    dormeurChoix: ['「こんにちは！」', 'ねかせて　おく'],
    dormeurReveil: ['ん？　なに？　ああ…　こんにちは！　ちょっと　みんなの　となりに　すわったら、ねて　しまった。', 'こんしゅう、しゃしんを　とられたのは　これで　三かいめだ！'],
    dormeur: ['かかしは　いいよ。はなしを　さいごまで　きいて　くれる。', '赤い　ざぶとんが　あいて　いるよ。うごかないで　すわって　ごらん。'],
    dormeurNuit: ['もうすこししたら　かえるよ。ちょうちんの　下は　いい　きもちだ。'],
    engawaCompagnon: { kon: ['「いきを　して　いた。ぼくは　すぐに　きづいたよ。」'], pon: ['「ポン！　ひなたで　おひるね…　いいなあ。」'], chapu: ['「チャプ！　はなちょうちん！　われなかった！」'], gao: ['「ガオ。びっくり　した。ちょっと。」'], fuwa: ['「フワ…　かかしに　なった　ゆめを　見て　いたのかも。」'], saya: ['「うごかぬ　ものの　中では、いきを　する　ものこそ　ふしぎだ。」'] },
    benevole: ['かかし工房へ　ようこそ！　むかしは　ようちえんだったんですよ。', 'いらなく　なった　ふくで　つくって　います。じぶんの　かかしを　つくって　みますか？'],
    benevoleEncore: ['あなたの　かかし、そとで　たのしそうですよ。もう　ひとつ　つくりますか？　いまの　かかしと　いれかわります。'],
    benevoleNon: ['いつでも　どうぞ。はりは　いそぎませんから。'],
    atelierCorps: ['まずは　からだ。木の　ほねぐみに　しんぶんしを　まきます。80まい　いじょう　つかうんですよ！', 'はなは、ぬのを　つまんで　いとで　ぬいます。'],
    atelierVisage: ['どんな　かお？'],
    atelierVisageChoix: ['ボタンの　め', 'とじた　め、にっこり', 'まんまるの　め、びっくり'],
    atelierHabit: ['なにを　きせる？'],
    atelierHabitChoix: ['しましまの　シャツと　まえかけ', '花がらの　ゆかた', 'うわぎと　赤い　マフラー'],
    atelierChapeau: ['あたまには？'],
    atelierChapeauChoix: ['むぎわらぼうし', '花がらの　ほっかむり', 'きいろい　ぼうし'],
    atelierFini: ['できあがり！　ほんとうは　ひとつ　つくるのに　ふつかくらい。そとでは　二年くらい　もちます。', 'ばしょを　きめましょう。'],
    atelierPlace: ['きみの　かかしが、ひろばの　はしで　みちに　手を　ふって　いる。つぎに　きた　ときも、ここに　いるよ。'],
    koboCompagnon: { kon: ['「きみに　にて　いる。とくに　わらった　口が。」'], pon: ['「ポン！　ぼくのも　つくって。おなかは　大きくね。」'], chapu: ['「チャプ！　手を　ふって　いる！　やっほー！」'], gao: ['「ガオ。あたらしい　ともだち。」'], fuwa: ['「フワ…　ポケットに　わらを　一本　いれて　おいた。おまもりだよ。」'], saya: ['「あめの　日も　ゆきの　日も、そとで　二年。いさましい　ばんにんだ。」'] },
    registre: ['「かかし基本台帳」。ひとりひとりの　名まえと、せいかくと、ものがたりが　かいて　ある。', '一まいだけ、あいた　ページが　ある。「小さな　女の子。赤い　ぼうし。じっと　して　いない。」'],
    tetes: ['たなの　上で、まるい　あたまが　からだを　まって　いる。もう　おしゃべりして　いるみたい。'],
    mien: ['きみの　かかしだ！　くるまに　手を　ふって　いる。あまり　とおらないけど、一だいも　のがさない。'],
    mienVide: ['「あなたのかかし」。だいは　まだ　からっぽ。うしろの　クリームいろの　いえが　かかし工房だよ。'],
    histoire: ['「名頃小学校のあゆみ」。学校は　2012年の　3月31日に　休校に　なった。', 'さいごの　生徒は　五年生が　ふたり。じぶんたちの　かかしを　つくった。その　かかしは　いまも　きょうしつに　すわって　いる。'],
    village: ['「天空の村」。ダムを　つくって　いた　ころは、300人より　たくさんの　人が　くらして　いた。りょかんや　みせや、とこやさんも　あった。', '2002年に　祖谷へ　かえって　きた　綾野月美さんが　たねを　まいたが、めが　出ない。とりの　せいかな？　それなら　かかしを！', 'さいしょの　かかしは　おとうさんに　そっくり。きんじょの　人は　まちがえて　あいさつを　したそうだ。'],
    coureurs: ['スタートの　せんに　三人。はたが　あがって　いる。フライングは　ぜったいに　ない！'],
    henoheIntro: ['こくばんに、だれかが　えを　かきはじめて　いる。もじで　できた　かおだ。', 'ほら、「へ」と「へ」が　まゆげ、「の」と「の」が　め…'],
    henoheNez: ['はなに　なる　もじは？'],
    henoheNezChoix: ['し', 'も', 'ん'],
    henoheBouche: ['ちょっと　への字の　口は？'],
    henoheBoucheChoix: ['へ', 'ろ', 'い'],
    henoheTour: ['さいごに、かおの　まわりを　ぐるっと　かこむのは？'],
    henoheTourChoix: ['つ', 'ひ', 'じ'],
    henoheFaux: ['うーん…　かおに　ならないかも。もういちど！'],
    henoheFini: ['「へのへのもへじ」！　七つの　もじで、かおが　ひとつ。', '日本の　子どもなら　みんな　かける。かかしの　かおにも　よく　かいて　あるよ。'],
    henoheEncore: ['こくばんに　へのへのもへじが　かいて　ある。けして、もういちど　かく？'],
    henoheCompagnon: { kon: ['「へんな　かおで　こっちを　見て　いる。きらいじゃ　ない。」'], pon: ['「ポン！　ごはんの　まえの　ぼくみたい。」'], chapu: ['「チャプ！　へのへの…　もういっかい！」'], gao: ['「ガオ。まゆげ。」'], fuwa: ['「フワ…　ぼくなら　まる　ひとつで　たりるよ。」'], saya: ['「七つの　もじで、そこに　だれかが　いる。もじとは　まほうだ。」'] },
    balles: ['「玉入れ」。高い　かごに　玉を　なげいれる、運動会の　ゲームだ。', 'かかしたちは　ぜんぶ　はずした。やって　みる？'],
    ballesConsigneOrdi: ['玉は　八つ。いったり　きたり　する　しるしが　みどりに　はいったら、Aを　おす（クリックでも　いいよ）。', 'みどりの　ひだりだと　とどかない。みぎだと　とびこえて　しまう。'],
    ballesConsigneTel: ['玉は　八つ。いったり　きたり　する　しるしが　みどりに　はいったら、がめんを　タッチ。', 'みどりの　ひだりだと　とどかない。みぎだと　とびこえて　しまう。'],
    ballesAide: 'しるしが　みどりに　はいったら　なげよう！',
    ballesReste: (n) => (n > 1 ? `のこり　${n}こ` : 'さいごの　玉'),
    ballesFin: (n, m) => [`8この　うち　${n}こ！　${['かごが　いっぱい。かかしたちも　ことばが　出ない。', 'いい　ちょうし！　チームの　みんなが　はくしゅ…　音は　しないけど。', 'かごは　高いね！　みどりを　よく　まって、おちついて　なげよう。'][m]}`],
    ballesRecord: (n) => [`しんきろく：8この　うち　${n}こ！`],
    ballesRecordNon: (n) => [`きろくは　${n}この　まま。`],
    ballesEncore: ['玉を　ひろって、もういちど　やる？'],
    ballesCompagnon: { kon: ['「もうすこし　ひだりだったね。ここから　いうのは　かんたんだけど。」'], pon: ['「ポン！　ひとつ　おなかで　うけとめた。」'], chapu: ['「チャプ！　もういっかい！　もういっかい！」'], gao: ['「ガオ。かご、高い。」'], fuwa: ['「フワ…　とんで　いって　いれて　あげれば　よかった。」'], saya: ['「赤と　白の　たたかい。むかしの　いくさより　ずっと　たのしい。」'] },
    danseuse: ['これは　阿波おどり。とくしまの　おどりです！　ここの　チームは　「かかし連」。', '手を　あげて、二びょうし…　いっしょに　おどりませんか？'],
    danseuseNon: ['また　こんど！　みんな　ずっと　ここに　いますよ。'],
    danseuseOui: ['さあ！　手を　あげて、いち、に、いち、に！'],
    danseuseFin: ['じょうず！　連で　いちばん　やわらかい　うごきです。ほかの　みんなは　ちょっと　かたいから…'],
    mariage: ['ステージの　上は　けっこんしき。はなよめと　はなむこ、かぞく、そして　赤と　白の　まく。'],
    corde: ['綱引き。だれも　かたない、だれも　はなさない。なん年も　つづきそうだ。'],
    champ: ['「畑に入らないでください」。', 'みちからの　しゃしんは、どうぞ　どうぞ！'],
    epouvantail: ['むかしながらの　かかし。木の　ぼうを　十の字に　して、ふるい　ぼうしを　かぶせただけ。みんなの　おじいさんだ。'],
    poteau: ['「かかしの里」。', 'はしらの　ふたりが　みんなを　むかえて　くれる。けさから　いる。きのうも、おとといも。'],
    gouter: ['「でこまわし」の　おやつ。とうふと　いもと　こんにゃくを　くしに　さし、みそを　ぬって　やく。', 'まるたの　いすが　ひとつ　あいて　いる。おさらは　いつまでも　いっぱいだ。'],
    pecheurT: ['つりの　人は　いとを　見はり、さかなは　つりの　人を　見はる。ひきわけ。'],
    barrage: ['「名頃ダム」。高さ　37メートル。1960年代の　はじめに　つくられた。', 'その　ころは　なん百人もの　人が　村に　くらして　いた。'],
    chantier: ['みちは　とおれない。こうじは　なかなか　すすまない。はたらいて　いるのが　かかしだから。', 'この　さきは　国道439号。祖谷の　谷を　くだって　いく。'],
    chantierSud: ['こちらも　とおれない。この　さきを　のぼると、二重かずら橋と　剣山だ。'],
    chatAtelier: ['工房の　ねこが　いりぐちで　ねて　いる。これも　つくりもの…？　いや、ゴロゴロ　いって　いる。'],
    chatEcole: ['学校の　ねこが　じっと　見て　いる。いまも　まいにち　かよう、さいごの　生徒だ！'],
    shiba: ['しばいぬが　おやつを　見はって　いる。くしを　たべようと　したのは　この子だけ。'],
    absente: [
      ['ぬのの　女の子。赤い　ぼうしに、みつあみ。なふだには　「五年生」。', 'ひとりで　なにを　して　いるの？　ボタンの　めは、学校へ　わたる　はしを　じっと　見て　いる。'],
      ['また　この子だ！　さっきは　はたけの　そばに　いたよね…　まちがいない。', 'こんどは　こうていを　見て　いる。ブランコに　のりたいのかな。'],
      ['ブランコが　まだ　すこし　ゆれて　いる。風は　ないのに。', '赤い　ぼうしの　子は、たいいくかんの　ほうを　見て　いる。運動会だ！'],
      ['たいいくかんの　まえの　はこに　すわって　いる。そでから　赤い　いとが　出て　いる。', 'めは　はしの　むこう…　かかしを　なおす　工房を　さがして　いる。'],
      ['工房の　ベンチに　いた！　そでは　きれいに　ぬって　ある。だれが　ぬったの？', '手には　小さな　かみ。「もう　だいじょうぶ。きょうしつに　もどります。」'],
    ],
    absenteRemarque: { kon: ['「まって。石がきの　上の、赤い　ぼうしの　子……いま、うごいた。見に　いこう。」'], pon: ['「ポン！　石がきの　赤い　ぼうしの　子、もぞもぞ　したよ！　見に　いく？」'], chapu: ['「チャプ！　あそこ、石がきの　上！　赤い　ぼうしが　うごいた！」'], gao: ['「ガオ……石がきの　赤い　ぼうし。うごいた。見て　きて。ぼくは　ここで　見てる。」'], fuwa: ['「フワ……石がきの　上で、だれかが　ゆれてる。赤い　ぼうし。ちかづいて　みよう。」'], saya: ['「ここでは　みんな　うごかぬ。ひとりを　のぞいて。石がきの　上の、赤い　ぼうし。」'] },
    absenteTemoin: [
      [['ねえ、赤い　ぼうしの　女の子を　見なかった？　毛糸を　あちこちに　たらして　いくんだ。', '道ばたの　石がきに　すわって　いると　思うよ。はたけと　古い　家の　あいだ。'], ['道ばたの　赤い　毛糸？　古い　家の　下の　石がきまで　つづいて　いるよ。先に　だれが　いるか、見て　ごらん！']],
      [['赤い　ぼうしの　子？　川の　ほうへ　いったよ。橋の　むこう、学校の　がわを　見て　ごらん。'], ['学校の　橋に　赤い　毛糸が　おちて　いるよ。先に　だれか　すわって　いる　みたい。']],
      [['赤い　ぼうしの　子？　学校の　校庭で　見かけたよ。ブランコの　そば。'], ['学校の　ブランコが　ひとりでに　きしんで　いる……。いや、赤い　ぼうしが　のって　いるね。']],
      [['赤い　ぼうしの　子？　体育館の　ほう。木の　はこに　すわって　いたよ。'], ['赤い　毛糸が、校庭を　よこぎって　体育館まで　つづいて　いる。どんどん　長く　なるね！']],
      [['赤い　ぼうしの　子？　こっちへ　もどって　きたよ。かかし工房の　えんがわの　ベンチで　まって　いる。'], ['そでが　ほつれて　いたからね。きっと、かかしを　なおす　工房に　いるよ。']],
      [['赤い　ぼうしの　子？　また　橋を　わたって　いったよ。教室に　もどるんだと　思う。'], ['学校の　教室の、いちばん　前の　せきを　見て　ごらん。いすを　引く　音が　したよ。']],
    ],
    absentePiste: ['赤い　ぼうしの　子は、学校へ　わたる　橋を　見て　いた。', '赤い　ぼうしの　子は、校庭の　ブランコの　ほうを　見て　いた。', '赤い　ぼうしの　子は、体育館の　ほうを　見て　いた。', '赤い　ぼうしの　子は、かかし工房を　さがして　いた。', '赤い　ぼうしの　子は、教室に　もどる。'],
    absenteCompagnon: { kon: ['「ここに　いた、と　おぼえて　おこう。かえりに　たしかめる。」'], pon: ['「ポン…　いま、まばたき　した？　して　ない？　した？」'], chapu: ['「チャプ！　ついて　いこう！」'], gao: ['「ガオ。…うしろに　いるね。」'], fuwa: ['「フワ…　学校を　ぬけだしたんだね。」'], saya: ['「だれも　見て　いない　ときにだけ　うごく。すこし　はなれて　みよう。」'] },
    bureauVide: ['いちばん　まえの　つくえが　ひとつ　あいて　いる。ノートが　ひらいて、えんぴつは　けずって　ある。', 'こくばんには　「本日の欠席　一名」。どこへ　いったのかな？　こんなに　いい　おてんきだから、きっと　そとだ…'],
    bureauCherche: ['つくえは　まだ　からっぽ。赤い　ぼうしの　子は　村を　さんぽして　いる。', 'あの子は　いつも、つぎに　いきたい　ところを　見て　いるよ。'],
    bureauRevenue: ['かえって　きた！　つくえに　きちんと　すわって　いる。赤い　ぼうしが　ちょっと　まがって　いる。'],
    bureauAppel: ['こくばんの　じが　ひとりでに　かわった。「全員出席」。みんな　そろったね。'],
    bureauFini: ['赤い　ぼうしの　子は　じぶんの　せきに　いる。ノートには　えが　いっぱい。はし、ブランコ、はこ、はり。'],
    bureauCompagnon: { kon: ['「しゅっせき。これで　かいけつだ。」'], pon: ['「ポン！　じゃあ、きゅうしょくの　じかん？」'], chapu: ['「チャプ！　おかえり！」'], gao: ['「ガオ。うれしそう。ぼくも。」'], fuwa: ['「フワ…　あしたも　また　ぬけだすかもね。」'], saya: ['「さがして　ほしかっただけ。だれだって　そうだ。」'] },
    absenteKoban: ['つくえの　中で、なにかが　チリンと　なった。かみに　つつんだ　小判だ。「さがしに　きて　くれて、ありがとう。」'],
  },
};
