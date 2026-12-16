// ================================================================
//  Le live « Your Japanese Village » (« Ton village japonais »), joué par le chat (2026-12-16) : le troisième des trois lives décidés
//  le 2026-12-12 (Marketing/contexte-marketing.md, § 9). Une page à part : la carte publique ne change pas.
//
//  Le principe : un village vide. Quelqu'un écrit ce qu'il aime ; il fait la queue devant la porte ; Bunbuku, le chef du village, lit
//  son message, y répond par une blague et lui donne un métier (repliques.js, metiers.js). Il entre, marche jusqu'à son poste, et y
//  reste : le village se remplit des gens du chat. Le premier titulaire d'un métier fait sortir son atelier de terre (vingt métiers) ;
//  tous les douze habitants, la saison change ; un palier de « j'aime », et c'est la fête.
//    S'abonner : une lanterne à sa photo au bord du chemin. Les cadeaux (18+) : passer devant ou monter en grade (1 pièce), une
//    tenue (10), une maison à son nom (99).
//
//  L'adresse : http://localhost:8132/index.html?live (en anglais), …?live=fr (en français). En plus : &youtube (Streamer.bot, sans les
//  mentions propres à TikTok), &essai (de faux spectateurs ; &essai=40 : une foule), &musique=non, &repetition=non, &likes=300 (le premier
//  palier), &chat=ws://… (une autre source). Un rechargement garde le village du jour (memo) ; le lendemain, il est vide.
//
//  Ce que le live partage avec « Visa for Japan » (dossier ../visa) : le rythme (cadence.js), les voix (paroles.js), le filtre, la régie,
//  les tenues des cadeaux. Le texte affiché suit toujours la voix.
// ================================================================
import { cadence } from '/visa/cadence.js'; // (en premier : il fait tourner la page même quand LIVE Studio cache sa fenêtre)
import { echapper } from '/commun.js';
import { creerParoles } from '/visa/paroles.js';
import { decouper, nomDit } from '/visa/personnel.js';
import { piecesDe, tenueDite, TENUES } from '/visa/cadeaux.js';
import { verifier, pseudoPropre, messagePropre } from '/visa/filtre.js';
import { creerHameau } from './hameau.js';
import { LES_METIERS, METIERS, SAISONS } from './metiers.js';
import { ANNONCES, BETES_ECRIVENT, CALME, EXPLICATION, FETE, auPoste, cherche, entretien, sujetDe, tirer } from './repliques.js';
import { creerSons } from './sons.js';

const PAR_SAISON = 12; // nouveaux habitants pour que la saison change
const FILE_MAX = 20, PRESSE = 4, TROIS = 7; // la file ; à partir de combien le chef se dépêche ; à partir de combien il en reçoit trois à la fois
const CADEAUX = { premier: 1, tenue: 10, maison: 99 }; // pièces (additionnées dans la journée)
const LANTERNES = 10, MAISONS = 4, RETOUR = 240, JOUR = 300; // au bord du chemin ; s avant de pouvoir monter en grade ; s pour un jour et une nuit
const MEMO = 'villageJour', MEMO_BANNIS = 'villageBannis', MEMO_SON = 'villageSon'; // localStorage ; villageJour est effacé le lendemain
const TIKFINITY = 'ws://localhost:21213/', STREAMERBOT = 'ws://127.0.0.1:8080/', EVENEMENTS_YOUTUBE = ['Message', 'SuperChat', 'SuperSticker', 'NewSponsor', 'MembershipGift', 'NewSubscriber'];
const AMIS = { kon: 'Kon', pon: 'Pon', chapu: 'Chapu', gao: 'Gao', fuwa: 'Fuwa', saya: 'Saya' }, GRADES = ['', '', '名人', '伝説'];

const TEXTES = {
  en: {
    titre: 'Your Japanese Village', consigne: 'What do you love? Write it here', prepare: 'Bunbuku is sweeping the path…',
    astuces: ['One word is enough', 'You get a job and a place here', 'Follow: a lantern with your photo', 'Living here? Write: dance'], astucesCadeaux: ['1 Rose (18+): the chief sees you first', '10 Roses (18+): ninja, samurai…', '99 coins (18+): a house, your name'],
    habitants: 'villagers', metiers: 'jobs', nombre: (n) => n.toLocaleString('en-US'), saison: (s, n) => `${s} in ${n} villager${n > 1 ? 's' : ''}`, annee: (n) => `Year ${n}`, vient: (s) => `${s} is coming`,
    cherche: 'Wanted', ecris: (m) => `Write: ${m}`, ecrisAutre: 'or anything you love', numero: (n) => `Villager no. ${n}`, dit: (m) => `“${m}”`, sansMot: 'Not one word', file: (n) => `${n} in line`, ouvert: (n) => `${n} of 20 jobs`, ouvre: 'New in the village', revient: 'The chief calls', voisin: 'A neighbour',
    maitre: ['', '', 'Master', 'Legend'], visite: 'At work', complet: 'The village is complete', completPetit: 'All twenty jobs are taken',
    fete: 'Village festival', feteLikes: (n) => `${n} likes!`, feteRegie: 'Everybody dances', feteEcris: 'Write: dance',
    bienvenue: (noms, n) => `Welcome, ${noms}${n ? ` +${n}` : ''}!`, suit: (nom) => `${nom} follows!`, lanterne: 'A lantern on the path, all day', merci: (nom) => `Thank you, ${nom}!`, partage: 'Thank you for sharing', premier: 'The chief sees you first', premierAttente: 'Write what you love: you go first', salue: 'The village bows to you', plein: 'The line is full', pleinPetit: 'Write again in a minute',
    bandeau: { tenue: (t) => [t, 'For the whole day'], maison: ['A house with your name', 'It stays here all day'] }, tenues: { samourai: 'Full samurai armour', ninja: 'Ninja outfit', kimono: 'Festival kimono', tengu: 'Tengu costume' }, tenuesDites: { samourai: 'You are a samurai for the day.', ninja: 'You are a ninja for the day.', kimono: 'You wear a kimono for the day.', tengu: 'You are a tengu for the day.' },
    likes: (n, b) => `${n} / ${b} likes: village festival`,
    cadeaux: 'Gifts', somme: '1 Rose = 1 coin. They add up all day.', gains: { premier: ['1 Rose', 'you go first'], tenue: ['10 Roses', 'ninja, samurai…'], maison: ['99 coins', 'a house, your name'] },
    pause: 'Short break. Back in a minute.', musiques: 'Music', troisDebut: ['Three at once. Quickly.', 'You three, come here.', 'The line is long. Three at a time.'], troisFin: ['Off you go.', 'You start now.', 'Mind the steps.'],
    chatOk: 'chat connected', chatAttente: 'waiting for TikFinity', chatAttenteYT: 'waiting for Streamer.bot', essai: 'test mode (fake viewers)', anonyme: (n) => `Villager ${n}`,
  },
  fr: {
    titre: 'Ton village japonais', consigne: 'Tu aimes quoi ? Écris-le ici', prepare: 'Bunbuku balaie le chemin…',
    astuces: ['Un seul mot suffit', 'Tu reçois un métier et ta place', 'Abonne-toi : une lanterne à ta photo', 'Tu habites ici ? Écris : danse'], astucesCadeaux: ['1 Rose (18+) : tu passes devant', '10 Roses (18+) : ninja, samouraï…', '99 pièces (18+) : une maison à ton nom'],
    habitants: 'habitants', metiers: 'métiers', nombre: (n) => n.toLocaleString('fr-FR').replace(/\s/g, ' '), saison: (s, n) => `${s} dans ${n} habitant${n > 1 ? 's' : ''}`, annee: (n) => `An ${n}`, vient: (s) => `${s} : ça arrive`,
    cherche: 'On cherche', ecris: (m) => `Écris : ${m}`, ecrisAutre: 'ou ce que tu aimes', numero: (n) => `Habitant n° ${n}`, dit: (m) => `« ${m} »`, sansMot: 'Pas un mot', file: (n) => `${n} dans la file`, ouvert: (n) => `${n} métiers sur 20`, ouvre: 'Nouveau au village', revient: 'Le chef appelle', voisin: 'Du voisinage',
    maitre: ['', '', 'Grand maître', 'Légende'], visite: 'Au travail', complet: 'Le village est complet', completPetit: 'Les vingt métiers sont pris',
    fete: 'Fête du village', feteLikes: (n) => `${n} j’aime !`, feteRegie: 'Tout le monde danse', feteEcris: 'Écris : danse',
    bienvenue: (noms, n) => `Bienvenue, ${noms}${n ? ` +${n}` : ''} !`, suit: (nom) => `${nom} s’abonne !`, lanterne: 'Une lanterne au bord du chemin', merci: (nom) => `Merci, ${nom} !`, partage: 'Merci pour le partage', premier: 'Le chef te reçoit d’abord', premierAttente: 'Écris ce que tu aimes : à toi', salue: 'Le village te salue', plein: 'La file est pleine', pleinPetit: 'Réécris dans une minute',
    bandeau: { tenue: (t) => [t, 'Pour toute la journée'], maison: ['Une maison à ton nom', 'Elle reste là toute la journée'] }, tenues: { samourai: 'Armure de samouraï', ninja: 'Tenue de ninja', kimono: 'Kimono de fête', tengu: 'Costume de tengu' }, tenuesDites: { samourai: 'Te voilà samouraï pour la journée.', ninja: 'Te voilà ninja pour la journée.', kimono: 'Te voilà en kimono pour la journée.', tengu: 'Te voilà tengu pour la journée.' },
    likes: (n, b) => `${n} / ${b} j’aime : fête du village`,
    cadeaux: 'Cadeaux', somme: '1 Rose = 1 pièce. Tout s’additionne.', gains: { premier: ['1 Rose', 'tu passes devant'], tenue: ['10 Roses', 'ninja, samouraï…'], maison: ['99 pièces', 'ta maison ici'] },
    pause: 'Petite pause. De retour dans une minute.', musiques: 'Musique', troisDebut: ['Trois d’un coup. Vite.', 'Vous trois, approchez.', 'La file est longue. Trois à la fois.'], troisFin: ['En route.', 'Vous commencez maintenant.', 'Attention aux marches.'],
    chatOk: 'chat branché', chatAttente: 'en attente de TikFinity', chatAttenteYT: 'en attente de Streamer.bot', essai: 'mode essai (faux spectateurs)', anonyme: (n) => `Habitant ${n}`,
  },
};
const parametres = new URLSearchParams(location.search), langue = parametres.get('live') === 'fr' ? 'fr' : 'en', X = TEXTES[langue];
const essai = parametres.has('essai'), youtube = parametres.has('youtube'), deuxPoints = langue === 'fr' ? ' :' : ':';
const raccourcir = (s, n = 18) => { const l = [...String(s)]; return l.length > n ? `${l.slice(0, n - 1).join('').trimEnd()}…` : String(s); };
const borner = (x, a, b) => Math.max(a, Math.min(b, x)), hasard = (l) => l[Math.floor(Math.random() * l.length)], maintenant = () => performance.now() / 1000;
const simple = (s) => String(s).normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), majuscule = (s) => s[0].toUpperCase() + s.slice(1);

