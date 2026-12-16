// ================================================================
//  Le live « Climb Mount Fuji » (2026-12-16, le propriétaire : « tu peux passer au prochain live, la montée du mont Fuji »).
//  Une expédition = dix questions sur le Japon, cinq minutes, du soir au lever du soleil. Le spectateur écrit A, B, C ou D dans le
//  chat ; s'il a raison, son personnage monte le sentier : sa hauteur EST son score. Deux équipes, 紅 rouge et 白 blanc (comme
//  au 紅白, le grand concours du Nouvel An) ; la plus haute en moyenne plante son drapeau au sommet, puis on recommence.
//
//    montagne.js    la montagne, les grimpeurs et Bunbuku sur son nuage (3D)
//    questions.js   les questions ; repliques.js : ce que disent Bunbuku et l'annonceuse ; sons.js : les bruits
//    regie.html     la télécommande de l'animateur (http://localhost:8131/regie)
//    et, partagés avec le live « Visa for Japan » : /visa/cadence.js, paroles.js, personnel.js, filtre.js, cadeaux.js, visa.css
//
//  Adresses : /index.html?live (anglais), ?live=fr ; &essai (de faux spectateurs) ; &youtube (le chat YouTube par Streamer.bot) ;
//  &likes=300 (le premier palier) ; &musique=non ; &repetition=non (sans la répétition derrière le rideau) ; &vite (questions de 8 s).
//  Les commentaires, cadeaux, abonnements et « j'aime » arrivent par TikFinity (ws://localhost:21213).
//
//  Le retard du live : un spectateur voit l'écran 3 à 8 s après nous. Une réponse reste donc acceptée TARD secondes après la
//  fermeture : chez lui, la réponse n'est pas encore affichée.
// ================================================================
import { cadence } from '/visa/cadence.js'; // (en premier : un rythme régulier, pour la capture de LIVE Studio)
import { echapper } from '/commun.js';
import { PREFECTURES, chargerPrefectures } from '/regions.js';
import { creerMontagne, BETES, DEPART, SOMMET, EQUIPES } from '/fuji/montagne.js';
import { creerQuestions } from '/fuji/questions.js';
import { direGuide, STATIONS, ANNONCES } from '/fuji/repliques.js';
import { creerSons } from '/fuji/sons.js';
import { creerParoles } from '/visa/paroles.js';
import { decouper, nomDit } from '/visa/personnel.js';
import { piecesDe } from '/visa/cadeaux.js';
import { verifier, pseudoPropre, messagePropre } from '/visa/filtre.js';
import { MISSIONS, JAMAIS } from '/visa/missions.js';

// ---- Les règles du jeu (tout se change ici)
const METRES = 75, BONUS = [20, 12, 6]; // une bonne réponse ; en plus pour les trois premiers
const TEMPS = { question: 18, mot: 24, derniere: 18 }, TARD = 3; // secondes pour répondre, et encore un peu (le retard du live)
const VITE = 9; // s : si tous ceux qui jouent ont répondu, la question se ferme plus tôt, mais jamais avant
const REVELE = 6.4; // s au moins, la bonne réponse à l'écran
const ABONNE = 30, ONIGIRI = 30; // mètres : s'abonner (une fois par jour) ; une boule de riz (une par question)
const CADEAUX = { onigiri: 1, ailes: 10, fanion: 99 }, SAC = 20; // pièces (additionnées dans la journée) ; boules de riz au plus dans le sac
const EN_SCENE = 30, CALMES = 12; // grimpeurs dessinés au plus ; à partir de combien de joueurs les compagnons de la balade rentrent chez eux
const MEMO = 'fujiJour', MEMO_BANNIS = 'fujiBannis', MEMO_SON = 'fujiSon'; // localStorage ; fujiJour est effacé le lendemain
const TIKFINITY = 'ws://localhost:21213/', STREAMERBOT = 'ws://127.0.0.1:8080/', EVENEMENTS_YOUTUBE = ['Message', 'SuperChat', 'SuperSticker', 'NewSponsor', 'MembershipGift', 'NewSubscriber'];
const LETTRES = ['A', 'B', 'C', 'D'], CHIFFRES_KANJI = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '頂'];
const AMIS = { kon: 'Kon', pon: 'Pon', chapu: 'Chapu', gao: 'Gao', fuwa: 'Fuwa', saya: 'Saya' };
const ADRESSE = 'map.randomjapanplace.com';

