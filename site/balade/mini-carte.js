// ================================================================
//  La mini-carte (2026-12-22, la refonte graphique, étape 3) : en bas à droite, tout le lieu où l'on est, le nord en haut, et une flèche pour le voyageur.
//
//  Son fond est une vraie vue du dessus du lieu, dessinée UNE fois (au premier regard, puis si la saison change) : le même décor, vu par une caméra droite
//  au-dessus de lui, avec des couleurs de carte (le chemin clair, l'eau bleue, les arbres en touffes, les toits) et un trait autour de ce qui dépasse. Les
//  positions sont donc celles du monde, sans rien à saisir pour un nouveau lieu. Pendant le jeu, seule la flèche bouge (une transformation CSS) : aucune
//  deuxième scène, aucun calcul par image. Un lieu en plusieurs morceaux séparés (la navette d'Iiyama…) a une carte par morceau.
//
//  On la touche (ou la touche M) : elle s'ouvre en grand, avec les repères et leur légende ; le jeu attend, comme dans le carnet.
//  Repère : x vers l'est, z vers le sud ; sur la carte, u = (x − x0) / largeur, v = (z − z0) / hauteur : le nord (−z) en haut.
// ================================================================

import { MATIERES } from './textures.js';
import { dessinTampon } from './carnet.js';

export const TEXTES = {
  en: { carte: 'Map', ouvrir: 'Open the map', fermer: 'Close', toi: 'You', boutique: 'Bunbuku’s shop', peintre: 'Sumi, the painter', tampon: 'Stamp found', cache: (n) => (n > 1 ? `${n} stamps still to find: the stamp book has clues.` : 'One stamp still to find: the stamp book has a clue.'), nord: 'N' },
  fr: { carte: 'Plan', ouvrir: 'Ouvrir le plan', fermer: 'Fermer', toi: 'Toi', boutique: 'La boutique de Bunbuku', peintre: 'Sumi, le peintre', tampon: 'Tampon trouvé', cache: (n) => (n > 1 ? `Encore ${n} tampons à trouver : le carnet donne des indices.` : 'Encore un tampon à trouver : le carnet donne un indice.'), nord: 'N' },
  ja: { carte: '地図', ouvrir: '地図をひらく', fermer: 'とじる', toi: 'きみ', boutique: 'ぶんぶくのお店', peintre: '絵師のスミ', tampon: '見つけたスタンプ', cache: (n) => `まだ見つけていないスタンプ：${n}こ。スタンプ帳にヒントがあるよ。`, nord: '北' },
};

const ICONES = {
  boutique: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10h17v10h-17z" fill="#fff" stroke="#3a3236" stroke-width="1.6"/><path d="M9 20v-6h6v6" fill="#8fc6ea" stroke="#3a3236" stroke-width="1.4"/><path d="M2.6 10.4 4.4 4h15.2l1.8 6.4c0 1.4-1 2.2-2.2 2.2s-2.4-.8-2.4-2.2c0 1.4-1 2.2-2.4 2.2S12 11.8 12 10.4c0 1.4-1.1 2.2-2.4 2.200s-2.4-.8-2.4-2.200c0 1.4-1.2 2.2-2.4 2.200s-2.2-.8-2.2-2.200z" fill="#e4593a" stroke="#3a3236" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  peintre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500c5 0 9 3.3 9 7.6 0 3-2.1 4.3-4.4 4.300h-1.900c-1.3 0-1.9 1-1.4 2.1.6 1.4-.1 3-1.9 3C6.7 20.5 3 16.8 3 12c0-4.8 4-8.5 9-8.500z" fill="#f4dfb8" stroke="#3a3236" stroke-width="1.7"/><circle cx="8" cy="10" r="1.7" fill="#dd5638"/><circle cx="12.2" cy="7.5" r="1.7" fill="#3a8fd0"/><circle cx="16.6" cy="9.8" r="1.7" fill="#4f9a52"/></svg>',
  boussole: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 15.6 12H8.400z" fill="#e4452e"/><path d="M12 21.5 15.6 12H8.400z" fill="#2f5fa8"/></svg>',
  grand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4.500h6v6M19 5l-6 6M10.5 19.500h-6v-6M5 19l6-6" fill="none" stroke="#26406e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fleche: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 20.5 21 12 16.6 3.5 21z" fill="#ef3b2a" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>',
};

