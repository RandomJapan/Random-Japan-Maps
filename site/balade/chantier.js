// ================================================================
//  Le chantier : tout ce qui se fabrique quand on entre dans un lieu (2026-12-24, la V3.1 : « je veux pouvoir commencer à marcher plus vite »).
//  Mesuré à Tsubosaka : 3,7 des 4,1 s d'une entrée passaient à refaire, sur la page, un décor toujours identique. Le code d'un lieu ne change pas ;
//  il est joué deux fois, au même moment :
//   - par des ouvriers (chantier-ouvrier.js, des « Worker »), qui dessinent vraiment, chacun sa part des modèles ; au retour, ils ne dessinent plus,
//     ils relisent ce qu'ils ont gardé (IndexedDB) ;
//   - par la page, en muet : ses ateliers ne dessinent rien, mais tout le reste du lieu y est (les obstacles, les habitants, ce qu'on y fait).
//  Chaque maillage de la page est d'abord une coquille vide ; l'ouvrier fait le même, à la même place dans l'ordre : son numéro. La page remplit ses
//  coquilles quand tout est livré, avant la première image : rien ne surgit. Sans ouvriers (vieux navigateur, panne, ?chantier=direct) : comme avant.
//  En deux fois, dans le style doux (V4.1, 2026-12-28) : d'abord ce qui se voit de l'arrivée (chantier-depart.js), le jeu commence ; puis le reste, qui se pose entre les
//  images (balade.js, completer).
//  Ici : le registre (les numéros, les coquilles), l'emballage, et les calculs (normales, sommets communs, sol, herbe, ombres au sol), sans rien de la page.
// ================================================================
import { MATIERES } from './textures.js';
import { arbresSculptes } from '../modeles3d.js';
import { ranger, tranches } from './carreaux.js';

let THREE = null;
/** À appeler d'abord : le moteur 3D (la page et les ouvriers n'ont pas le même). */
export const outiller = (T) => { THREE = T; };

// ---------------------------------------------------------------- Le registre
/** Une coquille : la géométrie d'un modèle que quelqu'un d'autre dessine. */
export function coquille() {
  const g = new THREE.BufferGeometry(), vide = new Float32Array(0);
  for (const nom of ['position', 'normal', 'color', 'contour', 'saison']) g.setAttribute(nom, new THREE.BufferAttribute(vide, 3));
  g.setAttribute('matiere', new THREE.BufferAttribute(vide, 1));
  g.userData.vide = true;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity); // (toujours « à l'écran » : la répétition, balade.js, les dessine toutes, vides)
  return g;
}

/** Un atelier muet, d'après un vrai : les mêmes méthodes, qui ne dessinent rien. (muet : qui calcule une forme point par point, avant de la lui donner, peut s'en passer.) */
function muetDe(vrai) {
  const proto = { muet: true };
  for (const nom of Object.keys(vrai)) proto[nom] = function () { return this; };
  proto.niveau = (n, f) => f();
  // (les arbres sculptés notent où est leur pied : arbres.js, elargir)
  proto.arbreTouffu = function (x, z, h, c, o = {}) { arbresSculptes()?.touffu(null, this, x, z, h, c, o); return this; };
  proto.pinNuages = function (x, z, s, sens = 1, o = {}) { arbresSculptes()?.nuages(null, this, x, z, s, sens, o); return this; };
  proto.sugi = function (x, z, h, o = {}) { arbresSculptes()?.cedre(null, this, x, z, h, o); return this; };
  if (vrai.verts) proto.verts = vrai.verts; // (deux couleurs, rien de dessiné : qui les demande les range tout de suite dans deux noms)
  proto.fin = () => ({ geometrie: coquille(), hauteur: NaN });
  return () => Object.create(proto);
}

/**
 * Le registre d'un chantier. mode : 'direct' (tout sur place, comme avant), 'pose' (la page : des coquilles, remplies par livrer) ou 'ouvrier' (part, parts :
 * lequel, sur combien). poids : ce que pèse chaque tâche du lieu (chantier-poids.js ; sans eux : chacun son tour). dans(tâche) : est-elle de cette fois-ci ?
 */
export function creerRegistre({ mode = 'direct', part = 0, parts = 1, poids = null, dans = () => true } = {}) {
  const partage = partager(poids, parts, dans), vides = new Map();
  const R = {
    mode, part, parts, pieces: [], tableaux: {}, serie: 'lieu', n: 0, faits: 0, ouvert: mode === 'direct', livre: mode === 'direct', moi: true, suites: [],
    /** Une nouvelle suite de numéros (les objets du lieu, ses habitants) ; moi : pour l'ouvrier, est-ce sa part ? */
    ouvrir(serie, moi = true) { R.serie = serie; R.n = 0; R.moi = moi; },
    /** Cette tâche est-elle à cet ouvrier ? i : son rang dans la série. */
    aMoi: (tache, i = 0) => partage(tache, i) === part,
    /** Toutes les coquilles sont posées : ce qui se dessine ensuite (une tenue, un lieu qui se refait en jouant) se dessine sur place. */
    fermer() { R.ouvert = true; },
    /** Les ateliers du lieu (perso : ceux de ses bêtes et de ses personnages, à un seul ouvrier : un corps se fait d'un bloc). */
    ateliersDe(vrai) {
      let muet = null;
      const faire = (perso) => () => {
        if (R.ouvert) return vrai();
        let mien = false;
        if (mode === 'ouvrier') {
          if (R.serie !== 'lieu') mien = R.moi;
          else mien = perso ? R.aMoi('perso') : R.aMoi('lieu', R.faits);
        }
        if (R.serie === 'lieu' && !perso) R.comptes.ateliers = ++R.faits;
        return mien ? vrai() : (muet ||= muetDe(vrai()))();
      };
      return { atelier: faire(false), atelierPerso: faire(true) };
    },
    /**
     * Une géométrie qui va au maillage : faire la prépare (normales, sommets communs). La page et l'ouvrier passent ici dans le même ordre ; suite : à refaire une
     * fois la coquille remplie. Renvoie la géométrie.
     */
    piece(geo, faire = () => {}, suite = null) {
      if (R.ouvert) { faire(geo); return geo; }
      const cle = `${R.serie}:${R.n++}`;
      if (mode === 'pose') { R.pieces.push([cle, geo]); if (suite) R.suites.push(() => suite(geo)); return geo; }
      // (une géométrie faite d'autres, dessinées par quelqu'un d'autre, est vide elle aussi, sans le dire : livrer ne la prend que si personne n'a mieux)
      if (!geo.userData.vide && !geo.userData.pris) { faire(geo); geo.userData.pris = true; R.pieces.push([cle, geo]); }
      return geo;
    },
    /**
     * Remplit les coquilles. livraisons : ce qu'emballer a rendu, un par ouvrier (autre : son second lot, relu avec le premier ; suite : ce second lot est encore à venir,
     * ses coquilles restent vides, et l'on revient ici avec lui). Lève une erreur s'il manque un modèle.
     */
    livrer(livraisons) {
      const tout = new Map(vides), lots = livraisons.flatMap((q) => (q.autre ? [q, q.autre] : [q])), encore = livraisons.some((q) => q.suite);
      for (const { plan, colis } of lots) {
        for (const p of plan.pieces) if (p.n || !tout.has(p.cle)) tout.set(p.cle, [p, colis]);
        for (const [nom, t] of Object.entries(plan.tableaux)) R.tableaux[nom] = deballer(t, colis);
      }
      const comptes = new Set(lots.map(({ plan }) => plan.compte));
      if (comptes.size > 1 || !comptes.has(R.compte())) throw new Error(`chantier : la page compte ${R.compte()}, les ouvriers ${[...comptes].join(' / ')}`);
      const faites = new Set(), reste = [];
      for (const [cle, geo] of R.pieces) {
        const q = tout.get(cle);
        if (encore && !q?.[0].n && !faites.has(geo)) { reste.push([cle, geo]); if (q) vides.set(cle, q); continue; }
        if (q) { remplir(geo, q[0], q[1]); faites.add(geo); } else if (!faites.has(geo)) throw new Error(`chantier : le modèle ${cle} n'est pas livré`);
      }
      for (const f of R.suites) f();
      // (les versions légères arrivent plus tard, niveaux.js : à quel modèle va quel numéro)
      if (!R.livre) { const parNumero = new Map(R.pieces); R.trouver = (cle) => parNumero.get(cle); }
      R.pieces = reste; R.suites = [];
      R.livre = R.ouvert = true;
    },
    trouver: () => null,
    comptes: {},
    enPose: () => mode === 'pose' && !R.ouvert,
    /** Fait f quand les modèles sont là : tout de suite, ou à la livraison (un ouvrier : jamais). */
    apres(f) { if (R.livre) f(); else if (mode === 'pose') R.suites.push(f); },
    /** De quoi vérifier que la page et les ouvriers ont joué la même chose. */
    compte: () => JSON.stringify(R.comptes),
    compter(nom, n) { R.comptes[nom] = n; },
  };
  return R;
}

/**
 * À qui chaque tâche ? Les plus lourdes d'abord, chacune à l'ouvrier le moins chargé ; les petites (reste), au fil du lieu, de même. Tous les ouvriers font le même
 * partage. Renvoie (tâche, rang) → ouvrier (−1 : à personne cette fois-ci, dans).
 */
