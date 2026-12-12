// ================================================================
//  Le live « Visa for Japan » (2026-12-12, le propriétaire, devant trois exemples de lives TikTok : « on va commencer par le 1 »).
//  Le spectateur écrit dans le chat pourquoi il veut venir au Japon. Son personnage s'avance au guichet, Bunbuku répond une
//  blague et tamponne : 入国許可 (permis d'entrer) ou 不許可 (refusé). Accepté, la carte vole jusqu'à un vrai lieu de la carte,
//  y plante son drapeau, et lui donne un métier pour rire. Un palier de « j'aime » lance les feux d'artifice sur le Japon.
//
//  Ce fichier prend la place de site/live.js, mais seulement sur le PC (serveur.py le sert à sa place) : la carte en ligne
//  n'en sait rien. Il reçoit donc les mêmes outils que lui (app.js, lancerLive).
//    scene.js      le guichet en 3D et les personnages (ceux de la balade)
//    repliques.js  ce que Bunbuku comprend et répond (tout est écrit d'avance : aucune IA, rien ne sort du PC)
//    missions.js   le métier et le petit fait vrai de chaque lieu
//    filtre.js     ce qui n'a pas le droit d'aller à l'écran
//    regie.html    la télécommande de l'animateur (http://localhost:8130/regie)
//  Adresses : /?live (anglais), /?live=fr ; &essai (de faux spectateurs) ; &likes=300 (le premier palier) ; &youtube
//  (le chat YouTube par Streamer.bot) ; &musique=non.
//  Les commentaires, cadeaux, abonnements et « j'aime » arrivent par TikFinity (ws://localhost:21213), comme pour « Devine le lieu ».
// ================================================================
import { echapper } from '/commun.js';
import { creerHanabi } from '/hanabi.js';
import { creerScene } from '/visa/scene.js';
import { repondre, missionDe, themesDe, CALME, INVITES } from '/visa/repliques.js';
import { verifier, pseudoPropre, messagePropre } from '/visa/filtre.js';

const PENTE = 35; // l'inclinaison de la vue du Japon
const SCENE_Y = 740; // le haut de la toile du guichet dans la colonne (sur 1920), comme dans visa.css
const FILE_MAX = 12;
const SUR_PLACE = 6.5; // s devant le lieu, la carte arrivée
const VOL = 4.6; // s de vol
const ENTRE_DEUX = 8; // passages à attendre avant de revenir au guichet, quand il y a du monde
const MEMO = 'visaJour'; // localStorage : { jour, numero, visas: { clé: { nom, lieu } } }, effacé le lendemain
const MEMO_BANNIS = 'visaBannis';
const SOURCE = 'visas-du-jour';
const JAPON = [[122.9, 24.0], [146.0, 45.6]];
const BOUTS = [[145.3, 44.35], [141.94, 45.52], [145.82, 43.38], [143.25, 41.93], [140.9, 41.5], [140.87, 35.7], [138.85, 34.6],
  [137.3, 37.5], [135.76, 33.43], [130.66, 30.99], [129.3, 34.6], [128.7, 32.6], [130.5, 30.35], [127.68, 26.1]];
const STREAMERBOT = 'ws://127.0.0.1:8080/';
const EVENEMENTS_YOUTUBE = ['Message', 'SuperChat', 'SuperSticker', 'NewSponsor', 'MembershipGift', 'NewSubscriber'];

const rangEn = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
const TEXTES = {
  en: {
    titre: 'Visa for Japan', consigne: 'Write in the chat why you want to come', compte: (n) => (n > 1 ? `${n} visas today` : `${n} visa today`),
    demande: 'Visa application', nom: 'Name', motif: 'Reason', numero: (n) => `no. ${n}`, invite: 'A character from my 3D walk',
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
    voyageur: (n) => `Traveller ${n}`, nombre: (n) => n.toLocaleString('en-US'),
  },
  fr: {
    titre: 'Visa pour le Japon', consigne: 'Écris dans le chat pourquoi tu veux venir', compte: (n) => `${n} visa${n > 1 ? 's' : ''} aujourd’hui`,
    demande: 'Demande de visa', nom: 'Nom', motif: 'Motif', numero: (n) => `n° ${n}`, invite: 'Un personnage de ma balade 3D',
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
    voyageur: (n) => `Voyageur ${n}`, nombre: (n) => n.toLocaleString('fr-FR'),
  },
};

