// ================================================================
//  Le visage vivant du voyageur (style doux, 2026-12-31, le propriétaire : « Fais en sorte que le personnage ai des expressions du visage »).
//  Deux yeux et leurs éclats, deux sourcils, la bouche (la langue, les dents), les joues : un seul maillage, posé sur la peau et qui l'épouse. Une
//  expression n'est qu'une suite de nombres (EXPRESSIONS) ; on passe de l'une à l'autre en glissant, les sourcils d'abord, puis les yeux, puis la
//  bouche. Ses sommets ne sont recalculés que quand quelque chose bouge (environ 400 : quelques centièmes de milliseconde).
//  Il ne passe pas par les ateliers : ni les ouvriers du chantier (chantier.js) ni la page n'ont à s'accorder sur lui.
//  Trois autres se prêtent aux habitants les plus proches (visages.js, 2027-01-02) : habiller leur donne la peau, les sourcils et la bouche de chacun.
// ================================================================
import { R, CY, YEUX } from './formes.js';

const { sin, cos, sqrt, exp, min, max, abs, PI } = Math;
const serre01 = (x) => min(1, max(0, x)), lisse = (a, b, x) => { const t = serre01((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mele = (a, b, t) => a + (b - a) * t;
/** Le plus petit des deux, sans angle là où ils se croisent (k : sur quelle hauteur) ; et le plus grand. */
const moins = (a, b, k) => { const h = serre01(0.5 + (0.5 * (b - a)) / k); return mele(b, a, h) - k * h * (1 - h); }, plus = (a, b, k) => -moins(-a, -b, k);

/**
 * Le visage au repos : le sourire ouvert des planches. Les yeux : ferme (0 à 1), arc (fermés : 1 en ∩, content ; −1 en ∪, paisible), pince (fermés très fort, en > <),
 * clin (un seul œil fermé), taille, paupiere (elle descend) et fronce (elle descend du côté du nez), pommette (le bas de l'œil remonte), eclat, eclat2 (le deuxième éclat).
 * Les sourcils : haut, pente (+ : le bout du nez descend, décidé ; − : il monte, inquiet), arche, ecart (l'un plus haut que l'autre), trait (leur épaisseur).
 * La bouche : large, ouverte, coins (+ : ils montent), ronde, dents, langue, tire (la langue dehors), biais, onde (elle tremble), basse. Les joues : monte, rouge, gonfle.
 */
const NEUTRE = {
  ferme: 0, arc: 1, pince: 0, clin: 0, taille: 1, paupiere: 0, fronce: 0, pommette: 0, eclat: 1, eclat2: 0,
  haut: 0, pente: 0, arche: 1, ecart: 0, trait: 1,
  large: 0.043, ouverte: 0.044, coins: 1, ronde: 0, dents: 0, langue: 1, tire: 0, biais: 0, onde: 0, basse: 0,
  monte: 0, rouge: 0, gonfle: 0,
};
const de = (o) => ({ ...NEUTRE, ...o });
export const EXPRESSIONS = {
  normal: NEUTRE,
  // (le sourire fermé des habitants qui n'ont pas la bouche ouverte : formes.js, traits)
  clos: de({ large: 0.03, ouverte: 0, coins: 2.1, basse: 0.01 }),
  // le sourire fermé : on se repose, on écoute
  doux: de({ large: 0.036, ouverte: 0, coins: 1.7 }),
  serein: de({ large: 0.034, ouverte: 0, coins: 1.7, paupiere: 0.07, haut: 0.006, monte: 0.25 }),
  joie: de({ taille: 1.04, pommette: 0.15, haut: 0.017, arche: 1.25, large: 0.055, ouverte: 0.062, coins: 1.8, monte: 0.7, rouge: 0.3 }),
  // (les yeux fermés en arc : les noms d'avant, 'content' et 'paisible', postures.js)
  content: de({ ferme: 1, haut: 0.014, arche: 1.2, large: 0.054, ouverte: 0.06, coins: 1.7, monte: 0.8, rouge: 0.35 }),
  tendre: de({ ferme: 1, arc: 0.85, haut: 0.006, pente: -0.12, large: 0.036, ouverte: 0, coins: 2.1, monte: 0.7, rouge: 0.6 }),
  paisible: de({ ferme: 1, arc: -0.75, haut: 0.002, large: 0.026, ouverte: 0, coins: 1.1, trait: 0.9 }),
  rire: de({ ferme: 1, arc: 1.15, haut: 0.022, arche: 1.4, large: 0.061, ouverte: 0.078, coins: 1.9, dents: 0.22, monte: 1, rouge: 0.45 }),
  emerveille: de({ taille: 1.16, eclat: 1.4, eclat2: 1.15, haut: 0.027, arche: 1.45, large: 0.04, ouverte: 0.058, coins: 1.2, ronde: 0.35, monte: 0.3, rouge: 0.5 }),
  surprise: de({ taille: 1.15, eclat: 0.85, haut: 0.032, arche: 1.5, large: 0.026, ouverte: 0.052, coins: 0, ronde: 1, langue: 0.5 }),
  curieux: de({ taille: 1.06, haut: 0.011, ecart: 0.012, pente: 0.03, large: 0.021, ouverte: 0.02, coins: 0.7, ronde: 0.7, langue: 0, biais: 0.2 }),
  attentif: de({ taille: 1.04, haut: 0.01, large: 0.028, ouverte: 0, coins: 1.3 }),
  concentre: de({ paupiere: 0.12, fronce: 0.24, haut: -0.007, pente: 0.26, arche: 0.6, large: 0.022, ouverte: 0, coins: 0.1 }),
  decide: de({ paupiere: 0.08, fronce: 0.42, haut: -0.007, pente: 0.42, arche: 0.5, trait: 1.12, large: 0.04, ouverte: 0, coins: 1.4, biais: 0.5 }),
  ardent: de({ fronce: 0.36, haut: -0.004, pente: 0.4, arche: 0.6, trait: 1.12, large: 0.052, ouverte: 0.056, coins: 1.4, dents: 0.32, monte: 0.3, rouge: 0.3 }),
  effort: de({ ferme: 1, pince: 1, haut: -0.009, pente: 0.42, arche: 0.5, trait: 1.1, large: 0.041, ouverte: 0.032, coins: -0.3, dents: 1, langue: 0, rouge: 0.8, monte: 0.6 }),
  course: de({ haut: 0.002, pente: 0.2, arche: 0.8, fronce: 0.12, large: 0.045, ouverte: 0.06, coins: 1.2, rouge: 0.5, monte: 0.2 }),
  essouffle: de({ paupiere: 0.1, fronce: -0.14, haut: 0.012, pente: -0.34, large: 0.034, ouverte: 0.056, coins: 0.2, ronde: 0.6, rouge: 0.95 }),
  gene: de({ paupiere: 0.05, fronce: -0.1, haut: 0.012, pente: -0.4, arche: 0.8, large: 0.036, ouverte: 0, coins: 0.6, onde: 1.3, rouge: 1.05 }),
  inquiet: de({ taille: 1.05, eclat: 1.1, haut: 0.015, pente: -0.45, arche: 0.7, large: 0.028, ouverte: 0.02, coins: -1.3, ronde: 0.2, langue: 0 }),
  triste: de({ paupiere: 0.2, fronce: -0.36, eclat: 1.25, eclat2: 0.8, haut: 0.01, pente: -0.58, arche: 0.6, large: 0.03, ouverte: 0, coins: -2, basse: 0.003 }),
  peur: de({ taille: 1.15, eclat: 0.7, haut: 0.029, pente: -0.5, arche: 0.8, large: 0.042, ouverte: 0.036, coins: -0.9, onde: 0.9, dents: 0.4, langue: 0 }),
  boude: de({ paupiere: 0.18, fronce: 0.26, haut: -0.004, pente: 0.32, arche: 0.6, large: 0.022, ouverte: 0, coins: -1.9, gonfle: 1, rouge: 0.6 }),
  fatigue: de({ paupiere: 0.42, haut: 0.009, pente: -0.2, arche: 0.8, eclat: 0.85, large: 0.026, ouverte: 0, coins: 0.2 }),
  baille: de({ ferme: 1, arc: -0.25, haut: 0.024, pente: -0.34, large: 0.036, ouverte: 0.088, coins: 0, ronde: 1, rouge: 0.4, monte: 0.5, basse: 0.017 }),
  froid: de({ paupiere: 0.06, pommette: 0.08, haut: 0.008, pente: -0.42, arche: 0.7, large: 0.038, ouverte: 0.02, coins: -0.2, onde: 1.2, dents: 1, langue: 0, rouge: 1.1 }),
  // (il croque ; il boit)
  mord: de({ taille: 1.03, haut: 0.013, arche: 1.2, large: 0.04, ouverte: 0.074, coins: 0.5, ronde: 0.55, monte: 0.3, rouge: 0.35 }),
  boit: de({ ferme: 1, arc: -0.55, haut: 0.008, large: 0.022, ouverte: 0.026, coins: 0.2, ronde: 1, langue: 0, monte: 0.3, rouge: 0.4 }),
  // (il appelle, les mains en porte-voix)
  crie: de({ taille: 1.02, haut: 0.018, pente: -0.08, arche: 1.2, large: 0.04, ouverte: 0.085, coins: 0.3, ronde: 0.75, rouge: 0.5, monte: 0.3, basse: 0.004 }),
  vent: de({ ferme: 0.9, arc: 0.45, haut: -0.006, pente: 0.24, arche: 0.6, large: 0.03, ouverte: 0, coins: 0.1, onde: 0.5 }),
  savoure: de({ ferme: 1, arc: 1, haut: 0.017, pente: -0.12, arche: 1.2, large: 0.038, ouverte: 0, coins: 2.2, monte: 0.9, rouge: 0.75, gonfle: 0.4 }),
  mache: de({ large: 0.024, ouverte: 0, coins: 0.9, gonfle: 1, monte: 0.2, rouge: 0.3, haut: 0.006 }),
  clin: de({ clin: 1, taille: 1.04, haut: 0.012, ecart: 0.011, large: 0.05, ouverte: 0.05, coins: 1.7, biais: 0.6, monte: 0.7, rouge: 0.3 }),
  taquin: de({ clin: 1, haut: 0.01, ecart: 0.009, large: 0.041, ouverte: 0, coins: 1.8, tire: 1, monte: 0.7, rouge: 0.35 }),
  malin: de({ paupiere: 0.18, fronce: 0.28, haut: 0.0, pente: 0.28, ecart: 0.01, large: 0.04, ouverte: 0, coins: 1.5, biais: 1.1 }),
};
const CLES = Object.keys(NEUTRE), RYTHME = Object.fromEntries(CLES.map((k) => [k, /^(haut|pente|arche|ecart|trait)$/.test(k) ? 17 : /^(monte|rouge|gonfle)$/.test(k) ? 7 : /^(ferme|pince|clin)$/.test(k) ? 22 : 13]));
/** Celles qu'on choisit pour une photo (photo.js). */
export const POUR_PHOTO = ['joie', 'rire', 'clin', 'emerveille', 'surprise', 'tendre', 'decide', 'taquin', 'gene', 'boude', 'triste', 'paisible'];

// ---------------------------------------------------------------- Les formes
const COLS = 16, RANGS = 3, OEIL = (COLS + 1) * (RANGS + 1), ROND = 12, ECLAT = ROND + 1, SCOLS = 10, SOURCIL = (SCOLS + 1) * 3, BCOLS = 18, BOUCHE = (BCOLS + 1) * 3, LCOLS = 12, LANGUE = (LCOLS + 1) * 3, DENTS = (LCOLS + 1) * 2, JR = 16, JOUE = 1 + JR * 3;
const ROUGEUR = '#ff6a6b';

/** Les yeux d'un ancien, plissés d'un sourire : ils ne s'ouvrent que pour ces expressions-là. */
const GRANDS_YEUX = new Set(['surprise', 'emerveille', 'peur']);

/**
 * Le visage d'un voyageur, à accrocher à sa tête. o : { fille, peau (la couleur de sa peau), sourcils, joue, materiel,
 * os : il suit cet os d'un squelette qu'on lui donnera (les habitants, faits d'un seul maillage : même matière et même point d'ombre que leur tête) }.
 */
export function creerVisage(THREE, { fille, peau, sourcils, joue = '#ff9f98', noir = '#2a1d20', eclat = '#ffffff', fonce = '#8c2f38', langue = '#f2918f', dents = '#fffaf2', materiel, os = -1 }) {
  const total = 2 * (OEIL + 2 * ECLAT + SOURCIL + JOUE) + BOUCHE + LANGUE + DENTS;
  const P = new Float32Array(total * 3), N = new Float32Array(total * 3), C = new Float32Array(total * 3), index = [];
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, JOUES = rgb(joue), ROUGE = rgb(ROUGEUR);
  const debut = {};
  let n = 0, PEAU = rgb(peau);
  const grille = (nom, cols, rangs, c) => {
    debut[nom] = n;
    for (let j = 0; j < cols; j++) for (let k = 0; k < rangs; k++) { const a = n + j * (rangs + 1) + k, b = a + rangs + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    const nb = (cols + 1) * (rangs + 1), v = rgb(c);
    for (let i = 0; i < nb; i++) C.set(v, (n + i) * 3);
    n += nb;
  };
  const rond = (nom, anneaux, tour, c) => {
    debut[nom] = n;
    for (let j = 0; j < tour; j++) {
      const j1 = (j + 1) % tour;
      index.push(n, n + 1 + j, n + 1 + j1);
      for (let k = 1; k < anneaux; k++) { const a = n + 1 + (k - 1) * tour, b = a + tour; index.push(a + j, b + j, a + j1, b + j, b + j1, a + j1); }
    }
    const nb = 1 + anneaux * tour, v = rgb(c);
    for (let i = 0; i < nb; i++) C.set(v, (n + i) * 3);
    n += nb;
  };
  for (const s of [0, 1]) { rond(`joue${s}`, 3, JR, joue); grille(`oeil${s}`, COLS, RANGS, noir); rond(`eclat${s}`, 1, ROND, eclat); rond(`eclatB${s}`, 1, ROND, eclat); }
  grille('bouche', BCOLS, 2, fonce); grille('langue', LCOLS, 2, langue); grille('dents', LCOLS, 1, dents);
  for (const s of [0, 1]) grille(`sourcil${s}`, SCOLS, 2, sourcils);

  /** Le sommet i au point (x, y) du visage (depuis le milieu de la tête), à haut au-dessus de la peau ; tx, ty : la pente du relief. La peau : formes.js, visage. */
  const poser = (i, x, y, haut, tx = 0, ty = 0) => {
    const Y = y < 0 ? y / 0.985 : y, h = Y / R, j = exp(-(((h + 0.36) / 0.3) ** 2)), kx = 1.035 + 0.05 * j - (h < -0.55 ? 0.08 * lisse(0.55, 1, -h) : 0), X = x / kx, Z = sqrt(max(1e-5, R * R - X * X - Y * Y)), kz = 1 + 0.018 * j;
    const nx = X / R / kx, ny = Y / R, nz = Z / R / kz, l = 1 / sqrt(nx * nx + ny * ny + nz * nz), q = i * 3;
    P[q] = x + nx * l * haut; P[q + 1] = CY + y + ny * l * haut; P[q + 2] = Z * kz + nz * l * haut;
    let ax = nx * l + tx, ay = ny * l + ty, az = nz * l; const L = 1 / sqrt(ax * ax + ay * ay + az * az);
    N[q] = ax * L; N[q + 1] = ay * L; N[q + 2] = az * L;
  };

  const oeil = (s, e, vu) => {
    const cote = s ? 1 : -1, cx = cote * YEUX.x + vu.x, cy = YEUX.y + vu.y, plat = sqrt(1 - (cx / R) ** 2), i0 = debut[`oeil${s}`];
    const clin = cote < 0 ? e.clin : 0, vraiFerme = max(e.ferme, clin), ferme = max(vraiFerme, vu.cligne), arc = mele(-0.12, clin > e.ferme ? 1 : e.arc, vraiFerme), pince = e.pince;
    const w = 0.031 * e.taille, H = 0.056 * e.taille;
    // (les paupières : celle du haut descend, d'un bloc ou du côté du nez ; celle du bas remonte avec la joue)
    const plafond = (u) => H * (1 - 1.5 * e.paupiere + 0.62 * e.fronce * (u * cote) - 0.62 * abs(e.fronce)), plancher = (u) => H * (-1 + 1.35 * e.pommette * (1 - 0.35 * u * u));
    for (let j = 0; j <= COLS; j++) {
      const a = (j / COLS) * PI, u = -cos(a), v = sin(a), bout = v ** 0.45;
      // ouvert : un ovale, coupé par les paupières (le coin de la coupe s'arrondit)
      let ht = H * v, bs = -H * v;
      if (e.paupiere || e.fronce) ht = moins(ht, plafond(u), 0.018 * v + 1e-4); if (e.pommette) bs = plus(bs, plancher(u), 0.03 * v + 1e-4);
      if (ht < bs) ht = bs = (ht + bs) / 2;
      // fermé : un trait épais, le long d'un arc, ou de deux barres en pointe vers le nez
      const t = u * 1.32, ox = 0.0365 * sin(t), oy = -0.0135 * arc + 0.0315 * arc * cos(t) - 0.002, dx = 0.0365 * cos(t), dy = -0.0315 * arc * sin(t);
      let fx = ox, fy = oy, gx = dx, gy = dy;
      if (pince > 0.001) {
        const c = -cote, px = c * (0.026 - 0.054 * abs(u) ** 1.15), py = -0.026 * u, qx = -c * 0.062 * (u < 0 ? -1 : 1) * abs(u) ** 0.15, qy = -0.026;
        fx = mele(ox, px, pince); fy = mele(oy, py, pince); gx = mele(dx, qx, pince); gy = mele(dy, qy, pince);
      }
      const gl = 1 / (sqrt(gx * gx + gy * gy) || 1), ex = 0.0086 * bout;
      for (let k = 0; k <= RANGS; k++) {
        const r = 1 - (2 * k) / RANGS, X0 = w * u, Y0 = mele(bs, ht, 1 - k / RANGS), X1 = fx - gy * gl * ex * r, Y1 = fy + gx * gl * ex * r;
        const X = mele(X0, X1, ferme), Y = mele(Y0, Y1, ferme), dome = mele(0.0098 * sqrt(max(0, 1 - u * u)) * sqrt(max(0, 1 - r * r * 0.92)), 0.0066 * sqrt(max(0, 1 - r * r * 0.85)) * bout, ferme);
        poser(i0 + j * (RANGS + 1) + k, cx + X * plat, cy + Y, 0.0022 + dome, u * 0.5 * (1 - ferme), r * 0.5);
      }
    }
    // les éclats : jamais hors de l'œil ouvert
    const eclats = (nom, ex, ey, rx, ry, k) => {
      const i = debut[nom], u = min(0.9, abs(ex) / w), v = sqrt(1 - u * u), ht = min(H * v, plafond(ex / w)), bs = max(-H * v, plancher(ex / w)), place = max(0, ht - bs) * 0.5;
      const g = k * (1 - serre01(ferme * 1.6)), a = min(ry * g, place * 0.62), b = rx * g * (ry * g > 0 ? min(1, (a / (ry * g)) * 1.25) : 0), y = max(bs + a * 1.25, min(ht - a * 1.25, ey));
      poser(i, cx + ex * plat, cy + y, 0.0134);
      for (let j = 0; j < ROND; j++) { const f = (j / ROND) * 2 * PI; poser(i + 1 + j, cx + (ex + b * cos(f)) * plat, cy + y + a * sin(f), 0.0132); }
    };
    eclats(`eclat${s}`, -0.008 * e.taille + vu.x * 0.25, 0.028 * e.taille, 0.0105, 0.0131, e.eclat);
    eclats(`eclatB${s}`, 0.0105 * e.taille + vu.x * 0.25, -0.026 * e.taille, 0.0064, 0.0078, e.eclat2);
  };

  // (le garçon : au-dessus de l'œil ; la fille : juste sous sa frange, plus fins)
  let S = { haut: fille ? 0.003 : 0.026, long: fille ? 0.029 : 0.033, ep: fille ? 0.0046 : 0.0062, leve: fille ? 0.62 : 1, arche: 1, pente: 0 };
  const sourcil = (s, e) => {
    const cote = s ? 1 : -1, cx = cote * YEUX.x, cy = S.haut + e.haut * S.leve + (cote > 0 ? e.ecart : -0.3 * e.ecart), i0 = debut[`sourcil${s}`], a = (e.pente + S.pente) * cote, ca = cos(a), sa = sin(a), plat = sqrt(1 - (cx / R) ** 2);
    for (let j = 0; j <= SCOLS; j++) {
      const b = (j / SCOLS) * PI, u = -cos(b), v = sin(b), x = S.long * u, y = 0.0125 * e.arche * S.arche * (1 - u * u) - 0.005, ep = S.ep * e.trait * v ** 0.5 * (1 - 0.22 * u * cote);
      for (let k = 0; k <= 2; k++) { const r = 1 - k, Y = y + ep * r; poser(i0 + j * 3 + k, cx + (x * ca - Y * sa) * plat, cy + x * sa + Y * ca, 0.002 + 0.0062 * (1 - r * r) * v ** 0.5, 0, r * 0.45); }
    }
  };

  // la bouche : deux lèvres (haute, basse) ; fermée, un trait ; la langue au fond, les dents en haut
  const BY = -0.146;
  const levres = (e, u) => {
    const v = sqrt(max(0, 1 - u * u)), c = 0.0052 * e.coins * (u * u * 1.5 - 0.5) + 0.0042 * e.biais * u - 0.0034 * e.onde * sin(u * 8.2) * (1 - 0.4 * u * u), ep = 0.0046 * v ** 0.5 * (1 - 0.3 * serre01(e.ouverte * 30));
    return [BY - e.basse + c + ep + e.ronde * e.ouverte * 0.42 * v, BY - e.basse + c - ep - e.ouverte * (1 - 0.42 * e.ronde) * mele(v ** 0.72, v, e.ronde)];
  };
  const bouche = (e) => {
    const l = e.large, i0 = debut.bouche;
    for (let j = 0; j <= BCOLS; j++) {
      const u = -cos((j / BCOLS) * PI), [ht, bs] = levres(e, u);
      for (let k = 0; k <= 2; k++) poser(i0 + j * 3 + k, l * u, mele(ht, bs, k / 2), 0.0026 + (k === 1 ? 0.0006 : 0));
    }
    // (la langue : le bas de la bouche ouverte ; tirée, elle dépasse de la lèvre)
    const i1 = debut.langue, lt = e.tire * 0.019, ll = mele(0.74 * l, 0.0185, e.tire), dx = e.tire * 0.004, ouverte = e.langue * lisse(0.012, 0.03, e.ouverte);
    for (let j = 0; j <= LCOLS; j++) {
      const f = -cos((j / LCOLS) * PI), v = sqrt(max(0, 1 - f * f)), x = ll * f + dx, u = max(-1, min(1, x / l)), [ht, bs] = levres(e, u);
      const b = mele(bs + 0.0022 + (1 - v) * 0.004, bs + 0.004 - (0.007 + lt) * v ** 0.75, e.tire), t = mele(min(ht - 0.002, b + e.ouverte * 0.46 * v * ouverte), bs + 0.0035, e.tire), k = max(ouverte, e.tire);
      for (let q = 0; q <= 2; q++) poser(i1 + j * 3 + q, x, mele(b, t, 1 - q / 2) * 1, k < 0.02 ? -0.01 : 0.0044 + 0.0036 * e.tire * v + (q === 1 ? 0.0012 : 0), 0, (1 - q) * 0.3 * e.tire);
    }
    const i2 = debut.dents, d = e.dents * lisse(0.004, 0.012, e.ouverte);
    for (let j = 0; j <= LCOLS; j++) {
      const f = -cos((j / LCOLS) * PI), u = f * 0.86, [ht, bs] = levres(e, u), g = 0.0042 * sqrt(max(0, 1 - f * f * 0.8)), t = ht - g, b = max(bs + g, t - (ht - bs) * d);
      poser(i2 + j * 2, l * u, max(t, b), d < 0.02 ? -0.01 : 0.005); poser(i2 + j * 2 + 1, l * u, min(t, b), d < 0.02 ? -0.01 : 0.005);
    }
  };

  // les joues : un rond rose fondu dans la peau, qui monte avec le sourire, rougit, se gonfle
  const joues = (s, e) => {
    const cote = s ? 1 : -1, g = max(0, e.gonfle), cx = cote * (0.178 + 0.004 * g), cy = -0.135 + 0.011 * e.monte, plat = sqrt(1 - (cx / R) ** 2) * 1.24, i0 = debut[`joue${s}`], rx = 0.053 + 0.011 * g + 0.004 * e.rouge, ry = 0.0365 + 0.017 * g + 0.004 * e.rouge, r1 = min(1, e.rouge);
    const teinte = (i, t) => { for (let q = 0; q < 3; q++) { const c = mele(JOUES[q], ROUGE[q], 0.62 * r1); C[i * 3 + q] = mele(c, PEAU[q], t * mele(0.9, 0.82, r1)); } };
    poser(i0, cx, cy, 0.0045 + 0.024 * g); teinte(i0, 0);
    for (let k = 1; k <= 3; k++) {
      const r = k / 3, h = (0.0065 + 0.024 * g) * (1 - r * r) - 0.002;
      for (let j = 0; j < JR; j++) { const f = (j / JR) * 2 * PI, i = i0 + 1 + (k - 1) * JR + j; poser(i, cx + rx * r * cos(f) * plat, cy + ry * r * sin(f), h, cos(f) * r * (0.12 + 0.7 * g) * (r < 1 ? 1 : 0), sin(f) * r * (0.12 + 0.7 * g) * (r < 1 ? 1 : 0)); teinte(i, lisse(0.3, 1, r)); }
    }
  };

  const geo = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(P, 3), aN = new THREE.BufferAttribute(N, 3), aC = new THREE.BufferAttribute(C, 3);
  geo.setAttribute('position', aP); geo.setAttribute('normal', aN); geo.setAttribute('color', aC); geo.setIndex(index);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, CY, 0.12), 0.3);
  if (os >= 0) {
    const I = new Uint16Array((P.length / 3) * 4), W = new Float32Array(I.length);
    for (let i = 0; i < I.length; i += 4) { I[i] = os; W[i] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  }
  const objet = os >= 0 ? new THREE.SkinnedMesh(geo, materiel) : new THREE.Mesh(geo, materiel);
  objet.receiveShadow = objet.castShadow = false;

  // ---------------------------------------------------------------- La vie
  // e : ce qui est affiché ; cible : l'expression voulue ; reaction : celle d'un instant, qui passe devant le fond ; vu : où vont les yeux, et la paupière qui cligne
  const e = { ...NEUTRE }, dessine = { ...NEUTRE }, vu = { x: 0, y: 0, cligne: 0 }, dit = { x: 9, y: 9, cligne: 9 };
  let fond = 'normal', impose = null, reaction = null, reste = 0, geste = null, machoire = null, lx = 0, ly = 0, plisse = 0, prochain = 1 + Math.random() * 3, clignement = -1, encore = 0, saut = false, t = 0;
  // (un habitant : ancien, ses yeux plissés ; petite, sa bouche un peu plus petite ; parole : la bouche qui parle, de 0 à 1, ou null)
  let ancien = false, petite = 1, parole = null;
  const dessiner = () => {
    for (const s of [0, 1]) { joues(s, e); oeil(s, e, vu); sourcil(s, e); }
    bouche(e);
    aP.needsUpdate = aN.needsUpdate = aC.needsUpdate = true;
    Object.assign(dessine, e); Object.assign(dit, vu);
  };
  dessiner();

  const V = {
    objet,
    /** L'expression du moment (ce qu'il fait, le temps qu'il fait) : elle dure tant qu'on n'en donne pas une autre. */
    fond(nom) { fond = EXPRESSIONS[nom] ? nom : 'normal'; },
    /** Une réaction, pendant duree secondes : elle passe devant le fond, pas devant un geste qui a son visage (sauf avant). net : sans glisser. */
    jouer(nom, duree = 1.6, { net = false } = {}) { if (nom && !EXPRESSIONS[nom]) return; reaction = nom; reste = duree; if (net) saut = true; },
    /** L'expression choisie pour une photo : elle passe devant tout ; null : plus rien. */
    imposer(nom) { impose = EXPRESSIONS[nom] ? nom : null; },
    /** Le visage d'un geste (postures.js), donné à chaque image ; null : le geste n'en a pas. */
    geste(nom) { geste = EXPRESSIONS[nom] ? nom : null; },
    /** La mâchoire d'un geste (il mord) : la bouche de son expression, multipliée de côté et en hauteur. Pour cette image. */
    machoire(l, h) { machoire = [l, h]; },
    /** Où vont ses yeux : de côté et en hauteur (−1 à 1). */
    regarder(x, y) { lx = x; ly = y; },
    /** Il parle : sa bouche s'ouvre de k (0 à 1), sur l'expression du moment ; null : il se tait. */
    parler(k) { parole = k; },
    /** Le visage d'un autre (visages.js) : { peau, sourcils, levres, trait : ses sourcils { haut, long, ep, leve, arche, pente }, ancien, bouche }, tout de suite, avec l'expression nom. */
    habiller(q, nom) {
      const peindre = (ou, nb, c) => { for (let i = 0; i < nb; i++) C.set(c, (debut[ou] + i) * 3); };
      PEAU = rgb(q.peau); S = q.trait; ancien = !!q.ancien; petite = q.bouche || 1;
      for (const s of [0, 1]) peindre(`sourcil${s}`, SOURCIL, rgb(q.sourcils));
      peindre('bouche', BOUCHE, rgb(q.levres || fonce));
      fond = nom; impose = reaction = geste = machoire = parole = null; lx = ly = plisse = 0; vu.x = vu.y = vu.cligne = 0; clignement = -1; prochain = 1.2 + Math.random() * 3; saut = true;
      V.maj(0); dessiner();
    },
    /** Les yeux qui se plissent (0 à 1) : une bourrasque. */
    plisser(k) { plisse = k; },
    get nom() { return impose || geste || reaction || fond; },
    /** Une réaction est-elle en cours ? (une petite ne remplace pas une grande) */
    get occupe() { return !!reaction; },
    maj(dt) {
      t += dt;
      if (reaction && (reste -= dt) <= 0) reaction = null;
      const nom = V.nom, c = EXPRESSIONS[nom];
      let bouge = 0;
      for (const k of CLES) {
        let v = c[k];
        if (ancien && !GRANDS_YEUX.has(nom)) { if (k === 'ferme') v = 1; else if (k === 'arc' && !c.ferme) v = 1.15; else if (k === 'clin' || k === 'paupiere' || k === 'pommette') v = 0; }
        if (petite !== 1 && (k === 'large' || k === 'ouverte')) v *= petite;
        if (parole !== null) { if (k === 'ouverte') v = max(0, 0.5 * v * parole + 0.034 * parole); else if (k === 'large') v = mele(max(v, 0.028), 0.03, 0.45 * parole); else if (k === 'ronde') v = mele(v, 0.45, 0.5 * parole); else if (k === 'dents') v = max(v, 0.25 * parole); }
        if (machoire) { if (k === 'large') v *= machoire[0]; else if (k === 'ouverte') v *= machoire[1]; }
        if (plisse > 0.01 && k === 'ferme' && !c.ferme) v = 0.62 * plisse;
        // (ce qui respire, tremble, bâille)
        if (nom === 'essouffle' && k === 'ouverte') v *= 0.72 + 0.4 * sin(t * 7.5);
        else if ((nom === 'froid' || nom === 'peur') && k === 'biais') v = 0.5 * sin(t * 34);
        else if (nom === 'rire' && k === 'ouverte') v *= 0.86 + 0.16 * sin(t * 13);
        else if (nom === 'mache') { if (k === 'biais') v = 0.9 * sin(t * 11); else if (k === 'basse') v = 0.003 + 0.003 * sin(t * 22); }
        const p = e[k], a = saut || dt <= 0 && saut ? v : p + (v - p) * (1 - exp(-dt * ((machoire || parole !== null) && (k === 'large' || k === 'ouverte') ? 30 : RYTHME[k])));
        e[k] = abs(a - v) < 1e-5 ? v : a;
        const f = k === 'large' || k === 'ouverte' || k === 'haut' || k === 'ecart' || k === 'basse' ? 25 : 1;
        bouge = max(bouge, abs(e[k] - dessine[k]) * f);
      }
      // les paupières qui clignent : fermées en 0,07 s, rouvertes en 0,12 ; deux fois de suite de temps en temps ; plus lentes quand il a sommeil
      const lent = 1 + 1.6 * e.paupiere;
      prochain -= dt;
      if (prochain <= 0) { clignement = 0; if (encore) encore = 0; else encore = Math.random() < 0.18 ? 1 : 0; prochain = encore ? 0.26 : 2.2 + Math.random() * 3.4; }
      if (clignement >= 0) { clignement += dt / lent; vu.cligne = clignement < 0.07 ? clignement / 0.07 : clignement < 0.1 ? 1 : max(0, 1 - (clignement - 0.1) / 0.12); if (clignement > 0.22) { clignement = -1; vu.cligne = 0; } }
      const kr = saut ? 1 : 1 - exp(-dt * 16);
      vu.x += (0.013 * lx - vu.x) * kr; vu.y += (0.01 * ly - vu.y) * kr;
      machoire = null; saut = false;
      if (bouge > 0.004 || abs(vu.x - dit.x) + abs(vu.y - dit.y) > 0.0003 || vu.cligne !== dit.cligne) dessiner();
    },
  };
  return V;
}

// ---------------------------------------------------------------- L'humeur : quel visage, à quel moment
/** Le visage de chaque geste qui ne le dit pas lui-même (postures.js, personnages.js : poseGeste) : [à partir de quelle seconde, l'expression]… ; une réaction passe devant. */
const VISAGE_DU_GESTE = {
  parler: [[0, 'attentif'], [2.4, 'normal'], [6, 'doux']], regarder: [[0, 'curieux'], [1.1, 'emerveille'], [4.2, 'joie'], [8, 'serein']], lire: [[0, 'concentre'], [3.4, 'attentif'], [6, 'concentre']],
  ecouter: [[0, 'curieux'], [1.8, 'tendre'], [5, 'attentif'], [8, 'tendre']], toucher: [[0, 'curieux'], [0.5, 'joie']], tamponner: [[0, 'concentre'], [0.5, 'decide'], [0.8, 'joie']],
  lancer: [[0, 'decide'], [0.3, 'ardent'], [0.6, 'attentif'], [0.95, 'joie']], offrir: [[0, 'doux'], [0.9, 'tendre']], creuser: [[0, 'concentre'], [1.4, 'ardent'], [2.6, 'concentre'], [4, 'effort']],
  sonner: [[0, 'concentre'], [0.26, 'effort'], [0.66, 'joie']], appeler: [[0, 'surprise'], [0.45, 'crie'], [1.2, 'joie']], laver: [[0, 'concentre'], [1.2, 'doux']], saisen: [[0, 'concentre'], [0.6, 'attentif'], [0.95, 'doux']],
  victoire: [[0, 'rire']], saut: [[0, 'joie']], salut: [[0, 'paisible']], coeur: [[0, 'tendre']], coucou: [[0, 'joie']], kokiriko: [[0, 'joie'], [4, 'content'], [6, 'joie']], washi: [[0, 'concentre'], [3, 'doux']],
  planche: [[0, 'ardent']], grimper: [[0, 'decide'], [1.6, 'ardent'], [3.2, 'essouffle']], baguettes: [[0, 'concentre'], [0.35, 'joie']], boire: [[0, 'doux'], [0.8, 'savoure'], [2.5, 'tendre']],
};
/** À l'arrêt : ce qui lui passe par la tête, dans le désordre : [l'expression, combien de temps]. */
const REVERIES = [['doux', 4.5], ['normal', 4], ['serein', 5], ['curieux', 2.2], ['joie', 1.8], ['doux', 6], ['attentif', 2.4]];

/** L'humeur d'un voyageur : à chaque image, d'après ce qu'il fait et le temps qu'il fait, le fond de son visage (figure : creerVisage) et où vont ses yeux. */
export function creerHumeur(figure) {
  let amuse = 0, arret = 0, course = 0, souffle = 0, reverie = 0, suite = 1, marche = 0, sommeil = 8, frisson = 5, mouille = false, neige = false;
  const lire = (liste, t) => { let nom = liste[0][1]; for (const [d, v] of liste) if (t >= d) nom = v; return nom; };
  /**
   * m : { vitesse, assis, cheval, danse, tDanse, geste, tGeste, rame, lourd (la neige, le sable), rafale (0 à 1), sourire, yeux ([de côté, en hauteur] : ce qu'il regarde avant que sa tête y soit),
   * air : { pluie, neige, froid, nuit } (vie.js) ou null }.
   */
  return (dt, m) => {
    const air = m.air, vite = m.vitesse > 4.4, immobile = m.vitesse < 0.25 && !m.danse && !m.geste && m.rame === null;
    course = vite ? course + dt : max(0, course - dt * 0.7);
    // (une longue course : il reprend son souffle)
    if (!vite && course > 7 && souffle <= 0) { souffle = min(5, course * 0.35); course = 0; }
    souffle = vite ? 0 : max(0, souffle - dt);
    arret = immobile ? arret + dt : 0;
    marche = m.vitesse > 0.4 && !vite ? marche + dt : 0;
    amuse = m.sourire ? amuse + dt : 0;
    let nom = 'normal';
    if (m.geste) nom = VISAGE_DU_GESTE[m.geste] ? lire(VISAGE_DU_GESTE[m.geste], m.tGeste) : 'normal';
    else if (m.danse) { const b = m.tDanse % 16; nom = b < 6 ? 'joie' : b < 8 ? 'content' : b < 13 ? 'joie' : 'clin'; }
    else if (m.rame !== null) nom = sin(m.rame) < -0.2 ? 'ardent' : 'course';
    // (une rencontre : il n'en revient pas, puis il sourit)
    else if (m.sourire) nom = amuse < 1.6 ? 'emerveille' : amuse % 6 < 4 ? 'joie' : 'content';
    else if (m.cheval) nom = 'joie';
    else if (m.rafale > 0.35) nom = 'vent';
    else if (vite) nom = course > 14 ? 'essouffle' : course > 0.35 ? 'course' : 'joie';
    else if (souffle > 0) nom = 'essouffle';
    else if (m.vitesse > 0.4) nom = m.lourd ? 'ardent' : air?.pluie > 0.25 ? 'gene' : marche % 17 > 12 ? 'doux' : 'normal';
    else if (arret > 1.5) {
      if ((reverie -= dt) <= 0) { suite = (suite + 1 + Math.floor(Math.random() * (REVERIES.length - 1))) % REVERIES.length; reverie = REVERIES[suite][1] * (0.75 + Math.random() * 0.5); }
      nom = REVERIES[suite][0];
      // (assis : il se laisse aller, il ferme les yeux un moment)
      if (m.assis) nom = arret % 19 > 14 ? 'paisible' : arret % 19 > 9 ? 'normal' : 'serein';
      if (air?.pluie > 0.25) nom = 'gene';
      // (le soir, ou s'il attend longtemps : il bâille, puis ses yeux se ferment à demi)
      if (arret > (air?.nuit > 0.5 ? 14 : 38)) {
        if ((sommeil -= dt) <= 0) sommeil = 24 + Math.random() * 14;
        nom = sommeil > 21.6 && sommeil < 24 ? 'baille' : sommeil < 3 || sommeil > 13 ? 'fatigue' : nom;
      }
    }
    // (le froid : il frissonne de temps en temps)
    if (air?.froid && !m.geste && !m.danse && !vite && (frisson -= dt) <= 0) { frisson = 16 + Math.random() * 16; figure.jouer('froid', 2.4); }
    // (les premières gouttes, les premiers flocons)
    if (air && dt > 0) {
      const p = air.pluie > 0.12, n = air.neige > 0.12;
      if (p && !mouille) figure.jouer('surprise', 1.5);
      if (n && !neige) figure.jouer('emerveille', 3);
      mouille = p || (mouille && air.pluie > 0.03); neige = n || (neige && air.neige > 0.03);
    }
    figure.fond(nom);
    figure.plisser(m.rafale > 0.05 ? m.rafale : air?.pluie > 0.25 && !m.geste ? 0.3 * air.pluie : 0);
    figure.regarder(max(-1, min(1, m.yeux[0])), max(-1, min(1, m.yeux[1])));
    figure.maj(dt);
  };
}
