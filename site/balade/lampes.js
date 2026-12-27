// ================================================================
//  Les lampes de la balade, dans le style doux (2026-12-27), à la demande du propriétaire : « refais le modèle 3D des lampes et remplace-les dans tous les lieux ».
//  Lanternes de pierre et de bronze, lanternes de papier, lampadaires : chacune est une seule peau, faite d'anneaux cousus l'un à l'autre du pied au bouton — rien n'est posé sur
//  rien, rien ne flotte —, avec un dessin de près et un dessin de loin (atelier.niveau).
//  Le style à l'encre des visiteurs et la carte n'en voient rien : lanterne() et chochin() (modeles3d.js) ne demandent ces formes que dans le style doux, une fois ce fichier
//  chargé par un lieu. Aucune forme de three.js ici : tout marche dans un ouvrier (chantier-ouvrier.js) et dans Node (infos_lieux.mjs).
//  Chaque lampe se note dans a.lampes (geometrie.userData.lampes) : outils/balade/lampes.py les retrouve, mesure leur place et les photographie.
// ================================================================
import { C, donnerLampes, VERRE_LAMPE } from '../modeles3d.js';

// (la couleur d'un triangle dit à l'atelier ce qu'il fait la nuit : VERRE s'allume, LAMPE éclaire toujours, plus fort la nuit ; SORTE_COULEUR, modeles3d.js)
const TOUR = 2 * Math.PI, VERRE = C.verre, LAMPE = VERRE_LAMPE;
// le papier et le verre, clairs et chauds même le jour ; la mousse des vieilles pierres
const PAPIER = '#fff0cc', PAPIER_BAS = '#ffd98c', MOUSSE = '#8d9c55';

// ---------------------------------------------------------------- Une peau, anneau après anneau
/**
 * Un anneau : { n (ses points), r, y, p (0 : rond, 1 : polygone à `cotes` côtés, un coin devant), cotes, leve (ses coins relevés d'autant), c, c2, t, k (sa couleur, de c à c2, plus sombre
 * si k < 1), v (sa sorte : VERRE, ce qui s'allume), o, u, w (son milieu et ses deux axes, pour un tube qui tourne), h(angle) (une hauteur en plus) }.
 */
