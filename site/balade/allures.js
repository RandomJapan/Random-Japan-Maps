// ================================================================
//  La façon de bouger des personnages de la balade (la refonte graphique du 2026-12-22, d'après les planches du propriétaire,
//  instructions/Refonte-Japon/) : des genoux et des coudes, des pieds posés au sol, une vraie course.
//  - creerMembre : un bras ou une jambe qui plie (trois os : le haut, le bas, le bout ; un seul maillage, qui suit ses os) ;
//  - creerMarcheur : la marche et la course de qui tient sur deux jambes. On part des pieds, pas des hanches : un pied posé
//    recule exactement à la vitesse à laquelle on avance (il ne glisse pas), roule du talon à la pointe, passe devant ; la hanche
//    et le genou se plient pour l'atteindre. La cadence, la longueur du pas et l'envol viennent de la vitesse réelle ;
//  - les petits outils : amorti (le même mouvement à 30 ou à 120 images par seconde), rampe, creerRessort.
//  Tout est en mètres et en secondes, dans le repère du personnage : z devant, y vers le haut, son côté droit en −x.
// ================================================================

/** v qui rejoint cible, d'autant plus vite que k est grand, pareil quelle que soit la cadence des images. */
export const amorti = (v, cible, k, dt) => v + (cible - v) * (1 - Math.exp(-k * dt));
/** 0 avant a, 1 après b, un passage doux entre les deux. */
export const rampe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mele = (a, b, t) => a + (b - a) * t, PI = Math.PI;

/** Un ressort (une couette, un chapeau, une clochette) : maj(dt, cible) → sa valeur ; par petits pas : il ne s'emballe jamais. */
export function creerRessort(raideur = 90, frein = 9) {
  let x = 0, v = 0;
  return {
    maj(dt, cible) {
      for (let reste = Math.min(dt, 0.1); reste > 1e-5; reste -= 1 / 90) {
        const h = Math.min(reste, 1 / 90);
        v += ((cible - x) * raideur - v * frein) * h;
        x += v * h;
      }
      return x;
    },
    poser(y) { x = y; v = 0; },
  };
}

/**
 * Un membre qui plie, sur le pivot haut (l'épaule, la hanche) : bas (le coude, le genou : l1 plus bas), bout (le poignet, la cheville : l2 plus
 * bas), prise (le repère du haut quand le membre est tendu, mais qui suit la main : ce qu'on tient s'y accroche).
 * seuilBout : de combien, au-dessus du bout, il commence déjà (la chaussure monte plus haut que la cheville).
 * habiller(geo) : les poids de chaque sommet, d'après sa hauteur, pour une forme faite dans le repère du haut, le membre tendu.
 */
export function creerMembre(THREE, haut, l1, l2, { mou = 0.035, mouBout = 0.014, seuilBout = 0 } = {}) {
  const bas = new THREE.Group(), bout = new THREE.Group(), prise = new THREE.Group();
  bas.position.y = -l1;
  bout.position.y = -l2;
  prise.position.y = l1 + l2;
  haut.add(bas);
  bas.add(bout);
  bout.add(prise);
  const inverses = [0, l1, l1 + l2].map((y) => new THREE.Matrix4().makeTranslation(0, y, 0));
  const squelette = new THREE.Skeleton([haut, bas, bout], inverses);
  return {
    haut, bas, bout, prise, l1, l2, squelette,
    habiller(geo) {
      const p = geo.attributes.position, os = new Uint8Array(p.count * 4), poids = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), b = 1 - rampe(-l1 - mou, -l1 + mou, y), c = 1 - rampe(-l1 - l2 + seuilBout - mouBout, -l1 - l2 + seuilBout + mouBout, y);
        os.set([0, 1, 2, 0], i * 4);
        poids.set([1 - b, b - Math.min(b, c), Math.min(b, c), 0], i * 4);
      }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(os, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(poids, 4));
      return geo;
    },
  };
}

