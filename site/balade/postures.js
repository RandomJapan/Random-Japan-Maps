// ================================================================
//  Les postures et les gestes des personnages du style doux (la refonte graphique du 2026-12-22) : ce que font les articulations.
//  - creerPosture : le corps qu'on pose (le buste qui se penche depuis les hanches, les pieds plantés pendant que le bassin descend, une main
//    qui va toucher un point), le même pour le voyageur et pour les passants ;
//  - creerFondu : d'une pose à la suivante sans saut (un geste qui finit, qu'on interrompt, un siège…) ;
//  - GESTES : les gestes d'une action, chacun avec sa durée, le moment où l'action fait effet (effet : la main touche l'objet), et ce qui le tient
//    (tenu : la dernière pose dure tant qu'on ne dit rien). balade.js : jouerGeste.
//  Le repère : z devant, y vers le haut, le côté droit en −x ; les membres : 0 à droite, 1 à gauche.
// ================================================================
import { JAMBE, amenerMain, amorti, plierJambe, rampe } from './allures.js';

const mele = (a, b, t) => a + (b - a) * t;

/**
 * Où sont les deux poignées des rames, dans le repère du rameur assis à (0, y, z) de la barque et tourné vers la poupe : [sa main droite, sa gauche].
 * rames : les deux pivots aux tolets (bâbord, tribord) ; poignee : la poignée d'une rame, dans son repère, côté tribord.
 */
export function poigneesRames(rames, { y, z, poignee, echelle = 1, sortie }) {
  rames.forEach((r, i) => {
    const s = i ? 1 : -1, p = sortie[i].set(s * poignee[0], poignee[1], 0).applyEuler(r.rotation).add(r.position);
    p.set(-p.x, p.y - y, z - p.z).divideScalar(echelle);
  });
  return [sortie[1], sortie[0]];
}