function peau() {
  const pos = [], teintes = [], couleurs = [];
  const tri = (A, B, D, v) => { for (const q of [A, B, D]) { pos.push(q.x, q.y, q.z); teintes.push(q.t); } couleurs.push(v); };
  const points = (a) => {
    const { n, r, y = 0, p = 0, cotes = 6, leve = 0, k = 1, c, c2 = c, t = 0, o = null, u = [1, 0, 0], w = [0, 0, 1], h = null } = a, m = Math.PI / cotes;
    return Array.from({ length: n }, (_, i) => {
      const ang = (i / n) * TOUR, au = ang % (2 * m), coin = Math.abs(au / m - 1); // (coin : 1 au coin, 0 au milieu d'un côté)
      const R = r * (1 - p + (p * Math.cos(m)) / Math.cos(au - m)), s = R * Math.sin(ang), q = R * Math.cos(ang), hy = leve * coin ** 2.5 + (h ? h(ang) : 0);
      const T = [c, c2, typeof t === 'function' ? t(ang) : t, typeof k === 'function' ? k(ang) : k];
      return { ang, x: (o ? o[0] : 0) + u[0] * s + w[0] * q, y: (o ? o[1] : y) + u[1] * s + w[1] * q + hy, z: (o ? o[2] : 0) + u[2] * s + w[2] * q, t: T };
    });
  };
  /** Coud deux anneaux, même s'ils n'ont pas autant de points : on avance toujours du côté dont le point suivant vient en premier. */
  const coudre = (A, B, v) => {
    const n = A.length, m = B.length;
    let i = 0, j = 0;
    while (i < n || j < m) {
      const a = i < n ? (i + 1) / n : 2, b = j < m ? (j + 1) / m : 2;
      if (a <= b + 1e-9 && i < n) { tri(A[i], A[(i + 1) % n], B[j % m], v); i++; } else { tri(A[i % n], B[(j + 1) % m], B[j], v); j++; }
    }
  };
  const S = {
    pos, teintes, couleurs, dernier: null,
    /** La suite de la peau ; v : la sorte de la bande qui y mène ; coupe : une autre peau commence ici. */
    anneau(a, v = a.v ?? a.c) {
      const P = points(a);
      if (S.dernier && !a.coupe) coudre(S.dernier, P, v);
      S.dernier = P;
      return S;
    },
    anneaux(L) { for (const a of L) S.anneau(a); return S; },
    /** Ferme la peau en pointe (ou à plat) au point donné ; dessous : la peau s'ouvre par là. */
    bout(p, t, v = t[0], dessous = false) {
      const P = S.dernier, Q = { x: p[0], y: p[1], z: p[2], t };
      for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length]; if (dessous) tri(B, A, Q, v); else tri(A, B, Q, v); }
      return S;
    },
    /**
     * Une chambre à lumière : `cotes` faces, chacune percée d'une fenêtre dont le papier est en retrait. lune : { faces, phase } — des fenêtres rondes sur ces faces-là, comme la lune à ce
     * moment du mois (phase : de -1, un croissant, à 0, la pleine lune, puis à 1, le croissant de l'autre côté). v : la sorte du papier.
     */
    chambre({ cotes = 6, y0, y1, r0, r1 = r0, c, k = 1, kFond = 0.62, montant = 0.17, seuil = 0.12, retrait = 0.12, lune = null, simple = false, papier = PAPIER, bas = PAPIER_BAS, v: vitrail = VERRE }) {
      const coin = (j, y, r) => { const a = (j / cotes) * TOUR; return [r * Math.sin(a), y, r * Math.cos(a)]; };
      const T = (q, d) => ({ x: q[0], y: q[1], z: q[2], t: d }), pierre = [c, c, 0, k], fond = [c, PAPIER_BAS, 0.35, kFond];
      const clair = (f) => [bas, papier, f, 1];
      for (let j = 0; j < cotes; j++) {
        const A = coin(j, y0, r0), B = coin(j + 1, y0, r0), D = coin(j + 1, y1, r1), E = coin(j, y1, r1);
        const am = ((j + 0.5) / cotes) * TOUR, nx = Math.sin(am), nz = Math.cos(am);
        const lieu = (u, v, e = 0) => { const p = [0, 1, 2].map((q) => (A[q] * (1 - u) + B[q] * u) * (1 - v) + (E[q] * (1 - u) + D[q] * u) * v); return [p[0] - nx * e, p[1], p[2] - nz * e]; };
        if (simple) {
          // (de loin : la fenêtre à fleur, entre deux montants)
          const u = montant * 0.9, a0 = lieu(u, 0), a1 = lieu(1 - u, 0), b0 = lieu(u, 1), b1 = lieu(1 - u, 1);
          if (cotes > 4) { tri(T(A, clair(0.3)), T(B, clair(0.3)), T(D, clair(0.7)), vitrail); tri(T(A, clair(0.3)), T(D, clair(0.7)), T(E, clair(0.7)), vitrail); continue; }
          for (const [p, q, r, s, d, v] of [[A, a0, b0, E, pierre, c], [a0, a1, b1, b0, null, vitrail], [a1, B, D, b1, pierre, c]]) { tri(T(p, d || clair(0.3)), T(q, d || clair(0.3)), T(r, d || clair(0.8)), v); tri(T(p, d || clair(0.3)), T(r, d || clair(0.8)), T(s, d || clair(0.8)), v); }
          continue;
        }
        // la fenêtre : un rectangle aux quatre coins, ou une lune (un rond de huit points)
        const ronde = lune?.faces.includes(j), n = ronde ? 8 : 4, haut = (y1 - y0), large = Math.hypot(B[0] - A[0], B[2] - A[2]);
        const creuse = retrait * r0 * (ronde ? 0.5 : 1);
        const rond = () => Array.from({ length: 8 }, (_, i) => {
          const an = ((i + 0.5) / 8) * TOUR - Math.PI, q = 0.44 * Math.min(haut, large), ph = lune.phase || 0, cx = Math.cos(an) * (Math.cos(an) * ph > 0 ? 1 - 1.5 * Math.abs(ph) : 1);
          return [0.5 + (q * cx) / large, 0.5 + (q * Math.sin(an)) / haut];
        });
        const F = ronde ? rond() : [[montant, seuil], [1 - montant, seuil], [1 - montant, 1 - seuil], [montant, 1 - seuil]];
        const bord = F.map(([u, v]) => T(lieu(u, v), [c, c, 0, k * 0.97])), creux = F.map(([u, v]) => T(lieu(u, v, creuse), fond)), vitre = F.map(([u, v]) => T(lieu(u, v, creuse), clair(v)));
        const cadre = [A, B, D, E].map((q) => T(q, pierre));
        // (du cadre à la fenêtre : chaque coin du cadre prend sa part des points de la fenêtre)
        const par = n / 4;
        for (let i = 0; i < 4; i++) {
          for (let q = 0; q < par - 1; q++) tri(cadre[i], bord[i * par + q + 1], bord[i * par + q], c);
          const f1 = bord[i * par + par - 1], f2 = bord[((i + 1) * par) % n];
          tri(cadre[i], cadre[(i + 1) % 4], f2, c); tri(cadre[i], f2, f1, c);
        }
        for (let i = 0; i < n; i++) { const q = (i + 1) % n; tri(bord[i], bord[q], creux[q], c); tri(bord[i], creux[q], creux[i], c); }
        // (en bandes, d'un bord à l'autre : un croissant de lune est creux d'un côté)
        for (const [p, q, r, s] of ronde ? [[1, 2, 3, 0], [0, 3, 4, 7], [7, 4, 5, 6]] : [[0, 1, 2, 3]]) { tri(vitre[p], vitre[q], vitre[r], vitrail); tri(vitre[p], vitre[r], vitre[s], vitrail); }
      }
      S.dernier = null;
      return S;
    },
    /** La forme finie : prête pour a.piece (une position par sommet, rien de three.js). */
    fini() { return { gardee: true, type: 'Lampe', index: null, attributes: { position: { array: new Float32Array(pos) } }, teintes, couleurs, triangles: couleurs.length }; },
  };
  return S;
}

