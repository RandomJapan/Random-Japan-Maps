// ================================================================
//  Un Japon vivant : ce qui relie le temps du monde au jeu (2026-12-23, la V2 du propriétaire, instructions/Monde-vivant-V2). L'heure et la météo
//  (temps-vivant.js), ce qu'on en voit (vivant.js), les habitants qui se mettent à l'abri (chemins.js), le compagnon attentif, les rencontres rares (yokai.js).
//  Chargé seulement par un lieu vivant, en mode développeur, style doux (balade.js, VIVANTS). Rien de tout cela ne bloque : aucun lieu, tampon, secret ou
//  dialogue n'attend une heure ou une météo ; chaque lieu garde quelqu'un qui fait venir le soir ou le matin tout de suite.
// ================================================================
import { creerTemps, phaseDe, TEMPS, permis, lisse, tirage } from './temps-vivant.js';
import { creerLumiere, carteFlaques, creerPluie } from './vivant.js';
import { creerRefuges, trouverAbris } from './chemins.js';
import { LIEUX_VIVANTS } from './vivants.js';
import { creerFaune } from './faune.js';
import { creerParapluies } from './parapluies.js';
import { creerTirage, creerKappa } from './yokai.js';
import { ABRI_GLSL, rafale, VITESSE_RAFALE } from './styles.js';

const SAISONS_DITES = ['printemps', 'ete', 'automne', 'hiver'];
// (une rencontre rare ne recommence pas parce qu'on est passé par un autre lieu : le tirage vit autant que la page)
let TIRAGE = null;

/** La saison du monde : tous les trois jours joués, au chargement d'un lieu : les cerisiers, les verts d'été, les érables rouges, les branches d'hiver. Null : ce lieu garde la sienne. */
export function saisonDuMonde(memoire, lieu) {
  if (LIEUX_VIVANTS[lieu]?.fixe) return null;
  try { return SAISONS_DITES[Math.floor((JSON.parse(memoire.lire('baladeHeure'))?.j || 0) / 3) % 4]; } catch { return SAISONS_DITES[0]; }
}

/**
 * Rend un lieu vivant. env : { THREE, rendu, scene, camera, cam, etat, renard, params, memoire, panDe, nuit (les couleurs de la nuit du jeu), marche (la vitesse du
 * pas), ctxPerso }. Ce que le lieu déclare, lieu.vivant : { climat, lumiere : { couchant, levant, bas }, gens : [les passants qui s'abritent], abris : [{ x, z, cap,
 * qui }], curiosites : [{ x0, x1, z0, z1, vers : [[x, z]], y, rond }], kappa : { points, y, secteur }, sec(x, z, r) }.
 */
