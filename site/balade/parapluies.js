// ================================================================
//  Sous l'averse, chacun a de quoi s'abriter (2026-12-30 ; le propriétaire : « les PNJ ne s'abritent pas tous en cas de pluie »). Ceux qui se promènent courent
//  sous un toit (chemins.js, creerRefuges) ; tous les autres, qu'on doit trouver à leur place, et ceux qui n'ont aucun toit à leur portée, restaient trempés : un
//  sur deux. Ils ouvrent un parapluie de papier (wagasa, 和傘 ; l'anneau clair : 蛇の目, « l'œil du serpent »), jaune pour les enfants, comme sur le chemin de
//  l'école. Qui a les deux mains prises (Sumi devant sa toile, un pêcheur, un musicien) a un grand parasol rouge planté près de lui (野点傘, celui des thés en
//  plein air). Style doux seulement (personnages.js : porter, abriter, ranger).
//  Un seul maillage par parapluie, moins de deux cents triangles ; deux parapluies qui se touchent rapetissent, comme on les resserre dans la foule.
// ================================================================

const R0 = 0.72, CREUX = 0.27, PI = Math.PI;
// (la toile, l'anneau, le dessous) : des teintes de papier huilé
const TEINTES = [['#c4452f', '#f2e6cc', '#a43c2c'], ['#3f6088', '#eef0ea', '#365274'], ['#6c8a4c', '#f0ead0', '#5a7440'], ['#7c4c6c', '#f0e2d6', '#683f5a'], ['#d79a3a', '#f6ecd0', '#b8822f'], ['#4c8a8a', '#eef0e2', '#3f7474']];
const ENFANT = ['#f2c43a', '#fbe9a0', '#d8ac30'], RELIGIEUX = ['#e8dcbc', '#b8552e', '#cfc2a0'];
const bosse = (r, R, creux) => creux * (r / R) ** 1.5;