/** Les anneaux d'un tube le long de points [x, y, z, rayon], dans le plan de l'un d'eux (un mât, un bras courbe). */
function tube(points, n, o) {
  return points.map(([x, y, z, r], i) => {
    const A = points[Math.max(0, i - 1)], B = points[Math.min(points.length - 1, i + 1)], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1;
    // (le mât monte puis se penche vers +x : u reste dans ce plan, w en travers)
    const dx = d[0] / l, dy = d[1] / l;
    return { n, r, o: [x, y, z], u: [dy, -dx, 0], w: [0, 0, 1], ...o, ...(typeof o.par === 'function' ? o.par(i / (points.length - 1), y) : null) };
  });
}
/** Un arrondi entre les points donnés (Catmull-Rom), n pas par morceau. */
function courbe(P, n = 4) {
  const S = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n; S.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  }
  S.push(P[P.length - 1]);
  return S;
}

// ---------------------------------------------------------------- Les formes (gardées : une lampe se répète souvent)
const FORMES = new Map();
const forme = (cle, faire) => { let g = FORMES.get(cle); if (!g) FORMES.set(cle, g = faire()); return g; };
/** Pose une forme gardée ; lisse : sans facettes du tout. */
function poser(a, f, c, o) {
  const { teintes } = f;
  return a.piece(f, c, { fil: false, trait: false, couleurs: f.couleurs, parSommet: (x, y, z, n) => teintes[n], ...o });
}
const noter = (a, type, x, y, z, h, plus) => { (a.lampes ||= []).push({ type, x, y, z, h, ...plus }); };

/**
 * La lanterne de pierre de Kasuga (春日灯籠), haute de 1 : le socle enterré et son bourrelet, le fût rond et sa bague, le plateau évasé, la chambre aux six fenêtres de papier, le chapeau
 * aux coins relevés, le bouton en oignon. La flamme est à 0,69.
 */
function kasuga(pres, { c, c2, mousse, lune, eteinte }) {
  return forme(`kasuga${pres}${c}${c2}${mousse}${eteinte}${JSON.stringify(lune)}`, () => {
    const S = peau(), N = pres ? 12 : 6, m = (part) => ({ t: mousse ? (ang) => Math.max(0, part * mousse * (0.75 + 0.45 * Math.sin(ang * 2 + 1) + 0.2 * Math.sin(ang * 5))) : part * 0.6 });
    const pierre = (L) => L.map((q) => ({ n: N, c, c2: mousse ? MOUSSE : c2, ...q }));
    S.anneaux(pierre(pres ? [
      { r: 0.178, y: -0.18, p: 1, k: 0.7 }, { r: 0.178, y: 0.045, p: 1, k: 0.86 }, { r: 0.165, y: 0.064, p: 0.9, k: 1.02, ...m(0.55) }, { r: 0.118, y: 0.084, p: 0.35, k: 0.98, ...m(0.7) }, { r: 0.09, y: 0.118, k: 0.94, ...m(0.2) },
      { r: 0.074, y: 0.15, k: 0.9 }, { r: 0.068, y: 0.31, k: 0.96 }, { r: 0.083, y: 0.324, k: 0.98 }, { r: 0.083, y: 0.35, k: 1.02, ...m(0.2) }, { r: 0.068, y: 0.364, k: 0.94 }, { r: 0.071, y: 0.49, k: 0.88 },
      { r: 0.105, y: 0.525, p: 0.3, k: 0.86 }, { r: 0.152, y: 0.556, p: 0.95, k: 0.9 }, { r: 0.156, y: 0.592, p: 1, k: 1.02 }, { r: 0.112, y: 0.606, p: 1, k: 0.92, ...m(0.35) },
    ] : [{ r: 0.178, y: -0.18, k: 0.8 }, { r: 0.178, y: 0.055, k: 0.95, ...m(0.5) }, { r: 0.076, y: 0.13, k: 0.94 }, { r: 0.074, y: 0.49, k: 0.9 }, { r: 0.156, y: 0.575, k: 0.96 }, { r: 0.112, y: 0.606, k: 0.92 }]));
    S.chambre({ y0: 0.606, y1: 0.764, r0: 0.112, r1: 0.108, c, k: 0.99, lune, simple: !pres, ...(eteinte ? { papier: '#5a4c40', bas: '#40362e', v: c } : { v: LAMPE }) });
    // le chapeau : le dessous, le bord épais aux coins relevés, puis la pente creuse jusqu'au bouton
    S.anneaux(pierre(pres ? [
      { r: 0.108, y: 0.764, p: 1, k: 0.66 }, { n: 24, r: 0.226, y: 0.757, p: 0.86, leve: 0.04, k: 0.74 }, { n: 24, r: 0.232, y: 0.784, p: 0.86, leve: 0.043, k: 1, ...m(0.5) }, { r: 0.146, y: 0.826, p: 0.8, leve: 0.008, k: 1.03, ...m(0.8) },
      { r: 0.082, y: 0.868, p: 0.5, k: 1.02, ...m(0.55) }, { n: 8, r: 0.036, y: 0.896, k: 0.86 }, { n: 8, r: 0.052, y: 0.93, k: 1.02 }, { n: 8, r: 0.044, y: 0.958, k: 1.05, ...m(0.4) }, { n: 8, r: 0.02, y: 0.982, k: 1.04, ...m(0.4) },
    ] : [{ r: 0.108, y: 0.764, k: 0.7 }, { r: 0.236, y: 0.8, k: 0.95, ...m(0.5) }, { r: 0.1, y: 0.848, k: 1.03, ...m(0.7) }, { r: 0.034, y: 0.9, k: 0.9 }, { r: 0.052, y: 0.935, k: 1.03 }]));
    return S.bout([0, 1, 0], [c, c2, 0.3, 1.05], c).fini();
  });
}
/** Le manteau de neige d'une lanterne (Iiyama) : une peau sur son chapeau, qui en épouse les coins ; un bonnet sur son bouton. */
const coiffe = (pres, c) => forme(`coiffe${pres}${c}`, () => {
  const S = peau(), N = pres ? 12 : 6, L = (q) => ({ n: N, c, c2: c, ...q });
  S.anneaux([{ r: 0.215, y: 0.785, p: 0.86, leve: 0.042, k: 0.9 }, { r: 0.236, y: 0.808, p: 0.8, leve: 0.04 }, { r: 0.2, y: 0.85, p: 0.6, leve: 0.02 }, { r: 0.115, y: 0.9, p: 0.3 }, { r: 0.05, y: 0.925, k: 0.94 }, { r: 0.064, y: 0.95 }, { r: 0.056, y: 0.99 }].map(L));
  return S.bout([0, 1.03, 0], [c, c, 0, 1], c).fini();
});
/**
 * Pose une lanterne de pierre haute de h, le pied (enterré) à la hauteur y. o : ry (un coin devant ; un tour de 30° met une fenêtre devant), mousse (0 à 1), lune (chambre), c, c2 (la pierre, ses
 * arêtes au soleil), neige (la couleur de son manteau), eteinte (son papier sombre, qui ne s'allume pas).
 */