function partager(poids, parts, dans) {
  const charge = new Array(parts).fill(0), donne = new Map(), prendre = (cle, w) => { let q = 0; for (let k = 1; k < parts; k++) if (charge[k] < charge[q]) q = k; charge[q] += w; donne.set(cle, q); return q; };
  for (const [cle, w] of Object.entries(poids || { sol: 1, lointains: 1 }).filter(([cle]) => cle !== 'reste' && dans(cle)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) prendre(cle, w);
  // (les ateliers sont demandés dans l'ordre : le prochain petit va au moins chargé. Sans poids : chacun son tour)
  const reste = poids?.reste || 0.2;
  return (tache, i) => { const cle = tache === 'lieu' || SERIES.has(tache) ? `${tache} ${i}` : tache; return dans(cle) ? donne.get(cle) ?? prendre(cle, reste) : -1; };
}
const SERIES = new Set(['passants', 'voyageurs', 'daims']);

// ---------------------------------------------------------------- L'emballage : un seul bloc de mémoire, et son plan
const SORTES = { Float32Array, Float64Array, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array };
/** Un modèle remplacé par ce que dit le plan. */
function remplir(geo, p, colis) {
  geo.dispose(); // (ce que la carte graphique avait retenu de la coquille)
  for (const nom of Object.keys(geo.attributes)) geo.deleteAttribute(nom);
  geo.setIndex(p.index ? new THREE.BufferAttribute(vue(p.index, colis), 1) : null);
  const entrelaces = new Map();
  for (const [nom, sorte, t, taille, normalise, pas, depart] of p.attributs) {
    if (sorte === 'E') {
      const cle = t[1];
      if (!entrelaces.has(cle)) entrelaces.set(cle, new THREE.InterleavedBuffer(vue(t, colis), pas));
      geo.setAttribute(nom, new THREE.InterleavedBufferAttribute(entrelaces.get(cle), taille, depart, normalise));
    } else geo.setAttribute(nom, sorte === 'D' ? new THREE.Float16BufferAttribute(vue(t, colis), taille, normalise) : new THREE.BufferAttribute(vue(t, colis), taille, normalise));
  }
  geo.userData = { ...p.donnees };
  geo.boundingBox = p.boite && new THREE.Box3(new THREE.Vector3(...p.boite.slice(0, 3)), new THREE.Vector3(...p.boite.slice(3)));
  geo.boundingSphere = p.boule && new THREE.Sphere(new THREE.Vector3(...p.boule.slice(0, 3)), p.boule[3]);
}
/** Les modèles d'un colis, hors de la page : [[son numéro, sa géométrie], …] (chantier-ouvrier.js, depaqueter). */
export const modelesDe = (plan, colis) => plan.pieces.filter((p) => p.n).map((p) => { const geo = new THREE.BufferGeometry(); remplir(geo, p, colis); return [p.cle, geo]; });
const vue = ([sorte, depart, n], colis) => new SORTES[sorte](colis, depart, n);
const deballer = (t, colis) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v && v.vue ? vue(v.vue, colis) : v]));

/** Tout ce qu'un ouvrier a fait : { plan (à copier), colis (un ArrayBuffer, à donner) }. */
export function emballer(R) {
  let taille = 0;
  const blocs = [], places = new Map();
  // (n : combien de nombres par sommet, pour qui voudra le tasser)
  const ranger = (t, n = 0) => {
    if (places.has(t)) return places.get(t);
    const q = [t.constructor.name, taille, t.length];
    blocs.push([t, taille, n * t.BYTES_PER_ELEMENT]); places.set(t, q);
    taille += (t.byteLength + 7) & ~7;
    return q;
  };
  const pieces = R.pieces.map(([cle, g]) => ({
    cle, n: g.attributes.position?.count || 0, index: g.index && ranger(g.index.array),
    attributs: Object.entries(g.attributes).map(([nom, a]) => (a.isInterleavedBufferAttribute ? [nom, 'E', ranger(a.data.array, a.data.stride), a.itemSize, a.normalized, a.data.stride, a.offset]
      : [nom, a.isFloat16BufferAttribute ? 'D' : 'N', ranger(a.array, a.itemSize), a.itemSize, a.normalized])),
    donnees: Object.fromEntries(['paliers', 'carreaux'].filter((k) => g.userData[k]).map((k) => [k, g.userData[k]])),
    boite: g.boundingBox && [...g.boundingBox.min, ...g.boundingBox.max], boule: g.boundingSphere && [...g.boundingSphere.center, g.boundingSphere.radius],
  }));
  const tableaux = Object.fromEntries(Object.entries(R.tableaux).map(([nom, t]) => [nom, Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v !== 'function').map(([k, v]) => [k, ArrayBuffer.isView(v) ? { vue: ranger(v) } : v]))]));
  const colis = new ArrayBuffer(taille), tout = new Uint8Array(colis);
  for (const [t, depart] of blocs) tout.set(new Uint8Array(t.buffer, t.byteOffset, t.byteLength), depart);
  return { plan: { pieces, tableaux, compte: R.compte() }, colis, blocs };
}

// ---------------------------------------------------------------- Les maillages (la page et les ouvriers : les mêmes, dans le même ordre)
/**
 * De quoi poser les modèles, avec les matières de la page (l'ouvrier en a de fausses) : R, le registre ; doux ; fondre (allures.js).
 * maillageDe(corps, trait, profondeur, facesExactes, compact) : un modèle de l'atelier ; maillagePliantDe(corps) : un morceau de bras ou de jambe qui plie ;
 * maillageUniDe(matière) : tous les morceaux d'un habitant en un seul ; brute(fin) : la géométrie seule, pour une matière à soi.
 */
export function outilsMaillage(R, { doux, fondre }) {
  // le décor s'efface en pointillés quand il cache le joueur (styles.js) ; les personnages, jamais
  // (trait : false, pas de trait d'encre : la forêt lointaine de Gokayama, où il ne faisait plus qu'un pixel)
  // (facesExactes : les tuiles et le chaume gardent la normale de leur face, la matière du décor les lisse elle-même, lisser)
  // (compact : le décor du style doux, rangé avec des sommets communs, compacter)
  const maillageDe = (corpsM, traitM, profondeur = null, facesExactes = false, compact = false) => {
    const preparer = (geo) => { lisser(geo, facesExactes, doux); if (compact) { compacter(geo); ranger(geo); } else delete geo.userData.reunis; };
    return ({ geometrie }, ombre = true, trait = true) => {
      R.piece(geometrie, preparer);
      const g = new THREE.Group();
      const corps = new THREE.Mesh(geometrie, corpsM);
      corps.castShadow = ombre;
      corps.receiveShadow = true;
      if (profondeur) corps.customDepthMaterial = profondeur; // (l'ombre des feuillages bouge au vent avec eux)
      g.add(corps);
      // (traitM null : le style doux, sans trait d'encre)
      if (trait && traitM) g.add(new THREE.Mesh(geometrie, traitM));
      return g;
    };
  };
  /** Le même pour un morceau de bras ou de jambe qui plie (membre : allures.js, creerMembre) : un seul maillage qui suit les os du membre. */
  // (l'ombre de ce qui suit des os a sa matière à elle : partagée avec celle du décor, three.js refaisait ses réglages à chaque passage de l'un à l'autre)
  const ombrePlie = doux ? new THREE.MeshDepthMaterial() : undefined;
  const maillagePliantDe = (corpsM) => ({ geometrie }, membre, ombre = true) => {
    R.piece(geometrie, (geo) => { lisser(geo, false, doux); delete geo.userData.reunis; membre.habiller(geo); });
    const g = new THREE.Group(), corps = new THREE.SkinnedMesh(geometrie, corpsM);
    corps.bind(membre.squelette, new THREE.Matrix4());
    // (de quoi savoir s'il est à l'écran, sans recalculer sa place à chaque pose)
    corps.boundingSphere = membre.sphere?.clone() || new THREE.Sphere(new THREE.Vector3(0, -(membre.l1 + membre.l2) / 2, 0), membre.l1 + membre.l2 + 0.25);
    corps.castShadow = ombre;
    corps.receiveShadow = true;
    corps.customDepthMaterial = ombrePlie;
    g.add(corps);
    return g;
  };
  /** Tous les morceaux d'un habitant (style doux) en un seul maillage qui suit ses os (allures.js, fondre) ; gele : sur racine.userData, il ne bouge pas à cette image. */
  const maillageUniDe = (materiel) => (morceaux, os, inverses, racine) => {
    const vides = morceaux.filter((m) => m.geo.userData.vide).length;
    if (vides && vides < morceaux.length) throw new Error('chantier : un personnage à moitié dessiné');
    let geo;
    if (vides || R.enPose()) geo = coquille();
    else { for (const m of morceaux) { lisser(m.geo, false, doux); delete m.geo.userData.reunis; } geo = fondre(THREE, morceaux); }
    const corps = new THREE.SkinnedMesh(geo, materiel), S = new THREE.Skeleton(os, inverses), maj = S.update;
    S.update = function () { if (!racine.userData.gele || !this.vu) { this.vu = true; maj.call(this); } };
    corps.bind(S, new THREE.Matrix4());
    const mesurer = (g) => { if (!g.boundingSphere) g.computeBoundingSphere(); corps.boundingSphere = g.boundingSphere.clone(); corps.boundingSphere.radius += 0.35; };
    R.piece(geo, mesurer, mesurer);
    corps.castShadow = corps.receiveShadow = true;
    corps.customDepthMaterial = ombrePlie;
    return corps;
  };
  const brute = (fin) => R.piece(fin.geometrie, (geo) => { delete geo.userData.reunis; });
  return { maillageDe, maillagePliantDe, maillageUniDe, brute };
}