/** La toile : le dessus et le dessous, une seule peau fermée au bord, qui festonne entre deux baleines ; centre en haut, en y = haut. */
function toile(THREE, a, { R, creux, haut, n, anneau, couleurs: [c, clair, dessous] }) {
  const pos = [], cols = [], pt = (r, t, y = 0) => [Math.sin(t) * r, haut - bosse(r, R, creux) + y, Math.cos(t) * r];
  const tri = (A, B, C, k) => { pos.push(...A, ...B, ...C); cols.push(k); };
  const bandes = [[0.02, anneau[0], c], [anneau[0], anneau[1], clair], [anneau[1], R, c]], sous = [[0.02, R * 0.55, dessous], [R * 0.55, R, dessous]];
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * 2 * PI, t1 = ((i + 1) / n) * 2 * PI, tm = (t0 + t1) / 2, bord = pt(R * 0.962, tm, 0.004);
    for (const [r0, r1, k] of bandes) {
      const A = pt(r0, t0), B = pt(r0, t1), C = pt(r1, t1), D = pt(r1, t0);
      if (r1 < R) { tri(A, D, C, k); tri(A, C, B, k); } else { tri(A, D, bord, k); tri(A, bord, B, k); tri(B, bord, C, k); }
    }
    for (const [r0, r1, k] of sous) {
      const e = r1 < R ? -0.012 : 0, A = pt(r0, t0, -0.012), B = pt(r0, t1, -0.012), C = pt(r1, t1, e), D = pt(r1, t0, e);
      if (r1 < R) { tri(A, C, D, k); tri(A, B, C, k); } else { tri(A, bord, D, k); tri(A, B, bord, k); tri(B, C, bord, k); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  a.piece(g, c, { couleurs: cols, nuance: 0.012 });
}

/** Le parapluie : son axe est y, la main en 0, le haut de la toile en y = L. */
function modele(THREE, a, couleurs, L) {
  toile(THREE, a, { R: R0, creux: CREUX, haut: L, n: 12, anneau: [0.27, 0.42], couleurs });
  a.cylindre(0.012, 0.014, L + 0.14, 6, '#c2a262', { y: (L - 0.1) / 2 }).cylindre(0.019, 0.019, 0.12, 6, '#5a3a2a', { y: -0.05 }).cone(0.026, 0.07, 6, '#3a2a22', { y: L + 0.03 });
  return a;
}
/** Le parasol planté : son pied en 0 (il s'enfonce), la toile en y = L. */
function parasol(THREE, a, L) {
  toile(THREE, a, { R: 1.15, creux: 0.36, haut: L, n: 16, anneau: [0.2, 0.3], couleurs: ['#c8402c', '#f2e6cc', '#a83a2a'] });
  a.cylindre(0.022, 0.026, L + 0.72, 7, '#b8985a', { y: (L - 0.66) / 2 }).cone(0.04, 0.12, 7, '#3a2a22', { y: L + 0.05 });
  for (const y of [0.42, 0.95, 1.5]) a.cylindre(0.028, 0.028, 0.022, 7, '#9a7c44', { y });
  return a;
}

const doux = (x) => x * x * (3 - 2 * x), borne = (x) => Math.max(0, Math.min(1, x));
// (la toile s'ouvre d'un coup sec, dépasse un peu, revient)
const ouvre = (t) => { const u = t - 1; return 1 + 2.1 * u * u * u + 1.1 * u * u; };

/**
 * env : { ctx (ctxPerso), groupe, passants, camera, etat (le joueur), exposes(p) : la pluie tombe-t-elle sur lui ?, abrite(id) : il est en route vers un toit,
 * libre(x, z, y) : peut-on s'y tenir ?, hasard }. maj(dt, pleut) à chaque image ; preparer() : fabriquer les modèles d'avance, au premier nuage.
 */
export function creerParapluies(THREE, { ctx, groupe, passants, camera, etat, exposes, enRoute, libre, hasard }) {
  const modeles = new Map(), V = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0), AXE = new THREE.Vector3();
  const mailler = (cle, faire) => {
    let fin = modeles.get(cle);
    if (!fin) modeles.set(cle, fin = faire().fin(0, false));
    const m = ctx.maillage(fin);
    m.traverse((q) => { q.receiveShadow = false; });
    m.visible = false;
    return m;
  };
  const gens = passants.filter((p) => p.perso.porter && !['torche', 'ramer', 'kagura', 'washi'].includes(p.tenue.pose)).map((p) => {
    const T = p.tenue, plante = T.pose === 'peindre' || T.pose === 'peche' || T.pose === 'kokiriko' || !!T.instrument;
    return { p, plante, main: T.pose === 'drapeau' || T.pose === 'tailler' ? 1 : 0, range: T.pose === 'balai' || T.pose === 'tailler', t: 0, delai: 0, voulu: false, dehors: false, objet: null, serre: 1, but: 1, max: 1, cx: 0, cy: 0, cz: 0, R: 0 };
  });
  let k = 0;
  const teinte = (p) => {
    const T = p.tenue;
    if ((T.taille || 1) < 0.8) return ENFANT;
    if (/moine|pretre|guji|miko|chiho|kannushi|negi/i.test(p.id)) return RELIGIEUX;
    let h = 7; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) % 9973;
    return TEINTES[h % TEINTES.length];
  };

  /** Où il tient son parapluie : le manche passe à côté de la tête et du chapeau, puis se penche au-dessus d'eux ; la toile juste assez haut pour ne toucher ni l'un ni l'autre. */
  function placer(g) {
    const { p } = g, M = p.perso.mesurer(), e = p.etat;
    // (un poteau, un mur, un tronc de ce côté : il le tient de l'autre main ; avec une canne dans celle-là, une toile plus petite)
    if (!g.main && !e.ronde?.length) {
      const place = (s) => { let n = 0; for (let k = 0; k < 10; k++) { const u = s * 0.3 + 0.62 * Math.cos(k * PI / 5), v = 0.62 * Math.sin(k * PI / 5); n += libre(e.x + u * Math.cos(e.cap) + v * Math.sin(e.cap), e.z - u * Math.sin(e.cap) + v * Math.cos(e.cap), e.y) ? 1 : 0; } return n; };
      const ici = place(-1);
      if (p.tenue.canne) g.max = ici < 9 ? 0.64 : 1; else if (place(1) > ici) g.main = 1;
    }
    const s = g.main ? 1 : -1;
    if (!M || M.large > 0.56) { g.rien = true; return; } // (un grand chapeau de paille tressée, 菅笠 : c'est déjà son parapluie)
    const passe = M.large + 0.03, x = Math.min(0.48, passe + 0.075), z = 0.08, y = 0.75 - Math.sqrt(Math.max(0, 0.303 ** 2 - (x - 0.205) ** 2 - z * z));
    const pente = Math.min(0.24, (x - passe) / (M.bord - y));
    AXE.set(-s * pente, 1, -0.1).normalize();
    let L = 0;
    for (const [a, b, c] of M.points) {
      V.set(a - s * x, b - y, c - z);
      const u = V.dot(AXE), r = Math.sqrt(Math.max(0, V.lengthSq() - u * u));
      if (r < R0) L = Math.max(L, u + bosse(r, r < 0.56 ? 0.56 : R0, CREUX) + 0.045);
    }
    // (deux qui se tiennent côte à côte, des amoureux, des juges : le plus grand le lève plus haut, une toile passe au-dessus de l'autre)
    const q = p.etat, haut = p.tenue.taille || 1;
    if (gens.some((o) => o !== g && !o.plante && !o.p.etat.ronde?.length && Math.hypot(o.p.etat.x - q.x, o.p.etat.z - q.z) < 1.5 && ((o.p.tenue.taille || 1) < haut || ((o.p.tenue.taille || 1) === haut && gens.indexOf(o) > gens.indexOf(g))))) L += 0.28;
    L = Math.round(L * 25) / 25; // (au centimètre près, chacun aurait son modèle)
    const c = teinte(p);
    g.objet = mailler(`${c[0]}|${L}`, () => modele(THREE, ctx.atelier(), c, L));
    g.objet.position.set(s * x, y, z);
    g.objet.quaternion.setFromUnitVectors(HAUT, AXE);
    g.L = L;
    g.taille = p.tenue.taille || 1;
    p.perso.porter(g.objet, g.main, s * x, y, z);
  }
  function planter(g) {
    const q = g.p.etat, c = Math.cos(q.cap), s = Math.sin(q.cap), R = (u, v) => [q.x + u * c + v * s, q.z - u * s + v * c];
    // (Sumi : derrière son chevalet, du côté de sa caisse, inkami.js : le manche passe à 20 cm de la toile et de sa pince ; les autres : dans leur dos, à
    // droite) ; le parasol se penche au-dessus de lui
    const L = 2.42, peint = g.p.tenue.pose === 'peindre', [x, z] = peint ? R(-0.58, 0.88) : R(-0.42, -0.5), [hx, hz] = peint ? R(-0.13, 0.38) : R(0, 0.05);
    g.objet = mailler(`parasol|${L}`, () => parasol(THREE, ctx.atelier(), L));
    g.objet.position.set(x, q.y, z);
    g.objet.quaternion.setFromUnitVectors(HAUT, AXE.set(hx - x, L, hz - z).normalize());
    g.L = L; g.taille = 1;
    groupe.add(g.objet);
  }

  /** Dix fois par seconde : qui est sous la pluie, et de combien chacun resserre sa toile pour ne pas entrer dans celle du voisin. */
  function regarder(pleut) {
    const pres = [];
    for (const g of gens) {
      if (!pleut) g.dehors = false;
      else if (g.p.etat.x !== g.vx || g.p.etat.z !== g.vz || !g.vu) { g.vx = g.p.etat.x; g.vz = g.p.etat.z; g.vu = true; g.dehors = exposes(g.p); }
      if (g.t > 0.2 && g.objet && !g.plante && g.p.perso.objet.visible) {
        const e = g.objet.matrixWorld.elements;
        g.cx = e[12] + e[4] * g.L; g.cy = e[13] + e[5] * g.L; g.cz = e[14] + e[6] * g.L; g.R = R0 * g.taille;
        if (Math.hypot(g.cx - camera.position.x, g.cz - camera.position.z) < 40) pres.push(g);
      }
      g.but = 1;
    }
    for (let i = 0; i < pres.length; i++) {
      const a = pres[i], d = Math.hypot(a.cx - etat.x, a.cz - etat.z);
      // (le voyageur, son chapeau : il passe à côté sans que la toile lui rentre dans la tête)
      if (Math.abs(a.cy - CREUX * a.taille - etat.y - 1.3) < 0.45) a.but = Math.min(a.but, (d - 0.42) / a.R);
      for (let j = i + 1; j < pres.length; j++) {
        const b = pres[j];
        if (Math.abs(a.cy - b.cy) > 0.22) continue;
        const e = (Math.hypot(a.cx - b.cx, a.cz - b.cz) - 0.03) / (a.R + b.R);
        a.but = Math.min(a.but, e); b.but = Math.min(b.but, e);
      }
    }
  }

  return {
    gens,
    preparer() { for (const g of gens) if (!g.objet && !g.rien) { if (!g.plante) placer(g); return; } },
    maj(dt, pleut) {
      if ((k += dt) > 0.1) { k = 0; regarder(pleut); }
      for (const g of gens) {
        if (g.rien) continue;
        const route = pleut && enRoute(g.p.id), voulu = g.dehors && !route;
        if (voulu !== g.voulu) { g.voulu = voulu; g.delai = voulu ? 0.3 + 1.7 * hasard() : pleut ? 0 : 0.8 + 3 * hasard(); }
        if (g.delai > 0) { g.delai -= dt; continue; }
        if (!voulu && g.t === 0) continue;
        if (!g.objet) { if (g.plante) planter(g); else placer(g); if (g.rien) continue; }
        g.t = borne(g.t + (voulu ? dt / 0.75 : -dt / 0.6));
        const bras = doux(borne(g.t / 0.5)), t = borne((g.t - 0.35) / 0.65), e = 0.1 + 0.9 * ouvre(t);
        g.serre += (Math.max(0.62, Math.min(g.max, g.but)) - g.serre) * Math.min(1, dt * 6);
        const large = e * (g.plante ? 1 : g.serre);
        g.objet.visible = g.t > 0.12 && (!g.plante || g.p.perso.objet.visible);
        g.objet.scale.set(large, g.plante ? 0.5 + 0.5 * bras : 1, large);
        if (!g.plante) { g.p.perso.abriter(bras); if (g.range) g.p.perso.ranger(g.t > 0); }
      }
    },
    /** Tout de suite, tous fermés (un essai recommence). */
    remettre() { for (const g of gens) { g.t = 0; g.voulu = g.vu = g.dehors = false; g.delai = 0; if (g.objet) g.objet.visible = false; if (!g.plante) { g.p.perso.abriter(0); if (g.range) g.p.perso.ranger(false); } } },
  };
}