export function lanternePierre(a, x, y, z, h = 1.75, { ry = 0, mousse = 0, lune = null, c = C.pierre2, c2 = '#e4dfd2', neige = null, eteinte = false, note = 'pierre' } = {}) {
  if (a.muet) return a;
  noter(a, note, x, y, z, h);
  const q = { c, c2, mousse, lune, eteinte }, o = { x, y, z, ry, s: h };
  a.niveau(3, () => { poser(a, kasuga(true, q), c, o); if (neige) poser(a, coiffe(true, neige), neige, o); });
  a.niveau(4, () => { poser(a, kasuga(false, q), c, o); if (neige) poser(a, coiffe(false, neige), neige, o); });
  return a;
}
/** La hauteur du feu d'une lanterne de pierre haute de h (sa lumière : lueurs.js). */
export const FLAMME = 0.685;
/** La hauteur d'une lanterne() de grosseur s, l'ancienne mesure (0,29 s) : ramenée entre 1,6 et 2 m, sauf les petites (moins de 1,2 m), qui le sont exprès. */
export const hauteurDe = (s) => { const h = 0.29 * s; return h < 1.2 ? h : Math.min(2, Math.max(1.6, h)); };
/** Ce que lanterne() dessine dans le style doux (modeles3d.js). */
function lanterne(a, x, z, s, y0) { return lanternePierre(a, x, y0, z, hauteurDe(s), { ry: Math.PI / 6 * (Math.round(x * 3 + z) % 2) }); }

/**
 * La lanterne de papier (chōchin) : ses côtes, sa bague noire en haut et en bas, son attache. Haute de 1 entre ses deux bagues ; même place et même taille que l'ancienne (rayon 0,03 s).
 */
