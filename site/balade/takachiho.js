// ================================================================
//  Les gorges de Takachiho (高千穂峡), dans les montagnes du nord de Miyazaki (Kyūshū) : la rivière Gokase a creusé un
//  canyon étroit dans la lave d'une éruption du mont Aso, refroidie en colonnes de basalte (柱状節理) ; l'eau y est d'un
//  vert émeraude. La cascade de Manai (真名井の滝), qui tombe de l'étang d'Onokoro du haut de la falaise ; des barques
//  qu'on loue en bas d'un long escalier, pour ramer jusque sous la cascade. En haut, à l'ouest : la place de l'étang, le
//  restaurant des nouilles qui glissent dans un bambou (流しそうめん), la boutique ; sur l'autre rive, la promenade (la
//  pierre du démon Kihachi, l'endroit le plus étroit, « le saut de la lance ») ; deux ponts de pierre. Au nord, le
//  sanctuaire du mythe de la grotte céleste (le kagura de la nuit, les cèdres mariés, la statue du géant Tajikarao qui
//  arrache la porte de la grotte, des coqs en liberté) ; en contrebas, la rivière Iwato, la grotte où la déesse du soleil
//  Amaterasu s'était enfermée, et celle où les huit millions de dieux tinrent conseil (天安河原), pleine de petits tas de
//  pierres. Les lieux sont rapprochés : le sanctuaire d'Amanoiwato est à huit kilomètres des gorges.
//  Son secret : le miroir du soleil. Pour faire sortir Amaterasu de sa grotte, les dieux suspendirent un miroir et des
//  joyaux à l'arbre sacré devant elle, firent chanter les coqs, et la déesse Uzume dansa. Un éclat brille sous la falaise
//  en amont de la cascade, qu'on ne voit bien que de la barque : le miroir. Rapporté à l'arbre sacré du lieu de prière,
//  face à la grotte, le ciel s'assombrit comme une éclipse, les coqs chantent, le compagnon danse, la porte de pierre
//  s'écarte et la lumière jaillit ; un koban (tresors.js). Bunbuku attend dans la cour du sanctuaire, au bord de la forêt.
//  Repère : x vers l'est, z vers le sud, y vers le haut, en mètres ; la place à y = 0, la promenade à 1,2, la rivière à
//  −16, la rivière Iwato à −7,4. ctx : { THREE, atelier, P (palette), peinture, perso }.
// ================================================================
import { creerMonde, interactionsBancs, lisse, hasard, bruitDoux, surLaLigne } from './monde.js';
import { panneau, trepied, PAPIER_PANNEAU } from './decor.js';
import { MATIERES as M } from './textures.js';
import { secretTrouve, indiceVu } from './tresors.js';
import { creerPersonnage } from './personnages.js';
import { poigneesRames } from './postures.js';
import { fabriquerCarpe, nager, onduler } from './carpes.js';
import { lireSculpture } from './sculptures.js';

let LAMPES = null; // les lampes du style doux (lampes.js, 2026-12-27) : lanterne() et chochin() les prennent d'elles-mêmes ; les autres (lampadaires, perche, bronze…) se demandent ici
let FONTAINES = null; // les fontaines du style doux, sculptées dans Blender (fontaines.js, 2026-12-31) ; un raté du réseau : celles de l'atelier
// Ses arbres, sculptés dans Blender (le style doux ; arbres.js). Un raté du réseau : ceux de l'atelier.
export async function preparer() {
  const lampes = import('./lampes.js').catch(() => null);
  const fontaines = import('./fontaines.js').then(({ puiser }) => puiser(import('./sculptures/fontaines.js'), import('./sculptures/fontaine-takachiho.js'))).catch(() => null);
  // (les parois de la gorge, sculptées elles aussi : outils/balade/blender/takachiho.py ; un raté du réseau : les colonnes d'avant)
  const orgues = import('./sculptures/takachiho.js').then((m) => { ORGUES = lireSculpture(m.default); }).catch(() => {});
  await (await import('./arbres.js')).planter(import('./sculptures/cerisiers.js'), import('./sculptures/feuillus.js'), import('./sculptures/pins.js'), import('./sculptures/cedres.js'));
  await orgues;
  LAMPES = await lampes;
  FONTAINES = await fontaines;
}
let ORGUES = null;

const PI = Math.PI;

// ---------------------------------------------------------------- Le plan
// la rivière au fond de la gorge, le fond de son lit
const NIV = -16, FOND = -18.6;
// l'axe de la gorge, du sud au nord : [x, z, demi-largeur de l'eau, du milieu au pied des parois]. Le bassin des barques
// (large), la cascade (z ≈ 10, sur la paroi ouest), puis la gorge se resserre jusqu'au « saut de la lance » (z ≈ −43) ;
// le pont de Shinkyō, la rivière Iwato qui arrive de l'ouest (z ≈ −121). À ses deux bouts, elle tourne (vers l'ouest au
// sud, vers l'est au nord) : des ponts, on voit les colonnes du virage, pas son bout (2026-10-25 : droite, elle finissait
// en cul-de-sac flou, le sol grossier au-delà des colonnes)
const GORGE = [
  [-100, 128, 7], [-60, 125, 7], [-40, 122, 6.9], [-26, 118, 6.9], [-15, 112, 7.0], [-7.5, 104, 7.1], [-3, 94, 7.3],
  [-1, 82, 7.5], [0, 66, 8], [-0.5, 52, 8.6], [-1, 38, 9.1], [-0.5, 24, 9.5],
  [0.5, 10, 9.5], [1.5, -4, 8.1], [1.6, -17, 6.7], [0.6, -28, 5.3], [-0.4, -36, 4.1], [-0.8, -43, 2.9],
  [0, -50, 3.4], [1.5, -60, 4.6], [2.5, -72, 5.8], [2.2, -88, 6.2], [1.0, -104, 6.2], [-0.5, -120, 6.0],
  [-1.5, -134, 6.0], [0.5, -146, 6.0], [6.5, -155, 6.1], [16, -161, 6.2], [30, -165, 6.3], [55, -168, 6.4], [100, -170, 6.4],
];
// les deux rives : la place (ouest), la promenade (est)
const RIVE_O = 0, RIVE_E = 1.2;
// le garde-corps des rives, à cette distance du pied des parois
const RAMBARDE = 2.7;
// les deux ponts de pierre : au sud (御橋, le départ), au nord (神橋, vers le sanctuaire)
const PONT_S = { z: 66, l: 3.0 };
const PONT_N = { z: -62, l: 2.7 };
// l'escalier qui descend aux barques, le long de la paroi ouest (de la place jusqu'à l'eau), et le ponton
const ESCALIER = { z0: 18.4, z1: 44, l: 1.75, n: 87 };
const PONTON = { z0: 44, z1: 57.6, l: 3.4, y: NIV + 0.35 };
// la cascade de Manai : là où l'eau de l'étang passe le bord de la paroi ouest (large : en haut, la largeur du canal ;
// evase : combien de fois plus large en bas)
const CASCADE = { z: 10, large: 1.15, evase: 3.0, avance: 1.5 };
// l'étang d'Onokoro (おのころ池) et son îlot ; l'eau en sort par un canal jusqu'à la cascade
const ETANG = { x: -27, z: 6, r: 8, eau: -0.42, fond: -1.25 };
const ILOT = { x: -28.6, z: 4.4, r: 1.9 };
// le restaurant aux nouilles (千穂の家) et sa gouttière de bambou ; la boutique
const CHIHO = { x: -36.5, z: 29, ry: PI / 2 };
const SOMEN = { x: -30.6, z0: 21.2, z1: 28.6, y0: 1.02, y1: 0.86 };
const BOUTIQUE = { x: -40.5, z: -13, ry: PI / 2 };
// derrière le restaurant, le jardin (2026-10-25 : « tout un endroit où il n'y a rien ») : le champ de thé (ses rangs le long
// de z), le pavillon, le puits, le bosquet de bambous, l'abri des jizō ; les chemins de terre qui y mènent
const THE = { x0: -64, x1: -52, z0: 25, z1: 39, pas: 2 };
const AZUMAYA = { x: -47, z: 44 };
const PUITS = { x: -55, z: 62 };
const BAMBOUS = { x: -63.2, z: 55.5, r: 5.2 };
const JIZO = { x: -66.2, z: 2.5 };
const CHEMINS_JARDIN = [
  [[-40.4, 25.6], [-46, 30.4], [-50.6, 32]], [[-46, 30.4], [-47.2, 40.5], [-47, 42.6]], [[-47, 45.4], [-51, 54], [-54.2, 60.2]],
  [[-56.6, 61.2], [-59.4, 58.4]], [[-46, 30.4], [-52, 18], [-60, 7.5], [-64.6, 3.4]],
];
// la promenade : la pierre du démon Kihachi, le belvédère de la cascade, le « saut de la lance » (槍飛)
const KIHACHI = { x: 17.4, z: -14.5, r: 2.4 };
const VUE_CASCADE = { z: 10 };
const YARITOBI = { z: -43 };
// le sanctuaire (le mythe de la grotte céleste) : son enclos, le torii, l'allée, le pavillon de prière, la scène du
// kagura, les cèdres mariés, la statue de Tajikarao, le lieu de prière face à la grotte (遥拝所) et son arbre sacré
const SANCT = { x0: -66, x1: -11, z0: -112, z1: -67 };
const TORII = { x: -26, z: -68.6 };
const HAIDEN = { x: -26, z: -88.5 };
const KAGURA = { x: -50, z: -88 };
const MEOTO = { x: -57, z: -73.5, rx: 2.7, rz: 2.3 };
const TAJIKARAO = { x: -16.2, z: -71.6, ry: -0.35 };
const CHOZU = { x: -34.2, z: -73.4 };
const SHINBOKU = { x: -15.5, z: -92 };
const JUYOSHO = { x: -17.6, z: -83.5 };
const YOHAI = { x: -40, z: -109.4 };
const SAKAKI = { x: -42.2, z: -110.4 };
const OFFRANDES = { x: -40.8, z: -110.6 };
// Bunbuku, le marchand : dans la cour du sanctuaire, entre la scène du kagura et l'escalier de la rivière, devant la forêt,
// tourné vers la cour ; son lampion pendu à un bambou à côté de lui (2026-10-26 : le propriétaire l'a voulu là ; il était
// sous les érables de la promenade)
const MARCHAND = { x: -60, z: -101, cap: PI / 2 - 0.27 };
const LAMPION = { x: MARCHAND.x - 0.2, z: MARCHAND.z - 1.25 };
// la rivière Iwato (岩戸川), qui tombe dans la gorge : son axe [x, z] de l'amont à l'aval, sa largeur d'eau, son niveau. Elle
// arrive du sud par un ravin boisé, à l'ouest du sanctuaire, puis tourne vers l'est (un virage de 10,5 m de rayon autour de
// VIRAGE_I) : du pont et de la grotte des dieux, on voit les colonnes de la falaise tourner, pas son bout (2026-10-26 :
// droite, elle finissait à l'ouest en cul-de-sac flou, comme la gorge avant ses virages, et la jointure du sol fin et du sol
// grossier y laissait voir une fente blanche)
const VIRAGE_I = { x: -94.97, z: -117.05, r: 10.5 };
const IWATO = [
  [-106.8, -68], [-106.3, -81], [-105.9, -93], [-105.6, -105],
  ...[-180, -164.12, -148.23, -132.35, -116.47, -100.58].map((a) => [VIRAGE_I.x + VIRAGE_I.r * Math.cos(a * PI / 180), VIRAGE_I.z + VIRAGE_I.r * Math.sin(a * PI / 180)]),
  [-94, -127.5], [-82, -126.4], [-64, -124], [-45, -123.4], [-25, -122.4], [-10, -121.5], [-3, -121],
];
const NIV_I = -7.4, LARGE_I = 2.8;
// le chemin qui descend du sanctuaire à la rivière, le pont en arc, la grotte des dieux (天安河原), la grotte d'Amaterasu
const DESCENTE = [[-53, -110.6, 0], [-63.4, -118.9, NIV_I + 0.5]];
// la clôture du sanctuaire, au bord de la pente (au nord) : z, sa ligne ; x0, son bout ouest, le poteau à l'est des murets de
// l'escalier de la rivière (à l'ouest de l'escalier, il n'y en a plus : les buissons suffisent, 2026-10-26)
const CLOTURE = (() => { const [[x0, z0], [x1, z1]] = DESCENTE, z = SANCT.z0 + 0.4; return { z, x0: x0 + ((x1 - x0) * (z - z0)) / (z1 - z0) + 1.8 }; })();
// les buissons et les jeunes cèdres de la lisière, qui arrêtent (2026-10-26, « fais en sorte qu'on ne puisse pas traverser les
// buissons » : ils débordaient jusqu'à un mètre sur ce qu'on parcourt, et l'on entrait dedans) : par cases de 2 m, des
// [x, z, rayon] (celui de la touffe, et le corps du voyageur) ; remplies une fois la lisière plantée (construire)
const HAIES = new Map(), cleHaie = (i, j) => (i + 512) * 1024 + j + 512;
function dansHaie(x, z) {
  const l = HAIES.get(cleHaie(Math.floor(x / 2), Math.floor(z / 2)));
  if (l) for (const [hx, hz, r] of l) if ((x - hx) ** 2 + (z - hz) ** 2 < r * r) return true;
  return false;
}
// le pont en arc : en travers de la rivière, un peu en amont du pied de l'escalier ; de l'autre côté, un palier de pierre, et
// la falaise recule là en une petite anse (2026-10-26 : « le pont est mal positionné » : de biais par rapport à l'escalier, à
// 2 m de son pied, son bout nord butait contre les colonnes ; refait en travers, au bout de la dalle du bas de l'escalier.
// Plus tard le même jour, « déplace le pont un tout petit peu sur la gauche, qu'il ne soit pas directement en bas de
// l'escalier » : 2,8 m en amont, à l'ouest ; on descend l'escalier, et l'on prend le pont sur la gauche). x : où il croise
// l'axe ; sud, nord : ses bouts, en mètres de l'axe ; le reste (son milieu, sa direction u vers le nord, ses bouts) plus bas
const PONT_I = { x: -67.0, sud: 4.4, nord: 3.7 };
// (la grotte des dieux : le milieu de son ouverture, au pied de la falaise ; rx, la demi-largeur de l'ouverture ; rz, la
// profondeur de la voûte ; h, la hauteur de l'ouverture au-dessus de son sol)
const YASU = { x: -80, z: -131.2, rx: 7.0, rz: 7.2, h: 5.2 }, SOL_YASU = NIV_I + 0.7;
const GROTTE = { x: -40, z: -126.6 };
/**
 * Le pied de la falaise au nord de la rivière Iwato (sa distance à l'axe, au point x de l'axe) : derrière la corniche, de
 * l'est du pont à la grotte des dieux, et un peu plus loin au bout du pont (l'anse) ; à l'est de la corniche, et dans le
 * virage de l'ouest et le ravin, au ras de l'eau (à l'ouest de x = −94, c'est le virage : x y suffit encore).
 */
const PIED_NORD = (x) => 3.2 + 1.8 * lisse(-56.5, -59.5, x) - 1.4 * lisse(-91, -94, x) + 1.0 * (1 - lisse(1.2, 3.8, Math.abs(x - PONT_I.nx)));
/**
 * Le z du pied de la falaise du nord de l'Iwato (la ligne des colonnes), en x, à l'est du virage (x > −93) : la grotte des
 * dieux le suit (axe de l'Iwato : plus bas).
 */
function piedNordEn(x) {
  let z = 0, e = Infinity;
  for (const [ax, az, sa, nx, nz] of AXE_I) {
    if (sa < S_FALAISE || ax < -93) continue;
    const p = PIED_NORD(ax), d = Math.abs(ax + nx * p - x);
    if (d < e) { e = d; z = az + nz * p; }
  }
  return z;
}
/** Le couloir de vue du lieu de prière vers la grotte d'Amaterasu, de l'autre côté de la rivière : ni arbre ni buisson. */
const vueGrotte = (x, z) => z < YOHAI.z - 1 && z > GROTTE.z + 0.5 && Math.abs(x - GROTTE.x) < 3.6 + 0.14 * (YOHAI.z - z);
const DEPART = { x: -0.6, z: 65.25 };

// ---------------------------------------------------------------- La géométrie de la gorge
/** Les segments de l'axe de la gorge (précalculés). */
let longueur = 0;
const SEGS = GORGE.slice(0, -1).map(([x0, z0, w0], i) => {
  const [x1, z1, w1] = GORGE[i + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), s = longueur;
  longueur += l;
  // (s : la longueur d'axe au début du segment ; sa boîte, pour écarter vite les segments trop loin)
  return { i, x0, z0, w0, w1, dx, dz, l, s, xa: Math.min(x0, x1), xb: Math.max(x0, x1), za: Math.min(z0, z1), zb: Math.max(z0, z1) };
});
let dernierSeg = 0;
/**
 * Le point de l'axe de la gorge le plus proche de x, z : la distance d, la demi-largeur de l'eau w, le côté (−1 l'ouest,
 * 1 l'est), le point de l'axe (cx, cz), s (la longueur d'axe depuis le sud) et la normale vers l'est (ex, ez).
 */
function surGorge(x, z) {
  // (le relief l'appelle des dizaines de fois par image : le segment trouvé la dernière fois d'abord, puis seulement ceux dont
  // la boîte est plus près que le meilleur point déjà trouvé ; pas d'objet créé en chemin)
  let dmin = Infinity, gm = null, fm = 0, cxm = 0, czm = 0;
  for (let k = -1; k < SEGS.length; k++) {
    if (k === dernierSeg) continue;
    const g = SEGS[k < 0 ? dernierSeg : k];
    const bx = x < g.xa ? g.xa - x : x > g.xb ? x - g.xb : 0, bz = z < g.za ? g.za - z : z > g.zb ? z - g.zb : 0;
    if (bx * bx + bz * bz >= dmin * dmin) continue;
    const f = Math.min(1, Math.max(0, ((x - g.x0) * g.dx + (z - g.z0) * g.dz) / (g.l * g.l)));
    const cx = g.x0 + f * g.dx, cz = g.z0 + f * g.dz, d = Math.hypot(x - cx, z - cz);
    if (d < dmin) { dmin = d; gm = g; fm = f; cxm = cx; czm = cz; }
  }
  dernierSeg = gm.i;
  const ex = -gm.dz / gm.l, ez = gm.dx / gm.l;
  return { d: dmin, w: gm.w0 + (gm.w1 - gm.w0) * fm, cote: (x - cxm) * ex + (z - czm) * ez >= 0 ? 1 : -1, cx: cxm, cz: czm, s: gm.s + fm * gm.l, ex, ez };
}
/**
 * L'axe de la gorge échantillonné tous les demi-mètres, avec des normales lissées (une moyenne sur quelques mètres : les
 * parois ne cassent pas aux coudes de l'axe) : [x, z, w, nx, nz] (n vers l'est).
 */
const AXE = (() => {
  const pts = [];
  for (const g of SEGS) {
    const n = Math.max(1, Math.round(g.l / 0.5));
    for (let k = 0; k < n; k++) { const f = k / n; pts.push([g.x0 + f * g.dx, g.z0 + f * g.dz, g.w0 + (g.w1 - g.w0) * f]); }
  }
  const der = GORGE[GORGE.length - 1];
  pts.push([der[0], der[1], der[2]]);
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 6)], b = pts[Math.min(pts.length - 1, i + 6)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [p[0], p[1], p[2], -dz / l, dx / l];
  });
})();
/** Le pied de la paroi du côté cote (−1, 1) à la hauteur de z (le point de l'axe échantillonné le plus proche en z). */
function piedParoi(cote, z) {
  let m = AXE[0], e = Infinity;
  for (const p of AXE) { const d = Math.abs(p[1] - z); if (d < e) { e = d; m = p; } }
  return [m[0] + cote * m[3] * m[2], m[1] + cote * m[4] * m[2], m[3] * cote, m[4] * cote];
}
/**
 * Le bord du ponton, côté eau (x) ; les barques amarrées le longent à 10 cm (avant le 2026-10-26, elles étaient placées
 * depuis le pied de la paroi à leur hauteur, qui recule vers le sud : elles entraient de 7 à 20 cm sous le ponton).
 */
const BORD_PONTON = Math.max(piedParoi(-1, PONTON.z0)[0], piedParoi(-1, PONTON.z1)[0]) + PONTON.l;
const X_AMARRE = BORD_PONTON + 0.75;
/** Le bord est du palier du haut de l'escalier des barques (le mur de l'escalier se prolonge dessous, 5 cm en retrait). */
const X_PALIER = Math.max(piedParoi(-1, ESCALIER.z0 - 2.4)[0], piedParoi(-1, ESCALIER.z0)[0]) + ESCALIER.l + 0.09;

/** Les segments de l'axe de la rivière Iwato (précalculés, avec leur boîte : surIwato). */
const SEGS_I = (() => {
  let s = 0;
  return IWATO.slice(0, -1).map(([x0, z0], i) => {
    const [x1, z1] = IWATO[i + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    const g = { i, x0, z0, dx, dz, l, s, nx: dz / l, nz: -dx / l, xa: Math.min(x0, x1), xb: Math.max(x0, x1), za: Math.min(z0, z1), zb: Math.max(z0, z1) };
    s += l;
    return g;
  });
})();
let dernierSegI = 0;
/**
 * Le point de la rivière Iwato le plus proche : d, le côté (1 le nord, à gauche du courant ; −1 le sud), s (sa longueur
 * depuis l'amont), et le point (cx, cz). (Comme surGorge : le segment trouvé la dernière fois d'abord, puis seulement ceux
 * dont la boîte est plus près que le meilleur point trouvé ; depuis le virage, l'axe a deux fois plus de segments.)
 */
function surIwato(x, z) {
  let dmin = Infinity, gm = null, fm = 0, cxm = 0, czm = 0;
  for (let k = -1; k < SEGS_I.length; k++) {
    if (k === dernierSegI) continue;
    const g = SEGS_I[k < 0 ? dernierSegI : k];
    const bx = x < g.xa ? g.xa - x : x > g.xb ? x - g.xb : 0, bz = z < g.za ? g.za - z : z > g.zb ? z - g.zb : 0;
    if (bx * bx + bz * bz >= dmin * dmin) continue;
    const f = Math.min(1, Math.max(0, ((x - g.x0) * g.dx + (z - g.z0) * g.dz) / (g.l * g.l)));
    const cx = g.x0 + f * g.dx, cz = g.z0 + f * g.dz, d = Math.hypot(x - cx, z - cz);
    if (d < dmin) { dmin = d; gm = g; fm = f; cxm = cx; czm = cz; }
  }
  dernierSegI = gm.i;
  return { d: dmin, cote: (x - cxm) * gm.nx + (z - czm) * gm.nz >= 0 ? 1 : -1, s: gm.s + fm * gm.l, cx: cxm, cz: czm };
}
/**
 * L'axe de la rivière Iwato échantillonné tous les demi-mètres, de l'amont à l'aval : [x, z, s (sa longueur depuis
 * l'amont), nx, nz (la normale vers la falaise du nord, à gauche du courant, lissée sur quelques mètres)].
 */
const AXE_I = (() => {
  const segs = [];
  let L = 0;
  for (let k = 0; k < IWATO.length - 1; k++) {
    const [x0, z0] = IWATO[k], [x1, z1] = IWATO[k + 1], l = Math.hypot(x1 - x0, z1 - z0);
    segs.push([x0, z0, x1, z1, L, l]);
    L += l;
  }
  const pts = [];
  for (let s = 0, k = 0; s <= L; s += 0.5) {
    while (k < segs.length - 1 && s > segs[k][4] + segs[k][5]) k++;
    const [x0, z0, x1, z1, s0, l] = segs[k], f = Math.min(1, (s - s0) / l);
    pts.push([x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, s]);
  }
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 6)], b = pts[Math.min(pts.length - 1, i + 6)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [p[0], p[1], p[2], dz / l, -dx / l];
  });
})();
/** Le point de l'axe de l'Iwato à la longueur s depuis l'amont (le plus proche des points échantillonnés). */
const surAxeI = (s) => AXE_I[Math.max(0, Math.min(AXE_I.length - 1, Math.round(s / 0.5)))];
// le pont de l'Iwato : sur l'axe en x, perpendiculaire à l'eau (la normale lissée de l'axe là : il plie un peu à x = −64) ;
// u vers le nord, l (sa largeur) vers l'est ; s (son bout sud), n (son bout nord)
{
  const c = surIwato(PONT_I.x, -124), [, , , ux, uz] = surAxeI(c.s);
  Object.assign(PONT_I, { cx: c.cx, cz: c.cz, ux, uz, lx: -uz, lz: ux, sx: c.cx - ux * PONT_I.sud, sz: c.cz - uz * PONT_I.sud, nx: c.cx + ux * PONT_I.nord, nz: c.cz + uz * PONT_I.nord });
}
/** Le long de l'axe de l'Iwato (s depuis l'amont) : le ravin du sud, sans falaise, jusqu'à S_FALAISE ; puis la falaise. */
const S_FALAISE = 29;
/**
 * Le bout de l'eau de l'Iwato, au bord de la gorge, où commence sa cascade : son milieu (x, z), 30 cm devant le pied de la
 * paroi ouest de la gorge ; s, la direction hors de la paroi (le dernier mètre et demi de la rivière file droit dans ce
 * sens : son bout est parallèle à la paroi) ; large, la largeur de l'eau là.
 */
const FIN_I = (() => {
  const [fx, , fox, foz] = piedParoi(-1, -121), sx = -fox, sz = -foz, x = fx + 0.3 * sx;
  let dernier = null;
  for (let k = 0; ; k++) { const p = surAxeI(k * 1.5); if (p[0] > x - 1.5) break; dernier = p; }
  const l = (x - dernier[0]) / sx;
  return { x, z: dernier[1] + sz * l, sx, sz, large: 6 + lisse(-8, -14, x) };
})();

/** Le dessus du tablier d'un pont (PONT_S, PONT_N) : de la place, à l'ouest, à la promenade, à l'est, un peu en pente. */
function tablier(Pt) {
  const g = surGorge(0, Pt.z), x0 = g.cx - g.w - RAMBARDE - 1.0, x1 = g.cx + g.w + RAMBARDE + 1.0, y0 = RIVE_O + 0.07, y1 = RIVE_E + 0.07;
  return { g, x0, x1, y0, y1, yA: (x) => y0 + (y1 - y0) * (x - x0) / (x1 - x0) };
}
const TABLIERS = [PONT_S, PONT_N].map((Pt) => ({ Pt, ...tablier(Pt) }));
/** La hauteur du tablier au-dessus de (x, z) si un pont y passe (marge : en plus de lui, tout autour), sinon null. */
function sousTablier(x, z, marge = 0) {
  for (const t of TABLIERS) {
    if (Math.abs(z - t.Pt.z) < t.Pt.l / 2 + marge && x > t.x0 - marge && x < t.x1 + marge) return t.yA(Math.min(t.x1, Math.max(t.x0, x)));
  }
  return null;
}

// ---------------------------------------------------------------- Le relief
/** Le contour de l'étang (le rayon selon l'angle autour de son centre, angle 0 vers +z). */
const rayonEtang = (a) => ETANG.r * (1 + 0.12 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a + 0.4));
// le canal de l'étang à la cascade (sur le plateau), jusqu'au pied de la paroi (son bord) ; là où il passe sous le
// garde-corps (z) ; la dalle où l'on traverse, au milieu du chemin du bord (x, z, et la direction du canal)
const CANAL = (() => { const [px, pz] = piedParoi(-1, CASCADE.z); return [[-19.4, 8.0], [-14, 9.2], [px, pz]]; })();
const CANAL_GARDE = (() => { const [px, pz, ox, oz] = piedParoi(-1, CASCADE.z), x = px + ox * RAMBARDE; return CANAL[1][1] + (CANAL[2][1] - CANAL[1][1]) * (x - CANAL[1][0]) / (CANAL[2][0] - CANAL[1][0]); })();
/**
 * Le seuil de pierre à l'entrée du canal, au bord de l'étang (2026-10-26, « la jonction entre le bassin et la rivière est mal
 * faite ») : son milieu, 20 cm avant le début du canal, et la direction du canal. L'eau de l'étang s'arrête à son bord amont.
 */
const SEUIL = (() => { const [ax, az] = CANAL[0], [bx, bz] = CANAL[1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; return { x: ax - dx * 0.2, z: az - dz * 0.2, dx, dz }; })();
const DALLE = (() => {
  const [px, , ox] = piedParoi(-1, CASCADE.z), x = px + ox * (RAMBARDE + 1.3), [ax, az] = CANAL[1], [bx, bz] = CANAL[2], l = Math.hypot(bx - ax, bz - az);
  return { x, z: az + (bz - az) * (x - ax) / (bx - ax), ux: (bx - ax) / l, uz: (bz - az) / l, s: (x - ax) / (bx - ax) * l, l };
})();

/** Le plateau : la place (0) à l'ouest, la promenade (1,2) à l'est ; plus loin, les collines et les montagnes boisées. */
function plateau(x, z, cote) {
  let h = cote > 0 ? RIVE_E : RIVE_O;
  if (cote > 0) h += lisse(27, 80, x) * 9 + lisse(80, 240, x) * 26;
  else h += lisse(-74, -150, x) * 8 + lisse(-150, -320, x) * 26;
  // au nord, au-delà de la rivière Iwato, la montagne ; au sud, des collines
  h += lisse(-128, -200, z) * 14 + lisse(-200, -420, z) * 30 + lisse(80, 170, z) * 9 + lisse(170, 380, z) * 22;
  // des ondulations, hors de ce qu'on parcourt
  const loin = Math.max(-74 - x, x - 30, -128 - z, z - 82, 0);
  h += lisse(0, 40, loin) * (bruitDoux(x * 0.6, z * 0.6, 40) - 0.5) * 14;
  // au loin, les montagnes de Kyūshū (le mont Sobo au nord-ouest)
  const r = Math.hypot(x, z);
  if (r > 420) {
    const a = Math.atan2(x, -z), nordOuest = 0.5 + 0.5 * Math.cos(a + 0.8);
    h += lisse(420, 900, r) * (70 + 160 * nordOuest) * (0.7 + 0.3 * Math.sin(a * 5 + 1) + 0.15 * Math.sin(a * 13 + 2) + 0.2 * bruitDoux(x * 0.004, z * 0.004, 1));
  }
  return h;
}

/**
 * Le sol. Le plateau, entaillé par la gorge : le lit de la rivière au fond, puis une paroi presque droite qui remonte au
 * bord sur un mètre, un mètre derrière le pied des colonnes de basalte (elles la cachent : leur face reste devant elle, même
 * là où les triangles de la grille d'un mètre avancent ; à 10 cm derrière, le sol passait devant le bas des colonnes) ;
 * la vallée de la rivière Iwato (son lit, ses corniches où passe le chemin, la falaise au nord, la grotte des dieux) ;
 * l'étang et son îlot, le canal ; sous l'escalier qui descend du sanctuaire, son pied.
 */
function terrain(x, z) {
  const g = surGorge(x, z);
  let h = plateau(x, z, g.cote);
  // la vallée de la rivière Iwato (à l'ouest de la gorge, au nord du sanctuaire ; son virage et son ravin, à l'ouest du sanctuaire)
  if (x < 6 && z > -150 && (z < -100 || (x < -82 && z < -55))) {
    const v = surIwato(x, z), d = v.d;
    let hv = Infinity;
    if (d < LARGE_I) hv = NIV_I - 0.9 + 0.6 * (d / LARGE_I) ** 2;
    else if (v.cote < 0) {
      // la rive sud : la corniche du chemin (à l'ouest du sanctuaire), puis la pente qui monte au sanctuaire
      const corniche = x > -72 && x < -28;
      hv = corniche ? (d < 5.4 ? NIV_I + 0.5 : NIV_I + 0.5 + (h - NIV_I - 0.5) * lisse(5.4, 11.8, d)) : NIV_I - 0.3 + (h - NIV_I + 0.3) * lisse(LARGE_I, 11.8, d);
      if (d < 3.0) hv = NIV_I - 0.3 + 0.8 * lisse(LARGE_I, 3.0, d);
    } else {
      // la rive nord : une corniche au pied de la falaise, de l'est du pont à l'entrée du virage ; puis la falaise de basalte
      // (ses colonnes devant : le sol ne remonte qu'un mètre derrière leur pied, comme dans la gorge). Dans le ravin du sud,
      // en amont de la falaise, une pente boisée comme la rive d'en face
      const corniche = x < -57 && x > -91.5, pied = PIED_NORD(v.cx);
      hv = d < pied + 1.0 ? (corniche ? NIV_I + 0.5 : NIV_I - 0.3) : NIV_I + 0.5 + (h + 4 - NIV_I - 0.5) * lisse(pied + 1.0, pied + 2.2, d);
      if (corniche && d < 3.0) hv = NIV_I - 0.3 + 0.8 * lisse(LARGE_I, 3.0, d);
      if (v.s < S_FALAISE + 3) {
        const pente = NIV_I - 0.3 + (h - NIV_I + 0.3) * lisse(LARGE_I, 11.8, d);
        hv = pente + (hv - pente) * lisse(S_FALAISE, S_FALAISE + 3, v.s);
      }
    }
    // la grotte d'Amaterasu : derrière sa paroi, le sol de la falaise reste sous son creux (avec la grille d'un mètre du sol,
    // il le traversait) ; la paroi rocheuse cache cette encoche
    if (Math.abs(x - GROTTE.x) < 2.4 && z < GROTTE.z - 0.2 && z > GROTTE.z - 2.0) hv = Math.min(hv, NIV_I);
    // la grotte des dieux : son sol, sous la voûte (une demi-ellipse derrière l'ouverture, au pied de la falaise ; 1,6 m plus
    // large que la voûte tout autour : une case de la grille d'un mètre qui touchait le dehors remontait sous la voûte, en pic)
    const ex = (x - YASU.x) / (YASU.rx * 1.08 + 1.6), ez = (z - YASU.z + 0.75) / (YASU.rz + 1.6);
    if (z < YASU.z + 0.3 && ex * ex + ez * ez < 1) hv = Math.min(hv, NIV_I + 0.7 + 0.2 * lisse(0.6, 1, Math.hypot(ex, ez)));
    if (hv < h) h = hv;
  }
  // la gorge : le lit, puis la paroi
  if (g.d < g.w + 2.2) {
    const lit = FOND + (NIV - 0.65 - FOND) * (Math.min(g.d, g.w) / g.w) ** 2;
    const hg = lit + (h - lit) * lisse(g.w + 1.0, g.w + 2.2, g.d);
    if (hg < h) h = hg;
  }
  // l'étang : sa cuvette, l'îlot au milieu
  const de = Math.hypot(x - ETANG.x, z - ETANG.z);
  if (de < ETANG.r * 1.3) {
    const r = rayonEtang(Math.atan2(x - ETANG.x, z - ETANG.z));
    if (de < r + 0.6) h = Math.min(h, ETANG.fond + (h - ETANG.fond) * lisse(r * 0.72, r + 0.6, de));
    const di = Math.hypot(x - ILOT.x, z - ILOT.z);
    if (di < ILOT.r + 0.8) h = Math.max(h, 0.25 - 1.5 * lisse(ILOT.r * 0.4, ILOT.r + 0.8, di));
  }
  // le canal de l'étang à la cascade : un lit de pierre de 1,2 m, entre ses deux murs (de 58 à 86 cm de sa ligne) ; le sol
  // remonte sous eux, et dehors il est au ras de leur haut (sa grille de 25 cm : solDetaille). Avant le 2026-10-26, il
  // remontait jusqu'à 1,1 m : un fossé de 35 cm longeait chaque mur, d'où l'on entrait dans le canal, sous la dalle
  const c = surLaLigne(CANAL, x, z);
  if (c.d < 0.86 && g.d > g.w - 0.5) h = Math.min(h, -0.75 + (h + 0.75) * lisse(0.6, 0.84, c.d));
  // sous l'escalier du sanctuaire à la rivière : entre les murets, le sol 30 cm sous la ligne du milieu des marches (leur
  // dessus est jusqu'à un demi-pas plus bas ; avec les 3 cm du sol dessiné, il passait devant chacune) ; sous les dalles du
  // haut et du bas, il redescend à 5 cm sous la ligne ; il rejoint la pente entre 1,8 et 3 m de côté (la grille d'un mètre
  // du sol ne suit pas une bande plus étroite : ses triangles passaient par-dessus le bord des marches), et au-delà des dalles
  {
    const [[ax, az, ay], [bx, bz, by]] = DESCENTE, l = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / l, ez = (bz - az) / l;
    const u = (x - ax) * ex + (z - az) * ez, w = Math.abs((x - ax) * ez - (z - az) * ex);
    if (u > -2 && u < l + 2 && w < 1.8) {
      const yl = ay + (by - ay) * Math.min(1, Math.max(0, u / l)), cible = yl - 0.05 - 0.25 * lisse(-0.7, 0.1, u) * (1 - lisse(l - 0.1, l + 0.7, u));
      const f = (1 - lisse(1.8, 3.0, w)) * (1 - lisse(1.25, 1.8, -u)) * (1 - lisse(l + 1.25, l + 1.8, u));
      // (du côté de la rivière, en bas, à côté des marches : derrière le muret, le sol reste au niveau de la corniche, sans
      // creux)
      const ws = (x - ax) * ez - (z - az) * ex, garde = ws < 0 ? lisse(0.8, 0.95, w) * lisse(l - 1.6, l - 0.9, u) : 0;
      const c2 = cible + (Math.max(cible, by - 0.02) - cible) * garde;
      if (h > c2) h -= (h - c2) * f;
    }
  }
  // sous le tablier des ponts : le sol reste dessous (au bout est, la promenade est un peu plus haute que le tablier, et le
  // sol le recouvrait), puis remonte en 60 cm de chaque côté. 15 cm dessous : la grille fine du sol est dessinée 3 cm
  // au-dessus du terrain (balade.js) ; à 3 cm sous le tablier, elle le touchait, et le bout est du pont nord scintillait
  for (const t of TABLIERS) {
    const dz = Math.abs(z - t.Pt.z) - t.Pt.l / 2;
    if (dz < 0.6 && x > t.x0 && x < t.x1) {
      const sous = t.yA(x) - 0.15;
      if (h > sous) h = sous + (h - sous) * lisse(0, 0.6, dz);
    }
  }
  return h;
}

// ---------------------------------------------------------------- Où l'on peut aller
/** Où est x, z par rapport à l'escalier du sanctuaire à la rivière : u, le long (0 en haut, L en bas) ; w, à côté (sa distance). */
function versDescente(x, z) {
  const [[ax, az], [bx, bz]] = DESCENTE, L = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / L, ez = (bz - az) / L;
  return { u: (x - ax) * ex + (z - az) * ez, w: Math.abs((x - ax) * ez - (z - az) * ex), L };
}
/**
 * À côté de l'escalier du sanctuaire, dans la cour : le creux où le sol descend avec les marches, de leurs murets à 3,2 m de
 * leur ligne (le terrain y suit les marches jusqu'à 1,8 m, puis remonte à la cour). 2026-10-26 : on y descendait à côté des
 * marches, sous la main courante, et on y restait coincé (entre le muret et le bout de la cour) ; on n'y va plus, des buissons
 * le bordent (la lisière). Le soir, « on peut encore rentrer dans l'escalier » : à côté des bornes du haut, là où le creux
 * commence (30 cm sous la cour), on se tenait contre le muret, à moitié dedans ; on s'arrête maintenant 70 cm avant elles.
 */
function aCoteDeLaDescente(x, z) {
  const { u, w, L } = versDescente(x, z);
  return u > -0.7 && u < L + 2 && w > 0.75 && w < 3.2;
}
/**
 * La grotte des dieux : le contour de son ouverture, u de 0 à 1 (du pied droit, par le haut, au pied gauche), [x, y] ; une
 * arche large et basse, irrégulière, un peu plus haute à gauche, ses deux pieds sous le sol.
 */
function archeYasu(u) {
  const t = u * PI, ax = YASU.rx * (1 + 0.05 * Math.sin(t * 4.3 + 0.6));
  const ay = (YASU.h + 0.5) * (1 + 0.07 * Math.sin(t * 3.1 + 1.1) + 0.04 * Math.sin(t * 8.3)) * (1 - 0.1 * Math.cos(t));
  return [YASU.x + Math.cos(t) * ax, SOL_YASU - 0.5 + Math.sin(t) ** 0.62 * ay];
}
/** La grotte suit la falaise, qui va un peu de biais : la pente (en z par mètre de x) du pied des colonnes entre ses bords. */
let penteYasuMemo = null;
function penteYasu() {
  const W = YASU.rx + 1.7;
  return (penteYasuMemo ??= (piedNordEn(YASU.x + W) - piedNordEn(YASU.x - W)) / (2 * W));
}
/**
 * Sous la voûte de la grotte des dieux, en x, z : la hauteur libre au-dessus du sol (sans ses bosses), ou −1 hors d'elle ;
 * devant la lèvre, celle de la lèvre. Comme on la construit : la lèvre, 75 cm derrière l'ouverture, 3 % plus large et 2 %
 * plus haute ; vers le fond, l'anneau w (de 0 à 90°) RZ·sin w plus loin, cos w de sa largeur, cos^0,7 de sa hauteur.
 */
function libreSousYasu(x, z) {
  const { x: X, z: Z, rz: RZ } = YASU, sw = Math.max(0, (Z - 0.75 + penteYasu() * (x - X) - z) / RZ);
  if (sw >= 1) return -1;
  const c = Math.sqrt(1 - sw * sw), ecart = (u) => (archeYasu(u)[0] - X) * 1.03 * c - (x - X);
  // (u, là où l'anneau passe en x : à droite de 0 à 0,5, à gauche de 0,5 à 1 ; par dichotomie, l'arche ondule un peu)
  let u0 = x > X ? 0 : 0.5, u1 = x > X ? 0.5 : 1;
  if (ecart(u0) < 0 || ecart(u1) > 0) return -1;
  for (let k = 0; k < 14; k++) { const m = (u0 + u1) / 2; if (ecart(m) > 0) u0 = m; else u1 = m; }
  const ly = SOL_YASU - 0.5 + (archeYasu((u0 + u1) / 2)[1] - SOL_YASU + 0.5) * 1.02;
  return SOL_YASU - 0.5 + (ly - SOL_YASU + 0.5) * c ** 0.7 - terrain(x, z);
}
/** Le bord d'une corniche de la rivière Iwato, là où elle tombe dans l'eau (sa grille de sol de 25 cm : solDetaille). */
function bordCorniche(x, z) {
  if (x > -20 || z > -100) return false;
  const v = surIwato(x, z);
  return v.d > 2.2 && v.d < 3.7 && (v.cote < 0 ? x > -73 && x < -27 : x > -92.5 && x < -56);
}
/** Le ponton et l'escalier des barques (dans la gorge, le long de la paroi ouest). */
function dansEscalier(x, z) {
  if (z < ESCALIER.z0 - 2.4 || z > PONTON.z1) return false;
  const [px] = piedParoi(-1, z);
  if (z <= ESCALIER.z1) return x > px + 0.1 && x < px + ESCALIER.l - 0.12;
  return x > px + 0.1 && x < px + PONTON.l - 0.15 && z > PONTON.z0 - 0.2 && z < PONTON.z1 - 0.3;
}
/** Ce qu'on parcourt : le cadre du lieu (dansLeCadreNu), sauf dans les buissons de la lisière. */
function dansLeCadre(x, z) {
  return dansLeCadreNu(x, z) && !dansHaie(x, z);
}
function dansLeCadreNu(x, z) {
  const g = surGorge(x, z);
  // les ponts
  for (const P of [PONT_S, PONT_N]) if (Math.abs(z - P.z) < P.l / 2 - 0.3 && g.d < g.w + RAMBARDE + 1.4) return true;
  if (dansEscalier(x, z)) return true;
  // le palier en haut de l'escalier, sur les colonnes
  if (g.cote < 0 && z > ESCALIER.z0 - 2.3 && z < ESCALIER.z0 + 0.1 && g.d > g.w - 1.6 && g.d < g.w + RAMBARDE + 1) return true;
  // la vallée de la rivière Iwato : l'escalier, la corniche sud, le pont, la corniche nord, la grotte des dieux
  if (z < -106 && x < -20) {
    const e = surLaLigne(DESCENTE, x, z);
    if (e.d < 0.7) return true;
    const v = surIwato(x, z);
    // (les corniches s'arrêtent 30 cm avant leur bord, qui tombe dans l'eau, ses pieds sur le plat : 2026-10-26, « à côté du
    // pont qui mène à la grotte, le personnage flotte au-dessus de l'eau » : on allait jusqu'au bord, où la grille du sol,
    // d'un mètre, descendait en biais vers l'eau ; on y était jusqu'à 40 cm au-dessus du sol dessiné. Sa grille y est aussi
    // de 25 cm : bordCorniche, solDetaille)
    if (v.cote < 0 && x > -70 && x < -46 && v.d > 3.3 && v.d < 5.2) return true;
    if (surLaLigne([[PONT_I.sx, PONT_I.sz], [PONT_I.nx, PONT_I.nz]], x, z).d < 0.75) return true;
    // (le pied de la falaise le plus avancé à 80 cm près : sur les flancs de l'anse du pont, il avance d'un mètre en 2,6 m, et
    // les colonnes, tournées comme l'axe, y avançaient leurs coins ; on entrait de 18 cm dans l'une)
    if (v.cote > 0 && x < -59 && x > -90.5 && v.d > 3.3 && v.d < Math.min(PIED_NORD(v.cx - 0.8), PIED_NORD(v.cx), PIED_NORD(v.cx + 0.8)) - 0.25) return true;
    // (la grotte des dieux : partout où sa voûte passe à plus de 1,8 m au-dessus du sol ; 2026-10-26, « j'étais bloqué par un
    // mur invisible » : on n'allait que dans une ellipse, et tout autour, sur 1 à 2 m, la voûte était encore à 2 à 5 m)
    if (z < YASU.z + 0.4 + penteYasu() * (x - YASU.x) && Math.abs(x - YASU.x) < YASU.rx + 0.5 && libreSousYasu(x, z) > 1.8) return true;
  }
  if (g.d < g.w + RAMBARDE + 0.25) return false;
  if (g.cote > 0) return x < 27 && z > -64.5 && z < 73.5; // la promenade
  // la place et le chemin du sanctuaire ; le sanctuaire
  if (z > -66.5 && z < 73.5) return x > (z < -20 ? -30 : -70);
  // (devant la clôture du nord, le corps du voyageur à 30 cm de ses poteaux ; 2026-10-26, « on peut passer derrière la
  // barrière, là où il y a le petit autel » : le sanctuaire allait 40 cm au-delà de sa ligne, et l'on y marchait, derrière elle
  // et derrière celle du lieu de prière, au bord de la pente)
  return x > SANCT.x0 && x < SANCT.x1 && z > SANCT.z0 && z < -66 && !aCoteDeLaDescente(x, z) && !(z < CLOTURE.z + 0.3 && x > CLOTURE.x0 - 0.3);
}

/** Ce que le carnet et le menu savent du lieu, sans le construire. */
export const infos = {
  id: 'takachiho', carte: 'takachiho-gorge', video: '7645362939456785686',
  nom: { en: 'Takachiho', fr: 'Takachiho', ja: '高千穂峡' }, nomJa: '高千穂峡',
  tampons: [
    { id: 'barque', motif: 'barque', ja: '真名井の滝', encre: '#2a8a7a' },
    { id: 'somen', motif: 'somen', ja: '流しそうめん', encre: '#3a7a3a', forme: 'carre' },
    { id: 'kagura', motif: 'kagura', ja: '夜神楽', encre: '#b8402a' },
    { id: 'meoto', motif: 'meoto', ja: '夫婦杉', encre: '#3a5a3a', forme: 'carre' },
    { id: 'ishi', motif: 'ishi', ja: '天安河原', encre: '#4a4a5a' },
  ],
  // (le rôle du compagnon, role.js : ici, un concours de fête)
  role: { jeu: 'concours', talents: ['saya', 'chapu', 'fuwa'] },
  get textes() { return TEXTES; },
};

/** La nuit : les lanternes de papier, les fenêtres, le papier des lampes s'allument. */
export const sortesNuit = (P) => ({ [P.shoji]: 'lumiere', [P.shojiCadre]: 'treillis' });

/** Un triangle A, B, C ajouté à pos, tourné vers n (retourné s'il regarde de l'autre côté). */
function triangle(pos, A, B, C, n) {
  const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * n[0] + ny * n[1] + nz * n[2] < 0) pos.push(...A, ...C, ...B); else pos.push(...A, ...B, ...C);
}
/**
 * Un mur de pierres appareillées, ajouté à pos et couleurs, tourné vers n : le long de morceaux [{ a: [x, z], b: [x, z],
 * bas, h0, h1 }] qui se suivent (son pied à bas, son haut de h0 en a à h1 en b). Des assises de 50 cm, des pierres de
 * 1,2 m décalées d'une demi-pierre d'une assise à l'autre, des joints de 3 cm plus sombres ; le bas mouillé, plus sombre ;
 * sous l'eau, un seul pan. (Une pierre entière : trois rectangles ; seules celles du haut sont coupées morceau par
 * morceau, sous la pente des marches.)
 */
function appareil(pos, couleurs, morceaux, n) {
  const H = 0.5, L = 1.2, J = 0.03, MORTIER = '#8c8679', MOUILLE = ['#8f897b', '#7f7a6d', '#888275', '#969083'];
  const segs = [];
  let S = 0;
  for (const m of morceaux) { const l = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]); if (l > 1e-4) { segs.push({ ...m, s: S, l }); S += l; } }
  if (!segs.length) return;
  const bas = Math.min(...segs.map((g) => g.bas)), haut = Math.max(...segs.map((g) => Math.max(g.h0, g.h1)));
  // (le point du mur à s mètres de son début : x, z, et la hauteur de son haut)
  const en = (s) => {
    for (const g of segs) if (s <= g.s + g.l + 1e-6) { const f = Math.max(0, Math.min(1, (s - g.s) / g.l)); return [g.a[0] + (g.b[0] - g.a[0]) * f, g.a[1] + (g.b[1] - g.a[1]) * f, g.h0 + (g.h1 - g.h0) * f]; }
    const g = segs[segs.length - 1];
    return [g.b[0], g.b[1], g.h1];
  };
  // (un rectangle de s0 à s1, de y0 à y1, coupé sous le haut du mur, morceau par morceau s'il l'atteint, et là où le haut
  // croise y0 ou y1 : sans ces coupes, un rectangle dont le haut passait sous y0 à un bout descendait dans l'assise du
  // dessous, et ses triangles s'y superposaient)
  const pan = (s0, s1, y0, y1, c) => {
    if (s1 - s0 < 1e-4 || y1 - y0 < 1e-4) return;
    const jonctions = segs.map((g) => g.s).filter((s) => s > s0 && s < s1);
    const bords = y1 > Math.min(...[s0, ...jonctions, s1].map((s) => en(s)[2])) ? [s0, ...jonctions, s1] : [s0, s1];
    for (let k = 0; k + 1 < bords.length; k++) {
      const A = en(bords[k]), B = en(bords[k + 1]), dh = B[2] - A[2], ts = [0, 1];
      if (Math.abs(dh) > 1e-9) for (const yc of [y0, y1]) { const t = (yc - A[2]) / dh; if (t > 1e-6 && t < 1 - 1e-6) ts.push(t); }
      ts.sort((p, q) => p - q);
      const Q = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, Math.min(y1, Math.max(y0, A[2] + dh * t))];
      for (let m = 0; m + 1 < ts.length; m++) {
        if (A[2] + dh * (ts[m] + ts[m + 1]) / 2 <= y0 + 1e-6) continue;
        const [ax, az, ah] = Q(ts[m]), [bx, bz, bh] = Q(ts[m + 1]);
        if (bh - y0 > 1e-5) { triangle(pos, [ax, y0, az], [bx, y0, bz], [bx, bh, bz], n); couleurs.push(c); }
        if (ah - y0 > 1e-5) { triangle(pos, [ax, y0, az], [bx, bh, bz], [ax, ah, az], n); couleurs.push(c); }
      }
    }
  };
  const ySous = Math.max(bas, NIV - 0.3);
  if (bas < ySous) pan(0, S, bas, ySous, '#5f6659');
  for (let r = 0, y = ySous; y < haut; r++, y += H) {
    const dec = (r % 2) * (L / 2);
    for (let k = 0; k * L - dec < S; k++) {
      const sa = k * L - dec, sb = Math.min(S, sa + L), s0 = Math.max(0, sa);
      if (sb - s0 < 1e-4) continue;
      const c = y < NIV + 0.25 ? MOUILLE[Math.floor(hasard(k * 3.7 + r, r * 1.3) * 4)] : TONS_PIERRE[Math.floor(hasard(k * 3.7 + r, r * 1.3 + 0.7) * 4)];
      if (sa >= 0) pan(sa, Math.min(sb, sa + J), y, y + H, MORTIER);
      pan(Math.max(s0, sa + J), sb, y, y + H - J, c);
      pan(Math.max(s0, sa + J), sb, y + H - J, y + H, MORTIER);
    }
  }
}

export function construire(ctx) {
  const { THREE, atelier, P, peinture } = ctx;
  // (la V4 : le style doux seulement ; les visiteurs du style à l'encre gardent leur image)
  const DX = !!ctx.perso?.doux;
  const fontaine = DX && FONTAINES ? FONTAINES(THREE) : null; // (ses fontaines sculptées et leur eau : fontaines.js)
  HAIES.clear();
  const objets = [];
  const monde = creerMonde({ terrain, cadre: dansLeCadre, profond: null, pente: null });
  const poser = (fin, x, z, o = {}) => objets.push({ fin, x, z, y: o.y ?? terrain(x, z), ry: o.ry || 0, ombre: o.ombre !== false, trait: o.trait !== false, dedans: o.dedans, avant: o.avant });
  const vers = (x, z, vx, vz) => Math.atan2(vx - x, vz - z);
  const bancs = [], lumieres = [], animes = [], vapeurs = [], courants = [];
  const etiquettes = [];
  const ecrire = (o, e) => {
    const c = Math.cos(o.ry || 0), sn = Math.sin(o.ry || 0);
    etiquettes.push({ ...e, x: o.x + e.x * c + e.z * sn, y: o.y + e.y, z: o.z - e.x * sn + e.z * c, ry: (o.ry || 0) + (e.ry || 0) });
  };
  /** Un repère tourné : la pose (x, y, z, ry) d'une pièce donnée dans le repère d'un objet posé en x0, z0, tourné de ry0. */
  const repere = (x0, z0, ry0) => {
    const c = Math.cos(ry0), s = Math.sin(ry0);
    return (lx, y, lz, o = {}) => ({ ...o, x: x0 + lx * c + lz * s, y, z: z0 - lx * s + lz * c, ry: ry0 + (o.ry || 0) });
  };
  /** Une lanterne de pierre (tōrō) d'environ 1,7 m en x, z, allumée la nuit. */
  const lanterne = (a, x, z, y = terrain(x, z)) => {
    a.lanterne(x, z, 6, y);
    lumieres.push({ x, y: y + 1.2, z, halo: 0.42, sol: y, r: 2.6 });
    // (son toit, à hauteur de tête, a 39 cm de rayon : le corps à côté)
    monde.cercle(x, z, 0.6);
  };
  /**
   * Un banc de bois (assise à 0,45 m), long de l, en x, z, tourné vers cap ; on peut s'y asseoir. L'assise de deux
   * planches ; le dossier de deux planches, penché, tenu par des montants qui prolongent les pieds de derrière ; une
   * traverse sous l'assise. Tout est penché dans le repère du banc, puis tourné (ordre 'YXZ' : avant le 2026-10-25, le
   * dossier penchait autour de l'axe x du monde ; sur un banc tourné, il penchait de travers, et ne tenait sur rien).
   */
  const banc = (a, x, z, cap, l = 1.6) => {
    const y = terrain(x, z), R = repere(x, z, cap), INC = -0.2, T = { rx: INC, ordre: 'YXZ' };
    // (le long d'un montant penché : la hauteur et le recul à la hauteur h, avancés de av vers l'avant du dossier)
    const montant = (h, av) => { const t = (h - 0.68) / Math.cos(INC); return [y + h - Math.sin(INC) * av, -0.2 + Math.sin(INC) * t + Math.cos(INC) * av]; };
    for (const dz of [-0.1, 0.1]) a.boite(l, 0.04, 0.19, P.bois, R(0, y + 0.43, dz));
    const xs = l > 2 ? [-1, 0, 1] : [-1, 1];
    for (const s of xs) {
      const lx = s * (l / 2 - 0.14);
      for (const dz of [-0.15, 0.15]) a.boite(0.06, 0.42, 0.06, P.boisFonce, R(lx + (s ? 0 : 0.003), y + 0.21, dz));
      a.boite(0.05, 0.05, 0.33, P.boisFonce, R(lx, y + 0.34, 0));
      a.boite(0.06, 0.5, 0.05, P.boisFonce, R(lx, y + 0.68, -0.2, T));
    }
    for (const h of [0.62, 0.81]) { const [yy, zz] = montant(h, 0.043); a.boite(l - 0.08, 0.1, 0.03, P.bois2, R(0, yy, zz, T)); }
    const A = R(-l / 2 + 0.25, 0, 0.02), B = R(l / 2 - 0.25, 0, 0.02);
    bancs.push({ de: [A.x, A.z], a: [B.x, B.z], y: y + 0.48, cap, vue: 0.3 });
    // (sur toute sa profondeur, de l'avant de l'assise au haut du dossier, et le corps du joueur : à 25 cm de la ligne de
    // l'assise, il entrait dans le dossier ; 2026-10-26)
    monde.mur(R(-l / 2 + 0.2, 0, -0.05).x, R(-l / 2 + 0.2, 0, -0.05).z, R(l / 2 - 0.2, 0, -0.05).x, R(l / 2 - 0.2, 0, -0.05).z, 0.48);
  };
  /**
   * Un gros rocher arrondi par le temps (la pierre de Kihachi, la porte de la grotte, celle que porte Tajikarao) : un
   * icosaèdre subdivisé, déformé par des bosses douces (toujours les mêmes pour une graine), son dessous aplati (fond : sa
   * hauteur, en rayons), étiré de sx, sy, sz, penché de rz puis tourné de ry ; la mousse sur le dessus (au-dessus de
   * mousse, en rayons), le bas plus sombre ; tons : [clair, moyen, sombre, mousse, mousse sombre]. Renvoie surface(dx, dy,
   * dz, ecart) : le point de sa surface dans la direction (dx, dy, dz) de son repère, écarté de ecart vers l'extérieur.
   */
  const rocherSculpte = (a, x, y, z, r, o = {}) => {
    const { sx = 1, sy = 1, sz = 1, ry = 0, rz = 0, graine: g = 1, fond = -0.62, mousse = 0.45, finesse = 2, trait = true, sorte } = o;
    const tons = o.tons || [P.basalteClair, P.basalte, P.basalteFonce, P.mousseRoche, P.mousseRocheFonce];
    const k = (ux, uy, uz) => 1 + 0.1 * Math.sin(ux * 2.9 + g) * Math.cos(uy * 2.3 - g * 0.7) + 0.07 * Math.sin(uz * 3.7 + ux * 1.7 + g * 2.1) + 0.04 * Math.sin(uy * 5.3 + uz * 4.1 + g * 1.3);
    const local = (px, py, pz) => {
      const l = Math.hypot(px, py, pz) || 1, ux = px / l, uy = py / l, uz = pz / l, kk = k(ux, uy, uz);
      return [ux * kk * r * sx, Math.max(uy * kk, fond) * r * sy, uz * kk * r * sz];
    };
    a.piece(new THREE.IcosahedronGeometry(1, finesse), tons[1], {
      x, y, z, ry, rz, ordre: 'YXZ', trait, nuance: 0.07, deformer: local, sorte,
      teinte: (px, py, pz) => {
        const h = (py - y) / (r * sy), b = bruitDoux(px * 1.9 + g * 3, pz * 1.9 - g * 3, 1.2);
        if (h > mousse + 0.3 * (b - 0.5)) return b > 0.5 ? tons[3] : tons[4];
        if (h < fond + 0.25) return tons[2];
        return b > 0.64 ? tons[0] : b < 0.32 ? tons[2] : tons[1];
      },
    });
    const c = Math.cos(ry), sn = Math.sin(ry);
    return (dx, dy, dz, ecart = 0) => {
      const [lx, ly, lz] = local(dx, dy, dz);
      let nx = lx / (sx * sx), ny = ly / (sy * sy), nz = lz / (sz * sz);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const qx = lx + nx * ecart, qy = ly + ny * ecart, qz = lz + nz * ecart;
      return [x + qx * c + qz * sn, y + qy, z - qx * sn + qz * c];
    };
  };
  /**
   * Un auvent de tuiles qui fait le tour d'un étage (mokoshi), dans le repère R d'un bâtiment : du rectangle dedans
   * [x0, x1, z0, z1] (contre les murs de l'étage, à la hauteur yi) au rectangle dehors (à yo) ; quatre pans plans qui se
   * rejoignent en arêtes aux coins (sans jour ni recouvrement), des rangs de tuiles de deux teintes, le bandeau de rive,
   * le dessous de bois, une arête de tuiles faîtières à chaque coin.
   */
  const auventTour = (a, R, dedans, dehors, yi, yo, { ep = 0.09, rangs = 6 } = {}) => {
    const [x0, x1, z0, z1] = dedans, [X0, X1, Z0, Z1] = dehors;
    const I = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], E = [[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]];
    const mel = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    const pos = [], couleurs = [];
    for (let k = 0; k < 4; k++) {
      const a0 = I[k], a1 = I[(k + 1) % 4], b0 = E[k], b1 = E[(k + 1) % 4];
      const mx = (b0[0] + b1[0] - a0[0] - a1[0]) / 2, mz = (b0[1] + b1[1] - a0[1] - a1[1]) / 2, ml = Math.hypot(mx, mz);
      const pente = (yi - yo) / ml, haut = [(mx / ml) * pente, 1, (mz / ml) * pente], bas = haut.map((v) => -v), dehorsN = [mx, 0, mz];
      for (let r = 0; r < rangs; r++) {
        const f0 = r / rangs, f1 = (r + 1) / rangs, P0 = mel(a0, b0, f0), P1 = mel(a1, b1, f0), Q0 = mel(a0, b0, f1), Q1 = mel(a1, b1, f1);
        const ya = yi + (yo - yi) * f0, yb = yi + (yo - yi) * f1, c = r % 2 ? P.toitClair : P.toit;
        triangle(pos, [P0[0], ya, P0[1]], [P1[0], ya, P1[1]], [Q1[0], yb, Q1[1]], haut);
        triangle(pos, [P0[0], ya, P0[1]], [Q1[0], yb, Q1[1]], [Q0[0], yb, Q0[1]], haut);
        couleurs.push(c, c);
      }
      triangle(pos, [a0[0], yi - ep, a0[1]], [a1[0], yi - ep, a1[1]], [b1[0], yo - ep, b1[1]], bas);
      triangle(pos, [a0[0], yi - ep, a0[1]], [b1[0], yo - ep, b1[1]], [b0[0], yo - ep, b0[1]], bas);
      couleurs.push(P.boisFonce, P.boisFonce);
      triangle(pos, [b0[0], yo - ep, b0[1]], [b1[0], yo - ep, b1[1]], [b1[0], yo, b1[1]], dehorsN);
      triangle(pos, [b0[0], yo - ep, b0[1]], [b1[0], yo, b1[1]], [b0[0], yo, b0[1]], dehorsN);
      couleurs.push(P.toitBord, P.toitBord);
      // l'arête du coin
      const A = R(a0[0], yi + 0.03, a0[1]), B = R(b0[0], yo + 0.03, b0[1]);
      a.baton([A.x, A.y, A.z], [B.x, B.y, B.z], 0.045, P.toitBord, 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    a.piece(g, P.toit, { ...R(0, 0, 0), couleurs, nuance: 0.04 });
  };
  /**
   * Une lanterne de papier (chōchin) pendue sous ce qui la porte : son milieu en x, yL, z (sa taille s et sa couleur c, comme
   * a.chochin), son cordon noir jusqu'à yHaut (le dessous d'une poutre, d'un auvent), la petite plaque du crochet. (2026-10-26,
   * « les lanternes volent » : elles flottaient sous les toits, sans rien qui les tienne.)
   */
  const lanternePendue = (a, x, yL, z, s, c, yHaut) => {
    const yT = yL + 0.036 * s, e = 0.015 + 0.002 * s;
    a.chochin(x, yL, z, s, c)
      .baton([x, yT - 0.004, z], [x, yHaut + 0.005, z], 0.003 + 0.0007 * s, '#2a2420', 5, { trait: false })
      .boite(e, 0.02, e, '#3a3236', { x, y: yHaut - 0.005, z, trait: false });
  };
  /** Une corde sacrée fermée qui fait le tour de points [x, y, z] (une pierre, un tronc) : la paille tressée, deux teintes. */
  const cordeFermee = (a, pts, r) => {
    const courbe = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true);
    a.piece(new THREE.TubeGeometry(courbe, pts.length * 3, r, 7, true), '#e6c87a', { nuance: 0.03, teinte: (px, py, pz) => (Math.floor(px * 38 + py * 55 + pz * 38 + 100) % 2 ? '#e6c87a' : '#c9a65a') });
  };
  /** Des papiers en zigzag (shide) pendus en x, y, z, leur face tournée vers ry ; s : leur taille. */
  const shide = (a, x, y, z, ry, s = 1) => {
    const c = Math.cos(ry), sn = Math.sin(ry);
    for (const [dx, dy, dz] of [[0, 0, 0], [0.024, -0.06, 0.004], [0, -0.12, 0], [0.024, -0.18, 0.004]]) {
      a.boite(0.05 * s, 0.064 * s, 0.008, P.papier, { x: x + dx * s * c + dz * sn, y: y + dy * s, z: z - dx * s * sn + dz * c, ry, nuance: 0.02 });
    }
  };
  /**
   * Une touffe de fougères accrochée à une paroi en x, y, z : six frondes qui partent de là vers nx, nz (hors de la paroi),
   * en éventail, et retombent (plus à mesure qu'elles s'écartent) ; chacune une feuille plate et pointue (un icosaèdre très
   * aplati : on la voit des deux côtés) ; s, sa taille.
   */
  const fougereParoi = (a, x, y, z, nx, nz, s = 1) => {
    const cap = Math.atan2(nx, nz);
    for (let k = 0; k < 6; k++) {
      const da = (k / 5 - 0.5) * 2.2 + (hasard(x * 3 + k, z) - 0.5) * 0.3, L = s * (0.42 + 0.22 * hasard(k, x + z));
      const ry = cap + da * 0.75, rx = 0.3 + (0.55 * Math.abs(da)) / 1.1;
      const dx = Math.sin(ry) * Math.cos(rx), dy = -Math.sin(rx), dz = Math.cos(ry) * Math.cos(rx);
      a.piece(new THREE.IcosahedronGeometry(1, 0), k % 2 ? P.fougere : P.jungleFonce, { x: x + dx * L * 0.5, y: y + dy * L * 0.5, z: z + dz * L * 0.5, sx: 0.075 * s, sy: 0.014 * s, sz: L * 0.5, rx, ry, ordre: 'YXZ', trait: false, sorte: 'persistant', nuance: 0.06 });
    }
  };
  /** Une touffe de paille qui pend d'une corde sacrée (shime-no-ko), attachée en x, y, z. */
  const touffePaille = (a, x, y, z, h = 0.3) => a.cone(0.05, h, 6, '#d8b866', { x, y: y - h / 2, z, trait: false });
  // les troncs de la forêt (la lisière ne plante pas contre eux)
  const TRONCS = [];
  // les arbres qui assombrissent le sol à leur pied (aspectSol)
  const noterArbre = (x, z, r) => {
    const k = `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
    if (!ARBRES_SOL.has(k)) ARBRES_SOL.set(k, []);
    ARBRES_SOL.get(k).push([x, z, Math.min(4, r)]);
  };
  ARBRES_SOL.clear();

  // ---------------------------------------------------------------- Les parois de basalte
  /**
   * La paroi de colonnes de basalte d'un côté de la gorge (cote : −1 l'ouest, 1 l'est), de z0 à z1 : des prismes à cinq,
   * six ou sept pans, serrés et debout, une face tournée vers l'eau, du fond du lit jusqu'au-dessus du bord (leurs dessus
   * en marches irrégulières, couverts de mousse) ; ceux du devant cassés en deux ou trois tambours un peu décalés (de petits
   * rebords) ; derrière, deux rangs plus courts dont on ne voit que le dessus (le bord de la falaise). Le pied des colonnes
   * du devant ne dépasse jamais le pied de la paroi (le terrain remonte juste derrière). Le bas est mouillé, sombre et
   * vert d'algues ; des traînées sombres d'eau ; la mousse sur le haut. Par morceaux de 24 m (la caméra ne dessine que
   * ceux qu'elle voit). abaisser(x, z) : la hauteur où couper le dessus (la cascade, le palier de l'escalier), ou null.
   */
  const MORCEAUX_PAROI = new Map();
  const morceauParoi = (cote, z) => {
    const k = `${cote},${Math.floor(z / 24)}`;
    if (!MORCEAUX_PAROI.has(k)) MORCEAUX_PAROI.set(k, { pos: [], couleurs: [] });
    return MORCEAUX_PAROI.get(k);
  };
  const BASALTES = [P.basalte, P.basalteFonce, P.basalteClair, P.basalte, P.paroi];
  function colonne(m, cx, cz, r, k, phi, y0, y1, base, dessus = true) {
    const { pos, couleurs } = m;
    const pts = Array.from({ length: k }, (_, i) => { const a = phi + (i / k) * 2 * PI; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
    for (let i = 0; i < k; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % k], am = phi + ((i + 0.5) / k) * 2 * PI, n = [Math.cos(am), 0, Math.sin(am)];
      // (la face, en deux ou trois bandes : le bas mouillé, sombre ; le milieu ; le haut, la mousse par endroits. Des bornes
      // qui montent : sur un tambour court, la bande du haut commençait sous le haut de la bande mouillée, et les deux se
      // recouvraient sur la même face : elles scintillaient au bord de l'eau)
      const mouille = Math.max(y0, Math.min(y1, NIV + 0.75)), bandes = [y0, mouille, Math.max(mouille, y1 - 1.1), y1];
      for (let b = 0; b < 3; b++) {
        const ya = bandes[b], yb = bandes[b + 1];
        if (yb - ya < 0.02) continue;
        const A = [ax, ya, az], B = [bx, ya, bz], Cc = [bx, yb, bz], D = [ax, yb, az];
        triangle(pos, A, B, Cc, n);
        triangle(pos, A, Cc, D, n);
        let c = base;
        if (b === 0) c = hasard(cx * 3.1, cz * 1.7 + b) < 0.4 ? P.mousseRocheFonce : P.basalteMouille;
        else if (b === 2 && bruitDoux(cx * 1.3 + i, cz * 1.3, 2.2) > 0.58) c = P.mousseRoche;
        else if (b === 1 && hasard(cx * 7.7, cz * 5.3) < 0.08) c = P.basalteMouille;
        couleurs.push(c, c);
      }
    }
    if (dessus) {
      const C0 = [cx, y1 + r * 0.06, cz];
      const c = hasard(cx * 2.3, cz * 4.1) < 0.7 ? P.mousseRoche : P.basalteClair;
      for (let i = 0; i < k; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % k];
        triangle(pos, C0, [ax, y1, az], [bx, y1, bz], [0, 1, 0]);
        couleurs.push(c);
      }
    }
  }
  function paroi(cote, z0, z1, abaisser = () => null) {
    // le pied de la paroi : un point tous les demi-mètres de l'axe, décalé de w du côté voulu
    const face = AXE.filter((p) => p[1] <= z0 && p[1] >= z1).map((p) => [p[0] + cote * p[3] * p[2], p[1] + cote * p[4] * p[2], cote * p[3], cote * p[4]]);
    paroiLigne(face, cote, { abaisser });
  }
  /**
   * Les colonnes le long d'une ligne de pied face : [[x, z, ox, oz], …] (o : la direction hors de l'eau, dans la roche) ;
   * bas : le pied des colonnes du devant (sous le lit) ; sauter(x, z) : pas de colonne ici (une grotte).
   */
  function paroiLigne(face, cote, { abaisser = () => null, sauter = () => false, bas = FOND - 0.8, rangs = (fx, fz) => (fz > 96 || fz < -152 ? [1] : [1, 2]), morceau = () => cote, bordDe = (fx, fz, ox, oz) => terrain(fx + ox * 2.6, fz + oz * 2.6) } = {}) {
    let s = 0, prochain = 0, n = 0;
    for (let i = 1; i < face.length; i++) {
      const [ax, az] = face[i - 1], [bx, bz, ox, oz] = face[i], l = Math.hypot(bx - ax, bz - az);
      s += l;
      while (prochain <= s) {
        const f = 1 - (s - prochain) / l, fx = ax + (bx - ax) * f, fz = az + (bz - az) * f;
        if (sauter(fx, fz)) { prochain += 0.7; continue; }
        const k = [5, 6, 6, 6, 7][Math.floor(hasard(fx * 1.31, fz * 0.77) * 5)];
        const r = 0.4 + 0.16 * hasard(fz * 2.1, fx * 3.3), recul = 0.03 + 0.12 * hasard(fx * 4.9, fz * 2.7);
        const cx = fx + ox * (r * Math.cos(PI / k) + recul), cz = fz + oz * (r * Math.cos(PI / k) + recul);
        // une face vers l'eau (vers −o), un peu tournée au hasard
        const phi = Math.atan2(-oz, -ox) - PI / k + (hasard(cz * 1.9, cx * 2.9) - 0.5) * 0.5;
        // le dessus : à la hauteur du sol juste derrière (le bord), en marches irrégulières
        const bord = bordDe(fx, fz, ox, oz);
        let haut = bord + 0.12 + 0.48 * hasard(fx * 5.3, fz * 6.1) - 0.2;
        const cap = abaisser(fx, fz);
        if (cap !== null) haut = Math.min(haut, cap);
        const cm = morceau(fx, fz), m = morceauParoi(cm, cm === 2 ? fx : fz), base = BASALTES[Math.floor(hasard(fz * 0.37 + n, fx) * BASALTES.length)];
        // les tambours : deux ou trois, un peu décalés et tournés (les colonnes se cassent en travers)
        const coupes = [bas];
        for (let y = bas + 3.3 + 3 * hasard(fx, fz * 1.3); y < haut - 1.2; y += 2.6 + 3.4 * hasard(y, fx + fz)) coupes.push(y);
        coupes.push(haut);
        for (let t = 0; t < coupes.length - 1; t++) {
          const dr = t ? (hasard(t * 1.7 + fx, fz) - 0.5) * 0.06 : 0;
          colonne(m, cx + ox * Math.abs(dr), cz + oz * Math.abs(dr), r - Math.abs(dr) * 0.5, k, phi + dr * 2, coupes[t], coupes[t + 1], base, true);
        }
        // derrière : deux rangs plus courts (le bord de la falaise), décalés d'une demi-colonne ; un seul aux virages des deux
        // bouts de la gorge (on ne les voit que de loin ; rangs)
        for (const rang of rangs(fx, fz)) {
          const rr = 0.38 + 0.18 * hasard(fz * 3.7 + rang, fx);
          const bx2 = cx + ox * (0.82 * rang + 0.1 * hasard(fx + rang, fz)) + oz * 0.35 * (rang % 2 ? 1 : -1);
          const bz2 = cz + oz * (0.82 * rang + 0.1 * hasard(fz + rang, fx)) - ox * 0.35 * (rang % 2 ? 1 : -1);
          let h2 = bord + 0.1 + 0.45 * hasard(bx2 * 3.3, bz2 * 2.9) - 0.2;
          const cap2 = abaisser(bx2, bz2);
          if (cap2 !== null) h2 = Math.min(h2, cap2);
          colonne(m, bx2, bz2, rr, k, phi + rang, h2 - 2.2, h2, base, true);
        }
        n++;
        prochain += 0.66 + 0.16 * hasard(prochain * 1.3, cote);
      }
    }
  }
  /** Le pied de la falaise au nord de l'Iwato ; là où s'ouvrent les deux grottes, pas de colonnes ; la hauteur de son bord. */
  function faceIwato() {
    const face = [];
    for (const [x, z, sa, nx, nz] of AXE_I) {
      if (sa < S_FALAISE || x > -8.5) continue;
      const pied = PIED_NORD(x);
      face.push([x + nx * pied, z + nz * pied, nx, nz]);
    }
    return face;
  }
  const grotteEn = (x) => Math.abs(x - YASU.x) < YASU.rx + 1.35 || Math.abs(x - GROTTE.x) < 3.05;
  // (à côté de la grotte des dieux, le sol 2,6 m derrière est son sol creusé : on prend aussi celui de 10,5 m derrière)
  const bordIwato = (fx, fz, ox, oz) => { const t = terrain(fx + ox * 2.6, fz + oz * 2.6); return Math.abs(fx - YASU.x) < YASU.rx + 5 ? Math.max(t, terrain(fx + ox * 10.5, fz + oz * 10.5) - 0.6) : t; };
  // l'eau de la cascade passe par une encoche dans le bord ; le palier de l'escalier est posé sur les colonnes ; la
  // rivière Iwato tombe dans la gorge par une autre encoche ; sous les deux ponts, les colonnes s'arrêtent sous le tablier
  // (leurs dessus le traversaient, entre les parapets). Les deux encoches, juste sous l'eau qui y passe, sur sa largeur : le
  // seuil de pierre d'où elle tombe (2026-10-26 : 40 et 70 cm plus bas, l'eau flottait au-dessus du vide)
  const sousPont = (x, z) => { const t = sousTablier(x, z, 0.75); return t === null ? null : t - 0.12; };
  const couperOuest = (x, z) => {
    if (Math.abs(z - CANAL[2][1]) < 1.0) return ETANG.eau - 0.24;
    if (z > ESCALIER.z0 - 2.4 && z < ESCALIER.z0 + 0.2) return -0.18;
    if (Math.abs(z - FIN_I.z) < FIN_I.large / 2 + 0.3) return NIV_I - 0.12;
    return sousPont(x, z);
  };
  // (doux : les rebords des parois où poussent les fougères : [x, y, z, ox, oz] ; ceux du mur de l'escalier)
  const REBORDS = [], REBORDS_MUR = [];
  /**
   * (doux) Le mur qui porte l'escalier des barques, vu de l'eau : en bas, des orgues de basalte ; au-dessus, un parement de pierres ; une couronne moussue le long des marches (2026-12-26 : un grand plan de
   * briques grises, à côté de la cascade). ligne : son pied, du ponton vers le nord, puis l'angle arrondi sous le palier et le retour vers la falaise : [x, z, ox, oz] (o : vers la roche) ; haut(x, z) : le
   * dessus du mur ; coupe(x, z) : là où s'arrêtent les orgues, en marches irrégulières. Rien n'avance de plus de 12 cm au-delà de l'ancien mur sous NIV + 6,9 m : la barque passe à 16 cm.
   */
  const MUR = DX && ORGUES ? (() => {
    const { z0, z1, l } = ESCALIER, zN = z0 - 2.4, xE = X_PALIER - 0.05, R = 0.7, pente = PONTON.y / (z1 - z0), ligne = [];
    const xMur = (z) => { const a = Math.floor(z), x = (q) => piedParoi(-1, q)[0]; return x(a) + (x(a + 1) - x(a)) * (z - a) + l + 0.04; };
    for (let z = z1; z > zN + R + 0.01; z -= 0.4) ligne.push([z > z0 ? xMur(z) : xE, z, -1, 0]);
    for (let k = 0; k <= 6; k++) { const t = (k / 6) * PI / 2; ligne.push([xE - R + R * Math.cos(t), zN + R - R * Math.sin(t), -Math.cos(t), Math.sin(t)]); }
    const xF = piedParoi(-1, zN)[0] - 0.6;
    for (let x = xE - R - 0.3; x > xF; x -= 0.3) ligne.push([x, zN, 0, 1]);
    let s = 0;
    ligne.forEach((q, i) => { if (i) s += Math.hypot(q[0] - ligne[i - 1][0], q[1] - ligne[i - 1][1]); q.s = s; });
    const haut = (z) => (z < z0 ? -0.28 : 0.12 + pente * (z - z0));
    // (une marche tous les 85 cm ; au nord, le long du retour, selon x)
    const coupe = (x, z) => { const q = z < zN + R ? x - 40 : z, c = Math.floor(q / 0.85), m = z < zN + R ? zN : Math.max(zN, (c + 0.5) * 0.85); return haut(m) - 1.35 - 1.9 * hasard(c * 1.7, 3.1); };
    /** Le point du mur à s mètres du ponton : x, z, et la direction de l'eau. */
    const en = (d) => {
      let a = 0, b = ligne.length - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (ligne[m].s <= d) a = m; else b = m; }
      const A = ligne[a], B = ligne[b], t = (d - A.s) / (B.s - A.s), nx = -(A[2] + (B[2] - A[2]) * t), nz = -(A[3] + (B[3] - A[3]) * t), n = Math.hypot(nx, nz);
      return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, nx / n, nz / n];
    };
    return { ligne, long: s, en, haut, coupe, pente, sPalier: ligne.find((q) => q[1] <= z0).s };
  })() : null;
  /**
   * (doux, la V4, 2026-12-26) La paroi d'un côté de la gorge, en pans de basalte sculptés dans Blender : contrefort (il avance au-dessus de l'eau), gradins (ses colonnes cassées, en éventail), droit (sans
   * avancée : derrière l'escalier et le ponton, au seuil de la cascade, sous les ponts). Chaque pan est plié le long du pied de la paroi, retourné ou non, et se fond dans son voisin sur 40 cm. Une seule
   * règle pour la barque : rien ne dépasse le pied de la paroi (4 cm) sous NIV + 6,9 m ; les avancées sont plus haut. couper(x, z) : comme abaisser, plus haut.
   */
  function orgues(cote, z0, z1, couper) {
    const ligne = AXE.filter((p) => p[1] <= z0 && p[1] >= z1).map((p) => [p[0] + cote * p[3] * p[2], p[1] + cote * p[4] * p[2], cote * p[3], cote * p[4]]);
    pansDeRoche(ligne, cote, { couper });
  }
  /** Des pans le long d'une ligne de pied [[x, z, ox, oz], …]. iwato : la falaise du nord de l'Iwato, moitié moins haute, où un sentier longe son pied : aucune avancée. */
  function pansDeRoche(ligne, cote, { couper = () => null, iwato = false, mur = false, rebordsDans = REBORDS, bordDe = (x, z, ox, oz) => terrain(x + ox * 2.6, z + oz * 2.6) } = {}) {
    const BAS = FOND - 0.9, LIBRE = iwato ? Infinity : NIV + 6.9, EAU = iwato ? NIV_I : NIV;
    let s = 0;
    ligne.forEach((q, i) => { if (i) s += Math.hypot(q[0] - ligne[i - 1][0], q[1] - ligne[i - 1][1]); q[4] = s; q[5] = bordDe(...q); });
    const PAS = iwato || mur ? s / Math.max(1, Math.round(s / 6.75)) : 6.75, LONG = PAS + 0.45;
    // (le point du pied à la distance d du début : x, z, la direction de la roche, la hauteur du bord)
    const en = (d) => {
      let a = 0, b = ligne.length - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (ligne[m][4] <= d) a = m; else b = m; }
      const A = ligne[a], B = ligne[b], f = (d - A[4]) / (B[4] - A[4]);
      return [0, 1, 2, 3, 5].map((k) => A[k] + (B[k] - A[k]) * f);
    };
    let avant = 1;
    for (let k = 0, d0 = 0; d0 < s - 0.01; k++, d0 += PAS) {
      const [mx, mz] = en(d0 + PAS / 2);
      const droit = iwato ? hasard(mx * 0.31, mz) < 0.4 : Math.abs(mz - PONT_S.z) < 5.5 || Math.abs(mz - PONT_N.z) < 5.5 || (cote < 0 && ((mz > CASCADE.z - 5 && mz < PONTON.z1 + 3) || Math.abs(mz - FIN_I.z) < 7));
      const tirage = hasard(mz * 0.31, cote * 2.7 + 5), nom = mur ? (mz > 20.5 && mz < 28 ? 'contrefort' : 'droit') : droit ? 'droit' : iwato ? 'gradins' : (tirage < 0.36 ? 1 - avant : avant ? 1 : 0) ? 'gradins' : 'contrefort';
      if (!droit) avant = nom === 'gradins' ? 0 : 1;
      const miroir = hasard(mz * 0.77, cote * 1.3) < 0.5, tourne = (cote > 0) !== miroir, loin = iwato ? mx < -99 : mz > 94 || mz < -142;
      const poserPan = ({ sommets, index, creux, ton }, m, rebords) => {
        if (a.muet && !rebords) return; // (rebords : où pousse la végétation, que tous les ouvriers demandent)
        const n = sommets.length / 3, W = new Float32Array(3 * n), V = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const x = sommets[3 * i] / 0.72, y = sommets[3 * i + 1], v = 0.2 - 10 * sommets[3 * i + 2];
          const [fx, fz, ox, oz, bord] = en(d0 - 0.22 + (miroir ? 1 - x : x) * LONG), h0 = iwato ? bord - (2 - y) * (droit ? 9 : 6) : BAS + (y / 2) * (bord - BAS), w = h0 < LIBRE ? Math.max(v, -0.04) : v;
          const px = fx + ox * w, pz = fz + oz * w;
          let h = h0;
          for (const q of [-0.3, 0, 0.3]) { const c = couper(px, pz + q); if (c !== null) h = Math.min(h, c - 0.012 * (k % 3)); }
          W[3 * i] = px; W[3 * i + 1] = h; W[3 * i + 2] = pz; V[i] = v;
        }
        for (let t = 0; t < index.length; t += 3) {
          const I = [index[t], index[t + (tourne ? 2 : 1)], index[t + (tourne ? 1 : 2)]];
          // (le dos du pan, dans la roche, et son dessous, sous le lit : personne ne les voit)
          if (I.every((i) => V[i] > 2.6) || I.every((i) => sommets[3 * i + 1] < 0.06) || (iwato && I.every((i) => W[3 * i + 1] < NIV_I - 1.3)) || (mur && I.every((i) => W[3 * i + 1] < NIV - 1.2))) continue;
          // (la falaise derrière le mur de l'escalier, sous les marches : cachée elle aussi)
          if (MUR && !iwato && !mur && cote < 0 && I.every((i) => W[3 * i + 2] > ESCALIER.z0 - 1.6 && W[3 * i + 2] < ESCALIER.z1 - 0.6 && W[3 * i + 1] < MUR.haut(W[3 * i + 2]) - 0.9)) continue;
          const [a, b, c] = I.map((i) => [W[3 * i], W[3 * i + 1], W[3 * i + 2]]);
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
          if (l < 1e-5) continue;
          const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3, g = ton[I[0]] / 255, pousse = bruitDoux(x * 0.8 + 3, z * 0.8 + y * 0.3, 2.4);
          // (sa couleur : la pierre de chaque colonne ; mouillée et verte d'algues au ras de l'eau ; la mousse sur les rebords et les cassures, et par plaques, plus nombreuses vers le haut)
          let teinte = g < 0.3 ? P.basalteFonce : g < 0.72 ? P.basalte : P.basalteClair;
          if (y < EAU + (iwato ? 0.35 : 0.7)) teinte = pousse > 0.62 ? P.mousseRocheFonce : P.basalteMouille;
          else if (ny / l > 0.42) teinte = pousse > 0.22 ? P.mousseRoche : P.mousseRocheFonce;
          else if (pousse > 0.95 - 0.2 * lisse(EAU + 4, -1, y) && bruitDoux(x * 1.7 + 30, z * 1.7 + y * 0.5, 1.4) > 0.55) teinte = P.mousseRoche;
          for (const p of [a, b, c]) m.pos.push(...p);
          m.couleurs.push(teinte);
          for (const i of I) m.ombres.push(0.4 + 0.6 * Math.min(1, creux[i] / 190));
          if (rebords && ny / l > 0.7 && l > 0.5 && y > EAU + 2 && V[I[0]] < 1.6) { const [, , ox, oz] = en(d0 + PAS / 2); rebordsDans.push([x, y, z, ox, oz, l / 2]); }
        }
      };
      const cle = iwato ? `I,${Math.floor(mx / 24)}` : `${cote},${Math.floor(mz / 24)}`;
      if (!ORGUES_POSES.has(cle)) ORGUES_POSES.set(cle, { a: atelier(), morceaux: [0, 1, 2].map(() => ({ pos: [], couleurs: [], ombres: [] })) });
      const { a, morceaux: [pres, deLoin, toujours] } = ORGUES_POSES.get(cle);
      if (loin) poserPan(ORGUES[`loin_${nom}`], toujours);
      else { poserPan(ORGUES[nom], pres, true); poserPan(ORGUES[`loin_${nom}`], deLoin); }
    }
  }
  const ORGUES_POSES = new Map();
  if (DX && ORGUES) {
    orgues(-1, 122, -164, couperOuest);
    orgues(1, 122, -164, sousPont);
    pansDeRoche(MUR.ligne.map(([x, z, ox, oz]) => [x - 0.07 * ox, z - 0.07 * oz, ox, oz]), -1, { mur: true, rebordsDans: REBORDS_MUR, couper: MUR.coupe, bordDe: () => 0 });
    // (la falaise de l'Iwato, entre les deux grottes et de part et d'autre)
    const troncons = [[]];
    for (const q of faceIwato()) { if (grotteEn(q[0])) { if (troncons.at(-1).length) troncons.push([]); } else troncons.at(-1).push(q); }
    for (const q of troncons) if (q.length > 1) pansDeRoche(q, -1, { iwato: true, bordDe: bordIwato });
    for (const { a, morceaux } of ORGUES_POSES.values()) {
      morceaux.forEach((m, k) => {
        if (!m.pos.length) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
        a.niveau([3, 4, 0][k], () => a.piece(g, P.basalte, { couleurs: m.couleurs, ombres: m.ombres, nuance: 0 }));
      });
      poser(a.fin(0, peinture), 0, 0, { y: 0 });
    }
  }
  else {
    paroi(-1, 122, -164, couperOuest);
    paroi(1, 122, -164, sousPont);
  }
  // la falaise au nord de la rivière Iwato (sans colonnes là où s'ouvrent les deux grottes), du ravin du sud, où elle
  // commence, par le virage de l'ouest, jusqu'au bord de la gorge : le long de l'axe (ses normales lissées). Dans le ravin et le
  // virage, des morceaux le long de z (morceau 3), un seul rang derrière dans le ravin (on ne le voit que de loin)
  if (!(DX && ORGUES)) {
    paroiLigne(faceIwato(), 2, {
      bas: NIV_I - 1.3,
      sauter: grotteEn,
      rangs: (fx, fz) => (fx < -100 && fz > -116 ? [1] : [1, 2]),
      morceau: (fx) => (fx < -96 ? 3 : 2),
      bordDe: bordIwato,
    });
  }
  for (const [k, m] of MORCEAUX_PAROI) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
    const a = atelier().piece(g, P.basalte, { couleurs: m.couleurs, nuance: 0.07 });
    // (loin du parcours, au sud et au nord, pas de trait d'encre : un pixel à cette distance)
    const zk = Number(k.split(',')[1]) * 24;
    poser(a.fin(0, peinture), 0, 0, { y: 0, trait: zk > -150 && zk < 84 });
  }

  // ---------------------------------------------------------------- Le lit de la rivière : des rochers
  {
    const a = atelier();
    // (les rochers près des parois, et ceux du pied de la cascade ; les barques les contournent : barque.rochers)
    // (des blocs de basalte arrondis par l'eau : le dessus moussu, mouillés au ras de l'eau ; leur pied plonge jusqu'au lit,
    // qu'on devine sous l'eau ; le petit du pied de la cascade, contre la paroi : la barque passe dessous)
    const bloc = (x, y, z, r, sy) => a.piece(new THREE.IcosahedronGeometry(r, 1), P.basalte, {
      x, y, z, sy, ry: hasard(x, z) * 6, nuance: 0.08,
      deformer: (px, py, pz) => { const k = 0.8 + 0.32 * hasard(px * 7 + x + py * 3.3, pz * 7 + z - py * 2.1); return [px * k, py * k, pz * k]; },
      teinte: (px, py, pz) => (py > y + r * sy * 0.42 ? (hasard(px * 3.1, pz * 2.7) < 0.55 ? P.mousseRoche : P.mousseRocheFonce) : py > NIV + 0.1 ? P.basalte : P.basalteMouille),
    });
    for (const [x, z, r] of [[-8.0, 6.6, 0.95], [-7.6, 13.7, 1.15], [-8.5, 8.5, 0.5], [7.4, 18, 0.8], [8.1, 30, 0.6], [-6.6, -8, 0.7], [5.6, -12, 0.9], [-4.0, -25, 0.6], [3.4, -31, 0.7], [-2.2, -39.5, 0.9], [1.6, -40.5, 0.8]]) {
      bloc(x, NIV - 0.2, z, r, 0.62);
      bloc(x + 0.1, NIV - 1.4, z - 0.1, r * 1.3, 0.85);
      ROCHERS.push([x, z, r + 0.25]);
    }
    // au nord du « saut de la lance », des rapides : des blocs serrés dans l'eau blanche
    for (let k = 0; k < 14; k++) {
      const z = -44 - k * 0.9, g = surGorge(0, z), x = g.cx + (hasard(k, 3.3) - 0.5) * 2 * (g.w - 0.6);
      a.rocher(x, NIV - 0.25, z, 0.35 + 0.35 * hasard(k, 1.7), P.basalteFonce, { sy: 0.6 });
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- L'escalier des barques et le ponton
  /**
   * (doux) Le parement du mur de l'escalier : des pierres à plusieurs côtés, ajustées, sans deux pareilles (des cellules de Voronoï), bombées, leurs joints en creux : une seule peau, que la pente des marches
   * coupe net ; puis les pierres de la couronne et leur mousse.
   */
  function parement(a) {
    const { long, en, haut, coupe, pente, sPalier } = MUR, PL = 0.8, PH = 0.5, sZ = (s) => ESCALIER.z1 - s;
    const graineDe = (i, j) => [(i + (j & 1 ? 0.5 : 0) + 0.5 * (hasard(i * 1.3, j * 2.1) - 0.5)) * PL, NIV - 1.6 + (j + 0.55 * (hasard(j * 1.7, i * 2.9) - 0.5)) * PH];
    // (la part du polygone où ps·s + py·y ≤ c)
    const absente = (i, j) => hasard(i * 2.7 + 4, j * 3.3) < 0.24, couperPar = (poly, ps, py, c) => {
      const R = [];
      for (let i = 0; i < poly.length; i++) {
        const A = poly[i], B = poly[(i + 1) % poly.length], da = ps * A[0] + py * A[1] - c, db = ps * B[0] + py * B[1] - c;
        if (da <= 0) R.push(A);
        if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); R.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
      }
      return R;
    };
    const pres = { pos: [], couleurs: [], ombres: [] }, deLoin = { pos: [], couleurs: [], ombres: [] };
    // (sous le haut des orgues, il recule de 40 cm : elles passent devant, sans que les deux se mêlent)
    const point = (s, y, d) => { const [x, z, nx, nz] = en(s), c = coupe(x, z), q = d - 0.4 * lisse(c + 0.12, c - 0.2, y) - 0.04 * lisse(NIV + 4, NIV + 2.5, y); return [x + nx * q, y, z + nz * q]; };
    const poserPierre = (poly, i, j) => {
      if (poly.length < 3) return;
      const n = poly.length, cs = poly.reduce((t, p) => t + p[0], 0) / n, cy = poly.reduce((t, p) => t + p[1], 0) / n, h1 = hasard(i * 3.3 + 1, j * 1.9), sort = 0.05 * h1, [, , nx, nz] = en(cs), N = [nx, 0, nz];
      const teinte = cy < NIV + 0.7 ? P.basalteMouille : ['#8b8475', '#7b7568', '#989080', '#847c6e', '#706a5f'][Math.floor(h1 * 5)], pousse = bruitDoux(cs * 0.9 + 7, cy * 0.9, 2.1), verte = pousse > 0.38 || cy > haut(sZ(cs)) - 0.7;
      const dedans = poly.map(([s, y]) => { const l = Math.hypot(s - cs, y - cy) || 1, k = Math.max(0.55, 1 - 0.055 / l); return [cs + (s - cs) * k, cy + (y - cy) * k]; });
      const C0 = point(cs, cy, 0.02 + sort + 0.03 * hasard(j, i)), J = poly.map(([s, y]) => point(s, y, -0.075)), D = dedans.map(([s, y]) => point(s, y, sort));
      for (let k = 0; k < n; k++) {
        const m = (k + 1) % n, versLeHaut = (poly[k][1] + poly[m][1]) / 2 - cy > 0.1, mousse = versLeHaut && verte ? (h1 > 0.5 ? P.mousseRoche : P.mousseRocheFonce) : null;
        triangle(pres.pos, J[k], J[m], D[m], N); triangle(pres.pos, J[k], D[m], D[k], N); triangle(pres.pos, D[k], D[m], C0, N);
        pres.couleurs.push(mousse ?? teinte, mousse ?? teinte, mousse && pousse > 0.6 ? mousse : teinte);
        // (triangle() peut retourner l'ordre des points : une ombre par triangle, sombre au joint)
        pres.ombres.push(0.55, 0.55, 0.75, 0.55, 0.75, 0.75, 0.97, 0.97, 1);
        triangle(deLoin.pos, J[k], J[m], C0, N);
        deLoin.couleurs.push(mousse ?? teinte); deLoin.ombres.push(0.7, 0.7, 1);
      }
    };
    for (let j = 0; j < 36; j++) for (let i = -1; i * PL < long + 1; i++) {
      if (absente(i, j)) continue; // (une sur quatre manque : ses voisines grandissent)
      const [gs, gy] = graineDe(i, j), z = sZ(gs), [x, zr] = en(Math.min(long, Math.max(0, gs)));
      if (gy > haut(z) + 0.6 || gy < Math.min(coupe(x, zr), coupe(x, zr - 0.6), coupe(x, zr + 0.6), z > 19 && z < 28 ? -6.4 : 9) - 0.9) continue;
      let poly = [[gs - 2, gy - 1.6], [gs + 2, gy - 1.6], [gs + 2, gy + 1.6], [gs - 2, gy + 1.6]];
      for (let dj = -4; dj <= 4; dj++) for (let di = -3; di <= 3; di++) {
        if ((!di && !dj) || absente(i + di, j + dj)) continue;
        const [vs, vy] = graineDe(i + di, j + dj), es = vs - gs, ey = vy - gy;
        poly = couperPar(poly, es, ey, (vs * vs + vy * vy - gs * gs - gy * gy) / 2);
      }
      poly = couperPar(couperPar(couperPar(poly, 0, -1, -(NIV - 1.3)), -1, 0, 0), 1, 0, long);
      // (sous les marches, puis sous le palier)
      const sous = couperPar(couperPar(poly, 1, 0, sPalier), pente, 1, haut(ESCALIER.z0) - pente * 0 + pente * sPalier - 0.05), palier = couperPar(couperPar(poly, -1, 0, -sPalier), 0, 1, -0.29);
      poserPierre(sous, i, j); poserPierre(palier, i, j);
    }
    for (const [n, m] of [[3, pres], [4, deLoin]]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
      a.niveau(n, () => a.piece(g, P.pierre, { couleurs: m.couleurs, ombres: m.ombres, nuance: 0.03 }));
    }
    // la couronne : de grosses pierres couchées le long des marches, leur dessus là où était le chaperon, et des coussins de mousse
    const t = -Math.atan(pente), mousse = [];
    for (let z = ESCALIER.z0 + 0.05, i = 0; z < ESCALIER.z1 - 0.1; i++) {
      const lg = Math.min(ESCALIER.z1 - z, 0.75 + 0.6 * hasard(i * 2.7, 4.4)), zm = z + lg / 2, [x] = en(ESCALIER.z1 - zm), ep = 0.24 + 0.05 * hasard(i, 7);
      // (en bas, à hauteur de barque, plus minces du côté de l'eau : elles entraient d'un centimètre là où l'on rame)
      const mince = haut(zm) < NIV + 3.4 ? 0.07 : 0;
      a.boite(0.25 + 0.02 * hasard(i, 2) - mince, ep, lg / Math.cos(t) - 0.014, i % 3 === 1 ? P.pierreFonce : P.pierre, { x: x - 0.025 + 0.015 * hasard(3, i) + mince * 0.1, y: haut(zm) - (ep / 2) / Math.cos(t), z: zm, rx: t });
      z += lg;
    }
    for (let k = 0; k <= 90; k++) { const z = ESCALIER.z0 + 0.1 + (k / 90) * (ESCALIER.z1 - ESCALIER.z0 - 0.2), [x] = en(ESCALIER.z1 - z), w = 0.1 * lisse(0.38, 0.62, bruitDoux(z * 1.1, 5, 1.8)); mousse.push([x - (haut(z) < NIV + 3.4 ? 0.06 : 0.02), haut(z) - 0.012, z, w]); }
    coussin(a, mousse, 1, 0, 0.032);
  }
  {
    const a = atelier(), yBas = PONTON.y, n = ESCALIER.n, L = ESCALIER.z1 - ESCALIER.z0, giron = L / n, monte = (0 - yBas) / n;
    const ligne = [], rampe = [];
    for (let i = 0; i < n; i++) {
      const z = ESCALIER.z0 + (i + 0.5) * giron, [px] = piedParoi(-1, z), yT = -monte * (i + 1) + monte * 0.0;
      const yHaut = -monte * i;
      // la marche : une dalle de pierre (son dessus au niveau du chemin en son milieu) ; une sur deux un rien plus large et
      // décalée de 6 mm vers la paroi (leurs faces de côté, des deux côtés, ne se superposent pas)
      // (2026-10-26, « l'escalier n'est pas fermé derrière » : la marche entre de 35 cm dans la falaise ; elle s'arrêtait à
      // son pied, et l'on voyait entre elle et les colonnes, plus en retrait, le vide sous l'escalier)
      const w = ESCALIER.l + 0.35 + (i % 2 ? 0.012 : 0), xm = px + 0.02 - 0.35 - (i % 2 ? 0.006 : 0);
      a.boite(w, 0.34, giron + 0.03, i % 3 ? P.pierre : P.pierreFonce, { x: xm + w / 2, y: yHaut - monte * 0.5 - 0.17 + monte * 0.5, z });
      // (le chemin au ras du dessus de la marche, en son milieu : il passait une demi-hauteur de marche plus bas, et les pieds
      // entraient de 9 cm dans chaque marche ; 2026-10-26)
      ligne.push([px + 0.95, z, yHaut]);
      rampe.push([px + ESCALIER.l + 0.06, z, yHaut]);
      void yT;
    }
    // le chemin (au milieu de chaque marche : monde.chemin), le palier du haut (sur les colonnes), le ponton
    monde.chemin([[piedParoi(-1, ESCALIER.z0 - 2.3)[0] + 0.95, ESCALIER.z0 - 2.3, 0.07], [ligne[0][0], ESCALIER.z0, 0.07], ...ligne, [ligne[n - 1][0], ESCALIER.z1 + 0.2, yBas]], 0.82, { sol: 'pierre' });
    // le mur extérieur de l'escalier : de la pierre du fond du lit jusqu'au-dessus des marches, en pente, et sa main courante.
    // (2026-10-26, « l'escalier n'est pas fermé derrière… on voit l'intérieur de l'escalier » : un seul pan, une teinte
    // par marche (des bandes verticales, comme des planches), qui finissait en l'air au nord : sous le palier et derrière
    // le bout du mur, on voyait le vide sous les marches jusqu'à l'eau. Maintenant un mur appareillé — des pierres de
    // 1,2 m sur 50 cm, en assises décalées, des joints, le bas mouillé —, prolongé sous le palier, et le corps de
    // l'escalier fermé au nord, sous le palier, et au sud, au ras du ponton)
    {
      const pos = [], couleurs = [], zN = ESCALIER.z0 - 2.4, yPalier = -0.28, xMur = (z) => piedParoi(-1, z)[0] + ESCALIER.l + 0.04;
      // (le pan, par morceaux le long de z ; sous le palier, droit, sous son bord est : X_PALIER)
      const morceaux = [{ a: [X_PALIER - 0.05, zN], b: [xMur(ESCALIER.z0), ESCALIER.z0], h0: yPalier, h1: yPalier }];
      for (let i = 0; i < n; i++) { const z0 = ESCALIER.z0 + i * giron, z1 = z0 + giron; morceaux.push({ a: [xMur(z0), z0], b: [xMur(z1), z1], h0: -monte * i + 0.12, h1: -monte * (i + 1) + 0.12 }); }
      if (MUR) parement(a); else {
      appareil(pos, couleurs, morceaux.map((m) => ({ ...m, bas: FOND - 0.5 })), [1, 0, 0]);
      // le chaperon : une bande de dessus, 18 cm, le long des marches
      for (let i = 0; i < n; i++) {
        const z0 = ESCALIER.z0 + i * giron, z1 = z0 + giron, x0 = xMur(z0), x1 = xMur(z1), h0 = -monte * i + 0.12, h1 = -monte * (i + 1) + 0.12;
        triangle(pos, [x0 - 0.18, h0, z0], [x0, h0, z0], [x1, h1, z1], [0, 1, 0]);
        triangle(pos, [x0 - 0.18, h0, z0], [x1, h1, z1], [x1 - 0.18, h1, z1], [0, 1, 0]);
        couleurs.push(P.pierreFonce, P.pierreFonce);
      }
      }
      // le bout nord, sous le palier (du fond du lit au-dessous du palier, de la falaise au mur), et le bout sud, sous la
      // dernière marche (au ras du ponton)
      const pN = piedParoi(-1, zN)[0], zS = ESCALIER.z1, pS = piedParoi(-1, zS)[0];
      if (!MUR) appareil(pos, couleurs, [{ a: [pN - 0.6, zN], b: [X_PALIER - 0.05, zN], bas: FOND - 0.5, h0: yPalier, h1: yPalier }], [0, 0, -1]);
      appareil(pos, couleurs, [{ a: [pS - 0.6, zS], b: [xMur(zS), zS], bas: FOND - 0.5, h0: yBas - 0.36, h1: yBas - 0.36 }], [0, 0, 1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      a.piece(g, P.pierre, { couleurs, nuance: 0.04 });
    }
    // la main courante : des poteaux de bois tous les 1,5 m, une barre ; la nuit, de petites lampes
    for (let i = 0; i < rampe.length; i += 5) {
      const [x, z, y] = rampe[i];
      a.boite(0.08, 0.95, 0.08, P.boisFonce, { x: x - 0.09, y: y + 0.12 + 0.47, z });
    }
    for (let i = 0; i + 5 < rampe.length; i += 5) {
      const [x0, z0, y0] = rampe[i], [x1, z1, y1] = rampe[i + 5];
      a.fut([x0 - 0.09, y0 + 1.02, z0], [x1 - 0.09, y1 + 1.02, z1], 0.035, 0.035, P.bois, 6);
      monde.mur(x0 - 0.09, z0, x1 - 0.09, z1, 0.14);
    }
    // le palier du haut : une grande dalle posée sur les colonnes, entre la place et la première marche
    {
      const [p0] = piedParoi(-1, ESCALIER.z0 - 2.3), [p1] = piedParoi(-1, ESCALIER.z0);
      // (son dessus 7 cm au-dessus de la place : à 2 cm, sous le sol dessiné, 3 cm plus haut que le terrain, il scintillait ;
      // son bord est déborde de 5 cm le mur de l'escalier, prolongé dessous)
      const xO = (p0 + p1) / 2 - 2.9;
      a.boite(X_PALIER - xO, 0.35, 2.5, P.pierre, { x: (xO + X_PALIER) / 2, y: -0.105, z: ESCALIER.z0 - 1.15 });
      monde.surface((p0 + p1) / 2 - 2.9, Math.max(p0, p1) + ESCALIER.l - 0.1, ESCALIER.z0 - 2.4, ESCALIER.z0 + 0.05, 0.07, { sol: 'pierre' });
      monde.mur(p1 + ESCALIER.l + 0.02, ESCALIER.z0 - 2.4, p1 + ESCALIER.l + 0.02, ESCALIER.z0 + 0.1, 0.12);
      monde.mur(p0 - 0.4, ESCALIER.z0 - 2.4, p0 + ESCALIER.l + 0.02, ESCALIER.z0 - 2.4, 0.12);
    }
    // le ponton : un plancher de bois sur des pieux, la cabane du loueur de barques, des bouées, une corde
    {
      const [p0] = piedParoi(-1, PONTON.z0), [p1] = piedParoi(-1, PONTON.z1), px = Math.max(p0, p1);
      const x0 = Math.min(p0, p1) - 0.2, x1 = px + PONTON.l, zc = (PONTON.z0 + PONTON.z1) / 2;
      a.boite(x1 - x0, 0.14, PONTON.z1 - PONTON.z0, P.bois, { x: (x0 + x1) / 2, y: PONTON.y - 0.07, z: zc });
      // (les pieux dépassent du plancher d'un mètre : on s'y arrête, le corps à côté)
      for (let z = PONTON.z0 + 0.6; z < PONTON.z1; z += 2.2) { a.cylindre(0.1, 0.1, 2.3, 7, P.boisFonce, { x: x1 - 0.12, y: PONTON.y - 1.1, z }); monde.cercle(x1 - 0.12, z, 0.36); }
      // les planches : des lignes plus sombres
      for (let z = PONTON.z0 + 0.3; z < PONTON.z1 - 0.1; z += 0.3) a.boite(x1 - x0 - 0.04, 0.012, 0.025, P.boisFonce, { x: (x0 + x1) / 2, y: PONTON.y + 0.005, z, trait: false });
      monde.surface(x0, x1, PONTON.z0, PONTON.z1, PONTON.y, { sol: 'bois' });
      // le bord du ponton : une corde entre de petits poteaux, sauf là où l'on monte dans la barque
      for (const [za, zb] of [[PONTON.z0 + 4.4, PONTON.z1 - 0.2]]) {
        for (let z = za; z <= zb + 0.01; z += 1.6) a.boite(0.07, 0.75, 0.07, P.boisFonce, { x: x1 - 0.06, y: PONTON.y + 0.37, z });
        a.baton([x1 - 0.06, PONTON.y + 0.68, za], [x1 - 0.06, PONTON.y + 0.68, zb], 0.018, '#d8c08a', 4);
        monde.mur(x1 - 0.05, za, x1 - 0.05, zb, 0.3);
      }
      monde.mur(x1 - 0.05, PONTON.z0, x1 - 0.05, PONTON.z0 + 0.4, 0.12);
      monde.mur(x0, PONTON.z1 - 0.05, x1, PONTON.z1 - 0.05, 0.12);
      // la cabane du loueur, contre la paroi, au bout sud du ponton (refaite le 2026-10-25) : des planches sur un cadre de
      // poteaux, le guichet ouvert vers le ponton (son comptoir, sa vitre coulissante à moitié ouverte, le dedans sombre),
      // l'enseigne 貸しボート, le tableau des prix, les gilets orange pendus sur le côté, deux rames appuyées, le toit
      const cx = x0 + 1.0, cz = PONTON.z1 - 1.1, yp = PONTON.y, Rk = repere(cx, cz, PI / 2);
      a.boite(1.84, 0.12, 2.04, P.boisFonce, Rk(0, yp + 0.06, 0));
      a.boite(1.8, 2.1, 0.08, P.bois, Rk(0, yp + 1.12, -0.96)).boite(0.08, 2.1, 1.84, P.bois, Rk(-0.86, yp + 1.12, 0)).boite(0.08, 2.1, 1.84, P.bois, Rk(0.86, yp + 1.12, 0));
      a.boite(1.8, 0.9, 0.08, P.bois, Rk(0, yp + 0.57, 0.96)).boite(1.8, 0.42, 0.08, P.bois, Rk(0, yp + 1.96, 0.96));
      for (const [lx, lz] of [[-0.88, 0.98], [0.88, 0.98], [-0.88, -0.98], [0.88, -0.98]]) a.boite(0.1, 2.25, 0.1, P.boisFonce, Rk(lx, yp + 1.12, lz));
      a.boite(1.72, 0.66, 0.04, '#2e2a26', Rk(0, yp + 1.37, 0.88, { trait: false }))
        .boite(0.84, 0.62, 0.02, '#cfe6ee', Rk(-0.4, yp + 1.37, 0.95, { trait: false })).boite(0.88, 0.04, 0.04, P.boisFonce, Rk(-0.4, yp + 1.7, 0.96))
        .boite(1.9, 0.05, 0.42, P.bois2, Rk(0, yp + 1.04, 1.12));
      a.toitJapon(2.5, 2.7, 0.55, 0.12, { ...Rk(0, yp + 2.18, 0), releve: 0.06, chevrons: { l: 0.93, p: 1.02 } });
      ecrire(Rk(0, yp, 1.0), { texte: '貸しボート', sous: 'BOAT', fond: '#2f6fb0', encre: '#ffffff', x: 0, y: 1.96, z: 0.01, l: 1.3, h: 0.38 });
      ecrire(Rk(0.9, yp, 0.45, { ry: PI / 2 }), { texte: '30分 2000円', sous: '30 min', fond: '#f4ecd8', encre: '#2a2420', x: 0, y: 1.35, z: 0.01, l: 0.62, h: 0.34, cadre: true });
      for (let k = 0; k < 3; k++) a.boite(0.36, 0.48, 0.1, '#e8742e', Rk(-0.95, yp + 1.35 - (k % 2) * 0.05, -0.5 + k * 0.42, { trait: false })).boite(0.3, 0.06, 0.11, '#3a3a40', Rk(-0.95, yp + 1.33, -0.5 + k * 0.42, { trait: false }));
      for (const dz of [-0.62, -0.45]) { const A = Rk(0.96, 0, dz), B2 = Rk(1.06, 0, dz + 0.1); a.baton([A.x, yp + 0.05, A.z], [B2.x, yp + 2.0, B2.z], 0.025, P.bois, 5).boite(0.12, 0.4, 0.03, P.bois2, { x: A.x, y: yp + 0.25, z: A.z, ry: PI / 2 }); }
      // (la cabane, 1,84 × 2,04 m et son comptoir : un cercle de 1,25 m laissait le corps entrer dans ses coins ; 2026-10-26)
      monde.mur(Rk(0, 0, -0.2).x, Rk(0, 0, -0.2).z, Rk(0, 0, 0.45).x, Rk(0, 0, 0.45).z, 1.18);
      lumieres.push({ x: cx + 1.05, y: PONTON.y + 1.9, z: cz, halo: 0.35, sol: PONTON.y, r: 3.0, c: '#fff1d0' });
      // les bouées, accrochées à la cabane
      for (const dz of [-0.55, 0.55]) a.piece(new THREE.TorusGeometry(0.2, 0.06, 6, 14), dz < 0 ? '#e8452e' : '#f4efe6', { x: cx + 0.9, y: PONTON.y + 1.2, z: cz + dz, ry: PI / 2, teinte: (x, y, z) => (Math.floor(Math.atan2(y - PONTON.y - 1.2, z - cz - dz) * 2 / PI + 4) % 2 ? '#e8452e' : '#f4efe6') });
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- Les barques amarrées (un décor ; celle du joueur, et
  // celles des promeneurs qui rament, sont à part)
  // (refaites le 2026-10-26 : « il faudrait les refaire, il y a des surfaces un peu mal faites », « elles sont déjà
  // remplies d'eau », « elles rentrent dans le ponton », « le bout de bois n'est pas rattaché aux rames ». Avant : une
  // coque de seize tranches, pointue aux deux bouts, dont l'intérieur s'arrêtait à la bande turquoise sans plat-bord ; l'eau
  // de la gorge, plus haute que leur fond, se dessinait dedans ; la pelle des rames, penchée à l'envers, flottait à côté
  // du manche)
  /** La forme de la coque à u (de −1, le tableau arrière, à 1, la proue) : demi-largeur W au plat-bord, son haut H, le fond F. */
  const formeBarque = (u) => ({
    W: u < 0.1 ? 0.44 + 0.18 * (1 - ((u - 0.1) / 1.1) ** 2) : 0.62 * Math.max(0, 1 - ((u - 0.1) / 0.9) ** 2) ** 0.6,
    H: 0.36 + 0.1 * Math.max(0, u) ** 2 + 0.03 * Math.max(0, -u) ** 2,
    F: -0.15 + 0.3 * Math.max(0, (u - 0.4) / 0.6) ** 2 + 0.05 * Math.max(0, (-u - 0.5) / 0.5),
  });
  /**
   * Un couple de la coque (son côté x > 0), de la quille au plat-bord : le fond presque plat, le bouchain arrondi, le
   * flanc, le bas de la bande turquoise, le haut ; e : vers l'intérieur (la coque a 3 cm d'épaisseur, le fond plus).
   */
  const couple = (u, e = 0) => {
    const { W, H, F } = formeBarque(u), Wb = W * 0.6, x = (v) => Math.max(0, v - e);
    return [[0, F + e * 1.6], [x(Wb * 0.5 + e), F + 0.004 + e * 1.6], [x(Wb), F + 0.028 + e * 1.3], [x(Wb + 0.62 * (W - Wb)), F + 0.42 * (H - 0.11 - F)], [x(W - 0.014), H - 0.11], [x(W), H]];
  };
  /** La demi-largeur de l'intérieur de la coque à u, à la hauteur y (pour les bancs). */
  const largeurDedans = (u, y) => {
    const c = couple(u, 0.03);
    for (let j = 0; j + 1 < c.length; j++) if (y <= c[j + 1][1]) { const f = (y - c[j][1]) / (c[j + 1][1] - c[j][1]); return c[j][0] + (c[j + 1][0] - c[j][0]) * Math.max(0, Math.min(1, f)); }
    return c[c.length - 1][0];
  };
  const U_PONT = 0.75, U_TOLET = 0.05 / 1.5;
  /** Les tolets (où pivotent les rames) : [x, y, z] dans le repère de la barque. */
  // (le style doux : 27 cm plus près de la poupe, les poignées devant le rameur, qui les tient ; avant, il ramait à vide, 2026-12-22)
  const DOUX = !!ctx.perso?.doux, Z_TOLET = DOUX ? -0.22 : 0.05;
  const TOLET = [formeBarque(DOUX ? Z_TOLET / 1.5 : U_TOLET).W + 0.005, formeBarque(DOUX ? Z_TOLET / 1.5 : U_TOLET).H + 0.05, Z_TOLET];
  /** La poignée d'une rame (geoRame), du côté tribord ; et le jeu des rames : de combien elles balaient (l'angle au repos, l'amplitude). */
  const POIGNEE = [-0.968 * 0.42, 0.251 * 0.42], BALAYAGE = DOUX ? [0.06, 0.34] : null;
  /**
   * Une barque de location (dans le repère R d'un objet : R(lx, ly, lz, o) → la pose d'une pièce) : la coque dehors, blanche
   * avec la bande turquoise ; dedans, plus claire ; le plat-bord de bois qui les relie et en déborde ; le tableau arrière ;
   * le pont de proue et sa cloison ; le plancher à claire-voie ; trois bancs ; les deux tolets ; un anneau d'amarrage.
   */
  const barque = (a, R) => {
    const pos = [], couleurs = [], N = 24, BLANC = '#f6f4ee', BANDE = '#3aa6a0', DEDANS = '#ebe9e1', FOND_D = '#dedcd2';
    const us = Array.from({ length: N + 1 }, (_, i) => -1 + (2 * i) / N);
    const z = (u) => u * 1.5;
    // dehors : des deux côtés, du tableau à la proue (la coque se referme sur l'étrave)
    for (let i = 0; i < N; i++) {
      const A = couple(us[i]), B = couple(us[i + 1]);
      for (let j = 0; j + 1 < A.length; j++) {
        const dx = A[j + 1][0] - A[j][0], dy = A[j + 1][1] - A[j][1];
        for (const s of [-1, 1]) {
          const p = (Q, u) => [s * Q[0], Q[1], z(u)];
          const n = [s * dy, -dx, 0];
          triangle(pos, p(A[j], us[i]), p(B[j], us[i + 1]), p(B[j + 1], us[i + 1]), n);
          triangle(pos, p(A[j], us[i]), p(B[j + 1], us[i + 1]), p(A[j + 1], us[i]), n);
          const c = j === 4 ? BANDE : BLANC;
          couleurs.push(c, c);
        }
      }
    }
    // dedans : du tableau (3 cm devant) à la cloison du pont de proue
    const ud = Array.from({ length: 19 }, (_, i) => -1 + 0.02 + ((U_PONT + 1 - 0.02) * i) / 18);
    for (let i = 0; i + 1 < ud.length; i++) {
      const A = couple(ud[i], 0.03), B = couple(ud[i + 1], 0.03);
      for (let j = 0; j + 1 < A.length; j++) {
        const dx = A[j + 1][0] - A[j][0], dy = A[j + 1][1] - A[j][1];
        for (const s of [-1, 1]) {
          const p = (Q, u) => [s * Q[0], Q[1], z(u)];
          const n = [-s * dy, dx, 0];
          triangle(pos, p(A[j], ud[i]), p(B[j], ud[i + 1]), p(B[j + 1], ud[i + 1]), n);
          triangle(pos, p(A[j], ud[i]), p(B[j + 1], ud[i + 1]), p(A[j + 1], ud[i]), n);
          const c = j < 2 ? FOND_D : DEDANS;
          couleurs.push(c, c);
        }
      }
    }
    // le tableau arrière, dehors et dedans : des bandes d'un côté à l'autre (la bande turquoise en haut)
    for (const [u, e, n] of [[-1, 0, [0, 0, -1]], [ud[0], 0.03, [0, 0, 1]]]) {
      const c = couple(u, e);
      for (let j = 0; j + 1 < c.length; j++) {
        const [x0, y0] = c[j], [x1, y1] = c[j + 1];
        triangle(pos, [-x0, y0, z(u)], [x0, y0, z(u)], [x1, y1, z(u)], n);
        triangle(pos, [-x0, y0, z(u)], [x1, y1, z(u)], [-x1, y1, z(u)], n);
        const cc = e ? DEDANS : j === 4 ? BANDE : BLANC;
        couleurs.push(cc, cc);
      }
    }
    // la cloison sous le pont de proue (tournée vers l'arrière), jusqu'au pont
    {
      const c = couple(U_PONT, 0.03), yP = formeBarque(U_PONT).H + 0.01;
      for (let j = 0; j + 1 < c.length; j++) {
        const [x0, y0] = c[j], [x1, y1] = c[j + 1], y1c = Math.min(y1, yP);
        triangle(pos, [-x0, y0, z(U_PONT)], [x0, y0, z(U_PONT)], [x1, y1c, z(U_PONT)], [0, 0, -1]);
        triangle(pos, [-x0, y0, z(U_PONT)], [x1, y1c, z(U_PONT)], [-x1, y1c, z(U_PONT)], [0, 0, -1]);
        couleurs.push(DEDANS, DEDANS);
      }
    }
    // le plat-bord : une latte de bois qui coiffe la coque et déborde dehors (un profil balayé le long du bord, des deux
    // côtés, du tableau jusqu'à 6 cm de l'étrave ; son dessus 5 mm plus bas que celui du chapeau du tableau)
    {
      const PROFIL = [[0, -0.035], [0.015, -0.035], [0.015, 0.02], [-0.045, 0.02], [-0.045, -0.02], [-0.03, -0.02]];
      const ub = Array.from({ length: N + 1 }, (_, i) => -1 + (1.96 * i) / N);
      for (let i = 0; i < N; i++) {
        const fa = formeBarque(ub[i]), fb = formeBarque(ub[i + 1]);
        for (let j = 0; j + 1 < PROFIL.length; j++) {
          const [ax, ay] = PROFIL[j], [bx, by] = PROFIL[j + 1], n2 = [by - ay, -(bx - ax)];
          for (const s of [-1, 1]) {
            const p = (f, u, q) => [s * (f.W + q[0]), f.H + q[1], z(u)];
            const n = [s * n2[0], n2[1], 0];
            triangle(pos, p(fa, ub[i], PROFIL[j]), p(fb, ub[i + 1], PROFIL[j]), p(fb, ub[i + 1], PROFIL[j + 1]), n);
            triangle(pos, p(fa, ub[i], PROFIL[j]), p(fb, ub[i + 1], PROFIL[j + 1]), p(fa, ub[i], PROFIL[j + 1]), n);
            couleurs.push(P.bois, P.bois);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    a.piece(g, BLANC, { ...R(0, 0, 0), couleurs, nuance: 0.025 });
    // le chapeau du tableau arrière, l'étrave (le bout de bois de la proue), le pont de proue, l'anneau d'amarrage
    const f0 = formeBarque(-1), fP = formeBarque(U_PONT), fE = formeBarque(0.96);
    a.boite(2 * f0.W + 0.04, 0.05, 0.07, P.bois, R(0, f0.H + 0.0, -1.5 + 0.02));
    a.boite(0.07, 0.12, 0.12, P.bois, R(0, fE.H + 0.0, 1.47));
    {
      // (le pont : sous le plat-bord jusqu'à son bout, puis jusqu'au bord de la coque ; les bouts du plat-bord fermés)
      const pp = [], cc = [], st = [[U_PONT, 0.03], [0.96, 0.03], [0.96, 0], [0.975, 0], [0.99, 0], [1, 0]];
      for (let k = 0; k + 1 < st.length; k++) {
        const [ua, ea] = st[k], [ub, eb] = st[k + 1], fa = formeBarque(ua), fb = formeBarque(ub);
        if (ub === ua) continue;
        const A =[Math.max(0, fa.W - ea), fa.H + 0.01, z(ua)], B = [Math.max(0, fb.W - eb), fb.H + 0.01, z(ub)];
        triangle(pp, [-A[0], A[1], A[2]], A, B, [0, 1, 0]);
        triangle(pp, [-A[0], A[1], A[2]], B, [-B[0], B[1], B[2]], [0, 1, 0]);
        cc.push(P.bois2, P.bois2);
      }
      const PR = [[0, -0.035], [0.015, -0.035], [0.015, 0.02], [-0.045, 0.02], [-0.045, -0.02], [-0.03, -0.02]], cx = -0.0125, cy = -0.008;
      for (const s of [-1, 1]) for (let j = 0; j < PR.length; j++) {
        const q = (v) => [s * (fE.W + v[0]), fE.H + v[1], z(0.96)];
        triangle(pp, q([cx, cy]), q(PR[j]), q(PR[(j + 1) % PR.length]), [0, 0, 1]);
        cc.push(P.bois);
      }
      const gp = new THREE.BufferGeometry();
      gp.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
      a.piece(gp, P.bois2, { ...R(0, 0, 0), couleurs: cc, trait: false });
    }
    a.piece(new THREE.TorusGeometry(0.03, 0.007, 4, 10), '#4a4a52', { ...R(0, fE.H + 0.02, 1.3, { rx: PI / 2, ordre: 'YXZ' }), trait: false });
    // les bancs (rentrés de 1 cm dans la coque), le plancher à claire-voie, les tolets
    for (const zb of [-1.0, 0.05, 0.85]) {
      const w = largeurDedans(zb / 1.5, 0.2);
      a.boite(2 * w + 0.02, 0.04, 0.24, P.bois, R(0, 0.2, zb));
    }
    for (const xs of [-0.18, 0, 0.18]) a.boite(0.11, 0.02, 1.25, P.bois2, R(xs, -0.09, -0.08));
    for (const s of [-1, 1]) {
      a.cylindre(0.012, 0.012, 0.07, 6, '#4a4a52', R(s * TOLET[0], TOLET[1] - 0.025, TOLET[2], { trait: false }));
      for (const dz of [-0.035, 0.035]) a.boite(0.012, 0.05, 0.01, '#4a4a52', R(s * TOLET[0], TOLET[1] + 0.02, TOLET[2] + dz, { trait: false }));
    }
    return a;
  };
  /**
   * Une rame, dans son repère : son pivot (le tolet) à l'origine, du côté s (−1 bâbord, 1 tribord) ; le manche sort du
   * tolet vers s et descend vers l'eau. La poignée (sombre), le manche, la garniture de cuir au tolet, la pelle dans le
   * prolongement du manche (5 cm dedans), plate, debout dans le plan du manche et de la verticale, le bout peint en
   * turquoise. Renvoie [géométrie, couleurs].
   */
  const geoRame = (s) => {
    const pos = [], couleurs = [], dx = s * 0.968, dy = -0.251, vx = -dy, vy = dx;
    // (un point à t mètres le long du manche, écarté de a selon z et de b selon v, perpendiculaire au manche)
    const pt = (t, a, b) => [dx * t + vx * b, dy * t + vy * b, a];
    const tube = (t0, t1, r, c, bout = false) => {
      const K = 8;
      for (let k = 0; k < K; k++) {
        const a0 = (k / K) * 2 * PI, a1 = ((k + 1) / K) * 2 * PI, am = (a0 + a1) / 2;
        const q = (t, a) => pt(t, Math.cos(a) * r, Math.sin(a) * r);
        const n = [vx * Math.sin(am), vy * Math.sin(am), Math.cos(am)];
        triangle(pos, q(t0, a0), q(t1, a0), q(t1, a1), n);
        triangle(pos, q(t0, a0), q(t1, a1), q(t0, a1), n);
        couleurs.push(c, c);
        if (bout) { triangle(pos, pt(t0, 0, 0), q(t0, a0), q(t0, a1), [-dx, -dy, 0]); couleurs.push(c); }
      }
    };
    tube(-0.5, -0.36, 0.03, P.boisFonce, true);
    tube(-0.37, 1.45, 0.026, P.bois);
    tube(-0.06, 0.08, 0.031, '#5a3a28');
    // la pelle : des stations le long, sa demi-largeur et sa demi-épaisseur
    const T = [0, 0.06, 0.16, 0.3, 0.44, 0.5, 0.54, 0.56], Wd = [0.022, 0.05, 0.074, 0.078, 0.078, 0.07, 0.048, 0];
    const t0 = 1.4, e = (k) => 0.016 - 0.008 * (T[k] / 0.56), coul = (k) => (T[k] >= 0.34 ? '#3aa6a0' : P.bois);
    for (let k = 0; k + 1 < T.length; k++) {
      const ta = t0 + T[k], tb = t0 + T[k + 1];
      for (const f of [-1, 1]) {
        // les deux faces
        triangle(pos, pt(ta, f * e(k), -Wd[k]), pt(tb, f * e(k + 1), -Wd[k + 1]), pt(tb, f * e(k + 1), Wd[k + 1]), [0, 0, f]);
        triangle(pos, pt(ta, f * e(k), -Wd[k]), pt(tb, f * e(k + 1), Wd[k + 1]), pt(ta, f * e(k), Wd[k]), [0, 0, f]);
        // les deux tranches
        triangle(pos, pt(ta, -e(k), f * Wd[k]), pt(tb, -e(k + 1), f * Wd[k + 1]), pt(tb, e(k + 1), f * Wd[k + 1]), [vx * f, vy * f, 0]);
        triangle(pos, pt(ta, -e(k), f * Wd[k]), pt(tb, e(k + 1), f * Wd[k + 1]), pt(ta, e(k), f * Wd[k]), [vx * f, vy * f, 0]);
        couleurs.push(coul(k), coul(k), coul(k), coul(k));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return [g, couleurs];
  };
  const rameDe = (a, s) => { const [g, couleurs] = geoRame(s); return a.piece(g, P.bois, { couleurs, nuance: 0.03 }); };
  /** Les rames rangées dans la barque (amarrée) : couchées sur les bancs, à plat, la pelle vers l'arrière (repère de la barque). */
  const RANGEE = (s) => ({ x: s * 0.2, y: 0.252, z: 0.6, rx: PI / 2, ry: s * PI / 2, rz: s * 0.2535 });
  /**
   * Ce qui empêche l'eau de la gorge de se dessiner dans la barque : un couvercle au ras du plat-bord qui n'écrit que la
   * profondeur, dessiné après tout ce qui est opaque (la coque, les gens, les rames) et avant l'eau, transparente.
   */
  const MASQUE_EAU = new THREE.MeshBasicMaterial({ colorWrite: false });
  const masqueBarque = () => {
    const pos = [];
    for (let i = 0; i < 24; i++) {
      const u0 = -1 + i / 12, u1 = -1 + (i + 1) / 12, a = formeBarque(u0), b = formeBarque(u1);
      const p = (f, u, s) => [s * Math.max(0, f.W - 0.02), f.H - 0.012, u * 1.5];
      triangle(pos, p(a, u0, -1), p(a, u0, 1), p(b, u1, 1), [0, 1, 0]);
      triangle(pos, p(a, u0, -1), p(b, u1, 1), p(b, u1, -1), [0, 1, 0]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, MASQUE_EAU);
    m.renderOrder = 5;
    return m;
  };
  // les barques amarrées le long du ponton, à 10 cm de son bord ; leurs rames rangées ; leurs couvercles
  const masquesAmarrees = new THREE.Group();
  {
    const a = atelier();
    for (const z of [50.2, 53.5, 56.6]) {
      const cap = PI + (hasard(z, 1) - 0.5) * 0.06, R = repere(X_AMARRE, z, cap), y = NIV - 0.02;
      const Ry = (lx, ly, lz, o = {}) => ({ ...R(lx, y + ly, lz, o) });
      barque(a, Ry);
      for (const s of [-1, 1]) {
        const q = RANGEE(s), [g, couleurs] = geoRame(s);
        a.piece(g, P.bois, { ...Ry(q.x, q.y, q.z), rx: q.rx, ry: cap + q.ry, rz: q.rz, ordre: 'YXZ', couleurs, nuance: 0.03 });
      }
      const m = masqueBarque();
      m.position.set(X_AMARRE, y, z);
      m.rotation.y = cap;
      masquesAmarrees.add(m);
    }
    // des pare-chocs (de vieux pneus blancs) pendus au bord du ponton, entre lui et les barques
    for (const z of [46.0, 47.4, 49.6, 50.9, 52.9, 54.2, 56.0, 57.2]) a.piece(new THREE.TorusGeometry(0.13, 0.055, 6, 12), '#e9e6de', { x: BORD_PONTON + 0.04, y: PONTON.y - 0.17, z, ry: PI / 2 });
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }
  animes.push({ objet: masquesAmarrees, maj: () => [] });

  // ---------------------------------------------------------------- Les deux ponts de pierre
  /**
   * Un pont de pierre en arc à travers la gorge, en z, d'une rive à l'autre : le tablier (un peu en pente, de la place à la
   * promenade), ses parapets, et dessous la voûte de pierre qui s'appuie sur les parois, les tympans pleins. haut : la
   * flèche de la voûte sous le tablier.
   */
  /**
   * (doux) Un coussin de mousse le long d'une ligne : points [x, y, z, demi-largeur], en travers selon (ax, az) ; bombé de e, ses bords posés sur la pierre.
   */
  function coussin(a, points, ax, az, e = 0.045) {
    const pos = [], couleurs = [], T = [[-1, -0.02], [-0.62, 0.8], [0.1, 1.1], [0.7, 0.75], [1, -0.02]];
    for (let i = 0; i < points.length - 1; i++) {
      if (points[i][3] + points[i + 1][3] < 0.01) continue; // (la pierre nue)
      for (let k = 0; k < T.length - 1; k++) {
        const P4 = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([u, v]) => { const [x, y, z, w] = points[u], [t, h] = T[v]; return [x + ax * w * t, y + e * h * Math.min(1, w * 9), z + az * w * t]; });
        triangle(pos, P4[0], P4[1], P4[2], [0, 1, 0]);
        triangle(pos, P4[0], P4[2], P4[3], [0, 1, 0]);
        const c = bruitDoux(P4[0][0] * 1.7, P4[0][2] * 1.7 + k, 1.3) > 0.5 ? P.mousseRoche : P.mousseRocheFonce;
        couleurs.push(c, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    a.piece(g, P.mousseRoche, { couleurs, nuance: 0 });
  }
  function pontPierre(Pt, { haut = 6.5 } = {}) {
    const a = atelier(), { g, x0, x1, y0, y1, yA } = tablier(Pt), l = Pt.l;
    // le tablier : une dalle épaisse en pente, couverte de dalles ; les parapets
    const n = 12, pos = [], couleurs = [];
    // (doux : trois files de dalles de longueurs inégales, leurs joints au fond d'un creux de 2 cm)
    if (DX) {
      for (let j = 0; j < 3; j++) {
        const za = Pt.z - l / 2 + 0.3 + (j * (l - 0.6)) / 3 + 0.02, zb = Pt.z - l / 2 + 0.3 + ((j + 1) * (l - 0.6)) / 3 - 0.02;
        for (let x = x0 - 0.4 * j, i = 0; x < x1; i++) {
          const long = 0.8 + 0.7 * hasard(i * 1.7 + j, Pt.z + j), xa = Math.max(x0, x + 0.02), xb = Math.min(x1, x + long - 0.02);
          x += long;
          if (xb - xa < 0.05) continue;
          triangle(pos, [xa, yA(xa), za], [xb, yA(xb), za], [xb, yA(xb), zb], [0, 1, 0]);
          triangle(pos, [xa, yA(xa), za], [xb, yA(xb), zb], [xa, yA(xa), zb], [0, 1, 0]);
          const c = TONS_PIERRE[Math.floor(hasard(i * 3.1, j + Pt.z) * 4)];
          couleurs.push(c, c);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const xa = x0 + ((x1 - x0) * i) / n, xb = x0 + ((x1 - x0) * (i + 1)) / n, ya = yA(xa) - (DX ? 0.02 : 0), yb = yA(xb) - (DX ? 0.02 : 0);
      const c = DX ? '#8f8778' : i % 2 ? '#c9c2b2' : '#bfb8a8';
      triangle(pos, [xa, ya, Pt.z - l / 2], [xb, yb, Pt.z - l / 2], [xb, yb, Pt.z + l / 2], [0, 1, 0]);
      triangle(pos, [xa, ya, Pt.z - l / 2], [xb, yb, Pt.z + l / 2], [xa, ya, Pt.z + l / 2], [0, 1, 0]);
      couleurs.push(c, c);
    }
    // (les deux bouts du tablier : une face de pierre qui descend de 40 cm, le sol passe dessous)
    for (const [xb, sens] of [[x0, -1], [x1, 1]]) {
      const yb = yA(xb);
      triangle(pos, [xb, yb, Pt.z - l / 2], [xb, yb - 0.4, Pt.z - l / 2], [xb, yb - 0.4, Pt.z + l / 2], [sens, 0, 0]);
      triangle(pos, [xb, yb, Pt.z - l / 2], [xb, yb - 0.4, Pt.z + l / 2], [xb, yb, Pt.z + l / 2], [sens, 0, 0]);
      couleurs.push('#a9a291', '#a9a291');
    }
    // la voûte : un berceau de pierre, de paroi à paroi, et les tympans (les côtés pleins entre la voûte et le tablier)
    const xa = g.cx - g.w - 0.2, xb = g.cx + g.w + 0.2, portee = xb - xa, nv = 18;
    const arc = (u) => [xa + portee * u, yA(xa + portee * u) - 0.55 - haut * (1 - (2 * u - 1) ** 2) ** 0.5 * 0 - (haut) * (1 - Math.sin(PI * u) ** 0.8)];
    for (let i = 0; i < nv; i++) {
      const [ax, ay] = arc(i / nv), [bx, by] = arc((i + 1) / nv), c = TONS_PIERRE[i % 4];
      // le dessous de la voûte
      triangle(pos, [ax, ay, Pt.z - l / 2], [bx, by, Pt.z - l / 2], [bx, by, Pt.z + l / 2], [0, -1, 0]);
      triangle(pos, [ax, ay, Pt.z - l / 2], [bx, by, Pt.z + l / 2], [ax, ay, Pt.z + l / 2], [0, -1, 0]);
      couleurs.push(c, c);
      // les deux tympans
      for (const s of [-1, 1]) {
        const zz = Pt.z + (s * l) / 2;
        triangle(pos, [ax, ay, zz], [bx, by, zz], [bx, yA(bx), zz], [0, 0, s]);
        triangle(pos, [ax, ay, zz], [bx, yA(bx), zz], [ax, yA(ax), zz], [0, 0, s]);
        couleurs.push(TONS_PIERRE[(i + 2) % 4], TONS_PIERRE[(i + 2) % 4]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    a.piece(geo, P.pierre, { couleurs, nuance: 0.05 });
    // (doux : une couronne d'un seul tenant, ses pierres jointives ; espacées d'un mètre, elles semblaient des dalles qui flottent sous le parapet)
    if (DX) {
      const pos = [], couleurs = [];
      for (let i = 0; i < nv; i++) {
        const [ax, ay] = arc(i / nv), [bx, by] = arc((i + 1) / nv), c = TONS_PIERRE[(i * 3) % 4];
        for (const s of [-1, 1]) {
          const z0 = Pt.z + (s * l) / 2 - s * 0.02, z1 = Pt.z + s * (l / 2 + 0.11), A = [ax, ay - 0.05], B = [bx, by - 0.05], h = 0.55;
          for (const [p, q, r, t, sens] of [
            [[...A, z1], [...B, z1], [B[0], B[1] + h, z1], [A[0], A[1] + h, z1], [0, 0, s]],
            [[...A, z0], [...B, z0], [...B, z1], [...A, z1], [0, -1, 0]],
            [[A[0], A[1] + h, z0], [B[0], B[1] + h, z0], [B[0], B[1] + h, z1], [A[0], A[1] + h, z1], [0, 1, 0]],
          ]) { triangle(pos, p, q, r, sens); triangle(pos, p, r, t, sens); couleurs.push(c, c); }
        }
      }
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      a.piece(g2, P.pierre, { couleurs, nuance: 0.05 });
    }
    // les claveaux de la voûte, sur ses deux faces : une couronne de pierres un peu en saillie
    else for (let i = 0; i <= nv; i++) {
      const [ax, ay] = arc(i / nv), t = Math.atan2(arc(Math.min(1, (i + 1) / nv))[1] - arc(Math.max(0, (i - 1) / nv))[1], portee / nv * 2);
      for (const s of [-1, 1]) a.boite(0.42, 0.62, 0.12, i % 2 ? P.pierreFonce : P.pierre, { x: ax, y: ay + 0.24, z: Pt.z + s * (l / 2 + 0.06), rz: t });
    }
    // les parapets : des murets de pierre, leur chaperon
    for (const s of [-1, 1]) {
      // (12 mm en retrait du plan des tympans : le muret descend sous le tablier, il les recouvrait dans le même plan)
      const zz = Pt.z + s * (l / 2 - 0.162);
      const L = Math.hypot(x1 - x0, y1 - y0), t = Math.atan2(y1 - y0, x1 - x0);
      // (doux : un muret bas de gros blocs, couvert de mousse : à 72 cm, tout en béton lisse, il cachait la rivière à l'arrivée ; ce qui arrête le corps ne change pas)
      if (DX) {
        const H = 0.5, yM = (x) => yA(x) + H, dessus = [], pied = [];
        for (let x = x0, i = 0; x < x1 - 0.05; i++) {
          const long = Math.min(x1 - x, 0.85 + 0.55 * hasard(i * 2.3, zz)), xm = x + long / 2, h = 0.85 + 0.05 * hasard(i, zz * 1.7);
          a.boite(long - 0.012, h, 0.31 + 0.03 * hasard(zz, i), i % 3 === 1 ? P.pierreFonce : P.pierre, { x: xm, y: yM(xm) + h - 0.85 - h / 2, z: zz, rz: t });
          x += long;
        }
        for (let k = 0, n = 104; k <= n; k++) {
          const x = x0 + ((x1 - x0) * k) / n, frange = 0.035 * (hasard(k, zz) - 0.5), m = bruitDoux(x * 0.8 + 40, zz * 3.1, 2.2), q = bruitDoux(x * 0.8 + 9, zz * 2.3, 1.9);
          const large = 0.19 * Math.sqrt(lisse(0.25, 0.75, m)), l2 = 0.2 * Math.sqrt(lisse(0.35, 0.9, q));
          dessus.push([x, yM(x) + 0.035, zz + s * (0.17 - large) * 0.8, large < 0.03 ? 0 : large + frange]);
          pied.push([x, yA(x) + 0.004, zz - s * (0.14 + l2 * 0.7), l2 < 0.03 ? 0 : l2 + frange]);
        }
        coussin(a, dessus, 0, 1, 0.06);
        coussin(a, pied, 0, 1, 0.05);
      }
      // (le muret descend 35 cm sous le tablier : à côté, le sol plonge sous le tablier)
      else a.boite(L, 1.03, 0.3, P.pierre, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 0.165, z: zz, rz: t })
        .boite(L + 0.06, 0.08, 0.38, P.pierreFonce, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 0.72, z: zz + s * 0.004, rz: t });
      for (const xb2 of [x0, x1]) a.boite(0.42, DX ? 1.1 : 1.3, 0.42, P.pierreFonce, { x: xb2, y: yA(xb2) + (DX ? 0.2 : 0.3), z: zz });
      // (le milieu du joueur à 45 cm de l'axe du muret, son corps avant la pierre ; à 20 cm, on y entrait jusqu'à la taille,
      // et dans les bornes des deux bouts : 2026-10-26)
      monde.mur(x0, zz, x1, zz, 0.45);
    }
    monde.rampe(x0, x1, Pt.z - l / 2 + 0.25, Pt.z + l / 2 - 0.25, 'x', y0 + 0.0, y1 + 0.0, { sol: 'pierre' });
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
    return { x0, x1, yA };
  }
  const pontS = pontPierre(PONT_S, { haut: 7 });
  const pontN = pontPierre(PONT_N, { haut: 5.5 });
  void pontS; void pontN;

  // ---------------------------------------------------------------- Le garde-corps des rives
  /** Le garde-corps de bois le long d'une rive (cote) de z0 à z1, sauf aux ouvertures [z0, z1] (les ponts, l'escalier). */
  function gardeCorps(cote, z0, z1, ouvertures = []) {
    const a = atelier(), pts = [];
    for (const p of AXE) {
      if (p[1] > z0 || p[1] < z1) continue;
      pts.push([p[0] + cote * p[3] * (p[2] + RAMBARDE), p[1] + cote * p[4] * (p[2] + RAMBARDE)]);
    }
    const ouvert = (z) => ouvertures.some(([u, v]) => z < u && z > v);
    let prec = null, l = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i];
      if (ouvert(z)) { prec = null; continue; }
      if (prec) l += Math.hypot(x - prec[0], z - prec[1]);
      // (un poteau tous les deux mètres environ, au bout, et juste avant une ouverture : la barrière s'y arrête net)
      if (!prec || l >= 2.0 || i === pts.length - 1 || (i + 1 < pts.length && ouvert(pts[i + 1][1]))) {
        const y = terrain(x, z);
        a.boite(0.11, 1.0, 0.11, P.boisFonce, { x, y: y + 0.42, z });
        if (prec) {
          const yp = terrain(prec[0], prec[1]);
          for (const h of [0.55, 0.9]) a.fut([prec[0], yp + h, prec[1]], [x, y + h, z], 0.035, 0.035, P.bois, 5);
          monde.mur(prec[0], prec[1], x, z, 0.16);
        }
        prec = [x, z];
        l = 0;
      }
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }
  gardeCorps(-1, 73.5, -66.6, [[PONT_S.z + PONT_S.l / 2 + 0.1, PONT_S.z - PONT_S.l / 2 - 0.1], [ESCALIER.z0 + 0.05, ESCALIER.z0 - 2.45], [PONT_N.z + PONT_N.l / 2 + 0.1, PONT_N.z - PONT_N.l / 2 - 0.1], [CANAL_GARDE + 0.95, CANAL_GARDE - 0.95]]);
  gardeCorps(1, 73.5, -64.5, [[PONT_S.z + PONT_S.l / 2 + 0.1, PONT_S.z - PONT_S.l / 2 - 0.1], [PONT_N.z + PONT_N.l / 2 + 0.1, PONT_N.z - PONT_N.l / 2 - 0.1]]);


  // ---------------------------------------------------------------- La cascade de Manai, l'eau de l'étang, le canal
  const cascades = [];
  {
    const [lx, lz, ox, oz] = piedParoi(-1, CASCADE.z);
    // (elle commence au bout du canal, à sa hauteur et de sa largeur, et s'élargit en tombant : sortie, la direction du canal,
    // vers l'est ; avant le 2026-10-26, un voile de 2,6 m partait 6 cm au-dessus de l'eau d'un canal de 1,15 m)
    // (amont : de la dalle au bord, l'eau du canal est déjà celle de la cascade, qui y coule de plus en plus vite et passe le
    // bord sans couture ; 2026-10-26, « refais le petit cours d'eau juste devant la cascade, qu'il soit dans sa continuité » :
    // une eau pâle et immobile, comme une vitre, finissait au bord, et la cascade partait de là, verte et blanche)
    const [ax, az] = CANAL[1], [bx2, bz2] = CANAL[2], lc = Math.hypot(bx2 - ax, bz2 - az);
    cascades.push({
      x: bx2, z: bz2, y0: ETANG.eau - 0.14, y1: NIV, large: CASCADE.large, evase: DX ? 3.7 : CASCADE.evase, sortie: [(bx2 - ax) / lc, (bz2 - az) / lc], avance: CASCADE.avance, arcEnCiel: 3.2,
      amont: { long: DALLE.l - DALLE.s - 0.5, pente: 0.12 / (lc + Math.hypot(ax - CANAL[0][0], az - CANAL[0][1])) },
    });
    // la brume du pied de la chute, et les embruns
    const bx = lx - ox * (CASCADE.avance + 0.4), bz = lz - oz * (CASCADE.avance + 0.4);
    vapeurs.push({ x: bx, z: bz, y: NIV + 0.1, n: 26, haut: 5.5, large: 2.6, taille: 2.8 }, { x: bx - ox * 1.6, z: bz - oz * 1.6, y: NIV + 0.1, n: 14, haut: 3.5, large: 3.4, taille: 2.2 });
    // (doux, 2026-12-26 : du pont, où l'on arrive, on la voyait par la tranche, un fil blanc. L'eau se partage juste sous le bord : un second voile, tourné vers le pont, montre sa largeur ; et la
    // brume monte plus haut, le long de la paroi)
    if (DX) {
      cascades.push({ x: bx2 - ox * 0.12, z: bz2 + 0.3, y0: ETANG.eau - 0.55, y1: NIV, large: 1.05, evase: 3.4, sortie: [0.5, 0.866], avance: 1.25 });
      // (de part et d'autre, l'eau qui suinte de la paroi et tombe en deux minces filets)
      for (const [z, y0, large] of [[6.9, -2.6, 0.34], [13.4, -3.4, 0.28]]) { const [fx, fz, px, pz] = piedParoi(-1, z); cascades.push({ x: fx + px * 0.12, z: fz + pz * 0.12, y0, y1: NIV, large, evase: 2.6, sortie: [-px, -pz], avance: 0.75 }); }
      vapeurs.push({ x: bx - ox * 0.6, z: bz + 1.2, y: NIV + 0.2, n: 26, haut: 9, large: 3.2, taille: 4.2, opacite: 0.45 });
    }
    CASCADE_PIED.x = bx; CASCADE_PIED.z = bz;
  }
  // (la rivière Iwato tombe dans la gorge, au nord : sa cascade part du bout de son eau, plus bas, la vallée de l'Iwato)
  // l'étang : une eau calme et verte (on voit les carpes), le reflet sombre des rochers de la rive
  // (l'eau de l'étang s'arrête net au bord amont du seuil du canal : avant le 2026-10-26, elle couvrait les 2,4 premiers mètres
  // du canal, par-dessus son eau, et s'y coupait en biais)
  const gardeEtang = (x, z) => {
    const u = (x - SEUIL.x) * SEUIL.dx + (z - SEUIL.z) * SEUIL.dz, v = Math.abs((x - SEUIL.x) * SEUIL.dz - (z - SEUIL.z) * SEUIL.dx);
    return v > 1.2 ? 9 : -0.2 - u;
  };
  const eauxCalmes = [[ETANG.x - ETANG.r * 1.25, ETANG.x + ETANG.r * 1.25, ETANG.z - ETANG.r * 1.25, ETANG.z + ETANG.r * 1.25, ETANG.eau, gardeEtang]];
  /**
   * Un ruban d'eau qui coule le long des points [x, y, z] (sa largeur l ; ecume(k) : l'écume au point k), pour l'eau qui
   * coule du moteur (uv : les mètres vers l'aval, d'une rive à l'autre ; sens : la direction du courant). o : largeur (en
   * mètres : le reflet sombre des bords), vif (un filet d'eau vive). Avant le 2026-10-26, o n'arrivait pas au moteur : tous
   * les rubans y étaient pris pour 1,24 m de large (le reflet des bords couvrait la moitié de la rivière, et de la gouttière
   * des nouilles), et l'eau vive ne s'allumait jamais.
   */
  const rubanEau = (pts, l, ecume = () => 0, couleur = null, o = {}) => {
    const pos = [], uv = [], ec = [], sens = [], idx = [];
    let s = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz) || 1, tx = dx / d, tz = dz / d;
      if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]);
      const w = typeof l === 'function' ? l(i) : l;
      for (const t of [0, 1]) {
        const o = (t - 0.5) * w;
        pos.push(p[0] - tz * o, p[1], p[2] + tx * o);
        uv.push(s, t);
        ec.push(ecume(i));
        sens.push(tx, tz);
      }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('ecume', new THREE.Float32BufferAttribute(ec, 1));
    g.setAttribute('sens', new THREE.Float32BufferAttribute(sens, 2));
    g.setIndex(idx);
    if (couleur) g.userData.couleur = couleur;
    if (o.largeur) g.userData.largeur = o.largeur;
    if (o.vif) g.userData.vif = true;
    courants.push(g);
  };
  // le canal : de l'étang au bord de la falaise, de plus en plus vite ; de la dalle au bord, la cascade y coule déjà (amont)
  {
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const f = k / 24, x = CANAL[0][0] + (CANAL[2][0] - CANAL[0][0]) * f, z0 = CANAL[0][1] + (CANAL[2][1] - CANAL[0][1]) * f;
      // (le long de la ligne brisée : deux segments)
      const q = f < 0.48 ? [CANAL[0][0] + (CANAL[1][0] - CANAL[0][0]) * (f / 0.48), CANAL[0][1] + (CANAL[1][1] - CANAL[0][1]) * (f / 0.48)] : [CANAL[1][0] + (CANAL[2][0] - CANAL[1][0]) * ((f - 0.48) / 0.52), CANAL[1][1] + (CANAL[2][1] - CANAL[1][1]) * ((f - 0.48) / 0.52)];
      void x; void z0;
      pts.push([q[0], ETANG.eau - 0.02 - 0.12 * f, q[1]]);
    }
    // (une eau claire et verte, celle de la gorge et de la cascade, sur un lit de pierre sombre : avant, vert de boue, sur des
    // pierres pâles, elle paraissait grise)
    rubanEau(pts, 1.15, () => 0, '#3d8a76', { largeur: 1.15 });
    const a = atelier();
    // les murs de pierre du canal, du lit jusqu'à 4 cm au-dessus du sol, et une dalle où le chemin le traverse
    // (le premier morceau commence 30 cm plus tôt, sous les deux pierres de garde de l'entrée)
    // (un morceau sur deux 12 mm plus large et 6 mm plus haut : deux morceaux qui se suivent se chevauchent de 2 cm, et leurs
    // faces, de teintes différentes, étaient dans le même plan ; 2026-10-26, « un petit pixel de scintillement sur le pont en
    // pierre » : à chaque joint, sous la dalle et le long du canal)
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, , z0] = k ? pts[k] : [pts[0][0] - SEUIL.dx * 0.3, 0, pts[0][2] - SEUIL.dz * 0.3], [x1, , z1] = pts[k + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
      const e = (k % 2) * 0.012;
      for (const s of [-1, 1]) a.boite(0.28 + e, 0.86 + e / 2, l + 0.02, TONS_PIERRE[(k + (s > 0 ? 1 : 0)) % 4], { x: (x0 + x1) / 2 + Math.cos(ry) * 0.72 * s, y: -0.39 + e / 4, z: (z0 + z1) / 2 - Math.sin(ry) * 0.72 * s, ry });
    }
    // l'entrée du canal, au bord de l'étang : un seuil de pierre taillée en travers, 1,5 cm sous l'eau de l'étang, sur lequel
    // l'eau file en une lame vive avant de descendre le canal ; de chaque côté, une grosse pierre de garde qui ferme le
    // cercle des pierres de la rive et cache le bout des murs
    {
      const ry = Math.atan2(SEUIL.dx, SEUIL.dz), px = SEUIL.dz, pz = -SEUIL.dx;
      a.boite(2.0, 0.5, 0.4, '#a1998a', { x: SEUIL.x, y: ETANG.eau - 0.015 - 0.25, z: SEUIL.z, ry });
      for (const s of [-1, 1]) {
        rocherSculpte(a, SEUIL.x + px * s * 1.05 - SEUIL.dx * 0.05, ETANG.eau + 0.3, SEUIL.z + pz * s * 1.05 - SEUIL.dz * 0.05, 0.5, {
          sx: 1.0, sy: 0.8, sz: 0.9, ry: ry + s * 0.4, graine: 3.1 + s, fond: -0.75, mousse: 0.55, finesse: 1,
          tons: [P.roche, P.pierreFonce, P.basalteFonce, P.mousseRoche, P.mousseRocheFonce],
        });
        monde.cercle(SEUIL.x + px * s * 1.05, SEUIL.z + pz * s * 1.05, 0.55);
      }
      const q = (f, y) => [SEUIL.x + SEUIL.dx * f, y, SEUIL.z + SEUIL.dz * f];
      rubanEau([q(-0.21, ETANG.eau - 0.004), q(0, ETANG.eau - 0.008), q(0.2, ETANG.eau - 0.02), q(0.27, ETANG.eau - 0.026)], 1.44, (k) => [0.15, 0.35, 0.55, 0.3][k], '#6fbfa6', { largeur: 1.44, vif: true });
    }
    // la dalle : une pierre plate de 2,6 m en travers du canal, posée sur ses deux bords, son dessus 20 cm au-dessus du chemin ;
    // ses arêtes un peu cassées (une pierre plus étroite dessus)
    const { x: dx0, z: dz0, ux, uz } = DALLE, ryD = Math.atan2(ux, uz);
    a.boite(2.6, 0.2, 1.3, '#b2ab9b', { x: dx0, y: 0.08, z: dz0, ry: ryD })
      .boite(2.5, 0.04, 1.2, '#bdb6a5', { x: dx0, y: 0.19, z: dz0, ry: ryD })
      // (deux pierres d'appui sous ses bouts, sur les bords du canal)
      .boite(0.5, 0.3, 1.5, P.pierreFonce, { x: dx0 - uz * 1.08, y: -0.08, z: dz0 + ux * 1.08, ry: ryD })
      .boite(0.5, 0.3, 1.5, P.pierreFonce, { x: dx0 + uz * 1.08, y: -0.08, z: dz0 - ux * 1.08, ry: ryD });
    // (bouts droits : arrondis, ils dépassaient de 60 cm la pierre, et l'on flottait à 18 cm au-dessus du chemin)
    monde.chemin([[dx0 - uz * 1.3, dz0 + ux * 1.3, 0.21], [dx0 + uz * 1.3, dz0 - ux * 1.3, 0.21]], 0.6, { sol: 'pierre', droits: true });
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
    // (on ne marche pas dans le canal ni sur ses murs : le long de chacun, un mur qui arrête le joueur à 1,08 m de la ligne
    // du canal (son corps avant la pierre), sauf à la dalle, où il s'arrête à son bord ; deux en travers, le long des bords
    // de la dalle, de mur à mur et au-delà, pour qu'on n'en descende pas dans l'eau. 2026-10-26, « on peut rentrer en dessous
    // du pont » : de la rive, on glissait entre le bout de ces murs et le dessus de la dalle, et l'on marchait dans le lit)
    {
      const fin2 = [CANAL[2][0] - 0.5, CANAL[2][1]];
      const segs = [[CANAL[0], CANAL[1]], [CANAL[1], fin2]];
      segs.forEach(([[ax, az], [bx, bz]], k) => {
        const l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz, nz = tx;
        const morceaux = k === 0 ? [[0, l]] : [[0, DALLE.s - 0.96], [DALLE.s + 0.96, l]];
        for (const [s0, s1] of morceaux) for (const c of [-0.72, 0.72]) monde.mur(ax + tx * s0 + nx * c, az + tz * s0 + nz * c, ax + tx * s1 + nx * c, az + tz * s1 + nz * c, 0.36);
      });
      for (const e of [-0.68, 0.68]) {
        const cx = dx0 + ux * e, cz = dz0 + uz * e;
        monde.mur(cx - uz * 1.12, cz + ux * 1.12, cx + uz * 1.12, cz - ux * 1.12, 0.08);
      }
    }
  }

  // ---------------------------------------------------------------- L'étang d'Onokoro
  {
    const a = atelier();
    // les pierres de la rive, tout autour (sauf là où sort le canal), et l'îlot (la terre des dieux, onogoro) et son pin
    for (let k = 0; k < 64; k++) {
      const t = (k / 64) * 2 * PI, r = rayonEtang(t) + 0.15, x = ETANG.x + Math.sin(t) * r, z = ETANG.z + Math.cos(t) * r;
      if (surLaLigne(CANAL, x, z).d < 1.3) continue;
      a.rocher(x, ETANG.eau + 0.05, z, 0.32 + 0.22 * hasard(k, 2.3), k % 3 ? P.pierreFonce : P.roche);
      monde.cercle(x, z, 0.5);
    }
    // (un mur de rochers : on ne marche pas dans l'eau)
    for (let k = 0; k < 64; k++) {
      const t0 = (k / 64) * 2 * PI, t1 = ((k + 1) / 64) * 2 * PI;
      const p0 = [ETANG.x + Math.sin(t0) * (rayonEtang(t0) + 0.15), ETANG.z + Math.cos(t0) * (rayonEtang(t0) + 0.15)], p1 = [ETANG.x + Math.sin(t1) * (rayonEtang(t1) + 0.15), ETANG.z + Math.cos(t1) * (rayonEtang(t1) + 0.15)];
      monde.mur(p0[0], p0[1], p1[0], p1[1], 0.45);
    }
    for (let k = 0; k < 9; k++) {
      const t = (k / 9) * 2 * PI, x = ILOT.x + Math.sin(t) * ILOT.r, z = ILOT.z + Math.cos(t) * ILOT.r;
      a.rocher(x, ETANG.eau, z, 0.35 + 0.2 * hasard(k, 7), P.roche);
    }
    a.pinNuages(ILOT.x, ILOT.z, 7.5, 1, { y: 0.2 });
    if (LAMPES) LAMPES.lanterneBasse(a, ILOT.x + 0.8, 0.15, ILOT.z - 0.5, 1.15, { mousse: 0.8 }); // (le style doux, 2026-12-27 : au bord de l'eau, la lanterne basse, 雪見)
    else a.lanterne(ILOT.x + 0.8, ILOT.z - 0.5, 4.5, 0.15);
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
    lumieres.push({ x: ILOT.x + 0.8, y: 1.05, z: ILOT.z - 0.5, halo: 0.32, sol: ETANG.eau, r: 2.2 });
    // (son nom est sur son panneau : PANNEAUX.etang ; avant le 2026-10-26, une pancarte « おのころ池 » sans poteau ni
    // panneau flottait à 1,2 m au-dessus de l'herbe)
  }

  // ---------------------------------------------------------------- Le restaurant des nouilles (千穂の家) et sa gouttière
  {
    // (refait le 2026-10-25) Deux étages, comme une vieille maison de ville : le socle de pierre ; en bas, le soubassement de
    // planches sombres, l'enduit blanc, les poteaux et la poutre de bois foncé ; devant, deux grandes fenêtres à barreaux
    // serrés (kōshi) sur du papier qui s'allume le soir, l'entrée et ses portes coulissantes à barreaux, l'une entrouverte,
    // le noren bleu « そうめん », la pierre du seuil, deux lanternes rouges ; un auvent de tuiles et la grande enseigne
    // 千穂の家 ; en haut, en retrait, l'enduit et ses poteaux, trois fenêtres de papier derrière une balustrade ; le toit de
    // tuiles ; dehors, l'ardoise du menu. Tourné vers l'est (la gorge)
    const a = atelier(), R = repere(CHIHO.x, CHIHO.z, CHIHO.ry), y = 0, BS = '#5e4434', BN = P.boisFonce;
    a.boite(9.12, 0.5, 6.12, P.pierreFonce, R(0, y + 0.25, 0));
    // les murs du bas : derrière et côtés (enduit), leur soubassement de planches ; les poteaux ; la poutre
    a.boite(9.0, 2.9, 0.16, P.blanc, R(0, y + 1.95, -2.92)).boite(0.16, 2.9, 5.84, P.blanc, R(-4.42, y + 1.95, 0)).boite(0.16, 2.9, 5.84, P.blanc, R(4.42, y + 1.95, 0));
    a.boite(9.04, 0.9, 0.2, BS, R(0, y + 0.95, -2.93)).boite(0.2, 0.9, 5.88, BS, R(-4.43, y + 0.95, 0)).boite(0.2, 0.9, 5.88, BS, R(4.43, y + 0.95, 0));
    for (const lx of [-4.47, -1.27, 1.27, 4.47]) a.boite(0.22, 3.0, 0.22, BN, R(lx, y + 2.0, 2.95));
    for (const lx of [-4.47, 4.47]) a.boite(0.22, 3.0, 0.22, BN, R(lx, y + 2.0, -2.95));
    a.boite(9.3, 0.26, 0.24, BN, R(0, y + 3.38, 2.95)).boite(9.3, 0.24, 0.2, BN, R(0, y + 3.38, -2.95));
    for (const sg of [-1, 1]) a.boite(0.2, 0.24, 6.1, BN, R(sg * 4.47, y + 3.37, 0));
    // devant : de chaque côté de l'entrée, le soubassement, la grande fenêtre à barreaux sur son papier, l'enduit dessus
    for (const sg of [-1, 1]) {
      const cx = sg * 2.87;
      // (des largeurs un rien différentes : leurs bouts, dans les poteaux, ne sont pas dans le même plan)
      // (derrière les barreaux, le fond sombre d'une fenêtre, qui s'allume le soir : sur du papier clair, ces lignes fines
      // et foncées scintillaient dès que la caméra bougeait ; des barreaux plus épais, moins serrés)
      a.boite(3.0, 0.9, 0.18, BS, R(cx, y + 0.95, 2.9)).boite(3.02, 0.62, 0.16, P.blanc, R(cx, y + 2.94, 2.9))
        .boite(2.99, 1.3, 0.06, P.fenetre, R(cx, y + 1.98, 2.84, { trait: false }));
      for (let k = 0; k < 11; k++) a.boite(0.06, 1.3, 0.05, P.shojiCadre, R(cx - 1.35 + k * 0.27, y + 1.98, 2.9, { trait: false }));
      a.boite(3.01, 0.07, 0.07, BN, R(cx, y + 2.66, 2.92)).boite(3.01, 0.07, 0.07, BN, R(cx, y + 1.31, 2.92));
    }
    // l'entrée : deux portes coulissantes à barreaux sur papier (celle de droite à moitié ouverte : le dedans, sombre), le
    // linteau, l'enduit dessus, le noren, la pierre du seuil, les lanternes
    a.boite(2.32, 0.5, 0.16, P.blanc, R(0, y + 2.95, 2.9)).boite(2.4, 0.12, 0.14, BN, R(0, y + 2.66, 2.93))
      .boite(2.3, 2.1, 0.05, '#2e2620', R(0, y + 1.6, 2.7, { trait: false }));
    for (const [lx, dz] of [[-0.56, 2.86], [0.08, 2.8]]) {
      a.boite(1.12, 2.08, 0.05, P.fenetre, R(lx, y + 1.6, dz, { trait: false })).boite(1.16, 2.12, 0.04, BN, R(lx, y + 1.6, dz - 0.006));
      for (let k = 0; k < 5; k++) a.boite(0.055, 2.0, 0.035, P.shojiCadre, R(lx - 0.44 + k * 0.22, y + 1.6, dz + 0.04, { trait: false }));
    }
    for (const k of [-1, 0, 1]) a.boite(0.74, 0.86, 0.02, '#2f4a7a', R(k * 0.76, y + 2.2, 3.08));
    ecrire(R(0, y, 3.1), { texte: 'そうめん', fond: null, encre: '#f4ecd8', x: 0, y: 2.25, z: 0, l: 1.7, h: 0.42 });
    a.boite(2.6, 0.14, 0.6, P.pierre, R(0, y + 0.52, 3.32));
    // (le style doux, 2026-12-27 : 12 cm plus en avant et un peu plus petites ; plus rondes, elles touchaient les poteaux)
    // (pendues au dessous de l'auvent, 3,53 m là : entre 3,83 m contre l'étage et 3,33 m à son bord)
    for (const sg of [-1, 1]) { const zL = LAMPES ? 3.32 : 3.2, q = R(sg * 1.27, 0, zL); lanternePendue(a, q.x, y + 2.75, q.z, LAMPES ? 8 : 9, '#d8402e', y + 3.83 - ((zL - 2.37) / (3.75 - 2.37)) * 0.5); lumieres.push({ x: q.x, y: y + 2.75, z: q.z, halo: 0.4, sol: y, r: 3.2 }); }
    // l'auvent de tuiles entre les deux étages (un mokoshi tout autour), sa poutre ; l'enseigne posée dessus sur deux pieds.
    // (2026-10-26, « le toit est un peu mal fait, il se superpose avec les autres toitures, on voit un espace entre les
    // toitures » : c'étaient trois planches penchées, devant et sur les côtés, qui se croisaient aux coins, un jour entre
    // elles. Maintenant quatre pans qui se rejoignent en arêtes ; devant, il s'arrête 30 cm avant le toit de la terrasse)
    a.boite(9.1, 0.12, 6.1, BN, R(0, y + 3.46, 0));
    auventTour(a, R, [-4.17, 4.17, -2.77, 2.37], [-5.2, 5.2, -3.6, 3.75], y + 3.92, y + 3.42);
    a.boite(2.9, 0.78, 0.12, '#3a2a20', R(0, y + 4.12, 3.12)).boite(3.04, 0.9, 0.06, '#8a6a48', R(0, y + 4.12, 3.05));
    // (ses pieds, du toit jusque sous l'enseigne, un peu en retrait de ses faces : 2026-10-26, « le panneau scintille » ;
    // leur face avant était dans le plan de l'enseigne, leur face arrière dans celui du cadre, et elles se mêlaient en rayures)
    for (const sg of [-1, 1]) a.boite(0.1, 0.12, 0.09, BN, R(sg * 1.1, y + 3.685, 3.11));
    ecrire(R(0, y, 3.2), { texte: '千穂の家', fond: '#3a2a20', encre: '#f4ecd8', x: 0, y: 4.12, z: 0, l: 2.6, h: 0.62, cadre: true });
    // l'étage, un peu en retrait : l'enduit, ses poteaux, sa poutre, trois fenêtres de papier et leur balustrade
    a.boite(8.4, 2.3, 5.2, P.blanc, R(0, y + 4.6, -0.2));
    for (const lx of [-4.2, -1.4, 1.4, 4.2]) a.boite(0.18, 2.3, 0.18, BN, R(lx, y + 4.6, 2.43));
    for (const lx of [-4.2, 4.2]) a.boite(0.18, 2.3, 0.18, BN, R(lx, y + 4.6, -2.83));
    a.boite(8.7, 0.2, 0.2, BN, R(0, y + 5.66, 2.43));
    for (const lx of [-2.8, 0, 2.8]) {
      a.boite(2.0, 1.1, 0.05, P.shoji, R(lx, y + 4.65, 2.42, { trait: false })).boite(2.06, 1.16, 0.04, BN, R(lx, y + 4.65, 2.4));
      for (let k = 1; k < 4; k++) a.boite(0.03, 1.08, 0.03, P.shojiCadre, R(lx - 1 + k * 0.5, y + 4.65, 2.45, { trait: false }));
      a.boite(1.98, 0.03, 0.03, P.shojiCadre, R(lx, y + 4.65, 2.45, { trait: false }));
    }
    a.boite(8.5, 0.07, 0.08, BN, R(0, y + 4.2, 2.86));
    for (let k = 0; k <= 16; k++) a.boite(0.05, 0.42, 0.05, BN, R(-4.2 + k * (8.4 / 16), y + 4.0, 2.86 + (k % 2) * 0.004, { trait: false }));
    a.toitJapon(9.9, 7.0, 1.9, 0.15, { ...R(0, y + 5.76, -0.2), releve: 0.16, murs: { l: 4.2, p: 2.6, y: -0.01, c: P.blanc } });
    // l'ardoise du menu, sur son pied, à côté de l'entrée
    {
      const q = R(-2.4, 0, 4.1, { ry: 0.25 });
      a.boite(0.6, 0.8, 0.04, '#2a2e2a', { ...q, y: y + 0.95 }).boite(0.66, 0.86, 0.03, BN, { ...q, y: y + 0.95, x: q.x - Math.sin(q.ry) * 0.012, z: q.z - Math.cos(q.ry) * 0.012 });
      for (const sg of [-1, 1]) a.boite(0.04, 0.95, 0.04, BN, { ...R(-2.4 + sg * 0.26, 0, 4.0, { ry: 0.25 }), y: y + 0.47 });
      ecrire({ ...q, y }, { texte: 'そうめん 600円', vertical: true, fond: null, encre: '#f4f0e6', x: 0, y: 0.95, z: 0.025, l: 0.22, h: 0.7 });
      monde.cercle(q.x, q.z, 0.55);
    }
    monde.bloc(CHIHO.x - 3.1, CHIHO.x + 3.1, CHIHO.z - 4.6, CHIHO.z + 4.6, -1, 5);
    // (un bâtiment plein : on n'y entre pas. 30 cm de plus que son socle tout autour : le joueur s'arrête par son milieu, et à
    // son bord, son corps entrait de 20 à 30 cm dans les murs et les poteaux ; 2026-10-26)
    monde.surface(CHIHO.x - 3.35, CHIHO.x + 3.35, CHIHO.z - 4.85, CHIHO.z + 4.85, 5, { plein: true });
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }
  {
    // la terrasse des nouilles : un auvent de bois sur poteaux ; la gouttière de bambou coupée en deux, sur ses tréteaux, qui
    // descend doucement du tonneau d'eau (au nord) au baquet (au sud) ; des tabourets le long, côté est
    const a = atelier(), x = SOMEN.x, z0 = SOMEN.z0 - 0.6, z1 = SOMEN.z1 + 0.6, y = 0;
    for (const [px, pz] of [[x - 1.6, z0 - 0.4], [x + 2.4, z0 - 0.4], [x - 1.6, z1 + 0.4], [x + 2.4, z1 + 0.4], [x - 1.6, (z0 + z1) / 2], [x + 2.4, (z0 + z1) / 2]]) {
      a.boite(0.16, 2.6, 0.16, P.bois, { x: px, y: y + 1.3, z: pz });
      monde.cercle(px, pz, 0.36);
    }
    // (son bord ouest 30 cm avant celui de l'auvent du restaurant, plus haut : avant le 2026-10-26, ils se recouvraient)
    // (2026-10-31 : ses poutres sur les poteaux, le bandeau sous le toit, centré sur eux : 30 cm de moins à l'est)
    for (const pz of [z0 - 0.4, z1 + 0.4]) a.boite(4.18, 0.15, 0.14, P.bois, { x: x + 0.4, y: y + 2.525, z: pz });
    for (const px of [x - 1.6, x + 2.4]) a.boite(0.14, 0.14, z1 - z0 + 0.94, P.bois, { x: px, y: y + 2.53, z: (z0 + z1) / 2 });
    a.toitJapon(4.7, z1 - z0 + 2.2, 0.9, 0.1, { x: x + 0.4, y: y + 2.6, z: (z0 + z1) / 2, releve: 0.08, tuile: '#7a6a52', tuile2: '#86765c', bord: P.boisFonce, murs: { l: 2.06, p: (z1 - z0) / 2 + 0.45, y: 0, c: P.bois } });
    // le tonneau d'eau, en haut, sur son tréteau ; le tuyau de bambou qui verse dans la gouttière. (2026-10-26, « la fontaine
    // flotte dans les airs, et le seau qui reçoit l'eau à la fin aussi » : leur fond était à 37 et 44 cm au-dessus de l'herbe,
    // sur rien)
    const tretau = (zc, l, h) => {
      a.boite(l + 0.06, 0.05, l + 0.06, P.boisFonce, { x, y: y + h - 0.025, z: zc });
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.boite(0.07, h - 0.05, 0.07, P.boisFonce, { x: x + dx * (l / 2 - 0.02), y: y + (h - 0.05) / 2, z: zc + dz * (l / 2 - 0.02) });
      for (const s of [-1, 1]) a.boite(l - 0.04, 0.05, 0.04, P.bois, { x, y: y + 0.12, z: zc + s * (l / 2 - 0.02) });
    };
    tretau(SOMEN.z0 - 0.5, 0.78, 0.38);
    if (fontaine) fontaine.ici(x, y + 0.38, SOMEN.z0 - 0.5).poser(a, 'tonneau', P.bois2, P.bois2).poser(a, 'tonneau_cercles', '#c9a868', '#a88848').eau(0.925, 0.35, 0.35).ronds(0.06, 0.925, 0.05, 0.2);
    else a.cylindre(0.38, 0.4, 0.95, 14, P.bois2, { x, y: y + 0.86, z: SOMEN.z0 - 0.5 })
      .cylindre(0.405, 0.405, 0.05, 14, '#5a4a3a', { x, y: y + 0.6, z: SOMEN.z0 - 0.5 })
      .cylindre(0.39, 0.39, 0.05, 14, '#5a4a3a', { x, y: y + 1.12, z: SOMEN.z0 - 0.5 });
    a.baton([x, y + 1.33, SOMEN.z0 - 0.42], [x, y + 1.18, SOMEN.z0 - 0.02], 0.035, '#8fb35a', 6);
    // la gouttière : un demi-tube de bambou vert (ouvert en haut), ses nœuds, ses tréteaux ; elle descend du tonneau (au nord)
    // vers le baquet (au sud). (Avant le 2026-10-25, couchée dans l'autre sens, elle montait : l'eau, qui descendait, flottait
    // au-dessus du bambou au nord et passait dessous au sud)
    const L = SOMEN.z1 - SOMEN.z0, pente = Math.atan2(SOMEN.y0 - SOMEN.y1, L);
    // (la moitié du cylindre tournée vers le bas une fois couché : une rigole ouverte en haut ; son axe vers +z en descendant)
    a.piece(new THREE.CylinderGeometry(0.085, 0.085, L, 14, 1, true, -PI / 2, PI), '#8fb35a', { x, y: (SOMEN.y0 + SOMEN.y1) / 2, z: (SOMEN.z0 + SOMEN.z1) / 2, rx: PI / 2 + pente, ordre: 'XYZ' })
      .piece(new THREE.CylinderGeometry(0.079, 0.079, L, 14, 1, true, -PI / 2, PI), '#c9d89a', { x, y: (SOMEN.y0 + SOMEN.y1) / 2 + 0.002, z: (SOMEN.z0 + SOMEN.z1) / 2, rx: PI / 2 + pente, sx: -1, trait: false });
    // (le bord du bambou, de chaque côté : une lisière plus foncée)
    for (const sg of [-1, 1]) a.baton([x + sg * 0.082, SOMEN.y0 + 0.004, SOMEN.z0], [x + sg * 0.082, SOMEN.y1 + 0.004, SOMEN.z1], 0.008, '#6f9442', 5, { trait: false });
    for (let k = 1; k < 5; k++) {
      const f = k / 5, zk = SOMEN.z0 + L * f, yk = SOMEN.y0 + (SOMEN.y1 - SOMEN.y0) * f;
      a.piece(new THREE.TorusGeometry(0.087, 0.012, 4, 12, PI), '#7a9a4a', { x, y: yk, z: zk, rz: PI });
      for (const s of [-1, 1]) a.baton([x + s * 0.3, y, zk], [x, yk - 0.09, zk], 0.025, P.boisFonce, 4);
    }
    // le baquet qui reçoit l'eau, en bas, sur son tabouret
    tretau(SOMEN.z1 + 0.42, 0.56, 0.44);
    if (fontaine) fontaine.ici(x, y + 0.44, SOMEN.z1 + 0.42).poser(a, 'baquet', P.bois2, P.bois2).poser(a, 'baquet_cercles', '#c9a868', '#a88848').eau(0.312, 0.29, 0.29).ronds(0, 0.312, -0.1, 0.16);
    else a.cylindre(0.32, 0.28, 0.36, 12, P.bois2, { x, y: y + 0.625, z: SOMEN.z1 + 0.42 }).cylindre(0.29, 0.29, 0.012, 12, '#9cd0c6', { x, y: y + 0.802, z: SOMEN.z1 + 0.42, trait: false })
      .cylindre(0.33, 0.33, 0.04, 12, '#5a4a3a', { x, y: y + 0.7, z: SOMEN.z1 + 0.42 });
    // les tabourets, côté est
    for (let k = 0; k < 4; k++) {
      const zk = SOMEN.z0 + 1.0 + k * 1.9;
      a.cylindre(0.2, 0.18, 0.45, 10, P.bois, { x: x + 0.85, y: y + 0.225, z: zk });
      monde.cercle(x + 0.85, zk, 0.42);
    }
    // de l'autre côté, la table où mangent les gens
    a.boite(0.6, 0.06, L, P.bois, { x: x - 0.75, y: y + 0.72, z: (SOMEN.z0 + SOMEN.z1) / 2 });
    for (const zk of [SOMEN.z0 + 0.3, SOMEN.z1 - 0.3]) for (const s of [-1, 1]) a.boite(0.06, 0.72, 0.06, P.boisFonce, { x: x - 0.75 + s * 0.25, y: y + 0.36, z: zk });
    a.boite(0.4, 0.42, L, P.bois, { x: x - 1.35, y: y + 0.21, z: (SOMEN.z0 + SOMEN.z1) / 2 });
    // des bols, des baguettes sur la table
    for (let k = 0; k < 4; k++) {
      const zk = SOMEN.z0 + 0.8 + k * 1.8;
      a.cylindre(0.08, 0.05, 0.06, 10, '#f4efe6', { x: x - 0.7, y: y + 0.78, z: zk }).cylindre(0.066, 0.066, 0.01, 10, '#a8723e', { x: x - 0.7, y: y + 0.802, z: zk, trait: false });
      a.boite(0.012, 0.01, 0.22, '#c9a06a', { x: x - 0.55, y: y + 0.76, z: zk, trait: false });
    }
    // (la gouttière et ses tréteaux ; le tonneau et le baquet ; la table et son banc, d'un seul mur : avant le 2026-10-26, le
    // banc n'arrêtait rien, et l'on y entrait sur toute sa longueur)
    monde.mur(x, SOMEN.z0 - 0.9, x, SOMEN.z1 + 0.7, 0.32);
    monde.cercle(x, SOMEN.z0 - 0.5, 0.64);
    monde.cercle(x, SOMEN.z1 + 0.42, 0.56);
    monde.mur(x - 1.0, SOMEN.z0 - 0.1, x - 1.0, SOMEN.z1 + 0.1, 0.78);
    // la pancarte « 流しそうめん », clouée sur le poteau du coin nord-est, tournée vers la place (2026-10-26, « le panneau de
    // la boutique de nouilles n'est pas accroché » : elle flottait à 50 cm du poteau) : sa planche, deux clous
    {
      const px = x + 2.4 + 0.08, pz = z0 - 0.4;
      a.boite(0.03, 1.62, 0.46, P.boisFonce, { x: px + 0.015, y: y + 1.5, z: pz });
      for (const dy of [0.775, -0.775]) a.boite(0.006, 0.022, 0.022, '#2a2420', { x: px + 0.033, y: y + 1.5 + dy, z: pz, trait: false });
      ecrire({ x: px + 0.032, y, z: pz, ry: PI / 2 }, { texte: '流しそうめん', vertical: true, fond: '#f4ecd8', encre: '#b8402a', x: 0, y: 1.5, z: 0, l: 0.36, h: 1.5, cadre: true });
      // (sa planche, plus large que le poteau : le corps à 30 cm de ses bouts)
      monde.mur(px, pz - 0.2, px, pz + 0.2, 0.33);
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
    // l'eau de la gouttière : un filet clair et vif qui file vers le bas (3 cm sous le bord) ; celle qui tombe du tuyau du
    // tonneau, en haut ; celle qui tombe dans le baquet, en bas
    const pts = [];
    for (let k = 0; k <= 14; k++) { const f = k / 14; pts.push([x, SOMEN.y0 + (SOMEN.y1 - SOMEN.y0) * f - 0.03, SOMEN.z0 + L * f]); }
    rubanEau(pts, 0.135, (k) => (k < 2 ? 0.6 : 0.12), '#a8dcd0', { largeur: 0.135, vif: true });
    rubanEau([[x, y + 1.14, SOMEN.z0 + 0.02], [x, y + 1.07, SOMEN.z0 + 0.06], [x, SOMEN.y0 - 0.02, SOMEN.z0 + 0.1]], 0.04, () => 0.8, '#cfeee8', { largeur: 0.04, vif: true });
    rubanEau([[x, SOMEN.y1 - 0.03, SOMEN.z1], [x, SOMEN.y1 - 0.12, SOMEN.z1 + 0.12], [x, y + 0.8, SOMEN.z1 + 0.38]], 0.1, () => 0.7, '#cfeee8', { largeur: 0.1, vif: true });
  }

  // ---------------------------------------------------------------- La boutique de souvenirs
  {
    // (refaite le 2026-10-25) Une boutique de bois, ouverte sur le devant : le socle, les murs de planches et d'enduit, les
    // poteaux ; dedans, sous l'éclairage, des étagères pleines (boîtes de gâteaux, sachets de thé, bouteilles de saké,
    // masques de kagura) et une table au milieu ; dehors, sous un auvent de tuiles, l'étal ; le noren « おみやげ », deux
    // lanternes, deux bannières sur leurs mâts, l'enseigne ; un distributeur de boissons sur le côté. Tournée vers l'est
    const a = atelier(), R = repere(BOUTIQUE.x, BOUTIQUE.z, BOUTIQUE.ry), y = 0, BN = P.boisFonce;
    const COUL = ['#e8913a', '#5aa64a', '#c8452e', '#f2c443', '#2f6fb0', '#f4efe6', '#b06aa8', '#8a5a3a'];
    a.boite(6.12, 0.32, 4.52, P.pierreFonce, R(0, y + 0.16, 0));
    // les murs : derrière et côtés (planches en bas, enduit en haut), les poteaux, la poutre de devant, l'enduit dessus
    // (2026-10-26, « le marchand de souvenirs n'a pas de toit » : les murs s'arrêtaient à 3,2 m, ouverts sur le ciel ;
    // ils montent jusqu'au toit de tuiles, posé à 3,62 m)
    a.boite(6.0, 1.1, 0.16, P.bois, R(0, y + 0.87, -2.12)).boite(5.98, 2.2, 0.14, P.blanc, R(0, y + 2.52, -2.12));
    for (const sg of [-1, 1]) a.boite(0.16, 1.1, 4.2, P.bois, R(sg * 2.92, y + 0.87, -0.05)).boite(0.14, 2.2, 4.18, P.blanc, R(sg * 2.92, y + 2.52, -0.05));
    for (const lx of [-2.98, -1.0, 1.0, 2.98]) a.boite(0.2, 3.3, 0.2, BN, R(lx, y + 1.97, 2.12));
    for (const lx of [-2.98, 2.98]) a.boite(0.2, 3.3, 0.2, BN, R(lx, y + 1.97, -2.14));
    a.boite(6.3, 0.24, 0.22, BN, R(0, y + 3.1, 2.12)).boite(6.0, 0.4, 0.12, P.blanc, R(0, y + 3.42, 2.1));
    // dedans : le sol, les étagères du fond pleines de choses, la table du milieu, une lampe
    a.boite(5.7, 0.04, 4.08, '#b9ab8c', R(0, y + 0.34, 0, { trait: false }));
    for (const h of [0.95, 1.45, 1.95]) a.boite(5.5, 0.04, 0.42, P.bois2, R(0, y + h, -1.84));
    for (const lx of [-2.75, -0.9, 0.9, 2.75]) a.boite(0.05, 1.9, 0.44, P.bois2, R(lx, y + 1.3, -1.84));
    for (let k = 0; k < 33; k++) {
      const etage = [0.97, 1.47, 1.97][k % 3], lx = -2.55 + Math.floor(k / 3) * 0.47 + 0.08 * hasard(k, 1), c = COUL[(k * 5) % COUL.length];
      if (k % 4 === 0) a.cylindre(0.07, 0.08, 0.3, 8, k % 8 ? '#3a5a3a' : '#5a3a2a', R(lx, y + etage + 0.17, -1.84));
      else a.boite(0.28, 0.14 + 0.12 * hasard(k, 2), 0.24, c, R(lx, y + etage + 0.1 + 0.06 * hasard(k, 2), -1.82));
    }
    // (des masques de kagura accrochés au mur du fond, au-dessus des étagères : Okame, la blanche, et un masque rouge)
    for (const [lx, c] of [[-1.6, '#f4efe6'], [-0.5, '#d8553a'], [0.6, '#f4efe6'], [1.7, '#d8553a']]) a.ovale(0.15, c, { ...R(lx, y + 2.55, -1.98), sz: 0.35, sy: 1.15 }, 10).ovale(0.02, '#2a2420', { ...R(lx - 0.05, y + 2.6, -1.93), trait: false }, 5).ovale(0.02, '#2a2420', { ...R(lx + 0.05, y + 2.6, -1.93), trait: false }, 5);
    a.boite(1.8, 0.75, 0.9, P.bois2, R(0, y + 0.72, -0.2));
    for (let k = 0; k < 8; k++) a.boite(0.3, 0.1 + 0.06 * (k % 3), 0.25, COUL[(k + 2) % COUL.length], R(-0.7 + (k % 4) * 0.47, y + 1.15 + 0.03 * (k % 3), -0.42 + Math.floor(k / 4) * 0.44));
    // (pendue au plafond, à 3,49 m)
    lanternePendue(a, R(0, 0, 0).x, y + 2.9, R(0, 0, 0).z, 7, '#f4f0e6', y + 3.49);
    lumieres.push({ ...R(0, 0, 0), y: y + 2.9, halo: 0.3, sol: y + 0.35, r: 3.0 });
    // dehors : l'étal sous l'auvent, ses marchandises (des boîtes, des pots, une corbeille)
    a.boite(4.6, 0.82, 0.9, P.bois2, R(0, y + 0.41, 2.86)).boite(4.7, 0.05, 1.0, BN, R(0, y + 0.845, 2.86));
    for (let k = 0; k < 14; k++) {
      const lx = -2.0 + (k % 7) * 0.66, lz = 2.62 + Math.floor(k / 7) * 0.44, c = COUL[(k * 3 + 1) % COUL.length];
      if (k === 3 || k === 10) a.cylindre(0.2, 0.15, 0.16, 10, '#b8925a', R(lx, y + 0.95, lz)).ovale(0.06, '#e8452e', R(lx - 0.05, y + 1.05, lz), 6).ovale(0.06, '#f2c443', R(lx + 0.06, y + 1.06, lz + 0.03), 6);
      else if (k % 4 === 1) a.cylindre(0.09, 0.1, 0.22, 8, c, R(lx, y + 0.98, lz));
      else a.boite(0.36, 0.1 + 0.07 * (k % 3), 0.28, c, R(lx, y + 0.92 + 0.035 * (k % 3), lz));
    }
    // (sa planche de dessous 2 cm plus courte à chaque bout : leurs bouts étaient dans le même plan, et se chevauchaient)
    a.boite(6.5, 0.1, 1.55, P.toit, R(0, y + 2.98, 2.9, { rx: 0.28, ordre: 'YXZ' })).boite(6.46, 0.05, 1.55, P.toitBord, R(0, y + 2.92, 2.905, { rx: 0.28, ordre: 'YXZ' }));
    // le toit : quatre pans de tuiles aux coins relevés, débordant de 90 cm sur les côtés et d'un mètre devant et derrière
    a.boite(6.14, 0.12, 4.48, BN, R(0, y + 3.55, -0.01));
    a.toitJapon(7.6, 6.3, 1.7, 0.18, { ...R(0, y + 3.62, -0.01), releve: 0.12, murs: { l: 3.0, p: 2.2, y: 0, c: P.blanc } });
    // le noren, les lanternes, l'enseigne
    for (const k of [-1, 0, 1]) a.boite(1.8, 0.62, 0.02, k ? '#2f4a7a' : '#b8402a', R(k * 1.92, y + 2.66, 2.26));
    ecrire(R(0, y, 2.28), { texte: 'おみやげ', fond: null, encre: '#f4ecd8', x: 0, y: 2.66, z: 0, l: 1.3, h: 0.36 });
    // (pendues au dessous de l'auvent, une planche penchée de 0,28 qui passe par 2,92 m en 2,905 ; un peu devant les poteaux
    // du coin, où elles entraient)
    for (const sg of [-1, 1]) {
      // (le style doux, 2026-12-27 : 10 cm plus en avant et un peu plus petites, pour la même raison)
      const zL = LAMPES ? 2.58 : 2.48, q = R(sg * 2.98, 0, zL), sous = y + 2.92 + (2.905 - zL) * Math.tan(0.28) - 0.026;
      lanternePendue(a, q.x, y + 2.6, q.z, LAMPES ? 7 : 8, '#d8402e', sous);
      lumieres.push({ x: q.x, y: y + 2.6, z: q.z, halo: 0.35, sol: y, r: 2.6 });
    }
    ecrire(R(0, y, 2.17), { texte: '高千穂 みやげ処', fond: '#3a2a20', encre: '#e8c86a', x: 0, y: 3.42, z: 0, l: 2.4, h: 0.32, cadre: true });
    // les deux bannières (nobori) sur leurs mâts, devant
    for (const [sg, c, texte] of [[-1, '#c8452e', '神楽せんべい'], [1, '#2f4a7a', '高千穂の地酒']]) {
      const q = R(sg * 2.45, 0, 4.05);
      a.cylindre(0.035, 0.035, 3.3, 6, '#d8d0c0', { x: q.x, y: y + 1.65, z: q.z }).boite(0.5, 2.0, 0.015, c, { ...R(sg * 2.45 + 0.27, 0, 4.05), y: y + 2.1, trait: false });
      ecrire({ ...R(sg * 2.45 + 0.27, 0, 4.06), y }, { texte, vertical: true, fond: null, encre: '#f8f4ea', x: 0, y: 2.1, z: 0.01, l: 0.3, h: 1.7 });
      // (le mât et le tissu, à hauteur de tête : la tête y entrait)
      const q2 = R(sg * 2.45 + 0.52, 0, 4.05);
      monde.mur(q.x, q.z, q2.x, q2.z, 0.3);
    }
    // le distributeur de boissons, contre le mur nord ; sa vitrine éclairée
    {
      a.boite(0.95, 1.85, 0.8, '#e9edf1', R(3.5, y + 0.925, 1.6)).boite(0.7, 0.62, 0.02, '#d7ecf6', R(3.5, y + 1.35, 2.01, { sorte: 'lampe', trait: false }));
      for (let k = 0; k < 8; k++) a.boite(0.07, 0.16, 0.02, COUL[k % COUL.length], R(3.5 - 0.28 + (k % 4) * 0.19, y + 1.2 + Math.floor(k / 4) * 0.28, 2.025, { trait: false }));
      lumieres.push({ ...R(3.5, 0, 2.6), y: y + 1.3, halo: 0.2, sol: y, r: 2.0, c: '#e8f4ff' });
      monde.cercle(R(3.5, 0, 1.6).x, R(3.5, 0, 1.6).z, 0.85);
    }
    // (2026-10-26, « je rentre dans le comptoir » : la boutique pleine s'arrêtait au bord de son socle et le mur de l'étal à
    // 6 cm de moins que son bord ; le corps du joueur y entrait de 20 à 30 cm. Maintenant 26 cm de plus tout autour, et le mur
    // de l'étal, sur son milieu, arrête le milieu du joueur 28 cm avant son bord)
    monde.surface(BOUTIQUE.x - 2.52, BOUTIQUE.x + 2.48, BOUTIQUE.z - 3.32, BOUTIQUE.z + 3.32, 5, { plein: true });
    monde.bloc(BOUTIQUE.x - 2.3, BOUTIQUE.x + 2.3, BOUTIQUE.z - 3.1, BOUTIQUE.z + 3.1, -1, 4.5);
    monde.mur(R(-2.0, 0, 2.86).x, R(-2.0, 0, 2.86).z, R(2.0, 0, 2.86).x, R(2.0, 0, 2.86).z, 0.78);
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- La place : bancs, lanternes, panneaux, arbres
  // (le texte d'un panneau regarde vers −z du panneau : ry tourné vers où l'on marche. 2026-10-26, « les deux panneaux à côté
  // du bassin sont à l'envers » : ceux de la cascade et des barques, sur le bord ouest, tournaient leur texte vers la gorge)
  const PANNEAUX = {
    cascade: { x: -12.6, z: 13.4, ry: PI / 2 - 0.3 },
    gorge: { x: 12.4, z: 68.6, ry: -PI / 2 + 0.3 },
    etang: { x: ETANG.x + 9.6, z: ETANG.z - 4.5, ry: -PI / 2 + 0.4 },
    barques: { x: -12.6, z: 20.2, ry: PI / 2 },
    kihachi: { x: KIHACHI.x - 1.4, z: KIHACHI.z + 3.9, ry: PI / 2 + 0.5 },
    yaritobi: { x: 9.6, z: -46.5, ry: PI / 2 + 0.6 },
    yasu: { x: YASU.x + YASU.rx + 1.6, z: YASU.z + 1.5, ry: PI * 0.8 },
    yohai: { x: YOHAI.x + 3.9, z: YOHAI.z + 1.9, ry: PI - 0.3 },
    meoto: { x: MEOTO.x + 3.4, z: MEOTO.z + 2.4, ry: -PI / 2 - 0.6 },
    tajikarao: { x: TAJIKARAO.x - 2.2, z: TAJIKARAO.z + 1.4, ry: PI + 0.9 },
  };
  {
    const a = atelier();
    for (const [id, p] of Object.entries(PANNEAUX)) {
      const y = terrain(p.x, p.z), b = panneau(atelier(), P, { ecrit: true });
      poser(b.fin(0, peinture), p.x, p.z, { y, ry: p.ry });
      ecrire({ x: p.x, y, z: p.z, ry: p.ry }, { ...PAPIER_PANNEAU, texte: TITRES_PANNEAUX[id], fond: '#fff8e8', encre: '#2a2420', lignes: 3 });
      // (le long de la planche et de son petit toit, 1,8 m de large : un cercle de 75 cm laissait la tête entrer par les bouts)
      const cx = Math.cos(p.ry) * 0.6, cz = -Math.sin(p.ry) * 0.6;
      monde.mur(p.x - cx, p.z - cz, p.x + cx, p.z + cz, 0.5);
    }
    // les bancs autour de l'étang, aux belvédères de la promenade, devant la scène du kagura
    banc(a, ETANG.x - 3, ETANG.z + 10.8, PI, 1.8);
    banc(a, ETANG.x - 10.6, ETANG.z + 1.5, -PI / 2 + 0.2, 1.8);
    banc(a, -13.4, 34, PI / 2 + 0.1, 1.6);
    banc(a, -13.6, -6, PI / 2, 1.6);
    // les lanternes de pierre de la place
    // (le style doux, 2026-12-27 : la première au bord du chemin, elle était dedans)
    for (const [x, z] of [[LAMPES ? -13.7 : -12.6, 4.6], [-12.4, 24.4], [-17.5, 40], [-17.6, 58], [-22, -2.4], [-33, 15], [-38.5, 3], [-21.5, 16]]) lanterne(a, x, z);
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }
  {
    // les érables de la place (rouges en automne : la carte postale de Takachiho), des cerisiers, un grand camphrier
    const a = atelier();
    // (celui du banc du grand-père, au nord de l'étang, était sur le banc : à 5,6 m de là)
    const ERABLES = [[-14.8, 1.5, 6.5], [-16.5, 30, 6.8], [-22, 23.5, 6.2], [-20, -8, 7.2], [-35.5, -2, 6.6], [-24.4, 18.6, 6.0], [-16, 48, 7.0], [-24, 55, 6.4], [-14.5, -18, 6.8], [-15, -40, 7.0]];
    for (const [x, z, h] of ERABLES) {
      a.arbreTouffu(x, z, h, [P.feuillage, P.herbeFonce, '#7aa848'], { y: terrain(x, z), sorte: 'houppierErable', caduc: true, large: 1.15 });
      monde.cercle(x, z, 0.52);
      noterArbre(x, z, h * 0.3);
    }
    for (const [x, z, h] of [[-44, 12, 7.2], [-46, 22, 6.6], [-26, 44, 6.8], [-36, 50, 7.0]]) {
      a.arbreTouffu(x, z, h, ['#6f9a4c', '#7aa654', '#668f46'], { y: terrain(x, z), sorte: 'houppierCerisier', caduc: true });
      monde.cercle(x, z, 0.52);
      noterArbre(x, z, h * 0.3);
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- Le jardin, derrière le restaurant des nouilles
  // (2026-10-25, « derrière la boutique de nouilles, ça paraît un peu vide ») Le champ de thé de Takachiho (son thé grillé au
  // chaudron, le kamairi-cha) : sept rangs taillés en dos rond, la cueilleuse et ses paniers ; un petit pavillon (azumaya)
  // et ses deux bancs ; des hortensias ; un vieux puits ; un bosquet de bambous ; une rangée de jizō sous leur abri, leurs
  // bavoirs et leurs bonnets rouges. Un seul objet : la caméra ne le dessine que s'il est devant elle
  {
    const a = atelier();
    // le champ de thé : les rangs, des haies basses aux bords arrondis, un peu bosselées
    for (let x = THE.x0; x <= THE.x1 + 0.01; x += THE.pas) {
      const L = THE.z1 - THE.z0, zc = (THE.z0 + THE.z1) / 2, gr = hasard(x, 3.7);
      // (des touffes : le rang bosselé tout du long, le dessus un peu aplati par la taille ; les jeunes pousses plus claires)
      a.piece(new THREE.CapsuleGeometry(0.5, L - 1.0, 4, 14, 14), P.the, {
        x, y: 0.28, z: zc, rx: PI / 2, sx: 1.08, sz: 1.2, sorte: 'persistant', graine: gr, nuance: 0.08,
        deformer: (px, py, pz) => {
          const k = 1 + 0.11 * Math.sin(py * 5.3 + px * 11 + gr * 6) * Math.cos(pz * 9.1 + py * 2.7) + 0.06 * Math.sin(py * 13.7 - pz * 7 + gr);
          return [px * k, py, Math.min(pz * k, 0.43 + 0.03 * Math.sin(py * 3 + px * 5))];
        },
        teinte: (px, py) => (py > 0.7 ? (hasard(px * 3.1, py * 7.7) < 0.45 ? P.theClair : P.the) : py > 0.4 ? P.the : P.theFonce),
      });
      monde.mur(x, THE.z0 + 0.35, x, THE.z1 - 0.35, 0.55);
    }
    // ses paniers de cueillette, posés au bout d'un rang ; la pancarte du champ
    for (const [px, pz] of [[-55.9, 24.2], [-56.5, 24.0]]) a.cylindre(0.2, 0.16, 0.34, 10, '#b8925a', { x: px, y: 0.17, z: pz, teinte: (qx, qy) => (Math.floor(qy * 18) % 2 ? '#b8925a' : '#a07a48') });
    {
      const R = repere(THE.x1 + 1.6, THE.z0 + 3.4, PI / 2);
      a.boite(0.1, 1.5, 0.1, P.boisFonce, R(0, 0.75, 0)).boite(0.5, 1.1, 0.04, '#e8dcc0', R(0, 1.05, 0.07));
      ecrire(R(0, 0, 0.095), { texte: '高千穂 釜炒り茶', vertical: true, fond: null, encre: '#2f5a2a', x: 0, y: 1.05, z: 0, l: 0.3, h: 0.98 });
      monde.cercle(R(0, 0, 0).x, R(0, 0, 0).z, 0.5);
    }
    // le pavillon : un dallage, quatre poteaux, un toit à quatre pans ; deux bancs (on peut s'y asseoir) ; une lanterne de
    // papier qui s'allume la nuit
    {
      const { x, z } = AZUMAYA, R = repere(x, z, 0);
      a.boite(3.4, 0.14, 3.4, P.pierre, R(0, 0.07, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        a.boite(0.16, 2.4, 0.16, P.bois, R(sx * 1.35, 0.14 + 1.2, sz * 1.35));
        monde.cercle(x + sx * 1.35, z + sz * 1.35, 0.36);
      }
      for (const sz of [-1, 1]) a.boite(3.0, 0.14, 0.1, P.boisFonce, R(0, 2.4, sz * 1.35));
      for (const sx of [-1, 1]) a.boite(0.1, 0.12, 3.0, P.boisFonce, R(sx * 1.35, 2.25, 0));
      a.toitJapon(4.0, 4.0, 1.25, 0.06, { ...R(0, 2.5, 0), releve: 0.14, murs: { l: 1.44, p: 1.44, y: -0.19, c: P.boisFonce } });
      // (la lanterne pendue à une traverse posée sur les deux poutres du milieu : elle flottait sous le toit)
      a.boite(0.1, 0.1, 2.76, P.boisFonce, R(0, 2.52, 0));
      lanternePendue(a, x, 2.15, z, 7, '#f4f0e6', 2.47);
      lumieres.push({ x, y: 2.15, z, halo: 0.35, sol: 0.14, r: 3.2 });
      banc(a, x + 0.95, z + 0.3, -PI / 2, 1.4);
      banc(a, x - 0.3, z - 0.95, 0, 1.4);
      monde.surface(x - 1.7, x + 1.7, z - 1.7, z + 1.7, 0.14, { sol: 'pierre' });
    }
    // des hortensias le long des chemins
    for (const [hx, hz, c] of [[-44.6, 27.4, '#6f7fd0'], [-48.6, 35.5, '#9a7ad6'], [-45.3, 38.7, '#6f7fd0'], [-49.6, 47.6, '#b97ac8'], [-52.6, 51.4, '#6f7fd0'], [-58.4, 16.2, '#9a7ad6']]) {
      a.buisson(hx, 0.36, hz, 0.58, P.herbeFonce, { touffu: true, sorte: 'buisson' });
      // (les boules de fleurs, posées sur le feuillage)
      for (let k = 0; k < 6; k++) { const t = k * 1.9 + hx, d = 0.18 + 0.22 * hasard(k, hz); a.ovale(0.15 + 0.04 * hasard(hx, k), c, { x: hx + Math.sin(t) * d, y: 0.62 + 0.1 * hasard(k, 2.2), z: hz + Math.cos(t) * d, trait: false }, 6); }
      monde.cercle(hx, hz, 0.75);
    }
    // le vieux puits : la margelle de pierre, l'eau sombre au fond, deux poteaux, un petit toit, la poulie, la corde, le seau
    {
      const { x, z } = PUITS;
      // (creux : le mur dehors, le mur dedans retourné, la margelle par-dessus, l'eau sombre en bas)
      a.piece(new THREE.CylinderGeometry(0.72, 0.76, 0.75, 16, 1, true), P.pierre, { x, y: 0.375, z, teinte: (px, py, pz) => TONS_PIERRE[Math.floor(Math.atan2(px - x, pz - z) * 2.5 + 8 + Math.floor(py * 4)) % 4] })
        .piece(new THREE.CylinderGeometry(0.6, 0.6, 0.74, 16, 1, true), P.pierreFonce, { x, y: 0.39, z, sx: -1, trait: false })
        .cylindre(0.6, 0.6, 0.02, 16, '#24302e', { x, y: 0.28, z, trait: false })
        .piece(new THREE.TorusGeometry(0.66, 0.08, 6, 18), P.pierreFonce, { x, y: 0.76, z, rx: PI / 2 });
      for (const sg of [-1, 1]) a.boite(0.12, 2.1, 0.12, P.bois, { x: x + sg * 0.85, y: 1.05, z });
      a.boite(1.9, 0.1, 0.1, P.boisFonce, { x, y: 1.95, z }).pignon(2.3, 0.45, 1.5, P.toit, { x, y: 2.05, z })
        .cylindre(0.1, 0.1, 0.06, 10, P.boisFonce, { x, y: 1.82, z, rz: PI / 2 })
        .baton([x, 1.78, z], [x, 1.05, z], 0.012, '#c9a65a', 4)
        .cylindre(0.13, 0.11, 0.24, 10, P.bois2, { x, y: 0.94, z });
      monde.cercle(x, z, 0.95);
    }
    // le bosquet de bambous : des tiges hautes, vert tendre, rayées de nœuds ; des touffes de feuilles en haut
    {
      const { x: bx, z: bz, r } = BAMBOUS;
      for (let k = 0; k < 64; k++) {
        const t = k * 2.39996, d = r * Math.sqrt((k + 0.5) / 64) * (0.92 + 0.16 * hasard(k, 1.1)), x = bx + Math.sin(t) * d, z = bz + Math.cos(t) * d;
        if (surLaLigne(CHEMINS_JARDIN[3], x, z).d < 1.0) continue;
        const h = 7.5 + 4 * hasard(k, 2.3), rb = 0.05 + 0.025 * hasard(k, 3.1), penche = [(hasard(k, 4.4) - 0.5) * 0.5, (hasard(k, 5.5) - 0.5) * 0.5];
        a.fut([x, -0.1, z], [x + penche[0], h, z + penche[1]], rb, rb * 0.6, '#8fb35a', 6, { teinte: (px, py) => (Math.floor(py * 2.6) % 2 ? '#8fb35a' : '#7a9f4a') });
        for (const f of [0.68, 0.8, 0.93]) {
          const sg = (k + Math.round(f * 10)) % 2 ? 1 : -1;
          a.houppe(0.7 + 0.35 * hasard(k, f), f > 0.9 ? '#9ac25e' : '#86b452', { x: x + penche[0] * f + sg * 0.45, y: h * f, z: z + penche[1] * f + sg * 0.2, sy: 0.55, sorte: 'persistant', bosses: 0.3 }, 0);
        }
        // (la tige, et le corps du joueur : avec 14 cm, les tiges lui passaient à travers ; 2026-10-26)
        monde.cercle(x, z, 0.3);
      }
    }
    // l'abri des jizō : une banquette de pierre, cinq jizō (le crâne lisse, les mains jointes, le bavoir et le bonnet rouges),
    // un petit toit de bois sur deux poteaux, une lanterne
    {
      const { x, z } = JIZO, R = repere(x, z, PI / 2);
      a.boite(4.0, 0.3, 0.8, P.pierreFonce, R(0, 0.15, 0));
      for (let k = 0; k < 5; k++) {
        const lx = -1.6 + k * 0.8, s = 0.92 + 0.12 * hasard(k, 7.3), q = R(lx, 0, 0);
        a.cylindre(0.13 * s, 0.17 * s, 0.5 * s, 10, P.pierre, { x: q.x, y: 0.3 + 0.25 * s, z: q.z })
          .ovale(0.13 * s, P.pierre, { x: q.x, y: 0.3 + 0.61 * s, z: q.z, sy: 1.05 }, 10)
          .ovale(0.05 * s, P.pierreFonce, { ...R(lx, 0.3 + 0.42 * s, 0.14 * s), sx: 1.4, sz: 0.8 }, 6)
          .cone(0.17 * s, 0.26 * s, 10, '#d8402e', { ...R(lx, 0.3 + 0.36 * s, 0.035), sz: 0.45, rx: -0.12, ordre: 'YXZ' })
          .dome(0.135 * s, '#d8402e', { x: q.x, y: 0.3 + 0.63 * s, z: q.z, sy: 0.85 });
      }
      for (const sg of [-1, 1]) { a.boite(0.1, 1.82, 0.1, P.boisFonce, R(sg * 2.15, 0.91, -0.45)); monde.cercle(R(sg * 2.15, 0, -0.45).x, R(sg * 2.15, 0, -0.45).z, 0.32); }
      a.boite(4.6, 0.08, 1.3, P.toit, R(0, 1.72, -0.1, { rx: 0.18, ordre: 'YXZ' }));
      lanterne(a, ...[R(2.7, 0, 0.6)].map((q) => [q.x, q.z])[0]);
      monde.mur(R(-2.0, 0, 0).x, R(-2.0, 0, 0).z, R(2.0, 0, 0).x, R(2.0, 0, 0).z, 0.45);
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- La promenade (rive est)
  {
    const a = atelier();
    // la pierre de force du démon Kihachi (鬼八の力石) : un énorme bloc de basalte arrondi par le temps, deux cents tonnes,
    // posé au bord du chemin ; la corde sacrée qui en fait le tour, ses papiers du côté du chemin et des touffes de paille ;
    // la mousse dessus, des fougères et des pierres à son pied (refaite le 2026-10-25 : c'était un rocher plat et anguleux,
    // la corde posée dessus)
    {
      const K = KIHACHI, rk = 1.6, ryK = 0.55, yc = RIVE_E - 0.1 + rk * 0.62;
      const surf = rocherSculpte(a, K.x, yc, K.z, rk, { sx: 1.42, sy: 1.0, sz: 1.18, ry: ryK, graine: 3.7 });
      const lat = (t) => 0.27 + 0.07 * Math.sin(t + 0.9);
      const tour = [];
      for (let k = 0; k < 32; k++) { const t = (k / 32) * 2 * PI; tour.push(surf(Math.sin(t), lat(t), Math.cos(t), 0.06)); }
      cordeFermee(a, tour, 0.075);
      // (les papiers et les touffes du côté du chemin, à l'ouest : t = −2,1 dans le repère de la pierre)
      for (const t of [-2.6, -2.25, -1.9, -1.55]) { const [px, py, pz] = surf(Math.sin(t), lat(t), Math.cos(t), 0.14); shide(a, px, py - 0.07, pz, t + ryK, 2); }
      for (const t of [-2.78, -2.08, -1.38]) { const [px, py, pz] = surf(Math.sin(t), lat(t), Math.cos(t), 0.13); touffePaille(a, px, py - 0.05, pz, 0.34); }
      for (let k = 0; k < 8; k++) {
        const t = 0.3 + k * 0.78 + hasard(k, 1.3) * 0.35, [px, , pz] = surf(Math.sin(t), -0.5, Math.cos(t), 0.3);
        if (k % 2) a.rocher(px, terrain(px, pz) + 0.06, pz, 0.2 + 0.12 * hasard(k, 2), P.basalte);
        else a.houppe(0.36 + 0.14 * hasard(k, 3), k % 4 ? P.fougere : P.mousseRocheFonce, { x: px, y: terrain(px, pz) + 0.16, z: pz, sy: 0.6, sorte: 'persistant' }, 1);
      }
      // (tout autour, à sa taille, des murs qui suivent sa forme 45 cm plus loin que sa surface : le corps du joueur, et les
      // papiers et les touffes qui pendent. Avant le 2026-10-26, deux cercles de 1,75 m le long de sa grande longueur : de
      // côté, sa panse, plus large, entrait dans la tête de qui passait)
      const anneauK = [];
      for (let k = 0; k < 24; k++) { const t = (k / 24) * 2 * PI, [px, , pz] = surf(Math.sin(t), 0, Math.cos(t), 0.3); anneauK.push([px, pz]); }
      anneauK.forEach(([px, pz], k) => { const [qx, qz] = anneauK[(k + 1) % 24]; monde.mur(px, pz, qx, qz, 0.15); });
    }
    // les bancs des belvédères
    banc(a, 12.0 + 3.2, VUE_CASCADE.z + 2.2, -PI / 2, 1.8);
    banc(a, 14.2, -36, -PI / 2 + 0.2, 1.6);
    banc(a, 13.4, 40, -PI / 2, 1.8);
    // (le style doux, 2026-12-27 : les deux premières dans l'herbe, au bord ; elles étaient au milieu du chemin)
    for (const [x, z] of [[LAMPES ? 15.4 : 13.2, 6.4], [LAMPES ? 14.6 : 12.8, 52], [14.6, -24], [11.8, -52]]) lanterne(a, x, z);
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- Le sanctuaire du mythe de la grotte céleste
  // (inspiré du sanctuaire d'Amanoiwato et de celui de Takachiho : du bois brut, des toits d'écorce de cyprès, les bois
  // croisés et les rondins dorés du faîte) Une allée du sud au nord : le grand torii, les cèdres, le pavillon de prière ;
  // à l'ouest, la scène du kagura et les cèdres mariés ; près de l'entrée, la statue de Tajikarao et le bassin des
  // ablutions ; au nord, au bord de la pente, le lieu de prière face à la grotte d'Amaterasu
  {
    const a = atelier(), y = 0, B = P.boisBrut, BF = P.boisBrutFonce, ECORCE = '#8a7058', ECORCE2 = '#7a6250';
    /**
     * Un toit à deux pans d'écorce de cyprès (L le long du faîtage, en x local ; Pp de profondeur ; pente) dans le repère R,
     * posé sur ses appuis : son dessous passe à yA au-dessus des poutres qui le portent, à zA de part et d'autre du faîtage.
     * Ses rives de bois, son faîtage, et, si chigi, les bois croisés aux deux bouts et les rondins dorés ; pignon : { x, y0 },
     * les deux pignons en x = ±x, des planches qui ferment le triangle sous le toit depuis y0 (yA par défaut), une entrait et
     * un poinçon foncés devant. (2026-10-26, « les toits du sanctuaire et du petit bâtiment à côté ont l'air de flotter, il
     * faut les raccrocher à la surface d'en dessous » : le bas de leur pente était posé à la hauteur du haut des poutres ; au
     * droit des poutres, leur dessous passait 30 à 40 cm au-dessus, et sous le faîtage on voyait le ciel par un grand
     * triangle vide)
     */
    const toitEcorce = (R, L, Pp, yA, zA, pente = 0.55, chigi = true, pignon = null) => {
      const demi = Pp / 2 / Math.cos(pente), haut = (Pp / 2) * Math.tan(pente);
      // (le dessous, sous la ligne de la pente : la plaque d'écorce sombre, sous la grosse)
      const dv = Math.max(0.13, 0.15 * Math.cos(pente) + 0.025) / Math.cos(pente), yb = yA - (Pp / 2 - zA) * Math.tan(pente) + dv;
      if (pignon) {
        // (un pentagone épais de 8 cm : le bas sur les poutres, les côtés jusqu'au toit, 15 mm en deçà de l'appui (pas dans le
        // plan de la face des poutres), le haut 3 cm dans le toit)
        const { x: xg, y0 = yA } = pignon, yS = yb + haut - dv + 0.03, ep = 0.04, zG = zA - 0.015;
        const C5 = [[-zG, y0], [zG, y0], [zG, yA + 0.03], [0, yS], [-zG, yA + 0.03]], cy = (y0 + yS) / 2;
        for (const e of [-1, 1]) {
          const pos = [], P3 = (k, dx) => { const q = R(e * xg + dx, C5[k][1], C5[k][0]); return [q.x, q.y, q.z]; }, nx = R(1, 0, 0).x - R(0, 0, 0).x, nz = R(1, 0, 0).z - R(0, 0, 0).z;
          for (const s of [-1, 1]) for (const [i, j, k] of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) triangle(pos, P3(i, s * ep), P3(j, s * ep), P3(k, s * ep), [s * nx, 0, s * nz]);
          for (let k = 0; k < 5; k++) {
            const [za, ya] = C5[k], [zb, yb2] = C5[(k + 1) % 5], o = R(0, 0, (za + zb) / 2), c0 = R(0, 0, 0);
            const n = [o.x - c0.x, (ya + yb2) / 2 - cy, o.z - c0.z];
            triangle(pos, P3(k, -ep), P3((k + 1) % 5, -ep), P3((k + 1) % 5, ep), n);
            triangle(pos, P3(k, -ep), P3((k + 1) % 5, ep), P3(k, ep), n);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          a.piece(g, B, { nuance: 0.04 });
          // (l'entrait et le poinçon, devant le pignon, 5 mm en avant de ses planches)
          a.boite(0.06, 0.16, zA * 1.9, BF, R(e * (xg + ep + 0.035), y0 + 0.1, 0)).boite(0.06, yS - 0.1 - (y0 + 0.18), 0.14, BF, R(e * (xg + ep + 0.035), (yS - 0.1 + y0 + 0.18) / 2, 0));
        }
      }
      for (const s of [-1, 1]) {
        a.boite(L, 0.26, demi + 0.1, ECORCE, R(0, yb + haut / 2, s * Pp / 4, { rx: s * pente, ordre: 'YXZ' }))
          .boite(L + 0.04, 0.05, demi + 0.12, ECORCE2, R(0, yb + haut / 2 - 0.15, s * Pp / 4 + s * 0.004, { rx: s * pente, ordre: 'YXZ' }));
        // les rives (des planches au bout des pans ; celles d'un pan 12 mm plus épaisses : celles des deux pans se croisent sous
        // le faîtage, et leurs faces étaient dans le même plan)
        for (const e of [-1, 1]) a.boite(0.08 + (s > 0 ? 0.012 : 0), 0.34, demi + 0.14, BF, R(e * (L / 2 + 0.04), yb + haut / 2, s * Pp / 4, { rx: s * pente, ordre: 'YXZ' }));
      }
      a.boite(L + 0.3, 0.3, 0.42, BF, R(0, yb + haut + 0.1, 0));
      if (!chigi) return;
      for (const e of [-1, 1]) {
        for (const s of [-1, 1]) a.boite(0.1, 1.4, 0.14, BF, R(e * (L / 2 + 0.05), yb + haut + 0.55, s * 0.28, { rx: s * 0.55, ordre: 'YXZ' }));
        a.boite(0.12, 0.12, 0.12, P.or, R(e * (L / 2 + 0.05), yb + haut + 1.18, 0.62)).boite(0.12, 0.12, 0.12, P.or, R(e * (L / 2 + 0.05), yb + haut + 1.18, -0.62));
      }
      const n = Math.max(3, Math.round(L / 1.5));
      for (let k = 0; k < n; k++) {
        const lx = -L / 2 + 0.8 + (k * (L - 1.6)) / (n - 1);
        a.cylindre(0.15, 0.15, 0.9, 10, BF, R(lx, yb + haut + 0.36, 0, { rx: PI / 2 })).cylindre(0.155, 0.155, 0.06, 10, P.or, R(lx, yb + haut + 0.36, 0.45, { rx: PI / 2 }));
      }
    };
    // le grand torii de bois brut, à l'entrée de l'allée (tourné vers le sud, d'où l'on arrive du pont)
    {
      const R = repere(TORII.x, TORII.z, 0);
      for (const s of [-1, 1]) a.cylindre(0.26, 0.3, 5.4, 12, B, R(s * 2.3, y + 2.7, 0)).cylindre(0.36, 0.36, 0.3, 12, BF, R(s * 2.3, y + 0.15, 0));
      a.boite(6.6, 0.42, 0.5, B, R(0, y + 5.25, 0)).boite(5.4, 0.3, 0.3, B, R(0, y + 4.4, 0)).boite(0.3, 0.86, 0.26, BF, R(0, y + 4.82, 0));
      a.shimenawa([R(-2.2, 0, 0.12), R(0, 0, 0.14), R(2.2, 0, 0.12)].map((q, i) => [q.x, y + 4.05 - (i === 1 ? 0.22 : 0), q.z]), 0.07, [R(-1, 0, 0.14), R(1, 0, 0.14)].map((q) => [q.x, y + 3.85, q.z]));
      for (const s of [-1, 1]) monde.cercle(R(s * 2.3, 0, 0).x, R(s * 2.3, 0, 0).z, 0.56);
    }
    // l'allée : des dalles, les grands cèdres de part et d'autre, les lanternes
    for (let z = TORII.z - 3; z > HAIDEN.z + 5.5; z -= 4.2) {
      for (const s of [-1, 1]) {
        const x = TORII.x + s * 4.6 + (hasard(z, s) - 0.5) * 0.6, h = 16 + 6 * hasard(z * 1.3, s);
        a.sugi(x, z, h, { y: terrain(x, z), vert: P.cedre, vertFonce: P.cedreFonce, tronc: '#5e4030', rTronc: 0.55 });
        monde.cercle(x, z, 0.75);
        noterArbre(x, z, 2.2);
      }
    }
    for (let z = TORII.z - 5; z > HAIDEN.z + 6; z -= 5.6) for (const s of [-1, 1]) lanterne(a, TORII.x + s * 2.7, z);
    // le pavillon de prière (haiden), tourné vers le sud : le soubassement de pierre, l'estrade, les poteaux, les parois de
    // planches, le toit d'écorce ; devant, le rideau blanc, la cloche et sa corde, le tronc des offrandes ; à côté, les
    // tonneaux de saké offerts
    {
      const R = repere(HAIDEN.x, HAIDEN.z, 0);
      // (le plancher jusqu'au bord de l'estrade où l'on marche, 3,6 m devant : à 3,4 m, on flottait 12 cm au-dessus de la pierre)
      a.boite(9.6, 0.7, 7.4, P.pierre, R(0, y + 0.35, 0)).boite(9.0, 0.12, 7.2, B, R(0, y + 0.76, 0));
      for (const lx of [-4.2, -1.4, 1.4, 4.2]) for (const lz of [-3.1, 3.1]) a.cylindre(0.17, 0.17, 3.0, 10, B, R(lx, y + 2.3, lz));
      a.boite(8.8, 2.3, 0.14, BF, R(0, y + 1.95, -3.1)).boite(0.14, 2.3, 6.2, BF, R(-4.3, y + 1.95, 0)).boite(0.14, 2.3, 6.2, BF, R(4.3, y + 1.95, 0));
      a.boite(9.2, 0.3, 7.0, BF, R(0, y + 3.8, 0));
      toitEcorce(R, 10.4, 8.6, y + 3.95, 3.5, 0.52, true, { x: 4.45 });
      // les marches de bois devant l'estrade
      for (let k = 0; k < 2; k++) a.boite(3.2, 0.26, 0.42, B, R(0, y + 0.13 + k * 0.26, 3.9 + (1 - k) * 0.42));
      a.boite(4.0, 0.9, 0.03, '#f4f0e6', R(0, y + 3.25, 3.2));
      ecrire(R(0, y, 3.22), { texte: '天岩戸', fond: null, encre: '#7a1e1a', x: 0, y: 3.25, z: 0.01, l: 1.3, h: 0.5 });
      // la cloche (鈴, suzu) et sa corde (2026-10-26, « je sais pas trop ce que c'est au milieu, l'espèce de lampadaire avec
      // le truc jaune » : une boule d'or à facettes sur un bâton blanc, sans rien qui la tienne). La cloche de laiton, ronde,
      // fendue en bas, son jonc au milieu, son anneau, pendue à la poutre par un cordon rouge, juste sous le rideau ; sa
      // grosse corde tressée de rouge, de blanc et de violet, nouée en bas, sa frange
      {
        const rb = 0.21, cb = R(0, 0, 3.46), by = y + 2.57, ORB = '#b8892e';
        const PROFIL = [[0.001, -0.96], [0.34, -0.9], [0.62, -0.74], [0.84, -0.47], [0.89, -0.37], [0.99, -0.1], [1.0, 0.02], [0.96, 0.26], [0.84, 0.52], [0.63, 0.77], [0.36, 0.93], [0.001, 0.99]];
        // (24 côtés : à 18, de près, sa silhouette était à facettes)
        a.piece(new THREE.LatheGeometry(PROFIL.map(([r, h]) => new THREE.Vector2(r * rb, h * rb)), 24), P.or, {
          x: cb.x, y: by, z: cb.z,
          // (la fente : une bande sombre en bas, devant et derrière)
          teinte: (px, py) => (py > by - 0.47 * rb && py < by - 0.37 * rb && Math.abs(px - cb.x) < 0.62 * rb ? '#3a2614' : P.or),
        })
          .piece(new THREE.TorusGeometry(rb * 1.0, 0.011, 5, 24), ORB, { x: cb.x, y: by + 0.02 * rb, z: cb.z, rx: PI / 2 })
          .cylindre(0.028, 0.034, 0.04, 8, ORB, { x: cb.x, y: by + rb + 0.012, z: cb.z })
          .piece(new THREE.TorusGeometry(0.03, 0.009, 5, 10), ORB, { x: cb.x, y: by + rb + 0.06, z: cb.z })
          .baton([cb.x, by + rb + 0.085, cb.z], [cb.x, y + 3.66, cb.z], 0.011, '#9a2a22', 5, { trait: false })
          .boite(0.07, 0.02, 0.07, '#3a3236', { x: cb.x, y: y + 3.645, z: cb.z, trait: false });
        // la corde : trois brins tressés (des bandes qui tournent autour d'elle), de la cloche à 1,05 m au-dessus de l'estrade
        const yb = by - 0.96 * rb, cbas = R(0.01, 0, 3.5);
        const pts = [[cb.x, yb + 0.02, cb.z], [cb.x + 0.008, yb - 0.42, cb.z + 0.012], [cb.x - 0.006, yb - 0.85, cb.z + 0.03], [cbas.x, y + 1.08, cbas.z]];
        const TRESSE = ['#c8302c', '#f4efe6', '#6a3a8a'];
        // (on se tient sous elle en haut des marches : le corps à 30 cm de la corde)
        monde.cercle(cb.x, cb.z + 0.02, 0.34);
        a.tube(pts, 0.05, TRESSE[0], {
          cotes: 9, pas: 40, nuance: 0.03,
          teinte: (px, py, pz) => TRESSE[Math.floor((Math.atan2(pz - cb.z, px - cb.x) / (2 * PI)) * 3 + py * 7 + 30) % 3],
        });
        // le nœud, et la frange qui pend en dessous
        a.piece(new THREE.TorusGeometry(0.052, 0.026, 6, 12), '#c8302c', { x: cbas.x, y: y + 1.1, z: cbas.z, rx: PI / 2 })
          .cone(0.08, 0.24, 9, '#c8302c', { x: cbas.x, y: y + 0.96, z: cbas.z, teinte: (px, py, pz) => TRESSE[Math.floor((Math.atan2(pz - cbas.z, px - cbas.x) / (2 * PI)) * 9 + 30) % 3] });
      }
      a.boite(1.6, 0.6, 0.7, P.boisFonce, R(0, y + 0.3, 4.95)).boite(1.5, 0.05, 0.62, '#3a2a20', R(0, y + 0.62, 4.95, { trait: false }));
      ecrire(R(0, y, 5.31), { texte: '奉納', fond: null, encre: '#f4ecd8', x: 0, y: 0.3, z: 0, l: 0.6, h: 0.3 });
      for (let k = 0; k < 6; k++) {
        const lx = 5.4 + (k % 3) * 0.72, ly = k < 3 ? 0.36 : 1.08, lz = 1.6 - (k < 3 ? 0 : 0.36);
        a.cylindre(0.33, 0.33, 0.7, 12, '#f4efe6', R(lx, y + ly, lz, { rx: PI / 2 })).cylindre(0.335, 0.335, 0.08, 12, '#2f4a7a', R(lx, y + ly, lz + 0.28, { rx: PI / 2 }));
      }
      // (2026-10-25) la balustrade autour de l'estrade, sauf devant les marches ; les deux chiens-lions de pierre, la gueule
      // ouverte et fermée (a-un), sur leurs socles, de part et d'autre de l'escalier
      for (const sg of [-1, 1]) {
        for (const [ax, az, bx, bz] of [[sg * 4.62, -3.5, sg * 4.62, 3.62], [sg * 4.62, 3.62, sg * 1.7, 3.62]]) {
          const A = R(ax, 0, az), B2 = R(bx, 0, bz), l = Math.hypot(B2.x - A.x, B2.z - A.z), n = Math.max(2, Math.round(l / 0.9));
          a.baton([A.x, y + 1.42, A.z], [B2.x, y + 1.42, B2.z], 0.04, B, 6).baton([A.x, y + 1.1, A.z], [B2.x, y + 1.1, B2.z], 0.025, B, 5);
          for (let k = az > 0 ? 1 : 0; k <= n; k++) a.boite(0.08, 0.66, 0.08, BF, { x: A.x + (B2.x - A.x) * k / n, y: y + 1.12, z: A.z + (B2.z - A.z) * k / n });
        }
        // (elle descend le long des marches, ses poteaux plantés à côté : 2026-11-03, on sortait des marches par le côté, ou on les longeait, et on restait coincé pour de bon dans le mur d'en bas)
        {
          const A = R(sg * 1.7, 0, 3.62), B2 = R(sg * 1.7, 0, 4.5);
          a.baton([A.x, y + 1.42, A.z], [B2.x, y + 0.86, B2.z], 0.04, B, 6).baton([A.x, y + 1.1, A.z], [B2.x, y + 0.54, B2.z], 0.025, B, 5);
          for (const t of [0.52, 1]) { const h = 1.45 - 0.56 * t, zp = A.z + (B2.z - A.z) * t; a.boite(0.08, h + 0.1, 0.08, BF, { x: A.x, y: y + (h - 0.1) / 2, z: zp }); }
        }
        const q = R(sg * 2.9, 0, 6.1);
        a.boite(0.9, 0.95, 0.9, P.pierreFonce, { x: q.x, y: y + 0.475, z: q.z }).boite(0.98, 0.1, 0.98, P.pierre, { x: q.x, y: y + 1.0, z: q.z });
        const Kr = repere(q.x, q.z, -sg * 0.35), K = (lx, ly, lz, o = {}) => ({ ...Kr(lx, 0, lz, o), y: y + 1.05 + ly, ordre: 'YXZ' });
        a.ovale(0.26, P.pierre, { ...K(0, 0.3, -0.05), sx: 0.8, sy: 1.15, sz: 1.0 }, 10)
          .ovale(0.22, P.pierre, { ...K(0, 0.7, 0.08), sx: 1.0, sy: 0.95, sz: 0.92 }, 10)
          .ovale(0.17, P.pierreFonce, { ...K(0, 0.64, 0.02), sx: 1.35, sy: 1.0, sz: 0.9 }, 8)
          .boite(0.16, 0.08, 0.14, sg < 0 ? '#5a5048' : P.pierre, K(0, 0.6, 0.27))
          .ovale(0.04, '#2a2420', { ...K(-0.08, 0.76, 0.27), trait: false }, 5).ovale(0.04, '#2a2420', { ...K(0.08, 0.76, 0.27), trait: false }, 5);
        for (const s3 of [-1, 1]) a.boite(0.1, 0.36, 0.12, P.pierre, K(s3 * 0.13, 0.18, 0.14)).cone(0.06, 0.16, 5, P.pierreFonce, K(s3 * 0.12, 0.92, 0.0, { rx: -0.4 }));
        a.cone(0.09, 0.32, 6, P.pierreFonce, K(0, 0.25, -0.33, { rx: -2.3 }));
        monde.cercle(q.x, q.z, 0.85);
      }
      monde.surface(HAIDEN.x - 4.5, HAIDEN.x + 4.5, HAIDEN.z - 3.4, HAIDEN.z + 3.6, 0.82, { sol: 'bois' });
      // (la pente des marches passe par le milieu du dessus de chacune : elle allait 10 cm sous la plus basse)
      monde.rampe(HAIDEN.x - 1.6, HAIDEN.x + 1.6, HAIDEN.z + 3.42, HAIDEN.z + 4.74, 'z', 0.82, 0.0, { sol: 'bois' });
      // (le dedans est fermé : on prie devant)
      monde.surface(HAIDEN.x - 4.4, HAIDEN.x + 4.4, HAIDEN.z - 3.3, HAIDEN.z + 2.9, 9, { plein: true });
      monde.bloc(HAIDEN.x - 4.5, HAIDEN.x + 4.5, HAIDEN.z - 3.4, HAIDEN.z + 3.0, -1, 8);
      monde.surface(HAIDEN.x + 4.8, HAIDEN.x + 7.45, HAIDEN.z + 0.65, HAIDEN.z + 2.25, 3, { plein: true });
      // (2026-10-26, « je rentre dans les surfaces » : d'en bas, on s'arrêtait au bord du plancher, 30 cm à l'intérieur du
      // soubassement de pierre, le corps dedans ; sur l'estrade, au bord, la tête dans la balustrade et dans les poteaux)
      // au sol, le long du soubassement, sauf devant les marches, et le long de leurs côtés
      const murR = (ax, az, bx, bz, r, bas, haut) => { const A = R(ax, 0, az), B2 = R(bx, 0, bz); monde.mur(A.x, A.z, B2.x, B2.z, r, bas, haut); };
      murR(-4.8, -3.7, 4.8, -3.7, 0.3, -1, 0.5);
      for (const sg of [-1, 1]) {
        murR(sg * 4.8, -3.7, sg * 4.8, 3.7, 0.3, -1, 0.5);
        murR(sg * 4.8, 3.7, sg * 1.65, 3.7, 0.3, -1, 0.5);
        // (le long des marches : de bas en haut. Un mur qui s'arrête à mi-hauteur à côté d'une pente est un piège : on y entre en la descendant)
        murR(sg * 1.65, 3.62, sg * 1.65, 4.53, 0.33, -1, 3);
        // sur l'estrade : la balustrade, les poteaux de devant
        murR(sg * 4.62, -3.5, sg * 4.62, 3.62, 0.3, 0.5, 3);
        murR(sg * 4.62, 3.62, sg * 1.7, 3.62, 0.3, 0.5, 3);
        for (const lx of [1.4, 4.2]) monde.cercle(R(sg * lx, 0, 3.1).x, R(sg * lx, 0, 3.1).z, 0.42, 0.5, 3);
      }
      // (le tronc des offrandes, 1,6 m de large : un cercle de 60 cm laissait entrer dans ses bouts)
      murR(-0.45, 4.95, 0.45, 4.95, 0.6);
      // (les lanternes, pendues sous la poutre du devant, à 3,65 m : elles flottaient au bord du toit, sans attache ;
      // 2026-10-26, « dans le temple, il y a les lanternes qui volent »)
      for (const s of [-1, 1]) {
        const q = R(s * 3, 0, 3.38);
        lanternePendue(a, q.x, y + 3.05, q.z, 9, '#f4f0e6', y + 3.65);
        lumieres.push({ ...q, y: y + 3.05, halo: 0.4, sol: y, r: 3.4 });
      }
    }
    // le sanctuaire principal (honden), derrière le pavillon, dans sa clôture de planches
    {
      const R = repere(HAIDEN.x, HAIDEN.z - 9, 0);
      a.boite(4.6, 0.9, 4.0, P.pierre, R(0, y + 0.45, 0)).boite(3.6, 2.2, 3.0, B, R(0, y + 2.0, 0)).boite(1.2, 1.6, 0.05, P.or, R(0, y + 1.8, 1.53));
      // (ses poteaux d'angle et la ceinture de poutres où repose le toit)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.boite(0.2, 2.28, 0.2, BF, R(sx * 1.8, y + 2.06, sz * 1.5));
      a.boite(3.84, 0.23, 3.24, BF, R(0, y + 3.205, 0));
      toitEcorce(R, 5.2, 4.6, y + 3.32, 1.62, 0.62, true, { x: 1.85 });
      for (let k = -9; k <= 9; k++) for (const s of [-1, 1]) a.boite(0.16, 1.4, 0.06, BF, R(k * 0.34, y + 0.7, s * 3.4));
      for (let k = -9; k <= 9; k++) for (const s of [-1, 1]) a.boite(0.06, 1.4, 0.16, BF, R(s * 3.2, y + 0.7, k * 0.36));
      monde.surface(HAIDEN.x - 3.5, HAIDEN.x + 3.5, HAIDEN.z - 12.7, HAIDEN.z - 5.3, 6, { plein: true });
    }
    // la scène du kagura (神楽殿) : un pavillon ouvert sur une estrade, tourné vers l'est (le public, sur l'allée), son fond
    // peint, les papiers découpés (hori-mono) pendus au bord du toit, la corde sacrée, des lanternes rouges
    {
      const R = repere(KAGURA.x, KAGURA.z, PI / 2);
      // (le plancher 1 cm plus court que la paroi du fond : leurs bouts étaient dans le même plan, aux deux coins du fond)
      a.boite(8.4, 1.0, 6.4, B, R(0, y + 0.5, 0)).boite(7.98, 0.08, 6.0, '#d8b88a', R(0, y + 1.04, 0));
      for (const lx of [-3.8, 3.8]) for (const lz of [-2.8, 2.8]) a.cylindre(0.16, 0.16, 3.4, 10, B, R(lx, y + 2.7, lz));
      a.boite(8.0, 2.6, 0.12, BF, R(0, y + 2.3, -2.95));
      // (les poutres en haut des poteaux, où repose le toit)
      for (const s of [-1, 1]) a.boite(8.2, 0.26, 0.24, BF, R(0, y + 4.3, s * 2.8)).boite(0.24, 0.26, 5.8, BF, R(s * 3.8, y + 4.31, 0));
      toitEcorce(R, 9.6, 7.6, y + 4.43, 2.92, 0.48, false, { x: 3.85 });
      ecrire(R(0, y, -2.88), { texte: '', fond: null, dessin: fondKagura, x: 0, y: 2.6, z: 0, l: 7.6, h: 2.4 });
      a.shimenawa([R(-3.8, 0, 2.95), R(0, 0, 3.0), R(3.8, 0, 2.95)].map((q, i) => [q.x, y + 3.95 - (i === 1 ? 0.2 : 0), q.z]), 0.07, [-2.6, -1.3, 0, 1.3, 2.6].map((dx) => { const q = R(dx, 0, 3.0); return [q.x, y + 3.7, q.z]; }));
      const COUL = ['#e8452e', '#f2c443', '#5aa64a', '#2f6fb0', '#f4f0e6'];
      // (onze papiers : les deux des bouts passaient dans les lanternes)
      for (let k = 0; k < 11; k++) a.boite(0.42, 0.55, 0.012, COUL[k % 5], R(-2.75 + k * 0.55, y + 3.35, 2.92, { trait: false }));
      for (let k = 0; k < 3; k++) a.boite(2.0, 0.3, 0.4, B, R(0, y + 0.15 + k * 0.3, 3.4 + (2 - k) * 0.4));
      for (const [ax, az, bx, bz] of [[-4.05, 3.1, -1.1, 3.1], [1.1, 3.1, 4.05, 3.1], [-4.05, 3.1, -4.05, -3.0], [4.05, 3.1, 4.05, -3.0]]) {
        const A = R(ax, 0, az), B2 = R(bx, 0, bz), l = Math.hypot(B2.x - A.x, B2.z - A.z), n = Math.max(2, Math.round(l / 0.75));
        a.baton([A.x, y + 1.62, A.z], [B2.x, y + 1.62, B2.z], 0.035, B, 6);
        // (le poteau du coin une seule fois : les côtés commencent au deuxième)
        for (let k = ax === bx ? 1 : 0; k <= n; k++) a.boite(0.07, 0.56, 0.07, BF, { x: A.x + (B2.x - A.x) * k / n, y: y + 1.34, z: A.z + (B2.z - A.z) * k / n });
      }
      // (la balustrade descend le long des marches, ses poteaux plantés à côté : voir le hall)
      for (const sg of [-1, 1]) {
        const A = R(sg * 1.1, 0, 3.1), B2 = R(sg * 1.1, 0, 4.32);
        a.baton([A.x, y + 1.62, A.z], [B2.x, y + 0.88, B2.z], 0.035, B, 6);
        for (const t of [0.57, 1]) { const h = 1.64 - 0.74 * t, xp = A.x + (B2.x - A.x) * t; a.boite(0.07, h + 0.1, 0.07, BF, { x: xp, y: y + (h - 0.1) / 2, z: A.z }); }
      }
      // (la pente des marches passe par le milieu du dessus de chacune : elle allait 14 cm sous la plus haute)
      monde.surface(KAGURA.x - 2.95, KAGURA.x + 3.2, KAGURA.z - 3.95, KAGURA.z + 3.95, 1.05, { sol: 'bois' });
      monde.rampe(KAGURA.x + 3.2, KAGURA.x + 4.6, KAGURA.z - 1.0, KAGURA.z + 1.0, 'x', 1.05, 0.0, { sol: 'bois' });
      // (2026-10-26, « je rentre dans la scène » : d'en bas, on s'arrêtait au bord du plancher, 25 cm à l'intérieur du
      // socle, le corps dedans ; dessus, au bord, la tête dans la balustrade et la paroi du fond. Au sol, le long du socle,
      // sauf devant les marches ; sur la scène, la paroi du fond, la balustrade, les poteaux)
      const X = KAGURA.x, Z = KAGURA.z;
      monde.mur(X - 3.2, Z - 4.2, X + 3.2, Z - 4.2, 0.3, -1, 0.6);
      monde.mur(X - 3.2, Z + 4.2, X + 3.2, Z + 4.2, 0.3, -1, 0.6);
      monde.mur(X - 3.2, Z - 4.2, X - 3.2, Z + 4.2, 0.3, -1, 0.6);
      for (const sg of [-1, 1]) {
        monde.mur(X + 3.2, Z + sg * 4.2, X + 3.2, Z + sg * 1.05, 0.3, -1, 0.6);
        monde.mur(X + 3.2, Z + sg * 1.05, X + 4.4, Z + sg * 1.05, 0.33, -1, 3);
        monde.mur(X + 3.1, Z + sg * 4.05, X + 3.1, Z + sg * 1.1, 0.3, 0.6, 3);
        monde.mur(X - 3.0, Z + sg * 4.05, X + 3.1, Z + sg * 4.05, 0.3, 0.6, 3);
        for (const dz of [-3.8, 3.8]) monde.cercle(X + sg * 2.8, Z + dz, 0.42, 0.6, 3);
      }
      monde.mur(X - 2.95, Z - 4.1, X - 2.95, Z + 4.1, 0.32, 0.6, 3);
      // (pendues à la poutre du devant, à 4,17 m, sous la corde sacrée : leur haut la traversait)
      for (const s of [-1, 1]) {
        const q = R(s * 3.4, 0, 2.8);
        lanternePendue(a, q.x, y + 3.35, q.z, 10, '#e8452e', y + 4.17);
        lumieres.push({ x: q.x, y: y + 3.35, z: q.z, halo: 0.45, sol: y + 1, r: 4.5 });
      }
      // les bancs du public, deux rangs face à la scène
      for (const dx of [7.4, 10.0]) for (const dz of [-2.4, 2.4]) banc(a, KAGURA.x + dx, KAGURA.z + dz, -PI / 2, 2.6);
    }
    // les cèdres mariés (夫婦杉) : deux troncs nés d'une même racine, la corde sacrée qui les relie, une clôture basse
    // dont on fait le tour
    {
      const x = MEOTO.x, z = MEOTO.z;
      for (const s of [-1, 1]) a.sugi(x + s * 0.95, z, 26 + s, { y: terrain(x, z), vert: P.cedre, vertFonce: P.cedreFonce, tronc: '#5e4030', rTronc: 0.62, rot: s });
      a.fut([x - 0.9, -0.3, z], [x + 0.9, -0.3, z], 0.9, 0.9, '#5e4030', 7);
      a.shimenawa([[x - 1.3, 2.4, z + 0.55], [x, 2.15, z + 0.75], [x + 1.3, 2.4, z + 0.55]], 0.08, [[x - 0.45, 2.1, z + 0.72], [x + 0.45, 2.1, z + 0.72]]);
      for (let k = 0; k < 16; k++) { const t = (k / 16) * 2 * PI; a.boite(0.1, 0.55, 0.1, BF, { x: x + Math.sin(t) * MEOTO.rx, y: 0.27, z: z + Math.cos(t) * MEOTO.rz }); }
      for (let k = 0; k < 16; k++) {
        const t0 = (k / 16) * 2 * PI, t1 = ((k + 1) / 16) * 2 * PI;
        a.baton([x + Math.sin(t0) * MEOTO.rx, 0.45, z + Math.cos(t0) * MEOTO.rz], [x + Math.sin(t1) * MEOTO.rx, 0.45, z + Math.cos(t1) * MEOTO.rz], 0.03, B, 4);
        monde.mur(x + Math.sin(t0) * MEOTO.rx, z + Math.cos(t0) * MEOTO.rz, x + Math.sin(t1) * MEOTO.rx, z + Math.cos(t1) * MEOTO.rz, 0.28);
      }
      noterArbre(x, z, 3);
    }
    // la statue de Tajikarao (手力雄命) : le dieu à la force de mille hommes qui arracha la porte de la grotte d'Amaterasu.
    // Refaite le 2026-10-25 (« la statue du démon qui porte le caillou ») : un bronze patiné sur un socle de granit à deux
    // degrés, sa plaque ; le torse nu et musclé, une ceinture de corde et un pagne, les jambes écartées et fléchies sous le
    // poids, les bras levés ; au-dessus de sa tête, la porte de pierre, un gros bloc arrondi ; la barbe, les sourcils
    // froncés, les cheveux rejetés en arrière
    {
      const { x, z, ry } = TAJIKARAO, T = repere(x, z, ry), y0 = 1.36;
      const Q = (lx, ly, lz) => { const q = T(lx, 0, lz); return [q.x, y0 + ly, q.z]; };
      const BR = P.bronzeStatue, BO = P.bronzeOmbre, PA = P.patine;
      // (le bronze : une patine verte en fines coulures, plus présente en haut ; plus sombre en bas)
      const bz = (o = {}) => ({ ordre: 'YXZ', ...o, nuance: 0.04, teinte: (px, py, pz) => (bruitDoux(px * 9 + py * 1.5, pz * 9 - py * 2, 1) > 0.8 - 0.06 * (py - y0) ? PA : py < y0 + 0.55 ? BO : BR) });
      a.boite(2.0, 0.35, 1.7, P.pierreFonce, T(0, 0.175, 0)).boite(1.6, 0.86, 1.3, P.pierre, T(0, 0.78, 0))
        .boite(1.72, 0.1, 1.42, P.pierreFonce, T(0, 1.25, 0)).boite(1.54, 0.07, 1.24, P.pierre, T(0, 1.325, 0));
      a.boite(0.72, 0.36, 0.02, BO, T(0, 0.8, 0.66, { trait: false }));
      ecrire(T(0, 0, 0.672), { texte: '手力雄命', fond: null, encre: '#e8c86a', x: 0, y: 0.8, z: 0, l: 0.62, h: 0.26 });
      const membre = (A, B, r0, r1) => a.fut(Q(...A), Q(...B), r0, r1, BR, 8, bz());
      const masse = (A, r, o = {}) => a.ovale(r, BR, bz({ ...T(A[0], y0 + A[1], A[2]), ...o }), 10);
      for (const sg of [-1, 1]) {
        // les pieds, les jambes écartées et fléchies : le mollet, le genou, la cuisse
        masse([sg * 0.34, 0.07, 0.07], 0.13, { sx: 0.8, sy: 0.5, sz: 1.4 });
        membre([sg * 0.33, 0.1, 0.03], [sg * 0.43, 0.62, 0.14], 0.075, 0.11);
        masse([sg * 0.385, 0.33, -0.01], 0.085, { sy: 1.7, rz: -sg * 0.19 });
        masse([sg * 0.43, 0.63, 0.14], 0.115);
        membre([sg * 0.43, 0.63, 0.14], [sg * 0.18, 1.05, 0], 0.12, 0.155);
        masse([sg * 0.31, 0.85, 0.1], 0.13, { sx: 0.95, sy: 1.6, sz: 0.95, rz: sg * 0.54 });
        // les bras levés : l'épaule, le biceps, le coude, l'avant-bras, la main sous la pierre
        masse([sg * 0.37, 1.8, -0.02], 0.155);
        membre([sg * 0.38, 1.8, -0.02], [sg * 0.62, 2.18, 0.06], 0.115, 0.095);
        masse([sg * 0.49, 2.0, 0.07], 0.085, { sy: 1.6, rz: -sg * 0.56 });
        masse([sg * 0.62, 2.18, 0.06], 0.092);
        membre([sg * 0.62, 2.18, 0.06], [sg * 0.43, 2.58, 0.1], 0.092, 0.066);
        masse([sg * 0.55, 2.33, 0.08], 0.075, { sy: 1.5, rz: sg * 0.45 });
        masse([sg * 0.43, 2.66, 0.1], 0.088, { sx: 1.15, sy: 0.6, sz: 1.25 });
        // les pectoraux
        masse([sg * 0.13, 1.62, 0.18], 0.15, { sx: 1.15, sy: 0.8, sz: 0.45 });
      }
      // le bassin, le ventre et ses abdominaux, la poitrine, les trapèzes
      masse([0, 1.08, -0.02], 0.25, { sx: 1.3, sy: 0.85, sz: 0.95 });
      masse([0, 1.29, 0.02], 0.23, { sx: 1.12, sy: 1.0, sz: 0.8 });
      for (const dy of [1.2, 1.29, 1.38]) for (const sg of [-1, 1]) masse([sg * 0.058, dy, 0.19], 0.046, { sz: 0.45 });
      masse([0, 1.58, 0], 0.31, { sx: 1.22, sy: 0.92, sz: 0.74 });
      masse([0, 1.82, -0.05], 0.16, { sx: 1.7, sy: 0.55, sz: 0.85 });
      // la ceinture de corde, le pagne devant et derrière
      a.cylindre(0.29, 0.28, 0.13, 16, BO, bz({ ...T(0, y0 + 1.14, -0.01), sz: 0.82 }))
        .boite(0.27, 0.46, 0.04, BR, bz(T(0, y0 + 0.9, 0.205, { rx: -0.08 })))
        .boite(0.24, 0.3, 0.04, BR, bz(T(0, y0 + 0.98, -0.25, { rx: 0.1 })));
      // le cou, la tête un peu levée, la barbe, les sourcils, le nez, les cheveux rejetés en arrière
      membre([0, 1.8, 0], [0, 1.99, 0.03], 0.12, 0.1);
      masse([0, 2.1, 0.05], 0.165, { sx: 0.95, sy: 1.1 });
      masse([0, 1.97, 0.13], 0.1, { sx: 1.25, sy: 1.25, sz: 0.75 });
      a.boite(0.25, 0.045, 0.07, BO, bz(T(0, y0 + 2.155, 0.18, { rx: -0.25 })))
        .cone(0.032, 0.085, 6, BR, bz(T(0, y0 + 2.1, 0.21, { rx: PI / 2 })));
      for (let k = 0; k < 9; k++) {
        const t = -1.25 + (k / 8) * 2.5;
        a.cone(0.06, 0.36, 5, BO, bz(T(Math.sin(t) * 0.13, y0 + 2.2 + Math.cos(t) * 0.03, -0.1 - 0.03 * Math.abs(t), { rx: -1.95, rz: Math.sin(t) * 0.5 })));
      }
      // la porte de pierre, en bronze elle aussi, posée sur ses mains ; l'hiver, un épais coussin de neige dessus, qui
      // descend sur ses flancs (sorte manteau : vue d'en bas, la neige de son seul dessus ne se voyait pas)
      rocherSculpte(a, ...Q(0, 3.22, 0.08), 0.62, { sx: 1.75, sy: 0.82, sz: 1.08, ry: ry + 0.12, rz: 0.1, graine: 5.3, fond: -0.9, mousse: 0.7, tons: [BO, '#4f4230', '#463a2a', PA, BO], sorte: 'manteau' });
      monde.cercle(x, z, 1.15);
    }
    // l'arbre sacré (神木) et sa corde ; le bassin des ablutions (chōzuya) et son dragon de bronze ; le stand des
    // porte-bonheur (des omamori, des joyaux magatama de pierre verte)
    {
      a.arbreTouffu(SHINBOKU.x, SHINBOKU.z, 13, [P.feuillage, P.herbeFonce, '#5a9a4a'], { y: 0, sorte: 'persistant', rTronc: 0.75, large: 1.4, tronc: '#8a7a68' });
      // sa corde sacrée (2026-10-26, « autour de l'arbre, je sais pas ce que c'est, il faudrait faire mieux » : un anneau
      // vert, sa couleur P.paille n'existait pas, à 25 cm du tronc tout autour) : de la paille tressée serrée contre l'écorce,
      // à 1,6 m (le tronc d'arbreTouffu : son axe penché, son rayon qui diminue) ; devant, vers l'allée d'où l'on vient le
      // toucher, un gros nœud, des papiers en zigzag et des touffes de paille qui pendent
      {
        const { x, z } = SHINBOKU, H = 13, yc = 1.6, bas = -0.12, haut = H * 0.6;
        // (le hasard de modeles3d.js, d'où vient la pente du tronc)
        const h3 = (p, q, r) => { const s = Math.sin(p * 127.1 + q * 311.7 + r * 74.7) * 43758.5453; return s - Math.floor(s); };
        const f = (yc - bas) / (haut - bas), cx = x + (h3(x, z, 1) - 0.5) * 0.08 * H * f, cz = z + (h3(z, x, 2) - 0.5) * 0.08 * H * f;
        const rc = 0.75 * (1 - 0.5 * f) * 0.96 + 0.07, tour = [];
        for (let k = 0; k < 28; k++) { const t = (k / 28) * 2 * PI; tour.push([cx + Math.sin(t) * rc, yc + 0.03 * Math.sin(2 * t + 0.6), cz + Math.cos(t) * rc]); }
        cordeFermee(a, tour, 0.09);
        const cap = -PI / 2, surCorde = (dt, e) => [cx + Math.sin(cap + dt) * (rc + e), cz + Math.cos(cap + dt) * (rc + e)];
        const [nx, nz] = surCorde(0, 0.1);
        a.ovale(0.13, '#d9b968', { x: nx, y: yc, z: nz, sx: 0.8, sy: 1.0, sz: 0.6, ry: cap, nuance: 0.04 }, 8);
        for (const dt of [-0.75, -0.3, 0.3, 0.75]) { const [px, pz] = surCorde(dt, 0.08); shide(a, px, yc - 0.12, pz, cap + dt, 1.6); }
        for (const dt of [-0.52, 0.52]) { const [px, pz] = surCorde(dt, 0.07); touffePaille(a, px, yc - 0.08, pz, 0.32); }
        const [qx, qz] = surCorde(0, 0.12);
        touffePaille(a, qx, yc - 0.1, qz, 0.4);
      }
      monde.cercle(SHINBOKU.x, SHINBOKU.z, 1.25);
      noterArbre(SHINBOKU.x, SHINBOKU.z, 4);
      // le pavillon des ablutions (手水舎), refait le 2026-10-25 (« la fontaine du temple n'est pas bien faite ») : un dallage
      // bordé de pierre ; quatre poteaux sur leurs pierres, des traverses, les poutres, un toit d'écorce de cyprès ; dessous,
      // le bassin de pierre taillée (chōzubachi), son eau qui frémit ; le dragon de bronze sur son rocher, qui la verse ; les
      // louches posées sur leurs bambous, en travers ; la plaque 手水舎
      const c = CHOZU, Rc = repere(c.x, c.z, 0), bzc = 0.04;
      a.boite(3.42, 0.1, 2.62, P.pierreFonce, Rc(0, 0.05, 0)).boite(3.3, 0.16, 2.5, P.pierre, Rc(0, 0.08, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        a.boite(0.3, 0.14, 0.3, P.pierreFonce, Rc(sx * 1.3, 0.23, sz * 0.95)).boite(0.17, 2.38, 0.17, B, Rc(sx * 1.3, 0.3 + 1.19, sz * 0.95));
        monde.cercle(c.x + sx * 1.3, c.z + sz * 0.95, 0.38);
      }
      // les traverses (à deux hauteurs : elles ne se croisent pas), les poutres, le toit
      for (const sz of [-1, 1]) a.boite(3.0, 0.13, 0.07, BF, Rc(0, 2.02, sz * 0.95)).boite(3.36, 0.16, 0.13, B, Rc(0, 2.6, sz * 0.95));
      for (const sx of [-1, 1]) a.boite(0.07, 0.13, 2.2, BF, Rc(sx * 1.3, 1.86, 0)).boite(0.12, 0.14, 2.3, B, Rc(sx * 1.3, 2.44, 0));
      toitEcorce(Rc, 3.8, 3.0, 2.68, 1.015, 0.62, false, { x: 1.3, y0: 2.51 });
      // la plaque, sur la poutre de devant
      a.boite(0.74, 0.3, 0.03, BF, Rc(0, 2.33, 1.03));
      ecrire(Rc(0, 0, 1.047), { texte: '手水舎', fond: '#f4ecd8', encre: '#2a2420', x: 0, y: 2.33, z: 0, l: 0.66, h: 0.24, cadre: true });
      // le bassin : un socle un peu plus large, quatre bords taillés, l'eau dedans (elle coule doucement vers le trop-plein)
      if (fontaine) {
        // (sculptés d'un seul tenant, 2026-12-31 : le bassin mouluré et le rocher du fond, le dragon de bronze enroulé sur lui, une patte sur le bord ; l'eau tombe de sa gueule)
        const f = fontaine.ici(c.x, 0.16, c.z + 0.12).poser(a, 'bac', '#a8a296', '#7f9455').poser(a, 'dragon', '#33594c', '#7fb09a').poser(a, 'yeux', '#f0cf6a', '#f0cf6a').eau(0.555, 0.77, 0.33, 7, 0, 0.04);
        f.filet([[-0.466, 1.215, -0.43], [-0.462, 1.14, -0.33], [-0.455, 0.90, -0.235], [-0.45, 0.555, -0.17]], 0.026, 0.018, 0.2).louches(a, 0.625, 0.9, [0.14, 0.30], [[-0.12, 0.05], [0.14, -0.06], [0.42, 0.04], [0.66, 0.1]]);
      } else {
        a.boite(1.84, 0.36, 0.9, P.pierreFonce, Rc(0, 0.34, bzc))
          .boite(1.74, 0.26, 0.15, P.pierre, Rc(0, 0.65, bzc + 0.355)).boite(1.74, 0.26, 0.15, P.pierre, Rc(0, 0.65, bzc - 0.355))
          .boite(0.15, 0.26, 0.56, P.pierre, Rc(-0.795, 0.65, bzc)).boite(0.15, 0.26, 0.56, P.pierre, Rc(0.795, 0.65, bzc));
        rubanEau([[-0.7, 0.735, bzc], [0, 0.735, bzc], [0.7, 0.735, bzc]].map(([lx, ly, lz]) => { const q = Rc(lx, ly, lz); return [q.x, ly, q.z]; }), 0.56, (k) => (k === 0 ? 0.5 : 0.05), '#6fa8a0', { largeur: 0.56 });
        // le dragon de bronze sur son rocher, au coin du fond, à gauche : il crache l'eau dans le bassin
        {
          rocherSculpte(a, ...[Rc(-0.64, 0, bzc - 0.62)].map((q) => [q.x, 0.62, q.z])[0], 0.32, { sx: 1.1, sy: 1.0, sz: 0.9, graine: 2.2, fond: -0.8 });
          const D = (lx, ly, lz) => { const q = Rc(lx, 0, lz); return [q.x, ly, q.z]; }, BRZ = P.bronze, BRZF = '#4f7a66';
          a.tube([D(-0.78, 0.86, bzc - 0.72), D(-0.62, 1.02, bzc - 0.78), D(-0.5, 1.1, bzc - 0.62), D(-0.56, 1.12, bzc - 0.48)], 0.065, BRZF, { cotes: 7, pas: 12 });
          a.ovale(0.1, BRZ, { ...Rc(-0.55, 1.15, bzc - 0.42), sx: 0.85, sy: 0.9, sz: 1.35, rx: 0.35 }, 10)
            .boite(0.1, 0.06, 0.16, BRZ, Rc(-0.53, 1.11, bzc - 0.3, { rx: 0.35 }))
            .boite(0.09, 0.03, 0.14, BRZF, Rc(-0.53, 1.06, bzc - 0.31, { rx: 0.6 }));
          for (const sg of [-1, 1]) {
            a.cone(0.018, 0.16, 5, '#c9a95a', Rc(-0.55 + sg * 0.05, 1.27, bzc - 0.5, { rx: -0.7 }))
              .cone(0.03, 0.14, 5, BRZF, Rc(-0.55 + sg * 0.07, 1.2, bzc - 0.55, { rx: -1.1, rz: sg * 0.4 }))
              .ovale(0.016, '#e8c86a', { ...Rc(-0.55 + sg * 0.045, 1.19, bzc - 0.36), trait: false }, 6);
          }
          // l'eau qui tombe de sa gueule dans le bassin : un filet qui coule, de l'écume là où il tombe
          const bouche = Rc(-0.52, 1.07, bzc - 0.25), chute = Rc(-0.5, 0.74, bzc - 0.14);
          rubanEau([[bouche.x, 1.07, bouche.z], [(bouche.x + chute.x) / 2, 0.93, (bouche.z + chute.z) / 2 + 0.01], [chute.x, 0.745, chute.z]], 0.045, () => 0.9, '#cfeee8', { largeur: 0.045, vif: true });
          a.piece(new THREE.TorusGeometry(0.06, 0.012, 4, 14), '#f4fbfa', { x: chute.x, y: 0.742, z: chute.z, rx: PI / 2, trait: false });
        }
        // les louches (hishaku), retournées sur deux bambous posés en travers du bassin
        for (const dz of [0.16, 0.33]) { const A = Rc(-0.9, 0, bzc + dz), B2 = Rc(0.9, 0, bzc + dz); a.baton([A.x, 0.8, A.z], [B2.x, 0.8, B2.z], 0.018, '#9ab35a', 6); }
        for (const lx of [-0.45, -0.15, 0.15, 0.45]) {
          const q = Rc(lx, 0, bzc + 0.25), m0 = Rc(lx, 0, bzc + 0.2), m1 = Rc(lx + 0.02, 0, bzc - 0.2);
          a.cylindre(0.052, 0.048, 0.075, 10, '#d8c49a', { x: q.x, y: 0.858, z: q.z }).baton([m0.x, 0.84, m0.z], [m1.x, 0.83, m1.z], 0.009, '#c9b07a', 5);
        }
      }
      // (le bassin, 1,84 m de long, et le rocher du dragon derrière : un cercle d'un mètre au milieu laissait le corps entrer
      // dans leurs bouts ; 2026-10-26)
      const reculer = fontaine ? 0.12 : 0; // (la fontaine sculptée est un peu plus en avant : le rocher du dragon est derrière elle)
      monde.mur(Rc(-0.5, 0, bzc).x, Rc(-0.5, 0, bzc + reculer).z, Rc(0.5, 0, bzc).x, Rc(0.5, 0, bzc + reculer).z, 0.71);
      monde.cercle(Rc(-0.64, 0, bzc - 0.62 - reculer).x, Rc(-0.64, 0, bzc - 0.62 - reculer).z, 0.64);
      // le comptoir des porte-bonheur (授与所), refait le 2026-10-25 : un petit pavillon de bois brut sur un socle de pierre,
      // son toit d'écorce de cyprès ; devant, le comptoir couvert d'un tissu blanc, les porte-bonheur (omamori) en rangs de
      // couleurs, les joyaux magatama, des tablettes de vœux (ema) sur leur présentoir ; la miko derrière ; l'enseigne
      const s2 = repere(JUYOSHO.x, JUYOSHO.z, -PI / 2);
      a.boite(3.3, 0.24, 2.3, P.pierre, s2(0, 0.12, -0.55));
      for (const [lx, lz] of [[-1.5, 0.4], [1.5, 0.4], [-1.5, -1.5], [1.5, -1.5]]) a.boite(0.14, 2.3, 0.14, B, s2(lx, 0.24 + 1.15, lz));
      a.boite(3.0, 2.06, 0.08, BF, s2(0, 1.27, -1.5)).boite(0.08, 2.06, 1.82, BF, s2(-1.5, 1.27, -0.55)).boite(0.08, 2.06, 1.82, BF, s2(1.5, 1.27, -0.55));
      // (le tissu blanc 1 cm au-delà des poteaux et des murs de côté : 2026-10-26, « du scintillement au niveau de la
      // boutique » : son devant était dans le plan du devant des poteaux, ses bouts dans celui du dehors des murs de côté)
      a.boite(3.0, 0.4, 0.06, BF, s2(0, 2.3, 0.4)).boite(3.0, 0.82, 0.62, B, s2(0, 0.65, 0.12)).boite(3.1, 0.05, 0.72, '#f4f0e6', s2(0, 1.085, 0.12));
      toitEcorce(repere(JUYOSHO.x + 0.45, JUYOSHO.z, -PI / 2), 3.9, 3.0, 2.5, 0.85, 0.58, false, { x: 1.52, y0: 2.3 });
      for (let k = 0; k < 18; k++) a.boite(0.09, 0.14, 0.025, ['#c8452e', '#2f6fb0', '#f2c443', '#5aa64a', '#e88ab0', '#f4f0e6'][k % 6], s2(-1.3 + (k % 9) * 0.29, 1.19, 0.3 - Math.floor(k / 9) * 0.16, { rx: -0.35, ordre: 'YXZ', trait: false }));
      for (let k = 0; k < 6; k++) a.piece(new THREE.TorusGeometry(0.045, 0.025, 5, 8, PI * 1.3), k % 2 ? '#3a9a6a' : '#5ab08a', s2(-1.15 + k * 0.46, 1.135, -0.08, { rx: PI / 2 }));
      a.boite(0.8, 0.9, 0.05, B, s2(1.85, 0.69, 0.3, { ry: 0.3 }));
      for (let k = 0; k < 6; k++) a.boite(0.2, 0.13, 0.015, '#d8b98a', s2(1.85 - 0.25 + (k % 3) * 0.25, 0.85 - Math.floor(k / 3) * 0.3, 0.335, { ry: 0.3, trait: false }));
      ecrire(s2(0, 0, 0.44), { texte: '授与所', fond: '#f4ecd8', encre: '#2a2420', x: 0, y: 2.3, z: 0, l: 0.9, h: 0.3, cadre: true });
      monde.mur(s2(-1.55, 0, 0.42).x, s2(-1.55, 0, 0.42).z, s2(1.55, 0, 0.42).x, s2(1.55, 0, 0.42).z, 0.32);
      // (ses côtés et son fond, et les tablettes de vœux : le corps entrait de 20 cm dans ses murs ; 2026-10-26)
      monde.surface(JUYOSHO.x - 0.1, JUYOSHO.x + 1.85, JUYOSHO.z - 1.82, JUYOSHO.z + 1.82, 4, { plein: true });
      monde.cercle(s2(1.85, 0, 0.3).x, s2(1.85, 0, 0.3).z, 0.62);
    }
    // le lieu de prière face à la grotte (遥拝所), refait le 2026-10-25 (« refais l'autel où il y a l'arbre et sa petite
    // guirlande ») : une terrasse de dalles bordée de pierre, au bord de la pente ; une barrière de bois aux poteaux pointus
    // (tamagaki) ; un torii de bois clair (shinmei) tourné vers la grotte d'Amaterasu, de l'autre côté de la rivière, sa
    // corde ; l'arbre sacré (sakaki) au feuillage sombre et brillant, la corde autour de son tronc, les cinq soies colorées
    // et le collier de joyaux pendus à ses branches ; la table des offrandes à huit pieds, le riz et le sel, deux fioles de
    // saké, deux vases de sakaki ; deux lanternes de pierre
    {
      const x = YOHAI.x, z = YOHAI.z, yt = 0.225;
      a.boite(6.24, 0.24, 3.64, P.pierreFonce, { x, y: 0.08, z: z - 0.4 });
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) a.boite(0.95, 0.04, 1.08, (i + j) % 2 ? '#c5beae' : '#b2ab9b', { x: x - 2.5 + i, y: 0.205, z: z - 1.5 + j * 1.1, trait: false, nuance: 0.03 });
      // (on marche sur la dalle, pas dedans)
      monde.surface(x - 3.0, x + 3.0, z - 2.1, z + 1.3, yt, { sol: 'pierre' });
      // le torii, tourné vers la grotte : deux piliers ronds, la poutre ronde du haut (kasagi), la traverse (nuki), la corde
      for (const sg of [-1, 1]) a.cylindre(0.125, 0.14, 2.62, 12, B, { x: x + sg * 1.2, y: yt + 1.31, z: z - 1.95 });
      a.cylindre(0.13, 0.13, 3.3, 12, B, { x, y: yt + 2.6, z: z - 1.95, rz: PI / 2 }).boite(2.92, 0.15, 0.1, B, { x, y: yt + 2.1, z: z - 1.95 });
      a.shimenawa([[x - 1.1, yt + 1.95, z - 1.84], [x, yt + 1.8, z - 1.82], [x + 1.1, yt + 1.95, z - 1.84]], 0.05, [[x - 0.55, yt + 1.78, z - 1.82], [x, yt + 1.72, z - 1.82], [x + 0.55, yt + 1.78, z - 1.82]]);
      for (const sg of [-1, 1]) monde.cercle(x + sg * 1.2, z - 1.95, 0.38);
      // la barrière, au bord de la pente : des poteaux pointus tous les 50 cm, deux barres
      for (let k = -6; k <= 6; k++) a.boite(0.08, 0.8, 0.08, B, { x: x + k * 0.5, y: yt + 0.4, z: z - 2.17 }).cone(0.058, 0.12, 4, B, { x: x + k * 0.5, y: yt + 0.86, z: z - 2.17, ry: PI / 4 });
      for (const [h, d] of [[0.3, 0.006], [0.68, 0]]) a.boite(6.1, 0.07, 0.05, BF, { x, y: yt + h, z: z - 2.17 + 0.065 + d });
      // (le milieu du joueur 38 cm avant la barrière, son corps avant les poteaux : à 14 cm, il y entrait ; 2026-10-26)
      monde.mur(x - 3.05, z - 2.15, x + 3.05, z - 2.15, 0.38);
      // l'arbre sacré : un tronc, des branches, des touffes de feuilles sombres et brillantes ; la corde autour du tronc
      {
        const S = SAKAKI;
        a.fut([S.x, 0.1, S.z], [S.x + 0.05, 1.75, S.z], 0.11, 0.065, '#7a5a40', 7).fut([S.x, Math.max(0.1, terrain(S.x, S.z) - 0.2), S.z], [S.x, yt + 0.12, S.z], 0.18, 0.115, '#6a4a34', 7);
        const TOUFFES = [[0, 2.2, 0, 0.55], [-0.45, 1.88, 0.1, 0.42], [0.42, 1.95, -0.15, 0.4], [0.1, 2.62, 0.05, 0.38], [-0.25, 1.55, -0.3, 0.32], [0.36, 2.42, 0.5, 0.3], [-0.5, 2.3, -0.2, 0.3]];
        for (const [dx, dy, dz, r] of TOUFFES) {
          a.fut([S.x + dx * 0.15, Math.min(dy - 0.4, 1.55), S.z + dz * 0.15], [S.x + dx * 0.85, dy - r * 0.35, S.z + dz * 0.85], 0.034, 0.018, '#7a5a40', 5);
          a.houppe(r, dx + dz > 0.1 ? '#3f6a3a' : '#33592f', { x: S.x + dx, y: dy, z: S.z + dz, sorte: 'persistant', bosses: 0.24 }, 1);
        }
        // (la branche où pend le miroir du secret, au-dessus de lui)
        a.fut([S.x + 0.04, 1.65, S.z + 0.04], [S.x + 0.3, 2.2, S.z + 0.55], 0.03, 0.02, '#7a5a40', 5);
        const anneau = [];
        for (let k = 0; k < 14; k++) { const t = (k / 14) * 2 * PI; anneau.push([S.x + 0.02 + Math.sin(t) * 0.125, 1.02 + 0.03 * Math.sin(t * 2), S.z + Math.cos(t) * 0.125]); }
        cordeFermee(a, anneau, 0.032);
        shide(a, S.x + 0.03, 0.98, S.z + 0.16, 0, 1.4);
        // les cinq soies (bleu, rouge, jaune, blanc, violet), pendues à une branche basse, à gauche
        ['#2f6fb0', '#c8302c', '#f2c443', '#f8f6ee', '#7a4aa8'].forEach((cs, k) => a.boite(0.055, 0.72, 0.006, cs, { x: S.x - 0.62 + k * 0.064, y: 1.25, z: S.z + 0.22 + k * 0.003, trait: false, nuance: 0.02 }));
        a.baton([S.x - 0.68, 1.62, S.z + 0.21], [S.x - 0.06, 1.66, S.z + 0.12], 0.012, '#7a5a40', 4);
        // le collier de joyaux : des perles et des magatama, en arc entre deux branches
        for (let k = 0; k <= 8; k++) {
          const f = k / 8, px = S.x - 0.32 + f * 0.62, py = 1.98 - Math.sin(f * PI) * 0.26, pz = S.z + 0.36 + f * 0.04;
          if (k % 2) a.ovale(0.026, k % 4 === 1 ? '#3a9a6a' : '#d8452e', { x: px, y: py, z: pz, sx: 0.8, sy: 1.3, trait: false }, 6);
          else a.ovale(0.02, '#f4efe6', { x: px, y: py, z: pz, trait: false }, 6);
        }
      }
      // la table des offrandes (八足案) : un plateau de bois blanc sur huit pieds (quatre à chaque bout), leurs semelles ; le
      // milieu reste libre (le koban du secret y apparaîtra)
      {
        const O = OFFRANDES, BL = '#f2ead8', BL2 = '#e6dcc4';
        a.boite(0.98, 0.045, 0.54, BL, { x: O.x, y: 0.7, z: O.z });
        for (const sg of [-1, 1]) {
          for (const dz of [-0.2, -0.07, 0.07, 0.2]) a.boite(0.032, 0.47, 0.032, BL2, { x: O.x + sg * 0.42, y: yt + 0.235, z: O.z + dz, rz: -sg * 0.05 });
          a.boite(0.06, 0.04, 0.5, BL2, { x: O.x + sg * 0.44, y: yt + 0.02, z: O.z }).boite(0.05, 0.035, 0.48, BL2, { x: O.x + sg * 0.41, y: 0.66, z: O.z });
        }
        // le sanbō et son riz, à gauche ; les deux fioles de saké, à droite ; deux petits vases de sakaki, au fond
        a.boite(0.2, 0.11, 0.2, '#ecdfc2', { x: O.x - 0.3, y: 0.778, z: O.z }).boite(0.25, 0.025, 0.25, BL, { x: O.x - 0.3, y: 0.846, z: O.z })
          .cone(0.08, 0.1, 10, '#fbf8f0', { x: O.x - 0.3, y: 0.908, z: O.z, trait: false });
        for (const dz of [-0.1, 0.1]) {
          a.ovale(0.042, '#f4f1ea', { x: O.x + 0.32, y: 0.775, z: O.z + dz, sy: 1.5 }, 10).cylindre(0.016, 0.02, 0.06, 8, '#f4f1ea', { x: O.x + 0.32, y: 0.86, z: O.z + dz })
            .cone(0.024, 0.04, 8, '#e8452e', { x: O.x + 0.32, y: 0.905, z: O.z + dz });
        }
        for (const sg of [-1, 1]) {
          a.cylindre(0.03, 0.035, 0.12, 8, '#f4f1ea', { x: O.x + sg * 0.16, y: 0.783, z: O.z - 0.2 });
          a.houppe(0.08, '#3f6a3a', { x: O.x + sg * 0.16, y: 0.93, z: O.z - 0.2, sy: 1.4, sorte: 'persistant' }, 0);
        }
      }
      // deux lanternes de pierre, aux coins du sud de la terrasse
      for (const sg of [-1, 1]) lanterne(a, x + sg * 2.7, z + 0.95, yt);
      // (l'arbre et ses soies qui pendent à 60 cm de son tronc ; la table, 98 cm de long)
      monde.cercle(SAKAKI.x, SAKAKI.z, 0.7);
      monde.mur(OFFRANDES.x - 0.25, OFFRANDES.z, OFFRANDES.x + 0.25, OFFRANDES.z, 0.53);
    }
    // la clôture du sanctuaire, au bord de la pente (au nord), de l'escalier de la rivière au coin est, sauf au lieu de prière.
    // (2026-10-26, « à côté de l'escalier, tu peux enlever la barrière vu qu'il y a déjà les buissons » : elle allait aussi de
    // l'escalier au coin ouest, derrière les buissons qui le bordent ; on ne la passe plus, dansLeCadre)
    {
      // (le lieu de prière : une ouverture, un poteau à chacun de ses bords ; un au bout ouest, à l'est des murets de l'escalier)
      const ouverture = [YOHAI.x - 3.4, YOHAI.x + 3.4], dans = (x) => x > ouverture[0] && x < ouverture[1];
      const poteaux = [CLOTURE.x0, ...ouverture];
      for (let x = CLOTURE.x0 + 2; x < SANCT.x1 - 0.5; x += 2) if (!dans(x)) poteaux.push(x);
      poteaux.sort((p, q) => p - q);
      poteaux.forEach((x, i) => {
        a.boite(0.1, 0.9, 0.1, BF, { x, y: 0.45, z: CLOTURE.z });
        const xn = poteaux[i + 1];
        if (xn !== undefined && xn - x > 0.2 && !dans((x + xn) / 2)) a.boite(xn - x, 0.06, 0.06, B, { x: (x + xn) / 2, y: 0.8, z: CLOTURE.z });
      });
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }
  // le lampion de Bunbuku, le marchand, à côté de lui : un bambou planté, une potence, le chōchin rouge (allumé la nuit : on le
  // trouve de loin)
  {
    const a = atelier(), yl = terrain(LAMPION.x, LAMPION.z);
    const F = LAMPES?.perche(a, LAMPION.x, yl, LAMPION.z, [1, 0], { s: 5.5 }); // (le style doux : la perche qui se courbe, lampes.js, 2026-12-27)
    if (!F) a.baton([LAMPION.x, yl - 0.2, LAMPION.z], [LAMPION.x, yl + 2.15, LAMPION.z], 0.03, '#a3a35c', 6)
      .baton([LAMPION.x, yl + 2.08, LAMPION.z], [LAMPION.x + 0.32, yl + 2.08, LAMPION.z], 0.015, '#a3a35c', 5)
      .baton([LAMPION.x + 0.3, yl + 2.08, LAMPION.z], [LAMPION.x + 0.3, yl + 1.97, LAMPION.z], 0.004, '#3a3236', 3, { trait: false })
      .chochin(LAMPION.x + 0.3, yl + 1.82, LAMPION.z, 3);
    lumieres.push({ x: F ? F[0] : LAMPION.x + 0.3, y: F ? F[1] : yl + 1.82, z: LAMPION.z, halo: 0.55, sol: yl, r: 4.2 });
    monde.cercle(LAMPION.x, LAMPION.z, 0.3);
    monde.cercle(LAMPION.x + 0.3, LAMPION.z, 0.35);
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }
  // ---------------------------------------------------------------- La vallée de la rivière Iwato
  {
    const a = atelier();
    // l'eau : un ruban le long de l'axe, du ravin du sud jusqu'au bord de la gorge. 7 m de large : il passe sous les rives et
    // la corniche, et couvre jusqu'au pied de la falaise là où elle tombe dans l'eau (à l'est de la corniche, au virage :
    // avant, une bande de lit à sec, plus bas que l'eau, longeait son pied) ; 6 m au bout, où elle tombe dans la gorge. Elle
    // s'arrête au bord de la gorge, sur les colonnes, où commence sa cascade (avant, elle avançait de 3 m au-dessus du vide).
    // Son dernier mètre et demi file tout droit hors de la paroi (son bout, parallèle à la paroi) ; la cascade part de ce bout,
    // à la même hauteur et de la même largeur, 6 m (2026-10-26, « un espèce de rectangle d'eau qui dépasse » : le ruban de 6 m
    // dépassait au-dessus d'une cascade de 2,2 m, partie 33 cm plus bas ; les colonnes de l'encoche, 70 cm sous l'eau, le
    // laissaient flotter dans le vide). Lisse et claire jusqu'au bord (l'eau qui va tomber ne mousse pas encore)
    const { x: ex, z: ez, sx, sz, large: largeFin } = FIN_I, pts = [];
    for (let k = 0; ; k++) { const [x, z] = surAxeI(k * 1.5); if (x > ex - 1.5) break; pts.push([x, NIV_I - 0.02, z]); }
    pts.push([ex, NIV_I - 0.02, ez]);
    rubanEau(pts, (i) => (i === pts.length - 1 ? largeFin : 6 + lisse(-8, -14, pts[i][0])), (k) => (k > pts.length - 3 ? 0.04 : 0.08 + 0.1 * hasard(k, 3)), '#4f8a76', { largeur: 7 });
    cascades.push({ x: ex, z: ez, y0: NIV_I - 0.02, y1: NIV, large: largeFin, evase: 1.18, sortie: [sx, sz], avance: 1.3, arcEnCiel: 0 });
    vapeurs.push({ x: ex + sx * 1.9, z: ez + sz * 1.9, y: NIV + 0.1, n: 18, haut: 3.5, large: 4.4, taille: 2.4 });
    // des rochers dans le lit et sur les bords (de l'écume autour : l'eau vive), pas sous le pont
    for (let k = 0; k < 56; k++) {
      const [x0, z0, , nx, nz] = surAxeI(3 + k * 2.75 + hasard(k, 1) * 1.5), cote = hasard(k, 2) < 0.5 ? -1 : 1, d = (0.6 + 2.4 * hasard(k, 3)) * cote;
      const x = x0 + nx * d, z = z0 + nz * d;
      if (x > -7 || surLaLigne([[PONT_I.sx, PONT_I.sz], [PONT_I.nx, PONT_I.nz]], x, z).d < 2.2) continue;
      a.rocher(x, NIV_I - 0.2, z, 0.3 + 0.4 * hasard(k, 4), hasard(k, 5) < 0.4 ? '#6a7a5a' : P.basalte, { sy: 0.6 });
    }
    // le bout ouest de la corniche du nord, à l'entrée du virage : de gros blocs moussus tombés de la falaise (le chemin
    // s'arrête là ; au-delà, la falaise tombe dans l'eau)
    for (const [x, dd, r, g] of [[-91.2, 4.3, 0.72, 1.3], [-92.3, 3.6, 0.58, 2.1], [-90.9, 3.25, 0.42, 3.4], [-93.1, 4.4, 0.5, 4.2]]) {
      const v = surIwato(x, -129), [, , , nx, nz] = surAxeI(v.s);
      rocherSculpte(a, v.cx + nx * dd, terrain(v.cx + nx * dd, v.cz + nz * dd) - 0.12, v.cz + nz * dd, r, { sx: 1.25, sy: 0.85, sz: 1.0, ry: g, graine: g, fond: -0.7, mousse: 0.25 });
      monde.cercle(v.cx + nx * dd, v.cz + nz * dd, r * 1.05);
    }
    // l'escalier de pierre qui descend du sanctuaire à la corniche du sud (refait le 2026-10-25, « la rambarde dépasse et
    // il y a un arbre dessus ») : des marches pleines, posées dans la pente (la ligne de marche passe au milieu de chacune) ;
    // de chaque côté un muret de pierre en pente (sode-ishi) et son chaperon, une borne en haut et en bas ; une main
    // courante de bois sur le muret, seulement le long des marches ; pas d'arbre à moins de 4,5 m (DESCENTE, sansArbre)
    {
      const [[x0, z0, y0], [x1, z1, y1]] = DESCENTE, n = 38, L = Math.hypot(x1 - x0, z1 - z0), giron = L / n, monte = (y0 - y1) / n;
      const ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = Math.atan2(ux, uz), nx = uz, nz = -ux;
      const ici = (s, w, y) => [x0 + ux * s + nx * w, y, z0 + uz * s + nz * w];
      for (let i = 0; i < n; i++) {
        // (le dessus de la marche i, un demi-pas sous la ligne à son début ; une sur deux un rien plus large : leurs faces
        // de côté ne sont pas dans le même plan)
        // (leurs côtés dans les murets)
        const sc = (i + 0.5) * giron, yT = y0 - monte * (i + 0.5), w = 1.56 + (i % 2) * 0.012, hb = monte + 0.95;
        const [cx, , cz] = ici(sc, 0, 0);
        a.boite(w, hb, giron + 0.02, i % 3 ? P.pierre : P.pierreFonce, { x: cx, y: yT - hb / 2, z: cz, ry });
      }
      // les dalles du haut et du bas (le sol passe dessous), où l'on arrive
      for (const [s0, s1, yd] of [[-1.1, 0.02, y0 + 0.05], [L - 0.02, L + 1.0, y1 + 0.07]]) {
        const [cx, , cz] = ici((s0 + s1) / 2, 0, 0);
        a.boite(2.0, 0.3, s1 - s0, '#b2ab9b', { x: cx, y: yd - 0.15, z: cz, ry });
        // (bouts droits : arrondis, la dalle du haut se prolongeait d'un mètre au-dessus des premières marches, et l'on y
        // marchait 50 cm en l'air ; celle du bas, au-dessus de la rive)
        monde.chemin([ici(s0 - 0.02, 0, 0), ici(s1 + 0.02, 0, 0)].map(([px, , pz]) => [px, pz, yd]), 0.98, { sol: 'pierre', droits: true });
      }
      monde.chemin([[x0, z0, y0], [x1, z1, y1]], 0.8, { sol: 'pierre' });
      // les murets : un prisme en pente de chaque côté (le dessus 35 cm au-dessus de la ligne, le bas 70 cm dessous), leurs
      // bouts d'aplomb ; le chaperon, un peu plus large ; les bornes
      const muret = (w, e, dessus, dessous, c, s0 = -0.2, s1 = L + 0.2, fond = false) => {
        const pos = [], A = (s, ww, dy) => { const yl = y0 + (y1 - y0) * Math.min(1, Math.max(0, s / L)); return ici(s, ww, yl + dy); };
        const P8 = [A(s0, w - e / 2, -dessous), A(s0, w + e / 2, -dessous), A(s0, w + e / 2, dessus), A(s0, w - e / 2, dessus),
          A(s1, w - e / 2, -dessous), A(s1, w + e / 2, -dessous), A(s1, w + e / 2, dessus), A(s1, w - e / 2, dessus)];
        const q = (i, j, k, l, nn) => { triangle(pos, P8[i], P8[j], P8[k], nn); triangle(pos, P8[i], P8[k], P8[l], nn); };
        q(3, 2, 6, 7, [0, 1, 0]); q(0, 3, 7, 4, [-nx, 0, -nz]); q(1, 5, 6, 2, [nx, 0, nz]); q(0, 1, 2, 3, [-ux, 0, -uz]); q(4, 7, 6, 5, [ux, 0, uz]);
        if (fond) q(0, 4, 5, 1, [0, -1, 0]);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        a.piece(g, c, { nuance: 0.05 });
      };
      for (const sg of [-1, 1]) {
        // (le muret du côté de la rivière, sg −1, s'est arrêté un moment 40 cm avant la dernière marche, le 2026-10-26 : sa
        // borne touchait le garde-corps du pont, alors au pied de l'escalier, et fermait le passage vers la corniche, à l'est. Le
        // pont est maintenant 2,8 m plus à l'ouest : les deux murets vont jusqu'en bas)
        const w = sg * 0.92, fin = L + 0.2;
        muret(w, 0.3, 0.34, 1.45, P.pierre, -0.2, fin);
        muret(w + sg * 0.003, 0.38, 0.42, -0.31, P.pierreFonce, -0.24, fin + 0.04, true);
        // les bornes, en haut et en bas
        for (const [sb, yb] of [[-0.35, y0], [fin + 0.15, y0 + (y1 - y0) * Math.min(1, (fin + 0.15) / L)]]) { const [bx, , bz] = ici(sb, w, 0); a.boite(0.36, 0.9, 0.36, P.pierreFonce, { x: bx, y: yb + 0.3, z: bz, ry }); }
        // la main courante : des petits poteaux sur le chaperon, une barre, seulement le long des marches
        const H = 0.62, finM = Math.min(L - 0.35, fin - 0.2);
        for (let k = 0; k <= 6; k++) { const sk = 0.35 + (k / 6) * (finM - 0.35), [px, py, pz] = ici(sk, w, y0 + (y1 - y0) * sk / L + 0.42); a.boite(0.06, H, 0.06, P.boisFonce, { x: px, y: py + H / 2, z: pz, ry }); }
        a.baton(ici(0.35, w, y0 + (y1 - y0) * 0.35 / L + 0.42 + H), ici(finM, w, y0 + (y1 - y0) * finM / L + 0.42 + H), 0.032, P.bois, 6);
        // (le muret arrête : on reste sur les marches ; et les bornes. Le milieu du joueur à 47 cm au plus de la ligne des
        // marches, son corps, 30 cm de large de chaque côté, avant le muret : 2026-10-26, arrêté à 74 cm, on entrait dans le
        // muret jusqu'à la taille, la main courante à travers le corps. En bas, il s'arrête sur la borne : son bout rond la
        // couvre, 27 cm au-delà)
        const [ax, , az] = ici(-0.6, w, 0), [bx, , bz] = ici(fin + 0.15, w, 0);
        monde.mur(ax, az, bx, bz, 0.45);
      }
    }
    // le pont en arc, de bois, en travers de la rivière : de la corniche du sud, un peu en amont du pied de l'escalier, au
    // palier du nord ; ses garde-corps (2026-10-26 : refait en travers de l'eau, au bout de la dalle de l'escalier ; il était
    // de biais, 2 m plus à l'ouest, et son bout nord butait contre les colonnes ; puis 2,8 m en amont, PONT_I). Ses
    // deux bouts 3 cm au-dessus des dalles (pas dans leur plan)
    {
      const { cx, cz, ux, uz, lx, lz, sud, nord } = PONT_I, ry = Math.atan2(ux, uz), ym = NIV_I + 1.45, yb = NIV_I + 0.63;
      const ici = (t, w) => [cx + ux * t + lx * w, cz + uz * t + lz * w];
      const pts = [];
      for (let k = 0; k <= 12; k++) { const f = k / 12, [px, pz] = ici(-sud + (sud + nord) * f, 0); pts.push([px, pz, yb + (ym - yb) * Math.sin(f * PI)]); }
      for (let k = 0; k < 12; k++) {
        const [xa, za, ya] = pts[k], [xb, zb, yb2] = pts[k + 1], hz = Math.hypot(xb - xa, zb - za);
        // (une sur deux un rien plus large : les bouts de deux planches qui se chevauchent ne sont pas dans le même plan ;
        // penchée dans son repère, puis tournée)
        a.boite(1.6 + (k % 2) * 0.02, 0.12, Math.hypot(hz, yb2 - ya) + 0.03, k % 2 ? P.bois : P.bois2, { x: (xa + xb) / 2, y: (ya + yb2) / 2 - 0.06, z: (za + zb) / 2, rx: -Math.atan2(yb2 - ya, hz), ry, ordre: 'YXZ' });
      }
      for (const s of [-1, 1]) {
        a.tube(pts.map(([px, pz, py]) => [px + lx * s * 0.78, py - 0.2, pz + lz * s * 0.78]), 0.09, P.boisFonce, { cotes: 6, pas: 24 });
        a.tube(pts.map(([px, pz, py]) => [px + lx * s * 0.78, py + 0.85, pz + lz * s * 0.78]), 0.045, P.bois, { cotes: 6, pas: 24 });
        for (let k = 0; k <= 12; k += 2) a.boite(0.07, 0.85, 0.07, P.boisFonce, { x: pts[k][0] + lx * s * 0.78, y: pts[k][2] + 0.42, z: pts[k][1] + lz * s * 0.78, ry });
        // (d'un bout à l'autre, et le corps du joueur : il entrait dans les garde-corps, et dans leurs poteaux des bouts ;
        // 2026-10-26)
        const [ax, az] = ici(-sud, s * 0.78), [bx, bz] = ici(nord, s * 0.78);
        monde.mur(ax, az, bx, bz, 0.3);
      }
      monde.chemin(pts, 0.7, { sol: 'bois' });
      // les dalles de pierre aux deux bouts : au sud, sur la corniche (7 cm au-dessus du sol dessiné) ; au nord, le palier,
      // jusqu'au pied de la falaise (l'anse)
      for (const [t0, t1, w, l, dy] of [[-sud - 1.15, -sud + 0.12, 0, 2.4, 0.1], [nord - 0.12, nord + 1.75, -0.25, 2.7, 0.08]]) {
        const [px, pz] = ici((t0 + t1) / 2, w), y = NIV_I + 0.5 + dy;
        a.boite(l, 0.3, t1 - t0, '#b2ab9b', { x: px, y: y - 0.15, z: pz, ry });
        monde.chemin([ici(t0, w), ici(t1, w)].map(([qx, qz]) => [qx, qz, y]), l / 2 - 0.15, { sol: 'pierre', droits: true });
      }
    }
    // la grotte des dieux (天安河原), refaite le 2026-10-26 (« il faut refaire la grotte, il y a des arbres qui dépassent
    // dedans » : neuf boules de fougères étaient posées devant sa paroi, plate et rayée comme un soleil) : une grande grotte
    // basse et large creusée au pied de la falaise du nord, ouverte vers la rivière. Autour de l'ouverture, une paroi de basalte
    // bosselée, en colonnes, moussue en haut, mouillée en bas, qui avance en surplomb au-dessus de l'ouverture ; l'épaisseur de
    // sa lèvre ; dedans, une voûte bosselée qui s'abaisse et s'assombrit vers le fond. Des fougères accrochées à la paroi, des
    // buissons sur son bord. Son sol couvert de petits tas de pierres (les vœux des visiteurs), le torii de bois brut à
    // l'entrée, la corde sacrée tendue sous la lèvre, des lanternes, au fond un petit sanctuaire de pierre
    {
      const { x: X, z: Z, rx: RX, rz: RZ, h: RY } = YASU, sol = SOL_YASU;
      const pos = [], couleurs = [];
      // le contour de l'ouverture (archeYasu : on marche dessous jusqu'où la voûte qui en part reste assez haute)
      const arche = archeYasu;
      // le bord de la paroi, parcouru dans le même sens : le côté droit (derrière les colonnes voisines), le haut (irrégulier,
      // au-dessus du sol de la falaise derrière), le côté gauche ; le bas sous le sol
      const W = RX + 1.7, bas = sol - 1.6, haut0 = Math.max(sol + RY + 2.2, terrain(X, Z - RZ - 3) + 0.4);
      // (la grotte suit la falaise, qui va un peu de biais : chaque point est poussé en z de cis(x), la pente du pied des
      // colonnes entre ses deux bords. 2026-10-26, « une fente entre la grotte et le reste de la falaise » : droite, sa paroi
      // sortait de 75 cm devant les colonnes à l'ouest, et par la fente entre son bord et elles, on voyait dans la grotte ;
      // maintenant ses deux bords passent 50 cm derrière le devant des colonnes voisines)
      const penteF = penteYasu(), cis = (x) => (x - X) * penteF;
      const hautBord = (x) => haut0 + 0.35 * Math.sin(x * 0.9 + 1.3) + 0.25 * Math.sin(x * 2.3);
      const L1 = haut0 - bas, L2 = 2 * W, tour = 2 * L1 + L2;
      const bord = (u) => {
        const v = u * tour;
        if (v < L1) return [X + W, bas + (v / L1) * (hautBord(X + W) - bas)];
        if (v < L1 + L2) { const x = X + W - (v - L1); return [x, hautBord(x)]; }
        return [X - W, hautBord(X - W) - ((v - L1 - L2) / L1) * (hautBord(X - W) - bas)];
      };
      // la paroi, en anneaux de l'ouverture jusqu'au bord : des bosses et des colonnes (|sin|, une tous les 90 cm), nulles à
      // l'ouverture et au bord ; elle recule en montant ; au-dessus de l'ouverture, elle avance (un surplomb de 70 cm)
      const NC = 80, NR = 12, avance = (u) => 0.7 * Math.sin(u * PI) ** 2;
      const paroi = (u, k) => {
        const f = (k / NR) ** 1.25, [ax, ay] = arche(u), [bx, by] = bord(u), px = ax + (bx - ax) * f, py = ay + (by - ay) * f;
        const bosse = 0.3 * (bruitDoux(px * 0.55, py * 0.55, 1) - 0.5) + 0.12 * Math.abs(Math.sin(px * 3.4 + 0.5 * Math.sin(py * 0.8)));
        return [px, py, Z + cis(px) + 0.06 + bosse * Math.sin(f * PI) + avance(u) * (1 - f) ** 1.6 - 0.35 * f * f];
      };
      // (ses couleurs par grandes plaques douces, un bruit de 2 m : par case, des seuils durs donnaient un damier ; la mousse sur
      // les rebords, là où la paroi regarde vers le haut ; les joints des colonnes plus sombres ; le bas mouillé)
      const ton = (px, py, ny) => {
        const b = bruitDoux(px * 0.45 + 2.1, py * 0.45, 1), m = bruitDoux(px * 0.8, py * 0.8 + 5.3, 1);
        if (py < sol + 0.35) return P.basalteMouille;
        if (ny > 0.3 && m > 0.36) return m > 0.7 ? P.mousseRoche : P.mousseRocheFonce;
        if (Math.abs(Math.sin(px * 3.4 + 0.5 * Math.sin(py * 0.8))) < 0.11) return P.basalteFonce;
        return b > 0.64 ? P.basalteClair : b < 0.32 ? P.basalteFonce : P.basalte;
      };
      for (let i = 0; i < NC; i++) for (let k = 0; k < NR; k++) {
        const A = paroi(i / NC, k), B2 = paroi((i + 1) / NC, k), C2 = paroi((i + 1) / NC, k + 1), D = paroi(i / NC, k + 1);
        const e1 = [C2[0] - A[0], C2[1] - A[1], C2[2] - A[2]], e2 = [D[0] - B2[0], D[1] - B2[1], D[2] - B2[2]];
        const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...nn) || 1;
        const ny = (nn[2] < 0 ? -nn[1] : nn[1]) / nl, c = ton((A[0] + C2[0]) / 2, (A[1] + C2[1]) / 2, ny);
        triangle(pos, A, B2, C2, [0, 0, 1]); triangle(pos, A, C2, D, [0, 0, 1]);
        couleurs.push(c, c);
      }
      // l'épaisseur de la lèvre : du contour (en surplomb) jusqu'au bord de la voûte, 75 cm derrière, un peu plus large
      const levre = (u) => { const [ax, ay] = arche(u), lx = X + (ax - X) * 1.03; return [lx, sol - 0.5 + (ay - sol + 0.5) * 1.02, Z - 0.75 + cis(lx)]; };
      for (let i = 0; i < NC; i++) {
        const A = paroi(i / NC, 0), B2 = paroi((i + 1) / NC, 0), C2 = levre((i + 1) / NC), D = levre(i / NC), m = [(A[0] + B2[0]) / 2, (A[1] + B2[1]) / 2];
        triangle(pos, A, B2, C2, [X - m[0], sol + 1.5 - m[1], 0]); triangle(pos, A, C2, D, [X - m[0], sol + 1.5 - m[1], 0]);
        couleurs.push('#4a433c', '#4a433c');
      }
      // la voûte : de la lèvre vers le fond (w de 0 à 90°), qui s'abaisse et se resserre ; bosselée (vers le dedans ou le
      // dehors, pas au bord de la lèvre) ; de plus en plus sombre vers le fond, de la mousse par endroits
      const NG = 10, TONS_VOUTE = ['#655d55', '#5f5750', '#59524b', '#534c46', '#4d4741', '#47423c', '#423d38', '#3d3833', '#38342f', '#34302c'];
      const voute = (u, k) => {
        const w = (k / NG) * (PI / 2), [lx, ly] = levre(u), c = Math.cos(w);
        const px = X + (lx - X) * c, py = sol - 0.5 + (ly - sol + 0.5) * c ** 0.7, pz = Z - 0.75 + cis(px) - RZ * Math.sin(w);
        const b = k ? 0.42 * (bruitDoux(px * 0.8 + 3, pz * 0.8 + py * 0.6, 1) - 0.5) + 0.16 * (bruitDoux(px * 2.1, pz * 2.1 - py, 1) - 0.5) : 0;
        const dx = X - px, dy = sol + 1.2 - py, dz = Z - 1.5 - pz, dl = Math.hypot(dx, dy, dz) || 1;
        return [px + (dx / dl) * b, py + (dy / dl) * b, pz + (dz / dl) * b];
      };
      for (let i = 0; i < NC; i++) for (let k = 0; k < NG; k++) {
        const A = voute(i / NC, k), B2 = voute((i + 1) / NC, k), C2 = voute((i + 1) / NC, k + 1), D = voute(i / NC, k + 1);
        const m = [(A[0] + C2[0]) / 2, (A[1] + C2[1]) / 2, (A[2] + C2[2]) / 2], n = [X - m[0], sol + 1.2 - m[1], Z - 1.5 - m[2]];
        // (le ton selon la profondeur, ses bords brouillés par un bruit pris dans le monde : tirées par case, les taches de
        // mousse se rejoignaient au fond en rayons, comme un soleil ; un peu de mousse seulement près de l'entrée)
        const bv = bruitDoux(m[0] * 0.7 + 1.7, m[2] * 0.7 + m[1] * 0.5, 1);
        const c = m[1] < sol + 0.3 ? '#4a4540' : k < 2 && bv > 0.62 ? P.mousseRocheFonce : TONS_VOUTE[Math.max(0, Math.min(NG - 1, k + Math.round((bv - 0.5) * 4)))];
        triangle(pos, A, B2, C2, n);
        couleurs.push(c);
        // (le dernier anneau se referme en un point : un seul triangle)
        if (k < NG - 1) { triangle(pos, A, C2, D, n); couleurs.push(c); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      a.piece(g, P.basalte, { couleurs, nuance: 0.07 });
      // des rochers moussus au pied des murs, dedans (on ne les traverse pas : on va maintenant jusqu'à eux), et dehors au
      // pied de la paroi (pas sur la corniche)
      for (let k = 0; k < 8; k++) {
        const sg = k % 2 ? 1 : -1, x = X + sg * (RX - 0.9 - 0.6 * hasard(k, 1)), z = Z - 0.8 - 2.0 * hasard(k, 2), r = 0.42 + 0.32 * hasard(k, 3);
        a.rocher(x, sol, z, r, k % 3 ? P.basalte : P.basalteFonce);
        monde.cercle(x, z, r);
      }
      for (const sg of [-1, 1]) a.rocher(X + sg * (RX + 0.9), sol - 0.2, Z + 0.15 + cis(X + sg * (RX + 0.9)), 0.5, P.mousseRocheFonce, { sy: 0.7 });
      // des fougères accrochées aux rebords de la paroi (au-dessus de l'ouverture, sur ses côtés), aplaties contre elle ; des
      // buissons bas sur son bord, au-dessus
      for (const [u, k, r] of [[0.16, 4, 1.0], [0.3, 6, 0.85], [0.43, 3, 0.9], [0.61, 5, 1.05], [0.74, 8, 0.8], [0.87, 4, 0.95], [0.53, 8, 0.85], [0.08, 7, 0.9], [0.95, 6, 0.85]]) {
        const [px, py, pz] = paroi(u, k);
        fougereParoi(a, px, py, pz + 0.04, 0, 1, r);
      }
      for (let k = 0; k < 5; k++) {
        const x = X - W + 1.6 + (k * (2 * W - 3.2)) / 4 + (hasard(k, 7.3) - 0.5) * 1.2;
        a.houppe(0.45 + 0.2 * hasard(k, 8.1), k % 2 ? P.jungleFonce : '#4f7a3c', { x, y: hautBord(x) + 0.12, z: Z - 0.55 + cis(x), sy: 0.55, sorte: 'persistant' }, 0);
      }
      // le torii de bois brut, à l'entrée ; la corde sacrée tendue sous la lèvre (ses bouts dans la roche), ses papiers
      const R = repere(X, Z - 1.4, 0);
      for (const sg of [-1, 1]) a.cylindre(0.11, 0.12, 2.9, 8, P.boisBrut, R(sg * 1.2, sol + 1.45, 0));
      a.boite(3.1, 0.18, 0.2, P.boisBrut, R(0, sol + 2.9, 0)).boite(2.6, 0.12, 0.14, P.boisBrut, R(0, sol + 2.5, 0));
      for (const sg of [-1, 1]) monde.cercle(R(sg * 1.2, 0, 0).x, R(sg * 1.2, 0, 0).z, 0.3);
      {
        const ancre = (u) => { const A = paroi(u, 0), B2 = levre(u); return [(A[0] + B2[0]) / 2, (A[1] + B2[1]) / 2 - 0.05, (A[2] + B2[2]) / 2]; };
        const A = ancre(0.2), B2 = ancre(0.8), ym = Math.min(A[1], B2[1]) - 0.75, zm = (A[2] + B2[2]) / 2;
        // (la corde passe par ses deux bouts et son milieu : les papiers pendent dessous, sur la parabole par ces trois points)
        const [ax, ay] = A, [bx, by] = B2;
        const yCorde = (x) => ay * ((x - X) * (x - bx)) / ((ax - X) * (ax - bx)) + ym * ((x - ax) * (x - bx)) / ((X - ax) * (X - bx)) + by * ((x - ax) * (x - X)) / ((bx - ax) * (bx - X));
        a.shimenawa([A, [X, ym, zm], B2], 0.07, [-0.6, -0.2, 0.2, 0.6].map((f) => { const x = X + (f * (bx - ax)) / 2; return [x, yCorde(x) - 0.08, zm]; }));
      }
      // les petits tas de pierres : partout sur le sol, sauf le chemin du milieu (de l'entrée au petit sanctuaire)
      const TONS = ['#6a6460', '#7a7470', '#5a5450', '#8a847a', '#4e4a46'];
      const SANCTUAIRE_Y = [X - 1.2, Z - RZ + 1.6];
      let n = 0;
      for (let i = 0; i < 700 && n < 230; i++) {
        const uu = hasard(i, 1.3) * 2 - 1, vv = -hasard(i, 2.7);
        if (uu * uu + vv * vv > 0.8) continue;
        const x = X + uu * RX, z = Z + vv * RZ;
        if (surLaLigne([[X, Z + 0.5], SANCTUAIRE_Y], x, z).d < 1.0 || Math.abs(x - X) < 1.7 && z > Z - 2.4) continue;
        const etages = 2 + Math.floor(hasard(i, 4.1) * 4);
        let yy = terrain(x, z) + 0.03 - 0.035;
        for (let k = 0; k < etages; k++) {
          const r = (0.2 - k * 0.032) * (0.8 + 0.4 * hasard(i + k, 5.3));
          // (chaque pierre tournée à sa façon : celles du bas étaient toutes tournées pareil, et deux tas voisins avaient des
          // faces dans le même plan)
          a.piece(new THREE.IcosahedronGeometry(r, 0), TONS[(i + k) % 5], { x: x + (hasard(i, k) - 0.5) * 0.05, y: yy + r * 0.45, z: z + (hasard(k, i) - 0.5) * 0.05, sy: 0.5, ry: hasard(i * 3.1 + k, 2) * 3, trait: false, nuance: 0.08 });
          yy += r * 0.82;
        }
        n++;
      }
      // le petit sanctuaire de pierre, au fond, et deux lanternes
      a.boite(1.0, 0.9, 0.8, P.pierre, { x: SANCTUAIRE_Y[0], y: sol + 0.45, z: SANCTUAIRE_Y[1] }).pignon(1.3, 0.4, 1.1, P.pierreFonce, { x: SANCTUAIRE_Y[0], y: sol + 0.9, z: SANCTUAIRE_Y[1] });
      monde.cercle(SANCTUAIRE_Y[0], SANCTUAIRE_Y[1], 0.8);
      // (le style doux, 2026-12-27 : 1,8 m plus à l'est ; elle touchait la vieille dame qui empile les galets)
      if (LAMPES) lanterne(a, X + 4.4, Z - 2.4); else lanterne(a, X + 2.6, Z - 2.0, sol);
      lanterne(a, X - 3.0, Z - 2.6, sol);
      // (le dedans, pour la caméra : sous la voûte, elle se rapproche)
      monde.toit(X - RX, X + RX, Z - RZ, Z - 0.4, sol + RY - 0.8, sol + RY + 4);
      TAS.x = X + 1.6; TAS.z = Z - 3.4; TAS.sol = terrain(TAS.x, TAS.z) + 0.01;
      ENTREE_YASU.x = X; ENTREE_YASU.z = Z - 1.0;
    }
    // la grotte d'Amaterasu (天岩戸), de l'autre côté de la rivière, refaite le 2026-10-25 : dans la falaise de basalte, une
    // paroi rocheuse bosselée, moussue, aux traînées sombres, percée d'une ouverture en arc irrégulier ; son épaisseur ; dedans,
    // le noir (peu profonde : un mètre derrière le pied de la falaise, le sol remonte, il la remplissait) ; au-dessus de
    // l'ouverture, la corde sacrée, ses papiers et ses touffes de paille. La porte de pierre qui la ferme est à part (porte() :
    // elle roule de côté au secret)
    {
      const X = GROTTE.x, Z = GROTTE.z, base = NIV_I + 0.15, W = 3.4, bas = NIV_I - 1.4, haut = terrain(X, Z - 4) + 0.5;
      const pos = [], couleurs = [];
      // le contour de l'ouverture et le bord de la paroi, parcourus ensemble (s de 0 à 1) : le milieu du bas, vers la droite,
      // l'arc par le haut, vers la gauche, le milieu du bas
      const RX = 1.32, RY = 3.95, NC = 40;
      const contour = (u) => {
        if (u < 0.08) return [X + RX * (u / 0.08), base];
        if (u > 0.92) return [X - RX * ((1 - u) / 0.08), base];
        const t = ((u - 0.08) / 0.84) * PI, rx = RX * (1 + 0.06 * Math.sin(t * 5 + 1.3)), ry2 = RY * (1 + 0.04 * Math.sin(t * 7 + 0.4));
        return [X + Math.cos(t) * rx, base + Math.sin(t) ** 0.85 * ry2];
      };
      const L1 = haut - bas, L2 = 2 * W, tour = 2 * L1 + L2;
      const bord = (u) => {
        if (u < 0.08) return [X + W * (u / 0.08), bas];
        if (u > 0.92) return [X - W * ((1 - u) / 0.08), bas];
        const v = ((u - 0.08) / 0.84) * tour;
        if (v < L1) return [X + W, bas + v];
        if (v < L1 + L2) return [X + W - (v - L1), haut];
        return [X - W, haut - (v - L1 - L2)];
      };
      // (la paroi, en anneaux de l'ouverture jusqu'au bord ; bosselée et en colonnes ; son bord derrière les colonnes voisines)
      const NR = 6, anneau = (u, k) => {
        const f = (k / NR) ** 1.3, [ax, ay] = contour(u), [bx, by] = bord(u), px = ax + (bx - ax) * f, py = ay + (by - ay) * f;
        const bosse = 0.22 * (bruitDoux(px * 0.9, py * 0.9, 1) - 0.5) + 0.07 * Math.sin(px * 9.5) ** 2;
        return [px, py, Z + 0.06 + bosse * Math.sin(f * PI) * 1.2 - 0.32 * f * f];
      };
      const ton = (px, py) => {
        const b = bruitDoux(px * 1.4, py * 0.6, 1);
        if (py > base + 4.3 && b > 0.55) return b > 0.7 ? P.mousseRoche : P.mousseRocheFonce;
        if (py < base + 0.5) return P.basalteMouille;
        return Math.sin(px * 4.75) > 0.6 ? P.basalteFonce : b > 0.62 ? P.basalteClair : P.basalte;
      };
      for (let i = 0; i < NC; i++) for (let k = 0; k < NR; k++) {
        const A = anneau(i / NC, k), B2 = anneau((i + 1) / NC, k), C2 = anneau((i + 1) / NC, k + 1), D = anneau(i / NC, k + 1), c = ton((A[0] + C2[0]) / 2, (A[1] + C2[1]) / 2);
        triangle(pos, A, B2, C2, [0, 0, 1]); triangle(pos, A, C2, D, [0, 0, 1]);
        couleurs.push(c, c);
      }
      // l'épaisseur de l'ouverture : du contour jusqu'au bord de la grotte, un peu plus large, 55 cm plus loin dans la roche
      const levre = (u) => { const [cx, cy] = contour(u); return [X + (cx - X) * 1.06, base + (cy - base) * 1.03, Z - 0.5]; };
      for (let i = 0; i < NC; i++) {
        const u0 = i / NC, u1 = (i + 1) / NC;
        if (u1 <= 0.08 || u0 >= 0.92) continue;
        const A = anneau(u0, 0), B2 = anneau(u1, 0), C2 = levre(u1), D = levre(u0), m = [(A[0] + B2[0]) / 2, (A[1] + B2[1]) / 2];
        triangle(pos, A, B2, C2, [X - m[0], base + 1.6 - m[1], 0]); triangle(pos, A, C2, D, [X - m[0], base + 1.6 - m[1], 0]);
        couleurs.push('#3a3530', '#3a3530');
      }
      // la grotte : une demi-ellipsoïde qui s'enfonce dans le noir (de plus en plus sombre), et son sol
      const NG = 9, creux = (u, k) => {
        const w = (k / NG) * (PI / 2), [lx, ly] = levre(u);
        return [X + (lx - X) * Math.cos(w), base + (ly - base) * Math.cos(w) ** 0.8, Z - 0.5 - 0.32 * Math.sin(w)];
      };
      const NOIRS = ['#2e2a26', '#26221f', '#1f1c19', '#191714', '#141210', '#100e0c', '#0d0b0a', '#0b0a09', '#0a0908'];
      for (let i = 0; i < NC; i++) for (let k = 0; k < NG; k++) {
        const u0 = i / NC, u1 = (i + 1) / NC;
        if (u1 <= 0.08 || u0 >= 0.92) continue;
        const A = creux(u0, k), B2 = creux(u1, k), C2 = creux(u1, k + 1), D = creux(u0, k + 1), m = [(A[0] + C2[0]) / 2, (A[1] + C2[1]) / 2, (A[2] + C2[2]) / 2];
        const n = [X - m[0], base + 1.2 - m[1], Z + 0.4 - m[2]];
        triangle(pos, A, B2, C2, n); triangle(pos, A, C2, D, n);
        couleurs.push(NOIRS[k], NOIRS[k]);
      }
      for (let k = 0; k < 12; k++) {
        const t0 = (k / 12) * PI, t1 = ((k + 1) / 12) * PI, rx = RX * 1.06, rz = 0.32;
        triangle(pos, [X, base + 0.01, Z - 0.5], [X + Math.cos(t0) * rx, base + 0.01, Z - 0.5 - Math.sin(t0) * rz], [X + Math.cos(t1) * rx, base + 0.01, Z - 0.5 - Math.sin(t1) * rz], [0, 1, 0]);
        couleurs.push('#16130f');
      }
      const gp = new THREE.BufferGeometry();
      gp.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      a.piece(gp, P.basalte, { couleurs, nuance: 0.07 });
      // le seuil : quelques blocs moussus devant l'ouverture, au ras de l'eau
      for (const [dx, r] of [[-1.9, 0.42], [-1.35, 0.3], [1.55, 0.36], [2.1, 0.46]]) a.rocher(X + dx, base - 0.05, Z + 0.45, r, P.basalteFonce, { sy: 0.6 });
      // la corde sacrée au-dessus de l'ouverture, ses papiers, ses touffes de paille
      const yc = base + RY + 0.35;
      a.shimenawa([[X - 1.9, yc + 0.25, Z + 0.22], [X - 0.9, yc - 0.12, Z + 0.34], [X, yc - 0.2, Z + 0.38], [X + 0.9, yc - 0.12, Z + 0.34], [X + 1.9, yc + 0.25, Z + 0.22]], 0.1, []);
      for (const dx of [-0.95, 0, 0.95]) shide(a, X + dx, yc - 0.27 + Math.abs(dx) * 0.07, Z + 0.46, 0, 2.2);
      for (const dx of [-1.45, -0.45, 0.45, 1.45]) touffePaille(a, X + dx, yc - 0.18 + Math.abs(dx) * 0.1, Z + 0.4, 0.42);
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- Les arbres penchés sur la gorge, les plantes des parois
  // Au bord de la gorge, entre le garde-corps et le vide : des érables (rouges à l'automne : les photos de Takachiho), des
  // pins, des feuillus qui penchent au-dessus de l'eau ; sur les parois, des fougères et des buissons accrochés aux
  // rebords, des rideaux de lierre qui pendent du bord. Par morceaux (la caméra ne dessine que ceux qu'elle voit).
  const MORCEAUX_BORD = new Map();
  const morceauBord = (z) => { const k = Math.floor(z / 30); if (!MORCEAUX_BORD.has(k)) MORCEAUX_BORD.set(k, atelier()); return MORCEAUX_BORD.get(k); };
  {
    const ERABLE = [P.feuillage, P.herbeFonce, '#7aa848'], PERSISTANT = [P.jungleFonce, P.feuillage, '#4f7f42'];
    // (doux, la V4 : quelques grands érables choisis, qui encadrent la gorge et se penchent sur l'eau, au lieu d'un rang serré dont les troncs la cachaient ; puis un arbre tous les douze mètres là où l'on
    // ne se promène pas. Au bord : des fougères et de petits buissons bas ; dans les parois, des fougères sur les rebords, et de jeunes arbres accrochés haut)
    if (DX && ORGUES) {
      const auBord = (cote, z, v) => { const [x, zz, ox, oz] = piedParoi(cote, z); return { x: x + ox * v, z: zz + oz * v, ox, oz, y: terrain(x + ox * 2.6, zz + oz * 2.6) }; };
      const planter = (cote, z, h, essence, large, ry, couleurs = ERABLE, sorte = 'houppierErable') => { const q = auBord(cote, z, 1.95 - 0.045 * Math.max(0, h * large - 6) - (Math.abs(z + 46) < 6 ? 0.35 : 0)); morceauBord(q.z).arbreTouffu(q.x, q.z, h, couleurs, { y: q.y - 0.12, bas: q.y - 0.6, essence, large, ry, sorte, caduc: sorte === 'houppierErable', graine: hasard(auBord(cote, z, 1.95).x, auBord(cote, z, 1.95).z) }); };
      planter(-1, 60.6, 11.5, 'erable2', 1.35, 0.6);
      // (l'arbre de l'arrivée : son tronc entre par la droite de l'image, sa grosse branche passe devant le ciel ; tourné pour qu'aucune racine ne pointe au-dessus de l'eau, le pied dans la roche et les
      // fougères. Un second, au sud du pont, derrière la caméra : son ombre tachetée tombe sur les dalles)
      {
        const q = auBord(1, 55.6, 1.75), a = morceauBord(q.z);
        a.arbreTouffu(q.x, q.z, 16.5, ERABLE, { y: q.y - 1.55, bas: q.y - 2, essence: 'penche', large: 1.1, ry: 3.86, sorte: 'houppierErable', caduc: true, graine: 0.4 });
        for (const [dz, v, r] of [[-1.75, 0.0, 0.62], [1.75, -0.05, 0.72], [1.2, 0.9, 0.55], [0.1, 0.25, 0.5]]) { const p = auBord(1, 55.6 + dz, v); a.houppe(r, dz === 1.2 ? '#5f9c48' : P.jungleFonce, { x: p.x, y: p.y - (v < 0.2 ? 1.75 : 0.45), z: p.z, sy: 0.75, sx: 1.25, sorte: 'persistant', graine: 0.5 }, 1); }
        planter(1, 71.8, 15, 'erable2', 1.2, 1.0);
      }
      planter(-1, 40.5, 7.4, 'erable', 1.2, 4.1);
      planter(1, 34.0, 7.6, 'erable2', 1.2, 5.2);
      planter(-1, 2.6, 7.6, 'erable', 1.2, 3.0);
      planter(1, -4.5, 7.8, 'erable2', 1.2, 0.2);
      for (const cote of [-1, 1]) {
        let dernier = Infinity;
        for (let z = 117; z > -158; z -= 1.5) {
          if ((z < 74 && z > -10) || Math.abs(z - PONT_N.z) < 5 || (cote < 0 && Math.abs(z + 121) < 6)) continue;
          if (dernier - z < 10 + 6 * hasard(z, cote)) continue;
          dernier = z;
          const t = hasard(z * 0.37, cote * 1.7), h = 6.5 + 3 * hasard(z, 2.2);
          if (t < 0.6) planter(cote, z, h, t < 0.3 ? 'erable' : 'erable2', 1.2, t * 40);
          else planter(cote, z, h * 1.05, t < 0.8 ? 'ovale' : 'rond', 1.1, t * 40, PERSISTANT, 'persistant');
        }
      }
      /** Une fougère : n frondes arquées, larges au milieu, qui sortent du même pied ; plus claires vers la pointe ; fin : dentelées (celles du bord, tout près). */
      const fougere = (a, x, y, z, R, n, fin = false) => {
        const pos = [], t0 = hasard(x, z) * 6.28, N = 3;
        for (let i = 0; i < n; i++) {
          const an = t0 + i * 2.399, r = R * (0.75 + 0.45 * hasard(i, x)), cx = Math.sin(an), cz = Math.cos(an), haut = r * (0.75 - 0.35 * (i / n));
          const p = (t, s) => { const d = r * t, l = 0.14 * R * [0.25, 1, 0.75, 0][Math.round(t * N)] * s; return [x + cx * d + cz * l, y + haut * Math.sin(Math.min(1, t * 1.02) * 2.35) - Math.abs(s) * 0.05 * R, z + cz * d - cx * l]; };
          // (des folioles en triangle de part et d'autre de la nervure, longues au milieu, tournées vers la pointe)
          if (fin) {
            const nervure = (t) => [x + cx * r * t, y + haut * Math.sin(Math.min(1, t * 1.02) * 2.35), z + cz * r * t];
            for (let k = 0; k < 8; k++) {
              const t = 0.1 + k * 0.105, A = nervure(t), B = nervure(t + 0.125), w = 0.3 * R * Math.sin(PI * (0.16 + 0.8 * k / 8)) ** 0.8, c = nervure(Math.min(1, t + 0.16));
              for (const s of [-1, 1]) triangle(pos, A, B, [c[0] + cz * w * s, c[1] - 0.12 * w, c[2] - cx * w * s], [0, 1, 0]);
            }
            triangle(pos, nervure(0.9), [nervure(0.92)[0] + cz * 0.03 * R, nervure(0.92)[1], nervure(0.92)[2] - cx * 0.03 * R], nervure(1.08), [0, 1, 0]);
            continue;
          }
          for (let k = 0; k < N; k++) {
            const t = k / N, u = (k + 1) / N;
            for (const s of [-1, 1]) { const A = p(t, 0), B = p(t, s), C = p(u, s), D = p(u, 0); pos.push(...A, ...D, ...B, ...A, ...B, ...D); if (k < N - 1) pos.push(...B, ...D, ...C, ...B, ...C, ...D); }
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        a.piece(g, '#4c9a3e', { parSommet: (px, py, pz) => ['#3a7f36', '#7dbb50', Math.min(1, Math.hypot(px - x, pz - z) / R)], sorte: 'persistant', graine: 0.5, trait: false, nuance: 0 }); // (graine : ni fleurs de cerisier au printemps, ni or à l'automne)
      };
      // (sur les rebords : une fougère sur trois ; un jeune arbre de loin en loin, là où la barque ne passe pas dessous)
      let arbre = 0;
      REBORDS.forEach(([x, y, z, ox, oz, aire], i) => {
        if (z > 92 || z < -140) return;
        const t = hasard(x * 3.1, z * 2.7), a = morceauBord(z), prisE = Math.abs(z - CASCADE.z) < 3;
        if (aire > 0.35 && y > NIV + 8 && y < -1.6 && t > 0.8 && Math.abs(z - arbre) > 7 && !prisE) { arbre = z; a.arbreTouffu(x + ox * 0.15, z + oz * 0.15, 2.4 + 1.2 * hasard(z, 3), i % 2 ? ERABLE : PERSISTANT, { y: y - 0.12, bas: y - 0.3, essence: i % 2 ? 'erable' : 'penche', large: 1.15, ry: t * 30, sorte: i % 2 ? 'houppierErable' : 'persistant', caduc: false }); }
        else if (t < 0.42) a.niveau(3, () => fougere(a, x, y - 0.03, z, 0.42 + 0.3 * hasard(z, x), 9));
      });
      // (le mur de l'escalier : des fougères sur les orgues et dans les joints du parement, du lierre qui pend de la couronne. Sous NIV + 6,9 m, où passe la barque, rien qui dépasse de 14 cm)
      REBORDS_MUR.forEach(([x, y, z, ox, oz]) => { const t = hasard(x * 3.1, z * 2.7), a = morceauBord(z); if (t < 0.5) a.niveau(3, () => fougere(a, x + ox * 0.1, y - 0.03, z + oz * 0.1, y > NIV + 7.4 ? 0.36 + 0.26 * hasard(z, x) : 0.2, 9)); });
      /** Un rideau de lierre pendu en x, y, z, contre un mur tourné vers nx, nz : n brins, longs de L au plus, leurs feuilles deux à deux ; pas : l'écart entre les feuilles (plus grand : de loin). */
      const lierre = (a, x, y, z, nx, nz, L, n, pas) => {
        const pos = [], couleurs = [];
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * 0.17 + 0.1 * (hasard(i, z) - 0.5), l = L * (0.4 + 0.6 * hasard(z * 1.3, i)), ph = hasard(i * 3, x + z) * 6;
          // (des feuilles en losange, plus longues que leur écart : chacune recouvre la suivante, le brin est d'un seul tenant)
          for (let d = 0, k = 0; d < l; d += pas, k++) {
            const s = k & 1 ? 1 : -1, r = (0.07 + 0.03 * hasard(k, ph)) * (pas > 0.3 ? 2 : 1) * (1 - 0.4 * d / l), w = u + 0.05 * Math.sin(d * 2.1 + ph) + s * r * 0.45, e = 0.045 + 0.03 * hasard(k * 1.7, ph), H = pas * 2.3;
            const p = (t, h, q) => [x + nz * (w + t) + nx * (e + q), y - d - h, z - nx * (w + t) + nz * (e + q)];
            const A = p(-s * r * 0.4, 0, -0.03), B = p(r, H * 0.36, 0), C = p(s * r * 0.35, H, 0.012), D = p(-r, H * 0.42, 0);
            triangle(pos, A, B, C, [nx, 0.2, nz]); triangle(pos, A, C, D, [nx, 0.2, nz]);
            const c = ['#4c8a3c', '#5f9c48', '#3f7a38'][Math.floor(hasard(k, i + z) * 3)];
            couleurs.push(c, c);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        a.piece(g, '#4c8a3c', { couleurs, sorte: 'persistant', graine: 0.5, trait: false, nuance: 0 });
      };
      for (let s = 1.2, i = 0; s < MUR.long - 1.6; i++) {
        // (en bas, seulement là où l'eau navigable est à plus de 15 cm du mur)
        const [x, z, nx, nz] = MUR.en(s), G = surGorge(x, z), ecart = G.d - (G.w - ESCALIER.l - 0.2), h = MUR.haut(z), t = hasard(i * 1.9, 6.3), a = morceauBord(z), haute = h > NIV + 7.8, L = Math.min(h - NIV - 0.7, haute ? 1.1 + 2.3 * hasard(i, 2.2) : 0.5 + 0.9 * t), n = 3 + Math.floor(4 * t);
        if (t < 0.62 && L > 0.3 && (haute || ecart > 0.15)) { a.niveau(3, () => lierre(a, x, h - 0.2, z, nx, nz, L, n, 0.13)); a.niveau(4, () => lierre(a, x, h - 0.2, z, nx, nz, L, n, 0.4)); }
        else if (haute) a.niveau(3, () => fougere(a, x + nx * 0.05, h - 0.5 - 0.5 * hasard(3, i), z + nz * 0.05, 0.3 + 0.16 * t, 9, true));
        s += 0.75 + 0.8 * hasard(i, 9.1);
      }
      // (le bord, entre le garde-corps et le vide)
      for (const cote of [-1, 1]) {
        for (let z = 73; z > -66; z -= 1.15) {
          const t = hasard(z * 1.9, cote * 5.1), q = auBord(cote, z + 0.6 * t, 1.75 + 0.55 * hasard(z, cote));
          if (sousTablier(q.x, q.z, 1) !== null || (cote < 0 && (Math.abs(z - CASCADE.z) < 2.2 || Math.abs(z - ESCALIER.z0 + 1.2) < 2.4))) continue;
          const a = morceauBord(q.z);
          if (t < 0.46) a.niveau(3, () => fougere(a, q.x, q.y - 0.04, q.z, 0.4 + 0.24 * hasard(q.x, 3), 9, true));
          else if (t < 0.7) a.houppe(0.34 + 0.2 * hasard(q.z, q.x), t < 0.58 ? P.jungleFonce : '#5f9c48', { x: q.x, y: q.y + 0.12, z: q.z, sy: 0.72, sx: 1.25, sorte: 'persistant', graine: 0.5 }, 0);
        }
      }
    }
    else {
    let i = 0;
    for (const cote of [-1, 1]) {
      for (let k = 0; k < AXE.length; k += 3) {
        const p = AXE[k];
        if (p[1] > 120 || p[1] < -162) continue;
        // (pas devant la cascade, l'escalier, les ponts, ni l'arrivée de la rivière Iwato)
        if (cote < 0 && (Math.abs(p[1] - CASCADE.z) < 4.5 || (p[1] > ESCALIER.z0 - 4 && p[1] < PONTON.z1 + 1) || Math.abs(p[1] + 121) < 5)) continue;
        if (Math.abs(p[1] - PONT_S.z) < 4 || Math.abs(p[1] - PONT_N.z) < 4) continue;
        // (ni devant le belvédère de la promenade : de là, on voit la cascade en face)
        if (cote > 0 && Math.abs(p[1] - VUE_CASCADE.z) < 8) continue;
        i++;
        const t = hasard(p[1] * 0.37, cote * 1.7);
        if (t > 0.42) continue;
        const ox = cote * p[3], oz = cote * p[4], d = p[2] + 0.7 + 1.1 * hasard(p[1], cote + 3);
        const x = p[0] + ox * d, z = p[1] + oz * d, y = terrain(x + ox * 1.5, z + oz * 1.5);
        const a = morceauBord(z), h = 6 + 4 * hasard(i, 2.2), virage = p[1] > 92 || p[1] < -146;
        // le tronc penche vers la gorge (la lumière vient de là) : un arbre posé un peu en arrière, dont le houppier avance
        // (aux virages des deux bouts, qu'on ne voit que de loin : plus simples)
        if (t < 0.26) a.arbreTouffu(x - ox * 0.4, z - oz * 0.4, h, ERABLE, { y, bas: y - 0.4, sorte: 'houppierErable', caduc: !virage, large: 1.25, graine: hasard(x, z), loin: virage });
        else a.arbreTouffu(x - ox * 0.3, z - oz * 0.3, h * 1.1, PERSISTANT, { y, bas: y - 0.4, sorte: 'persistant', large: 1.2, loin: virage });
      }
    }
    // les fougères et les buissons des parois, et les rideaux de lierre qui pendent du bord
    for (const cote of [-1, 1]) {
      for (let k = 0; k < AXE.length; k += 2) {
        const p = AXE[k];
        if (p[1] > 118 || p[1] < -160) continue;
        if (cote < 0 && (Math.abs(p[1] - CASCADE.z) < 2.6 || (p[1] > ESCALIER.z0 - 3 && p[1] < PONTON.z1 + 0.5))) continue;
        const ox = cote * p[3], oz = cote * p[4], fx = p[0] + ox * p[2], fz = p[1] + oz * p[2], a = morceauBord(fz), u = hasard(fx * 2.3, fz * 1.9);
        // (rien sous les ponts : les buissons du bord poussaient sur le tablier)
        if (sousTablier(fx, fz, 1.2) !== null) continue;
        const haut = terrain(fx + ox * 2.6, fz + oz * 2.6);
        // une touffe de fougères ou un petit buisson, accroché au rebord d'une colonne, à mi-hauteur (ou en haut)
        if (u < 0.35) {
          const yy = NIV + 2 + (haut - NIV - 2) * hasard(fz, fx * 0.7);
          a.houppe(0.45 + 0.4 * hasard(fx, fz), u < 0.15 ? P.mousseRocheFonce : P.jungleFonce, { x: fx - ox * 0.15, y: yy, z: fz - oz * 0.15, sy: 0.6, sorte: 'persistant' }, 0);
        }
        // le haut de la paroi : un liseré de buissons et d'herbes
        if (u > 0.55) a.houppe(0.55 + 0.35 * hasard(fz, fx), P.jungleFonce, { x: fx + ox * 0.8, y: haut + 0.25, z: fz + oz * 0.8, sy: 0.7, sorte: 'persistant' }, 0);
        // un rideau de lierre : quelques mètres de feuilles qui pendent du bord, collées à la paroi
        if (u > 0.9) {
          const l = 3 + 6 * hasard(fx * 3, fz), w = 0.5 + 0.5 * hasard(fz * 3, fx);
          a.piece(new THREE.PlaneGeometry(w, l, 1, 3), P.mousseRocheFonce, { x: fx - ox * 0.13, y: haut - l / 2 + 0.2, z: fz - oz * 0.13, ry: Math.atan2(-ox, -oz), trait: false, sorte: 'persistant', deformer: (x2, y2, z2) => [x2 + Math.sin(y2 * 2.1 + fx) * 0.08, y2, z2 + (y2 < -l * 0.3 ? (x2 > 0 ? 0.06 : -0.06) : 0)] });
        }
      }
    }
    }
    for (const [k, a] of MORCEAUX_BORD) poser(a.fin(0, peinture), 0, 0, { y: 0, trait: k * 30 > -150 && k * 30 < 84 });
  }

  // ---------------------------------------------------------------- La forêt
  // Tout autour, la forêt des montagnes de Kyūshū : des plantations de cèdres (sugi) serrées, des chênes persistants, des
  // feuillus et des érables (plus nombreux près de la gorge). Près de là où l'on marche (à moins de 40 m), des arbres
  // détaillés ; plus loin, simplifiés ; au-delà de 150 m, sans trait d'encre. Par morceaux de 48 m (la caméra ne dessine
  // que ceux qu'elle voit).
  const FORET = new Map();
  const foret = (x, z, loin) => {
    const k = loin ? `L${Math.floor(Math.atan2(x + 30, z + 30) * 2)}` : `${Math.floor(x / 48)},${Math.floor(z / 48)}`;
    if (!FORET.has(k)) FORET.set(k, atelier());
    return FORET.get(k);
  };
  {
    const tire = (() => { let s = 4417; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    const pied = (x, z, r) => Math.min(terrain(x, z), terrain(x + r, z), terrain(x - r, z), terrain(x, z + r), terrain(x, z - r));
    const BATIS = [[CHIHO.x - 5.5, CHIHO.x + 5.5, CHIHO.z - 7, CHIHO.z + 7], [BOUTIQUE.x - 4.5, BOUTIQUE.x + 4.5, BOUTIQUE.z - 5, BOUTIQUE.z + 5]];
    /** Pas d'arbre : là où l'on marche (et un mètre autour), la gorge, l'étang, la vallée de l'Iwato, les bâtiments. */
    const sansArbre = (x, z) => {
      for (const [dx, dz] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (dansLeCadre(x + dx, z + dz)) return true;
      const g = surGorge(x, z);
      if (g.d < g.w + 3.3) return true;
      if (Math.hypot(x - ETANG.x, z - ETANG.z) < ETANG.r + 3) return true;
      if (x < 4 && z > -150 && (z < -106 || (x < -82 && z < -55))) { const v = surIwato(x, z); if (v.d < (v.cote > 0 ? PIED_NORD(v.cx) + 2.6 : 7)) return true; }
      // (au-dessus de la grotte des dieux, le sol est creusé jusqu'à son sol : pas d'arbre qui flotterait sur la voûte)
      { const ex = (x - YASU.x) / (YASU.rx + 3), ez = (z - YASU.z) / (YASU.rz + 3); if (z < YASU.z + 1 && ex * ex + ez * ez < 1) return true; }
      for (const [x0, x1, z0, z1] of BATIS) if (x > x0 && x < x1 && z > z0 && z < z1) return true;
      if (vueGrotte(x, z)) return true;
      if (x > SANCT.x0 - 1 && x < SANCT.x1 + 1 && z > SANCT.z0 - 1 && z < SANCT.z1 + 1) return true;
      // (l'escalier de la rivière Iwato, et deux mètres au-delà de ses bouts : leur houppier le couvrait)
      { const [[ax, az], [bx, bz]] = DESCENTE, l = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / l, ez = (bz - az) / l, u = (x - ax) * ex + (z - az) * ez; if (u > -2 && u < l + 2 && Math.abs((x - ax) * ez - (z - az) * ex) < 4.5) return true; }
      return false;
    };
    const cedre = (x, z, h, pres, loin) => {
      const a = foret(x, z, loin), y = terrain(x, z), rb = 0.2 + h * 0.015, bas = pied(x, z, rb + 0.15) - 0.25;
      if (pres) a.sugi(x, z, h, { y, bas, rTronc: rb, vert: P.cedre, vertFonce: P.cedreFonce, tronc: '#5e4030', loin: !pres });
      else {
        a.cylindre(0.15 + h * 0.012, rb, h * 0.3 + y - bas, 5, '#5a4030', { x, y: (y + h * 0.3 + bas) / 2, z });
        for (const [rr, hh, k] of [[0.24, 0.42, 0.42], [0.18, 0.36, 0.64], [0.11, 0.3, 0.86]]) a.cone(h * rr, h * hh, loin ? 5 : 7, k > 0.5 ? P.cedre : P.cedreFonce, { x, y: y + h * k - h * hh * 0.25, z, ry: k * 3 + x, sorte: 'conifere' });
      }
      noterArbre(x, z, 1.3 + h * 0.08);
      TRONCS.push([x, z]);
    };
    const feuillu = (x, z, h, couleurs, sorte, pres, loin, caduc) => {
      const a = foret(x, z, loin), y = terrain(x, z), bas = pied(x, z, 0.035 * h + 0.1) - 0.25, g = hasard(x * 0.7, z * 0.9);
      if (pres) a.arbreTouffu(x, z, h, couleurs, { y, bas, sorte, graine: g, caduc, large: 1.1 });
      else {
        const touffes = [[0, 0.72, 0, 0.38], [-0.24, 0.6, 0.1, 0.28], [0.24, 0.62, -0.08, 0.28]].map(([dx, dy, dz, rr]) => [x + dx * h, y + dy * h, z + dz * h, rr * h]);
        a.baton([x, bas, z], [x + 0.1, y + h * 0.5, z], 0.035 * h, '#7a5a40', 5);
        touffes.forEach(([tx, ty, tz, rr], k) => a.houppe(rr, couleurs[k % couleurs.length], { x: tx, y: ty, z: tz, sy: 0.85, sorte, graine: g }, 0));
      }
      noterArbre(x, z, 0.33 * h);
      TRONCS.push([x, z]);
    };
    // près du parcours : un semis serré (4,6 m), des arbres détaillés ; jusqu'aux virages des deux bouts de la gorge, mais
    // là, des arbres simplifiés (on les voit des ponts, de loin) ; et trois rangs de plus à l'ouest, au bord du virage de
    // l'Iwato (simplifiés : on les voit du pont, au-dessus des colonnes)
    const semis = (gx, gz, loinForce) => {
      const x = gx + (hasard(gx * 0.71, gz * 1.31) - 0.5) * 3.8, z = gz + (hasard(gz * 0.67, gx * 1.13) - 0.5) * 3.8;
      if (sansArbre(x, z)) return;
      const t = hasard(x * 1.7, z * 2.3), g = surGorge(x, z), presGorge = g.d < g.w + 16;
      if (t < 0.1) return;
      const pres = !loinForce && z > -150 && z < 92;
      // (aux virages, loin : dans les morceaux de la forêt lointaine, sans trait d'encre)
      if (presGorge ? t < 0.4 : t < 0.68) cedre(x, z, 13 + 9 * hasard(z, x), pres, !pres);
      else if (presGorge ? t < 0.72 : t < 0.86) feuillu(x, z, 6 + 5 * hasard(z * 0.3, x), [P.feuillage, P.herbeFonce, '#7aa848'], pres ? 'houppierErable' : 'houppier', pres, !pres, pres);
      else feuillu(x, z, 7 + 5 * hasard(z, x * 0.3), [P.jungleFonce, P.feuillage, '#4f7f42'], 'persistant', pres, !pres, false);
    };
    for (let gx = -110; gx <= 52; gx += 4.6) for (let gz = -173; gz <= 128; gz += 4.6) semis(gx, gz, false);
    for (const gx of [-114.6, -119.2, -123.8]) for (let k = 5; k <= 25; k++) semis(gx, -173 + 4.6 * k, true);
    // plus loin, jusqu'à 320 m : des arbres simplifiés, plus épars, sans trait au-delà de 150 m
    for (let i = 0; i < 2600; i++) {
      const x = -330 + tire() * 600, z = -360 + tire() * 600;
      if (x > -112 && x < 54 && z > -176 && z < 130) continue;
      if (sansArbre(x, z)) continue;
      const r = Math.hypot(x + 30, z + 30), loin = r > 150;
      if (r > 330) continue;
      const t = tire();
      if (t < 0.62) cedre(x, z, 14 + 9 * tire(), false, loin);
      else feuillu(x, z, 8 + 5 * tire(), t < 0.8 ? [P.feuillage, P.herbeFonce, P.jungle] : [P.jungleFonce, P.feuillage, '#4f7f42'], t < 0.8 ? 'houppier' : 'persistant', false, loin, false);
    }
    // (doux : la lisière des montagnes du fond, une dentelle de cimes de cèdres sur chaque crête, et des bois plus sombres sur leurs pentes ; lisses, elles faisaient un papier découpé)
    if (DX) {
      const pos = [], couleurs = [], cime = (x, z, h, c) => {
        const y = terrain(x, z) - 2, l = Math.hypot(x, z), ux = -z / l, uz = x / l, w = h * 0.3;
        // (deux faces, le milieu avancé vers la vallée)
        const A = [x - ux * w, y, z - uz * w], B = [x + ux * w, y, z + uz * w], M2 = [x * (1 - w / l), y, z * (1 - w / l)], T = [x, y + h, z], n = [-x / l, 0.4, -z / l];
        triangle(pos, A, M2, T, n); triangle(pos, M2, B, T, n);
        couleurs.push(c, c);
      };
      for (let k = 0; k < 420; k++) {
        const an = ((k + 0.7 * hasard(k, 1)) / 420) * 2 * PI, sx = Math.sin(an), cz = Math.cos(an);
        let r = 440, m = -1;
        for (let q = 440; q < 712; q += 12) { const p = terrain(sx * q, cz * q) / q; if (p > m) { m = p; r = q; } }
        cime(sx * r, cz * r, 13 + 13 * hasard(k, 2), hasard(k, 3) > 0.5 ? '#48663c' : '#547443');
      }
      for (let k = 0; k < 1500; k++) {
        const an = hasard(k, 4.1) * 2 * PI, r = 400 + 290 * hasard(k, 5.3), x = Math.sin(an) * r, z = Math.cos(an) * r, b = bruitDoux(x, z, 90);
        if (b > 0.5) cime(x, z, 14 + 12 * hasard(k, 6), b > 0.62 ? '#3f5c38' : '#4b6a3d');
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      foret(400, 0, true).piece(g, '#48663c', { couleurs, trait: false, nuance: 0.05 });
    }
    // la pente de la rivière Iwato, sous le sanctuaire : des fougères, des buissons (pas sur l'escalier ni la corniche) ; et
    // celle du dedans du virage, puis du ravin (sa rive est)
    for (let sa = S_FALAISE - 12; sa < 68; sa += 1.6) {
      const [ax, az, , nx, nz] = surAxeI(sa);
      for (let k = 0; k < 3; k++) {
        if (hasard(sa * 3, k + 7) < 0.3) continue;
        const d = 6 + k * 1.9 + hasard(sa, k + 7) * 1.2, x = ax - nx * d, z = az - nz * d, a = foret(x, z, false), y = terrain(x, z);
        if (surIwato(x, z).d < 5.5) continue;
        a.houppe(0.5 + 0.45 * hasard(z, x), k % 2 ? P.jungleFonce : P.fougere, { x, y: y + 0.2, z, sy: 0.65, sorte: 'persistant' }, 1);
      }
    }
    for (let x = -93.6; x < -8; x += 1.6) {
      for (let k = 0; k < 3; k++) {
        const v = surIwato(x, -120), d = 6 + k * 1.9 + hasard(x, k) * 1.2, z = v.cz + d;
        if (surLaLigne(DESCENTE, x, z).d < 2.1 || hasard(x * 3, k) < 0.3 || vueGrotte(x, z)) continue;
        const a = foret(x, z, false), y = terrain(x, z);
        a.houppe(0.5 + 0.45 * hasard(z, x), k % 2 ? P.jungleFonce : P.fougere, { x, y: y + 0.2, z, sy: 0.65, sorte: 'persistant' }, 1);
      }
    }
    for (const [k, a] of FORET) poser(a.fin(0, peinture), 0, 0, { y: 0, trait: !k.startsWith('L') });
  }

  // ---------------------------------------------------------------- La lisière : là où s'arrête le parcours
  // (comme à Gokayama : le long du bord de ce qu'on parcourt, du côté de la forêt, des touffes de sasa, des fougères, de
  // jeunes cèdres ; on voit où le chemin s'arrête, plutôt qu'un mur invisible dans l'herbe)
  {
    // (par morceaux de 30 m : la caméra ne dessine que ceux qu'elle voit, et leur trait d'encre seulement de près)
    const MORCEAUX = new Map(), morceau = (x, z) => { const k = `${Math.floor(x / 30)},${Math.floor(z / 30)}`; if (!MORCEAUX.has(k)) MORCEAUX.set(k, atelier()); return MORCEAUX.get(k); };
    // (ce qui est déjà planté le long du bord, par cases de 4 m : on ne plante que là où rien n'est à moins de 1,3 m)
    const PLANTES = new Map(), cle = (x, z) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`, haies = [];
    const planter = (x, z) => { const k = cle(x, z); if (!PLANTES.has(k)) PLANTES.set(k, []); PLANTES.get(k).push([x, z]); };
    const proche = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [px, pz] of PLANTES.get(`${Math.floor(x / 4) + i},${Math.floor(z / 4) + j}`) || []) if ((px - x) ** 2 + (pz - z) ** 2 < r * r) return true; return false; };
    for (const [tx, tz] of TRONCS) if (tx > -112 && tx < 54 && tz > -152 && tz < 94) planter(tx, tz);
    for (let x = -108; x <= 50; x += 1.0) {
      for (let z = -148; z <= 90; z += 1.0) {
        if (dansLeCadre(x, z)) continue;
        let bord = false;
        for (const [dx, dz] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) if (dansLeCadre(x + dx, z + dz)) { bord = true; break; }
        if (!bord) continue;
        const g = surGorge(x, z);
        if (g.d < g.w + 3.0) continue; // (la gorge : le garde-corps)
        if (z < -106 && x < 4) { const v = surIwato(x, z); if (v.d < 8) continue; }
        // (ni dans la grotte des dieux : le fond de ce qu'on y parcourt est un bord, et la lisière y plantait de jeunes cèdres
        // et des buissons, sous la voûte ; le propriétaire, 2026-10-26 : « il y a des arbres qui dépassent dedans »)
        { const ex = (x - YASU.x) / (YASU.rx + 3), ez = (z - YASU.z) / (YASU.rz + 3); if (z < YASU.z + 1.5 && ex * ex + ez * ez < 1) continue; }
        if (vueGrotte(x, z)) continue;
        if (Math.hypot(x - ETANG.x, z - ETANG.z) < ETANG.r + 1.6) continue;
        // (à côté de l'escalier du sanctuaire : des buissons dans le creux, pas sur les murets ni les marches, pas de cèdre)
        const ed = versDescente(x, z), pres = ed.u > -1.5 && ed.u < ed.L + 1.5;
        if (pres && ed.w < 2.2) continue;
        if (proche(x, z, 1.3)) continue;
        const u = pres && ed.w < 4.5 ? hasard(x * 1.9, z * 2.3) * 0.7 : hasard(x * 1.9, z * 2.3);
        const y = terrain(x, z), a = morceau(x, z);
        planter(x, z);
        // (ce qui arrête : la touffe et 25 cm, le corps du voyageur ; le bas des branches du jeune cèdre)
        if (u < 0.72) {
          const r = 0.6 + 0.4 * hasard(z, x);
          a.houppe(r, u < 0.4 ? '#4f7a3c' : P.jungleFonce, { x, y: y + 0.25, z, sy: 0.72, sorte: 'persistant' }, u < 0.55 ? 1 : 0);
          haies.push([x, z, r + 0.25]);
        } else {
          const h = 3 + 2.5 * hasard(x, z);
          a.sugi(x, z, h, { y, bas: y - 0.2, loin: true, vert: P.cedre, vertFonce: P.cedreFonce, tronc: '#5e4030' });
          haies.push([x, z, 0.18 * h + 0.2]);
        }
      }
    }
    // (après la plantation : les buissons ne comptent pas encore dans le cadre qui dit où planter)
    for (const [x, z, r] of haies) {
      for (let i = Math.floor((x - r) / 2); i <= Math.floor((x + r) / 2); i++) {
        for (let j = Math.floor((z - r) / 2); j <= Math.floor((z + r) / 2); j++) {
          const k = cleHaie(i, j);
          if (!HAIES.has(k)) HAIES.set(k, []);
          HAIES.get(k).push([x, z, r]);
        }
      }
    }
    for (const a of MORCEAUX.values()) poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- Les barques : celle qu'on loue, celles des promeneurs
  // (la coque et les rames de la barque du joueur, que le moteur anime : balade.js, piloter)
  const ICI = (lx, ly, lz, o = {}) => ({ ...o, x: lx, y: ly, z: lz });
  const tourner = (a, b, f) => { const d = ((b - a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return a + d * Math.min(1, f); };
  // (la barque et la rame : formeBarque, barque, geoRame, rameDe, plus haut, avec les barques amarrées)
  const QUAI = (() => { const [px] = piedParoi(-1, 46.6); return { x: X_AMARRE, z: 46.6, cap: PI, ponton: px + 2.4 }; })();
  // les barques amarrées du décor (des obstacles pour la nôtre) et celles des promeneurs (qui rament dans le bassin)
  const AMARREES = [50.2, 53.5, 56.6].map((z) => [QUAI.x, z]);
  const promeneurs = (() => {
    const objet = new THREE.Group(), liste = [];
    const TENUES = [
      [{ taille: 1.0, peau: P.peau, cheveux: '#3a2a20', coiffure: 'court', haut: '#5a7a9a', manches: 'courtes', bas: { sorte: 'pantalon', c: '#3a3a42' }, chaussures: P.blanc, semelle: '#3a3236', pose: 'ramer' },
        { taille: 0.96, peau: '#f2c9a8', cheveux: '#4a3428', coiffure: 'queue', chapeau: { sorte: 'soleil', c: '#f2e6c4' }, haut: '#e8a8b8', manches: 'courtes', bas: { sorte: 'jupe', c: '#5a6a8a' }, chaussures: '#f4f0e6', semelle: '#3a3236' }],
      [{ taille: 1.02, peau: '#f0c8a6', cheveux: '#d8b878', coiffure: 'court', haut: '#e8913a', manches: 'courtes', bas: { sorte: 'short', c: '#3d5a8f' }, chaussures: P.blanc, semelle: '#3a3236', pose: 'ramer' },
        { taille: 0.7, peau: P.peau, cheveux: '#2a2420', coiffure: 'court', chapeau: { sorte: 'casquette', c: '#e8452e', c2: '#ffffff' }, haut: '#f2c443', manches: 'courtes', bas: { sorte: 'short', c: '#3d5a8f' }, chaussures: P.blanc, semelle: '#3a3236' }],
    ];
    const BOUCLES = [{ cx: 2.4, cz: 26, rx: 3.6, rz: 8.5, sens: 1, v: 0.75 }, { cx: 2.2, cz: -2.5, rx: 2.4, rz: 6.2, sens: -1, v: 0.6 }];
    BOUCLES.forEach((bo, i) => {
      const g = new THREE.Group(), coque = new THREE.Group();
      coque.add(ctx.maillage(barque(atelier(), ICI).fin(0, true)), masqueBarque());
      const rames = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * TOLET[0], TOLET[1], TOLET[2]); p.add(ctx.maillage(rameDe(atelier(), s).fin(0, false))); coque.add(p); return p; });
      g.add(coque);
      const gens = TENUES[i].map((T, k) => {
        const q = creerPersonnage(ctx.perso || ctx, T);
        q.asseoir(true);
        if (DOUX && !k) T.poignees = [new THREE.Vector3(), new THREE.Vector3()];
        q.objet.position.set(0, 0.22 - 0.38, k ? 0.85 : 0.05);
        q.objet.rotation.y = k ? 0 : PI;
        coque.add(q.objet);
        return q;
      });
      objet.add(g);
      // (leurs traits d'encre : le second maillage de chaque morceau ; loin de la caméra, on ne les dessine plus)
      const traits = [];
      g.traverse((o) => { if (o.isMesh && o.parent?.children.length === 2 && o.parent.children[1] === o && o.parent.children[0].geometry === o.geometry) traits.push(o); });
      // (la phase du rameur : personnages.js, la pose « ramer » ; ses rames la suivent)
      const T0 = TENUES[i][0], dec = (T0.taille || 1) * 7.3 + (T0.haut?.length || 0);
      liste.push({ ...bo, g, coque, rames, gens, traits, dec, mains: DOUX ? [T0.poignees[1], T0.poignees[0]] : null, taille: T0.taille || 1, loin: false, t: i * 2.1, x: bo.cx, z: bo.cz, cap: 0, arret: 0 });
    });
    return {
      objet, liste,
      maj(dt, temps, c) {
        for (const b of liste) {
          // (loin de la caméra : plus de traits d'encre, une trentaine d'appels de dessin de moins ; très loin, plus de barque)
          const d = c.oeil ? Math.hypot(c.oeil.x - b.x, c.oeil.z - b.z) : 0, loin = d > 35;
          if (loin !== b.loin) { b.loin = loin; for (const t of b.traits) t.visible = !loin; }
          b.g.visible = d < 140;
          // il attend que la barque du joueur s'écarte ; sinon, il fait le tour de sa boucle
          const j = c.joueur, gene = Math.hypot(j.x - b.x, j.z - b.z) < 3.2 && j.y < NIV + 1;
          if (!gene) b.t += (b.sens * b.v * dt) / ((b.rx + b.rz) / 2);
          const x = b.cx + b.rx * Math.sin(b.t), z = b.cz + b.rz * Math.cos(b.t);
          const vx = b.rx * Math.cos(b.t) * b.sens, vz = -b.rz * Math.sin(b.t) * b.sens;
          b.x = x; b.z = z;
          b.cap = tourner(b.cap, Math.atan2(vx, vz), dt * 2);
          b.g.position.set(x, NIV - 0.03 + 0.025 * Math.sin(temps * 1.6 + b.cx), z);
          const p0 = (temps + b.cx) * 2.6 + b.dec, ph = p0 + 0.35 * Math.sin(p0);
          b.g.rotation.set(0.01 * Math.sin(temps * 1.2 + b.cz) - (gene ? 0 : 0.025 * Math.max(0, Math.cos(ph))), b.cap, 0.012 * Math.sin(temps * 1.0), 'YXZ');
          b.rames.forEach((r, k) => { const s = k ? 1 : -1; r.rotation.set(0, s * (BALAYAGE ? BALAYAGE[0] + BALAYAGE[1] * Math.sin(ph) : 0.15 + (gene ? 0.05 : 0.45) * Math.sin(ph)), s * (0.12 + (gene ? 0.1 : 0.2 * Math.max(0, -Math.cos(ph)) - 0.05 * Math.max(0, Math.cos(ph))))); });
          if (b.mains) poigneesRames(b.rames, { y: 0.22 - 0.38, z: 0.05, poignee: POIGNEE, echelle: b.taille, sortie: b.mains });
          for (const q of b.gens) q.animer(dt, 0, temps + b.cx);
        }
        return [];
      },
    };
  })();
  animes.push({ objet: promeneurs.objet, maj: (dt, temps, c) => promeneurs.maj(dt, temps, c) });
  /** L'eau où la barque peut aller (avec une marge) : entre les parois, du ponton jusqu'aux rapides du « saut de la lance ». */
  // (la paroi ouest, derrière l'escalier et le ponton : des blocs pour la caméra, qui s'arrête devant au lieu d'y entrer.
  // Leur haut 40 cm sous le plateau : 2026-10-26, « le long de la barrière, quand je marche, ça zoome et dézoome en
  // permanence » ; ils montaient à 1,5 m au-dessus du chemin du bord, invisibles, de 8 m de large ; la caméra, derrière le
  // joueur, y butait à chaque tranche de 2 m et se collait à 1,2 m de sa tête, puis reculait)
  for (let z = ESCALIER.z0 - 3; z < PONTON.z1 + 2; z += 2) {
    const [px] = piedParoi(-1, z + 1);
    monde.bloc(px - 8, px - 0.1, z, z + 2, NIV - 3, RIVE_O - 0.4);
  }
  const navigable = (x, z, marge = 0) => {
    if (z > 60 || z < -38.5) return false;
    const g = surGorge(x, z);
    let lim = g.w - 0.1 - marge;
    if (g.cote < 0 && z > ESCALIER.z0 - 2.6 && z < ESCALIER.z1 + 0.4) lim = Math.min(lim, g.w - ESCALIER.l - 0.2 - marge);
    // (le long du ponton : à 8 cm de son bord, qui est droit, alors que la paroi recule vers le sud)
    if (z > PONTON.z0 - 0.4 && z < PONTON.z1 + 0.5 && x < BORD_PONTON + 0.08 + marge) return false;
    return g.d < lim;
  };
  const barqueDuLieu = {
    niveau: NIV, quai: QUAI, debarque: [QUAI.ponton, QUAI.z, PI],
    coque: (a) => barque(a, ICI), rame: rameDe, tolet: TOLET, siege: 0.05, assise: 0.24, proue: 0.86, poignee: POIGNEE, balayage: BALAYAGE,
    masque: masqueBarque,
    /** Une rame rangée dans la barque amarrée (couchée sur les bancs) ; groupe : son pivot, dans le repère de la barque. */
    rangerRame(groupe, s) { const q = RANGEE(s); groupe.position.set(q.x, q.y, q.z); groupe.rotation.set(q.rx, q.ry, q.rz, 'YXZ'); },
    zone: navigable, courant: [0, 0.12],
    camera: (x, z) => { const g = surGorge(x, z); return g.d < g.w - 0.35; },
    obstacles: () => {
      const l = ROCHERS.slice();
      for (const [x, z] of AMARREES) l.push([x, z - 0.8, 0.62], [x, z + 0.8, 0.62]);
      for (const b of promeneurs.liste) { const s = Math.sin(b.cap), c = Math.cos(b.cap); l.push([b.x + s * 0.9, b.z + c * 0.9, 0.62], [b.x - s * 0.9, b.z - c * 0.9, 0.62]); }
      return l;
    },
    arrose: { x: CASCADE_PIED.x, z: CASCADE_PIED.z, r: 2.6 },
    async surCascade(jeu) {
      await jeu.dire(jeu.tx('sousCascade'));
      if (!jeu.aTampon('barque')) await jeu.tampon('barque');
      await jeu.dire(jeu.tx('sousCascadeCompagnon')[jeu.compagnon], 'compagnon');
    },
  };

  // ---------------------------------------------------------------- Une tache de lumière (les lueurs), les points lumineux
  const tache = typeof document === 'undefined' ? null : (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.22, 'rgba(255,255,255,0.85)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const points = (n, taille, couleur, attenue = true) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Points(geo, new THREE.PointsMaterial({ size: taille, sizeAttenuation: attenue, vertexColors: true, color: couleur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: tache, fog: false }));
    m.frustumCulled = false;
    return m;
  };

  // ---------------------------------------------------------------- Les carpes de l'étang (et un esturgeon)
  // (refaites le 2026-10-26, « remodélise les poissons avec plus de détails » : c'étaient un œuf, une boule pour tête et un
  // cône pour queue. Maintenant un corps de poisson, des anneaux du museau à la queue : la tête ronde, le dos bombé, le
  // pédoncule fin ; des nageoires minces (les pectorales en éventail, la dorsale, les pelviennes, l'anale), leurs rayons, leur
  // bout plus clair ; la queue fourchue ; les barbillons, la bouche, les yeux cerclés de clair ; les robes des variétés de
  // carpes. L'esturgeon : son rostre, ses barbillons sous le museau, ses rangs de plaques osseuses, sa queue au lobe du haut
  // plus long. Chacun en trois morceaux, l'avant, l'arrière et la queue, qui ondulent en nageant et se courbent en tournant.
  // Le modèle et la nage sont dans carpes.js, avec celles des douves de Himeji.)
  const carpes = (() => {
    const objet = new THREE.Group();
    // Où une carpe peut aller : à plus d'un cinquième du rayon de l'étang de sa rive (l'eau y est assez profonde) et à plus de
    // 2,9 m du milieu de l'îlot (ses pierres vont jusqu'à 2,45 m) ; marge : la distance à ce bord, positive dedans. Son museau
    // peut aller 45 cm plus près (carpes.js, nager).
    // (2026-10-26, « au milieu, là où il y a les cailloux et le petit sapin, les poissons se bloquent » : chacune visait un point
    // au hasard, souvent derrière l'îlot, et s'arrêtait net dès que son pas suivant y entrait ; puis un autre point, à chaque
    // image : elles tremblaient sur place, le nez dans les pierres. Maintenant elles visent un point qu'elles voient (le chemin
    // ne passe pas par l'îlot), s'écartent des bords et des autres avant d'y arriver, et tournent sans s'arrêter.)
    const R_ILOT = ILOT.r + 1.0;
    const marge = (x, z) => Math.min(rayonEtang(Math.atan2(x - ETANG.x, z - ETANG.z)) * 0.8 - Math.hypot(x - ETANG.x, z - ETANG.z), Math.hypot(x - ILOT.x, z - ILOT.z) - R_ILOT);
    const voit = (x0, z0, x1, z1) => surLaLigne([[x0, z0], [x1, z1]], ILOT.x, ILOT.z).d > R_ILOT + 0.3;
    const but = (k, temps) => {
      for (let e = 0; e < 16; e++) {
        const a = hasard(temps * 3.1 + e, k.ph) * 2 * PI, r = 7 * Math.sqrt(hasard(k.ph + e * 1.7, temps)), x = ETANG.x + Math.sin(a) * r, z = ETANG.z + Math.cos(a) * r;
        if (marge(x, z) > 0.5 && Math.hypot(x - k.x, z - k.z) > 2 && voit(k.x, k.z, x, z)) return [x, z];
      }
      return null;
    };
    const liste = [];
    for (let i = 0; i < 9; i++) {
      const f = fabriquerCarpe(ctx, i, { esturgeon: i === 8 });
      objet.add(f.g);
      let x = ETANG.x, z = ETANG.z;
      for (let e = 0; e < 40; e++) {
        const a = hasard(i, 2 + e) * 2 * PI, r = 2 + 5 * hasard(i + e, 5);
        x = ETANG.x + Math.sin(a) * r; z = ETANG.z + Math.cos(a) * r;
        if (marge(x, z) > 0.5) break;
      }
      liste.push({ ...f, x, z, cap: hasard(i, 9) * 2 * PI, cible: null, prof: i === 8 ? 0.4 : 0.26 + 0.1 * hasard(i, 7), ph: i * 1.3, th: i, taux: 0 });
    }
    return {
      objet,
      maj(dt, temps, c) {
        const j = c.joueur, loin = Math.hypot(j.x - ETANG.x, j.z - ETANG.z) > 55;
        objet.visible = !loin;
        if (loin) return [];
        dt = Math.min(dt, 0.1);
        // (la nuit, elles dorment au fond : lentes, un peu plus bas)
        const dort = c.nuit;
        for (const k of liste) {
          if (!k.cible || Math.hypot(k.x - k.cible[0], k.z - k.cible[1]) < 1 || !voit(k.x, k.z, k.cible[0], k.cible[1])) k.cible = but(k, temps);
          const taux = nager(k, liste, dt, (0.3 + 0.08 * Math.sin(temps * 0.37 + k.ph)) * (1 - 0.8 * dort) * k.k, marge);
          const lacet = onduler(k, dt, taux, dort);
          k.g.position.set(k.x, ETANG.eau - k.prof - 0.15 * dort + 0.008 * Math.sin(temps * 1.3 + k.ph), k.z);
          k.g.rotation.set(0, k.cap + lacet, 0);
        }
        return [];
      },
    };
  })();
  animes.push({ objet: carpes.objet, maj: (dt, temps, c) => carpes.maj(dt, temps, c) });

  // ---------------------------------------------------------------- Les nouilles qui glissent (流しそうめん)
  // Des écheveaux de nouilles blanches lâchés en haut de la gouttière par la cuisinière : ils glissent avec l'eau jusqu'au
  // baquet du bas. Le jeu : les attraper avec ses baguettes quand ils passent devant soi (le bouton A, au bon moment).
  const SIEGE_SOMEN = { x: SOMEN.x + 0.85, z: SOMEN.z0 + 1.0 + 2 * 1.9 };
  const somen = (() => {
    const objet = new THREE.Group(), N = 4, L = SOMEN.z1 - SOMEN.z0;
    const ech = Array.from({ length: N }, () => {
      const a = atelier();
      for (let k = 0; k < 7; k++) a.baton([(hasard(k, 1) - 0.5) * 0.06, 0.012 + 0.008 * hasard(k, 2), -0.12], [(hasard(k, 3) - 0.5) * 0.06, 0.012 + 0.008 * hasard(k, 4), 0.12], 0.008, '#f8f6ee', 4, { trait: false });
      const m = ctx.maillage(a.fin(0, false), false, false);
      m.visible = false;
      objet.add(m);
      return { m, t: -1, attrape: false };
    });
    let actif = false, prochain = 0, lances = 0;
    return {
      objet,
      /** Le jeu commence (ou s'arrête) : des écheveaux lâchés toutes les deux secondes environ. */
      jouer(oui) { actif = oui; prochain = 0.6; lances = 0; for (const e of ech) { e.t = -1; e.m.visible = false; } },
      /** Combien d'écheveaux sont partis depuis le début. */
      get lances() { return lances; },
      /** Un écheveau passe-t-il devant le siège ? (vrai : il est attrapé, il disparaît dans le bol) */
      attraper() {
        for (const e of ech) {
          if (e.t < 0 || e.attrape) continue;
          const z = SOMEN.z0 + L * e.t;
          if (Math.abs(z - SIEGE_SOMEN.z) < 0.5) { e.attrape = true; e.t = -1; e.m.visible = false; return true; }
        }
        return false;
      },
      maj(dt) {
        if (!actif) return [];
        prochain -= dt;
        if (prochain <= 0) {
          const e = ech.find((q) => q.t < 0);
          if (e) { e.t = 0; e.attrape = false; e.m.visible = true; lances++; }
          prochain = 1.7 + 0.9 * Math.random();
        }
        for (const e of ech) {
          if (e.t < 0) continue;
          e.t += dt / 2.6;
          if (e.t >= 1) { e.t = -1; e.m.visible = false; continue; }
          // (juste au-dessus du filet d'eau, 3 cm sous le bord : on les voit glisser)
          const z = SOMEN.z0 + L * e.t, y = SOMEN.y0 + (SOMEN.y1 - SOMEN.y0) * e.t - 0.033;
          e.m.position.set(SOMEN.x + 0.01 * Math.sin(e.t * 30), y, z);
          e.m.rotation.set(0, 0.2 * Math.sin(e.t * 9), 0);
        }
        return [];
      },
    };
  })();
  animes.push({ objet: somen.objet, maj: (dt) => somen.maj(dt) });

  // ---------------------------------------------------------------- La grotte des dieux : les pierres qu'on pose
  const tas = (() => {
    const objet = new THREE.Group(), poses = [];
    return {
      objet,
      /** Une pierre de plus, posée par le voyageur sur un petit tas près du chemin (jusqu'à cinq). */
      ajouter() {
        const k = poses.length;
        if (k >= 5) return;
        const r = 0.17 - k * 0.022, y = TAS.sol - 0.02 + [0, 0.13, 0.24, 0.33, 0.41][k];
        const m = ctx.maillage(atelier().piece(new THREE.IcosahedronGeometry(r, 0), ['#6a6460', '#7a7470', '#5a5450', '#8a847a', '#4e4a46'][k], { sy: 0.5, ry: k * 1.3, nuance: 0.08 }).fin(0, false), false, false);
        m.position.set(TAS.x + 0.02 * k, y + r * 0.45, TAS.z);
        objet.add(m);
        poses.push(m);
      },
      maj() { return []; },
    };
  })();
  animes.push({ objet: tas.objet, maj: () => [] });
  {
    // le tas où l'on pose sa pierre : un socle de trois pierres plates, près du chemin
    const a = atelier();
    for (let k = 0; k < 2; k++) a.piece(new THREE.IcosahedronGeometry(0.24 - k * 0.04, 0), '#6a6460', { x: TAS.x, y: TAS.sol - 0.06 + k * 0.1, z: TAS.z, sy: 0.45, ry: k, nuance: 0.08 });
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
  }

  // ---------------------------------------------------------------- Le secret : le miroir du soleil
  // Dans une fente entre deux colonnes de la paroi ouest, en amont de la cascade, juste au-dessus de l'eau, un vieux miroir
  // de bronze attrape le soleil : un éclat qui scintille (on le voit d'en haut, de la promenade, si l'on regarde bien ; de la
  // barque, on peut le prendre). Rapporté au lieu de prière, suspendu à l'arbre sacré face à la grotte d'Amaterasu : le ciel
  // s'assombrit comme une éclipse, les coqs chantent, le compagnon danse, la porte de pierre de la grotte s'écarte et la
  // lumière en jaillit ; le jour revient ; un koban sur la table des offrandes.
  const MIROIR = (() => { const [px, pz, ox, oz] = piedParoi(-1, -19.5); return { x: px - ox * 0.26, z: pz - oz * 0.26, y: NIV + 0.47, ox, oz, px, pz }; })();
  {
    // (refait le 2026-10-26, « refaire mieux le rocher où est posé le miroir, un truc un peu plus stylé » : c'étaient deux
    // boules de basalte et deux touffes rondes, de mousse et de fougère) Un tronçon de colonne de basalte tombé de la paroi,
    // debout dans l'eau, à six pans comme elle ; son dessus plat, où le miroir est posé, appuyé contre une petite pierre ;
    // des coussins de mousse sur ses arêtes ; à côté, un tambour plus bas et un autre, couché à moitié dans l'eau ; des
    // fougères qui pendent de la paroi au-dessus
    const a = atelier(), { px, pz, ox, oz } = MIROIR, lx = -oz, lz = ox, yT = NIV + 0.27;
    // (un point à d mètres de la paroi, vers l'eau, et à l mètres le long d'elle)
    const ici = (d, l) => [px - ox * d + lx * l, pz - oz * d + lz * l];
    const cap = Math.atan2(-ox, -oz);
    const tambour = (d, l, r, y0, y1, o = {}) => {
      const [x, z] = ici(d, l), h = y1 - y0;
      a.piece(new THREE.CylinderGeometry(r, r * 1.04, h, 6), P.basalte, {
        x, y: (y0 + y1) / 2, z, ry: cap + (o.tourne || 0), rx: o.rx || 0, rz: o.rz || 0, ordre: 'YXZ', nuance: 0.06,
        teinte: (qx, qy) => (qy > y1 - 0.02 ? (o.mousse ? P.mousseRoche : P.basalteClair) : qy < NIV + 0.08 ? P.basalteMouille : qy > y1 - 0.25 ? P.basalteClair : P.basalte),
      });
      return [x, z];
    };
    tambour(0.45, 0, 0.46, NIV - 1.3, yT, { tourne: 0.2 });
    tambour(0.5, -0.92, 0.32, NIV - 1.2, NIV + 0.06, { tourne: 0.5, mousse: true });
    // (le couché : une colonne tombée, en travers du courant, à moitié dans l'eau)
    tambour(0.75, 0.95, 0.27, NIV - 0.45, NIV + 0.45, { tourne: 1.2, rz: PI / 2 - 0.25 });
    // la pierre où le miroir s'appuie, contre la paroi
    const [xa, za] = ici(0.1, 0.05);
    rocherSculpte(a, xa, yT + 0.08, za, 0.17, { sx: 1.2, sy: 0.9, sz: 0.8, ry: cap, graine: 5.3, fond: -0.5, mousse: 0.3, finesse: 1 });
    // des coussins de mousse sur les arêtes du dessus (pas là où le miroir est posé)
    for (const [d, l, r] of [[0.62, 0.3, 0.16], [0.28, -0.32, 0.13], [0.7, -0.12, 0.1]]) {
      const [x, z] = ici(d, l);
      a.piece(new THREE.IcosahedronGeometry(r, 1), P.mousseRoche, { x, y: yT + 0.015, z, sy: 0.32, nuance: 0.08, sorte: 'persistant', teinte: (qx, qy, qz) => (bruitDoux(qx * 9, qz * 9, 1) > 0.5 ? P.mousseRoche : P.mousseRocheFonce) });
    }
    // des fougères accrochées à la paroi, au-dessus
    for (const [h, l, t] of [[0.95, 0.35, 0.9], [1.45, -0.4, 1.1], [0.55, -0.85, 0.75]]) {
      const [x, z] = ici(-0.05, l);
      fougereParoi(a, x, NIV + h, z, -ox, -oz, t);
    }
    poser(a.fin(0, peinture), 0, 0, { y: 0 });
    ROCHERS.push([...ici(0.5, 0), 0.75], [...ici(0.75, 0.95), 0.55], [...ici(0.5, -0.92), 0.5]);
  }
  let miroirPris = false;
  const miroir = (() => {
    const objet = new THREE.Group();
    // le miroir (refait le 2026-10-26, « le miroir ne ressemble pas trop à un miroir, et il scintille quand il est accroché à
    // l'arbre » : deux disques l'un dans l'autre, dont les faces de derrière étaient dans le même plan — elles scintillaient
    // en rayons —, et une face crème mate). Un disque de bronze tourné : devant, la face polie (un reflet : le ciel, la
    // verdure en bas, l'éclat du soleil, deux reflets en biais) ; derrière, le revers : le bord relevé, un anneau, un soleil
    // en relief de douze rayons et douze perles d'or, le bouton au milieu, où passe le cordon rouge
    const PROFIL_MIROIR = [
      [0, -0.052, '#7d6a3e'], [0.016, -0.05, '#7d6a3e'], [0.028, -0.043, '#7d6a3e'], [0.034, -0.03, '#8a7646'], [0.036, -0.016, '#9c8448'],
      [0.046, -0.013, '#9c8448'], [0.088, -0.013, '#c9ad62'], [0.092, -0.019, '#c9ad62'], [0.102, -0.019, '#c9ad62'], [0.106, -0.013, '#9c8448'],
      [0.162, -0.013, '#c9ad62'], [0.17, -0.024, '#c9ad62'], [0.196, -0.024, '#b89a52'], [0.2, -0.016, '#b89a52'], [0.2, 0.006, '#d8c890'], [0.192, 0.012],
    ];
    const corpsMiroir = (a) => {
      const pos = [], couleurs = [], K = 28;
      for (let j = 0; j + 1 < PROFIL_MIROIR.length; j++) {
        const [r0, h0, c] = PROFIL_MIROIR[j], [r1, h1] = PROFIL_MIROIR[j + 1], nr = h1 - h0, nh = -(r1 - r0);
        for (let k = 0; k < K; k++) {
          const f0 = (k / K) * 2 * PI, f1 = ((k + 1) / K) * 2 * PI, fm = (f0 + f1) / 2, q = (r, h, f) => [r * Math.cos(f), r * Math.sin(f), h];
          const n = [nr * Math.cos(fm), nr * Math.sin(fm), nh];
          triangle(pos, q(r0, h0, f0), q(r1, h1, f0), q(r1, h1, f1), n);
          triangle(pos, q(r0, h0, f0), q(r1, h1, f1), q(r0, h0, f1), n);
          couleurs.push(c, c);
        }
      }
      // le soleil en relief : douze rayons, 2,5 mm au-dessus du revers ; douze perles entre l'anneau et le bord
      for (let k = 0; k < 12; k++) {
        const f = (k / 12) * 2 * PI, q = (r, df) => [r * Math.cos(f + df), r * Math.sin(f + df), -0.0155];
        triangle(pos, q(0.05, -0.1), q(0.05, 0.1), q(0.086, 0), [0, 0, -1]);
        couleurs.push('#dcc271');
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      a.piece(g, '#b89a52', { couleurs, nuance: 0.02 });
      for (let k = 0; k < 12; k++) { const f = ((k + 0.5) / 12) * 2 * PI; a.boule(0.007, '#dcc271', { x: 0.134 * Math.cos(f), y: 0.134 * Math.sin(f), z: -0.016, trait: false }); }
      return a;
    };
    const MATIERE_MIROIR = new THREE.ShaderMaterial({
      uniforms: {
        nuit: { value: 0 }, haut: { value: new THREE.Color('#6d9fc4') }, horizon: { value: new THREE.Color('#b9d3da') }, vert: { value: new THREE.Color('#5f7d58') },
        bas: { value: new THREE.Color('#34443a') }, teinte: { value: new THREE.Color('#f3e6c8') }, soleil: { value: new THREE.Vector3(0.45, 0.8, 0.4).normalize() },
      },
      vertexShader: `varying vec3 vN, vP; varying vec2 vUv;
        void main() { vUv = uv; vec4 m = modelMatrix * vec4(position, 1.0); vP = m.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * m; }`,
      fragmentShader: `uniform float nuit; uniform vec3 haut, horizon, vert, bas, teinte, soleil; varying vec3 vN, vP; varying vec2 vUv;
        void main() {
          vec3 V = normalize(vP - cameraPosition), R = reflect(V, normalize(vN));
          // (ce qu'il reflète : en bas, l'eau et la roche ; la verdure ; l'horizon clair ; le ciel bleu ; l'éclat du soleil.
          // Un premier essai, le ciel presque blanc, en faisait une perle blanche)
          vec3 c = mix(bas, vert, smoothstep(-0.35, 0.0, R.y));
          c = mix(c, horizon, smoothstep(0.08, 0.22, R.y));
          c = mix(c, haut, smoothstep(0.25, 0.85, R.y));
          c += vec3(1.0, 0.96, 0.85) * pow(max(dot(R, soleil), 0.0), 80.0) * 2.0;
          // (deux reflets en biais, comme sur un miroir dessiné ; ils glissent un peu avec le regard)
          float d = (vUv.x + vUv.y) * 0.5 + R.x * 0.08;
          float b = smoothstep(0.05, 0.0, abs(d - 0.36)) + 0.7 * smoothstep(0.025, 0.0, abs(d - 0.47));
          c = mix(c, vec3(1.0), clamp(b, 0.0, 1.0) * 0.85);
          // (le bronze poli : doré ; plus sombre au bord du disque ; la nuit, sombre)
          c *= teinte * mix(1.0, 0.78, smoothstep(0.75, 1.0, length(vUv - 0.5) * 2.0)) * mix(1.0, 0.25, nuit);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const miroirBronze = (cordon) => {
      const g = new THREE.Group(), a = corpsMiroir(atelier());
      // (le cordon rouge : par le bouton, par-dessus le bord, jusqu'à la branche ; et son gland, qui pend du bouton)
      if (cordon) a.tube([[0, 0.02, -0.05], [0, 0.12, -0.056], [0, 0.205, -0.036], [0, 0.26, -0.012], [0, 0.55, 0]], 0.009, '#c8372d', { trait: false, pas: 16, cotes: 5 })
        .tube([[0, 0.0, -0.05], [0, -0.07, -0.06], [0, -0.12, -0.058]], 0.008, '#c8372d', { trait: false, pas: 8, cotes: 5 })
        .cone(0.026, 0.1, 8, '#c8372d', { y: -0.17, z: -0.058, trait: false });
      g.add(ctx.maillage(a.fin(0, false), false, true));
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.192, 48), MATIERE_MIROIR);
      face.position.z = 0.012;
      g.add(face);
      return g;
    };
    const sol = miroirBronze(false);
    sol.position.set(MIROIR.x, MIROIR.y, MIROIR.z);
    // (tourné vers l'eau, penché en arrière contre sa pierre : le lacet, puis l'inclinaison dans son propre repère)
    sol.rotation.set(-0.38, Math.atan2(-MIROIR.ox, -MIROIR.oz), 0, 'YXZ');
    objet.add(sol);
    // son éclat : un point de lumière de taille fixe à l'écran (visible de loin, de la promenade si l'on regarde bien),
    // qui palpite ; une lueur autour
    const eclat = points(1, 9, '#fff6d8', false), lueur = points(1, 0.7, '#ffe8a8');
    for (const p of [eclat, lueur]) { p.geometry.attributes.position.setXYZ(0, MIROIR.x - MIROIR.ox * 0.06, MIROIR.y + 0.05, MIROIR.z - MIROIR.oz * 0.06); objet.add(p); }
    // sur l'arbre sacré : le même miroir, suspendu à une branche par un cordon (caché tant qu'on ne l'a pas rapporté)
    // (sa face polie tournée vers l'est, le soleil levant — Amaterasu est la déesse du soleil —, entre la grotte et le lieu
    // de prière : de là, on la voit briller ; tournée vers la grotte, on n'en voyait que le revers, comme un gong)
    const pendu = miroirBronze(true);
    pendu.position.set(SAKAKI.x + 0.3, 1.62, SAKAKI.z + 0.55);
    pendu.rotation.y = 1.45;
    pendu.visible = false;
    objet.add(pendu);
    // (sa lueur : petite, pour ne pas faire une tache blanche quand la caméra est tout près)
    const lueurPendu = points(1, 0.6, '#fff0c0');
    lueurPendu.geometry.attributes.position.setXYZ(0, pendu.position.x + 0.05, pendu.position.y, pendu.position.z);
    lueurPendu.visible = false;
    objet.add(lueurPendu);
    return {
      sol, objet,
      prendre() { miroirPris = true; sol.visible = eclat.visible = lueur.visible = false; },
      accrocher() { pendu.visible = lueurPendu.visible = true; },
      maj(dt, temps, c) {
        const jour = c.nuit < 0.5, la = !miroirPris && !secretTrouve('miroir');
        MATIERE_MIROIR.uniforms.nuit.value = c.nuit;
        sol.visible = la;
        eclat.visible = lueur.visible = la && jour;
        const p = 0.6 + 0.4 * Math.sin(temps * 3.1) * Math.sin(temps * 1.7 + 1);
        eclat.material.size = 6 + 5 * p;
        lueur.material.size = 0.45 + 0.3 * p;
        lueurPendu.material.size = 0.5 + 0.15 * Math.sin(temps * 2);
        pendu.visible = lueurPendu.visible = secretTrouve('miroir') || pendu.visible;
        pendu.rotation.y = 1.45 + Math.sin(temps * 0.8) * 0.22;
        return [];
      },
    };
  })();
  animes.push({ objet: miroir.objet, maj: (dt, temps, c) => miroir.maj(dt, temps, c) });
  // la porte de pierre de la grotte d'Amaterasu, qui s'écarte ; la lumière qui jaillit ; le koban sur la table des offrandes
  const porte = (() => {
    const objet = new THREE.Group(), R = repere(GROTTE.x, GROTTE.z, PI), y0 = NIV_I + 0.3;
    // (la porte : un gros bloc de basalte arrondi, moussu en haut, qui couvre toute l'ouverture ; 45 cm devant la paroi)
    const ar = atelier();
    rocherSculpte(ar, 0, 0, 0, 1.0, { sx: 1.9, sy: 2.3, sz: 0.78, graine: 7.9, fond: -0.92, mousse: 0.62 });
    const roc = ctx.maillage(ar.fin(0, false));
    const q = R(0, y0 + 1.95, -0.45);
    roc.position.set(q.x, q.y, q.z);
    objet.add(roc);
    // la lumière qui jaillit : un éventail de rayons dorés (additifs) qui partent de la grotte, toujours tournés vers la
    // caméra autour de la verticale (ils restent droits, et devant la falaise : leur plan est à 2 m de l'entrée) ; ils
    // poussent d'un coup, chatoient, puis s'effacent. (Un cône de lumière, vu d'en face depuis le lieu de prière, ne se
    // voyait presque pas : on regardait dans son axe.)
    const CENTRE_RAIS = new THREE.Vector3(GROTTE.x, y0 + 2.5, GROTTE.z + 2.2), NB_RAIS = 15;
    const posR = [], raiR = [];
    for (let i = 0; i < NB_RAIS; i++) {
      // (de −100° à +100° autour de la verticale ; un rayon sur deux plus large, des longueurs de 6 à 12 m)
      const ang = ((i / (NB_RAIS - 1)) - 0.5) * 3.5 + (hasard(i, 7.7) - 0.5) * 0.14;
      const L = 6 + 6 * hasard(i, 3.3), demi = (i % 2 ? 0.045 : 0.075) * (0.8 + 0.4 * hasard(i, 5.1)), r0 = 0.45;
      const ax = Math.sin(ang), ay = Math.cos(ang), px = ay, py = -ax, g = hasard(i, 9.4);
      const coin = (r, w, sv, u) => { posR.push(ax * r + px * w, ay * r + py * w, 0); raiR.push(sv, u, g); };
      const w0 = 0.1, w1 = L * demi;
      // (deux triangles : la base, étroite, près de la grotte ; le bout, large)
      coin(r0, -w0, 0, -1); coin(L, -w1, 1, -1); coin(L, w1, 1, 1);
      coin(r0, -w0, 0, -1); coin(L, w1, 1, 1); coin(r0, w0, 0, 1);
    }
    const geoRais = new THREE.BufferGeometry();
    geoRais.setAttribute('position', new THREE.Float32BufferAttribute(posR, 3));
    geoRais.setAttribute('rai', new THREE.Float32BufferAttribute(raiR, 3));
    const rais = new THREE.Mesh(geoRais, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { force: { value: 0 }, pousse: { value: 0 }, temps: { value: 0 }, centre: { value: CENTRE_RAIS }, couleur: { value: new THREE.Color('#ffd27a') } },
      vertexShader: `uniform vec3 centre; uniform float pousse; uniform float temps;
        attribute vec3 rai; varying vec3 vRai;
        void main() {
          vRai = rai;
          // (le plan des rayons : face à la caméra, autour de la verticale)
          vec3 versCam = cameraPosition - centre; versCam.y = 0.0;
          vec3 droite = normalize(vec3(versCam.z, 0.0, -versCam.x) + vec3(1e-5, 0.0, 0.0));
          // (ils poussent depuis la grotte, et leur longueur respire un peu, chacun à son rythme)
          float l = mix(0.12, 1.0, pousse) * (0.93 + 0.07 * sin(temps * (1.1 + rai.z) + rai.z * 6.283));
          vec2 p = position.xy * mix(1.0, l, rai.x);
          vec3 w = centre + droite * p.x + vec3(0.0, p.y, 0.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `uniform float force; uniform float temps; uniform vec3 couleur; varying vec3 vRai;
        void main() {
          float s = vRai.x, bord = 1.0 - smoothstep(0.2, 1.0, abs(vRai.y));
          float fondu = pow(1.0 - s, 1.5) * smoothstep(0.0, 0.06, s);
          float chatoie = 0.72 + 0.28 * sin(temps * (2.3 + 1.7 * vRai.z) + vRai.z * 6.283);
          // (plus blanc près de la grotte, plus doré au bout)
          vec3 c = mix(vec3(1.0, 0.97, 0.86), couleur, smoothstep(0.0, 0.5, s));
          gl_FragColor = vec4(c * force * bord * fondu * chatoie, 1.0);
        }`,
    }));
    rais.frustumCulled = false;
    rais.renderOrder = 3;
    rais.visible = false;
    // le cœur éblouissant, à l'entrée ; et le dedans de la grotte qui s'allume quand la pierre roule (une lueur chaude qui
    // reste ensuite : on voit de loin que la porte est ouverte)
    const coeur = points(1, 7, '#fff1c8');
    coeur.geometry.attributes.position.setXYZ(0, GROTTE.x, y0 + 2.4, GROTTE.z + 1.0);
    coeur.visible = false;
    const dedans = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 4.3), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { force: { value: 0 }, temps: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float force; uniform float temps; varying vec2 vUv;
        void main() {
          vec2 d = (vUv - vec2(0.5, 0.42)) * vec2(1.6, 1.15);
          float r = 1.0 - smoothstep(0.0, 0.62, length(d));
          float vacille = 0.9 + 0.1 * sin(temps * 3.1) * sin(temps * 1.7 + 1.3);
          gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.93, 0.7), r) * r * force * vacille, 1.0);
        }`,
    }));
    // (dans la grotte, derrière l'ouverture : on ne la voit que par elle, quand la pierre a roulé)
    dedans.position.set(GROTTE.x, y0 + 1.95, GROTTE.z - 0.62);
    dedans.renderOrder = 2;
    dedans.visible = false;
    objet.add(rais, coeur, dedans);
    const koban = ctx.maillage(atelier().ovale(0.045, '#f2c84f', { sy: 0.15, sz: 1.4 }, 10).fin(0, false));
    koban.position.set(OFFRANDES.x, 0.8, OFFRANDES.z);
    koban.scale.setScalar(1.8);
    koban.visible = false;
    const brille = points(1, 0.3, '#fff2b0');
    brille.geometry.attributes.position.setXYZ(0, OFFRANDES.x, 0.9, OFFRANDES.z);
    brille.visible = false;
    objet.add(koban, brille);
    // (tOuvre : le temps depuis qu'elle s'ouvre ; Infinity : ouverte depuis toujours, le secret déjà trouvé ; −1 : fermée)
    let tOuvre = secretTrouve('miroir') ? Infinity : -1, eclat = 0, tJaillit = -1, kobanLa = false;
    return {
      objet,
      ouvrir() { tOuvre = 0; },
      /** La lumière jaillit de la grotte. */
      jaillir() { eclat = 1; tJaillit = 0; },
      montrerKoban() { kobanLa = true; },
      prendreKoban() { kobanLa = false; },
      get kobanVisible() { return kobanLa; },
      maj(dt, temps) {
        // la porte : un tremblement (l'anticipation : elle va céder), puis elle roule de côté, lentement d'abord, plus vite,
        // et ralentit (son poids) ; elle dépasse un peu sa place, revient et se pose
        let ouvre = 0, tremble = 0;
        if (tOuvre === Infinity) ouvre = 1;
        else if (tOuvre >= 0) {
          tOuvre += dt;
          tremble = tOuvre < 0.6 ? Math.sin(tOuvre * 60) * 0.03 * (tOuvre / 0.6) : 0;
          const u = Math.min(1, Math.max(0, (tOuvre - 0.5) / 1.9));
          ouvre = tOuvre < 2.4 ? u * u * (3 - 2 * u) : 1 + 0.035 * Math.exp(-(tOuvre - 2.4) * 3.5) * Math.sin((tOuvre - 2.4) * 14);
          if (tOuvre > 8) tOuvre = Infinity;
        }
        const p = R(-3.5 * ouvre + tremble, y0 + 1.95 - 0.35 * ouvre, -0.45 - 0.7 * ouvre);
        roc.position.set(p.x, p.y, p.z);
        roc.rotation.z = 1.1 * ouvre;
        // la lumière : les rayons poussent d'un coup (ease-out), éblouissent un instant (un éclat qui retombe), tiennent
        // quelques secondes et s'effacent ; le dedans s'allume avec la porte qui roule, flambe, puis garde une lueur
        eclat = Math.max(0, eclat - dt * 0.11);
        if (tJaillit >= 0) tJaillit += dt;
        const e = Math.min(1, eclat * 2.5), coup = tJaillit >= 0 ? Math.exp(-tJaillit * 2.2) : 0;
        const uR = rais.material.uniforms;
        uR.force.value = 1.7 * e * (1 + 0.8 * coup);
        uR.pousse.value = tJaillit >= 0 ? 1 - Math.exp(-tJaillit * 6) : 0;
        uR.temps.value = temps;
        rais.visible = eclat > 0.01;
        coeur.visible = eclat > 0.01;
        coeur.material.opacity = e * (0.85 + 0.15 * Math.sin(temps * 3.4));
        coeur.material.size = 5 + 4 * coup + 1.2 * e;
        const base = tOuvre === Infinity ? 0.35 : tOuvre >= 0 ? 0.7 * ouvre : 0;
        const uD = dedans.material.uniforms;
        uD.force.value = Math.max(base, 1.4 * e);
        uD.temps.value = temps;
        dedans.visible = uD.force.value > 0.005;
        koban.visible = brille.visible = kobanLa;
        koban.rotation.y = temps * 1.4;
        brille.material.size = 0.28 + 0.12 * Math.sin(temps * 5);
        return [];
      },
    };
  })();
  animes.push({ objet: porte.objet, maj: (dt, temps) => porte.maj(dt, temps) });

  // ---------------------------------------------------------------- Les gens
  const PEAU = P.peau, NOIR = '#2a2420';
  const passants = [
    { id: 'batelier', x: QUAI.ponton - 0.2, z: 54.2, cap: -PI / 2 + 0.6, tenue: { taille: 1.04, peau: '#e8bf98', cheveux: '#5a5650', coiffure: 'court', chapeau: { sorte: 'casquette', c: '#2f6fb0', c2: '#f4f0e6' }, haut: '#f4f0e6', manches: 'courtes', bas: { sorte: 'pantalon', c: '#2f3a5a' }, chaussures: '#3a3236', semelle: '#3a3236', yeux: 'plisses' } },
    { id: 'chiho', x: SOMEN.x - 0.15, z: SOMEN.z0 - 1.35, cap: 0, tenue: { taille: 0.95, peau: '#f0c8a6', cheveux: '#3a2a22', coiffure: 'chignon', chapeau: { sorte: 'foulard', c: '#2f4a7a' }, haut: '#f4f0e6', manches: 'longues', tablier: '#2f4a7a', bas: { sorte: 'pantalon', c: '#3a3a42' }, chaussures: '#3a3236', semelle: '#3a3236', yeux: 'plisses' } },
    { id: 'famille', x: SOMEN.x - 1.35, z: SOMEN.z0 + 1.6, cap: PI / 2, assis: terrain(SOMEN.x - 1.35, SOMEN.z0 + 1.6) + 0.43, tenue: { taille: 0.98, peau: '#f2c9a8', cheveux: '#4a3428', coiffure: 'queue', haut: '#e8a8b8', manches: 'courtes', bas: { sorte: 'jupe', c: '#5a6a8a' }, chaussures: '#f4f0e6', semelle: '#3a3236' } },
    { id: 'petit', x: SOMEN.x - 1.35, z: SOMEN.z0 + 2.7, cap: PI / 2, assis: terrain(SOMEN.x - 1.35, SOMEN.z0 + 2.7) + 0.43, tenue: { taille: 0.72, peau: PEAU, cheveux: NOIR, coiffure: 'court', chapeau: { sorte: 'casquette', c: '#5aa64a', c2: '#ffffff' }, haut: '#f2c443', manches: 'courtes', bas: { sorte: 'short', c: '#3d5a8f' }, chaussures: P.blanc, semelle: '#3a3236' } },
    // (dans le champ de thé, entre deux rangs : la cueilleuse. Toujours dessinée, comme les autres passants du dehors :
    // cachée hors du jardin, caméra à plus de 14 m (dedans), elle apparaissait d'un coup devant soi en arrivant ; elle
    // coûte 11 à 18 appels de dessin, 1 % de triangles, rien de mesurable au processeur ; 2026-10-25)
    { id: 'fermiere', x: -57, z: 30.5, cap: PI / 2 + 0.5, tenue: { taille: 0.94, peau: '#e8bf98', cheveux: '#5a5650', coiffure: 'chignon', chapeau: { sorte: 'sugegasa', c: '#d8c08a' }, haut: '#3f5f88', manches: 'longues', tablier: '#e8e0cc', bas: { sorte: 'pantalon', c: '#4a4a56' }, chaussures: '#3a3236', semelle: '#3a3236', yeux: 'plisses' } },
    { id: 'boutique', x: BOUTIQUE.x + 2.05, z: BOUTIQUE.z, cap: PI / 2, tenue: { taille: 0.96, peau: '#f0c8a6', cheveux: '#d8d4cc', coiffure: 'chignon', haut: '#8a5a7a', manches: 'longues', tablier: '#f2ead8', bas: { sorte: 'pantalon', c: '#4a4a56' }, chaussures: '#3a3236', semelle: '#3a3236', yeux: 'plisses' } },
    // (un pas derrière le garde-corps : il était dedans)
    { id: 'videaste', x: 13.7, z: VUE_CASCADE.z - 1.6, cap: -PI / 2 - 0.1, tenue: { taille: 1.1, peau: PEAU, cheveux: '#3a2a20', coiffure: 'court', chapeau: { sorte: 'bob', c: '#2f3440' }, haut: '#2f3440', manches: 'courtes', bas: { sorte: 'pantalon', c: '#c9b48a' }, chaussures: P.blanc, semelle: '#3a3236', appareil: true } },
    // (au sud de la pierre, tourné vers le chemin : il était dans la pierre)
    { id: 'guide', x: KIHACHI.x - 2.0, z: KIHACHI.z - 3.4, cap: -PI / 2 + 0.55, tenue: { taille: 1.0, peau: '#e8bf98', cheveux: '#d8d4cc', coiffure: 'court', chapeau: { sorte: 'casquette', c: '#3a7a6a', c2: '#f4f0e6' }, haut: '#3a7a6a', manches: 'longues', bas: { sorte: 'pantalon', c: '#4a4a52' }, chaussures: '#e8e4dc', semelle: '#e8e4dc', yeux: 'plisses' } },
    // (sa ronde sur la promenade : derrière le banc du belvédère, au nord de la pierre de Kihachi ; il passait au travers)
    { id: 'randonneur', x: 15.4, z: 30, cap: PI, ronde: [[15.4, 30], [16.8, 12.6], [16.2, -6], [16.8, 12.6]], vitesse: 1.2, attente: [3, 7], tenue: { taille: 1.06, peau: '#f0c8a6', cheveux: '#5a4030', coiffure: 'court', chapeau: { sorte: 'bob', c: '#7a8f6a' }, haut: '#c8452e', manches: 'longues', bas: { sorte: 'pantalon', c: '#4a4a40' }, chaussures: '#5a3a2a', semelle: '#3a3236', sac: { sorte: 'dos', c: '#3a5a7a', c2: '#2a3a5a' }, canne: true } },
    { id: 'photographe', x: 3.2, z: PONT_N.z + 0.5, cap: PI, tenue: { taille: 1.08, peau: '#f0c8a6', cheveux: '#d8b878', coiffure: 'queue', haut: '#5a7a9a', manches: 'courtes', bas: { sorte: 'short', c: '#c9b48a' }, chaussures: '#e8e4dc', semelle: '#e8e4dc', sac: { sorte: 'dos', c: '#2f3440', c2: '#1f2430' }, appareil: true } },
    { id: 'touriste', x: 3.0, z: PONT_S.z - 0.4, cap: PI, tenue: { taille: 1.04, peau: PEAU, cheveux: '#c8a46a', coiffure: 'queue', chapeau: { sorte: 'soleil', c: '#f2e6c4' }, haut: '#4a8aa8', manches: 'courtes', bas: { sorte: 'pantalon', c: '#e8e2d4' }, chaussures: P.blanc, semelle: '#3a3236', sac: { sorte: 'dos', c: '#e8913a', c2: '#99673f' } } },
    { id: 'eleve', x: ETANG.x + 8.6, z: ETANG.z + 4.2, cap: -PI / 2 - 0.4, tenue: { taille: 0.8, peau: PEAU, cheveux: NOIR, coiffure: 'court', chapeau: { sorte: 'ecolier', c: '#f2c443' }, haut: '#ffffff', manches: 'courtes', bas: { sorte: 'short', c: '#2f3a5a' }, chaussures: P.blanc, semelle: '#3a3236', sac: { sorte: 'randoseru', c: '#2f4a7a', c2: '#1f2a4a' } } },
    { id: 'grandpere', x: ETANG.x - 3, z: ETANG.z + 10.85, cap: PI, assis: terrain(ETANG.x - 3, ETANG.z + 10.8) + 0.48, tenue: { taille: 0.95, peau: '#e8bf98', cheveux: '#e8e4dc', coiffure: 'chauve', haut: '#7a8a6a', manches: 'longues', bas: { sorte: 'pantalon', c: '#4a4a40' }, chaussures: '#7a5a3a', semelle: '#3a3236', yeux: 'plisses', canne: true } },
    // (à côté du chien-lion de droite : il était dedans)
    { id: 'pretre', x: HAIDEN.x + 4.3, z: HAIDEN.z + 7.0, cap: -0.5, tenue: { taille: 1.04, peau: '#e8bf98', cheveux: NOIR, coiffure: 'court', chapeau: { sorte: 'eboshi', c: '#2a2a2a' }, haut: '#f4f0e6', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: '#5a7aa8', c2: '#4a6a98' }, chaussures: '#2a2a2a', semelle: '#f4f0e6' } },
    // (derrière son comptoir)
    { id: 'miko', x: JUYOSHO.x + 0.62, z: JUYOSHO.z + 0.2, cap: -PI / 2, tenue: { taille: 0.96, peau: '#f2c9a8', cheveux: NOIR, coiffure: 'queue', haut: '#f8f4ee', manches: 'kimono', col: '#f8f4ee', bas: { sorte: 'hakama', c: '#c8302c', c2: '#b8282a' }, chaussures: '#f4f0e6', semelle: '#f4f0e6' } },
    { id: 'kagura', x: KAGURA.x + 5.2, z: KAGURA.z - 4.6, cap: -PI / 2 + 0.7, tenue: { taille: 1.02, peau: '#e8bf98', cheveux: '#5a5650', coiffure: 'court', chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#2f4a7a', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: '#3a3a4a', c2: '#2a2a3a' }, chaussures: '#f4f0e6', semelle: '#c9b48a', yeux: 'plisses' } },
    // la nuit, sur la scène du kagura : Uzume (le masque d'Okame, les grelots), Tajikarao (le masque rouge, la crinière),
    // la flûte et le tambour
    { id: 'uzume', x: KAGURA.x + 0.6, z: KAGURA.z + 1.2, cap: PI / 2, quand: 'nuit', ronde: [[KAGURA.x + 0.6, KAGURA.z + 1.2], [KAGURA.x + 1.6, KAGURA.z - 0.6], [KAGURA.x + 0.2, KAGURA.z - 1.6], [KAGURA.x - 0.6, KAGURA.z + 0.2]], vitesse: 0.4, attente: [1.5, 3], etage: 1.05, tenue: { taille: 0.98, peau: '#f2c9a8', cheveux: NOIR, coiffure: 'kazura', masque: 'okame', haut: '#e8452e', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: '#f4f0e6', c2: '#e8e4dc' }, chaussures: '#f4f0e6', semelle: '#f4f0e6', pose: 'kagura', instrument: 'suzu' } },
    { id: 'tajikarao', x: KAGURA.x - 1.2, z: KAGURA.z - 2.2, cap: PI / 2 + 0.4, quand: 'nuit', etage: 1.05, tenue: { taille: 1.12, peau: '#d8553a', cheveux: '#f2c443', coiffure: 'criniere', masque: 'tajikarao', haut: '#f4f0e6', manches: 'kimono', col: '#c8452e', bas: { sorte: 'hakama', c: '#2f4a7a', c2: '#26406a' }, chaussures: '#f4f0e6', semelle: '#f4f0e6', pose: 'kagura' } },
    { id: 'fue', x: KAGURA.x - 2.2, z: KAGURA.z + 2.6, cap: PI / 2, quand: 'nuit', etage: 1.05, tenue: { taille: 1.0, peau: '#e8bf98', cheveux: NOIR, coiffure: 'court', haut: '#3a3a4a', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: '#3a3a4a' }, chaussures: '#f4f0e6', semelle: '#f4f0e6', pose: 'jouer', instrument: 'fue' } },
    { id: 'taikoK', x: KAGURA.x - 2.2, z: KAGURA.z + 1.3, cap: PI / 2, quand: 'nuit', etage: 1.05, tenue: { taille: 1.0, peau: '#e8bf98', cheveux: '#5a5650', coiffure: 'chauve', haut: '#3a3a4a', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: '#3a3a4a' }, chaussures: '#f4f0e6', semelle: '#f4f0e6', pose: 'jouer', instrument: 'taiko', yeux: 'plisses' } },
    // (la jeune femme regarde les cèdres, de l'autre côté de leur panneau : elle se tenait dedans ; et hors du chemin dont
    // on fait trois fois le tour)
    { id: 'couple', x: MEOTO.x + 4.7, z: MEOTO.z - 1.3, cap: -PI / 2 + 0.25, tenue: { taille: 0.98, peau: '#f2c9a8', cheveux: '#3a2a22', coiffure: 'queue', haut: '#f4c0a0', manches: 'longues', bas: { sorte: 'jupe', c: '#4a5a7a' }, chaussures: '#f4f0e6', semelle: '#3a3236' } },
    { id: 'vieille', x: TAS.x + 1.3, z: TAS.z + 0.8, cap: -PI / 2 - 0.3, tenue: { taille: 0.9, peau: '#f0c8a6', cheveux: '#d8d4cc', coiffure: 'chignon', chapeau: { sorte: 'foulard', c: '#8a5a6a' }, haut: '#6a7a8a', manches: 'longues', bas: { sorte: 'pantalon', c: '#4a4a56' }, chaussures: '#3a3236', semelle: '#3a3236', yeux: 'plisses', canne: true } },
  ];

  // ---------------------------------------------------------------- Ce qu'on peut faire (tout passe par `jeu`)
  const parler = (id) => ({ id, passant: id, verbe: 'parler', action: (jeu) => jeu.dire(jeu.txn(id), id) });
  const interactions = [
    {
      // le loueur de barques : une barque pour une demi-heure (le jour) ; on rame jusqu'à la cascade
      id: 'batelier', passant: 'batelier', verbe: 'parler',
      async action(jeu) {
        if (jeu.estNuit) { await jeu.dire(jeu.tx('batelierNuit'), 'batelier'); return; }
        const r = await jeu.choisir(jeu.tx(jeu.aTampon('barque') ? 'batelierEncore' : 'batelier'), [jeu.t('oui'), jeu.t('non')], 'batelier');
        if (r !== 0) { await jeu.dire(jeu.tx('batelierNon'), 'batelier'); return; }
        jeu.embarquer();
        await jeu.attendre(400);
        await jeu.dire(jeu.tx(jeu.tactile ? 'ramerTel' : 'ramerOrdi'));
      },
    },
    {
      // revenir au ponton : rendre la barque
      id: 'accoster', barque: true, x: QUAI.x, z: QUAI.z, rayon: 3.6, verbe: 'accoster',
      async action(jeu) {
        const r = await jeu.choisir(jeu.tx('accoster'), [jeu.t('oui'), jeu.t('non')]);
        if (r !== 0) return;
        jeu.debarquer();
        await jeu.dire(jeu.tx('accosterFin'), 'batelier');
      },
    },
    {
      // le miroir, dans la fente de la paroi : on le prend depuis la barque (le secret)
      id: 'miroir', barque: true, x: MIROIR.x - MIROIR.ox * 1.4, z: MIROIR.z - MIROIR.oz * 1.4, rayon: 2.6, haut: 2.2, verbe: 'prendre', objet: () => miroir.sol,
      si: () => !miroirPris && !secretTrouve('miroir'),
      async action(jeu) {
        jeu.cadrerDeCote(MIROIR.x, MIROIR.y, MIROIR.z, { distance: 3.2, haut: 1.1, champ: 50 });
        await jeu.attendre(500);
        jeu.geste('offrir');
        await jeu.attendre(700);
        miroir.prendre();
        jeu.donner('miroir');
        jeu.son('magie');
        jeu.geste(null);
        await jeu.trouver(null, { dit: jeu.tx('miroirTrouve') });
        jeu.cadrer(null);
        await jeu.dire(jeu.tx('miroirCompagnon')[jeu.compagnon], 'compagnon');
      },
    },
    {
      // les nouilles qui glissent : on s'assoit au bambou, on les attrape au vol (le tampon)
      id: 'chiho', passant: 'chiho', verbe: 'parler',
      async action(jeu) {
        if (jeu.estNuit) { await jeu.dire(jeu.tx('chihoNuit'), 'chiho'); return; }
        const r = await jeu.choisir(jeu.tx(jeu.aTampon('somen') ? 'chihoEncore' : 'chiho'), [jeu.t('oui'), jeu.t('non')], 'chiho');
        if (r !== 0) { await jeu.dire(jeu.tx('chihoNon'), 'chiho'); return; }
        jeu.asseoir({ x: SIEGE_SOMEN.x, z: SIEGE_SOMEN.z, y: terrain(SIEGE_SOMEN.x, SIEGE_SOMEN.z) + 0.45, cap: -PI / 2, cote: { x: SIEGE_SOMEN.x + 0.62, z: SIEGE_SOMEN.z - 0.62, y: terrain(SIEGE_SOMEN.x + 0.62, SIEGE_SOMEN.z - 0.62), cap: -PI / 2, aussitot: true } }, { lacet: -PI / 2 - 0.9, tangage: 0.45, distance: 3.6 });
        // (la caméra au bout de la rigole, basse : les nouilles arrivent vers elle ; le voyageur à droite, la famille à gauche)
        jeu.cadrer({ de: [SOMEN.x + 0.35, 1.4, SOMEN.z1 + 1.7], vers: [SOMEN.x + 0.3, 0.75, SIEGE_SOMEN.z - 1.2], champ: 50 });
        await jeu.attendre(500);
        await jeu.dire(jeu.tx('somenRegle'));
        // le jeu : attraper trois écheveaux (le bouton A au bon moment) ; au bout de neuf lâchés, on recommence
        let pris = 0, rates = 0;
        await new Promise((fini) => {
          somen.jouer(true);
          jeu.aide(jeu.tx('somenAide')(0));
          jeu.capterAppuis(() => {
            jeu.geste('baguettes');
            setTimeout(() => jeu.geste(null), 350);
            if (somen.attraper()) {
              pris++;
              jeu.son('slurp');
              jeu.aide(jeu.tx('somenAide')(pris));
              if (pris >= 3) { jeu.capterAppuis(null); somen.jouer(false); setTimeout(fini, 500); }
            } else { rates++; jeu.aide(jeu.tx('somenRate')(pris)); }
          });
          const veille = setInterval(() => {
            if (pris >= 3) { clearInterval(veille); return; }
            if (somen.lances >= 9) { clearInterval(veille); jeu.capterAppuis(null); somen.jouer(false); fini(); }
          }, 250);
        });
        jeu.aide(null);
        jeu.cadrer(null);
        if (pris < 3) { jeu.asseoir(null); await jeu.dire(jeu.tx('somenPerdu'), 'chiho'); return; }
        // (il pivote sur son tabouret, dos à la rigole : de face, le bambou cachait son bol)
        if (jeu.doux) jeu.asseoir({ x: SIEGE_SOMEN.x, z: SIEGE_SOMEN.z, y: terrain(SIEGE_SOMEN.x, SIEGE_SOMEN.z) + 0.45, cap: 0.45, cote: { x: SIEGE_SOMEN.x + 0.8, z: SIEGE_SOMEN.z - 0.32, y: terrain(SIEGE_SOMEN.x + 0.8, SIEGE_SOMEN.z - 0.32), cap: 0.1, aussitot: true } }, { lacet: 0.45, tangage: 0.3, distance: 3.6 });
        await jeu.manger('somen', { dit: jeu.tx('somenGagne'), qui: 'chiho', ancien: null });
        jeu.asseoir(null);
        if (!jeu.aTampon('somen')) await jeu.tampon('somen');
        await jeu.dire(jeu.tx('somenCompagnon')[jeu.compagnon], 'compagnon');
      },
    },
    {
      // le maître du kagura : le jour, il fait venir le soir ; la nuit, le spectacle (le tampon), ou le retour du matin
      id: 'kagura', passant: 'kagura', verbe: 'parler',
      async action(jeu) {
        if (!jeu.estNuit) {
          const r = await jeu.choisir(jeu.tx('kaguraJour'), [jeu.t('oui'), jeu.t('non')], 'kagura');
          if (r !== 0) { await jeu.dire(jeu.tx('kaguraNon'), 'kagura'); return; }
          await jeu.nuit(true);
          await jeu.dire(jeu.tx('kaguraSoir'), 'kagura');
          return;
        }
        const r = await jeu.choisir(jeu.tx('kaguraNuit'), jeu.tx('kaguraChoix'), 'kagura');
        if (r === 1) { await jeu.nuit(false); await jeu.dire(jeu.tx('kaguraMatin'), 'kagura'); return; }
        if (r !== 0) return;
        // le spectacle : assis au premier rang, la caméra sur la scène ; Uzume danse, Tajikarao ouvre la porte de la grotte
        jeu.asseoir({ x: KAGURA.x + 7.4, z: KAGURA.z - 1.8, y: terrain(KAGURA.x + 7.4, KAGURA.z - 2.4) + 0.48, cap: -PI / 2 }, { lacet: PI / 2 + 0.3, tangage: 0.2, distance: 4.4 });
        jeu.cadrer({ de: [KAGURA.x + 8.6, 2.6, KAGURA.z + 2.6], vers: [KAGURA.x, 1.9, KAGURA.z - 0.4], champ: 50 });
        await jeu.attendre(600);
        await jeu.dire(jeu.tx('kaguraSpectacle'));
        jeu.eclat('#fff0c0');
        jeu.son('magie');
        await jeu.dire(jeu.tx('kaguraFin'));
        jeu.cadrer(null);
        jeu.asseoir(null);
        if (!jeu.aTampon('kagura')) await jeu.tampon('kagura');
        await jeu.dire(jeu.tx('kaguraCompagnon')[jeu.compagnon], 'compagnon');
      },
    },
    {
      // les cèdres mariés : en faire trois fois le tour avec son compagnon (le tampon)
      id: 'meoto', x: MEOTO.x, z: MEOTO.z + MEOTO.rz + 0.75, rayon: 1.9, haut: 1.6, verbe: 'tourner',
      async action(jeu) {
        const r = await jeu.choisir(jeu.tx('meoto'), [jeu.t('oui'), jeu.t('non')]);
        if (r !== 0) return;
        const pts = [];
        for (let k = 0; k <= 48 * 3; k++) {
          const t = (k / 48) * 2 * PI;
          pts.push([MEOTO.x - Math.sin(t) * (MEOTO.rx + 0.75), MEOTO.z + Math.cos(t) * (MEOTO.rz + 0.75)]);
        }
        jeu.cadrer({ de: [MEOTO.x + 7, 6.5, MEOTO.z + 7], vers: [MEOTO.x, 1.2, MEOTO.z], champ: 55 });
        await jeu.marcher(pts, 2.6);
        jeu.son('magie');
        jeu.cadrer(null);
        await jeu.dire(jeu.tx('meotoFin'));
        if (!jeu.aTampon('meoto')) await jeu.tampon('meoto');
        await jeu.dire(jeu.tx('meotoCompagnon')[jeu.compagnon], 'compagnon');
      },
    },
    {
      // la grotte des dieux : poser une pierre sur un petit tas, pour un vœu (le tampon)
      id: 'tas', x: TAS.x, z: TAS.z + 0.6, y: TAS.sol, rayon: 1.6, haut: 0.9, verbe: 'empiler',
      async action(jeu) {
        jeu.cadrerDeCote(TAS.x, TAS.sol + 0.2, TAS.z, { distance: 3.2, haut: 1.1 });
        await jeu.attendre(400);
        jeu.geste('offrir');
        await jeu.attendre(650);
        tas.ajouter();
        jeu.son('caillou');
        await jeu.attendre(500);
        jeu.geste(null);
        jeu.cadrer(null);
        await jeu.dire(jeu.tx(jeu.aTampon('ishi') ? 'tasEncore' : 'tas'));
        if (!jeu.aTampon('ishi')) { await jeu.tampon('ishi'); await jeu.dire(jeu.tx('tasCompagnon')[jeu.compagnon], 'compagnon'); }
      },
    },
    {
      // le lieu de prière face à la grotte : le jour, la légende ; avec le miroir, le suspendre à l'arbre sacré (le secret)
      id: 'yohai', x: YOHAI.x, z: YOHAI.z - 1.2, rayon: 2.2, haut: 1.8,
      verbe: (jeu) => (porte.kobanVisible ? 'prendre' : jeu.aDansSac('miroir') && !jeu.estNuit ? 'suspendre' : 'regarder'),
      async action(jeu) {
        if (porte.kobanVisible) {
          jeu.geste('offrir');
          await jeu.attendre(700);
          porte.prendreKoban();
          await jeu.attendre(300);
          jeu.geste(null);
          await jeu.dire(jeu.tx('legende'));
          await jeu.trouverSecret('miroir');
          return;
        }
        if (!jeu.aDansSac('miroir')) {
          jeu.cadrer({ de: [YOHAI.x + 1.2, 2.4, YOHAI.z + 1.6], vers: [GROTTE.x, NIV_I + 2.4, GROTTE.z], champ: 52 });
          await jeu.attendre(500);
          await jeu.dire(jeu.txn(secretTrouve('miroir') ? 'yohaiApres' : 'yohai'));
          jeu.cadrer(null);
          return;
        }
        if (jeu.estNuit) { await jeu.dire(jeu.tx('yohaiNuitMiroir')); return; }
        // le mythe rejoué : le miroir à l'arbre sacré, l'éclipse, les coqs, la danse, la porte qui s'écarte, la lumière
        jeu.placer(SAKAKI.x + 0.9, SAKAKI.z + 1.4, vers(SAKAKI.x + 0.9, SAKAKI.z + 1.4, SAKAKI.x, SAKAKI.z));
        // (le style doux, 2026-12-28 : plus près, le toit d'un panneau et une lanterne bouchaient le coin de l'image)
        jeu.cadrer({ de: DX ? [YOHAI.x + 2.4, 2.5, YOHAI.z + 2.4] : [YOHAI.x + 3.4, 2.6, YOHAI.z + 2.8], vers: [SAKAKI.x, 1.4, SAKAKI.z - 1], champ: DX ? 58 : 55 });
        await jeu.attendre(500);
        jeu.geste('offrir');
        await jeu.attendre(800);
        jeu.prendre('miroir');
        miroir.accrocher();
        jeu.son('magie');
        jeu.geste(null);
        await jeu.dire(jeu.tx('accrocher'));
        await jeu.nuit(true);
        await jeu.dire(jeu.tx('eclipse'));
        for (const k of [0, 1, 2]) { jeu.son('coq'); await jeu.attendre(650 + k * 120); }
        await jeu.dire(jeu.tx('coqs'));
        jeu.danserCompagnon(true);
        await jeu.dire(jeu.tx('danse')[jeu.compagnon], 'compagnon');
        await jeu.attendre(1400);
        jeu.cadrer({ de: [YOHAI.x + 1.0, 2.8, YOHAI.z + 2.2], vers: [GROTTE.x, NIV_I + 2.6, GROTTE.z], champ: 52 });
        jeu.son('roc');
        porte.ouvrir();
        await jeu.attendre(700);
        // (des éclats de roche qui tombent devant la grotte quand la pierre se met à rouler)
        jeu.terre(GROTTE.x + 0.6, NIV_I + 2.2, GROTTE.z + 1.0, NIV_I + 0.35, 14);
        const [grondement, lumiere] = jeu.tx('lumiere');
        await Promise.all([jeu.dire([grondement]), jeu.attendre(1400)]);
        // la lumière jaillit dans le noir de l'éclipse ; un instant après, le jour revient
        porte.jaillir();
        jeu.eclat('#ffe7a0', 0.8);
        jeu.son('magie');
        await jeu.attendre(1900);
        jeu.nuit(false);
        jeu.danserCompagnon(false);
        await jeu.dire([lumiere]);
        porte.montrerKoban();
        jeu.cadrer({ de: [YOHAI.x + 2.4, 1.9, YOHAI.z + 1.6], vers: [OFFRANDES.x, 0.8, OFFRANDES.z], champ: 50 });
        await jeu.attendre(500);
        await jeu.dire(jeu.tx('kobanLueur'));
        jeu.cadrer(null);
        await jeu.dire(jeu.tx('miroirMerci')[jeu.compagnon], 'compagnon');
      },
    },
    {
      // la vidéo : le vidéaste de la promenade, qui filme la cascade
      id: 'videaste', passant: 'videaste', verbe: 'parler',
      async action(jeu) {
        const r = await jeu.choisir(jeu.tx('videaste'), [jeu.t('oui'), jeu.t('non')], 'videaste');
        if (r !== 0) { await jeu.dire(jeu.tx('videasteNon'), 'videaste'); return; }
        await jeu.video();
        await jeu.dire(jeu.tx('videasteApres'), 'videaste');
      },
    },
    {
      // le pavillon de prière : la cloche, deux saluts, deux battements de mains
      id: 'haiden', x: HAIDEN.x, z: HAIDEN.z + 5.6, rayon: 1.8, haut: 1.6, vers: [HAIDEN.x, HAIDEN.z], verbe: 'prier',
      async action(jeu) {
        await jeu.prier({ cloche: 'cloche', dit: jeu.txn('haiden') });
      },
    },
    { id: 'chozu', x: CHOZU.x, z: CHOZU.z + 1.4, rayon: 1.6, haut: 1.2, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('chozu')) },
    { id: 'shinboku', x: SHINBOKU.x - 1.4, z: SHINBOKU.z + 0.6, rayon: 1.8, verbe: 'toucher', action: (jeu) => jeu.dire(jeu.tx('shinboku')) },
    { id: 'statue', x: TAJIKARAO.x - 0.6, z: TAJIKARAO.z + 2.1, rayon: 1.9, haut: 2.6, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('statue')) },
    { id: 'kihachi', x: KIHACHI.x - 3.0, z: KIHACHI.z - 0.4, rayon: 2.0, haut: 2.2, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('kihachi')) },
    {
      // le belvédère de la cascade, sur la promenade : la plus belle vue
      id: 'vueCascade', x: 12.4, z: VUE_CASCADE.z + 0.6, rayon: 1.6, haut: 1.5, verbe: 'regarder',
      async action(jeu) {
        jeu.cadrer({ de: [12.6, RIVE_E + 1.6, VUE_CASCADE.z + 9], vers: [CASCADE_PIED.x - 1.2, -7, CASCADE.z - 0.6], champ: 50 });
        await jeu.attendre(700);
        await jeu.dire(jeu.txn('vueCascade'));
        jeu.cadrer(null);
      },
    },
    {
      // le « saut de la lance » : l'endroit où la gorge est la plus étroite
      id: 'yaritobi', x: 6.4, z: YARITOBI.z, rayon: 1.7, haut: 1.5, verbe: 'regarder',
      async action(jeu) {
        jeu.cadrer({ de: [7.4, RIVE_E + 1.8, YARITOBI.z + 3.4], vers: [-2.5, -6, YARITOBI.z - 1], champ: 55 });
        await jeu.attendre(600);
        await jeu.dire(jeu.tx('yaritobi'));
        jeu.cadrer(null);
      },
    },
    // (les carpes : de tout le tour de l'étang, au bord le plus proche ; avant le 2026-10-26, seulement à l'entrée du canal)
    {
      id: 'koi', x: ETANG.x + 8.4, z: ETANG.z + 1.8, rayon: 1.6, haut: 1.0, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.txn('koi')),
      pres: (x, z) => { const t = Math.atan2(x - ETANG.x, z - ETANG.z), r = rayonEtang(t) + 0.15; return { x: ETANG.x + Math.sin(t) * r, z: ETANG.z + Math.cos(t) * r }; },
    },
    // le jardin : le champ de thé, les jizō, les bambous, le puits
    { id: 'the', x: THE.x1 + 1.3, z: THE.z0 + 5.5, rayon: 1.8, haut: 1.0, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('the')) },
    { id: 'jizo', x: JIZO.x + 1.3, z: JIZO.z, rayon: 2.0, haut: 1.0, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('jizo')) },
    { id: 'bambous', x: BAMBOUS.x + BAMBOUS.r + 0.6, z: BAMBOUS.z + 1.0, rayon: 2.0, haut: 1.5, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('bambous')) },
    { id: 'puits', x: PUITS.x + 1.1, z: PUITS.z - 1.2, rayon: 1.6, haut: 1.0, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('puits')) },
    parler('fermiere'),
    { id: 'somenTable', x: SOMEN.x + 0.85, z: SOMEN.z0 + 0.3, rayon: 1.2, haut: 1.0, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('somenTable')) },
    { id: 'escalierBas', x: QUAI.ponton - 0.6, z: 45.2, y: PONTON.y, rayon: 1.6, haut: 1.4, verbe: 'regarder', action: (jeu) => jeu.dire(jeu.tx('escalierBas')) },
    parler('famille'), parler('petit'), parler('boutique'), parler('guide'), parler('randonneur'), parler('photographe'), parler('touriste'),
    parler('eleve'), parler('grandpere'), parler('pretre'), parler('miko'), parler('couple'), parler('vieille'),
    parler('uzume'), parler('tajikarao'), parler('fue'), parler('taikoK'),
    ...Object.entries(PANNEAUX).map(([id, p]) => ({ id: `panneau-${id}`, x: p.x, z: p.z, rayon: 1.8, verbe: 'lire', action: (jeu) => jeu.dire(jeu.tx(`panneau-${id}`)) })),
    ...interactionsBancs(bancs),
  ];
  // (doux : l'émeraude claire de Manai ; la même pour la rivière, l'étang et la cascade)
  const EAU_CLAIRE = DX ? '#8ce4c4' : P.emeraude, EAU_PROFONDE = DX ? '#1c9079' : P.emeraudeFonce;
  // les bêtes : les regarder
  const actionBete = async (jeu, b) => { await jeu.dire(jeu.tx(b.sorte)); };

  return {
    ...infos, textes: TEXTES,
    objets, monde, terrain, etiquettes, passants, fontaines: fontaine ? fontaine.eaux() : [], daims: [], interactions, actionDaim: null, vapeurs, bancs, lumieres, actionBete, animes, courants, cascades, eauxCalmes,
    // (le secret, tresors.js ; le marchand, dans la cour du sanctuaire ; les sons à fabriquer en plus ; les feux
    // d'artifice, tirés au-dessus de la forêt, au nord-est de la gorge)
    // (Sumi, le peintre d'Inkami, son étal et son tableau — inkami.js, 2026-11-19 : sur l'herbe du pré, cinq mètres en retrait du bout ouest du pont,
    // la toile tournée vers le pont ; avant, juste à la sortie du pont, sur le chemin : le propriétaire, le 2026-11-20 : « il est juste à la sortie du
    // pont, donc c'est compliqué de passer sur le pont et tout, tu peux le reculer juste de quelques mètres ». Le second tableau au bord de l'étang des carpes)
    peintre: { x: -18.5, z: 66.2, cap: 1.57, tableau: 'uzume', autre: { x: -34.3, z: 12.6, cap: 0.0, tableau: 'somen' } },
    // (le rôle du compagnon, en mode développeur : les talents en balade, talents.js, et le concours de fête, concours.js ; des endroits inventés pour le jeu)
    talents: [{ id: 'saya', x: 25.0, z: 66.0 }, { id: 'chapu', x: 16.5, z: 72.0 }, { id: 'fuwa', x: -28.0, z: 71.5 }],
    concours: { x: -30.3, z: 60.3, cap: PI / 2 },
    secret: 'miroir', marchand: MARCHAND, sons: ['rame', 'coq', 'caillou', 'roc', 'slurp', 'cloche', 'claque'],
    feux: { x: 34, y: 0, z: -92, large: 50, haut: [45, 66] },
    // la barque qu'on loue (balade.js : embarquer, piloter)
    barque: barqueDuLieu,
    // le kagura de la nuit : on l'entend en s'approchant de la scène, la nuit seulement (et la musique de la balade baisse)
    musiciens: { x: KAGURA.x, z: KAGURA.z, pres: 8, loin: 34, son: 'kagura', nuit: true },
    // les grenouilles kajika qui chantent la nuit au bord de la rivière (dans la gorge, et la rivière Iwato)
    mares: [[0, 40], [-1, 10], [0, -20], [-2, -60], [-40, -123], [-80, -128]], sonGrenouilles: 'kajika',
    // les bêtes (betes.js) : les coqs et les poules du sanctuaire, des libellules, des papillons, deux milans au-dessus de la gorge
    betes: {
      coqs: [
        { maisons: [[-35, -82], [-40, -95], [-31, -101]] }, { maisons: [[-17, -78], [-14, -99], [-21, -104]] },
        { maisons: [[-37, -87], [-33, -96]], poule: true }, { maisons: [[-15, -81], [-19, -101]], poule: true },
      ],
      libellules: [[-24, 12], [-32, 0], [14, 24], [-48, -104]],
      papillons: [[-36, 14], [-20, 30], [16, -20], [-26, -98]],
      milans: [{ x: 0, z: 10, r: 26, h: 48, sens: 1 }, { x: -20, z: -60, r: 34, h: 58, sens: -1 }],
    },
    // les rais de soleil entre les cèdres de l'allée du sanctuaire et autour du marchand (balade.js, creerRais)
    rais: [[-23.5, -74], [-28.5, -79], [-23.5, -84], [MARCHAND.x - 1, MARCHAND.z + 1]].map(([x, z], i) => ({ x, z, haut: 10, r0: 0.35, r1: 1.1 + 0.3 * (i % 3), force: 0.075 })),
    // (l'étang : l'eau émeraude de la rivière, claire au bord, foncée au fond, où l'on voit les carpes ; 2026-10-26, « l'eau n'est
    // pas de la même couleur que l'eau de la rivière et de la cascade » : elle était d'un vert gris de boue)
    eauCalme: { clair: EAU_CLAIRE, profond: EAU_PROFONDE, clarte: 0.4 },
    aspectSol: (x, z, h) => aspectSol(P, x, z, h),
    // (le sol en cases de 25 cm le long du canal : dehors, il reste au ras du haut de ses murs ; avec celles d'un mètre, il
    // descendait vers le lit sur un mètre, un fossé le long de chaque mur)
    solDetaille: (x0, z0, x1, z1) => surLaLigne(CANAL, (x0 + x1) / 2, (z0 + z1) / 2).d < 1.6 || bordCorniche((x0 + x1) / 2, (z0 + z1) / 2),
    // (la grille fine du sol jusqu'aux virages des deux bouts de la gorge, et à l'ouest jusqu'au-delà du virage de l'Iwato : la
    // grosse grille, de 4 m, passait devant les colonnes, et à leur jointure le sol se fendait, au bord de l'eau)
    etendue: { x0: -720, x1: 720, z0: -720, z1: 720, pas: 4, fin: { x0: -116, x1: 40, z0: -168, z1: 126, pas: 1 } },
    eau: { x0: -110, x1: 110, z0: -185, z1: 135, niveau: NIV, son: 'riviere', clair: EAU_CLAIRE, profond: EAU_PROFONDE, sensLignes: 1 },
    // la rivière en bas de la gorge, le grondement de la cascade, les grenouilles kajika et les insectes la nuit, le kagura
    vent: { dir: [0.3, 0.95], force: 0.7 }, oiseaux: ['milan', 'uguisu'], ambiances: ['riviere', 'cascade', 'kajika', 'insectes', 'kagura'],
    brume: [150, 1500],
    soleil: [-0.45, 0.78, 0.44],
    // (doux, au téléphone tenu droit : d'assez haut pour voir le pied de la cascade par-dessus le chapeau, et un champ serré qui la rapproche)
    cadre: DX ? { champ: 58, distance: 5, tangage: 0.37, haut: 1, large: { champ: 54, distance: 5.6, tangage: 0.34, haut: 0.8 } } : null,
    // (doux : du bout est du pont, tourné un peu vers l'ouest : du milieu, le mur de l'escalier cachait la moitié de la cascade, et le chapeau l'autre)
    depart: DX ? { x: 7, z: DEPART.z, cap: PI + 0.18 } : { x: DEPART.x, z: DEPART.z, cap: PI },
    photos: {
      heros: { x: DEPART.x, z: DEPART.z, cap: PI, lacet: 0.25, tangage: 0.2, distance: 6.5 },
      perso: { x: -14.5, z: 62.5, cap: -PI / 2 + 0.35, lacet: -PI / 2 + 0.35 + 0.05, tangage: 0.1, distance: 3.9 },
    },
  };
}

// les teintes des pierres taillées (escaliers, ponts, murs)
const TONS_PIERRE = ['#bdb6a5', '#a1998a', '#b2ab9b', '#c5beae'];
// le pied de la cascade de Manai (là où la barque se fait arroser) ; le milieu de la grotte des dieux et son sol ; l'entrée
const CASCADE_PIED = { x: 0, z: 0 };
const TAS = { x: 0, z: 0, sol: 0 };
const ENTREE_YASU = { x: 0, z: 0 };
// les titres des panneaux (en japonais, peints sur le papier)
const TITRES_PANNEAUX = {
  cascade: '真名井の滝', gorge: '高千穂峡', etang: 'おのころ池', barques: '貸しボート', kihachi: '鬼八の力石', yaritobi: '槍飛', yasu: '天安河原',
  yohai: '天岩戸 遥拝所', meoto: '夫婦杉', tajikarao: '手力雄命',
};
/** Le fond peint de la scène du kagura : une montagne bleue dans la brume, le soleil rouge qui se lève, des pins. */
function fondKagura(c, W, H) {
  const ciel = c.createLinearGradient(0, 0, 0, H);
  ciel.addColorStop(0, '#f4e2b8'); ciel.addColorStop(1, '#f8f0dc');
  c.fillStyle = ciel; c.fillRect(0, 0, W, H);
  c.fillStyle = '#d8452e'; c.beginPath(); c.arc(W * 0.62, H * 0.42, H * 0.16, 0, 2 * Math.PI); c.fill();
  c.fillStyle = '#7f96a6'; c.beginPath(); c.moveTo(0, H); c.lineTo(W * 0.18, H * 0.48); c.lineTo(W * 0.32, H * 0.62); c.lineTo(W * 0.5, H * 0.3); c.lineTo(W * 0.78, H * 0.7); c.lineTo(W, H * 0.55); c.lineTo(W, H); c.fill();
  c.fillStyle = 'rgba(248, 240, 220, 0.6)'; c.fillRect(0, H * 0.68, W, H * 0.1);
  c.fillStyle = '#3f6a3a';
  for (const [x, s] of [[0.08, 1], [0.86, 0.9], [0.94, 0.7]]) {
    c.beginPath(); c.moveTo(W * x, H * (1 - 0.55 * s)); c.lineTo(W * (x - 0.06 * s), H); c.lineTo(W * (x + 0.06 * s), H); c.fill();
  }
}
// les rochers du lit de la rivière (les barques les contournent) : [x, z, rayon]
const ROCHERS = [];
// les arbres, pour assombrir le sol à leur pied (aspectSol) : par cases de 8 m
const ARBRES_SOL = new Map();

// ---------------------------------------------------------------- Le sol
/** Le sol (sa couleur et sa matière, textures.js) en x, z, à la hauteur h. */
function aspectSol(P, x, z, h) {
  const bruit = bruitDoux(x, z, 4);
  const g = surGorge(x, z);
  // dans la gorge : le lit (des galets sombres), la paroi derrière les colonnes
  if (g.d < g.w + 2.2) return [h < NIV ? '#5a5a4c' : P.basalteFonce, M.roche];
  // la vallée de la rivière Iwato : les galets du lit, les corniches, la pente ; son virage et son ravin, à l'ouest
  const vi = x < 6 && z > -150 && (z < -112 || (x < -82 && z < -55)) ? surIwato(x, z) : null;
  if (vi && (z < -112 || vi.d < 12)) {
    if (vi.d < LARGE_I + 0.3) return ['#6a6656', M.roche];
    // le sol de la grotte des dieux : des graviers gris, sous la voûte jusqu'à ses murs (pas d'herbe : au pied des murs, des
    // touffes d'herbe poussaient sous la voûte, comme de petits arbres)
    const ex = (x - YASU.x) / (YASU.rx * 1.08 + 1.6), ez = (z - YASU.z + 0.75) / (YASU.rz + 1.6);
    if (z < YASU.z + 0.4 && ex * ex + ez * ez < 1.02) return [bruit > 0.5 ? '#8a8478' : '#7c766a', M.terre];
    if (h < NIV_I + 0.7) return [bruit > 0.5 ? '#9a9282' : '#8e8676', M.terre];
    return [bruit > 0.55 ? '#4e6a3c' : '#587540', M.sousBois];
  }
  // l'étang et son canal : le fond
  // (sombre et vert vers le fond, comme le lit de la rivière : pâle, il grisait l'eau)
  if (Math.hypot(x - ETANG.x, z - ETANG.z) < rayonEtang(Math.atan2(x - ETANG.x, z - ETANG.z)) + 0.3 && h < -0.1) return h > -0.55 - 0.2 * bruit ? ['#6e6c58', M.roche] : [bruit > 0.5 ? '#4a5444' : '#454e40', M.terre];
  // (le lit du canal, sous l'eau : une pierre sombre et mouillée ; pâle, l'eau verte paraissait grise)
  { const dc = surLaLigne(CANAL, x, z).d; if (dc < 0.75) return [dc < 0.55 ? '#55594c' : '#8a8676', M.pierre]; }
  // près des arbres, le sol de la forêt
  const k = `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
  for (const di of [-1, 0, 1]) for (const dj of [-1, 0, 1]) {
    const l = ARBRES_SOL.get(`${Math.floor(x / 8) + di},${Math.floor(z / 8) + dj}`);
    if (l) for (const [ax, az, r] of l) if (Math.hypot(x - ax, z - az) < r * (0.8 + 0.3 * bruit)) return [bruit > 0.6 ? '#4b6539' : '#557a3a', M.sousBois];
  }
  void k;
  // la promenade : un chemin de terre battue le long du garde-corps
  if (g.cote > 0 && g.d < g.w + RAMBARDE + 2.8 && z > -64 && z < 73) return [bruit > 0.5 ? P.chemin : P.cheminFonce, M.terre];
  // le jardin : ses chemins de terre ; sous les bambous, leurs feuilles tombées
  if (x < -38 && x > -70 && z > -6 && z < 70) {
    for (const c of CHEMINS_JARDIN) if (surLaLigne(c, x, z).d < 0.75 + 0.25 * bruit) return [bruit > 0.5 ? P.chemin : P.cheminFonce, M.terre];
    if (Math.hypot(x - BAMBOUS.x, z - BAMBOUS.z) < BAMBOUS.r * (0.95 + 0.15 * bruit)) return [bruit > 0.5 ? '#b5a77a' : '#a8996c', M.sousBois];
  }
  // la place : des allées de gravier, l'herbe
  if (g.cote < 0 && x > -70 && z > -66 && z < 74) {
    if (g.d < g.w + RAMBARDE + 2.6) return [bruit > 0.5 ? P.chemin : P.cheminFonce, M.terre];
    return [bruit > 0.62 ? P.herbeFonce : bruit > 0.3 ? P.herbe : '#92cc66', M.herbe];
  }
  if (x > SANCT.x0 && x < SANCT.x1 && z > SANCT.z0 && z < SANCT.z1) return [bruit > 0.5 ? '#ddd6c4' : '#d2cab6', M.terre];
  // ailleurs : la forêt
  return [bruit > 0.6 ? '#4b6539' : bruitDoux(x - 13, z + 29, 2.6) > 0.5 ? '#557a3a' : '#5c7642', M.sousBois];
}

// ---------------------------------------------------------------- Les textes du lieu
const TEXTES = {
  fr: {
    noms: { batelier: 'Le loueur de barques', chiho: 'La cuisinière du Chiho no Ie', famille: 'La maman', petit: 'Le petit garçon', boutique: 'La marchande de souvenirs', videaste: '@random_japan_place', guide: 'Le guide bénévole', fermiere: 'La cueilleuse de thé', randonneur: 'Le randonneur', photographe: 'La photographe', touriste: 'La touriste', eleve: 'L’écolier', grandpere: 'Le grand-père', pretre: 'Le prêtre', miko: 'La miko', kagura: 'Le maître du kagura', uzume: 'Uzume', tajikarao: 'Tajikarao', fue: 'Le flûtiste', taikoK: 'Le joueur de tambour', couple: 'La jeune femme', vieille: 'La vieille dame' },
    tampons: { barque: ['La cascade de Manai', 'Ramer jusque sous la cascade de Manai'], somen: ['Les nouilles qui glissent', 'Attraper des nouilles dans le bambou'], kagura: ['Le kagura de la nuit', 'Voir le kagura, la nuit, au sanctuaire'], meoto: ['Les cèdres mariés', 'Faire trois fois le tour des cèdres mariés'], ishi: ['La grotte des dieux', 'Poser une pierre dans la grotte des dieux'] },
    'panneau-cascade': ['« La cascade de Manai 真名井の滝 »', 'Elle tombe de dix-sept mètres dans la gorge : l’une des cent plus belles cascades du Japon.', 'Selon la légende, quand le dieu Ame-no-Murakumo descendit du ciel, il n’y avait pas d’eau ici. Il en apporta un peu du ciel… et l’étang d’Onokoro naquit.'],
    'panneau-gorge': ['« Les gorges de Takachiho 高千穂峡 »', 'Il y a 120 000 ans, la lave du mont Aso a coulé jusqu’ici. En refroidissant, elle s’est fendue en colonnes à six pans (柱状節理).', 'La rivière Gokase l’a creusée en un canyon étroit, haut de quatre-vingts à cent mètres.'],
    'panneau-etang': ['« L’étang d’Onokoro おのころ池 »', 'Il se jette du haut de la falaise : c’est lui, la cascade de Manai.', 'On y voit des carpes… et même un esturgeon !'],
    'panneau-barques': ['« Location de barques 貸しボート »', 'Trente minutes. Trois personnes par barque.', 'Ne pas passer sous la cascade… sauf si l’on aime être mouillé !'],
    'panneau-kihachi': ['« La pierre de force de Kihachi 鬼八の力石 »', 'Deux cents tonnes. Le démon Kihachi la soulevait pour montrer sa force.'],
    'panneau-yaritobi': ['« Le saut de la lance 槍飛 »', 'L’endroit le plus étroit de la gorge. Le démon Kihachi s’y serait enfui, en sautant d’un bord à l’autre avec sa lance.'],
    'panneau-yasu': ['« Amano Yasukawara 天安河原 »', 'Dans cette grande grotte, les huit millions de dieux se réunirent pour trouver comment faire sortir Amaterasu de la sienne.', 'Les visiteurs y empilent des pierres en faisant un vœu.'],
    'panneau-yohai': ['« Le lieu de prière de la grotte céleste 天岩戸遥拝所 »', 'En face, de l’autre côté de la rivière Iwato, la grotte où s’enferma Amaterasu.', 'On la salue d’ici : personne n’a le droit d’y aller.'],
    'panneau-meoto': ['« Les cèdres mariés 夫婦杉 »', 'Deux cèdres nés d’une même racine. Faites-en trois fois le tour avec la personne que vous aimez : vous resterez unis pour toujours.'],
    'panneau-tajikarao': ['« Tajikarao 手力雄命 »', 'Le dieu de la force, qui arracha la porte de pierre de la grotte d’Amaterasu.'],
    batelier: ['Bonjour ! Une barque, pour aller voir la cascade de Manai de tout près ?', 'Trente minutes sur l’eau émeraude, au pied des falaises. Tu veux essayer ?'],
    batelierEncore: ['Encore un tour en barque ? Avec plaisir !'],
    batelierNon: ['Pas de souci. La barque t’attend ici !'],
    batelierNuit: ['La location est fermée pour ce soir. Les barques dorment, comme la rivière…', 'Reviens demain matin !'],
    ramerOrdi: ['Avance (W ou ↑) pour ramer, recule pour freiner ; à gauche, à droite pour tourner.', 'Va jusque sous la cascade… Et les jours de soleil, regarde bien les parois, en amont : il paraît que quelque chose y brille.', 'Pour rendre la barque, reviens au ponton.'],
    ramerTel: ['Pousse le joystick vers l’avant pour ramer, sur les côtés pour tourner.', 'Va jusque sous la cascade… Et les jours de soleil, regarde bien les parois, en amont : il paraît que quelque chose y brille.', 'Pour rendre la barque, reviens au ponton.'],
    accoster: ['Rendre la barque ?'],
    accosterFin: ['Merci ! Alors, la cascade, c’était beau ?'],
    sousCascade: ['Splash ! La barque passe sous la cascade de Manai…', 'L’eau tombe de dix-sept mètres en mille fils d’argent. Tu es trempé, mais quel spectacle !'],
    sousCascadeCompagnon: {
      kon: ['« Brrr ! Mes poils… Mais c’est la plus belle cascade que j’aie jamais vue ! »'],
      pon: ['« Pon ! Une douche gratuite ! … Mon ventre est tout mouillé. »'],
      chapu: ['« Chapuuu ! Encore ! On repasse dessous ? »'],
      gao: ['« Gao ! Un gardien n’a pas peur de l’eau… même froide. »'],
      fuwa: ['« Fuwa… L’eau chante comme la mer de chez moi. »'],
      saya: ['« L’eau de la montagne… Elle descend d’Aso, de très loin. Elle a voyagé longtemps. »'],
    },
    miroirTrouve: ['Posé sur une pierre plate, contre la paroi, juste au-dessus de l’eau : un vieux miroir de bronze, tout rond !', 'Son dos est orné d’un soleil. Il brille encore, comme s’il gardait un peu de lumière…', 'Tu le ranges précieusement dans ton sac.'],
    miroirCompagnon: {
      kon: ['« Un miroir rond… comme celui que les dieux suspendirent devant la grotte d’Amaterasu ! Rapportons-le au lieu de prière, face à la grotte. »'],
      pon: ['« Oh, ça brille ! On peut le vendre ? … Non ? Bon. Le prêtre du sanctuaire saura quoi en faire. »'],
      chapu: ['« Je l’ai vu briller depuis l’eau ! Il a l’air très, très vieux… Montrons-le au sanctuaire ! »'],
      gao: ['« Gao… Un miroir sacré. Il veut retourner près de la grotte de la déesse, je le sens. »'],
      fuwa: ['« Fuwa ! Il brille comme ma perle… Il appelle le soleil. »'],
      saya: ['« Les mousses l’ont gardé longtemps… Il appartient à la grotte du soleil, de l’autre côté de la rivière Iwato. »'],
    },
    chiho: ['Bienvenue au Chiho no Ie ! Ici, on mange des nagashi-sōmen : des nouilles qui glissent dans un bambou, avec l’eau froide.', 'On les attrape avec ses baguettes au passage. Tu veux essayer ?'],
    chihoEncore: ['Encore des nouilles ? Installe-toi !'],
    chihoNon: ['Comme tu veux ! Elles glissent tout l’été.'],
    chihoNuit: ['Le restaurant est fermé, désolée ! Reviens demain pour les nouilles.'],
    somenRegle: ['Les nouilles arrivent d’en haut, avec l’eau…', 'Quand elles passent juste devant toi : vite, attrape-les ! Il en faut trois.'],
    somenAide: (n) => `A (ou un appui sur l’écran) quand les nouilles passent devant toi ! ${n}/3`,
    somenRate: (n) => `Raté ! Attends qu’elles soient juste devant toi… ${n}/3`,
    somenPerdu: ['Oh, elles sont toutes passées ! Pas grave : ça demande un peu d’entraînement.', 'Reparle-moi quand tu veux recommencer !'],
    somenGagne: ['Bravo ! Trois en plein vol ! Trempe-les dans la sauce, et… mmm, fraîches !', 'Au Japon, on aspire les nouilles bruyamment : ça veut dire que c’est bon.'],
    somenCompagnon: {
      kon: ['« Zuzuzu… Pardon. Mais c’est vraiment délicieux. »'],
      pon: ['« Encore ! Encore ! Je pourrais en manger cent ! »'],
      chapu: ['« Des nouilles qui nagent ! Comme des petits poissons blancs ! »'],
      gao: ['« Gao ! Attrapées comme des proies ! Je suis fier de toi. »'],
      fuwa: ['« Fuwa… Elles glissent comme les rivières du ciel. »'],
      saya: ['« Le bambou, l’eau froide de la montagne… Les plantes sont contentes d’être utiles. »'],
    },
    somenTable: ['Des bols de sauce, des baguettes, de l’oignon vert et du gingembre.', 'Sur le poteau, la pancarte : « 流しそうめん », les nouilles qui glissent.'],
    the: ['Un champ de thé, en rangs bien taillés.', 'Ici, on fait le kamairi-cha (釜炒り茶) : les feuilles sont grillées dans un grand chaudron de fer, au lieu d’être cuites à la vapeur. Il a un goût doux, un peu grillé.'],
    jizo: ['Une rangée de jizō, les gardiens des voyageurs et des enfants.', 'Les gens du pays leur tricotent des bonnets et leur cousent des bavoirs rouges, pour qu’ils n’aient pas froid.'],
    bambous: ['Un bosquet de bambous. Quand le vent passe, les tiges s’entrechoquent doucement : toc… toc…', 'Une pousse de bambou peut grandir d’un mètre en un seul jour !'],
    puits: ['Un vieux puits de pierre, son petit toit de bois, sa poulie et son seau.', 'Son eau reste fraîche même en plein été : on y mettait les pastèques à refroidir.'],
    fermiere: ['Bonjour ! Je cueille les pousses de thé, les plus tendres, au bout des rangs.', 'Chez nous, on les grille à la main, dans un chaudron de fer : c’est le kamairi-cha de Takachiho. Il sent bon la noisette !'],
    fermiereNuit: ['Il fait trop sombre pour cueillir… Les feuilles dorment.', 'Demain matin, elles seront couvertes de rosée.'],
    kaguraJour: ['Bonjour ! Ici, chaque nuit, on danse le kagura de Takachiho : l’histoire de la grotte d’Amaterasu.', 'La déesse du soleil s’était enfermée dans une grotte, et le monde était plongé dans le noir…', 'Tu veux rester jusqu’à ce soir pour voir le spectacle ?'],
    kaguraNon: ['D’accord. Le spectacle commence chaque soir, quand la nuit tombe.'],
    kaguraSoir: ['La nuit est tombée. Les danseurs se préparent… Reviens me voir quand tu veux que ça commence !'],
    kaguraNuit: ['Les danseurs sont prêts. On commence ?'],
    kaguraChoix: ['Voir le kagura', 'Faire revenir le matin', 'Rien'],
    kaguraMatin: ['Le spectacle est fini pour cette nuit. Le soleil se lève sur les gorges…'],
    kaguraSpectacle: ['La flûte s’élève, le tambour résonne. Sur la scène, Uzume danse, ses grelots à la main…', 'Elle danse si joyeusement que les huit millions de dieux éclatent de rire.', 'Intriguée, Amaterasu entrouvre la porte de sa grotte… Tajikarao, le dieu de la force, saisit la pierre et l’arrache !', 'Et la lumière revient sur le monde.'],
    kaguraFin: ['Les danseurs saluent. Pendant les fêtes de l’hiver, on danse ainsi trente-trois danses, du soir jusqu’au matin, dans les villages de Takachiho.'],
    kaguraCompagnon: {
      kon: ['« Quelle danse ! Les dieux devaient vraiment rire très fort. »'],
      pon: ['« Pon pon ! Moi aussi, je danse comme Uzume ! … Ne riez pas ! »'],
      chapu: ['« Les grelots ! Shan shan shan ! J’ai envie de danser aussi ! »'],
      gao: ['« Gao ! Tajikarao est fort comme un gardien. Je l’aime bien. »'],
      fuwa: ['« Fuwa… La lumière revient toujours, même après la nuit la plus noire. »'],
      saya: ['« Une très vieille histoire… Les arbres d’ici l’ont entendue mille fois, et ils ne s’en lassent pas. »'],
    },
    meoto: ['Les cèdres mariés (夫婦杉) : deux grands cèdres nés d’une même racine.', 'On dit que si l’on en fait trois fois le tour avec quelqu’un qu’on aime, on restera ensemble pour toujours.', 'Faire trois fois le tour avec ton compagnon ?'],
    meotoFin: ['Un, deux, trois tours ! Les deux cèdres se dressent côte à côte depuis huit cents ans.'],
    meotoCompagnon: {
      kon: ['« Toi et moi, compagnons pour toujours ! … C’était une promesse, n’est-ce pas ? »'],
      pon: ['« Pon ! Ça donne le tournis… mais c’est pour la bonne cause ! »'],
      chapu: ['« Encore un tour ! Tourner, c’est comme nager en rond ! »'],
      gao: ['« Gao ! Je veillerai sur toi pour toujours. C’est juré. »'],
      fuwa: ['« Fuwa… On vole ensemble, maintenant et toujours. »'],
      saya: ['« Deux arbres, une seule racine… Comme nous deux, maintenant. »'],
    },
    tas: ['Tu poses une pierre, tout doucement, sur un petit tas.', 'Ici, à la grotte des dieux (天安河原), les visiteurs empilent des pierres en faisant un vœu.', 'C’est ici que les huit millions de dieux se réunirent pour trouver comment faire sortir Amaterasu de sa grotte.'],
    tasEncore: ['Encore une pierre, encore un vœu. Le petit tas tient bon !'],
    tasCompagnon: {
      kon: ['« J’ai fait un vœu aussi… mais c’est un secret de renard. »'],
      pon: ['« J’ai souhaité un grand festin ! … Quoi ? C’est un vœu sérieux. »'],
      chapu: ['« J’ai souhaité nager dans toutes les rivières du Japon ! »'],
      gao: ['« Gao… J’ai souhaité que tu ne sois jamais en danger. »'],
      fuwa: ['« Fuwa… J’ai souhaité revoir la mer. »'],
      saya: ['« Les pierres de la rivière… Elles écoutent les vœux depuis des milliers d’années. »'],
    },
    yohai: ['Le lieu de prière face à la grotte (天岩戸遥拝所).', 'De l’autre côté de la rivière Iwato, dans la falaise, une fente fermée par un rocher : la grotte où s’enferma Amaterasu, la déesse du soleil.', 'Personne n’a le droit d’y aller : on la salue d’ici. Près du petit torii, l’arbre sacré, un sakaki, et la table des offrandes.'],
    yohaiNuit: ['La nuit, la falaise est toute noire. On devine à peine la grotte, de l’autre côté de la rivière…', 'Le sakaki, l’arbre sacré, frissonne dans le vent.'],
    yohaiApres: ['Le miroir brille sur le sakaki, devant la grotte. La porte de pierre est entrouverte.', 'On dirait qu’un peu de lumière en sort encore…'],
    yohaiNuitMiroir: ['Il fait trop sombre : le miroir ne renverrait aucune lumière.', 'Il faudrait le suspendre au sakaki quand le soleil brille.'],
    accrocher: ['Tu suspends le miroir à une branche du sakaki, devant la grotte d’Amaterasu.', 'Comme le firent les dieux, il y a très, très longtemps…'],
    eclipse: ['Soudain, le ciel s’assombrit… Le soleil disparaît, comme le jour où Amaterasu s’enferma dans sa grotte !'],
    coqs: ['Dans le sanctuaire, les coqs se mettent à chanter tous ensemble : « Kokekokkō ! »'],
    danse: {
      kon: ['« À moi de danser, comme Uzume ! Regarde bien ! »'],
      pon: ['« Pon ! Pon ! Ma danse du ventre va faire rire tous les dieux ! »'],
      chapu: ['« Chapu ! Hop, hop, je danse ! Viens, soleil, viens ! »'],
      gao: ['« Gao ! La danse du gardien ! Sors de ta grotte, déesse ! »'],
      fuwa: ['« Fuwa, fuwa ! Je danse dans les airs pour toi, soleil ! »'],
      saya: ['« Saya… Danser comme les feuilles dans le vent… Reviens, lumière… »'],
    },
    lumiere: ['Un grondement… La porte de pierre de la grotte s’écarte !', 'Une lumière dorée jaillit et inonde la vallée. Le soleil est revenu !'],
    kobanLueur: ['Sur la table des offrandes, quelque chose brille…'],
    miroirMerci: {
      kon: ['« Tu as rejoué la plus vieille histoire du Japon… Les dieux te remercient, j’en suis sûr. »'],
      pon: ['« Pon ! J’ai fait rire le soleil ! … Enfin, nous deux. »'],
      chapu: ['« Le soleil est revenu ! La rivière brille de nouveau ! »'],
      gao: ['« Gao… La lumière est revenue. Mission accomplie, voyageur. »'],
      fuwa: ['« Fuwa… Ma perle brille plus fort que jamais. »'],
      saya: ['« Toutes les feuilles se tournent vers la lumière… Merci. »'],
    },
    legende: ['Un koban, une pièce d’or d’autrefois.', 'C’est le mythe de la grotte céleste (天岩戸) : pour faire sortir Amaterasu, les dieux suspendirent un miroir et des joyaux à un arbre sacré, firent chanter les coqs, et Uzume dansa.', 'Ce miroir serait l’un des trois trésors sacrés de l’empereur du Japon.'],
    videaste: ['Salut ! Moi, c’est @random_japan_place. Je filme la cascade de Manai pour ma vidéo.', 'Tu veux la voir ?'],
    videasteNon: ['Pas de souci ! Bonne balade dans les gorges !'],
    videasteApres: ['Merci d’avoir regardé ! Abonne-toi pour voir d’autres endroits du Japon !'],
    haiden: ['Tu fais sonner la cloche, deux saluts, deux battements de mains, un dernier salut.', 'Le sanctuaire d’Amanoiwato honore Amaterasu, la déesse du soleil, ancêtre des empereurs du Japon.'],
    haidenNuit: ['Dans la nuit, les lanternes éclairent doucement le pavillon de prière. Tout est calme.'],
    chozu: ['Le bassin de purification. Un dragon de bronze crache une eau claire.', 'Avant de prier, on se lave les mains et la bouche avec la louche de bambou.'],
    shinboku: ['Un cèdre immense, entouré de sa corde sacrée : l’arbre divin du sanctuaire.', 'Il a plus de six cents ans. Son écorce est douce et tiède.'],
    statue: ['La statue de Tajikarao, le dieu de la force.', 'C’est lui qui arracha la porte de pierre de la grotte d’Amaterasu, et la jeta si loin… qu’elle serait retombée à Togakushi, à des centaines de kilomètres d’ici !'],
    kihachi: ['La pierre de force de Kihachi (鬼八の力石) : un bloc de deux cents tonnes.', 'Kihachi était un démon qui terrorisait la région. Il soulevait cette pierre comme un caillou, pour montrer sa force.', 'Le héros Mikeiri-no-mikoto finit par le vaincre. Une corde sacrée entoure la pierre.'],
    vueCascade: ['Le belvédère de la cascade.', 'La cascade de Manai tombe dans la gorge émeraude, entre les colonnes de basalte.', 'Ces colonnes sont la lave du mont Aso : en refroidissant, elle s’est fendue en prismes réguliers, comme des crayons serrés.'],
    vueCascadeNuit: ['La nuit, on entend la cascade sans la voir. Quelques lanternes se reflètent dans l’eau noire.'],
    yaritobi: ['Le « saut de la lance » (槍飛).', 'C’est l’endroit le plus étroit de la gorge : à peine quelques mètres. On dit que le démon Kihachi, poursuivi, sauta d’un bord à l’autre en prenant appui sur sa lance.'],
    koi: ['Des carpes nagent dans l’étang d’Onokoro. Il y a même un esturgeon, avec son long museau !', 'C’est cet étang qui se jette du haut de la falaise : la cascade de Manai.'],
    koiNuit: ['On devine les carpes qui dorment au fond de l’étang.'],
    escalierBas: ['Le ponton des barques, tout au fond de la gorge. Les parois de basalte montent tout droit vers le ciel.', 'Le loueur de barques attend près de sa cabane.'],
    famille: ['On mange des sōmen en famille ! Mon fils les rate toutes, ha ha !', 'Le Chiho no Ie fait glisser ses nouilles dans le bambou depuis plus de cinquante ans.'],
    familleNuit: ['On reste encore un peu. La nuit, on entend la cascade d’ici.'],
    petit: ['J’en ai attrapé une ! … Non, elle est partie.', 'C’est trop dur, elles vont trop vite !'],
    petitNuit: ['Je veux encore des nouilles…'],
    boutique: ['Bienvenue ! Nous avons de petits miroirs, des magatama porte-bonheur, et le saké de Takachiho !', 'Le kagura de la nuit, tu l’as vu ? C’est au sanctuaire, au nord, de l’autre côté de la forêt.'],
    boutiqueNuit: ['La boutique ferme ! … Mais va voir le kagura, au sanctuaire : il commence à la nuit tombée.'],
    guide: ['Bonjour ! Je suis guide bénévole des gorges.', 'Ces falaises de basalte font jusqu’à cent mètres de haut. La lave du mont Aso a coulé jusqu’ici, et la rivière Gokase l’a creusée petit à petit.', 'Tu vois la grosse pierre avec la corde ? C’est la pierre du démon Kihachi.'],
    guideNuit: ['La nuit, les gorges appartiennent aux grenouilles kajika. Écoute : on dirait des oiseaux qui chantent !'],
    randonneur: ['Je fais la promenade des gorges : un kilomètre au bord du vide, sous les arbres.', 'À l’automne, les érables deviennent tout rouges. C’est la plus belle saison !'],
    randonneurNuit: ['Il fait nuit… Je rentre à l’auberge. Attention où tu marches !'],
    photographe: ['Je viens d’Australie pour photographier la cascade de Manai. Elle est encore plus belle en vrai !', 'Le meilleur moment, c’est quand le soleil tombe dans la gorge : l’eau devient vert émeraude.'],
    photographeNuit: ['La nuit, je photographie les étoiles au-dessus de la gorge. Regarde là-haut !'],
    touriste: ['C’est la première fois que je viens à Takachiho ! On peut faire de la barque jusqu’à la cascade, il paraît.', 'Le ponton est en bas du grand escalier, de l’autre côté du pont.'],
    touristeNuit: ['On dit que le kagura de la nuit est magique. Je vais aller le voir !'],
    eleve: ['Tu sais pourquoi l’étang s’appelle « Onokoro » ? Dans les légendes, c’est le nom de la première île créée par les dieux !', 'Et les carpes sont toutes grosses parce que les gens leur donnent à manger.'],
    eleveNuit: ['Maman m’a dit de rentrer avant la nuit… Oups.'],
    grandpere: ['Je viens ici tous les jours depuis cinquante ans. Je ne me lasse pas de la cascade.', 'Quand j’étais petit, les jours de soleil, je voyais briller quelque chose en bas, sous la falaise, en amont de la cascade.', 'On n’a jamais su ce que c’était… Peut-être qu’on le verrait d’une barque.'],
    grandpereNuit: ['Écoute la cascade… Elle chante plus fort la nuit.'],
    pretre: ['Bienvenue au sanctuaire d’Amanoiwato. On y honore Amaterasu, la déesse du soleil.', 'Autrefois, fâchée contre son frère Susanoo, elle s’enferma dans une grotte, et le monde devint noir.', 'Pour la faire sortir, les dieux suspendirent un miroir et des joyaux à un arbre sacré devant la grotte. Les coqs chantèrent, Uzume dansa…', 'On raconte qu’un jour, l’un de ces miroirs fut emporté par la rivière. Personne ne l’a jamais retrouvé.'],
    pretreNuit: ['La nuit, la grotte d’Amaterasu dort. Le kagura se danse sur la scène, à l’ouest du sanctuaire.'],
    miko: ['Bonjour ! Voici des magatama, des joyaux en forme de virgule : ils portent bonheur.', 'Avec le miroir et l’épée, ce sont les trois trésors sacrés du Japon.'],
    mikoNuit: ['Le bureau des porte-bonheur est fermé. Bonne nuit !'],
    couple: ['On vient de faire trois fois le tour des cèdres mariés, avec mon fiancé !', 'Il est parti acheter des porte-bonheur. Il paraît que ça marche à tous les coups…'],
    coupleNuit: ['On reste pour voir le kagura. C’est notre premier voyage ensemble !'],
    vieille: ['J’empile une pierre ici chaque année, pour mes petits-enfants.', 'Essaie toi aussi : pose une pierre sur le petit tas, près du chemin, et fais un vœu.'],
    vieilleNuit: ['Il fait sombre dans la grotte… Mais les pierres gardent nos vœux, même la nuit.'],
    uzume: ['Je danse Uzume, la déesse qui fit rire les dieux !', 'Ce soir, je danse pour faire revenir le soleil… comme il y a très, très longtemps.'],
    tajikarao: ['Je suis Tajikarao, le dieu de la force ! Hoo !', 'Quand Amaterasu entrouvrit la porte, je l’ai arrachée de mes mains et jetée au loin !'],
    fue: ['La flûte du kagura chante comme le vent dans les cèdres.'],
    taikoK: ['Le tambour donne le rythme de la danse. Don, don, ka-ka !', 'Pendant les fêtes de l’hiver, on joue toute la nuit, jusqu’au matin.'],
    coq: ['Un coq du sanctuaire se promène, la crête bien rouge, la queue en panache.', 'Ce sont les « oiseaux au long chant » du mythe : leur chant aida à faire sortir Amaterasu de sa grotte.'],
    poule: ['Une poule picore le gravier. Au sanctuaire, les coqs et les poules vivent en liberté.'],
    libellule: ['Une libellule rouge (akatombo) se repose. Au Japon, elles annoncent l’automne.'],
  },
  en: {
    noms: { batelier: 'Boat renter', chiho: 'Chiho no Ie cook', famille: 'Mom', petit: 'Little boy', boutique: 'Souvenir seller', videaste: '@random_japan_place', guide: 'Volunteer guide', fermiere: 'Tea picker', randonneur: 'Hiker', photographe: 'Photographer', touriste: 'Tourist', eleve: 'Schoolboy', grandpere: 'Grandpa', pretre: 'Priest', miko: 'Shrine maiden', kagura: 'Kagura master', uzume: 'Uzume', tajikarao: 'Tajikarao', fue: 'Flute player', taikoK: 'Drummer', couple: 'Young woman', vieille: 'Old lady' },
    tampons: { barque: ['Manai Falls', 'Row right under Manai Falls'], somen: ['Flowing noodles', 'Catch noodles in the bamboo'], kagura: ['Night kagura', 'Watch the kagura at night, at the shrine'], meoto: ['The wedded cedars', 'Walk three times around the wedded cedars'], ishi: ['The gods’ cave', 'Place a stone in the gods’ cave'] },
    'panneau-cascade': ['“Manai Falls 真名井の滝”', 'It drops seventeen meters into the gorge: one of the hundred most beautiful waterfalls in Japan.', 'Legend says that when the god Ame-no-Murakumo came down from heaven, there was no water here. He brought a little water from the sky… and Onokoro Pond was born.'],
    'panneau-gorge': ['“Takachiho Gorge 高千穂峡”', '120,000 years ago, lava from Mount Aso flowed all the way here. As it cooled, it cracked into six-sided columns (柱状節理).', 'The Gokase River carved it into a narrow canyon, eighty to a hundred meters high.'],
    'panneau-etang': ['“Onokoro Pond おのころ池”', 'It pours over the cliff: that’s Manai Falls.', 'You can see carp in it… and even a sturgeon!'],
    'panneau-barques': ['“Boat rental 貸しボート”', 'Thirty minutes. Three people per boat.', 'Do not go under the waterfall… unless you like getting wet!'],
    'panneau-kihachi': ['“Kihachi’s strength stone 鬼八の力石”', 'Two hundred tons. The demon Kihachi lifted it to show off his strength.'],
    'panneau-yaritobi': ['“The spear jump 槍飛”', 'The narrowest point of the gorge. The demon Kihachi is said to have escaped here, leaping from one rim to the other with his spear.'],
    'panneau-yasu': ['“Amano Yasukawara 天安河原”', 'In this great cave, the eight million gods gathered to work out how to bring Amaterasu out of hers.', 'Visitors stack stones here as they make a wish.'],
    'panneau-yohai': ['“Prayer place of the heavenly cave 天岩戸遥拝所”', 'Facing you, across the Iwato River, is the cave where Amaterasu shut herself away.', 'People greet it from here: no one is allowed to go there.'],
    'panneau-meoto': ['“The wedded cedars 夫婦杉”', 'Two cedars grown from a single root. Walk around them three times with the person you love, and you will stay together forever.'],
    'panneau-tajikarao': ['“Tajikarao 手力雄命”', 'The god of strength, who tore away the stone door of Amaterasu’s cave.'],
    batelier: ['Hello! A boat, to see Manai Falls up close?', 'Thirty minutes on the emerald water, at the foot of the cliffs. Want to try?'],
    batelierEncore: ['Another boat ride? With pleasure!'],
    batelierNon: ['No problem. The boat will wait for you here!'],
    batelierNuit: ['The rental is closed for tonight. The boats are sleeping, like the river…', 'Come back tomorrow morning!'],
    ramerOrdi: ['Go forward (W or ↑) to row, back to slow down; left and right to turn.', 'Row all the way under the falls… And on sunny days, look closely at the cliffs upstream: they say something glints there.', 'To return the boat, come back to the pontoon.'],
    ramerTel: ['Push the joystick forward to row, to the sides to turn.', 'Row all the way under the falls… And on sunny days, look closely at the cliffs upstream: they say something glints there.', 'To return the boat, come back to the pontoon.'],
    accoster: ['Return the boat?'],
    accosterFin: ['Thank you! So, was the waterfall beautiful?'],
    sousCascade: ['Splash! The boat slides under Manai Falls…', 'The water falls seventeen meters in a thousand silver threads. You’re soaked, but what a sight!'],
    sousCascadeCompagnon: {
      kon: ['“Brrr! My fur… But it’s the most beautiful waterfall I’ve ever seen!”'],
      pon: ['“Pon! A free shower! … My belly is all wet.”'],
      chapu: ['“Chapuuu! Again! Shall we go under it again?”'],
      gao: ['“Gao! A guardian isn’t afraid of water… even cold water.”'],
      fuwa: ['“Fuwa… The water sings like the sea back home.”'],
      saya: ['“Mountain water… It comes down from Aso, from far away. It has traveled a long time.”'],
    },
    miroirTrouve: ['Resting on a flat stone against the cliff, just above the water: an old round bronze mirror!', 'Its back is decorated with a sun. It still shines, as if it had kept a little light…', 'You put it carefully in your bag.'],
    miroirCompagnon: {
      kon: ['“A round mirror… like the one the gods hung in front of Amaterasu’s cave! Let’s bring it to the prayer place, facing the cave.”'],
      pon: ['“Ooh, shiny! Can we sell it? … No? Fine. The shrine’s priest will know what to do with it.”'],
      chapu: ['“I saw it shine from the water! It looks very, very old… Let’s show it at the shrine!”'],
      gao: ['“Gao… A sacred mirror. It wants to go back near the goddess’s cave, I can feel it.”'],
      fuwa: ['“Fuwa! It shines like my pearl… It’s calling the sun.”'],
      saya: ['“The moss kept it for a long time… It belongs to the cave of the sun, on the other side of the Iwato River.”'],
    },
    chiho: ['Welcome to Chiho no Ie! Here we eat nagashi-sōmen: noodles that flow down a bamboo pipe with cold water.', 'You catch them with your chopsticks as they pass. Want to try?'],
    chihoEncore: ['More noodles? Have a seat!'],
    chihoNon: ['As you like! They flow all summer long.'],
    chihoNuit: ['The restaurant is closed, sorry! Come back tomorrow for the noodles.'],
    somenRegle: ['The noodles come down from the top, with the water…', 'When they pass right in front of you: quick, catch them! You need three.'],
    somenAide: (n) => `A (or tap the screen) when the noodles pass in front of you! ${n}/3`,
    somenRate: (n) => `Missed! Wait until they’re right in front of you… ${n}/3`,
    somenPerdu: ['Oh, they all went by! Never mind: it takes a little practice.', 'Talk to me again when you want another go!'],
    somenGagne: ['Well done! Three, caught on the fly! Dip them in the sauce and… mmm, so fresh!', 'In Japan, people slurp their noodles loudly: it means they’re good.'],
    somenCompagnon: {
      kon: ['“Zuzuzu… Excuse me. But it really is delicious.”'],
      pon: ['“More! More! I could eat a hundred!”'],
      chapu: ['“Swimming noodles! Like little white fish!”'],
      gao: ['“Gao! Caught like prey! I’m proud of you.”'],
      fuwa: ['“Fuwa… They slide like the rivers of the sky.”'],
      saya: ['“The bamboo, the cold mountain water… The plants are happy to be useful.”'],
    },
    somenTable: ['Bowls of sauce, chopsticks, green onion and ginger.', 'On the post, the sign: “流しそうめん”, flowing noodles.'],
    the: ['A tea field, in neatly trimmed rows.', 'Here they make kamairi-cha (釜炒り茶): the leaves are roasted in a big iron pan instead of being steamed. It tastes mellow and a little toasty.'],
    jizo: ['A row of jizō statues, guardians of travelers and children.', 'Local people knit them caps and sew them red bibs, so they won’t be cold.'],
    bambous: ['A bamboo grove. When the wind blows, the stalks knock softly together: tok… tok…', 'A bamboo shoot can grow a whole meter in a single day!'],
    puits: ['An old stone well, with its little wooden roof, its pulley and its bucket.', 'Its water stays cold even in midsummer: people used to chill watermelons in it.'],
    fermiere: ['Hello! I’m picking the tea shoots, the most tender ones, at the tips of the rows.', 'We roast them by hand in an iron pan: that’s Takachiho’s kamairi-cha. It smells of hazelnut!'],
    fermiereNuit: ['Too dark to pick now… The leaves are sleeping.', 'Tomorrow morning they’ll be covered in dew.'],
    kaguraJour: ['Hello! Here, every night, we dance the Takachiho kagura: the story of Amaterasu’s cave.', 'The sun goddess had shut herself in a cave, and the world was plunged into darkness…', 'Would you like to stay until tonight to see the show?'],
    kaguraNon: ['All right. The show begins every evening, when night falls.'],
    kaguraSoir: ['Night has fallen. The dancers are getting ready… Come and see me when you want it to start!'],
    kaguraNuit: ['The dancers are ready. Shall we begin?'],
    kaguraChoix: ['Watch the kagura', 'Bring back the morning', 'Nothing'],
    kaguraMatin: ['The show is over for tonight. The sun is rising over the gorge…'],
    kaguraSpectacle: ['The flute rises, the drum booms. On the stage, Uzume dances, her bells in hand…', 'She dances so joyfully that the eight million gods burst out laughing.', 'Curious, Amaterasu opens her cave door a crack… Tajikarao, the god of strength, grabs the stone and tears it away!', 'And light returns to the world.'],
    kaguraFin: ['The dancers bow. During the winter festivals, thirty-three dances like this are performed from evening until morning in the villages of Takachiho.'],
    kaguraCompagnon: {
      kon: ['“What a dance! The gods must have laughed really hard.”'],
      pon: ['“Pon pon! I dance like Uzume too! … Don’t laugh!”'],
      chapu: ['“The bells! Shan shan shan! I want to dance too!”'],
      gao: ['“Gao! Tajikarao is strong like a guardian. I like him.”'],
      fuwa: ['“Fuwa… The light always comes back, even after the darkest night.”'],
      saya: ['“A very old story… The trees here have heard it a thousand times, and they never tire of it.”'],
    },
    meoto: ['The wedded cedars (夫婦杉): two tall cedars grown from one root.', 'They say that if you walk around them three times with someone you love, you’ll stay together forever.', 'Walk around them three times with your companion?'],
    meotoFin: ['One, two, three times around! The two cedars have stood side by side for eight hundred years.'],
    meotoCompagnon: {
      kon: ['“You and me, companions forever! … That was a promise, wasn’t it?”'],
      pon: ['“Pon! I’m dizzy… but it’s for a good cause!”'],
      chapu: ['“One more time! Going round is like swimming in circles!”'],
      gao: ['“Gao! I will watch over you forever. I swear it.”'],
      fuwa: ['“Fuwa… We fly together, now and always.”'],
      saya: ['“Two trees, one root… Like the two of us, now.”'],
    },
    tas: ['You set a stone, very gently, on a little pile.', 'Here, in the gods’ cave (天安河原), visitors stack stones as they make a wish.', 'This is where the eight million gods met to find a way to bring Amaterasu out of her cave.'],
    tasEncore: ['One more stone, one more wish. The little pile holds!'],
    tasCompagnon: {
      kon: ['“I made a wish too… but it’s a fox secret.”'],
      pon: ['“I wished for a huge feast! … What? It’s a serious wish.”'],
      chapu: ['“I wished to swim in every river in Japan!”'],
      gao: ['“Gao… I wished that you’d never be in danger.”'],
      fuwa: ['“Fuwa… I wished to see the sea again.”'],
      saya: ['“River stones… They’ve been listening to wishes for thousands of years.”'],
    },
    yohai: ['The prayer place facing the cave (天岩戸遥拝所).', 'Across the Iwato River, in the cliff, a crack closed by a boulder: the cave where Amaterasu, the sun goddess, shut herself away.', 'No one may go there: people greet it from here. By the little torii stand the sacred tree, a sakaki, and the offering table.'],
    yohaiNuit: ['At night the cliff is pitch black. You can barely make out the cave across the river…', 'The sakaki, the sacred tree, shivers in the wind.'],
    yohaiApres: ['The mirror shines on the sakaki, in front of the cave. The stone door is ajar.', 'It looks as if a little light still spills out…'],
    yohaiNuitMiroir: ['It’s too dark: the mirror wouldn’t reflect any light.', 'You should hang it on the sakaki while the sun is shining.'],
    accrocher: ['You hang the mirror on a branch of the sakaki, in front of Amaterasu’s cave.', 'Just as the gods did, a very, very long time ago…'],
    eclipse: ['Suddenly the sky grows dark… The sun disappears, like the day Amaterasu shut herself in her cave!'],
    coqs: ['In the shrine, the roosters all start crowing together: “Kokekokkō!”'],
    danse: {
      kon: ['“My turn to dance, like Uzume! Watch closely!”'],
      pon: ['“Pon! Pon! My belly dance will make all the gods laugh!”'],
      chapu: ['“Chapu! Hop, hop, I’m dancing! Come, sun, come!”'],
      gao: ['“Gao! The guardian’s dance! Come out of your cave, goddess!”'],
      fuwa: ['“Fuwa, fuwa! I dance in the air for you, sun!”'],
      saya: ['“Saya… Dancing like leaves in the wind… Come back, light…”'],
    },
    lumiere: ['A rumble… The stone door of the cave slides open!', 'Golden light bursts out and floods the valley. The sun is back!'],
    kobanLueur: ['On the offering table, something is shining…'],
    miroirMerci: {
      kon: ['“You replayed the oldest story in Japan… The gods thank you, I’m sure of it.”'],
      pon: ['“Pon! I made the sun laugh! … Well, the two of us did.”'],
      chapu: ['“The sun is back! The river is shining again!”'],
      gao: ['“Gao… The light is back. Mission accomplished, traveler.”'],
      fuwa: ['“Fuwa… My pearl is shining brighter than ever.”'],
      saya: ['“Every leaf is turning toward the light… Thank you.”'],
    },
    legende: ['A koban, an old gold coin.', 'This is the myth of the heavenly cave (天岩戸): to bring Amaterasu out, the gods hung a mirror and jewels on a sacred tree, made the roosters crow, and Uzume danced.', 'That mirror is said to be one of the three sacred treasures of the emperor of Japan.'],
    videaste: ['Hi! I’m @random_japan_place. I’m filming Manai Falls for my video.', 'Want to see it?'],
    videasteNon: ['No problem! Enjoy your walk in the gorge!'],
    videasteApres: ['Thanks for watching! Follow me to see more places in Japan!'],
    haiden: ['You ring the bell, bow twice, clap twice, and bow once more.', 'Amanoiwato Shrine honors Amaterasu, the sun goddess, ancestor of the emperors of Japan.'],
    haidenNuit: ['In the night, the lanterns softly light the prayer hall. All is calm.'],
    chozu: ['The purification basin. A bronze dragon spouts clear water.', 'Before praying, you rinse your hands and mouth with the bamboo ladle.'],
    shinboku: ['A huge cedar wrapped in its sacred rope: the shrine’s divine tree.', 'It is over six hundred years old. Its bark is soft and warm.'],
    statue: ['The statue of Tajikarao, the god of strength.', 'He tore away the stone door of Amaterasu’s cave and threw it so far… that it is said to have landed in Togakushi, hundreds of kilometers away!'],
    kihachi: ['Kihachi’s strength stone (鬼八の力石): a two-hundred-ton boulder.', 'Kihachi was a demon who terrorized the area. He lifted this stone like a pebble, to show off his strength.', 'The hero Mikeiri-no-mikoto finally defeated him. A sacred rope now surrounds the stone.'],
    vueCascade: ['The waterfall lookout.', 'Manai Falls drops into the emerald gorge, between the basalt columns.', 'These columns are lava from Mount Aso: as it cooled, it split into regular prisms, like tightly packed pencils.'],
    vueCascadeNuit: ['At night you hear the waterfall without seeing it. A few lanterns are reflected in the black water.'],
    yaritobi: ['The “spear jump” (槍飛).', 'This is the narrowest point of the gorge: only a few meters. They say the demon Kihachi, on the run, vaulted from one rim to the other on his spear.'],
    koi: ['Carp swim in Onokoro Pond. There’s even a sturgeon, with its long snout!', 'This pond is what spills over the cliff: Manai Falls.'],
    koiNuit: ['You can just make out the carp sleeping at the bottom of the pond.'],
    escalierBas: ['The boat pontoon, at the very bottom of the gorge. The basalt walls rise straight up to the sky.', 'The boat renter waits by his hut.'],
    famille: ['We’re having sōmen as a family! My son misses every single one, ha ha!', 'Chiho no Ie has been sending noodles down its bamboo for more than fifty years.'],
    familleNuit: ['We’re staying a little longer. At night you can hear the waterfall from here.'],
    petit: ['I caught one! … No, it got away.', 'It’s too hard, they’re too fast!'],
    petitNuit: ['I want more noodles…'],
    boutique: ['Welcome! We have little mirrors, lucky magatama, and Takachiho sake!', 'Have you seen the night kagura? It’s at the shrine, to the north, past the forest.'],
    boutiqueNuit: ['The shop is closing! … But go and see the kagura at the shrine: it starts at nightfall.'],
    guide: ['Hello! I’m a volunteer guide for the gorge.', 'These basalt cliffs are up to a hundred meters high. Lava from Mount Aso flowed all the way here, and the Gokase River slowly carved through it.', 'See the big stone with the rope? That’s the demon Kihachi’s stone.'],
    guideNuit: ['At night the gorge belongs to the kajika frogs. Listen: they sound like birds singing!'],
    randonneur: ['I’m doing the gorge trail: a kilometer along the edge, under the trees.', 'In autumn the maples turn bright red. It’s the most beautiful season!'],
    randonneurNuit: ['It’s dark… I’m heading back to the inn. Watch your step!'],
    photographe: ['I came all the way from Australia to photograph Manai Falls. It’s even more beautiful in real life!', 'The best moment is when the sun reaches into the gorge: the water turns emerald green.'],
    photographeNuit: ['At night I photograph the stars above the gorge. Look up there!'],
    touriste: ['It’s my first time in Takachiho! Apparently you can row a boat right up to the falls.', 'The pontoon is at the bottom of the big staircase, on the other side of the bridge.'],
    touristeNuit: ['They say the night kagura is magical. I’m going to see it!'],
    eleve: ['Do you know why the pond is called “Onokoro”? In the legends, it’s the name of the first island the gods created!', 'And the carp are all fat because people feed them.'],
    eleveNuit: ['Mom told me to be home before dark… Oops.'],
    grandpere: ['I’ve come here every day for fifty years. I never get tired of the waterfall.', 'When I was little, on sunny days, I used to see something glinting down below, under the cliff, upstream of the falls.', 'Nobody ever found out what it was… Maybe you could see it from a boat.'],
    grandpereNuit: ['Listen to the waterfall… It sings louder at night.'],
    pretre: ['Welcome to Amanoiwato Shrine. We honor Amaterasu here, the sun goddess.', 'Long ago, angry with her brother Susanoo, she shut herself in a cave, and the world went dark.', 'To bring her out, the gods hung a mirror and jewels on a sacred tree in front of the cave. The roosters crowed, Uzume danced…', 'They say that one day, one of those mirrors was swept away by the river. No one has ever found it.'],
    pretreNuit: ['At night, Amaterasu’s cave sleeps. The kagura is danced on the stage, to the west of the shrine.'],
    miko: ['Hello! Here are magatama, comma-shaped jewels: they bring good luck.', 'With the mirror and the sword, they are the three sacred treasures of Japan.'],
    mikoNuit: ['The charm office is closed. Good night!'],
    couple: ['We just walked three times around the wedded cedars, my fiancé and I!', 'He went to buy good-luck charms. Apparently it works every time…'],
    coupleNuit: ['We’re staying to see the kagura. It’s our first trip together!'],
    vieille: ['I stack a stone here every year, for my grandchildren.', 'You try too: set a stone on the little pile by the path, and make a wish.'],
    vieilleNuit: ['It’s dark in the cave… But the stones keep our wishes, even at night.'],
    uzume: ['I dance Uzume, the goddess who made the gods laugh!', 'Tonight I dance to bring back the sun… just like long, long ago.'],
    tajikarao: ['I am Tajikarao, the god of strength! Hoo!', 'When Amaterasu opened the door a crack, I ripped it away with my bare hands and threw it far away!'],
    fue: ['The kagura flute sings like the wind in the cedars.'],
    taikoK: ['The drum keeps the rhythm of the dance. Don, don, ka-ka!', 'During the winter festivals, we play all night long, until morning.'],
    coq: ['A shrine rooster struts about, its comb bright red, its tail plumed.', 'These are the “long-crowing birds” of the myth: their crowing helped bring Amaterasu out of her cave.'],
    poule: ['A hen pecks at the gravel. At the shrine, the roosters and hens roam free.'],
    libellule: ['A red dragonfly (akatombo) is resting. In Japan, they herald autumn.'],
  },
  ja: {
    noms: { batelier: 'ボートやさん', chiho: '千穂の家の　おばさん', famille: 'お母さん', petit: '男の子', boutique: 'おみやげやさん', videaste: '@random_japan_place', guide: 'ボランティアガイドさん', fermiere: '茶つみの　おばさん', randonneur: 'ハイカーさん', photographe: 'カメラマンさん', touriste: '観光客', eleve: '小学生', grandpere: 'おじいさん', pretre: '神主さん', miko: '巫女さん', kagura: '神楽の　師匠', uzume: 'ウズメ', tajikarao: 'タヂカラオ', fue: '笛の　人', taikoK: '太鼓の　人', couple: 'わかい　女の人', vieille: 'おばあさん' },
    tampons: { barque: ['真名井の滝', '真名井の滝の　下まで　ボートを　こぐ'], somen: ['流しそうめん', '竹の　そうめんを　つかまえる'], kagura: ['夜神楽', '夜、神社で　神楽を　見る'], meoto: ['夫婦杉', '夫婦杉の　まわりを　三回　まわる'], ishi: ['天安河原', '天安河原に　石を　つむ'] },
    'panneau-cascade': ['「真名井の滝」', '高さ　17メートルから　峡谷に　落ちる　滝。「日本の滝百選」の　ひとつです。', '天村雲命（あめのむらくものみこと）が　天から　おりた　とき、ここには　水が　なかったので、天の　水を　すこし　うつした……それが　おのころ池の　はじまりと　いわれます。'],
    'panneau-gorge': ['「高千穂峡」', '12万年前、阿蘇山の　溶岩が　ここまで　ながれて　きました。ひえる　ときに　六角形の　柱に　われました（柱状節理）。', '五ヶ瀬川が　それを　けずって、高さ　80〜100メートルの　せまい　谷に　なりました。'],
    'panneau-etang': ['「おのころ池」', 'この　池の　水が　がけから　落ちて、真名井の滝に　なります。', '鯉や……チョウザメも　いますよ！'],
    'panneau-barques': ['「貸しボート」', '30分。一そうに　三人まで。', '滝の　下には　入らないで……ぬれるのが　すきな　人は　べつ！'],
    'panneau-kihachi': ['「鬼八の力石」', '重さ　200トン。鬼八という　鬼が、力を　見せる　ために　もちあげたと　いわれます。'],
    'panneau-yaritobi': ['「槍飛」', '峡谷で　いちばん　せまい　ところ。鬼八が　槍を　つかって、こちらの　岸から　あちらの　岸へ　とびうつって　にげたと　いわれます。'],
    'panneau-yasu': ['「天安河原」', 'この　大きな　洞窟に、八百万の　神さまが　あつまって、天照大御神を　岩戸から　出す　方法を　話しあいました。', 'おとずれた　人は、ねがいごとを　しながら　石を　つみます。'],
    'panneau-yohai': ['「天岩戸遥拝所」', '岩戸川の　むこう岸に、天照大御神が　かくれた　岩戸が　あります。', '近くへは　行けません。ここから　おまいり　します。'],
    'panneau-meoto': ['「夫婦杉」', '一つの　根から　生えた　二本の　杉。すきな　人と　三回　まわると、ずっと　いっしょに　いられると　いわれます。'],
    'panneau-tajikarao': ['「手力雄命（たぢからおのみこと）」', '天岩戸の　岩の　とびらを　ひきあけた、力の　神さま。'],
    batelier: ['こんにちは！　ボートで　真名井の滝を　近くで　見て　みる？', 'がけの　下、エメラルド色の　水の　上を　30分。どう？'],
    batelierEncore: ['もう　いちど　ボート？　よろこんで！'],
    batelierNon: ['いいよ。ボートは　ここで　まって　いるからね！'],
    batelierNuit: ['今夜は　もう　おしまい。ボートも　川も　ねむって　いるよ……', 'あしたの　朝、また　おいで！'],
    ramerOrdi: ['前（W か ↑）で　こぐ、うしろで　ゆっくり。左と　右で　まがる。', '滝の　下まで　行って　ごらん……　晴れた　日は、上流の　がけを　よく　見て。何かが　光るって　いう　うわさだよ。', 'ボートを　かえす　ときは、さん橋に　もどってね。'],
    ramerTel: ['ジョイスティックを　前に　たおすと　こぐ、よこで　まがる。', '滝の　下まで　行って　ごらん……　晴れた　日は、上流の　がけを　よく　見て。何かが　光るって　いう　うわさだよ。', 'ボートを　かえす　ときは、さん橋に　もどってね。'],
    accoster: ['ボートを　かえす？'],
    accosterFin: ['ありがとう！　滝、きれいだった？'],
    sousCascade: ['ザブーン！　ボートが　真名井の滝の　下を　とおる……', '17メートルの　高さから、千本の　銀の　糸の　ように　水が　落ちる。びしょぬれ、でも　すごい　ながめ！'],
    sousCascadeCompagnon: {
      kon: ['「ぶるる！　毛が……でも、こんなに　きれいな　滝は　はじめてです！」'],
      pon: ['「ポン！　ただの　シャワーだ！　……おなかが　びしょびしょ。」'],
      chapu: ['「チャプー！　もう　いっかい！　また　下を　とおろう？」'],
      gao: ['「ガオ！　まもりがみは　水なんか　こわくない……つめたくても。」'],
      fuwa: ['「ふわ……水が、ふるさとの　海みたいに　うたって　いる。」'],
      saya: ['「山の　水……阿蘇から、とおくから　くだって　きた。ながい　旅を　して　きたんだね。」'],
    },
    miroirTrouve: ['がけの　下、水の　すぐ　上の　平らな　石に、ふるい　まるい　青銅の　かがみが！', 'うらには　お日さまの　もよう。まだ　光って　いる……光を　すこし　しまって　いる　みたい。', 'だいじに　リュックに　しまった。'],
    miroirCompagnon: {
      kon: ['「まるい　かがみ……神さまたちが　天岩戸の　前に　かけた　かがみの　ようです！　岩戸の　前の　遥拝所へ　もって　いきましょう。」'],
      pon: ['「わあ、ぴかぴか！　売れる？　……だめ？　じゃあ、神社の　神主さんに　聞いて　みよう。」'],
      chapu: ['「水の　上から　光るのが　見えたよ！　すごく　ふるそう……神社に　もって　いこう！」'],
      gao: ['「ガオ……神聖な　かがみだ。女神の　岩戸の　そばに　かえりたがって　いる。」'],
      fuwa: ['「ふわ！　ぼくの　真珠みたいに　光ってる……お日さまを　よんで　いるよ。」'],
      saya: ['「コケが　ながい　あいだ　まもって　いた……岩戸川の　むこうの、お日さまの　洞窟の　ものだよ。」'],
    },
    chiho: ['千穂の家へ　ようこそ！　ここでは　流しそうめん。竹の　中を、つめたい　水と　いっしょに　そうめんが　ながれて　くるの。', 'とおる　ときに　おはしで　つかまえるのよ。やって　みる？'],
    chihoEncore: ['もっと　そうめん？　すわって！'],
    chihoNon: ['いいのよ！　夏の　あいだ　ずっと　ながれて　いるから。'],
    chihoNuit: ['ごめんね、もう　しまって　いるの！　そうめんは　また　あした。'],
    somenRegle: ['上から　水と　いっしょに　そうめんが　ながれて　くる……', '目の　前を　とおる　とき、すばやく　つかまえて！　三つで　せいこう。'],
    somenAide: (n) => `そうめんが　目の　前に　来たら　A（または　画面を　タッチ）！　${n}/3`,
    somenRate: (n) => `はずれ！　ちょうど　目の　前に　来るまで　まって……　${n}/3`,
    somenPerdu: ['あら、ぜんぶ　ながれて　いっちゃった！　だいじょうぶ、れんしゅうが　いるのよ。', 'また　やりたく　なったら　声を　かけてね！'],
    somenGagne: ['すごい！　三つも　つかまえた！　つゆに　つけて……ん〜、つめたくて　おいしい！', '日本では　そうめんを　ズズッと　音を　たてて　すするの。おいしいって　いう　しるし。'],
    somenCompagnon: {
      kon: ['「ズズズ……しつれい。でも、ほんとうに　おいしいです。」'],
      pon: ['「もっと！　もっと！　百ぱい　たべられる！」'],
      chapu: ['「およぐ　そうめん！　白い　小さな　魚みたい！」'],
      gao: ['「ガオ！　えものの　ように　つかまえた！　ほこらしいぞ。」'],
      fuwa: ['「ふわ……空の　川みたいに　すべって　いく。」'],
      saya: ['「竹と、山の　つめたい　水……植物たちも　やくに　たてて　うれしそう。」'],
    },
    somenTable: ['つゆの　おわんと、おはし、ねぎ、しょうが。', 'はしらに　「流しそうめん」の　かんばん。'],
    the: ['きれいに　かりこまれた　茶畑。', 'ここでは　釜炒り茶（かまいりちゃ）を　つくる。葉っぱを　むすのでは　なく、大きな　鉄の　かまで　いるんだ。やさしくて、こうばしい　味。'],
    jizo: ['ならんだ　お地蔵さま。旅人と　子どもを　まもって　くれる。', '村の　人が　毛糸の　ぼうしを　あんだり、赤い　よだれかけを　ぬったり　して　いる。さむく　ない　ように。'],
    bambous: ['竹やぶ。風が　ふくと、竹が　そっと　ぶつかる。コン……コン……', 'たけのこは　一日で　1メートルも　のびる　ことが　あるんだって！'],
    puits: ['古い　石の　井戸。木の　小さな　屋根と、かっしゃと、つるべ。', '夏でも　水が　つめたい。むかしは　スイカを　ひやして　いたよ。'],
    fermiere: ['こんにちは！　いちばん　やわらかい　茶の　新芽を　つんで　いるの。', 'ここでは　鉄の　かまで、手で　いるのよ。高千穂の　釜炒り茶。ナッツの　ような　いい　かおり！'],
    fermiereNuit: ['くらくて　もう　つめないわ……葉っぱも　ねむって　いる。', 'あしたの　朝は、つゆで　いっぱいよ。'],
    kaguraJour: ['こんにちは！　ここでは　毎晩、高千穂の　夜神楽を　まいます。天岩戸の　お話です。', 'お日さまの　女神が　岩戸に　かくれて、世界が　まっくらに　なって　しまった……', '今夜まで　のこって、神楽を　見て　いきますか？'],
    kaguraNon: ['わかりました。神楽は　毎晩、日が　くれたら　はじまりますよ。'],
    kaguraSoir: ['夜に　なりました。まい手たちが　じゅんびを　して　います……はじめたく　なったら、声を　かけて　ください！'],
    kaguraNuit: ['まい手の　じゅんびが　できました。はじめましょうか？'],
    kaguraChoix: ['神楽を　見る', '朝に　もどす', 'なにも　しない'],
    kaguraMatin: ['今夜の　神楽は　おしまい。峡谷に　朝日が　のぼります……'],
    kaguraSpectacle: ['笛が　なり、太鼓が　ひびく。舞台の　上で、すずを　もった　ウズメが　まう……', 'あまりに　たのしそうに　まうので、八百万の　神さまたちが　どっと　わらった。', 'ふしぎに　思った　天照大御神が　岩戸を　すこし　あけると……力の　神、タヂカラオが　岩を　つかんで　ひきあけた！', 'そして　世界に　光が　もどった。'],
    kaguraFin: ['まい手たちが　おじぎを　する。冬の　お祭りでは、高千穂の　村々で　夜から　朝まで、三十三番の　神楽が　まわれます。'],
    kaguraCompagnon: {
      kon: ['「すばらしい　まいでした！　神さまたちも　大わらい　したでしょうね。」'],
      pon: ['「ポンポン！　ぼくも　ウズメみたいに　おどれるよ！　……わらわないで！」'],
      chapu: ['「すず！　シャンシャンシャン！　わたしも　おどりたい！」'],
      gao: ['「ガオ！　タヂカラオは　まもりがみの　ように　強い。すきだな。」'],
      fuwa: ['「ふわ……どんなに　くらい　夜の　あとでも、光は　かならず　もどって　くるんだね。」'],
      saya: ['「とても　ふるい　お話……ここの　木は　千回も　聞いて　いるのに、まだ　あきないんだって。」'],
    },
    meoto: ['夫婦杉：一つの　根から　生えた、二本の　大きな　杉。', 'すきな　人と　三回　まわると、ずっと　いっしょに　いられると　いわれます。', 'なかまと　三回　まわって　みる？'],
    meotoFin: ['一回、二回、三回！　二本の　杉は　800年も　ならんで　立って　いる。'],
    meotoCompagnon: {
      kon: ['「あなたと　わたし、ずっと　なかまです！　……やくそくですよ？」'],
      pon: ['「ポン！　目が　まわる……でも　いいことの　ため！」'],
      chapu: ['「もう　いっかい！　まわるのって、ぐるぐる　およぐ　みたい！」'],
      gao: ['「ガオ！　ずっと　きみを　まもる。ちかうよ。」'],
      fuwa: ['「ふわ……いつまでも　いっしょに　とぼうね。」'],
      saya: ['「二本の　木、一つの　根……いまの　ぼくたちみたい。」'],
    },
    tas: ['小さな　石の　山に、そっと　石を　つんだ。', 'ここ　天安河原では、ねがいごとを　しながら　石を　つみます。', '八百万の　神さまが、天照大御神を　岩戸から　出す　方法を　話しあった　場所です。'],
    tasEncore: ['もう　ひとつ　石を、もう　ひとつ　ねがいを。小さな　山は　くずれない！'],
    tasCompagnon: {
      kon: ['「わたしも　ねがいました……キツネの　ひみつです。」'],
      pon: ['「ごちそう　いっぱいって　ねがった！　……なに？　まじめな　ねがいだよ。」'],
      chapu: ['「日本じゅうの　川で　およげますように！」'],
      gao: ['「ガオ……きみが　あぶない　目に　あいませんように。」'],
      fuwa: ['「ふわ……また　海が　見られますように。」'],
      saya: ['「川の　石……何千年も　ねがいを　聞いて　きたんだよ。」'],
    },
    yohai: ['天岩戸遥拝所（ようはいじょ）。', '岩戸川の　むこう、がけの　中に、岩で　ふさがれた　すきま。お日さまの　女神、天照大御神が　かくれた　岩戸です。', '近くへは　行けないので、ここから　おまいり　します。小さな　鳥居の　そばに、神聖な　木の　さかきと、おそなえの　台。'],
    yohaiNuit: ['夜の　がけは　まっくら。川の　むこうの　岩戸も　ほとんど　見えない……', '神聖な　さかきが　風に　ふるえて　いる。'],
    yohaiApres: ['さかきに　かけた　かがみが、岩戸の　まえで　光って　いる。岩の　とびらは　すこし　あいた　まま。', 'まだ　すこし　光が　もれて　いる　みたい……'],
    yohaiNuitMiroir: ['くらすぎる……かがみが　光を　はねかえせない。', 'お日さまが　出て　いる　ときに、さかきに　かけないと。'],
    accrocher: ['天岩戸の　まえの　さかきの　えだに、かがみを　かけた。', 'むかし　むかし、神さまたちが　した　ように……'],
    eclipse: ['とつぜん　空が　くらく　なった……天照大御神が　岩戸に　かくれた　日の　ように、お日さまが　きえた！'],
    coqs: ['神社の　ニワトリたちが、いっせいに　ないた。「コケコッコー！」'],
    danse: {
      kon: ['「こんどは　わたしが　ウズメの　ように　まいます！　よく　見て！」'],
      pon: ['「ポン！　ポン！　ぼくの　はらつづみで、神さまみんな　大わらい！」'],
      chapu: ['「チャプ！　ぴょん　ぴょん　おどるよ！　来て、お日さま！」'],
      gao: ['「ガオ！　まもりがみの　まいだ！　女神よ、岩戸から　出て　こい！」'],
      fuwa: ['「ふわ　ふわ！　お日さまの　ために　空で　おどるよ！」'],
      saya: ['「サヤ……風の　中の　葉っぱの　ように　まう……光よ、もどって……」'],
    },
    lumiere: ['ゴゴゴ……岩戸の　岩の　とびらが　ひらいた！', '金色の　光が　あふれて、谷いっぱいに　ひろがる。お日さまが　もどった！'],
    kobanLueur: ['おそなえの　台の　上で、何かが　光って　いる……'],
    miroirMerci: {
      kon: ['「日本で　いちばん　ふるい　お話を、もう　いちど　おこしましたね……神さまたちも　きっと　よろこんで　います。」'],
      pon: ['「ポン！　お日さまを　わらわせた！　……ふたりでね。」'],
      chapu: ['「お日さまが　もどった！　川が　また　きらきら！」'],
      gao: ['「ガオ……光が　もどった。任務　完了だ、旅人よ。」'],
      fuwa: ['「ふわ……ぼくの　真珠が、いままでで　いちばん　光ってる。」'],
      saya: ['「ぜんぶの　葉っぱが　光の　ほうを　むいて　いる……ありがとう。」'],
    },
    legende: ['小判。むかしの　金貨だ。', '「天岩戸」の　神話。天照大御神を　出す　ため、神さまたちは　さかきに　かがみと　まがたまを　かけ、ニワトリを　なかせ、ウズメが　まった。', 'その　かがみは、天皇の　三種の神器の　ひとつと　いわれて　いる。'],
    videaste: ['やあ！　@random_japan_place です。ビデオの　ために　真名井の滝を　とって　いるんだ。', '見て　みる？'],
    videasteNon: ['だいじょうぶ！　峡谷の　さんぽを　たのしんでね！'],
    videasteApres: ['見て　くれて　ありがとう！　フォロー　して、日本の　いろんな　場所を　見てね！'],
    haiden: ['すずを　ならして、二回　おじぎ、二回　はくしゅ、もう　一回　おじぎ。', '天岩戸神社は、天皇の　祖先と　される　お日さまの　女神、天照大御神を　まつって　います。'],
    haidenNuit: ['夜、ちょうちんが　拝殿を　やさしく　てらして　いる。とても　しずか。'],
    chozu: ['手水舎（ちょうずや）。青銅の　竜が　きれいな　水を　はいて　いる。', 'おまいりの　前に、竹の　ひしゃくで　手と　口を　きよめます。'],
    shinboku: ['しめなわを　まいた、大きな　杉。神社の　ご神木だ。', '600年　いじょう　生きて　いる。木の　はだが　やわらかくて　あたたかい。'],
    statue: ['力の　神さま、タヂカラオの　像。', '天岩戸の　岩の　とびらを　ひきあけて、とおくへ　投げた……何百キロも　はなれた　戸隠（とがくし）に　落ちたと　いわれて　いるよ！'],
    kihachi: ['鬼八の力石：重さ　200トンの　岩。', '鬼八は、このあたりを　あらした　鬼。力を　見せる　ため、この　岩を　小石の　ように　もちあげた。', 'さいごは　英雄の　三毛入野命（みけいりのみこと）に　たおされた。いまは　しめなわが　まいて　ある。'],
    vueCascade: ['滝の　展望所。', '真名井の滝が、柱状節理の　あいだを　エメラルド色の　峡谷へ　落ちて　いく。', 'この　柱は　阿蘇山の　溶岩。ひえる　ときに、えんぴつを　たばねた　ような　柱に　われたんだ。'],
    vueCascadeNuit: ['夜は　滝の　音だけが　聞こえる。黒い　水に　ちょうちんが　うつって　いる。'],
    yaritobi: ['「槍飛（やりとび）」。', '峡谷で　いちばん　せまい　ところ。おわれた　鬼八が、槍を　ついて　こちらから　あちらへ　とびうつったと　いわれます。'],
    koi: ['おのころ池に　鯉が　およいで　いる。はなの　長い　チョウザメも　いる！', 'この　池の　水が　がけから　落ちて、真名井の滝に　なる。'],
    koiNuit: ['池の　そこで　鯉が　ねむって　いるのが　かすかに　見える。'],
    escalierBas: ['峡谷の　いちばん　下、ボートの　さん橋。柱状節理の　かべが　空まで　まっすぐ　のびて　いる。', 'ボートやさんが　小屋の　そばで　まって　いる。'],
    famille: ['家族で　そうめん！　むすこは　ぜんぶ　とりのがして　いるの、あはは！', '千穂の家は　50年　いじょうも　竹で　そうめんを　ながして　いるのよ。'],
    familleNuit: ['もう　すこし　いるわ。夜は　ここから　滝の　音が　聞こえるの。'],
    petit: ['つかまえた！　……あ、にげた。', 'むずかしい！　はやすぎるよ！'],
    petitNuit: ['もっと　そうめん　たべたい……'],
    boutique: ['いらっしゃい！　小さな　かがみ、おまもりの　まがたま、高千穂の　お酒も　ありますよ！', '夜神楽は　見た？　北の、森の　むこうの　神社で　やって　いるの。'],
    boutiqueNuit: ['もう　店じまい！　……でも　神社の　神楽を　見に　いって。日が　くれたら　はじまるわ。'],
    guide: ['こんにちは！　峡谷の　ボランティアガイドです。', 'この　柱状節理の　がけは、高さ　100メートルにも　なります。阿蘇山の　溶岩が　ここまで　ながれて　きて、五ヶ瀬川が　すこしずつ　けずったんです。', 'しめなわの　ついた　大きな　岩が　見える？　鬼八の　石ですよ。'],
    guideNuit: ['夜の　峡谷は　カジカガエルの　もの。聞いて：鳥が　うたって　いる　みたいでしょう！'],
    randonneur: ['峡谷の　遊歩道を　歩いて　いるんだ。木の　下、がけの　ふちを　1キロ。', '秋に　なると　モミジが　まっかに　なる。いちばん　きれいな　季節だよ！'],
    randonneurNuit: ['もう　夜だ……宿に　かえるよ。足もとに　気を　つけて！'],
    photographe: ['真名井の滝を　とりに、オーストラリアから　来たの。ほんものは　もっと　きれい！', 'いちばん　いいのは、お日さまが　峡谷に　さしこむ　とき。水が　エメラルド色に　なるの。'],
    photographeNuit: ['夜は　峡谷の　上の　星を　とるの。上を　見て！'],
    touriste: ['高千穂は　はじめて！　ボートで　滝の　近くまで　行けるんだって。', 'さん橋は、橋の　むこうの　大きな　階段の　下よ。'],
    touristeNuit: ['夜神楽は　まほうみたいだって。見に　いくわ！'],
    eleve: ['池が　どうして　「おのころ」って　いうか　知ってる？　神話で、神さまが　さいしょに　つくった　島の　名前なんだ！', 'それに、鯉が　みんな　太いのは、みんなが　えさを　あげるからだよ。'],
    eleveNuit: ['くらく　なる　前に　かえりなさいって、ママが……　あっ。'],
    grandpere: ['50年　毎日　ここに　来て　いるよ。滝は　見あきないねえ。', '小さい　ころ、晴れた　日には、滝の　上流の　がけの　下で、何かが　光るのが　見えたんだ。', 'なんだったのか、だれも　知らない……ボートからなら　見えるかもね。'],
    grandpereNuit: ['滝の　音を　聞いて　ごらん……夜の　ほうが　大きく　うたうんだ。'],
    pretre: ['天岩戸神社へ　ようこそ。お日さまの　女神、天照大御神を　おまつり　して　います。', 'むかし、弟の　スサノオに　おこって、岩戸に　かくれて　しまい、世界は　まっくらに　なりました。', '神さまたちは　岩戸の　前の　さかきに　かがみと　まがたまを　かけ、ニワトリが　なき、ウズメが　まいました……', 'ある日、その　かがみの　ひとつが　川に　ながされて、だれも　見つけて　いないと　いう　話も　あるのですよ。'],
    pretreNuit: ['夜は、天岩戸も　ねむって　います。神楽は　神社の　西の　舞台で　まわれますよ。'],
    miko: ['こんにちは！　こちらは　まがたま。まがった　形の　玉で、えんぎが　いいんですよ。', 'かがみと　つるぎと　あわせて、日本の　三種の神器です。'],
    mikoNuit: ['授与所は　しまりました。おやすみなさい！'],
    couple: ['婚約者と、夫婦杉を　三回　まわった　ところなの！', 'いま　おまもりを　買いに　いって　いるわ。ぜったい　ききめが　あるんだって……'],
    coupleNuit: ['神楽を　見て　いくの。ふたりで　はじめての　旅行なのよ！'],
    vieille: ['まいとし　ここに　石を　つむのよ。まごたちの　ために。', 'あなたも　やって　ごらん。道の　そばの　小さな　石の　山に　石を　のせて、ねがいごとを　するの。'],
    vieilleNuit: ['洞窟の　中は　くらいね……でも　石は　夜も　ねがいを　まもって　いるのよ。'],
    uzume: ['わたしは　ウズメ。神さまたちを　わらわせた　女神を　まって　います！', '今夜も、お日さまを　よびもどす　ために　まうの……むかし　むかしの　ように。'],
    tajikarao: ['われこそは　力の　神、タヂカラオ！　ホー！', '天照大御神が　とびらを　すこし　あけた　とき、この　手で　ひきあけて、とおくへ　投げたのだ！'],
    fue: ['神楽の　笛は、杉の　森を　ふく　風の　ように　うたいます。'],
    taikoK: ['太鼓が　まいの　リズムを　きざみます。ドン、ドン、カッカ！', '冬の　お祭りでは、朝まで　ひと晩じゅう　たたくんですよ。'],
    coq: ['神社の　オンドリが　歩いて　いる。まっかな　とさか、りっぱな　しっぽ。', '神話の　「常世の長鳴鳥（とこよの　ながなきどり）」。その　なき声が、天照大御神を　岩戸から　出す　手助けを　したんだ。'],
    poule: ['メンドリが　じゃりを　つついて　いる。神社では　ニワトリが　はなしがいに　されて　いる。'],
    libellule: ['赤とんぼが　ひとやすみ。日本では　秋の　しらせだよ。'],
  },
};