/**
 * Le lieu et ce qui s'y ajoute, dans l'ordre : la page et les ouvriers passent par ici. module : le fichier du lieu ; peintre : ce que dit ?peintre= ;
 * inkami, sumo, concours, talents : leurs installations (null : pas ici) ; env : ce que le moteur leur prête.
 */
export function batir({ module, ctx, ctxPerso, peintre, sansPeintre, inkami, actionsInkami, roles, envRole }) {
  // (perso : pour ce que le lieu anime à la manière des personnages : les corbeaux)
  const lieu = module.construire({ ...ctx, perso: ctxPerso });
  arbresSculptes()?.elargir(lieu.monde);
  // Sumi, le peintre d'Inkami, et ses tableaux (inkami.js, 2026-11-19) : son étal s'ajoute au décor du lieu, à ses passants, à ce qu'on y fait
  // (?peintre=x,z,cap[,x2,z2,cap2] : pour les essais, son étal posé ailleurs, et le second tableau ; ?peintre=non : le lieu sans lui)
  if (peintre === 'non' || sansPeintre) lieu.peintre = null;
  else if (peintre) {
    const v = peintre.split(',').map(Number);
    lieu.peintre = { tableau: 'samourai', ...lieu.peintre, x: v[0], z: v[1], cap: v[2] || 0 };
    if (v.length >= 6) lieu.peintre.autre = { tableau: 'voyageur', ...lieu.peintre.autre, x: v[3], z: v[4], cap: v[5] };
  }
  const etal = inkami(lieu, ctx, actionsInkami);
  // le rôle du compagnon (role.js) : ce que le lieu déclare (lieu.sumo…) s'ajoute à son décor, à ses passants, à ce qu'on y fait ; ce que le
  // moteur prête (lu au moment de s'en servir : rien de tout cela n'existe encore ici)
  const role = { sumo: roles ? roles.sumo(lieu, ctx, envRole) : null, concours: roles ? roles.concours(lieu, ctx, envRole) : null, talents: roles ? roles.talents(lieu, { ...ctx, perso: ctxPerso }, envRole) : null };
  return { lieu, inkami: etal, role };
}

/** Le sol et l'herbe d'un lieu, une fois tout posé : { carte, fin, touffes }, où l'on marche ; et les lointains. */
export function solDuLieu(lieu, style) {
  const f = lieu.etendue.fin, carte = carteDuSol(lieu, f);
  const fin = solEnRelief(lieu, f, 0.03, null, carte);
  if (style.doux) ranger(fin);
  return { carte, fin, touffes: placerTouffes(lieu, carte, style) };
}
export function lointainsDuLieu(lieu, style) {
  const g = solEnRelief(lieu, lieu.etendue, 0, lieu.etendue.fin);
  if (style.doux) ranger(g);
  return g;
}

/** Les ateliers d'un lieu, dans son style : les mêmes pour la page et les ouvriers. (sortesNuit : les couleurs du lieu qui s'allument ou s'illuminent la nuit, styles.js) */
// (une tenue ou un chapeau sans seconde couleur prenait la dernière que l'atelier avait lue : selon l'ordre du travail. Elles sont fixées ici telles qu'on les voyait, 2026-12-24 ;
// le style doux n'en a aucune)
const SANS_COULEUR = {
  himeji: '#f2e6c4', takachiho: '#f2e6c4', kinkakuji: '#e8702a', beppu: '#2f3a5a', motonosumi: '#2f3a5a', udo: '#8ac4e8', yakushima: '#a85a6a', tottori: '#3a2a20', tsubosaka: '#e8d8b8', isaniwa: '#b8552e', nagoro: '#ecc4a0',
};
export const fabriqueDe = (T, ateliers, style, module) => ateliers(T, style.repeindre, style.matieres, module.sortesNuit?.(style.palette), {
  doux: style.doux, charpente: style.doux ? { bois: style.palette.boisFonce, bout: style.palette.mortier } : null, sansCouleur: SANS_COULEUR[module.infos.id] || '#5a5048',
});

/**
 * Un long travail de la page en petits morceaux, entre les images : attendre(octets) rend la main dès que ce morceau a pris ms millisecondes, ou mo mégaoctets à envoyer à la
 * carte graphique ; attendre(Infinity) : à l'image suivante, quoi qu'il en soit.
 */
export function parMorceaux(ms = 2.5, mo = 1.5) {
  let t = performance.now(), n = 0;
  return async (octets = 0) => {
    n += octets;
    if (performance.now() - t < ms && n < mo * 1e6) return;
    await new Promise((r) => requestAnimationFrame(r));
    t = performance.now(); n = 0;
  };
}

/** Ce que fait un ouvrier (chantier-ouvrier.js) : jouer tout le lieu comme la page (balade.js, construire), dans le même ordre, en ne dessinant que sa part. */
export function jouerLieu({ ateliers, creerStyle, fondre, P: { creerPersonnage, creerHeros, creerCompagnon, creerDaim, creerMarchand, COMPAGNONS, COMPAGNONS_SECRETS }, creerBetes, installerInkami, roles, module, params, R, doux, sansPeintre, peser = () => {} }) {
  const style = creerStyle({ ciel: params.get('ciel'), doux }), fausse = () => new THREE.MeshBasicMaterial(), trait = doux ? null : fausse(), traitPerso = doux ? null : fausse();
  const A = R.ateliersDe(fabriqueDe(THREE, ateliers, style, module)), pose = outilsMaillage(R, { doux, fondre }), corps = fausse(), corpsPerso = fausse();
  const ctx = { THREE, atelier: A.atelier, P: style.palette, peinture: style.peinture, maillage: pose.maillageDe(corps, trait, null, true, doux), apres: R.apres };
  const ctxPerso = { ...ctx, atelier: A.atelierPerso, doux, maillage: pose.maillageDe(corpsPerso, traitPerso), maillagePliant: pose.maillagePliantDe(corpsPerso), maillageUni: pose.maillageUniDe(corpsPerso), brute: pose.brute };
  const { lieu } = batir({ module, ctx, ctxPerso, peintre: params.get('peintre'), sansPeintre, inkami: installerInkami, actionsInkami: { parler() {}, regarder() {} }, roles, envRole: {} });
  R.compter('lieu', R.n);
  R.ouvrir('objets');
  // (la boule qui entoure chaque morceau du décor : la page la calculait à la première image)
  // (doux : et ce que chacun sème dans les cartes du décor, cartesDesSemis ; sa place, comme la page la pose)
  const semis = doux ? creerSemis(lieu, true) : null;
  lieu.objets.forEach((o, i) => {
    const m = ctx.maillage(o.fin, o.ombre, o.trait !== false), entier = m.children[0], g = entier.geometry;
    if (g.userData.vide) return;
    g.computeBoundingBox(); g.computeBoundingSphere();
    if (!semis) return;
    m.position.set(o.x, o.y, o.z); m.rotation.y = o.ry; entier.updateWorldMatrix(true, false);
    semis.semer(g, entier.matrixWorld, i); semis.feuillage.compter(o);
  });
  R.semis = semis?.brut();
  R.compter('objets', R.n);
  // (les habitants, les voyageurs, les compagnons : chacun a ses numéros ; un ouvrier saute ceux des autres)
  const chacun = (serie, liste, faire) => liste.forEach((q, i) => { if (!R.aMoi(serie, i)) return; R.ouvrir(`${serie} ${i}`); peser(`${serie} ${i}`); faire(q, i); });
  chacun('passants', lieu.passants, (p) => creerPersonnage(ctxPerso, p.tenue));
  R.compter('passants', lieu.passants.length);
  const ctxJoueur = { ...ctx, doux, maillage: ctxPerso.maillage, maillagePliant: ctxPerso.maillagePliant }, ctxKon = { ...ctxJoueur, maillageUni: doux ? ctxPerso.maillageUni : null };
  chacun('voyageurs', ['garcon', 'fille', ...COMPAGNONS, ...COMPAGNONS_SECRETS], (e, i) => (i < 2 ? creerHeros(ctxJoueur, e) : creerCompagnon(ctxKon, e, { tambour() {} })));
  peser('sol');
  if (R.aMoi('sol')) {
    const { carte, fin, touffes } = solDuLieu(lieu, style);
    R.ouvrir('sol'); R.piece(fin);
    Object.assign(R.tableaux, { carte, touffes });
  }
  peser('lointains');
  if (R.aMoi('lointains')) { const g = lointainsDuLieu(lieu, style); R.ouvrir('lointains'); R.piece(g); }
  chacun('daims', lieu.daims, (d, i) => creerDaim({ ...ctx, doux, maillageUni: ctxKon.maillageUni }, d.male, [0, 0.95, 0.5, 0.25, 0.7][i] ?? i * 0.37));
  const seul = (tache) => { const oui = R.aMoi(tache); if (oui) { R.ouvrir(tache); peser(tache); } return oui; };
  if (seul('betes') && lieu.betes) creerBetes({ ...ctx, doux }, { monde: lieu.monde, ...lieu.betes });
  if (seul('barque') && lieu.barque) for (const f of [() => lieu.barque.coque(ctx.atelier()).fin(0, true), ...[-1, 1].map((s) => () => lieu.barque.rame(ctx.atelier(), s).fin(0, false))]) ctx.maillage(f());
  if (seul('marchand') && lieu.marchand) creerMarchand(ctxPerso);
  return lieu;
}