/** Les morceaux du lieu où l'on peut être (tous les 2 m), séparés les uns des autres : [{ x0, x1, z0, z1, cases }], le plus grand d'abord. */
export function morceauxDe(lieu, pas = 2) {
  const f = lieu.etendue.fin, C = lieu.monde.cadre, dedans = typeof C === 'function' ? C : (x, z) => x >= C[0] && x <= C[1] && z >= C[2] && z <= C[3];
  const nx = Math.floor((f.x1 - f.x0) / pas) + 1, nz = Math.floor((f.z1 - f.z0) / pas) + 1, vu = new Int16Array(nx * nz), zones = [];
  for (let k = 0; k < vu.length; k++) vu[k] = dedans(f.x0 + (k % nx) * pas, f.z0 + Math.floor(k / nx) * pas) ? 0 : -1;
  for (let k = 0; k < vu.length; k++) {
    if (vu[k]) continue;
    const pile = [k], z = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, cases: 0 }, n = zones.length + 1;
    vu[k] = n;
    while (pile.length) {
      const c = pile.pop(), i = c % nx, j = (c - i) / nx, x = f.x0 + i * pas, y = f.z0 + j * pas;
      z.cases++;
      z.x0 = Math.min(z.x0, x); z.x1 = Math.max(z.x1, x); z.z0 = Math.min(z.z0, y); z.z1 = Math.max(z.z1, y);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj, q = b * nx + a;
        if (a >= 0 && b >= 0 && a < nx && b < nz && vu[q] === 0) { vu[q] = n; pile.push(q); }
      }
    }
    if (z.cases >= 12) zones.push(z);
  }
  return zones.sort((a, b) => b.cases - a.cases);
}

/** Le cadre de la carte d'un morceau : une marge autour, et jamais plus étroit que la moitié de sa longueur (les proportions, elles, ne changent pas). */
export function cadrer(z, marge = Math.max(7, 0.075 * Math.max(z.x1 - z.x0, z.z1 - z.z0))) {
  let x0 = z.x0 - marge, x1 = z.x1 + marge, z0 = z.z0 - marge, z1 = z.z1 + marge;
  const l = x1 - x0, h = z1 - z0, m = Math.max(l, h) * 0.5;
  if (l < m) { x0 -= (m - l) / 2; x1 += (m - l) / 2; }
  if (h < m) { z0 -= (m - h) / 2; z1 += (m - h) / 2; }
  return { x0, x1, z0, z1, l: x1 - x0, h: z1 - z0 };
}

const COMMUN = `
  // (les couleurs s'écrivent telles qu'on les verra : la carte finit dans une toile 2D)
  vec3 versEcran(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
  uniform sampler2D carteSol;
  uniform vec4 zoneSol;
  uniform vec2 tailleSol, bornes;
  float matiereEn(vec2 q) { return floor(texture2D(carteSol, ((q - zoneSol.xy) / zoneSol.z + 0.5) / tailleSol).a * 255.0 + 0.5); }
  // (les chemins et les places : ce qui n'est ni herbe, ni bois, ni roche)
  float chemin(float m) { return ${['sable', 'dalles', 'terre', 'route', 'pierre'].map((m) => `float(m == ${MATIERES[m]}.0)`).join(' + ')}; }
  float hauteurCodee(float y) { return clamp((y - bornes.x) / (bornes.y - bornes.x), 0.0, 1.0); }`;

/**
 * Dessine le fond de la carte d'un cadre, dans une toile 2D de cote pixels de plus grand côté. Un générateur : d'un seul coup (lot infini : dUnCoup), ou, le jeu commencé, lot
 * morceaux du décor à la fois (installerEnJouant) ; il rend alors la main entre deux, avec parfois une promesse à attendre.
 */