/**
 * Une jupe qui suit les jambes, sur le pivot haut (la taille, à hanches mètres au-dessus des hanches) : quatre pans (devant et derrière, de chaque côté)
 * qui s'ouvrent quand un genou ou un talon pousse le tissu. suivre(i, cuisse, genou, penche) : la jambe i (ses rotation.x), et de combien la taille
 * penche, ecart : la cuisse écartée de côté (à califourchon) ; pente : l'angle du tissu au repos ; r : l'épaisseur de la jambe ; pli : à quelle distance de
 * la taille le devant d'une robe longue se plie (assis, le tissu couvre les cuisses, puis retombe sur les tibias). Même forme que creerMembre (squelette, habiller) pour le même maillage.
 */
export function creerJupe(THREE, haut, { hanches = 0.13, z0 = 0.15, pente = 0.54, bas = 0.21, r = 0.078, pli = 0 } = {}) {
  const pans = [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([devant]) => { const g = new THREE.Group(); g.position.set(0, 0, devant * z0); haut.add(g); return g; });
  const pz = pli * Math.sin(pente), py = pli * Math.cos(pente);
  const plis = pli ? [0, 1].map((i) => { const g = new THREE.Group(); g.position.set(0, -py, pz); pans[i].add(g); return g; }) : [];
  const squelette = new THREE.Skeleton([haut, ...pans, ...plis], [...[0, z0, z0, -z0, -z0].map((z) => new THREE.Matrix4().makeTranslation(0, 0, -z)), ...plis.map(() => new THREE.Matrix4().makeTranslation(0, py, -z0 - pz))]);
  /** De quel angle ce pan doit s'ouvrir pour laisser passer un point (z devant, y sous la taille). */
  const ouvrir = (z, y) => { const dz = z - z0, d = Math.hypot(dz, y); return d < 1e-3 ? 0 : Math.max(0, Math.atan2(dz, y) + Math.asin(Math.min(1, r / Math.max(d, r))) - pente); };
  return {
    haut, squelette, pans, sphere: new THREE.Sphere(new THREE.Vector3(0, -0.1, 0), 0.6),
    habiller(geo) {
      const p = geo.attributes.position, os = new Uint8Array(p.count * 4), poids = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i++) {
        const suit = 1 - rampe(-bas * 0.8, 0.0, p.getY(i)), dv = rampe(-0.07, 0.07, p.getZ(i)), ga = rampe(-0.07, 0.07, p.getX(i));
        const q0 = pli ? 1 - rampe(-py - 0.05, -py + 0.05, p.getY(i)) : 0;
        const L = [[0, 1 - suit], [1, suit * dv * (1 - ga) * (1 - q0)], [2, suit * dv * ga * (1 - q0)], [5, suit * dv * (1 - ga) * q0], [6, suit * dv * ga * q0], [3, suit * (1 - dv) * (1 - ga)], [4, suit * (1 - dv) * ga]].sort((a, b) => b[1] - a[1]).slice(0, 4), t = L.reduce((q, l) => q + l[1], 0);
        L.forEach(([o, w], q) => { os[i * 4 + q] = o; poids[i * 4 + q] = w / t; });
      }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(os, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(poids, 4));
      return geo;
    },
    suivre(i, cuisse, genou, penche = 0, ecart = 0) {
      const a = -cuisse + penche, L1 = JAMBE.cuisse, L2 = JAMBE.tibia, kz = L1 * Math.sin(a), ky = hanches + L1 * Math.cos(a), b = a - genou, cz = kz + L2 * Math.sin(b), cy = ky + L2 * Math.cos(b);
      const talon = 1 - rampe(bas + 0.02, bas + 0.1, cy);
      pans[i].rotation.z = pans[i + 2].rotation.z = ecart * 0.62;
      if (pli) {
        // la cuisse lève le haut du tissu ; sous le pli, il retombe, mais jamais dans le tibia ni dans le pied
        const leve = rampe(0.75, 1.15, a), ouvre = Math.max(ouvrir(kz, ky), leve * (a - 0.42)), p = pente + ouvre, hz = z0 + pli * Math.sin(p), hy = pli * Math.cos(p);
        const dz = cz + 0.05 - hz, dy = cy - hy, d = Math.hypot(dz, dy), tombe = Math.max(0.06, Math.atan2(dz, Math.max(dy, 0.02)) + Math.asin(Math.min(0.9, 0.05 / Math.max(d, 0.05))));
        const droit = Math.max(ouvre, talon * ouvrir(cz, cy));
        pans[i].rotation.x = -(droit + (ouvre - droit) * leve);
        plis[i].rotation.x = leve * (p - tombe);
        pans[i + 2].rotation.x = Math.max(ouvrir(-kz, ky), talon * ouvrir(-cz + 0.03, cy));
        return;
      }
      pans[i].rotation.x = -Math.max(ouvrir(kz, ky), talon * ouvrir(cz, cy));
      pans[i + 2].rotation.x = Math.max(ouvrir(-kz, ky), talon * ouvrir(-cz + 0.03, cy));
    },
  };
}

