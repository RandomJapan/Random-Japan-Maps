// ================================================================
//  Les rencontres rares (2026-12-23, la V2 « Un Japon vivant ») : un yōkai curieux, quelques secondes, puis plus rien. Aucun gain, aucun repère, aucun texte :
//  un détail à remarquer. Des scènes imaginées pour le jeu, pas des légendes des lieux. Le premier : le kappa de la rivière de Nagoro.
//  Un indice d'abord (deux ronds sur l'eau, le compagnon qui tourne la tête, un clapot : compris même sans le son). Qui ralentit le voit ; qui court le fait fuir ;
//  parler à quelqu'un ou ouvrir la carte passe toujours avant.
// ================================================================
import { rond, tache, yeuxSur, bosse } from './compagnons.js';
import { clairci, oeil, oeilContent } from './formes.js';
import { amorti, rampe } from './allures.js';
import { lisse } from './temps-vivant.js';

const PI = Math.PI;
/** Une entrée favorable sur quatre ; puis dix minutes de jeu, et être sorti du secteur, avant un nouveau tirage (même perdu). */
export const CHANCE = 0.25, REPOS = 600;

/** Le tirage au sort, commun à tous les lieux : une seule rencontre à la fois. hasard : du temps du monde (la même graine redonne la même promenade). */
export function creerTirage(hasard) {
  const T = { attente: 0, sorti: true, force: null, tirages: 0 };
  return {
    T,
    /** dt : du jeu vraiment joué ; dedans : le joueur est dans le secteur d'une rencontre. */
    maj(dt, dedans) { T.attente = Math.max(0, T.attente - dt); if (!dedans) T.sorti = true; },
    /** On entre dans un secteur, tout y est favorable : la rencontre a-t-elle lieu ? null : pas de tirage maintenant. */
    tirer() {
      if (T.force != null) { const f = T.force; T.force = null; T.attente = REPOS; T.sorti = false; T.tirages++; return f; }
      if (T.attente > 0 || !T.sorti) return null;
      T.attente = REPOS; T.sorti = false; T.tirages++;
      return hasard() < CHANCE;
    },
    /** Pour les essais : le prochain tirage sera gagné (true) ou perdu (false), sans attendre. */
    forcer(oui = true) { T.force = oui; },
    remettre() { Object.assign(T, { attente: 0, sorti: true, force: null }); },
  };
}

