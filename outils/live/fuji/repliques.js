// ================================================================
//  Le live « Climb Mount Fuji » : ce que disent Bunbuku (le guide) et l'annonceuse (2026-12-16). Tout est écrit d'avance.
//    direGuide(quoi, langue, { nom, … })   une phrase de Bunbuku, jamais la même deux fois de suite → { texte, voix }
//    ANNONCES                              les phrases de l'annonceuse
//    ORDINAUX, STATIONS                    les étapes du sentier Yoshida (la cinquième station est au départ, la dixième au sommet)
//  Ses phrases sont courtes : le spectateur est venu jouer. Une blague ne vise jamais quelqu'un qui s'est trompé tout seul.
//  Pour en ajouter : une ligne de plus dans une liste, dans les deux langues.
// ================================================================
import { nomDit } from '/visa/personnel.js';

const G = {
  // ---- Le départ d'une expédition (la toute première fois du live : regle)
  regle: {
    en: ['Welcome to Mount Fuji. Ten questions up to the summit. Write A, B, C or D in the chat, and your climber goes up.', 'I am Bunbuku, your guide. Ten questions, two teams, one summit. Answer with one letter: A, B, C or D.'],
    fr: ['Bienvenue au mont Fuji. Dix questions jusqu’au sommet. Écris A, B, C ou D dans le chat, et ton grimpeur monte.', 'Je suis Bunbuku, ton guide. Dix questions, deux équipes, un sommet. Réponds avec une lettre : A, B, C ou D.'],
  },
  depart: {
    en: ['New climb. Everybody starts from here. Even the legends.', 'Laces tied? Ten questions. The summit is that way. Up.', 'Fifth station. The last toilets for a long time. Let us go.', 'New climb, new chances. Write A, B, C or D.', 'The mountain did not move during the break. Good. Let us start.'],
    fr: ['Nouvelle montée. Tout le monde repart d’ici. Même les légendes.', 'Les lacets sont faits ? Dix questions. Le sommet, c’est par là. En haut.', 'Cinquième station. Les dernières toilettes avant longtemps. On y va.', 'Nouvelle montée, nouvelles chances. Écris A, B, C ou D.', 'La montagne n’a pas bougé pendant la pause. Bien. On commence.'],
  },
  // ---- Devant une question (avant de la lire)
  triple: { en: ['Triple metres. Write the whole word.', 'This one counts three times. Write the word in the chat.'], fr: ['Mètres triplés. Écris le mot en entier.', 'Celle-ci compte trois fois. Écris le mot dans le chat.'] },
  finale: { en: ['Last question. It counts six times. Everything can change.', 'The last slope. Six times the metres.'], fr: ['Dernière question. Elle compte six fois. Tout peut changer.', 'La dernière pente. Six fois plus de mètres.'] },
  double: { en: ['The wind is behind us. Double metres.', 'Feel that wind? This one counts double.'], fr: ['Le vent est dans notre dos. Mètres doublés.', 'Tu sens ce vent ? Celle-ci compte double.'] },
  // ---- Après la réponse (avant le petit fait)
  personne: { en: ['Nobody. The mountain is laughing.', 'Nobody found it. I will not tell anyone.', 'Silence. Even the wind stopped.', 'Not one. Let us say it was a hard question.'], fr: ['Personne. La montagne rigole.', 'Personne n’a trouvé. Je ne dirai rien.', 'Silence. Même le vent s’est arrêté.', 'Pas une seule. Disons que c’était difficile.'] },
  tous: { en: ['Everybody. Suspicious.', 'All correct. Who is whispering?', 'Everybody climbs. My knees too.'], fr: ['Tout le monde. Louche.', 'Tous justes. Qui souffle ?', 'Tout le monde monte. Mes genoux aussi.'] },
  premier: { en: ['{nom} was faster than the wind.', '{nom} first. Do you sleep in a dictionary?', 'Well done, {nom}. Very fast.', '{nom} in front. Leave some for the others.', '{nom} answered before I finished reading.', '{nom}, you type fast. Is that a cat on the keyboard?'], fr: ['{nom} va plus vite que le vent.', '{nom} en premier. Tu dors dans un dictionnaire ?', 'Bien joué, {nom}. Très rapide.', '{nom} devant. Laisse-en un peu aux autres.', '{nom} a répondu avant la fin de ma phrase.', '{nom}, tu écris vite. C’est un chat sur le clavier ?'] },
  seul: { en: ['Only {nom} knew. Respect.', '{nom}, alone on the path. Enjoy the view.', 'One right answer, and it is {nom}. Ask for a raise.'], fr: ['Il n’y avait que {nom} pour le savoir. Respect.', '{nom} marche devant, sans personne. Profite de la vue.', 'Une seule bonne réponse, et c’est {nom}. Demande une augmentation.'] },
  serie: { en: ['{nom}: {n} in a row. Somebody check that stick.', '{n} in a row for {nom}. I am taking notes.', '{n} right answers without a break. {nom}, want my job?', '{nom} again. {n} in a row. Stop, I look bad.', '{n} in a row. {nom} lived here in another life.', '{nom}: {n} in a row. Even the monks are impressed.'], fr: ['{nom} : {n} de suite. Vérifiez ce bâton.', '{n} de suite pour {nom}. Je prends des notes.', '{n} bonnes réponses sans pause. {nom}, tu veux ma place ?', 'Encore {nom}. {n} de suite. Arrête, j’ai l’air de quoi.', '{n} de suite. {nom} a vécu ici dans une autre vie.', '{nom} : {n} de suite. Même les moines sont impressionnés.'] },
  // ---- Personne ne joue (la montée continue avec les compagnons de la balade)
  invite: {
    en: ['You, behind the screen. One letter: A, B, C or D. That is all I ask.', 'These are my neighbours climbing. They are bad at this. Come and beat them.', 'Nobody in the chat? I can hear you thinking. Write one letter.', 'It is free, and you do not even have to walk. A, B, C or D.'],
    fr: ['Toi, derrière l’écran. Une lettre : A, B, C ou D. C’est tout ce que je demande.', 'Ceux qui montent, ce sont mes voisins. Ils sont mauvais. Viens les battre.', 'Personne dans le chat ? Je t’entends réfléchir. Écris une lettre.', 'C’est gratuit, et tu n’as même pas à marcher. A, B, C ou D.'],
  },
  // ---- Les petits événements
  yahoo: { en: ['Hear that? The mountain answers politely.', 'Again, louder. My grandmother did not hear.'], fr: ['Tu entends ? La montagne répond, elle est polie.', 'Encore, plus fort. Ma grand-mère n’a pas entendu.'] },
  // ---- Le sommet
  pousse: { en: ['The sky is turning red. {equipe}, go. Plant the flag.', 'Dawn is coming. {equipe} goes first. Run.'], fr: ['Le ciel rougit. {equipe}, allez-y. Plantez le drapeau.', 'L’aube arrive. {equipe} passe devant. Courez.'] },
  sommet: { en: ['Three thousand seven hundred and seventy-six metres. Write banzai in the chat.', 'The sun is up. So are you. Write banzai in the chat.', 'This is goraiko, the sunrise from Mount Fuji. Everybody: banzai.'], fr: ['Trois mille sept cent soixante-seize mètres. Écrivez banzai dans le chat.', 'Le soleil est levé. Toi aussi. Écrivez banzai dans le chat.', 'Voilà le goraiko, le lever du soleil au mont Fuji. Tous ensemble : banzai.'] },
  redescend: { en: ['Now we go back down, and we start again. That is the mountain.', 'Beautiful. Now down, fast, before someone asks for the bill.', 'One more? My knees say no. My knees do not vote.'], fr: ['Maintenant on redescend, et on recommence. C’est ça, la montagne.', 'Magnifique. Allez, on redescend avant qu’on nous apporte l’addition.', 'Encore une ? Mes genoux disent non. Mes genoux ne votent pas.'] },
};

