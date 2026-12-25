// ================================================================
//  Les assemblages des bâtiments (la balade V3, 2026-12-24 ; le style doux seulement). Le propriétaire : « la sensation d'une maquette
//  japonaise fabriquée à la main » ; ses priorités : les bâtiments, les arbres, les raccords et les ombres. Ce qui fait croire qu'une maison
//  a été bâtie, et pas pliée dans du carton : des pierres sous ses murs, un pied sous chaque poteau, des fenêtres en retrait dans leur
//  cadre, des chevrons sous un toit à deux pans (ceux d'un toitJapon sont faits par l'atelier : modeles3d.js, avantToit).
//  a : un atelier ; les mesures en mètres. Rien n'arrête ici : les murs du monde (monde.mur…) restent ceux du lieu, que ces pièces ne
//  dépassent pas de plus de 12 cm.
// ================================================================
import { hasard } from './monde.js';

const PI = Math.PI;
// (les quatre côtés d'un rectangle [x0, x1, z0, z1] : son milieu, sa longueur, vers où il regarde ; u de gauche à droite, vu de dehors)
const cote = (B, c) => {
  const [x0, x1, z0, z1] = B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return c === 's' ? { l: x1 - x0, ry: 0, en: (u, e) => [cx + u, z1 + e] } : c === 'n' ? { l: x1 - x0, ry: PI, en: (u, e) => [cx - u, z0 - e] }
    : c === 'e' ? { l: z1 - z0, ry: PI / 2, en: (u, e) => [x1 + e, cz - u] } : { l: z1 - z0, ry: -PI / 2, en: (u, e) => [x0 - e, cz + u] };
};

/**
 * Un rang de pierres posées au pied des murs du rectangle B, de y à y + h : larges de 45 à 80 cm, chacune sa largeur, son relief (2 à 7 cm devant le
 * mur) et son ton ; le dessus un peu rentré. o : cotes ('nseo'), avance (de combien le rang sort, au plus ; 0.07), sauf(cote, u) → vrai : pas de
 * pierre là (une porte, un perron) ; R (lx, y, lz, {ry…}) : B est dans ce repère ; graine : ses tirages à elle.
 */
export function soubassement(a, B, y, h, tons, o = {}) {
  const { cotes = 'nseo', avance = 0.07, sauf = null, R = (x, yy, z, q) => ({ x, y: yy, z, ...q }), graine = 0 } = o;
  for (const c of cotes) {
    const F = cote(B, c), bords = [-F.l / 2 - avance * 0.6];
    for (let i = 0; bords[bords.length - 1] < F.l / 2 + avance * 0.6 - 0.95; i++) bords.push(bords[bords.length - 1] + 0.45 + 0.36 * hasard(i * 3.7 + B[0] + graine, c.charCodeAt(0) + B[2]));
    bords.push(F.l / 2 + avance * 0.6);
    // (de loin, chaque suite de pierres n'est plus qu'un bandeau : 12 triangles au lieu de 12 par pierre)
    for (let i = 0, j; i + 1 < bords.length; i = j) {
      const vide = (k) => !!sauf?.(c, (bords[k] + bords[k + 1]) / 2), v = vide(i);
      for (j = i + 1; j + 1 < bords.length && vide(j) === v; j++);
      if (v) continue;
      const u = (bords[i] + bords[j]) / 2, p = 0.2 + avance * 0.65, [x, z] = F.en(u, avance * 0.65 - p / 2);
      a.niveau(4, () => a.boite(bords[j] - bords[i], h - 0.02, p, tons[0], R(x, y + h / 2 - 0.01, z, { ordre: 'YXZ', ry: F.ry })));
    }
    a.niveau(3, () => { for (let i = 0; i + 1 < bords.length; i++) {
      const u = (bords[i] + bords[i + 1]) / 2, l = bords[i + 1] - bords[i] - 0.014, q = hasard(i * 5.3 + 1, F.l + B[1] + c.charCodeAt(0) + graine);
      if (sauf?.(c, u)) continue;
      // (par crans : deux voisines n'ont jamais le même nu, ni le même dessus)
      const e = avance * (0.35 + 0.65 * ((Math.floor(q * 5) + (i % 2) * 0.5) / 5)), p = 0.2 + e, [x, z] = F.en(u, e - p / 2), hp = h - 0.012 * (i % 3) - (F.l === B[1] - B[0] ? 0 : 0.005);   // (aux coins, jamais le même dessus)
      a.boite(l, hp, p, tons[Math.floor(q * 7.9) % tons.length], R(x, y + hp / 2, z, { ordre: 'YXZ', ry: F.ry, nuance: 0.06, deformer: (px, py, pz) => (py > 0 ? [px * 0.965, py, pz > 0 ? pz - 0.018 : pz] : [px, py, pz]) }));
    } });
  }
  return a;
}

/** Le pied d'un poteau : un dé de pierre taillé en biseau, plus large que lui (l : le côté du poteau) ; son dessus à y + h. */
export function piedPierre(a, x, y, z, l, c, o = {}) {
  const h = o.h ?? 0.16, r = (l * (o.large ?? 1.75)) / Math.SQRT2;
  return a.cylindre(r * 0.86, r, h, 4, c, { x, y: y + h / 2, z, ry: PI / 4 + (o.ry || 0), nuance: 0.05 });
}

/**
 * Une fenêtre en retrait dans son cadre, sur la face F (faceDe : F(u, y, e, …)) : la vitre au nu du mur, un cadre épais qui avance de `creux` (12 cm),
 * dont l'ombre tombe sur le verre ; l'appui, qui dépasse ; o : e (le nu du mur), c (le cadre), vitre, n (les travées), traverse, appui (sa couleur), auvent
 * (la couleur d'un petit auvent au-dessus).
 */
export function fenetreCreuse(a, F, u, y, l, h, o = {}) {
  const e = o.e ?? 0, c = o.c, creux = o.creux ?? 0.12, n = o.n ?? Math.max(2, Math.round(l / 0.95)), ep = o.cadre ?? 0.1, pf = creux + 0.05, em = e + creux - pf / 2;
  a.boite(l + 0.02, h + 0.02, 0.05, o.vitre, F(u, y, e + 0.005, { trait: false }));
  for (const s of [-1, 1]) a.boite(ep, h + 2 * ep, pf, c, F(u + s * (l / 2 + ep / 2), y, em));
  a.boite(l, ep, pf - 0.012, c, F(u, y + h / 2 + ep / 2, em)).boite(l, ep, pf - 0.012, c, F(u, y - h / 2 - ep / 2, em));
  a.niveau(3, () => {
  for (let i = 1; i < n; i++) a.boite(0.06, h, 0.05, c, F(u - l / 2 + (i * l) / n, y, e + 0.045, { trait: false }));
  if (o.traverse !== false) a.boite(l, 0.05, 0.045, c, F(u, y + h * (o.haut ?? 0.18), e + 0.044, { trait: false }));
  a.boite(l + 2 * ep + 0.14, 0.07, pf + 0.09, o.appui ?? c, F(u, y - h / 2 - ep - 0.02, em + 0.045));
  });
  if (o.auvent) a.boite(l + 2 * ep + 0.3, 0.06, 0.42, o.auvent, F(u, y + h / 2 + ep + 0.13, e + 0.17, { rx: 0.3 }));
  return a;
}

