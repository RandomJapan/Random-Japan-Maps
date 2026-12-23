// ================================================================
//  L'état du monde (2026-12-23, « Un Japon vivant », la V2) : l'heure, la météo, le vent, l'eau au sol. Un seul état, que lisent le ciel, les ombres, les
//  lanternes, les sons, le sol, les habitants et les yōkai. Rien ici ne dessine ni ne touche à la page : on peut l'essayer seul, dans Node
//  (outils/balade/temps_vivant.mjs), et le rejouer à l'identique avec la même graine.
//
//  L'heure : un tour de cadran en 40 minutes de jeu actif (4 d'aube, 16 de jour, 4 de crépuscule, 16 de nuit). Elle n'avance que lorsqu'on se promène : ni
//  dans un dialogue, ni dans un menu, ni l'onglet caché. Jamais de rattrapage.
//  La météo : des épisodes de 3 à 7 minutes, tirés selon le lieu et la saison ; d'un épisode à l'autre, tout passe en 15 à 30 secondes. L'averse s'annonce :
//  les nuages, une rafale, puis la pluie. Le sol se mouille, les flaques se remplissent ; après, elles sèchent.
// ================================================================

/** Un tirage au hasard toujours le même (mulberry32) ; .etat : où il en est (pour le garder, ou le rejouer). */
export function tirage(graine) {
  let g = graine | 0;
  const h = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Object.defineProperty(h, 'etat', { get: () => g, set: (v) => { g = v | 0; } });
  return h;
}
export const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vers = (v, but, pas) => v + Math.sign(but - v) * Math.min(Math.abs(but - v), pas);

// ---------------------------------------------------------------- L'heure
/** Les quatre temps du jour : [de, à (en heures), combien de minutes de jeu]. */
export const PHASES = { aube: [5, 7, 4], jour: [7, 17, 16], crepuscule: [17, 19, 4], nuit: [19, 29, 16] };
export const phaseDe = (h) => (h >= 5 && h < 7 ? 'aube' : h >= 7 && h < 17 ? 'jour' : h >= 17 && h < 19 ? 'crepuscule' : 'nuit');
/** De combien d'heures le cadran avance en une seconde de jeu, à l'heure h. */
export const allureDe = (h) => { const [a, b, min] = PHASES[phaseDe(h)]; return (b - a) / (min * 60); };
/** Combien d'heures de h0 à h1, toujours vers l'avant. */
export const heuresJusqua = (h0, h1) => ((h1 - h0) % 24 + 24) % 24;

/**
 * La lumière de l'heure h : nuit (0 le jour, 1 la nuit : ce que le jeu appelle déjà la nuit), or (le couchant et le levant, 0 à 1), aube (sa part du matin),
 * bleu (l'heure bleue), soleil et lune (leur force, 0 à 1 ; jamais les deux à la fois), course (où en est le soleil : −1 au levant, 0 toute la journée à sa place d'origine, 1 au couchant),
 * lampes (0 : éteintes ; 1 : toutes allumées ; entre les deux, elles s'allument par groupes).
 */
export function lumiereDe(h) {
  const soir = h >= 12;
  const nuit = soir ? lisse(17.9, 19.3, h) : 1 - lisse(4.9, 6.2, h);
  const or = soir ? lisse(16.3, 17.7, h) * (1 - lisse(18.25, 18.95, h)) : lisse(5.05, 5.75, h) * (1 - lisse(6.3, 7.6, h));
  const bleu = soir ? lisse(18.3, 18.8, h) * (1 - lisse(19.1, 19.9, h)) : lisse(4.4, 5, h) * (1 - lisse(5.3, 5.9, h));
  const soleil = soir ? 1 - lisse(17.95, 18.6, h) : lisse(5.45, 6.1, h);
  const lune = soir ? lisse(18.7, 19.5, h) : 1 - lisse(4.7, 5.35, h);
  const course = soir ? lisse(15, 18.4, h) : -(1 - lisse(5.5, 8.6, h));
  const lampes = soir ? lisseDroit(17.55, 18.75, h) : 1 - lisseDroit(5.6, 6.6, h);
  return { nuit, or, aube: soir ? 0 : or, bleu, soleil, lune, course, lampes };
}
const lisseDroit = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

