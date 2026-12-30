// ================================================================
//  La qualité de l'image (2026-12-22, la refonte graphique) : quatre réglages au menu — Léger, Économie, Équilibré, Élevé — et un réglage automatique, qui suit
//  l'appareil. Objectif : au moins 30 images par seconde sur un téléphone modeste. Avec le style doux (le style encre garde sa règle d'avant, balade.js).
//
//  Un seul escalier, de la plus belle image à la plus légère. On enlève d'abord ce qui se voit le moins : les particules et la finesse des arbres, puis les ombres lointaines et
//  l'herbe, puis le reflet de l'eau et le trait des personnages, et seulement après, la finesse de l'image. L'interface (des éléments HTML) reste nette.
//  Aucun palier n'ôte un personnage, un repère, un obstacle ou une action.
//
//  L'automatique (la V4.1, 2026-12-28 ; avant, la refonte puis la V2) juge par tranches de deux secondes ; il en faut deux mauvaises de suite pour changer un réglage,
//  un seul à la fois (sauf une vraie panne : tout de suite) ; une pause isolée ne change rien. Trois choses à régler :
//  - les effets et les formes (les paliers) : ils descendent, et ne remontent qu'au palier FIN, d'un coup et rarement (rien qui apparaisse et disparaisse sans cesse). Les formes lointaines partent avant la
//    finesse : avec les versions légères (niveaux.js), c'est ce qui se voit le moins ;
//  - la finesse de l'image, au dernier palier : de 100 à 50 %, par crans de 5 points. Si cinq crans ne rendent rien, elle revient, l'appareil est freiné par autre chose (un
//    Galaxy S20 FE, le 27/12 : moitié moins de points, pas une image de plus ; moitié moins de triangles, un tiers de plus). Elle remonte d'un cran après 16 s d'aisance,
//    annulé si la cadence retombe (et l'on n'y revient plus avant une minute, puis deux…) ;
//  - la cadence : un appareil qui, tout allégé, tourne entre 30 et 42 images par seconde saute sans cesse d'une image tous les deux temps d'écran à une tous les trois, et
//    cela se voit. Il passe à 30 toutes rondes ; après une minute d'aisance, on réessaie sans la bride.
//  Une fois au palier FIN, il faut que ce soit lent souvent (SOUVENT tranches en RECENT ms) pour enlever encore quelque chose ou passer à 30 : un seul passage chargé, traversé
//  en trois secondes, ne change plus rien (un Galaxy S21 à Beppu, le 30/12/2026 : l'entrée de la grande rue, une fois par tour, avait fini par flouter toute la visite).
//  Tant que les ouvriers travaillent encore (les dizaines de secondes qui suivent la première ouverture d'un lieu), le téléphone paraît plus lent qu'il n'est. Ce qu'on a
//  enlevé pendant ce temps au-delà de FIN est remis une fois, quand ils ont fini et que l'appareil a tenu 16 s à l'aise ; si cela ne tient pas, on l'enlève pour de bon
//  (un Galaxy S21 passait toute sa visite au dernier palier, à 60 images par seconde, pour dix secondes d'encombrement ; 2026-12-29).
//  La visite suivante repart de là où l'on s'est arrêté ; un peu plus haut si l'appareil avait de la marge, ou s'il a eu le temps de refroidir. S'il était tombé plus bas que
//  FIN, on essaie FIN d'abord : si cela ne tient pas, il reprend sa place et l'on n'essaie plus avant REFROIDI. De même au milieu d'une visite, après LONG ms à l'aise sans la
//  bride (le même S21, le même soir : resté dix minutes au plus bas, à 30 images par seconde, pour un mauvais moment de la visite d'avant).
//  journal : chaque changement et sa cause (pour les essais).
//
//  Économie (la batterie) : 30 images par seconde visées, pas plus — la moitié du travail d'un écran à 60 —, moins d'ombres lointaines, de particules et de
//  chants d'oiseaux, rien de chargé d'avance ; les personnages, les indices et les commandes n'y perdent rien. Léger : la même chose, au dernier palier, pour un
//  appareil encore en difficulté.
// ================================================================

