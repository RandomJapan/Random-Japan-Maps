// ================================================================
//  Le calendrier magique (acheté au marchand avec les koban, 2026-10-23) : on choisit la saison de la balade. Les
//  couleurs du décor et du sol changent dans les shaders (styles.js : SAISONS_GLSL, SOL_SAISON_GLSL ; les cerisiers en
//  fleurs, les érables rouges, la neige sur les toits) ; ce module fait tomber, autour de la caméra, ce qui va avec :
//  des pétales de cerisier au printemps, des feuilles d'érable et de ginkgo à l'automne, des flocons l'hiver.
//  Tout est calculé sur la carte graphique : chaque flocon a sa place de départ dans une boîte qui suit la caméra (il
//  y revient par le haut quand il sort par le bas) ; rien à faire à chaque image que l'heure et la place de l'œil.
//  Rien ne tombe sous un toit (la carte des abris, styles.js ABRI_GLSL ; 2026-10-25, il neigeait dans le donjon) : par
//  une fenêtre, on voit tomber la neige dehors.
//  SAISONS : 'ete' (celle de tous les jours, rien ne tombe), 'printemps', 'automne', 'hiver'.
//  creerChutes(THREE, abri, canopee) → { groupe, regler(saison), maj(dt, temps, oeil, focale, nuit) } ; abri : les uniformes de
//  la carte des abris (matieresStyle, styles.js). canopee (le style doux, 2026-12-24) : ceux de la carte des feuillages (balade.js, carteCanopee) ; les
//  pétales et les feuilles tombent alors sous les arbres qui les perdent, et un peu plus loin sous le vent (ils tombaient partout, même au milieu d'une
//  rivière) ; chacun a sa taille, son balancement, sa prise au vent, et se retourne en tombant.
// ================================================================

import { ABRI_GLSL } from './styles.js';

export const SAISONS = ['ete', 'printemps', 'automne', 'hiver'];
const N = 520, N_SOUS_ARBRES = 1500; // (sous les arbres seulement : la plupart, hors des arbres, ne sont pas dessinés)
const BOITE = [34, 16, 34];