/**
 * Plier une jambe : la cheville en (z, y) sous une hanche à la hauteur h, le pied penché de p (positif : la pointe en bas). Les angles
 * vont dans sortie : hanche, genou, pied (rotation.x). Trop loin, la jambe se tend sans s'allonger.
 */
export function plierJambe(l1, l2, h, z, y, p, sortie) {
  const dy = h - y, d = Math.min((l1 + l2) * 0.9995, Math.max(Math.abs(l1 - l2) + 0.05, Math.hypot(z, dy)));
  const genou = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
  const devant = Math.atan2(z, dy) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  sortie.hanche = -devant;
  sortie.genou = genou;
  sortie.pied = p + devant - genou;
  return sortie;
}

/**
 * Amener une main au point cible (dans le repère où est posée l'épaule) : l'épaule vise, le coude plie, en arrière et vers le bas. membre : creerMembre ;
 * ecart : le coude écarté du corps (radians). La main est à tenue mètres sous le poignet.
 */
export function amenerMain(membre, cible, tenue = 0.04) {
  const e = membre.haut.position, dx = cible.x - e.x, dy = cible.y - e.y, dz = cible.z - e.z, l1 = membre.l1, l2 = membre.l2 + tenue;
  const d = Math.min((l1 + l2) * 0.9995, Math.max(Math.abs(l1 - l2) + 0.03, Math.hypot(dx, dy, dz))), n = Math.hypot(dx, dy, dz) || 1;
  const plie = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
  const recule = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  // (l'ordre des rotations est XYZ : d'abord l'écart de côté, puis l'avant ; le coude plie dans le plan du bras)
  membre.haut.rotation.set(Math.atan2(-dz, -dy) + recule, 0, Math.asin(Math.max(-1, Math.min(1, dx / n))));
  membre.bas.rotation.x = -plie;
}

/** Les mesures des jambes du voyageur et des passants (les hanches à 0,42 m) : la cuisse, le tibia, la cheville au-dessus de la semelle. */
export const JAMBE = { hanche: 0.42, cuisse: 0.19, tibia: 0.17, cheville: 0.06, talon: 0.05, pointe: 0.1 };
/** Celles des bras (les épaules à 0,75 m, la main à 0,31 m d'elles). */
export const BRAS = { haut: 0.15, bas: 0.12 };

/**
 * La marche et la course (deux jambes). avancer(dt, vitesse, o) fait avancer le pas ; ensuite :
 * jambes[i] { hanche, genou, pied, sol } (0 : la droite, 1 : la gauche ; sol : le pied est posé), bras[i] { epaule, coude, ecart },
 * bassin (de combien les hanches montent ou descendent), penche (le buste en avant), roulis, torsion, cadence (pas par seconde), course (0 à 1),
 * elan (0 à 1 : combien il marche), pose (le pied qui vient de toucher le sol : 0, 1 ou −1).
 * o : cap (vers où il regarde : il se penche dans les virages), long (une robe jusqu'aux chevilles : de petits pas vifs), sol [droite, gauche]
 * (la hauteur du sol sous chaque pied, par rapport au sien : une pente, une marche).
 */
