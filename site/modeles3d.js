// ================================================================
//  Les petits modèles 3D des lieux : un modèle standard par icône de
//  catégorie (un torii pour tous les sanctuaires, une pagode pour
//  toutes les pagodes…), posés sur le relief comme de petites maquettes
//  peintes, cernées d'un trait d'encre sépia comme les vignettes des
//  légendes (matiereContour).
//  Chaque modèle mesure environ 1 de haut et tient dans un disque de
//  rayon 0,5. Le sol est à y = 0 : les fondations descendent dessous,
//  pour que le modèle ne flotte pas sur une pente (le relief les cache).
//  Fabriqués ici avec des formes simples : aucun fichier à télécharger.
// ================================================================

// Couleurs de peinture des modèles : des lavis un peu passés, ceux des vignettes des légendes (aussi pour la balade 3D)
export const C = {
  vermillon: '#b5452c', noir: '#2c2724', toit: '#4a4a4f', bois: '#8a5a36', boisFonce: '#5b3b25',
  platre: '#eee6d4', pierre: '#a59c8b', pierreFonce: '#7c7466', or: '#c9a13b', feuillage: '#6d8b47',
  pinVert: '#4f6d3d', herbe: '#93a865', eau: '#6aa6a0', ecume: '#e8efe6', sable: '#e0cc9e',
  roche: '#8a7a64', neige: '#f3f0e8', rose: '#e7a4b6', roseFonce: '#d4849a', chaume: '#a8904f',
  bronze: '#6f7563', fumee: '#dcd6cc', rouge: '#b23a2b', blanc: '#f1ece2', verre: '#f2df8a',
  brun: '#7b5a3c', gris: '#b9b3a6', grisFonce: '#6e6a63',
  // la nouvelle palette (vignettes des légendes : encre sépia, mousse, paille, ardoise, ocre, brique)
  encre: '#35251a', tuile: '#535c63', tuileClaire: '#626b70', faitage: '#3b3f44', paille: '#cdb06a',
  pailleFonce: '#a88a45', papier: '#f4ecd8', mousse: '#7aa05a', mousseFonce: '#5b7f45', ardoise: '#a39f92',
  ocre: '#c9a36a', laque: '#b8432a', laqueFonce: '#9a3522', bois2: '#7a5232', pierre2: '#9d978a', pierre3: '#8b8578',
  eauClaire: '#9ec7bf', terre: '#a98f66', bronzeOr: '#9c7c3c', erable: '#c0522f', erableClair: '#d9873a',
  brique: '#9b4a34', briqueClaire: '#a9583f',
};

// Icônes du tableau qui partagent le modèle d'une autre
const ALIAS = { camera: 'viewpoint', star: 'stele', pin: 'stele' };

/** Nom du modèle à utiliser pour une icône du tableau (un emoji ou une icône inconnue → la stèle de pierre). */
export function modelePour(icone, modeles) {
  const nom = ALIAS[icone] || icone;
  return modeles[nom] ? nom : 'stele';
}

/**
 * Le trait d'encre des modèles, comme le cerne des vignettes des légendes : une « coque inversée ». Chaque
 * modèle est redessiné en encre sépia, gonflé le long de ses normales lissées (attribut `contour`), et
 * seules les faces arrière de cette coque se voient : un liseré autour de la silhouette et aux jointures des
 * pièces. epaisseur.value est en unités du modèle (couche3d.js la règle à chaque image pour ~1,4 px à l'écran).
 */
export function matiereContour(THREE, couleur = C.encre) {
  const epaisseur = { value: 0.008 };
  const matiere = new THREE.MeshBasicMaterial({ color: couleur, side: THREE.BackSide });
  matiere.onBeforeCompile = (shader) => {
    shader.uniforms.epaisseur = epaisseur;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 contour;\nuniform float epaisseur;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += contour * epaisseur;');
  };
  return { matiere, epaisseur };
}

/**
 * Ce que la saison change sur chaque partie d'un modèle (attribut `saison` de fin(), lu par matiereSaisons) :
 * les feuillus, les érables (rouges en automne, verts le reste de l'année), les cerisiers (roses en fleurs),
 * les conifères, l'herbe et la mousse du sol, le tapis de pétales, l'eau (gelée l'hiver dans le nord), et les
 * lumières (lanternes, fenêtres, phare) qui s'allument la nuit. La neige, elle, tombe sur tout ce qui regarde le ciel.
 */
// (la balade, 2026-10-23 : buisson, persistant — une forêt toujours verte —, et les houppiers des arbres à feuilles
// caduques, qui tombent l'hiver : 20 de plus que la sorte de leur couleur)
const SORTES = {
  feuillu: 1, erable: 2, cerisier: 3, conifere: 4, herbe: 5, tapis: 6, eau: 7, lumiere: 8, lampe: 9, illumine: 10,
  buisson: 11, persistant: 12, houppier: 21, houppierErable: 22, houppierCerisier: 23,
  // (la balade, Gokayama : le chaume des toits, que la neige couvre même en pente ; le riz des rizières, une herbe qui
  // jaunit à l'automne et qu'on moissonne : il tombe, comme les houppiers, 20 + la sorte de l'herbe ; manteau : le même
  // épais manteau de neige sur autre chose, la pierre que porte la statue de Tajikarao à Takachiho, 2026-10-25)
  chaume: 13, manteau: 13, riz: 25,
  // (Gokayama : les croisillons des shōji, qui s'éclairent un peu la nuit, vus de loin : sombres, d'un pixel de large, ils
  // grésillaient sur le papier allumé quand la caméra bougeait, 2026-10-24)
  treillis: 14,
};
// La sorte d'une pièce d'après sa couleur, quand l'atelier ne l'a pas dite
const SORTE_COULEUR = {
  [C.herbe]: 'herbe', [C.mousse]: 'herbe', [C.mousseFonce]: 'herbe', [C.feuillage]: 'feuillu',
  [C.erable]: 'erable', [C.erableClair]: 'erable', '#b8452a': 'erable',
  '#f2c4d0': 'cerisier', [C.rose]: 'cerisier', '#f7dbe2': 'cerisier', '#eab0c0': 'cerisier',
  '#efc9d3': 'tapis', '#f5dce2': 'tapis', [C.eau]: 'eau', [C.eauClaire]: 'eau', [C.verre]: 'lumiere', '#4a3c2c': 'lumiere',
  '#fff1c6': 'lampe', // (VERRE_LAMPE : le verre des lampadaires du style doux, site/balade/lampes.js)
};

/**
 * La matière des modèles sur la carte (couche3d.js) : leur peinture, changée par la saison du lieu et l'heure.
 * Chaque instance (un lieu) a son état de la nature (attribut `etatSaison`, voir phenologie.js) : [neige,
 * automne, feuilles 0–2, fleurs]. uniformes.actif = 0 garde les couleurs d'origine (la carte classique) ;
 * uniformes.nuit allume les lanternes et une lueur chaude au pied du modèle.
 */
