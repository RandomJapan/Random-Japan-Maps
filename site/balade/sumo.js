// ================================================================
//  Le sumo des compagnons (2026-12-13, le rôle du compagnon : role.js). Un autre voyageur attend près d'un cercle de corde de paille,
//  son compagnon à côté de lui ; on lui parle, il propose un duel. Au tour par tour : chacun choisit une technique, le gagnant du tour
//  repousse l'autre d'un, deux ou trois pas ; le premier qui sort du cercle a perdu (personne n'est blessé).
//    - Trois sortes de techniques, en triangle : la Charge bat la Ruse, la Ruse bat la Garde, la Garde bat la Charge. Même sorte : la
//      plus forte gagne la différence.
//    - Chaque compagnon a ses quatre techniques (une par sorte, plus forte dans la sienne, et sa botte secrète, force 3, qui demande
//      l'élan plein : un rond d'élan par tour, trois ronds) et un don (LUTTEURS) : c'est là que les compagnons diffèrent.
//    - Avant de choisir, on lit sur le compagnon d'en face ce qu'il prépare, dit en toutes lettres (« une Ruse arrive ») : au premier
//      duel toujours ; à la revanche il cache mieux son jeu et hésite souvent entre deux sortes, la vraie et une autre (jamais « rien » :
//      on choisit toujours en sachant quelque chose). Sa botte secrète s'annonce toujours. Dans le menu, chaque technique dit ce qu'elle
//      bat. (Retour du propriétaire, 2026-12-13 : « c'est vraiment au hasard en fonction de quel coup tu envoies » — le signe venait 7 fois
//      sur 10, sans nommer la sorte : il ne l'avait pas vu comme un indice.)
//    - Le panneau du haut est du même côté que la scène : selon cote, le compagnon du joueur est à gauche ou à droite de l'image, et
//      son nom, son élan et son pion aussi (même retour : au cercle d'Udo, « Fuwa » était écrit à gauche, et Fuwa luttait à droite).
//  Le lieu déclare : sumo: { x, z, cap (du côté du joueur vers celui du rival), cote (1 ou −1 : de quel côté la caméra regarde),
//  rayon, banniere: [x, z], rival: { id, nom: { fr, en, ja }, especes: ['pon', 'kon'] (son compagnon : le premier qui n'est pas celui
//  du joueur), tenue } }. Le compagnon du rival est un des compagnons du jeu que le joueur n'a pas pris (ils sont tous dans la scène).
//  Premier duel gagné : un koban (« sumo:lieu ») ; la revanche (niveau 2) : champion du lieu. Le rang (番付) monte avec les victoires.
// ================================================================
import { lireRole, noterRole } from './role.js';

const PI = Math.PI;
const lisse = (t) => t * t * (3 - 2 * t), sortie = (t) => 1 - (1 - t) ** 3, entree = (t) => t * t;

export const GENRES = ['charge', 'ruse', 'garde'];
/** Ce que bat chaque sorte de technique. */
const BAT = { charge: 'ruse', ruse: 'garde', garde: 'charge' };
/** Chaque lutteur : la sorte où il est fort (sa technique y vaut 2, les autres 1 ; sa botte secrète est de cette sorte, force 3), son don. */
export const LUTTEURS = {
  kon: { fort: 'ruse', don: 'flair' },      // il devine plus souvent ce que l'autre prépare
  pon: { fort: 'charge', don: 'lourd' },    // il recule d'un pas de moins
  chapu: { fort: 'charge', don: 'vive' },   // à égalité, c'est elle qui gagne
  gao: { fort: 'garde', don: 'gardien' },   // sa Garde réussie repousse d'un pas de plus
  fuwa: { fort: 'ruse', don: 'flotte' },    // poussé dehors une première fois, il revient en flottant
  saya: { fort: 'garde', don: 'seve' },     // il commence avec deux ronds d'élan
};
const LIMITE = 6, ELAN_PLEIN = 3, ECART = 0.5, FATIGUE = 10;
/** Les techniques d'un lutteur : [charge, ruse, garde, botte]. */
const techniques = (e) => [...GENRES.map((g) => ({ genre: g, force: g === LUTTEURS[e].fort ? 2 : 1, cout: 0 })), { genre: LUTTEURS[e].fort, force: 3, cout: ELAN_PLEIN, botte: true }];

const RANGS = [['序ノ口', 'Jonokuchi', 1], ['序二段', 'Jonidan', 2], ['三段目', 'Sandanme', 3], ['幕下', 'Makushita', 4], ['十両', 'Jūryō', 6], ['前頭', 'Maegashira', 8], ['小結', 'Komusubi', 10], ['関脇', 'Sekiwake', 12], ['大関', 'Ōzeki', 14], ['横綱', 'Yokozuna', 16]];