export function creerMarcheur({ k = 1 } = {}) {
  const J = JAMBE, L1 = J.cuisse, L2 = J.tibia;
  let phase = Math.random(), v = 0, acc = 0, capAvant = null, virage = 0, long = 0, incline = 0;
  const elanBuste = creerRessort(95, 13);
  const etat = {
    jambes: [{ hanche: 0, genou: 0, pied: 0, sol: true, z: 0, y: 0 }, { hanche: 0, genou: 0, pied: 0, sol: true, z: 0, y: 0 }],
    bras: [{ epaule: 0, coude: 0, ecart: 0 }, { epaule: 0, coude: 0, ecart: 0 }],
    bassin: 0, penche: 0, roulis: 0, torsion: 0, cadence: 0, course: 0, elan: 0, pose: -1, phase: 0, vitesse: 0, acceleration: 0, virage: 0,
  };
  const cible = { z: 0, y: 0, p: 0, sol: true };
  /** Où est le pied d'une jambe à l'instant u de son cycle (0 : le talon se pose). S : la longueur d'appui ; b : sa part du cycle. */
  const pied = (u, S, b, c, m, leve, tour) => {
    const avant = S * mele(0.44, 0.4, c);
    if (u < b) {
      const s = u / b, sol = avant - S * s, tl = mele(0.34, 0.12, c) * m * (1 - Math.min(1, s / 0.2)), pt = mele(0.95, 1.05, c) * m * rampe(0.5, 1, s);
      // (le talon posé, la pointe levée, puis le pied à plat, puis il roule sur la pointe : la cheville tourne autour du point qui touche)
      if (pt > 0) {
        const co = Math.cos(pt), si = Math.sin(pt);
        cible.z = sol + J.pointe - J.pointe * co + J.cheville * si; cible.y = J.cheville * co + J.pointe * si; cible.p = pt;
      } else {
        const co = Math.cos(tl), si = Math.sin(tl);
        cible.z = sol - J.talon + J.talon * co - J.cheville * si; cible.y = J.cheville * co + J.talon * si; cible.p = -tl;
      }
      cible.sol = true;
      return cible;
    }
    const w = (u - b) / (1 - b);
    pied(b * 0.99999, S, b, c, m, leve, tour);
    const zA = cible.z, yA = cible.y, pA = cible.p;
    pied(0, S, b, c, m, leve, tour);
    const zB = cible.z, yB = cible.y, pB = cible.p, w2 = w * w, w3 = w2 * w, d = -tour * (1 - b) * 0.3;
    cible.z = (2 * w3 - 3 * w2 + 1) * zA + (w3 - 2 * w2 + w) * d * 0.7 + (-2 * w3 + 3 * w2) * zB + (w3 - w2) * d;
    cible.y = mele(yA, yB, w * w * (3 - 2 * w)) + leve * Math.sin(Math.PI * Math.pow(w, mele(0.95, 0.8, c)));
    cible.p = mele(pA, pB, rampe(0.15, 0.95, w)) + 0.35 * c * Math.sin(Math.PI * Math.min(1, w * 1.4));
    cible.sol = false;
    return cible;
  };
  return Object.assign(etat, {
    avancer(dt, vitesse, o = {}) {
      const vk = vitesse / k, avant = v;
      v = amorti(v, vk, vk < 0.05 ? 16 : 22, dt);
      if (v < 0.004) v = 0;
      if (dt > 0) acc = amorti(acc, Math.max(-22, Math.min(22, (v - avant) / dt)), 12, dt);
      if (o.cap != null && dt > 0) {
        const e = capAvant == null ? 0 : Math.atan2(Math.sin(o.cap - capAvant), Math.cos(o.cap - capAvant));
        virage = amorti(virage, Math.max(-7, Math.min(7, e / dt)), 9, dt);
        capAvant = o.cap;
      }
      long = o.long ? 1 : 0;
      const c = rampe(3.9, 5.8, v), sable = o.lourd || 0;
      // la cadence (cycles par seconde : deux pas), la longueur d'appui, la part du cycle où un pied est posé
      let f = 1.35 + 0.43 * Math.min(v, 3.4) + 0.12 * Math.max(0, v - 3.4);
      let S = mele(0.56, 0.6, c);
      if (long) { f *= 1.25; S = 0.33; }
      const tour = v / f, b = tour > 1e-4 ? Math.min(0.6, S / tour) : 0.6;
      S = b * tour;
      const m = Math.min(1, S / (long ? 0.2 : 0.34)), leve = m * mele(0.045 + 0.012 * Math.min(v, 3.4), 0.145, c) * (long ? 0.6 : 1) + 0.03 * sable * m;
      const p0 = phase;
      phase += dt * f;
      etat.pose = -1;
      if (Math.floor(phase) !== Math.floor(p0)) etat.pose = m > 0.25 ? 0 : -1;
      else if (Math.floor(phase + 0.5) !== Math.floor(p0 + 0.5)) etat.pose = m > 0.25 ? 1 : -1;
      if (phase > 1e4) phase -= 1e4;
      const ph = phase - Math.floor(phase), quatre = 4 * Math.PI;
      // les hanches : en marchant, au plus bas quand les deux pieds sont posés, au plus haut quand la jambe d'appui est droite ; en courant, au plus
      // bas au milieu de l'appui (le genou amortit), au plus haut en plein envol
      const hMarche = -m * (0.034 + 0.022 * Math.cos(quatre * (ph - 0.03))), hCourse = -0.012 - 0.05 * Math.cos(quatre * (ph - b * 0.55));
      let h = J.hanche - 0.004 + mele(hMarche, hCourse, c);
      const sols = o.sol, basSol = sols ? Math.max(-0.16, Math.min(0, sols[0], sols[1])) : 0;
      h += basSol;
      for (let i = 0; i < 2; i++) {
        let u = ph + (i ? 0.5 : 0);
        u -= Math.floor(u);
        const q = pied(u, S, b, c, m, leve, tour), j = etat.jambes[i], ds = sols ? Math.max(-0.16, Math.min(0.2, sols[i])) : 0;
        j.z = q.z; j.y = q.y + ds; j.p = q.p; j.sol = q.sol;
        // (une jambe posée trop loin pour la hanche : la hanche descend, le pied ne décolle pas)
        if (q.sol) h = Math.min(h, j.y + Math.sqrt(Math.max(0.01, (L1 + L2) ** 2 * 0.998 - q.z * q.z)));
      }
      for (const j of etat.jambes) plierJambe(L1, L2, h, j.z, j.y, j.p, j);
      etat.bassin = h - J.hanche;
      // les bras à l'opposé des jambes ; en courant, les coudes à angle droit, les épaules qui poussent
      const va = Math.cos(2 * Math.PI * (ph - 0.04));
      for (let i = 0; i < 2; i++) {
        const av = (i ? va : -va), a = etat.bras[i], s = i ? 1 : -1;
        a.epaule = -av * mele(0.42 * m, 0.82, c) + mele(0.02, 0.2, c);
        a.coude = -(mele(0.2 + 0.22 * m, 1.5, c) + av * mele(0.16 * m, 0.3, c));
        a.ecart = s * (mele(0.12, 0.2, c) + 0.02 * m);
      }
      etat.torsion = va * mele(0.07 * m, 0.17, c) * (long ? 0.6 : 1);
      etat.roulis = Math.max(-0.16, Math.min(0.16, -virage * v * 0.006)) + mele(0.018 * m, 0.03, c) * Math.sin(2 * Math.PI * ph);
      // (le buste a son poids : il part et s'arrête un peu après les jambes, revient d'un rien en arrière, puis se pose ; il claquait de 20 degrés en un dixième de
      // seconde à l'arrêt d'une course, 2026-12-24)
      incline = amorti(incline, 0.035 * m + 0.17 * c, 11, dt);
      etat.penche = incline + elanBuste.maj(dt, Math.max(-0.12, Math.min(0.15, acc * 0.0085)));
      Object.assign(etat, { cadence: 2 * f, course: c, elan: m, phase: ph, vitesse: v, acceleration: acc, virage });
      return etat;
    },
    /** D'un coup à l'arrêt (un autre lieu, un siège). */
    arreter() { v = acc = virage = incline = 0; elanBuste.poser(0); capAvant = null; },
  });
}

