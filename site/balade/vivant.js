// ================================================================
//  Un Japon vivant (2026-12-23, la V2 du propriétaire : instructions/Monde-vivant-V2). L'heure et la météo (temps-vivant.js) deviennent ici ce qu'on voit :
//  la lumière du matin et du soir, les nuages, la pluie, le sol mouillé et ses flaques. balade.js lit et applique ; ce module ne connaît pas le jeu.
//  Tout est calculé : aucune image à charger, aucune bibliothèque. Un lieu qui n'est pas « vivant » n'en charge rien.
// ================================================================
import { ABRI_GLSL } from './styles.js';
import { MATIERES } from './textures.js';
import { lumiereDe, lisse, tirage } from './temps-vivant.js';

const PI = Math.PI;

// ---------------------------------------------------------------- La lumière de l'heure
/** Les couleurs de chaque moment (haut, horizon : le ciel ; ciel, sol, ambiance : ce qui éclaire les ombres ; soleil, force : × celle du lieu ; lueur : autour du soleil). */
const MOMENTS = {
  soir: { haut: '#5877c6', horizon: '#ffc08a', ciel: '#dcbfd0', sol: '#c39271', ambiance: 1.24, soleil: '#ff9f58', force: 1.12, lueur: '#ff8d48' },
  matin: { haut: '#7fb0ee', horizon: '#ffdccb', ciel: '#d3d6f4', sol: '#c9b69e', ambiance: 1.3, soleil: '#ffcb9a', force: 1.0, lueur: '#ffb18c' },
  bleu: { haut: '#28397e', horizon: '#9c86b8', ciel: '#6772b6', sol: '#4b4159', ambiance: 0.98, lueur: '#d9788a' },
  // un ciel couvert, le jour ; la nuit, il assombrit à peine
  gris: { haut: '#8496ad', horizon: '#c6d0d9', ciel: '#c3d0de', sol: '#a3a592', ambiance: 1.5 },
};

/**
 * La lumière d'un lieu selon l'heure et les nuages. jour : { lumiere: { ciel, sol, ambiance, soleil, force }, cielHaut, horizon } (celle du lieu, au pixel près
 * en pleine journée) ; nuit : { ciel, sol, ambiance, lune, force, haut, horizon } (celle du jeu, en pleine nuit) ; soleil : la direction de sa lumière ; o : { couchant,
 * levant (où le soleil se couche et se lève, [x, z]), bas (sa hauteur la plus basse, en degrés : plus bas, les ombres couvriraient tout) }.
 * maj(heure, nuages, brume) remplit et renvoie R ; rien n'est créé à chaque image.
 */
