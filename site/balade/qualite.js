// ================================================================
//  La qualité de l'image (2026-12-22, la refonte graphique) : trois réglages au menu — Économie, Équilibré, Élevé — et un réglage automatique, qui suit
//  l'appareil. Objectif : au moins 30 images par seconde sur un téléphone modeste. Avec le style doux (le style encre garde sa règle d'avant, balade.js).
//
//  Un seul escalier, de la plus belle image à la plus légère. On enlève d'abord ce qui se voit le moins : les particules et la finesse des arbres, puis les ombres lointaines et
//  l'herbe, puis le reflet de l'eau et le trait des personnages, et seulement après, la finesse de l'image. L'interface (des éléments HTML) reste nette.
//  Aucun palier n'ôte un personnage, un repère, un obstacle ou une action.
//
//  L'automatique : les effets ne font que descendre pendant une visite (rien qui apparaisse et disparaisse) ; à la visite suivante, il repart un palier plus
//  haut que celui où il s'était arrêté : un téléphone qui avait chaud retrouve sa belle image, un téléphone modeste se stabilise en quelques secondes.
//  La finesse de l'image, elle, suit l'appareil (2026-12-23, la V2, « résolution 3D adaptative ») : une fois les effets lointains allégés, 5 points de moins
//  quand trop d'images dépassent 35 ms pendant 3 s, cinq secondes de répit entre deux réglages, jusqu'à 75 % ; 5 points de plus après 8 s d'aisance,
//  annulés si la cadence retombe (et l'on n'y revient plus avant une minute, puis deux…). Sous 75 %, seulement si l'appareil est encore sous 30 images.
//
//  Économie (la batterie) : 30 images par seconde visées, pas plus — la moitié du travail d'un écran à 60 —, moins d'ombres lointaines, de particules et de
//  chants d'oiseaux, rien de chargé d'avance ; les personnages, les indices et les commandes n'y perdent rien.
// ================================================================

