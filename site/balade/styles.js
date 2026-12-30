// ================================================================
//  Le style de la balade 3D. Le 2026-10-21 le propriétaire a choisi « le mélange » (les teintes et le trait
//  des modèles 3D de la carte), d'abord en gros pixels comme les anciens Pokémon de la DS. Le 2026-10-22, il
//  a trouvé les pixels trop gros et demandé un rendu plus lisse, inspiré des formes et des graphismes de
//  Pokémon X et Y (3DS), avec autant de détails que possible tant que ça reste fluide. D'où :
//  - l'image en pleine définition, lissée (anticrénelage 4×), sans trame ;
//  - un éclairage en aplats doux pour le décor, nets pour les personnages (comme un dessin animé), et des
//    ombres aux bords adoucis ;
//  - des matières peintes : herbe en brins et fleurs, sable, dalles, terre caillouteuse, roche en strates,
//    bois, tuiles, enduit, feuillage… (textures.js), plaquées dans le monde ;
//  - des bords nets et irréguliers entre l'herbe et les chemins : la carte du sol au demi-mètre (balade.js) ;
//  - un trait fin et sombre autour des objets et des personnages ;
//  - le lointain légèrement flou, comme dans ces jeux.
//  Le 2026-10-22 aussi : le vent (les feuillages et l'herbe bougent, des rafales passent ; la même rafale
//  règle le bruit du vent, bruitage.js) et les habits qui se mouillent dans l'eau.
//  Ce module donne la palette (noms de couleurs → teintes, et les couleurs de l'atelier des modèles 3D
//  repeintes), la matière de chaque couleur, les matières de three.js (objets, trait, sol) et la passe finale.
// ================================================================
import { GROUPES_GLSL, DECOR_MOUILLE_GLSL, HUMIDE_GLSL } from './vivant-glsl.js';
import { C } from '../modeles3d.js';
import { MATIERES, ECHELLES, texturesDetail } from './textures.js';
import { MATIERES_DOUX, FAMILLES_MOUSSE, FONDUES } from './matieres-doux.js';

const PALETTE = {
  vermillon: '#dd5638', vermillonFonce: '#b8422b', blanc: '#fbf6ea', bois: '#c49564', bois2: '#bb8b5a', bois3: '#cb9f6f', boisFonce: '#946541',
  toit: '#857063', toitClair: '#97826f', toitBord: '#5a4a40', pierre: '#bdb6a5', pierreFonce: '#a1998a', bronze: '#6f9580',
  sable: '#f3e2b4', sableMouille: '#dcc995', herbe: '#86c75e', herbeFonce: '#62a84c', pin: '#4f8a4a', tronc: '#9a6d47',
  feuillage: '#77ad52', montagne: '#7fae66', montagneLoin: '#a9c4c8', roche: '#a8977d',
  eauClaire: '#a6e6dc', eauProfonde: '#4fb0bf', ecume: '#ffffff', cielHaut: '#7cc0f0', horizon: '#e0f0f2', nuage: '#ffffff',
  daim: '#c48a52', daimClair: '#fff1d8', noir: '#3a3236', or: '#e8b941', fenetre: '#5a4636', papier: '#fff8e8',
  algue: '#8c8a52', chemin: '#d9cfb8', cheminFonce: '#c2b79c',
  // Aogashima : la jungle du cratère, la roche volcanique, la terre des fumerolles, le béton de l'île
  jungle: '#5a9d4c', jungleFonce: '#43823f', fougere: '#7dbb5a', paroi: '#8a7d70', rocheSombre: '#5f5651',
  terreRouge: '#b8775a', terreClaire: '#ddd5c6', route: '#c2bcb0', beton: '#dcd7cb', tole: '#5d8a86',
  // Gokayama (2026-10-23) : le chaume des grands toits, le bois noirci par la fumée du foyer, le papier des shōji, les
  // rizières, les cèdres, la rivière turquoise en contrebas
  chaume: '#b39a6d', chaumeFonce: '#8d7653', chaumeClair: '#c8b283', boisNoir: '#5b4537', boisGris: '#9a8f82', shoji: '#f3ecda', shojiCadre: '#5a4436',
  riz: '#78b84a', rizClair: '#9ccd5e', boue: '#7a6a52', eauRiziere: '#9cc6bc', cedre: '#3d6f45', cedreFonce: '#2f5a3a',
  peau: '#ffdcbc', joue: '#ff9e98', cheveux: '#553a2a', cheveuxFille: '#74452c', casquette: '#2f9aa0', visiere: '#24797e',
  haut: '#e8583e', hautFille: '#f59aa6', short: '#3d5a8f', chaussures: '#ffffff', semelle: '#5a4c56', sac: '#f2bd45', sangle: '#99673f',
  ruban: '#e0453a', chapeau: '#fff0cf', oeil: '#2a2230', reflet: '#ffffff',
  // les deux voyageurs, refaits le 2026-10-23 : le visage, les habits du garçon et de la fille
  iris: '#5a3a2a', irisClair: '#a8703e', irisFille: '#6b3a26', irisFilleClair: '#c08040', pupille: '#1e1418', cils: '#2a2230',
  sourcils: '#4a3020', bouche: '#a8443c', nez: '#f4c3a2',
  tshirt: '#fbf6ea', veste: '#e8583e', vesteFonce: '#c2432d', shortFonce: '#2f4a7a', ceinture: '#6a4a32', boucle: '#e8b941',
  chaussette: '#ffffff', chaussetteBord: '#e9e2d4', basket: '#d8452e', casquetteFace: '#ffffff', tapis: '#3f8a7a', sacFonce: '#d99a2a',
  chemisier: '#f59aa6', col: '#ffffff', colRayure: '#2f4a7a', noeud: '#e0453a', jupe: '#3d5a8f', jupeFonce: '#33507f',
  chaussuresFille: '#b8433a', semelleFille: '#5a3a30', sacFille: '#f6a5a0', sacFilleFonce: '#e07f7c',
  chapeauFonce: '#ead8a8', fleur: '#ffffff', fleurCoeur: '#f2c443',
  // les compagnons : Kon le renard, Pon le tanuki, Chapu la loutre
  renard: '#ffffff', renardRouge: '#e8452e', renardOmbre: '#ecdcc8', grelot: '#e8b941', oeilBete: '#221a20',
  tanuki: '#8f6f50', tanukiClair: '#a8886a', tanukiFonce: '#4a3a30', tanukiCreme: '#efe3cc', tanukiVentre: '#e6d2ae', feuilleTanuki: '#5aa64a',
  loutre: '#7a5236', loutreFonce: '#553722', loutreCreme: '#ead9bb', foulard: '#2f6fb0', foulardPois: '#f4f0e6', moustache: '#f4efe6',
  // les compagnons secrets (2026-10-23) : Gao le shisa, Fuwa le bébé dragon, Saya l'esprit d'un arbre
  shisa: '#d9853a', shisaFonce: '#a8502a', shisaCreme: '#f2dcae',
  dragon: '#f2f5fb', dragonCreme: '#f3e6c0', dragonCrin: '#5ec4cf', dragonCorne: '#f0d38a',
  kodamaBois: '#d8b07a', kodamaFonce: '#a87a4a', kodamaMousse: '#5f9e48', kodamaFeuille: '#7ac25a', kodamaOeil: '#f2ffb0',
  // Himeji (2026-10-25) : le plâtre blanc du « Héron blanc », ses tuiles gris-bleu et leurs joints blancs, le gravier
  // clair des cours, les fenêtres de la ville
  platre: '#f5f2ea', tuileShiro: '#7b8188', tuileShiroClaire: '#8b9097', mortier: '#ece8df', gravier: '#e2dccd', gravierFonce: '#cbc3b0',
  vitreVille: '#b9c7cf',
  // Takachiho (2026-10-25) : le basalte en colonnes des gorges, sa mousse, le bas mouillé ; l'eau émeraude ; le bois brut du
  // sanctuaire
  basalte: '#7c7268', basalteFonce: '#5f5850', basalteClair: '#958a7d', basalteMouille: '#4b4a41', mousseRoche: '#6c8b47', mousseRocheFonce: '#557540',
  emeraude: '#6fd4b4', emeraudeFonce: '#167a6c', boisBrut: '#c9a77c', boisBrutFonce: '#a8875e',
  // (2026-10-25, la liste du propriétaire) le bronze patiné de la statue de Tajikarao ; l'écorce de cyprès des toits du sanctuaire
  bronzeStatue: '#6e5e42', bronzeOmbre: '#5a4c36', patine: '#6a9a84', ecorce: '#8a7058', ecorceFonce: '#7a6250',
  // le champ de thé (le dessus des rangs, plus clair : les jeunes pousses)
  the: '#3f7d3a', theClair: '#5f9a4a', theFonce: '#356a32',
  // le Pavillon d'or (2026-10-26) : la feuille d'or sur la laque (le dessous des avant-toits, plus sombre), le bois brut
  // assombri du rez-de-chaussée, la laque noire des bords du dernier étage, le toit de bardeaux de cyprès (kokera), la mousse
  // des jardins, le sable damé des allées
  orKinkaku: '#d9a52e', orKinkakuClair: '#e7b940', orKinkakuOmbre: '#a7772a', boisKinkaku: '#5f4733', boisKinkakuClair: '#79593f',
  laqueNoire: '#2f2a27', kokera: '#4b4139', kokeraClair: '#574c43', kokeraBord: '#3b332d',
  mousseJardin: '#6f8f3b', mousseJardinFonce: '#5b7a31', mousseJardinClair: '#87a248', sableJardin: '#d9cca9', sableJardinFonce: '#cbbc96',
  // Beppu (2026-10-27) : le grand démon rouge du chaudron et sa peau de tigre ; la fonte du chaudron ; les pierres blanchies par
  // les dépôts des sources ; le bois sombre et le crépi des vieilles maisons de Kannawa
  oniRouge: '#d9482f', oniFonce: '#a83420', tigre: '#e8a42a', fonte: '#3e3a38', fonteClair: '#57514c', depot: '#d9d1bd', crepi: '#e9e0cc',
  // (la revue du 2026-10-27 : les planches grises des caillebotis, usées par la vapeur ; le crépi gris, les planches des
  // palissades de la ville)
  caillebotis: '#8f7860', caillebotisClair: '#9d876b', caillebotisFonce: '#7c6750', crepiGris: '#d2cabb', planche: '#6e5a48', plancheFonce: '#5a4a3c',
  // Iiyama (2026-11-20), la fête de la neige : la neige fraîche, celle qu'on a tassée en marchant, celle qui reste à l'ombre (bleutée),
  // celle des sculptures et des kamakura (taillée, un peu plus grise), celle du bord des routes ; la glace
  neige: '#f2f5fb', neigeTassee: '#e1e7f0', neigeOmbre: '#ccd8ec', neigeTaillee: '#e8edf6', neigeSale: '#cdd1d6', glace: '#b9d4e6',
};
const PARCHEMIN = { cielHaut: '#ead9b4', horizon: '#f0ead2', nuage: '#fbf4e2' };

/** Les couleurs de l'atelier des modèles 3D (lanternes, pins, toits…) repeintes dans la palette P. */
function repeindre(P) {
  return {
    [C.pierre2]: P.pierre, [C.pierre3]: P.pierreFonce, [C.ardoise]: P.pierreFonce, [C.brun]: P.tronc, [C.pinVert]: P.pin,
    [C.tuile]: P.toit, [C.tuileClaire]: P.toitClair, [C.faitage]: P.toitBord, [C.roche]: P.roche, [C.noir]: P.noir,
    [C.feuillage]: P.feuillage, [C.mousse]: P.herbe, [C.mousseFonce]: P.herbeFonce, '#4a3c2c': P.fenetre, [C.or]: P.or,
    [C.paille]: '#e6c87a', [C.pailleFonce]: '#c9a65a', [C.papier]: P.papier, [C.rouge]: P.vermillon, [C.laque]: P.vermillon,
  };
}

/** La matière peinte (textures.js) de chaque couleur des objets du décor : le bois, les tuiles, la pierre… */
function matieres(P, doux = false) {
  const M = MATIERES, t = { rangs: [M.tuiles, M.chaume] };
  const mettre = (m, ...noms) => { for (const n of noms) t[n.startsWith('#') ? n : P[n]] = m; };
  mettre(M.bois, 'bois', 'bois2', 'bois3', 'boisFonce', 'tronc');
  mettre(M.tuiles, 'toit', 'toitClair', 'toitBord', '#6a5e58');
  mettre(M.pierre, 'pierre', 'pierreFonce', 'roche', 'rocheSombre', 'paroi', 'bronze');
  mettre(M.enduit, 'blanc', 'beton', 'papier', 'terreClaire');
  mettre(M.feuillage, 'pin', 'feuillage', 'jungle', 'jungleFonce', 'fougere', 'herbe', 'herbeFonce', 'montagne');
  mettre(M.laque, 'vermillon', 'vermillonFonce');
  mettre(M.tole, 'tole');
  mettre(M.chaume, 'chaume', 'chaumeFonce', 'chaumeClair');
  mettre(M.bois, 'boisNoir', 'boisGris', 'shojiCadre');
  mettre(M.feuillage, 'cedre', 'cedreFonce');
  mettre(M.enduit, 'platre', 'mortier');
  mettre(M.tuiles, 'tuileShiro', 'tuileShiroClaire');
  mettre(M.pierre, '#b2ab9b', '#c5beae');
  mettre(M.pierre, 'basalte', 'basalteFonce', 'basalteClair', 'basalteMouille');
  mettre(M.feuillage, 'mousseRoche', 'mousseRocheFonce');
  mettre(M.bois, 'boisBrut', 'boisBrutFonce');
  // (le bronze : la laque, son reflet net ; l'écorce de cyprès des toits : la paille du chaume, ses fibres)
  mettre(M.laque, 'bronzeStatue', 'bronzeOmbre', 'patine');
  mettre(M.chaume, 'ecorce', 'ecorceFonce');
  mettre(M.feuillage, 'the', 'theClair', 'theFonce');
  // (le Pavillon d'or : la feuille d'or, qui brille comme un métal, REFLETS_DECOR ; les bardeaux de cyprès, des fibres en rangs
  // comme le chaume ; la laque noire)
  mettre(M.or, 'orKinkaku', 'orKinkakuClair', 'orKinkakuOmbre');
  mettre(M.bois, 'boisKinkaku', 'boisKinkakuClair');
  mettre(M.laque, 'laqueNoire');
  mettre(M.chaume, 'kokera', 'kokeraClair', 'kokeraBord');
  // (Motonosumi : les tuiles rouges de Sekishū, celles de la côte de la mer du Japon, sur les toits des boutiques)
  mettre(M.tuiles, '#a24c34', '#b35a40', '#7e3a28');
  // (Beppu : le démon peint, qui brille comme une laque ; la fonte, la pierre ; le crépi)
  mettre(M.laque, 'oniRouge', 'oniFonce', 'tigre');
  mettre(M.pierre, 'fonte', 'fonteClair', 'depot');
  mettre(M.enduit, 'crepi', 'crepiGris');
  mettre(M.bois, '#d0914a', '#b57440', '#94663f', '#6a4633', '#75492b', '#7d5038'); // (V4, les devantures : assemblages.js)
  mettre(M.bois, 'caillebotis', 'caillebotisClair', 'caillebotisFonce', 'planche', 'plancheFonce');
  // (Tottori : les sculptures de sable du musée, le grain du sable)
  mettre(M.sable, '#dcc595', '#ceb583', '#efe0bd', '#b39868', '#86704a');
  // (Iiyama : la neige des congères, des sculptures, des kamakura, des toits)
  mettre(M.neige, 'neige', 'neigeTassee', 'neigeOmbre', 'neigeTaillee', 'neigeSale');
  // (le style doux, V4 : les couleurs propres à chaque lieu, matieres-doux.js. naturel : les roches, les écorces et les mousses, dont l'atelier fond les teintes d'un
  // triangle à l'autre — modeles3d.js, fondre — ; à chaque mousse, sa famille)
  if (doux) {
    for (const [nom, couleurs] of Object.entries(MATIERES_DOUX)) mettre(nom === 'rocher' ? M.pierre : M[nom], ...couleurs);
    mettre(M.ecorce, 'tronc');
    t.naturel = new Map([...MATIERES_DOUX.ecorce, ...MATIERES_DOUX.rocher, ...FONDUES, P.tronc, P.basalte, P.basalteFonce, P.basalteClair, P.basalteMouille].map((c) => [c, 0]));
    FAMILLES_MOUSSE.forEach((f, i) => f.forEach((c) => t.naturel.set(c, i + 1)));
    t.mousse = M.mousse;
    t.ecorces = M.ecorce; // (une planche, une caisse d'une couleur de tronc : du bois, pas de l'écorce ; modeles3d.js, planche)
    t.fil = M.bois; // (ses fibres suivent la longueur de chaque pièce : modeles3d.js, axeDuFil)
  }
  return t;
}

/**
 * Le style « doux » (2026-12-01 ; le propriétaire : « j'aimerais que les graphismes se rapprochent le plus possible du jeu Pokémon Let's Go
 * Pikachu », sept captures à l'appui, « tout en gardant de bons FPS »). Ce qu'on prend à ces images, c'est une recette de rendu, jamais leurs
 * personnages, leurs bâtiments ni leurs logos (pas de marque Pokémon dans la balade) :
 * - plus de trait d'encre (trait: null : ni coque ni matière de trait ; un tiers de triangles et d'appels de dessin en moins) ;
 * - des formes peintes sans facettes (modeles3d.js, ateliers(…, { doux }) : la teinte de chaque sommet, plus celle de chaque triangle) ;
 * - une lumière plus franche : un soleil plus chaud et plus fort, un ciel plus bleu qui éclaire moins (les ombres tirent vers le bleu-vert,
 *   comme sur les captures : l'herbe au soleil #92c156, à l'ombre #447056), un passage plus long de la lumière à l'ombre (rampe) ;
 * - l'ombre au creux des choses (rendu.creux : là où deux surfaces se rejoignent, au pied des murs, sous les avant-toits, entre les
 *   touffes des arbres ; c'est elle qui détache les formes, à la place du trait) ;
 * - un halo doux sur ce qui est clair au soleil (rendu.halo), des couleurs un peu plus vives.
 */
const DOUX = {
  lumiere: { ciel: '#c2dcff', sol: '#dfd3a4', ambiance: 1.5, soleil: '#fff0cf', force: 2.5 },
  trait: null,
  // l'herbe du sol et ses touffes : leur vert, quel qu'il soit dans le lieu, tiré vers le vert clair et jaune des captures (au soleil #94c343
  // à #a6c64d ; celle du style « encre » : #61a838). Ce par quoi on multiplie sa couleur : rouge, vert, bleu
  // (la V4, 2026-12-25 : elle virait au vert fluo ; un premier essai, plus pâle, la délavait à midi, #b8d874. Un vert plus posé : #a5cb5d au soleil de 10 h à Gokayama ; la planche de la V4 : #97bc3b.
  // Le bleu, le dernier nombre, règle aussi le grésillement, gresille.py : à 1,05, l'ombre des arbres tranche plus sur l'herbe et grésille 8 % de plus que dans la V3.1 ; à 1,35, 8 % de moins)
  herbe: [1.9, 1.04, 1.35],
  // (ses touffes en 3D : d'un vert plus frais et un peu plus sombre que ce sol clair, où elles se détachent)
  touffes: [1.36, 1.13, 1.0],
  // (et le liseré des pelouses : la part des cases du bord de l'herbe, au demi-mètre, qui portent une touffe ; ailleurs, une sur cinq)
  lisere: 0.6,
  // la verdure à l'ombre : ce que la lumière du ciel (celle qui reste à l'ombre) donne à l'herbe et aux feuillages — moins de rouge, un peu
  // plus de bleu. Au soleil l'herbe reste jaune-vert ; à l'ombre elle passe à un vert plus froid, comme sur les captures (#94c343 → #4f9f34),
  // au lieu d'un vert olive
  verdure: [0.6, 1.0, 1.15],
  // le bitume tire vers le gris violet, la terre battue vers le beige rosé
  solTeinte: { route: [0.95, 0.92, 1.01], terre: [1.12, 0.94, 0.9], neige: [1.12, 1.11, 1.12] },
  // le ciel d'un lieu qui n'a pas le sien : bien bleu, clair à l'horizon
  ciel: { haut: '#3a97f0', horizon: '#d8effc' },
  // l'ombre du soleil, bleu-violet (OMBRE_BLEUE) : franche au sol, plus légère sur les murs, les toits et les choses (les pièces, sans soleil, restent chaudes)
  // (la V4 : moins bleue ; sur le sable et les dalles, un bleu vif se lisait comme une tache d'encre)
  ombre: { sol: [0.84, 0.82, 1.16], decor: [0.88, 0.89, 1.1] },
  // la rampe d'éclairage (rampe : l'ombre, la lumière, où le passage commence et finit, de 0 dos au soleil à 1 face à lui)
  rampe: { decor: [0.5, 1, 0.3, 0.72], perso: [0.62, 1, 0.36, 0.6] },
  // creux : l'ombre au creux des choses (passeFinale) ; halo : ce qui est clair au soleil déborde un peu (le seuil et la force, jour puis nuit)
  rendu: {
    flou: { debut: 90, fin: 260, force: 0.85 }, saturation: 1.24, vignette: 0.08,
    // un contour fin autour des personnages et des animaux (la teinte dont il assombrit, sa force ; plus rien au-delà de fin mètres)
    contour: { teinte: [0.3, 0.2, 0.34], force: 0.85, debut: 14, fin: 34 },
    creux: { rayon: 0.85, force: 4, teinte: [0.42, 0.48, 0.62] }, halo: { seuil: [0.78, 0.55], force: [0.42, 0.82] },
  },
};