export function creerLumiere(THREE, { jour, nuit, soleil, brume }, o = {}) {
  const C = (v) => new THREE.Color(v), D = jour.lumiere;
  const J = { haut: C(jour.cielHaut), horizon: C(jour.horizon), ciel: C(D.ciel), sol: C(D.sol), soleil: C(D.soleil) };
  const N = { haut: C(nuit.haut), horizon: C(nuit.horizon), ciel: C(nuit.ciel), sol: C(nuit.sol), soleil: C(nuit.lune) };
  const K = Object.fromEntries(Object.entries(MOMENTS).map(([k, m]) => [k, Object.fromEntries(Object.entries(m).map(([a, v]) => [a, typeof v === 'string' ? C(v) : v]))]));
  const R = {
    haut: C(), horizon: C(), ciel: C(), sol: C(), soleil: C(), ambiance: 1, force: 1, dir: new THREE.Vector3(...soleil).normalize(), nuit: 0, etoiles: 0, lampes: 0,
    couchant: new THREE.Vector4(1, 1, 1, 0), disque: new THREE.Vector4(1, 0.95, 0.85, 1), eau: C('#ffffff'), voile: 0, bas: C(), brume: [...brume], nuages: 0, bleu: 0, or: 0,
  };
  const d0 = R.dir.clone(), h0 = Math.asin(d0.y), a0 = Math.atan2(d0.x, d0.z), bas = Math.min(h0, ((o.bas ?? 15) * PI) / 180);
  const cap = ([x, z]) => { const d = Math.atan2(x, z) - a0; return Math.atan2(Math.sin(d), Math.cos(d)); };
  const versSoir = cap(o.couchant || [-1, 0.25]), versMatin = cap(o.levant || [1, 0.25]);
  const gris = C(), EAU_SOIR = C().setRGB(0.95, 0.62, 0.55), EAU_GRISE = C().setRGB(0.62, 0.66, 0.68), FORET = C(o.foret || '#3f6b47'), blanc = C('#ffffff');
  return {
    R,
    maj(heure, nuages = 0, brumeux = 0) {
      const L = lumiereDe(heure), M = L.aube > 0 ? K.matin : K.soir, or = L.or * (1 - 0.72 * nuages), bleu = L.bleu * (1 - 0.5 * nuages), clair = 1 - L.nuit;
      const couvre = nuages * (0.92 - 0.5 * L.nuit);
      for (const k of ['haut', 'horizon', 'ciel', 'sol']) {
        R[k].copy(J[k]).lerp(N[k], L.nuit).lerp(M[k], or).lerp(K.bleu[k], bleu);
        // (les nuages : gris clair le jour, un peu dorés au couchant, presque noirs la nuit)
        gris.copy(K.gris[k]).lerp(M[k], 0.45 * L.or).multiplyScalar(0.16 + 0.84 * clair * (1 - 0.35 * L.or));
        R[k].lerp(gris, couvre);
      }
      let amb = D.ambiance + (nuit.ambiance - D.ambiance) * L.nuit;
      amb += (M.ambiance - amb) * or; amb += (K.bleu.ambiance - amb) * bleu;
      amb += ((K.gris.ambiance + (nuit.ambiance * 0.92 - K.gris.ambiance) * L.nuit) - amb) * couvre;
      R.ambiance = amb;
      if (L.soleil > 0) { R.soleil.copy(J.soleil).lerp(M.soleil, L.or); R.force = D.force * L.soleil * (1 + (M.force - 1) * L.or) * (1 - 0.86 * nuages); } else { R.soleil.copy(N.soleil); R.force = nuit.force * L.lune * (1 - 0.7 * nuages); }
      // le soleil descend vers l'ouest en fin d'après-midi, monte de l'est au matin ; la lune éclaire d'où le lieu l'a toujours eue
      if (L.soleil > 0 && L.course !== 0) {
        const c = Math.abs(L.course), h = h0 + (bas - h0) * c, a = a0 + (L.course > 0 ? versSoir : versMatin) * c;
        R.dir.set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h));
      } else R.dir.copy(d0);
      R.nuit = L.nuit; R.lampes = L.lampes; R.or = L.or; R.bleu = L.bleu; R.nuages = nuages;
      R.etoiles = L.nuit * (1 - 0.92 * nuages);
      const lu = or > bleu ? M.lueur : K.bleu.lueur;
      R.couchant.set(lu.r, lu.g, lu.b, Math.max(or * 0.86, bleu * 0.42));
      R.disque.set(R.soleil.r, R.soleil.g, R.soleil.b, L.soleil * (1 - Math.min(1, nuages * 1.15)));
      // l'eau du lieu : dorée et plus sombre au couchant, grise sous les nuages (la nuit : ses propres couleurs, uniforme nuit) ; ce que les flaques reflètent en bas du ciel
      R.eau.copy(blanc).lerp(EAU_SOIR, 0.85 * or * clair).lerp(EAU_GRISE, nuages * clair * 0.9);
      R.voile = (0.08 * or + 0.14 * nuages) * clair + 0.12 * bleu;
      R.bas.copy(FORET).multiply(R.ciel).multiplyScalar(0.42 * R.ambiance);
      R.bas.r += FORET.r * R.soleil.r * R.force * 0.1; R.bas.g += FORET.g * R.soleil.g * R.force * 0.1; R.bas.b += FORET.b * R.soleil.b * R.force * 0.1;
      // la brume : sous l'averse le fond de la vallée s'efface ; jamais les vingt premiers mètres
      const b = Math.min(1, brumeux), p = 0.3 * nuages * (1 - b);
      R.brume[0] = brume[0] + (Math.min(brume[0], 26) - brume[0]) * lisse(0, 1, b + p * 0.6);
      R.brume[1] = brume[1] * Math.pow(Math.min(1, 190 / brume[1]), lisse(0, 1, b)) * (1 - 0.3 * p);
      return R;
    },
  };
}

// ---------------------------------------------------------------- Les flaques
const RETIENT = { [MATIERES.route]: 0.34, [MATIERES.terre]: 0.36, [MATIERES.dalles]: 0.24, [MATIERES.sable]: 0.2 };
/**
 * Où l'eau reste (r) et ce qui est à ciel ouvert (g), sur l'étendue fine du lieu, une fois pour toutes. exposer(hauteurs, nx, nz) : la carte graphique dit, d'après les
 * toits (ABRI_GLSL), ce que la pluie atteint à la hauteur du sol. Les flaques se posent sur un sol presque plat, à découvert, là où l'on marche ; jamais sous un pont, ni un toit,
 * ni dans la rivière. o : { graine, matiere(x, z), terrain(x, z), hauteur(x, z) (là où l'on marche), sec(x, z) (facultatif : jamais de flaque ici) }.
 */
