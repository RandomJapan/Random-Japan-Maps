// ================================================================
//  L'arrivée au lieu (2026-12-13, le propriétaire : « les personnages peuvent atterrir à côté du lieu avec le drapeau de leur
//  pseudo ») : le même voyageur qu'au guichet descend sous une ombrelle de papier rouge, se pose à côté du lieu, plante son
//  drapeau (sa photo et son pseudo), puis saute de joie et salue. Une petite toile 3D à lui, posée sur la carte par un repère
//  (Marker) de MapLibre : elle suit donc le terrain et l'orbite de la caméra.
//  Le même atelier dessine les portraits de ceux qui n'ont pas de photo de profil.
//
//  creerArrivee(maplibregl, map, scene, unite) → { atterrir(voyageur, lieu, o), oter(), portrait(voyageur) → une image (data:) }
//    preparer(voyageur) : le dessine d'avance, pendant que Bunbuku parle (rien à fabriquer au moment où il tombe)
//    unite() : la taille d'une unité de la colonne en pixels ; ils sont dessinés avec les matières de scene.js (outils).
// ================================================================
import { ombrelleShanshan } from '/balade/personnages.js';

const PI = Math.PI;
const LARGE = 300, HAUT = 460, PAR_METRE = 146, SOL = 40; // la toile (unités), l'échelle, le sol au-dessus du bas
const MAIN = [-0.37, 1.16]; // la main levée (pose « drapeau »), pour une taille de 1
const MAT = 2.4; // la hauteur du mât (m)
const DESCENTE = 1.15, CHUTE = 560; // s, unités