/** Le style (options de la page : ciel ; doux : le style doux, sinon le style « encre » d'origine). */
export function creerStyle({ ciel, doux = false } = {}) {
  // (ravine : dans le style doux, les creux des flancs de Maruyama, à Aogashima, d'un vert voisin de l'herbe ; plus sombres, le petit volcan avait l'air en treillis)
  const palette = { ...PALETTE, ...(ciel === 'parchemin' ? PARCHEMIN : {}), ...(doux ? { ravine: '#74b04c' } : {}) };
  return {
    palette, repeindre: repeindre(palette), matieres: matieres(palette, doux),
    // la lumière : le ciel (bleuté, d'en haut) et le sol (sable chaud, d'en bas) éclairent les ombres ; le
    // soleil (chaud) éclaire les faces tournées vers lui, avec un passage doux vers l'ombre
    lumiere: { ciel: '#d4e4ff', sol: '#e6d6b0', ambiance: 1.85, soleil: '#fff3dc', force: 2.0 },
    // le trait : en px CSS pour un écran de 800 px de haut (plus épais sur un grand écran), et sa teinte
    // (une teinte plus sombre de la couleur de l'objet)
    trait: { px: 2.0, perso: 2.6, teinte: 0.3 },
    rampe: { decor: [0.6, 1, 0.4, 0.66], perso: null },
    peinture: true,
    // le lointain flou (de debut à fin, en mètres), un peu plus de couleur, un soupçon de vignette
    rendu: { flou: { debut: 90, fin: 260, force: 0.85 }, saturation: 1.08, vignette: 0.1 },
    doux,
    ...(doux ? DOUX : {}),
  };
}

/**
 * Le vent : une brise (0,25) et des rafales qui montent jusqu'à 1, de temps en temps (trois sinus lents qui
 * s'additionnent : une rafale toutes les vingt à quarante secondes environ, de quelques secondes). u : le
 * temps, décalé selon le lieu (t − position · direction / VITESSE_RAFALE) : une rafale traverse le lieu à
 * 7 m/s, on la voit arriver dans les arbres. La même formule en GLSL (VENT_GLSL), pour que le bruit du vent
 * (bruitage.js) et les arbres soient d'accord.
 */
export function rafale(u, plus = null) {
  const g = 0.5 + 0.3 * Math.sin(0.23 * u) + 0.22 * Math.sin(0.61 * u + 1.7) + 0.12 * Math.sin(1.43 * u + 0.4);
  const t = Math.min(1, Math.max(0, (g - 0.62) / 0.43)), r = 0.25 + 0.75 * t * t * (3 - 2 * t);
  if (!plus || plus.y <= 0) return r;
  // (la bourrasque du temps vivant, vivant.js : elle monte en deux secondes, retombe en cinq ; plus : { x : son début, y : sa force })
  const l = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, q = u - plus.x;
  return r + plus.y * l(0, 2.2, q) * (1 - l(5.5, 11, q));
}
export const VITESSE_RAFALE = 7;

/**
 * Le vent dans les shaders (ventTemps : le temps du jeu ; ventDir : d'où il pousse, dans le plan ; ventForce :
 * la force du vent du lieu). souffle(p) : le déplacement d'un point du feuillage (dans le monde) : penché dans
 * le sens du vent par la rafale, balancé, et un frisson rapide (les feuilles) ; souffleObjet : celui d'un
 * sommet du décor (dans le repère de l'objet), pour les feuillages seuls (l'attribut `saison` des modèles :
 * feuillus, érables, cerisiers ; les conifères, plus raides). Un déplacement continu dans l'espace : les
 * triangles voisins bougent ensemble, sans se séparer.
 */
export const VENT_GLSL = `
  uniform float ventTemps, ventForce;
  uniform vec2 ventDir, ventPlus;
  float rafale(float u) {
    float g = 0.5 + 0.3 * sin(0.23 * u) + 0.22 * sin(0.61 * u + 1.7) + 0.12 * sin(1.43 * u + 0.4), r = 0.25 + 0.75 * smoothstep(0.62, 1.05, g);
    if (ventPlus.y > 0.0) { float q = u - ventPlus.x; r += ventPlus.y * smoothstep(0.0, 2.2, q) * (1.0 - smoothstep(5.5, 11.0, q)); }
    return r;
  }
  float forceVent(vec2 xz) { return rafale(ventTemps - dot(xz, ventDir) / ${VITESSE_RAFALE.toFixed(1)}) * ventForce; }
  vec3 souffle(vec3 p, float souplesse) {
    float f = forceVent(p.xz);
    float balance = 0.6 + 0.4 * sin(ventTemps * 1.7 + dot(p.xz, vec2(0.37, 0.29)) + p.y * 0.35);
    float frisson = sin(ventTemps * 8.0 + p.x * 3.1 + p.y * 2.3 + p.z * 2.7) * sin(ventTemps * 5.3 + p.z * 2.9 - p.y * 1.7 + p.x);
    return (vec3(ventDir.x, 0.0, ventDir.y) * 0.16 * balance + vec3(0.03, 0.02, 0.03) * frisson) * f * souplesse;
  }
  vec3 souffleObjet(vec3 objet, vec3 saison) {
    float sorte = floor(saison.x + 0.5);
    if (sorte > 20.5) sorte -= 20.0;
    if (sorte < 0.5 || (sorte > 4.5 && sorte < 10.5) || sorte > 12.5) return vec3(0.0);
    vec3 p = (modelMatrix * vec4(objet, 1.0)).xyz;
    return souffle(p, abs(sorte - 4.0) < 0.5 ? 0.55 : abs(sorte - 11.0) < 0.5 ? 0.45 : 1.0) * mat3(modelMatrix);
  }`;

/**
 * Les houppiers des arbres à feuilles caduques (sortes 21 à 23 : modeles3d.js, arbre(…, { caduc })) tombent l'hiver
 * (chacun à son tirage : la saison qui change les fait tomber peu à peu) ; on voit alors les branches, dessous. Un
 * triangle tombé se replie en un point (rien n'est dessiné), son trait et son ombre aussi. Il faut l'uniforme saisons.
 * (Jusqu'au 2026-10-25, un triangle sur six tombait aussi à l'automne : les touffes, creuses, montraient des trous ; les
 * feuilles tombées sont maintenant au sol, solSaison.)
 */
export const CHUTE_GLSL = `
  bool tombee(vec3 saison) {
    if (saison.x < 20.5) return false;
    return saison.z < saisons.z * 1.02;
  }`;

/**
 * Les lampes allumées la nuit (lueurs.js choisit, à chaque image, les NB_LAMPES qui comptent le plus pour
 * l'image : les plus proches de ce que regarde la caméra). Leur lumière tombe sur ce qui les entoure, quelle que
 * soit sa forme : le sol en pente, les marches, les murs, les personnages (d'abord, le 2026-10-23, une flaque de
 * lumière : un disque à plat, à la hauteur du sol sous la lanterne ; sur une pente ou près des murs d'un
 * escalier, il flottait au-dessus du sol en arcs de cercle). lampesPos : la flamme (xyz) et la portée (w ; 0 :
 * plus aucune lampe après celle-ci) ; lampesCouleur : sa couleur × sa force (0 le jour, sauf celles qui brillent
 * aussi le jour : lueurs.js) ; lampesZone : une boule qui les contient toutes, portées comprises (le reste de l'image,
 * loin d'elles, ne fait pas le tour des lampes). La lumière d'une lampe baisse avec la distance jusqu'à sa portée ;
 * les faces tournées vers elle en reçoivent plus.
 */
export const NB_LAMPES = 12;
export const LAMPES_GLSL = `
  uniform vec4 lampesPos[${NB_LAMPES}];
  uniform vec3 lampesCouleur[${NB_LAMPES}];
  uniform vec4 lampesZone;
  vec3 lumiereLampes(vec3 p, vec3 n) {
    vec3 s = vec3(0.0);
    vec3 z = p - lampesZone.xyz;
    if (dot(z, z) >= lampesZone.w * lampesZone.w) return s;
    for (int i = 0; i < ${NB_LAMPES}; i++) {
      vec4 l = lampesPos[i];
      if (l.w <= 0.0) break;
      vec3 d = l.xyz - p;
      float q = dot(d, d) / (l.w * l.w);
      if (q >= 1.0) continue;
      float f = 1.0 - q;
      float face = clamp(dot(n, d) * inversesqrt(max(dot(d, d), 1e-4)) * 0.7 + 0.3, 0.0, 1.0);
      s += lampesCouleur[i] * (f * f * face);
    }
    return s;
  }`;

/**
 * Une matière (MeshToonMaterial) éclairée par les lampes : sa couleur, éclairée par elles, s'ajoute à ce qu'elle
 * émet. s : le shader (onBeforeCompile) ; lampes : les uniformes communs (matieresStyle) ; force : moins pour les
 * personnages (un chapeau clair sous une lanterne devenait blanc). deja : ce que la matière sait déjà de ce point, { p : sa place dans
 * le monde, n : sa normale } (GLSL) ; chaque valeur portée d'un sommet à l'image coûte à un petit téléphone, on ne les porte pas deux fois.
 */