export function matiereSaisons(THREE) {
  const c = (h) => ({ value: new THREE.Color(h) });
  const uniformes = {
    actif: { value: 0 }, nuit: { value: 0 },
    cJeune: c('#a7c466'), cEte: c(C.feuillage), cNu: c('#7a6656'), cRoux1: c('#dba43c'), cRoux2: c('#c4482a'),
    cSec: c('#b9a774'), cHerbe: c(C.herbe), cGlace: c('#dbe8ea'), cNeige: c('#f6f4ef'), cLanterne: c('#ffb447'), cChaud: c('#ff9a3c'), cGlaceNuit: c('#8fd0ff'),
  };
  const matiere = new THREE.MeshLambertMaterial({ vertexColors: true });
  matiere.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 saison;
attribute vec4 etatSaison;
uniform float actif;
uniform vec3 cJeune, cEte, cNu, cRoux1, cRoux2, cSec, cHerbe, cGlace, cNeige;
varying float vLumiere;
varying float vBas;
varying float vGlace;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
{
  float classe = floor(saison.x + 0.5);
  float p = saison.y, h = saison.z;
  // au-dessus de 1,5 : la glace luit la nuit (les cascades gelées de Noël, couche3d.js forcerSaison)
  float illumine = step(1.5, etatSaison.x);
  float neige = etatSaison.x - 2.0 * illumine, automne = etatSaison.y, fleurs = etatSaison.w;
  float presence = clamp(etatSaison.z, 0.0, 1.0), maturite = clamp(etatSaison.z - 1.0, 0.0, 1.0);
  vec3 c = vColor.rgb, s = vColor.rgb;
  vec3 jeune = cJeune * p, ete = cEte * p, nu = cNu * p, sec = cSec * p;
  vec3 roux = mix(cRoux1, cRoux2, h) * p;
  if (classe == 1.0) s = mix(nu, mix(mix(jeune, c, maturite), roux, automne), presence);
  else if (classe == 2.0) s = mix(nu, mix(mix(jeune, ete, maturite), c, automne), presence);
  else if (classe == 3.0) s = mix(nu, mix(mix(mix(jeune, ete, maturite), roux, automne), c, fleurs), max(presence, fleurs));
  else if (classe == 5.0 || classe == 6.0) {
    vec3 base = classe == 6.0 ? cHerbe * p : c;
    s = mix(sec, mix(mix(mix(base, jeune, 0.45), base, maturite), sec, automne * 0.5), presence);
    if (classe == 6.0) s = mix(s, c, fleurs);
  } else if (classe == 7.0) s = mix(c, cGlace * (0.95 + 0.1 * h), smoothstep(0.7, 1.0, neige));
  // la neige sur tout ce qui regarde le ciel (sur l'eau, seulement gelée ; jamais sur les lumières)
  float couvre = neige * smoothstep(0.3, 0.75, normal.y) * (0.82 + 0.18 * h);
  if (classe == 7.0) couvre *= smoothstep(0.85, 1.0, neige);
  if (classe == 8.0) couvre = 0.0;
  s = mix(s, cNeige * (0.94 + 0.06 * h), couvre);
  vColor.rgb = mix(c, s, actif);
  vLumiere = classe == 8.0 ? 1.0 : 0.0;
  vGlace = classe == 7.0 ? illumine * smoothstep(0.7, 1.0, neige) : 0.0;
  vBas = 1.0 - smoothstep(0.0, 0.4, position.y);
}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float nuit;
uniform vec3 cLanterne, cChaud, cGlaceNuit;
varying float vLumiere;
varying float vBas;
varying float vGlace;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += nuit * (cLanterne * vLumiere * 1.3 + cChaud * vBas * 0.09 + cGlaceNuit * vGlace * 0.8);`);
  };
  return { matiere, uniformes };
}

/**
 * La lueur chaude des lanternes la nuit (2026-10-12), pour les lieux (couche3d.js) et les bateaux (mer.js) :
 * - halo : un carré tourné vers l'écran, centré à la hauteur `hauteur` (unités du modèle) au-dessus du point de
 *   l'instance, de `rayon` pixels ; uniformes.ecran = la taille de la carte en pixels ;
 * - flaque : une flaque de lumière à plat (pour un disque de rayon `rayonSol` couché à y ≈ 0).
 * Ajoutées à l'image (mélange additif), sans écrire la profondeur : le relief devant les cache.
 */
export function matieresLueur(THREE, rayonSol = 1.6) {
  const commun = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const uniformes = {
    force: { value: 0 }, couleur: { value: new THREE.Color(1, 0.62, 0.3) },
    ecran: { value: new THREE.Vector2(1, 1) }, rayon: { value: 40 }, hauteur: { value: 0.32 },
  };
  const halo = new THREE.ShaderMaterial({
    ...commun,
    uniforms: uniformes,
    vertexShader: `uniform vec2 ecran;
      uniform float rayon, hauteur;
      varying vec2 vUv;
      void main() {
        vec4 c = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(0.0, hauteur, 0.0, 1.0);
        c.xy += position.xy * rayon * 2.0 / ecran * c.w;
        gl_Position = c;
        vUv = position.xy;
      }`,
    fragmentShader: `uniform float force;
      uniform vec3 couleur;
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        float a = exp(-r * r * 4.5) * 0.34 * (1.0 - smoothstep(0.75, 1.0, r));
        gl_FragColor = vec4(couleur * a * force, 1.0);
      }`,
  });
  const flaque = new THREE.ShaderMaterial({
    ...commun,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    uniforms: uniformes,
    vertexShader: `varying float vR;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vR = length(position.xz) / ${rayonSol.toFixed(3)};
      }`,
    fragmentShader: `uniform float force;
      uniform vec3 couleur;
      varying float vR;
      void main() {
        float a = pow(max(0.0, 1.0 - vR), 2.6) * 0.32;
        gl_FragColor = vec4(couleur * a * force, 1.0);
      }`,
  });
  return { halo, flaque, uniformes };
}

const lisse = (b0, b1, v) => { const t = Math.min(1, Math.max(0, (v - b0) / (b1 - b0))); return t * t * (3 - 2 * t); };
/** Un nombre de 0 à 1 qui dépend du point (toujours le même : les modèles ne changent pas d'une visite à l'autre). */
/** L'axe i (0 : x, 1 : y, 2 : z) d'un morceau une fois posé, d'après sa matrice : une direction de longueur 1. */
const direction = (e, i) => { const l = Math.hypot(e[i * 4], e[i * 4 + 1], e[i * 4 + 2]); return [e[i * 4] / l, e[i * 4 + 1] / l, e[i * 4 + 2] / l]; };
const hasard = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Un contour irrégulier pour parcelle() : rayon moyen r, bosses de ± ecart, toujours le même pour une graine. */
const bosses = (r, ecart = 0.12, graine = 1) => (ang) => r * (1 + ecart * (Math.sin(ang * 3 + graine) * 0.6 + Math.sin(ang * 5 + graine * 2.3) * 0.4));

/**
 * Le fil du bois (le style doux de la balade, V4, 2026-12-25). La matière peinte le mettait toujours debout, ou du nord au sud sur un sol : en travers d'une poutre couchée, d'une
 * lisse, des lames d'un plancher. axeDuFil : l'axe (0, 1, 2) le long duquel il court, d'après les côtés d'une forme (cotes, ses divisions seg) : la longueur d'une pièce allongée (trois
 * fois son épaisseur, et pas plus de 60 cm de large : un panneau garde le sien, debout) ; d'une boîte découpée en lames, une couleur chacune, le long des lames. −1 : comme avant.
 */
function axeDuFil(cotes, seg, lames) {
  const coupes = lames && seg ? seg.filter((n) => n > 1).length : 0, travers = coupes === 1 ? seg.findIndex((n) => n > 1) : -1, reste = [0, 1, 2].filter((k) => k !== travers);
  const i = reste.reduce((a, b) => (cotes[b] > cotes[a] ? b : a));
  if (travers >= 0) return i;
  const second = Math.max(...reste.filter((k) => k !== i).map((k) => cotes[k]));
  return cotes[i] >= 3 * second && second <= 0.6 ? i : -1;
}

/** Donne à chaque sommet de bois d'une pièce la direction de son fil (saison.y, saison.z : ce qu'elle a d'horizontal ; (0, 0) : debout) ; moussue : elle garde sa mousse (saison.y : 5, pas de fil). */
function poserFil(debut, n, fil, moussue, matiere, saison, bois) {
  for (let k = debut; k < debut + n; k += 3) {
    if (matiere[k / 3] !== bois || saison[k] !== 0) continue;
    if (moussue) saison[k + 1] = 5;
    else { saison[k + 1] = fil ? fil[0] : 0; saison[k + 2] = fil ? fil[1] : 0; }
  }
}

/**
 * Les pans d'une pièce de tuiles ou de chaume (la balade, matieres.rangs). Ses rangs se peignent le long d'un pan : il faut sa
 * direction (vers le bas de la pente), la même sur tous ses triangles. D'après la normale de chaque pixel (dérivées de la
 * position), elle tremblait, et les rangs avec, placés d'après elle : un crépitement sur les toits dès que la caméra bouge ;
 * d'après celle de chaque triangle, sur un toit courbe, chaque facette montrait ses raccords (Himeji, Itsukushima, 2026-10-31).
 * Ici, les triangles de la pièce sont groupés par direction, à 22° près autour des directions les plus présentes (un toit à
 * quatre pans en a quatre, ses coins relevés avec eux ; un toit rond, une par facette ou presque), et chacun reçoit celle de son
 * groupe, à la place de sa graine et de son tirage (saison.y, saison.z, qui ne servent qu'aux feuillages : pas à la sorte 0 ni au
 * chaume, les seules à passer ici). (0, 0) : pas de
 * pan (à plat, ou debout) : la peinture projette comme pour le reste.
 */
function pansDeRangs(p, debut, matiere, saison, rangs) {
  const pi = Math.PI, restants = [];
  const poser = (k, dx, dz) => {
    for (let s = 0; s < 9; s += 3) { saison[debut + k + s + 1] = dx; saison[debut + k + s + 2] = dz; }
  };
  for (let k = 0; k < p.length; k += 9) {
    const m = matiere[(debut + k) / 3];
    if ((m !== rangs[0] && m !== rangs[1]) || (saison[debut + k] !== 0 && saison[debut + k] !== SORTES.chaume)) continue;
    const ux = p[k + 3] - p[k], uy = p[k + 4] - p[k + 1], uz = p[k + 5] - p[k + 2], vx = p[k + 6] - p[k], vy = p[k + 7] - p[k + 1], vz = p[k + 8] - p[k + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, h = Math.hypot(nx, nz);
    poser(k, 0, 0);
    if (Math.abs(ny) / l < 0.15 || h / l < 0.05) continue;
    // (vers le bas de la pente : le dessous d'un toit, tourné vers le faîte, est du même pan que son dessus)
    const sg = ny > 0 ? 1 : -1;
    restants.push([k, Math.atan2(sg * nz, sg * nx), l]);
  }
  const ecart = (a, b) => Math.abs(((a - b + 3 * pi) % (2 * pi)) - pi);
  const N = 72, histo = new Float64Array(N);
  while (restants.length) {
    histo.fill(0);
    for (const t of restants) histo[Math.floor(((t[1] + pi) / (2 * pi)) * N) % N] += t[2];
    let b = 0;
    for (let q = 1; q < N; q++) if (histo[q] > histo[b]) b = q;
    // la direction la plus présente : la moyenne autour du pic, puis tout près d'elle
    let A = ((b + 0.5) / N) * 2 * pi - pi;
    for (const r of [0.09, 0.026]) {
      let sx = 0, sz = 0;
      for (const t of restants) if (ecart(t[1], A) < r) { sx += t[2] * Math.cos(t[1]); sz += t[2] * Math.sin(t[1]); }
      if (sx || sz) A = Math.atan2(sz, sx);
    }
    const dx = Math.cos(A), dz = Math.sin(A);
    let reste = 0;
    for (const t of restants) {
      if (ecart(t[1], A) < 0.385) poser(t[0], dx, dz);
      else restants[reste++] = t;
    }
    // (au moins le pic y est passé, sauf aux arrondis : pour finir à coup sûr)
    if (reste === restants.length) { poser(restants[0][0], Math.cos(restants[0][1]), Math.sin(restants[0][1])); restants[0] = restants[--reste]; }
    restants.length = reste;
  }
}

/**
 * Les sommets au même endroit (au 1/10 000) d'une suite de triangles, réunis : { ids : le numéro de l'endroit de chaque sommet, n : combien d'endroits }.
 * (Une table à nous, plutôt qu'une Map : au chargement d'un lieu, des millions de sommets y passent ; 2026-12-22, deux fois plus vite.)
 */
let tableCles = new Float64Array(1024), tableIds = new Int32Array(1024);
function reunir(p) {
  const nb = p.length / 3, ids = new Int32Array(nb);
  let taille = 32, n = 0;
  while (taille < nb * 2) taille *= 2;
  if (taille > tableIds.length) { tableCles = new Float64Array(taille); tableIds = new Int32Array(taille); }
  tableIds.fill(-1, 0, taille);
  for (let i = 0, k = 0; i < nb; i++, k += 3) {
    // la position arrondie au 1/10 000, en un seul nombre (exact : moins de 2^53)
    const cle = ((Math.round(p[k] * 1e4) + 32768) * 65536 + Math.round(p[k + 1] * 1e4) + 32768) * 65536 + Math.round(p[k + 2] * 1e4) + 32768;
    const haut = Math.floor(cle / 4294967296);
    let h = Math.imul(cle - haut * 4294967296, 0x9e3779b1) ^ Math.imul(haut, 0x85ebca6b);
    h = (h ^ (h >>> 15)) & (taille - 1);
    while (tableIds[h] >= 0 && tableCles[h] !== cle) h = (h + 1) & (taille - 1);
    if (tableIds[h] < 0) { tableIds[h] = n++; tableCles[h] = cle; }
    ids[i] = tableIds[h];
  }
  return { ids, n };
}

/**
 * (doux, la V4 de la balade, 2026-12-25) Une pièce toute en roche, en écorce et en mousse, teinte d'un triangle à l'autre : ses couleurs fondues, sans facettes. Chaque
 * endroit prend la moyenne des roches (ou des écorces) des triangles qui le touchent, et la part de mousse autour de lui ; c'est la matière du décor qui dessine le
 * bord de la mousse (styles.js, MOUSSE_GLSL). naturel : { couleur → 0, ou le numéro de famille d'une mousse } ; reunion : reunir(p). Renvoie { teintes : la couleur
 * de chaque triangle (déjà cherchée) } si la pièce a d'autres couleurs ou une seule, sinon aussi { ids, col, part : par endroit, socle : sa couleur principale }.
 */
function fondre(m, naturel, { ids, n }, rvb) {
  const p = m.pos, nb = p.length / 9, teintes = new Array(nb), compte = new Map();
  for (let t = 0, k = 0; t < nb; t++, k += 9) {
    const c = m.couleurs ? m.couleurs[t] : m.teinte((p[k] + p[k + 3] + p[k + 6]) / 3, (p[k + 1] + p[k + 4] + p[k + 7]) / 3, (p[k + 2] + p[k + 5] + p[k + 8]) / 3);
    teintes[t] = c;
    compte.set(c, (compte.get(c) || 0) + 1);
  }
  if (compte.size < 2 || ![...compte.keys()].every((c) => naturel.has(c))) return { teintes };
  // (la couleur principale : la roche ou l'écorce la plus présente ; tout en mousse, c'est la mousse qui fond ses verts)
  let socle = null, famille = 0, nf = 0;
  for (const [c, q] of compte) { const f = naturel.get(c); if (!f && (socle === null || q > compte.get(socle))) socle = c; if (f && q > nf) { famille = f; nf = q; } }
  const verte = socle === null, somme = new Float64Array(n * 3), dur = new Uint16Array(n), vert = new Uint16Array(n), col = new Float32Array(n * 3), part = new Float32Array(n);
  if (verte) for (const c of compte.keys()) socle ??= c;
  for (let t = 0, i = 0; t < nb; t++) {
    const mousse = !verte && naturel.get(teintes[t]) > 0, v = rvb(teintes[t]);
    for (let s = 0; s < 3; s++, i++) {
      const d = ids[i];
      if (mousse) { vert[d]++; continue; }
      dur[d]++; somme[d * 3] += v[0]; somme[d * 3 + 1] += v[1]; somme[d * 3 + 2] += v[2];
    }
  }
  const base = rvb(socle).slice();
  for (let d = 0; d < n; d++) {
    for (let q = 0; q < 3; q++) col[d * 3 + q] = dur[d] ? somme[d * 3 + q] / dur[d] : base[q];
    // (au coin d'une marche, le dessus n'a qu'un triangle sur trois : sa part est gonflée, sinon une marche moussue perdait sa mousse. Au trente-deuxième : les sommets au même endroit restent communs ; deux fois le numéro de la famille en plus)
    if (vert[d]) part[d] = 2 * (famille - 1) + Math.max(1, Math.round(32 * Math.min(1, (1.5 * vert[d]) / (vert[d] + dur[d])))) / 32; else if (famille) part[d] = 2 * (famille - 1);
  }
  return { teintes, ids, col, part, socle };
}

/**
 * Les quatre grappes de boules des feuillages du style doux (ateliers, bouquet), calculées une fois, dans une touffe de rayon 1 : de vraies petites boules serrées, sans les
 * triangles cachés dans leurs voisines. { pos : les sommets, creux : de 1 (sur une boule) à 0,66 (entre deux), boules : celle de chaque triangle, reunis : reunir(pos) }. finesse 2 : treize boules ; 1 : neuf ; 0 : six, à vingt faces.
 */
const BOUQUETS = new Map();
function bouquetDe(THREE, sorte, finesse) {
  const cle = sorte * 8 + finesse;
  if (BOUQUETS.has(cle)) return BOUQUETS.get(cle);
  const boules = [], h = (k) => hasard(sorte * 3.7 + 1.1, k * 1.9 + 0.3, sorte + k * 0.7);
  const rang = (n, haut, jeu, d, q, g) => { for (let k = 0; k < n; k++) { const t = ((k + 0.5 * (g % 2) + (h(g * 10 + k) - 0.5) * 0.35) / n) * 6.2832 + sorte, y = haut + (h(g * 10 + k + 5) - 0.5) * jeu, c = Math.sqrt(Math.max(0, 1 - y * y)), r = q * (0.9 + 0.22 * h(g * 10 + k + 9)); boules.push([Math.sin(t) * c * d, y * d, Math.cos(t) * c * d, r]); } };
  if (finesse > 1) { rang(1, 0.97, 0.04, 0.62, 0.4, 1); rang(4, 0.56, 0.12, 0.62, 0.4, 2); rang(5, -0.08, 0.2, 0.64, 0.4, 3); rang(3, -0.68, 0.1, 0.5, 0.4, 4); }
  else if (finesse) { rang(1, 0.95, 0.06, 0.52, 0.48, 1); rang(5, 0.2, 0.3, 0.56, 0.47, 2); rang(3, -0.6, 0.15, 0.46, 0.44, 3); }
  else { rang(1, 0.95, 0.06, 0.42, 0.6, 1); rang(4, 0.12, 0.3, 0.48, 0.56, 2); rang(1, -0.95, 0.04, 0.4, 0.5, 3); }
  const s = new THREE.IcosahedronGeometry(1, finesse ? 1 : 0).attributes.position.array, pos = [], creux = [], numeros = [];
  boules.forEach(([bx, by, bz, q], n) => {
    for (let i = 0; i < s.length; i += 9) {
      const t = [0, 3, 6].map((k) => { const l = Math.hypot(s[i + k], s[i + k + 1], s[i + k + 2]); return [bx + (s[i + k] / l) * q, by + (s[i + k + 1] / l) * q, bz + (s[i + k + 2] / l) * q]; });
      if (boules.some(([cx, cy, cz, r], m) => m !== n && t.every((v) => Math.hypot(v[0] - cx, v[1] - cy, v[2] - cz) < r - 0.01))) continue;
      numeros.push(n);
      for (const v of t) {
        let d = 1;
        boules.forEach(([cx, cy, cz, r], m) => { if (m !== n) d = Math.min(d, Math.hypot(v[0] - cx, v[1] - cy, v[2] - cz) - r); });
        pos.push(...v);
        creux.push(0.66 + 0.34 * lisse(-0.02, 0.17, d));
      }
    }
  });
  const v = { pos: new Float32Array(pos), creux: new Float32Array(creux), boules: numeros };
  v.reunis = reunir(v.pos);
  BOUQUETS.set(cle, v);
  return v;
}

/** Les arbres sculptés dans Blender (la balade, style doux : balade/arbres.js, 2026-12-26) : { touffu, nuages }, donnés par un lieu avant de se construire ; null : ceux dessinés ici. */
let SCULPTES = null;
export const donnerArbres = (arbres) => { SCULPTES = arbres; };
export const arbresSculptes = () => SCULPTES;
/** Les lampes du style doux de la balade (site/balade/lampes.js, 2026-12-27) : une fois données, lanterne() et chochin() dessinent les leurs, dans ce style seulement. */
let LAMPES = null;
export const donnerLampes = (lampes) => { LAMPES = lampes; };
export const lampesDouces = () => LAMPES;
/** La couleur qui dit « ce triangle éclaire toujours, et plus fort la nuit » (SORTE_COULEUR). */
export const VERRE_LAMPE = '#fff1c6';

/**
 * Renvoie la fabrique d'« ateliers » : un atelier assemble des formes colorées en un seul objet (une seule forme à
 * dessiner par modèle). repeindre : { couleur de C → autre couleur } (la balade 3D peint ses lieux dans plusieurs styles) ;
 * matieres : { couleur (repeinte) → numéro de matière } (la balade 3D : l'attribut `matiere`, le bois, les tuiles…), et
 * matieres.rangs, les deux matières peintes par rangs le long de leurs pans (pansDeRangs), matieres.naturel, les roches, les écorces et les mousses (fondre), matieres.fil, le bois, dont
 * les fibres suivent la longueur de chaque pièce (axeDuFil) ;
 * sortes : { couleur → sorte (SORTES) } en plus de SORTE_COULEUR (la balade 3D : ce qui s'allume la nuit dans un lieu).
 * charpente { bois, bout } : (le style doux de la balade, 2026-12-24) sous l'avant-toit de chaque toitJapon qui a ses murs, la planche de rive et les
 * chevrons, de ces couleurs (voir toitJapon, chevrons).
 * sansCouleur : (la balade, 2026-12-24) la couleur d'une pièce à qui l'on n'en donne pas. Sans elle, une telle pièce prend la dernière couleur lue, donc une autre dès que l'ordre
 * du travail change ; or plusieurs ouvriers se le partagent (site/balade/chantier.js).
 */
export function ateliers(THREE, repeindre = null, matieres = null, sortes = null, { doux = false, charpente = null, sansCouleur } = {}) {
  const couleur = new THREE.Color();
  const PI = Math.PI;
  const teintes = new Map(), degrades = new Map(); // « #rrggbb » → [r, g, b], lu une seule fois ; les deux verts d'un cèdre (verts)
  const rvb = (c) => {
    let v = teintes.get(c);
    if (!v) { couleur.set(repeindre?.[c] ?? c ?? sansCouleur); v = [couleur.r, couleur.g, couleur.b]; teintes.set(c, v); }
    return v;
  };
  // (les formes simples déjà faites, 2026-12-23 : les cent épouvantails, les lanternes, les poteaux redemandent les mêmes ; on n'en garde que les points)
  const formes = new Map();
  const forme = (cle, faire) => {
    let g = formes.get(cle);
    if (!g) {
      const q = faire();
      if (formes.size > 1500) formes.clear();
      formes.set(cle, g = { gardee: true, type: q.type, index: q.index && { array: q.index.array }, attributes: { position: { array: q.attributes.position.array } } });
    }
    return g;
  };
  return function atelier() {
    let morceaux = [], niveau = 0;
    const a = {
      /**
       * Des niveaux de détail dans le même modèle (la balade, 2026-12-22) : ce que f ajoute ne se voit que de près (n = 1) ou que d'un peu plus loin
       * (n = 2 : les épouvantails) ; ou bien à moyenne distance et de près (n = 3), et au-delà (n = 4 : les arbres) ; le reste, toujours. fin() range
       * les triangles dans cet ordre : 1, 3, toujours, 2, 4 ; un seul objet, dont le jeu ne dessine qu'une tranche d'un seul tenant
       * (geometrie.userData.paliers { pres, moyen, loin } : [le premier sommet, combien]).
       */
      niveau(n, f) { const avant = niveau; niveau = n; try { return f(); } finally { niveau = avant; } },
      /**
       * Ajoute une forme. o : position (x, y, z), rotation (rx, ry, rz, ordre), taille (s, sx, sy, sz), et :
       * - deformer(x, y, z) → [x, y, z] : plie la forme avant de la placer (poutre courbe…) ;
       * - teinte(x, y, z) → couleur : une couleur par triangle, selon son centre (rangs de pierres…) ;
       * - couleurs : une couleur par triangle (dans l'ordre) ;
       * - parSommet(x, y, z, n) → [c1, c2, t, k] (n : le rang du sommet dans la pièce) : une couleur par sommet, de c1 (t = 0) à c2 (t = 1), fois k (1 ; plus sombre dans un creux) : un vrai dégradé, sans facettes (les mèches et les
       *   reflets des personnages du style doux de la balade, 2026-12-22) ;
       * - boules, reunis : (bouquet) la petite boule de chaque triangle, et ses sommets communs déjà trouvés (reunir) ;
       * - trait: false : pas de trait d'encre (fumée, petits détails) ; nuance : écart de peinture d'un triangle à l'autre ;
       * - fondu : { axe: 'x' | 'y' | 'z', haut, pas, peint } (doux) : ce morceau fait partie d'un motif serré (des barreaux devant leur panneau, des rangs de tuiles sur leur pan), espacé
       *   de pas mètres. Quand le motif devient trop fin pour l'écran, ses reliefs rentrent de haut mètres dans leur fond (axe : celui du morceau qui en sort), et le fond les peint à leur
       *   place : c'est lui qui a peint : { c, x0, part }, la couleur d'un barreau, la place de l'un d'eux en travers du morceau (son axe x, depuis son milieu) et la part de l'écart
       *   qu'il prend (haut : de combien ils dépassent ; cotes : vrai, leurs côtés sont peints plus sombres que leur face ; et chacun de ces barreaux a epais : vrai). styles.js, MOTIF_GLSL et BARREAUX_GLSL (la balade V3.1, 2026-12-24 et 25 : ces motifs grésillaient, puis devenaient unis). Le lieu doit
       *   aussi exporter motifsSerres = true ;
       * - fil : 0, 1 ou 2, l'axe de la forme le long duquel court le fil du bois, ou sa direction [x, y, z] (doux ; d'office pour une pièce allongée, un plancher de lames : axeDuFil) ; false : debout ;
       * - mousse : { sur, de, a } (doux) : un manchon de mousse au pied d'un tronc ou d'un poteau de couleur sur : la mousse, pleine à la hauteur de, s'effiloche jusqu'à la hauteur a ;
       * - sorte : ce que la saison en fait (SORTES) ; sinon, d'après la couleur de chaque triangle (SORTE_COULEUR).
       */
      piece(geo, c, o = {}, cotes = null) {
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.ordre || 'XYZ')),
          new THREE.Vector3(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1),
        );
        // (2026-12-23, un quart du temps de fabrication d'un lieu : toNonIndexed et applyMatrix4 de three.js, écrits ici pour la seule position — ils
        // déroulaient et tournaient aussi les normales et les uv, dont on ne se sert pas ; les mêmes calculs dans le même ordre, donc les mêmes nombres)
        let q = geo.attributes.position.array;
        if (geo.index) {
          const I = geo.index.array, source = q;
          q = new Float32Array(I.length * 3);
          for (let i = 0, k = 0; i < I.length; i++, k += 3) { const j = I[i] * 3; q[k] = source[j]; q[k + 1] = source[j + 1]; q[k + 2] = source[j + 2]; }
        }
        else if (geo.gardee) q = q.slice(); // (une forme gardée resservira)
        if (o.deformer) for (let k = 0; k < q.length; k += 3) { const v = o.deformer(q[k], q[k + 1], q[k + 2]); q[k] = v[0]; q[k + 1] = v[1]; q[k + 2] = v[2]; }
        const e = m.elements;
        for (let k = 0; k < q.length; k += 3) {
          const x = q[k], y = q[k + 1], z = q[k + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
          q[k] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
          q[k + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
          q[k + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
        }
        let fil = null;
        if (matieres?.fil && o.fil !== false) {
          const g = geo.parameters, ech = [o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1];
          const D = cotes || (g?.depth ? [g.width, g.height, g.depth] : g?.radiusTop != null ? [2 * Math.max(g.radiusTop, g.radiusBottom), g.height, 2 * Math.max(g.radiusTop, g.radiusBottom)] : null);
          const axe = o.fil ?? (D ? axeDuFil(D.map((d, k) => d * ech[k]), g?.depth ? [g.widthSegments, g.heightSegments, g.depthSegments] : null, o.teinte || o.couleurs) : -1);
          const d = axe.length ? axe : axe >= 0 ? direction(e, axe) : null;
          if (d && Math.abs(d[1]) < 0.985) fil = d[1] < 0 ? [-d[0], -d[2]] : [d[0], d[2]];
        }
        // (doux : une boîte est une chose construite : d'une couleur de tronc, elle est en planches, pas en écorce ; et peinte au damier, chacun de ses rectangles a une teinte, pas chacun
        // de ses triangles, qui faisaient des losanges. La balade, V4, 2026-12-25)
        const caisse = !!matieres?.fil && geo.type === 'BoxGeometry';
        morceaux.push({ caisse, planche: caisse && !o.teinte && !o.couleurs && !o.sorte && !o.mousse, fil, pos: q, c, teinte: o.teinte, couleurs: o.couleurs, parSommet: o.parSommet, trait: o.trait !== false, nuance: o.nuance ?? 0.05, sorte: o.sorte, graine: o.graine, volume: o.volume, mousse: o.mousse, ombres: o.ombres, rond: o.arrondi, boules: o.boules, reunis: o.reunis, niveau, fondu: doux && o.fondu ? { ...o.fondu, n: direction(e, 'xyz'.indexOf(o.fondu.axe)), t: direction(e, 0), o: [e[12], e[13], e[14]] } : null });
        return a;
      },
      boite: (l, h, p, c, o) => a.piece(forme(`b${l},${h},${p}`, () => new THREE.BoxGeometry(l, h, p)), c, o, matieres?.fil && [l, h, p]),
      cylindre: (rHaut, rBas, h, cotes, c, o) => a.piece(forme(`c${rHaut},${rBas},${h},${cotes}`, () => new THREE.CylinderGeometry(rHaut, rBas, h, cotes)), c, o, matieres?.fil && [2 * Math.max(rHaut, rBas), h, 2 * Math.max(rHaut, rBas)]),
      cone: (r, h, cotes, c, o) => a.piece(forme(`k${r},${h},${cotes}`, () => new THREE.ConeGeometry(r, h, cotes)), c, o),
      boule: (r, c, o, finesse = 0) => a.piece(forme(`i${r},${finesse}`, () => new THREE.IcosahedronGeometry(r, finesse)), c, o),
      /** Dôme (demi-sphère posée à plat). */
      dome: (r, c, o) => a.piece(forme(`d${r}`, () => new THREE.SphereGeometry(r, 12, 5, 0, 2 * PI, 0, PI / 2)), c, o),
      anneau: (r, epaisseur, c, o) => a.piece(new THREE.TorusGeometry(r, epaisseur, 4, 28), c, o),
      /** Toit à deux pentes : un prisme couché, faîtage le long de x. */
      pignon(largeur, h, profondeur, c, o) {
        const [l, p] = [largeur / 2, profondeur / 2];
        const A = [-l, 0, -p], B = [l, 0, -p], Cc = [l, 0, p], D = [-l, 0, p], E = [-l, h, 0], F = [l, h, 0];
        const tri = [D, Cc, F, D, F, E, B, A, E, B, E, F, A, D, E, Cc, B, F, A, B, Cc, A, Cc, D];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
        return a.piece(g, c, o);
      },
      /**
       * Toit japonais : quatre pans creusés (plus pentus en haut, presque plats au bord) dont les coins se
       * relèvent, avec une épaisseur et un bandeau au bord. Largeur en x, profondeur en z, base (bord du toit)
       * à y = 0 ; en haut, un rectangle ratioHaut fois plus petit (0 : une pointe). Les tuiles font des
       * rangs de deux teintes. o : creux (exposant du profil), releve (hauteur des coins relevés), position…
       * - murs : ce qui porte le toit, { l, p, y, c, plafond, cp, e } : le dehors des murs ou des poutres (demi-côtés, dans
       *   le repère du toit), la hauteur de leur haut (depuis le bord du toit : négative sous lui), la couleur du bandeau ;
       *   plafond : la hauteur du dessous de l'avant-toit au droit des murs (35 cm au-dessus d'eux par défaut ; false : pas
       *   de plafond, le bandeau monte jusqu'au dessous du toit), cp sa couleur, e l'épaisseur du bandeau.
       *   Le dessous du toit monte vers le faîte : au-dessus de la ligne des murs, il est bien plus haut que le bord, et entre
       *   le haut des murs et lui, on voyait le vide (le toit flottait : Kinkaku-ji, 2026-10-27 ; Udo, 2026-10-31, « les
       *   toits des bâtiments ne sont jamais reliés à leur structure »). Le dessous de l'avant-toit (軒裏) va du bord du toit
       *   aux murs : il suit le dessous du toit tant qu'il est plus bas que le plafond, puis reste à plat ; le bandeau monte
       *   du haut des murs jusqu'à lui dehors, jusque sous le dessous du toit dedans. Tout bâtiment y a droit (toits.mjs).
       * - retrait : le haut en retrait du bord d'autant de mètres sur ses quatre côtés, à la place de ratioHaut (Dōgo Onsen,
       *   2026-12-06 : sur une aile longue, un haut « ratioHaut fois plus petit » couchait les pans des deux bouts, trois fois
       *   plus longs que ceux des côtés ; avec un retrait, les quatre pans ont la même pente, et le haut porte un pignon à
       *   chaque bout, comme un toit à croupes et pignons, 入母屋).
       * - chevrons : (avec la charpente de l'atelier : le style doux de la balade) la planche de rive et les chevrons sous l'avant-toit, faits d'office pour
       *   un toit de plus de 2 m qui a ses murs ; false : aucun (le lieu a déjà les siens) ; { l, p, y } : la ligne des murs d'un toit sans `murs` ;
       *   { bois, bout, pas, k } : leur couleur, celle de leur bout, leur écart, leur grosseur (1 : 10 cm).
       */
      toitJapon(largeur, profondeur, h, ratioHaut, o = {}) {
        // (avant : la couleur du bandeau du bord, entre le dessus et le dessous ; celle du dessous par défaut)
        const { creux = 1.7, releve = 0.05, epaisseur = 0.022, rangs = 14, tuile = C.tuile, tuile2 = C.tuileClaire, bord = C.faitage, avant = bord, murs = null, retrait = null } = o;
        const L = largeur / 2, P = profondeur / 2;
        // (le haut : ratioHaut fois plus petit, ou en retrait de `retrait` mètres de chaque côté)
        const rX = retrait == null ? ratioHaut : Math.max(0, 1 - retrait / L), rZ = retrait == null ? ratioHaut : Math.max(0, 1 - retrait / P);
        const coins = [[-L, P], [L, P], [L, -P], [-L, -P]];
        const tri = [], couleurs = [];
        const nv = 6;
        const point = (k, u, v, dessous) => {
          const [x0, z0] = coins[k], [x1, z1] = coins[(k + 1) % 4];
          const ex = x0 + (x1 - x0) * u, ez = z0 + (z1 - z0) * u;
          const e = Math.abs(2 * u - 1) ** 4;
          const y = h * v ** creux + releve * e * (1 - v) ** 2 - (dessous ? epaisseur : 0);
          // les coins relevés avancent aussi un peu vers l'extérieur
          const f = 1 + 0.06 * e * (1 - v);
          return [ex * (1 - v + v * rX) * f, y, ez * (1 - v + v * rZ) * f];
        };
        for (let k = 0; k < 4; k++) {
          const nu = Math.max(4, Math.round(rangs * (k % 2 ? profondeur / largeur : 1)));
          for (let i = 0; i < nu; i++) {
            const teinte = i % 2 ? tuile2 : tuile;
            for (let j = 0; j < nv; j++) {
              const [u0, u1, v0, v1] = [i / nu, (i + 1) / nu, j / nv, (j + 1) / nv];
              const A = point(k, u0, v0), B = point(k, u1, v0), Cc = point(k, u1, v1), D = point(k, u0, v1);
              tri.push(A, B, Cc, A, Cc, D);
              couleurs.push(teinte, teinte);
              const a2 = point(k, u0, v0, true), b2 = point(k, u1, v0, true), c2 = point(k, u1, v1, true), d2 = point(k, u0, v1, true);
              tri.push(a2, c2, b2, a2, d2, c2);
              couleurs.push(bord, bord);
            }
            // le bandeau du bord, entre le dessus et le dessous
            const A = point(k, i / nu, 0), B = point(k, (i + 1) / nu, 0);
            const a2 = point(k, i / nu, 0, true), b2 = point(k, (i + 1) / nu, 0, true);
            tri.push(a2, b2, B, a2, B, A);
            couleurs.push(avant, avant);
          }
        }
        if (rX > 0 && rZ > 0) {
          // (le dessus, et sous lui le dessous du haut, tourné vers le bas : vu d'en dessous, de près, on voyait le ciel
          // par le haut du toit ; 2026-10-25)
          const T = coins.map(([x, z]) => [x * rX, h, z * rZ]), Td = T.map(([x, y, z]) => [x, y - epaisseur, z]);
          tri.push(T[0], T[1], T[2], T[0], T[2], T[3], Td[0], Td[2], Td[1], Td[0], Td[3], Td[2]);
          couleurs.push(tuile, tuile, bord, bord);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
        a.piece(g, tuile, { ...o, couleurs });
        let sousface = null; // (le dessous que l'on voit, plafond compris : les chevrons y sont pendus)
        const dessousDe = () => {
          // le dessous du toit en (x, z) depuis son milieu : le pan où tombe le point, puis v (0 au bord, 1 en haut) là où ce
          // pan passe au-dessus de lui (les coins relevés avancent un peu : 1 + 0,06 e (1 − v)) ; au milieu, le dessous du haut
          // (rT, rL : le haut du pan, en travers et le long de son bord ; différents avec un retrait : le long du bord, où l'on
          // est sur le pan dépend alors de v, et l'on cherche les deux tour à tour)
          const dessous = (x, z) => {
            for (const [travers, long, A, B, rT, rL] of [[z, x, P, L, rZ, rX], [x, z, L, P, rX, rZ], [-z, x, P, L, rZ, rX], [-x, z, L, P, rX, rZ]]) {
              if (travers <= 1e-6) continue;
              const s = travers / A;
              let w = (long * A) / (travers * B), v = 0;
              const chercher = (e) => {
                let v0 = 0, v1 = 1;
                for (let k = 0; k < 22; k++) { const vm = (v0 + v1) / 2; if ((1 - vm * (1 - rT)) * (1 + 0.06 * e * (1 - vm)) > s) v0 = vm; else v1 = vm; }
                return (v0 + v1) / 2;
              };
              if (rT === rL) {
                if (Math.abs(w) > 1) continue;
                v = chercher(w ** 4);
              } else {
                const w0 = w;
                w = Math.max(-1, Math.min(1, w0));
                for (let q = 0; q < 4; q++) { v = chercher(Math.min(1, w ** 4)); w = (w0 * (1 - v * (1 - rT))) / (1 - v * (1 - rL)); }
                if (Math.abs(w) > 1 + 1e-6) continue;
              }
              const e = w ** 4;
              return h * v ** creux + releve * e * (1 - v) ** 2 - epaisseur;
            }
            return h - epaisseur;
          };
          return dessous;
        };
        if (murs) {
          const dessous = dessousDe();
          // (le plafond au moins 2 cm au-dessus du dessous des coins relevés : sous eux, il ne dépasse pas)
          const { l, p, y: y0 = 0, c = bord, cp = bord, e = 0.12 } = murs, pos = [], cols = [], plafonds = [];
          const plafond = murs.plafond === false ? false : Math.max(murs.plafond ?? y0 + 0.35, releve - epaisseur + 0.02);
          // (un quadrilatère tourné vers n)
          const quad = (A, B, Cc, D, n, cq = c) => {
            const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]];
            const sens = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
            pos.push(...(sens >= 0 ? [A, B, Cc, A, Cc, D] : [A, Cc, B, A, D, Cc]).flat());
            cols.push(cq, cq);
          };
          for (let k = 0; k < 4; k++) {
            const [ax, az] = [[-l, p], [l, p], [l, -p], [-l, -p]][k], [bx, bz] = [[l, p], [l, -p], [-l, -p], [-l, p]][k], [nx, nz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][k];
            const n = Math.max(4, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25));
            // le dessous de l'avant-toit : un plafond à plat, de la ligne des murs jusqu'à là où il rencontre le dessous du
            // toit, qui descend vers le bord (plus près du bord, le toit lui-même : collé à lui, un plafond qui le suivait de
            // quelques millimètres aurait scintillé) ; un pan par côté, entre les diagonales des coins. ts[i] : où il commence,
            // dans la colonne i (0 au bord du toit, 1 aux murs), ou null : pas de plafond là, le bandeau monte jusqu'au toit
            const ligne = (u, t) => { const E = point(k, u, 0, true), wx = ax + (bx - ax) * u, wz = az + (bz - az) * u; return [E[0] + (wx - E[0]) * t, E[2] + (wz - E[2]) * t]; };
            const debut = (u) => {
              // (du mur vers le bord, tant que le toit passe au-dessus du plafond ; puis au millimètre près)
              let t = 1;
              if (dessous(...ligne(u, 1)) - 0.004 < plafond) return null;
              while (t > 0 && dessous(...ligne(u, Math.max(0, t - 0.02))) - 0.004 >= plafond) t -= 0.02;
              if (t <= 0) return 0;
              let t0 = Math.max(0, t - 0.02), t1 = t;
              for (let q = 0; q < 16; q++) { const tm = (t0 + t1) / 2; if (dessous(...ligne(u, tm)) - 0.004 >= plafond) t1 = tm; else t0 = tm; }
              return t1;
            };
            // (des murs sous le dessus plat du toit, à moins de 8 cm de lui : pas de plafond de ce côté, parallèle à ce dessus
            // et tout près, il scintillait ; le bandeau monte jusqu'au toit)
            const ecarts = plafond === false ? [] : Array.from({ length: n + 1 }, (_, i) => dessous(...ligne(i / n, 1)) - plafond).sort((q1, q2) => q1 - q2);
            const ts = Array.from({ length: n + 1 }, (_, i) => (plafond === false || ecarts[Math.floor(n / 2)] < 0.08 ? null : debut(i / n)));
            plafonds.push(ts[Math.floor(n / 2)] === null ? false : plafond);
            // (le haut du bandeau dehors, au point i des murs : le plafond, ou juste sous le toit, ou, sans plafond voulu, dans
            // l'épaisseur du toit)
            const haut = (i) => { const [x, z] = ligne(i / n, 1); return Math.max(y0, ts[i] !== null ? plafond : dessous(x, z) + (plafond === false ? epaisseur * 0.6 : -0.004)); };
            for (let i = 0; i < n; i++) {
              const f0 = i / n, f1 = (i + 1) / n, bas = [];
              const x0 = ax + (bx - ax) * f0, z0 = az + (bz - az) * f0, x1 = ax + (bx - ax) * f1, z1 = az + (bz - az) * f1;
              // dehors : le bandeau, du haut des murs au dessous de l'avant-toit
              {
                const h0 = haut(i), h1 = haut(i + 1);
                if (h0 > y0 + 0.002 || h1 > y0 + 0.002) quad([x0, y0, z0], [x1, y0, z1], [x1, h1, z1], [x0, h0, z0], [nx, 0, nz]);
                bas.push([x0, y0, z0], [x1, y0, z1]);
              }
              // dedans (e plus loin) : jusque sous le dessous du toit (vu d'en dessous, par une porte ouverte, pas de ciel) ; aux
              // deux bouts du côté, raccourci de e (le dessous du bandeau de deux côtés voisins se chevauchait au coin, dans le
              // même plan)
              // (ses points répartis de e à lg − e le long du côté : décalés seulement aux deux bouts, sur un côté court, ils se
              // croisaient)
              {
                const lg = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / lg, tz = (bz - az) / lg, m = Math.min(e, lg * 0.45);
                const s0 = m + (lg - 2 * m) * f0, s1 = m + (lg - 2 * m) * f1;
                const xa = ax + tx * s0 - nx * e, za = az + tz * s0 - nz * e, xb = ax + tx * s1 - nx * e, zb = az + tz * s1 - nz * e;
                const h0 = Math.max(y0, dessous(xa, za) - 0.005), h1 = Math.max(y0, dessous(xb, zb) - 0.005);
                if (h0 > y0 + 0.002 || h1 > y0 + 0.002) quad([xa, y0, za], [xb, y0, zb], [xb, h1, zb], [xa, h0, za], [-nx, 0, -nz]);
                bas.push([xa, y0, za], [xb, y0, zb]);
              }
              // (le dessous du bandeau, entre ses deux faces : vu d'en bas, pas de fente)
              quad(bas[0], bas[1], bas[3], bas[2], [0, -1, 0]);
            }
            for (let i = 0; i < n; i++) {
              if (ts[i] === null || ts[i + 1] === null) continue;
              const [xa, za] = ligne(i / n, ts[i]), [xb, zb] = ligne((i + 1) / n, ts[i + 1]), [xc, zc] = ligne((i + 1) / n, 1), [xd, zd] = ligne(i / n, 1);
              quad([xa, plafond, za], [xb, plafond, zb], [xc, plafond, zc], [xd, plafond, zd], [0, -1, 0], cp);
            }
          }
          sousface = plafonds.every((v) => v === false) ? dessous : (x, z) => Math.min(dessous(x, z), plafond);
          const gm = new THREE.BufferGeometry();
          gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          a.piece(gm, c, { x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz, ordre: o.ordre, s: o.s, sx: o.sx, sy: o.sy, sz: o.sz, couleurs: cols, nuance: 0.03 });
        }
        if (charpente && niveau === 0 && o.chevrons !== false && (murs || o.chevrons) && Math.min(largeur, profondeur) > 2) {
          a.niveau(3, () => a.avantToit(L, P, sousface ?? dessousDe(), { ...murs, ...o.chevrons }, o));
        }
        return a;
      },
      /**
       * La charpente d'un avant-toit (le style doux de la balade, 2026-12-24 : « une maquette japonaise fabriquée à la main » ; les toits n'étaient que des
       * nappes minces posées sur des murs) : au bord, sous les tuiles, la planche de rive ; dessous, les chevrons, de la ligne des murs (m.l, m.p : ses
       * demi-côtés) jusqu'à elle, leur bout clair. L, P : les demi-côtés du toit ; sous(x, z) : la hauteur de son dessous ; o : sa pose.
       */
      avantToit(L, P, sous, m, o) {
        const deb = Math.min(L - m.l, P - m.p); if (deb < 0.28) return a;
        const k = m.k ?? Math.max(0.62, Math.min(1.15, deb / 0.95)), l = 0.1 * k, hc = 0.115 * k, pas = m.pas ?? 0.46 * k;
        // (des murs de plâtre : le bois de la charpente ; des poutres peintes ou de bois : leur couleur)
        const clair = m.c && new THREE.Color(m.c).getHSL({}).l > 0.66, bois = m.bois ?? (m.c && !clair ? m.c : charpente.bois), bout = m.bout ?? charpente.bout, pos = [], cols = [];
        const face = (A, B, Cc, D, c) => { pos.push(...A, ...B, ...Cc, ...A, ...Cc, ...D); cols.push(c, c); };
        for (const [ax, S, T, s0, t0] of [[0, L, P, m.l, m.p], [1, P, L, m.p, m.l]]) for (const sens of [1, -1]) {
          // un côté : s le long de lui, t vers dehors ; un repère qui garde les faces tournées vers dehors des deux côtés
          const V = (s, y, t) => (ax === 0 ? [s * sens, y, t * sens] : [t * sens, y, -s * sens]), Y = (s, t) => { const [x, , z] = V(s, 0, t); return sous(x, z); };
          const fl = (s) => 1 + 0.06 * Math.min(1, Math.abs(s / S)) ** 4, bord = (s) => T * fl(s);
          // la planche de rive : 5 cm sous le bord, en onglet aux coins
          const n = Math.max(6, Math.round(S / 0.7)), r0 = 0.05 * k, r1 = 0.17 * k, hr = 0.055 * k, P0 = [];
          for (let i = 0; i <= n; i++) {
            // (les points plus serrés vers les coins, qui se relèvent)
            const q = (2 * i) / n - 1, u = Math.sign(q) * (1 - (1 - Math.abs(q)) ** 1.35), s = u * S, f = fl(s), e = (s * f) / (S * 1.06), dehors = T * f - r0, dedans = T * f - r1;
            const sd = s * f - r0 * Math.sign(s) * Math.abs(e) ** 8, si = s * f - r1 * Math.sign(s) * Math.abs(e) ** 8, y = Y(s * 0.995, T * f - r0);
            P0.push([V(sd, y + 0.012, dehors), V(sd, y - hr, dehors), V(si, y - hr, dedans), V(si, Y(si * 0.995, dedans) + 0.012, dedans)]);
          }
          for (let i = 0; i < n; i++) { const A = P0[i], B = P0[i + 1]; face(A[1], B[1], B[0], A[0], bois); face(A[2], B[2], B[1], A[1], bois); face(A[3], B[3], B[2], A[2], bois); }
          // les chevrons, parallèles ; au-delà du coin des murs, ils partent de l'arêtier
          const nc = Math.max(2, Math.round((2 * S * 0.985) / pas));
          for (let i = 0; i < nc; i++) {
            const s = ((i + 0.5) / nc - 0.5) * 2 * S * 0.985, au = Math.max(0, (Math.abs(s) - s0) / (S - s0)), tm = t0 - 0.03 + (T - t0) * au, tb = bord(s) - 0.105 * k;
            if (tb - tm < 0.16) continue;
            const Q = (tb - tm > 0.9 ? [tm, tm + (tb - tm) * 0.55, tb] : [tm, tb]).map((t) => { const y = Y(s, t); return [V(s - l / 2, y + 0.01, t), V(s + l / 2, y + 0.01, t), V(s + l / 2, y - hc, t), V(s - l / 2, y - hc, t)]; });
            for (let j = 0; j + 1 < Q.length; j++) { const A = Q[j], B = Q[j + 1]; face(A[2], A[3], B[3], B[2], bois); face(A[3], A[0], B[0], B[3], bois); face(A[1], A[2], B[2], B[1], bois); }
            const B = Q[Q.length - 1]; face(B[3], B[2], B[1], B[0], bout);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        return a.piece(g, bois, { x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz, ordre: o.ordre, s: o.s, sx: o.sx, sy: o.sy, sz: o.sz, couleurs: cols, nuance: 0.03, trait: false });
      },
      /**
       * Un socle de pierre (ishigaki) : tronc de pyramide de largeur × profondeur en bas, rapetissé de `retrait`
       * en haut, aux flancs creusés (évasés en bas), en rangs de pierres. Bas à y = 0.
       */
      ishigaki(largeur, profondeur, h, retrait, o = {}) {
        const L = largeur / 2, P = profondeur / 2;
        const coins = [[-L, P], [L, P], [L, -P], [-L, -P]];
        const tri = [], couleurs = [];
        const nv = 8, nu = 6;
        const point = (k, u, v) => {
          const [x0, z0] = coins[k], [x1, z1] = coins[(k + 1) % 4];
          const r = retrait * (1 - (1 - v) ** 2.2); // l'évasement : presque vertical en haut, en éventail en bas
          const ex = x0 + (x1 - x0) * u, ez = z0 + (z1 - z0) * u;
          return [ex - Math.sign(ex) * r, h * v, ez - Math.sign(ez) * r];
        };
        const teintes = [C.pierre2, C.pierre3, C.ardoise];
        for (let k = 0; k < 4; k++) {
          for (let j = 0; j < nv; j++) {
            for (let i = 0; i < nu; i++) {
              const A = point(k, i / nu, j / nv), B = point(k, (i + 1) / nu, j / nv), Cc = point(k, (i + 1) / nu, (j + 1) / nv), D = point(k, i / nu, (j + 1) / nv);
              tri.push(A, B, Cc, A, Cc, D);
              const t = teintes[(j + i * 2 + k) % 3];
              couleurs.push(t, t);
            }
          }
        }
        const T = coins.map(([x, z]) => [x - Math.sign(x) * retrait, h, z - Math.sign(z) * retrait]);
        tri.push(T[0], T[1], T[2], T[0], T[2], T[3]);
        couleurs.push(C.pierre2, C.pierre2);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
        return a.piece(g, C.pierre2, { ...o, couleurs });
      },
      /** Un pin japonais taillé : tronc penché et nuages d'aiguilles en plateaux. */
      pinJapon(x, z, s = 1, sens = 1) {
        a.baton([x, -0.05, z], [x + 0.05 * s * sens, 0.2 * s, z], 0.022 * s, C.brun, 5)
          .baton([x + 0.05 * s * sens, 0.2 * s, z], [x - 0.03 * s * sens, 0.36 * s, z + 0.02 * s], 0.017 * s, C.brun, 5);
        for (const [dx, dy, dz, r] of [[0.08, 0.22, 0, 0.1], [-0.07, 0.3, 0.02, 0.09], [0.01, 0.39, -0.01, 0.075], [-0.02, 0.15, -0.05, 0.07]]) {
          a.boule(r * s, C.pinVert, { x: x + dx * s * sens, y: dy * s, z: z + dz * s, sy: 0.42, sorte: 'conifere' }, 1);
        }
        return a;
      },
      /** Une lanterne de pierre (tōrō) posée en x, z (son pied à la hauteur y0). */
      lanterne(x, z, s = 1, y0 = 0) {
        if (doux && LAMPES) return LAMPES.lanterne(a, x, z, s, y0);
        const p = { x, z };
        return a.cylindre(0.05 * s, 0.055 * s, 0.06 * s, 6, C.pierre2, { ...p, y: y0 - 0.01 * s })
          .cylindre(0.019 * s, 0.022 * s, 0.13 * s, 6, C.pierre2, { ...p, y: y0 + 0.085 * s })
          .cylindre(0.046 * s, 0.04 * s, 0.025 * s, 6, C.pierre3, { ...p, y: y0 + 0.16 * s })
          .cylindre(0.032 * s, 0.032 * s, 0.055 * s, 6, C.pierre2, { ...p, y: y0 + 0.2 * s })
          .boite(0.034 * s, 0.026 * s, 0.07 * s, '#4a3c2c', { ...p, y: y0 + 0.2 * s, trait: false })
          .cylindre(0.012 * s, 0.065 * s, 0.04 * s, 6, C.pierre3, { ...p, y: y0 + 0.247 * s })
          .boule(0.014 * s, C.pierre3, { ...p, y: y0 + 0.275 * s }, 1);
      },
      /**
       * Une parcelle au contour irrégulier (étang, plage, îlot, sol d'un jardin…) : le dessus à y = haut, et un
       * bord qui descend jusqu'à y = bas, dans le relief (sur une pente, elle ne flotte pas). rayon(angle) → rayon
       * (angle 0 vers +z). o : x, z (centre), bas, bord (couleur du bord), teinte(x, y, z) pour le dessus.
       */
      parcelle(rayon, haut, couleur, o = {}) {
        const { bas = -0.14, cotes = 30, anneaux = 5, bord = C.terre, x: ox = 0, z: oz = 0 } = o;
        const tri = [], couleurs = [];
        const pt = (i, k, y = haut) => {
          const ang = (i / cotes) * 2 * PI, r = (rayon(ang) * k) / anneaux;
          return [ox + r * Math.sin(ang), y, oz + r * Math.cos(ang)];
        };
        const teinte = (A, B, Cc) => (o.teinte ? o.teinte((A[0] + B[0] + Cc[0]) / 3, haut, (A[2] + B[2] + Cc[2]) / 3) : couleur);
        for (let i = 0; i < cotes; i++) {
          for (let k = 0; k < anneaux; k++) {
            const A = pt(i, k), B = pt(i + 1, k), Cc = pt(i + 1, k + 1), D = pt(i, k + 1);
            // vu d'en haut, les angles croissants tournent dans le sens qui fait face au ciel
            if (k === 0) { tri.push(A, D, Cc); couleurs.push(teinte(A, D, Cc)); } else {
              tri.push(A, D, Cc, A, Cc, B);
              couleurs.push(teinte(A, D, Cc), teinte(A, Cc, B));
            }
          }
          const H0 = pt(i, anneaux), H1 = pt(i + 1, anneaux), B0 = pt(i, anneaux, bas), B1 = pt(i + 1, anneaux, bas);
          tri.push(H0, B0, B1, H0, B1, H1);
          couleurs.push(bord, bord);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
        return a.piece(g, couleur, { couleurs, nuance: o.nuance ?? 0.04, trait: o.trait });
      },
      /**
       * Un ruban plat de largeur l le long de points [x, y, z], tourné vers le ciel (lignes d'eau, écume…).
       * Sans trait d'encre : il est posé à plat sur une autre surface.
       */
      ruban(points, l, c) {
        const tri = [];
        const n = points.length;
        const cote = (i) => {
          const av = points[Math.max(0, i - 1)], ap = points[Math.min(n - 1, i + 1)];
          const dx = ap[0] - av[0], dz = ap[2] - av[2], d = Math.hypot(dx, dz) || 1;
          return [(-dz / d) * (l / 2), (dx / d) * (l / 2)];
        };
        const versLeCiel = (A, B, Cc) => {
          const ux = B[0] - A[0], uz = B[2] - A[2], vx = Cc[0] - A[0], vz = Cc[2] - A[2];
          return uz * vx - ux * vz > 0 ? [A, B, Cc] : [A, Cc, B];
        };
        for (let i = 0; i < n - 1; i++) {
          const [ax, az] = cote(i), [bx, bz] = cote(i + 1), p = points[i], q = points[i + 1];
          const A = [p[0] + ax, p[1], p[2] + az], B = [p[0] - ax, p[1], p[2] - az];
          const Cc = [q[0] - bx, q[1], q[2] - bz], D = [q[0] + bx, q[1], q[2] + bz];
          tri.push(...versLeCiel(A, B, Cc), ...versLeCiel(A, Cc, D));
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
        return a.piece(g, c, { trait: false, nuance: 0.02 });
      },
      /**
       * Les lignes d'eau claires d'un étang, qui suivent sa rive comme les lignes d'eau gravées de la carte :
       * le contour rayon(angle) réduit de chaque facteur de fs, un peu au-dessus de l'eau (y).
       */
      lignesEau(rayon, y, o = {}) {
        const { x = 0, z = 0, fs = [0.82, 0.6], l = 0.012 } = o;
        for (const f of fs) {
          const pts = [];
          for (let i = 0; i <= 48; i++) {
            const ang = (i / 48) * 2 * PI, r = rayon(ang) * f;
            pts.push([x + r * Math.sin(ang), y + 0.005, z + r * Math.cos(ang)]);
          }
          a.ruban(pts, l, C.eauClaire);
        }
        return a;
      },
      /** Un rocher anguleux. */
      rocher(x, y, z, r, c = C.roche, o = {}) {
        return a.piece(new THREE.IcosahedronGeometry(r, 0), c, {
          x, y, z, sy: 0.72, ry: hasard(x, z, r) * 6, nuance: 0.09, ...o,
          deformer: (px, py, pz) => { const k = 0.78 + 0.44 * hasard(px * 9 + x, py * 9 + y, pz * 9 + z); return [px * k, py * k, pz * k]; },
        });
      },
      /**
       * Un arbre feuillu (érable, cerisier…) : tronc, deux branches et des touffes de feuillage. o.caduc : ses
       * houppiers tombent l'hiver (la balade) ; il a alors, cachées dessous, des branches jusqu'à chaque touffe, et
       * leurs rameaux.
       */
      arbre(x, z, h, feuilles = [C.feuillage, C.mousse], o = {}) {
        const y0 = o.y ?? 0, fourche = [x + 0.02 * h, y0 + h * 0.45, z], graine = o.graine ?? hasard(x * 1.3, z * 0.7, h);
        a.baton([x, y0 - 0.06, z], [x + 0.02 * h, y0 + h * 0.5, z], 0.035 * h, C.brun, 6)
          .baton(fourche, [x - 0.18 * h, y0 + h * 0.68, z + 0.05 * h], 0.022 * h, C.brun, 5)
          .baton(fourche, [x + 0.2 * h, y0 + h * 0.7, z - 0.04 * h], 0.022 * h, C.brun, 5);
        const touffes = [[0, 0.78, 0, 0.3], [-0.2, 0.68, 0.06, 0.22], [0.21, 0.7, -0.05, 0.22], [0.04, 0.66, 0.2, 0.2], [-0.03, 0.7, -0.2, 0.2], [0.08, 0.92, 0.04, 0.18]];
        for (const [dx, dy, dz, r] of touffes) {
          const c = feuilles[Math.floor(hasard(x + dx, z + dz, dy) * feuilles.length)];
          let sorte = ['erable', 'cerisier'].includes(SORTE_COULEUR[c]) ? SORTE_COULEUR[c] : 'feuillu';
          if (o.caduc) sorte = { feuillu: 'houppier', erable: 'houppierErable', cerisier: 'houppierCerisier' }[sorte];
          (doux ? a.houppe : a.boule)(r * h, c, { x: x + dx * h, y: y0 + dy * h, z: z + dz * h, sy: 0.8, sorte, graine }, 1);
        }
        if (o.caduc) a.ramure(fourche, touffes.map(([dx, dy, dz, r]) => [x + dx * h, y0 + dy * h, z + dz * h, r * h]), h);
        return a;
      },
      /**
       * Un buisson (une azalée taillée, comme dans les jardins japonais) en x, y, z, de rayon r : une touffe ronde
       * et quatre plus petites autour, tournées au hasard ; une seule graine (il fleurit ou rougit tout entier). o.touffu (la
       * balade) : des touffes bosselées et ombrées (houppe).
       */
      buisson(x, y, z, r, c, o = {}) {
        const graine = o.graine ?? hasard(x * 2.1, z * 1.7, r), t = hasard(z, x, r) * 6.28, ct = Math.cos(t), st = Math.sin(t);
        for (const [dx, dy, dz, k] of [[0, 0.08, 0, 0.88], [0.55, -0.12, 0.2, 0.62], [-0.5, -0.1, -0.15, 0.66], [0.1, -0.16, -0.55, 0.58], [-0.18, -0.12, 0.55, 0.56]]) {
          (o.touffu || doux ? a.houppe : a.boule)(r * k, c, { x: x + (dx * ct - dz * st) * r, y: y + dy * r, z: z + (dx * st + dz * ct) * r, sy: 0.8, sorte: o.sorte ?? 'buisson', graine }, doux && k < 0.8 ? 0 : 1);
        }
        return a;
      },
      /**
       * Les branches d'un arbre dont les feuilles tombent : de la fourche [x, y, z] jusqu'au cœur de chaque touffe
       * [x, y, z, rayon], puis trois ou quatre rameaux qui s'écartent vers le bord de la touffe, et des brindilles.
       */
      ramure(fourche, touffes, h, c = C.brun) {
        touffes.forEach(([tx, ty, tz, r], i) => {
          a.baton(fourche, [tx, ty - r * 0.15, tz], 0.012 * h, c, 5);
          const n = 3 + (i % 2);
          for (let k = 0; k < n; k++) {
            const t = (k / n) * 2 * Math.PI + hasard(tx, tz, k) * 1.4, leve = 0.25 + 0.6 * hasard(tz, tx, k);
            const dx = Math.cos(t) * Math.cos(leve), dy = Math.sin(leve), dz = Math.sin(t) * Math.cos(leve);
            const bout = [tx + dx * r * 0.82, ty - r * 0.15 + dy * r * 0.7, tz + dz * r * 0.82];
            a.baton([tx, ty - r * 0.15, tz], bout, 0.0055 * h, c, 4);
            // une brindille au bout, qui remonte
            a.baton(bout, [bout[0] + dx * r * 0.25, bout[1] + r * 0.32, bout[2] + dz * r * 0.25], 0.0032 * h, c, 3, { trait: false });
          }
        });
        return a;
      },
      erable: (x, z, h, o) => a.arbre(x, z, h, [C.erable, C.erableClair, '#b8452a'], o),
      /**
       * La corde sacrée (shimenawa) le long de points [x, y, z], tressée de deux teintes de paille, et ses
       * papiers blancs en zigzag (shide) pendus aux points `shide` [x, y, z].
       */
      shimenawa(points, r, shide = []) {
        a.tube(points, r, C.paille, { cotes: 7, pas: 30, teinte: (x, y, z) => (Math.floor(x * 70 + y * 40 + z * 70 + 100) % 2 ? C.paille : C.pailleFonce) });
        const s = r / 0.018;
        for (const [x, y, z] of shide) {
          // (les plis se chevauchent un peu : un sur deux un rien en avant, sinon leurs faces scintillent)
          for (const [dx, dy, dz] of [[0, 0, 0], [0.012, -0.03, 0.002], [0, -0.06, 0], [0.012, -0.09, 0.002]]) a.boite(0.026 * s, 0.032 * s, 0.006, C.papier, { x: x + dx * s, y: y + dy * s, z: z + dz, nuance: 0.02 });
        }
        return a;
      },
      /** Une lanterne de papier rouge (chōchin), pendue en x, y, z. */
      chochin(x, y, z, s = 1, c = C.rouge, o = undefined) {
        if (doux && LAMPES) return LAMPES.chochin(a, x, y, z, s, c, o);
        return a.cylindre(0.022 * s, 0.022 * s, 0.012 * s, 8, C.noir, { x, y: y + 0.03 * s, z })
          .ovale(0.03 * s, c, { x, y, z, sy: 1.25, sorte: 'lumiere' }, 8)
          .cylindre(0.02 * s, 0.02 * s, 0.01 * s, 8, C.noir, { x, y: y - 0.036 * s, z });
      },
      /** Un bâton (bras, jambe…) tendu entre deux points [x, y, z]. */
      baton(de, vers, r, c, cotes = 8, o = {}) {
        const A = new THREE.Vector3(...de), B = new THREE.Vector3(...vers);
        const dir = B.clone().sub(A);
        const g = new THREE.CylinderGeometry(r, r, dir.length(), cotes).toNonIndexed();
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
        const milieu = A.add(B).multiplyScalar(0.5);
        return a.piece(g, c, { fil: [dir.x, dir.y, dir.z], ...o, x: milieu.x, y: milieu.y, z: milieu.z });
      },
      /** Un tube le long de points [x, y, z] (corde…). */
      tube(points, r, c, o = {}) {
        const courbe = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
        return a.piece(new THREE.TubeGeometry(courbe, o.pas || 24, r, o.cotes || 6), c, o);
      },
      /** Un ovoïde (sphère étirée) : corps, jambes, mains… */
      ovale: (r, c, o, finesse = 12) => a.piece(forme(`o${r},${finesse}`, () => new THREE.SphereGeometry(r, finesse, Math.max(4, Math.round(finesse * 0.7)))), c, o),
      /** Un cèdre du Japon : tronc et trois étages de branches en cônes (enneigés si neige). */
      cedre(x, z, h, vert = C.pinVert, neige = null, y0 = 0) {
        a.cylindre(0.016 + h * 0.02, 0.022 + h * 0.025, h * 0.3, 5, C.brun, { x, y: y0 + h * 0.09, z });
        for (const [r, hh, y] of [[0.3, 0.42, 0.42], [0.23, 0.36, 0.64], [0.15, 0.3, 0.85]]) {
          a.cone(h * r, h * hh, 7, vert, { x, y: y0 + h * y - h * hh * 0.25, z, ry: hasard(x, z, y) * 3, sorte: 'conifere' });
          if (neige) a.cone(h * r * 0.72, h * hh * 0.42, 7, neige, { x, y: y0 + h * y - h * hh * 0.25 + h * hh * 0.33, z, ry: hasard(x, z, y) * 3 });
        }
        return a;
      },
      // ---- Les arbres de la balade 3D (2026-10-24, « améliore les modèles des arbres ») : la carte garde les siens
      /**
       * Un fût (tronc, branche) qui s'affine, de de [x, y, z] (rayon rBas) à vers (rayon rHaut). Sans fond ni couvercle :
       * ses bouts sont dans le sol ou dans le feuillage (deux fois moins de triangles qu'un bâton).
       */
      fut(de, vers, rBas, rHaut, c, cotes = 7, o = {}) {
        const A = new THREE.Vector3(...de), B = new THREE.Vector3(...vers);
        const dir = B.clone().sub(A);
        const g = new THREE.CylinderGeometry(rHaut, rBas, dir.length(), cotes, 1, true).toNonIndexed();
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
        const milieu = A.add(B).multiplyScalar(0.5);
        return a.piece(g, c, { fil: [dir.x, dir.y, dir.z], ...o, x: milieu.x, y: milieu.y, z: milieu.z });
      },
      /**
       * Un tronc d'un seul tenant le long d'une ligne brisée de points [x, y, z] (un rayon par point) : à chaque coude,
       * l'anneau est coupé en biais, à mi-angle (comme un tuyau à onglet), sans fond ni couvercle. Avant le 2026-10-27,
       * des fûts bout à bout et une boule à chaque coude : la boule, à facettes, ne bouchait pas tout, et le coude
       * s'ouvrait en œil sur son côté extérieur (le propriétaire : « des sortes de trous au milieu » des arbres).
       */
      tronc(points, rayons, c, cotes = 7, o = {}) {
        const P = points.map((p) => new THREE.Vector3(...p)), n = P.length, anneaux = [], pos = [];
        const dir = (i) => P[i + 1].clone().sub(P[i]).normalize();
        let N = null;
        for (let i = 0; i < n; i++) {
          const d0 = dir(Math.max(0, i - 1)), d1 = dir(Math.min(n - 2, i)), t = d0.clone().add(d1).normalize();
          // (le repère suit le tronc sans tourner sur lui-même : le précédent, ramené dans le plan de l'anneau)
          if (!N) N = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
          N = N.addScaledVector(t, -N.dot(t)).normalize();
          const B = new THREE.Vector3().crossVectors(t, N);
          // (au coude, l'anneau s'allonge vers l'extérieur du pli, de 1 / cos du demi-angle : les deux fûts s'y rejoignent)
          const pli = d1.clone().sub(d0), cosDemi = Math.max(0.5, d0.dot(t));
          pli.addScaledVector(t, -pli.dot(t));
          const lp = pli.length();
          if (lp > 1e-6) pli.multiplyScalar(1 / lp);
          const anneau = [];
          for (let k = 0; k < cotes; k++) {
            const ang = (k / cotes) * 2 * PI, u = N.clone().multiplyScalar(Math.cos(ang)).addScaledVector(B, Math.sin(ang));
            anneau.push(P[i].clone().addScaledVector(u, rayons[i] * (lp > 1e-6 ? 1 + (1 / cosDemi - 1) * u.dot(pli) ** 2 : 1)));
          }
          anneaux.push(anneau);
        }
        for (let i = 0; i + 1 < n; i++) {
          for (let k = 0; k < cotes; k++) {
            const A = anneaux[i][k], B = anneaux[i][(k + 1) % cotes], C = anneaux[i + 1][(k + 1) % cotes], D = anneaux[i + 1][k];
            pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z, A.x, A.y, A.z, C.x, C.y, C.z, D.x, D.y, D.z);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        return a.piece(g, c, o);
      },
      /**
       * Une touffe de feuillage : une boule bosselée de lobes doux (toujours les mêmes au même endroit), aplatie, son
       * dessous dans l'ombre et son dessus dans la lumière (fin() : volume). finesse 1 (80 triangles), 0 au loin (20).
       */
      houppe(r, c, o = {}, finesse = 1) {
        if (doux) return a.bouquet(r, c, o, finesse);
        const sy = o.sy ?? 0.82, h = hasard((o.x || 0) * 0.71, (o.y || 0) * 0.37, (o.z || 0) * 0.53) * 6.28, b = o.bosses ?? 0.17;
        return a.piece(new THREE.IcosahedronGeometry(r, finesse), c, {
          ...o, sy, volume: [o.x || 0, o.y || 0, o.z || 0, r * sy],
          deformer: (x, y, z) => {
            const l = Math.hypot(x, y, z) || 1, nx = x / l, ny = y / l, nz = z / l;
            const k = 1 + b * (0.7 * Math.sin(nx * 4.3 + h) * Math.cos(ny * 3.9 - h * 0.8) + 0.5 * Math.sin(nz * 5.1 + nx * 2.3 + h * 2.1)) - 0.12 * Math.max(0, -ny - 0.25);
            return [x * k, y * k, z * k];
          },
        });
      },
      /**
       * La touffe du style doux (2026-12-22, la refonte : « les fleurs du cerisier groupées en bouquets ») : une grappe de petites boules serrées, plus sombre
       * dans les creux entre elles. Quatre grappes toutes faites (bouquetDe), tournées et étirées : rien à recalculer pour chaque arbre. Elles s'éclairent d'après
       * leur boule, et un peu d'après toute la touffe (rond) : chacune a sa lumière, la touffe garde la sienne. finesse 2, 1, ou 0 au loin.
       */
      bouquet(r, c, o = {}, finesse = 1) {
        const h = hasard((o.x || 0) * 0.71, (o.y || 0) * 0.37, (o.z || 0) * 0.53), sy = o.sy ?? 0.82;
        const { pos, creux, boules, reunis } = bouquetDe(THREE, Math.floor(h * 4), finesse), g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3));
        return a.piece(g, c, { ...o, s: r, sx: r, sy: r * sy, sz: r, ry: (o.ry || 0) + h * 25.1, volume: [o.x || 0, o.y || 0, o.z || 0, r * sy], ombres: creux, arrondi: 1.6, boules, reunis });
      },
      /**
       * Un feuillu touffu : un tronc qui s'affine et s'évase au pied, un peu penché, trois maîtresses branches, un
       * houppier de huit touffes bosselées (une au sommet, une couronne de cinq, deux petites plus bas). couleurs : les
       * verts des touffes (pris tour à tour) ; o : y (le sol), bas (le pied du tronc, sous le sol le plus bas), sorte
       * (des touffes : feuillu, houppier…), graine (un tirage pour tout l'arbre), caduc (les branches et rameaux sous
       * les touffes, vus l'hiver), loin (moins fin : quatre touffes, pas de pied évasé), tronc (sa couleur), rTronc,
       * large (l'envergure, 1 par défaut).
       */
      arbreTouffu(x, z, h, couleurs, o = {}) {
        if (doux && SCULPTES?.touffu(THREE, a, x, z, h, couleurs, o, C.brun)) return a;
        const y0 = o.y ?? 0, bas = o.bas ?? y0 - 0.12, g = o.graine ?? hasard(x * 1.3, z * 0.7, h), ct = o.tronc ?? C.brun;
        const rb = o.rTronc ?? (doux ? 0.046 : 0.035) * h, L = o.large ?? 1, t0 = hasard(z * 0.9, x * 1.1, h) * 6.28;
        const penche = [(hasard(x, z, 1) - 0.5) * 0.08 * h, (hasard(z, x, 2) - 0.5) * 0.08 * h];
        const fourche = [x + penche[0] * 0.8, y0 + h * 0.47, z + penche[1] * 0.8];
        // (doux : le tronc finit dans la touffe du haut, plus mince ; sans quoi l'on voyait son bout coupé entre les boules)
        if (doux) (o.loin ? a.fut([x, bas, z], fourche, rb, rb * 0.66, ct, 5) : a.tronc([[x, bas, z], [x, y0 + 0.06, z], [x, y0 + 0.5, z], fourche], [2 * rb, 1.55 * rb, 1.02 * rb, 0.7 * rb], ct, 8)).fut(fourche, [x + penche[0], y0 + h * 0.74, z + penche[1]], rb * 0.62, rb * 0.25, ct, 5);
        else a.fut([x, bas, z], [x + penche[0], y0 + h * 0.6, z + penche[1]], rb, rb * 0.5, ct, o.loin ? 5 : 7);
        if (!o.loin && !doux) a.fut([x, Math.max(bas, y0 - 0.26), z], [x, y0 + 0.16, z], rb * 1.75, rb * 1.02, ct, 7);
        const touffes = [[0, 0.8, 0, 0.27]];
        for (let k = 0; k < 5; k++) {
          const t = t0 + (k / 5) * 6.28 + (hasard(x + k, z, h) - 0.5) * 0.5, d = 0.22 + 0.06 * hasard(z, x + k, h);
          touffes.push([Math.sin(t) * d * L, 0.64 + 0.08 * hasard(k, x, z), Math.cos(t) * d * L, 0.2 + 0.03 * hasard(x, k, z)]);
        }
        for (let k = 0; k < 2; k++) {
          const t = t0 + 1.2 + k * 3.3;
          touffes.push([Math.sin(t) * 0.3 * L, 0.52, Math.cos(t) * 0.3 * L, 0.13]);
        }
        const T = (o.loin ? [touffes[0], touffes[1], touffes[3], touffes[5]] : touffes).map(([dx, dy, dz, r]) => [x + penche[0] + dx * h, y0 + dy * h, z + penche[1] + dz * h, r * h]);
        // les maîtresses branches : de la fourche vers trois des touffes de la couronne (au loin, il n'y en a que quatre : les
        // trois dernières ; avant le 2026-10-25, la troisième branche y était posée deux fois)
        for (const k of o.loin ? [1, 2, 3] : [1, 3, 4]) {
          const [tx, ty, tz, r] = T[k];
          a.fut(fourche, [tx, ty - r * 0.2, tz], rb * (doux ? 0.62 : 0.55), rb * 0.3, ct, 5);
        }
        // (les deux petites touffes du bas, moins fines)
        const touffe = (f) => T.forEach(([tx, ty, tz, r], k) => a.houppe(r, couleurs[k % couleurs.length], { x: tx, y: ty, z: tz, sorte: o.sorte, graine: g }, f(k)));
        if (doux && !o.loin) { a.niveau(3, () => touffe((k) => (k > 5 ? 1 : 2))); a.niveau(4, () => touffe(() => 0)); } else touffe((k) => (o.loin || k > 5 ? 0 : 1));
        // l'hiver, sous les quatre grandes touffes : une branche, et trois rameaux qui s'écartent vers son bord
        if (o.caduc) {
          T.slice(0, 4).forEach(([tx, ty, tz, r], i) => {
            const coeur = [tx, ty - r * 0.15, tz];
            a.fut(fourche, coeur, rb * 0.34, rb * 0.22, ct, 5);
            for (let k = 0; k < 3; k++) {
              const t = (k / 3) * 6.2832 + hasard(tx, tz, k + i) * 1.4, leve = 0.3 + 0.55 * hasard(tz, tx, k);
              a.fut(coeur, [tx + Math.cos(t) * Math.cos(leve) * r * 0.85, coeur[1] + Math.sin(leve) * r * 0.75, tz + Math.sin(t) * Math.cos(leve) * r * 0.85], rb * 0.16, rb * 0.06, ct, 4);
            }
          });
        }
        return a;
      },
      /**
       * Un cèdre du Japon (sugi), haut et étroit : un tronc brun-rouge droit qui monte jusqu'en haut, un pied évasé, et
       * des étages de branches (des cônes au bord dentelé, les pointes retombantes, le dessous creux), de plus en plus
       * petits. o : y (le sol), bas (le pied du tronc), loin (trois étages, pas de pied), vert, vertFonce, rot (tour).
       */
      sugi(x, z, h, o = {}) {
        if (doux && SCULPTES?.cedre(THREE, a, x, z, h, o, C.pinVert)) return a;
        const y0 = o.y ?? 0, bas = o.bas ?? y0 - 0.25, rb = o.rTronc ?? 0.15 + h * 0.014, rot = o.rot ?? hasard(x, z, h) * 6.28;
        // (doux : d'un seul tenant, le pied qui s'évase doucement jusque sous la terre)
        if (doux && !o.loin) a.tronc([[x, bas, z], [x, y0 + 0.1, z], [x, y0 + 0.7, z], [x, y0 + h * 0.97, z]], [2.1 * rb, 1.55 * rb, 1.06 * rb, 0.25 * rb], o.tronc ?? '#6a4632', 8);
        else a.fut([x, bas, z], [x, y0 + h * 0.97, z], rb, rb * 0.25, o.tronc ?? '#6a4632', o.loin ? 5 : 6);
        if (!o.loin && !doux) a.fut([x, Math.max(bas, y0 - 0.4), z], [x, y0 + 0.15, z], rb * 1.7, rb * 1.02, o.tronc ?? '#5a3a28', 6);
        const n = o.loin ? 3 : 5, m = o.loin ? 6 : 7;
        const etages = () => { for (let i = 0; i < n; i++) {
          const t = i / (n - 1), r = h * (0.21 - 0.15 * t), hh = h * (0.34 - 0.1 * t), yb = y0 + h * (0.3 + 0.6 * t);
          const pos = [], ap = [0, hh, 0], fond = [0, 0.2 * hh, 0], bord = [];
          for (let k = 0; k < 2 * m; k++) {
            const ang = rot + i * 1.7 + (k / (2 * m)) * 6.2832, pointe = k % 2 === 0;
            const rr = r * (pointe ? 1 : 0.7) * (0.92 + 0.16 * hasard(x + k, z + i, h));
            bord.push([Math.sin(ang) * rr, pointe ? -0.06 * hh : 0.08 * hh, Math.cos(ang) * rr]);
          }
          for (let k = 0; k < 2 * m; k++) {
            const A = bord[k], B = bord[(k + 1) % (2 * m)];
            pos.push(...ap, ...A, ...B, ...fond, ...B, ...A);
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          a.piece(geo, i % 2 ? o.vert ?? C.pinVert : o.vertFonce ?? o.vert ?? C.pinVert, { x, y: yb, z, sorte: 'conifere', volume: [x, yb + hh * 0.3, z, hh * 0.6] });
        } };
        // (le style doux : des masses de branches qui se recouvrent, aux bouts ronds à moins de 26 m)
        if (doux && !o.loin) a.niveau(3, () => a.cime(x, y0, z, h, rot, o)).niveau(4, () => a.cime(x, y0, z, h, rot, o, false)); else if (doux) a.cime(x, y0, z, h, rot, o, false); else etages();
        return a;
      },
      /** (doux) les deux verts d'une masse de branches : bleu vert au tronc, dans l'ombre de la masse du dessus ; plus clair au bout des branches, au soleil. */
      verts(c) {
        const cle = c ?? C.pinVert;
        if (!degrades.has(cle)) {
          const v = new THREE.Color(repeindre?.[cle] ?? cle), vers = (t, q) => `#${v.clone().lerp(new THREE.Color(t), q).getHexString()}`;
          degrades.set(cle, [vers('#0d5a58', 0.66), vers('#9cc35a', 0.4)]);
        }
        return degrades.get(cle);
      },
      /**
       * La cime d'un conifère du style doux (V4, 2026-12-25) : des masses de branches bombées qui se recouvrent, chacune un peu décalée, penchée et tournée,
       * ses rameaux de longueurs inégales, les plus longs retombant davantage. (Avant : cinq jupes creusées, toutes d'aplomb : des parapluies empilés.)
       * pres : à moins de 26 m, un anneau de plus et des bouts en pointe ronde (63 triangles par masse) ; sinon 21. Les deux dessins ont les mêmes masses : rien ne saute
       * quand on passe de l'un à l'autre. o : loin (quatre masses), de et a (la première et la dernière masse, en part de h), l0 et l1 (leurs rayons, en part de h),
       * e0 et e1 (leurs épaisseurs, en part de h), masses (leur nombre), vert, vertFonce. Toute la cime est une seule pièce : une forêt se construit plus vite.
       */
      cime(x, y0, z, h, rot, o = {}, pres = true) {
        const n = o.masses ?? (o.loin ? 4 : 6), m = o.loin ? 6 : 7, pas = 6.2832 / m, de = o.de ?? 0.29, jusqua = o.a ?? 0.9, l0 = o.l0 ?? 0.235, l1 = o.l1 ?? 0.07, e0 = o.e0 ?? 0.31, e1 = o.e1 ?? 0.24;
        const pos = [], creux = [], tons = [];
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), g = (k) => hasard(x * 1.7 + k * 3.1, z * 1.3 + i * 5.7, h), r = h * (l0 + (l1 - l0) * t) * (0.86 + 0.14 * g(1)), hh = h * (e0 + (e1 - e0) * t);
          const yb = h * (de + (jusqua - de) * t) + (i && i < n - 1 ? (g(2) - 0.5) * 0.035 * h : 0), tour = rot + i * 2.4 + g(3), cx = (g(4) - 0.5) * 0.24 * r, cz = (g(5) - 0.5) * 0.24 * r, px = (g(6) - 0.5) * 0.3, pz = (g(7) - 0.5) * 0.3;
          const long = Array.from({ length: m }, (_, k) => 0.7 + 0.3 * g(10 + k));
          const point = (ang, rr, y) => { const X = Math.sin(ang) * rr, Z = Math.cos(ang) * rr; return [cx + X, y + X * px + Z * pz, cz + Z]; };
          const [c1, c2] = a.verts(i % 2 ? o.vert : o.vertFonce ?? o.vert);
          const poser = (...pts) => { for (const [p, k] of pts) { const u = lisse(0.36, 1.06, Math.hypot(p[0] - cx, p[2] - cz) / r); pos.push(p[0], yb + p[1], p[2]); creux.push(k); tons.push([c1, c2, u, 0.86 + 0.18 * u]); } };
          const pli = (k) => { const f = 0.7 * (long[k % m] + long[(k + m - 1) % m]) / 2; return [point(tour + k * pas, r * f, 0.07 * hh), 0.78]; };
          const bout = (k, d, q = 1) => { const f = long[k % m]; return [point(tour + (k + d) * pas, r * f * q, (0.16 - 0.3 * f) * hh), 1.06]; };
          const ap = [[0, hh, 0], 0.98], fond = [[cx, 0.1 * hh, cz], 0.66];
          for (let k = 0; k < m; k++) {
            const B0 = pli(k), B3 = pli(k + 1);
            if (pres) {
              const M0 = [point(tour + k * pas, r * 0.52, hh * 0.36), 0.84], M1 = [point(tour + (k + 1) * pas, r * 0.52, hh * 0.36), 0.84], C = [point(tour + (k + 0.5) * pas, r * 0.72 * long[k], hh * 0.3), 1.02];
              const B1 = bout(k, 0.29, 0.97), P = bout(k, 0.5, 1.09), B2 = bout(k, 0.71, 0.97);
              poser(ap, M0, C, ap, C, M1, M0, B0, B1, M0, B1, C, C, B1, P, C, P, B2, C, B2, M1, M1, B2, B3, fond, B3, B0);
            } else { const B = bout(k, 0.5, 1.02); poser(ap, B0, B, ap, B, B3, fond, B3, B0); }
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        a.piece(geo, o.vert ?? C.pinVert, { x, y: y0, z, sorte: 'conifere', parSommet: (px, py, pz, n) => tons[n], ombres: creux });
        return a;
      },
      /**
       * Un pin japonais taillé en nuages (niwaki) : un tronc qui ondule et s'affine, des bras qui portent des plateaux
       * d'aiguilles (des touffes aplaties, sombres dessous), un au sommet. s : la taille (la hauteur ≈ 0,42 × s), sens :
       * de quel côté il penche.
       */
      pinNuages(x, z, s = 1, sens = 1, o = {}) {
        if (doux && SCULPTES?.nuages(THREE, a, x, z, s, sens, o, C.pinVert, C.brun)) return a;
        const y0 = o.y ?? 0, c = o.vert ?? C.pinVert, ct = o.tronc ?? C.brun;
        const P1 = [x, y0 - 0.05, z], P2 = [x + 0.05 * s * sens, y0 + 0.17 * s, z + 0.01 * s], P3 = [x + 0.01 * s * sens, y0 + 0.3 * s, z + 0.025 * s], P4 = [x - 0.03 * s * sens, y0 + 0.4 * s, z + 0.01 * s];
        // (d'un seul tenant : le tronc ne s'ouvre pas à ses coudes)
        a.tronc([P1, P2, P3, P4], [0.026 * s, 0.021 * s, 0.016 * s, 0.01 * s], ct, 7);
        const plateaux = [[0.12, 0.21, 0.02, 0.085, P2], [-0.09, 0.27, -0.03, 0.075, P2], [0.06, 0.32, -0.07, 0.07, P3], [-0.06, 0.36, 0.06, 0.065, P3], [0.02, 0.43, 0, 0.07, P4], [0.1, 0.16, -0.06, 0.06, P2], [-0.03, 0.15, 0.08, 0.055, P2]];
        for (const [dx, dy, dz, r, de] of plateaux) {
          const cx = x + dx * s * sens, cy = y0 + dy * s, cz = z + dz * s;
          if (de !== P4) a.fut(de, [cx, cy - r * s * 0.15, cz], 0.009 * s, 0.005 * s, ct, 5);
          a.houppe(r * s, c, { x: cx, y: cy, z: cz, sy: 0.42, bosses: 0.22, sorte: 'conifere' }, 1);
        }
        return a;
      },
      /**
       * Termine le modèle. decalage : hauteur dont on le monte. peinture : chaque triangle un peu plus ou moins
       * chargé de couleur (comme un lavis) et le bas assombri (posé au sol). Ajoute l'attribut `contour` (les
       * normales lissées de chaque pièce, pour le trait d'encre).
       * (doux : geometrie.userData.reunis, l'endroit de chaque sommet, pour que la balade range le décor avec des sommets communs : balade.js, compacter)
       */
      fin(decalage = 0, peinture = true) {
        const parNiveau = [0, 0, 0, 0, 0];
        for (const m of morceaux) parNiveau[m.niveau] += m.pos.length / 3;
        if (parNiveau.some((n, k) => k && n)) morceaux = [1, 3, 0, 2, 4].flatMap((k) => morceaux.filter((m) => m.niveau === k));
        let n = 0;
        for (const m of morceaux) n += m.pos.length;
        const pos = new Float32Array(n);
        const col = new Float32Array(n);
        const contour = new Float32Array(n);
        const saison = new Float32Array(n); // par sommet : sorte (SORTES), peinture (lavis × ombre du pied), hasard du triangle
        const matiere = matieres ? new Float32Array(n / 3) : null, ronds = [];
        const lieux = doux && matiere ? new Int32Array(n / 3) : null;
        const fondus = lieux && morceaux.some((m) => m.fondu), motifN = fondus ? new Int8Array((n / 3) * 4) : null, motifC = fondus ? new Uint8Array((n / 3) * 4) : null, motifU = fondus ? new Int16Array((n / 3) * 2) : null;
        // (Math.hypot, exact mais lent, là où l'image ne doit pas changer d'un bit ; une racine pour le style doux)
        const long = doux ? (x, y, z) => Math.sqrt(x * x + y * y + z * z) : Math.hypot;
        let i = 0, nLieux = 0, derniere = null, sorteDe = 0, matiereDe = 0, r = 0, g = 0, b = 0;
        for (const m of morceaux) {
          const p = m.pos;
          pos.set(p, i);
          // normales lissées de la pièce (sommets au même endroit réunis) : la coque du trait gonfle sans se déchirer
          // (doux : pour toutes les pièces, même sans trait ; la balade s'en sert pour éclairer les rondeurs sans facettes, lisser)
          let reunion = null;
          if (m.trait || doux) {
            const { ids, n: nIds } = reunion = m.reunis || reunir(p), somme = new Float64Array(nIds * 3);
            if (lieux) { for (let k = 0, j = i / 3; k < ids.length; k++, j++) lieux[j] = nLieux + ids[k]; nLieux += nIds; }
            for (let k = 0; k < p.length; k += 9) {
              const ux = p[k + 3] - p[k], uy = p[k + 4] - p[k + 1], uz = p[k + 5] - p[k + 2];
              const vx = p[k + 6] - p[k], vy = p[k + 7] - p[k + 1], vz = p[k + 8] - p[k + 2];
              let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
              const l = long(nx, ny, nz) || 1;
              nx /= l; ny /= l; nz /= l;
              if (lieux && !m.rond) {
                // (le décor du style doux : chaque face compte autant, qu'un ou deux de ses triangles touchent le coin — le poids d'un angle est le carré de son
                // sinus : les deux angles d'un coin droit coupé en deux font toujours 1 ; la normale d'un coin de boîte est bien sa diagonale : styles.js, ARETES_GLSL)
                const wx = vx - ux, wy = vy - uy, wz = vz - uz, u2 = ux * ux + uy * uy + uz * uz || 1, v2 = vx * vx + vy * vy + vz * vz || 1, w2 = wx * wx + wy * wy + wz * wz || 1, q = l * l;
                const a = ids[k / 3] * 3, b = ids[k / 3 + 1] * 3, d = ids[k / 3 + 2] * 3, pa = q / (u2 * v2), pb = q / (u2 * w2), pd = q / (v2 * w2);
                somme[a] += nx * pa; somme[a + 1] += ny * pa; somme[a + 2] += nz * pa;
                somme[b] += nx * pb; somme[b + 1] += ny * pb; somme[b + 2] += nz * pb;
                somme[d] += nx * pd; somme[d + 1] += ny * pd; somme[d + 2] += nz * pd;
                continue;
              }
              for (let s = 0; s < 3; s++) {
                const c = ids[k / 3 + s] * 3;
                somme[c] += nx; somme[c + 1] += ny; somme[c + 2] += nz;
              }
            }
            // (rond : contour garde la normale de la petite boule, sa silhouette ; la lumière prend celle mêlée à la touffe, geo.userData.ronds)
            const eclairage = m.rond ? new Float32Array(p.length) : null;
            if (eclairage) ronds.push([i, eclairage]);
            for (let c = 0; c < somme.length; c += 3) {
              const l = long(somme[c], somme[c + 1], somme[c + 2]) || 1;
              somme[c] /= l; somme[c + 1] /= l; somme[c + 2] /= l;
            }
            // (celle d'un endroit de la touffe, calculée à son premier sommet)
            const rondes = eclairage ? new Float32Array(somme.length) : null;
            for (let k = 0, j = 0; k < p.length; k += 3, j++) {
              const c = ids[j] * 3;
              contour[i + k] = somme[c]; contour[i + k + 1] = somme[c + 1]; contour[i + k + 2] = somme[c + 2];
              if (!eclairage) continue;
              if (!rondes[c] && !rondes[c + 1] && !rondes[c + 2]) {
                const dx = p[k] - m.volume[0], dy = p[k + 1] - m.volume[1], dz = p[k + 2] - m.volume[2], e = m.rond / (long(dx, dy, dz) || 1);
                const nx = somme[c] + dx * e, ny = somme[c + 1] + dy * e, nz = somme[c + 2] + dz * e, L = long(nx, ny, nz) || 1;
                rondes[c] = nx / L; rondes[c + 1] = ny / L; rondes[c + 2] = nz / L;
              }
              eclairage[k] = rondes[c]; eclairage[k + 1] = rondes[c + 1]; eclairage[k + 2] = rondes[c + 2];
            }
          }
          // (la balade : la graine de la pièce, un tirage pour tout l'arbre ou tout le buisson — un arbre en fleurs l'est
          // tout entier —, à la place de la force de la peinture, dont la balade ne se sert pas)
          const graine = m.graine ?? hasard(p[0] * 0.37 + 1.3, p[2] * 0.41 - 2.1, p[1] * 0.23 + 7.7);
          const vol = m.volume;
          const peintures = m.fondu?.peint && fondus ? rvb(m.fondu.peint.c).slice() : null;
          if (m.fondu && fondus) {
            const { n: N, t, o, pas, haut, peint: B } = m.fondu, h = Math.round((haut / 0.254) * 127), e = Math.min(255, Math.round((pas / 2.55) * 255));
            for (let k = 0, q = i / 3; k < p.length; k += 3, q++) {
              // (la hauteur : en négatif pour le fond, qui ne bouge pas)
              motifN[q * 4] = Math.round(N[0] * 127); motifN[q * 4 + 1] = Math.round(N[1] * 127); motifN[q * 4 + 2] = Math.round(N[2] * 127); motifN[q * 4 + 3] = B ? -h : h;
              motifC[q * 4 + 3] = e;
              // (la place du sommet en travers des barreaux, comptée en écarts depuis l'un d'eux)
              if (B) { motifU[q * 2] = Math.round((((p[k] - o[0]) * t[0] + (p[k + 1] - o[1]) * t[1] + (p[k + 2] - o[2]) * t[2] - B.x0) / pas / 64) * 32767); motifU[q * 2 + 1] = Math.round((B.cotes ? -1 : 1) * B.part * 32767); }
              else if (m.fondu.epais) motifU[q * 2] = 32767;
            }
          }
          const fondu = lieux && matieres.naturel && (m.couleurs || m.teinte) && !m.parSommet && !m.sorte ? fondre(m, matieres.naturel, reunion, rvb) : null;
          const manchon = lieux && m.mousse && matieres.naturel?.get(m.c) ? { ...m.mousse, famille: 2 * (matieres.naturel.get(m.c) - 1) } : null;
          let bouleDe = null, tirageDe = 0; // (le tirage d'une petite boule, gardé d'un triangle à l'autre)
          for (let k = 0, t = 0; k < p.length; k += 9, t++) {
            let cx = (p[k] + p[k + 3] + p[k + 6]) / 3, cy = (p[k + 1] + p[k + 4] + p[k + 7]) / 3, cz = (p[k + 2] + p[k + 5] + p[k + 8]) / 3;
            // (les deux triangles d'un rectangle, A B D puis B C D : son milieu est celui de B et D)
            if (m.caisse && m.teinte) { cx = (p[k + (t % 2 ? 0 : 3)] + p[k + 6]) / 2; cy = (p[k + (t % 2 ? 1 : 4)] + p[k + 7]) / 2; cz = (p[k + (t % 2 ? 2 : 5)] + p[k + 8]) / 2; }
            const teinte = manchon ? manchon.sur : fondu ? fondu.socle ?? fondu.teintes[t] : m.couleurs ? m.couleurs[t] : m.teinte ? m.teinte(cx, cy, cz) : m.c;
            // (le volume d'une touffe de feuillage, houppe : son dessous dans l'ombre, son dessus dans la lumière)
            const ombreTouffe = vol && !lieux ? 0.72 + 0.36 * lisse(-1, 0.9, (cy - vol[1]) / vol[3]) : 1;
            const lavis = lieux ? 1 : (peinture ? 1 + m.nuance * (2 * hasard(cx, cy, cz) - 1) : 1) * ombreTouffe;
            // (la sorte et la matière d'une couleur : cherchées quand elle change)
            if (t === 0 || teinte !== derniere) {
              derniere = teinte;
              const v = rvb(teinte); r = v[0]; g = v[1]; b = v[2];
              sorteDe = SORTES[m.sorte ?? sortes?.[teinte] ?? SORTE_COULEUR[teinte]] || 0;
              if (matiere) { matiereDe = matieres[repeindre?.[teinte] ?? teinte] || 0; if (m.planche && matiereDe === matieres.ecorces) matiereDe = matieres.fil; }
            }
            const sorte = sorteDe;
            // (doux : le même tirage pour toute une petite boule de feuilles, ou toute la pièce : elle tombe et se colore d'un coup, et ses triangles partagent leurs sommets)
            let tirage = 0;
            if (!lieux) tirage = hasard(cx * 3.1 + 7, cy * 5.7, cz * 2.3);
            else if (sorte) {
              const boule = m.boules ? m.boules[t] : 0;
              if (boule !== bouleDe) { bouleDe = boule; tirageDe = hasard(p[0] * 3.1 + 7 + boule * 1.7, p[1] * 5.7, p[2] * 2.3); }
              tirage = tirageDe;
            }
            if (matiere) { const q = (i + k) / 3; matiere[q] = matiere[q + 1] = matiere[q + 2] = matiereDe; }
            for (let s = 0; s < 9; s += 3) {
              const y = p[k + s + 1] + decalage;
              const sol = peinture ? 0.74 + 0.26 * lisse(-0.06, 0.32, y) : 1;
              // (doux, le style doux de la balade : la teinte de chaque sommet, d'après sa place et non celle de son triangle. Des sommets au
              // même endroit ont la même : plus de facettes de couleur. Le lavis d'un triangle à l'autre s'en va — une nuance lente à sa place,
              // deux sinus par sommet, ne se voyait pas sous les matières peintes et coûtait 130 ms au chargement —, le volume d'une touffe
              // devient un dégradé)
              const peint = (doux ? (vol ? 0.72 + 0.36 * lisse(-1, 0.9, (p[k + s + 1] - vol[1]) / vol[3]) : 1) : lavis) * (m.ombres ? m.ombres[(k + s) / 3] : 1);
              if (m.parSommet) {
                const [c1, c2, t2, k2 = 1] = m.parSommet(p[k + s], p[k + s + 1], p[k + s + 2], (k + s) / 3), A = rvb(c1), B = rvb(c2);
                for (let q = 0; q < 3; q++) col[i + k + s + q] = (A[q] + (B[q] - A[q]) * t2) * k2 * peint * sol;
              } else if (fondu?.col) {
                const d = fondu.ids[(k + s) / 3];
                for (let q = 0; q < 3; q++) col[i + k + s + q] = fondu.col[d * 3 + q] * peint * sol;
                tirage = fondu.part[d];
              } else {
                col[i + k + s] = r * peint * sol;
                col[i + k + s + 1] = g * peint * sol;
                col[i + k + s + 2] = b * peint * sol;
              }
              if (peintures) for (let q = 0; q < 3; q++) motifC[((i + k + s) / 3) * 4 + q] = Math.min(255, Math.round(Math.sqrt(peintures[q] * peint * sol) * 255));
              if (manchon) tirage = manchon.famille + Math.round(32 * Math.min(1, Math.max(0, (manchon.a - p[k + s + 1]) / (manchon.a - manchon.de)))) / 32;
              saison[i + k + s] = sorte;
              saison[i + k + s + 1] = matiere ? graine : lavis * sol;
              saison[i + k + s + 2] = tirage;
            }
          }
          if (matieres?.rangs) pansDeRangs(p, i, matiere, saison, matieres.rangs);
          if (matieres?.fil) poserFil(i, p.length, m.fil, !!(fondu?.col || manchon), matiere, saison, matieres.fil);
          i += p.length;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.setAttribute('contour', new THREE.BufferAttribute(contour, 3));
        geo.setAttribute('saison', new THREE.BufferAttribute(saison, 3));
        if (matiere) geo.setAttribute('matiere', new THREE.BufferAttribute(matiere, 1));
        if (fondus) geo.setAttribute('motifN', new THREE.BufferAttribute(motifN, 4, true)).setAttribute('motifC', new THREE.BufferAttribute(motifC, 4, true)).setAttribute('motifU', new THREE.BufferAttribute(motifU, 2, true));
        if (decalage) for (let k = 1; k < n; k += 3) pos[k] += decalage;
        // chaque triangle a ses propres sommets : facettes nettes, style maquette (computeVertexNormals et computeBoundingBox de three.js, sans leurs détours : les mêmes nombres)
        const normales = new Float32Array(n), rond = Math.fround;
        let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
        for (let k = 0; k < n; k += 9) {
          const bx = pos[k + 3], by = pos[k + 4], bz = pos[k + 5], ux = pos[k + 6] - bx, uy = pos[k + 7] - by, uz = pos[k + 8] - bz, vx = pos[k] - bx, vy = pos[k + 1] - by, vz = pos[k + 2] - bz;
          const nx = rond(uy * vz - uz * vy), ny = rond(uz * vx - ux * vz), nz = rond(ux * vy - uy * vx), s = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          normales[k] = normales[k + 3] = normales[k + 6] = nx * s; normales[k + 1] = normales[k + 4] = normales[k + 7] = ny * s; normales[k + 2] = normales[k + 5] = normales[k + 8] = nz * s;
          for (let c = k; c < k + 9; c += 3) {
            const x = pos[c], y = pos[c + 1], z = pos[c + 2];
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
          }
        }
        geo.setAttribute('normal', new THREE.BufferAttribute(normales, 3));
        for (const [d, t] of ronds) normales.set(t, d);
        if (ronds.length) geo.userData.ronds = ronds.map(([d, t]) => [d, d + t.length]);
        if (lieux) geo.userData.reunis = { ids: lieux, n: nLieux };
        if (a.lampes) geo.userData.lampes = a.lampes; // (où sont les lampes de ce modèle : outils/balade/lampes.py)
        geo.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
        if (parNiveau.some((n, k) => k && n)) {
          const [t, a1, a2, b1, b2] = parNiveau;
          geo.userData.paliers = { pres: [0, a1 + b1 + t], moyen: [a1, b1 + t + a2], loin: [a1 + b1, t + a2 + b2] };
        }
        return { geometrie: geo, hauteur: geo.boundingBox.max.y };
      },
    };
    return a;
  };
}

