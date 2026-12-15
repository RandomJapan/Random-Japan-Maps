// ================================================================
//  Le live « Visa for Japan » (2026-12-12, le propriétaire, devant trois exemples de lives TikTok : « on va commencer par le 1 »).
//  Le spectateur écrit dans le chat pourquoi il veut venir au Japon. Son personnage s'avance au guichet, Bunbuku répond une
//  blague et tamponne : 入国許可 (permis d'entrer) ou 不許可 (refusé). Accepté, il passe la porte et monte le chemin ; la carte
//  vole jusqu'à un vrai lieu, il y atterrit sous son ombrelle, plante son drapeau, et reçoit un métier pour rire. Un palier de
//  « j'aime » lance les feux d'artifice sur le Japon ; douze mots magiques (sakura, ninja, sumo…) changent la scène.
//  3e version (2026-12-13, les neuf demandes du propriétaire) : le poste est une île posée sur la mer de la carte, sans cadre ;
//  deux compteurs (ceux qui attendent, et les voyageurs de chaque préfecture, sur le grand panneau de bois et sur la carte) ;
//  s'abonner fait gagner une place ; les cadeaux donnent un coupe-file, une tenue ou la place de Bunbuku (cadeaux.js) ; chaque
//  arrivée est affichée et annoncée ; Bunbuku a sa voix (voix.py, paroles.js), parle à chacun (personnel.js), et explique le
//  jeu quand il n'y a personne.
//
//  Ce fichier prend la place de site/live.js, mais seulement sur le PC (serveur.py le sert à sa place) : la carte en ligne
//  n'en sait rien. Il reçoit donc les mêmes outils que lui (app.js, lancerLive).
//    scene.js      le poste de contrôle en 3D et les personnages (ceux de la balade) ; decor.js : son décor et son chemin
//    magie.js      les mots magiques et les petits effets (cadeaux, abonnements)
//    arrivee.js    le voyageur qui se pose à côté du lieu avec son drapeau ; les portraits de ceux qui n'ont pas de photo
//    repliques.js  ce que Bunbuku comprend et répond (tout est écrit d'avance : aucune IA, rien ne sort du PC)
//    missions.js   le métier et le petit fait vrai de chaque lieu
//    personnel.js  ses phrases pour cette personne-là, l'explication du jeu, les annonces de la gare
//    paroles.js    qui parle, et quand ; voix.py fabrique les deux voix sur ce PC
//    cadeaux.js    les bonus des cadeaux TikTok et les quatre tenues
//    filtre.js     ce qui n'a pas le droit d'aller à l'écran
//    regie.html    la télécommande de l'animateur (http://localhost:8130/regie)
//  Adresses : /?live (anglais), /?live=fr ; &essai (de faux spectateurs) ; &likes=300 (le premier palier) ; &youtube
//  (le chat YouTube par Streamer.bot) ; &musique=non.
//  Les commentaires, cadeaux, abonnements et « j'aime » arrivent par TikFinity (ws://localhost:21213), comme pour « Devine le lieu ».
// ================================================================
import { cadence } from '/visa/cadence.js'; // (en premier : un rythme régulier, pour la capture de LIVE Studio)
import { echapper } from '/commun.js';
import { creerHanabi } from '/hanabi.js';
import { creerScene } from '/visa/scene.js';
import { creerArrivee } from '/visa/arrivee.js';
import { MOTS, FORTUNES, motsDans } from '/visa/magie.js';
import { repondre, missionDe, themesDe, CALME, INVITES } from '/visa/repliques.js';
import { personnaliser, decouper, nomDit, direAuChef, EXPLICATION, ANNONCES } from '/visa/personnel.js';
import { PALIERS, GARDE, TENUES, tenueDite, piecesDe } from '/visa/cadeaux.js';
import { creerParoles } from '/visa/paroles.js';
import { PREFECTURES } from '/regions.js';
import { verifier, pseudoPropre, messagePropre } from '/visa/filtre.js';

const PENTE = 35; // l'inclinaison de la vue du Japon
const CAP = -45; // la carte est tournée pour que le Japon soit couché sous l'île, d'Okinawa à Hokkaido
const FILE_MAX = 12;
const SUR_PLACE = 4.4; // s au moins devant le lieu, la carte arrivée (l'annonceuse finit sa phrase ; une seconde de plus sans voix)
const ZOOM_LIEU = 12.1, ORBITE = 34; // la vue du lieu, et de combien elle tourne autour (degrés)
const OR = 10; // un visa sur dix est en or
const REPOS_MOT = 50, REPOS_MAGIE = 5, REPOS_MAGE = 25; // s avant de rejouer le même mot, entre deux mots, pour la même personne
const VOL = 3.1; // s de vol
const ENTRE_DEUX = 8; // passages à attendre avant de revenir au guichet, quand il y a du monde
const MEMO = 'visaJour'; // localStorage, effacé le lendemain : { jour, numero, visas: { clé: { nom, lieu, fois } }, prefs: { n° : voyageurs }, mots trouvés, cachees : photos cachées, suivis : abonnés du jour, pieces : celles des cadeaux, tenues }
const MEMO_BANNIS = 'visaBannis', MEMO_SON = 'visaSon';
const SOURCE = 'visas-du-jour', SOURCE_PREFS = 'visas-prefectures';
const JAPON = [[122.9, 24.0], [146.0, 45.6]];
const BOUTS = [[145.3, 44.35], [141.94, 45.52], [145.82, 43.38], [143.25, 41.93], [140.9, 41.5], [140.87, 35.7], [138.85, 34.6],
  [137.3, 37.5], [135.76, 33.43], [130.66, 30.99], [129.3, 34.6], [128.7, 32.6], [130.5, 30.35], [127.68, 26.1]];
const STREAMERBOT = 'ws://127.0.0.1:8080/';
const EVENEMENTS_YOUTUBE = ['Message', 'SuperChat', 'SuperSticker', 'NewSponsor', 'MembershipGift', 'NewSubscriber'];

const rangEn = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
const TEXTES = {
  en: {
    titre: 'Visa for Japan', consigne: 'Write in the chat why you want to come', compte: (n) => (n > 1 ? `${n} visas today` : `${n} visa today`),
    demande: 'Visa application', prepare: 'Bunbuku is opening the counter…', nom: 'Name', motif: 'Reason', numero: (n) => `no. ${n}`, invite: 'A character from my 3D walk',
    ouvert: 'The counter is open', exemples: 'One word is enough: ramen, cats, castle, my ex…',
    oui: 'APPROVED', non: 'REFUSED', retente: 'Write another reason. The second try always works.',
    visa: (n) => `Visa no. ${n}`, adresse: (a) => `On my map: ${a}, link in bio`, adresseYT: (a) => `On my map: ${a}`,
    route: (nom) => `${nom} is on the way…`,
    deja: (l) => `Already there today: ${l}`,
    arrive: (nom, n) => `${nom} joins the line (${rangEn(n)})`, revient: (nom) => `${nom} tries again`,
    abonne: (nom) => `Thank you for the follow, ${nom}!`, abonneYT: (nom) => `Thank you for subscribing, ${nom}!`, partage: (nom) => `Thank you for sharing, ${nom}!`,
    cadeau: (nom, c) => `Thank you ${nom} for the ${c}!`, likes: (n, b) => `${n} / ${b} likes: fireworks over Japan`,
    fete: (n) => `${n} likes!`, fete2: 'Fireworks over Japan', suivant: (n) => `Next goal: ${n}`, pause: 'Bunbuku is having tea. Back in a minute.',
    chatOk: 'chat connected', chatAttente: 'waiting for TikFinity', chatAttenteYT: 'waiting for Streamer.bot', essai: 'test mode (fake viewers)',
    magie: (nom, mot) => `${nom}: ${mot}`, essaie: 'Type a magic word:', trouves: (n, t) => `${n} / ${t} found today`, defi: (m) => `Someone could write “${m}” in the chat. I say nothing.`,
    or: (n) => `Golden visa no. ${n}`, orAnnonce: 'Every 10th visa is golden', fortune: (rang, nom) => `${rang} for ${nom}`,
    voyageur: (n) => `Traveller ${n}`, nombre: (n) => n.toLocaleString('en-US'),
    attendent: 'Waiting', visas: 'Visas', prefs: (n) => `${n} of 47 prefectures visited today`, vide: 'Nobody has left yet.\nBe the first one today.', prefIci: (p) => `${p} today`,
    astuces: ['Follow: you move up one place', 'Gift (18+): a pass, a costume or Bunbuku’s chair'],
    cadeaux: 'Gifts', pieces: { pass: '1 Rose', tenue: '10 Roses', garde: '99 coins' }, gains: { pass: 'first in line', tenue: 'a costume all day', garde: 'Bunbuku’s chair' }, rang1: '1st',
    somme: '1 Rose = 1 coin. They add up all day.', tarif: 'Gifts (18+), in coins', panneauCadeaux: { pass: 'First in line', tenue: 'A costume', garde: 'Bunbuku’s chair' },
    credits: 'Map', musiques: 'Music',
    bienvenue: (noms, n) => `Welcome, ${noms}${n ? ` +${n}` : ''}!`,
    plusUne: '+1 place in the line', prochain: 'You are already next', credit: 'You will start one place higher', suit: (nom) => `${nom} follows!`,
    merci: (nom) => `Thank you, ${nom}!`,
    pass: 'Skips the line', pass2: 'You are next', passAttente: 'Write your reason: you go first',
    tenue: (q) => `New costume: ${q}`, tenue2: 'For today. Type samurai, ninja, kimono or tengu to change',
    garde: 'Takes Bunbuku’s place', garde2: (n) => `Decides for ${n} travellers: type yes or no`, gardeFin: 'Bunbuku takes his chair back', ouiNon: 'yes or no?', gardeMerci: ['Thank you, {chef}. The chair is still warm.', 'My chair. My stamp. My tea. Thank you, {chef}.'],
  },
  fr: {
    titre: 'Visa pour le Japon', consigne: 'Écris dans le chat pourquoi tu veux venir', compte: (n) => `${n} visa${n > 1 ? 's' : ''} aujourd’hui`,
    demande: 'Demande de visa', prepare: 'Bunbuku ouvre le guichet…', nom: 'Nom', motif: 'Motif', numero: (n) => `n° ${n}`, invite: 'Un personnage de ma balade 3D',
    ouvert: 'Le guichet est ouvert', exemples: 'Un seul mot suffit : ramen, chats, château, mon ex…',
    oui: 'ACCEPTÉ', non: 'REFUSÉ', retente: 'Écris une autre raison. Le deuxième essai passe toujours.',
    visa: (n) => `Visa n° ${n}`, adresse: (a) => `Sur ma carte : ${a}, lien en bio`, adresseYT: (a) => `Sur ma carte : ${a}`,
    route: (nom) => `${nom} est en route…`,
    deja: (l) => `Déjà sur place aujourd’hui : ${l}`,
    arrive: (nom, n) => `${nom} rejoint la file (${n}e)`, revient: (nom) => `${nom} retente sa chance`,
    abonne: (nom) => `Merci pour l’abonnement, ${nom} !`, abonneYT: (nom) => `Merci pour l’abonnement, ${nom} !`, partage: (nom) => `Merci pour le partage, ${nom} !`,
    cadeau: (nom, c) => `Merci ${nom} pour le cadeau : ${c} !`, likes: (n, b) => `${n} / ${b} j’aime : feux d’artifice sur le Japon`,
    fete: (n) => `${n} j’aime !`, fete2: 'Feux d’artifice sur le Japon', suivant: (n) => `Prochain palier : ${n}`, pause: 'Bunbuku boit son thé. De retour dans une minute.',
    chatOk: 'chat branché', chatAttente: 'en attente de TikFinity', chatAttenteYT: 'en attente de Streamer.bot', essai: 'mode essai (faux spectateurs)',
    magie: (nom, mot) => `${nom} : ${mot}`, essaie: 'Écris un mot magique :', trouves: (n, t) => `${n} / ${t} trouvés aujourd’hui`, defi: (m) => `Quelqu’un pourrait écrire « ${m} » dans le chat. Moi, je ne dis rien.`,
    or: (n) => `Visa d’or n° ${n}`, orAnnonce: 'Un visa sur dix est en or', fortune: (rang, nom) => `${rang} pour ${nom}`,
    voyageur: (n) => `Voyageur ${n}`, nombre: (n) => n.toLocaleString('fr-FR'),
    attendent: 'En attente', visas: 'Visas', prefs: (n) => `${n} préfecture${n > 1 ? 's' : ''} sur 47 visitée${n > 1 ? 's' : ''} aujourd’hui`, vide: 'Personne n’est encore parti.\nÀ toi d’ouvrir la route.', prefIci: (p) => `${p} aujourd’hui`,
    astuces: ['Abonne-toi : tu gagnes une place', 'Cadeau (18+) : coupe-file, tenue ou chaise de Bunbuku'],
    cadeaux: 'Cadeaux', pieces: { pass: '1 Rose', tenue: '10 Roses', garde: '99 pièces' }, gains: { pass: 'premier de la file', tenue: 'une tenue du jour', garde: 'chaise de Bunbuku' }, rang1: '1er',
    somme: '1 Rose = 1 pièce. Tout s’additionne.', tarif: 'Cadeaux (18+), en pièces', panneauCadeaux: { pass: 'Premier de la file', tenue: 'Une tenue', garde: 'Chaise de Bunbuku' },
    credits: 'Carte', musiques: 'Musique',
    bienvenue: (noms, n) => `Bienvenue, ${noms}${n ? ` +${n}` : ''} !`,
    plusUne: '+1 place dans la file', prochain: 'Tu es déjà le prochain', credit: 'Tu partiras une place plus haut', suit: (nom) => `${nom} s’abonne !`,
    merci: (nom) => `Merci, ${nom} !`,
    pass: 'Passe devant tout le monde', pass2: 'C’est à toi juste après', passAttente: 'Écris ta raison : tu passes en premier',
    tenue: (q) => `Nouvelle tenue : ${q}`, tenue2: 'Pour la journée. Écris samouraï, ninja, kimono ou tengu pour changer',
    garde: 'Prend la place de Bunbuku', garde2: (n) => `Décide pour ${n} voyageurs : écris oui ou non`, gardeFin: 'Bunbuku reprend sa chaise', ouiNon: 'oui ou non ?', gardeMerci: ['Merci, {chef}. La chaise est encore chaude.', 'Ma chaise. Mon tampon. Mon thé. Merci, {chef}.'],
  },
};