/**
 * Les chevrons d'un toit à deux pans et sa planche de rive, sous les deux avant-toits. R(lx, y, lz, {rx}) : le repère du toit (le faîte le long de lx) ;
 * L : sa longueur ; p : la demi-largeur des murs, deb : de combien les pans débordent ; ang : leur pente ; yb : la hauteur du dessous du pan au droit des murs.
 */
export function chevronsPans(a, R, L, p, deb, ang, yb, c, bout, o = {}) {
  if (deb < 0.25) return a;
  const k = Math.max(0.62, Math.min(1.1, deb / 0.7)), l = 0.09 * k, h = 0.11 * k, n = Math.max(2, Math.round((L - 0.2) / (o.pas ?? 0.5))), lg = (deb - 0.02) / Math.cos(ang), y0 = yb - (h / 2 - 0.012) / Math.cos(ang);
  a.niveau(3, () => {
    for (const s of [-1, 1]) for (let i = 0; i <= n; i++) {
      const lx = -L / 2 + 0.1 + (i * (L - 0.2)) / n, m = p + (deb - 0.12) / 2, geo = R(lx, y0 - (m - p) * Math.tan(ang), s * m, { rx: s * ang });
      a.boite(l, h, lg, c, geo);
      const q = p + deb - 0.07;   // (à cheval sur le bout du chevron : 6 mm dehors)
      a.boite(l * 0.88, h * 0.88, 0.012, bout, R(lx, y0 - (q - p) * Math.tan(ang), s * q, { rx: s * ang, trait: false }));
    }
  });
  return a;
}

// (une bande de tuiles rondes le long de `pts`, du bord vers le haut : trois faces, et son bout rond au premier point ; t : la direction du bord)
function rangRond(pos, cols, pts, t, r, c, bout) {
  const anneaux = pts.map((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], n = Math.hypot(...d) || 1;
    // (la normale du pan : le bord en travers, la pente en long)
    let w = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]].map((v) => v / n);
    if (w[1] < 0) w = w.map((v) => -v);
    return [[-1, 0], [-0.5, 0.87], [0.5, 0.87], [1, 0]].map(([k, h]) => [0, 1, 2].map((a) => p[a] + t[a] * k * r + w[a] * (h * r - 0.012)));
  });
  // (tournée vers dehors, quel que soit le sens du bord)
  const face = (A, B, C, D, n, col) => {
    const u = [0, 1, 2].map((a) => B[a] - A[a]), v = [0, 1, 2].map((a) => C[a] - A[a]);
    const s = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    pos.push(...(s >= 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]).flat());
    cols.push(col, col);
  };
  for (let i = 0; i + 1 < anneaux.length; i++) for (let k = 0; k < 3; k++) {
    const n = k === 1 ? [0, 1, 0] : t.map((v, a) => v * (k - 1) + (a === 1 ? 0.6 : 0));
    face(anneaux[i][k], anneaux[i][k + 1], anneaux[i + 1][k + 1], anneaux[i + 1][k], n, c);
  }
  // (le bout : un disque à six pans, un peu plus gros que le rang, 1,5 cm devant le bord)
  const [p, q] = pts, L = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1, h = [(p[0] - q[0]) / L, 0, (p[2] - q[2]) / L], m = [p[0] + h[0] * 0.015, p[1] + r * 0.25, p[2] + h[2] * 0.015];
  const D = Array.from({ length: 6 }, (_, i) => { const b = (i * PI) / 3; return [m[0] + t[0] * Math.cos(b) * r * 1.15, m[1] + Math.sin(b) * r * 1.15, m[2] + t[2] * Math.cos(b) * r * 1.15]; });
  face(D[0], D[1], D[2], D[3], h, bout);
  face(D[0], D[3], D[4], D[5], h, bout);
}
const piece = (THREE, a, pos, cols, c, o) => {
  if (!pos.length) return a;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return a.piece(g, c, { ...o, couleurs: cols, trait: false });
};

/**
 * (V4) Les pierres d'une bande, taillées : des rangs inégaux, plus hauts au pied ; chaque pierre a sa face, 2 à 4 cm en avant, et son pourtour qui rentre en s'assombrissant
 * jusqu'au joint. Des rectangles de couleur posés à plat faisaient un carrelage. Quatre tons voisins (un sur huit plus sombre), au lieu de quatre tons écartés. De loin,
 * les mêmes pierres, à plat. pt(u, v) : un point de la bande ; L, H : sa longueur et sa hauteur ; n : [x, z], vers dehors ; tons : quatre couleurs, sombre :
 * celle des pierres foncées ; g0 : la graine. (Himeji ; le mur de l'esplanade de Gokayama.)
 */
export function pierresTaillees(THREE, a, pt, n, { v0 = 0, v1 = 1, L, H, dessus = false, g0 = 0, tons, sombre }) {
  const pres = [], loin = [], omb = [], cPres = [], cLoin = [], N = dessus ? [0, 1, 0] : [n[0], 0, n[1]];
  const nv = dessus ? 1 : Math.max(1, Math.round(H / 0.5)), poids = Array.from({ length: nv }, (_, j) => 0.82 + 0.3 * (j / nv) + 0.3 * hasard(j * 2.7 + g0, 3.1)), tot = poids.reduce((s, p) => s + p, 0);
  // (le sens des triangles : vers dehors, ou vers le haut)
  const p0 = pt(0, v0), p1 = pt(Math.min(1, 1 / L), v0), p2 = pt(0, v1), U = p1.map((v, i) => v - p0[i]), V = p2.map((v, i) => v - p0[i]);
  const endroit = (U[1] * V[2] - U[2] * V[1]) * N[0] + (U[2] * V[0] - U[0] * V[2]) * N[1] + (U[0] * V[1] - U[1] * V[0]) * N[2] > 0;
  const quad = (pos, A, B, C, D) => { for (const q of endroit ? [A, B, C, A, C, D] : [A, C, B, A, D, C]) pos.push(q[0], q[1], q[2]); return endroit ? [A, B, C, A, C, D] : [A, C, B, A, D, C]; };
  let v = v0;
  for (let j = 0; j < nv; j++) {
    const vb = j === nv - 1 ? v1 : v + ((v1 - v0) * poids[j]) / tot, hr = (H * (vb - v)) / (v1 - v0) || 0.4;
    // (d : le biais du joint, partagé par les deux pierres voisines ; droit aux deux bouts du mur)
    let u = 0, k = 0, d = 0, l = 0.25 + 0.5 * hasard(j * 1.7 + g0, j + 0.5);
    while (u < 1 - 1e-6) {
      let ub = Math.min(1, u + l / L);
      if ((1 - ub) * L < 0.35) ub = 1;
      const db = ub === 1 || dessus ? 0 : ((hasard(k * 2.9 + g0, j * 1.3 + 4) - 0.5) * 0.17) / L;
      const w = (ub - u) * L, q = (i) => hasard(k * 1.93 + i * 3.1 + g0, j * 2.17 + i), O = [pt(u + d, v), pt(ub + db, v), pt(ub - db, vb), pt(u - d, vb)];
      const e = dessus ? 0.012 : 0.018 + 0.026 * q(1), c = q(2) < 0.12 ? sombre : tons[Math.floor(q(3) * 4) % 4], t = 0.94 + 0.1 * q(4);
      const pu = (i) => Math.min(0.3, (0.055 + 0.07 * q(i)) / w) * (ub - u), pv = (i) => Math.min(0.3, (0.045 + 0.06 * q(i)) / hr) * (vb - v);
      const I = [pt(u + d + pu(5), v + pv(6)), pt(ub + db - pu(7), v + pv(8)), pt(ub - db - pu(9), vb - pv(10)), pt(u - d + pu(11), vb - pv(12))].map((s) => [s[0] + N[0] * e, s[1] + N[1] * e, s[2] + N[2] * e, t]);
      const B = O.map((s) => [s[0], s[1], s[2], 0.56]);
      for (const s of quad(pres, ...I)) omb.push(s[3]);
      for (let i = 0; i < 4; i++) for (const s of quad(pres, B[i], B[(i + 1) % 4], I[(i + 1) % 4], I[i])) omb.push(s[3]);
      for (let i = 0; i < 10; i++) cPres.push(c);
      quad(loin, ...O);
      cLoin.push(c, c);
      u = ub;
      d = db;
      k++;
      l = 0.5 + 0.6 * hasard(k * 2.3 + j, g0 + k);
    }
    v = vb;
  }
  const forme = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; };
  a.niveau(3, () => a.piece(forme(pres), tons[0], { couleurs: cPres, ombres: omb, nuance: 0.06 }));
  a.niveau(4, () => a.piece(forme(loin), tons[0], { couleurs: cLoin, nuance: 0.06 }));
}

