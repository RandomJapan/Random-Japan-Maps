// ================================================================
//  Les formes des personnages du style doux (la refonte graphique du 2026-12-22, d'après les planches du propriétaire,
//  instructions/Refonte-Japon/Planches/03-Personnages.png) : une grosse tête ronde aux joues douces, des cheveux d'une seule
//  pièce en grosses mèches arrondies, des yeux noirs en ovale, un sourire ouvert, des épaules et des articulations rondes, des
//  moufles, des chaussures bien plantées. Rien de facetté : des profils tournés (profil) et des surfaces d'un bloc (chevelure).
//  Les mesures du squelette ne changent pas (hanches à 0,42 m, épaules à 0,75, cou à 0,82, tête de rayon 0,3) : les chapeaux, les
//  masques, les tenues, les colliers et ce qu'on tient à la main vont toujours.
// ================================================================

export const R = 0.3, CY = 0.25;
/** Là où sont les yeux, sur le visage (de côté, en hauteur depuis le milieu de la tête) : plus bas que ceux d'avant, un visage d'enfant. */
export const YEUX = { x: 0.112, y: -0.07 };
const PI = Math.PI;
const doux01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const hacher = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h ^ (h >>> 13)) >>> 0; };

/** Un point du visage (lx de côté, ly en hauteur depuis son milieu, ecart devant), tourné vers le dehors. */
export const surVisage = (lx, ly, ecart = 0) => {
  const ry = Math.asin(lx / R), rx = -Math.asin(ly / (R * Math.cos(ry))), z = Math.sqrt(R * R - lx * lx - ly * ly) + ecart;
  return { x: lx, y: CY + ly, z, rx, ry };
};

/**
 * Un profil tourné autour de y : points [y, rayon], à la suite le long du profil (de haut en bas ou de bas en haut ; il peut se replier : l'ourlet d'une robe, le
 * bord d'un chapeau). La face est vers le dehors ; dedans : vers le dedans (la doublure d'un chapeau, vue d'en dessous).
 */
export function profil(THREE, points, cotes = 14, dedans = false) {
  let v = 0;
  for (let i = 1; i < points.length; i++) { const [y0, a] = points[i - 1], [y1, b] = points[i]; v += (a * a + a * b + b * b) * (y1 - y0); }
  const p = points.map(([y, r]) => new THREE.Vector2(Math.max(0.0004, r), y));
  if (v < 0 !== dedans) p.reverse();
  return new THREE.LatheGeometry(p, cotes);
}

/** Une boîte aux arêtes rondes (un sac, une poche) : l × h × p, arrondie de r. */
export function coussin(THREE, l, h, p, r, n = 4) {
  const g = new THREE.BoxGeometry(l, h, p, n, n, n).toNonIndexed(), q = g.attributes.position, d = [l / 2 - r, h / 2 - r, p / 2 - r];
  for (let i = 0; i < q.count; i++) {
    const v = [q.getX(i), q.getY(i), q.getZ(i)], c = v.map((x, k) => Math.max(-d[k], Math.min(d[k], x))), e = v.map((x, k) => x - c[k]), L = Math.hypot(...e) || 1;
    q.setXYZ(i, ...c.map((x, k) => x + (e[k] / L) * r));
  }
  return g;
}

/**
 * Une chevelure d'une seule pièce autour de la tête : une coque qui part du sommet et descend jusqu'au bout des mèches. meches :
 * [angle autour de la tête (0 : devant, + : son côté gauche), demi-largeur, bas de la pointe (mètres, depuis le milieu de la tête)] ; entre deux
 * mèches, le bord remonte et un creux les sépare ; haut(angle) : la hauteur où s'arrêtent les cheveux là où il n'y a pas de mèche (au-dessus de
 * l'oreille) ; raie : l'angle vers lequel les mèches de devant se rassemblent en haut ; volume : l'épaisseur ; clair : la couleur des reflets.
 */