// ---------------------------------------------------------------- La météo
/** Ce que chaque temps demande : les nuages, la pluie, la neige, la brume (0 à 1), la force du vent (× celle du lieu). */
export const TEMPS = {
  clair: { nuages: 0, pluie: 0, neige: 0, brume: 0, vent: 1 },
  nuageux: { nuages: 0.6, pluie: 0, neige: 0, brume: 0.05, vent: 1.05 },
  averse: { nuages: 0.95, pluie: 1, neige: 0, brume: 0.35, vent: 1.2 },
  bruine: { nuages: 0.8, pluie: 0.45, neige: 0, brume: 0.45, vent: 0.9 },
  vent: { nuages: 0.2, pluie: 0, neige: 0, brume: 0, vent: 1.7 },
  brume: { nuages: 0.45, pluie: 0, neige: 0, brume: 1, vent: 0.6 },
  neige: { nuages: 0.75, pluie: 0, neige: 1, brume: 0.4, vent: 0.9 },
};
/** Un tirage par saison (sans réglage du lieu, lieu.vivant.meteo) : [temps, poids]. Jamais de neige hors de l'hiver. */
export const CLIMAT = {
  printemps: { clair: 5, nuageux: 2, averse: 2.5, vent: 1.5 },
  ete: { clair: 5, nuageux: 1.5, averse: 3, vent: 0.5 },
  automne: { clair: 5, nuageux: 2, bruine: 1.2, averse: 1.3, vent: 1.5, brume: 1 },
  hiver: { clair: 4, nuageux: 2.5, neige: 3, vent: 1 },
};
/** Ce qu'une saison refuse, même demandé (la neige en été, une averse par grand gel). */
export const permis = (temps, saison) => !!TEMPS[temps] && !(temps === 'neige' && saison !== 'hiver') && !((temps === 'averse' || temps === 'bruine') && saison === 'hiver');

const PASSAGE = 22;       // secondes, d'un temps à l'autre
const FRONT = 14;         // les nuages et la rafale, avant les premières gouttes
const SOUFFLE = 11;       // la durée d'une bourrasque

/**
 * Le monde qui avance. o : { graine, heure (9 : une matinée), jours, saison, climat (celui du lieu), gele (l'heure ne passe pas : un lieu qui n'a pas encore sa journée) }.
 * avancer(dt, actif) à chaque image (actif : on se promène) ; tout le reste se lit.
 */
