// ================================================================
//  Ce qu'on mange, ce qu'on boit, ce qu'on trouve (2026-12-30). Le propriétaire : « manger avec le vrai objet dans la main », « quand on ramasse un objet, une animation avec l'objet ».
//  Chaque chose est modelée pour de vrai, d'une seule peau (une bouchée creuse la peau, on voit le dedans : la pâte de haricot, le jaune de l'œuf), et faite la première fois qu'on s'en sert.
//  creerProvisions(THREE, ctx).repas(id) : ce que veut le geste « manger » ou « baguetter » (postures.js) ; .objet(id) : une trouvaille, un cadeau, posé sur sa base.
//  Le repère d'un aliment : en mètres, y vers le haut ; un aliment est un peu plus grand que le vrai, à la mesure des petites mains et de la grosse tête du voyageur.
// ================================================================
import { coussin, profil } from './formes.js';

const { sin, cos, PI, abs, hypot, sqrt, atan2, max, min } = Math;
const lisse = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const alea = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

/** Une peau où l'on a mordu : chaque point trop près d'une bouchée [x, y, z, rayon] recule, vers le cœur c, jusqu'au creux de la bouchée (le bord des dents : un peu ondulé). */
function mordre(c, bouchees) {
  const coeur = typeof c === 'function' ? c : () => c;
  const f = (x, y, z) => {
    const [cx, cy, cz] = coeur(x, y, z), dx = x - cx, dy = y - cy, dz = z - cz, a = dx * dx + dy * dy + dz * dz;
    let t = 1;
    for (const [bx, by, bz, r0] of bouchees) {
      const r = r0 * (1 + 0.035 * sin(9 * atan2(x - bx, z - bz + 0.0001))), ex = cx - bx, ey = cy - by, ez = cz - bz;
      const b = ex * dx + ey * dy + ez * dz, k = ex * ex + ey * ey + ez * ez - r * r, d = b * b - a * k;
      if (d > 0 && k > 0) { const q = (-b - sqrt(d)) / a; if (q > 0 && q < t) t = q; }
    }
    return t < 1 ? [cx + dx * t, cy + dy * t, cz + dz * t] : [x, y, z];
  };
  /** Ce point est-il au creux d'une bouchée ? */
  f.dedans = (x, y, z) => bouchees.some(([bx, by, bz, r]) => hypot(x - bx, y - by, z - bz) < r * 1.045);
  return f;
}

