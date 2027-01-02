// ================================================================
//  La balade 3D : visiter un lieu du Japon avec un personnage vu de dos, comme dans un jeu vidéo, dans le
//  style des Pokémon (le rendu lisse de X et Y, boîte de dialogue, des gens à qui parler, des tampons à
//  collectionner dans un carnet). Un compagnon, choisi au début de chaque visite (Kon le renard d'Inari, Pon le
//  tanuki ou Chapu la loutre), suit le joueur et lui souffle des indices.
//  ZQSD ou WASD (les touches de la même place sur tous les claviers) ou les flèches : marcher ; Maj : courir ;
//  E, Espace ou Entrée : parler, lire (le bouton A) ; glisser : tourner la caméra ; molette : l'approcher ;
//  C : le carnet ; Échap : fermer. Sur téléphone, un joystick en bas à gauche et un bouton A en bas à droite.
//  On entend ses pas (selon le sol), le vent dans les arbres, la mer, les fumerolles (bruitage.js), et l'air du
//  lieu, composé pour la balade (musique.js) ; dans l'eau, on éclabousse et l'on ressort mouillé (effets.js) ;
//  à Itsukushima, des goélands tournent sur la baie et s'envolent quand on approche (mouettes.js) ; à Aogashima,
//  des grives, des lézards, des chats, des papillons et des milans (betes.js) ; à Gokayama (2026-10-23), des hérons dans
//  les rizières, des grenouilles, des libellules rouges, un chien, des lucioles la nuit ; à Himeji (2026-10-25), des
//  aigrettes sur les pelouses, des libellules, les carpes des douves ; à Takachiho (2026-10-25), les coqs et les poules
//  du sanctuaire, les carpes de l'étang, et une barque qu'on loue pour ramer jusque sous la cascade (piloter). Des
//  bancs où s'asseoir ; un passant
//  fait tomber la nuit et revenir le jour (les étoiles, les lanternes allumées, l'air de nuit : lueurs.js).
//  Tous les tampons d'un lieu font gagner une pièce de tenue (tenues.js) : on l'essaie dans la garde-robe, vu de face.
//  Chaque lieu cache un secret (2026-10-23 : les corbeaux sacrés d'Itsukushima, la boîte au trésor d'Aogashima ; les
//  lucioles des Heike de Gokayama ; la dixième assiette d'Okiku à Himeji ; le miroir du soleil à Takachiho) : il
//  donne un koban, la monnaie de Bunbuku, le marchand ambulant (tresors.js), qui vend des objets précieux : la danse des
//  fêtes, la traînée sous les pas, les accessoires du compagnon, les feux d'artifice (feux.js), des tenues entières,
//  l'appareil photo (photo.js), trois compagnons secrets et le calendrier magique (calendrier.js : les saisons).
//  ?lieu=itsukushima|aogashima|gokayama|himeji|takachiho|kinkakuji|beppu|motonosumi|sanjubutsu|udo|yakushima|tottori|tsubosaka|iiyama ; ?perso=garcon|fille ; ?compagnon=kon|pon|chapu ; ?langue=en|fr|ja ;
//  ?arrivee=bateau : on arrive au quai par le bateau d'un autre lieu (jeu.partir : sans le choix du compagnon) ;
//  ?photo=heros|perso : une image fixe (captures) ; ?demo : une partie jouée image par image (vidéos) ;
//  ?ciel=parchemin : un essai du style (styles.js) ; ?flou=0 : sans le flou du lointain ; ?aa=0 : sans anticrénelage.
// ================================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';
import { ateliers } from '../modeles3d.js';
import { outiller, coquille, creerRegistre, outilsMaillage, fabriqueDe, batir, solDuLieu, lointainsDuLieu, cartesDuDecor, cartesDesSemis, parMorceaux, feuillageAutour, lisible } from './chantier.js';
import { creerNuages } from './nuages.js';
import { enCarreaux, ranger } from './carreaux.js';
import { creerNiveaux } from './niveaux.js';
import { creerCaches, RANG } from './caches.js';
import { creerMiniCarte } from './mini-carte.js';
import { creerQualite, TEXTES as TEXTES_QUALITE } from './qualite.js';
import { lireReprise, surveillerImage } from './reprise.js';
import { MATIERES, preparerDetails } from './textures.js';
import { COUCHANT_GLSL, EAU_VIVANTE_GLSL } from './vivant-glsl.js';
import { creerStyle, matieresStyle, eclairerParLampes, LAMPES_GLSL, EAU_GLSL, passeFinale, rafale, VENT_GLSL, VITESSE_RAFALE, PENTE_NEIGE, QUART_ABRI, DIRECTIONS_NEIGE, VERDURE } from './styles.js';
import { creerHeros, creerPersonnage, creerCompagnon, COMPAGNONS, COMPAGNONS_SECRETS, creerDaim, creerMarchand } from './personnages.js';
import { fondre } from './allures.js';
import { BOUCHEE, COUP, DEBUT_REPAS, GESTE_DU_VERBE, GESTE_PRECIS, poigneesRames } from './postures.js';
import { creerEclat, creerProvisions } from './provisions.js';
import { creerPassant, avancerPassant, tourner, lisse, pointDuBanc, ASSIS } from './monde.js';
import { creerEtiquettes } from './etiquettes.js';
import { installerSumo, carnetSumo } from './sumo.js';
import { installerConcours, carnetConcours } from './concours.js';
import { installerTalents, carnetTalents } from './talents.js';
import { TEXTES, LANGUES, choisirLangue } from './textes.js';
import { creerDialogue } from './dialogue.js';
import { creerCarnet, dessinTampon, aLeTampon, ajouterTampon, lireTampons } from './carnet.js';
import { son } from './son.js';
import { creerBruitage } from './bruitage.js';
import { creerMouettes } from './mouettes.js';
import { creerBetes } from './betes.js';
import { creerMusique } from './musique.js';
import { creerEffets } from './effets.js';
import { creerLueurs } from './lueurs.js';
import { PIECES, PLACES, piece, recompense as recompenseDu, gagnee, lireTenue, ecrireTenue, nouvelles, marquerVue, icone } from './tenues.js';
import { SECRETS, SECRETS_EN_PLUS, ARTICLES, article, secretTrouve, trouverSecret, indiceVu, voirIndice, aAchete, acheter, koban, kobanTrouves, modeDev, kobanDev, remettreDev, dessinKoban, iconeArticle } from './tresors.js';
import { creerFeux } from './feux.js';
import { creerChutes, SAISONS } from './calendrier.js';
import { creerPhoto } from './photo.js';
import { POUR_PHOTO } from './expressions.js';
import { creerVisagesHabitants } from './visages.js';
import { carteTraversee, carteCourse, animerTraversee } from './traversee.js';
import { installerInkami, poserToiles, montrerTableau, quandSceau, TEXTES as TEXTES_INKAMI } from './inkami.js';
import { INFOS } from './lieux-infos.js';

// chaque lieu : { infos (noms, tampons, textes : sans rien construire), construire(ctx) }
// (EN_ESSAI : les lieux en cours, qu'on ne voit qu'en mode développeur, localStorage.modeDev = 'oui', celui de la carte ; le
// propriétaire, 2026-10-26 : « à chaque nouveau lieu tu les mettra en mode développeur avant de le mettre en ligne à tous le
// monde ». Pour un visiteur, rien n'en paraît : ni le carnet, ni la garde-robe, ni le panneau des balades de la carte (où mène
// le menu), et ?lieu= mène au lieu par défaut. Pour le sortir : l'ôter de EN_ESSAI, et ôter la classe dev de son lien dans
// app.js, BALADES_ESSAI)
// (Kinkaku-ji, en essai depuis le 2026-10-26, sorti le 2026-10-27 : « c'est bon tu peux le mettre en ligne pour tout le monde » ;
// Beppu, en essai depuis le 2026-10-27, sorti le 2026-10-28 : « tu peux mettre en ligne pour tout le monde » ; Motonosumi, en
// essai depuis le 2026-10-28, sorti le 2026-10-29 : « met en ligne Motonosumi pour tout le monde » ; les Trente Bouddhas, en
// essai depuis le 2026-10-29, sortis le 2026-10-30 : « envoie les trente Bouddhas pour tout le monde » ; Udo, en essai depuis le
// 2026-10-30, et Yakushima, en essai depuis le 2026-10-31, sortis le 2026-11-02 : « tu peux mettre en ligne Udo et Yakushima »)
// (les dunes de Tottori, en essai depuis le 2026-11-02, sorties le 2026-11-04 : « Tu peux mettre en ligne Tottori »)
// (Tsubosaka-dera, en essai depuis le 2026-11-05, sorti le 2026-11-12 : « Tu peux mettre en ligne pour tout le monde »)
// (la fête de la neige d'Iiyama, en essai depuis le 2026-11-20 : « Ok maintenant tu peux commencer à faire Iiyama Snow Festival en Balade » ;
// sortie le 2026-11-21 : « Tu peux mettre en ligne pour tout le monde »)
// (Dōgo Onsen et le sanctuaire Isaniwa, en essai depuis le 2026-12-07)
// (Nagoro, le village des épouvantails, en essai depuis le 2026-12-16 : « Tu peux faire une nouvelle balade qui sera Village des épouvantails de Nagoro »)
// (ces trois-là, sortis le 2026-12-31, avec le style doux, le Japon vivant et le rôle du compagnon : « On mettra tout en ligne en même temps »)
const EN_ESSAI = [];
// Sumi, le peintre d'Inkami, et ses tableaux (inkami.js) : en essai le 2026-11-19, en mode développeur seulement, comme le lien de la boutique posé
// le même jour sur la carte (la boutique inkami.art était encore fermée par son mot de passe) ; sorti le soir même pour tout le monde, la boutique
// ouverte et le peintre refait à l'image du propriétaire : « Ok, et dès que tu mettras en ligne, du coup, tu pourras mettre en ligne pour tout le
// monde directement. » (true : il repasse en mode développeur seulement, et un visiteur n'en voit ni n'en charge plus rien.)
const INKAMI_EN_ESSAI = false;
// (les îles où l'on n'arrive qu'en bateau : Yakushima, depuis Udo, une fois ses cinq tampons pris ; le propriétaire, le 2026-10-30 :
// « On peut pas débloquer Yakushima sans avoir fait ce lieu-là… à partir du moment où tu as pris le bateau… la petite icône visiter
// en 3D… elle apparaît ». Prendre le bateau (jeu.partir) écrit localStorage.baladeYakushima = 'oui', que lit aussi la carte, app.js)
const ILES = { yakushima: 'baladeYakushima' };
const ileOuverte = (id) => { try { return !ILES[id] || localStorage.getItem(ILES[id]) === 'oui'; } catch { return false; } };
/**
 * Le code du lieu où l'on part, demandé pendant la traversée (2026-12-23, la V2, « préchargement ciblé ») : seulement quand le voyageur est vraiment parti, un seul
 * lieu à la fois — un autre choix annule le précédent —, et rien si le téléphone économise ses données ou si l'image est réglée sur Économie.
 */
let prechargement = null;
function prechargerLieu(lieu) {
  prechargement?.abort();
  prechargement = null;
  if (navigator.connection?.saveData || paliers?.econome || !window.CODE_LIEUX?.[lieu]) return;
  const q = prechargement = new AbortController();
  (async () => { for (const f of window.CODE_LIEUX[lieu]) await (await fetch(f, { signal: q.signal, priority: 'low' })).arrayBuffer(); })().catch(() => { /* annulé, ou sans réseau : la page suivante le demandera */ });
}
/** Peut-on aller à ce lieu (en bateau) ? Pas s'il est en essai et qu'on n'est pas en mode développeur. */
const peutPartir = (id) => !EN_ESSAI.includes(id) || modeDev();
// (seulement ce que le carnet en montre ; le code d'un lieu, 40 à 170 Ko compressés, n'est chargé que lorsqu'on y va : juste après LIEU)
const LIEUX = Object.fromEntries(Object.entries(INFOS).filter(([id]) => (!EN_ESSAI.includes(id) || modeDev()) && ileOuverte(id)).map(([id, infos]) => [id, { infos }]));
const params = new URLSearchParams(location.search);
const PHOTO = params.get('photo');
const DEMO = params.has('demo');
const ARRIVEE = params.get('arrivee') === 'bateau';
const LIEU = LIEUX[params.get('lieu')] ? params.get('lieu') : 'itsukushima';
/** L'image s'est arrêtée en pleine promenade, on vient de rouvrir la page : où le voyageur en était (reprise.js), ou null. */
const REPRISE = lireReprise(LIEU);
// Les graphismes « doux » (2026-12-01 ; le propriétaire, avec sept captures : « j'aimerais que les graphismes se rapprochent le plus possible du
// jeu Pokémon Let's Go Pikachu… tout en gardant de bons FPS et une bonne fluidité ») : plus de trait d'encre, des formes lissées et peintes sans
// facettes, une lumière plus chaude aux ombres bleutées, l'ombre au creux des choses, un halo doux (styles.js, creerStyle({ doux }) : tout y est dit).
// En mode développeur seulement jusqu'au 2026-12-31 ; pour tout le monde depuis. ?style=encre : l'ancien style, pour comparer. (true : il repasse en mode
// développeur seulement ; index.html décide pareil de son côté, embaucher et CODE.enPlus : à changer ensemble)
const GRAPHISMES_EN_ESSAI = false;
// Le rôle du compagnon (role.js, 2026-12-13 ; le propriétaire : « une sorte de combat un peu à la Pokémon où tu utilises ton compagnon… », puis
// « la 1 ou la 2 en fonction du lieu, ça alterne… et on peut aussi rajouter les talents en balade ») : le sumo des compagnons (sumo.js), le
// concours de fête, les talents en balade. En mode développeur seulement jusqu'au 2026-12-31 ; pour tout le monde depuis (true : un visiteur n'en voit ni le
// cercle, ni le rival, ni la ligne du carnet ; index.html, embaucher : à changer ensemble).
const ROLE_EN_ESSAI = false;
const ROLE = !ROLE_EN_ESSAI || modeDev();
const DOUX = params.get('style') === 'doux' || (params.get('style') !== 'encre' && (!GRAPHISMES_EN_ESSAI || modeDev()));
// Un Japon vivant (2026-12-23, la V2 du propriétaire, instructions/Monde-vivant-V2) : l'heure, la météo, le sol mouillé, les habitants qui s'abritent, le
// compagnon attentif, une rencontre rare (vie.js). Dans le style doux, aux lieux de VIVANTS seulement ; ailleurs, rien n'en est chargé ni dessiné. En mode développeur
// seulement jusqu'au 2026-12-31. ?vie=non : sans (pour comparer) ; ?heure= &meteo= &vent= &rencontre= &graine= : pour les essais.
const VIVANT_EN_ESSAI = false;
const VIVANTS = ['itsukushima', 'aogashima', 'gokayama', 'himeji', 'takachiho', 'kinkakuji', 'beppu', 'motonosumi', 'sanjubutsu', 'udo', 'yakushima', 'tottori', 'tsubosaka', 'iiyama', 'dogo', 'isaniwa', 'nagoro'];
const VIVANT = DOUX && VIVANTS.includes(LIEU) && (!VIVANT_EN_ESSAI || modeDev()) && params.get('vie') !== 'non' && (!PHOTO || params.has('heure') || params.has('meteo'));
// Le chantier (chantier.js) : l'équipe d'ouvriers qui fabrique le décor de ce lieu, ou le relit ; index.html l'a déjà lancée. null : sans elle, tout se fait ici.
const CHANTIER = window.embaucher?.(LIEU, DOUX, ROLE, INKAMI_EN_ESSAI && !modeDev()) || null;
// (les textures peintes se dessinent à côté, pendant tout ce qui suit : textures.js)
const DETAILS = preparerDetails(DOUX);
// (index.html l'a déjà demandé, en même temps que ce fichier-ci ; un raté du réseau : on redemande une fois, sinon le mot d'excuse)
LIEUX[LIEU] = await import(`./${LIEU}.js`).catch(() => import(`./${LIEU}.js?encore`)).catch((e) => { console.warn(e); window.echecBalade?.(true); return new Promise(() => {}); });
// (ses sculptures faites dans Blender, s'il en a : sculptures.js ; un raté du réseau : ses anciennes formes)
if (DOUX) await LIEUX[LIEU].preparer?.().catch((e) => console.warn('sculptures', e));
const VIE = VIVANT ? await import('./vie.js').catch((e) => { console.warn('vie.js', e); return null; }) : null;
/** Les pièces de tenue qu'on voit : sans celles des lieux en essai, pour un visiteur ; les pièces d'hiver du calendrier de l'Avent de
 *  la carte (tenues.js, noel), seulement celles qu'il a ouvertes (toutes en mode développeur) : rien à chercher ici, ni après Noël. */
const PIECES_VUES = PIECES.filter((p) => (!p.lieu || LIEUX[p.lieu]) && (!p.noel || gagnee(p)));
// la lumière de la lanterne du calendrier, qui suit le voyageur qui la tient (lueurs.js : une lampe mobile, sans halo ; rangée sous le
// sol, y −500, quand on ne la tient pas ; sol : sa portée, 4,4 m, se calcule une fois, depuis là)
const LAMPE_LANTERNE = { x: 0, y: -500, z: 0, halo: 0, sol: -500.6, r: 4.2, c: '#ffb45e', mobile: true }, vLanterne = new THREE.Vector3();
const MARCHE = 3.4, COURSE = 6.6; // m/s
// au-delà, un passant n'a plus son trait d'encre (un ou deux pixels à cette distance) : six appels de dessin de moins
// chacun, ce qui compte quand on voit tout un village d'en haut (le belvédère de Gokayama)
const TRAIT_PASSANT = 60;
// (ce que voit la caméra, pour animer moins souvent un passant hors de l'écran ; 2,4 m : son ombre, ses bras levés, un objet qu'il porte)
const REGARD = new THREE.Vector3(), CHAMP = new THREE.Frustum(), MAT_CHAMP = new THREE.Matrix4(), BOULE_CHAMP = new THREE.Sphere(new THREE.Vector3(), 2.4);
// de même, le trait d'encre d'un morceau de décor dont la boîte est à plus de TRAIT_DECOR mètres de la caméra : la forêt et
// les falaises au loin (Takachiho, 2026-10-25 : depuis le pont, en regardant toute la gorge, leurs traits doublaient les
// triangles de l'image)
const TRAIT_DECOR = 75;
// le décor à deux niveaux de détail (atelier.niveau) : fin à moins de tant de mètres de la caméra (le bord de son morceau), léger au-delà
const MOTIFS = params.get('motifs')?.split(',').map(Number); // (?motifs=lo,hi,octaves,contraste : pour les essais)
const DETAIL_DECOR = [11, 26]; // (le style doux : selon la qualité de l'image, qualite.js)
/** Le style doux : l'écart permis aux versions légères, en pixels (niveaux.js) ; selon la qualité. ?ecart=0 : sans elles, pour les essais. */
const ECART = { v: 1, force: params.has('ecart') ? +params.get('ecart') : null };
// au-delà, un passant ne porte plus d'ombre (Takachiho, 2026-10-25)
const OMBRE_PASSANT = 28;
const $ = (s) => document.querySelector(s);

let langue = LANGUES.includes(params.get('langue')) ? params.get('langue') : choisirLangue();
const t = (cle) => TEXTES[langue][cle] ?? TEXTES.en[cle];
const memoire = {
  lire(cle) { try { return localStorage.getItem(cle); } catch { return null; } },
  ecrire(cle, v) { try { localStorage.setItem(cle, v); } catch { /* navigation privée */ } },
};
let sorte = ['garcon', 'fille'].includes(params.get('perso')) ? params.get('perso') : memoire.lire('baladePerso');
if (!['garcon', 'fille'].includes(sorte)) sorte = null;
// le compagnon : on le choisit au départ de chaque visite (le dernier choisi est proposé d'abord) ; ?compagnon= l'impose
// (sans le choix : pour les essais)
const TOUS_COMPAGNONS = [...COMPAGNONS, ...COMPAGNONS_SECRETS];
/** Les compagnons qu'on peut choisir : les trois de départ, et les secrets qu'on a achetés au marchand. */
const compagnonsDispo = () => TOUS_COMPAGNONS.filter((e) => COMPAGNONS.includes(e) || aAchete(e));
const COMPAGNON_IMPOSE = TOUS_COMPAGNONS.includes(params.get('compagnon'));
let espece = COMPAGNON_IMPOSE ? params.get('compagnon') : memoire.lire('baladeCompagnon');
if (!COMPAGNON_IMPOSE && !compagnonsDispo().includes(espece)) espece = null;

const toile = $('#jeu');
// l'anticrénelage se fait dans l'image de la scène (styles.js, passeFinale) ; sur un écran tactile, au plus
// 1,6 pixel réel par pixel CSS (un téléphone a souvent 3 : l'image serait 3,5 fois plus lourde pour presque rien)
// (la profondeur inversée, là où le navigateur la connaît, EXT_clip_control : sa précision reste la même de près comme de loin. Avec le plan proche à 10 cm et
// 24 bits, deux faces à moins de 2 mm l'une de l'autre scintillaient à 60 m, à moins de 6 mm à 100 m ; 2026-11-01. Sans elle : comme avant)
const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', reversedDepthBuffer: true });
// (les programmes de la carte graphique : ne pas relire après chacun s'il est bon, la relecture attend qu'il soit fini ; en essai local, on relit, pour voir les fautes)
rendu.debug.checkShaderErrors = location.hostname === 'localhost';
rendu.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.6 : 2));
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
// (le plan proche à 25 cm : sans la profondeur inversée, à 10 cm, la précision était 2,5 fois moindre ; rien ne s'y voit : le décor à moins de 42 cm de l'œil
// est effacé, matière du décor, coupe, et la caméra reste à 45 cm au moins du sol)
const camera = new THREE.PerspectiveCamera(48, 1, 0.25, 8000);

// ---------------------------------------------------------------- Le monde
let shamisenFait = false, derniereNoteShamisen = 0;
let M = null; // { style, ctx, mats, lieu, groupe, voyageurs, joueur, autre, compagnons, kon (le compagnon choisi), passants, daims, eau, ciel, soleil, finale, sauvage, cadre }
const etat = { x: 0, z: 0, y: 0, cap: 0, vitesse: 0, vx: 0, vz: 0, mode: 'depart' };
// le compagnon (nage : la loutre dans l'eau ; banc : sa place sur le banc où le voyageur est assis, à côté de lui)
const renard = { x: 0, z: 0, y: 0, cap: 0, vitesse: 0, nage: false, banc: null, cote: 1, placeLibre: true, verif: 0, essai: false, surPiste: false, bute: 0, tBute: 0, rx: 0, rz: 0 };
// où le joueur vient de marcher : un point tous les 30 cm, les 15 derniers mètres (tete : le dernier ; compte). Tout y est praticable : le compagnon la suit quand le
// chemin droit vers sa place est bouché (2026-11-02, Yakushima : « le compagnon, il reste coincé souvent »)
const PISTE = { n: 50, pas: 0.3, x: new Float32Array(50), z: new Float32Array(50), tete: 0, compte: 0 };
function majPiste() {
  const P = PISTE, lx = P.x[P.tete], lz = P.z[P.tete], d = P.compte ? Math.hypot(etat.x - lx, etat.z - lz) : Infinity;
  // (un saut : une scène, une échelle, une arrivée ; elle repart de là)
  if (d > 3) { P.compte = 1; P.x[P.tete] = etat.x; P.z[P.tete] = etat.z; return; }
  for (let k = 1; k * P.pas <= d; k++) {
    const f = (k * P.pas) / d;
    P.tete = (P.tete + 1) % P.n;
    P.x[P.tete] = lx + (etat.x - lx) * f;
    P.z[P.tete] = lz + (etat.z - lz) * f;
    P.compte = Math.min(P.n, P.compte + 1);
  }
}
/** Le point de la piste à s mètres derrière le joueur ([x, z]), ou null si elle est plus courte. */
function dansLaPiste(s) {
  const P = PISTE, i = Math.round(s / P.pas);
  if (i >= P.compte) return null;
  const k = (P.tete - i + P.n) % P.n;
  return [P.x[k], P.z[k]];
}
/** Où aller, le long de la piste, depuis x, z : le plus proche de ses points ; déjà dessus, 60 cm plus loin vers le joueur. [x, z, ce qui reste jusqu'au joueur]. */
function suiteDePiste(x, z) {
  const P = PISTE;
  let i0 = 0, m = Infinity;
  for (let i = 0; i < P.compte; i++) { const k = (P.tete - i + P.n) % P.n, e = (P.x[k] - x) ** 2 + (P.z[k] - z) ** 2; if (e < m) { m = e; i0 = i; } }
  const i = m < 0.36 ? Math.max(0, i0 - 2) : i0, k = (P.tete - i + P.n) % P.n;
  return [P.x[k], P.z[k], i * P.pas];
}
// la caméra voulue (le joueur la tourne) ; vue : celle qu'on a, rapprochée sous un toit ou devant un bâtiment
const cam = { lacet: 0, tangage: 0.24, distance: 6.4 };
/** De combien la caméra s'approche pendant une conversation (glisserVers). */
const PRES = 0.3;
const vue = { tangage: 0.24, distance: 6.4, leve: 0, parle: 0, avec: null, tour: 0, cote: 0, pres: 0, en: false, elan: 0 };
// Le nouveau cadre, au téléphone tenu droit (la V4, 2026-12-26 ; le propriétaire : « se rapprocher des rendus des planches », « avec la nouvelle caméra ») : le sol vide occupait près de la moitié de
// l'image et l'on ne voyait pas le ciel. La caméra descend et vise plus haut : le voyageur, de la même taille, est plus bas dans l'image ; les maisons, les arbres et le ciel prennent la place du sol.
// champ (degrés), distance (m), tangage (radians), haut (de combien de mètres elle vise au-dessus). Style doux, dans les lieux qui ont le leur (lieu.cadre) : le même
// partout remplissait la moitié de l'écran de ciel vide là où rien n'est haut. Le menu, en mode développeur, bascule de l'un à l'autre ; ?cadre=avant ou ?cadre=nouveau l'impose, ?cadre=68,5.6,0.16,1
// en essaie un.
const NOUVEAU_CADRE = { champ: 71, distance: 5.6, tangage: 0.13, haut: 1.25 };
// (large : la même idée sur un écran large, ordinateur ou téléphone couché ; lieu.cadre.large, sinon la caméra d'avant. ?cadre= : quatre nombres de plus)
const lireCadre = (v) => {
  const n = v?.split(',').map(Number), un = (k) => ({ champ: n[k], distance: n[k + 1], tangage: n[k + 2], haut: n[k + 3] });
  return (n?.length === 4 || n?.length === 8) && n.every(Number.isFinite) ? { ...un(0), ...(n.length === 8 ? { large: un(4) } : {}) } : v === 'nouveau' ? NOUVEAU_CADRE : null;
};
let cadreDuLieu = null, cadrePortrait = null; // (posés avec le lieu, construire)
const cadreVoulu = (v = params.get('cadre') || memoire.lire('baladeCadre')) => (!DOUX || v === 'avant' ? null : v && v !== 'nouveau' ? lireCadre(v) : cadreDuLieu ?? lireCadre(v));

async function construire() {
  outiller(THREE);
  const style = creerStyle({ ciel: params.get('ciel'), doux: DOUX });
  const P = style.palette;
  const mats = matieresStyle(THREE, style, { anisotropie: Math.min(8, rendu.capabilities.getMaxAnisotropy()), vivant: !!VIE, details: DETAILS, motifsSerres: !!LIEUX[LIEU].motifsSerres });
  const groupe = new THREE.Group();
  // Le chantier (chantier.js, la V3.1) : R, le registre du décor que les ouvriers fabriquent ou relisent à côté pendant qu'on pose ici le reste ; ce que la page
  // dessine elle-même (les mouettes, posées sur le décor) passe par ici.
  const R = creerRegistre({ mode: CHANTIER ? 'pose' : 'direct' }), ici = outilsMaillage(creerRegistre(), { doux: style.doux, fondre }), pose = outilsMaillage(R, { doux: style.doux, fondre });
  // (sortesNuit : les couleurs du lieu qui s'allument ou s'illuminent la nuit, styles.js)
  const atelier = fabriqueDe(THREE, ateliers, style, LIEUX[LIEU]), A = R.ateliersDe(atelier), maillage = pose.maillageDe(mats.corps, mats.trait, mats.profondeur, true, style.doux);
  const ctx = { THREE, atelier: A.atelier, P, peinture: style.peinture, maillage, apres: R.apres };
  const ctxPerso = { ...ctx, atelier: A.atelierPerso, doux: style.doux, maillage: pose.maillageDe(mats.corpsPerso, mats.traitPerso), maillagePliant: pose.maillagePliantDe(mats.corpsPersoPlie), maillageUni: pose.maillageUniDe(mats.corpsPersoPlie), brute: pose.brute, visages: [] };
  // le joueur et son compagnon se mouillent dans l'eau : chacun sa matière (les passants restent secs)
  const mouilleJoueur = mats.persoMouille(P.peau), mouilleKon = mats.persoMouille();
  const ctxJoueur = { ...ctx, doux: style.doux, maillage: pose.maillageDe(mouilleJoueur.materiel, mats.traitPerso), maillagePliant: pose.maillagePliantDe(mouilleJoueur.materielPlie) };
  const ctxKon = { ...ctx, doux: style.doux, maillage: pose.maillageDe(mouilleKon.materiel, mats.traitPerso), maillagePliant: pose.maillagePliantDe(mouilleKon.materielPlie), maillageUni: style.doux ? pose.maillageUniDe(mouilleKon.materielPlie) : null };
  const envRole = {
    get M() { return M; }, get jeu() { return jeu; }, get dialogue() { return dialogue; }, get renard() { return renard; },
    get espece() { return espece || 'kon'; }, get langue() { return langue; }, get etat() { return etat; },
    attendre: (ms) => attendre(ms), panDe: (x, z) => panDe(x, z), nomCompagnon: (e) => tcDe(e, 'nom'), koban: (id, ruban, phrase) => gagnerKoban(id, ruban, phrase),
  };
  const { lieu, inkami, role } = batir({
    module: LIEUX[LIEU], ctx, ctxPerso, peintre: params.get('peintre'), sansPeintre: INKAMI_EN_ESSAI && !modeDev(), inkami: installerInkami,
    actionsInkami: { parler: () => parlerPeintre(), regarder: (id) => regarderTableau(id) }, roles: ROLE ? { sumo: installerSumo, concours: installerConcours, talents: installerTalents } : null, envRole,
  });
  R.compter('lieu', R.n);
  // le vent du lieu : d'où il pousse, sa force
  mats.vent.ventDir.value.set(...(lieu.vent?.dir || [0.6, 0.8])).normalize();
  mats.vent.ventForce.value = lieu.vent?.force ?? 1;
  // (decor : leurs corps, pour savoir ce qui cacherait le voyageur à une caméra posée devant lui : cadrerDeFace ; un
  // décor du dedans, o.dedans : [x0, x1, z0, z1], n'est dessiné que la caméra dans ce rectangle : on ne le voit pas de
  // dehors, le dedans d'un donjon ; [x0, x1, z0, z1, y0, y1] : et entre ces deux hauteurs, un étage)
  // (niveaux : quelle version de chaque morceau on dessine, fine de près, légère au loin ; niveaux.js)
  const decor = [], decorsDedans = [], traitsDecor = [], niveaux = creerNiveaux(style.doux);
  R.ouvrir('objets');
  const poses = lieu.objets.map((o) => [o, maillage(o.fin, o.ombre, o.trait !== false)]);
  R.compter('objets', R.n);
  // les personnages portent leur ombre mais n'en reçoivent pas : pas de taches sur les visages
  const sansOmbreRecue = (o) => o.traverse((m) => { m.receiveShadow = false; });
  const passants = lieu.passants.map((p, iP) => {
    R.ouvrir(`passants ${iP}`);
    const perso = creerPersonnage(ctxPerso, p.tenue);
    groupe.add(perso.objet);
    sansOmbreRecue(perso.objet);
    const etatP = creerPassant(p);
    // (etage : le plancher où il se tient, un étage où l'on monte : sans, on cherche le sol)
    etatP.y = p.assis != null ? p.assis - etatP.hanche : lieu.monde.hauteur(p.x, p.z, p.etage);
    if (p.assis != null) perso.asseoir(true);
    const traits = [];
    perso.objet.traverse((q) => { if (q.material === mats.traitPerso) traits.push(q); });
    return { ...p, perso, etat: etatP, traits, loin: false };
  });
  R.compter('passants', lieu.passants.length);
  const [garcon, fille] = ['garcon', 'fille'].map((q, i) => { R.ouvrir(`voyageurs ${i}`); return creerHeros(ctxJoueur, q); }), voyageurs = { garcon, fille };
  // les trois compagnons (un seul se montre, sauf au moment de choisir) ; Pon se tambourine le ventre : on l'entend
  const tambour = () => M.bruitage.tambour({ pan: panDe(renard.x, renard.z), force: 1 / (1 + Math.max(0, Math.hypot(renard.x - camera.position.x, renard.z - camera.position.z) - 4) * 0.25) });
  const compagnons = Object.fromEntries(TOUS_COMPAGNONS.map((e, i) => { R.ouvrir(`voyageurs ${i + 2}`); return [e, creerCompagnon(ctxKon, e, { tambour })]; }));
  for (const v of [voyageurs.garcon, voyageurs.fille, ...Object.values(compagnons)]) { groupe.add(v.objet); sansOmbreRecue(v.objet); }
  // le sol, l'herbe : un ouvrier s'en charge (avant ce que le jeu ajoute aux obstacles du lieu : ses daims, son marchand)
  const coquilleDe = (serie) => { R.ouvrir(serie); return R.piece(coquille()); };
  const sol = CHANTIER ? { fin: coquilleDe('sol') } : solDuLieu(lieu, style);
  sol.grand = CHANTIER ? coquilleDe('lointains') : lointainsDuLieu(lieu, style);
  // les textes des plaques et des enseignes (le nom du tunnel…)
  const etiquettes = lieu.etiquettes?.length && params.get('etiquettes') !== '0' ? creerEtiquettes(THREE, lieu.etiquettes, { anisotropie: Math.min(8, rendu.capabilities.getMaxAnisotropy()) }) : null;
  if (etiquettes) groupe.add(etiquettes);
  // (l'enseigne du peintre d'Inkami : son sceau est une image, qui peut arriver après ce premier dessin)
  if (etiquettes && inkami) quandSceau(etiquettes.userData.redessiner);
  // (un lieu dont une étiquette change en chemin, le tableau de la classe de Nagoro : il change son texte, puis il redessine)
  if (etiquettes) lieu.redessiner = etiquettes.userData.redessiner;
  // (les images des tableaux, sur leurs toiles)
  const toiles = inkami && poserToiles(THREE, inkami.toiles, { anisotropie: Math.min(8, rendu.capabilities.getMaxAnisotropy()), nom: tableauDe, pret: (t) => rendu.initTexture(t) });
  if (toiles) groupe.add(toiles.groupe);
  // (les reflets du soleil au fond de l'eau : jusqu'au niveau de la mer ou de la rivière)
  mats.versSoleil.value.set(...lieu.soleil).normalize();
  mats.fleurDouce.value = lieu.fleurDouce ?? 0;
  cadreDuLieu = lieu.cadre ?? null; cadrePortrait = cadreVoulu();
  mats.eauSol.value.set(lieu.eau?.niveau || 0, lieu.eau ? 1 : 0, 0, 0);
  // (le sable d'une dune : ses rides, styles.js, sableDunes ; le sens du vent qui les dessine)
  if (lieu.dunes) mats.dunes.value.set(1, ...lieu.dunes.vent, 0);
  if (DOUX && lieu.solPerce) mats.sol.defines = { ...mats.sol.defines, SOL_PERCE: 1 }; // (un talus devant le voyageur s'efface, styles.js ; Iiyama)
  const ciel = creerCiel(P, lieu.soleil);
  const eau = lieu.eau ? creerEau(lieu, P, mats.lampes, ciel) : null;
  // l'eau qui coule (un ruisseau : lieu.courants, des rubans le long de son lit) ; l'eau calme (les rizières)
  const courants = (lieu.courants || []).map((g) => creerEauCourante(g, P, mats.lampes, lieu, ciel));
  // (l'eau des fontaines sculptées : une seule forme pour tout le lieu, fontaines.js, 2026-12-31)
  for (const g of lieu.fontaines || []) courants.push(creerEauFontaines(g, P, mats.lampes, lieu, ciel));
  // (le miroir d'une eau calme : le vrai reflet du décor, lieu.miroir, le Pavillon d'or)
  const miroir = lieu.miroir && lieu.eauxCalmes?.length ? creerMiroir(lieu.miroir) : null;
  if (lieu.eauxCalmes?.length) courants.push(creerEauxCalmes(lieu, mats.lampes, ciel, miroir));
  // les cascades (Takachiho) : leur voile, leur écume, un arc-en-ciel (leurs uniformes : comme l'eau qui coule)
  // (voile: false : seulement son bruit ; l'eau glisse sur une dalle, c'est le ruban de la rivière : Yakushima, 2026-10-31)
  for (const c of lieu.cascades || []) if (c.voile !== false) courants.push(...creerCascade(c, P, mats.lampes, lieu, ciel));
  for (const c of courants) groupe.add(c);
  const etoiles = creerEtoiles();
  ciel.add(etoiles);
  groupe.add(ciel);
  if (eau) groupe.add(eau);
  const vapeurs = creerVapeurs(lieu);
  if (vapeurs) groupe.add(vapeurs);
  const rais = creerRais(lieu);
  if (rais) groupe.add(rais);
  const brume = lieu.brume || [70, 1500];
  // (lieu.jour : la lumière et les couleurs du ciel d'un lieu à lui, le jour ; 2026-10-29, les Trente Bouddhas : une forêt
  // de cèdres dans la brume, plus sombre et plus fraîche que le soleil des autres lieux ; la nuit part d'elles)
  const jour = { lumiere: { ...style.lumiere, ...lieu.jour?.lumiere }, cielHaut: lieu.jour?.cielHaut ?? style.ciel?.haut ?? P.cielHaut, horizon: lieu.jour?.horizon ?? style.ciel?.horizon ?? P.horizon };
  scene.fog = new THREE.Fog(jour.horizon, ...brume);
  mats.brume.couleur.value.set(jour.horizon);
  [mats.brume.debut.value, mats.brume.fin.value] = brume;
  ciel.material.uniforms.haut.value.set(jour.cielHaut);
  ciel.material.uniforms.horizon.value.set(jour.horizon);
  // (le style doux : de gros nuages blancs, nuages.js ; aucun dans un ciel gris ou brumeux : on le voit à sa couleur)
  const bleu = style.doux ? new THREE.Color(jour.cielHaut) : null, clarte = bleu ? Math.min(1, Math.max(0, ((bleu.b - bleu.r) - 0.22) / 0.2)) : 0;
  const nuages = clarte > 0.05 ? creerNuages(THREE, clarte * (lieu.nuages ?? 1)) : null;
  if (nuages) { ciel.add(nuages); nuages.position.y = lieu.nuagesLeve ?? 0; } // (lieu.nuagesLeve : au fond d'une vallée, les montagnes les cachaient ; plus haut dans le ciel)

  // la lumière : le ciel (bleuté) et le sol éclairent les ombres ; le soleil porte les ombres autour du joueur
  const L = jour.lumiere;
  const hemi = new THREE.HemisphereLight(L.ciel, L.sol, L.ambiance);
  groupe.add(hemi);
  const soleil = new THREE.DirectionalLight(L.soleil, L.force);
  soleil.castShadow = true;
  // (sur un téléphone, une carte d'ombres moins fine : deux fois moins de travail ; les bords adoucis le cachent)
  soleil.shadow.mapSize.setScalar(tactile ? 1024 : 2048);
  Object.assign(soleil.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 300 });
  reglerBiais(soleil.shadow); // (le style doux le règle de nouveau à chaque qualité)
  soleil.shadow.radius = 2;
  groupe.add(soleil, soleil.target);

  const daims = lieu.daims.map((d, i) => {
    R.ouvrir(`daims ${i}`);
    const b = creerDaim({ ...ctx, doux: style.doux, maillageUni: style.doux ? ctxPerso.maillageUni : null }, d.male, [0, 0.95, 0.5, 0.25, 0.7][i] ?? i * 0.37);
    b.objet.position.set(d.x, lieu.monde.hauteur(d.x, d.z), d.z);
    b.objet.rotation.y = d.cap;
    // (taille : les cerfs de Yakushima sont plus petits, 2026-10-31)
    if (d.taille) b.objet.scale.setScalar(d.taille);
    groupe.add(b.objet);
    lieu.monde.cercle(d.x, d.z, 0.7 * (d.taille ?? 1));
    // couche : 0 debout, 1 couché (la nuit) ; chacun se couche à sa vitesse
    return { ...d, b, couche: 0, vitesseCouche: 0.3 + 0.35 * ((i * 0.618) % 1) };
  });
  // les bêtes (Aogashima)
  R.ouvrir('betes');
  const betes = lieu.betes ? creerBetes({ ...ctx, doux: style.doux }, { monde: lieu.monde, ...lieu.betes }) : null;
  if (betes) groupe.add(betes.groupe);
  const effets = creerEffets(THREE);
  groupe.add(effets.groupe);
  // la barque qu'on loue (Takachiho, 2026-10-25) : amarrée au ponton tant qu'on ne monte pas dedans ; ses deux rames, qui
  // pivotent sur leurs tolets
  let barque = null;
  R.ouvrir('barque');
  if (lieu.barque) {
    const B = lieu.barque, objet = new THREE.Group();
    objet.add(maillage(B.coque(ctx.atelier()).fin(0, true)));
    // (B.masque : ce qui empêche l'eau de se dessiner dans la barque, 2026-10-26)
    if (B.masque) objet.add(B.masque());
    // (amarrée, ses rames sont rangées dedans : B.rangerRame ; avant le 2026-10-26, elles sortaient de 1,6 m sur les côtés,
    // et celle du côté du ponton passait au travers)
    const rames = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * B.tolet[0], B.tolet[1], B.tolet[2]);
      p.rotation.order = 'YXZ';
      B.rangerRame?.(p, s);
      p.add(maillage(B.rame(ctx.atelier(), s).fin(0, false)));
      objet.add(p);
      return p;
    });
    objet.position.set(B.quai.x, B.niveau, B.quai.z);
    objet.rotation.y = B.quai.cap;
    groupe.add(objet);
    barque = { objet, rames, x: B.quai.x, z: B.quai.z, cap: B.quai.cap, v: 0, w: 0, phase: 0, rame: 0, actif: false, arrose: 0, cascade: false };
  }
  // les halos et les flaques de lumière des lanternes, la nuit
  const lueurs = creerLueurs(THREE, [...(lieu.lumieres || []), LAMPE_LANTERNE], mats.lampes);
  groupe.add(lueurs.groupe);
  // ce que le lieu anime (son secret : les corbeaux, la porte de bambous, la boîte enterrée)
  for (const a of lieu.animes || []) groupe.add(a.objet);
  // Bunbuku, le marchand ambulant, s'il passe par ce lieu ; on lui parle (la boutique)
  let marchand = null;
  R.ouvrir('marchand');
  if (lieu.marchand) {
    const q = lieu.marchand;
    marchand = { ...q, y: lieu.monde.hauteur(q.x, q.z), perso: creerMarchand(ctxPerso), capVoulu: q.cap, traits: [], loin: false };
    marchand.perso.objet.position.set(q.x, marchand.y, q.z);
    marchand.perso.objet.rotation.y = q.cap;
    groupe.add(marchand.perso.objet);
    sansOmbreRecue(marchand.perso.objet);
    // (ses traits d'encre : loin de la caméra, on ne les dessine plus, comme ceux des passants)
    marchand.perso.objet.traverse((m) => { if (m.material === mats.traitPerso) marchand.traits.push(m); });
    lieu.monde.cercle(q.x, q.z, 0.62);
    lieu.interactions.push({ id: 'marchand', x: q.x, z: q.z, y: marchand.y, rayon: 2.2, haut: 1.75, verbe: 'parler', action: () => parlerMarchand() });
  }
  // les feux d'artifice ; ce qui tombe du ciel selon la saison (le calendrier magique)
  const feux = creerFeux(THREE);
  groupe.add(feux.groupe);
  const chutes = creerChutes(THREE, mats.abri, DOUX ? mats.canopee : null);
  groupe.add(chutes.groupe);
  scene.add(groupe);
  // (la scène et son groupe ne bougent pas : sinon, leur matrice recalculée à chaque image forçait celles de tous les objets,
  // même du décor immobile)
  scene.matrixAutoUpdate = groupe.matrixAutoUpdate = false;
  const finale = passeFinale(THREE, style, { zInverse: rendu.capabilities.reversedDepthBuffer, echantillons: +(params.get('aa') ?? 4), flou: params.get('flou') !== '0', creux: params.get('creux') === 'voir' ? 'voir' : params.get('creux') !== '0' });
  // Toutes les coquilles sont posées : ce qui suit se dessine sur place. (M se complète après la livraison : la carte du sol, l'herbe, les mouettes)
  R.fermer();
  M = {
    carte: null, effets, lueurs, betes, mouilleJoueur, mouilleKon, feuillage: null, bruitage: creerBruitage({ oiseaux: lieu.oiseaux || [], ambiances: lieu.ambiances || [], betes: [...(lieu.betes?.chats?.length ? ['miaou', 'ronron'] : []), ...(lieu.betes?.chiens?.length ? ['ouaf'] : [])], extras: lieu.sons || [] }), musique: creerMusique(lieu.id), focale: 800,
    marchand, feux, chutes, barque, miroir, role, sac: new Set(), trace: null, saison: 'ete', flash: { v: 0, c: new THREE.Color() }, hemiBase: { intensite: 0, couleur: new THREE.Color() },
    style, jour, ctx, ctxPerso, provisions: null, eclat: null, unir: style.doux ? ctxPerso.maillageUni : null, mats, lieu, groupe, decor, decorsDedans, traitsDecor, niveaux, voyageurs, compagnons, kon: null, cadre: null, passants, daims, mouettes: null, eau, courants, ciel, nuages, soleil, hemi, etoiles, vapeurs, rais, touffes: null, finale, cible: null, sauvage: null, nuit: { v: 0, cible: 0, fin: null } };
  // les trois habitants les plus proches ont un visage vivant (visages.js ; le style doux ; ?visages=non : sans, pour comparer)
  if (style.doux && params.get('visages') !== 'non') {
    for (const p of passants) if (p.perso.visage) p.perso.visage.id = p.id;
    M.visages = creerVisagesHabitants(THREE, { gens: ctxPerso.visages, materiel: mats.corpsPersoPlie });
  }
  // (lieu.flou : [début, fin] du lointain flou, en mètres ; 2026-10-29, Motonosumi : « le fond est un peu flou », ses falaises
  // à 50–150 m)
  if (lieu.flou) M.finale.reglerFlou(...lieu.flou);
  M.toiles = toiles;
  // (un téléphone tenu couché : la boîte de texte tout en bas, entre la manette et le bouton A ; à l'essai à Nagoro, 2026-12-16 : au-dessus des
  // boutons, elle cachait le milieu de l'écran, donc ce qu'on regardait)
  document.body.classList.toggle('boite-basse', !!lieu.boiteBasse);
  choisirVoyageur(sorte || 'garcon');
  choisirCompagnon(espece || 'kon');
  // (devant un miroir, après le calque des traits d'encre, plus bas)
  const vetir = () => { for (const s of ['garcon', 'fille']) habiller(s); };
  if (!miroir) vetir();
  // la saison du calendrier magique (s'il est à nous), gardée d'une visite à l'autre ; ou celle du lieu, s'il a la sienne pour toujours
  // (lieu.saison, 2026-11-20 : la fête de la neige d'Iiyama, en hiver quoi qu'on ait choisi ailleurs, et ce qu'on avait choisi reste noté pour les
  // autres lieux. saisonFixe : le calendrier magique n'y peut rien, et le menu le dit ; sans elle (Nagoro), il change la saison le temps de la
  // visite. 2026-12-30, le propriétaire : « on peut pas utiliser le calendrier des saisons sur téléphone » : il était à Nagoro, où la ligne « Saison »
  // disparaissait du menu sans un mot)
  if (lieu.saison) changerSaison(lieu.saison, { tout: true, noter: false });
  else if (aAchete('calendrier')) changerSaison(memoire.lire('baladeSaison') || 'ete', { tout: true });
  // (le temps vivant : la saison du monde, qui passe tous les trois jours joués ; le calendrier magique garde le dernier mot, sauf chez un lieu à saison fixe)
  if (VIE && !lieu.saison && !(aAchete('calendrier') && memoire.lire('baladeSaison'))) { const q = VIE.saisonDuMonde(memoire, LIEU); if (q) changerSaison(q, { tout: true, noter: false }); }
  M.hemiBase.intensite = hemi.intensity;
  M.hemiBase.couleur.copy(hemi.color);
  const terre = style.doux ? new THREE.Group() : groupe, terres = [];
  for (const g of [sol.grand, sol.fin]) { const q = new THREE.Mesh(g, mats.sol); q.receiveShadow = true; terre.add(q); terres.push(q); }
  if (style.doux) { terre.matrixAutoUpdate = false; groupe.add(terre); }
  dimensionner();
  // Le décor arrive des ouvriers, et chaque coquille se remplit : tout est là avant la première image, rien ne surgit devant le voyageur
  let recu = [];
  if (CHANTIER) {
    // (le temps de voir s'ils ont fini : au retour, le décor gardé est déjà là)
    await new Promise((r) => setTimeout(r));
    M.matieres = repeter(finale, creerTouffes({ carres: [1], matrices: new Float32Array(16), couleurs: new Float32Array(3), sols: new Float32Array(3) }, mats, style).groupe);
    CHANTIER.guetter();
    recu = await CHANTIER.livraison;
    R.livrer(recu);
    sol.carte = lisible(R.tableaux.carte); sol.touffes = R.tableaux.touffes;
  }
  // (le style doux : le sol et les grands morceaux du décor en carreaux, pour ne dessiner que ceux qui se voient ; carreaux.js. entiers : le décor d'avant ce découpage, pour qui le lit)
  const entiers = [];
  // (caches : ce qui est derrière une maison ou une colline ne se dessine pas ; caches.js. ?caches=non : sans, pour les essais)
  const caches = M.caches = style.doux && !PHOTO && params.get('caches') !== 'non' ? creerCaches(rendu, groupe) : null;
  for (const q of terres) for (const c of enCarreaux(THREE, q)) { niveaux.fixe(c); caches?.fixe(c); }
  for (const [o, m] of poses) {
    // (l'enduit du dedans d'une boutique : aucune ombre du dehors n'y tombe ; udo.js, doublure)
    if (o.recoit === false) m.traverse((q) => { q.receiveShadow = false; });
    m.position.set(o.x, o.y, o.z);
    m.rotation.y = o.ry;
    // (le décor ne bouge jamais : sa matrice est calculée une fois, pas à chaque image ; Takachiho, 2026-10-25)
    m.updateMatrix();
    m.matrixAutoUpdate = false;
    for (const c of m.children) { c.updateMatrix(); c.matrixAutoUpdate = false; }
    groupe.add(m);
    const [entier, traitDecor] = m.children, { paliers: siens, carreaux } = entier.geometry.userData, detail = !!(siens || carreaux?.[0].paliers);
    m.updateWorldMatrix(true, true); // (sa vraie place, avant de le mesurer)
    entiers.push(style.doux ? { geometry: entier.geometry, matrixWorld: entier.matrixWorld.clone(), updateWorldMatrix() {} } : entier);
    // (le niveau de détail d'un carreau se choisit d'après la boîte du morceau entier : rien ne change à l'écran)
    const boite = detail || traitDecor ? new THREE.Box3().setFromObject(entier) : null;
    for (const c of enCarreaux(THREE, entier)) {
      decor.push(c);
      niveaux.fixe(c, { paliers: c.geometry.userData.paliers, boite });
      caches?.fixe(c);
    }
    // (et sa boîte : la caméra dedans, au milieu de ce décor, on le dessine en premier, voir dessiner ; o.avant : un objet
    // toujours dessiné, lui aussi en premier la caméra dans sa boîte, les murs d'un étage où l'on entre)
    // (o.auFond, [z, boîte] : cette boîte ne vaut que pour un décor posé tout entier au-delà de z ; mesuré ici, sa forme arrivée)
    if (o.auFond) { m.updateWorldMatrix(true, true); if (new THREE.Box3().setFromObject(m).min.z > o.auFond[0]) o.dedans = o.auFond[1]; }
    if (o.dedans || o.avant) { m.updateWorldMatrix(true, true); decorsDedans.push([m, o.dedans, new THREE.Box3().setFromObject(m)]); }
    // (son trait d'encre, et la boîte du morceau : loin de la caméra, on ne dessine plus le trait, voir dessiner)
    if (traitDecor) traitsDecor.push([traitDecor, boite]);
  }
  /** Une carte du chantier (des octets), en texture. */
  const enTexture = (c, format, lisse) => {
    const texture = new THREE.DataTexture(c.d, c.nx, c.nz, format);
    if (!lisse) texture.colorSpace = THREE.SRGBColorSpace; // (la carte du sol : des couleurs)
    texture.minFilter = texture.magFilter = lisse ? THREE.LinearFilter : THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return { ...c, texture };
  };
  const carte = enTexture(sol.carte, THREE.RGBAFormat, false);
  mats.carte.carteSol.value = carte.texture;
  mats.carte.zoneSol.value.set(carte.x0, carte.z0, carte.pas, 1);
  mats.carte.tailleSol.value.set(carte.nx, carte.nz);
  /** Les cartes du décor (chantier.js) : sous les arbres à feuilles caduques, où tombent les feuilles et les pétales (styles.js, solSaison) ; l'ombre au pied des choses (lireOmbreSol) ; l'écume autour de ce qui sort de l'eau. */
  const mettreCartes = (cartes) => {
    const canopee = enTexture(cartes.canopee, THREE.RGBAFormat, true), ombreSol = enTexture(cartes.ombre, THREE.RedFormat, true);
    mats.canopee.canopee.value = canopee.texture;
    mats.canopee.zoneCanopee.value.set(canopee.x0, canopee.z0, canopee.pas, 1);
    mats.canopee.tailleCanopee.value.set(canopee.nx, canopee.nz);
    mats.ombreSol.ombreSol.value = ombreSol.texture;
    mats.ombreSol.zoneOmbre.value.set(ombreSol.x0, ombreSol.z0, ombreSol.pas, 1);
    mats.ombreSol.tailleOmbre.value.set(ombreSol.nx, ombreSol.nz);
    M.feuillage = feuillageAutour(cartes.feuillage);
    if (eau && cartes.contact) poserContact(eau, { ...cartes.contact, texture: enTexture(cartes.contact, THREE.RedFormat, true).texture });
  };
  const semis = style.doux ? recu.map((q) => q.semis) : []; // (chaque ouvrier a fait sa part)
  const cartes = CHANTIER?.cartes || (semis.length && semis.every(Boolean) ? cartesDesSemis(semis, lieu) : cartesDuDecor(entiers, lieu, style.doux));
  CHANTIER?.garder(cartes);
  mettreCartes(cartes);
  const touffes = creerTouffes(sol.touffes, mats, style);
  groupe.add(touffes.groupe);
  Object.assign(M, { carte, touffes });
  // les mouettes (Itsukushima) : des personnages aussi (pas d'ombre reçue) ; un goéland posé sur la terre monte sur le décor
  // s'il entre dedans (2026-10-29, Motonosumi : une mouette dans un rocher) : le dessus du décor sous lui, entre 40 cm plus
  // bas et 1,2 m plus haut que sa place
  const surLeDecor = (() => {
    groupe.updateMatrixWorld(true);
    const r = new THREE.Raycaster(), bas = new THREE.Vector3(0, -1, 0), niveau = lieu.eau?.niveau || 0;
    return (q) => {
      const y0 = q.y ?? lieu.terrain(q.x, q.z);
      if (q.y === undefined && y0 <= niveau - 0.12) return q;
      r.set(new THREE.Vector3(q.x, y0 + 1.2, q.z), bas);
      r.far = 1.6;
      const h = r.intersectObjects(decor, false)[0];
      return h && h.point.y > y0 + 0.01 ? { ...q, y: h.point.y } : q;
    };
  })();
  const mouettes = M.mouettes = lieu.mouettes ? creerMouettes(ctxPerso, { ...lieu.mouettes, poses: (lieu.mouettes.poses || []).map(surLeDecor), terrain: lieu.terrain, niveau: lieu.eau?.niveau || 0 }) : null;
  if (mouettes) { groupe.add(mouettes.groupe); sansOmbreRecue(mouettes.groupe); }
  // ce qui n'est pas dans le reflet d'un miroir (creerMiroir) : le calque 1, que seule la vraie caméra voit. Les traits d'encre,
  // l'herbe, l'eau elle-même, les traces et les éclaboussures, les rais de soleil, la vapeur, ce qui tombe du calendrier
  if (miroir) {
    camera.layers.enableAll();
    const hors = (o) => o.traverse((q) => q.layers.set(1));
    groupe.traverse((q) => { if (q.isMesh && (q.material === mats.trait || q.material === mats.traitPerso)) q.layers.set(1); });
    for (const o of [touffes.groupe, ...courants, eau, effets.groupe, rais, vapeurs, chutes.groupe]) if (o) hors(o);
  }
  if (style.doux && eau) for (const c of enCarreaux(THREE, eau)) caches?.fixe(c, false);
  if (caches) {
    for (const c of courants) c.traverse((q) => { if (q.isMesh && !q.isInstancedMesh) caches.fixe(q, false); });
    for (const p of passants) caches.vivant(p.perso.objet, p.etat);
    for (const d of daims) caches.vivant(d.b.objet, d.b.objet.position, 1.7);
    if (marchand) caches.vivant(marchand.perso.objet, marchand.perso.objet.position, 1.8, 3);
    for (const c of betes?.toutes.chats || []) caches.vivant(c.racine, c.racine.position, 0.8, 1);
  }
  if (miroir) vetir();
  // ce qui est à l'abri sous un toit : ni neige, ni feuilles mortes, ni flocons (styles.js, abrite)
  carteAbri(decor, lieu, mats.abri);
  if (VIE) M.vie = VIE.installerVie(M, { THREE, rendu, scene, camera, cam, etat, renard, params, memoire, panDe, nuit: NUIT, ctxPerso, lieu: LIEU, changerSaison: (q) => changerSaison(q, { tout: true, noter: false }) });
  // la brume posée au fond de la vallée (Gokayama), de la couleur de la brume (elle suit la nuit)
  if (lieu.brumeVallee) M.finale.vallee(lieu.brumeVallee, scene.fog.color);
  // Les versions légères de tout cela, au loin (niveaux.js) : gardées de la dernière visite, elles sont posées tout de suite ; calculées par les ouvriers, elles arrivent
  // par petits paquets une fois le lieu ouvert, et se posent un peu entre deux images
  if (style.doux && CHANTIER) {
    for (const p of passants) p.perso.objet.traverse((q) => { if (q.isSkinnedMesh) niveaux.vivant(q); });
    for (const d of daims) d.b.objet.traverse((q) => { if (q.isSkinnedMesh) niveaux.vivant(q); });
    let file = Promise.resolve();
    const relier = (l, attendre) => (file = file.then(() => niveaux.relier(l, R.trouver, attendre)).catch((e) => console.warn('versions légères', e))); // (une livraison abîmée : on dessine la forme fine, et les autres suivent)
    for (const l of recu.flatMap((q) => q.legeres || [])) relier(l);
    const morceaux = parMorceaux();
    CHANTIER.legeres = (l) => relier(l, morceaux);
  }
}

/**
 * La répétition (2026-12-24) : pendant que les ouvriers finissent, la carte graphique prépare toutes les matières du lieu, sur les coquilles encore vides (brin : une touffe
 * d'herbe pour l'essai). Rien ne se voit : l'écran de chargement est devant.
 * (V4.1, 2026-12-28 : toutes compilées ensemble, sans attendre chacune à son tour, et la page continue pendant ce temps ; la première image attend la promesse rendue ici.
 * Un navigateur qui ne sait pas le faire dessine une image pour rien, comme avant.)
 */
function repeter(finale, brin) {
  const cible = rendu.getRenderTarget();
  scene.add(brin);
  for (const q of brin.children) q.frustumCulled = false;
  try {
    scene.updateMatrixWorld(true);
    // (six secondes au plus : une matière jetée entre-temps laisserait la promesse sans réponse)
    if (rendu.extensions.has('KHR_parallel_shader_compile')) return Promise.race([finale.preparer(rendu, scene, camera), new Promise((r) => setTimeout(r, 6000))]).catch((e) => console.warn('répétition', e)); // (la première image compilera ce qui manque)
    finale.rendre(rendu, scene, camera);
  } catch (e) { console.warn('répétition', e); } finally { rendu.setRenderTarget(cible); scene.remove(brin); }
  return null;
}

/**
 * Des touffes d'herbe en 3D, comme dans Pokémon X et Y : sept brins, sombres au pied, clairs au bout, de la
 * couleur du sol où elles poussent (l'herbe et le sous-bois de la carte du sol), jamais sous un bâtiment, un
 * plancher, un mur ou un rocher. Elles ondulent au vent, et rapetissent jusqu'à disparaître au-delà de 30 m.
 * Par carrés de 24 m (chacun une forme instanciée) : ceux qui sont hors de l'écran ne se dessinent pas. Où elles poussent : chantier.js, placerTouffes.
 */
function creerTouffes({ carres, matrices, couleurs, sols }, mats, style) {
  // une touffe : sept brins (un triangle chacun) en éventail, penchés vers l'extérieur
  const pos = [], col = [];
  for (let b = 0; b < 7; b++) {
    const a = (b / 7) * Math.PI * 2 + 0.4 * Math.sin(b * 7.1), r = 0.04 + 0.04 * (b % 2), h = 0.2 + 0.14 * ((b * 3) % 7) / 6;
    const cx = Math.cos(a), cz = Math.sin(a), px = -cz * 0.05, pz = cx * 0.05;
    pos.push(cx * r * 0.4 - px, 0, cz * r * 0.4 - pz, cx * r * 0.4 + px, 0, cz * r * 0.4 + pz, cx * (r + 0.09), h, cz * (r + 0.09));
    col.push(0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 1.2, 1.22, 1.08);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const temps = { value: 0 }, oeil = { value: new THREE.Vector3() };
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: mats.sol.gradientMap, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { temps, oeil }, mats.vent);
    eclairerParLampes(sh, mats.lampes);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float temps;\nuniform vec3 oeil;${style.doux ? '\nattribute vec3 sol;' : ''}${VENT_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 pied = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        transformed *= 1.0 - smoothstep(22.0, 32.0, distance(pied, oeil));
        // le vent : la rafale (la même que dans les arbres) couche les brins dans son sens, ils ondulent ;
        // sens : la direction du vent dans le repère de la touffe (tournée et agrandie)
        float f = forceVent(pied.xz), b = 0.6 + 0.4 * sin(ventTemps * 2.3 + pied.x * 0.55 + pied.z * 0.35);
        vec3 sens = vec3(ventDir.x, 0.0, ventDir.y) * mat3(instanceMatrix);
        sens /= max(dot(sens, sens), 1e-4);
        transformed += (sens * 0.6 * b + vec3(0.1, 0.0, 0.07) * sin(ventTemps * 7.0 + pied.x * 3.0 + pied.z * 2.0)) * f * position.y;`);
    // (le style doux : de 6 à 20 m, la touffe prend peu à peu la couleur du sol où elle pousse, l'attribut sol. Ses brins d'un vert plus
    // sombre que la pelouse claire, fins de moins d'un pixel à cette distance, scintillaient quand la caméra bougeait : un cinquième de
    // scintillements en plus que le style « encre » dans les mêmes vues, tous sur eux ; outils/balade/scintille.py, 2026-12-01)
    if (style.doux) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
        vColor.rgb = mix(vColor.rgb, sol, 0.9 * smoothstep(6.0, 20.0, distance((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, oeil)));`);
    // (le style doux : à l'ombre, un vert plus froid, comme l'herbe du sol ; styles.js, style.verdure)
    if (style.verdure) sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= ${VERDURE(style)};`);
  };
  mat.customProgramCacheKey = () => (style.verdure ? 'touffes-doux' : 'touffes');
  const groupe = new THREE.Group();
  let n = 0;
  for (const combien of carres) {
    // (le style doux : chaque carré a sa copie de la forme, pour l'attribut sol de ses touffes)
    const forme = style.doux ? geo.clone() : geo;
    if (style.doux) forme.setAttribute('sol', new THREE.InstancedBufferAttribute(sols.slice(n * 3, (n + combien) * 3), 3));
    const im = new THREE.InstancedMesh(forme, mat, combien);
    im.instanceMatrix.array.set(matrices.subarray(n * 16, (n + combien) * 16));
    im.instanceColor = new THREE.InstancedBufferAttribute(couleurs.slice(n * 3, (n + combien) * 3), 3);
    im.receiveShadow = true;
    im.computeBoundingSphere();
    groupe.add(im);
    n += combien;
  }
  return {
    groupe, n,
    /** La part des touffes qu'on dessine (0 à 1). */
    densite(k) { for (const im of groupe.children) { im.userData.plein ??= im.count; im.count = Math.round(im.userData.plein * k); } },
    /** Chaque image : le vent, et les carrés loin de l'œil cachés. */
    majTouffes(t, cam) {
      temps.value = t;
      oeil.value.copy(cam.position);
      for (const im of groupe.children) im.visible = im.boundingSphere.center.distanceTo(cam.position) < 32 + im.boundingSphere.radius;
    },
  };
}

/** Le voyageur qu'on joue ; l'autre attend caché (il ne sert qu'au choix du départ et aux captures). */
function choisirVoyageur(s) {
  M.joueur = M.voyageurs[s];
  M.autre = M.voyageurs[s === 'garcon' ? 'fille' : 'garcon'];
  M.joueur.objet.visible = true;
  M.autre.objet.visible = false;
  // (le portrait du voyageur, chez le peintre d'Inkami : le sien)
  if (M.toiles && M.voyageurPeint !== s) { M.voyageurPeint = s; M.toiles.changer('voyageur', s === 'fille' ? 'voyageuse' : 'voyageur'); }
}
/** Le nombre de tampons d'un lieu (pour savoir si sa récompense est gagnée). */
const totalTampons = (id) => LIEUX[id]?.infos.tampons.length || 0;
/**
 * Le voyageur s porte sa tenue (tenues.js : celle qu'on lui a choisie, parmi les pièces gagnées) ; pour celui qu'on
 * joue, ce qu'il laisse sous ses pas et ce que porte son compagnon.
 */
function habiller(s) {
  const tenue = lireTenue(s, totalTampons);
  for (const place of PLACES) M.voyageurs[s].porter(place, tenue[place]);
  if (s === (sorte || 'garcon')) {
    M.trace = tenue.pas !== 'trace-aucune' ? tenue.pas.slice(6) : null;
    for (const c of Object.values(M.compagnons)) c.porter(tenue.compagnon);
  }
}
/** Le compagnon qui suit le joueur (les autres cachés). */
function choisirCompagnon(e) {
  espece = e;
  for (const [nom, c] of Object.entries(M.compagnons)) c.objet.visible = nom === e;
  M.kon = M.compagnons[e];
}

/**
 * Les uniformes de la lumière sur l'eau (styles.js, EAU_GLSL) : d'où vient le soleil, et les couleurs du ciel (les
 * mêmes objets que le ciel : ils changent avec la nuit).
 */
function uniformesEau(lieu, ciel) {
  return {
    eauSoleil: { value: new THREE.Vector3(...lieu.soleil).normalize() },
    eauCielHaut: ciel.material.uniforms.haut, eauCielHorizon: ciel.material.uniforms.horizon,
    ...(VIE ? { eauTeinte: { value: new THREE.Color('#ffffff') }, eauVoile: { value: new THREE.Vector3() } } : {}),
  };
}

/**
 * Un plan d'eau aux lignes serrées autour du lieu (e.fin : { x0, x1, z0, z1, pas }), de plus en plus lâches en s'éloignant : la
 * profondeur n'est connue qu'aux sommets. (Udo, 2026-11-01 : sur 2800 m en 220 cases, un sommet tous les 13 m ; dans la crique de 4 m
 * sous le pont, tous les sommets autour étaient sur la terre, profondeur 0 : une flaque d'écume blanche, là où il y a 3 m de fond.)
 */
function planEauFin(e, niveau) {
  const F = e.fin;
  const lignes = (a, b, f0, f1) => {
    const t = [];
    for (let v = f0, s = F.pas * 3; v > a; v -= s, s = Math.min(100, s * 1.13)) t.unshift(v);
    t.unshift(a);
    t.pop();
    for (let v = f0; v < f1; v += F.pas) t.push(v);
    for (let v = f1, s = F.pas * 3; v < b; v += s, s = Math.min(100, s * 1.13)) t.push(v);
    t.push(b);
    return t;
  };
  const xs = lignes(e.x0, e.x1, F.x0, F.x1), zs = lignes(e.z0, e.z1, F.z0, F.z1), pos = new Float32Array(xs.length * zs.length * 3), ind = [];
  zs.forEach((z, j) => xs.forEach((x, i) => pos.set([x, niveau, z], (j * xs.length + i) * 3)));
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
    const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1;
    ind.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.userData.cases = [xs.length - 1, zs.length - 1];
  return g;
}

/** Une nappe d'eau sans ses cases sous la terre : celles dont tous les sommets, et ceux des cases voisines, sont sous un sol plus haut que l'eau (eleve : 1). */
function sansTerre(g, eleve) {
  const I = g.index.array, pres = new Uint8Array(eleve.length);
  for (let k = 0; k < I.length; k += 3) if (!eleve[I[k]] || !eleve[I[k + 1]] || !eleve[I[k + 2]]) pres[I[k]] = pres[I[k + 1]] = pres[I[k + 2]] = 1;
  const J = new I.constructor(I.length);
  let n = 0;
  for (let k = 0; k < I.length; k += 3) if (pres[I[k]] || pres[I[k + 1]] || pres[I[k + 2]]) { J[n++] = I[k]; J[n++] = I[k + 1]; J[n++] = I[k + 2]; }
  g.setIndex(new THREE.BufferAttribute(J.slice(0, n), 1));
}

/**
 * (V4.1, le style doux) Une nappe d'eau en moins de triangles : là où la profondeur varie tout droit (un fond plat, une pente régulière), ou passe celle d'où plus rien n'en
 * dépend (assez), ses cases de 3 m se réunissent en grands éventails, 16, 8 ou 4 cases de côté. Le tour d'un éventail garde tous ses sommets, ceux de ses voisins : pas une
 * fente. Itsukushima, 113 000 triangles à plat pour une mer dont le fond l'est aussi.
 */
function auLarge(g, prof, nx, nz, assez, egales, loin) {
  const L = nx + 1, J = [];
  // (la profondeur que donnerait l'éventail, entre son milieu et son bord ; près du bord de l'eau, où l'écume la suit, au demi-centimètre ; au large, à 6 cm : la couleur n'en bouge pas)
  // (loin : lieu.eau.auLoin, une mer qu'on ne voit qu'à plus de 200 m, la baie de Beppu : au demi-mètre, le bord d'une tache bleue ne s'y déplace que d'un point de l'écran)
  const droite = (i, j, n) => {
    const h = n / 2, ci = i + h, cj = j + h, m = prof[cj * L + ci];
    for (let b = -h; b <= h; b++) for (let a = -h; a <= h; a++) {
      const r = Math.max(Math.abs(a), Math.abs(b)), vrai = prof[(cj + b) * L + ci + a];
      if (!r) continue;
      if (!egales) { if (vrai < assez || m < assez) return false; continue; } // (des cases inégales, planEauFin : seulement passé cette profondeur)
      const x = (a / r) * h, y = (b / r) * h, x0 = Math.floor(x), y0 = Math.floor(y), k = x - x0 || y - y0;
      const bord = prof[(cj + y0) * L + ci + x0] * (1 - k) + (k ? prof[(cj + (y > y0 ? y0 + 1 : y0)) * L + ci + (x > x0 ? x0 + 1 : x0)] * k : 0), donne = m + (bord - m) * (r / h);
      if (Math.abs(Math.min(donne, assez) - Math.min(vrai, assez)) > (vrai < 0.6 ? 0.004 : vrai < (loin ? 1 : 2.5) ? 0.015 : loin ? 0.5 : 0.06)) return false;
    }
    return true;
  };
  const poser = (i, j, n) => {
    if (i >= nx || j >= nz) return;
    if (n === 1) { const a = j * L + i, b = a + L; J.push(a, b, a + 1, b, b + 1, a + 1); return; }
    if (n > 2 && i + n <= nx && j + n <= nz && droite(i, j, n)) {
      const m = (j + n / 2) * L + i + n / 2, bas = (j + n) * L + i, haut = j * L + i;
      for (let q = 0; q < n; q++) J.push(m, haut + q + 1, haut + q, m, haut + q * L, haut + (q + 1) * L, m, bas + q, bas + q + 1, m, haut + n + (q + 1) * L, haut + n + q * L);
      return;
    }
    const d = n / 2;
    poser(i, j, d); poser(i + d, j, d); poser(i, j + d, d); poser(i + d, j + d, d);
  };
  for (let j = 0; j < nz; j += 16) for (let i = 0; i < nx; i += 16) poser(i, j, 16);
  g.setIndex(J);
}

/**
 * (V4, le style doux) Les reflets sur la mer, rompus par les rides : ce qui sort de l'eau juste derrière le point (la carte des contacts : les pilotis, la barque)
 * y laisse des traits sombres ; les piliers du grand torii (lieu.refletTorii : [x, z, demi-écart]), calculés dans leur plan, sans dessiner la scène une seconde fois.
 */
const REFLETS_CASSES = `
          vec2 vue = vMonde.xz - cameraPosition.xz;
          float loinV = length(vue);
          vue /= max(loinV, 1e-3);
          // (des tirets couchés, qui glissent avec l'eau)
          float tirets = bruitE(vec2(dot(vMonde.xz, vec2(-vue.y, vue.x)) * 0.8 + n.x * 2.0, dot(vMonde.xz, vue) * 2.6 - temps * 0.35)).x;
          if (zoneContact.w > 0.5 && loinV < 46.0) {
            float dr = min(distContact(vMonde.xz + vue * 0.7), min(distContact(vMonde.xz + vue * 1.5), distContact(vMonde.xz + vue * 2.4)));
            float k = (1.0 - smoothstep(0.02, 0.2, dr)) * smoothstep(0.34, 0.6, tirets) * (1.0 - smoothstep(26.0, 46.0, loinV)) * smoothstep(0.05, 0.2, vProf);
            c = mix(c, c * vec3(0.42, 0.5, 0.56), 0.6 * k);
            a = max(a, 0.72 * k);
          }
          if (refletTorii.z > 0.0) {
            vec3 rt = reflect(normalize(vMonde - cameraPosition), normalize(vec3(n.x * 0.35, 1.0, n.z * 0.35)));
            float st = (refletTorii.y - vMonde.z) / (abs(rt.z) < 1e-4 ? 1e-4 : rt.z), X = abs(vMonde.x + rt.x * st - refletTorii.x), Y = rt.y * st;
            // (ses deux piliers seulement : plus près de l'œil, les poutres du haut ne faisaient que des taches roses éparses)
            if (st > 0.0 && Y > 0.0 && Y < 10.0) {
              float k = (1.0 - smoothstep(0.62, 0.74 + 0.04 * Y, abs(X - refletTorii.w))) * smoothstep(0.3, 0.6, tirets + 0.12 - 0.02 * Y) * 0.72 * (1.0 - smoothstep(2.0, 10.0, Y));
              c = mix(c, mix(vec3(0.62, 0.13, 0.07), vec3(0.5, 0.13, 0.05), nuit), k);
              a = max(a, 0.9 * k);
            }
          }`;

/**
 * L'eau : claire sur l'estran (on voit le fond), plus bleue au large ; des lignes d'eau parallèles à la rive (comme la
 * houle de la carte). Refaite le 2026-10-24 (« améliorer les graphismes ») : de petites rides qui bougent, le ciel qui
 * s'y reflète d'autant plus qu'on la regarde de biais, des éclats de soleil nets (avant : des cases de 25 cm qui
 * clignotaient), la vague qui monte sur la plage et se retire en laissant son écume, et des ronds d'écume autour de ce
 * qui sort de l'eau (les pieds du torii, les poteaux des galeries, la barque : contact, carteContactEau).
 * lieu.eau : { x0, x1, z0, z1, niveau }.
 */
function creerEau(lieu, P, lampes, ciel) {
  const e = lieu.eau, pas = 3, niveau = e.niveau || 0;
  const nx = Math.round((e.x1 - e.x0) / pas), nz = Math.round((e.z1 - e.z0) / pas);
  const g = e.fin ? planEauFin(e, niveau) : new THREE.PlaneGeometry(e.x1 - e.x0, e.z1 - e.z0, Math.min(nx, 220), Math.min(nz, 260));
  if (!e.fin) { g.rotateX(-Math.PI / 2); g.translate((e.x0 + e.x1) / 2, niveau, (e.z0 + e.z1) / 2); }
  const p = g.attributes.position;
  const prof = new Float32Array(p.count);
  const eleve = DOUX ? new Uint8Array(p.count) : null;
  for (let i = 0; i < p.count; i++) { const f = niveau - lieu.terrain(p.getX(i), p.getZ(i)); prof[i] = Math.max(0, f); if (eleve && f < -0.3) eleve[i] = 1; }
  g.setAttribute('profondeur', new THREE.BufferAttribute(prof, 1));
  // (le style doux : ni les cases que la terre recouvre, ni celles qui sont hors de l'image ; à Beppu, Gokayama et Yakushima, 114 000 triangles à chaque image ; carreaux.js)
  if (DOUX) {
    const [sx, sz] = e.fin ? g.userData.cases : [g.parameters.widthSegments, g.parameters.heightSegments];
    auLarge(g, prof, sx, sz, Math.max(e.houle ? 4.3 : 3.7, e.fond ?? 1.6), !e.fin, e.auLoin);
    sansTerre(g, eleve); ranger(g);
  }
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    // (lieu.eau.clair, profond : les couleurs d'une eau à elle, l'émeraude des gorges de Takachiho ; sensLignes : 1, les lignes
    // d'eau descendent vers +z, le courant d'une rivière, plutôt que de monter vers la plage)
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      clair: { value: new THREE.Color(e.clair || P.eauClaire) }, profond: { value: new THREE.Color(e.profond || P.eauProfonde) }, sensLignes: { value: e.sensLignes ?? -1 },
      // (houle : les rangs de vagues qui déferlent ; fond : la profondeur où l'eau a pris sa couleur du large ; 2026-11-02, les dunes de Tottori)
      houle: { value: e.houle ?? 0 }, fond: { value: e.fond ?? 1.6 },
      ecume: { value: new THREE.Color(P.ecume) }, temps: { value: 0 }, rive: { value: lieu.rive ?? 0 },
      centre: { value: new THREE.Vector3(...(lieu.centreRive || [0, 0]), lieu.centreRive ? 1 : 0) }, nuit: { value: 0 },
      zoneContact: { value: new THREE.Vector4(0, 0, 1, 0) }, tailleContact: { value: new THREE.Vector2(1, 1) },
      ...(DOUX ? { refletTorii: { value: lieu.refletTorii ? new THREE.Vector4(lieu.refletTorii[0], lieu.refletTorii[1], 1, lieu.refletTorii[2]) : new THREE.Vector4() } } : {}),
    }]),
    vertexShader: `
      attribute float profondeur;
      varying float vProf;
      varying vec3 vMonde;
      #include <fog_pars_vertex>
      void main() {
        vProf = profondeur;
        vec4 monde = modelMatrix * vec4(position, 1.0);
        vMonde = monde.xyz;
        vec4 mvPosition = viewMatrix * monde;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 clair, profond, ecume, centre;
      uniform float temps, rive, nuit, sensLignes, houle, fond;
      uniform sampler2D contact;
      uniform vec4 zoneContact;
      uniform vec2 tailleContact;
      ${DOUX ? 'uniform vec4 refletTorii;' : ''}
      varying float vProf;
      varying vec3 vMonde;
      #include <fog_pars_fragment>
      ${LAMPES_GLSL}
      ${DOUX ? '#define EAU_ETOILES\n' : ''}${EAU_GLSL}${VIE ? EAU_VIVANTE_GLSL : ''}
      // la distance (m) à ce qui sort de l'eau, jusqu'à 2 m (au-delà, ou sans carte : 2)
      float distContact(vec2 xz) {
        if (zoneContact.w < 0.5) return 2.0;
        vec2 st = ((xz - zoneContact.xy) / zoneContact.z + 0.5) / tailleContact;
        if (st.x < 0.0 || st.y < 0.0 || st.x > 1.0 || st.y > 1.0) return 2.0;
        return texture2D(contact, st).r * 2.0;
      }
      void main() {
        float t = smoothstep(0.05, fond, vProf);
        vec3 c = mix(clair, profond, t);
        #ifdef EAU_ETOILES
          // (V4 : au large, là où le fond disparaît, l'eau prend un bleu plus franc, par bandes au bord rompu)
          c = mix(c, profond * vec3(0.72, 0.86, 1.14), smoothstep(1.7, 3.1, vProf + 1.1 * (bruitE(vMonde.xz * vec2(0.013, 0.05)).x - 0.5)) * 0.85);
        #endif
        vec3 lampe = c * lumiereLampes(vMonde, vec3(0.0, 1.0, 0.0));
        float a = mix(0.42, 0.88, smoothstep(0.0, 0.45, vProf));
        // des lignes d'eau parallèles à la rive (ou en anneaux autour d'une île), qui avancent doucement
        float d = centre.z > 0.5
          ? length(vMonde.xz - centre.xy) * 0.42 + temps * 0.12 + 0.35 * sin(atan(vMonde.x - centre.x, vMonde.z - centre.y) * 9.0)
          : (rive - vMonde.z) * 0.42 + sensLignes * temps * 0.12 + 0.35 * sin(vMonde.x * 0.06);
        float l = abs(fract(d) - 0.5);
        c = mix(c, profond * 0.85, (1.0 - smoothstep(0.035, 0.07, l)) * 0.26 * smoothstep(0.06, 0.25, vProf));
        c *= mix(vec3(1.0), vec3(0.22, 0.27, 0.45), nuit);
        // les rides, le ciel reflété, les éclats du soleil
        float rides = ridesEau(vMonde);
        vec3 n = normaleEau(vMonde.xz, temps, 0.55 * rides);
        float fres;
        c = eclairerEau(c, vMonde, n, nuit, 0.42, fres);
        a = mix(a, 1.0, fres * 0.5);
        // l'écume : un liseré au bord ; la vague qui monte sur la plage et se retire (une ligne d'écume qui avance vers
        // le bord, rompue par un bruit) ; des ronds autour de ce qui sort de l'eau
        float bruitE1 = bruitE(vMonde.xz * vec2(1.6, 0.7) + vec2(temps * 0.25, 0.0)).x;
        float bord = 1.0 - smoothstep(0.0, 0.06 + 0.035 * sin(temps * 1.6 + vMonde.x * 0.4), vProf);
        float ph = fract(temps * 0.085 + bruitE(vMonde.xz * 0.04).x * 0.7);
        float dl = mix(0.3, 0.0, ph);
        float vague = (1.0 - smoothstep(0.0, 0.028, abs(vProf - dl))) * smoothstep(0.0, 0.25, ph) * (1.0 - smoothstep(0.7, 1.0, ph));
        vague *= smoothstep(0.3, 0.55, bruitE1) * rides;
        float dc = distContact(vMonde.xz);
        float collier = (1.0 - smoothstep(0.04, 0.16, dc)) * (0.7 + 0.3 * bruitE1);
        float onde = fract(dc * 1.4 - temps * 0.45);
        float anneaux = smoothstep(0.0, 0.06, onde) * (1.0 - smoothstep(0.06, 0.16, onde)) * (1.0 - smoothstep(0.25, 1.4, dc)) * 0.55 * rides;
        float mousse = clamp(max(max(bord * 0.85, vague * 0.8), max(collier, anneaux)), 0.0, 1.0);
        // la houle : des rangs de vagues qui arrivent du large (la phase suit la profondeur) et se brisent à l'approche du bord, chacun une
        // crête blanche rompue par le bruit, son écume qui traîne derrière elle, et devant elle le creux, plus sombre
        if (houle > 0.0) {
          float zone = smoothstep(0.1, 0.55, vProf) * (1.0 - smoothstep(2.2, 4.2, vProf));
          float rang = vProf * 0.92 + temps * 0.15 + bruitE(vMonde.xz * vec2(0.012, 0.03)).x * 1.3;
          float vh = fract(rang), rupt = bruitE(vMonde.xz * vec2(0.085, 0.2) + vec2(temps * 0.04, 0.0)).x, fin = bruitE(vMonde.xz * vec2(0.55, 0.9) + vec2(temps * 0.1, temps * 0.05)).x;
          float crete = (1.0 - smoothstep(0.015, 0.08 + 0.1 * rupt, vh)) * smoothstep(0.22, 0.46, rupt);
          float trainee = (1.0 - smoothstep(0.03, 0.46, vh)) * smoothstep(0.36, 0.7, rupt * 0.6 + fin * 0.55);
          c *= 1.0 - 0.2 * smoothstep(0.82, 1.0, vh) * zone * houle;
          mousse = max(mousse, max(crete, trainee * 0.85) * zone * houle);
        }
        #ifdef EAU_ETOILES
        ${REFLETS_CASSES}
        #endif
        c = mix(c, ecume * mix(1.0, 0.32, nuit), mousse);
        a = max(a, mousse * 0.92);
        // (les lampes de la rive, la lanterne de la barque : leur lumière sur l'eau)
        ${VIE ? 'c = eauVivante(c, vMonde);' : ''}
        c += lampe * 0.8;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  // (les mêmes uniformes que le décor et le ciel : UniformsUtils.merge les aurait copiés)
  Object.assign(mat.uniforms, lampes, uniformesEau(lieu, ciel));
  mat.uniforms.contact = { value: null };
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 1;
  return m;
}
/** Ce qui sort de l'eau (chantier.js, cartesDuDecor : contact), une fois le décor posé : l'écume autour. */
function poserContact(eau, { texture, x0, z0, pas, nx, nz }) {
  const u = eau.material.uniforms;
  u.contact.value = texture;
  u.zoneContact.value.set(x0, z0, pas, 1);
  u.tailleContact.value.set(nx, nz);
}

/**
 * Ce qui est à l'abri sous un toit (2026-10-25 ; l'hiver du calendrier magique, la neige couvrait les planchers du
 * donjon de Himeji, des maisons de Gokayama et du sauna, et des flocons tombaient dedans : la neige ne regardait que la
 * normale). La neige tombe un peu de biais : pour quatre directions penchées de 30° (DIRECTIONS_NEIGE), la carte
 * graphique dessine une fois, vue d'en haut le long de la pente, la hauteur du décor (sans les feuillages, ni l'herbe, les
 * pétales et l'eau posés au sol : seulement les objets du décor, calque CALQUE_ABRI) ; le plus haut morceau sur chaque
 * droite reste (le test de profondeur). Une demi-flottante par point, les quatre cartes dans les quarts d'une même
 * texture, autour de l'étendue fine. abrite (styles.js) compare un point à ces hauteurs : un point qui voit le ciel dans
 * au moins une direction reçoit la neige. Pas de flottants dessinables (vieille carte graphique) : rien n'est à l'abri.
 * (Le 2026-10-25, d'abord une seule carte, tout droit d'en haut : les toits bas du donjon, sous les avant-toits de
 * l'étage au-dessus, cinq mètres plus haut, perdaient leur neige.)
 */
const CALQUE_ABRI = 7;
function carteAbri(decor, lieu, u) {
  if (!rendu.extensions.has('EXT_color_buffer_float') && !rendu.extensions.has('EXT_color_buffer_half_float')) return;
  const f = lieu.etendue.fin, b = new THREE.Box3();
  // de la plus basse à la plus haute des choses à comparer : le décor, et le sol de l'étendue fine (la gorge)
  let bas = -20, haut = 10;
  for (const m of decor) {
    m.updateWorldMatrix(true, false);
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
    if (b.max.x < f.x0 || b.min.x > f.x1 || b.max.z < f.z0 || b.min.z > f.z1) continue;
    bas = Math.min(bas, b.min.y);
    haut = Math.max(haut, b.max.y);
    m.layers.enable(CALQUE_ABRI);
  }
  bas = Math.max(-80, bas) - 1;
  haut = Math.min(150, haut) + 1;
  const Q = QUART_ABRI;
  const cible = new THREE.WebGLRenderTarget(2 * Q, 2 * Q, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  // la hauteur du monde, pour chaque point dessiné ; les feuillages (et l'herbe, les pétales, l'eau) ne cachent rien
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 saison;
      varying float vY;
      varying float vJete;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.0);
        vY = p.y;
        float s = floor(saison.x + 0.5);
        vJete = s > 20.5 || (s > 0.5 && s < 7.5) || abs(s - 11.0) < 0.5 || abs(s - 12.0) < 0.5 ? 1.0 : 0.0;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying float vY;
      varying float vJete;
      void main() {
        if (vJete > 0.5) discard;
        gl_FragColor = vec4(vY, 0.0, 0.0, 1.0);
      }`,
  });
  const cam = new THREE.Camera(), zInverse = rendu.capabilities.reversedDepthBuffer;
  cam._reversedDepth = zInverse;
  cam.layers.set(CALQUE_ABRI);
  const fond = new THREE.Color(), alpha = rendu.getClearAlpha();
  rendu.getClearColor(fond);
  // (rien sur une droite : une hauteur bien plus basse que tout)
  rendu.setClearColor(new THREE.Color(-1000, 0, 0), 1);
  scene.overrideMaterial = mat;
  u.abriFin.value.set(f.x0, f.z0, f.x1, f.z1);
  DIRECTIONS_NEIGE.forEach(([dx, dz], k) => {
    const tx = dx * PENTE_NEIGE, tz = dz * PENTE_NEIGE;
    // le rectangle au sol (x − y·tx, z − y·tz) de tout ce qu'on comparera, de bas à haut
    const x0 = f.x0 - Math.max(tx * bas, tx * haut), x1 = f.x1 - Math.min(tx * bas, tx * haut);
    const z0 = f.z0 - Math.max(tz * bas, tz * haut), z1 = f.z1 - Math.min(tz * bas, tz * haut);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    u.abriRect.value[k].set(cx, cz, hx, hz);
    // une projection parallèle penchée : x, z le long de la pente → l'image ; le plus haut, le plus près
    cam.projectionMatrix.set(
      1 / hx, -tx / hx, 0, -cx / hx,
      0, -tz / hz, 1 / hz, -cz / hz,
      // (le plus haut, le plus près : à -1 ; avec la profondeur inversée, à 1, et le plus bas à 0)
      ...(zInverse ? [0, 1 / (haut - bas), 0, -bas / (haut - bas)] : [0, -2 / (haut - bas), 0, 1 + (2 * bas) / (haut - bas)]),
      0, 0, 0, 1,
    );
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const vx = (k % 2) * Q, vy = Math.floor(k / 2) * Q;
    cible.viewport.set(vx, vy, Q, Q);
    cible.scissor.set(vx, vy, Q, Q);
    cible.scissorTest = true;
    rendu.setRenderTarget(cible);
    rendu.render(scene, cam);
  });
  scene.overrideMaterial = null;
  // un point de plus de chaque côté, le plus haut des neuf (dans son quart) : une fente de quelques millimètres entre
  // deux morceaux d'un toit (les travées de la galerie d'Itsukushima) laissait passer des traînées de neige
  const fente = new THREE.WebGLRenderTarget(2 * Q, 2 * Q, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { carte: { value: cible.texture } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D carte;
      varying vec2 vUv;
      void main() {
        vec2 px = floor(vUv * ${2 * Q}.0), coin = floor(px / ${Q}.0) * ${Q}.0;
        float h = -1000.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 q = clamp(px + vec2(i, j), coin, coin + ${Q - 1}.0);
          h = max(h, texelFetch(carte, ivec2(q), 0).r);
        }
        gl_FragColor = vec4(h, 0.0, 0.0, 1.0);
      }`,
  }));
  const camQuad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  rendu.setRenderTarget(fente);
  rendu.render(quad, camQuad);
  rendu.setRenderTarget(null);
  rendu.setClearColor(fond, alpha);
  mat.dispose();
  quad.geometry.dispose();
  quad.material.dispose();
  cible.dispose();
  for (const m of decor) m.layers.disable(CALQUE_ABRI);
  u.abri.value = fente.texture;
}

/**
 * L'eau qui coule (un ruisseau) : un ruban le long de son lit. uv : x, les mètres le long du lit (vers l'aval), y, de 0
 * à 1 d'une rive à l'autre ; ecume (0 à 1) : les chutes (et la cascade) ; sens : la direction du courant (x, z). Depuis
 * le 2026-10-24 (le propriétaire : « la même eau que dans les rizières » ; avant, une eau turquoise pâle, des traînées
 * blanches et un liseré d'écume le long des bords), celle de l'eau calme (creerEauxCalmes) : un vert de boue qui reflète
 * le ciel comme un miroir dès qu'on la regarde de biais, le reflet sombre des murets de pierre le long des bords ; des
 * rides qui descendent le courant ; l'écume blanche seulement là où l'eau tombe ; la nuit, sombre, la lune et les
 * lanternes s'y reflètent. Des deux côtés : la cascade tombe, on la voit d'en haut par-derrière.
 */
function creerEauCourante(geo, P, lampes, lieu, ciel) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      // (geo.userData.couleur : une eau à elle, la rivière Iwato de Takachiho, claire et verte)
      boue: { value: new THREE.Color(geo.userData?.couleur || '#5f6a45') }, ecume: { value: new THREE.Color(P.ecume) }, temps: { value: 0 }, nuit: { value: 0 },
      // (la largeur du ruban, en mètres : le reflet des bords ; vif : un filet d'eau vive, des traînées blanches qui filent)
      largeur: { value: geo.userData?.largeur || 1.24 }, vif: { value: geo.userData?.vif ? 1 : 0 }, dessin: { value: geo.userData?.dessin ? 1 : 0 },
    }]),
    vertexShader: `
      attribute float ecume;
      attribute vec2 sens;
      varying vec2 vUv, vSens;
      varying float vEcume;
      varying vec3 vMonde;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vSens = sens;
        vEcume = ecume;
        vec4 monde = modelMatrix * vec4(position, 1.0);
        vMonde = monde.xyz;
        vec4 mvPosition = viewMatrix * monde;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 boue, ecume;
      uniform float temps, nuit, largeur, vif, dessin;
      varying vec2 vUv, vSens;
      varying float vEcume;
      varying vec3 vMonde;
      #include <fog_pars_fragment>
      ${LAMPES_GLSL}
      ${DOUX ? '#define EAU_ETOILES\n' : ''}${EAU_GLSL}${VIE ? EAU_VIVANTE_GLSL : ''}
      void main() {
        // (dans le repère du lit : s le long, vers l'aval, w en travers, en mètres ; bord : la distance au muret)
        float s = vUv.x, w = (vUv.y - 0.5) * largeur, bord = 0.5 * largeur - abs(w);
        vec3 c = boue * (0.9 + 0.2 * bruitE(vec2(s * 0.35 - temps * 0.3, w * 0.6)).x);
        vec3 lampe = c * lumiereLampes(vMonde, vec3(0.0, 1.0, 0.0));
        c *= mix(vec3(1.0), vec3(0.22, 0.27, 0.45), nuit);
        // les rides, dans le repère du lit, qui descendent le courant, tournées dans le monde (t : vers l'aval)
        vec3 nl = normaleEau(vec2(s * 1.3 - temps * 1.2, w * 1.3), temps * 0.8, 0.22 * ridesEau(vMonde));
        vec2 t = normalize(vSens + vec2(1e-5, 0.0));
        vec3 n = normalize(vec3(nl.x * t.x - nl.z * t.y, nl.y, nl.x * t.y + nl.z * t.x));
        float fres;
        c = eclairerEau(c, vMonde, n, nuit, 0.85, fres);
        c = mix(c, eauCielHaut, 0.2 * fres);
        // le long des bords, les murets de pierre s'y reflètent (une bande sombre, ondulée ; pas sur un filet d'eau)
        float mb = min(0.34, 0.25 * largeur);
        float murets = (1.0 - smoothstep(0.3 * mb, mb + 0.1 * bruitE(vec2(s * 2.1, w * 2.1)).x, bord)) * step(0.3, largeur);
        c = mix(c, vec3(0.28, 0.29, 0.25) * mix(1.0, 0.3, nuit), murets * 0.6);
        // un filet d'eau vive (la gouttière des nouilles, la bouche du dragon) : claire, des traînées blanches qui filent
        // (le style doux, la refonte du 2026-12-22, geo.userData.dessin : une eau turquoise, un réseau de rubans clairs étirés par le courant, des plaques d'écume)
        if (dessin > 0.5) {
          vec2 q = vec2(s * 0.42 - temps * 0.55, w * 0.95);
          q += 0.55 * vec2(bruitE(q * 1.7 + 4.0).x - 0.5, bruitE(q * 1.9 + 9.0).x - 0.5);
          float a = 1.0 - abs(2.0 * bruitE(q).x - 1.0), b = 1.0 - abs(2.0 * bruitE(q * 1.6 + 17.0).x - 1.0), l = fwidth(q.y) * 1.2;
          vec3 clair = mix(vec3(1.0), vec3(0.06, 0.1, 0.17), nuit); // (la nuit, sombre et bleutée comme le reste ; à 0,35, le ruisseau de Dōgo luisait, turquoise : 2026-12-26)
          c *= mix(1.0, 0.5, nuit);
          c = mix(c, vec3(0.05, 0.62, 0.86) * clair, 0.45 * (1.0 - murets));
          c = mix(c, vec3(0.3, 0.83, 0.96) * clair, smoothstep(0.62, 0.7 + l, a) * 0.7);
          c = mix(c, ecume * clair, max(smoothstep(0.9, 0.94 + l, a), smoothstep(0.93, 0.96 + l, b))
            // (par plaques qui descendent le courant : d'un seul tenant, les rubans blancs cernaient toute la rivière ; 2026-12-24)
            * mix(0.1, 0.85, smoothstep(0.4, 0.68, bruitE(vec2(s * 0.23 - temps * 0.42, w * 0.38 + 41.0)).x)));
        } else if (vif > 0.5) {
          float f = bruitE(vec2(s * 6.0 - temps * 5.0, w * 30.0)).x * 0.6 + bruitE(vec2(s * 13.0 - temps * 7.5, w * 60.0 + 3.0)).x * 0.4;
          c = mix(c, ecume * mix(1.0, 0.45, nuit), smoothstep(0.42, 0.82, f) * 0.75);
        }
        // l'écume, là où l'eau tombe : elle bouillonne et file vers l'aval
        float b = bruitE(vec2(s * 4.0 - temps * 3.0, w * 8.0)).x * 0.6 + bruitE(vec2(s * 9.0 - temps * 4.2, w * 17.0)).x * 0.4;
        float e = clamp(vEcume * (0.4 + 0.9 * b), 0.0, 1.0);
        c = mix(c, ecume * mix(1.0, 0.4, nuit), e);
        ${VIE ? 'c = eauVivante(c, vMonde);' : ''}
        c += lampe * 1.2;
        gl_FragColor = vec4(c, mix(mix(0.8, 0.97, fres), 0.95, e));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  Object.assign(mat.uniforms, lampes, uniformesEau(lieu, ciel));
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 1;
  return m;
}

/**
 * L'eau des fontaines (fontaines.js, 2026-12-31) : tous les bassins, les filets et les ronds d'un lieu, d'une seule forme. genre : 0, un bassin (uv.x : du milieu, 0, à son bord, 1) ;
 * 1, un filet qui tombe (uv : les mètres le long, le tour) ; 2, les ronds là où il tombe (uv : de -1 à 1).
 */
function creerEauFontaines(geo, P, lampes, lieu, ciel) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { ecume: { value: new THREE.Color(P.ecume) }, temps: { value: 0 }, nuit: { value: 0 } }]),
    vertexShader: `
      attribute float genre;
      varying vec2 vUv;
      varying float vGenre;
      varying vec3 vMonde;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vGenre = genre;
        vec4 monde = modelMatrix * vec4(position, 1.0);
        vMonde = monde.xyz;
        vec4 mvPosition = viewMatrix * monde;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 ecume;
      uniform float temps, nuit;
      varying vec2 vUv;
      varying float vGenre;
      varying vec3 vMonde;
      #include <fog_pars_fragment>
      ${LAMPES_GLSL}
      ${EAU_GLSL}
      void main() {
        vec3 c, sombre = mix(vec3(1.0), vec3(0.2, 0.27, 0.42), nuit);
        float o;
        if (vGenre < 0.5) {
          // le bassin : une eau claire et turquoise, plus profonde au milieu, un réseau de rubans clairs qui ondule, une lisière blanche contre la pierre
          vec2 q = vMonde.xz * 3.4 + vec2(temps * 0.16, -temps * 0.11);
          q += 0.6 * vec2(bruitE(q * 1.3 + 4.0).x - 0.5, bruitE(q * 1.4 + 9.0).x - 0.5);
          float a = 1.0 - abs(2.0 * bruitE(q).x - 1.0), l = fwidth(q.x) + fwidth(q.y);
          c = mix(vec3(0.04, 0.33, 0.42), vec3(0.16, 0.56, 0.62), smoothstep(0.25, 1.0, vUv.x)) * sombre;
          c = mix(c, vec3(0.42, 0.84, 0.88) * sombre, smoothstep(0.80, 0.86 + l, a) * 0.6 * (1.0 - smoothstep(0.3, 1.2, l)));
          float fres;
          c = eclairerEau(c, vMonde, normaleEau(vMonde.xz * 4.0, temps * 0.9, 0.10), nuit, 0.7, fres);
          c = mix(c, ecume * sombre, smoothstep(0.90, 0.955, vUv.x + 0.02 * sin(temps * 1.4 + vMonde.x * 9.0 + vMonde.z * 7.0)) * 0.55);
          o = mix(0.80, 0.97, fres);
        } else if (vGenre < 1.5) {
          // le filet : clair, des traînées blanches qui filent, plus blanc sur ses bords
          float f = bruitE(vec2(vUv.x * 9.0 - temps * 7.0, vUv.y * 6.0)).x * 0.6 + bruitE(vec2(vUv.x * 21.0 - temps * 11.0, vUv.y * 11.0 + 3.0)).x * 0.4;
          c = mix(vec3(0.42, 0.78, 0.86), ecume, smoothstep(0.34, 0.66, f)) * sombre;
          o = 0.72 + 0.24 * smoothstep(0.3, 0.6, f);
        } else {
          // les ronds : ils s'élargissent et s'effacent ; au milieu, l'écume qui bouillonne
          float d = length(vUv), r = sin(d * 21.0 - temps * 7.5 + 0.8 * sin(3.0 * atan(vUv.y, vUv.x) + temps));
          float e = smoothstep(0.34, 0.10, d + 0.22 * (bruitE(vUv * 7.0 + temps * 2.3).x - 0.5));
          o = max(smoothstep(0.55, 0.92, r) * 0.55 * (1.0 - smoothstep(0.35, 1.0, d)), e * 0.9);
          if (o < 0.02) discard;
          c = ecume * sombre;
        }
        c *= mix(1.0, 0.58, nuit); // (la nuit, un bassin sans lampe ne luit pas tout seul)
        c += c * lumiereLampes(vMonde, vec3(0.0, 1.0, 0.0)) * 2.0;
        gl_FragColor = vec4(c, o);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  Object.assign(mat.uniforms, lampes, uniformesEau(lieu, ciel));
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 1;
  return m;
}

/**
 * L'eau calme (les rizières de Gokayama, 2026-10-24) : une surface au ras de l'eau, d'un vert de boue, qui reflète le
 * ciel comme un miroir dès qu'on la regarde de biais ; à peine ridée par le vent ; la nuit, sombre, la lune et les
 * lanternes s'y reflètent. lieu.eauxCalmes : [[x0, x1, z0, z1, y], …] ; lieu.eauCalme (facultatif, 2026-10-25 : les
 * douves de Himeji) : { boue (sa couleur), bord (le reflet de ses bords : des murs de pierre), clarte (sa transparence,
 * vue d'en haut : 0,2 = à peine, 0,5 = on voit les carpes) }. Avec clair et profond (2026-10-26, l'étang de Takachiho :
 * « l'eau n'est pas de la même couleur que celle de la rivière et de la cascade ») : l'eau prend la couleur de la rivière du
 * lieu, claire où elle est peu profonde, de plus en plus foncée et opaque vers le fond (selon le sol, lieu.terrain), mais
 * jamais plus que 1 − clarte (on voit les carpes) ; sans le reflet des talus (ses bords sont des pierres, sur la rive).
 */
/**
 * Le miroir de l'eau calme (le Pavillon d'or, 2026-10-26 : « le pavillon doré qui se reflète dans l'étang » ; jusque-là, l'eau
 * ne reflétait que le ciel). La scène vue d'une caméra symétrique de la vraie sous le plan de l'eau (y = m.y), dessinée à
 * demi-définition dans une image à part, et seulement par le rectangle de son image où l'eau se voit (le rectangle m projeté :
 * elle ne dessine que ce qu'elle voit par là) ; sans les traits d'encre, l'herbe, l'eau elle-même ni les effets (le calque 1) ;
 * rien de ce qui est sous l'eau (son plan proche est celui de l'eau : une projection oblique). L'eau calme la lit là où elle est
 * à l'écran (miroirMat), troublée par ses rides. Les ombres ne se calculent qu'une fois par image (dessiner).
 * m : { y, x0, x1, z0, z1 } ; renvoie { uniformes, calques (ceux que voit le miroir), rendre(rendu, scene, cam) → vrai s'il a
 * dessiné }.
 */
function creerMiroir(m) {
  const cible = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  cible.texture.colorSpace = THREE.SRGBColorSpace;
  const virtuelle = new THREE.PerspectiveCamera();
  // (sinon three.js la met à la profondeur inversée à son premier rendu, et recalcule sa projection sans le plan de l'eau)
  virtuelle._reversedDepth = rendu.capabilities.reversedDepthBuffer;
  virtuelle.layers.set(0);
  // (le calque 2 : ce qu'un lieu peut ôter du reflet, le phénix du Pavillon d'or la nuit : contexteAnime.refleter)
  virtuelle.layers.enable(2);
  const u = { miroirTex: { value: cible.texture }, miroirMat: { value: new THREE.Matrix4() }, miroirZone: { value: new THREE.Vector2(1, 1) }, miroirActif: { value: 0 }, miroirY: { value: m.y } };
  const ECHELLE = tactile ? 0.4 : 0.5;
  const taille = new THREE.Vector2(), v = new THREE.Vector3(), f = new THREE.Vector3(), h = new THREE.Vector3(), plan = new THREE.Vector4(), q = new THREE.Vector4();
  const biais = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const coins = [[m.x0, m.z0], [m.x1, m.z0], [m.x1, m.z1], [m.x0, m.z1]];
  return {
    uniformes: u,
    calques: virtuelle.layers,
    /** net : la caméra est posée (un regard, de près) : le reflet deux fois plus fin, le temps de la scène. */
    rendre(rendu, scene, cam, net = false) {
      u.miroirActif.value = 0;
      if (cam.position.y < m.y + 0.05) return false;
      // (pres : [x, z, r] : seulement la caméra à moins de r de là : le bassin caché de Yakushima, qu'on ne voit de nulle part ailleurs)
      if (m.pres && Math.hypot(cam.position.x - m.pres[0], cam.position.z - m.pres[1]) > m.pres[2]) return false;
      // la caméra symétrique : sa position, sa direction et son haut retournés par le plan de l'eau
      cam.updateMatrixWorld();
      virtuelle.position.set(cam.position.x, 2 * m.y - cam.position.y, cam.position.z);
      f.set(0, 0, -1).transformDirection(cam.matrixWorld);
      h.set(0, 1, 0).transformDirection(cam.matrixWorld);
      virtuelle.up.set(h.x, -h.y, h.z);
      virtuelle.lookAt(virtuelle.position.x + f.x, virtuelle.position.y - f.y, virtuelle.position.z + f.z);
      virtuelle.fov = cam.fov; virtuelle.aspect = cam.aspect; virtuelle.near = cam.near; virtuelle.far = cam.far;
      virtuelle.clearViewOffset();
      virtuelle.updateMatrixWorld();
      // le rectangle de son image où l'eau se voit : le rectangle de l'eau, coupé par son plan proche, projeté
      const vue = coins.map(([x, z]) => v.set(x, m.y, z).applyMatrix4(virtuelle.matrixWorldInverse).clone());
      const poly = [];
      for (let i = 0; i < 4; i++) {
        const A = vue[i], B = vue[(i + 1) % 4], la = A.z <= -cam.near, lb = B.z <= -cam.near;
        if (la) poly.push(A);
        if (la !== lb) { const t = (-cam.near - A.z) / (B.z - A.z); poly.push(A.clone().lerp(B, t)); }
      }
      if (poly.length < 3) return false;
      let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
      for (const p of poly) {
        p.applyMatrix4(virtuelle.projectionMatrix);
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
      x0 = Math.max(-1, x0); x1 = Math.min(1, x1); y0 = Math.max(-1, y0); y1 = Math.min(1, y1);
      rendu.getDrawingBufferSize(taille);
      const W = taille.x, H = taille.y;
      const px0 = Math.floor((x0 * 0.5 + 0.5) * W), px1 = Math.ceil((x1 * 0.5 + 0.5) * W);
      const haut0 = Math.floor((0.5 - y1 * 0.5) * H), haut1 = Math.ceil((0.5 - y0 * 0.5) * H);
      const sw = px1 - px0, sh = haut1 - haut0;
      if (sw < 4 || sh < 4) return false;
      const ech = net ? Math.min(1, ECHELLE * 2) : ECHELLE;
      const tw = Math.max(1, Math.round(W * ech)), th = Math.max(1, Math.round(H * ech));
      if (cible.width !== tw || cible.height !== th) cible.setSize(tw, th);
      const vw = Math.min(tw, Math.ceil(sw * ech)), vh = Math.min(th, Math.ceil(sh * ech));
      virtuelle.setViewOffset(W, H, px0, haut0, sw, sh);
      virtuelle.updateProjectionMatrix();
      // le plan proche, celui de l'eau (Lengyel, comme le Reflector de three.js)
      const n = v.set(0, 1, 0).transformDirection(virtuelle.matrixWorldInverse), p0 = f.set(0, m.y, 0).applyMatrix4(virtuelle.matrixWorldInverse);
      plan.set(n.x, n.y, n.z, -n.dot(p0));
      const e = virtuelle.projectionMatrix.elements;
      if (virtuelle.reversedDepth) {
        // (la profondeur inversée : le plan proche est à z = w, le coin du fond à z = 0)
        q.set((Math.sign(plan.x) + e[8]) / e[0], (Math.sign(plan.y) + e[9]) / e[5], -1, e[10] / e[14]);
        plan.multiplyScalar(-1 / plan.dot(q));
        e[2] = plan.x; e[6] = plan.y; e[10] = plan.z - 1 + 0.003; e[14] = plan.w;
      } else {
        q.set((Math.sign(plan.x) + e[8]) / e[0], (Math.sign(plan.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
        plan.multiplyScalar(2 / plan.dot(q));
        e[2] = plan.x; e[6] = plan.y; e[10] = plan.z + 1 - 0.003; e[14] = plan.w;
      }
      virtuelle.projectionMatrixInverse.copy(virtuelle.projectionMatrix).invert();
      cible.viewport.set(0, 0, vw, vh);
      cible.scissor.set(0, 0, vw, vh);
      cible.scissorTest = true;
      rendu.setRenderTarget(cible);
      rendu.render(scene, virtuelle);
      rendu.setRenderTarget(null);
      u.miroirMat.value.makeScale(vw / tw, vh / th, 1).multiply(biais).multiply(virtuelle.projectionMatrix).multiply(virtuelle.matrixWorldInverse);
      u.miroirZone.value.set((vw - 0.5) / tw, (vh - 0.5) / th);
      u.miroirActif.value = 1;
      return true;
    },
  };
}

function creerEauxCalmes(lieu, lampes, ciel, miroir = null) {
  // bord : la position dans le bassin (m depuis un coin) et sa taille : le reflet sombre des talus le long des bords ;
  // profondeur : (avec clair et profond) la hauteur d'eau, une grille de 50 cm
  const E = lieu.eauCalme || {}, couleurs = !!(E.clair && E.profond);
  // garde (6e élément d'un bassin, facultatif) : (x, z) → une distance signée à la ligne où l'eau s'arrête net (négative
  // au-delà), interpolée d'un sommet à l'autre : une coupe droite (Takachiho, 2026-10-26 : l'étang s'arrête au seuil de son
  // canal ; avant, son eau débordait dans le canal par-dessus la sienne et s'y coupait en biais sur la grille de 50 cm)
  // teintes (7e élément, facultatif ; 2026-10-27, les enfers de Beppu : le bleu de cobalt de l'enfer de la mer, le rouge du lac
  // de sang, le blanc de l'étang blanc) : { clair, profond } d'un bassin, à la place de celles du lieu
  const pos = [], bord = [], prof = [], garde = [], tClair = [], tProfond = [], idx = [];
  const teinte = new THREE.Color();
  for (const [x0, x1, z0, z1, y, gardeFn, teintes] of lieu.eauxCalmes) {
    const w = x1 - x0, d = z1 - z0, nx = couleurs ? Math.ceil(w / 0.5) : 1, nz = couleurs ? Math.ceil(d / 0.5) : 1, k = pos.length / 3;
    const cc = teinte.set(teintes?.clair || E.clair || '#000000').toArray(), cp = teinte.set(teintes?.profond || E.profond || '#000000').toArray();
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const x = x0 + (w * i) / nx, z = z0 + (d * j) / nz;
        pos.push(x, y, z);
        bord.push(x - x0, z - z0, w, d);
        prof.push(couleurs ? Math.max(0, y - lieu.terrain(x, z)) : 1);
        garde.push(gardeFn ? gardeFn(x, z) : 1);
        tClair.push(...cc);
        tProfond.push(...cp);
      }
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = k + j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('bord', new THREE.Float32BufferAttribute(bord, 4));
  g.setAttribute('profondeur', new THREE.Float32BufferAttribute(prof, 1));
  g.setAttribute('garde', new THREE.Float32BufferAttribute(garde, 1));
  g.setAttribute('teinteClair', new THREE.Float32BufferAttribute(tClair, 3));
  g.setAttribute('teinteProfond', new THREE.Float32BufferAttribute(tProfond, 3));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    defines: { ...(couleurs ? { COULEURS: 1 } : {}), ...(miroir ? { MIROIR: 1 } : {}) },
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      boue: { value: new THREE.Color(E.boue || '#5f6a45') }, bordEau: { value: new THREE.Color(E.bord || '#334d24') },
      clair: { value: new THREE.Color(E.clair || '#000000') }, profond: { value: new THREE.Color(E.profond || '#000000') },
      clarte: { value: E.clarte ?? 0.2 }, temps: { value: 0 }, nuit: { value: 0 },
      teinteReflet: { value: new THREE.Color(E.teinteReflet || '#ffffff') }, refletMin: { value: E.refletMin ?? 0.45 },
    }]),
    vertexShader: `
      attribute vec4 bord;
      attribute float profondeur, garde;
      attribute vec3 teinteClair, teinteProfond;
      varying vec3 vMonde, vClair, vProfond;
      varying vec4 vBord;
      varying float vProf, vGarde;
      #include <fog_pars_vertex>
      void main() {
        vClair = teinteClair;
        vProfond = teinteProfond;
        vBord = bord;
        vProf = profondeur;
        vGarde = garde;
        vec4 monde = modelMatrix * vec4(position, 1.0);
        vMonde = monde.xyz;
        vec4 mvPosition = viewMatrix * monde;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 boue, bordEau, clair, profond, teinteReflet;
      uniform float temps, nuit, clarte, refletMin;
      #ifdef MIROIR
        uniform sampler2D miroirTex;
        uniform mat4 miroirMat;
        uniform vec2 miroirZone;
        uniform float miroirActif, miroirY;
      #endif
      varying vec3 vMonde, vClair, vProfond;
      varying vec4 vBord;
      varying float vProf, vGarde;
      #include <fog_pars_fragment>
      ${LAMPES_GLSL}
      ${DOUX ? '#define EAU_ETOILES\n' : ''}${EAU_GLSL}
      void main() {
        if (vGarde < 0.0) discard;
        #ifdef COULEURS
          // (la couleur de la rivière : claire au bord, foncée au fond ; à peine marbrée ; celle du bassin, s'il a la sienne)
          vec3 c = mix(vClair, vProfond, smoothstep(0.04, 0.75, vProf)) * (0.94 + 0.12 * bruitE(vMonde.xz * 0.35).x);
          float a = mix(0.4, 1.0 - clarte, smoothstep(0.0, 0.4, vProf));
        #else
          vec3 c = boue * (0.9 + 0.2 * bruitE(vMonde.xz * 0.35).x);
          float a = 1.0 - clarte;
        #endif
        vec3 lampe = c * lumiereLampes(vMonde, vec3(0.0, 1.0, 0.0));
        c *= mix(vec3(1.0), vec3(0.22, 0.27, 0.45), nuit);
        vec3 n = normaleEau(vMonde.xz * 1.3, temps * 0.7, 0.12 * ridesEau(vMonde));
        float fres;
        #ifdef MIROIR
          // le vrai reflet (creerMiroir) : l'image de la caméra symétrique, là où ce point de l'eau y tombe, un peu déplacée
          // par les rides ; un étang sombre reflète beaucoup, même vu d'en haut ; les éclats du soleil par-dessus
          if (miroirActif > 0.5 && abs(vMonde.y - miroirY) < 0.02) {
            vec4 q = miroirMat * vec4(vMonde, 1.0);
            vec2 uv = clamp(q.xy / q.w + n.xz * 0.012, vec2(0.0), miroirZone);
            vec3 c0 = c;
            vec3 eclats = eclairerEau(c, vMonde, n, nuit, 0.0, fres) - c0;
            float k = clamp(refletMin + (1.0 - refletMin) * fres, 0.0, 0.94);
            c = mix(c0, texture2D(miroirTex, uv).rgb * teinteReflet, k) + eclats;
            c += lampe * 1.2;
            gl_FragColor = vec4(c, max(mix(a, 0.97, fres), k));
            #include <colorspace_fragment>
            #include <fog_fragment>
            return;
          }
        #endif
        #ifdef COULEURS
          c = eclairerEau(c, vMonde, n, nuit, 0.55, fres);
        #else
          c = eclairerEau(c, vMonde, n, nuit, 0.85, fres);
          c = mix(c, eauCielHaut, 0.2 * fres);
          // le long des bords, le talus d'herbe s'y reflète (une bande vert sombre, ondulée)
          float e = min(min(vBord.x, vBord.z - vBord.x), min(vBord.y, vBord.w - vBord.y));
          float talus = 1.0 - smoothstep(0.12, 0.42 + 0.12 * bruitE(vMonde.xz * 2.1).x, e);
          c = mix(c, bordEau * mix(1.0, 0.3, nuit), talus * 0.7);
        #endif
        c += lampe * 1.2;
        gl_FragColor = vec4(c, mix(a, 0.97, fres));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  Object.assign(mat.uniforms, lampes, uniformesEau(lieu, ciel));
  if (miroir) Object.assign(mat.uniforms, miroir.uniformes);
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 1;
  return m;
}

/**
 * Une cascade (2026-10-25, Takachiho : la cascade de Manai, qui tombe de dix-sept mètres dans la gorge ; celle de la rivière
 * Iwato) : un voile d'eau qui part du bord (x, z, y0), s'écarte de la paroi en tombant (sortie : la direction hors de la
 * paroi ; avance : de combien, en bas, comme l'eau lancée d'un bord), s'élargit (large en haut, evase fois plus en bas : 1,45
 * par défaut), jusqu'à l'eau (y1). Des traînées blanches qui descendent vite, l'eau verte et transparente au bord du haut, de
 * plus en plus blanche en bas ; le reflet du ciel ; la nuit, sombre, les lampes. En bas, une écume qui bouillonne sur l'eau ;
 * par beau temps, un arc-en-ciel pâle dans la brume (arcEnCiel : son rayon, ou 0). Des deux côtés (on la voit aussi d'en
 * haut, de dos). La brume elle-même : lieu.vapeurs. Renvoie ses morceaux (leurs uniformes temps et nuit, comme l'eau qui
 * coule). Le haut du voile est le bout de l'eau qui arrive (même hauteur, même largeur) : posé plus large ou plus bas, le bout
 * de la rivière dépassait au-dessus de lui comme une planche (2026-10-26, la rivière Iwato). amont (facultatif) : { long,
 * pente } : les derniers mètres de l'eau qui arrive, à plat, dessinés avec le voile (le canal de Manai, de sa dalle au bord).
 */
function creerCascade(c, P, lampes, lieu, ciel) {
  // (refaite le 2026-10-25, « la cascade est un peu mal faite » : un voile bombé qui s'élargit en tombant, et devant lui des
  // filets d'eau séparés, chacun sa courbe ; l'eau passe le bord en lame claire et verte, puis blanchit, se déchire en
  // fils d'argent qui accélèrent, s'ouvre en trous et en gouttes vers le bas ; un seul maillage, l'attribut brin dit de quel
  // filet il s'agit : 0 le voile)
  const [ox, oz] = c.sortie, px = -oz, pz = ox, haut = c.y0 - c.y1, N = 40, NL = 18, evase = c.evase ?? 1.45;
  // (vol : depuis combien de secondes l'eau a passé le bord, à cette hauteur ; elle part à V0 m/s et tombe en chute libre)
  const V0 = 1.2, G = 9.8, vol = (t) => (Math.sqrt(V0 * V0 + 2 * G * t * haut) - V0) / G;
  // (amont, facultatif, 2026-10-26 : l'eau qui arrive, sur ses derniers mètres avant le bord (long), à plat, montant de pente
  // par mètre vers l'amont, dessinée avec le voile : le motif de la cascade y coule déjà, de 0,8 m/s au début à V0 au bord, et
  // passe le bord sans couture ; elle apparaît sur l'eau qui arrive. Le canal de Manai : avant, son eau finissait au bord
  // comme une vitre immobile, et la cascade partait de là, d'une autre couleur)
  const A = c.amont?.long || 0, NA = A ? Math.ceil(A / 0.2) : 0, KA = A ? (V0 / 0.8 - 1) / A : 0;
  const pos = [], uv = [], brin = [], vols = [], idx = [];
  const nappe = (nl, b, s0, s1, avance, bombe0, large0, ecart, na = 0) => {
    const base = pos.length / 3;
    for (let i = -na; i <= N; i++) {
      if (i < 0) {
        // (d mètres avant le bord, un rien au-dessus de l'eau du canal)
        const d = (A * -i) / na;
        for (let j = 0; j <= nl; j++) {
          const f = j / nl, lat = (s0 + (s1 - s0) * f) * large0;
          pos.push(c.x - ox * d + px * lat, c.y0 + c.amont.pente * d + 0.006, c.z - oz * d + pz * lat);
          uv.push(f, -d);
          brin.push(b);
          vols.push(-(d + (KA * d * d) / 2) / V0);
        }
        continue;
      }
      const t = i / N, y = c.y0 - haut * t, sort = avance * Math.sqrt(t) + 0.25 * Math.min(1, t * 8), large = large0 * (1 + (evase - 1) * t);
      for (let j = 0; j <= nl; j++) {
        const f = j / nl, s = s0 + (s1 - s0) * f, bombe = bombe0 * (1 - 4 * (f - 0.5) ** 2) * Math.min(1, t * 4) + 0.05 * Math.sin(s * 9 + t * 5 + b) * Math.min(1, t * 6);
        // (les filets partent de l'eau qui arrive, dans sa largeur, puis s'écartent : ceux des côtés partaient du haut des
        // murs du canal de Manai)
        const lat = s * large * (b ? 0.66 + 0.34 * Math.min(1, t * 5) : 1) + ecart * t * Math.sign(s);
        pos.push(c.x + ox * (sort + bombe) + px * lat, y, c.z + oz * (sort + bombe) + pz * lat);
        uv.push(f, t * haut);
        brin.push(b);
        vols.push(vol(t));
      }
    }
    for (let i = 0; i < N + na; i++) for (let j = 0; j < nl; j++) { const a0 = base + i * (nl + 1) + j, b0 = a0 + 1, d = a0 + nl + 1, f = d + 1; idx.push(a0, d, b0, b0, d, f); }
  };
  nappe(NL, 0, -0.5, 0.5, c.avance, 0.18, c.large, 0, NA);
  // (les filets, un peu devant le voile, de part et d'autre)
  [[-0.62, -0.42, 1.12, 0.35], [-0.3, -0.12, 1.2, 0.1], [0.05, 0.22, 1.16, 0.05], [0.34, 0.5, 1.1, 0.2], [0.58, 0.72, 1.04, 0.45]].forEach(([s0, s1, k, ecart], i) => nappe(3, i + 1, s0, s1, c.avance * k, 0.08, c.large, ecart));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('brin', new THREE.Float32BufferAttribute(brin, 1));
  g.setAttribute('vol', new THREE.Float32BufferAttribute(vols, 1));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      ecume: { value: new THREE.Color(P.ecume) }, vert: { value: new THREE.Color(lieu.eau?.clair || P.eauClaire) }, temps: { value: 0 }, nuit: { value: 0 }, haut: { value: haut }, large: { value: c.large }, amont: { value: A },
    }]),
    vertexShader: `
      attribute float brin, vol;
      varying vec2 vUv;
      varying float vBrin, vVol;
      varying vec3 vMonde;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vBrin = brin;
        vVol = vol;
        vec4 monde = modelMatrix * vec4(position, 1.0);
        vMonde = monde.xyz;
        vec4 mvPosition = viewMatrix * monde;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    // (refait le 2026-10-26, « juste une sorte d'image fixe, sans écoulement » : le motif glissait de temps × une vitesse qui
    // dépendait de la hauteur, et se tassait un peu plus à chaque seconde ; au bout d'une minute, des traits fins couchés qui
    // scintillaient. Maintenant le motif est accroché à l'eau : il dépend de l'instant où elle a passé le bord (vol − temps) ;
    // il tombe avec elle, s'étire à mesure qu'elle accélère, et ne change pas de forme avec le temps. Ses bruits se répètent en
    // hauteur au bout de CYCLE secondes : le temps est pris modulo CYCLE, et reste petit (les grands nombres abîmaient le hasard)
    fragmentShader: `
      uniform vec3 ecume, vert;
      uniform float temps, nuit, haut, large, amont;
      varying vec2 vUv;
      varying float vBrin, vVol;
      varying vec3 vMonde;
      #include <fog_pars_fragment>
      ${LAMPES_GLSL}
      ${EAU_GLSL}
      const float CYCLE = 20.0;
      // un bruit lisse qui se répète tous les per.y carreaux en hauteur (et per.x en travers)
      float bruitC(vec2 p, vec2 per) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        vec2 i0 = mod(i, per), i1 = mod(i + 1.0, per);
        float a = hasardE(i0), b = hasardE(vec2(i1.x, i0.y)), c = hasardE(vec2(i0.x, i1.y)), d = hasardE(i1);
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      void main() {
        float u = vUv.x, t = vUv.y / haut, b = vBrin, filet = step(0.5, b);
        // (am : en amont du bord, de 0 au bord à 1 au début de l'eau qui arrive ; 0 dans la chute)
        float am = amont > 0.0 ? clamp(-vUv.y / amont, 0.0, 1.0) : 0.0;
        // ph : l'instant où cette eau a passé le bord (à CYCLE près) ; k carreaux par seconde de chute : k × CYCLE carreaux
        float ph = vVol - mod(temps, CYCLE);
        // (les carreaux en travers : tant par mètre de large, en haut ; un filet fait un cinquième du voile)
        float L = large * mix(1.0, 0.18, filet);
        // des masses d'eau (larges, lentes) ; des fils d'argent, et des fils plus fins encore (ceux-là s'effacent quand ils ne
        // font plus qu'un pixel : ils scintillaient au loin)
        float masse = bruitC(vec2(u * max(1.5, 2.0 * L) + b * 3.1 + 9.0, ph * 0.9), vec2(1e4, 18.0));
        float c1 = max(3.0, 9.0 * L), c2 = max(6.0, 21.0 * L);
        float n1 = bruitC(vec2(u * c1 + b * 7.3, ph * 4.0), vec2(1e4, 80.0));
        float n2 = mix(bruitC(vec2(u * c2 + b * 13.1 + 4.0, ph * 9.0), vec2(1e4, 180.0)), 0.5, smoothstep(0.25, 0.6, fwidth(u * c2)));
        // les fils sont coupés en tirets (mêmes colonnes, de courts morceaux), et l'eau passe par paquets : des bandes plus
        // blanches en travers. Ce sont eux qu'on voit descendre (un fil long qui glisse le long de lui-même semble immobile)
        float tiret = smoothstep(0.36, 0.56, bruitC(vec2(u * c1 + b * 7.3 + 17.0, ph * 14.0), vec2(1e4, 280.0)));
        float paquet = bruitC(vec2(u * max(1.0, 0.6 * L) + b * 2.3 + 5.0, ph * 3.2), vec2(1e4, 64.0));
        float fil = n1 * 0.62 + n2 * 0.38, traine = smoothstep(0.46, 0.72, fil) * mix(0.3, 1.0, tiret), eclat = smoothstep(0.7, 0.9, n2) * tiret;
        // vers le bas, le voile se déchire : des trous s'ouvrent entre les fils, là où passe moins d'eau ; les filets se
        // défont en gouttes
        float trou = smoothstep(0.22 + 0.36 * t, 0.5 + 0.3 * t, fil * 0.55 + masse * 0.45 + 0.18 - 0.1 * filet * t);
        // la lame claire et verte qui passe le bord, puis l'eau blanchit ; plus claire sur les fils, un peu d'ombre sur les
        // côtés du voile (il est bombé) et entre les fils
        vec3 c = mix(vert * 1.08, ecume, clamp(0.2 * (1.0 - 0.6 * am) + 0.8 * smoothstep(0.0, 0.14, t) * (0.6 + 0.3 * traine + 0.1 * paquet), 0.0, 1.0));
        c *= (0.8 + 0.16 * traine + 0.1 * eclat + 0.08 * paquet + 0.06 * (1.0 - abs(u * 2.0 - 1.0))) * (1.0 - 0.18 * am);
        // les bords : déchirés par les masses d'eau, qui descendent avec elle
        float ondule = 0.07 * (masse - 0.5) + 0.04 * (n1 - 0.5);
        float bord = smoothstep(0.0, mix(0.14, 0.3, filet) + ondule, u) * (1.0 - smoothstep(mix(0.86, 0.7, filet) - ondule, 1.0, u));
        float a = (0.34 + 0.58 * traine + 0.08 * masse + 0.14 * paquet) * bord * mix(1.0, trou, mix(0.65, 0.85, filet)) + 0.16 * smoothstep(0.75, 1.0, t) * bord;
        // (en haut, la lame d'eau pleine, qui continue l'eau qui arrive)
        a = max(a, (1.0 - smoothstep(0.0, 0.06, t)) * bord * mix(0.88, 0.6, filet));
        // (l'eau qui arrive : pleine au bord ; en amont, on voit surtout ses traînées, puis elle s'efface sur celle du canal)
        if (am > 0.0) a = bord * (0.88 - am * (0.5 - 0.4 * traine)) * (1.0 - smoothstep(0.25, 1.0, am));
        vec3 lampe = c * lumiereLampes(vMonde, vec3(0.0, 1.0, 0.0));
        c *= mix(vec3(1.0), vec3(0.3, 0.34, 0.5), nuit);
        c += lampe * 0.9;
        gl_FragColor = vec4(c, clamp(a, 0.0, 0.95));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  Object.assign(mat.uniforms, lampes, uniformesEau(lieu, ciel));
  const voile = new THREE.Mesh(g, mat);
  voile.renderOrder = 2;
  // l'écume, en bas : une ellipse qui bouillonne sur l'eau (le long de la paroi, sur toute la largeur du voile ; vers le
  // large, quelques mètres), plus blanche là où tombe le voile
  const bx = c.x + ox * c.avance, bz = c.z + oz * c.avance, Ra = c.large * evase * 0.5 + 1.3, Rb = 2.4 + 0.15 * c.large;
  const ge = new THREE.CircleGeometry(1, 48);
  ge.rotateX(-Math.PI / 2);
  ge.applyMatrix4(new THREE.Matrix4().set(px * Ra, 0, ox * Rb, bx + ox * 0.4, 0, 1, 0, c.y1 + 0.03, pz * Ra, 0, oz * Rb, bz + oz * 0.4, 0, 0, 0, 1));
  const matE = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      ecume: { value: new THREE.Color(P.ecume) }, centre: { value: new THREE.Vector3(bx, c.y1, bz) }, axes: { value: new THREE.Vector4(px / Ra, pz / Ra, ox / Rb, oz / Rb) }, temps: { value: 0 }, nuit: { value: 0 },
    }]),
    vertexShader: `
      varying vec3 vMonde;
      #include <fog_pars_vertex>
      void main() {
        vec4 monde = modelMatrix * vec4(position, 1.0);
        vMonde = monde.xyz;
        vec4 mvPosition = viewMatrix * monde;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 ecume, centre;
      uniform vec4 axes;
      uniform float temps, nuit;
      varying vec3 vMonde;
      #include <fog_pars_fragment>
      ${EAU_GLSL}
      // (comme le voile : un bruit qui se répète, en angle tout autour et en rayon, et le temps modulo 10 s)
      float bruitC(vec2 p, vec2 per) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        vec2 i0 = mod(i, per), i1 = mod(i + 1.0, per);
        float a = hasardE(i0), b = hasardE(vec2(i1.x, i0.y)), c = hasardE(vec2(i0.x, i1.y)), d = hasardE(i1);
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      void main() {
        vec2 d = vMonde.xz - centre.xz, e = vec2(dot(d, axes.xy), dot(d, axes.zw));
        float r = length(e), ang = atan(e.x, e.y) / 6.2831853 + 0.5, tm = mod(temps, 10.0);
        // des bouillons qui s'écartent du pied de la chute
        float b = bruitC(vec2(ang * 24.0, r * 6.0 - tm * 2.4), vec2(24.0, 24.0)) * 0.6 + bruitC(vec2(ang * 56.0 + 3.0, r * 14.0 - tm * 1.6), vec2(56.0, 16.0)) * 0.4;
        float a = (1.0 - smoothstep(0.15, 1.0, r)) * smoothstep(0.3, 0.75, b + 0.35 * (1.0 - r));
        // (des cercles d'écume qui s'écartent du pied de la chute)
        float cercles = smoothstep(0.72, 1.0, sin(r * 22.0 - mod(temps, 19.634954) * 3.2 + b * 2.0)) * (1.0 - smoothstep(0.35, 1.0, r)) * 0.55;
        gl_FragColor = vec4(ecume * mix(1.0, 0.35, nuit), max(a * 0.9, cercles));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const ecume = new THREE.Mesh(ge, matE);
  ecume.renderOrder = 2;
  const morceaux = [voile, ecume];
  // l'arc-en-ciel : un arc pâle dans la brume, tourné vers la gorge ; seulement le jour
  if (c.arcEnCiel) {
    const ra = c.arcEnCiel, ga = new THREE.RingGeometry(ra * 0.82, ra, 48, 1, 0.15, Math.PI - 0.3);
    const matA = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { r0: { value: ra * 0.82 }, r1: { value: ra }, nuit: { value: 0 }, temps: { value: 0 } },
      vertexShader: `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float r0, r1, nuit, temps;
        varying vec2 vP;
        void main() {
          float k = (length(vP) - r0) / (r1 - r0), ang = atan(vP.y, vP.x);
          vec3 c = clamp(vec3(abs(k * 6.0 - 3.0) - 1.0, 2.0 - abs(k * 6.0 - 2.0), 2.0 - abs(k * 6.0 - 4.0)), 0.0, 1.0);
          float a = sin(k * 3.14159) * smoothstep(0.15, 0.8, sin(ang)) * (0.85 + 0.15 * sin(temps * 0.7)) * (1.0 - nuit) * 0.22;
          gl_FragColor = vec4(c * a, 1.0);
        }`,
    });
    const arc = new THREE.Mesh(ga, matA);
    arc.position.set(bx + ox * 1.6, c.y1 - ra * 0.25, bz + oz * 1.6);
    arc.rotation.y = Math.atan2(ox, oz);
    arc.renderOrder = 3;
    morceaux.push(arc);
  }
  return morceaux;
}

/**
 * La Voie lactée : le grand cercle perpendiculaire à cet axe. Il touche l'horizon au nord-nord-est (et au
 * sud-sud-ouest) et passe près du zénith : vue vers le nord, elle se lève de l'horizon comme sur les photos.
 */
const VOIE_LACTEE = new THREE.Vector3(0.95, 0.15, 0.27).normalize();

/** Le ciel : un dégradé de l'horizon au zénith, et la lueur du soleil ; la nuit, la lueur de la Voie lactée. */
function creerCiel(P, soleil) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      haut: { value: new THREE.Color(P.cielHaut) }, horizon: { value: new THREE.Color(P.horizon) },
      dirSoleil: { value: new THREE.Vector3(...soleil).normalize() }, nuit: { value: 0 }, voie: { value: VOIE_LACTEE },
      ...(VIE ? { couchant: { value: new THREE.Vector4() }, disque: { value: new THREE.Vector4(1, 0.95, 0.85, 1) } } : {}),
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 haut, horizon, dirSoleil, voie;
      uniform float nuit;
      varying vec3 vDir;${VIE ? COUCHANT_GLSL : ''}
      float hasard3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float bruit3(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hasard3(i), hasard3(i + vec3(1, 0, 0)), f.x), mix(hasard3(i + vec3(0, 1, 0)), hasard3(i + vec3(1, 1, 0)), f.x), f.y),
          mix(mix(hasard3(i + vec3(0, 0, 1)), hasard3(i + vec3(1, 0, 1)), f.x), mix(hasard3(i + vec3(0, 1, 1)), hasard3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = mix(horizon, haut, pow(clamp(d.y, 0.0, 1.0), 0.5));
        float s = max(dot(d, dirSoleil), 0.0);
        ${VIE ? 'c = cielDuSoir(c, d, dirSoleil);' : 'c += vec3(1.0, 0.95, 0.85) * (pow(s, 900.0) * 1.5 + pow(s, 14.0) * 0.12) * (1.0 - nuit);'}
        // la Voie lactée : une bande laiteuse en nuages d'étoiles (du bruit à trois échelles), plus claire en
        // son milieu, coupée d'une traînée sombre (les poussières), au-dessus de l'horizon
        if (nuit > 0.01) {
          float v = dot(d, voie);
          if (abs(v) < 0.6) {
            float nuage = 0.35 + 0.65 * (bruit3(d * 7.0) * 0.55 + bruit3(d * 19.0) * 0.3 + bruit3(d * 47.0) * 0.15);
            float poussiere = 1.0 - 0.6 * exp(-pow(v - 0.03 - 0.05 * (bruit3(d * 5.0) - 0.5), 2.0) * 1400.0) * smoothstep(0.35, 0.6, bruit3(d * 11.0 + 3.0));
            float bande = (exp(-v * v * 45.0) * 0.3 + exp(-v * v * 320.0) * 0.26) * nuage * nuage * poussiere;
            c += mix(vec3(0.6, 0.64, 0.86), vec3(0.95, 0.88, 0.8), smoothstep(0.5, 0.9, nuage)) * nuit * smoothstep(0.0, 0.12, d.y) * bande;
          }
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

/** Un tirage au hasard toujours le même (mulberry32) : le ciel étoilé ne change pas d'une visite à l'autre. */
function tirage(graine) {
  return () => {
    graine = (graine + 0x6d2b79f5) | 0;
    let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Les étoiles (la nuit seulement : jeu.nuit) : des points d'un ou deux pixels sur la voûte, et la Voie
 * lactée, un ruban plus dense qui traverse le ciel. Enfant du ciel : elles suivent la caméra.
 */
function creerEtoiles() {
  const hasard = tirage(1785);
  const pos = [], prm = [];
  const n = VOIE_LACTEE;
  const d = new THREE.Vector3();
  let champ = 0, lacte = 0;
  while (champ < 1800 || lacte < 2600) {
    d.set(hasard() * 2 - 1, hasard() * 2 - 1, hasard() * 2 - 1);
    if (d.lengthSq() > 1 || d.lengthSq() < 0.01) continue;
    d.normalize();
    const dansLaVoie = lacte < 2600 && (champ >= 1800 || hasard() < 0.6);
    if (dansLaVoie) d.addScaledVector(n, -d.dot(n) * (1 - 0.22 * hasard())).normalize();
    if (d.y < -0.02) continue;
    if (dansLaVoie) lacte++; else champ++;
    pos.push(d.x * 4000, d.y * 4000, d.z * 4000);
    prm.push(hasard(), dansLaVoie ? (hasard() < 0.85 ? 1.5 : 2.3) : (hasard() < 0.7 ? 1.7 : 2.9));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('prm', new THREE.Float32BufferAttribute(prm, 2));
  const mat = new THREE.ShaderMaterial({
    depthWrite: false, fog: false, transparent: true, blending: THREE.AdditiveBlending,
    uniforms: { nuit: { value: 0 }, temps: { value: 0 }, echelle: { value: 1 } },
    vertexShader: `
      attribute vec2 prm;
      uniform float temps, echelle;
      varying float vEclat;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = prm.y * echelle;
        vEclat = (prm.y > 1.5 ? 1.0 : 0.62) * (0.75 + 0.25 * sin(temps * (2.0 + prm.x * 3.0) + prm.x * 60.0));
      }`,
    fragmentShader: `
      uniform float nuit;
      varying float vEclat;
      void main() {
        if (nuit < 0.05) discard;
        // un point rond, plus vif au centre (ajouté à la lumière du ciel)
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        gl_FragColor = vec4(vec3(1.0, 0.97, 0.88) * vEclat * smoothstep(0.35, 1.0, nuit) * (1.0 - smoothstep(0.15, 0.5, r)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = -9;
  return points;
}

/**
 * Les rais de lumière (2026-10-24) : dans les sous-bois (sous les cèdres du sanctuaire de Gokayama, dans la clairière du
 * marchand…), le soleil tombe entre les arbres en faisceaux pâles, penchés comme lui, rayés et qui ondulent doucement
 * (la poussière dans la lumière). Additifs, effacés en haut, en bas, sur leurs bords vus de biais, tout près de l'œil
 * (on passe dedans) et au loin ; éteints la nuit. lieu.rais : [{ x, z, y (sinon le sol), haut (m), r0, r1 (le rayon en
 * haut, en bas), force }].
 */
function creerRais(lieu) {
  if (!lieu.rais?.length) return null;
  const s = new THREE.Vector3(...lieu.soleil).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), s);
  const pos = [], uv = [], prm = [], idx = [];
  lieu.rais.forEach((r, i) => {
    const haut = r.haut || 9, y = r.y ?? lieu.monde.hauteur(r.x, r.z);
    const g = new THREE.CylinderGeometry(r.r0 ?? 0.4, r.r1 ?? 1.3, haut, 18, 1, true);
    g.applyQuaternion(q);
    g.translate(r.x + s.x * haut * 0.5, y + s.y * haut * 0.5 - 0.3, r.z + s.z * haut * 0.5);
    const k = pos.length / 3, p = g.attributes.position, u = g.attributes.uv;
    for (let j = 0; j < p.count; j++) { pos.push(p.getX(j), p.getY(j), p.getZ(j)); uv.push(u.getX(j), u.getY(j)); prm.push(r.force ?? 0.09, i * 1.618); }
    for (const j of g.index.array) idx.push(k + j);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('prm', new THREE.Float32BufferAttribute(prm, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { temps: { value: 0 }, nuit: { value: 0 } },
    vertexShader: `
      attribute vec2 prm;
      varying vec2 vUv;
      varying float vFace;
      varying float vForce;
      varying float vGraine;
      varying float vLoin;
      void main() {
        vUv = uv;
        vForce = prm.x;
        vGraine = prm.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
        vLoin = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float temps, nuit;
      varying vec2 vUv;
      varying float vFace;
      varying float vForce;
      varying float vGraine;
      varying float vLoin;
      void main() {
        float a = vForce * smoothstep(0.0, 0.3, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y)) * vFace * vFace;
        // des stries qui tournent lentement, la poussière qui monte et descend dans la lumière
        a *= 0.55 + 0.45 * sin(vUv.x * 6.2832 * 4.0 + vGraine + temps * 0.15) * sin(vUv.x * 6.2832 * 7.0 - vGraine * 2.0 - temps * 0.11);
        a *= 0.8 + 0.2 * sin(vUv.y * 9.0 - temps * 0.6 + vGraine);
        a *= smoothstep(2.0, 6.0, vLoin) * (1.0 - smoothstep(70.0, 140.0, vLoin)) * (1.0 - nuit);
        gl_FragColor = vec4(vec3(1.0, 0.95, 0.78) * max(a, 0.0), 1.0);
      }`,
  }));
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}

/**
 * La vapeur (les fumerolles, les marmites, le sauna) : des bouffées blanches aux bords doux qui montent,
 * grossissent et s'effacent. lieu.vapeurs : [{ x, z, y (sinon
 * le sol), n (bouffées), haut (m), large (m), taille (m), opacite (1 par défaut : 2026-10-27, Beppu, des fumées plus
 * légères, en bouffées plus nombreuses et plus grandes, qui se fondent en panache au lieu de faire un chapelet de boules) }].
 */
function creerVapeurs(lieu) {
  const pos = [], prm = [], opa = [], bouffees = [];
  for (const s of lieu.vapeurs || []) {
    const y = s.y ?? lieu.monde.hauteur(s.x, s.z);
    const n = s.n || 12;
    for (let i = 0; i < n; i++) bouffees.push([(i * 0.618034) % 1, s.x, y, s.z, i / n + 0.37 * Math.sin(i * 12.9898 + s.x * 3.1), s.haut || 3, s.large || 0.6, s.taille || 1, s.opacite ?? 1]);
  }
  // (le style doux : rangées de sorte que n'importe quel début de la liste en garde autant à chaque source et à chaque hauteur ; densite, V4.1)
  if (DOUX) bouffees.sort((a, b) => a[0] - b[0]);
  for (const [, x, y, z, a, haut, large, taille, o] of bouffees) { pos.push(x, y, z); prm.push(a, haut, large, taille); opa.push(o); }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('prm', new THREE.Float32BufferAttribute(prm, 4));
  g.setAttribute('opa', new THREE.Float32BufferAttribute(opa, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { temps: { value: 0 }, hauteurEcran: { value: 300 }, ...(DOUX ? { corps: { value: 1 } } : {}), couleur: { value: new THREE.Color('#ffffff') }, ombre: { value: new THREE.Color('#cbd5dc') }, nuit: { value: 0 }, souffle: { value: new THREE.Vector2(0.7, 0) } },
    vertexShader: `
      attribute vec4 prm;
      attribute float opa;
      uniform vec2 souffle; // (où le vent la pousse ; le temps vivant la fait tourner avec lui)
      uniform float temps, hauteurEcran;${DOUX ? '\n      uniform float corps;' : ''}
      varying float vAlpha;
      void main() {
        float age = fract(temps * 0.2 + prm.x);
        float g = prm.x * 43.7;
        vec3 p = position + vec3(sin(g + temps * 0.9) * prm.z * age + age * age * souffle.x, age * prm.y, cos(g * 1.3 + temps * 0.7) * prm.z * age + age * age * souffle.y);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(prm.w * mix(0.3, 1.4, sqrt(age)) * projectionMatrix[1][1] * hauteurEcran * 0.5 / max(-mv.z, 0.1), hauteurEcran * 0.3);
        vAlpha = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.45, 1.0, age)) * 0.85 * smoothstep(2.0, 4.5, -mv.z) * opa${DOUX ? ' * corps' : ''};
        // (une bouffée qui ne se voit pas : contre l'œil, elle repeignait un tiers de l'écran pour rien ; V4.1)
        if (vAlpha <= ${DOUX ? '0.004' : '0.0'}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 couleur, ombre;
      uniform float nuit;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c);
        if (r > 0.5) discard;
        vec3 v = mix(couleur, ombre, smoothstep(-0.1, 0.4, c.y));
        // (la nuit, un gris bleuté pâle : plus sombre, la vapeur des enfers de Beppu passait pour de la fumée, 2026-10-27)
        gl_FragColor = vec4(v * mix(vec3(1.0), vec3(0.5, 0.54, 0.62), nuit), vAlpha * ${DOUX ? '0.4 /* (le style doux : on voit ce qu\'elle voile, l\'eau, les panneaux) */' : '0.75'} * (1.0 - smoothstep(0.15, 0.5, r)));
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  /** (le style doux) La part des bouffées qu'on dessine (qualite.js) : moins nombreuses, un peu plus épaisses, le panache reste le même. */
  points.densite = (k) => { g.setDrawRange(0, Math.ceil(opa.length * k)); mat.uniforms.corps.value = k ** -0.7; };
  return points;
}

/**
 * La nuit (0 : le jour, 1 : la nuit) : la lumière du ciel et du soleil passent au bleu de la lune, le ciel
 * au bleu nuit, la brume et l'eau s'assombrissent, les étoiles s'allument.
 */
const NUIT = { ciel: '#3c4c8c', sol: '#2a2838', ambiance: 0.75, lune: '#9fb2ff', force: 0.45, haut: '#0b1130', horizon: '#223061' };
const couleursNuit = { a: new THREE.Color(), b: new THREE.Color() };
function appliquerNuit(v) {
  const L = M.jour.lumiere, P = M.jour, { a, b } = couleursNuit, N = M.lieu.nuit ? { ...NUIT, ...M.lieu.nuit } : NUIT; // (lieu.nuit : le sable des dunes, sous la lune ; 2026-11-02)
  const melange = (cible, jour, nuit) => cible.copy(a.set(jour)).lerp(b.set(nuit), v);
  M.hemi.intensity = L.ambiance + (N.ambiance - L.ambiance) * v;
  melange(M.hemi.color, L.ciel, N.ciel);
  M.hemiBase.intensite = M.hemi.intensity;
  M.hemiBase.couleur.copy(M.hemi.color);
  melange(M.hemi.groundColor, L.sol, N.sol);
  M.soleil.intensity = L.force + (N.force - L.force) * v;
  melange(M.soleil.color, L.soleil, N.lune);
  const u = M.ciel.material.uniforms;
  melange(u.haut.value, P.cielHaut, N.haut);
  melange(u.horizon.value, P.horizon, N.horizon);
  u.nuit.value = v;
  scene.fog.color.copy(u.horizon.value);
  M.mats.brume.couleur.value.copy(u.horizon.value);
  if (M.eau) M.eau.material.uniforms.nuit.value = v;
  for (const c of M.courants) c.material.uniforms.nuit.value = v;
  if (M.vapeurs) M.vapeurs.material.uniforms.nuit.value = v;
  if (M.rais) M.rais.material.uniforms.nuit.value = v;
  M.etoiles.material.uniforms.nuit.value = v;
  if (M.nuages) { M.nuages.material.uniforms.nuit.value = v; M.nuages.material.uniforms.horizon.value.copy(u.horizon.value); }
  M.mats.lueur.value = v; // les lanternes s'allument
  M.mats.eauSol.value.w = v;
  M.finale.nuit(v); // la lueur des lanternes
}

// ---------------------------------------------------------------- Les textes, l'interface
const textesDe = (L, cle) => L.textes[langue]?.[cle] ?? L.textes.en[cle];
const tx = (cle) => textesDe(M.lieu, cle);
const nomDe = (L) => L.nom[langue] || L.nom.en;
// (sur un téléphone, le nom entier passait sous le compteur de tampons : « Dunes de Totto », « Château de Him » ; 2026-11-04, à la sortie de Tottori. Là, le nom court du lieu, s'il en a un)
const ecranEtroit = matchMedia('(max-width: 460px)');
/** Le nom du lieu dans une phrase (« les Trente Bouddhas » : textes.js en fait « aux », « des ») ; sinon son nom. */
const phraseDe = (L) => L.phrase?.[langue] || nomDe(L);
/** Un texte du compagnon e (textes.js : compagnons) ; tc : celui du compagnon choisi. */
const tcDe = (e, cle) => (TEXTES[langue].compagnons?.[e] ?? TEXTES.en.compagnons[e])[cle];
const tc = (cle) => tcDe(espece || 'kon', cle);
const nomQui = (qui) => (qui === 'kon' || qui === 'compagnon' ? tc('nom') : tx('noms')?.[qui] || '');
const texteTampon = (L, tp) => {
  const [nom, indice] = textesDe(L, 'tampons')[tp.id];
  return { nom, indice };
};

/** Le voyageur réagit (expressions.js) : une expression, quelques secondes ; douce : sauf s'il en a déjà une. Sans effet dans l'ancien style. */
const reagir = (nom, duree = 1.8, o) => M?.joueur?.expression(nom, { duree, ...o });
/** Ce que dit une page se lit sur son visage : elle s'exclame, elle demande, elle laisse en suspens (les mêmes signes dans les trois langues). */
function ecouter(texte) {
  const fin = String(texte).replace(/[\s»”"')）」』]+$/u, '').slice(-1);
  if (fin === '!' || fin === '！') reagir('joie', 2.2, { douce: true });
  else if (fin === '?' || fin === '？') reagir('curieux', 2.4, { douce: true });
  else if (fin === '…') reagir('attentif', 2.4, { douce: true });
}
/** Une page de dialogue : le voyageur y réagit ; celui qui la dit aussi, s'il est tout près (visages.js) ; quand c'est le compagnon qui parle, il l'écoute. */
const aPage = (texte, qui) => { ecouter(texte); M?.visages?.dire(texte, qui === tc('nom')); };
const dialogue = creerDialogue({ boite: $('.dialogue'), nom: $('.dialogue-nom'), texte: $('.dialogue-texte'), suite: $('.dialogue-suite'), choix: $('.dialogue-choix') }, son, aPage);
// le carnet montre tous les lieux, dans l'ordre de LIEUX (leurs infos suffisent : pas besoin de les construire)
const carnet = creerCarnet({ fond: $('.fond-carnet'), page: $('.carnet') }, {
  lieux: () => Object.values(LIEUX).map(({ infos: L }) => ({ id: L.id, nom: nomDe(L), nomJa: L.nomJa, tampons: L.tampons, textes: L.textes, role: L.role })),
  t, texteLieu: texteTampon,
  // la récompense de tous les tampons du lieu (tenues.js), gagnée ou à gagner
  recompense: (L, complet) => {
    const p = recompenseDu(L.id);
    if (!p) return '';
    const T = t('tenue');
    return `<p class="carnet-recompense${complet ? ' gagnee' : ''}">${icone(p.id, sorte, 44)}<span>${(complet ? T.recompenseGagnee : T.recompense)(nomPiece(p.id))}</span></p>`;
  },
  // son secret : trouvé (un koban doré), ou, une fois tous les tampons trouvés, qu'il en reste un ; et les koban qu'on a
  secret: (L, complet) => {
    const id = SECRETS[L.id], T = t('tresors');
    let h = '';
    if (id && secretTrouve(id)) h = `<p class="carnet-secret trouve">${dessinKoban(30, `c-${id}`)}<span>${T.carnetSecretTrouve(T.secrets[id])}</span></p>`;
    // (ce qu'on sait déjà de lui, quand le lieu a une piste : Nagoro)
    else if (id && M.lieu?.id === L.id && M.lieu.piste?.()) { const [cle, k] = M.lieu.piste(); h = `<p class="carnet-secret"><span class="point">？</span><span>${tx(cle)[k]}</span></p>`; }
    else if (id && complet) h = `<p class="carnet-secret"><span class="point">？</span><span>${T.carnetSecret}</span></p>`;
    // (un secret en plus, une fois trouvé : la grotte de l'ermite des Trente Bouddhas)
    for (const e of SECRETS_EN_PLUS[L.id] || []) if (secretTrouve(e)) h += `<p class="carnet-secret trouve">${dessinKoban(30, `c-${e}`)}<span>${T.carnetSecretTrouve(T.secrets[e])}</span></p>`;
    // (le rôle du compagnon, role.js : où l'on en est du sumo ou du concours du lieu)
    if (ROLE && L.role?.jeu === 'sumo') h += carnetSumo(L.id, langue);
    if (ROLE && L.role?.jeu === 'concours') h += carnetConcours(L.id, langue);
    if (ROLE) h += carnetTalents(L, langue);
    if (kobanTrouves() > 0) h += `<p class="carnet-koban">${dessinKoban(22, 'c-total')}<span>${T.carnetKoban(koban())}</span></p>`;
    return h;
  },
});
/** Le nom (dans la langue du moment) et la description d'une pièce de tenue, pour le voyageur s. */
// (la casquette ou le chapeau de paille, la veste rouge ou le chemisier rose : selon le voyageur)
const clePiece = (id, s = sorte) => (id === 'defaut' ? (s === 'fille' ? 'defautFille' : 'defautGarcon')
  : id === 'habit-defaut' ? (s === 'fille' ? 'habitFille' : 'habitGarcon') : id === 'sac' ? (s === 'fille' ? 'sacFille' : 'sacGarcon') : id);
const nomPiece = (id, s) => t('tenue').noms[clePiece(id, s)];
const descriptionPiece = (id, s) => t('tenue').descriptions[clePiece(id, s)];

function majInterface() {
  const L = M.lieu;
  document.documentElement.lang = langue;
  document.title = `${nomDe(L)} · ${t('titrePage')} · Random Japan Place`;
  $('.titre-nom').textContent = (ecranEtroit.matches && L.nomCourt?.[langue]) || nomDe(L);
  $('.titre-ja').textContent = langue === 'ja' ? (ecranEtroit.matches && L.nomCourt?.en) || L.nom.en : L.nomJa;
  for (const [s, cle] of [['.retour', 'retour'], ['.btn-carnet', 'carnet'], ['.btn-menu', 'menu']]) {
    $(s).title = t(cle);
    $(s).setAttribute('aria-label', t(cle));
  }
  $('.btn-tenue').title = t('tenue').titre;
  $('.btn-tenue').setAttribute('aria-label', t('tenue').titre);
  if (etat.mode === 'tenue') majGarderobe();
  $('.retour').href = `../#${L.carte}`;
  $('.aide').textContent = tactile ? t('aideTel') : t('aideOrdi');
  majCompteur();
}
function majCompteur() {
  const n = (lireTampons()[M.lieu.id] || []).length;
  $('.carnet-n').textContent = `${n}/${M.lieu.tampons.length}`;
}

// ---------------------------------------------------------------- Les commandes
const tactile = matchMedia('(pointer: coarse)').matches;
const touches = new Set();
const joy = { x: 0, y: 0, id: null };
let coursAuPouce = false;
const ACTION = ['KeyE', 'Space', 'Enter', 'NumpadEnter'];
// un petit jeu qui prend les appuis sur A (jeu.capterAppuis : les nouilles de Takachiho) : la fonction qui les reçoit
let appuis = null;
addEventListener('keydown', (e) => {
  son.reveiller();
  if (etat.mode === 'video') return;
  if (dialogue.ouvert()) {
    if (!e.repeat && ACTION.includes(e.code)) dialogue.appuyer();
    else if (['ArrowUp', 'KeyW'].includes(e.code)) dialogue.deplacer(-1);
    else if (['ArrowDown', 'KeyS'].includes(e.code)) dialogue.deplacer(1);
    else if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) dialogue.cote();
    else if (e.code === 'Escape') dialogue.annuler();
    e.preventDefault();
    return;
  }
  if (appuis) { if (!e.repeat && ACTION.includes(e.code)) appuis(); e.preventDefault(); return; }
  if (etat.mode === 'danse') { e.preventDefault(); arreterDanse(); return; }
  if (e.code === 'Escape') { fermerTout(); return; }
  if (etat.mode === 'plan') { if (!e.repeat && (e.key === 'm' || e.key === 'M')) fermerTout(); return; }
  if (etat.mode !== 'jeu') return;
  if (ACTION.includes(e.code)) { e.preventDefault(); if (!e.repeat) agir(); return; }
  if (e.key === 'c' || e.key === 'C') { ouvrirCarnet(); return; }
  if ((e.key === 'm' || e.key === 'M') && !e.repeat) { miniCarte.ouvrir(); return; }
  touches.add(e.code);
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => touches.delete(e.code));
// une touche lâchée hors de la page (fenêtre quittée, menu du clic droit ouvert) n'arrive jamais : le joueur
// avançait tout seul. Pas de menu sur le jeu (le clic droit y tourne la caméra), et l'on oublie les touches
// tenues dès que la page perd la main
addEventListener('blur', () => touches.clear());
addEventListener('contextmenu', (e) => { if (e.target === toile) e.preventDefault(); else touches.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) touches.clear(); });
const appuye = (...codes) => codes.some((c) => touches.has(c));

// la caméra : on la fait tourner en glissant (souris ou doigt hors du joystick) ; un appui sans glisser parle.
// Le dernier doigt posé la prend (avant le 2026-10-28, le premier la gardait : dans le navigateur de TikTok, un doigt
// levé sans pointerup la gardait pour toujours, et la caméra ne suivait plus le joueur)
let glisse = null;
toile.addEventListener('pointerdown', poserSurToile);
function poserSurToile(e) {
  son.reveiller();
  if (dialogue.ouvert()) { dialogue.appuyer(); return; }
  if (appuis) { appuis(); return; }
  if (etat.mode === 'danse') { arreterDanse(); return; }
  glisse = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
  try { toile.setPointerCapture(e.pointerId); } catch { /* un pointeur déjà levé */ }
}
toile.addEventListener('pointermove', (e) => {
  if (!glisse || e.pointerId !== glisse.id) return;
  if (etat.mode === 'tenue') {
    etat.cap += (e.clientX - glisse.x) * 0.012;
    glisse.x = e.clientX;
    return;
  }
  cam.lacet -= (e.clientX - glisse.x) * 0.0062;
  cam.tangage = Math.min(1.25, Math.max(-0.05, cam.tangage + (e.clientY - glisse.y) * 0.0045));
  glisse.x = e.clientX;
  glisse.y = e.clientY;
});
const lacher = (e) => { if (glisse && e.pointerId === glisse.id) { glisse = null; glisseFin = performance.now(); } };
toile.addEventListener('pointerup', lacher);
toile.addEventListener('pointercancel', lacher);
// (avec l'appareil photo, on peut s'approcher plus près)
toile.addEventListener('wheel', (e) => { cam.distance = Math.min(14, Math.max(etat.mode === 'photo' ? 1.6 : 3.2, cam.distance * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });

// le joystick et le bouton A (écrans tactiles)
const manette = $('.joystick');
const bouton = manette.querySelector('span');
manette.addEventListener('pointerdown', (e) => {
  // un doigt posé loin du joystick mais envoyé ici par la capture d'un doigt perdu (TikTok, voir lacherTout) : la caméra
  const r = manette.getBoundingClientRect();
  if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width * 0.75) {
    try { manette.releasePointerCapture(e.pointerId); } catch { /* pas capturé */ }
    poserSurToile(e);
    return;
  }
  son.reveiller();
  if (etat.mode === 'danse') arreterDanse();
  joy.id = e.pointerId;
  try { manette.setPointerCapture(e.pointerId); } catch { /* un pointeur déjà levé */ }
  bougerJoy(e);
});
manette.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) bougerJoy(e); });
const lacherJoy = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; bouton.style.transform = ''; };
manette.addEventListener('pointerup', lacherJoy);
manette.addEventListener('pointercancel', lacherJoy);
function bougerJoy(e) {
  const r = manette.getBoundingClientRect();
  let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const l = Math.hypot(dx, dy);
  if (l > 1) { dx /= l; dy /= l; }
  joy.x = dx; joy.y = -dy;
  bouton.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
}
$('.bouton-a').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  son.reveiller();
  if (dialogue.ouvert()) dialogue.appuyer();
  else if (appuis) appuis();
  else if (etat.mode === 'danse') arreterDanse();
  else if (etat.mode === 'jeu') agir();
});
$('.bulle-action').addEventListener('pointerdown', (e) => { e.preventDefault(); if (etat.mode === 'jeu') agir(); });
// Le navigateur de TikTok (Android, 2026-10-27 ; le propriétaire : « quand je mets le joystick vers le haut, ça avance
// tout seul ») : le doigt levé n'y arrive pas toujours en pointerup ou pointercancel, et le joystick restait poussé.
// Filmé le 2026-10-28 avec l'essai des doigts : le doigt suivant reprend alors le même pointeur, « posé de nouveau »
// (un 2e pointerdown sans pointerup), souvent loin du joystick ; capturé par le joystick, il le poussait. Un pointeur
// reposé : l'ancien doigt est parti, on lâche ce qu'il tenait avant que le nouveau ne choisisse (joystick ou caméra).
// On écoute aussi la perte du pointeur et les événements tactiles : plus aucun doigt sur le joystick, ou plus aucun
// doigt sur l'écran, et l'on lâche. Ailleurs, ils arrivent après pointerup et ne changent rien.
addEventListener('pointerdown', (e) => {
  if (e.pointerId === joy.id) {
    lacherJoy(e);
    try { manette.releasePointerCapture(e.pointerId); } catch { /* pas capturé */ }
  }
  if (glisse && e.pointerId === glisse.id) glisse = null;
}, { capture: true });
const lacherTout = () => {
  if (joy.id !== null) lacherJoy({ pointerId: joy.id });
  if (glisse) lacher({ pointerId: glisse.id });
};
manette.addEventListener('lostpointercapture', lacherJoy);
toile.addEventListener('lostpointercapture', lacher);
for (const type of ['touchend', 'touchcancel']) {
  manette.addEventListener(type, (e) => {
    if (joy.id !== null && ![...e.touches].some((t) => manette.contains(t.target))) lacherJoy({ pointerId: joy.id });
  }, { passive: true });
  addEventListener(type, (e) => { if (!e.touches.length) lacherTout(); }, { capture: true, passive: true });
}
addEventListener('blur', lacherTout);
document.addEventListener('visibilitychange', () => { if (document.hidden) lacherTout(); });
// l'essai des doigts, allumé depuis la carte (cinq appuis sur le « i » des sources : ../essai-tactile.js)
try { if (localStorage.getItem('essaiTactile')) import('../essai-tactile.js'); } catch { /* navigation privée */ }

// le carnet, le menu
$('.btn-carnet').addEventListener('click', () => ouvrirCarnet());
$('.btn-menu').addEventListener('click', () => ouvrirMenu());
$('.btn-tenue').addEventListener('click', () => ouvrirGarderobe());
$('.fond-carnet').addEventListener('click', (e) => { if (e.target === e.currentTarget || e.target.closest('.fermer')) fermerTout(); });
$('.fond-menu').addEventListener('click', (e) => { if (e.target === e.currentTarget) fermerTout(); });
function ouvrirCarnet() {
  if (etat.mode !== 'jeu') return;
  carnet.ouvrir(M.lieu.id);
  etat.mode = 'carnet';
}
function fermerTout() {
  if (carnet.ouvert()) carnet.fermer();
  miniCarte.fermer();
  $('.fond-menu').hidden = true;
  if (etat.mode === 'tenue') fermerGarderobe();
  if (etat.mode === 'boutique') fermerBoutique();
  if (etat.mode === 'photo') { if (photo.resultat()) photo.fermerResultat(); else fermerPhoto(); }
  if (etat.mode === 'danse') arreterDanse();
  if (etat.mode === 'carnet' || etat.mode === 'menu') etat.mode = 'jeu';
}

// ---------------------------------------------------------------- La mini-carte (mini-carte.js, 2026-12-22) : avec le style doux
/** Les repères du plan, selon la progression : Bunbuku, Sumi, et les tampons déjà trouvés (là où on les a trouvés). */
function reperesDuLieu() {
  const L = M.lieu, liste = [];
  for (const tp of L.tampons) {
    if (!aLeTampon(L.id, tp.id)) continue;
    const i = L.interactions.find((q) => q.tampon === tp.id || q.id === tp.id), q = i && (i.passant ? L.passants.find((r) => r.id === i.passant) : i), p = q && (q.x === undefined && q.pres ? q.pres(etat.x, etat.z) : q);
    if (p?.x !== undefined) liste.push({ sorte: 'tampon', x: p.x, z: p.z, nom: texteTampon(L, tp).nom, tampon: tp, lieuJa: L.nomJa });
  }
  if (L.marchand) liste.push({ sorte: 'boutique', x: L.marchand.x, z: L.marchand.z });
  if (L.peintre) liste.push({ sorte: 'peintre', x: L.peintre.x, z: L.peintre.z });
  return liste;
}
const miniCarte = creerMiniCarte(THREE, rendu, {
  petite: $('.mini-carte'), grande: $('.fond-plan'), langue, tactile, reperes: reperesDuLieu,
  restants: () => M.lieu.tampons.filter((tp) => !aLeTampon(M.lieu.id, tp.id)).length,
  peut: () => etat.mode === 'jeu',
  auChangement: (ouverte) => { if (ouverte) { etat.mode = 'plan'; touches.clear(); } else if (etat.mode === 'plan') etat.mode = 'jeu'; },
});

// ---------------------------------------------------------------- La garde-robe
/**
 * La caméra face au voyageur (la garde-robe, une récompense qu'on essaie), plus près ; le voyageur se tourne vers
 * elle. Elle vient du côté où elle est déjà, ou du côté le plus proche d'où rien ne cache le voyageur (un poteau,
 * un mur, une lanterne, une butte, un passant : gene). panneau : la garde-robe est ouverte ; sur un écran large,
 * le voyageur se tient alors à gauche (le panneau est à droite) ; en hauteur, en haut (le panneau est en bas). Sans
 * panneau, il est au milieu, un peu haut (la boîte de dialogue est en bas).
 */
function cadrerDeFace(panneau = true) {
  const portrait = innerWidth < innerHeight;
  // (en hauteur, le panneau prend la moitié du bas : la caméra recule, que les bois de daim tiennent dans le haut)
  const champ = portrait ? 54 : 36, D = portrait ? (panneau ? 4.3 : 3.5) : 2.9;
  const demiH = D * Math.tan(THREE.MathUtils.degToRad(champ / 2)), demiL = demiH * (innerWidth / innerHeight);
  const decale = panneau && !portrait ? 0.36 * demiL : 0, baisse = (portrait ? (panneau ? 0.43 : 0.25) : panneau ? 0 : 0.12) * demiH;
  // la caméra et le point visé pour la direction a (la droite de la caméra, qui regarde le voyageur : cos a, −sin a)
  const place = (a) => {
    const sx = Math.sin(a), cz = Math.cos(a), vx = etat.x + cz * decale, vz = etat.z - sx * decale;
    return { de: new THREE.Vector3(vx + sx * D, etat.y + 1.05, vz + cz * D), vers: new THREE.Vector3(vx, etat.y + 0.82 - baisse, vz) };
  };
  let meilleur = null;
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
    const a = cam.lacet + k * 0.4, p = place(a), g = gene(p.de);
    if (!meilleur || g < meilleur.g) meilleur = { a, p, g };
    if (g === 0) break;
  }
  etat.cap = meilleur.a;
  M.cadre = { ...meilleur.p, champ };
  camera.userData.place = false;
}
/**
 * Ce qui cache le voyageur à une caméra posée en de (0 : rien) : des rayons vers ses pieds, sa taille et sa tête,
 * au milieu et de chaque côté, contre le décor (ses formes vraies : un muret, une lanterne, un poteau), le sol (une
 * butte) et les passants.
 */
const rayon = new THREE.Raycaster();
function gene(de, cible = etat, assis = false) {
  const L = M.lieu, ex = de.x - cible.x, ez = de.z - cible.z, le = Math.hypot(ex, ez) || 1;
  let n = 0;
  for (const [h, c] of [[0.2, 0], [0.75, 0], [1.3, 0], [0.3, -0.28], [0.3, 0.28], [0.85, -0.3], [0.85, 0.3], [1.35, -0.32], [1.35, 0.32]]) {
    if (assis && h < 0.7) continue; // (assis : ses jambes peuvent être sous une table)
    // (c : de côté, vu de la caméra)
    const vers = new THREE.Vector3(cible.x - (ez / le) * c, cible.y + h, cible.z + (ex / le) * c), d = vers.clone().sub(de), l = d.length();
    d.divideScalar(l);
    rayon.set(de, d);
    rayon.far = Math.max(0.1, l - 0.3);
    if (rayon.intersectObjects(M.decor, false).length) { n++; continue; }
    // (et à l'envers : une caméra dans un objet, le socle d'une pagode, n'en voit pas les faces, tournées vers dehors)
    if (c === 0) {
      rayon.set(vers, d.clone().negate());
      rayon.far = l;
      if (rayon.intersectObjects(M.decor, false).length) { n += 2; continue; }
    }
    for (let t = 0.1; t < 0.92; t += 0.08) {
      const x = de.x + d.x * l * t, y = de.y + d.y * l * t, z = de.z + d.z * l * t;
      if (L.terrain(x, z) > y || M.passants.some((p) => (x - p.etat.x) ** 2 + (z - p.etat.z) ** 2 < 0.2 && y < p.etat.y + 1.5)) { n++; break; }
    }
  }
  // (la caméra dans un bâtiment)
  const o = new THREE.Vector3(cible.x, cible.y + 1, cible.z), d = de.clone().sub(o), l = d.length();
  if (L.monde.visee(o, d.divideScalar(l), l) < l) n += 3;
  return n;
}
let avantTenue = null;
function ouvrirGarderobe() {
  if ((etat.mode !== 'jeu' && etat.mode !== 'menu') || M.barque?.actif || M.lieu.conduite?.actif || (siege && !siege.libre)) return;
  fermerTout();
  if (siege) seLever();
  touches.clear();
  etat.vx = etat.vz = 0;
  avantTenue = { cap: etat.cap };
  cadrerDeFace();
  etat.mode = 'tenue';
  document.body.classList.add('en-tenue');
  majGarderobe();
  $('.garde-robe').hidden = false;
}
function fermerGarderobe() {
  $('.garde-robe').hidden = true;
  document.body.classList.remove('en-tenue');
  M.cadre = null;
  if (avantTenue) etat.cap = avantTenue.cap;
  camera.userData.place = false;
  etat.mode = 'jeu';
}
/** Le panneau : pour chaque place, ses pièces (celles qu'on n'a pas encore : grisées, avec ce qu'il faut faire). */
function majGarderobe(info = null) {
  const T = t('tenue'), tenue = lireTenue(sorte, totalTampons);
  const sections = PLACES.map((place) => {
    // (la main, tant que le lieu de l'ombrelle n'est pas ouvert à tous : un seul choix, rien à choisir)
    if (PIECES_VUES.filter((p) => p.place === place).length < 2) return '';
    const boutons = PIECES_VUES.filter((p) => p.place === place).map((p) => {
      const ok = gagnee(p, totalTampons), porte = tenue[place] === p.id;
      return `<button type="button" class="piece${porte ? ' actif' : ''}${ok ? '' : ' verrou'}" data-piece="${p.id}" aria-pressed="${porte}">`
        + `${icone(p.id, sorte, 46)}<small>${nomPiece(p.id)}</small>${ok ? '' : CADENAS}</button>`;
    }).join('');
    return `<section><h3>${T[place]}</h3><div class="pieces">${boutons}</div></section>`;
  }).join('');
  const p = piece(info) || piece(tenue.yeux !== 'aucune' && !info ? tenue.yeux : tenue.tete);
  const texte = gagnee(p, totalTampons) ? descriptionPiece(p.id) : p.achat ? T.verrouAchat(article(p.achat).prix) : T.verrou(phraseDe(LIEUX[p.lieu].infos), (lireTampons()[p.lieu] || []).length, totalTampons(p.lieu));
  $('.garde-robe').innerHTML = `<button class="fermer" type="button" aria-label="${t('fermer')}">×</button>`
    + `<h2>${T.titre}${T.titreJa ? ` <span>${T.titreJa}</span>` : ''}</h2>${sections}`
    + `<p class="piece-info"><b>${nomPiece(p.id)}</b> ${texte}</p><p class="tenue-aide">${T.aide}<br><small>${T.tourner}</small></p>`;
}
const CADENAS = '<svg class="cadenas" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#3a3236" stroke-width="2.6"/><rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="#e8b941" stroke="#3a3236" stroke-width="2.2"/><circle cx="12" cy="15.5" r="1.8" fill="#3a3236"/></svg>';
$('.garde-robe').addEventListener('click', (e) => {
  if (e.target.closest('.fermer')) { fermerGarderobe(); return; }
  const b = e.target.closest('[data-piece]');
  if (!b) return;
  const p = piece(b.dataset.piece);
  if (!gagnee(p, totalTampons)) { son.bip(); majGarderobe(p.id); return; }
  porterPiece(p);
  son.choix();
  majGarderobe(p.id);
});
/**
 * Le voyageur met la pièce p (et la garde : chaque voyageur a sa tenue) ; ce qu'on laisse sous ses pas : un aperçu
 * à ses pieds ; ce que porte le compagnon : il saute de joie.
 */
function porterPiece(p) {
  const tenue = lireTenue(sorte, totalTampons);
  if (tenue[p.place] === p.id) return;
  // (avec : ce qu'on met en même temps : la cape du loup enlève le chapeau, pour que sa capuche se lève ; on peut le remettre ensuite)
  if (p.avec) for (const id of p.avec) porterPiece(piece(id));
  const tenue2 = p.avec ? lireTenue(sorte, totalTampons) : tenue;
  tenue2[p.place] = p.id;
  ecrireTenue(sorte, tenue2);
  if (p.place === 'pas') {
    M.trace = p.id !== 'trace-aucune' ? p.id.slice(6) : null;
    if (M.trace) for (let k = 0; k < 3; k++) M.effets.trace(M.trace, etat.x + (k - 1) * 0.2, etat.y, etat.z, true);
  } else if (p.place === 'compagnon') {
    for (const c of Object.values(M.compagnons)) c.porter(p.id);
    M.kon.sauter();
  } else {
    M.joueur.porter(p.place, p.id);
    M.joueur.saluer();
    reagir('joie', 2.2);
  }
}

/**
 * Les récompenses gagnées et pas encore annoncées (au dernier tampon d'un lieu, ou à l'arrivée pour celles gagnées
 * avant cette version) : la pièce sur une fiche, sa petite musique, puis on peut l'essayer tout de suite : la caméra
 * face au voyageur, un petit nuage, et la voilà sur lui.
 */
async function offrirRecompenses() {
  for (const p of nouvelles(totalTampons)) {
    marquerVue(p.id);
    const T = t('tenue'), nom = nomPiece(p.id);
    const el = $('.tampon-obtenu');
    el.innerHTML = `<div class="tampon-papier piece-gagnee"><span class="ruban">${T.titre}</span><div class="tampon-presse">${icone(p.id, sorte, 150)}</div></div>`;
    el.hidden = false;
    son.cadeau();
    reagir('emerveille', 3);
    await attendre(900);
    // (une pièce d'hiver : un cadeau du calendrier de l'Avent de la carte)
    await dialogue.dire(p.noel ? T.gainNoel(nom) : T.gain(phraseDe(LIEUX[p.lieu].infos), nom));
    el.hidden = true;
    if ((await dialogue.choisir([T.porter], [T.porterOui, T.porterNon])) !== 0) await dialogue.dire(T.plusTard);
    else {
      // (assis, ou la caméra déjà ailleurs : on ne la bouge pas)
      const deFace = !siege && !M.cadre, cap = etat.cap;
      if (deFace) { cadrerDeFace(false); await attendre(450); }
      M.effets.nuage(etat.x, etat.y + 1.05, etat.z, 1.3);
      M.bruitage.pouf();
      await attendre(120);
      porterPiece(p);
      reagir('rire', 3);
      await attendre(700);
      await dialogue.dire(T.porte);
      if (deFace) { M.cadre = null; etat.cap = cap; camera.userData.place = false; }
    }
    // (le lieu cache encore un secret : le carnet le dit)
    if (p.lieu && SECRETS[p.lieu] && !secretTrouve(SECRETS[p.lieu])) await dialogue.dire(t('tresors').secretReste);
  }
}

// Au bas du menu, « Toutes les balades 3D » mène au panneau des balades de la carte (../?balades, app.js), à la place de la
// liste « Aller à » (2026-10-27, le propriétaire : « enlève ça dans le menu de la balade et rajoute juste un bouton qui
// renvoie au menu balade 3D de la carte »), avec le cube des boutons « Visiter en 3D » de la carte (SVG.balade).
const CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></g></svg>';

function ouvrirMenu() {
  if (etat.mode !== 'jeu' && etat.mode !== 'menu') return;
  const T = t('tresors');
  const choix = (cle, valeurs, actuel) => `<div class="menu-ligne"><span>${t(cle)}</span><div>${valeurs.map(([v, nom]) => `<button type="button" data-${cle.toLowerCase()}="${v}" class="${v === actuel ? 'actif' : ''}">${nom}</button>`).join('')}</div></div>`;
  $('.menu').innerHTML = `
    <div class="menu-tete"><b>${t('menu')}</b><button type="button" class="fermer" aria-label="${t('fermer')}">×</button></div>
    <button type="button" class="menu-carnet">${t('carnet')} <small>${$('.carnet-n').textContent}</small></button>
    <button type="button" class="menu-tenue">${t('tenue').titre} <small>${PIECES_VUES.filter((p) => p.lieu && gagnee(p, totalTampons)).length}/${PIECES_VUES.filter((p) => p.lieu).length}</small></button>
    ${kobanTrouves() > 0 ? `<p class="menu-koban">${dessinKoban(22, 'menu')}<span>${T.menuKoban}</span><b>${koban()}</b></p>` : ''}
    ${aAchete('calendrier') ? `<div class="menu-ligne menu-saison"><span>${iconeArticle('calendrier', 24)}${T.menuSaison}</span><div>${SAISONS.map((k) => `<button type="button" data-menusaison="${k}" class="${k === M.saison ? 'actif' : ''}"${M.lieu.saisonFixe ? ' disabled' : ''}>${T.saisons[k]}</button>`).join('')}</div>${M.lieu.saisonFixe ? `<small>${T.saisonFixe(phraseDe(M.lieu))}</small>` : ''}</div>` : ''}
    ${['danse', 'feux', 'photo'].filter(aAchete).map((id) => `<button type="button" class="menu-action" data-action="${id}">${iconeArticle(id, 28)}<span>${T[{ danse: 'menuDanser', feux: 'menuFeux', photo: 'menuPhoto' }[id]]}</span></button>`).join('')}
    ${choix('menuVoyageur', [['garcon', t('garcon')], ['fille', t('fille')]], sorte)}
    ${choix('menuCompagnon', compagnonsDispo().map((e) => [e, tcDe(e, 'nom')]), espece)}
    ${paliers ? `<div class="menu-ligne"><span>${(TEXTES_QUALITE[langue] || TEXTES_QUALITE.en).titre}</span><div>${['auto', 'leger', 'eco', 'equilibre', 'eleve'].map((k) => `<button type="button" data-menuqualite="${k}" class="${k === paliers.choix ? 'actif' : ''}">${(TEXTES_QUALITE[langue] || TEXTES_QUALITE.en)[k]}</button>`).join('')}</div></div>` : ''}
    ${DOUX && modeDev() ? `<div class="menu-ligne"><span>${{ en: 'Camera (test)', fr: 'Caméra (essai)', ja: 'カメラ' }[langue] || 'Camera (test)'}</span><div>${[['avant', { en: 'Before', fr: 'Avant', ja: 'まえ' }], ['nouveau', { en: 'New', fr: 'Nouvelle', ja: 'あたらしい' }]].map(([k, n]) => `<button type="button" data-menucadre="${k}" class="${(k === 'nouveau') === !!cadrePortrait ? 'actif' : ''}">${n[langue] || n.en}</button>`).join('')}</div></div>` : ''}
    ${choix('menuSon', [['oui', t('sonOui')], ['non', t('sonNon')]], son.actif() ? 'oui' : 'non')}
    ${choix('menuMusique', [['oui', t('sonOui')], ['non', t('sonNon')]], M.musique.actif() ? 'oui' : 'non')}
    ${choix('menuLangue', [['en', 'EN'], ['fr', 'FR'], ['ja', '日本語']], langue)}
    <a class="menu-balades" href="../?balades">${CUBE}${t('menuBalades')}</a>
    <a class="menu-carte" href="../#${M.lieu.carte}">${t('menuCarte')}</a>`;
  $('.fond-menu').hidden = false;
  etat.mode = 'menu';
}
$('.menu').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.classList.contains('fermer')) { fermerTout(); return; }
  if (b.classList.contains('menu-carnet')) { fermerTout(); ouvrirCarnet(); return; }
  if (b.classList.contains('menu-tenue')) { fermerTout(); ouvrirGarderobe(); return; }
  const d = b.dataset;
  if (d.action) {
    fermerTout();
    if (d.action === 'danse') commencerDanse();
    else if (d.action === 'feux') lancerFeux();
    else if (d.action === 'photo') ouvrirPhoto();
    return;
  }
  if (d.menusaison) {
    fermerTout();
    if (d.menusaison !== M.saison) {
      // (un lieu qui a sa saison, Nagoro au printemps : le calendrier la change le temps de la visite, et ce qu'on avait choisi ailleurs reste noté)
      changerSaison(d.menusaison, { noter: !M.lieu.saison });
      son.magie();
      jouerScene((jeu) => jeu.dire(t('tresors').saisonChange(t('tresors').saisons[d.menusaison])));
    }
    return;
  }
  if (d.menuqualite) { paliers.choisir(d.menuqualite); ouvrirMenu(); return; }
  if (d.menucadre) { memoire.ecrire('baladeCadre', d.menucadre); cadrePortrait = cadreVoulu(d.menucadre); dimensionner(); ouvrirMenu(); return; }
  if (d.menuvoyageur) {
    sorte = d.menuvoyageur;
    memoire.ecrire('baladePerso', sorte);
    choisirVoyageur(sorte);
    habiller(sorte);
  } else if (d.menucompagnon) {
    if (d.menucompagnon !== espece) {
      M.effets.nuage(renard.x, renard.y, renard.z);
      M.bruitage.pouf({ pan: panDe(renard.x, renard.z) });
      choisirCompagnon(d.menucompagnon);
      memoire.ecrire('baladeCompagnon', espece);
      M.kon.sauter();
      setTimeout(() => M.bruitage.cri(espece, { pan: panDe(renard.x, renard.z) }), 250);
    }
  } else if (d.menuson) son.regler(d.menuson === 'oui');
  else if (d.menumusique) M.musique.regler(d.menumusique === 'oui');
  else if (d.menulangue) {
    langue = d.menulangue;
    memoire.ecrire('langue', langue);
    majInterface();
  }
  ouvrirMenu();
});

/**
 * La vidéo TikTok du lieu (celle du propriétaire), dans un cadre du jeu ; se résout quand on la ferme. Le
 * lecteur de TikTok échoue parfois (« Player error » : ses serveurs refusent un moment) : il le dit
 * (onPlayerError), on le recharge une fois, puis on montre la couverture et un lien vers la vidéo sur TikTok.
 * Un lien discret sous le cadre mène aussi à TikTok. Le bruitage se tait pendant la vidéo.
 */
function video() {
  return new Promise((fin) => {
    const id = M.lieu.video, lecteur = $('.video-lecteur'), surTikTok = `https://www.tiktok.com/@random_japan_place/video/${id}`;
    let essais = 0, relance = null;
    const charger = () => {
      lecteur.innerHTML = `<iframe src="https://www.tiktok.com/player/v1/${id}?autoplay=1&music_info=1&description=0&rel=0" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" title="TikTok"></iframe>`;
    };
    const repli = () => {
      lecteur.innerHTML = `<div class="video-repli"><img src="../photos/tiktok/${id}.jpg" alt=""><p>${t('videoErreur')}</p>`
        + `<a class="video-tiktok" href="${surTikTok}" target="_blank" rel="noopener">${t('videoSurTikTok')}</a>`
        + `<button class="video-reessayer" type="button">${t('videoReessayer')}</button></div>`;
      lecteur.querySelector('.video-reessayer').onclick = () => { essais = 0; charger(); };
    };
    const ecoute = (e) => {
      const f = lecteur.querySelector('iframe');
      if (!f || e.source !== f.contentWindow) return;
      let d = e.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } }
      // (3002 : la lecture automatique refusée ; le lecteur montre son bouton, rien n'est cassé)
      if (!d?.['x-tiktok-player'] || d.type !== 'onPlayerError' || d.value?.errorCode === 3002 || relance) return;
      if (++essais <= 1) relance = setTimeout(() => { relance = null; charger(); }, 900);
      else repli();
    };
    addEventListener('message', ecoute);
    charger();
    $('.video-titre').textContent = t('videoTitre')(phraseDe(M.lieu));
    $('.video-lien').href = surTikTok;
    $('.video-lien').textContent = t('videoLien');
    $('.video-fermer').textContent = t('videoFermer');
    $('.fond-video').hidden = false;
    M.bruitage.couper(true);
    M.musique.couper(true);
    const avant = etat.mode;
    etat.mode = 'video';
    const fermer = () => {
      clearTimeout(relance);
      removeEventListener('message', ecoute);
      $('.fond-video').hidden = true;
      lecteur.innerHTML = '';
      M.bruitage.couper(false);
      M.musique.couper(false);
      etat.mode = avant;
      removeEventListener('keydown', echap);
      fin();
    };
    const echap = (e) => { if (e.code === 'Escape') fermer(); };
    addEventListener('keydown', echap);
    // (une fois la vidéo touchée, le clavier va au lecteur de TikTok : le bouton et le voile ferment aussi)
    $('.video-fermer').onclick = fermer;
    $('.fond-video').onclick = (e) => { if (e.target === e.currentTarget) fermer(); };
  });
}

// ---------------------------------------------------------------- Parler, lire, tamponner
/** Ce qui est à portée et devant le joueur (gens, panneaux, objets, daims, le compagnon), le mieux placé d'abord. */
/** Un passant qui n'est là qu'à un moment (quand : 'nuit' ou 'jour' : les danseurs du kagura, la nuit) : absent à l'autre. */
const absent = (p) => !!p.quand && (p.quand === 'nuit') !== (M.nuit.v > 0.5);
function cibleProche() {
  const L = M.lieu;
  if (L.conduite?.actif) return null;
  // (assis par le lieu, en route : sur le chameau, sur le télésiège de Tottori, rien à faire au passage)
  if (siege && !siege.libre) return null;
  if (siege?.libre) return { x: etat.x, z: etat.z, y: etat.y, haut: 1.55, verbe: 'lever', lever: true };
  const cands = [];
  // (dans la barque : seulement ce qu'on fait depuis l'eau, accoster, prendre ce qui est sous la falaise)
  if (M.barque?.actif) {
    for (const i of L.interactions) {
      if (!i.barque || (i.si && !i.si(jeu))) continue;
      cands.push({ ...i, verbe: typeof i.verbe === 'function' ? i.verbe(jeu) : i.verbe, y: i.y ?? etat.y, haut: i.haut || 1.6 });
    }
    let mieux = null, sc = Infinity;
    for (const c of cands) { const d = Math.hypot(c.x - M.barque.x, c.z - M.barque.z); if (d < (c.rayon || 3) && d < sc) { sc = d; mieux = c; } }
    return mieux;
  }
  // (d'abord la distance, dans le plan : ce qui est trop loin ne coûte rien. Avant le 2026-12-22, on calculait à chaque image la hauteur du sol sous
  // toutes les interactions du lieu, 0,8 ms par image sur un téléphone moyen)
  const trop = (x, z, rayon) => { const dx = x - etat.x, dz = z - etat.z, r = rayon || 1.6; return dx * dx + dz * dz > r * r; };
  for (const i of L.interactions) {
    if (i.barque || (!i.passant && !i.pres && trop(i.x, i.z, i.rayon))) continue;
    if (i.passant) {
      const p = M.passants.find((q) => q.id === i.passant);
      if (!p || absent(p) || trop(p.etat.x, p.etat.z, 1.8)) continue;
      cands.push({ ...i, x: p.etat.x, z: p.etat.z, y: p.etat.y, rayon: 1.8, haut: 1.95 * (p.tenue.taille || 1), p });
    } else {
      // pres(x, z) : un endroit qui suit le joueur (le long d'une corde…), sinon le point fixe de l'interaction ;
      // si(jeu) : seulement à certains moments (la carte au trésor vue…) ; verbe(jeu) : un verbe qui change
      if (i.si && !i.si(jeu)) continue;
      const q = i.pres ? { ...i, ...i.pres(etat.x, etat.z) } : i;
      if (i.pres && trop(q.x, q.z, q.rayon)) continue;
      cands.push({ ...q, verbe: typeof q.verbe === 'function' ? q.verbe(jeu) : q.verbe, y: q.y ?? L.monde.hauteur(q.x, q.z), haut: q.haut || 2.1 });
    }
  }
  // (verbeDaim : à Yakushima, des cerfs sauvages qu'on regarde sans les toucher)
  for (const d of M.daims) if (!trop(d.x, d.z, 1.9)) cands.push({ x: d.x, z: d.z, y: L.monde.hauteur(d.x, d.z), rayon: 1.9, verbe: L.verbeDaim || 'caresser', haut: (1.55 - 0.5 * lisse(0, 1, d.couche)) * (d.taille ?? 1), action: L.actionDaim });
  // les bêtes : les regarder, caresser un chat (il ronronne)
  for (const b of M.betes?.cibles() || []) {
    cands.push({ ...b, action: async (jeu) => {
      if (b.bete) { b.bete.caresser(); M.bruitage.bete('ronron', { pan: panDe(b.x, b.z) }); }
      await L.actionBete(jeu, b);
    } });
  }
  if (!renard.nage) cands.push({ x: renard.x, z: renard.z, y: renard.y, rayon: 1.4, verbe: 'parler', haut: 0.95, action: parlerCompagnon, kon: true });
  let meilleur = null, score = Infinity;
  const fx = Math.sin(etat.cap), fz = Math.cos(etat.cap);
  for (const c of cands) {
    const dx = c.x - etat.x, dz = c.z - etat.z, d = Math.hypot(dx, dz);
    if (d > (c.rayon || 1.6) || Math.abs(c.y - etat.y) > 1.3) continue;
    const devant = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
    if (d > 0.9 && devant < 0.2) continue;
    // (le compagnon passe après le reste ; un tampon qu'on n'a pas encore, avant : sinon un personnage à côté prend la bulle)
    const s = d * (1.6 - devant) + (c.kon ? 1.2 : 0) - (c.tampon && !aLeTampon(L.id, c.tampon) ? 0.9 : 0);
    if (s < score) { score = s; meilleur = c; }
  }
  return meilleur;
}

// ---- Les gestes des actions (le style doux, 2026-12-22) : chaque action a le sien (postures.js : GESTE_DU_VERBE), et son effet tombe quand la main touche.
// enAction : l'action en cours { verbe, … } ; attenteEffet : ce qui attend le moment du geste. Rien n'y reste bloqué : un geste remplacé, interrompu ou trop long libère l'action.
let enAction = null, attenteEffet = null;
const doux = () => !!M?.style?.doux;
/** Fait le geste nom ; se résout au moment où il fait effet (la main touche, l'objet est pris). */
function jouerGeste(nom) {
  M.joueur.geste(nom);
  return new Promise((fin) => {
    attenteEffet?.fin();
    const a = attenteEffet = { nom, fin: () => { if (attenteEffet === a) attenteEffet = null; clearTimeout(a.minuteur); fin(); } };
    a.minuteur = setTimeout(a.fin, 2500);
  });
}
/** L'instant t (secondes) du geste nom, ou sa fin s'il s'arrête avant : l'heure du geste, pas celle de l'horloge (une image qui peine ne décale plus le son des mains). */
const attentesGeste = new Set();
function jusquAu(nom, t) {
  return new Promise((fin) => {
    const a = { nom, t, fin: () => { attentesGeste.delete(a); clearTimeout(a.minuteur); fin(); } };
    a.minuteur = setTimeout(a.fin, 4000 + t * 3000);
    attentesGeste.add(a);
  });
}
/** À chaque image : le geste attendu a-t-il fait effet ? */
function surveillerGeste() {
  if (attentesGeste.size) { const g = M.joueur.gesteEnCours; for (const a of [...attentesGeste]) if (!g || g.nom !== a.nom || g.t >= a.t) a.fin(); }
  if (enAction?.copie && !enAction.copie.visible) { const g = M.joueur.gesteEnCours; if (g && g.t >= g.effet && (!enAction.original.visible || !enAction.original.parent || g.t > g.effet + 0.25)) enAction.copie.visible = true; }
  const a = attenteEffet;
  if (!a) return;
  const g = M.joueur.gesteEnCours;
  if (!g || g.nom !== a.nom || g.t >= g.effet) a.fin();
}
/** Où est ce qu'on touche, vu du voyageur : sa distance, sa hauteur au-dessus de ses pieds, l'angle de la tête pour le regarder. */
function viserAction(c) {
  const o = c.objet?.(), p = o ? o.getWorldPosition(new THREE.Vector3()) : null, [vx, vz] = c.p || c.kon || !c.vers ? [c.x, c.z] : c.vers;
  const d = Math.hypot((p ? p.x : vx) - etat.x, (p ? p.z : vz) - etat.z), haut = c.haut || 1.4;
  // (une bulle est au-dessus de ce qu'elle montre : la chose est plus bas)
  const y = p ? p.y - etat.y : (c.y ?? etat.y) - etat.y + (c.verbe === 'ramasser' ? 0.1 : c.verbe === 'caresser' ? haut * 0.55 : Math.max(0.35, haut * 0.55));
  const yeux = c.p ? (c.y - etat.y) + 1.0 * (c.p.tenue.taille || 1) - (c.p.etat.assis != null ? 0.1 : 0) : c.kon ? 0.35 : c.vers ? (d > 4 ? 1.0 + d * 0.06 : 0.8) : Math.max(0.3, haut * 0.6);
  // (x, z : où elle est, dans le lieu ; devant : à quelle distance, dans le repère du voyageur)
  return { x: p ? p.x : vx, z: p ? p.z : vz, d, y, devant: Math.max(0.24, d), vise: Math.max(-0.45, Math.min(0.6, Math.atan2(1.0 - yeux, Math.max(0.6, d)))), modele: o };
}
/** S'approcher à d mètres de ce qu'on va ramasser ou caresser, si rien ne gêne (à petits pas, puis l'action). */
async function approcher(v, d) {
  if (v.d < d + 0.1 || siege || grimpe || M.barque?.actif) return;
  const k = (v.d - d) / v.d, x = etat.x + (v.x - etat.x) * k, z = etat.z + (v.z - etat.z) * k, monde = M.lieu.monde, n = Math.ceil((v.d - d) / 0.12);
  let bon = 0;
  for (let i = 1; i <= n && monde.libre(etat.x + ((x - etat.x) * i) / n, etat.z + ((z - etat.z) * i) / n, etat.y); i++) bon = i / n;
  if (bon * (v.d - d) < 0.08) return;
  await jeu.marcher([[etat.x, etat.z], [etat.x + (x - etat.x) * bon, etat.z + (z - etat.z) * bon]], 3.2);
}
/** Le début d'une action : il s'approche s'il le faut, et fait le geste du verbe. */
async function commencerGeste(c) {
  const g = GESTE_DU_VERBE[c.verbe];
  if (!g || siege) return;
  let v = viserAction(c);
  if (g.pres && Math.abs(v.y) < 1.2) { await approcher(v, g.pres); v = viserAction(c); }
  const prises = { y: v.y, z: v.devant, vise: v.vise };
  let copie = null;
  if (v.modele && (c.verbe === 'ramasser' || c.verbe === 'prendre')) {
    // (ce qu'il lève dans ses mains : le même objet ; celui du décor disparaît quand le lieu le dit, le sien apparaît à ce moment-là)
    copie = v.modele.clone();
    copie.visible = false;
    copie.position.set(0, 0, 0); copie.rotation.set(0, 0, 0);
    enAction.original = v.modele; enAction.copie = copie;
  }
  M.joueur.prendre(copie, prises);
  if (!g.geste) return;
  if (g.attend) await jouerGeste(g.geste); else M.joueur.geste(g.geste);
}

// ---- Manger, prier, trouver (2026-12-30, le propriétaire : « animation mieux faites, ex : manger avec le vrai objet dans la main, animation pour prier, quand on ramasse un objet une animation avec
// l'objet et une musique spécifique ») : jeu.manger, jeu.prier, jeu.trouver. Les aliments et les trouvailles : provisions.js ; les gestes : postures.js.
const provisions = () => (M.provisions ??= creerProvisions(THREE, M.ctxPerso));
/**
 * La caméra devant le voyageur, de trois quarts, sans le tourner : là où rien ne le cache (gene), du côté le plus proche de la caméra d'avant. ecarts : les angles à essayer, autour de son cap ;
 * recul : plus loin (1 : sa taille à lui, du ventre au chapeau). Si tout est bouché, debout, il se tourne vers la caméra (cadrerDeFace) ; assis, elle reste où elle est.
 * Renvoie de quoi lui rendre sa place d'avant.
 */
function cadrerVisage({ ecarts = [0.5, 0.75, 0.25, 1.0, 1.3], recul = 1, assis = false, tourner = false } = {}) {
  const portrait = innerWidth < innerHeight, champ = portrait ? 50 : 36, D = (portrait ? 3.1 : 2.55) * recul, demiH = D * Math.tan(THREE.MathUtils.degToRad(champ / 2)), Y = etat.y + (assis ? 0.02 : 0);
  // (dans la barque, il tourne le dos à la proue : son cap est celui de son corps)
  const avant = { cadre: M.cadre, cap: etat.cap }, face = M.barque?.actif ? M.joueur.objet.rotation.y : etat.cap;
  let mieux = null;
  const cote = Math.sin(cam.lacet - face) >= 0 ? 1 : -1;
  for (const e of ecarts) for (const s of [cote, -cote]) {
    const a = face + s * e, x = etat.x + Math.sin(a) * D, z = etat.z + Math.cos(a) * D, de = new THREE.Vector3(x, Math.max(M.lieu.terrain(x, z) + 0.45, Y + 1.06), z);
    // (sur une pente, la caméra monte avec le terrain : de haut, le chapeau cache tout)
    const g = gene(de, etat, assis) + e * 0.3 + Math.max(0, de.y - Y - 1.3) * 1.2;
    if (!mieux || g < mieux.g) mieux = { g, de, a, s, e };
  }
  if (mieux.g < (assis ? 3 : 1.8)) { M.cadre = { de: mieux.de, vers: new THREE.Vector3(etat.x, Y + 0.8 - (portrait ? 0.24 : 0.13) * demiH, etat.z), champ, entier: assis }; camera.userData.place = false; }
  else if (assis) return () => {};
  else cadrerDeFace(false);
  // (devant un comptoir, la caméra ne peut être que de côté ou derrière : c'est lui qui se tourne vers elle, son repas à la main ; sinon on ne lui voyait que la nuque)
  if (tourner && !assis && mieux.e > 0.6 && mieux.g < 1.8) etat.cap = mieux.a - mieux.s * 0.45;
  rangerCompagnon();
  return () => { renard.pause = false; M.cadre = avant.cadre; etat.cap = avant.cap; camera.userData.place = false; };
}
/** La caméra vient de sauter devant le voyageur : le compagnon saute aussi, à côté de lui (sinon il traversait l'image, tout près de l'objectif, pour rejoindre sa nouvelle place). */
function rangerCompagnon() {
  if (siege || !M.kon || renard.banc || renard.nage || M.barque?.actif) return;
  const c = M.cadre, a = c ? Math.atan2(c.de.x - etat.x, c.de.z - etat.z) : etat.cap;
  for (const [cote, avance] of [[0.86, 0.12], [-0.86, 0.12], [0.8, -0.35], [-0.8, -0.35], [0.45, -0.75]]) {
    const x = etat.x + Math.cos(a) * cote + Math.sin(a) * avance, z = etat.z - Math.sin(a) * cote + Math.cos(a) * avance, y = M.lieu.monde.hauteur(x, z, etat.y);
    if (Math.abs(y - etat.y) > 0.22 || !M.lieu.monde.libre(x, z, y)) continue;
    Object.assign(renard, { x, z, y, vitesse: 0, cap: Math.atan2(etat.x - x, etat.z - z) + 0.5 * Math.sign(cote), pause: true });
    return;
  }
}
/** Peut-on tourner la caméra autour de lui ? (ni dans la barque, ni pendant une échelle ou un trajet) */
const camLibre = () => !M.barque?.actif && !grimpe && !marche && !M.lieu.conduite?.actif;
/** L'objet o posé sur la paume, sa base en 0, à une taille qui se voit (une pièce de 6 cm grandit, un grand miroir rapetisse) ; une chose plate se dresse, face à nous. */
function enMainHaute(o) {
  const g = new THREE.Group(), dedans = new THREE.Group(), b = new THREE.Box3(), d = new THREE.Vector3(), m = new THREE.Vector3();
  g.add(dedans.add(o));
  o.visible = true;
  o.updateWorldMatrix(false, true);
  b.setFromObject(dedans); b.getSize(d);
  if (d.y < 0.3 * Math.max(d.x, d.z)) { dedans.rotation.x = Math.PI / 2; dedans.updateWorldMatrix(false, true); b.setFromObject(dedans); b.getSize(d); }
  b.getCenter(m);
  dedans.position.set(-m.x, -b.min.y, -m.z);
  const t = Math.max(d.x, d.y, d.z) || 1, echelle = t > 0.36 ? 0.36 / t : t < 0.17 ? Math.min(2.6, 0.17 / t) : 1;
  return { objet: g, echelle, haut: d.y * echelle };
}
/** Manger ou boire, pour de vrai : l'aliment id dans les mains, bouchée après bouchée ; dit (et qui) : ce qui s'écrit dès la première bouchée. Se résout quand tout est mangé et lu. */
async function manger(id, { dit, qui, cadre = true, ancien = 'offrir' } = {}) {
  const R = doux() ? provisions().repas(id) : null, J = M.joueur;
  if (!R) { if (ancien) { J.geste(ancien); await attendre(ancien === 'offrir' ? 900 : 1800); } if (dit) await jeu.dire(dit, qui); if (ancien) J.geste(null); return; }
  const rendre = cadre && !M.cadre && camLibre() ? cadrerVisage({ assis: !!siege, tourner: true, ecarts: siege ? undefined : [0.5, 0.75, 0.25, 1.0, 1.3, 1.75, 2.2] }) : null, B = M.bruitage, bruit = { mou: 'bouchee', glace: 'bouchee', bonbon: 'bouchee' }[R.bruit] || R.bruit;
  B.sons([bruit]);
  J.geste(null); J.prendre(R.objet, { repas: R }); J.geste(R.geste);
  R.quand = () => B.jouerSon(bruit, { vitesse: 0.94 + Math.random() * 0.14, gain: R.bruit === 'bonbon' ? 0.6 : 1 });
  const n = R.n || R.bouchees.length, pas = R.geste === 'manger' ? BOUCHEE : COUP;
  try {
    await jusquAu(R.geste, DEBUT_REPAS + 0.75);
    const fin = jusquAu(R.geste, DEBUT_REPAS + (n - 1) * pas + 1.7);
    if (dit) await jeu.dire(dit, qui);
    await fin;
  } finally { R.quand = null; J.geste(null); rendre?.(); }
}
/**
 * Prier. sorte 'sanctuaire' : la pièce dans le tronc, (cloche : la corde qu'on secoue), deux saluts, deux battements de mains, les mains jointes, un dernier salut ; 'temple' : la pièce, les mains
 * jointes, un long salut, sans battre des mains. La caméra passe de côté : de dos, on ne voyait rien. dit (et qui) : ce qui s'écrit ensuite, les mains encore jointes.
 */
async function prier({ sorte = 'sanctuaire', piece = true, cloche = null, dit, qui, cadre = true } = {}) {
  const J = M.joueur, B = M.bruitage, temple = sorte === 'temple';
  B.sons([...(piece ? ['saisen'] : []), ...(temple ? [] : ['claque']), ...(cloche ? [cloche] : [])]);
  if (!doux()) {
    if (piece) B.jouerSon('saisen');
    J.geste('prier');
    if (!temple) { await attendre(2150); B.jouerSon('claque'); await attendre(470); B.jouerSon('claque'); await attendre(1000); } else await attendre(1200);
    if (dit) await jeu.dire(dit, qui);
    J.geste(null);
    return;
  }
  // (il va se mettre bien en face, à l'endroit où l'on prie, et se tourne vers l'autel : la pièce doit tomber dans le tronc)
  if (cible?.vers && !siege && camLibre()) {
    const d = Math.hypot(cible.x - etat.x, cible.z - etat.z), n = Math.ceil(d / 0.12), libre = (k) => M.lieu.monde.libre(etat.x + ((cible.x - etat.x) * k) / n, etat.z + ((cible.z - etat.z) * k) / n, etat.y);
    if (d > 0.3 && d < 2.6 && Array.from({ length: n }, (_, k) => k + 1).every(libre)) await jeu.marcher([[etat.x, etat.z], [cible.x, cible.z]], 3.2);
    etat.cap = Math.atan2(cible.vers[0] - etat.x, cible.vers[1] - etat.z);
  }
  const rendre = cadre && !M.cadre && camLibre() ? cadrerVisage({ ecarts: [0.95, 1.2, 0.7, 1.45, 0.45], recul: 1.22, assis: !!siege }) : null;
  try {
    if (piece && !siege) {
      J.geste(null); J.prendre(provisions().piece()); J.geste('saisen');
      await jusquAu('saisen', 0.86); B.jouerSon('saisen');
      await jusquAu('saisen', 1.05); J.geste(null);
    }
    if (cloche && !siege) { J.geste('sonner'); await jusquAu('sonner', 0.5); B.jouerSon(cloche); await jusquAu('sonner', 1.45); }
    if (temple) { J.geste('recueillir'); await jusquAu('recueillir', 2.9); }
    else {
      J.geste('prier');
      await jusquAu('prier', 2.2); B.jouerSon('claque', { vitesse: 1 });
      await jusquAu('prier', 2.66); B.jouerSon('claque', { vitesse: 1.03 });
      await jusquAu('prier', 4.25);
    }
    if (dit) await jeu.dire(dit, qui);
  } finally { J.geste(null); rendre?.(); }
}
/**
 * Une trouvaille : il la lève bien haut, face à nous, sur des rayons peints, avec sa petite musique ; le compagnon saute de joie ; puis il la glisse dans son sac. quoi : un nom de provisions.js
 * (un cadeau, un koban), un Object3D, ou rien : ce qu'il vient de ramasser. dit (et qui) : ce qui s'écrit pendant qu'il la montre.
 */
async function trouver(quoi = null, { dit, qui, ruban, enMain = false } = {}) {
  const J = M.joueur, G = J.gesteEnCours;
  let o = !doux() ? null : typeof quoi === 'string' ? provisions().objet(quoi) : quoi;
  if ((!quoi || enMain) && doux() && enAction?.copie) {
    // (il finit de se relever, l'objet contre lui)
    if (G && (G.nom === 'ramasser' || G.nom === 'prendre') && G.t < 1.2 && !siege && !M.barque?.actif) await jusquAu(G.nom, 1.2);
    if (!quoi) o = enAction.copie;
    enAction.copie = null;
  }
  M.musique.trouvaille();
  if (!o) { if (dit) await jeu.dire(dit, qui); return; }
  const h = enMainHaute(o), libre = !siege && camLibre(), avant = { cadre: M.cadre, cap: etat.cap }, el = $('.tampon-obtenu');
  if (!M.eclat) { M.eclat = creerEclat(THREE); M.effets.groupe.add(M.eclat.objet); }
  if (libre) {
    cadrerDeFace(false); rangerCompagnon();
    // (un peu plus loin et plus haut que pour un portrait : ce qu'il lève au-dessus de sa tête tient dans l'image, sous le nom du lieu)
    const { de, vers } = M.cadre;
    de.set(vers.x + (de.x - vers.x) * 1.14, de.y + 0.1, vers.z + (de.z - vers.z) * 1.14); vers.y += 0.2;
  }
  // (dans la barque : devant lui, un peu plus loin, pour qu'on voie ses bras levés)
  const enBarque = !siege && M.barque?.actif ? cadrerVisage({ assis: true, recul: 1.35, ecarts: [0.35, 0.6, 0.9, 1.2] }) : null;
  if (siege || M.barque?.actif || grimpe) J.asseoir(true, doux() && siege?.parTerre !== undefined);
  J.geste(null); J.prendre(h.objet, { echelle: h.echelle, sortir: typeof quoi === 'string' && !enMain }); J.geste('brandir');
  try {
    await jusquAu('brandir', 0.45);
    const p = h.objet.getWorldPosition(new THREE.Vector3());
    M.eclat.poser(p.x, p.y + h.haut * 0.5, p.z);
    if (ruban) { el.innerHTML = `<div class="ruban-trouvaille">${ruban}</div>`; el.hidden = false; }
    M.kon.sauter();
    await jusquAu('brandir', 1.35);
    M.bruitage.cri(espece, { pan: panDe(renard.x, renard.z), force: 0.7 });
    if (dit) { await jusquAu('brandir', 1.6); await jeu.dire(dit, qui); }
    await jusquAu('brandir', 2.3);
    el.hidden = true;
    M.eclat.fin();
    const t = J.gesteEnCours?.t ?? 0;
    J.prendre(h.objet, { echelle: h.echelle, range: t });
    await jusquAu('brandir', t + 0.36);
  } finally {
    el.hidden = true;
    M.eclat.fin(); J.geste(null); enBarque?.();
    if (libre) { renard.pause = false; M.cadre = avant.cadre; etat.cap = avant.cap; camera.userData.place = false; }
  }
}

let cible = null;
/** Un regard avant l'action (la V3, 2026-12-24) : devant une chose à faire, la tête se tourne vers ce que montre la bulle, sans que le corps bouge. */
function regardeAvant(o) {
  if (!DOUX || o.regard != null || !cible || cible.lever || etat.mode !== 'jeu') return o;
  const [x, z] = cible.p || cible.kon || !cible.vers ? [cible.x, cible.z] : cible.vers, dx = x - etat.x, dz = z - etat.z;
  if (dx * dx + dz * dz < 0.04) return o;
  const a = Math.atan2(dx, dz) - o.cap, ecart = Math.atan2(Math.sin(a), Math.cos(a));
  // (dans son dos : il ne se tord pas le cou)
  if (Math.abs(ecart) < 2) o.regard = ecart;
  return o;
}
/** En photo, dans la garde-robe : ses yeux suivent l'objectif (objectif : de quel côté il est, vu de lui). */
function versObjectif(o) {
  if (!DOUX || (etat.mode !== 'photo' && etat.mode !== 'tenue')) return o;
  const a = Math.atan2(camera.position.x - etat.x, camera.position.z - etat.z) - vuDe.cap, ecart = Math.atan2(Math.sin(a), Math.cos(a));
  if (Math.abs(ecart) < 1.3) o.objectif = ecart;
  return o;
}
/**
 * Parler à un habitant (2027-01-02, avec les visages vivants : visages.js) : arrivé tout droit devant lui, le voyageur le cachait, et son visage avec. Le temps de la
 * conversation, la caméra glisse du côté le plus dégagé, jusqu'à les voir tous les deux, et s'approche un peu ; puis elle revient où le joueur l'avait mise (dessiner).
 */
function glisserVers(p) {
  const q = p.etat, monde = M.lieu.monde, ecart = (a) => Math.atan2(Math.sin(a), Math.cos(a)), face = Math.atan2(etat.x - q.x, etat.z - q.z), a0 = ecart(cam.lacet - face), D = Math.max(4.4, vue.distance) * (1 - PRES), cp = Math.cos(vue.tangage);
  const mi = new THREE.Vector3((etat.x + q.x) / 2, etat.y + 1, (etat.z + q.z) / 2), tete = new THREE.Vector3(q.x, q.y + 1.15, q.z), moi = new THREE.Vector3(etat.x, etat.y + 1.15, etat.z), dir = new THREE.Vector3();
  const essais = [];
  vue.avec = null;
  for (const a of [Math.abs(a0) > 0.7 && Math.abs(a0) < 1.9 ? a0 : 0.95, 0.95, -0.95, 0.7, -0.7, 1.25, -1.25, 1.7, -1.7]) {
    const tour = ecart(a - a0);
    if (Math.abs(tour) > 1.9) continue;
    dir.set(Math.sin(face + a) * cp, Math.sin(vue.tangage), Math.cos(face + a) * cp);
    let libre = monde.visee(mi, dir, D);
    if (!M.lieu.dunes && !M.barque?.actif && monde.abri(etat.x, etat.z, mi.y) === Infinity) libre = surLeRelief(mi, dir, libre).distance;
    if (libre < Math.min(D, 2.7)) continue; // (trop à l'étroit de ce côté : collée à eux, on ne verrait plus que des pointillés)
    const de = mi.clone().addScaledVector(dir, libre);
    let g = Math.abs(tour) + (D - libre) * 0.9 + (M.lieu.terrain(de.x, de.z) > de.y - 0.3 ? 4 : 0);
    for (const k of M.passants) if (k !== p && k.perso.objet.visible && Math.hypot(k.etat.x - de.x, k.etat.z - de.z) < 1.9) g += 1.2;
    essais.push({ g, tour, de });
  }
  // (de là, rien ne doit cacher leurs deux têtes : un pilier, une planche. Des rayons à travers tout le décor, 2 à 3 ms chacun sur un téléphone modeste : les trois meilleurs côtés, pas plus)
  const cache = (t, de) => { const v = de.clone().sub(t), l = v.length(); rayon.set(t, v.divideScalar(l)); rayon.far = l; return rayon.intersectObjects(M.decor, false).length > 0; };
  essais.sort((a, b) => a.g - b.g);
  for (const q of essais.slice(0, 3)) if (q.g < 3.4 && !cache(tete, q.de) && !cache(moi, q.de)) { vue.avec = p; vue.tour = q.tour; return; }
}
async function agir() {
  const c = cible;
  if (!c || etat.mode !== 'jeu') return;
  if (c.lever) { seLever(); return; }
  etat.mode = 'dialogue';
  touches.clear();
  etat.vx = etat.vz = 0;
  // (vers : ce qu'on regarde, quand ce n'est pas l'endroit d'où l'on agit — un bassin vu de son belvédère ; 2026-10-28, à
  // Beppu : « des fois il est dos au truc que je regarde »)
  const [vx, vz] = c.vers || [c.x, c.z];
  etat.cap = Math.atan2(vx - etat.x, vz - etat.z);
  if (c.p) { c.p.etat.parle = true; if (DOUX) glisserVers(c.p); }
  if (c.kon) renard.parle = true;
  try {
    if (doux()) { enAction = { verbe: c.verbe }; await commencerGeste(c); }
    await c.action(jeu);
  } finally {
    if (enAction) { enAction = null; attenteEffet?.fin(); M.joueur.finirGeste(); }
    renard.parle = false;
    if (c.p) { c.p.etat.parle = false; c.p.perso.saluer(); }
    // (sauf si l'action a ouvert autre chose : la boutique du marchand)
    if (etat.mode === 'dialogue') etat.mode = 'jeu';
  }
}

/**
 * Le rappel du compagnon (2026-11-01, le propriétaire, en retirant le sceau rouge des tampons : « au bout de quelques minutes, si la
 * personne, elle tourne en rond, elle ne sait pas trop quoi faire, tu lui affiches un message sur l'écran… votre compagnon est votre
 * meilleur ami, il vous donnera des indices ») : on compte le temps passé à marcher (ni arrêté, ni à lire) depuis le dernier tampon ou
 * la dernière question au compagnon. S'il reste des tampons ici : le message à 3 minutes, encore une fois 5 minutes plus tard, puis plus
 * rien. Ni les photos ni les films (?demo) ne passent par là.
 */
const APRES_RAPPEL = [180, 300];
const rappel = { marche: 0, vus: 0, x: 0, z: 0, minuteur: 0 };
function remettreRappel() {
  rappel.marche = 0; rappel.vus = 0;
  clearTimeout(rappel.minuteur);
  $('.rappel-compagnon').hidden = true;
}
function surveillerRappel(dt) {
  const bouge = Math.hypot(etat.x - rappel.x, etat.z - rappel.z) > 0.001;
  rappel.x = etat.x; rappel.z = etat.z;
  if (etat.mode !== 'jeu' || !bouge || rappel.vus >= APRES_RAPPEL.length) return;
  rappel.marche += dt;
  if (rappel.marche < APRES_RAPPEL[rappel.vus]) return;
  rappel.marche = 0; rappel.vus++;
  const L = M.lieu;
  if (L.tampons.every((tp) => aLeTampon(L.id, tp.id))) return;
  const el = $('.rappel-compagnon');
  el.textContent = t('rappelCompagnon')(tc('nom'));
  el.hidden = false;
  M.kon.sauter();
  M.bruitage.cri(espece, { pan: panDe(renard.x, renard.z) });
  clearTimeout(rappel.minuteur);
  rappel.minuteur = setTimeout(() => { el.hidden = true; }, 10000);
}

/** Le compagnon souffle où est le prochain tampon (chacun à sa façon), après un petit bond et son cri. */
async function parlerCompagnon() {
  const L = M.lieu;
  remettreRappel();
  M.kon.sauter();
  M.bruitage.cri(espece, { pan: panDe(renard.x, renard.z) });
  const manque = L.tampons.find((tp) => !aLeTampon(L.id, tp.id));
  if (!manque) { await dialogue.dire(tc('tout'), { qui: tc('nom') }); return; }
  await dialogue.dire([tc('indice'), t('ouTampon')(texteTampon(L, manque).indice)], { qui: tc('nom') });
}

/**
 * Le tampon pressé dans le carnet : le dessin qui s'imprime, la fanfare, puis la phrase ; puis (si on le donne) ce qu'en dit le
 * compagnon, avant « tous les tampons ».
 */
async function tampon(id, puis) {
  const L = M.lieu;
  const tp = L.tampons.find((x) => x.id === id);
  if (!ajouterTampon(L.id, id)) { await dialogue.dire([t('dejaTampon')]); return; }
  miniCarte.changer();
  remettreRappel();
  const el = $('.tampon-obtenu');
  el.innerHTML = `<div class="tampon-papier"><div class="tampon-presse">${dessinTampon(tp, L.nomJa, 200)}</div></div>`;
  el.hidden = false;
  setTimeout(() => son.pression(), 380);
  setTimeout(() => son.tampon(), 520);
  setTimeout(() => reagir('emerveille', 1.4), 560);
  await attendre(950);
  setTimeout(() => reagir((lireTampons()[L.id] || []).length === L.tampons.length ? 'rire' : 'joie', 3), 1000);
  majCompteur();
  await dialogue.dire([t('tamponObtenu')(texteTampon(L, tp).nom)]);
  el.hidden = true;
  // (à Udo, « le bateau, vite ! » au dernier tampon était suivi de ce que le compagnon dit du tampon, et s'y perdait)
  if (puis) await puis();
  if ((lireTampons()[L.id] || []).length === L.tampons.length) {
    // (un lieu peut dire autre chose que « un autre lieu ? ouvre le menu » : à Udo, le batelier du port emmène à Yakushima,
    // 2026-10-30 ; il le dit après la récompense et « il reste un secret » : avant, la carte de la cape le recouvrait, 2026-10-31)
    const suite = tx('toutCompagnon')?.[espece || 'kon'];
    if (!suite) await dialogue.dire(tc('tout'), { qui: tc('nom') });
    await offrirRecompenses();
    if (suite) await dialogue.dire(suite, { qui: tc('nom') });
  }
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
// assis : le siège { x, z, y (le dessus), cap, libre, cote } ; le joueur n'en bouge plus (sa racine, ASSIS plus bas que
// le dessus) ; il se relève là où il était debout (le siège, lui, est dans ce qui arrête : on y restait coincé).
// libre : il y reste jusqu'à ce qu'il veuille marcher (ou A : se lever) ; cote : la place du compagnon sur le banc
let siege = null, vueAvantSiege = null, debout = null;
// (le style doux) ce qu'on voit du voyageur : le cap où il se tourne ; versSiege : d'où il vient, quand il s'assoit ou se lève
const vuDe = { cap: null, x: 0, z: 0 };
let versSiege = null;
const glisserDepuis = (x, y, z) => { const o = { x: x - etat.x, y: y - etat.y, z: z - etat.z, t: 0 }; versSiege = Math.hypot(o.x, o.z) < 1.8 && Math.abs(o.y) < 1.2 ? o : null; };
/** L'échelle qu'on monte ou descend (jeu.grimper) : { points, duree, t, fin }, ou null. */
let grimpe = null;
/** Le chemin que le voyageur suit en marchant (jeu.marcher) : { points, cum (les longueurs), v, s, i, fin }, ou null. */
let marche = null;
/** Se lever d'un banc où l'on restait assis : la caméra reste où elle est (on repart de là). */
function seLever() {
  vueAvantSiege = null;
  jeu.asseoir(null);
}

/** Ce que les lieux peuvent faire (leurs actions reçoivent cet objet). */
const jeu = {
  t, tx, tactile,
  dire: (pages, qui) => dialogue.dire(pages, { qui: qui && nomQui(qui) }),
  choisir: (pages, options, qui) => dialogue.choisir(pages, options, { qui: qui && nomQui(qui) }),
  aTampon: (id) => aLeTampon(M.lieu.id, id),
  tampon, video, attendre, manger, prier, trouver, get doux() { return doux(); },
  saluer: () => M.joueur.saluer(),
  /** L'ombrelle de Shan-shan rangée (oui), ou de nouveau à la main : sous le petit toit d'un siège du télésiège, elle le traversait. */
  rangerOmbrelle: (oui) => M.joueur.rangerOmbrelle(oui),
  /** À califourchon (oui) sur le siège qu'on va prendre (un chameau), ou assis comme sur un banc. */
  aCheval: (oui) => M.joueur.aCheval(oui),
  /** Un petit bandeau en haut de l'écran, le temps d'un petit jeu (le chrono d'une descente…) : son contenu (du HTML), ou plus (null). */
  chrono(html) {
    const el = $('.chrono');
    el.hidden = html == null;
    if (html != null && el.dataset.v !== html) { el.innerHTML = html; el.dataset.v = html; }
  },
  /** Le voyageur et son compagnon ne se dessinent plus (oui), ou de nouveau : le temps d'un regard où la caméra serait en eux. */
  cacherVoyageur(oui) { M.joueur.objet.visible = !oui; M.kon.objet.visible = !oui; },
  /** Le compagnon choisi : 'kon', 'pon' ou 'chapu' (ce qu'il dit dans les lieux en dépend ; dire(…, 'compagnon')). */
  get compagnon() { return espece || 'kon'; },
  /** Le voyageur : 'garcon' ou 'fille' (2026-11-05, Tsubosaka : le rakan qui porte son chapeau, celui qui a son visage). */
  get perso() { return sorte || 'garcon'; },
  /** Son nom, dans la langue du joueur. */
  get nomCompagnon() { return tc('nom'); },
  /** La caméra derrière le voyageur, tout de suite (il vient d'être posé ailleurs). */
  cameraDerriere(decalage = 0) { cam.lacet = etat.cap + Math.PI + decalage; camera.userData.place = false; },
  /**
   * La caméra posée ailleurs, le temps d'un regard : { de: [x, y, z], vers: [x, y, z], champ (en degrés) }, ou null :
   * elle revient derrière le joueur. entier : ce qui est devant le voyageur reste entier (une scène posée, où la table et la marmite
   * sont entre l'œil et lui : sans cela elles s'effaçaient en pointillés, comme tout ce qui le cache — Iiyama, 2026-11-20).
   */
  cadrer(c) {
    // (champ : pour un écran large ; plus étroit, le champ s'ouvre en hauteur pour voir autant de large)
    const k = Math.max(1, 1.68 / (innerWidth / innerHeight));
    const champ = c?.champ && THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(c.champ) / 2) * k));
    M.cadre = c && { de: new THREE.Vector3(...c.de), vers: new THREE.Vector3(...c.vers), champ, entier: !!c.entier };
    camera.userData.place = false;
  },
  /**
   * La caméra de côté, sur le voyageur et ce qu'il regarde en (x, y, z) (le sol, pour une fouille, une pierre…) :
   * d'un côté ou de l'autre, un peu tournée au besoin, là où rien ne les cache ; haut : sa hauteur au-dessus d'eux.
   */
  cadrerDeCote(x, y, z, { distance = 4.2, haut = 1.5, champ = 55 } = {}) {
    const L = M.lieu, cx = (x + etat.x) / 2, cz = (z + etat.z) / 2, pres = Math.hypot(x - etat.x, z - etat.z) < 0.15;
    // (juste au-dessus de la chose : de côté par rapport à lui)
    const dx = pres ? Math.sin(etat.cap) : x - etat.x, dz = pres ? Math.cos(etat.cap) : z - etat.z, l = Math.hypot(dx, dz);
    const bas = Math.min(y, etat.y), vers = new THREE.Vector3((x * 2 + etat.x) / 3, bas + 0.7, (z * 2 + etat.z) / 3);
    let de = null, mieux = Infinity;
    for (const a of [0, 0.35, -0.35, 0.7, -0.7]) {
      for (const sg of [1, -1]) {
        const ux = -(dz / l) * sg, uz = (dx / l) * sg, ca = Math.cos(a), sa = Math.sin(a);
        const px = cx + (ux * ca - uz * sa) * distance, pz = cz + (ux * sa + uz * ca) * distance;
        const c = new THREE.Vector3(px, Math.max(L.terrain(px, pz) + 1.2, bas + haut), pz);
        const g = gene(c) + gene(c, { x, y: y - 0.4, z }) + Math.abs(a) * 0.5 + (c.y - bas - haut) * 0.8;
        if (g < mieux) { mieux = g; de = c; }
      }
      if (mieux < 0.6) break;
    }
    jeu.cadrer({ de: de.toArray(), vers: vers.toArray(), champ });
  },
  /** Les deux ronds des jumelles sur l'écran (oui), ou plus. */
  jumelles(oui) {
    const el = $('.jumelles-ecran'), l = innerWidth, h = innerHeight, rr = Math.min(l * 0.27, h * 0.42);
    for (const [c, sg] of [['.j1', -1], ['.j2', 1]]) {
      const o = el.querySelector(c);
      o.setAttribute('cx', l / 2 + sg * rr * 0.72);
      o.setAttribute('cy', h / 2);
      o.setAttribute('r', rr);
    }
    el.classList.toggle('visible', oui);
  },
  /**
   * S'asseoir sur un siège { x, z, y (son dessus), cap } (la caméra : vue { lacet, tangage, distance }), ou se
   * lever (null) : la caméra reprend sa place.
   */
  asseoir(s, vue = null) {
    const avant = [etat.x, etat.y, etat.z];
    if (s && !siege) debout = { x: etat.x, z: etat.z, y: etat.y, t: 0 };
    else if (!s && siege && debout) Object.assign(etat, debout);
    // (parTerre : la hauteur du sol, quand on s'assied à même une nappe ou une natte ; dans l'ancien style, on reste sur un siège, à s.y)
    if (s && doux() && s.parTerre !== undefined) s = { ...s, y: s.parTerre };
    siege = s;
    if (doux()) { if (s) Object.assign(etat, { x: s.x, z: s.z, y: s.y - ASSIS, cap: s.cap }); glisserDepuis(...avant); }
    M.joueur.asseoir(!!s, doux() && s?.parTerre !== undefined);
    if (s) {
      vueAvantSiege = { lacet: cam.lacet, tangage: cam.tangage, distance: cam.distance };
      if (vue) Object.assign(cam, vue);
    } else if (vueAvantSiege) {
      Object.assign(cam, vueAvantSiege);
      vueAvantSiege = null;
    }
  },
  /**
   * S'asseoir sur le banc b (monde.js : pointDuBanc) là où l'on est, et y rester (jusqu'à ce qu'on marche) ; le
   * compagnon saute à côté, du côté où il reste le plus de banc, s'il y a la place. La caméra passe derrière, de trois quarts.
   */
  asseoirSurBanc(b) {
    const p = pointDuBanc(b, etat.x, etat.z), l = Math.hypot(b.a[0] - b.de[0], b.a[1] - b.de[1]);
    const fc = l > 0.01 ? p.f + (p.f > 0.5 ? -0.62 : 0.62) / l : -1, marge = l > 0.01 ? 0.15 / l : 0;
    const cote = fc >= -marge && fc <= 1 + marge ? { x: b.de[0] + fc * (b.a[0] - b.de[0]), z: b.de[1] + fc * (b.a[1] - b.de[1]), y: b.y, cap: b.cap } : null;
    this.asseoir({ x: p.x, z: p.z, y: b.y, cap: b.cap, libre: true, cote }, { lacet: b.cap + Math.PI + (b.vue ?? 0.35), tangage: 0.2, distance: 4.6 });
  },
  /**
   * L'écran qui se couvre d'une lumière pâle (oui), ou se découvre, en une demi-seconde ; se résout une fois fait (2026-11-01, Yakushima : on
   * passe à travers le vieux cèdre creux ; de l'autre côté, il fait nuit).
   */
  fondu: (oui) => new Promise((fin) => { $('.fondu').classList.toggle('vue', oui); setTimeout(fin, 560); }),
  /** La vapeur (d'un sauna) qui envahit l'écran (oui), ou se dissipe. */
  vapeur: (oui) => $('.vapeur-ecran').classList.toggle('visible', oui),
  /** On ressort en sueur : les habits trempés sèchent dans une dizaine de secondes ; le compagnon s'ébrouera. */
  transpirer() {
    Object.assign(mouille.joueur, { v: 1, ligne: 1.45, hors: -8 });
    Object.assign(mouille.kon, { v: 0.9, ligne: 0.5, hors: -8, ebroue: false });
  },
  /**
   * La nuit tombe (oui) ou le jour revient, en un peu plus d'une seconde ; se résout une fois fait. Elle reste
   * jusqu'à ce qu'on rappelle le jour (le campeur d'Aogashima, le batelier d'Itsukushima) : les étoiles, les
   * lanternes allumées, l'air de nuit ; et des gens disent autre chose (txn).
   */
  nuit: (oui) => M.vie ? M.vie.nuit(oui) : new Promise((fin) => {
    M.nuit.cible = oui ? 1 : 0;
    M.nuit.fin = fin;
  }),
  /** Fait-il nuit (ou la nuit tombe-t-elle) ? */
  get estNuit() { return M.vie ? M.vie.estNuit : M.nuit.cible === 1; },
  /** Le texte cle du lieu, ou, la nuit, sa variante « cleNuit » s'il y en a une. */
  txn: (cle) => (jeu.estNuit && tx(`${cle}Nuit`)) || tx(cle),
  // les trésors (tresors.js) : le secret du lieu, les indices vus, ce qu'on porte dans son sac (une momiji manjū…)
  secretTrouve, indiceVu, voirIndice,
  trouverSecret: (id) => decouvrirSecret(id),
  aDansSac: (o) => M.sac.has(o),
  donner: (o) => { M.sac.add(o); },
  prendre: (o) => { M.sac.delete(o); },
  /** Un geste du voyageur ('creuser', 'offrir', 'prier', 'washi', 'kokiriko'… : personnages.js), ou null. */
  geste: (g) => {
    if (!doux()) return M.joueur.geste(g);
    // (le style doux : le geste précisé par l'action, « offrir » pour ramasser, pour lancer… ; et null le laisse aller au bout : ce qu'il a ramassé, il le montre jusqu'à la fin de l'action)
    const v = enAction?.verbe, en = M.joueur.gesteEnCours;
    if (g === null) { if (!(enAction && en && (en.nom === 'ramasser' || en.nom === 'prendre'))) M.joueur.finirGeste(); return; }
    const n = GESTE_PRECIS[v]?.[g] || g;
    // (« prier » est déjà le bon : le même geste redemandé repart du début)
    if (en?.nom === n) M.joueur.geste(null);
    M.joueur.geste(n);
  },
  /** Une expression du voyageur (expressions.js : 'surprise', 'peur', 'rire'…), pendant duree secondes. */
  expression: (nom, duree) => reagir(nom, duree),
  /** (le style doux) Prendre ce qui est devant soi ; se résout quand les mains le touchent. Dans l'autre style : tout de suite. */
  saisir: async () => { if (doux() && enAction) await jouerGeste(enAction.verbe === 'prendre' ? 'prendre' : 'ramasser'); },
  /** Un objet dans la main droite du voyageur (personnages.js, tenir), ou null ; opt.leve : le bras reste levé (une torche). */
  tenir: (o, opt) => M.joueur.tenir(o, opt),
  /**
   * Le voyageur posé en x, z, tourné vers cap (une scène où il doit se tenir à une place : à côté de la planche du
   * secret, sur l'estrade de la kokiriko) ; y : la hauteur du sol voulu (une estrade), sinon celle où il est.
   */
  placer(x, z, cap, y) {
    const monde = M.lieu.monde, de = (y ?? etat.y) + 0.5;
    let h = monde.hauteur(x, z, de);
    // (jamais là où l'on ne peut pas être, ni enfermé : posé entre les murs du socle d'une statue ou d'un tronc d'offrandes, on
    // n'en sortait plus, 2026-10-30, les Trente Bouddhas ; on prend la place la plus proche d'où l'on peut partir, à 2 m au plus)
    const bon = (xx, zz, hh) => monde.libre(xx, zz, hh) && !monde.enferme(xx, zz, hh);
    if (!bon(x, z, h)) {
      cherche: for (let r = 0.1; r < 2.05; r += 0.1) {
        for (let k = 0; k < 24; k++) {
          const t = (k / 24) * 2 * Math.PI, xx = x + Math.sin(t) * r, zz = z + Math.cos(t) * r, hh = monde.hauteur(xx, zz, de);
          if (bon(xx, zz, hh)) { x = xx; z = zz; h = hh; break cherche; }
        }
      }
    }
    Object.assign(etat, { x, z, y: h, vx: 0, vz: 0 });
    if (cap !== undefined) etat.cap = cap;
  },
  /**
   * Monter (ou descendre) une échelle : le voyageur suit les points [[x, y, z], …] en duree secondes, tourné vers cap,
   * les mains l'une au-dessus de l'autre ; se résout en haut (ou en bas).
   */
  grimper: (points, duree = 1.8, cap) => new Promise((fin) => {
    grimpe = { points, duree, t: 0, fin };
    if (cap !== undefined) etat.cap = cap;
    M.joueur.geste('grimper');
  }),
  /**
   * Monter dans la barque (Takachiho) : le voyageur s'assoit au milieu, le compagnon à la proue ; la caméra passe derrière.
   * On rame dès que le dialogue est fini.
   */
  embarquer() {
    const b = M.barque, B = M.lieu.barque;
    if (!b) return;
    Object.assign(b, { actif: true, v: 0, w: 0, x: B.quai.x, z: B.quai.z, cap: B.quai.cap, cascade: false });
    if (siege) seLever();
    M.joueur.asseoir(true);
    Object.assign(cam, { lacet: b.cap + Math.PI, tangage: 0.34, distance: 7.6 });
    camera.userData.place = false;
    piloter(0, 0, 0);
  },
  /** Descendre de la barque : on la rend au ponton (elle retourne à son anneau), le voyageur se retrouve sur le ponton. */
  debarquer() {
    const b = M.barque, B = M.lieu.barque;
    if (!b?.actif) return;
    b.actif = false;
    Object.assign(b, { x: B.quai.x, z: B.quai.z, cap: B.quai.cap, v: 0, w: 0, arrose: 0 });
    b.objet.position.set(b.x, B.niveau, b.z);
    b.objet.rotation.set(0, b.cap, 0);
    b.rames.forEach((r, i) => { const s = i ? 1 : -1; if (B.rangerRame) B.rangerRame(r, s); else r.rotation.set(0, s * 0.15, s * 0.12); });
    M.joueur.ramer(null);
    M.joueur.asseoir(false);
    const [x, z, cap] = B.debarque;
    Object.assign(etat, { x, z, cap, vx: 0, vz: 0, y: M.lieu.monde.hauteur(x, z, B.niveau + 1) });
    Object.assign(renard, { x: x - Math.sin(cap) * 1.1, z: z - Math.cos(cap) * 1.1, nage: false });
    renard.y = M.lieu.monde.hauteur(renard.x, renard.z, B.niveau + 1);
    Object.assign(cam, { lacet: cap + Math.PI, tangage: 0.24, distance: 6.4 });
    camera.userData.place = false;
  },
  /** Est-on dans la barque ? */
  get enBarque() { return !!M.barque?.actif; },
  /** Un son : 'magie' (son.js), ou un son du bruitage ('pelle', 'boite'). */
  son: (nom, o) => { if (nom === 'magie') son.magie(); else if (nom.startsWith('oiseau/')) M.bruitage.oiseau(nom.slice(7), o); else M.bruitage.jouerSon(nom, o); },
  /** Des mottes de terre jetées en (x, y, z), qui retombent à la hauteur sol. */
  terre: (x, y, z, sol, n) => M.effets.terre(x, y, z, sol, n),
  /** Un petit nuage « pouf » en x, y, z (taille s), et son bruit (2026-10-28 : le renard blanc de Motonosumi). */
  nuage: (x, y, z, s = 1) => { M.effets.nuage(x, y, z, s); M.bruitage.pouf({ pan: panDe(x, z) }); },
  /** Une feuille de papier sur l'écran (une carte, une photo : du SVG), ou null : on la range. */
  image: (html, classe) => montrerFeuille(html, classe),
  /** La caméra descend et lève les yeux vers le ciel (oui : les étoiles), ou reprend sa place. */
  leverLesYeux(oui) {
    if (oui && !M.nuit.camera) {
      M.nuit.camera = { lacet: cam.lacet, tangage: cam.tangage, distance: cam.distance };
      // (style doux : la Voie lactée au milieu, et personne entre elle et le voyageur ; 2026-12-26)
      const cache = (l) => M.passants.some((q) => { const x = q.etat.x - etat.x, z = q.etat.z - etat.z, f = x * Math.sin(l) + z * Math.cos(l); return f > 0 && f < 3.6 && Math.abs(x * Math.cos(l) - z * Math.sin(l)) < 0.5; });
      Object.assign(cam, { lacet: DOUX ? [-0.3, -0.42, -0.18, -0.55, -0.05].find((l) => !cache(l)) ?? -0.3 : 0, tangage: -0.3, distance: 3.6 });
    } else if (!oui && M.nuit.camera) {
      Object.assign(cam, M.nuit.camera);
      M.nuit.camera = null;
    }
  },
  /**
   * Le temps d'un petit jeu (les nouilles qui glissent de Takachiho) : chaque appui sur A (la touche, le bouton, un appui
   * sur l'écran) appelle fn ; null : les appuis reprennent leur rôle.
   */
  capterAppuis(fn) { appuis = fn; },
  /** Une consigne en bas de l'écran (celle d'un petit jeu), ou plus (null). */
  aide(texte) {
    const el = $('.aide');
    if (texte) { el.textContent = texte; el.classList.remove('vue'); return; }
    el.classList.add('vue');
    el.textContent = tactile ? t('aideTel') : t('aideOrdi');
  },
  /**
   * Le voyageur marche le long des points [[x, z], …], à vitesse m/s (faire trois fois le tour des cèdres mariés) : ses
   * pas, le compagnon qui suit ; se résout au bout.
   */
  marcher: (points, vitesse = 1.6) => new Promise((fin) => {
    const cum = [0];
    for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    if (points.length < 2 || cum[cum.length - 1] < 0.01) { fin(); return; }
    marche = { points, cum, v: vitesse, s: 0, i: 0, fin };
  }),
  /** Le compagnon danse (oui), ou s'arrête. */
  danserCompagnon(oui) { M.kon.danser(oui, 0); },
  /** Un éclat de lumière sur tout le paysage, de cette couleur, qui s'éteint en duree secondes (la lumière qui jaillit de la grotte). */
  eclat(couleur = '#fff4d8', duree = 0.35) {
    M.flash.c.set(couleur);
    M.flash.v = 1.1;
    M.flash.vite = 1.1 / Math.max(0.1, duree);
  },
  /** Joue-t-on sur un écran tactile ? (les consignes : « glisse », « appuie ») */
  tactile,
  /** Peut-on partir en bateau vers ce lieu ? (pas s'il est en essai, pour un visiteur) */
  peutPartir,
  /**
   * Partir en bateau vers un autre lieu (le batelier d'Udo vers Yakushima, et retour) : la carte de la traversée (traversee.js),
   * le petit bateau qui avance pas à pas, la corne au départ et à l'arrivée, puis le lieu, où l'on arrive au quai
   * (?arrivee=bateau). La première fois, Yakushima s'ouvre (au carnet, à la garde-robe, et sur la carte : son « Visiter en 3D »).
   * o.moyen 'pousse' : en pousse-pousse (de Dōgo Onsen au sanctuaire Isaniwa, et retour) : le plan du quartier (carteCourse), le
   * pousse-pousse qui roule dans la rue, sa clochette au départ et à l'arrivée au lieu de la corne.
   */
  async partir(lieu, o = {}) {
    const pousse = o.moyen === 'pousse';
    prechargerLieu(lieu);
    if (ILES[lieu]) memoire.ecrire(ILES[lieu], 'oui');
    const el = $('.voyage');
    el.innerHTML = pousse ? carteCourse(M.lieu.id, lieu, langue) : carteTraversee(M.lieu.id, lieu, langue);
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('vue'));
    if (pousse) M.bruitage.oiseau('grelots', { force: 2.2 }); else M.bruitage.oiseau('corne');
    await attendre(800);
    // (la carte couvre tout l'écran : le paysage ne se dessine plus derrière elle, le bateau avance sans à-coups)
    M.enMer = true;
    await animerTraversee(el, pousse ? { duree: 4600, roulis: 0.35, pas: 210 } : { duree: 6500 });
    if (pousse) M.bruitage.oiseau('grelots', { force: 1.8 }); else M.bruitage.oiseau('corne', { force: 0.8 });
    await attendre(pousse ? 1000 : 1400);
    const u = new URLSearchParams(location.search);
    u.set('lieu', lieu);
    u.set('arrivee', 'bateau');
    for (const k of ['compagnon', 'photo', 'demo']) u.delete(k);
    location.href = `${location.pathname}?${u}`;
    await attendre(60000);
  },
};

// ---------------------------------------------------------------- Les trésors (2026-10-23) : les secrets, le marchand
/** Les scènes que le lieu demande (la porte de bambous qui s'ouvre…) : jouées dès qu'on est libre. */
const scenes = [];
/** Ce que reçoit, à chaque image, ce que le lieu anime : le joueur, la nuit, une scène à jouer. */
// (refleter(calque, oui) : ce qui est sur ce calque se voit, ou non, dans le reflet de l'eau calme : le phénix du Pavillon
// d'or, qui manque au reflet la nuit)
const contexteAnime = {
  joueur: etat, get nuit() { return M.nuit.v; }, get champ() { return camera.fov; }, get oeil() { return camera.position; }, scene: (fn) => scenes.push(fn),
  // (2026-11-05, Tsubosaka : les rakan à part changent avec le compagnon choisi et le voyageur)
  get compagnon() { return espece || 'kon'; }, get perso() { return sorte || 'garcon'; },
  refleter: (calque, oui) => { if (M.miroir) M.miroir.calques[oui ? 'enable' : 'disable'](calque); },
  // (2026-10-28, Motonosumi : le compteur des torii écrit en bas de l'écran, dans la langue du joueur, sans arrêter la marche)
  aide: (texte) => jeu.aide(texte), tx: (cle) => tx(cle),
  // (2026-11-01, Yakushima : le petit esprit qui monte sur le dos du compagnon ; les rides sous les pas du grand cerf)
  renard, get kon() { return M.kon; }, rond: (x, y, z, r, d) => M.effets.rond(x, y, z, r, d),
};
/** Une scène : le joueur s'arrête le temps d'un dialogue (fn(jeu)), puis repart. */
async function jouerScene(fn) {
  etat.mode = 'dialogue';
  touches.clear();
  etat.vx = etat.vz = 0;
  try { await fn(jeu); } finally { if (etat.mode === 'dialogue') etat.mode = 'jeu'; }
}

/** Une feuille de papier sur l'écran (la carte au trésor, la photo de classe, la lettre), ou null : on la range. */
function montrerFeuille(html, classe = '') {
  const el = $('.feuille');
  if (!html) { el.hidden = true; el.innerHTML = ''; return; }
  el.innerHTML = `<div class="feuille-papier ${classe}">${html}</div>`;
  el.hidden = false;
}

/**
 * Un secret trouvé (tresors.js) : le koban tourne sur ses rayons dorés, sa petite musique ; on dit lequel ; le
 * compagnon s'en réjouit ; et l'on apprend où trouver le marchand qui les accepte.
 */
async function decouvrirSecret(id) {
  if (!trouverSecret(id)) return;
  const T = t('tresors'), el = $('.tampon-obtenu');
  // (le style doux : le koban, pour de vrai, levé dans sa main ; assis, ou en barque : la fiche, comme avant)
  if (doux() && !siege && camLibre() && M.joueur.objet.visible) await trouver('koban', { ruban: T.secrets[id], dit: T.trouve(phraseDe(M.lieu)), enMain: ['prendre', 'ramasser'].includes(enAction?.verbe) });
  else {
    el.innerHTML = `<div class="tampon-papier piece-gagnee koban-gagne"><span class="ruban">${T.secrets[id]}</span><div class="tampon-presse koban-tourne">${dessinKoban(120, 'obtenu')}</div></div>`;
    el.hidden = false;
    son.koban();
    reagir('emerveille', 3.5);
    await attendre(1100);
    await dialogue.dire(T.trouve(phraseDe(M.lieu)));
    el.hidden = true;
  }
  M.kon.sauter();
  M.bruitage.cri(espece, { pan: panDe(renard.x, renard.z) });
  await dialogue.dire(tc('koban'), { qui: tc('nom') });
  if (memoire.lire('baladeMarchandVu') !== 'oui' && T.marchandOu[M.lieu.id]) await dialogue.dire([T.marchandOu[M.lieu.id]]);
}

/** Un koban gagné autrement qu'en trouvant un secret (le sumo des compagnons, role.js) : la pièce qui tourne, son ruban, une phrase ; vrai s'il est nouveau. */
async function gagnerKoban(id, ruban, phrase) {
  if (!trouverSecret(id)) return false;
  if (doux() && !siege && camLibre() && M.joueur.objet.visible) { await trouver('koban', { ruban, dit: phrase }); return true; }
  const el = $('.tampon-obtenu');
  el.innerHTML = `<div class="tampon-papier piece-gagnee koban-gagne"><span class="ruban">${ruban}</span><div class="tampon-presse koban-tourne">${dessinKoban(120, 'obtenu')}</div></div>`;
  el.hidden = false;
  son.koban();
  reagir('emerveille', 3.5);
  await attendre(1100);
  await dialogue.dire(phrase);
  el.hidden = true;
  return true;
}

/**
 * On parle à Bunbuku. La première fois, il se présente (le compagnon réagit ; Pon reconnaît son oncle). Sans koban ni
 * achat, il dit que chaque lieu cache un secret ; sinon, sa boutique s'ouvre.
 */
async function parlerMarchand() {
  const T = t('tresors').marchand, mq = M.marchand, qui = { qui: T.nom };
  mq.capVoulu = Math.atan2(etat.x - mq.x, etat.z - mq.z);
  mq.perso.saluer();
  const vu = memoire.lire('baladeMarchandVu') === 'oui';
  if (!vu) {
    await dialogue.dire(T.intro, qui);
    M.kon.sauter();
    M.bruitage.cri(espece, { pan: panDe(renard.x, renard.z) });
    await dialogue.dire(tc('marchand'), { qui: tc('nom') });
    if (espece === 'pon') await dialogue.dire(T.introPon, qui);
    memoire.ecrire('baladeMarchandVu', 'oui');
  }
  if (koban() <= 0 && !ARTICLES.some((a) => aAchete(a.id)) && !modeDev()) { await dialogue.dire(T.pasDeKoban, qui); return; }
  if (vu) await dialogue.dire(T.revoir, qui);
  ouvrirBoutique();
}

let choixArticle = null, messageBoutique = '';
function ouvrirBoutique() {
  touches.clear();
  etat.vx = etat.vz = 0;
  etat.mode = 'boutique';
  document.body.classList.add('en-boutique');
  cadrerMarchand();
  choixArticle = null;
  messageBoutique = '';
  majBoutique();
  $('.boutique').hidden = false;
}
function fermerBoutique() {
  $('.boutique').hidden = true;
  document.body.classList.remove('en-boutique');
  M.cadre = null;
  camera.userData.place = false;
  if (M.marchand) M.marchand.capVoulu = M.marchand.cap;
  etat.mode = 'jeu';
}
/**
 * La caméra de côté, entre le voyageur et le marchand (du côté où rien ne la gêne) ; sur un écran large, les deux un peu à
 * gauche (le panneau est à droite) ; en hauteur, en haut (le panneau est en bas). Le voyageur se tourne vers le marchand.
 */
function cadrerMarchand() {
  const mq = M.marchand, L = M.lieu, portrait = innerWidth < innerHeight;
  const cx = (mq.x + etat.x) / 2, cz = (mq.z + etat.z) / 2, dx = etat.x - mq.x, dz = etat.z - mq.z, l = Math.hypot(dx, dz) || 1;
  const D = portrait ? 5.4 : 4.4, y0 = mq.y, vers = new THREE.Vector3(cx, y0 + 0.85, cz);
  // de côté (d'un côté ou de l'autre, un peu tournée au besoin), là où rien ne cache ni le voyageur ni le marchand
  let de = null, mieux = Infinity;
  for (const a of [0, 0.35, -0.35, 0.7, -0.7]) {
    for (const sg of [1, -1]) {
      const ux = -(dz / l) * sg, uz = (dx / l) * sg, ca = Math.cos(a), sa = Math.sin(a);
      const c = new THREE.Vector3(cx + (ux * ca - uz * sa) * D, y0 + 1.5, cz + (ux * sa + uz * ca) * D);
      const dir = c.clone().sub(vers), ld = dir.length();
      let g = gene(c) + gene(c, mq) + Math.abs(a) * 0.5;
      if (L.terrain(c.x, c.z) > c.y - 0.4 || L.monde.visee(vers, dir.divideScalar(ld), ld) < ld - 0.05) g += 10;
      if (g < mieux) { mieux = g; de = c; }
    }
    if (mieux < 0.6) break;
  }
  const avant = vers.clone().sub(de).normalize(), droite = new THREE.Vector3().crossVectors(avant, new THREE.Vector3(0, 1, 0)).normalize();
  if (portrait) vers.y -= 1.1; else vers.addScaledVector(droite, 1.0);
  M.cadre = { de, vers, champ: portrait ? 60 : 42 };
  camera.userData.place = false;
  etat.cap = Math.atan2(mq.x - etat.x, mq.z - etat.z);
  mq.capVoulu = Math.atan2(etat.x - mq.x, etat.z - mq.z);
}
/** L'icône d'un article : la sienne, celle de sa première pièce de tenue, ou celle d'un compagnon. */
function iconeDe(a, taille) {
  if (a.sorte === 'tenue') return icone(a.pieces[0], sorte, taille);
  return iconeArticle(a.id, taille);
}
/**
 * Le panneau de la boutique : les articles par prix ; celui qu'on regarde, ce qu'il fait, et le bouton pour l'acheter.
 * montrer : un sélecteur (ce qu'il fait, ce que dit le marchand) que le panneau fait défiler à la vue, s'il dépasse.
 */
function majBoutique(montrer = null) {
  const T = t('tresors'), TM = T.marchand, n = koban();
  const piecette = (k) => `<span class="piecettes">${Array.from({ length: k }, (_, i) => dessinKoban(13, `p${i}`)).join('')}</span>`;
  const groupes = [...new Set(ARTICLES.map((a) => a.prix))].map((prix) => `<div class="articles">${ARTICLES.filter((a) => a.prix === prix).map((a) => {
    const fait = aAchete(a.id);
    return `<button type="button" class="article${fait ? ' achete' : ''}${choixArticle === a.id ? ' actif' : ''}${!fait && n < a.prix ? ' cher' : ''}" data-article="${a.id}">`
      + `${iconeDe(a, 44)}<small>${T.articles[a.id][0]}</small>${fait ? `<em>${TM.aToi}</em>` : piecette(a.prix)}</button>`;
  }).join('')}</div>`).join('');
  const a = article(choixArticle);
  let info = `<p class="article-info">${TM.aide}</p>`;
  if (a) {
    const fait = aAchete(a.id), manque = a.prix - n;
    info = `<div class="article-info"><b>${T.articles[a.id][0]}</b><span>${T.articles[a.id][1]}</span>`
      + (fait ? `<em>${TM.aToi}</em>` : `<button type="button" class="acheter"${manque > 0 ? ' disabled' : ''}>${manque > 0 ? TM.manque(manque) : TM.acheter(a.prix)}</button>`) + '</div>';
  }
  $('.boutique').innerHTML = `<button class="fermer" type="button" aria-label="${t('fermer')}">×</button>`
    + `<h2>${TM.titre} <span>${TM.titreJa}</span></h2><p class="bourse">${dessinKoban(26, 'bourse')}<b>${n}</b></p>${groupes}${info}`
    + (messageBoutique ? `<p class="boutique-message"><b>${TM.nom}</b> « ${messageBoutique} »</p>` : '')
    + (modeDev() ? `<p class="boutique-dev"><button type="button" data-dev="plus">${TM.dev}</button><button type="button" data-dev="zero">${TM.devZero}</button></p>` : '');
  if (montrer) $(`.boutique ${montrer}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('.boutique').addEventListener('click', (e) => {
  if (e.target.closest('.fermer')) { fermerBoutique(); return; }
  const dev = e.target.closest('[data-dev]');
  if (dev) {
    if (dev.dataset.dev === 'plus') kobanDev(1);
    else {
      // (tout recommencer : on recharge la balade, pour rejouer les secrets depuis le début ; ce qu'on portait
      // d'acheté revient à ce qu'on avait, les compagnons achetés partent, la saison redevient l'été)
      remettreDev();
      location.reload();
      return;
    }
    son.choix();
    majBoutique();
    return;
  }
  if (e.target.closest('.acheter')) { acheterArticle(choixArticle); return; }
  const b = e.target.closest('[data-article]');
  if (!b) return;
  choixArticle = b.dataset.article;
  messageBoutique = '';
  son.choix();
  majBoutique('.article-info');
});
function acheterArticle(id) {
  const a = article(id), TM = t('tresors').marchand;
  if (!a) return;
  if (aAchete(id)) { messageBoutique = TM.deja; son.bip(); majBoutique('.boutique-message'); return; }
  if (!acheter(id)) { messageBoutique = TM.manque(a.prix - koban()); son.bip(); majBoutique('.boutique-message'); return; }
  son.achat();
  M.marchand.perso.saluer();
  M.kon.sauter();
  // (le calendrier magique : on s'en sert tout de suite, sans chercher où)
  if (id === 'calendrier' && !M.lieu.saisonFixe) { essayerCalendrier(); return; }
  messageBoutique = `${TM.merci} ${a.sorte === 'compagnon' ? TM.apres.compagnon(tcDe(id, 'nom')) : TM.apres[a.sorte]}`;
  majBoutique('.boutique-message');
}

/** Le calendrier vient d'être acheté : la boutique se ferme, et l'on choisit sa première saison. */
function essayerCalendrier() {
  const T = t('tresors');
  fermerBoutique();
  jouerScene(async (jeu) => {
    const r = await dialogue.choisir([`${T.marchand.merci} ${T.calendrierChoix}`], SAISONS.map((k) => T.saisons[k]), { qui: T.marchand.nom });
    const k = SAISONS[r];
    if (k && k !== M.saison) { changerSaison(k, { noter: !M.lieu.saison }); son.magie(); }
    await jeu.dire([...(k ? T.saisonChange(T.saisons[k]) : []), T.calendrierMenu]);
  });
}

// ---------------------------------------------------------------- Sumi, le peintre d'Inkami, et ses tableaux (inkami.js, 2026-11-19)
/** L'image d'un tableau : 'voyageur' est le portrait de celui qu'on joue (le garçon en samouraï, la fille en kimono d'or). */
function tableauDe(id) { return id === 'voyageur' && sorte === 'fille' ? 'voyageuse' : id; }
/**
 * On regarde un tableau : la fenêtre (l'image en grand, ce que fait Inkami, le bouton qui ouvre la boutique) ; se résout quand on la ferme.
 * Le jeu reste en mode dialogue (agir) : on ne marche pas, et les touches vont à la fenêtre.
 */
async function regarderTableau(id) {
  touches.clear();
  etat.vx = etat.vz = 0;
  son.choix();
  await montrerTableau($('.fond-tableau'), TEXTES_INKAMI[langue] || TEXTES_INKAMI.en, tableauDe(id), M.lieu.id, langue);
}
/**
 * On parle à Sumi : la première fois, il se présente et dit ce que fait son atelier ; il dit un mot du tableau qu'il peint ici (la nuit, de son
 * lampion), puis propose de le regarder de près. Son pinceau baissé tant qu'on lui parle (tenue.repos : la pose 'peindre').
 */
async function parlerPeintre() {
  const T = TEXTES_INKAMI[langue] || TEXTES_INKAMI.en, qui = { qui: T.nom }, id = M.lieu.peintre.tableau;
  const p = M.passants.find((q) => q.id === 'sumi');
  if (p) p.tenue.repos = true;
  try {
    const vu = memoire.lire('baladePeintreVu') === 'oui';
    await dialogue.dire(!vu ? T.intro : M.nuit.cible === 1 ? T.nuit : T.revoir, qui);
    await dialogue.dire([T.tableaux[tableauDe(id)][1], ...(vu ? [] : T.atelier)], qui);
    memoire.ecrire('baladePeintreVu', 'oui');
    if ((await dialogue.choisir([T.question], [T.oui, T.non], qui)) === 0) await regarderTableau(id);
    else await dialogue.dire(T.refus, qui);
  } finally {
    // (il se retourne vers sa toile — monde.js, retour — puis reprend son pinceau)
    if (p) setTimeout(() => { if (!p.etat.parle) p.tenue.repos = false; }, 900);
  }
}

// ---- la danse des fêtes (bon-odori) : la caméra de face, l'air de la fête ; une touche, un appui, et l'on s'arrête
function commencerDanse() {
  if (etat.mode !== 'jeu' || M.barque?.actif || M.lieu.conduite?.actif || (siege && !siege.libre)) return;
  if (siege) seLever();
  touches.clear();
  etat.vx = etat.vz = 0;
  etat.mode = 'danse';
  cadrerDeFace(false);
  // (le premier temps de la danse tombe avec celui de la musique, après son introduction)
  const avance = M.musique.fete(true), b0 = avance ? -avance * (112 / 60) : 0;
  M.joueur.danser(true, b0);
  M.kon.danser(true, b0);
  const aide = $('.aide');
  aide.textContent = t('tresors').danseAide;
  aide.classList.remove('vue');
  document.body.classList.add('en-danse');
}
function arreterDanse() {
  if (etat.mode !== 'danse') return;
  M.joueur.danser(false);
  M.kon.danser(false);
  M.musique.fete(false);
  M.cadre = null;
  camera.userData.place = false;
  const aide = $('.aide');
  aide.classList.add('vue');
  aide.textContent = tactile ? t('aideTel') : t('aideOrdi');
  document.body.classList.remove('en-danse');
  etat.mode = 'jeu';
}

// ---- les feux d'artifice : la nuit (on peut l'attendre), sur la mer derrière le torii ou dans le cratère du petit volcan
async function lancerFeux() {
  const L = M.lieu, T = t('tresors');
  if (!L.feux || etat.mode !== 'jeu') return;
  await jouerScene(async () => {
    if (M.feux.actif()) { await dialogue.dire([T.feuxDeja]); return; }
    if (!jeu.estNuit) {
      if ((await dialogue.choisir(T.feuxNuit, [t('oui'), t('non')])) !== 0) return;
      await jeu.nuit(true);
    }
    M.bruitage.sons(['feu/depart', 'feu/boum', 'feu/crepite']);
    await dialogue.dire(T.feuxDebut);
    // le spectacle, assez loin pour le voir en entier (trop près, on l'éloigne dans la même direction : les bombes
    // éclatent haut, il faudrait se tordre le cou)
    const S0 = L.feux, hm = (S0.haut[0] + S0.haut[1]) / 2;
    const dx = S0.x - etat.x, dz = S0.z - etat.z;
    const d = Math.hypot(dx, dz) || 1, k = Math.max(d, hm * 1.6, S0.loin ?? 0) / d; // (loin : la distance la plus courte, pour de grosses gerbes)
    const S = { ...S0, x: etat.x + dx * k, z: etat.z + dz * k };
    S.y = Math.max(S0.y, L.terrain(S.x, S.z) + 0.5);
    // la caméra derrière le voyageur, tournée vers le spectacle, un peu plus bas ; elle lève les yeux vers les bombes
    Object.assign(cam, { lacet: Math.atan2(etat.x - S.x, etat.z - S.z), tangage: -0.05, distance: 5 });
    M.regardHaut = M.dernierRegard = { x: S.x, y: S.y + hm * 0.85, z: S.z };
    etat.cap = Math.atan2(S.x - etat.x, S.z - etat.z);
    camera.userData.place = false;
    M.feux.spectacle(S, {
      depart(x, y, z) {
        const d = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z);
        M.bruitage.feu('depart', { force: Math.min(1, 40 / (d + 10)), pan: panDe(x, z), delai: d / 343 });
      },
      eclat(x, y, z, c, force, crepite) {
        const d = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z), pan = panDe(x, z);
        M.flash.c.setRGB(c[0], c[1], c[2]);
        M.flash.v = Math.min(1.1, M.flash.v + 0.5 * force * Math.min(1, 110 / d));
        M.bruitage.feu('boum', { force: Math.min(1.2, 100 / (d + 20)) * force, pan, delai: d / 343 });
        if (crepite) M.bruitage.feu('crepite', { force: Math.min(1, 80 / (d + 20)), pan, delai: d / 343 + 1.1 });
      },
    }).then(() => {
      M.regardHaut = null;
      scenes.push(async () => {
        M.kon.sauter();
        await dialogue.dire(tc('feux'), { qui: tc('nom') });
      });
    });
  });
}

// ---- l'appareil photo : la caméra de face, plus près ; on tourne autour du voyageur, qui prend la pose
let avantPhoto = null;
const photo = creerPhoto($('.photo'), {
  t: () => t('tresors').photo, son,
  // l'image du jeu, à l'instant (dessinée maintenant : on la copie avant que le navigateur ne l'efface)
  capturer() {
    dessiner(0, temps);
    const c = document.createElement('canvas');
    c.width = toile.width;
    c.height = toile.height;
    c.getContext('2d').drawImage(toile, 0, 0);
    return c;
  },
  infos() {
    // (foyer : où est le milieu du voyageur dans l'image, de 0 à 1 ; la carte postale se recadre sur lui)
    const v = new THREE.Vector3(etat.x, etat.y + 0.8, etat.z).project(camera);
    const L = M.lieu, pris = lireTampons()[L.id] || [];
    return {
      foyer: [(v.x + 1) / 2, (1 - v.y) / 2], id: L.id, lieu: nomDe(L), phrase: phraseDe(L), lieuJa: L.nomJa, salut: t('tresors').photo.salut(phraseDe(L)), compagnon: tc('nom'),
      date: new Date().toLocaleDateString(langue === 'en' ? 'en-GB' : langue, { year: 'numeric', month: 'long', day: 'numeric' }),
      tampons: L.tampons.filter((tp) => pris.includes(tp.id)).map((tp) => dessinTampon(tp, L.nomJa, 200)),
    };
  },
  // (les expressions : dans le style doux seulement)
  visages: () => (doux() ? POUR_PHOTO : null),
  visage(v) { M.joueur.imposerVisage(v); },
  pose(g) { M.joueur.geste(g); if (g) { M.kon.sauter(); M.bruitage.cri(espece, { force: 0.6 }); } },
  fermer: () => fermerPhoto(),
});
function ouvrirPhoto() {
  if (etat.mode !== 'jeu' || M.barque?.actif) return;
  if (siege?.libre) seLever();
  touches.clear();
  etat.vx = etat.vz = 0;
  etat.mode = 'photo';
  avantPhoto = { lacet: cam.lacet, tangage: cam.tangage, distance: cam.distance };
  Object.assign(cam, { lacet: etat.cap, tangage: 0.12, distance: 3.6 });
  camera.userData.place = false;
  document.body.classList.add('en-photo');
  photo.ouvrir();
}
function fermerPhoto() {
  photo.fermer();
  M.joueur.geste(null);
  M.joueur.imposerVisage(null);
  if (avantPhoto) Object.assign(cam, avantPhoto);
  camera.userData.place = false;
  document.body.classList.remove('en-photo');
  etat.mode = 'jeu';
}

// ---- le calendrier magique : la saison de la balade (les couleurs, ce qui tombe du ciel, la neige sous les pas)
const POIDS_SAISON = { ete: [0, 0, 0], printemps: [1, 0, 0], automne: [0, 1, 0], hiver: [0, 0, 1] };
function changerSaison(s, { tout = false, noter = true } = {}) {
  if (!SAISONS.includes(s)) s = 'ete';
  M.saison = s;
  if (noter) memoire.ecrire('baladeSaison', s);
  M.saisonCible = POIDS_SAISON[s];
  if (tout) M.mats.saisons.value.set(...M.saisonCible);
  M.effets.effacerEmpreintes();
  M.chutes.regler(s);
  M.vie?.saison(s);
}

// ---------------------------------------------------------------- Le jeu
/** Le joueur au départ du lieu (ou dans la pose d'une capture), son compagnon à côté. */
function placer() {
  const L = M.lieu, D = REPRISE || (ARRIVEE && L.arrivee ? L.arrivee : L.depart);
  Object.assign(etat, { x: D.x, z: D.z, cap: D.cap, vitesse: 0, vx: 0, vz: 0 });
  cam.lacet = D.cap + Math.PI;
  const photo = PHOTO && L.photos[PHOTO];
  if (photo) {
    Object.assign(etat, { x: photo.x, z: photo.z, cap: photo.cap });
    Object.assign(cam, { lacet: photo.lacet, tangage: photo.tangage, distance: photo.distance });
  }
  etat.y = L.monde.hauteur(etat.x, etat.z, REPRISE ? REPRISE.y + 0.5 : undefined);
  // le compagnon : à droite et un peu en arrière
  const dx = Math.cos(etat.cap), dz = -Math.sin(etat.cap), fx = Math.sin(etat.cap), fz = Math.cos(etat.cap);
  Object.assign(renard, { x: etat.x - dx * 1.3 - fx * 0.5, z: etat.z - dz * 1.3 - fz * 0.5, cap: etat.cap + 0.6 });
  renard.y = L.monde.hauteur(renard.x, renard.z);
}

/**
 * Les deux voyageurs côte à côte, face à l'objectif (le choix du départ, la première fois ; pour la capture « perso »,
 * le compagnon devant eux).
 */
function cadrerLesDeux() {
  const L = M.lieu, p = L.photos.perso;
  Object.assign(etat, { x: p.x, z: p.z, cap: p.cap });
  Object.assign(cam, { lacet: p.lacet, tangage: p.tangage, distance: p.distance });
  etat.y = L.monde.hauteur(etat.x, etat.z);
  M.joueur = M.voyageurs.garcon;
  M.autre = M.voyageurs.fille;
  M.joueur.objet.visible = M.autre.objet.visible = true;
  const dx = Math.cos(etat.cap), dz = -Math.sin(etat.cap), fx = Math.sin(etat.cap), fz = Math.cos(etat.cap);
  Object.assign(renard, { x: etat.x + dx * 0.55 + fx * 0.85, z: etat.z + dz * 0.55 + fz * 0.85, cap: etat.cap - 0.3 });
  renard.y = L.monde.hauteur(renard.x, renard.z);
  if (!PHOTO) for (const c of Object.values(M.compagnons)) c.objet.visible = false;
  camera.userData.place = false;
}

/**
 * Le choix du compagnon, au départ de chaque visite : les trois assis en rang devant le voyageur, face à une
 * caméra basse (M.cadre), comme les trois créatures qu'on présente au début des jeux.
 */
const trio = { actif: false, places: [], liste: COMPAGNONS };
function cadrerTrio() {
  const L = M.lieu, p = L.photos.perso;
  Object.assign(etat, { x: p.x, z: p.z, cap: p.cap, vitesse: 0, vx: 0, vz: 0 });
  etat.y = L.monde.hauteur(etat.x, etat.z);
  M.autre.objet.visible = false;
  const fx = Math.sin(etat.cap), fz = Math.cos(etat.cap), dx = Math.cos(etat.cap), dz = -Math.sin(etat.cap);
  // (les trois de départ, et les compagnons secrets qu'on a achetés au marchand : jusqu'à six en rang)
  trio.liste = compagnonsDispo();
  // (en rang ; plus de trois — les compagnons secrets achetés au marchand — : sur deux rangs, comme pour une photo de
  // classe, les trois de départ devant, les autres derrière, entre eux, la caméra un peu plus haut)
  const n = trio.liste.length, deux = n > 3, m = n - 3, ecart = deux ? 0.62 : 0.8, s = deux && m % 2 ? 0.155 : 0;
  trio.places = trio.liste.map((e, i) => {
    const derriere = deux && i >= 3, j = derriere ? i - 3 : i;
    const k = derriere ? j - (m - 1) / 2 + s / ecart : j - (deux ? 1 : (n - 1) / 2) - s / ecart;
    const avant = derriere ? 0.85 : deux ? 1.55 : 1.15;
    const x = etat.x + fx * avant + dx * k * ecart, z = etat.z + fz * avant + dz * k * ecart;
    return { x, z, y: L.monde.hauteur(x, z, etat.y), cap: etat.cap - k * 0.2 };
  });
  for (const [e, c] of Object.entries(M.compagnons)) c.objet.visible = trio.liste.includes(e);
  trio.actif = true;
  // (plus loin sur un écran en hauteur : ils doivent tenir dans sa largeur ; sur un écran large, un peu à gauche : le
  // menu du choix est à droite)
  const portrait = innerWidth < innerHeight, loin = portrait ? (deux ? 4.6 : 4.3) : deux ? 3.3 : 2.9;
  const cx = etat.x + fx * 1.15, cz = etat.z + fz * 1.15, y0 = trio.places[deux ? 1 : Math.floor((n - 1) / 2)].y;
  const decale = portrait ? 0 : deux ? 0.55 : 0.42, haut = deux ? 1.85 : 1.25 + loin * 0.04;
  M.cadre = {
    de: new THREE.Vector3(cx + fx * loin + dx * decale, y0 + haut, cz + fz * loin + dz * decale),
    vers: new THREE.Vector3(cx - fx * 0.35 + dx * decale, y0 + (portrait ? (deux ? -0.1 : 0.35) : 0.2), cz - fz * 0.35 + dz * decale),
  };
  camera.userData.place = false;
}

/**
 * Le point d'une ligne brisée [[x, z], …] le plus proche de x, z : { x, z, d (la distance), tx, tz (le sens de la ligne là), bout
 * (au-delà de son premier ou de son dernier point) }.
 */
function auPlusPresDe(points, x, z) {
  let q = { d: Infinity, x, z, tx: 0, tz: 1, bout: false };
  const n = points.length - 1;
  for (let k = 0; k < n; k++) {
    const [x0, z0] = points[k], [x1, z1] = points[k + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1;
    const f0 = ((x - x0) * dx + (z - z0) * dz) / (l * l), f = Math.min(1, Math.max(0, f0)), px = x0 + f * dx, pz = z0 + f * dz, d = Math.hypot(x - px, z - pz);
    if (d < q.d) q = { d, x: px, z: pz, tx: dx / l, tz: dz / l, bout: (k === 0 && f0 < 0) || (k === n - 1 && f0 > 1) };
  }
  return q;
}

/**
 * Un talus, une falaise derrière le voyageur (le style doux, 2026-12-28, Tsubosaka au pied des bouddhas de pierre) : la caméra montait dessus et ne le voyait plus du tout.
 * Le long du regard, à partir du voyageur : s'il suffit de monter un peu pour le voir par-dessus le bord, elle monte ; sinon elle reste devant la paroi, comme devant un mur ;
 * tout contre une paroi basse, elle monte quand même plutôt que de se coller à lui. Rend { distance, pente } (pente : de combien elle monte par mètre de recul).
 */
const RELIEF = { distance: 0, pente: 0 };
function surLeRelief(vise, dir, distance) {
  const { monde } = M.lieu;
  let pente = dir.y, devant = distance;
  for (let d = 0.8; d < distance; d += 0.4) {
    const p = (monde.hauteur(vise.x + dir.x * d, vise.z + dir.z * d, etat.y + 1) + 0.25 - vise.y) / d;
    if (p > 0.55 && devant === distance) devant = d - 0.4;
    if (p > pente) pente = p;
  }
  const monter = pente <= 0.55 || (devant < 2 && pente <= 0.8);
  RELIEF.distance = monter ? distance : Math.max(1.2, devant);
  RELIEF.pente = monter ? pente : dir.y;
  return RELIEF;
}

/**
 * La nouvelle hauteur de qui (le voyageur, le compagnon : x, y, z) qui va à vx, vz (sa vitesse, vitesse) : ses pieds suivent le sol, une marche d'un coup
 * en montant, vite en descendant. Dans un escalier (monde.js, marches), en marchant, la ligne qui passe par le milieu des marches, suivie sans retard
 * (prise un peu plus loin devant : là où il sera quand ses pieds l'auront rejointe) ; à l'arrêt, la marche sous ses pieds. Une marche d'un coup,
 * en montant vite, cela faisait de petits sauts, au voyageur comme au compagnon : 2026-11-12, Tsubosaka-dera, « les escaliers sont un peu trop
 * violents […] ça fait des petits sautillements, et le compagnon a du mal à suivre ».
 */
function suivreLeSol(qui, vx, vz, vitesse, dt) {
  const monde = M.lieu.monde, p = monde.pied ? monde.pied(qui.x, qui.z, qui.y) : { h: monde.hauteur(qui.x, qui.z, qui.y) };
  let h = p.h, r = h > qui.y ? 60 : 30;
  qui.escalier = !!p.surface?.marches;
  if (qui.escalier) {
    const a = Math.min(1, dt * 30), t = Math.min(0.1, (dt * (1 - a)) / a), w = Math.min(1, Math.max(0, (vitesse - 0.2) / 0.4));
    if (w > 0) h += (monde.hauteur(qui.x, qui.z, qui.y, { dx: vx * t, dz: vz * t }) - h) * w;
    r = 30;
  }
  return qui.y + (h - qui.y) * Math.min(1, dt * r);
}

function avancer(dt) {
  const L = M.lieu, monde = L.monde;
  // (quelqu'un à un autre étage n'arrête pas : 2026-11-04, à Tottori, la caissière et les clients de la salle arrêtaient, 7,5 m au-dessus d'eux, qui marchait sur le toit)
  const memeEtage = (p) => !(Math.abs(p.etat.y - etat.y) > 2);
  const autres = M.passants.filter((p) => !absent(p) && memeEtage(p)).map((p) => [p.etat.x, p.etat.z, 0.45]);
  // la direction voulue, par rapport à la caméra
  const libre = etat.mode === 'jeu';
  const avant = libre ? (appuye('KeyW', 'ArrowUp') ? 1 : 0) - (appuye('KeyS', 'ArrowDown') ? 1 : 0) + joy.y : 0;
  const cote = libre ? (appuye('KeyD', 'ArrowRight') ? 1 : 0) - (appuye('KeyA', 'ArrowLeft') ? 1 : 0) + joy.x : 0;
  let m = Math.hypot(avant, cote);
  const fx = -Math.sin(cam.lacet), fz = -Math.cos(cam.lacet), rx = Math.cos(cam.lacet), rz = -Math.sin(cam.lacet);
  let dx = fx * avant + rx * cote, dz = fz * avant + rz * cote;
  if (m > 1) { dx /= m; dz /= m; m = 1; }
  // dans la barque (Takachiho) : avant et arrière font ramer, les côtés tournent ; les passants font leur ronde
  if (M.barque?.actif) {
    piloter(dt, Math.max(-1, Math.min(1, avant)), Math.max(-1, Math.min(1, cote)));
    for (const p of M.passants) avancerPassant(p.etat, dt, monde, { x: etat.x, z: etat.z }, M.passants.filter((q) => q !== p).map((q) => [q.etat.x, q.etat.z, 0.6]));
    return;
  }
  // (lieu.conduite : le lieu fait bouger le voyageur, avant et côtés ; 2026-11-02, Tottori : la descente en planche)
  if (L.conduite?.actif) {
    L.conduite.maj(dt, Math.max(-1, Math.min(1, avant)), Math.max(-1, Math.min(1, cote)), etat, cam, renard);
    for (const p of M.passants) avancerPassant(p.etat, dt, monde, { x: etat.x, z: etat.z }, M.passants.filter((q) => q !== p).map((q) => [q.etat.x, q.etat.z, 0.6]));
    return;
  }
  if (siege?.libre && m > 0.3) seLever(); // assis sur un banc : on se lève dès qu'on veut marcher
  const ne = niveauEau(etat.x, etat.z), dansLEau = ne != null && L.terrain(etat.x, etat.z) < ne - 0.05 && etat.y < ne + 0.5;
  // les guides du lieu (lieu.guides : [{ points: [[x, z], …], r }]) : sur un passage étroit (des pierres de gué), qui avance le
  // long de la ligne n'y va presque plus de travers, et il est ramené vers son milieu, comme sur un pont de jeu vidéo. Sans eux,
  // la caméra un peu de biais, on butait sur le bord d'une pierre, ou dans un coin (2026-10-30, les Trente Bouddhas : « quand on
  // a envie de partir de la grotte, des fois, on peut pas partir, ça bloque »)
  if (!grimpe && !marche && m > 0.05) {
    for (const g of L.guides || []) {
      const q = auPlusPresDe(g.points, etat.x, etat.z);
      if (q.bout || q.d > g.r) continue;
      const le = dx * q.tx + dz * q.tz;
      if (Math.abs(le) < 0.3 * m) continue;
      const tx = dx - le * q.tx, tz = dz - le * q.tz, k = q.d > 0.004 ? Math.min(1, q.d / 0.25) * Math.abs(le) * 0.7 : 0;
      dx = le * q.tx + tx * 0.2 + (k ? ((q.x - etat.x) / q.d) * k : 0);
      dz = le * q.tz + tz * 0.2 + (k ? ((q.z - etat.z) / q.d) * k : 0);
      const n = Math.hypot(dx, dz);
      if (n > m) { dx *= m / n; dz *= m / n; }
      break;
    }
  }
  // (le style doux : on court au pouce au-delà de 0,92, on ne s'arrête qu'en deçà de 0,8 : au bord, il ne change plus d'allure à chaque instant)
  const pousse = Math.hypot(joy.x, joy.y);
  coursAuPouce = pousse > (coursAuPouce && doux() ? 0.8 : 0.92);
  const course = appuye('ShiftLeft', 'ShiftRight') || coursAuPouce;
  // (lieu.allure : monter une dune, le sable se dérobe, on va moins vite ; 2026-11-02, Tottori)
  const vmax = (course ? COURSE : MARCHE) * (dansLEau ? 0.62 : 1) * (L.allure && m > 0.05 ? L.allure(etat.x, etat.z, dx / m, dz / m) : 1);
  // (le style doux : il s'élance, plus vite pour marcher que pour courir, il freine court ; le même mouvement à 30 et à 120 images par seconde)
  const k = doux() ? 1 - Math.exp(-dt * (m < 0.05 ? 13 : course ? (etat.vitesse > COURSE * 0.8 ? 10 : 5.5) : 9)) : Math.min(1, dt * 10);
  etat.vx += (dx * vmax - etat.vx) * k;
  etat.vz += (dz * vmax - etat.vz) * k;
  if (grimpe) {
    // sur l'échelle : le voyageur en suit les points, sans marcher
    const g = grimpe, Q = g.points, n = Q.length - 1;
    g.t = Math.min(1, g.t + dt / g.duree);
    const f = g.t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    etat.x = Q[i][0] + (Q[i + 1][0] - Q[i][0]) * u;
    etat.y = Q[i][1] + (Q[i + 1][1] - Q[i][1]) * u;
    etat.z = Q[i][2] + (Q[i + 1][2] - Q[i][2]) * u;
    etat.vx = etat.vz = 0;
    if (g.t >= 1) { grimpe = null; M.joueur.geste(null); g.fin(); }
  }
  if (marche) {
    // (jeu.marcher) le voyageur suit le chemin à son pas, comme s'il marchait (les jambes, le compagnon qui suit)
    const g = marche, n = g.cum.length - 1;
    g.s = Math.min(g.cum[n], g.s + g.v * dt);
    while (g.i < n - 1 && g.s > g.cum[g.i + 1]) g.i++;
    const A = g.points[g.i], B = g.points[g.i + 1], l = g.cum[g.i + 1] - g.cum[g.i] || 1, u = Math.min(1, (g.s - g.cum[g.i]) / l);
    const px = A[0] + (B[0] - A[0]) * u, pz = A[1] + (B[1] - A[1]) * u, k = 1 / Math.max(dt, 1e-4);
    etat.vx = (px - etat.x) * k; etat.vz = (pz - etat.z) * k;
    etat.x = px; etat.z = pz;
    etat.cap = tourner(etat.cap, Math.atan2(B[0] - A[0], B[1] - A[1]), dt * 8);
    if (g.s >= g.cum[n]) { marche = null; etat.vx = etat.vz = 0; g.fin(); }
  }
  // on glisse le long des obstacles : d'abord le mouvement entier, sinon le même tourné de plus en plus (moins vite :
  // la part qui longe l'obstacle), d'un côté puis de l'autre ; enfin chaque axe à part. (Le long d'une main
  // courante en biais, ni l'axe x ni l'axe z ne passaient : on restait coincé, 2026-10-23.)
  // (depuis : d'où part le pas ; un mur mince ne se traverse pas d'un grand pas, monde.js)
  const nx = etat.x + etat.vx * dt, nz = etat.z + etat.vz * dt, depuis = [etat.x, etat.z];
  let bouge = grimpe || marche || monde.libre(nx, nz, etat.y, autres, depuis);
  if (bouge && !grimpe && !marche) { etat.x = nx; etat.z = nz; }
  for (let i = 1; !bouge && i <= 8; i++) {
    const a = Math.ceil(i / 2) * 0.32 * (i % 2 ? 1 : -1), c = Math.cos(a), s = Math.sin(a);
    const vx = (etat.vx * c + etat.vz * s) * c, vz = (etat.vz * c - etat.vx * s) * c;
    if (monde.libre(etat.x + vx * dt, etat.z + vz * dt, etat.y, autres, depuis)) { etat.x += vx * dt; etat.z += vz * dt; etat.vx = vx; etat.vz = vz; bouge = true; }
  }
  if (!bouge) {
    if (monde.libre(nx, etat.z, etat.y, autres, depuis)) { etat.x = nx; etat.vz *= 0.5; } else if (monde.libre(etat.x, nz, etat.y, autres, depuis)) { etat.z = nz; etat.vx *= 0.5; } else { etat.vx = etat.vz = 0; }
  }
  etat.vitesse = Math.hypot(etat.vx, etat.vz);
  // (les pieds suivent le sol : une marche d'un coup en montant, vite en descendant ; la caméra, elle, monte en douceur. Lissés à 18 dans les deux sens, en
  // montant un escalier, ils restaient 10 à 15 cm dans les marches, et autant au-dessus en descendant : 2026-11-11, Tsubosaka-dera)
  if (!grimpe) etat.y = suivreLeSol(etat, etat.vx, etat.vz, etat.vitesse, dt);
  if (m > 0.05) etat.cap = tourner(etat.cap, Math.atan2(dx, dz), dt * 10);
  if (siege) Object.assign(etat, { x: siege.x, z: siege.z, y: siege.y - ASSIS, cap: siege.cap, vx: 0, vz: 0, vitesse: 0 });
  if (debout && siege) debout.t += dt;
  if (m > 0.05 && libre) $('.aide').classList.add('vue');

  // le compagnon suit, un peu en arrière et sur le côté ; il s'assoit quand il est arrivé
  majPiste();
  /** Peut-on aller droit de x0, z0 à x1, z1 (un point tous les 35 cm) ? */
  const cheminLibre = (x0, z0, x1, z1, y) => {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.35);
    for (let k = 1; k <= n; k++) if (!monde.libre(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n, y)) return false;
    return true;
  };
  const banc = siege?.cote;
  if (renard.banc && renard.banc !== banc) {
    // le voyageur s'est levé : le compagnon saute du banc, devant lui
    const b = renard.banc;
    Object.assign(renard, { x: b.x + Math.sin(b.cap) * 0.75, z: b.z + Math.cos(b.cap) * 0.75, banc: null, vitesse: 0 });
    renard.y = monde.hauteur(renard.x, renard.z, b.y);
    M.kon.sauter();
  }
  // s'il y a la place, il saute sur le banc à côté du voyageur assis : arrivé tout près, ou au bout de 2,5 s
  if (banc && !renard.banc && !renard.nage && etat.mode !== 'depart' && (Math.hypot(banc.x - renard.x, banc.z - renard.z) < 1.1 || debout?.t > 2.5 || banc.aussitot)) {
    renard.banc = banc;
    M.kon.sauter();
  }
  // (banc.dossier : un dossier derrière lui, sa queue sur le côté, vers le voyageur)
  M.kon.queueSurLeCote?.(!!renard.banc?.dossier, renard.banc?.dossier);
  if (renard.banc) {
    // assis sur le banc à côté du voyageur
    Object.assign(renard, { x: banc.x, z: banc.z, y: banc.y, vitesse: 0 });
    renard.cap = tourner(renard.cap, banc.cap, dt * 6);
  } else if (etat.mode !== 'depart') {
    // (le joueur assis : le compagnon vient devant lui, un peu de côté ; derrière, c'est le banc ; ou vers sa place sur le banc)
    // (pendant l'essayage, à côté du voyageur, un peu devant, à droite sur l'écran : il ne le cache pas)
    const essai = etat.mode === 'tenue' || etat.mode === 'danse' || etat.mode === 'photo', recul = siege ? -0.9 : essai ? -0.3 : 1.3, cote = essai ? 0.8 : 0.75;
    if (essai && !renard.essai) renard.cote = 1;
    renard.essai = essai;
    // sa place, à côté du joueur, un peu en arrière. Sur un sentier étroit, elle tombe souvent dans les fougères, hors de là où l'on marche : il prend celle de l'autre côté ;
    // si elle ne va pas non plus, juste derrière le joueur, sur la piste (une fois tous les 150 ms : le cadre et tout ce qui arrête, ce n'est pas rien)
    const place = (sg) => [etat.x - Math.sin(etat.cap) * recul + Math.cos(etat.cap) * cote * sg, etat.z - Math.cos(etat.cap) * recul - Math.sin(etat.cap) * cote * sg];
    let [cx, cz] = banc ? [banc.x, banc.z] : place(renard.cote);
    if (!banc) {
      if ((renard.verif -= dt) <= 0) {
        renard.verif = 0.15;
        renard.placeLibre = monde.libre(cx, cz, etat.y);
        if (!renard.placeLibre) {
          const q = place(-renard.cote);
          if (monde.libre(q[0], q[1], etat.y)) { renard.cote = -renard.cote; [cx, cz] = q; renard.placeLibre = true; }
        }
      }
      if (!renard.placeLibre) { const q = dansLaPiste(Math.max(0.6, recul)); if (q) [cx, cz] = q; }
    }
    // (on lui parle : il reste où il est, tourné vers le voyageur ; sa place, derrière un voyageur qui vient de se tourner vers lui, l'envoyait de l'autre
    // côté, souvent à travers ses jambes, et le voyageur parlait dans le vide ; 2026-12-22)
    if (renard.parle || renard.pause) { cx = renard.x; cz = renard.z; renard.surPiste = false; }
    const d = Math.hypot(cx - renard.x, cz - renard.z);
    // (il va droit à sa place ; bloqué, le long de la piste)
    let vx = cx, vz = cz, reste = d;
    if (renard.surPiste) { const q = suiteDePiste(renard.x, renard.z); vx = q[0]; vz = q[1]; reste = Math.max(d, q[2]); }
    const ex = vx - renard.x, ez = vz - renard.z, dv = Math.hypot(ex, ez), vr = reste > (Math.hypot(cx - etat.x, cz - etat.z) < 0.5 ? 0.9 : 0.35) ? Math.min(COURSE * 1.15, reste * 2.8) : 0;
    renard.vitesse += (vr - renard.vitesse) * Math.min(1, dt * 6);
    const avantX = renard.x, avantZ = renard.z;
    if (dv > 0.01 && renard.vitesse > 0.05) {
      // (comme le joueur : le pas entier, sinon tourné de plus en plus d'un côté puis de l'autre, moins vite : il longe ce qui le gêne)
      const ux = ex / dv, uz = ez / dv, pas = renard.vitesse * dt, de = [renard.x, renard.z];
      let cap = Math.atan2(ex, ez);
      if (monde.libre(renard.x + ux * pas, renard.z + uz * pas, renard.y, [], de)) { renard.x += ux * pas; renard.z += uz * pas; }
      else {
        for (let i = 1; i <= 6; i++) {
          const a = Math.ceil(i / 2) * 0.45 * (i % 2 ? 1 : -1), c = Math.cos(a), s = Math.sin(a), wx = ux * c + uz * s, wz = uz * c - ux * s;
          if (monde.libre(renard.x + wx * pas * c, renard.z + wz * pas * c, renard.y, [], de)) { renard.x += wx * pas * c; renard.z += wz * pas * c; cap = Math.atan2(wx, wz); break; }
        }
      }
      renard.cap = tourner(renard.cap, cap, dt * 8);
    } else renard.cap = tourner(renard.cap, (!renard.parle && M.vie?.versQuoi()) ?? Math.atan2(etat.x - renard.x, etat.z - renard.z), dt * (renard.parle ? 7 : 3));
    // jamais dans les jambes du voyageur : à moins de 50 cm, il s'écarte (droit, sinon de côté), s'il y a la place
    const gx = renard.x - etat.x, gz = renard.z - etat.z, g2 = gx * gx + gz * gz;
    if (g2 < 0.25 && !essai && Math.abs(renard.y - etat.y) < 1) {
      const g = Math.sqrt(g2), a0 = g > 0.02 ? Math.atan2(gx, gz) : etat.cap + Math.PI, pas = Math.min(0.5 - g, dt * 2.6);
      for (const a of [0, 0.8, -0.8, 1.5, -1.5]) {
        const x = renard.x + Math.sin(a0 + a) * pas, z = renard.z + Math.cos(a0 + a) * pas;
        if (monde.libre(x, z, renard.y, [], [renard.x, renard.z])) { renard.x = x; renard.z = z; break; }
      }
    }
    // n'avance plus alors qu'il est loin de sa place (tous les 0,4 s) : d'abord le long de la piste ; au bout de 1,6 s, il saute près du joueur. La piste quittée dès que le
    // chemin droit est dégagé
    if ((renard.tBute += dt) >= 0.4) {
      const fait = Math.hypot(renard.x - renard.rx, renard.z - renard.rz);
      renard.rx = renard.x; renard.rz = renard.z; renard.tBute = 0;
      renard.bute = d > 1.2 && fait < 0.3 ? renard.bute + 0.4 : 0;
      if (renard.bute > 0) renard.surPiste = true;
      else if (renard.surPiste && (d < 1.2 || cheminLibre(renard.x, renard.z, cx, cz, renard.y))) renard.surPiste = false;
    }
    // resté coincé (un escalier, un coin), ou en bas d'une échelle : il rejoint
    // (pas dans un escalier, où l'un ou l'autre marche : 3 ou 4 m derrière le voyageur, le compagnon y est 2 m plus bas sans être coincé, et en courant
    // il sautait sans cesse pour le rejoindre, jusqu'à sept fois dans un escalier ; 2026-11-12, Tsubosaka-dera, « le compagnon a du mal à suivre ». Dans
    // un escalier, il retombe sur la marche de sa place, jusqu'à 1,8 m au-dessus du voyageur : en descendant, elle était trop haute pour celui-ci, et il
    // retombait sur le sol caché sous l'escalier, 1,4 m sous les marches, où il marchait ensuite dedans. Ailleurs, comme avant : à la hauteur du voyageur)
    if (d > 8 || (!grimpe && !etat.escalier && !renard.escalier && Math.abs(renard.y - etat.y) > 2.2) || renard.bute >= 1.6) {
      const q = renard.placeLibre ? [cx, cz] : dansLaPiste(1.2) || [etat.x, etat.z];
      if (renard.bute >= 1.6) M.kon.sauter();
      const marche = monde.pied ? monde.pied(q[0], q[1], etat.y + 1.2) : null;
      renard.x = q[0]; renard.z = q[1]; renard.y = marche?.surface?.marches ? marche.h : monde.hauteur(q[0], q[1], etat.y);
      renard.bute = 0; renard.surPiste = false;
    }
    // (plus vite quand ça monte : à la traîne, ses pattes passaient sous les marches, et ce qu'il y a devant lui lui semblait trop haut)
    // (comme le voyageur : à 28 et 14, dans un escalier, il flottait de 14 cm au-dessus des marches en descendant ; 2026-11-11)
    {
      const k = 1 / Math.max(dt, 1e-4), sx = (renard.x - avantX) * k, sz = (renard.z - avantZ) * k, s = Math.hypot(sx, sz);
      renard.y = s > 12 ? monde.hauteur(renard.x, renard.z, renard.y) : suivreLeSol(renard, sx, sz, s, dt);
    }
    // la loutre nage là où l'eau lui monte au-dessus des pattes : elle flotte, la tête hors de l'eau
    renard.nage = false;
    if (espece === 'chapu' && L.eau) {
      const niveau = L.eau.niveau || 0, fond = L.terrain(renard.x, renard.z);
      if (niveau - fond > 0.2 && renard.y < niveau) { renard.nage = true; renard.y = niveau - 0.13; }
    }
    // (Fuwa vole : au-dessus de l'eau, il reste au-dessus de la surface)
    if (espece === 'fuwa' && L.eau) renard.y = Math.max(renard.y, (L.eau.niveau || 0) - 0.1);
  }

  // les passants font leur ronde
  // (chacun évite tous les autres, là où ils sont déjà rendus : une seule liste de places, tenue à jour, plutôt qu'une neuve pour chacun à chaque image ; 2026-12-28)
  const joueur = { x: etat.x, z: etat.z }, places = M.placesPassants ||= [], autresP = M.autresPassants ||= [];
  M.passants.forEach((q, i) => { const c = places[i] ||= [0, 0, 0.6]; c[0] = q.etat.x; c[1] = q.etat.z; });
  M.passants.forEach((p, i) => {
    autresP.length = 0;
    for (let k = 0; k < M.passants.length; k++) if (k !== i) autresP.push(places[k]);
    if (memeEtage(p)) autresP.push([etat.x, etat.z, 0.6]);
    avancerPassant(p.etat, dt, monde, joueur, autresP);
    places[i][0] = p.etat.x; places[i][1] = p.etat.z;
  });
  herbesHautes(dt);
}

/**
 * Ramer (Takachiho, 2026-10-25) : la barque avance dans la direction de sa proue quand on pousse en avant (on recule plus
 * lentement), tourne quand on pousse sur les côtés ; un peu d'élan, un courant léger vers l'aval ; elle bute sur les
 * parois de la gorge, les rochers et les autres barques (lieu.barque.zone, obstacles : deux cercles, la proue et la poupe).
 * Le voyageur rame, assis, tourné vers l'arrière comme les rameurs (ses bras suivent les rames) ; le compagnon est assis à
 * la proue (la loutre nage à côté ; le petit dragon vole au-dessus). Sous la cascade, on est trempé (et, la première fois,
 * le tampon : lieu.barque.surCascade). La caméra se replace derrière la barque, sauf si on vient de la tourner.
 */
function piloter(dt, pousse, vire) {
  const B = M.lieu.barque, b = M.barque;
  b.v += (pousse * (pousse > 0 ? 2.3 : 1.1) - b.v) * Math.min(1, dt * 0.9);
  b.w += (-vire * 0.85 - b.w) * Math.min(1, dt * 2.6);
  // (tourner : la proue ou la poupe buterait — contre le ponton, au départ —, on essaie en écartant un peu la barque ;
  // sinon elle ne tourne pas. Avant le 2026-10-25, elle tournait quand même, sans bouger : coincée dans le ponton, elle
  // ne pouvait plus repartir)
  const cap = b.cap + b.w * dt;
  if (barqueLibre(b.x, b.z, cap)) b.cap = cap;
  else {
    let ok = false;
    for (const d of [0.02, 0.05]) {
      for (let k = 0; k < 8 && !ok; k++) {
        const ox = Math.sin(k * Math.PI / 4) * d, oz = Math.cos(k * Math.PI / 4) * d;
        if (barqueLibre(b.x + ox, b.z + oz, cap)) { b.x += ox; b.z += oz; b.cap = cap; ok = true; }
      }
      if (ok) break;
    }
    if (!ok) b.w = 0;
  }
  const [cx, cz] = B.courant || [0, 0];
  const nx = b.x + Math.sin(b.cap) * b.v * dt + cx * dt, nz = b.z + Math.cos(b.cap) * b.v * dt + cz * dt;
  if (barqueLibre(nx, nz, b.cap)) { b.x = nx; b.z = nz; }
  // (déjà coincée — une barque de promeneurs, un vieux bug — : tout ce qui la dégage un peu est permis)
  else if (geneBarque(nx, nz, b.cap) < geneBarque(b.x, b.z, b.cap) - 1e-4) { b.x = nx; b.z = nz; }
  else { b.v *= -0.35; b.w *= 0.5; }
  // les coups de rame : à chaque attaque, le bruit et deux ronds dans l'eau, là où plongent les pelles
  const rame = Math.abs(pousse) > 0.1 || Math.abs(vire) > 0.1, avant = b.phase;
  b.rame += ((rame ? 1 : 0) - b.rame) * Math.min(1, dt * 3);
  // (la poussée, pelles dans l'eau, cos(phase) > 0, plus vive que le retour)
  b.phase += dt * (rame ? 2.4 + Math.abs(b.v) * 0.6 : 0.6 * b.rame) * (1 + 0.35 * Math.cos(b.phase));
  // (l'attaque : la phase passe par −π/2, les pelles entrent dans l'eau du côté de la proue)
  const k = (p) => Math.floor((p + Math.PI / 2) / (2 * Math.PI));
  if (rame && k(avant) !== k(b.phase)) {
    M.bruitage.jouerSon('rame', { force: 0.9 });
    for (const s of [-1, 1]) {
      const px = b.x + Math.cos(b.cap) * s * 1.55 + Math.sin(b.cap) * 0.4, pz = b.z - Math.sin(b.cap) * s * 1.55 + Math.cos(b.cap) * 0.4;
      M.effets.rond(px, B.niveau, pz, 0.9, 1.6);
      M.effets.eclabousser(px, B.niveau, pz, 5, { sol: B.niveau, force: 0.45 });
    }
  }
  // derrière la barque, quand elle avance : son sillage
  b.sillage = (b.sillage || 0) - dt * Math.abs(b.v);
  if (b.sillage < 0) { b.sillage = 0.9; M.effets.rond(b.x - Math.sin(b.cap) * 1.6, B.niveau, b.z - Math.cos(b.cap) * 1.6, 1.1, 2.2); }
  // sous la cascade : on est trempé ; la barque tangue ; la première fois, la scène du lieu (le tampon)
  const ar = B.arrose, dArr = ar ? Math.hypot(b.x - ar.x, b.z - ar.z) : Infinity;
  b.arrose = ar && dArr < ar.r ? 1 : Math.max(0, b.arrose - dt * 0.8);
  if (ar && dArr < ar.r) {
    Object.assign(mouille.joueur, { v: 1, ligne: 1.45, hors: 0 });
    Object.assign(mouille.kon, { v: 1, ligne: 0.6, hors: 0, ebroue: false });
    if (Math.random() < dt * 14) M.effets.eclabousser(b.x + (Math.random() - 0.5) * 2, B.niveau + 1.6, b.z + (Math.random() - 0.5) * 2, 3, { sol: B.niveau, force: 0.4 });
    if (!b.cascade) { b.cascade = true; if (B.surCascade) scenes.push((jeu) => B.surCascade(jeu)); }
  } else if (ar && dArr > ar.r + 6) b.cascade = false;
  // la barque sur l'eau : elle se balance, penche dans les virages (et sous la cascade)
  const t = performance.now() / 1000, houle = 0.025 * Math.sin(t * 1.7) + 0.06 * b.arrose * Math.sin(t * 6.1);
  b.objet.position.set(b.x, B.niveau - 0.03 + houle, b.z);
  // (dans le repère de la barque : le tangage, la proue qui se soulève un peu à chaque poussée ; le roulis)
  b.objet.rotation.set(0.012 * Math.sin(t * 1.3) + 0.05 * b.arrose * Math.sin(t * 5.3) - 0.03 * Math.max(0, Math.cos(b.phase)) * b.rame, b.cap, -b.w * 0.07 + 0.015 * Math.sin(t * 1.1), 'YXZ');
  // les rames : elles balaient d'avant en arrière, la pelle dans l'eau pendant le coup, levée au retour
  b.rames.forEach((r, i) => {
    const s = i ? 1 : -1, o = Math.sin(b.phase);
    // (sur leurs tolets : amarrée, elles étaient rangées dans la barque)
    r.position.set(s * B.tolet[0], B.tolet[1], B.tolet[2]);
    // (la pelle dans l'eau pendant la poussée — de la proue vers la poupe —, levée pendant le retour)
    r.rotation.set(0, s * (B.balayage ? B.balayage[0] + B.balayage[1] * o * Math.max(0.15, b.rame) : 0.15 + 0.5 * o * Math.max(0.15, b.rame)), s * (0.12 + (0.2 * Math.max(0, -Math.cos(b.phase)) - 0.05 * Math.max(0, Math.cos(b.phase))) * b.rame));
  });
  // le voyageur sur le banc du milieu, tourné vers la poupe ; le compagnon à la proue
  const c = Math.cos(b.cap), sn = Math.sin(b.cap), ici = (lx, lz) => [b.x + lx * c + lz * sn, b.z - lx * sn + lz * c];
  const [jx, jz] = ici(0, B.siege);
  Object.assign(etat, { x: jx, z: jz, y: B.niveau - 0.03 + houle + B.assise - ASSIS, cap: b.cap + Math.PI, vx: 0, vz: 0, vitesse: 0 });
  // (le style doux : ses mains sur les poignées, même quand il ne rame plus ; ASSIS : la racine, sous l'assise)
  if (doux() && B.poignee) M.joueur.ramer(Math.asin(Math.sin(b.phase) * Math.max(0.15, b.rame)), poigneesRames(b.rames, { y: B.assise - ASSIS, z: B.siege, poignee: B.poignee, sortie: (b.mains ??= [new THREE.Vector3(), new THREE.Vector3()]) }));
  else M.joueur.ramer(b.rame > 0.05 ? b.phase : null);
  renard.banc = null;
  if (espece === 'chapu') {
    const [rx, rz] = ici(1.4, 0.2);
    Object.assign(renard, { x: rx, z: rz, y: B.niveau - 0.13, cap: b.cap, vitesse: Math.abs(b.v), nage: true });
  } else {
    const [rx, rz] = ici(0, B.proue);
    Object.assign(renard, { x: rx, z: rz, y: B.niveau - 0.03 + houle + B.assise + (espece === 'fuwa' ? 0.7 : 0), cap: b.cap, vitesse: 0, nage: false });
  }
  // la caméra revient derrière la barque (on regarde où l'on va), sauf si on vient de la tourner
  if (!glisse && performance.now() - glisseFin > 1800) cam.lacet = tourner(cam.lacet, b.cap + Math.PI, dt * 1.3);
}
/** La barque peut-elle être en x, z, tournée vers cap ? (sa proue et sa poupe dans l'eau libre, loin des obstacles) */
function barqueLibre(x, z, cap) {
  const B = M.lieu.barque, autres = B.obstacles?.() || [];
  for (const k of [-1, 1]) {
    const px = x + Math.sin(cap) * 0.95 * k, pz = z + Math.cos(cap) * 0.95 * k;
    if (!B.zone(px, pz, 0.62)) return false;
    for (const [ox, oz, r] of autres) if ((px - ox) ** 2 + (pz - oz) ** 2 < (r + 0.62) ** 2) return false;
  }
  return true;
}
/** De combien la barque en x, z, tournée vers cap, est-elle dans la paroi ou dans un obstacle (0 : libre) ? */
function geneBarque(x, z, cap) {
  const B = M.lieu.barque, autres = B.obstacles?.() || [];
  let g = 0;
  for (const k of [-1, 1]) {
    const px = x + Math.sin(cap) * 0.95 * k, pz = z + Math.cos(cap) * 0.95 * k;
    if (!B.zone(px, pz, 0.62)) {
      // (la plus grande marge que la zone accepte encore, par dichotomie)
      let lo = -1.5, hi = 0.62;
      if (!B.zone(px, pz, lo)) g += 2.2;
      else { for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (B.zone(px, pz, m)) lo = m; else hi = m; } g += 0.62 - lo; }
    }
    for (const [ox, oz, r] of autres) g += Math.max(0, r + 0.62 - Math.hypot(px - ox, pz - oz));
  }
  return g;
}
let glisseFin = 0;

// ---- les hautes herbes : à force d'y marcher, un daim sauvage en jaillit (une fois par visite)
const herbes = { metres: 0, seuil: 6 + Math.random() * 8, fait: false };
function herbesHautes(dt) {
  const h = M.lieu.herbes;
  if (!h || herbes.fait || etat.mode !== 'jeu') return;
  if (etat.x < h[0] || etat.x > h[1] || etat.z < h[2] || etat.z > h[3]) return;
  herbes.metres += etat.vitesse * dt;
  if (herbes.metres < herbes.seuil) return;
  herbes.fait = true;
  daimSauvage();
}
async function daimSauvage() {
  etat.mode = 'dialogue';
  touches.clear();
  etat.vx = etat.vz = 0;
  const d = creerDaim({ ...M.ctx, doux: M.style.doux, maillageUni: M.unir }, Math.random() < 0.5, 0.3);
  const x = etat.x + Math.sin(etat.cap) * 2.4, z = etat.z + Math.cos(etat.cap) * 2.4;
  d.objet.position.set(x, M.lieu.monde.hauteur(x, z), z);
  d.objet.rotation.y = etat.cap + Math.PI;
  M.groupe.add(d.objet);
  M.sauvage = { d, x, z, t: 0, fuite: false };
  son.sauvage();
  await dialogue.dire([t('herbes')]);
  M.sauvage.fuite = true;
  await attendre(900);
  await dialogue.dire([t('herbesFuit')]);
  M.groupe.remove(d.objet);
  M.sauvage = null;
  etat.mode = 'jeu';
}

// ---------------------------------------------------------------- Sous les pieds : les pas, l'eau, les sons
// le son d'un pas selon la matière du sol (textures.js) ; sur un plancher ou des marches, celui de la surface (du bois, sauf mention)
const SON_DU_SOL = {
  [MATIERES.sable]: 'sable', [MATIERES.herbe]: 'herbe', [MATIERES.estran]: 'estran', [MATIERES.dalles]: 'pierre',
  [MATIERES.terre]: 'terre', [MATIERES.roche]: 'roche', [MATIERES.route]: 'route', [MATIERES.sousBois]: 'sousBois',
  [MATIERES.bois]: 'bois', [MATIERES.pierre]: 'pierre', [MATIERES.neige]: 'neige',
};
// mouillé : v (0 à 1 : sèche en quelques secondes après la sortie de l'eau), ligne (jusqu'où, en m au-dessus
// des pieds), hors (secondes hors de l'eau) ; goutte et rond : les comptes à rebours des gouttes et des ronds
const mouille = { joueur: { v: 0, ligne: 0, hors: 99, goutte: 0, rond: 0 }, kon: { v: 0, ligne: 0, hors: 99, goutte: 0, rond: 0, ebroue: true } };
const oreille = { dt: 0, mer: { vagues: 0, pan: 0 }, merDt: 9 };

/** La matière du sol en x, z (la carte du sol autour du jeu, sinon le lieu). */
function matiereDuSol(x, z, h) {
  const c = M.carte, i = Math.round((x - c.x0) / c.pas), j = Math.round((z - c.z0) / c.pas);
  if (i >= 0 && j >= 0 && i < c.nx && j < c.nz) return c.lire(i, j)[1];
  return M.lieu.aspectSol(x, z, h)[1];
}
/** La surface de l'eau en x, z : une flaque du lieu (une rizière : lieu.flaques(x, z)), ou sa grande eau ; sinon null. */
function niveauEau(x, z) {
  const L = M.lieu, f = L.flaques?.(x, z);
  if (f != null) return f;
  const e = L.eau;
  return e && x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1 ? e.niveau || 0 : null;
}
/**
 * Sous les pieds en x, z, à la hauteur y : le sol (bruitage-calcul.js, SOLS), la profondeur d'eau, la hauteur du sol naturel. (Celui où l'on marche,
 * monde.terrain : sous une colline qu'on dessine entière, la grotte de pierre de Tsubosaka-dera a le sien, et ses dalles sonnaient comme la terre de la
 * forêt, au-dessus ; ailleurs, c'est le même que lieu.terrain. 2026-11-12)
 */
function sousLesPieds(x, z, y) {
  const L = M.lieu, h = L.monde.terrain(x, z);
  if (y > h + 0.12) {
    const s = L.monde.solSous(x, z, y, h);
    if (s) return { sol: s, eau: 0, h };
  }
  const ne = niveauEau(x, z), eau = ne == null ? 0 : Math.max(0, ne - h);
  const sol = eau > 0.03 ? 'eau' : SON_DU_SOL[matiereDuSol(x, z, h)] || 'terre';
  // (l'hiver du calendrier magique : la neige crisse sous les pas ; pas sous un toit, la salle du bas du donjon, dont le
  // plancher est au niveau du sol : les toits de la caméra, monde.abri)
  return { sol: M.mats.saisons.value.z > 0.5 && NEIGEUX.has(sol) && L.monde.abri(x, z, h) === Infinity ? 'neige' : sol, eau, h };
}
const NEIGEUX = new Set(['herbe', 'terre', 'sousBois', 'sable', 'roche']);
/** De quel côté de l'écran est x, z (−1 à gauche, 1 à droite), pour le son. */
function panDe(x, z) {
  const dx = x - camera.position.x, dz = z - camera.position.z;
  return (0.8 * (dx * Math.cos(cam.lacet) - dz * Math.sin(cam.lacet))) / (Math.hypot(dx, dz) || 1);
}
/** La normale du sol naturel en x, z. */
function normaleDuSol(x, z) {
  const T = M.lieu.terrain, e = 0.25;
  const nx = -(T(x + e, z) - T(x - e, z)) / (2 * e), nz = -(T(x, z + e) - T(x, z - e)) / (2 * e), l = Math.hypot(nx, 1, nz);
  return [nx / l, 1 / l, nz / l];
}
const dansLaCarte = (x, z) => { const f = M.lieu.etendue.fin; return x > f.x0 + 1 && x < f.x1 - 1 && z > f.z0 + 1 && z < f.z1 - 1; };
/**
 * La hauteur du sol tel qu'il est dessiné (le maillage fin : des triangles au mètre, 3 cm au-dessus du terrain ; dans
 * un creux ou sur une bosse, il passe au-dessus ou au-dessous de la courbe du terrain : une empreinte posée sur le
 * terrain s'y enfonçait).
 */
function solDessine(x, z) {
  const f = M.lieu.etendue.fin, T = M.lieu.terrain;
  let p = f.pas, x0 = f.x0 + Math.floor((x - f.x0) / p) * p, z0 = f.z0 + Math.floor((z - f.z0) / p) * p;
  // (une case plus fine, lieu.solDetaille : ses quatre sur quatre petites cases)
  if (M.lieu.solDetaille?.(x0, z0, x0 + p, z0 + p)) { p /= 4; x0 += Math.floor((x - x0) / p) * p; z0 += Math.floor((z - z0) / p) * p; }
  const u = (x - x0) / p, v = (z - z0) / p;
  const ha = T(x0, z0), hb = T(x0 + p, z0), hd = T(x0, z0 + p), hf = T(x0 + p, z0 + p);
  // (les deux triangles de la case : a, d, b puis b, d, f ; leur diagonale va de b à d)
  return (u + v <= 1 ? ha + (hb - ha) * u + (hd - ha) * v : hf + (hd - hf) * (1 - u) + (hb - hf) * (1 - v)) + 0.03;
}

/** Un pied (ou une paire de pattes du compagnon) qui se pose : son bruit, ses éclaboussures ou son empreinte. */
function unPas(qui, cote) {
  const kon = qui === 'kon', p = kon ? renard : etat, o = mouille[qui], E = M.effets;
  const { sol, eau, h } = sousLesPieds(p.x, p.z, p.y);
  const course = !kon && etat.vitesse > MARCHE * 1.2;
  // le pied : sur le côté (x > 0 du personnage : sa gauche), un peu devant
  const lx = Math.cos(p.cap), lz = -Math.sin(p.cap), fx = Math.sin(p.cap), fz = Math.cos(p.cap);
  const ecart = kon ? 0.06 : 0.085, dv = kon ? 0.12 : M.joueur.pasDevant || 0.12, x = p.x + (lx * cote * ecart) + fx * dv, z = p.z + (lz * cote * ecart) + fz * dv;
  const loin = kon ? Math.hypot(renard.x - camera.position.x, renard.z - camera.position.z) : 0;
  // (une flaque de l'averse : un petit rond et un « plic » en marchant, une gerbe brève en courant)
  const flaque = M.vie && sol !== 'eau' && sol !== 'bois' && sol !== 'neige' && p.y < h + 0.12 ? M.vie.fond(x, z) : 0;
  // (le compagnon trotte vite : on n'entend qu'une paire de pattes sur deux, sinon il couvrirait nos pas)
  if (!kon || cote > 0) {
    M.bruitage.pas(flaque ? 'eau' : sol, {
      kon, course, pan: kon ? panDe(p.x, p.z) : -0.12 * cote,
      force: (flaque ? (course ? 0.6 : 0.38) : sol === 'eau' ? 0.6 + 0.6 * Math.min(1, eau / 0.3) : 1) / (1 + Math.max(0, loin - 5) * 0.12),
    });
  }
  const sorte = kon ? 2 : cote > 0 ? 0 : 1;
  // (les grelots de l'ombrelle de Shan-shan : un pas sur deux)
  if (!kon && M.joueur.aOmbrelle && cote > 0) M.bruitage.oiseau('grelots', { force: course ? 0.34 : 0.22, pan: -0.1 });
  // la traînée achetée au marchand : des pétales, des étoiles ou des feuilles à chaque pas
  if (!kon && M.trace) E.trace(M.trace, x, p.y, z, course);
  if (sol === 'eau') {
    // des gouttes jetées autour du pied, et un rond
    const niveau = niveauEau(x, z) ?? 0, k = Math.min(1, eau / 0.3);
    E.eclabousser(x, niveau, z, Math.round((kon ? 4 : 8) + k * (kon ? 5 : 10) * (course ? 1.5 : 1)), { sol: niveau, force: (kon ? 0.55 : 0.8) * (course ? 1.3 : 1) });
    if (!kon || cote > 0) E.rond(x, niveau, z, kon ? 0.45 : course ? 1 : 0.7, 1.3);
  } else if (flaque) {
    const y = solDessine(x, z) + 0.012;
    if (!kon || cote > 0) E.rond(x, y, z, kon ? 0.24 : course ? 0.55 : 0.38, 0.9);
    if (course) E.eclabousser(x, y, z, 7, { sol: y, force: 0.6, rayon: 0.1 });
  } else if (sol === 'bois') {
    if (o.v > 0.12) E.empreinte(x, p.y + 0.02, z, p.cap, [0, 1, 0], sorte, { teinte: 0.45, force: o.v, duree: 7 });
  } else if (dansLaCarte(x, z)) {
    // dans le sable et dans la neige, on laisse ses pas (dans la neige, ils restent sept minutes) ; ailleurs,
    // seulement des traces mouillées en sortant de l'eau
    const n = normaleDuSol(x, z), y = solDessine(x, z);
    if (sol === 'neige') E.empreinte(x, y, z, p.cap, n, sorte, { teinte: -1, force: 1, duree: M.vie ? 420 / (1 + 6 * M.vie.E.neige) : 420 });
    else if (sol === 'sable') E.empreinte(x, y, z, p.cap, n, sorte, { teinte: 0.58, force: 0.9, duree: (M.lieu.dureePas ?? 30) / (M.vie ? Math.max(1, M.vie.E.vent) : 1) });
    else if (sol === 'estran') E.empreinte(x, y, z, p.cap, n, sorte, { teinte: 0.5, force: 1, duree: 26 });
    else if (o.v > 0.12) E.empreinte(x, y, z, p.cap, n, sorte, { teinte: 0.45, force: o.v * (sol === 'herbe' || sol === 'sousBois' ? 0.5 : 1), duree: 7 });
  }
}

/** Un passant pose un pied (cote : 1 gauche, −1 droit) : dans la neige, son empreinte reste. */
function pasDansLaNeige(q, cote) {
  const lx = Math.cos(q.cap), lz = -Math.sin(q.cap), fx = Math.sin(q.cap), fz = Math.cos(q.cap);
  const x = q.x + lx * cote * 0.085 + fx * 0.12, z = q.z + lz * cote * 0.085 + fz * 0.12;
  if (!dansLaCarte(x, z) || sousLesPieds(x, z, q.y).sol !== 'neige') return;
  M.effets.empreinte(x, solDessine(x, z), z, q.cap, normaleDuSol(x, z), cote > 0 ? 0 : 1, { teinte: -1, force: 1, duree: M.vie ? 420 / (1 + 6 * M.vie.E.neige) : 420 });
}

/**
 * Mouillé : dans l'eau, tout ce qui est sous la ligne (la profondeur, plus les éclaboussures ; plus haut en
 * courant) ; dehors, ça sèche en quelques secondes (2 s, puis 8 s pour sécher), et ça dégoutte.
 */
function mouiller(o, eau, dt, haut, course) {
  if (eau > 0.03) {
    o.v = 1;
    o.hors = 0;
    o.ligne = Math.min(haut, Math.max(o.ligne, eau + 0.1 + (course ? 0.25 : 0)));
  } else {
    o.hors += dt;
    if (o.hors > 2) o.v = Math.max(0, o.v - dt / 8);
    if (o.v === 0) o.ligne = 0;
  }
}

/** Chaque image, en jeu : les pas, l'eau (mouillé, gouttes, ronds), le compagnon qui s'ébroue, et ce qu'on entend. */
function vivre(dt, temps, pasJoueur, pasKon) {
  if (dt <= 0) return;
  const L = M.lieu, E = M.effets, niveau = L.eau?.niveau || 0;
  if (pasJoueur) unPas('joueur', pasJoueur);
  if (pasKon) unPas('kon', pasKon);
  for (const [qui, p, haut, rayon] of [['joueur', etat, 1.45, 0.17], ['kon', renard, 0.55, 0.1]]) {
    // (la loutre qui nage flotte : sous elle, l'eau, jusqu'au fond)
    const o = mouille[qui], s = sousLesPieds(p.x, p.z, qui === 'kon' && renard.nage ? L.terrain(p.x, p.z) : p.y);
    mouiller(o, s.eau, dt, haut, qui === 'joueur' && etat.vitesse > MARCHE * 1.2);
    // (2026-10-29, les Trente Bouddhas) sous une cascade (lieu.douches [{ x, z, r }]) : trempé de la tête aux pieds, et
    // l'eau qui rebondit sur la tête et les épaules
    for (const d of L.douches || []) {
      if (Math.hypot(p.x - d.x, p.z - d.z) > d.r) continue;
      Object.assign(o, { v: 1, hors: 0, ligne: haut });
      o.douche = (o.douche || 0) - dt;
      if (o.douche <= 0) { o.douche = 0.05; E.eclabousser(p.x + (Math.random() - 0.5) * rayon * 2, p.y + haut, p.z + (Math.random() - 0.5) * rayon * 2, 2, { sol: s.h, force: 0.5 }); }
    }
    if (s.eau > 0.03) {
      // dans l'eau : des ronds autour des jambes (souvent en marchant, de temps en temps à l'arrêt)
      o.rond -= dt;
      if (o.rond <= 0) {
        const bouge = p.vitesse > 0.5;
        o.rond = bouge ? 0.32 : 1.5;
        E.rond(p.x, niveauEau(p.x, p.z) ?? niveau, p.z, (bouge ? 0.85 : 0.6) * (qui === 'kon' ? 0.6 : 1), 1.7);
      }
    } else if (o.v > 0.2 && o.ligne > 0.08) {
      // l'eau dégoutte des habits (du pelage), d'autant moins qu'ils sèchent
      o.goutte -= dt * (qui === 'kon' ? 8 : 16) * o.v;
      while (o.goutte < 0) {
        o.goutte += 1;
        const a = Math.random() * Math.PI * 2;
        E.tomber(p.x + Math.cos(a) * rayon, p.y + 0.08 + Math.random() * (o.ligne - 0.08), p.z + Math.sin(a) * rayon, s.h + 0.03);
      }
    }
    // le compagnon sorti de l'eau s'ébroue (une fois), et le voilà presque sec
    if (qui === 'kon') {
      if (s.eau > 0.03) o.ebroue = false;
      else if (!o.ebroue && o.v > 0.6 && o.hors > 0.45 && (renard.vitesse < 1.5 || o.hors > 3)) {
        o.ebroue = true;
        M.kon.secouer();
        M.bruitage.ebrouer({ pan: panDe(renard.x, renard.z) });
        E.ebrouer(renard.x, renard.y, renard.z, s.h + 0.03);
        o.v = 0.3;
      }
    }
  }
  const mj = M.mouilleJoueur, mk = M.mouilleKon;
  mj.mouille.value = mouille.joueur.v; mj.ligne.value = mouille.joueur.ligne; mj.pied.value = etat.y;
  mk.mouille.value = mouille.kon.v; mk.ligne.value = mouille.kon.ligne; mk.pied.value = renard.y;

  // ce qu'on entend, dix fois par seconde : le vent ici (la rafale des arbres), les feuilles autour, la mer
  // (tous les tiers de seconde : où est l'eau la plus proche ?), les fumerolles, la nuit, quel oiseau
  oreille.dt += dt;
  if (oreille.dt < 0.1) return;
  const d = oreille.dt;
  oreille.dt = 0;
  const x = etat.x, z = etat.z, V = M.mats.vent;
  const vent = rafale(temps - (x * V.ventDir.value.x + z * V.ventDir.value.y) / VITESSE_RAFALE, V.ventPlus.value) * V.ventForce.value;
  const feuilles = M.feuillage(x, z);
  oreille.merDt += d;
  if (L.eau && oreille.merDt > 0.3) {
    oreille.merDt = 0;
    oreille.mer = { vagues: 0, pan: 0 };
    if (L.terrain(x, z) < niveau - 0.02) oreille.mer = { vagues: 1, pan: 0 };
    else {
      for (const r of [2, 4, 7, 11, 16, 23, 32, 44]) {
        let sx = 0, sz = 0, k = 0;
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
          if (L.terrain(px, pz) < niveau - 0.02) { sx += Math.sin(a); sz += Math.cos(a); k++; }
        }
        if (k) { oreille.mer = { vagues: 1 - Math.min(1, Math.max(0, (r - 2) / 46)) ** 0.8, pan: panDe(x + sx / k, z + sz / k) * 0.7 }; break; }
      }
    }
  }
  let vapeur = 0, panVapeur = 0, fort = 0;
  for (const v of L.vapeurs || []) {
    const k = ((v.n || 6) / 10) / (1 + ((v.x - x) ** 2 + (v.z - z) ** 2) / 25);
    vapeur += k;
    if (k > fort) { fort = k; panVapeur = panDe(v.x, v.z); }
  }
  const oiseaux = L.oiseaux || [];
  const oiseau = oiseaux.includes('uguisu') && feuilles > 0.3 && Math.random() < 0.7 ? 'uguisu' : oiseaux.includes('milan') ? 'milan' : null;
  // les musiciens d'une scène (le nō d'Itsukushima, la kokiriko de Gokayama) : on les entend en s'approchant, et la
  // musique de la balade baisse
  // (nuit : seulement la nuit, comme le kagura de Takachiho)
  const sc = L.musiciens, no = sc ? (1 - lisse(sc.pres, sc.loin, Math.hypot(sc.x - x, sc.z - z))) * (sc.nuit ? M.nuit.v : 1) : 0;
  // (Gokayama) le ruisseau le plus proche (L.ruisseaux : des lignes brisées) ; la nuit, les grenouilles des rizières
  // (L.mares : leurs milieux)
  let ruisseau = 0, panRuisseau = 0, grenouilles = 0;
  for (const ligne of L.ruisseaux || []) {
    for (let k = 0; k < ligne.length - 1; k++) {
      const [x0, z0] = ligne[k], [x1, z1] = ligne[k + 1], dx = x1 - x0, dz = z1 - z0;
      const f = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
      const px = x0 + f * dx, pz = z0 + f * dz, v = 1 - lisse(1.5, 16, Math.hypot(x - px, z - pz));
      if (v > ruisseau) { ruisseau = v; panRuisseau = panDe(px, pz); }
    }
  }
  if (M.nuit.v > 0.02) for (const [mx, mz] of L.mares || []) grenouilles = Math.max(grenouilles, (1 - lisse(8, 55, Math.hypot(mx - x, mz - z))) * M.nuit.v);
  // (Takachiho) la cascade la plus proche : son grondement, plus fort près de la chute d'eau (sur sa hauteur)
  let cascade = 0, panCascade = 0;
  for (const c of L.cascades || []) {
    const yy = Math.min(c.y0, Math.max(c.y1, etat.y)), v = 1 - lisse(3, 42, Math.hypot(c.x - x, c.z - z, yy - etat.y));
    if (v > cascade) { cascade = v; panCascade = panDe(c.x, c.z); }
  }
  // (Kinkaku-ji) les cigales : le jour, l'été (le calendrier magique), plus fort sous les arbres
  const semi = M.saison === 'ete' ? (1 - M.nuit.v) * (0.35 + 0.65 * feuilles) : 0;
  M.bruitage.ambiance({
    vent, feuilles, vagues: oreille.mer.vagues, panVagues: oreille.mer.pan, vapeur: Math.min(1, vapeur), panVapeur, nuit: M.nuit.v, oiseau, no,
    panNo: sc ? panDe(sc.x, sc.z) : 0, scene: sc?.son || 'no', eauSon: L.eau?.son || 'vagues', ruisseau, panRuisseau, grenouilles,
    grenouilleSon: L.sonGrenouilles || 'grenouilles', cascade, panCascade, semi, ...(M.vie ? M.vie.sons(x, z, etat.y, dialogue.ouvert(), feuilles) : null),
    ...(paliers?.econome ? { calme: 1.8 } : null),
  }, d);
  M.musique.maj(M.nuit.v, 1 - 0.8 * no);
}

/**
 * Les arbres où la caméra est entrée (lieu.monde.cimes, arbres.js) s'effacent en un quart de seconde, et reviennent de même (styles.js, effacerCime). Un peu avant d'y entrer : une branche
 * basse passe déjà devant l'œil.
 */
const cimesEffacees = [];
let cimesDe = null;
function effacerCimes(dt) {
  if (cimesDe !== M) { cimesDe = M; cimesEffacees.length = 0; }
  const { a, g } = M.mats.cimes, q = camera.position, vite = dt > 0 ? 1 - Math.exp(-dt * 14) : 1;
  if (!M.cadre?.entier) for (const c of M.lieu.monde.cimes || []) {
    const h = ((q.x - c.x) ** 2 + (q.z - c.z) ** 2) / (c.r * c.r), v = (q.y - c.y) / (c.dy + 0.25);
    c.veut = h * h + v ** 4 < 1.1;
    if (c.veut && !cimesEffacees.includes(c)) { c.efface = 0; cimesEffacees.push(c); }
  }
  for (let i = cimesEffacees.length - 1; i >= 0; i--) {
    const c = cimesEffacees[i];
    if (M.cadre?.entier) c.veut = false;
    c.efface += ((c.veut ? 1 : 0) - c.efface) * vite;
    if (!c.veut && c.efface < 0.03) cimesEffacees.splice(i, 1);
  }
  cimesEffacees.sort((u, w) => w.efface - u.efface);
  for (let i = 0; i < 3; i++) {
    const c = cimesEffacees[i];
    a.value[i].set(c?.x ?? 0, c?.z ?? 0, c?.r ?? 0, c ? Math.max(0.001, c.efface * 1.05) : 0);
    g.value[i] = c?.graine ?? -9;
  }
}
function dessiner(dt, temps) {
  const { joueur, autre, kon, lieu } = M;
  joueur.objet.position.set(etat.x, etat.y, etat.z);
  if (lieu && doux()) {
    // (le style doux : il se tourne au lieu de changer de côté d'un coup ; il s'assoit et se lève en un tiers de seconde. Ce sont des vues : le jeu, lui, le sait déjà à sa place)
    surveillerGeste();
    const loin = Math.hypot(etat.x - vuDe.x, etat.z - vuDe.z) > 1.8 + etat.vitesse * dt * 2;
    vuDe.cap = loin || vuDe.cap === null ? etat.cap : tourner(vuDe.cap, etat.cap, 1 - Math.exp(-(siege ? 9 : 16) * dt));
    vuDe.x = etat.x; vuDe.z = etat.z;
    if (versSiege) {
      versSiege.t += dt / 0.36;
      if (versSiege.t >= 1) versSiege = null;
      else { const e = 1 - versSiege.t * versSiege.t * (3 - 2 * versSiege.t); joueur.objet.position.x += versSiege.x * e; joueur.objet.position.y += versSiege.y * e + 0.05 * Math.sin(Math.PI * versSiege.t); joueur.objet.position.z += versSiege.z * e; }
    }
  } else vuDe.cap = etat.cap;
  joueur.objet.rotation.y = vuDe.cap;
  // (siege.roulis : le siège se balance, le voyageur avec lui : un chameau au pas)
  joueur.objet.rotation.z = siege?.roulis || 0;
  const pasJoueur = joueur.animer(dt, etat.vitesse, temps, versObjectif(M.vie ? regardeAvant({ cap: etat.cap, ...M.vie.heros(temps, vuDe.cap) }) : regardeAvant({ cap: etat.cap })));
  // (le shamisen de Sawaichi, Tsubosaka : à l'arrêt, le voyageur en joue, une note à chaque coup de plectre ; ses sons faits la première fois)
  joueur.permettreShamisen(etat.mode === 'jeu' || etat.mode === 'tenue');
  if (joueur.aShamisen) {
    if (!shamisenFait) { shamisenFait = true; M.bruitage.sons([0, 1, 2, 3, 4, 5].map((i) => `oiseau/shamisen${i}`)); }
    const ns = joueur.noteShamisen;
    if (ns.compte !== derniereNoteShamisen) { derniereNoteShamisen = ns.compte; M.bruitage.note(`shamisen${ns.note}`, { force: 0.9 }); }
  }
  if (autre.objet.visible) {
    // l'autre voyageur, à droite du premier (pour l'objectif)
    const ax = etat.x + Math.cos(etat.cap) * 1.15, az = etat.z - Math.sin(etat.cap) * 1.15;
    autre.objet.position.set(ax, lieu.monde.hauteur(ax, az), az);
    autre.objet.rotation.y = etat.cap - 0.15;
    autre.animer(dt, 0, temps + 0.7);
  }
  let pasKon = 0;
  if (trio.actif) {
    // le choix du compagnon : les trois en rang (ceux qui sont partis dans leur nuage, cachés)
    trio.liste.forEach((e, i) => {
      const c = M.compagnons[e], q = trio.places[i];
      if (!c.objet.visible) return;
      c.objet.position.set(q.x, q.y, q.z);
      c.objet.rotation.y = q.cap;
      c.animer(dt, 0, temps + i * 0.9);
    });
  }
  // (le rôle du compagnon : au sumo, le compagnon du rival près de lui ; pendant un duel ou un concours, c'est le jeu qui place le compagnon)
  const enDuel = M.role.sumo?.dessiner(dt, temps, { trio: trio.actif }), enConcours = M.role.concours?.dessiner(dt, temps), enTalent = M.role.talents?.dessiner(dt, temps);
  if (!trio.actif && !enDuel && !enConcours && !enTalent) {
    kon.objet.position.set(renard.x, renard.y, renard.z);
    kon.objet.rotation.y = renard.cap;
    const vers = M.vie && !renard.parle ? M.vie.versQuoi() : null;
    pasKon = kon.animer(dt, renard.vitesse, temps, renard.nage, renard.cap, vers === null ? null : Math.atan2(Math.sin(vers - renard.cap), Math.cos(vers - renard.cap)), M.vie ? M.vie.regard.eveil : 0);
  }
  for (const p of M.passants) {
    if ((p.dedans || p.quand) && !p.perso.objet.visible) continue;
    // (loin de la caméra, au-delà de TRAIT_PASSANT, un passant ne s'anime qu'une image sur quatre, avec le temps écoulé
    // depuis ; ses matrices ne sont pas recalculées entre-temps : à cette distance, cela ne se voit pas ; 2026-10-25)
    p.dtCumul = (p.dtCumul || 0) + dt;
    // (le style doux : hors de l'écran, une image sur quatre aussi ; à plus de 28 m, une sur deux ; chacun à son tour, pour que le travail
    // ne tombe pas sur la même image ; la refonte graphique, 2026-12-22)
    p.tour = ((p.tour ?? (DOUX ? M.passants.indexOf(p) : 0)) + 1) % 4;
    const gele = DOUX ? p.tour % (p.cadence || 1) !== 0 : p.loin && p.tour !== 0;
    p.perso.objet.userData.gele = gele;
    if (gele) continue;
    const dtp = p.dtCumul;
    p.dtCumul = 0;
    p.perso.objet.position.set(p.etat.x, p.etat.y, p.etat.z);
    p.perso.objet.rotation.y = p.etat.cap;
    // (près de lui, il tourne la tête vers le voyageur)
    let regard = null;
    const vx = etat.x - p.etat.x, vz = etat.z - p.etat.z;
    if (vx * vx + vz * vz < 9 && !p.fixe) { const a = Math.atan2(Math.sin(Math.atan2(vx, vz) - p.etat.cap), Math.cos(Math.atan2(vx, vz) - p.etat.cap)); if (Math.abs(a) < 1.7) regard = Math.max(-0.95, Math.min(0.95, a)); }
    // (le temps vivant : deux habitants qui bavardent se regardent ; chemins.js)
    else if (p.etat.avec) { const a = Math.atan2(p.etat.avec.x - p.etat.x, p.etat.avec.z - p.etat.z) - p.etat.cap; regard = Math.max(-0.95, Math.min(0.95, Math.atan2(Math.sin(a), Math.cos(a)))); }
    const pied = p.perso.animer(dtp, p.etat.v, temps + p.x, { cap: p.etat.cap, regard, parle: p.etat.parle || p.etat.cause, cause: !p.etat.parle && p.etat.cause, avec: p.etat.avec, fuit: p.etat.trajet && p.etat.v > p.etat.vitesse * 1.2 });
    // (l'hiver du calendrier : les passants aussi laissent leurs pas dans la neige)
    if (pied && p.etat.v > 0.2 && M.mats.saisons.value.z > 0.5) pasDansLaNeige(p.etat, pied);
  }
  // la nuit, les daims se couchent (chacun à son tour)
  for (const d of M.daims) {
    const voulu = M.nuit.v > 0.5 && !(d.mouv?.v > 0) && !d.debout ? 1 : 0; // (debout : les pattes dans la mer, il ne se couche pas)
    d.couche += Math.sign(voulu - d.couche) * Math.min(Math.abs(voulu - d.couche), dt * d.vitesseCouche);
    d.b.animer(dt, temps, lisse(0, 1, d.couche), d.mouv);
  }
  // les mouettes : leurs cris, plus doux de loin (ni pendant le départ, ni sur une image fixe)
  if (M.mouettes) {
    for (const c of M.mouettes.animer(dt, temps, etat, renard, M.nuit.v)) {
      const d = Math.hypot(c.x - camera.position.x, c.y - camera.position.y, c.z - camera.position.z), force = c.fort / (1 + Math.max(0, d - 10) * 0.07);
      if (!PHOTO && etat.mode !== 'depart' && force > 0.1) M.bruitage.oiseau('mouette', { force, pan: panDe(c.x, c.z) });
    }
  }
  // les bêtes : leurs cris, plus doux de loin
  if (M.betes) {
    for (const c of M.betes.animer(dt, temps, etat, renard, M.nuit.v, etat.mode !== 'jeu')) {
      const d = Math.hypot(c.x - camera.position.x, c.y - camera.position.y, c.z - camera.position.z), force = c.fort / (1 + Math.max(0, d - 6) * 0.12);
      if (PHOTO || etat.mode === 'depart' || force < 0.08) continue;
      if (c.nom === 'miaou' || c.nom === 'ouaf') M.bruitage.bete(c.nom, { force, pan: panDe(c.x, c.z) });
      else if (c.nom === 'coq') M.bruitage.jouerSon('coq', { force, pan: panDe(c.x, c.z) });
      else M.bruitage.oiseau(c.nom, { force, pan: panDe(c.x, c.z) });
    }
  }
  if (M.sauvage) {
    const s = M.sauvage;
    s.d.animer(dt, temps);
    if (s.fuite) {
      s.t += dt;
      const ang = etat.cap + 0.9;
      s.x += Math.sin(ang) * dt * 7;
      s.z += Math.cos(ang) * dt * 7;
      s.d.objet.rotation.y = ang;
      s.d.objet.position.set(s.x, lieu.monde.hauteur(s.x, s.z) + Math.abs(Math.sin(s.t * 12)) * 0.35, s.z);
    }
  }
  // ce que le lieu anime (son secret) : les cris qui vont avec ; une scène à jouer quand on est libre
  for (const a of lieu.animes || []) {
    for (const c of a.maj(dt, temps, contexteAnime) || []) {
      const d = Math.hypot(c.x - camera.position.x, c.y - camera.position.y, c.z - camera.position.z), force = (c.fort ?? 1) / (1 + Math.max(0, d - 8) * 0.1);
      if (!PHOTO && etat.mode !== 'depart' && force > 0.08 && c.nom) M.bruitage.oiseau(c.nom, { force, pan: panDe(c.x, c.z) });
    }
  }
  if (scenes.length && etat.mode === 'jeu' && !dialogue.ouvert()) jouerScene(scenes.shift());
  // le marchand : il se tourne vers le voyageur qui lui parle, le regarde quand il approche
  if (M.marchand) {
    const mq = M.marchand, o = mq.perso.objet, loin = Math.hypot(camera.position.x - mq.x, camera.position.z - mq.z) > TRAIT_PASSANT;
    if (loin !== mq.loin) { mq.loin = loin; for (const t of mq.traits) t.visible = !loin; }
    o.rotation.y = tourner(o.rotation.y, mq.capVoulu, dt * 3);
    const d = Math.hypot(etat.x - mq.x, etat.z - mq.z), a = Math.atan2(etat.x - mq.x, etat.z - mq.z) - o.rotation.y;
    mq.perso.animer(dt, temps, d < 7 ? Math.atan2(Math.sin(a), Math.cos(a)) : null);
    if (d > 4 && etat.mode === 'jeu') mq.capVoulu = mq.cap;
  }
  M.vie?.maj(dt, temps);
  M.feux.maj(dt, M.focale);
  M.chutes.maj(dt, temps, camera.position, M.focale, M.nuit.v);
  // la saison du calendrier : les couleurs changent en fondu
  const sv = M.mats.saisons.value, sc = M.saisonCible || [0, 0, 0], ks = Math.min(1, dt * 1.1);
  sv.set(sv.x + (sc[0] - sv.x) * ks, sv.y + (sc[1] - sv.y) * ks, sv.z + (sc[2] - sv.z) * ks);
  M.touffes.groupe.visible = sv.z < 0.5;
  // l'éclat d'un feu d'artifice : la lumière du ciel prend sa couleur un instant
  if (M.flash.v > 0) {
    M.flash.v = Math.max(0, M.flash.v - dt * (M.flash.vite || 3.2));
    if (M.flash.v === 0) M.flash.vite = 0;
    M.hemi.intensity = M.hemiBase.intensite + 1.4 * M.flash.v;
    M.hemi.color.copy(M.hemiBase.couleur).lerp(M.flash.c, Math.min(0.7, M.flash.v));
  }
  if (M.eau) M.eau.material.uniforms.temps.value = temps;
  for (const c of M.courants) c.material.uniforms.temps.value = temps;
  M.mats.eauSol.value.z = temps;
  if (M.vapeurs) M.vapeurs.material.uniforms.temps.value = temps;
  if (M.rais) M.rais.material.uniforms.temps.value = temps;
  M.etoiles.material.uniforms.temps.value = temps;
  if (M.nuages) M.nuages.material.uniforms.temps.value = temps;
  M.touffes.majTouffes(temps, camera);
  M.mats.vent.ventTemps.value = temps;
  if (!PHOTO && etat.mode !== 'depart') vivre(dt, temps, pasJoueur, pasKon);
  M.effets.maj(dt, temps, M.focale, M.nuit.v);
  M.eclat?.maj(dt, camera);
  const N = M.nuit;
  if (!M.vie && N.v !== N.cible) {
    N.v += Math.sign(N.cible - N.v) * Math.min(Math.abs(N.cible - N.v), dt * 0.75);
    appliquerNuit(N.v);
  }
  if (M.joueur?.lanterneMonde(vLanterne)) Object.assign(LAMPE_LANTERNE, { x: vLanterne.x, y: vLanterne.y, z: vLanterne.z });
  else LAMPE_LANTERNE.y = -500;
  M.lueurs.maj(N.v, toile.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)), camera, M.vie ? M.vie.R.lampes : null);
  // (les tableaux d'Inkami : la nuit, la lueur du lampion sur la toile)
  M.toiles?.nuit(N.v);
  if (N.fin && N.v === N.cible) { const fin = N.fin; N.fin = null; fin(); }

  // la caméra derrière le joueur. Sous un toit (une galerie), elle se rapproche et passe sous le plafond ;
  // elle s'arrête devant un bâtiment ou un toit (monde.visee) ; jamais sous le sol ni sous l'eau
  // (les deux voyageurs du choix du départ : entre eux, et de plus loin sur un écran en hauteur)
  const monde = lieu.monde;
  const champ = M.cadre?.champ ?? champBase;
  if (camera.fov !== champ) { camera.fov = champ; camera.updateProjectionMatrix(); }
  if (M.cadre) {
    // la caméra posée ailleurs (les jumelles, le choix du compagnon)
    camera.position.copy(M.cadre.de);
    camera.lookAt(M.cadre.vers);
    camera.userData.place = false;
  } else {
  const deux = autre.objet.visible, ap = autre.objet.position;
  const saut = PHOTO || !camera.userData.place;
  // (la hauteur qu'elle vise, lissée : dans un escalier, les pieds montent marche par marche, le regard ne tressaute pas à chaque marche ; 2026-11-11)
  vue.y = saut || vue.y == null ? etat.y : vue.y + (etat.y - vue.y) * (1 - Math.exp(-dt * 12));
  const vise = deux ? new THREE.Vector3((etat.x + ap.x) / 2, vue.y + 1.05, (etat.z + ap.z) / 2) : new THREE.Vector3(etat.x, vue.y + 1.15, etat.z);
  // (une conversation : de côté, un peu plus près, entre les deux ; glisserVers)
  const A = vue.avec && etat.mode === 'dialogue' && !M.nuit.camera && !M.regardHaut && Math.hypot(vue.avec.etat.x - etat.x, vue.avec.etat.z - etat.z) < 3.4 ? vue.avec.etat : null;
  if (!!A !== vue.en) { vue.en = !!A; vue.elan = 0; }
  vue.elan = Math.min(4, vue.elan + dt * 6); // (elle part doucement)
  const kA = saut ? 1 : 1 - Math.exp(-dt * vue.elan);
  vue.pres += (+!!A - vue.pres) * kA;
  vue.cote += ((A ? vue.tour : 0) - vue.cote) * kA;
  if (A) { vue.ax = A.x - etat.x; vue.az = A.z - etat.z; } else if (vue.pres < 0.002) vue.pres = vue.cote = 0;
  const abri = monde.abri(etat.x, etat.z, vise.y);
  if (vue.pres) { vise.x += vue.ax * 0.5 * vue.pres; vise.z += vue.az * 0.5 * vue.pres; vise.y -= 0.22 * vue.pres; }
  const droit = innerWidth < innerHeight, NC = deux || M.nuit.camera || etat.mode === 'photo' ? null : droit ? cadrePortrait : cadrePortrait?.large ?? null;
  let distance = cam.distance * (deux && droit ? 1.55 : NC ? NC.distance / 6.4 : 1), tangage = NC ? Math.max(-0.05, cam.tangage + NC.tangage - 0.24) : cam.tangage;
  if (abri < Infinity) {
    distance = Math.min(distance, 4.8);
    tangage = Math.min(tangage, Math.asin(Math.min(1, Math.max(-0.25, (abri - 0.4 - vise.y) / distance))));
  }
  distance *= 1 - PRES * vue.pres;
  vue.tangage = saut ? tangage : vue.tangage + (tangage - vue.tangage) * (1 - Math.exp(-dt * 4));
  const cp = Math.cos(vue.tangage);
  const lacet = cam.lacet + vue.cote, dir = new THREE.Vector3(Math.sin(lacet) * cp, Math.sin(vue.tangage), Math.cos(lacet) * cp);
  let libre = Math.max(1.2, monde.visee(vise, dir, distance));
  // (dans la barque : la caméra reste au-dessus de l'eau libre de la gorge, elle n'entre pas dans les parois de basalte)
  const talus = DOUX && abri === Infinity && !lieu.dunes && !M.barque?.actif ? surLeRelief(vise, dir, libre) : null;
  if (talus) libre = talus.distance;
  if (M.barque?.actif && lieu.barque.camera) while (libre > 1.6 && !lieu.barque.camera(vise.x + dir.x * libre, vise.z + dir.z * libre)) libre -= 0.35;
  // elle se rapproche d'un coup (sans traverser le mur), et recule doucement
  vue.distance = saut || libre < vue.distance ? libre : vue.distance + (libre - vue.distance) * (1 - Math.exp(-dt * 2.5));
  const voulu = vise.clone().addScaledVector(dir, vue.distance);
  const plancher = Math.max(monde.hauteur(voulu.x, voulu.z, etat.y + 1), lieu.eau ? lieu.eau.niveau || 0 : -Infinity);
  voulu.y = Math.max(voulu.y, plancher + 0.45);
  if (talus) voulu.y = Math.max(voulu.y, vise.y + talus.pente * vue.distance);
  // (lieu.dunes : passer une crête vers le bas, le sable cachait le voyageur à la caméra restée de l'autre côté : elle monte juste assez pour le voir ; 2026-11-02, Tottori)
  if (lieu.dunes) {
    for (const t of [0.25, 0.5, 0.75]) {
      const sol = lieu.terrain(voulu.x + (vise.x - voulu.x) * t, voulu.z + (vise.z - voulu.z) * t) + 0.4;
      voulu.y = Math.max(voulu.y, (sol - vise.y * t) / (1 - t));
    }
  }
  if (saut) { camera.position.copy(voulu); camera.userData.place = true; } else camera.position.lerp(voulu, 1 - Math.exp(-dt * 12));
  // (le nouveau cadre vise au-dessus de la tête ; de moins en moins quand on regarde d'en haut, ou de tout près, sous un toit : dans la grotte d'Udo, le bonnet remplissait l'image ;
  // et plus du tout pendant qu'on parle : la boîte du dialogue cachait le voyageur ; 2026-12-26)
  vue.parle = saut ? +(etat.mode === 'dialogue') : vue.parle + ((etat.mode === 'dialogue') - vue.parle) * (1 - Math.exp(-dt * 5));
  if (NC) vise.y += NC.haut * (1 - vue.parle) * (1 - THREE.MathUtils.smoothstep(vue.tangage, 0.35, 0.9)) * Math.min(1, vue.distance / NC.distance) * THREE.MathUtils.smoothstep(vue.distance, 1.8, 3.4);
  camera.lookAt(vise);
  // (les feux d'artifice : elle lève les yeux vers le spectacle, le voyageur en bas de l'image ; s'il est devant)
  vue.leve += ((M.regardHaut ? 1 : 0) - vue.leve) * (1 - Math.exp(-dt * 2.2));
  if (vue.leve > 0.002 && M.dernierRegard) {
    const R = M.dernierRegard, q = camera.position, hv = Math.hypot(vise.x - q.x, vise.z - q.z) || 1, h = Math.hypot(R.x - q.x, R.z - q.z) || 1;
    const fx = (vise.x - q.x) / hv, fz = (vise.z - q.z) / hv;
    if (((R.x - q.x) * fx + (R.z - q.z) * fz) / h > 0.4) {
      const aTete = Math.atan2(vise.y - q.y, hv), aVers = Math.min(Math.atan2(R.y - q.y, h), aTete + THREE.MathUtils.degToRad(camera.fov / 2) * 0.72);
      const phi = aTete + Math.max(0, aVers - aTete) * vue.leve;
      camera.lookAt(q.x + fx * Math.cos(phi), q.y + Math.sin(phi), q.z + fz * Math.cos(phi));
    }
  }
  }
  M.ciel.position.copy(camera.position);
  // ce qui cache le joueur s'efface en pointillés (styles.js) ; un passant collé à la caméra s'efface tout entier
  // (sauf dans une scène posée qui le demande, jeu.cadrer({ entier: true }) : l'œil et la cible partent au loin, plus rien ne s'efface)
  if (M.cadre?.entier) { M.mats.coupe.oeil.value.set(0, -1e4, 0); M.mats.coupe.cible.value.set(0, -1e4, 0); }
  else { M.mats.coupe.oeil.value.copy(camera.position); M.mats.coupe.cible.value.set(etat.x, etat.y + 0.95, etat.z); }
  if (DOUX) effacerCimes(dt);
  if (DOUX) { camera.updateMatrixWorld(); CHAMP.setFromProjectionMatrix(MAT_CHAMP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); }
  for (const p of M.passants) {
    const d = Math.hypot(camera.position.x - p.etat.x, camera.position.z - p.etat.z), loin = d > TRAIT_PASSANT;
    if (DOUX) { BOULE_CHAMP.center.set(p.etat.x, p.etat.y + 0.8, p.etat.z); p.cadence = loin || (d > 7 && !CHAMP.intersectsSphere(BOULE_CHAMP)) ? 4 : d > 28 ? 2 : 1; }
    // (un passant dans une maison, dedans : [x0, x1, z0, z1] : caché, et immobile, quand la caméra est dehors à plus de
    // 14 m ; par la porte, on ne le verrait pas. [x0, x1, z0, z1, y0, y1] : à un étage, la caméra à un autre étage)
    const q = camera.position, dehors = p.dedans && !(q.x > p.dedans[0] && q.x < p.dedans[1] && q.z > p.dedans[2] && q.z < p.dedans[3]);
    const autreEtage = p.dedans?.[4] != null && !(q.y > p.dedans[4] && q.y < p.dedans[5]);
    p.perso.objet.visible = !absent(p) && d > 1.1 && !(autreEtage || (dehors && d > 14));
    if (loin !== p.loin) { p.loin = loin; for (const t of p.traits) t.visible = !loin; }
    // (au-delà de OMBRE_PASSANT, son ombre, petite à cette distance, n'est plus dessinée : six appels de moins dans la carte
    // des ombres)
    const ombre = d < (M.ombrePassant ?? OMBRE_PASSANT);
    if (ombre !== p.ombre) { p.ombre = ombre; p.perso.objet.traverse((m) => { if (m.isMesh && m.material !== M.mats.traitPerso && !m.userData.sansOmbre) m.castShadow = ombre; }); }
  }
  M.visages?.maj(dt, Object.assign(POUR_VISAGES, { ecrit: etat.mode === 'dialogue' ? dialogue.ecrit() : -1, photo: etat.mode === 'photo' }));
  for (const [t, boite] of M.traitsDecor) t.visible = boite.distanceToPoint(camera.position) < TRAIT_DECOR;
  M.niveaux.choisir(camera, DETAIL_DECOR, rendu.domElement.height, ECART.v);
  for (const [m, d, boite] of M.decorsDedans) {
    const q = camera.position;
    if (d) { const [x0, x1, z0, z1, y0 = -Infinity, y1 = Infinity] = d; m.visible = q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1 && q.y > y0 && q.y < y1; }
    // (la caméra dans sa boîte, au milieu de ce décor : il passe avant le reste, et ce qu'il cache derrière lui, les
    // murs, la ville, n'est plus peint pour rien. Au deuxième étage du donjon de Himeji, dessiné après le reste, il
    // coûtait 1 ms de carte graphique sur 3 ; 2026-10-25)
    const dedans = m.visible && boite.containsPoint(q), avant = M.caches ? (dedans ? RANG.dedans : RANG.decor) : dedans ? -1 : 0;
    if (m.userData.avant !== avant) { m.userData.avant = avant; m.traverse((c) => { c.renderOrder = avant; }); }
  }

  // le soleil suit le joueur (les ombres se calculent autour de lui), par pas d'un texel de la carte d'ombres :
  // sinon, à chaque pas du joueur, les bords des ombres glissent d'une fraction de texel et scintillent
  const s = M.vie ? M.vie.R.dir.clone() : new THREE.Vector3(...lieu.soleil).normalize();
  // (le style doux, 2026-12-27, « les ombres scintillent » : le soleil des ombres avance par pas d'un vingtième de degré, pas à chaque image. Plus grands, les
  // pas scintillent encore moins, mais l'ombre saute : un tiers de degré changeait 10 % de l'image d'un coup. outils/balade/ombres_vivantes.py)
  if (DOUX) { if (GRILLE.lieu === M && s.dot(GRILLE.s) > 0.99999962) s.copy(GRILLE.s); else GRILLE.s.copy(s); }
  const ax = new THREE.Vector3(0, 1, 0).cross(s).normalize(), ay = new THREE.Vector3().crossVectors(s, ax);
  const texel = (M.soleil.shadow.camera.right - M.soleil.shadow.camera.left) / M.soleil.shadow.mapSize.x;
  const ici = new THREE.Vector3(etat.x, etat.y, etat.z), cale = (v) => Math.round(v / texel) * texel;
  // (le style doux, la V3, 2026-12-24 : la carte des ombres suit le regard. Un plan cadré, les jumelles, une scène, une prise : le voyageur peut être à l'autre bout du
  // lieu ; elle couvre le premier plan, et ce qu'on vise s'il est près, ou si le champ est étroit. En promenade, elle s'avance d'un tiers devant lui : les ombres
  // vont plus loin là où l'on regarde, et l'on n'en calcule pas derrière la caméra)
  if (DOUX) {
    const portee = M.soleil.shadow.camera.right;
    if (M.cadre) {
      const { de, vers } = M.cadre;
      ici.lerpVectors(de, vers, Math.min(1, 0.68 * portee * Math.max(1, 34 / camera.fov) ** 2 / Math.max(0.01, de.distanceTo(vers))));
    } else {
      camera.getWorldDirection(REGARD);
      ici.x += REGARD.x * portee * 0.34;
      ici.z += REGARD.z * portee * 0.34;
    }
  }
  // (le style doux, 2026-12-27, « les ombres scintillent » : le matin et en fin d'après-midi, le soleil avance à chaque image, et la grille de la carte tournait autour
  // du centre du monde, parfois à 100 m d'ici : tous les bords glissaient de plusieurs carreaux par seconde. Elle tourne maintenant autour du voyageur : près de lui, chaque
  // chose garde sa place dans la grille. GRILLE : où passent ses lignes, et ses axes de l'image d'avant)
  let gx = 0, gy = 0;
  if (DOUX) {
    if (GRILLE.lieu !== M) { GRILLE.lieu = M; GRILLE.x = GRILLE.y = 0; } else { GRILLE.x += ici.dot(ax) - ici.dot(GRILLE.ax); GRILLE.y += ici.dot(ay) - ici.dot(GRILLE.ay); }
    M.mats.ancreTrous.value.set(GRILLE.x, GRILLE.y); // (les taches de soleil sous les arbres : leur dessin tourne autour du même point)
    GRILLE.ax.copy(ax); GRILLE.ay.copy(ay);
    gx = GRILLE.x % texel; gy = GRILLE.y % texel;
  }
  const pose = s.clone().multiplyScalar(ici.dot(s)).addScaledVector(ax, gx + cale(ici.dot(ax) - gx)).addScaledVector(ay, gy + cale(ici.dot(ay) - gy));
  M.soleil.target.position.copy(pose);
  M.soleil.position.copy(pose).addScaledVector(s, 140);

  // la bulle « A · Parler » au-dessus de ce qu'on peut faire
  cible = etat.mode === 'jeu' && !PHOTO ? cibleProche() : null;
  const bulle = $('.bulle-action');
  if (cible) {
    const v = new THREE.Vector3(cible.x, cible.y + cible.haut, cible.z).project(camera);
    bulle.hidden = v.z > 1;
    bulle.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    // (quoi : ce que dit la bulle à la place du verbe)
    const verbe = cible.quoi?.[langue] ?? t(cible.verbe);
    if (bulle.dataset.verbe !== verbe) { bulle.querySelector('span').textContent = verbe; bulle.dataset.verbe = verbe; }
  } else bulle.hidden = true;
  $('.bouton-a').classList.toggle('pret', !!cible);
  document.body.classList.toggle('occupe', etat.mode !== 'jeu');
  if (etat.mode === 'jeu' && !PHOTO) miniCarte.maj(etat.x, etat.z, etat.cap);

  // l'image : la scène lissée, puis la passe finale à l'écran (le lointain flou) ; ce qui est caché (les compagnons
  // qu'on n'a pas choisis, l'autre voyageur, les bêtes au loin…) ne recalcule pas ses matrices
  for (const c of M.groupe.children) c.matrixWorldAutoUpdate = c.visible && !c.userData.gele;
  // le reflet de l'eau calme d'abord (creerMiroir), sans l'effacement en pointillés autour du joueur : la carte des ombres et
  // les matrices s'y calculent, l'image les reprend telles quelles
  let reflet = false;
  if (M.miroir && M.sansReflet) M.miroir.uniformes.miroirActif.value = 0;
  else if (M.miroir) {
    const q = M.mats.coupe;
    oeilCoupe.copy(q.oeil.value); cibleCoupe.copy(q.cible.value);
    q.oeil.value.set(0, -1e4, 0); q.cible.value.set(0, -1e4, 0);
    reflet = M.miroir.rendre(rendu, scene, camera, !!M.cadre);
    q.oeil.value.copy(oeilCoupe); q.cible.value.copy(cibleCoupe);
  }
  if (reflet) { rendu.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false; }
  // (qualite.js : les ombres une image sur deux ; la carte et sa matrice restent celles de l'image d'avant)
  // (sauf dans un plan cadré, et après un grand déplacement — un saut, une bascule de la lumière : la carte d'avant n'y correspond plus)
  else if (!(DOUX && M.cadre) && M.ombresAlternees && (M.tourOmbres = !M.tourOmbres) && M.soleil.shadow.map) {
    if (M.soleil.shadow.camera.position.distanceToSquared(M.soleil.position) < 1.5 ** 2) rendu.shadowMap.autoUpdate = false;
  }
  M.caches?.avant(camera);
  M.finale.rendre(rendu, scene, camera);
  M.caches?.apres();
  rendu.shadowMap.autoUpdate = true;
  scene.matrixWorldAutoUpdate = true;
}
const oeilCoupe = new THREE.Vector3(), cibleCoupe = new THREE.Vector3();
const GRILLE = { lieu: null, x: 0, y: 0, ax: new THREE.Vector3(), ay: new THREE.Vector3(), s: new THREE.Vector3() }; // (la grille de la carte des ombres, voir plus haut)

let champBase = 48;
function dimensionner() {
  const l = innerWidth, h = innerHeight;
  rendu.setSize(l, h, false);
  // en portrait, un champ plus large : on voit à peu près autant de décor qu'en paysage
  champBase = l < h ? cadrePortrait?.champ ?? 62 : cadrePortrait?.large?.champ ?? 48;
  camera.fov = M?.cadre?.champ ?? champBase;
  camera.aspect = l / h;
  camera.updateProjectionMatrix();
  if (!M) return;
  const tw = toile.width, th = toile.height, pr = rendu.getPixelRatio();
  M.finale.dimensionner(tw, th);
  M.mats.ecran.value.set(tw, th);
  // le trait : quelques pixels CSS, un peu plus épais sur un grand écran (un trait de 1 px sur 4K ne se voit plus)
  const echelle = Math.min(1.6, Math.max(0.85, Math.min(l, h * 1.6) / 1100));
  if (M.style.trait) {
    M.mats.epaisseurs.decor.value = M.style.trait.px * echelle * pr;
    M.mats.epaisseurs.perso.value = M.style.trait.perso * echelle * pr;
  }
  M.etoiles.material.uniforms.echelle.value = pr;
  M.mats.focale.value = M.focale = th / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  if (M.vapeurs) M.vapeurs.material.uniforms.hauteurEcran.value = th;
}
addEventListener('resize', () => {
  dimensionner();
  if (etat.mode === 'tenue') { const cap = etat.cap; cadrerDeFace(); etat.cap = cap; }
});

// ---------------------------------------------------------------- C'est parti
async function depart() {
  if (REPRISE && sorte && espece) { etat.mode = 'jeu'; return; }
  const lieu = phraseDe(M.lieu);
  // on arrive en bateau d'un autre lieu (le batelier d'Udo et de Yakushima, jeu.partir) : au quai, avec le même compagnon, sans
  // le choisir de nouveau ; l'adresse oublie ?arrivee (on ne revit pas l'arrivée en rechargeant la page)
  if (ARRIVEE && sorte && espece) {
    const u = new URLSearchParams(location.search);
    u.delete('arrivee');
    history.replaceState(null, '', `${location.pathname}?${u}`);
    await dialogue.dire(tx('arrivee') || t('revoila')(lieu));
    await dialogue.dire(tc('salut')(M.lieu.tampons.length), { qui: tc('nom') });
    await offrirRecompenses();
    etat.mode = 'jeu';
    return;
  }
  if (!sorte) {
    // la première fois, comme dans les jeux : es-tu un garçon ou une fille ? (les deux voyageurs face à l'objectif)
    // (celui dont on marque le nom sourit)
    const r = await dialogue.choisir(t('bienvenue')(lieu), [t('garcon'), t('fille')], { obligatoire: true, survol: (i) => { M.voyageurs.garcon.expression(i ? null : 'joie', { duree: 60 }); M.voyageurs.fille.expression(i ? 'joie' : null, { duree: 60 }); } });
    for (const v of Object.values(M.voyageurs)) v.expression(null);
    sorte = r === 1 ? 'fille' : 'garcon';
    memoire.ecrire('baladePerso', sorte);
    choisirVoyageur(sorte);
    M.joueur.saluer();
    reagir('rire', 2);
    await attendre(600);
  } else await dialogue.dire(t('revoila')(lieu));
  if (COMPAGNON_IMPOSE) {
    await dialogue.dire(tc('salut')(M.lieu.tampons.length), { qui: tc('nom') });
    await offrirRecompenses();
    etat.mode = 'jeu';
    return;
  }
  // puis, à chaque visite, le compagnon : les trois en rang ; celui qu'on marque bondit, crie, et se présente
  cadrerTrio();
  M.bruitage.preparer();
  const L3 = trio.liste, crier = (i) => { const q = trio.places[i]; M.compagnons[L3[i]].sauter(); M.bruitage.cri(L3[i], { force: 0.8, pan: (i - (L3.length - 1) / 2) * 0.35 }); return q; };
  const r = await dialogue.choisir(t('compagnonQuestion'), L3.map((e) => tcDe(e, 'nom')), {
    depart: Math.max(0, L3.indexOf(espece)), obligatoire: true, grille: true,
    survol: (i) => { crier(i); return tcDe(L3[i], 'choix'); },
  });
  const choisi = L3[r], q = trio.places[r];
  memoire.ecrire('baladeCompagnon', choisi);
  // les autres s'en vont dans un petit nuage (comme les renards et les tanuki des contes)
  trio.places.forEach((p, i) => { if (i !== r) { M.effets.nuage(p.x, p.y, p.z); M.compagnons[L3[i]].objet.visible = false; } });
  M.bruitage.pouf();
  trio.actif = false;
  choisirCompagnon(choisi);
  Object.assign(renard, { x: q.x, z: q.z, y: q.y, cap: q.cap, vitesse: 0, nage: false });
  await attendre(500);
  crier(r);
  await attendre(300);
  await dialogue.dire(tc('salut')(M.lieu.tampons.length), { qui: tc('nom') });
  // la caméra passe derrière le voyageur, tourné vers le lieu
  M.cadre = null;
  etat.cap = M.lieu.depart.cap;
  Object.assign(cam, { lacet: etat.cap + Math.PI, tangage: 0.24, distance: 6.4 });
  camera.userData.place = false;
  await offrirRecompenses();
  etat.mode = 'jeu';
  setTimeout(() => $('.aide').classList.add('vue'), 9000);
}

document.body.classList.toggle('photo', !!PHOTO);
document.body.classList.toggle('tactile', tactile);
// le chargement s'affiche avant de construire (quelques centaines de millisecondes, plus sur téléphone)
$('.chargement p').textContent = t('chargement');
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
// (un ouvrier en panne, ou une livraison qui ne va pas avec ce lieu : on recommence sans eux, une fois pour toutes dans cet onglet)
const sansOuvriers = (e) => {
  if (!CHANTIER) throw e;
  console.warn(e);
  try { sessionStorage.setItem('chantierDirect', '1'); } catch { throw e; }
  location.reload();
  return new Promise(() => {});
};
await construire().catch(sansOuvriers);
await DETAILS.pret; // (d'ordinaire arrivées bien avant)
majInterface();
ecranEtroit.addEventListener('change', majInterface); // (le téléphone qu'on tourne)
if (PHOTO === 'perso' || (!sorte && !PHOTO && !DEMO)) cadrerLesDeux(); else placer();
// (la mini-carte : son fond se dessine maintenant, pendant que le chargement est encore à l'écran)
if (!PHOTO && M.style.doux) { miniCarte.installer(M, nomDe(M.lieu)); miniCarte.maj(etat.x, etat.z, etat.cap); }
await M.matieres;
CHANTIER?.commencer();
$('.chargement').hidden = true;
window.balade = { get cible() { return cible; }, miniCarte, scene, rendu, camera, monde: () => M, etat, cam, renard, jeu, rappel, ouvrirBoutique, commencerDanse, lancerFeux, ouvrirPhoto, changerSaison, photo, get paliers() { return paliers; }, get vie() { return modeDev() ? M.vie : null; } }; // (pour les essais)

/**
 * La qualité qui s'adapte : si l'image peine (la moitié des images de 2 s en plus de 22 ms, moins de 45 par
 * seconde), moins de pixels (×0,8 à chaque fois, jusqu'à la moitié) ; jamais pendant les 4 premières
 * secondes (le chargement), ni la page cachée. Un ordinateur à puce graphique modeste reste fluide, l'image un
 * peu moins fine.
 */
const qualite = { base: rendu.getPixelRatio(), niveau: 0, ecarts: [], debut: performance.now() };
/**
 * Ce qui évite qu'une surface se zèbre de sa propre ombre : 2 cm vers le soleil, et, le long de sa normale, une part d'un point de la carte (styles.js, ombreAttachee).
 * Le signe : quand la profondeur est inversée (rendu, reversedDepthBuffer), three.js r186 compte ce biais à l'envers ; le même nombre creusait les zébrures au lieu de
 * les ôter, jusqu'à mettre des toits entiers à l'ombre à Beppu. Mesuré contre une carte de 8192 points, outils/balade/biais_ombres.py, 2026-12-24.
 * Les deux styles (V3.1) : plus court, les murs que le soleil rase se rayent ; plus long, l'ombre se décolle sous les avant-toits.
 * o : l'ombre du soleil, sa carte et sa caméra déjà réglées.
 */
function reglerBiais(o) {
  const point = (o.camera.right - o.camera.left) / o.mapSize.x;
  o.bias = (rendu.capabilities.reversedDepthBuffer ? 1 : -1) * 0.02 / (o.camera.far - o.camera.near);
  o.normalBias = point * Math.min(1, 0.4 + 6.5 * point);
}
/** Le style doux : la qualité par paliers (qualite.js), au menu ou automatique. ?qualite=auto|leger|eco|equilibre|eleve, ?cadence=30|60 : pour les essais. */
function appliquerQualite(q) {
  rendu.setPixelRatio(qualite.base * q.pixels);
  const o = M.soleil.shadow, taille = Math.round((tactile ? 1024 : 2048) * q.carte / 64) * 64;
  Object.assign(o.camera, { left: -q.portee, right: q.portee, top: q.portee, bottom: -q.portee });
  o.camera.updateProjectionMatrix();
  if (o.mapSize.x !== taille) { o.mapSize.setScalar(taille); o.map?.dispose(); o.map = null; }
  reglerBiais(o);
  // (jusqu'où un passant porte son ombre : jusqu'au bord de la carte, où elle s'efface ; à 28 m, elle disparaissait d'un coup)
  M.ombrePassant = q.portee * 1.34 + 7;
  M.ombresAlternees = q.alterne;
  M.touffes.densite(q.herbe);
  M.chutes.densite(q.particules);
  M.vapeurs?.densite(0.4 + 0.6 * q.particules);
  M.vie?.densite(q.particules);
  M.sansReflet = !q.reflet;
  [DETAIL_DECOR[0], DETAIL_DECOR[1]] = q.detail;
  ECART.v = ECART.force ?? q.ecart;
  M.niveaux.ombres(((2 * q.portee) / taille) * Math.min(1, ECART.v));
  M.mats.aretes.value = q.aretes; // (jusqu'où les arêtes du bois, de la pierre, du métal sont adoucies)
  M.mats.motifs.value.fromArray(MOTIFS || q.motifs); // (les barreaux et les rangs de tuiles au loin)
  M.finale.trait(q.trait);
  dimensionner();
}
const paliers = M.style.doux ? creerQualite({ memoire, tactile, appliquer: appliquerQualite, force: params.get('qualite'), cadence: Number(params.get('cadence')) || null }) : null;
if (paliers) {
  paliers.commencer();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paliers.reprendre(); });
}
function adapter(ecart) {
  if (paliers) { if (!PHOTO && etat.mode === 'jeu') paliers.mesurer(ecart); return; }
  if (PHOTO || document.hidden || performance.now() - qualite.debut < 4000 || qualite.niveau >= 3) return;
  qualite.ecarts.push(ecart);
  if (qualite.ecarts.length < 120) return;
  const tri = qualite.ecarts.sort((a, b) => a - b), mediane = tri[tri.length >> 1];
  qualite.ecarts = [];
  if (mediane < 22) return;
  qualite.niveau++;
  rendu.setPixelRatio(Math.max(0.5 * qualite.base, qualite.base * 0.8 ** qualite.niveau));
  dimensionner();
}
const image = surveillerImage(toile, {
  lieu: LIEU, ou: () => (etat.mode === 'jeu' && !siege && !dialogue.ouvert() ? { x: etat.x, z: etat.z, y: etat.y, cap: etat.cap } : null),
  attente: () => { $('.chargement').hidden = false; }, echec: () => window.echecBalade?.(false),
});
let avant = performance.now(), temps = 0, images = 0;
/** Ce que les visages des habitants ont besoin de savoir (visages.js). */
const POUR_VISAGES = { camera, champ: CHAMP, joueur: etat, ecrit: -1, photo: false, air: (o, x, z, y) => M.vie?.airA(o, x, z, y, temps) };
// ?demo : une partie jouée toute seule, image par image (window.__pas(dt, touches)), pour la filmer
if (DEMO) {
  etat.mode = 'jeu';
  window.__pas = (dt, codes = []) => {
    temps += dt;
    touches.clear();
    for (const c of codes) touches.add(c);
    avancer(dt);
    dessiner(dt, temps);
  };
  window.__agir = () => agir();
  window.__appuyer = () => dialogue.appuyer();
  for (let i = 0; i < 3; i++) dessiner(0, 0);
  window.__pret = true;
} else {
  rendu.setAnimationLoop((now) => {
    // (pendant la traversée en bateau, la carte couvre le paysage : on ne le dessine plus)
    if (M.enMer || image.perdue) { avant = now; return; }
    if (paliers?.attendre(now - avant)) return; // (30 images par seconde régulières : Économie, Léger, ou l'automatique)
    // (jamais négatif : la première image peut porter une date un peu antérieure à la fin du chargement)
    // (le style doux : sous 20 images par seconde, le monde garde sa vitesse, on avance en deux pas ; l'autre ralentit avec l'image)
    const dt = Math.min(DOUX ? 0.1 : 0.05, Math.max(0, (now - avant) / 1000)), pas = dt > 0.05 ? 2 : 1;
    adapter(now - avant);
    avant = now;
    if (PHOTO) temps = 1.2; else { temps += dt; for (let k = 0; k < pas; k++) avancer(dt / pas); surveillerRappel(dt); }
    dessiner(PHOTO ? 0 : dt, temps);
    if (++images === 4) window.__pret = true;
    if (images === 4 && CHANTIER) {
      CHANTIER.fini();
      paliers?.occuper(true); CHANTIER.tranquille.then(() => paliers?.occuper(false));
    }
  });
  if (!PHOTO) depart();
}