const TX = {
  fr: {
    genres: { charge: 'Charge', ruse: 'Ruse', garde: 'Garde' },
    tech: {
      kon: ['Coup de museau', 'Feinte du renard', 'Queue en bouclier', 'Feu de renard'], pon: ['Coup de ventre', 'Feuille magique', 'Statue de pierre', 'Grand tambour'],
      chapu: ['Glissade', 'Pirouette', 'Boule de poils', 'Grande vague'], gao: ['Coup de tête', 'Grimace', 'Gardien du toit', 'Grand rugissement'],
      fuwa: ['Coup de queue', 'Tourbillon', 'Petit nuage', 'Bourrasque de mer'], saya: ['Tête de bois', 'Yeux qui brillent', 'Racines', 'Vieux cèdre'],
    },
    dons: { flair: 'Flair : lit mieux le jeu de l’autre', lourd: 'Lourd : recule d’un pas de moins', vive: 'Vive : gagne les égalités', gardien: 'Gardien : sa Garde repousse plus loin', flotte: 'Flotte : revient une fois dans le cercle', seve: 'Sève : part avec deux ronds d’élan' },
    rivaux: { kon: 'Yuki', pon: 'Donta', chapu: 'Sui', gao: 'Maru', fuwa: 'Kumo', saya: 'Mori' },
    botte: 'botte', aime: (g) => `aime la ${g}`,
    defi: (n, r) => [`Tu voyages avec ${n} ? Voici ${r}, mon compagnon.`, 'Ça te dit, un sumo des compagnons ? Le premier qui sort du cercle a perdu.'],
    revanche: (r) => [`Te revoilà ! ${r} veut sa revanche.`, 'Cette fois, il cache mieux son jeu : souvent, tu le verras hésiter entre deux sortes.'], plaisir: ['Vous êtes les champions d’ici ! Un duel pour le plaisir ?'],
    oui: 'Oui', non: 'Non', refus: ['Une autre fois, alors !'],
    regles: ['Chaque tour, tu choisis une technique. Il y en a trois sortes.', 'La Charge bat la Ruse. La Ruse bat la Garde. La Garde bat la Charge.', 'Avant chaque tour, mon compagnon montre ce qu’il prépare : choisis la technique qui le bat. Le gagnant du tour repousse l’autre.', 'Et quand l’élan est plein, trois ronds jaunes, ta botte secrète est prête !'],
    debut: 'Hakkeyoi… nokotta !',
    signes: { charge: (n, g) => `${n} gratte le sol : une ${g} arrive !`, ruse: (n, g) => `${n} a l’œil qui pétille : une ${g} arrive !`, garde: (n, g) => `${n} plante ses pattes : une ${g} arrive !`, hesite: (n, g1, g2) => `${n} hésite… une ${g1} ou une ${g2} ?`, botte: (n, g) => `${n} rassemble tout son élan : une grande ${g} arrive !` },
    question: (n) => `Que fait ${n} ?`, pasElan: 'Pas encore assez d’élan pour la botte secrète !',
    annonce: (n, g) => `${n} prépare une ${g}`, grande: (n, g) => `${n} prépare sa botte : une grande ${g}`, doute: (n, g1, g2) => `${n} hésite : ${g1} ou ${g2} ?`, batCourt: (g) => `bat la ${g}`,
    bat: (g1, g2, n, pas) => `La ${g1} bat la ${g2} : ${n} recule de ${pas} pas.`, plusFort: (g, n, pas) => `${g} contre ${g} : ${n} recule de ${pas} pas.`, nul: (g) => `${g} contre ${g} : personne ne bouge !`,
    fatigue: 'Ils fatiguent : chaque pas compte double !', flotte: (n) => `${n} flotte au-dessus de la corde et revient dans le cercle !`,
    gagne: (n, r) => [`${r} sort du cercle… ${n} a gagné !`], perdu: (n, r) => [`${n} sort du cercle… ${r} a gagné.`],
    apres1: ['Bien joué ! Ton compagnon est costaud.', 'Tiens, c’est pour toi. Reviens me voir : à la revanche, il cachera mieux son jeu.'], apres2: ['Encore gagné ! Je m’incline : vous êtes les champions d’ici.'], apres: ['Beau duel ! Quand tu veux pour le prochain.'],
    apresPerdu: ['Ne lâche rien ! Regarde bien ce que prépare mon compagnon, et reviens quand tu veux.'],
    ruban: 'Sumo des compagnons', koban: ['Tu as gagné un koban !'],
    fier: { kon: '« Kon ! Tu as vu ma feinte ? »', pon: '« Pon pon ! Mon ventre est le plus fort ! »', chapu: '« Chapu ! J’ai glissé plus vite que lui ! »', gao: '« Gao ! Personne ne passe quand je garde. »', fuwa: '« Fuwaaa… J’ai tourné, tourné, et hop ! »', saya: '« Mes racines ont tenu bon… »' },
    carnet: (n, rang) => (n === 0 ? 'Sumo des compagnons : le champion du lieu t’attend.' : n === 1 ? 'Sumo des compagnons : champion battu. Il veut sa revanche !' : 'Sumo des compagnons : vous êtes les champions du lieu !') + (rang ? ` Rang : ${rang}.` : ''),
  },
  en: {
    genres: { charge: 'Charge', ruse: 'Trick', garde: 'Guard' },
    tech: {
      kon: ['Snout bump', 'Fox feint', 'Tail shield', 'Fox fire'], pon: ['Belly bump', 'Magic leaf', 'Stone statue', 'Great drum'],
      chapu: ['Belly slide', 'Pirouette', 'Fur ball', 'Big wave'], gao: ['Headbutt', 'Scary face', 'Roof guardian', 'Great roar'],
      fuwa: ['Tail whip', 'Whirl', 'Little cloud', 'Sea gust'], saya: ['Wooden head', 'Glowing eyes', 'Roots', 'Old cedar'],
    },
    dons: { flair: 'Flair: reads the other’s game better', lourd: 'Heavy: pushed back one step less', vive: 'Quick: wins the ties', gardien: 'Guardian: his Guard pushes further', flotte: 'Floats: comes back into the ring once', seve: 'Sap: starts with two drive dots' },
    rivaux: { kon: 'Yuki', pon: 'Donta', chapu: 'Sui', gao: 'Maru', fuwa: 'Kumo', saya: 'Mori' },
    botte: 'secret move', aime: (g) => `likes ${g}`,
    defi: (n, r) => [`You travel with ${n}? This is ${r}, my companion.`, 'How about a companion sumo? The first one out of the ring loses.'],
    revanche: (r) => [`You’re back! ${r} wants a rematch.`, 'This time, he hides his game better: you will often see him torn between two kinds.'], plaisir: ['You two are the champions here! A match just for fun?'],
    oui: 'Yes', non: 'No', refus: ['Another time, then!'],
    regles: ['Each turn, you pick a move. There are three kinds.', 'Charge beats Trick. Trick beats Guard. Guard beats Charge.', 'Before each turn, my companion shows what he is up to: pick the move that beats it. The winner of the turn pushes the other back.', 'And when the drive is full, three yellow dots, your secret move is ready!'],
    debut: 'Hakkeyoi… nokotta!',
    signes: { charge: (n, g) => `${n} paws the ground: a ${g} is coming!`, ruse: (n, g) => `${n} has a twinkle in the eye: a ${g} is coming!`, garde: (n, g) => `${n} digs his paws in: a ${g} is coming!`, hesite: (n, g1, g2) => `${n} is torn… ${g1} or ${g2}?`, botte: (n, g) => `${n} gathers all his drive: a great ${g} is coming!` },
    question: (n) => `What does ${n} do?`, pasElan: 'Not enough drive yet for the secret move!',
    annonce: (n, g) => `${n} is preparing a ${g}`, grande: (n, g) => `${n} readies his secret move: a great ${g}`, doute: (n, g1, g2) => `${n} is torn: ${g1} or ${g2}?`, batCourt: (g) => `beats ${g}`,
    bat: (g1, g2, n, pas) => `${g1} beats ${g2}: ${n} goes back ${pas} ${pas > 1 ? 'steps' : 'step'}.`, plusFort: (g, n, pas) => `${g} against ${g}: ${n} goes back ${pas} ${pas > 1 ? 'steps' : 'step'}.`, nul: (g) => `${g} against ${g}: nobody moves!`,
    fatigue: 'They’re getting tired: every step counts double!', flotte: (n) => `${n} floats over the rope and comes back into the ring!`,
    gagne: (n, r) => [`${r} is out of the ring… ${n} wins!`], perdu: (n, r) => [`${n} is out of the ring… ${r} wins.`],
    apres1: ['Well played! Your companion is a tough one.', 'Here, this is for you. Come back: in the rematch, he will hide his game better.'], apres2: ['You won again! I bow to you: you two are the champions here.'], apres: ['Good match! Any time for the next one.'],
    apresPerdu: ['Don’t give up! Watch what my companion is up to, and come back whenever you like.'],
    ruban: 'Companion sumo', koban: ['You won a koban!'],
    fier: { kon: '“Kon! Did you see my feint?”', pon: '“Pon pon! My belly is the strongest!”', chapu: '“Chapu! I slid faster than him!”', gao: '“Gao! Nobody gets past when I guard.”', fuwa: '“Fuwaaa… I spun and spun, and hop!”', saya: '“My roots held on…”' },
    carnet: (n, rang) => (n === 0 ? 'Companion sumo: the local champion is waiting for you.' : n === 1 ? 'Companion sumo: champion beaten. He wants a rematch!' : 'Companion sumo: you two are the champions here!') + (rang ? ` Rank: ${rang}.` : ''),
  },
  ja: {
    genres: { charge: 'つっこみ', ruse: 'わざ', garde: 'まもり' },
    tech: {
      kon: ['はなづき', 'きつねの　フェイント', 'しっぽの　たて', 'きつねび'], pon: ['おなか　どーん', 'まほうの　はっぱ', 'いしの　ぞう', 'おおだいこ'],
      chapu: ['すべりこみ', 'くるりん', 'まんまる', 'おおなみ'], gao: ['ずつき', 'こわい　かお', 'やねの　まもり', 'おおごえ　ガオー'],
      fuwa: ['しっぽ　ぺちん', 'うずまき', 'ちいさな　くも', 'うみの　とっぷう'], saya: ['きの　あたま', 'ひかる　め', 'ねっこ', 'おおすぎ'],
    },
    dons: { flair: 'はな：あいての　うごきを　よく　よむ', lourd: 'おもい：さがるのが　１ぽ　すくない', vive: 'すばやい：あいこに　かつ', gardien: 'まもりがみ：まもりで　もっと　おしかえす', flotte: 'ふわふわ：１ど　だけ　どひょうに　もどる', seve: 'じゅえき：いきおい　２つで　はじまる' },
    rivaux: { kon: 'ユキ', pon: 'ドンタ', chapu: 'スイ', gao: 'マル', fuwa: 'クモ', saya: 'モリ' },
    botte: 'ひっさつわざ', aime: (g) => `${g}が　すき`,
    defi: (n, r) => [`${n}と　たびを　してるの？　こっちは　あいぼうの　${r}。`, 'なかまずもう、やってみない？　さきに　どひょうを　でたら　まけだよ。'],
    revanche: (r) => [`また　きたね！　${r}が　もういちど　やりたいって。`, 'こんどは　かんたんに　よませないよ。ふたつの　しゅるいで　まよう　ことが　おおいんだ。'], plaisir: ['きみたちが　ここの　チャンピオン！　たのしみで　もう　いっかい？'],
    oui: 'はい', non: 'いいえ', refus: ['じゃあ、また　こんど！'],
    regles: ['まいかい、わざを　ひとつ　えらぶ。３しゅるい　あるよ。', 'つっこみは　わざに　かつ。わざは　まもりに　かつ。まもりは　つっこみに　かつ。', 'まいかい、ぼくの　あいぼうは　つぎに　する　ことを　みせる。それに　かつ　わざを　えらぼう。かった　ほうが　あいてを　おしだす。', 'いきおいが　いっぱい（きいろい　まる　３つ）に　なったら、ひっさつわざが　つかえる！'],
    debut: 'はっけよい… のこった！',
    signes: { charge: (n, g) => `${n}は　じめんを　かいている… ${g}が　くる！`, ruse: (n, g) => `${n}の　めが　きらりと　ひかった… ${g}が　くる！`, garde: (n, g) => `${n}は　あしを　ふんばっている… ${g}が　くる！`, hesite: (n, g1, g2) => `${n}は　まよっている… ${g1}か　${g2}か？`, botte: (n, g) => `${n}が　いきおいを　ためている！　おおきな　${g}が　くる！` },
    question: (n) => `${n}は　どうする？`, pasElan: 'ひっさつわざには　まだ　いきおいが　たりない！',
    annonce: (n, g) => `${n}：つぎは　${g}`, grande: (n, g) => `${n}：ひっさつわざ！　おおきな　${g}`, doute: (n, g1, g2) => `${n}：${g1}か　${g2}か？`, batCourt: (g) => `${g}に　かつ`,
    bat: (g1, g2, n, pas) => `${g1}が　${g2}に　かった！　${n}は　${pas}ぽ　さがる。`, plusFort: (g, n, pas) => `${g}と　${g}！　${n}は　${pas}ぽ　さがる。`, nul: (g) => `${g}と　${g}！　どちらも　うごかない！`,
    fatigue: 'ふたりとも　つかれてきた。１ぽが　２ばいに　なる！', flotte: (n) => `${n}は　なわの　うえを　ふわりと　とんで、どひょうに　もどった！`,
    gagne: (n, r) => [`${r}が　どひょうを　でた… ${n}の　かち！`], perdu: (n, r) => [`${n}が　どひょうを　でた… ${r}の　かち。`],
    apres1: ['やるね！　きみの　なかまは　つよいな。', 'はい、これ　あげる。また　おいで。つぎは　かんたんに　よませないよ。'], apres2: ['また　まけた！　まいりました。きみたちが　ここの　チャンピオンだ。'], apres: ['いい　しょうぶだった！　いつでも　また　やろう。'],
    apresPerdu: ['あきらめないで！　ぼくの　あいぼうを　よく　みて、また　おいで。'],
    ruban: 'なかまずもう', koban: ['こばんを　１まい　もらった！'],
    fier: { kon: '「コン！　フェイント、みた？」', pon: '「ポンポン！　おなかが　いちばん　つよい！」', chapu: '「チャプ！　あのこより　はやく　すべったよ！」', gao: '「ガオ！　ぼくが　まもれば　だれも　とおれない。」', fuwa: '「フワァ… くるくる　まわって、えいっ！」', saya: '「ねっこが　ふんばって　くれた…」' },
    carnet: (n, rang) => (n === 0 ? 'なかまずもう：ここの　チャンピオンが　まっている。' : n === 1 ? 'なかまずもう：チャンピオンに　かった。もういちど　やりたいそうだ！' : 'なかまずもう：きみたちが　ここの　チャンピオン！') + (rang ? `　ばんづけ：${rang}。` : ''),
  },
};
const textes = (langue) => TX[langue] || TX.en;