const raccourcir = (s, n = 18) => { const l = [...s]; return l.length > n ? `${l.slice(0, n - 1).join('').trimEnd()}…` : s; };
const borner = (x, a, b) => Math.max(a, Math.min(b, x));
const hasard = (l) => l[Math.floor(Math.random() * l.length)];

/** outils : les mêmes que pour site/live.js (voir app.js, lancerLive). */
export function brancherLive(map, maplibregl, outils) {
  const { enLangue, lieux, infos, photo, video, prefectures, preparerVol, adresse, logo, essai } = outils;
  const parametres = new URLSearchParams(location.search);
  const youtube = parametres.has('youtube');
  const langue = outils.langue() === 'fr' ? 'fr' : 'en';
  const X = TEXTES[langue];

  const lien = document.createElement('link');
  lien.rel = 'stylesheet';
  lien.href = 'live.css'; // (le serveur du PC répond visa.css)
  document.head.append(lien);

  const racine = document.createElement('div');
  racine.className = 'live visa';
  racine.setAttribute('aria-hidden', 'true');
  racine.dataset.phase = 'attente';
  racine.innerHTML = `
    <div class="visa-nuit"></div>
    <div class="live-boite">
      <div class="visa-prefs"></div>
      <div class="visa-poste"><canvas class="visa-scene"></canvas><div class="visa-noms"></div></div>
      <header class="visa-tete">
        <div class="visa-volet">
          <div class="visa-face une">
            ${logo ? `<img class="visa-logo" alt="" src="${echapper(logo)}">` : ''}
            <div class="visa-tete-textes"><b>${echapper(X.titre)}</b><span class="visa-consigne">${echapper(X.consigne)}</span></div>
          </div>
          <div class="visa-face deux"><span class="visa-vignette"></span><div class="visa-tete-textes"><b></b><span></span></div></div>
        </div>
        <div class="visa-comptes"><p><small>${echapper(X.attendent)}</small><b class="rouleau" data-quoi="attente"></b></p><p><small>${echapper(X.visas)}</small><b class="rouleau" data-quoi="visas"></b></p></div>
        <div class="visa-likes" hidden><i></i><span></span></div>
      </header>
      <section class="visa-fiche">
        <p class="visa-fiche-tete"></p>
        <img class="visa-fiche-photo" alt="" referrerpolicy="no-referrer">
        <p class="visa-ligne"><small>${echapper(X.nom)}</small><b class="visa-nom"></b></p>
        <p class="visa-ligne"><small>${echapper(X.motif)}</small><q class="visa-motif"></q></p>
        <p class="visa-retente">${echapper(X.retente)}</p>
        <div class="visa-sceau"><b></b><span></span></div>
      </section>
      <section class="visa-ouvert"><i lang="ja">開</i><b>${echapper(X.ouvert)}</b><span>${echapper(X.exemples)}</span></section>
      <section class="visa-fete"><b></b><span>${echapper(X.fete2)}</span><small></small></section>
      <p class="visa-bulle"><span></span></p>
      <p class="visa-annonce"><i lang="ja">案内</i><span></span></p>
      <svg class="visa-queue" viewBox="0 0 1080 1920"><path/></svg>
      <section class="visa-lieu">
        <p class="visa-lieu-qui"></p>
        <h2 class="visa-lieu-role"></h2>
        <div class="visa-lieu-corps">
          <img class="visa-lieu-photo" alt="">
          <span class="visa-lieu-ja"></span>
          <div class="visa-lieu-textes"><b></b><small></small><p class="visa-lieu-pref"><span></span> <b class="rouleau"></b></p><p class="visa-lieu-fait"></p></div>
        </div>
        <p class="visa-lieu-adresse"></p>
        <small class="visa-lieu-credit"></small>
        <div class="visa-sceau petit"><b>入国許可</b><span>${echapper(X.oui)}</span></div>
      </section>
      <p class="visa-route"></p>
      <section class="visa-banniere"><img alt="" referrerpolicy="no-referrer"><div><b></b><span></span><small></small></div><i lang="ja"></i></section>
      <p class="visa-pause">${echapper(X.pause)}<small class="visa-credits"></small></p>
      ${youtube ? '' : `<section class="visa-cadeaux">
        <h3>${echapper(X.cadeaux)}<small>18+</small></h3>
        ${PALIERS.map((p) => `<p data-palier="${p.id}"><span class="visa-vignette">${p.id === 'pass' ? `<i>${echapper(X.rang1)}</i>` : '<img alt="">'}</span><span><b>${echapper(X.pieces[p.id])}</b>${echapper(X.gains[p.id])}</span></p>`).join('')}
        <small>${echapper(X.somme)}</small>
      </section>`}
      <p class="visa-etat"></p>
    </div>
    <div class="visa-rideau"><b>${echapper(X.titre)}</b><span>${echapper(X.prepare)}</span><small class="visa-credits"></small></div>
    <div class="visa-voile"></div>
    <svg width="0" height="0"><filter id="encre"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="b"/><feDisplacementMap in="SourceGraphic" in2="b" scale="5" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.9"/><feComposite in="d" operator="in"/></filter></svg>`;
  document.body.append(racine);
  const $ = (s) => racine.querySelector(s);
  const phase = (p) => { racine.dataset.phase = p; };

  // ---- La place de l'écran : une colonne 9:16 ; 1 rem = 10 unités de 1/1080, plus simple à écrire en CSS
  let b = { x: 0, y: 0, u: 1 };
  function mesurer() {
    const u = Math.min(innerWidth / 1080, innerHeight / 1920);
    b = { u, x: (innerWidth - 1080 * u) / 2, y: (innerHeight - 1920 * u) / 2 };
    racine.style.setProperty('--x', `${b.x}px`);
    racine.style.setProperty('--y', `${b.y}px`);
    document.documentElement.style.fontSize = `${10 * u}px`;
  }
  mesurer();
  const bande = (y1, y2, gauche = 60, droite = gauche) => ({
    top: b.y + y1 * b.u, bottom: innerHeight - (b.y + y2 * b.u), left: b.x + gauche * b.u, right: b.x + droite * b.u,
  });

  const scene = creerScene($('.visa-scene'));
  lien.addEventListener('load', () => scene.mesurer());

  // ================ La carte
  let vue = null, vueFete = null, vueVieille = false;
  // (le Japon tient dans un petit coin de l'écran, à côté des cadeaux : les limites de la carte publique l'en empêcheraient)
  map.setMaxBounds(null); map.setMinZoom(1.5);
  function cadrerJapon(padding) {
    map.jumpTo({ pitch: PENTE, bearing: CAP, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
    const c = map.cameraForBounds(JAPON, { padding, bearing: CAP, maxZoom: 7 });
    map.jumpTo({ center: c.center, zoom: c.zoom, padding });
    const largeur = innerWidth - padding.left - padding.right, hauteur = innerHeight - padding.top - padding.bottom;
    for (let k = 0; k < 5; k++) {
      const pts = BOUTS.map((p) => map.project(p));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const echelle = Math.min(largeur / (x1 - x0), hauteur / (y1 - y0));
      map.jumpTo({ center: map.unproject([(x0 + x1) / 2, (y0 + y1) / 2]), zoom: Math.min(7, map.getZoom() + Math.log2(echelle) * 0.97) });
    }
    return { center: map.getCenter().toArray(), zoom: map.getZoom(), pitch: PENTE, bearing: CAP, padding };
  }
  function calculerVue() {
    vueFete = cadrerJapon(bande(720, 1180, 30)); // pendant les feux d'artifice, le Japon monte au milieu et l'île descend
    vue = cadrerJapon(bande(1640, 1886, youtube ? 24 : 378, 22)); // (à gauche, la liste des cadeaux ; et le chat de TikTok couvre surtout ce coin-là)
    placerPrefectures();
  }
  addEventListener('resize', () => {
    mesurer();
    scene.mesurer();
    if (vue && !['vol', 'lieu'].includes(racine.dataset.phase)) { calculerVue(); map.jumpTo(vue); } else vueVieille = true;
  });
  let jetonVol = 0;
  function allerAuJapon(duree, ou = null) {
    jetonVol++;
    map.stop();
    if (vueVieille) { calculerVue(); vueVieille = false; }
    map.flyTo({ ...(ou || vue), duration: duree, essential: true });
  }
  const arrivee = (l) => ({ center: [l.lng, l.lat], zoom: ZOOM_LIEU, pitch: 58, bearing: vue.bearing + 30, padding: bande(1020, 1530, 40) });
  function volerVers(l, duree) {
    const jeton = ++jetonVol, a = arrivee(l);
    map.stop();
    map.flyTo({ ...a, duration: VOL * 1000, essential: true });
    map.once('moveend', () => {
      if (jeton === jetonVol) map.easeTo({ bearing: a.bearing + ORBITE, duration: duree * 1000, easing: (x) => x, essential: true });
    });
  }

  // ---- Les drapeaux du jour : un petit drapeau rouge par lieu visité ; celui du moment est dans la main du voyageur (arrivee.js)
  function dessinerDrapeau() {
    const c = document.createElement('canvas');
    c.width = 52; c.height = 76;
    const g = c.getContext('2d');
    g.lineJoin = 'round';
    g.strokeStyle = '#35251a'; g.lineWidth = 5; g.beginPath(); g.moveTo(8, 4); g.lineTo(8, 74); g.stroke();
    g.fillStyle = '#b23a26'; g.lineWidth = 3; g.beginPath(); g.moveTo(9, 6); g.lineTo(48, 19); g.lineTo(9, 33); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f6eedb'; g.beginPath(); g.arc(21, 19, 5.5, 0, 7); g.fill();
    return g.getImageData(0, 0, 52, 76);
  }
  function poserCalque() {
    if (map.getSource(SOURCE)) return;
    if (!map.hasImage('visa-drapeau')) map.addImage('visa-drapeau', dessinerDrapeau(), { pixelRatio: 2 });
    map.addSource(SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: SOURCE, type: 'symbol', source: SOURCE,
      layout: { 'icon-image': 'visa-drapeau', 'icon-anchor': 'bottom-left', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'icon-size': Math.max(0.6, 1.5 * b.u) },
    });
    majDrapeaux();
  }
  // ---- Les préfectures visitées aujourd'hui : teintées sur la carte, avec le nombre de leurs voyageurs dans un rond
  const centres = {}, places = {}; // n° → le milieu de son plus grand morceau, et sa place dans la colonne quand on voit tout le Japon
  let contours = null;
  const lesContours = fetch('data/prefectures.geojson').then((x) => x.json()).then((geo) => {
    contours = geo;
    for (const f of geo.features) {
      let aire = 0;
      for (const [anneau] of f.geometry.coordinates) {
        let a = 0, cx = 0, cy = 0;
        for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
          const k = anneau[j][0] * anneau[i][1] - anneau[i][0] * anneau[j][1];
          a += k; cx += (anneau[j][0] + anneau[i][0]) * k; cy += (anneau[j][1] + anneau[i][1]) * k;
        }
        if (Math.abs(a) > aire) { aire = Math.abs(a); centres[f.properties.code] = [cx / (3 * a), cy / (3 * a)]; }
      }
    }
  }).catch((e) => console.warn('Visa, préfectures :', e));
  function placerPrefectures() {
    for (const [c, p] of Object.entries(centres)) { const q = map.project(p); places[c] = { x: (q.x - b.x) / b.u, y: (q.y - b.y) / b.u }; }
    montrerPrefectures();
  }
  /** Les ronds : ceux de préfectures voisines s'écartent (le Kantō en a sept dans un mouchoir), un trait les relie à leur place. */
  function montrerPrefectures(neuve = null) {
    const l = Object.entries(memo.prefs).filter(([c]) => places[c]).map(([c, n]) => ({ c, n, x: places[c].x, y: places[c].y, x0: places[c].x, y0: places[c].y }));
    for (let tour = 0; tour < 90; tour++) {
      for (const p of l) { p.x += (p.x0 - p.x) * 0.05; p.y += (p.y0 - p.y) * 0.05; }
      for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) {
        const dx = l[i].x - l[j].x || 0.1, dy = l[i].y - l[j].y || 0.1, d = Math.hypot(dx, dy);
        if (d < 41) { const k = (41 - d) / d / 2; l[i].x += dx * k; l[i].y += dy * k; l[j].x -= dx * k; l[j].y -= dy * k; }
      }
      for (const p of l) { p.x = borner(p.x, youtube ? 30 : 396, 1050); p.y = borner(p.y, 1598, 1890); }
    }
    $('.visa-prefs').innerHTML = `<svg viewBox="0 0 1080 1920">${l.filter((p) => Math.hypot(p.x - p.x0, p.y - p.y0) > 20).map((p) => `<path d="M${p.x0.toFixed(0)} ${p.y0.toFixed(0)}L${p.x.toFixed(0)} ${p.y.toFixed(0)}"/>`).join('')}</svg>`
      + l.map((p) => `<b class="${p.c === String(neuve) ? 'neuve' : ''}" style="left:${(p.x / 10).toFixed(2)}rem;top:${(p.y / 10).toFixed(2)}rem">${p.n}</b>`).join('');
    if (map.getSource(SOURCE_PREFS)) for (const [c, n] of Object.entries(memo.prefs)) map.setFeatureState({ source: SOURCE_PREFS, id: Number(c) }, { n });
  }
  function teinterPrefectures() {
    if (!contours || map.getSource(SOURCE_PREFS)) return;
    const n = ['coalesce', ['feature-state', 'n'], 0];
    map.addSource(SOURCE_PREFS, { type: 'geojson', data: contours, promoteId: 'code', maxzoom: 7 });
    map.addLayer({ id: SOURCE_PREFS, type: 'fill', source: SOURCE_PREFS, maxzoom: 8,
      paint: { 'fill-color': '#b8321f', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5.6, ['interpolate', ['linear'], n, 0, 0, 1, 0.42, 6, 0.75], 7.4, 0] } }, map.getLayer('modeles-3d') ? 'modeles-3d' : SOURCE);
  }
  function majDrapeaux() {
    const ids = new Set(Object.values(memo.visas).map((v) => v.lieu));
    map.getSource(SOURCE)?.setData({ type: 'FeatureCollection', features: lieux().filter((l) => ids.has(l.id))
      .map((l) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [l.lng, l.lat] }, properties: {} })) });
  }
  const voyages = creerArrivee(maplibregl, map, scene, () => b.u);
  let cible = null; // le rond rouge au sol, sur le lieu lui-même
  function poser(l, v) {
    oterDrapeau();
    const e = document.createElement('div');
    e.className = 'visa-cible';
    e.innerHTML = '<i></i>';
    cible = new maplibregl.Marker({ element: e, anchor: 'center', opacityWhenCovered: '1' }).setLngLat([l.lng, l.lat]).addTo(map);
    voyages.atterrir(enScene(v), l, {
      cap: arrivee(l).bearing + ORBITE / 2, zoom: ZOOM_LIEU, evite: lieux().filter((x) => x !== l), fanion: `<img alt="" referrerpolicy="no-referrer"><b>${echapper(raccourcir(v.nom, 14))}</b>`, auSol: () => son('drapeau'),
    });
    mettrePhoto(document.querySelector('.visa-fanion img'), v);
  }
  function oterDrapeau() { voyages.oter(); cible?.remove(); cible = null; }

  // ---- Les photos de profil (TikTok, YouTube) : jamais gardées ; la régie peut en cacher une, ou toutes. Qui n'en a pas
  // reçoit le portrait de son personnage.
  const profils = new Map(), cachees = new Set();
  let photosOk = true;
  function photoDe(d) {
    const u = d.user || {}, liste = (x) => (Array.isArray(x) ? x : x?.url || x?.urls || x?.urlList || []);
    return [d.profilePictureUrl, u.profilePictureUrl, d.profileImageUrl, u.profileImageUrl, ...liste(u.profilePicture), ...liste(u.avatarThumb), ...liste(d.profilePicture), ...liste(d.userDetails?.profilePictureUrls)]
      .find((x) => typeof x === 'string' && /^https:\/\/[^\s"'<>]+$/.test(x)) || null;
  }
  const photoPermise = (v) => (photosOk && !v.bete && !cachees.has(v.cle) ? profils.get(v.cle) : null);
  function mettrePhoto(img, v) {
    if (!img) return;
    const vraie = photoPermise(v), dessinee = () => { img.onerror = null; img.src = voyages.portrait(enScene(v)); };
    if (!vraie) { dessinee(); return; }
    img.onerror = () => { profils.delete(v.cle); dessinee(); };
    img.src = vraie;
  }
  /** Une photo cachée disparaît partout, tout de suite. */
  function refairePhotos() {
    for (const [, e] of etiquettes) mettrePhoto(e.querySelector('img'), e.voyageur);
    if (courant) { mettrePhoto($('.visa-fiche-photo'), courant); mettrePhoto(document.querySelector('.visa-fanion img'), courant); }
  }

  // ---- Les photos (comme « Devine le lieu » : celle du tableau, sinon une image de ses vidéos ou de Commons)
  let lesCredits = {};
  const credits = fetch('data/photos-jeu.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((c) => { lesCredits = c; });
  function imageDe(l) {
    const c = lesCredits[video(l)];
    if (photo(l) && !c?.avantTableau) return { src: photo(l), credit: null };
    return c ? { src: `photos/jeu/${video(l)}.jpg`, credit: c.maVideo ? null : c } : null;
  }

  // ================ La mémoire du jour (un rechargement de la page la garde, le lendemain l'efface)
  const VIERGE = { numero: 0, visas: {}, prefs: {}, mots: [], suivis: [], pieces: {}, tenues: {} };
  let memo = { jour: new Date().toLocaleDateString('sv'), ...VIERGE };
  try { const m = JSON.parse(localStorage.getItem(MEMO)); if (m?.jour === memo.jour && m.visas && !essai) memo = { ...VIERGE, ...m }; } catch { /* pas grave */ }
  for (const c of memo.cachees || []) cachees.add(c);
  const garder = () => { if (!essai) try { localStorage.setItem(MEMO, JSON.stringify(memo)); } catch { /* pas grave */ } };
  let bannis = {};
  try { bannis = JSON.parse(localStorage.getItem(MEMO_BANNIS)) || {}; } catch { /* pas grave */ }
  const vus = new Map(); // lieu → visites aujourd'hui : on envoie d'abord où personne n'est allé
  for (const v of Object.values(memo.visas)) vus.set(v.lieu, (vus.get(v.lieu) || 0) + 1);
  const nomPref = (c, L = langue) => PREFECTURES[c]?.[L] || PREFECTURES[c]?.en || '';
  /** Un compteur : chaque chiffre tourne jusqu'au suivant. */
  function rouler(e, n) {
    const t = String(n), chiffres = Array.from({ length: 10 }, (_, i) => i).join('<br>');
    while (e.children.length > t.length) e.firstElementChild.remove();
    while (e.children.length < t.length) { const i = document.createElement('i'); i.innerHTML = `<em>${chiffres}</em>`; i.style.setProperty('--d', 0); e.prepend(i); }
    void e.offsetWidth;
    [...t].forEach((c, k) => e.children[k].style.setProperty('--d', c));
    if (e.dataset.n !== undefined && e.dataset.n !== t) { e.classList.remove('saute'); void e.offsetWidth; e.classList.add('saute'); }
    e.dataset.n = t;
  }
  const totalVisas = () => Object.values(memo.prefs).reduce((a, n) => a + n, 0);
  /** Les deux compteurs du haut, et le grand panneau de bois (ses préfectures tournent par quatre quand il y en a plus). */
  let page = 0;
  function majCompte() {
    rouler($('[data-quoi="attente"]'), file.length);
    rouler($('[data-quoi="visas"]'), totalVisas());
    const l = Object.entries(memo.prefs).sort((a, b2) => b2[1] - a[1] || a[0] - b2[0]).map(([c, n]) => [nomPref(c), n]);
    const pages = Math.max(1, Math.ceil(l.length / 4)), k = page % (pages + (youtube ? 0 : 1));
    // (la dernière page dit ce que donnent les cadeaux : en plein live, le chat de TikTok couvre la liste du bas de l'écran)
    const cadeaux = k === pages;
    scene.panneau({ attente: file.length, titre: X.attendent, sous: cadeaux ? X.tarif : X.prefs(l.length), vide: X.vide, rangs: cadeaux ? PALIERS.map((p) => [X.panneauCadeaux[p.id], p.pieces]) : l.slice(k * 4, k * 4 + 4) });
  }
  setInterval(() => { page++; majCompte(); }, 6500);

  // ================ La file
  const file = []; // { cle, nom, texte, rang (3 cadeau, 2 deuxième essai, 1 une raison, 0 un simple bonjour), retour }
  let courant = null, passages = 0, anonymes = 0;
  const refuses = new Set(), prioritaires = new Set(), avances = new Set(), genereux = new Set(), nouveauxAbonnes = new Set(), passe = new Map(); // clé → n° de son dernier passage
  const alertes = []; // pour la régie : les messages à regarder
  function ranger(v) {
    let i = file.length;
    while (i > 0 && file[i - 1].rang < v.rang) i--;
    file.splice(i, 0, v);
    return i + 1;
  }
  function surChat(cle, pseudo, texte) {
    if (!cle || bannis[cle]) return;
    const avis = verifier(texte);
    if (avis) { alerter(pseudo, texte, avis); return; }
    const s = messagePropre(texte);
    if (garde?.cle === cle && garde.ecoute) { // le donateur derrière le comptoir répond à Bunbuku
      const m = s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      const a = /^\W*(yes|yeah|yep|ya|yass*|y|oui|ouais|ok|okay|si|hai|approved?|accepte?)\b|^👍|^はい/u.test(m) ? 'oui' : /^\W*(no+|nope|nah|n|non|nan|refused?|iie)\b|^👎|^いいえ/u.test(m) ? 'non' : null;
      if (a) { garde.ecoute(a); return; }
    }
    const t = memo.tenues[cle] && tenueDite(s);
    if (t) { changerDeTenue(cle, t); return; }
    if (!s || /^@/.test(s) || (/^[\x00-\x7f]{1,2}$/.test(s) && !/hi|yo/i.test(s))) return;
    surMagie(cle, pseudo, s);
    if (courant?.cle === cle) return;
    const themes = themesDe(s);
    const faible = !themes.length ? s.length < 6 : themes.every((t) => t.id === 'salut' || t.id === 'pays');
    const deja = file.find((v) => v.cle === cle);
    if (deja) { // il a dit bonjour, puis sa raison : la raison remplace le bonjour
      if (!deja.rang && !faible) { file.splice(file.indexOf(deja), 1); deja.texte = s; deja.rang = 1; ranger(deja); montrerFile(); }
      return;
    }
    const retour = refuses.has(cle), cadeau = prioritaires.has(cle);
    if (!retour && !cadeau) {
      if (faible && file.length >= 3) return;
      if (file.length >= FILE_MAX) return;
      if (passe.has(cle) && file.length >= 2 && passages - passe.get(cle) < ENTRE_DEUX) return;
    }
    const nom = nomDe(cle, pseudo);
    const v = { cle, nom, texte: s, retour, rang: cadeau ? 3 : retour ? 2 : faible ? 0 : 1 };
    let n = ranger(v);
    refuses.delete(cle); prioritaires.delete(cle);
    if (avances.delete(cle) && n > 1) { avancer(v); n--; }
    if (cadeau) bandeau(v, 'pass', X.pass, X.pass2);
    else if (retour) afficher({ v, gros: X.revient(raccourcir(nom)), petit: s });
    else if (courant || n > 1) afficher({ v, gros: X.arrive(raccourcir(nom), n + (courant ? 1 : 0)), petit: s });
    montrerFile();
  }
  /** Une place de mieux dans la file (il s'est abonné). */
  function avancer(v) {
    const i = file.indexOf(v);
    if (i < 1) return false;
    [file[i - 1], file[i]] = [file[i], file[i - 1]];
    montrerFile();
    setTimeout(() => { const e = etiquettes.get(v.cle); if (e) { e.classList.add('plus'); setTimeout(() => e.classList.remove('plus'), 2600); } }, 350);
    return true;
  }
  const sansNom = new Map(); // un pseudo qui ne passe pas le filtre : « Traveller 3 », toujours le même
  const connus = new Map(); // le pseudo, en minuscules → sa clé (la régie donne un bonus à quelqu'un en écrivant son nom)
  function nomDe(cle, pseudo) {
    const n = pseudoPropre(pseudo);
    if (n) { connus.set(n.toLowerCase(), cle); if (connus.size > 600) connus.delete(connus.keys().next().value); return n; }
    if (!sansNom.has(cle)) sansNom.set(cle, X.voyageur(++anonymes));
    return sansNom.get(cle);
  }
  function alerter(pseudo, texte, sorte) {
    alertes.unshift({ nom: String(pseudo).slice(0, 40), texte: String(texte).slice(0, 160), sorte, t: Date.now() });
    alertes.length = Math.min(alertes.length, 12);
  }
  const enScene = (v) => ({ cle: v.cle, nom: v.nom, bete: v.bete, ...(memo.tenues[v.cle] ? { tenue: memo.tenues[v.cle] } : {}) });
  // (celui qui tient le comptoir n'est pas dessiné aussi dans la file : sa propre demande attend qu'il ait fini)
  const montrerFile = () => { scene.attendre(file.filter((v) => v.cle !== garde?.cle).map(enScene)); majCompte(); };

  // ---- Au-dessus des têtes : la photo, et le nom dessous
  const etiquettes = new Map();
  (function suivreLesTetes() {
    requestAnimationFrame(suivreLesTetes);
    if (!['guichet', 'guichet-vide', 'calme', 'fete'].includes(racine.dataset.phase)) return;
    const vues = new Set();
    for (const t of scene.tetes()) {
      vues.add(t.cle);
      let e = etiquettes.get(t.cle);
      if (!e) {
        e = document.createElement('span');
        e.innerHTML = '<img alt="" referrerpolicy="no-referrer"><b></b>';
        e.lastElementChild.textContent = t.cle.startsWith('balade-') ? t.nom.split(/[ ,]/)[0] : raccourcir(t.nom, 16);
        e.voyageur = t.v || { cle: t.cle, nom: t.nom, bete: t.bete };
        if (t.barque) e.className = 'mer'; else if (t.chef) e.className = 'chef';
        mettrePhoto(e.firstElementChild, e.voyageur);
        $('.visa-noms').append(e);
        etiquettes.set(t.cle, e);
      }
      e.classList.toggle('ici', !!(t.guichet || t.part)); // (« !! » : avec undefined, toggle inverse à chaque image, et l'étiquette des barques clignotait)
      // (sur le chemin, l'étiquette rapetisse avec la distance)
      const k = t.part ? borner(13.2 / (14.5 - t.z), 0.45, 1) : 1;
      e.style.transform = `translate(${t.x.toFixed(1)}px, ${(t.y - 8 * b.u).toFixed(1)}px) translate(-50%, -100%) scale(${k.toFixed(3)})`;
      e.style.zIndex = t.part ? 1 : t.barque ? 4 : t.guichet ? 3 : 2;
    }
    for (const [c, e] of etiquettes) if (!vues.has(c)) { e.remove(); etiquettes.delete(c); }
  })();

  // ================ Attendre (la pause de la régie arrête le temps ; « passer » saute la suite)
  let enPause = false, saut = 0;
  function attendre(s, sortirSi) {
    const depart = saut;
    return new Promise((ok) => {
      let reste = s, avant = performance.now();
      const id = setInterval(() => {
        const m = performance.now();
        if (!enPause) reste -= (m - avant) / 1000;
        avant = m;
        if (!(reste <= 0 || saut !== depart || (!enPause && sortirSi?.()))) return;
        clearInterval(id);
        ok();
      }, 40);
    });
  }

  // ---- La bulle de Bunbuku : d'un coup, avec sa pointe jusqu'à lui
  let aLire = ''; // ce que l'animateur peut lire à voix haute (régie)
  let tourBulle = 0;
  const lignes = (morceaux) => morceaux.map((m) => m[1]).join('\n'); // (ce qu'on envoie à la voix : une ligne par morceau affiché)
  /** Bunbuku parle : sa bulle s'ouvre avec sa voix (ou ses petits sons), et montre à chaque instant ce qu'il est en train de dire
   *  (le propriétaire : « il faut toujours suivre la voix avec le texte »). Sans voix, tout le texte d'un coup. Répond la durée à
   *  attendre. */
  async function dire(texte, { voix = texte, morceaux = decouper(texte, voix), langue: L = langue, geste = null, plan = 'parle' } = {}) {
    const moi = ++tourBulle, e = $('.visa-bulle'), q = $('.visa-queue');
    const son0 = await paroles.parler(lignes(morceaux), L, () => moi === tourBulle), dit = son0?.duree || 0;
    if (moi !== tourBulle) return 0;
    const mot = e.firstElementChild, ecrire = (t) => {
      mot.textContent = t;
      e.classList.toggle('courte', t.length <= 42); e.classList.toggle('longue', t.length > 118);
      mot.classList.remove('change'); void mot.offsetWidth; mot.classList.add('change');
    };
    ecrire(dit ? morceaux[0][0] : texte);
    if (dit && morceaux.length > 1) {
      let k = 0;
      (function suivre() {
        const t = paroles.ou();
        if (moi !== tourBulle || t === null) return;
        let n = k;
        while (n + 1 < morceaux.length && t >= (son0.debuts[n + 1] ?? Infinity) - 0.05) n++;
        if (n !== k) ecrire(morceaux[k = n][0]);
        if (k + 1 < morceaux.length) requestAnimationFrame(suivre);
      })();
    }
    annonceEcrite(null);
    e.classList.remove('visible'); q.classList.remove('visible');
    void e.offsetWidth;
    e.classList.add('visible'); q.classList.add('visible');
    const bas = (e.offsetTop + e.offsetHeight) / b.u, m = scene.bouche(), x = m.x / b.u - 30, y = m.y / b.u - 14, d = borner(x - 40, 140, 930);
    q.firstElementChild.setAttribute('d', `M ${d - 32} ${bas - 3} C ${d - 20} ${bas + 70} ${x - 22} ${y - 80} ${x} ${y} C ${x + 2} ${y - 80} ${d + 22} ${bas + 70} ${d + 34} ${bas - 3}`);
    const duree = dit ? dit + 0.3 : borner(1.3 + texte.length * 0.058, 3.2, 8);
    scene.voix(dit ? paroles.force : null);
    scene.parler(dit || Math.min(duree - 0.8, texte.length * 0.045));
    if (geste) scene.geste(...geste);
    scene.cadrer(plan);
    if (!dit) son('parole', texte.length);
    aLire = texte;
    return duree;
  }
  const fermerBulle = () => { $('.visa-bulle').classList.remove('visible'); $('.visa-queue').classList.remove('visible'); };
  const taire = () => { tourBulle++; paroles.taire(); scene.parler(0); fermerBulle(); };
  /** Laisser Bunbuku finir sa phrase : sur un PC chargé, le son prend du retard sur l'horloge. */
  const finirSaPhrase = (max = 1.5, sortirSi = null) => attendre(max, () => paroles.quiParle() !== 'bunbuku' || sortirSi?.());
  /** Ce que dit l'annonceuse, écrit pendant qu'elle le dit, à la place de la bulle de Bunbuku (devant un lieu, sa carte le montre déjà). */
  function annonceEcrite(t) {
    const e = $('.visa-annonce'), oui = !!t && racine.dataset.phase !== 'lieu';
    if (oui) { e.lastElementChild.textContent = t; e.classList.toggle('longue', t.length > 40); fermerBulle(); }
    e.classList.toggle('visible', oui);
  }
  /** L'annonceuse : dit les noms comme ils se prononcent, les écrit comme ils s'écrivent. noms : un nom, ou une liste. */
  function annoncer(sorte, noms, o, ...suite) {
    const phrase = (f) => ANNONCES[sorte](Array.isArray(noms) ? noms.map(f) : f(noms), ...suite, langue);
    paroles.annoncer(phrase((n) => nomDit(n, langue)), langue, { ...o, ecrit: phrase((n) => raccourcir(n)) });
  }

  // ================ Un passage au guichet
  let avisRegie = null, reponse = null;
  let retourDeVoyage = false;
  const nomDuLieu = (l, L) => l?.nom[L] || l?.nom.en || '';
  async function passage(v) {
    courant = v;
    avisRegie = null;
    const debut = saut, saute = () => saut !== debut;
    const rythme = () => (file.length > 5 && !paroles.possible() ? 0.75 : 1);
    const presse = v.bete ? () => file.length > 0 : null; // un personnage de la balade s'efface devant un vrai spectateur
    const n = v.bete ? 0 : ++memo.numero, dor = n > 0 && n % OR === 0;
    const f = $('.visa-fiche');
    const finir = () => {
      if (saute()) scene.sortir(false);
      partant = false;
      taire();
      passages++;
      if (!v.bete) passe.set(v.cle, passages);
      courant = null; reponse = null; aLire = '';
      if (garde && !v.bete && --garde.reste <= 0) finDeGarde = true;
    };
    taire();
    f.classList.remove('tamponnee', 'refusee');
    f.classList.toggle('or', dor);
    f.querySelector('.visa-fiche-tete').textContent = v.bete ? X.invite : dor ? X.or(n) : `${X.demande} ${X.numero(n)}`;
    mettrePhoto(f.querySelector('.visa-fiche-photo'), v);
    if (dor) afficher({ kanji: '金', gros: X.orAnnonce, petit: X.or(n), rang: 2 });
    if (!v.bete) annoncer('guichet', v.nom, { rang: 2, perime: 2.5 });
    f.querySelector('.visa-nom').textContent = raccourcir(v.nom, 24);
    f.querySelector('.visa-motif').textContent = v.texte;
    phase('guichet');
    scene.montrer(true);
    scene.appeler(enScene(v));
    scene.cadrer(retourDeVoyage ? 'panneau' : 'large'); // (au retour d'un voyage, on voit d'abord les compteurs bouger)
    retourDeVoyage = false;
    montrerFile();

    const choisir = () => {
      const r = v.invite
        ? { ok: avisRegie ? avisRegie === 'oui' : !v.invite.non, texte: v.invite.rep[langue], langue, lieu: lieux().find((l) => l.id === v.invite.lieu) || null }
        : repondre(v.texte, { langue, lieux: lieux(), vus, retour: v.retour, avis: avisRegie || (dor ? 'oui' : null) });
      if (r.ok && !r.lieu) r.lieu = hasard(lieux());
      if (v.bete) return { ...r, morceaux: decouper(r.texte) };
      const L = r.langue, l = r.lieu, c = l?.prefecture, avant = memo.visas[v.cle];
      const p = personnaliser(r, {
        nom: raccourcir(v.nom, 16), texte: v.texte, numero: n, visite: (avant?.fois || 0) + 1, avant: avant && nomDuLieu(lieux().find((x) => x.id === avant.lieu), L), tenue: memo.tenues[v.cle], cadeau: genereux.has(v.cle),
        abonne: nouveauxAbonnes.has(v.cle), garde: garde?.cle === v.cle, retour: v.retour, file: file.length, presse: file.length > 3,
        pref: c && nomPref(c, L), rang: (memo.prefs[c] || 0) + 1, total: Object.keys(memo.prefs).length + (c && !memo.prefs[c] ? 1 : 0), lieu: nomDuLieu(l, L),
      });
      return { ...r, texte: p.texte, morceaux: p.morceaux };
    };
    const parler = (r, geste) => dire(r.texte, { morceaux: r.morceaux, langue: r.langue, geste });
    // (sa réponse est choisie pendant qu'il s'avance : la voix, la photo et le vol se préparent, et Bunbuku répond aussitôt)
    reponse = choisir();
    paroles.preparer(lignes(reponse.morceaux), reponse.langue);
    if (reponse.ok) {
      preparerVol?.({ ...vue }, arrivee(reponse.lieu)).catch(() => {});
      const i = imageDe(reponse.lieu);
      if (i) { const x = new Image(); x.src = i.src; x.decode?.().catch(() => {}); }
    }
    await attendre(0.8);
    if (saute()) return finir();
    son('sonnette');
    scene.saluer();
    scene.geste('lit');
    await attendre(borner(0.6 + v.texte.length * 0.022, 0.9, 2) * rythme());
    if (saute()) return finir();

    const decideur = garde && garde.cle !== v.cle && !dor && !v.retour && !v.bete;
    // (il lève son tampon pendant ses derniers mots : plus d'une seconde de gagnée à chaque passage)
    const parole = await parler(reponse, reponse.ok ? [hasard(['montre', 'pense', 'oui', 'rit'])] : ['pense', 'non']);
    await attendre((parole - (decideur ? 0 : Math.min(1.7, parole * 0.24))) * rythme(), () => avisRegie);
    if (saute()) return finir();
    if (avisRegie && (avisRegie === 'oui') !== reponse.ok) { // l'animateur a décidé autrement : Bunbuku change d'avis
      reponse = choisir();
      await attendre(await parler(reponse, ['oh']) * rythme());
      await finirSaPhrase();
      if (saute()) return finir();
    }
    // un donateur a pris la place de Bunbuku : c'est lui qui décide (pas pour un visa d'or, ni pour un deuxième essai : ils passent toujours)
    if (decideur && garde && !avisRegie) {
      const chef = raccourcir(garde.nom, 14), bulle = (quoi) => { const p = direAuChef(quoi, chef, langue); return dire(p.texte, { voix: p.voix, geste: [quoi === 'non' ? 'non' : 'oui'] }); };
      let avis = null;
      garde.ecoute = (a) => { avis = a; };
      $('.visa-noms').classList.add('demande');
      const d = await bulle('demande');
      await attendre(d + 7, () => avis || avisRegie);
      $('.visa-noms').classList.remove('demande');
      if (garde) garde.ecoute = null;
      if (saute()) return finir();
      await attendre(await bulle(avis || 'tait') * 0.95);
      await finirSaPhrase();
      if (saute()) return finir();
      if (avis) reponse = { ...reponse, ok: avis === 'oui', lieu: reponse.lieu || hasard(lieux()) };
    }

    f.querySelector('.visa-sceau b').textContent = reponse.ok ? '入国許可' : '不許可';
    f.querySelector('.visa-sceau span').textContent = reponse.ok ? X.oui : X.non;
    f.classList.toggle('refusee', !reponse.ok);
    const ok = reponse.ok;
    await attendre(4.5, () => !scene.magie.occupee()); // (un mot magique est à l'écran : il finit d'abord)
    if (saute()) return finir();
    partant = ok;
    scene.cadrer('tampon');
    scene.tamponner(() => {
      f.classList.add('tamponnee');
      scene.coupDeZoom();
      son(ok ? 'accepte' : 'refuse');
      if (ok) { scene.accepter(); scene.ouvrir(); son('porte'); if (dor) scene.magie.petit('or'); scene.geste('rit'); scene.reagir('rire', v.cle); } else { scene.geste('non'); scene.reagir('oh', v.cle); }
    });
    await attendre(1.15);
    if (saute()) return finir();

    if (!ok) {
      if (!v.bete) refuses.add(v.cle);
      await finirSaPhrase();
      taire();
      await attendre(1.5 * rythme());
      scene.sortir(false);
      scene.cadrer('large');
      await attendre(0.6);
      return finir();
    }
    // la porte est ouverte : il monte le chemin jusqu'au torii, et la carte prend la suite
    scene.cadrer('depart');
    const monte = scene.sortir(true, file.length > 3 ? 1.45 : 1.2);
    const parti = performance.now();
    await attendre(0.5);
    await finirSaPhrase();
    taire();
    voyages.preparer(enScene(v));
    await attendre(Math.max(0.2, monte - (performance.now() - parti) / 1000));
    if (saute()) return finir();
    await emmener(v, reponse, n, presse);
    return finir();
  }

  /** Le voyage : la carte vole au lieu, le voyageur se pose à côté avec son drapeau, la carte du lieu et son métier s'affichent. */
  async function emmener(v, r, n, presse) {
    const l = r.lieu, image = imageDe(l), m = missionDe(l, r.langue), e = $('.visa-lieu'), dor = n > 0 && n % OR === 0;
    e.classList.toggle('or', dor);
    e.querySelector('.visa-lieu-qui').innerHTML = `${n ? `${echapper(dor ? X.or(n) : X.visa(n))} · ` : ''}<b>${echapper(raccourcir(v.nom, 24))}</b>`;
    e.querySelector('.visa-lieu-role').textContent = m.role;
    const ph = e.querySelector('.visa-lieu-photo');
    ph.hidden = !image;
    ph.onerror = () => { ph.hidden = true; };
    if (image) ph.src = image.src;
    e.querySelector('.visa-lieu-ja').textContent = l.nom.ja || '';
    e.querySelector('.visa-lieu-ja').hidden = !l.nom.ja;
    e.querySelector('.visa-lieu-textes b').textContent = enLangue(l.nom);
    e.querySelector('.visa-lieu-textes small').textContent = infos(l);
    const avant = Object.entries(memo.visas).filter(([c, x]) => x.lieu === l.id && c !== v.cle).map(([, x]) => raccourcir(x.nom, 14)).slice(-2);
    e.querySelector('.visa-lieu-fait').textContent = m.fait || (avant.length ? X.deja(avant.join(', ')) : '');
    e.querySelector('.visa-lieu-adresse').textContent = X[youtube ? 'adresseYT' : 'adresse'](adresse);
    e.querySelector('.visa-lieu-credit').textContent = image?.credit ? `Photo : ${image.credit.auteur} (${image.credit.licence})` : '';
    const c = l.prefecture, ici = e.querySelector('.visa-lieu-pref');
    ici.hidden = !n || !c;
    if (c) { ici.firstElementChild.textContent = X.prefIci(nomPref(c)); rouler(ici.lastElementChild, memo.prefs[c] || 0); delete ici.lastElementChild.dataset.n; }
    $('.visa-route').textContent = X.route(raccourcir(v.nom, 20));
    phase('vol');
    aLire = `${v.nom}: ${m.role}. ${m.fait}`;
    scene.montrer(false); // (l'île s'envole comme une image : la carte graphique ne dessine que la carte, et le départ reste fluide)
    volerVers(l, SUR_PLACE + 5);
    await attendre(VOL - 0.85); // (la carte est presque posée : avant, le parachute tombait pendant qu'elle zoomait encore, et ça semblait saccader)
    poser(l, v);
    await attendre(0.65);
    l.el?.classList.add('actif');
    phase('lieu');
    if (n) annoncer('arrive', v.nom, { rang: 2, perime: 4 }, nomDuLieu(l, langue), m.fait || '');
    const tot = performance.now() + 3000; // (un personnage de la balade laisse au moins voir le lieu)
    if (n) {
      memo.visas[v.cle] = { nom: v.nom, lieu: l.id, fois: (memo.visas[v.cle]?.fois || 0) + 1 };
      vus.set(l.id, (vus.get(l.id) || 0) + 1);
      if (c) { memo.prefs[c] = (memo.prefs[c] || 0) + 1; setTimeout(() => { rouler(ici.lastElementChild, memo.prefs[c]); ici.lastElementChild.classList.add('saute'); rouler($('[data-quoi="visas"]'), totalVisas()); }, 800); }
      genereux.delete(v.cle); nouveauxAbonnes.delete(v.cle);
      garder();
    }
    const assez = performance.now() + (0.9 + SUR_PLACE + (paroles.possible() ? 0 : 1)) * (file.length > 3 ? 0.85 : 1) * 1000;
    await attendre(9, () => (performance.now() > assez && paroles.quiParle() !== 'annonceuse') || (presse && performance.now() > tot && presse()));
    l.el?.classList.remove('actif');
    oterDrapeau();
    majDrapeaux(); // (son petit drapeau reste sur le Japon toute la journée)
    montrerPrefectures(n ? c : null);
    retourDeVoyage = n > 0;
    scene.montrer(true);
    allerAuJapon(2200);
  }

  // ---- Personne au guichet : Bunbuku marmonne ; une fois sur deux, un personnage de la balade se présente
  const tas = { calme: [], invites: [] };
  const piocher = (quoi, liste) => { if (!tas[quoi].length) tas[quoi] = [...liste].sort(() => Math.random() - 0.5); return tas[quoi].pop(); };
  let creux = 0, expliquerDu = false;
  async function calme() {
    const autre = () => file.length > 0 || fetesDues > 0 || gardesDues.length > 0 || finDeGarde, quelquun = () => autre() || expliquerDu;
    phase('calme');
    scene.montrer(true);
    scene.cadrer('large');
    montrerFile();
    panneauOuvert('開', X.ouvert, X.exemples);
    await attendre(1.4, quelquun);
    if (autre()) return;
    const tour = creux++ % 3;
    if (expliquerDu || tour === 0) {
      expliquerDu = false;
      await expliquer(autre);
      return;
    }
    if (tour === 1) {
      const secrets = MOTS.filter((m) => !memo.mots.includes(m.id));
      await attendre(await dire(secrets.length && Math.random() < 0.4 ? X.defi(hasard(secrets).mot[langue]) : piocher('calme', CALME[langue]), { geste: [hasard(['pense', 'rit', 'oui'])] }) + 1, quelquun);
      await finirSaPhrase(1.5, autre);
      taire();
      aLire = '';
      scene.cadrer('large');
      await attendre(4, quelquun);
      return;
    }
    const i = piocher('invites', INVITES);
    await passage({ cle: `balade-${i.bete}`, nom: i.nom[langue], texte: i.dit[langue], bete: i.bete, invite: i, retour: false, rang: 0 });
  }
  function panneauOuvert(kanji, titre, texte = '') {
    const e = $('.visa-ouvert');
    e.classList.remove('change'); void e.offsetWidth; e.classList.add('change');
    e.querySelector('i').textContent = kanji;
    e.querySelector('b').textContent = titre;
    e.querySelector('span').textContent = texte;
  }
  /** Bunbuku explique le jeu, pas à pas (personnel.js) ; le premier message du chat l'arrête net. */
  async function expliquer(stop) {
    for (const p of EXPLICATION) paroles.preparer(lignes(decouper(p[langue].dit)), langue, true);
    const ici = () => racine.dataset.phase === 'calme' && !stop();
    for (const p of EXPLICATION) {
      if (stop()) break;
      const d = await dire(p[langue].dit, { geste: p.geste, plan: p.plan });
      panneauOuvert(p.kanji, p[langue].titre);
      son('page');
      if (p.fait === 'tampon') setTimeout(() => { if (ici()) scene.tamponner(() => { son('choc'); scene.coupDeZoom(); }); }, d * 520);
      else if (p.fait === 'carte') racine.classList.add('montre-carte');
      else if (p.fait === 'bonus') { petitEffet('grue', 2); setTimeout(() => { if (ici()) petitEffet('koban', 3); }, d * 550); }
      await attendre(d + 0.2, stop);
      await finirSaPhrase(2, stop);
      racine.classList.remove('montre-carte');
    }
    taire();
    aLire = '';
    scene.cadrer('large');
    if (stop()) return;
    panneauOuvert('開', X.ouvert, X.exemples);
    await attendre(6, stop);
  }

  // ---- Les « j'aime » : un palier atteint, et la nuit tombe sur le Japon pour les feux d'artifice
  let likes = null, palier = Number(parametres.get('likes')) || 500, fetesDues = 0, palierAtteint = 0;
  const suivantPalier = (n) => Math.max(n + 100, Math.round((n * 1.5) / 100) * 100);
  function surLikes(d) {
    const total = Number(d.totalLikeCount) || 0, plus = Number(d.likeCount) || 1, premier = likes === null;
    likes = Math.max(total, (likes || 0) + (total ? 0 : plus));
    if (premier && total > plus * 3) while (palier <= likes) palier = suivantPalier(palier); // la page s'ouvre en plein live
    while (likes >= palier) { fetesDues = 1; palierAtteint = palier; palier = suivantPalier(palier); }
    majLikes();
  }
  function majLikes() {
    const e = $('.visa-likes');
    e.hidden = youtube || likes === null;
    e.firstElementChild.style.width = `${borner(((likes || 0) / palier) * 100, 0, 100)}%`;
    e.lastElementChild.textContent = X.likes(X.nombre(likes || 0), X.nombre(palier));
  }
  async function fete() {
    await attendre(6, () => !scene.magie.occupee());
    fetesDues = 0;
    taire();
    $('.visa-fete b').textContent = X.fete(X.nombre(palierAtteint));
    $('.visa-fete small').textContent = X.suivant(X.nombre(palier));
    phase('fete');
    scene.montrer(true);
    const toiles = [creerHanabi(), creerHanabi(), creerHanabi()]; // trois artificiers : le ciel ne reste jamais vide
    $('.visa-nuit').replaceChildren(...toiles);
    allerAuJapon(1800, vueFete);
    scene.fete(10);
    scene.nuit(true);
    scene.cadrer('large');
    son('fete');
    const annonce = ANNONCES.fete(X.nombre(palierAtteint), langue);
    paroles.annoncer(annonce, langue, { rang: 3, perime: 4, ecrit: annonce });
    const tirs = setInterval(() => son('feu'), 900);
    await attendre(10);
    clearInterval(tirs);
    scene.nuit(false);
    phase(file.length ? 'guichet-vide' : 'calme');
    allerAuJapon(1600);
    await attendre(0.9);
    setTimeout(() => toiles.forEach((e) => e.remove()), 900);
  }

  // ---- La liste des cadeaux, en bas à gauche, à la place des crédits : les quatre tenues défilent, puis la tête de Bunbuku
  {
    const image = (id) => $(`[data-palier="${id}"] img`);
    let k = 0;
    const tourner = () => { if (image('tenue')) image('tenue').src = voyages.portrait({ cle: 'vitrine', nom: '', tenue: Object.keys(TENUES)[k++ % 4] }); };
    if (image('garde')) image('garde').src = voyages.portrait({ cle: 'bunbuku', nom: '', bete: 'bunbuku' });
    tourner(); setInterval(tourner, 3400);
  }

  // ---- Le volet du haut : le titre se retourne, comme le tableau d'une gare, et montre qui arrive, qui s'abonne, quel mot vient
  // d'être écrit ; une chose à la fois, les plus importantes d'abord
  const volets = [];
  let voletEnCours = false;
  function afficher({ v = null, kanji = '', gros, petit = '', duree = 2000, rang: rg = 0 }) {
    if (rg < 1 && volets.length > 2) return;
    let i = volets.length;
    while (i > 0 && volets[i - 1].rg < rg) i--;
    volets.splice(i, 0, { v, kanji, gros, petit, duree, rg, t: maintenant() });
    volets.length = Math.min(volets.length, 6);
    if (!voletEnCours) voletSuivant();
  }
  function voletSuivant() {
    let a = volets.shift();
    while (a && a.rg < 1 && maintenant() - a.t > 6) a = volets.shift(); // (« rejoint la file » trop vieux : il n'y est peut-être plus)
    const e = $('.visa-volet'), deux = $('.visa-face.deux');
    voletEnCours = !!a;
    if (!a) return;
    const vignette = deux.querySelector('.visa-vignette'), img = document.createElement('img');
    if (a.kanji) vignette.innerHTML = `<i lang="ja"${[...a.kanji].length > 1 ? ' class="deux-signes"' : ''}>${echapper(a.kanji)}</i>`;
    else { img.alt = ''; img.referrerPolicy = 'no-referrer'; vignette.replaceChildren(img); mettrePhoto(img, a.v); }
    deux.querySelector('b').textContent = a.gros;
    deux.querySelector('.visa-tete-textes span').textContent = a.petit;
    deux.querySelector('b').classList.toggle('long', a.gros.length > 21);
    e.classList.add('retourne');
    if (a.rg) son('merci');
    setTimeout(() => {
      const encore = volets.length > 0;
      e.classList.toggle('vite', encore);
      e.classList.remove('retourne');
      setTimeout(() => { e.classList.remove('vite'); voletSuivant(); }, encore ? 200 : 380);
    }, a.duree);
  }
  // le bandeau rouge, en grand au milieu de l'écran : quelqu'un vient d'utiliser un bonus
  const bandeaux = [];
  let bandeauEnCours = false;
  function bandeau(v, sorte, gros, petit, kanji = PALIERS.find((p) => p.id === sorte).kanji) {
    bandeaux.push({ v, sorte, gros, petit, kanji });
    if (bandeaux.length > 5) bandeaux.shift();
    if (!bandeauEnCours) bandeauSuivant();
  }
  function bandeauSuivant() {
    const a = bandeaux.shift(), e = $('.visa-banniere');
    bandeauEnCours = !!a;
    if (!a) return;
    mettrePhoto(e.querySelector('img'), a.v);
    e.querySelector('b').textContent = raccourcir(a.v.nom, 16);
    e.querySelector('span').textContent = a.gros;
    e.querySelector('small').textContent = a.petit;
    e.querySelector('i').textContent = a.kanji;
    e.dataset.sorte = a.sorte;
    e.classList.remove('sort'); e.classList.add('visible');
    son('bandeau');
    scene.reagir('saut');
    annoncer(a.sorte, a.v.nom, { rang: 3, perime: 12 }, ...(a.sorte === 'tenue' ? [TENUES[memo.tenues[a.v.cle]]?.nom[langue] || ''] : []));
    setTimeout(() => { e.classList.add('sort'); setTimeout(() => { e.classList.remove('visible', 'sort'); setTimeout(bandeauSuivant, 250); }, 420); }, 3600);
  }

  // ---- Ceux qui arrivent sur le live : leur nom en haut, la voix de la gare, et une barque qui passe devant l'île
  const venus = new Set(), nouveaux = [];
  let dernierAccueil = -1e9;
  function surArrivee(cle, pseudo) {
    if (venus.has(cle)) return;
    venus.add(cle);
    nouveaux.push({ cle, nom: nomDe(cle, pseudo) });
    if (nouveaux.length > 60) nouveaux.shift();
  }
  // L'écran salue tout de suite ; la voix, elle, attend un vrai silence et regroupe ceux qui sont arrivés entre-temps
  const aSaluer = [];
  let dernierSalut = -1e9;
  setInterval(() => {
    const t = maintenant();
    while (aSaluer.length && t - aSaluer[0].t > 40) aSaluer.shift();
    if (!aSaluer.length || enPause || paroles.silence() < 2.5 || t - dernierSalut < 10) return;
    dernierSalut = t;
    annoncer('bienvenue', aSaluer.splice(0).map((v) => v.nom), { rang: 1, perime: 4 });
  }, 300);
  setInterval(() => {
    const t = maintenant();
    if (!nouveaux.length || enPause || t - dernierAccueil < (nouveaux.length > 1 ? 2.6 : 1.2)) return;
    dernierAccueil = t;
    const l = nouveaux.splice(0), noms = l.slice(0, 2).map((v) => raccourcir(v.nom, l.length > 1 ? 11 : 16));
    afficher({ v: l[0], gros: X.bienvenue(noms.join(', '), l.length - noms.length), petit: X.consigne, duree: 2400 });
    for (const v of l) aSaluer.push({ nom: v.nom, t });
    if (['guichet', 'guichet-vide', 'calme'].includes(racine.dataset.phase)) { l.slice(0, 3).forEach((v, i) => setTimeout(() => scene.bateau(enScene(v)), i * 700)); son('barque'); }
  }, 400);

  // ---- S'abonner : une place de mieux, une fois par jour et par personne
  function surAbonne(cle, pseudo) {
    const v = { cle, nom: nomDe(cle, pseudo) }, nom = raccourcir(v.nom, 16);
    petitEffet('grue', 3);
    if (memo.suivis.includes(cle)) return;
    memo.suivis.push(cle); garder();
    nouveauxAbonnes.add(cle);
    const ici = file.find((x) => x.cle === cle), monte = !!ici && avancer(ici);
    if (!ici && courant?.cle !== cle) avances.add(cle);
    afficher({ v, gros: X.suit(nom), petit: monte ? X.plusUne : ici ? X.prochain : courant?.cle === cle ? X.abonne(nom) : X.credit, rang: 2, duree: 3200 });
    annoncer('abonne', v.nom, { rang: 2, perime: 9 }, monte);
  }

  // ---- Les cadeaux TikTok : leurs pièces s'additionnent dans la journée (cadeaux.js)
  let garde = null, finDeGarde = false;
  const gardesDues = [], ordreTenues = Object.keys(TENUES);
  function surCadeau(cle, pseudo, d) {
    const v = { cle, nom: nomDe(cle, pseudo) }, g = d.giftDetails || {}, n = Number(d.repeatCount) || 1;
    const quoi = messagePropre(d.giftName || g.giftName || d.extendedGiftInfo?.name || 'gift'), sur = verifier(quoi) ? 'gift' : quoi;
    const avant = memo.pieces[cle] || 0, total = avant + piecesDe(d), seuil = (id) => PALIERS.find((p) => p.id === id).pieces;
    memo.pieces[cle] = total; garder();
    genereux.add(cle);
    petitEffet('koban', n);
    const tenue = avant < seuil('tenue') && total >= seuil('tenue');
    // le coupe-file : tout de suite s'il est dans la file, sinon dès qu'il écrit sa raison
    const ici = file.find((x) => x.cle === cle), devant = ici && file.indexOf(ici) === 0;
    if (ici) { file.splice(file.indexOf(ici), 1); ici.rang = 3; ranger(ici); montrerFile(); } else if (courant?.cle !== cle) prioritaires.add(cle);
    afficher({ v, gros: X.merci(raccourcir(v.nom, 14)), petit: `${n > 1 ? `${sur} ×${n}` : sur}${ici || courant?.cle === cle ? '' : `. ${X.passAttente}`}`, rang: 2, duree: 3000 });
    if (tenue) changerDeTenue(cle, ordreTenues[Object.keys(memo.tenues).length % ordreTenues.length], v);
    if (Math.floor(total / seuil('garde')) > Math.floor(avant / seuil('garde'))) { if (!gardesDues.some((x) => x.cle === cle)) gardesDues.push(v); } else if (ici && !devant && !tenue) bandeau(v, 'pass', X.pass, X.pass2);
  }
  function changerDeTenue(cle, id, v = { cle, nom: file.find((x) => x.cle === cle)?.nom || (courant?.cle === cle ? courant.nom : null) || memo.visas[cle]?.nom || nomDe(cle, cle) }) {
    if (memo.tenues[cle] === id) return;
    memo.tenues[cle] = id; garder();
    scene.rhabiller(enScene(v));
    const e = etiquettes.get(cle);
    if (e) mettrePhoto(e.querySelector('img'), v);
    bandeau(v, 'tenue', X.tenue(TENUES[id].nom[langue]), X.tenue2, TENUES[id].kanji);
  }
  /** Entre deux passages : un donateur s'assoit à la place de Bunbuku, ou la lui rend. */
  async function tournerLaChaise() {
    if (finDeGarde && garde) {
      const ancien = garde;
      garde = null;
      scene.garde(null); son('pouf');
      montrerFile();
      afficher({ kanji: '狸', gros: X.gardeFin, petit: X.merci(raccourcir(ancien.nom, 14)), rang: 1 });
      phase(file.length ? 'guichet-vide' : 'calme');
      const t = hasard(X.gardeMerci);
      await attendre(await dire(t.replace('{chef}', raccourcir(ancien.nom, 14)), { voix: t.replace('{chef}', nomDit(ancien.nom, langue)), geste: ['rit'] }));
      await finirSaPhrase();
      taire();
    }
    finDeGarde = false;
    if (!garde && gardesDues.length) {
      const v = gardesDues.shift();
      garde = { ...v, reste: GARDE, ecoute: null };
      phase(file.length ? 'guichet-vide' : 'calme');
      scene.cadrer('parle');
      bandeau(v, 'garde', X.garde, X.garde2(GARDE));
      await attendre(0.7);
      scene.garde(enScene(v)); son('pouf');
      montrerFile();
      scene.geste('oh');
      await attendre(3.4);
    }
  }

  // ---- Les mots magiques (magie.js) : un à la fois, seulement quand on voit le poste de contrôle et que personne n'est en train de partir
  const magies = [], joues = new Map(), mages = new Map(), dus = [];
  let partant = false, finMagie = 0;
  const maintenant = () => performance.now() / 1000;
  const posteVisible = () => ['guichet', 'guichet-vide', 'calme'].includes(racine.dataset.phase) && !partant && !enPause;
  function surMagie(cle, pseudo, texte) {
    const t = maintenant();
    if (magies.length >= 3 || t - (mages.get(cle) ?? -1e9) < REPOS_MAGE) return;
    const m = motsDans(texte).find((x) => !magies.some((y) => y.mot === x) && t - (joues.get(x.id) ?? -1e9) > REPOS_MOT);
    if (!m) return;
    mages.set(cle, t);
    magies.push({ mot: m, nom: nomDe(cle, pseudo) });
  }
  function jouerMagie({ mot, nom }) {
    const duree = scene.magie.jouer(mot.id);
    joues.set(mot.id, maintenant());
    finMagie = maintenant() + duree;
    if (!memo.mots.includes(mot.id)) { memo.mots.push(mot.id); garder(); }
    const qui = raccourcir(nom, 18);
    if (mot.id === 'daruma') {
      const f = hasard(FORTUNES);
      afficher({ kanji: f.ja, gros: X.fortune(f[langue], qui), petit: f.dit[langue], duree: 5200, rang: 3 });
    } else afficher({ kanji: mot.kanji, gros: X.magie(qui, mot.mot[langue]), petit: mot.dit[langue], duree: 3800, rang: 3 });
    scene.geste(hasard(['oh', 'rit']));
    son(`magie-${mot.id}`);
  }
  /** Les koban d'un cadeau, la grue d'un abonnement : tout de suite si l'on voit le poste, sinon au retour de la carte. */
  function petitEffet(sorte, n = 1) {
    if (posteVisible()) { scene.magie.petit(sorte, n); son(sorte); } else if (dus.length < 4) dus.push([sorte, n]);
  }
  setInterval(() => {
    if (!posteVisible()) return;
    if (dus.length) { const [q, n] = dus.shift(); scene.magie.petit(q, n); son(q); }
    if (magies.length && !scene.magie.occupee() && maintenant() - finMagie > REPOS_MAGIE) jouerMagie(magies.shift());
  }, 300);
  scene.quandChoc(() => son('choc'));
  // la consigne du haut change : pourquoi venir, trois mots magiques à essayer (d'abord ceux que personne n'a encore écrits), ce
  // que donnent un abonnement et un cadeau
  let tourMots = 0, tourConsigne = 0;
  function montrerMots() {
    const reste = MOTS.filter((m) => !memo.mots.includes(m.id)), l = reste.length >= 3 ? reste : MOTS, i = (tourMots * 3) % l.length;
    const lignes = [echapper(X.consigne), `${echapper(X.essaie)} <em>${[0, 1, 2].map((k) => echapper(l[(i + k) % l.length].mot[langue])).join(', ')}</em>`, echapper(X.consigne), echapper(X.astuces[tourMots % 2])];
    const e = $('.visa-consigne');
    e.innerHTML = lignes[tourConsigne % 4];
    e.classList.remove('change'); void e.offsetWidth; e.classList.add('change');
    if (tourConsigne++ % 4 === 3) tourMots++;
  }
  montrerMots();
  setInterval(() => { if (!$('.visa-volet').classList.contains('retourne')) montrerMots(); }, 6000);

  // ================ Les événements (TikFinity, au format de TikTok-Live-Connector ; Streamer.bot pour YouTube)
  function evenement(sorte, d = {}) {
    const u = d.user || {};
    const cle = String(d.uniqueId || u.uniqueId || d.userId || u.userId || '');
    const pseudo = String(d.nickname || u.nickname || d.uniqueId || u.uniqueId || '');
    const qui = pseudoPropre(pseudo) ? pseudo : cle;
    if (bannis[cle]) return;
    const photo2 = cle && photoDe(d);
    if (photo2) { if (profils.size > 500) profils.delete(profils.keys().next().value); profils.set(cle, photo2); }
    if (sorte === 'chat') { venus.add(cle); surChat(cle, qui, d.comment); }
    else if (sorte === 'like') surLikes(d);
    else if (!cle) return;
    else if (sorte === 'member' || sorte === 'join') surArrivee(cle, qui);
    else if (sorte === 'follow' || sorte === 'subscribe') surAbonne(cle, qui);
    else if (sorte === 'share') { const v = { cle, nom: nomDe(cle, qui) }; afficher({ v, gros: X.merci(raccourcir(v.nom, 14)), petit: X.partage(raccourcir(v.nom, 14)), rang: 1 }); petitEffet('grue', 1); }
    else if (sorte === 'gift') {
      if ((d.giftType ?? d.giftDetails?.giftType) === 1 && d.repeatEnd === false) return; // une série de roses : on attend la fin
      surCadeau(cle, qui, d);
    }
  }
  function evenementYouTube(type, d) {
    const u = d.user || {};
    const nom = String(u.name || d.userName || d.displayName || '?');
    const p = { uniqueId: String(u.id || d.userId || nom), nickname: nom, profilePictureUrl: photoDe(d) };
    if (type === 'Message') evenement('chat', { ...p, comment: d.message ?? d.text ?? '' });
    else if (type === 'NewSubscriber' || type === 'NewSponsor' || type === 'MembershipGift') evenement('follow', p);
    else if (type === 'SuperChat' || type === 'SuperSticker') {
      const montant = String(d.amount || d.amountDisplayString || ''); // (un Super Chat : vingt pièces par euro ou par dollar)
      evenement('gift', { ...p, giftName: montant || 'Super Chat', diamondCount: Math.round((parseFloat(montant.replace(/[^\d.,]/g, '').replace(',', '.')) || 1) * 20) });
    }
  }
  function recu(texte) {
    let o;
    try { o = JSON.parse(texte); } catch { return; }
    try {
      if (!youtube) evenement(o.event, o.data || {});
      else if (o.event?.source === 'YouTube' && o.data) evenementYouTube(o.event.type, o.data);
    } catch (e) { console.warn('Visa :', e); }
  }
  let chatOk = false;
  function brancherChat() {
    const ou = youtube && !parametres.get('chat') ? STREAMERBOT : outils.chat;
    let essais = 0;
    (function ouvrir() {
      let ws;
      try { ws = new WebSocket(ou); } catch { etatChat(false); setTimeout(ouvrir, 5000); return; }
      ws.onopen = () => {
        essais = 0;
        if (youtube) ws.send(JSON.stringify({ request: 'Subscribe', id: 'live', events: { YouTube: EVENEMENTS_YOUTUBE } }));
        etatChat(true);
      };
      ws.onmessage = (m) => recu(m.data);
      ws.onclose = () => { etatChat(false); setTimeout(ouvrir, Math.min(10000, 1500 * ++essais)); };
    })();
  }
  function etatChat(ok) {
    chatOk = ok;
    const e = $('.visa-etat');
    e.textContent = essai ? X.essai : ok ? X.chatOk : X[youtube ? 'chatAttenteYT' : 'chatAttente'];
    e.classList.toggle('ok', ok || essai);
  }

  /** Le mode essai : de faux spectateurs, avec leurs vraies manières (une faute, un emoji, un bonjour, une bêtise). */
  function fauxSpectateurs() {
    const noms = ['sakura.dreams', 'mike_travels', 'yuki22', 'Léa', 'tokyo_nights', 'ramen_lover', 'Kenji', 'emma', 'onsen_addict', 'hana', 'leo.trip', 'mochi_cat', 'fuji.view', 'nora', 'Diego', 'priya', 'tom_b', 'さくら', 'Inès', 'bigfoot77'];
    const messages = ['I want to eat ramen every day', 'to see the cats', 'je veux manger des sushis', 'Himeji', 'mount fuji!!', 'to escape my ex', 'to become a ninja', 'pizza', 'hello', 'asdfgh', 'Nara', 'hokaido', 'je veux voir la neige',
      'get rich', '🍜🍜🍜', 'I love Japan so much', 'anime', 'because I am bored', 'are you AI?', 'vivre au japon', 'learn japanese', 'cherry blossoms', 'I want to pet a bear', 'to find my soulmate', 'to work as a teacher', 'drink sake with my friends',
      'just to sleep', 'haunted places', 'I want to take the shinkansen and see every single castle of the country with my grandmother', 'onsen please', 'the beach', 'Korea', 'volcano', 'je veux voir les temples et les lanternes', 'surprise me', 'fuck you', 'Motonosumi', 'sumo', 'neko', 'sakura', 'dragon', 'matsuri with my family', 'ghost stories', 'good luck', 'tanuki!!', 'momiji'];
    let i = 0, total = 0;
    const ordre = [...messages].sort(() => Math.random() - 0.5);
    (function suivant() {
      const nom = hasard(noms), p = { uniqueId: nom, nickname: nom };
      if (file.length < 5 || Math.random() < 0.2) evenement('chat', { ...p, comment: ordre[i++ % ordre.length] });
      if (Math.random() < 0.55) { const x = `${hasard(noms)}${Math.floor(Math.random() * 90)}`; evenement('member', { uniqueId: x, nickname: x }); }
      if (Math.random() < 0.1) evenement('follow', p);
      if (Math.random() < 0.1) { const [giftName, diamondCount, giftType] = hasard([['Rose', 1, 1], ['Rose', 1, 1], ['Perfume', 20, 2], ['Paper Crane', 99, 2]]); evenement('gift', { ...p, giftName, diamondCount, giftType, repeatCount: giftType === 1 ? 1 + Math.floor(Math.random() * 5) : 1, repeatEnd: true }); }
      total += 4 + Math.floor(Math.random() * 18);
      evenement('like', { ...p, likeCount: 8, totalLikeCount: total });
      setTimeout(suivant, 2500 + Math.random() * 5000);
    })();
  }

  // ================ Le son : la musique libre du lecteur, et de petits sons faits ici
  const Contexte = window.AudioContext || window.webkitAudioContext;
  const ctx = Contexte ? new Contexte() : null;
  let souffle = null;
  function note(freq, debut, duree, volume, forme = 'sine', glisse = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = forme;
    o.frequency.setValueAtTime(freq, debut);
    if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, debut + duree);
    g.gain.setValueAtTime(0, debut);
    g.gain.linearRampToValueAtTime(volume, debut + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    o.connect(g).connect(ctx.destination);
    o.start(debut);
    o.stop(debut + duree + 0.05);
  }
  function bruit(debut, duree, volume, freq, sorte = 'lowpass') {
    if (!souffle) {
      souffle = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = souffle.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = souffle; f.type = sorte; f.frequency.value = freq;
    g.gain.setValueAtTime(volume, debut);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    s.connect(f).connect(g).connect(ctx.destination);
    s.start(debut, Math.random()); s.stop(debut + duree + 0.05);
  }
  /** Des cordes pincées, comme un koto : l'attaque nette, une longue traîne. */
  const koto = (notes, debut, pas, volume) => notes.forEach((f, i) => { const t = debut + i * pas; note(f, t, 1.3, volume, 'triangle'); note(f * 2, t, 0.5, volume * 0.3); bruit(t, 0.02, volume * 0.5, 3000, 'bandpass'); });
  const coupDeTampon = (m) => { note(120, m, 0.16, 0.3, 'sine', 55); bruit(m, 0.06, 0.22, 1800); };
  function son(sorte, n = 0) {
    if (!ctx || ctx.state !== 'running' || racine.classList.contains('repete')) return;
    const m = ctx.currentTime;
    if (sorte === 'sonnette') { note(2093, m, 0.9, 0.05); note(4186, m, 0.5, 0.018); note(2093, m + 0.16, 1.1, 0.045); }
    else if (sorte === 'parole') { for (let i = 0, t = m + 0.05; i < Math.min(16, n / 6); i++, t += 0.075 + Math.random() * 0.06) note(hasard([165, 185, 196, 220, 247]), t, 0.09, 0.045, 'triangle'); }
    else if (sorte === 'accepte') { coupDeTampon(m); [523, 659, 784, 1046].forEach((f, i) => note(f, m + 0.16 + i * 0.07, 0.7, 0.05)); }
    else if (sorte === 'refuse') { coupDeTampon(m); note(233, m + 0.2, 0.28, 0.06, 'triangle'); note(175, m + 0.46, 0.5, 0.06, 'triangle'); }
    else if (sorte === 'drapeau') { bruit(m, 0.09, 0.16, 900); note(196, m, 1.8, 0.1); note(294, m + 0.02, 1.7, 0.06); note(392, m + 0.04, 1.5, 0.045); note(1568, m + 0.06, 0.8, 0.02); }
    else if (sorte === 'page') { bruit(m, 0.07, 0.06, 2400, 'bandpass'); note(988, m + 0.02, 0.3, 0.03, 'triangle'); }
    else if (sorte === 'barque') { [0, 0.5].forEach((t) => bruit(m + t, 0.42, 0.045, 700)); note(1318, m + 0.1, 0.9, 0.018); }
    else if (sorte === 'bandeau') { [0, 0.16, 0.32].forEach((t, i) => { note(105, m + t, 0.5, i === 2 ? 0.34 : 0.2, 'sine', 48); bruit(m + t, 0.07, i === 2 ? 0.14 : 0.08, 900); }); bruit(m, 0.34, 0.1, 1500, 'bandpass'); koto([587, 784, 880, 1175, 1568], m + 0.4, 0.075, 0.06); }
    else if (sorte === 'carillon') [[659, 0], [523, 0.17], [587, 0.34], [392, 0.5]].forEach(([f, t]) => { note(f, m + t, 0.75, 0.05); note(f * 2, m + t, 0.35, 0.012); });
    else if (sorte === 'pouf') { bruit(m, 0.5, 0.15, 900); note(520, m + 0.04, 0.2, 0.06, 'triangle', 900); }
    else if (sorte === 'merci') { note(784, m, 0.35, 0.05); note(1046, m + 0.1, 0.5, 0.05); }
    else if (sorte === 'fete') [392, 523, 659, 784, 1046].forEach((f, i) => note(f, m + i * 0.1, 0.9, 0.05, 'triangle'));
    else if (sorte === 'porte') { bruit(m, 0.5, 0.05, 420); note(150, m, 0.45, 0.045, 'triangle', 110); note(98, m + 0.42, 0.25, 0.12, 'sine', 70); }
    else if (sorte === 'choc') { note(95, m, 0.6, 0.32, 'sine', 38); bruit(m, 0.16, 0.16, 500); }
    else if (sorte === 'koban') for (let i = 0; i < 9; i++) { const t = m + 0.15 + i * 0.09 + Math.random() * 0.05, f = hasard([2637, 2960, 3322]); note(f, t, 0.22, 0.022); note(f * 1.5, t, 0.12, 0.01); }
    else if (sorte === 'grue') { for (let i = 0; i < 5; i++) bruit(m + i * 0.28, 0.12, 0.03, 2600, 'bandpass'); koto([880, 1175, 1319], m + 0.1, 0.16, 0.035); }
    else if (sorte === 'magie-sakura') koto([587, 659, 880, 988, 1175, 988, 1319], m, 0.17, 0.06);
    else if (sorte === 'magie-momiji') koto([1175, 988, 880, 659, 587, 440], m, 0.2, 0.06);
    else if (sorte === 'magie-neige') [2093, 2637, 2349, 3136, 2793].forEach((f, i) => note(f, m + i * 0.26, 1.3, 0.022));
    else if (sorte === 'magie-ninja') { bruit(m, 0.5, 0.12, 900); bruit(m + 0.95, 0.35, 0.07, 3800, 'highpass'); note(1760, m + 0.95, 0.25, 0.03, 'sawtooth', 900); bruit(m + 1.88, 0.55, 0.14, 900); note(330, m + 2.65, 0.14, 0.12, 'triangle', 250); }
    else if (sorte === 'magie-sumo') [0, 0.42, 0.7, 0.9, 1.04, 1.14].forEach((t) => { note(1480, m + t, 0.07, 0.07, 'triangle', 1300); bruit(m + t, 0.04, 0.07, 2600, 'bandpass'); });
    else if (sorte === 'magie-neko') [0, 0.7, 2.6].forEach((t, i) => { const f = [760, 900, 620][i]; note(f, m + t, 0.16, 0.05, 'triangle', f * 1.55); note(f * 1.5, m + t + 0.15, 0.34, 0.05, 'triangle', f * 0.85); });
    else if (sorte === 'magie-obake') { note(392, m, 1.6, 0.06, 'sine', 311); note(415, m + 1.4, 1.8, 0.06, 'sine', 277); note(196, m, 3.2, 0.05, 'triangle', 185); for (let i = 0; i < 5; i++) note(620, m + 0.7 + i * 0.65, 0.07, 0.05, 'triangle', 480); }
    else if (sorte === 'magie-matsuri') { for (let k = 0; k < 4; k++) [[0, 1], [0.5, 1], [1, 0.6], [1.25, 0.6], [1.5, 1]].forEach(([t, f]) => { note(110, m + k * 2 + t, 0.4, 0.24 * f, 'sine', 55); bruit(m + k * 2 + t, 0.07, 0.07 * f, 800); }); koto([880, 988, 1175, 988, 880, 784, 659, 784], m + 0.5, 0.5, 0.045); }
    else if (sorte === 'magie-dragon') { bruit(m, 2.6, 0.13, 260); note(82, m, 2.4, 0.16, 'triangle', 165); note(123, m + 0.5, 2.2, 0.07, 'triangle', 247); koto([587, 880, 1175, 1760], m + 2.2, 0.12, 0.05); }
    else if (sorte === 'magie-tanuki') { bruit(m, 0.5, 0.13, 900); for (let i = 0; i < 12; i++) note(i % 2 ? 520 : 390, m + 0.7 + i * 0.42, 0.1, 0.07, 'triangle', i % 2 ? 480 : 350); note(1400, m + 3.2, 1.6, 0.018, 'sine', 2300); bruit(m + 5.4, 0.5, 0.13, 900); }
    else if (sorte === 'magie-train') { [440, 554].forEach((f) => note(f, m, 0.55, 0.05, 'triangle')); bruit(m + 0.5, 2.4, 0.2, 620); bruit(m + 0.7, 1.8, 0.045, 3200, 'bandpass'); for (let i = 0; i < 8; i++) note(140, m + 0.95 + i * 0.17, 0.07, 0.09, 'sine', 80); }
    else if (sorte === 'magie-daruma') { note(1100, m, 0.52, 0.05, 'sine', 240); koto([784, 988, 1175, 1568], m + 1.5, 0.11, 0.06); }
    else if (sorte === 'feu') { const t = m + Math.random() * 0.4; note(90, t, 0.7, 0.16, 'sine', 42); bruit(t, 0.5, 0.09, 700); bruit(t + 0.25, 0.8, 0.012, 5200, 'highpass'); }
  }

  const audio = new Audio();
  audio.volume = 0.26; // (ensuite, paroles.js : elle baisse sous les voix)
  const paroles = creerParoles(ctx, { musique: audio, carillon: () => son('carillon'), surAnnonce: annonceEcrite });
  try { paroles.regler(JSON.parse(localStorage.getItem(MEMO_SON)) || {}); } catch { /* pas grave */ }
  let morceaux = [], rang = 0;
  /** D'où viennent la carte et les musiques : leurs licences demandent de le dire. Pas pendant le jeu (le propriétaire : « enlève
   *  les crédits ») : sur le rideau d'ouverture, sur l'écran de pause, et dans la régie, prêt à coller dans la description du live. */
  let lesCreditsEcrits = '';
  function ecrireCredits(auteurs = []) {
    const deux = langue === 'fr' ? ' :' : ':', musiques = auteurs.length ? ` ${X.musiques}${deux} ${auteurs.map((a) => `${a.nom} (${new URL(a.site).host})`).join(', ')}, ${auteurs[0].licence}.` : '';
    lesCreditsEcrits = `${X.credits}${deux} © OpenStreetMap (openstreetmap.org/copyright), © Mapterhorn, Natural Earth.${musiques}`;
    for (const e of racine.querySelectorAll('.visa-credits')) e.textContent = lesCreditsEcrits;
  }
  ecrireCredits();
  function morceauSuivant() {
    if (!morceaux.length) return;
    const m = morceaux[rang++ % morceaux.length];
    audio.src = m.fichier;
    audio.play().catch(() => {});
  }
  audio.addEventListener('ended', morceauSuivant);
  audio.addEventListener('error', () => setTimeout(morceauSuivant, 1000));
  if (outils.musique !== false) {
    fetch('data/musique.json').then((r) => r.json()).then((d) => {
      ecrireCredits(Object.values(d.auteurs || {}).filter((a) => a.licence));
      morceaux = (d.morceaux || []).filter((m) => !m.voix).sort(() => Math.random() - 0.5);
      morceauSuivant();
    }).catch(() => {});
  }
  // Un navigateur peut refuser le son tant qu'on n'a pas cliqué sur la page : un clic le débloque.
  function debloquer() {
    ctx?.resume().catch(() => {});
    if (outils.musique !== false && audio.paused && audio.src) audio.play().catch(() => {});
  }
  addEventListener('pointerdown', debloquer);
  addEventListener('keydown', debloquer);
  debloquer();

  // ================ La régie : la page dépose ce qui se passe, et vient chercher les ordres
  function bannir(cle) {
    const v = courant?.cle === cle ? courant : file.find((x) => x.cle === cle);
    bannis[cle] = v?.nom || cle;
    profils.delete(cle);
    try { localStorage.setItem(MEMO_BANNIS, JSON.stringify(bannis)); } catch { /* pas grave */ }
    if (v && v === courant) saut++; else if (v) { file.splice(file.indexOf(v), 1); montrerFile(); }
    if (memo.visas[cle]) { delete memo.visas[cle]; garder(); majCompte(); majDrapeaux(); }
    if (garde?.cle === cle) finDeGarde = true;
    for (const l of [gardesDues, volets, bandeaux, nouveaux]) for (let i = l.length; i--;) if ((l[i].cle || l[i].v?.cle) === cle) l.splice(i, 1);
  }
  function obeir(o) {
    const i = file.findIndex((v) => v.cle === o.cle);
    if (o.ordre === 'passer') { if (o.cle && o.cle !== courant?.cle) { if (i >= 0) { file.splice(i, 1); montrerFile(); } } else if (courant) saut++; }
    else if (o.ordre === 'bannir' && o.cle && !String(o.cle).startsWith('balade-')) bannir(String(o.cle));
    else if (o.ordre === 'pause') { enPause = !enPause; racine.classList.toggle('en-pause', enPause); }
    else if (o.ordre === 'accepter') avisRegie = 'oui';
    else if (o.ordre === 'refuser') avisRegie = 'non';
    else if (o.ordre === 'appeler' && i >= 0) { const [v] = file.splice(i, 1); v.rang = 4; file.unshift(v); montrerFile(); }
    else if (o.ordre === 'magie') { const m = MOTS.find((x) => x.id === o.id); if (m) { magies.length = Math.min(magies.length, 2); magies.unshift({ mot: m, nom: 'Bunbuku' }); finMagie = 0; } }
    else if (o.ordre === 'effet' && ['koban', 'grue'].includes(o.id)) petitEffet(o.id, 4);
    else if (o.ordre === 'fete') { palierAtteint = likes || palier; fetesDues = 1; }
    else if (o.ordre === 'photos') { photosOk = !photosOk; refairePhotos(); }
    else if (o.ordre === 'photo' && o.cle) { if (!cachees.delete(String(o.cle))) cachees.add(String(o.cle)); memo.cachees = [...cachees]; garder(); refairePhotos(); }
    else if (o.ordre === 'reglage') { paroles.regler(o); try { localStorage.setItem(MEMO_SON, JSON.stringify(paroles.reglages())); } catch { /* pas grave */ } }
    else if (o.ordre === 'expliquer') expliquerDu = true;
    else if (['cadeau', 'abonne', 'arrivee'].includes(o.ordre)) { // donner un bonus à quelqu'un, ou essayer avant le live
      const nom = String(o.nom || 'Test'), cle = String(o.cle || connus.get(nom.toLowerCase()) || `essai-${nom}`), p = { uniqueId: cle, nickname: file.find((v) => v.cle === cle)?.nom || (courant?.cle === cle ? courant.nom : nom) }, pieces = Number(o.pieces) || 1;
      if (o.ordre === 'cadeau') {
        if (pieces >= 99) memo.pieces[cle] = Math.floor((memo.pieces[cle] || 0) / 99) * 99; else if (pieces >= 10 && !memo.tenues[cle]) memo.pieces[cle] = 0;
        evenement('gift', { ...p, giftName: langue === 'fr' ? 'un bonus' : 'a bonus', diamondCount: pieces, giftType: 2, repeatEnd: true });
      } else evenement(o.ordre === 'abonne' ? 'follow' : 'member', p);
    } else if (o.ordre === 'essai' && o.texte) { const nom = String(o.nom || 'Test'); evenement('chat', { uniqueId: `essai-${nom}`, nickname: nom, comment: String(o.texte) }); }
  }
  const resume = () => ({
    vu: Date.now(), cadence: cadence(), credits: lesCreditsEcrits, phase: racine.dataset.phase, pause: enPause, chat: essai ? 'essai' : chatOk ? 'ok' : 'attente', youtube, langue,
    son: ctx?.state === 'running', visas: totalVisas(), likes, reglages: paroles.reglages(), quiParle: paroles.quiParle(), garde: garde && { nom: garde.nom, reste: garde.reste }, venus: venus.size,
    prefs: Object.entries(memo.prefs).sort((x, y) => y[1] - x[1]).map(([c, n]) => [nomPref(c, 'fr'), n]), palier, aLire,
    photos: photosOk, mots: memo.mots, magies: magies.map((m) => m.mot.id),
    courant: courant && { cle: courant.cle, nom: courant.nom, texte: courant.texte, balade: !!courant.bete, photo: profils.get(courant.cle) || null, cachee: cachees.has(courant.cle), ok: reponse?.ok ?? null, lieu: reponse?.lieu ? enLangue(reponse.lieu.nom) : null },
    file: file.map(({ cle, nom, texte, rang: r }) => ({ cle, nom, texte, rang: r, photo: profils.get(cle) || null, cachee: cachees.has(cle) })), alertes,
    motsMagiques: MOTS.map((m) => ({ id: m.id, kanji: m.kanji, mot: m.mot.en, dit: m.dit.fr, trouve: memo.mots.includes(m.id) })),
  });
  (async function ecouterLaRegie() {
    let dernier = null;
    for (;;) {
      try {
        fetch('/visa/api/etat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resume()) }).catch(() => {});
        const r = await (await fetch(`/visa/api/ordre${dernier === null ? '' : `?apres=${dernier}`}`)).json();
        if (dernier !== null) for (const o of r.ordres) { try { obeir(o); } catch (e) { console.warn('Visa, ordre :', e); } }
        dernier = r.numero;
      } catch { /* le serveur est arrêté : on continue sans régie */ }
      await new Promise((ok) => setTimeout(ok, 400));
    }
  })();

  // ================ C'est parti
  /** La répétition, derrière le rideau : un vrai vol vers un lieu, un voyageur qui s'y pose, les noms japonais de tous les lieux.
   *  Sans elle, le premier vol du live fabriquait ses matières et ses textures en route (trois arrêts de 50 à 130 ms). */
  async function repeter() {
    const tous = lieux(), l = tous.find((x) => x.id === 'himeji-castle') || tous[0], ja = $('.visa-lieu-ja'), pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const calme = (max) => Promise.race([new Promise((ok) => map.once('idle', ok)), pause(max)]);
    if (!l) return;
    ja.textContent = tous.map((x) => x.nom.ja || '').join('') + MOTS.map((m) => m.kanji).join('');
    $('.visa-lieu-role').textContent = enLangue(l.nom);
    void ja.offsetWidth;
    ja.textContent = l.nom.ja || '';
    const a = arrivee(l), f = $('.visa-fiche');
    jetonVol++;
    racine.classList.add('repete');
    scene.echauffer(Object.keys(TENUES).map((tenue) => ({ cle: 'repetition', nom: '', tenue })));
    await scene.repeter(pause); // (les douze mots magiques, une barque, la fumée, les confettis : chacun une fois, sans bruit)
    $('.visa-route').textContent = X.route('Bunbuku');
    for (const zoom of [7.6, 9.4, 10.8]) { map.jumpTo({ ...a, zoom, pitch: 46 }); await calme(1100); }
    phase('vol');
    map.flyTo({ ...a, duration: 700, essential: true });
    await pause(500);
    poser(l, { cle: 'repetition', nom: 'Bunbuku' });
    await pause(600);
    phase('lieu');
    await pause(1100);
    await calme(1500);
    oterDrapeau();
    map.stop();
    map.jumpTo(vue);
    // le premier drapeau et la première préfecture teintée de la journée
    const prefs = map.getSource(SOURCE_PREFS) && Object.keys(centres)[0];
    map.getSource(SOURCE)?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [l.lng, l.lat] }, properties: {} }] });
    if (prefs) map.setFeatureState({ source: SOURCE_PREFS, id: Number(prefs) }, { n: 1 });
    repondre('ramen', { langue, lieux: tous, vus: new Map() });
    preparerVol?.({ ...vue }, a).catch(() => {});
    phase('guichet');
    f.classList.add('tamponnee');
    await pause(350);
    await calme(1500);
    if (prefs) map.setFeatureState({ source: SOURCE_PREFS, id: Number(prefs) }, { n: memo.prefs[prefs] || 0 });
    majDrapeaux();
    f.classList.remove('tamponnee');
    phase('attente');
    racine.classList.remove('repete');
  }

  etatChat(false);
  majLikes();
  (async () => {
    await Promise.all([credits, prefectures(), lesContours]);
    calculerVue();
    map.jumpTo(vue);
    outils.montrerLieux?.(false); // les drapeaux du jour se voient mieux sans les points des lieux
    try { poserCalque(); teinterPrefectures(); montrerPrefectures(); } catch (e) { console.warn('Visa, drapeaux :', e); }
    if (parametres.get('repetition') !== 'non') await repeter().catch((e) => { console.warn('Visa, répétition :', e); racine.classList.remove('repete'); oterDrapeau(); map.jumpTo(vue); });
    await paroles.chaude(lignes(decouper(EXPLICATION[0][langue].dit)), langue, 25); // (sous le rideau : sinon ses premières phrases seraient muettes)
    phase('calme');
    scene.mesurer();
    majCompte();
    if (essai) fauxSpectateurs(); else brancherChat();
    for (;;) {
      try {
        if (fetesDues) await fete();
        else if (finDeGarde || (!garde && gardesDues.length)) await tournerLaChaise();
        else if (file.length) {
          const i = file.findIndex((v) => v.cle !== garde?.cle);
          if (i < 0) { finDeGarde = true; continue; } // il n'y a plus que lui : il rend la chaise, et c'est son tour
          creux = 0;
          await passage(file.splice(i, 1)[0]);
        } else await calme();
      } catch (e) {
        console.warn('Visa :', e);
        courant = null;
        oterDrapeau();
        await new Promise((ok) => setTimeout(ok, 2000));
      }
    }
  })().catch((e) => console.error('Visa :', e));

  // pour la console et les essais : window.live.chat('pseudo', 'ramen'), window.live.evenement('like', { totalLikeCount: 500 })
  // (pour les vérifications : ce que Bunbuku répondrait, sans passer au guichet)
  const essayer = (nom, texte, o = {}) => {
    const r = repondre(texte, { langue, lieux: lieux(), vus }), l = r.lieu || (r.ok ? hasard(lieux()) : null), c = l?.prefecture;
    const p = personnaliser({ ...r, lieu: l }, { nom, texte, numero: 3, visite: 1, file: 0, pref: c && nomPref(c, r.langue), rang: (memo.prefs[c] || 0) + 1, total: 3, lieu: nomDuLieu(l, r.langue), ...o });
    return { ok: r.ok, theme: r.theme, ...p };
  };
  return { paroles, essayer, chat: (nom, texte) => evenement('chat', { uniqueId: nom, nickname: nom, comment: texte }), evenement, etat: resume, ordre: obeir, scene, voyages };
}
