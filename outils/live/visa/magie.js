// ================================================================
//  Les mots magiques du live « Visa for Japan » (2026-12-13, le propriétaire : « quand un joueur dit un certain mot il se passe
//  quelque chose à l'écran »). Douze mots ; un spectateur en écrit un, et la scène de Bunbuku change pendant quelques secondes :
//  des pétales, la neige, un ninja, un lutteur de sumo, des chats, un fantôme, une fête, un dragon, Bunbuku changé en bouilloire,
//  le Shinkansen, un daruma qui dit la bonne aventure… Et de petits effets pour les cadeaux (des koban), les abonnements et les
//  partages (une grue en papier).
//
//  MOTS : ce que chaque mot reconnaît et affiche (en, fr) ; motsDans(texte) → les mots d'un message.
//  creerMagie(s) (s : les outils de scene.js) → { jouer(id) → sa durée (s), occupee(), petit('koban' | 'grue', n), image(dt, temps) }
//  Pour ajouter un mot : une ligne dans MOTS, une fonction du même nom dans TOURS, et son bruit dans visa.js (son).
// ================================================================
const PI = Math.PI;

/** re : essayé sur le texte sans accents ni majuscules (motsDans) ; mot : celui qu'on montre ; dit : l'annonce. */
export const MOTS = [
  { id: 'sakura', re: /\b(sakura|hanami|cherry ?blossoms?|cerisiers?)\b|桜|さくら|🌸/, kanji: '桜', mot: { en: 'sakura', fr: 'sakura' }, dit: { en: 'The cherry petals fall', fr: 'Les pétales tombent' } },
  { id: 'neige', re: /\b(snow|snowy|neige|yuki|winter|hiver)\b|雪|❄|⛄/, kanji: '雪', mot: { en: 'snow', fr: 'neige' }, dit: { en: 'Snow on the road', fr: 'Il neige sur la route' } },
  { id: 'momiji', re: /\b(momiji|koyo|autumn|automne|maple|erables?)\b|紅葉|もみじ|🍁|🍂/, kanji: '紅葉', mot: { en: 'momiji', fr: 'momiji' }, dit: { en: 'The maples turn red', fr: 'Les érables rougissent' } },
  { id: 'ninja', re: /\b(ninjas?|shinobi|naruto)\b|忍者|🥷/, kanji: '忍者', mot: { en: 'ninja', fr: 'ninja' }, dit: { en: 'Did you see someone?', fr: 'Tu as vu quelqu’un ?' } },
  { id: 'sumo', re: /\b(sumo|rikishi)\b|相撲/, kanji: '相撲', mot: { en: 'sumo', fr: 'sumo' }, dit: { en: 'Hold on to your hat', fr: 'Tenez vos chapeaux' } },
  { id: 'neko', re: /\b(neko|cats?|kitty|kitten|chats?|chatons?)\b|猫|ねこ|🐱|🐈/, kanji: '猫', mot: { en: 'neko', fr: 'neko' }, dit: { en: 'The cats go first', fr: 'Les chats passent d’abord' } },
  { id: 'obake', re: /\b(obake|yokai|yurei|ghosts?|fantomes?|haunted|hante)\b|お化け|妖怪|👻/, kanji: 'お化け', mot: { en: 'ghost', fr: 'fantôme' }, dit: { en: 'An old umbrella wakes up', fr: 'Un vieux parapluie se réveille' } },
  { id: 'matsuri', re: /\b(matsuri|festivals?|dance|dancing|danser?|fete|party)\b|祭|🏮|💃|🕺/, kanji: '祭', mot: { en: 'matsuri', fr: 'matsuri' }, dit: { en: 'Everybody dances', fr: 'Tout le monde danse' } },
  { id: 'dragon', re: /\b(dragons?|ryu)\b|龍|竜|🐉|🐲/, kanji: '龍', mot: { en: 'dragon', fr: 'dragon' }, dit: { en: 'Look up', fr: 'Regardez en l’air' } },
  { id: 'tanuki', re: /\b(tanuki|raccoon|raton laveur|tea|the vert|matcha)\b|狸|たぬき|🦝|🍵/, kanji: '狸', mot: { en: 'tanuki', fr: 'tanuki' }, dit: { en: 'Bunbuku becomes a tea kettle, like in the old tale', fr: 'Bunbuku devient bouilloire, comme dans le conte' } },
  { id: 'train', re: /\b(shinkansen|bullet train|trains?)\b|新幹線|🚄|🚅/, kanji: '新幹線', mot: { en: 'shinkansen', fr: 'shinkansen' }, dit: { en: 'On time, of course', fr: 'À l’heure, bien sûr' } },
  { id: 'daruma', re: /\b(daruma|luck|lucky|fortune|omikuji|chance)\b|だるま|達磨|おみくじ|🍀/, kanji: '達磨', mot: { en: 'luck', fr: 'chance' }, dit: { en: 'The daruma tells your fortune', fr: 'Le daruma lit ton avenir' } },
];
const nu = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const motsDans = (texte) => { const t = nu(texte).normalize('NFC'); return MOTS.filter((m) => m.re.test(t)); };

/** Les papiers de la chance (おみくじ) : le rang au Japon, puis une petite phrase. Jamais de mauvais sort. */
export const FORTUNES = [
  { ja: '大吉', en: 'Great luck', fr: 'Grande chance', dit: { en: 'Your next ramen will have two eggs.', fr: 'Ton prochain ramen aura deux œufs.' } },
  { ja: '大吉', en: 'Great luck', fr: 'Grande chance', dit: { en: 'You will see Mount Fuji without a cloud.', fr: 'Tu verras le mont Fuji sans un nuage.' } },
  { ja: '中吉', en: 'Good luck', fr: 'Bonne chance', dit: { en: 'A cat will choose you.', fr: 'Un chat va te choisir.' } },
  { ja: '中吉', en: 'Good luck', fr: 'Bonne chance', dit: { en: 'You will find a seat on the train.', fr: 'Tu trouveras une place assise dans le train.' } },
  { ja: '小吉', en: 'Small luck', fr: 'Petite chance', dit: { en: 'The vending machine will give you one more.', fr: 'Le distributeur t’en donnera une de plus.' } },
  { ja: '小吉', en: 'Small luck', fr: 'Petite chance', dit: { en: 'It will rain, and you will have an umbrella.', fr: 'Il pleuvra, et tu auras un parapluie.' } },
  { ja: '吉', en: 'Luck', fr: 'Chance', dit: { en: 'You will get lost, and it will be the best day.', fr: 'Tu vas te perdre, et ce sera le plus beau jour.' } },
  { ja: '末吉', en: 'Luck, later', fr: 'Chance, plus tard', dit: { en: 'First, find your socks.', fr: 'D’abord, retrouve tes chaussettes.' } },
];