/**
 * L'allure d'une bête à quatre pattes : le pas (une patte après l'autre), le trot (en diagonale), le galop (les pattes de derrière poussent, le corps
 * s'étire, celles de devant se posent). Comme creerMarcheur, on part des pattes posées : elles reculent exactement à la vitesse à laquelle la bête avance.
 * appui : jusqu'où une patte posée va d'avant en arrière (m) ; cheville : sa hauteur au-dessus du coussinet ; trot, galop : les vitesses où l'on y passe.
 * avancer(dt, vitesse, { cap }) ; ensuite pattes[i] { z, y, p, sol } (par rapport au dessous de la hanche ; 0 avant droite, 1 avant gauche, 2 arrière droite,
 * 3 arrière gauche), bassin, tangage (le nez en l'air : négatif), echine (le dos qui se plie au galop), roulis, elan, galop, pose (1 ou −1 quand une paire
 * se pose, sinon 0), virage.
 */
export function creerTrotteur({ appui = 0.2, cheville = 0.035, leve = 0.05, trot = [0.9, 1.9], galop = [4.1, 5.6], cadence = 1.9, bond = 1 } = {}) {
  let phase = Math.random(), v = 0, capAvant = null, virage = 0;
  const etat = { pattes: [0, 1, 2, 3].map(() => ({ z: 0, y: cheville, p: 0, sol: true })), bassin: 0, tangage: 0, echine: 0, roulis: 0, elan: 0, galop: 0, trot: 0, pose: 0, virage: 0, vitesse: 0, phase: 0 };
  return Object.assign(etat, {
    avancer(dt, vitesse, o = {}) {
      v = amorti(v, vitesse, vitesse < 0.05 ? 16 : 20, dt);
      if (v < 0.004) v = 0;
      if (o.cap != null && dt > 0) {
        const e = capAvant == null ? 0 : Math.atan2(Math.sin(o.cap - capAvant), Math.cos(o.cap - capAvant));
        virage = amorti(virage, Math.max(-6, Math.min(6, e / dt)), 8, dt);
        capAvant = o.cap;
      }
      const t = rampe(trot[0], trot[1], v), g = rampe(galop[0], galop[1], v);
      const f = cadence + 0.62 * Math.min(v, 3.4) + 0.25 * Math.max(0, v - 3.4), tour = v / f;
      const b = tour > 1e-4 ? Math.min(mele(0.66, 0.5, t), (appui * mele(1, 1.18, g)) / tour) : 0.6, L = b * tour, m = Math.min(1, L / (appui * 0.7));
      const p0 = phase;
      phase += dt * f;
      etat.pose = m < 0.3 ? 0 : Math.floor(phase) !== Math.floor(p0) ? 1 : Math.floor(phase + 0.5) !== Math.floor(p0 + 0.5) ? -1 : 0;
      if (phase > 1e4) phase -= 1e4;
      const ph = phase - Math.floor(phase), decale = [mele(mele(0.75, 1, t), 0.63, g), mele(0.25, 0.5, t), mele(0.5, 0.11, g), 0], h = leve * m * mele(mele(0.7, 1, t), 1.5, g);
      for (let i = 0; i < 4; i++) {
        let u = ph - decale[i];
        u -= Math.floor(u);
        const q = etat.pattes[i], avant = L * 0.5;
        if (u < b) {
          const s = u / b;
          q.z = avant - L * s; q.sol = true;
          // (le coussinet reste au sol, le talon se lève à la fin de l'appui)
          q.p = 0.75 * m * rampe(0.6, 1, s);
          q.y = cheville * (1 + 0.35 * m * rampe(0.6, 1, s));
        } else {
          const w = (u - b) / (1 - b), w2 = w * w, w3 = w2 * w, d = -tour * (1 - b) * 0.35;
          q.z = (2 * w3 - 3 * w2 + 1) * -avant + (w3 - 2 * w2 + w) * d * 0.6 + (-2 * w3 + 3 * w2) * avant + (w3 - w2) * d;
          q.y = cheville * mele(1 + 0.35 * m, 1, rampe(0, 0.8, w)) + h * Math.sin(PI * Math.pow(w, 0.85));
          q.p = 0.75 * m * (1 - rampe(0.3, 0.95, w)) + 0.5 * m * Math.sin(PI * Math.min(1, w * 1.3)); q.sol = false;
        }
      }
      const deux = 2 * PI;
      etat.bassin = bond * (-m * (0.008 + mele(0.012, 0.02, t) * Math.cos(2 * deux * (ph - b * 0.5))) + g * 0.016 * (1 - Math.cos(2 * deux * (ph - 0.15))));
      etat.tangage = bond * (g * -0.17 * Math.cos(deux * (ph - 0.26)) + 0.02 * m * t * (1 - g) * Math.sin(2 * deux * ph));
      etat.echine = bond * g * 0.3 * Math.cos(deux * (ph - 0.9));
      etat.roulis = Math.max(-0.22, Math.min(0.22, -virage * v * 0.012)) + 0.035 * m * (1 - g) * Math.sin(deux * ph);
      Object.assign(etat, { elan: m, galop: g, trot: t, virage, vitesse: v, phase: ph });
      return etat;
    },
    arreter() { v = virage = 0; capAvant = null; },
  });
}

