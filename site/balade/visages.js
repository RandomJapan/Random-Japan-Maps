// ================================================================
//  Les visages vivants des habitants (2027-01-02, le propriétaire : « Oui, fais-le pour les 3 habitants les plus proches »).
//  Chaque habitant a son visage dessiné dans son corps (formes.js : les yeux qui clignent, la bouche qui parle). Trois visages comme celui du voyageur
//  (expressions.js) se prêtent aux trois habitants les plus proches qu'on voit de face : ils prennent leur peau, leurs sourcils, leur sourire, puis
//  s'animent ; quand un autre est plus près, celui qu'on quitte reprend d'abord son visage de repos, et l'échange ne se voit pas.
//  Tous les autres restent comme avant : une foule (54 habitants à Iiyama) ne coûte jamais plus de trois visages.
// ================================================================
import { creerVisage } from './expressions.js';
import { CY } from './formes.js';

const { sin, min, max, abs, hypot, random, PI } = Math;
const borner = (x) => min(1, max(-1, x)), hasardDe = (l) => l[Math.floor(random() * l.length)];
/** Jusqu'où un visage s'anime (m, depuis la caméra) ; combien celui qui l'a déjà le garde ; le temps de reprendre son visage de repos avant de le rendre (s). */
const PORTEE = 16, GARDE = 0.8, REPOS = 0.45;