/**
 * Les normales d'un modèle de l'atelier : chaque face a la sienne (des facettes nettes), sauf là où la forme
 * est ronde (cylindres, boules, troncs, visages) : la normale lissée de la pièce (l'attribut `contour`) si
 * elle s'écarte de moins de 42° de celle de la face. Les boîtes gardent leurs arêtes vives, les rondeurs
 * s'éclairent sans facettes, comme dans Pokémon X et Y. facesExactes (le décor) : les tuiles et le chaume gardent la
 * normale de leur face ; la matière du décor les lisse elle-même, par la même règle (styles.js), et garde la normale de la
 * face pour peindre leurs rangs (2026-10-31 : d'après la normale lissée, ou celle des dérivées, ils tremblaient).
 */
const lissees = new WeakSet();

function lisser(geo, facesExactes = false, doux = false) {
  if (lissees.has(geo)) return;
  lissees.add(geo);
  const n = geo.attributes.normal?.array, c = geo.attributes.contour?.array, m = facesExactes ? geo.attributes.matiere?.array : null;
  if (!n || !c) return;
  // (doux, le style doux : un feuillage — l'attribut saison : feuillus, érables, cerisiers, conifères, buissons, forêt, houppiers — s'éclaire
  // toujours d'après sa forme lissée, quel que soit l'écart : une touffe de vingt faces, un étage de cèdre n'ont plus de facettes)
  const s = doux ? geo.attributes.saison?.array : null, ronds = geo.userData.ronds || [];
  let rond = 0;
  for (let i = 0; i < n.length; i += 3) {
    // (les touffes en petites boules : leur normale est déjà la bonne, modeles3d.js, rond)
    while (rond < ronds.length && i >= ronds[rond][1]) rond++;
    if (rond < ronds.length && i >= ronds[rond][0]) continue;
    if (m && (m[i / 3] === MATIERES.tuiles || m[i / 3] === MATIERES.chaume)) continue;
    const l = doux ? Math.sqrt(c[i] * c[i] + c[i + 1] * c[i + 1] + c[i + 2] * c[i + 2]) : Math.hypot(c[i], c[i + 1], c[i + 2]);
    if (l < 0.5) continue;
    let feuillage = false;
    if (s) { const k = Math.round(s[i]) % 20; feuillage = (k >= 1 && k <= 4) || k === 11 || k === 12; }
    if (feuillage || (n[i] * c[i] + n[i + 1] * c[i + 1] + n[i + 2] * c[i + 2]) / l > 0.74) { n[i] = c[i] / l; n[i + 1] = c[i + 1] / l; n[i + 2] = c[i + 2] / l; }
  }
  geo.attributes.normal.needsUpdate = true;
}

/**
 * Les bords à adoucir (styles.js, ARETES_GLSL) : pour chaque sommet, sa place dans sa face selon les deux côtés de celle-ci, −1 ou 1 sur une arête vive, 0 sinon (deux
 * nombres par sommet, × 127). Seulement les triangles à angle droit (la moitié d'une face rectangulaire) dont les coins sont ceux d'une boîte : la normale du coin
 * (contour) s'y écarte de celle de la face vers l'extérieur. Ni les feuilles, ni la terre, ni les murs d'enduit (faits de plusieurs pans, leurs joints se verraient).
 * Les deux côtés sont toujours pris dans le même ordre et le même sens : les deux triangles d'une face s'accordent.
 */
const ADOUCIES = new Set([0, MATIERES.bois, MATIERES.tuiles, MATIERES.pierre, MATIERES.laque, MATIERES.tole]);

function aretesDe(P, N, K, Q) {
  const n = Q.length, R = new Int8Array(n * 2), e = [0, 0, 0, 0, 0, 0], v = [0, 0, 0, 0, 0, 0];
  for (let t = 0; t < n; t += 3) {
    if (!ADOUCIES.has(Q[t])) continue;
    for (let s = 0; s < 3; s++) {
      const o = (t + s) * 3, p = (t + (s + 1) % 3) * 3, q = (t + (s + 2) % 3) * 3;
      let ax = P[p] - P[o], ay = P[p + 1] - P[o + 1], az = P[p + 2] - P[o + 2], bx = P[q] - P[o], by = P[q + 1] - P[o + 1], bz = P[q + 2] - P[o + 2];
      const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz);
      if (Math.abs(ax * bx + ay * by + az * bz) > 0.004 * la * lb || la * lb < 1e-8) continue;
      // (un grand mur peint : le pignon posé dessus le continue, la ligne se verrait)
      if (Q[t] === 0 && Math.min(la, lb) > 1.2) break;
      // (un angle droit en o : ses deux côtés, rangés et orientés toujours pareil)
      ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, dy = Math.abs(ay) - Math.abs(by), dx = Math.abs(ax) - Math.abs(bx);
      const avant = Math.abs(dy) > 1e-3 ? dy > 0 : Math.abs(dx) > 1e-3 ? dx > 0 : ax * az > 0, sens = (x, y, z) => ((Math.abs(y) > 1e-3 ? y : Math.abs(x) > 1e-3 ? x : z) < 0 ? -1 : 1), sa = sens(ax, ay, az), sb = sens(bx, by, bz);
      if (avant) { e[0] = ax * sa; e[1] = ay * sa; e[2] = az * sa; e[3] = bx * sb; e[4] = by * sb; e[5] = bz * sb; } else { e[0] = bx * sb; e[1] = by * sb; e[2] = bz * sb; e[3] = ax * sa; e[4] = ay * sa; e[5] = az * sa; }
      let bon = true;
      for (let c = 0; c < 3 && bon; c++) {
        const k = (t + c) * 3, droit = K[k] * nx + K[k + 1] * ny + K[k + 2] * nz;
        // (une face plate, éclairée comme telle ; sinon, une rondeur : pas d'arête)
        if (droit < 0.3 || N[k] * nx + N[k + 1] * ny + N[k + 2] * nz < 0.995) { bon = false; break; }
        for (let j = 0; j < 2; j++) {
          const w = (K[k] * e[j * 3] + K[k + 1] * e[j * 3 + 1] + K[k + 2] * e[j * 3 + 2]) / droit, aw = Math.abs(w);
          if (aw > 0.15 && aw < 0.4) { bon = false; break; }
          v[c * 2 + j] = aw < 0.4 ? 0 : w > 0 ? 127 : -127;
        }
      }
      if (bon) for (let c = 0; c < 6; c++) R[t * 2 + c] = v[c];
      break;
    }
  }
  return R;
}

/**
 * Le décor du style doux avec des sommets communs (2026-12-22, la refonte) : les arbres en bouquets avaient triplé la mémoire du décor (700 Mo à Tsubosaka-dera,
 * trop pour un téléphone) et doublé le travail de la carte graphique. Un sommet partagé par les triangles qui l'entourent n'est plus calculé et gardé qu'une
 * fois, sauf là où sa normale, sa couleur, sa sorte ou sa matière changent (une arête, un bord). Les nombres sont aussi rangés plus serré : 36 octets par sommet
 * au lieu de 64. L'ordre des triangles ne change pas : les tranches de niveau (userData.paliers) restent justes. (Il faut userData.reunis, modeles3d.js, fin.)
 */
function compacter(geo) {
  const reunis = geo.userData.reunis, A = geo.attributes;
  delete geo.userData.reunis;
  if (geo.index || !reunis || !A.normal || !A.contour || !A.saison || !A.matiere || A.position.count !== reunis.ids.length) return;
  const P = A.position.array, N = A.normal.array, K = A.contour.array, C = A.color.array, S = A.saison.array, Q = A.matiere.array, ids = reunis.ids, n = ids.length, R = aretesDe(P, N, K, Q);
  const premier = new Int32Array(reunis.n).fill(-1), suivant = new Int32Array(n), source = new Int32Array(n), indice = new Uint32Array(n);
  let m = 0;
  for (let i = 0, k = 0; i < n; i++, k += 3) {
    let u = premier[ids[i]];
    for (; u >= 0; u = suivant[u]) {
      const j = source[u] * 3;
      if (Math.abs(N[k] - N[j]) + Math.abs(N[k + 1] - N[j + 1]) + Math.abs(N[k + 2] - N[j + 2]) < 0.02 && S[k] === S[j] && S[k + 1] === S[j + 1] && S[k + 2] === S[j + 2] && Q[i] === Q[source[u]] && R[i * 2] === R[source[u] * 2] && R[i * 2 + 1] === R[source[u] * 2 + 1]
        && Math.abs(C[k] - C[j]) + Math.abs(C[k + 1] - C[j + 1]) + Math.abs(C[k + 2] - C[j + 2]) < 0.002 + 0.01 * C[k + 1]) break;
    }
    if (u < 0) { u = m++; source[u] = i; suivant[u] = premier[ids[i]]; premier[ids[i]] = u; }
    indice[i] = u;
  }
  const pos = new Float32Array(m * 3), nor = new Int8Array(m * 4), con = new Int8Array(m * 4), teinte = new Uint16Array(m * 4), sai = new Uint16Array(m * 4), demi = THREE.DataUtils.toHalfFloat;
  for (let u = 0, a = 0, b = 0; u < m; u++, a += 3, b += 4) {
    const i = source[u], k = i * 3;
    for (let c = 0; c < 3; c++) {
      pos[a + c] = P[k + c];
      nor[b + c] = Math.round(N[k + c] * 127);
      con[b + c] = Math.round(K[k + c] * 127);
      teinte[b + c] = Math.min(65535, Math.round(C[k + c] * 65535));
      sai[b + c] = demi(S[k + c]);
    }
    teinte[b + 3] = Q[i];
    nor[b + 3] = R[i * 2];
    con[b + 3] = R[i * 2 + 1];
  }
  const couleurs = new THREE.InterleavedBuffer(teinte, 4), normales = new THREE.InterleavedBuffer(nor, 4), contours = new THREE.InterleavedBuffer(con, 4);
  geo.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(indice) : indice, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(normales, 3, 0, true));
  geo.setAttribute('contour', new THREE.InterleavedBufferAttribute(contours, 3, 0, true));
  // (la quatrième place de chacun, qui restait libre : les bords à adoucir)
  geo.setAttribute('areteA', new THREE.InterleavedBufferAttribute(normales, 1, 3, true));
  geo.setAttribute('areteB', new THREE.InterleavedBufferAttribute(contours, 1, 3, true));
  geo.setAttribute('color', new THREE.InterleavedBufferAttribute(couleurs, 3, 0, true));
  geo.setAttribute('matiere', new THREE.InterleavedBufferAttribute(couleurs, 1, 3));
  geo.setAttribute('saison', new THREE.Float16BufferAttribute(sai, 4));
  // (les motifs serrés, s'il y en a : quatre petits nombres par sommet, les mêmes dans tout le morceau ou à la même place)
  for (const nom of ['motifN', 'motifC', 'motifU']) if (A[nom]) {
    const t = A[nom].array, k = A[nom].itemSize, r = new t.constructor(m * k);
    for (let u = 0; u < m; u++) for (let c = 0; c < k; c++) r[u * k + c] = t[source[u] * k + c];
    geo.setAttribute(nom, new THREE.BufferAttribute(r, k, true));
  }
}

