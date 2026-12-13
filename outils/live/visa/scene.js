// ================================================================
//  La scène en 3D du live « Visa for Japan » (2026-12-12, refaite deux fois le 2026-12-13) : Bunbuku dans sa maison de garde, la
//  file des voyageurs sur la route, et le chemin que prennent ceux qui sont acceptés, sur une île posée dans la mer de la carte
//  (decor.js). La toile couvre tout l'écran du live et elle est transparente : rien n'encadre la scène. Les personnages sont ceux
//  de la balade (site/balade/personnages.js), dessinés avec sa matière et son trait d'encre ; les mots magiques sont dans
//  magie.js, l'arrivée au lieu dans arrivee.js, les tenues des cadeaux dans cadeaux.js.
//
//  creerScene(toile) → { mesurer(), appeler(voyageur), attendre(liste), parler(s), voix(f), geste(nom), tamponner(auChoc), accepter(),
//    sortir(ok), cadrer(plan), coupDeZoom(), bateau(voyageur), garde(voyageur | null), reagir(sorte), fete(), panneau(d),
//    tetes() (la place des têtes à l'écran, pour les photos et les noms), bouche(), montrer(oui), magie (magie.js), outils }
// ================================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';
import { ateliers } from '/modeles3d.js';
import { creerStyle, matieresStyle } from '/balade/styles.js';
import { creerPersonnage, creerCompagnon, creerMarchand, COMPAGNONS, COMPAGNONS_SECRETS } from '/balade/personnages.js';
import { construireDecor, CHEMIN, MX, MER } from './decor.js';
import { TENUES, habiller } from './cadeaux.js';
import { creerMagie } from './magie.js';