/** pixels : la finesse (× la base de l'appareil) ; ombres : la portée du soleil (m) et sa carte (× la taille normale), une image sur deux ; herbe, particules : leur part ; detail : jusqu'à combien de mètres (du bord de leur morceau) les arbres sont fins, puis moyens (−3 : jamais) ; ecart : de combien de pixels une version légère peut s'écarter de la vraie forme, au loin (niveaux.js) ; aretes : jusqu'à combien de mètres les arêtes sont adoucies ; motifs : les barreaux des façades et les rangs de tuiles au loin, plus fins, plus contrastés et en relief de plus loin dans la belle image (styles.js, MOTIF_GLSL). */
export const PALIERS = [
  { pixels: 1, portee: 42, carte: 1, alterne: false, herbe: 1, particules: 1, detail: [11, 26], ecart: 1, aretes: 24, motifs: [4.5, 8, 2, 1], reflet: true, trait: true },
  { pixels: 1, portee: 42, carte: 1, alterne: false, herbe: 1, particules: 0.55, detail: [6, 20], ecart: 1, aretes: 20, motifs: [4.5, 8, 2, 1], reflet: true, trait: true },
  { pixels: 1, portee: 30, carte: 0.75, alterne: true, herbe: 0.6, particules: 0.55, detail: [3, 14], ecart: 1.25, aretes: 16, motifs: [5, 8.5, 2, 0.9], reflet: true, trait: true },
  { pixels: 1, portee: 26, carte: 0.5, alterne: true, herbe: 0.45, particules: 0.4, detail: [0.5, 9], ecart: 1.5, aretes: 10, motifs: [5.5, 9, 2, 0.8], reflet: false, trait: false },
  { pixels: 0.75, portee: 24, carte: 0.5, alterne: true, herbe: 0.35, particules: 0.4, detail: [-3, 6], ecart: 1.5, aretes: 0, motifs: [6, 10, 2, 0.7], reflet: false, trait: false },
  { pixels: 0.62, portee: 22, carte: 0.5, alterne: true, herbe: 0.25, particules: 0.3, detail: [-3, 2], ecart: 1.75, aretes: 0, motifs: [6, 10, 2, 0.7], reflet: false, trait: false },
  { pixels: 0.5, portee: 20, carte: 0.5, alterne: true, herbe: 0.2, particules: 0.25, detail: [-3, -3], ecart: 2, aretes: 0, motifs: [6, 10, 2, 0.7], reflet: false, trait: false },
];
/** La finesse de l'image de l'automatique : jusqu'à 5 crans de 5 points, au palier FIN (les effets lointains déjà allégés, l'image encore entière) ; après, les paliers suivants. */
const FIN = 3, CRANS = 5, CRAN = 0.05;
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
  // crans : ceux enlevés à la finesse ; aise : depuis combien de ms tout va bien ; essaiFin : une finesse rendue, à l'épreuve jusqu'à cette heure ; attente : avant de réessayer
  let crans = 0, aise = 0, essaiFin = 0, reessai = 0, attente = 60000, dernier = -1e9;
  const poser = (k, c = 0) => { n = k; crans = c; ecarts = []; duree = 0; aise = 0; appliquer(crans ? { ...PALIERS[n], pixels: PALIERS[n].pixels * (1 - CRAN * crans) } : PALIERS[n], n); };
  /** Un cran de moins : les effets d'abord, puis la finesse, puis les paliers de secours. */
  // (vite : 0, 1 — sous 22 images par seconde, deux d'un coup —, 2 — sous 14 : tout de suite au palier de secours)
  const moins = (vite) => (n < FIN ? poser(Math.min(FIN, n + (vite ? 2 : 1))) : n === FIN && crans < CRANS && vite < 2 ? poser(FIN, Math.min(CRANS, crans + 1 + vite)) : n < PALIERS.length - 1 && poser(n + 1));
  /** Un cran de plus à la finesse (jamais aux effets) ; rend faux s'il n'y a rien à rendre. */
  const plus = () => (n > FIN + 1 ? poser(n - 1) : n === FIN + 1 ? poser(FIN, CRANS) : n === FIN && crans ? poser(FIN, crans - 1) : false) !== false;
  return {
    get choix() { return choix; },
    get palier() { return n; },
    /** La finesse, de 0 à 1. */
    get finesse() { return PALIERS[n].pixels * (1 - CRAN * crans); },
    /** Économie : 30 images par seconde (jamais moins, quel que soit l'écran : 36 à 75, 144 ou 180 Hz). ecart : depuis l'image d'avant (ms). Vrai : on attend la suivante. */
    attendre(ecart) { return choix === 'eco' && ecart < 26; },
    get econome() { return choix === 'eco'; },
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
     * À chaque image du jeu, son écart avec la précédente (ms). Les effets, par paquets de deux secondes environ : si la moitié des images dépasse 24 ms (moins
     * de 42 par seconde), ou une sur dix 40 ms, un palier de moins (le but est 33 ms : on descend avant de l'atteindre). La finesse, par paquets de trois
     * secondes : si une image sur cinq dépasse 35 ms.
     * Un téléphone en économie d'énergie bride tout seul la page à 30 images par seconde, toutes les 33,3 ms, quoi qu'on dessine : on essaie un palier de
     * moins, une fois ; si rien ne change, on remonte, et la belle image reste.
     */
    mesurer(ecart) {
      const t = performance.now();
      if (choix !== 'auto' || document.hidden || t - debut < 4000 || t < calme || ecart > 500) return;
      ecarts.push(ecart);
      duree += ecart;
      const fin = n >= FIN;
      if (fin ? duree < 3000 && !(duree > 1500 && ecarts.length > 20 && duree / ecarts.length > 45) : ecarts.length < 90 && (duree < 2500 || ecarts.length < 16)) return;
      const tri = ecarts.sort((a, b) => a - b), part = (k) => tri[Math.min(tri.length - 1, Math.floor(tri.length * k))], mediane = part(0.5), lent = part(0.9), regulier = mediane > 32 && mediane < 34.8 && part(0.1) > 30 && lent < 37, passe = duree, moyenne = duree / tri.length, aisee = mediane < 18 && lent < 21; // (aisée : presque toutes les images à l'heure de l'écran)
      ecarts = [];
      duree = 0;
      const garder = () => { memoire.ecrire('baladePalier', String(n)); dernier = t; calme = t + 1200; }; // (le temps que l'image se recale)
      if (fin && essaiFin && t <= essaiFin + 1500 && !aisee) { essaiFin = 0; reessai = t + attente; attente *= 2; moins(0); garder(); return; } // (la finesse rendue coûte trop : on annule)
      if (fin ? part(0.8) <= 35 && moyenne < 34.2 : mediane < 24 && lent < 40) {
        essai = false;
        if (mediane < 30) bride = false; // (plus rien ne la retient à 30)
        if (essaiFin && t > essaiFin) { essaiFin = 0; attente = 60000; } // (la finesse rendue tient)
        aise = aisee ? aise + passe : 0;
        if (fin && !bride && aise >= 8000 && t - dernier >= 5000 && t >= reessai && plus()) { essaiFin = t + 6000; garder(); }
        return;
      }
      aise = 0;
      if (mediane < 30) bride = false;
      if (regulier && bride) return;
      if (regulier && essai) { bride = true; essai = false; poser(n - 1); garder(); return; }
      if (fin && t - dernier < 5000 && mediane < 45) return;
      if (n >= PALIERS.length - 1) return;
      essai = regulier && !fin;
      moins(mediane > 70 ? 2 : mediane > 45 ? 1 : 0);
      garder();
    },
  };
}
