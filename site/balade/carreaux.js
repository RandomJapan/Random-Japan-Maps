// ================================================================
//  Le décor en carreaux (2026-12-27, le S20 FE à Tsubosaka : 29,5 images par seconde, freiné par le nombre de triangles). Le sol, les montagnes du fond et les
//  grands morceaux du décor sont d'un seul tenant : dessinés tout entiers dès qu'un coin se voit, même quand le reste est dans le dos du voyageur ou hors de
//  l'écran, étroit sur un téléphone debout. Ici, chacun devient plusieurs maillages qui se partagent les mêmes sommets, chacun avec ses triangles et sa boule :
//  three.js ne dessine que ceux qui se voient. Les mêmes triangles aux mêmes places : l'image ne change pas.
//  L'ouvrier du chantier range les triangles (ranger : une demi-seconde sur un téléphone, s'il fallait le faire sur la page), et la page en fait des maillages (enCarreaux).
//  (sans three.js en tête : les ouvriers n'en lisent que le cœur ; l'importer ici leur en faisait lire un second, de 1,8 Mo, à chacun)
// ================================================================

/** Au plus combien de triangles par carreau (au niveau de loin) ; un morceau qui en a moins d'une fois et demie reste entier. (7 000 jusqu'au 2026-12-30 ; depuis que ce qui est caché ne se dessine plus (caches.js), des carreaux deux fois plus petits en laissent 14 % de moins à Beppu, pour 90 appels de plus ; 2 000 : encore 8 %, mais 140 appels) */
const PAR_CARREAU = 3500;
/** Le vent plie les feuillages : la boule d'un carreau est un peu plus large que lui (m). */
const MARGE = 0.6;
/** Une pièce plus petite que cela (m : une cime, un rocher, une maison) n'est pas coupée en deux carreaux : ses copies restent pareilles, et ne se simplifient qu'une fois (alleger.js, Formes). */
const ENTIERE = 14;
const NIVEAUX = ['pres', 'moyen', 'loin'];
/** Une colonne de la maquette : au moins tant de mètres de côté ; et combien par côté, au plus. */
const COLONNE = 3, PAR_COTE = 6;

/** Un modèle du décor, prêt pour la page : ses carreaux (couper), et la maquette de chacun (colonnes), ou la sienne s'il est resté entier. */
export function ranger(geo, max = PAR_CARREAU) {
  couper(geo, max);
  const I = geo.index?.array, P = geo.attributes.position?.array, { carreaux } = geo.userData;
  if (!I?.length || geo.attributes.position.isInterleavedBufferAttribute) return;
  if (carreaux) { for (const c of carreaux) c.colonnes = colonnes(I.subarray(c.de, c.de + c.n), P, c.boite); return; }
  if (!geo.boundingBox) geo.computeBoundingBox();
  geo.userData.colonnes = colonnes(I, P, [...geo.boundingBox.min, ...geo.boundingBox.max]);
}

/**
 * La maquette d'un morceau : son plan en cases, chacune une colonne du plus bas au plus haut de ce qui la touche ; une seule boîte le ferait dépasser des toits d'à côté.
 * I : ses triangles, P : les places de ses sommets ; boite : [x0, y0, z0, x1, y1, z1]. Renvoie [x0, y0, z0, x1, y1, z1] par colonne, à la suite.
 */
export function colonnes(I, P, [x0, , z0, x1, , z1]) {
  const nx = Math.min(PAR_COTE, Math.max(1, Math.round((x1 - x0) / COLONNE))), nz = Math.min(PAR_COTE, Math.max(1, Math.round((z1 - z0) / COLONNE))), dx = (x1 - x0) / nx || 1, dz = (z1 - z0) / nz || 1;
  const bas = new Float32Array(nx * nz).fill(Infinity), haut = new Float32Array(nx * nz).fill(-Infinity), L = [];
  const rang = (v, d, n) => Math.min(n - 1, Math.max(0, Math.floor(v / d)));
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, y0 = Math.min(P[a + 1], P[b + 1], P[c + 1]), y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]);
    const i0 = rang(Math.min(P[a], P[b], P[c]) - x0, dx, nx), i1 = rang(Math.max(P[a], P[b], P[c]) - x0, dx, nx), j0 = rang(Math.min(P[a + 2], P[b + 2], P[c + 2]) - z0, dz, nz), j1 = rang(Math.max(P[a + 2], P[b + 2], P[c + 2]) - z0, dz, nz);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * nx + i; if (y0 < bas[q]) bas[q] = y0; if (y1 > haut[q]) haut[q] = y1; }
  }
  for (let q = 0; q < nx * nz; q++) if (haut[q] >= bas[q]) { const i = q % nx, j = (q / nx) | 0; L.push(x0 + i * dx, bas[q], z0 + j * dz, x0 + (i + 1) * dx, haut[q], z0 + (j + 1) * dz); }
  return new Float32Array(L);
}