function papier(pres, c) {
  return forme(`papier${pres}${c}`, () => {
    const S = peau(), n = pres ? 12 : 8, nb = pres ? 12 : 4, noir = C.noir, L = [];
    // (le galbe : presque droit au milieu, vite rentré aux deux bouts ; un creux entre deux côtes)
    const R = (t) => 0.0205 + 0.0105 * (1 - Math.abs(2 * t - 1) ** 2.6), bague = (r, y, k = 1, q = n) => ({ n: q, r, y, c: noir, k, v: noir });
    for (let i = 0; i <= nb; i++) {
      const t = i / nb, creux = pres && i % 2 === 0, chaud = 0.24 * (1 - Math.abs(2 * t - 1) ** 2);
      L.push({ n, r: R(t) * (creux && i && i < nb ? 0.945 : 1), y: -0.034 + 0.064 * t, c, c2: '#ffdf9e', t: creux ? chaud * 0.5 : chaud, k: creux ? 0.8 : 1, v: i ? VERRE : noir });
    }
    S.anneau(bague(0.0205, -0.0415)).bout([0, -0.0425, 0], [noir, noir, 0, 0.8], noir, true);
    if (pres) S.anneau(bague(0.0215, -0.034, 1.25));
    S.anneaux(L);
    if (pres) S.anneau(bague(0.0215, 0.031, 1.1));
    S.anneau(bague(0.0205, 0.038, 1.25));
    if (pres) S.anneau(bague(0.0035, 0.0395, 1, 6)).anneau(bague(0.0022, 0.05, 1, 6));
    return S.bout([0, pres ? 0.0505 : 0.041, 0], [noir, noir, 0, 1], noir).fini();
  });
}
/** Pose une lanterne de papier, son milieu en x, y, z. c : son papier ; seul : sans dessin de loin (un modèle qui bouge n'a pas de niveaux) ; haut : la hauteur de la poutre où monte sa ficelle. */
export function lanternePapier(a, x, y, z, s = 6, c = C.rouge, { seul = false, haut = null, note = 'papier' } = {}) {
  if (a.muet) return a;
  noter(a, note, x, y, z, 0.093 * s, { s });
  if (haut) a.cylindre(0.009, 0.009, haut - y - 0.037 * s, 4, C.noir, { x, y: (haut + y + 0.037 * s) / 2, z, trait: false });
  const o = { x, y, z, s };
  if (seul) return poser(a, papier(true, c), C.noir, o);
  a.niveau(3, () => poser(a, papier(true, c), C.noir, o));
  a.niveau(4, () => poser(a, papier(false, c), C.noir, o));
  return a;
}
/** Un rond peint sur le papier d'une lanterne (le soleil rouge d'Isaniwa), du côté [dx, dz] : il en suit le galbe, 8 mm devant ses côtes. r : son rayon, en mètres. */
export function rond(a, x, y, z, s, [dx, dz], r, c) {
  if (a.muet) return a;
  const R = 0.031 * s + 0.008, pos = [], P = (q, i) => { const t = (i / 12) * TOUR, u = q * Math.cos(t); return [u, q * Math.sin(t), Math.sqrt(R * R - u * u)]; }, F = (...L) => { for (const p of L) pos.push(...p); };
  for (let i = 0; i < 12; i++) F(P(0, 0), P(r * 0.55, i), P(r * 0.55, i + 1), P(r * 0.55, i), P(r, i), P(r, i + 1), P(r * 0.55, i), P(r, i + 1), P(r * 0.55, i + 1));
  return a.piece({ type: 'Lampe', index: null, attributes: { position: { array: new Float32Array(pos) } } }, c, { x, y, z, ry: Math.atan2(dx, dz), trait: false, fil: false, sorte: 'lumiere' });
}

/**
 * La lanterne « à regarder la neige » (雪見灯籠), basse et large, qu'on pose au bord de l'eau : trois pieds en arceaux, un grand chapeau. Haute de 1.
 */
function yukimi(pres, { c, c2, mousse }) {
  return forme(`yukimi${pres}${c}${c2}${mousse}`, () => {
    const S = peau(), N = pres ? 12 : 6, m = (part) => ({ t: mousse ? (ang) => Math.max(0, part * mousse * (0.8 + 0.45 * Math.sin(ang * 2 + 2))) : part * 0.6 }), pierre = (L) => L.map((q) => ({ n: N, c, c2: mousse ? MOUSSE : c2, ...q }));
    // (les pieds : le bas de la jupe descend dans le sol trois fois par tour, et remonte en arche entre deux)
    const arche = (ang) => { const d = Math.abs(((ang + TOUR / 6) % (TOUR / 3)) - TOUR / 6), f = Math.min(1, Math.max(0, (d - 0.13) / 0.36)); return -0.42 * (1 - f * f * (3 - 2 * f)); }, J = pres ? 24 : 12;
    S.anneau({ n: N, r: 0.2, y: 0.28, c, k: 0.5 }).bout([0, 0.29, 0], [c, c, 0, 0.45], c, true);
    S.anneaux(pierre([{ n: J, r: 0.25, y: 0.27, h: arche, k: 0.62 }, { n: J, r: 0.36, y: 0.265, h: arche, k: 0.9 }, { n: J, r: 0.35, y: 0.33, k: 0.98 }, pres && { r: 0.4, y: 0.365, p: 0.8, k: 0.9 }, { r: 0.41, y: 0.405, p: 1, k: 1.02 }, { r: 0.25, y: 0.42, p: 1, k: 0.92, ...m(0.4) }].filter(Boolean)));
    S.chambre({ y0: 0.42, y1: 0.63, r0: 0.25, r1: 0.24, c, simple: !pres, v: LAMPE });
    S.anneaux(pierre(pres ? [
      { r: 0.24, y: 0.63, p: 1, k: 0.64 }, { n: 24, r: 0.54, y: 0.615, p: 0.7, leve: 0.05, k: 0.72 }, { n: 24, r: 0.555, y: 0.655, p: 0.7, leve: 0.052, k: 1, ...m(0.6) }, { r: 0.36, y: 0.74, p: 0.6, k: 1.03, ...m(0.9) }, { r: 0.17, y: 0.81, p: 0.3, k: 1.02, ...m(0.7) },
      { n: 8, r: 0.07, y: 0.842, k: 0.86 }, { n: 8, r: 0.095, y: 0.895, k: 1.02 }, { n: 8, r: 0.075, y: 0.945, k: 1.05, ...m(0.4) },
    ] : [{ r: 0.24, y: 0.63, k: 0.7 }, { r: 0.56, y: 0.67, k: 0.95, ...m(0.5) }, { r: 0.17, y: 0.81, k: 1.03, ...m(0.8) }, { r: 0.08, y: 0.9, k: 1 }]));
    return S.bout([0, 1, 0], [c, c2, 0.3, 1.05], c).fini();
  });
}
/** Pose une lanterne basse au bord de l'eau, haute de h (sa flamme : à 0,53 h). */
export function lanterneBasse(a, x, y, z, h = 1.1, { ry = 0, mousse = 0, c = C.pierre2, c2 = '#e4dfd2' } = {}) {
  if (a.muet) return a;
  noter(a, 'basse', x, y, z, h);
  a.niveau(3, () => poser(a, yukimi(true, { c, c2, mousse }), c, { x, y, z, ry, s: h }));
  a.niveau(4, () => poser(a, yukimi(false, { c, c2, mousse }), c, { x, y, z, ry, s: h }));
  return a;
}