/**
 * Fabrique les modèles un par un : un générateur qui rend la main après chaque modèle. couche3d.js en fait
 * quelques-uns entre deux images, pour que la carte ne se fige pas (environ 80 ms en tout sur un ordinateur,
 * quatre fois plus sur un téléphone moyen). Sa valeur finale : { nom: { geometrie, hauteur } }.
 */
export function* fabriquerPeuAPeu(THREE) {
  const atelier = ateliers(THREE);
  const PI = Math.PI;
  const M = {};

  // Sanctuaire : un torii vermillon (myōjin) sur son allée de dalles, avec sa corde sacrée (shimenawa) et ses
  // papiers en zigzag, sa plaque, et deux lanternes de pierre
  {
    const t = atelier();
    for (const [z, l] of [[0.44, 0.16], [0.29, 0.19], [0.14, 0.17], [-0.01, 0.19], [-0.16, 0.17], [-0.31, 0.18]]) {
      t.boite(l, 0.05, 0.12, C.pierre2, { x: (hasard(z, 1, 2) - 0.5) * 0.03, y: -0.012, z, ry: (hasard(z, 3, 4) - 0.5) * 0.14, nuance: 0.09 });
    }
    // les deux piliers, un peu penchés vers l'intérieur, sur leur pierre et dans leur bague noire
    for (const s of [-1, 1]) {
      t.cylindre(0.037, 0.045, 0.98, 12, C.laque, { x: s * 0.236, y: 0.33, rz: s * 0.035 })
        .cylindre(0.07, 0.08, 0.07, 10, C.pierre2, { x: s * 0.241, y: 0 })
        .cylindre(0.052, 0.054, 0.07, 12, C.noir, { x: s * 0.24, y: 0.07 });
    }
    t.boite(0.68, 0.05, 0.045, C.laque, { y: 0.6 })
      .boite(0.045, 0.1, 0.04, C.laque, { y: 0.675 })
      .boite(0.125, 0.165, 0.024, C.or, { y: 0.69, z: 0.012 })
      .boite(0.094, 0.13, 0.03, C.noir, { y: 0.69, z: 0.013 })
      // shimaki puis kasagi, le grand linteau noir aux bouts relevés
      .piece(new THREE.BoxGeometry(0.82, 0.05, 0.075, 12, 1, 1), C.laque, { y: 0.78, deformer: (x, y, z) => [x, y + 0.03 * (x / 0.41) ** 2, z] })
      .piece(new THREE.BoxGeometry(0.98, 0.055, 0.11, 16, 1, 1), C.noir, { y: 0.835, deformer: (x, y, z) => [x, y + 0.05 * (x / 0.49) ** 2 + 0.03 * (x / 0.49) ** 8 + (y > 0 ? 0.008 : 0), z] })
      // la corde sacrée, tressée (deux teintes de paille), et ses papiers blancs en zigzag
      .tube([[-0.215, 0.565, 0.035], [-0.1, 0.53, 0.04], [0, 0.52, 0.042], [0.1, 0.53, 0.04], [0.215, 0.565, 0.035]], 0.018, C.paille,
        { cotes: 7, pas: 30, teinte: (x, y, z) => (Math.floor(x * 70 + y * 40 + z * 40 + 100) % 2 ? C.paille : C.pailleFonce) });
    for (const x of [-0.11, 0, 0.11]) {
      const y0 = x ? 0.505 : 0.495;
      for (const [dx, dy] of [[0, 0], [0.012, -0.03], [0, -0.06], [0.012, -0.09]]) t.boite(0.026, 0.032, 0.006, C.papier, { x: x + dx, y: y0 + dy, z: 0.05, nuance: 0.02 });
    }
    M.torii = t.lanterne(-0.37, 0.24, 1.05).lanterne(0.37, 0.24, 1.05).fin();
  }

  yield;
  // Temple : le pavillon principal sur son podium de pierre, piliers et portes à claire-voie, consoles sous le
  // grand toit aux coins relevés (irimoya), ornements dorés au faîte ; deux lanternes et un pin
  {
    const t = atelier()
      .ishigaki(0.86, 0.68, 0.32, 0.015, { y: -0.2 })
      .boite(0.26, 0.04, 0.06, C.pierre2, { y: 0.1, z: 0.36 })
      .boite(0.26, 0.04, 0.06, C.pierre2, { y: 0.06, z: 0.41 })
      .boite(0.26, 0.04, 0.07, C.pierre2, { y: 0.02, z: 0.46 })
      .boite(0.74, 0.025, 0.58, C.bois, { y: 0.132 })
      .boite(0.54, 0.24, 0.4, C.platre, { y: 0.265 })
      .boite(0.56, 0.022, 0.42, C.boisFonce, { y: 0.165 })
      .boite(0.56, 0.022, 0.42, C.boisFonce, { y: 0.36 });
    for (const x of [-0.27, -0.09, 0.09, 0.27]) for (const z of [-0.2, 0.2]) t.cylindre(0.018, 0.02, 0.25, 8, C.boisFonce, { x, y: 0.265, z });
    for (const x of [-0.27, 0.27]) t.cylindre(0.018, 0.02, 0.25, 8, C.boisFonce, { x, y: 0.265, z: 0 });
    // trois portes à claire-voie (shitomido)
    for (const x of [-0.18, 0, 0.18]) {
      t.piece(new THREE.BoxGeometry(0.15, 0.17, 0.008, 6, 7, 1), C.bois, {
        x, y: 0.262, z: 0.203, trait: false,
        teinte: (px, py) => ((Math.floor(px * 40 + 100) + Math.floor(py * 41 + 100)) % 2 ? '#6a4a30' : '#8f6a45'),
      });
    }
    // les consoles (kumimono) en rang sous l'avant-toit
    t.boite(0.6, 0.035, 0.46, C.boisFonce, { y: 0.39 });
    for (let x = -0.27; x <= 0.271; x += 0.06) for (const z of [-0.235, 0.235]) t.boite(0.03, 0.03, 0.03, C.ocre, { x, y: 0.41, z });
    for (let z = -0.18; z <= 0.181; z += 0.06) for (const x of [-0.305, 0.305]) t.boite(0.03, 0.03, 0.03, C.ocre, { x, y: 0.41, z });
    M.temple = t
      .toitJapon(0.92, 0.76, 0.19, 0.55, { y: 0.415, releve: 0.055, rangs: 16 })
      .pignon(0.5, 0.14, 0.42, C.tuile, { y: 0.605 })
      // les pignons blancs du haut du toit (irimoya), le faîtage et ses ornements dorés
      .pignon(0.012, 0.125, 0.37, C.platre, { x: -0.246, y: 0.607, trait: false })
      .pignon(0.012, 0.125, 0.37, C.platre, { x: 0.246, y: 0.607, trait: false })
      .boite(0.56, 0.032, 0.04, C.faitage, { y: 0.752 })
      .boite(0.035, 0.08, 0.045, C.or, { x: -0.285, y: 0.782, rz: 0.25 })
      .boite(0.035, 0.08, 0.045, C.or, { x: 0.285, y: 0.782, rz: -0.25 })
      .lanterne(-0.38, 0.4, 0.9)
      .lanterne(0.38, 0.4, 0.9)
      .pinJapon(-0.4, -0.3, 0.95, 1)
      .fin();
  }

  yield;
  // Pagode à cinq étages (gojū-no-tō) : socle de pierre, cinq étages vermillon aux toits relevés, de plus en
  // plus petits, et la flèche de bronze aux neuf anneaux ; une lanterne et un pin
  {
    const t = atelier().ishigaki(0.48, 0.48, 0.2, 0.01, { y: -0.14 })
      .boite(0.16, 0.03, 0.07, C.pierre2, { y: 0.045, z: 0.27 })
      .boite(0.16, 0.03, 0.07, C.pierre2, { y: 0.015, z: 0.32 });
    let y = 0.06;
    for (let i = 0; i < 5; i++) {
      const l = 0.3 - i * 0.032, h = i === 0 ? 0.1 : 0.075;
      t.boite(l, h, l, C.laque, { y: y + h / 2 });
      for (const [rx, rz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, PI / 2], [-1, 0, PI / 2]]) {
        t.boite(l * 0.56, h * 0.62, 0.006, i ? C.platre : '#5b3b25', { x: (rx * l) / 2 + rx * 0.002, y: y + h / 2, z: (rz * l) / 2 + rz * 0.002, ry, trait: false });
      }
      t.boite(l + 0.035, 0.022, l + 0.035, C.boisFonce, { y: y + h + 0.011 });
      const lt = l + 0.21;
      t.toitJapon(lt, lt, 0.055, 0.55, { y: y + h + 0.02, releve: 0.035, rangs: 8, epaisseur: 0.018 });
      y += h + 0.065;
    }
    // la flèche (sōrin) : socle, bol, neuf anneaux, flammes d'eau et joyau
    t.boite(0.07, 0.04, 0.07, C.faitage, { y: y + 0.0 })
      .cylindre(0.035, 0.02, 0.03, 10, C.bronzeOr, { y: y + 0.035 })
      .cylindre(0.009, 0.011, 0.26, 6, C.bronzeOr, { y: y + 0.17 });
    for (let k = 0; k < 9; k++) t.cylindre(0.026 - k * 0.0012, 0.026 - k * 0.0012, 0.007, 10, C.bronzeOr, { y: y + 0.07 + k * 0.019 });
    M.pagoda = t
      .boite(0.05, 0.035, 0.004, C.bronzeOr, { y: y + 0.27, trait: false })
      .boite(0.004, 0.035, 0.05, C.bronzeOr, { y: y + 0.27, trait: false })
      .boule(0.014, C.or, { y: y + 0.305 }, 1)
      .lanterne(0.36, 0.3, 0.95)
      .pinJapon(-0.37, -0.28, 0.9, 1)
      .fin();
  }

  yield;
  // Château : donjon blanc à trois étages sur sa muraille de pierres évasée, toits aux coins relevés, pignons
  // en triangle et en arc, fenêtres sombres, poissons dorés (shachihoko) au faîte ; deux pins au pied
  {
    const t = atelier().ishigaki(0.84, 0.72, 0.44, 0.12, { y: -0.24 });
    const fenetres = (y, l, p, nx, nz) => {
      for (let i = 0; i < nx; i++) for (const s of [-1, 1]) t.boite(0.034, 0.042, 0.01, C.noir, { x: (i - (nx - 1) / 2) * (l / nx), y, z: s * (p / 2 + 0.004), trait: false });
      for (let i = 0; i < nz; i++) for (const s of [-1, 1]) t.boite(0.01, 0.042, 0.034, C.noir, { x: s * (l / 2 + 0.004), y, z: (i - (nz - 1) / 2) * (p / nz), trait: false });
    };
    // des tuiles plus claires que celles des temples : le château blanc (Himeji, « le héron blanc »)
    const tuiles = { tuile: '#626a70', tuile2: '#737a7f' };
    t.boite(0.58, 0.05, 0.47, C.boisFonce, { y: 0.225 })
      .boite(0.56, 0.17, 0.45, C.platre, { y: 0.335 });
    fenetres(0.345, 0.56, 0.45, 4, 3);
    t.toitJapon(0.74, 0.63, 0.075, 0.72, { y: 0.42, releve: 0.035, rangs: 16, ...tuiles })
      .pignon(0.17, 0.075, 0.22, tuiles.tuile, { y: 0.455, z: 0.2, ry: Math.PI / 2 })
      .pignon(0.012, 0.062, 0.18, C.platre, { y: 0.459, z: 0.283, ry: Math.PI / 2, trait: false })
      .boite(0.42, 0.15, 0.34, C.platre, { y: 0.57 });
    fenetres(0.575, 0.42, 0.34, 3, 2);
    t.toitJapon(0.57, 0.48, 0.068, 0.68, { y: 0.645, releve: 0.03, rangs: 12, ...tuiles })
      .piece(new THREE.CylinderGeometry(0.07, 0.07, 0.15, 10, 1, false, Math.PI / 2, Math.PI), tuiles.tuile, { y: 0.66, z: 0.19, rx: Math.PI / 2, sy: 0.7 })
      .boite(0.3, 0.13, 0.24, C.platre, { y: 0.778 });
    fenetres(0.785, 0.3, 0.24, 2, 2);
    M.castle = t
      .toitJapon(0.44, 0.36, 0.072, 0.5, { y: 0.843, releve: 0.03, rangs: 10, ...tuiles })
      .pignon(0.24, 0.08, 0.19, tuiles.tuile, { y: 0.915 })
      .boite(0.26, 0.02, 0.025, C.faitage, { y: 1.0 })
      .ovale(0.022, C.or, { x: -0.118, y: 1.022, sx: 0.7, sy: 1.5, sz: 0.6, rz: -0.35 }, 6)
      .ovale(0.022, C.or, { x: 0.118, y: 1.022, sx: 0.7, sy: 1.5, sz: 0.6, rz: 0.35 }, 6)
      .cone(0.018, 0.04, 4, C.or, { x: -0.104, y: 1.062, rz: 0.6 })
      .cone(0.018, 0.04, 4, C.or, { x: 0.104, y: 1.062, rz: -0.6 })
      .pinJapon(-0.44, 0.3, 0.85, 1)
      .pinJapon(0.45, -0.28, 0.75, -1)
      .fin();
  }

  yield;
  // Montagne : un grand sommet aux arêtes rocheuses et à la neige déchiquetée, deux voisins et des cèdres au pied
  {
    const t = atelier();
    const sommet = (x, z, r, h, cotes, graine, neige) => t.piece(new THREE.CylinderGeometry(0.03, r, h, cotes, 7), C.roche, {
      x, z, y: h / 2 - 0.2,
      deformer: (px, py, pz) => {
        const v = (py + h / 2) / h; // 0 en bas, 1 en haut
        if (v <= 0.001 || v >= 0.999) return [px, py, pz];
        const k = 1 + 0.22 * (hasard(px * 7 + graine, py * 7, pz * 7) - 0.5) + 0.12 * Math.cos(Math.atan2(px, pz) * 3 + graine);
        return [px * k, py + 0.04 * h * (hasard(pz * 5, px * 5 + graine, py) - 0.5), pz * k];
      },
      teinte: (cx, cy, cz) => {
        const bruit = 0.08 * (hasard(cx * 9, cz * 9, graine) - 0.5);
        if (neige && cy > neige + bruit) return C.neige;
        if (cy < 0.2 + bruit) return hasard(cx * 13, cy, cz * 13) > 0.5 ? C.mousse : C.mousseFonce;
        return hasard(cx * 11, cy * 11, cz * 11) > 0.5 ? '#8d7b5c' : '#9c8a68';
      },
      nuance: 0.07,
    });
    sommet(0, -0.04, 0.52, 1.08, 12, 0.7, 0.55);
    sommet(0.28, 0.16, 0.3, 0.56, 9, 2.1, 0);
    sommet(-0.27, 0.18, 0.25, 0.44, 8, 4.3, 0);
    for (const [x, z, h] of [[-0.4, 0.27, 0.2], [-0.31, 0.38, 0.17], [-0.1, 0.44, 0.15], [0.08, 0.43, 0.19], [0.33, 0.36, 0.16], [0.44, 0.2, 0.18], [-0.45, 0.1, 0.15]]) {
      t.cedre(x, z, h, hasard(x, z, 1) > 0.5 ? C.pinVert : C.mousseFonce);
    }
    M.mountain = t.fin();
  }

  yield;
  // Volcan : un cône de cendre raviné, des coulées de lave refroidie, le cratère rougeoyant et un panache de
  // fumée ; des blocs de lave noire et un peu de verdure au pied
  {
    const t = atelier().piece(new THREE.CylinderGeometry(0.16, 0.54, 0.88, 14, 7), '#6d5d52', {
      y: 0.24,
      deformer: (px, py, pz) => {
        const v = (py + 0.44) / 0.88;
        if (v <= 0.001 || v >= 0.999) return [px, py, pz];
        const k = 1 + 0.16 * (hasard(px * 7, py * 7, pz * 7) - 0.5) + 0.08 * Math.cos(Math.atan2(px, pz) * 5);
        return [px * k, py + 0.025 * (hasard(pz * 5, px * 5, py) - 0.5), pz * k];
      },
      teinte: (cx, cy, cz) => {
        if (cy > 0.675) return '#d8622c'; // le cratère
        const coulee = Math.cos(Math.atan2(cx, cz) * 4 + 0.6) > 0.88 && cy > 0.05;
        if (coulee) return cy > 0.5 ? '#9c3d22' : '#5a3a2e';
        if (cy < 0.02 + 0.06 * hasard(cx * 9, 1, cz * 9)) return hasard(cx * 13, 2, cz * 13) > 0.5 ? C.mousse : C.mousseFonce;
        return hasard(cx * 11, cy * 11, cz * 11) > 0.5 ? '#6a5b50' : '#7a6a5c';
      },
      nuance: 0.07,
    });
    t.anneau(0.155, 0.022, '#3a2f2a', { y: 0.68, rx: PI / 2 });
    for (const [x, y, z, r, c] of [[0.02, 0.8, 0, 0.09, C.fumee], [0.08, 0.92, -0.03, 0.11, '#cfc8bc'], [0.17, 1.03, -0.06, 0.12, C.fumee], [0.06, 0.98, 0.06, 0.08, '#bdb5a8']]) {
      t.boule(r, c, { x, y, z, sy: 0.85 }, 1);
    }
    for (const [x, z, r] of [[0.4, 0.3, 0.06], [-0.42, 0.24, 0.07], [0.12, 0.47, 0.05], [-0.2, 0.44, 0.045]]) t.rocher(x, 0.01, z, r, '#3d3532');
    M.volcano = t.cedre(-0.46, 0.06, 0.18, C.mousseFonce).cedre(0.47, 0.1, 0.16).fin();
  }

  yield;
  // Pont : un pont en arc vermillon au-dessus d'un ruisseau aux rives de pierre, garde-corps à pommeaux dorés
  // (giboshi), culées de pierre ; un pin et une lanterne
  {
    const t = atelier()
      .parcelle((ang) => 1 / Math.hypot(Math.sin(ang) / 0.15, Math.cos(ang) / 0.52), 0.005, C.eau)
      .ruban([[-0.05, 0.01, -0.4], [-0.06, 0.01, -0.1], [-0.045, 0.01, 0.2], [-0.05, 0.01, 0.4]], 0.01, C.eauClaire)
      .ruban([[0.055, 0.01, -0.38], [0.045, 0.01, -0.05], [0.06, 0.01, 0.22], [0.05, 0.01, 0.38]], 0.01, C.eauClaire);
    for (let z = -0.42; z <= 0.43; z += 0.11) {
      for (const s of [-1, 1]) t.rocher(s * (0.15 + 0.03 * hasard(z, s, 1)), 0.01, z, 0.04 + 0.02 * hasard(s, z, 2), C.pierre3);
    }
    const arc = (x) => 0.21 * (1 - (x / 0.42) ** 2);
    t.piece(new THREE.BoxGeometry(0.84, 0.035, 0.2, 16, 1, 1), C.bois2, { y: 0.085, deformer: (x, y, z) => [x, y + arc(x), z] })
      .piece(new THREE.BoxGeometry(0.8, 0.04, 0.17, 16, 1, 1), C.laque, { y: 0.05, deformer: (x, y, z) => [x, y + arc(x), z] });
    for (const z of [-0.1, 0.1]) {
      t.piece(new THREE.BoxGeometry(0.84, 0.022, 0.024, 16, 1, 1), C.laque, { y: 0.18, z, deformer: (x, y, zz) => [x, y + arc(x), zz] });
      for (const x of [-0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.39]) {
        const yb = 0.1 + arc(x);
        t.boite(0.024, 0.09, 0.024, C.laque, { x, y: yb + 0.045, z });
        if (Math.abs(x) > 0.3 || x === 0) t.boule(0.02, C.or, { x, y: yb + 0.1, z }, 1).cone(0.008, 0.025, 6, C.or, { x, y: yb + 0.125, z });
      }
    }
    // les piles dans l'eau et les culées de pierre
    for (const x of [-0.15, 0.15]) for (const z of [-0.07, 0.07]) t.cylindre(0.017, 0.02, arc(x) + 0.1, 6, C.boisFonce, { x, y: (arc(x) + 0.1) / 2 - 0.02, z });
    for (const s of [-1, 1]) t.boite(0.12, 0.24, 0.26, C.pierre2, { x: s * 0.42, y: -0.06, nuance: 0.08 });
    M.bridge = t.pinJapon(-0.36, -0.33, 0.9, 1).lanterne(0.34, 0.3, 0.9).fin();
  }

  yield;
  // Cascade : une falaise rocheuse moussue, la chute en filets blancs, le bassin et ses rochers, la corde
  // sacrée tendue au sommet (comme à Nachi) et des cèdres
  {
    const t = atelier().piece(new THREE.BoxGeometry(0.82, 0.98, 0.34, 7, 9, 2), C.roche, {
      y: 0.33, z: -0.16,
      deformer: (x, y, z) => {
        const k = hasard(x * 6, y * 6, z * 6) - 0.5;
        return [x * (1 + 0.1 * k), y + (y > 0.48 ? 0.04 * k : 0), z + 0.05 * k + (y > 0 ? -0.04 * (y / 0.49) : 0)];
      },
      teinte: (cx, cy, cz) => (cy > 0.74 + 0.05 * hasard(cx * 9, 1, cz * 9) ? (hasard(cx * 7, 2, cz * 7) > 0.5 ? C.mousse : C.mousseFonce)
        : hasard(cx * 11, cy * 11, cz * 11) > 0.5 ? '#8a7a64' : '#7a6c58'),
      nuance: 0.08,
    });
    t.piece(new THREE.BoxGeometry(0.15, 0.82, 0.03, 6, 10, 1), C.ecume, {
      y: 0.42, z: 0.02,
      deformer: (x, y, z) => [x * (1 + 0.35 * (0.41 - y)), y, z + 0.02 * (0.41 - y)],
      teinte: (x) => (Math.floor(x * 70 + 100) % 2 ? C.ecume : '#bcd6d0'),
      nuance: 0.02,
    });
    t.parcelle(bosses(0.24, 0.15, 2), 0.01, C.eau, { z: 0.18 })
      .lignesEau(bosses(0.24, 0.15, 2), 0.01, { z: 0.18, fs: [0.8, 0.55] })
      .boule(0.06, C.ecume, { y: 0.04, z: 0.07, sy: 0.6 }, 1)
      .boule(0.045, C.ecume, { x: 0.07, y: 0.03, z: 0.1, sy: 0.6 }, 1)
      .boule(0.04, C.ecume, { x: -0.06, y: 0.03, z: 0.09, sy: 0.6 }, 1);
    for (const [x, z, r] of [[-0.28, 0.16, 0.08], [0.27, 0.12, 0.09], [-0.18, 0.36, 0.06], [0.2, 0.37, 0.065], [0.36, 0.28, 0.05]]) t.rocher(x, 0.02, z, r, C.pierre3);
    t.shimenawa([[-0.15, 0.84, 0.0], [0, 0.81, 0.03], [0.15, 0.84, 0.0]], 0.014, [[-0.05, 0.795, 0.035], [0.05, 0.795, 0.035]]);
    M.waterfall = t.cedre(-0.26, -0.2, 0.3, C.pinVert, null, 0.8).cedre(0.27, -0.24, 0.26, C.mousseFonce, null, 0.8)
      .cedre(-0.4, 0.0, 0.34, C.pinVert).erable(0.42, -0.02, 0.36).fin();
  }

  yield;
  // Lac : une eau aux lignes claires sur ses rives d'herbe et de sable, un ponton, une barque, des roseaux,
  // des rochers et deux pins
  {
    const rive = (ang) => 0.38 * (1 + 0.1 * Math.sin(ang * 3 + 1) + 0.05 * Math.sin(ang * 7));
    const t = atelier()
      .parcelle(t0 => 0.48 * (1 + 0.06 * Math.sin(t0 * 3 + 1)), 0, C.herbe, { teinte: (x, y, z) => (hasard(x * 8, 1, z * 8) > 0.5 ? C.herbe : C.mousse) })
      .parcelle(t0 => 0.45 * (1 + 0.08 * Math.sin(t0 * 3 + 1) + 0.04 * Math.sin(t0 * 7)), 0.006, C.sable, { bas: -0.02 })
      .parcelle(rive, 0.012, C.eau, { bas: -0.02 })
      .lignesEau(rive, 0.012, { fs: [0.84, 0.64, 0.42] });
    // le ponton et ses piquets, la barque
    t.boite(0.07, 0.014, 0.24, C.bois, { x: 0.3, y: 0.04, z: 0.18, ry: 0.5 });
    for (const [dx, dz] of [[0.035, 0.08], [-0.035, 0.08], [0.035, -0.06], [-0.035, -0.06]]) t.cylindre(0.008, 0.008, 0.06, 5, C.boisFonce, { x: 0.3 + dx * 0.87 + dz * 0.48, y: 0.02, z: 0.18 - dx * 0.48 + dz * 0.87 });
    t.piece(new THREE.BoxGeometry(0.2, 0.04, 0.07, 6, 1, 1), C.bois2, {
      x: 0.02, y: 0.03, z: 0.08, ry: -0.6,
      deformer: (x, y, z) => [x, y + (y < 0 ? 0 : 0.03 * (x / 0.1) ** 2), z * (1 - (x / 0.1) ** 2 * 0.7)],
    });
    for (const [x, z] of [[-0.34, 0.12], [-0.3, 0.2], [-0.37, 0.18], [-0.32, 0.27]]) {
      for (let k = 0; k < 3; k++) t.cylindre(0.004, 0.006, 0.11 + 0.03 * k, 4, C.pailleFonce, { x: x + 0.012 * k, y: 0.06 + 0.015 * k, z: z - 0.01 * k, rz: 0.1 * (k - 1), trait: false });
    }
    for (const [x, z, r] of [[0.36, -0.2, 0.05], [-0.15, 0.42, 0.04], [0.42, 0.04, 0.035]]) t.rocher(x, 0.02, z, r, C.pierre3);
    M.lake = t.pinJapon(-0.3, -0.33, 0.95, 1).pinJapon(0.2, -0.4, 0.75, -1).fin();
  }

  yield;
  // Côte : une plage, la mer et ses franges d'écume, et les « rochers mariés » (Meoto Iwa) reliés par la corde
  // sacrée, un petit torii sur le grand ; des pins sur la dune
  {
    const plage = (ang) => (1 / Math.hypot(Math.sin(ang) / 0.5, Math.cos(ang) / 0.3)) * (1 + 0.05 * Math.sin(ang * 5));
    const t = atelier().parcelle(bosses(0.48, 0.06, 3), 0, C.eau)
      .parcelle(plage, 0.01, C.sable, { z: -0.2, bas: -0.02, teinte: (x, y, z) => (hasard(x * 30, 1, z * 30) > 0.5 ? C.sable : '#d6c294') });
    // l'écume, puis deux lignes d'eau, en arcs le long de la rive (coupés au bord de la mer)
    for (const [f, l, c] of [[1.04, 0.022, C.ecume], [1.2, 0.012, C.eauClaire], [1.38, 0.012, C.eauClaire]]) {
      let arc = [];
      for (let i = -24; i <= 24; i++) {
        const ang = (i / 24) * 1.45, r = plage(ang) * f, p = [r * Math.sin(ang), 0.016, -0.2 + r * Math.cos(ang)];
        if (Math.hypot(p[0], p[2]) < 0.43) arc.push(p);
        else { if (arc.length > 1) t.ruban(arc, l, c); arc = []; }
      }
      if (arc.length > 1) t.ruban(arc, l, c);
    }
    t.dome(0.26, C.herbe, { x: -0.06, y: -0.04, z: -0.3, sy: 0.38 })
      .pinJapon(-0.18, -0.3, 0.8, 1).pinJapon(0.12, -0.36, 0.7, -1).pinJapon(0.34, -0.2, 0.6, -1)
      .rocher(-0.1, 0.06, 0.24, 0.12, '#7c6f5e', { sy: 1.45 })
      .rocher(0.14, 0.04, 0.3, 0.08, '#7c6f5e', { sy: 1.3 })
      .shimenawa([[-0.07, 0.19, 0.25], [0.03, 0.15, 0.28], [0.13, 0.12, 0.3]], 0.012, [[-0.01, 0.15, 0.275], [0.07, 0.12, 0.29]]);
    // un tout petit torii au sommet du grand rocher
    for (const s of [-1, 1]) t.cylindre(0.006, 0.007, 0.07, 6, C.laque, { x: -0.1 + s * 0.028, y: 0.24, z: 0.24 });
    t.boite(0.08, 0.009, 0.012, C.noir, { x: -0.1, y: 0.278, z: 0.24 }).boite(0.064, 0.007, 0.01, C.laque, { x: -0.1, y: 0.262, z: 0.24 });
    for (const [x, z, r] of [[-0.02, 0.36, 0.03], [0.22, 0.36, 0.025], [-0.2, 0.32, 0.03]]) t.boule(r, C.ecume, { x, y: 0.01, z, sy: 0.5 }, 1);
    M.coast = t.fin();
  }

  yield;
  // Île : un îlot boisé de pins au milieu d'une eau aux lignes claires, ses rochers, sa plage et une barque
  {
    const t = atelier().parcelle(bosses(0.48, 0.05, 5), 0, C.eau)
      .lignesEau(bosses(0.3, 0.16, 1), 0, { fs: [1.14, 1.27] });
    t.parcelle(bosses(0.3, 0.16, 1), 0.012, C.sable, { bas: -0.02 })
      .piece(new THREE.SphereGeometry(0.26, 14, 6, 0, 2 * PI, 0, PI / 2), C.herbe, {
        y: 0.0, sy: 0.55,
        deformer: (x, y, z) => { const k = 1 + 0.15 * Math.sin(Math.atan2(x, z) * 3 + 1); return [x * k, y * (1 + 0.2 * hasard(x * 5, 1, z * 5)), z * k]; },
        teinte: (x, y, z) => (hasard(x * 9, y * 9, z * 9) > 0.5 ? C.herbe : C.mousse),
      });
    for (const [x, z, s, d] of [[0.02, -0.02, 1.05, 1], [-0.13, 0.08, 0.75, -1], [0.14, 0.1, 0.7, 1], [-0.05, -0.15, 0.8, -1]]) t.pinJapon(x, z, s, d);
    for (const [x, z, r] of [[0.28, 0.06, 0.05], [-0.27, -0.08, 0.06], [0.1, 0.3, 0.04], [-0.22, 0.22, 0.04]]) t.rocher(x, 0.02, z, r, C.pierre3);
    M.island = t.piece(new THREE.BoxGeometry(0.15, 0.035, 0.06, 6, 1, 1), C.bois2, {
      x: 0.3, y: 0.025, z: 0.3, ry: 0.7,
      deformer: (x, y, z) => [x, y + (y < 0 ? 0 : 0.025 * (x / 0.075) ** 2), z * (1 - (x / 0.075) ** 2 * 0.7)],
    }).fin();
  }

  yield;
  // Phare : la tour blanche sur son cap rocheux, sa galerie, sa lanterne allumée et son chapeau rouge ; la
  // maison du gardien et une clôture
  {
    const t = atelier().piece(new THREE.IcosahedronGeometry(0.42, 1), C.roche, {
      y: -0.1, sy: 0.5,
      deformer: (x, y, z) => { const k = 0.85 + 0.3 * hasard(x * 6, y * 6, z * 6); return [x * k, y * k, z * k]; },
      teinte: (x, y, z) => (y > 0.07 + 0.04 * hasard(x * 9, 1, z * 9) ? (hasard(x * 7, 2, z * 7) > 0.5 ? C.herbe : C.mousse) : hasard(x * 11, y * 11, z * 11) > 0.5 ? '#8a7a64' : '#776a57'),
    });
    t.cylindre(0.1, 0.12, 0.06, 8, C.pierre2, { y: 0.14 })
      .cylindre(0.072, 0.1, 0.56, 8, C.blanc, { y: 0.44 })
      .cylindre(0.083, 0.087, 0.05, 8, C.rouge, { y: 0.4 })
      .boite(0.03, 0.05, 0.01, C.noir, { y: 0.3, z: 0.094, trait: false })
      .boite(0.03, 0.05, 0.01, C.noir, { y: 0.55, z: 0.08, trait: false })
      .cylindre(0.115, 0.115, 0.02, 12, C.faitage, { y: 0.73 })
      .anneau(0.11, 0.005, C.faitage, { y: 0.775, rx: PI / 2 })
      .cylindre(0.062, 0.062, 0.1, 10, C.verre, { y: 0.79, trait: false });
    for (let k = 0; k < 6; k++) { const ang = (k / 6) * 2 * PI; t.boite(0.008, 0.1, 0.008, C.faitage, { x: 0.063 * Math.sin(ang), y: 0.79, z: 0.063 * Math.cos(ang) }); }
    for (let k = 0; k < 8; k++) { const ang = (k / 8) * 2 * PI; t.boite(0.006, 0.045, 0.006, C.faitage, { x: 0.11 * Math.sin(ang), y: 0.76, z: 0.11 * Math.cos(ang) }); }
    t.cone(0.08, 0.08, 10, C.rouge, { y: 0.88 }).boule(0.015, C.faitage, { y: 0.93 }, 1)
      // la maison du gardien
      .boite(0.2, 0.11, 0.14, C.blanc, { x: -0.24, y: 0.12, z: 0.1 })
      .pignon(0.23, 0.07, 0.17, C.rouge, { x: -0.24, y: 0.175, z: 0.1 })
      .boite(0.03, 0.06, 0.01, C.boisFonce, { x: -0.24, y: 0.1, z: 0.172, trait: false });
    for (let x = 0.12; x <= 0.36; x += 0.06) t.boite(0.01, 0.05, 0.01, C.blanc, { x, y: 0.1, z: 0.2 });
    t.boite(0.26, 0.008, 0.008, C.blanc, { x: 0.24, y: 0.12, z: 0.2 });
    M.lighthouse = t.fin();
  }

  yield;
  // Source chaude : un bain de pierre en plein air (rotenburo), son eau laiteuse fumante, le bec de bambou qui
  // l'alimente, l'abri de bois au toit de tuiles, des seaux, une lanterne et un érable rouge
  {
    const t = atelier().parcelle(bosses(0.47, 0.06, 2), 0.01, C.pierre3, { teinte: (x, y, z) => (hasard(x * 14, 1, z * 14) > 0.5 ? C.pierre3 : C.pierre2) });
    t.parcelle(bosses(0.25, 0.14, 4), 0.025, '#9cc9c6', { x: 0.05, z: 0.1, bas: -0.02 })
      .lignesEau(bosses(0.25, 0.14, 4), 0.025, { x: 0.05, z: 0.1, fs: [0.72, 0.42] });
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * 2 * PI, r = 0.25 * (1 + 0.14 * (Math.sin(ang * 3 + 4) * 0.6 + Math.sin(ang * 5 + 9.2) * 0.4)) + 0.02;
      t.rocher(0.05 + r * Math.sin(ang), 0.035, 0.1 + r * Math.cos(ang), 0.045 + 0.02 * hasard(k, 1, 2), k % 2 ? C.pierre3 : '#7f7668');
    }
    // la vapeur : trois filets ondulés qui montent, comme le signe des sources chaudes ♨
    for (const [x, z, k, h] of [[-0.05, 0.12, 0, 0.3], [0.05, 0.1, 1.7, 0.36], [0.15, 0.13, 3.1, 0.28]]) {
      const pts = [];
      for (let j = 0; j <= 8; j++) pts.push([x + 0.025 * Math.sin(j * 1.2 + k), 0.06 + (h * j) / 8, z]);
      t.tube(pts, 0.009, '#f3efe8', { pas: 24, cotes: 6 });
    }
    // l'abri de bois, au fond
    for (const [x, z] of [[-0.36, -0.36], [-0.04, -0.36], [-0.36, -0.14], [-0.04, -0.14]]) t.cylindre(0.012, 0.014, 0.28, 6, C.boisFonce, { x, y: 0.15, z });
    t.boite(0.32, 0.22, 0.012, C.bois, { x: -0.2, y: 0.13, z: -0.37 })
      .toitJapon(0.44, 0.34, 0.09, 0.3, { x: -0.2, y: 0.29, z: -0.25, releve: 0.03, rangs: 8, epaisseur: 0.016 })
      .pignon(0.14, 0.04, 0.1, C.tuile, { x: -0.2, y: 0.38, z: -0.25 })
      // le bec de bambou et son filet d'eau
      .baton([0.33, 0.2, -0.06], [0.2, 0.15, 0.0], 0.012, '#8aa35a', 6)
      .cylindre(0.012, 0.012, 0.22, 6, '#8aa35a', { x: 0.34, y: 0.1, z: -0.07 })
      .boite(0.008, 0.11, 0.008, C.ecume, { x: 0.195, y: 0.09, z: 0.0, trait: false })
      // les seaux de bois (oke)
      .cylindre(0.035, 0.03, 0.04, 10, C.bois, { x: 0.3, y: 0.035, z: 0.36 })
      .cylindre(0.03, 0.026, 0.035, 10, C.bois, { x: 0.37, y: 0.03, z: 0.3 })
      .lanterne(-0.34, 0.24, 0.9);
    M.onsen = t.erable(0.38, -0.22, 0.45).fin();
  }

  yield;
  // Jardin : un jardin japonais, son étang et son petit pont rouge en arc, le gravier ratissé, les pas japonais,
  // une lanterne de pierre, un pin taillé, un érable rouge et un groupe de rochers
  {
    const t = atelier().parcelle(bosses(0.48, 0.05, 6), 0.005, C.mousse, {
      teinte: (x, y, z) => (x < -0.02 && z > -0.1 ? (Math.floor((z - 0.3 * x) * 34) % 2 ? '#ddd3bb' : '#cfc4a9') : hasard(x * 9, 1, z * 9) > 0.5 ? C.mousse : C.herbe),
    });
    t.parcelle(bosses(0.17, 0.2, 7), 0.015, C.eau, { x: 0.18, z: 0.06, bas: -0.02 })
      .lignesEau(bosses(0.17, 0.2, 7), 0.015, { x: 0.18, z: 0.06, fs: [0.7] });
    const arc = (x) => 0.06 * (1 - (x / 0.12) ** 2);
    t.piece(new THREE.BoxGeometry(0.24, 0.015, 0.06, 10, 1, 1), C.laque, { x: 0.2, y: 0.03, z: 0.06, ry: 0.4, deformer: (x, y, z) => [x, y + arc(x), z] });
    for (const z of [-0.03, 0.03]) t.piece(new THREE.BoxGeometry(0.24, 0.008, 0.008, 10, 1, 1), C.laque, { x: 0.2 + z * Math.sin(0.4), y: 0.07, z: 0.06 + z * Math.cos(0.4), ry: 0.4, deformer: (x, y, zz) => [x, y + arc(x), zz] });
    for (const [x, z, r] of [[-0.12, 0.42, 0.045], [-0.04, 0.32, 0.04], [0.04, 0.24, 0.045], [-0.2, 0.3, 0.035]]) t.cylindre(r, r, 0.03, 9, C.pierre2, { x, y: 0.005, z });
    for (const [x, z, r] of [[-0.24, 0.12, 0.08], [-0.13, 0.05, 0.05], [-0.3, 0.02, 0.045]]) t.rocher(x, 0.03, z, r, C.pierre3, { sy: 0.9 });
    // lanterne « à neige » (yukimi-dōrō) au bord de l'étang : grand chapeau sur trois pieds
    for (let k = 0; k < 3; k++) { const ang = (k / 3) * 2 * PI; t.baton([0.36 + 0.05 * Math.sin(ang), 0, 0.2 + 0.05 * Math.cos(ang)], [0.36 + 0.02 * Math.sin(ang), 0.1, 0.2 + 0.02 * Math.cos(ang)], 0.008, C.pierre2, 5); }
    t.cylindre(0.03, 0.03, 0.05, 6, C.pierre2, { x: 0.36, y: 0.125, z: 0.2 })
      .cylindre(0.012, 0.09, 0.04, 6, C.pierre3, { x: 0.36, y: 0.17, z: 0.2 })
      .boule(0.015, C.pierre3, { x: 0.36, y: 0.2, z: 0.2 }, 1);
    M.garden = t.pinJapon(-0.18, -0.26, 1.05, 1).erable(0.22, -0.3, 0.5).fin();
  }

  yield;
  // Fleurs : un grand cerisier en fleurs au tronc noueux sur son tapis de pétales, un plus jeune, et le banc
  // rouge à ombrelle des pique-niques sous les cerisiers (hanami)
  {
    const roses = ['#f2c4d0', '#e7a4b6', '#f7dbe2', '#eab0c0'];
    const t = atelier().parcelle(bosses(0.47, 0.06, 8), 0.004, C.herbe, {
      teinte: (x, y, z) => (Math.hypot(x + 0.05, z + 0.05) < 0.3 + 0.08 * hasard(x * 7, 1, z * 7) ? (hasard(x * 21, 2, z * 21) > 0.5 ? '#efc9d3' : '#f5dce2') : hasard(x * 9, 1, z * 9) > 0.5 ? C.herbe : C.mousse),
    });
    t.baton([-0.05, -0.05, -0.05], [-0.02, 0.22, -0.04], 0.045, C.brun, 7)
      .baton([-0.02, 0.22, -0.04], [-0.07, 0.42, -0.02], 0.034, C.brun, 6)
      .baton([-0.02, 0.22, -0.04], [0.18, 0.4, -0.08], 0.03, C.brun, 6)
      .baton([-0.07, 0.42, -0.02], [-0.26, 0.5, 0.04], 0.022, C.brun, 5)
      .baton([-0.07, 0.42, -0.02], [-0.02, 0.58, 0.02], 0.022, C.brun, 5)
      .baton([0.18, 0.4, -0.08], [0.3, 0.46, 0.02], 0.02, C.brun, 5);
    for (const [x, y, z, r] of [[-0.05, 0.62, 0.0, 0.17], [-0.25, 0.53, 0.06, 0.14], [0.27, 0.5, 0.0, 0.13], [0.12, 0.6, -0.1, 0.14], [-0.14, 0.52, -0.14, 0.12],
      [0.06, 0.5, 0.14, 0.12], [-0.18, 0.66, 0.0, 0.1], [0.16, 0.7, 0.02, 0.1], [-0.02, 0.76, -0.04, 0.11], [0.32, 0.4, -0.12, 0.08]]) {
      t.boule(r, roses[Math.floor(hasard(x, y, z) * roses.length)], { x, y, z, sy: 0.82 }, 1);
    }
    t.arbre(0.33, 0.3, 0.32, roses)
      // le banc rouge et son ombrelle (nodate)
      .boite(0.18, 0.025, 0.07, C.rouge, { x: -0.25, y: 0.07, z: 0.3, ry: 0.3 })
      .boite(0.012, 0.06, 0.06, C.bois, { x: -0.33, y: 0.03, z: 0.28, ry: 0.3 })
      .boite(0.012, 0.06, 0.06, C.bois, { x: -0.17, y: 0.03, z: 0.33, ry: 0.3 })
      .cylindre(0.005, 0.005, 0.28, 5, C.bois, { x: -0.2, y: 0.14, z: 0.37 })
      .piece(new THREE.ConeGeometry(0.13, 0.05, 14), C.rouge, { x: -0.2, y: 0.29, z: 0.37, teinte: (x, y, z) => (Math.floor(Math.atan2(x + 0.2, z - 0.37) * 4.45 + 10) % 2 ? C.rouge : '#c9503e') });
    M.flower = t.lanterne(0.34, -0.3, 0.9).fin();
  }

  yield;
  // Forêt : un bois de grands cèdres sur un sol de mousse, des fougères, des rochers moussus et un sentier de pierres
  {
    const t = atelier().parcelle(bosses(0.48, 0.07, 9), 0.004, C.mousse, { teinte: (x, y, z) => (hasard(x * 9, 1, z * 9) > 0.5 ? C.mousse : C.mousseFonce) });
    for (const [x, z, h, c] of [[0, -0.04, 1.0, C.pinVert], [-0.25, 0.1, 0.75, C.mousseFonce], [0.24, 0.06, 0.82, C.pinVert], [0.06, -0.3, 0.7, '#4a6a3e'],
      [-0.16, -0.26, 0.62, C.pinVert], [0.3, -0.24, 0.55, C.mousseFonce], [-0.36, -0.08, 0.5, '#4a6a3e']]) t.cedre(x, z, h, c);
    for (const [x, z] of [[-0.1, 0.3], [0.16, 0.3], [-0.32, 0.26], [0.38, 0.18], [0.04, 0.18]]) {
      for (let k = 0; k < 4; k++) t.cone(0.03, 0.09, 4, C.herbe, { x: x + 0.02 * Math.sin(k * 1.7), y: 0.04, z: z + 0.02 * Math.cos(k * 1.7), rx: 0.5 * Math.cos(k * 1.7), rz: 0.5 * Math.sin(k * 1.7), trait: false });
    }
    for (const [x, z, r] of [[0.14, 0.4, 0.06], [-0.24, 0.38, 0.05]]) t.rocher(x, 0.02, z, r, C.pierre3, { teinte: (cx, cy) => (cy > 0.04 ? C.mousse : C.pierre3) });
    for (const [x, z] of [[-0.02, 0.44], [-0.05, 0.36], [-0.03, 0.28]]) t.cylindre(0.035, 0.035, 0.02, 8, C.pierre2, { x, y: 0.006, z });
    M.forest = t.fin();
  }

  yield;
  // Village : deux maisons au grand toit de chaume pentu (gasshō-zukuri) aux pignons percés de fenêtres, des
  // rizières en terrasses inondées, un chemin et des cèdres
  {
    const t = atelier().parcelle(bosses(0.48, 0.05, 10), 0.003, C.herbe, { teinte: (x, y, z) => (hasard(x * 9, 1, z * 9) > 0.5 ? C.herbe : C.mousse) });
    // les rizières : de l'eau rayée de jeunes pousses
    for (const [x, z, y] of [[0.18, 0.3, 0.012], [0.2, 0.17, 0.03]]) {
      t.piece(new THREE.BoxGeometry(0.3, 0.03, 0.12, 10, 1, 4), '#9db35a', { x, y: y - 0.01, z, teinte: (cx) => (Math.floor(cx * 60 + 100) % 2 ? '#9db35a' : '#7fb3ad') });
    }
    const maison = (x, z, ry, s) => {
      const cos = Math.cos(ry), sin = Math.sin(ry);
      const local = (dx, dz) => ({ x: x + dx * cos + dz * sin, z: z - dx * sin + dz * cos });
      t.boite(0.34 * s, 0.05 * s, 0.26 * s, C.pierre2, { ...local(0, 0), y: 0.0, ry })
        .boite(0.3 * s, 0.13 * s, 0.22 * s, C.boisFonce, { ...local(0, 0), y: 0.09 * s, ry })
        .boite(0.3 * s + 0.004, 0.06 * s, 0.22 * s + 0.004, C.platre, { ...local(0, 0), y: 0.09 * s, ry, trait: false })
        // le toit de chaume, très pentu, faîtage dans la longueur, en couches
        .pignon(0.38 * s, 0.34 * s, 0.36 * s, C.chaume, { ...local(0, 0), y: 0.155 * s, ry, teinte: (cx, cy) => (Math.floor(cy * 50) % 2 ? C.chaume : '#b49c5c') })
        .boite(0.4 * s, 0.03 * s, 0.05 * s, '#6a5a3a', { ...local(0, 0), y: 0.5 * s, ry });
      // le pignon de bois et ses fenêtres blanches, aux deux bouts
      for (const sens of [-1, 1]) {
        t.pignon(0.01, 0.3 * s, 0.3 * s, C.boisFonce, { ...local(sens * 0.176 * s, 0), y: 0.16 * s, ry, trait: false });
        for (const [dz, dy] of [[-0.05, 0.22], [0.05, 0.22], [0, 0.32]]) t.boite(0.012, 0.045 * s, 0.05 * s, C.platre, { ...local(sens * 0.183 * s, dz * s), y: dy * s, ry, trait: false });
      }
    };
    maison(-0.14, -0.06, 0.3, 1.2);
    maison(0.24, -0.26, -0.25, 0.85);
    for (const [x, z] of [[-0.1, 0.42], [-0.06, 0.3], [-0.02, 0.2]]) t.cylindre(0.03, 0.03, 0.015, 7, C.pierre2, { x, y: 0.006, z });
    M.village = t.cedre(-0.4, -0.25, 0.42).cedre(-0.38, 0.16, 0.3, C.mousseFonce).cedre(0.42, 0.0, 0.34).fin();
  }
  yield;
  // Ville : des immeubles aux rangées de fenêtres, une tour en treillis rouge et blanche, quelques vieilles
  // maisons de ville (machiya) au premier plan et des arbres de rue
  {
    const t = atelier().parcelle(bosses(0.48, 0.05, 11), 0.003, '#b7ae9c', { teinte: (x, y, z) => (hasard(x * 12, 1, z * 12) > 0.5 ? '#b7ae9c' : '#ada491') });
    const immeuble = (x, z, l, h, p, mur) => {
      const pas = 0.035;
      t.piece(new THREE.BoxGeometry(l, h, p, Math.round(l / pas), Math.round(h / pas), Math.round(p / pas)), mur, {
        x, y: h / 2 - 0.02, z,
        teinte: (cx, cy, cz) => {
          if (cy > h - 0.03) return mur;
          const fy = Math.floor((cy + 0.02) / pas), fh = Math.floor((cx + 10) / pas) + Math.floor((cz + 10) / pas);
          return fy % 2 && fh % 2 ? '#56606a' : mur;
        },
      }).boite(l + 0.01, 0.015, p + 0.01, C.grisFonce, { x, y: h - 0.015, z });
    };
    immeuble(-0.2, -0.16, 0.18, 0.62, 0.16, '#d8cfbd');
    immeuble(0.02, -0.28, 0.16, 0.48, 0.14, '#c9bfa9');
    immeuble(-0.3, 0.12, 0.14, 0.36, 0.16, '#cfc6b4');
    immeuble(0.06, -0.02, 0.14, 0.3, 0.14, '#bfb5a0');
    // la tour : quatre pieds qui se rejoignent, deux plateformes, bandes rouges et blanches, antenne
    const tx = 0.27, tz = -0.12;
    const bande = (cx, cy) => (Math.floor(cy * 14) % 2 ? C.rouge : C.blanc);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      t.baton([tx + sx * 0.11, -0.02, tz + sz * 0.11], [tx + sx * 0.035, 0.45, tz + sz * 0.035], 0.012, C.rouge, 5, { teinte: bande });
      t.baton([tx + sx * 0.035, 0.45, tz + sz * 0.035], [tx + sx * 0.012, 0.72, tz + sz * 0.012], 0.008, C.rouge, 5, { teinte: bande });
    }
    t.boite(0.12, 0.04, 0.12, C.blanc, { x: tx, y: 0.32, z: tz })
      .boite(0.07, 0.03, 0.07, C.blanc, { x: tx, y: 0.56, z: tz })
      .cylindre(0.005, 0.008, 0.24, 5, C.rouge, { x: tx, y: 0.83, z: tz, teinte: bande });
    // les vieilles maisons de ville, au premier plan
    for (const [x, l] of [[-0.12, 0.16], [0.07, 0.18], [0.27, 0.15]]) {
      t.boite(l, 0.1, 0.12, C.bois2, { x, y: 0.03, z: 0.3 })
        .piece(new THREE.BoxGeometry(l - 0.02, 0.05, 0.004, 8, 2, 1), C.boisFonce, { x, y: 0.035, z: 0.362, trait: false, teinte: (cx) => (Math.floor(cx * 150 + 100) % 2 ? C.boisFonce : C.bois) })
        .pignon(l + 0.02, 0.06, 0.15, C.tuile, { x, y: 0.08, z: 0.3 });
    }
    M.city = t.arbre(-0.38, 0.32, 0.22).arbre(0.42, 0.22, 0.2).fin();
  }

  yield;
  // Statue : un grand Bouddha de bronze assis en méditation (comme à Kamakura ou à Nara),
  // sur un trône de lotus, devant un halo doré en forme de flamme, entre deux lanternes
  {
    const bronze = '#6f7a66', robe = '#5f6857', peau = '#7d8672', cheveux = '#4f5748', lotus = '#8c8f73';
    const t = atelier()
      // dalle de pierre (elle s'enfonce dans le sol), piédestal à huit côtés, puis trône de lotus
      .cylindre(0.44, 0.47, 0.16, 8, C.pierre3, { y: -0.08 })
      .cylindre(0.36, 0.4, 0.08, 8, C.pierre2, { y: 0.04 })
      .cylindre(0.3, 0.32, 0.05, 8, C.pierreFonce, { y: 0.105 })
      .cylindre(0.27, 0.23, 0.05, 16, lotus, { y: 0.155 });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * 2 * PI;
      t.ovale(0.075, i % 2 ? lotus : '#9a9c7e', { x: 0.25 * Math.sin(ang), y: 0.175, z: 0.25 * Math.cos(ang), ry: ang, rx: 0.4, ordre: 'YXZ', sx: 0.75, sy: 0.55, sz: 0.3 }, 6);
    }
    // grand halo en forme de flamme (ovale pointu) et auréole de la tête
    t.piece(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 28), '#b8963a', { y: 0.55, z: -0.14, rx: PI / 2, sz: 1.55 })
      .piece(new THREE.ConeGeometry(0.2, 0.26, 3, 1), '#b8963a', { y: 0.97, z: -0.145, sz: 0.04 })
      .piece(new THREE.CylinderGeometry(0.25, 0.25, 0.012, 28), '#caa54a', { y: 0.55, z: -0.132, rx: PI / 2, sz: 1.55 })
      .piece(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 24), C.or, { y: 0.74, z: -0.13, rx: PI / 2 })
      .anneau(0.15, 0.012, '#9c7c2c', { y: 0.74, z: -0.125 })
      // jambes croisées et pieds posés dessus, plante vers le haut
      .ovale(0.2, robe, { y: 0.245, z: 0.04, sx: 1.25, sy: 0.4, sz: 0.85 })
      .ovale(0.045, peau, { x: -0.09, y: 0.29, z: 0.12, sx: 1.4, sy: 0.5 }, 8)
      .ovale(0.045, peau, { x: 0.09, y: 0.29, z: 0.12, sx: 1.4, sy: 0.5 }, 8)
      // buste, épaules et robe qui tombe
      .piece(new THREE.CylinderGeometry(0.14, 0.18, 0.3, 14), bronze, { y: 0.43, sz: 0.7 })
      .ovale(0.16, robe, { y: 0.555, sx: 1.12, sy: 0.5, sz: 0.72 })
      // bras qui descendent vers les mains jointes sur les genoux
      .baton([-0.17, 0.54, 0], [-0.21, 0.37, 0.05], 0.05, robe)
      .baton([0.17, 0.54, 0], [0.21, 0.37, 0.05], 0.05, robe)
      .ovale(0.05, robe, { x: -0.21, y: 0.37, z: 0.05 }, 8)
      .ovale(0.05, robe, { x: 0.21, y: 0.37, z: 0.05 }, 8)
      .baton([-0.21, 0.37, 0.05], [-0.07, 0.31, 0.13], 0.042, robe)
      .baton([0.21, 0.37, 0.05], [0.07, 0.31, 0.13], 0.042, robe)
      .ovale(0.07, peau, { y: 0.315, z: 0.14, sx: 1.35, sy: 0.4, sz: 0.75 }, 10)
      // cou, tête, longs lobes d'oreilles, visage
      .cylindre(0.05, 0.06, 0.07, 10, peau, { y: 0.625 })
      .ovale(0.1, peau, { y: 0.72, sx: 0.95, sy: 1.1, sz: 0.95 }, 14)
      .ovale(0.028, peau, { x: -0.097, y: 0.69, z: -0.005, sx: 0.5, sy: 2.3, sz: 0.8 }, 6)
      .ovale(0.028, peau, { x: 0.097, y: 0.69, z: -0.005, sx: 0.5, sy: 2.3, sz: 0.8 }, 6)
      .cone(0.012, 0.035, 4, peau, { y: 0.71, z: 0.097, rx: PI / 2 })
      .boite(0.03, 0.005, 0.005, cheveux, { x: -0.036, y: 0.735, z: 0.09 })
      .boite(0.03, 0.005, 0.005, cheveux, { x: 0.036, y: 0.735, z: 0.09 })
      .boule(0.009, C.or, { y: 0.758, z: 0.092 })
      .boule(0.055, cheveux, { y: 0.815 }, 1);
    // cheveux en petites boucles sur le haut de la tête et la bosse du crâne
    for (let lat = 25; lat <= 85; lat += 15) {
      const nb = Math.max(1, Math.round(16 * Math.cos((lat * PI) / 180)));
      for (let j = 0; j < nb; j++) {
        const phi = (lat * PI) / 180, lon = (j / nb) * 2 * PI + lat;
        t.boule(0.019, cheveux, { x: 0.095 * Math.cos(phi) * Math.sin(lon), y: 0.73 + 0.105 * Math.sin(phi), z: 0.095 * Math.cos(phi) * Math.cos(lon) });
      }
    }
    // brûle-encens de bronze devant le trône
    M.statue = t
      .cylindre(0.045, 0.032, 0.045, 10, bronze, { y: 0.1025, z: 0.32 })
      .anneau(0.045, 0.008, robe, { y: 0.125, z: 0.32, rx: PI / 2 })
      .lanterne(-0.4, 0.22, 0.85)
      .lanterne(0.4, 0.22, 0.85)
      .fin();
  }

  yield;
  // Nature et grottes : un gros rocher moussu percé d'une grotte, la corde sacrée tendue devant l'entrée, un
  // filet d'eau qui en sort, des arbres et des fougères sur le dessus
  {
    const t = atelier().piece(new THREE.IcosahedronGeometry(0.44, 1), C.roche, {
      y: 0.02, sy: 0.72, sz: 0.85,
      deformer: (x, y, z) => { const k = 0.84 + 0.32 * hasard(x * 6, y * 6, z * 6); return [x * k, y * k, z * k]; },
      teinte: (x, y, z) => (y > 0.2 + 0.06 * hasard(x * 9, 1, z * 9) ? (hasard(x * 7, 2, z * 7) > 0.5 ? C.mousse : C.mousseFonce) : hasard(x * 11, y * 11, z * 11) > 0.5 ? '#8a7a64' : '#776a57'),
      nuance: 0.07,
    });
    t.ovale(0.15, '#241d18', { y: 0.1, z: 0.32, sx: 0.95, sy: 1.05, sz: 0.35 }, 12)
      .ovale(0.11, '#120e0b', { y: 0.09, z: 0.345, sx: 0.9, sy: 0.95, sz: 0.25, trait: false }, 10)
      .shimenawa([[-0.16, 0.24, 0.33], [0, 0.21, 0.4], [0.16, 0.24, 0.33]], 0.014, [[-0.07, 0.205, 0.39], [0.07, 0.205, 0.39]])
      .parcelle(bosses(0.11, 0.2, 3), 0.008, C.eau, { x: 0.02, z: 0.44, bas: -0.03 })
      .lignesEau(bosses(0.11, 0.2, 3), 0.008, { x: 0.02, z: 0.44, fs: [0.6] });
    for (const [x, z, r] of [[0.22, 0.36, 0.05], [-0.24, 0.34, 0.06], [0.33, 0.2, 0.04]]) t.rocher(x, 0.02, z, r, C.pierre3);
    M.cave = t.cedre(-0.1, -0.1, 0.28, C.pinVert, null, 0.26).arbre(0.16, -0.05, 0.24, [C.mousse, C.feuillage], { y: 0.24 }).fin();
  }

  yield;
  // Point de vue : une colline, le pavillon d'observation (azumaya) au toit en pyramide, son banc, la longue-vue
  // et la barrière au bord, des marches de pierre et un pin
  {
    const t = atelier().piece(new THREE.SphereGeometry(0.47, 18, 7, 0, 2 * PI, 0, PI / 2), C.herbe, {
      y: -0.12, sy: 0.7,
      deformer: (x, y, z) => { const k = 1 + 0.08 * Math.sin(Math.atan2(x, z) * 3 + 2); return [x * k, y, z * k]; },
      teinte: (x, y, z) => (hasard(x * 9, y * 9, z * 9) > 0.5 ? C.herbe : C.mousse),
    });
    const sol = 0.2;
    t.cylindre(0.17, 0.18, 0.04, 8, C.pierre2, { x: -0.04, y: sol - 0.005, z: -0.06 });
    for (const [x, z] of [[-0.15, -0.17], [0.07, -0.17], [-0.15, 0.05], [0.07, 0.05]]) t.cylindre(0.012, 0.014, 0.2, 6, C.boisFonce, { x, y: sol + 0.11, z });
    t.boite(0.16, 0.015, 0.05, C.bois, { x: -0.04, y: sol + 0.06, z: -0.12 })
      .toitJapon(0.36, 0.36, 0.13, 0, { x: -0.04, y: sol + 0.2, z: -0.06, releve: 0.035, rangs: 6, epaisseur: 0.016 })
      .boule(0.018, C.or, { x: -0.04, y: sol + 0.345, z: -0.06 }, 1)
      // la longue-vue sur son pied, au bord
      .cylindre(0.008, 0.01, 0.1, 6, C.faitage, { x: 0.22, y: sol - 0.03 + 0.05, z: 0.16 })
      .cylindre(0.014, 0.018, 0.09, 8, C.faitage, { x: 0.22, y: sol + 0.04, z: 0.18, rx: 1.2 });
    for (let k = -2; k <= 2; k++) t.boite(0.01, 0.06, 0.01, C.bois, { x: 0.06 + k * 0.07, y: 0.17, z: 0.28 - Math.abs(k) * 0.02 });
    t.piece(new THREE.BoxGeometry(0.3, 0.01, 0.01, 6, 1, 1), C.bois, { x: 0.06, y: 0.195, z: 0.26, deformer: (x, y, z) => [x, y, z + 0.02 - 0.02 * (Math.abs(x) / 0.14) * 2 + 0.02] });
    for (const [z, y] of [[0.42, 0.0], [0.36, 0.05], [0.3, 0.1]]) t.boite(0.1, 0.03, 0.06, C.pierre2, { x: -0.22, y, z });
    M.viewpoint = t.pinJapon(-0.3, -0.12, 0.7, 1).fin();
  }

  yield;
  // Fête : la tour de tambour (yagura) drapée de rouge et blanc, son grand tambour, et les guirlandes de
  // lanternes de papier tendues jusqu'aux mâts
  {
    const t = atelier().parcelle(bosses(0.48, 0.05, 12), 0.003, '#c9b48a', { teinte: (x, y, z) => (hasard(x * 12, 1, z * 12) > 0.5 ? '#c9b48a' : '#bfa97c') });
    for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) t.cylindre(0.016, 0.02, 0.5, 6, C.bois, { x, y: 0.22, z });
    // le rideau rouge et blanc (kōhaku) autour du bas
    const rayures = (cx, cy, cz) => (Math.floor((cx + cz) * 30 + 100) % 2 ? C.rouge : C.blanc);
    for (const [x, z, ry] of [[0, 0.142, 0], [0, -0.142, 0], [0.142, 0, PI / 2], [-0.142, 0, PI / 2]]) {
      t.piece(new THREE.BoxGeometry(0.28, 0.2, 0.008, 10, 1, 1), C.rouge, { x, y: 0.2, z, ry, teinte: rayures, nuance: 0.02 });
    }
    t.boite(0.36, 0.03, 0.36, C.bois, { y: 0.32 });
    for (const [x, z, l, ry] of [[0, 0.17, 0.34, 0], [0, -0.17, 0.34, 0], [0.17, 0, 0.34, PI / 2], [-0.17, 0, 0.34, PI / 2]]) t.boite(l, 0.012, 0.012, C.laque, { x, y: 0.39, z, ry });
    t.cylindre(0.07, 0.07, 0.1, 14, C.bois2, { y: 0.41, rx: PI / 2 })
      .cylindre(0.064, 0.064, 0.104, 14, '#e8dcc0', { y: 0.41, rx: PI / 2, sy: 1 })
      .cylindre(0.07, 0.07, 0.07, 14, C.bois2, { y: 0.41, rx: PI / 2 })
      .toitJapon(0.38, 0.38, 0.08, 0.15, { y: 0.5, releve: 0.03, rangs: 6, epaisseur: 0.016 });
    // les guirlandes de lanternes, du haut de la tour jusqu'aux quatre mâts
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const mx = sx * 0.4, mz = sz * 0.34;
      t.cylindre(0.01, 0.012, 0.5, 5, C.bois, { x: mx, y: 0.23, z: mz });
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const f = k / 6;
        pts.push([sx * 0.14 + (mx - sx * 0.14) * f, 0.46 - 0.1 * f - 0.08 * Math.sin(PI * f), sz * 0.14 + (mz - sz * 0.14) * f]);
      }
      t.tube(pts, 0.004, C.noir, { pas: 12, cotes: 4, trait: false });
      for (const f of [0.25, 0.5, 0.75]) {
        const [x, y, z] = [sx * 0.14 + (mx - sx * 0.14) * f, 0.46 - 0.1 * f - 0.08 * Math.sin(PI * f), sz * 0.14 + (mz - sz * 0.14) * f];
        t.chochin(x, y - 0.045, z, 1, f === 0.5 ? C.blanc : C.rouge);
      }
    }
    M.festival = t.fin();
  }

  yield;
  // Train : une locomotive à vapeur noire et son tender sur la voie (ballast, traverses, rails), roues aux
  // jantes blanches, bielles, fanal, et son panache de fumée
  {
    const t = atelier().boite(0.94, 0.05, 0.24, '#8e8676', { y: -0.01, teinte: (x, y, z) => (hasard(x * 30, y, z * 30) > 0.5 ? '#8e8676' : '#7d7566'), nuance: 0.06 });
    for (let x = -0.43; x <= 0.44; x += 0.072) t.boite(0.035, 0.016, 0.2, C.boisFonce, { x, y: 0.022 });
    for (const z of [-0.065, 0.065]) t.boite(0.94, 0.018, 0.016, C.grisFonce, { y: 0.039, z });
    const noir = '#2f2d2e';
    // les roues : trois grandes motrices, une petite à l'avant, de chaque côté
    for (const z of [-0.08, 0.08]) {
      for (const x of [-0.12, 0.02, 0.16]) {
        t.cylindre(0.062, 0.062, 0.02, 14, noir, { x, y: 0.1, z, rx: PI / 2 })
          .anneau(0.056, 0.006, C.blanc, { x, y: 0.1, z: z + Math.sign(z) * 0.011, trait: false });
      }
      t.cylindre(0.035, 0.035, 0.02, 10, noir, { x: 0.3, y: 0.075, z, rx: PI / 2 })
        .boite(0.3, 0.012, 0.008, '#9a9890', { x: 0.02, y: 0.1, z: z + Math.sign(z) * 0.016 });
    }
    t.boite(0.66, 0.035, 0.17, noir, { x: 0.04, y: 0.17 })
      .boite(0.66, 0.012, 0.18, C.rouge, { x: 0.04, y: 0.15 })
      .cylindre(0.08, 0.08, 0.4, 14, noir, { x: 0.1, y: 0.26, rz: PI / 2 })
      .cylindre(0.084, 0.084, 0.06, 14, '#262425', { x: 0.31, y: 0.26, rz: PI / 2 })
      .cylindre(0.05, 0.05, 0.01, 12, '#3a3838', { x: 0.342, y: 0.26, rz: PI / 2 })
      .boule(0.016, C.verre, { x: 0.345, y: 0.33 }, 1)
      .boite(0.03, 0.04, 0.2, C.rouge, { x: 0.37, y: 0.12 });
    for (const x of [-0.02, 0.12, 0.24]) t.anneau(0.081, 0.004, C.or, { x, y: 0.26, ry: PI / 2, trait: false });
    t.cylindre(0.025, 0.03, 0.09, 10, noir, { x: 0.27, y: 0.37 })
      .cylindre(0.034, 0.028, 0.02, 10, noir, { x: 0.27, y: 0.42 })
      .dome(0.04, noir, { x: 0.14, y: 0.33 })
      .dome(0.032, noir, { x: 0.04, y: 0.33 })
      // la cabine et ses fenêtres
      .boite(0.15, 0.2, 0.19, noir, { x: -0.2, y: 0.28 })
      .boite(0.17, 0.018, 0.21, '#3a3838', { x: -0.2, y: 0.39 })
      .boite(0.05, 0.05, 0.004, C.verre, { x: -0.2, y: 0.32, z: 0.097, trait: false })
      .boite(0.05, 0.05, 0.004, C.verre, { x: -0.2, y: 0.32, z: -0.097, trait: false })
      // le tender et son charbon
      .boite(0.22, 0.14, 0.18, noir, { x: -0.39, y: 0.21 })
      .boite(0.18, 0.03, 0.15, '#1e1c1d', { x: -0.39, y: 0.29, teinte: (x, y, z) => (hasard(x * 40, y, z * 40) > 0.5 ? '#1e1c1d' : '#2c2a2b') });
    for (const x of [-0.45, -0.33]) for (const z of [-0.08, 0.08]) t.cylindre(0.035, 0.035, 0.02, 10, noir, { x, y: 0.075, z, rx: PI / 2 });
    for (const [x, y, z, r] of [[0.27, 0.5, 0, 0.05], [0.2, 0.58, 0.01, 0.065], [0.1, 0.65, -0.01, 0.075]]) t.boule(r, C.fumee, { x, y, z }, 1);
    M.train = t.fin();
  }

  yield;
  // Neige : une hutte de neige (kamakura) éclairée de l'intérieur, un bonhomme de neige à seau rouge, des cèdres
  // chargés de neige et une lanterne de pierre coiffée de neige
  {
    const t = atelier().parcelle(bosses(0.48, 0.06, 13), 0.01, C.neige, { bord: '#e6e1d6', teinte: (x, y, z) => (hasard(x * 10, 1, z * 10) > 0.5 ? C.neige : '#e9e6e0') });
    t.dome(0.25, C.neige, { x: -0.06, y: 0.0, z: -0.04, sy: 0.85 })
      .ovale(0.075, '#3a2a20', { x: -0.06, y: 0.07, z: 0.17, sx: 1, sy: 1.15, sz: 0.4 }, 10)
      .ovale(0.055, '#e9a24a', { x: -0.06, y: 0.065, z: 0.185, sx: 1, sy: 1.1, sz: 0.25, trait: false, sorte: 'lumiere' }, 10)
      // le bonhomme de neige
      .boule(0.07, C.neige, { x: 0.26, y: 0.07, z: 0.2 }, 1)
      .boule(0.05, C.neige, { x: 0.26, y: 0.17, z: 0.2 }, 1)
      .cylindre(0.03, 0.036, 0.04, 8, C.rouge, { x: 0.26, y: 0.23, z: 0.2, rz: 0.15 })
      .boule(0.008, C.noir, { x: 0.245, y: 0.18, z: 0.247 }, 0)
      .boule(0.008, C.noir, { x: 0.275, y: 0.18, z: 0.247 }, 0)
      .cedre(0.3, -0.22, 0.62, C.pinVert, C.neige)
      .cedre(-0.36, 0.18, 0.4, C.mousseFonce, C.neige)
      .lanterne(0.06, 0.36, 0.8)
      .cylindre(0.03, 0.07, 0.025, 8, C.neige, { x: 0.06, y: 0.235, z: 0.36 });
    M.snow = t.fin();
  }

  yield;
  // Parc à thème : une grande roue aux nacelles de couleurs, sur ses pieds en A, et un manège à toit rayé
  {
    const t = atelier().parcelle(bosses(0.48, 0.05, 14), 0.003, '#bdb39f', { teinte: (x, y, z) => (hasard(x * 12, 1, z * 12) > 0.5 ? '#bdb39f' : '#b2a893') });
    const cx = 0.08, cz = -0.12, cy = 0.5, R = 0.34;
    for (const z of [-0.06, 0.06]) {
      t.baton([cx - 0.18, -0.02, cz + z * 1.6], [cx, cy, cz + z], 0.014, C.blanc, 6)
        .baton([cx + 0.18, -0.02, cz + z * 1.6], [cx, cy, cz + z], 0.014, C.blanc, 6)
        .anneau(R, 0.01, C.blanc, { x: cx, y: cy, z: cz + z })
        .anneau(R * 0.55, 0.006, C.blanc, { x: cx, y: cy, z: cz + z });
      for (let i = 0; i < 12; i++) t.boite(0.006, R, 0.006, C.blanc, { x: cx + (R / 2) * Math.sin((i * PI) / 6), y: cy + (R / 2) * Math.cos((i * PI) / 6), z: cz + z, rz: -(i * PI) / 6, trait: false });
    }
    t.cylindre(0.03, 0.03, 0.15, 10, C.grisFonce, { x: cx, y: cy, z: cz, rx: PI / 2 });
    const teintes = [C.rouge, C.ocre, '#3e5a74', C.mousse, '#c96b8f', '#e3b86c'];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * 2 * PI, x = cx + R * Math.sin(ang), y = cy + R * Math.cos(ang) - 0.045;
      t.boite(0.05, 0.045, 0.06, teintes[i % 6], { x, y, z: cz })
        .boite(0.058, 0.01, 0.068, C.blanc, { x, y: y + 0.027, z: cz });
    }
    // le manège
    const mx = -0.26, mz = 0.22;
    t.cylindre(0.15, 0.16, 0.04, 16, C.blanc, { x: mx, y: 0.0, z: mz });
    for (let i = 0; i < 8; i++) t.cylindre(0.006, 0.006, 0.14, 5, C.or, { x: mx + 0.12 * Math.sin((i * PI) / 4), y: 0.09, z: mz + 0.12 * Math.cos((i * PI) / 4) });
    for (let i = 0; i < 6; i++) t.boite(0.02, 0.035, 0.05, teintes[i], { x: mx + 0.1 * Math.sin((i * PI) / 3), y: 0.08, z: mz + 0.1 * Math.cos((i * PI) / 3), ry: (i * PI) / 3 });
    M.themepark = t.cylindre(0.035, 0.035, 0.14, 8, C.laque, { x: mx, y: 0.09, z: mz })
      .piece(new THREE.ConeGeometry(0.17, 0.1, 16), C.rouge, { x: mx, y: 0.21, z: mz, teinte: (x, y, z) => (Math.floor(Math.atan2(x - mx, z - mz) * 2.55 + 10) % 2 ? C.rouge : C.blanc) })
      .cylindre(0.003, 0.003, 0.07, 4, C.noir, { x: mx, y: 0.29, z: mz })
      .boite(0.04, 0.025, 0.003, C.ocre, { x: mx + 0.02, y: 0.31, z: mz, trait: false })
      .fin();
  }

  yield;
  // Nourriture : une échoppe de rue (yatai) en bois sur ses roues, son rideau indigo (noren), sa lanterne rouge,
  // sa marmite fumante, ses bols et deux tabourets
  {
    const t = atelier().parcelle(bosses(0.44, 0.06, 15), 0.003, '#c9b48a', { teinte: (x, y, z) => (hasard(x * 12, 1, z * 12) > 0.5 ? '#c9b48a' : '#bfa97c') });
    t.boite(0.46, 0.22, 0.26, C.bois, { y: 0.14 })
      .piece(new THREE.BoxGeometry(0.44, 0.18, 0.004, 11, 1, 1), C.bois2, { y: 0.14, z: 0.132, trait: false, teinte: (x) => (Math.floor(x * 50 + 100) % 2 ? C.bois2 : C.bois) })
      .boite(0.52, 0.025, 0.36, C.boisFonce, { y: 0.26, z: 0.03 });
    for (const x of [-0.13, 0.13]) {
      t.cylindre(0.085, 0.085, 0.025, 14, C.boisFonce, { x, y: 0.085, z: 0.145, rx: PI / 2 })
        .cylindre(0.02, 0.02, 0.03, 8, C.bois, { x, y: 0.085, z: 0.15, rx: PI / 2 });
    }
    for (const [x, z] of [[-0.24, -0.12], [0.24, -0.12], [-0.24, 0.18], [0.24, 0.18]]) t.cylindre(0.011, 0.011, 0.26, 5, C.boisFonce, { x, y: 0.4, z });
    t.pignon(0.58, 0.1, 0.42, C.tuile, { y: 0.53, z: 0.03 })
      // le noren indigo, fendu en bandes, avec son motif blanc
      .piece(new THREE.BoxGeometry(0.46, 0.09, 0.006, 5, 1, 1), '#3e5a74', { y: 0.47, z: 0.19, teinte: (x) => (Math.floor(x * 10.9 + 100) % 2 ? '#3e5a74' : '#35506a') })
      .boite(0.05, 0.05, 0.008, C.papier, { y: 0.47, z: 0.19, trait: false })
      .chochin(0.29, 0.42, 0.19, 1.3, C.rouge)
      // marmite fumante et bols sur le comptoir
      .cylindre(0.05, 0.045, 0.06, 12, C.grisFonce, { x: -0.1, y: 0.3, z: 0.05 })
      .boule(0.04, C.fumee, { x: -0.1, y: 0.37, z: 0.05, trait: false }, 1)
      .boule(0.05, '#e9e4da', { x: -0.08, y: 0.44, z: 0.06, trait: false }, 1)
      .cylindre(0.028, 0.018, 0.022, 10, C.rouge, { x: 0.08, y: 0.282, z: 0.12 })
      .cylindre(0.028, 0.018, 0.022, 10, C.platre, { x: 0.15, y: 0.282, z: 0.1 });
    for (const x of [-0.08, 0.1]) t.cylindre(0.04, 0.04, 0.1, 10, C.bois, { x, y: 0.05, z: 0.32 });
    M.food = t.fin();
  }

  yield;
  // Site historique : une grande porte de bois sous son toit de tuiles, ses vantaux cloutés, entre deux murs
  // blancs aux carreaux de « peau de mer » (namako) ; un pin derrière et une lanterne
  {
    const t = atelier().parcelle(bosses(0.47, 0.05, 16), 0.003, '#d2c6a8', { teinte: (x, y, z) => (hasard(x * 12, 1, z * 12) > 0.5 ? '#d2c6a8' : '#c8bb9b') });
    for (const x of [-0.17, 0.17]) {
      t.boite(0.06, 0.56, 0.06, C.boisFonce, { x, y: 0.26 })
        .cylindre(0.045, 0.05, 0.04, 8, C.pierre2, { x, y: 0.0 });
    }
    for (const x of [-0.17, 0.17]) t.boite(0.04, 0.5, 0.04, C.boisFonce, { x, y: 0.23, z: -0.14 });
    for (const x of [-0.075, 0.075]) {
      t.boite(0.145, 0.42, 0.025, '#4a3322', { x, y: 0.21 });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) t.boule(0.007, C.or, { x: x - 0.04 + i * 0.04, y: 0.08 + j * 0.09, z: 0.015, trait: false }, 0);
    }
    t.boite(0.42, 0.045, 0.07, C.boisFonce, { y: 0.47 })
      .boite(0.42, 0.04, 0.24, C.boisFonce, { y: 0.53, z: -0.07 })
      .toitJapon(0.66, 0.42, 0.11, 0.3, { y: 0.55, z: -0.07, releve: 0.04, rangs: 10 })
      .pignon(0.26, 0.08, 0.13, C.tuile, { y: 0.66, z: -0.07 })
      .boite(0.3, 0.025, 0.035, C.faitage, { y: 0.745, z: -0.07 })
      .boite(0.035, 0.05, 0.04, C.faitage, { x: -0.155, y: 0.765, z: -0.07 })
      .boite(0.035, 0.05, 0.04, C.faitage, { x: 0.155, y: 0.765, z: -0.07 });
    // les murs blancs à carreaux de « peau de mer », sur leur soubassement de pierre, et leur chaperon de tuiles
    for (const s of [-1, 1]) {
      const x = s * 0.33;
      t.boite(0.26, 0.06, 0.08, C.pierre2, { x, y: 0.01 })
        .piece(new THREE.BoxGeometry(0.24, 0.12, 0.07, 8, 4, 1), C.platre, {
          x, y: 0.1,
          teinte: (cx, cy, cz) => (cy < 0.12 && (Math.floor((cx + cy) * 40 + 100) % 3 === 0 || Math.floor((cx - cy) * 40 + 100) % 3 === 0) ? '#6e6a63' : C.platre),
        })
        .boite(0.24, 0.07, 0.07, C.platre, { x, y: 0.195 })
        .pignon(0.27, 0.05, 0.12, C.tuile, { x, y: 0.23 });
    }
    M.museum = t.pinJapon(-0.3, -0.32, 0.9, 1).lanterne(0.36, 0.28, 0.85).fin();
  }

  yield;
  // Hôtel : une auberge traditionnelle (ryokan) à étage, murs blancs et colombages, balcon de bois, toits de
  // tuiles aux coins relevés, rideau d'entrée et lanternes ; un petit jardin
  {
    const t = atelier().parcelle(bosses(0.48, 0.05, 17), 0.003, '#d2c6a8', { teinte: (x, y, z) => (hasard(x * 12, 1, z * 12) > 0.5 ? '#d2c6a8' : '#c8bb9b') });
    t.boite(0.62, 0.06, 0.4, C.pierre2, { y: 0.0, z: -0.08 })
      .boite(0.58, 0.18, 0.36, C.platre, { y: 0.12, z: -0.08 });
    for (const x of [-0.28, -0.14, 0, 0.14, 0.28]) t.boite(0.018, 0.18, 0.37, C.boisFonce, { x, y: 0.12, z: -0.08 });
    t.boite(0.6, 0.02, 0.38, C.boisFonce, { y: 0.21, z: -0.08 })
      .piece(new THREE.BoxGeometry(0.2, 0.08, 0.004, 8, 3, 1), C.bois, { x: -0.18, y: 0.12, z: 0.102, trait: false, teinte: (cx, cy) => ((Math.floor(cx * 40 + 100) + Math.floor(cy * 37 + 100)) % 2 ? '#6a4a30' : '#a07a52') })
      .piece(new THREE.BoxGeometry(0.1, 0.07, 0.006, 3, 1, 1), '#3e5a74', { x: 0.1, y: 0.15, z: 0.104, teinte: (x) => (Math.floor(x * 30 + 100) % 2 ? '#3e5a74' : '#35506a') })
      .chochin(0.025, 0.14, 0.12, 1, C.rouge)
      .chochin(0.175, 0.14, 0.12, 1, C.rouge)
      .toitJapon(0.74, 0.5, 0.06, 0.78, { y: 0.215, z: -0.08, releve: 0.03, rangs: 14 })
      .boite(0.52, 0.15, 0.3, C.bois, { y: 0.34, z: -0.1 })
      .piece(new THREE.BoxGeometry(0.44, 0.08, 0.004, 14, 3, 1), C.bois, { y: 0.35, z: 0.052, trait: false, teinte: (cx, cy) => ((Math.floor(cx * 32 + 100) + Math.floor(cy * 37 + 100)) % 2 ? '#6a4a30' : '#e8dcc0') })
      // le balcon et sa balustrade
      .boite(0.54, 0.012, 0.06, C.boisFonce, { y: 0.28, z: 0.08 })
      .boite(0.54, 0.01, 0.01, C.boisFonce, { y: 0.33, z: 0.105 });
    for (let x = -0.25; x <= 0.251; x += 0.05) t.boite(0.008, 0.05, 0.008, C.boisFonce, { x, y: 0.305, z: 0.105 });
    M.hotel = t.toitJapon(0.66, 0.46, 0.13, 0.45, { y: 0.415, z: -0.1, releve: 0.04, rangs: 14 })
      .pignon(0.3, 0.08, 0.2, C.tuile, { y: 0.545, z: -0.1 })
      .boite(0.32, 0.022, 0.03, C.faitage, { y: 0.63, z: -0.1 })
      .pinJapon(0.36, 0.3, 0.7, -1)
      .rocher(-0.32, 0.02, 0.32, 0.05, C.pierre3)
      .lanterne(-0.22, 0.34, 0.75)
      .fin();
  }

  yield;
  // Église : une église de briques comme celles de Nagasaki (Kuroshima, Ōura), sa nef, son clocher à flèche
  // octogonale et sa croix, ses fenêtres en ogive et sa rosace
  {
    const t = atelier().parcelle(bosses(0.47, 0.05, 18), 0.003, C.herbe, { teinte: (x, y, z) => (hasard(x * 9, 1, z * 9) > 0.5 ? C.herbe : C.mousse) });
    const briques = (cx, cy, cz) => (Math.floor(cy * 45) % 2 ? C.brique : C.briqueClaire);
    t.piece(new THREE.BoxGeometry(0.32, 0.3, 0.52, 4, 12, 6), C.brique, { y: 0.13, z: -0.08, teinte: briques })
      .pignon(0.6, 0.15, 0.38, C.faitage, { y: 0.28, z: -0.08, ry: PI / 2 })
      .pignon(0.012, 0.13, 0.3, C.brique, { y: 0.28, z: 0.17, ry: PI / 2, teinte: briques });
    for (const z of [-0.26, -0.12, 0.02]) {
      for (const s of [-1, 1]) {
        t.boite(0.008, 0.11, 0.045, '#3f4a4f', { x: s * 0.162, y: 0.15, z, trait: false })
          .cylindre(0.0225, 0.0225, 0.008, 8, '#3f4a4f', { x: s * 0.162, y: 0.205, z, rz: PI / 2, trait: false });
      }
    }
    // le clocher à l'avant
    t.piece(new THREE.BoxGeometry(0.17, 0.5, 0.17, 3, 18, 3), C.brique, { y: 0.23, z: 0.25, teinte: briques })
      .boite(0.06, 0.12, 0.01, C.boisFonce, { y: 0.06, z: 0.337, trait: false })
      .cylindre(0.035, 0.035, 0.008, 12, '#3f4a4f', { y: 0.3, z: 0.337, rx: PI / 2, trait: false })
      .boite(0.04, 0.06, 0.01, '#3f4a4f', { y: 0.41, z: 0.337, trait: false })
      .boite(0.19, 0.025, 0.19, C.pierre2, { y: 0.49, z: 0.25 })
      .cylindre(0.002, 0.11, 0.24, 8, '#5f7a6a', { y: 0.62, z: 0.25 })
      .boite(0.012, 0.11, 0.012, C.or, { y: 0.78, z: 0.25 })
      .boite(0.06, 0.012, 0.012, C.or, { y: 0.8, z: 0.25 });
    M.church = t.cedre(-0.34, -0.2, 0.45).cedre(0.34, -0.28, 0.38, C.mousseFonce).fin();
  }

  yield;
  // Par défaut (icône inconnue, emoji…) : une stèle de pierre gravée sur son socle, des offrandes de fleurs,
  // deux petites lanternes et un pin
  {
    const t = atelier().parcelle(bosses(0.42, 0.05, 19), 0.003, '#d2c6a8', { teinte: (x, y, z) => (hasard(x * 12, 1, z * 12) > 0.5 ? '#d2c6a8' : '#c8bb9b') });
    t.boite(0.36, 0.08, 0.24, C.pierre3, { y: 0.0 })
      .boite(0.28, 0.06, 0.18, C.pierre2, { y: 0.07 })
      .boite(0.18, 0.42, 0.075, '#8d887d', { y: 0.31 })
      .cylindre(0.09, 0.09, 0.075, 14, '#8d887d', { y: 0.52, rx: PI / 2 });
    for (const [x, h] of [[-0.035, 0.26], [0, 0.3], [0.035, 0.22]]) t.boite(0.012, h, 0.006, '#4f4a43', { x, y: 0.39 - h / 2 + 0.06, z: 0.04, trait: false });
    for (const s of [-1, 1]) {
      t.cylindre(0.018, 0.015, 0.05, 8, C.pierre2, { x: s * 0.1, y: 0.125, z: 0.07 });
      for (let k = 0; k < 3; k++) t.boule(0.012, k % 2 ? '#e7a4b6' : C.ocre, { x: s * 0.1 + 0.01 * (k - 1), y: 0.16 + 0.006 * k, z: 0.07 }, 0);
    }
    M.stele = t.lanterne(-0.3, 0.12, 0.7).lanterne(0.3, 0.12, 0.7).pinJapon(0.2, -0.3, 0.75, -1).fin();
  }

  return M;
}