function* peindreFond(THREE, rendu, M, c, cote, lot = Infinity) {
  const w = Math.round(cote * Math.min(1, c.l / c.h)), h = Math.round(cote * Math.min(1, c.h / c.l)), lieu = M.lieu, S = new THREE.Vector3(...lieu.soleil).normalize();
  // la hauteur des choses, sur 8 bits : du point le plus bas du cadre à 26 m au-dessus du plus haut sol
  let bas = Infinity, haut = -Infinity;
  for (let j = 0; j <= 16; j++) for (let i = 0; i <= 16; i++) { const y = lieu.terrain(c.x0 + (c.l * i) / 16, c.z0 + (c.h * j) / 16); if (y < bas) bas = y; if (y > haut) haut = y; }
  if (lieu.eau) bas = Math.max(bas, (lieu.eau.niveau || 0) - 1.5);
  haut += 14;
  const uniforms = {
    carteSol: M.mats.carte.carteSol, zoneSol: M.mats.carte.zoneSol, tailleSol: M.mats.carte.tailleSol, bornes: { value: new THREE.Vector2(bas, haut) }, sol: { value: S },
    niveau: { value: lieu.eau ? (lieu.eau.niveau || 0) : -1e6 }, saisonCarte: { value: { printemps: 0, ete: 1, automne: 2, hiver: 3 }[M.saison] ?? 1 },
  };
  const matSol = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vM, vN; void main() { vec4 m = modelMatrix * vec4(position, 1.0); vM = m.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * m; }',
    fragmentShader: `
      varying vec3 vM, vN;
      uniform vec3 sol;
      uniform float niveau, saisonCarte;
      ${COMMUN}
      void main() {
        vec4 s = texture2D(carteSol, ((vM.xz - zoneSol.xy) / zoneSol.z + 0.5) / tailleSol);
        float m = floor(s.a * 255.0 + 0.5), p = chemin(m);
        vec3 c = s.rgb;
        // des teintes de carte, qui gardent un peu de la couleur du lieu
        if (p > 0.5) c = mix(c, m == ${MATIERES.route}.0 ? vec3(0.56, 0.52, 0.64) : vec3(0.86, 0.76, 0.56), 0.72);
        else if (m == ${MATIERES.neige}.0) c = mix(c, vec3(0.86, 0.92, 1.0), 0.7);
        else if (m == ${MATIERES.estran}.0 || m == ${MATIERES.roche}.0) c = mix(c, vec3(0.48, 0.47, 0.46), 0.5);
        else if (m == ${MATIERES.herbe}.0 || m == ${MATIERES.sousBois}.0 || m == ${MATIERES.mousse}.0 || m == ${MATIERES.feuillage}.0) c = mix(c, m == ${MATIERES.herbe}.0 ? vec3(0.38, 0.72, 0.2) : vec3(0.2, 0.5, 0.17), 0.72);
        if (saisonCarte > 2.5 && p < 0.5) c = mix(c, vec3(0.88, 0.93, 1.0), 0.8);
        // la pente, à peine ; le bord des chemins, un trait plus sombre
        c *= 0.86 + 0.2 * clamp(dot(normalize(vN), sol), 0.0, 1.0);
        float e = 0.45, b = max(max(abs(chemin(matiereEn(vM.xz + vec2(e, 0.0))) - p), abs(chemin(matiereEn(vM.xz - vec2(e, 0.0))) - p)), max(abs(chemin(matiereEn(vM.xz + vec2(0.0, e))) - p), abs(chemin(matiereEn(vM.xz - vec2(0.0, e))) - p)));
        c *= 1.0 - 0.4 * b;
        float y = vM.y;
        if (y < niveau) { c = mix(vec3(0.14, 0.62, 0.9), vec3(0.03, 0.33, 0.68), smoothstep(0.0, 3.0, niveau - y)); if (niveau - y < 0.22) c = vec3(0.8, 0.94, 1.0); y = niveau; }
        gl_FragColor = vec4(versEcran(c), hauteurCodee(y));
      }`,
  });
  const matDecor = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, vertexColors: true,
    vertexShader: `
      attribute vec3 saison;
      attribute float matiere;
      varying vec3 vM, vN, vC;
      varying vec2 vS;
      void main() { vec4 m = modelMatrix * vec4(position, 1.0); vM = m.xyz; vN = mat3(modelMatrix) * normal; vC = color; vS = vec2(saison.x, saison.y); gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: `
      varying vec3 vM, vN, vC;
      varying vec2 vS;
      uniform vec3 sol;
      uniform float saisonCarte;
      ${COMMUN}
      void main() {
        float k = floor(vS.x + 0.5);
        if (k > 20.0) k -= 20.0;
        vec3 n = normalize(vN);
        if (n.y < 0.0) n = -n;
        float l = dot(n, sol), y = vM.y;
        vec3 c = vC;
        if ((k > 0.5 && k < 4.5) || k == 11.0 || k == 12.0) {
          // un arbre : il s'efface au-dessus d'un chemin ; trois tons
          if (chemin(matiereEn(vM.xz)) > 0.5) discard;
          bool rose = k == 3.0 || (k == 1.0 && vS.y < 0.0);
          vec3 t = k == 4.0 ? vec3(0.05, 0.36, 0.2) : vec3(0.2, 0.52, 0.13);
          if (rose) t = saisonCarte < 0.5 ? vec3(0.96, 0.42, 0.68) : saisonCarte < 1.5 ? vec3(0.24, 0.55, 0.15) : saisonCarte < 2.5 ? vec3(0.85, 0.38, 0.12) : vec3(0.62, 0.62, 0.68);
          else if (k < 2.5 && saisonCarte > 1.5) t = saisonCarte < 2.5 ? (k == 2.0 ? vec3(0.8, 0.16, 0.08) : vec3(0.86, 0.5, 0.1)) : vec3(0.62, 0.62, 0.68);
          else if (saisonCarte > 2.5) t = mix(t, vec3(0.86, 0.92, 1.0), 0.55 * step(0.5, n.y));
          c = t * (l > 0.72 ? 1.4 : l > 0.35 ? 1.0 : 0.66);
        } else {
          c *= l > 0.7 ? 1.12 : l > 0.3 ? 0.92 : 0.66;
          if (saisonCarte > 2.5) c = mix(c, vec3(0.88, 0.93, 1.0), 0.75 * step(0.45, n.y));
        }
        gl_FragColor = vec4(versEcran(c), hauteurCodee(y));
      }`,
  });
  const matEau = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vM; void main() { vec4 m = modelMatrix * vec4(position, 1.0); vM = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }',
    fragmentShader: `varying vec3 vM; ${COMMUN} void main() { gl_FragColor = vec4(versEcran(vec3(0.07, 0.55, 0.88)), hauteurCodee(vM.y)); }`,
  });
  const scene = new THREE.Scene(), aRendre = [];
  scene.matrixWorldAutoUpdate = false;
  const poser = (m, mat) => { const q = new THREE.Mesh(m.geometry, mat); q.matrixAutoUpdate = false; m.updateWorldMatrix(true, false); q.matrixWorld.copy(m.matrixWorld); q.frustumCulled = false; scene.add(q); aRendre.push(q); };
  M.groupe.traverse((m) => { if (m.isMesh && m.material === M.mats.sol) poser(m, matSol); });
  for (const m of M.decor) if (m.isMesh) poser(m, matDecor);
  for (const m of M.courants) if (m.isMesh && m.geometry.attributes.position) poser(m, matEau);
  const cam = new THREE.OrthographicCamera(-c.l / 2, c.l / 2, c.h / 2, -c.h / 2, 1, 900);
  cam.position.set((c.x0 + c.x1) / 2, haut + 300, (c.z0 + c.z1) / 2);
  cam.up.set(0, 0, -1);
  cam.lookAt(cam.position.x, 0, cam.position.z);
  cam.updateMatrixWorld();
  const cible = new THREE.WebGLRenderTarget(w, h, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }), sortie = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  const fond = new THREE.Color();
  rendu.getClearColor(fond);
  const avant = { cible: rendu.getRenderTarget(), alpha: rendu.getClearAlpha(), ombres: rendu.shadowMap.autoUpdate };
  const dessiner = (vers, quoi, effacer) => {
    rendu.shadowMap.autoUpdate = false;
    rendu.setRenderTarget(vers);
    rendu.setClearColor('#5f9a48', 0);
    rendu.autoClear = effacer;
    rendu.render(quoi, cam);
  }, rendre = () => {
    rendu.autoClear = true;
    rendu.setRenderTarget(avant.cible);
    rendu.setClearColor(fond, avant.alpha);
    rendu.shadowMap.autoUpdate = avant.ombres;
  };
  // (par morceaux : les matières se préparent sans faire attendre l'image)
  const preparer = (quoi) => { rendu.setRenderTarget(cible); const q = rendu.compileAsync(quoi, cam); rendu.setRenderTarget(avant.cible); return q; };
  if (lot !== Infinity) yield preparer(scene);
  for (let de = 0; de === 0 || de < aRendre.length; de += lot) {
    if (lot !== Infinity) { scene.clear(); scene.add(...aRendre.slice(de, de + lot)); }
    // (le décor à son niveau de loin : la moitié des triangles)
    const remettre = M.niveaux.imposer(2);
    dessiner(cible, scene, de === 0);
    remettre();
    if (lot !== Infinity) { rendre(); yield; }
  }
  // le trait autour de ce qui dépasse, et une ombre portée courte (d'après les hauteurs)
  const pas = c.l / w, dir = new THREE.Vector2(S.x, -S.z).normalize();
  const finition = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { image: { value: cible.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, dir: { value: dir }, metre: { value: (haut - bas) }, parPixel: { value: pas } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D image;
      uniform vec2 px, dir;
      uniform float metre, parPixel;
      varying vec2 vUv;
      void main() {
        vec4 s = texture2D(image, vUv);
        vec3 c = s.rgb;
        float h = s.a * metre, ombre = 0.0;
        for (int i = 1; i <= 5; i++) { float d = float(i) * 0.62; if (texture2D(image, vUv + dir * px * d / parPixel).a * metre > h + 0.5 + d * 0.95) ombre = 1.0; }
        c *= mix(vec3(1.0), vec3(0.62, 0.68, 0.86), ombre);
        float bas = min(min(texture2D(image, vUv + vec2(px.x, 0.0)).a, texture2D(image, vUv - vec2(px.x, 0.0)).a), min(texture2D(image, vUv + vec2(0.0, px.y)).a, texture2D(image, vUv - vec2(0.0, px.y)).a)) * metre;
        c *= 1.0 - 0.5 * smoothstep(0.9, 1.8, h - bas);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  finition.frustumCulled = false;
  const plan = new THREE.Scene();
  plan.add(finition);
  if (lot !== Infinity) yield preparer(plan);
  const lus = new Uint8Array(w * h * 4);
  dessiner(sortie, plan, true);
  if (lot === Infinity) rendu.readRenderTargetPixels(sortie, 0, 0, w, h, lus);
  rendre();
  if (lot !== Infinity) yield rendu.readRenderTargetPixelsAsync(sortie, 0, 0, w, h, lus);
  for (const q of [matSol, matDecor, matEau, finition.material, finition.geometry, cible, sortie]) q.dispose();
  const toile = document.createElement('canvas');
  toile.width = w; toile.height = h;
  const image = new ImageData(w, h), ligne = w * 4;
  for (let j = 0; j < h; j++) image.data.set(lus.subarray((h - 1 - j) * ligne, (h - j) * ligne), j * ligne);
  toile.getContext('2d').putImageData(image, 0, 0);
  return toile;
}
const dUnCoup = (g) => { let q; do q = g.next(); while (!q.done); return q.value; };

/**
 * La mini-carte et sa grande version. petite, grande : leurs éléments (index.html) ; langue ; reperes() : [{ sorte: 'boutique' | 'peintre' | 'tampon', x, z, nom,
 * tampon, lieuJa }], selon la progression ; restants() : les tampons pas encore trouvés ; peut() : le jeu est-il libre ; auChangement(ouverte) : le jeu attend, ou reprend.
 */
export function creerMiniCarte(THREE, rendu, { petite, grande, langue, tactile, reperes, restants, peut, auChangement }) {
  const T = TEXTES[langue] || TEXTES.en, COTE = tactile ? 768 : 1024;
  let M = null, zones = [], cartes = [], n = -1, ouverte = false, vx = NaN, vz = NaN, va = NaN;
  petite.innerHTML = `<canvas></canvas><i class="mc-reperes"></i><i class="mc-fleche">${ICONES.fleche}</i><b class="mc-nord">${ICONES.boussole}</b><b class="mc-grand">${ICONES.grand}</b>`;
  petite.setAttribute('aria-label', T.ouvrir);
  grande.innerHTML = `<div class="plan cadre" role="dialog" aria-label="${T.carte}"><button class="fermer" type="button" aria-label="${T.fermer}">×</button><p class="plan-titre"></p>
    <div class="plan-carte"><canvas></canvas><i class="mc-reperes"></i><i class="mc-fleche">${ICONES.fleche}</i><b class="mc-nord">${ICONES.boussole}<span>${T.nord}</span></b></div><p class="plan-legende"></p></div>`;
  const P = { toile: petite.querySelector('canvas'), fleche: petite.querySelector('.mc-fleche'), reperes: petite.querySelector('.mc-reperes') };
  const G = { boite: grande.querySelector('.plan-carte'), toile: grande.querySelector('canvas'), fleche: grande.querySelector('.mc-fleche'), reperes: grande.querySelector('.mc-reperes') };

  const carteDe = (i) => {
    const c = cartes[i];
    if (!c.fond || c.saison !== M.saison) { c.fond = dUnCoup(peindreFond(THREE, rendu, M, c.cadre, COTE)); c.saison = M.saison; }
    return c;
  };
  /** Le morceau où l'on est : celui qui contient le point, ou le plus proche. */
  const morceauEn = (x, z) => {
    let mieux = 0, d0 = Infinity;
    zones.forEach((q, i) => { const d = Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)); if (d < d0 - 0.01) { d0 = d; mieux = i; } });
    return mieux;
  };
  /** Pose l'image dans une toile à l'écran, à la taille de sa boîte (nette sur un écran fin). */
  const poser = (toile, c, l, h) => {
    const r = Math.min(2, devicePixelRatio || 1);
    toile.width = Math.round(l * r); toile.height = Math.round(h * r);
    const g = toile.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(c.fond, 0, 0, toile.width, toile.height);
  };
  const tailleDans = (c, L, H) => { const k = Math.min(L / c.cadre.l, H / c.cadre.h); return [Math.round(c.cadre.l * k), Math.round(c.cadre.h * k)]; };
  const poserReperes = (boite, c, noms) => {
    boite.innerHTML = '';
    for (const q of reperes()) {
      const u = (q.x - c.cadre.x0) / c.cadre.l, v = (q.z - c.cadre.z0) / c.cadre.h;
      if (u < 0 || v < 0 || u > 1 || v > 1) continue;
      const e = document.createElement('span');
      e.className = `mc-repere mc-${q.sorte}`;
      e.style.left = `${(u * 100).toFixed(2)}%`; e.style.top = `${(v * 100).toFixed(2)}%`;
      e.innerHTML = q.sorte === 'tampon' ? (noms ? dessinTampon({ ...q.tampon, id: `plan-${q.tampon.id}` }, q.lieuJa, 34) : `<em style="background:${q.tampon.encre}"></em>`) : ICONES[q.sorte];
      if (noms && q.nom) { const b = document.createElement('small'); b.textContent = q.nom; e.append(b); if (u > 0.72) e.classList.add('a-gauche'); }
      boite.append(e);
    }
  };
  const rafraichir = () => {
    if (getComputedStyle(petite).display === 'none') return false;
    const c = carteDe(n);
    const max = parseFloat(getComputedStyle(petite).getPropertyValue('--cote')) || 190;
    const [l, h] = tailleDans(c, max, max * 0.8);
    petite.style.width = `${l}px`; petite.style.height = `${h}px`;
    P.l = l; P.h = h;
    poser(P.toile, c, l, h);
    poserReperes(P.reperes, c, false);
    vx = NaN;
    return true;
  };
  const placer = (V, l, h, c, x, z, cap) => {
    const u = Math.min(1, Math.max(0, (x - c.cadre.x0) / c.cadre.l)), v = Math.min(1, Math.max(0, (z - c.cadre.z0) / c.cadre.h));
    V.fleche.style.transform = `translate(${(u * l).toFixed(1)}px, ${(v * h).toFixed(1)}px) translate(-50%, -50%) rotate(${(180 - (cap * 180) / Math.PI).toFixed(1)}deg)`;
  };
  let dernier = [0, 0, 0];
  const ouvrir = () => {
    if (!M || ouverte || n < 0 || !peut()) return;
    ouverte = true;
    grande.hidden = false;
    const couche = innerHeight <= 500 && innerWidth > innerHeight; // (un téléphone couché : la légende est à côté, balade.css)
    const c = carteDe(n), L = couche ? innerWidth - 330 : Math.min(innerWidth - 64, 760), H = innerHeight - (couche ? 48 : 210), [l, h] = tailleDans(c, L, H);
    G.boite.style.width = `${l}px`; G.boite.style.height = `${h}px`;
    poser(G.toile, c, l, h);
    poserReperes(G.reperes, c, true);
    placer(G, l, h, c, ...dernier);
    const liste = reperes(), r = restants(), legende = [`<span><i class="mc-l">${ICONES.fleche}</i>${T.toi}</span>`];
    for (const s of ['boutique', 'peintre']) if (liste.some((q) => q.sorte === s)) legende.push(`<span><i class="mc-l">${ICONES[s]}</i>${T[s]}</span>`);
    if (liste.some((q) => q.sorte === 'tampon')) legende.push(`<span><i class="mc-l mc-rond"></i>${T.tampon}</span>`);
    grande.querySelector('.plan-legende').innerHTML = legende.join('') + (r ? `<small>${T.cache(r)}</small>` : '');
    auChangement(true);
  };
  const fermer = () => { if (!ouverte) return; ouverte = false; grande.hidden = true; auChangement(false); };
  // (la carte garde ses appuis pour elle : ni la caméra ni une action du monde ne les reçoivent)
  for (const e of ['pointerdown', 'pointerup', 'touchstart', 'mousedown', 'click', 'wheel']) petite.addEventListener(e, (q) => q.stopPropagation(), { passive: true });
  petite.addEventListener('click', () => { petite.blur(); ouvrir(); });
  grande.addEventListener('click', (e) => { if (e.target === grande || e.target.closest('.fermer')) fermer(); });
  addEventListener('resize', () => { if (M && n >= 0) { fermer(); rafraichir(); } });

  return {
    ouvrir, fermer, ouverte: () => ouverte,
    /** Un nouveau lieu (ou null : pas de carte). titre : son nom. */
    installer(lieu, titre) {
      fermer();
      M = lieu; n = -1; cartes = []; zones = [];
      if (M) {
        zones = morceauxDe(M.lieu);
        cartes = zones.map((z) => ({ cadre: cadrer(z), fond: null, saison: null }));
        if (!zones.length) M = null;
      }
      petite.hidden = !M;
      if (M) grande.querySelector('.plan-titre').textContent = titre;
    },
    /** De même, le jeu commencé : la carte est peinte un peu entre deux images, et n'apparaît qu'une fois prête. ou : { x, z, cap }, le voyageur ; attendre : chantier.js, parMorceaux. */
    async installerEnJouant(lieu, titre, ou, attendre) {
      this.installer(lieu, titre);
      if (!M) return;
      petite.hidden = true;
      M = null;
      await attendre(Infinity);
      const q = cartes[morceauEn(ou.x, ou.z)], saison = lieu.saison, g = peindreFond(THREE, rendu, lieu, q.cadre, COTE, 14);
      let s;
      while (!(s = g.next()).done) { await s.value; await attendre(Infinity); }
      Object.assign(q, { fond: s.value, saison });
      petite.hidden = false;
      M = lieu;
      this.maj(ou.x, ou.z, ou.cap);
    },
    /** Des repères ont changé (un tampon trouvé). */
    changer() { if (M && n >= 0) rafraichir(); },
    /** À chaque image : la flèche ; un autre morceau du lieu : son plan. */
    maj(x, z, cap) {
      if (!M) return;
      const i = zones.length > 1 ? morceauEn(x, z) : 0;
      if (i !== n || cartes[i].saison !== M.saison) { n = i; if (!rafraichir()) { n = -1; return; } }
      dernier = [x, z, cap];
      const c = cartes[n], seuil = c.cadre.l / P.l / 4;
      if (Math.abs(x - vx) < seuil && Math.abs(z - vz) < seuil && Math.abs(cap - va) < 0.03) return;
      vx = x; vz = z; va = cap;
      placer(P, P.l, P.h, c, x, z, cap);
    },
    /** (les essais) où tombe un point du monde sur la petite carte, en pixels. */
    projeter(x, z) { const c = cartes[n]; return [((x - c.cadre.x0) / c.cadre.l) * P.l, ((z - c.cadre.z0) / c.cadre.h) * P.h]; },
    get cadre() { return cartes[n]?.cadre; },
    get morceaux() { return zones; },
  };
}
