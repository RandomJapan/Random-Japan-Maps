// ================================================================
//  Ce que les lieux de la balade partagent : où l'on peut marcher (le sol naturel, les planchers, les
//  escaliers), ce qui arrête (le cadre du lieu, les cercles et les murs, l'eau profonde), et quelques outils.
//  Repère des lieux : x vers l'est, z vers le sud, y vers le haut, en mètres.
// ================================================================

export const lisse = (b0, b1, v) => { const t = Math.min(1, Math.max(0, (v - b0) / (b1 - b0))); return t * t * (3 - 2 * t); };
export const hasard = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/**
 * Un bruit doux de 0 à 1 (deux octaves de bruit lisse, une bosse toutes les « taille » mètres, contrasté pour
 * aller à peu près de 0 à 1) : des taches aux bords ronds, pas des carrés.
 */
export function bruitDoux(x, z, taille = 1) {
  const octave = (u, v) => {
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const a = fu * fu * (3 - 2 * fu), b = fv * fv * (3 - 2 * fv);
    return (hasard(i, j) * (1 - a) + hasard(i + 1, j) * a) * (1 - b) + (hasard(i, j + 1) * (1 - a) + hasard(i + 1, j + 1) * a) * b;
  };
  const n = octave(x / taille, z / taille) * 0.7 + octave(x / taille * 2.3 + 17.1, z / taille * 2.3 + 5.3) * 0.3;
  return Math.min(1, Math.max(0, 0.5 + (n - 0.5) * 2.2));
}

// ---- les lignes et les contours, demandés des centaines de milliers de fois pendant qu'un lieu se construit (son relief, son sol, ses arbres) : dans chaque carré
// de 8 m, on ne regarde que les morceaux qui peuvent y être les plus proches (2026-12-23 : un tiers du temps d'entrée à Udo). La même réponse, au nombre près :
// d'un point à l'autre du carré, une distance ne change pas de plus que ce qui les sépare.
const CARRE = 8, RAYON = CARRE * Math.SQRT1_2 + 1e-6, LIGNES = new WeakMap();
const TOUS = (n) => Array.from({ length: n }, (_, k) => k);
/** Ce qu'on garde d'une ligne : ses morceaux [i, j] (fermee : le dernier point rejoint le premier), les carrés déjà vus, et pour surLaLigne la longueur parcourue. */
function ligneDe(points, fermee) {
  let L = LIGNES.get(points);
  if (L && L.fermee === fermee && L.n === points.length) return L;
  const n = points.length, M = fermee ? points.map((_, i) => [i ? i - 1 : n - 1, i]) : TOUS(n - 1).map((k) => [k, k + 1]), cumul = [];
  let s = 0;
  if (!fermee) for (const [i, j] of M) { cumul.push(s); s += Math.hypot(points[j][0] - points[i][0], points[j][1] - points[i][1]); }
  LIGNES.set(points, L = { fermee, n, M, cumul, tous: TOUS(M.length), carres: new Map(), bandes: new Map() });
  return L;
}
/** Les morceaux de la ligne à regarder depuis x, z (tous, la première fois qu'on vient dans un carré : beaucoup, au loin, ne servent qu'une fois). */
function prochesDe(points, L, x, z) {
  const i = Math.floor(x / CARRE), j = Math.floor(z / CARRE), cle = i * 65536 + j, V = L.carres.get(cle);
  if (V) return V;
  if (V === undefined) { L.carres.set(cle, null); return L.tous; }
  const cx = (i + 0.5) * CARRE, cz = (j + 0.5) * CARRE;
  let m = Infinity;
  const D = L.M.map(([a, b]) => {
    const [x0, z0] = points[a], dx = points[b][0] - x0, dz = points[b][1] - z0, f = Math.min(1, Math.max(0, ((cx - x0) * dx + (cz - z0) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(cx - x0 - f * dx, cz - z0 - f * dz);
    if (d < m) m = d;
    return d;
  });
  const W = L.tous.filter((k) => D[k] <= m + 2 * RAYON);
  L.carres.set(cle, W);
  return W;
}
/** x, z est-il dans le contour pts ([[x, z]…]) ? */
export function dansPoly(pts, x, z) {
  const L = ligneDe(pts, true), b = Math.floor(z / CARRE);
  let V = L.bandes.get(b), dedans = false;
  // (seuls comptent les morceaux qui passent par cette hauteur)
  if (!V) L.bandes.set(b, V = L.tous.filter((k) => { const [i, j] = L.M[k], za = pts[i][1], zb = pts[j][1]; return Math.min(za, zb) <= (b + 1) * CARRE && Math.max(za, zb) >= b * CARRE; }));
  for (const k of V) {
    const [xi, zi] = pts[k], [xj, zj] = pts[L.M[k][0]];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) dedans = !dedans;
  }
  return dedans;
}
/** La distance de x, z au bord du contour pts. */
export function auBordPoly(pts, x, z) {
  const L = ligneDe(pts, true);
  let d = Infinity;
  for (const k of prochesDe(pts, L, x, z)) {
    const [x0, z0] = pts[L.M[k][0]], [x1, z1] = pts[k], dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
    const f = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l2));
    d = Math.min(d, Math.hypot(x - x0 - f * dx, z - z0 - f * dz));
  }
  return d;
}