/**
 * Range les triangles d'une géométrie carreau par carreau, et note les carreaux (userData.carreaux) ; ne fait rien si elle est déjà assez petite. On coupe en deux, par le
 * milieu des triangles (ou des pièces, ENTIERE), le long du plus grand côté, jusqu'à la bonne taille. L'ordre des triangles est gardé dans chaque carreau : ses tranches de niveau (userData.paliers :
 * 1, 3, toujours, 2, 4 ; modeles3d.js) restent d'un seul tenant, et chaque carreau a les siennes. Celles de l'ensemble n'ont plus de sens : voir tranches.
 */
function couper(geo, max) {
  const I = geo.index?.array, P = geo.attributes.position?.array, paliers = geo.userData.paliers, nb = I ? I.length / 3 : 0;
  if (!nb || geo.attributes.position.isInterleavedBufferAttribute || (paliers ? paliers.loin[1] / 3 : nb) <= max * 1.5) return;
  const cx = new Float32Array(nb), cz = new Float32Array(nb), l0 = paliers ? paliers.loin[0] / 3 : 0, l1 = paliers ? l0 + paliers.loin[1] / 3 : nb;
  for (let t = 0, k = 0; t < nb; t++, k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; cx[t] = (P[a] + P[b] + P[c]) / 3; cz[t] = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; }
  rassembler(I, P.length / 3, cx, cz);
  const ordre = new Uint32Array(nb), reste = new Uint32Array(nb), feuilles = [];
  for (let t = 0; t < nb; t++) ordre[t] = t;
  const diviser = (d, f) => {
    let poids = 0, sx = 0, sz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = d; i < f; i++) { const t = ordre[i], x = cx[t], z = cz[t]; if (t >= l0 && t < l1) poids++; sx += x; sz += z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const enX = x1 - x0 > z1 - z0, C = enX ? cx : cz, milieu = (enX ? sx : sz) / (f - d);
    if (poids <= max || Math.max(x1 - x0, z1 - z0) < 6) { feuilles.push([d, f]); return; }
    let a = d, r = 0;
    for (let i = d; i < f; i++) { const t = ordre[i]; if (C[t] < milieu) ordre[a++] = t; else reste[r++] = t; }
    for (let i = 0; i < r; i++) ordre[a + i] = reste[i];
    if (a === d || a === f) { feuilles.push([d, f]); return; }
    diviser(d, a); diviser(a, f);
  };
  diviser(0, nb);
  if (feuilles.length < 2) return;
  const J = new I.constructor(I.length);
  for (let i = 0, k = 0; i < nb; i++, k += 3) { const s = ordre[i] * 3; J[k] = I[s]; J[k + 1] = I[s + 1]; J[k + 2] = I[s + 2]; }
  geo.setIndex(new geo.index.constructor(J, 1));
  geo.userData.carreaux = feuilles.map(([d, f]) => {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, r = 0;
    for (let k = d * 3; k < f * 3; k++) { const s = J[k] * 3, x = P[s], y = P[s + 1], z = P[s + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2;
    for (let k = d * 3; k < f * 3; k++) { const s = J[k] * 3, x = P[s] - mx, y = P[s + 1] - my, z = P[s + 2] - mz, q = x * x + y * y + z * z; if (q > r) r = q; }
    // (de : son premier indice, n : combien ; paliers : ses tranches, comptées depuis de)
    const c = { de: d * 3, n: (f - d) * 3, boite: [x0, y0, z0, x1, y1, z1], boule: [mx, my, mz, Math.sqrt(r) + MARGE] };
    if (paliers) {
      const rang = (v) => { let a = d, b = f; while (a < b) { const m = (a + b) >> 1; if (ordre[m] < v) a = m + 1; else b = m; } return (a - d) * 3; };
      c.paliers = Object.fromEntries(NIVEAUX.map((n) => { const [de, combien] = paliers[n], a = rang(de / 3); return [n, [a, rang((de + combien) / 3) - a]]; }));
    }
    return c;
  });
  delete geo.userData.paliers;
}

/** Donne à tous les triangles d'une même pièce (ils se tiennent par leurs sommets) le milieu de cette pièce, si elle est assez petite. */
function rassembler(I, sommets, cx, cz) {
  const nb = cx.length, chef = new Int32Array(sommets).fill(-1), S = new Float64Array(sommets * 7);
  const racine = (v) => { while (chef[v] >= 0) { if (chef[chef[v]] >= 0) chef[v] = chef[chef[v]]; v = chef[v]; } return v; };
  const unir = (a, b) => { a = racine(a); b = racine(b); if (a === b) return; if (chef[a] > chef[b]) [a, b] = [b, a]; chef[a] += chef[b]; chef[b] = a; };
  for (let k = 0; k < I.length; k += 3) { unir(I[k], I[k + 1]); unir(I[k], I[k + 2]); }
  // (par pièce : combien de triangles, la somme de leurs milieux, et leur étendue)
  for (let t = 0; t < nb; t++) {
    const s = racine(I[t * 3]) * 7, x = cx[t], z = cz[t];
    if (!S[s]) { S[s + 3] = S[s + 4] = x; S[s + 5] = S[s + 6] = z; }
    S[s]++; S[s + 1] += x; S[s + 2] += z;
    if (x < S[s + 3]) S[s + 3] = x; if (x > S[s + 4]) S[s + 4] = x; if (z < S[s + 5]) S[s + 5] = z; if (z > S[s + 6]) S[s + 6] = z;
  }
  for (let t = 0; t < nb; t++) {
    const s = racine(I[t * 3]) * 7;
    if (Math.max(S[s + 4] - S[s + 3], S[s + 6] - S[s + 5]) < ENTIERE) { cx[t] = S[s + 1] / S[s]; cz[t] = S[s + 2] / S[s]; }
  }
}

/** Les tranches d'indices [de, combien] d'une géométrie entière à un niveau de détail (pres, moyen, loin), rangée en carreaux ou non ; nb : combien elle a d'indices (ou de sommets). */
export function tranches(geo, niveau, nb) {
  const { carreaux, paliers } = geo.userData;
  return carreaux?.[0].paliers ? carreaux.map((c) => [c.de + c.paliers[niveau][0], c.paliers[niveau][1]]) : [paliers?.[niveau] || [0, nb]];
}

/** Un maillage immobile, remplacé dans son groupe par ses carreaux ; rend ceux-ci, ou [lui-même] s'il est resté entier. */
export function enCarreaux(THREE, m) {
  const geo = m.geometry, { carreaux } = geo.userData, groupe = m.parent;
  if (!carreaux) return [m];
  const I = geo.index.array, morceaux = carreaux.map((c) => {
    const g = new THREE.BufferGeometry(), b = c.boite, s = c.boule;
    g.attributes = geo.attributes;
    // (une fenêtre sur le même tableau : rien n'est copié)
    g.setIndex(new THREE.BufferAttribute(I.subarray(c.de, c.de + c.n), 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5]));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(s[0], s[1], s[2]), s[3]);
    if (c.paliers) g.userData.paliers = c.paliers;
    g.userData.colonnes = c.colonnes;
    const q = new THREE.Mesh(g, m.material);
    q.name = m.name;
    q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.customDepthMaterial = m.customDepthMaterial;
    q.renderOrder = m.renderOrder; q.layers.mask = m.layers.mask; q.visible = m.visible;
    q.matrix.copy(m.matrix); q.matrixAutoUpdate = false; q.matrixWorldNeedsUpdate = true;
    return q;
  });
  groupe.remove(m);
  groupe.add(...morceaux);
  geo.userData.tuiles = morceaux.map((q) => q.geometry); // (niveaux.js : à qui vont les versions légères de chaque carreau)
  return morceaux;
}