export function eclairerParLampes(s, lampes, force = 1, deja = null) {
  Object.assign(s.uniforms, lampes);
  if (deja) {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${LAMPES_GLSL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * lumiereLampes(${deja.p}, normalize(${deja.n})) * ${force.toFixed(2)};`);
    return;
  }
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLampeP;\nvarying vec3 vLampeN;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      {
        vec4 lp = vec4(transformed, 1.0);
        vec3 ln = objectNormal;
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
          ln = mat3(instanceMatrix) * ln;
        #endif
        vLampeP = (modelMatrix * lp).xyz;
        vLampeN = mat3(modelMatrix) * ln;
      }`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vLampeP;\nvarying vec3 vLampeN;${LAMPES_GLSL}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * lumiereLampes(vLampeP, normalize(vLampeN)) * ${force.toFixed(2)};`);
}

/**
 * Les saisons du calendrier magique (2026-10-23, acheté au marchand) : saisons = (printemps, automne, hiver), chacune
 * de 0 à 1 (rien : l'été de tous les jours). feuillageSaison repeint les feuillages des modèles (l'attribut `saison` :
 * 1 feuillu, 2 érable, 3 cerisier, 5 herbe) avant la peinture : au printemps, un feuillu sur deux en fleurs de
 * cerisier (les buissons aussi : les azalées), les autres d'un vert tendre ; à l'automne, chaque arbre jaune, orangé ou
 * rouge, les érables rouge vif, l'herbe dorée ; l'hiver, presque nus. neigeSaison couvre de neige, l'hiver, tout ce qui
 * regarde le ciel (après la peinture : les toits blanchissent), sauf sous un toit (abri : ABRI_GLSL).
 */
export const SAISONS_GLSL = `
  uniform vec3 saisons;
  float hasardSaison(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // (une petite fleur ronde, çà et là sur la surface : des pastilles de quelques centimètres, en 3D)
  float fleurs(vec3 p, float taille, float part) {
    vec3 q = p / taille, i = floor(q), f = fract(q) - 0.5;
    vec3 h = vec3(hasardSaison(i.xy + i.z * 1.7), hasardSaison(i.yz + 3.1), hasardSaison(i.zx + 7.3));
    return step(length(f - (h - 0.5) * 0.45), 0.27) * step(h.x, part);
  }
  // graine : un tirage par arbre ou par buisson (modeles3d.js) ; detail : les fleurs dessinées (pas pour le trait)
  vec3 feuillageSaison(vec3 c, float sorte, float tirage, float graine, vec3 p, bool detail) {
    if (saisons.x + saisons.y + saisons.z < 0.001) return c;
    float s = floor(sorte + 0.5);
    if (s > 20.5) s -= 20.0;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    if (abs(s - 11.0) < 0.5) {
      // un buisson (azalée, tsutsuji) : en fleurs au printemps (magenta, rose ou blanc, un buisson d'une couleur),
      // rouge vif à l'automne pour un sur deux (dōdan-tsutsuji), vert sombre l'hiver, sous la neige
      float b = graine;
      vec3 fleur = b < 0.34 ? vec3(0.93, 0.36, 0.62) : b < 0.67 ? vec3(1.0, 0.68, 0.79) : vec3(0.98, 0.95, 0.95);
      float f = detail ? max(fleurs(p, 0.09, 0.8), fleurs(p + 0.031, 0.06, 0.45)) : 0.0;
      vec3 pr = mix(c * vec3(0.95, 1.1, 0.85), fleur * (0.86 + 0.3 * l), f);
      vec3 au = b < 0.5 ? vec3(0.84, 0.2, 0.13) * (0.65 + 0.7 * l) : c * vec3(1.12, 0.95, 0.6);
      vec3 hi = c * vec3(0.78, 0.86, 0.84);
      return c + (pr - c) * saisons.x + (au - c) * saisons.y + (hi - c) * saisons.z;
    }
    if (abs(s - 12.0) < 0.5) {
      // la forêt persistante (les houppiers serrés des pentes, les palmes) : au printemps, des cerisiers sauvages
      // (yamazakura) çà et là ; à l'automne, quelques taches dorées ; l'hiver, vert sombre sous la neige
      // (la V4, style doux : un sur seize, pas un sur cinq ; de loin, sans tronc ni branches, ces boules roses flottaient sur la colline comme de gros pétales)
      float b = graine;
      #ifdef STYLE_DOUX
        float sauvages = 0.06;
      #else
        float sauvages = 0.2;
      #endif
      vec3 pr = b < sauvages ? mix(vec3(1.0, 0.82, 0.86), vec3(1.0, 0.95, 0.96), tirage) * (0.75 + 0.5 * l) : c * vec3(1.0, 1.12, 0.84) + vec3(0.03, 0.05, 0.0);
      vec3 au = b < 0.28 ? (b < 0.12 ? vec3(0.92, 0.48, 0.18) : vec3(0.93, 0.72, 0.25)) * (0.62 + 0.75 * l) : c * vec3(1.04, 0.98, 0.8);
      vec3 hi = c * vec3(0.8, 0.88, 0.86);
      return c + (pr - c) * saisons.x + (au - c) * saisons.y + (hi - c) * saisons.z;
    }
    if (s < 0.5 || s > 5.5 || abs(s - 4.0) < 0.5) return c;
    float arbre = graine;
    vec3 rose = mix(vec3(1.0, 0.72, 0.8), vec3(1.0, 0.93, 0.95), tirage * 0.7) * (0.72 + 0.55 * l);
    vec3 tendre = c * vec3(1.0, 1.12, 0.82) + vec3(0.04, 0.06, 0.0);
    vec3 pr = s == 1.0 ? (arbre < 0.5 ? rose : tendre) : s == 3.0 ? rose : s == 2.0 ? vec3(0.5, 0.74, 0.3) * (0.7 + 0.6 * l) : tendre;
    vec3 teinteA = arbre < 0.33 ? vec3(0.95, 0.7, 0.22) : arbre < 0.66 ? vec3(0.92, 0.45, 0.16) : vec3(0.8, 0.24, 0.14);
    // (les cerisiers, l'automne : rouges, orangés ou dorés, un arbre d'une teinte, quelques feuilles plus rouges ; 2026-10-25,
    // ils étaient tous d'un même brun clair)
    vec3 cerisierA = arbre < 0.4 ? vec3(0.86, 0.3, 0.16) : arbre < 0.75 ? vec3(0.93, 0.5, 0.18) : vec3(0.95, 0.7, 0.26);
    cerisierA = mix(cerisierA, vec3(0.8, 0.22, 0.13), step(0.8, tirage) * 0.55);
    vec3 au = s == 1.0 ? teinteA * (0.62 + 0.75 * l) * (0.92 + 0.16 * tirage) : s == 2.0 ? vec3(0.84, 0.17, 0.12) * (0.65 + 0.7 * l) : s == 3.0 ? cerisierA * (0.66 + 0.7 * l) * (0.94 + 0.12 * tirage) : c * vec3(1.18, 0.98, 0.55);
    #ifdef STYLE_DOUX
      vec3 sec = mix(c, vec3(0.95, 0.66, 0.33) * (0.62 + 0.7 * l), 0.9); // (l'hiver, une herbe sèche, couleur de paille : verte, elle jurait sur la neige)
    #else
      vec3 sec = c * vec3(1.05, 0.95, 0.7);
    #endif
    vec3 hi = s == 5.0 ? sec : mix(c, vec3(0.55, 0.48, 0.42) * (0.6 + 0.6 * l), 0.7);
    return c + (pr - c) * saisons.x + (au - c) * saisons.y + (hi - c) * saisons.z;
  }
  // (hiver : la force de la neige à cet endroit, saisons.z, moins sous un toit)
  vec3 neigeSaison(vec3 c, vec3 n, float hiver) {
    return mix(c, vec3(0.93, 0.95, 1.0), smoothstep(0.35, 0.8, n.y) * hiver * 0.92);
  }
  // sur un feuillage (sortes 1 à 4, 11, 12), la neige suit sa forme lissée (pas ses facettes : on aurait dit des
  // rochers), en un manteau épais au bord ondulé ; abri : 1 sous un toit (ABRI_GLSL), pas de neige
  vec3 neigeFeuillage(vec3 c, float sorte, vec3 nf, vec3 nl, vec3 p, float abri) {
    if (saisons.z < 0.001) return c;
    float s = floor(sorte + 0.5);
    if (s > 20.5) s -= 20.0;
    // (le chaume des toits de Gokayama, sorte 13 : un manteau épais, même sur ses pentes à 60°, comme sur les photos
    // d'hiver ; ses bords ondulés. Aussi la pierre que porte la statue de Tajikarao, à Takachiho : vue d'en bas, la
    // neige de son dessus ne se voyait pas, de profil ; elle y fait un coussin qui descend sur ses flancs. Rien n'est
    // jamais au-dessus d'eux : ils ne regardent pas l'abri, qui, d'un point plus large tout autour de chaque chose,
    // ôtait la neige des flancs de la pierre ; 2026-10-25)
    if (abs(s - 13.0) < 0.5) {
      float o = sin(p.x * 2.1 + p.z * 1.7) * 0.05 + (hasardSaison(floor(p.xz * 3.0)) - 0.5) * 0.06;
      #ifdef STYLE_DOUX
        // (la V4 : le manteau était d'un blanc uni, comme du plastique. De larges creux bleutés, à peine, et son bord qui s'arrondit dans l'ombre)
        float k = smoothstep(0.08, 0.3, nf.y + o), creux = sin(p.z * 0.95 + 1.4 * sin(p.y * 0.62 + p.x * 0.3)) * sin(p.y * 0.9 + p.x * 0.4 + 0.8 * sin(p.z * 0.5));
        return mix(c, mix(vec3(0.84, 0.87, 0.93), vec3(0.7, 0.78, 0.92), 0.55 * smoothstep(-0.1, 0.95, creux) + 0.5 * (1.0 - smoothstep(0.35, 0.95, k))), k * saisons.z * 0.97);
      #endif
      return mix(c, vec3(0.93, 0.95, 1.0) * (0.92 + 0.08 * nf.y), smoothstep(0.08, 0.3, nf.y + o) * saisons.z * 0.97);
    }
    float hiver = saisons.z * (1.0 - abri);
    if (hiver < 0.001) return c;
    bool feuillage = (s > 0.5 && s < 4.5) || abs(s - 11.0) < 0.5 || abs(s - 12.0) < 0.5;
    #ifdef STYLE_DOUX
      // (à plat, la neige a le ton de celle du sol, sol.onBeforeCompile : des dalles posées dessus faisaient des plaques blanches ; Tsubosaka, 2026-12-26)
      if (!feuillage) return mix(neigeSaison(c, nf, hiver), vec3(0.745, 0.782, 0.87), smoothstep(0.985, 0.998, nf.y) * hiver * 0.92);
    #endif
    if (!feuillage || dot(nl, nl) < 0.01) return neigeSaison(c, nf, hiver);
    vec3 n = normalize(nl);
    float ondule = (hasardSaison(floor(p.xz * 2.3)) - 0.5) * 0.12 + sin(p.x * 3.1 + p.z * 2.3) * sin(p.z * 2.7 - p.x * 1.3) * 0.12;
    float k = smoothstep(0.12, 0.42, n.y + ondule);
    return mix(c, vec3(0.93, 0.95, 1.0) * (0.9 + 0.1 * n.y), k * hiver * 0.95);
  }`;

/**
 * Ce qui est à l'abri sous un toit (2026-10-25 ; l'hiver du calendrier magique, la neige couvrait les planchers du
 * donjon de Himeji, des maisons de Gokayama et du sauna, et les flocons tombaient dedans : la neige ne regardait que la
 * normale). La neige tombe un peu de biais : balade.js (carteAbri) dessine, vu de quatre directions penchées de 30°
 * (de l'est, de l'ouest, du nord, du sud), la hauteur du plus haut morceau de décor sur la droite qui monte de chaque
 * point vers le ciel (les quatre quarts de la texture abri ; abriRect : pour chacune, le centre et les demi-côtés de son
 * rectangle, au sol le long de la pente ; abriFin : l'étendue fine x0, z0, x1, z1, rien d'abrité dehors). abrite(p) :
 * 0 si p voit le ciel dans au moins une direction (un toit, même sous l'avant-toit d'un étage plus haut, le sol au pied
 * d'un mur), 1 si tout le cache (dedans, sous son toit, entre ses murs).
 */
export const PENTE_NEIGE = Math.tan(Math.PI / 6), QUART_ABRI = 1024;
export const DIRECTIONS_NEIGE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const ABRI_GLSL = `
  uniform sampler2D abri;
  uniform vec4 abriFin;
  uniform vec4 abriRect[4];
  float abrite(vec3 p) {
    if (p.x < abriFin.x || p.z < abriFin.y || p.x > abriFin.z || p.z > abriFin.w) return 0.0;
    float ouvert = 0.0;
    for (int k = 0; k < 4; k++) {
      vec2 t = (k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0)) * ${PENTE_NEIGE.toFixed(6)};
      vec4 r = abriRect[k];
      vec2 q = clamp(((p.xz - p.y * t) - r.xy) / r.zw * 0.5 + 0.5, ${(0.5 / QUART_ABRI).toFixed(6)}, ${(1 - 0.5 / QUART_ABRI).toFixed(6)});
      float haut = textureLod(abri, (q + vec2(float(k - 2 * (k / 2)), float(k / 2))) * 0.5, 0.0).r;
      ouvert = max(ouvert, 1.0 - smoothstep(0.2, 0.6, haut - p.y));
    }
    return 1.0 - ouvert;
  }`;

/**
 * Ce que le soleil fait briller sur le décor (2026-10-24, « améliorer les graphismes ») : un reflet net sur la laque
 * vermillon (le torii, les piliers), la tôle et, à peine, les tuiles vernissées ; et les feuillages à contre-jour, quand on
 * regarde vers le soleil à travers eux, qui s'allument d'un vert doré (la lumière passe à travers les feuilles). Après
 * les lumières (aomap_fragment) : geometryNormal, geometryViewDir et le soleil (directionalLights[0], la lune la nuit).
 */
const REFLETS_DECOR = `#include <aomap_fragment>
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 Ls = directionalLights[0].direction, Lc = directionalLights[0].color;
    float m = floor(vMatiere + 0.5);
    float brille = m == ${MATIERES.laque}.0 ? 1.0 : m == ${MATIERES.tole}.0 ? 0.7 : m == ${MATIERES.tuiles}.0 ? 0.3 : 0.0;
    #ifdef STYLE_DOUX
      // (V4 : le cuivre vert-de-gris des toits est presque mat ; aussi brillant que la laque, le bord des toits de Yakushima devenait un trait crème)
      if (m == ${MATIERES.laque}.0 && diffuseColor.g > diffuseColor.r) brille = 0.22;
    #endif
    if (brille > 0.0) {
      float sp = pow(max(dot(geometryNormal, normalize(Ls + geometryViewDir)), 0.0), m == ${MATIERES.tuiles}.0 ? 20.0 : 56.0);
      totalEmissiveRadiance += Lc * brille * 0.2 * smoothstep(0.4, 0.62, sp);
    }
    // la feuille d'or (le Pavillon d'or, 2026-10-26) : un métal renvoie surtout ce qui l'entoure. Le ciel, clair et doré, quand
    // sa face, vue d'ici, renvoie vers le haut ; la terre et les arbres, brun-or sombre, vers le bas ; en aplats adoucis, comme
    // un dessin animé. Chaque feuille de 10,9 cm penche un rien (de près, elles scintillent l'une après l'autre) ; l'éclat net
    // du soleil (de la lune, la nuit)
    if (m == ${MATIERES.or}.0) {
      vec3 haut = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      vec3 nm = abs(vCoupeN);
      vec2 q = nm.y > max(nm.x, nm.z) ? vCoupe.xz : nm.x > nm.z ? vCoupe.zy : vCoupe.xy;
      vec2 f = floor(q / 0.109);
      float h1 = fract(sin(dot(f, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h1 * 17.17 + 0.31);
      vec3 N = normalize(geometryNormal + mat3(viewMatrix) * (vec3(h1, h2, fract(h1 + h2)) - 0.5) * 0.08);
      float ciel = dot(reflect(-geometryViewDir, N), haut);
      float e = 0.45 * smoothstep(-0.45, -0.2, ciel) + 0.55 * smoothstep(0.1, 0.36, ciel);
      vec3 c = diffuseColor.rgb;
      // (le métal renvoie peu de lumière diffuse : la face qui reflète la terre s'assombrit, celle qui reflète le ciel s'éclaire)
      float sombre = mix(0.52, 1.0, e);
      #ifdef STYLE_DOUX
        // (V4, 2026-12-25 : le bas du pavillon renvoie aussi l'étang et le sable, clairs : l'or reste de l'or à l'ombre, au lieu de virer au brun)
        sombre = mix(0.78, 1.04, e);
        totalEmissiveRadiance += c * vec3(0.27, 0.2, 0.07) * smoothstep(0.15, -0.5, ciel) * Lc;
      #endif
      reflectedLight.directDiffuse *= sombre;
      reflectedLight.indirectDiffuse *= sombre;
      totalEmissiveRadiance += c * vec3(0.3, 0.26, 0.15) * e * e * Lc;
      float sp = pow(max(dot(N, normalize(Ls + geometryViewDir)), 0.0), 70.0);
      totalEmissiveRadiance += Lc * vec3(1.0, 0.93, 0.7) * smoothstep(0.3, 0.55, sp) * 0.5;
    }
    float k = floor(vSaison.x + 0.5);
    if (k > 20.5) k -= 20.0;
    if ((k > 0.5 && k < 4.5) || abs(k - 11.0) < 0.5 || abs(k - 12.0) < 0.5) {
      float contre = pow(max(dot(-geometryViewDir, Ls), 0.0), 4.0) * (0.35 + 0.65 * (1.0 - max(dot(geometryNormal, Ls), 0.0)));
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 1.12, 0.55) * Lc * contre * 0.26;
    }
  }
  #endif`;

/**
 * Le liseré de lumière des personnages, comme dans Pokémon X et Y : le bord de leur silhouette, du côté du soleil,
 * s'éclaire d'un trait doux (bleuté sous la lune) ; ils se détachent du décor.
 */
const LISERE_PERSO = `#include <aomap_fragment>
  #if NUM_DIR_LIGHTS > 0
  {
    float bord = 1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
    float cote = clamp(dot(geometryNormal, directionalLights[0].direction) * 0.8 + 0.45, 0.0, 1.0);
    totalEmissiveRadiance += (diffuseColor.rgb * 0.55 + 0.45) * directionalLights[0].color * smoothstep(0.6, 0.82, bord) * cote * 0.17;
  }
  #endif`;

/**
 * L'eau (la mer, la rivière, le ruisseau, les rizières) : de petites rides qui bougent (un bruit aux dérivées exactes :
 * trois octaves, une seule lecture chacune), le ciel qui s'y reflète d'autant plus qu'on la regarde de biais (Fresnel),
 * et le soleil (la lune la nuit) qui y allume des éclats nets et une traînée de lumière. Les rides s'effacent au loin
 * (sinon elles scintillent) : l'eau lointaine devient un miroir du ciel, comme en vrai.
 * eauSoleil : d'où vient la lumière (monde) ; eauCielHaut, eauCielHorizon : les couleurs du ciel (celles du ciel
 * lui-même : elles changent avec la nuit).
 */
export const EAU_GLSL = `
  uniform vec3 eauSoleil, eauCielHaut, eauCielHorizon;
  float hasardE(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  // un bruit lisse et ses dérivées (x : la valeur, yz : la pente selon x et z)
  vec3 bruitE(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
    float a = hasardE(i), b = hasardE(i + vec2(1.0, 0.0)), c = hasardE(i + vec2(0.0, 1.0)), d = hasardE(i + vec2(1.0, 1.0));
    float k = a - b - c + d;
    return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * vec2(b - a + k * u.y, c - a + k * u.x));
  }
  // la normale de l'eau en p (monde) : des rides qui vont dans trois directions ; force : leur hauteur (0 : un miroir)
  vec3 normaleEau(vec2 p, float t, float force) {
    vec2 g = bruitE(p * 0.55 + vec2(t * 0.23, t * 0.14)).yz * 0.55 * 0.6
      + bruitE(p * 1.4 + vec2(-t * 0.19, t * 0.31)).yz * 1.4 * 0.28
      + bruitE(p * 3.3 + vec2(t * 0.43, -t * 0.37)).yz * 3.3 * 0.1;
    return normalize(vec3(-g.x * force, 1.0, -g.y * force));
  }
  // la force des rides selon la distance à l'œil
  float ridesEau(vec3 p) { return 1.0 - smoothstep(18.0, 120.0, distance(p, cameraPosition)); }
  #ifdef EAU_ETOILES
  // (le style doux) de rares étoiles à quatre branches qui s'allument et s'éteignent sur l'eau : une par case de 7 m, une case sur quatre ; droites à l'écran
  // (la place du point dans la case, ramenée en pixels par les dérivées)
  float etoilesEau(vec2 p) {
    vec2 i = floor(p / 7.0);
    float h = hasardE(i + 3.1);
    mat2 J = mat2(dFdx(p), dFdy(p));
    float vie = smoothstep(0.8, 1.0, sin(temps * (0.7 + 0.5 * h) + h * 90.0)) * step(0.74, h), dt = J[0][0] * J[1][1] - J[1][0] * J[0][1];
    if (vie < 0.01 || abs(dt) < 1e-9) return 0.0;
    vec2 o = (i + 0.3 + 0.4 * vec2(hasardE(i + 7.7), hasardE(i + 19.3))) * 7.0 - p;
    vec2 e = abs(vec2(J[1][1] * o.x - J[1][0] * o.y, J[0][0] * o.y - J[0][1] * o.x) / dt);
    float grand = clamp(0.42 / max(length(J[0]), 1e-5), 4.0, 34.0) * (0.55 + 0.45 * vie);
    return vie * (1.0 - smoothstep(0.72, 1.0, (sqrt(e.x) + sqrt(e.y)) / sqrt(grand)));
  }
  #endif
  // l'eau de couleur c en p, de normale n : le ciel reflété (fres : sa part, renvoyée), les éclats du soleil
  vec3 eclairerEau(vec3 c, vec3 p, vec3 n, float nuit, float reflet, out float fres) {
    vec3 V = normalize(cameraPosition - p);
    fres = 0.03 + 0.97 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 5.0);
    vec3 r = reflect(-V, n);
    vec3 ciel = mix(eauCielHorizon, eauCielHaut, pow(clamp(r.y, 0.0, 1.0), 0.5));
    c = mix(c, ciel, clamp(fres * reflet, 0.0, 1.0));
    float s = max(dot(r, eauSoleil), 0.0);
    float eclat = smoothstep(0.5, 0.72, pow(s, 260.0));
    float traine = pow(s, 16.0) * 0.16;
    vec3 lum = mix(vec3(1.0, 0.97, 0.9), vec3(0.62, 0.7, 0.98) * 0.75, nuit);
    #ifdef EAU_ETOILES
    if (reflet > 0.1) eclat += 1.3 * etoilesEau(p.xz) * (1.0 - 0.5 * nuit) * (1.0 - smoothstep(45.0, 70.0, distance(p, cameraPosition)));
    #endif
    return c + lum * (eclat * 0.85 + traine * (1.0 - 0.55 * nuit));
  }`;

/**
 * Au fond de l'eau peu profonde (sous le niveau de la mer ou de la rivière du lieu), les reflets du soleil dansent : un
 * réseau de lignes claires qui ondulent (les bords des cellules d'un pavage de Voronoï dont les germes tournent), deux
 * réseaux mêlés. Ils s'effacent avec la profondeur, au loin (ils scintilleraient) et la nuit.
 * eauSol : (niveau de l'eau, 1 s'il y en a, temps, nuit).
 */
const CAUSTIQUES_GLSL = `
  uniform vec4 eauSol;
  float reseau(vec2 p, float t) {
    vec2 i = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 h = vec2(hasard2(i + g), hasard2(i + g + 19.7));
      vec2 o = g + 0.5 + 0.36 * sin(t * (0.7 + 0.6 * h) + 6.2832 * h.yx);
      float d = dot(o - f, o - f);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return 1.0 - smoothstep(0.0, 0.14, sqrt(d2) - sqrt(d1));
  }
  vec3 caustiques(vec3 p) {
    if (eauSol.y < 0.5 || eauSol.w > 0.95) return vec3(0.0);
    float prof = eauSol.x - p.y;
    if (prof < 0.02 || prof > 2.6) return vec3(0.0);
    vec2 q = p.xz * 1.15;
    float flou = fwidth(q.x) + fwidth(q.y);
    float k = smoothstep(0.02, 0.14, prof) * (1.0 - smoothstep(0.9, 2.6, prof)) * (1.0 - smoothstep(0.12, 0.35, flou)) * (1.0 - eauSol.w);
    if (k < 0.01) return vec3(0.0);
    float t = eauSol.z;
    float c = max(reseau(q + vec2(t * 0.11, t * 0.07), t), 0.7 * reseau(q * 1.7 - vec2(t * 0.09, -t * 0.13) + 3.7, t * 1.3));
    return vec3(1.0, 0.98, 0.86) * c * k * 0.32;
  }`;

/**
 * L'ombre au pied des choses (une occlusion ambiante, calculée une fois : balade.js, carteOmbreSol) : le sol s'assombrit
 * doucement au pied des murs, des troncs, des lanternes, des rochers, des clôtures et des buissons, là où le ciel en
 * éclaire moins. ombreSol : au demi-mètre, 255 : rien, moins : plus sombre.
 */
const OMBRE_SOL_GLSL = `
  uniform sampler2D ombreSol;
  uniform vec4 zoneOmbre; // x0, z0, pas, 1 si la carte existe
  uniform vec2 tailleOmbre;
  float lireOmbreSol(vec2 xz) {
    if (zoneOmbre.w < 0.5) return 1.0;
    vec2 st = ((xz - zoneOmbre.xy) / zoneOmbre.z + 0.5) / tailleOmbre;
    if (st.x < 0.0 || st.y < 0.0 || st.x > 1.0 || st.y > 1.0) return 1.0;
    return texture(ombreSol, st).r;
  }`;

/** Un bruit lisse (GLSL) : 0 à 1, une bosse par unité. */
const BRUIT_GLSL = `
  float hasard2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float bruitLisse(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hasard2(i), hasard2(i + vec2(1.0, 0.0)), u.x), mix(hasard2(i + vec2(0.0, 1.0)), hasard2(i + vec2(1.0, 1.0)), u.x), u.y);
  }`;

/**
 * Peindre une matière (textures.js) : la texture plaquée selon la face (vue d'en haut, de face ou de côté :
 * le plan le plus en face de la normale de la face) ; les tuiles suivent la pente du toit, en rangs qui
 * descendent. La texture multiplie la couleur (0,5 : ×1), ou impose la sienne là où son alpha est à 0.
 * Les rangs de pose des tuiles (une bande sombre, puis une claire, en haut de chaque rang) sont peints ici, pas dans la
 * texture (2026-10-31) : chaque pixel prend la part de bande qu'il couvre, un trait net de près, qui s'estompe de loin
 * (dans la texture, 4 texels de large). Le crépitement des toits (Udo : « sur le panneau, il y a des espèces de…
 * scintillements ») venait, lui, de la normale n, celle de l'écran : les rangs suivent maintenant la direction de leur pan.
 */
const PEINDRE_GLSL = `
  uniform highp sampler2DArray details;
  // (l'écorce, la dernière, n'existe que dans le style doux ; un tableau plus long change les arrondis de la carte graphique, et l'autre style doit rester au pixel près)
  #ifdef STYLE_DOUX
    uniform float echelles[${ECHELLES.length}];
  #else
    uniform float echelles[${ECHELLES.length - 1}];
  #endif
  // la part de [a, b] sous un pixel de largeur w (dans la même unité) centré en v
  float couvre(float v, float a, float b, float w) { return clamp((min(v + 0.5 * w, b) - max(v - 0.5 * w, a)) / w, 0.0, 1.0); }
  vec3 peindre(vec3 base, float couche, vec3 p, vec3 n, vec2 pan) {
    if (couche < 0.5) return base;
    vec3 a = abs(n);
    vec2 uv;
    if ((couche == ${MATIERES.tuiles}.0 || couche == ${MATIERES.chaume}.0) && dot(pan, pan) > 0.25) {
      // le long de la pente (y de la texture) et en travers (x), d'après la direction du pan (modeles3d.js, pansDeRangs) ; la
      // longueur le long de la pente sans sa pente : 0,96 à plat + 0,4 en hauteur, à 4 % près jusqu'à 45°, 17 % à 60°
      vec2 d = normalize(pan);
      uv = vec2(dot(p.xz, vec2(-d.y, d.x)), 0.96 * dot(p.xz, d) - 0.4 * p.y);
  #ifdef STYLE_DOUX
    // (le fil du bois, V4 : le long d'une poutre, d'une lisse, des lames d'un plancher ; pan : ce que sa direction a d'horizontal, elle monte toujours. Aux deux bouts : le bois debout)
    } else if (couche == ${MATIERES.bois}.0 && dot(pan, pan) > 0.02) {
      vec3 d = vec3(pan.x, sqrt(max(0.0, 1.0 - dot(pan, pan))), pan.y), h = normalize(vec3(-pan.y, 0.0, pan.x)), v = cross(d, h);
      uv = abs(dot(n, d)) > 0.72 ? vec2(dot(p, h), p.y) : vec2(abs(dot(n, v)) > abs(dot(n, h)) + 0.01 ? dot(p, h) : dot(p, v), dot(p, d));
  #endif
    // (un rien de préférence : une face à 45° pile, la normale de l'écran qui tremble, passait d'une projection à l'autre d'un
    // carré de 2 × 2 pixels au suivant)
    } else if (a.y > max(a.x, a.z) + 0.01) uv = p.xz;
    else if (a.x > a.z + 0.01) uv = vec2(p.z, p.y);
    else uv = vec2(p.x, p.y);
    uv /= echelles[int(couche)];
    vec4 t = texture(details, vec3(uv, couche));
    // (les rangs : quatre par répétition de la texture ; la largeur d'un pixel lue au même endroit que la texture)
    float r = uv.y * 4.0, w = max(fwidth(r), 1e-3);
    if (couche == ${MATIERES.tuiles}.0) {
      float v = fract(r);
      t.rgb *= 1.0 - 0.38 * (couvre(v, 0.0, 0.06, w) + couvre(v, 1.0, 1.06, w)) + 0.12 * couvre(v, 0.06, 0.12, w);
    }
    return mix(t.rgb, base * t.rgb * 2.0, t.a);
  }`;

/**
 * Les feuilles des arbres et des buissons, dans le style doux (2026-12-01) : sur un feuillage (l'attribut saison : feuillus, érables,
 * cerisiers, conifères, buissons, forêt persistante, houppiers), la couche des feuilles (textures.js, COUCHES_DOUX.feuilles) à la place de
 * la matière de sa couleur. Les trois projections mêlées selon la forme lissée de la touffe (vLisse : pas de couture d'une face à l'autre),
 * lues là où le feuillage est au repos (vRepos : le vent le penche, les feuilles peintes ne glissent pas dessus). Les aiguilles des
 * conifères : les mêmes rosettes, deux fois plus petites. Et le volume : ce qui regarde le ciel plus clair et plus jaune, le dessous plus
 * sombre et plus bleu (les captures : l'herbe au soleil #92c156, à l'ombre #447056). Le reste se peint comme avant (peindre).
 * enFleur (2026-12-16, Nagoro, au printemps pour toujours) : un arbre en fleurs garde sa couleur ; le vert des feuilles peintes et l'ombre
 * verte des feuillages, posés sur du rose, le grisaient. Là, la couche ne donne que son dessin (les pétales), adouci, et l'ombre est mauve.
 */
const FEUILLES_GLSL = `
  float enFleur() {
    float s = floor(vSaison.x + 0.5);
    if (s > 20.5) s -= 20.0;
    bool fleur = abs(s - 3.0) < 0.5 || (abs(s - 1.0) < 0.5 && vSaison.y < 0.5) || (abs(s - 12.0) < 0.5 && vSaison.y < 0.06);
    return fleur ? saisons.x : 0.0;
  }
  // les trois tons (2026-12-22, la refonte) : la lumière douce (le dessus, le côté du soleil), décalée par le dessin de la couche, puis coupée net : le bord entre
  // deux tons suit les feuilles ou les pétales. À l'ombre, un vert bleu ; au milieu, le vert de l'arbre ; en haut, un vert jaune. En fleurs : rose vif, rose, blanc.
  // Au ras du bord, là où la touffe fuit le regard, un liseré plus sombre la détache de la suivante.
  // (Jusqu'au 2026-12-30, des creux ronds découpaient aussi ce bord. Le propriétaire : « il y a des trous dans les nouveaux arbres » : le ciel se voyait à travers. Une cime est
  // une peau pleine, sans aucun pixel retiré : les formes viennent de la sculpture. outils/balade/trous_arbres.py.)
  uniform vec3 versSoleil;
  uniform float fleurDouce; // (lieu.fleurDouce, 0 à 1 : à l'ombre, un cerisier rose pâle ; Gokayama, le grand arbre de l'arrivée, vu à contre-jour, virait au saumon)
  float ombreVue = 1.0;
  vec3 feuilles(vec3 base, float couche, vec3 nf) {
    float s = floor(vSaison.x + 0.5);
    if (s > 20.5) s -= 20.0;
    bool feuillage = (s > 0.5 && s < 4.5) || abs(s - 11.0) < 0.5 || abs(s - 12.0) < 0.5;
    vec3 c;
    if (feuillage && dot(vLisse, vLisse) > 0.01) {
      ombreVue = 0.3;
      vec3 n = normalize(vLisse), nt = normalize(vCoupeN);
      vec3 w = pow(abs(nt), vec3(6.0));
      w /= w.x + w.y + w.z;
      float fl = enFleur(), sapin = abs(s - 4.0) < 0.5 ? 1.0 : 0.0;
      float L = fl > 0.5 ? ${MATIERES.fleurs}.0 : ${MATIERES.feuilles}.0;
      float e = echelles[int(L)] * (sapin > 0.5 ? 0.6 : 1.0);
      w *= step(vec3(0.03), w);
      // (au loin, le dessin des feuilles est plus fin que l'écran : passé 150 m, on ne le lit plus, il s'efface dès 90 m ; la montagne de Gokayama, une foule de cimes, 2026-12-26)
      float loin = smoothstep(90.0, 150.0, distance(vCoupe, cameraPosition));
      vec4 t = vec4(0.0);
      if (loin < 1.0) {
        if (w.y > 0.0) t += w.y * texture(details, vec3(vRepos.xz / e, L));
        if (w.x > 0.0) t += w.x * texture(details, vec3(vRepos.zy / e, L));
        if (w.z > 0.0) t += w.z * texture(details, vec3(vRepos.xy / e, L));
        t /= w.x + w.y + w.z;
      }
      t = mix(t, vec4(0.5, 0.5, 0.5, 1.0), loin);
      float dessin = dot(t.rgb, vec3(0.6667)) - 1.0;
      float q = 0.5 * nt.y + 0.5 * dot(nt, versSoleil) + dessin * (fl > 0.5 ? 0.95 : 0.6);
      float a = clamp(fwidth(q) * 0.8, 0.03, 0.4);
      float haut = smoothstep(0.42 - a, 0.42 + a, q), bas = 1.0 - smoothstep(-0.12 - a, -0.12 + a, q);
      // (le dessin des feuilles, adouci dans chaque ton)
      vec3 grain = mix(vec3(1.0), t.rgb * 2.0, 0.4);
      // (la V4 : moins de bleu au milieu et en haut ; les arbres au soleil viraient à la menthe)
      // (les arbres sculptés, 2026-12-26 : vu d'en dessous, un houppier était un aplat sombre à facettes ; les feuilles du bord des grappes y laissent passer un peu de soleil)
      vec3 dessous = mix(vec3(0.46, 0.7, 0.72), vec3(0.78, 0.98, 0.66), smoothstep(-0.02, 0.2, dessin));
      vec3 vert = base * mix(mix(vec3(1.02, 1.0, 0.76), dessous, bas), vec3(1.52, 1.22, 0.5), haut) * grain;
      // (la V4 : le ton du milieu plus tendre, celui de l'ombre moins violet : un cerisier est presque blanc, il ne vire au rose que dans ses creux)
      vec3 fleur = base * mix(mix(mix(vec3(1.14, 0.7, 0.96), vec3(1.16, 0.88, 1.1), fleurDouce), mix(vec3(1.0, 0.4, 0.7), vec3(1.04, 0.62, 0.92), fleurDouce), bas), vec3(1.24, 1.17, 1.22), haut) * mix(vec3(1.0), t.rgb * 2.0, 0.34);
      c = mix(vert, mix(t.rgb, fleur, t.a), fl);
      if (sapin < 0.5) {
        // (le bord suit le dessin des pétales ou des rosettes)
        float face = dot(n, normalize(cameraPosition - vCoupe)), seuil = 0.14 + 0.2 * clamp(0.45 - dessin * (fl > 0.5 ? 1.5 : 1.2), 0.0, 1.0);
        c *= mix(vec3(1.0), mix(vec3(0.6, 0.74, 0.8), vec3(0.88, 0.62, 0.78), fl), 0.75 * (1.0 - smoothstep(seuil + 0.02, seuil + 0.17, face)));
      }
    } else c = peindre(base, couche, vCoupe, nf, vPan);
    return c;
  }`;

/**
 * La mousse d'une pierre ou d'un tronc (le style doux, la V4) : l'atelier donne à chaque sommet la part de mousse autour de lui (modeles3d.js, fondre ; saison.z, avec
 * deux fois le numéro de sa famille), et un bruit la découpe : un bord irrégulier, un peu d'ombre dessous, plus claire au milieu, plus gourmande sur le dessus des
 * pierres. Avant, elle s'arrêtait net au bord d'un triangle.
 */
const MOUSSE_GLSL = (THREE) => `
  const vec3 MOUSSES[${FAMILLES_MOUSSE.length}] = vec3[](${FAMILLES_MOUSSE.map(([c]) => { const v = new THREE.Color(c); return `vec3(${[v.r, v.g, v.b].map((k) => k.toFixed(4)).join(', ')})`; }).join(', ')});
  vec3 mousseSur(vec3 c, vec3 nf) {
    float i = floor(vSaison.z * 0.5), part = vSaison.z - 2.0 * i;
    if (part < 0.02) return c;
    vec2 u = vec2(dot(vRepos, vec3(2.3, 1.5, 0.7)), dot(vRepos, vec3(-0.9, 1.9, 2.2)));
    float q = part + 0.62 * (bruitLisse(u) - 0.5) + 0.3 * (bruitLisse(u * 3.7 + 5.3) - 0.5) + 0.2 * nf.y;
    c *= 1.0 - 0.3 * smoothstep(0.26, 0.5, q);
    float a = smoothstep(0.47, 0.54, q);
    if (a <= 0.0) return c;
    vec3 m = peindre(MOUSSES[int(i)] * mix(0.72, 1.12, smoothstep(0.5, 0.92, q)), ${MATIERES.mousse}.0, vCoupe, nf, vec2(0.0));
    return mix(c, m, a);
  }`;

/**
 * Peindre le sol : comme peindre, mais les trois projections (de dessus, de face, de côté) mêlées selon la normale
 * lissée du terrain. Avec la normale de chaque triangle, une pente raide (la paroi du cratère d'Aogashima, aux
 * triangles de 4 m) passait d'une projection à l'autre d'un triangle au suivant : des facettes, comme pixelisées
 * (le propriétaire, 2026-10-23).
 */
const PEINDRE_SOL_GLSL = `
  vec3 peindreSol(vec3 base, float couche, vec3 p, vec3 n) {
    if (couche < 0.5) return base;
    vec3 w = pow(abs(n), vec3(4.0));
    w /= w.x + w.y + w.z;
    float e = echelles[int(couche)];
    vec4 t = vec4(0.0);
    if (w.y > 0.01) t += w.y * texture(details, vec3(p.xz / e, couche));
    if (w.x > 0.01) t += w.x * texture(details, vec3(p.zy / e, couche));
    if (w.z > 0.01) t += w.z * texture(details, vec3(p.xy / e, couche));
    return mix(t.rgb, base * t.rgb * 2.0, t.a);
  }`;

/**
 * Ce qui cache le joueur s'efface en pointillés fins (une trame à l'écran) : tout ce qui touche presque
 * l'œil (coupeSphere), et un cône le long de la visée, de l'œil jusqu'à la poitrine du joueur (coupeOeil →
 * coupeCible), à peu près la silhouette du joueur vue de l'œil (un plafond juste au-dessus de la caméra
 * reste) ; jamais le sol sous ses pieds (les faces tournées vers le ciel, plus bas que sa poitrine). Les
 * piliers, les garde-corps, les lanternes, les arbres… vCoupe : la position du fragment dans le monde ;
 * vCoupeN : sa normale.
 */
const COUPE_GLSL = `
  uniform vec3 coupeOeil, coupeCible;
  uniform float coupeSphere, coupeMarge;
  varying vec3 vCoupe;
  varying vec3 vCoupeN;
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  void coupe() {
    vec3 v = vCoupe - coupeOeil, d = coupeCible - coupeOeil;
    float L = max(length(d), 0.001);
    d /= L;
    float u = dot(v, d), r = length(v - u * d);
    float f = 1.0 - smoothstep(coupeSphere * 0.7, coupeSphere, length(v));
    float R = mix(0.3, 0.85, clamp(u / L, 0.0, 1.0)) + coupeMarge;
    f = max(f, (1.0 - smoothstep(R * 0.6, R, r)) * step(0.0, u) * (1.0 - smoothstep(L - 1.0, L - 0.5, u)));
    f *= 1.0 - step(0.6, vCoupeN.y) * step(vCoupe.y, coupeCible.y - 0.35);
    if (f > bayer4(gl_FragCoord.xy) + 0.02) discard;
  }`;

/**
 * L'arbre où la caméra est entrée s'efface tout entier, son bois comme ses feuilles (2026-12-30 ; le propriétaire, sur le pont de Nagoro : « des bandes noires » : la caméra reculait dans le vieux cerisier de la berge,
 * dont la peau ne se voit pas du dedans, et ses branches sombres barraient l'image). Trois arbres au plus à la fois (balade.js, effacerCimes) : cimeA, x, z, rayon et effacement (0 à 1) ; cimeG, sa graine, que
 * portent son bois et ses feuilles (arbres.js) : ni son voisin, ni un mur, ni une barrière.
 */
const CIMES_GLSL = `
  uniform vec4 cimeA[3];
  uniform float cimeG[3];
  void effacerCime() {
    if (cimeA[0].w <= 0.0) return;
    float s = floor(vSaison.x + 0.5);
    if (s > 20.5) s -= 20.0;
    // (les branches d'une teinte sans matière, vMatiere = 0, en sont aussi : leur graine les nomme)
    if (abs(vMatiere - ${MATIERES.ecorce}.0) > 0.5 && !(s < 0.5 && vMatiere < 0.5) && !((s > 0.5 && s < 4.5) || abs(s - 11.0) < 0.5 || abs(s - 12.0) < 0.5)) return;
    float f = 0.0;
    for (int i = 0; i < 3; i++) {
      if (cimeA[i].w <= 0.0) break;
      if (abs(vSaison.y - cimeG[i]) < 0.0009 && distance(vCoupe.xz, cimeA[i].xy) < cimeA[i].z * 1.3) f = max(f, cimeA[i].w);
    }
    if (f > bayer4(gl_FragCoord.xy) + 0.02) discard;
  }`;

/**
 * La carte du sol (balade.js, carteDuSol) : au demi-mètre, la couleur (rgb) et la matière (alpha) du sol
 * autour du jeu. En chaque point, un peu déplacé par un bruit, les quatre texels voisins votent (chacun selon
 * sa proximité) : la matière qui pèse le plus l'emporte. Les bords entre l'herbe et un chemin sont donc des
 * courbes nettes, ondulées par le bruit, avec de petites touffes ; la couleur est la moyenne des voisins de
 * la même matière (pas de mélange vert-brun au bord).
 */
const CARTE_SOL_GLSL = `
  uniform highp sampler2D carteSol;
  uniform vec4 zoneSol; // x0, z0, pas, 1 si la carte existe
  uniform vec2 tailleSol;
  #ifdef STYLE_DOUX
    float bordSol = 1.0, presHerbe = 0.0; // (la V4 : 0,5 au bord d'une matière, 1 un quart de mètre plus loin ; de l'herbe à côté ?)
  #endif
  bool lireCarteSol(vec2 xz, out vec3 couleur, out float couche) {
    if (zoneSol.w < 0.5) return false;
    vec2 st = (xz - zoneSol.xy) / zoneSol.z;
    if (st.x < 0.0 || st.y < 0.0 || st.x > tailleSol.x - 1.0 || st.y > tailleSol.y - 1.0) return false;
    st += (vec2(bruitLisse(xz * 0.7), bruitLisse(xz * 0.7 + 17.3)) - 0.5) * 0.9
    #ifdef STYLE_DOUX
      + (vec2(bruitLisse(xz * 9.0 + 5.1), bruitLisse(xz * 9.0 + 9.7)) - 0.5) * 0.24;
    #else
      + (vec2(bruitLisse(xz * 6.0 + 5.1), bruitLisse(xz * 6.0 + 9.7)) - 0.5) * 0.45;
    #endif
    ivec2 i0 = clamp(ivec2(floor(st)), ivec2(0), ivec2(tailleSol) - 2);
    vec2 f = clamp(st - vec2(i0), 0.0, 1.0);
    vec4 a = texelFetch(carteSol, i0, 0), b = texelFetch(carteSol, i0 + ivec2(1, 0), 0);
    vec4 c = texelFetch(carteSol, i0 + ivec2(0, 1), 0), d = texelFetch(carteSol, i0 + ivec2(1, 1), 0);
    vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
    vec4 m = floor(vec4(a.a, b.a, c.a, d.a) * 255.0 + 0.5);
    // le poids de la matière de chaque voisin : la somme des poids des voisins de la même matière
    vec4 poids = vec4(dot(w, step(abs(m - m.x), vec4(0.5))), dot(w, step(abs(m - m.y), vec4(0.5))),
      dot(w, step(abs(m - m.z), vec4(0.5))), dot(w, step(abs(m - m.w), vec4(0.5))));
    couche = m.x;
    float meilleur = poids.x;
    if (poids.y > meilleur) { meilleur = poids.y; couche = m.y; }
    if (poids.z > meilleur) { meilleur = poids.z; couche = m.z; }
    if (poids.w > meilleur) { meilleur = poids.w; couche = m.w; }
    #ifdef STYLE_DOUX
      bordSol = meilleur;
      presHerbe = max(max(step(abs(m.x - ${MATIERES.herbe}.0), 0.5), step(abs(m.y - ${MATIERES.herbe}.0), 0.5)), max(step(abs(m.z - ${MATIERES.herbe}.0), 0.5), step(abs(m.w - ${MATIERES.herbe}.0), 0.5)));
    #endif
    w *= step(abs(m - couche), vec4(0.5));
    couleur = (a.rgb * w.x + b.rgb * w.y + c.rgb * w.z + d.rgb * w.w) / max(meilleur, 0.001);
    return true;
  }`;

/**
 * Le sable d'une dune (lieu.dunes ; 2026-11-02, les dunes de Tottori) : les rides du vent (風紋), de petites vagues travers au vent,
 * en deux tailles, qui se resserrent et s'effacent par endroits ; plus de rides dans une pente raide, où le sable coule : de longues
 * traînées sombres dans le sens de la pente (砂簾, les « rideaux de sable »), plus marquées du côté de la mer, où le sable est
 * humide. Rien qu'un bruit lisse de plus par pixel, et un autre sur les pentes ; là où une ride ferait moins de deux pixels
 * (fwidth), elle s'efface : pas de moiré au loin. dunes : x, 1 si le lieu en a ; y, z : le sens du vent, dans le plan.
 */
const DUNES_GLSL = `
  uniform vec4 dunes;
  vec3 sableDunes(vec3 c, vec3 p, vec3 n) {
    vec2 d = dunes.yz;
    float le = dot(p.xz, d), tr = dot(p.xz, vec2(-d.y, d.x));
    float plat = smoothstep(0.84, 0.94, n.y);
    #ifdef STYLE_DOUX
    // (le style doux, la planche des décors : un sable plus doré, de larges vagues qui ondulent, un liseré clair sur leur crête, un creux ambré derrière elle)
    c *= vec3(1.1, 1.0, 1.0);
    {
      float g = bruitLisse(vec2(le * 0.05 + 4.0, tr * 0.07)), g2 = bruitLisse(vec2(le * 0.12, tr * 0.16) + 8.3);
      float ph = le * 0.78 + g * 7.0 + g2 * 2.2, lg = fwidth(ph), w = fract(ph);
      float net = (1.0 - smoothstep(0.16, 0.5, lg)) * smoothstep(0.78, 0.92, n.y) * (0.45 + 0.55 * smoothstep(0.3, 0.6, bruitLisse(vec2(le * 0.03, tr * 0.024) + 2.0)));
      float creux = smoothstep(0.0, 0.05 + lg, w) * (1.0 - smoothstep(0.05, 0.62, w)), crete = smoothstep(0.76, 0.93, w) * (1.0 - smoothstep(0.965 - lg, 1.0, w));
      c *= mix(vec3(1.0), vec3(0.84, 0.76, 0.7), creux * net);
      c *= 1.0 + vec3(0.14, 0.15, 0.17) * crete * net;
      plat *= 0.5;
    }
    #endif
    if (plat > 0.01) {
      // la ride ondule le long de sa crête ; le creux à l'abri du vent, juste derrière elle, plus sombre
      float o = bruitLisse(vec2(le * 0.06, tr * 0.045)), o2 = bruitLisse(vec2(le * 0.31, tr * 0.2) + 3.7);
      float phase = le * 2.1 + o * 18.0 + o2 * 1.3;
      float l = fwidth(phase), v = fract(phase);
      float vague = smoothstep(0.0, 0.78, v) - smoothstep(0.78, 1.0, v);
      float force = 0.35 + 0.65 * smoothstep(0.35, 0.68, bruitLisse(vec2(le * 0.022 + 9.0, tr * 0.017)));
      c *= 1.0 + (vague - 0.55) * 0.25 * force * plat * (1.0 - smoothstep(0.22, 0.6, l));
      // et de plus fines, tout près
      float phase2 = le * 7.3 + o * 44.0 + o2 * 3.1, l2 = fwidth(phase2), v2 = fract(phase2);
      c *= 1.0 + (smoothstep(0.0, 0.7, v2) - smoothstep(0.7, 1.0, v2) - 0.5) * 0.13 * plat * (1.0 - smoothstep(0.2, 0.55, l2));
    }
    float raide = 1.0 - smoothstep(0.86, 0.95, n.y);
    if (raide > 0.01) {
      // (x + y : les traînées descendent en biais, comme sur la pente du vrai Dos de cheval, vue de la mer)
      float u = p.x + p.y * 0.55 + 3.0 * bruitLisse(p.xz * 0.04);
      float t = bruitLisse(vec2(u * 0.55, p.y * 0.05)), t2 = bruitLisse(vec2(u * 2.1 + 5.0, p.y * 0.12));
      float mer = 0.2 + 0.8 * smoothstep(0.0, 0.5, -n.z);
      c *= 1.0 - raide * mer * (0.34 * smoothstep(0.48, 0.74, t) + 0.2 * smoothstep(0.55, 0.8, t2));
    }
    return c;
  }`;

/**
 * Le sol selon la saison (après la peinture ; couche : la matière, textures.js) : au printemps, l'herbe plus tendre et
 * des pétales tombés sous les cerisiers ; à l'automne, l'herbe dorée et les feuilles mortes sous les arbres (jaunes,
 * orangées, rouges comme leur arbre ; des étoiles d'érable sous les érables) ; l'hiver, la neige partout où c'est
 * assez plat, sauf le sable mouillé, moins épaisse sur les dalles et la route (on y marche). Rien de tout ça à l'abri
 * sous un toit (abrite, ABRI_GLSL : le sol de terre battue d'une maison, sous un auvent).
 * La canopée (balade.js, carteCanopee) : au mètre, sous les arbres à feuilles caduques, leur densité (r), la part
 * d'arbres en fleurs de cerisier (g), la teinte de leur automne (b : 0 jaune, 0,5 orangé, 1 rouge).
 */
const SOL_SAISON_GLSL = `
  uniform vec3 saisons;
  uniform sampler2D canopee;
  uniform vec4 zoneCanopee; // x0, z0, pas, 1 si la carte existe
  uniform vec2 tailleCanopee;
  vec4 lireCanopee(vec2 xz) {
    if (zoneCanopee.w < 0.5) return vec4(0.0);
    return texture(canopee, ((xz - zoneCanopee.xy) / zoneCanopee.z + 0.5) / tailleCanopee);
  }
  // une feuille tombée (ou un pétale) dans chaque case de côté t, une sur part ; forme : 0 une feuille ovale, 1 une
  // étoile d'érable, 2 un pétale encoché ; h : son tirage (sa teinte). Renvoie ce qu'elle couvre (0 à 1).
  float feuilleSol(vec2 p, float t, float part, float forme, out float h) {
    vec2 q = p / t, i = floor(q), f = fract(q) - 0.5;
    h = hasard2(i + 0.37);
    if (hasard2(i + 5.1) > part) return 0.0;
    float a = hasard2(i + 9.7) * 6.2832;
    vec2 o = (vec2(hasard2(i + 2.3), hasard2(i + 8.9)) - 0.5) * 0.45;
    vec2 d = mat2(cos(a), -sin(a), sin(a), cos(a)) * (f - o);
    float e;
    if (forme > 1.5) e = length(d * vec2(1.0, 1.5)) - 0.17 + 0.05 * smoothstep(0.08, 0.0, abs(d.y)) * step(0.0, d.x);
    else if (forme > 0.5) e = length(d) - (0.2 + 0.11 * cos(5.0 * atan(d.y, d.x)));
    else e = length(d * vec2(1.0, 2.1)) - 0.27;
    float w = fwidth(e) * 0.8 + 1e-4;
    return 1.0 - smoothstep(-w, w, e);
  }
  #ifdef STYLE_DOUX
    float petaleVu = 0.0;
  #endif
  vec3 solSaison(vec3 c, float couche, vec3 p, vec3 n) {
    // (la neige d'Iiyama est déjà de la neige : ses teintes — la fraîche, la tassée des chemins — restent telles que le lieu les a peintes)
    if (saisons.x + saisons.y + saisons.z < 0.001 || couche == ${MATIERES.neige}.0) return c;
    // (à l'abri sous un toit : lu seulement s'il le faut, sous les arbres ou l'hiver ; −1 : pas encore lu)
    float ab = -1.0;
    vec3 pr = c, au = c;
    if (couche == ${MATIERES.herbe}.0) {
      pr = c * vec3(0.98, 1.1, 0.85) + vec3(0.02, 0.04, 0.0);
      // (STYLE_DOUX : l'herbe du style doux est déjà plus claire et plus jaune, style.herbe ; dorée autant, elle virait au citron)
      #ifdef STYLE_DOUX
        au = c * vec3(1.06, 0.9, 0.62);
      #else
        au = c * vec3(1.2, 1.0, 0.58);
      #endif
    } else if (couche == ${MATIERES.sousBois}.0) au = mix(c, vec3(0.74, 0.43, 0.2), 0.65);
    // sous les arbres : les pétales (printemps), les feuilles mortes (automne) ; pas sur le sable mouillé
    if (couche != ${MATIERES.estran}.0 && couche != ${MATIERES.sable}.0 && saisons.x + saisons.y > 0.001) {
      vec4 k = lireCanopee(p.xz);
      if (k.r > 0.02) { ab = abrite(p); k.r *= 1.0 - ab; }
      if (k.r > 0.02) {
        float h, h2, h3;
        // (2026-10-25, « au printemps des feuilles de cerisier au sol, en automne des feuilles d'automne par terre » :
        // plus grandes, plus serrées, et sous les arbres le sol prend un peu leur teinte, qu'on voit de loin)
        if (saisons.x > 0.001 && k.g > 0.02) {
          #ifdef STYLE_DOUX
            // (ce qu'un pixel couvre de sol, en mètres, dans le sens où il s'étire : en rasant, un pétale de 10 cm passe sous le pixel dès 10 m ; un à un, ils grésillaient, 2026-12-26)
            float grain = max(length(dFdx(p.xz)), length(dFdy(p.xz)));
            vec3 net = 1.0 - smoothstep(vec3(0.17), vec3(0.55), vec3(grain) / vec3(0.13, 0.095, 0.07));
            float v = max(max(net.x * feuilleSol(p.xz, 0.13, k.r * k.g, 2.0, h), net.y * feuilleSol(p.xz + 0.031, 0.095, k.r * k.g * 0.8, 2.0, h2)), net.z * feuilleSol(p.xz + 0.071, 0.07, k.r * k.g * 0.6, 2.0, h3));
          #else
          float v = max(max(feuilleSol(p.xz, 0.13, k.r * k.g, 2.0, h), feuilleSol(p.xz + 0.031, 0.095, k.r * k.g * 0.8, 2.0, h2)), feuilleSol(p.xz + 0.071, 0.07, k.r * k.g * 0.6, 2.0, h3));
          #endif
          float teint = 0.45;
          // (STYLE_DOUX : au loin, les pétales trop petits pour l'écran deviennent un voile rose ; un à un, ils grésillaient en points blancs)
          #ifdef STYLE_DOUX
            float auLoin = max(1.0 - net.y, smoothstep(14.0, 38.0, distance(p, cameraPosition)));
            v *= 1.0 - auLoin;
            teint = mix(0.45, 1.0, auLoin);
            petaleVu = max(v, k.r * k.g * 0.5 * auLoin) * saisons.x;
          #endif
          pr = mix(pr, pr * vec3(1.06, 0.94, 0.98) + vec3(0.07, 0.02, 0.05), k.r * k.g * teint);
          #ifdef STYLE_DOUX
            // (le voile : des plaques de pétales d'un pas ou deux, qui se lisent encore de loin ; uni, il teignait la route en mauve, 2026-12-26)
            float plaques = smoothstep(0.34, 0.66, 0.62 * bruitLisse(p.xz * 1.7) + 0.38 * bruitLisse(p.xz * 5.3 + 7.0));
            pr = mix(pr, vec3(0.99, 0.76, 0.84), k.r * k.g * auLoin * plaques * 0.45);
          #endif
          pr = mix(pr, mix(vec3(0.98, 0.62, 0.74), vec3(1.0, 0.84, 0.89), h), v);
        }
        if (saisons.y > 0.001) {
          float erable = step(0.72, k.b);
          float v1 = feuilleSol(p.xz, 0.21, k.r * 0.85, erable, h);
          float v2 = feuilleSol(p.xz + 0.057, 0.15, k.r * 0.7, erable, h2);
          float v3 = feuilleSol(p.xz + 0.113, 0.11, k.r * 0.5, erable, h3);
          #ifdef STYLE_DOUX
            float loinA = 1.0 - smoothstep(20.0, 50.0, distance(p, cameraPosition));
            v1 *= loinA; v2 *= loinA; v3 *= loinA;
          #endif
          float hh = v1 > v2 ? (v1 > v3 ? h : h3) : (v2 > v3 ? h2 : h3);
          float t = clamp(k.b + (hh - 0.5) * 0.55, 0.0, 1.0);
          vec3 f = t < 0.5 ? mix(vec3(0.95, 0.74, 0.2), vec3(0.92, 0.46, 0.15), t * 2.0) : mix(vec3(0.92, 0.46, 0.15), vec3(0.78, 0.17, 0.12), t * 2.0 - 1.0);
          if (hh > 0.86) f = vec3(0.6, 0.38, 0.22);
          vec3 litiere = (k.b < 0.5 ? mix(vec3(0.8, 0.6, 0.22), vec3(0.78, 0.42, 0.16), k.b * 2.0) : mix(vec3(0.78, 0.42, 0.16), vec3(0.66, 0.2, 0.12), k.b * 2.0 - 1.0)) * (0.85 + 0.25 * bruitLisse(p.xz * 1.3));
          au = mix(au, litiere, k.r * 0.42);
          au = mix(au, f * (0.9 + 0.2 * hh), max(max(v1, v2), v3));
        }
      }
    }
    if (ab < 0.0) ab = saisons.z > 0.001 ? abrite(p) : 0.0;
    float couvre = (couche == ${MATIERES.estran}.0 ? 0.0 : (couche == ${MATIERES.dalles}.0 || couche == ${MATIERES.route}.0) ? 0.5 + 0.4 * bruitLisse(p.xz * 0.9) : 1.0) * (1.0 - ab);
    #ifdef STYLE_DOUX
      // (la V4 : la neige tient sur les flancs des montagnes ; au-delà de 45°, ils restaient verts tout l'hiver)
      vec2 q = p.xz + p.y * vec2(0.7, 0.45);
      float pente = n.y + 0.17 + (bruitLisse(q * 0.45) - 0.5) * 0.22 + (bruitLisse(q * 2.3) - 0.5) * 0.08;
    #else
      float pente = n.y + (bruitLisse(p.xz * 0.45) - 0.5) * 0.22 + (bruitLisse(p.xz * 2.3) - 0.5) * 0.08;
    #endif
    // (à l'abri, sous un avant-toit, l'herbe n'a pas de neige : elle est sèche, pas verte d'été)
    #ifdef STYLE_DOUX
      // (et là où elle ne tient pas, l'herbe est rousse, un peu saupoudrée : plus de vert d'été en face de la neige)
      vec3 sec = couche == ${MATIERES.herbe}.0 || couche == ${MATIERES.sousBois}.0 ? c * vec3(1.04, 0.8, 0.62) : c;
      float tient = max(smoothstep(0.5, 0.78, pente), 0.5 * smoothstep(0.1, 0.5, pente));
    #else
      vec3 sec = couche == ${MATIERES.herbe}.0 ? mix(c, c * vec3(1.02, 0.9, 0.62), ab) : c;
      float tient = smoothstep(0.5, 0.78, pente);
    #endif
    vec3 hi = mix(sec, vec3(0.92, 0.94, 0.99) * (0.94 + 0.06 * bruitLisse(p.xz * 3.0)), tient * couvre * 0.95);
    return c + (pr - c) * saisons.x + (au - c) * saisons.y + (hi - c) * saisons.z;
  }`;

/** La teinte de la verdure à l'ombre (style.verdure), écrite pour un shader. */
export const VERDURE = (style) => `vec3(${style.verdure.map((v) => v.toFixed(3)).join(', ')})`;

/**
 * Les arêtes adoucies du style doux (2026-12-22, la refonte : « adoucis les arêtes exposées des toitures, poteaux, ponts et bancs »), sans un triangle de plus : sur quelques
 * centimètres au bord d'une pièce, la normale tourne vers celle du coin, et la couleur s'éclaire en haut, comme une maquette poncée.
 * vArete : la place dans la face, en deux nombres, de −1 à 1 d'un bord à l'autre (0 : pas une arête de ce côté) ; préparée au chargement (balade.js, aretesDe), pour les
 * faces rectangulaires du bois, de la pierre, du métal, des tuiles et des choses peintes. Ses dérivées à l'écran donnent la direction du bord et sa distance en mètres.
 * areteVue : ce qui s'ajoute à la normale ; adoucir() : ce qui multiplie la couleur.
 */
const ARETES_GLSL = `
  uniform float aretes;
  varying vec2 vArete;
  vec3 areteVue = vec3(0.0);
  float adoucir(vec3 nf) {
    vec3 a = dFdx(vCoupe), b = dFdy(vCoupe);
    vec2 tx = dFdx(vArete), ty = dFdy(vArete);
    float loin = distance(vCoupe, cameraPosition), aa = dot(a, a), ab = dot(a, b), bb = dot(b, b), det = aa * bb - ab * ab;
    if (loin > aretes || dot(abs(tx) + abs(ty), vec2(1.0)) < 1e-6 || det < 1e-16) return 1.0;
    // (la pente de chaque nombre dans la face : un vecteur du monde, vers le bord, en « par mètre »)
    vec3 g1 = ((bb * tx.x - ab * ty.x) * a + (aa * ty.x - ab * tx.x) * b) / det, g2 = ((bb * tx.y - ab * ty.y) * a + (aa * ty.y - ab * tx.y) * b) / det;
    vec2 pente = max(vec2(length(g1), length(g2)), 1e-4);
    // (le bord : 4 cm au plus, un quart de la pièce au plus ; il s'efface quand il devient plus fin que l'écran)
    vec2 large = min(vec2(0.04), 0.26 / pente), dist = max(1.0 - abs(vArete), 0.0) / pente;
    float pas = sqrt(max(aa, bb));
    vec2 k = (1.0 - smoothstep(large * 0.25, large + pas * 0.5, dist)) * clamp(large / pas - 0.35, 0.0, 1.0) * (1.0 - smoothstep(aretes * 0.7, aretes, loin));
    areteVue = 0.75 * (k.x * sign(vArete.x) / pente.x * g1 + k.y * sign(vArete.y) / pente.y * g2);
    return 1.0 + max(k.x, k.y) * mix(-0.12, 0.27, smoothstep(-0.25, 0.7, normalize(nf + areteVue).y));
  }
`;

/**
 * L'ombre bleu-violet du style doux (2026-12-22, la refonte) : là où le soleil n'arrive pas (son dos, l'ombre portée), la lumière du ciel perd du rouge et gagne du
 * bleu ; au soleil, rien ne change. auSoleil : la part du soleil reçue, retrouvée d'après la lumière directe déjà calculée. Rien la nuit (lueur). t : la teinte.
 */
const OMBRE_BLEUE = (t) => `
        #if NUM_DIR_LIGHTS > 0
        {
          float auSoleil = clamp(dot(reflectedLight.directDiffuse, vec3(PI)) / max(dot(diffuseColor.rgb, directionalLights[0].color), 1e-4), 0.0, 1.0);
          // (ce qui est presque blanc, la neige, les murs de chaux : une ombre claire, bleu lavande, et plus de lumière du ciel ; la planche des décors)
          float pale = smoothstep(0.44, 0.74, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) * (1.0 - lueur);
          reflectedLight.indirectDiffuse *= mix(mix(vec3(${t.map((v) => v.toFixed(3)).join(', ')}), vec3(1.12, 1.26, 1.6), pale), vec3(1.0 + 0.1 * pale), max(auSoleil, lueur));
        }
        #endif`;

/** Un morceau de three.js changé : s'il n'y est plus (une autre version), on le dit au lieu de perdre l'effet sans bruit. */
function echanger(source, motif, par) {
  const n = source.replace(motif, par);
  if (n === source) console.warn('styles.js : un morceau de three.js a changé, introuvable :', String(motif));
  return n;
}

/** Une rampe d'éclairage (gradientMap de MeshToonMaterial) : de l'ombre (bas) à la lumière (haut). */
function rampe(THREE, bas, haut, debut, fin) {
  const n = 32, d = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1), t = Math.min(1, Math.max(0, (x - debut) / (fin - debut)));
    d[i] = Math.round((bas + (haut - bas) * t * t * (3 - 2 * t)) * 255);
  }
  const g = new THREE.DataTexture(d, n, 1, THREE.RedFormat);
  g.minFilter = g.magFilter = THREE.LinearFilter;
  g.generateMipmaps = false;
  g.needsUpdate = true;
  return g;
}

/**
 * Les matières du style : le corps des objets du décor (couleurs des sommets, matières peintes), celui des
 * personnages (deux tons nets), leur trait, et le sol (la carte du sol, les matières peintes).
 */
export function matieresStyle(THREE, style, { anisotropie = 4, vivant = false, details: prepare = null, motifsSerres = false } = {}) {
  const doux = !!style.doux;
  vivant = vivant && doux;
  const details = texturesDetail(THREE, anisotropie, doux, prepare);
  const communs = { details: { value: details }, echelles: { value: doux ? ECHELLES : ECHELLES.slice(0, -1) } };
  // l'œil et la poitrine du joueur (balade.js les met à jour à chaque image), communs à toutes les matières du décor
  const coupe = { oeil: { value: new THREE.Vector3(0, -1e4, 0) }, cible: { value: new THREE.Vector3(0, -1e4, 0) } };
  // (le style doux : jusqu'à combien de mètres les arêtes sont adoucies, balade.js, qualite.js)
  const aretes = { value: 24 };
  // (le style doux, la refonte du 2026-12-22 : versSoleil, dans le monde, balade.js ; ombreSol3, ombreDecor : ce que garde la lumière du ciel à l'ombre du soleil)
  const versSoleil = { value: new THREE.Vector3(0.5, 0.7, 0.5) }, fleurDouce = { value: 0 };
  // Les ombres du soleil, pour toutes les matières (le sol, le décor, l'herbe, les personnages, les pancartes : la V3, 2026-12-24) :
  // - leur bord : three.js tourne ses cinq lectures d'un pixel à l'autre, au hasard ; ce semis de points se voyait sur les arbres et les murs à contre-jour. Le style
  //   doux les garde toutes dans le même sens : un bord doux et net ;
  // - la fin de la carte des ombres : elles s'y effacent peu à peu (les derniers 12 % de sa demi-largeur), au lieu d'être coupées d'un trait.
  if (doux) {
    const C = THREE.ShaderChunk;
    C.shadowmap_pars_fragment = echanger(echanger(C.shadowmap_pars_fragment, /interleavedGradientNoise\(\s*gl_FragCoord\.xy\s*\)/g, '0.1'), /bool inFrustum = shadowCoord\.x >= 0\.0/g,
      `vec2 bordOmbre = abs(2.0 * shadowCoord.xy - 1.0);
    shadowIntensity *= 1.0 - smoothstep(0.88, 1.0, max(bordOmbre.x, bordOmbre.y));
    bool inFrustum = shadowCoord.x >= 0.0`);
  }
  // (l'ombre lue un peu au-dessus de la surface, le long de sa normale : rien là où le soleil tombe droit, tout là où il rase (× le sinus), pour qu'une surface ne se
  // zèbre pas de sa propre ombre. Mieux qu'un décalage vers le soleil : l'ombre reste attachée au pied des choses. Le sol, lui, n'est pas dans la carte des ombres :
  // il la lit sur place ; balade.js, reglerBiais)
  const ombreAttachee = (s, sol = false) => { s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', echanger(THREE.ShaderChunk.shadowmap_vertex,
    'shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias', sol ? 'vec3( 0.0 )' : `shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias * sqrt( max( 0.0, 1.0 - pow2( dot( normalize( shadowWorldNormal ), versSoleil ) ) ) )`)); };
  // (et sur les feuillages, l'ombre portée s'allège, ombreVue : leurs trois tons disent déjà l'ombre et la lumière ; celle des boules voisines y traçait des taches dures)
  const ombreLegere = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', echanger(echanger(THREE.ShaderChunk.lights_fragment_begin,
    'directionalLightShadow.shadowIntensity', 'directionalLightShadow.shadowIntensity * ombreVue'),
    // (ailleurs, une face que le soleil rase passe à l'ombre d'un coup, avant que la carte d'ombres n'y trace des dents de scie : deux tons nets)
    /(vDirectionalShadowCoord\[ i \] \) : 1\.0;)/, '$1\n\t\tdirectLight.color *= mix( 1.0, smoothstep( 0.0, 0.18, dot( geometryNormal, directLight.direction ) ), step( 0.9, ombreVue ) );')); };
  const cimes = { a: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) }, g: { value: [0, 0, 0] } };
  const uniformesCoupe = (sphere, marge) => ({ coupeOeil: coupe.oeil, coupeCible: coupe.cible, coupeSphere: { value: sphere }, coupeMarge: { value: marge } });
  const douce = rampe(THREE, ...style.rampe.decor);
  // le vent (balade.js règle le temps, la direction et la force du lieu), commun au décor, à son trait, à ses ombres et à l'herbe
  const vent = { ventTemps: { value: 0 }, ventDir: { value: new THREE.Vector2(0, 1) }, ventForce: { value: 1 }, ventPlus: { value: new THREE.Vector2(0, 0) } };
  // (le temps vivant, vivant.js, 2026-12-23 : ce qui est mouillé, les flaques, ce que reflète l'eau au sol, les lanternes allumées par groupes)
  const humide = { humide: { value: new THREE.Vector4() }, rivage: { value: new THREE.Vector3() }, flaqueCarte: { value: null }, refletBas: { value: new THREE.Color() }, flaqueZone: { value: new THREE.Vector4(0, 0, 1, 0) }, flaqueTaille: { value: new THREE.Vector2(1, 1) }, refletHaut: { value: new THREE.Color() }, refletHorizon: { value: new THREE.Color() }, refletSoleil: { value: new THREE.Vector3(0, 1, 0) }, refletLumiere: { value: new THREE.Color(0, 0, 0) } };
  const allume = { value: 0 };
  // les lumières du décor (attribut saison des modèles) : les lanternes et les fenêtres (« lumiere ») s'allument
  // la nuit, d'une lumière chaude (une couleur vive, une lanterne rouge, garde sa couleur) ; les lampes (« lampe » : un tunnel, un sauna) brillent toujours ; ce qu'on
  // illumine la nuit (« illumine » : le grand torii et le sanctuaire d'Itsukushima) s'éclaire d'orangé.
  // lueur : la nuit (balade.js)
  const lueur = { value: 0 };
  // les lampes allumées (LAMPES_GLSL : lueurs.js les remplit à chaque image)
  // les saisons (balade.js : le calendrier magique)
  const saisons = { value: new THREE.Vector3() };
  // ce qui est à l'abri sous un toit (balade.js, carteAbri ; ABRI_GLSL) : la neige du décor et du sol, ce qui tombe
  const abri = { abri: { value: null }, abriFin: { value: new THREE.Vector4(1, 1, -1, -1) }, abriRect: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 1, 1)) } };
  const lampes = {
    lampesPos: { value: Array.from({ length: NB_LAMPES }, () => new THREE.Vector4()) },
    lampesCouleur: { value: Array.from({ length: NB_LAMPES }, () => new THREE.Vector3()) },
    lampesZone: { value: new THREE.Vector4() },
  };

  /**
   * Les motifs serrés (doux ; la balade V3.1, 2026-12-24) : des barreaux devant leur panneau, des rangs de tuiles en relief. Quand leur écart ne fait plus que quelques points
   * d'écran, chacun tombait tantôt sur un point, tantôt entre deux, et la façade grésillait dès qu'on bougeait. Alors, peu à peu, leurs reliefs rentrent dans leur fond
   * (MOTIF_GLSL, aux sommets), qui les peint à la même place (BARREAUX_GLSL, à chaque point ; 2026-12-25 : avant, il prenait leur couleur moyenne, et les devantures devenaient
   * des panneaux bruns). De près, rien ne change. Le dessin est filtré : chaque point prend la part de barreau qu'il couvre vraiment. Et quand même le dessin devient trop fin, les
   * barreaux se regroupent, un sur deux s'amincit pendant que son voisin s'élargit : leur écart à l'écran ne descend pas sous motifs.x points, d'aussi loin qu'on les voie.
   * motifs (qualite.js) : l'écart, en points d'écran, où le relief a fini de rentrer (et sous lequel on regroupe) ; celui où il commence ; combien de regroupements au plus
   * (2 : un barreau sur quatre) ; le contraste qui reste au dernier. focale : un mètre à un mètre, en points d'écran.
   * Seulement dans les lieux qui en ont (motifsSerres, exporté par le lieu) : ailleurs, ce calcul coûtait 2 % de l'image pour rien.
   */
  const serres = doux && motifsSerres, focale = { value: 600 }, motifs = { value: new THREE.Vector4(4.5, 8, 2, 1) };
  const MOTIF_ATTRIBUTS = '\nattribute vec4 motifN;\nattribute vec4 motifC;\nattribute vec2 motifU;\nuniform float focale;\nuniform vec4 motifs;\nvarying vec3 vBarreaux;\nvarying vec3 vBarreauxC;';
  const MOTIF_GLSL = `
    vBarreaux = vec3(0.0);
    vBarreauxC = vec3(0.0);
    if (dot(motifN.xyz, motifN.xyz) > 0.25) {
      // (l'écart entre deux barreaux à l'écran, compté droit d'un barreau à l'autre : mT, en travers des barreaux, mB, le long, vus par la caméra ; juste jusqu'aux bords d'un écran large)
      vec3 mf = normalize(mat3(modelMatrix) * motifN.xyz), mt = normalize(vec3(mf.z, 0.0, -mf.x)), mv = (modelViewMatrix * vec4(transformed, 1.0)).xyz;
      vec3 mT = mat3(viewMatrix) * mt, mB = mat3(viewMatrix) * cross(mf, mt);
      float mz = max(-mv.z, 0.1);
      vec2 ma = mT.xy * mz + mv.xy * mT.z, mb = mB.xy * mz + mv.xy * mB.z;
      // (motifU.x, pour un barreau : 1, une latte épaisse, V4 : peinte avec son côté et son décalage, elle a le même aspect qu'en relief, et rentre d'un coup ; peu à peu, on la voyait double)
      float rentre = 1.0 - smoothstep(mix(motifs.x, motifs.y, motifN.w > 0.0 ? 0.4 * motifU.x : 0.0), mix(motifs.x, motifs.y, motifN.w > 0.0 ? 1.0 - 0.45 * motifU.x : 1.0), motifC.w * 2.55 * focale / (mz * mz) * abs(ma.x * mb.y - ma.y * mb.x) / max(length(mb), 1e-4));
      transformed -= motifN.xyz * (max(motifN.w, 0.0) * 0.254 * rentre);
      // (le fond : la place en travers, en écarts ; la part d'un barreau ; de combien ils dépassent, en écarts)
      if (motifU.y > 0.0) { vBarreaux = vec3(motifU.x * 64.0, motifU.y, -motifN.w * 0.0996 / motifC.w); vBarreauxC = motifC.rgb * motifC.rgb; }
      else if (motifU.y < 0.0) { vBarreaux = vec3(motifU.x * 64.0, -motifU.y, motifN.w * 0.0996 / motifC.w); vBarreauxC = motifC.rgb * motifC.rgb; } // (dépassement négatif : leurs côtés sont peints plus sombres)
    }`;
  const BARREAUX_GLSL = `
    uniform vec4 motifs;
    varying vec3 vBarreaux;
    varying vec3 vBarreauxC;
    float dessin = 0.0; // (la part de barreau peinte à ce point : la neige ne s'y pose presque pas, ce sont les creux entre les rangs de tuiles)
    // (la part d'un point que couvrent les barreaux de largeur l autour de u ; s : combien n'en font plus qu'un ; f : où en est le regroupement suivant ; g : la demi-largeur du point)
    float couvreBarreau(float u, float l, float s, float f, float g) {
      float d = abs(fract(u / (2.0 * s) + 0.5) - 0.5) * 2.0 * s;
      vec2 h = 0.5 * l * s * vec2(1.0 + f, 1.0 - f), c = max(min(vec2(d, s - d) + g, h) - max(vec2(d, s - d) - g, -h), 0.0) / (2.0 * g);
      return min(1.0, c.x + c.y);
    }
    vec3 barreaux(vec3 fond, vec3 N) {
      vec2 du = vec2(dFdx(vBarreaux.x), dFdy(vBarreaux.x));
      vec3 T = vec3(N.z, 0.0, -N.x), V = cameraPosition - vCoupe;
      T *= sign(du.x * dot(dFdx(vCoupe), T) + du.y * dot(dFdy(vCoupe), T)) / max(length(T), 0.001); // (en travers des barreaux, dans le sens où on les compte)
      float e = max(length(du), 1e-4); // (un point d'écran, en écarts : la même mesure que le relief, MOTIF_GLSL)
      // (peints en entier dès que le relief commence à rentrer : il les cache encore, on ne les voit pas arriver)
      float pose = 1.0 - smoothstep(mix(motifs.x, motifs.y, 0.65), motifs.y, 1.0 / e);
      if (vBarreaux.y < 0.01 || pose <= 0.0) return fond;
      // (vus de côté, les vrais barreaux cachent une partie du fond derrière eux : ceux qu'on peint s'élargissent autant, du même côté ; il reste toujours un peu de vide,
      // pour que le dessin se lise : un tiers s'il est sombre, un septième s'il est clair, une vitre)
      float libre = max(0.0, (dot(fond - vBarreauxC, vec3(1.0)) > 0.0 ? 0.86 : 0.68) - vBarreaux.y);
      float cache = clamp(abs(vBarreaux.z) * dot(V, T) / max(dot(V, N), 0.001), -libre, libre), large = vBarreaux.y + abs(cache), u = vBarreaux.x + 0.5 * cache;
      // (s : combien de barreaux n'en font plus qu'un ; f : où en est le regroupement suivant ; d : la distance au plus proche de ceux qui restent)
      float o = clamp(log2(e * motifs.x), 0.0, motifs.z), k = floor(o), f = smoothstep(0.15, 0.85, o - k), s = exp2(k), g = 0.65 * e;
      float net = mix(1.0, motifs.w, o / max(motifs.z, 1.0)), part = mix(large, couvreBarreau(u, large, s, f, g), net);
      dessin = part * pose;
      // (la V4 : des lattes dont on voit la face et le côté, plus sombre ; vues de biais, leurs côtés bouchent les vides, et sans eux le mur entier prenait la couleur du bois)
      vec3 lattes = vBarreauxC;
      if (vBarreaux.z < 0.0) lattes *= mix(0.34, 1.0, clamp(mix(vBarreaux.y, couvreBarreau(vBarreaux.x + cache, vBarreaux.y, s, f, g), net) / max(part, 0.01), 0.0, 1.0));
      return mix(fond, lattes, dessin);
    }`;

  // le décor : la position et la normale dans le monde (la coupe, les matières), et la matière de chaque sommet
  const corps = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: douce });
  corps.onBeforeCompile = (s) => {
    if (doux) ombreLegere(s);
    ombreAttachee(s);
    Object.assign(s.uniforms, uniformesCoupe(0.6, 0), communs, vent, abri, { lueur, saisons, versSoleil, fleurDouce, aretes, focale, motifs, ...(doux ? { cimeA: cimes.a, cimeG: cimes.g } : {}) });
    if (vivant) Object.assign(s.uniforms, { humide: humide.humide, allume });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float matiere;\nattribute vec3 saison;\nattribute vec3 contour;\nuniform vec3 saisons;\nuniform vec3 versSoleil;\nvarying float vMatiere;\nvarying float vLueur;\nvarying vec3 vCoupe;\nvarying vec3 vCoupeN;\nvarying vec3 vLisse;\nvarying vec3 vSaison;\nvarying vec2 vPan;${doux ? '\nattribute float areteA;\nattribute float areteB;\nvarying vec2 vArete;\nvarying vec3 vRepos;' : ''}${serres ? MOTIF_ATTRIBUTS : ''}${VENT_GLSL}${CHUTE_GLSL}`)
      // (les tuiles et le chaume : leur normale arrive telle qu'est leur face (balade.js, lisser ne la lisse pas) ; vCoupeN la
      // garde, et la lumière la lisse ici, comme lisser le fait pour le reste : même règle, même rendu. Les autres arrivent déjà
      // lissées : vCoupeN, comme avant. vPan : la direction de son pan pour peindre leurs rangs (modeles3d.js, pansDeRangs)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vCoupeN = normalize(mat3(modelMatrix) * objectNormal);
        vPan = vec2(0.0);
        if (abs(matiere - ${MATIERES.tuiles}.0) < 0.5 || abs(matiere - ${MATIERES.chaume}.0) < 0.5) {
          // (la sorte 0 et le chaume, les seules à qui l'atelier donne un pan : voir pansDeRangs ; une autre sorte y a sa graine)
          if (saison.x < 0.5 || abs(saison.x - 13.0) < 0.5) vPan = (mat3(modelMatrix) * vec3(saison.y, 0.0, saison.z)).xz;
          float lc = length(contour);
          if (lc > 0.5) {
            float cl = dot(objectNormal, contour) / lc;
            if (cl > 0.74) objectNormal = contour / lc;
          }
        }${doux ? `
        // (le bois : la direction de son fil, modeles3d.js, poserFil ; saison.y = 5 : une pièce moussue, qui n'en a pas)
        bool auFil = abs(matiere - ${MATIERES.bois}.0) < 0.5 && saison.x < 0.5 && abs(saison.y) < 1.5;
        if (auFil) vPan = (mat3(modelMatrix) * vec3(saison.y, 0.0, saison.z)).xz;` : ''}`)
      // (doux : vRepos, la place du sommet dans le monde sans le vent ; les feuilles peintes y tiennent, elles ne glissent pas sur l'arbre qui bouge)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${doux ? '\nvRepos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvArete = vec2(areteA, areteB);' : ''}${serres ? MOTIF_GLSL : ''}\ntransformed += souffleObjet(transformed, saison);\nif (tombee(saison)) transformed = vec3(0.0);`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvLisse = mat3(modelMatrix) * contour;\nvSaison = saison;${doux ? '\nif (auFil) vSaison.z = 0.0;' : ''}\nvMatiere = matiere;\nvLueur = abs(saison.x - 8.0) < 0.5 ? 1.0 : abs(saison.x - 9.0) < 0.5 ? 2.0 : abs(saison.x - 10.0) < 0.5 ? 3.0 : abs(saison.x - 14.0) < 0.5 ? 4.0 : 0.0;\nvCoupe = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    eclairerParLampes(s, lampes, 1, doux ? { p: 'vCoupe', n: 'inverseTransformDirection(vNormal, viewMatrix)' } : null);
    const li = vivant ? 'lueurIci' : 'lueur';
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${doux ? '\n#define STYLE_DOUX' : ''}\nvarying float vMatiere;\nvarying float vLueur;\nvarying vec3 vLisse;\nvarying vec3 vSaison;\nvarying vec2 vPan;\nuniform float lueur;${COUPE_GLSL}${doux ? CIMES_GLSL : ''}${PEINDRE_GLSL}${SAISONS_GLSL}${ABRI_GLSL}${doux ? `\nvarying vec3 vRepos;\n${FEUILLES_GLSL}${ARETES_GLSL}${BRUIT_GLSL}${MOUSSE_GLSL(THREE)}` : ''}${serres ? BARREAUX_GLSL : ''}${vivant ? GROUPES_GLSL + DECOR_MOUILLE_GLSL : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${doux ? '\nif (dot(areteVue, areteVue) > 0.0) normal = normalize(normal + (viewMatrix * vec4(areteVue, 0.0)).xyz);' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // (les croisillons des shōji, la nuit : de loin, ils prennent un peu de la lumière du papier, la fenêtre devient
        // une vitre de papier allumée ; de près, ils restent sombres)
        ${vivant ? 'float lueurIci = allumeIci(vCoupe.xz);' : ''}
        if (vLueur > 3.5) totalEmissiveRadiance += vec3(1.0, 0.78, 0.45) * 0.62 * ${li} * smoothstep(7.0, 28.0, distance(vCoupe, cameraPosition));
        else if (vLueur > 2.5) totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.68) * 0.55 * ${li};
        else if (vLueur > 1.5) totalEmissiveRadiance += diffuseColor.rgb * (0.75 + 0.5 * ${li});
        else if (vLueur > 0.5) totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0, 0.78, 0.45), 0.55 * (1.0 - clamp(diffuseColor.r - diffuseColor.b, 0.0, 1.0))) * 1.1 * ${li};`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\ncoupe();${doux ? '\neffacerCime();' : ''}`)
      // (le style doux : les feuillages et l'herbe des modèles à l'ombre, d'un vert plus froid, style.verdure)
      .replace('#include <aomap_fragment>', REFLETS_DECOR + (style.ombre ? OMBRE_BLEUE(style.ombre.decor) : '') + (style.verdure ? `
        {
          float sv = floor(vSaison.x + 0.5);
          if (sv > 20.5) sv -= 20.0;
          if ((sv > 0.5 && sv < 5.5) || abs(sv - 11.0) < 0.5 || abs(sv - 12.0) < 0.5) reflectedLight.indirectDiffuse *= ${doux ? `mix(${VERDURE(style)}, vec3(1.06, 1.0, 1.03), enFleur())` : VERDURE(style)};
        }` : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 nf = normalize(cross(dFdx(vCoupe), dFdy(vCoupe)));
          float couche = floor(vMatiere + 0.5);
          ${serres ? 'diffuseColor.rgb = barreaux(diffuseColor.rgb, normalize(vCoupeN));' : ''}
          diffuseColor.rgb = feuillageSaison(diffuseColor.rgb, vSaison.x, vSaison.z, vSaison.y, vCoupe, true);
          ${doux ? `vec3 peint = feuilles(diffuseColor.rgb, couche, nf);
          // (ns : la normale de sa lumière, lissée sur une sculpture, celle de la face sur une planche. Avec la face, la neige et le dessus clair
          // des rochers sculptés suivaient leurs triangles : des éclats de papier ; 2026-12-26)
          vec3 ns = dot(vCoupeN, vCoupeN) > 0.01 ? normalize(vCoupeN) : nf;
          if (dot(ns, nf) < 0.0) ns = -ns;
          // (la roche : le dessus clair, un peu chaud, les flancs plus froids ; le relief se lit de loin)
          if (couche == ${MATIERES.roche}.0) peint *= mix(vec3(0.84, 0.85, 0.94), vec3(1.2, 1.16, 1.1), smoothstep(-0.15, 0.9, ns.y));
          if (vSaison.x < 0.5 && couche != ${MATIERES.tuiles}.0 && couche != ${MATIERES.chaume}.0) peint = mousseSur(peint, nf);
          peint *= adoucir(nf);` : 'vec3 peint = peindre(diffuseColor.rgb, couche, vCoupe, nf, vPan);'}
          diffuseColor.rgb = neigeFeuillage(peint, vSaison.x, ${doux ? 'ns' : 'nf'}, vLisse, vCoupe, saisons.z > 0.001 ? ${serres ? 'max(abrite(vCoupe), 0.85 * dessin)' : 'abrite(vCoupe)'} : 0.0);
          ${vivant ? `diffuseColor.rgb = decorMouille(diffuseColor.rgb, vSaison.x > 20.5 ? floor(vSaison.x + 0.5) - 20.0 : floor(vSaison.x + 0.5), vCoupe, nf);` : ''}
        }`);
  };
  corps.customProgramCacheKey = () => (vivant ? 'corps-decor-vivant' : doux ? 'corps-decor-doux' : 'corps-decor') + (serres ? '-motifs' : '');
  // l'ombre du décor bouge avec lui (les feuillages)
  const profondeur = new THREE.MeshDepthMaterial(), ancreTrous = { value: new THREE.Vector2() }; // (ancreTrous : balade.js, GRILLE)
  profondeur.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, vent, { saisons });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 saison;\nuniform vec3 saisons;${VENT_GLSL}${CHUTE_GLSL}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += souffleObjet(transformed, saison);\nif (tombee(saison)) transformed = vec3(0.0);');
  };
  profondeur.customProgramCacheKey = () => 'profondeur-vent';
  // (le style doux : l'ombre des feuillages est ajourée, 2026-12-22 : des trouées en forme de fleur, où passe le soleil. Leur place se compte en travers de la
  // lumière, la même pour tout ce que traverse un rayon : la trouée va jusqu'au sol, aux murs, aux toits ; elle remue un peu avec le vent)
  // (2026-12-27, « les ombres scintillent » : leur dessin tournait avec le soleil autour du centre du monde ; à 100 m de là, les taches filaient de 30 cm par seconde. Il
  // tourne autour du voyageur, ancreTrous. Et l'ombre garde le balancement du vent, sans le frisson des feuilles : 3 cm huit fois par seconde, moins qu'un point de la carte)
  if (doux) {
    const sansTrou = profondeur.onBeforeCompile;
    profondeur.onBeforeCompile = (s) => {
      sansTrou(s);
      s.uniforms.ancreTrous = ancreTrous;
      s.vertexShader = echanger(s.vertexShader, '+ vec3(0.03, 0.02, 0.03) * frisson', '')
        // (les reliefs des motifs serrés, plus fins qu'un point de la carte d'ombre, n'en jettent pas : elle ne pouvait qu'en faire des pointillés)
        .replace('#include <common>', '#include <common>\nvarying vec3 vTrou;\nuniform vec2 ancreTrous;\n' + (serres ? '\nattribute vec4 motifN;' : ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + (serres ? '\nif (dot(motifN.xyz, motifN.xyz) > 0.25) transformed -= motifN.xyz * (max(motifN.w, 0.0) * 0.254);' : ''))
        .replace('#include <project_vertex>', `#include <project_vertex>
          {
            float so = floor(saison.x + 0.5);
            if (so > 20.5) so -= 20.0;
            vec3 pm = (modelMatrix * vec4(transformed, 1.0)).xyz;
            vTrou = vec3((mat3(viewMatrix) * pm).xy - ancreTrous + 0.05 * sin(ventTemps * vec2(1.1, 0.8) + pm.xz * 0.15) * ventForce, (so > 0.5 && so < 4.5) || so == 12.0 ? 1.0 : 0.0);
          }`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vTrou;
          float hasardT(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          bool trouee(vec2 p) {
            p /= 0.62;
            vec2 i = floor(p);
            float h = hasardT(i);
            if (h > 0.46) return false;
            vec2 d = fract(p) - 0.5 - (vec2(hasardT(i + 3.1), hasardT(i + 7.7)) - 0.5) * 0.3;
            return length(d) < (0.2 + 0.28 * h) * (0.82 + 0.18 * cos(5.0 * atan(d.y, d.x) + h * 40.0));
          }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vTrou.z > 0.5 && trouee(vTrou.xy)) discard;');
    };
    profondeur.customProgramCacheKey = () => 'profondeur-vent-ajouree' + (serres ? '-motifs' : '');
  }
  // les personnages : deux tons nets (la rampe par défaut de three.js, adoucie sur un pixel), jamais effacés ;
  // les lampes les éclairent aussi
  // (le style doux : une rampe à eux, un passage un peu adouci, style.rampe.perso ; sans trait pour les cerner, deux tons trop nets
  // découpaient chaque rondeur en taches)
  const rampePerso = style.rampe.perso ? rampe(THREE, ...style.rampe.perso) : null;
  // (deux fois la même matière : une pour les morceaux d'une pièce, une pour ceux qui plient, SkinnedMesh ; partagée entre les deux, three.js
  // recalculait son programme à chaque passage de l'un à l'autre)
  const [corpsPerso, corpsPersoPlie] = [0, 1].map(() => {
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampePerso });
    m.onBeforeCompile = (s) => { eclairerParLampes(s, lampes, 0.5); lumierePerso(s); };
    m.customProgramCacheKey = () => 'perso-lampes';
    return m;
  });

  // le sol : la carte du sol autour du jeu, ailleurs la couleur de ses sommets et la matière d'un sommet par
  // triangle (« flat » : entre l'herbe, 2, et le sous-bois, 8, pas de bandes des matières 3 à 7)
  const carte = { carteSol: { value: null }, zoneSol: { value: new THREE.Vector4(0, 0, 1, 0) }, tailleSol: { value: new THREE.Vector2(1, 1) } };
  // la canopée (balade.js, carteCanopee) : où tombent les feuilles et les pétales
  const canopee = { canopee: { value: null }, zoneCanopee: { value: new THREE.Vector4(0, 0, 1, 0) }, tailleCanopee: { value: new THREE.Vector2(1, 1) } };
  // l'ombre au pied des choses (balade.js, carteOmbreSol), et l'eau du lieu pour les reflets du soleil au fond
  const ombreSol = { ombreSol: { value: null }, zoneOmbre: { value: new THREE.Vector4(0, 0, 1, 0) }, tailleOmbre: { value: new THREE.Vector2(1, 1) } };
  const eauSol = { value: new THREE.Vector4(0, 0, 0, 0) };
  const sol = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: douce });
  // (le sable d'une dune, lieu.dunes : DUNES_GLSL)
  const dunes = { value: new THREE.Vector4(0, 0.7, 0.7, 0) };
  sol.onBeforeCompile = (s) => {
    ombreAttachee(s, true);
    Object.assign(s.uniforms, communs, carte, { saisons });
    eclairerParLampes(s, lampes, 1, doux ? { p: 'vMonde', n: 'vMondeN' } : null);
    Object.assign(s.uniforms, canopee, ombreSol, abri, { eauSol, dunes });
    if (vivant) Object.assign(s.uniforms, humide);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float motif;\nvarying float vMotif;\nvarying vec3 vMonde;\nvarying vec3 vMondeN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMotif = motif;\nvMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvMondeN = mat3(modelMatrix) * objectNormal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${doux ? '#define STYLE_DOUX\n' : ''}varying float vMotif;\nvarying vec3 vMonde;\nvarying vec3 vMondeN;${style.ombre ? '\nuniform float lueur;' : ''}${style.verdure ? '\nfloat coucheSol = 0.0;' : ''}${BRUIT_GLSL}${PEINDRE_GLSL}${PEINDRE_SOL_GLSL}${CARTE_SOL_GLSL}${ABRI_GLSL}${SOL_SAISON_GLSL}${CAUSTIQUES_GLSL}${OMBRE_SOL_GLSL}${DUNES_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float couche = floor(vMotif + 0.5);
          vec3 couleur;
          if (lireCarteSol(vMonde.xz, couleur, couche)) diffuseColor.rgb = couleur;
          ${style.herbe ? `// (le style doux : l'herbe plus claire et plus jaune, style.herbe)
          if (couche == ${MATIERES.herbe}.0) diffuseColor.rgb *= vec3(${style.herbe.map((v) => v.toFixed(3)).join(', ')});` : ''}
          ${style.solTeinte ? Object.entries(style.solTeinte).map(([m, t]) => `if (couche == ${MATIERES[m]}.0) diffuseColor.rgb *= vec3(${t.map((v) => v.toFixed(3)).join(', ')});`).join('\n          ') : ''}
          ${doux ? `// (la neige fraîche garde son relief : jamais tout à fait blanche)
          if (couche == ${MATIERES.neige}.0) diffuseColor.rgb = min(diffuseColor.rgb, vec3(0.8, 0.84, 0.93));` : ''}
          ${style.verdure ? 'coucheSol = couche;' : ''}
          // de grandes taches plus ou moins claires : la texture ne se voit pas se répéter
          ${doux ? `float tache = bruitLisse((vMonde.xz + vMonde.y * vec2(0.8, 0.5)) * 0.13); // (la hauteur en plus : sur une pente raide, les taches coulaient en longues traînées)
          // (la V4 : une pelouse a ses coins jaunis de soleil et ses coins frais ; et une épaisseur : son bord s'éclaire, et son ombre tombe sur le chemin)
          if (couche == ${MATIERES.herbe}.0) diffuseColor.rgb *= mix(vec3(0.82, 0.95, 0.92), vec3(1.16, 1.05, 0.98), tache) * mix(vec3(1.14, 1.09, 1.0), vec3(1.0), smoothstep(0.52, 0.72, bordSol));
          else diffuseColor.rgb *= (0.94 + 0.12 * tache) * mix(1.0, 0.66, presHerbe * (1.0 - smoothstep(0.5, 0.74, bordSol)));` : 'diffuseColor.rgb *= 0.94 + 0.12 * bruitLisse(vMonde.xz * 0.13);'}
          // (la normale lissée du terrain, pas celle de chaque triangle : pas de facettes)
          vec3 nl = normalize(vMondeN);
          vec3 peint = peindreSol(diffuseColor.rgb, couche, vMonde, nl);
          if (dunes.x > 0.5 && couche > 0.5 && couche < 1.5) peint = sableDunes(peint, vMonde, nl);
          diffuseColor.rgb = solSaison(peint, couche, vMonde, nl);
          ${doux ? 'if (saisons.z > 0.001) diffuseColor.rgb = min(diffuseColor.rgb, vec3(0.8, 0.84, 0.93) * (0.88 + 0.1 * tache));' : ''}
          diffuseColor.rgb *= lireOmbreSol(vMonde.xz);
          ${vivant ? 'diffuseColor.rgb = sableRive(solMouille(diffuseColor.rgb, couche, vMonde, nl), couche, vMonde);' : ''}
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += caustiques(vMonde);');
    // (le style doux, lieu.solPerce : un talus du terrain entre l'œil et le voyageur s'efface lui aussi en pointillés, plus haut que ses genoux ; les congères d'Iiyama lui cachaient les jambes, 2026-12-26.
    // Seulement où il le faut : un « discard » dans la matière du sol coûte cher à la puce d'un téléphone)
    if (doux) {
      Object.assign(s.uniforms, { coupeOeil: coupe.oeil, coupeCible: coupe.cible });
      s.fragmentShader = s.fragmentShader.replace('void main() {', `#ifdef SOL_PERCE
  uniform vec3 coupeOeil, coupeCible;
  float trame2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  void percerSol() {
    vec3 v = vMonde - coupeOeil, d = coupeCible - vec3(0.0, 0.35, 0.0) - coupeOeil;
    float L = max(length(d), 0.001), u = dot(v, d / L), r = length(v - u * d / L), R = mix(0.45, 1.05, clamp(u / L, 0.0, 1.0));
    float f = (1.0 - smoothstep(R * 0.65, R, r)) * step(0.0, u) * smoothstep(0.25, 0.5, vMonde.y - coupeCible.y + 0.95);
    if (f > trame2(0.5 * gl_FragCoord.xy) * 0.25 + trame2(gl_FragCoord.xy) + 0.02) discard;
  }
  #endif
void main() {
  #ifdef SOL_PERCE
    percerSol();
  #endif`);
    }
    // (le style doux : l'herbe à l'ombre, d'un vert plus froid, style.verdure)
    if (style.ombre) s.uniforms.lueur = lueur;
    // (le temps vivant : le sol mouillé, les flaques et ce qu'elles reflètent, vivant-glsl.js)
    if (vivant) s.fragmentShader = s.fragmentShader.replace('void main() {', `${HUMIDE_GLSL(MATIERES)}\nvoid main() {`).replace('#include <opaque_fragment>', 'outgoingLight = refletMouille(outgoingLight, vMonde);\n#include <opaque_fragment>');
    if (style.verdure) s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>${style.ombre ? OMBRE_BLEUE(style.ombre.sol) : ''}${doux ? `\nreflectedLight.indirectDiffuse *= mix(coucheSol == ${MATIERES.herbe}.0 ? ${VERDURE(style)} : vec3(1.0), vec3(1.45, 1.0, 0.86), petaleVu);` : `\nif (coucheSol == ${MATIERES.herbe}.0) reflectedLight.indirectDiffuse *= ${VERDURE(style)};`}`);
  };
  sol.customProgramCacheKey = () => (vivant ? 'sol-carte-vivant' : doux ? 'sol-carte-doux' : 'sol-carte');

  // Le trait : la « coque inversée » des modèles 3D (attribut contour), gonflée d'un nombre fixe de pixels à
  // l'écran (un peu moins au loin), d'une teinte plus sombre que la couleur de l'objet
  const brume = { couleur: { value: new THREE.Color(style.palette.horizon) }, debut: { value: 60 }, fin: { value: 900 } };
  const ecran = { value: new THREE.Vector2(1, 1) };
  const epaisseurs = { decor: { value: 1 }, perso: { value: 1 } };
  const creerTrait = (avecCoupe, epaisseur) => style.trait && new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexColors: true,
    uniforms: {
      epaisseur, ecran, teinte: { value: style.trait.teinte },
      brumeCouleur: brume.couleur, brumeDebut: brume.debut, brumeFin: brume.fin,
      ...(avecCoupe ? { ...uniformesCoupe(1.2, 0.2), ...vent, saisons } : {}),
    },
    vertexShader: `
      attribute vec3 contour;
      ${avecCoupe ? `attribute vec3 saison;${VENT_GLSL}${SAISONS_GLSL}${CHUTE_GLSL}` : ''}
      uniform float epaisseur;
      uniform vec2 ecran;
      varying vec3 vCouleur;
      varying float vDistance;
      varying float vFace;
      ${avecCoupe ? 'varying vec3 vCoupe;\nvarying vec3 vCoupeN;' : ''}
      void main() {
        // la coque gonfle le long des normales lissées, d'autant plus qu'elle est loin : toujours à peu près
        // « epaisseur » pixels (un peu moins au loin, où les traits se serrent)
        vec3 pos = position${avecCoupe ? ' + souffleObjet(position, saison);\n        if (tombee(saison)) pos = vec3(0.0)' : ''};
        // (un objet répété, InstancedMesh : les sièges du télésiège de Tottori)
        #ifdef USE_INSTANCING
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
        #else
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        #endif
        vFace = 0.0;
        if (dot(contour, contour) > 0.01) {
          #ifdef USE_INSTANCING
            vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * contour);
          #else
            vec3 n = normalize(normalMatrix * contour);
          #endif
          // la coque tournée à l'opposé de l'œil (vFace proche de 1) n'est jamais un contour : c'est le dedans
          // d'un objet vu de l'intérieur (le feuillage d'un arbre), ou ce qu'on voit derrière une face effacée
          vFace = dot(n, normalize(mv.xyz));
          float px = epaisseur * mix(1.0, 0.55, smoothstep(25.0, 140.0, -mv.z));
          mv.xyz += n * (px * 2.0 / (ecran.y * projectionMatrix[1][1])) * max(-mv.z, 0.0);
        }
        gl_Position = projectionMatrix * mv;
        vCouleur = ${avecCoupe ? 'feuillageSaison(color, saison.x, saison.z, saison.y, (modelMatrix * vec4(pos, 1.0)).xyz, false)' : 'color'};
        vDistance = -mv.z;
        ${avecCoupe ? 'vCoupe = (modelMatrix * vec4(pos, 1.0)).xyz;\nvCoupeN = dot(contour, contour) > 0.01 ? normalize(mat3(modelMatrix) * contour) : vec3(0.0);' : ''}
      }`,
    fragmentShader: `
      uniform float teinte;
      uniform vec3 brumeCouleur;
      uniform float brumeDebut, brumeFin;
      varying vec3 vCouleur;
      varying float vDistance;
      varying float vFace;
      ${avecCoupe ? COUPE_GLSL : ''}
      void main() {
        ${avecCoupe ? 'if (vFace > 0.7) discard;\ncoupe();' : ''}
        // une teinte bien plus sombre de la couleur (un peu bleuie)
        vec3 c = vCouleur * teinte * vec3(0.9, 0.94, 1.1);
        gl_FragColor = vec4(mix(c, brumeCouleur, smoothstep(brumeDebut, brumeFin, vDistance)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  /**
   * Ce qui brille sur un personnage (l'attribut saison des modèles : 8, « lumiere » : les yeux de Saya, la perle de
   * Fuwa, comme des lucioles) : un peu de jour, bien plus la nuit.
   */
  function lumierePerso(s) {
    s.uniforms.lueur = lueur;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 saison;\nvarying float vLumP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLumP = abs(saison.x - 8.0) < 0.5 ? 1.0 : 0.0;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLumP;\nuniform float lueur;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLumP * (0.35 + 0.9 * lueur);')
      .replace('#include <aomap_fragment>', LISERE_PERSO);
    // (un lieu vivant : ils passent à l'ombre avec le sol, comme sous un arbre ou derrière un mur au couchant. L'ombre se lit une fois par morceau du corps, un peu
    // plus haut vers le soleil : jamais la leur, ni de taches sur un visage)
    if (vivant) {
      s.uniforms.versSoleil = versSoleil;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 versSoleil;');
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 versSoleil;').replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex
        .replace('worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 )', 'vec4( modelMatrix[3].xyz + vec3(0.0, 0.5, 0.0) + versSoleil * (1.1 + 0.9 * versSoleil.y), 1.0 )'));
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] ) ) : 1.0;').replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', 'directLight.visible ? mix(0.74, 1.0, smoothstep(0.25, 0.6, versSoleil.y)) * ( 0.14 + 0.86 * getShadow( directionalShadowMap'));
    }
    // (le style doux : 0 dans l'alpha de l'image, la passe finale y pose un contour fin)
    if (style.rendu.contour) s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 0.0;');
  }
  /**
   * Un personnage qui se mouille (le joueur, Kon) : sous la ligne d'eau (ligne : en mètres au-dessus des pieds,
   * à la hauteur pied), ses couleurs foncent (mouille : 0 à 1), la peau un peu seulement (peau : sa couleur,
   * ou null).
   */
  const persoMouille = (peau = null) => {
    const u = { mouille: { value: 0 }, ligne: { value: 0 }, pied: { value: 0 }, peau: { value: new THREE.Color(peau || '#000000') }, avecPeau: { value: peau ? 1 : 0 } };
    const faire = () => {
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampePerso });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      eclairerParLampes(s, lampes, 0.5);
      lumierePerso(s);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vHauteur;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvHauteur = (modelMatrix * vec4(transformed, 1.0)).y;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHauteur;\nuniform float mouille, ligne, pied, avecPeau;\nuniform vec3 peau;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          {
            float w = mouille * (1.0 - smoothstep(ligne - 0.04, ligne + 0.04, vHauteur - pied));
            float p = avecPeau * (1.0 - smoothstep(0.03, 0.09, distance(diffuseColor.rgb, peau)));
            diffuseColor.rgb *= 1.0 - w * mix(0.52, 0.16, p);
          }`);
    };
    m.customProgramCacheKey = () => 'perso-mouille';
    return m;
    };
    return { materiel: faire(), materielPlie: faire(), ...u };
  };
  return {
    versSoleil, fleurDouce,
    aretes, focale, motifs,
    corps, corpsPerso, corpsPersoPlie, sol, trait: creerTrait(true, epaisseurs.decor), traitPerso: creerTrait(false, epaisseurs.perso),
    vivant, humide, allume,
    brume, coupe, cimes, ecran, epaisseurs, carte, canopee, ombreSol, abri, eauSol, dunes, details, vent, profondeur, ancreTrous, persoMouille, lueur, lampes, saisons,
  };
}

/**
 * Le rendu : la scène dans une image lissée (anticrénelage multi-échantillons), avec sa profondeur ; une
 * copie réduite au quart, faite du seul lointain (pour le flou, sans que le premier plan y bave) ; puis à
 * l'écran : le lointain flou, un peu plus de couleur, un soupçon de vignette.
 * echantillons : l'anticrénelage (0 : aucun) ; flou : false pour s'en passer.
 */
export function passeFinale(THREE, style, { echantillons = 4, flou = true, zInverse = false, creux = true } = {}) {
  const R = style.rendu;
  // (le style doux : l'ombre au creux des choses, rendu.creux, plus bas ; ?creux=0 pour s'en passer, ?creux=voir pour ne voir qu'elle)
  const K = (creux && R.creux) || null, voirCreux = creux === 'voir';
  const profondeur = new THREE.DepthTexture(1, 1, zInverse ? THREE.FloatType : THREE.UnsignedIntType);
  const image = new THREE.WebGLRenderTarget(1, 1, { samples: echantillons, depthTexture: profondeur });
  image.texture.colorSpace = THREE.SRGBColorSpace;
  const reduite = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const camera = new THREE.Camera();
  // (three.js la mettrait à la profondeur inversée à son premier rendu, en recalculant une projection qu'elle n'a pas)
  camera._reversedDepth = zInverse;
  const pres = { value: 0.1 }, loin = { value: 8000 }, debut = { value: R.flou.debut }, fin = { value: R.flou.fin };
  const texel = { value: new THREE.Vector2(1, 1) }, texelReduit = { value: new THREE.Vector2(1, 1) };
  const LINEAIRE = `
    uniform float pres, loin, debut, fin;
    ${zInverse ? `
    // (la profondeur inversée : 1 au plan proche, 0 au fond)
    float metres(float d) { return pres * loin / (d * (loin - pres) + pres); }
    bool leCiel(float d) { return d < 1e-7; }
    float laPlusProche(float a, float b) { return max(a, b); }` : `
    float metres(float d) { float z = d * 2.0 - 1.0; return 2.0 * pres * loin / (loin + pres - z * (loin - pres)); }
    bool leCiel(float d) { return d > 0.999999; }
    float laPlusProche(float a, float b) { return min(a, b); }`}
    float lointain(float d) {
      // le ciel (rien n'y est dessiné : la profondeur est restée au fond) reste net : les étoiles, les nuages
      if (leCiel(d)) return 0.0;
      return smoothstep(debut, fin, metres(d));
    }`;
  const PLUS_LOIN = zInverse ? 'min' : 'max';
  const SOMMET = `
    in vec3 position;
    out vec2 vUv;
    void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const passe = (fragmentShader, uniforms) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms, vertexShader: SOMMET, fragmentShader, depthTest: false, depthWrite: false,
    }));
    m.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    m.frustumCulled = false;
    const s = new THREE.Scene();
    s.add(m);
    return { scene: s, materiel: m.material };
  };
  // la copie réduite : quatre points (chacun la moyenne de quatre pixels), pesés par leur éloignement
  const reduction = passe(`
    precision highp float;
    uniform sampler2D image, profondeur;
    uniform vec2 texel;
    ${LINEAIRE}
    in vec2 vUv;
    out vec4 sortie;
    void main() {
      vec4 s = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        vec2 uv = vUv + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * texel;
        float w = lointain(texture(profondeur, uv).r);
        s += vec4(texture(image, uv).rgb * w, w);
      }
      sortie = s * 0.25;
    }`, { image: { value: image.texture }, profondeur: { value: profondeur }, texel, pres, loin, debut, fin });
  // la lueur (2026-10-24) : ce qui est très clair (les lanternes la nuit, les éclats du soleil sur l'eau, le soleil)
  // déborde en un halo doux. Une copie au quart des seules parties claires (au-delà d'un seuil, avec un genou doux),
  // floutée en deux passes (horizontale, verticale : un flou gaussien de neuf points lus en cinq), ajoutée à l'image.
  const lumA = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const lumB = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  // (le halo du style doux, rendu.halo : le seuil et la force, le jour puis la nuit ; sinon ceux d'origine)
  const H = R.halo || { seuil: [0.97, 0.55], force: [0.25, 0.82] };
  const seuil = { value: H.seuil[0] }, forceLueur = { value: H.force[0] };
  const clairs = passe(`
    precision highp float;
    uniform sampler2D image;
    uniform vec2 texel;
    uniform float seuil;
    in vec2 vUv;
    out vec4 sortie;
    void main() {
      vec3 s = vec3(0.0);
      float poids = 0.0;
      for (int i = 0; i < 4; i++) {
        vec3 c = texture(image, vUv + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * texel).rgb;
        float l = max(c.r, max(c.g, c.b));
        float g = clamp(l - seuil + 0.08, 0.0, 0.16);
        vec3 b = c * (max(l - seuil, 0.0) + g * g / 0.32) / max(l, 1e-4);
        // (une moyenne de Karis : chaque point compte d'autant moins qu'il est clair ; un petit point très clair, qui
        // apparaît et disparaît d'une image à l'autre, ne fait plus clignoter le halo, 2026-10-24)
        float w = 1.0 / (1.0 + max(b.r, max(b.g, b.b)));
        s += b * w;
        poids += w;
      }
      sortie = vec4(s / poids, 1.0);
    }`, { image: { value: image.texture }, texel, seuil });
  const sens = { value: new THREE.Vector2(1, 0) };
  const flouLueur = passe(`
    precision highp float;
    uniform sampler2D source;
    uniform vec2 sens;
    in vec2 vUv;
    out vec4 sortie;
    void main() {
      vec3 c = texture(source, vUv).rgb * 0.2270270;
      c += (texture(source, vUv + sens * 1.3846154).rgb + texture(source, vUv - sens * 1.3846154).rgb) * 0.3162162;
      c += (texture(source, vUv + sens * 3.2307692).rgb + texture(source, vUv - sens * 3.2307692).rgb) * 0.0702703;
      sortie = vec4(c, 1.0);
    }`, { source: { value: lumA.texture }, sens });
  /**
   * L'ombre au creux des choses (2026-12-01, le style doux, rendu.creux { rayon, force, teinte : ce qui reste de la lumière au plus creux, rouge, vert, bleu }) : là où deux surfaces se rejoignent — le
   * pied d'un mur, d'un tronc, d'un personnage, le dessous d'un avant-toit, l'entre-deux des touffes d'un arbre, un coin de pièce —, le ciel
   * éclaire moins : l'image s'y assombrit doucement. C'est ce qui détache les formes sans trait d'encre, comme l'ombre de contact des jeux
   * d'aujourd'hui. Tout se calcule d'après la profondeur de l'image, à la moitié de sa taille, en trois petites passes :
   * - la profondeur réduite : en mètres, la plus lointaine des quatre sous chaque pixel de la demi-image. Ce qui est plus fin que deux pixels
   *   (un brin d'herbe, un fil, un barreau au loin) n'y est pas : il ne ferait qu'un semis de points sombres, qui grésillerait dès que la
   *   caméra bouge (la règle du projet : aucun scintillement) ;
   * - l'ombre : la normale de la surface d'après ses voisins, puis huit points autour d'elle, dans un disque de « rayon » mètres (un dixième
   *   de la hauteur de l'écran au plus) : ceux qui dépassent de la surface, et sont près d'elle, la cachent au ciel. Le disque tourne d'un
   *   pixel à l'autre, seize façons dans chaque carré de 4 × 4 ;
   * - le flou : la moyenne de ce carré de 4 × 4 (la trame des seize façons s'y efface exactement), entre pixels de profondeurs proches
   *   seulement (l'ombre d'un fond ne bave pas sur ce qui passe devant).
   * La passe finale en assombrit l'image (teinte : un rien bleutée). Rien au-delà de 200 m, ni sur le ciel.
   */
  const demiImage = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
  const zReduit = K && new THREE.WebGLRenderTarget(1, 1, { ...demiImage, format: THREE.RedFormat });
  const creuxBrut = K && new THREE.WebGLRenderTarget(1, 1, { ...demiImage, format: THREE.RGFormat });
  const creuxDoux = K && new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, generateMipmaps: false });
  const texelDemi = { value: new THREE.Vector2(1, 1) }, demiChamp = { value: new THREE.Vector2(1, 1) };
  const reduireZ = K && passe(`
    precision highp float;
    uniform sampler2D profondeur;
    uniform vec2 texel;
    ${LINEAIRE}
    in vec2 vUv;
    out vec4 sortie;
    void main() {
      float d = ${PLUS_LOIN}(${PLUS_LOIN}(texture(profondeur, vUv + vec2(-0.5, -0.5) * texel).r, texture(profondeur, vUv + vec2(0.5, -0.5) * texel).r),
        ${PLUS_LOIN}(texture(profondeur, vUv + vec2(-0.5, 0.5) * texel).r, texture(profondeur, vUv + vec2(0.5, 0.5) * texel).r));
      sortie = vec4(leCiel(d) ? 9000.0 : metres(d), 0.0, 0.0, 1.0);
    }`, { profondeur: { value: profondeur }, texel, pres, loin, debut, fin });
  const ombrer = K && passe(`
    precision highp float;
    uniform sampler2D z;
    uniform vec2 texelDemi, demiChamp;
    uniform float rayon, force;
    in vec2 vUv;
    out vec4 sortie;
    // la place d'un pixel devant la caméra (x à droite, y en haut, z vers l'œil), d'après sa profondeur
    vec3 place(vec2 uv) { float d = texture(z, uv).r; return vec3((uv * 2.0 - 1.0) * demiChamp * d, -d); }
    void main() {
      float d0 = texture(z, vUv).r, a = 1.0;
      if (d0 < 200.0) {
        vec3 p = vec3((vUv * 2.0 - 1.0) * demiChamp * d0, -d0);
        // (de chaque côté, le voisin le plus proche en profondeur : au bord d'une chose, pas celui du fond)
        vec3 xp = place(vUv + vec2(texelDemi.x, 0.0)) - p, xm = p - place(vUv - vec2(texelDemi.x, 0.0));
        vec3 yp = place(vUv + vec2(0.0, texelDemi.y)) - p, ym = p - place(vUv - vec2(0.0, texelDemi.y));
        vec3 n = normalize(cross(abs(xp.z) < abs(xm.z) ? xp : xm, abs(yp.z) < abs(ym.z) ? yp : ym));
        vec2 r = rayon / (2.0 * d0 * demiChamp);
        r *= min(1.0, 0.1 / r.y);
        ivec2 q = ivec2(gl_FragCoord.xy) & 3;
        float tour = (float(((q.x * 4 + q.y) * 7) & 15) + 0.5) * 0.3927, s = 0.0;
        for (int i = 0; i < 8; i++) {
          float fi = float(i), angle = tour + fi * 2.39996;
          vec3 v = place(vUv + vec2(cos(angle), sin(angle)) * sqrt((fi + 0.5) / 8.0) * r) - p;
          float d2 = dot(v, v);
          s += max(0.0, dot(n, v) * inversesqrt(d2 + 1e-4) - 0.16) * max(0.0, 1.0 - d2 / (rayon * rayon * 2.2));
        }
        a = 1.0 - clamp(s * 0.125 * force, 0.0, 1.0) * (1.0 - smoothstep(120.0, 200.0, d0));
      }
      sortie = vec4(a, d0, 0.0, 1.0);
    }`, { z: { value: zReduit?.texture }, texelDemi, demiChamp, rayon: { value: K?.rayon }, force: { value: K?.force } });
  const adoucir = K && passe(`
    precision highp float;
    uniform sampler2D source;
    in vec2 vUv;
    out vec4 sortie;
    void main() {
      ivec2 ici = ivec2(gl_FragCoord.xy), bord = textureSize(source, 0) - 1;
      float z0 = texelFetch(source, ici, 0).g, s = 0.0, w = 0.0;
      for (int j = -2; j < 2; j++) for (int i = -2; i < 2; i++) {
        vec2 c = texelFetch(source, clamp(ici + ivec2(i, j), ivec2(0), bord), 0).rg;
        float k = max(0.0, 1.0 - abs(c.g - z0) / (0.05 * z0 + 0.2));
        s += c.r * k;
        w += k;
      }
      sortie = vec4(vec3(w > 0.0 ? s / w : 1.0), 1.0);
    }`, { source: { value: creuxBrut?.texture } });
  // la brume de la vallée (2026-10-24, Gokayama) : au loin, une nappe de brume posée au fond de la vallée (de bas à
  // haut, en mètres), d'où sortent les montagnes. La position de chaque pixel dans le monde vient de sa profondeur
  // (inverse de la projection et de la caméra).
  const vallee = {
    inverse: { value: new THREE.Matrix4() }, oeil: { value: new THREE.Vector3() },
    valleeBas: { value: 0 }, valleeHaut: { value: 1 }, valleeForce: { value: 0 }, valleeDebut: { value: 60 }, valleeCouleur: { value: new THREE.Color() },
  };
  const finale = passe(`
    precision highp float;
    uniform sampler2D image, profondeur, reduite, lueur;
    ${K ? 'uniform sampler2D creux;\n    uniform vec3 teinteCreux;' : ''}
    uniform vec2 texel, texelReduit, ecran;
    uniform float force, saturation, vignette, forceLueur;
    ${R.contour ? 'uniform float traitPerso, epaisseur;' : ''}
    uniform mat4 inverse;
    uniform vec3 oeil, valleeCouleur;
    uniform float valleeBas, valleeHaut, valleeForce, valleeDebut;
    ${LINEAIRE}
    in vec2 vUv;
    out vec4 sortie;
    void main() {
      ${R.contour ? 'vec4 c4 = texture(image, vUv);\n      vec3 c = c4.rgb;' : 'vec3 c = texture(image, vUv).rgb;'}
      float dp = texture(profondeur, vUv).r;
      ${R.contour ? `
      // le contour des personnages : ce pixel n'en est pas un (alpha 1), un voisin en est un (alpha 0), et il est devant lui ; ou bien c'en est un, et le voisin,
      // lui aussi un personnage, est nettement plus loin (un bras devant le corps, une tête devant l'autre)
      if (traitPerso > 0.0) {
        vec2 px = texel * epaisseur;
        vec4 A = vec4(texture(image, vUv + vec2(px.x, 0.0)).a, texture(image, vUv - vec2(px.x, 0.0)).a, texture(image, vUv + vec2(0.0, px.y)).a, texture(image, vUv - vec2(0.0, px.y)).a);
        float moins = min(min(A.x, A.y), min(A.z, A.w));
        if (moins < 0.6) {
          vec4 D = vec4(metres(texture(profondeur, vUv + vec2(px.x, 0.0)).r), metres(texture(profondeur, vUv - vec2(px.x, 0.0)).r), metres(texture(profondeur, vUv + vec2(0.0, px.y)).r), metres(texture(profondeur, vUv - vec2(0.0, px.y)).r));
          float ici = metres(dp), t = 0.0, proche = min(min(D.x, D.y), min(D.z, D.w));
          if (c4.a > 0.5) t = (1.0 - moins) * step(proche, ici - 0.02);
          else t = 0.8 * smoothstep(0.05, 0.12, ici - proche);
          t *= traitPerso * (1.0 - smoothstep(${R.contour.debut.toFixed(1)}, ${R.contour.fin.toFixed(1)}, min(ici, proche)));
          c *= mix(vec3(1.0), vec3(${R.contour.teinte.map((v) => v.toFixed(3)).join(', ')}), t);
        }
      }` : ''}
      // (au bord d'une chose proche, devant le lointain, le pixel mêle leurs deux couleurs mais n'a qu'une profondeur, souvent
      // celle du lointain : flouté ou embrumé comme lui, il se couvrait d'un trait clair, qui scintillait le long des troncs
      // fins, 2026-10-30, les Trente Bouddhas. Là où le flou ou la brume de la vallée commencent, on prend la plus proche des
      // profondeurs voisines)
      if (!leCiel(dp) && (force > 0.0 || valleeForce > 0.0) && metres(dp) > min(debut, valleeForce > 0.0 ? valleeDebut : debut)) {
        dp = laPlusProche(dp, laPlusProche(laPlusProche(texture(profondeur, vUv + vec2(texel.x, 0.0)).r, texture(profondeur, vUv - vec2(texel.x, 0.0)).r),
          laPlusProche(texture(profondeur, vUv + vec2(0.0, texel.y)).r, texture(profondeur, vUv - vec2(0.0, texel.y)).r)));
      }
      float f = force > 0.0 ? lointain(dp) * force : 0.0;
      if (f > 0.002) {
        vec4 b = texture(reduite, vUv + vec2(-0.7, -0.7) * texelReduit) + texture(reduite, vUv + vec2(0.7, -0.7) * texelReduit)
          + texture(reduite, vUv + vec2(-0.7, 0.7) * texelReduit) + texture(reduite, vUv + vec2(0.7, 0.7) * texelReduit);
        c = mix(c, b.rgb / max(b.a, 1e-4), f * smoothstep(0.0, 0.4, b.a));
      }
      if (valleeForce > 0.0 && !leCiel(dp)) {
        vec4 w = inverse * vec4(vUv * 2.0 - 1.0, ${zInverse ? 'dp' : 'dp * 2.0 - 1.0'}, 1.0);
        vec3 p = w.xyz / w.w;
        float d = distance(p, oeil);
        float m = valleeForce * smoothstep(valleeDebut, valleeDebut * 3.0, d) * (1.0 - smoothstep(valleeBas, valleeHaut, p.y));
        c = mix(c, valleeCouleur, clamp(m, 0.0, 1.0));
      }
      ${K ? '// (l\'ombre au creux des choses ; lue un demi-pixel de la demi-image plus loin : son flou de 4 × 4 penche d\'autant)\n      c *= mix(teinteCreux, vec3(1.0), texture(creux, vUv + texel).r);' : ''}
      if (forceLueur > 0.0) c += texture(lueur, vUv).rgb * forceLueur;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      ${style.doux ? '// (les couleurs déjà vives, l\'herbe au soleil, le sont à peine plus)\n      float vif = max(c.r, max(c.g, c.b));\n      vif = (vif - min(c.r, min(c.g, c.b))) / max(vif, 1e-4);\n      c = max(mix(vec3(l), c, 1.0 + (saturation - 1.0) * (1.25 - vif)), 0.0);' : 'c = max(mix(vec3(l), c, saturation), 0.0);'}
      vec2 v = vUv - 0.5;
      c *= 1.0 - vignette * smoothstep(0.45, 0.95, length(v * vec2(ecran.x / ecran.y, 1.0)) / 1.1);
      ${K && voirCreux ? 'c = vec3(texture(creux, vUv + texel).r); c *= c;' : ''}
      // en sRGB pour l'écran
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      sortie = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`, {
    image: { value: image.texture }, profondeur: { value: profondeur }, reduite: { value: reduite.texture },
    texel, texelReduit, ecran: { value: new THREE.Vector2(1, 1) }, force: { value: flou ? R.flou.force : 0 },
    saturation: { value: R.saturation }, vignette: { value: R.vignette }, pres, loin, debut, fin,
    lueur: { value: lumA.texture }, forceLueur, ...vallee, ...(R.contour ? { traitPerso: { value: R.contour.force }, epaisseur: { value: 1 } } : {}),
    ...(K ? { creux: { value: creuxDoux.texture }, teinteCreux: { value: new THREE.Vector3(...K.teinte) } } : {}),
  });
  const texelLueur = new THREE.Vector2(1, 1);
  // (la nuit, la lueur passe deux fois par le flou : plus large, plus douce)
  let valleeBase = 0, lueurNuit = 0;
  return {
    /** Le lointain flou commence à d mètres et l'est tout à fait à f (un lieu aux grandes vues dégagées : plus loin que le style). */
    reglerFlou(d, f) { debut.value = d; fin.value = f; },
    /** Le trait des personnages (qualite.js) : posé ou non. */
    trait(oui) { if (R.contour) finale.materiel.uniforms.traitPerso.value = oui ? R.contour.force : 0; },
    /** La taille de l'écran, en pixels réels. */
    dimensionner(l, h) {
      image.setSize(l, h);
      const lq = Math.max(1, Math.round(l / 4)), hq = Math.max(1, Math.round(h / 4));
      reduite.setSize(lq, hq);
      lumA.setSize(lq, hq);
      lumB.setSize(lq, hq);
      texel.value.set(1 / l, 1 / h);
      texelReduit.value.set(1 / reduite.width, 1 / reduite.height);
      // (le flou de la lueur : un pas d'un texel et demi du quart, la même largeur à l'écran quelle que soit sa taille)
      texelLueur.set(1.5 / lq, 1.5 / hq).multiplyScalar(Math.max(0.6, Math.min(1.6, h / 900)));
      finale.materiel.uniforms.ecran.value.set(l, h);
      if (R.contour) finale.materiel.uniforms.epaisseur.value = Math.max(0.75, h / 900);
      if (K) {
        const ld = Math.max(1, Math.round(l / 2)), hd = Math.max(1, Math.round(h / 2));
        zReduit.setSize(ld, hd);
        creuxBrut.setSize(ld, hd);
        creuxDoux.setSize(ld, hd);
        texelDemi.value.set(1 / ld, 1 / hd);
      }
    },
    /** La lueur selon la nuit (0 le jour : seuls les éclats et le soleil ; 1 la nuit : les lanternes, les fenêtres). */
    nuit(v) {
      // (2026-10-24 : plus douce la nuit, le propriétaire trouvait que la lueur des fenêtres scintillait ; avant, un seuil
      // de 0,5 et une force de 0,9)
      seuil.value = H.seuil[0] + (H.seuil[1] - H.seuil[0]) * v;
      forceLueur.value = H.force[0] + (H.force[1] - H.force[0]) * v;
      lueurNuit = v;
      // (la brume de la vallée, plus légère la nuit : elle noyait les fenêtres éclairées du village)
      vallee.valleeForce.value = valleeBase * (1 - 0.6 * v);
    },
    /** La brume de la vallée du lieu : { bas, haut, force, debut } (m), et sa couleur (un objet Color suivi : la brume). */
    vallee({ bas, haut, force, debut = 60 }, couleur) {
      vallee.valleeCouleur.value = couleur;
      vallee.valleeBas.value = bas;
      vallee.valleeHaut.value = haut;
      vallee.valleeForce.value = valleeBase = force;
      vallee.valleeDebut.value = debut;
    },
    /** Les matières d'une scène, compilées toutes ensemble pour la cible de l'image : une promesse, sans rien dessiner ni bloquer la page. */
    preparer(rendu, scene, cam) {
      const avant = rendu.getRenderTarget();
      rendu.setRenderTarget(image);
      try { return rendu.compileAsync(scene, cam); } finally { rendu.setRenderTarget(avant); }
    },
    rendre(rendu, scene, cam) {
      pres.value = cam.near;
      loin.value = cam.far;
      if (vallee.valleeForce.value > 0) {
        vallee.inverse.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
        vallee.oeil.value.setFromMatrixPosition(cam.matrixWorld);
      }
      rendu.setRenderTarget(image);
      rendu.render(scene, cam);
      if (flou) {
        rendu.setRenderTarget(reduite);
        rendu.render(reduction.scene, camera);
      }
      if (K) {
        // (le demi-champ de la caméra : ce que vaut un pas d'écran, en mètres, à un mètre d'elle)
        demiChamp.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5]);
        rendu.setRenderTarget(zReduit);
        rendu.render(reduireZ.scene, camera);
        rendu.setRenderTarget(creuxBrut);
        rendu.render(ombrer.scene, camera);
        rendu.setRenderTarget(creuxDoux);
        rendu.render(adoucir.scene, camera);
      }
      if (forceLueur.value > 0) {
        rendu.setRenderTarget(lumA);
        rendu.render(clairs.scene, camera);
        sens.value.set(texelLueur.x, 0);
        flouLueur.materiel.uniforms.source.value = lumA.texture;
        rendu.setRenderTarget(lumB);
        rendu.render(flouLueur.scene, camera);
        sens.value.set(0, texelLueur.y);
        flouLueur.materiel.uniforms.source.value = lumB.texture;
        rendu.setRenderTarget(lumA);
        rendu.render(flouLueur.scene, camera);
        if (lueurNuit > 0.3) {
          sens.value.set(texelLueur.x * 2.2, 0);
          flouLueur.materiel.uniforms.source.value = lumA.texture;
          rendu.setRenderTarget(lumB);
          rendu.render(flouLueur.scene, camera);
          sens.value.set(0, texelLueur.y * 2.2);
          flouLueur.materiel.uniforms.source.value = lumB.texture;
          rendu.setRenderTarget(lumA);
          rendu.render(flouLueur.scene, camera);
        }
      }
      rendu.setRenderTarget(null);
      rendu.render(finale.scene, camera);
    },
  };
}