/**
 * Le point le plus proche d'une ligne brisée [[x, z, h?], …] : sa distance d, sa hauteur h (si les points en
 * ont) et s, la longueur de ligne parcourue depuis le premier point jusqu'à lui.
 */
export function surLaLigne(points, x, z) {
  if (points.length < 6) return surLaLigneCourte(points, x, z);
  const L = ligneDe(points, false);
  let d = Infinity, h = 0, s = 0;
  for (const k of prochesDe(points, L, x, z)) {
    const [x0, z0, h0 = 0] = points[k], [x1, z1, h1 = 0] = points[k + 1];
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    const f = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / (l * l || 1)));
    const e = Math.hypot(x - x0 - f * dx, z - z0 - f * dz);
    if (e < d) { d = e; h = h0 + (h1 - h0) * f; s = L.cumul[k] + f * l; }
  }
  return { d, h, s };
}

/** Le même calcul sans rien garder : une ligne de quelques points, souvent écrite sur place à chaque appel. */
function surLaLigneCourte(points, x, z) {
  let d = Infinity, h = 0, s = 0, cumul = 0;
  for (let k = 0; k < points.length - 1; k++) {
    const [x0, z0, h0 = 0] = points[k], [x1, z1, h1 = 0] = points[k + 1];
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    const f = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / (l * l || 1)));
    const e = Math.hypot(x - x0 - f * dx, z - z0 - f * dz);
    if (e < d) { d = e; h = h0 + (h1 - h0) * f; s = cumul + f * l; }
    cumul += l;
  }
  return { d, h, s };
}

/** La plus haute marche qu'on monte (ou descend) d'un pas, en mètres. */
export const PAS = 0.6;
/** Sous un plancher plus bas que cela au-dessus de la tête, on ne passe pas. */
const TETE = 2.6;

/**
 * Le monde d'un lieu. terrain(x, z) : la hauteur du sol naturel ; cadre : [x0, x1, z0, z1], ou (x, z) → vrai
 * si l'on peut y être ; profond : sous
 * cette hauteur de sol, l'eau arrête (ou null) ; pente : sur le sol naturel, on ne monte pas une pente plus
 * raide (les parois d'un cratère ; null : pas de limite ; on peut toujours descendre). On y ajoute :
 * - des surfaces [x0, x1, z0, z1] à la hauteur h (planchers, ponts…), ou en pente (escaliers : rampe
 *   { axe: 'x' | 'z', h0, h1 }, de h0 au bord x0 / z0 à h1 au bord x1 / z1 ; marches { u0, giron, contre, n, h0 }
 *   en plus : chaque marche à plat, à sa hauteur, le nez de la première en u0 le long de l'axe (pour qui marche, hauteur(…, lisse) :
 *   la ligne qui passe par le milieu des marches ; la rampe commence une demi-marche avant u0) ; ou chemin : le long d'une ligne
 *   brisée [[x, z, h], …], un escalier en biais ; ou anneau : entre les rayons r0 et r1 d'un centre, un gradin
 *   rond) ; plein : un bloc du sol à h (un pavillon fermé : ni dessus,
 *   ni dessous) ; passage : un pont assez haut pour passer dessous ; sol : ce qu'on entend en y marchant
 *   (bruitage-calcul.js : 'pierre'… ; par défaut, du bois) ;
 * - des cercles [x, z, rayon] et des murs (segments) [x0, z0, x1, z1, demi-épaisseur], qui arrêtent entre
 *   les hauteurs bas et haut (par défaut : à toute hauteur) ;
 * - pour la caméra : des blocs [x0, x1, z0, z1, bas, haut] où elle n'entre pas (un pavillon fermé, une
 *   boutique : vue de dedans, une forme fermée n'est que l'envers de son trait), et des toits (des blocs
 *   aussi) : sous un toit, elle se rapproche et passe sous le plafond (abri).
 */
