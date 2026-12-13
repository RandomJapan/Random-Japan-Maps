// ================================================================
//  Le poste de contrôle du live « Visa for Japan » (2026-12-13, le propriétaire : « un peu plus un lieu japonais avec vraiment
//  un vrai chemin où les personnages partent vers le lieu où ils sont acceptés »). Un poste-frontière de l'ancien temps (関所,
//  sekisho, comme celui de Hakone) : la route dallée où la file avance, la maison de garde de Bunbuku, la palissade de bambous
//  croisés (竹矢来), la porte à deux battants (冠木門) qui ne s'ouvre que pour un voyageur accepté, et derrière elle le chemin
//  de pierres qui monte en lacets jusqu'à un torii. Le mont Fuji, le ciel et les bancs de brume sont des dessins à plat
//  (FOND, DEVANT), sous et sur la toile 3D.
//
//  construireDecor(ctx, scene) → { porte(oui), neiger(0..1), nuit(0..1), image(dt, temps), hauteur(x, z), CHEMIN, … }
//  ctx : { THREE, atelier, maillage (le décor, avec sa matière peinte), P }
// ================================================================
const PI = Math.PI;
const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const alea = (graine) => { let h = graine; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9; h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };

// ---- Les places (mètres). x vers la droite, z vers le spectateur.
export const PORTE = { x: 2.82, z: -0.72, ouverture: 1.26 };
export const TORII = [4.8, -8.3];
/** Le chemin d'un voyageur accepté : du guichet à la porte, puis en lacets jusque sous le torii. */
export const CHEMIN = [[0.6, 1.42], [1.9, 1.3], [2.7, 0.5], [2.82, -0.9], [3.42, -2.1], [3.85, -3.2], [3.45, -4.5], [3.4, -5.5], [4.05, -6.7], [4.7, -7.8], [4.82, -8.9]];
const SENTIER = [[2.82, 0.6], [2.82, -0.9], [3.42, -2.1], [3.85, -3.2], [3.45, -4.5], [3.4, -5.5], [4.05, -6.7], [4.7, -7.8], [4.85, -9.4]];
const ROUTE = [0.28, 1.86]; // la route dallée, de z à z
const SOL = { x0: -9, x1: 10, z0: -11, z1: 3.3 };

/** La hauteur du sol : la route à plat, puis la colline qui monte vers le torii, plus basse à gauche. */
export function hauteur(x, z) {
  const t = lisse(-1.3, -8.6, z);
  const cote = 0.62 + 0.38 * lisse(-3, 3, x);
  const bosses = 0.07 * Math.sin(x * 1.3 + 1) * Math.sin(z * 0.9) * lisse(-1.4, -3, z);
  return (0.52 * t * cote + bosses) - 2.6 * lisse(-9.2, -11, z);
}

