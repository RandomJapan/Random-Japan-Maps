// ================================================================
//  La scène en 3D du live « Your Japanese Village » (2026-12-16) : un hameau en terrasses, comme ceux de Gokayama (gokayama.js, le
//  lieu de la balade), vu de loin avec une longue focale, comme une maquette. En bas, la route, la porte et le bureau du chef du
//  village (Bunbuku) ; puis trois terrasses tenues par des murs de pierre, et le sanctuaire tout en haut. Chaque métier (metiers.js)
//  a son coin, qui sort de terre quand son premier titulaire arrive. Tout est dessiné avec l'atelier des modèles 3D de la carte, les
//  personnages et la matière de la balade : ce sont ses feuillages qui changent avec la saison, et sa neige qui tient sur les toits.
//
//  creerHameau(toile) → { file(liste), appeler(v), habiller(v), installer(v, surArrivee), poser(v), ouvrir(id), ouverts(liste), cadrer(plan, o),
//    saison(i), nuit(t), parler(s), voix(f), geste(nom), fete(s), joie(cle), danser(cle), tetes(), bouche(), lanternes(n), maisons(liste)… }
// ================================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';
import { ateliers } from '/modeles3d.js';
import { creerStyle, matieresStyle } from '/balade/styles.js';
import { creerPersonnage, creerCompagnon, creerMarchand, COMPAGNONS, COMPAGNONS_SECRETS } from '/balade/personnages.js';
import { allureDe } from '/visa/scene.js';
import { TENUES, habiller as parer } from '/visa/cadeaux.js';
import { METIERS } from './metiers.js';