export function creerMonde({ terrain, cadre, profond = -0.6, pente = null }) {
  const surfaces = [], cercles = [], murs = [], blocs = [], toits = [];
  const dansAnneau = ([cx, cz, r0, r1], x, z) => { const d = Math.hypot(x - cx, z - cz); return d >= r0 && d <= r1; };
  const dedans = (s, x, z) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && (!s.ligne || dansLaLigne(s, x, z))
    && (!s.anneau || dansAnneau(s.anneau, x, z));
  // (un chemin aux bouts droits, s.droits : une dalle ; pas au-delà de son premier ni de son dernier point. Aux bouts ronds,
  // une dalle de pierre se prolongeait d'une demi-largeur dans le vide, et l'on y marchait en l'air : Takachiho, 2026-10-26,
  // jusqu'à 50 cm au-dessus des marches du sanctuaire, 18 cm au-dessus du chemin aux bouts de la dalle du canal)
  const dansLaLigne = (s, x, z) => {
    if (surLaLigne(s.ligne, x, z).d > s.demi) return false;
    if (!s.droits) return true;
    const L = s.ligne, [ax, az] = L[0], [bx, bz] = L[1], [cx, cz] = L[L.length - 2], [dx, dz] = L[L.length - 1];
    return (x - ax) * (bx - ax) + (z - az) * (bz - az) >= 0 && (x - dx) * (dx - cx) + (z - dz) * (dz - cz) <= 0;
  };
  const hauteurDe = (s, x, z, lisse) => {
    if (s.ligne) return surLaLigne(s.ligne, x, z).h;
    if (!s.rampe) return s.h;
    const { axe, h0, h1 } = s.rampe;
    // (un escalier, o.marches : les pieds sur chaque marche, à plat. Sur une pente qui passait par le milieu des marches, ils
    // flottaient au-dessus d'une moitié de marche et entraient dans l'autre : 2026-11-11, Tsubosaka-dera. Avant le nez de la
    // première, le sol d'en bas.)
    // (lisse : pour qui marche, la ligne qui passe par le milieu de chaque marche, de la moitié d'une marche avant la première à
    // la dernière : une marche d'un coup, en marchant vite, c'étaient de petits sauts, 2026-11-12 ; lisse.dx, lisse.dz : la
    // prendre un peu plus loin devant, là où l'on sera quand les pieds l'auront rejointe)
    if (s.marches) {
      const M = s.marches, u = axe === 'x' ? x : z;
      if (lisse) return M.h0 + M.contre * Math.min(M.n, Math.max(0, (u + ((axe === 'x' ? lisse.dx : lisse.dz) || 0) - M.u0) / M.giron + 0.5));
      if (u < M.u0) return M.h0;
      return M.h0 + M.contre * Math.min(M.n, Math.floor((u - M.u0) / M.giron) + 1);
    }
    const f = axe === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0);
    return h0 + (h1 - h0) * Math.min(1, Math.max(0, f));
  };

  /**
   * Où se tient quelqu'un en x, z qui arrive de la hauteur y : la plus haute surface qu'il atteint d'un pas
   * (jamais le dessus d'un bloc plein : posé dedans, un passant y montait, sur le toit d'une boutique), et
   * laquelle (null : le sol naturel ; à 2 cm près, la surface : un escalier posé à fleur du sol). Un plancher
   * d'étage (etage : un grenier, où l'on monte par une échelle) ne compte que pour qui vient de quelque part (y
   * fini) : sans y, on cherche le sol, pas l'étage (un passant, un départ).
   */
  function poserPied(x, z, y, lisse) {
    const sol = terrain(x, z);
    let choix = sol <= y + PAS ? sol : -Infinity, bas = sol, surface = null;
    for (const s of surfaces) {
      if (s.plein || (s.etage && y === Infinity) || !dedans(s, x, z)) continue;
      const h = hauteurDe(s, x, z, lisse);
      // (à 2 cm près, une surface l'emporte sur le sol naturel : là où le sol passait à peine au-dessus d'un escalier,
      // c'est lui qu'on suivait, et sa pente arrêtait le voyageur ; 2026-10-24, le haut de l'escalier du sanctuaire de
      // Gokayama)
      if (h <= y + PAS && h >= (surface ? choix : choix - 0.02)) { choix = h; surface = s; }
      if (h < bas) bas = h;
    }
    return choix > -Infinity ? { h: choix, surface } : { h: bas, surface: null };
  }
  /** La hauteur où se tient quelqu'un en x, z qui arrive de la hauteur y (poserPied) ; lisse : qui marche (un escalier : hauteurDe). */
  const hauteur = (x, z, y = Infinity, lisse) => poserPied(x, z, y, lisse).h;

  /** Le point x, z le plus proche sur le segment, et la distance. */
  function versMur(m, x, z) {
    const x0 = m[0], z0 = m[1], dx = m[2] - x0, dz = m[3] - z0, l = dx * dx + dz * dz || 1;
    const f = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l));
    return Math.hypot(x - (x0 + f * dx), z - (z0 + f * dz));
  }

  /** Le point x, z est-il à moins de r du mur m ? (versMur(m, x, z) < r, sans la racine quand le mur est loin : presque toujours) */
  function presDuMur(m, x, z, r) {
    const x0 = m[0], z0 = m[1], dx = m[2] - x0, dz = m[3] - z0, l = dx * dx + dz * dz || 1;
    const f = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l)), ex = x - (x0 + f * dx), ez = z - (z0 + f * dz);
    return !(ex * ex + ez * ez > r * r * 1.0001) && Math.hypot(ex, ez) < r;
  }

  /** Le pas de (x0, z0) à (x1, z1) passe-t-il de part en part la ligne du mur m (strictement d'un côté à l'autre) ? */
  function traverse(m, x0, z0, x1, z1) {
    const ax = m[0], az = m[1], bx = m[2], bz = m[3], ux = bx - ax, uz = bz - az, vx = x1 - x0, vz = z1 - z0;
    const c0 = ux * (z0 - az) - uz * (x0 - ax), c1 = ux * (z1 - az) - uz * (x1 - ax);
    if (c0 * c1 >= 0) return false;
    const d0 = vx * (az - z0) - vz * (ax - x0), d1 = vx * (bz - z0) - vz * (bx - x0);
    return d0 * d1 < 0;
  }

  /**
   * Peut-on être en x, z en venant de la hauteur y ? (le cadre, les cercles et les murs à cette hauteur, le
   * dessous des planchers, l'eau profonde, et pas plus d'une marche à monter ou descendre).
   * autres : des cercles de plus [x, z, rayon] (les passants) ; depuis : [x, z], d'où l'on vient (un pas) : un mur
   * mince ne se traverse pas d'un pas plus long que son épaisseur (en courant, 11 cm par image à 60 images par
   * seconde, 33 cm à 20 : on passait au travers des murs de 10 cm d'un tronc d'offrandes ou du socle d'une statue, et
   * l'on restait enfermé dedans ; 2026-10-30, les Trente Bouddhas), ni un petit cercle.
   * (Chaque marcheur la demande à chaque image, pour des centaines de cercles et de murs : on lit leurs nombres un par un, sans rien créer. Écrite « const [cx, cz, r] of cercles »,
   * elle jetait la moitié de ce que le navigateur devait ramasser ; 2026-12-28, outils/balade/jetables.py)
   */
  function libre(x, z, y, autres = [], depuis = null) {
    if (typeof cadre === 'function' ? !cadre(x, z) : x < cadre[0] || x > cadre[1] || z < cadre[2] || z > cadre[3]) return false;
    // (à cette hauteur ? sans hauteurs : à toutes)
    const auNiveau = (bas, haut) => (bas === undefined || y >= bas) && (haut === undefined || y <= haut);
    for (let k = 0; k < cercles.length; k++) {
      const c = cercles[k], cx = c[0], cz = c[1], r = c[2];
      if (!auNiveau(c[3], c[4])) continue;
      if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return false;
      // (un cercle plus petit qu'un pas : le pas qui passe dedans, venu de dehors)
      if (depuis && r < 0.2 && (depuis[0] - cx) ** 2 + (depuis[1] - cz) ** 2 >= r * r && versMur([depuis[0], depuis[1], x, z], cx, cz) < r) return false;
    }
    for (let k = 0; k < autres.length; k++) { const c = autres[k]; if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2]) return false; }
    for (let k = 0; k < murs.length; k++) {
      const m = murs[k];
      if (auNiveau(m[5], m[6]) && (presDuMur(m, x, z, m[4]) || (depuis && traverse(m, depuis[0], depuis[1], x, z)))) return false;
    }
    const { h, surface } = poserPied(x, z, y);
    for (const s of surfaces) {
      if (s.rampe || s.ligne || s.passage || !dedans(s, x, z) || s.h <= y + PAS) continue;
      // un bloc plein (un pavillon fermé), ou un plancher trop bas pour passer dessous
      if (s.plein || s.h - y < TETE) return false;
    }
    if (profond !== null && !surface && h < profond) return false;
    if (pente !== null && h > y + 0.005 && !surface && raideur(x, z) > pente) return false;
    return Math.abs(h - y) < PAS;
  }

  /**
   * Est-on enfermé en x, z, à la hauteur y, dans un recoin ? Dans aucune des seize directions on ne peut s'éloigner de 1,5 m sans
   * passer un mur ni sortir du cadre. (Entre les quatre murs du socle d'une statue, on est « libre », loin de chacun d'eux, mais
   * on n'en sort plus : 2026-10-30, les Trente Bouddhas. Pas plus loin : une petite pièce, un grenier, ne sont pas des enclos.)
   */
  function enferme(x, z, y) {
    const dedansCadre = (qx, qz) => (typeof cadre === 'function' ? cadre(qx, qz) : qx >= cadre[0] && qx <= cadre[1] && qz >= cadre[2] && qz <= cadre[3]);
    for (let k = 0; k < 16; k++) {
      const dx = Math.sin((k / 16) * 2 * Math.PI), dz = Math.cos((k / 16) * 2 * Math.PI);
      let px = x, pz = z, sort = true;
      for (let d = 0.1; d < 1.55 && sort; d += 0.1) {
        const qx = x + dx * d, qz = z + dz * d;
        if (!dedansCadre(qx, qz) || murs.some((m) => y >= (m[5] ?? -Infinity) && y <= (m[6] ?? Infinity) && traverse(m, px, pz, qx, qz))) sort = false;
        px = qx; pz = qz;
      }
      if (sort) return false;
    }
    return true;
  }

  /** La pente du sol naturel en x, z (la hauteur gagnée par mètre, dans le sens où il monte le plus). */
  function raideur(x, z) {
    const e = 0.3;
    return Math.hypot(terrain(x + e, z) - terrain(x - e, z), terrain(x, z + e) - terrain(x, z - e)) / (2 * e);
  }

  /**
   * Ce qu'on entend en marchant sur la surface où l'on se tient en x, z, à la hauteur y : la plus haute sous ses pieds (à 20 cm près), au-dessus du sol naturel h, sa matière ('bois' si elle n'en dit
   * rien) ; null : aucune, on est sur le sol naturel. (Les pieds suivent le sol avec un peu de retard : en descendant une pente en courant, ils sont plus de 12 cm au-dessus de lui ; sans surface
   * autour, cela répondait 'bois', et la dune sonnait comme un plancher : 2026-11-03, Tottori. Une marche d'escalier, de même, passe sous eux.)
   */
  function solSous(x, z, y, h = -Infinity) {
    let sol = null, haut = h - 0.02;
    for (const s of surfaces) {
      if (s.plein || !dedans(s, x, z)) continue;
      const q = hauteurDe(s, x, z);
      if (q <= y + 0.2 && q >= haut) { haut = q; sol = s.sol || 'bois'; }
    }
    return sol;
  }

  /** Le dessous du plus bas toit au-dessus de la hauteur y, en x, z (Infinity : à ciel ouvert). */
  function abri(x, z, y) {
    let bas = Infinity;
    for (const [x0, x1, z0, z1, b] of toits) if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && b > y && b < bas) bas = b;
    return bas;
  }

  /** Où le rayon o + t·d entre dans le bloc grossi de m (Infinity : il ne le touche pas, ou part de dedans). */
  function entree(o, d, bloc, m) {
    let t0 = 0, t1 = Infinity;
    // (x, puis y, puis z ; bloc : [x0, x1, z0, z1, bas, haut])
    for (let k = 0; k < 3; k++) {
      const p = k === 0 ? o.x : k === 1 ? o.y : o.z, v = k === 0 ? d.x : k === 1 ? d.y : d.z, i = k === 0 ? 0 : k === 1 ? 4 : 2, a = bloc[i] - m, b = bloc[i + 1] + m;
      if (p < a || p > b) {
        if (Math.abs(v) < 1e-9) return Infinity;
      } else if (Math.abs(v) < 1e-9) continue;
      const ta = (a - p) / v, tb = (b - p) / v;
      t0 = Math.max(t0, Math.min(ta, tb));
      t1 = Math.min(t1, Math.max(ta, tb));
    }
    return t0 > 0 && t0 <= t1 ? t0 : Infinity;
  }

  /**
   * Jusqu'où la caméra peut reculer depuis o (la tête du joueur) dans la direction d (unitaire) sans entrer
   * dans un bloc (à 30 cm près ; à 2 cm près si le joueur est collé contre) ; au plus loin.
   */
  function visee(o, d, loin) {
    let t = loin;
    for (const b of blocs) {
      const e = entree(o, d, b, 0.3);
      t = Math.min(t, e < Infinity || !dedans3(o, b, 0.3) ? e : entree(o, d, b, 0.02));
    }
    return t;
  }
  const dedans3 = (o, [x0, x1, z0, z1, bas, haut], m) => o.x >= x0 - m && o.x <= x1 + m && o.y >= bas - m && o.y <= haut + m && o.z >= z0 - m && o.z <= z1 + m;

  return {
    terrain, cadre, surfaces, cercles, murs, blocs, toits, hauteur, libre, enferme, abri, visee, raideur, solSous,
    /** Où se tient quelqu'un en x, z qui arrive de la hauteur y : { h, surface } (poserPied ; surface.marches : dans un escalier). */
    pied: (x, z, y = Infinity) => poserPied(x, z, y),
    surface(x0, x1, z0, z1, h, o = {}) { surfaces.push({ x0, x1, z0, z1, h, ...o }); },
    rampe(x0, x1, z0, z1, axe, h0, h1, o = {}) { surfaces.push({ x0, x1, z0, z1, h: Math.max(h0, h1), rampe: { axe, h0, h1 }, ...o }); },
    /**
     * Un chemin en pente le long de la ligne brisée points [[x, z, h], …], de demi-largeur demi (un escalier en biais) ;
     * o.droits : ses bouts sont droits (une dalle), sinon ronds.
     */
    chemin(points, demi, o = {}) {
      const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
      surfaces.push({ x0: Math.min(...xs) - demi, x1: Math.max(...xs) + demi, z0: Math.min(...zs) - demi, z1: Math.max(...zs) + demi, h: Math.max(...points.map((p) => p[2])), ligne: points, demi, ...o });
    },
    /** Un gradin rond : à la hauteur h, entre les rayons r0 et r1 autour de cx, cz. */
    anneau(cx, cz, r0, r1, h, o = {}) { surfaces.push({ x0: cx - r1, x1: cx + r1, z0: cz - r1, z1: cz + r1, h, anneau: [cx, cz, r0, r1], ...o }); },
    cercle(x, z, r, bas, haut) { cercles.push([x, z, r, bas, haut]); },
    mur(x0, z0, x1, z1, r = 0.15, bas, haut) { murs.push([x0, z0, x1, z1, r, bas, haut]); },
    bloc(x0, x1, z0, z1, bas, haut) { blocs.push([x0, x1, z0, z1, bas, haut]); },
    toit(x0, x1, z0, z1, bas, haut) { toits.push([x0, x1, z0, z1, bas, haut]); blocs.push([x0, x1, z0, z1, bas, haut]); },
    /** Les bords d'un plancher rectangulaire (des garde-corps), sauf les ouvertures [x ou z, largeur] de chaque côté. */
    gardeCorps(x0, x1, z0, z1, h, ouvertures = {}) {
      const cote = (a0, a1, fixe, axe, trous = []) => {
        let debut = a0;
        const coupures = [...trous].sort((p, q) => p[0] - q[0]);
        for (const [c, l] of [...coupures, [a1 + 1, 0]]) {
          const fin = Math.min(a1, c - l / 2);
          if (fin > debut) axe === 'x' ? murs.push([debut, fixe, fin, fixe, 0.12, h - 0.3, h + 2]) : murs.push([fixe, debut, fixe, fin, 0.12, h - 0.3, h + 2]);
          debut = c + l / 2;
        }
      };
      cote(x0, x1, z0, 'x', ouvertures.nord);
      cote(x0, x1, z1, 'x', ouvertures.sud);
      cote(z0, z1, x0, 'z', ouvertures.ouest);
      cote(z0, z1, x1, 'z', ouvertures.est);
    },
  };
}