const tas = new Map();
function tirer(cle, liste) {
  let t = tas.get(cle);
  if (!t?.length) { t = [...liste].sort(() => Math.random() - 0.5); tas.set(cle, t); }
  return t.pop();
}
/** Une phrase de Bunbuku : ce qui s'affiche (le pseudo comme il s'écrit), et ce que la voix en dit (comme il se prononce). */
export function direGuide(quoi, L, { nom = '', ...o } = {}) {
  const s = tirer(`${quoi}-${L}`, G[quoi][L]), mettre = (n) => Object.entries({ nom: n, ...o }).reduce((a, [k, v]) => a.replaceAll(`{${k}}`, v), s);
  return { texte: mettre(nom), voix: mettre(nom && nomDit(nom, L)) };
}

const fr = (e, f) => (L) => (L === 'fr' ? f : e);
/** Les étapes du sentier Yoshida que le jeu annonce : l'altitude de leur panneau dans la montagne (montagne.js). */
export const STATIONS = [
  { alt: 2700, kanji: '七合目', nom: { en: '7th station', fr: '7e station' }, dit: { en: 'the seventh station', fr: 'la septième station' } },
  { alt: 3100, kanji: '八合目', nom: { en: '8th station', fr: '8e station' }, dit: { en: 'the eighth station', fr: 'la huitième station' } },
  { alt: 3370, kanji: '本八合目', nom: { en: 'Upper 8th station', fr: 'Vraie 8e station' }, dit: { en: 'the upper eighth station', fr: 'la vraie huitième station' } },
];
export const ANNONCES = {
  bienvenue: (noms, L) => (noms.length === 1 ? fr(`Welcome, ${noms[0]}.`, `Bienvenue, ${noms[0]}.`) : noms.length === 2 ? fr(`Welcome, ${noms[0]} and ${noms[1]}.`, `Bienvenue, ${noms[0]} et ${noms[1]}.`)
    : fr(`Welcome, ${noms[0]}, ${noms[1]}, and ${noms.length - 2} more.`, `Bienvenue, ${noms[0]}, ${noms[1]}, et ${noms.length - 2} autres.`))(L),
  rejoint: (nom, equipe, L) => fr(`${nom} joins the ${equipe} team.`, `${nom} rejoint l’équipe ${equipe}.`)(L),
  station: (nom, quoi, L) => fr(`${nom} reaches ${quoi}.`, `${nom} atteint ${quoi}.`)(L),
  abonne: (nom, m, L) => fr(`Thank you for the follow, ${nom}. ${m} metres up.`, `Merci pour l’abonnement, ${nom}. ${m} mètres de plus.`)(L),
  onigiri: (nom, n, L) => fr(`${nom} gets ${n > 1 ? `${n} rice balls` : 'a rice ball'}. Thank you.`, `${nom} reçoit ${n > 1 ? `${n} boules de riz` : 'une boule de riz'}. Merci.`)(L),
  ailes: (nom, L) => fr(`${nom} gets the wings of the tengu. Thank you.`, `${nom} reçoit les ailes du tengu. Merci.`)(L),
  fanion: (nom, L) => fr(`The flag of ${nom} will fly at the summit all day. Thank you.`, `Le fanion de ${nom} flottera au sommet toute la journée. Merci.`)(L),
  vent: (n, L) => fr(`${n} likes. The wind is rising. The next question counts double.`, `${n} j’aime. Le vent se lève. La prochaine question compte double.`)(L),
  victoire: (equipe, L) => fr(`The ${equipe} team wins the climb.`, `L’équipe ${equipe} gagne la montée.`)(L),
  egalite: (L) => fr('It is a draw. Two flags at the summit.', 'Égalité. Deux drapeaux au sommet.')(L),
  meilleur: (nom, m, L) => fr(`Best climber: ${nom}, ${m} metres.`, `Meilleur grimpeur : ${nom}, ${m} mètres.`)(L),
};