const TEXTES = {
  en: {
    titre: 'Climb Mount Fuji', consigne: 'Write A, B, C or D in the chat', prepare: 'Bunbuku is tying his sandals…',
    astuces: ['Right answer: your climber goes up', 'Follow: +30 m', 'Write red or white to pick your team', 'Write yahoo to wake the mountain'], astucesCadeaux: ['1 Rose (18+): a rice ball, +30 m', '10 Roses (18+): tengu wings all day', '99 coins (18+): your flag at the summit'],
    question: (n) => `Question ${n}`, sur: 'of 10', derniere: 'Last question', reponds: 'Your first answer counts', ecris: 'Write the word in the chat', reponses: (n) => (n > 1 ? 'answers' : 'answer'), justes: (n, m) => (n ? `${n} ${n > 1 ? 'climbers go' : 'climber goes'} up: +${m} m` : 'Nobody goes up this time'),
    equipe: { rouge: 'red', blanc: 'white' }, equipes: { rouge: 'Red', blanc: 'White' }, lEquipe: { rouge: 'Red team', blanc: 'White team' }, m: 'm', nombre: (n) => n.toLocaleString('en-US'),
    rejoint: (e) => `joins the ${e} team`, change: (e) => `is now in the ${e} team`, premier: (nom) => `${nom} was first`, station: (nom) => `${nom} gets there first`,
    bienvenue: (noms, n) => `Welcome, ${noms}${n ? ` +${n}` : ''}!`, suit: (nom) => `${nom} follows!`, merci: (nom) => `Thank you, ${nom}!`, partage: 'Thank you for sharing',
    onigiri: (n) => (n > 1 ? `${n} rice balls: +30 m at each question` : 'A rice ball: +30 m'), sacPlein: 'The bag is full: 20 rice balls',
    bandeau: { ailes: ['Wings of the tengu', 'For the whole day, and +60 m now'], fanion: ['A flag at the summit', 'It stays there all day'], vent: ['Tailwind', 'The next question counts double'] },
    likes: (n, b) => `${n} / ${b} likes: double metres`, yahoo: (nom) => `${nom} shouts: yahoo!`, banzai: 'Write banzai!',
    gagne: (e) => `${e} wins the climb`, expedition: (n) => `Climb no. ${n}`, bons: (n) => `${n} / 10`, record: (nom, m) => `Record of the day: ${nom}, ${m} m`, sommets: 'Summits today',
    surCarte: `On my map: ${ADRESSE}, link in bio`, surCarteYT: `On my map: ${ADRESSE}`,
    cadeaux: 'Gifts', somme: '1 Rose = 1 coin. They add up all day.', gains: { onigiri: ['1 Rose', 'rice ball, +30 m'], ailes: ['10 Roses', 'tengu wings'], fanion: ['99 coins', 'flag at the top'] },
    pause: 'Short break at the hut. Back in a minute.', credits: 'Map data', musiques: 'Music',
    chatOk: 'chat connected', chatAttente: 'waiting for TikFinity', chatAttenteYT: 'waiting for Streamer.bot', essai: 'test mode (fake viewers)', anonyme: (n) => `Climber ${n}`, balade: 'From my 3D walk',
  },
  fr: {
    titre: 'Grimpe le mont Fuji', consigne: 'Écris A, B, C ou D dans le chat', prepare: 'Bunbuku attache ses sandales…',
    astuces: ['Bonne réponse : ton grimpeur monte', 'Abonne-toi : +30 m', 'Écris rouge ou blanc pour ton équipe', 'Écris yahoo pour réveiller la montagne'], astucesCadeaux: ['1 Rose (18+) : boule de riz, +30 m', '10 Roses (18+) : les ailes du tengu', '99 pièces (18+) : ton fanion au sommet'],
    question: (n) => `Question ${n}`, sur: 'sur 10', derniere: 'Dernière question', reponds: 'Ta première réponse compte', ecris: 'Écris le mot dans le chat', reponses: (n) => (n > 1 ? 'réponses' : 'réponse'), justes: (n, m) => (n ? `${n} ${n > 1 ? 'grimpeurs montent' : 'grimpeur monte'} : +${m} m` : 'Personne ne monte cette fois'),
    equipe: { rouge: 'rouge', blanc: 'blanche' }, equipes: { rouge: 'Rouges', blanc: 'Blancs' }, lEquipe: { rouge: 'Équipe rouge', blanc: 'Équipe blanche' }, m: 'm', nombre: (n) => n.toLocaleString('fr-FR').replace(/\s/g, ' '),
    rejoint: (e) => `rejoint l’équipe ${e}`, change: (e) => `passe dans l’équipe ${e}`, premier: (nom) => `${nom} en premier`, station: (nom) => `${nom} y arrive en premier`,
    bienvenue: (noms, n) => `Bienvenue, ${noms}${n ? ` +${n}` : ''} !`, suit: (nom) => `${nom} s’abonne !`, merci: (nom) => `Merci, ${nom} !`, partage: 'Merci pour le partage',
    onigiri: (n) => (n > 1 ? `${n} boules de riz : +30 m par question` : 'Une boule de riz : +30 m'), sacPlein: 'Le sac est plein : 20 boules de riz',
    bandeau: { ailes: ['Les ailes du tengu', 'Pour toute la journée, et +60 m'], fanion: ['Un fanion au sommet', 'Il y reste toute la journée'], vent: ['Vent dans le dos', 'La prochaine question compte double'] },
    likes: (n, b) => `${n} / ${b} j’aime : mètres doublés`, yahoo: (nom) => `${nom} crie : yahoo !`, banzai: 'Écris banzai !',
    gagne: (e) => `${e} : victoire`, expedition: (n) => `Montée n° ${n}`, bons: (n) => `${n} / 10`, record: (nom, m) => `Record du jour : ${nom}, ${m} m`, sommets: 'Sommets du jour',
    surCarte: `Sur ma carte : ${ADRESSE}, lien en bio`, surCarteYT: `Sur ma carte : ${ADRESSE}`,
    cadeaux: 'Cadeaux', somme: '1 Rose = 1 pièce. Tout s’additionne.', gains: { onigiri: ['1 Rose', 'boule de riz, +30 m'], ailes: ['10 Roses', 'ailes du tengu'], fanion: ['99 pièces', 'fanion au sommet'] },
    pause: 'Petite pause au refuge. De retour dans une minute.', credits: 'Carte', musiques: 'Musique',
    chatOk: 'chat branché', chatAttente: 'en attente de TikFinity', chatAttenteYT: 'en attente de Streamer.bot', essai: 'mode essai (faux spectateurs)', anonyme: (n) => `Grimpeur ${n}`, balade: 'De ma balade 3D',
  },
};
const parametres = new URLSearchParams(location.search), langue = parametres.get('live') === 'fr' ? 'fr' : 'en', X = TEXTES[langue];
const essai = parametres.has('essai'), youtube = parametres.has('youtube'), deuxPoints = langue === 'fr' ? ' :' : ':';
if (parametres.has('vite')) Object.assign(TEMPS, { question: 8, mot: 10, derniere: 8 });
const raccourcir = (s, n = 18) => { const l = [...String(s)]; return l.length > n ? `${l.slice(0, n - 1).join('').trimEnd()}…` : String(s); };
const borner = (x, a, b) => Math.max(a, Math.min(b, x)), hasard = (l) => l[Math.floor(Math.random() * l.length)], maintenant = () => performance.now() / 1000;
const simple = (s) => String(s).normalize('NFKC').replace(/\u{1F170}/gu, 'A').replace(/\u{1F171}/gu, 'B').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ================ L'écran : une colonne 9:16, 1 rem = 10 unités de 1080 (comme le live « Visa »)
document.documentElement.lang = langue;
document.title = X.titre;
document.body.classList.add('mode-live');
const racine = document.createElement('div');
racine.className = 'live visa fuji';
racine.dataset.phase = 'attente';
const ONIGIRI_SVG = '<svg viewBox="0 0 60 60"><path d="M30 8c5 0 9 5 13 13s11 17 8 24-9 7-21 7-18 0-21-7 4-16 8-24 8-13 13-13z" fill="#fffaf0" stroke="#35251a" stroke-width="2.6"/><path d="M20 36h20v16H20z" fill="#26342f"/></svg>';
const FANION_SVG = '<svg viewBox="0 0 60 60"><path d="M17 6v50" stroke="#8a5f12" stroke-width="4" stroke-linecap="round"/><path d="M19 9h24c-3 7-3 12 0 18s3 14 0 20H19z" fill="#a8321f" stroke="#35251a" stroke-width="2.2"/><circle cx="30" cy="27" r="7" fill="#f6eedb"/></svg>';
racine.innerHTML = `
  <div class="live-boite">
    <canvas class="fuji-scene"></canvas>
    <div class="visa-noms"></div>
    <header class="visa-tete">
      <div class="visa-volet">
        <div class="visa-face une"><img class="visa-logo" alt="" src="/img/logo.jpg"><div class="visa-tete-textes"><b>${echapper(X.titre)}</b><span class="visa-consigne">${echapper(X.consigne)}</span></div></div>
        <div class="visa-face deux"><span class="visa-vignette"></span><div class="visa-tete-textes"><b></b><span></span></div></div>
      </div>
      <div class="fuji-equipes">${['rouge', 'blanc'].map((e) => `<p data-equipe="${e}"><i lang="ja">${EQUIPES[e].kanji}</i><b class="rouleau"></b><small>${X.m}</small></p>`).join('')}</div>
      <div class="fuji-baton">${CHIFFRES_KANJI.map((k, i) => `<i lang="ja" data-n="${i + 1}"${i === 4 ? ' data-fois="×3"' : i === 9 ? ' data-fois="×6"' : ''}><b>${k}</b></i>`).join('')}</div>
      <div class="visa-likes" hidden><i></i><span></span></div>
    </header>
    <section class="fuji-question">
      <p class="fuji-qtete"><b></b><span></span><em></em></p>
      <p class="fuji-secondes"><b></b></p>
      <div class="fuji-corps">
        <div class="fuji-image"><img alt=""><b lang="ja"></b><svg></svg></div>
        <div class="fuji-textes">
          <h2></h2>
          <ol>${LETTRES.map((l) => `<li><i>${l}</i><span></span><small></small></li>`).join('')}</ol>
          <div class="fuji-mot"><p class="fuji-cases"></p><p class="fuji-lettres"></p></div>
        </div>
      </div>
      <p class="fuji-pied"><span></span><small><b class="rouleau"></b> <em></em></small></p>
      <i class="fuji-temps"></i>
    </section>
    <section class="fuji-podium"><p class="fuji-ptete"><i lang="ja"></i><b></b><span></span></p><ol></ol><p class="fuji-record"></p></section>
    <p class="visa-bulle"><span></span></p>
    <p class="visa-annonce"><i lang="ja">案内</i><span></span></p>
    <svg class="visa-queue" viewBox="0 0 1080 1920"><path/></svg>
    <section class="visa-banniere"><img alt="" referrerpolicy="no-referrer"><div><b></b><span></span><small></small></div><i lang="ja"></i></section>
    <p class="visa-pause">${echapper(X.pause)}<small class="visa-credits"></small></p>
    ${youtube ? '' : `<section class="visa-cadeaux"><h3>${echapper(X.cadeaux)}<small>18+</small></h3>
      ${Object.entries(X.gains).map(([id, [a, b]]) => `<p data-palier="${id}"><span class="visa-vignette">${id === 'onigiri' ? ONIGIRI_SVG : id === 'fanion' ? FANION_SVG : '<img alt="">'}</span><span><b>${echapper(a)}</b>${echapper(b)}</span></p>`).join('')}
      <small>${echapper(X.somme)}</small></section>`}
    <p class="visa-etat"></p>
    <div class="fuji-nuage"><svg viewBox="0 0 1080 2900" preserveAspectRatio="none"><path class="trait"/><path/></svg></div>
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
{ // le nuage qui cache la redescente : les bancs de brume aux bouts ronds des paravents, comme autour de la montagne
  const banc = ([x1, x2, y, h]) => `M ${x1 + h / 2} ${y} H ${x2 - h / 2} a ${h / 2} ${h / 2} 0 0 1 0 ${h} H ${x1 + h / 2} a ${h / 2} ${h / 2} 0 0 1 0 ${-h} Z`;
  const bancs = [[-300, 560, 330, 190], [430, 1400, 180, 190], [640, 960, 40, 120], [120, 1400, 460, 2000], [-300, 900, 470, 1990], [-300, 700, 2400, 190], [520, 1400, 2330, 200], [200, 470, 2640, 120]];
  for (const p of document.querySelectorAll('.fuji-nuage path')) p.setAttribute('d', bancs.map((b) => (b[3] > 400 ? `M -20 ${b[2]} H 1100 V ${b[2] + b[3]} H -20 Z` : banc(b))).join(' '));
}
const scene = creerMontagne($('.fuji-scene'));

// ================ La mémoire du jour (un rechargement la garde, le lendemain l'efface)
const VIERGE = { expedition: 0, sommets: { rouge: 0, blanc: 0 }, record: null, suivis: [], pieces: {}, ailes: [], fanions: [], passees: [], cachees: [], regle: false };
let memo = { jour: new Date().toLocaleDateString('sv'), ...structuredClone(VIERGE) };
try { const m = JSON.parse(localStorage.getItem(MEMO)); if (m?.jour === memo.jour && !essai) memo = { ...memo, ...m }; } catch { /* pas grave */ }
const garder = () => { if (!essai) try { localStorage.setItem(MEMO, JSON.stringify(memo)); } catch { /* pas grave */ } };
let bannis = {};
try { bannis = JSON.parse(localStorage.getItem(MEMO_BANNIS)) || {}; } catch { /* pas grave */ }

// ================ Les grimpeurs
const joueurs = new Map(); // clé → { cle, nom, equipe, alt, bons, serie, sac, montee (sa dernière expédition), derniere (sa dernière question), bete }
const partie = { n: 0, question: null, total: 0, compte: 0, stations: new Set(), cites: new Map(), mene: null }; // compte : les questions depuis l'ouverture
const reponses = new Map(); // clé → { j, i (son choix), juste, t }
const vrais = () => [...joueurs.values()].filter((j) => !j.bete);
const enScene = (j) => ({ cle: j.cle, nom: j.nom, equipe: j.equipe, ailes: memo.ailes.includes(j.cle), ...(j.bete ? { bete: j.bete } : {}) });
const dansLaMontee = (j) => j.montee === partie.n;
const moyenne = (e) => { const l = [...joueurs.values()].filter((j) => j.equipe === e && dansLaMontee(j)); return l.length ? l.reduce((a, j) => a + j.alt, 0) / l.length : DEPART; };
function equipeLaPlusPetite() {
  const n = (e) => vrais().filter((j) => j.equipe === e).length, d = n('rouge') - n('blanc');
  return d < 0 ? 'rouge' : d > 0 ? 'blanc' : moyenne('rouge') <= moyenne('blanc') ? 'rouge' : 'blanc';
}
/** Le joueur de cette clé ; nouveau, il rejoint la plus petite équipe. */
function joueur(cle, pseudo, bete = null) {
  let j = joueurs.get(cle);
  if (!j) { j = { cle, nom: bete ? AMIS[bete] : nomDe(cle, pseudo), equipe: equipeLaPlusPetite(), alt: DEPART, bons: 0, serie: 0, sac: 0, montee: 0, derniere: -99, bete, vu: maintenant() }; joueurs.set(cle, j); }
  return j;
}
/** Il entre dans la montée en cours : à la hauteur moyenne de son équipe (arriver tard ne fait perdre personne). */
function entrer(j) {
  if (dansLaMontee(j)) return false;
  const alt = partie.question?.n > 1 ? Math.round(moyenne(j.equipe) / 5) * 5 : DEPART, avant = j.montee;
  Object.assign(j, { alt, bons: 0, serie: avant === partie.n - 1 ? j.serie : 0, montee: partie.n });
  montrer(j);
  return avant === 0;
}
function montrer(j) {
  if (scene.present(j.cle)) { scene.allerA(j.cle, j.alt); return; }
  const ici = scene.tetes().map((t) => joueurs.get(t.cle)).filter((x) => x && !x.bete);
  if (ici.length >= EN_SCENE) { const v = ici.sort((a, c) => a.derniere - c.derniere)[0]; scene.enlever(v.cle); }
  scene.ajouter(enScene(j), j.alt);
}
function retirer(cle) { joueurs.delete(cle); reponses.delete(cle); scene.enlever(cle); majEquipes(); }
function gagner(j, m, quoi = '') {
  const avant = j.alt;
  j.alt = Math.min(SOMMET, Math.round(j.alt + m));
  scene.allerA(j.cle, j.alt);
  const e = etiquettes.get(j.cle);
  if (e && j.alt > avant) { const s = e.querySelector('em'); s.textContent = `+${j.alt - avant}${quoi}`; e.classList.remove('monte'); void e.offsetWidth; e.classList.add('monte'); clearTimeout(e.fin); e.fin = setTimeout(() => e.classList.remove('monte'), 3200); }
}
/** Les compagnons de la balade tiennent compagnie tant qu'il y a peu de monde : deux dans chaque équipe. */
function compagnons() {
  const foule = vrais().filter((j) => j.montee >= partie.n - 1).length, amis = [...joueurs.values()].filter((j) => j.bete);
  if (foule >= CALMES) { for (const j of amis) retirer(j.cle); return; }
  ['kon', 'pon', 'chapu', BETES[3 + (partie.n % 3)]].forEach((id, i) => {
    const cle = `ami-${i}`;
    if (joueurs.get(cle)?.bete !== id) { if (joueurs.has(cle)) retirer(cle); joueur(cle, '', id); }
    Object.assign(joueurs.get(cle), { equipe: i % 2 ? 'blanc' : 'rouge', montee: partie.n, alt: DEPART, bons: 0, serie: 0 });
    montrer(joueurs.get(cle));
  });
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
const refairePhotos = () => { for (const [cle, e] of etiquettes) { const j = joueurs.get(cle); if (j) mettrePhoto(e.querySelector('img'), enScene(j)); } };

// ---- Au-dessus des têtes : la photo cerclée aux couleurs de l'équipe ; le nom des premiers, et de ceux qui viennent de répondre
const etiquettes = new Map();
(function suivreLesTetes() {
  requestAnimationFrame(suivreLesTetes);
  const vues = new Set(), places = [], tetes = scene.tetes(), w = scene.toile.clientWidth, h = scene.toile.clientHeight;
  for (const t of [...tetes, ...(racine.dataset.phase === 'sommet' || racine.dataset.phase === 'podium' ? scene.tetesFanions() : [])]) {
    vues.add(t.cle);
    let e = etiquettes.get(t.cle);
    if (!e) {
      e = document.createElement('span');
      e.innerHTML = '<img alt="" referrerpolicy="no-referrer"><b></b><em></em>';
      e.querySelector('b').textContent = raccourcir(t.v.nom, 13);
      e.dataset.equipe = t.v.equipe || '';
      if (t.v.bete) e.classList.add('ami');
      if (String(t.cle).startsWith('fanion-')) e.classList.add('offert');
      mettrePhoto(e.firstElementChild, t.v);
      $('.visa-noms').append(e);
      etiquettes.set(t.cle, e);
    }
    const dehors = t.y < h * 0.2 || t.y > h * 1.02 || t.x < -20 || t.x > w + 20;
    e.hidden = dehors;
    if (dehors) continue;
    places.push({ t, e, x: t.x / b.u, y: t.y / b.u - 24, rang: (e.classList.contains('monte') ? 0 : 100) + (t.v.bete ? 50 : 0) + (t.rang ?? 40) });
  }
  ranger(places);
  for (const [c, e] of etiquettes) if (!vues.has(c)) { e.remove(); etiquettes.delete(c); }
})();
/**
 * Quand ils sont serrés : chaque photo monte d'un cran si une autre est déjà là, et un nom ne s'écrit que s'il a sa place
 * (d'abord ceux qui viennent de marquer, puis les vrais joueurs, du plus haut au plus bas). En unités de la colonne.
 */
function ranger(places) {
  const photos = [], noms = [], touche = (a, l, marge = 0) => l.some((c) => Math.abs(a.x - c.x) < (a.l + c.l) / 2 - marge && Math.abs(a.y - c.y) < (a.h + c.h) / 2 - marge);
  places.sort((a, c) => a.rang - c.rang).forEach((p, i) => {
    const e = p.e, l = p.t.v.bete ? 56 : 62;
    let haut = 0, r;
    for (let k = 0; k < 5; k++) { r = { x: p.x, y: p.y - haut - l / 2, l, h: l }; if (!touche(r, photos, 8)) break; haut += 34; }
    // (en douceur : d'une image à l'autre, elle glisse vers sa place)
    e.leve = e.leve === undefined ? haut : e.leve + (haut - e.leve) * 0.12;
    photos.push({ ...r, y: p.y - e.leve - l / 2 });
    const n = { x: p.x, y: p.y - e.leve + 6, l: Math.min(170, [...p.t.v.nom].length * 13 + 24), h: 34 }, voit = !touche(n, photos.slice(0, -1), 4) && !touche(n, noms, 1);
    // (un nom déjà écrit ne clignote pas : il faut qu'il change d'avis un moment)
    e.avis = voit === e.classList.contains('nomme') ? 0 : (e.avis || 0) + 1;
    if (e.avis > 12 || e.avis === undefined) { e.classList.toggle('nomme', voit); e.avis = 0; }
    if (e.classList.contains('nomme')) noms.push(n);
    e.style.transform = `translate(${(p.x * b.u).toFixed(1)}px, ${((p.y - e.leve) * b.u).toFixed(1)}px) translate(-50%, -100%)`;
    e.style.zIndex = 60 - i;
  });
}
/** Son équipe ou sa tenue a changé : on le redessine. */
function rhabiller(j) {
  scene.rhabiller(enScene(j));
  const e = etiquettes.get(j.cle);
  if (e) { e.dataset.equipe = j.equipe; mettrePhoto(e.firstElementChild, enScene(j)); }
}

// ---- Les compteurs : les chiffres tournent
function rouler(e, n) {
  const t = String(n), chiffres = Array.from({ length: 10 }, (_, i) => i).join('<br>');
  while (e.children.length > t.length) e.firstElementChild.remove();
  while (e.children.length < t.length) { const i = document.createElement('i'); i.innerHTML = `<em>${chiffres}</em>`; i.style.setProperty('--d', 0); e.prepend(i); }
  void e.offsetWidth;
  [...t].forEach((c, k) => e.children[k].style.setProperty('--d', c));
}
function majEquipes() {
  const m = { rouge: Math.round(moyenne('rouge')), blanc: Math.round(moyenne('blanc')) };
  for (const e of ['rouge', 'blanc']) rouler($(`[data-equipe="${e}"] .rouleau`), m[e]);
  const mene = m.rouge === m.blanc ? null : m.rouge > m.blanc ? 'rouge' : 'blanc';
  for (const e of $$('.fuji-equipes p')) e.classList.toggle('devant', e.dataset.equipe === mene);
  partie.mene = mene;
}

// ================ Attendre (la pause de la régie arrête le temps ; « passer » saute la suite)
let enPause = false, saut = 0, recommencer = false;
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

// ================ Ce que dit Bunbuku : dans sa bulle (au départ, au sommet), ou au pied de la question. Le texte suit la voix.
let tourParole = 0, aLire = '';
const lignes = (morceaux) => morceaux.map((m) => m[1]).join('\n');
const enMorceaux = (...phrases) => phrases.filter(Boolean).flatMap((p) => (Array.isArray(p) ? [p] : decouper(p.texte, p.voix ?? p.texte)));
/** morceaux : [[à l'écran, dit]…] ('' : ce que l'écran montre déjà) ; ecrire(texte) ; répond la durée (s) à attendre. */
async function dire(morceaux, ecrire, { geste = null, avant = null } = {}) {
  const moi = ++tourParole, dit = await paroles.parler(lignes(morceaux), langue, () => moi === tourParole);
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
      if (n !== k) { k = n; if (morceaux[k][0]) ecrire(morceaux[k][0]); }
      if (k + 1 < morceaux.length) requestAnimationFrame(suivre);
    })();
  } else if (tout) { ecrire(tout); son('parole', tout.length); }
  scene.voix(dit ? paroles.force : null);
  const duree = dit ? dit.duree : borner(1 + tout.length * 0.055, 2.4, 8);
  scene.parler(duree);
  if (geste) scene.geste(...geste);
  if (tout) aLire = tout;
  return duree + (dit ? 0.25 : 0);
}
const changer = (e, texte) => { e.textContent = texte; e.classList.remove('change'); void e.offsetWidth; e.classList.add('change'); };
async function bulle(phrase, o = {}) {
  const e = $('.visa-bulle'), q = $('.visa-queue'), mot = e.firstElementChild;
  const placer = () => {
    const bas = (e.offsetTop + e.offsetHeight) / b.u, m = scene.bouche(), x = m.x / b.u - 26, y = m.y / b.u - 12, d = borner(x - 60, 140, 900);
    q.firstElementChild.setAttribute('d', `M ${d - 32} ${bas - 3} C ${d - 20} ${bas + 60} ${x - 22} ${y - 70} ${x} ${y} C ${x + 2} ${y - 70} ${d + 22} ${bas + 60} ${d + 34} ${bas - 3}`);
  };
  return dire(enMorceaux(phrase), (t) => { e.classList.toggle('courte', t.length <= 42); e.classList.toggle('longue', t.length > 118); changer(mot, t); placer(); }, {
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
// L'annonceuse ne commence rien dans les dernières secondes d'une question : Bunbuku va donner la réponse.
const aAnnoncer = [];
function annoncer(sorte, nom, o, ...suite) {
  const phrase = (f) => ANNONCES[sorte](...(nom === null ? [] : [Array.isArray(nom) ? nom.map(f) : f(nom)]), ...suite, langue);
  aAnnoncer.push({ dit: phrase((n) => nomDit(n, langue)), ecrit: phrase((n) => raccourcir(n)), rang: 0, ...o, fin: maintenant() + (o?.perime ?? 14) });
  if (aAnnoncer.length > 6) aAnnoncer.sort((x, y) => y.rang - x.rang).pop();
}
setInterval(() => {
  const t = maintenant();
  for (let i = aAnnoncer.length; i--;) if (aAnnoncer[i].fin < t) aAnnoncer.splice(i, 1);
  const p = racine.dataset.phase, libre = p === 'question' ? chrono.reste > 4.5 && chrono.total - chrono.reste > 2.6 : p === 'reponse' ? false : true;
  if (!aAnnoncer.length || !libre || enPause || paroles.silence() < 0.6) return;
  const a = aAnnoncer.sort((x, y) => y.rang - x.rang).shift();
  paroles.annoncer(a.dit, langue, { rang: a.rang, perime: 3, ecrit: a.ecrit });
}, 200);

// ================ Les questions
const chrono = { total: 1, reste: 0, marche: false, avant: 0, tic: 99 };
(function compter() {
  requestAnimationFrame(compter);
  const m = maintenant(), dt = Math.min(0.2, m - chrono.avant);
  chrono.avant = m;
  if (!chrono.marche || enPause) return;
  chrono.reste = Math.max(0, chrono.reste - dt);
  $('.fuji-temps').style.transform = `scaleX(${(chrono.reste / chrono.total).toFixed(4)})`;
  const s = Math.ceil(chrono.reste);
  if (s === chrono.tic) return;
  chrono.tic = s;
  const e = $('.fuji-secondes');
  e.firstElementChild.textContent = s;
  e.classList.toggle('presse', s <= 5);
  if (s <= 5 && s > 0) { e.classList.remove('bat'); void e.offsetWidth; e.classList.add('bat'); son('tic', s === 1 ? 1 : 0); }
})();

let japon = null; // les contours des préfectures, pour les questions sur la carte
function dessinerJapon(geo) {
  const K = Math.cos((37 * Math.PI) / 180) * 100, px = (x) => (x * K).toFixed(1), py = (y) => (-y * 100).toFixed(1), boites = {};
  const svg = $('.fuji-image svg');
  svg.innerHTML = geo.features.map((f) => {
    let grand = null, aire = 0;
    const d = f.geometry.coordinates.map((p) => {
      const X0 = p[0].map((c) => c[0]), Y0 = p[0].map((c) => c[1]), bo = [Math.min(...X0), Math.min(...Y0), Math.max(...X0), Math.max(...Y0)], a = (bo[2] - bo[0]) * (bo[3] - bo[1]);
      if (a > aire) { aire = a; grand = bo; }
      return p.map((an) => `M${an.map((c) => `${px(c[0])} ${py(c[1])}`).join('L')}Z`).join('');
    }).join('');
    boites[f.properties.code] = grand;
    return `<path data-code="${f.properties.code}" d="${d}"/>`;
  }).join('') + '<circle/>';
  japon = { svg, boites, K };
}
function montrerPrefecture(code) {
  const { svg, boites, K } = japon, [o, s, e, n] = boites[code], cx = (o + e) / 2, cy = (s + n) / 2, taille = Math.max((e - o) * K, (n - s) * 100);
  // (assez large pour reconnaître l'endroit, assez près pour voir une petite préfecture)
  const h = borner(taille * 6, 620, 1250), l = h * 0.94, x = borner(cx * K - l / 2, 128.4 * K, 146.2 * K - l), y = code === 47 ? -cy * 100 - h / 2 : borner(-cy * 100 - h / 2, -4580, -3080 - h);
  svg.setAttribute('viewBox', `${code === 47 ? cx * K - l / 2 : x} ${y} ${l} ${h}`);
  for (const p of svg.querySelectorAll('path')) p.classList.toggle('ici', Number(p.dataset.code) === code);
  const c = svg.querySelector('circle');
  c.setAttribute('cx', cx * K); c.setAttribute('cy', -cy * 100); c.setAttribute('r', Math.max(taille * 0.8, h * 0.085)); c.style.strokeWidth = h * 0.011;
}

const consigneQuestion = (q) => (q.sorte === 'mot' ? X.ecris : X.reponds);
/** Une question arrive : sa carte bascule, déjà remplie. */
function montrerQuestion(q) {
  const e = $('.fuji-question'), image = q.image || q.kanji || q.pref;
  e.className = `fuji-question ${q.sorte === 'mot' ? 'mot' : image ? 'image' : 'texte'}${q.fois >= 6 ? ' grande' : ''}`;
  e.dataset.sorte = q.sorte;
  $('.fuji-qtete b').textContent = q.n === 10 ? X.derniere : X.question(q.n);
  $('.fuji-qtete span').textContent = q.n === 10 ? '' : X.sur;
  $('.fuji-qtete em').textContent = q.fois > 1 ? `×${q.fois}` : '';
  const h2 = $('.fuji-textes h2');
  h2.textContent = q.texte;
  h2.className = q.texte.length > (image ? 30 : 38) ? 'long' : '';
  $('.fuji-image').className = `fuji-image ${q.image ? 'photo' : q.kanji ? 'kanji' : 'carte'}`;
  if (q.image) $('.fuji-image img').src = q.image;
  $('.fuji-image b').textContent = q.kanji || '';
  $('.fuji-image b').className = `n${Math.min(4, [...(q.kanji || '')].length)}`;
  if (q.pref) montrerPrefecture(q.pref);
  $$('.fuji-textes li').forEach((li, i) => { li.className = (q.options?.[i] || '').length > (image ? 24 : 19) ? 'long' : ''; li.children[1].textContent = q.options?.[i] || ''; li.children[2].textContent = ''; });
  if (q.mot) {
    $('.fuji-cases').replaceChildren(...[...q.mot].map(() => document.createElement('i')));
    $('.fuji-lettres').replaceChildren(...q.lettres.map((l) => { const i = document.createElement('i'); i.textContent = l; return i; }));
    h2.textContent = q.indice; h2.className = ''; $('.fuji-qtete span').textContent = q.texte; // (l'indice est la vraie question)
    racine.style.setProperty('--lettres', q.mot.length);
  }
  pied(consigneQuestion(q));
  majReponses();
  void e.offsetWidth; e.classList.add('arrive');
}
const pied = (t) => changer($('.fuji-pied span'), t);
function majReponses() { const n = reponses.size; rouler($('.fuji-pied .rouleau'), n); $('.fuji-pied small > em').textContent = X.reponses(n); }
/** Combien ont choisi chaque réponse (écrit une fois la bonne donnée). */
function majChoix() { $$('.fuji-textes li').forEach((li, i) => { li.children[2].textContent = [...reponses.values()].filter((r) => r.i === i).length || ''; }); }
/** Une lettre de l'anagramme se met à sa place, toute seule. */
function poserLettre(q, k) {
  const case1 = $('.fuji-cases').children[k], l = [...$('.fuji-lettres').children].find((x) => x.textContent === q.mot[k] && !x.classList.contains('prise'));
  if (!case1 || case1.textContent) return;
  case1.textContent = q.mot[k]; l?.classList.add('prise');
  son('lettre');
}
/** Le bâton de pèlerin du haut : un tampon brûlé par question passée. */
function brulerBaton(n) { const e = $(`.fuji-baton i[data-n="${n}"]`); if (e) { e.classList.remove('ici'); e.classList.add('brule'); son('brulure'); } }

let questions = null, ventDu = 0, vides = 0;
async function poserQuestion(q) {
  if (ventDu && q.fois === 1) { ventDu--; q.fois = 2; q.vent = true; }
  partie.question = q; partie.compte++;
  reponses.clear();
  const debut = saut, saute = () => saut !== debut;
  montrerQuestion(q);
  for (const e of $$('.fuji-baton i')) e.classList.toggle('ici', Number(e.dataset.n) === q.n);
  for (const [, e] of etiquettes) e.classList.remove('repondu', 'rate');
  Object.assign(chrono, { total: q.sorte === 'mot' ? TEMPS.mot : q.n === 10 ? TEMPS.derniere : TEMPS.question, marche: true, tic: 99 });
  chrono.reste = chrono.total;
  q.debut = maintenant();
  scene.cadrer('groupe');
  phase('question');
  son(q.fois > 1 ? 'grosse' : 'question');
  dire(phraseQuestion(q), pied, { geste: q.n === 10 || q.mot ? ['oh', 'montre'] : ['montre'] }).then((d) => attendre(d)).then(() => { if (partie.question === q && racine.dataset.phase === 'question') pied(consigneQuestion(q)); });
  repondreCompagnons(q);
  let lettres = 0, invite = false, presse = false;
  await attendre(90, () => {
    const t = chrono.total - chrono.reste;
    if (q.mot) { const n = [0.36, 0.56, 0.72, 0.86].filter((x) => t / chrono.total > x).length; while (lettres < Math.min(n, Math.ceil(q.mot.length / 2))) poserLettre(q, lettres++); }
    // personne ne joue : Bunbuku invite, au milieu du silence
    if (!invite && vides >= 2 && t > 6.5 && chrono.reste > 5 && ![...reponses.values()].some((r) => !r.j.bete) && paroles.silence() > 1.5) {
      invite = true; vides = 0;
      dire(enMorceaux(direGuide('invite', langue)), pied, { geste: ['salut'] }).then((d) => attendre(d + 0.8)).then(() => { if (partie.question === q && racine.dataset.phase === 'question') pied(consigneQuestion(q)); });
    }
    // tous ceux qui jouent ont répondu : on n'attend pas la fin
    const actifs = vrais().filter((j) => j.derniere >= partie.compte - 3);
    if (!presse && t > VITE && chrono.reste > 3.2 && actifs.length && actifs.every((j) => j.derniere === partie.compte) && paroles.quiParle() !== 'bunbuku') { presse = true; chrono.reste = 3.2; }
    if (!q.seche && chrono.reste < 9) { q.seche = phraseReponse(q, true); paroles.preparer(lignes(q.seche.morceaux), langue, true); }
    if (!q.suite && chrono.reste < 3.1) { q.suite = phraseReponse(q); paroles.preparer(lignes(q.suite.morceaux), langue); }
    return chrono.reste <= 0;
  });
  chrono.marche = false; chrono.reste = 0;
  if (recommencer) return;
  await reveler(q, saute());
}
function phraseQuestion(q) {
  if (!q.phrase) q.phrase = enMorceaux(q.n === 10 ? direGuide('finale', langue) : q.mot ? direGuide('triple', langue) : q.vent ? direGuide('double', langue) : null, q.mot ? null : ['', q.dit]);
  return q.phrase;
}
/**
 * La bonne réponse, une remarque sur ceux qui ont répondu, le petit fait vrai. Sa voix se prépare avant la fin de la question ;
 * des réponses arrivent encore : vraie() dit si la remarque tient toujours. seche : sans remarque (toujours prête, toujours vraie).
 */
function phraseReponse(q, seche = false) {
  const tri = () => { const l = [...reponses.values()].filter((r) => !r.j.bete), bons = l.filter((r) => r.juste).sort((x, y) => x.t - y.t); return { l, bons, p: bons[0]?.j }; };
  // (une même personne : une seule série félicitée par ascension, et deux remarques au plus)
  const fois = (j) => partie.cites.get(j) || 0, { l, bons, p } = tri(), serie = bons.map((r) => r.j).filter((j) => !fois(j)).sort((x, y) => y.serie - x.serie)[0], nom = (j, o = {}) => ({ nom: raccourcir(j.nom, 14), ...o }), peu = partie.serieDite === q.n - 1;
  let r = null, vraie = () => true;
  if (!seche) {
    if (l.length && !bons.length) { r = direGuide('personne', langue); vraie = () => !tri().bons.length; }
    else if (serie && serie.serie >= 2 && !peu && Math.random() < 0.65) { r = direGuide('serie', langue, nom(serie, { n: serie.serie + 1 })); q.serieDite = true; q.cite = serie; }
    else if (l.length > 2 && bons.length === 1) { r = direGuide('seul', langue, nom(p)); vraie = () => tri().bons.length === 1; }
    else if (l.length > 2 && bons.length === l.length && Math.random() < 0.6) { r = direGuide('tous', langue); vraie = () => { const t = tri(); return t.bons.length === t.l.length; }; }
    else if (p && fois(p) < 2 && Math.random() < 0.55) { r = direGuide('premier', langue, nom(p)); q.cite = p; vraie = () => tri().p === p; }
  }
  const mot = (m) => m[0] + m.slice(1).toLowerCase(), bonne = q.mot ? `${q.bons.map(mot).join(langue === 'fr' ? ', ou ' : ', or ')}.` : `${LETTRES[q.bonne]}. ${q.options[q.bonne]}.`;
  return { vraie, morceaux: enMorceaux(['', bonne], r, q.fait ? { texte: q.fait } : null) };
}
async function reveler(q, vite) {
  phase('reponse');
  const l = [...reponses.values()], bons = l.filter((r) => r.juste).sort((x, y) => x.t - y.t), vraisJoueurs = l.filter((r) => !r.j.bete), vraisBons = bons.filter((r) => !r.j.bete);
  vides = vraisJoueurs.length ? 0 : vides + 1;
  q.ferme = maintenant(); q.rangs = 0;
  // la carte : la bonne réponse reste, les autres s'effacent ; combien ont choisi chacune
  $('.fuji-question').classList.add('revelee');
  $$('.fuji-textes li').forEach((li, i) => li.classList.toggle('bonne', i === q.bonne));
  majChoix();
  pied(X.justes(bons.length, METRES * q.fois));
  if (q.mot) [...q.mot].forEach((_, k) => { const c = $('.fuji-cases').children[k]; c.textContent = q.mot[k]; c.classList.add('vu'); });
  if (q.lieu && q.image) { const h2 = $('.fuji-textes h2'); h2.textContent = q.lieu.nom[langue] || q.lieu.nom.en; h2.className = h2.textContent.length > 24 ? 'long' : ''; }
  son(vraisBons.length || !vraisJoueurs.length ? 'juste' : 'aucun');
  brulerBaton(q.n);
  scene.cadrer('montee');
  if (bons.length) setTimeout(() => son('pas'), 500);
  for (const r of bons) recompenser(q, r);
  for (const e of etiquettes.values()) e.classList.remove('repondu');
  for (const r of l) if (!r.juste) { r.j.serie = 0; scene.peur(r.j.cle, 0.9); etiquettes.get(r.j.cle)?.classList.add('rate'); }
  // les boules de riz : une par question, pour qui en a dans son sac
  for (const j of vrais()) if (j.sac > 0 && dansLaMontee(j)) { j.sac--; setTimeout(() => { if (joueurs.has(j.cle)) { gagner(j, ONIGIRI); scene.etincelles(j.cle); } }, 1500); }
  plafonnerCompagnons();
  majEquipes(); setTimeout(majEquipes, 1700);
  scene.heure(Math.min(0.8, q.n * 0.08));
  const premier = vraisBons[0]?.j;
  if (premier) afficher({ v: enScene(premier), gros: X.premier(raccourcir(premier.nom, 12)), petit: `+${METRES * q.fois + BONUS[bons.indexOf(vraisBons[0])] || METRES * q.fois} m`, duree: 2600, rang: 1 });
  setTimeout(() => passerStations(), 1400);
  const depart = maintenant(), phrase = q.suite?.vraie() ? q.suite : q.seche || phraseReponse(q, true);
  if (phrase === q.suite && q.serieDite) partie.serieDite = q.n;
  if (phrase === q.suite && q.cite) partie.cites.set(q.cite, (partie.cites.get(q.cite) || 0) + 1);
  const suivante = partie.liste[q.n]; // (pendant qu'il parle, la voix de la question d'après se prépare)
  if (suivante) paroles.preparer(lignes(phraseQuestion(suivante)), langue, true);
  const d = await dire(phrase.morceaux, pied, { geste: vraisBons.length || !vraisJoueurs.length ? [hasard(['oui', 'salut', 'montre'])] : [hasard(['non', 'rit'])] });
  if (q.lieu) setTimeout(() => { if (partie.question === q && racine.dataset.phase === 'reponse') pied(youtube ? X.surCarteYT : X.surCarte); }, Math.max(0, d + 0.4) * 1000);
  await attendre(vite ? 2.5 : Math.max(q.lieu ? d + 2.6 : d + 0.9, REVELE - (maintenant() - depart)));
  await finirSaPhrase();
}
function recompenser(q, r, tard = false) {
  const j = r.j, rang = tard ? 99 : q.rangs++;
  j.bons++; j.serie++;
  gagner(j, METRES * q.fois + (BONUS[rang] || 0));
  scene.joie(j.cle, 1.3);
}
/** Le premier à atteindre une station : son nom en haut, et la voix de la gare. */
function passerStations() {
  for (const s of STATIONS) {
    if (partie.stations.has(s.alt)) continue;
    const j = vrais().filter((x) => dansLaMontee(x) && x.alt >= s.alt).sort((x, y) => y.alt - x.alt)[0];
    if (!j) continue;
    partie.stations.add(s.alt);
    if (STATIONS.some((t) => t.alt > s.alt && j.alt >= t.alt)) continue; // (il en a passé deux d'un coup : on dit la plus haute)
    son('cloche');
    afficher({ kanji: s.kanji, gros: `${s.nom[langue]}, ${X.nombre(s.alt)} m`, petit: X.station(raccourcir(j.nom, 14)), rang: 2, duree: 3000 });
    annoncer('station', j.nom, { rang: 2, perime: 16 }, s.dit[langue]);
  }
}
// ---- Les compagnons de la balade répondent au hasard, et ne dépassent jamais le meilleur des vrais joueurs
function repondreCompagnons(q) {
  for (const j of joueurs.values()) {
    if (!j.bete) continue;
    const juste = Math.random() < 0.5, i = q.options ? (juste ? q.bonne : (q.bonne + 1 + Math.floor(Math.random() * 3)) % 4) : 0;
    setTimeout(() => { if (partie.question === q && racine.dataset.phase === 'question' && joueurs.get(j.cle) === j) noter(q, j, i, juste); }, (3 + Math.random() * (chrono.total - 5)) * 1000);
  }
}
function plafonnerCompagnons() {
  const reels = vrais().filter(dansLaMontee);
  if (!reels.length) return;
  const haut = Math.max(DEPART, Math.max(...reels.map((j) => j.alt)) - 20);
  for (const j of joueurs.values()) if (j.bete && j.alt > haut) { j.alt = haut; scene.allerA(j.cle, haut); }
}
function noter(q, j, i, juste) {
  reponses.set(j.cle, { j, i, juste, t: maintenant() });
  j.derniere = partie.compte;
  const e = etiquettes.get(j.cle);
  if (e && racine.dataset.phase === 'question') e.classList.add('repondu');
  majReponses();
  if (!j.bete) son('recu');
}

// ================ Le chat
/** Sa réponse : une lettre (« b », « B! », « answer b », « ２ »), ou la réponse écrite en entier ; null : ce n'en est pas une. */
function lireReponse(q, texte) {
  const s = simple(texte).replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (q.mot) { const colle = s.replace(/[^a-z]/g, ''); return q.bons.some((m) => colle.includes(m.toLowerCase())) ? { i: 0, juste: true } : null; }
  const m = s.match(/^(?:(?:my |the )?(?:answer|reponse|rep|team|option|letter|lettre|i say|i think|je dis|je pense|it s|its|is|c est|la|le)(?: is| est)? )?(?:([a-d])\1*|([1-4]))$/);
  if (m) { const i = m[1] ? m[1].charCodeAt(0) - 97 : Number(m[2]) - 1; return { i, juste: i === q.bonne }; }
  const nu = (x) => simple(x).replace(/^(the|a|an|in|on|le|la|les|un|une|du|des|de la|en|l|d)[ ’']+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const i = q.options.findIndex((o) => { const n = nu(o); return n === s || nu(s) === n || (n.length > 3 && ` ${s} `.includes(` ${n} `)); });
  if (i >= 0) return { i, juste: i === q.bonne };
  const lettre = s.length < 26 && s.match(/(?:^| )([a-d])$/); // (« i am sure it is b »)
  return lettre && /\b(is|it|sure|est|sur|answer|reponse)\b/.test(s) ? { i: lettre[1].charCodeAt(0) - 97, juste: lettre[1].charCodeAt(0) - 97 === q.bonne } : null;
}
function surChat(cle, pseudo, texte) {
  if (!cle || bannis[cle]) return;
  const avis = verifier(texte);
  if (avis) { alerter(pseudo, texte, avis); return; }
  const s = messagePropre(texte), mot = simple(s).replace(/[^\p{L}\p{N}]+/gu, '');
  if (!s || /^@/.test(s)) return;
  if (/^(y+a+h+o+|yo+ho+|ヤッホ[ーo]*|やっほ[ーo]*)$/.test(mot)) { crier(cle, pseudo); return; }
  if (/^ban+z+a+i+$|^(万歳|バンザイ|ばんざい)$/.test(mot)) { banzai(cle, pseudo); return; }
  const equipe = /^(team)?(red|rouge|rouges|aka|紅|赤)(team)?$|^equiperouge$/.test(mot) ? 'rouge' : /^(team)?(white|blanc|blancs|blanche|shiro|白)(team)?$|^equipeblanche$/.test(mot) ? 'blanc' : null;
  if (equipe) { choisirEquipe(cle, pseudo, equipe); return; }
  const q = partie.question, p = racine.dataset.phase;
  if (!q || recommencer) return;
  const ouverte = p === 'question', tard = p === 'reponse' && maintenant() - q.ferme < TARD;
  if (!ouverte && !tard) return;
  if (reponses.has(cle)) return;
  const r = lireReponse(q, s);
  if (!r) return;
  const j = joueur(cle, pseudo), neuf = entrer(j);
  if (neuf) { afficher({ v: enScene(j), gros: raccourcir(j.nom, 18), petit: X.rejoint(X.equipe[j.equipe]), duree: 2200 }); majEquipes(); }
  noter(q, j, r.i, r.juste);
  if (tard) { majChoix(); if (r.juste) { recompenser(q, { j }, true); majEquipes(); } else j.serie = 0; }
}
function choisirEquipe(cle, pseudo, equipe) {
  const j = joueur(cle, pseudo), neuf = entrer(j);
  if (j.equipe === equipe) { if (neuf) afficher({ v: enScene(j), gros: raccourcir(j.nom, 18), petit: X.rejoint(X.equipe[equipe]), duree: 2200 }); return; }
  // (on ne passe pas chez ceux qui gagnent en pleine montée : seulement tant qu'on n'a pas encore marqué)
  if (!neuf && j.bons) return;
  j.equipe = equipe;
  rhabiller(j); majEquipes();
  afficher({ v: enScene(j), gros: raccourcir(j.nom, 18), petit: neuf ? X.rejoint(X.equipe[equipe]) : X.change(X.equipe[equipe]), duree: 2200 });
}
let dernierCri = -99, dernierBanzai = -99;
function crier(cle, pseudo) {
  const t = maintenant();
  if (t - dernierCri < 12) return;
  dernierCri = t;
  const j = joueurs.get(cle) || joueur(cle, pseudo);
  entrer(j);
  son('yahoo');
  scene.joie(cle, 2); scene.saluer(cle);
  afficher({ kanji: '山彦', gros: X.yahoo(raccourcir(j.nom, 11)), petit: X.astuces[3], rang: 1, duree: 2800 });
  if (racine.dataset.phase === 'question' && chrono.reste > 8 && paroles.silence() > 1 && Math.random() < 0.5) setTimeout(() => { if (racine.dataset.phase === 'question' && chrono.reste > 5 && !paroles.quiParle()) dire(enMorceaux(direGuide('yahoo', langue)), pied, { geste: ['rit'] }).then((d) => attendre(d + 0.5)).then(() => { if (racine.dataset.phase === 'question') pied(consigneQuestion(partie.question)); }); }, 3600);
}
function banzai(cle, pseudo) {
  const p = racine.dataset.phase, j = joueurs.get(cle) || joueur(cle, pseudo);
  entrer(j);
  scene.joie(cle, 2.4);
  if ((p !== 'sommet' && p !== 'podium') || maintenant() - dernierBanzai < 2.6) return;
  dernierBanzai = maintenant();
  son('banzai'); scene.fete(1.6); scene.confettis(30);
}

// ================ Une expédition
async function nuage(milieu) {
  const e = $('.fuji-nuage');
  e.classList.remove('passe'); void e.offsetWidth; e.classList.add('passe');
  son('vent');
  await attendre(0.75);
  milieu();
  await attendre(0.85);
  setTimeout(() => e.classList.remove('passe'), 700);
}
async function expedition() {
  partie.n = ++memo.expedition; partie.question = null; partie.serieDite = -1; partie.cites.clear(); partie.stations.clear(); recommencer = false;
  partie.liste = questions.expedition();
  memo.passees = questions.passees(); garder();
  // ceux qui n'ont pas joué la montée d'avant rentrent chez eux ; les autres attendent en bas
  for (const j of vrais()) { if (j.montee < partie.n - 1) retirer(j.cle); else Object.assign(j, { alt: DEPART, bons: 0 }); }
  compagnons();
  scene.auDepart(); scene.drapeau(null); scene.sauterA('depart'); scene.heure(0, true);
  for (const e of $$('.fuji-baton i')) e.classList.remove('brule', 'ici');
  majEquipes();
  phase('depart');
  paroles.preparer(lignes(phraseQuestion(partie.liste[0])), langue, true);
}
async function monter() {
  afficher({ kanji: '登山', gros: X.expedition(memo.expedition), petit: X.consigne, duree: 2600, rang: 1 });
  son('depart');
  await attendre(0.7);
  const d = await bulle(memo.regle ? direGuide('depart', langue) : direGuide('regle', langue), { geste: ['salut'] });
  memo.regle = true; garder();
  await attendre(d + 0.4);
  await finirSaPhrase();
  fermerBulle();
  for (const q of partie.liste) {
    await poserQuestion(q);
    if (recommencer) return;
  }
  await sommet();
}
async function sommet() {
  const m = { rouge: moyenne('rouge'), blanc: moyenne('blanc') }, bons = (e) => [...joueurs.values()].filter((j) => j.equipe === e && dansLaMontee(j)).reduce((a, j) => a + j.bons, 0);
  const premier = [...reponses.values()].filter((r) => r.juste).sort((x, y) => x.t - y.t)[0]?.j.equipe;
  const gagne = Math.round(m.rouge) !== Math.round(m.blanc) ? (m.rouge > m.blanc ? 'rouge' : 'blanc') : bons('rouge') !== bons('blanc') ? (bons('rouge') > bons('blanc') ? 'rouge' : 'blanc') : premier || 'rouge';
  const tous = [...joueurs.values()].filter(dansLaMontee).sort((x, y) => y.alt - x.alt || y.bons - x.bons), classement = (tous.some((j) => !j.bete) ? tous.filter((j) => !j.bete) : tous).map((j) => ({ v: enScene(j), nom: j.nom, alt: j.alt, bons: j.bons, bete: j.bete }));
  const meilleur = classement[0];
  partie.question = null;
  phase('montee');
  // la dernière pente : l'équipe qui gagne passe devant, l'autre suit
  scene.heure(0.9); scene.cadrer('large'); son('roulement');
  const pousse = direGuide('pousse', langue, { equipe: X.lEquipe[gagne] });
  for (const j of tous.filter((x) => x.equipe === gagne)) setTimeout(() => scene.allerA(j.cle, SOMMET), 600 + Math.random() * 900);
  const d = await bulle(pousse, { geste: ['montre'] });
  await attendre(Math.max(3.2, d + 0.2));
  fermerBulle();
  phase('sommet');
  scene.cadrer('sommet'); scene.heure(1); son('aube');
  for (const j of tous.filter((x) => x.equipe !== gagne)) scene.allerA(j.cle, SOMMET);
  await attendre(1.7);
  scene.drapeau(gagne); son('drapeau'); scene.fete(13, gagne); scene.confettis(90);
  memo.sommets[gagne]++;
  if (meilleur && !meilleur.bete && (!memo.record || meilleur.alt > memo.record.alt || (meilleur.alt === memo.record.alt && meilleur.bons > memo.record.bons))) memo.record = { nom: meilleur.nom, alt: meilleur.alt, bons: meilleur.bons };
  garder();
  afficher({ kanji: EQUIPES[gagne].kanji, gros: X.gagne(X.lEquipe[gagne]), petit: X.banzai, rang: 3, duree: 4200 });
  const s = await bulle(direGuide('sommet', langue), { geste: ['oh', 'salut'] });
  await attendre(s + 1.4);
  await finirSaPhrase();
  fermerBulle();
  // le podium
  podium(classement.slice(0, 3), gagne);
  phase('podium');
  annoncer('victoire', null, { rang: 4, perime: 6 }, X.equipe[gagne]);
  if (meilleur) annoncer('meilleur', meilleur.nom, { rang: 3, perime: 9 }, X.nombre(meilleur.alt).replace(',', ''));
  await attendre(7.6);
  phase('sommet');
  const f = await bulle(direGuide('redescend', langue), { geste: ['rit'] });
  await attendre(f + 0.2);
  await finirSaPhrase();
  fermerBulle();
}
function podium(liste, gagne) {
  const e = $('.fuji-podium');
  e.dataset.equipe = gagne;
  e.querySelector('.fuji-ptete i').textContent = EQUIPES[gagne].kanji;
  e.querySelector('.fuji-ptete b').textContent = X.gagne(X.lEquipe[gagne]);
  e.querySelector('.fuji-ptete span').textContent = `${X.sommets}${deuxPoints} ${EQUIPES.rouge.kanji} ${memo.sommets.rouge} · ${EQUIPES.blanc.kanji} ${memo.sommets.blanc}`;
  e.querySelector('ol').replaceChildren(...liste.map((j, i) => {
    const li = document.createElement('li'), img = document.createElement('img');
    img.alt = ''; img.referrerPolicy = 'no-referrer';
    li.dataset.equipe = j.v.equipe;
    li.innerHTML = `<i>${i + 1}</i><b>${echapper(raccourcir(j.nom, 16))}</b><span>${X.nombre(j.alt)} ${X.m}</span><small>${X.bons(j.bons)}</small>`;
    li.children[0].after(img); mettrePhoto(img, j.v);
    return li;
  }));
  e.querySelector('.fuji-record').textContent = memo.record ? X.record(raccourcir(memo.record.nom, 16), X.nombre(memo.record.alt)) : '';
}

// ================ Les « j'aime » : un palier, et le vent se lève (la prochaine question compte double)
let likes = null, palier = Number(parametres.get('likes')) || 500;
const suivantPalier = (n) => Math.max(n + 100, Math.round((n * 1.5) / 100) * 100);
function surLikes(d) {
  const total = Number(d.totalLikeCount) || 0, plus = Number(d.likeCount) || 1, premier = likes === null;
  likes = Math.max(total, (likes || 0) + (total ? 0 : plus));
  if (premier && total > plus * 3) while (palier <= likes) palier = suivantPalier(palier); // la page s'ouvre en plein live
  let atteint = 0;
  while (likes >= palier) { atteint = palier; palier = suivantPalier(palier); }
  if (atteint) vent(atteint);
  majLikes();
}
function majLikes() {
  const e = $('.visa-likes');
  e.hidden = youtube;
  e.firstElementChild.style.width = `${borner(((likes || 0) / palier) * 100, 0, 100)}%`;
  e.lastElementChild.textContent = X.likes(X.nombre(likes || 0), X.nombre(palier));
}
function vent(n) {
  ventDu = Math.min(2, ventDu + 1);
  son('vent');
  bandeau({ cle: 'bunbuku', nom: `${X.nombre(n)} ♥`, vent: true }, 'vent', '追風');
  annoncer('vent', null, { rang: 3, perime: 20 }, X.nombre(n).replace(/[ ,]/g, langue === 'fr' ? ' ' : ','));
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
  if (a.kanji) vignette.innerHTML = `<i lang="ja" class="${['', 'un-signe', 'deux-signes', 'trois-signes', 'quatre-signes'][[...a.kanji].length]}${a.kanji === EQUIPES.blanc.kanji ? ' blanc' : ''}">${echapper(a.kanji)}</i>`;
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
// (la consigne du titre tourne : ce qu'on peut écrire, ce que font l'abonnement et les cadeaux ; une fois sur deux, « Write A, B, C or D »)
{
  const l = youtube ? X.astuces : [...X.astuces, ...X.astucesCadeaux];
  let k = 0;
  setInterval(() => { if (!voletEnCours) changer($('.visa-consigne'), k++ % 2 ? X.consigne : l[((k - 1) / 2) % l.length]); }, 5200);
}
const bandeaux = [];
let bandeauEnCours = false;
function bandeau(v, sorte, kanji) {
  bandeaux.push({ v, sorte, kanji });
  if (bandeaux.length > 5) bandeaux.shift();
  if (!bandeauEnCours) bandeauSuivant();
}
function bandeauSuivant() {
  const a = bandeaux.shift(), e = $('.visa-banniere');
  bandeauEnCours = !!a; racine.classList.toggle('avec-bandeau', bandeauEnCours);
  if (!a) return;
  const [gros, petit] = X.bandeau[a.sorte], img = e.querySelector('img');
  img.hidden = !!a.v.vent;
  if (!a.v.vent) mettrePhoto(img, a.v);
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
    afficher({ v: { ...l[0], equipe: null }, gros: X.bienvenue(noms.join(', '), l.length - noms.length), petit: X.consigne, duree: 2400 });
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
  memo.suivis.push(cle); garder();
  const j = joueur(cle, pseudo);
  entrer(j); gagner(j, ABONNE); scene.joie(cle, 1.6); scene.etincelles(cle); majEquipes();
  afficher({ v: enScene(j), gros: X.suit(raccourcir(j.nom, 13)), petit: `+${ABONNE} m`, rang: 2, duree: 3000 });
  annoncer('abonne', j.nom, { rang: 2, perime: 18 }, ABONNE);
}
function surCadeau(cle, pseudo, d) {
  const j = joueur(cle, pseudo), n = piecesDe(d), avant = memo.pieces[cle] || 0, total = avant + n, plein = j.sac + n > SAC;
  memo.pieces[cle] = total;
  entrer(j);
  j.sac = Math.min(SAC, j.sac + n);
  if (racine.dataset.phase !== 'question' && racine.dataset.phase !== 'depart') { j.sac--; gagner(j, ONIGIRI); } // (entre deux questions : il en mange une tout de suite)
  scene.etincelles(cle); scene.joie(cle, 1.8);
  afficher({ v: enScene(j), gros: X.merci(raccourcir(j.nom, 13)), petit: plein ? X.sacPlein : X.onigiri(n), rang: 2, duree: 3200 });
  const ailes = total >= CADEAUX.ailes && !memo.ailes.includes(cle), fanion = Math.floor(total / CADEAUX.fanion) > Math.floor(avant / CADEAUX.fanion);
  if (ailes) { memo.ailes.push(cle); gagner(j, 60); rhabiller(j); bandeau(enScene(j), 'ailes', '天狗'); annoncer('ailes', j.nom, { rang: 3, perime: 22 }); }
  if (fanion) {
    memo.fanions = [{ cle, nom: j.nom, equipe: j.equipe }, ...memo.fanions.filter((f) => f.cle !== cle)].slice(0, 5);
    scene.fanions(memo.fanions);
    bandeau(enScene(j), 'fanion', '登頂'); annoncer('fanion', j.nom, { rang: 3, perime: 24 });
  }
  if (!ailes && !fanion) annoncer('onigiri', j.nom, { rang: 2, perime: 18 }, Math.min(n, SAC));
  garder(); majEquipes();
}

// ================ Ce qui arrive de TikTok (TikFinity) ou de YouTube (Streamer.bot)
function evenement(sorte, d = {}) {
  const u = d.user || {}, cle = String(d.uniqueId || u.uniqueId || d.userId || u.userId || ''), pseudo = String(d.nickname || u.nickname || d.uniqueId || u.uniqueId || ''), qui = pseudoPropre(pseudo) ? pseudo : cle;
  if (bannis[cle]) return;
  const photo = cle && photoDe(d);
  if (photo) { const neuve = !profils.has(cle); if (profils.size > 500) profils.delete(profils.keys().next().value); profils.set(cle, photo); if (neuve && etiquettes.has(cle) && joueurs.has(cle)) mettrePhoto(etiquettes.get(cle).firstElementChild, enScene(joueurs.get(cle))); }
  if (sorte === 'chat') { venus.add(cle); surChat(cle, qui, d.comment); }
  else if (sorte === 'like') surLikes(d);
  else if (!cle) return;
  else if (sorte === 'member' || sorte === 'join') surArrivee(cle, qui);
  else if (sorte === 'follow' || sorte === 'subscribe') surAbonne(cle, qui);
  else if (sorte === 'share') { const v = { cle, nom: nomDe(cle, qui), equipe: joueurs.get(cle)?.equipe }; afficher({ v, gros: X.merci(raccourcir(v.nom, 13)), petit: X.partage, rang: 1 }); }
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
  } catch (e) { console.warn('Fuji :', e); }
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
/** Le mode essai : de faux spectateurs, avec leurs vraies manières (&essai=40 : quarante joueurs). */
function fauxSpectateurs() {
  const noms = ['sakura.dreams', 'mike_travels', 'yuki22', 'Léa', 'tokyo_nights', 'ramen_lover', 'Kenji', 'emma', 'onsen_addict', 'hana', 'leo.trip', 'mochi_cat', 'fuji.view', 'nora', 'Diego', 'priya', 'tom_b', 'さくら', 'Inès', 'bigfoot77'];
  const combien = Number(parametres.get('essai')) || 9, foule = Array.from({ length: combien }, (_, i) => noms[i] || `${noms[i % 20]}${i}`), fort = foule.map(() => 0.35 + Math.random() * 0.55);
  let total = 0, vue = null;
  (function suivant() {
    const q = partie.question;
    if (q && q !== vue && racine.dataset.phase === 'question') {
      vue = q;
      foule.forEach((nom, i) => {
        if (Math.random() < 0.14) return;
        const i2 = q.options && (Math.random() < fort[i] ? q.bonne : Math.floor(Math.random() * 4)), l = q.options && LETTRES[i2];
        const texte = q.mot ? (Math.random() < fort[i] * 0.8 ? q.mot.toLowerCase() : hasard(['no idea', 'sushi?', 'hard!!'])) : hasard([l, l, l.toLowerCase(), l.toLowerCase(), `${l}!`, `answer ${l}`, q.options[i2], `${l.toLowerCase()} 🔥`]);
        setTimeout(() => evenement('chat', { uniqueId: nom, nickname: nom, comment: texte }), (3.5 + Math.random() * (chrono.total - 2)) * 1000);
      });
    }
    const nom = hasard(foule), p = { uniqueId: nom, nickname: nom };
    if (Math.random() < 0.05) evenement('chat', { ...p, comment: hasard(['yahoo', 'ヤッホー', 'hello from Brazil', 'red', 'white', 'banzai', 'lol', 'fuck you', 'where is this?']) });
    if ((racine.dataset.phase === 'sommet' || racine.dataset.phase === 'podium') && Math.random() < 0.4) evenement('chat', { ...p, comment: 'banzai!!' });
    if (Math.random() < 0.1) { const x = `${hasard(noms)}${Math.floor(Math.random() * 90)}`; evenement('member', { uniqueId: x, nickname: x }); }
    if (Math.random() < 0.015) evenement('follow', p);
    if (Math.random() < 0.012) { const [giftName, diamondCount, giftType] = hasard([['Rose', 1, 1], ['Rose', 1, 1], ['Rose', 1, 1], ['Perfume', 20, 2], ['Paper Crane', 99, 2]]); evenement('gift', { ...p, giftName, diamondCount, giftType, repeatCount: giftType === 1 ? 1 + Math.floor(Math.random() * 5) : 1, repeatEnd: true }); }
    total += Math.floor(Math.random() * 7);
    evenement('like', { ...p, likeCount: 8, totalLikeCount: total });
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
/** D'où viennent les musiques et la carte : leurs licences demandent de le dire. Sur le rideau, sur la pause, et dans la régie. */
let credits = '', morceaux = [], rangMusique = 0;
function ecrireCredits(auteurs = []) {
  const m = auteurs.length ? ` ${X.musiques}${deuxPoints} ${auteurs.map((a) => `${a.nom} (${new URL(a.site).host})`).join(', ')}, ${auteurs[0].licence}.` : '';
  credits = `${X.credits}${deuxPoints} Natural Earth.${m}`;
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
function bannir(cle) {
  bannis[cle] = joueurs.get(cle)?.nom || cle;
  profils.delete(cle);
  try { localStorage.setItem(MEMO_BANNIS, JSON.stringify(bannis)); } catch { /* pas grave */ }
  retirer(cle);
  if (memo.fanions.some((f) => f.cle === cle)) { memo.fanions = memo.fanions.filter((f) => f.cle !== cle); scene.fanions(memo.fanions); garder(); }
  for (const l of [volets, bandeaux, nouveaux]) for (let i = l.length; i--;) if ((l[i].cle || l[i].v?.cle) === cle) l.splice(i, 1);
}
function obeir(o) {
  const j = joueurs.get(String(o.cle || ''));
  if (o.ordre === 'pause') { enPause = !enPause; racine.classList.toggle('en-pause', enPause); if (enPause) paroles.taire(); }
  else if (o.ordre === 'suivante') { if (racine.dataset.phase === 'question') chrono.reste = Math.min(chrono.reste, 0.05); else saut++; }
  else if (o.ordre === 'recommencer') { recommencer = true; saut++; chrono.reste = 0; }
  else if (o.ordre === 'doubler') vent(likes || palier);
  else if (o.ordre === 'equipe' && j) { j.equipe = j.equipe === 'rouge' ? 'blanc' : 'rouge'; rhabiller(j); majEquipes(); }
  else if (o.ordre === 'passer' && j) retirer(j.cle);
  else if (o.ordre === 'bannir' && o.cle && !String(o.cle).startsWith('ami-')) bannir(String(o.cle));
  else if (o.ordre === 'cri') { if (o.id === 'banzai') { son('banzai'); scene.fete(1.6); scene.confettis(30); } else son('yahoo'); }
  else if (o.ordre === 'fete') scene.confettis(90);
  else if (o.ordre === 'photos') { photosOk = !photosOk; refairePhotos(); }
  else if (o.ordre === 'photo' && o.cle) { if (!cachees.delete(String(o.cle))) cachees.add(String(o.cle)); memo.cachees = [...cachees]; garder(); refairePhotos(); }
  else if (o.ordre === 'reglage') { paroles.regler(o); try { localStorage.setItem(MEMO_SON, JSON.stringify(paroles.reglages())); } catch { /* pas grave */ } }
  else if (o.ordre === 'expliquer') { if (racine.dataset.phase === 'question' && chrono.reste > 7) dire(enMorceaux(direGuide('regle', langue)), pied, { geste: ['salut'] }).then((d) => attendre(d + 0.6)).then(() => { if (racine.dataset.phase === 'question') pied(consigneQuestion(partie.question)); }); else memo.regle = false; }
  else if (['cadeau', 'abonne', 'arrivee'].includes(o.ordre)) {
    const nom = String(o.nom || 'Test'), cle = String(o.cle || connus.get(nom.toLowerCase()) || `essai-${nom}`), p = { uniqueId: cle, nickname: joueurs.get(cle)?.nom || nom };
    if (o.ordre === 'abonne') memo.suivis = memo.suivis.filter((x) => x !== cle);
    if (o.ordre === 'arrivee') venus.delete(cle);
    if (o.ordre === 'cadeau') evenement('gift', { ...p, giftName: 'bonus', diamondCount: Number(o.pieces) || 1, giftType: 2, repeatEnd: true }); else evenement(o.ordre === 'abonne' ? 'follow' : 'member', p);
  } else if (o.ordre === 'essai' && o.texte) { const nom = String(o.nom || 'Test'); evenement('chat', { uniqueId: connus.get(nom.toLowerCase()) || `essai-${nom}`, nickname: nom, comment: String(o.texte) }); }
}
const resume = () => {
  const q = partie.question;
  return {
    vu: Date.now(), jeu: 'fuji', cadence: cadence(), credits, langue, youtube, phase: racine.dataset.phase, pause: enPause, chat: essai ? 'essai' : chatOk ? 'ok' : 'attente', son: ctx?.state === 'running',
    expedition: memo.expedition, sommets: memo.sommets, record: memo.record, likes, palier, vent: ventDu, aLire, venus: venus.size, reglages: paroles.reglages(), quiParle: paroles.quiParle(), photos: photosOk,
    question: q && { n: q.n, sorte: q.sorte, fois: q.fois, texte: q.kanji ? `${q.texte} ${q.kanji}` : q.mot ? `${q.texte}${deuxPoints} ${q.lettres.join(' ')}` : q.texte, options: q.options || null, bonne: q.mot ? q.bons.join(' / ') : `${LETTRES[q.bonne]}. ${q.options[q.bonne]}`, fait: q.fait, reste: Math.ceil(chrono.reste), reponses: reponses.size },
    equipes: { rouge: Math.round(moyenne('rouge')), blanc: Math.round(moyenne('blanc')) },
    joueurs: [...joueurs.values()].filter((j) => !j.bete).sort((x, y) => (y.montee - x.montee) || y.alt - x.alt).slice(0, 60).map((j) => ({ cle: j.cle, nom: j.nom, equipe: j.equipe, alt: j.alt, bons: j.bons, sac: j.sac, joue: dansLaMontee(j), repondu: reponses.has(j.cle), photo: profils.get(j.cle) || null, cachee: cachees.has(j.cle) })), alertes,
  };
};
(async function ecouterLaRegie() {
  let dernier = null;
  for (;;) {
    try {
      fetch('/visa/api/etat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resume()) }).catch(() => {});
      const r = await (await fetch(`/visa/api/ordre${dernier === null ? '' : `?apres=${dernier}`}`)).json();
      if (dernier !== null) for (const o of r.ordres) { try { obeir(o); } catch (e) { console.warn('Fuji, ordre :', e); } }
      dernier = r.numero;
    } catch { /* le serveur est arrêté : on continue sans régie */ }
    await new Promise((ok) => setTimeout(ok, 400));
  }
})();

// ================ Les lieux de la carte, pour les photos : la copie du tableau gardée dans le site
function lireCsv(t) {
  const l = []; let r = [''], q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { r[r.length - 1] += '"'; i++; } else q = false; } else r[r.length - 1] += c; } else if (c === '"') q = true; else if (c === ',') r.push(''); else if (c === '\n') { l.push(r); r = ['']; } else if (c !== '\r') r[r.length - 1] += c;
  }
  if (r.length > 1) l.push(r);
  const [tete, ...reste] = l;
  return reste.map((x) => Object.fromEntries(tete.map((k, i) => [k.replace(/^﻿/, ''), (x[i] || '').trim()])));
}
async function chargerLieux(prefectures) {
  const [csv, photos] = await Promise.all([fetch('/data/secours-lieux.csv').then((r) => r.text()), fetch('/data/photos-jeu.json').then((r) => r.json())]);
  const slug = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return lireCsv(csv).flatMap((r) => {
    const id = /\/video\/(\d+)/.exec(r['Lien TikTok'])?.[1], g = r['Coordonnées GPS'].split(',').map(Number), en = r['Nom (EN)'];
    // (seulement les images de ses propres vidéos : les autres demandent un crédit à l'écran)
    if (!en || JAMAIS.has(slug(en)) || !id || !photos[id]?.maVideo || g.length < 2 || !g.every(Number.isFinite) || /^non$/i.test(r['Afficher ?'])) return [];
    return [{ id: slug(en), nom: { en, fr: r['Nom (FR)'] || en, ja: r['Nom (日本語)'] }, prefecture: prefectures(g[1], g[0]), photo: `/photos/jeu/${id}.jpg` }];
  });
}

// ================ C'est parti
/** La répétition, derrière le rideau : chaque plan, chaque heure, une carte de chaque sorte. Sans elle, la première fois s'arrête net. */
async function repeter() {
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms)), liste = questions.expedition(), vues = [...new Map(liste.map((q) => [`${q.sorte}${!!q.image}`, q])).values()];
  racine.classList.add('repete');
  for (const k of ['rouge', 'blanc']) for (const ailes of [false, true]) scene.portrait({ cle: 'vitrine', nom: '', equipe: k, ailes });
  scene.ajouter({ cle: 'repetition', nom: 'Bunbuku', equipe: 'rouge', ailes: true }, 2600);
  for (const [plan, h] of [['depart', 0], ['montee', 0.45], ['large', 0.8], ['sommet', 1]]) { scene.sauterA(plan); scene.heure(h, true); scene.confettis(20); await pause(260); }
  scene.drapeau('rouge'); scene.fanions([{ cle: 'x', nom: 'x', equipe: 'blanc' }]); await pause(250);
  phase('question');
  $('.fuji-pied span').textContent = X.surCarte + partie.liste?.map((q) => q.texte).join('');
  for (const q of vues) { montrerQuestion(q); await pause(140); }
  phase('podium'); podium([{ v: { cle: 'repetition', nom: 'x', equipe: 'rouge' }, nom: 'x', alt: 2305, bons: 0 }], 'rouge');
  await pause(250);
  scene.enlever('repetition'); scene.drapeau(null); scene.fanions(memo.fanions);
  phase('attente');
  racine.classList.remove('repete');
}
etatChat(false);
majLikes();
{ // les vignettes des cadeaux : un grimpeur avec les ailes du tengu
  const img = $('[data-palier="ailes"] img');
  if (img) { let k = 0; const t = () => { img.src = scene.portrait({ cle: 'vitrine', nom: '', equipe: k++ % 2 ? 'blanc' : 'rouge', ailes: true }); }; setTimeout(t, 300); setInterval(t, 4000); }
}
(async () => {
  const [prefectures, geo] = await Promise.all([chargerPrefectures('/data/prefectures.geojson'), fetch('/data/prefectures.geojson').then((r) => r.json()), document.fonts.ready.catch(() => {})]);
  dessinerJapon(geo);
  const lieux = await chargerLieux(prefectures);
  questions = creerQuestions({ langue, lieux, faitDe: (l) => MISSIONS[l.id]?.[langue === 'fr' ? 3 : 2] || '', passees: memo.passees });
  if (parametres.get('repetition') !== 'non') await repeter().catch((e) => { console.warn('Fuji, répétition :', e); racine.classList.remove('repete'); });
  scene.fanions(memo.fanions);
  await paroles.chaude('Welcome to Mount Fuji.', langue, 25); // (sous le rideau : le moteur des voix se charge)
  await expedition();
  if (essai) fauxSpectateurs(); else brancherChat();
  for (;;) {
    try {
      await monter();
      if (recommencer) { taire(); chrono.marche = false; }
      await nuage(() => { expedition(); });
    } catch (e) {
      console.warn('Fuji :', e);
      taire();
      await new Promise((ok) => setTimeout(ok, 2000));
      await expedition();
    }
  }
})().catch((e) => console.error('Fuji :', e));

// pour la console et les essais : window.live.chat('pseudo', 'B'), window.live.evenement('like', { totalLikeCount: 500 })
window.live = { questions: () => questions, montrerQuestion, pied, enMorceaux, paroles, scene, joueurs, partie, chrono, reponses, memo, lireReponse, obeir, etat: resume, evenement, chat: (nom, texte) => evenement('chat', { uniqueId: nom, nickname: nom, comment: texte }) };