/**
 * Un banc : { de: [x, z], a: [x, z] (la ligne où l'on peut s'asseoir, d'un bout à l'autre), y (le dessus de l'assise),
 * cap (vers où l'on regarde, assis), vue (la caméra, assis : de combien elle tourne autour, en radians ; 0,35 par
 * défaut) }. Le point de cette ligne le plus proche de x, z, et f, où il est (0 : de, 1 : a).
 */
export function pointDuBanc(b, x, z) {
  const [x0, z0] = b.de, dx = b.a[0] - x0, dz = b.a[1] - z0, l2 = dx * dx + dz * dz;
  const f = l2 > 1e-4 ? Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l2)) : 0;
  return { x: x0 + f * dx, z: z0 + f * dz, f };
}

/** Les bancs d'un lieu → leurs interactions : on s'y assoit où l'on est, sur toute leur longueur (jeu.asseoirSurBanc). */
export function interactionsBancs(bancs) {
  return bancs.map((b, i) => ({
    id: `banc-${i}`, verbe: 'asseoir', rayon: 1.5, haut: 1.2, y: b.etage ? b.y - 0.5 : undefined,
    pres: (x, z) => pointDuBanc(b, x, z),
    action: (jeu) => jeu.asseoirSurBanc(b),
  }));
}

/**
 * Un passant qui va d'un point à l'autre de sa ronde (et s'y arrête un moment), ou reste sur place ; il
 * s'arrête et se tourne vers le joueur quand on lui parle. assis : le dessus du banc où il est assis (il n'en
 * bouge pas, sa racine ASSIS × sa taille plus bas : 2026-10-28, la grand-mère et l'enfant du bain de pieds de Beppu,
 * petits, s'enfonçaient dans leur banc de 5 et 11 cm). retour : la conversation finie, il se retourne vers ce qu'il faisait (2026-11-19, Sumi, le
 * peintre d'Inkami, vers sa toile ; les autres restent tournés vers là où était le joueur). Renvoie l'état à faire avancer chaque image.
 */