/** La lanterne de bronze pendue (釣灯籠) des galeries d'Itsukushima, avec sa chaîne longue de `chaine` : le bas de la lanterne à y = 0, haute de 0,5 m. */
function pendue(pres, { c, c2, chaine }) {
  return forme(`pendue${pres}${c}${c2}${chaine}`, () => {
    const S = peau(), N = pres ? 12 : 6, bronze = (L) => L.map((q) => ({ n: N, c, c2, ...q }));
    S.anneau({ n: N, r: 0.045, y: 0.012, c, k: 0.7 }).bout([0, -0.02, 0], [c, c, 0, 0.6], c, true);
    S.anneaux(bronze([pres && { r: 0.11, y: 0.045, p: 0.6, k: 0.8 }, { r: 0.155, y: 0.075, p: 1, k: 1.05, t: 0.4 }, pres && { r: 0.155, y: 0.095, p: 1, k: 1.05, t: 0.5 }, { r: 0.12, y: 0.1, p: 1, k: 0.85 }].filter(Boolean)));
    S.chambre({ y0: 0.1, y1: 0.3, r0: 0.12, r1: 0.12, c, simple: !pres, v: LAMPE });
    S.anneaux(bronze([
      { r: 0.12, y: 0.3, p: 1, k: 0.6 }, { n: pres ? 24 : 6, r: 0.215, y: 0.292, p: 0.86, leve: 0.032, k: 0.7 }, pres && { n: 24, r: 0.22, y: 0.31, p: 0.86, leve: 0.034, k: 1.1, t: 0.6 }, { r: 0.115, y: 0.355, p: 0.7, k: 1, t: 0.3 }, { n: pres ? 8 : 6, r: 0.032, y: 0.4, k: 0.9 },
      pres && { n: 8, r: 0.042, y: 0.425, k: 1.1, t: 0.5 }, { n: 5, r: 0.011, y: 0.455, k: 0.85 }, { n: 5, r: 0.009, y: 0.455 + chaine, k: 0.85 },
    ].filter(Boolean)));
    return S.bout([0, 0.46 + chaine, 0], [c, c, 0, 0.85], c).fini();
  });
}
/** Pend une lanterne de bronze : haut, l'endroit de la poutre où sa chaîne s'attache ; chaine : sa longueur. */
export function lanternePendue(a, x, haut, z, chaine = 0.2, { ry = 0, k = 1, c = '#8a7a55', c2 = '#d9c48c' } = {}) {
  if (a.muet) return a;
  const y = haut - (0.455 + chaine) * k, o = { x, y, z, ry, s: k };
  noter(a, 'pendue', x, y, z, 0.46 * k);
  a.niveau(3, () => poser(a, pendue(true, { c, c2, chaine }), c, o));
  a.niveau(4, () => poser(a, pendue(false, { c, c2, chaine }), c, o));
  return a;
}

/**
 * La tête d'une lampe de campagne, au bout d'un tube qui finit vers le bas en x, y : une cloche d'émail, l'ampoule ronde dessous. (Les anneaux gardent les axes du tube : u vers -x.)
 */
