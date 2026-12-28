// ================================================================
//  Trouver son chemin, se mettre à l'abri (2026-12-23, la V2 « Un Japon vivant »). Quand il pleut, un habitant quitte sa ronde, va sous un toit qu'il peut
//  vraiment atteindre, y attend, et reprend là où il en était. Les épouvantails et ceux qui sont assis ou dedans ne bougent pas.
//
//  Le chemin se cherche sur les règles du jeu elles-mêmes (monde.libre : les murs, les pentes, les marches), au demi-mètre, un petit morceau à chaque image
//  (jamais plus de 1,5 ms) : aucune carte à préparer, aucun fichier, aucune bibliothèque. (Regardé pour cela : Yuka, navcat, recast-navigation ; de 100 Ko à
//  1 Mo pour quatre passants par lieu, et une carte de navigation à fabriquer pour des lieux qui n'existent qu'en code.)
//  Rien ici ne dessine : on l'essaie dans Node (outils/balade/chemins.mjs).
// ================================================================

const COTES = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];

/** Va-t-on tout droit de a à b (un pas tous les 20 cm, les pieds suivent le sol) ? autres : des cercles de plus à éviter [x, z, rayon]. */
export function droit(monde, a, b, y, autres = []) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.2);
  let x = a[0], z = a[1], h = y;
  for (let k = 1; k <= n; k++) {
    const nx = a[0] + ((b[0] - a[0]) * k) / n, nz = a[1] + ((b[1] - a[1]) * k) / n;
    if (!monde.libre(nx, nz, h, autres, [x, z])) return false;
    h = monde.hauteur(nx, nz, h);
    x = nx; z = nz;
  }
  return true;
}

/**
 * Cherche un chemin de « de » à « a » ([x, z]), depuis la hauteur y. Renvoie { avancer(ms) } : null tant qu'il cherche, [] s'il n'y en a pas, sinon ses
 * points, déjà redressés. marge : de combien on peut s'écarter du rectangle des deux bouts ; loin : au-delà de tant de cases, on renonce.
 */
export function chercherChemin(monde, de, a, y = Infinity, { pas = 0.5, marge = 14, loin = 9000, autres = [] } = {}) {
  const x0 = Math.min(de[0], a[0]) - marge, z0 = Math.min(de[1], a[1]) - marge;
  const nx = Math.ceil((Math.max(de[0], a[0]) + marge - x0) / pas), nz = Math.ceil((Math.max(de[1], a[1]) + marge - z0) / pas), n = nx * nz;
  const cout = new Float32Array(n).fill(Infinity), venu = new Int32Array(n).fill(-1), haut = new Float32Array(n), clos = new Uint8Array(n);
  const place = (i) => [x0 + (i % nx) * pas, z0 + Math.floor(i / nx) * pas], caseDe = (p) => Math.round((p[1] - z0) / pas) * nx + Math.round((p[0] - x0) / pas);
  // le tas : la case la plus prometteuse d'abord
  const tas = [], note = [];
  const mettre = (i, f) => { let k = tas.length; tas.push(i); note.push(f); while (k > 0) { const p = (k - 1) >> 1; if (note[p] <= f) break; tas[k] = tas[p]; note[k] = note[p]; k = p; } tas[k] = i; note[k] = f; };
  const prendre = () => {
    const i = tas[0], q = tas.pop(), f = note.pop(), m = tas.length;
    if (m) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && note[c + 1] < note[c]) c++; if (note[c] >= f) break; tas[k] = tas[c]; note[k] = note[c]; k = c; } tas[k] = q; note[k] = f; }
    return i;
  };
  const debut = caseDe(de), fin = caseDe(a), [fx, fz] = place(fin);
  const reste = (i) => { const p = place(i), dx = Math.abs(p[0] - fx) / pas, dz = Math.abs(p[1] - fz) / pas; return (Math.max(dx, dz) + 0.4142 * Math.min(dx, dz)) * 1.15; };
  const y0 = monde.hauteur(de[0], de[1], y);
  cout[debut] = 0; haut[debut] = y0;
  mettre(debut, reste(debut));
  let vues = 0, reponse = null, arrivee = fin;
  const redresser = () => {
    const P = [];
    for (let i = arrivee; i !== -1; i = venu[i]) P.push(i);
    P.reverse();
    const pts = P.map(place);
    pts[0] = de; pts.push(a);
    const out = [de];
    let i = 0;
    while (i < pts.length - 1) {
      // (le point le plus loin qu'on atteint tout droit, sans dépasser 24 cases)
      let j = Math.min(pts.length - 1, i + 24);
      while (j > i + 1 && !droit(monde, pts[i], pts[j], i ? haut[P[i]] : y0, autres)) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  };
  return {
    get vues() { return vues; },
    avancer(ms = 1.5) {
      if (reponse) return reponse;
      const t0 = performance.now();
      while (tas.length) {
        const i = prendre();
        if (clos[i]) continue;
        clos[i] = 1;
        // (le départ est là où il se tient, pas au milieu de sa case ; l'arrivée, la première case d'où l'on va tout droit au but : son milieu à lui peut être dans un mur)
        const [x, z] = i === debut ? de : place(i), h = haut[i], cx = i % nx;
        if (Math.abs(x - a[0]) < 0.8 && Math.abs(z - a[1]) < 0.8 && droit(monde, [x, z], a, h, autres)) { arrivee = i; return (reponse = redresser()); }
        if (++vues > loin) break;
        for (const [dx, dz, l] of COTES) {
          const j = i + dx + dz * nx;
          if (cx + dx < 0 || cx + dx >= nx || j < 0 || j >= n || clos[j]) continue;
          const c = cout[i] + l;
          if (c >= cout[j]) continue;
          const [px, pz] = place(j);
          // (le pas entier et son milieu : un mur mince, une clôture)
          if (!monde.libre(px, pz, h, autres, [x, z]) || (l > 1 && !monde.libre((x + px) / 2, (z + pz) / 2, h, autres, [x, z]))) continue;
          cout[j] = c; venu[j] = i; haut[j] = monde.hauteur(px, pz, h);
          mettre(j, c + reste(j));
        }
        if (performance.now() - t0 > ms) return null;
      }
      return (reponse = []);
    },
  };
}