const raccourcir = (s, n = 18) => { const l = [...s]; return l.length > n ? `${l.slice(0, n - 1).join('').trimEnd()}…` : s; };
const borner = (x, a, b) => Math.max(a, Math.min(b, x));
const hasard = (l) => l[Math.floor(Math.random() * l.length)];

/** outils : les mêmes que pour site/live.js (voir app.js, lancerLive). */
export function brancherLive(map, maplibregl, outils) {
  const { enLangue, lieux, infos, photo, video, prefectures, preparerVol, adresse, logo, orientation, essai } = outils;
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
      <header class="visa-tete">
        ${logo ? `<img class="visa-logo" alt="" src="${echapper(logo)}">` : ''}
        <div class="visa-tete-textes"><b>${echapper(X.titre)}</b><span>${echapper(X.consigne)}</span></div>
        <small class="visa-compte"></small>
        <div class="visa-likes" hidden><i></i><span></span></div>
      </header>
      <section class="visa-fiche">
        <p class="visa-fiche-tete"></p>
        <p class="visa-ligne"><small>${echapper(X.nom)}</small><b class="visa-nom"></b></p>
        <p class="visa-ligne"><small>${echapper(X.motif)}</small><q class="visa-motif"></q></p>
        <p class="visa-retente">${echapper(X.retente)}</p>
        <div class="visa-sceau"><b></b><span></span></div>
      </section>
      <section class="visa-ouvert"><b>${echapper(X.ouvert)}</b><span>${echapper(X.exemples)}</span></section>
      <section class="visa-fete"><b></b><span>${echapper(X.fete2)}</span><small></small></section>
      <canvas class="visa-scene"></canvas>
      <div class="visa-noms"></div>
      <p class="visa-bulle"></p>
      <svg class="visa-queue" viewBox="0 0 1080 1920"><path/></svg>
      <section class="visa-lieu">
        <p class="visa-lieu-qui"></p>
        <h2 class="visa-lieu-role"></h2>
        <div class="visa-lieu-corps">
          <img class="visa-lieu-photo" alt="">
          <span class="visa-lieu-ja"></span>
          <div class="visa-lieu-textes"><b></b><small></small><p></p></div>
        </div>
        <p class="visa-lieu-adresse"></p>
        <small class="visa-lieu-credit"></small>
        <div class="visa-sceau petit"><b>入国許可</b><span>${echapper(X.oui)}</span></div>
      </section>
      <p class="visa-route"></p>
      <p class="visa-annonce"></p>
      <p class="visa-pause">${echapper(X.pause)}</p>
      <p class="visa-musique"></p>
      <p class="visa-etat"></p>
    </div>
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
  function cadrerJapon(padding) {
    map.jumpTo({ pitch: PENTE, bearing: orientation, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
    const c = map.cameraForBounds(JAPON, { padding, bearing: orientation, maxZoom: 7 });
    map.jumpTo({ center: c.center, zoom: c.zoom, padding });
    const largeur = innerWidth - padding.left - padding.right, hauteur = innerHeight - padding.top - padding.bottom;
    for (let k = 0; k < 3; k++) {
      const pts = BOUTS.map((p) => map.project(p));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const echelle = Math.min(largeur / (x1 - x0), hauteur / (y1 - y0));
      map.jumpTo({ center: map.unproject([(x0 + x1) / 2, (y0 + y1) / 2]), zoom: Math.min(7, map.getZoom() + Math.log2(echelle) * 0.97) });
    }
    return { center: map.getCenter().toArray(), zoom: map.getZoom(), pitch: PENTE, bearing: orientation, padding };
  }
  function calculerVue() {
    vueFete = cadrerJapon(bande(690, 1290, 30)); // pendant les feux d'artifice, le Japon monte au milieu et le guichet descend
    vue = cadrerJapon(bande(1352, 1895, 30));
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
  const arrivee = (l) => ({ center: [l.lng, l.lat], zoom: 12.1, pitch: 58, bearing: vue.bearing + 30, padding: bande(1020, 1500, 40) });
  function volerVers(l, duree) {
    const jeton = ++jetonVol, a = arrivee(l);
    map.stop();
    map.flyTo({ ...a, duration: VOL * 1000, essential: true });
    map.once('moveend', () => {
      if (jeton === jetonVol) map.easeTo({ bearing: a.bearing + 34, duration: duree * 1000, easing: (x) => x, essential: true });
    });
  }

  // ---- Les drapeaux du jour : un petit drapeau rouge par lieu visité ; celui du moment porte son nom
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
  function majDrapeaux() {
    const ids = new Set(Object.values(memo.visas).map((v) => v.lieu));
    map.getSource(SOURCE)?.setData({ type: 'FeatureCollection', features: lieux().filter((l) => ids.has(l.id))
      .map((l) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [l.lng, l.lat] }, properties: {} })) });
  }
  let drapeau = null;
  function planter(l, nom) {
    oterDrapeau();
    const e = document.createElement('div');
    e.className = 'visa-drapeau';
    e.innerHTML = `<div><b>${echapper(raccourcir(nom, 16))}</b></div>`;
    drapeau = new maplibregl.Marker({ element: e, anchor: 'bottom-left', opacityWhenCovered: '1' }).setLngLat([l.lng, l.lat]).addTo(map);
  }
  function oterDrapeau() { drapeau?.remove(); drapeau = null; }

  // ---- Les photos (comme « Devine le lieu » : celle du tableau, sinon une image de ses vidéos ou de Commons)
  let lesCredits = {};
  const credits = fetch('data/photos-jeu.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((c) => { lesCredits = c; });
  function imageDe(l) {
    const c = lesCredits[video(l)];
    if (photo(l) && !c?.avantTableau) return { src: photo(l), credit: null };
    return c ? { src: `photos/jeu/${video(l)}.jpg`, credit: c.maVideo ? null : c } : null;
  }

  // ================ La mémoire du jour (un rechargement de la page la garde, le lendemain l'efface)
  let memo = { jour: new Date().toLocaleDateString('sv'), numero: 0, visas: {} };
  try { const m = JSON.parse(localStorage.getItem(MEMO)); if (m?.jour === memo.jour && m.visas && !essai) memo = m; } catch { /* pas grave */ }
  const garder = () => { if (!essai) try { localStorage.setItem(MEMO, JSON.stringify(memo)); } catch { /* pas grave */ } };
  let bannis = {};
  try { bannis = JSON.parse(localStorage.getItem(MEMO_BANNIS)) || {}; } catch { /* pas grave */ }
  const vus = new Map(); // lieu → visites aujourd'hui : on envoie d'abord où personne n'est allé
  for (const v of Object.values(memo.visas)) vus.set(v.lieu, (vus.get(v.lieu) || 0) + 1);
  const majCompte = () => { const n = Object.keys(memo.visas).length; $('.visa-compte').textContent = n ? X.compte(n) : ''; };
  majCompte();

  // ================ La file
  const file = []; // { cle, nom, texte, rang (3 cadeau, 2 deuxième essai, 1 une raison, 0 un simple bonjour), retour }
  let courant = null, passages = 0, anonymes = 0;
  const refuses = new Set(), prioritaires = new Set(), passe = new Map(); // clé → n° de son dernier passage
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
    if (!s || /^@/.test(s) || (/^[\x00-\x7f]{1,2}$/.test(s) && !/hi|yo/i.test(s))) return;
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
    const nom = pseudoPropre(pseudo) || X.voyageur(++anonymes);
    const n = ranger({ cle, nom, texte: s, retour, rang: cadeau ? 3 : retour ? 2 : faible ? 0 : 1 });
    refuses.delete(cle); prioritaires.delete(cle);
    if (retour) annoncer(X.revient(raccourcir(nom)));
    else if (courant || n > 1) annoncer(X.arrive(raccourcir(nom), n + (courant ? 1 : 0)));
    montrerFile();
  }
  function alerter(pseudo, texte, sorte) {
    alertes.unshift({ nom: String(pseudo).slice(0, 40), texte: String(texte).slice(0, 160), sorte, t: Date.now() });
    alertes.length = Math.min(alertes.length, 12);
  }
  const enScene = (v) => ({ cle: v.cle, nom: v.nom, bete: v.bete });
  const montrerFile = () => scene.attendre(file.map(enScene));

  // ---- Les noms au-dessus des têtes
  const etiquettes = new Map();
  (function suivreLesTetes() {
    requestAnimationFrame(suivreLesTetes);
    if (!['guichet', 'guichet-vide', 'calme', 'fete'].includes(racine.dataset.phase)) return;
    const vues = new Set();
    scene.tetes().sort((p, q) => q.x - p.x).forEach((t, i) => {
      vues.add(t.cle);
      let e = etiquettes.get(t.cle);
      if (!e) {
        e = document.createElement('span');
        e.textContent = t.cle.startsWith('balade-') ? t.nom.split(/[ ,]/)[0] : raccourcir(t.nom, 14);
        $('.visa-noms').append(e);
        e.moitie = e.offsetWidth / 2 + 10 * b.u; // (l'étiquette du bord reste lisible en entier)
        etiquettes.set(t.cle, e);
      }
      e.classList.toggle('ici', t.guichet);
      e.style.transform = `translate(${Math.max(t.x, t.x > -60 * b.u ? e.moitie : -999).toFixed(1)}px, ${(t.y - (i % 2 ? 46 : 4) * b.u).toFixed(1)}px) translate(-50%, -100%)`;
    });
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
  function dire(texte) {
    const e = $('.visa-bulle'), q = $('.visa-queue');
    e.textContent = texte;
    e.classList.remove('visible'); q.classList.remove('visible');
    void e.offsetWidth;
    e.classList.add('visible'); q.classList.add('visible');
    const bas = (e.offsetTop + e.offsetHeight) / b.u, m = scene.bouche(), x = m.x / b.u - 62, y = m.y / b.u + SCENE_Y;
    q.firstElementChild.setAttribute('d', `M 432 ${bas - 3} Q 520 ${bas + 60} ${x} ${y} Q ${x - 40} ${bas + 40} 492 ${bas - 3}`);
    const duree = borner(1.3 + texte.length * 0.058, 3.2, 7.5);
    scene.parler(Math.min(duree - 0.8, texte.length * 0.045));
    son('parole', texte.length);
    aLire = texte;
    return duree;
  }
  const taire = () => { $('.visa-bulle').classList.remove('visible'); $('.visa-queue').classList.remove('visible'); };

  // ================ Un passage au guichet
  let avisRegie = null, reponse = null;
  async function passage(v) {
    courant = v;
    avisRegie = null;
    const debut = saut, saute = () => saut !== debut;
    const rythme = () => (file.length > 5 ? 0.75 : 1);
    const presse = v.bete ? () => file.length > 0 : null; // un personnage de la balade s'efface devant un vrai spectateur
    const n = v.bete ? 0 : ++memo.numero;
    const f = $('.visa-fiche');
    const finir = () => {
      if (saute()) scene.sortir(false);
      taire();
      passages++;
      if (!v.bete) passe.set(v.cle, passages);
      courant = null; reponse = null; aLire = '';
    };
    taire();
    f.classList.remove('tamponnee', 'refusee');
    f.querySelector('.visa-fiche-tete').textContent = v.bete ? X.invite : `${X.demande} ${X.numero(n)}`;
    f.querySelector('.visa-nom').textContent = raccourcir(v.nom, 24);
    f.querySelector('.visa-motif').textContent = v.texte;
    phase('guichet');
    scene.montrer(true);
    scene.appeler(enScene(v));
    montrerFile();
    await attendre(1.1);
    son('sonnette');
    scene.saluer();

    const choisir = () => {
      const r = v.invite
        ? { ok: avisRegie ? avisRegie === 'oui' : !v.invite.non, texte: v.invite.rep[langue], langue, lieu: lieux().find((l) => l.id === v.invite.lieu) || null }
        : repondre(v.texte, { langue, lieux: lieux(), vus, retour: v.retour, avis: avisRegie });
      return r.ok && !r.lieu ? { ...r, lieu: hasard(lieux()) } : r;
    };
    reponse = choisir();
    if (reponse.ok) preparerVol?.({ ...vue }, arrivee(reponse.lieu)).catch(() => {});
    await attendre(borner(0.9 + v.texte.length * 0.035, 1.3, 3.4) * rythme());
    if (saute()) return finir();

    await attendre(dire(reponse.texte) * rythme(), () => avisRegie);
    if (saute()) return finir();
    if (avisRegie && (avisRegie === 'oui') !== reponse.ok) { // l'animateur a décidé autrement : Bunbuku change d'avis
      reponse = choisir();
      await attendre(dire(reponse.texte) * rythme());
      if (saute()) return finir();
    }

    f.querySelector('.visa-sceau b').textContent = reponse.ok ? '入国許可' : '不許可';
    f.querySelector('.visa-sceau span').textContent = reponse.ok ? X.oui : X.non;
    f.classList.toggle('refusee', !reponse.ok);
    const ok = reponse.ok;
    scene.tamponner(() => {
      f.classList.add('tamponnee');
      son(ok ? 'accepte' : 'refuse');
      if (ok) scene.accepter();
    });
    await attendre(1.9);
    if (saute()) return finir();

    if (!ok) {
      if (!v.bete) refuses.add(v.cle);
      taire();
      await attendre(2 * rythme());
      scene.sortir(false);
      await attendre(0.9);
      return finir();
    }
    scene.sortir(true);
    await attendre(0.75);
    taire();
    await emmener(v, reponse, n, presse);
    return finir();
  }

  /** Le voyage : la carte vole au lieu, le drapeau se plante, la carte du lieu et le métier s'affichent. */
  async function emmener(v, r, n, presse) {
    const l = r.lieu, image = imageDe(l), m = missionDe(l, r.langue), e = $('.visa-lieu');
    e.querySelector('.visa-lieu-qui').innerHTML = `${n ? `${echapper(X.visa(n))} · ` : ''}<b>${echapper(raccourcir(v.nom, 24))}</b>`;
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
    e.querySelector('.visa-lieu-textes p').textContent = m.fait || (avant.length ? X.deja(avant.join(', ')) : '');
    e.querySelector('.visa-lieu-adresse').textContent = X[youtube ? 'adresseYT' : 'adresse'](adresse);
    e.querySelector('.visa-lieu-credit').textContent = image?.credit ? `Photo : ${image.credit.auteur} (${image.credit.licence})` : '';
    $('.visa-route').textContent = X.route(raccourcir(v.nom, 20));
    phase('vol');
    aLire = `${v.nom}: ${m.role}. ${m.fait}`;
    volerVers(l, SUR_PLACE + 4);
    setTimeout(() => { if (['vol', 'lieu'].includes(racine.dataset.phase)) scene.montrer(false); }, 900);
    await attendre(VOL - 1.1);
    planter(l, v.nom);
    son('drapeau');
    l.el?.classList.add('actif');
    phase('lieu');
    const tot = performance.now() + 3500; // (un personnage de la balade laisse au moins voir le lieu)
    if (n) {
      memo.visas[v.cle] = { nom: v.nom, lieu: l.id };
      vus.set(l.id, (vus.get(l.id) || 0) + 1);
      garder(); majCompte(); majDrapeaux();
    }
    await attendre((1.1 + SUR_PLACE) * (file.length > 5 ? 0.8 : 1), presse && (() => performance.now() > tot && presse()));
    l.el?.classList.remove('actif');
    oterDrapeau();
    scene.montrer(true);
    allerAuJapon(2800);
  }

  // ---- Personne au guichet : Bunbuku marmonne ; une fois sur deux, un personnage de la balade se présente
  const tas = { calme: [], invites: [] };
  const piocher = (quoi, liste) => { if (!tas[quoi].length) tas[quoi] = [...liste].sort(() => Math.random() - 0.5); return tas[quoi].pop(); };
  let creux = 0;
  async function calme() {
    const quelquun = () => file.length > 0 || fetesDues > 0;
    phase('calme');
    scene.montrer(true);
    montrerFile();
    await attendre(1.2, quelquun);
    if (quelquun()) return;
    await attendre(dire(piocher('calme', CALME[langue])) + 1, quelquun);
    taire();
    aLire = '';
    if (quelquun()) return;
    await attendre(3.5, quelquun);
    if (quelquun() || ++creux % 2) return;
    const i = piocher('invites', INVITES);
    await passage({ cle: `balade-${i.bete}`, nom: i.nom[langue], texte: i.dit[langue], bete: i.bete, invite: i, retour: false, rang: 0 });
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
    son('fete');
    const tirs = setInterval(() => son('feu'), 900);
    await attendre(10);
    clearInterval(tirs);
    phase(file.length ? 'guichet-vide' : 'calme');
    allerAuJapon(1600);
    await attendre(0.9);
    setTimeout(() => toiles.forEach((e) => e.remove()), 900);
  }

  // ---- Les annonces (arrivées, mercis) : une à la fois ; les mercis passent devant
  const annonces = [];
  let annonceEnCours = false;
  function annoncer(texte, merci = false) {
    if (!merci && annonces.length > 2) return;
    if (merci) annonces.unshift({ texte, merci }); else annonces.push({ texte, merci });
    annonces.length = Math.min(annonces.length, 6);
    if (!annonceEnCours) annonceSuivante();
  }
  function annonceSuivante() {
    const a = annonces.shift(), e = $('.visa-annonce');
    annonceEnCours = !!a;
    e.classList.toggle('visible', !!a);
    if (!a) return;
    e.textContent = a.texte;
    e.classList.toggle('merci', a.merci);
    if (a.merci) son('merci');
    setTimeout(() => { e.classList.remove('visible'); setTimeout(annonceSuivante, 380); }, a.merci ? 3400 : 1900);
  }

  // ================ Les événements (TikFinity, au format de TikTok-Live-Connector ; Streamer.bot pour YouTube)
  function evenement(sorte, d = {}) {
    const u = d.user || {};
    const cle = String(d.uniqueId || u.uniqueId || d.userId || u.userId || '');
    const pseudo = String(d.nickname || u.nickname || d.uniqueId || u.uniqueId || '');
    const nom = () => raccourcir(pseudoPropre(pseudo) || pseudoPropre(cle) || X.voyageur('').trim(), 20);
    if (bannis[cle]) return;
    if (sorte === 'chat') surChat(cle, pseudoPropre(pseudo) ? pseudo : cle, d.comment);
    else if (sorte === 'like') surLikes(d);
    else if (sorte === 'follow') annoncer(X[youtube ? 'abonneYT' : 'abonne'](nom()), true);
    else if (sorte === 'share') annoncer(X.partage(nom()), true);
    else if (sorte === 'gift') {
      const g = d.giftDetails || {};
      if ((d.giftType ?? g.giftType) === 1 && d.repeatEnd === false) return; // une série de roses : on attend la fin
      const n = Number(d.repeatCount) || 1, quoi = messagePropre(d.giftName || g.giftName || d.extendedGiftInfo?.name || 'gift');
      annoncer(X.cadeau(nom(), n > 1 ? `${quoi} ×${n}` : quoi), true);
      const ici = file.find((v) => v.cle === cle);
      if (ici) { file.splice(file.indexOf(ici), 1); ici.rang = 3; ranger(ici); montrerFile(); } else if (courant?.cle !== cle) prioritaires.add(cle);
    }
  }
  function evenementYouTube(type, d) {
    const u = d.user || {};
    const nom = String(u.name || d.userName || d.displayName || '?');
    const p = { uniqueId: String(u.id || d.userId || nom), nickname: nom };
    if (type === 'Message') evenement('chat', { ...p, comment: d.message ?? d.text ?? '' });
    else if (type === 'NewSubscriber' || type === 'NewSponsor' || type === 'MembershipGift') evenement('follow', p);
    else if (type === 'SuperChat' || type === 'SuperSticker') evenement('gift', { ...p, giftName: String(d.amount || d.amountDisplayString || 'Super Chat') });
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
      'just to sleep', 'haunted places', 'I want to take the shinkansen and see every single castle of the country with my grandmother', 'onsen please', 'the beach', 'Korea', 'volcano', 'je veux voir les temples et les lanternes', 'surprise me', 'fuck you', 'Motonosumi'];
    let i = 0, total = 0;
    const ordre = [...messages].sort(() => Math.random() - 0.5);
    (function suivant() {
      const nom = hasard(noms), p = { uniqueId: nom, nickname: nom };
      if (file.length < 5 || Math.random() < 0.2) evenement('chat', { ...p, comment: ordre[i++ % ordre.length] });
      if (Math.random() < 0.06) evenement('follow', p);
      if (Math.random() < 0.05) evenement('gift', { ...p, giftName: 'Rose', giftType: 1, repeatCount: 1 + Math.floor(Math.random() * 5), repeatEnd: true });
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
  const coupDeTampon = (m) => { note(120, m, 0.16, 0.3, 'sine', 55); bruit(m, 0.06, 0.22, 1800); };
  function son(sorte, n = 0) {
    if (!ctx || ctx.state !== 'running') return;
    const m = ctx.currentTime;
    if (sorte === 'sonnette') { note(2093, m, 0.9, 0.05); note(4186, m, 0.5, 0.018); note(2093, m + 0.16, 1.1, 0.045); }
    else if (sorte === 'parole') { for (let i = 0, t = m + 0.05; i < Math.min(16, n / 6); i++, t += 0.075 + Math.random() * 0.06) note(hasard([165, 185, 196, 220, 247]), t, 0.09, 0.045, 'triangle'); }
    else if (sorte === 'accepte') { coupDeTampon(m); [523, 659, 784, 1046].forEach((f, i) => note(f, m + 0.16 + i * 0.07, 0.7, 0.05)); }
    else if (sorte === 'refuse') { coupDeTampon(m); note(233, m + 0.2, 0.28, 0.06, 'triangle'); note(175, m + 0.46, 0.5, 0.06, 'triangle'); }
    else if (sorte === 'drapeau') { bruit(m, 0.09, 0.16, 900); note(196, m, 1.8, 0.1); note(294, m + 0.02, 1.7, 0.06); note(392, m + 0.04, 1.5, 0.045); note(1568, m + 0.06, 0.8, 0.02); }
    else if (sorte === 'merci') { note(784, m, 0.35, 0.05); note(1046, m + 0.1, 0.5, 0.05); }
    else if (sorte === 'fete') [392, 523, 659, 784, 1046].forEach((f, i) => note(f, m + i * 0.1, 0.9, 0.05, 'triangle'));
    else if (sorte === 'feu') { const t = m + Math.random() * 0.4; note(90, t, 0.7, 0.16, 'sine', 42); bruit(t, 0.5, 0.09, 700); bruit(t + 0.25, 0.8, 0.012, 5200, 'highpass'); }
  }

  const audio = new Audio();
  audio.volume = 0.26;
  let morceaux = [], auteurs = {}, rang = 0;
  function morceauSuivant() {
    if (!morceaux.length) return;
    const m = morceaux[rang++ % morceaux.length], a = auteurs[m.auteur];
    audio.src = m.fichier;
    $('.visa-musique').textContent = `♪ ${m.titre} · ${a?.nom || ''}${a?.licence ? ` (${a.licence})` : ''}`;
    audio.play().catch(() => {});
  }
  audio.addEventListener('ended', morceauSuivant);
  audio.addEventListener('error', () => setTimeout(morceauSuivant, 1000));
  if (outils.musique !== false) {
    fetch('data/musique.json').then((r) => r.json()).then((d) => {
      auteurs = d.auteurs || {};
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
    try { localStorage.setItem(MEMO_BANNIS, JSON.stringify(bannis)); } catch { /* pas grave */ }
    if (v && v === courant) saut++; else if (v) { file.splice(file.indexOf(v), 1); montrerFile(); }
    if (memo.visas[cle]) { delete memo.visas[cle]; garder(); majCompte(); majDrapeaux(); }
  }
  function obeir(o) {
    const i = file.findIndex((v) => v.cle === o.cle);
    if (o.ordre === 'passer') { if (o.cle && o.cle !== courant?.cle) { if (i >= 0) { file.splice(i, 1); montrerFile(); } } else if (courant) saut++; }
    else if (o.ordre === 'bannir' && o.cle && !String(o.cle).startsWith('balade-')) bannir(String(o.cle));
    else if (o.ordre === 'pause') { enPause = !enPause; racine.classList.toggle('en-pause', enPause); }
    else if (o.ordre === 'accepter') avisRegie = 'oui';
    else if (o.ordre === 'refuser') avisRegie = 'non';
    else if (o.ordre === 'appeler' && i >= 0) { const [v] = file.splice(i, 1); v.rang = 4; file.unshift(v); montrerFile(); }
    else if (o.ordre === 'essai' && o.texte) { const nom = String(o.nom || 'Test'); evenement('chat', { uniqueId: `essai-${nom}`, nickname: nom, comment: String(o.texte) }); }
  }
  const resume = () => ({
    vu: Date.now(), phase: racine.dataset.phase, pause: enPause, chat: essai ? 'essai' : chatOk ? 'ok' : 'attente', youtube, langue,
    son: ctx?.state === 'running', visas: Object.keys(memo.visas).length, likes, palier, aLire,
    courant: courant && { cle: courant.cle, nom: courant.nom, texte: courant.texte, balade: !!courant.bete, ok: reponse?.ok ?? null, lieu: reponse?.lieu ? enLangue(reponse.lieu.nom) : null },
    file: file.map(({ cle, nom, texte, rang: r }) => ({ cle, nom, texte, rang: r })), alertes,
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
  outils.sources?.(true);
  etatChat(false);
  majLikes();
  (async () => {
    await Promise.all([credits, prefectures()]);
    calculerVue();
    map.jumpTo(vue);
    outils.montrerLieux?.(false); // les drapeaux du jour se voient mieux sans les points des lieux
    try { poserCalque(); } catch (e) { console.warn('Visa, drapeaux :', e); }
    phase('calme');
    scene.mesurer();
    if (essai) fauxSpectateurs(); else brancherChat();
    for (;;) {
      try {
        if (fetesDues) await fete();
        else if (file.length) { creux = 0; await passage(file.shift()); } else await calme();
      } catch (e) {
        console.warn('Visa :', e);
        courant = null;
        oterDrapeau();
        await new Promise((ok) => setTimeout(ok, 2000));
      }
    }
  })().catch((e) => console.error('Visa :', e));

  // pour la console et les essais : window.live.chat('pseudo', 'ramen'), window.live.evenement('like', { totalLikeCount: 500 })
  return { chat: (nom, texte) => evenement('chat', { uniqueId: nom, nickname: nom, comment: texte }), evenement, etat: resume, ordre: obeir };
}