const PI = Math.PI;
export const BETES = [...COMPAGNONS, ...COMPAGNONS_SECRETS];
// Les places (mètres) : le voyageur devant le comptoir, la file qui recule derrière lui sur la route, par où l'on arrive et
// par où repart un refusé (decor.js a le reste : la porte, le chemin)
const GUICHET = [0.14, 1.3], PAS = [-0.9, -0.03], ENTREE = [-4.9, 1.0], DEHORS = [-5.3, 1.7];
const FILE = 3; // voyageurs montrés derrière celui du guichet
const BUNBUKU = [MX, 0.2, 0.06];
const COTE = [2.16, 0, 1.52]; // où se tient Bunbuku quand un donateur a pris sa place
// La caméra : une longue focale, un peu plongeante ; ce qu'elle vise se trouve à (540, CENTRE_Y) dans la colonne de 1080 × 1920
const FOCALE = 2379, CENTRE_Y = 1120, VISE = [-0.3, 1.0, 0], LOIN = 14.8, PENTE = 0.332;
/** Les plans : décalage de ce qu'on vise (m) et distance (1 : le plan large). */
const PLANS = { large: [0, 0, 1], parle: [0.06, 0.0, 0.975], tampon: [0.2, -0.05, 0.93], depart: [-0.22, 0.34, 0.94], panneau: [-0.62, 0.3, 0.9], mer: [0, -0.18, 1.02] };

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
  const haut = p(HAUTS), c2 = p(HAUTS), bas = p(BASC), peau = p(PEAUX);
  const cheveux = p(PEAUX.indexOf(peau) > 3 ? CHEVEUX.slice(0, 3) : CHEVEUX); // (des cheveux clairs sur une peau mate se lisaient comme une ombre)
  const chapeau = p([null, null, { sorte: 'casquette', c: c2, c2: '#f4f0e6' }, { sorte: 'bob', c: '#c9b48a' }, { sorte: 'soleil', c: '#fff0cf', c2 },
    { sorte: 'bonnet', c: c2, c2: '#f4f2ea' }, { sorte: 'bandeau', c: '#f3ead8' }, { sorte: 'sugegasa', c: '#e6c87a', c2: '#c9a65a' }]);
  return {
    taille: 0.96 + r() * 0.16, peau, cheveux, coiffure: p(COIFFURES), chapeau, haut,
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
  const camera = new THREE.PerspectiveCamera((2 * Math.atan(960 / FOCALE) * 180) / PI, 1080 / 1920, 0.5, 70);
  const placerCamera = (dx = 0, dy = 0, k = 1) => {
    camera.position.set(VISE[0] + dx, VISE[1] + dy + Math.sin(PENTE) * LOIN * k, VISE[2] + Math.cos(PENTE) * LOIN * k);
    camera.lookAt(VISE[0] + dx, VISE[1] + dy, VISE[2]);
  };
  placerCamera();
  camera.updateMatrixWorld();

  const style = creerStyle({});
  const mats = matieresStyle(THREE, style);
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

  const ciel = new THREE.HemisphereLight('#e2ecff', '#ecdcb8', 2.0), soleil = new THREE.DirectionalLight('#fff1d8', 2.1);
  soleil.position.set(-4.5, 8, 6.5);
  soleil.castShadow = true;
  soleil.shadow.mapSize.setScalar(2048);
  Object.assign(soleil.shadow.camera, { left: -8, right: 7, top: 8, bottom: -6, near: 1, far: 28 });
  soleil.shadow.bias = -0.0006;
  soleil.shadow.normalBias = 0.03;
  soleil.shadow.radius = 3;
  scene.add(ciel, soleil);

  const decor = construireDecor({ ...ctx, maillage: maillageDe(mats.corps, mats.trait, mats.profondeur) }, scene, (px, py, loin) => {
    const face = camera.quaternion.clone(), point = new THREE.Vector3((px / FOCALE) * loin, (py / FOCALE) * loin, -loin).applyQuaternion(face).add(camera.position);
    return { point, taille: loin / FOCALE, face };
  });

  // ---- Bunbuku, sur le plancher de sa maison, derrière le comptoir ; son bras droit tient le tampon
  const bunbuku = creerMarchand(ctx);
  bunbuku.objet.position.set(...BUNBUKU);
  const CAP = -0.36;
  bunbuku.objet.rotation.y = CAP;
  scene.add(bunbuku.objet);
  // (personnages.js, creerMarchand : le corps, le ventre, le bras au livre de comptes, celui au saké, la tête)
  const corpsB = bunbuku.objet.children[0], [, , brasLivre, brasSake, teteB] = corpsB.children;
  // sa bouche s'ouvre avec sa voix : une petite forme sombre sous le museau, et la langue
  const gueule = new THREE.Group();
  {
    const trou = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: '#4a1f1c' })), langue = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: '#d9737a' }));
    trou.scale.set(1.15, 1, 0.5); langue.position.set(0, -0.02, 0.012); langue.scale.set(1.1, 0.7, 0.5);
    gueule.add(trou, langue); gueule.position.set(0, -0.006, 0.252); gueule.visible = false;
    teteB.add(gueule);
  }
  const TAMPON = [MX - 0.4, 0.73, 0.9];
  const tampon = ctx.maillage(atelier().cylindre(0.035, 0.03, 0.14, 10, '#6a4a30', { y: 0.11 }).boule(0.045, '#6a4a30', { y: 0.2 }, 1).boite(0.17, 0.06, 0.12, '#8a2f20', { y: 0.03 }).fin(0, false));
  tampon.position.set(...TAMPON);
  scene.add(tampon);

  // ---- Les voyageurs
  const ALLURE = 1.28; // tout ce qui bouge sur l'île va un peu plus vite que la vraie vie (2026-12-13, le propriétaire : « les animations un peu plus rapides aussi »)
  const gens = []; // { cle, objet, animer, saluer, x, z, cx, cz, cap, vitesse, route (points à suivre), puis, haut, joie }
  /** Le personnage d'un voyageur ; pose : 'drapeau' (le bras levé, pour l'arrivée au lieu). */
  function creerVoyageur(v, pose = null) {
    if (v.bete === 'bunbuku') return { perso: creerMarchand(ctx), bete: true, haut: 1.28 }; // (son portrait, dans la liste des cadeaux)
    const bete = BETES.includes(v.bete), T = typeof v.tenue === 'string' ? { ...allureDe(v.cle), sac: null, appareil: false, echarpe: null, ...TENUES[v.tenue].T } : v.tenue || allureDe(v.cle);
    const perso = bete ? creerCompagnon(ctx, v.bete) : creerPersonnage(ctx, pose ? { ...T, pose } : T);
    if (bete) perso.objet.scale.setScalar(1.25);
    else if (typeof v.tenue === 'string') habiller(ctx, perso, v.tenue);
    // la pose « drapeau » de la balade tient le fanion d'une guide : ici la main lève le mât d'arrivee.js, le fanion rentre dans la main
    if (!bete && pose) {
      perso.objet.traverse(({ geometry: g }) => {
        if (!g || g.computeBoundingBox() || g.boundingBox.min.y > -1) return;
        const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) if (q.getY(i) < -0.5) q.setXYZ(i, 0, -0.3, 0.02);
        q.needsUpdate = true;
      });
    }
    return { perso, bete, haut: bete ? 0.95 : 1.42 * (T.taille || 1.03) + ({ samourai: 0.24, tengu: 0.06, kimono: 0.04 }[v.tenue] || 0) };
  }
  function fabriquer(v) {
    const { perso, bete, haut } = creerVoyageur(v);
    const g = { cle: v.cle, nom: v.nom, espece: v.bete, tenue: v.tenue, perso, objet: perso.objet, bete, haut, x: ENTREE[0], z: ENTREE[1], cx: ENTREE[0], cz: ENTREE[1], cap: PI / 2, capVoulu: PI / 2, vitesse: 0, route: [], puis: null, joie: 0, decale: Math.random() * 9 };
    g.objet.position.set(g.x, 0, g.z);
    scene.add(g.objet);
    gens.push(g);
    return g;
  }
  function jeter(objet) {
    objet.removeFromParent();
    objet.traverse((m) => m.geometry?.dispose()); // (les matières sont communes à tous)
  }
  function enlever(g) {
    jeter(g.objet);
    const i = gens.indexOf(g);
    if (i >= 0) gens.splice(i, 1);
  }
  const trouver = (cle) => gens.find((g) => g.cle === cle && !g.puis);
  const aller = (g, x, z, puis = null) => { g.cx = x; g.cz = z; g.puis = puis; g.route = []; };
  let auGuichet = null;

  // ---- Le geste du tampon, la parole, la fête
  let coup = 0, surCoup = null, parle = 0, fete = 0, visible = true, secousse = 0, nuitVoulue = 0, nuit = 0;
  let voix = null, ouverture = 0, geste = null, poste = 0; // sa voix (0 à 1), sa bouche ; poste : 0 derrière le comptoir, 1 à côté (un donateur a sa place)
  // la caméra : trois ressorts (x, y, distance), un coup de zoom qui s'amortit, et une respiration lente
  const cam = { vise: [0, 0, 1], x: [0, 0, 1], v: [0, 0, 0], coup: 0 };
  function bougerCamera(dt) {
    for (let n = 0, h = dt / 2; n < 2; n++) for (let i = 0; i < 3; i++) { cam.v[i] += ((cam.vise[i] - cam.x[i]) * 26 - cam.v[i] * 8.6) * h; cam.x[i] += cam.v[i] * h; }
    cam.coup = Math.max(0, cam.coup - dt * 3.2);
    const c = cam.coup * cam.coup * 0.055;
    placerCamera(cam.x[0] + Math.sin(temps * 0.23) * 0.07 + Math.sin(temps * 71) * secousse * 0.35, cam.x[1] + Math.sin(temps * 0.31 + 1) * 0.035 + Math.sin(temps * 83) * secousse * 0.5, cam.x[2] * (1 + Math.sin(temps * 0.17 + 2) * 0.006) - c);
  }
  /** Les gestes de Bunbuku : nom → (f de 0 à 1, temps) ; ils s'ajoutent à ses mouvements de la balade. */
  const doux = (f, a = 0.2) => Math.min(1, f / a) * Math.min(1, (1 - f) / a);
  const GESTES = {
    salut: [1.7, (f, t) => { const k = doux(f); brasLivre.rotation.x = -0.25 - 2.3 * k; brasLivre.rotation.z = -0.35 - (0.25 + Math.sin(t * 13) * 0.3) * k; }],
    montre: [2.0, (f, t) => { const k = doux(f); brasLivre.rotation.x = -0.25 - 1.35 * k + Math.sin(t * 9) * 0.1 * k; brasLivre.rotation.z = -0.35 + 0.1 * k; corpsB.rotation.x += 0.12 * k; }],
    oui: [1.1, (f) => { teteB.rotation.x += Math.sin(f * PI * 5) * 0.22 * doux(f); }],
    non: [1.2, (f) => { teteB.rotation.y += Math.sin(f * PI * 6) * 0.42 * doux(f); }],
    rit: [1.5, (f, t) => { const k = doux(f); corpsB.position.y = Math.abs(Math.sin(t * 15)) * 0.045 * k; corpsB.rotation.x -= 0.14 * k; teteB.rotation.x -= 0.18 * k; }],
    pense: [1.8, (f) => { const k = doux(f); teteB.rotation.z = 0.24 * k; brasLivre.rotation.x = -0.25 - 1.9 * k; brasLivre.rotation.z = -0.35 + 0.75 * k; }],
    oh: [0.9, (f) => { corpsB.position.y = Math.sin(Math.min(1, f * 1.6) * PI) * 0.16; const k = doux(f); brasLivre.rotation.z = -0.35 - 0.9 * k; brasSake.rotation.z = 0.35 + 0.9 * k; }],
    lit: [1.4, (f) => { teteB.rotation.x += 0.34 * doux(f); }],
  };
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

  let L = 0, H = 0, pr = 1;
  function mesurer() {
    const r = toile.getBoundingClientRect();
    const l = toile.clientWidth || r.width, h = toile.clientHeight || r.height;
    pr = Math.min(devicePixelRatio || 1, 2);
    if (!l || (l === L && h === H)) return;
    L = l; H = h;
    camera.setViewOffset(L, H, 0, (-(CENTRE_Y - 960) * H) / 1920, L, H); // (ce qu'on vise n'est pas au milieu de l'écran, mais plus bas)
    rendu.setPixelRatio(pr);
    rendu.setSize(L, H, false);
    camera.aspect = L / H;
    camera.updateProjectionMatrix();
  }

  const v3 = new THREE.Vector3();
  let avant = performance.now(), temps = 0;
  const magie = creerMagie({
    THREE, ctx, atelier, scene, camera, decor, bunbuku, gens, jeter, creerVoyageur, lancerConfettis, MX, MER,
    secouer: (f) => { secousse = Math.max(secousse, f); },
    nuit: (v) => { nuitVoulue = v; toile.parentElement?.classList.toggle('nuit', v > 0.5); },
    fete: (s) => { fete = s; }, auGuichet: () => auGuichet, BUNBUKU, enPoste: () => poste < 0.5, choc: () => surChoc?.(),
  });
  let surChoc = null; // (visa.js : le bruit d'un choc, sumo ou daruma)

  /** Bunbuku : sa respiration de la balade, puis sa bouche et son corps qui suivent sa voix, et le geste du moment. */
  function animerBunbuku(dt, vrai) {
    bunbuku.animer(dt, temps, auGuichet ? (poste > 0.5 ? -0.75 : -0.5) : 0);
    corpsB.position.y = 0; teteB.rotation.z = 0;
    brasLivre.rotation.set(-0.25, 0, -0.35); brasSake.rotation.z = 0.35;
    parle = Math.max(0, parle - vrai); // (sa voix, elle, ne suit pas l'allure)
    const force = parle > 0 ? (voix ? voix() : 0.35 + 0.35 * Math.sin(temps * 21) * Math.sin(temps * 7.3)) : 0;
    ouverture += (force - ouverture) * Math.min(1, dt * 26);
    gueule.visible = ouverture > 0.05;
    gueule.scale.set(0.75 + ouverture * 0.5, 0.15 + ouverture * 1.15, 1);
    teteB.rotation.x -= ouverture * 0.13;
    teteB.rotation.z = Math.sin(temps * 2.9) * 0.05 * Math.min(1, parle * 3);
    if (parle > 0 && !geste) { brasLivre.rotation.x -= 0.25 + ouverture * 0.55; brasLivre.rotation.z -= ouverture * 0.2; }
    if (geste) {
      geste.t += dt;
      const [d, f] = GESTES[geste.nom];
      if (geste.t >= d) geste = geste.suite.length ? { nom: geste.suite.shift(), suite: geste.suite, t: 0 } : null; else f(geste.t / d, temps);
    }
    const saut = ouverture * 0.03 + (fete > 0 ? Math.abs(Math.sin(temps * 6.5)) * 0.09 : 0);
    bunbuku.objet.position.set(poste > 0.5 ? COTE[0] : BUNBUKU[0], (poste > 0.5 ? COTE[1] : BUNBUKU[1]) + saut, poste > 0.5 ? COTE[2] : BUNBUKU[2]);
    bunbuku.objet.rotation.set(0, poste > 0.5 ? -0.5 : CAP, fete > 0 ? Math.sin(temps * 3.25) * 0.1 : 0);
    if (chef) {
      chef.perso.animer(dt, 0, temps + 2, false);
      chef.perso.objet.position.y = BUNBUKU[1] + 0.06 + (fete > 0 ? Math.abs(Math.sin(temps * 6.5)) * 0.09 : 0) + (coup > 0 ? Math.sin(coup * PI) * 0.06 : 0);
    }
  }
  // ---- Le donateur qui a pris la place de Bunbuku derrière le comptoir ; Bunbuku se tient à côté
  let chef = null;
  function garde(v) {
    if (chef) { jeter(chef.perso.objet); chef = null; }
    if (v) {
      const { perso, bete, haut } = creerVoyageur(v);
      perso.objet.position.set(BUNBUKU[0], BUNBUKU[1] + 0.06, BUNBUKU[2] + 0.04);
      perso.objet.rotation.y = CAP;
      scene.add(perso.objet);
      chef = { v, perso, bete, haut };
    }
    poste = v ? 1 : 0;
    magie.fumee(BUNBUKU[0], 0.6, 0.5, 14, 0.42, 0.9);
    if (v) magie.fumee(COTE[0], 0.4, COTE[2], 10, 0.34, 0.8);
  }
  // ---- Ceux qui arrivent sur le live passent en barque devant l'île, et saluent
  const barques = [];
  let coque = null;
  function bateau(v) {
    if (barques.length > 3) return false;
    coque ||= atelier()
      .piece(new THREE.BoxGeometry(1.7, 0.34, 0.62, 12, 3, 4), '#a5713f', { y: 0.12, deformer: (x, y, z) => { const t = Math.abs(x) / 0.85, bas = (0.17 - y) / 0.34; return [x * (1 - 0.1 * bas), y + 0.2 * t ** 3, z * (1 - 0.72 * t ** 2.4) * (1 - 0.28 * bas)]; } })
      .piece(new THREE.BoxGeometry(1.5, 0.02, 0.46, 8, 1, 2), '#7d5730', { y: 0.285, deformer: (x, y, z) => [x, y + 0.16 * (Math.abs(x) / 0.75) ** 3, z * (1 - 0.7 * (Math.abs(x) / 0.75) ** 2.4)], trait: false })
      .boite(0.07, 0.05, 0.5, '#6a4a30', { x: -0.42, y: 0.31 }).boite(0.07, 0.05, 0.5, '#6a4a30', { x: 0.42, y: 0.31 })
      .cylindre(0.018, 0.02, 0.62, 6, '#c9b26a', { x: -0.6, y: 0.62 }).ovale(0.095, '#c8402c', { x: -0.6, y: 0.86, sy: 1.15, sorte: 'lumiere' }, 12).fin(0, false);
    const o = new THREE.Group(), { perso, bete, haut } = creerVoyageur(v);
    o.add(ctx.maillage(coque));
    perso.objet.position.set(0.02, 0.28, 0);
    perso.objet.rotation.y = 0.25;
    o.add(perso.objet);
    o.scale.setScalar(0.66);
    // l'écume derrière la coque
    const sillage = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#f2f4ea', transparent: true, opacity: 0.75, depthWrite: false }));
    sillage.rotation.x = -PI / 2; sillage.position.set(-1.35, 0.01, 0); sillage.scale.set(1.2, 0.07, 1);
    o.add(sillage);
    scene.add(o);
    const devant = barques.reduce((m, b) => Math.min(m, b.x), 9);
    barques.push({ v, o, perso, bete, haut, x: Math.min(-3.9, devant - 1.5), t: 0, salue: false, z: 3.0 });
    return true;
  }
  function animerBarques(dt) {
    for (const b of [...barques]) {
      b.t += dt;
      b.x += dt * (0.95 + 0.25 * Math.sin(b.t * 2.2));
      b.o.position.set(b.x, MER + Math.sin(temps * 2.3 + b.t) * 0.025, b.z);
      b.o.rotation.set(Math.sin(temps * 1.9) * 0.04, 0, Math.sin(temps * 1.5 + 1) * 0.045);
      if (b.x > -1.6 && !b.salue) { b.salue = true; b.perso.saluer?.(); b.joie = 1.6; }
      b.joie = Math.max(0, (b.joie || 0) - dt);
      b.perso.objet.position.y = 0.28 + (b.joie > 0 ? Math.abs(Math.sin(temps * 8)) * 0.16 : 0);
      b.perso.animer(dt, 0, temps, false);
      if (b.x > 3.9) { b.o.traverse((m) => { if (m.geometry && m.geometry !== coque.geometrie) m.geometry.dispose(); }); b.o.removeFromParent(); barques.splice(barques.indexOf(b), 1); }
    }
  }
  // ---- De temps en temps, quelqu'un dans la file s'occupe : il fait signe à la caméra, sautille, regarde derrière lui
  let ennui = 3;
  function occuperLaFile(dt) {
    ennui -= dt;
    if (ennui > 0) return;
    ennui = 2.2 + Math.random() * 3;
    const l = gens.filter((g) => g !== auGuichet && !g.puis && g.vitesse < 0.1);
    if (!l.length) return;
    const g = l[Math.floor(Math.random() * l.length)], k = Math.random();
    g.distrait = 1.5 + Math.random();
    g.capDistrait = k < 0.6 ? 0.15 : k < 0.8 ? -0.7 : 1.15;
    if (k < 0.45) g.perso.saluer?.(); else if (k > 0.75) g.joie = 0.8;
  }

  function image(m) {
    requestAnimationFrame(image);
    const vrai = Math.min(0.05, (m - avant) / 1000), dt = vrai * ALLURE;
    avant = m;
    if (!visible || !L) return;
    temps += dt;
    mats.vent.ventTemps.value = temps;
    decor.image(dt, temps, nuit);
    animerBunbuku(dt, vrai);
    if (coup > 0) {
      const avantCoup = coup;
      coup = Math.max(0, coup - dt / 0.62);
      const f = 1 - coup; // 0 → 1 : il monte jusqu'à 0,6, s'abat à 0,75, reste, revient
      const h = f < 0.6 ? Math.sin((f / 0.6) * (PI / 2)) : f < 0.75 ? 1 - (f - 0.6) / 0.15 : 0;
      tampon.position.set(TAMPON[0] - 0.14 * Math.min(1, f * 2) * (1 - Math.max(0, f - 0.85) / 0.15), TAMPON[1] + 0.62 * h, TAMPON[2] + 0.05 * h);
      tampon.rotation.z = 0.25 * h;
      if (1 - avantCoup < 0.75 && f >= 0.75) { surCoup?.(); surCoup = null; }
    }
    for (const g of [...gens]) {
      const dx = g.cx - g.x, dz = g.cz - g.z, d = Math.hypot(dx, dz), enRoute = g.route.length > 0;
      const voulue = d < 0.02 ? 0 : g.puis === 'partir' ? (g.allure || 3.6) : Math.min(g.puis ? 3.2 : 2.7, 0.35 + d * 3);
      g.vitesse += (voulue - g.vitesse) * Math.min(1, dt * 8);
      if (enRoute && d < 0.22) { [g.cx, g.cz] = g.route.shift(); } else if (d > 0.02) {
        const k = Math.min(1, (g.vitesse * dt) / d);
        g.x += dx * k; g.z += dz * k;
        g.capVoulu = Math.atan2(dx, dz);
      } else {
        if (g.puis) { enlever(g); continue; }
        g.distrait = Math.max(0, (g.distrait || 0) - dt);
        g.capVoulu = g === auGuichet ? 1.0 : g.distrait > 0 ? g.capDistrait : 1.1;
      }
      let e = g.capVoulu - g.cap;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      g.cap += e * Math.min(1, dt * 9);
      g.joie = Math.max(0, g.joie - dt);
      g.peur = Math.max(0, (g.peur || 0) - dt);
      g.bond = Math.max(0, (g.bond || 0) - dt / 0.42); // (un grand saut, d'un coup : le sumo frappe le sol)
      const danse = fete > 0 && !g.puis;
      const saut = Math.max(g.joie > 0 || danse ? Math.abs(Math.sin((temps + g.decale) * 7.5)) * 0.16 : 0, Math.sin(g.bond * PI) * 0.42);
      g.objet.position.set(g.x + (g.peur > 0 ? Math.sin(temps * 46 + g.decale) * 0.018 : 0), decor.hauteur(g.x, g.z) + saut, g.z);
      g.objet.rotation.y = g.cap + (danse ? Math.sin((temps + g.decale) * 3.6) * 0.5 : 0);
      g.perso.animer(dt, d > 0.02 || enRoute ? g.vitesse : 0, g.bete ? temps : temps + g.decale, false);
    }
    if (fete > 0) { fete = Math.max(0, fete - vrai); if (Math.random() < dt * 14) lancerConfettis(5, -3.2 + Math.random() * 6, 2.6, 0.9); }
    for (let i = confettis.length - 1; i >= 0; i--) {
      const c = confettis[i];
      c.t += dt; c.vy -= 4.4 * dt; c.vx *= 1 - dt; c.vy = Math.max(c.vy, -1.5);
      c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt;
      c.m.rotation.set(c.t * c.r, c.t * 3, c.r);
      if (c.m.position.y < (c.m.position.z > 2.6 ? MER : 0.01) || c.t > 5) { scene.remove(c.m); confettis.splice(i, 1); }
    }
    magie.image(vrai, temps); // (les mots magiques gardent leur durée : leurs bruits sont réglés dessus)
    // la nuit tombe quand un mot magique la demande : les lanternes s'allument (styles.js, lueur)
    nuit += (nuitVoulue - nuit) * Math.min(1, dt * 3);
    mats.lueur.value = nuit;
    ciel.intensity = 2.0 - 0.75 * nuit; soleil.intensity = 2.1 - 1.55 * nuit;
    ciel.color.set('#e2ecff').lerp(v3c.set('#8fa6e8'), nuit); soleil.color.set('#fff1d8').lerp(v3c.set('#b8c8ff'), nuit);
    secousse = Math.max(0, secousse - dt * 0.35);
    bougerCamera(dt);
    animerBarques(dt);
    occuperLaFile(dt);
    mats.ecran.value.set(L * pr, H * pr);
    mats.epaisseurs.perso.value = style.trait.perso * pr * (L / 1080) * 1.2;
    mats.epaisseurs.decor.value = style.trait.px * pr * (L / 1080) * 1.2;
    rendu.render(scene, camera);
  }
  const v3c = new THREE.Color();
  mesurer();
  addEventListener('resize', mesurer);
  requestAnimationFrame(image);

  const ecran = (x, y, z) => { v3.set(x, y, z).project(camera); return { x: ((v3.x + 1) / 2) * L, y: ((1 - v3.y) / 2) * H }; };
  return {
    mesurer, toile, magie,
    outils: { THREE, mats, style, creerVoyageur, jeter, ctx },
    montrer(oui) { visible = oui; },
    /** La file derrière le guichet : les premiers de la liste [{ cle, nom, tenue?, bete? }]. */
    attendre(liste) {
      const voulus = liste.slice(0, FILE);
      for (const g of [...gens]) if (g !== auGuichet && !g.puis && !voulus.some((v) => v.cle === g.cle)) aller(g, ...DEHORS, 'sortir');
      voulus.forEach((v, k) => {
        const g = trouver(v.cle) || fabriquer(v);
        if (g === auGuichet) return;
        aller(g, GUICHET[0] + PAS[0] * (k + 1) - 0.12, GUICHET[1] + PAS[1] * (k + 1));
      });
    },
    /** Le voyageur suivant s'avance au guichet. */
    appeler(v) {
      const g = trouver(v.cle) || fabriquer(v);
      auGuichet = g;
      aller(g, ...GUICHET);
      decor.porte(false);
    },
    /** Il change de tenue là où il est, dans un nuage de fumée. */
    rhabiller(v) {
      const g = trouver(v.cle);
      if (!g || g.tenue === v.tenue) return false;
      const { perso, haut } = creerVoyageur(v), { position, rotation } = g.objet;
      perso.objet.position.copy(position); perso.objet.rotation.copy(rotation);
      jeter(g.objet);
      Object.assign(g, { perso, objet: perso.objet, haut, tenue: v.tenue, joie: 1.2 });
      scene.add(g.objet);
      magie.fumee(g.x, 0.6, g.z + 0.3, 14, 0.42, 0.9);
      return true;
    },
    /** Dessine une fois ces voyageurs, puis les range (avant l'ouverture : leurs matières sont prêtes quand un costume sort). */
    echauffer(liste) {
      const l = liste.map((v, i) => { const { perso } = creerVoyageur(v); perso.objet.position.set(-1.6 + i * 0.6, 0, 1.6); perso.animer(0.016, 0, 0, false); scene.add(perso.objet); return perso.objet; });
      rendu.render(scene, camera);
      l.forEach(jeter);
    },
    /** Derrière le rideau : chaque mot magique, une barque, la fumée et les confettis passent une fois, en accéléré. Leurs matières
     *  se fabriquaient sinon au moment où ils arrivaient (des arrêts de 60 à 110 ms : le propriétaire les a vus). pause(ms) : attendre. */
    async repeter(pause) {
      const figer = visible;
      visible = false; // (la boucle s'arrête : c'est nous qui faisons avancer le temps)
      const jouer = (s, pas = 12) => { for (let t = 0, i = 0; t < s; t += 0.05, i++) { magie.image(0.05, temps += 0.05); decor.image(0.05, temps, 0); animerBarques(0.05); if (i % pas === 2) rendu.render(scene, camera); } };
      bateau({ cle: 'repetition', nom: '' });
      lancerConfettis(5, 0, 1.5, 1);
      jouer(0.6, 4);
      for (const b of barques.splice(0)) { b.o.traverse((m) => { if (m.geometry && m.geometry !== coque.geometrie) m.geometry.dispose(); }); b.o.removeFromParent(); }
      for (const c of confettis.splice(0)) scene.remove(c.m);
      magie.petit('grue', 1); magie.petit('koban', 1); magie.fumee(0, 0.6, 1, 4, 0.3, 0.8);
      jouer(9, 24);
      for (const id of magie.mots) { magie.jouer(id); jouer(14); await pause(0); }
      nuitVoulue = nuit = 0; secousse = 0; fete = 0; geste = null;
      decor.neiger(0); for (let i = 0; i < 120; i++) decor.image(0.05, temps += 0.05, 0); // (la neige du sol a fondu)
      visible = figer;
    },
    present: (cle) => !!trouver(cle),
    saluer() { auGuichet?.perso.saluer?.(); bunbuku.saluer(); },
    parler(s) { parle = s; },
    /** Sa voix : une fonction qui donne sa force (0 à 1) à chaque image ; null : la bouche bouge toute seule. */
    voix(f) { voix = f; },
    /** Un geste de Bunbuku, ou plusieurs à la suite : salut, montre, oui, non, rit, pense, oh, lit. */
    geste(...noms) { const l = noms.filter((n) => GESTES[n]); if (l.length) geste = { nom: l.shift(), suite: l, t: 0 }; },
    cadrer(plan) { cam.vise = PLANS[plan] || PLANS.large; },
    coupDeZoom(f = 1) { cam.coup = f; },
    panneau: (d) => decor.panneau(d),
    bateau, garde,
    gardien: () => chef?.v || null,
    /** La file réagit : 'rire' (on sautille), 'oh' (on tremble), 'saut'. */
    reagir(sorte, sauf = null) { for (const g of gens) if (!g.puis && g !== auGuichet && g.cle !== sauf) { if (sorte === 'oh') g.peur = 0.7; else if (sorte === 'rire') g.joie = 0.5 + Math.random() * 0.5; else g.bond = 1; } },
    /** Le coup de tampon ; rappelle quand il touche le papier. */
    tamponner(auChoc) { coup = 1; surCoup = auChoc; },
    accepter() { if (!auGuichet) return; auGuichet.joie = 0.9; lancerConfettis(56, auGuichet.x, 1.5, auGuichet.z); },
    /** La porte s'ouvre (au coup de tampon, pour un accepté). */
    ouvrir(oui = true) { decor.porte(oui); },
    /** Accepté, il passe la porte et monte le chemin jusqu'au torii ; refusé, il fait demi-tour. Renvoie la durée (s). */
    sortir(ok, vite = 1) {
      if (!auGuichet) return 0;
      const g = auGuichet;
      auGuichet = null;
      if (!ok) { aller(g, ...DEHORS, 'sortir'); return 0; }
      decor.porte(true);
      const pts = [...CHEMIN, [-0.95, -9.5]]; // (au bout, il redescend derrière la colline)
      let long = 0, a = [g.x, g.z];
      for (const p of pts) { long += Math.hypot(p[0] - a[0], p[1] - a[1]); a = p; }
      g.allure = 3.9 * vite;
      g.puis = 'partir';
      [g.cx, g.cz] = pts.shift();
      g.route = pts;
      setTimeout(() => { if (!gens.some((x) => x.puis === 'partir' && x !== g && x.z > -1)) decor.porte(false); }, ((4.4 / g.allure) * 1000 + 900) / ALLURE);
      return (long - 1.4) / g.allure / ALLURE;
    },
    fete(s = 7) { fete = s; },
    quandChoc(f) { surChoc = f; },
    nuit(oui) { nuitVoulue = oui ? 1 : 0; toile.parentElement?.classList.toggle('nuit', oui); },
    /** Où sont les têtes à l'écran : [{ cle, nom, x, y, guichet, part, taille }] en pixels de la toile. */
    tetes() {
      const l = gens.filter((g) => g.puis !== 'sortir').map((g) => {
        const sol = decor.hauteur(g.x, g.z), p = ecran(g.x, sol + g.haut + (g.joie > 0 ? 0.1 : 0), g.z);
        return { cle: g.cle, nom: g.nom, bete: g.espece, ...p, guichet: g === auGuichet, part: g.puis === 'partir', z: g.z };
      });
      for (const b of barques) l.push({ cle: `mer-${b.v.cle}`, v: b.v, nom: b.v.nom, ...ecran(b.x, MER + (0.28 + b.haut) * 0.66, b.z), barque: true, z: b.z });
      if (chef) l.push({ cle: `chef-${chef.v.cle}`, v: chef.v, nom: chef.v.nom, ...ecran(BUNBUKU[0], 2.34, 1.0), chef: true, z: 0 });
      return l;
    },
    bouche() { return poste > 0.5 ? ecran(COTE[0] - 0.18, 1.12, COTE[2] + 0.2) : ecran(BUNBUKU[0] - 0.2, 1.24, 0.36); },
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