export function creerChutes(THREE, abri, canopee = null) {
  const nb = canopee ? N_SOUS_ARBRES : N, base = new Float32Array(nb * 3), prm = new Float32Array(nb * 4);
  for (let i = 0; i < nb; i++) {
    base[i * 3] = Math.random() * BOITE[0]; base[i * 3 + 1] = Math.random() * BOITE[1]; base[i * 3 + 2] = Math.random() * BOITE[2];
    prm.set([0.6 + Math.random() * 0.6, Math.random() * 6.3, 0.8 + Math.random() * 0.5, Math.random()], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3));
  geo.setAttribute('prm', new THREE.BufferAttribute(prm, 4));
  const u = { temps: { value: 0 }, oeil: { value: new THREE.Vector3() }, sorte: { value: 0 }, force: { value: 0 }, focale: { value: 800 }, nuit: { value: 0 }, boite: { value: new THREE.Vector3(...BOITE) }, derive: { value: new THREE.Vector2() }, part: { value: 1 }, ...abri };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    defines: canopee ? { SOUS_ARBRES: 1 } : {},
    vertexShader: `
      attribute vec4 prm;
      uniform float temps, sorte, focale, force;
      uniform vec3 oeil, boite;
      uniform float part; // (la neige qui tombe plus ou moins fort : la part des flocons)
      uniform vec2 derive; // (le temps vivant : de combien le vent des arbres les a poussés, en plus)
      varying vec4 vPrm;
      varying float vAlpha;
      ${ABRI_GLSL}
      #ifdef SOUS_ARBRES
        uniform sampler2D canopee;
        uniform vec4 zoneCanopee;
        uniform vec2 tailleCanopee, souffle; // (souffle : la direction du vent × sa force)
        // la part d'arbres qui perdent des pétales (k : 1, le printemps) ou des feuilles (2, l'automne) au-dessus de ce point
        float arbres(vec2 xz, float k) {
          vec2 st = ((xz - zoneCanopee.xy) / zoneCanopee.z + 0.5) / tailleCanopee;
          if (zoneCanopee.w < 0.5 || st.x < 0.0 || st.y < 0.0 || st.x > 1.0 || st.y > 1.0) return 0.0;
          vec4 c = textureLod(canopee, st, 0.0);
          return k < 1.5 ? c.r * c.g : c.r;
        }
      #endif
      void main() {
        vPrm = prm;
        // la chute (les flocons plus lents), le balancement ; puis ramené dans la boîte autour de l'œil
        float lent = sorte > 2.5 ? 0.55 : sorte > 1.5 ? 0.9 : 0.7;
        vec3 d = vec3(sin(temps * 0.7 * prm.x + prm.y) * 1.4 + temps * 0.5, -temps * prm.x * lent, cos(temps * 0.6 * prm.x + prm.y * 1.3) * 1.2 + temps * 0.3);
        #ifdef SOUS_ARBRES
          // (la prise au vent, de 0,6 à 1,35 : des vingtièmes justes, pour que la boîte de 20 fois 34 m se referme sans saut)
          if (sorte < 2.5) d.xz += (d.xz - vec2(temps * 0.5, temps * 0.3)) * (prm.w - 0.5) * 0.9 + derive * (0.6 + floor(prm.w * 16.0) / 20.0);
          else d.xz += derive;
        #else
          d.xz += derive;
        #endif
        vec3 p = mod(position + d - oeil + boite * 0.5, boite) - boite * 0.5 + oeil;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float t = sorte > 2.5 ? 0.07 : 0.11;
        #ifdef SOUS_ARBRES
          if (sorte < 2.5) t *= 0.62 + 0.75 * fract(prm.w * 7.31 + prm.y);
        #endif
        gl_PointSize = force > 0.001 && (sorte < 2.5 || prm.w <= part) ? clamp(t * prm.z * focale / max(-mv.z, 0.5), 1.0, 40.0) : 0.0;
        // ils s'effacent au bord de la boîte (on ne les voit pas apparaître) et tout près de l'œil
        // (l'abri, regardé 40 cm plus bas : sa marge, de 20 à 60 cm, en laissait flotter sous le plafond ; gymnase de Nagoro, 2026-12-16)
        vec3 q = abs(p - oeil) / (boite * 0.5);
        vAlpha = force * (1.0 - smoothstep(0.75, 1.0, max(q.x, max(q.y, q.z)))) * smoothstep(0.6, 1.6, -mv.z) * (1.0 - abrite(p - vec3(0.0, 0.4, 0.0)));
        #ifdef SOUS_ARBRES
          // sous les arbres, et plus loin sous le vent à mesure qu'ils descendent ; ailleurs, un sur vingt (le vent les a portés)
          if (sorte < 2.5) {
            float bas = clamp((oeil.y + 5.0 - p.y) / 8.0, 0.0, 1.0);
            float la = max(arbres(p.xz, sorte), 0.85 * arbres(p.xz - souffle * (1.5 + 4.5 * bas), sorte)), h = fract(prm.w * 13.7 + prm.y * 3.1);
            vAlpha *= max(step(h, 0.05), smoothstep(h - 0.12, h + 0.06, la * 1.15));
          }
        #endif
      }`,
    fragmentShader: `
      uniform float sorte, temps, nuit;
      varying vec4 vPrm;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float a0 = vPrm.y + temps * (vPrm.w - 0.5) * 3.0, c0 = cos(a0), s0 = sin(a0);
        vec2 q = vec2(c0 * p.x - s0 * p.y, s0 * p.x + c0 * p.y);
        #ifdef SOUS_ARBRES
          // il se retourne en tombant : on le voit de face, par la tranche, puis de dos (un rien plus sombre)
          float tour = cos(vPrm.y * 5.0 + temps * (1.6 + 2.6 * vPrm.w));
          if (sorte < 2.5) q.x /= max(abs(tour), 0.2);
        #endif
        vec3 c;
        float a = vAlpha;
        if (sorte > 2.5) {
          // un flocon : un disque doux, blanc bleuté
          float r = length(p);
          if (r > 1.0) discard;
          c = vec3(0.96, 0.98, 1.0);
          a *= 1.0 - smoothstep(0.35, 1.0, r);
        } else if (sorte > 1.5) {
          // une feuille d'érable (rouge, orangée) ou de ginkgo (jaune, en éventail)
          float r = length(q), an = atan(q.y, q.x);
          bool ginkgo = vPrm.w > 0.7;
          float l = ginkgo ? (q.y > -0.1 ? 0.9 * smoothstep(-0.1, 0.2, q.y) * (1.0 - 0.25 * step(abs(q.x), 0.06) * step(0.6, q.y)) : 0.0)
            : 0.5 + 0.45 * pow(abs(cos(3.5 * (an - 1.5708))), 1.6) * smoothstep(-0.95, 0.2, sin(an));
          bool queue = abs(q.x) < 0.05 && q.y < 0.0 && q.y > -0.9;
          if ((ginkgo ? (r > 0.9 || q.y < -0.1 || abs(q.x) > (q.y + 0.1) * 0.95) : r > l) && !queue) discard;
          c = ginkgo ? vec3(0.98, 0.82, 0.25) : vPrm.w < 0.35 ? vec3(0.85, 0.2, 0.12) : vec3(0.94, 0.5, 0.16);
        } else {
          // un pétale de cerisier, échancré au bout
          float d = length(q / vec2(0.55, 0.95));
          if (d > 1.0 || (q.y > 0.62 && abs(q.x) < 0.16 + (q.y - 0.62) * 0.4)) discard;
          c = mix(vec3(1.0, 0.68, 0.79), vec3(1.0, 0.92, 0.95), smoothstep(-0.9, 0.6, q.y));
        }
        #ifdef SOUS_ARBRES
          if (sorte < 2.5 && tour < 0.0) c *= vec3(0.93, 0.9, 0.93);
        #endif
        if (a < 0.01) discard;
        gl_FragColor = vec4(c * mix(1.0, 0.45, nuit), a);
        #include <colorspace_fragment>
      }`,
  }));
  if (canopee) Object.assign(points.material.uniforms, canopee, { souffle: { value: new THREE.Vector2(0.6, 0.35) } });
  points.frustumCulled = false;
  points.renderOrder = 6;
  const groupe = new THREE.Group();
  groupe.add(points);
  let voulue = 0, sorteVoulue = 0, part = 1;
  const regleNombre = () => geo.setDrawRange(0, Math.round((u.sorte.value > 2.5 ? N : nb) * part));
  regleNombre();
  return {
    groupe,
    /** La part de ce qui tombe qu'on dessine (0 à 1 ; qualite.js) : leurs places sont au hasard, il en reste partout. */
    densite(k) { part = k; regleNombre(); },
    /** Le vent les pousse de x, z mètres de plus (à chaque image ; la boîte où ils tombent se répète, le compte aussi). */
    pousser(x, z) { const d = u.derive.value, n = canopee ? 20 : 1; d.set((d.x + x) % (BOITE[0] * n), (d.y + z) % (BOITE[2] * n)); },
    /** D'où vient le vent (x, z : sa direction × sa force, de 0 à 1,5) : sous le vent des arbres, les pétales tombent plus loin. */
    souffler(x, z) { if (canopee) points.material.uniforms.souffle.value.set(x, z); },
    /** La part des flocons qui tombent (0 à 1 ; le temps vivant). */
    neige(k) { u.part.value = k; },
    /** La saison (SAISONS) : ce qui tombe change en fondu. */
    regler(saison) { sorteVoulue = Math.max(0, SAISONS.indexOf(saison)); voulue = sorteVoulue ? 1 : 0; },
    maj(dt, temps, oeil, focale, nuit) {
      // (d'une saison à l'autre : on éteint, on change, on rallume)
      if (u.sorte.value !== sorteVoulue) {
        u.force.value = Math.max(0, u.force.value - dt * 1.5);
        if (u.force.value === 0) { u.sorte.value = sorteVoulue; regleNombre(); }
      } else u.force.value += (voulue - u.force.value) * Math.min(1, dt * 1.2);
      points.visible = u.force.value > 0.002;
      u.temps.value = temps;
      u.oeil.value.copy(oeil);
      u.focale.value = focale;
      u.nuit.value = nuit;
    },
  };
}
