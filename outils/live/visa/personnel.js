// ================================================================
//  Le live « Visa for Japan » : Bunbuku parle à une personne, pas à un chat (2026-12-13, le propriétaire : « que ses réponses
//  soient bien personnalisées à toutes les personnes en fonction de la demande »).
//  La blague vient de repliques.js (le thème de la demande). Ici, on l'entoure :
//    l'ouverture   son nom, et ce qu'on sait vraiment de lui : c'est son 2e visa, il vient de Kyoto, il porte une armure, il a
//                  fait un cadeau, il a crié en majuscules, il n'a écrit qu'un mot…
//    la fin        où il part, et s'il est le premier de la journée dans cette préfecture, ou le quatrième
//  Tout est vrai : rien n'est inventé sur la personne. Aucune IA.
//
//  Le texte affiché et le texte dit peuvent différer : « ⟦à l'écran|à la voix⟧ ». {nom} est dit sans ses chiffres ni ses signes,
//  et les mots de la personne (entre guillemets) s'affichent, mais la voix dit « ça » : elle ne répète jamais le chat.
// ================================================================
import { pseudoPropre, verifier } from './filtre.js';

const paquets = new Map();
/** Une phrase de la liste, sans répétition tant que tout n'a pas servi. */
function tirer(cle, liste) {
  let p = paquets.get(cle);
  if (!p?.length) { p = liste.map((_, i) => i).sort(() => Math.random() - 0.5); paquets.set(cle, p); }
  return liste[p.pop()];
}