/**
 * Les rangs de tuiles rondes (本瓦葺き) d'un toitJapon, en relief sur ses pans : droits, du bord jusqu'à l'arête ou au faîte, chacun fini à la rive par
 * son bout rond. T : { largeur, profondeur, h, ratio, creux, releve } ; o : la pose, c, bout (les couleurs), pas (l'écart, 0.32), r (leur rayon, 0.06),
 * haut (jusqu'où ils montent : 1, tout le pan ; 0.2 : la rive seulement). Près et à mi-distance (24 triangles par rang).
 */
export function rangsTuiles(THREE, a, T, o = {}) {
  const { largeur, profondeur, h, ratio, creux = 1.7, releve = 0.05 } = T, L = largeur / 2, P = profondeur / 2, { pas = 0.32, r = 0.06, haut = 1, c, bout = c, ...pose } = o;
  const pos = [], cols = [];
  for (const [demi, prof, axe, s] of [[L, P, 0, 1], [L, P, 0, -1], [P, L, 2, 1], [P, L, 2, -1]]) {
    const n = Math.max(1, Math.round((2 * demi - 0.5) / pas)), t = axe === 0 ? [1, 0, 0] : [0, 0, 1];
    for (let i = 0; i <= n; i++) {
      const w = -demi + 0.25 + (i * (2 * demi - 0.5)) / n;
      // (le long du bord, le point garde sa place w ; le pan se rétrécit en montant : il s'arrête à l'arête)
      const point = (v) => {
        let u = w / (demi * (1 - v + v * ratio));
        for (let q = 0; q < 3; q++) u = w / (demi * (1 - v + v * ratio) * (1 + 0.06 * Math.min(1, u ** 4) * (1 - v)));
        const e = Math.min(1, u ** 4), z = s * prof * (1 - v + v * ratio) * (1 + 0.06 * e * (1 - v)), y = h * v ** creux + releve * e * (1 - v) ** 2;
        return { u: Math.abs(u), p: axe === 0 ? [w, y, z] : [z, y, w] };
      };
      let vf = haut;
      while (vf > 0.04 && point(vf).u > 0.965) vf -= 0.02;
      if (vf <= 0.04) continue;
      const m = haut < 0.5 || vf < 0.35 ? 1 : 3;
      rangRond(pos, cols, Array.from({ length: m + 1 }, (_, j) => point((vf * j) / m).p), t, r, c, bout);
    }
  }
  a.niveau(3, () => piece(THREE, a, pos, cols, c, pose));
  return a;
}

/** Les mêmes rangs sur un toit à deux pans (pignon : longueur l en x, hauteur h, profondeur p) ; o : la pose, c, bout, pas, r. */
export function rangsPignon(THREE, a, l, h, p, o = {}) {
  const { pas = 0.34, r = 0.05, c, bout = c, ...pose } = o, pos = [], cols = [], n = Math.max(1, Math.round((l - 0.2) / pas));
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) {
    const x = -l / 2 + 0.1 + (i * (l - 0.2)) / n;
    rangRond(pos, cols, [[x, 0, (s * p) / 2], [x, h * 0.94, s * p * 0.03]], [1, 0, 0], r, c, bout);
  }
  a.niveau(3, () => piece(THREE, a, pos, cols, c, pose));
  return a;
}

/**
 * Le bord d'un pan de chaume (la V4, 2026-12-25, à la place des mèches en dents de scie) : un gros bourrelet de paille, coupé rond, le long du bord du toit et des
 * deux pignons. Son épaisseur et sa coupe ondulent doucement ; sa tranche va du clair (les bouts frais, en haut) au sombre (dessous). Le grand pan reste calme : essayées partout, les mèches faisaient des écailles sous la neige (V3). Tout dans le repère du bloc du pan, que pose met en place. S : la longueur de la pente (le bord en x = s·S/2) ; Lr : celle du toit (z) ;
 * dessus(x, z), dessous(x, z) : les hauteurs des deux faces ; graine : ses tirages.
 */