const cloche = (x, y, k, c, c2, pres) => {
  const q = (r, dy, o) => ({ n: pres ? 14 : 6, r: r * k, o: [x, y - dy * k, 0], u: [-1, 0, 0], w: [0, 0, 1], c, c2, ...o }), l = (r, dy, t) => q(r, dy, { c: PAPIER_BAS, c2: PAPIER, t, v: LAMPE });
  return pres ? [q(0.075, 0.02, { k: 0.95 }), q(0.09, 0.08, { k: 1.05, t: 0.2 }), q(0.2, 0.13, { k: 1.1, t: 0.35 }), q(0.3, 0.24, { k: 1, t: 0.15 }), q(0.31, 0.275, { k: 0.95 }), q(0.27, 0.27, { c: '#f4ecd8', k: 0.9 }), q(0.155, 0.2, { c: '#fff3d8', k: 1 }), l(0.15, 0.24, 0.8), l(0.13, 0.33, 1), l(0.075, 0.385, 0.8)]
    : [q(0.09, 0.06, { k: 1 }), q(0.31, 0.27, { k: 1, t: 0.2 }), l(0.14, 0.24, 0.8), l(0.12, 0.35, 1)];
};
/** Un lampadaire de campagne, son mât en x = 0 : un manchon au pied, un bras courbe, une cloche d'émail et son ampoule. h : la hauteur du sommet de la crosse ; bras : jusqu'où elle avance. */
function campagne(pres, { h, bras, c, c2 }) {
  return forme(`campagne${pres}${h}${bras}${c}${c2}`, () => {
    const S = peau(), n = pres ? 8 : 5;
    const crosse = courbe([[0, h - 0.75, 0, 0.05], [0.06 * bras, h - 0.3, 0, 0.046], [0.42 * bras, h, 0, 0.042], [0.86 * bras, h - 0.08, 0, 0.04], [bras, h - 0.36, 0, 0.04]], pres ? 3 : 1);
    S.anneaux(tube([[0, -0.3, 0, 0.1], [0, 0.42, 0, 0.1], [0, 0.5, 0, 0.062], ...(pres ? [[0, h * 0.5, 0, 0.056]] : []), ...crosse], n, { c, c2, par: (f) => ({ k: f < 0.12 ? 0.82 : 1, t: 0.25 }) }));
    S.anneaux(cloche(bras, h - 0.36, 1, c, c2, pres));
    return S.bout([bras, h - 0.36 - (pres ? 0.4 : 0.38), 0], [PAPIER, PAPIER, 0, 1], LAMPE).fini();
  });
}
/** Pose un lampadaire de campagne ; vers : [dx, dz], le côté où penche sa crosse (la lampe est à `bras` de ce côté, son ampoule à h - 0,68). */
export function lampadaireCampagne(a, x, y, z, [dx, dz] = [1, 0], { h = 4, bras = 0.95, c = '#6f8f8a', c2 = '#c9d6cc' } = {}) {
  if (a.muet) return a;
  noter(a, 'lampadaire', x, y, z, h);
  const o = { x, y, z, ry: Math.atan2(-dz, dx) };
  a.niveau(3, () => poser(a, campagne(true, { h, bras, c, c2 }), c, o));
  a.niveau(4, () => poser(a, campagne(false, { h, bras, c, c2 }), c, o));
  return a;
}
/** Un lampadaire à globe, haut de h (le bas du verre) : une embase, un mât fin, une coupe, une boule de verre de rayon r (un pont, un toit de ville). */
function globe(pres, { h, r, c, c2 }) {
  return forme(`globe${pres}${h}${r}${c}${c2}`, () => {
    const S = peau(), n = pres ? 10 : 6, L = (L) => L.map((q) => ({ n, c, c2, ...q })), b = pres ? 6 : 4;
    S.anneaux(L([{ r: 0.1, y: -0.2, k: 0.8 }, { r: 0.1, y: 0.1, k: 0.9 }, { r: 0.05, y: 0.2, t: 0.2 }, { r: 0.04, y: h - 0.12, t: 0.2 }, { r: r * 0.62, y: h - 0.01, t: 0.4 }, { r: r * 0.62, y: h + 0.02, k: 0.9 }]));
    for (let i = 1; i < b; i++) { const an = -0.95 + (i / b) * (Math.PI / 2 + 0.95); S.anneau({ n, r: r * Math.cos(an), y: h + r * (0.75 + Math.sin(an)), c: PAPIER_BAS, c2: PAPIER, t: i / b, v: LAMPE }); }
    return S.bout([0, h + r * 1.75, 0], [PAPIER, PAPIER, 0, 1], LAMPE).fini();
  });
}
/** Pose un lampadaire à globe (sa flamme : à h + 0,75 r). */
export function lampadaireGlobe(a, x, y, z, { h = 2.6, r = 0.18, c = '#6f8f8a', c2 = '#c9d6cc' } = {}) {
  if (a.muet) return a;
  noter(a, 'lampadaire', x, y, z, h + r * 1.75);
  a.niveau(3, () => poser(a, globe(true, { h, r, c, c2 }), c, { x, y, z }));
  a.niveau(4, () => poser(a, globe(false, { h, r, c, c2 }), c, { x, y, z }));
  return a;
}