/** pixels : la finesse (× la base de l'appareil) ; ombres : la portée du soleil (m) et sa carte (× la taille normale), une image sur deux ; herbe, particules : leur part ; detail : jusqu'à combien de mètres (du bord de leur morceau) les arbres sont fins, puis moyens (−3 : jamais) ; ecart : de combien de pixels une version légère peut s'écarter de la vraie forme, au loin (niveaux.js) ; aretes : jusqu'à combien de mètres les arêtes sont adoucies ; motifs : les barreaux des façades et les rangs de tuiles au loin, plus fins, plus contrastés et en relief de plus loin dans la belle image (styles.js, MOTIF_GLSL). */
export const PALIERS = [
  { pixels: 1, portee: 42, carte: 1, alterne: false, herbe: 1, particules: 1, detail: [11, 26], ecart: 1, aretes: 24, motifs: [4.5, 8, 2, 1], reflet: true, trait: true },
  { pixels: 1, portee: 42, carte: 1, alterne: false, herbe: 1, particules: 0.55, detail: [6, 20], ecart: 1, aretes: 20, motifs: [4.5, 8, 2, 1], reflet: true, trait: true },
  { pixels: 1, portee: 30, carte: 0.75, alterne: true, herbe: 0.6, particules: 0.55, detail: [3, 14], ecart: 1.5, aretes: 16, motifs: [5, 8.5, 2, 0.9], reflet: true, trait: true },
  { pixels: 1, portee: 26, carte: 0.5, alterne: true, herbe: 0.45, particules: 0.4, detail: [0.5, 9], ecart: 2, aretes: 10, motifs: [5.5, 9, 2, 0.8], reflet: false, trait: false },
  { pixels: 0.75, portee: 24, carte: 0.5, alterne: true, herbe: 0.35, particules: 0.4, detail: [-3, 6], ecart: 2, aretes: 0, motifs: [6, 10, 2, 0.7], reflet: false, trait: false },
  { pixels: 0.62, portee: 22, carte: 0.5, alterne: true, herbe: 0.25, particules: 0.3, detail: [-3, 2], ecart: 2, aretes: 0, motifs: [6, 10, 2, 0.7], reflet: false, trait: false },
  { pixels: 0.5, portee: 20, carte: 0.5, alterne: true, herbe: 0.2, particules: 0.25, detail: [-3, -3], ecart: 2.5, aretes: 0, motifs: [6, 10, 2, 0.7], reflet: false, trait: false },
];
/**
 * La finesse de l'image de l'automatique : jusqu'à 10 crans de 5 points, au dernier palier. Aux réglages du menu : celle du palier. FIN : les effets lointains
 * sont allégés, 30 images par seconde suffisent pour ne plus toucher à rien. */
const FIN = 3, CRANS = 10, CRAN = 0.05;
/** Les réglages du menu, en paliers. */
export const PROFILS = { eleve: 0, equilibre: 2, eco: 4, leger: 6 };
/** Ceux qui visent 30 images par seconde, pas plus. */
const POSES = ['eco', 'leger'];
/**
 * L'automatique : une tranche (ms) ; ce qu'on appelle souvent, au palier FIN : tant de tranches lentes en tant de ms ; sous combien d'images par seconde on passe à 30 régulières ; l'aisance avant de rendre un cran, avant d'essayer de remonter au palier FIN, avant de réessayer sans bride (ms) ;
 * combien de crans font un essai, et la part du temps d'une image qu'ils doivent rendre ; le temps de refroidir (ms).
 */
const TRANCHE = 2000, RECENT = 30000, SOUVENT = 4, LIBRE = 42, AISE = 16000, LONG = 30000, ENVOL = 60000, ESSAI = 5, UTILE = 0.06, REFROIDI = 3 * 3600e3;

export const TEXTES = {
  en: { titre: 'Graphics', auto: 'Auto', leger: 'Light', eco: 'Saver', equilibre: 'Balanced', eleve: 'High' },
  fr: { titre: 'Image', auto: 'Auto', leger: 'Léger', eco: 'Économie', equilibre: 'Équilibré', eleve: 'Élevé' },
  ja: { titre: 'がしつ', auto: 'じどう', leger: 'かるい', eco: 'せつやく', equilibre: 'ふつう', eleve: 'きれい' },
};

/**
 * memoire : { lire, ecrire } ; appliquer(palier, n) : balade.js pose le palier. Le choix est gardé d'une visite à l'autre (baladeQualite), et là où l'automatique s'est
 * arrêté (baladeAuto : { n, crans, pose, marge, quand, rate : le dernier essai de remonter qui n'a pas tenu }). tactile : un téléphone commence au palier 1 (moins de particules).
 * cadence : 30 ou 60, pour les essais, l'automatique toujours ou jamais bridé (?cadence=).
 */