export function creerPassant({ x, z, cap = 0, ronde = null, vitesse = 1.1, attente = [2, 6], assis = null, tenue = null, fixe = false, retour = false }) {
  return { x, z, y: assis ?? 0, cap, ronde, vitesse, attente, etape: 0, sens: 1, pause: 1 + Math.random() * 2, v: 0, parle: false, assis, hanche: ASSIS * (tenue?.taille || 1), fixe, cap0: retour ? cap : null };
}
/** Assis, la racine d'un personnage est à cette hauteur sous le dessus du siège (personnages.js : asseoir). */
export const ASSIS = 0.38;

/** Fait avancer un passant de dt secondes dans le monde ; joueur : { x, z } (pour lui faire face). */
export function avancerPassant(p, dt, monde, joueur, autres) {
  if (p.assis != null) { p.y = p.assis - p.hanche; return; }
  let voulu = 0;
  if (p.parle) {
    // (fixe : il ne se tourne pas vers le joueur, le pêcheur de Motonosumi, sa ligne dans l'eau, 2026-10-29)
    if (!p.fixe) p.cap = tourner(p.cap, Math.atan2(joueur.x - p.x, joueur.z - p.z), dt * 6);
  } else if (p.trajet) {
    // (2026-12-23, le temps vivant : il suit un chemin déjà cherché, chemins.js, vers un abri ou pour revenir ; à la place de sa ronde. bloque : depuis quand on lui barre la route)
    const T = p.trajet, q = T.points[T.i];
    if (!q) T.fini = true;
    else {
      const dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), dernier = T.i === T.points.length - 1;
      // (au plus près de chaque point : coupé de 30 cm, le virage accrochait le coin d'un mur)
      if (d < 0.1) { if (++T.i >= T.points.length) T.fini = true; }
      if (!T.fini) {
        voulu = dernier ? Math.min(T.vitesse, 0.35 + d * 2.2) : T.vitesse;
        const but = Math.atan2(dx, dz), e = Math.abs(Math.atan2(Math.sin(but - p.cap), Math.cos(but - p.cap)));
        p.cap = tourner(p.cap, but, dt * 7);
        // (il se tourne avant de partir : sinon, il ferait un grand tour, à travers ce que son chemin évite)
        if (e > 0.9) voulu = 0;
        const pas = Math.min(d, p.v * dt), nx = p.x + (dx / (d || 1)) * pas, nz = p.z + (dz / (d || 1)) * pas;
        // (les murs, son chemin les a déjà évités, un point tous les 20 cm : revus ici tous les 3 cm, le moindre coin frôlé l'arrêtait pour toujours. Restent les gens, qui bougent)
        if (autres.every(([ax, az, r]) => (nx - ax) ** 2 + (nz - az) ** 2 >= r * r || (nx - ax) ** 2 + (nz - az) ** 2 >= (p.x - ax) ** 2 + (p.z - az) ** 2)) { p.x = nx; p.z = nz; if (pas > 0.3 * T.vitesse * dt || e > 0.9) T.bloque = 0; } else voulu = 0;
        // (arrêté, son pas raccourcit et le dernier, tout petit, passe toujours : c'est sa vitesse qui dit s'il est bloqué)
        T.bloque += dt;
      }
    }
  } else if (p.capVoulu != null) {
    // (arrivé à l'abri, il regarde tomber la pluie ; revenu, il se remet comme il était)
    p.cap = tourner(p.cap, p.capVoulu, dt * 4);
  } else if (p.cap0 != null) {
    if (p.cap !== p.cap0) p.cap = Math.abs(p.cap - p.cap0) < 0.002 ? p.cap0 : tourner(p.cap, p.cap0, dt * 5);
  } else if (p.ronde && p.ronde.length) {
    if (p.pause > 0) p.pause -= dt;
    else {
      // (passe, le 3e élément d'un point : il y passe sans s'y arrêter)
      const [tx, tz, passe] = p.ronde[p.etape];
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.25) {
        p.etape = (p.etape + p.sens + p.ronde.length) % p.ronde.length;
        if (!passe) p.pause = p.attente[0] + Math.random() * (p.attente[1] - p.attente[0]);
      } else {
        voulu = p.vitesse;
        p.cap = tourner(p.cap, Math.atan2(dx, dz), dt * 5);
        const nx = p.x + Math.sin(p.cap) * p.v * dt, nz = p.z + Math.cos(p.cap) * p.v * dt;
        // il attend que le joueur (ou un autre) s'écarte ; au bout de 4 s, il fait demi-tour sur sa ronde (2026-11-02, Yakushima : un marcheur restait pour toujours le nez
        // sur un personnage debout sur sa ligne). Vers le point d'où il vient, pas vers le suivant : en ligne droite, celui-là coupe à travers ce que la ronde contourne (le
        // petit de Himeji, sa nappe). Le temps se compte à sa vitesse, pas au pas refusé : arrêté, ses pas raccourcissent, et le dernier, tout petit, repassait toujours
        if (monde.libre(nx, nz, p.y, autres)) { p.x = nx; p.z = nz; } else voulu = 0;
        if (p.v > p.vitesse / 2) p.gene = 0;
        else if ((p.gene = (p.gene || 0) + dt) > 4) { p.gene = 0; p.sens = -p.sens; p.etape = (p.etape + p.sens + p.ronde.length) % p.ronde.length; }
      }
    }
  }
  p.v += (voulu - p.v) * Math.min(1, dt * 6);
  // (la hauteur du sol, seulement quand il a bougé : la plupart restent à leur place ; une vingtaine de calculs du relief par
  // image de moins, 2026-10-25)
  if (p.x !== p.hx || p.z !== p.hz || p.hy === undefined) { p.hy = monde.hauteur(p.x, p.z, p.y); p.hx = p.x; p.hz = p.z; }
  p.y += (p.hy - p.y) * Math.min(1, dt * 14);
}

export function tourner(a, b, f) {
  const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return a + d * Math.min(1, f);
}