/** Le rang (番付) pour ce nombre de victoires, et la ligne du carnet : { nom, ligne(n) } (n : le niveau battu dans le lieu, 0 à 2). */
export function rangSumo(victoires, langue) {
  const r = [...RANGS].reverse().find((q) => victoires >= q[2]), nom = r ? `${r[0]} ${r[1]}` : '';
  return { nom, ligne: (n) => textes(langue).carnet(n, nom) };
}
/** La ligne du carnet pour le lieu d'identifiant id (il a un sumo) : où l'on en est, le rang. */
export function carnetSumo(id, langue) {
  const r = lireRole().sumo || {}, n = r[id] || 0, total = Object.values(r).reduce((s, v) => s + v, 0);
  return `<p class="carnet-role${n ? ' gagne' : ''}"><span class="point">相</span><span>${rangSumo(total, langue).ligne(n)}</span></p>`;
}

/** Le tour : qui recule, de combien. a, b : les techniques ; A, B : les lutteurs { e, … } ; tour : son numéro. Rend { perdant: 'A' | 'B' | null, pas, meme }. */
export function resoudre(a, b, A, B, tour = 1) {
  let perdant = null, pas = 0;
  const meme = a.genre === b.genre;
  if (BAT[a.genre] === b.genre) { perdant = 'B'; pas = a.force; } else if (BAT[b.genre] === a.genre) { perdant = 'A'; pas = b.force; } else if (a.force !== b.force) { perdant = a.force > b.force ? 'B' : 'A'; pas = Math.abs(a.force - b.force); } else if ((LUTTEURS[A.e].don === 'vive') !== (LUTTEURS[B.e].don === 'vive')) { perdant = LUTTEURS[A.e].don === 'vive' ? 'B' : 'A'; pas = 1; }
  if (perdant) {
    const P = perdant === 'A' ? A : B, G = perdant === 'A' ? B : A, tg = perdant === 'A' ? b : a;
    if (LUTTEURS[G.e].don === 'gardien' && tg.genre === 'garde' && !meme) pas += 1;
    if (LUTTEURS[P.e].don === 'lourd') pas = Math.max(1, pas - 1);
    if (tour > FATIGUE) pas *= 2;
  }
  return { perdant, pas, meme };
}