const OUVERTURES = {
  en: {
    garde: ['{nom}. My own boss, in my own line.'],
    samourai: ['{nom}, the sword stays outside.', '{nom} comes in full armour. For a form.'],
    ninja: ['{nom}! I did not hear you come in.', 'I can see you, {nom}. Almost.'],
    kimono: ['{nom}, very elegant. I should have ironed my hat.', 'Look at {nom}. This is how one dresses for an office.'],
    tengu: ['{nom}, the nose will not fit in the photo.', '{nom}, mind the nose, I have a low roof.'],
    cadeau: ['{nom}, thank you for the gift. I am impartial. Mostly.', '{nom} brought a gift. I saw nothing. I saw everything.'],
    abonne: ['{nom}, my newest follower. Stand straight.', '{nom} follows me now. I must behave.'],
    retour: ['{nom}. Again.', '{nom} is back, with a new story.', 'Ah, {nom}. I kept your form warm.'],
    encore: ['{nom}! Already back from {avant}.', '{nom}. {avant} was not enough, I see.', 'Visa number {visite} today, {nom}. My stamp knows you.'],
    crie: ['No need to shout, {nom}. I am right here.', '{nom}, capital letters do not go faster.'],
    emoji: ['{nom} speaks in small pictures. I understand all of them.', 'Not one letter, {nom}. Only pictures. Fine.'],
    long: ['{nom} wrote a novel. I read all of it.', 'That is a long answer, {nom}. The box was small.'],
    court: ['One word, {nom}. I like people like you.', '{nom} goes straight to the point.'],
    question: ['Good question, {nom}.', '{nom} has a question. I have tea.'],
    poli: ['{nom} says please. Write that down, everybody.', 'Such good manners, {nom}.'],
    exclame: ['Breathe, {nom}. Breathe.', '{nom} is very awake today.'],
    rond: ['{nom}, you are visitor number {numero} today. No prize. But well done.'],
    nuit: ['It is {heure} in Tokyo, {nom}. I open anyway.', '{nom}. It is {heure} in Tokyo. Even the cats are asleep.'],
    matin: ['Good morning from Tokyo, {nom}. It is {heure} here.'],
    monde: ['{nom}! Finally. You see the line behind you.', 'Your turn, {nom}. The others are watching.'],
    simple: ['Ah, {nom}.', '{nom}. Let me read.', 'Next, {nom}.', 'So, {nom}.', '{nom}. I was waiting for you.', 'Good. {nom}.', '{nom}, come closer.', 'Let us see, {nom}.'],
    theme: ['⟦“{mot}”|This⟧, {nom}. I see.', '{nom} wrote ⟦“{mot}”|this⟧. I put on my glasses.', '⟦“{mot}”|That⟧. Noted, {nom}.'],
  },
  fr: {
    garde: ['{nom}. Mon propre chef, dans ma propre file.'],
    samourai: ['{nom}, le sabre reste dehors.', '{nom} vient en armure. Pour un formulaire.'],
    ninja: ['{nom} ! Je ne t’ai pas entendu entrer.', 'Je te vois, {nom}. Presque.'],
    kimono: ['{nom}, quelle élégance. J’aurais dû repasser mon chapeau.', 'Regardez {nom}. Voilà comment on s’habille pour aller au bureau.'],
    tengu: ['{nom}, le nez ne rentre pas sur la photo.', '{nom}, attention au nez, mon toit est bas.'],
    cadeau: ['{nom}, merci pour le cadeau. Je reste impartial. Presque.', '{nom} a fait un cadeau. Je n’ai rien vu. J’ai tout vu.'],
    abonne: ['{nom} vient de s’abonner. On se tient droit.', '{nom} me suit, maintenant. Je dois bien me tenir.'],
    retour: ['{nom}. Encore.', '{nom} revient, avec une nouvelle histoire.', 'Ah, {nom}. J’ai gardé ton formulaire au chaud.'],
    encore: ['{nom} ! Déjà de retour de {avant}.', '{nom}. {avant}, ça n’a pas suffi, je vois.', 'Visa numéro {visite} aujourd’hui, {nom}. Mon tampon te connaît.'],
    crie: ['Pas besoin de crier, {nom}. Je suis juste là.', '{nom}, les majuscules ne vont pas plus vite.'],
    emoji: ['{nom} parle en petits dessins. Je les comprends tous.', 'Pas une lettre, {nom}. Que des dessins. Très bien.'],
    long: ['{nom} a écrit un roman. J’ai tout lu.', 'C’est une longue réponse, {nom}. La case était petite.'],
    court: ['Un mot, {nom}. J’aime les gens comme toi.', '{nom} va droit au but.'],
    question: ['Bonne question, {nom}.', '{nom} a une question. Moi, j’ai du thé.'],
    poli: ['{nom} dit s’il te plaît. Prenez des notes, les autres.', 'Quelles bonnes manières, {nom}.'],
    exclame: ['Respire, {nom}. Respire.', '{nom} est très réveillé aujourd’hui.'],
    rond: ['{nom}, tu es le visiteur numéro {numero} du jour. Pas de cadeau. Mais bravo.'],
    nuit: ['Il est {heure} à Tokyo, {nom}. J’ouvre quand même.', '{nom}. Il est {heure} à Tokyo. Même les chats dorment.'],
    matin: ['Bonjour de Tokyo, {nom}. Ici, il est {heure}.'],
    monde: ['{nom} ! Enfin. Tu as vu la file, derrière toi ?', 'À toi, {nom}. Les autres regardent.'],
    simple: ['Ah, {nom}.', '{nom}. Je lis.', 'Au suivant, {nom}.', 'Alors, {nom}.', '{nom}. Je t’attendais.', 'Bien. {nom}.', '{nom}, approche.', 'Voyons voir, {nom}.'],
    theme: ['⟦« {mot} »|Ça⟧, {nom}. Je vois.', '{nom} a écrit ⟦« {mot} »|ça⟧. Je mets mes lunettes.', '⟦« {mot} »|Ça⟧. C’est noté, {nom}.'],
  },
};
// La fin, quand il accepte : où l'on part, et combien y sont déjà
const FINS = {
  en: {
    premiere: ['{lieu}. First visitor in {pref} today.', 'You go to {lieu}. Nobody from this chat has seen {pref} today.', '{pref} was waiting for somebody. {lieu}.'],
    nouvelle: ['{lieu}, in {pref}. That makes {total} prefectures out of 47.'],
    suite: ['{lieu}. You are number {rang} in {pref} today.', 'You go to {lieu}. {autres} in {pref} already, say hello.'],
    simple: ['Off you go. {lieu}.', 'Destination: {lieu}.'],
  },
  fr: {
    premiere: ['{lieu}. Première visite du jour : {pref}.', 'Tu pars pour {lieu}. Personne du chat n’y est allé aujourd’hui.', 'La préfecture de {pref} attendait quelqu’un. {lieu}.'],
    nouvelle: ['{lieu}, {pref}. Ça fait {total} préfectures sur 47.'],
    suite: ['{lieu}. Voyageur numéro {rang} du jour dans la préfecture de {pref}.', 'Tu pars pour {lieu}. {autres} déjà dans le coin, dis bonjour.'],
    simple: ['En route. {lieu}.', 'Destination : {lieu}.'],
  },
};
// Pourquoi ce lieu-là pour cette demande-là, quand le lien ne saute pas aux yeux (thème de repliques.js / lieu). Que du vrai.
const RAISONS = {
  'ramen/fudo-falls': ['In summer, the noodles there come down a stream.', 'L’été, là-bas, les nouilles descendent dans l’eau.'],
  'ramen/izushi-castle-ruins': ['The town below is famous for its soba noodles.', 'La ville, en bas, est connue pour ses nouilles soba.'],
  'ramen/togakushi-shrine': ['The soba noodles there are famous.', 'Leurs nouilles soba sont célèbres.'],
  'ramen/the-hells-of-beppu': ['The town has its own cold noodles.', 'La ville a ses propres nouilles froides.'],
  'ramen/nakatsukasa-magotaro-inari-shrine': ['It is in Fukuoka, the city of Hakata ramen.', 'C’est à Fukuoka, la ville des ramen de Hakata.'],
  'sucre/saiko-iyashi-no-sato-nenba': ['There is tea, and Mount Fuji in front of it.', 'Il y a du thé, et le mont Fuji en face.'],
  'sucre/daio-wasabi-farm': ['They make ice cream with wasabi. Good luck.', 'On y fait de la glace au wasabi. Bon courage.'],
  'sucre/the-hells-of-beppu': ['They cook puddings in the steam of the hot springs.', 'On y cuit des flans à la vapeur des sources chaudes.'],
  'sucre/matsue-castle': ['Matsue is a town of tea and sweets.', 'Matsue est une ville de thé et de gâteaux.'],
  'boire/fujisan-hongu-sengen-taisha': ['The melted snow of Mount Fuji comes out there.', 'La neige fondue du mont Fuji ressort là.'],
  'boire/shiraito-falls': ['That water comes straight from Mount Fuji.', 'Cette eau vient tout droit du mont Fuji.'],
  'boire/kiyomizu-dera': ['Three streams fall there, and people line up to drink.', 'Trois filets d’eau y tombent, et on fait la queue pour boire.'],
  'sushi/ine-fishing-village': ['The houses there park boats, not cars.', 'Là-bas, les maisons garent des bateaux, pas des voitures.'],
};
const REFUS = {
  en: ['No. Try again, {nom}.', 'Back to the end of the line, {nom}.', 'Think again, {nom}. I have time.'],
  fr: ['Non. Essaie encore, {nom}.', 'Retour au bout de la file, {nom}.', 'Réfléchis, {nom}. J’ai le temps.'],
};

