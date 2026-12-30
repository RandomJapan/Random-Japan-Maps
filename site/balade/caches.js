// ================================================================
//  Ce qui est caché ne se dessine pas (V4.1, 2026-12-30). Le S20 FE du propriétaire tenait 23 images par seconde à Beppu, freiné par le nombre de triangles ; or la moitié
//  de ceux qu'on lui donnait (60 % à Tsubosaka) étaient dans des morceaux tout entiers derrière une maison, un mur, une colline.
//
//  Comment : une fois le décor dessiné, on demande à la carte graphique si la maquette d'un morceau se verrait (quelques colonnes, sans couleur, qui ne laissent rien dans l'image).
//  La réponse arrive une ou deux images plus tard. Trois « non » de suite, et le morceau n'est plus dessiné ; un « oui », et il revient à l'image suivante.
//   - Un morceau dont on ne sait rien est dessiné. Dans le doute (un saut de la caméra, une réponse qui tarde, un morceau tout près), aussi.
//   - Seul ce qui ne bouge pas peut en cacher un autre (renderOrder : le décor, puis les maquettes, puis tout le reste) : une tête qui passe ne fait rien clignoter.
//   - Ce qui touche presque la caméra (un tronc qu'elle traverse) ne cache rien : il couvre toute l'image un instant, et n'y est plus l'instant d'après.
//   - Un morceau coupé par le bord de l'image, et qui y entre (la caméra tourne), est dessiné : personne n'a pu voir la part qui arrive.
//   - La maquette s'élargit avec la vitesse de la caméra : on voit venir le coin de rue avant de le tourner.
//   - La maquette de chaque morceau est faite par les ouvriers du chantier, avec ses carreaux (carreaux.js, colonnes).
//   - Un appareil qui répondrait n'importe quoi ne cache rien : un témoin, juste devant la caméra, doit d'abord être vu ; s'il ne l'est pas, tout se dessine jusqu'à la fin de la visite.
//   - Un morceau caché garde son ombre : il ne manque qu'à l'image, pas à la carte des ombres.
//  Et la carte des ombres ne reçoit que les ombres qui peuvent tomber dans l'image : ce qui est dans le dos du voyageur, et dont l'ombre y reste, n'y est plus dessiné.
//  Rien d'autre n'en dépend : hors du dessin, `visible` n'est jamais changé.
// ================================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';

/** L'ordre du dessin : le décor où se trouve la caméra, le reste de ce qui ne bouge pas, les maquettes, ce qui touche presque la caméra ; puis tout le reste (0 et plus). */
export const RANG = { dedans: -4, decor: -3, essai: -2, contre: -1 };
/** Combien de « non » de suite ; à moins de tant de mètres, on ne demande pas ; un saut de la caméra (m) ; une réponse trop vieille (ms). */
const NON = 3, PRES = 3, SAUT = 2.5, TARD = 600;
/** Une eau : la hauteur de ses vagues (m). */
const VAGUE = new THREE.Vector3(0.5, 2, 0.5);
/** À moins de tant de mètres de la caméra, un morceau du décor ne cache plus rien. */
const CONTRE = 3;
/** Par image, au plus : les morceaux cachés (ils doivent revenir vite), les autres (à tour de rôle). Un morceau caché, la caméra immobile : une demande toutes les REPOS ms ; en marche : EN_MARCHE. */
const CACHES = 96, AUTRES = 14, REPOS = 180, EN_MARCHE = 25;
/** La marge de la maquette (m), celle d'un personnage qui bouge, et de combien elle s'élargit : le chemin de la caméra pendant AVANCE secondes, vu de derrière un coin proche (jusqu'à LEVIER fois plus au loin). */
const MARGE = 0.4, GESTE = 0.4, AVANCE = 0.12, LEVIER = 6, LARGE = 2;
/** Un morceau coupé par le bord entre dans l'image dès qu'il y avance de tant de radians par seconde. */
const ENTREE = 0.06;
/** Le témoin : une question toutes les TEMOIN ms ; à la deuxième réponse fausse de suite, on ne croit plus l'appareil. */
const TEMOIN = 1000, FAUX = 2;
/** Les ombres : de combien on élargit le champ (radians : la caméra tourne, et la carte sert deux images), jusqu'à combien, et la plus longue ombre (m). */
const ANGLE = 0.16, ANGLE_MAX = 0.6, OMBRE = 200;