/** Ce que choisit le rival : l'indice de sa technique (0 à 3). histo : les sortes jouées par le joueur jusqu'ici. */
export function choixRival(B, niveau, histo, hasard = Math.random) {
  if (B.elan >= ELAN_PLEIN && hasard() < 0.75) return 3;
  // (à la revanche : contre la sorte que le joueur joue le plus. Un rival qui a du flair — un renard — le fait dès le premier duel, et plus
  // souvent à la revanche : son don, écrit sous son nom, « lit mieux le jeu de l'autre », vaut pour lui aussi)
  const flair = LUTTEURS[B.e].don === 'flair';
  if ((niveau >= 2 || flair) && histo.length >= 2 && hasard() < (flair && niveau >= 2 ? 0.7 : 0.5)) {
    const compte = GENRES.map((g) => histo.filter((h) => h === g).length), plus = GENRES[compte.indexOf(Math.max(...compte))];
    return GENRES.findIndex((g) => BAT[g] === plus);
  }
  const poids = GENRES.map((g) => (g === LUTTEURS[B.e].fort ? 1.5 : 1));
  let r = hasard() * poids.reduce((s, v) => s + v, 0);
  for (let i = 0; i < 3; i++) { r -= poids[i]; if (r <= 0) return i; }
  return 2;
}

/**
 * Les rivaux, un par lieu (inventés : des enfants du coin, et leur compagnon). especes : son compagnon, le premier que le voyageur n'a pas.
 * Un lieu peut donner le sien (sumo.rival) ; un lieu sans rival ici ni chez lui reçoit le premier.
 */
