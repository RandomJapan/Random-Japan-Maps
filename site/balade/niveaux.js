// ================================================================
//  Quelle version de chaque morceau dessiner (V4.1, 2026-12-28) : la fine de près, une plus simple au loin. Deux sortes de versions :
//   - celles que l'atelier a dessinées exprès (atelier.niveau, modeles3d.js : pres, moyen, loin), choisies à la distance du morceau, selon la qualité (qualite.js, detail) ;
//   - les légères, calculées par les ouvriers une fois le lieu livré (alleger.js) : chacune connaît son écart à la vraie forme, en mètres. On prend la plus simple dont l'écart
//     tient dans `seuil` pixels de l'écran, là où est le morceau : un écran fin, des jumelles, une image réduite pour un vieux téléphone, tout cela se règle tout seul.
//  Rien d'autre n'en dépend : les obstacles, les secrets, les talents et les personnages lisent les vraies formes, jamais ces versions.
//  Pour changer de version, on change la liste des triangles (l'index) de la géométrie ; ses sommets restent les mêmes.
// ================================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';

/** On revient à une version plus fine un peu plus tard qu'on ne l'a quittée : pas d'aller-retour au bord. */
const RETENUE = 1.18;

/** Les niveaux d'un lieu. doux : le style doux (l'autre garde les siens, dessinés par l'atelier, et ne reçoit pas de versions légères). */
export function creerNiveaux(doux) {
  // fixes : ce qui ne bouge pas ; vivants : ce qui marche. { geo, base : [index, départ, combien], paliers, boite (du morceau entier), place (du carreau), n, legeres, k, ombre }
  const fixes = [], vivants = [], centre = new THREE.Vector3();
  let texel = 0.08, livraisons = 0;
  const montrer = (p, v) => { const { geo } = p; if (geo.index !== v[0]) geo.index = v[0]; geo.setDrawRange(v[1], v[2]); };
  const atelier = (p, n) => [p.base[0], ...[p.paliers.pres, p.paliers.moyen, p.paliers.loin][n]];
  /**
   * Dans la carte des ombres, toujours une version légère : la plus simple dont l'écart tient dans un point et demi de la carte, trois pour une forêt (la seule dont la
   * première version s'écarte de plus de 10 cm, alleger.js, SORTES : l'ombre d'une cime est déjà floue) ; à défaut, celle de loin de l'atelier.
   */
  const choisirOmbre = (p) => {
    let o = p.paliers ? atelier(p, 2) : p.base;
    if (p.legeres) { const permis = texel * (p.legeres[0].ecart > 0.1 ? 3 : 1.5); for (const v of p.legeres) if (v.ecart <= permis) o = v.v; }
    p.ombre = o;
  };
  const ombrer = (m, p) => {
    if (!doux) return;
    choisirOmbre(p);
    const { geo } = p; let i = null, d = 0, n = 0;
    m.onBeforeShadow = () => { i = geo.index; d = geo.drawRange.start; n = geo.drawRange.count; montrer(p, p.ombre); };
    m.onAfterShadow = () => { geo.index = i; geo.setDrawRange(d, n); };
  };
  /** Ses versions légères, telles que l'ouvrier les a livrées : [[écart, départ (octets), combien], …]. */
  const donner = (p, listes, court, tampon) => {
    p.legeres = listes.map(([ecart, de, n]) => ({ ecart, v: [new THREE.BufferAttribute(new (court ? Uint16Array : Uint32Array)(tampon, de, n), 1), 0, n] }));
    choisirOmbre(p);
  };
  return {
    fixes, vivants,
    /** Un maillage immobile (un carreau, ou un morceau entier). paliers : ceux de l'atelier, s'il en a ; boite : celle du morceau entier, d'où se mesure leur distance. */
    fixe(m, { paliers = null, boite = null, ombre = true } = {}) {
      const geo = m.geometry;
      if (!paliers && (!doux || !geo.index)) return;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const p = { geo, paliers, boite, place: doux ? geo.boundingBox.clone().applyMatrix4(m.matrixWorld) : null, n: 0, k: -1, legeres: null, base: [geo.index, 0, Infinity], ombre: null };
      if (paliers) geo.setDrawRange(...paliers.pres);
      if (ombre && (paliers || m.castShadow)) ombrer(m, p);
      geo.userData.niveau = p;
      fixes.push(p);
    },
    /** Un personnage, une bête : m, son maillage d'une seule peau (allures.js, fondre). */
    vivant(m) {
      const geo = m.geometry;
      if (!doux || !geo.index || geo.userData.niveau) return;
      const p = { geo, m, paliers: null, n: 0, k: -1, legeres: null, base: [geo.index, 0, Infinity], ombre: null };
      ombrer(m, p);
      geo.userData.niveau = p;
      vivants.push(p);
    },
    /** Les versions légères arrivent d'un ouvrier (alleger.js) ; trouver(numéro) : la géométrie de la page. */
    async relier({ plan, tampon }, trouver, attendre) {
      for (const [cle, court, parts] of plan) {
        await attendre();
        const geo = trouver(cle);
        if (!geo) continue;
        const cibles = geo.userData.tuiles || [geo];
        parts.forEach((listes, i) => { const p = cibles[i]?.userData.niveau; if (p && listes.length) donner(p, listes, court, tampon); });
      }
      livraisons++;
    },
    /** Combien d'ouvriers ont livré leurs versions légères (pour les essais). */
    get livraisons() { return livraisons; },
    /** La carte des ombres change de finesse : point, la taille d'un de ses points (m). */
    ombres(point) { if (Math.abs(point - texel) < 1e-6) return; texel = point; for (const p of fixes) if (p.ombre) choisirOmbre(p); for (const p of vivants) choisirOmbre(p); },
    /** À chaque image. detail : [près, moyen], en mètres (qualite.js) ; hauteur : celle de l'image, en points ; seuil : l'écart permis, en pixels (0 : aucun). */
    choisir(camera, detail, hauteur, seuil) {
      const parMetre = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / hauteur) * seuil, q = camera.position;
      // (k : la version légère ; −1 : aucune)
      const legere = (p, d) => { let k = -1; const permis = d * parMetre; p.legeres.forEach((v, i) => { if (v.ecart * (i <= p.k ? 1 / RETENUE : 1) <= permis) k = i; }); return k; };
      for (const p of fixes) {
        let n = p.n;
        if (p.paliers) { const d = p.boite.distanceToPoint(q); n = d < detail[0] + (n === 0 ? 2 : 0) ? 0 : d < detail[1] + (n < 2 ? 2 : 0) ? 1 : 2; }
        const k = p.legeres && (!p.paliers || n === 2) ? legere(p, p.place.distanceToPoint(q)) : -1;
        if (n === p.n && k === p.k) continue;
        p.n = n; p.k = k;
        montrer(p, k >= 0 ? p.legeres[k].v : p.paliers ? atelier(p, n) : p.base);
      }
      for (const p of vivants) {
        if (!p.legeres) continue;
        // (sa place : l'os qui le porte, déjà calculée pour l'image d'avant)
        const d = Math.max(0, centre.setFromMatrixPosition(p.m.skeleton.bones[0].matrixWorld).distanceTo(q) - 1), k = legere(p, d);
        if (k !== p.k) { p.k = k; montrer(p, k >= 0 ? p.legeres[k].v : p.base); }
      }
    },
    /** Le temps d'une image à part (le plan, l'image des toits) : tout le décor au niveau n de l'atelier (0 : de près, 2 : de loin), sans ses versions légères. Renvoie de quoi tout remettre. */
    imposer(n) {
      const gardes = fixes.map((p) => [p, p.geo.index, p.geo.drawRange.start, p.geo.drawRange.count]);
      for (const p of fixes) montrer(p, p.paliers ? atelier(p, n) : p.base);
      return () => { for (const [p, i, d, l] of gardes) { p.geo.index = i; p.geo.setDrawRange(d, l); } };
    },
  };
}
