// ================================================================
//  La qualité de l'image (2026-12-22, la refonte graphique) : trois réglages au menu — Économie, Équilibré, Élevé — et un réglage automatique, qui suit
//  l'appareil. Objectif : au moins 30 images par seconde sur un téléphone modeste. Avec le style doux (le style encre garde sa règle d'avant, balade.js).
//
//  Un seul escalier, de la plus belle image à la plus légère. On enlève d'abord ce qui se voit le moins : les particules et la finesse des arbres, puis les ombres lointaines et
//  l'herbe, puis le reflet de l'eau et le trait des personnages, et seulement après, la finesse de l'image. L'interface (des éléments HTML) reste nette.
//  Aucun palier n'ôte un personnage, un repère, un obstacle ou une action.
//
//  L'automatique ne fait que descendre pendant une visite (jamais de va-et-vient) ; à la visite suivante, il repart un palier plus haut que celui où il
//  s'était arrêté : un téléphone qui avait chaud retrouve sa belle image, un téléphone modeste se stabilise en quelques secondes.
// ================================================================

/** pixels : la finesse (× la base de l'appareil) ; ombres : la portée du soleil (m) et sa carte (× la taille normale), une image sur deux ; herbe, particules : leur part ; detail : jusqu'à combien de mètres (du bord de leur morceau) les arbres sont fins, puis moyens (−3 : jamais) ; aretes : jusqu'à combien de mètres les arêtes sont adoucies. */
export const PALIERS = [
  { pixels: 1, portee: 42, carte: 1, alterne: false, herbe: 1, particules: 1, detail: [11, 26], aretes: 24, reflet: true, trait: true },
  { pixels: 1, portee: 42, carte: 1, alterne: false, herbe: 1, particules: 0.55, detail: [6, 20], aretes: 20, reflet: true, trait: true },
  { pixels: 1, portee: 30, carte: 0.75, alterne: true, herbe: 0.6, particules: 0.55, detail: [3, 14], aretes: 16, reflet: true, trait: true },
  { pixels: 0.9, portee: 26, carte: 0.5, alterne: true, herbe: 0.45, particules: 0.4, detail: [0.5, 9], aretes: 10, reflet: false, trait: false },
  { pixels: 0.75, portee: 24, carte: 0.5, alterne: true, herbe: 0.35, particules: 0.4, detail: [-3, 6], aretes: 0, reflet: false, trait: false },
  { pixels: 0.62, portee: 22, carte: 0.5, alterne: true, herbe: 0.25, particules: 0.3, detail: [-3, 2], aretes: 0, reflet: false, trait: false },
  { pixels: 0.5, portee: 20, carte: 0.5, alterne: true, herbe: 0.2, particules: 0.25, detail: [-3, -3], aretes: 0, reflet: false, trait: false },
];
/** Les réglages du menu, en paliers. */
export const PROFILS = { eleve: 0, equilibre: 2, eco: 4 };

export const TEXTES = {
  en: { titre: 'Graphics', auto: 'Auto', eco: 'Light', equilibre: 'Balanced', eleve: 'High' },
  fr: { titre: 'Image', auto: 'Auto', eco: 'Économie', equilibre: 'Équilibré', eleve: 'Élevé' },
  ja: { titre: 'がしつ', auto: 'じどう', eco: 'かるい', equilibre: 'ふつう', eleve: 'きれい' },
};

/**
 * memoire : { lire, ecrire } ; appliquer(palier, n) : balade.js pose le palier. Le choix est gardé d'une visite à l'autre (baladeQualite), et le palier où
 * l'automatique s'est arrêté (baladePalier). tactile : un téléphone commence au palier 1 (moins de particules).
 */
export function creerQualite({ memoire, appliquer, tactile, force = null }) {
  const noms = ['auto', ...Object.keys(PROFILS)], lu = memoire.lire('baladeQualite');
  let choix = noms.includes(force) ? force : noms.includes(lu) ? lu : 'auto', n = 0, ecarts = [], debut = 0, calme = 0, bride = false, essai = false, duree = 0;
  const departAuto = () => { const v = Number(memoire.lire('baladePalier')); return Number.isInteger(v) && v > 0 ? Math.max(tactile ? 1 : 0, Math.min(PALIERS.length - 1, v) - 1) : tactile ? 1 : 0; };
  const poser = (k) => { n = k; ecarts = []; duree = 0; appliquer(PALIERS[n], n); };
  return {
    get choix() { return choix; },
    get palier() { return n; },
    /** Au chargement : pose le palier de départ. */
    commencer() { debut = performance.now(); poser(choix === 'auto' ? departAuto() : PROFILS[choix]); },
    choisir(c) {
      if (!noms.includes(c)) return;
      choix = c;
      memoire.ecrire('baladeQualite', c);
      debut = performance.now();
      poser(c === 'auto' ? departAuto() : PROFILS[c]);
    },
    /** L'écran revient après une absence, un chargement : on ne juge pas les premières secondes. */
    reprendre(attente = 1500) { ecarts = []; duree = 0; calme = performance.now() + attente; },
    /**
     * À chaque image du jeu, son écart avec la précédente (ms). Par paquets de deux secondes environ : si la moitié des images dépasse 24 ms (moins de 42 par
     * seconde), ou une sur dix 40 ms, un palier de moins. (Le but est 33 ms : on descend avant de l'atteindre.)
     * Un téléphone en économie d'énergie bride tout seul la page à 30 images par seconde, toutes les 33,3 ms, quoi qu'on dessine : on essaie un palier de
     * moins, une fois ; si rien ne change, on remonte, et la belle image reste.
     */
    mesurer(ecart) {
      const t = performance.now();
      if (choix !== 'auto' || document.hidden || t - debut < 4000 || t < calme || n >= PALIERS.length - 1 || ecart > 500) return;
      ecarts.push(ecart);
      duree += ecart;
      if (ecarts.length < 90 && (duree < 2500 || ecarts.length < 16)) return;
      duree = 0;
      const tri = ecarts.sort((a, b) => a - b), mediane = tri[tri.length >> 1], lent = tri[Math.floor(tri.length * 0.9)], regulier = mediane > 32 && mediane < 34.8 && tri[Math.floor(tri.length * 0.1)] > 30 && lent < 37;
      ecarts = [];
      if (mediane < 24 && lent < 40) { essai = false; return; }
      if (regulier && bride) return;
      if (regulier && essai) { bride = true; essai = false; poser(n - 1); memoire.ecrire('baladePalier', String(n)); return; }
      essai = regulier;
      poser(Math.min(PALIERS.length - 1, n + (mediane > 45 ? 2 : 1))); // (très lent : deux paliers d'un coup)
      memoire.ecrire('baladePalier', String(n));
      calme = t + 1200; // (le temps que l'image se recale)
    },
  };
}