export function creerTemps(o = {}) {
  const E = {
    heure: o.heure ?? 9, jours: o.jours ?? 0, saison: o.saison || 'ete', climat: o.climat || null, gele: !!o.gele,
    temps: 'clair', reste: 0, depuis: 0, precedent: 'clair', force: false,
    nuages: 0, pluie: 0, neige: 0, brume: 0, vent: 1, mouille: 0, flaques: 0,
    depuisPluie: Infinity, secondes: 0, bourrasque: { t0: -1e4, force: 0 }, prochaine: 40, prevue: 0, saut: null, version: 0,
  };
  let hasard = tirage(o.graine ?? 1785);
  /** L'épisode qui vient : tiré selon la saison, jamais deux pluies de suite. */
  const tirer = () => {
    const C = E.climat?.[E.saison] || CLIMAT[E.saison] || CLIMAT.ete, mouille = E.temps === 'averse' || E.temps === 'bruine' || E.temps === 'neige';
    const choix = Object.entries(C).filter(([t]) => permis(t, E.saison) && t !== E.temps && !(mouille && TEMPS[t].pluie));
    let q = hasard() * choix.reduce((s, [, p]) => s + p, 0);
    for (const [t, p] of choix) if ((q -= p) <= 0) return t;
    return 'clair';
  };
  const passer = (temps, duree) => {
    E.precedent = E.temps;
    E.temps = temps;
    E.depuis = 0;
    E.reste = duree;
    // (une averse arrive avec sa bourrasque, un peu avant les gouttes)
    if (TEMPS[temps].pluie > 0.8) E.prevue = Math.max(0.01, FRONT - 7);
    E.version++;
  };
  const souffler = (force = 1, dans = 0) => { E.bourrasque = { t0: E.secondes + dans, force }; E.version++; };
  passer('clair', 100 + 120 * hasard());

  return {
    E,
    get phase() { return phaseDe(E.heure); },
    get lumiere() { return lumiereDe(E.heure); },
    get graine() { return hasard.etat; },
    /** temps : l'horloge du jeu (celle du vent dans les arbres), pour que la bourrasque y passe au même moment. */
    avancer(dt, actif = true) {
      if (dt <= 0) return;
      E.secondes += dt;
      if (E.saut) {
        // (attendre le soir avec la grand-mère : le cadran tourne vite, sans que la météo saute)
        const S = E.saut;
        S.t = Math.min(1, S.t + dt / S.duree);
        E.heure = (S.de + S.heures * S.t * S.t * (3 - 2 * S.t)) % 24;
        if (S.t >= 1) { E.saut = null; S.fin?.(); }
      } else if (actif && !E.gele) {
        const avant = E.heure;
        E.heure = (E.heure + allureDe(E.heure) * dt) % 24;
        if (avant < 5 && E.heure >= 5) E.jours++;
      }
      if (actif) {
        E.depuis += dt;
        if (!E.force && (E.reste -= dt) <= 0) passer(tirer(), 180 + 240 * hasard());
        if (E.temps === 'vent' && (E.prochaine -= dt) <= 0) { souffler(0.6 + 0.5 * hasard()); E.prochaine = 14 + 16 * hasard(); }
        if (E.prevue > 0 && (E.prevue -= dt) <= 0) souffler(1);
      }
      const T = TEMPS[E.temps], pas = dt / PASSAGE, attend = T.pluie > 0 && E.depuis < FRONT;
      E.nuages = vers(E.nuages, T.nuages, pas * (T.nuages > E.nuages ? 1.4 : 0.9));
      E.pluie = vers(E.pluie, attend ? 0 : T.pluie, pas * 1.2);
      E.neige = vers(E.neige, T.neige, pas);
      E.brume = vers(E.brume, attend ? 0 : T.brume, pas);
      E.vent = vers(E.vent, T.vent, pas);
      // le sol : mouillé en vingt secondes de pluie, sec deux minutes après ; les flaques se remplissent plus lentement, et restent plus longtemps
      if (E.pluie > 0.05) { E.mouille = Math.min(1, E.mouille + (dt * E.pluie) / 18); E.flaques = Math.min(1, E.flaques + (dt * E.pluie) / 42); E.depuisPluie = 0; } else {
        const seche = 1 - 0.4 * lumiereDe(E.heure).nuit;
        E.mouille = Math.max(0, E.mouille - (dt * seche) / 110);
        E.flaques = Math.max(0, E.flaques - (dt * seche) / 170);
        E.depuisPluie += dt;
      }
    },
    /** La force de la bourrasque là où le vent en est à l'instant u (l'horloge E.secondes, décalée selon la place : styles.js, rafale). */
    bourrasque(u) { const b = E.bourrasque, t = u - b.t0; return t <= 0 || t >= SOUFFLE ? 0 : b.force * lisse(0, 2.2, t) * (1 - lisse(5.5, SOUFFLE, t)); },
    souffler,
    /** Fait tourner le cadran jusqu'à h, toujours vers l'avant, en « duree » secondes ; fin : ce qu'on fait arrivé. */
    allerA(h, duree = 2.5, fin = null) { const n = heuresJusqua(E.heure, h); if (n < 0.02 || n > 23.9) { fin?.(); return; } E.saut?.fin?.(); E.saut = { de: E.heure, heures: n, t: 0, duree, fin }; },
    /** Le temps qu'il fait, tout de suite ou en passant (net : sans attendre). Refusé s'il ne va pas avec la saison. */
    imposer(temps, { net = false, duree = 240, garder = true } = {}) {
      if (!permis(temps, E.saison)) return false;
      passer(temps, duree);
      E.force = garder;
      if (net) {
        const T = TEMPS[temps];
        Object.assign(E, { nuages: T.nuages, pluie: T.pluie, neige: T.neige, brume: T.brume, vent: T.vent, depuis: FRONT + 1, prevue: 0 });
        if (T.pluie) Object.assign(E, { mouille: 1, flaques: 1, depuisPluie: 0 });
      }
      return true;
    },
    /** Plus rien d'imposé : la météo reprend ses tirages. */
    liberer() { E.force = false; E.reste = Math.min(E.reste, 60); E.gele = !!o.gele; },
    semer(graine) { hasard = tirage(graine); },
    hasard: () => hasard(),
    /** De quoi reprendre au même point une autre fois (l'heure et le jour se gardent d'un lieu à l'autre ; pas la météo). */
    memoire: () => ({ h: Math.round(E.heure * 1000) / 1000, j: E.jours }),
  };
}
