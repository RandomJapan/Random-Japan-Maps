// ================================================================
//  Les lumières de la nuit : autour de chaque lanterne allumée, un halo (un disque doux face à l'écran), et sa
//  lumière qui tombe sur ce qui l'entoure (le sol, les marches, les murs, les personnages : styles.js,
//  LAMPES_GLSL ; d'abord, une flaque à plat à la hauteur du sol, qui flottait en arcs de cercle sur les pentes
//  et les escaliers). Rien le jour : elles s'allument avec la nuit (balade.js : M.nuit), comme les lanternes
//  elles-mêmes (styles.js : « lumiere »). Les halos : une seule forme, quel que soit leur nombre ; la lumière :
//  les NB_LAMPES lampes les plus proches de ce que regarde la caméra, choisies à chaque image.
//  lumieres : [{ x, y, z (la flamme), halo (son rayon, en m), sol (la hauteur du sol dessous ; null : une lampe
//  sans sol proche), r (jusqu'où elle éclaire le sol, depuis son pied), c (la couleur, « #rrggbb » ; une lumière
//  chaude par défaut), mobile (2026-10-24 : la lampe bouge, ses x, y, z sont relus à chaque image : la luciole dorée
//  de Gokayama ; son halo est le sien, halo : 0 ; éteinte, on la range sous le sol, y −500 : elle ne compte plus), jour (2026-10-29 : allumée aussi le jour, sa lumière sans son halo :
//  les bougies d'une grotte, aux Trente Bouddhas) }]
// ================================================================
import { NB_LAMPES } from './styles.js';

import { allumeIci, groupeDe } from './vivant-glsl.js';

const CHAUD = '#ffc879';
// la force des lampes sur ce qu'elles éclairent (la couleur de la surface × la leur × FORCE, tout près)
const FORCE = 1.5;