export function carteFlaques(THREE, f, exposer, o) {
  const pas = Math.max(0.25, Math.sqrt(((f.x1 - f.x0) * (f.z1 - f.z0)) / 420000)), nx = Math.ceil((f.x1 - f.x0) / pas), nz = Math.ceil((f.z1 - f.z0) / pas);
  // la hauteur du sol, au mètre seulement (elle ne sert qu'à demander s'il pleut là)
  const gros = 4, mx = Math.ceil(nx / gros) + 1, mz = Math.ceil(nz / gros) + 1, H = new Float32Array(mx * mz);
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) H[j * mx + i] = o.terrain(f.x0 + (i + 0.5) * pas * gros, f.z0 + (j + 0.5) * pas * gros);
  const ouvert = exposer(H, mx, mz, nx, nz, pas), d = new Uint8Array(nx * nz * 2), h = tirage(o.graine ?? 1905);
  for (let k = 0; k < nx * nz; k++) d[k * 2 + 1] = ouvert ? ouvert[k] : 255;
  const liste = [], C = 2.3;
  for (let z = f.z0 + 2; z < f.z1 - 2; z += C) for (let x = f.x0 + 2; x < f.x1 - 2; x += C) {
    const t = h(), px = x + h() * C, pz = z + h() * C, rx = 0.38 + 0.8 * h() * h() + 0.25 * h(), rz = rx * (0.5 + 0.35 * h()), a = h() * PI, haut = 0.55 + 0.45 * h();
    if (t > (RETIENT[o.matiere(px, pz)] || 0)) continue;
    const y = o.terrain(px, pz), e = 0.6;
    if (Math.abs(o.terrain(px + e, pz) - o.terrain(px - e, pz)) + Math.abs(o.terrain(px, pz + e) - o.terrain(px, pz - e)) > 0.11) continue;
    if (Math.abs(o.hauteur(px, pz) - y) > 0.1 || o.sec?.(px, pz, rx)) continue;
    liste.push([px, pz, rx, rz, a, haut]);
    const R = rx * 1.35, i0 = Math.max(0, Math.floor((px - R - f.x0) / pas)), i1 = Math.min(nx - 1, Math.ceil((px + R - f.x0) / pas)), j0 = Math.max(0, Math.floor((pz - R - f.z0) / pas)), j1 = Math.min(nz - 1, Math.ceil((pz + R - f.z0) / pas));
    const ca = Math.cos(a), sa = Math.sin(a), b1 = h() * 6.3, b2 = h() * 6.3;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = f.x0 + (i + 0.5) * pas - px, dz = f.z0 + (j + 0.5) * pas - pz, u = (dx * ca + dz * sa) / rx, v = (-dx * sa + dz * ca) / rz, an = Math.atan2(v, u);
      const r = Math.hypot(u, v) * (1 + 0.13 * Math.sin(an * 2 + b1) + 0.1 * Math.sin(an * 3 + b2));
      if (r < 1.25) { const k = (j * nx + i) * 2, q = Math.round(255 * haut * (1 - r * 0.8)); if (q > d[k]) d[k] = q; }
    }
  }
  const texture = new THREE.DataTexture(d, nx, nz, THREE.RGFormat);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  const lire = (x, z, c) => { const i = Math.floor((x - f.x0) / pas), j = Math.floor((z - f.z0) / pas); return i < 0 || j < 0 || i >= nx || j >= nz ? (c ? 1 : 0) : d[(j * nx + i) * 2 + c] / 255; };
  return {
    texture, zone: [f.x0, f.z0, pas, 1], taille: [nx, nz], liste,
    /** Ce qui est à ciel ouvert, refait (le lieu s'est complété : vie.js, completer) ; les flaques restent où elles sont. */
    decouvrir(o) { for (let k = 0; k < o.length; k++) d[k * 2 + 1] = o[k]; texture.needsUpdate = true; },
    /** Ce que la pluie atteint au sol en x, z (0 à l'abri, 1 dehors). */
    ouvert: (x, z) => lire(x, z, 1),
    /** La profondeur de la flaque en x, z, en mètres (0 : pas d'eau ; deux ou trois centimètres au milieu). pleines : 0 à 1. Le même seuil que le sol dessiné (HUMIDE_GLSL). */
    fond(x, z, pleines) { const k = lire(x, z, 0), s = 1 - 0.94 * pleines; return k > s + 0.03 && lire(x, z, 1) > 0.5 ? Math.min(0.03, 0.008 + (k - s) * 0.05) : 0; },
  };
}