/**
 * Tous les morceaux d'un personnage en une seule géométrie qui suit ses os : un seul appel de dessin au lieu de sept, et chaque sommet une seule fois
 * (les triangles de l'atelier répètent les leurs). morceaux : [{ geo, matrice (sa place dans le repère du personnage, ou null), os }] ; os : le numéro d'un os
 * (tout le morceau le suit), ou { membre, numeros } (habiller donne 0, 1, 2… : numeros[k], le vrai numéro).
 */
export function fondre(THREE, morceaux) {
  let total = 0;
  for (const m of morceaux) total += m.geo.attributes.position.count;
  const P = new Float32Array(total * 3), N = new Float32Array(total * 3), C = new Float32Array(total * 3), O = new Uint8Array(total * 4), W = new Float32Array(total * 4), index = new Uint32Array(total);
  let taille = 1;
  while (taille < total * 2) taille *= 2;
  const table = new Int32Array(taille).fill(-1), v = new THREE.Vector3(), q = new Int32Array(11), nm = new THREE.Matrix3();
  let n = 0, i = 0;
  for (const { geo, matrice, os } of morceaux) {
    const p = geo.attributes.position, no = geo.attributes.normal, co = geo.attributes.color, plie = typeof os !== 'number';
    if (plie) os.membre.habiller(geo);
    if (matrice) nm.getNormalMatrix(matrice);
    for (let k = 0; k < p.count; k++, i++) {
      const b = n * 3, w = n * 4;
      v.fromBufferAttribute(p, k); if (matrice) v.applyMatrix4(matrice); P[b] = v.x; P[b + 1] = v.y; P[b + 2] = v.z;
      v.fromBufferAttribute(no, k); if (matrice) v.applyMatrix3(nm).normalize(); N[b] = v.x; N[b + 1] = v.y; N[b + 2] = v.z;
      C[b] = co.getX(k); C[b + 1] = co.getY(k); C[b + 2] = co.getZ(k);
      if (plie) {
        const I = geo.attributes.skinIndex.array, L = geo.attributes.skinWeight.array;
        for (let a = 0; a < 4; a++) { O[w + a] = L[k * 4 + a] > 0 ? os.numeros[I[k * 4 + a]] : 0; W[w + a] = L[k * 4 + a]; }
      } else { O[w] = os; O[w + 1] = O[w + 2] = O[w + 3] = 0; W[w] = 1; W[w + 1] = W[w + 2] = W[w + 3] = 0; }
      // (le même sommet, déjà vu ? au dixième de millimètre près)
      for (let a = 0; a < 3; a++) { q[a] = Math.round(P[b + a] * 1e4); q[a + 3] = Math.round(N[b + a] * 60); q[a + 6] = Math.round(C[b + a] * 400); }
      q[9] = O[w] | (O[w + 1] << 8); q[10] = 0;
      let h = 2166136261;
      for (let a = 0; a < 10; a++) h = Math.imul(h ^ q[a], 16777619);
      h = (h ^ (h >>> 15)) & (taille - 1);
      for (;;) {
        const j = table[h];
        if (j < 0) { table[h] = n; index[i] = n++; break; }
        const d = j * 3;
        let pareil = O[j * 4] === O[w] && O[j * 4 + 1] === O[w + 1];
        for (let a = 0; pareil && a < 3; a++) pareil = Math.round(P[d + a] * 1e4) === q[a] && Math.round(N[d + a] * 60) === q[a + 3] && Math.round(C[d + a] * 400) === q[a + 6];
        if (pareil) { index[i] = j; break; }
        h = (h + 1) & (taille - 1);
      }
    }
    geo.dispose();
  }
  const g = new THREE.BufferGeometry(), poser = (nom, t, k) => g.setAttribute(nom, new THREE.BufferAttribute(t.slice(0, n * k), k));
  poser('position', P, 3); poser('normal', N, 3); poser('color', C, 3); poser('skinIndex', O, 4); poser('skinWeight', W, 4);
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(index) : index, 1));
  return g;
}
