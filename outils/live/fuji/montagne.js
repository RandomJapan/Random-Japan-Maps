// ================================================================
//  La scène en 3D du live « Climb Mount Fuji » (2026-12-16) : le mont Fuji au-dessus de la mer de nuages, son sentier en lacets
//  de la 5e station (2 305 m) au sommet (3 776 m), ses refuges, et les spectateurs qui le montent. Tout est dessiné avec
//  l'atelier des modèles 3D de la carte et les personnages de la balade ; les cinq minutes d'une expédition vont du soir au
//  lever du soleil (御来光, goraikō), comme une vraie ascension : on part le soir, on marche la nuit à la lampe.
//
//  Les lacets tournent aux stations : 7e à 2 700 m, 8e à 3 100 m, l'ancienne 8e à 3 370 m. Un mètre gagné, c'est toujours la même
//  hauteur à l'écran : la hauteur d'un grimpeur EST son score.
//
//  creerMontagne(toile) → { grimpeurs(liste), allerA(cle, altitude), cadrer(plan, o), heure(0..1), parler(s), voix(f), geste(nom),
//    crier(cle), sauter(cle), drapeau(equipe), fanions(liste), tetes(), bouche(), confettis(), nuage(oui), mesurer(), portrait(v) }
// ================================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';
import { ateliers } from '/modeles3d.js';
import { creerStyle, matieresStyle } from '/balade/styles.js';
import { creerPersonnage, creerCompagnon, creerMarchand, COMPAGNONS, COMPAGNONS_SECRETS } from '/balade/personnages.js';
import { allureDe } from '/visa/scene.js';