// ---------------------------------------------------------------- La pluie
const GOUTTES = 1400, BOITE = [26, 15, 26];
/**
 * L'averse : de fins traits clairs autour de la caméra, penchés par le même vent que les arbres, jamais sous un toit. Un seul appel de dessin ; quand il ne pleut
 * pas, rien n'est dessiné. Chaque goutte garde sa chute quand le vent change : le chemin parcouru est additionné ici, image après image.
 */
export function creerPluie(THREE, { abri, vent }) {
  const blanc = new THREE.Color('#ffffff'), h = tirage(404), base = new Float32Array(GOUTTES * 3), prm = new Float32Array(GOUTTES * 3);
  for (let i = 0; i < GOUTTES; i++) { base.set([h() * BOITE[0], h() * BOITE[1], h() * BOITE[2]], i * 3); prm.set([0.86 + 0.3 * h(), 0.35 + 0.5 * h(), h()], i * 3); }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute('base', new THREE.InstancedBufferAttribute(base, 3));
  g.setAttribute('prm', new THREE.InstancedBufferAttribute(prm, 3));
  g.instanceCount = GOUTTES;
  const u = { chute: { value: new THREE.Vector3() }, vitesse: { value: new THREE.Vector3(0, -11, 0) }, oeil: { value: new THREE.Vector3() }, boite: { value: new THREE.Vector3(...BOITE) }, force: { value: 0 }, teinte: { value: new THREE.Color('#dfe8f2') }, pixel: { value: 0.002 }, ...abri };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `
      attribute vec3 base, prm;
      uniform vec3 chute, vitesse, oeil, boite;
      uniform float force, pixel;
      varying float vA;
      varying vec2 vQ;
      ${ABRI_GLSL}
      void main() {
        vec3 p = mod(base + chute * prm.x - oeil + boite * 0.5, boite) - boite * 0.5 + oeil;
        vec3 sens = normalize(vitesse);
        float loin = distance(p, oeil);
        // (son épaisseur : 9 mm, jamais moins d'un pixel ; au loin, plus pâle à la place)
        vec3 cote = normalize(cross(sens, p - oeil));
        float large = max(0.0045, pixel * loin * 0.55);
        vec3 q = abs(p - oeil) / (boite * 0.5);
        vA = prm.z < force ? (1.0 - smoothstep(0.7, 1.0, max(q.x, max(q.y, q.z)))) * smoothstep(1.6, 4.2, loin) * clamp(0.0045 / large + 0.3, 0.0, 1.0) * (1.0 - abrite(p - vec3(0.0, 0.3, 0.0))) : 0.0;
        vQ = position.xy;
        gl_Position = vA < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p + cote * position.x * large - sens * position.y * prm.y, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 teinte;
      varying float vA;
      varying vec2 vQ;
      void main() {
        gl_FragColor = vec4(teinte, vA * 0.72 * smoothstep(1.0, 0.25, vQ.y) * smoothstep(0.0, 0.12, vQ.y));
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 7;
  m.visible = false;
  return {
    objet: m,
    /** La part des gouttes qu'on dessine (qualite.js : particules). */
    densite(k) { g.instanceCount = Math.round(GOUTTES * k); },
    /** souffle : la force du vent ici (rafale × celle du lieu) ; hauteur : celle de l'image, en pixels, pour une épaisseur jamais sous le pixel ; horizon : la couleur du ciel. */
    maj(dt, force, souffle, oeil, camera, hauteur, horizon) {
      m.visible = force > 0.01;
      if (!m.visible) { u.chute.value.set(0, 0, 0); return; }
      const V = u.vitesse.value, D = vent.ventDir.value;
      V.x += (D.x * souffle * 4.2 - V.x) * Math.min(1, dt * 2.5); V.z += (D.y * souffle * 4.2 - V.z) * Math.min(1, dt * 2.5);
      u.chute.value.addScaledVector(V, dt);
      u.oeil.value.copy(oeil);
      u.force.value = force;
      u.pixel.value = (2 * Math.tan((camera.fov * PI) / 360)) / hauteur;
      u.teinte.value.copy(horizon).lerp(blanc, 0.6);
    },
  };
}