/**
 * La carte du sol autour du jeu (l'étendue fine du lieu), au demi-mètre : la couleur (sRGB) et la matière
 * (alpha) que donne lieu.aspectSol. Les points du mètre sont tous calculés ; ceux d'entre eux seulement là
 * où leurs voisins diffèrent (les bords des chemins), les autres en sont copiés : quatre fois moins de calculs.
 * lire(i, j) : [couleur 0xrrggbb, matière] du point (i, j).
 */
export function carteDuSol(lieu, f, pas = 0.5) {
  const nx = Math.round((f.x1 - f.x0) / pas) + 1, nz = Math.round((f.z1 - f.z0) / pas) + 1;
  const d = new Uint8Array(nx * nz * 4);
  const calculer = (i, j) => {
    const x = f.x0 + i * pas, z = f.z0 + j * pas;
    const [teinte, m] = lieu.aspectSol(x, z, lieu.terrain(x, z));
    const v = parseInt(teinte.slice(1), 16), k = (j * nx + i) * 4;
    d[k] = v >> 16; d[k + 1] = (v >> 8) & 255; d[k + 2] = v & 255; d[k + 3] = m;
  };
  for (let j = 0; j < nz; j += 2) for (let i = 0; i < nx; i += 2) calculer(i, j);
  const pareils = (a, b) => d[a] === d[b] && d[a + 1] === d[b + 1] && d[a + 2] === d[b + 2] && d[a + 3] === d[b + 3];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      if (i % 2 === 0 && j % 2 === 0) continue;
      const i0 = i - (i % 2), j0 = j - (j % 2), i1 = i % 2 ? i0 + 2 : i0, j1 = j % 2 ? j0 + 2 : j0;
      if (i1 >= nx || j1 >= nz) { calculer(i, j); continue; }
      const a = (j0 * nx + i0) * 4;
      if (pareils(a, (j0 * nx + i1) * 4) && pareils(a, (j1 * nx + i0) * 4) && pareils(a, (j1 * nx + i1) * 4)) d.copyWithin((j * nx + i) * 4, a, a + 4);
      else calculer(i, j);
    }
  }
  return lisible({ d, nx, nz, x0: f.x0, z0: f.z0, pas });
}

/** La carte du sol, avec de quoi la lire. */
export const lisible = (c) => ({ ...c, lire: (i, j) => { const k = (j * c.nx + i) * 4; return [(c.d[k] << 16) | (c.d[k + 1] << 8) | c.d[k + 2], c.d[k + 3]]; } });

/**
 * Les feuillages autour d'un point (0 à 1), pour le bruit des feuilles : les triangles des feuillages des
 * modèles (l'attribut `saison` : feuillus, érables, cerisiers, conifères) comptés par carrés de 4 m sur
 * l'étendue fine, pesés jusqu'à une quinzaine de mètres. Un arbre tout près : environ 0,35 ; la forêt : 1. (Une fois
 * le décor complet : sur des coquilles encore vides, plus une feuille ne bruisse.)
 */
function densiteFeuillage(lieu, doux) {
  const e = lieu.etendue.fin, pas = 4, nx = Math.ceil((e.x1 - e.x0) / pas) + 1, nz = Math.ceil((e.z1 - e.z0) / pas) + 1;
  const n = new Float32Array(nx * nz), d = new Float32Array(nx * nz);
  const compter = (o) => {
    const g = o.fin.geometrie, p = g.attributes.position.array, sa = g.attributes.saison, idx = g.index?.array, nb = idx ? idx.length : p.length / 3;
    if (!sa) return;
    const c = Math.cos(o.ry), si = Math.sin(o.ry);
    // (le style doux : ses arbres ont trois niveaux de détail, et des bouquets de petites boules ; on n'en compte que le plus léger, pesé pour que la forêt s'entende comme avant)
    const poids = doux ? 0.5 : 1;
    for (const [t0, nt] of doux ? tranches(g, 'loin', nb) : [[0, nb]]) for (let t = t0; t < t0 + nt; t += 3) {
      const i0 = idx ? idx[t] : t, k = i0 * 3;
      // (les feuillus, érables, cerisiers, conifères ; les buissons, la forêt persistante ; les houppiers qui tombent l'hiver)
      const sorte = Math.round(sa.getX(i0));
      if (!((sorte >= 1 && sorte <= 4) || sorte === 11 || sorte === 12 || (sorte >= 21 && sorte <= 23))) continue;
      const i = Math.floor((o.x + p[k] * c + p[k + 2] * si - e.x0) / pas), j = Math.floor((o.z - p[k] * si + p[k + 2] * c - e.z0) / pas);
      if (i >= 0 && j >= 0 && i < nx && j < nz) n[j * nx + i] += poids;
    }
  };
  const finir = () => {
    const R = 4;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        let s = 0;
        for (let dj = -R; dj <= R; dj++) {
          for (let di = -R; di <= R; di++) {
            const a = i + di, b = j + dj;
            if (a >= 0 && b >= 0 && a < nx && b < nz) s += n[b * nx + a] / (1 + ((di * di + dj * dj) * pas * pas) / 36);
          }
        }
        d[j * nx + i] = 1 - Math.exp(-s / 900);
      }
    }
    return { d, nx, nz, x0: e.x0, z0: e.z0, pas };
  };
  return { n, compter, finir };
}
/** De quoi lire cette carte : la densité des feuillages autour d'un point (x, z). */
export function feuillageAutour({ d, nx, nz, x0, z0, pas }) {
  return (x, z) => {
    const u = (x - x0) / pas - 0.5, v = (z - z0) / pas - 0.5, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const lire = (a, b) => (a >= 0 && b >= 0 && a < nx && b < nz ? d[b * nx + a] : 0);
    return (lire(i, j) * (1 - fu) + lire(i + 1, j) * fu) * (1 - fv) + (lire(i, j + 1) * (1 - fu) + lire(i + 1, j + 1) * fu) * fv;
  };
}

/**
 * Trois cartes lues sur les triangles du décor posé (decor : [{ geometry, matrixWorld }], de près : la première tranche de chacun) :
 *  - canopee : les arbres à feuilles caduques (sortes 1 à 3 et 21 à 23 des modèles), vus d'en haut, au mètre, sur l'étendue fine du lieu : leur densité (r), la
 *    part d'arbres qui fleurissent en cerisiers au printemps (g : comme feuillageSaison, styles.js, selon la graine de l'arbre) et la teinte de leur automne
 *    (b : 0 jaune, 0,5 orangé, 1 rouge, les érables). Floutée sur deux mètres : les feuilles tombent un peu autour de l'arbre ;
 *  - ombre : l'ombre au pied des choses (une occlusion ambiante, calculée une fois), au demi-mètre : ce qui se dresse près du sol (les faces presque verticales du
 *    décor, de 0 à 2,2 m au-dessus du sol : murs, troncs, poteaux, lanternes, rochers, clôtures, buissons), pesé par sa surface et sa hauteur, puis flouté sur un
 *    mètre et demi : le sol s'assombrit doucement à leur pied (styles.js, lireOmbreSol). 255 : rien, jusqu'à 0,6 au pied d'un mur ;
 *  - contact : ce qui sort de l'eau (les pieds du torii, les poteaux des galeries, la barque, les rochers), là où les faces du décor traversent son niveau, au
 *    quart de mètre ; puis la distance à ces points (une transformée de chanfrein, deux passes), jusqu'à 2 m (255). null s'il n'y a rien.
 *  - et feuillage : la densité des feuillages (densiteFeuillage).
 * (Les trois premières en un seul passage, chaque sommet placé une seule fois ; les mêmes nombres que quand chacune relisait tout le décor, 2026-12-24 : trois fois plus vite.)
 */