export function chevelure(THREE, a, { meches, haut, raie = 0, volume = 0.021, colonnes = 60, rangs = 11, c, clair, reflet = 0.9, creux = 0.016, y0 = CY, taches = true }) {
  if (a.muet) return a;
  const ecart = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  // les mèches vues de l'angle th, au rang t (0 : le sommet, 1 : la pointe) : le bas de la plus longue, et le creux qui la sépare de sa voisine
  const M = meches.map(([c0, l, bas, h = 0.11]) => [c0, l, bas, h, (Math.abs(c0) < 1.3 ? 1 : 0) * ecart(raie - c0) * 0.55]);
  const lire = (th, t) => {
    let e1 = 9, e2 = 9;
    for (const [c0, l, bas, h, vers] of M) {
      const ci = c0 + vers * (1 - t);
      const e = bas + (Math.abs(ecart(th - ci)) / l) ** 1.8 * h;
      if (e < e1) { e2 = e1; e1 = e; } else if (e < e2) e2 = e;
    }
    return [e1, e2];
  };
  const RX = R * 1.045, grille = [];
  for (let k = 0; k <= rangs + 2; k++) {
    const rang = [];
    for (let j = 0; j < colonnes; j++) {
      const th = (j / colonnes) * 2 * PI, bout = Math.min(haut(ecart(th)), lire(th, 1)[0]), fin = Math.acos(Math.max(-0.98, Math.min(0.98, bout / (R + volume))));
      const t = Math.min(1, k / rangs), [e1, e2] = lire(th, t), sillon = (1 - doux01(0, 0.045, e2 - e1)) * doux01(0.3, 0.85, t);
      // (les deux derniers rangs rentrent vers la peau : la mèche a une épaisseur)
      const ph = Math.max(0.0005, fin * t ** 0.92 + (k === rangs + 1 ? 0.035 : 0)), ep = k <= rangs ? volume * (0.75 + 0.45 * doux01(0.1, 0.7, t)) - creux * sillon : k === rangs + 1 ? volume * 0.35 : -0.012;
      const r = R + ep, s = Math.sin(ph);
      rang.push([((RX / R) * r) * s * Math.sin(th), y0 + r * Math.cos(ph), r * s * Math.cos(th)]);
    }
    grille.push(rang);
  }
  const tri = [];
  for (let k = 0; k < rangs + 2; k++) {
    for (let j = 0; j < colonnes; j++) {
      const j1 = (j + 1) % colonnes, A = grille[k][j], B = grille[k + 1][j], C = grille[k + 1][j1], D = grille[k][j1];
      if (k) tri.push(...A, ...B, ...D);
      tri.push(...B, ...C, ...D);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  // un reflet doux en couronne, plus fort du côté de la lumière (devant à droite de l'image), coupé par les mèches
  a.piece(g, c, {
    parSommet: (x, y, z) => {
      const th = Math.atan2(x, z), h = (y - y0) / R, bande = doux01(0.5, 0.68, h) * (1 - doux01(0.8, 0.93, h)), [e1, e2] = lire(th, 0.7);
      const sillon = (1 - doux01(0, 0.03, e2 - e1)) * doux01(0.75, -0.1, h);
      return [c, clair, Math.min(1, bande * reflet * 0.4 * (0.45 + 0.55 * Math.max(0, Math.cos(th + 0.7))) * doux01(0, 0.05, e2 - e1) + 0.14 * doux01(-0.2, 0.9, h)), 1 - 0.3 * sillon];
    },
  });
  if (!taches) return a;
  // les deux taches de lumière, en haut à gauche de l'image
  for (const [th, ph, l, h] of [[-0.62, 0.66, 0.036, 0.019], [-0.36, 0.6, 0.015, 0.011]]) {
    const r = R + volume * 0.98, s = Math.sin(ph);
    a.ovale(1, '#ffcfa0', { x: r * s * Math.sin(th) * 1.045, y: y0 + r * Math.cos(ph), z: r * s * Math.cos(th), sx: l, sy: h, sz: 0.004, rz: 0.5, ordre: 'YXZ', ry: th, rx: -(PI / 2 - ph), trait: false }, 10);
  }
  return a;
}

/** Les coiffures : les mèches de chacune (chevelure) ; la fille du planche 03, le garçon, et celles des passants. */
const FRONT = (h) => (th) => (Math.abs(th) > 1.28 && Math.abs(th) < 1.8 ? 0.0 : h);
export const COIFFURES = {
  fille: { raie: 0.42, haut: FRONT(0.13), meches: [[0.04, 0.5, 0.05, 0.1], [-0.46, 0.44, 0.036], [-0.86, 0.34, -0.022], [-1.13, 0.2, -0.085], [0.8, 0.36, 0.0, 0.13], [1.12, 0.2, -0.085], [1.96, 0.3, -0.19], [2.5, 0.4, -0.235], [-1.96, 0.3, -0.19], [-2.5, 0.4, -0.235], [PI, 0.4, -0.245]] },
  // (les passants : trois coupes d'homme, la coupe d'une femme les cheveux attachés, un carré)
  court1: { raie: -0.5, haut: FRONT(0.12), meches: [[-1.0, 0.26, -0.02], [-0.62, 0.34, 0.06], [0.0, 0.5, 0.075, 0.08], [0.55, 0.42, 0.045], [1.05, 0.28, -0.03], [1.98, 0.32, -0.1], [2.5, 0.34, -0.14], [-1.98, 0.32, -0.1], [-2.5, 0.34, -0.14], [PI, 0.36, -0.15]] },
  court2: { raie: 0.0, haut: FRONT(0.14), meches: [[-1.08, 0.24, -0.04], [-0.72, 0.3, 0.03], [-0.36, 0.26, 0.07], [0.0, 0.26, 0.055], [0.36, 0.26, 0.075], [0.72, 0.3, 0.035], [1.08, 0.24, -0.04], [2.05, 0.3, -0.11], [2.6, 0.32, -0.155], [-2.05, 0.3, -0.11], [-2.6, 0.32, -0.155], [PI, 0.3, -0.165]] },
  attache: { raie: -0.35, haut: FRONT(0.13), meches: [[-0.72, 0.4, 0.035], [-1.1, 0.24, -0.05], [-0.1, 0.36, 0.075], [0.4, 0.5, 0.03, 0.09], [0.9, 0.34, 0.0], [1.14, 0.2, -0.06], [2.1, 0.4, -0.13, 0.07], [2.7, 0.42, -0.165, 0.06], [-2.1, 0.4, -0.13, 0.07], [-2.7, 0.42, -0.165, 0.06], [PI, 0.4, -0.175, 0.06]] },
  garcon: { raie: 0.3, haut: FRONT(0.13), meches: [[-0.95, 0.26, -0.03], [-0.55, 0.3, 0.03], [-0.1, 0.32, 0.055], [0.34, 0.28, 0.06], [0.74, 0.3, 0.01], [1.17, 0.2, -0.08], [-1.2, 0.2, -0.09], [2.02, 0.3, -0.1], [2.5, 0.3, -0.15], [-2.02, 0.3, -0.1], [-2.5, 0.3, -0.15], [PI, 0.34, -0.165]] },
};

/** Une joue : un rond rose fondu dans la peau. */
const pommette = (a, s, { joue, peau }) => {
  const q = surVisage(s * 0.178, -0.135, 0.004);
  return a.ovale(0.05, joue, { ...q, sx: 1.12, sy: 0.74, sz: 0.2, trait: false, parSommet: (x, y) => [joue, peau, doux01(0.35, 1, Math.hypot((x - q.x) / 0.053, (y - q.y) / 0.036)) * 0.75] }, 12);
};

/** La peau de la tête : ronde, un peu plus large que haute, des joues pleines, un menton doux ; les oreilles ; le nez. */
export function visage(THREE, a, { peau, nez, joue, oreilles = true, joues = true, k = 1 }) {
  a.ovale(R, peau, {
    y: CY, deformer: (x, y, z) => {
      const h = y / R, joues = Math.exp(-(((h + 0.36) / 0.3) ** 2)), menton = doux01(0.55, 1, -h);
      return [x * (1.035 + 0.05 * joues * k - 0.08 * menton), y * (h < 0 ? 0.985 : 1), z * (1 + 0.018 * joues)];
    },
  }, 26);
  for (const s of [-1, 1]) {
    if (oreilles) a.ovale(0.066, peau, { x: s * 0.316, y: CY - 0.075, z: 0.008, sx: 0.62, sz: 0.8 }, 12).ovale(0.036, joue, { x: s * 0.346, y: CY - 0.078, z: 0.02, sx: 0.32, sz: 0.72, trait: false }, 8);
    // (les joues du voyageur bougent : expressions.js)
    if (joues) pommette(a, s, { joue, peau });
  }
  return a.ovale(0.013, nez, { ...surVisage(0, -0.108, 0), sx: 1.15, sy: 0.75, sz: 0.55, trait: false }, 8);
}

/** Un œil (dans son repère, posé sur le visage) : un ovale noir bombé et son éclat ; et le même fermé, content : un arc. */
export function oeil(a, s, { noir = '#2a1d20', eclat = '#ffffff', k = 1 } = {}) {
  return a.ovale(0.05 * k, noir, { sx: 0.62, sy: 1.12, sz: 0.2, trait: false }, 14)
    .ovale(0.0105 * k, eclat, { x: -0.008 * k, y: 0.028 * k, z: 0.0086 * k, sy: 1.25, sz: 0.25, trait: false }, 8);
}
export const oeilContent = (THREE, a, { noir = '#2a1d20' } = {}) => a.piece(new THREE.TorusGeometry(0.036, 0.0085, 5, 14, PI), noir, { y: -0.012, z: 0.002, sy: 0.85, sz: 0.5, trait: false });

/** La bouche (dans son repère) : un sourire ouvert, la langue rose ; ou fermée, un simple trait. */
export function bouche(THREE, a, { fonce = '#8c2f38', langue = '#f2918f', l = 0.043, h = 0.046 } = {}) {
  const f = new THREE.Shape();
  f.moveTo(-l, 0.004);
  f.quadraticCurveTo(0, -0.004, l, 0.004);
  f.quadraticCurveTo(l * 0.86, -h, 0, -h);
  f.quadraticCurveTo(-l * 0.86, -h, -l, 0.004);
  const g = new THREE.ShapeGeometry(f, 8), b = 1 / (2 * R);
  // (la forme épouse la rondeur du visage)
  const courbe = (x, y, z) => [x, y, z - (x * x + y * y) * b];
  return a.piece(g, fonce, { deformer: courbe, trait: false })
    .ovale(l * 0.62, langue, { y: -h * 0.8, z: 0.0006, sy: 0.42, sz: 0.012, trait: false, deformer: (x, y, z) => [x, y < -h * 0.4 ? y * 0.5 : y, z] }, 10);
}

/** La main (une moufle et son pouce) et l'avant-bras nu, d'un seul tenant : du haut y0 jusqu'au bout des doigts. s : le côté. */
export function avantBras(THREE, a, s, peau, { y0 = -0.09, manche = null } = {}) {
  const bas = [[-0.362, 0.0005], [-0.357, 0.022], [-0.343, 0.04], [-0.32, 0.051], [-0.297, 0.053], [-0.272, 0.049], [-0.25, 0.0455]];
  const haut = [-0.23, -0.21, -0.19, -0.17, -0.15, -0.13, -0.11].filter((y) => y <= y0 + 0.02).map((y) => [y, 0.0455]);
  a.piece(profil(THREE, [...bas, ...haut, [y0 + 0.02, 0.044]], 12), peau, { sx: 0.96 });
  a.ovale(0.022, peau, { x: -s * 0.03, y: -0.292, z: 0.034, sy: 1.45, rx: 0.35 }, 8);
  if (manche) manche(a);
  return a;
}

/** Une chaussure ronde et bien plantée (la semelle au sol, y = −0,42) ; c : le cuir, semelle, eclat : le reflet du bout ; bride : une babies. */
export function chaussure(THREE, a, { c, semelle, eclat = null, bride = false, bout = null }) {
  a.ovale(0.088, c, { y: -0.364, z: 0.026, sx: 0.87, sz: 1.28, deformer: (x, y, z) => [x * (z > 0 ? 1.07 : 0.94), y * (y > 0 ? 0.74 - 0.2 * doux01(-0.02, 0.09, z) : 0.52), z] }, 16)
    .ovale(0.092, semelle, { y: -0.4, z: 0.026, sx: 0.88, sz: 1.28, deformer: (x, y, z) => [x * (z > 0 ? 1.07 : 0.94), Math.max(-0.02, Math.min(0.012, y * 0.6)), z] }, 14);
  if (bout) a.ovale(0.071, bout, { y: -0.377, z: 0.08, sx: 1.0, sy: 0.54, sz: 0.86 }, 12);
  if (bride) a.piece(new THREE.TorusGeometry(0.062, 0.009, 5, 14, PI), c, { y: -0.362, z: 0.004, sy: 0.72 }).boule(0.011, '#f4d26a', { x: 0, y: -0.317, z: 0.004, trait: false }, 1);
  if (eclat) a.ovale(0.02, eclat, { x: -0.018, y: -0.3245, z: 0.078, sx: 1.3, sy: 0.25, sz: 0.75, rx: 0.46, trait: false }, 8);
  return a;
}

/** La couette de la fille (dans son repère, l'attache en 0) : une grosse mèche dodue dont le bout se relève vers le dehors, et ses deux perles. */
export function couette(THREE, a, s, { c, clair, perle }) {
  const g = new THREE.SphereGeometry(1, 18, 16), P = (t) => [s * (0.012 + 0.105 * t - 0.075 * t * t + 0.07 * t ** 6), -0.02 - 0.27 * t + 0.03 * t ** 6, -0.012 * Math.sin(t * PI)];
  a.piece(g, c, {
    deformer: (x, y, z) => {
      const t = (1 - y) / 2, l = Math.hypot(x, z) || 1, th = Math.atan2(x, z), r = 0.098 * Math.pow(Math.sin(PI * Math.min(1, t ** 0.92)), 0.72) * (1 - 0.12 * t) * (1 - 0.35 * doux01(0.72, 1, t)), [px, py, pz] = P(t);
      const sillon = 1 - 0.1 * (0.5 + 0.5 * Math.cos(th * 3 + 0.5)) ** 3 * doux01(0.2, 0.7, t);
      return [px + (x / l) * r * sillon * (l > 0.001 ? 1 : 0), py, pz + (z / l) * r * 0.92 * sillon * (l > 0.001 ? 1 : 0)];
    },
    parSommet: (x, y, z) => { const th = Math.atan2(x - s * 0.05, z); return [c, clair, 0.7 * doux01(-0.03, -0.08, y) * (1 - doux01(-0.1, -0.17, y)) * Math.max(0, Math.cos(th + 0.6)) ** 2, 1 - 0.22 * (0.5 + 0.5 * Math.cos(th * 3 + 0.5)) ** 4 * doux01(-0.08, -0.2, y)]; },
  });
  for (const [x, y, z] of [[0, 0.012, 0.034], [s * 0.012, -0.006, -0.034]]) {
    a.ovale(0.043, perle, { x, y, z }, 12).ovale(0.012, '#ffd9d2', { x: x - 0.013, y: y + 0.02, z: z + 0.031 * (z > 0 ? 1 : -1), sz: 0.45, sy: 0.8, trait: false }, 6);
  }
  return a;
}

/**
 * Le corps du voyageur, pièce par pièce (creerHeros s'en sert à la place des siennes dans le style doux) : les mêmes habits qu'avant (la fille :
 * le chemisier rose au col marin et son nœud rouge, la jupe plissée bleue, les babies ; le garçon : la veste ouverte sur le tee-shirt, le
 * short, les baskets ; le sac à dos de chacun), en formes rondes.
 */
export function formesVoyageur({ THREE, atelier, P }, fille) {
  const H = fille ? P.cheveuxFille : P.cheveux, HC = fille ? '#b9774c' : '#8d6446', PEAU = P.peau, tour = (a, pts, c, o, n) => a.piece(profil(THREE, pts, n), c, o);
  return {
    jambe(s) {
      const a = atelier();
      tour(a, [[0.01, 0.062], [-0.03, 0.066], [-0.09, 0.066], [-0.13, 0.064], [-0.155, 0.062], [-0.175, 0.061], [-0.195, 0.06], [-0.215, 0.059], [-0.24, 0.058], [-0.27, 0.057], [-0.31, 0.055], [-0.345, 0.054]], PEAU, {}, 12);
      if (!fille) tour(a, [[0.03, 0.06], [0.01, 0.084], [-0.05, 0.09], [-0.112, 0.092], [-0.114, 0.0955], [-0.135, 0.097], [-0.15, 0.095], [-0.152, 0.066]], P.short, { teinte: (x, y) => (y < -0.113 ? P.shortFonce : P.short) }, 16);
      // la chaussette, son bord roulé
      tour(a, fille ? [[-0.232, 0.055], [-0.234, 0.067], [-0.25, 0.069], [-0.262, 0.064], [-0.3, 0.0615], [-0.345, 0.058]] : [[-0.272, 0.054], [-0.274, 0.065], [-0.292, 0.066], [-0.302, 0.061], [-0.345, 0.058]], P.chaussette, { teinte: (x, y) => (y > (fille ? -0.262 : -0.302) ? P.chaussette : '#f1ece4') }, 12);
      return fille ? chaussure(THREE, a, { c: '#d8362e', semelle: P.semelleFille, eclat: '#ffd2c8', bride: true }) : chaussure(THREE, a, { c: P.basket, semelle: '#fbf6ee', bout: '#fbf6ee' });
    },
    /** La jupe (la fille : dans le repère de sa taille, à 0,55 m : elle a ses pans, creerJupe) ou le short (le garçon : dans celui du corps). */
    bas() {
      const a = atelier();
      if (fille) {
        // la jupe : dix plis souples qui s'ouvrent vers le bas, plus sombres au creux
        const pli = (x, z) => 0.5 + 0.5 * Math.cos(12 * Math.atan2(x, z));
        a.piece(profil(THREE, [[0.572, 0.15], [0.57, 0.17], [0.545, 0.173], [0.51, 0.19], [0.46, 0.215], [0.41, 0.243], [0.36, 0.268], [0.342, 0.274], [0.334, 0.266], [0.345, 0.2], [0.36, 0.05]], 48), P.jupe, {
          y: -0.55, deformer: (x, y, z) => { const k = 1 + 0.055 * doux01(0.545, 0.36, y) * (pli(x, z) - 0.5); return [x * k, y, z * k]; },
          parSommet: (x, y, z) => ['#2c4580', '#4568ac', y > 0 ? 0.15 : 0.25 + 0.75 * pli(x, z)],
        });
      } else {
        tour(a, [[0.565, 0.15], [0.563, 0.176], [0.52, 0.178], [0.46, 0.178], [0.42, 0.174], [0.385, 0.15], [0.37, 0.08], [0.368, 0.01]], P.short, { sz: 0.9, deformer: (x, y, z) => [x, y + 0.03 * (Math.abs(x) / 0.17) ** 2 * (y < 0.43 ? 1 : 0), z] }, 22)
          .piece(new THREE.TorusGeometry(0.176, 0.014, 6, 26), P.ceinture, { y: 0.55, rx: PI / 2, sy: 0.92, sz: 1.25 })
          .piece(coussin(THREE, 0.056, 0.042, 0.02, 0.008, 2), P.boucle, { y: 0.55, z: 0.174, trait: false });
      }
      return a;
    },
    haut() {
      const a = atelier(), BUSTE = [[0.548, 0.12], [0.55, 0.158], [0.565, 0.165], [0.62, 0.161], [0.68, 0.157], [0.73, 0.153], [0.77, 0.145], [0.795, 0.131], [0.815, 0.107], [0.83, 0.075], [0.838, 0.05]];
      if (fille) {
        tour(a, BUSTE, P.chemisier, { sz: 0.9 }, 22);
        // le col marin : une collerette couchée sur les épaules, ouverte devant ; sa rayure bleue
        a.piece(new THREE.LatheGeometry([[0.166, 0.752], [0.17, 0.762], [0.16, 0.782], [0.142, 0.803], [0.114, 0.824], [0.082, 0.84], [0.062, 0.846]].map(([r, y]) => new THREE.Vector2(r, y)), 30, 0.42, 2 * PI - 0.84), P.col, {
          sz: 0.9, teinte: (x, y) => (y > 0.768 && y < 0.778 ? P.colRayure : P.col),
        });
      } else {
        // le tee-shirt ; la veste ouverte, ses épaules rondes, son col
        tour(a, BUSTE, P.tshirt, { sz: 0.9 }, 20);
        const V = [[0.156, 0.532], [0.182, 0.534], [0.184, 0.55], [0.178, 0.62], [0.172, 0.69], [0.167, 0.75], [0.152, 0.793], [0.122, 0.82], [0.086, 0.838]];
        a.piece(new THREE.LatheGeometry(V.map(([r, y]) => new THREE.Vector2(r, y)), 26, 0.42, 2 * PI - 0.84), P.veste, { sz: 0.9, teinte: (x, y) => (y < 0.556 ? P.vesteFonce : P.veste) });
        for (const s of [-1, 1]) a.tube([[s * 0.074, 0.548, 0.153], [s * 0.071, 0.65, 0.15], [s * 0.066, 0.75, 0.139], [s * 0.052, 0.815, 0.1]], 0.0135, P.vesteFonce, { cotes: 6, pas: 10 });
        a.piece(new THREE.TorusGeometry(0.088, 0.026, 7, 18, PI), P.vesteFonce, { y: 0.836, z: -0.012, rx: PI / 2 + 0.2, rz: PI, sz: 1.2 });
      }
      return a;
    },
    cou: () => tour(atelier(), [[0.78, 0.06], [0.82, 0.056], [0.86, 0.056]], PEAU, {}, 12),
    foulard() {
      // les deux pointes du col, le nœud rouge et ses pans
      const a = atelier();
      for (const s of [-1, 1]) {
        a.ovale(0.05, P.col, { x: s * 0.052, y: 0.772, z: 0.128, sx: 0.62, sy: 1.15, sz: 0.24, rz: s * 0.62, rx: -0.42 }, 10)
          .ovale(0.04, P.noeud, { x: s * 0.043, y: 0.712, z: 0.158, sx: 1.18, sy: 0.82, sz: 0.5, rz: -s * 0.28, ry: s * 0.25 }, 12)
          .ovale(0.03, P.noeud, { x: s * 0.024, y: 0.662, z: 0.158, sx: 0.62, sy: 1.45, sz: 0.36, rz: s * 0.26 }, 10);
      }
      return a.ovale(0.0215, P.noeud, { y: 0.712, z: 0.172, sz: 0.75 }, 10);
    },
    sac() {
      const S1 = fille ? P.sacFille : P.sac, S2 = fille ? P.sacFilleFonce : P.sacFonce, a = atelier();
      a.piece(coussin(THREE, 0.29, 0.31, 0.15, 0.062), S1, { y: 0.665, z: -0.222 })
        .piece(coussin(THREE, 0.302, 0.15, 0.164, 0.06), S2, { y: 0.758, z: -0.222 })
        .piece(coussin(THREE, 0.2, 0.125, 0.07, 0.03), S1, { y: 0.592, z: -0.303 })
        .piece(coussin(THREE, 0.206, 0.045, 0.076, 0.02), S2, { y: 0.645, z: -0.303 })
        .piece(new THREE.TorusGeometry(0.03, 0.009, 5, 12, PI), P.sangle, { y: 0.83, z: -0.2 });
      for (const s of [-1, 1]) {
        a.piece(coussin(THREE, 0.03, 0.05, 0.014, 0.006, 2), P.boucle, { x: s * 0.066, y: 0.7, z: -0.306, trait: false })
          .tube([[s * 0.1, 0.79, -0.165], [s * 0.108, 0.838, -0.09], [s * 0.11, 0.838, 0.0], [s * 0.108, 0.8, 0.085], [s * 0.104, 0.72, 0.142], [s * 0.108, 0.62, 0.146], [s * 0.128, 0.57, 0.1], [s * 0.13, 0.555, -0.02], [s * 0.105, 0.56, -0.165]], 0.0135, P.sangle, { cotes: 6, pas: 22 });
      }
      if (fille) {
        a.baton([0.14, 0.72, -0.21], [0.162, 0.63, -0.215], 0.0045, P.boucle, 4, { trait: false }).piece(coussin(THREE, 0.042, 0.056, 0.018, 0.008, 2), P.noeud, { x: 0.164, y: 0.602, z: -0.215 });
      } else {
        a.cylindre(0.052, 0.052, 0.33, 14, P.tapis, { y: 0.875, z: -0.235, rz: PI / 2 });
        for (const s of [-1, 1]) a.ovale(0.0525, P.tapis, { x: s * 0.165, y: 0.875, z: -0.235, sx: 0.3 }, 10).cylindre(0.0555, 0.0555, 0.022, 14, P.sangle, { x: s * 0.09, y: 0.875, z: -0.235, rz: PI / 2 });
      }
      return a;
    },
    bras(s) {
      const M = fille ? P.chemisier : P.veste, B = fille ? P.col : P.vesteFonce;
      return avantBras(THREE, atelier(), s, PEAU, {
        y0: -0.1, manche: (a) => {
          tour(a, [[0.052, 0.0005], [0.046, 0.026], [0.03, 0.048], [0.005, 0.063], [-0.03, 0.07], [-0.07, 0.074], [-0.112, 0.077], [-0.12, 0.05]], M, {}, 14);
          tour(a, [[-0.104, 0.07], [-0.106, 0.0805], [-0.122, 0.083], [-0.138, 0.08], [-0.14, 0.05]], B, {}, 14);
          if (fille && s === 1) a.piece(new THREE.TorusGeometry(0.047, 0.0095, 6, 14), P.noeud, { y: -0.248, rx: PI / 2, trait: false });
        },
      });
    },
    tete() {
      const a = visage(THREE, atelier(), { peau: PEAU, nez: P.nez, joue: '#ff9f98', joues: false });
      return chevelure(THREE, a, { ...COIFFURES[fille ? 'fille' : 'garcon'], c: H, clair: HC });
    },
    /** Le chapeau de paille (la calotte ronde, le bord épais un peu ondulé, le ruban, le nœud, la fleur) ou la casquette (ronde, sa visière épaisse). */
    coiffe() {
      const c = atelier();
      if (fille) {
        const pts = [[0.0004, 0.186], [0.08, 0.185], [0.15, 0.179], [0.198, 0.164], [0.226, 0.135], [0.24, 0.09], [0.247, 0.045], [0.252, 0.012], [0.275, 0.006], [0.32, 0.0], [0.37, -0.011], [0.42, -0.028], [0.455, -0.044], [0.47, -0.054], [0.474, -0.062], [0.468, -0.069], [0.45, -0.062], [0.41, -0.046], [0.36, -0.028], [0.3, -0.016], [0.25, -0.012]];
        const g = new THREE.LatheGeometry(pts.reverse().map(([r, y]) => new THREE.Vector2(r, y)), 44);
        // (la paille : des rangs doux, un ton sur l'autre ; le bord ondule d'un rien)
        c.piece(g, P.chapeau, {
          deformer: (x, y, z) => { const r = Math.hypot(x, z), k = doux01(0.28, 0.47, r); return [x, y + 0.009 * k * Math.sin(Math.atan2(x, z) * 3 + 0.7), z]; },
          parSommet: (x, y, z) => { const r = Math.hypot(x, z), rang = 0.5 + 0.5 * Math.cos((r > 0.252 ? r : 0.25 + y) * 2 * PI / 0.05); return ['#ffeebb', '#f0cf86', 0.15 + 0.5 * rang + (y < -0.012 && r < 0.46 ? 0.1 : 0)]; },
        }).piece(profil(THREE, [[0.008, 0.25], [0.012, 0.262], [0.036, 0.262], [0.058, 0.258], [0.062, 0.246]], 32), P.ruban);
        for (const s of [-1, 1]) c.ovale(0.052, P.ruban, { x: s * 0.052, y: 0.042, z: -0.262, sx: 1.15, sy: 0.72, sz: 0.42, rz: s * 0.25 }, 10).ovale(0.05, P.ruban, { x: s * 0.03, y: -0.012, z: -0.272, sx: 0.42, sy: 1.2, sz: 0.2, rz: s * 0.28, rx: 0.25 }, 8);
        c.ovale(0.022, P.ruban, { y: 0.04, z: -0.28 }, 8);
        const fa = 0.75, fx = Math.sin(fa) * 0.266, fz = Math.cos(fa) * 0.266;
        for (let k = 0; k < 5; k++) { const ak = (k / 5) * 2 * PI + 0.3; c.ovale(0.027, P.fleur, { x: fx + Math.cos(fa) * Math.cos(ak) * 0.028, y: 0.04 + Math.sin(ak) * 0.028, z: fz - Math.sin(fa) * Math.cos(ak) * 0.028, sz: 0.4, ry: fa, trait: false }, 8); }
        return c.ovale(0.016, P.fleurCoeur, { x: fx + Math.sin(fa) * 0.01, y: 0.04, z: fz + Math.cos(fa) * 0.01, sz: 0.7, ry: fa, trait: false }, 8);
      }
      // la casquette : une calotte ronde (son bord roulé, ses coutures), le devant blanc et son Fuji rouge, la visière bombée au bord clair
      const V = new THREE.LatheGeometry([[0.0004, -0.012], [0.2, -0.013], [0.226, -0.011], [0.236, -0.003], [0.237, 0.006], [0.229, 0.013], [0.206, 0.014], [0.0004, 0.014]].map(([r, y]) => new THREE.Vector2(r, y)), 30, -PI / 2, PI);
      c.piece(profil(THREE, [[-0.012, 0.318], [-0.012, 0.333], [0.004, 0.338], [0.02, 0.334], [0.08, 0.324], [0.14, 0.302], [0.195, 0.266], [0.238, 0.214], [0.268, 0.148], [0.284, 0.076], [0.289, 0.0004]], 32), P.casquette, { parSommet: (x, y, z) => ['#2f9aa0', '#5cc4c4', 0.55 * doux01(0.1, 0.27, y) * Math.max(0, Math.cos(Math.atan2(x, z) + 0.7)), 1 - 0.16 * (Math.abs(Math.sin(3 * Math.atan2(x, z))) < 0.08 ? 1 : 0)] })
        .piece(V, P.visiere, { y: 0.014, z: 0.215, rx: 0.1, deformer: (x, y, z) => [x, y - 0.05 * (x / 0.235) ** 2, z * 0.98], teinte: (x, y, z) => (Math.hypot(x, (z - 0.215) / 0.98) > 0.212 ? '#f7fbf6' : '#2a8a90') })
        .ovale(0.026, P.visiere, { y: 0.29, sy: 0.6 }, 10)
        .ovale(0.058, P.casquetteFace, { y: 0.152, z: 0.2905, rx: -0.56, sz: 0.12, trait: false }, 16);
      return c.piece(new THREE.CircleGeometry(0.034, 3), P.basket, { y: 0.153, z: 0.2995, rz: PI / 2, rx: -0.56, sy: 0.85, trait: false });
    },
    couette: (s) => couette(THREE, atelier(), s, { c: H, clair: HC, perle: P.ruban }),
  };
}

export const clairci = (c, k) => { const v = parseInt(c.slice(1, 7), 16), f = (x) => Math.round(x + ((k > 0 ? 255 : 0) - x) * Math.abs(k)).toString(16).padStart(2, '0'); return `#${f(v >> 16)}${f((v >> 8) & 255)}${f(v & 255)}`; };

/** Les couvre-chefs des habitants, dans le repère de la tête (le milieu à y = CY, les cheveux jusqu'à 0,325). Renvoie vrai si la sorte est connue. */
export function couvreChef(THREE, atelier, H, P) {
  const a = atelier(), tour = (pts, c, o, n = 30) => a.piece(profil(THREE, pts, n), c, o), c2 = H.c2 || H.c;
  let M = null;
  const place = (y, z, rx) => { M = new THREE.Matrix4().makeRotationX(rx).setPosition(0, y, z); };
  const visiere = (c, y = 0.014, r = 0.236) => a.piece(new THREE.LatheGeometry([[0.0004, -0.012], [r - 0.03, -0.013], [r - 0.004, -0.009], [r, 0.0], [r - 0.006, 0.011], [r - 0.032, 0.013], [0.0004, 0.013]].map(([q, h]) => new THREE.Vector2(q, h)), 20, -PI / 2, PI), c, { y, z: 0.21, rx: 0.12, deformer: (x, h, z) => [x, h - 0.05 * (x / 0.235) ** 2, z * 0.96] });
  const calotte = (c, k = 1, n = 28) => tour([[-0.012, 0.318], [-0.012, 0.332], [0.006, 0.337], [0.08 * k, 0.324], [0.14 * k, 0.302], [0.195 * k, 0.266], [0.238 * k, 0.214], [0.268 * k, 0.148], [0.284 * k, 0.076], [0.289 * k, 0.0004]], c, { parSommet: (x, y, z) => [c, clairci(c, 0.35), 0.6 * doux01(0.08, 0.26, y) * Math.max(0, Math.cos(Math.atan2(x, z) + 0.7))] }, n);
  if (H.sorte === 'casquette' && H.forme === 'facteur') {
    // la casquette de facteur de la planche : un bandeau, une grosse calotte gonflée qui déborde, la visière luisante, un petit écusson
    place(CY + 0.095, -0.012, -0.15);
    tour([[-0.012, 0.315], [-0.012, 0.333], [0.0, 0.337], [0.05, 0.338], [0.062, 0.33]], c2)
      .piece(profil(THREE, [[0.05, 0.33], [0.066, 0.362], [0.095, 0.393], [0.135, 0.402], [0.178, 0.386], [0.214, 0.34], [0.24, 0.264], [0.254, 0.16], [0.259, 0.0004]], 32), H.c, { parSommet: (x, y, z) => [H.c, clairci(H.c, 0.4), 0.75 * doux01(0.1, 0.23, y) * Math.max(0, Math.cos(Math.atan2(x, z) + 0.75)) ** 2] })
      .ovale(0.03, '#f2c443', { y: 0.028, z: 0.34, sz: 0.3, trait: false }, 10);
    visiere(clairci(H.c, -0.25), 0.0, 0.246);
  } else if (H.sorte === 'casquette') {
    place(CY + 0.075, -0.004, -0.16);
    calotte(H.c);
    visiere(c2).ovale(0.026, c2, { y: 0.29, sy: 0.6 }, 8);
  } else if (H.sorte === 'soleil' || H.sorte === 'paille') {
    place(CY + 0.215, -0.01, -0.13);
    const pts = [[0.0004, 0.186], [0.08, 0.185], [0.15, 0.179], [0.198, 0.164], [0.226, 0.135], [0.24, 0.09], [0.249, 0.035], [0.254, 0.01], [0.32, 0.0], [0.4, -0.02], [0.455, -0.044], [0.472, -0.058], [0.466, -0.068], [0.41, -0.046], [0.32, -0.02], [0.25, -0.012]];
    a.piece(new THREE.LatheGeometry(pts.reverse().map(([r, y]) => new THREE.Vector2(r, y)), 34), H.c, { deformer: (x, y, z) => [x, y + 0.012 * doux01(0.28, 0.47, Math.hypot(x, z)) * Math.sin(Math.atan2(x, z) * 3 + 0.7), z], parSommet: (x, y, z) => [H.c, clairci(H.c, -0.22), y < -0.012 && Math.hypot(x, z) < 0.46 ? 0.6 : 0.12] })
      .piece(profil(THREE, [[0.008, 0.25], [0.012, 0.263], [0.036, 0.263], [0.056, 0.259], [0.06, 0.246]], 26), c2);
  } else if (H.sorte === 'bob') {
    place(CY + 0.13, -0.01, -0.1);
    tour([[-0.052, 0.436], [-0.06, 0.444], [-0.052, 0.45], [-0.02, 0.41], [0.012, 0.36], [0.03, 0.336], [0.1, 0.314], [0.16, 0.29], [0.19, 0.262], [0.202, 0.21], [0.206, 0.12], [0.206, 0.0004]], H.c, { teinte: (x, y) => (y > 0.012 && y < 0.03 ? clairci(H.c, -0.18) : H.c) })
      .piece(profil(THREE, [[-0.054, 0.438], [-0.03, 0.4], [0.0, 0.33], [0.0, 0.3]], 30, true), clairci(H.c, -0.12));
  } else if (H.sorte === 'ecolier') {
    place(CY + 0.075, -0.004, -0.1);
    tour([[-0.032, 0.40], [-0.038, 0.415], [-0.028, 0.422], [-0.004, 0.385], [0.012, 0.345], [0.03, 0.336], [0.1, 0.322], [0.17, 0.285], [0.22, 0.236], [0.258, 0.166], [0.276, 0.084], [0.281, 0.0004]], H.c, { parSommet: (x, y, z) => [H.c, clairci(H.c, 0.5), 0.55 * doux01(0.1, 0.25, y) * Math.max(0, Math.cos(Math.atan2(x, z) + 0.7))] })
      .piece(profil(THREE, [[-0.034, 0.402], [-0.006, 0.34], [-0.006, 0.31]], 28, true), clairci(H.c, -0.15)).ovale(0.02, H.c, { y: 0.283, sy: 0.6 }, 8);
  } else if (H.sorte === 'bonnet' || H.sorte === 'oreilles') {
    place(CY + 0.055, -0.004, -0.13);
    const cote = (x, z) => 0.5 + 0.5 * Math.cos(18 * Math.atan2(x, z));
    a.piece(profil(THREE, [[-0.02, 0.32], [0.02, 0.338], [0.1, 0.328], [0.17, 0.3], [0.23, 0.252], [0.28, 0.186], [0.31, 0.1], [0.318, 0.0004]], 36), H.c, { parSommet: (x, y, z) => [H.c, clairci(H.c, -0.2), (1 - cote(x, z)) * 0.55 * doux01(0.31, 0.2, y)] })
      .piece(profil(THREE, [[-0.058, 0.318], [-0.066, 0.345], [-0.048, 0.366], [0.0, 0.372], [0.04, 0.362], [0.056, 0.34], [0.048, 0.318]], 36), H.sorte === 'oreilles' ? H.c2 || '#e8e0d0' : c2, { parSommet: (x, y, z) => { const k = H.sorte === 'oreilles' ? H.c2 || '#e8e0d0' : c2; return [k, clairci(k, -0.14), H.sorte === 'oreilles' ? 0 : 1 - cote(x, z)]; } });
    if (H.sorte === 'bonnet') a.piece(new THREE.IcosahedronGeometry(0.09, 2), H.c2 || '#f4f2ea', { y: 0.365, deformer: (x, y, z) => { const k = 1 + 0.09 * Math.sin(x * 90) * Math.sin(y * 90 + 1) * Math.sin(z * 90 + 2); return [x * k, y * k, z * k]; } });
    else for (const s of [-1, 1]) a.ovale(0.125, H.c, { x: s * 0.312, y: -0.12, z: 0.0, sx: 0.4, sy: 1.25, sz: 0.95 }, 12).ovale(0.105, H.c2 || '#e8e0d0', { x: s * 0.294, y: -0.125, z: 0.012, sx: 0.4, sy: 1.25, sz: 0.95 }, 10);
  } else if (H.sorte === 'foulard') {
    // un foulard noué derrière : il suit la tête, son bord roulé sur le front, son nœud et ses deux pans sur la nuque
    place(CY + 0.05, -0.006, -0.32);
    tour([[-0.03, 0.312], [-0.034, 0.332], [-0.012, 0.343], [0.012, 0.337], [0.1, 0.32], [0.18, 0.276], [0.24, 0.212], [0.28, 0.12], [0.292, 0.0004]], H.c, { parSommet: (x, y) => [H.c, clairci(H.c, 0.4), 0.3 * doux01(0.05, 0.25, y)] });
    a.ovale(0.05, H.c, { y: -0.02, z: -0.345, sy: 0.8, sz: 0.75 }, 10);
    for (const s of [-1, 1]) a.ovale(0.075, H.c, { x: s * 0.062, y: -0.075, z: -0.345, sx: 0.62, sy: 1.1, sz: 0.3, rz: s * 0.55, rx: 0.3 }, 10);
  } else if (H.sorte === 'bandeau') {
    // le hachimaki : une bande torsadée, le nœud derrière et ses deux bouts dressés
    place(CY + 0.13, 0, -0.25);
    a.piece(new THREE.TorusGeometry(0.313, 0.03, 7, 34), H.c, { rx: PI / 2, sz: 1.35, parSommet: (x, y, z) => [H.c, clairci(H.c, -0.2), 0.5 * (0.5 + 0.5 * Math.cos(16 * Math.atan2(x, z) + y * 70))] })
      .ovale(0.042, H.c, { y: 0.0, z: -0.33, sz: 0.8 }, 10);
    for (const s of [-1, 1]) a.ovale(0.055, H.c, { x: s * 0.05, y: 0.045, z: -0.335, sx: 0.5, sy: 1.15, sz: 0.35, rz: -s * 0.75 }, 8);
  } else if (H.sorte === 'eboshi') {
    // le haut bonnet laqué des prêtres : posé sur le sommet de la tête, plat sur les côtés, le haut arrondi un peu couché en arrière, son cordon blanc sous le menton
    place(CY + 0.235, -0.03, -0.12);
    tour([[-0.02, 0.196], [-0.022, 0.212], [0.0, 0.216], [0.03, 0.21], [0.034, 0.2], [0.12, 0.19], [0.2, 0.18], [0.255, 0.16], [0.29, 0.126], [0.31, 0.07], [0.315, 0.0004]], H.c, { deformer: (x, y, z) => [x * (1 - 0.3 * doux01(0.02, 0.3, y)), y, z - 0.035 * doux01(0.1, 0.34, y) ** 2 - 0.02 * y], parSommet: (x, y, z) => [H.c, clairci(H.c, 0.4), 0.6 * doux01(0.06, 0.28, y) * Math.max(0, Math.cos(Math.atan2(x, z) + 0.9)) ** 2] }, 26);
    for (const s of [-1, 1]) a.tube([[s * 0.205, 0.0, 0.03], [s * 0.3, -0.24, 0.1], [s * 0.19, -0.43, 0.22], [0, -0.5, 0.24]], 0.009, '#f2efe6', { cotes: 5, pas: 14 });
  } else if (H.sorte === 'sugegasa') {
    place(CY + 0.25, 0, -0.08);
    tour([[-0.012, 0.515], [-0.002, 0.525], [0.03, 0.46], [0.09, 0.34], [0.155, 0.21], [0.215, 0.085], [0.238, 0.03], [0.243, 0.0004]], H.c, { teinte: (x, y, z) => (Math.floor(Math.hypot(x, z) / 0.066) % 2 ? H.c : H.c2 || clairci(H.c, -0.12)) }, 34)
      .piece(profil(THREE, [[-0.012, 0.512], [0.06, 0.36], [0.1, 0.2]], 30, true), clairci(H.c, -0.25));
    for (const s of [-1, 1]) a.tube([[s * 0.3, -0.01, 0.03], [s * 0.29, -0.3, 0.09], [0, -0.545, 0.13]], 0.008, '#c8452e', { cotes: 5, pas: 12 });
  } else return null;
  return { fin: a.fin(0, false), matrice: M };
}

/**
 * Le corps d'un habitant (creerPersonnage, style doux), morceau par morceau : chaque fonction dessine dans l'atelier qu'on lui donne, dans le repère de son
 * articulation. T : sa tenue (celle de personnages.js) ; en plus, pour ce style seulement : boutons (une couleur : la veste croisée d'un uniforme),
 * cravate, sacoche { c, c2 } (en bandoulière, sur la hanche), chaussettes, chapeau.forme 'facteur'.
 */
export function formesHabitant({ THREE, atelier, P }, T) {
  const tour = (a, pts, c, o, n = 14) => a.piece(profil(THREE, pts, n), c, o), h = hacher(JSON.stringify([T.peau, T.haut, T.cheveux, T.coiffure, T.taille, T.bas, T.chaussures, T.chapeau]));
  const bas = T.bas || { sorte: 'short', c: P.short }, long = bas.sorte === 'hakama', jupe = bas.sorte === 'jupe', kimono = T.manches === 'kimono', vieux = T.yeux === 'plisses';
  // (la sacoche en bandoulière, réservée à ce style, remplace le sac à dos)
  const SAC = T.sacoche ? null : T.sac;
  const nez = clairci(T.peau, -0.1), CH = T.cheveux || '#3a2c26', femme = ['nattes', 'queue', 'chignon'].includes(T.coiffure);
  const ourlet = (c) => clairci(c, -0.14);
  const SO = T.coiffure === 'chauve' || /^#[cdef]/i.test(T.cheveux || '') ? '#a59a8e' : CH;
  const F = {
    hasard: h, femme, vieux, sourcils: SO,
    /** Sa façon d'attendre : 0 les bras le long du corps, 1 les mains jointes devant, 2 les mains dans le dos, 3 une main sur la hanche. */
    attente: T.sac || T.sacoche ? (h % 3 ? 0 : 3) : kimono || T.tablier || (femme && h % 2) ? 1 : vieux ? (h % 3 ? 2 : 1) : [0, 0, 3, 0, 2][h % 5],
    jambe(a, s) {
      if (bas.sorte === 'pantalon') tour(a, [[0.03, 0.06], [0.01, 0.084], [-0.05, 0.088], [-0.12, 0.083], [-0.155, 0.08], [-0.175, 0.079], [-0.195, 0.078], [-0.215, 0.078], [-0.25, 0.078], [-0.3, 0.08], [-0.334, 0.082], [-0.336, 0.0855], [-0.352, 0.0855], [-0.357, 0.08], [-0.357, 0.05]], bas.c, { teinte: (x, y) => (y < -0.335 ? ourlet(bas.c) : bas.c) }, 13);
      else {
        tour(a, [[0.01, 0.062], [-0.05, 0.066], [-0.13, 0.064], [-0.155, 0.062], [-0.175, 0.061], [-0.195, 0.06], [-0.215, 0.059], [-0.25, 0.058], [-0.3, 0.056], [-0.345, 0.054]], T.peau, {}, 12);
        if (bas.sorte === 'short') tour(a, [[0.03, 0.06], [0.01, 0.084], [-0.05, 0.09], [-0.112, 0.092], [-0.114, 0.0955], [-0.135, 0.097], [-0.15, 0.095], [-0.152, 0.066]], bas.c, { teinte: (x, y) => (y < -0.113 ? ourlet(bas.c) : bas.c) }, 14);
        // les chaussettes (ou les tabi blancs, sous un kimono)
        const hc = kimono || long ? -0.305 : T.chaussettes ? -0.235 : -0.275, C = T.chaussettes || (kimono || long ? '#fbf8f0' : '#f4efe6');
        if (T.chaussettes !== false) tour(a, [[hc, 0.054], [hc - 0.002, 0.066], [hc - 0.018, 0.067], [hc - 0.026, 0.0625], [-0.345, 0.058]], C, {}, 12);
      }
      return chaussure(THREE, a, { c: T.chaussures, semelle: T.semelle });
    },
    /** Ce qui s'évase autour des jambes (une jupe, un hakama, le tablier) : dans le repère de la taille, à 0,55 m ; null : rien. */
    evase: jupe || long || T.tablier ? {
      options: long ? { pente: 0.27, bas: 0.5, z0: 0.16 } : jupe ? { pente: 0.4, bas: 0.23, z0: 0.15 } : { pente: 0.2, bas: 0.3, z0: 0.16 },
      dessiner(a) {
        if (long) {
          const pli = (x, z) => 0.5 + 0.5 * Math.cos(11 * Math.atan2(x, z));
          if (T.pose === 'seiza' || T.pose === 'jouer') {
            // à genoux : il s'étale par terre autour des jambes repliées, bombé sur les cuisses et les genoux, court derrière (le sol est à 0,25 m sous la taille)
            a.piece(profil(THREE, [[0.03, 0.15], [0.028, 0.178], [-0.01, 0.185], [-0.05, 0.208], [-0.09, 0.246], [-0.14, 0.282], [-0.19, 0.302], [-0.236, 0.314], [-0.247, 0.306], [-0.235, 0.2], [-0.22, 0.02]], 44), bas.c, { deformer: (x, y, z) => { const b = doux01(0.0, -0.13, y), k = 1 + 0.045 * b * (pli(x, z) - 0.5); return [x * k * (1 - 0.06 * b), y, z * k * (z > 0 ? 1 + 0.2 * b : 1 - 0.18 * b) + 0.035 * b]; }, parSommet: (x, y, z) => [bas.c2 && bas.c2 !== bas.c ? bas.c2 : ourlet(bas.c), bas.c, y > 0 ? 1 : pli(x, z)] });
            return a;
          }
          a.piece(profil(THREE, [[0.03, 0.15], [0.028, 0.178], [-0.01, 0.182], [-0.1, 0.206], [-0.2, 0.232], [-0.3, 0.258], [-0.4, 0.284], [-0.49, 0.306], [-0.5, 0.3], [-0.47, 0.22], [-0.44, 0.02]], 44), bas.c, { deformer: (x, y, z) => { const k = 1 + 0.05 * doux01(0, -0.3, y) * (pli(x, z) - 0.5); return [x * k, y, z * k]; }, parSommet: (x, y, z) => [bas.c2 && bas.c2 !== bas.c ? bas.c2 : ourlet(bas.c), bas.c, y > 0 ? 1 : pli(x, z)] });
        } else if (jupe) {
          a.piece(profil(THREE, [[0.022, 0.15], [0.02, 0.17], [-0.02, 0.176], [-0.07, 0.196], [-0.12, 0.219], [-0.18, 0.244], [-0.222, 0.26], [-0.231, 0.262], [-0.236, 0.254], [-0.21, 0.18], [-0.19, 0.02]], 30), bas.c, { teinte: (x, y) => (y < -0.2215 ? ourlet(bas.c) : bas.c) });
        }
        if (T.tablier) {
          // le tablier : un pan arrondi devant, sa ceinture, son nœud derrière
          const r = jupe || long ? [[0.05, 0.178], [0.0, 0.184], [-0.07, 0.208], [-0.14, 0.238], [-0.2, 0.262], [-0.28, 0.285]] : [[0.05, 0.176], [0.0, 0.19], [-0.07, 0.2], [-0.15, 0.206], [-0.23, 0.21], [-0.3, 0.212]];
          const g = new THREE.LatheGeometry([...r].reverse().map(([y, q]) => new THREE.Vector2(q, y)), 16, -0.95, 1.9);
          a.piece(g, T.tablier, { deformer: (x, y, z) => { const b = doux01(-0.16, -0.32, y), k = Math.abs(Math.atan2(x, z)) / 0.95; return [x, y + b * 0.07 * k ** 3, z]; } })
            .piece(profil(THREE, [[0.03, 0.17], [0.033, 0.186], [0.062, 0.184], [0.066, 0.168]], 24), ourlet(T.tablier));
          for (const s of [-1, 1]) a.ovale(0.04, ourlet(T.tablier), { x: s * 0.04, y: 0.045, z: -0.19, sx: 1.1, sy: 0.7, sz: 0.4, rz: s * 0.3 }, 8);
        }
        return a;
      },
    } : null,
    buste(a) {
      const HT = T.haut, dedans = jupe || long;
      const pts = [[0.75, 0.15], [0.79, 0.133], [0.813, 0.108], [0.83, 0.075], [0.838, 0.05]];
      if (dedans) tour(a, [[0.545, 0.12], [0.55, 0.166], [0.62, 0.163], [0.68, 0.159], ...pts], HT, { sz: 0.9 }, 22);
      else {
        // la veste ou le tee-shirt passe par-dessus la ceinture ; le bassin dessous
        tour(a, [[0.492, 0.15], [0.488, 0.183], [0.5, 0.189], [0.56, 0.18], [0.62, 0.17], [0.68, 0.162], ...pts], HT, { sz: 0.9, teinte: (x, y) => (y < 0.5 ? ourlet(HT) : HT) }, 22)
          .piece(profil(THREE, [[0.53, 0.15], [0.5, 0.176], [0.46, 0.178], [0.42, 0.174], [0.385, 0.15], [0.37, 0.08], [0.368, 0.01]], 20), bas.c, { sz: 0.9, deformer: (x, y, z) => [x, y + 0.03 * (Math.abs(x) / 0.17) ** 2 * (y < 0.43 ? 1 : 0), z] });
      }
      tour(a, [[0.78, 0.058], [0.82, 0.056], [0.86, 0.056]], T.peau, {}, 12);
      if (T.col) {
        // le col : croisé (gauche sur droite) pour un kimono, en pointe pour une chemise
        for (const s of [1, -1]) {
          a.tube(kimono ? [[s * 0.062, 0.846, 0.0], [s * 0.074, 0.826, 0.066], [s * 0.05, 0.775, 0.118 + (s < 0 ? 0 : 0.005)], [0, 0.7, 0.143 + (s < 0 ? 0 : 0.006)], [-s * 0.055, 0.62, 0.148 + (s < 0 ? 0 : 0.005)]] : [[s * 0.06, 0.848, 0.0], [s * 0.072, 0.828, 0.062], [s * 0.046, 0.786, 0.111], [s * 0.008, 0.73, 0.137]], kimono ? 0.0175 : 0.016, T.col, { cotes: 6, pas: 12 });
        }
        if (!kimono) a.ovale(0.04, T.col, { y: 0.79, z: 0.098, sx: 0.8, sy: 1.1, sz: 0.4, rx: -0.6 }, 10);
      }
      if (T.cravate) a.ovale(0.019, T.cravate, { y: 0.775, z: 0.132, sz: 0.7 }, 8).ovale(0.03, T.cravate, { y: 0.725, z: 0.146, sx: 0.7, sy: 1.35, sz: 0.3 }, 10);
      if (T.boutons) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) a.ovale(0.0145, T.boutons, { x: s * 0.05, y: 0.685 - k * 0.06, z: 0.142 + k * 0.007, sz: 0.55, trait: false }, 8);
      if (kimono && !long) {
        const OB = T.obi || T.col || '#3a2c24';
        tour(a, [[0.5, 0.17], [0.505, 0.183], [0.55, 0.181], [0.6, 0.177], [0.604, 0.165]], OB, { sz: 0.92 }, 24).piece(coussin(THREE, 0.2, 0.12, 0.08, 0.035), OB, { y: 0.565, z: -0.185 }).piece(coussin(THREE, 0.07, 0.13, 0.09, 0.03, 3), ourlet(OB), { y: 0.565, z: -0.188 });
      }
      if (T.sacoche) {
        const { c, c2 = ourlet(c) } = T.sacoche;
        a.tube([[0.102, 0.835, -0.03], [0.1, 0.835, 0.035], [0.075, 0.785, 0.118], [0.0, 0.69, 0.157], [-0.085, 0.6, 0.157], [-0.165, 0.525, 0.09], [-0.195, 0.5, -0.02], [-0.16, 0.54, -0.115], [-0.05, 0.66, -0.158], [0.06, 0.78, -0.12], [0.102, 0.835, -0.03]], 0.0155, c2, { cotes: 6, pas: 34 });
        a.piece(coussin(THREE, 0.1, 0.17, 0.22, 0.04), c, { x: -0.215, y: 0.44, z: -0.085, rz: -0.12 }).piece(coussin(THREE, 0.112, 0.09, 0.232, 0.038), c2, { x: -0.219, y: 0.49, z: -0.085, rz: -0.12 }).ovale(0.016, '#f4d26a', { x: -0.279, y: 0.455, z: -0.085, sx: 0.5, trait: false }, 8);
      }
      if (SAC?.sorte === 'dos') {
        const { c, c2 } = SAC;
        a.piece(coussin(THREE, 0.29, 0.31, 0.16, 0.066), c, { y: 0.655, z: -0.225 }).piece(coussin(THREE, 0.302, 0.13, 0.172, 0.058), ourlet(c), { y: 0.758, z: -0.225 }).piece(coussin(THREE, 0.2, 0.12, 0.07, 0.03), c2 || c, { y: 0.59, z: -0.31 });
      } else if (SAC?.sorte === 'randoseru') a.piece(coussin(THREE, 0.29, 0.31, 0.16, 0.045), SAC.c, { y: 0.655, z: -0.225 }).piece(coussin(THREE, 0.302, 0.22, 0.176, 0.05), clairci(SAC.c, 0.12), { y: 0.72, z: -0.227 }).piece(coussin(THREE, 0.05, 0.05, 0.02, 0.008, 2), P.or, { y: 0.6, z: -0.318, trait: false });
      if (SAC) for (const s of [-1, 1]) a.tube([[s * 0.1, 0.79, -0.165], [s * 0.11, 0.842, -0.05], [s * 0.11, 0.838, 0.02], [s * 0.106, 0.79, 0.1], [s * 0.104, 0.7, 0.155], [s * 0.118, 0.6, 0.158], [s * 0.15, 0.55, 0.09], [s * 0.15, 0.545, -0.04], [s * 0.11, 0.56, -0.17]], 0.0135, SAC.sorte === 'dos' ? SAC.c2 || ourlet(SAC.c) : ourlet(SAC.c), { cotes: 5, pas: 18 });
      if (T.doudoune) {
        tour(a, [[0.36, 0.17], [0.356, 0.212], [0.372, 0.226], [0.41, 0.222], [0.43, 0.21], [0.45, 0.222], [0.5, 0.221], [0.52, 0.207], [0.54, 0.217], [0.59, 0.214], [0.61, 0.199], [0.63, 0.206], [0.68, 0.198], [0.7, 0.184], [0.73, 0.184], [0.785, 0.16], [0.82, 0.12], [0.85, 0.105], [0.885, 0.1], [0.89, 0.07]], T.doudoune, { sz: 0.92 }, 26)
          .piece(coussin(THREE, 0.016, 0.42, 0.016, 0.006, 2), T.doudoune2 || '#2f2c30', { y: 0.585, z: 0.199, rx: -0.04, trait: false });
      }
      if (T.echarpe) {
        const E = T.echarpe, E2 = T.echarpe2 || ourlet(E);
        a.piece(new THREE.TorusGeometry(0.118, 0.058, 9, 24), E, { y: 0.838, rx: PI / 2, sz: 0.95 }).ovale(0.055, E, { x: 0.03, y: 0.8, z: 0.172, sy: 0.85, sz: 0.8 }, 10)
          .piece(coussin(THREE, 0.1, 0.23, 0.04, 0.02, 3), E, { x: 0.075, y: 0.685, z: 0.19, rz: 0.16 }).piece(coussin(THREE, 0.092, 0.15, 0.04, 0.02, 3), E, { x: -0.012, y: 0.735, z: 0.187, rz: -0.26 }).piece(coussin(THREE, 0.104, 0.036, 0.044, 0.015, 3), E2, { x: 0.092, y: 0.58, z: 0.19, rz: 0.16, trait: false });
      }
      if (T.appareil) {
        a.piece(coussin(THREE, 0.14, 0.09, 0.055, 0.016, 3), '#3a3a42', { y: 0.63, z: 0.198 }).cylindre(0.034, 0.036, 0.05, 14, '#5a5a66', { y: 0.63, z: 0.235, rx: PI / 2 }).ovale(0.024, '#9fd0e8', { y: 0.63, z: 0.259, sz: 0.3, trait: false }, 10);
        for (const s of [-1, 1]) a.tube([[s * 0.066, 0.66, 0.19], [s * 0.085, 0.75, 0.148], [s * 0.078, 0.83, 0.06], [s * 0.06, 0.85, -0.03]], 0.0075, '#3a3a42', { cotes: 5, pas: 10 });
      }
      return a;
    },
    bras(a, s) {
      if (kimono) {
        // la manche qui pend : large vers le bas, tombante derrière le poignet, sa doublure au bord
        avantBras(THREE, a, s, T.peau, { y0: -0.16 });
        const L = T.col || clairci(T.haut, 0.4);
        return a.piece(profil(THREE, [[0.052, 0.0005], [0.046, 0.026], [0.03, 0.05], [0.005, 0.066], [-0.04, 0.076], [-0.09, 0.09], [-0.14, 0.108], [-0.19, 0.126], [-0.226, 0.136], [-0.24, 0.132], [-0.236, 0.114], [-0.2, 0.05]], 18), T.haut, {
          deformer: (x, y, z) => { const t = doux01(0, -0.24, y); return [x * (1 - 0.4 * t), y - 0.05 * t * (z < 0 ? Math.min(1, -z / 0.12) : 0), z * 1.12 - 0.028 * t]; }, teinte: (x, y, z) => (y < -0.228 && Math.hypot(x / 0.6, z + 0.03) < 0.15 ? L : T.haut),
        });
      }
      const longues = T.manches === 'longues', C = T.doudoune || T.haut, k = T.doudoune ? 1.2 : 1;
      avantBras(THREE, a, s, T.peau, { y0: longues ? -0.2 : -0.1 });
      if (longues || T.doudoune) return tour(a, [[0.052, 0.0005], [0.046, 0.026 * k], [0.03, 0.048 * k], [0.005, 0.061 * k], [-0.03, 0.066 * k], [-0.08, 0.067 * k], [-0.115, 0.066 * k], [-0.135, 0.065 * k], [-0.15, 0.0645 * k], [-0.165, 0.064 * k], [-0.185, 0.063 * k], [-0.215, 0.062 * k], [-0.232, 0.062 * k], [-0.234, 0.066 * k], [-0.254, 0.067 * k], [-0.262, 0.062 * k], [-0.262, 0.045]], C, { teinte: (x, y) => (y < -0.233 ? ourlet(C) : C) }, 13);
      return tour(a, [[0.052, 0.0005], [0.046, 0.026], [0.03, 0.048], [0.005, 0.063], [-0.03, 0.07], [-0.07, 0.073], [-0.112, 0.076], [-0.13, 0.078], [-0.138, 0.074], [-0.138, 0.05]], C, { teinte: (x, y) => (y < -0.112 ? ourlet(C) : C) }, 13);
    },
    tete(a) {
      visage(THREE, a, { peau: T.peau, nez, joue: '#ff9f98', joues: !!T.masque });
      if (T.lunettes && !T.masque) {
        for (const s of [-1, 1]) a.piece(new THREE.TorusGeometry(0.064, 0.008, 5, 20), '#4a3f44', { ...surVisage(s * 0.112, YEUX.y, 0.016), trait: false });
        a.tube([[-0.05, CY + YEUX.y + 0.012, 0.304], [0, CY + YEUX.y + 0.02, 0.316], [0.05, CY + YEUX.y + 0.012, 0.304]], 0.007, '#4a3f44', { cotes: 5, pas: 6 });
      }
      return a;
    },
    /** Ses joues, ses sourcils, sa bouche fermée (dans le repère de la tête) : à part, avec leur os, qu'un visage vivant prend la place de tout cela (visages.js). */
    traits(a) {
      for (const s of [-1, 1]) {
        pommette(a, s, { joue: '#ff9f98', peau: T.peau });
        if (T.sourcils === 'epais') a.ovale(0.05, SO, { ...surVisage(s * 0.112, 0.045, 0), sx: 1, sy: 0.3, sz: 0.14, rz: s * 0.07, trait: false }, 8);
        else a.piece(new THREE.TorusGeometry(0.034, 0.006, 4, 8, PI * 0.6), SO, { ...surVisage(s * 0.114, 0.018, 0.002), rz: PI * 0.2 - s * 0.06, trait: false });
      }
      if (!F.sourit) a.piece(new THREE.TorusGeometry(0.026, 0.006, 4, 9, PI * 0.74), '#b04a42', { ...surVisage(0, -0.138, 0.002), rz: PI * 1.13, sz: 0.6, trait: false });
      return a;
    },
    /** Les yeux (dans le repère de la tête) : ouverts, ils clignent avec leur os ; plissés d'un sourire. */
    yeux(a) {
      for (const s of [-1, 1]) {
        const q = surVisage(s * YEUX.x, YEUX.y, 0.003);
        if (vieux) a.piece(new THREE.TorusGeometry(0.036, 0.0085, 5, 12, PI), '#2a1d20', { ...q, y: q.y - 0.012, sy: 0.8, sz: 0.5, trait: false });
        else a.ovale(0.049, '#2a1d20', { ...q, sx: 0.62, sy: 1.12, sz: 0.2, trait: false }, 12).ovale(0.0105, '#ffffff', { ...surVisage(s * YEUX.x - 0.008, YEUX.y + 0.028, 0.011), sy: 1.25, sz: 0.35, trait: false }, 6);
      }
      return a;
    },
    cheveux(a) {
      const o = { c: CH, clair: clairci(CH, 0.28), taches: false, colonnes: 46, rangs: 9 }, boule = (r, x, y, z, k = {}) => a.ovale(r, CH, { x, y, z, ...k }, 12);
      const N = T.coiffure;
      if (N === 'rase') return a;
      if (N === 'chauve') {
        const ARC = PI * 1.2, PENTE = 0.2, RC = 0.272, Y0 = CY + 0.035, zb = -RC * Math.cos(ARC / 2);
        a.piece(new THREE.TorusGeometry(RC, 0.07, 10, 26, ARC), CH, { y: Y0, rx: PI / 2 - PENTE, rz: -PI / 2 - ARC / 2 });
        for (const s of [-1, 1]) boule(0.07, s * RC * Math.sin(ARC / 2), Y0 + zb * Math.sin(PENTE), zb * Math.cos(PENTE));
        return a.piece(new THREE.SphereGeometry(R * 1.035, 16, 6, PI * 1.11, PI * 0.78, PI * 0.47, PI * 0.24), CH, { y: CY, sx: 1.04 });
      }
      const coupe = N === 'nattes' || N === 'queue' ? COIFFURES.fille : N === 'chignon' ? COIFFURES.attache : [COIFFURES.garcon, COIFFURES.court1, COIFFURES.court2][h % 3];
      chevelure(THREE, a, { ...coupe, ...o, ...(femme && h & 8 ? { raie: -coupe.raie, meches: coupe.meches.map(([x, ...r]) => [-x, ...r]) } : {}) });
      if (N === 'nattes') {
        for (const s of [-1, 1]) {
          a.ovale(0.036, P.ruban, { x: s * 0.296, y: 0.085, z: -0.05 }, 10);
          for (let k = 0; k < 4; k++) boule(0.062 - k * 0.006, s * (0.305 + 0.012 * k), 0.035 - k * 0.068, -0.045 + k * 0.004, { sy: 0.86 });
          a.ovale(0.026, P.ruban, { x: s * 0.35, y: -0.222, z: -0.03, sy: 0.7 }, 8);
          boule(0.036, s * 0.352, -0.255, -0.03, { sy: 1.2 });
        }
      } else if (N === 'queue') {
        // les longs cheveux noués bas sur la nuque : le nœud touche les cheveux, la queue suit le dos
        a.ovale(0.046, P.blanc, { y: 0.03, z: -0.262, sy: 0.75, rx: 0.5 }, 10).piece(new THREE.SphereGeometry(1, 16, 12), CH, {
          deformer: (x, y, z) => { const t = (1 - y) / 2, r = 0.092 * Math.pow(Math.sin(PI * Math.min(1, t ** 0.8)), 0.75) * (1 - 0.25 * t), l = Math.hypot(x, z) || 1; return [(x / l) * r, 0.05 - 0.44 * t, -0.25 - 0.055 * Math.sin(t * 2.4) + 0.05 * t + (z / l) * r * 0.7]; },
          parSommet: (x, y) => [CH, clairci(CH, 0.28), 0.5 * doux01(0.02, -0.05, y) * doux01(-0.2, -0.11, y)],
        });
      } else if (N === 'chignon') a.ovale(0.105, CH, { y: CY + 0.295, z: -0.13, sy: 0.9, parSommet: (x, y) => [CH, clairci(CH, 0.3), 0.6 * doux01(CY + 0.29, CY + 0.38, y)] }, 14).piece(new THREE.TorusGeometry(0.075, 0.016, 5, 16), h & 16 ? P.ruban : CH, { y: CY + 0.245, z: -0.105, rx: PI / 2 - 0.42 });
      return a;
    },
    bouche: (a) => bouche(THREE, a, { l: 0.036, h: 0.038 }),
  };
  F.sourit = h % 5 < 3 && !vieux;
  return F;
}
