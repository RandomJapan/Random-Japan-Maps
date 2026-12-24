// ================================================================
//  Les deux autres rencontres rares (2026-12-23, la V2 « Un Japon vivant ») : la dame des neiges (雪女) à la fête de la neige d'Iiyama, l'ombrelle à un œil (唐傘お化け)
//  dans la vapeur de Beppu. Les mêmes règles que le kappa (yokai.js) : un indice, quelques secondes, plus rien ; ni gain, ni repère, ni texte ; parler ou ouvrir la
//  carte passe avant. Des scènes imaginées pour le jeu, pas des légendes des lieux. Chargé seulement par un lieu qui en a une.
// ================================================================
import { rond, tache, yeuxSur } from './compagnons.js';
import { clairci, oeil, oeilContent } from './formes.js';
import { amorti, rampe } from './allures.js';
import { lisse } from './temps-vivant.js';

const PI = Math.PI, ecartAngle = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const groupe = (THREE, p, parent) => { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; };
/** Un seul maillage pour tout le corps, dans une matière à elle qui sait s'effacer grain par grain (comme de la neige, ou de la vapeur). */
function assembler(ctx, racine, os, morceaux, eclat = 0) {
  racine.updateMatrixWorld(true);
  const place = (g) => g.matrixWorld.clone(), peau = ctx.maillageUni(morceaux.map(([a, g, k]) => ({ geo: k ? a.fin(0, false).geometrie.scale(k, k, k) : a.fin(0, false).geometrie, matrice: place(g), os: os.indexOf(g) })), os, os.map((g) => place(g).invert()), racine);
  const m = peau.material, n = m.clone();
  // (eclat : une clarté à elle, pour qu'une silhouette blanche se détache de la neige, la nuit)
  n.onBeforeCompile = (s, rendu) => { m.onBeforeCompile(s, rendu); if (eclat) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${eclat.toFixed(3)};`); };
  n.customProgramCacheKey = () => `${m.customProgramCacheKey()}|efface${eclat}`;
  n.alphaHash = true;
  peau.material = n; peau.receiveShadow = false;
  racine.add(peau);
  return { peau, voile: (v) => { n.opacity = v; peau.castShadow = v > 0.6; } };
}

// ---------------------------------------------------------------- La dame des neiges
/** 1,35 m : un kimono blanc qui bleuit vers le bas, de longs cheveux noirs, un visage pâle ; pas de pieds : le bas du kimono se perd dans la neige. */
function corpsYuki(ctx) {
  const { THREE, atelier } = ctx, B = '#f4f8fc', BL = '#b9d4ea', OBI = '#8fb4d8', NUIT = '#2b3350', NUITC = '#46527a', PEAU = '#fbeee9';
  const racine = new THREE.Group(), corps = groupe(THREE, [0, 0, 0], racine), tete = groupe(THREE, [0, 0.8, 0.01], corps), bras = [groupe(THREE, [-0.135, 0.72, 0.01], corps), groupe(THREE, [0.135, 0.72, 0.01], corps)];
  const k = atelier(), tour = (a, pts, c, o) => a.piece(new THREE.LatheGeometry(pts.map(([y, r]) => new THREE.Vector2(r, y)), 26), c, o);
  tour(k, [[-0.02, 0.33], [0.06, 0.29], [0.2, 0.245], [0.36, 0.2], [0.5, 0.165], [0.62, 0.16], [0.72, 0.14], [0.79, 0.075], [0.81, 0.02]], B, { sz: 0.86, parSommet: (x, y) => [BL, B, rampe(0.02, 0.36, y)] });
  // l'obi, son nœud dans le dos ; le col croisé, le pan du kimono
  tour(k, [[0.47, 0.166], [0.475, 0.18], [0.6, 0.174], [0.605, 0.16]], OBI, { sz: 0.88 });
  k.ovale(0.075, clairci(OBI, 0.25), { x: 0, y: 0.545, z: -0.18, sx: 1.35, sy: 0.8, sz: 0.55 }, 12);
  k.tube([[-0.1, 0.79, 0.03], [-0.045, 0.7, 0.118], [0.03, 0.6, 0.15]], 0.011, BL, { cotes: 6, pas: 10, trait: false }).tube([[0.1, 0.79, 0.03], [0.05, 0.71, 0.115], [0.0, 0.645, 0.142]], 0.011, BL, { cotes: 6, pas: 10, trait: false });
  k.tube([[0.045, 0.46, 0.158], [0.07, 0.25, 0.2], [0.095, 0.02, 0.27]], 0.006, BL, { cotes: 5, pas: 10, trait: false });
  // la tête : le visage, les joues, un sourire ; les cheveux : une calotte, la frange de côté, une longue nappe dans le dos, deux mèches devant
  const crane = (x, y, z) => [x * 0.19 * (1 + 0.05 * (1 - y * y)), 0.17 + y * 0.18, z * 0.175], t = atelier();
  rond(THREE, t, PEAU, crane, {}, 28, 20);
  for (const s of [-1, 1]) tache(THREE, t, crane, s * 0.62, -0.26, 0.17, 0.1, '#f4b7bd', { c2: PEAU, e: 0.002 });
  t.tube([[-0.022, 0.093, 0.163], [0, 0.086, 0.168], [0.022, 0.093, 0.163]], 0.004, '#c4606e', { cotes: 5, pas: 8, trait: false });
  rond(THREE, t, NUIT, (x, y, z) => { const dev = rampe(0.1, 0.55, z) * rampe(0.5, 0.1, y - 0.22 * Math.abs(x)), r = 1.09 - 0.2 * dev; return [x * 0.19 * r, 0.178 + y * 0.18 * r, z * 0.175 * r - 0.006]; }, { parSommet: (x, y) => [NUIT, NUITC, rampe(0.24, 0.36, y)] }, 30, 22);
  rond(THREE, t, NUIT, (x, y, z) => { const b = 0.5 - 0.5 * y; return [x * (0.15 + 0.045 * b), -0.12 + y * 0.37, -0.1 - 0.035 * b + z * 0.07]; }, { parSommet: (x, y) => [NUIT, NUITC, rampe(-0.1, 0.2, y)] }, 22, 16);
  for (const s of [-1, 1]) t.tube([[s * 0.168, 0.25, 0.06], [s * 0.192, 0.12, 0.075], [s * 0.18, -0.02, 0.085], [s * 0.165, -0.13, 0.09]], 0.024, NUIT, { cotes: 7, pas: 14 });
  t.ovale(0.026, '#ffffff', { x: 0.15, y: 0.29, z: 0.08, sz: 0.5 }, 8).ovale(0.011, OBI, { x: 0.156, y: 0.292, z: 0.094, sz: 0.6, trait: false }, 7);
  const places = yeuxSur(crane, 0.42, -0.02, 0.8), yeux = places.map((q) => { const g = groupe(THREE, q.p, tete); g.rotation.set(...q.r); return g; }), contents = places.map((q) => { const g = groupe(THREE, q.p, tete); g.rotation.set(...q.r); return g; });
  const manche = (s) => { const a = atelier(); return a.piece(new THREE.SphereGeometry(1, 16, 12), B, { deformer: (x, y, z) => { const b = 0.5 - 0.5 * y; return [x * (0.05 + 0.035 * b), -0.16 + y * 0.19, z * (0.055 + 0.085 * b * b) - 0.03 * b]; }, parSommet: (x, y) => [BL, B, rampe(-0.33, -0.1, y)] }).ovale(0.036, PEAU, { x: s * 0.004, y: -0.335, z: 0.03, sy: 1.1, sz: 0.8 }, 10); };
  const os = [corps, tete, ...bras, ...yeux, ...contents];
  const F = assembler(ctx, racine, os, [[k, corps], [t, tete], [manche(-1), bras[0]], [manche(1), bras[1]], ...places.map((q, i) => [oeil(atelier(), i ? 1 : -1, { k: q.k, noir: '#33426b' }), yeux[i]]), ...places.map((q, i) => [oeilContent(THREE, atelier()), contents[i], q.k * 0.95])], 0.42);
  return { racine, corps, tete, bras, yeux, contents, ...F };
}

// ---------------------------------------------------------------- L'ombrelle à un œil
/** 1,2 m : une vieille ombrelle de papier huilé à demi fermée, un grand œil, une langue, une jambe et sa geta. */
function corpsOmbrelle(ctx) {
  const { THREE, atelier } = ctx, PA = '#d9532f', PAF = '#93331f', CLAIR = '#f7e6b4', BOIS = '#8a6238', PEAU = '#f3c9a4', N = 12;
  const racine = new THREE.Group(), corps = groupe(THREE, [0, 0, 0], racine), haut = groupe(THREE, [0, 0.42, 0], corps), jambe = groupe(THREE, [0, 0.44, 0], corps), oeilG = groupe(THREE, [0, 0.27, 0.183], haut), paupiere = groupe(THREE, [0, 0.27, 0.183], haut), langue = groupe(THREE, [0, 0.115, 0.232], haut);
  oeilG.rotation.x = paupiere.rotation.x = -0.24;
  // la toile : un cône à douze pans qui gonfle un peu, creusé entre les baleines ; une bande claire au bord
  const rayonA = (h) => 0.012 + 0.245 * (1 - h) ** 0.8 + 0.02 * Math.sin(PI * h), pli = (a) => 1 - 0.075 * (0.5 - 0.5 * Math.cos(a * N)), c = atelier();
  c.piece(new THREE.CylinderGeometry(1, 1, 1, 72, 14, true), PA, { deformer: (x, y, z) => { const h = y + 0.5, a = Math.atan2(x, z), r = rayonA(h) * pli(a); return [Math.sin(a) * r, 0.02 + h * 0.66, Math.cos(a) * r]; }, parSommet: (x, y) => (y < 0.15 ? [CLAIR, CLAIR, 0] : y > 0.12 && y < 0.15 ? [CLAIR, CLAIR, 0] : [PAF, PA, rampe(0.05, 0.6, y)]) });
  c.piece(new THREE.CircleGeometry(0.25, 36), PAF, { y: 0.035, rx: PI / 2, trait: false });
  for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, p = (h) => { const r = rayonA(h) + 0.003; return [Math.sin(a) * r, 0.02 + h * 0.66, Math.cos(a) * r]; }; c.tube([p(0), p(0.3), p(0.65), p(0.97)], 0.005, BOIS, { cotes: 4, pas: 10, trait: false }); }
  c.cylindre(0.02, 0.028, 0.09, 10, BOIS, { y: 0.71 }).cylindre(0.046, 0.03, 0.03, 12, PAF, { y: 0.67 });
  // l'œil : un grand blanc, l'iris, l'éclat ; fermé : un trait courbe ; la bouche et la langue
  const o = atelier().ovale(0.098, '#fffaf0', { sx: 1, sy: 0.92, sz: 0.3 }, 20).ovale(0.05, '#2a1d20', { z: 0.022, sy: 1.1, sz: 0.3, trait: false }, 16).ovale(0.015, '#ffffff', { x: -0.016, y: 0.022, z: 0.036, sz: 0.3, trait: false }, 8);
  const f = atelier().tube([[-0.082, 0.012, 0.012], [-0.04, -0.018, 0.022], [0.04, -0.018, 0.022], [0.082, 0.012, 0.012]], 0.0085, '#2a1d20', { cotes: 6, pas: 12, trait: false });
  c.ovale(0.075, '#4a1c1c', { y: 0.12, z: 0.215, sx: 1.05, sy: 0.4, sz: 0.3, trait: false }, 14);
  const l = atelier().piece(new THREE.SphereGeometry(1, 12, 12), '#e4707a', { deformer: (x, y, z) => { const b = 0.5 - 0.5 * y; return [x * (0.032 + 0.012 * Math.sin(PI * b)), -0.075 + y * 0.09, z * 0.012 + 0.05 * Math.sin(PI * b * 0.8)]; } });
  // la jambe, une geta à deux dents, sa lanière
  const j = atelier().tube([[0, 0.05, 0], [0, -0.14, 0.012], [0, -0.33, 0]], 0.042, PEAU, { cotes: 10, pas: 10 }).ovale(0.05, PEAU, { y: -0.36, z: 0.035, sx: 0.85, sy: 0.6, sz: 1.5 }, 12)
    .boite(0.12, 0.024, 0.24, BOIS, { y: -0.395, z: 0.03 }).boite(0.11, 0.045, 0.03, BOIS, { y: -0.42, z: -0.03 }).boite(0.11, 0.045, 0.03, BOIS, { y: -0.42, z: 0.09 }).tube([[-0.045, -0.375, 0.02], [0, -0.335, 0.075], [0.045, -0.375, 0.02]], 0.008, '#b03a34', { cotes: 5, pas: 8, trait: false });
  const F = assembler(ctx, racine, [corps, haut, jambe, oeilG, paupiere, langue], [[c, haut], [j, jambe], [o, oeilG], [f, paupiere], [l, langue]]);
  return { racine, corps, haut, jambe, oeilG, paupiere, langue, ...F };
}

// ---------------------------------------------------------------- Ce que les deux ont en commun
/** L'entrée : au bon moment, dans le secteur, un tirage ; gagne() : la scène commence. Rend vrai si le joueur presse le pas, s'en va, ou fait autre chose. */
function entree(S, c, dedans, favorable, gagne) {
  if (S.etape !== 'rien') return;
  if (!dedans) { S.entre = false; return; }
  if (S.entre || !c.libre || !(favorable(c) || c.tirage.T.force != null)) return;
  const r = c.tirage.tirer();
  if (r === null) return;
  S.entre = true;
  if (r) { S.fois++; gagne(); }
}
const etat = () => ({ etape: 'rien', t: 0, x: 0, z: 0, cap: 0, entre: false, fois: 0, journal: [], signes: 0 });
/**
 * Parmi ces points [x, z], celui qu'on voit le mieux, de la tête (y) au bas du corps (c.voit, vie.js : ni derrière le voyageur, son chapeau ou le compagnon, ni sous la
 * mini-carte), et plutôt à côté du voyageur que dans l'alignement de la caméra (c.oeil), où sa tête touche le chapeau ; loin de lui d'au moins ecart.
 */
function mieuxVu(c, points, y, ecart = 0) {
  const moi = Math.atan2(c.x - c.oeil.x, c.z - c.oeil.z);
  let m = points[0], n = -1;
  for (const p of points) {
    if (Math.hypot(p[0] - c.x, p[1] - c.z) < ecart) continue;
    const cote = Math.abs(ecartAngle(Math.atan2(p[0] - c.oeil.x, p[1] - c.oeil.z), moi)), k = Math.min(c.voit(p[0], y, p[1]), c.voit(p[0], y - 0.75, p[1])) - 0.8 * (1 - rampe(0.05, 0.17, cote));
    if (k > n) { n = k; m = p; }
  }
  return m;
}
const alleur = (S) => (e) => { S.etape = e; S.t = 0; S.signes = 0; S.journal.push(e); if (S.journal.length > 24) S.journal.shift(); };

/**
 * La dame des neiges. o : { chemin : [[x, z] (derrière la sculpture), [x, z] (là où elle s'arrête)], arrets : [[x, z]…] (d'autres arrêts : elle prend celui qu'on voit
 * le mieux ; arrêtée toujours au même point, le chapeau du voyageur la cachait, 2026-12-24), secteur(x, z), hauteur(x, z) }. La nuit, sous une neige légère.
 * Une traînée de neige court au ras du sol, derrière la sculpture ; elle en sort, regarde, salue, et la neige l'emporte ; plus vite si l'on court vers elle.
 */
export function creerYuki(ctx, o) {
  const F = corpsYuki(ctx), K = o.taille ?? 1.4, objet = new ctx.THREE.Group(), S = etat(), aller = alleur(S), A = o.chemin[0], arrets = [o.chemin[1], ...(o.arrets || [])];
  let B = o.chemin[1];
  const placer = (c) => { B = mieuxVu(c, arrets, o.hauteur(...B) + 1.1); };
  F.racine.scale.setScalar(K); objet.add(F.racine); objet.visible = false;
  let v = 0, rit = 0, cligne = 0, prochain = 2, vite = 1;
  const favorable = (c) => c.phase === 'nuit' && c.E.neige > 0.05 && c.E.brume < 0.75;
  const partir = (k = 1) => { if (S.etape === 'rien' || S.etape === 'efface') return; vite = k; aller(S.etape === 'indice' ? 'rien' : 'efface'); };
  return {
    objet, S, favorable, get la() { return S.etape !== 'rien'; }, taire() { aller('rien'); v = 0; objet.visible = false; S.entre = false; },
    maj(dt, temps, c) {
      const dedans = o.secteur(c.x, c.z);
      entree(S, c, dedans, favorable, () => { placer(c); aller('indice'); });
      if (S.etape === 'rien') { objet.visible = false; v = 0; return; }
      S.t += dt;
      const d = Math.hypot(c.x - S.x, c.z - S.z);
      if (S.etape === 'indice') {
        // la traînée : une bouffée tous les 0,16 s, de A vers B ; le compagnon la suit des yeux
        const n = Math.min(9, Math.floor(S.t / 0.16));
        while (S.signes <= n) { const f = S.signes++ / 9, x = A[0] + (B[0] - A[0]) * f, z = A[1] + (B[1] - A[1]) * f; c.neige(x, o.hauteur(x, z), z, 0.6 + 0.5 * f); if (S.signes === 1) c.son('souffle', x, z, 0.8); }
        if (S.t < dt * 1.5) c.compagnon(B[0], B[1], 3);
        if (!c.libre || !dedans) partir();
        else if (S.t > 1.5) { placer(c); [S.x, S.z] = A; S.cap = Math.atan2(B[0] - A[0], B[1] - A[1]); aller('passe'); c.compagnon(B[0], B[1], 7); }
      } else if (S.etape !== 'efface' && (!c.libre || !dedans)) partir(1.4);
      else if (S.etape !== 'efface' && c.v > 4.2 && d < 11) partir(2.6);
      if (S.etape === 'passe') { const f = lisse(0, 1.8, S.t); S.x = A[0] + (B[0] - A[0]) * f; S.z = A[1] + (B[1] - A[1]) * f; if (S.t > 1.8) aller('regarde'); }
      else if (S.etape === 'regarde' && S.t > 1.2) aller('salue');
      else if (S.etape === 'salue' && S.t > 2.6) { partir(1); c.sourire(1.5); }
      if (S.etape === 'salue' && S.t < dt * 1.5) c.sourire(3);
      if (S.etape === 'efface') {
        if (S.signes < 3 && S.t * vite > S.signes * 0.3) { S.signes++; c.neige(S.x, o.hauteur(S.x, S.z) + 0.3 * S.signes, S.z, 1.1); if (S.signes === 1) c.son('souffle', S.x, S.z, 0.6); }
        if (S.t * vite > 1.3) { aller('rien'); objet.visible = false; return; }
      }
      // ---- la pose : elle glisse sans un pas ; ses manches et ses cheveux traînent un peu
      v = S.etape === 'efface' ? Math.min(v, 1 - lisse(0, 1.2, S.t * vite)) : S.etape === 'indice' ? 0 : amorti(v, 1, 2.6, dt);
      objet.visible = v > 0.01;
      if (!objet.visible) return;
      F.voile(v);
      objet.position.set(S.x, o.hauteur(S.x, S.z) + 0.02 * Math.sin(temps * 1.6), S.z);
      const vise = S.etape === 'passe' ? Math.atan2(B[0] - A[0], B[1] - A[1]) : Math.atan2(c.x - S.x, c.z - S.z);
      S.cap += ecartAngle(vise, S.cap) * Math.min(1, dt * 3.2);
      const salut = S.etape === 'salue' ? lisse(0, 0.7, S.t) * (1 - lisse(1.5, 2.3, S.t)) : 0, manche = S.etape === 'salue' || S.etape === 'efface' ? 1 : 0;
      rit = amorti(rit, manche, 7, dt);
      F.racine.rotation.set(0, S.cap, 0.018 * Math.sin(temps * 1.1));
      F.corps.rotation.x = 0.24 * salut + (S.etape === 'passe' ? 0.07 : 0);
      F.tete.rotation.set(0.2 * salut - 0.04, S.etape === 'passe' ? 0.35 : 0, 0.1 * rit, 'YXZ');
      // (la manche devant la bouche : elle sourit)
      F.bras[0].rotation.set(-0.22 - 0.1 * Math.sin(temps * 1.3), 0, -0.2);
      F.bras[1].rotation.set(-0.22 - 1.75 * rit, 0, 0.2 - 0.62 * rit);
      if ((prochain -= dt) < 0) { cligne = 0.14; prochain = 1.8 + 2 * Math.random(); }
      cligne = Math.max(0, cligne - dt);
      for (const g of F.yeux) { if (rit > 0.5) g.scale.setScalar(1e-4); else g.scale.set(1, cligne > 0 ? 0.1 : 1, 1); }
      for (const g of F.contents) g.scale.setScalar(rit > 0.5 ? 1 : 1e-4);
    },
  };
}

/**
 * L'ombrelle à un œil. o : { places : [[x, z]…] (devant le comptoir, entre deux colonnes de vapeur), cap, bonds : [[x, z]…] (là où elle peut retomber), vapeurs : [[x, z]…] (là où
 * elle disparaît), secteur, hauteur }. Chaque fois, l'endroit qu'on voit le mieux. À la fin de l'averse : deux bouffées de vapeur, et entre elles une vieille ombrelle qui n'était pas là ; elle tressaille ; elle ouvre l'œil, bondit deux fois, et rejoint la vapeur.
 */
export function creerOmbrelle(ctx, o) {
  const F = corpsOmbrelle(ctx), K = o.taille ?? 1.05, objet = new ctx.THREE.Group(), S = etat(), aller = alleur(S);
  F.racine.scale.setScalar(K); objet.add(F.racine); objet.visible = false;
  let v = 0, ouvert = 0, cligne = 0, ecrase = 0, saut = null, vapeur = o.vapeurs[0];
  // (un bond de 0,9 à 2,4 m, vers là où on la verra ; la vapeur la plus proche, pour s'en aller)
  const versBond = (c) => { const l = o.bonds.filter((p) => { const d = Math.hypot(p[0] - S.x, p[1] - S.z); return d > 0.9 && d < 2.4; }); return mieuxVu(c, l.length ? l : o.bonds, o.hauteur(S.x, S.z) + 0.95, 1.4); };
  const versVapeur = () => { vapeur = o.vapeurs.reduce((m, p) => (Math.hypot(p[0] - S.x, p[1] - S.z) < Math.hypot(m[0] - S.x, m[1] - S.z) ? p : m)); return vapeur; };
  const favorable = (c) => (c.E.pluie > 0.02 && c.E.pluie < 0.45 && c.E.temps !== 'averse') || (c.E.pluie <= 0.02 && c.E.depuisPluie < 60);
  const partir = () => { if (S.etape === 'rien' || S.etape === 'efface' || S.etape === 'fuit') return; if (S.etape === 'indice' && v < 0.05) { aller('rien'); return; } aller('fuit'); sauter(versVapeur(), 0.5, 0.75); };
  const sauter = (vers, duree, haut) => { saut = { de: [S.x, S.z], vers, t: 0, duree, haut }; };
  return {
    objet, S, favorable, get la() { return S.etape !== 'rien'; }, taire() { aller('rien'); v = 0; saut = null; objet.visible = false; S.entre = false; },
    maj(dt, temps, c) {
      const dedans = o.secteur(c.x, c.z);
      entree(S, c, dedans, favorable, () => { aller('indice'); const p = mieuxVu(c, o.places, o.hauteur(...o.places[0]) + 0.95, 1.4); Object.assign(S, { x: p[0], z: p[1], cap: o.cap }); v = ouvert = 0; saut = null; });
      if (S.etape === 'rien') { objet.visible = false; return; }
      S.t += dt;
      const y0 = o.hauteur(S.x, S.z);
      if (S.etape === 'indice') {
        // une bouffée de vapeur à gauche, une autre à droite ; elles s'écartent : l'ombrelle est là, entre les deux, l'œil fermé ; elle tressaille deux fois, et ses baleines claquent
        if (!S.signes) { S.signes = 1; c.nuage(S.x - 0.62, y0 + 0.25, S.z, 1.35); c.compagnon(S.x, S.z, 3.2); }
        if (S.signes === 1 && S.t > 0.32) { S.signes = 2; c.nuage(S.x + 0.62, y0 + 0.25, S.z, 1.35); }
        v = lisse(0.45, 0.95, S.t);
        if (S.signes > 1 && S.signes < 4 && S.t > (S.signes === 2 ? 1.2 : 2.1)) { S.signes++; c.son('toc', S.x, S.z, 0.7); }
        if (S.t > 3.0) { aller('regarde'); c.compagnon(S.x, S.z, 7); c.sourire(4); }
      } else if (S.etape !== 'efface' && S.etape !== 'fuit' && (!c.libre || !dedans || (c.v > 4.2 && Math.hypot(c.x - S.x, c.z - S.z) < 6))) partir();
      if (S.etape === 'regarde' && S.t > 1.5) { aller('bond1'); sauter(versBond(c), 0.42, 0.42); }
      else if (S.etape === 'bond1' && S.t > 0.85) { aller('bond2'); sauter(versBond(c), 0.42, 0.42); }
      else if (S.etape === 'bond2' && S.t > 1.25) { aller('fuit'); sauter(versVapeur(), 0.55, 0.8); }
      if (S.etape === 'fuit' && S.t > 0.42) { if (!S.signes) { S.signes = 1; c.nuage(vapeur[0], o.hauteur(...vapeur) + 0.3, vapeur[1], 1.9); } if (S.t > 0.6) aller('efface'); }
      if (S.etape === 'efface') { v = Math.min(v, 1 - lisse(0, 0.35, S.t)); if (S.t > 0.4) { aller('rien'); objet.visible = false; return; } }
      let h = 0;
      if (saut) {
        saut.t += dt;
        const f = Math.min(1, saut.t / saut.duree);
        S.x = saut.de[0] + (saut.vers[0] - saut.de[0]) * f; S.z = saut.de[1] + (saut.vers[1] - saut.de[1]) * f; h = saut.haut * 4 * f * (1 - f);
        if (f >= 1) { saut = null; ecrase = 1; if (S.etape !== 'fuit') c.son('toc', S.x, S.z, 1); }
      }
      ecrase = amorti(ecrase, 0, 9, dt);
      objet.visible = v > 0.01;
      if (!objet.visible) return;
      F.voile(v);
      objet.position.set(S.x, o.hauteur(S.x, S.z) + h, S.z);
      const eveil = S.etape !== 'indice';
      if (eveil) S.cap += ecartAngle(Math.atan2(c.x - S.x, c.z - S.z), S.cap) * Math.min(1, dt * 6);
      const frisson = S.etape === 'indice' ? Math.max(Math.exp(-6 * Math.max(0, S.t - 1.2)) * (S.t > 1.2), Math.exp(-6 * Math.max(0, S.t - 2.1)) * (S.t > 2.1)) : 0;
      ouvert = amorti(ouvert, eveil ? 1 : 0, 14, dt);
      const etire = h > 0 ? 0.1 : -0.2 * ecrase;
      F.racine.rotation.set(0, S.cap, 0.09 * frisson * Math.sin(temps * 46) + 0.05 * Math.sin(temps * 2.3) * ouvert);
      F.racine.scale.set(K * (1 - etire * 0.6), K * (1 + etire), K * (1 - etire * 0.6));
      F.haut.rotation.set(-0.1 * ouvert, 0.22 * Math.sin(temps * 1.4) * ouvert, 0);
      F.haut.scale.set(1 + 0.12 * ouvert * (0.6 + 0.4 * Math.sin(temps * 3)) + (h > 0 ? 0.12 : 0), 1, 1 + 0.12 * ouvert + (h > 0 ? 0.12 : 0));
      F.jambe.rotation.x = h > 0 ? 0.35 : 0;
      if ((S.clin = (S.clin ?? 1.1) - dt) < 0) { cligne = 0.15; S.clin = 1.4 + Math.random(); }
      cligne = Math.max(0, cligne - dt);
      const vu = ouvert > 0.4 && cligne <= 0;
      F.oeilG.scale.setScalar(vu ? Math.min(1, ouvert * 1.1) : 1e-4); F.paupiere.scale.setScalar(vu ? 1e-4 : 1);
      F.langue.scale.set(1, Math.max(1e-3, ouvert * (1 + 0.12 * Math.sin(temps * 7))), 1); F.langue.rotation.z = 0.16 * Math.sin(temps * 5.2);
    },
  };
}