const TENUE = { taille: 0.8, peau: '#ecc4a0', cheveux: '#2a2226', coiffure: 'court', chaussures: '#c8a868', semelle: '#8a6a3a' };
const RIVAUX = {
  defaut: { nom: { fr: 'Le jeune lutteur', en: 'The young wrestler', ja: 'ちびっこ　りきし' }, especes: ['pon', 'kon'],
    tenue: { ...TENUE, chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#2f4a7a', manches: 'courtes', col: '#f4f0e6', bas: { sorte: 'short', c: '#f4f0e6' } } },
  aogashima: { nom: { fr: 'La fille de l’île', en: 'The island girl', ja: 'しまの　むすめ' }, especes: ['chapu', 'gao'],
    tenue: { ...TENUE, peau: '#d9a878', coiffure: 'queue', chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#3a7a8a', manches: 'courtes', bas: { sorte: 'short', c: '#f4f0e6' } } },
  himeji: { nom: { fr: 'L’apprenti samouraï', en: 'The samurai apprentice', ja: 'みならい　ざむらい' }, especes: ['gao', 'saya'],
    tenue: { ...TENUE, taille: 0.84, coiffure: 'queue', chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#2f3a5a', manches: 'kimono', col: '#f4f0e6', bas: { sorte: 'hakama', c: '#55525c' }, ceinture: '#2a2226' } },
  kinkakuji: { nom: { fr: 'L’écolière en voyage scolaire', en: 'The schoolgirl on a trip', ja: 'しゅうがくりょこうの　こ' }, especes: ['kon', 'pon'],
    tenue: { ...TENUE, coiffure: 'nattes', chapeau: { sorte: 'ecolier', c: '#f2d24a' }, haut: '#f4f0e6', manches: 'courtes', bas: { sorte: 'jupe', c: '#2a3550' }, sac: { sorte: 'randoseru', c: '#c8402c' }, chaussures: '#f4f0e6', semelle: '#c8c4bc' } },
  motonosumi: { nom: { fr: 'Le fils du pêcheur', en: 'The fisherman’s son', ja: 'りょうしの　むすこ' }, especes: ['fuwa', 'kon'],
    tenue: { ...TENUE, peau: '#d9a878', chapeau: { sorte: 'paille', c: '#e8d08a', c2: '#c8402c' }, haut: '#4a6a8a', manches: 'courtes', bas: { sorte: 'short', c: '#3a4a5a' } } },
  udo: { nom: { fr: 'La ramasseuse de coquillages', en: 'The seashell collector', ja: 'かいがら　ひろいの　こ' }, especes: ['chapu', 'fuwa'],
    tenue: { ...TENUE, peau: '#e0b48c', coiffure: 'nattes', chapeau: { sorte: 'soleil', c: '#f4f0e6', c2: '#e8a04a' }, haut: '#e8a04a', manches: 'courtes', bas: { sorte: 'short', c: '#f4f0e6' } } },
  iiyama: { nom: { fr: 'Le roi des boules de neige', en: 'The snowball king', ja: 'ゆきがっせんの　おうさま' }, especes: ['pon', 'saya'],
    tenue: { ...TENUE, chapeau: { sorte: 'bonnet', c: '#2f4a7a', c2: '#f4f0e6' }, doudoune: '#c8402c', doudoune2: '#f4f0e6', echarpe: '#e8c76a', echarpe2: '#f4f0e6', haut: '#c8402c', manches: 'longues', bas: { sorte: 'pantalon', c: '#3a4a5a' }, chaussures: '#5a4030', semelle: '#2f2c30' } },
  tottori: { nom: { fr: 'La coureuse des dunes', en: 'The dune runner', ja: 'さきゅうの　ランナー' }, especes: ['saya', 'gao'],
    tenue: { ...TENUE, coiffure: 'queue', chapeau: { sorte: 'casquette', c: '#f4f0e6', c2: '#c8402c' }, haut: '#e8c76a', manches: 'courtes', bas: { sorte: 'short', c: '#2a3550' }, chaussures: '#f4f0e6', semelle: '#c8402c' } },
};

/**
 * Le lieu déclare sumo: { x, z, cap (l'axe du cercle : du voyageur vers le rival), cote (1 ou -1 : de quel côté se met la caméra),
 * rayon, banniere ([x, z] ; null : pas de bannière ; rien : derrière le cercle, du côté du rival), rival (sinon celui de RIVAUX),
 * gens ({ rival: [x, z], joueur: [x, z] } : là où l'on ne marche pas jusqu'au cercle — une pelouse derrière une clôture —, le rival et le
 * voyageur restent au bord du chemin, tournés vers lui ; les compagnons, eux, y vont) }.
 * Installe le sumo du lieu (lieu.sumo), s'il en a un : le cercle, la bannière, le rival, ce qu'on y fait. env : ce que le moteur prête
 * (balade.js). Rend { actif, dessiner(dt, temps, { trio }) } : dessiner place le compagnon du rival, et, pendant un duel, les deux
 * lutteurs (il rend alors vrai : le moteur ne place pas le compagnon du joueur).
 */
export function installerSumo(lieu, ctx, env) {
  const S = lieu.sumo;
  if (!S) return null;
  const { THREE } = ctx, { monde } = lieu, RIVAL = { id: 'lutteur', ...(S.rival || RIVAUX[lieu.id] || RIVAUX.defaut) };
  // (le dohyō : une plateforme d'argile carrée, plus large en bas, le cercle de paille dessus ; on n'y monte pas, on en fait le tour)
  const R = S.rayon ?? 1.6, y0 = S.y ?? monde.hauteur(S.x, S.z), HAUT = 0.34, DEMI = R + 0.4, DEMI_BAS = DEMI + 0.2, PAS = (R - 0.25) / LIMITE;
  const ux = Math.sin(S.cap), uz = Math.cos(S.cap), cote = S.cote ?? 1, nx = Math.cos(S.cap) * cote, nz = -Math.sin(S.cap) * cote;
  /** Du cercle (s : le long de l'axe, vers le rival ; l : de côté, vers la caméra) au lieu. */
  const ou = (s, l = 0) => [S.x + ux * s + nx * l, S.z + uz * s + nz * l];

  // ---- le décor : la plateforme, la corde de paille, les deux lignes de départ, les ballots du bord ; la bannière
  {
    const a = ctx.atelier(), paille = (x, y, z) => (Math.floor(((Math.atan2(z, x) + PI) / (2 * PI)) * 28) % 2 ? '#d6bf84' : '#c2a765');
    a.cylindre(DEMI * Math.SQRT2, DEMI_BAS * Math.SQRT2, HAUT, 4, '#dcc898', { y: HAUT / 2, ry: PI / 4, nuance: 0.02 });
    // (son pied s'enfonce de 50 cm : sur un sol qui penche un peu — une plage, un pré —, rien ne reste en l'air du côté qui descend)
    a.boite(2 * DEMI_BAS - 0.02, 0.52, 2 * DEMI_BAS - 0.02, '#cfbb8c', { y: -0.24, trait: false });
    a.piece(new THREE.TorusGeometry(R, 0.06, 6, 56), '#d6bf84', { rx: PI / 2, y: HAUT + 0.03, teinte: paille });
    for (const sg of [-1, 1]) a.boite(0.6, 0.02, 0.07, '#f8f4ea', { z: sg * 0.36, y: HAUT + 0.01, trait: false });
    for (const sg of [-1, 1]) {
      a.cylindre(0.05, 0.05, 2 * DEMI - 0.5, 6, '#c8b070', { x: sg * (DEMI - 0.12), y: HAUT + 0.025, rx: PI / 2, trait: false });
      a.cylindre(0.05, 0.05, 2 * DEMI - 0.5, 6, '#c8b070', { z: sg * (DEMI - 0.12), y: HAUT + 0.025, rz: PI / 2, trait: false });
    }
    lieu.objets.push({ fin: a.fin(0, ctx.peinture), x: S.x, y: y0, z: S.z, ry: S.cap, ombre: true, trait: true });
    // (ses quatre côtés : on ne passe pas à travers)
    const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a1, b1]) => ou(a1 * (DEMI_BAS - 0.1), b1 * (DEMI_BAS - 0.1)));
    coins.forEach((c, k) => { const d = coins[(k + 1) % 4]; monde.mur(c[0], c[1], d[0], d[1], 0.1); });
  }
  // (la bannière : là où le lieu le dit ; sinon derrière le cercle, du côté du rival ; banniere: null = pas de bannière)
  const BAN = S.banniere === undefined ? ou(DEMI_BAS + 1.0, -(DEMI_BAS + 0.65)) : S.banniere;
  if (BAN) {
    const [bx, bz] = BAN, yb = monde.hauteur(bx, bz), ry = Math.atan2(nx, nz), a = ctx.atelier(), H = 3.3;
    a.cylindre(0.028, 0.034, H, 7, '#5a4a32', { y: H / 2 })
      .cylindre(0.016, 0.016, 0.62, 6, '#5a4a32', { x: 0.27, y: H - 0.12, rz: PI / 2 })
      .boite(0.5, 2.3, 0.014, '#f6f1e4', { x: 0.3, y: H - 0.14 - 1.15, trait: false })
      .boite(0.506, 0.26, 0.018, '#c8402c', { x: 0.3, y: H - 0.14 - 0.13, trait: false })
      .boite(0.506, 0.16, 0.018, '#2f4a7a', { x: 0.3, y: H - 0.14 - 2.22, trait: false });
    lieu.objets.push({ fin: a.fin(0, ctx.peinture), x: bx, y: yb, z: bz, ry, ombre: true, trait: true });
    // (le mât et sa toile, qui descend plus bas que la tête : on ne passe pas à travers)
    const c = Math.cos(ry), s = Math.sin(ry);
    monde.mur(bx, bz, bx + 0.55 * c, bz - 0.55 * s, 0.14);
    lieu.etiquettes ||= [];
    // (le texte, des deux côtés de la toile : « le sumo des compagnons »)
    for (const sg of [1, -1]) lieu.etiquettes.push({ texte: 'なかま相撲', vertical: true, fond: null, encre: '#2f2c30', x: bx + 0.3 * c + sg * 0.011 * s, y: yb + H - 0.14 - 1.2, z: bz - 0.3 * s + sg * 0.011 * c, ry: ry + (sg < 0 ? PI : 0), l: 0.4, h: 1.6 });
  }

  // ---- le rival, debout au bord du cercle, face à lui ; son compagnon assis à côté
  // (gens : les deux voyageurs au bord du chemin, les compagnons attendent du côté du chemin — à l'opposé de la caméra)
  const GENS = S.gens || null, versCercle = ([x, z]) => Math.atan2(S.x - x, S.z - z);
  const LOIN = DEMI_BAS + 0.75, [rx, rz] = GENS ? GENS.rival : ou(LOIN), COIN = [DEMI_BAS + 0.4, GENS ? -0.9 : 0.9], [kx, kz] = ou(...COIN);
  lieu.passants.push({ id: RIVAL.id, x: rx, z: rz, cap: GENS ? versCercle(GENS.rival) : S.cap + PI, tenue: RIVAL.tenue });
  lieu.interactions.push({ id: 'sumo', passant: RIVAL.id, verbe: 'parler', action: (jeu) => defier(jeu) });
  const especeRival = () => RIVAL.especes.find((e) => e !== env.espece) || 'pon';

  // ---- l'affichage : le cercle vu de côté, l'élan, ce qui se passe
  // (du même côté que la scène : la caméra regarde depuis n, sa droite est −cote·u ; avec cote > 0, le compagnon du joueur — du côté −u —
  // est donc à droite de l'image, et son nom, son élan et son pion passent à droite du panneau. Les couleurs suivent : bleu = le joueur.)
  const MIROIR = cote > 0, COTES = MIROIR ? ['lui', 'moi'] : ['moi', 'lui'];
  let hud = null;
  const affichage = () => {
    if (hud) return hud;
    hud = document.createElement('div');
    hud.className = 'arene cadre';
    hud.hidden = true;
    const elan = '<span class="arene-elan"><i></i><i></i><i></i></span>', bas = '<small></small><small class="don"></small>';
    hud.innerHTML = `<div class="arene-noms"><span class="${COTES[0]} a-gauche"><b></b>${elan}${bas}</span><span class="${COTES[1]} a-droite">${elan}<b></b>${bas}</span></div>`
      + '<div class="arene-piste"><span class="arene-pion moi"></span><span class="arene-pion lui"></span></div><p class="arene-mot"></p><p class="arene-regle"></p>';
    document.body.append(hud);
    return hud;
  };
  const puce = (g, T) => `<span class="genre ${g}">${T.genres[g]}</span>`;
  const majHud = (D, T) => {
    const h = affichage();
    for (const [c, F] of [['.moi', D.A], ['.lui', D.B]]) {
      h.querySelector(`.arene-noms ${c} b`).textContent = F.nom;
      h.querySelector(`.arene-noms ${c} small`).innerHTML = T.aime(puce(LUTTEURS[F.e].fort, T));
      h.querySelector(`.arene-noms ${c} .don`).textContent = T.dons[LUTTEURS[F.e].don];
      [...h.querySelectorAll(`.arene-noms ${c} .arene-elan i`)].forEach((i, k) => i.classList.toggle('plein', k < F.elan));
      h.querySelector(`.arene-pion${c}`).style.left = `${50 + (MIROIR ? -1 : 1) * ((D.p / LIMITE) * 42 + (F === D.A ? -4.5 : 4.5))}%`;
    }
    h.querySelector('.arene-regle').innerHTML = [...GENRES, GENRES[0]].map((g) => puce(g, T)).join(' <b>›</b> ');
  };
  const mot = (html) => { affichage().querySelector('.arene-mot').innerHTML = html; };

  // ---- les animations : de petites courbes jouées à chaque image
  const anims = [];
  const anim = (duree, fn) => new Promise((fin) => anims.push({ t: 0, duree, fn, fin }));
  const glisser = (F, cle, a, duree, courbe = lisse) => { const de = F[cle]; return anim(duree, (k) => { F[cle] = de + (a - de) * courbe(k); }); };
  const bond = (F, haut, duree) => anim(duree, (k) => { F.h = haut * Math.sin(PI * k); });
  const tasser = (F, v = 0.8, duree = 0.2) => anim(duree, (k) => { F.ecrase = 1 - (1 - v) * Math.sin(PI * k); });
  const pan = (F) => env.panDe(...ou(F.s, F.l));
  const poussiere = (s, taille = 0.6) => { const [x, z] = ou(s); env.M.effets.nuage(x, y0 + HAUT + 0.25, z, taille); };
  const son = (nom, o) => env.jeu.son(nom, o);
  const coup = (s, fort = 1) => { env.M.bruitage.tambour({ force: 0.9 * fort }); poussiere(s, 0.45 + 0.2 * fort); };

  /** Le duel en cours : { A, B (les lutteurs), p (la ligne, de −LIMITE à LIMITE), … }, ou null. */
  let D = null;
  const lutteur = (e, sens, nom) => ({ e, sens, nom, elan: LUTTEURS[e].don === 'seve' ? 2 : 0, s: 0, l: 0, h: 0, sol: 0, tourne: 0, ecrase: 1, penche: 0, v: 0.5, sauve: false, tech: techniques(e) });
  const repos = (F) => D.p * PAS + F.sens * ECART;

  /** La botte secrète de chacun : son entrée en scène, avant le coup. */
  const BOTTES = {
    async kon(F, V) { env.jeu.eclat('#a8d8ff', 0.6); for (let i = 0; i < 3; i++) { const [x, z] = ou(V.s + (i - 1) * 0.3, (i - 1) * 0.35); env.M.effets.nuage(x, y0 + HAUT + 0.5, z, 0.35); await env.attendre(110); } },
    async pon(F) { for (let i = 0; i < 3; i++) { env.M.bruitage.tambour({ force: 0.8 + i * 0.25 }); await tasser(F, 0.72, 0.19); } },
    async chapu(F) { son('plouf', { force: 0.9 }); for (let i = 0; i < 3; i++) { const [x, z] = ou(F.s + F.sens * -0.3 * i); env.M.effets.rond(x, y0 + HAUT + 0.03, z, 0.5 + i * 0.35, 0.7); await env.attendre(120); } },
    async gao(F) { env.M.bruitage.cri('gao', { force: 1.5 }); env.jeu.eclat('#ffe9a8', 0.5); await tasser(F, 1.22, 0.4); },
    async fuwa(F) { const fin = glisser(F, 'tourne', F.tourne + 4 * PI, 0.55); for (let i = 0; i < 4; i++) { const [x, z] = ou(F.s - F.sens * (0.3 + i * 0.35), (i % 2 ? -0.3 : 0.3)); env.M.effets.nuage(x, y0 + HAUT + 0.4 + i * 0.1, z, 0.4); await env.attendre(90); } await fin; },
    async saya(F) { env.jeu.eclat('#b8f0a8', 0.6); const [x, z] = ou(F.s); env.jeu.terre(x, y0 + HAUT + 0.1, z, y0 + HAUT, 7); await tasser(F, 1.18, 0.4); },
  };

  /** Le tour joué : les deux techniques, puis la ligne qui bouge. r : ce que rend resoudre. */
  async function jouerTour(ta, tb, r) {
    const { A, B } = D, G = r.perdant === 'A' ? B : A, P = r.perdant === 'A' ? A : B, tg = r.perdant === 'A' ? tb : ta, centre = D.p * PAS;
    await Promise.all([tasser(A), tasser(B)]);
    for (const [F, t, V] of [[A, ta, B], [B, tb, A]]) if (t.botte) { env.M.bruitage.cri(F.e, { pan: pan(F) }); await BOTTES[F.e](F, V); }
    const foncer = (F, jusqua) => { F.v = 6; return glisser(F, 's', jusqua, 0.17, entree); };
    const tenir = (F) => anim(0.3, (k) => { F.ecrase = 1 - 0.14 * sortie(k); F.penche = 0.16 * sortie(k); });
    const ruser = (F) => Promise.all([glisser(F, 'l', 0.62 * (F === A ? 1 : -1), 0.2, sortie), bond(F, 0.32, 0.4), glisser(F, 'tourne', F.tourne + 2 * PI * F.sens, 0.4)]);
    if (!r.perdant) {
      // personne ne bouge : ils font la même chose, et reviennent
      if (ta.genre === 'charge') { await Promise.all([foncer(A, centre - 0.26), foncer(B, centre + 0.26)]); coup(centre); await Promise.all([glisser(A, 's', repos(A), 0.3, sortie), glisser(B, 's', repos(B), 0.3, sortie)]); } else if (ta.genre === 'ruse') { await Promise.all([ruser(A), ruser(B)]); son('claque', { force: 0.5 }); } else { await Promise.all([tenir(A), tenir(B)]); await env.attendre(250); }
    } else if (r.meme) {
      if (tg.genre === 'charge') { await Promise.all([foncer(A, centre - 0.26), foncer(B, centre + 0.26)]); coup(centre, 1.2); } else if (tg.genre === 'ruse') { await Promise.all([ruser(A), ruser(B)]); son('claque', { force: 0.7 }); poussiere(P.s, 0.4); } else { await Promise.all([tenir(A), tenir(B)]); await env.attendre(180); await foncer(G, P.s - P.sens * 0.42); coup(P.s - P.sens * 0.3, 0.7); }
    } else if (tg.genre === 'charge') {
      // la Charge bat la Ruse : celui qui ruse est cueilli en plein bond
      const f = ruser(P);
      await env.attendre(120);
      await foncer(G, P.s - P.sens * 0.4);
      coup(P.s - P.sens * 0.25, 1.2);
      await f;
    } else if (tg.genre === 'garde') {
      // la Garde bat la Charge : celui qui fonce rebondit
      await Promise.all([tenir(G), env.attendre(140).then(() => foncer(P, G.s - G.sens * 0.42))]);
      son('creux', { force: 0.9 });
      coup(G.s - G.sens * 0.3, 0.8);
      bond(P, 0.28, 0.4);
    } else {
      // la Ruse bat la Garde : celui qui se garde ne voit rien venir
      await Promise.all([tenir(P), ruser(G)]);
      son('claque', { force: 0.7 });
      poussiere(P.s, 0.4);
      anim(0.4, (k) => { P.tourne = P.sens > 0 ? PI + 0.5 * Math.sin(k * PI * 3) * (1 - k) : 0.5 * Math.sin(k * PI * 3) * (1 - k); });
    }
    // la ligne bouge : les deux reprennent leur place, de part et d'autre
    D.p += r.perdant === 'B' ? r.pas : r.perdant === 'A' ? -r.pas : 0;
    for (const F of [A, B]) { F.v = 2.2; F.tourne = F.sens > 0 ? PI : 0; }
    await Promise.all([A, B].flatMap((F) => [glisser(F, 's', repos(F), 0.38, sortie), glisser(F, 'l', 0, 0.3), glisser(F, 'ecrase', 1, 0.2), glisser(F, 'penche', 0, 0.2)]));
    for (const F of [A, B]) F.v = 0.5;
  }

  /** Le perdant sort du cercle en roulant, dans un petit nuage. */
  async function sortir(F) {
    F.v = 3;
    son('oiseau/top');
    await Promise.all([glisser(F, 's', F.sens * COIN[0], 0.75, sortie), glisser(F, 'l', COIN[1], 0.75, sortie), glisser(F, 'sol', 0, 0.75, entree), bond(F, 0.6, 0.75), glisser(F, 'tourne', F.tourne + 6 * PI, 0.75, sortie)]);
    const [x, z] = ou(F.s, F.l);
    env.jeu.nuage(x, y0 + 0.3, z, 0.9);
    F.v = 0;
    F.tourne = F.sens > 0 ? PI : 0;
  }

  /** On parle au rival : il propose le duel (ses règles la première fois), on se bat, il donne ce qu'on a gagné. */
  async function defier(jeu) {
    const T = textes(env.langue), qui = { qui: RIVAL.nom[env.langue] || RIVAL.nom.en };
    const moi = env.espece, lui = especeRival(), nomMoi = env.nomCompagnon(moi), nomLui = T.rivaux[lui];
    const battu = lireRole().sumo?.[lieu.id] || 0, niveau = battu >= 1 ? 2 : 1;
    const invite = battu >= 2 ? T.plaisir : battu === 1 ? T.revanche(nomLui) : T.defi(nomMoi, nomLui);
    if (await env.dialogue.choisir(invite, [T.oui, T.non], qui) !== 0) { await env.dialogue.dire(T.refus, qui); return; }
    // (sumoVu = 2 : les règles du 2026-12-13 au soir, « mon compagnon montre ce qu'il prépare » ; qui avait lu les premières les relit une fois)
    if (lireRole().sumoVu !== 2) { await env.dialogue.dire(T.regles, qui); noterRole((r) => { r.sumoVu = 2; }); }
    env.M.bruitage.sons(['claque', 'creux', 'plouf', 'oiseau/top', 'oiseau/arrivee', 'oiseau/rate']);

    // ---- en place : le voyageur derrière son compagnon, la caméra de côté, les deux lutteurs qui entrent
    const [jx, jz] = GENS ? GENS.joueur : ou(-LOIN);
    // (sur un téléphone tenu debout, le menu des techniques prend le bas de l'écran : on vise plus près, le cercle monte dans l'image)
    const debout = innerWidth < innerHeight, [cx, cz] = ou(0, 4.6), [vx, vz] = ou(0, debout ? 1.5 : 0);
    await jeu.fondu(true);
    jeu.placer(jx, jz, GENS ? versCercle(GENS.joueur) : S.cap, GENS ? monde.hauteur(jx, jz) : y0);
    jeu.cadrer({ de: [cx, y0 + HAUT + (debout ? 3.0 : 2.5), cz], vers: [vx, y0 + HAUT + (debout ? 0 : 0.45), vz], champ: 46, entier: true });
    D = { A: lutteur(moi, -1, nomMoi), B: lutteur(lui, 1, nomLui), p: 0, tour: 0, niveau };
    const { A, B } = D, ren = env.renard;
    // (d'où ils partent : chacun à côté de son voyageur, au pied de la plateforme)
    A.s = -COIN[0]; A.l = COIN[1]; A.tourne = 0;
    B.s = COIN[0]; B.l = COIN[1]; B.tourne = PI;
    for (const F of [A, B]) F.v = 3;
    env.M.compagnons[moi].objet.rotation.order = env.M.compagnons[lui].objet.rotation.order = 'YXZ';
    majHud(D, T);
    mot('');
    affichage().hidden = false;
    await jeu.fondu(false);
    await Promise.all([A, B].flatMap((F) => [glisser(F, 's', F.sens * (DEMI_BAS + 0.35), 0.6), glisser(F, 'l', 0, 0.6)]));
    await Promise.all([A, B].flatMap((F) => [glisser(F, 's', repos(F), 0.55), glisser(F, 'sol', 1, 0.55), bond(F, 0.45, 0.55)]));
    for (const F of [A, B]) { F.v = 0.5; bond(F, 0.25, 0.35); env.M.bruitage.cri(F.e, { pan: pan(F), force: 0.8 }); }
    await env.attendre(500);
    mot(`<b>${T.debut}</b>`);
    son('claque');
    await env.attendre(900);

    // ---- les tours
    const histo = [];
    let dernier = 0, issue = null;
    while (!issue) {
      D.tour++;
      for (const F of [A, B]) F.elan = Math.min(ELAN_PLEIN, F.elan + 1);
      majHud(D, T);
      if (D.tour === FATIGUE + 1) { mot(T.fatigue); await env.attendre(1500); }
      const ib = choixRival(B, niveau, histo), tb = B.tech[ib];
      // (ce qu'on lit sur lui, dit en toutes lettres. Sa botte : toujours. Au premier duel : toujours ce qu'il prépare. À la revanche, il
      // cache mieux son jeu : il hésite entre deux sortes, la vraie et une autre — on choisit en le sachant, ce qui bat l'une sans perdre
      // contre l'autre, ou le pari — ; net une fois sur trois, deux fois sur trois avec le flair du renard. Jamais « rien ».)
      const net = tb.botte || niveau < 2 || Math.random() < (LUTTEURS[A.e].don === 'flair' ? 0.67 : 0.34);
      const faux = GENRES.filter((g) => g !== tb.genre)[Math.floor(Math.random() * 2)], deux = GENRES.filter((g) => g === tb.genre || g === faux);
      const signe = tb.botte ? T.signes.botte(nomLui, T.genres[tb.genre]) : net ? T.signes[tb.genre](nomLui, T.genres[tb.genre]) : T.signes.hesite(nomLui, ...deux.map((g) => T.genres[g]));
      if (tb.botte) { bond(B, 0.2, 0.3); env.M.bruitage.cri(B.e, { pan: pan(B), force: 0.7 }); } else if (net) tasser(B, tb.genre === 'garde' ? 0.85 : 1.1, 0.5);
      // (le panneau le redit, la sorte dans sa couleur ; data-signe : pour les essais)
      const nl = `<b class="lui">${nomLui}</b>`;
      mot(tb.botte ? T.grande(nl, puce(tb.genre, T)) : net ? T.annonce(nl, puce(tb.genre, T)) : T.doute(nl, ...deux.map((g) => puce(g, T))));
      affichage().dataset.signe = (net ? [tb.genre] : deux).join(' ');
      // (chaque technique : sa sorte, sa force, et ce qu'elle bat)
      const options = A.tech.map((t, i) => `<span class="technique${t.cout > A.elan ? ' pas-prete' : ''}"><i class="genre-rond ${t.genre}"></i>${T.tech[A.e][i]} <small><span>${T.genres[t.genre]} ${'★'.repeat(t.force)}${t.botte ? ` · ${T.botte}` : ''}</span> <span class="bat">${T.batCourt(puce(BAT[t.genre], T))}</span></small></span>`);
      let ia;
      for (;;) {
        ia = await env.dialogue.choisir([`${signe}\n${T.question(nomMoi)}`], options, { depart: dernier, obligatoire: true, grille: 2 });
        if (A.tech[ia].cout <= A.elan) break;
        await env.dialogue.dire([T.pasElan]);
      }
      dernier = ia;
      const ta = A.tech[ia];
      histo.push(ta.genre);
      A.elan -= ta.cout; B.elan -= tb.cout;
      majHud(D, T);
      {
        const m = `<b class="moi">${T.tech[A.e][ia]}</b>`, l = `<b class="lui">${T.tech[B.e][ib]}</b>`;
        mot(`${MIROIR ? l : m} <span>·</span> ${MIROIR ? m : l}`);
      }
      const r = resoudre(ta, tb, A, B, D.tour);
      env.M.joueur.expression('ardent', { duree: 3 });
      await jouerTour(ta, tb, r);
      majHud(D, T);
      env.M.joueur.expression(!r.perdant ? 'effort' : r.perdant === 'B' ? 'joie' : 'inquiet', { duree: 2.6 });
      const P = r.perdant === 'A' ? A : B, ga = T.genres[ta.genre], gb = T.genres[tb.genre];
      mot(!r.perdant ? T.nul(ga) : r.meme ? T.plusFort(ga, P.nom, r.pas) : r.perdant === 'B' ? T.bat(ga, gb, B.nom, r.pas) : T.bat(gb, ga, A.nom, r.pas));
      await env.attendre(1500);
      if (Math.abs(D.p) >= LIMITE) {
        const F = D.p > 0 ? B : A;
        if (LUTTEURS[F.e].don === 'flotte' && !F.sauve) {
          // Fuwa flotte : poussé dehors une première fois, il passe au-dessus de la corde et revient au bord
          F.sauve = true;
          D.p = Math.sign(D.p) * (LIMITE - 1);
          mot(T.flotte(F.nom));
          await Promise.all([bond(F, 0.9, 0.9), glisser(F, 's', repos(F), 0.9), glisser(F === A ? B : A, 's', repos(F === A ? B : A), 0.5)]);
          majHud(D, T);
          await env.attendre(900);
        } else issue = D.p > 0 ? 'gagne' : 'perdu';
      }
    }

    // ---- la fin : le perdant sort, le gagnant saute de joie ; ce qu'on a gagné
    const perdant = issue === 'gagne' ? B : A, gagnant = issue === 'gagne' ? A : B;
    mot('');
    await sortir(perdant);
    son(issue === 'gagne' ? 'oiseau/arrivee' : 'oiseau/rate');
    env.M.joueur.expression(issue === 'gagne' ? 'rire' : 'triste', { duree: 5 });
    for (let i = 0; i < 2; i++) { env.M.bruitage.cri(gagnant.e, { pan: pan(gagnant) }); await bond(gagnant, 0.35, 0.4); }
    gagnant.v = 0;
    await env.dialogue.dire((issue === 'gagne' ? T.gagne : T.perdu)(nomMoi, nomLui));
    affichage().hidden = true;
    gagnant.v = 3;
    await Promise.all([glisser(gagnant, 's', gagnant.sens * COIN[0], 0.6), glisser(gagnant, 'l', COIN[1], 0.6), glisser(gagnant, 'sol', 0, 0.6, entree), bond(gagnant, 0.45, 0.6)]);
    // (le compagnon du joueur reprend sa place près de lui : le moteur le fait marcher de là où il est)
    {
      const [x, z] = ou(A.s, A.l), om = env.M.compagnons[moi].objet, ol = env.M.compagnons[lui].objet;
      Object.assign(ren, { x, z, y: monde.hauteur(x, z, y0 + 0.5), cap: S.cap, vitesse: 0 });
      for (const o of [om, ol]) { o.rotation.set(0, 0, 0); o.rotation.order = 'XYZ'; o.scale.setScalar(1); }
    }
    D = null;
    anims.length = 0;
    if (issue === 'gagne') {
      if (battu < niveau) noterRole((r) => { (r.sumo ||= {})[lieu.id] = niveau; });
      await env.dialogue.dire(battu === 0 ? T.apres1 : battu === 1 ? T.apres2 : T.apres, qui);
      if (battu === 0) {
        await env.koban(`sumo:${lieu.id}`, T.ruban, T.koban);
        await env.dialogue.dire([T.fier[moi]], { qui: nomMoi });
      }
    } else await env.dialogue.dire(T.apresPerdu, qui);
    // (la caméra revient au joueur, du côté d'où l'on a regardé le duel)
    jeu.cadrer(null);
    jeu.cameraDerriere(GENS ? 0 : Math.atan2(nx, nz) - S.cap - PI);
  }

  return {
    get actif() { return !!D; },
    dessiner(dt, temps, { trio = false } = {}) {
      const M = env.M, lui = especeRival();
      for (let i = anims.length - 1; i >= 0; i--) {
        const a = anims[i];
        a.t += dt;
        const k = Math.min(1, a.t / a.duree);
        a.fn(k);
        if (k >= 1) { anims.splice(i, 1); a.fin(); }
      }
      // (les compagnons que personne n'a pris restent cachés ; celui du rival se montre, sauf pendant le choix du départ)
      for (const [e, c] of Object.entries(M.compagnons)) if (e !== env.espece && !trio) c.objet.visible = e === lui;
      if (!D) {
        if (trio) return false;
        const c = M.compagnons[lui];
        c.objet.position.set(kx, y0, kz);
        c.objet.rotation.y = S.cap + PI + 0.5 * cote;
        c.animer(dt, 0, temps + 2.3);
        return false;
      }
      for (const F of [D.A, D.B]) {
        const o = M.compagnons[F.e].objet, [x, z] = ou(F.s, F.l), e = F.ecrase, k = 1 / Math.sqrt(e);
        o.position.set(x, y0 + HAUT * F.sol + F.h, z);
        o.rotation.set(F.penche, S.cap + F.tourne, 0);
        o.scale.set(k, e, k);
        M.compagnons[F.e].animer(dt, F.v, temps + (F === D.B ? 1.7 : 0));
      }
      return true;
    },
  };
}