const PI = Math.PI, borner = (x, a, b) => Math.min(b, Math.max(a, x)), melange = (a, b, t) => a + (b - a) * t;
const lisse = (a, b, x) => { const t = borner((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const alea = (graine) => { let h = graine; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9; h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };
export const BETES = [...COMPAGNONS, ...COMPAGNONS_SECRETS];
export const DEPART = 2305, SOMMET = 3776;

// ---- La montagne : un cône au profil creusé, comme le vrai ; y = 0 à la 5e station, y = HAUT au sommet
const HAUT = 15;
export const yDe = (alt) => ((alt - DEPART) / (SOMMET - DEPART)) * HAUT;
const rayon = (y) => { const d = HAUT - y; return 2.05 + d * 0.45 + d * d * 0.0125; };
// Les lacets : l'altitude de chaque tournant, et de quel côté il est
const TOURNANTS = [2305, 2500, 2700, 2900, 3100, 3370, 3600, 3776];
const largeur = (y) => Math.min(3.7, 0.62 * rayon(y));
const COTES = TOURNANTS.map((a, i) => (i === TOURNANTS.length - 1 ? 0.1 : (i % 2 ? 1 : -1) * largeur(yDe(a))));
const BORD = 0.36; // le milieu du sentier, devant la pente
/** Un point du sentier d'après l'altitude ; voie : un peu devant (+) ou derrière (−) le milieu. */
function surSentier(alt, voie = 0) {
  let k = 0;
  while (k < TOURNANTS.length - 2 && alt >= TOURNANTS[k + 1]) k++;
  const f = borner((alt - TOURNANTS[k]) / (TOURNANTS[k + 1] - TOURNANTS[k]), 0, 1), y = yDe(borner(alt, DEPART, SOMMET));
  const x = melange(COTES[k], COTES[k + 1], f), R = rayon(y) + BORD + voie;
  return { x, y, z: Math.sqrt(Math.max(0.2, R * R - x * x)), sens: Math.sign(COTES[k + 1] - COTES[k]), k };
}
// la distance parcourue sur le sentier, pour marcher à une allure régulière : altitude ↔ mètres de la scène
const PAS_ALT = 5, NB = Math.ceil((SOMMET - DEPART) / PAS_ALT) + 1, LONG = new Float32Array(NB);
for (let i = 1, a = surSentier(DEPART); i < NB; i++) { const b = surSentier(Math.min(SOMMET, DEPART + i * PAS_ALT)); LONG[i] = LONG[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); a = b; }
const longDe = (alt) => { const u = borner((alt - DEPART) / PAS_ALT, 0, NB - 1.001), i = Math.floor(u); return melange(LONG[i], LONG[i + 1], u - i); };
function altDe(l) { let a = 0, b = NB - 1; while (b - a > 1) { const m = (a + b) >> 1; if (LONG[m] <= l) a = m; else b = m; } return DEPART + (a + borner((l - LONG[a]) / Math.max(1e-6, LONG[b] - LONG[a]), 0, 1)) * PAS_ALT; }

// ---- L'heure : 0 le soir, 0,3 la nuit, 0,8 juste avant l'aube, 1 le soleil est levé. Le ciel est fait de bandes à plat, comme une
// estampe ; du plus bas au plus haut. Puis la lumière : le ciel, le sol, le soleil (ou la lune), sa force, et l'encre du lointain
const HEURES = [
  { t: 0, ciel: ['#f9d49a', '#f4b27c', '#e08d6c', '#b9707c', '#7f5f8c', '#57508a', '#3f3f74'], haut: '#ffe4cc', bas: '#d9a583', amb: 1.75, soleil: '#ffcf9a', force: 1.9, loin: '#8a6a86', brume: '#f7e2cc' },
  { t: 0.22, ciel: ['#8a7aa6', '#6c679c', '#545890', '#424a80', '#343d70', '#293160', '#212850'], haut: '#b9c2f4', bas: '#6d6a94', amb: 1.5, soleil: '#c9cffa', force: 0.9, loin: '#4a5080', brume: '#b9bce0' },
  { t: 0.45, ciel: ['#4d5f96', '#3f5088', '#344379', '#2a376a', '#222d5b', '#1b244c', '#161d40'], haut: '#9fb2f2', bas: '#545f90', amb: 1.45, soleil: '#b9c8ff', force: 0.85, loin: '#34437a', brume: '#93a3d4' },
  { t: 0.8, ciel: ['#f0b48c', '#c98a92', '#94709c', '#665f98', '#47508a', '#343f76', '#283263'], haut: '#c6c2f0', bas: '#8d7896', amb: 1.5, soleil: '#f3c9c0', force: 1.0, loin: '#5d5c8e', brume: '#d8bcd0' },
  { t: 1, ciel: ['#fff3c4', '#ffe09a', '#ffc685', '#fbab84', '#e99494', '#bd8ba8', '#978bb4'], haut: '#fff0d8', bas: '#e8bd94', amb: 1.95, soleil: '#ffdca0', force: 2.2, loin: '#a98098', brume: '#fff3dc' },
];
const CLES = ['haut', 'bas', 'soleil', 'loin', 'brume'];
const toucher = (c, a, b, t) => c.set(a).lerp(toucher.c.set(b), t);
toucher.c = new THREE.Color();

export const EQUIPES = {
  rouge: { kanji: '紅', c: '#c93a2a', fonce: '#9c2a1e', clair: '#f3d7cf' },
  blanc: { kanji: '白', c: '#f8f3e6', fonce: '#d8cdb4', clair: '#ffffff' },
};

export function creerMontagne(toile) {
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const FOCALE = 2379; // (une longue focale : la même que le poste du live « Visa »)
  const camera = new THREE.PerspectiveCamera((2 * Math.atan(960 / FOCALE) * 180) / PI, 1080 / 1920, 1, 160);

  const style = creerStyle({}), mats = matieresStyle(THREE, style);
  mats.vent.ventForce.value = 0.8;
  const maillageDe = (corpsM, traitM, profondeur = null) => ({ geometrie }, ombre = true, trait = true) => {
    lisser(geometrie);
    const g = new THREE.Group(), corps = new THREE.Mesh(geometrie, corpsM);
    corps.castShadow = ombre;
    if (profondeur) { corps.receiveShadow = true; corps.customDepthMaterial = profondeur; }
    g.add(corps);
    if (trait && traitM) g.add(new THREE.Mesh(geometrie, traitM));
    return g;
  };
  const atelier = ateliers(THREE, style.repeindre, style.matieres);
  const ctx = { THREE, atelier, P: style.palette, peinture: style.peinture, maillage: maillageDe(mats.corpsPerso, mats.traitPerso) };
  const maillage = maillageDe(mats.corps, mats.trait, mats.profondeur);
  const decor = new THREE.Group();
  scene.add(decor);
  const poser = (a, ombre = true, trait = true, ou = decor) => { const m = maillage(a.fin(0, false), ombre, trait); ou.add(m); return m; };

  const ambiance = new THREE.HemisphereLight('#e2ecff', '#ecdcb8', 1.8), soleil = new THREE.DirectionalLight('#fff1d8', 2);
  soleil.castShadow = true;
  soleil.shadow.mapSize.setScalar(2048);
  Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
  soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.035; soleil.shadow.radius = 3;
  scene.add(ambiance, soleil, soleil.target);

  // ================ Le ciel : des bandes à plat, aux bords à peine ondulés, les étoiles, la lune et le soleil
  const bandes = Array.from({ length: 7 }, () => new THREE.Color());
  const ciel = new THREE.Mesh(new THREE.PlaneGeometry(170, 130), new THREE.ShaderMaterial({
    uniforms: { c: { value: bandes }, base: { value: -8 } }, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec3 p; uniform vec3 c[7]; uniform float base;
      void main(){ float h = p.y - base + 0.35 * sin(p.x * 0.21) + 0.22 * sin(p.x * 0.47 + 1.3); vec3 q = c[0]; float b = 0.0;
        for (int i = 1; i < 7; i++) { b += 3.1 + float(i) * 0.75; q = mix(q, c[i], smoothstep(b - 0.03, b + 0.03, h)); }
        gl_FragColor = vec4(q, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  ciel.position.z = -46; ciel.renderOrder = -10;
  scene.add(ciel);
  const plat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, ...o });
  const etoiles = (() => {
    const r = alea(41), pos = [], taille = [];
    for (let i = 0; i < 420; i++) { pos.push((r() - 0.5) * 90, -2 + r() * 50, -45); taille.push(r() < 0.12 ? 7 : r() < 0.4 ? 4.4 : 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('taille', new THREE.Float32BufferAttribute(taille, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { force: { value: 0 }, t: { value: 0 }, k: { value: 1 } },
      vertexShader: 'attribute float taille; uniform float t, k; varying float v; void main(){ v = 0.72 + 0.28 * sin(t * (1.0 + fract(position.x) * 2.0) + position.y * 9.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = taille * k; }',
      fragmentShader: 'uniform float force; varying float v; void main(){ vec2 q = abs(gl_PointCoord - 0.5); if (q.x + q.y > 0.5) discard; gl_FragColor = vec4(1.0, 0.96, 0.84, force * v); }' });
    const p = new THREE.Points(g, m);
    p.renderOrder = -9; p.frustumCulled = false;
    scene.add(p);
    return m.uniforms;
  })();
  const astre = new THREE.Mesh(new THREE.CircleGeometry(4.4, 80), plat('#fff6da'));
  astre.renderOrder = -8;
  const lune = new THREE.Mesh((() => { const s = new THREE.Shape(), n = 40, R = 1.2, d = 0.52, q = 1.02, a = Math.acos((R * R + d * d - q * q) / (2 * R * d)), b = Math.acos((q * q + d * d - R * R) / (2 * q * d)); for (let i = 0; i <= n; i++) { const t = a + ((2 * PI - 2 * a) * i) / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * R, Math.sin(t) * R); } for (let i = 0; i <= n; i++) { const t = -(PI - b) + ((2 * PI - 2 * b) * -i) / n; s.lineTo(d + Math.cos(t) * q, Math.sin(t) * q); } const g = new THREE.ShapeGeometry(s); g.rotateZ(0.5); return g; })(), plat('#fbf0cf'));
  lune.renderOrder = -8;
  scene.add(astre, lune);

  // ---- Au loin, des sommets qui dépassent des nuages, et les bancs de brume aux bouts ronds (すやり霞) des paravents
  const matLoin = plat('#8a6a86', { depthWrite: true, transparent: false }), matBrume = [1, 0.92, 0.84].map(() => new THREE.MeshBasicMaterial({ color: '#f7e2cc', side: THREE.DoubleSide }));
  const ENCRE = plat('#35251a', { transparent: true, opacity: 0.5 });
  for (const [x, y, l, h] of [[-19, -9.4, 20, 7.5], [-8, -10.5, 15, 5.6], [17, -9.8, 22, 8.2], [27, -11, 14, 6]]) {
    const s = new THREE.Shape(), n = 9, r = alea(Math.round(x * 7 + 300));
    s.moveTo(-l / 2, 0);
    for (let i = 1; i < n; i++) { const f = i / n; s.lineTo(-l / 2 + l * f, h * (1 - Math.abs(f * 2 - 1) ** 1.25) * (0.86 + r() * 0.2)); }
    s.lineTo(l / 2, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), matLoin);
    m.position.set(x, y, -38);
    scene.add(m);
  }
  const brumes = [];
  /** Un banc de brume : des barres aux bouts ronds, décalées, d'un seul tenant, et leur filet d'encre. */
  function brume(x, y, z, k, n, graine, teinte = 0) {
    const r = alea(graine), g = new THREE.Group(), barres = [];
    for (let i = 0; i < n; i++) barres.push([(r() - 0.5) * 3.4, i * 0.72, 4.6 + r() * 4.4 - i * 0.5]);
    for (const [cx, cy, l] of barres) {
      const forme = (e) => { const s = new THREE.Shape(), a = 0.42 + e, b = l / 2; s.moveTo(-b, -a); s.lineTo(b, -a); s.absarc(b, 0, a, -PI / 2, PI / 2, false); s.lineTo(-b, a); s.absarc(-b, 0, a, PI / 2, PI * 1.5, false); return new THREE.ShapeGeometry(s, 10); };
      const fond = new THREE.Mesh(forme(0.035), ENCRE), m = new THREE.Mesh(forme(0), matBrume[teinte]);
      fond.position.set(cx, cy, -0.02); m.position.set(cx, cy, 0);
      fond.renderOrder = 1; m.renderOrder = 2;
      g.add(fond, m);
    }
    g.position.set(x, y, z); g.scale.setScalar(k);
    g.userData = { x, v: (0.05 + r() * 0.08) * (r() < 0.5 ? -1 : 1), p: r() * 7 };
    scene.add(g); brumes.push(g);
    return g;
  }

  // ================ La montagne
  const bruit = (() => { const r = alea(9), t = Array.from({ length: 512 }, () => r()); return (x) => { const i = Math.floor(x), f = x - i, a = t[((i % 512) + 512) % 512], b = t[(((i + 1) % 512) + 512) % 512]; return melange(a, b, f * f * (3 - 2 * f)); }; })();
  const ravine = (phi, y) => { const v = bruit(phi * 9 + y * 0.16 + 40) * 0.6 + bruit(phi * 23 - y * 0.1 + 90) * 0.4; return v * v; }; // 0 : une arête, 1 : le fond d'une ravine
  const FORET = ['#4f7039', '#56773f', '#5d7f45'], LANDE = ['#84804a', '#8a884f', '#938d56'], ROUGE = ['#9d5039', '#a4563f', '#aa5c44'], CENDRE = ['#874739', '#8d4b3c', '#944f3f'], NEIGE = ['#f7f3ea', '#eef0f2', '#fbf8f0'];
  {
    const L = 170, R = 96, bas = -7, tri = [], couleurs = [], r = alea(5), dessus = HAUT;
    const gigue = (i, j, n) => { const h = Math.sin(i * 127.1 + j * 311.7 + n * 74.7) * 43758.5453; return h - Math.floor(h) - 0.5; }; // (des facettes irrégulières : une pente, pas un mur de briques)
    const pt = (i, j) => { const phi = -1.95 + (3.9 * (i + gigue(i, j, 1) * 0.85)) / L, y = j === R ? dessus : bas + ((dessus - bas) * (j + gigue(i, j, 2) * 0.9)) / R, d = -0.26 * ravine(phi, y) * (1 - lisse(HAUT - 1.2, HAUT - 0.1, y)), q = rayon(y) + d; return [Math.sin(phi) * q, y, Math.cos(phi) * q, phi]; };
    const teinte = (phi, y, v) => {
      const n = bruit(phi * 14 + 7) * 1.6 + bruit(phi * 37 + y) * 0.7, ton = (l) => l[Math.min(l.length - 1, Math.floor(borner(bruit(phi * 19 + y * 0.35 + 11) * 1.15 + (r() - 0.5) * 0.35, 0, 0.999) * l.length))];
      if (y > HAUT - 4.6 + ravine(phi, y) * -1.5 + n * 1.35) return ton(NEIGE);
      if (y < -0.4 + n * 0.8) return ton(FORET);
      if (y < 1.1 + n * 1.1) return ton(LANDE);
      return v > 0.4 ? ton(CENDRE) : v < 0.07 ? '#b2664c' : ton(ROUGE);
    };
    for (let j = 0; j < R; j++) for (let i = 0; i < L; i++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), m = (a[3] + c[3]) / 2, y = (a[1] + c[1]) / 2, v = ravine(m, y);
      tri.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      const t = teinte(m, y, v); couleurs.push(t, t);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
    const a = atelier().piece(g, '#a7583f', { couleurs, nuance: 0.03 });
    // le sommet : un replat de cendre, et le bord du cratère derrière
    a.cylindre(2.05, 2.12, 0.5, 40, '#93604c', { y: HAUT - 0.25, trait: false });
    for (let i = 0; i < 13; i++) { const phi = PI * 0.62 + (PI * 0.76 * i) / 12, k = 0.34 + r() * 0.34; a.boule(k, i % 3 ? '#8c5a48' : '#f4f0e6', { x: Math.sin(phi) * 1.75, y: HAUT + k * 0.2, z: Math.cos(phi) * 1.75, sy: 0.85 }, 1); }
    poser(a, true, true);
  }

  // ================ Le sentier : une corniche de terre claire, son muret de pierres, sa corde blanche
  {
    const a = atelier(), terre = [], cTerre = [], mur = [], cMur = [], r = alea(77), PIERRES = ['#b7ab94', '#a89c86', '#c6bba4', '#9c907b'];
    const quad = (l, A, B, C2, D) => l.push(...A, ...B, ...C2, ...A, ...C2, ...D);
    const coupe = (alt, sens) => {
      const p = surSentier(alt), phi = Math.atan2(p.x, p.z), R = rayon(p.y), e = 0.74;
      const P = (q, y) => [Math.sin(phi) * q, y, Math.cos(phi) * q];
      return { dedans: P(R - 0.34, p.y), dehors: P(R + e, p.y), pied: P(rayon(p.y - 0.62) + 0.05, p.y - 0.62) };
    };
    for (let k = 0; k < TOURNANTS.length - 1; k++) {
      const n = Math.max(6, Math.round((longDe(TOURNANTS[k + 1]) - longDe(TOURNANTS[k])) / 0.26)), s = Math.sign(COTES[k + 1] - COTES[k]);
      // (le sentier d'un lacet dépasse un peu de chaque côté : les tournants se rejoignent)
      let avant = null;
      for (let i = 0; i <= n; i++) {
        const q = coupe(melange(TOURNANTS[k] + (k ? 0.01 : 0), TOURNANTS[k + 1] - 0.01, i / n), s);
        if (avant) {
          const [g, d] = s > 0 ? [avant, q] : [q, avant];
          quad(terre, g.dehors, d.dehors, d.dedans, g.dedans);
          const c = ['#dcc79c', '#d3bc8e', '#e2cfa6'][Math.floor(r() * 3)]; cTerre.push(c, c);
          // deux rangs de pierres
          const m = (A, B) => A.map((v, j) => (v + B[j]) / 2), gm = m(g.dehors, g.pied), dm = m(d.dehors, d.pied);
          quad(mur, gm, dm, d.dehors, g.dehors); quad(mur, g.pied, d.pied, dm, gm);
          for (let j = 0; j < 2; j++) { const x = PIERRES[Math.floor(r() * 4)]; cMur.push(x, x); }
        }
        avant = q;
      }
    }
    const geo = (l) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); return g; };
    a.piece(geo(terre), '#dcc79c', { couleurs: cTerre, nuance: 0.02, trait: false }).piece(geo(mur), '#b7ab94', { couleurs: cMur, nuance: 0.04 });
    // la corde : des piquets de bois au bord, une corde claire entre eux (pas au départ, la place est large)
    let avant = null, kAvant = 0;
    for (let l = 2.2; l < LONG[NB - 1] - 0.4; l += 0.92) {
      const p = surSentier(altDe(l), 0.31);
      a.cylindre(0.022, 0.026, 0.3, 5, '#7a5638', { x: p.x, y: p.y + 0.14, z: p.z });
      const h = [p.x, p.y + 0.25, p.z];
      if (avant && kAvant === p.k) a.baton(avant, h, 0.012, '#f3ead8', 4, { trait: false });
      avant = h; kAvant = p.k;
    }
    poser(a, false);
  }

  // ================ La 5e station : la terrasse de bois d'où tout le monde part
  {
    const a = atelier(), R = rayon(0);
    a.piece(new THREE.CylinderGeometry(5.6, 5.5, 0.26, 44, 1, false, -PI / 2, PI), '#b98a58', { y: -0.15, z: R - 2.2, sz: 0.94, teinte: (x) => (Math.floor(x / 0.42) % 2 ? '#b98a58' : '#a97a4b') });
    for (let i = 0; i <= 16; i++) { const t = -PI / 2 + (PI * i) / 16, x = Math.sin(t) * 5.45, z = R - 2.2 + Math.cos(t) * 5.12; a.cylindre(0.05, 0.05, 0.42, 6, '#8a5f3a', { x, y: 0.12, z }).cylindre(0.07, 0.09, 2.6, 7, '#7d5638', { x, y: -1.55, z: z - 0.1 }); if (i) { const s = -PI / 2 + (PI * (i - 1)) / 16; a.baton([Math.sin(s) * 5.45, 0.28, R - 2.2 + Math.cos(s) * 5.12], [x, 0.28, z], 0.024, '#f3ead8', 5, { trait: false }); } }
    poser(a);
  }
  // ---- Un torii : à l'entrée du sentier, et au sommet
  function torii(x, y, z, k, ry = 0) {
    const a = atelier(), V = '#c8402c', N = '#3d3029';
    for (const s of [-1, 1]) a.cylindre(0.085, 0.1, 2.1, 12, V, { x: s * 0.78, y: 1.05, rz: s * 0.035 }).cylindre(0.13, 0.15, 0.2, 12, N, { x: s * 0.82, y: 0.1 });
    a.boite(1.86, 0.11, 0.1, V, { y: 1.6 }).boite(0.11, 0.3, 0.09, V, { y: 1.82 })
      .piece(new THREE.BoxGeometry(2.42, 0.13, 0.17, 14, 1, 1), V, { y: 2.03, deformer: (px, py, pz) => [px, py + 0.1 * (px / 1.2) ** 2, pz] })
      .piece(new THREE.BoxGeometry(2.62, 0.09, 0.23, 14, 1, 1), N, { y: 2.14, deformer: (px, py, pz) => [px, py + 0.11 * (px / 1.3) ** 2, pz] });
    const m = poser(a);
    m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(k);
    return m;
  }
  { const p = surSentier(DEPART + 3); torii(p.x - 0.15, 0, p.z - 0.1, 0.78, 0.95); }
  torii(-0.72, HAUT, 0.55, 0.92, 0.12);

  // ---- Un refuge (山小屋) : bas, de bois sombre, des pierres sur le toit pour le vent, deux lanternes, son enseigne
  const ENSEIGNES = [];
  function ecriteau(l, h, peindre, k = 300) {
    const t = document.createElement('canvas');
    t.width = Math.round(l * k); t.height = Math.round(h * k);
    const tex = new THREE.CanvasTexture(t);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const refaire = () => { const g = t.getContext('2d'); g.clearRect(0, 0, t.width, t.height); g.textAlign = 'center'; g.textBaseline = 'middle'; peindre(g, t.width, t.height); tex.needsUpdate = true; };
    refaire(); ENSEIGNES.push(refaire);
    return new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshLambertMaterial({ map: tex }));
  }
  function refuge(alt, cote, nom, metres, graine) {
    const y = yDe(alt), w = largeur(y) + 1.02, R = rayon(y) + 0.5, x = cote * w, z = Math.sqrt(Math.max(1, R * R - x * x)), a = atelier(), r = alea(graine), g = new THREE.Group();
    a.boite(2.0, 1.5, 1.5, '#a89c86', { y: -0.75, z: -0.3, teinte: (px, py) => ['#b7ab94', '#a89c86', '#c6bba4', '#9c907b'][Math.abs(Math.floor(px * 5) + Math.floor(py * 5) * 3) % 4] })
      .boite(1.62, 0.78, 1.0, '#6d4a31', { y: 0.39, z: -0.35, teinte: (px) => (Math.floor(px / 0.16) % 2 ? '#6d4a31' : '#614129') })
      .boite(0.44, 0.6, 0.04, '#f3e6bf', { x: -0.36, y: 0.32, z: 0.16, sorte: 'lumiere' }).boite(0.48, 0.17, 0.05, '#33456e', { x: -0.36, y: 0.6, z: 0.19 })
      .boite(0.42, 0.3, 0.04, '#f3e6bf', { x: 0.36, y: 0.44, z: 0.16, sorte: 'lumiere' }).boite(0.03, 0.3, 0.05, '#4a3325', { x: 0.36, y: 0.44, z: 0.17 })
      .pignon(1.98, 0.34, 1.5, '#5d5149', { y: 0.78, z: -0.35 });
    for (let i = 0; i < 9; i++) a.boule(0.075 + r() * 0.04, '#b7ab94', { x: -0.8 + (i / 8) * 1.6, y: 0.88 + r() * 0.06, z: 0.14 + r() * 0.1, sy: 0.7 }, 1);
    for (const s of [-0.74, 0.74]) a.ovale(0.085, '#d8452e', { x: s, y: 0.56, z: 0.27, sy: 1.2, sorte: 'lumiere' }, 12);
    const m = maillage(a.fin(0, false));
    g.add(m);
    g.position.set(x, y, z); g.rotation.y = cote * 0.16;
    if (nom) {
      const p = ecriteau(1.5, metres ? 0.62 : 0.42, (c, l, h) => {
        c.fillStyle = '#f3ead8'; c.fillRect(0, 0, l, h); c.strokeStyle = '#5b3b25'; c.lineWidth = h * 0.05; c.strokeRect(h * 0.03, h * 0.03, l - h * 0.06, h - h * 0.06);
        c.fillStyle = '#a8321f'; c.font = `${h * (metres ? 0.46 : 0.66)}px "Zen Antique", serif`; c.fillText(nom, l / 2, h * (metres ? 0.3 : 0.53));
        if (metres) { c.fillStyle = '#35251a'; c.font = `700 ${h * 0.36}px "Noto Sans", sans-serif`; c.fillText(metres, l / 2, h * 0.73); }
      });
      p.position.set(0, 1.52, 0.1);
      g.add(p);
    }
    decor.add(g);
  }
  refuge(2500, 1, '六合目', '', 3);
  refuge(2700, -1, '七合目', '2,700 m', 8);
  refuge(2900, 1, '', '', 15);
  refuge(3100, -1, '八合目', '3,100 m', 21);
  refuge(3370, 1, '本八合目', '3,370 m', 27);
  { // au sommet : la borne, l'altitude
    const b = atelier().boite(0.2, 1.25, 0.2, '#cdbf9f', { y: 0.62 }).boite(0.62, 0.24, 0.5, '#a89c86', { y: 0.1 }), g = new THREE.Group();
    g.add(maillage(b.fin(0, false)));
    const p = ecriteau(1.5, 0.5, (c, l, h) => { c.fillStyle = '#f3ead8'; c.fillRect(0, 0, l, h); c.strokeStyle = '#5b3b25'; c.lineWidth = h * 0.06; c.strokeRect(h * 0.03, h * 0.03, l - h * 0.06, h - h * 0.06); c.fillStyle = '#a8321f'; c.font = `700 ${h * 0.6}px "Noto Sans", sans-serif`; c.fillText('3,776 m', l / 2, h * 0.54); });
    p.position.set(0, 1.35, 0.13); g.add(p);
    g.position.set(1.45, HAUT, 0.3); g.rotation.y = -0.1; g.scale.setScalar(0.86);
    decor.add(g);
  }
  document.fonts?.load('100px "Zen Antique"', '本六七八合目').then(() => ENSEIGNES.forEach((f) => f())).catch(() => {});

  // ---- Des sapins à la limite des arbres, des rochers plus haut
  {
    const a = atelier(), r = alea(123), PIN = ['#3f6136', '#4a7040', '#37562f'];
    for (let i = 0; i < 120; i++) {
      const phi = (r() - 0.5) * 2.3, y = -3.4 + r() * 4.1, q = rayon(y) - 0.15, x = Math.sin(phi) * q, z = Math.cos(phi) * q;
      if (Math.abs(x) < 6.1 && y > -2.1) continue; // (sous et sur la terrasse)
      const k = 0.5 + r() * 0.5, c = PIN[Math.floor(r() * 3)];
      a.cylindre(0.05 * k, 0.07 * k, 0.5 * k, 5, '#5b3b25', { x, y: y + 0.15 * k, z });
      for (let j = 0; j < 3; j++) a.cone((0.52 - j * 0.13) * k, 0.62 * k, 8, c, { x, y: y + (0.62 + j * 0.36) * k, z });
    }
    for (let i = 0; i < 70; i++) {
      const phi = (r() - 0.5) * 2.2, y = 1.2 + r() * 11.5, q = rayon(y) - 0.04, x = Math.sin(phi) * q, z = Math.cos(phi) * q, k = 0.1 + r() * 0.17;
      // (jamais sur le sentier)
      if (TOURNANTS.some((_, n) => { if (n === TOURNANTS.length - 1) return false; const A = COTES[n], B = COTES[n + 1], f = (x - A) / (B - A); if (f < -0.05 || f > 1.05) return false; const ys = melange(yDe(TOURNANTS[n]), yDe(TOURNANTS[n + 1]), f); return y > ys - 0.8 && y < ys + 0.5; })) continue;
      a.boule(k, ['#8c4a3c', '#a1604c', '#7a463b'][Math.floor(r() * 3)], { x, y, z, sy: 0.75, ry: r() * 3 }, 1);
    }
    poser(a);
  }
  // ---- La mer de nuages, devant et autour
  brume(-7.5, -3.9, rayon(-3) + 1.2, 1.15, 3, 11, 0); brume(6.8, -4.4, rayon(-3) + 1.6, 1.2, 3, 23, 1); brume(0, -5.6, rayon(-4) + 2.4, 1.7, 3, 31, 0);
  brume(-10.5, -3.2, 2, 1.5, 3, 47, 1); brume(11, -3.4, 1, 1.6, 3, 53, 0); brume(-13.5, 3.4, -9, 1.1, 2, 61, 2); brume(13.5, 5.2, -10, 1.0, 2, 67, 2);
  for (const [x, y, k, n, gr] of [[-17, -9.5, 3.2, 3, 71], [16, -10, 3.4, 3, 73], [0, -10.5, 3.6, 3, 79], [-30, -8, 3, 3, 83], [31, -8.6, 3, 3, 89]]) brume(x, y, -34, k, n, gr, 1);

  // ================ Les grimpeurs
  const VITESSE = 1.28; // (tout ce qui bouge va un peu plus vite que la vraie vie, comme dans le live « Visa »)
  const TAILLE = 0.8;
  const CHAPEAUX = [{ sorte: 'sugegasa', c: '#e6c87a', c2: '#c9a65a' }, { sorte: 'sugegasa', c: '#ecd394', c2: '#cfae66' }, { sorte: 'bandeau', c: '#f3ead8' }, { sorte: 'bob', c: '#c9b48a' }, { sorte: 'sugegasa', c: '#dcbb6c', c2: '#bd9a52' }];
  const TENGU = { coiffure: 'tengu', cheveux: '#f0ece2', masque: 'tengu', chapeau: null, manches: 'kimono', bas: { sorte: 'hakama', c: '#c8372d', c2: '#9c2a22' }, chaussures: '#3a3236', semelle: '#3a3236' };
  let baton = null, ailes = null;
  /** Un grimpeur : son visage vient de son pseudo (comme au live « Visa »), sa veste de son équipe ; le bâton, le sac, le chapeau de paille. */
  function creerGrimpeur(v) {
    if (v.bete === 'bunbuku') return { perso: creerMarchand(ctx), haut: 1.28 };
    if (BETES.includes(v.bete)) { const perso = creerCompagnon(ctx, v.bete); perso.objet.scale.setScalar(1.18); return { perso, bete: true, haut: 0.92 }; }
    const A = allureDe(v.cle), E = EQUIPES[v.equipe] || EQUIPES.rouge, n = [...v.cle].reduce((s, c) => s + c.codePointAt(0), 0);
    const T = { ...A, taille: 0.98 + (A.taille - 0.96) * 0.6, haut: E.c, col: E.fonce, manches: 'longues', chapeau: CHAPEAUX[n % CHAPEAUX.length], echarpe: null, appareil: false,
      bas: { sorte: 'pantalon', c: v.equipe === 'blanc' ? '#4a5a86' : '#3f4a5c' }, chaussures: '#7a5230', semelle: '#3a2c24', sac: { sorte: 'dos', c: ['#4f7d5c', '#d9a441', '#3f6f96', '#8a5f3a'][n % 4], c2: '#5a3a2a' } };
    if (v.ailes) Object.assign(T, TENGU, { haut: E.c, col: v.equipe === 'blanc' ? '#c8372d' : '#f8f3e8', obi: '#e8b941', sac: null });
    const perso = creerPersonnage(ctx, T), corps = new THREE.Group();
    baton ||= atelier().cylindre(0.02, 0.022, 1.12, 6, '#d9bb84', { y: 0.56 }).boule(0.03, '#c8402c', { y: 1.13 }, 1).fin(0, false);
    const b = ctx.maillage(baton);
    b.position.set(-0.3, 0, 0.16);
    corps.add(b);
    if (v.ailes) {
      ailes ||= (() => { const a = atelier(); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = 0.35 + i * 0.34; a.piece(new THREE.ConeGeometry(0.06, 0.56 - i * 0.05, 5), '#2a2630', { x: s * (0.1 + Math.sin(t) * 0.3), y: 0.78 + Math.cos(t) * 0.26, z: -0.22, rz: -s * t, sz: 0.4 }); } return a.fin(0, false); })();
      corps.add(ctx.maillage(ailes));
    }
    corps.scale.setScalar(T.taille);
    perso.objet.add(corps);
    return { perso, baton: b, haut: 1.46 * T.taille + (v.ailes ? 0.04 : 0) };
  }
  const gens = new Map(); // cle → { v, perso, objet, alt (son score), l (où il est sur le sentier), n (sa place sur la terrasse), … }
  const jeter = (o) => { o.removeFromParent(); o.traverse((m) => { const g = m.geometry; if (g && g !== baton?.geometrie && g !== ailes?.geometrie) g.dispose(); }); };
  const DEPART_P = surSentier(DEPART + 1), ZT = rayon(0);
  /** La n-ième place de la terrasse : trois rangs, du sentier vers la droite. */
  const placeDe = (n) => { const r = n % 3, c = Math.floor(n / 3), x = borner(-2.4 + c * 0.68 + r * 0.22, -4.6, 4.6); return [x, ZT + 1.05 + r * 0.62 - Math.abs(x) * 0.09]; };
  const PLATEAU = [[0.35, 1.42], [-0.2, 1.5], [0.9, 1.22], [-0.72, 1.38], [0.1, 0.98], [0.62, 0.8], [-0.36, 1.02], [1.2, 0.86], [-1.15, 1.1], [0.36, 0.46], [-0.1, 0.5], [0.86, 0.4]];
  let foule = [];
  /** Qui se tient où : on garde l'ordre des altitudes, avec la place de chacun ; à égalité, les suivants se serrent derrière. */
  function ranger() {
    const l = [...gens.values()].sort((a, b) => b.alt - a.alt || a.decale - b.decale);
    let avant = 1e9, n = 0, s = 0, k = 0;
    for (const g of l) {
      g.auSommet = g.alt >= SOMMET ? s++ : -1;
      if (g.auSommet >= 0) { g.lc = LONG[NB - 1]; continue; }
      if (g.alt <= DEPART + 1) { g.n = n++; g.lc = 0; continue; }
      g.lc = Math.max(0.15, Math.min(longDe(g.alt), avant - 0.31));
      g.voie = k++ % 2 ? 0.17 : -0.13;
      avant = g.lc;
    }
    foule = l;
  }
  function ajouter(v, alt) {
    const { perso, baton: b, bete, haut } = creerGrimpeur(v), l = longDe(alt);
    const g = { v, perso, baton: b, bete, haut, objet: new THREE.Group(), alt, l, voie: 0, cap: 0, vitesse: 0, joie: 0, peur: 0, decale: Math.random() * 9, enPlace: alt <= DEPART + 1, auSommet: -1, x: 0, z: 0, n: 0, entre: 1 };
    g.objet.add(perso.objet);
    scene.add(g.objet);
    gens.set(v.cle, g);
    ranger();
    if (g.enPlace) { [g.x, g.z] = placeDe(g.n); g.x += 1.6; } else g.l = Math.max(0, g.lc - 0.8);
    return g;
  }
  function enlever(cle) { const g = gens.get(cle); if (!g) return; jeter(g.objet); gens.delete(cle); ranger(); }

  // ---- Des confettis, d'une seule pièce
  const NC = 240, confs = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.085, 0.055), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NC), morceaux = Array.from({ length: NC }, () => ({ t: 9 }));
  confs.frustumCulled = false; confs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), vp = new THREE.Vector3(), vs = new THREE.Vector3(), coul = new THREE.Color();
  for (let i = 0; i < NC; i++) { confs.setColorAt(i, coul.set('#fff')); confs.setMatrixAt(i, mat4.makeScale(0, 0, 0)); }
  scene.add(confs);
  let prochain = 0;
  function lancer(n, x, y, z, couleurs = ['#b23a26', '#e8b941', '#1d5652', '#f4efe6', '#f29ab0'], force = 1) {
    for (let k = 0; k < n; k++) {
      const i = prochain++ % NC, a = Math.random() * 2 * PI, f = (0.5 + Math.random() * 1.6) * force;
      Object.assign(morceaux[i], { x, y, z, vx: Math.cos(a) * f, vy: (2 + Math.random() * 2.4) * force, vz: Math.sin(a) * f * 0.5 + 0.5, t: 0, r: Math.random() * 8 - 4 });
      confs.setColorAt(i, coul.set(couleurs[k % couleurs.length]));
    }
    confs.instanceColor.needsUpdate = true;
  }
  // ---- Les lampes de ceux qui marchent la nuit : un point clair au front, et sa petite tache au sol
  const NL = 64, lampes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.055, 14), plat('#fff3c0'), NL), taches = new THREE.InstancedMesh(new THREE.CircleGeometry(0.34, 20), plat('#ffe08a'), NL);
  for (const m of [lampes, taches]) { m.frustumCulled = false; m.count = 0; m.renderOrder = 3; scene.add(m); }

  // ---- Le drapeau de l'équipe qui gagne, planté au sommet, et les fanions de ceux qui ont offert un sommet
  let etendard = null;
  const toileDrapeau = (l, h, peindre) => { const t = document.createElement('canvas'); t.width = l; t.height = h; peindre(t.getContext('2d'), l, h); const x = new THREE.CanvasTexture(t); x.colorSpace = THREE.SRGBColorSpace; return x; };
  const toilesDrapeau = {}; // (une par équipe, gardée : sinon la carte graphique en recevait une nouvelle à chaque sommet)
  function drapeau(equipe) {
    if (etendard) { etendard.g.removeFromParent(); etendard.m.geometry.dispose(); etendard = null; }
    if (!equipe) return;
    const E = EQUIPES[equipe], g = new THREE.Group(), geo = new THREE.PlaneGeometry(1.5, 0.96, 18, 1);
    const tex = toilesDrapeau[equipe] ||= toileDrapeau(600, 384, (c, l, h) => { c.fillStyle = equipe === 'rouge' ? '#b8321f' : '#fbf6ea'; c.fillRect(0, 0, l, h); c.fillStyle = equipe === 'rouge' ? '#fbf6ea' : '#b8321f'; c.font = '290px "Zen Antique", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(E.kanji, l / 2, h * 0.53); });
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
    m.position.set(0.78, 2.15, 0);
    g.add(maillage(atelier().cylindre(0.035, 0.045, 2.75, 8, '#cdb27a', { y: 1.37 }).boule(0.07, '#e8b941', { y: 2.78 }, 1).fin(0, false)), m);
    g.position.set(0.12, HAUT - 2.8, 0.1);
    scene.add(g);
    etendard = { g, m, base: geo.attributes.position.array.slice(), t: 0 };
  }
  const fanionsG = new THREE.Group(); scene.add(fanionsG);
  let lesFanions = [];
  function fanions(liste) {
    fanionsG.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); fanionsG.clear();
    lesFanions = liste.slice(0, 5).map((v, i) => {
      const x = [-1.62, -1.2, 0.95, 1.36, -0.4][i], z = [0.72, -0.15, -0.35, -0.2, -0.9][i], a = atelier().cylindre(0.02, 0.025, 1.5, 6, '#cdb27a', { y: 0.75 }).piece(new THREE.BoxGeometry(0.34, 0.86, 0.02, 1, 6, 1), '#e8b941', { x: 0.18, y: 1.02, teinte: (px, py) => (py > 1.31 || py < 0.73 ? '#b8321f' : '#e8b941') });
      const m = maillage(a.fin(0, false)); m.position.set(x, HAUT, z); fanionsG.add(m);
      return { v, x, z };
    });
  }

  // ================ Bunbuku, le guide, sur son petit nuage : toujours à la même place à l'écran
  const guide = new THREE.Group(), bunbuku = creerMarchand(ctx), CAP = -0.42;
  scene.add(guide);
  {
    const a = atelier();
    for (const [x, y, z, r] of [[0, -0.1, 0, 0.42], [-0.42, -0.12, 0.04, 0.3], [0.44, -0.12, 0.02, 0.32], [-0.2, -0.16, 0.26, 0.28], [0.24, -0.17, 0.24, 0.27], [-0.7, -0.17, 0, 0.17], [0.74, -0.18, 0, 0.16]]) a.ovale(r, '#fdf8ee', { x, y, z, sy: 0.62 }, 14);
    guide.add(bunbuku.objet, ctx.maillage(a.fin(0, false), false));
    guide.traverse((m) => { m.castShadow = false; });
  }
  const corpsB = bunbuku.objet.children[0], [, , brasLivre, brasSake, teteB] = corpsB.children;
  const gueule = new THREE.Group();
  {
    const trou = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: '#4a1f1c' })), langue = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: '#d9776a' }));
    trou.scale.set(1.15, 1, 0.5); langue.position.set(0, -0.02, 0.012); langue.scale.set(1.1, 0.7, 0.5);
    gueule.add(trou, langue); gueule.position.set(0, -0.006, 0.252); gueule.visible = false;
    teteB.add(gueule);
  }
  let parle = 0, voix = null, ouverture = 0, geste = null, fete = 0, feteDe = null, temps = 0;
  const doux = (f, a = 0.2) => Math.min(1, f / a) * Math.min(1, (1 - f) / a);
  const GESTES = {
    salut: [1.7, (f, t) => { const k = doux(f); brasLivre.rotation.x = -0.25 - 2.3 * k; brasLivre.rotation.z = -0.35 - (0.25 + Math.sin(t * 13) * 0.3) * k; }],
    montre: [2.0, (f, t) => { const k = doux(f); brasLivre.rotation.x = -0.25 - 1.35 * k + Math.sin(t * 9) * 0.1 * k; brasLivre.rotation.z = -0.35 + 0.1 * k; corpsB.rotation.x += 0.12 * k; }],
    oui: [1.1, (f) => { teteB.rotation.x += Math.sin(f * PI * 5) * 0.22 * doux(f); }],
    non: [1.2, (f) => { teteB.rotation.y += Math.sin(f * PI * 6) * 0.42 * doux(f); }],
    rit: [1.5, (f, t) => { const k = doux(f); corpsB.position.y = Math.abs(Math.sin(t * 15)) * 0.045 * k; corpsB.rotation.x -= 0.14 * k; teteB.rotation.x -= 0.18 * k; }],
    pense: [1.8, (f) => { const k = doux(f); teteB.rotation.z = 0.24 * k; brasLivre.rotation.x = -0.25 - 1.9 * k; brasLivre.rotation.z = -0.35 + 0.75 * k; }],
    oh: [0.9, (f) => { corpsB.position.y = Math.sin(Math.min(1, f * 1.6) * PI) * 0.16; const k = doux(f); brasLivre.rotation.z = -0.35 - 0.9 * k; brasSake.rotation.z = 0.35 + 0.9 * k; }],
  };
  // (la place du guide : le point de l'écran, en 1080 × 1920, où est son nuage, et sa taille ; il y glisse)
  const LOIN = 11.5, GUIDE = { x: [890, 890, 0], y: [1180, 1180, 0], k: [1, 1, 0] };
  function animerGuide(dt, vrai) {
    bunbuku.animer(dt, temps, -0.3);
    corpsB.position.y = 0; teteB.rotation.z = 0;
    brasLivre.rotation.set(-0.25, 0, -0.35); brasSake.rotation.z = 0.35;
    parle = Math.max(0, parle - vrai);
    const force = parle > 0 ? (voix ? voix() : 0.35 + 0.35 * Math.sin(temps * 21) * Math.sin(temps * 7.3)) : 0;
    ouverture += (force - ouverture) * Math.min(1, dt * 26);
    gueule.visible = ouverture > 0.05;
    gueule.scale.set(0.75 + ouverture * 0.5, 0.15 + ouverture * 1.15, 1);
    teteB.rotation.x -= ouverture * 0.13;
    if (parle > 0 && !geste) { brasLivre.rotation.x -= 0.25 + ouverture * 0.55; brasLivre.rotation.z -= ouverture * 0.2; }
    if (geste) { geste.t += dt; const [d, f] = GESTES[geste.nom]; if (geste.t >= d) geste = geste.suite.length ? { nom: geste.suite.shift(), suite: geste.suite, t: 0 } : null; else f(geste.t / d, temps); }
    for (const r of [GUIDE.x, GUIDE.y, GUIDE.k]) for (let n = 0, h = dt / 2; n < 2; n++) { r[2] += ((r[1] - r[0]) * 38 - r[2] * 9.5) * h; r[0] += r[2] * h; }
    // (la caméra ne regarde pas au milieu de l'écran : son axe tombe sur la ligne cam.x[2], voir placer)
    const e = LOIN / FOCALE, dx = (GUIDE.x[0] - 540) * e, dy = (cam.x[2] - GUIDE.y[0] + Math.sin(temps * 1.5) * 7) * e;
    guide.position.set(dx, dy, -LOIN).applyQuaternion(camera.quaternion).add(camera.position);
    guide.quaternion.copy(camera.quaternion);
    guide.rotateZ(Math.sin(temps * 1.1) * 0.035 - GUIDE.x[2] * 0.00012);
    guide.scale.setScalar(GUIDE.k[0] * 0.95);
    bunbuku.objet.rotation.y = CAP; bunbuku.objet.position.y = 0.04 + ouverture * 0.03 + (fete > 0 ? Math.abs(Math.sin(temps * 6.5)) * 0.1 : 0);
  }

  // ================ La caméra : ce qu'elle vise (la hauteur, l'échelle en pixels par mètre, la ligne de l'écran où ça tombe, la pente)
  let L = 0, H = 0, pr = 1;
  const cam = { vise: [1, 90, 1150, 0.17], x: [1, 90, 1150, 0.17], v: [0, 0, 0, 0] };
  let plan = 'groupe', secousse = 0;
  /** Où est la cordée : entre le premier et le milieu du groupe, mais jamais à plus d'un mètre sous le premier (la question cache ce qui est au-dessus). */
  function hauteurDuGroupe() {
    const l = foule.some((g) => !g.bete) ? foule.filter((g) => !g.bete) : foule;
    if (!l.length) return 0.4;
    const ys = l.map((g) => g.yv ?? yDe(g.alt)).sort((a, b) => b - a);
    return Math.max(ys[0] - 0.8, melange(ys[0], ys[Math.floor(ys.length / 2)], 0.5));
  }
  function viser() {
    const y = hauteurDuGroupe();
    if (plan === 'groupe') return [y + 0.2, 98, 1220, 0.17];
    if (plan === 'montee') return [y + 0.2, 84, 1140, 0.17];
    if (plan === 'large') return [7.4, 60, 985, 0.15];
    if (plan === 'sommet') return [HAUT + 0.5, 128, 1120, 0.13];
    if (plan === 'depart') return [1.1, 96, 1080, 0.2];
    return [y, 90, 1150, 0.17];
  }
  function placer() {
    const [y, k, cy, p] = cam.x, D = FOCALE / k, yb = borner(y, 0, HAUT), z = rayon(yb) * melange(1, 0.5, lisse(HAUT - 1.5, HAUT, y)) + BORD;
    const sx = Math.sin(temps * 0.23) * 0.1, sy = Math.sin(temps * 0.31 + 1) * 0.05 + Math.sin(temps * 83) * secousse * 0.3;
    camera.position.set(sx, y + Math.sin(p) * D + sy, z + Math.cos(p) * D);
    camera.rotation.set(-p, 0, 0);
    if (L) camera.setViewOffset(L, H, 0, (-(cy - 960) * H) / 1920, L, H);
  }
  function bougerCamera(dt) {
    cam.vise = viser();
    for (let n = 0, h = dt / 2; n < 2; n++) for (let i = 0; i < 4; i++) { cam.v[i] += ((cam.vise[i] - cam.x[i]) * 9 - cam.v[i] * 5.6) * h; cam.x[i] += cam.v[i] * h; }
    placer();
  }

  // ================ L'heure qu'il est
  let heureV = 0, heureX = 0, nuitX = 0, leve = 0;
  function peindreHeure(t) {
    let i = 0;
    while (i < HEURES.length - 2 && t > HEURES[i + 1].t) i++;
    const A = HEURES[i], B = HEURES[i + 1], f = borner((t - A.t) / (B.t - A.t), 0, 1);
    bandes.forEach((c, n) => toucher(c, A.ciel[n], B.ciel[n], f));
    toucher(ambiance.color, A.haut, B.haut, f); toucher(ambiance.groundColor, A.bas, B.bas, f); ambiance.intensity = melange(A.amb, B.amb, f);
    toucher(soleil.color, A.soleil, B.soleil, f); soleil.intensity = melange(A.force, B.force, f);
    toucher(matLoin.color, A.loin, B.loin, f);
    matBrume.forEach((m, n) => { toucher(m.color, A.brume, B.brume, f); m.color.lerp(bandes[1], n * 0.16); });
    nuitX = Math.min(lisse(0.08, 0.24, t), 1 - lisse(0.82, 0.97, t));
    mats.lueur.value = nuitX; etoiles.force.value = Math.min(lisse(0.12, 0.3, t), 1 - lisse(0.7, 0.9, t));
    lune.material.opacity = Math.min(lisse(0.1, 0.25, t), 1 - lisse(0.75, 0.9, t)); 
    leve = lisse(0.86, 1, t); astre.visible = leve > 0;
    lampes.material.opacity = nuitX; taches.material.opacity = nuitX * 0.34;
  }

  // ================ À chaque image
  let avant = performance.now(), visible = true;
  function mesurer() {
    const l = toile.clientWidth, h = toile.clientHeight;
    pr = Math.min(devicePixelRatio || 1, 2);
    if (!l || (l === L && h === H)) return;
    L = l; H = h;
    rendu.setPixelRatio(pr); rendu.setSize(L, H, false);
    camera.aspect = L / H; camera.updateProjectionMatrix();
  }
  function bougerGens(dt) {
    let n = 0;
    for (const g of gens.values()) {
      let x, y, z, cap = 0, marche = 0;
      const haut = g.auSommet >= 0 && g.l >= LONG[NB - 1] - 0.05 && !g.enPlace;
      if (g.enPlace || haut) {
        // sur la terrasse du départ, ou sur le plateau du sommet
        const part = !haut && g.alt > DEPART + 1, [cx, cz] = haut ? PLATEAU[g.auSommet % PLATEAU.length] : part ? [DEPART_P.x, DEPART_P.z] : placeDe(g.n), dx = cx - g.x, dz = cz - g.z, d = Math.hypot(dx, dz);
        const v = d < 0.03 ? 0 : Math.min(part ? 5 : 3.4, 0.5 + d * 3);
        g.vitesse += (v - g.vitesse) * Math.min(1, dt * 8);
        if (d > 0.03) { const k = Math.min(1, (g.vitesse * dt) / d); g.x += dx * k; g.z += dz * k; cap = Math.atan2(dx, dz); marche = g.vitesse; }
        if (part && d < 0.25) { g.enPlace = false; g.l = 0; }
        x = g.x; z = g.z; y = haut ? HAUT : 0;
      } else {
        const d = g.lc - g.l, v = Math.abs(d) < 0.02 ? 0 : borner(Math.abs(d) * 1.5, 0.7, 6.5);
        g.vitesse += (v - g.vitesse) * Math.min(1, dt * 7);
        if (v) g.l += Math.sign(d) * Math.min(Math.abs(d), g.vitesse * dt);
        const p = surSentier(altDe(g.l), g.voie);
        ({ x, y, z } = p);
        // (le corps tourne avec le chemin ; arrêté, il regarde vers nous)
        if (v) { cap = Math.sign(d) * p.sens * 1.28; marche = g.vitesse; } else cap = p.sens * 0.3;
        g.x = x; g.z = z;
      }
      g.yv = y;
      let e = cap - g.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); g.cap += e * Math.min(1, dt * 9);
      g.joie = Math.max(0, g.joie - dt); g.peur = Math.max(0, g.peur - dt); g.entre = Math.max(0, g.entre - dt * 2.5);
      const saut = g.joie > 0 || (fete > 0 && (g.v.equipe === feteDe || !feteDe)) ? Math.abs(Math.sin((temps + g.decale) * 7.5)) * 0.2 : 0;
      g.objet.position.set(x + (g.peur > 0 ? Math.sin(temps * 46 + g.decale) * 0.02 : 0), y + saut, z);
      g.objet.rotation.y = g.cap;
      g.objet.scale.setScalar(TAILLE * (1 - g.entre ** 3));
      g.perso.animer(dt, marche, g.bete ? temps : temps + g.decale, false);
      if (g.baton) g.baton.rotation.x = marche ? Math.sin((temps + g.decale) * 9) * 0.28 : 0;
      if (nuitX > 0.02 && n < NL && !g.bete) {
        const h = y + saut + g.haut * TAILLE * 0.79, s = Math.sin(g.cap), c = Math.cos(g.cap);
        lampes.setMatrixAt(n, mat4.compose(vp.set(x + s * 0.3, h, z + c * 0.3), camera.quaternion, vs.setScalar(1)));
        taches.setMatrixAt(n, mat4.compose(vp.set(x + s * 0.5, y + 0.02, z + c * 0.25), quat.setFromEuler(eul.set(-PI / 2, 0, 0)), vs.set(1, 0.8, 1)));
        n++;
      }
    }
    for (const m of [lampes, taches]) { m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
  }
  function bougerConfettis(dt) {
    let oui = false;
    morceaux.forEach((c, i) => {
      if (c.t > 5) return;
      oui = true;
      c.t += dt; c.vy = Math.max(-1.3, c.vy - 4.4 * dt); c.vx *= 1 - dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      confs.setMatrixAt(i, c.t > 5 ? mat4.makeScale(0, 0, 0) : mat4.compose(vp.set(c.x, c.y, c.z), quat.setFromEuler(eul.set(c.t * c.r, c.t * 3, c.r)), vs.setScalar(1)));
    });
    if (oui) confs.instanceMatrix.needsUpdate = true;
  }
  function avancer(dt, vrai) {
    temps += dt;
    mats.vent.ventTemps.value = temps; etoiles.t.value = temps; etoiles.k.value = (pr * L) / 1080;
    heureX += (heureV - heureX) * Math.min(1, vrai * (heureV < heureX ? 6 : 0.8));
    peindreHeure(heureX);
    secousse = Math.max(0, secousse - dt * 0.4); fete = Math.max(0, fete - vrai);
    bougerCamera(vrai);
    camera.updateMatrixWorld();
    // (la lune et le soleil : toujours dans le cadre ; plus loin que tout, ils bougent à peine)
    const loin = (o, px, py) => { const d = 60, e = d / FOCALE; o.position.set((px - 540) * e, (cam.x[2] - py) * e, -d).applyQuaternion(camera.quaternion).add(camera.position); };
    loin(astre, 815 - leve * 60, 1500 - leve * 830); loin(lune, 170 + heureX * 120, 620 - heureX * 190);
    bougerGens(dt);
    animerGuide(dt, vrai);
    bougerConfettis(dt);
    for (const b of brumes) b.position.x = b.userData.x + Math.sin(temps * b.userData.v + b.userData.p) * 0.9 * b.scale.x;
    if (etendard) {
      const e = etendard, p = e.m.geometry.attributes.position;
      e.t = Math.min(1, e.t + dt / 1.1);
      const k = 1 - (1 - e.t) ** 3;
      e.g.position.y = HAUT - 2.8 * (1 - k) - 0.05 + Math.sin(e.t * PI) * 0.18;
      for (let i = 0; i < p.count; i++) { const x = e.base[i * 3]; p.setZ(i, Math.sin(x * 3.6 - temps * 6) * 0.11 * ((x + 0.75) / 1.5)); }
      p.needsUpdate = true;
    }
    if (fete > 0 && Math.random() < dt * 9) lancer(6, (Math.random() - 0.5) * 5, HAUT + 2.6 + Math.random(), 1.6);
    // la lumière suit la cordée : le soir elle vient de gauche, au matin du soleil, à droite
    const y = cam.x[0];
    soleil.target.position.set(0, y, rayon(borner(y, 0, HAUT)));
    soleil.position.set(melange(-7, 9, lisse(0.5, 1, heureX)), y + 9, soleil.target.position.z + 12);
    mats.ecran.value.set(L * pr, H * pr);
    mats.epaisseurs.perso.value = style.trait.perso * pr * (L / 1080) * 1.05;
    mats.epaisseurs.decor.value = style.trait.px * pr * (L / 1080) * 1.05;
    rendu.render(scene, camera);
  }
  function image(m) {
    requestAnimationFrame(image);
    const vrai = Math.min(0.05, (m - avant) / 1000);
    avant = m;
    if (visible && L) avancer(vrai * VITESSE, vrai);
  }
  mesurer();
  addEventListener('resize', mesurer);
  requestAnimationFrame(image);

  const v3 = new THREE.Vector3(), ecran = (x, y, z) => { v3.set(x, y, z).project(camera); return { x: ((v3.x + 1) / 2) * L, y: ((1 - v3.y) / 2) * H }; };
  // ---- Le portrait d'un grimpeur, pour qui n'a pas de photo : dessiné une fois, gardé en image
  const portraits = new Map();
  function portrait(v) {
    const id = `${v.cle}|${v.equipe}|${v.ailes ? 1 : 0}|${v.bete || ''}`;
    if (portraits.has(id)) return portraits.get(id);
    const C = 160, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(22, 1, 0.1, 20), cible = new THREE.WebGLRenderTarget(C, C, { samples: 4 }), { perso, bete, haut } = creerGrimpeur(v);
    s.background = new THREE.Color(v.equipe === 'blanc' ? '#e9dfc6' : v.equipe === 'rouge' ? '#e8b7a6' : '#d9ccab');
    const l = new THREE.DirectionalLight('#fff1d8', 2.1); l.position.set(-2, 3, 4);
    s.add(new THREE.HemisphereLight('#e2ecff', '#ecdcb8', 2), l, perso.objet);
    perso.animer(0.016, 0, 0, false); perso.objet.rotation.y = 0.28;
    const y = bete ? haut * 0.62 : haut * 0.76; c.position.set(0, y, bete ? 2.7 : 2.5); c.lookAt(0, y, 0);
    const a = mats.epaisseurs.perso.value, n = mats.lueur.value;
    mats.ecran.value.set(C, C); mats.epaisseurs.perso.value = 1.6; mats.lueur.value = 0;
    rendu.setRenderTarget(cible); rendu.render(s, c);
    const px = new Uint8Array(C * C * 4); rendu.readRenderTargetPixels(cible, 0, 0, C, C, px);
    rendu.setRenderTarget(null); mats.epaisseurs.perso.value = a; mats.lueur.value = n; cible.dispose(); jeter(perso.objet);
    const t = document.createElement('canvas'); t.width = t.height = C;
    const g = t.getContext('2d'), im = g.createImageData(C, C), sr = (x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const d = ((C - 1 - j) * C + i) * 4, e = (j * C + i) * 4; for (let q = 0; q < 3; q++) im.data[e + q] = sr(px[d + q] / 255); im.data[e + 3] = 255; }
    g.putImageData(im, 0, 0);
    const u = t.toDataURL('image/png');
    portraits.set(id, u);
    if (portraits.size > 300) portraits.delete(portraits.keys().next().value);
    return u;
  }

  return {
    mesurer, toile, portrait, rendu, scene, camera, avancer,
    montrer(oui) { visible = oui; },
    ajouter, enlever,
    present: (cle) => gens.has(cle),
    /** Son score, en mètres d'altitude : il marche jusque-là. */
    allerA(cle, alt) { const g = gens.get(cle); if (!g) return; g.alt = borner(alt, DEPART, SOMMET); ranger(); },
    /** Tout le monde revient au départ, d'un coup (derrière un nuage). */
    auDepart() { for (const g of gens.values()) { g.alt = DEPART; g.l = 0; g.enPlace = true; g.joie = g.peur = 0; } ranger(); for (const g of gens.values()) [g.x, g.z] = placeDe(g.n); },
    /** Sa veste ou sa tenue change (une autre équipe, les ailes du tengu). */
    rhabiller(v) {
      const g = gens.get(v.cle); if (!g) return;
      const { perso, baton: b, haut } = creerGrimpeur(v);
      jeter(g.perso.objet); g.objet.add(perso.objet); Object.assign(g, { v, perso, baton: b, haut, joie: 1.2 });
      lancer(14, g.x, (g.yv || 0) + 0.8, g.z + 0.3, ['#f4efe6', '#e8b941'], 0.8);
    },
    joie(cle, s = 1) { const g = gens.get(cle); if (g) { g.joie = s; } },
    peur(cle, s = 0.8) { const g = gens.get(cle); if (g) g.peur = s; },
    etincelles(cle) { const g = gens.get(cle); if (g) lancer(10, g.x, (g.yv || 0) + 1, g.z + 0.3, ['#e8b941', '#f4efe6'], 0.7); },
    saluer(cle) { gens.get(cle)?.perso.saluer?.(); },
    cadrer(p) { plan = p; }, sauterA(p) { plan = p; cam.x = viser(); cam.v = [0, 0, 0, 0]; },
    heure(t, vite = false) { heureV = t; if (vite) heureX = t; },
    secouer(f) { secousse = f; },
    confettis(n = 60) { const y = cam.x[0]; for (let i = 0; i < 4; i++) lancer(n / 4, (i - 1.5) * 1.6, y + 2.4, rayon(borner(y, 0, HAUT)) + 1.2); },
    fete(s, equipe = null) { fete = s; feteDe = equipe; },
    drapeau, fanions,
    parler(s) { parle = s; }, voix(f) { voix = f; },
    geste(...noms) { const l = noms.filter((n) => GESTES[n]); if (l.length) geste = { nom: l.shift(), suite: l, t: 0 }; },
    /** Bunbuku se place : le point de l'écran (unités de 1080 × 1920) où est son nuage, et sa taille. */
    guide(x, y, k = 1) { GUIDE.x[1] = x; GUIDE.y[1] = y; GUIDE.k[1] = k; },
    bouche() { const k = GUIDE.k[0] * 0.95 * (FOCALE / LOIN); return { x: ((GUIDE.x[0] - 0.16 * k) * L) / 1080, y: ((GUIDE.y[0] - 0.98 * k) * H) / 1920 }; },
    /** Où sont les têtes à l'écran, en pixels de la toile ; les premiers d'abord. */
    tetes: () => foule.filter((g) => gens.has(g.v.cle)).map((g, i) => ({ cle: g.v.cle, v: g.v, rang: i, bouge: g.vitesse > 0.4, ...ecran(g.x, (g.yv || 0) + g.haut * TAILLE + (g.joie > 0 ? 0.12 : 0), g.z) })),
    tetesFanions: () => lesFanions.map((f) => ({ cle: `fanion-${f.v.cle}`, v: f.v, ...ecran(f.x + 0.18, HAUT + 1.5, f.z) })),
    outils: { THREE, mats, style, ctx },
  };
}

/** Les faces arrondies des personnages s'éclairent d'après leur forme lissée (comme balade.js, lisser). */
const lissees = new WeakSet();
function lisser(geo) {
  if (lissees.has(geo)) return;
  lissees.add(geo);
  const n = geo.attributes.normal?.array, c = geo.attributes.contour?.array;
  if (!n || !c) return;
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(c[i], c[i + 1], c[i + 2]);
    if (l < 0.5) continue;
    if ((n[i] * c[i] + n[i + 1] * c[i + 1] + n[i + 2] * c[i + 2]) / l > 0.74) { n[i] = c[i] / l; n[i + 1] = c[i + 1] / l; n[i + 2] = c[i + 2] / l; }
  }
  geo.attributes.normal.needsUpdate = true;
}