export function creerCaches(rendu, parent) {
  const gl = rendu.getContext(), morceaux = [], masques = [], libres = [], attendues = [], essais = new THREE.Group();
  const champ = new THREE.Frustum(), vue = new THREE.Matrix4(), oeil = new THREE.Vector3(), avant = new THREE.Vector3(Infinity);
  let heureAvant = 0, vitesse = 0, tour = 0, demandes = 0;
  // (pour les ombres : le champ élargi de la caméra pendant qu'on dessine l'image, sinon rien ; son regard, l'image d'avant ; le point le plus bas du lieu)
  const autour = new THREE.Frustum(), regard = new THREE.Vector3(0, 0, -1), regardAvant = regard.clone(), rayon = new THREE.Vector3(), coin = new THREE.Vector3();
  let enImage = false, bas = Infinity, rotation = 0, sansOmbre = 0;

  // Toutes les maquettes dans une seule forme (la carte graphique n'a rien à changer d'une demande à l'autre) : coin, vers où un sommet s'écarte quand la maquette s'élargit
  const forme = new THREE.BufferGeometry(), large = { value: 0 }, places = [], coins = [], faces = [];
  const matiere = new THREE.ShaderMaterial({
    uniforms: { large }, colorWrite: false, depthWrite: false,
    vertexShader: 'attribute vec3 coin; uniform float large; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position + coin * large, 1.0); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
  });
  const SOMMET = new THREE.Vector3(), COIN = new THREE.Vector3(), FACES = [0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3];
  /** Ajoute une maquette ; renvoie sa part de la forme : [départ, combien]. */
  const dresser = (L, matrice) => {
    const debut = faces.length;
    for (let q = 0; q < L.length; q += 6) {
      const s = places.length / 3;
      for (let k = 0; k < 8; k++) {
        SOMMET.set(L[q + (k & 1 ? 3 : 0)], L[q + (k & 2 ? 4 : 1)], L[q + (k & 4 ? 5 : 2)]).applyMatrix4(matrice);
        COIN.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1).transformDirection(matrice).multiplyScalar(Math.sqrt(3));
        places.push(SOMMET.x, SOMMET.y, SOMMET.z); coins.push(COIN.x, COIN.y, COIN.z);
      }
      for (const f of FACES) faces.push(s + f);
    }
    return [debut, faces.length - debut];
  };
  essais.visible = false;
  parent.add(essais);

  /** Une demande : la question s'ouvre juste avant le dessin de la maquette, se ferme juste après. */
  const essai = (i) => essais.children[i] || (() => {
    const b = new THREE.Mesh(forme, matiere), u = b.userData;
    b.renderOrder = RANG.essai;
    b.frustumCulled = b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
    b.raycast = () => {};
    b.onBeforeRender = () => { forme.setDrawRange(...u.part); large.value = u.large; matiere.uniformsNeedUpdate = true; gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, u.question); };
    b.onAfterRender = () => { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); };
    essais.add(b);
    return b;
  })();
  const demander = (p, t, large) => {
    const b = essai(demandes++), question = libres.pop() || gl.createQuery();
    Object.assign(b.userData, { question, part: p.part, large });
    if (p.corps) b.matrixWorld.makeTranslation(p.corps.x, p.corps.y, p.corps.z); else b.matrixWorld.identity();
    p.demande = t;
    p.attend = true;
    attendues.push([p, question, t]);
  };
  /** De combien la maquette d'un morceau à d mètres s'élargit (m). */
  const marge = (d) => MARGE + Math.min(LARGE, vitesse * AVANCE * Math.min(LEVIER, d / 3));
  // (le témoin : un cube de vingt centimètres, tout contre la caméra : rien ne peut être devant ; sur : il a été vu ; menteur : on ne demande plus rien)
  const temoin = { part: dresser([-0.1, -0.1, -0.1, 0.1, 0.1, 0.1], vue.identity()), corps: new THREE.Vector3(), attend: false, demande: -Infinity, depuis: 0, non: 0 };
  let sur = false, menteur = false;
  /** Un bord de l'image coupe-t-il ce morceau, qui y avance de plus de `seuil` mètres depuis l'image d'avant ? (bords : de combien il dépasse chacun des quatre, vers l'intérieur) */
  const entrer = ({ boite: { min, max }, bords }, seuil) => {
    let oui = false;
    for (let i = 0; i < 4; i++) {
      const { normal: n, constant } = champ.planes[i];
      const q = (n.x > 0 ? max.x : min.x) * n.x + (n.y > 0 ? max.y : min.y) * n.y + (n.z > 0 ? max.z : min.z) * n.z + constant;
      if (q - bords[i] > seuil && (n.x > 0 ? min.x : max.x) * n.x + (n.y > 0 ? min.y : max.y) * n.y + (n.z > 0 ? min.z : max.z) * n.z + constant < 0) oui = true;
      bords[i] = q;
    }
    return oui;
  };
  /** Les réponses arrivées, dans l'ordre des questions. */
  const relever = (t) => {
    let n = 0;
    for (; n < attendues.length; n++) {
      const [p, question, quand] = attendues[n];
      if (!gl.getQueryParameter(question, gl.QUERY_RESULT_AVAILABLE)) { if (t - quand > TARD) montrerTout(); break; }
      const vu = gl.getQueryParameter(question, gl.QUERY_RESULT);
      libres.push(question);
      p.attend = false;
      if (p === temoin) {
        p.non = vu ? 0 : p.non + 1;
        sur ||= !!vu;
        menteur = p.non >= FAUX;
        continue;
      }
      if (quand < p.depuis) continue; // (posée avant un saut de la caméra : elle ne vaut plus rien)
      p.non = vu ? 0 : p.non + 1;
      p.cache = sur && p.non >= NON;
    }
    attendues.splice(0, n);
  };
  const montrerTout = () => { const t = performance.now(); for (const p of morceaux) { p.cache = false; p.non = 0; p.depuis = t; } };
  const remontrer = () => { for (const m of masques) m.visible = true; masques.length = 0; };

  /** Masque ce dont l'ombre ne peut pas tomber dans l'image : la boîte, étirée jusqu'au sol dans le sens de la lumière, est tout entière d'un côté du champ. */
  const ecarter = (lumiere) => {
    rayon.setFromMatrixPosition(lumiere.target.matrixWorld).sub(oeil.setFromMatrixPosition(lumiere.matrixWorld)).normalize();
    for (const { m, boite: { min, max } } of morceaux) {
      if (!m.visible) continue;
      const loin = Math.min(OMBRE, (max.y - bas) / Math.max(0.05, -rayon.y));
      for (const { normal: n, constant } of autour.planes) {
        if ((n.x > 0 ? max.x : min.x) * n.x + (n.y > 0 ? max.y : min.y) * n.y + (n.z > 0 ? max.z : min.z) * n.z + constant + Math.max(0, n.dot(rayon) * loin) < 0) { masques.push(m); break; }
      }
    }
    sansOmbre = masques.length;
    for (const m of masques) m.visible = false;
  };
  // (entre le choix de ce qui se dessine et le dessin, three.js fait la carte des ombres : ce qui est caché dans l'image y revient, ce dont l'ombre ne s'y verrait pas en sort)
  const ombres = rendu.shadowMap.render;
  rendu.shadowMap.render = function (lumieres, ...a) {
    remontrer();
    if (enImage && lumieres.length === 1 && lumieres[0].isDirectionalLight && (this.autoUpdate || this.needsUpdate)) ecarter(lumieres[0]);
    try { return ombres.call(this, lumieres, ...a); } finally { remontrer(); }
  };
  // (l'image perdue, puis rendue par le navigateur : ses questions sont parties avec elle)
  rendu.domElement.addEventListener('webglcontextrestored', () => { libres.length = attendues.length = 0; sur = temoin.attend = false; for (const p of morceaux) p.attend = false; montrerTout(); });

  /** La caméra est-elle à moins de CONTRE mètres de la maquette ? */
  const contre = ({ L, inverse }) => {
    const { x, y, z } = coin.copy(oeil).applyMatrix4(inverse);
    for (let q = 0; q < L.length; q += 6) {
      const a = Math.max(L[q] - x, 0, x - L[q + 3]), b = Math.max(L[q + 1] - y, 0, y - L[q + 4]), c = Math.max(L[q + 2] - z, 0, z - L[q + 5]);
      if (a * a + b * b + c * c < CONTRE * CONTRE) return true;
    }
    return false;
  };

  return {
    /** Pour les outils : tout dessiner, même ce qui est caché. */
    arrete: false,
    /** Pour les outils : combien de morceaux suivis, cachés, sans ombre à calculer, et de demandes à la dernière image. */
    get compte() { return { sur, menteur, suivis: morceaux.length, caches: morceaux.filter((p) => p.cache).length, demandes, attendues: attendues.length, sansOmbre }; },
    /** Pour les outils : tout ce qu'on suit. */
    liste: () => morceaux,
    /** Un maillage immobile : le décor, le sol, l'eau. cacheur : il peut en cacher d'autres (il s'écrit dans la profondeur). */
    fixe(m, cacheur = true) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox.clone();
      if (b.isEmpty()) return; // (un modèle sans rien à dessiner)
      if (!cacheur) b.expandByVector(VAGUE); // (ses vagues sont dessinées par la carte graphique : sa forme est plate)
      if (cacheur) m.renderOrder = RANG.decor;
      m.updateWorldMatrix(true, false);
      const L = m.geometry.userData.colonnes || [...b.min, ...b.max]; // (ses colonnes, comptées par l'ouvrier, ou sa boîte s'il n'en a pas fait : une eau, un objet fait sur la page)
      morceaux.push({ m, boite: b.applyMatrix4(m.matrixWorld), cache: false, non: 0, attend: false, demande: 0, depuis: 0, dehors: true, bords: [0, 0, 0, 0], corps: null, cacheur, L, inverse: m.matrixWorld.clone().invert(), part: dresser(L, m.matrixWorld) });
      bas = Math.min(bas, morceaux.at(-1).boite.min.y);
    },
    /** Quelqu'un, une bête, un marchand : o, tout ce qui le dessine ; corps, où il est ({ x, y, z }) ; rayon, haut : la place qu'il prend, gestes compris (m), davantage s'il tient quelque chose de long. */
    vivant(o, corps, rayon = 0.9, haut = 2.6) {
      const boite = new THREE.Box3(), b = new THREE.Box3();
      let sol = -0.2;
      o.updateWorldMatrix(true, true);
      o.traverse(({ isMesh, geometry, matrixWorld }) => {
        if (!isMesh || !geometry.attributes.position?.count) return;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        b.copy(geometry.boundingBox).applyMatrix4(matrixWorld);
        for (const k of ['x', 'z']) rayon = Math.max(rayon, b.max[k] - corps[k] + GESTE, corps[k] - b.min[k] + GESTE);
        haut = Math.max(haut, b.max.y - corps.y + GESTE);
        sol = Math.min(sol, b.min.y - corps.y);
      });
      const L = [-rayon, sol, -rayon, rayon, haut, rayon];
      morceaux.push({ m: o, boite, cache: false, non: 0, attend: false, demande: 0, depuis: 0, dehors: true, bords: [0, 0, 0, 0], corps, L, part: dresser(L, vue.identity()) });
    },
    /** Juste avant le dessin de l'image : masque ce qui est caché, et choisit ce qu'on demande. */
    avant(camera) {
      if (this.arrete || menteur || gl.isContextLost()) return;
      const t = performance.now();
      camera.updateMatrixWorld();
      enImage = true;
      oeil.setFromMatrixPosition(camera.matrixWorld);
      const chemin = oeil.distanceTo(avant), dt = (t - heureAvant) / 1000;
      avant.copy(oeil);
      heureAvant = t;
      if (!(chemin < SAUT)) { montrerTout(); vitesse = 0; } else if (dt > 0.001) vitesse += (Math.min(20, chemin / dt) - vitesse) * 0.5;
      relever(t);
      if (menteur) { enImage = false; return; }
      champ.setFromProjectionMatrix(vue.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
      camera.getWorldDirection(regard);
      rotation = dt > 0.001 ? regard.angleTo(regardAvant) / dt : 0;
      regardAvant.copy(regard);
      const { elements: e } = vue.copy(camera.projectionMatrix), plus = ANGLE + Math.min(ANGLE_MAX, rotation * 0.1);
      for (const i of [0, 5]) e[i] = 1 / Math.tan(Math.min(1.5, Math.atan(1 / e[i]) + plus));
      autour.setFromProjectionMatrix(vue.multiply(camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
      demandes = 0;
      if (faces.length !== (forme.index?.count ?? 0)) {
        forme.dispose();
        forme.setAttribute('position', new THREE.Float32BufferAttribute(places, 3)); forme.setAttribute('coin', new THREE.Float32BufferAttribute(coins, 3)); forme.setIndex(faces);
      }
      if (!temoin.attend && t - temoin.demande >= TEMOIN) { temoin.corps.copy(oeil).addScaledVector(regard, camera.near + 0.15); demander(temoin, t, 0); }
      const attente = vitesse > 0.4 ? EN_MARCHE : REPOS, n = morceaux.length;
      let caches = 0, autres = 0;
      tour = n ? (tour + 1) % n : 0;
      // (on commence chaque fois par un autre : quand il y en a trop, chacun a son tour)
      const montres = [];
      for (let i = 0; i < n; i++) {
        const p = morceaux[(i + tour * 7) % n], { m, corps } = p;
        if (!m.visible || !m.parent?.visible) continue;
        if (corps) { const { x, y, z } = corps, { L } = p; p.boite.min.set(x + L[0], y + L[1], z + L[2]); p.boite.max.set(x + L[3], y + L[4], z + L[5]); }
        if (!champ.intersectsBox(p.boite)) { p.dehors = true; continue; }
        // (il arrive dans l'image, ou il y entre par le bord : ce qu'on savait de lui ne vaut plus)
        const d = p.boite.distanceToPoint(oeil), arrive = entrer(p, ENTREE * d * dt) || p.dehors;
        p.dehors = false;
        if (p.cacheur && m.renderOrder !== RANG.dedans) m.renderOrder = d < CONTRE && contre(p) ? RANG.contre : RANG.decor;
        if (d < PRES || arrive) { p.cache = false; p.non = 0; continue; }
        if (p.cache) {
          masques.push(m);
          if (!p.attend && t - p.demande >= attente && caches < CACHES) { caches++; demander(p, t, marge(d)); }
        } else if (!p.attend) montres.push([p, d]);
      }
      // (d'abord ceux qui ont déjà dit « non », puis ceux qu'on n'a pas interrogés depuis le plus longtemps)
      montres.sort(([a], [b]) => b.non - a.non || a.demande - b.demande);
      for (const [p, d] of montres) { if (autres >= AUTRES * (p.non ? 2 : 1)) break; autres++; demander(p, t, marge(d)); }
      for (let i = 0; i < essais.children.length; i++) essais.children[i].visible = i < demandes;
      essais.visible = demandes > 0;
      for (const m of masques) m.visible = false;
    },
    /** Juste après : plus rien de masqué, plus de maquettes (un reflet, une photo, une carte se dessinent sans elles). */
    apres() { remontrer(); essais.visible = enImage = false; },
  };
}