/** Le corps d'un personnage à deux jambes : ses pivots (danseur : tout le corps ; corps : le buste, la tête, les bras ; jambes, bras, tete) et ses membres. */
export function creerPosture(THREE, { danseur, corps, jambes, bras, tete, membres }) {
  const v = new THREE.Vector3(), angles = {}, H = JAMBE.hanche, XB = bras.map((b) => b.position.x), XJ = jambes.map((j) => j.position.x), YB = bras[0].position.y, YT = tete.position.y;
  const K = {
    danseur, corps, jambes, bras, tete, membres, hausse: 0, aplomb: 0,
    coude: (i, a) => { membres.bras[i].bas.rotation.x = a; },
    genou: (i, a) => { membres.jambes[i].bas.rotation.x = a; },
    pied: (i, a) => { membres.jambes[i].bout.rotation.x = a; },
    /** Tout droit, au repos. */
    remise() {
      danseur.position.set(0, 0, 0); danseur.rotation.set(0, 0, 0);
      corps.position.set(0, 0, 0); corps.rotation.set(0, 0, 0);
      tete.position.y = YT; tete.rotation.set(0, 0, 0);
      K.hausse = 0;
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        jambes[i].position.set(XJ[i], H, 0); jambes[i].rotation.set(0, 0, 0);
        bras[i].position.set(XB[i], YB, 0); bras[i].rotation.set(0, 0, s * 0.12); bras[i].scale.y = 1;
        membres.bras[i].bas.rotation.set(-0.16, 0, 0); membres.bras[i].bout.rotation.set(0, 0, 0);
        membres.jambes[i].bas.rotation.set(0, 0, 0); membres.jambes[i].bout.rotation.set(0, 0, 0);
      }
    },
    /** Le buste penché en avant (penche), sur le côté (roulis), tourné (torsion), autour des hanches ; hausse : de combien les hanches montent ; avance : devant. */
    buste(penche, roulis = 0, torsion = 0, hausse = K.hausse, avance = 0) {
      K.hausse = hausse;
      corps.rotation.set(penche, torsion, roulis);
      v.set(0, H, 0).applyEuler(corps.rotation);
      corps.position.set(-v.x, H + hausse - v.y, avance - v.z);
      for (let i = 0; i < 2; i++) jambes[i].position.set(XJ[i], H + hausse, avance);
    },
    /** Les pieds plantés, le bassin où il est (K.hausse) : pieds[i] = [z, y (0 : au sol), pointe (+ : le talon levé)]. */
    planter(p0, p1, avance = 0) {
      [p0, p1].forEach(([z, y = 0, p = 0], i) => {
        plierJambe(JAMBE.cuisse, JAMBE.tibia, H + K.hausse, z - avance, JAMBE.cheville + y, p, angles);
        jambes[i].rotation.x = angles.hanche;
        K.genou(i, angles.genou);
        K.pied(i, angles.pied);
      });
    },
    /**
     * Debout sans marcher (V4) : le poids passe d'une jambe à l'autre et y reste quelques secondes, au lieu d'un corps droit comme un piquet. Le bassin va
     * au-dessus du pied qui porte, l'épaule de ce côté descend, l'autre genou se relâche, le talon à peine levé. Les pieds ne bougent pas. À appeler après
     * buste. debout : ses deux pieds sont au sol ; dès qu'il repart, tout revient dans l'axe. Renvoie ce que la tête compense (radians).
     */
    poids(dt, temps, debout) {
      const s = Math.sin(temps * 0.43), a = (2 * rampe(-0.4, 0.4, s) - 1) * (K.aplomb = amorti(K.aplomb, debout ? 1 : 0, debout ? 2.4 : 10, dt));
      const dx = 0.021 * a, libre = [Math.max(0, a), Math.max(0, -a)];
      if (debout) K.planter([0.012 + 0.034 * libre[0], 0.014 * libre[0], 0.3 * libre[0]], [-0.006 + 0.034 * libre[1], 0.014 * libre[1], 0.3 * libre[1]]);
      corps.position.x += dx; corps.rotation.z -= 0.042 * a;
      for (let i = 0; i < 2; i++) {
        jambes[i].position.x += dx; jambes[i].rotation.z = -dx / H; membres.jambes[i].bout.rotation.z = dx / H;
        // (le bras du côté libre s'écarte et plie un peu plus)
        bras[i].rotation.z += (i ? 1 : -1) * 0.07 * libre[i]; bras[i].rotation.x -= 0.07 * libre[i]; membres.bras[i].bas.rotation.x -= 0.14 * libre[i];
      }
      return 0.03 * a;
    },
    /** La main i au point x, y, z du repère du buste. */
    main(i, x, y, z) { amenerMain(membres.bras[i], v.set(x, y, z)); },
    /** Ramer : le buste qui se penche puis se redresse (o = −1 : l'attaque, bras tendus ; 1 : la fin du coup), les jambes qui poussent, les mains sur les poignées. */
    ramer(o, poignees) {
      K.buste(0.09 - 0.21 * o, 0, 0, 0.02);
      for (let i = 0; i < 2; i++) { jambes[i].rotation.x = -1.32 + 0.12 * o; K.genou(i, 0.75 - 0.35 * o); const p = poignees[i]; K.mainAuSol(i, p.x, p.y, p.z); }
    },
    /** La main i au point x, y, z du repère du personnage (le sol en 0) : le buste penché ne la dévie pas. */
    mainAuSol(i, x, y, z) {
      v.set(x, y, z).sub(corps.position);
      v.applyQuaternion(corps.quaternion.clone().invert());
      amenerMain(membres.bras[i], v);
    },
    /** La marche ou la course du moment (creerMarcheur). */
    marcher(m) {
      K.buste(m.penche, m.roulis, m.torsion, m.bassin);
      for (let i = 0; i < 2; i++) {
        const j = m.jambes[i], b = m.bras[i];
        jambes[i].rotation.x = j.hanche; K.genou(i, j.genou); K.pied(i, j.pied);
        bras[i].rotation.x = b.epaule; bras[i].rotation.z = b.ecart; K.coude(i, b.coude);
      }
    },
    /** Assis : les cuisses à plat sur le siège, les jambes qui pendent. */
    asseoir(balance = 0) {
      K.buste(-0.03, 0, 0, 0.02);
      for (let i = 0; i < 2; i++) {
        jambes[i].rotation.x = -1.5; jambes[i].rotation.z = (i ? 1 : -1) * 0.07;
        K.genou(i, 1.32 + (i ? -1 : 1) * balance); K.pied(i, 0.16);
        bras[i].rotation.x = -0.42; bras[i].rotation.z = (i ? -1 : 1) * 0.02; K.coude(i, -0.62);
      }
    },
  };
  return K;
}