// ---------------------------------------------------------------- Ce qu'il dit
/** L'émotion d'une phrase : ses mots (les trois langues), dans cet ordre, puis sa ponctuation. */
const MOTS = [
  ['rire', /\bha ?ha\b|\bhi ?hi\b|\bhé ?hé\b|\bhe ?he\b|\bho ?ho\b|はは|ほほほ|ふふ|へへ|えへ/iu],
  ['triste', /\bhélas\b|malheureusement|\btristes?\b|sont partis|me manquent?\b|\bsadly\b|\balas\b|unfortunately|\bi miss\b|miss (him|her|them)\b|寂し|さみし|さびし|悲し|かなし|残念/iu],
  ['inquiet', /\battention\b|\bprudence\b|sois prudent|fais attention|dangereu|\bcareful\b|\bbeware\b|\bdangerous\b|watch your step|watch out|気をつけ|きをつけ|危な|あぶな|危険/iu],
  ['savoure', /délicieu|\bmiam\b|un régal|\bdelicious\b|\byum+y?\b|so tasty|おいし|美味し|うま[いー]/iu],
  ['emerveille', /\bwaouh\b|\bwow\b|\boh là là\b|\bincroyable\b|\bincredible\b|\bamazing\b|すごい|すごーい|わあ|わぁ/iu],
  ['tendre', /\bmerci\b|\bthank(s| you)\b|ありがと/iu],
];
const PONCTUATION = { '!': ['joie', 'joie', 'content'], '！': ['joie', 'joie', 'content'], '?': ['curieux'], '？': ['curieux'], '…': ['attentif', 'doux'] };
export function emotionDe(phrase, calme = 'normal') {
  for (const [nom, mots] of MOTS) if (mots.test(phrase)) return nom;
  const fin = phrase.replace(/[\s»”"')）」』]+$/u, '').slice(-1);
  return PONCTUATION[fin] ? hasardDe(PONCTUATION[fin]) : calme;
}
/** Une réplique, phrase par phrase : [{ fin : à quelle lettre elle s'arrête, nom : son émotion }]. */
export function emotionsDe(texte) {
  const calme = hasardDe(['normal', 'doux', 'serein']);
  let n = 0;
  return (String(texte).match(/[^.!?…。！？]*[.!?…。！？]+[\s»”"')）」』]*|[^.!?…。！？]+$/gu) || ['']).map((p) => ({ fin: (n += [...p].length), nom: emotionDe(p, calme) }));
}

// ---------------------------------------------------------------- L'humeur d'un habitant
/** Ce qui lui passe par la tête quand personne ne s'occupe de lui : [l'expression, combien de temps]. */
const REVERIES = {
  adulte: [['normal', 6], ['doux', 5], ['serein', 5], ['normal', 5], ['attentif', 2.6], ['curieux', 1.9], ['joie', 1.8]],
  enfant: [['normal', 4], ['joie', 2.4], ['curieux', 2], ['emerveille', 1.8], ['doux', 3], ['malin', 1.8], ['rire', 1.5]],
  ancien: [['normal', 7], ['serein', 6], ['doux', 6], ['tendre', 2.6], ['normal', 5], ['attentif', 2.5]],
};
/** Ce qu'il fait là (sa pose, personnages.js) : les expressions d'un tour à l'autre. */
const METIERS = {
  jouer: [['concentre', 5], ['serein', 4], ['paisible', 3]], balai: [['normal', 6], ['concentre', 4], ['doux', 4]], peche: [['concentre', 6], ['attentif', 4], ['fatigue', 2.5], ['curieux', 2]],
  peindre: [['concentre', 7], ['attentif', 3], ['doux', 3]], washi: [['concentre', 6], ['doux', 3]], tailler: [['concentre', 5], ['attentif', 3], ['doux', 2.5]], ramer: [['course', 5], ['joie', 3], ['normal', 4]],
  danse: [['joie', 5], ['content', 2.4], ['rire', 1.6]], kokiriko: [['joie', 5], ['content', 2.4], ['concentre', 2]], drapeau: [['attentif', 5], ['normal', 4]], seiza: [['serein', 6], ['doux', 5], ['paisible', 3.5], ['normal', 4]],
};
function creerHumeurHabitant(g) {
  const liste = METIERS[g.pose] || REVERIES[g.ancien ? 'ancien' : g.enfant ? 'enfant' : 'adulte'];
  let suite = Math.floor(random() * liste.length), reste = 1 + random() * 3, salut = 0.4, sursaut = 0, loin = true, dit = null, entend = false, disait = false, cause = false, sommeil = 6 + random() * 20, frisson = 3 + random() * 9, mouille = false, fuite = 0, t = random() * 9;
  return {
    /** Une page de la conversation : les émotions de ses phrases ; ecoute : c'est le compagnon qui la dit. */
    dire(texte, ecoute) { dit = ecoute ? null : emotionsDe(texte); entend = ecoute; },
    /** m : { dt, figure, air { pluie, neige, froid, nuit, vent }, ecrit (où en est la réplique : dialogue.js), loinDe et vitesse (le voyageur), haut (ses yeux, plus haut ou plus bas), photo } */
    maj({ dt, figure, air, ecrit, loinDe, vitesse, haut, photo }) {
      const E = g.etat, abrite = E.abrite, pluie = abrite ? 0 : air.pluie;
      t += dt; salut -= dt; sursaut -= dt;
      const pres = E.regard !== null && E.regard !== undefined;
      let nom = 'normal';
      if (E.parle) {
        nom = entend ? 'attentif' : dit?.length ? (dit.find((p) => ecrit < p.fin) || dit[dit.length - 1]).nom : 'normal'; disait = true;
      } else {
        // (la conversation finie, il s'incline : personnages.js, saluer)
        if (disait) { disait = entend = false; dit = null; figure.jouer(g.enfant ? 'joie' : 'tendre', 1.7); salut = 25; }
        if ((reste -= dt) <= 0) { suite = (suite + 1 + Math.floor(random() * (liste.length - 1))) % liste.length; reste = liste[suite][1] * (0.75 + random() * 0.5); }
        nom = liste[suite][0];
        // (deux habitants qui bavardent, chemins.js : chacun son tour ; celui qui écoute rit de ce qu'il vient d'entendre)
        if (E.avec) {
          if (cause && !E.cause) figure.jouer(hasardDe(['rire', 'joie', 'attentif']), 1.5);
          nom = E.cause ? (sin(t * 0.9) > 0 ? 'joie' : 'normal') : 'attentif';
        } else if (pres && !METIERS[g.pose]) nom = reste % 3 > 1.2 ? 'doux' : 'normal';
        cause = E.cause;
        // (il court s'abriter ; une fois au sec, il souffle un peu)
        if (E.fuit && air.pluie > 0.1) { nom = 'gene'; fuite += dt; } else if (fuite > 1.5) { fuite = 0; figure.jouer('essouffle', 2.2); } else fuite = 0;
        if (pluie > 0.25 && !E.fuit) nom = 'gene';
        // (le soir, celui qui ne bouge pas bâille)
        if (air.nuit > 0.5 && E.vitesse < 0.2 && !pres && !E.avec && !METIERS[g.pose] && (sommeil -= dt) < 5) { nom = sommeil > 2.6 ? 'baille' : 'fatigue'; if (sommeil <= 0) sommeil = 22 + random() * 25; }
        if (air.froid && !abrite && !figure.occupe && (frisson -= dt) <= 0) { frisson = 14 + random() * 18; figure.jouer('froid', 2.2); }
        // (on vient vers lui : il sourit ; on le frôle en courant : il sursaute)
        if (pres && vitesse > 4.4 && loinDe < 1.7 && sursaut <= 0) { sursaut = 14; figure.jouer('surprise', 1); } else if (pres && loin && salut <= 0 && pluie < 0.25) { loin = false; salut = 25; figure.jouer(g.enfant ? hasardDe(['joie', 'rire', 'emerveille']) : g.ancien ? 'tendre' : hasardDe(['joie', 'content', 'joie']), 1.9); }
        if (!pres) loin = true; else if (salut > 2) loin = false;
        if (photo !== null && !figure.occupe) nom = g.enfant ? 'rire' : 'joie';
      }
      // (les premières gouttes)
      if (pluie > 0.12 && !mouille) figure.jouer('surprise', 1.3);
      mouille = pluie > 0.12 || (mouille && pluie > 0.03);
      figure.fond(g.clos && nom === 'normal' ? 'clos' : nom);
      figure.plisser(abrite ? 0 : max(air.vent, pluie > 0.25 ? 0.3 * pluie : 0));
      // sa bouche : les syllabes, pendant que sa réplique s'écrit ; un bavardage, avec ses silences
      const parle = E.parle ? !entend && ecrit >= 0 && ecrit < Infinity : E.cause && sin(t * 1.3) > -0.75;
      figure.parler(parle ? max(0, 0.48 + 0.5 * sin(t * 19 + 2.2 * sin(t * 5.3)) + 0.16 * sin(t * 31)) : null);
      // ses yeux partent avant sa tête ; ils montent ou descendent jusqu'à ceux du voyageur
      const vise = photo !== null ? photo : E.regard ?? E.vers;
      figure.regarder(borner((vise - E.tourne) * 1.6 + (pres ? vise * 0.3 : 0)), pres ? haut : borner(-E.leve * 3));
      figure.maj(dt);
    },
  };
}

// ---------------------------------------------------------------- Qui les porte
/**
 * gens : les habitants qui peuvent porter un visage vivant (personnages.js, creerPersonnage : perso.visage) ; materiel : la leur (rien de plus à compiler) ; os : celui de leur tête.
 */
export function creerVisagesHabitants(THREE, { gens, materiel, os = 1, combien = 3 }) {
  const boule = new THREE.Sphere(new THREE.Vector3(), 0.4), AIR = { pluie: 0, neige: 0, froid: false, nuit: 0, vent: 0 }, M = { air: AIR };
  const masques = Array.from({ length: combien }, () => {
    const figure = creerVisage(THREE, { peau: '#f6c9a4', sourcils: '#3a2c26', materiel, os });
    figure.objet.userData.sansOmbre = true;
    figure.objet.frustumCulled = false; // (on ne le prête qu'à quelqu'un qu'on voit)
    return { figure, g: null, rend: -1 };
  });
  const repos = (g) => (g.clos ? 'clos' : 'normal');
  const rendre = (m) => { m.g.mettre(null); m.g.masque = null; m.g = null; m.rend = -1; m.figure.objet.removeFromParent(); };
  const prendre = (m, g) => {
    m.g = g; g.masque = m; m.rend = -1;
    g.humeur ||= creerHumeurHabitant(g);
    m.figure.habiller(g.habit, repos(g));
    g.mettre(m.figure.objet);
  };
  const montre = (g) => { for (let o = g.objet; o; o = o.parent) if (!o.visible) return false; return true; };
  const rangs = [];
  let page = null;
  return {
    gens, masques,
    /** Une page de dialogue commence : celui à qui on parle la dira (maj : à l'ouverture, il n'a pas encore son visage) ; ecoute : il l'écoute, c'est le compagnon qui parle. */
    dire(texte, ecoute = false) { page = { texte, ecoute }; },
    /** Combien de visages en même temps (les autres attendent). */
    set combien(n) { combien = min(masques.length, n); },
    /** Un habitant a-t-il son visage vivant ? (pour les essais) */
    portes: () => masques.filter((m) => m.g).map((m) => [m.g, m.figure.nom]),
    /**
     * À chaque image, une fois les habitants posés. o : { camera, champ (ce qu'elle voit), ecrit (où en est la réplique qui s'écrit : dialogue.js), joueur { x, y, z, vitesse }, air(o, x, z, y) : le temps qu'il fait là,
     * photo : l'appareil est ouvert }.
     */
    maj(dt, { camera, champ, ecrit = -1, joueur, air = null, photo = false }) {
      const c = camera.position;
      if (ecrit < 0) page = null;
      rangs.length = 0;
      for (const g of gens) {
        g.vu = false;
        if (!montre(g)) { if (g.masque) rendre(g.masque); continue; }
        // (sa tête : où elle est, et de quel côté elle regarde)
        const e = g.tete.matrixWorld.elements, k = hypot(e[4], e[5], e[6]) || 1, x = e[12] + e[4] * CY, y = e[13] + e[5] * CY, z = e[14] + e[6] * CY, dx = c.x - x, dy = c.y - y, dz = c.z - z, d = hypot(dx, dy, dz) || 1;
        g.d = d; g.x = x; g.y = y; g.z = z;
        if (d > PORTEE + (g.masque ? 2 : 0)) continue;
        boule.center.set(x, y, z); boule.radius = 0.4 * k;
        g.vu = champ.intersectsSphere(boule) && (e[8] * dx + e[9] * dy + e[10] * dz) / (k * d) > -0.3;
        if (g.vu) { g.rang = g.etat.parle ? 0 : g.masque ? d * GARDE : d; rangs.push(g); }
      }
      rangs.sort((a, b) => a.rang - b.rang);
      if (rangs.length > combien) rangs.length = combien;
      for (const m of masques) {
        if (!m.g) continue;
        if (rangs.includes(m.g)) { m.rend = -1; continue; }
        // (il laisse la place : tout de suite si on ne le voit plus, sinon il reprend d'abord son visage de repos)
        if (!m.g.vu || m.g.d > PORTEE + 2) { rendre(m); continue; }
        if (m.rend < 0) m.rend = REPOS;
        else if ((m.rend -= dt) <= 0) rendre(m);
      }
      for (const g of rangs) if (!g.masque) { const libre = masques.find((m) => !m.g); if (libre) prendre(libre, g); }
      for (const m of masques) {
        const { g, figure } = m;
        if (!g) continue;
        if (m.rend >= 0) { figure.jouer(null); figure.fond(repos(g)); figure.parler(null); figure.plisser(0); figure.regarder(0, 0); figure.maj(dt); continue; }
        // (le temps qu'il fait là où il est : deux fois par seconde)
        if (!(g.air && (g.relire -= dt) > 0)) { g.relire = 0.4 + 0.2 * random(); g.air ||= { ...AIR }; air?.(g.air, g.x, g.z, g.y - 1); }
        const dx = joueur.x - g.x, dz = joueur.z - g.z, d = hypot(dx, dz);
        M.dt = dt; M.figure = figure; M.air = g.air; M.ecrit = ecrit; M.loinDe = d; M.vitesse = joueur.vitesse; M.haut = borner(((joueur.y + 1.07 - g.y) / max(0.6, d)) * 1.5); M.photo = null;
        if (photo) { const e = g.tete.matrixWorld.elements, a = Math.atan2(c.x - g.x, c.z - g.z) - Math.atan2(e[8], e[10]), f = Math.atan2(sin(a), Math.cos(a)); if (abs(f) < PI * 0.4 && g.d < 9) M.photo = f + g.etat.tourne; }
        if (g.etat.parle && page && g.page !== page) { g.page = page; g.humeur.dire(page.texte, page.ecoute); }
        g.humeur.maj(M);
      }
    },
  };
}