// ---------------------------------------------------------------- Le kappa
/** Son corps : 1 m de haut, les pieds en moins ; y = 0 : la surface de l'eau quand il est sorti jusqu'à la taille. Un seul maillage, qui suit ses os. */
function corpsKappa(ctx) {
  const { THREE, atelier } = ctx;
  const V = '#9cdc76', VF = '#66ad5a', VC = '#e2f2b8', BEC = '#f0b83f', CAR = '#8a6a3c', CARF = '#5f4a2c', CH = '#3f584a', EAU = '#bfeaf6';
  const racine = new THREE.Group(), G = (p, parent) => { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; };
  const corps = G([0, 0, 0], racine), tete = G([0, 0.3, 0.02], corps), bras = [G([-0.155, 0.2, 0.03], corps), G([0.155, 0.2, 0.03], corps)];
  const tronc = atelier();
  rond(THREE, tronc, V, (x, y, z) => { const b = 0.5 - 0.5 * y; return [x * (0.155 + 0.03 * b), 0.04 + y * 0.27, z * (0.135 + 0.025 * b)]; }, { parSommet: (x, y) => [VF, V, rampe(-0.16, 0.16, y)] }, 22, 16);
  // le ventre clair, ses plis ; la carapace, son bord, ses écailles
  rond(THREE, tronc, VC, (x, y, z) => [x * 0.115, 0.02 + y * 0.2, 0.06 + z * 0.095], { parSommet: (x, y) => [clairci(V, 0.25), VC, rampe(-0.16, 0.05, y)] }, 18, 12);
  for (const y of [-0.05, 0.03, 0.11]) tronc.tube([[-0.085, y + 0.012, 0.118], [-0.04, y, 0.15], [0.04, y, 0.15], [0.085, y + 0.012, 0.118]], 0.0035, '#9cc070', { cotes: 5, pas: 10, trait: false });
  rond(THREE, tronc, CAR, (x, y, z) => [x * 0.2, 0.06 + y * 0.245, -0.085 + (z < 0 ? z * 0.135 : z * 0.035)], { parSommet: (x, y, z) => [CARF, CAR, rampe(0.0, 0.7, 0.5 + 0.5 * Math.cos(x * 34) * Math.cos((y - 0.06) * 30))] }, 26, 20);
  tronc.piece(new THREE.TorusGeometry(1, 0.085, 7, 26), clairci(CAR, 0.28), { sx: 0.2, sy: 0.245, sz: 0.2, y: 0.06, z: -0.08 });
  // la tête : ronde, les joues, le bec court, les cheveux en couronne, l'assiette et son eau
  const crane = (x, y, z) => { const jo = bosse(Math.hypot(Math.abs(x) - 0.8, y + 0.4, z - 0.3), 0.8); return [x * 0.205 * (1 + 0.08 * jo), 0.15 + y * 0.18, 0.01 + z * 0.185]; };
  const t = atelier();
  rond(THREE, t, V, crane, { parSommet: (x, y) => [VF, V, rampe(-0.02, 0.12, y)] }, 28, 20);
  rond(THREE, t, BEC, (x, y, z) => [x * 0.072 * (1 - 0.3 * Math.max(0, z)), 0.108 + y * 0.034 - 0.012 * Math.max(0, z), 0.165 + z * 0.085], { parSommet: (x, y) => ['#d8932c', BEC, rampe(0.085, 0.115, y)] }, 16, 10);
  t.tube([[-0.066, 0.104, 0.19], [-0.03, 0.094, 0.238], [0.03, 0.094, 0.238], [0.066, 0.104, 0.19]], 0.004, '#9a5a22', { cotes: 5, pas: 10, trait: false });
  for (const s of [-1, 1]) { t.ovale(0.005, '#9a5a22', { x: s * 0.018, y: 0.127, z: 0.236, trait: false }, 6); tache(THREE, t, crane, s * 0.72, -0.2, 0.2, 0.13, '#f3a08c', { c2: '#a9c97a', e: 0.002 }); }
  for (let k = 0; k < 13; k++) {
    // (une mèche : une goutte aplatie, posée sur le crâne, la pointe en bas ; plus courte devant, sur le front)
    const a = (k / 13) * 2 * PI + 0.24, dev = Math.max(0, Math.cos(a)), l = 0.085 - 0.035 * dev;
    t.piece(new THREE.SphereGeometry(1, 9, 8), CH, { deformer: (x, y, z) => { const h = 0.5 - 0.5 * y, r = 0.112 + 0.085 * h - 0.012 * h * h, w = 0.05 * Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.35 * h) / Math.sqrt(Math.max(1e-3, 1 - y * y)), b = a + (x * w) / 0.17; return [Math.sin(b) * (r + z * 0.014), 0.322 - 0.03 * h - l * h, 0.01 + Math.cos(b) * (r * 0.95 + z * 0.014)]; }, parSommet: (x, y) => [clairci(CH, 0.16), CH, rampe(0.24, 0.31, y)] });
  }
  t.piece(new THREE.CylinderGeometry(0.128, 0.098, 0.034, 26), '#f4ead2', { y: 0.33, z: 0.008 }).piece(new THREE.TorusGeometry(0.123, 0.0115, 7, 28), '#fbf5e4', { y: 0.348, z: 0.008, rx: PI / 2 })
    .piece(new THREE.CylinderGeometry(0.112, 0.112, 0.004, 24), EAU, { y: 0.3475, z: 0.008, trait: false }).ovale(0.02, '#ffffff', { x: -0.045, y: 0.3505, z: 0.045, sx: 1.6, sy: 0.12, sz: 0.7, ry: 0.6, trait: false }, 8);
  const places = yeuxSur(crane, 0.44, 0.06, 0.82), yeux = places.map((q) => { const g = G(q.p, tete); g.rotation.set(...q.r); return g; }), contents = places.map((q) => { const g = G(q.p, tete); g.rotation.set(...q.r); return g; });
  // un bras : l'avant-bras, la main palmée à trois doigts (il pend le long du corps ; l'épaule le lève)
  const unBras = () => {
    const a = atelier().piece(new THREE.LatheGeometry([[-0.2, 0.034], [-0.15, 0.03], [-0.08, 0.036], [0.0, 0.042], [0.028, 0.012]].map(([y, r]) => new THREE.Vector2(r, y)), 12), V, { parSommet: (x, y) => [VF, V, rampe(-0.2, -0.05, y)] });
    rond(THREE, a, V, (x, y, z) => [x * 0.044, -0.215 + y * 0.032, z * 0.022], {}, 12, 8);
    for (const k of [-1, 0, 1]) a.ovale(0.017, VC, { x: k * 0.026, y: -0.25 + Math.abs(k) * 0.009, sy: 1.25, sz: 0.7 }, 8);
    return a;
  };
  const os = [corps, tete, ...bras, ...yeux, ...contents];
  racine.updateMatrixWorld(true);
  const inverses = os.map((g) => g.matrixWorld.clone().invert()), place = (g) => g.matrixWorld.clone(), fin = (a) => a.fin(0, false).geometrie;
  const morceaux = [{ geo: fin(tronc), matrice: null, os: 0 }, { geo: fin(t), matrice: place(tete), os: 1 }];
  bras.forEach((g, i) => morceaux.push({ geo: fin(unBras()), matrice: place(g), os: 2 + i }));
  places.forEach((q, i) => {
    morceaux.push({ geo: fin(oeil(atelier(), i ? 1 : -1, { k: q.k })), matrice: place(yeux[i]), os: 4 + i });
    morceaux.push({ geo: fin(oeilContent(THREE, atelier())).scale(q.k * 0.95, q.k * 0.95, q.k * 0.95), matrice: place(contents[i]), os: 6 + i });
  });
  racine.add(ctx.maillageUni(morceaux, os, inverses, racine));
  return { racine, corps, tete, bras, yeux, contents };
}