export function creerMagie(s) {
  const { THREE, ctx, atelier, scene, decor, bunbuku, gens, jeter, lancerConfettis, BUNBUKU, MX, MER } = s;
  const maillage = ctx.maillage;
  const hasard = (a, b) => a + Math.random() * (b - a);
  const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const groupe = (...enfants) => { const g = new THREE.Group(); for (const e of enfants) g.add(e); return g; };
  const pivot = (x, y, z, ...e) => { const g = groupe(...e); g.position.set(x, y, z); return g; };
  const actifs = []; // { maj(dt, temps) → false quand c'est fini }
  const suivre = (maj) => { actifs.push({ maj }); };

  // ================ Ce qui tombe du ciel : pétales, flocons, feuilles, pièces (une seule géométrie par pluie)
  const FORMES = {
    petale() {
      const f = new THREE.Shape();
      f.moveTo(0, -0.05); f.bezierCurveTo(0.045, -0.03, 0.042, 0.03, 0.014, 0.05); f.lineTo(0, 0.034); f.lineTo(-0.014, 0.05); f.bezierCurveTo(-0.042, 0.03, -0.045, -0.03, 0, -0.05);
      return new THREE.ShapeGeometry(f, 5);
    },
    flocon: () => new THREE.IcosahedronGeometry(0.032, 1),
    erable() {
      const f = new THREE.Shape(), n = 5, pts = [];
      for (let k = 0; k < n; k++) { // cinq pointes, les deux du bas plus courtes
        const a = PI / 2 + (k - 2) * 1.08, l = [0.055, 0.08, 0.095, 0.08, 0.055][k];
        pts.push([Math.cos(a - 0.2) * l * 0.55, Math.sin(a - 0.2) * l * 0.55], [Math.cos(a) * l, Math.sin(a) * l], [Math.cos(a + 0.2) * l * 0.55, Math.sin(a + 0.2) * l * 0.55], [Math.cos(a + 0.54) * 0.024, Math.sin(a + 0.54) * 0.024]);
      }
      f.moveTo(0.006, -0.02); for (const p of pts) f.lineTo(...p); f.lineTo(-0.006, -0.02); f.lineTo(-0.004, -0.085); f.lineTo(0.006, -0.085);
      return new THREE.ShapeGeometry(f);
    },
    koban() { const g = new THREE.CylinderGeometry(0.1, 0.1, 0.022, 18); g.scale(0.72, 1, 1); g.rotateX(PI / 2); return g; },
  };
  const matPluie = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); // (à plat : éclairés, les pétales de dos viraient au brun)
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), coul = new THREE.Color();
  function pluie({ forme, couleurs, n, chute, balance = 0.5, vent = 0.35, taille = 1, dure, tour = 2.4, pese = false, profond = 5 }) {
    const geo = FORMES[forme](), mesh = new THREE.InstancedMesh(geo, matPluie, n);
    mesh.frustumCulled = false;
    const naitre = (g, haut) => Object.assign(g, { x: hasard(-4.2, 3.9), y: haut, z: hasard(2.6 - profond, 2.6), v: chute * hasard(0.75, 1.3), vy: 0, r: hasard(0, 6.3), w: hasard(-tour, tour), t: hasard(0.75, 1.25) * taille, p: hasard(0, 6.3), pose: 0 });
    const l = Array.from({ length: n }, (_, i) => { mesh.setColorAt(i, coul.set(couleurs[i % couleurs.length])); return naitre({}, hasard(4.6, 4.6 + chute * (pese ? 0.9 : Math.min(4, dure * 0.5)))); });
    scene.add(mesh);
    let t = 0;
    suivre((dt, temps) => {
      t += dt;
      let reste = 0;
      l.forEach((g, i) => {
        const sol = (g.z > 2.45 || g.x > 3.0 ? MER : decor.hauteur(g.x, g.z)) + 0.02;
        if (!g.pose) {
          if (pese) { g.vy += 9 * dt; g.y -= g.vy * dt; if (g.y < sol && g.vy > 1.6) { g.y = sol; g.vy *= -0.36; g.w *= 0.6; } } else { g.y -= g.v * dt; g.x += (vent + Math.sin(temps * 1.7 + g.p) * balance) * dt; }
          g.r += g.w * dt;
          if (g.y <= sol) { g.y = sol; g.pose = 0.001; }
        } else {
          g.pose += dt;
          if (g.pose > 1.6) { if (t < dure - 3.4 && !pese) naitre(g, hasard(4.5, 5.2)); else g.t = Math.max(0, g.t - dt * 2.2); }
        }
        if (g.t > 0) reste++;
        const couche = Math.min(1, g.pose * 8);
        e3.set(g.pose ? -PI / 2 * couche + g.r * (1 - couche) : g.r, g.r * 0.7, g.p + (g.pose ? 0 : Math.sin(temps * 2.2 + g.p) * 0.5));
        m4.compose(p3.set(g.x, g.y, g.z), q4.setFromEuler(e3), s3.setScalar(g.t));
        mesh.setMatrixAt(i, m4);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (reste && t < dure + 6) return true;
      scene.remove(mesh); geo.dispose(); mesh.dispose();
      return false;
    });
  }

  // ================ Un nuage de fumée (le ninja, la métamorphose de Bunbuku) : des boules qui gonflent, puis rapetissent
  const boule = atelier().ovale(1, '#f6f0e2', {}, 12).fin(0, false);
  const bouleGrise = atelier().ovale(1, '#d9cdb6', {}, 12).fin(0, false);
  function fumee(x, y, z, n = 10, r = 0.3, dure = 0.8) {
    const l = Array.from({ length: n }, (_, i) => {
      const m = maillage(i % 3 ? boule : bouleGrise, false), a = (i / n) * 2 * PI + hasard(-0.3, 0.3), h = hasard(0, 1);
      scene.add(m);
      return { m, x, y: y + h * r * 2, z, vx: Math.cos(a) * r * 2.6, vy: hasard(0.2, 1) * r * 2, vz: Math.sin(a) * r * 1.6, r: r * hasard(0.55, 1), d: hasard(0.75, 1) * dure };
    });
    let t = 0;
    suivre((dt) => {
      t += dt;
      for (const b of l) {
        const f = t / b.d;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vx *= 1 - 3 * dt; b.vz *= 1 - 3 * dt;
        b.m.visible = f < 1;
        b.m.position.set(b.x, b.y, b.z);
        b.m.scale.setScalar(Math.max(0.001, b.r * Math.sin(Math.min(1, f * 0.92 + 0.08) * PI) ** 0.6));
      }
      if (t < dure) return true;
      for (const b of l) b.m.removeFromParent(); // (la boule est commune : on ne jette pas sa géométrie)
      return false;
    });
  }

  // ================ Les modèles
  const ROBES = { roux: ['#e0934a', '#f6e6cf', '#b86f30'], blanc: ['#f6f0e4', '#fffaf0', '#d8cdb8'], noir: ['#3a3438', '#55494f', '#262226'], gris: ['#9a958f', '#d8d2c8', '#77726c'] };
  function chat(robe) {
    const [poil, clair, fonce] = ROBES[robe], noir = robe === 'noir';
    const corps = atelier().ovale(0.12, poil, { y: 0.25, sx: 0.85, sy: 0.82, sz: 1.75 }, 12).ovale(0.08, clair, { y: 0.215, z: 0.05, sx: 0.8, sy: 0.7, sz: 1.7 }, 10);
    if (robe === 'roux') for (const z of [-0.1, -0.02, 0.06]) corps.ovale(0.1, fonce, { y: 0.262, z, sx: 1.0, sy: 0.86, sz: 0.14, trait: false }, 10);
    const tete = atelier().ovale(0.125, poil, { sx: 1.15, sy: 0.95 }, 14).ovale(0.06, clair, { y: -0.035, z: 0.09, sx: 1.2, sy: 0.75, sz: 0.6 }, 8).ovale(0.014, '#e88a8a', { y: -0.01, z: 0.13, sx: 1.4, sy: 0.8, trait: false }, 6);
    for (const x of [-1, 1]) {
      tete.cone(0.055, 0.1, 4, poil, { x: x * 0.08, y: 0.115, z: -0.005, rz: -x * 0.25, ry: PI / 4 }).cone(0.03, 0.055, 4, '#e8a0a0', { x: x * 0.079, y: 0.108, z: 0.022, rz: -x * 0.25, ry: PI / 4, trait: false })
        .ovale(0.02, noir ? '#f2d34a' : '#2a2422', { x: x * 0.055, y: 0.018, z: 0.112, sy: 1.3, sz: 0.45, trait: false }, 8);
      if (noir) tete.ovale(0.008, '#1a1618', { x: x * 0.055, y: 0.018, z: 0.122, sy: 2, sz: 0.4, trait: false }, 5);
      for (const k of [-1, 0, 1]) tete.baton([x * 0.05, -0.03 + k * 0.01, 0.12], [x * 0.17, -0.025 + k * 0.032, 0.095], 0.0028, noir ? '#d8d2c8' : '#fffaf0', 3, { trait: false });
    }
    corps.piece(new THREE.TorusGeometry(0.085, 0.016, 6, 14), '#c8372d', { y: 0.3, z: 0.17, rx: 1.1 }).boule(0.024, '#e8b941', { y: 0.235, z: 0.235 }, 1);
    const o = new THREE.Group(), queue = pivot(0, 0.3, -0.19, maillage(atelier().baton([0, 0, 0], [0, 0.12, -0.1], 0.026, poil, 7).baton([0, 0.12, -0.1], [0, 0.27, -0.08], 0.024, fonce, 7).boule(0.026, fonce, { y: 0.27, z: -0.08 }, 1).fin(0, false)));
    const pattes = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => pivot(x * 0.055, 0.2, z * 0.12, maillage(atelier().cylindre(0.026, 0.023, 0.19, 7, poil, { y: -0.09 }).ovale(0.033, clair, { y: -0.185, z: 0.012, sy: 0.55, sz: 1.2 }, 8).fin(0, false))));
    const t = pivot(0, 0.4, 0.21, maillage(tete.fin(0, false)));
    o.add(maillage(corps.fin(0, false)), t, queue, ...pattes);
    return { o, marcher(ph) { pattes.forEach((p, i) => { p.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : PI)) * 0.6; }); t.position.y = 0.4 + Math.abs(Math.sin(ph)) * 0.012; queue.rotation.z = Math.sin(ph * 0.35) * 0.35; } };
  }

  /** Un lutteur (力士) : le gros ventre, le mawashi et ses franges, le chignon en feuille de ginkgo. */
  function lutteur() {
    const PEAU = '#edc09a', MA = '#2f4a8a', N = '#221d22';
    const buste = atelier().ovale(0.47, PEAU, { y: 0.95, sx: 1.0, sy: 0.92, sz: 0.88 }, 22).ovale(0.3, PEAU, { x: -0.17, y: 1.2, z: 0.08, sx: 0.9, sy: 0.72, sz: 0.85 }, 16).ovale(0.3, PEAU, { x: 0.17, y: 1.2, z: 0.08, sx: 0.9, sy: 0.72, sz: 0.85 }, 16)
      .cylindre(0.452, 0.43, 0.17, 24, MA, { y: 0.7, sz: 0.9 }).boite(0.26, 0.3, 0.1, MA, { y: 0.57, z: 0.36 }).ovale(0.016, '#8a5a3f', { y: 0.9, z: 0.415, sz: 0.4, trait: false }, 6);
    for (let k = -3; k <= 3; k++) buste.baton([k * 0.045, 0.64, 0.41], [k * 0.06, 0.42, 0.44], 0.012, '#4a6ab0', 4, { trait: false });
    const tete = atelier().ovale(0.235, PEAU, { y: 0.17, sx: 1.08, sy: 0.98 }, 18).ovale(0.1, PEAU, { y: 0.02, z: 0.1, sx: 1.6, sy: 0.6 }, 10)
      .piece(new THREE.SphereGeometry(0.246, 18, 10, 0, 2 * PI, 0, PI * 0.46), N, { y: 0.18, sx: 1.06, rx: -0.3 }).ovale(0.065, N, { y: 0.43, z: -0.02, sx: 0.9, sy: 0.55, sz: 1.7 }, 10).boite(0.05, 0.05, 0.03, '#f3ead8', { y: 0.415, z: -0.08, trait: false });
    for (const x of [-1, 1]) tete.boite(0.085, 0.022, 0.02, N, { x: x * 0.085, y: 0.235, z: 0.212, rz: x * 0.3, trait: false }).ovale(0.017, N, { x: x * 0.08, y: 0.175, z: 0.232, sy: 1.1, sz: 0.4, trait: false }, 8).ovale(0.036, '#f0a98a', { x: x * 0.14, y: 0.1, z: 0.185, sz: 0.4, sy: 0.7, trait: false }, 8);
    tete.baton([-0.045, 0.085, 0.235], [0.045, 0.085, 0.235], 0.008, '#8a3a30', 4, { trait: false });
    const membre = (bras) => (x) => {
      const a = atelier();
      if (bras) a.cylindre(0.12, 0.09, 0.34, 10, PEAU, { y: -0.15 }).ovale(0.13, PEAU, {}, 12).ovale(0.085, PEAU, { y: -0.36, sy: 0.9 }, 10);
      else a.cylindre(0.2, 0.15, 0.46, 12, PEAU, { y: -0.2 }).ovale(0.15, PEAU, { y: -0.5, z: 0.06, sy: 0.5, sz: 1.35 }, 10);
      return bras ? pivot(x * 0.44, 1.26, 0.05, maillage(a.fin(0, false))) : pivot(x * 0.24, 0.58, 0, maillage(a.fin(0, false)));
    };
    const bras = [-1, 1].map(membre(true)), jambes = [-1, 1].map(membre(false)), haut = groupe(maillage(buste.fin(0, false)), pivot(0, 1.42, 0.03, maillage(tete.fin(0, false))), ...bras);
    const o = groupe(haut, ...jambes);
    o.scale.setScalar(0.94);
    return { o, haut, bras, jambes };
  }

  /** Le parapluie hanté (唐傘お化け) : fermé, un œil, la langue, une seule jambe et sa geta. */
  function parapluie() {
    const V = '#8a5ab0', V2 = '#6f4596', a = atelier();
    a.piece(new THREE.CylinderGeometry(0.05, 0.36, 0.92, 12, 1), V, { y: 0.98, teinte: (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) / (2 * PI)) * 12) % 2 ? V : V2) })
      .ovale(0.365, '#4e2f70', { y: 0.52, sy: 0.08 }, 14).cylindre(0.028, 0.034, 0.16, 8, '#4a3426', { y: 1.5 }).boule(0.04, '#e8b941', { y: 1.6 }, 1);
    // l'œil, la bouche et sa grande langue
    a.ovale(0.125, '#fffaf0', { y: 1.02, z: 0.185, sz: 0.5, rx: -0.3 }, 16).ovale(0.06, '#c8372d', { y: 1.02, z: 0.245, sz: 0.35, rx: -0.3, trait: false }, 12).ovale(0.032, '#1a1418', { y: 1.02, z: 0.266, sz: 0.3, trait: false }, 10)
      .ovale(0.11, '#3a1c2e', { y: 0.76, z: 0.262, sx: 1.2, sy: 0.4, sz: 0.4, rx: -0.3, trait: false }, 12);
    const langue = pivot(0, 0.75, 0.3, maillage(atelier().ovale(0.085, '#e8687a', { y: -0.13, z: 0.03, sx: 0.8, sy: 1.75, sz: 0.3 }, 12).fin(0, false)));
    const jambe = maillage(atelier().cylindre(0.05, 0.045, 0.5, 8, '#e2b48c', { y: 0.3 }).ovale(0.07, '#e2b48c', { y: 0.075, z: 0.04, sy: 0.6, sz: 1.5 }, 8).boite(0.16, 0.03, 0.28, '#8a5f3a', { y: 0.035, z: 0.04 }).boite(0.14, 0.04, 0.03, '#6a4a30', { y: 0.0, z: 0.11 }).boite(0.14, 0.04, 0.03, '#6a4a30', { y: 0.0, z: -0.03 }).fin(0, false));
    const bras = [-1, 1].map((x) => pivot(x * 0.24, 0.9, 0.06, maillage(atelier().baton([0, 0, 0], [x * 0.2, -0.04, 0.08], 0.03, '#e2b48c', 6).baton([x * 0.2, -0.04, 0.08], [x * 0.27, 0.12, 0.16], 0.026, '#e2b48c', 6).ovale(0.045, '#e2b48c', { x: x * 0.28, y: 0.15, z: 0.17 }, 8).fin(0, false))));
    const o = groupe(maillage(a.fin(0, false)), langue, jambe, ...bras);
    return { o, langue, bras };
  }

  /** La bouilloire du conte (文福茶釜) : la fonte, son couvercle, et ce que Bunbuku n'arrive jamais à cacher : la queue, les pattes, le museau. */
  function bouilloire() {
    const F = '#6a6570', F2 = '#857f8b', BR = '#8a6a4a', CR = '#f0dfc0', FO = '#4a3a30', a = atelier();
    a.ovale(0.36, F, { y: 0.5, sy: 0.8 }, 22).piece(new THREE.TorusGeometry(0.352, 0.025, 6, 24), F2, { y: 0.5, rx: PI / 2 }).cylindre(0.17, 0.2, 0.06, 18, F2, { y: 0.79 }).ovale(0.17, F, { y: 0.82, sy: 0.3 }, 16).boule(0.045, '#e8b941', { y: 0.9 }, 1);
    for (let k = 0; k < 14; k++) { const t = (k / 14) * 2 * PI; a.boule(0.016, F2, { x: Math.cos(t) * 0.325, y: 0.62, z: Math.sin(t) * 0.325, trait: false }, 0); }
    a.piece(new THREE.TorusGeometry(0.26, 0.02, 6, 20, PI), F2, { y: 0.8 });
    // la tête dépasse devant, les oreilles, les pattes, la queue rayée
    a.ovale(0.17, BR, { y: 0.62, z: 0.34, sx: 1.1, sy: 0.95 }, 16).ovale(0.085, CR, { y: 0.575, z: 0.47, sx: 1.25, sy: 0.75, sz: 0.8 }, 10).ovale(0.03, '#2a2224', { y: 0.6, z: 0.54, sx: 1.3 }, 8);
    for (const x of [-1, 1]) a.ovale(0.058, FO, { x: x * 0.068, y: 0.645, z: 0.462, sx: 1.25, sz: 0.45, rz: -x * 0.4 }, 10).ovale(0.017, '#fffaf0', { x: x * 0.068, y: 0.65, z: 0.492, sz: 0.5, trait: false }, 8).ovale(0.009, '#1e1418', { x: x * 0.066, y: 0.65, z: 0.502, sz: 0.5, trait: false }, 6).ovale(0.05, FO, { x: x * 0.12, y: 0.77, z: 0.31, sz: 0.5 }, 8).ovale(0.034, '#f4efe6', { x: x * 0.068, y: 0.712, z: 0.465, sx: 1.4, sy: 0.5, sz: 0.5, rz: x * 0.2 }, 8);
    const queue = pivot(0.28, 0.42, -0.14, maillage(atelier().ovale(0.12, BR, { x: 0.16, y: 0.08, sx: 1.5, sy: 0.85, rz: 0.5 }, 12).ovale(0.085, FO, { x: 0.3, y: 0.17, sx: 1.2, rz: 0.5 }, 10).fin(0, false)));
    const pattes = [-1, 1].map((x) => pivot(x * 0.16, 0.24, 0.06, maillage(atelier().cylindre(0.06, 0.055, 0.2, 8, FO, { y: -0.08 }).ovale(0.075, FO, { y: -0.19, z: 0.03, sy: 0.55, sz: 1.4 }, 8).fin(0, false))));
    return { o: groupe(maillage(a.fin(0, false)), queue, ...pattes), queue, pattes };
  }

  /** Un train à grande vitesse blanc et bleu : le nez, les fenêtres, quatre voitures. */
  function train() {
    const B = '#f7f4ec', BL = '#2f5aa0', V = '#33405a', a = atelier(), H = 1.0, P = 0.8;
    const nez = (x, y, z) => { const t = Math.max(0, Math.min(1, (x + 1.1) / 2.2)), k = 1 - 0.82 * t ** 2.2; return [x, -H / 2 + (y + H / 2) * k, z * (1 - 0.45 * t ** 2)]; };
    a.piece(new THREE.BoxGeometry(2.2, H, P, 12, 5, 4), B, { x: 1.1, y: 0.72, deformer: nez }).piece(new THREE.BoxGeometry(2.2, 0.12, P + 0.02, 12, 1, 4), BL, { x: 1.1, y: 0.56, deformer: (x, y, z) => { const t = Math.max(0, Math.min(1, (x + 1.1) / 2.2)); return [x, y * (1 - 0.6 * t) - 0.17 * t ** 2.2, z * (1 - 0.45 * t ** 2)]; } })
      .boite(0.5, 0.16, P * 0.8, V, { x: 0.86, y: 1.12, rz: -0.42 }).ovale(0.055, '#f6e6a0', { x: 2.02, y: 0.4, z: 0.2, sorte: 'lumiere' }, 8);
    for (let v = 0; v < 4; v++) {
      const x = -1.75 - v * 3.6;
      a.boite(3.5, H, P, B, { x, y: 0.72 }).boite(3.5, 0.12, P + 0.02, BL, { x, y: 0.56 }).boite(0.1, H * 0.86, P * 0.8, '#4a4a52', { x: x + 1.8, y: 0.7 });
      for (let k = 0; k < 8; k++) a.boite(0.24, 0.2, 0.02, V, { x: x - 1.4 + k * 0.4, y: 0.88, z: P / 2 + 0.004 });
      a.boite(3.2, 0.2, P * 0.8, '#4a4a52', { x, y: 0.14 });
    }
    return { o: groupe(maillage(a.fin(0, false))), long: 16.5 };
  }

  /** Le daruma : rouge, un œil peint, l'autre blanc (on le peint quand le vœu est exaucé). */
  function daruma() {
    const R = '#c8372d', a = atelier().ovale(0.4, R, { y: 0.4, sy: 0.98 }, 22).ovale(0.27, '#f6e4c8', { y: 0.5, z: 0.2, sx: 1.05, sy: 0.82, sz: 0.8 }, 18);
    for (const x of [-1, 1]) {
      a.ovale(0.08, '#fffaf0', { x: x * 0.105, y: 0.52, z: 0.385, sz: 0.35 }, 14).ovale(0.075, '#2a2224', { x: x * 0.115, y: 0.65, z: 0.36, sx: 1.5, sy: 0.4, sz: 0.4, rz: x * 0.35, trait: false }, 10)
        .ovale(0.05, '#2a2224', { x: x * 0.16, y: 0.39, z: 0.375, sx: 1.1, sy: 0.45, sz: 0.4, rz: -x * 0.7, trait: false }, 8);
      a.piece(new THREE.TorusGeometry(0.1, 0.016, 5, 12, PI * 1.3), '#e8b941', { x: x * 0.21, y: 0.2, z: 0.315, ry: x * 0.5, rx: 0.35, rz: x > 0 ? 0 : PI * 0.7, trait: false });
    }
    a.baton([-0.05, 0.41, 0.425], [0.05, 0.41, 0.425], 0.011, '#8a2f20', 4, { trait: false }).ovale(0.034, '#2a2224', { x: -0.105, y: 0.52, z: 0.412, sz: 0.35, trait: false }, 10);
    return groupe(maillage(a.fin(0, false)));
  }

  /** Une grue en papier plié (折り鶴) ; elle vole vers x > 0. */
  const matPapier = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); // (à plat : les deux faces d'une feuille, éclairées, donnaient du kaki)
  function grue(c1, c2) {
    const tri = (pts) => { const g = new THREE.BufferGeometry(), q = []; for (const [a, b, d] of pts) q.push(...a, ...b, ...d); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); return g; };
    const aile = (z, c) => pivot(0, 0.02, 0, maillage(atelier().piece(tri([[[-0.13, 0, 0], [0.13, 0, 0], [0.02, 0.06, z * 0.46]], [[0.13, 0, 0], [-0.13, 0, 0], [0.02, 0.06, z * 0.46]]]), c).fin(0, false), false));
    const a = atelier().piece(new THREE.OctahedronGeometry(0.12, 0), c2, { sx: 1.35, sy: 0.75, sz: 0.5 })
      .piece(tri([[[0.08, 0.02, 0.02], [0.08, -0.04, -0.02], [0.4, 0.26, 0]], [[0.08, -0.04, -0.02], [0.08, 0.02, 0.02], [0.4, 0.26, 0]], [[0.4, 0.26, 0], [0.34, 0.2, 0.006], [0.5, 0.19, 0]], [[0.34, 0.2, 0.006], [0.4, 0.26, 0], [0.5, 0.19, 0]]]), c1)
      .piece(tri([[[-0.08, 0.02, 0.02], [-0.08, -0.04, -0.02], [-0.42, 0.22, 0]], [[-0.08, -0.04, -0.02], [-0.08, 0.02, 0.02], [-0.42, 0.22, 0]]]), c1);
    const ailes = [aile(1, c1), aile(-1, c2)], o = groupe(maillage(a.fin(0, false), false), ...ailes);
    o.traverse((m) => { if (m.material && !m.material.isShaderMaterial) m.material = matPapier; });
    return { o, ailes };
  }

  /** Un objet qui entre en scène : jeté à la fin. */
  const entrer = (o) => { scene.add(o); return o; };

  // ================ Les douze tours
  const TOURS = {
    sakura() { pluie({ forme: 'petale', couleurs: ['#f6b9ca', '#fbdbe3', '#f09bb4'], n: 320, chute: 1.0, taille: 1.5, dure: 9, tour: 3 }); return 7.5; },
    momiji() { pluie({ forme: 'erable', couleurs: ['#c8372d', '#e0692c', '#e8a13a', '#a82c24'], n: 320, chute: 1.1, taille: 2.0, dure: 9, tour: 2.6 }); return 7.5; },
    neige() {
      pluie({ forme: 'flocon', couleurs: ['#ffffff'], n: 380, chute: 1.05, balance: 0.3, vent: -0.15, taille: 1.05, dure: 13, tour: 0.5 });
      decor.neiger(1);
      let t = 0;
      suivre((dt) => { t += dt; if (t < 11) return true; decor.neiger(0); return false; });
      return 8;
    },

    ninja() {
      const n = s.creerVoyageur({ cle: 'ninja', tenue: { taille: 1.02, peau: '#e8bf98', cheveux: '#1d1a22', coiffure: 'rase', chapeau: null, haut: '#2b3048', manches: 'longues', bas: { sorte: 'pantalon', c: '#2b3048' }, chaussures: '#1d1a22', semelle: '#1d1a22', echarpe: '#c8372d' } });
      const o = n.perso.objet, tete = o.children[0].children[0].children.at(-1);
      // la cagoule : une fente pour les yeux
      tete.add(maillage(atelier().piece(new THREE.SphereGeometry(0.334, 20, 8, 0, 2 * PI, 0, PI * 0.43), '#2b3048', { y: 0.25, sx: 1.04, rx: 0.06 }).piece(new THREE.SphereGeometry(0.334, 20, 8, 0, 2 * PI, PI * 0.6, PI * 0.4), '#2b3048', { y: 0.25, sx: 1.04, rx: 0.06 })
        .piece(new THREE.CylinderGeometry(0.337, 0.337, 0.07, 22, 1, true), '#c8372d', { y: 0.34, sx: 1.04, rx: 0.06 }).boite(0.12, 0.05, 0.02, '#b9bec4', { y: 0.35, z: 0.335 }).baton([0, 0.34, -0.33], [0.1, 0.26, -0.52], 0.028, '#c8372d', 4).fin(0, false)));
      const rondin = groupe(maillage(atelier().cylindre(0.17, 0.17, 0.8, 14, '#8a6242', { y: 0.4 }).cylindre(0.13, 0.13, 0.81, 14, '#e2c28c', { y: 0.4, trait: false }).cylindre(0.06, 0.06, 0.815, 10, '#b98c56', { y: 0.4, trait: false }).cone(0.05, 0.16, 6, '#8a6242', { x: 0.19, y: 0.55, rz: -0.9 }).fin(0, false)));
      o.visible = rondin.visible = false;
      entrer(o); entrer(rondin);
      const z = 2.0, x0 = -2.7, x1 = 1.75;
      fumee(x0, 0.2, z, 11, 0.36);
      let t = 0, x = x0, etape = 0, ouf = 0;
      suivre((dt, temps) => {
        t += dt;
        if (t > 0.18 && etape === 0) { etape = 1; o.visible = true; }
        if (etape === 1) { // il se montre, puis file devant tout le monde
          const court = t > 0.95;
          if (court) x += 5.4 * dt;
          o.position.set(x, 0, z); o.rotation.y = court ? PI / 2 : 0.35; o.rotation.x = 0;
          n.perso.animer(dt, court ? 5 : 0, temps);
          if (court) { o.children[0].rotation.x = 0.35; }
          if (x >= x1) { etape = 2; ouf = t; fumee(x1, 0.2, z, 13, 0.42); for (const g of gens) g.peur = 0; }
        }
        if (etape === 2 && t > ouf + 0.2) { etape = 3; o.visible = false; rondin.visible = true; }
        if (etape >= 3) { // 変わり身 : il ne reste qu'une bûche, qui vacille et tombe
          const f = t - ouf - 0.2, chute = Math.min(1, Math.max(0, f - 0.5) * 2.4) ** 2;
          rondin.position.set(x1 + chute * 0.1, chute * 0.16, z); rondin.rotation.set(0, 0.3, f < 0.5 ? Math.sin(f * 22) * 0.12 * (1 - f) : -chute * PI / 2);
          if (f > 3.2) rondin.scale.setScalar(Math.max(0.001, 1 - (f - 3.2) * 4));
          if (f > 3.5) { jeter(o); jeter(rondin); return false; }
        }
        return true;
      });
      return 5;
    },

    sumo() {
      const l = lutteur(), X = -1.55, Z = 2.02;
      entrer(l.o);
      l.o.rotation.y = -PI / 2;
      let t = 0, frappe = 0;
      suivre((dt, temps) => {
        t += dt;
        const ENTRE = 1.6, COUP = 1.35, N = 3, sort = t - ENTRE - COUP * N - 0.5;
        const marche = (v) => { const ph = temps * 7; l.jambes[0].rotation.x = Math.sin(ph) * 0.5 * v; l.jambes[1].rotation.x = -Math.sin(ph) * 0.5 * v; l.haut.rotation.z = Math.sin(ph) * 0.06 * v; l.bras[0].rotation.x = -Math.sin(ph) * 0.4 * v; l.bras[1].rotation.x = Math.sin(ph) * 0.4 * v; };
        for (const i of [0, 1]) { l.bras[i].rotation.z = (i ? 1 : -1) * 0.5; l.jambes[i].rotation.z = 0; }
        let x = X, cap = 0.35;
        if (t < ENTRE) { x = -4.3 + (X + 4.3) * (t / ENTRE); cap = PI / 2; marche(1); } else if (sort > 0) { x = X - sort * 2.6; cap = -PI / 2; marche(1); } else {
          // 四股 : la jambe se lève de côté, le corps penche de l'autre, et le pied s'abat
          marche(0);
          const u = (t - ENTRE) / COUP, k = Math.min(N - 1, Math.floor(u)), f = u - k, c = k % 2 ? 1 : 0, sg = c ? 1 : -1;
          const leve = u >= N ? 0 : f < 0.62 ? Math.sin((f / 0.62) * PI / 2) : Math.max(0, 1 - (f - 0.62) / 0.1);
          l.jambes[c].rotation.z = sg * 1.15 * leve;
          l.o.rotation.z = sg * 0.24 * leve; l.haut.rotation.z = sg * -0.02;
          for (const i of [0, 1]) l.bras[i].rotation.z = (i ? 1 : -1) * (0.5 + 0.5 * leve);
          if (u < N && f > 0.72 && frappe === k) {
            frappe++;
            s.secouer(0.2 + 0.05 * k); s.choc?.();
            fumee(X + sg * 0.35, 0, Z + 0.1, 8, 0.16, 0.6);
            for (const g of gens) if (g.puis !== 'partir') g.bond = 1;
          }
        }
        if (t < ENTRE || sort > 0) l.o.rotation.z = 0;
        l.o.position.set(x, 0, Z);
        l.o.rotation.y += (cap - l.o.rotation.y) * Math.min(1, dt * 8);
        if (sort < 1.8) return true;
        jeter(l.o);
        return false;
      });
      return 7;
    },

    neko() {
      const l = ['roux', 'blanc', 'noir', 'gris', 'roux'].map((r, i) => { const c = chat(r); c.o.scale.setScalar(i === 4 ? 0.85 : 1.35); entrer(c.o); return { ...c, x: 3.6 + i * 0.95, z: 1.95 + (i % 2) * 0.22, p: i * 1.3, v: i === 4 ? 1.75 : 1.45 }; });
      let t = 0;
      suivre((dt, temps) => {
        t += dt;
        let reste = false;
        for (const c of l) {
          // au milieu de la route, le chat noir s'arrête et regarde la caméra
          const pause = c === l[2] && c.x < 0.9 && (c.arret = (c.arret || 0) + dt) < 1.3;
          const attend = !pause && l[2].arret > 0 && l[2].arret < 1.3 && c.x > l[2].x; // (ceux de derrière attendent)
          if (!pause && !attend) c.x -= c.v * dt;
          c.o.position.set(c.x, 0.02, c.z);
          const cap = pause ? 0 : -PI / 2;
          c.o.rotation.y += (cap - c.o.rotation.y) * Math.min(1, dt * 9);
          c.marcher(pause || attend ? 0 : temps * 9 + c.p);
          if (c.x > -4.2) reste = true;
        }
        if (reste && t < 14) return true;
        for (const c of l) jeter(c.o);
        return false;
      });
      return 7;
    },

    obake() {
      const p = parapluie(), feux = [];
      entrer(p.o);
      s.nuit(1);
      const flamme = new THREE.MeshBasicMaterial({ color: '#4f8fd0' }), coeur = new THREE.MeshBasicMaterial({ color: '#d6f0ff' });
      const goutte = new THREE.SphereGeometry(0.12, 14, 12); // (hitodama : une flamme ronde, sa queue en l'air)
      { const q = goutte.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > 0) { const f = y / 0.12, k = 1 - 0.85 * f ** 0.7; q.setXYZ(i, q.getX(i) * k + 0.09 * Math.sin(f * 4.4), y * 3.4, q.getZ(i) * k); } } }
      for (let i = 0; i < 4; i++) { const g = groupe(new THREE.Mesh(goutte, flamme), new THREE.Mesh(goutte, coeur)); g.children[1].scale.setScalar(0.6); g.children[1].position.set(0, -0.02, 0.08); entrer(g); feux.push({ g, p: i * 1.7, x: -2.8 + i * 1.6 }); }
      let t = 0;
      suivre((dt, temps) => {
        t += dt;
        const D = 8, x = 3.3 - (7.4 * t) / D, ph = t * 3.1, h = Math.abs(Math.sin(ph * PI / 2)) * 0.55;
        p.o.position.set(x, h, 1.95);
        p.o.rotation.set(0, -0.5, Math.sin(ph * PI / 2) * 0.1);
        p.o.scale.set(1 + 0.12 * (h < 0.08 ? 1 : 0), 1 - 0.14 * (h < 0.08 ? 1 : 0), 1);
        p.langue.rotation.x = -0.2 + Math.sin(t * 9) * 0.25;
        p.bras.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(t * 11 + i) * 0.35); });
        for (const f of feux) { const k = lisse(0.3, 1.2, t) * (1 - lisse(D - 1.2, D - 0.2, t)); f.g.position.set(f.x + Math.sin(temps * 0.9 + f.p) * 0.4, 2.15 + Math.sin(temps * 1.6 + f.p) * 0.2, 1.2); f.g.scale.setScalar(Math.max(0.001, k * (1 + Math.sin(temps * 12 + f.p) * 0.06))); }
        for (const g of gens) if (!g.puis && Math.abs(g.x - x) < 1.5) g.peur = 0.3;
        if (t > D - 1.0) s.nuit(0);
        if (t < D) return true;
        jeter(p.o); for (const f of feux) f.g.removeFromParent();
        goutte.dispose(); flamme.dispose(); coeur.dispose();
        return false;
      });
      return 7.2;
    },

    matsuri() {
      // deux fils de lampions, tendus au-dessus de la route ; la nuit tombe, tout le monde danse
      const a = atelier(), l = [];
      const fil = (x0, x1, y, z, n, creux) => {
        const pt = (f) => [x0 + (x1 - x0) * f, y - creux * (1 - (2 * f - 1) ** 2), z];
        for (let k = 0; k < 24; k++) a.baton(pt(k / 24), pt((k + 1) / 24), 0.009, '#3d3029', 4, { trait: false });
        for (let k = 0; k < n; k++) { const p = pt((k + 0.5) / n), c = k % 2 ? '#f3e2b8' : '#c8402c'; a.ovale(0.115, c, { x: p[0], y: p[1] - 0.17, z: p[2], sy: 1.2, sorte: 'lumiere' }, 14).cylindre(0.055, 0.055, 0.03, 10, '#3d3029', { x: p[0], y: p[1] - 0.03, z: p[2] }).cylindre(0.055, 0.055, 0.03, 10, '#3d3029', { x: p[0], y: p[1] - 0.31, z: p[2] }); }
      };
      fil(-4.2, 0.3, 3.1, 1.0, 9, 0.5); fil(-4.4, 3.6, 3.75, -1.6, 13, 0.55);
      l.push(entrer(groupe(maillage(a.fin(0, false), false))));
      s.nuit(1); s.fete(8);
      let t = 0;
      suivre((dt) => {
        t += dt;
        l[0].position.y = 1.6 * (1 - lisse(0, 0.6, t)) + 1.6 * lisse(8, 8.6, t);
        if (t > 8) s.nuit(0);
        if (t < 8.7) return true;
        jeter(l[0]);
        return false;
      });
      return 8;
    },

    dragon() {
      const d = s.creerVoyageur({ cle: 'dragon', bete: 'fuwa' }), o = d.perso.objet;
      o.scale.setScalar(3.1);
      entrer(o);
      let t = 0;
      suivre((dt, temps) => {
        t += dt;
        // il arrive par la gauche, plonge devant la file, remonte et fait le tour de la maison
        const D = 6.4, f = t / D, pos = (u) => [-5.4 + 10.6 * u, 0.75 + 0.85 * Math.cos(u * PI * 2.2), 1.9 - 3.4 * lisse(0.4, 0.85, u)];
        const [x, y, z] = pos(f), [x2, y2, z2] = pos(f + 0.02);
        o.position.set(x, y, z);
        o.rotation.set(0, Math.atan2(x2 - x, z2 - z), 0, 'YXZ');
        o.rotation.x = -Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z)) * 0.8;
        d.perso.animer(dt, 4, temps, false);
        for (const g of gens) if (!g.puis && Math.abs(g.x - x) < 0.8 && !g.bond) g.bond = 1;
        if (t < D) return true;
        jeter(o);
        return false;
      });
      return 5.6;
    },

    tanuki() {
      const b = bouilloire(), [x, y, z] = BUNBUKU;
      const cote = !s.enPoste(), X = cote ? bunbuku.objet.position.x : x, Z = cote ? bunbuku.objet.position.z : 0.72, Y = cote ? 0 : 0.68;
      b.o.position.set(X, Y, Z); b.o.visible = false; b.o.rotation.y = -0.2; b.o.scale.setScalar(1.12);
      entrer(b.o);
      fumee(X, Y + 0.2, cote ? Z : z + 0.5, 14, 0.42, 0.9);
      let t = 0, fait = 0;
      suivre((dt, temps) => {
        t += dt;
        if (t > 0.22 && fait === 0) { fait = 1; bunbuku.objet.visible = false; b.o.visible = true; }
        if (fait === 1) { // elle danse sur le comptoir, comme dans le conte
          const p = t * 7.5;
          b.o.position.y = Y + Math.abs(Math.sin(p)) * 0.1; b.o.rotation.z = Math.sin(p) * 0.13; b.o.rotation.y = -0.2 + Math.sin(p * 0.5) * 0.35;
          b.queue.rotation.y = Math.sin(p) * 0.4; b.pattes.forEach((q, i) => { q.rotation.x = Math.sin(p + i * PI) * 0.7; });
          if (Math.random() < dt * 3.2) fumee(X, Y + 1.04, Z, 2, 0.09, 1.1);
        }
        if (t > 5.4 && fait === 1) { fait = 2; fumee(X, Y + 0.2, cote ? Z : z + 0.5, 14, 0.42, 0.9); }
        if (t > 5.62) { bunbuku.objet.visible = true; jeter(b.o); return false; }
        return true;
      });
      return 5.6;
    },

    train() {
      const tr = train();
      tr.o.scale.setScalar(0.78);
      entrer(tr.o);
      let t = 0, souffle = false;
      suivre((dt) => {
        t += dt;
        const x = -6 + Math.max(0, t - 0.5) * 11.5;
        tr.o.position.set(x, -0.1 + Math.sin(t * 40) * 0.004, 2.25);
        if (x > -4 && !souffle) { souffle = true; s.secouer(0.12); for (const g of gens) g.peur = 0.9; }
        if (x - tr.long * 0.78 < 4.6) return true;
        jeter(tr.o);
        return false;
      });
      return 3.6;
    },

    daruma() {
      const d = entrer(daruma()), X = -0.9, Z = 2.02;
      let t = 0, pose = false;
      suivre((dt) => {
        t += dt;
        // il tombe, rebondit, se balance et se redresse toujours (sept fois à terre, huit fois debout)
        const y = t < 0.55 ? 5 - 16.5 * t * t : Math.max(0, 0.5 * Math.abs(Math.sin((t - 0.55) * 5)) * Math.exp(-(t - 0.55) * 2.6));
        if (t >= 0.55 && !pose) { pose = true; s.secouer(0.09); s.choc?.(); fumee(X, 0, Z, 8, 0.15, 0.6); }
        d.position.set(X, y, Z);
        d.rotation.set(0, -0.12, t < 0.55 ? 0 : Math.sin((t - 0.55) * 7.5) * 0.75 * Math.exp(-(t - 0.55) * 0.75));
        d.scale.setScalar(1.35 * (1 - lisse(7, 7.4, t)) + 0.001);
        if (t < 7.4) return true;
        jeter(d);
        return false;
      });
      return 6.5;
    },
  };

  // ================ Les petits effets (cadeaux, abonnements, partages) : ils se mêlent au reste
  const GRUES = [['#e2503f', '#c8372d'], ['#4fa89f', '#2f7f78'], ['#f4cf62', '#e8b941'], ['#f7b4c4', '#f29ab0']];
  const petits = {
    koban(n = 1) { pluie({ forme: 'koban', couleurs: ['#e8b941', '#f2cf63', '#d19f2c'], n: Math.min(90, 14 + n * 6), chute: 3, taille: 1.1, dure: 3, tour: 9, pese: true, profond: 1.4 }); },
    grue(n = 1) {
      for (let k = 0; k < Math.min(5, n); k++) {
        const g = grue(...GRUES[Math.floor(Math.random() * GRUES.length)]), y0 = hasard(2.5, 3.1), z = hasard(0.9, 1.8), retard = k * 0.45;
        g.o.scale.setScalar(1.15);
        entrer(g.o);
        let t = -retard;
        suivre((dt) => {
          t += dt;
          const x = -4.2 + t * 2.3;
          g.o.position.set(x, y0 + Math.sin(t * 2.1) * 0.16, z);
          g.o.rotation.set(0.75, 0.25, 0.08 + Math.cos(t * 2.1) * 0.1);
          g.ailes.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * Math.sin(t * 11) * 0.6; });
          if (x < 4.2) return true;
          jeter(g.o);
          return false;
        });
      }
    },
    or() { lancerConfettis(40, 0.14, 1.7, 1.3); petits.koban(6); },
  };

  let occupee = 0;
  return {
    /** Joue un mot ; renvoie sa durée (s), pendant laquelle aucun autre ne commence. */
    jouer(id) { if (!TOURS[id]) return 0; const d = TOURS[id](); occupee = d; return d; },
    occupee: () => occupee > 0,
    mots: Object.keys(TOURS),
    reste: () => occupee,
    petit(sorte, n) { petits[sorte]?.(n); },
    fumee,
    image(dt, temps) {
      occupee = Math.max(0, occupee - dt);
      for (let i = actifs.length - 1; i >= 0; i--) if (!actifs[i].maj(dt, temps)) actifs.splice(i, 1);
    },
  };
}
