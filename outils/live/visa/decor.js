// ================================================================
//  Le poste de contrôle du live « Visa for Japan » (2026-12-13, refait le même jour : « il faut mieux intégrer cette partie,
//  sans un encadré qui délimite autant, et qu'elle prenne plus de place »). Ce n'est plus un tableau avec son ciel : c'est une
//  île posée sur la mer de la carte, avec ses falaises et les mêmes lignes d'eau que les côtes du Japon. Un poste-frontière de
//  l'ancien temps (関所, sekisho, comme celui de Hakone) : la route dallée où la file avance, la maison de garde de Bunbuku, le
//  grand panneau de bois (高札, kōsatsu) où l'on affichait les avis et qui compte ici les voyageurs, la porte à deux battants
//  (冠木門) qui ne s'ouvre que pour un accepté, et derrière elle le chemin de pierres qui monte jusqu'à un torii. Le mont Fuji
//  et les bancs de brume sont des dessins à plat, au fond.
//
//  construireDecor(ctx, scene, placer) → { porte(oui), neiger(0..1), panneau(d), image(dt, temps, nuit), hauteur(x, z), … }
//  ctx : { THREE, atelier, maillage (le décor, avec sa matière peinte), P } ; placer(px, py, loin) : un point du monde d'après
//  sa place à l'écran (unités de la toile, depuis son milieu) et sa distance
// ================================================================
const PI = Math.PI;
const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const alea = (graine) => { let h = graine; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9; h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };

// ---- Les places (mètres). x vers la droite, z vers le spectateur.
export const MX = 1.46; // le milieu de la maison de garde
export const PORTE = { x: -0.55, z: -2.35, ouverture: 1.26 };
export const TORII = [-0.95, -7.2];
export const MER = -0.5; // le niveau de l'eau
/** Le chemin d'un voyageur accepté : du guichet à la porte, puis en lacets jusque sous le torii. */
export const CHEMIN = [[-0.2, 0.78], [-0.5, -0.2], [-0.55, -1.5], [-0.55, -3.1], [-0.2, -3.9], [-0.3, -4.8], [-0.95, -5.6], [-1.1, -6.4], [-0.95, -7.2], [-0.95, -8.1]];
const SENTIER = [[-0.5, 1.0], [-0.52, -0.2], [-0.55, -2.35], [-0.5, -3.2], [-0.2, -3.9], [-0.3, -4.8], [-0.95, -5.6], [-1.1, -6.4], [-0.95, -7.2], [-0.95, -8.8]];
const ROUTE = [0.22, 1.86, 2.3]; // la route dallée, de z à z ; elle finit devant le guichet (x)
// la côte de l'île, dans le sens des aiguilles d'une montre vue d'en haut ; à gauche, elle continue hors de l'écran
const COTE = [[-10, 2.4], [-8, 2.6], [-6.3, 2.34], [-4.6, 2.6], [-3.1, 2.36], [-1.5, 2.6], [-0.1, 2.38], [1.3, 2.5], [2.35, 2.12], [2.86, 1.3], [2.98, 0.2], [3.2, -0.9], [3.75, -2.1], [3.5, -3.7], [3.85, -5.4], [3.5, -7.2], [2.3, -8.7],
  [0.6, -9.4], [-1.4, -9.7], [-3.3, -9.2], [-4.6, -7.8], [-4.5, -6.2], [-5.3, -4.6], [-7.2, -3.9], [-10, -4.1]];
const SOL = { x0: -10.4, x1: 4.2, z0: -10.2, z1: 3.1 };

/** La hauteur du sol : la route à plat, puis la colline qui monte vers le torii et redescend derrière lui. */
export function hauteur(x, z) {
  const t = lisse(-2.9, -7.0, z);
  const bosses = 0.06 * Math.sin(x * 1.3 + 1) * Math.sin(z * 0.9) * lisse(-2.6, -4, z);
  return 0.62 * t * (0.75 + 0.25 * lisse(-5, -1, x)) + bosses - 0.9 * lisse(-8.2, -9.6, z);
}