export function cartesDuDecor(decor, lieu, doux = false) {
  const S = creerSemis(lieu, doux);
  decor.forEach((m, i) => { m.updateWorldMatrix(true, false); S.semer(m.geometry, m.matrixWorld, i); });
  for (const o of lieu.objets) S.feuillage.compter(o);
  return S.finir();
}
/** Les mêmes, quand chaque ouvrier a semé sa part du décor (le style doux ; V4.1, 2026-12-28 : la page y passait plus d'une seconde, une fois tout livré). semis : ce que rend brut(). */
export function cartesDesSemis(semis, lieu) {
  const S = creerSemis(lieu, true);
  for (const q of semis) S.ajouter(q);
  return S.finir();
}
/**
 * Ces cartes, en deux temps : ce que chaque morceau du décor y sème (semer(geometry, matrixWorld, rang), feuillage.compter(objet)), qui s'additionne ; puis les flous (finir).
 * brut() : la semence, à envoyer ; ajouter(brut) : celle d'un autre. rang : la place du morceau dans le lieu.
 */
function creerSemis(lieu, doux) {
  const f = lieu.etendue.fin, boite = new THREE.Box3();
  // -- la canopée
  const CP = 1, cnx = Math.round((f.x1 - f.x0) / CP) + 1, cnz = Math.round((f.z1 - f.z0) / CP) + 1, cn = cnx * cnz;
  let dens = new Float32Array(cn), rose = new Float32Array(cn), teinte = new Float32Array(cn);
  // -- l'ombre au pied des choses ; la hauteur du sol, au mètre (lue au plus proche)
  const OP = 0.5, onx = Math.round((f.x1 - f.x0) / OP) + 1, onz = Math.round((f.z1 - f.z0) / OP) + 1, occ = new Float32Array(onx * onz);
  // (calculée la première fois qu'on la lit)
  const hx = Math.ceil((f.x1 - f.x0) / 1) + 1, hz = Math.ceil((f.z1 - f.z0) / 1) + 1, H = new Float32Array(hx * hz).fill(NaN);
  const sol = (x, z) => {
    const i = Math.min(hx - 1, Math.max(0, Math.round(x - f.x0))), j = Math.min(hz - 1, Math.max(0, Math.round(z - f.z0))), k = j * hx + i;
    if (H[k] !== H[k]) H[k] = lieu.terrain(f.x0 + i, f.z0 + j);
    return H[k];
  };
  if (!doux) for (let j = 0; j < hz; j++) for (let i = 0; i < hx; i++) H[j * hx + i] = lieu.terrain(f.x0 + i, f.z0 + j);
  let graine = 1;
  const tirer = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  // -- le bord de l'eau
  const eau = !!lieu.eau, niveau = lieu.eau?.niveau || 0, EP = 0.25, enx = Math.round((f.x1 - f.x0) / EP) + 1, enz = Math.round((f.z1 - f.z0) / EP) + 1;
  const dist = eau ? new Float32Array(enx * enz).fill(1e9) : null;
  let marques = 0;
  const marquer = (x, z) => {
    const i = Math.round((x - f.x0) / EP), j = Math.round((z - f.z0) / EP);
    if (i < 0 || j < 0 || i >= enx || j >= enz) return;
    // (seulement là où il y a vraiment de l'eau : pas sur la plage)
    if (lieu.terrain(x, z) > niveau - 0.02) return;
    if (dist[j * enx + i]) marques++;
    dist[j * enx + i] = 0;
  };
  const coupe = (px, py, pz, qx, qy, qz) => { const t = (niveau - py) / (qy - py); return [px + (qx - px) * t, pz + (qz - pz) * t]; };

  let monde = new Float64Array(3 * 4096);
  const feuillage = densiteFeuillage(lieu, doux);
  const semer = (geo, place, rang) => {
    if (doux) graine = ((rang + 1) * 811276297) % 2147483647; // (le même tirage pour ce morceau, qui que ce soit qui le sème)
    const p = geo.attributes.position.array, sa = geo.attributes.saison, idx = geo.index?.array, e = place.elements;
    const deNiveau = tranches(geo, 'pres', idx ? idx.length : p.length / 3);
    if (!geo.boundingBox) geo.computeBoundingBox();
    boite.copy(geo.boundingBox).applyMatrix4(place);
    if (sa) {
      // (la sorte et la graine de chaque sommet ; en demi-flottants pour le style doux)
      const S = sa.array, pas = sa.itemSize, lire = sa.isFloat16BufferAttribute ? THREE.DataUtils.fromHalfFloat : (v) => v;
      for (const [de, combien] of deNiveau) for (let t = de; t + 2 < de + combien; t += 3) {
        const i = idx ? idx[t] : t;
        let k = Math.round(lire(S[i * pas]));
        if (k > 20) k -= 20;
        if (k < 1 || k > 3) continue;
        const a = i * 3, b = (idx ? idx[t + 1] : t + 1) * 3, c = (idx ? idx[t + 2] : t + 2) * 3;
        const x = (p[a] + p[b] + p[c]) * (1 / 3), y = (p[a + 1] + p[b + 1] + p[c + 1]) * (1 / 3), z = (p[a + 2] + p[b + 2] + p[c + 2]) * (1 / 3), w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
        const ci = Math.round(((e[0] * x + e[4] * y + e[8] * z + e[12]) * w - f.x0) / CP), cj = Math.round(((e[2] * x + e[6] * y + e[10] * z + e[14]) * w - f.z0) / CP);
        if (ci < 0 || cj < 0 || ci >= cnx || cj >= cnz) continue;
        const g = lire(S[i * pas + 1]), q = cj * cnx + ci;
        dens[q] += 1;
        rose[q] += k === 3 || (k === 1 && g < 0.5) ? 1 : 0;
        teinte[q] += k === 2 ? 1 : k === 3 ? 0.5 : g < 0.33 ? 0 : g < 0.66 ? 0.5 : 1;
      }
    }
    if (boite.max.x < f.x0 || boite.min.x > f.x1 || boite.max.z < f.z0 || boite.min.z > f.z1) return;
    // chaque sommet à sa place dans le lieu, une fois
    const n = p.length;
    if (monde.length < n) monde = new Float64Array(Math.ceil(n * 1.3));
    for (let k = 0; k < n; k += 3) {
      const x = p[k], y = p[k + 1], z = p[k + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
      monde[k] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
      monde[k + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
      monde[k + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
    }
    const mouille = eau && !(boite.min.y > niveau || boite.max.y < niveau);
    for (const [de, combien] of deNiveau) for (let k = de; k + 2 < de + combien; k += 3) {
      const a = (idx ? idx[k] : k) * 3, b = (idx ? idx[k + 1] : k + 1) * 3, c = (idx ? idx[k + 2] : k + 2) * 3;
      const ax = monde[a], ay = monde[a + 1], az = monde[a + 2], bx = monde[b], by = monde[b + 1], bz = monde[b + 2], cx = monde[c], cy = monde[c + 1], cz = monde[c + 2];
      const bas = Math.min(ay, by, cy);
      if (mouille && bas <= niveau && Math.max(ay, by, cy) >= niveau) {
        // le segment où le triangle coupe le plan de l'eau, marqué tous les demi-pas
        const pts = [];
        if ((ay - niveau) * (by - niveau) < 0) pts.push(coupe(ax, ay, az, bx, by, bz));
        if ((by - niveau) * (cy - niveau) < 0) pts.push(coupe(bx, by, bz, cx, cy, cz));
        if ((cy - niveau) * (ay - niveau) < 0) pts.push(coupe(cx, cy, cz, ax, ay, az));
        if (pts.length < 2) marquer(ax, az);
        else {
          const [[x0, z0], [x1, z1]] = pts, L = Math.hypot(x1 - x0, z1 - z0), nbp = Math.min(200, Math.ceil(L / (EP / 2)) + 1);
          for (let s = 0; s <= nbp; s++) marquer(x0 + ((x1 - x0) * s) / nbp, z0 + ((z1 - z0) * s) / nbp);
        }
      }
      if (bas > sol(ax, az) + 2.2) continue;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, aire = Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
      if (aire < 1e-4 || Math.abs(ny) / (2 * aire) > 0.55) continue;
      // des points tirés sur le triangle, un par quart de mètre carré (16 au plus)
      const nbp = Math.min(16, Math.max(1, Math.round(aire / 0.25)));
      for (let s = 0; s < nbp; s++) {
        let u = tirer(), v = tirer();
        if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const x = ax + ux * u + vx * v, y = ay + uy * u + vy * v, z = az + uz * u + vz * v, hy = y - sol(x, z);
        if (hy < -0.3 || hy > 2.2) continue;
        const i = Math.round((x - f.x0) / OP), j = Math.round((z - f.z0) / OP);
        if (i < 0 || j < 0 || i >= onx || j >= onz) continue;
        occ[j * onx + i] += (aire / nbp) * (1 - Math.max(0, hy) / 2.2);
      }
    }
  };
  const brut = () => { const eaux = []; if (marques) dist.forEach((v, k) => { if (!v) eaux.push(k); }); return { dens, rose, teinte, occ, eaux: Int32Array.from(eaux), feuilles: feuillage.n }; };
  const ajouter = (q) => {
    for (const [ici, la] of [[dens, q.dens], [rose, q.rose], [teinte, q.teinte], [occ, q.occ], [feuillage.n, q.feuilles]]) for (let k = 0; k < la.length; k++) ici[k] += la[k];
    for (const k of q.eaux) dist[k] = 0;
    marques += q.eaux.length;
  };
  const finir = () => {
    // (la canopée : deux flous en croix de rayon 2, les feuilles se répandent autour du houppier)
    for (let fois = 0; fois < 2; fois++) { dens = flouEnCroix(dens, cnx, cnz); rose = flouEnCroix(rose, cnx, cnz); teinte = flouEnCroix(teinte, cnx, cnz); }
    const dc = new Uint8Array(cn * 4);
    for (let c = 0; c < cn; c++) {
      const q = dens[c];
      dc[c * 4] = Math.round(Math.min(1, Math.max(0, (q - 0.4) / 6)) * 255);
      dc[c * 4 + 1] = q > 1e-3 ? Math.round((rose[c] / q) * 255) : 0;
      dc[c * 4 + 2] = q > 1e-3 ? Math.round((teinte[c] / q) * 255) : 0;
      dc[c * 4 + 3] = 255;
    }
    // (l'ombre : trois passes en croix de rayon 2, un mètre : à peu près une cloche d'un mètre et demi)
    let a = occ;
    for (let fois = 0; fois < 3; fois++) a = flouEnCroix(a, onx, onz);
    const ds = new Uint8Array(onx * onz);
    // (au pied d'un mur de 2 m, après le flou : environ 0,14 ; un cinquième plus sombre)
    for (let k = 0; k < ds.length; k++) ds[k] = Math.round((1 - 0.5 * (1 - Math.exp(-a[k] * 7))) * 255);
    // (l'eau : la distance, deux passes de chanfrein, 1 et √2)
    let contact = null;
    if (marques) {
      const d2 = Math.SQRT2, nx = enx, nz = enz;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        let v = dist[k];
        if (i > 0) v = Math.min(v, dist[k - 1] + 1);
        if (j > 0) {
          v = Math.min(v, dist[k - nx] + 1);
          if (i > 0) v = Math.min(v, dist[k - nx - 1] + d2);
          if (i < nx - 1) v = Math.min(v, dist[k - nx + 1] + d2);
        }
        dist[k] = v;
      }
      for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
        const k = j * nx + i;
        let v = dist[k];
        if (i < nx - 1) v = Math.min(v, dist[k + 1] + 1);
        if (j < nz - 1) {
          v = Math.min(v, dist[k + nx] + 1);
          if (i < nx - 1) v = Math.min(v, dist[k + nx + 1] + d2);
          if (i > 0) v = Math.min(v, dist[k + nx - 1] + d2);
        }
        dist[k] = v;
      }
      const d = new Uint8Array(nx * nz);
      for (let k = 0; k < d.length; k++) d[k] = Math.round(Math.min(1, (dist[k] * EP) / 2) * 255);
      contact = { d, nx, nz, x0: f.x0, z0: f.z0, pas: EP };
    }
    return { canopee: { d: dc, nx: cnx, nz: cnz, x0: f.x0, z0: f.z0, pas: CP }, ombre: { d: ds, nx: onx, nz: onz, x0: f.x0, z0: f.z0, pas: OP }, contact, feuillage: feuillage.finir() };
  };
  return { semer, feuillage, brut, ajouter, finir };
}

/** Un flou en croix de rayon 2 (dans un sens, puis dans l'autre) ; rien au-delà du bord. */
function flouEnCroix(a, nx, nz) {
  const b = new Float32Array(nx * nz), c = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    const o = j * nx;
    for (let i = 0; i < nx; i++) {
      if (i >= 2 && i < nx - 2) { const k = o + i; b[k] = (a[k - 2] + a[k - 1] + a[k] + a[k + 1] + a[k + 2]) / 5; continue; }
      let t = 0;
      for (let d = -2; d <= 2; d++) if (i + d >= 0 && i + d < nx) t += a[o + i + d];
      b[o + i] = t / 5;
    }
  }
  for (let j = 0; j < nz; j++) {
    const o = j * nx, dedans = j >= 2 && j < nz - 2;
    for (let i = 0; i < nx; i++) {
      const k = o + i;
      if (dedans) { c[k] = (b[k - 2 * nx] + b[k - nx] + b[k] + b[k + nx] + b[k + 2 * nx]) / 5; continue; }
      let t = 0;
      for (let d = -2; d <= 2; d++) if (j + d >= 0 && j + d < nz) t += b[k + d * nx];
      c[k] = t / 5;
    }
  }
  return c;
}