/** D'une pose à la suivante : quand la clé change, on part de ce qui était affiché et l'on rejoint la nouvelle pose en duree secondes. */
export function creerFondu(THREE, os) {
  const q = os.map(() => new THREE.Quaternion()), p = os.map(() => new THREE.Vector3());
  let cle = null, t = 1, duree = 0.2;
  return {
    /** À appeler avant de poser (les os sont encore comme à l'image d'avant). */
    avant(nouvelle, d = 0.2) {
      if (nouvelle === cle) return;
      if (cle !== null) { os.forEach((o, i) => { q[i].copy(o.quaternion); p[i].copy(o.position); }); t = 0; duree = d; }
      cle = nouvelle;
    },
    /** À appeler une fois la nouvelle pose mise. */
    apres(dt) {
      if (t >= 1) return;
      t = Math.min(1, t + dt / duree);
      const e = t * t * (3 - 2 * t);
      os.forEach((o, i) => { o.quaternion.slerpQuaternions(q[i], o.quaternion, e); o.position.lerpVectors(p[i], o.position, e); });
    },
    couper() { t = 1; },
  };
}

/**
 * Les gestes des actions. poser(K, t, o) : la pose à l'instant t ; duree : quand il est fini ; effet : quand l'action a lieu (la main touche, l'objet est
 * pris) ; tenu : la fin dure tant que l'action n'est pas finie ; boucle : il recommence. o : objet (un Object3D pris par le geste : il est mis à sa place à
 * chaque instant, dans le repère du personnage), y : la hauteur de ce qu'on touche, au-dessus de ses pieds ; z : sa distance ; vise : l'angle de la tête
 * pour le regarder (+ : vers le bas) ; visage(nom) : 'normal', 'content'.
 */
const { sin, PI, max, min } = Math, cote = (i) => (i ? 1 : -1), bosse = (a, b, t) => (t <= a || t >= b ? 0 : sin(((t - a) / (b - a)) * PI) ** 2);
const REPOS = (s) => [s * 0.25, 0.45, 0.03], entre = (a, b, t) => a.map((v, k) => mele(v, b[k], t));
/** Un petit oui de la tête de temps en temps : vers 0,3 s, puis toutes les trois secondes environ, jamais deux fois pareil. */
const hoche = (t) => bosse(0.15, 0.6, t) + 0.8 * bosse(0.1, 0.5, (t + 0.4 * sin(t * 0.37)) % 3.1) * (t > 1.5 ? 1 : 0);
/** Les deux mains à un endroit du buste (ou du monde, au sol) : k, de leur place au repos (0) à l'endroit voulu (1). */
const mains = (K, k, x, y, z, monde = false) => { for (let i = 0; i < 2; i++) { const p = entre(REPOS(cote(i)), [cote(i) * x, y, z], k); K[monde ? 'mainAuSol' : 'main'](i, p[0], p[1], p[2]); } };
/** Les mains croisées dans le dos (k : 0 à 1). */
const mainsAuDos = (K, k) => { for (let i = 0; i < 2; i++) { K.bras[i].rotation.set(0.52 * k, 0, cote(i) * (0.12 - 0.42 * k)); K.coude(i, mele(-0.16, -0.62, k)); } };
/** Le corps qui descend de k (0 à 1 : accroupi) : le bassin, le pied droit devant, le talon gauche qui se lève. */
const accroupi = (K, k, penche, avance = -0.05) => { K.buste(penche, 0, 0, -0.228 * k, avance * k); K.planter([0.02 + 0.06 * k], [-0.01 - 0.07 * k, 0.05 * k, 0.62 * k]); };