export function creerQualite({ memoire, appliquer, tactile, force = null, cadence = null }) {
  const noms = ['auto', ...Object.keys(PROFILS)], lu = memoire.lire('baladeQualite'), HAUT = tactile ? 1 : 0, BAS = PALIERS.length - 1;
  let choix = noms.includes(force) ? force : noms.includes(lu) ? lu : 'auto', debut = 0, calme = 0;
  // n : le palier ; crans : ceux enlevés à la finesse ; pose : 30 images par seconde régulières ; marge : l'appareil a tenu 16 s à l'aise depuis le dernier réglage
  let n = 0, crans = 0, pose = false, marge = false;
  // la tranche en cours : ses écarts, sa durée ; suspect : la précédente était mauvaise ; aise : depuis combien de ms tout va bien
  let ecarts = [], duree = 0, suspect = false, aise = 0;
  // les tranches lentes d'il y a peu : leurs heures
  let lentes = [];
  const souvent = (t) => { lentes = [...lentes.filter((q) => t - q < RECENT), t]; return lentes.length >= SOUVENT; };
  // la finesse à l'épreuve : { moyenne, crans }, d'où elle est partie ; si elle ne rend rien, jusqu'à quand on n'y revient pas, et l'attente d'après
  let epreuve = null, vaine = 0, oubli = 90000;
  // ce qu'on a rendu, à l'épreuve jusqu'à cette heure ; l'essai sans bride, de même ; la prochaine fois qu'on peut rendre, l'attente si cela ne tient pas ; le dernier réglage
  let rendu = 0, envol = 0, reessai = 0, attente = 60000, dernier = -1e9;
  // tenue : la page tenue à 30 par l'économie d'énergie du téléphone ; doute : on l'a cru, un palier de moins le dira
  let tenue = false, doute = false;
  // travaux : les ouvriers travaillent encore ; prete : on est descendu pendant ce temps ; remontee : ce qu'on a remis, à l'épreuve, { n, crans : d'où l'on vient, jusqu }
  let travaux = false, prete = false, remontee = null;
  // rate : quand remonter n'a pas tenu (la date) ; reprise, hausse : pas avant cette heure, et l'attente d'après ; elan : combien de crans rendre d'un coup ; ote : ceux d'avant
  let rate = 0, reprise = 0, hausse = 180000, elan = 1, ote = 0;
  const journal = [], heure = () => performance.now();

  const vider = () => { ecarts = []; duree = 0; aise = 0; suspect = false; };
  const poser = (k, c = crans) => {
    n = k;
    crans = n < BAS ? 0 : c;
    vider();
    appliquer(choix === 'auto' ? { ...PALIERS[n], pixels: 1 - CRAN * crans } : PALIERS[n], n);
  };
  const brider = (oui) => { pose = cadence ? cadence === 30 : oui; envol = 0; lentes = []; vider(); };
  const garder = () => memoire.ecrire('baladeAuto', JSON.stringify({ n, crans, pose, marge, quand: Date.now(), rate }));
  /** Après un réglage : le garder pour la prochaine visite, et laisser à l'image le temps de se recaler. */
  const noter = (cause) => {
    dernier = heure();
    calme = dernier + 1200;
    marge = false;
    garder();
    journal.push({ t: Math.round(dernier), cause, palier: n, finesse: +(1 - CRAN * crans).toFixed(2), pose });
    if (journal.length > 60) journal.shift();
  };
  const partir = () => {
    let d = null;
    try { d = JSON.parse(memoire.lire('baladeAuto')); } catch { /* rien, ou autre chose */ }
    const suite = choix === 'auto' && Number.isInteger(d?.n) ? d : null, mieux = suite && (suite.marge || !(Date.now() - suite.quand < REFROIDI));
    debut = heure();
    epreuve = null;
    vaine = 0;
    oubli = 90000;
    rendu = 0;
    tenue = doute = prete = false;
    remontee = null;
    rate = suite?.rate || 0;
    reprise = 0;
    hausse = 180000;
    elan = 1;
    brider(!!suite?.pose);
    crans = 0;
    if (choix !== 'auto') poser(PROFILS[choix]);
    else if (!suite) poser(HAUT);
    else if (suite.n > FIN && !(Date.now() - rate < REFROIDI)) { poser(FIN, 0); remontee = { n: Math.min(BAS, suite.n), crans: Math.min(CRANS, suite.crans || 0), jusqu: debut + 20000 }; }
    else if (mieux && suite.crans > 0) poser(BAS, Math.max(0, Math.min(CRANS, suite.crans) - 2));
    else poser(Math.min(BAS, Math.max(HAUT, suite.n - (mieux ? 1 : 0))), Math.min(CRANS, suite.crans || 0));
  };
  /**
   * Un réglage de moins ; rend faux s'il ne reste rien d'utile. Un palier (deux sous 22 images par seconde ; sous 14, le dernier tout de suite, et les trois quarts de la
   * finesse) ; au dernier, la finesse.
   */
  const moins = (moyenne) => {
    const vite = moyenne > 45;
    elan = 1;
    if (n === FIN) { reprise = heure() + hausse; hausse *= 2; }
    if (moyenne > 70 && n < BAS) poser(BAS, 5);
    else if (n < BAS) poser(Math.min(n < FIN ? FIN : BAS, n + (vite ? 2 : 1)));
    else if (crans < CRANS && heure() > vaine) { epreuve ??= { moyenne, crans }; poser(BAS, Math.min(CRANS, crans + (vite ? 3 : 1))); }
    else return false;
    prete ||= travaux;
    return true;
  };
  /** La finesse enlevée a-t-elle servi ? Sinon, elle revient, et l'on n'y touche plus pendant un moment. Vrai : l'image vient de changer. */
  const eprouver = (moyenne) => {
    if (!epreuve || (crans - epreuve.crans < ESSAI && crans < CRANS)) return false;
    const e = epreuve;
    epreuve = null;
    if (moyenne < e.moyenne * (1 - UTILE)) return false;
    vaine = heure() + oubli;
    oubli *= 2;
    poser(BAS, Math.max(0, e.crans - 3)); // (un peu plus haut qu'avant l'essai : ces crans-là ne rendaient sans doute rien non plus)
    noter('la finesse ne freine pas : elle revient');
    return true;
  };
  /** Ce qu'on avait rendu coûte trop : on attend deux fois plus longtemps avant d'y revenir. */
  const renoncer = () => { rendu = 0; reessai = heure() + attente; attente *= 2; };
  /** Et si cela tient, un peu moins (pas d'un coup : à la limite, un cran tient une fois sur deux, et l'image changeait sans cesse). */
  const tient = () => { attente = Math.max(60000, attente / 2); };

  return {
    journal,
    get choix() { return choix; },
    get palier() { return n; },
    /** 30 images par seconde régulières, au menu ou par l'automatique. */
    get pose() { return POSES.includes(choix) || (choix === 'auto' && pose); },
    /** La finesse, de 0 à 1. */
    get finesse() { return choix === 'auto' ? 1 - CRAN * crans : PALIERS[n].pixels; },
    /** À 30 images par seconde (jamais moins, quel que soit l'écran : 36 à 75, 144 ou 180 Hz). ecart : depuis l'image d'avant (ms). Vrai : on attend la suivante. */
    attendre(ecart) { return ecart < 26 && this.pose; },
    get econome() { return POSES.includes(choix); },
    /** Les ouvriers du chantier travaillent (vrai), ou ont tous fini (faux). */
    occuper(oui) { travaux = oui; },
    /** Au chargement : pose le palier de départ. */
    commencer: partir,
    choisir(c) {
      if (!noms.includes(c)) return;
      choix = c;
      memoire.ecrire('baladeQualite', c);
      partir();
    },
    /** L'écran revient après une absence, un chargement, un quart de tour : on ne juge pas les premières secondes. */
    reprendre(attendre = 1500) { vider(); epreuve = null; calme = heure() + attendre; },
    /**
     * À chaque image du jeu, son écart avec la précédente (ms). Les effets : si la moitié des images dépasse 24 ms (moins de 42 par seconde), ou une sur dix 40 ms, un palier de
     * moins (le but est 33 ms : on descend avant de l'atteindre). Ensuite : si une image sur cinq dépasse 35 ms, ou si l'on passe sous 29 par seconde.
     * Un téléphone en économie d'énergie bride tout seul la page à 30 images par seconde, toutes les 33,3 ms, quoi qu'on dessine : on essaie un palier de
     * moins, une fois ; si rien ne change, on remonte, et la belle image reste.
     */
    mesurer(ecart) {
      const t = heure();
      if (choix !== 'auto' || document.hidden || t - debut < 4000 || t < calme || ecart > 500) return;
      ecarts.push(ecart);
      duree += ecart;
      if (duree < TRANCHE && !(n < BAS && duree > 1200 && ecarts.length > 12 && duree / ecarts.length > 45)) return; // (très lent : on n'attend pas la fin de la tranche)
      const tri = ecarts.sort((a, b) => a - b), part = (k) => tri[Math.min(tri.length - 1, Math.floor(tri.length * k))], passe = duree, moyenne = duree / tri.length;
      ecarts = [];
      duree = 0;
      this.juger({ t, passe, moyenne, vite: part(0.1), mediane: part(0.5), huit: part(0.8), lent: part(0.9) });
    },
    /** Une tranche de deux secondes. vite, mediane, huit, lent : l'image au 10e, 50e, 80e et 90e centile (ms). */
    juger({ t, passe, moyenne, vite, mediane, huit, lent }) {
      const fin = n >= FIN || pose, tenir = !pose && mediane > 32 && mediane < 34.8 && vite > 30 && lent < 37; // (tenir : tenue à 30 par le téléphone, croirait-on)
      const aisee = pose ? moyenne < 34.2 && lent < 37 : mediane < 18 && lent < 21; // (presque toutes les images à l'heure, celle de l'écran ou la nôtre)
      const bonne = fin ? huit <= (pose ? 37 : 35) && moyenne < (pose ? 34.8 : 34.2) : mediane < 24 && lent < 40;
      if (mediane < 30) tenue = false;
      if (remontee) {
        // (plus exigeant qu'au dernier palier : 42 images par seconde, comme pour les effets ; bridé, les 30 régulières)
        if (!(pose ? huit <= 37 && moyenne < 34.8 : mediane < 24 && lent < 40)) {
          const { n: k, crans: c } = remontee;
          remontee = null;
          // (les ouvriers travaillaient encore : ce n'était pas le moment, on réessaiera quand ils auront fini)
          if (travaux) prete = true; else { rate = Date.now(); reprise = t + hausse; hausse *= 2; }
          poser(k, c);
          noter('remonté : trop cher, il redescend');
        } else if (t > remontee.jusqu) { remontee = null; garder(); }
        return;
      }
      if (eprouver(moyenne)) return;
      if (envol) {
        // (sans la bride, le temps d'un essai)
        if (moyenne > 1000 / 50) { renoncer(); brider(true); noter('30 régulières : l’essai sans bride ne tient pas'); } else if (t > envol) { envol = 0; tient(); }
        return;
      }
      if (rendu && !aisee) { renoncer(); elan = 1; poser(n, ote); noter('un cran rendu, puis repris : trop cher'); return; }
      if (!bonne) return this.alleger({ t, moyenne, tenir, fin });
      doute = false;
      epreuve = null;
      if (rendu && t > rendu) { rendu = 0; tient(); }
      aise = aisee ? aise + passe : 0;
      if (aise >= AISE && !marge) { marge = true; garder(); }
      if (!travaux && marge && !pose && n > FIN && (prete || (!crans && aise >= LONG && t >= reprise))) {
        const cause = prete ? 'les travaux finis : ce qu’ils avaient coûté revient' : 'à l’aise depuis longtemps : il remonte';
        prete = false; remontee = { n, crans, jusqu: t + 9000 }; rendu = 0;
        poser(FIN, 0); noter(cause);
        return;
      }
      // (entre 30 et LIBRE, tout allégé : si c'est souvent, 30 toutes rondes)
      if (fin && !pose && !tenue && !tenir && moyenne > 1000 / LIBRE) {
        if (souvent(t) && cadence !== 60) { brider(true); noter('30 régulières : la cadence hésitait'); }
        return;
      }
      suspect = false;
      if (!fin || tenue || t - dernier < 5000 || t < reessai) return;
      // (un cran, puis deux, puis quatre d'un coup, tant que cela tient)
      if (crans && aise >= AISE) { ote = crans; poser(n, Math.max(0, crans - elan)); elan = Math.min(4, elan * 2); noter('un cran rendu : de la marge'); rendu = t + 6000; }
      else if (pose && !crans && !cadence && aise >= ENVOL) { brider(false); noter('essai sans bride : de la marge'); envol = t + 6000; }
    },
    /** Une mauvaise tranche : il en faut deux de suite, sauf sous 22 images par seconde ; dès le palier FIN, il faut que ce soit souvent, sauf sous 14 (une vraie panne). */
    alleger({ t, moyenne, tenir, fin }) {
      const grave = moyenne > 45;
      aise = 0;
      if (tenir && tenue) return;
      if (tenir && doute) { tenue = true; doute = false; poser(n - 1); noter('tenu à 30 par le téléphone : la belle image revient'); return; }
      if (fin) { if (!souvent(t) && moyenne < 70) return; } else if (!grave && !suspect) { suspect = true; return; }
      if (fin && !grave && t - dernier < 5000) return;
      doute = tenir && !fin;
      if (moins(moyenne)) noter(`trop lent : ${Math.round(moyenne)} ms par image`);
    },
  };
}