/**
 * La rencontre du kappa. o : { points : [[x, z]] (où il peut sortir, de chaque côté du pont), y : l'eau, secteur(x, z) : d'où on peut le voir, taille }.
 * maj(dt, temps, c) à chaque image. c : { x, z, v (le joueur), libre (rien d'autre ne l'occupe : ni parole, ni carte), E, phase (du temps du monde), regard : [x, z] (vers où
 * regarde la caméra), tirage, hasard, rond(x, y, z, r, d), eclabousser(x, y, z, force), son(nom, x, z, force), compagnon(x, z, duree), sourire(duree) }.
 */
export function creerKappa(ctx, o) {
  const { THREE } = ctx, F = corpsKappa(ctx), K = o.taille ?? 1.9, objet = new THREE.Group(), FOND = -1.05 * K;
  F.racine.scale.setScalar(K);
  objet.add(F.racine);
  objet.visible = false;
  const S = { etape: 'rien', t: 0, x: 0, z: 0, lent: 0, entre: false, signes: 0, cap: 0, fois: 0, journal: [] };
  let sortie = 0, salut = 0, content = 0, cligne = 0, prochain = 1.4, tourne = 0;
  const aller = (e) => { S.etape = e; S.t = 0; S.journal.push(e); if (S.journal.length > 24) S.journal.shift(); };
  /** Le moment lui plaît-il ? Le crépuscule, dans les deux minutes qui suivent la pluie ; ou, en saison sèche (l'hiver), un crépuscule calme. */
  const favorable = (c) => c.phase === 'crepuscule' && c.E.pluie < 0.12 && (c.E.depuisPluie < 120 || (c.E.saison === 'hiver' && c.E.vent < 1.15 && c.E.nuages < 0.5));
  // (là où on le voit vraiment : dans l'image, pas derrière le tablier du pont ni sous la mini-carte ; c.voit, vie.js. Nulle part : pas maintenant)
  const choisir = (c) => { let m = null, n = 0; for (const p of o.points) { const k = c.voit(p[0], o.y + 0.7, p[1]); if (k > n) { n = k; m = p; } } return m; };
  const auPlusPres = (c) => { let m = null, n = Infinity; for (const p of o.points) { const d = Math.abs(Math.hypot(p[0] - c.x, p[1] - c.z) - 14); if (d < n) { n = d; m = p; } } return m; };
  const signe = (c, k) => {
    // (le prochain rond vient là où l'on regarde maintenant)
    if (!(c.voit(S.x, o.y + 0.7, S.z) > 0)) { const p = choisir(c); if (p) [S.x, S.z] = p; }
    c.rond(S.x, o.y + 0.03, S.z, 1.5 + 0.4 * k, 2.1); c.son('clapot', S.x, S.z, 0.5); };
  const plonger = (c) => { if (S.etape === 'plonge' || S.etape === 'rien') return; if (S.etape === 'indice') { c.rond(S.x, o.y + 0.03, S.z, 1.1, 1.6); aller('rien'); return; } aller('plonge'); };
  return {
    objet, S, favorable,
    get la() { return S.etape !== 'rien'; },
    /** On quitte le lieu, un essai recommence : plus rien. */
    taire() { aller('rien'); objet.visible = false; sortie = 0; S.entre = false; },
    maj(dt, temps, c) {
      const dedans = o.secteur(c.x, c.z);
      if (S.etape === 'rien') {
        // (on entre dans le secteur, ou le moment y devient bon pendant qu'on y est)
        if (!dedans) S.entre = false;
        else if (c.libre && (favorable(c) || c.tirage.T.force != null)) {
          // (dans l'image, rien de la rivière ? Au bout d'une seconde et demie, l'indice vient quand même, au plus près : le bruit, le compagnon qui se tourne vers l'eau ; à nous de regarder)
          const ou = S.entre ? null : choisir(c) || ((S.cache = (S.cache || 0) + dt) > 1.5 ? auPlusPres(c) : null);
          if (ou) {
            S.cache = 0;
            const r = c.tirage.tirer();
            if (r !== null) { S.entre = true; if (r) { [S.x, S.z] = ou; S.lent = 0; S.signes = 0; S.fois++; aller('indice'); } }
          }
        }
        if (sortie < 0.002) { objet.visible = false; return; }
      }
      if (S.etape !== 'rien') S.t += dt;
      const presse = c.v > 4.2 || !dedans;
      if (S.etape === 'indice') {
        // deux ronds, à une seconde l'un de l'autre, puis encore deux ; le compagnon tourne la tête
        const w = [0.25, 1.25, 4.6, 5.6, 9.2, 10.2, 13.8, 14.8];
        if (S.signes < w.length && S.t > w[S.signes]) { signe(c, S.signes); S.signes++; if (S.signes % 2) c.compagnon(S.x, S.z, 3.2); }
        S.lent = c.v < 1.3 ? S.lent + dt : 0;
        if (!c.libre || !dedans || S.t > 18) plonger(c);
        else if (S.t > 1.7 && S.lent > 1 && c.voit(S.x, o.y + 0.7, S.z) > 0) {
          S.cap = Math.atan2(c.x - S.x, c.z - S.z);
          objet.position.set(S.x, o.y, S.z);
          c.eclabousser(S.x, o.y, S.z, 0.35); c.rond(S.x, o.y + 0.03, S.z, 1.7, 1.8); c.son('clapot', S.x, S.z, 0.8);
          c.compagnon(S.x, S.z, 7); c.sourire(5);
          content = salut = 0; prochain = 1.1; tourne = 0;
          aller('sort');
        }
      } else if (S.etape !== 'plonge' && S.etape !== 'rien' && (presse || !c.libre)) plonger(c);
      if (S.etape === 'sort' && S.t > 1.1) aller('regarde');
      else if (S.etape === 'regarde' && S.t > 1.5) aller('salue');
      else if (S.etape === 'salue' && S.t > 1.9) aller('content');
      else if (S.etape === 'content' && S.t > 1.7) plonger(c);
      else if (S.etape === 'plonge' && S.t > 0.12 && !S.ride) { S.ride = true; c.rond(S.x, o.y + 0.03, S.z, 2.2, 2.6); c.eclabousser(S.x, o.y, S.z, 0.25); c.son('clapot', S.x, S.z, 0.6); }
      if (S.etape === 'plonge' && S.t > 0.75) aller('rien');
      if (S.etape !== 'plonge') S.ride = false;
      // ---- la pose
      const dehors = S.etape === 'sort' || S.etape === 'regarde' || S.etape === 'salue' || S.etape === 'content';
      sortie = dehors ? (S.etape === 'sort' ? lisse(0, 1.05, S.t) * (1 + 0.1 * Math.sin(PI * Math.min(1, S.t / 1.05)) * lisse(0.5, 1, S.t)) : amorti(sortie, 1, 8, dt)) : S.etape === 'plonge' ? Math.min(sortie, 1 - lisse(0.05, 0.6, S.t)) : 0;
      objet.visible = sortie > 0.002;
      if (!objet.visible) return;
      const vise = Math.atan2(c.x - S.x, c.z - S.z), e = Math.atan2(Math.sin(vise - S.cap), Math.cos(vise - S.cap));
      S.cap += e * Math.min(1, dt * 3);
      // (le salut : il s'incline, une main sur l'assiette pour ne pas renverser son eau, puis se redresse)
      salut = S.etape === 'salue' ? lisse(0, 0.55, S.t) * (1 - lisse(1.2, 1.8, S.t)) : amorti(salut, 0, 9, dt);
      content = amorti(content, S.etape === 'content' || (S.etape === 'salue' && S.t > 0.3) ? 1 : 0, 12, dt);
      tourne = amorti(tourne, S.etape === 'regarde' ? 0.3 * Math.sin(S.t * 4.2) : 0, 8, dt);
      F.racine.position.y = FOND * (1 - sortie) + 0.03 * Math.sin(temps * 2.1) * sortie;
      F.racine.rotation.set(0, S.cap, 0.025 * Math.sin(temps * 1.7));
      F.corps.rotation.x = 0.5 * salut;
      F.tete.rotation.set(-0.3 + 0.62 * salut, 0, tourne + 0.07 * Math.sin(temps * 1.3), 'YXZ');
      const coucou = S.etape === 'content' ? lisse(0, 0.25, S.t) * (1 - lisse(1.35, 1.7, S.t)) : 0;
      // (−1 : son bras droit, à l'image ; il salue de celui-là, l'autre tient l'assiette pendant le salut)
      F.bras[0].rotation.set(-0.35 - 0.3 * salut, 0, -0.5 - 2.15 * coucou + 0.35 * coucou * Math.sin(S.t * 15));
      F.bras[1].rotation.set(-0.35 - 0.2 * salut, 0, 0.5 + 2.35 * salut);
      prochain -= dt;
      if (prochain < 0) { cligne = 0.13; prochain = 1.6 + 1.8 * Math.random(); }
      cligne = Math.max(0, cligne - dt);
      const rit = content > 0.5;
      for (const g of F.yeux) { if (rit) g.scale.setScalar(1e-4); else g.scale.set(1, cligne > 0 ? 0.1 : 1, 1); }
      for (const g of F.contents) g.scale.setScalar(rit ? 1 : 1e-4);
    },
  };
}