export const GESTES = {
  // ramasser : regarder par terre, plier les genoux, tendre les mains, saisir, se relever l'objet contre soi, puis le montrer, tout content
  ramasser: {
    duree: 2.0, effet: 0.62, tenu: true,
    poser(K, t, o) {
      const y = o.y ?? 0.1, z = o.z ?? 0.34;
      // (posé haut, sur une table, un muret : il se penche à peine)
      const profond = 1 - rampe(0.12, 0.62, y);
      const regarde = rampe(0, 0.2, t), bas = rampe(0.12, 0.46, t) * (1 - rampe(0.74, 1.12, t)), tend = rampe(0.2, 0.52, t), leve = rampe(1.2, 1.5, t), releve = rampe(0.72, 1.12, t);
      const petit = sin(max(0, t - 1.5) * 5) * 0.012 * leve, saute = sin(PI * leve);
      accroupi(K, bas * profond, 0.1 * regarde * (1 - releve) + mele(0.26, 0.98, profond) * bas - 0.05 * leve);
      if (leve > 0) { K.buste(-0.05 * leve, 0, 0, 0.03 * saute + petit); K.planter([0.03, 0.02 * saute], [-0.02, 0.02 * saute]); }
      K.tete.rotation.x = 0.3 * regarde * (1 - releve) - 0.38 * bas * profond + 0.14 * releve * (1 - leve) - 0.14 * leve;
      // les mains : au sol de part et d'autre de l'objet, puis contre le ventre, puis levées en V (la tête est grosse : elles passent à côté)
      for (let i = 0; i < 2; i++) {
        const s = cote(i), V = K.bras[i], p = entre(entre(REPOS(s), [s * 0.075, y + 0.03, z], tend), [s * 0.085, 0.6, 0.27], releve);
        K.mainAuSol(i, p[0], p[1], p[2]);
        if (leve > 0) {
          const x0 = V.rotation.x, z0 = V.rotation.z, c0 = K.membres.bras[i].bas.rotation.x;
          V.rotation.x = mele(x0, -0.35, leve); V.rotation.z = mele(z0, s * 2.12, leve); K.coude(i, mele(c0, -0.3, leve));
        }
      }
      if (o.objet) {
        const h = o.haut ?? 1.66;
        o.objet.position.set(0, mele(mele(y, 0.6, releve), h, leve) + petit * 2, mele(mele(z, 0.3, releve), 0.02, leve) + 0.16 * saute);
        o.objet.rotation.y = leve * (t - 1.2) * 1.6;
      }
      o.visage?.(t > 1.25 ? 'content' : 'normal');
    },
  },
  // parler : un petit salut de la tête, les mains jointes devant soi ; il écoute, il approuve, une main s'ouvre de temps en temps
  parler: {
    duree: 0.5, effet: 0, boucle: true,
    poser(K, t, o) {
      const e = rampe(0, 0.35, t), oui = hoche(t), g = bosse(1.4, 2.9, t % 6.4), d = bosse(4.4, 5.8, t % 6.4);
      K.buste(0.05 * e + 0.05 * oui, 0.018 * sin(t * 1.1), 0.05 * (g - d), 0.004 * sin(t * 2.1) - 0.004);
      K.planter([0.025], [-0.015]);
      for (let i = 0; i < 2; i++) { const s = cote(i), k = i ? d : g, p = entre(entre(REPOS(s), [s * 0.036, 0.555, 0.22], e), [s * 0.25, 0.66 + 0.02 * sin(t * 7), 0.22], k); K.main(i, p[0], p[1], p[2]); }
      K.tete.rotation.set((o.vise ?? 0) * e + 0.2 * oui, 0.05 * sin(t * 0.7), 0.06 * sin(t * 0.53) * e);
    },
  },
  // regarder : les mains dans le dos, la tête levée ou baissée vers ce qu'on regarde, un peu penché dessus
  regarder: {
    duree: 0.5, effet: 0, boucle: true,
    poser(K, t, o) {
      const e = rampe(0, 0.4, t), v = o.vise ?? 0;
      K.buste((0.04 + max(0, v) * 0.35) * e, 0.012 * sin(t * 0.9), 0, 0.004 * sin(t * 2.1) - 0.004);
      K.planter([0.025], [-0.02]);
      mainsAuDos(K, e);
      K.tete.rotation.set(v * 0.65 * e, 0.13 * sin(t * 0.62) * e, 0.05 * sin(t * 0.41) * e);
    },
  },
  // lire : penché vers le panneau, les mains sur les cuisses, les yeux qui suivent les lignes
  lire: {
    duree: 0.5, effet: 0, boucle: true,
    poser(K, t, o) {
      const e = rampe(0, 0.4, t), ligne = (t * 0.55) % 1, yeux = ligne < 0.85 ? mele(0.14, -0.14, ligne / 0.85) : mele(-0.14, 0.14, (ligne - 0.85) / 0.15);
      K.buste(0.2 * e, 0, 0, -0.012 * e);
      K.planter([0.02], [-0.02]);
      mains(K, e, 0.13, 0.5, 0.14);
      K.tete.rotation.set((-0.12 + (o.vise ?? 0) * 0.5) * e, yeux * rampe(0.5, 0.9, t), 0);
    },
  },
  // écouter : une main derrière l'oreille, la tête penchée de ce côté
  ecouter: {
    duree: 0.5, effet: 0, boucle: true,
    poser(K, t) {
      const e = rampe(0, 0.35, t);
      K.buste(0.08 * e, -0.06 * e, 0.12 * e, 0.003 * sin(t * 2.1));
      K.planter([0.03], [-0.02]);
      const p = entre(REPOS(-1), [-0.375, 1.0, 0.06], e); K.main(0, p[0], p[1], p[2]);
      const q = entre(REPOS(1), [0.1, 0.55, 0.19], e); K.main(1, q[0], q[1], q[2]);
      K.tete.rotation.set(0.04 * e, 0.22 * e, -0.1 * e + 0.025 * sin(t * 1.3));
    },
  },
  // toucher : la main droite s'avance, se pose, reste un instant, revient
  toucher: {
    duree: 1.35, effet: 0.42,
    poser(K, t, o) {
      const k = rampe(0.04, 0.42, t) * (1 - rampe(0.95, 1.35, t)), y = min(1.02, max(0.4, o.y ?? 0.72));
      K.buste(0.16 * k + (y < 0.6 ? 0.2 * k : 0), 0, 0.18 * k, -0.01 * k);
      K.planter([0.06 * k + 0.012], [-0.04 * k - 0.006, 0.012 * k, 0.16 * k]);
      const p = entre(REPOS(-1), [-0.06, y, 0.42], k); K.mainAuSol(0, p[0], p[1], p[2]);
      const q = entre(REPOS(1), [0.13, 0.54, 0.16], k * 0.6); K.main(1, q[0], q[1], q[2]);
      K.tete.rotation.set((o.vise ?? 0.05) * 0.5 * k, -0.1 * k, 0);
    },
  },
  // tamponner : le tampon levé, puis pressé d'un coup sur la table, le corps qui appuie
  tamponner: {
    duree: 1.4, effet: 0.62,
    poser(K, t, o) {
      const e = rampe(0, 0.22, t) * (1 - rampe(1.05, 1.4, t)), haut = bosse(0.12, 0.66, t), appui = rampe(0.5, 0.62, t) * (1 - rampe(0.86, 1.1, t)), y = min(0.8, max(0.45, o.y ?? 0.66));
      K.buste(0.12 * e + 0.16 * appui, 0, 0.06 * e, -0.02 * appui);
      K.planter([0.03], [-0.03]);
      const p = entre(REPOS(-1), [-0.05, y + 0.22 * haut, 0.32], e); K.mainAuSol(0, p[0], p[1], p[2]);
      const q = entre(REPOS(1), [0.12, y, 0.26], e); K.mainAuSol(1, q[0], q[1], q[2]);
      K.tete.rotation.x = 0.26 * e;
    },
  },
  // caresser : accroupi (ou penché, pour un grand cerf), la main qui va et vient doucement
  caresser: {
    duree: 1.1, effet: 0.4, boucle: true,
    poser(K, t, o) {
      const y = o.y ?? 0.45, z = min(0.5, max(0.34, o.z ?? 0.42)), k = rampe(0, 0.38, t), p0 = 1 - rampe(0.35, 0.78, y), va = sin(t * 5.2);
      accroupi(K, 0.72 * k * p0, k * mele(0.12, 0.5, p0));
      const p = entre(REPOS(-1), [-0.05, y + 0.012 * Math.cos(t * 10.4), z + 0.045 * va], k); K.mainAuSol(0, p[0], p[1], p[2]);
      const q = entre(REPOS(1), [0.13, 0.4, 0.2], k); K.main(1, q[0], q[1] + 0.08 * (1 - p0), q[2]);
      K.tete.rotation.set(k * mele(0.12, -0.12, p0), 0.04 * va * k, 0.07 * sin(t * 1.4) * k);
      o.visage?.(t > 0.5 ? 'content' : 'normal');
    },
  },
  // prendre : à hauteur de main, des deux mains, puis contre soi, pour le regarder
  prendre: {
    duree: 1.7, effet: 0.55, tenu: true,
    poser(K, t, o) {
      const y = min(1.0, max(0.3, o.y ?? 0.7)), z = min(0.48, o.z ?? 0.42), tend = rampe(0.05, 0.5, t), revient = rampe(0.66, 1.05, t), va = tend * (1 - revient), petit = 0.008 * sin(t * 4) * revient;
      K.buste((0.12 + 0.4 * (1 - rampe(0.3, 0.75, y))) * va, 0, 0, -0.03 * va + petit);
      K.planter([0.03 + 0.03 * va], [-0.02 - 0.03 * va, 0.01 * va, 0.14 * va]);
      for (let i = 0; i < 2; i++) { const s = cote(i), p = entre(entre(REPOS(s), [s * 0.07, y, z], tend), [s * 0.075, 0.66, 0.25], revient); K.mainAuSol(i, p[0], p[1], p[2]); }
      if (o.objet) o.objet.position.set(0, mele(y, 0.68, revient) + petit, mele(z, 0.29, revient));
      K.tete.rotation.set(mele(0.12 * tend, 0.24, revient), 0, 0.04 * sin(t * 1.7) * revient);
      o.visage?.(t > 1.15 ? 'content' : 'normal');
    },
  },
  // lancer : le bras part en arrière, le corps tourne, puis la main fouette vers l'avant
  lancer: {
    duree: 1.15, effet: 0.4,
    poser(K, t) {
      const arme = rampe(0, 0.24, t) * (1 - rampe(0.27, 0.42, t)), jette = rampe(0.27, 0.42, t), fin = 1 - rampe(0.7, 1.15, t), j = jette * fin;
      K.buste(-0.14 * arme + 0.24 * j, 0, -0.5 * arme + 0.36 * j, -0.02 * j);
      K.planter([-0.05 * arme - 0.05 * j, 0.03 * j, 0.4 * j], [0.07 * (arme + j)]);
      const V = K.bras[0].rotation, a = max(arme, j);
      V.x = arme * 0.9 - j * 1.35; V.z = -0.12 - 1.35 * arme - 0.05 * j; K.coude(0, -0.16 - 1.0 * arme * (1 - jette));
      K.bras[1].rotation.x = -0.9 * arme + 0.5 * j; K.coude(1, -0.16 - 0.4 * a);
      K.tete.rotation.set(-0.05 * a, 0.42 * arme - 0.3 * j, 0);
    },
  },
  // offrir, poser devant soi : l'objet tenu des deux mains, on s'incline, on le pose, on recule les mains
  offrir: {
    duree: 1.5, effet: 0.62,
    poser(K, t, o) {
      const y = min(0.95, max(0.25, o.y ?? 0.6)), tient = rampe(0, 0.24, t), pose = rampe(0.24, 0.62, t), lache = rampe(0.78, 1.3, t), k = pose * (1 - lache);
      K.buste(0.06 * tient * (1 - lache) + (0.3 + 0.3 * (1 - rampe(0.3, 0.7, y))) * k, 0, 0, -0.045 * k);
      K.planter([0.03 + 0.02 * k], [-0.02 - 0.03 * k, 0.012 * k, 0.16 * k]);
      for (let i = 0; i < 2; i++) { const s = cote(i), p = entre(entre(entre(REPOS(s), [s * 0.06, 0.64, 0.24], tient), [s * 0.065, y, 0.4], pose), REPOS(s), lache); K.mainAuSol(i, p[0], p[1], p[2]); }
      K.tete.rotation.x = 0.16 * tient * (1 - lache) + 0.1 * k;
    },
  },
  // creuser : accroupi, les mains qui grattent la terre l'une après l'autre
  creuser: {
    duree: 0.6, effet: 0.4, boucle: true,
    poser(K, t) {
      const k = rampe(0, 0.3, t), b = sin(t * 7);
      accroupi(K, k * (0.9 + 0.03 * b), 0.92 * k);
      for (let i = 0; i < 2; i++) { const s = cote(i), u = s * b, p = entre(REPOS(s), [s * 0.09, 0.09 + 0.09 * max(0, u), 0.34 + 0.08 * u], k); K.mainAuSol(i, p[0], p[1], p[2]); }
      K.tete.rotation.set(-0.3 * k, 0, 0.05 * b * k);
    },
  },
  // prier au sanctuaire : deux saluts profonds, deux battements de mains, un dernier salut ; ensuite, les mains jointes
  prier: {
    duree: 4.3, effet: 2.2, tenu: true,
    poser(K, t) {
      const salut = [[0, 0.9], [1.0, 0.9], [3.3, 1.0]].reduce((v, [d, l]) => v + sin(min(1, max(0, (t - d) / l)) * PI), 0), joint = rampe(1.8, 2.05, t);
      const clap = max(1 - Math.abs(t - 2.22) / 0.14, 1 - Math.abs(t - 2.68) / 0.14, rampe(2.95, 3.2, t), 0);
      K.buste(0.62 * salut, 0, 0, -0.004 * salut);
      K.planter([0.004], [-0.004]);
      for (let i = 0; i < 2; i++) { const s = cote(i), p = entre(REPOS(s), [s * mele(0.13, 0.022, clap), 0.7, 0.215], joint), sur = [s * 0.13, 0.4, 0.13]; const q = entre(p, sur, min(1, salut) * (1 - joint)); K.main(i, q[0], q[1], q[2]); }
      K.tete.rotation.x = 0.16 * salut + 0.12 * rampe(3.0, 3.3, t);
    },
  },
  // sonner : attraper la corde (ou la poutre) à deux mains, la tirer à soi, puis la pousser
  sonner: {
    duree: 1.5, effet: 0.72,
    poser(K, t) {
      const e = rampe(0, 0.24, t) * (1 - rampe(1.1, 1.5, t)), tire = rampe(0.26, 0.56, t) * (1 - rampe(0.58, 0.72, t)), pousse = rampe(0.58, 0.72, t) * (1 - rampe(0.95, 1.3, t));
      K.buste(0.06 * e - 0.2 * tire + 0.2 * pousse, 0, 0, -0.03 * tire);
      K.planter([0.08 * e, 0.01 * tire], [-0.07 * e, 0.02 * pousse, 0.3 * pousse]);
      mains(K, e, 0.045, 0.82 - 0.04 * tire, mele(mele(0.36, 0.2, tire), 0.46, pousse), true);
      K.tete.rotation.x = -0.14 * e + 0.1 * tire;
    },
  },
  // chauffer ses mains : tendues vers le feu, elles se frottent
  chauffer: {
    duree: 1.0, effet: 0.4, boucle: true,
    poser(K, t, o) {
      const e = rampe(0, 0.35, t), f = bosse(1.0, 2.2, t % 3.4), u = sin(t * 16) * 0.018 * f;
      K.buste(0.14 * e, 0.012 * sin(t), 0, -0.012 * e);
      K.planter([0.02], [-0.02]);
      for (let i = 0; i < 2; i++) { const s = cote(i), p = entre(REPOS(s), [s * mele(0.1, 0.022, f), 0.6 + s * u, 0.33], e); K.main(i, p[0], p[1], p[2]); }
      K.tete.rotation.set(0.12 * e, 0, 0.04 * sin(t * 1.3));
      o.visage?.(t > 0.6 ? 'content' : 'normal');
    },
  },
  // appeler : les mains en porte-voix, il prend son souffle, puis il crie
  appeler: {
    duree: 1.7, effet: 0.55,
    poser(K, t) {
      const e = rampe(0, 0.3, t) * (1 - rampe(1.3, 1.7, t)), souffle = bosse(0.1, 0.6, t), crie = rampe(0.45, 0.58, t) * (1 - rampe(1.15, 1.4, t));
      K.buste(-0.1 * souffle + 0.14 * crie, 0, 0, 0.012 * souffle);
      K.planter([0.03], [-0.03, 0.01 * crie, 0.1 * crie]);
      mains(K, e, 0.16, 0.9, 0.3);
      K.tete.rotation.x = -0.14 * souffle - 0.08 * crie + 0.015 * sin(t * 40) * crie;
    },
  },
  // laver ses mains : penché, l'une puis l'autre sous l'eau
  laver: {
    duree: 1.2, effet: 0.5, boucle: true,
    poser(K, t, o) {
      const e = rampe(0, 0.35, t), b = sin(t * 4.4), y = o.y ?? 0.6;
      K.buste(0.22 * e, 0, 0.06 * b * e, -0.02 * e);
      K.planter([0.03], [-0.02]);
      for (let i = 0; i < 2; i++) { const s = cote(i), p = entre(REPOS(s), [s * 0.035, y + 0.045 * max(0, s * b), 0.36], e); K.mainAuSol(i, p[0], p[1], p[2]); }
      K.tete.rotation.x = 0.2 * e;
    },
  },
};

