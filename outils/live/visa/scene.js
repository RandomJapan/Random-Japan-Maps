// ================================================================
//  Le guichet en 3D du live « Visa for Japan » (2026-12-12) : Bunbuku derrière son comptoir, et la file des voyageurs.
//  Les personnages sont ceux de la balade (site/balade/personnages.js), dessinés avec sa matière et son trait d'encre ;
//  le comptoir est fait avec l'atelier de la carte (site/modeles3d.js). La toile est transparente : la carte du Japon
//  se voit autour, le guichet est posé devant comme une petite scène de théâtre.
//
//  creerScene(toile) → { mesurer(), appeler(voyageur), attendre(liste), parler(oui), tamponner(ok), accepter(), refuser(),
//    fete(), tete(qui) (la place d'une tête à l'écran, pour les étiquettes), montrer(oui) }
// ================================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';
import { ateliers } from '/modeles3d.js';
import { creerStyle, matieresStyle } from '/balade/styles.js';
import { creerPersonnage, creerCompagnon, creerMarchand, COMPAGNONS, COMPAGNONS_SECRETS } from '/balade/personnages.js';

const PI = Math.PI;
const BETES = [...COMPAGNONS, ...COMPAGNONS_SECRETS];
// Les places (mètres) : le voyageur devant le comptoir, la file qui recule derrière lui, la sortie à droite derrière Bunbuku
const GUICHET = [-0.62, 1.0], PAS = [-0.88, -0.22], ENTREE = [-5.6, -0.9], SORTIE = [4.4, -1.4], DEHORS = [-5.8, 1.9];
const FILE = 3; // voyageurs montrés derrière celui du guichet

// ---- L'allure d'un voyageur, tirée de son pseudo : toujours la même pour la même personne
const PEAUX = ['#ffdcbc', '#f2c9a8', '#e8bf98', '#d9a77e', '#b98158', '#8f5f3f'];
const CHEVEUX = ['#2a2228', '#3a2a22', '#5a3a2a', '#8a5a34', '#c8a46a', '#d8b878', '#a8452e', '#8a8478'];
const HAUTS = ['#e8583e', '#4a8aa8', '#e8b23a', '#5f9e58', '#f29ab0', '#2f5aa0', '#b86a8a', '#f4efe6', '#e8913a', '#6a5a9a', '#3a7a6a', '#c8402c'];
const BASC = ['#3d5a8f', '#4a4a56', '#c9b48a', '#5a5650', '#2a2a34', '#7a5a3a'];
const COIFFURES = ['court', 'court', 'queue', 'chignon', 'nattes', 'court'];