// ---- Le papier peint : le ciel, le Fuji, les collines (derrière la toile), les bancs de brume (devant). Des aplats, sans
// dégradé ; les bords du haut et du bas finissent en longues brumes arrondies (すやり霞), comme sur les paravents.
const brume = (bandes, c, trait) => bandes.map(([x, y, l, h]) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${h / 2}" fill="${c}"${trait ? ` stroke="${trait}" stroke-width="3"` : ''}/>`).join('');
export const FOND = `<svg class="visa-fond" viewBox="0 0 1080 640" preserveAspectRatio="none" aria-hidden="true">
  <path class="ciel" d="M0 22H1080V560H0Z"/>
  <circle class="astre" cx="752" cy="86" r="30"/>
  <g class="loin"><path d="M-20 300Q90 236 210 256T420 240T640 266T880 230T1100 262V420H-20Z"/></g>
  <g class="fuji"><path class="corps" d="M-60 300C90 250 178 148 232 62Q241 47 254 50L266 56L279 50Q292 47 301 62C354 148 440 244 590 296V420H-60Z"/>
    <path class="cime" d="M166 160C190 128 214 92 232 62Q241 47 254 50L266 56L279 50Q292 47 301 62C319 92 344 128 368 158L340 142L322 170L298 136L274 182L254 138L230 174L212 142L190 168Z"/></g>
  <g class="pres"><path d="M-20 330Q120 280 260 306T520 292T760 300T1100 276V470H-20Z"/></g>
  ${brume([[30, 232, 230, 18], [330, 222, 250, 20], [760, 214, 400, 18]], 'var(--brume)')}
  <g class="haut">${brume([[-60, -8, 700, 44], [540, 6, 640, 36], [-60, 22, 210, 30], [880, 26, 240, 28]], 'var(--brume)')}</g>
</svg>`;
export const DEVANT = `<svg class="visa-devant" viewBox="0 0 1080 640" preserveAspectRatio="none" aria-hidden="true">
  ${brume([[-60, 596, 420, 60], [300, 610, 420, 60], [660, 594, 480, 64], [-40, 574, 220, 34], [880, 572, 260, 34]], 'var(--brume)')}
</svg>`;

/** Le dessus du sol, peint à plat : l'herbe et ses touffes, la route de dalles, le chemin de pierres, la mousse du bord. */
function peindreSol(THREE) {
  const L = 2560, H = Math.round((L * (SOL.z1 - SOL.z0)) / (SOL.x1 - SOL.x0)), k = L / (SOL.x1 - SOL.x0);
  const toile = document.createElement('canvas');
  toile.width = L; toile.height = H;
  const g = toile.getContext('2d'), r = alea(77), X = (x) => (x - SOL.x0) * k, Z = (z) => (z - SOL.z0) * k;
  g.lineJoin = g.lineCap = 'round';
  g.fillStyle = '#8ea565'; g.fillRect(0, 0, L, H);
  // de grandes taches d'herbe plus claire ou plus sombre
  for (let i = 0; i < 90; i++) {
    g.fillStyle = r() < 0.5 ? '#9cb16e' : '#829a5b';
    g.beginPath(); g.ellipse(r() * L, r() * H, (0.3 + r() * 0.8) * k, (0.14 + r() * 0.35) * k, 0, 0, 7); g.fill();
  }
  // des brins d'herbe, par touffes de trois
  for (let i = 0; i < 2600; i++) {
    const x = r() * L, y = r() * H, h = (0.05 + r() * 0.07) * k;
    g.strokeStyle = r() < 0.5 ? '#6f8a4a' : '#abc07c'; g.lineWidth = 0.016 * k;
    g.beginPath(); for (const d of [-0.5, 0, 0.5]) { g.moveTo(x + d * h * 0.4, y); g.lineTo(x + d * h, y - h * (1 - Math.abs(d) * 0.4)); } g.stroke();
  }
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
  // la route : son lit, puis quatre rangs de grandes dalles
  g.fillStyle = '#6f7f4c'; g.fillRect(0, Z(ROUTE[0] - 0.06), L, (ROUTE[1] - ROUTE[0] + 0.12) * k);
  g.fillStyle = '#a5977c'; g.fillRect(0, Z(ROUTE[0]), L, (ROUTE[1] - ROUTE[0]) * k);
  const rangs = [0, 0.27, 0.5, 0.76, 1];
  for (let j = 0; j < 4; j++) {
    const za = ROUTE[0] + (ROUTE[1] - ROUTE[0]) * rangs[j] + 0.018, zb = ROUTE[0] + (ROUTE[1] - ROUTE[0]) * rangs[j + 1] - 0.018;
    for (let x = SOL.x0 + r() * 0.4; x < SOL.x1;) {
      const l = 0.42 + r() * 0.55, e = () => (r() - 0.5) * 0.045, x1 = x + l - 0.03, m = 0.07;
      pierre([[x + m, za + e()], [x1 - m, za + e()], [x1 + e(), za + m], [x1 + e(), zb - m], [x1 - m, zb + e()], [x + m, zb + e()], [x + e(), zb - m], [x + e(), za + m]].map(([a, b]) => [X(a), Z(b)]), GRIS[Math.floor(r() * 5)]);
      x += l;
    }
  }
  // un peu de mousse entre les dalles, des touffes au bord de la route et du chemin
  for (let i = 0; i < 260; i++) { g.fillStyle = '#7f9455'; g.beginPath(); g.arc(r() * L, Z(ROUTE[0] + r() * (ROUTE[1] - ROUTE[0])), (0.01 + r() * 0.018) * k, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(toile);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

function terrain(THREE, pas) {
  const nx = Math.round((SOL.x1 - SOL.x0) / pas), nz = Math.round((SOL.z1 - SOL.z0) / pas);
  const g = new THREE.PlaneGeometry(SOL.x1 - SOL.x0, SOL.z1 - SOL.z0, nx, nz);
  g.rotateX(-PI / 2); g.translate((SOL.x0 + SOL.x1) / 2, 0, (SOL.z0 + SOL.z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hauteur(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

/** Un panneau écrit (Zen Antique, la police de la carte) : des lignes de texte, de haut en bas ou couchées. */
function ecriteau(THREE, l, h, peindre) {
  const toile = document.createElement('canvas'), k = 420;
  toile.width = Math.round(l * k); toile.height = Math.round(h * k);
  const tex = new THREE.CanvasTexture(toile);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const refaire = () => { const g = toile.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; peindre(g, toile.width, toile.height); tex.needsUpdate = true; };
  refaire();
  document.fonts?.load('100px "Zen Antique"', '入国審査日本ようこそ').then(refaire).catch(() => {});
  return new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
}

export function construireDecor(ctx, scene) {
  const { THREE, atelier, maillage } = ctx;
  const NOIR = '#3d3029', BOIS = '#a87848', BOIS2 = '#8a5f3a', ROUGE = '#b23a26', PAPIER = '#f3ead8', LAITON = '#e8b941', PLATRE = '#efe6d2', BAMBOU = '#c9b26a', BAMBOU2 = '#b39a52', PIERRE = '#a9a191';
  const PIN = '#4f6d3d', FLEUR = ['#f0b6c6', '#f6cdd8', '#e89db2'];
  const groupe = new THREE.Group();
  scene.add(groupe);
  const poser = (a, ombre = true, trait = true) => { const m = maillage(a.fin(0, false), ombre, trait); groupe.add(m); return m; };

  // ---- Le sol
  const geoSol = terrain(THREE, 0.2);
  const matSol = new THREE.MeshLambertMaterial({ map: peindreSol(THREE) });
  const sol = new THREE.Mesh(geoSol, matSol);
  sol.receiveShadow = true;
  groupe.add(sol);
  // la neige qui le couvre quand le tchat la demande (neiger)
  const matNeige = new THREE.MeshLambertMaterial({ color: '#f4f3ee', transparent: true, opacity: 0, depthWrite: false });
  const neige = new THREE.Mesh(geoSol, matNeige);
  neige.position.y = 0.012; neige.receiveShadow = true; neige.visible = false; neige.renderOrder = 1;
  groupe.add(neige);

  // ---- La maison de garde : le socle de pierre, le plancher, quatre poteaux, le mur du fond, le comptoir
  const MX = 0.62, M = atelier();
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
  M.boite(0.2, 0.035, 0.14, '#2f2a2c', { x: 0.22, y: 0.698, z: 0.9 }).boite(0.16, 0.012, 0.1, '#c8372d', { x: 0.22, y: 0.72, z: 0.9, trait: false })
    .boite(0.24, 0.05, 0.3, PAPIER, { x: 1.1, y: 0.705, z: 0.82, ry: 0.12 }).boite(0.23, 0.04, 0.29, '#fffaf0', { x: 1.1, y: 0.75, z: 0.82, ry: -0.06 })
    .cylindre(0.075, 0.085, 0.02, 14, NOIR, { x: -0.06, y: 0.69, z: 0.92 }).ovale(0.066, LAITON, { x: -0.06, y: 0.71, z: 0.92, sy: 0.75 }, 12);
  // l'enseigne, pendue sous le toit
  M.boite(1.36, 0.34, 0.05, NOIR, { x: MX, y: 1.9, z: 0.56 });
  for (const x of [-0.5, 0.5]) M.baton([MX + x, 2.06, 0.5], [MX + x, 2.16, 0.46], 0.014, NOIR, 5);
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
  const enseigne = ecriteau(THREE, 1.28, 0.26, (g, l, h) => { g.fillStyle = PAPIER; g.fillRect(0, 0, l, h); g.fillStyle = '#35251a'; g.font = `${h * 0.78}px "Zen Antique", "Noto Serif JP", serif`; g.fillText('入国審査', l / 2, h * 0.54); });
  enseigne.position.set(MX, 1.9, 0.589);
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
  palissade(-8.6, PORTE.x - bord - 0.1, PORTE.z);
  palissade(PORTE.x + bord + 0.1, 8.6, PORTE.z);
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

  // ---- La bannière de bienvenue (幟), à droite de la porte
  const B = atelier(), bx = 3.5, bz = 0.02;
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
  for (const s of [-1, 1]) T.cylindre(0.095, 0.12, 2.0, 12, ROUGE, { x: tx + s * 0.78, y: ty + 1.0, z: tz, rz: s * 0.03 }).cylindre(0.15, 0.16, 0.16, 12, NOIR, { x: tx + s * 0.8, y: ty + 0.07, z: tz });
  T.boite(1.86, 0.13, 0.12, ROUGE, { x: tx, y: ty + 1.56, z: tz }).boite(0.11, 0.3, 0.1, ROUGE, { x: tx, y: ty + 1.76, z: tz })
    .boite(2.3, 0.15, 0.19, ROUGE, { x: tx, y: ty + 1.97, z: tz, deformer: (x, y, z) => [x, y + 0.05 * x * x, z] })
    .boite(2.46, 0.09, 0.25, NOIR, { x: tx, y: ty + 2.09, z: tz, deformer: (x, y, z) => [x, y + 0.05 * x * x, z] });
  poser(T);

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
  cerisier(-1.05, -2.3, 2.15, 5);
  cerisier(-4.5, -2.9, 2.9, 9);
  for (const [x, z, s, d] of [[-6.6, -2.6, 4.6, 1], [5.9, -2.3, 5.0, -1], [1.35, -3.9, 3.6, 1]]) A.pinNuages(x, z, s, d, { y: h(x, z), vert: PIN });
  for (const [x, z, H] of [[-7.2, -3.4, 3.6], [-6.4, -7.2, 3.0], [-4.9, -7.6, 2.5], [-0.6, -7.4, 2.5], [0.9, -8.2, 2.1], [7.1, -7.4, 2.8], [8.2, -5.2, 3.4], [8.6, -7.8, 2.8]]) A.sugi(x, z, H, { y: h(x, z), loin: z < -5 });
  for (const [x, z, r, c] of [[-2.9, -1.35, 0.26, '#7a9a55'], [-0.75, -1.3, 0.22, '#d46a86'], [1.75, -1.5, 0.24, '#7a9a55'], [4.4, -1.6, 0.3, '#d46a86'], [5.2, -4.2, 0.36, '#7a9a55'], [2.5, -3.5, 0.3, '#d46a86'], [5.1, -5.9, 0.3, '#7a9a55'], [2.9, -7.2, 0.3, '#d46a86']]) A.buisson(x, h(x, z) + r * 0.5, z, r, c, { touffu: true });
  for (const [x, z, s] of [[2.28, -2.2, 3.1], [4.85, -3.2, 3.1], [2.45, -5.2, 2.9], [5.05, -6.6, 2.8]]) A.lanterne(x, z, s, h(x, z));
  A.rocher(-4.6, h(-4.6, -1.4) + 0.08, -1.4, 0.3, PIERRE).rocher(4.75, 0.06, 0.02, 0.2, PIERRE).rocher(-5.4, 0.05, 0.02, 0.22, PIERRE);
  // au premier plan, le bord de la route : des touffes d'herbe, des pierres, quelques fleurs
  const r2 = alea(31);
  for (let k = 0; k < 46; k++) {
    const x = -4.4 + k * 0.2 + (r2() - 0.5) * 0.16, z = 2.1 + r2() * 0.5, H = 0.12 + r2() * 0.12, v = r2() < 0.5 ? '#6f9048' : '#86a758';
    for (const d of [-1, 0, 1]) A.cone(0.028, H * (d ? 0.8 : 1), 4, v, { x: x + d * 0.035, y: H * 0.4, z, rz: -d * 0.35, trait: false });
    if (k % 6 === 2) A.baton([x + 0.07, 0, z], [x + 0.08, H + 0.08, z], 0.008, '#6f9048', 4, { trait: false }).boule(0.035, k % 12 === 2 ? '#f4efe6' : '#e8b941', { x: x + 0.08, y: H + 0.1, z, sy: 0.6 }, 1);
  }
  for (const [x, z, r] of [[-2.3, 2.2, 0.12], [1.5, 2.25, 0.15], [1.72, 2.3, 0.09], [3.4, 2.2, 0.12]]) A.rocher(x, 0.03, z, r, PIERRE);
  poser(A);

  // ---- Ce qui bouge
  let ouverte = 0, voulue = 0, kNeige = 0;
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
    image(dt, temps) {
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