/** Tous les modèles d'un coup (la galerie modeles.html). */
export function fabriquerModeles(THREE) {
  const fabrique = fabriquerPeuAPeu(THREE);
  let etape;
  do etape = fabrique.next(); while (!etape.done);
  return etape.value;
}

/**
 * Le bateau de la mer vivante : un bezaisen (« kitamae-bune ») de l'époque Edo, avec sa grande voile carrée
 * à bandes, sa proue en lame et ses bordages hauts. Proue vers +z, ligne de flottaison à y = 0 (la coque
 * descend un peu dessous : la mer la cache). Environ 1,15 de haut et 1,15 de long.
 */
export function fabriquerBateau(THREE) {
  const a = ateliers(THREE)();
  const PI = Math.PI;

  // Coque : le profil de côté (longueur, hauteur), épaissi sur la largeur, puis affiné vers la proue et la quille
  const profil = new THREE.Shape([
    [-0.48, -0.06], [0.3, -0.06], [0.5, 0.1], [0.62, 0.34], [0.55, 0.36], [0.44, 0.19],
    [-0.28, 0.16], [-0.4, 0.24], [-0.54, 0.27], [-0.52, 0.12],
  ].map(([u, v]) => new THREE.Vector2(u, v)));
  const largeur = 0.3;
  const coque = new THREE.ExtrudeGeometry(profil, { depth: largeur, bevelEnabled: false });
  coque.translate(0, 0, -largeur / 2);
  coque.rotateY(-PI / 2); // longueur → z, largeur → x
  const pos = coque.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    pos.setX(i, pos.getX(i) * (1 - 0.88 * lisse(0.22, 0.6, z)) * (1 - 0.22 * lisse(-0.3, -0.52, z)) * (0.55 + 0.45 * lisse(-0.06, 0.1, y)));
  }
  a.piece(coque, '#7a5232');

  // Bordages hauts (kakitatsu) le long du pont, avec leur lisse sombre ; la cabine à l'arrière ; le gouvernail
  for (const cote of [-1, 1]) {
    a.boite(0.018, 0.08, 0.62, '#a07450', { x: cote * 0.136, y: 0.2, z: -0.06 });
    a.boite(0.026, 0.018, 0.64, '#3a2a1c', { x: cote * 0.136, y: 0.245, z: -0.06 });
  }
  a.boite(0.24, 0.09, 0.19, '#8a6240', { y: 0.29, z: -0.38 })
    .pignon(0.27, 0.05, 0.22, '#4a4a4f', { y: 0.335, z: -0.38, ry: PI / 2 })
    .boite(0.03, 0.26, 0.12, C.boisFonce, { y: 0.05, z: -0.56, rx: 0.15 });

  // Mât, vergues et la grande voile carrée en bandes de toile, gonflée vers l'avant
  a.cylindre(0.018, 0.024, 0.98, 6, C.boisFonce, { y: 0.65, z: 0.02 })
    .baton([-0.38, 1.06, 0.06], [0.38, 1.06, 0.06], 0.016, C.boisFonce, 6)
    .baton([-0.36, 0.42, 0.08], [0.36, 0.42, 0.08], 0.012, C.boisFonce, 6);
  const voileZ = (x, y) => 0.07 + 0.06 * Math.cos((x / 0.36) * (PI / 2)) + 0.03 * Math.sin((PI * (y - 0.43)) / 0.62);
  /** Une bande de voile entre x0 et x1, vue des deux côtés (une face de chaque sens). */
  function bande(x0, x1, y0, y1, c, zDe = voileZ) {
    const tri = [];
    const n = 3;
    for (let k = 0; k < n; k++) {
      const ya = y0 + ((y1 - y0) * k) / n, yb = y0 + ((y1 - y0) * (k + 1)) / n;
      const A = [x0, ya, zDe(x0, ya)], B = [x1, ya, zDe(x1, ya)], Cc = [x1, yb, zDe(x1, yb)], D = [x0, yb, zDe(x0, yb)];
      tri.push(A, B, Cc, A, Cc, D, A, Cc, B, A, D, Cc);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
    a.piece(g, c);
  }
  for (let i = 0; i < 6; i++) bande(-0.36 + i * 0.12, -0.24 + i * 0.12, 0.43, 1.05, i % 2 ? '#e3d3ae' : '#f4ecd8');
  // le blason de l'armateur (un cercle et un trait), devant et derrière la voile
  for (const sens of [1, -1]) {
    const z = voileZ(0, 0.76) + sens * 0.008;
    a.piece(new THREE.CylinderGeometry(0.068, 0.068, 0.004, 14), '#35251a', { y: 0.76, z, rx: PI / 2 })
      .boite(0.1, 0.022, 0.004, '#f4ecd8', { y: 0.76, z: z + sens * 0.004 });
  }

  // Petite voile de proue (yaho) sur son mât penché, et la flamme rouge en haut du mât
  a.baton([0, 0.18, 0.4], [0, 0.62, 0.6], 0.01, C.boisFonce, 5);
  bande(-0.1, 0.1, 0.36, 0.56, '#f4ecd8', (x, y) => 0.48 + (y - 0.36) * 0.45);
  const flamme = new THREE.BufferGeometry();
  const F = [[0, 1.13, 0.02], [0, 1.05, 0.02], [0, 1.09, 0.24]];
  flamme.setAttribute('position', new THREE.Float32BufferAttribute([...F[0], ...F[1], ...F[2], ...F[0], ...F[2], ...F[1]], 3));
  a.piece(flamme, C.rouge);

  // Deux lanternes de papier, à la poupe sous l'auvent de la cabine et à la proue, et les fenêtres de la cabine :
  // elles s'allument la nuit (mer.js, LANTERNES_BATEAU)
  a.chochin(0, 0.29, -0.52, 2.2)
    .chochin(0, 0.36, 0.5, 1.8);
  for (const cote of [-1, 1]) a.boite(0.004, 0.035, 0.07, C.verre, { x: cote * 0.122, y: 0.29, z: -0.38, trait: false });

  return a.fin(0, false);
}

/** Où pendent les lanternes d'un bateau (unités du modèle) : le halo de chacune, la nuit. */
export const LANTERNES_BATEAU = [[0, 0.29, -0.52], [0, 0.36, 0.5]];