function graineDe(texte) {
  let h = 2166136261;
  for (const c of String(texte)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
export function allureDe(pseudo) {
  const r = graineDe(pseudo), p = (l) => l[Math.floor(r() * l.length)];
  const haut = p(HAUTS), c2 = p(HAUTS), bas = p(BASC);
  const chapeau = p([null, null, { sorte: 'casquette', c: c2, c2: '#f4f0e6' }, { sorte: 'bob', c: '#c9b48a' }, { sorte: 'soleil', c: '#fff0cf', c2 },
    { sorte: 'bonnet', c: c2, c2: '#f4f2ea' }, { sorte: 'bandeau', c: '#f3ead8' }, { sorte: 'sugegasa', c: '#e6c87a', c2: '#c9a65a' }]);
  return {
    taille: 0.96 + r() * 0.16, peau: p(PEAUX), cheveux: p(CHEVEUX), coiffure: p(COIFFURES), chapeau, haut,
    manches: p(['courtes', 'longues', 'longues']), bas: { sorte: p(['pantalon', 'pantalon', 'short', 'jupe']), c: bas },
    chaussures: p(['#ffffff', '#d8452e', '#3a3236']), semelle: '#3a3236',
    ...(r() < 0.55 ? { sac: { sorte: 'dos', c: p(HAUTS), c2: '#5a3a2a' } } : {}), ...(r() < 0.3 ? { echarpe: c2 } : {}),
    ...(r() < 0.35 ? { appareil: true } : {}), ...(r() < 0.18 ? { lunettes: true } : {}),
  };
}

export function creerScene(toile) {
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance' });
  rendu.setClearColor(0x000000, 0);
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 60);
  camera.position.set(-0.3, 2.35, 9.2);
  camera.lookAt(-0.3, 0.92, 0);

  const style = creerStyle({});
  const mats = matieresStyle(THREE, style);
  mats.epaisseurs.perso.value = style.trait.perso;
  const maillage = ({ geometrie }, ombre = true, trait = true) => {
    lisser(geometrie);
    const g = new THREE.Group(), corps = new THREE.Mesh(geometrie, mats.corpsPerso);
    corps.castShadow = ombre;
    g.add(corps);
    if (trait && mats.traitPerso) g.add(new THREE.Mesh(geometrie, mats.traitPerso));
    return g;
  };
  const atelier = ateliers(THREE, style.repeindre, style.matieres);
  const ctx = { THREE, atelier, P: style.palette, peinture: style.peinture, maillage };

  scene.add(new THREE.HemisphereLight('#e2ecff', '#ecdcb8', 2.0));
  const soleil = new THREE.DirectionalLight('#fff1d8', 2.1);
  soleil.position.set(-4, 7, 6);
  soleil.castShadow = true;
  soleil.shadow.mapSize.setScalar(2048);
  Object.assign(soleil.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 22 });
  soleil.shadow.bias = -0.0006;
  soleil.shadow.normalBias = 0.03;
  soleil.shadow.radius = 3;
  scene.add(soleil);

  // ---- Le décor : une estrade de bois, le comptoir, son petit toit et son enseigne, deux lanternes
  const BOIS = '#b8875a', BOIS2 = '#a87848', FONCE = '#6a4a30', ROUGE = '#b23a26', PAPIER = '#f3ead8', LAITON = '#e8b941';
  const sol = maillage(atelier()
    .boite(11.4, 0.16, 3.1, BOIS, { x: -0.5, y: -0.085, z: 0.1, teinte: (x, y, z) => (Math.floor((z + 4) / 0.31) % 2 ? BOIS : BOIS2) })
    .boite(11.5, 0.1, 0.07, FONCE, { x: -0.5, y: -0.09, z: 1.66 })
    .fin(0, false), false);
  sol.traverse((m) => { m.receiveShadow = true; });
  scene.add(sol);
  const D = atelier()
    // le comptoir : son coffre, ses panneaux, le plateau ; de biais, face au voyageur
    .boite(1.34, 0.6, 0.5, BOIS2, { x: 0.62, y: 0.3, z: 0.72 })
    .boite(1.2, 0.4, 0.02, ROUGE, { x: 0.62, y: 0.3, z: 0.975 })
    .boite(1.5, 0.06, 0.62, FONCE, { x: 0.62, y: 0.63, z: 0.72 });
  // sur le plateau : le tampon et son encreur, une pile de formulaires, la sonnette de laiton
  D.boite(0.2, 0.035, 0.14, '#2f2a2c', { x: 0.28, y: 0.678, z: 0.84 }).boite(0.16, 0.012, 0.1, '#c8372d', { x: 0.28, y: 0.7, z: 0.84, trait: false })
    .boite(0.24, 0.05, 0.3, PAPIER, { x: 1.1, y: 0.685, z: 0.78, ry: 0.12 }).boite(0.23, 0.04, 0.29, '#fffaf0', { x: 1.1, y: 0.73, z: 0.78, ry: -0.06 })
    .cylindre(0.075, 0.085, 0.02, 14, FONCE, { x: -0.02, y: 0.67, z: 0.86 }).ovale(0.066, LAITON, { x: -0.02, y: 0.69, z: 0.86, sy: 0.75 }, 12);
  // les deux poteaux, le toit d'auvent, l'enseigne « 入国審査 » (le contrôle des entrées) par-dessus
  for (const x of [-0.16, 1.42]) D.cylindre(0.045, 0.05, 2.1, 8, ROUGE, { x, y: 1.05, z: 0.36 });
  D.pignon(2.15, 0.26, 1.0, '#5a4a40', { x: 0.63, y: 2.06, z: 0.42 })
    .boite(2.2, 0.06, 1.04, FONCE, { x: 0.63, y: 2.06, z: 0.42 })
    .boite(1.26, 0.3, 0.05, FONCE, { x: 0.63, y: 1.87, z: 0.96 });
  // la corde rouge de la file, sur ses potelets de laiton
  for (const [x, z] of [[-1.35, 1.42], [-2.75, 1.2], [-4.15, 0.98]]) D.cylindre(0.022, 0.022, 0.62, 8, LAITON, { x, y: 0.31, z }).cylindre(0.1, 0.11, 0.03, 12, LAITON, { x, y: 0.015, z }).boule(0.04, LAITON, { x, y: 0.64, z }, 1);
  for (const [x0, z0, x1, z1] of [[-1.35, 1.42, -2.75, 1.2], [-2.75, 1.2, -4.15, 0.98]]) {
    const pt = (f) => [x0 + (x1 - x0) * f, 0.6 - 0.2 * 4 * f * (1 - f) * 0.8, z0 + (z1 - z0) * f];
    for (let k = 0; k < 6; k++) D.baton(pt(k / 6), pt((k + 1) / 6), 0.02, '#b23a26', 6);
  }
  scene.add(maillage(D.fin(0, false)));
  // l'enseigne : écrite sur une toile (Zen Antique, la police de la carte)
  const ecrit = document.createElement('canvas');
  ecrit.width = 768; ecrit.height = 160;
  const tex = new THREE.CanvasTexture(ecrit);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const peindreEnseigne = () => {
    const c = ecrit.getContext('2d');
    c.fillStyle = PAPIER; c.fillRect(0, 0, 768, 160);
    c.fillStyle = '#35251a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '112px "Zen Antique", "Noto Serif JP", serif';
    c.fillText('入国審査', 384, 86);
    tex.needsUpdate = true;
  };
  peindreEnseigne();
  document.fonts?.load('112px "Zen Antique"', '入国審査').then(peindreEnseigne).catch(() => {});
  const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.25), new THREE.MeshBasicMaterial({ map: tex }));
  enseigne.position.set(0.63, 1.87, 0.989);
  scene.add(enseigne);

  // ---- Bunbuku, sur un petit tabouret derrière le comptoir ; son bras droit tient le tampon
  const bunbuku = creerMarchand(ctx);
  bunbuku.objet.position.set(0.62, 0.22, 0.12);
  bunbuku.objet.rotation.y = -0.3;
  scene.add(bunbuku.objet);
  const tampon = maillage(atelier().cylindre(0.035, 0.03, 0.14, 10, '#6a4a30', { y: 0.11 }).boule(0.045, '#6a4a30', { y: 0.2 }, 1).boite(0.17, 0.06, 0.12, '#8a2f20', { y: 0.03 }).fin(0, false));
  tampon.position.set(0.28, 0.71, 0.84);
  scene.add(tampon);

  // ---- Les voyageurs
  const gens = []; // { cle, objet, animer, saluer, x, z, cx, cz, cap, vitesse, puis, haut, joie }
  function fabriquer(v) {
    const bete = BETES.includes(v.bete);
    const p = bete ? creerCompagnon(ctx, v.bete) : creerPersonnage(ctx, v.tenue || allureDe(v.cle));
    const g = { cle: v.cle, nom: v.nom, perso: p, objet: p.objet, bete, x: ENTREE[0], z: ENTREE[1], cx: ENTREE[0], cz: ENTREE[1], cap: PI / 2, capVoulu: PI / 2, vitesse: 0, puis: null, haut: bete ? 0.95 : 1.42 * (v.tenue?.taille || 1.03), joie: 0, decale: Math.random() * 9 };
    if (bete) p.objet.scale.setScalar(1.25);
    p.objet.position.set(g.x, 0, g.z);
    scene.add(p.objet);
    gens.push(g);
    return g;
  }
  function enlever(g) {
    scene.remove(g.objet);
    g.objet.traverse((m) => m.geometry?.dispose()); // (les matières sont communes à tous)
    const i = gens.indexOf(g);
    if (i >= 0) gens.splice(i, 1);
  }
  const trouver = (cle) => gens.find((g) => g.cle === cle);
  const aller = (g, x, z, puis = null) => { g.cx = x; g.cz = z; g.puis = puis; };
  let auGuichet = null;

  // ---- Le geste du tampon, la parole, la fête
  let coup = 0, surCoup = null, parle = 0, fete = 0, visible = true;
  const confettis = [];
  const matConf = ['#b23a26', '#e8b941', '#1d5652', '#f4efe6', '#f29ab0'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const geoConf = new THREE.PlaneGeometry(0.07, 0.045);
  function lancerConfettis(n, x, y, z) {
    for (let k = 0; k < n && confettis.length < 260; k++) {
      const m = new THREE.Mesh(geoConf, matConf[k % matConf.length]);
      m.position.set(x, y, z);
      scene.add(m);
      const a = Math.random() * 2 * PI, f = 0.6 + Math.random() * 1.5;
      confettis.push({ m, vx: Math.cos(a) * f, vy: 2.2 + Math.random() * 2, vz: Math.sin(a) * f * 0.5, t: 0, r: Math.random() * 8 - 4 });
    }
  }

  let L = 0, H = 0;
  function mesurer() {
    const r = toile.getBoundingClientRect(), pr = Math.min(devicePixelRatio || 1, 2);
    if (!r.width || (r.width === L && r.height === H)) return;
    L = r.width; H = r.height;
    rendu.setPixelRatio(pr);
    rendu.setSize(L, H, false);
    camera.aspect = L / H;
    camera.updateProjectionMatrix();
    mats.ecran.value.set(L * pr, H * pr);
    mats.epaisseurs.perso.value = style.trait.perso * pr * (H / 620);
  }

  const v3 = new THREE.Vector3();
  let avant = performance.now(), temps = 0;
  function image(m) {
    requestAnimationFrame(image);
    const dt = Math.min(0.05, (m - avant) / 1000);
    avant = m;
    if (!visible || !L) return;
    temps += dt;
    bunbuku.animer(dt, temps, auGuichet ? -0.55 : 0);
    // il parle : le corps rebondit un peu ; le tampon monte, puis s'abat
    parle = Math.max(0, parle - dt);
    bunbuku.objet.position.y = 0.22 + (parle > 0 ? Math.abs(Math.sin(temps * 11)) * 0.028 : 0);
    if (coup > 0) {
      const avantCoup = coup;
      coup = Math.max(0, coup - dt / 0.62);
      const f = 1 - coup; // 0 → 1 : il monte jusqu'à 0,6, s'abat à 0,75, reste, revient
      const h = f < 0.6 ? Math.sin((f / 0.6) * (PI / 2)) : f < 0.75 ? 1 - (f - 0.6) / 0.15 : 0;
      tampon.position.set(0.28 - 0.14 * Math.min(1, f * 2) * (1 - Math.max(0, f - 0.85) / 0.15), 0.71 + 0.62 * h, 0.84 + 0.05 * h);
      tampon.rotation.z = 0.25 * h;
      if (1 - avantCoup < 0.75 && f >= 0.75) { surCoup?.(); surCoup = null; }
    }
    for (const g of [...gens]) {
      const dx = g.cx - g.x, dz = g.cz - g.z, d = Math.hypot(dx, dz);
      const voulue = d < 0.02 ? 0 : Math.min(g.puis === 'sortir' ? 3.4 : 2.7, 0.35 + d * 3);
      g.vitesse += (voulue - g.vitesse) * Math.min(1, dt * 8);
      if (d > 0.02) {
        const k = Math.min(1, (g.vitesse * dt) / d);
        g.x += dx * k; g.z += dz * k;
        g.capVoulu = Math.atan2(dx, dz);
      } else {
        if (g.puis) { enlever(g); continue; }
        g.capVoulu = g === auGuichet ? 1.0 : 1.15;
      }
      let e = g.capVoulu - g.cap;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      g.cap += e * Math.min(1, dt * 9);
      g.joie = Math.max(0, g.joie - dt);
      const saut = g.joie > 0 || fete > 0 ? Math.abs(Math.sin((temps + g.decale) * 7.5)) * 0.16 : 0;
      g.objet.position.set(g.x, saut, g.z);
      g.objet.rotation.y = g.cap + (fete > 0 ? Math.sin((temps + g.decale) * 3.6) * 0.5 : 0);
      if (g.bete) g.perso.animer(dt, d > 0.02 ? g.vitesse : 0, temps, false); else g.perso.animer(dt, d > 0.02 ? g.vitesse : 0, temps + g.decale);
    }
    if (fete > 0) { fete = Math.max(0, fete - dt); if (Math.random() < dt * 14) lancerConfettis(5, -3.5 + Math.random() * 6, 2.0, 0.4); }
    for (let i = confettis.length - 1; i >= 0; i--) {
      const c = confettis[i];
      c.t += dt; c.vy -= 4.4 * dt; c.vx *= 1 - dt; c.vy = Math.max(c.vy, -1.5);
      c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt;
      c.m.rotation.set(c.t * c.r, c.t * 3, c.r);
      if (c.m.position.y < 0.01 || c.t > 5) { scene.remove(c.m); confettis.splice(i, 1); }
    }
    rendu.render(scene, camera);
  }
  mesurer();
  addEventListener('resize', mesurer);
  requestAnimationFrame(image);

  return {
    mesurer, toile,
    montrer(oui) { visible = oui; },
    /** La file derrière le guichet : les premiers de la liste [{ cle, nom, tenue?, bete? }]. */
    attendre(liste) {
      const voulus = liste.slice(0, FILE);
      for (const g of [...gens]) if (g !== auGuichet && !g.puis && !voulus.some((v) => v.cle === g.cle)) aller(g, ...DEHORS, 'partir');
      voulus.forEach((v, k) => {
        const g = trouver(v.cle) || fabriquer(v);
        if (g === auGuichet) return;
        aller(g, GUICHET[0] + PAS[0] * (k + 1) - 0.15, GUICHET[1] + PAS[1] * (k + 1));
      });
    },
    /** Le voyageur suivant s'avance au guichet. */
    appeler(v) {
      const g = trouver(v.cle) || fabriquer(v);
      auGuichet = g;
      aller(g, ...GUICHET);
    },
    saluer() { auGuichet?.perso.saluer?.(); bunbuku.saluer(); },
    parler(s) { parle = s; },
    /** Le coup de tampon ; rappelle quand il touche le papier. */
    tamponner(auChoc) { coup = 1; surCoup = auChoc; },
    accepter() { if (!auGuichet) return; auGuichet.joie = 0.9; lancerConfettis(46, auGuichet.x, 1.5, auGuichet.z); },
    /** Il passe le guichet (accepté), ou fait demi-tour (refusé). */
    sortir(ok) { if (!auGuichet) return; const g = auGuichet; auGuichet = null; if (ok) aller(g, SORTIE[0], SORTIE[1], 'sortir'); else aller(g, ...DEHORS, 'sortir'); },
    fete(s = 7) { fete = s; },
    /** Où sont les têtes à l'écran : [{ cle, nom, x, y, guichet }] en pixels de la toile. */
    tetes() {
      return gens.filter((g) => !g.puis).map((g) => {
        v3.set(g.x, g.haut + (g.joie > 0 ? 0.1 : 0), g.z).project(camera);
        return { cle: g.cle, nom: g.nom, x: ((v3.x + 1) / 2) * L, y: ((1 - v3.y) / 2) * H, guichet: g === auGuichet };
      });
    },
    bouche() { v3.set(0.5, 1.5, 0.3).project(camera); return { x: ((v3.x + 1) / 2) * L, y: ((1 - v3.y) / 2) * H }; },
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