/** La longueur d'un chemin, en mètres. */
export const longueur = (P) => P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);

/**
 * Des abris trouvés tout seuls, pour un lieu qui n'en a pas de liste : sous le bord d'un toit (couvert(x, z) : couvert à hauteur de tête, d'après l'image des toits vue d'en haut),
 * à ciel ouvert d'un côté (ouvert(x, z)), là où l'on tient debout, loin des portes, des panneaux et de ceux qui restent (eviter : [x, z]). passants : ceux qui se promènent ; rien
 * n'est cherché à plus de portee mètres d'eux. Le chemin, creerRefuges le vérifie.
 * Un avant-toit trop étroit pour s'y tenir à l'aise est gardé aussi, etroit: true : à Beppu, ceux de la rue étaient tous refusés, et il ne restait que ceux d'une cour où personne
 * n'arrive ; les trois promeneurs restaient sous l'averse (2026-12-28). On n'y va que faute de mieux (creerRefuges).
 * Un générateur : il rend la main à chaque rangée fouillée et à chaque place essayée (trouverAbris : d'un seul coup).
 */
export function* chercherAbris(monde, passants, { terrain, couvert, ouvert, eviter = [], portee = 42, max = 6 } = {}) {
  const trouves = [], DIRS = Array.from({ length: 8 }, (_, k) => [Math.sin((k * Math.PI) / 4), Math.cos((k * Math.PI) / 4)]), CROIX = [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]], SERRE = CROIX.map(([a, b]) => [a * 0.6, b * 0.6]);
  for (const p of passants) {
    const liste = [], { x: px, z: pz } = p.etat;
    for (let dz = -portee; dz <= portee; dz += 0.9) for (let dx = -portee; dx <= portee; dx += 0.9) {
      const x = px + dx, z = pz + dz, d = Math.hypot(dx, dz);
      if (d < portee && couvert(x, z)) liste.push([d, x, z]);
      if (dx + 0.9 > portee) yield;
    }
    liste.sort((a, b) => a[0] - b[0]);
    let n = 0, serres = 0;
    for (const [d, x, z] of liste) {
      if (n >= max) break;
      yield;
      if (trouves.some((q) => !q.etroit && (q.x - x) ** 2 + (q.z - z) ** 2 < 2.6) || eviter.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 3.2)) continue;
      // (le dehors, à 1,5 m : de ce côté il regarde tomber la pluie ; pas plus loin sous le toit : ce serait dans une maison)
      const dehors = DIRS.find(([a, b]) => ouvert(x + a * 1.5, z + b * 1.5));
      if (!dehors || !SERRE.every(([a, b]) => couvert(x + a, z + b))) continue;
      const sol = terrain(x, z), y = monde.hauteur(x, z, sol + 0.6);
      if (Math.abs(y - sol) > 0.8 || !monde.libre(x, z, y)) continue;
      const etroit = !CROIX.every(([a, b]) => couvert(x + a, z + b) && monde.libre(x + a, z + b, y));
      if (etroit && (serres >= max || trouves.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 2.6))) continue;
      const ex = x + dehors[0] * 1.5, ez = z + dehors[1] * 1.5;
      if (!monde.libre(ex, ez, monde.hauteur(ex, ez, y + 0.3))) continue;
      trouves.push({ x, z, cap: Math.atan2(dehors[0], dehors[1]), ...(etroit && { etroit }) });
      if (etroit) serres++; else n++;
    }
  }
  return trouves;
}
export function trouverAbris(...q) { const g = chercherAbris(...q); let s; do s = g.next(); while (!s.done); return s.value; }