export function creerArrivee(maplibregl, map, scene, unite) {
  const { THREE, mats, style, creerVoyageur, jeter, ctx } = scene.outils, { atelier, maillage } = ctx;
  const toile = document.createElement('canvas');
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
  rendu.setClearColor(0x000000, 0);
  const monde = new THREE.Scene();
  const soleil = new THREE.DirectionalLight('#fff1d8', 2.1);
  soleil.position.set(-4.5, 8, 6.5);
  monde.add(new THREE.HemisphereLight('#e2ecff', '#ecdcb8', 2.0), soleil);
  // une longue focale qui vise les pieds : à leur distance, PAR_METRE unités par mètre (pas de caméra « orthographique » :
  // le trait d'encre de la balade grossit avec la distance, il lui faut une vraie perspective)
  const camera = new THREE.PerspectiveCamera(), LOIN = 15, pente = 0.2; // (un peu plongeante, comme la vue)
  { const n = 1 / LOIN, l = (LARGE / PAR_METRE / 2) * n; camera.projectionMatrix.makePerspective(-l, l, ((HAUT - SOL) / PAR_METRE) * n, (-SOL / PAR_METRE) * n, 1, 40); }
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.position.set(0, Math.sin(pente) * LOIN, Math.cos(pente) * LOIN);
  camera.lookAt(0, 0, 0);

  // l'ombrelle de papier, le mât, le socle de la poussière : faits une fois
  const ombrelle = new THREE.Group();
  { const o = ombrelleShanshan(THREE, atelier); for (const k of ['toile', 'grelots', 'manche']) ombrelle.add(maillage(o[k].fin(0, false))); }
  const mat = new THREE.Group();
  mat.add(maillage(atelier().cylindre(0.026, 0.03, MAT, 8, '#c8a860', { y: MAT / 2 }).boule(0.05, '#e8b941', { y: MAT + 0.02 }, 1).fin(0, false)));
  const nuage = (couleur) => { const g = atelier().ovale(1, couleur, {}, 10).fin(0, false); return Array.from({ length: 9 }, (_, i) => { const m = maillage(g); m.visible = false; monde.add(m); return { m, a: (i / 9) * 2 * PI }; }); };
  const poussiere = nuage('#f3e6c8'), gerbe = nuage('#eef8f6');
  // sur l'eau (Aogashima, un lac) : une tarai-bune, la barque-baquet en bois de l'île de Sado, cerclée de bambou
  const PONT = 0.24, barque = maillage(atelier().cylindre(0.62, 0.54, PONT + 0.02, 22, '#b98850', { y: PONT / 2 }).cylindre(0.56, 0.56, 0.012, 22, '#7d5730', { y: PONT + 0.016 })
    .anneau(0.6, 0.04, '#c99a60', { y: PONT + 0.07, rx: PI / 2 }).anneau(0.585, 0.018, '#e0c07a', { y: 0.09, rx: PI / 2 }).fin(0, false));
  monde.add(ombrelle, mat, barque);
  let lacs = [];
  fetch('/data/eaux-japon.geojson').then((x) => x.json()).then((d) => {
    lacs = d.features.filter((f) => f.properties.t === 'lac').flatMap((f) => f.geometry.coordinates).map((anneaux) => { const X = anneaux[0].map((c) => c[0]), Y = anneaux[0].map((c) => c[1]); return { anneaux, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; });
  }).catch(() => {});
  const dansLac = (x, y) => lacs.some(({ anneaux, b }) => {
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
    let dedans = false;
    for (const l of anneaux) for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) dedans = !dedans;
    return dedans;
  });

  const pixels = () => Math.min(devicePixelRatio || 1, 2);
  function regler(w, h, trait) {
    const pr = pixels();
    rendu.setPixelRatio(pr);
    rendu.setSize(w, h, false);
    mats.ecran.value.set(w * pr, h * pr);
    mats.epaisseurs.perso.value = style.trait.perso * pr * trait;
  }

  // ================ Les portraits (la tête du voyageur sur un fond de couleur), pour qui n'a pas de photo
  const portraits = new Map(), FONDS = ['#cfe0dc', '#f3d9c9', '#e9dcae', '#d5dcc0', '#d9cfe0', '#f2cfd3'];
  const objectif = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
  function portrait(v) {
    const cle = `${v.cle} ${v.tenue || ''}`; // (sa tenue gagnée change son portrait)
    if (portraits.has(cle)) return portraits.get(cle);
    const { perso, bete, haut } = creerVoyageur(v), T = 144;
    const caches = monde.children.filter((o) => o.visible && !o.isLight);
    for (const o of caches) o.visible = false;
    perso.objet.position.set(0, 0, 0);
    perso.objet.rotation.y = 0.35;
    monde.add(perso.objet);
    perso.animer(0.016, 0, 0.5, false);
    const y = bete ? haut * 0.56 : haut * 0.755;
    objectif.position.set(0, y + 0.12, bete ? 3.7 : 2.75);
    objectif.lookAt(0, y, 0);
    const nuit = mats.lueur.value;
    mats.lueur.value = 0;
    rendu.setPixelRatio(1);
    rendu.setSize(T, T, false);
    mats.ecran.value.set(T, T);
    mats.epaisseurs.perso.value = 1.3;
    let h = 0;
    for (const c of cle) h = (h * 31 + c.codePointAt(0)) >>> 0;
    rendu.setClearColor(FONDS[h % FONDS.length], 1);
    rendu.render(monde, objectif);
    const image = toile.toDataURL('image/png');
    rendu.setClearColor(0x000000, 0);
    mats.lueur.value = nuit;
    jeter(perso.objet);
    for (const o of caches) o.visible = true;
    if (portraits.size > 80) portraits.delete(portraits.keys().next().value);
    portraits.set(cle, image);
    if (voyage) dessiner();
    return image;
  }

  // ================ L'atterrissage
  let voyage = null, pret = null; // pret : le prochain voyageur, déjà dessiné
  const cleDe = (v) => `${v.cle} ${v.bete || ''} ${v.tenue || ''}`;
  function preparer(v) {
    if (pret?.cle === cleDe(v)) return;
    if (pret) jeter(pret.perso.objet);
    pret = { cle: cleDe(v), ...creerVoyageur(v, 'drapeau') };
    // (un premier dessin, invisible : ses formes partent tout de suite vers la carte graphique)
    if (voyage) return;
    monde.add(pret.perso.objet);
    dessiner();
    pret.perso.objet.removeFromParent();
  }
  function dessiner() {
    const u = unite();
    regler(LARGE * u, HAUT * u, (HAUT * u) / 620);
    rendu.render(monde, camera);
  }
  /** Où se poser : à côté du lieu, sur la terre, au sol le plus proche du sien. Angles depuis la caméra (droite, gauche, devant). */
  function trouverPlace(l, o) {
    const u = unite(), zoom = o.zoom, parPixel = (40075016 / (512 * 2 ** zoom)) * Math.cos((l.lat * PI) / 180);
    const ici = map.queryTerrainElevation?.([l.lng, l.lat]);
    let mieux = null;
    const autres = (o.evite || []).map((a) => [a.lng, a.lat]);
    for (const [angle, d, prix] of [[106, 205, 0], [-106, 205, 8], [122, 205, 12], [-122, 205, 18], [138, 200, 26], [-138, 200, 30], [106, 260, 34], [-106, 260, 38], [114, 135, 44], [-114, 135, 48]]) {
      const az = ((o.cap + angle) * PI) / 180, m = d * u * parPixel;
      const lat = l.lat + (Math.cos(az) * m) / 111320, lng = l.lng + (Math.sin(az) * m) / (111320 * Math.cos((l.lat * PI) / 180));
      const alt = map.queryTerrainElevation?.([lng, lat]);
      const mouille = (dx, dy) => { const x = lng + (dx * u * parPixel) / (111320 * Math.cos((l.lat * PI) / 180)), y = lat + (dy * u * parPixel) / 111320, h = map.queryTerrainElevation?.([x, y]); return dansLac(x, y) || (h != null && h < 0.6); };
      const eau = mouille(0, 0), bord = !eau && [[70, 0], [-70, 0], [0, 70], [0, -70]].some(([dx, dy]) => mouille(dx, dy)); // (la mer est à 0 : on ne s'y pose, en barque, que s'il n'y a rien d'autre)
      const gene = autres.some(([x, y]) => Math.hypot((x - lng) * 111320 * Math.cos((l.lat * PI) / 180), (y - lat) * 111320) < 105 * u * parPixel); // (pas sur l'icône d'un autre lieu)
      const note = prix + (gene ? 150 : 0) + (eau ? 400 : bord ? 90 : 0) + (alt == null || ici == null ? 0 : Math.abs(alt - ici) * 0.25);
      if (!mieux || note < mieux.note) mieux = { lng, lat, note, eau, droite: angle > 0 };
    }
    return mieux;
  }
  function oter() {
    if (!voyage) return;
    cancelAnimationFrame(voyage.image);
    voyage.repere.remove();
    jeter(voyage.objet);
    voyage = null;
  }
  /** v : { cle, nom, bete } ; l : le lieu ; o : { cap, zoom (la vue à l'arrivée), evite (les autres lieux), fanion (le HTML du drapeau), auSol() } */
  function atterrir(v, l, o) {
    oter();
    preparer(v);
    const place = trouverPlace(l, o), { perso, bete } = pret, T = perso.objet.children[0].scale.x;
    pret = null;
    // il regarde vers le lieu, un peu ; à gauche du lieu, la main au drapeau est du côté du lieu : on tourne le personnage
    const sens = place.droite ? -1 : 1;
    perso.objet.rotation.y = sens * 0.32;
    monde.add(perso.objet);
    const main = bete ? [sens * 0.5, 0] : (() => { const c = Math.cos(sens * 0.32); return [MAIN[0] * T * c, MAIN[1] * T]; })();
    const element = document.createElement('div');
    const pont = place.eau ? PONT : 0, grains = place.eau ? gerbe : poussiere;
    element.className = `visa-arrivee${place.droite ? ' adroite' : ''}${place.eau ? ' eau' : ''}`;
    element.innerHTML = '<i class="visa-ombre"></i><div class="visa-descente"></div>';
    const descente = element.lastElementChild;
    descente.append(toile);
    descente.insertAdjacentHTML('beforeend', `<div class="visa-fanion" style="left:${((LARGE / 2 + main[0] * PAR_METRE) / 10).toFixed(2)}rem; bottom:${((SOL + (MAT + pont) * PAR_METRE * Math.cos(pente)) / 10).toFixed(2)}rem">${o.fanion}</div>`);
    const fanion = descente.lastElementChild, ombre = element.firstElementChild;
    const repere = new maplibregl.Marker({ element, anchor: 'bottom', offset: [0, SOL * unite()], opacityWhenCovered: '1' }).setLngLat([place.lng, place.lat]).addTo(map);
    voyage = { repere, objet: perso.objet, image: 0 };
    const moi = voyage;
    let avant = performance.now(), t = 0, pose = false, salue = false;
    // (le sol sous la pente de la caméra : la main est à la même profondeur que les pieds, rien à corriger)
    mat.position.set(main[0], pont, 0.02);
    ombrelle.position.set(bete ? 0 : main[0], (bete ? 0.55 : main[1]) + pont, 0);
    barque.visible = place.eau;
    for (const p of [...poussiere, ...gerbe]) p.m.visible = false;
    (function image(m) {
      if (voyage !== moi) return;
      moi.image = requestAnimationFrame(image);
      const dt = Math.min(0.1, Math.max(0, (m - avant) / 1000) || 0);
      avant = m || avant;
      t += dt;
      const f = Math.min(1, t / DESCENTE), reste = 1 - f, apres = t - DESCENTE;
      // il descend en se balançant, de plus en plus doucement
      const h = CHUTE * (reste * 0.55 + reste * reste * 0.45), balance = Math.sin(t * 5) * reste;
      descente.style.transform = `translate(${(balance * 4).toFixed(2)}rem, ${(-h / 10).toFixed(2)}rem) rotate(${(balance * 7).toFixed(2)}deg)`;
      ombre.style.transform = `translateX(-50%) scale(${(0.35 + 0.65 * f).toFixed(3)})`;
      ombre.style.opacity = (0.15 + 0.35 * f).toFixed(2);
      perso.animer(dt, 0, t, false);
      if (apres < 0) perso.objet.position.y = pont;
      else {
        if (!pose) { pose = true; fanion.classList.add('visible'); o.auSol?.(); }
        // les genoux plient, puis deux sauts de joie, et il salue
        const saut = apres < 0.35 ? 0 : Math.max(0, Math.sin((apres - 0.35) * 9)) * 0.22 * (apres < 0.35 + (4 * PI) / 9 ? 1 : 0);
        perso.objet.position.y = pont + saut;
        const ecrase = apres < 0.3 ? Math.sin((apres / 0.3) * PI) * 0.14 : 0;
        perso.objet.scale.set(1 + ecrase * 0.6, 1 - ecrase, 1 + ecrase * 0.6);
        if (bete) perso.objet.scale.multiplyScalar(1.25);
        if (apres > 1.9 && !salue) { salue = true; (perso.saluer || perso.sauter)?.(); }
      }
      // l'ombrelle se replie en se posant, et le mât prend sa place dans la main
      const pli = Math.min(1, Math.max(0, apres) / 0.22);
      ombrelle.visible = pli < 1;
      ombrelle.scale.set(1 - 0.85 * pli, 1 + 0.2 * pli, 1 - 0.85 * pli);
      ombrelle.rotation.set(0.1, t * 1.6, 0);
      mat.visible = apres > 0.1;
      mat.scale.y = Math.min(1, Math.max(0.01, (apres - 0.1) / 0.16));
      barque.rotation.set(Math.sin(t * 1.7) * 0.03, 0, Math.sin(t * 1.3) * 0.035);
      for (const p of grains) {
        const g = apres / 0.6;
        p.m.visible = g > 0 && g < 1;
        if (p.m.visible) { p.m.position.set(Math.cos(p.a) * (0.26 + g * 0.62), 0.04 + g * 0.14, Math.sin(p.a) * (0.2 + g * 0.4)); p.m.scale.setScalar(0.085 * Math.sin(Math.min(1, g * 0.85 + 0.15) * PI) + 0.001); }
      }
      dessiner();
    })(avant);
    return { repere, ...place };
  }
  return { preparer, atterrir, oter, portrait };
}