// ================ L'écran : une colonne 9:16, 1 rem = 10 unités de 1080 (comme le live « Visa »)
document.documentElement.lang = langue;
document.title = X.titre;
document.body.classList.add('mode-live');
const racine = document.createElement('div');
racine.className = 'live visa village';
racine.dataset.phase = 'attente';
racine.innerHTML = `
  <div class="live-boite">
    <canvas class="village-scene"></canvas>
    <div class="visa-noms"></div>
    <header class="visa-tete">
      <div class="visa-volet">
        <div class="visa-face une"><img class="visa-logo" alt="" src="/img/logo.jpg"><div class="visa-tete-textes"><b>${echapper(X.titre)}</b><span class="visa-consigne">${echapper(X.consigne)}</span></div></div>
        <div class="visa-face deux"><span class="visa-vignette"></span><div class="visa-tete-textes"><b></b><span></span></div></div>
      </div>
      <div class="visa-comptes"><p><b class="rouleau" data-compte="habitants"></b><small>${echapper(X.habitants)}</small></p><p><span><b class="rouleau" data-compte="metiers"></b><i>/20</i></span><small>${echapper(X.metiers)}</small></p></div>
      <div class="village-annee">${SAISONS.map((s) => `<i data-saison="${s.id}"><em></em><b lang="ja">${s.kanji}</b></i>`).join('')}<span></span></div>
      <div class="visa-likes" hidden><i></i><span></span></div>
    </header>
    <section class="village-carte">
      <span class="village-image"><img alt="" referrerpolicy="no-referrer"><i lang="ja"></i></span>
      <div><small></small><b></b><span></span></div>
      <p class="village-plaque"><i lang="ja"></i></p>
      <ol></ol>
    </section>
    <p class="visa-bulle"><span></span></p>
    <p class="visa-annonce"><i lang="ja">放送</i><span></span></p>
    <svg class="visa-queue" viewBox="0 0 1080 1920"><path/></svg>
    <section class="visa-banniere"><img alt="" referrerpolicy="no-referrer"><div><b></b><span></span><small></small></div><i lang="ja"></i></section>
    <p class="visa-pause">${echapper(X.pause)}<small class="visa-credits"></small></p>
    ${youtube ? '' : `<section class="visa-cadeaux"><h3>${echapper(X.cadeaux)}<small>18+</small></h3>
      ${Object.entries(X.gains).map(([id, [a, t]]) => `<p data-palier="${id}"><span class="visa-vignette">${id === 'tenue' ? '<img alt="">' : `<i lang="ja">${id === 'premier' ? '先' : '家'}</i>`}</span><span><b>${echapper(a)}</b>${echapper(t)}</span></p>`).join('')}
      <small>${echapper(X.somme)}</small></section>`}
    <p class="visa-etat"></p>
  </div>
  <div class="visa-rideau"><b>${echapper(X.titre)}</b><span>${echapper(X.prepare)}</span><small class="visa-credits"></small></div>
  <div class="visa-voile"></div>`;
document.body.append(racine);
const $ = (s) => racine.querySelector(s), $$ = (s) => [...racine.querySelectorAll(s)];
const phase = (p) => { racine.dataset.phase = p; };
let b = { x: 0, y: 0, u: 1 };
function mesurer() {
  const u = Math.min(innerWidth / 1080, innerHeight / 1920);
  b = { u, x: (innerWidth - 1080 * u) / 2, y: (innerHeight - 1920 * u) / 2 };
  racine.style.setProperty('--x', `${b.x}px`); racine.style.setProperty('--y', `${b.y}px`);
  document.documentElement.style.fontSize = `${10 * u}px`;
}
mesurer();
addEventListener('resize', mesurer);
const scene = creerHameau($('.village-scene'));

// ================ La mémoire du jour (un rechargement la garde, le lendemain l'efface)
const VIERGE = { venus: 0, gens: [], ouverts: [], saison: 0, annee: 1, dans: PAR_SAISON, suivis: [], lanternes: [], maisons: [], pieces: {}, tenues: {}, cachees: [], complet: false };
let memo = { jour: new Date().toLocaleDateString('sv'), ...structuredClone(VIERGE) };
try { const m = JSON.parse(localStorage.getItem(MEMO)); if (m?.jour === memo.jour && !essai) memo = { ...memo, ...m }; } catch { /* pas grave */ }
const garder = () => { if (!essai) try { localStorage.setItem(MEMO, JSON.stringify(memo)); } catch { /* pas grave */ } };
let bannis = {};
try { bannis = JSON.parse(localStorage.getItem(MEMO_BANNIS)) || {}; } catch { /* pas grave */ }

// ================ Les gens : ceux qui attendent à la porte, ceux qui habitent ici
const file = []; // [{ cle, nom, texte, rang (3 : un cadeau, 1 : il a dit quelque chose, 0 : « lol »), bete, pret (son entretien, préparé d'avance) }]
const gens = new Map(); // cle → { cle, nom, metier, niveau (1 ; 2 maître ; 3 légende), n (son numéro), vu, bete }
let courants = []; // devant le chef en ce moment
const prioritaires = new Set(), evenements = []; // evenements : { sorte : 'fete' | 'saison' | 'maitre' | 'maison' | 'explique', … }
const enScene = (v) => ({ cle: v.cle, nom: v.nom, metier: v.metier || null, tenue: memo.tenues[v.cle] || null, maitre: (v.niveau || 1) > 1, ...(v.bete ? { bete: v.bete } : {}) });
const quiEst = (cle) => gens.get(cle) || file.find((v) => v.cle === cle) || courants.find((v) => v.cle === cle) || null;
const nomDuMetier = (id) => METIERS[id][langue];
const manquent = () => LES_METIERS.filter((id) => !memo.ouverts.includes(id));
const montrerFile = () => { scene.file([...courants.filter((v) => !v.parti), ...file].slice(0, 12).map(enScene)); preparer(); };
const entretenir = (v, numero, promis = []) => ({
  ...entretien(v.texte, {
    nom: raccourcir(v.nom, 16), langue, numero, cadeau: v.rang > 2, abonne: memo.suivis.includes(v.cle), file: file.length, presse: file.length >= PRESSE,
    libre: (id) => ({ ouvert: memo.ouverts.includes(id) || promis.includes(id), places: scene.libres(id) - promis.filter((x) => x === id).length }),
  }), numero,
});
/** Les deux prochains : leur entretien est écrit, et la voix préparée, avant que leur tour vienne. */
function preparer() {
  const promis = [...courants.filter((v) => !v.entre), ...file.slice(0, 3)].map((v) => v.pret?.metier).filter(Boolean);
  file.slice(0, file.length >= TROIS ? 3 : 2).forEach((v, i) => {
    const numero = memo.venus + 1 + courants.filter((c) => !c.entre).length + i;
    if (v.pret && (v.pret.numero === numero || (v.pret.numero % 10 && numero % 10))) return;
    v.pret = entretenir(v, numero, promis);
    promis.push(v.pret.metier);
    if (file.length < TROIS) paroles.preparer(lignes(v.pret.morceaux), v.pret.langue, i > 0);
  });
}
function ranger(v) {
  let i = file.length;
  while (i > 0 && (file[i - 1].rang < v.rang || (file[i - 1].bete && !v.bete))) i--;
  file.splice(i, 0, v);
}
const BANAL = /^(lo+l|mdr+|pt+dr+|ha(ha)+|he(he)+|o+k+|okay|yes+|no+|non|oui|wow+|nice|cool|omg|wtf|what|quoi|hein|why|pourquoi|first|bruh|same|true|real|e+h+|hm+|\d+|\p{P}+)$/u;
const rangDe = (texte) => (BANAL.test(simple(texte).trim()) || sujetDe(texte)?.id === 'salut' ? 0 : 1);
let dernierPlein = -99;
/** Quelqu'un écrit, et n'habite pas encore ici : il prend place dans la file. */
function demander(cle, pseudo, texte, { bete = null } = {}) {
  if (courants.some((v) => v.cle === cle)) return;
  const rang = bete ? 0 : prioritaires.has(cle) ? 3 : rangDe(texte), ici = file.find((v) => v.cle === cle);
  if (ici) { // (un « hello » laisse la place à ce qu'il aime vraiment)
    if (!texte || (ici.texte && !(rangDe(ici.texte) < 1 && rangDe(texte) > 0))) return;
    Object.assign(ici, { texte, pret: null, rang: Math.max(ici.rang, rang) });
    file.splice(file.indexOf(ici), 1); ranger(ici); montrerFile();
    return;
  }
  if (rang < 1 && !bete && file.length >= 3) return;
  if (file.length >= FILE_MAX && rang < 3) {
    if (maintenant() - dernierPlein > 20) { dernierPlein = maintenant(); afficher({ kanji: '満員', gros: X.plein, petit: X.pleinPetit, duree: 2600 }); }
    return;
  }
  const v = { cle, nom: bete ? AMIS[bete] : nomDe(cle, pseudo), texte, rang, bete };
  if (!bete) for (let i = file.length; i--;) if (file[i].bete) file.splice(i, 1); // (un compagnon laisse passer les vraies personnes)
  ranger(v); son('recu'); montrerFile();
}