export function creerProvisions(THREE, ctx) {
  // (sans l'ombre portée du chapeau : à l'ombre, un œuf blanc virait au bleu gris, une feuille dorée au brun)
  const A = () => ctx.atelier(), faire = (a) => { const m = ctx.maillage(a.fin(0, false), false, true); m.traverse((q) => { q.receiveShadow = false; }); return m; };
  const boule = (l = 22, h = 16) => new THREE.SphereGeometry(1, l, h), V0 = (n = 0) => ({ nuance: n, fil: false });
  const groupe = (...m) => { const g = new THREE.Group(); for (const q of m) if (q) g.add(q); return g; };
  /** Les états d'un aliment (entier, une bouchée, deux…) : faits d'avance, un seul se voit. */
  const etats = (n, dessin) => {
    const g = new THREE.Group(), m = Array.from({ length: n + 1 }, (_, k) => { const a = A(); if (dessin(a, k) === false) return null; const q = faire(a); g.add(q); return q; });
    return { objet: g, montrer: (k) => m.forEach((q, i) => { if (q) q.visible = i === min(k, n); }) };
  };
  /** Un brin de bambou d'un point à l'autre (une pique, une baguette), rond, plus fin au bout. */
  const pique = (a, y0, y1, r = 0.0062, c = '#d8b670') => a.cylindre(r * 0.72, r, y1 - y0, 7, c, { y: (y0 + y1) / 2, ...V0(), trait: false }).cone(r * 0.72, 0.016, 7, c, { y: y1 + 0.008, ...V0(), trait: false });

  // ---------------------------------------------------------------- Les peaux
  /** La momiji manjū : une feuille d'érable dodue, ses nervures, dorée ; dedans, la pâte de haricot rouge. */
  const feuille = (a, morsures = [], o = {}) => {
    const f = mordre([0, -0.028, 0], morsures), R = (t) => 0.079 + 0.03 * cos(5 * t) * (0.62 + 0.38 * cos(t));
    a.piece(boule(40, 18), '#dfa255', {
      ...V0(), ...o,
      deformer: (x, y, z) => { const t = atan2(x, y), h = hypot(x, y) ** 0.62, r = R(t) * h; return f(r * sin(t), r * cos(t), z * 0.03); },
      parSommet: o.x || o.y ? undefined : (x, y, z) => {
        if (f.dedans(x, y, z)) { const b = hypot(x, y + 0.004) > 0.066 || abs(z) > 0.019; return b ? ['#f0cf95', '#f0cf95', 0] : ['#6b3030', '#50201f', alea(x * 60, y * 60, z * 60)]; }
        const t = atan2(x, y), n = abs(sin(2.5 * t)), h = hypot(x, y) / R(t);
        return ['#e6ae62', '#b8712f', max(lisse(0.72, 1, h) * 0.75, (1 - lisse(0.03, 0.2, n)) * lisse(0.12, 0.3, h) * 0.85), 1];
      },
    });
    return a;
  };
  /** Un œuf écalé ; dedans, le jaune. */
  const oeuf = (a, morsures, { x: X = 0, y: Y = 0, z: Z = 0, k = 1, c = ['#fffaf0', '#efe2cd'] } = {}) => {
    const f = mordre([0, -0.03 * k, 0], morsures);
    return a.piece(boule(24, 18), c[0], {
      ...V0(), deformer: (x, y, z) => { const e = 0.058 * k * (1 - 0.13 * y); const p = f(x * e, y * 0.075 * k, z * e); return [p[0] + X, p[1] + Y, p[2] + Z]; },
      parSommet: (x, y, z) => {
        if (f.dedans(x - X, y - Y, z - Z)) { const j = hypot(x - X, y - Y + 0.006 * k, z - Z) < 0.036 * k; return j ? ['#f9b52f', '#ee9a1c', alea(x * 90, y * 90, z * 90)] : ['#fffdf6', '#fffdf6', 0]; }
        return [c[0], c[1], lisse(0.02, -0.07, (y - Y) / k), 1];
      },
    });
  };
  /** Une boulette de riz tendre, un peu écrasée sur sa pique. */
  const boulette = (a, y, c1, c2, r = 0.043, haut = '#ffffff') => a.piece(boule(20, 14), c1, { ...V0(), deformer: (x, yy, z) => [x * r * 1.04, y + yy * r * 0.92, z * r * 1.04], parSommet: (x, yy, z) => (yy - y > r * 0.5 && z > 0.01 && hypot(x + 0.012, yy - y - r * 0.62) < 0.012 ? [haut, haut, 0] : [c1, c2, lisse(0.6, -0.9, (yy - y) / r)]) });
  /** Un petit récipient tourné : le dehors, le dedans, sa lèvre épaisse, son pied. points : le profil du dehors [y, r], de bas en haut. */
  const recipient = (a, points, ep, dehors, dedans, o = {}) => {
    const h = points[points.length - 1][0], dernier = points[points.length - 1][1];
    const p = [[points[0][0], 0.0005], ...points, [h + ep * 0.45, dernier - ep * 0.5], ...points.slice(1).reverse().map(([y, r]) => [max(points[0][0] + ep, y - (y < h ? ep * 0.4 : 0)), max(0.001, r - ep)]), [points[0][0] + ep * 1.4, 0.0005]];
    return a.piece(profil(THREE, p, 28), dehors[0], { ...V0(), ...o, parSommet: (x, y, z) => {
      const r = hypot(x, z), i = points.findIndex((q) => q[0] >= y - 1e-6), q1 = points[max(0, i)], q0 = points[max(0, i - 1)], rr = q0[1] + (q1[1] - q0[1]) * min(1, max(0, (y - q0[0]) / ((q1[0] - q0[0]) || 1)));
      if (r < rr - ep * 0.55 && y > points[0][0] + ep * 0.9) return [dedans, dedans, 0, 0.82 + 0.18 * (y / h)];
      return o.peint?.(x, y, z) || [dehors[0], dehors[1] || dehors[0], lisse(h, 0, y)];
    } });
  };
  /** La surface d'un liquide (un disque un peu bombé), à la hauteur y ; tache(x, z) : sa couleur. */
  const liquide = (a, r, y, c1, c2, tache) => a.piece(new THREE.CircleGeometry(r, 24, 0, 2 * PI).rotateX(-PI / 2), c1, { ...V0(), y, trait: false, parSommet: (x, yy, z) => tache?.(x, z) || [c1, c2, lisse(0.3, 1, hypot(x, z) / r)] });
  const pastille = (a, x, y, z, l, h, p, c, c2 = c, ry = 0) => a.piece(coussin(THREE, l, h, p, min(l, h, p) * 0.42, 3), c, { ...V0(), x, y, z, ry, trait: false, parSommet: (X, Y) => [c, c2, lisse(y + h / 2, y - h / 2, Y)] });

  // ---------------------------------------------------------------- Les repas : ce que l'on croque
  const DANS_LES_MAINS = [0, 0.625, 0.285];
  const croque = (id, n, dessin, o) => () => { const e = etats(n, dessin); return { id, geste: 'manger', objet: e.objet, montrer: e.montrer, bouchees: o.bouchees, prises: o.prises, repos: o.repos || [...DANS_LES_MAINS, -0.25], levre: o.levre || [-0.55, 0, 0], devant: o.devant ?? 0.006, bruit: o.bruit || 'mou', reste: !!o.reste }; };
  /** Une brochette : la pique dans la main droite, en travers devant la bouche ; places : la hauteur de chaque morceau, du bout à la main. */
  const brochette = (id, places, dessin, { rayon = 0.045, bruit = 'mou', repos } = {}) => croque(id, places.length, dessin, { bouchees: places.map((y) => [0, y, -rayon * 0.55]), prises: [[0, 0.012, 0], null], repos: repos || [-0.15, 0.6, 0.3, 0.08, 0, -0.22], levre: [0.3, 0, -1.32], devant: 0.012, bruit, reste: true });
  /** Une boisson : à deux mains ; r, h : la tasse ; niveaux : la hauteur du liquide après chaque gorgée. */
  const boisson = (id, { r, h, prise = r + 0.022, y = h * 0.26, n = 3, dessin, k = 1 }) => () => {
    const e = etats(n, dessin);
    e.objet.children.forEach((m) => m.scale.setScalar(k)); // (les petites tasses, agrandies : les mains les cachaient)
    return { id, geste: 'manger', boire: true, reste: true, objet: e.objet, montrer: e.montrer, bouchees: Array.from({ length: n }, () => [0, h * k, -r * k + 0.004]), prises: [[-prise * k, y * k, -0.012], [prise * k, y * k, -0.012]], repos: [0, 0.6, 0.29, 0.2], levre: [-0.3, 0, 0], devant: 0.008, bruit: 'gorgee' };
  };
  const cornet = (a) => {
    a.piece(profil(THREE, [[-0.105, 0.006], [-0.1, 0.012], [-0.01, 0.041], [0.004, 0.046], [0.01, 0.043], [0, 0.036], [-0.02, 0.028]], 24), '#dca25a', { ...V0(), parSommet: (x, y, z) => { const t = atan2(x, z) * 0.038 / 0.011, u = y / 0.011; const q = min(abs(sin((t + u) * 1.0)), abs(sin((t - u) * 1.0))); return ['#b9772f', '#e8b56b', lisse(0.1, 0.5, q)]; } });
  };
  /** Une glace à l'italienne : ses torsades, d'une seule peau, sur son cornet ; reste : jusqu'où elle a été léchée. */
  const glace = (c1, c2, id) => croque(id, 4, (a, k) => {
    cornet(a);
    if (k === 4) return;
    const H = [0.135, 0.1, 0.066, 0.03][k], base = 0.047;
    a.piece(boule(30, 26), c1, { ...V0(), deformer: (x, y, z) => { const v = (y + 1) / 2, h = v * H, l = v < 0.12 ? sqrt(v / 0.12) : 1, r = hypot(x, z) || 1, t = atan2(x, z), R = l * base * (1 - (h / 0.142) ** 1.35) * (1 + 0.13 * sin(t + h * 175)) + (k ? 0.012 * lisse(1, 0.7, v) * (1 - lisse(0.9, 1, v)) : 0.001); return [(x / r) * R * lisse(0, 0.02, 1 - v + 0.004), 0.002 + h, (z / r) * R * lisse(0, 0.02, 1 - v + 0.004)]; },
      parSommet: (x, y, z) => [c1, c2, 0.5 - 0.5 * sin(atan2(x, z) + (y - 0.002) * 175)] });
  }, { bouchees: [[0, 0.11, 0], [0, 0.075, -0.01], [0, 0.045, -0.015], [0, 0.01, -0.03]], prises: [[-0.045, -0.062, 0.0], [0.04, -0.075, 0.0]], repos: [0, 0.665, 0.29, 0.12], levre: [-0.62, 0, 0], bruit: 'glace' });

  /** Le poisson (iwana) : d'une seule peau, de la tête à la queue, ondulé sur sa pique, grillé au sel ; les bouchées dans le dos. */
  const iwana = (a, morsures) => {
    const L = 0.165, onde = (x) => 0.011 * sin(x * 26 + 0.4), H = (x) => { const u = x / L; return u > 0 ? 0.041 * sqrt(max(0, 1 - u ** 2.6)) + 0.001 : u > -0.72 ? 0.041 * (1 - 0.72 * (-u / 0.72) ** 1.6) : 0.0115 + 0.036 * lisse(-0.72, -1, u); };
    const f = mordre((x) => [x, onde(x) - H(x) * 0.62, 0], morsures);
    a.piece(new THREE.CylinderGeometry(1, 1, 2, 16, 44, false).rotateZ(-PI / 2), '#b98c52', { ...V0(),
      deformer: (x, y, z) => { const X = x * L, u = x, r = hypot(y, z), t = r ? atan2(z, y) : 0, h = H(X), l = u > -0.72 ? h * 0.56 : 0.0065 * (1 - lisse(-0.8, -1, u) * 0.6), dos = cos(t) > 0.8 ? 0.015 * lisse(0.8, 1, cos(t)) * Math.exp(-(((X + 0.005) / 0.028) ** 2)) : 0; return f(X, onde(X) + r * cos(t) * (h + dos), r * sin(t) * l); },
      parSommet: (x, y, z) => {
        if (f.dedans(x, y, z)) return ['#fff3e0', '#f3d9b4', alea(x * 80, y * 80, z * 80)];
        const v = (y - onde(x)) / (H(x) || 1), queue = lisse(-0.105, -0.15, x), sel = queue * (0.4 + 0.6 * alea(x * 50, y * 50, z * 50)), marque = abs(sin(x * 48 + v * 1.1)) > 0.93 && x > -0.1 && x < 0.1 ? 0.7 : 0;
        if (sel > 0.55) return ['#fbf6ea', '#e9dcc4', 0.3];
        return ['#eccf97', '#6e4a28', max(marque, lisse(-0.35, 0.75, v) * 0.85)];
      } });
    // l'œil, blanc de cuisson ; la pique, de part en part
    for (const s of [-1, 1]) a.ovale(0.0075, '#fbf7ec', { x: 0.122, y: onde(0.122) + 0.01, z: s * 0.0152, sz: 0.5, ...V0(), trait: false }, 8).ovale(0.0038, '#3a2c24', { x: 0.123, y: onde(0.122) + 0.0105, z: s * 0.0182, sz: 0.5, ...V0(), trait: false }, 6);
    a.cylindre(0.0048, 0.0062, 0.5, 7, '#cfa75e', { rz: PI / 2, y: 0.001, ...V0(), trait: false });
  };
  /** Le burger au crabe : ses étages, d'une seule peau (les bouchées les montrent). */
  const burger = (a, k) => {
    const etage = (y, z) => (y > 0.012 ? null : y > 0.003 ? ['#79b944', '#5a9a34'] : y > -0.012 ? ['#e8853a', '#c95f24'] : y > -0.018 ? ['#fff1cf', '#f7dfa8'] : null);
    const m = [[0, 0.06, -0.075, 0.05], [0.045, 0.045, -0.055, 0.05], [-0.045, 0.045, -0.05, 0.052], [0, 0.03, -0.02, 0.06]].slice(0, k), f = mordre([0, -0.03, 0.045], m);
    if (k === 5) return false;
    a.piece(boule(34, 26), '#d9973f', { ...V0(), deformer: (x, y, z) => { const t = atan2(x, z), Y = y > 0 ? y * 0.052 : y * 0.034, bord = Y < 0.012 && Y > 0.003 ? 0.006 + 0.004 * sin(t * 9) : Y <= 0.003 && Y > -0.012 ? 0.004 : 0, r = hypot(x, z), R = (0.079 * r ** 0.45 + bord) / (r || 1); return f(x * R, Y, z * R); },
      parSommet: (x, y, z) => { const e = etage(y), d = f.dedans(x, y, z); if (e) return [...e, alea(x * 40, y * 40, z * 40)]; if (d) return ['#ffeec4', '#f6d796', alea(x * 70, y * 70, z * 70)]; return ['#e2a04a', '#a9621f', y > 0 ? lisse(0.02, 0.05, y) * 0.7 : 0.3]; } });
    // le sésame, posé sur la croûte qui reste
    for (let i = 0; i < 16; i++) { const t = i * 2.4, r = 0.012 + 0.011 * sqrt(i), x = r * sin(t), z = r * cos(t), y = 0.052 * sqrt(max(0, 1 - (r / 0.083) ** 4)); if (!m.some(([bx, by, bz, br]) => hypot(x - bx, y - by, z - bz) < br + 0.006)) a.ovale(0.0045, '#fff4d2', { x, y: y + 0.0008, z, sy: 0.5, sx: 0.65, ry: t, ...V0(), trait: false }, 6); }
  };
  /** Le banana boat d'Iiyama : la génoise repliée sur la crème fouettée et une banane entière. */
  const bateau = (a, k) => {
    if (k === 4) return false;
    const m = [[0.075, 0.05, 0, 0.05], [0.02, 0.058, 0, 0.05], [-0.045, 0.052, 0, 0.052]].slice(0, k), f = mordre((x) => [x * 0.82, -0.034, 0], m), G = (x) => sqrt(max(0, 1 - (x / 0.118) ** 4));
    a.piece(boule(36, 24), '#e9b765', { ...V0(), deformer: (x, y, z) => { const X = x * 0.118, g = G(X) || 0.001, q = hypot(y, z) || 1, r = g; let Y = (y / q) * 0.046 * r * (y > 0 ? 0.82 : 1), Z = (z / q) * 0.044 * r; if (Y > 0.02) Z *= 0.9 + 0.1 * sin(X * 130); return f(X, Y, Z); },
      parSommet: (x, y, z) => { if (f.dedans(x, y, z)) return hypot(y - 0.008, z) < 0.017 ? ['#fbe27a', '#f0cc52', hypot(y - 0.008, z) / 0.017] : hypot(y - 0.004, z) < 0.031 ? ['#fffdf5', '#f6efdf', 0.2] : ['#f7d592', '#eec175', 0.5]; if (y > 0.018 && abs(z) < 0.031) return abs(z) < 0.012 && y > 0.03 ? ['#fbe27a', '#efc945', abs(z) / 0.012] : ['#fffdf5', '#efe5d0', alea(x * 30, y, z * 30) * 0.6]; return ['#eebd6c', '#b8752e', lisse(-0.01, -0.046, y)]; } });
  };
  /** Le petit gâteau du Pavillon d'or : un pavé de pâte blanche, une vraie feuille d'or dessus. */
  const gateauOr = (a, k) => {
    if (k === 2) return false;
    const f = mordre([0, -0.02, 0.012], k ? [[0, 0.03, -0.052, 0.05]] : []);
    a.piece(boule(30, 22), '#fff4e4', { ...V0(), deformer: (x, y, z) => { const p = (v) => Math.sign(v) * abs(v) ** 0.5; return f(p(x) * 0.044, p(y) * 0.028, p(z) * 0.044); },
      parSommet: (x, y, z) => { if (f.dedans(x, y, z)) return hypot(x, y) < 0.02 ? ['#7d3b3a', '#5c2726', alea(x * 60, y * 60, z * 60)] : ['#fff8ea', '#f6e3c6', 0.4]; const u = x * 0.8 + z * 0.6, v = z * 0.8 - x * 0.6; if (y > 0.017 && abs(u) < 0.022 + 0.004 * sin(v * 300) && abs(v) < 0.02 + 0.004 * sin(u * 260)) return ['#ffd84a', '#e6a516', alea(x * 90, 1, z * 90) * 0.7]; return ['#fff6e8', '#f3cfae', lisse(0.01, -0.028, y)]; } });
  };
  /** Un cube de tofu ferme sur son cure-dent, une goutte de sauce au coin. */
  const tofu = (a, k) => {
    pique(a, 0, 0.135, 0.0045);
    if (k === 2) return;
    const f = mordre([0, 0.105, 0.01], k ? [[0, 0.178, -0.03, 0.05]] : []);
    a.piece(coussin(THREE, 0.082, 0.078, 0.07, 0.012, 9), '#fff9ea', { ...V0(), deformer: (x, y, z) => f(x, y + 0.13, z), parSommet: (x, y, z) => (f.dedans(x, y, z) ? ['#fffdf5', '#f7ecd6', alea(x * 80, y * 80, z * 80)] : y > 0.155 + 0.008 * sin(x * 90) ? ['#8a5426', '#6b3d18', 0.4] : ['#fff9ea', '#ecd9b6', lisse(0.16, 0.09, y)]) });
  };
  const odenPieces = [
    // le konjac, en triangle ; l'œuf, teinté de bouillon ; le radis daikon, une rondelle épaisse et fondante
    (a) => a.piece(boule(30, 14), '#8f867c', { ...V0(), deformer: (x, y, z) => { const t = atan2(x, y), r = 0.028 / ([0, 2.0944, 4.1888].reduce((v, d) => v + max(0, cos(t - PI - d)) ** 7, 0) ** (1 / 7)) * (hypot(x, y) ** 0.45); return [r * sin(t), 0.296 + r * cos(t), Math.sign(z) * abs(z) ** 0.5 * 0.017]; }, parSommet: (x, y, z) => (alea(Math.round(x * 260), Math.round(y * 260), Math.round(z * 100)) > 0.86 ? ['#4b443e', '#4b443e', 0] : ['#a39a8e', '#7c7369', lisse(0.34, 0.26, y)]) }),
    (a) => oeuf(a, [], { y: 0.217, k: 0.66, c: ['#e2b67c', '#b9854a'] }),
    (a) => a.piece(boule(26, 14), '#f1d9a4', { ...V0(), deformer: (x, y, z) => { const p = abs(z) ** 0.45 * Math.sign(z), r = (hypot(x, y) ** 0.5) / (hypot(x, y) || 1); return [x * r * 0.046, 0.132 + y * r * 0.046, p * 0.021]; }, parSommet: (x, y, z) => ['#f7e6bb', '#d2a35c', lisse(0.028, 0.046, hypot(x, y - 0.132))] }),
  ];
  const dango = (id, couleurs) => brochette(id, [0.305, 0.223, 0.141], (a, k) => { pique(a, 0, 0.33); couleurs.forEach(([c1, c2, h], i) => { if (i >= k) boulette(a, 0.305 - i * 0.082, c1, c2, 0.043, h); }); });

  const bolDe = (a, { dehors, dedans, r = 0.078, h = 0.066, niveau = 0.05, bouillon, garni, peint }) => { recipient(a, [[0, r * 0.42], [0.007, r * 0.42], [0.012, r * 0.52], [h * 0.45, r * 0.86], [h, r]], 0.0065, dehors, dedans, { peint }); if (bouillon) liquide(a, r * (0.72 + 0.24 * (niveau / h)) - 0.004, niveau, bouillon[0], bouillon[1]); garni?.(a, niveau); };
  const nouilles = (a, y, r, c1, c2, n = 16) => { for (let i = 0; i < n; i++) { const t = i * 2.4, q = r * sqrt((i + 0.5) / n) * 0.8, x = q * sin(t), z = q * cos(t); a.piece(new THREE.TorusGeometry(r * 0.3, 0.0044, 5, 14, PI * 1.3), i % 2 ? c1 : c2, { ...V0(), x, y: y + 0.0015 * (i % 4), z, rx: PI / 2, rz: t, sy: 0.7, trait: false }); } };
  /** Un repas aux baguettes : bol(a) : le bol (ou null : il reste sur la table, en table) ; morceaux : ce que prennent les baguettes. */
  const baguettes = (id, { bol, morceau, n = 3, filets = false, table = null, creux, bruit = filets ? 'slurp' : 'mou' }) => () => {
    const b = bol ? (() => { const a = A(); bol(a); return faire(a); })() : null, s = A(), q = A();
    // (la main droite les tient à leur bout ; elles pointent vers y ; leurs bouts se touchent presque)
    for (const x of [-1, 1]) s.piece(new THREE.CylinderGeometry(0.0034, 0.0058, 0.27, 7), '#a8432f', { ...V0(), x: x * 0.0065, y: 0.077, rz: x * 0.032, trait: false, parSommet: (X, Y) => [Y > 0.13 ? '#e9c98d' : '#b0452f', '#8c3223', 0.3] });
    morceau(q);
    const sticks = faire(s), m = faire(q);
    return { id, geste: 'baguetter', objet: groupe(b, sticks, m), bol: b, sticks, morceau: m, n, nouilles: filets, table, creux, bruit };
  };
  const filetsDe = (c1, c2) => (q) => { for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.0062, z = 0.005 * sin(i * 2.2), l = 0.1 + 0.022 * alea(i, 1, 2); q.piece(new THREE.CylinderGeometry(0.0042, 0.0038, l, 5, 5), i % 2 ? c1 : c2, { ...V0(), trait: false, deformer: (X, Y, Z) => [X + x + 0.005 * sin(Y * 60 + i), Y - l / 2, Z + z + 0.004 * cos(Y * 50 + i * 2)] }); } };

  const REPAS = {
    manju: croque('manju', 3, (a, k) => (k === 3 ? false : void feuille(a, [[0.012, 0.115, 0, 0.062], [-0.055, 0.062, 0, 0.056]].slice(0, k))), { bouchees: [[0.01, 0.085, 0], [-0.03, 0.04, 0], [0.01, 0.01, 0]], prises: [[-0.05, -0.045, 0.012], [0.05, -0.045, 0.012]], repos: [0, 0.64, 0.3, 0.75], levre: [-0.42, 0, 0] }),
    oeuf: croque('oeuf', 3, (a, k) => (k === 3 ? false : void oeuf(a, [[0.004, 0.098, -0.004, 0.074], [0.004, 0.058, -0.02, 0.066]].slice(0, k))), { bouchees: [[0, 0.062, -0.018], [0, 0.035, -0.02], [0, 0, 0]], prises: [[-0.048, -0.046, 0.012], [0.048, -0.046, 0.012]], repos: [0, 0.65, 0.3, 0.95] }),
    // (hanami dango, de haut en bas : rose, blanc, vert ; Botchan dango : haricot, œuf, matcha)
    'dango-hanami': dango('dango-hanami', [['#ffc4d2', '#f09cb4', '#fff0f4'], ['#fffaf2', '#ecdcc8', '#ffffff'], ['#bfdc8e', '#8fb85c', '#f0fadc']]),
    'dango-botchan': dango('dango-botchan', [['#7c4238', '#562824', '#b8867a'], ['#fbd05a', '#e8a92e', '#fff2c4'], ['#8fb04a', '#64852c', '#d6e6a4']]),
    oden: brochette('oden', [0.3, 0.217, 0.132], (a, k) => { pique(a, 0, 0.335); odenPieces.forEach((f, i) => { if (i >= k) f(a); }); }),
    iwana: croque('iwana', 3, (a, k) => iwana(a, [[0.045, 0.058, 0, 0.04], [-0.022, 0.056, 0, 0.042], [0.082, 0.05, 0, 0.034]].slice(0, k)), { bouchees: [[0.045, 0.03, 0], [-0.022, 0.03, 0], [0.08, 0.02, 0]], prises: [[-0.2, 0, 0], [0.2, 0, 0]], repos: [0, 0.68, 0.3, -0.1], levre: [-1.0, 0, 0], devant: 0.004, bruit: 'croque', reste: true }),
    tofu: croque('tofu', 2, tofu, { bouchees: [[0, 0.16, -0.012], [0, 0.125, -0.01]], prises: [[0, 0.012, 0], null], repos: [-0.12, 0.58, 0.31, 0.05, 0, -0.3], levre: [0.3, 0, -1.25], reste: true }),
    'glace-natsumikan': glace('#ffd27a', '#ffb347', 'glace-natsumikan'), 'glace-poire': glace('#f6f3c4', '#dfe39a', 'glace-poire'),
    ame: croque('ame', 1, (a, k) => (k ? false : void a.ovale(0.034, '#fffaf0', { ...V0(), sy: 0.8 }, 16).piece(new THREE.TorusGeometry(0.0322, 0.004, 6, 24), '#f2b8b4', { ...V0(), rx: PI / 2, trait: false })), { bouchees: [[0, 0, -0.01]], prises: [[-0.022, -0.05, 0.0], null], repos: [-0.1, 0.72, 0.31], levre: [0, 0, 0], bruit: 'bonbon' }),
    'burger-crabe': croque('burger-crabe', 5, burger, { bouchees: [[0, 0.02, -0.075], [0.03, 0.015, -0.06], [-0.03, 0.015, -0.055], [0, 0, -0.03], [0, -0.01, 0.02]], prises: [[-0.082, -0.03, 0.004], [0.082, -0.03, 0.004]], repos: [0, 0.65, 0.3, 0.5], levre: [0.1, 0, 0] }),
    'banana-boat': croque('banana-boat', 4, bateau, { bouchees: [[0.07, 0.034, 0], [0.015, 0.036, 0], [-0.045, 0.034, 0], [-0.06, 0, 0]], prises: [[-0.105, -0.05, 0.0], [0.105, -0.05, 0.0]], repos: [0, 0.655, 0.3, 0.42], levre: [-0.7, 0, 0] }),
    'gateau-or': croque('gateau-or', 2, gateauOr, { bouchees: [[0, 0.018, -0.036], [0, 0, 0]], prises: [[-0.046, -0.052, 0.006], [0.046, -0.052, 0.006]], repos: [0, 0.665, 0.3, 0.45], levre: [-0.15, 0, 0] }),
    matcha: boisson('matcha', { r: 0.067, h: 0.074, dessin: (a, k) => { recipient(a, [[0, 0.03], [0.008, 0.031], [0.012, 0.046], [0.03, 0.062], [0.074, 0.067]], 0.007, ['#7fb0a6', '#4f857f'], '#dfe9dc', { peint: (x, y, z) => (y > 0.056 + 0.008 * sin(atan2(x, z) * 3 + 1) ? ['#a9cdbd', '#7aa79c', 0.4] : null) }); if (k < 3) liquide(a, [0.056, 0.053, 0.046][k], [0.052, 0.038, 0.024][k], '#b9d873', '#86ad3f', (x, z) => (alea(Math.round(x * 210), 3, Math.round(z * 210)) > 0.6 ? ['#d3e99a', '#c4df84', 0.4] : null)); } }),
    the: boisson('the', { r: 0.043, h: 0.088, k: 1.28, dessin: (a, k) => { recipient(a, [[0, 0.029], [0.006, 0.031], [0.02, 0.038], [0.06, 0.042], [0.088, 0.043]], 0.006, ['#f4ead6', '#cdb492'], '#f7efe0', { peint: (x, y) => (y > 0.052 && y < 0.06 ? ['#6f8f9c', '#6f8f9c', 0] : y < 0.014 ? ['#a5764a', '#8a5f3a', 0.4] : null) }); if (k < 3) liquide(a, 0.034, [0.07, 0.052, 0.034][k], '#d9a03c', '#b97c22'); } }),
    'eau-source': boisson('eau-source', { r: 0.043, h: 0.078, k: 1.28, dessin: (a, k) => { recipient(a, [[0, 0.028], [0.006, 0.03], [0.03, 0.039], [0.078, 0.043]], 0.005, ['#ffffff', '#d5dfe4'], '#eef4f6', { peint: (x, y, z) => (abs(y - 0.046 - 0.006 * sin(atan2(x, z) * 5)) < 0.0055 ? ['#2f62a8', '#2f62a8', 0] : null) }); if (k < 3) liquide(a, 0.034, [0.062, 0.046, 0.03][k], '#d3eef4', '#8fc6d8'); } }),
    amazake: boisson('amazake', { r: 0.042, h: 0.088, k: 1.28, dessin: (a, k) => { recipient(a, [[0, 0.03], [0.004, 0.0305], [0.088, 0.042]], 0.0035, ['#fffdf6', '#e8dccb'], '#fffdf6', { peint: (x, y, z) => (y > 0.03 && y < 0.062 ? ['#c8402c', '#b03422', lisse(0.06, 0.03, y)] : null) }); if (k < 3) liquide(a, 0.034, [0.072, 0.055, 0.036][k], '#fff8e2', '#efe0ba', (x, z) => (alea(Math.round(x * 190), 1, Math.round(z * 190)) > 0.78 ? ['#ffffff', '#ffffff', 0] : null)); } }),
    'soupe-kinoko': boisson('soupe-kinoko', { r: 0.075, h: 0.066, dessin: (a, k) => bolDe(a, { dehors: ['#a32c22', '#6f1b16'], dedans: '#2c1a18', r: 0.075, niveau: [0.05, 0.037, 0.024, 0.016][k], bouillon: k < 3 ? ['#c98f4a', '#a86d2e'] : null, garni: (b, y) => { if (k === 3) return; const r = [1, 0.8, 0.55][k]; for (const [x, z, c] of [[-0.026, 0.012, '#8a5f3a'], [0.024, 0.02, '#e9d2a4'], [0.004, -0.03, '#8a5f3a']]) b.piece(boule(14, 8), c, { ...V0(), trait: false, deformer: (X, Y, Z) => [x * r + X * 0.015, y + max(-0.002, Y * 0.011), z * r + Z * 0.015] }); for (let i = 0; i < 4; i++) pastille(b, 0.036 * r * sin(i * 1.7 + 0.8), y + 0.001, 0.034 * r * cos(i * 1.7 + 0.8), 0.011, 0.004, 0.006, '#6fae4a', '#4c8a32', i); } }) }),
    somen: baguettes('somen', { filets: true, creux: 0.052, bol: (a) => bolDe(a, { dehors: ['#fbfdff', '#c9dbe8'], dedans: '#eef5fa', r: 0.066, h: 0.066, niveau: 0.042, bouillon: ['#8a5630', '#63381c'], peint: (x, y, z) => (abs(y - 0.044 - 0.005 * sin(atan2(x, z) * 6)) < 0.005 ? ['#2f62a8', '#2f62a8', 0] : null), garni: (b, y) => { for (let i = 0; i < 5; i++) pastille(b, 0.034 * sin(i * 1.3), y + 0.002, 0.034 * cos(i * 1.3), 0.01, 0.004, 0.007, '#7cc04c', '#5c9e34', i); } }), morceau: filetsDe('#fffdf6', '#f3ead6') }),
    nabe: baguettes('nabe', { creux: 0.056, bol: (a) => bolDe(a, { dehors: ['#8a5a3a', '#5c3a26'], dedans: '#e9d8bc', r: 0.08, niveau: 0.046, bouillon: ['#e2b566', '#c08c3c'], garni: (b, y) => { for (const [x, z, r] of [[-0.03, -0.012, 0.019], [0.022, -0.028, 0.018]]) b.ovale(r, '#fffaf0', { ...V0(), x, y: y + 0.004, z, sy: 0.75, trait: false }, 12); pastille(b, 0.034, y + 0.004, 0.018, 0.03, 0.012, 0.014, '#ef8e3c', '#d06c22', 0.6); pastille(b, -0.012, y + 0.004, 0.034, 0.036, 0.008, 0.016, '#7bb551', '#56903a', -0.3); } }), morceau: (q) => { q.piece(boule(18, 12), '#fffaf0', { ...V0(), trait: false, deformer: (x, y, z) => [x * 0.0215, y * 0.0195, z * 0.0215], parSommet: (x, y) => (y > 0.002 && y < 0.014 && x < 0.004 ? ['#d99a52', '#b97a38', 0.4] : ['#fffaf0', '#e9d9bd', lisse(0.01, -0.018, y)]) }); } }),
    kaisendon: baguettes('kaisendon', { table: [0, 0.53, 0.4], creux: 0.09, morceau: (q) => { q.piece(coussin(THREE, 0.05, 0.016, 0.03, 0.007, 5), '#e2493a', { ...V0(), trait: false, parSommet: (x, y) => (abs(sin(x * 210)) > 0.9 ? ['#ffb3a2', '#ffb3a2', 0] : ['#e9553f', '#b92c24', lisse(0.008, -0.008, y)]) }); } }),
    chanpon: baguettes('chanpon', { filets: true, table: [0, 0.53, 0.4], creux: 0.1, morceau: filetsDe('#fbe6a2', '#f0cf78') }),
  };

  // ---------------------------------------------------------------- Les trouvailles, les cadeaux (sur leur base)
  /** Une vieille pièce d'or, un koban : ovale, ses stries martelées, ses sceaux. */
  const koban = (a) => a.piece(boule(40, 26), '#f6c63c', { ...V0(), deformer: (x, y, z) => { const p = max(abs(x), 0) , e = abs(z) ** 0.35 * Math.sign(z), r = (hypot(x, y) ** 0.55) / (hypot(x, y) || 1); return [x * r * 0.066, y * r * 0.112 + 0.112, e * 0.011 * (0.86 + 0.14 * p)]; },
    parSommet: (x, y, z) => { const v = y - 0.112, bord = hypot(x / 0.066, v / 0.112); if (bord > 0.93) return ['#d99a1e', '#ffdf6e', lisse(0, 0.01, z)]; const sceau = hypot(x, v - 0.055) < 0.021 || hypot(x, v + 0.055) < 0.021 || abs(v) < 0.014 && abs(x) < 0.028; if (sceau) return ['#c98514', '#c98514', 0]; return ['#ffdc62', '#efb62c', 0.5 + 0.5 * sin(v * 330)]; } });
  const papier = (a, y = 0, k = 1) => a.piece(new THREE.CylinderGeometry(0.085 * k, 0.05 * k, 0.095 * k, 28, 6, true), '#fffaf0', { ...V0(), deformer: (x, yy, z) => { const t = atan2(x, z), h = (yy + 0.0475 * k) / (0.095 * k), p = 1 + 0.07 * sin(t * 5 + 0.6) * h; return [x * p, y + yy + 0.0475 * k + 0.014 * k * sin(t * 4) * h, z * p * 0.62]; }, parSommet: (x, yy) => ['#fffdf6', '#e4d6c0', lisse(0.09, 0, yy - y)] }).ovale(0.05 * k, '#efe3cf', { ...V0(), y: y + 0.004, sy: 0.18, sz: 0.62 }, 16);
  const OBJETS = {
    koban: (a) => koban(a),
    // la momiji manjū dans son petit papier
    'manju-papier': (a) => { const q = 0.075; papier(a, 0, 0.95); feuille(a, [], { y: q + 0.028, z: 0 }); },
    // la nourriture des carpes : un sachet de papier, ses boulettes
    fu: (a) => { papier(a, 0, 0.85); for (let i = 0; i < 15; i++) { const t = i * 2.4, r = 0.013 * sqrt(i); a.ovale(0.0165, ['#f0b56a', '#e8935c', '#f7d9a2'][i % 3], { ...V0(), x: r * sin(t), y: 0.083 - 0.004 * (i / 6), z: r * cos(t) * 0.6, sy: 0.85 }, 10); } },
    // l'aburaage, le tofu frit doré, dans son papier
    aburaage: (a) => { papier(a, 0, 0.95); a.piece(coussin(THREE, 0.12, 0.12, 0.036, 0.016, 10), '#e4a245', { ...V0(), deformer: (x, y, z) => [x * (1 - 0.0 * y), y * 0.95 + 0.105, z * (1 + 0.25 * cos(x * 20) * cos(y * 20))], parSommet: (x, y, z) => ['#f0b957', '#b8742a', max(alea(Math.round(x * 90), Math.round(y * 90), 2) * 0.55, lisse(0.045, 0.06, max(abs(x), abs(y - 0.105))))] }); },
    // une paire de grandes sandales de paille, la bride rouge
    waraji: (a) => { for (const s of [-1, 1]) { const X = s * 0.052, tr = (x, y, z) => { const t = s * 0.1; return [X + x * cos(t) - y * sin(t), 0.125 + x * sin(t) + y * cos(t), z + s * 0.004]; };
      a.piece(boule(28, 24), '#dcb862', { ...V0(), deformer: (x, y, z) => { const r = hypot(x, y) ** 0.6 / (hypot(x, y) || 1); return tr(x * r * 0.044 * (1 - 0.1 * y), y * r * 0.12, abs(z) ** 0.4 * Math.sign(z) * (0.012 + 0.0022 * sin(y * 62))); }, parSommet: (x, y) => ['#ecd084', '#b48c3c', 0.5 + 0.5 * sin(y * 420)] });
      for (const q of [-1, 1]) a.piece(new THREE.TorusGeometry(0.05, 0.0072, 7, 18, PI * 0.62), '#c8402c', { ...V0(), deformer: (x, y, z) => { const u = atan2(y, x) / (PI * 0.62), px = q * 0.036 * sin(u * PI * 0.5), py = 0.052 - 0.085 * u, pz = 0.013 + 0.03 * sin(u * PI), d = hypot(x, y) - 0.05; return tr(px + d * 0.9, py + d * 0.3, pz + z); } }); } },
    // une bougie blanche dans sa coupelle, encore éteinte
    bougie: (a) => { recipient(a, [[0, 0.036], [0.006, 0.044], [0.018, 0.05]], 0.005, ['#5f7f8c', '#435e6a'], '#7f9fab'); a.piece(profil(THREE, [[0.008, 0.0005], [0.008, 0.025], [0.05, 0.0235], [0.13, 0.024], [0.137, 0.021], [0.134, 0.01], [0.133, 0.0005]], 24), '#fffaf0', { ...V0(), parSommet: (x, y) => ['#fffdf6', '#ecdcc2', lisse(0.13, 0.02, y)] }).cylindre(0.0022, 0.0022, 0.02, 6, '#4a3a30', { ...V0(), y: 0.143, trait: false }); },
    // les cinq boules d'argile (undama), dans une coupelle
    undama: (a) => { recipient(a, [[0, 0.034], [0.006, 0.036], [0.02, 0.06], [0.034, 0.068]], 0.006, ['#b9875a', '#8a5f3a'], '#d8b083'); [[0, -0.024], [0.032, 0.004], [-0.032, 0.004], [0.014, 0.03], [-0.016, 0.03]].forEach(([x, z], i) => a.ovale(0.0225, i % 2 ? '#c9704a' : '#b8603c', { ...V0(), x, y: 0.034, z }, 14).piece(new THREE.TorusGeometry(0.009, 0.0022, 5, 14), '#8c4228', { ...V0(), x, y: 0.0545, z, rx: PI / 2, trait: false })); },
    // l'eau de la source, dans une grande feuille en coupe
    'eau-feuille': (a) => { a.piece(boule(34, 16), '#6aa84a', { ...V0(), deformer: (x, y, z) => { const r = min(1, hypot(x, z)), t = atan2(x, z), R = 0.1 * r * (1 + 0.16 * cos(t) ** 5), ep = y > 0 ? 0.0035 : 0; return [R * sin(t), 0.012 + 0.052 * (hypot(x, z) ** 2.2) * (y > 0 ? 1 : 1) + ep, R * cos(t)]; }, parSommet: (x, y, z) => { const t = atan2(x, z), n = abs(sin(t * 4)); return ['#7fbe56', '#4c8a38', (1 - lisse(0.02, 0.14, n)) * 0.9]; } }); liquide(a, 0.066, 0.041, '#d9f3f8', '#8fcbe0'); a.ovale(0.012, '#ffffff', { ...V0(), x: -0.024, y: 0.0415, z: -0.022, sy: 0.08, trait: false }, 8); },
  };
  const gardes = new Map();
  const garder = (cle, f) => { if (!gardes.has(cle)) gardes.set(cle, f()); return gardes.get(cle); };
  return {
    /** Un repas neuf (entier), ou null si on ne le connaît pas. */
    repas(id) { const f = REPAS[id]; if (!f) return null; const r = garder(id, f); r.pris = 0; r.quand = null; r.montrer?.(0); r.objet.visible = true; return r; },
    /** Une trouvaille (un Object3D, sur sa base), ou null. */
    objet(id) { const f = OBJETS[id]; return f ? garder(`o:${id}`, () => { const a = A(); f(a); return faire(a); }) : null; },
    /** La petite pièce trouée de cinq yens (go-en : elle porte bonheur) qu'on jette dans le tronc d'offrandes. */
    piece: () => garder('piece', () => { const a = A(); a.piece(profil(THREE, [[-0.004, 0.011], [-0.004, 0.028], [0.004, 0.028], [0.004, 0.011], [-0.004, 0.011]], 24), '#e2b64a', { ...V0(), parSommet: (x, y, z) => ['#f7d774', '#c8932c', hypot(x, z) > 0.0265 ? 1 : 0.3] }); return faire(a); }),
    ids: { repas: Object.keys(REPAS), objets: Object.keys(OBJETS) },
  };
}

