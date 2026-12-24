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