/**
 * Le sol : une grille de hauteurs (le terrain du lieu), aux couleurs du lieu et avec ses matières (styles.js).
 * Une grille fine autour du jeu, posée sur la grande ; la grande a un trou dessous (trou : l'étendue de la
 * fine), sinon, dans les creux (un cratère, un escalier taillé dans la pente), ses grandes facettes la percent.
 * carte : la carte du sol (carteDuSol), d'où la grille fine prend ses couleurs sans les recalculer ; la grille
 * fine laisse aussi les trous que le lieu demande (lieu.trouSol(x0, z0, x1, z1) : vrai pour sauter cette case).
 */
export function solEnRelief(lieu, e, leve = 0, trou = null, carte = null) {
  const nx = Math.round((e.x1 - e.x0) / e.pas), nz = Math.round((e.z1 - e.z0) / e.pas);
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), motif = new Float32Array(pos.length / 3);
  const c = new THREE.Color();
  // le bord de la grille fine suit les bords droits des grandes cases autour du trou (là où ils tombent pile sur lui) : sinon,
  // sur une pente, une fente s'ouvrait entre les deux grilles, où l'on voyait le ciel (jusqu'à 26 cm à Kinkaku-ji, sur la
  // colline : le propriétaire, le 2026-10-27, « des sortes de trous » entre les arbres)
  const G = carte && lieu.etendue, cale = (v, v0) => G && Math.abs((((v - v0) / G.pas) % 1 + 1) % 1) < 1e-6;
  const bordX = G && [cale(e.x0, G.x0), cale(e.x1, G.x0)], bordZ = G && [cale(e.z0, G.z0), cale(e.z1, G.z0)];
  const corde = (x, z, lelongX) => {
    const t = lelongX ? x : z, t0 = lelongX ? G.x0 : G.z0, a = t0 + Math.floor((t - t0) / G.pas + 1e-9) * G.pas, f = (t - a) / G.pas;
    const ha = lelongX ? lieu.terrain(a, z) : lieu.terrain(x, a), hb = lelongX ? lieu.terrain(a + G.pas, z) : lieu.terrain(x, a + G.pas);
    return ha + (hb - ha) * f;
  };
  for (let j = 0, k = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++, k += 3) {
      const x = e.x0 + i * e.pas, z = e.z0 + j * e.pas;
      let h = lieu.terrain(x, z) + leve;
      if (G && ((j === 0 && bordZ[0]) || (j === nz && bordZ[1]))) h = corde(x, z, true);
      else if (G && ((i === 0 && bordX[0]) || (i === nx && bordX[1]))) h = corde(x, z, false);
      pos[k] = x; pos[k + 1] = h; pos[k + 2] = z;
      const sur = carte && Math.round((x - carte.x0) / carte.pas);
      const [teinte, m] = carte ? carte.lire(sur, Math.round((z - carte.z0) / carte.pas)) : lieu.aspectSol(x, z, h);
      c.set(teinte);
      const n = 1 + 0.04 * (Math.sin(x * 1.3 + z * 0.7) * Math.sin(z * 1.1 - x * 0.4));
      col[k] = c.r * n; col[k + 1] = c.g * n; col[k + 2] = c.b * n;
      motif[k / 3] = m;
    }
  }
  // les cases que le lieu veut plus fines (lieu.solDetaille : le lit d'un ruisseau, les bords d'une rizière, un
  // escalier dans la pente) : chacune en DET × DET ; sur un bord qu'elle partage avec une case ordinaire, ses points
  // suivent le bord droit de celle-ci (pas de fente entre les deux)
  const DET = 4, detaille = carte && lieu.solDetaille ? new Uint8Array(nx * nz) : null;
  const caseFine = (i, j) => !!detaille && i >= 0 && j >= 0 && i < nx && j < nz && detaille[j * nx + i] === 1;
  const index = [], fines = [];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x0 = e.x0 + i * e.pas, z0 = e.z0 + j * e.pas, x1 = x0 + e.pas, z1 = z0 + e.pas;
      if (detaille && !lieu.trouSol?.(x0, z0, x1, z1) && lieu.solDetaille(x0, z0, x1, z1)) detaille[j * nx + i] = 1;
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, f = d + 1;
      const x0 = e.x0 + i * e.pas, z0 = e.z0 + j * e.pas, x1 = x0 + e.pas, z1 = z0 + e.pas;
      if (trou && x0 >= trou.x0 && x1 <= trou.x1 && z0 >= trou.z0 && z1 <= trou.z1) continue;
      // les trous de la grille fine que le lieu demande (l'entrée d'un tunnel : le sol y monterait devant)
      if (carte && lieu.trouSol?.(x0, z0, x1, z1)) continue;
      if (caseFine(i, j)) { fines.push([i, j]); continue; }
      index.push(a, d, b, b, d, f);
    }
  }
  const posPlus = [], colPlus = [], motifPlus = [];
  let base = (nx + 1) * (nz + 1);
  for (const [i, j] of fines) {
    const x0 = e.x0 + i * e.pas, z0 = e.z0 + j * e.pas, p = e.pas;
    const h00 = lieu.terrain(x0, z0), h10 = lieu.terrain(x0 + p, z0), h01 = lieu.terrain(x0, z0 + p), h11 = lieu.terrain(x0 + p, z0 + p);
    for (let v = 0; v <= DET; v++) {
      for (let u = 0; u <= DET; u++) {
        const fu = u / DET, fv = v / DET, x = x0 + fu * p, z = z0 + fv * p;
        let h;
        if (v === 0 && !caseFine(i, j - 1)) h = h00 + (h10 - h00) * fu;
        else if (v === DET && !caseFine(i, j + 1)) h = h01 + (h11 - h01) * fu;
        else if (u === 0 && !caseFine(i - 1, j)) h = h00 + (h01 - h00) * fv;
        else if (u === DET && !caseFine(i + 1, j)) h = h10 + (h11 - h10) * fv;
        else h = lieu.terrain(x, z);
        const [teinte, m] = carte.lire(Math.round((x - carte.x0) / carte.pas), Math.round((z - carte.z0) / carte.pas));
        c.set(teinte);
        const n = 1 + 0.04 * (Math.sin(x * 1.3 + z * 0.7) * Math.sin(z * 1.1 - x * 0.4));
        posPlus.push(x, h + leve, z);
        colPlus.push(c.r * n, c.g * n, c.b * n);
        motifPlus.push(m);
      }
    }
    for (let v = 0; v < DET; v++) {
      for (let u = 0; u < DET; u++) {
        const a = base + v * (DET + 1) + u, b = a + 1, d = a + DET + 1, f = d + 1;
        index.push(a, d, b, b, d, f);
      }
    }
    base += (DET + 1) * (DET + 1);
  }
  const joindre = (A, B) => { const R = new Float32Array(A.length + B.length); R.set(A); R.set(B, A.length); return R; };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(joindre(pos, posPlus), 3));
  g.setAttribute('color', new THREE.BufferAttribute(joindre(col, colPlus), 3));
  g.setAttribute('motif', new THREE.BufferAttribute(joindre(motif, motifPlus), 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * Où poussent les touffes d'herbe (balade.js, creerTouffes) : un texel de la carte sur cinq environ, d'herbe ou de sous-bois, loin des obstacles, jamais sous un
 * bâtiment, un plancher, un mur ou un rocher. Par carrés de 24 m : { carres : [combien dans chacun], matrices, couleurs, sols } (sols : le style doux seulement).
 */
export function placerTouffes(lieu, carte, style) {
  const monde = lieu.monde, herbeDouce = style.touffes || null, bordure = style.lisere || 0;
  // (les murs et les ronds, rangés par carrés de 4 m : un point ne regarde que ceux de son carré)
  const presDe = new Map(), clef = (i, j) => i * 100003 + j;
  const ranger = (sorte, o, gauche, droite, haut, bas) => {
    for (let j = Math.floor(haut / 4); j <= Math.floor(bas / 4); j++) for (let i = Math.floor(gauche / 4); i <= Math.floor(droite / 4); i++) {
      const c = clef(i, j);
      if (!presDe.has(c)) presDe.set(c, { ronds: [], murs: [] });
      presDe.get(c)[sorte].push(o);
    }
  };
  for (const o of monde.cercles) { const [cx, cz, r] = o, m = r + 0.21; ranger('ronds', o, cx - m, cx + m, cz - m, cz + m); }
  for (const o of monde.murs) { const [x0, z0, x1, z1, r] = o, m = r + 0.21; ranger('murs', o, Math.min(x0, x1) - m, Math.max(x0, x1) + m, Math.min(z0, z1) - m, Math.max(z0, z1) + m); }
  const RIEN = { ronds: [], murs: [] };
  const libre = (x, z) => {
    const y = lieu.terrain(x, z), pres = presDe.get(clef(Math.floor(x / 4), Math.floor(z / 4))) || RIEN;
    for (const [cx, cz, r] of pres.ronds) if ((x - cx) ** 2 + (z - cz) ** 2 < (r + 0.2) ** 2) return false;
    for (const [x0, z0, x1, z1, r] of pres.murs) {
      const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz || 1, f = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l));
      if (Math.hypot(x - x0 - f * dx, z - z0 - f * dz) < r + 0.2) return false;
    }
    for (const s of monde.surfaces) if (x >= s.x0 - 0.2 && x <= s.x1 + 0.2 && z >= s.z0 - 0.2 && z <= s.z1 + 0.2 && s.h > y - 0.5) return false;
    for (const [x0, x1, z0, z1, bas] of monde.blocs) if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && bas < y + 0.5) return false;
    return true;
  };
  const hasard = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const CARRE = 24, cases = new Map(), c = new THREE.Color();
  // (un bruit lisse : 0 à 1, une bosse par unité)
  const vague = (x, y) => { const i = Math.floor(x), j = Math.floor(y), l = (t) => t * t * (3 - 2 * t), u = l(x - i), v = l(y - j); return (hasard(i, j, 11) * (1 - u) + hasard(i + 1, j, 11) * u) * (1 - v) + (hasard(i, j + 1, 11) * (1 - u) + hasard(i + 1, j + 1, 11) * u) * v; };
  for (let j = 0; j < carte.nz; j++) {
    for (let i = 0; i < carte.nx; i++) {
      const [teinte, m] = carte.lire(i, j);
      if (m !== MATIERES.herbe && m !== MATIERES.sousBois) continue;
      // pas tout près de la bordure d'une autre matière (un chemin) : les touffes restent dans l'herbe
      const voisin = (di, dj) => carte.lire(Math.min(carte.nx - 1, Math.max(0, i + di)), Math.min(carte.nz - 1, Math.max(0, j + dj)))[1] === m;
      const bord = !voisin(1, 0) || !voisin(-1, 0) || !voisin(0, 1) || !voisin(0, -1);
      // (le style doux, style.lisere : au contraire, l'herbe d'une pelouse est plus drue à son bord, où ses touffes débordent un peu sur le
      // chemin : le liseré feuillu des pelouses, sur les captures du propriétaire ; plus d'une case de bord sur deux en a une)
      const lisere = bord && bordure && m === MATIERES.herbe;
      // (le style doux, la V4 : les touffes de la pelouse poussent par bouquets, un tous les trois mètres environ, et de rares brins entre eux ; semées partout pareil,
      // elles la criblaient. Pas plus nombreuses : la même part en tout)
      const bouquet = herbeDouce && m === MATIERES.herbe ? 0.66 * Math.max(0, vague(i * carte.pas / 2.8, j * carte.pas / 2.8) - 0.46) / 0.54 + 0.09 : 0.2;
      if (hasard(i, j, 1) > (lisere ? bordure : m === MATIERES.herbe ? bouquet : 0.14) || (bord && !lisere)) continue;
      const x = carte.x0 + (i + hasard(i, j, 2) - 0.5) * carte.pas, z = carte.z0 + (j + hasard(i, j, 3) - 0.5) * carte.pas;
      if (!libre(x, z)) continue;
      const cle = `${Math.floor(x / CARRE)},${Math.floor(z / CARRE)}`;
      if (!cases.has(cle)) cases.set(cle, []);
      c.setHex(teinte);
      // (le style doux : la couleur du sol sous la touffe, que la touffe prend au loin ; l'herbe du sol y est plus claire, style.herbe)
      const H = m === MATIERES.herbe && style.herbe, sol = [c.r * (H ? H[0] : 1), c.g * (H ? H[1] : 1), c.b * (H ? H[2] : 1)];
      // (le style doux : les touffes d'un vert plus frais que le sol clair où elles poussent, style.touffes)
      if (herbeDouce && m === MATIERES.herbe) c.setRGB(c.r * herbeDouce[0], c.g * herbeDouce[1], c.b * herbeDouce[2]);
      const k = 0.9 + hasard(i, j, 4) * 0.2;
      cases.get(cle).push([x, lieu.terrain(x, z) - 0.02, z, hasard(i, j, 5) * 6.3, 0.75 + hasard(i, j, 6) * 0.6, c.r * k, c.g * k, c.b * k, ...sol]);
    }
  }
  let n = 0;
  for (const liste of cases.values()) n += liste.length;
  const carres = [], matrices = new Float32Array(n * 16), couleurs = new Float32Array(n * 3), sols = new Float32Array(style.doux ? n * 3 : 0), o = new THREE.Object3D();
  let q = 0;
  for (const liste of cases.values()) {
    // (le style doux : dans le désordre ; la qualité de l'image, qualite.js, peut n'en dessiner qu'une part : l'herbe s'éclaircit partout, sans trou)
    if (style.doux) liste.sort((a, b) => hasard(a[0], a[2], 9) - hasard(b[0], b[2], 9));
    carres.push(liste.length);
    for (const [x, y, z, ry, e, r, g, b, sr, sg, sb] of liste) {
      o.position.set(x, y, z);
      o.rotation.set(0, ry, 0);
      o.scale.setScalar(e);
      o.updateMatrix();
      o.matrix.toArray(matrices, q * 16);
      couleurs[q * 3] = r; couleurs[q * 3 + 1] = g; couleurs[q * 3 + 2] = b;
      if (style.doux) { sols[q * 3] = sr; sols[q * 3 + 1] = sg; sols[q * 3 + 2] = sb; }
      q++;
    }
  }
  return { carres, matrices, couleurs, sols };
}