/** Le geste d'une action, d'après son verbe (balade.js, agir) ; attend : l'action commence quand la main touche ; pres : la distance où l'on s'approche d'abord. */
export const GESTE_DU_VERBE = {
  parler: { geste: 'parler' }, regarder: { geste: 'regarder' }, attendre: { geste: 'regarder' }, entrer: { geste: 'regarder' }, lire: { geste: 'lire' }, ecouter: { geste: 'ecouter' },
  toucher: { geste: 'toucher', attend: true }, tourner: { geste: 'toucher', attend: true }, tirer: { geste: 'toucher', attend: true }, acheter: { geste: 'toucher', attend: true }, gouter: { geste: 'prendre', attend: true },
  caresser: { geste: 'caresser', attend: true, pres: 0.52 }, tamponner: { geste: 'tamponner', attend: true }, laver: { geste: 'laver', attend: true }, chauffer: { geste: 'chauffer' }, appeler: { geste: 'appeler' },
  // (ceux-là, le lieu dit lui-même quand : jeu.geste ; ici, seulement de quoi s'approcher)
  ramasser: { pres: 0.36 }, prendre: { pres: 0.46 },
};
/** Les gestes que les lieux demandent, précisés par le verbe de l'action : « offrir » pour prendre, pour lancer, pour sonner… */
export const GESTE_PRECIS = {
  ramasser: { creuser: 'ramasser', offrir: 'ramasser' }, prendre: { offrir: 'prendre' }, lancer: { offrir: 'lancer' }, sonner: { offrir: 'sonner' }, chauffer: { offrir: 'chauffer' }, appeler: { coucou: 'appeler' },
};