/**
 * Les habitants d'un lieu et la pluie. passants : ceux de balade.js ({ id, etat, … }) ; abris : [{ x, z, cap (vers où il regarde en attendant), qui (ceux à
 * qui elle est réservée, facultatif) }]. maj(dt, il pleut, joueur) à chaque image de jeu.
 * Un habitant à qui on parle s'arrête (avancerPassant) et reprend son chemin après. Si son chemin est bouché plus de six secondes, il revient à son point sûr.
 */
export function creerRefuges(monde, passants, abris, { hasard = Math.random, portee = 75, presents = () => [], tous = passants, causeries = false } = {}) {
  // (tous : tous ceux du lieu, même ceux qui ne s'abritent pas ; un chemin qui passait à travers quelqu'un d'immobile s'y arrêtait pour toujours)
  const autour = (g, bougent) => tous.filter((p) => p !== g.p && !p.dedans && (bougent || !p.etat.ronde?.length)).map((p) => [p.etat.x, p.etat.z, 0.68]);
  const gens = passants.filter((p) => !p.fixe && !p.dedans && p.assis == null && !p.quand && abris.some((a) => !a.qui || a.qui.includes(p.id)))
    .map((p) => ({ p, etat: 'libre', delai: 0, abri: null, essais: 0, recherche: null, aller: null, detours: 0, refus: new Set(), envie: 12 + 40 * hasard() }));
  const occupe = new Set();
  let cherche = null; // (une seule recherche à la fois, pour toute la troupe)
  const partir = (g, points, vers, vitesse) => {
    g.etat = vers;
    g.p.etat.trajet = { points: points.slice(1), i: 0, vitesse, bloque: 0 };
  };
  // (quelqu'un d'autre se tient déjà là : à Beppu, un promeneur attendait trois fois devant un abri où le moine s'était arrêté, puis repartait sous l'averse ; 2026-12-28)
  const pris = (g, a) => tous.some((p) => p !== g.p && p !== a.avec && !p.dedans && Math.hypot(p.etat.x - a.x, p.etat.z - a.z) < 0.8);
  const choisirAbri = (g, d0 = portee, etroit = false) => {
    const q = g.p.etat;
    let mieux = null;
    for (const a of abris) {
      if (!!a.etroit !== etroit || occupe.has(a) || g.refus.has(a) || (a.qui && !a.qui.includes(g.p.id)) || pris(g, a)) continue;
      const d = Math.hypot(a.x - q.x, a.z - q.z) * (a.qui ? 0.5 : 1);
      if (d < d0) { d0 = d; mieux = a; }
    }
    return mieux;
  };
  // (aucun chemin n'y mène : ses voisins, à moins de rayon mètres, sont dans la même cour ; les essayer un par un usait les trois essais)
  const refuser = (g, a, rayon) => { for (const b of abris) if (b === a || Math.hypot(b.x - a.x, b.z - a.z) < rayon) g.refus.add(b); };
  // (une causerie : celui qui se promène rejoint quelqu'un qui reste là, à moins de 15 m, et se met devant lui, de côté : on peut toujours parler à l'autre ; ils bavardent une
  // dizaine de secondes, chacun son tour, puis il reprend sa promenade ; une seule personne à la fois : deux promeneurs partis bavarder avec la même se bloquaient l'un l'autre)
  const choisirCauserie = (g) => {
    const q = g.p.etat, l = tous.filter((p) => p !== g.p && !p.fixe && !p.dedans && !p.quand && p.assis == null && !p.etat.ronde?.length && !p.etat.avec && !p.etat.trajet && !gens.some((o) => o !== g && o.abri?.avec === p) && Math.hypot(p.etat.x - q.x, p.etat.z - q.z) < 15);
    while (l.length) {
      const [p] = l.splice(Math.floor(hasard() * l.length), 1), e = p.etat;
      for (const s of hasard() < 0.5 ? [1, -1] : [-1, 1]) {
        const a = (e.cap0 ?? e.cap) + s * 0.95, x = e.x + Math.sin(a) * 1.35, z = e.z + Math.cos(a) * 1.35;
        if (monde.libre(x, z, monde.hauteur(x, z, e.y + 0.3), autour(g, true).filter((c) => c[0] !== e.x || c[1] !== e.z))) return { x, z, cap: a + Math.PI, avec: p, duree: 9 + 6 * hasard() };
      }
    }
    return null;
  };
  const taire = (g) => { const a = g.p.etat.avec; if (a) { a.avec = null; a.cause = false; } g.p.etat.avec = null; g.p.etat.cause = false; };
  // (on lui barre la route depuis un moment : il cherche un autre chemin, qui contourne ceux qui sont là ; au bout de trois fois, il revient d'où il vient)
  const detour = (g, but) => {
    const q = g.p.etat, T = q.trajet;
    if (cherche && cherche !== g) return;
    if (!g.recherche) {
      cherche = g;
      g.recherche = chercherChemin(monde, [q.x, q.z], but, q.y, { autres: [...presents(), ...autour(g, true)] });
    }
    const P = g.recherche.avancer();
    if (P === null) return;
    cherche = null; g.recherche = null;
    if (P.length) { q.trajet = { points: P.slice(1), i: 0, vitesse: T.vitesse, bloque: 0 }; if (g.etat === 'va') g.aller = [g.aller[0], ...P]; g.detours = 0; } else if (g.etat === 'va' && (++g.detours > 2 || pris(g, g.abri))) {
      partir(g, [[q.x, q.z], ...g.aller.slice(0, T.i + 1).reverse()], 'revient', q.vitesse);
      g.detours = 0;
    } else T.bloque = 0; // (il attend encore un peu, puis réessaie)
  };
  return {
    gens,
    /** Où en est chacun (pour les essais). */
    etats: () => Object.fromEntries(gens.map((g) => [g.p.id, g.abri?.avec ? 'cause' : g.repos && g.etat === 'la' ? 'repos' : g.etat])),
    set causeries(v) { causeries = v; },
    maj(dt, pleut, soir = false) {
      for (const g of gens) {
        const q = g.p.etat, T = q.trajet;
        if (g.etat === 'libre' || g.etat === 'dehors') {
          if (!pleut) {
            g.delai = 0.4 + 3.6 * hasard(); g.refus.clear(); g.essais = 0; g.etat = 'libre';
            if (!causeries || !q.ronde?.length || q.parle || cherche || (g.envie -= dt) > 0) continue;
            g.envie = 45 + 60 * hasard();
            // (le soir et la nuit, plus d'une fois sur deux, il va plutôt se reposer un moment sous un toit, à moins de 25 m)
            const toit = soir && hasard() < 0.6 ? choisirAbri(g, 25) : null, a = toit || choisirCauserie(g);
            if (!a) continue;
            if (toit) { occupe.add(toit); g.repos = 30 + 35 * hasard(); }
            g.abri = a;
            g.origine = { x: q.x, z: q.z, cap: q.cap };
            cherche = g;
            g.recherche = chercherChemin(monde, [q.x, q.z], [a.x, a.z], q.y, { marge: 8, loin: 5000, autres: autour(g, false) });
            g.etat = 'cherche';
            continue;
          }
          if (g.etat === 'dehors') continue;
          if (q.parle || (g.delai -= dt) > 0 || cherche) continue;
          // (les vrais toits d'abord ; un avant-toit étroit, faute de mieux)
          const a = g.essais < 4 ? choisirAbri(g) || choisirAbri(g, portee, true) : null;
          if (!a) { g.etat = 'dehors'; continue; } // (aucun toit à sa portée : il reste à sa place, on peut toujours lui parler)
          g.abri = a;
          occupe.add(a);
          g.origine = { x: q.x, z: q.z, cap: q.cap };
          cherche = g;
          g.recherche = chercherChemin(monde, [q.x, q.z], [a.x, a.z], q.y, { autres: autour(g, false) });
          g.etat = 'cherche';
        } else if (g.etat === 'cherche') {
          const P = g.recherche.avancer();
          if (P === null) continue;
          cherche = null;
          g.recherche = null;
          if (!P.length || (g.abri.avec ? pleut : !pleut && !g.repos)) { occupe.delete(g.abri); refuser(g, g.abri, P.length ? 0 : 6); g.abri = null; g.repos = 0; g.essais++; g.delai = 0.2; g.etat = 'libre'; continue; }
          // (on lui a parlé pendant ce temps, ou sa ronde l'a porté plus loin : il part de là où il est)
          // (si un mur l'en sépare maintenant, il repasse d'abord par où il était : un enfant de Gokayama coupait l'angle d'une maison ; 2026-12-28)
          g.aller = [[q.x, q.z], ...(droit(monde, [q.x, q.z], P[1] || P[0], q.y) ? P.slice(1) : P)];
          partir(g, g.aller, 'va', g.abri.avec || (g.repos && !pleut) ? q.vitesse : Math.max(1.5, q.vitesse * 1.5));
        } else if (g.etat === 'va') {
          if (!T || T.fini) { q.trajet = null; g.etat = 'la'; g.delai = g.repos || 3 + 7 * hasard(); q.capVoulu = g.abri.cap ?? null; if (g.abri.avec) { q.avec = g.abri.avec.etat; q.avec.avec = q; g.delai = g.abri.duree; } } else if (g.abri.avec && pleut) { partir(g, [[q.x, q.z], ...g.aller.slice(0, T.i + 1).reverse()], 'revient', 1.6 * q.vitesse); } else if (T.bloque > 2.5) detour(g, [g.abri.x, g.abri.z]);
        } else if (g.etat === 'la') {
          if (g.abri.avec) {
            // (chacun son tour ; on parle à l'un des deux : ils s'interrompent)
            const a = g.abri.avec.etat, k = Math.floor((g.delai + 20) / 2.3) % 2;
            if (a.parle || q.parle) { a.cause = q.cause = false; } else { q.cause = k === 0; a.cause = k === 1; if ((g.delai -= dt) > 0 && !pleut) continue; }
            if (q.parle || (a.parle && !pleut)) continue;
            taire(g);
            q.capVoulu = null;
            partir(g, [[q.x, q.z], ...g.aller.slice(0, -1).reverse()], 'revient', q.vitesse * (pleut ? 1.6 : 1));
            continue;
          }
          if (pleut) { g.delai = Math.max(g.delai, 2 + 5 * hasard() * dt); continue; }
          if (q.parle || (g.delai -= dt) > 0) continue;
          q.capVoulu = null;
          partir(g, [[q.x, q.z], ...g.aller.slice(0, -1).reverse()], 'revient', q.vitesse);
        } else if (g.etat === 'revient' && T && !T.fini) {
          if (T.bloque > 2.5) detour(g, [g.origine.x, g.origine.z]);
        } else if (g.etat === 'revient') {
          q.trajet = null;
          if (g.abri) occupe.delete(g.abri);
          g.abri = null;
          g.repos = 0;
          g.etat = 'libre';
          g.delai = 1 + 3 * hasard();
          if (!q.ronde && q.cap0 == null) q.capVoulu = g.origine.cap; // (il se remet comme il était ; cap0 : le jeu le fait déjà)
        }
      }
    },
    /** Tout de suite chacun à sa place (on a quitté le lieu, un essai recommence). */
    remettre() {
      for (const g of gens) {
        const q = g.p.etat;
        if (g.etat !== 'libre' && g.etat !== 'dehors' && g.origine) Object.assign(q, { x: g.origine.x, z: g.origine.z, cap: g.origine.cap, v: 0 });
        taire(g);
        q.trajet = null; q.capVoulu = null;
        Object.assign(g, { etat: 'libre', delai: 1, abri: null, recherche: null, essais: 0, repos: 0 });
        g.refus.clear();
      }
      occupe.clear();
      cherche = null;
    },
  };
}