// ---- Les pseudos et les photos de profil (jamais gardées ; la régie peut en cacher une, ou toutes)
const sansNom = new Map(), connus = new Map(), alertes = [], profils = new Map(), cachees = new Set(memo.cachees || []);
let anonymes = 0, photosOk = true;
function nomDe(cle, pseudo) {
  const n = pseudoPropre(pseudo);
  if (n) { connus.set(n.toLowerCase(), cle); if (connus.size > 600) connus.delete(connus.keys().next().value); return n; }
  if (!sansNom.has(cle)) sansNom.set(cle, X.anonyme(++anonymes));
  return sansNom.get(cle);
}
function alerter(pseudo, texte, sorte) {
  alertes.unshift({ nom: String(pseudo).slice(0, 40), texte: String(texte).slice(0, 160), sorte, t: Date.now() });
  alertes.length = Math.min(alertes.length, 12);
}
function photoDe(d) {
  const u = d.user || {}, liste = (x) => (Array.isArray(x) ? x : x?.url || x?.urls || x?.urlList || []);
  return [d.profilePictureUrl, u.profilePictureUrl, d.profileImageUrl, u.profileImageUrl, ...liste(u.profilePicture), ...liste(u.avatarThumb), ...liste(d.profilePicture), ...liste(d.userDetails?.profilePictureUrls)]
    .find((x) => typeof x === 'string' && /^https:\/\/[^\s"'<>]+$/.test(x)) || null;
}
function mettrePhoto(img, v) {
  if (!img) return;
  const vraie = photosOk && !v.bete && !cachees.has(v.cle) ? profils.get(v.cle) : null, dessinee = () => { img.onerror = null; img.src = scene.portrait(v); };
  if (!vraie) { dessinee(); return; }
  img.onerror = () => { profils.delete(v.cle); dessinee(); };
  img.src = vraie;
}
const refairePhotos = () => { for (const [id, e] of etiquettes) { const cle = id.replace(/^(lampe|maison)-/, ''); mettrePhoto(e.querySelector('img'), enScene(quiEst(cle) || { cle, nom: '' })); } };
const refaireEtiquette = (v) => { const e = etiquettes.get(v.cle); if (e) mettrePhoto(e.querySelector('img'), enScene(v)); };

// ---- Au-dessus des têtes : la photo, le nom des plus récents, et ce qu'ils écrivent ; sur les lanternes et les maisons aussi
const etiquettes = new Map();
(function suivreLesTetes() {
  requestAnimationFrame(suivreLesTetes);
  const vues = new Set(), places = [], w = scene.toile.clientWidth, h = scene.toile.clientHeight, zoom = borner(scene.echelle() / 105, 0.6, 1), t0 = maintenant();
  const poser = (id, v, x, y, sorte, rang) => {
    vues.add(id);
    let e = etiquettes.get(id);
    if (!e) {
      e = document.createElement('span');
      e.innerHTML = '<q></q><img alt="" referrerpolicy="no-referrer"><b></b>';
      e.querySelector('b').textContent = raccourcir(v.nom, 13);
      e.className = sorte;
      if (v.bete) e.classList.add('ami');
      mettrePhoto(e.querySelector('img'), v);
      $('.visa-noms').append(e);
      etiquettes.set(id, e);
    }
    if (e.classList.contains('parle') && e.jusque < t0) e.classList.remove('parle');
    const dehors = y < h * 0.2 || y > h * 1.02 || x < -20 || x > w + 20;
    e.hidden = dehors;
    if (!dehors) places.push({ e, v, x: x / b.u, y: y / b.u - 10 - 12 * zoom, zoom: sorte === 'lampe' ? zoom * 0.8 : zoom, sorte, rang });
    return e;
  };
  for (const t of scene.tetes()) {
    const v = quiEst(t.cle);
    if (!v) continue;
    const e = poser(t.cle, t.v, t.x, t.y, '', (etiquettes.get(t.cle)?.classList.contains('parle') ? -50 : 0) + (courants.some((c) => c.cle === t.cle) ? -20 : 0) + (t.etat === 'file' ? t.rang : 30 - t.n * 0.01) + (v.bete ? 60 : 0));
    e.classList.toggle('maitre', (v.niveau || 1) > 1);
  }
  for (const t of scene.tetesLampes()) poser(`lampe-${t.v.cle}`, t.v, t.x, t.y + 22 * b.u, 'lampe', 70);
  for (const t of scene.tetesMaisons()) poser(`maison-${t.v.cle}`, t.v, t.x, t.y, 'maison', 65);
  rangerLesTetes(places);
  if (racine.querySelector('.visa-queue.visible')) pointer();
  for (const [c, e] of etiquettes) if (!vues.has(c)) { e.remove(); etiquettes.delete(c); }
})();
/** Quand ils sont serrés : chaque photo monte d'un cran si une autre est déjà là, et un nom ne s'écrit que s'il a sa place. */
function rangerLesTetes(places) {
  const photos = [], noms = [], touche = (a, l, marge = 0) => l.some((c) => Math.abs(a.x - c.x) < (a.l + c.l) / 2 - marge && Math.abs(a.y - c.y) < (a.h + c.h) / 2 - marge);
  places.sort((a, c) => a.rang - c.rang).forEach((p, i) => {
    const e = p.e, l = (p.v.bete ? 56 : 62) * p.zoom;
    let haut = 0, r;
    if (!p.sorte) for (let k = 0; k < 4; k++) { r = { x: p.x, y: p.y - haut - l / 2, l, h: l }; if (!touche(r, photos, 8)) break; haut += l * 0.55; }
    // (en douceur : d'une image à l'autre, elle glisse vers sa place)
    e.leve = e.leve === undefined ? haut : e.leve + (haut - e.leve) * 0.12;
    photos.push({ x: p.x, y: p.y - e.leve - l / 2, l, h: l });
    const n = { x: p.x, y: p.y - e.leve + 8, l: Math.min(174, [...p.v.nom].length * 11.5 + 20), h: 30 }, voit = p.sorte === 'maison' || (p.sorte !== 'lampe' && !touche(n, photos.slice(0, -1), 4) && !touche(n, noms, 1));
    // (un nom déjà écrit ne clignote pas : il faut qu'il change d'avis un moment)
    e.avis = voit === e.classList.contains('nomme') ? 0 : (e.avis || 0) + 1;
    if (e.avis > 14) { e.classList.toggle('nomme', voit); e.avis = 0; }
    if (e.classList.contains('nomme')) noms.push(n);
    e.style.setProperty('--z', p.zoom.toFixed(2));
    e.style.transform = `translate(${(p.x * b.u).toFixed(1)}px, ${((p.y - e.leve) * b.u).toFixed(1)}px) translate(-50%, -100%)`;
    e.style.zIndex = e.classList.contains('parle') ? 90 : 60 - i;
  });
}
/** Un habitant écrit : sa phrase au-dessus de sa tête (trois à la fois, pas plus). */
function parler(v, texte) {
  const e = etiquettes.get(v.cle);
  if (!e) return;
  const l = [...etiquettes.values()].filter((x) => x.classList.contains('parle')).sort((x, y) => x.jusque - y.jusque);
  if (l.length >= 3 && !l.includes(e)) l[0].classList.remove('parle');
  e.querySelector('q').textContent = raccourcir(texte, 42);
  e.jusque = maintenant() + 4.5;
  e.classList.remove('parle'); void e.offsetWidth; e.classList.add('parle');
}

// ---- Les compteurs : les chiffres tournent ; la barre des saisons
function rouler(e, n) {
  const t = String(n), chiffres = Array.from({ length: 10 }, (_, i) => i).join('<br>');
  while (e.children.length > t.length) e.firstElementChild.remove();
  while (e.children.length < t.length) { const i = document.createElement('i'); i.innerHTML = `<em>${chiffres}</em>`; i.style.setProperty('--d', 0); e.prepend(i); }
  void e.offsetWidth;
  [...t].forEach((c, k) => e.children[k].style.setProperty('--d', c));
}
let saisonVue = null; // la saison à l'écran : elle suit celle du registre quand la neige fond vraiment
function majComptes() {
  saisonVue ??= memo.saison;
  const vient = saisonVue !== memo.saison;
  rouler($('[data-compte="habitants"]'), memo.venus);
  rouler($('[data-compte="metiers"]'), memo.ouverts.length);
  $$('.village-annee i').forEach((e, i) => { e.classList.toggle('ici', i === saisonVue); e.firstElementChild.style.width = `${i < saisonVue ? 100 : i > saisonVue ? 0 : vient ? 100 : 100 * (1 - memo.dans / PAR_SAISON)}%`; });
  $('.village-annee span').textContent = vient ? X.vient(SAISONS[memo.saison][langue]) : X.saison(SAISONS[(memo.saison + 1) % 4][langue], memo.dans);
}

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
// ================ Ce que dit Bunbuku, dans sa bulle. Le texte suit la voix.
let tourParole = 0, aLire = '';
const lignes = (morceaux) => morceaux.map((m) => m[1]).join('\n');
const enMorceaux = (...phrases) => phrases.filter(Boolean).flatMap((p) => (Array.isArray(p) ? [p] : decouper(p.texte, p.voix ?? p.texte)));
/** morceaux : [[à l'écran, dit]…] ; ecrire(texte) ; sur(k) : il commence le morceau k ; répond la durée (s) à attendre. */
async function dire(morceaux, ecrire, { geste = null, avant = null, sur = null, langue: L = langue } = {}) {
  const moi = ++tourParole, dit = await paroles.parler(lignes(morceaux), L, () => moi === tourParole);
  if (moi !== tourParole) return 0;
  avant?.();
  const tout = morceaux.map((m) => m[0]).filter(Boolean).join(' ');
  if (dit) {
    let k = -1;
    (function suivre() {
      const t = paroles.ou();
      if (moi !== tourParole || t === null) return;
      let n = Math.max(0, k);
      while (n + 1 < morceaux.length && t >= (dit.debuts[n + 1] ?? Infinity) - 0.05) n++;
      if (n !== k) { k = n; if (morceaux[k][0]) ecrire(morceaux[k][0]); sur?.(k); }
      if (k + 1 < morceaux.length) requestAnimationFrame(suivre);
    })();
  } else if (tout) { ecrire(tout); son('parole', tout.length); morceaux.forEach((_, k) => setTimeout(() => { if (moi === tourParole) sur?.(k); }, 300 + k * 700)); }
  scene.voix(dit ? paroles.force : null);
  const duree = dit ? dit.duree : borner(1 + tout.length * 0.055, 2.4, 8);
  scene.parler(duree);
  if (geste) scene.geste(...geste);
  if (tout) aLire = tout;
  return duree + (dit ? 0.25 : 0);
}
const changer = (e, texte) => { e.textContent = texte; e.classList.remove('change'); void e.offsetWidth; e.classList.add('change'); };
let basDeBulle = 0;
/** La pointe de la bulle suit sa bouche, même quand la caméra bouge ; elle s'efface quand la caméra est ailleurs. */
function pointer() {
  const q = $('.visa-queue'), m = scene.bouche(), x = m.x / b.u - 26, y = m.y / b.u - 12, loin = x < 10 || x > 1030 || y < basDeBulle + 60 || y > 1290, d = borner(x - 60, 140, 900);
  q.classList.toggle('loin', loin);
  if (!loin) q.firstElementChild.setAttribute('d', `M ${d - 32} ${basDeBulle - 3} C ${d - 20} ${basDeBulle + 60} ${x - 22} ${y - 70} ${x} ${y} C ${x + 2} ${y - 70} ${d + 22} ${basDeBulle + 60} ${d + 34} ${basDeBulle - 3}`);
}
async function bulle(phrase, o = {}) {
  const e = $('.visa-bulle'), q = $('.visa-queue'), mot = e.firstElementChild;
  return dire(Array.isArray(phrase) ? phrase : enMorceaux(phrase), (t) => { e.classList.toggle('courte', t.length <= 40); e.classList.toggle('longue', t.length > 118); changer(mot, t); basDeBulle = (e.offsetTop + e.offsetHeight) / b.u; pointer(); }, {
    ...o, avant() { annonceEcrite(null); for (const x of [e, q]) { x.classList.remove('visible'); void x.getBoundingClientRect(); x.classList.add('visible'); } },
  });
}
const fermerBulle = () => { $('.visa-bulle').classList.remove('visible'); $('.visa-queue').classList.remove('visible'); };
const taire = () => { tourParole++; paroles.taire(); scene.parler(0); fermerBulle(); };
const finirSaPhrase = (max = 1.5) => attendre(max, () => paroles.quiParle() !== 'bunbuku');
function annonceEcrite(t) {
  const e = $('.visa-annonce');
  if (t) { e.lastElementChild.textContent = t; e.classList.toggle('longue', t.length > 40); }
  e.classList.toggle('visible', !!t);
}
// Le haut-parleur du village ne coupe jamais le chef : il parle quand la personne marche, ou dans un vrai silence.
const aAnnoncer = [];
function annoncer(sorte, nom, o, ...suite) {
  const phrase = (f) => ANNONCES[sorte](...(nom === null ? [] : [Array.isArray(nom) ? nom.map(f) : f(nom)]), ...suite, langue);
  aAnnoncer.push({ dit: phrase((n) => nomDit(n, langue)), ecrit: phrase((n) => raccourcir(n)), rang: 0, ...o, fin: maintenant() + (o?.perime ?? 14) });
  if (aAnnoncer.length > 6) aAnnoncer.sort((x, y) => y.rang - x.rang).pop();
}
/** Une phrase toute faite, au haut-parleur. */
const direAuMicro = (t, o) => aAnnoncer.push({ dit: t, ecrit: t, rang: 0, ...o, fin: maintenant() + (o?.perime ?? 14) });
setInterval(() => {
  const t = maintenant();
  for (let i = aAnnoncer.length; i--;) if (aAnnoncer[i].fin < t) aAnnoncer.splice(i, 1);
  if (!aAnnoncer.length || enPause || racine.dataset.phase === 'porte' || paroles.silence() < (racine.dataset.phase === 'calme' ? 0.8 : 0.25)) return;
  const a = aAnnoncer.sort((x, y) => y.rang - x.rang).shift();
  paroles.annoncer(a.dit, langue, { rang: a.rang, perime: 3, ecrit: a.ecrit });
}, 200);
const microLibre = (max) => attendre(max, () => !aAnnoncer.length && !paroles.quiParle());

// ================ La carte du milieu : un métier qui manque, une personne, trois personnes, la fête
function carte({ sorte, v = null, kanji = '', petit = '', gros = '', texte = '', plaque = '', liste = null, posee = false }) {
  const e = $('.village-carte'), img = e.querySelector('img'), k = e.querySelector('.village-image i'), p = e.querySelector('.village-plaque'), [titre, dessous] = [e.querySelector(':scope > div b'), e.querySelector(':scope > div span')];
  e.dataset.sorte = sorte; e.classList.remove('change'); e.classList.toggle('posee', posee); void e.offsetWidth; e.classList.add('change');
  img.hidden = !v; if (v) mettrePhoto(img, enScene(v));
  k.hidden = !!v; k.textContent = kanji; k.dataset.n = [...kanji].length;
  e.querySelector(':scope > div small').textContent = petit; titre.textContent = gros; dessous.textContent = texte;
  titre.classList.toggle('long', [...gros].length > 20); dessous.classList.toggle('long', [...texte].length > 30);
  p.firstElementChild.textContent = plaque; p.dataset.n = [...plaque].length;
  e.querySelector('ol').replaceChildren(...(liste || []).map((x) => {
    const li = document.createElement('li'), i = document.createElement('img');
    i.alt = ''; i.referrerPolicy = 'no-referrer'; mettrePhoto(i, enScene(x));
    li.innerHTML = `<b>${echapper(raccourcir(x.nom, 14))}</b><span>${echapper(majuscule(nomDuMetier(x.pret.metier)))}</span><i lang="ja">${METIERS[x.pret.metier].kanji}</i>`;
    li.prepend(i);
    return li;
  }));
}
/** La plaque de bois de son métier tombe sur la carte. */
function plaquer(metier) {
  const e = $('.village-carte'), p = e.querySelector('.village-plaque');
  p.firstElementChild.textContent = METIERS[metier].kanji; p.dataset.n = [...METIERS[metier].kanji].length;
  e.classList.add('posee');
  son('plaque'); scene.geste('tampon');
}

// ================ Un passage : il arrive devant le chef, la blague, le métier, il entre et rejoint son poste
/** Il est au registre : son numéro, son métier ; vrai si personne ne l'avait encore (son atelier va sortir de terre). */
function inscrire(v) {
  Object.assign(v, { entre: true, metier: v.pret.metier, niveau: 1, vu: maintenant() });
  const premier = !memo.ouverts.includes(v.metier);
  if (premier) memo.ouverts.push(v.metier);
  if (!v.bete) {
    v.n = ++memo.venus;
    memo.gens = [...memo.gens.filter((g) => g.cle !== v.cle), { cle: v.cle, nom: v.nom, metier: v.metier, niveau: 1, n: v.n }].slice(-400);
    if (--memo.dans <= 0) { memo.dans = PAR_SAISON; memo.saison = (memo.saison + 1) % 4; if (!memo.saison) memo.annee++; evenements.push({ sorte: 'saison' }); }
  }
  prioritaires.delete(v.cle);
  gens.set(v.cle, v);
  garder(); majComptes();
  if (memo.ouverts.length === LES_METIERS.length && !memo.complet) { memo.complet = true; garder(); evenements.push({ sorte: 'fete', complet: true }); }
  return premier;
}
async function passage(v) {
  courants = [v];
  montrerFile();
  phase('porte'); scene.cadrer('porte', null, 11);
  // (son métier a été choisi d'avance : s'il n'y a plus de place entre-temps, on refait l'entretien)
  if (!v.pret || (memo.ouverts.includes(v.pret.metier) && scene.libres(v.pret.metier) < 1)) v.pret = entretenir(v, memo.venus + 1);
  const e = v.pret, presse = file.length >= PRESSE;
  carte({ sorte: 'personne', v, petit: [v.bete ? X.voisin : X.numero(memo.venus + 1), file.length ? X.file(file.length) : ''].filter(Boolean).join(' · '), gros: raccourcir(v.nom, 22), texte: v.texte ? X.dit(raccourcir(v.texte, 64)) : X.sansMot });
  son('appel');
  await attendre(2.4, () => scene.devant(v.cle));
  scene.cadrer('parle', null, 7);
  const d = await bulle(e.morceaux, { geste: [hasard(['pense', 'montre', 'oui', 'rit'])], langue: e.langue });
  await attendre(Math.max(0.6, d - 1.5));
  plaquer(e.metier);
  await attendre(0.3);
  if (bannis[v.cle]) { courants = []; fermerBulle(); return; }
  const premier = inscrire(v);
  scene.habiller(enScene(v)); refaireEtiquette(v);
  await attendre(presse ? 0.9 : 1.2);
  await finirSaPhrase(2.5);
  fermerBulle();
  await entrer([v], premier ? [v] : [], presse && !premier);
  if (!presse && !v.bete && !file.length && !evenements.length) { // (personne n'attend : un mot pour lui, à son poste)
    await microLibre(3.5);
    const q = await bulle({ texte: auPoste(v.metier, langue) });
    await attendre(q + 0.3); await finirSaPhrase(); fermerBulle();
  }
  courants = [];
}
/** Ils passent la porte ; la caméra suit le premier, ou celui qui ouvre un atelier. */
async function entrer(vs, premiers, presse = false) {
  phase('village');
  const vu = premiers[0] || vs[0], arrives = new Set(), seul = vs.length === 1;
  scene.cadrer(seul || premiers.length ? 'suivre' : 'village', vu.cle, 5);
  son('pas');
  vs.forEach((v, i) => setTimeout(() => {
    v.parti = true;
    if (gens.has(v.cle)) scene.installer(enScene(v), () => { arrives.add(v.cle); if (v === vu) son('arrive'); }, presse || !seul, premiers.includes(v) ? () => { scene.ouvrir(v.metier); son('ouvre'); } : null);
    montrerFile();
  }, i * 260));
  if (seul) {
    carte({ sorte: 'metier', v: vu, petit: premiers.length ? X.ouvre : vu.n ? X.numero(vu.n) : X.voisin, gros: raccourcir(vu.nom, 22), texte: majuscule(nomDuMetier(vu.metier)), plaque: METIERS[vu.metier].kanji, posee: true });
    annoncer('arrivee', vu.nom, { rang: 4, perime: 5 }, nomDuMetier(vu.metier));
  }
  await attendre(premiers.length ? 10 : presse ? 2.4 : 8.5, () => arrives.has(vu.cle));
  if (!premiers.length) { await attendre(presse ? 0.2 : 1.1); return; }
  // son métier manquait : l'atelier est là, le haut-parleur le dit, le compteur monte
  scene.joie(vu.cle, 1.4); scene.etincelles(vu.cle);
  afficher({ kanji: METIERS[vu.metier].kanji, gros: X.ouvert(memo.ouverts.length), petit: majuscule(nomDuMetier(vu.metier)), rang: 1, duree: 2600 });
  direAuMicro(METIERS[vu.metier].ouvre[langue], { rang: 4, perime: 4 });
  await attendre(presse ? 1.6 : 2.8);
}
/** La file est longue : trois à la fois. */
async function passageATrois(vs) {
  courants = vs;
  montrerFile();
  phase('porte'); scene.cadrer('porte', null, 11);
  for (const v of vs) v.pret ||= entretenir(v, memo.venus + 1, vs.map((x) => x.pret?.metier).filter(Boolean));
  carte({ sorte: 'trois', liste: vs });
  son('appel');
  await attendre(1.6, () => scene.devant(vs[0].cle));
  const debut = tirer('trois-debut', X.troisDebut), fin = tirer('trois-fin', X.troisFin), premiers = [], lis = $$('.village-carte li'), poses = new Set();
  const morceaux = [[debut, debut], ...vs.map((v) => { const t = (n) => `${n}${deuxPoints} ${nomDuMetier(v.pret.metier)}.`; return [t(raccourcir(v.nom, 16)), t(nomDit(v.nom, langue))]; }), [fin, fin]];
  const poser = (i) => {
    if (!vs[i] || poses.has(i)) return;
    poses.add(i);
    lis[i]?.classList.add('posee'); son('plaque'); scene.geste('tampon');
    if (bannis[vs[i].cle]) return;
    if (inscrire(vs[i])) premiers.push(vs[i]);
    scene.habiller(enScene(vs[i])); refaireEtiquette(vs[i]);
  };
  const d = await bulle(morceaux, { geste: ['montre'], sur: (k) => poser(k - 1) });
  await attendre(Math.max(2.6, d));
  vs.forEach((_, i) => poser(i));
  fermerBulle();
  await entrer(vs, premiers, true);
  // (les autres ateliers sortent de terre sans la caméra : on les montre d'un coup d'œil)
  if (premiers.length > 1) { scene.cadrer('village', null, 5); await attendre(2.2); }
  courants = [];
}

// ================ Les moments du village
async function changerDeSaison() {
  const s = SAISONS[memo.saison];
  phase('village'); scene.cadrer('village', null, 5);
  await attendre(0.6);
  saisonVue = memo.saison; scene.saison(memo.saison); son('saison', memo.saison);
  carte({ sorte: 'saison', kanji: s.kanji, petit: X.annee(memo.annee), gros: s[langue], texte: X.consigne });
  annoncer('saison', null, { rang: 4, perime: 5 }, s.id);
  majComptes();
  await attendre(4.6);
}
let jour = 0.02, enFete = false;
async function feter(o) {
  phase('fete'); scene.cadrer('fete', null, 4);
  carte({ sorte: 'fete', kanji: '祭', petit: o.complet ? X.completPetit : o.likes ? X.feteLikes(X.nombre(o.likes)) : X.feteRegie, gros: o.complet ? X.complet : X.fete, texte: X.feteEcris });
  enFete = true; scene.heure(0.68);
  const joue = !audio.paused; if (joue) audio.pause();
  annoncer(o.complet ? 'complet' : 'fete', null, { rang: 5, perime: 5 });
  await attendre(1.4);
  son('fete'); scene.fete(12.6);
  const fin = maintenant() + 12.6;
  let dit = false;
  while (maintenant() < fin) {
    scene.feu(); son('feu');
    if (!dit && maintenant() > fin - 8) { dit = true; bulle({ texte: tirer(`fete-${langue}`, FETE[langue]) }, { geste: ['oh'] }).then((d) => attendre(d + 0.2)).then(fermerBulle); }
    await attendre(0.85 + Math.random() * 0.55);
  }
  await finirSaPhrase(); fermerBulle();
  enFete = false; if (joue) audio.play().catch(() => {});
}
async function promouvoir({ cle }) {
  const v = gens.get(cle);
  if (!v || v.niveau > 2) return;
  v.niveau++; v.vu = maintenant();
  const g = memo.gens.find((x) => x.cle === cle); if (g) g.niveau = v.niveau;
  garder();
  if (!scene.present(cle)) scene.installer(enScene(v), null, true);
  phase('village'); scene.cadrer('suivre', cle, 6);
  carte({ sorte: 'metier', v, petit: X.revient, gros: raccourcir(v.nom, 22), texte: `${X.maitre[v.niveau]}${deuxPoints} ${nomDuMetier(v.metier)}`, plaque: GRADES[v.niveau] });
  await attendre(1);
  $('.village-carte').classList.add('posee'); son('maitre');
  scene.promouvoir(enScene(v)); scene.joie(cle, 2.4);
  annoncer('maitre', v.nom, { rang: 4, perime: 5 }, nomDuMetier(v.metier), v.niveau);
  await attendre(3.6);
}
async function montrerMaison({ cle }) {
  const i = memo.maisons.findIndex((m) => m.cle === cle);
  if (i < 0) return;
  phase('village'); scene.cadrer('maison', i, 5);
  carte({ sorte: 'saison', kanji: '家', petit: X.merci(raccourcir(memo.maisons[i].nom, 16)), gros: X.bandeau.maison[0], texte: X.bandeau.maison[1] });
  await attendre(0.8);
  scene.maisons(memo.maisons); son('ouvre'); scene.confettis(50);
  await attendre(4);
}

// ================ Personne à la porte : le jeu expliqué, un métier qui manque, une visite à quelqu'un, ou un compagnon de la balade
let tour = 0, expliqueA = -999, dernierAmi = -999;
const dehors = () => file.length > 0 || evenements.length > 0;
const aChercher = [];
function metierAChercher() { // (chacun des métiers qui manquent à son tour)
  const l = manquent();
  if (!l.length) return null;
  if (!aChercher.length) aChercher.push(...[...l].sort(() => Math.random() - 0.5));
  const id = aChercher.shift();
  return l.includes(id) ? id : metierAChercher();
}
const rechercher = (id) => carte({ sorte: 'cherche', kanji: METIERS[id].kanji, petit: X.cherche, gros: majuscule(nomDuMetier(id)), texte: X.ecris(METIERS[id].ecris[langue]) });
async function expliquer() {
  expliqueA = maintenant();
  for (const p of EXPLICATION) {
    const t = p[langue];
    phase('calme'); scene.cadrer(p.plan, null, 4);
    carte({ sorte: 'explique', kanji: p.kanji, gros: t.titre, texte: X.consigne });
    const d = await bulle({ texte: t.dit }, { geste: p.geste });
    await attendre(d + 0.5, dehors);
    if (dehors()) break;
  }
  await finirSaPhrase(2.5); fermerBulle();
}
async function calme() {
  phase('calme'); montrerFile();
  if (maintenant() - expliqueA > 260) { await expliquer(); await attendre(3, dehors); return; }
  tour++;
  const vrais = [...gens.values()].filter((v) => !v.bete && scene.ou(v.cle) === 'poste'), amis = [...gens.values()].filter((v) => v.bete);
  if (tour % 3 === 1 && amis.length < 4 && maintenant() - dernierAmi > 32) { // un compagnon fait la queue : on voit comment ça marche
    dernierAmi = maintenant();
    const id = hasard(Object.keys(AMIS).filter((x) => !gens.has(`ami-${x}`))), [en, fr] = hasard(BETES_ECRIVENT[id]);
    demander(`ami-${id}`, '', langue === 'fr' ? fr : en, { bete: id });
    return;
  }
  const manque = tour % 2 || !vrais.length ? metierAChercher() : null;
  let dite;
  if (manque) {
    scene.cadrer('lieu', manque, 4); rechercher(manque);
    dite = { texte: cherche(manque, langue) };
  } else if (vrais.length && tour % 4) { // une visite : quelqu'un du chat, à son poste
    const v = hasard(vrais.sort((x, y) => (x.visite || 0) - (y.visite || 0)).slice(0, 3)), t = (n) => `${n}${/…$/.test(n) ? '' : '.'} ${auPoste(v.metier, langue)}`;
    v.visite = maintenant();
    scene.cadrer('suivre', v.cle, 4); scene.saluer(v.cle);
    carte({ sorte: 'metier', v, petit: X.visite, gros: raccourcir(v.nom, 22), texte: majuscule(nomDuMetier(v.metier)), plaque: METIERS[v.metier].kanji, posee: true });
    dite = { texte: t(raccourcir(v.nom, 16)), voix: t(nomDit(v.nom, langue)) };
  } else {
    scene.cadrer('parle', null, 4);
    const id = metierAChercher(); if (id) rechercher(id); else carte({ sorte: 'explique', kanji: '村長', gros: X.consigne, texte: X.astuces[0] });
    dite = { texte: tirer(`calme-${langue}`, CALME[langue]) };
  }
  await attendre(0.7, dehors);
  if (dehors()) return;
  const d = await bulle(dite, { geste: [hasard(['pense', 'montre', 'oui'])] });
  await attendre(d + 0.4, dehors);
  await finirSaPhrase(2.5); fermerBulle();
  if (dehors()) return;
  scene.cadrer('village', null, 3);
  if ($('.village-carte').dataset.sorte !== 'cherche') { const id = metierAChercher(); if (id) rechercher(id); }
  await attendre(tour % 2 ? 4.5 : 6.5, dehors); // (un vrai silence : l'animateur parle)
}

// ================ Le chat
let dernierBanzai = -99, derniereCloche = -99, derniereDanse = -99;
function surChat(cle, pseudo, texte) {
  if (!cle || bannis[cle]) return;
  const avis = verifier(texte);
  if (avis) { alerter(pseudo, texte, avis); return; }
  const s = messagePropre(texte), mot = simple(s).replace(/[^\p{L}\p{N}]+/gu, '');
  if (!s || /^@/.test(s)) return;
  const t = tenueDite(s), v = gens.get(cle);
  if (t && (memo.pieces[cle] || 0) >= CADEAUX.tenue) { changerDeTenue(cle, t, pseudo); if (v) return; }
  if (!v) { demander(cle, pseudo, s); return; }
  // il habite déjà ici : sa phrase au-dessus de sa tête, et ce qu'elle déclenche
  parler(v, s);
  const m = maintenant();
  if (/^(dance|dancing|danse|danser|dansons|odori|踊|ダンス)/.test(mot)) { scene.danser(cle, 7); if (m - derniereDanse > 25) { derniereDanse = m; son('appel'); } }
  else if (/^(jump|saute|sauter|hop)/.test(mot)) scene.joie(cle, 2.5);
  else if (/^ban+z+a+i+|万歳|バンザイ|ばんざい/.test(mot)) { scene.joie(cle, 2.4); if (m - dernierBanzai > 9) { dernierBanzai = m; son('banzai'); scene.toutLeMonde('joie', 1.6); scene.confettis(30); } }
  else if (/^(bell|cloche|gong|鐘)/.test(mot)) { if (m - derniereCloche > 12) { derniereCloche = m; son('cloche'); } }
  else scene.saluer(cle);
  // (revenu après un bon moment, et personne n'attend : il monte en grade)
  if (m - v.vu > RETOUR && v.niveau < 3 && file.length < 2 && !evenements.length) { v.vu = m; evenements.push({ sorte: 'maitre', cle }); }
  else if (!scene.present(cle) && scene.libres(v.metier) > 0) scene.installer(enScene(v), null, true); // (il était rentré chez lui : il revient)
}

// ================ Les « j'aime » : un palier, et c'est la fête
let likes = null, palier = Number(parametres.get('likes')) || 500;
const suivantPalier = (n) => Math.max(n + 100, Math.round((n * 1.5) / 100) * 100);
function surLikes(d) {
  const total = Number(d.totalLikeCount) || 0, plus = Number(d.likeCount) || 1, premier = likes === null;
  likes = Math.max(total, (likes || 0) + (total ? 0 : plus));
  if (premier && total > plus * 3) while (palier <= likes) palier = suivantPalier(palier); // la page s'ouvre en plein live
  let atteint = 0;
  while (likes >= palier) { atteint = palier; palier = suivantPalier(palier); }
  if (atteint && !evenements.some((e) => e.sorte === 'fete')) evenements.push({ sorte: 'fete', likes: atteint });
  majLikes();
}
function majLikes() {
  const e = $('.visa-likes');
  e.hidden = youtube;
  e.firstElementChild.style.width = `${borner(((likes || 0) / palier) * 100, 0, 100)}%`;
  e.lastElementChild.textContent = X.likes(X.nombre(likes || 0), X.nombre(palier));
}

// ================ Le volet du haut et le grand bandeau (comme le live « Visa »)
const volets = [];
let voletEnCours = false;
function afficher({ v = null, kanji = '', gros, petit = '', duree = 2000, rang = 0 }) {
  if (rang < 1 && volets.length > 2) return;
  let i = volets.length;
  while (i > 0 && volets[i - 1].rang < rang) i--;
  volets.splice(i, 0, { v, kanji, gros, petit, duree, rang, t: maintenant() });
  volets.length = Math.min(volets.length, 6);
  if (!voletEnCours) voletSuivant();
}
function voletSuivant() {
  let a = volets.shift();
  while (a && a.rang < 2 && maintenant() - a.t > 7) a = volets.shift();
  const e = $('.visa-volet'), deux = $('.visa-face.deux');
  voletEnCours = !!a;
  if (!a) return;
  const vignette = deux.querySelector('.visa-vignette'), img = document.createElement('img');
  if (a.kanji) vignette.innerHTML = `<i lang="ja" class="${['', 'un-signe', 'deux-signes', 'trois-signes', 'quatre-signes'][[...a.kanji].length]}">${echapper(a.kanji)}</i>`;
  else { img.alt = ''; img.referrerPolicy = 'no-referrer'; vignette.replaceChildren(img); mettrePhoto(img, a.v); }
  deux.querySelector('b').textContent = a.gros;
  deux.querySelector('.visa-tete-textes span').textContent = a.petit;
  deux.querySelector('b').classList.toggle('long', a.gros.length > 15);
  e.classList.add('retourne');
  if (a.rang > 1) son('merci');
  setTimeout(() => {
    const encore = volets.length > 0;
    e.classList.toggle('vite', encore);
    e.classList.remove('retourne');
    setTimeout(() => { e.classList.remove('vite'); voletSuivant(); }, encore ? 200 : 380);
  }, a.duree);
}
// (la consigne du titre tourne : ce qu'on peut écrire, un métier qui manque, ce que font l'abonnement et les cadeaux)
{
  const l = youtube ? X.astuces : [...X.astuces, ...X.astucesCadeaux];
  let k = 0;
  setInterval(() => {
    if (voletEnCours) return;
    const q = k++, m = manquent(), id = m.length ? hasard(m) : null;
    changer($('.visa-consigne'), q % 2 ? X.consigne : q % 4 && id ? `${X.cherche}${deuxPoints} ${nomDuMetier(id)}` : l[(q / 2) % l.length]);
  }, 5200);
}
const bandeaux = [];
let bandeauEnCours = false;
function bandeau(v, textes, kanji, sorte) {
  bandeaux.push({ v, textes, kanji, sorte });
  if (bandeaux.length > 5) bandeaux.shift();
  if (!bandeauEnCours) bandeauSuivant();
}
function bandeauSuivant() {
  const a = bandeaux.shift(), e = $('.visa-banniere');
  bandeauEnCours = !!a; racine.classList.toggle('avec-bandeau', bandeauEnCours);
  if (!a) return;
  const [gros, petit] = a.textes;
  mettrePhoto(e.querySelector('img'), enScene(a.v));
  e.querySelector('b').textContent = raccourcir(a.v.nom, 16);
  e.querySelector('span').textContent = gros;
  e.querySelector('small').textContent = petit;
  e.querySelector('i').textContent = a.kanji;
  e.dataset.sorte = a.sorte;
  e.classList.remove('sort'); e.classList.add('visible');
  son('bandeau');
  setTimeout(() => { e.classList.add('sort'); setTimeout(() => { e.classList.remove('visible', 'sort'); setTimeout(bandeauSuivant, 250); }, 420); }, 3200);
}
// ---- Ceux qui arrivent : leur nom en haut, et la voix de la gare quand il y a un vrai silence
const venus = new Set(), nouveaux = [], aSaluer = [];
let dernierAccueil = -99, dernierSalut = -99;
function surArrivee(cle, pseudo) {
  if (venus.has(cle)) return;
  venus.add(cle);
  nouveaux.push({ cle, nom: nomDe(cle, pseudo) });
  if (nouveaux.length > 60) nouveaux.shift();
}
setInterval(() => {
  const t = maintenant();
  if (nouveaux.length && !enPause && t - dernierAccueil > (nouveaux.length > 1 ? 3.5 : 1.6)) {
    dernierAccueil = t;
    const l = nouveaux.splice(0), noms = l.slice(0, 2).map((v) => raccourcir(v.nom, l.length > 1 ? 9 : 13));
    afficher({ v: l[0], gros: X.bienvenue(noms.join(', '), l.length - noms.length), petit: X.consigne, duree: 2400 });
    for (const v of l) aSaluer.push({ nom: v.nom, t });
  }
  while (aSaluer.length && t - aSaluer[0].t > 40) aSaluer.shift();
  if (!aSaluer.length || enPause || aAnnoncer.length || paroles.silence() < 2.5 || t - dernierSalut < 14) return;
  dernierSalut = t;
  annoncer('bienvenue', aSaluer.splice(0).map((v) => v.nom), { rang: 1, perime: 5 });
}, 400);

// ================ S'abonner, et les cadeaux TikTok (rien n'est tiré au sort : on sait ce qu'on reçoit)
function surAbonne(cle, pseudo) {
  if (memo.suivis.includes(cle)) return;
  const v = quiEst(cle) || { cle, nom: nomDe(cle, pseudo) }, nom = v.nom;
  memo.suivis.push(cle);
  memo.lanternes = [...memo.lanternes.filter((x) => x.cle !== cle), { cle, nom }].slice(-LANTERNES); garder();
  scene.lanternes(memo.lanternes);
  const i = file.findIndex((x) => x.cle === cle); // (et une place de gagnée dans la file)
  if (i > 0 && file[i - 1].rang <= 1) { const [x] = file.splice(i, 1); file.splice(i - 1, 0, x); montrerFile(); }
  scene.joie(cle, 1.6); scene.etincelles(cle);
  afficher({ v: enScene(v), gros: X.suit(raccourcir(nom, 13)), petit: X.lanterne, rang: 2, duree: 3000 });
  annoncer('abonne', nom, { rang: 2, perime: 20 });
}
const ordreTenues = Object.keys(TENUES);
function changerDeTenue(cle, id, pseudo) {
  if (memo.tenues[cle] === id) return;
  const v = quiEst(cle) || { cle, nom: nomDe(cle, pseudo) };
  memo.tenues[cle] = id; garder();
  if (scene.present(cle)) { scene.rhabiller(enScene(v)); refaireEtiquette(v); }
  bandeau(v, X.bandeau.tenue(X.tenues[id]), TENUES[id].kanji, 'tenue');
  annoncer('tenue', v.nom, { rang: 3, perime: 22 }, X.tenuesDites[id]);
}
function surCadeau(cle, pseudo, d) {
  const n = piecesDe(d), avant = memo.pieces[cle] || 0, total = avant + n, v = quiEst(cle) || { cle, nom: nomDe(cle, pseudo) }, habite = gens.get(cle), ici = file.find((x) => x.cle === cle);
  memo.pieces[cle] = total;
  const tenue = avant < CADEAUX.tenue && total >= CADEAUX.tenue, maison = Math.floor(total / CADEAUX.maison) > Math.floor(avant / CADEAUX.maison);
  let petit = X.salue, dite = 'merci';
  if (habite) {
    if (habite.niveau < 3 && !evenements.some((e) => e.sorte === 'maitre' && e.cle === cle)) { evenements.push({ sorte: 'maitre', cle }); petit = `${X.maitre[habite.niveau + 1]}${deuxPoints} ${nomDuMetier(habite.metier)}`; dite = null; } // (la montée en grade a sa propre annonce)
    scene.joie(cle, 2);
  } else if (ici) { ici.rang = 3; file.splice(file.indexOf(ici), 1); ranger(ici); montrerFile(); petit = X.premier; dite = 'premier'; }
  else if (!courants.some((x) => x.cle === cle)) {
    prioritaires.add(cle); petit = X.premierAttente; dite = 'premier';
    setTimeout(() => { if (prioritaires.has(cle) && !gens.has(cle) && !bannis[cle]) demander(cle, pseudo, ''); }, 14000); // (il n'écrit rien : il entre quand même)
  }
  scene.etincelles(cle);
  afficher({ v: enScene(v), gros: X.merci(raccourcir(v.nom, 13)), petit, rang: 2, duree: 3200 });
  if (tenue) changerDeTenue(cle, ordreTenues[Object.keys(memo.tenues).length % ordreTenues.length], pseudo);
  if (maison) {
    const maisons = memo.maisons.filter((m) => m.cle !== cle), une = memo.maisons.find((m) => m.cle === cle);
    if (!une) { if (maisons.length >= MAISONS) memo.maisons = maisons.slice(1); memo.maisons.push({ cle, nom: v.nom }); }
    bandeau(v, X.bandeau.maison, '家', 'garde'); annoncer('maison', v.nom, { rang: 3, perime: 24 });
    evenements.push({ sorte: 'maison', cle });
  }
  if (!tenue && !maison && dite) annoncer(dite, v.nom, { rang: 2, perime: 18 });
  garder();
}

// ================ Ce qui arrive de TikTok (TikFinity) ou de YouTube (Streamer.bot)
function evenement(sorte, d = {}) {
  const u = d.user || {}, cle = String(d.uniqueId || u.uniqueId || d.userId || u.userId || ''), pseudo = String(d.nickname || u.nickname || d.uniqueId || u.uniqueId || ''), qui = pseudoPropre(pseudo) ? pseudo : cle;
  if (bannis[cle]) return;
  const photo = cle && photoDe(d);
  if (photo) { const neuve = !profils.has(cle); if (profils.size > 500) profils.delete(profils.keys().next().value); profils.set(cle, photo); if (neuve) for (const id of [cle, `lampe-${cle}`, `maison-${cle}`]) { const e = etiquettes.get(id); if (e) mettrePhoto(e.querySelector('img'), { cle, nom: '' }); } }
  if (sorte === 'chat') { venus.add(cle); surChat(cle, qui, d.comment); }
  else if (sorte === 'like') surLikes(d);
  else if (!cle) return;
  else if (sorte === 'member' || sorte === 'join') surArrivee(cle, qui);
  else if (sorte === 'follow' || sorte === 'subscribe') surAbonne(cle, qui);
  else if (sorte === 'share') { const v = quiEst(cle) || { cle, nom: nomDe(cle, qui) }; afficher({ v: enScene(v), gros: X.merci(raccourcir(v.nom, 13)), petit: X.partage, rang: 1 }); }
  else if (sorte === 'gift') {
    if ((d.giftType ?? d.giftDetails?.giftType) === 1 && d.repeatEnd === false) return; // une série de roses : on attend la fin
    surCadeau(cle, qui, d);
  }
}
function evenementYouTube(type, d) {
  const u = d.user || {}, nom = String(u.name || d.userName || d.displayName || '?'), p = { uniqueId: String(u.id || d.userId || nom), nickname: nom, profilePictureUrl: photoDe(d) };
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
  } catch (e) { console.warn('Village :', e); }
}
let chatOk = false;
function etatChat(ok) {
  chatOk = ok;
  const e = $('.visa-etat');
  e.textContent = essai ? X.essai : ok ? X.chatOk : X[youtube ? 'chatAttenteYT' : 'chatAttente'];
  e.classList.toggle('ok', ok || essai);
}
function brancherChat() {
  const ou = parametres.get('chat') || (youtube ? STREAMERBOT : TIKFINITY);
  let essais = 0;
  (function ouvrir() {
    let ws;
    try { ws = new WebSocket(ou); } catch { etatChat(false); setTimeout(ouvrir, 5000); return; }
    ws.onopen = () => { essais = 0; if (youtube) ws.send(JSON.stringify({ request: 'Subscribe', id: 'live', events: { YouTube: EVENEMENTS_YOUTUBE } })); etatChat(true); };
    ws.onmessage = (m) => recu(m.data);
    ws.onclose = () => { etatChat(false); setTimeout(ouvrir, Math.min(10000, 1500 * ++essais)); };
  })();
}
/** Le mode essai : de faux spectateurs, avec leurs vraies manières (&essai=40 : une foule). */
function fauxSpectateurs() {
  const noms = ['sakura.dreams', 'mike_travels', 'yuki22', 'Léa', 'tokyo_nights', 'ramen_lover', 'Kenji', 'emma', 'onsen_addict', 'hana', 'leo.trip', 'mochi_cat', 'fuji.view', 'nora', 'Diego', 'priya', 'tom_b', 'さくら', 'Inès', 'bigfoot77'];
  const aiment = ['cats', 'music', 'sleeping', 'i love ramen', 'anime', 'nothing lol', 'dancing 💃', 'football', 'video games', 'my dog', 'coffee', 'hello', 'reading books', 'gardening', 'cars', 'i can fix computers', 'MONEY', 'horror movies', 'hiking', 'fishing with my dad', 'photography', 'cleaning', 'hot baths', 'samurai', 'chocolate cake please', 'making people laugh', 'stealing', 'being invisible', 'skibidi', 'snow', 'where is this?', '🔥🔥🔥', 'i work as a nurse', 'building houses', 'parties!!', 'lol'];
  const foule = Number(parametres.get('essai')) || 9, rythme = borner(foule / 30, 0.16, 1.6);
  let total = 0, k = 0;
  (function suivant() {
    for (let q = rythme; q > 0; q--) if (Math.random() < q) { const i = k++, nom = i < 20 ? noms[i] : `${noms[i % 20]}${i}`; evenement('chat', { uniqueId: nom, nickname: nom, comment: hasard(aiment) }); }
    const ici = [...gens.values()].filter((v) => !v.bete), v = ici.length && hasard(ici), p = v && { uniqueId: v.cle, nickname: v.nom };
    if (p && Math.random() < 0.16) evenement('chat', { ...p, comment: hasard(['dance', 'i love this village', 'best job ever', 'jump', 'hi mom', 'fuck you', 'where is the soup', 'banzai', 'hello', 'i am cold']) });
    if (Math.random() < 0.1) { const x = `${hasard(noms)}${Math.floor(Math.random() * 90)}`; evenement('member', { uniqueId: x, nickname: x }); }
    if (p && Math.random() < 0.02) evenement('follow', p);
    if (Math.random() < 0.014) { const [giftName, diamondCount, giftType] = hasard([['Rose', 1, 1], ['Rose', 1, 1], ['Rose', 1, 1], ['Perfume', 20, 2], ['Paper Crane', 99, 2]]), q = hasard(noms), x = p && Math.random() < 0.5 ? p : { uniqueId: q, nickname: q }; evenement('gift', { ...x, giftName, diamondCount, giftType, repeatCount: giftType === 1 ? 1 + Math.floor(Math.random() * 5) : 1, repeatEnd: true }); }
    total += Math.floor(Math.random() * 5);
    evenement('like', { ...(p || {}), likeCount: 8, totalLikeCount: total });
    setTimeout(suivant, 1000);
  })();
}

// ================ Le son
const Contexte = window.AudioContext || window.webkitAudioContext, ctx = Contexte ? new Contexte() : null;
const son = creerSons(ctx, () => racine.classList.contains('repete'));
const audio = new Audio(), musique = parametres.get('musique') !== 'non';
audio.volume = 0.26; // (ensuite, paroles.js : elle baisse sous les voix)
const paroles = creerParoles(ctx, { musique: audio, carillon: () => son('carillon'), surAnnonce: annonceEcrite });
try { paroles.regler(JSON.parse(localStorage.getItem(MEMO_SON)) || {}); } catch { /* pas grave */ }
/** D'où viennent les musiques : leurs licences demandent de le dire. Sur le rideau, sur la pause, et dans la régie. */
let credits = '', morceaux = [], rangMusique = 0;
function ecrireCredits(auteurs = []) {
  const m = auteurs.length ? `${X.musiques}${deuxPoints} ${auteurs.map((a) => `${a.nom} (${new URL(a.site).host})`).join(', ')}, ${auteurs[0].licence}.` : '';
  credits = m;
  for (const e of $$('.visa-credits')) e.textContent = credits;
}
ecrireCredits();
function morceauSuivant() { if (morceaux.length) { audio.src = `/${morceaux[rangMusique++ % morceaux.length].fichier}`; audio.play().catch(() => {}); } }
audio.addEventListener('ended', morceauSuivant);
audio.addEventListener('error', () => setTimeout(morceauSuivant, 1000));
if (musique) fetch('/data/musique.json').then((r) => r.json()).then((d) => {
  ecrireCredits(Object.values(d.auteurs || {}).filter((a) => a.licence));
  morceaux = (d.morceaux || []).filter((m) => !m.voix).sort(() => Math.random() - 0.5);
  morceauSuivant();
}).catch(() => {});
function debloquer() { ctx?.resume().catch(() => {}); if (musique && audio.paused && audio.src) audio.play().catch(() => {}); } // (un navigateur attend parfois un clic)
addEventListener('pointerdown', debloquer); addEventListener('keydown', debloquer); debloquer();

// ================ La régie : la page dépose ce qui se passe, et vient chercher les ordres
function oublier(cle) {
  for (let i = file.length; i--;) if (file[i].cle === cle) file.splice(i, 1);
  gens.delete(cle); memo.gens = memo.gens.filter((g) => g.cle !== cle); prioritaires.delete(cle);
  scene.enlever(cle); montrerFile(); garder();
}
function bannir(cle) {
  bannis[cle] = quiEst(cle)?.nom || cle;
  profils.delete(cle);
  try { localStorage.setItem(MEMO_BANNIS, JSON.stringify(bannis)); } catch { /* pas grave */ }
  if (courants.some((v) => v.cle === cle)) { saut++; taire(); }
  oublier(cle);
  memo.lanternes = memo.lanternes.filter((x) => x.cle !== cle); memo.maisons = memo.maisons.filter((x) => x.cle !== cle); garder();
  scene.lanternes(memo.lanternes); scene.maisons(memo.maisons);
  for (const l of [volets, bandeaux, nouveaux, evenements]) for (let i = l.length; i--;) if ((l[i].cle || l[i].v?.cle) === cle) l.splice(i, 1);
}
function obeir(o) {
  const cle = String(o.cle || ''), prevoir = (sorte) => { if (!evenements.some((e) => e.sorte === sorte)) evenements.push({ sorte }); };
  if (o.ordre === 'pause') { enPause = !enPause; racine.classList.toggle('en-pause', enPause); if (enPause) paroles.taire(); }
  else if (o.ordre === 'passer') { if (cle) { if (gens.has(cle) || file.some((v) => v.cle === cle)) oublier(cle); } else { saut++; paroles.taire(); } }
  else if (o.ordre === 'appeler') { const v = file.find((x) => x.cle === cle); if (v) { file.splice(file.indexOf(v), 1); v.rang = 2; file.unshift(v); montrerFile(); } }
  else if (o.ordre === 'bannir' && cle && !cle.startsWith('ami-')) bannir(cle);
  else if (o.ordre === 'saison') { memo.saison = (memo.saison + 1) % 4; memo.dans = PAR_SAISON; if (!memo.saison) memo.annee++; garder(); prevoir('saison'); }
  else if (o.ordre === 'fete' || o.ordre === 'expliquer') prevoir(o.ordre === 'fete' ? 'fete' : 'explique');
  else if (o.ordre === 'effet') scene.confettis(90);
  else if (o.ordre === 'recommencer') { Object.assign(memo, structuredClone(VIERGE), { suivis: memo.suivis, pieces: memo.pieces, tenues: memo.tenues, cachees: memo.cachees }); garder(); location.reload(); }
  else if (o.ordre === 'photos') { photosOk = !photosOk; refairePhotos(); }
  else if (o.ordre === 'photo' && cle) { if (!cachees.delete(cle)) cachees.add(cle); memo.cachees = [...cachees]; garder(); refairePhotos(); }
  else if (o.ordre === 'reglage') { paroles.regler(o); try { localStorage.setItem(MEMO_SON, JSON.stringify(paroles.reglages())); } catch { /* pas grave */ } }
  else if (['cadeau', 'abonne', 'arrivee'].includes(o.ordre)) {
    const nom = String(o.nom || 'Test'), c = cle || connus.get(nom.toLowerCase()) || `essai-${nom}`, p = { uniqueId: c, nickname: quiEst(c)?.nom || nom };
    if (o.ordre === 'abonne') memo.suivis = memo.suivis.filter((x) => x !== c);
    if (o.ordre === 'arrivee') venus.delete(c);
    if (o.ordre === 'cadeau') evenement('gift', { ...p, giftName: 'bonus', diamondCount: Number(o.pieces) || 1, giftType: 2, repeatEnd: true }); else evenement(o.ordre === 'abonne' ? 'follow' : 'member', p);
  } else if (o.ordre === 'essai' && o.texte) { const nom = String(o.nom || 'Test'); evenement('chat', { uniqueId: connus.get(nom.toLowerCase()) || `essai-${nom}`, nickname: nom, comment: String(o.texte) }); }
}
const resume = () => {
  const c = courants[0], personne = (v) => ({ cle: v.cle, nom: v.nom, bete: !!v.bete, photo: profils.get(v.cle) || null, cachee: cachees.has(v.cle) });
  return {
    vu: Date.now(), jeu: 'village', cadence: cadence(), credits, langue, youtube, phase: racine.dataset.phase, pause: enPause, chat: essai ? 'essai' : chatOk ? 'ok' : 'attente', son: ctx?.state === 'running',
    likes, palier, aLire, venus: venus.size, reglages: paroles.reglages(), quiParle: paroles.quiParle(), photos: photosOk, alertes,
    habitants: memo.venus, ouverts: memo.ouverts.length, manquent: manquent().map((id) => ({ nom: METIERS[id].fr, mot: METIERS[id].ecris[langue] })), saison: SAISONS[memo.saison].fr, dans: memo.dans, annee: memo.annee,
    courant: c ? { ...personne(c), texte: c.texte, metier: c.pret ? METIERS[c.pret.metier].fr : null, autres: courants.length - 1 } : null,
    file: file.map((v) => ({ ...personne(v), texte: v.texte, rang: v.rang })),
    gens: [...gens.values()].filter((v) => !v.bete).sort((x, y) => (y.n || 0) - (x.n || 0)).slice(0, 60).map((v) => ({ ...personne(v), metier: METIERS[v.metier].fr, niveau: v.niveau, n: v.n })),
  };
};
(async function ecouterLaRegie() {
  let dernier = null;
  for (;;) {
    try {
      fetch('/visa/api/etat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resume()) }).catch(() => {});
      const r = await (await fetch(`/visa/api/ordre${dernier === null ? '' : `?apres=${dernier}`}`)).json();
      if (dernier !== null) for (const o of r.ordres) { try { obeir(o); } catch (e) { console.warn('Village, ordre :', e); } }
      dernier = r.numero;
    } catch { /* le serveur est arrêté : on continue sans régie */ }
    await new Promise((ok) => setTimeout(ok, 400));
  }
})();

// ================ C'est parti
/** La répétition, derrière le rideau : chaque plan, chaque saison, chaque atelier. Sans elle, la première fois s'arrête net. */
async function repeter() {
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms)), un = { cle: 'repetition', nom: 'Bunbuku', metier: null };
  racine.classList.add('repete');
  for (const t of [null, ...ordreTenues]) scene.portrait({ cle: 'vitrine', nom: '', tenue: t });
  for (const id of LES_METIERS) { scene.preparer(id); await pause(30); }
  scene.file([un]);
  scene.repeter(true);
  for (const [plan, s, h] of [['porte', 0, 0], ['parle', 1, 0.42], ['village', 2, 0.68], ['haut', 3, 0.9], ['fete', 0, 0.68]]) { scene.sauterA(plan); scene.saison(s, true); scene.heure(h, true); scene.confettis(20); scene.feu(); await pause(280); }
  for (const id of LES_METIERS) { scene.habiller({ ...un, metier: id }); await pause(45); }
  for (const t of ordreTenues) { scene.habiller({ ...un, tenue: t }); await pause(60); }
  scene.repeter(false); scene.enlever('repetition');
  phase('porte'); carte({ sorte: 'personne', v: { cle: 'x', nom: 'x' }, gros: 'x', texte: 'x' }); plaquer('chats'); await pause(120);
  carte({ sorte: 'cherche', kanji: LES_METIERS.map((id) => METIERS[id].kanji).join(''), gros: X.titre }); await pause(120);
  phase('attente');
  racine.classList.remove('repete');
}
etatChat(false);
majLikes(); majComptes();
{ // la vignette des tenues : un personnage en samouraï, en ninja…
  const img = $('[data-palier="tenue"] img');
  if (img) { let k = 0; const t = () => { img.src = scene.portrait({ cle: 'vitrine', nom: '', tenue: ordreTenues[k++ % ordreTenues.length] }); }; setTimeout(t, 300); setInterval(t, 3000); }
}
// ---- Le jour et la nuit passent (cinq minutes) ; la fête se passe toujours la nuit
setInterval(() => {
  if (enPause || enFete || racine.dataset.phase === 'attente') return;
  jour += 1 / JOUR;
  const boucle = jour >= 1; if (boucle) jour -= 1;
  scene.heure(jour < 0.62 ? jour * 0.55 : 0.341 + ((jour - 0.62) / 0.38) * 0.659, boucle);
}, 1000);
(async () => {
  await document.fonts.ready.catch(() => {});
  if (parametres.get('repetition') !== 'non') await repeter().catch((e) => { console.warn('Village, répétition :', e); racine.classList.remove('repete'); });
  // le village du jour revient comme il était
  scene.saison(memo.saison, true); scene.heure(0, true); scene.sauterA('village');
  for (const id of memo.ouverts) scene.ouvrir(id, true);
  for (const g of [...memo.gens].reverse()) { const v = { ...g, entre: true, parti: true, vu: maintenant() }; gens.set(v.cle, v); scene.poser(enScene(v)); }
  scene.lanternes(memo.lanternes); scene.maisons(memo.maisons); majComptes();
  if (memo.venus) expliqueA = maintenant() - 200;
  await paroles.chaude('Welcome to the village.', langue, 25); // (sous le rideau : le moteur des voix se charge)
  phase('calme');
  if (essai) fauxSpectateurs(); else brancherChat();
  for (;;) {
    try {
      const e = evenements.shift();
      if (e) await ({ fete: feter, saison: changerDeSaison, maitre: promouvoir, maison: montrerMaison, explique: expliquer })[e.sorte](e);
      else if (file.length >= TROIS) await passageATrois(file.splice(0, 3));
      else if (file.length) await passage(file.shift());
      else await calme();
    } catch (e) {
      console.warn('Village :', e);
      taire(); courants = []; enFete = false;
      await new Promise((ok) => setTimeout(ok, 1500));
    }
  }
})().catch((e) => console.error('Village :', e));

// pour la console et les essais : window.live.chat('pseudo', 'cats'), window.live.evenement('like', { totalLikeCount: 500 })
window.live = { paroles, scene, gens, file, evenements, memo: () => memo, entretien, sujetDe, obeir, carte, etat: resume, evenement, chat: (nom, texte) => evenement('chat', { uniqueId: nom, nickname: nom, comment: texte }) };