/** Le nom comme on le dit : « sakura.dreams_22 » → « sakura dreams » ; sans lettres latines : « traveller ». */
export function nomDit(nom, langue) {
  const s = String(nom).normalize('NFKC').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^\p{Script=Latin}'’ -]+/gu, ' ').replace(/(^|\s)[xX]+(?=\s|$)/g, ' ').replace(/(^|\s)x (?=[A-Z])/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 22).trim();
  if (s.replace(/[^\p{L}]/gu, '').length < 2 || !/[aeiouyàâéèêëîïôöùûü]/i.test(s) || !pseudoPropre(s)) return langue === 'fr' ? 'voyageur' : 'traveller';
  return s;
}
const heureDeTokyo = (langue) => { const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: 'numeric', hour12: false }).format(new Date())) % 24; return { h, dite: langue === 'fr' ? `${h} heures` : h === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12 || 12} ${h < 12 ? 'a.m.' : 'p.m.'}` }; };
const nombreDit = (n, langue) => (langue === 'fr' ? (n === 1 ? 'Une personne est' : `${n} personnes sont`) : n === 1 ? 'One person is' : `${n} people are`);

// ---- Le texte suit la voix : il s'affiche par morceaux d'une à trois phrases, chacun au moment où il est dit
const COURT = 30, LONG = 88; // lettres : en dessous, le morceau prend la phrase d'après ; jamais plus long que LONG (deux lignes)
const enPhrases = (s) => String(s).trim().split(/(?<=[.!?…])(?<!\b[ap]\.m\.)\s+/); // (« 1 a.m. in Tokyo » : une seule phrase)
/** Des phrases [à l'écran, dite] → des morceaux assez longs pour être lus, assez courts pour suivre la voix. */
function enMorceaux(paires) {
  const l = [];
  for (const [a, b] of paires) {
    const d = l.at(-1);
    if (d && (d[0].length < COURT || a.length < COURT / 2) && d[0].length + a.length < LONG) { d[0] += ` ${a}`; d[1] += ` ${b}`; } else l.push([a, b]);
  }
  return l;
}
/** Un texte et ce que la voix en dit → ses morceaux ; s'ils n'ont pas les mêmes phrases, tout reste d'un bloc. */
export function decouper(texte, voix = texte) {
  const a = enPhrases(texte), b = enPhrases(voix);
  return a.length === b.length ? enMorceaux(a.map((x, i) => [x, b[i]])) : [[texte, voix]];
}

/** Le mot de la personne à reprendre à l'écran : celui du thème s'il est court et lisible. */
function motDe(texte) {
  const s = String(texte).replace(/["“”«»⟦⟧|{}]/g, '').trim();
  return s.length >= 2 && s.length <= 24 && !verifier(s) ? s : null;
}

/**
 * r : la réponse de repliques.js ; c : { nom, texte, numero, visite (son combientième visa du jour), avant (le lieu d'avant),
 *   tenue, cadeau, abonne, garde, retour, file, pref (le nom de la préfecture), rang (son rang dans la préfecture), total
 *   (préfectures visitées, la sienne comprise), lieu (le nom du lieu), presse (beaucoup de monde : plus court) }
 * → { morceaux : [[à l'écran, dit]…], texte et voix (les mêmes, entiers) }
 */
export function personnaliser(r, c) {
  const L = r.langue === 'fr' ? 'fr' : 'en', O = OUVERTURES[L], brut = c.texte.normalize('NFKC'), lettres = brut.replace(/[^\p{L}]/gu, '');
  const { h, dite } = heureDeTokyo(L), mot = motDe(brut), mots = brut.split(/\s+/).filter(Boolean).length;
  // Ce qui est vrai de cette personne, du plus rare au plus courant ; on prend souvent le premier, parfois le deuxième
  const vrais = [];
  if (c.garde) vrais.push('garde');
  if (c.tenue && O[c.tenue]) vrais.push(c.tenue);
  if (c.cadeau) vrais.push('cadeau');
  if (c.abonne) vrais.push('abonne');
  if (c.retour) vrais.push('retour');
  if (c.visite > 1 && c.avant) vrais.push('encore');
  if (c.numero % 25 === 0) vrais.push('rond');
  if (lettres.length >= 5 && lettres === lettres.toUpperCase() && lettres !== lettres.toLowerCase()) vrais.push('crie');
  if (!lettres.length) vrais.push('emoji');
  if (brut.length > 58) vrais.push('long');
  if (/\b(please|pls|plz|svp|stp|s'il (te|vous) pla[iî]t)\b|お願い/i.test(brut)) vrais.push('poli');
  if (/!{2,}/.test(brut)) vrais.push('exclame');
  if (/\?\s*$/.test(brut)) vrais.push('question');
  if (vrais.length < 1) {
    if (mots === 1 && lettres.length > 2) vrais.push('court', 'theme');
    else if (mot) vrais.push('theme');
    if (c.file >= 4) vrais.push('monde');
    if (h < 5) vrais.push('nuit'); else if (h >= 6 && h < 9) vrais.push('matin');
    vrais.push('simple', 'simple');
    vrais.sort(() => Math.random() - 0.5);
  }
  const quoi = vrais[vrais.length > 1 && Math.random() < 0.3 ? 1 : 0];
  let debut = tirer(`o-${quoi}-${L}`, O[quoi]);
  if (c.presse && debut.length > 34) debut = tirer(`o-simple-${L}`, O.simple);
  let fin = '';
  if (!r.ok) fin = r.texte.length < 95 && !c.presse ? tirer(`r-${L}`, REFUS[L]) : '';
  else if (c.lieu && c.pref) {
    const F = FINS[L], sorte = c.rang === 1 ? (c.total > 2 && Math.random() < 0.4 ? 'nouvelle' : 'premiere') : 'suite';
    fin = tirer(`f-${sorte}-${L}`, F[sorte]);
    const raison = RAISONS[`${r.theme}/${r.lieu?.id}`]?.[L === 'fr' ? 1 : 0];
    if (raison) fin = `{lieu}. ${raison}`;
    else if (c.presse || r.texte.includes(c.lieu) || debut.length + r.texte.length + fin.length > 140) fin = tirer(`f-simple-${L}`, F.simple);
  }
  const phrases = enPhrases([debut, r.texte, fin].filter(Boolean).join(' '));
  const mettre = (s, nom) => s.replaceAll('{nom}', nom).replaceAll('{avant}', c.avant || '').replaceAll('{visite}', c.visite).replaceAll('{numero}', c.numero).replaceAll('{heure}', dite)
    .replaceAll('{lieu}', c.lieu || '').replaceAll('{pref}', c.pref || '').replaceAll('{total}', c.total).replaceAll('{rang}', c.rang).replaceAll('{autres}', nombreDit(c.rang - 1, L)).replaceAll('{mot}', mot || '');
  const cote = (s, k) => s.replace(/⟦([^|⟧]*)\|([^⟧]*)⟧/g, (_, a, b) => (k ? b : a));
  const majuscule = (s) => s.replace(/(^[“«\s]*|(?<![ap]\.m)[.!?] )\p{Ll}/gu, (x) => x.toUpperCase());
  // (le pseudo reste écrit comme la personne l'écrit : pas de majuscule ajoutée à « mike_travels »)
  const morceaux = enMorceaux(phrases.map((p) => [majuscule(mettre(cote(p, 0), '\uE000')).replaceAll('\uE000', c.nom), majuscule(mettre(cote(p, 1), nomDit(c.nom, L)))]));
  return { morceaux, texte: morceaux.map((m) => m[0]).join(' '), voix: morceaux.map((m) => m[1]).join(' ') };
}

// ================ Personne ? Bunbuku explique le jeu (le propriétaire : « quand il n'y a personne Bunbuku explique le concept »)
// titre : ce qu'on lit en grand ; dit : ce qu'il dit ; geste et plan : scene.js ; fait : ce qui se passe à l'écran (visa.js)
export const EXPLICATION = [
  { kanji: '一', geste: ['salut'], plan: 'parle',
    en: { titre: 'This is the border of Japan', dit: 'Welcome. I am Bunbuku. I am a tanuki, and I guard the door of Japan.' },
    fr: { titre: 'Ici, c’est la frontière du Japon', dit: 'Bienvenue. Je suis Bunbuku. Je suis un tanuki, et je garde la porte du Japon.' } },
  { kanji: '二', geste: ['montre'], plan: 'parle', fait: 'ecrire',
    en: { titre: 'Write why you want to come', dit: 'You write one reason in the chat. Noodles. Cats. Your ex. One word is enough.' },
    fr: { titre: 'Écris pourquoi tu veux venir', dit: 'Tu écris une raison dans le chat. Des nouilles. Des chats. Ton ex. Un mot suffit.' } },
  { kanji: '三', geste: ['lit', 'oui'], plan: 'tampon', fait: 'tampon',
    en: { titre: 'I decide: approved or refused', dit: 'I read it, I think, and I stamp. Approved, or refused. The second try always works.' },
    fr: { titre: 'Je décide : accepté ou refusé', dit: 'Je lis, je réfléchis, et je tamponne. Accepté, ou refusé. Le deuxième essai passe toujours.' } },
  { kanji: '四', geste: ['montre'], plan: 'mer', fait: 'carte',
    en: { titre: 'You land on a real place', dit: 'Then you fly to a real place in Japan, with your name on a flag. It stays on the map until tonight.' },
    fr: { titre: 'Tu atterris sur un vrai lieu', dit: 'Ensuite tu t’envoles vers un vrai lieu du Japon, avec ton nom sur un drapeau. Il reste sur la carte jusqu’à ce soir.' } },
  { kanji: '五', geste: ['oh', 'rit'], plan: 'parle', fait: 'bonus',
    en: { titre: 'Follow: one place up. Gift: a bonus', dit: 'If you follow, you move up one place. A gift gives you a pass, a costume, or my own chair.' },
    fr: { titre: 'Abonne-toi : une place. Cadeau : un bonus', dit: 'Si tu t’abonnes, tu gagnes une place. Un cadeau te donne un coupe-file, une tenue, ou ma propre chaise.' } },
  { kanji: '六', geste: ['pense', 'montre'], plan: 'large', fait: 'mot',
    en: { titre: 'Your turn: one word in the chat', dit: 'So. The stamp is ready, and the line is empty. Why do you want to come to Japan?' },
    fr: { titre: 'À toi : un mot dans le chat', dit: 'Alors. Le tampon est prêt, et la file est vide. Pourquoi veux-tu venir au Japon ?' } },
];

// ================ L'annonceuse (la voix des gares) et ce qui s'affiche en haut
const fr = (a, b) => (L) => (L === 'fr' ? b : a);
export const ANNONCES = {
  bienvenue: (noms, L) => (noms.length === 1 ? fr(`Welcome, ${noms[0]}.`, `Bienvenue, ${noms[0]}.`) : noms.length === 2 ? fr(`Welcome, ${noms[0]} and ${noms[1]}.`, `Bienvenue, ${noms[0]} et ${noms[1]}.`)
    : fr(`Welcome, ${noms[0]}, ${noms[1]}, and ${noms.length - 2} more.`, `Bienvenue, ${noms[0]}, ${noms[1]}, et ${noms.length - 2} autres.`))(L),
  guichet: (nom, L) => fr(`${nom}, please come to the counter.`, `${nom}, au guichet, s’il vous plaît.`)(L),
  arrive: (nom, lieu, fait, L) => `${fr(`${nom} has landed. ${lieu}.`, `${nom} a atterri. ${lieu}.`)(L)} ${fait}`.trim(),
  abonne: (nom, place, L) => (place ? fr(`Thank you, ${nom}. You move up one place.`, `Merci, ${nom}. Tu gagnes une place.`) : fr(`Thank you for following, ${nom}.`, `Merci pour l’abonnement, ${nom}.`))(L),
  pass: (nom, L) => fr(`${nom} skips the line.`, `${nom} passe devant tout le monde.`)(L),
  tenue: (nom, quoi, L) => fr(`${nom} puts on the ${quoi} costume.`, `${nom} enfile la tenue de ${quoi}.`)(L),
  garde: (nom, L) => fr(`${nom} takes the place of Bunbuku.`, `${nom} prend la place de Bunbuku.`)(L),
  fete: (n, L) => fr(`${n} likes. Look at the sky.`, `${n} j’aime. Regardez le ciel.`)(L),
};
// Quand un donateur est derrière le comptoir : Bunbuku lui demande son avis, et le chat attend
export const CHEF = {
  en: { demande: ['Boss {chef}? Yes or no?', '{chef}, you have the stamp. Yes or no?', 'It is your chair, {chef}. Do we let them in?'], oui: ['The boss says yes.', '{chef} has spoken. It is a yes.'], non: ['The boss says no. I would have said yes. Maybe.', '{chef} has spoken. It is a no.'], tait: ['The boss is thinking. I decide.', 'No answer from the boss. Back to me.'] },
  fr: { demande: ['Chef {chef} ? Oui ou non ?', '{chef}, c’est toi qui as le tampon. Oui ou non ?', 'C’est ta chaise, {chef}. On laisse entrer ?'], oui: ['Le chef dit oui.', '{chef} a parlé. C’est oui.'], non: ['Le chef dit non. Moi, j’aurais dit oui. Peut-être.', '{chef} a parlé. C’est non.'], tait: ['Le chef réfléchit. Je décide.', 'Pas de réponse du chef. Je reprends.'] },
};
export const direAuChef = (quoi, chef, L) => { const s = tirer(`c-${quoi}-${L}`, CHEF[L][quoi]); return { texte: s.replaceAll('{chef}', chef), voix: s.replaceAll('{chef}', nomDit(chef, L)) }; };