/** L'éclat d'une trouvaille : des rayons peints qui tournent lentement derrière l'objet, et de petites étoiles à quatre branches. objet : à ajouter à la scène ; poser(x, y, z) ; maj(dt, caméra) ; fin(). */
export function creerEclat(THREE) {
  const objet = new THREE.Group(), pos = [], col = [], C = ['#fff3bf', '#ffe08a', '#fffbe6'].map((c) => new THREE.Color(c));
  const tri = (a, b, c, ca, k) => { for (const [p, o] of [[a, ca[0]], [b, ca[1]], [c, ca[2]]]) { pos.push(p[0], p[1], 0); col.push(C[k].r, C[k].g, C[k].b, o); } };
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI, l = i % 2 ? 0.62 : 0.86, w = i % 2 ? 0.085 : 0.13, p = (r, t) => [r * cos(t), r * sin(t)];
    const p1 = p(0.05, a - w * 1.4), p2 = p(0.05, a + w * 1.4), q1 = p(l, a - w), q2 = p(l, a + w);
    tri(p1, q1, q2, [0.85, 0, 0], i % 2); tri(p1, q2, p2, [0.85, 0, 0.85], i % 2);
  }
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * PI, b = ((i + 1) / 28) * 2 * PI; tri([0, 0], [0.36 * cos(a), 0.36 * sin(a)], [0.36 * cos(b), 0.36 * sin(b)], [0.75, 0, 0], 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), rayons = new THREE.Mesh(geo, mat);
  rayons.renderOrder = 4;
  // une étoile à quatre branches, creusée
  const g2 = new THREE.BufferGeometry(), s = [], n = 8;
  for (let i = 0; i < n; i++) { const r = (k) => (k % 2 ? 0.22 : 1), a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; s.push(0, 0, 0, r(i) * cos(a), r(i) * sin(a), 0, r(i + 1) * cos(b), r(i + 1) * sin(b), 0); }
  g2.setAttribute('position', new THREE.Float32BufferAttribute(s, 3));
  const mat2 = new THREE.MeshBasicMaterial({ color: '#fff6cc', fog: false, side: THREE.DoubleSide }), etoiles = [[-0.33, 0.2, 0.05, 0], [0.3, 0.3, 0.062, 0.18], [0.36, -0.08, 0.042, 0.36], [-0.27, -0.16, 0.04, 0.28], [-0.05, 0.42, 0.046, 0.5], [0.16, -0.3, 0.034, 0.62]].map(([x, y, k, d]) => { const m = new THREE.Mesh(g2, mat2); m.position.set(x, y, 0.3); m.userData = { k, d }; objet.add(m); return m; });
  objet.add(rayons);
  objet.visible = false;
  let t = 0, sort = null;
  return {
    objet,
    poser(x, y, z) { objet.position.set(x, y, z); objet.visible = true; t = 0; sort = null; },
    fin() { if (objet.visible && sort === null) sort = 0; },
    maj(dt, camera) {
      if (!objet.visible) return;
      t += dt; if (sort !== null) sort += dt;
      const e = lisse(0, 0.22, t) * (sort === null ? 1 : 1 - lisse(0, 0.25, sort));
      objet.quaternion.copy(camera.quaternion);
      // (derrière l'objet, vu de la caméra)
      rayons.position.z = -0.16; rayons.rotation.z = t * 0.35; rayons.scale.setScalar(e * (1.0 + 0.16 * Math.exp(-t * 5) + 0.02 * sin(t * 5)));
      for (const m of etoiles) { const u = ((t - m.userData.d) % 1.5) / 0.62; m.scale.setScalar(t > m.userData.d && u > 0 && u < 1 ? max(0.001, e * m.userData.k * sin(u * PI)) : 0.001); m.rotation.z = 0.25 * sin(t * 2 + m.userData.d * 9); }
      if (sort !== null && sort > 0.3) objet.visible = false;
    },
  };
}