/** Le dessus du sol, peint à plat : l'herbe et ses touffes, la route de dalles, le chemin de pierres, la mousse du bord. */
function peindreSol(THREE) {
  const L = 3072, H = Math.round((L * (SOL.z1 - SOL.z0)) / (SOL.x1 - SOL.x0)), k = L / (SOL.x1 - SOL.x0);
  const toile = document.createElement('canvas');
  toile.width = L; toile.height = H;
  const g = toile.getContext('2d'), r = alea(77), X = (x) => (x - SOL.x0) * k, Z = (z) => (z - SOL.z0) * k;
  g.lineJoin = g.lineCap = 'round';
  g.fillStyle = '#8ea565'; g.fillRect(0, 0, L, H);
  // de grandes taches d'herbe plus claire ou plus sombre
  for (let i = 0; i < 110; i++) {
    g.fillStyle = r() < 0.5 ? '#9cb16e' : '#829a5b';
    g.beginPath(); g.ellipse(r() * L, r() * H, (0.3 + r() * 0.8) * k, (0.14 + r() * 0.35) * k, 0, 0, 7); g.fill();
  }
  // des brins d'herbe, par touffes de trois
  for (let i = 0; i < 3400; i++) {
    const x = r() * L, y = r() * H, h = (0.05 + r() * 0.07) * k;
    g.strokeStyle = r() < 0.5 ? '#6f8a4a' : '#abc07c'; g.lineWidth = 0.016 * k;
    g.beginPath(); for (const d of [-0.5, 0, 0.5]) { g.moveTo(x + d * h * 0.4, y); g.lineTo(x + d * h, y - h * (1 - Math.abs(d) * 0.4)); } g.stroke();
  }
  // le bord de l'île : une bande de sable clair, puis l'herbe
  const bord = new THREE.CatmullRomCurve3(COTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), true).getSpacedPoints(400);
  for (const [l, c] of [[0.62, '#a9ad6e'], [0.42, '#d8c48f'], [0.2, '#e6d6a8']]) { g.strokeStyle = c; g.lineWidth = l * k; g.beginPath(); bord.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.closePath(); g.stroke(); }
  const pierre = (pts, c) => { // une pierre aux coins adoucis, cernée
    g.beginPath();
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) { const z = pts[pts.length - 1]; g.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); } g.quadraticCurveTo(p[0], p[1], mx, my); });
    g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#6d6454'; g.lineWidth = 0.02 * k; g.stroke();
  };
  const GRIS = ['#c3baa6', '#b6ad9a', '#cfc6b2', '#aca492', '#c9bfa8'];
  // le chemin : sa terre battue, puis trois pierres de front, en quinconce, qui suivent le tournant
  const courbe = new THREE.CatmullRomCurve3(SENTIER.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const long = courbe.getLength(), pts = courbe.getSpacedPoints(160);
  const tracer = (l, c) => { g.strokeStyle = c; g.lineWidth = l * k; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.stroke(); };
  tracer(1.32, '#6f7f4c'); tracer(1.24, '#b79f74'); tracer(1.1, '#d3bd90');
  const n = Math.floor(long / 0.4);
  for (let i = 0; i < n; i++) {
    const p = courbe.getPointAt((i + 0.5) / n), t = courbe.getTangentAt((i + 0.5) / n), nx = -t.z, nz = t.x;
    for (const s of i % 2 ? [-0.36, 0, 0.36] : [-0.2, 0.2]) {
      const cx = p.x + nx * s + (r() - 0.5) * 0.05, cz = p.z + nz * s + (r() - 0.5) * 0.05, a0 = r() * 6.28, R = (i % 2 ? 0.165 : 0.185) * (0.9 + r() * 0.2);
      pierre(Array.from({ length: 7 }, (_, j) => { const a = a0 + (j / 7) * 2 * PI, q = R * (0.85 + r() * 0.3); return [X(cx + Math.cos(a) * q), Z(cz + Math.sin(a) * q)]; }), GRIS[Math.floor(r() * 5)]);
    }
  }
  // la route : son lit, puis quatre rangs de grandes dalles ; son bout, devant le guichet, est irrégulier
  g.fillStyle = '#6f7f4c'; g.fillRect(0, Z(ROUTE[0] - 0.06), X(ROUTE[2] + 0.08), (ROUTE[1] - ROUTE[0] + 0.12) * k);
  g.fillStyle = '#a5977c'; g.fillRect(0, Z(ROUTE[0]), X(ROUTE[2]), (ROUTE[1] - ROUTE[0]) * k);
  const rangs = [0, 0.27, 0.5, 0.76, 1];
  for (let j = 0; j < 4; j++) {
    const za = ROUTE[0] + (ROUTE[1] - ROUTE[0]) * rangs[j] + 0.018, zb = ROUTE[0] + (ROUTE[1] - ROUTE[0]) * rangs[j + 1] - 0.018;
    for (let x = SOL.x0 + r() * 0.4; x < ROUTE[2] - 0.2;) {
      const l = Math.min(0.42 + r() * 0.55, ROUTE[2] + 0.1 - x), e = () => (r() - 0.5) * 0.045, x1 = x + l - 0.03, m = 0.07;
      pierre([[x + m, za + e()], [x1 - m, za + e()], [x1 + e(), za + m], [x1 + e(), zb - m], [x1 - m, zb + e()], [x + m, zb + e()], [x + e(), zb - m], [x + e(), za + m]].map(([a, b]) => [X(a), Z(b)]), GRIS[Math.floor(r() * 5)]);
      x += l;
    }
  }
  // un peu de mousse entre les dalles
  for (let i = 0; i < 300; i++) { g.fillStyle = '#7f9455'; g.beginPath(); g.arc(r() * X(ROUTE[2]), Z(ROUTE[0] + r() * (ROUTE[1] - ROUTE[0])), (0.01 + r() * 0.018) * k, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(toile);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

/** Le sol de l'île : une grille serrée dont les points du bord sont ramenés sur la côte. */
function terrain(THREE, cote, pas) {
  const dedans = (x, z) => { let oui = false; for (let i = 0, j = cote.length - 1; i < cote.length; j = i++) if ((cote[i].z > z) !== (cote[j].z > z) && x < ((cote[j].x - cote[i].x) * (z - cote[i].z)) / (cote[j].z - cote[i].z) + cote[i].x) oui = !oui; return oui; };
  const nx = Math.round((SOL.x1 - SOL.x0) / pas), nz = Math.round((SOL.z1 - SOL.z0) / pas), P = [], D = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = SOL.x0 + (i / nx) * (SOL.x1 - SOL.x0), z = SOL.z0 + (j / nz) * (SOL.z1 - SOL.z0); P.push([x, z]); D.push(dedans(x, z)); }
  const index = [], k = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = [k(i, j), k(i, j + 1), k(i + 1, j + 1), k(i + 1, j)]; if (c.some((q) => D[q])) index.push(c[0], c[1], c[2], c[0], c[2], c[3]); }
  for (const q of new Set(index)) if (!D[q]) { let m = null, dm = 1e9; for (const p of cote) { const d = (p.x - P[q][0]) ** 2 + (p.z - P[q][1]) ** 2; if (d < dm) { dm = d; m = p; } } P[q] = [m.x, m.z]; }
  const pos = new Float32Array(P.length * 3), uv = new Float32Array(P.length * 2);
  P.forEach(([x, z], i) => { pos.set([x, hauteur(x, z), z], i * 3); uv.set([(x - SOL.x0) / (SOL.x1 - SOL.x0), 1 - (z - SOL.z0) / (SOL.z1 - SOL.z0)], i * 2); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// ---- Le papier peint : le mont Fuji, à plat, et les bancs de brume aux bouts ronds (すやり霞), comme sur les paravents
const FUJI = 'M-60 300C90 250 178 148 232 62Q241 47 254 50L266 56L279 50Q292 47 301 62C354 148 440 244 590 296V330H-60Z';
const CIME = 'M166 160C190 128 214 92 232 62Q241 47 254 50L266 56L279 50Q292 47 301 62C319 92 344 128 368 158L340 142L322 170L298 136L274 182L254 138L230 174L212 142L190 168Z';
function dessin(THREE, l, h, peindre, k = 2) {
  const t = document.createElement('canvas');
  t.width = l * k; t.height = h * k;
  const g = t.getContext('2d');
  g.scale(k, k); g.lineJoin = 'round';
  peindre(g);
  const tex = new THREE.CanvasTexture(t);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
}

/** Un panneau écrit (Zen Antique, la police de la carte) : des lignes de texte, de haut en bas ou couchées. */
function ecriteau(THREE, l, h, peindre, k = 420) {
  const toile = document.createElement('canvas');
  toile.width = Math.round(l * k); toile.height = Math.round(h * k);
  const tex = new THREE.CanvasTexture(toile);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const refaire = () => { const g = toile.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; peindre(g, toile.width, toile.height); tex.needsUpdate = true; };
  refaire();
  document.fonts?.load('100px "Zen Antique"', '入国審査日本ようこそ').then(refaire).catch(() => {});
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.userData.refaire = refaire;
  return m;
}

/** Le panneau : en haut, sur fond rouge, combien attendent ; dessous, les préfectures et leurs voyageurs. Ce qui change roule
    (l'ancien part vers le haut, le nouveau monte), pendant p de 0 à 1. */
function peindreAffiche(g, l, h, a) {
  const p = a.p < 1 ? 1 - (1 - a.p) ** 3 : 1, v = a.avant, TITRE = '"Zen Antique", "Noto Serif JP", serif', TEXTE = '"Noto Sans", "Noto Sans JP", sans-serif';
  const bande = h * 0.3;
  g.fillStyle = '#f3ead8'; g.fillRect(0, 0, l, h);
  g.fillStyle = '#a8321f'; g.fillRect(0, 0, l, bande);
  const roule = (y, hr, avant, apres, dessin) => {
    g.save(); g.beginPath(); g.rect(0, y, l, hr); g.clip();
    if (p >= 1 || avant === apres) dessin(apres, y + hr / 2); else { if (avant !== undefined) dessin(avant, y + hr / 2 - hr * p); dessin(apres, y + hr / 2 + hr * (1 - p)); }
    g.restore();
  };
  // (un texte trop long rétrécit : les phrases françaises sont plus longues que les anglaises)
  const ajuster = (t, gras, px) => { do { g.font = `${gras} ${px}px ${TEXTE}`; px *= 0.96; } while (g.measureText(t).width > l * 0.9); };
  g.fillStyle = '#f6eedb'; g.textAlign = 'left'; g.font = `${h * 0.135}px ${TITRE}`; g.fillText(a.titre, l * 0.05, bande * 0.54);
  g.textAlign = 'right';
  roule(0, bande, v?.attente, a.attente, (n, y) => { g.fillStyle = '#f6eedb'; g.textAlign = 'right'; g.font = `${h * 0.27}px ${TITRE}`; g.fillText(String(n), l * 0.95, y + h * 0.01); });
  g.textAlign = 'left'; g.fillStyle = '#7a5f42'; ajuster(a.sous, 700, h * 0.072); g.fillText(a.sous, l * 0.05, bande + h * 0.062);
  const y0 = bande + h * 0.115, hr = (h - y0 - h * 0.015) / 4;
  if (!a.rangs.length) { g.fillStyle = '#35251a'; a.vide.split('\n').forEach((t, i) => { ajuster(t, 600, h * 0.098); g.fillText(t, l * 0.05, y0 + hr * (0.75 + i)); }); return; }
  for (let i = 0; i < 4; i++) {
    const r = a.rangs[i], o = v?.rangs[i], cle = (x) => (x ? `${x[0]}|${x[1]}` : undefined);
    roule(y0 + i * hr, hr, cle(o), cle(r), (c, y) => {
      if (!c) return;
      const [nom, n] = c.split('|');
      g.textAlign = 'left'; g.fillStyle = '#35251a'; let t = h * 0.118; g.font = `700 ${t}px ${TEXTE}`;
      while (g.measureText(nom).width > l * 0.7) { t *= 0.94; g.font = `700 ${t}px ${TEXTE}`; }
      g.fillText(nom, l * 0.05, y);
      const x0 = l * 0.07 + g.measureText(nom).width;
      g.strokeStyle = 'rgba(138,107,69,.6)'; g.lineWidth = 4; g.setLineDash([3, 13]); g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + 6, y + t * 0.28); g.lineTo(l * 0.84, y + t * 0.28); g.stroke(); g.setLineDash([]);
      g.textAlign = 'right'; g.fillStyle = '#a8321f'; g.font = `${h * 0.145}px ${TITRE}`; g.fillText(n, l * 0.95, y);
    });
  }
}

export function construireDecor(ctx, scene, placer) {
  const { THREE, atelier, maillage } = ctx;
  const NOIR = '#3d3029', BOIS = '#a87848', BOIS2 = '#8a5f3a', ROUGE = '#b23a26', PAPIER = '#f3ead8', LAITON = '#e8b941', PLATRE = '#efe6d2', BAMBOU = '#c9b26a', BAMBOU2 = '#b39a52', PIERRE = '#a9a191';
  const PIN = '#4f6d3d', FLEUR = ['#f0b6c6', '#f6cdd8', '#e89db2'];
  const groupe = new THREE.Group();
  scene.add(groupe);
  const poser = (a, ombre = true, trait = true) => { const m = maillage(a.fin(0, false), ombre, trait); groupe.add(m); return m; };

  // ---- Le sol
  const cote = new THREE.CatmullRomCurve3(COTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal').getSpacedPoints(420).slice(0, -1);
  const geoSol = terrain(THREE, cote, 0.16);
  const matSol = new THREE.MeshLambertMaterial({ map: peindreSol(THREE) });
  const sol = new THREE.Mesh(geoSol, matSol);
  sol.receiveShadow = true;
  groupe.add(sol);

  // ---- La falaise : un cordon d'herbe, puis la roche jusqu'à l'eau ; autour, l'écume et les lignes d'eau de la carte
  const N = cote.length, normales = cote.map((p, i) => { const a = cote[(i + N - 1) % N], b = cote[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; });
  const loin = (i, d) => { const j = (i + N) % N; return [cote[j].x + normales[j][0] * d, cote[j].z + normales[j][1] * d]; };
  {
    const r = alea(12), pics = Array.from({ length: N / 7 + 2 | 0 }, () => [r(), r(), r()]), tri = [], couleurs = [], roche = ['#a48a68', '#98815f', '#ad9470', '#90785a'];
    const bosse = (j, k) => { const f = j / 7, i = Math.floor(f) % pics.length, a = pics[i][k], b = pics[(i + 1) % pics.length][k]; return a + (b - a) * (f % 1); };
    const blocs = [0, 1, 2, 3].map(() => { const l = []; while (l.length < N) for (let c = roche[Math.floor(r() * 4)], q = 4 + Math.floor(r() * 6); q--;) l.push(c); return l; }); // (la roche par blocs : une couleur par triangle faisait des dents de scie)
    const niveaux = [[0, 0.02], [0.07, -0.1], [0.03, -0.17], [0.1, -0.34], [0.02, 1]];
    const pt = (i, k) => { const j = (i + N) % N, [d, y] = niveaux[k], h = hauteur(cote[j].x, cote[j].z), q = loin(j, d + (k > 1 ? (bosse(j, k - 2) - 0.3) * 0.15 : 0)); return [q[0], y === 1 ? MER - 0.02 : Math.max(MER, h + y), q[1]]; };
    for (let i = 0; i < N; i++) for (let k = 0; k < niveaux.length - 1; k++) { const a = pt(i, k), b = pt(i + 1, k), c = pt(i + 1, k + 1), d = pt(i, k + 1); tri.push(...a, ...d, ...c, ...a, ...c, ...b); const e = k < 2 ? '#7d9450' : blocs[k][i]; couleurs.push(e, e); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
    poser(atelier().piece(g, '#a48a68', { couleurs, nuance: 0 }), false);
  }
  const ruban = (d, l, couleur, opacite, y = 0.004) => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), index = [];
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; index.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: opacite, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    m.frustumCulled = false; m.position.y = MER + y;
    const tracer = (e = 0, t = 0) => { for (let i = 0; i < N; i++) { const v = e ? e * Math.sin(t + i * 0.21) + e * 0.6 * Math.sin(t * 1.7 + i * 0.47) : 0, a = loin(i, d + v), b = loin(i, d + l + v); pos.set([a[0], 0, a[1], b[0], 0, b[1]], i * 6); } g.attributes.position.needsUpdate = true; };
    tracer(); groupe.add(m);
    return { m, tracer };
  };
  const ombreMer = ruban(-0.3, 0.75, '#2c4a43', 0.28, 0.001);
  ombreMer.m.position.x = 0.1; ombreMer.m.position.z = 0.12;
  ruban(0.0, 0.05, '#4e3822', 0.85, 0.005); // (le trait d'encre au pied de la falaise, comme les côtes de la carte)
  const ecume = ruban(0.1, 0.075, '#f2f4ea', 0.9, 0.006);
  for (const [d, o] of [[0.36, 0.6], [0.6, 0.38], [0.86, 0.22]]) ruban(d, 0.026, '#3d6b64', o);

  // ---- Au fond : le soleil rouge, le mont Fuji, les brumes qui passent
  const fond = new THREE.Group();
  groupe.add(fond);
  const plat = (mat, px, py, prof, l, h, ordre) => { const { point, taille, face } = placer(px, py, prof), m = new THREE.Mesh(new THREE.PlaneGeometry(l * taille, h * taille), mat); m.position.copy(point); m.quaternion.copy(face); m.renderOrder = ordre; fond.add(m); return m; };
  const matAstre = new THREE.MeshBasicMaterial({ color: '#c8402c', transparent: true, depthWrite: false, toneMapped: false });
  const astre = plat(matAstre, -60, 452, 30, 1, 1, -12);
  astre.geometry = new THREE.CircleGeometry(58 * placer(0, 0, 30).taille, 48);
  const matFuji = dessin(THREE, 690, 340, (g) => {
    g.translate(80, 0); g.strokeStyle = '#35251a'; g.lineWidth = 3.4;
    const c = new Path2D(FUJI), n = new Path2D(CIME);
    g.fillStyle = '#5f7f96'; g.fill(c); g.fillStyle = '#f6f2e6'; g.fill(n); g.stroke(n); g.stroke(c);
  });
  plat(matFuji, 190, 392, 29, 690, 340, -11);
  const matBrume = [];
  const brumes = [[-390, 330, 330, 34], [10, 318, 420, 34], [350, 300, 460, 40], [130, 356, 250, 26], [480, 392, 230, 26], [-300, 372, 190, 24]].map(([x, y, l, h], i) => {
    const m = dessin(THREE, l + 8, h + 8, (g) => { g.beginPath(); g.roundRect(4, 4, l, h, h / 2); g.fillStyle = '#f1e8d0'; g.fill(); g.strokeStyle = 'rgba(53,37,26,.35)'; g.lineWidth = 2; g.stroke(); });
    matBrume.push(m);
    const o = plat(m, x, y, 28 - i * 0.2, l + 8, h + 8, -10 + i);
    return { o, x: o.position.x, p: i * 1.9 };
  });

  // la neige qui le couvre quand le tchat la demande (neiger)
  const matNeige = new THREE.MeshLambertMaterial({ color: '#f4f3ee', transparent: true, opacity: 0, depthWrite: false });
  const neige = new THREE.Mesh(geoSol, matNeige);
  neige.position.y = 0.012; neige.receiveShadow = true; neige.visible = false; neige.renderOrder = 1;
  groupe.add(neige);

  // ---- La maison de garde : le socle de pierre, le plancher, quatre poteaux, le mur du fond, le comptoir
  const M = atelier();
  M.boite(2.16, 0.13, 1.28, PIERRE, { x: MX, y: 0.065, z: -0.06 })
    .boite(2.04, 0.07, 1.16, BOIS2, { x: MX, y: 0.165, z: -0.06 });
  for (const x of [MX - 0.94, MX + 0.94]) for (const z of [0.4, -0.54]) M.boite(0.09, 1.96, 0.09, NOIR, { x, y: 1.1, z });
  // le mur du fond : lambris sombre en bas, enduit clair en haut, ses colombages ; les côtés ouverts, une claire-voie basse
  M.boite(1.79, 0.62, 0.05, BOIS2, { x: MX, y: 0.5, z: -0.54 }).boite(1.79, 1.16, 0.04, PLATRE, { x: MX, y: 1.39, z: -0.54 });
  for (const x of [MX - 0.47, MX, MX + 0.47]) M.boite(0.045, 1.16, 0.06, NOIR, { x, y: 1.39, z: -0.535 });
  M.boite(1.79, 0.05, 0.07, NOIR, { x: MX, y: 0.83, z: -0.53 });
  for (const s of [-1, 1]) {
    M.boite(0.05, 0.05, 0.85, NOIR, { x: MX + s * 0.94, y: 0.76, z: -0.07 });
    for (const z of [-0.34, -0.14, 0.06, 0.26]) M.boite(0.03, 0.54, 0.03, NOIR, { x: MX + s * 0.94, y: 0.47, z });
  }
  // les poutres qui portent le toit
  for (const z of [0.4, -0.54]) M.boite(2.1, 0.1, 0.1, NOIR, { x: MX, y: 2.08, z });
  for (const x of [MX - 0.94, MX + 0.94]) M.boite(0.1, 0.1, 0.84, NOIR, { x, y: 2.08, z: -0.07 });
  // le comptoir, devant : le coffre, ses panneaux rouges, le plateau
  M.boite(1.5, 0.62, 0.46, BOIS, { x: MX, y: 0.31, z: 0.78 });
  for (const x of [-0.49, 0, 0.49]) M.boite(0.42, 0.4, 0.02, ROUGE, { x: MX + x, y: 0.31, z: 1.013 });
  M.boite(1.66, 0.06, 0.6, NOIR, { x: MX, y: 0.65, z: 0.78 });
  // sur le plateau : l'encreur, les demandes en pile, la sonnette de laiton, une théière
  M.boite(0.2, 0.035, 0.14, '#2f2a2c', { x: MX - 0.4, y: 0.698, z: 0.9 }).boite(0.16, 0.012, 0.1, '#c8372d', { x: MX - 0.4, y: 0.72, z: 0.9, trait: false })
    .boite(0.24, 0.05, 0.3, PAPIER, { x: MX + 0.48, y: 0.705, z: 0.82, ry: 0.12 }).boite(0.23, 0.04, 0.29, '#fffaf0', { x: MX + 0.48, y: 0.75, z: 0.82, ry: -0.06 })
    .cylindre(0.075, 0.085, 0.02, 14, NOIR, { x: MX - 0.68, y: 0.69, z: 0.92 }).ovale(0.066, LAITON, { x: MX - 0.68, y: 0.71, z: 0.92, sy: 0.75 }, 12);
  // l'enseigne, debout sur le bord du toit comme celles des boutiques (dessous, le toit la coupait)
  M.boite(1.42, 0.36, 0.06, NOIR, { x: MX, y: 2.47, z: 0.99 });
  for (const x of [-0.5, 0.5]) M.boite(0.07, 0.3, 0.07, NOIR, { x: MX + x, y: 2.24, z: 0.93 });
  // deux grosses lanternes rouges aux coins du toit, pendues à un crochet
  for (const s of [-1, 1]) {
    const x = MX + s * 1.0;
    M.baton([x, 2.1, 0.62], [x, 1.86, 0.62], 0.01, NOIR, 4).cylindre(0.07, 0.07, 0.04, 12, NOIR, { x, y: 1.85, z: 0.62 })
      .ovale(0.135, '#c8402c', { x, y: 1.68, z: 0.62, sy: 1.2, sorte: 'lumiere' }, 14).cylindre(0.065, 0.065, 0.035, 12, NOIR, { x, y: 1.51, z: 0.62 });
  }
  poser(M);
  // le toit de tuiles, porté par ses poutres
  const TO = atelier();
  TO.toitJapon(2.5, 2.1, 0.56, 0.42, { x: MX, y: 2.13, z: 0.0, creux: 1.5, releve: 0.13, epaisseur: 0.06, rangs: 18, murs: { l: 0.99, p: 0.59, y: 0.0, c: NOIR, plafond: false, e: 0.06 } })
    .boite(1.3, 0.1, 0.16, '#3b3f44', { x: MX, y: 2.73, z: 0 });
  for (const s of [-1, 1]) TO.boite(0.1, 0.2, 0.2, '#3b3f44', { x: MX + s * 0.66, y: 2.76, z: 0 });
  const toit = poser(TO);
  const enseigne = ecriteau(THREE, 1.32, 0.27, (g, l, h) => { g.fillStyle = PAPIER; g.fillRect(0, 0, l, h); g.fillStyle = '#35251a'; g.font = `${h * 0.78}px "Zen Antique", "Noto Serif JP", serif`; g.fillText('入国審査', l / 2, h * 0.54); });
  enseigne.position.set(MX, 2.47, 1.024);
  groupe.add(enseigne);

  // ---- La palissade de bambous croisés, de chaque côté de la porte
  const V = atelier();
  const palissade = (x0, x1, z, y = 0) => {
    const n = Math.round((x1 - x0) / 0.3), p = (x1 - x0) / n, H = 1.3;
    for (let i = -1; i <= n; i++) {
      for (const s of [-1, 1]) {
        // (chaque bambou penché, coupé aux deux bouts de la palissade)
        const a = x0 + i * p + (s < 0 ? p * 2 : 0), b = a + s * p * 2, f0 = Math.max(0, Math.min(1, (Math.max(x0, Math.min(x1, a)) - a) / (b - a))), f1 = Math.max(0, Math.min(1, (Math.max(x0, Math.min(x1, b)) - a) / (b - a)));
        if (Math.abs(f1 - f0) < 0.05) continue;
        V.baton([a + (b - a) * f0, y + H * f0 - 0.04, z + s * 0.018], [a + (b - a) * f1, y + H * f1, z + s * 0.018], 0.019, i % 2 ? BAMBOU : BAMBOU2, 5);
      }
    }
    for (const h of [0.34, 0.98]) V.baton([x0, y + h, z + 0.05], [x1, y + h, z + 0.05], 0.024, BAMBOU, 6);
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.5))) V.cylindre(0.04, 0.045, H + 0.16, 8, NOIR, { x, y: y + (H + 0.1) / 2, z: z - 0.02 });
  };
  const bord = PORTE.ouverture / 2 + 0.12;
  palissade(-8.8, PORTE.x - bord - 0.1, PORTE.z);
  palissade(PORTE.x + bord + 0.1, 3.5, PORTE.z);
  poser(V);

  // ---- La porte (冠木門) : deux forts poteaux sur leurs socles, la poutre qui les traverse, un linteau, l'écriteau « 日本 »
  const G = atelier();
  for (const s of [-1, 1]) {
    const x = PORTE.x + s * bord;
    G.boite(0.34, 0.12, 0.34, PIERRE, { x, y: 0.05, z: PORTE.z }).boite(0.2, 2.84, 0.2, NOIR, { x, y: 1.46, z: PORTE.z })
      .boite(0.26, 0.07, 0.26, LAITON, { x, y: 2.9, z: PORTE.z }).boite(0.215, 0.09, 0.215, LAITON, { x, y: 0.24, z: PORTE.z });
  }
  G.boite(PORTE.ouverture + 0.8, 0.18, 0.16, NOIR, { x: PORTE.x, y: 2.56, z: PORTE.z }).boite(PORTE.ouverture + 0.1, 0.1, 0.1, NOIR, { x: PORTE.x, y: 2.2, z: PORTE.z });
  for (const s of [-1, 1]) G.boite(0.05, 0.22, 0.2, LAITON, { x: PORTE.x + s * (PORTE.ouverture / 2 + 0.4), y: 2.56, z: PORTE.z });
  G.boite(0.82, 0.46, 0.05, '#7a5232', { x: PORTE.x, y: 2.44, z: PORTE.z + 0.15 });
  poser(G);
  const nom = ecriteau(THREE, 0.74, 0.38, (g, l, h) => {
    g.fillStyle = '#f3ead8'; g.fillRect(0, 0, l, h); g.fillStyle = '#a8321f';
    g.font = `${h * 0.66}px "Zen Antique", "Noto Serif JP", serif`; g.fillText('日本', l / 2, h * 0.39);
    g.font = `700 ${h * 0.2}px "Noto Sans", sans-serif`; g.fillText('J A P A N', l / 2, h * 0.85);
  });
  nom.position.set(PORTE.x, 2.44, PORTE.z + 0.18);
  groupe.add(nom);
  // les deux battants : un cadre, des barreaux, une traverse ; ils s'ouvrent vers le Japon
  const battants = [-1, 1].map((s) => {
    const a = atelier(), l = PORTE.ouverture / 2 - 0.01, x = (f) => -s * l * f;
    a.boite(l, 0.09, 0.06, BOIS2, { x: x(0.5), y: 1.5 }).boite(l, 0.09, 0.06, BOIS2, { x: x(0.5), y: 0.78 }).boite(l, 0.5, 0.04, BOIS, { x: x(0.5), y: 0.42 }).boite(l, 0.09, 0.06, BOIS2, { x: x(0.5), y: 0.16 });
    for (const f of [0.06, 0.94]) a.boite(0.075, 1.46, 0.07, BOIS2, { x: x(f), y: 0.82 });
    for (const f of [0.24, 0.41, 0.59, 0.76]) a.boite(0.035, 0.66, 0.035, BOIS2, { x: x(f), y: 1.14 });
    a.ovale(0.04, LAITON, { x: x(0.87), y: 0.62, z: 0.04 }, 8);
    const m = maillage(a.fin(0, false));
    m.position.set(PORTE.x + s * (PORTE.ouverture / 2 + 0.01), 0.02, PORTE.z);
    groupe.add(m);
    return { m, s };
  });

  // ---- La bannière de bienvenue (幟), derrière la maison de garde
  const B = atelier(), bx = 2.5, bz = -1.25;
  B.cylindre(0.03, 0.035, 2.62, 8, BAMBOU, { x: bx, y: 1.31, z: bz }).baton([bx - 0.03, 2.5, bz], [bx + 0.45, 2.5, bz], 0.016, BAMBOU, 6).boite(0.3, 0.14, 0.3, PIERRE, { x: bx, y: 0.06, z: bz });
  poser(B);
  const banniere = ecriteau(THREE, 0.4, 1.7, (g, l, h) => {
    g.fillStyle = '#b23a26'; g.fillRect(0, 0, l, h); g.fillStyle = '#f6eedb'; g.fillRect(0, h * 0.9, l, h * 0.04);
    g.font = `${l * 0.66}px "Zen Antique", "Noto Serif JP", serif`;
    [...'ようこそ'].forEach((c, i) => g.fillText(c, l / 2, h * (0.14 + i * 0.205)));
  });
  banniere.geometry = new THREE.PlaneGeometry(0.4, 1.7, 6, 10);
  const repos = banniere.geometry.attributes.position.array.slice();
  banniere.position.set(bx + 0.24, 1.62, bz);
  groupe.add(banniere);

  // ---- En haut du chemin : le torii vermillon
  const T = atelier(), [tx, tz] = TORII, ty = hauteur(tx, tz) - 0.05;
  for (const s of [-1, 1]) T.cylindre(0.085, 0.11, 1.8, 12, ROUGE, { x: tx + s * 0.72, y: ty + 0.9, z: tz, rz: s * 0.03 }).cylindre(0.14, 0.15, 0.16, 12, NOIR, { x: tx + s * 0.74, y: ty + 0.07, z: tz });
  T.boite(1.72, 0.12, 0.11, ROUGE, { x: tx, y: ty + 1.38, z: tz }).boite(0.1, 0.28, 0.1, ROUGE, { x: tx, y: ty + 1.57, z: tz })
    .boite(2.1, 0.14, 0.18, ROUGE, { x: tx, y: ty + 1.77, z: tz, deformer: (x, y, z) => [x, y + 0.05 * x * x, z] })
    .boite(2.26, 0.085, 0.24, NOIR, { x: tx, y: ty + 1.885, z: tz, deformer: (x, y, z) => [x, y + 0.05 * x * x, z] });
  poser(T);

  // ---- Le grand panneau de bois (高札) : combien attendent, et combien de voyageurs dans chaque préfecture
  const K = atelier(), PX = -2.5, PZ = -1.3, PL = 2.04, PH = 1.62, PY = 2.16;
  for (const s of [-1, 1]) K.boite(0.1, 2.9, 0.1, NOIR, { x: PX + s * (PL / 2 + 0.03), y: 1.45, z: PZ }).boite(0.26, 0.14, 0.26, PIERRE, { x: PX + s * (PL / 2 + 0.03), y: 0.06, z: PZ });
  K.boite(PL + 0.1, PH + 0.1, 0.06, BOIS2, { x: PX, y: PY, z: PZ }).pignon(PL + 0.5, 0.3, 0.5, '#4a4f55', { x: PX, y: PY + PH / 2 + 0.14, z: PZ }).boite(PL + 0.56, 0.07, 0.1, '#3b3f44', { x: PX, y: PY + PH / 2 + 0.45, z: PZ });
  poser(K);
  const affiche = { attente: 0, sous: '', titre: '', rangs: [], vide: '', avant: null, p: 1 };
  const feuille = ecriteau(THREE, PL, PH, (g, l, h) => peindreAffiche(g, l, h, affiche), 420);
  feuille.position.set(PX, PY, PZ + 0.034);
  groupe.add(feuille);

  // ---- Les arbres, les lanternes de pierre, les azalées : tout posé à la hauteur du sol
  const A = atelier(), h = hauteur;
  // un cerisier en fleur : un tronc qui fourche, et une vingtaine de touffes serrées, claires au soleil
  const cerisier = (x, z, H, graine) => {
    const r = alea(graine), y = h(x, z), tronc = '#6b4a3c', coeur = [x + 0.06 * H, y + 0.42 * H, z];
    A.fut([x, y - 0.1, z], coeur, 0.05 * H, 0.032 * H, tronc, 8).fut([x, y - 0.05, z], [x, y + 0.12, z], 0.085 * H, 0.05 * H, tronc, 8);
    for (let k = 0; k < 5; k++) { const t = (k / 5) * 2 * PI + r(); A.fut(coeur, [coeur[0] + Math.cos(t) * 0.3 * H, y + (0.62 + r() * 0.12) * H, z + Math.sin(t) * 0.22 * H], 0.02 * H, 0.008 * H, tronc, 5); }
    for (let k = 0; k < 24; k++) {
      const t = k * 2.4, d = Math.sqrt((k + 0.5) / 24), haut = 0.86 - 0.3 * d * d + (r() - 0.5) * 0.08;
      A.houppe((0.135 + r() * 0.05) * H, FLEUR[k % 3], { x: coeur[0] + Math.cos(t) * d * 0.5 * H, y: y + haut * H, z: z + Math.sin(t) * d * 0.32 * H, sorte: 'cerisier', graine: 0.4 }, 2);
    }
  };
  cerisier(-3.9, -3.7, 2.7, 9);
  cerisier(1.75, -3.5, 2.3, 5);
  cerisier(-2.7, -6.3, 2.0, 14);
  for (const [x, z, s, d] of [[-6.2, -2.9, 4.4, 1], [3.15, -2.9, 3.4, -1], [1.5, -6.2, 2.3, 1]]) A.pinNuages(x, z, s, d, { y: h(x, z), vert: PIN });
  for (const [x, z, H] of [[-7.4, -3.3, 3.2], [-4.1, -7.4, 2.5], [-3.3, -8.3, 1.9], [-2.6, -8.6, 1.5], [2.9, -6.4, 2.0], [3.3, -5.0, 2.5], [2.3, -7.9, 1.5], [0.5, -8.6, 1.2]]) A.sugi(x, z, H, { y: h(x, z), loin: z < -6 });
  for (const [x, z, r, c] of [[-4.6, -1.5, 0.26, '#7a9a55'], [-1.75, -2.75, 0.24, '#d46a86'], [0.65, -2.75, 0.24, '#d46a86'], [2.75, -1.75, 0.28, '#7a9a55'], [0.75, -4.2, 0.3, '#d46a86'], [-1.35, -4.3, 0.3, '#7a9a55'], [-1.9, -5.4, 0.28, '#d46a86'], [0.1, -6.4, 0.28, '#7a9a55'], [2.72, 0.55, 0.2, '#d46a86']]) A.buisson(x, h(x, z) + r * 0.5, z, r, c, { touffu: true });
  for (const [x, z, s] of [[-1.35, -3.35, 2.9], [0.4, -3.45, 2.9], [-1.95, -6.6, 2.6], [-0.1, -5.5, 2.6]]) A.lanterne(x, z, s, h(x, z));
  A.rocher(-4.9, h(-4.9, -1.4) + 0.08, -1.4, 0.3, PIERRE).rocher(2.62, 0.04, 1.35, 0.16, PIERRE).rocher(2.1, 0.03, 2.1, 0.13, PIERRE);
  // des rochers dans l'eau, au pied de la falaise
  for (const [x, z, r] of [[3.25, 1.0, 0.2], [3.5, 0.72, 0.12], [2.6, 2.6, 0.17], [-3.7, 3.0, 0.16], [-3.4, 3.18, 0.1], [4.05, -1.2, 0.2]]) A.rocher(x, MER + 0.04, z, r, '#93897a');
  // au premier plan, le bord de la route : des touffes d'herbe, des pierres, quelques fleurs
  const r2 = alea(31);
  for (let k = 0; k < 46; k++) {
    const x = -6 + k * 0.17 + (r2() - 0.5) * 0.16, z = 2.0 + r2() * 0.42, H = 0.12 + r2() * 0.12, v = r2() < 0.5 ? '#6f9048' : '#86a758';
    for (const d of [-1, 0, 1]) A.cone(0.028, H * (d ? 0.8 : 1), 4, v, { x: x + d * 0.035, y: H * 0.4, z, rz: -d * 0.35, trait: false });
    if (k % 6 === 2) A.baton([x + 0.07, 0, z], [x + 0.08, H + 0.08, z], 0.008, '#6f9048', 4, { trait: false }).boule(0.035, k % 12 === 2 ? '#f4efe6' : '#e8b941', { x: x + 0.08, y: H + 0.1, z, sy: 0.6 }, 1);
  }
  for (const [x, z, r] of [[-2.3, 2.2, 0.12], [0.9, 2.2, 0.13], [1.1, 2.26, 0.08]]) A.rocher(x, 0.03, z, r, PIERRE);
  poser(A);

  // ---- Ce qui bouge
  let ouverte = 0, voulue = 0, kNeige = 0;
  const coulNuit = new THREE.Color();
  // (la neige sur le toit : une seconde peau blanche, seulement sur ce qui regarde le ciel)
  const neigeToit = (() => {
    const g0 = toit.children[0].geometry, p = g0.attributes.position.array, n = g0.attributes.normal.array, pos = [], nor = [];
    for (let i = 0; i < p.length; i += 9) {
      if ((n[i + 1] + n[i + 4] + n[i + 7]) / 3 < 0.45) continue;
      for (let k = 0; k < 9; k += 3) { pos.push(p[i + k], p[i + k + 1] + 0.035, p[i + k + 2]); nor.push(n[i + k], n[i + k + 1], n[i + k + 2]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const m = new THREE.Mesh(g, matNeige);
    m.visible = false; m.renderOrder = 2;
    groupe.add(m);
    return m;
  })();

  return {
    groupe, hauteur, MX,
    /** La porte s'ouvre (oui) ou se referme. */
    porte(oui) { voulue = oui ? 1 : 0; },
    neiger(v) { kNeige = v; },
    /** d : { attente, titre, sous, rangs: [[préfecture, nombre]…], vide } ; ne redessine que ce qui change, en le faisant rouler. */
    panneau(d) {
      if (JSON.stringify({ ...d }) === JSON.stringify({ attente: affiche.attente, titre: affiche.titre, sous: affiche.sous, rangs: affiche.rangs, vide: affiche.vide })) return;
      affiche.avant = { attente: affiche.attente, rangs: affiche.rangs };
      Object.assign(affiche, d); affiche.p = 0;
    },
    image(dt, temps, nuit = 0) {
      if (affiche.p < 1) { affiche.p = Math.min(1, affiche.p + dt / 0.55); feuille.userData.refaire(); }
      ecume.tracer(0.035, temps * 1.3);
      for (const b of brumes) b.o.position.x = b.x + Math.sin(temps * 0.11 + b.p) * 0.9;
      const sombre = (m, c, n) => m.color.set(c).lerp(coulNuit.set(n), nuit);
      sombre(matAstre, '#c8402c', '#f6eedb'); sombre(matFuji, '#ffffff', '#7f8fbc'); for (const m of matBrume) sombre(m, '#ffffff', '#8d97b8');
      sombre(feuille.material, '#ffffff', '#b9bdd2');
      ouverte += (voulue - ouverte) * Math.min(1, dt * (voulue ? 5.5 : 3.2));
      for (const { m, s } of battants) m.rotation.y = -s * ouverte * 1.72;
      matNeige.opacity += (kNeige * 0.94 - matNeige.opacity) * Math.min(1, dt * 1.3);
      neige.visible = neigeToit.visible = matNeige.opacity > 0.01;
      const p = banniere.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = repos[i * 3] + 0.2; p.setZ(i, Math.sin(temps * 2.6 - u * 7 + repos[i * 3 + 1] * 1.6) * 0.09 * u / 0.4); }
      p.needsUpdate = true;
    },
  };
}