export function installerVie(M, env) {
  const { THREE, rendu, camera, scene, cam, etat, renard, params, memoire, panDe } = env, L = M.lieu, D = { ...LIEUX_VIVANTS[env.lieu], ...L.vivant }, mats = M.mats;
  const garde = (() => { try { return JSON.parse(memoire.lire('baladeHeure')) || {}; } catch { return {}; } })();
  const graine0 = Number(params.get('graine')) || (Date.now() % 2147483647);
  const T = creerTemps({ graine: graine0, heure: Number.isFinite(garde.h) ? garde.h : 9, jours: garde.j || 0, saison: M.saison, climat: D.climat }), E = T.E;
  const lumiere = creerLumiere(THREE, { jour: M.jour, nuit: { ...env.nuit, ...L.nuit }, soleil: L.soleil, brume: L.brume || [70, 1500] }, D.lumiere), R = lumiere.R;

  // ---------------------------------------------------------------- Le sol : ce que la pluie atteint, les flaques
  const fin = L.etendue.fin;
  /** La carte graphique dit, d'après les toits (ABRI_GLSL), ce que la pluie atteint, à la hauteur où l'on marche. */
  function exposer(H, mx, mz, nx, nz, pas) {
    if (!mats.abri.abri.value) return null;
    // (et ce qui est couvert à hauteur de tête : de vrais toits, sous lesquels on tient debout ; pour les abris trouvés tout seuls)
    if (!D.abris) couvert.grille = { d: rendreAbri(H.map((h) => h + 1.8), mx, mz, nx, nz, pas), nx, nz, pas };
    return rendreAbri(H, mx, mz, nx, nz, pas);
  }
  const couvert = (x, z) => { const g = couvert.grille; if (!g) return L.monde.abri(x, z, L.monde.hauteur(x, z, L.terrain(x, z) + 0.5) + 1) < Infinity; const i = Math.floor((x - fin.x0) / g.pas), j = Math.floor((z - fin.z0) / g.pas); return i >= 0 && j >= 0 && i < g.nx && j < g.nz && g.d[j * g.nx + i] < 60; };
  function rendreAbri(H, mx, mz, nx, nz, pas) {
    const h = new THREE.DataTexture(H, mx, mz, THREE.RedFormat, THREE.FloatType), cible = new THREE.WebGLRenderTarget(nx, nz, { depthBuffer: false });
    h.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { ...mats.abri, h: { value: h }, zone: { value: new THREE.Vector4(fin.x0, fin.z0, nx * pas, nz * pas) }, taille: { value: new THREE.Vector4(mx, mz, nx / 4, nz / 4) } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D h;
        uniform vec4 zone, taille;
        ${ABRI_GLSL}
        void main() {
          ivec2 i = ivec2(clamp(floor(vUv * taille.zw), vec2(0.0), taille.xy - 1.0));
          gl_FragColor = vec4(1.0 - abrite(vec3(zone.x + vUv.x * zone.z, texelFetch(h, i, 0).r + 0.15, zone.y + vUv.y * zone.w)));
        }`,
    });
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), sc = new THREE.Scene(), avant = rendu.getRenderTarget(), px = new Uint8Array(nx * nz * 4), out = new Uint8Array(nx * nz);
    plan.frustumCulled = false;
    sc.add(plan);
    rendu.setRenderTarget(cible);
    rendu.render(sc, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    rendu.readRenderTargetPixels(cible, 0, 0, nx, nz, px);
    rendu.setRenderTarget(avant);
    for (let k = 0; k < out.length; k++) out[k] = px[k * 4];
    for (const o of [h, cible, mat, plan.geometry]) o.dispose();
    return out;
  }
  const c = M.carte, debutFlaques = performance.now();
  const flaques = carteFlaques(THREE, fin, exposer, {
    graine: 1905, terrain: L.terrain, sec: D.sec,
    matiere: (x, z) => { const i = Math.round((x - c.x0) / c.pas), j = Math.round((z - c.z0) / c.pas); return i >= 0 && j >= 0 && i < c.nx && j < c.nz ? c.lire(i, j)[1] : 0; },
    hauteur: (x, z) => L.monde.hauteur(x, z),
  });
  const H = mats.humide, dureeFlaques = performance.now() - debutFlaques;
  H.flaqueCarte.value = flaques.texture;
  H.flaqueZone.value.set(...flaques.zone);
  H.flaqueTaille.value.set(...flaques.taille);
  H.refletHaut.value = M.ciel.material.uniforms.haut.value;
  H.refletHorizon.value = M.ciel.material.uniforms.horizon.value;
  H.refletSoleil.value = R.dir;

  const pluie = creerPluie(THREE, { abri: mats.abri, vent: mats.vent });
  M.groupe.add(pluie.objet);

  // ---------------------------------------------------------------- Les habitants
  const hasardGens = tirage(graine0 ^ 0x5bd1e995), hasardRencontres = tirage(graine0 ^ 0x2545f491);
  // (sans liste du lieu : ceux qui se promènent, et les bords de toits à découvert près de leur ronde ; les autres restent à leur place, on doit les trouver là)
  const gens = M.passants.filter((p) => (D.gens ? D.gens.includes(p.id) : p.etat.ronde?.length && !p.fixe)), debutAbris = performance.now();
  const abris = D.abris || trouverAbris(L.monde, gens, { terrain: L.terrain, couvert, ouvert: (x, z) => flaques.ouvert(x, z) > 0.8, eviter: [...(L.interactions || []), ...(L.tampons || []), ...M.passants.filter((p) => !gens.includes(p)).map((p) => p.etat)].filter((q) => Number.isFinite(q.x) && Number.isFinite(q.z)).map((q) => [q.x, q.z]) });
  const dureeAbris = performance.now() - debutAbris;
  const refuges = creerRefuges(L.monde, gens, abris, { hasard: hasardGens, tous: M.passants, presents: () => [[etat.x, etat.z, 0.65]], causeries: params.get('causeries') !== 'non' });
  // (ceux qui restent dehors ouvrent un parapluie, parapluies.js)
  const enRoute = new Set(), hasardParapluies = tirage(graine0 ^ 0x9e3779b9);
  const parapluies = env.ctxPerso.maillageUni ? creerParapluies(THREE, {
    ctx: env.ctxPerso, groupe: M.groupe, passants: M.passants, camera, etat, hasard: hasardParapluies, enRoute: (id) => enRoute.has(id), libre: (x, z, y) => L.monde.libre(x, z, y),
    exposes: ({ etat: q }) => flaques.ouvert(q.x, q.z) > 0.5 && !(L.monde.abri(q.x, q.z, q.y + 1) < Infinity),
  }) : null;
  // (les bêtes en liberté : les daims d'Itsukushima, les cerfs de Yakushima)
  const autourBete = (d) => [[etat.x, etat.z, 0.9], [renard.x, renard.z, 0.7], ...M.passants.filter((p) => Math.hypot(p.etat.x - d.x, p.etat.z - d.z) < 12).map((p) => [p.etat.x, p.etat.z, 0.8])];
  const faune = M.daims.length ? creerFaune(L.monde, M.daims, { hasard: hasardGens, autres: autourBete }) : null;

  // ---------------------------------------------------------------- Le compagnon : quelque chose attire son regard
  const eau = [];
  for (const m of [M.eau, ...M.courants]) if (m?.material.uniforms.eauSoleil) eau.push(m.material.uniforms);
  const regard = { x: 0, z: 0, t: 0, eveil: 0 }, curieux = { lent: 0, repos: 6, ou: null, ronds: 0 };
  let sourire = 0;
  // (la mini-carte : en bas à droite, ou en haut à droite sur un écran qu'on touche)
  const sousLaCarte = (px, py) => px > 0.55 && (document.body.classList.contains('tactile') ? py > 0.35 : py < -0.15);
  /** Voit-on ce point de la rivière ? 0 : non (hors de l'image, sous la mini-carte, derrière un pont, D.ponts : [x0, x1, z0, z1, hauteur]) ; sinon, d'autant plus qu'il est près du milieu. */
  const P3 = new THREE.Vector3(), MOI = [0, 0, 0.4, 0, 0], LUI = [0, 0, 0.3, 0, 0];
  function voit(x, y, z) {
    const o = camera.position, d = Math.hypot(x - o.x, y - o.y, z - o.z);
    P3.set(x, y, z).project(camera);
    if (P3.z > 1 || Math.abs(P3.x) > 0.8 || P3.y > 0.6 || P3.y < -0.72 || sousLaCarte(P3.x, P3.y)) return 0;
    for (const [x0, x1, z0, z1, h] of D.ponts || []) { const t = (h - o.y) / (y - o.y), px = o.x + (x - o.x) * t, pz = o.z + (z - o.z) * t; if (t > 0 && t < 1 && px > x0 && px < x1 && pz > z0 && pz < z1) return 0; }
    // (un poteau ou une borne juste devant : on le voit mal, D.poteaux : [x, z, rayon, bas, haut])
    let gene = 0;
    MOI[0] = etat.x; MOI[1] = etat.z; MOI[3] = etat.y; MOI[4] = etat.y + 1.75;
    LUI[0] = renard.x; LUI[1] = renard.z; LUI[3] = renard.y; LUI[4] = renard.y + 0.8;
    for (const [px, pz, r, b, h] of [MOI, LUI, ...(D.poteaux || [])]) {
      const t = ((px - o.x) * (x - o.x) + (pz - o.z) * (z - o.z)) / ((x - o.x) ** 2 + (z - o.z) ** 2);
      if (t <= 0.02 || t >= 1) continue;
      const e = Math.hypot(o.x + (x - o.x) * t - px, o.z + (z - o.z) * t - pz), yy = o.y + (y - o.y) * t;
      if (yy > b && yy < h && e < r + 0.95 * t) gene = 1.3;
    }
    return Math.max(0.01, 2.6 - gene - 0.45 * P3.x * P3.x - 0.2 * P3.y * P3.y - 0.055 * d);
  }
  function attention(dt, libre) {
    regard.t = Math.max(0, regard.t - dt);
    regard.eveil += ((regard.t > 0 ? 1 : 0) - regard.eveil) * Math.min(1, dt * 7);
    sourire = Math.max(0, sourire - dt);
    curieux.repos -= dt;
    const q = (D.curiosites || []).find((k) => etat.x > k.x0 && etat.x < k.x1 && etat.z > k.z0 && etat.z < k.z1);
    curieux.lent = q && libre && etat.vitesse < 1.2 && renard.vitesse < 0.4 ? curieux.lent + dt : 0;
    // (on repart en courant, on parle, on ouvre la carte : il revient à nous aussitôt)
    if (curieux.ou && (!libre || etat.vitesse > 2.6)) { curieux.ou = null; regard.t = 0; }
    if (curieux.ou) {
      const [x, z] = curieux.ou.vers;
      if (regard.t <= 0) curieux.ou = null;
      else if (curieux.ronds < 2 && regard.t < 4.6 - curieux.ronds * 1.3) { curieux.ronds++; M.effets.rond(x, curieux.ou.y + 0.03, z, 1.1, 2.0); if (curieux.ronds === 1) son('clapot', x, z, 0.35); }
    } else if (q && curieux.lent > 0.9 && curieux.repos <= 0 && regard.t <= 0 && !rare?.la) {
      let ici = null, n = 0;
      for (const p of q.vers) { const v = voit(p[0], q.y, p[1]) - 0.01 * Math.hypot(p[0] - renard.x, p[1] - renard.z); if (v > n) { n = v; ici = p; } }
      if (!ici) { curieux.lent = 0; return; }
      curieux.ou = { vers: ici, y: q.y }; curieux.ronds = 0; curieux.repos = 40 + 30 * hasardGens();
      Object.assign(regard, { x: ici[0], z: ici[1], t: 5.6 });
    }
  }

  // ---------------------------------------------------------------- Les rencontres rares
  TIRAGE ??= creerTirage(() => hasardRencontres());
  let rare = null, secteurRare = null;
  const poserRare = (o, secteur) => { rare = o; secteurRare = secteur; M.groupe.add(o.objet); o.objet.traverse((m) => { m.receiveShadow = false; }); };
  if (env.ctxPerso.maillageUni) {
    if (D.kappa) poserRare(creerKappa(env.ctxPerso, D.kappa), D.kappa.secteur);
    else if (D.yuki || D.ombrelle) {
      import('./rencontres.js').then((m) => {
        if (M.vie !== vie) return;
        const o = { hauteur: (x, z) => L.monde.hauteur(x, z), ...(D.yuki || D.ombrelle) };
        poserRare(D.yuki ? m.creerYuki(env.ctxPerso, o) : m.creerOmbrelle(env.ctxPerso, o), o.secteur);
        M.bruitage.sons(D.yuki ? ['oiseau/souffle'] : ['oiseau/toc']);
      }).catch((e) => console.warn('rencontres.js', e));
    }
  }
  const son = (nom, x, z, force = 1) => M.bruitage.oiseau(nom, { pan: panDe(x, z), force: force / (1 + Math.max(0, Math.hypot(x - camera.position.x, z - camera.position.z) - 8) * 0.07) });
  const cr = {
    x: 0, z: 0, v: 0, libre: true, E, phase: 'jour', voit, oeil: camera.position, tirage: TIRAGE, hasard: hasardRencontres, son,
    rond: (x, y, z, r, d) => M.effets.rond(x, y, z, r, d),
    eclabousser: (x, y, z, force) => M.effets.eclabousser(x, y, z, Math.round(10 + 14 * force), { sol: y, force: 0.7 + force, rayon: 0.3 }),
    nuage: (x, y, z, taille) => M.effets.nuage(x, y, z, taille),
    neige: (x, y, z, force) => M.effets.nuage(x, y + 0.12, z, 0.55 * force),
    compagnon: (x, z, t) => { Object.assign(regard, { x, z, t }); curieux.ou = null; },
    sourire: (t) => { sourire = t; },
  };

  // ---------------------------------------------------------------- Chaque image
  const base = { nuages: M.nuages?.material.uniforms.force.value ?? 0, vent: mats.vent.ventForce.value }, blanc = new THREE.Color('#ffffff'), dore = new THREE.Color('#ffc398'), gris = new THREE.Color('#aab2bd');
  const capVent = { base: Math.atan2(mats.vent.ventDir.value.x, mats.vent.ventDir.value.y), cap: 0, vers: null };
  capVent.cap = capVent.base;
  let cigales = false, grillons = false, finNuit = null, garder = 0, brise = 0, pluieFaite = false;
  if (D.kappa || D.curiosites) M.bruitage.sons(['oiseau/clapot']);
  function appliquer() {
    lumiere.maj(E.heure, E.nuages, E.brume);
    M.hemi.color.copy(R.ciel); M.hemi.groundColor.copy(R.sol); M.hemi.intensity = R.ambiance;
    M.hemiBase.intensite = R.ambiance; M.hemiBase.couleur.copy(R.ciel);
    M.soleil.color.copy(R.soleil); M.soleil.intensity = R.force;
    const u = M.ciel.material.uniforms, v = R.nuit;
    u.haut.value.copy(R.haut); u.horizon.value.copy(R.horizon); u.nuit.value = R.etoiles;
    u.dirSoleil.value.copy(R.dir); u.couchant.value.copy(R.couchant); u.disque.value.copy(R.disque);
    scene.fog.color.copy(R.horizon); [scene.fog.near, scene.fog.far] = R.brume;
    mats.brume.couleur.value.copy(R.horizon); [mats.brume.debut.value, mats.brume.fin.value] = R.brume;
    mats.versSoleil.value.copy(R.dir);
    for (const q of eau) { q.eauSoleil.value.copy(R.dir); if (q.eauTeinte) { q.eauTeinte.value.copy(R.eau); q.eauVoile.value.set(R.voile, E.pluie, E.secondes % 600); } }
    if (M.eau) M.eau.material.uniforms.nuit.value = v;
    for (const q of M.courants) q.material.uniforms.nuit.value = v;
    if (M.vapeurs) M.vapeurs.material.uniforms.nuit.value = v;
    if (M.rais) M.rais.material.uniforms.nuit.value = Math.max(v, E.nuages);
    M.etoiles.material.uniforms.nuit.value = R.etoiles;
    if (M.nuages) {
      const n = M.nuages.material.uniforms;
      n.nuit.value = v; n.horizon.value.copy(R.horizon);
      n.teinte.value.copy(blanc).lerp(dore, R.or).lerp(gris, 0.8 * E.nuages);
      n.force.value = base.nuages * (1 - 0.55 * Math.max(0, E.nuages - 0.55) / 0.45);
    }
    mats.lueur.value = v;
    mats.allume.value = R.lampes;
    mats.eauSol.value.w = v;
    M.finale.nuit(Math.max(v, 0.75 * R.lampes));
    M.nuit.v = v; M.nuit.cible = v > 0.5 ? 1 : 0;
    H.humide.value.set(E.mouille, E.flaques, E.pluie, E.secondes % 600);
    H.refletBas.value.copy(R.bas);
    if (M.eau && L.nappe) H.rivage.value.set(L.eau.niveau || 0, L.nappe, M.eau.material.uniforms.temps.value); // (la même horloge que l'eau : la vague finit sur le sable)
    H.refletLumiere.value.copy(R.soleil).multiplyScalar(R.force * 0.42);
    mats.vent.ventForce.value = base.vent * E.vent;
    // (l'hiver : quelques flocons épars par temps clair, tous quand il neige)
    M.chutes.neige(0.16 + 0.84 * E.neige);
  }
  function maj(dt, temps) {
    const actif = etat.mode === 'jeu' && !document.hidden;
    T.avancer(dt, actif);
    appliquer();
    if (finNuit && !E.saut) { const f = finNuit; finNuit = null; f(); }
    // la bourrasque passe dans les arbres, l'herbe, les étoffes et la pluie au même moment
    const P = mats.vent.ventPlus.value;
    P.set(temps - (E.secondes - E.bourrasque.t0), Math.abs(E.secondes - E.bourrasque.t0) < 40 ? E.bourrasque.force : 0);
    const V = mats.vent.ventDir.value;
    // (le vent tourne, lentement : d'un quart de tour au plus en quelques minutes ; capVent.vers, pour un essai : il vire en quarante secondes)
    {
      const cap = capVent.vers ?? capVent.base + 0.62 * Math.sin(E.secondes / 83 + 1.3) - 0.62 * Math.sin(1.3) + 0.28 * Math.sin(E.secondes / 37);
      capVent.cap += Math.max(-0.08 * dt, Math.min(0.08 * dt, Math.atan2(Math.sin(cap - capVent.cap), Math.cos(cap - capVent.cap))));
      V.set(Math.sin(capVent.cap), Math.cos(capVent.cap));
    }
    brise = rafale(temps - (etat.x * V.x + etat.z * V.y) / VITESSE_RAFALE, P) * mats.vent.ventForce.value;
    if (M.vapeurs) { const s = M.vapeurs.material.uniforms.souffle.value, k = 0.5 + 0.45 * mats.vent.ventForce.value + 1.1 * brise; s.x += (V.x * k - s.x) * Math.min(1, dt * 1.6); s.y += (V.y * k - s.y) * Math.min(1, dt * 1.6); }
    // (les pétales suivent la même rafale ; calendrier.js les fait déjà dériver de 0,5 et 0,3 m/s)
    M.chutes.pousser((V.x * brise * 2.4 - 0.5) * dt, (V.y * brise * 2.4 - 0.3) * dt);
    { const k = 0.35 + 0.45 * mats.vent.ventForce.value + 0.5 * brise; M.chutes.souffler(V.x * k, V.y * k); }
    // (les sons de la pluie : fabriqués au premier nuage, une dizaine de secondes avant les gouttes)
    if (!pluieFaite && TEMPS[E.temps].pluie) { pluieFaite = true; M.bruitage.sons(['boucle/pluie', 'boucle/pluieToit']); }
    pluie.maj(dt, E.pluie, brise, camera.position, camera, rendu.domElement.height, R.horizon);
    if (dt > 0) refuges.maj(dt, E.pluie > 0.1, R.nuit > 0.55);
    if (dt > 0 && parapluies) {
      enRoute.clear();
      for (const g of refuges.gens) if (g.etat === 'cherche' || g.etat === 'va') enRoute.add(g.p.id);
      parapluies.maj(dt, E.pluie > 0.1);
      if (pluieFaite && !(E.pluie > 0.1)) parapluies.preparer();
    }
    if (dt > 0) faune?.maj(dt, etat, actif && !M.cadre);
    attention(dt, actif);
    if (rare) {
      Object.assign(cr, { x: etat.x, z: etat.z, v: etat.vitesse, libre: actif && !M.cadre, phase: phaseDe(E.heure) });
      if (actif) TIRAGE.maj(dt, secteurRare(etat.x, etat.z));
      rare.maj(dt, temps, cr);
    }
    if (actif && (garder += dt) > 10) { garder = 0; memoire.ecrire('baladeHeure', JSON.stringify(T.memoire())); }
  }

  const alAbri = (x, z, y) => flaques.ouvert(x, z) < 0.4 || L.monde.abri(x, z, y + 1) < Infinity;
  const airDe = (o, dedans) => Object.assign(o, { pluie: dedans ? 0 : E.pluie, neige: dedans ? 0 : E.neige, froid: !dedans && E.saison === 'hiver', nuit: R.nuit });
  const H2 = { vent: null, sourire: false, regard: null, air: { pluie: 0, neige: 0, froid: false, nuit: 0 } }, RIEN = [0, 0];
  const vie = {
    T, E, R, flaques, refuges, parapluies, faune, abris, couvert, pluie, tirage: TIRAGE, regard, maj, appliquer, dureeFlaques, dureeAbris, capVent,
    /** La rencontre rare du lieu (ses étapes, pour les essais). */
    get kappa() { return rare; },
    get brise() { return brise; },
    get sourire() { return sourire > 0; },
    /** Vers où le compagnon regarde : { cap (dans le monde), eveil (0 à 1) }, ou null. */
    versQuoi() { return regard.t > 0 ? Math.atan2(regard.x - renard.x, regard.z - renard.z) : null; },
    /** Ce que le vent fait aux cheveux et aux étoffes de quelqu'un tourné vers cap : [de face, de côté]. */
    ventSur(cap, x, z, temps) {
      const V = mats.vent.ventDir.value, f = Math.max(0, rafale(temps - (x * V.x + z * V.y) / VITESSE_RAFALE, mats.vent.ventPlus.value) * Math.min(1.2, Math.sqrt(1.6 * mats.vent.ventForce.value)) - 0.12);
      return [-(V.x * Math.sin(cap) + V.y * Math.cos(cap)) * f, (V.x * Math.cos(cap) - V.y * Math.sin(cap)) * f];
    },
    /** La profondeur de la flaque sous un pied (0 : pas d'eau). */
    fond: (x, z) => (E.flaques > 0.03 ? flaques.fond(x, z, E.flaques) : 0),
    /** Ce que la pluie ajoute à ce qu'on entend, là où l'on est. */
    sons(x, z, y, dialogue, feuilles = 0) {
      const h = E.heure, S = E.saison, ete = S === 'ete', nuit = R.nuit;
      // les cigales aux heures chaudes de l'été, dans les arbres ; les grillons la nuit, sauf l'hiver ; la bouscarle (uguisu) chante au printemps et en été, bien plus à l'aube ; le milan le jour
      if (ete && !cigales) { cigales = true; M.bruitage.sons(['boucle/semi']); }
      if (S !== 'hiver' && !grillons && R.lampes > 0.05) { grillons = true; M.bruitage.sons(['boucle/insectes']); }
      const O = L.oiseaux || [], aube = h > 4.3 && h < 8, chante = O.includes('uguisu') && (ete || S === 'printemps') && feuilles > 0.3;
      return {
        ...vie.pluieIci(x, z, y, dialogue),
        semi: ete ? lisse(8.3, 10.5, h) * (1 - lisse(17.2, 19, h)) * (0.3 + 0.7 * feuilles) * (1 - 0.9 * E.pluie) : 0,
        nuit: nuit * { printemps: 0.5, ete: 0.9, automne: 1, hiver: 0 }[S] * (aube ? 0.4 : 1), // (à l'aube les grillons se taisent, les oiseaux commencent)
        oiseau: nuit > 0.5 && !aube ? null : chante && (aube || Math.random() < 0.7) ? 'uguisu' : O.includes('milan') && !aube ? 'milan' : null,
        rythme: aube && chante ? 0.35 : S === 'hiver' ? 1.8 : 1,
      };
    },
    pluieIci: (x, z, y, dialogue) => ({ pluie: E.pluie, toit: Math.max(1 - flaques.ouvert(x, z), L.monde.abri(x, z, y + 1) < Infinity ? 1 : 0), parole: dialogue ? 1 : 0 }),
    /** Ce que fait le voyageur de tout cela (personnages.js, animerDoux) : le vent dans ses cheveux et ses habits, un sourire, un coup d'œil vers la rivière. */
    heros(temps, cap) {
      const dedans = alAbri(etat.x, etat.z, etat.y);
      H2.vent = dedans ? RIEN : vie.ventSur(cap, etat.x, etat.z, temps);
      H2.sourire = sourire > 0;
      H2.regard = sourire > 0 ? Math.atan2(Math.sin(Math.atan2(regard.x - etat.x, regard.z - etat.z) - cap), Math.cos(Math.atan2(regard.x - etat.x, regard.z - etat.z) - cap)) : null;
      // (le temps qu'il fait sur son visage : expressions.js, creerHumeur)
      airDe(H2.air, dedans);
      return H2;
    },
    /** Le temps qu'il fait à un endroit, pour le visage de qui s'y tient (visages.js) : { pluie, neige, froid, nuit, vent }, écrit dans o. */
    airA(o, x, z, y, temps) { const dedans = alAbri(x, z, y); airDe(o, dedans); o.vent = dedans ? 0 : Math.max(0, Math.min(1, (Math.hypot(...vie.ventSur(0, x, z, temps)) - 0.8) / 0.35)); return o; },
    densite(k) { pluie.densite(k); },
    /** La nuit (ou le jour) tout de suite, parce que quelqu'un l'a proposé : le cadran tourne en deux secondes et demie. */
    nuit: (oui) => new Promise((ok) => {
      const deja = oui ? R.nuit > 0.98 && (E.heure > 18.5 || E.heure < 3) : R.nuit < 0.02 && E.heure > 7 && E.heure < 15;
      if (deja) { ok(); return; }
      T.allerA(oui ? 20 : 8.5, 2.5);
      finNuit = ok;
    }),
    get estNuit() { return E.saut ? (E.saut.de + E.saut.heures) % 24 > 18 || (E.saut.de + E.saut.heures) % 24 < 5 : M.nuit.cible === 1; },
    /** La saison change (le lieu, le calendrier magique) : un temps qui n'irait pas avec elle passe. */
    saison(s) { E.saison = s; if (!permis(E.temps, s)) { T.imposer('clair', { net: true }); T.liberer(); } },
    // ---- Pour les essais seulement (mode développeur : window.balade.vie) ; rien n'en paraît dans le jeu
    /** forcer({ heure, saison, meteo, vent, rencontre, graine, gele }) : ce qu'on ne donne pas ne change pas. Renvoie ce qui a été refusé (la neige en été…). */
    forcer(o = {}) {
      const refus = [];
      if (o.graine != null) { const g = Number(o.graine); T.semer(g); }
      if (o.saison != null) { if (SAISONS_DITES.includes(o.saison) && !D.fixe) { env.changerSaison(o.saison); E.saison = o.saison; /* (demandée dans l'adresse, avant que M.vie existe : le temps gardait la saison d'avant) */ } else refus.push(`saison ${o.saison}`); }
      if (o.heure != null) { E.heure = Number(o.heure) % 24; E.saut = null; }
      if (o.meteo != null) { if (!TEMPS[o.meteo] || !T.imposer(o.meteo, { net: o.net !== false })) refus.push(`météo ${o.meteo}`); }
      if (o.apres != null) { T.imposer('clair', { net: true }); Object.assign(E, { depuisPluie: Number(o.apres), mouille: 0.8, flaques: 0.9 }); }
      if (o.vent != null) T.souffler(Number(o.vent) || 1);
      if (o.capvent != null) capVent.vers = (Number(o.capvent) * Math.PI) / 180;
      if (o.gele != null) E.gele = o.gele === true || o.gele === 'oui';
      if (o.rencontre != null) { rare?.taire(); TIRAGE.remettre(); TIRAGE.forcer(o.rencontre !== 'non' && o.rencontre !== false); }
      dernier = { ...dernier, ...o };
      appliquer();
      return refus;
    },
    /** Recommence le dernier essai, avec la même graine. */
    rejouer() { refuges.remettre(); parapluies?.remettre(); faune?.remettre(); rare?.taire(); return vie.forcer({ graine: graine0, ...dernier }); },
    /** Tout redevient normal. */
    normal() { dernier = {}; capVent.vers = null; T.liberer(); E.gele = false; rare?.taire(); TIRAGE.remettre(); refuges.remettre(); parapluies?.remettre(); faune?.remettre(); if (L.saison) env.changerSaison(L.saison); },
  };
  let dernier = {};
  const demande = Object.fromEntries(['heure', 'saison', 'meteo', 'vent', 'rencontre', 'gele', 'apres', 'capvent'].filter((k) => params.get(k) != null).map((k) => [k, params.get(k)]));
  if (Object.keys(demande).length) { const r = vie.forcer(demande); if (r.length) console.info('refusé :', r.join(', ')); }
  appliquer();
  rendu.compile(pluie.objet, camera, scene);
  return vie;
}