const PI = Math.PI, borner = (x, a, b) => Math.min(b, Math.max(a, x)), melange = (a, b, t) => a + (b - a) * t;
const lisse = (a, b, x) => { const t = borner((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const alea = (graine) => { let h = graine; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9; h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };
export const BETES = [...COMPAGNONS, ...COMPAGNONS_SECRETS];

// ---- Le terrain : quatre terrasses (z vers nous, y en hauteur), trois escaliers. ESCALIERS : [x du milieu, z du bas, y du bas]
const MARCHE = 1.1, RANGS = [-3, -7, -11];
const ESCALIERS = [[0.35, -2, 0], [-0.55, -6, MARCHE], [0.3, -10, 2 * MARCHE]];
/** La hauteur du sol en (x, z). */
export function sol(x, z) {
  for (const [ex, ez, ey] of ESCALIERS) if (Math.abs(x - ex) < 0.95 && z <= ez && z >= ez - 1) return ey + (ez - z) * MARCHE;
  return z > RANGS[0] ? 0 : z > RANGS[1] ? MARCHE : z > RANGS[2] ? 2 * MARCHE : 3 * MARCHE;
}
// Le grand chemin : de la porte au sanctuaire ; on le prend jusqu'à sa terrasse, puis on va droit à son poste
const CHEMIN = [[0, 2.5], [0, 0.4], [0.35, -1.95], [0.35, -3.1], [-0.1, -4.6], [-0.55, -5.95], [-0.55, -7.1], [-0.2, -8.6], [0.3, -9.95], [0.3, -11.1], [0.3, -11.7]];
const PORTE = [0, 1.15], GUICHET = [-0.2, 2.75], PAS = -0.82, ENTREE = [-7.6, 2.95], BUREAU = [1.95, 0, 2.75];
const VITESSE = 1.28, TAILLE = 1.06;

// ---- L'heure : le jour, le soir, la nuit, l'aube ; la lumière, le fond (les collines, le ciel)
const HEURES = [
  { t: 0, haut: '#f2f0ff', bas: '#e8d8b4', amb: 1.75, soleil: '#fff0d4', force: 2.1, ciel: '#cfe3e6', ciel2: '#f3ead0', voile: '#ffffff', k: 0 },
  { t: 0.42, haut: '#ffe2c8', bas: '#d9a583', amb: 1.6, soleil: '#ffc48a', force: 1.9, ciel: '#f0a877', ciel2: '#f7d9a0', voile: '#e8a070', k: 0.22 },
  { t: 0.56, haut: '#a9b6ee', bas: '#5a6492', amb: 1.3, soleil: '#b9c8ff', force: 0.85, ciel: '#3a4880', ciel2: '#6a74a8', voile: '#34427a', k: 0.82 },
  { t: 0.86, haut: '#a9b6ee', bas: '#5a6492', amb: 1.3, soleil: '#b9c8ff', force: 0.85, ciel: '#34427a', ciel2: '#6a74a8', voile: '#303e74', k: 0.84 },
  { t: 1, haut: '#f2f0ff', bas: '#e8d8b4', amb: 1.75, soleil: '#fff0d4', force: 2.1, ciel: '#cfe3e6', ciel2: '#f3ead0', voile: '#ffffff', k: 0 },
];
// ---- Les saisons : [printemps, automne, hiver] pour la matière de la balade ; l'herbe des collines du fond, ce qui tombe
const SAISON = [
  { v: [0, 0, 1], colline: ['#e9eef4', '#d3dde9', '#b9c8da'], chute: 'neige' },
  { v: [1, 0, 0], colline: ['#a9c97a', '#93b98a', '#9fbfae'], chute: 'petales' },
  { v: [0, 0, 0], colline: ['#7fae58', '#76a77a', '#8fb5a6'], chute: 'lucioles' },
  { v: [0, 1, 0], colline: ['#cf9a4e', '#c07f52', '#b79a8c'], chute: 'feuilles' },
];

export function creerHameau(toile) {
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfe3e6');
  const FOCALE = 4800; // (une très longue focale : le village se lit comme une maquette)
  const camera = new THREE.PerspectiveCamera((2 * Math.atan(960 / FOCALE) * 180) / PI, 1080 / 1920, 8, 260);

  const style = creerStyle({}), mats = matieresStyle(THREE, style), P = style.palette;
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
  const ctx = { THREE, atelier, P, peinture: style.peinture, maillage: maillageDe(mats.corpsPerso, mats.traitPerso) };
  const maillage = maillageDe(mats.corps, mats.trait, mats.profondeur);
  const maillageSec = maillageDe(mats.corpsPerso, mats.traitPerso); // (sans neige : ce qui est balayé, abrité, ou en mouvement)
  const decor = new THREE.Group();
  scene.add(decor);
  const poser = (a, ombre = true, trait = true, ou = decor) => { const m = maillage(a.fin(0, false), ombre, trait); ou.add(m); return m; };
  const poserSec = (a, ombre = true, trait = true, ou = decor) => { const m = maillageSec(a.fin(0, false), ombre, trait); m.children[0].receiveShadow = true; ou.add(m); return m; };

  const ambiance = new THREE.HemisphereLight('#e2ecff', '#ecdcb8', 1.8), soleil = new THREE.DirectionalLight('#fff1d8', 2);
  soleil.castShadow = true;
  soleil.shadow.mapSize.setScalar(3072);
  Object.assign(soleil.shadow.camera, { left: -11, right: 11, top: 13, bottom: -11, near: 1, far: 70 });
  soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.04; soleil.shadow.radius = 2.5;
  scene.add(ambiance, soleil, soleil.target);
  soleil.target.position.set(0, 1, -5);

  const plat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
  const toiles = [];
  const toileDe = (l, h, peindre) => { const t = document.createElement('canvas'); t.width = l; t.height = h; const x = new THREE.CanvasTexture(t), refaire = () => { const c = t.getContext('2d'); c.clearRect(0, 0, l, h); peindre(c, l, h); x.needsUpdate = true; }; refaire(); toiles.push(refaire); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
  document.fonts?.ready.then(() => toiles.forEach((f) => f()));
  /** Un texte japonais peint sur une planche, debout ou couché : dessiné à part, il reste net. */
  const ecrit = (texte, l, h, { c = '#35251a', fond = null, k = 1, haut = false } = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshLambertMaterial({ map: toileDe(Math.round(l * 260), Math.round(h * 260), (x, L, H) => {
      if (fond) { x.fillStyle = fond; x.fillRect(0, 0, L, H); }
      x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle';
      const signes = [...texte], n = signes.length, t = haut ? Math.min(L * 0.82, (H / n) * 0.9) * k : Math.min(H * 0.8, (L / n) * 0.94) * k;
      x.font = `${t}px "Zen Antique", "Yu Mincho", serif`;
      signes.forEach((s, i) => (haut ? x.fillText(s, L / 2, (H * (i + 0.5)) / n + t * 0.04) : x.fillText(s, L / 2 + (i - (n - 1) / 2) * t * 1.04, H * 0.54)));
    }), transparent: !fond, side: THREE.DoubleSide }));
    return m;
  };

  // ================ Le fond : trois rangs de collines découpées, une montagne enneigée, le ciel d'un seul ton et sa bande claire
  const fond = new THREE.Group(); scene.add(fond);
  const collines = [];
  {
    const r = alea(77);
    const rang = (z, base, haut, n, graine, teinte) => {
      const s = new THREE.Shape(), q = alea(graine), L = 64;
      s.moveTo(-L / 2, -6);
      let pts = [];
      for (let i = 0; i <= n; i++) pts.push([-L / 2 + (L * i) / n, base + haut * (0.5 + 0.5 * Math.sin(i * 1.37 + graine)) * (0.7 + q() * 0.5)]);
      s.lineTo(...pts[0]);
      s.splineThru(pts.slice(1).map((p) => new THREE.Vector2(...p)));
      s.lineTo(L / 2, -6);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), plat('#8fb070'));
      m.position.z = z; m.userData.teinte = teinte;
      fond.add(m); collines.push(m);
    };
    rang(-21, 6.5, 3.6, 14, 3, 0); rang(-27, 9.5, 4.6, 11, 8, 1); rang(-35, 13.5, 6, 8, 5, 2);
    void r;
  }
  const bandeCiel = new THREE.Mesh(new THREE.PlaneGeometry(220, 26), plat('#f3ead0')); bandeCiel.position.set(0, 13, -60); fond.add(bandeCiel);

  // ================ Le sol : les terrasses, leurs murs de pierre, les escaliers, le chemin
  const PAPIER = '#f0d7a0'; // (le papier des fenêtres et des lanternes : allumé la nuit, il reste jaune)
  const TONS = [P.pierre, '#b8b0a0', P.pierreFonce, '#cfc7b6'];
  {
    const a = atelier(), X = 10.5;
    const herbe = (x, y, z) => (Math.sin(x * 0.9 + z * 0.5) + Math.sin(z * 1.3 - x * 0.35) > 0.9 ? '#9ac46c' : P.herbe);
    const dalle = (z0, z1, y) => { const g = new THREE.PlaneGeometry(2 * X, z0 - z1, 70, Math.ceil((z0 - z1) * 3.2)); g.rotateX(-PI / 2); a.piece(g, P.herbe, { y, z: (z0 + z1) / 2, sorte: 'herbe', teinte: herbe, nuance: 0.03, trait: false }); };
    dalle(30, RANGS[0], 0); dalle(RANGS[0], RANGS[1], MARCHE); dalle(RANGS[1], RANGS[2], 2 * MARCHE); dalle(RANGS[2], -15.5, 3 * MARCHE);
    poser(a, false, false);
    const m = atelier(), q = alea(23);
    RANGS.forEach((z, i) => {
      const [ex] = ESCALIERS[i];
      // (le mur, de part et d'autre de l'escalier, un peu plus haut que la terrasse qu'il tient : une margelle)
      for (const [x0, x1] of [[-X, ex - 0.95], [ex + 0.95, X]]) {
        m.boite(x1 - x0, MARCHE, 0.2, '#8f887a', { x: (x0 + x1) / 2, y: i * MARCHE + MARCHE / 2, z: z + 0.02 });
        for (let k = 0; k < 4; k++) for (let x = x0, l; x < x1 - 0.02; x += l) {
          l = Math.min(x1 - x, 0.3 + q() * 0.34); if (x1 - x - l < 0.16) l = x1 - x;
          m.boite(l - 0.025, MARCHE / 4 - 0.015, 0.2 + q() * 0.07, TONS[Math.floor(q() * 4)], { x: x + l / 2, y: i * MARCHE + (k + 0.5) * (MARCHE / 4) + 0.02, z: z + 0.12, rz: (q() - 0.5) * 0.06, nuance: 0.05 });
        }
      }
      for (let k = 0; k < 6; k++) m.boite(1.9, MARCHE / 6 + 0.02, (6 - k) / 6 + 0.04, k % 2 ? P.pierre : '#c5beae', { x: ex, y: i * MARCHE + (MARCHE / 6) * (k + 0.5) - 0.01, z: z + 1 - (6 + k) / 12 - 0.0, nuance: 0.05 });
    });
    poser(m);
    // le chemin : des dalles claires, balayées (sans neige) ; la route devant la porte
    const c = atelier(), r = alea(19);
    const pave = (x, z, l) => c.piece(new THREE.CylinderGeometry(l, l * 1.02, 0.05, 7), r() < 0.5 ? '#d9cfb8' : '#cbbfa4', { x, y: sol(x, z) + 0.012, z, ry: r() * 6, sz: 0.72 + r() * 0.2, nuance: 0.05 });
    for (let i = 0; i < CHEMIN.length - 1; i++) {
      const [x0, z0] = CHEMIN[i], [x1, z1] = CHEMIN[i + 1], n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.36);
      for (let k = 0; k < n; k++) {
        const x = melange(x0, x1, k / n), z = melange(z0, z1, k / n);
        if (ESCALIERS.some(([ex, ez]) => z < ez + 0.15 && z > ez - 1.12 && Math.abs(x - ex) < 1)) continue;
        for (const d of [-0.36, 0.02, 0.4]) pave(x + d + (r() - 0.5) * 0.1, z + (r() - 0.5) * 0.12, 0.17 + r() * 0.05);
      }
    }
    poserSec(c, false, true);
    const g = new THREE.PlaneGeometry(2 * X, 1.5, 40, 4), ro = atelier();
    g.rotateX(-PI / 2);
    ro.piece(g, '#d8c8a2', { y: 0.012, z: 2.95, trait: false, nuance: 0.03, deformer: (x, y, z) => [x, y, z + (Math.abs(z) > 0.7 ? Math.sin(x * 2.1) * 0.08 : 0)], teinte: (x, y, z) => (Math.sin(x * 2.6 + z * 5) > 0.55 ? '#cdbb92' : '#d8c8a2') });
    for (const z of [2.62, 3.32]) ro.piece(new THREE.PlaneGeometry(2 * X, 0.07, 30, 1).rotateX(-PI / 2), '#c2ae84', { y: 0.02, z, trait: false });
    poserSec(ro, false, false);
    // devant la route : un ruisseau entre ses pierres, des touffes de fleurs, puis des rangs de thé (tout en bas de l'image)
    const av = atelier(), q2 = alea(47);
    av.piece(new THREE.PlaneGeometry(2 * X, 1.5, 60, 2).rotateX(-PI / 2), '#7fc0c8', { y: 0.015, z: 6.4, trait: false, nuance: 0.02, deformer: (x, y, z) => [x, y, z + Math.sin(x * 0.7) * 0.35], teinte: (x, y, z) => (Math.sin(x * 1.1 + z * 6) > 0.8 ? '#b5dde0' : '#7fc0c8') });
    for (let x = -X; x < X; x += 0.34 + q2() * 0.3) for (const s of [-1, 1]) av.rocher(x, 0.02, 6.4 + Math.sin(x * 0.7) * 0.35 + s * (0.78 + q2() * 0.1), 0.15 + q2() * 0.14, TONS[Math.floor(q2() * 4)], { sy: 0.6 });
    for (let i = 0; i < 34; i++) { const x = (q2() - 0.5) * 2 * X, z = 6.4 + Math.sin(x * 0.7) * 0.35 + (q2() < 0.6 ? -1.25 : 1.25) + (q2() - 0.5) * 0.3, c = ['#7a6fc0', '#f4efe6', '#9a8fd6'][i % 3]; for (let k = 0; k < 4; k++) av.cone(0.028, 0.42 + q2() * 0.14, 3, '#5f9e48', { x: x + (k - 1.5) * 0.07, y: 0.2, z, rz: (1.5 - k) * 0.2, sorte: 'riz', graine: q2(), trait: false }); for (const d of [-0.09, 0.08]) av.ovale(0.062, c, { x: x + d, y: 0.5 + q2() * 0.1, z: z + 0.02, sy: 0.8, sorte: 'riz', graine: q2() }, 6); }
    for (let k = 0; k < 9; k++) { const z = 9.6 + k * 1.75; av.piece(new THREE.CylinderGeometry(0.62, 0.62, 2 * X, 14, 90, true).rotateZ(PI / 2), k % 2 ? '#5a9a48' : '#4f8c42', { y: 0.06, z, nuance: 0.06, deformer: (x, y, zz) => { const b = 1 + 0.07 * Math.sin(x * 3.1 + k) + 0.05 * Math.sin(x * 7.3 + zz * 4); return [x, y * 0.95 * b, zz * b]; } }); }
    poser(av, false, true);
  }

  // ================ Les maisons, les arbres : ce qui est là depuis toujours
  const TAN = Math.sqrt(3);
  /** Une maison au grand toit de chaume (gasshō-zukuri), le pignon vers nous ; W × L, murH : le haut des murs. */
  function gassho(a, { x = 0, y = 0, z = 0, W = 3, L = 2.8, murH = 1.15, rangs = 2, graine = 1 }) {
    const r = alea(graine * 91 + 7), w2 = W / 2, l2 = L / 2, ov = 0.34, S = 2 * (w2 + ov), yR = murH - 0.12 + (w2 + ov) * TAN;
    const b = (l, h, p, c, o) => a.boite(l, h, p, c, { ...o, x: x + (o.x || 0), y: y + (o.y || 0), z: z + (o.z || 0) });
    b(W + 0.14, 0.2, L + 0.14, P.pierre, { y: 0.08 });
    b(W - 0.06, murH - 0.1, L - 0.06, P.boisNoir, { y: 0.1 + (murH - 0.1) / 2 });
    for (const sx of [-1, 1]) for (let k = 0; k <= 2; k++) b(0.1, murH - 0.1, 0.1, '#3e2f25', { x: sx * (w2 - 0.02), y: 0.1 + (murH - 0.1) / 2, z: -l2 + 0.03 + (k * (L - 0.06)) / 2 });
    // la façade : la porte au milieu, ses shōji de part et d'autre
    b(0.72, 0.9, 0.05, '#3e2f25', { y: 0.6, z: l2 }); b(0.6, 0.78, 0.05, PAPIER, { y: 0.6, z: l2 + 0.02, sorte: 'lumiere', nuance: 0.02 });
    b(0.03, 0.78, 0.03, P.shojiCadre, { y: 0.6, z: l2 + 0.045, trait: false }); b(0.6, 0.03, 0.03, P.shojiCadre, { y: 0.7, z: l2 + 0.045, trait: false });
    for (const sx of [-1, 1]) { b(0.62, 0.5, 0.05, '#3e2f25', { x: sx * (w2 - 0.5), y: 0.72, z: l2 }); b(0.54, 0.42, 0.05, PAPIER, { x: sx * (w2 - 0.5), y: 0.72, z: l2 + 0.015, sorte: 'lumiere', nuance: 0.02 }); for (const d of [-0.09, 0.09]) b(0.025, 0.42, 0.02, P.shojiCadre, { x: sx * (w2 - 0.5) + d, y: 0.72, z: l2 + 0.045, trait: false }); }
    b(W + 0.2, 0.06, 0.3, P.boisGris, { y: murH - 0.04, z: l2 + 0.12, rx: 0.16 });
    // le pignon de planches grises et ses fenêtres de papier
    const t = new THREE.Shape(); t.moveTo(-w2 + 0.02, 0); t.lineTo(w2 - 0.02, 0); t.lineTo(0, (w2 - 0.02) * TAN); t.closePath();
    a.piece(new THREE.ExtrudeGeometry(t, { depth: L - 0.1, bevelEnabled: false }), P.boisGris, { x, y: y + murH - 0.06, z: z - l2 + 0.05, teinte: (px, py) => (Math.floor(py / 0.2 + 100) % 2 ? P.boisGris : '#8b8074') });
    for (let k = 0; k < rangs; k++) {
      const yy = murH + 0.38 + k * 0.72, demi = w2 - yy / TAN + murH / TAN, n = k === 0 ? 2 : 1;
      for (let i = 0; i < n; i++) { const fx = n === 1 ? 0 : (i - 0.5) * 0.74; b(0.44, 0.42, 0.04, '#3e2f25', { x: fx, y: yy, z: l2 - 0.04 }); b(0.36, 0.34, 0.04, PAPIER, { x: fx, y: yy, z: l2 - 0.022, sorte: 'lumiere', nuance: 0.02 }); b(0.025, 0.34, 0.02, P.shojiCadre, { x: fx, y: yy, z: l2 + 0.004, trait: false }); }
      b(demi * 1.5, 0.035, 0.16, '#8a7f72', { y: yy + 0.3, z: l2 + 0.02, rx: 0.3 });
    }
    // les deux pans de chaume, épais, refaits par morceaux ; le faîte, ses perches croisées
    const rapiece = [r() * 6, r() * 6];
    for (const sx of [-1, 1]) {
      a.piece(new THREE.BoxGeometry(S, 0.24, L + 0.62, 10, 1, 8), P.chaume, {
        x: x + (sx * (w2 + ov)) / 2 + sx * 0.06, y: y + yR - (S / 2) * 0.866 + 0.1, z, rz: (-sx * PI) / 3, sorte: 'chaume', nuance: 0.07,
        deformer: (px, py, pz) => [px, py + (py > 0 ? 0.02 * Math.sin(px * 5 + pz * 4 + graine) : 0), pz * (1 + 0.02 * Math.sin(px * 6))],
        teinte: (px, py, pz) => (Math.sin(py * 1.6 + rapiece[0]) * Math.cos((pz - z) * 1.5 + rapiece[1]) > 0.45 ? P.chaumeClair : Math.sin(py * 2.6 + pz) > 0.7 ? P.chaumeFonce : P.chaume),
      });
    }
    a.boite(0.36, 0.2, L + 0.66, P.chaumeFonce, { x, y: y + yR + 0.13, z, sorte: 'chaume' });
    for (let k = 0; k < 5; k++) { const pz = z - l2 - 0.1 + (k * (L + 0.2)) / 4; for (const sx of [-1, 1]) a.baton([x - sx * 0.1, y + yR + 0.36, pz], [x + sx * 0.3, y + yR - 0.06, pz], 0.022, '#6a5238', 5); }
    return { yR: y + yR };
  }
  /** Un petit grenier blanc (kura) au toit de tuiles. */
  function grenier(a, x, y, z, k = 1) {
    a.boite(1.5 * k, 0.3, 1.3 * k, P.pierre, { x, y: y + 0.12, z }).boite(1.36 * k, 1.35 * k, 1.16 * k, '#f2ecdc', { x, y: y + 0.27 + 0.67 * k, z });
    a.boite(1.38 * k, 0.4 * k, 1.18 * k, '#6a5a4c', { x, y: y + 0.4 + 0.1 * k, z });
    a.boite(0.4 * k, 0.6 * k, 0.05, '#3e2f25', { x, y: y + 0.62 * k + 0.2, z: z + 0.6 * k }).boite(0.28 * k, 0.24 * k, 0.05, PAPIER, { x: x, y: y + 1.32 * k + 0.2, z: z + 0.59 * k, sorte: 'lumiere' });
    a.pignon(1.8 * k, 0.62 * k, 1.72 * k, P.toit, { x, y: y + 0.27 + 1.35 * k, z, teinte: (px) => (Math.floor(px / 0.12 + 200) % 2 ? P.toit : P.toitClair) });
    a.boite(1.84 * k, 0.09, 0.14, P.toitBord, { x, y: y + 0.27 + 1.97 * k, z });
  }
  const faites = {};
  {
    const a = atelier();
    faites.grande = gassho(a, { x: -4.2, y: 2 * MARCHE, z: -8.95, W: 3.3, L: 3.0, murH: 1.2, rangs: 3, graine: 3 });
    gassho(a, { x: 7.7, y: 2 * MARCHE, z: -9.6, W: 2.4, L: 2.2, murH: 1.0, rangs: 2, graine: 5 });
    grenier(a, -7.5, MARCHE, -5.6); grenier(a, -7.2, 2 * MARCHE, -8.6, 0.9);
    poser(a);
    // ---- le sanctuaire : sa terrasse de pierre, son toit retroussé, la corde sacrée, le tronc à offrandes ; le torii
    const s = atelier(), y = 3 * MARCHE, z = -13.2, x = 0.3;
    s.boite(2.6, 0.26, 2.1, P.pierre, { x, y: y + 0.12, z }).boite(2.1, 0.2, 1.6, '#a88a68', { x, y: y + 0.34, z });
    s.boite(1.7, 1.15, 1.15, '#a98a64', { x, y: y + 1.0, z: z - 0.1 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.cylindre(0.065, 0.065, 1.24, 8, P.vermillon, { x: x + sx * 0.9, y: y + 1.04, z: z + sz * 0.68 });
    s.boite(1.96, 0.12, 0.12, P.vermillon, { x, y: y + 1.5, z: z + 0.68 });
    s.boite(0.66, 0.72, 0.05, '#4a3a2c', { x, y: y + 0.84, z: z + 0.49 }).boite(0.56, 0.62, 0.04, PAPIER, { x, y: y + 0.84, z: z + 0.51, sorte: 'lumiere' });
    for (const d of [-0.14, 0, 0.14]) s.boite(0.022, 0.62, 0.02, P.shojiCadre, { x: x + d, y: y + 0.84, z: z + 0.54, trait: false });
    s.boite(0.5, 0.24, 0.26, '#8a6a48', { x, y: y + 0.55, z: z + 0.82 });
    for (let k = 0; k < 2; k++) s.boite(0.9, 0.12, 0.2, P.pierre, { x, y: y + 0.06 + k * 0.12, z: z + 1.28 - k * 0.16 });
    s.toitJapon(3.0, 2.5, 0.95, 0.42, { x, y: y + 1.64, z, creux: 1.5, releve: 0.13, epaisseur: 0.07, rangs: 18, tuile: '#5f8a7c', tuile2: '#6c978a', bord: '#4a3a30', avant: '#c8a24a' });
    s.boite(1.5, 0.13, 0.16, '#4a5a54', { x, y: y + 2.62, z });
    for (const d of [-0.7, 0.7]) for (const q of [-1, 1]) s.baton([x + d, y + 2.5, z - q * 0.04], [x + d, y + 3.06, z + q * 0.3], 0.03, '#c8a24a', 5);
    s.shimenawa([[x - 0.84, y + 1.42, z + 0.76], [x - 0.42, y + 1.32, z + 0.78], [x, y + 1.28, z + 0.79], [x + 0.42, y + 1.32, z + 0.78], [x + 0.84, y + 1.42, z + 0.76]], 0.045, [[x - 0.5, y + 1.26, z + 0.8], [x, y + 1.2, z + 0.82], [x + 0.5, y + 1.26, z + 0.8]]);
    const tx = 0.3, tz = -11.25, H = 2.0, e = 0.86;
    for (const sx of [-1, 1]) s.cylindre(0.085, 0.105, H, 12, P.vermillon, { x: tx + sx * e, y: y + H / 2, z: tz, rz: sx * 0.03 }).cylindre(0.13, 0.14, 0.18, 12, '#4a3a36', { x: tx + sx * (e + 0.03), y: y + 0.09, z: tz });
    s.boite(2.3, 0.12, 0.13, P.vermillon, { x: tx, y: y + H - 0.32, z: tz }).boite(0.14, 0.22, 0.1, P.vermillon, { x: tx, y: y + H - 0.16, z: tz });
    s.piece(new THREE.BoxGeometry(2.75, 0.15, 0.2, 12, 1, 1), P.vermillon, { x: tx, y: y + H + 0.02, z: tz, deformer: (px, py, pz) => [px, py + 0.055 * (px / 1.37) ** 2 * 2, pz] });
    s.piece(new THREE.BoxGeometry(2.95, 0.07, 0.26, 12, 1, 1), '#3a2c28', { x: tx, y: y + H + 0.13, z: tz, deformer: (px, py, pz) => [px, py + 0.055 * (px / 1.37) ** 2 * 2, pz] });
    for (const [lx, lz] of [[-1.35, -11.55], [1.95, -11.55]]) s.lanterne(lx, lz, 3.6, y);
    poser(s);
    // ---- la porte du village : deux poteaux, une poutre, un petit toit de chaume, son nom ; la haie de bambou
    const p = atelier(), [px, pz] = PORTE;
    for (const sx of [-1, 1]) p.cylindre(0.12, 0.14, 2.35, 10, '#6a4a34', { x: px + sx * 1.18, y: 1.17, z: pz }).boite(0.34, 0.2, 0.34, P.pierre, { x: px + sx * 1.18, y: 0.08, z: pz }).baton([px + sx * 1.18, 0.15, pz - 0.55], [px + sx * 1.18, 1.5, pz - 0.05], 0.055, '#6a4a34', 6);
    p.boite(3.0, 0.2, 0.2, '#6a4a34', { x: px, y: 2.28, z: pz }).boite(2.5, 0.12, 0.12, '#5b4030', { x: px, y: 1.82, z: pz });
    p.pignon(3.3, 0.55, 1.05, P.chaume, { x: px, y: 2.36, z: pz, sorte: 'chaume', teinte: (a1, b1) => (Math.sin(a1 * 5 + b1 * 3) > 0.6 ? P.chaumeClair : P.chaume) });
    p.boite(3.34, 0.12, 0.2, P.chaumeFonce, { x: px, y: 2.9, z: pz, sorte: 'chaume' });
    p.boite(1.22, 0.4, 0.07, '#c9a77c', { x: px, y: 2.02, z: pz + 0.14 });
    const haie = (x0, x1) => { const n = Math.round((x1 - x0) / 0.15); for (let i = 0; i <= n; i++) p.cylindre(0.034, 0.034, 0.74 + 0.05 * Math.sin(i * 2.3), 5, i % 3 ? '#a8b56a' : '#8f9f58', { x: melange(x0, x1, i / n), y: 0.37, z: pz, sorte: undefined }); for (const yy of [0.24, 0.58]) p.boite(x1 - x0 + 0.1, 0.035, 0.05, '#6a5238', { x: (x0 + x1) / 2, y: yy, z: pz + 0.04, trait: false }); };
    haie(-10, px - 1.42); haie(px + 1.42, 10);
    poser(p);
    const nom = ecrit('みんな村', 1.1, 0.32, { c: '#35251a' }); nom.position.set(px, 2.02, pz + 0.185); decor.add(nom);
  }
  // ---- Les arbres : les cèdres derrière, des cerisiers, des érables ; ils changent avec la saison (matieresStyle)
  {
    const a = atelier(), r = alea(5);
    for (let i = 0; i < 46; i++) {
      const rang = i % 3, x = -10.5 + ((i * 7.3) % 21) + (r() - 0.5) * 0.8, z = -15.0 - rang * 1.6 - r() * 0.7;
      if (Math.abs(x - 0.3) < 1.7 && rang === 0) continue;
      a.sugi(x, z, 3.4 + r() * 1.6, { y: 3 * MARCHE + rang * 0.9, loin: rang > 0, vert: P.cedre, vertFonce: P.cedreFonce });
    }
    for (const [x, z, h] of [[-9.3, -10.6, 3.6], [9.4, -11.2, 3.8], [-9.6, -6.2, 3.2], [9.6, -7.6, 3.3], [8.8, -13.6, 3.8], [-8.8, -13.2, 4]]) a.sugi(x, z, h, { y: sol(x, z), vert: P.cedre, vertFonce: P.cedreFonce });
    poser(a);
    const b = atelier(), V = [P.feuillage, '#86b85e'], ROSE = ['#f2c4d0', '#f7dbe2'], ROUGE = ['#c8452f', '#d9653a'];
    for (const [x, z, h, sorte, c] of [[-2.6, -12.3, 2.5, 'houppierCerisier', ROSE], [3.3, -12.0, 2.6, 'houppierCerisier', ROSE], [6.9, -2.2, 2.3, 'houppierErable', ROUGE], [-7.2, -1.6, 2.5, 'houppierCerisier', ROSE], [7.9, -6.2, 2.2, 'houppier', V], [-8.6, -4.0, 2.3, 'houppierErable', ROUGE], [-6.6, -11.9, 2.2, 'houppierErable', ROUGE], [8.6, 0.2, 2.5, 'houppierCerisier', ROSE], [-8.9, 0.6, 2.4, 'houppier', V]]) {
      b.arbreTouffu(x, z, h, sorte === 'houppierErable' ? [P.feuillage, '#86b85e'] : V, { y: sol(x, z), sorte, caduc: true });
      void c;
    }
    for (const [x, z, s] of [[-3.2, -1.95, 0.3], [2.6, -2.35, 0.26], [6.1, 0.55, 0.3], [-6.7, -3.6, 0.28], [4.4, -3.6, 0.24], [-2.3, -6.4, 0.26], [4.9, -6.5, 0.28], [-6.5, -10.5, 0.3], [4.3, -11.5, 0.3], [-3.9, -11.6, 0.28], [-6.2, 0.35, 0.3], [2.9, 0.65, 0.22]]) b.buisson(x, sol(x, z) + s * 0.5, z, s, P.feuillage, { touffu: true });
    poser(b);
  }

  // ================ L'eau : l'étang, sa source qui tombe de la terrasse, la roue ; les rizières
  const eaux = [], MAT_EAU = new THREE.MeshLambertMaterial({ color: '#7fc0c8' }), MAT_BAIN = new THREE.MeshLambertMaterial({ color: '#8fd2c4' }), MAT_RIDE = plat('#e6f4f2', { transparent: true, opacity: 0.75 });
  const nappe = (f, x, y, z, mat = MAT_EAU, ou = scene) => { const s = new THREE.Shape(), n = 46; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 * PI, q = f(t); s[i ? 'lineTo' : 'moveTo'](Math.sin(t) * q, -Math.cos(t) * q); } const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; ou.add(m); return m; };
  /** Des rides rondes qui s'élargissent sur l'eau. */
  const ride = (x, y, z, r, ph, ou = scene) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 30), MAT_RIDE); m.rotation.x = -PI / 2; m.position.set(x, y + 0.012, z); m.userData = { r, ph }; ou.add(m); eaux.push(m); };
  const rive = (t) => 1.28 + 0.16 * Math.sin(t * 2 + 0.6) + 0.09 * Math.sin(t * 3 + 2);
  const roue = new THREE.Group();
  {
    const x = 5.35, z = -0.75, a = atelier(), r = alea(31);
    nappe(rive, x, 0.03, z);
    for (let i = 0; i < 24; i++) { const t = (i / 24) * 2 * PI, q = rive(t) + 0.05; a.rocher(x + Math.sin(t) * q, 0.04, z + Math.cos(t) * q, 0.13 + r() * 0.08, i % 3 ? P.pierre : P.pierreFonce, { sy: 0.7 }); }
    for (const [dx, dz] of [[0.5, 0.35], [-0.35, -0.55], [0.75, -0.2]]) a.cylindre(0.15, 0.15, 0.012, 10, '#6fa65a', { x: x + dx, y: 0.05, z: z + dz, trait: false, sorte: undefined });
    // la source : une gouttière de bois sort du mur, l'eau tombe sur la roue
    a.boite(0.26, 0.1, 1.3, '#6a5238', { x: 6.3, y: MARCHE + 0.36, z: -2.72 }).boite(0.18, 0.06, 1.3, '#8fcad0', { x: 6.3, y: MARCHE + 0.4, z: -2.7, trait: false }).boite(0.1, MARCHE + 0.3, 0.1, '#5b4030', { x: 6.12, y: 0.66, z: -2.3 }).boite(0.1, MARCHE + 0.3, 0.1, '#5b4030', { x: 6.48, y: 0.66, z: -2.3 });
    poser(a);
    const b = atelier(), R = 0.72;
    for (const s of [-0.16, 0.16]) b.piece(new THREE.TorusGeometry(R, 0.035, 5, 22), '#6a4a34', { z: s });
    for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI; b.boite(0.2, 0.03, 0.34, '#8a6a48', { x: Math.cos(t) * R, y: Math.sin(t) * R, rz: t }); if (i % 2) b.baton([0, 0, 0], [Math.cos(t) * R, Math.sin(t) * R, 0], 0.026, '#6a4a34', 5); }
    b.cylindre(0.07, 0.07, 0.5, 8, '#4a3a2c', { rx: PI / 2 });
    roue.add(maillageSec(b.fin(0, false)));
    roue.position.set(6.3, 0.72, -1.82); roue.rotation.y = PI / 2; decor.add(roue);
    for (const [dx, dz, q, ph] of [[-0.1, 0.2, 0.55, 0], [0.55, -0.4, 0.45, 0.5], [0.85, -0.75, 0.4, 0.2]]) ride(x + dx, 0.03, z + dz, q, ph);
  }
  const chuteEau = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.0, 0.05), new THREE.MeshLambertMaterial({ color: '#cfe9ea' })); chuteEau.position.set(6.3, 1.02, -1.98); decor.add(chuteEau);
  // Les rizières, sur la deuxième terrasse : deux carrés d'eau, leurs talus ; le riz (il jaunit, on le moissonne, la neige le couvre)
  const CHAMPS = [[5.15, -4.5, 2.5, 1.5], [5.15, -6.05, 2.5, 1.15]], MAT_RIZIERE = new THREE.MeshLambertMaterial({ color: '#9cc6b8' });
  {
    const a = atelier(), r = alea(61), y = MARCHE;
    for (const [x, z, l, p] of CHAMPS) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(l, p), MAT_RIZIERE); m.rotation.x = -PI / 2; m.position.set(x, y + 0.035, z); m.receiveShadow = true; scene.add(m);
      for (const [bx, bz, bl, bp] of [[x, z - p / 2, l + 0.3, 0.16], [x, z + p / 2, l + 0.3, 0.16], [x - l / 2, z, 0.16, p], [x + l / 2, z, 0.16, p]]) a.boite(bl, 0.16, bp, '#8fa65c', { x: bx, y: y + 0.05, z: bz, sorte: 'herbe', nuance: 0.06 });
      for (let i = 0; i < Math.round(l / 0.21); i++) for (let k = 0; k < Math.round(p / 0.24); k++) {
        const qx = x - l / 2 + 0.17 + i * 0.21, qz = z - p / 2 + 0.2 + k * 0.24;
        if (qz > z + p / 2 - 0.12 || qx > x + l / 2 - 0.1) continue;
        for (let q = 0; q < 3; q++) a.piece(new THREE.ConeGeometry(0.02, 0.26 + r() * 0.08, 3), q % 2 ? '#8fbf55' : '#7fb04a', { x: qx + (q - 1) * 0.035, y: y + 0.15, z: qz + (r() - 0.5) * 0.03, rz: (1 - q) * 0.28, sorte: 'riz', graine: r(), trait: false });
      }
    }
    poser(a, false, true);
  }

  // ================ Les coins des métiers : chacun sort de terre quand son premier titulaire arrive ; avant, un petit poteau « on cherche »
  const coins = {}; // id → { g (le coin), p (son poteau), x, z, t (0 caché, 1 sorti), anime }
  const CENTRE = { garde: [3.35, 2.1], soba: [-4.85, -1.1], peche: [3.35, -0.55], peintre: [-2.4, -1.0], chats: [0.85, -4.7], onsen: [-5.2, -4.95], mochi: [-2.2, -4.3], the: [2.45, -4.75], riz: [3.55, -3.6], kakashi: [6.75, -3.65],
    toit: [-2.2, -7.5], taiko: [2.25, -8.75], danse: [1.15, -7.35], musique: [3.95, -7.55], jardin: [5.9, -8.55], balai: [1.75, -12.0], nuit: [2.9, -3.45], courrier: [-3.3, 0.4], ninja: [-1.35, -9.9], lampes: [-1.0, -11.5] };
  const BATIR = {
    soba(a, g, o) {
      const z = -1.35, x = -4.85;
      a.boite(2.5, 0.14, 1.5, P.pierre, { x, y: 0.06, z }).boite(2.3, 1.5, 0.08, '#cdb894', { x, y: 0.85, z: z - 0.62 });
      for (const sx of [-1, 1]) { a.boite(0.08, 1.5, 1.2, '#b89a72', { x: x + sx * 1.12, y: 0.85, z: z - 0.05 }); a.boite(0.11, 1.62, 0.11, '#5b4030', { x: x + sx * 1.14, y: 0.9, z: z + 0.62 }); }
      a.boite(1.95, 0.1, 0.5, '#8a6a48', { x, y: 0.72, z: z + 0.5 }).boite(1.85, 0.62, 0.08, '#a88a64', { x, y: 0.4, z: z + 0.66 });
      a.pignon(2.95, 0.85, 2.15, P.toit, { x, y: 1.62, z: z + 0.1, teinte: (px) => (Math.floor(px / 0.13 + 200) % 2 ? P.toit : P.toitClair) }).boite(3.0, 0.11, 0.17, P.toitBord, { x, y: 2.47, z: z + 0.1 });
      for (const d of [-0.69, -0.23, 0.23, 0.69]) a.boite(0.42, 0.36, 0.02, '#2f4a7a', { x: x + d, y: 1.42, z: z + 0.74, rx: 0.06, nuance: 0.03 });
      a.boite(2.2, 0.05, 0.05, '#5b4030', { x, y: 1.62, z: z + 0.74 });
      for (const d of [-0.5, 0.05, 0.55]) a.cylindre(0.1, 0.06, 0.08, 10, d ? '#c8402c' : '#3a3236', { x: x + d, y: 0.81, z: z + 0.52 }).cylindre(0.085, 0.085, 0.015, 10, '#e8d9a8', { x: x + d, y: 0.85, z: z + 0.52, trait: false });
      // (la table où l'on pétrit, devant la boutique)
      a.boite(2.0, 0.07, 0.42, '#a07a52', { x: x, y: 0.56, z: 0.42 }); for (const sx of [-0.85, 0.85]) a.boite(0.07, 0.54, 0.34, '#7a5a3c', { x: x + sx, y: 0.28, z: 0.42 });
      for (const d of [-0.45, 0.55]) a.ovale(0.16, '#e9dcc0', { x: x + d, y: 0.63, z: 0.42, sy: 0.4 }, 10); a.cylindre(0.025, 0.025, 0.5, 6, '#c9a77c', { x: x + 0.05, y: 0.62, z: 0.42, rz: PI / 2 });
      a.chochin(x - 1.3, 1.28, z + 0.78, 4.6).chochin(x + 1.3, 1.28, z + 0.78, 4.6);
      a.boite(0.34, 0.95, 0.05, '#c8402c', { x: x - 1.62, y: 0.95, z: z + 0.95 }).cylindre(0.02, 0.02, 1.6, 6, '#cdb27a', { x: x - 1.82, y: 0.8, z: z + 0.95 });
      const t = ecrit('そば', 0.3, 0.8, { c: '#fbf6ea', haut: true }); t.position.set(x - 1.62, 0.95, z + 0.98); g.add(t);
      const n = ecrit('手打ちそば', 1.6, 0.3, { c: '#fbf6ea' }); n.position.set(x, 1.4, z + 0.765); n.rotation.x = 0.06; g.add(n);
      o.vapeur = [[x - 0.5, 0.95, z + 0.5, 0.5], [x + 0.55, 0.95, z + 0.5, 0.5]];
    },
    garde(a) { for (const [x, z] of [[3.35, 2.15], [4.25, 2.1]]) a.boite(0.66, 0.1, 0.56, P.pierre, { x, y: 0.05, z }); a.cylindre(0.03, 0.035, 1.5, 6, '#5b4030', { x: 3.8, y: 0.75, z: 1.85 }).chochin(3.8, 1.35, 1.97, 5.2, '#f4efe6'); },
    peche(a) { const x = 3.4, z = -0.5; for (let i = 0; i < 5; i++) a.boite(0.2, 0.06, 0.8, i % 2 ? '#8a6a48' : '#9d7a54', { x: x - 0.35 + i * 0.215, y: 0.14, z }); a.cylindre(0.14, 0.11, 0.2, 10, '#a98a64', { x: x - 0.45, y: 0.2, z: z + 0.62 }).ovale(0.09, '#7fa0b0', { x: x - 0.42, y: 0.33, z: z + 0.62, sx: 0.5, sy: 1.4, rz: 0.3 }, 8); },
    peintre(a, g) {
      // (la toile nous regarde ; le peintre est à côté, de profil)
      const x = -1.95, z = -0.95, ry = -0.3;
      for (const sx of [-1, 1]) a.baton([x + sx * 0.34, 0, z + 0.06], [x + sx * 0.14, 1.36, z - 0.06], 0.022, '#7a5232', 5);
      a.baton([x, 0, z - 0.5], [x, 1.3, z - 0.07], 0.02, '#7a5232', 5).boite(0.86, 0.64, 0.04, '#fbf6ea', { x, y: 0.98, z, ry }).boite(0.8, 0.05, 0.12, '#7a5232', { x, y: 0.63, z: z + 0.02, ry }).cylindre(0.06, 0.05, 0.1, 8, '#b8322a', { x: x - 0.5, y: 0.05, z: z + 0.35 }).cylindre(0.06, 0.05, 0.1, 8, '#3a5a8a', { x: x - 0.36, y: 0.05, z: z + 0.42 });
      const t = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.54), new THREE.MeshLambertMaterial({ map: toileDe(304, 216, (c, l, h) => { c.fillStyle = '#f6efdc'; c.fillRect(0, 0, l, h); c.fillStyle = '#c8402c'; c.beginPath(); c.arc(l * 0.74, h * 0.3, 26, 0, 7); c.fill(); c.fillStyle = '#4a5f7a'; c.beginPath(); c.moveTo(20, h - 30); c.lineTo(l * 0.4, h * 0.28); c.lineTo(l * 0.5, h * 0.28); c.lineTo(l - 40, h - 30); c.fill(); c.fillStyle = '#f6efdc'; c.beginPath(); c.moveTo(l * 0.33, h * 0.42); c.lineTo(l * 0.4, h * 0.27); c.lineTo(l * 0.5, h * 0.27); c.lineTo(l * 0.59, h * 0.42); c.lineTo(l * 0.5, h * 0.37); c.lineTo(l * 0.45, h * 0.45); c.lineTo(l * 0.4, h * 0.37); c.fill(); }) }));
      t.position.set(x + Math.sin(ry) * 0.024, 0.98, z + Math.cos(ry) * 0.024); t.rotation.y = ry; g.add(t);
    },
    chats(a, g) {
      const x = 0.85, z = -5.9, y = MARCHE;
      a.boite(0.9, 0.5, 0.7, '#b89a72', { x, y: y + 0.28, z }).pignon(1.1, 0.34, 0.95, '#a24c34', { x, y: y + 0.53, z }).piece(new THREE.CircleGeometry(0.19, 16), '#3a2c24', { x, y: y + 0.28, z: z + 0.36, trait: false });
      a.cylindre(0.11, 0.08, 0.06, 12, '#5a8aa0', { x: x + 0.42, y: y + 0.04, z: z + 1.0 }).cylindre(0.095, 0.095, 0.012, 12, '#c98a5a', { x: x + 0.42, y: y + 0.072, z: z + 1.0, trait: false });
      const t = ecrit('ねこ', 0.5, 0.22, { c: '#fbf6ea' }); t.position.set(x, y + 0.64, z + 0.47); t.rotation.x = -0.6; g.add(t);
    },
    onsen(a, g, o) {
      const x = -5.2, z = -5.05, y = MARCHE, r = alea(9), f = (t) => 1.22 + 0.13 * Math.sin(t * 2 + 1) + 0.06 * Math.sin(t * 3);
      nappe(f, x, y + 0.06, z, MAT_BAIN, g);
      for (let i = 0; i < 22; i++) { const t = (i / 22) * 2 * PI, q = f(t) + 0.06; a.rocher(x + Math.sin(t) * q, y + 0.08, z + Math.cos(t) * q, 0.17 + r() * 0.09, i % 3 ? '#9a9084' : '#857b70', { sy: 0.8 }); }
      // la cabane du bain, le rideau ゆ, les seaux
      a.boite(0.1, 1.5, 0.1, '#5b4030', { x: -3.95, y: y + 0.75, z: -4.35 }).boite(0.1, 1.5, 0.1, '#5b4030', { x: -2.95, y: y + 0.75, z: -4.35 }).pignon(1.5, 0.35, 0.8, P.chaume, { x: -3.45, y: y + 1.5, z: -4.35, sorte: 'chaume' });
      for (const d of [-0.28, 0.28]) a.boite(0.5, 0.5, 0.02, '#c8402c', { x: -3.45 + d, y: y + 1.22, z: -4.3, nuance: 0.02 });
      const t = ecrit('ゆ', 0.5, 0.46, { c: '#fbf6ea' }); t.position.set(-3.45, y + 1.22, -4.27); g.add(t);
      a.cylindre(0.11, 0.1, 0.13, 10, '#d9bb84', { x: -3.9, y: y + 0.08, z: -3.75 }).cylindre(0.11, 0.1, 0.13, 10, '#d9bb84', { x: -3.68, y: y + 0.08, z: -3.68 }).cylindre(0.11, 0.1, 0.13, 10, '#d9bb84', { x: -3.79, y: y + 0.21, z: -3.72 });
      o.vapeur = [[x - 0.5, y + 0.15, z + 0.2, 1], [x + 0.4, y + 0.15, z - 0.4, 1], [x + 0.1, y + 0.15, z + 0.6, 1], [x - 0.3, y + 0.15, z - 0.6, 1]];
      o.rides = [[x - 0.2, y + 0.06, z + 0.3, 0.5, 0], [x + 0.5, y + 0.06, z - 0.3, 0.4, 0.5]];
    },
    mochi(a) { const x = -2.02, y = MARCHE, z = -4.1; a.cylindre(0.34, 0.26, 0.46, 12, '#a98a64', { x, y: y + 0.23, z }).cylindre(0.27, 0.27, 0.03, 12, '#6a5238', { x, y: y + 0.46, z, trait: false }).ovale(0.22, '#fdfaf2', { x, y: y + 0.48, z, sy: 0.42 }, 12); a.boite(0.95, 0.07, 0.42, '#8a6a48', { x: x + 0.3, y: y + 0.42, z: z - 0.85 }).boite(0.07, 0.4, 0.34, '#6a5238', { x: x - 0.1, y: y + 0.2, z: z - 0.85 }).boite(0.07, 0.4, 0.34, '#6a5238', { x: x + 0.7, y: y + 0.2, z: z - 0.85 }); for (let i = 0; i < 5; i++) a.ovale(0.075, ['#fdfaf2', '#f6c9d2', '#fdfaf2', '#cfe0a8', '#fdfaf2'][i], { x: x - 0.02 + i * 0.16, y: y + 0.5, z: z - 0.8, sy: 0.7, trait: false }, 8); },
    the(a) { const x = 2.45, y = MARCHE, z = -4.75; a.boite(2.0, 0.2, 1.0, '#6a5238', { x, y: y + 0.1, z }).boite(1.94, 0.05, 0.94, '#c8372d', { x, y: y + 0.2, z, trait: false }); a.cylindre(0.035, 0.04, 2.2, 8, '#8a6a48', { x: x + 0.5, y: y + 1.1, z: z - 0.62 }).cone(1.05, 0.42, 16, '#c8372d', { x: x + 0.5, y: y + 2.3, z: z - 0.45 }).cylindre(1.06, 1.04, 0.09, 16, '#a82a20', { x: x + 0.5, y: y + 2.06, z: z - 0.45 }); a.cylindre(0.12, 0.14, 0.18, 10, '#3a3236', { x, y: y + 0.32, z: z + 0.22 }).cylindre(0.06, 0.05, 0.07, 10, '#6f8f3b', { x: x - 0.4, y: y + 0.27, z: z + 0.36 }).cylindre(0.06, 0.05, 0.07, 10, '#8a5f3a', { x: x + 0.36, y: y + 0.27, z: z + 0.36 }); },
    riz(a) { const x = 3.55, y = MARCHE, z = -4.15; a.cylindre(0.2, 0.16, 0.26, 10, '#c9a65a', { x, y: y + 0.13, z }); for (let i = 0; i < 9; i++) a.cone(0.025, 0.3, 4, '#8fbf55', { x: x + Math.sin(i * 2.4) * 0.1, y: y + 0.38, z: z + Math.cos(i * 2.4) * 0.1, rz: Math.sin(i * 2.4) * -0.3, trait: false }); for (let i = 0; i < 3; i++) a.cone(0.16, 0.5, 8, '#e0bf6a', { x: x + 0.02, y: y + 0.25, z: z - 0.6 - i * 0.42, sorte: undefined }).cylindre(0.05, 0.05, 0.04, 8, '#a8843e', { x: x + 0.02, y: y + 0.38, z: z - 0.6 - i * 0.42, trait: false }); },
    kakashi(a) { for (const p of METIERS.kakashi.places) a.cylindre(0.035, 0.04, p.y - MARCHE + 0.75, 6, '#7a5a3a', { x: p.x, y: MARCHE + (p.y - MARCHE + 0.75) / 2, z: p.z - 0.2 }).baton([p.x - 0.62, p.y + 0.76, p.z - 0.16], [p.x + 0.62, p.y + 0.76, p.z - 0.16], 0.03, '#7a5a3a', 5); },
    toit(a) { const y = 2 * MARCHE; for (const p of METIERS.toit.places) a.baton([p.x + 0.04, p.y - 0.03, p.z - 0.62], [p.x + 0.04, p.y - 0.03, p.z + 0.62], 0.05, '#c9a65a', 6).baton([p.x - 0.28, p.y + 0.5, p.z - 0.5], [p.x - 0.28, p.y + 0.5, p.z + 0.5], 0.035, '#c9a65a', 5); for (const d of [0, 0.42]) a.baton([-1.75, y, -7.95 - d], [-2.75, y + 2.0, -7.95 - d], 0.032, '#c9a65a', 5); for (let i = 1; i < 8; i++) a.baton([-1.75 - i * 0.125, y + i * 0.25, -7.9], [-1.75 - i * 0.125, y + i * 0.25, -8.42], 0.022, '#c9a65a', 5); for (let i = 0; i < 4; i++) a.cylindre(0.13, 0.15, 0.8, 8, i % 2 ? P.chaume : P.chaumeClair, { x: -1.75 + (i % 2) * 0.26, y: y + 0.14 + (i > 1 ? 0.22 : 0), z: -7.3, rz: PI / 2, ry: 0.4, sorte: 'chaume' }); },
    taiko(a) { const x = 2.75, y = 2.5, z = -9.15; scenePlanche(a); a.cylindre(0.52, 0.52, 0.72, 18, '#a8442e', { x, y: y + 0.78, z, rx: PI / 2, rz: 0, ry: 0, deformer: (px, py, pz) => { const k = 1 + 0.12 * (1 - (py / 0.36) ** 2); return [px * k, py, pz * k]; } }).cylindre(0.53, 0.53, 0.02, 18, '#f3ead8', { x, y: y + 0.78, z: z + 0.375, rx: PI / 2 }); for (let i = 0; i < 14; i++) { const t = (i / 14) * 2 * PI; a.boule(0.032, '#3a2c24', { x: x + Math.cos(t) * 0.5, y: y + 0.78 + Math.sin(t) * 0.5, z: z + 0.34, trait: false }, 0); } for (const sx of [-1, 1]) a.baton([x + sx * 0.5, y, z + 0.18], [x + sx * 0.3, y + 0.5, z], 0.05, '#5b4030', 6).baton([x + sx * 0.5, y, z - 0.18], [x + sx * 0.3, y + 0.5, z], 0.05, '#5b4030', 6); },
    danse(a) { scenePlanche(a); for (const x of [0.65, 3.85]) a.cylindre(0.03, 0.03, 2.0, 6, '#5b4030', { x, y: 3.4, z: -7.65 }); for (let i = 0; i < 6; i++) { const f = i / 5; a.chochin(0.65 + f * 3.2, 4.28 - Math.sin(f * PI) * 0.28, -7.65, 4.2, i % 2 ? '#f4efe6' : '#c8372d'); } const p = []; for (let i = 0; i <= 10; i++) p.push([0.65 + (i / 10) * 3.2, 4.42 - Math.sin((i / 10) * PI) * 0.28, -7.65]); a.tube(p, 0.012, '#4a3a2c', { trait: false }); },
    musique(a) { scenePlanche(a); a.boite(0.7, 0.06, 0.6, '#6a5a9a', { x: 3.35, y: 2.5, z: -9.0, trait: true }); },
    jardin(a) { const y = 2 * MARCHE; a.pinNuages(5.85, -8.6, 4.4, 1, { y }); for (const [x, z, r] of [[6.9, -8.95, 0.28], [4.9, -9.0, 0.22], [6.55, -9.25, 0.18]]) a.rocher(x, y + r * 0.4, z, r, P.pierre); a.boite(0.34, 0.04, 0.3, '#8a6a48', { x: 5.15, y: y + 0.3, z: -7.65 }); for (const sx of [-1, 1]) a.baton([5.15 + sx * 0.2, y, -7.55], [5.15 + sx * 0.12, y + 0.3, -7.6], 0.02, '#8a6a48', 5).baton([5.15 + sx * 0.2, y, -7.8], [5.15 + sx * 0.12, y + 0.3, -7.7], 0.02, '#8a6a48', 5); },
    balai(a) { const y = 3 * MARCHE, r = alea(88); for (const [x, z] of [[2.15, -12.35], [-1.6, -11.95]]) for (let i = 0; i < 12; i++) a.piece(new THREE.CircleGeometry(0.07, 5), ['#c8452f', '#e09a3a', '#b8702e'][i % 3], { x: x + (r() - 0.5) * 0.44, y: y + 0.03 + r() * 0.1, z: z + (r() - 0.5) * 0.3, rx: -PI / 2 + (r() - 0.5), rz: r() * 6, trait: false }); },
    nuit(a) { for (const [x, z] of [[3.85, -3.4], [-2.35, -5.55]]) a.cylindre(0.035, 0.04, 1.35, 6, '#5b4030', { x, y: MARCHE + 0.67, z }).boite(0.28, 0.06, 0.28, '#4a3a2c', { x, y: MARCHE + 1.62, z }).boite(0.2, 0.28, 0.2, PAPIER, { x, y: MARCHE + 1.45, z, sorte: 'lumiere' }); },
    courrier(a, g) { const x = -3.3, z = 0.4; a.boite(0.1, 0.75, 0.1, '#5b4030', { x, y: 0.37, z }).boite(0.42, 0.5, 0.32, '#c8372d', { x, y: 0.98, z }).boite(0.5, 0.07, 0.4, '#8f2620', { x, y: 1.26, z }).boite(0.26, 0.035, 0.02, '#2a1c18', { x, y: 1.08, z: z + 0.165, trait: false }); const t = ecrit('〒', 0.24, 0.24, { c: '#fbf6ea' }); t.position.set(x, 0.9, z + 0.17); g.add(t); },
    ninja(a) { const y = 2 * MARCHE; a.cylindre(0.05, 0.06, 1.1, 6, '#7a5a3a', { x: -1.35, y: y + 0.55, z: -9.9 }).cylindre(0.3, 0.3, 0.08, 16, '#e0c48a', { x: -1.35, y: y + 1.05, z: -9.84, rx: PI / 2 }).cylindre(0.16, 0.16, 0.09, 14, '#c8372d', { x: -1.35, y: y + 1.05, z: -9.83, rx: PI / 2, trait: false }); for (const [dx, dy] of [[0.04, 0.03], [-0.18, 0.1]]) a.piece(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 4), '#3a3a46', { x: -1.35 + dx, y: y + 1.05 + dy, z: -9.77, rx: 1.2 }); },
    lampes(a) { const y = 3 * MARCHE; for (const [x, z] of [[-1.35, -12.6], [1.95, -12.6]]) a.lanterne(x, z, 3.2, y); for (const [x, z] of [[-1.0, 0.1], [1.35, -0.4], [-0.6, -3.5], [1.3, -5.6], [-1.5, -7.45], [0.95, -9.6]]) { const s = sol(x, z); a.boite(0.07, 0.6, 0.07, '#4a3a2c', { x, y: s + 0.3, z }).boite(0.2, 0.24, 0.2, PAPIER, { x, y: s + 0.7, z, sorte: 'lumiere' }).boite(0.28, 0.05, 0.28, '#4a3a2c', { x, y: s + 0.85, z }); } },
  };
  let plancheFaite = false;
  /** La scène de bois du tambour, de la danse et de la flûte : posée par le premier des trois. */
  function scenePlanche(a) {
    if (plancheFaite) return;
    plancheFaite = true;
    a.boite(3.5, 0.3, 2.1, '#8a6a48', { x: 2.25, y: 2.33, z: -8.6 });
    for (let i = 0; i < 14; i++) a.boite(0.245, 0.04, 2.14, i % 2 ? '#b08c62' : '#a07e56', { x: 0.62 + i * 0.25, y: 2.49, z: -8.6, trait: false });
    a.boite(3.5, 0.3, 0.03, '#c8372d', { x: 2.25, y: 2.33, z: -7.53 });
    for (let i = 0; i < 7; i++) a.boite(0.25, 0.3, 0.035, '#f4efe6', { x: 0.75 + i * 0.5, y: 2.33, z: -7.53, trait: false });
  }
  const poteaux = new THREE.Group(); decor.add(poteaux);
  for (const id in METIERS) {
    const [x, z] = CENTRE[id], y = sol(x, z), p = new THREE.Group(), a = atelier();
    a.boite(0.06, 0.62, 0.06, '#7a5a3a', { y: 0.3 }).boite(0.56, 0.34, 0.05, '#c9a77c', { y: 0.6, z: 0.03 });
    p.add(maillageSec(a.fin(0, false)));
    const t = ecrit(METIERS[id].kanji, 0.5, 0.28, { c: '#7a6550' }); t.position.set(0, 0.6, 0.06); p.add(t);
    p.position.set(x, y, z); p.rotation.y = -x * 0.02;
    poteaux.add(p);
    coins[id] = { p, g: null, x, z, y, t: 0, v: 0 };
  }
  const vapeurs = []; // [x, y, z, force, coin]
  function batir(id) {
    const c = coins[id];
    if (c.g) return c;
    const g = new THREE.Group(), a = atelier(), o = {}, dedans = new THREE.Group();
    BATIR[id]?.(a, dedans, o);
    const m = a.fin(0, false);
    if (m.geometrie.attributes.position.count) dedans.add(maillage(m));
    // (il grandit depuis son pied : le groupe est posé là, son contenu décalé d'autant)
    g.position.set(c.x, c.y, c.z); dedans.position.set(-c.x, -c.y, -c.z); g.add(dedans);
    g.visible = false; decor.add(g); c.g = g;
    for (const v of o.vapeur || []) vapeurs.push([...v, c]);
    for (const [x, y, z, r, ph] of o.rides || []) ride(x, y, z, r, ph, dedans);
    return c;
  }

  // ================ Les trois chats du village : ils sont là avant tout le monde
  const chats = [];
  function creerChat([c1, c2, c3], x, z) {
    const corps = new THREE.Group(), a = atelier(), q = atelier(), p = atelier();
    a.ovale(0.17, c1, { y: 0.2, sz: 1.35, sy: 0.85 }, 12).ovale(0.1, c2, { y: 0.27, z: -0.08, sx: 1.3, sy: 0.75 }, 8);
    a.ovale(0.15, c1, { y: 0.38, z: 0.2, sx: 1.1, sy: 0.92 }, 12).ovale(0.06, c3, { y: 0.35, z: 0.33, sx: 1.2, sy: 0.7, sz: 0.6 }, 8);
    for (const s of [-1, 1]) a.cone(0.06, 0.11, 4, s > 0 ? c2 : c1, { x: s * 0.09, y: 0.52, z: 0.2, rz: -s * 0.22 }).boule(0.018, '#2a2026', { x: s * 0.062, y: 0.395, z: 0.338, trait: false }, 1);
    a.boule(0.012, '#d9776a', { y: 0.365, z: 0.36, trait: false }, 1);
    for (const [dx, dz] of [[-0.08, 0.13], [0.08, 0.13], [-0.08, -0.13], [0.08, -0.13]]) p.cylindre(0.034, 0.038, 0.16, 6, c3, { x: dx, y: 0.08, z: dz });
    q.tube([[0, 0, 0], [0, 0.1, -0.1], [0, 0.26, -0.12], [0.03, 0.36, -0.06]], 0.03, c2, { pas: 10, cotes: 6 });
    const queue = new THREE.Group(); queue.add(ctx.maillage(q.fin(0, false))); queue.position.set(0, 0.24, -0.2);
    corps.add(ctx.maillage(a.fin(0, false)), ctx.maillage(p.fin(0, false)), queue);
    const g = new THREE.Group(); g.add(corps); g.scale.setScalar(1.25); scene.add(g);
    chats.push({ g, corps, queue, x, z, cx: x, cz: z, cap: Math.random() * 6, attend: Math.random() * 6, v: 0 });
  }
  creerChat(['#f4efe6', '#e09a4a', '#ffffff'], 0.9, -4.0); creerChat(['#3a3440', '#3a3440', '#f4efe6'], -1.1, -3.6); creerChat(['#e0a050', '#c8803a', '#fbf3e2'], 1.2, 1.6);
  const COIN_CHATS = [[0.35, -4.15], [1.2, -3.95], [1.45, -4.6], [0.45, -5.25], [1.45, -5.3]], PARTOUT = [[0.9, -0.4], [-1.2, -0.7], [1.0, -3.6], [-1.2, -4.9], [1.1, -5.7], [0.6, -7.4], [-1.4, -8.4]];

  // ================ Les gens
  const jeter = (o) => { o.removeFromParent(); o.traverse((m) => { if (m.geometry && !m.geometry.userData.garde) m.geometry.dispose(); }); };
  const garder = (f) => { f.geometrie.userData.garde = true; return f; };
  const outils = {}; // les outils des métiers, dessinés une fois : { geometrie }
  const outil = (id) => outils[id] ||= garder((() => {
    const a = atelier();
    if (id === 'lance') a.cylindre(0.018, 0.02, 2.1, 6, '#6a4a34', { y: 0.25 }).cone(0.05, 0.28, 4, '#d8dde2', { y: 1.42, sz: 0.4 }).cylindre(0.035, 0.035, 0.08, 8, '#c8372d', { y: 1.26 });
    if (id === 'maillet') a.cylindre(0.026, 0.03, 0.95, 6, '#c9a77c', { y: -0.5 }).cylindre(0.11, 0.11, 0.46, 10, '#a98a64', { y: -0.98, rx: PI / 2 });
    if (id === 'baguette') a.cylindre(0.018, 0.022, 0.4, 6, '#f0deb4', { y: -0.46, rx: 0.2 });
    if (id === 'caisse') a.cylindre(0.02, 0.02, 1.5, 6, '#c9a77c', { rz: PI / 2 }).boite(0.28, 0.34, 0.22, '#8f2620', { x: 0.62, y: -0.26 }).boite(0.28, 0.34, 0.22, '#8f2620', { x: -0.62, y: -0.26 }).boite(0.29, 0.05, 0.23, '#e8b941', { x: 0.62, y: -0.16, trait: false }).boite(0.29, 0.05, 0.23, '#e8b941', { x: -0.62, y: -0.16, trait: false });
    if (id === 'claquoirs') a.boite(0.05, 0.2, 0.05, '#c9a77c', { y: -0.36, z: 0.05 });
    if (id === 'falot') a.baton([0, -0.3, 0.03], [0, -0.32, 0.42], 0.012, '#5b4030', 5).boite(0.17, 0.24, 0.17, PAPIER, { y: -0.5, z: 0.42, sorte: 'lumiere' }).boite(0.2, 0.03, 0.2, '#3a2c24', { y: -0.36, z: 0.42 }).boite(0.2, 0.03, 0.2, '#3a2c24', { y: -0.63, z: 0.42 });
    if (id === 'serviette') a.boite(0.27, 0.06, 0.2, '#fbfaf4', { y: 0.58 }).boite(0.28, 0.065, 0.04, '#7fb0c8', { y: 0.58, z: 0.04, trait: false });
    if (id === 'bol') a.cylindre(0.07, 0.05, 0.07, 10, '#6f8f3b', { y: -0.3, z: 0.12 });
    if (id === 'friandise') a.cylindre(0.01, 0.01, 0.3, 5, '#c9a77c', { y: -0.36, z: 0.08, rx: 0.4 }).ovale(0.05, '#7fa0b0', { y: -0.5, z: 0.14, sx: 0.5, sy: 1.5 }, 8);
    if (id === 'flamme') a.cone(0.13, 0.42, 7, '#f08a2a', { y: 0.2, sorte: 'lumiere' }).cone(0.07, 0.26, 7, '#ffd86a', { y: 0.16, z: 0.05, sorte: 'lumiere', trait: false });
    return a.fin(0, false);
  })());
  /** Les morceaux qui bougent d'un personnage de la balade : le corps, les deux bras (droit, gauche), la tête. */
  function membres(perso) {
    let tete = null;
    perso.objet.traverse((o) => { if (!tete && !o.isMesh && o.position.x === 0 && Math.abs(o.position.y - 0.82) < 1e-6 && o.position.z === 0) tete = o; });
    if (!tete) return null;
    const corps = tete.parent, bras = corps.children.filter((o) => Math.abs(Math.abs(o.position.x) - 0.205) < 1e-6 && Math.abs(o.position.y - 0.75) < 1e-6);
    return { tete, corps, d: bras.find((b) => b.position.x < 0), g: bras.find((b) => b.position.x > 0) };
  }
  // Ce que fait chacun à son poste, par-dessus la pose de la balade : (m : ses membres, t : le temps, g : la personne)
  const GESTE = {
    garde(m, t) { m.d.rotation.set(-0.62, 0, -0.5); },
    mochi(m, t, g) { const u = (t * 0.62) % 1, k = u < 0.55 ? lisse(0, 0.5, u) : 1 - lisse(0.55, 0.68, u); m.d.rotation.set(-0.75 - 1.65 * k, 0, -0.1); m.g.rotation.set(-0.75 - 1.65 * k, 0, 0.1); m.corps.rotation.x = 0.28 - 0.4 * k; if (u > 0.66 && !g.coup) { g.coup = true; tas.v -= 2.6; } if (u < 0.5) g.coup = false; },
    taiko(m, t, g) { const b = t * 2.2, c = (x) => Math.max(0, Math.sin(x * PI * 2)) ** 0.7; m.d.rotation.set(-1.5 - 1.1 * c(b), 0, -0.25); m.g.rotation.set(-1.5 - 1.1 * c(b + 0.5), 0, 0.25); m.corps.rotation.y = 0.14 * Math.sin(b * PI * 2); },
    kakashi(m, t) { m.d.rotation.set(0, 0, -1.52 + Math.sin(t * 1.3) * 0.03); m.g.rotation.set(0, 0, 1.52 - Math.sin(t * 1.3) * 0.03); m.corps.rotation.z = Math.sin(t * 0.9) * 0.05; m.tete.rotation.z = 0.2 + Math.sin(t * 0.9) * 0.07; },
    onsen(m, t) { m.d.rotation.set(-0.9, 0, -0.75); m.g.rotation.set(-0.9, 0, 0.75); m.tete.rotation.x = -0.12 + Math.sin(t * 0.8) * 0.05; },
    chats(m, t) { const k = 0.5 + 0.5 * Math.sin(t * 1.1); m.d.rotation.set(-0.9 - 0.5 * k, 0, -0.1); m.corps.rotation.x = 0.2; },
    nuit(m, t) { const k = Math.max(0, Math.sin(t * 2.6)) ** 6; m.d.rotation.set(-1.25, 0, 0.18 + 0.2 * k); m.g.rotation.set(-1.0, 0, -0.05 - 0.25 * k); },
    courrier(m) { m.d.rotation.set(-2.4, 0, -0.4); },
    ninja(m, t) { m.d.rotation.set(-0.95, 0, 0.5); m.g.rotation.set(-0.95, 0, -0.5); m.corps.rotation.x = 0.2; m.tete.rotation.y = Math.sin(t * 0.9) * 0.7; },
  };
  const PEIGNOIR = { haut: '#5a7ca6', manches: 'kimono', col: '#f8f3e8', obi: '#2f4a6e', bas: { sorte: 'jupe', c: '#5a7ca6', c2: '#dfe8f2' } }; // (on va au bain en yukata)
  const OUTILS = { garde: ['d', 'lance', -0.3], mochi: ['d', 'maillet'], taiko: ['dg', 'baguette'], onsen: ['tete', 'serviette'], chats: ['d', 'friandise'], nuit: ['g', 'falot'], courrier: ['corps', 'caisse'], lampes: ['torche', 'flamme'] };
  /** Une personne : en voyage (devant la porte), en tenue de travail (v.metier), à son poste (v.poste : la pose qui va avec). */
  function creerHabitant(v) {
    if (v.bete === 'bunbuku') return { perso: creerMarchand(ctx), haut: 1.28 };
    if (BETES.includes(v.bete)) { const perso = creerCompagnon(ctx, v.bete); perso.objet.scale.setScalar(1.18); return { perso, bete: true, haut: 0.92 }; }
    const A = allureDe(v.cle), M = v.metier && METIERS[v.metier], tenue = v.tenue || M?.tenue;
    let T = { ...A, taille: 0.98 + (A.taille - 0.96) * 0.6 };
    if (M) {
      Object.assign(T, { sac: null, appareil: false, echarpe: null, chaussures: '#5a4030', semelle: '#3a2c24' }, M.T, !M.T.nu ? null : v.poste ? { haut: T.peau } : PEIGNOIR);
      if (tenue) { const { coiffure, chapeau, ...h } = TENUES[tenue].T; Object.assign(T, h, { coiffure, chapeau, echarpe: h.echarpe || null }); }
      if (v.poste && M.pose) Object.assign(T, M.pose, v.metier === 'lampes' ? { repos: true } : null);
    }
    const perso = creerPersonnage(ctx, T), m = membres(perso);
    if (tenue) parer(ctx, perso, tenue);
    if (M && v.poste && OUTILS[v.metier]) {
      const [ou, quoi, y = 0] = OUTILS[v.metier];
      if (ou === 'torche') { let bout = null; perso.objet.traverse((o) => { if (o.name === 'torche-bout') bout = o; }); if (bout) { const f = ctx.maillage(outil(quoi)); f.rotation.x = PI; bout.add(f); } }
      else if (ou === 'corps') { const f = ctx.maillage(outil(quoi)); f.position.set(-0.05, 0.98, -0.08); f.rotation.y = 0.5; m.corps.add(f); }
      else for (const k of ou === 'tete' ? ['tete'] : ou) { const f = ctx.maillage(outil(quoi)); f.position.set(0, y, 0.05); if (quoi === 'lance') f.rotation.x = 0.62; m[k].add(f); }
    }
    return { perso, membres: m, haut: 1.46 * T.taille };
  }
  const gens = new Map(); // cle → { v, perso, objet, etat: 'file' | 'route' | 'poste' | 'part', … }
  function mettre(v, x, z, cap = 1.4) {
    const c = creerHabitant(v), g = { v, ...c, objet: new THREE.Group(), x, z, y: sol(x, z), cap, capV: cap, vitesse: 0, joie: 0, danse: 0, decale: Math.random() * 9, etat: 'file', route: [], entre: 1, place: null, saut: 0 };
    g.objet.add(c.perso.objet); scene.add(g.objet); gens.set(v.cle, g);
    return g;
  }
  function refaire(g) { const c = creerHabitant(g.v); jeter(g.perso.objet); g.objet.add(c.perso.objet); Object.assign(g, c); }
  function enlever(cle) { const g = gens.get(cle); if (!g) return; if (g.place) g.place.qui = null; jeter(g.objet); gens.delete(cle); }
  // ---- Les places : chaque métier a les siennes ; quand tout est pris, le plus ancien laisse la sienne (il rentre chez lui)
  const PLACES = {};
  for (const id in METIERS) PLACES[id] = METIERS[id].places.map((p) => (Array.isArray(p) ? { x: p[0], z: p[1], cap: p[2], qui: null } : { ...p, qui: null }));
  function reserver(g, id) {
    const l = PLACES[id];
    let p = l.find((q) => !q.qui) || l.find((q) => gens.get(q.qui)?.v.bete);
    if (p?.qui) { const ami = gens.get(p.qui); if (ami) rentrer(ami); }
    if (!p) { p = l.reduce((a, b) => ((gens.get(a.qui)?.n ?? 0) < (gens.get(b.qui)?.n ?? 0) ? a : b)); const vieux = gens.get(p.qui); if (vieux) rentrer(vieux); }
    if (g.place) g.place.qui = null;
    p.qui = g.v.cle; g.place = p;
    return p;
  }
  /** Celui qui laisse sa place : il reprend le chemin, et sort par la porte (il reste compté au village). */
  function rentrer(g) { if (g.place) g.place.qui = null; g.etat = 'part'; g.place = null; g.ronde = null; g.quand = null; g.proche = null; g.v.poste = false; if (g.v.metier) refaire(g); g.route = [...chemin(g.x, g.z, 0, 1.9, true), [7.6, 2.9]]; }
  const noeud = (x, z) => { let k = 0, d = 1e9; CHEMIN.forEach(([a, b], i) => { if (Math.abs(sol(a, b) - sol(x, z)) > 0.3) return; const e = Math.hypot(a - x, b - z); if (e < d) { d = e; k = i; } }); return k; };
  /** De (x0, z0) à (x1, z1) par le grand chemin. */
  function chemin(x0, z0, x1, z1) { const a = noeud(x0, z0), b = noeud(x1, z1), l = []; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) l.push(CHEMIN[i].slice()); l.push([x1, z1]); return l; }
  const RONDE = [[0.1, 1.9], ...CHEMIN.slice(1), [0.3, -11.9]];
  let numero = 0;

  // ---- Le gâteau de mochi qui s'écrase sous le maillet ; la foule qui danse
  const tas = { x: 0, v: 0 };

  // ---- Des confettis, des pétales, de la neige : de petits carrés (d'une seule pièce chacun)
  const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), vp = new THREE.Vector3(), vs = new THREE.Vector3(), coul = new THREE.Color();
  const NC = 260, confs = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.075), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NC), morceaux = Array.from({ length: NC }, () => ({ t: 9 }));
  confs.frustumCulled = false; confs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < NC; i++) { confs.setColorAt(i, coul.set('#fff')); confs.setMatrixAt(i, mat4.makeScale(0, 0, 0)); }
  scene.add(confs);
  let prochain = 0;
  const FETE = ['#b23a26', '#e8b941', '#1d5652', '#f4efe6', '#f29ab0'];
  function lancer(n, x, y, z, couleurs = FETE, force = 1) {
    for (let k = 0; k < n; k++) {
      const i = prochain++ % NC, a = Math.random() * 2 * PI, f = (0.5 + Math.random() * 1.6) * force;
      Object.assign(morceaux[i], { x, y, z, vx: Math.cos(a) * f, vy: (2 + Math.random() * 2.4) * force, vz: Math.sin(a) * f * 0.5 + 0.5, t: 0, r: Math.random() * 8 - 4 });
      confs.setColorAt(i, coul.set(couleurs[k % couleurs.length]));
    }
    confs.instanceColor.needsUpdate = true;
  }
  // ---- Les feux d'artifice de la fête : une étincelle monte, puis une boule de couleur s'ouvre, devant les toits (dessinés par-dessus le décor)
  const PAR_FEU = 84, NF = PAR_FEU * 5, feux = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.125, 0), new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true }), NF), tirs = Array.from({ length: 5 }, () => ({ t: 9 }));
  feux.frustumCulled = false; feux.renderOrder = 50; feux.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < NF; i++) { feux.setColorAt(i, coul.set('#fff')); feux.setMatrixAt(i, mat4.makeScale(0, 0, 0)); }
  scene.add(feux);
  const BOULE = Array.from({ length: PAR_FEU }, (_, i) => { const y = 1 - (2 * i + 1) / PAR_FEU, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const FEUX = [['#ffd35c', '#fff6d2'], ['#ff6a4d', '#ffe0cf'], ['#7fe0ea', '#f2fffd'], ['#ff9fbe', '#fff2f6'], ['#a8e07a', '#f6ffe6']];
  let tir = 0;
  const MONTE = 0.5, TIENT = 1.9;
  function bougerFeux(dt) {
    let oui = false;
    tirs.forEach((f, n) => {
      if (f.t > MONTE + TIENT) return;
      oui = true; f.t += dt;
      const u = f.t - MONTE;
      for (let i = 0; i < PAR_FEU; i++) {
        let k = 0;
        if (u < 0) { // (elle monte : une tête, une queue qui s'amincit)
          if (i < 9) { const v = borner((f.t - i * 0.022) / MONTE, 0, 1), e = 1 - (1 - v) * (1 - v); k = v > 0 ? 1.15 - i * 0.11 : 0; vp.set(f.x + Math.sin(v * 5 + n) * 0.05, f.y - (1 - e) * 3.4, f.z); }
        } else if (u < TIENT) {
          const coeur = i % 4 === 0, o = 1 - Math.exp(-4.6 * u), r = f.r * (coeur ? 0.5 : 1) * o, b = BOULE[i], fin = borner((TIENT - u - (i % 5) * 0.09) / 0.8, 0, 1);
          k = fin * (coeur ? 0.9 : 1.1) * (u > 0.8 ? 0.72 + 0.5 * Math.sin(u * 38 + i * 2.4) : 1);
          vp.set(f.x + b[0] * r, f.y + b[1] * r - 0.42 * u * u, f.z + b[2] * r);
        }
        feux.setMatrixAt(n * PAR_FEU + i, k > 0.02 ? mat4.compose(vp, quat.identity(), vs.setScalar(k)) : mat4.makeScale(0, 0, 0));
      }
    });
    if (oui) feux.instanceMatrix.needsUpdate = true;
    feux.visible = oui;
  }
  const NT = 190, chute = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NT), flocons = [];
  chute.frustumCulled = false; chute.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(chute);
  { const r = alea(3); for (let i = 0; i < NT; i++) { flocons.push({ x: r(), y: r(), z: r(), v: 0.6 + r() * 0.7, p: r() * 7 }); chute.setColorAt(i, coul.set('#fff')); } }
  const TEINTES = { neige: ['#ffffff'], petales: ['#f6c4d2', '#fbdfe6', '#f2a9bd'], feuilles: ['#c8452f', '#e09a3a', '#b8702e'], lucioles: ['#f6f08a'] };
  // ---- La vapeur : de petits nuages ronds et pleins, qui montent en rétrécissant
  const NV = 40, bouffees = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 20), plat('#fdfaf2', { transparent: true, opacity: 0.5, depthWrite: false }), NV);
  bouffees.frustumCulled = false; bouffees.count = 0; scene.add(bouffees);

  // ---- Les lanternes des abonnés, de part et d'autre du chemin ; les maisons à leur nom
  const LAMPES = [[-1.0, 1.75], [1.05, 1.75], [-0.95, -1.1], [1.35, -1.2], [-1.15, -3.45], [1.3, -4.3], [-1.75, -6.5], [0.75, -6.7], [-1.35, -8.9], [0.45, -9.1]];
  const perches = LAMPES.map(([x, z]) => {
    const g = new THREE.Group(), a = atelier(), y = sol(x, z);
    a.cylindre(0.028, 0.034, 1.55, 6, '#5b4030', { y: 0.77 }).baton([0, 1.5, 0], [0.26, 1.56, 0], 0.02, '#5b4030', 5).cylindre(0.15, 0.15, 0.05, 12, '#3a2c24', { x: 0.26, y: 1.5 }).ovale(0.21, '#c8372d', { x: 0.26, y: 1.27, sy: 1.16, sorte: 'lumiere' }, 12).cylindre(0.14, 0.14, 0.05, 12, '#3a2c24', { x: 0.26, y: 1.03 });
    g.add(maillageSec(a.fin(0, false))); g.position.set(x, y, z); g.visible = false; decor.add(g);
    return { g, x, y, z, t: 0, v: 0, qui: null };
  });
  const TERRAINS = [[-3.45, -12.6], [4.15, -12.9], [-5.85, -13.0], [6.6, -12.7]];
  const chezEux = TERRAINS.map(([x, z], i) => {
    const g = new THREE.Group(), y = sol(x, z), a = atelier(), dedans = new THREE.Group();
    gassho(a, { W: 1.95, L: 1.7, murH: 0.92, rangs: 2, graine: 11 + i * 3 });
    dedans.add(maillage(a.fin(0, false)));
    g.add(dedans); g.position.set(x, y, z); g.visible = false; decor.add(g);
    return { g, x, y, z, t: 0, v: 0, qui: null };
  });

  // ================ Bunbuku, le chef du village, derrière son bureau, à droite de la porte
  const bunbuku = creerMarchand(ctx), chef = new THREE.Group(), CAP = -0.62;
  {
    const a = atelier(), [x, , z] = BUREAU;
    a.boite(1.35, 0.16, 1.1, '#8a6a48', { x, y: 0.08, z: z - 0.3 }).boite(1.3, 0.06, 0.5, '#a07a52', { x: x - 0.12, y: 0.66, z: z + 0.36, ry: -0.35 }).boite(1.1, 0.5, 0.06, '#7a5a3c', { x: x - 0.1, y: 0.4, z: z + 0.5, ry: -0.35 });
    a.boite(0.42, 0.03, 0.3, '#fbf6ea', { x: x - 0.28, y: 0.705, z: z + 0.3, ry: -0.3 }).boite(0.04, 0.032, 0.3, '#c8372d', { x: x - 0.28, y: 0.71, z: z + 0.3, ry: -0.3, trait: false }).cylindre(0.07, 0.06, 0.09, 10, '#3a3236', { x: x + 0.28, y: 0.73, z: z + 0.5 }).baton([x + 0.28, 0.76, z + 0.5], [x + 0.36, 0.98, z + 0.46], 0.012, '#c9a77c', 5);
    // sa bannière : 村長, le chef du village
    a.cylindre(0.03, 0.035, 2.7, 6, '#cdb27a', { x: x + 0.92, y: 1.35, z: z - 0.7 }).baton([x + 0.92, 2.55, z - 0.7], [x + 0.5, 2.55, z - 0.7], 0.02, '#cdb27a', 5).boite(0.42, 1.5, 0.025, '#b23a26', { x: x + 0.69, y: 1.78, z: z - 0.7 });
    poserSec(a);
    const t = ecrit('村長', 0.38, 0.95, { c: '#fbf6ea', haut: true }); t.position.set(x + 0.69, 1.86, z - 0.68); decor.add(t);
    chef.add(bunbuku.objet); chef.position.set(x, 0.16, z - 0.22); chef.scale.setScalar(1.06); scene.add(chef);
  }
  const corpsB = bunbuku.objet.children[0], [, , brasLivre, brasSake, teteB] = corpsB.children;
  const gueule = new THREE.Group();
  {
    const trou = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: '#4a1f1c' })), langue = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: '#d9776a' }));
    trou.scale.set(1.15, 1, 0.5); langue.position.set(0, -0.02, 0.012); langue.scale.set(1.1, 0.7, 0.5);
    gueule.add(trou, langue); gueule.position.set(0, -0.006, 0.252); gueule.visible = false;
    teteB.add(gueule);
  }
  let parle = 0, voix = null, ouverture = 0, geste = null, fete = 0, temps = 0, capB = CAP;
  const doux = (f, a = 0.2) => Math.min(1, f / a) * Math.min(1, (1 - f) / a);
  const GESTES = {
    salut: [1.7, (f, t) => { const k = doux(f); brasLivre.rotation.x = -0.25 - 2.3 * k; brasLivre.rotation.z = -0.35 - (0.25 + Math.sin(t * 13) * 0.3) * k; }],
    montre: [2.0, (f, t) => { const k = doux(f); brasLivre.rotation.x = -0.25 - 1.35 * k + Math.sin(t * 9) * 0.1 * k; brasLivre.rotation.z = -0.35 + 0.1 * k; corpsB.rotation.x += 0.12 * k; }],
    oui: [1.1, (f) => { teteB.rotation.x += Math.sin(f * PI * 5) * 0.22 * doux(f); }],
    non: [1.2, (f) => { teteB.rotation.y += Math.sin(f * PI * 6) * 0.42 * doux(f); }],
    rit: [1.5, (f, t) => { const k = doux(f); corpsB.position.y = Math.abs(Math.sin(t * 15)) * 0.045 * k; corpsB.rotation.x -= 0.14 * k; teteB.rotation.x -= 0.18 * k; }],
    pense: [1.8, (f) => { const k = doux(f); teteB.rotation.z = 0.24 * k; brasLivre.rotation.x = -0.25 - 1.9 * k; brasLivre.rotation.z = -0.35 + 0.75 * k; }],
    oh: [0.9, (f) => { corpsB.position.y = Math.sin(Math.min(1, f * 1.6) * PI) * 0.16; const k = doux(f); brasLivre.rotation.z = -0.35 - 0.9 * k; brasSake.rotation.z = 0.35 + 0.9 * k; }],
    // il tamponne le registre
    tampon: [0.75, (f) => { const k = f < 0.45 ? lisse(0, 0.45, f) : 1 - lisse(0.45, 0.6, f); brasLivre.rotation.x = -0.6 - 1.7 * k; corpsB.rotation.x += 0.2 * (1 - k) * doux(f); }],
  };
  function animerChef(dt, vrai) {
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
    // (il regarde celui qui est devant lui ; sinon, il nous regarde)
    const devant = [...gens.values()].some((g) => g.etat === 'file' && g.rang === 0);
    capB += ((devant ? CAP : -0.2) - capB) * Math.min(1, dt * 4);
    bunbuku.objet.rotation.y = capB; bunbuku.objet.position.y = ouverture * 0.03 + (fete > 0 ? Math.abs(Math.sin(temps * 6.5)) * 0.12 : 0);
  }

  // ================ La caméra : le point visé, l'échelle (pixels par mètre), la ligne de l'écran où il tombe, la pente
  let L = 0, H = 0, pr = 1;
  const PLANS = {
    porte: [0.72, 0, 2.7, 150, 1235, 0.17],
    parle: [1.0, 0, 2.7, 182, 1255, 0.17],
    village: [0.1, 0, 2.6, 62, 1290, 0.42],
    haut: [0.1, 2.2, -7.5, 78, 1040, 0.4],
    fete: [1.0, 1.6, -5.6, 72, 1040, 0.4],
  };
  const cam = { x: PLANS.village.slice(), v: [0, 0, 0, 0, 0, 0] };
  let plan = 'village', suivi = null, secousse = 0, cible = PLANS.village, raideur = 9;
  function viser() {
    if (plan === 'suivre') { const g = gens.get(suivi); if (g) cible = [borner(g.x, -3.6, 3.6), g.y * 0.9, g.z, 112, 1085, 0.36]; return cible; }
    if (plan === 'lieu' && suivi) { const c = coins[suivi]; if (c) cible = [borner(c.x, -3.4, 3.4), c.y, c.z + 0.3, 116, 1075, 0.36]; return cible; }
    if (plan === 'maison' && suivi != null) { const c = chezEux[suivi]; cible = [borner(c.x, -3.4, 3.4), c.y, c.z + 0.6, 112, 1080, 0.36]; return cible; }
    if (plan === 'lampe' && suivi != null) { const c = perches[suivi]; cible = [borner(c.x, -3, 3), c.y, c.z, 130, 1060, 0.34]; return cible; }
    return (cible = PLANS[plan] || PLANS.village);
  }
  function placer() {
    const [x, y, z, k, cy, p] = cam.x, D = FOCALE / k;
    const sx = Math.sin(temps * 0.19) * 0.07, sy = Math.sin(temps * 0.27 + 1) * 0.04 + Math.sin(temps * 83) * secousse * 0.25;
    camera.position.set(x + sx, y + Math.sin(p) * D + sy, z + Math.cos(p) * D);
    camera.rotation.set(-p, 0, 0);
    if (L) camera.setViewOffset(L, H, 0, (-(cy - 960) * H) / 1920, L, H);
    // (les plans de coupe suivent la distance : elle va de 27 à 80 m)
    const pres = Math.max(4, D - 24), loin = D + 75;
    if (Math.abs(camera.near - pres) > 0.5 || Math.abs(camera.far - loin) > 1) { camera.near = pres; camera.far = loin; camera.updateProjectionMatrix(); }
  }
  function bougerCamera(dt) {
    const c = viser(), fr = 2 * Math.sqrt(raideur) * 0.93;
    for (let n = 0, h = dt / 2; n < 2; n++) for (let i = 0; i < 6; i++) { cam.v[i] += ((c[i] - cam.x[i]) * raideur - cam.v[i] * fr) * h; cam.x[i] += cam.v[i] * h; }
    placer();
  }

  // ================ L'heure et la saison
  let heureV = 0, heureX = 0, nuitX = 0, saisonV = 0;
  const saisonX = [0, 0, 1], tc = new THREE.Color(), couleursC = [0, 1, 2].map((i) => new THREE.Color(SAISON[0].colline[i]));
  function peindre(dt) {
    let i = 0;
    while (i < HEURES.length - 2 && heureX > HEURES[i + 1].t) i++;
    const A = HEURES[i], B = HEURES[i + 1], f = borner((heureX - A.t) / (B.t - A.t), 0, 1), mel = (c, k) => c.set(A[k]).lerp(tc.set(B[k]), f);
    mel(ambiance.color, 'haut'); mel(ambiance.groundColor, 'bas'); ambiance.intensity = melange(A.amb, B.amb, f);
    mel(soleil.color, 'soleil'); soleil.intensity = melange(A.force, B.force, f);
    mel(scene.background, 'ciel'); mel(bandeCiel.material.color, 'ciel2');
    const S = SAISON[saisonV], k = melange(A.k, B.k, f), voile = mel(new THREE.Color(), 'voile'), vite = Math.min(1, dt * 0.9);
    S.v.forEach((v, n) => { saisonX[n] += borner(v - saisonX[n], -vite, vite); });
    mats.saisons.value.set(...saisonX);
    collines.forEach((m, n) => { couleursC[n].lerp(tc.set(S.colline[n]), vite); m.material.color.copy(couleursC[n]).lerp(voile, k); });
    nuitX = Math.min(lisse(0.4, 0.55, heureX), 1 - lisse(0.86, 0.97, heureX));
    mats.lueur.value = nuitX * 0.62;
    const hiver = saisonX[2];
    MAT_EAU.color.set('#7fc0c8').lerp(tc.set('#cfe2ea'), hiver * 0.75); MAT_RIZIERE.color.set('#9cc6b8').lerp(tc.set('#e6eef4'), hiver * 0.9);
  }

  // ================ À chaque image
  const ressort = (o, vise, dt, k = 120, c = 11) => { for (let n = 0, h = dt / 2; n < 2; n++) { o.v += ((vise - o.t) * k - o.v * c) * h; o.t += o.v * h; } };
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
    for (const g of [...gens.values()]) {
      let marche = 0, cap = g.capV, vise = null, allure = 2.4;
      if (g.etat === 'file') { vise = [GUICHET[0] + PAS * g.rang - (g.rang ? 0.35 : 0), GUICHET[1] + (g.rang ? (g.rang % 2 ? 0.12 : -0.08) : 0)]; allure = 3.2; }
      else if (g.etat === 'saute') {
        g.saut += dt / 0.62;
        const p = g.place, f = Math.min(1, g.saut), [x0, y0, z0] = g.elan;
        g.x = melange(x0, p.x, f); g.z = melange(z0, p.z, f); g.y = melange(y0, p.y, f) + Math.sin(f * PI) * 0.85;
        cap = Math.atan2(p.x - x0, p.z - z0);
        if (f >= 1) { g.y = p.y; arriver(g); if (g.v.metier === 'onsen') lancer(12, p.x, p.y + 0.5, p.z + 0.2, ['#e6f4f2', '#bfe3dc'], 0.7); }
      } else if (g.route.length) {
        vise = g.route[0]; allure = g.place?.vite || (g.presse ? 4.6 : 3.1);
        if (g.ronde && !g.place?.vite) allure = 0.95;
      }
      if (vise) {
        const dx = vise[0] - g.x, dz = vise[1] - g.z, d = Math.hypot(dx, dz), dernier = g.etat === 'file' || (g.route.length === 1 && !g.ronde);
        if (d < (dernier ? 0.04 : 0.22)) {
          if (g.etat !== 'file') {
            g.route.shift();
            if (!g.route.length) {
              if (g.etat === 'part') { enlever(g.v.cle); continue; }
              if (g.ronde) g.route = g.ronde === 'village' ? [...RONDE, ...RONDE.slice(0, -1).reverse()].map((p) => p.slice()) : g.ronde.map((p) => p.slice());
              else if (g.place?.y != null && g.etat === 'route') { g.etat = 'saute'; g.saut = 0; g.elan = [g.x, g.y, g.z]; }
              else if (g.etat === 'route') arriver(g);
            }
          }
          g.vitesse *= Math.exp(-dt * 10);
        } else {
          const v = dernier ? Math.min(allure, 0.5 + d * 3.4) : allure;
          g.vitesse += (v - g.vitesse) * Math.min(1, dt * 8);
          const k = Math.min(1, (g.vitesse * dt) / d); g.x += dx * k; g.z += dz * k; cap = Math.atan2(dx, dz); marche = g.vitesse;
        }
        g.y = sol(g.x, g.z);
        if (g.proche && g.etat === 'route') { const p = g.place, [x1, z1] = p.ronde ? g.route.at(-1) || [g.x, g.z] : [p.x, p.z]; if (Math.hypot(x1 - g.x, z1 - g.z) < 2.9) { const f = g.proche; g.proche = null; f(); } }
        if (g.etat === 'file' && !marche) cap = g.rang === 0 ? 1.15 : 1.35;
      } else if (g.etat !== 'saute') g.vitesse = 0;
      let e = cap - g.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); g.cap += e * Math.min(1, dt * 9);
      g.joie = Math.max(0, g.joie - dt); g.danse = Math.max(0, g.danse - dt); g.entre = Math.max(0, g.entre - dt * 2.5);
      const enFete = fete > 0 && g.etat === 'poste', fou = g.danse > 0 || enFete;
      const saut = g.joie > 0 ? Math.abs(Math.sin((temps + g.decale) * 7.5)) * 0.24 : fou ? Math.abs(Math.sin((temps + (enFete ? 0 : g.decale)) * 5.5)) * 0.15 : 0;
      g.saute = saut;
      g.objet.position.set(g.x, g.y + saut, g.z);
      g.objet.rotation.y = g.cap + (fou && !marche ? Math.sin((temps + (enFete ? 0 : g.decale)) * 2.75) * 0.7 : 0);
      g.objet.scale.setScalar(TAILLE * (1 - g.entre ** 3) * (g.v.maitre ? 1.08 : 1));
      g.perso.animer(dt, marche, temps + g.decale, false);
      const m = g.membres;
      if (m) {
        if (fou && !marche) { const u = (temps + (enFete ? 0 : g.decale)) * 5.5; m.d.rotation.set(-2.5 + Math.sin(u) * 0.35, 0, -0.35); m.g.rotation.set(-2.5 - Math.sin(u) * 0.35, 0, 0.35); }
        else if (g.etat === 'poste' && GESTE[g.v.metier]) GESTE[g.v.metier](m, temps + g.decale, g);
      }
    }
  }
  /** Il est à son poste : il prend sa pose, et son coin s'anime. */
  function arriver(g) {
    g.etat = 'poste'; g.route = []; g.capV = g.place?.cap ?? 0; g.v.poste = true; g.vitesse = 0;
    refaire(g);
    if (g.place?.ronde) { g.ronde = g.place.ronde; g.route = g.ronde === 'village' ? [[g.x, g.z]] : g.ronde.map((p) => p.slice()); }
    const f = g.quand, f2 = g.proche; g.quand = g.proche = null; f2?.(); f?.();
  }
  function bougerChats(dt) {
    const garde = PLACES.chats.some((p) => p.qui);
    chats.forEach((c, i) => {
      const gardien = garde && i < 2; // (le troisième préfère la porte)
      c.attend -= dt;
      if (c.attend < 0) { const l = gardien || Math.random() < 0.4 ? COIN_CHATS : PARTOUT.filter(([x, z]) => Math.abs(sol(x, z) - sol(c.x, c.z)) < 0.2); const p = l[Math.floor(Math.random() * l.length)]; if (p && Math.abs(sol(...p) - sol(c.x, c.z)) < 0.2) [c.cx, c.cz] = p; else if (gardien) [c.x, c.z, c.cx, c.cz] = [...COIN_CHATS[i], ...COIN_CHATS[i]]; c.attend = 4 + Math.random() * 9; }
      const dx = c.cx - c.x, dz = c.cz - c.z, d = Math.hypot(dx, dz), v = d > 0.05 ? 0.85 : 0;
      c.v += (v - c.v) * Math.min(1, dt * 5);
      if (d > 0.05) { c.x += (dx / d) * Math.min(d, c.v * dt); c.z += (dz / d) * Math.min(d, c.v * dt); let e = Math.atan2(dx, dz) - c.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); c.cap += e * Math.min(1, dt * 6); }
      c.g.position.set(c.x, sol(c.x, c.z) + Math.abs(Math.sin(temps * 9 + i)) * 0.03 * c.v + (fete > 0 ? Math.abs(Math.sin(temps * 6 + i)) * 0.14 : 0), c.z);
      c.g.rotation.y = c.cap; c.queue.rotation.z = Math.sin(temps * 2.1 + i * 2) * 0.4; c.corps.rotation.x = c.v < 0.1 ? -0.12 : 0;
    });
  }
  function bougerAir(dt) {
    bougerFeux(dt);
    let oui = false;
    morceaux.forEach((c, i) => {
      if (c.t > 5) return;
      oui = true;
      c.t += dt; c.vy = Math.max(-1.3, c.vy - 4.4 * dt); c.vx *= 1 - dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      confs.setMatrixAt(i, c.t > 5 ? mat4.makeScale(0, 0, 0) : mat4.compose(vp.set(c.x, c.y, c.z), quat.setFromEuler(eul.set(c.t * c.r, c.t * 3, c.r)), vs.setScalar(1)));
    });
    if (oui) confs.instanceMatrix.needsUpdate = true;
    // ce qui tombe du ciel, dans une boîte autour de ce que regarde la caméra
    const sorte = SAISON[saisonV].chute, [cx, cy, cz, k] = cam.x, lg = 1200 / k, hg = 1500 / k, luc = sorte === 'lucioles', taille = (sorte === 'neige' ? 0.8 : sorte === 'petales' ? 0.95 : 1.1) * (luc ? nuitX * 0.6 : 1);
    chute.visible = taille > 0.02;
    if (!chute.visible) return;
    flocons.forEach((f, i) => {
      f.y -= (dt * f.v * (luc ? 0.03 : sorte === 'neige' ? 0.85 : 0.55)) / hg; if (f.y < 0) { f.y += 1; f.x = (f.x * 7.3 + 0.37) % 1; }
      const s = luc && i > 60 ? 0 : taille * (luc ? 0.5 + 0.5 * Math.sin(temps * 2 + f.p) : 1);
      const x = cx + (f.x - 0.5) * lg * 1.25 + Math.sin(temps * 0.8 + f.p) * 0.35, z = cz + 2 - f.z * (luc ? 10 : 12), y = luc ? sol(x, z) + 0.4 + f.y * 1.4 : cy - 1 + f.y * hg;
      chute.setMatrixAt(i, mat4.compose(vp.set(x, y, z), sorte === 'neige' || luc ? camera.quaternion : quat.setFromEuler(eul.set(temps * 1.4 + f.p, temps + f.p * 2, f.p)), vs.set(s, s * (sorte === 'neige' || luc ? 1 : 0.7), s)));
    });
    chute.instanceMatrix.needsUpdate = true;
    // la vapeur
    let n = 0;
    for (const [x, y, z, force, c] of vapeurs) for (let q = 0; q < 4 && n < NV; q++) {
      if (c.t < 0.5) continue;
      const u = (temps * 0.23 + q / 4 + x * 0.37) % 1, s = Math.sin(u * PI) * (0.7 + 0.5 * force) * c.t;
      bouffees.setMatrixAt(n++, mat4.compose(vp.set(x + Math.sin(temps * 0.6 + q * 2 + x) * 0.14 * (0.4 + u), y + u * 1.15 * (0.5 + 0.5 * force), z), camera.quaternion, vs.set(Math.max(0.001, s * 1.25), Math.max(0.001, s), 1)));
    }
    bouffees.material.color.set('#fdfaf2').lerp(tc.set('#8f9ac6'), nuitX * 0.8); bouffees.count = n; if (n) bouffees.instanceMatrix.needsUpdate = true;
  }
  function teindreChute() { const l = TEINTES[SAISON[saisonV].chute]; for (let i = 0; i < NT; i++) chute.setColorAt(i, coul.set(l[i % l.length])); chute.instanceColor.needsUpdate = true; }
  teindreChute();
  function avancer(dt, vrai) {
    temps += dt;
    mats.vent.ventTemps.value = temps;
    heureX += (heureV - heureX) * Math.min(1, vrai * 0.9);
    peindre(vrai);
    secousse = Math.max(0, secousse - dt * 0.4); fete = Math.max(0, fete - vrai);
    bougerGens(dt);
    bougerCamera(vrai);
    camera.updateMatrixWorld();
    animerChef(dt, vrai);
    bougerChats(dt);
    bougerAir(dt);
    roue.rotation.z = -temps * 0.7 * (1 - saisonX[2] * 0.75);
    chuteEau.scale.set(1 + Math.sin(temps * 23) * 0.05, 1, 1);
    for (const m of eaux) { const u = (temps * 0.28 + m.userData.ph) % 1; m.scale.setScalar(0.1 + m.userData.r * u); m.visible = saisonX[2] < 0.6 || m.parent !== scene; }
    for (const id in coins) {
      const c = coins[id];
      if (c.ouvert) { ressort(c, 1, vrai); if (c.g) { c.g.visible = c.t > 0.02; const s = Math.max(0.001, c.t); c.g.scale.set(1 + (1 - s) * 0.25, s, 1 + (1 - s) * 0.25); } }
      const q = borner(1 - c.t, 0, 1); c.p.visible = q > 0.02; c.p.scale.setScalar(Math.max(0.001, q));
    }
    for (const c of [...perches, ...chezEux]) if (c.qui || c.t > 0.01) { ressort(c, c.qui ? 1 : 0, vrai, c.qui ? 120 : 60, c.qui ? 11 : 16); c.g.visible = c.t > 0.02; c.g.scale.setScalar(Math.max(0.001, c.t)); }
    for (const c of perches) if (c.g.visible) c.g.rotation.z = Math.sin(temps * 1.3 + c.x * 3) * 0.02;
    if (fete > 0 && Math.random() < dt * 9) { const x = cam.x[0] + (Math.random() - 0.5) * 8; lancer(7, x, cam.x[1] + 4 + Math.random() * 2, cam.x[2] + (Math.random() - 0.3) * 4); }
    soleil.position.set(melange(-9, 10, lisse(0.3, 0.7, heureX)), 17, 11);
    mats.ecran.value.set(L * pr, H * pr);
    const gros = melange(0.62, 1, lisse(62, 150, cam.x[3]));
    mats.epaisseurs.perso.value = style.trait.perso * pr * (L / 1080) * 1.05 * gros;
    mats.epaisseurs.decor.value = style.trait.px * pr * (L / 1080) * 1.05 * gros;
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
  // ---- Le portrait de quelqu'un qui n'a pas de photo : dessiné une fois, gardé en image
  const portraits = new Map();
  function portrait(v) {
    const id = `${v.cle}|${v.metier || ''}|${v.tenue || ''}|${v.bete || ''}`;
    if (portraits.has(id)) return portraits.get(id);
    const C = 160, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(22, 1, 0.1, 20), cible2 = new THREE.WebGLRenderTarget(C, C, { samples: 4 }), { perso, bete, haut } = creerHabitant({ ...v, poste: false });
    s.background = new THREE.Color('#d9ccab');
    const l = new THREE.DirectionalLight('#fff1d8', 2.1); l.position.set(-2, 3, 4);
    s.add(new THREE.HemisphereLight('#e2ecff', '#ecdcb8', 2), l, perso.objet);
    perso.animer(0.016, 0, 0, false); perso.objet.rotation.y = 0.28;
    const y = bete ? haut * 0.62 : haut * 0.76; c.position.set(0, y, bete ? 2.7 : 2.5); c.lookAt(0, y, 0);
    const a = mats.epaisseurs.perso.value, n = mats.lueur.value;
    mats.ecran.value.set(C, C); mats.epaisseurs.perso.value = 1.6; mats.lueur.value = 0;
    rendu.setRenderTarget(cible2); rendu.render(s, c);
    const px = new Uint8Array(C * C * 4); rendu.readRenderTargetPixels(cible2, 0, 0, C, C, px);
    rendu.setRenderTarget(null); mats.epaisseurs.perso.value = a; mats.lueur.value = n; cible2.dispose(); jeter(perso.objet);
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
    mesurer, toile, portrait, rendu, scene, camera, avancer, coins, places: PLACES,
    montrer(oui) { visible = oui; },
    /** La file devant la porte : [{ cle, bete, tenue… }], le premier est devant Bunbuku. */
    file(liste) {
      const cles = new Set(liste.map((v) => v.cle));
      for (const g of [...gens.values()]) if (g.etat === 'file' && !cles.has(g.v.cle)) { g.etat = 'part'; g.route = [[ENTREE[0], ENTREE[1] + 0.5]]; }
      liste.forEach((v, i) => {
        let g = gens.get(v.cle);
        if (g && g.etat === 'part') { g.etat = 'file'; g.route = []; }
        if (g && g.etat !== 'file') return;
        if (!g) { g = mettre(v, Math.min(ENTREE[0], GUICHET[0] + PAS * (i + 2)), ENTREE[1]); g.entre = 0; }
        g.rang = i;
      });
    },
    present: (cle) => gens.has(cle), ou: (cle) => gens.get(cle)?.etat,
    devant: (cle) => { const g = gens.get(cle); return !!g && g.etat === 'file' && g.rang === 0 && Math.hypot(g.x - GUICHET[0], g.z - GUICHET[1]) < 0.35; },
    /** Il enfile sa tenue de travail (v.metier), dans une poignée de confettis. */
    habiller(v) { const g = gens.get(v.cle); if (!g) return; g.v = { ...v }; refaire(g); g.joie = 0.9; lancer(16, g.x, g.y + 0.9, g.z + 0.35, ['#f4efe6', '#e8b941', '#b23a26'], 0.8); },
    /** Il entre dans le village et marche jusqu'à son poste ; quand : appelé à l'arrivée ; proche : un peu avant. presse : il court. */
    installer(v, quand = null, presse = false, proche = null) {
      const g = gens.get(v.cle) || mettre(v, ...PORTE), p = reserver(g, v.metier);
      g.v = v; g.n = ++numero; g.etat = 'route'; g.quand = quand; g.proche = proche; g.presse = presse; g.ronde = null; g.rang = -1;
      const [x1, z1] = p.ronde ? (p.ronde === 'village' ? [0.35, -1.2] : p.ronde[0]) : p.de || [p.x, p.z];
      const dehors = g.z > PORTE[1];
      g.route = dehors ? [[0, 2.35], ...chemin(0, 2.3, x1, z1)] : chemin(g.x, g.z, x1, z1);
    },
    /** Remis à son poste d'un coup (au démarrage, d'après la mémoire du jour). */
    poser(v) { const p = PLACES[v.metier]?.find((q) => !q.qui); if (!p || gens.has(v.cle)) return false; const g = mettre({ ...v, poste: true }, p.ronde ? 0.1 : p.x, p.ronde ? 0.4 : p.z, p.cap ?? 0); p.qui = v.cle; g.place = p; g.n = ++numero; g.entre = 0; if (p.y != null) g.y = p.y; arriver(g); return true; },
    enlever, rentrer(cle) { const g = gens.get(cle); if (g && g.etat !== 'file') rentrer(g); },
    /** Il quitte la file et repart (la personne est partie, ou on l'a retirée). */
    renvoyer(cle) { const g = gens.get(cle); if (g && g.etat === 'file') { g.etat = 'part'; g.route = [[ENTREE[0], ENTREE[1] + 0.5]]; } },
    preparer: batir,
    /** Derrière le rideau : tous les ateliers, les lanternes et les maisons, montrés une fois (leurs formes partent à la carte graphique). */
    repeter(oui) { for (const id in coins) if (coins[id].g && !coins[id].ouvert) { coins[id].g.visible = oui; coins[id].g.scale.setScalar(1); } for (const c of [...perches, ...chezEux]) if (!c.qui) { c.g.visible = oui; c.g.scale.setScalar(1); } },
    rhabiller(v) { const g = gens.get(v.cle); if (!g) return; g.v = { ...v, poste: g.v.poste }; refaire(g); },
    promouvoir(v) { const g = gens.get(v.cle); if (g) { g.v = { ...v, poste: g.v.poste }; lancer(30, g.x, g.y + 1.1, g.z + 0.3, ['#e8b941', '#fff3c4', '#b23a26']); } },
    echelle: () => cam.x[3],
    ouvrir(id, tout_de_suite = false) { const c = batir(id); if (c.ouvert) return; c.ouvert = true; if (tout_de_suite) { c.t = 1; c.v = 0; } else { secousse = 0.12; lancer(34, c.x, c.y + 0.6, c.z + 0.5, ['#d8c8a2', '#f4efe6', '#e8b941', '#b23a26']); } },
    ouvert: (id) => !!coins[id]?.ouvert,
    joie(cle, s = 1) { const g = gens.get(cle); if (g) g.joie = s; }, danser(cle, s = 5) { const g = gens.get(cle); if (g) g.danse = s; },
    toutLeMonde(quoi, s = 3) { for (const g of gens.values()) if (g.etat === 'poste') g[quoi] = s; },
    saluer(cle) { const g = gens.get(cle); g?.perso.saluer?.(); if (g) g.joie = 0.5; },
    cadrer(p, qui = null, r = 9) { plan = p; suivi = qui; raideur = r; }, sauterA(p, qui = null) { plan = p; suivi = qui; cam.x = viser().slice(); cam.v = [0, 0, 0, 0, 0, 0]; },
    saison(i, vite = false) { saisonV = i; teindreChute(); if (vite) { SAISON[i].v.forEach((v, n) => { saisonX[n] = v; }); couleursC.forEach((c, n) => c.set(SAISON[i].colline[n])); } else { for (let k = 0; k < 5; k++) lancer(24, cam.x[0] + (k - 2) * 2, cam.x[1] + 3, cam.x[2] - 1, TEINTES[SAISON[i].chute === 'lucioles' ? 'petales' : SAISON[i].chute]); } },
    heure(t, vite = false) { heureV = t; if (vite) heureX = t; },
    secouer(f) { secousse = f; },
    confettis(n = 60) { for (let i = 0; i < 4; i++) lancer(n / 4, cam.x[0] + (i - 1.5) * 1.9, cam.x[1] + 2.4, cam.x[2] + 0.6); },
    etincelles(cle) { const g = gens.get(cle); if (g) lancer(12, g.x, g.y + 1, g.z + 0.3, ['#e8b941', '#f4efe6'], 0.7); },
    fete(s) { fete = s; },
    /** Un feu d'artifice, là où on le verra : sous le panneau, au-dessus des toits (en fractions de l'écran). */
    feu() {
      const n = tir++ % tirs.length, c = FEUX[tir % FEUX.length], p = new THREE.Vector3((0.16 + Math.random() * 0.68) * 2 - 1, 1 - (0.405 + Math.random() * 0.05) * 2, 0.5).unproject(camera).sub(camera.position), k = (-4 - camera.position.z) / p.z;
      Object.assign(tirs[n], { x: camera.position.x + p.x * k, y: camera.position.y + p.y * k, z: -4, r: 2 + Math.random() * 0.7, t: 0 });
      for (let i = 0; i < PAR_FEU; i++) feux.setColorAt(n * PAR_FEU + i, coul.set(c[i % 4 === 0 ? 1 : 0]));
      feux.instanceColor.needsUpdate = true;
    },
    /** Les places libres d'un métier (un compagnon laisse la sienne). */
    libres: (id) => PLACES[id].filter((p) => !p.qui || gens.get(p.qui)?.v.bete).length,
    /** Les lanternes des abonnés (les clés, la plus récente en dernier) ; les maisons à un nom. */
    lanternes(liste) { perches.forEach((c, i) => { c.qui = liste[i] || null; }); },
    maisons(liste) { chezEux.forEach((c, i) => { c.qui = liste[i] || null; }); },
    parler(s) { parle = s; }, voix(f) { voix = f; },
    geste(...noms) { const l = noms.filter((n) => GESTES[n]); if (l.length) geste = { nom: l.shift(), suite: l, t: 0 }; },
    bouche() { return ecran(BUREAU[0] - 0.12, 0.16 + 1.5, BUREAU[2]); },
    /** Où sont les têtes à l'écran, en pixels de la toile. */
    tetes: () => [...gens.values()].filter((g) => g.etat !== 'part').map((g) => ({ cle: g.v.cle, v: g.v, n: g.n || 0, etat: g.etat, rang: g.rang, bouge: g.vitesse > 0.4, ...ecran(g.x, g.y + (g.haut + (g.v.metier === 'ninja' ? 0.05 : 0)) * TAILLE + (g.joie > 0 ? 0.1 : 0), g.z) })),
    tetesLampes: () => perches.filter((c) => c.qui && c.t > 0.5).map((c) => ({ v: c.qui, ...ecran(c.x + 0.26, c.y + 1.27, c.z + 0.2) })),
    tetesMaisons: () => chezEux.filter((c) => c.qui && c.t > 0.5).map((c) => ({ v: c.qui, ...ecran(c.x, c.y + 1.1, c.z + 0.95) })),
    coin: (id) => { const c = coins[id]; return { ...ecran(c.x, c.y + 0.95, c.z), ouvert: !!c.ouvert }; },
    outils: { THREE, mats, style, ctx, gens, cam },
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