/** lampes : les uniformes des lampes (styles.js, matieresStyle : lampesPos, lampesCouleur). */
export function creerLueurs(THREE, lumieres, lampes) {
  const groupe = new THREE.Group();
  const nuit = { value: 0 }, focale = { value: 800 }, allume = { value: 1 }; // (allume : le temps vivant, vie.js ; les lanternes s'allument par groupes, vivant-glsl.js ; 1 : toutes)
  const couleur = new THREE.Color();

  // les halos : un point par lanterne, sa taille à l'écran selon la distance (comme un disque du monde)
  {
    const n = lumieres.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), taille = new Float32Array(n), tour = new Float32Array(n);
    lumieres.forEach((l, i) => {
      pos.set([l.x, l.y, l.z], i * 3);
      col.set(couleur.set(l.c || CHAUD).toArray(), i * 3);
      taille[i] = l.halo ?? 0.6;
      tour[i] = groupeDe(l.x, l.z);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('teinte', new THREE.BufferAttribute(col, 3));
    g.setAttribute('taille', new THREE.BufferAttribute(taille, 1));
    g.setAttribute('tour', new THREE.BufferAttribute(tour, 1));
    const halos = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { nuit, focale, allume },
      vertexShader: `
        attribute vec3 teinte;
        attribute float taille, tour;
        uniform float focale, allume;
        varying vec3 vTeinte;
        varying float vLoin;
        void main() {
          vec4 vue = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * vue;
          gl_PointSize = 2.0 * taille * focale / max(0.5, -vue.z);
          vTeinte = teinte;
          vLoin = (1.0 - smoothstep(70.0, 180.0, -vue.z)) * clamp(allume * 2.0 - tour, 0.0, 1.0);
        }`,
      fragmentShader: `
        uniform float nuit;
        varying vec3 vTeinte;
        varying float vLoin;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          // (il s'éteint tout à fait au bord du disque : la queue de la courbe, 1,5 % au bord, devenait à l'écran (en sRGB)
          // un disque gris au bord net, de près ; 2026-10-29, Motonosumi)
          float a = (exp(-r * r * 4.0) * 0.8 + (1.0 - smoothstep(0.0, 0.3, r)) * 0.45) * (1.0 - smoothstep(0.65, 1.0, r));
          gl_FragColor = vec4(vTeinte * a * nuit * vLoin, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halos.frustumCulled = false;
    halos.renderOrder = 3;
    groupe.add(halos);
  }

  // la lumière des lampes : sa portée, depuis la flamme, va jusqu'au bord de ce qu'elle éclaire au sol (r)
  const liste = lumieres.map((l) => {
    const h = l.sol != null ? Math.max(0.3, l.y - l.sol) : 0.8, r = l.sol != null ? l.r ?? 2 : (l.halo ?? 0.6) * 3;
    return { x: l.x, y: l.y, z: l.z, portee: Math.hypot(r, h) * 1.05, c: new THREE.Color(l.c || CHAUD), d: 0, mobile: l.mobile ? l : null, jour: !!l.jour };
  });
  // (le jour, seules celles qui brillent aussi le jour comptent : sans elles, la boucle des lampes s'arrête tout de suite)
  const toutes = liste.slice(), triJour = liste.filter((l) => l.jour), dir = new THREE.Vector3(), vise = new THREE.Vector3();
  const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /**
   * Les lampes qui comptent le plus pour l'image : les plus proches d'un point 8 m devant la caméra. Celles qui
   * entrent dans la liste ou en sortent (la caméra bouge) s'allument et s'éteignent doucement : leur force baisse
   * jusqu'à 0 à la distance de la première lampe laissée de côté.
   */
  function choisir(n, camera, vif) {
    const P = lampes.lampesPos.value, Cl = lampes.lampesCouleur.value, Z = lampes.lampesZone.value;
    const tri = n > 0.01 ? toutes : triJour;
    if (!tri.length) { P[0].w = 0; Z.w = 0; return; }
    camera.getWorldDirection(dir);
    vise.copy(camera.position).addScaledVector(dir, 8);
    for (const l of tri) {
      if (l.mobile) { l.x = l.mobile.x; l.y = l.mobile.y; l.z = l.mobile.z; }
      // (une lampe mobile éteinte est rangée sous le sol, y −500 : elle ne compte pas. Gardée, elle agrandissait la boule des
      // lampes jusqu'à 500 m sous terre, et chaque pixel faisait la boucle des lampes : de jour, l'éclat de la hutte d'Udo
      // coûtait 0,1 à 0,3 ms par image à la carte graphique, 2026-10-31 ; la nuit, les lueurs de Beppu, du Pavillon d'or…)
      l.d = l.y < -400 ? Infinity : Math.hypot(l.x - vise.x, l.y - vise.y, l.z - vise.z);
    }
    tri.sort((a, b) => a.d - b.d);
    let k = Math.min(NB_LAMPES, tri.length);
    while (k > 0 && tri[k - 1].d === Infinity) k--;
    if (!k) { P[0].w = 0; Z.w = 0; return; }
    const coupe = tri.length > k && tri[k].d < Infinity ? tri[k].d : Infinity;
    const cp = camera.position;
    for (let i = 0; i < k; i++) {
      const l = tri[i];
      const f = (coupe < Infinity ? 1 - lisse(coupe * 0.75, coupe, l.d) : 1) * (1 - lisse(70, 160, Math.hypot(l.x - cp.x, l.y - cp.y, l.z - cp.z)));
      P[i].set(l.x, l.y, l.z, l.portee);
      Cl[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(FORCE * (l.jour ? 1 : vif === null ? n : vif * (l.mobile ? n : allumeIci(n, l.x, l.z))) * f);
    }
    if (k < NB_LAMPES) P[k].w = 0;
    // la boule qui les contient (son centre : la moyenne des lampes)
    Z.set(0, 0, 0, 0);
    for (let i = 0; i < k; i++) Z.x += tri[i].x / k, Z.y += tri[i].y / k, Z.z += tri[i].z / k;
    for (let i = 0; i < k; i++) Z.w = Math.max(Z.w, Math.hypot(tri[i].x - Z.x, tri[i].y - Z.y, tri[i].z - Z.z) + tri[i].portee);
  }

  return {
    groupe,
    /** nuit : 0 à 1 ; f : la focale de la caméra en pixels de l'image (la taille des halos) ; camera : pour choisir les lampes ; soir (le temps vivant : 0 à 1) : jusqu'où les lanternes sont allumées, avant même la nuit (leur lumière se voit moins tant que le ciel est clair). */
    maj(n, f, camera, soir = null) {
      const vif = soir === null ? null : 0.5 + 0.5 * n;
      nuit.value = soir === null ? n : vif;
      if (soir !== null) { allume.value = soir; n = soir; }
      focale.value = f;
      groupe.visible = n > 0.01;
      choisir(n, camera, vif);
    },
  };
}