export function riveChaume(THREE, a, { S, Lr, s, dessus, dessous, c, parSommet, graine = 0, petite = false, pose }) {
  const pos = [], ombres = [], k0 = petite ? 0.62 : 1;
  const bruit = (v, q) => { const i = Math.floor(v), f = v - i, u = f * f * (3 - 2 * f); return (hasard(i * 1.7 + q, graine + q) * (1 - u) + hasard((i + 1) * 1.7 + q, graine + q) * u) * 2 - 1; };
  const tri = (A, B, C, sens) => { for (const p of sens < 0 ? [A, B, C] : [A, C, B]) { pos.push(p[0], p[1], p[2]); ombres.push(p[3]); } };
  const X = (m) => s * (S / 2 - m), haut = (m, z) => dessus(X(Math.max(0, m)), z), bas = (m, z) => dessous(X(Math.max(0, m)), z);
  // une bande tendue d'une coupe à la suivante ; sens : de quel côté elle regarde
  const tendre = (coupes, sens) => {
    for (let i = 0; i < coupes.length - 1; i++) for (let j = 0; j < coupes[i].length - 1; j++) {
      const A = coupes[i][j], B = coupes[i][j + 1], C = coupes[i + 1][j], D = coupes[i + 1][j + 1];
      tri(A, B, C, sens); tri(B, D, C, sens);
    }
    for (const [q, w] of [[coupes[0], -sens], [coupes[coupes.length - 1], sens]]) for (let j = 1; j < q.length - 1; j++) tri(q[0], q[j], q[j + 1], w);
  };
  // le bord du toit : la coupe, du dessus au dessous (m : la distance au bord le long de la pente ; négative : au-delà)
  const n = Math.max(6, Math.round(Lr / 0.55)), bord = Lr / 2 + 0.07 * k0, coupes = [];
  for (let i = 0; i <= n; i++) {
    const z = -bord + (2 * bord * i) / n, zi = Math.max(-Lr / 2, Math.min(Lr / 2, z)), p = bruit(z * 0.8, 1), q = bruit(z * 1.9, 5), r = i === 0 || i === n ? 0.6 : 1;
    const h = haut(0, zi), b = bas(0, zi), e = h - b;
    coupes.push([[X(1.25 * k0), haut(1.25 * k0, zi) - 0.05, z, 1], [X(0.7 * k0), haut(0.7 * k0, zi) + (0.05 + 0.02 * p) * k0 * r, z, 1.02], [X(0.2 * k0), h + (0.045 + 0.02 * q) * k0 * r, z, 1.05], [X(-0.03 * k0), h + 0.01, z, 1.08],
      [X(-(0.14 + 0.03 * p) * k0 * r), h - 0.2 * e, z, 1.02], [X(-(0.18 + 0.05 * q) * k0 * r), h - 0.52 * e, z, 0.86], [X(-(0.08 + 0.05 * p) * k0 * r), b - 0.03, z, 0.7],
      [X(0.12 * k0), b - (0.11 + 0.05 * q) * k0 * r, z, 0.58], [X(0.6 * k0), b + 0.02, z, 0.62]]);
  }
  tendre(coupes, s);
  // les pignons : le même bourrelet, qui monte le long de la coupe jusque sous le faîtage
  const ng = Math.max(5, Math.round((S - 0.4) / 0.6));
  for (const cz of [-1, 1]) {
    const zf = (cz * Lr) / 2, R = [];
    for (let i = 0; i <= ng; i++) {
      const m = 0.05 + ((S - 0.45) * i) / ng, p = bruit(m * 0.9 + cz * 7, 3), q = bruit(m * 2.1 + cz * 3, 8), h = haut(m, zf) - (i ? 0 : 0.12), b = bas(m, zf), e = h - b, x = X(m), zi = (d) => zf - cz * d;
      R.push([[x, haut(m, zi(0.8 * k0)) - (i ? 0.05 : 0.14), zi(0.8 * k0), 1], [x, haut(m, zi(0.36 * k0)) - (i ? 0 : 0.12) + (0.05 + 0.02 * p) * k0, zi(0.36 * k0), 1.03], [x, h + (0.05 + 0.02 * q) * k0, zi(0.12 * k0), 1.06], [x, h + 0.015, zi(-0.03 * k0), 1.08],
        [x, h - 0.22 * e, zi(-(0.12 + 0.03 * p) * k0), 1.0], [x, h - 0.55 * e, zi(-(0.15 + 0.04 * q) * k0), 0.86], [x, b, zi(-(0.06 + 0.03 * p) * k0), 0.7], [x, b - (0.1 + 0.03 * q) * k0, zi(0.1), 0.6], [x, b + 0.02, zi(0.5 * k0), 0.62]]);
    }
    tendre(R, s * cz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  a.niveau(3, () => a.piece(g, c, { ...pose, ombres, parSommet })); // (c : sa matière ; parSommet : la couleur du pan, pour qu'il s'y fonde)
  return a;
}

/** Le cadre en saillie d'une baie déjà posée à plat (l × h ; o : sa pose { x, y, z, ry }) : deux montants, un linteau, un appui qui dépasse ; la baie paraît en retrait de `creux`. */
export function cadreSaillant(a, l, h, o, c, creux = 0.11, ep = 0.1) {
  const co = Math.cos(o.ry || 0), si = Math.sin(o.ry || 0), F = (u, y, e, q) => ({ x: (o.x || 0) + u * co + e * si, y: o.y + y, z: (o.z || 0) - u * si + e * co, ry: o.ry || 0, ...q }), m = creux / 2 - 0.03;
  a.niveau(3, () => {
    for (const s of [-1, 1]) a.boite(ep, h + ep, creux + 0.06, c, F(s * (l / 2 + ep / 2), 0, m));
    a.boite(l + 2 * ep + 0.06, ep, creux + 0.09, c, F(0, h / 2 + ep / 2 + 0.01, m + 0.015)).boite(l + 2 * ep + 0.12, 0.07, creux + 0.16, c, F(0, -h / 2 - 0.045, m + 0.05));
  });
  return a;
}

/**
 * La finition d'une maison de boutique à deux pans (Udo, Yakushima, Motonosumi : la même, la façade vers +z, le faîte le long de x), dans son repère R :
 * le bout rond des rangs de tuiles aux deux avant-toits, une planchette au-dessus de l'enseigne ; et, sur chaque pignon qu'on voit (cotes : 1, -1), des pierres
 * au pied du mur, les couvre-joints des planches et leur lisse, la poutre, les poteaux et la traverse du pignon, sa petite grille, les bouts des pannes sous le
 * débord, la fleur de bois au faîte (懸魚), une fenêtre en retrait sous son auvent (sauf fenetres: false). W, D, F, HW, RH, EV, VG, EP : ceux de la maison.
 */
export function finirMaison(a, R, W, D, F, { HW, RH, EV, VG, EP, bois, boisClair, tuile, tuileFonce, vitre, pierres, cotes = [1, -1], fenetres = true, graine = 0 }) {
  const ang = Math.atan2(RH, D / 2), co = Math.cos(ang), larg = W + 2 * VG, yb = (z) => F + HW + RH * (1 - Math.abs(z) / (D / 2)), ze = D / 2 + EV;
  a.niveau(3, () => {
    for (const s of [1, -1]) for (let x = -larg / 2 + 0.16; x < larg / 2 - 0.1; x += 0.3) a.cylindre(0.068, 0.068, 0.05, 6, tuile, R(x, yb(ze) + EP / co + 0.018, s * (ze + 0.05), { rx: PI / 2, trait: false }));
    a.boite(3.56, 0.045, 0.17, bois, R(0, F + 2.645, D / 2 + 0.075));
  });
  for (const u of cotes) {
    // (le mur du pignon, vu de dehors : h le long du mur, y, e devant lui)
    const M = (h, y, e, q) => R(u * (W / 2 + e), y, -u * h, { ry: (u * PI) / 2, ...q });
    soubassement(a, [-W / 2, W / 2, -D / 2, D / 2], F - 0.17, 0.4, pierres, { cotes: u > 0 ? 'e' : 'o', avance: 0.15, R, graine });
    a.boite(D - 0.24, 0.2, 0.09, bois, M(0, F + HW + 0.02, 0.005)).boite(3.1, 0.13, 0.07, bois, M(0, F + HW + 0.72, 0.005));
    for (const h of [-0.62, 0.62]) a.boite(0.13, 0.62, 0.08, bois, M(h, F + HW + 0.39, 0.002));
    a.boite(0.13, RH - 0.98, 0.08, bois, M(0, F + HW + 0.785 + (RH - 0.98) / 2, 0.002));
    a.boite(0.9, 0.4, 0.03, '#3a322c', M(0, F + HW + 0.4, 0, { trait: false }));
    for (const h of [0, -D * 0.27, D * 0.27]) a.boite(0.15, 0.17, VG + 0.1, bois, M(h, yb(h) - 0.075, VG / 2 - 0.07));
    a.niveau(3, () => {
      for (let k = 0; k < 6; k++) a.boite(0.045, 0.4, 0.04, boisClair, M(-0.4 + k * 0.16, F + HW + 0.4, 0.03, { trait: false }));
      for (let h = -D / 2 + 0.55; h < D / 2 - 0.4; h += 0.62) a.boite(0.055, 0.66, 0.03, bois, M(h, F + 0.55, 0.03, { trait: false }));
      a.boite(D - 0.34, 0.075, 0.08, bois, M(0, F + 0.915, 0.025));
      a.cylindre(0.17, 0.12, 0.05, 6, bois, M(0, F + HW + RH - 0.1, VG + 0.075, { rx: PI / 2 }));
    });
    if (fenetres) fenetreCreuse(a, M, -0.35, F + 1.72, 1.7, 0.86, { c: bois, vitre, n: 4, haut: 0, auvent: tuileFonce, creux: 0.1 });
  }
  return a;
}

/**
 * La devanture en bois d'une vieille maison de rue (la balade V4, 2026-12-25 ; Beppu), bâtie en épaisseur : avant, un panneau plat sur le mur, et de loin un aplat brun.
 * Le mur du rez-de-chaussée s'arrête 36 cm derrière la façade ; devant, des poteaux, un linteau et un seuil de bois sombre, et entre eux des travées : un muret de deux rangs
 * de pierres, un appui, le fond 10 cm en retrait, les lattes (des carrés de 6 cm, un peu plus larges que leur vide). La porte, au milieu, est un vrai creux : ses deux
 * vantaux au fond, leur papier ambré, une pierre de seuil, le noren pendu devant à sa perche. Au-dessus du linteau, une bande de crépi clair : elle garde la façade lisible de loin.
 * F(u, y, e, q) : la pose d'une pièce (u : le long de la façade, e : devant le mur) ; o : l, y0 (le sol de la maison), h1, porte (sa largeur), B (le bois sombre), latte, fond, crepi,
 * pierres (deux tons), noren, pans, chute (la hauteur du noren), marque (« rond », « bande » ou rien), sorte (« lattes », « allege » : des planches sous une fenêtre à lattes,
 * « etal » : un comptoir ouvert et ses marchandises), graine. Rien ne sort de plus de 14 cm entre 20 cm et 2 m du sol.
 */
const FACES_LATTE = (face, cote) => [cote, cote, cote, cote, face, face, face, face, face, face, face, face]; // (les faces d'une boîte : x, −x, y, −y, z, −z)
export function devanture(THREE, a, F, o) {
  const { l, y0, h1, porte, B, latte, cote, fond, crepi, pierres, noren, pans = 3, chute = 0.72, marque = 'rond', sorte = 'lattes', graine = 0, papier = '#b8742e', panneau = '#7d5038' } = o;
  const LINTEAU = Math.min(2.14, h1 - 0.72), CREUX = 0.36, pied = 0.34, haut = h1 - 0.26, h0 = (i, j) => hasard(graine * 1.3 + i * 3.1, j * 2.7 + 0.6);
  const bord = l / 2 - 0.23, jambe = porte / 2 + 0.08;
  // le linteau, d'un bout à l'autre ; la bande de crépi au-dessus, ses petits montants
  a.boite(2 * bord, 0.16, CREUX + 0.1, B, F(0, y0 + LINTEAU + 0.08, 0.1 - (CREUX + 0.1) / 2));
  a.boite(2 * bord, haut - LINTEAU - 0.14, CREUX - 0.02, crepi, F(0, y0 + (LINTEAU + 0.14 + haut) / 2 + 0.01, -(CREUX - 0.02) / 2 - 0.005, { trait: false }));
  // les montants de la porte
  for (const s of [-1, 1]) a.boite(0.16, LINTEAU + 0.02, CREUX + 0.07, B, F(s * jambe, y0 + LINTEAU / 2, 0.07 - (CREUX + 0.07) / 2));
  // les travées, de chaque côté
  const L = bord - jambe - 0.08, nt = Math.max(1, Math.round(L / 2.3)), lt = L / nt;
  for (const s of [-1, 1]) for (let i = 0; i < nt; i++) {
    const u = s * (jambe + 0.08 + (i + 0.5) * lt), fin = i === nt - 1, b = lt - (fin ? 0 : 0.14), uc = u - (fin ? 0 : s * 0.07), etal = sorte === 'etal' && s > 0, bas = sorte === 'allege' ? 0.98 : etal ? 0.8 : pied + 0.09;
    if (!fin) a.boite(0.14, haut - 0.02, CREUX + 0.04, B, F(s * (jambe + 0.08 + (i + 1) * lt) - s * 0.07, y0 + haut / 2, 0.04 - (CREUX + 0.04) / 2));
    // (le muret : deux rangs de pierres en quinconce ; au loin, un bloc)
    a.boite(b, pied, CREUX - 0.02, pierres[1], F(uc, y0 + pied / 2, 0.03 - (CREUX - 0.02) / 2, { trait: false }));
    a.niveau(3, () => { for (let r = 0; r < 2; r++) {
      const n = Math.max(2, Math.round(b / 0.56)), pas = b / n;
      for (let k = 0, x = -b / 2; x < b / 2 - 0.02; k++) {
        const g = Math.min(b / 2 - x, k || r ? pas * (0.86 + 0.28 * h0(k + r * 9, i + s)) : pas * 0.6), lg = b / 2 - x - g < 0.16 ? b / 2 - x : g;
        a.boite(lg - 0.016, pied / 2 - 0.012, 0.1, pierres[Math.floor(h0(k, r + i * 3 + s) * 7.9) % pierres.length], F(uc + x + lg / 2, y0 + (r + 0.5) * (pied / 2) - 0.002, 0.012 + 0.012 * ((k + r) % 3), { nuance: 0.06 }));
        x += lg;
      }
    } });
    // l'appui, et ce qu'il porte
    a.boite(b, 0.1, CREUX + 0.07, B, F(uc, y0 + pied + 0.045, 0.09 - (CREUX + 0.07) / 2));
    if (sorte === 'allege') {
      a.boite(b, bas - pied - 0.14, CREUX - 0.06, latte, F(uc, y0 + (bas + pied) / 2, -0.03 - (CREUX - 0.06) / 2, { trait: false }));
      a.niveau(3, () => { for (let k = 1, n = Math.round(b / 0.3); k < n; k++) a.boite(0.035, bas - pied - 0.16, 0.03, B, F(uc - b / 2 + (k * b) / n, y0 + (bas + pied) / 2, -0.02, { trait: false })); });
      a.boite(b, 0.09, CREUX + 0.05, B, F(uc, y0 + bas - 0.045, 0.075 - (CREUX + 0.05) / 2));
    }
    if (etal) {
      // (l'étal : le fond clair d'une boutique, deux tablettes, des boîtes et des paniers)
      a.boite(b, bas - pied - 0.14, CREUX - 0.04, latte, F(uc, y0 + (bas + pied) / 2 + 0.01, 0.0 - (CREUX - 0.04) / 2, { trait: false }));
      a.boite(b, LINTEAU - bas, 0.05, papier, F(uc, y0 + (bas + LINTEAU) / 2, -CREUX + 0.03, { trait: false, sorte: 'lampe' }));
      a.boite(b, 0.06, CREUX + 0.08, latte, F(uc, y0 + bas - 0.03, 0.09 - (CREUX + 0.08) / 2)).boite(b, 0.05, 0.2, B, F(uc, y0 + bas + 0.62, -CREUX + 0.12));
      a.niveau(3, () => { for (const [r, y] of [[0, bas], [1, bas + 0.645]]) for (let k = 0, n = Math.floor(b / 0.27); k < n; k++) {
        const t = h0(k + r * 5, 3.3), v = r ? 0.24 : 0.3, h = v * (0.55 + 0.45 * h0(k, r + 6)), x = uc - b / 2 + ((k + 0.5) * b) / n;
        if (t < 0.55) a.boite(0.21, h, 0.16, o.boites[Math.floor(t * 40) % o.boites.length], F(x, y0 + y + h / 2, r ? -CREUX + 0.13 : -0.1));
        else a.cylindre(0.11, 0.085, h * 0.7, 8, latte, F(x, y0 + y + h * 0.35, r ? -CREUX + 0.13 : -0.1)).cylindre(0.09, 0.1, 0.05, 8, o.boites[k % o.boites.length], F(x, y0 + y + h * 0.7 + 0.02, r ? -CREUX + 0.13 : -0.1));
      } });
      continue;
    }
    // les lattes sur leur fond
    // (leurs côtés plus sombres que leur face : dans une rue, on les voit toujours de biais, et sans cela le mur entier prenait la couleur du bois)
    const hb = LINTEAU - bas, yb = y0 + bas + hb / 2, n = Math.max(3, Math.round(b / 0.235)), pas = b / n, large = pas * 0.52, motif = (h, peint) => ({ axe: 'z', haut: h, pas, peint });
    a.boite(b, hb, CREUX - 0.1, fond, F(uc, yb, -0.1 - (CREUX - 0.1) / 2, { trait: false, fondu: motif(0.1, { c: latte, x0: -b / 2 + pas / 2, part: large / pas, cotes: true }) }));
    for (let k = 0; k < n; k++) a.boite(large, hb, 0.07, latte, F(uc - b / 2 + (k + 0.5) * pas, yb, -0.035, { trait: false, fondu: { ...motif(0.108), epais: true }, couleurs: FACES_LATTE(latte, cote) }));
  }
  // la porte, au fond de son creux : deux vantaux, le bas plein, le haut de papier
  const hp = LINTEAU - 0.02, v = porte / 2, e = -CREUX + 0.05;
  a.boite(porte, hp * 0.42, 0.06, B, F(0, y0 + hp * 0.21, e)).boite(porte, hp * 0.58, 0.03, papier, F(0, y0 + hp * 0.71, e - 0.005, { trait: false, sorte: 'lampe' }));
  for (const s of [-1, 0, 1]) a.boite(s ? 0.09 : 0.12, hp, 0.09, B, F(s * (v - 0.045), y0 + hp / 2, e + 0.02));
  a.boite(porte, 0.1, 0.085, B, F(0, y0 + hp * 0.42, e + 0.02)).boite(porte, 0.1, 0.085, B, F(0, y0 + hp - 0.05, e + 0.02));
  a.niveau(3, () => {
    for (const s of [-1, 1]) {
      for (const q of [0.33, 0.67]) a.boite(0.03, hp * 0.55, 0.03, B, F(s * v * q, y0 + hp * 0.71, e + 0.02, { trait: false }));
      a.boite(v - 0.3, hp * 0.42 - 0.3, 0.02, panneau, F(s * v * 0.5, y0 + hp * 0.2, e + 0.035, { trait: false }));
    }
    a.boite(porte, 0.03, 0.03, B, F(0, y0 + hp * 0.7, e + 0.02, { trait: false }));
  });
  // la pierre du seuil, à cheval sur le socle
  a.boite(porte + 0.1, 0.12, CREUX + 0.12, pierres[0], F(0, y0 - 0.015, 0.12 - (CREUX + 0.12) / 2, { nuance: 0.03 }));
  // le noren : sa perche de bambou, ses pans fendus qui ondulent, leurs attaches, la marque de la maison
  const yp = y0 + LINTEAU - 0.05, w = porte / pans, ondule = (x, y, z) => [x * (1 - 0.03 * (0.5 - y / chute)), y, z + 0.016 * Math.sin((x / w) * 7 + 1.2) * (0.5 - y / chute)];
  a.boite(porte + 0.12, 0.045, 0.045, '#d3a35c', F(0, yp, 0.115));
  for (let k = 0; k < pans; k++) {
    const u = -porte / 2 + (k + 0.5) * w;
    a.piece(new THREE.BoxGeometry(w - 0.035, chute, 0.016, 4, 2, 1), noren, F(u, yp - 0.07 - chute / 2, 0.105, { deformer: ondule, nuance: 0.03 }));
    if (marque === 'bande') a.boite(w - 0.045, 0.07, 0.022, '#f2ead8', F(u, yp - 0.07 - chute * 0.86, 0.106, { trait: false }));
    a.niveau(3, () => { for (const s of [-0.32, 0, 0.32]) a.boite(0.06, 0.1, 0.02, noren, F(u + s * w, yp - 0.03, 0.12, { trait: false })); });
  }
  if (marque === 'rond') a.cylindre(0.16, 0.16, 0.012, 14, '#f2ead8', F(pans % 2 ? 0 : -w / 2, yp - 0.07 - chute * 0.46, 0.124, { rx: PI / 2, trait: false }));
  return a;
}

/**
 * La face sur la rue d'un immeuble (dogo.js, immeuble : Dōgo et la rue d'Isaniwa), bâtie travée par travée au lieu de deux planches lisses.
 * F : sa face (faceDe), B : son emprise, vers : le côté ; etages, n : les rangs et les travées de fenêtres du haut (les mêmes places qu'en « encre »).
 * En bas, un rang de pierres, une porte en retrait sous son noren, et de chaque côté des travées de 2 à 2,6 m : une claire-voie de bois (格子), une vitrine,
 * un rideau de fer, ou des planches à couvre-joints ; un auvent penché, ses chevrons et le bout rond de ses tuiles. En haut, des fenêtres en retrait dans
 * leur cadre, leur meneau et leur appui, un bandeau à chaque étage, un garde-corps ou un climatiseur ici et là. Rien ne sort de plus de 14 cm entre 20 cm et 2 m du sol : on marche à 30 cm du mur.
 */
export function facadeImmeuble(k, a, F, B, vers, etages, n, moderne, graine) {
  const { P, BOIS, BOIS_C, BOIS_CLAIR, TUILE, TUILE2, TUILE_B, NOIR, PIERRE, PIERRE_F, GRANIT_F } = k, large = F.l, h0 = (i, j) => hasard(graine * 1.7 + i, j * 2.3 + 0.4);
  const cadre = moderne ? '#5d5a57' : BOIS, ALU = '#a9adb0', uP = (hasard(graine, 13) - 0.5) * large * 0.4, xp = 0.95;
  const NORENS = ['#2c3e66', '#8a3a2e', '#4a6a3a', '#5a4a72', '#b8743a'], noren = NORENS[Math.floor(h0(1, 5) * NORENS.length)];
  // (V4, 2026-12-25 : chaque maison a son bois, du miel au brun fumé, et sa lumière : du papier ambré derrière les claires-voies et la porte, une étagère éclairée
  // dans les vitrines, deux lanternes ; avant, la rue entière était du même brun, percée de blanc)
  const [LAMBRIS, LATTE] = moderne ? ['#8f8a80', cadre] : [['#7d5038', '#6a4633'], ['#94663f', '#75492b'], ['#b57440', '#7d5038'], ['#75492b', '#6a4633']][Math.floor(h0(7, 2) * 4)];
  const AMBRE = ['#d9a055', '#c98a3e', '#e2b878'][Math.floor(h0(5, 8) * 3)], STORE = '#c4a469', VITRINE = '#96643a', ETALAGE = ['#a8443a', '#4a648e', '#c99a4a', '#6a8258', '#e6dcc6', '#7c5468'];
  // les étages : la baie, son cadre, son appui
  const lf = large / n - 1.0;
  for (let e = 0; e < etages; e++) {
    const y = 4.4 + e * 2.9;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * (large / n), vitre = hasard(graine + i, e + 9) > 0.3 ? P.shoji : P.vitreVille;
      a.boite(lf, 1.42, 0.05, vitre, F(u, y, 0.012, { trait: false }));
      for (const s of [-1, 1]) a.boite(0.1, 1.6, 0.17, cadre, F(u + s * (lf / 2 + 0.03), y, 0.065));
      a.boite(lf + 0.16, 0.1, 0.18, cadre, F(u, y + 0.75, 0.07)).boite(lf + 0.34, 0.08, 0.26, moderne ? GRANIT_F : BOIS_C, F(u, y - 0.78, 0.1));
      a.niveau(3, () => {
        const m = lf > 2.2 ? 3 : 2;
        for (let j = 1; j < m; j++) a.boite(0.05, 1.4, 0.05, cadre, F(u - lf / 2 + (j * lf) / m, y, 0.045, { trait: false }));
        const g = h0(i + 3, e + 11);
        // (un store de bambou à demi baissé, ici et là)
        if (h0(i + 21, e + 5) > 0.66) a.boite(lf - 0.04, 0.6, 0.035, STORE, F(u, y + 0.4, 0.075, { trait: false })).boite(lf, 0.05, 0.05, LATTE, F(u, y + 0.09, 0.08, { trait: false }));
        if (!moderne && g > 0.45) {
          // (le garde-corps : deux lisses et ses barreaux)
          for (const [yy, ep] of [[-0.18, 0.06], [-0.62, 0.05]]) a.boite(lf + 0.3, ep, 0.05, BOIS_C, F(u, y + yy, 0.215, { trait: false }));
          a.niveau(1, () => { for (let j = 0, q = Math.round(lf / 0.32); j <= q; j++) a.boite(0.035, 0.5, 0.035, BOIS_C, F(u - lf / 2 + (j * lf) / q, y - 0.42, 0.215, { trait: false })); });
        } else if (moderne && g > 0.62) {
          // (le climatiseur, sur ses deux équerres)
          a.boite(0.78, 0.56, 0.3, '#dcd9d0', F(u + lf * 0.2, y - 1.17, 0.2)).cylindre(0.2, 0.2, 0.02, 10, '#8f9296', F(u + lf * 0.2 - 0.12, y - 1.17, 0.352, { rx: PI / 2, trait: false }));
        }
      });
    }
    if (e) a.boite(large - 0.04, 0.12, 0.09, moderne ? GRANIT_F : BOIS, F(0, y - 1.42, 0.027));
  }
  a.boite(large - 0.04, 0.14, 0.1, moderne ? GRANIT_F : BOIS, F(0, 3.42, 0.035));
  // le bas : le fond des travées, les pierres du pied (sauf devant la porte)
  // (chaque pièce a sa profondeur derrière et son bout au coin : à la même place, deux faces de deux couleurs scintillent)
  a.boite(large - 0.15, 3.0, 0.05, LAMBRIS, F(0, 1.55, 0.013, { nuance: 0.03 }));
  soubassement(a, B, -0.04, 0.38, [PIERRE_F, PIERRE, '#a39c90'], { cotes: vers, avance: 0.13, sauf: (c, u) => Math.abs(u - uP) < xp + 0.35, graine });
  // la porte : ses montants, son linteau, une marche, son noren à trois pans
  a.boite(1.7, 2.2, 0.03, moderne ? P.vitreVille : AMBRE, F(uP, 1.12, 0.045, { trait: false, ...(moderne ? {} : { sorte: 'lampe' }) }));
  for (const s of [-1, 1]) a.boite(0.15, 2.4, 0.15, cadre, F(uP + s * 0.92, 1.18, 0.065));
  a.boite(2.1, 0.16, 0.22, cadre, F(uP, 2.4, 0.1)).boite(2.0, 0.07, 0.22, GRANIT_F, F(uP, 0.025, 0.12));
  for (let j = 0; j < 3; j++) a.boite(0.53, 0.66, 0.015, noren, F(uP + (j - 1) * 0.56, 1.98, 0.165, { trait: false }));
  a.niveau(3, () => {
    a.boite(0.05, 2.1, 0.045, cadre, F(uP, 1.1, 0.06, { trait: false }));
    for (const s of [-1, 1]) for (const yy of [0.55, 1.05, 1.5]) a.boite(0.8, 0.035, 0.03, cadre, F(uP + s * 0.42, yy, 0.062, { trait: false }));
    a.cylindre(0.12, 0.12, 0.012, 12, '#f4efe2', F(uP, 1.98, 0.176, { rx: PI / 2, trait: false }));
    // (deux lanternes sous l'auvent, de part et d'autre de la porte : bien au-dessus des têtes)
    if (!moderne) for (const s of [-1, 1]) {
      a.piece(new k.THREE.SphereGeometry(0.17, 10, 6), h0(2, 9) > 0.5 ? '#c8402c' : '#f0dcae', F(uP + s * 1.32, 2.62, 0.5, { sy: 1.2, trait: false, sorte: 'lampe' }));
      for (const y of [2.42, 2.82]) a.cylindre(0.085, 0.085, 0.05, 8, '#2f2c30', F(uP + s * 1.32, y, 0.5, { trait: false }));
    }
  });
  // les travées, de la porte aux deux bouts
  for (const [u0, u1] of [[-large / 2 + 0.12, uP - 1.06], [uP + 1.06, large / 2 - 0.12]]) {
    const L = u1 - u0;
    if (L < 1.1) continue;
    const q = Math.max(1, Math.round(L / 2.3)), l = L / q;
    for (let j = 0; j <= q; j++) a.boite(0.14, 2.9, 0.15, cadre, F(u0 + j * l, 1.5, 0.057));
    for (let j = 0; j < q; j++) {
      const u = u0 + (j + 0.5) * l, b = l - 0.2, g = h0(j + (u0 > uP ? 9 : 0), 3);
      if (g < (moderne ? 0.2 : 0.5)) {
        // (la claire-voie : le papier derrière, des barreaux serrés, une lisse en bas et en haut)
        a.boite(b, 1.35, 0.03, AMBRE, F(u, 1.52, 0.04, { trait: false, sorte: 'lampe' }));
        a.boite(b, 0.1, 0.12, cadre, F(u, 2.25, 0.06)).boite(b, 0.1, 0.11, cadre, F(u, 0.8, 0.055));
        // (une rue est un grand morceau, dessiné « de près » jusqu'à 40 m : des vides étroits, que les barreaux bouchent quand on longe la rue ; plus larges, le papier
        // blanc y faisait des lignes d'un point d'écran, qui grésillaient ; la version allégée, celle du profil Économie dès les premiers mètres : moins de barreaux, plus larges, 2026-12-24)
        a.niveau(1, () => { for (let i = 0, m = Math.round(b / 0.2); i < m; i++) a.boite((0.6 * b) / m, 1.4, 0.06, LATTE, F(u - b / 2 + (b * (i + 0.5)) / m, 1.52, 0.077, { trait: false })); });
        a.niveau(2, () => { for (let i = 0, m = Math.max(3, Math.round(b / 0.36)); i < m; i++) a.boite((0.68 * b) / m, 1.4, 0.06, LATTE, F(u - b / 2 + (b * (i + 0.5)) / m, 1.52, 0.077, { trait: false })); });
      } else if (g < (moderne ? 0.62 : 0.68)) {
        // (la vitrine : la glace, son cadre, sa tablette)
        a.boite(b, 1.62, 0.03, P.vitreVille, F(u, 1.5, 0.04, { trait: false })).boite(b, 0.12, 0.12, cadre, F(u, 2.37, 0.06)).boite(b, 0.09, 0.115, cadre, F(u, 0.64, 0.058));
        // (derrière la glace, une étagère éclairée et ce qu'on y vend)
        a.boite(b - 0.02, 0.62, 0.03, VITRINE, F(u, 1.0, 0.05, { trait: false, sorte: 'lampe' })).boite(b, 0.05, 0.07, LATTE, F(u, 1.33, 0.06, { trait: false }));
        a.niveau(3, () => {
          a.boite(0.06, 1.62, 0.05, cadre, F(u, 1.5, 0.075, { trait: false }));
          // (des boîtes, des pots, des flacons, de tailles et d'écarts inégaux : tous pareils, la nuit, ils faisaient des créneaux ; « illumine » : l'étagère les éclaire aussi)
          for (let i = 0, m = Math.floor(b / 0.34); i < m; i++) {
            const t = h0(i + j * 7, 4), hb = 0.1 + 0.2 * h0(i, j + 6), lb = 0.1 + 0.11 * h0(i + 9, j + 2), ub = u - b / 2 + ((i + 0.3 + 0.4 * h0(i + 2, j + 8)) * b) / m, cb = ETALAGE[Math.floor(t * 37) % ETALAGE.length];
            if (t < 0.24) continue;
            a.boite(lb, hb, 0.03, cb, F(ub, 0.69 + hb / 2, 0.075, { trait: false, sorte: 'illumine' }));
            if (t > 0.6) a.boite(lb * 0.42, 0.07, 0.03, cb, F(ub, 0.72 + hb, 0.075, { trait: false, sorte: 'illumine' }));
          }
        });
      } else if (moderne) {
        // (le rideau de fer : ses lames, son coffre)
        a.boite(b, 2.2, 0.05, ALU, F(u, 1.45, 0.045, { trait: false })).boite(b, 0.26, 0.16, '#8f9296', F(u, 2.62, 0.08));
        a.niveau(3, () => { for (let i = 0; i < 9; i++) a.boite(b, 0.03, 0.03, '#94989b', F(u, 0.5 + i * 0.23, 0.075, { trait: false })); });
      } else {
        // (des planches, leurs couvre-joints, une lisse)
        a.boite(b, 0.09, 0.09, cadre, F(u, 1.05, 0.055)).boite(b, 0.09, 0.09, cadre, F(u, 2.4, 0.055));
        a.niveau(3, () => { for (let i = 1, m = Math.round(b / 0.36); i < m; i++) a.boite(0.05, 2.5, 0.035, cadre, F(u - b / 2 + (i * b) / m, 1.6, 0.05, { trait: false })); });
      }
    }
  }
  // l'auvent, penché, ses chevrons, ses tuiles de rive (sa hauteur varie d'un immeuble à l'autre, comme en « encre »)
  const ya = 3.12 + (hasard(graine, 17) - 0.5) * 0.09, ang = 0.24, d = 1.0, la = large - 0.2;
  a.boite(la, 0.09, d + 0.06, moderne ? NOIR : TUILE, F(0, ya, 0.45, { rx: ang, nuance: 0.03 })).boite(la + 0.05, 0.15, 0.08, moderne ? '#4a474c' : TUILE_B, F(0, ya - 0.13, 0.965, { rx: ang }));
  // (son épaisseur : la planche de rive sous les tuiles, et la sablière contre le mur)
  if (!moderne) a.boite(la - 0.02, 0.13, 0.06, LATTE, F(0, ya - 0.235, 0.915)).boite(la - 0.1, 0.16, 0.12, BOIS, F(0, ya - 0.07, 0.07));
  a.niveau(1, () => {
    for (let i = 0, m = Math.round(la / 1.05); i <= m; i++) a.boite(0.09, 0.1, d - 0.08, moderne ? '#5d5a57' : BOIS_CLAIR, F(-la / 2 + 0.12 + (i * (la - 0.24)) / m, ya - 0.09, 0.42, { rx: ang, trait: false }));
    if (!moderne) for (let i = 0, m = Math.round(la / 0.34); i <= m; i++) {
      const u = -la / 2 + 0.1 + (i * (la - 0.2)) / m;
      a.boite(0.1, 0.045, d, TUILE2, F(u, ya + 0.063, 0.455, { rx: ang, trait: false })).cylindre(0.062, 0.062, 0.04, 6, TUILE2, F(u, ya - 0.057, 1.0, { rx: PI / 2, trait: false }));
    }
  });
  return a;
}

/** Les flancs d'un immeuble qu'aucun autre ne cache : B : son emprise, vers : sa face sur la rue, autres : les emprises voisines ([x0, x1, z0, z1, …]). */
export function flancsLibres(B, vers, autres) {
  const [x0, x1, z0, z1] = B, enX = vers === 'e' || vers === 'o';
  const cache = (x, z) => autres.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  return (enX ? ['n', 's'] : ['e', 'o']).filter((c) => [0.2, 0.5, 0.8].some((t) => {
    const x = enX ? x0 + (x1 - x0) * t : c === 'e' ? x1 + 0.7 : x0 - 0.7, z = enX ? (c === 's' ? z1 + 0.7 : z0 - 0.7) : z0 + (z1 - z0) * t;
    return !cache(x, z);
  }));
}

/** (V4) Le flanc nu d'un immeuble, au bout d'une rangée : son pied de pierre, ses bandeaux d'étage, ses poteaux d'angle, deux petites fenêtres par étage, une descente d'eau. */
export function flancImmeuble(k, a, F, h, etages, moderne, graine) {
  const { P, BOIS, PIERRE_F, GRANIT_F } = k, l = F.l, h0 = (i, j) => hasard(graine * 2.1 + i, j * 1.9 + 0.7), cadre = moderne ? '#5d5a57' : BOIS, bande = moderne ? GRANIT_F : BOIS;
  a.boite(l - 0.06, 0.5, 0.09, PIERRE_F, F(0, 0.24, 0.03, { nuance: 0.04 }));
  for (const s of [-1, 1]) a.boite(0.2, h - 0.5, 0.08, bande, F(s * (l / 2 - 0.13), 0.49 + (h - 0.5) / 2, 0.026));
  for (let e = 0; e <= etages; e++) if (3.42 + e * 2.9 < h - 0.4) a.boite(l - 0.46, 0.13, 0.07, bande, F(0, 3.4 + e * 2.9, 0.022));
  const n = l > 6.5 ? 2 : 1;
  for (let e = -1; e < etages; e++) for (let i = 0; i < n; i++) {
    if (h0(i, e + 3) < 0.18) continue;
    const u = n > 1 ? (i - 0.5) * l * 0.46 : 0, y = e < 0 ? 1.95 : 4.4 + e * 2.9, w = 1.25, hf = e < 0 ? 0.8 : 1.15;
    a.boite(w, hf, 0.04, h0(i + 5, e) > 0.45 ? P.shoji : P.vitreVille, F(u, y, 0.012, { trait: false }));
    for (const s of [-1, 1]) a.boite(0.09, hf + 0.14, 0.12, cadre, F(u + s * (w / 2 + 0.03), y, 0.045));
    a.boite(w + 0.14, 0.09, 0.13, cadre, F(u, y + hf / 2 + 0.04, 0.05)).boite(w + 0.3, 0.07, 0.17, GRANIT_F, F(u, y - hf / 2 - 0.05, 0.055));
    a.niveau(3, () => a.boite(0.045, hf, 0.04, cadre, F(u, y, 0.045, { trait: false })));
  }
  a.cylindre(0.05, 0.05, h - 0.3, 6, '#8f8a80', F(l / 2 - 0.5, h / 2, 0.075, { trait: false }));
  return a;
}