/** Un lampadaire de fonte à l'ancienne, d'une ville d'eaux de l'ère Meiji : un socle à huit pans, un fût qui s'affine et sa bague, une lanterne de verre à six pans, son petit toit. */
function retro(pres, { h, c, c2 }) {
  return forme(`retro${pres}${h}${c}${c2}`, () => {
    const S = peau(), N = pres ? 8 : 6, V = pres ? 12 : 6, fonte = (L) => L.map((q) => ({ n: N, c, c2, cotes: 8, ...q })), six = (q) => ({ n: V, cotes: 6, ...q });
    S.anneaux(fonte(pres ? [
      { r: 0.23, y: -0.25, p: 1, k: 0.7 }, { r: 0.23, y: 0.12, p: 1, k: 0.85 }, { r: 0.19, y: 0.17, p: 1, t: 0.25 }, { r: 0.135, y: 0.4, t: 0.08 }, { r: 0.1, y: 0.52, k: 0.9 }, { r: 0.13, y: 0.56, t: 0.25 }, { r: 0.13, y: 0.61, t: 0.25 }, { r: 0.08, y: 0.68, k: 0.9 },
      { r: 0.056, y: h - 1.12, t: 0.06 }, { r: 0.09, y: h - 1.08, t: 0.25 }, { r: 0.09, y: h - 1.03, t: 0.25 }, { r: 0.052, y: h - 0.98, k: 0.88 }, { r: 0.06, y: h - 0.86, k: 0.92 }, six({ r: 0.15, y: h - 0.76, p: 0.9, t: 0.1 }), six({ r: 0.165, y: h - 0.72, p: 1, t: 0.25 }), six({ r: 0.15, y: h - 0.7, p: 1, k: 0.85 }),
    ] : [{ r: 0.21, y: -0.25, k: 0.8 }, { r: 0.2, y: 0.15 }, { r: 0.09, y: 0.62 }, { r: 0.06, y: h - 0.9 }, { r: 0.15, y: h - 0.7 }]));
    S.chambre({ y0: h - 0.7, y1: h - 0.27, r0: 0.15, r1: 0.205, c, k: 1, montant: 0.1, seuil: 0.06, retrait: 0.07, simple: !pres, v: LAMPE });
    S.anneaux(fonte(pres ? [
      six({ r: 0.205, y: h - 0.27, p: 1, k: 0.7 }), six({ r: 0.25, y: h - 0.275, p: 1, k: 0.8 }), six({ r: 0.255, y: h - 0.24, p: 1, t: 0.3 }), six({ r: 0.15, y: h - 0.14, p: 0.6, t: 0.12 }), { r: 0.06, y: h - 0.08, k: 0.9 }, { r: 0.045, y: h - 0.05, k: 0.85 }, { r: 0.062, y: h, t: 0.3 }, { r: 0.03, y: h + 0.05, t: 0.3 },
    ] : [{ r: 0.255, y: h - 0.25 }, { r: 0.06, y: h - 0.08 }, { r: 0.06, y: h }]));
    return S.bout([0, h + 0.08, 0], [c, c2, 0.3, 1], c).fini();
  });
}
/** Pose un lampadaire de fonte haut de h (sa flamme : à h - 0,48). */
export function lampadaireRetro(a, x, y, z, { h = 3.6, ry = 0, c = '#3d4a4c', c2 = '#9fb0a8' } = {}) {
  if (a.muet) return a;
  noter(a, 'lampadaire', x, y, z, h);
  a.niveau(3, () => poser(a, retro(true, { h, c, c2 }), c, { x, y, z, ry }));
  a.niveau(4, () => poser(a, retro(false, { h, c, c2 }), c, { x, y, z, ry }));
  return a;
}

/**
 * La lanterne de papier sur sa perche de bambou, près de l'étal de Bunbuku : la perche plantée dans le sol se courbe d'elle-même sous le poids, la ficelle descend de sa pointe jusqu'à l'attache.
 * vers : [dx, dz], le côté où elle se penche ; s : la grosseur de la lanterne. La flamme est à `bras` de ce côté, à y + h - 0,72 : rendue par perche() ([x, y, z]).
 */
function bambou(pres, { h, bras, bas }) {
  return forme(`bambou${pres}${h}${bras}${bas}`, () => {
    const S = peau(), n = pres ? 7 : 4, c = '#c2ad5e', c2 = '#e8d894', P = courbe([[0, h * 0.62, 0, 0.032], [0.05 * bras, h * 0.86, 0, 0.028], [0.45 * bras, h, 0, 0.02], [0.93 * bras, h - 0.06, 0, 0.012]], pres ? 3 : 1);
    // (les nœuds du bambou, tous les 45 cm)
    const mat = [[0, -0.3, 0, 0.036]];
    if (pres) for (let y = 0.18; y < h * 0.6; y += 0.45) mat.push([0, y - 0.03, 0, 0.034], [0, y, 0, 0.042], [0, y + 0.03, 0, 0.034]);
    S.anneaux(tube([...mat, ...P, [bras, h - 0.1, 0, 0.007], [bras, h - 0.16, 0, 0.006], [bras, bas, 0, 0.006]], n, { c, c2, par: (f, y) => ({ t: 0.3, k: y < 0.1 ? 0.8 : pres && mat.some((q) => q[3] > 0.04 && Math.abs(q[1] - y) < 0.01) ? 0.82 : 1, ...(f > 0.93 ? { c: C.noir, c2: C.noir, k: 1.4 } : null) }) }));
    return S.bout([bras, bas - 0.01, 0], [C.noir, C.noir, 0, 1], C.noir).fini();
  });
}
export function perche(a, x, y, z, [dx, dz] = [1, 0], { h = 2.35, bras = 0.5, s = 6, c = C.rouge } = {}) {
  const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, yf = h - 0.72, F = [x + ux * bras, y + yf, z + uz * bras];
  if (a.muet) return F;
  const o = { x, y, z, ry: Math.atan2(-uz, ux) }, q = { h, bras, bas: yf + 0.046 * s };
  a.niveau(3, () => poser(a, bambou(true, q), '#c2ad5e', o));
  a.niveau(4, () => poser(a, bambou(false, q), '#c2ad5e', o));
  lanternePapier(a, ...F, s, c, { note: 'perche' });
  return F;
}

donnerLampes({ lanterne, chochin: lanternePapier, lanternePierre, perche });
