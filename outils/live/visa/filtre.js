// ================================================================
//  Le live « Visa for Japan » : ce qui n'a pas le droit d'aller à l'écran (2026-12-12).
//  TikTok tient l'animateur pour responsable de ce que son écran affiche : un message ou un pseudo douteux n'y arrive pas.
//  verifier(texte) → null (rien à dire), 'sensible' (suicide, mort : l'animateur est prévenu, jamais une blague dessus)
//  ou 'bloque' (insultes, sexe, haine, drogue, politique, guerre, religion visée, liens, téléphones, adresses).
//  Trop bloquer ne coûte rien : la personne réécrit. Les racines sont comparées sans accents, sans répétitions
//  (« fuuuck »), avec les chiffres remis en lettres (« sh1t »).
// ================================================================
const SENSIBLE = /\b(suicid\w*|kill myself|end my life|want to die|wanna die|self ?harm|me tuer|me suicider|envie de mourir|veux mourir|en finir avec)\b/;
// (le début d'un mot)
const RACINES = ['fuck', 'fuk', 'fck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'penis', 'vagin', 'pussy', 'porn', 'hentai', 'rape', 'rapist', 'whore', 'slut', 'nigg', 'negr', 'fagg', 'faggot',
  'retard', 'tranny', 'nazi', 'hitler', 'holocaust', 'terroris', 'jihad', 'isis', 'kkk', 'pedo', 'masturb', 'orgasm', 'blowjob', 'boob', 'titties', 'nude', 'naked', 'onlyfans', 'stripclub', 'brothel',
  'cocaine', 'heroin', 'weed', 'meth', 'cannabis', 'drug', 'murder', 'bomb', 'gun', 'shoot', 'trump', 'putin', 'biden', 'macron', 'lepen', 'zemmour', 'melenchon', 'bardella', 'netanyahu', 'zelensk', 'palestin', 'israel', 'gaza', 'hamas',
  'ukrain', 'russia', 'hiroshima bomb', 'nagasaki bomb', 'putain', 'putes', 'pute', 'salope', 'encul', 'connard', 'connasse', 'batard', 'merde', 'nique', 'niker', 'ntm', 'fdp', 'bite', 'couille', 'chatte', 'sodom', 'baise', 'baiser',
  'bougnoul', 'bicot', 'youpin', 'negro', 'pede', 'tapette', 'gouine', 'travelo', 'mongol', 'triso', 'viol', 'violer', 'drogue', 'shit', 'puta', 'mierda', 'pendejo', 'maric', 'verga', 'caralho', 'porra'];
// (le mot entier seulement : « ass » n'est pas « assis », « con » n'est pas « content »)
const MOTS = new Set('sex sexy sexe seks ass asshole anal anus cum tits horny milf con cons conne bz tg pd nichon nichons cul culs sucer suce beurette love_hotel kill killing die dead jap japs chink gook islam muslim muslims christian christians jew jews juif juifs arabe arabes musulman musulmans hezbollah communist fascist feminist lgbt gay lesbian trans'.split(' '));
const PERMIS = /\b(gunma|gunkan\w*|gundam\w*|gunpla\w*|gunung|guns n roses|cockatoo\w*|pedestrian\w*|pedal\w*|rapeseed\w*|trumpet\w*|(?:en|de|du) retard|(?:a|one|big|first|quick) bites?|bites? (?:to eat|of)|hiroshima|nagasaki|violet\w*|violon\w*|retard du train|mongolia|mongolie|drugstore|bombini|shootingstar|shooting star\w*|weeding|methode\w*|method\w*|biter\w*|chattes? ?d|cockpit|cocktail\w*|dickens|shiitake\w*|shitake\w*|negrier)\b/g;

const CHIFFRES = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const plat = (s) => String(s || '').normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function verifier(texte) {
  const brut = plat(texte);
  if (SENSIBLE.test(brut)) return 'sensible';
  // (un ordre de se faire du mal, lancé à quelqu'un d'autre ; « kms » n'y est pas : ce sont aussi des kilomètres)
  if (/\b(k ?y ?s|go die|hang yourself|tue[ -]toi|va mourir|va crever|pends[ -]toi|stfu)\b/.test(brut)) return 'bloque';
  // un lien, une adresse, un numéro de téléphone, une mention
  if (/https?:|www\.|\b[\w-]+\.(com|fr|net|org|gg|io|me|tv|xyz|ru|shop|link)\b|\S@\S|(^|\s)@\w/.test(brut)) return 'bloque';
  if ((brut.match(/\d/g) || []).length >= 8) return 'bloque';
  for (const s of [brut, brut.replace(/[013457@$!]/g, (c) => CHIFFRES[c])]) {
    const propre = s.replace(PERMIS, ' ');
    const serre = propre.replace(/(.)\1{2,}/g, '$1$1'); // « fuuuuck » → « fuuck »
    const mots = serre.split(/[^a-z]+/).filter(Boolean);
    const simples = mots.flatMap((m) => [m, m.replace(/(.)\1+/g, '$1')]);
    if (simples.some((m) => MOTS.has(m) || RACINES.some((r) => m.startsWith(r)))) return 'bloque';
    // des lettres espacées (« f u c k », « s.h.i.t ») : seulement les suites de lettres seules
    const epele = (propre.match(/(?:\b[a-z]\b[^a-z]*){3,}/g) || []).map((x) => x.replace(/[^a-z]/g, ''));
    if (epele.some((m) => RACINES.some((r) => m.includes(r)))) return 'bloque';
  }
  return null;
}

/** Un pseudo montrable : ses lettres d'origine, sans signes bizarres ni décorations ; null s'il ne va pas à l'écran. */
export function pseudoPropre(nom) {
  const s = String(nom || '').normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFE00-\uFE0F]/g, '').replace(/\s+/g, ' ').trim();
  if (!s || verifier(s.replace(/[_.]/g, ' ')) || verifier(s)) return null;
  return s;
}

/** Un message montrable : sur une ligne, 90 signes au plus. */
export function messagePropre(texte) {
  const s = String(texte || '').normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069]/g, '').replace(/(.)\1{4,}/gu, '$1$1$1').replace(/\s+/g, ' ').trim();
  return s.length > 90 ? `${s.slice(0, 88).replace(/\s+\S*$/, '')}…` : s;
}
