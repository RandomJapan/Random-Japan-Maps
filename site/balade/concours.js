// ================================================================
//  Le concours de fête (2026-12-13, le rôle du compagnon : role.js). Une estrade de fête, un rideau rouge et blanc, trois juges. On parle
//  au premier, le compagnon monte sur scène, et passe trois épreuves où l'on appuie sur A au bon moment :
//    - le rythme : des ronds arrivent dans un cercle, on appuie quand ils y sont (le tambour) ;
//    - le saut : une jauge monte et descend, on appuie quand elle est tout en haut (trois sauts) ;
//    - le charme : « un, deux, trois… » et l'on appuie pile au quatrième temps, que rien n'annonce (trois poses).
//  Chaque juge note son épreuve sur 10 ; le total se compare à celui de trois autres voyageurs : ruban d'or, d'argent, de bronze.
//  Chaque compagnon a son épreuve (DOUES) : il y est plus à l'aise (les bons moments sont plus larges) et gagne un point de plus s'il la
//  passe sans faute. C'est là que les compagnons diffèrent : on change de compagnon pour changer de point fort.
//  Le lieu déclare : concours: { x, z, cap (vers où regarde la scène : le public), juges: [{ id, nom: { fr, en, ja }, tenue } × 3] }
//  (dans l'ordre des épreuves : le rythme, le saut, le charme). Premier ruban d'or : un koban (« concours:lieu »).
// ================================================================
import { lireRole, noterRole } from './role.js';

const PI = Math.PI;
const lisse = (t) => t * t * (3 - 2 * t), sortie = (t) => 1 - (1 - t) ** 3;
const maintenant = () => performance.now() / 1000;

export const EPREUVES = ['rythme', 'saut', 'charme'];
/** L'épreuve où chaque compagnon brille. */
export const DOUES = { kon: 'charme', pon: 'rythme', chapu: 'saut', gao: 'rythme', fuwa: 'saut', saya: 'charme' };
const POINTS = { parfait: 1, bien: 0.8, juste: 0.5, rate: 0 };
/** Plus large pour le compagnon doué. */
const AISE = 1.4;
// le rythme : les temps des ronds (en temps de 0,62 s), leur voyage jusqu'au cercle, ce qui compte comme parfait, bien, juste (en secondes)
const TEMPS = 0.62, RONDS = [0, 1, 2, 3, 4, 4.5, 5, 6], VOYAGE = 1.7, FENETRES = [0.075, 0.15, 0.24];
// le saut : la durée d'un aller-retour de la jauge à chaque saut, les seuils (parfait, bien, juste)
const JAUGES = [1.5, 1.25, 1.05], SEUILS = [0.9, 0.75, 0.5];
// le charme : l'écart entre les temps à chaque pose, ce qui compte comme parfait, bien, juste
const POSES = [0.7, 0.5, 0.6], FENETRES_POSE = [0.09, 0.17, 0.27];
/** Les trois autres voyageurs : leur total (le hasard y ajoute 0 ou 1). */
const RIVAUX = [17, 21, 24];
const COULEURS = { kon: '#a8d8ff', pon: '#ffd9a0', chapu: '#a8e8f0', gao: '#ffe9a8', fuwa: '#c8e0ff', saya: '#b8f0a8' };

const TX = {
  fr: {
    titre: 'Concours de fête', epreuves: { rythme: 'Rythme', saut: 'Saut', charme: 'Charme' }, total: 'Total',
    notes: { parfait: 'Parfait !', bien: 'Bien !', juste: 'Tout juste…', rate: 'Raté !' },
    invite: (n) => ['Bienvenue au concours des compagnons ! Trois épreuves, trois juges : le rythme, le saut et le charme.', `${n} monte sur scène ?`],
    encore: (n) => [`Le concours continue ! ${n} remonte sur scène ?`],
    oui: 'Oui', non: 'Non', refus: ['La scène reste ouverte. Reviens quand tu veux !'],
    consignes: {
      rythme: (tel) => [`Première épreuve : le rythme ! C’est moi qui note. Des ronds arrivent dans le cercle : ${tel ? 'touche l’écran' : 'appuie sur A'} quand ils sont dedans.`],
      saut: (tel) => [`Deuxième épreuve : le saut ! C’est moi qui note. La jauge monte et descend : ${tel ? 'touche l’écran' : 'appuie sur A'} quand elle est tout en haut. Trois sauts !`],
      charme: (tel) => [`Dernière épreuve : le charme ! C’est moi qui note. Je compte « un, deux, trois »… et tu ${tel ? 'touches l’écran' : 'appuies sur A'} pile au quatrième temps, pour la pose. Trois poses !`],
    },
    doue: (n) => `C’est le point fort de ${n} : ce sera plus facile !`,
    compte: ['Un', 'Deux', 'Trois', 'Pose !'],
    noteJuge: (j, n) => `${j} : <b>${n}</b> sur 10`, bonus: 'Sans faute dans son épreuve : +1 !',
    rivaux: ['Hana et Maru', 'Riku et Sui', 'Mei et Mori'], toi: (n) => `Toi et ${n}`, points: (n) => `${n} points`,
    resultats: {
      1: (n) => [`Premiers ! Le ruban d’or est pour ${n} !`], 2: (n) => [`Deuxièmes ! Le ruban d’argent est pour ${n}. L’or n’est pas loin !`],
      3: (n) => [`Troisièmes ! Le ruban de bronze est pour ${n}.`], 4: (n) => [`Quatrièmes… Ce n’est pas grave : ${n} a tout donné. Reviens quand tu veux !`],
    },
    cadeau: ['Et avec le ruban d’or, voici un petit quelque chose.'], ruban: 'Concours de fête', koban: ['Tu as gagné un koban !'],
    astuce: ['Un conseil : chaque compagnon a son épreuve, où il gagne un point de plus. Avec un autre compagnon, les notes changent !'],
    juges: {
      saut: ['Moi, je note le saut. Ceux qui glissent ou qui volent sautent le plus haut : la loutre, le petit dragon…'],
      charme: ['Moi, je note le charme. Il faut sentir le quatrième temps. Les renards et les esprits des arbres ont ça en eux.'],
    },
    fier: { kon: '« Kon ! Tu as vu ma pose ? »', pon: '« Pon pon ! Mon ventre fait le meilleur tambour ! »', chapu: '« Chapu ! J’ai sauté jusqu’aux lanternes ! »', gao: '« Gao ! J’avais le rythme dans les pattes. »', fuwa: '« Fuwaaa… D’en haut, tout le monde applaudissait ! »', saya: '« Ils ont aimé ma pose… »' },
    rubans: { 1: 'ruban d’or', 2: 'ruban d’argent', 3: 'ruban de bronze' },
    carnet: (rang, pts, ruban) => (rang && rang < 4 ? `Concours de fête : ${ruban} (${pts} points).` : rang ? `Concours de fête : ${pts} points, pas encore de ruban.` : 'Concours de fête : la scène t’attend.'),
  },
  en: {
    titre: 'Festival contest', epreuves: { rythme: 'Rhythm', saut: 'Jump', charme: 'Charm' }, total: 'Total',
    notes: { parfait: 'Perfect!', bien: 'Good!', juste: 'Just about…', rate: 'Missed!' },
    invite: (n) => ['Welcome to the companions’ contest! Three events, three judges: rhythm, jump and charm.', `Will ${n} go on stage?`],
    encore: (n) => [`The contest goes on! Will ${n} go back on stage?`],
    oui: 'Yes', non: 'No', refus: ['The stage stays open. Come back whenever you like!'],
    consignes: {
      rythme: (tel) => [`First event: rhythm! I’m the judge. Dots come into the ring: ${tel ? 'tap the screen' : 'press A'} when they are inside.`],
      saut: (tel) => [`Second event: the jump! I’m the judge. The gauge goes up and down: ${tel ? 'tap the screen' : 'press A'} when it is right at the top. Three jumps!`],
      charme: (tel) => [`Last event: charm! I’m the judge. I count “one, two, three”… and you ${tel ? 'tap the screen' : 'press A'} right on the fourth beat, for the pose. Three poses!`],
    },
    doue: (n) => `This is ${n}’s strong point: it will be easier!`,
    compte: ['One', 'Two', 'Three', 'Pose!'],
    noteJuge: (j, n) => `${j}: <b>${n}</b> out of 10`, bonus: 'No mistake in its own event: +1!',
    rivaux: ['Hana and Maru', 'Riku and Sui', 'Mei and Mori'], toi: (n) => `You and ${n}`, points: (n) => `${n} points`,
    resultats: {
      1: (n) => [`First place! The gold ribbon goes to ${n}!`], 2: (n) => [`Second place! The silver ribbon goes to ${n}. Gold is not far!`],
      3: (n) => [`Third place! The bronze ribbon goes to ${n}.`], 4: (n) => [`Fourth place… Never mind: ${n} gave everything. Come back whenever you like!`],
    },
    cadeau: ['And with the gold ribbon, here is a little something.'], ruban: 'Festival contest', koban: ['You won a koban!'],
    astuce: ['A tip: every companion has its own event, where it wins one more point. With another companion, the scores change!'],
    juges: {
      saut: ['I judge the jump. Those who slide or fly jump the highest: the otter, the little dragon…'],
      charme: ['I judge charm. You have to feel the fourth beat. Foxes and tree spirits have it in them.'],
    },
    fier: { kon: '“Kon! Did you see my pose?”', pon: '“Pon pon! My belly makes the best drum!”', chapu: '“Chapu! I jumped up to the lanterns!”', gao: '“Gao! I had the rhythm in my paws.”', fuwa: '“Fuwaaa… From up there, everyone was clapping!”', saya: '“They liked my pose…”' },
    rubans: { 1: 'gold ribbon', 2: 'silver ribbon', 3: 'bronze ribbon' },
    carnet: (rang, pts, ruban) => (rang && rang < 4 ? `Festival contest: ${ruban} (${pts} points).` : rang ? `Festival contest: ${pts} points, no ribbon yet.` : 'Festival contest: the stage is waiting for you.'),
  },
  ja: {
    titre: 'なかまじまん大会', epreuves: { rythme: 'リズム', saut: 'ジャンプ', charme: 'ポーズ' }, total: 'ごうけい',
    notes: { parfait: 'かんぺき！', bien: 'いいね！', juste: 'ぎりぎり…', rate: 'しっぱい！' },
    invite: (n) => ['なかまじまん大会へ　ようこそ！　リズム、ジャンプ、ポーズの　３しゅもく。しんさいんは　３にん。', `${n}は　ぶたいに　あがる？`],
    encore: (n) => [`大会は　まだ　つづくよ！　${n}は　もういちど　ぶたいに　あがる？`],
    oui: 'はい', non: 'いいえ', refus: ['ぶたいは　あいているよ。いつでも　おいで！'],
    consignes: {
      rythme: (tel) => [`さいしょは　リズム！　しんさは　わたし。まるが　わの　なかに　きたら、${tel ? 'がめんを　タッチ！' : 'A を　おそう！'}`],
      saut: (tel) => [`つぎは　ジャンプ！　しんさは　わたし。ゲージが　いちばん　うえに　きたら、${tel ? 'がめんを　タッチ！' : 'A を　おそう！'}　３かい　とぶよ。`],
      charme: (tel) => [`さいごは　ポーズ！　しんさは　わたし。「いち、に、さん」と　かぞえるから、４つめの　タイミングで　${tel ? 'がめんを　タッチ！' : 'A を　おそう！'}　ポーズは　３かい。`],
    },
    doue: (n) => `これは　${n}の　とくいわざ。すこし　やさしく　なるよ！`,
    compte: ['いち', 'に', 'さん', 'ポーズ！'],
    noteJuge: (j, n) => `${j}：<b>${n}</b>てん（10てん　まんてん）`, bonus: 'とくいわざで　ミスなし：＋１！',
    rivaux: ['ハナと　マル', 'リクと　スイ', 'メイと　モリ'], toi: (n) => `きみと　${n}`, points: (n) => `${n}てん`,
    resultats: {
      1: (n) => [`ゆうしょう！　きんの　リボンは　${n}の　もの！`], 2: (n) => [`２い！　ぎんの　リボンは　${n}の　もの。きんまで　あと　すこし！`],
      3: (n) => [`３い！　どうの　リボンは　${n}の　もの。`], 4: (n) => [`４い… だいじょうぶ、${n}は　よく　がんばった。また　おいで！`],
    },
    cadeau: ['きんの　リボンと　いっしょに、これも　どうぞ。'], ruban: 'なかまじまん大会', koban: ['こばんを　１まい　もらった！'],
    astuce: ['ひとつ　ヒント。なかまには　それぞれ　とくいな　しゅもくが　あって、そこで　１てん　おおく　もらえる。ほかの　なかまだと、てんすうも　かわるよ！'],
    juges: {
      saut: ['わたしは　ジャンプを　みるよ。すべる　こや　とぶ　こが　いちばん　たかく　とぶ。カワウソや　ちいさな　りゅう…'],
      charme: ['わたしは　ポーズを　みます。４つめの　タイミングを　かんじること。キツネや　きの　せいれいは　じょうずよ。'],
    },
    fier: { kon: '「コン！　ポーズ、みた？」', pon: '「ポンポン！　おなかの　たいこが　いちばん！」', chapu: '「チャプ！　ちょうちんまで　とんだよ！」', gao: '「ガオ！　あしが　リズムを　おぼえてた。」', fuwa: '「フワァ… うえから　みたら、みんな　はくしゅしてた！」', saya: '「ポーズ、きにいって　もらえた…」' },
    rubans: { 1: 'きんの　リボン', 2: 'ぎんの　リボン', 3: 'どうの　リボン' },
    carnet: (rang, pts, ruban) => (rang && rang < 4 ? `なかまじまん大会：${ruban}（${pts}てん）。` : rang ? `なかまじまん大会：${pts}てん。リボンは　まだ。` : 'なかまじまん大会：ぶたいが　まっている。'),
  },
};
const textes = (langue) => TX[langue] || TX.en;

/** La ligne du carnet pour le lieu d'identifiant id (il a un concours) : le meilleur ruban, le meilleur total. */
export function carnetConcours(id, langue) {
  const c = lireRole().concours?.[id], T = textes(langue), rang = c?.rang || 0;
  return `<p class="carnet-role${rang && rang < 4 ? ' gagne' : ''}"><span class="point">祭</span><span>${T.carnet(rang, c?.points || 0, T.rubans[rang])}</span></p>`;
}

/** L'appui jugé : l'écart (en secondes, ou ce qui manque à la jauge) contre les trois seuils → 'parfait', 'bien', 'juste' ou 'rate'. */
export const juger = (ecart, seuils, aise = 1) => (ecart <= seuils[0] * aise ? 'parfait' : ecart <= seuils[1] * aise ? 'bien' : ecart <= seuils[2] * aise ? 'juste' : 'rate');
/** La note du juge (sur 10) : les appuis jugés, et le point du compagnon doué qui n'a rien raté. */
export function noter(juges, doue) {
  const ratio = juges.reduce((s, j) => s + POINTS[j], 0) / juges.length, sansFaute = doue && !juges.includes('rate') && !juges.includes('juste');
  return { note: Math.min(10, Math.round(ratio * 10) + (sansFaute ? 1 : 0)), bonus: sansFaute && Math.round(ratio * 10) < 10 };
}

/** Le jury, qui va de fête en fête : dans l'ordre des épreuves (le rythme, le saut, le charme). Un lieu peut donner les siens (concours.juges). */
const JURY = [
  { id: 'jugeRythme', nom: { fr: 'Le maître du tambour', en: 'The drum master', ja: 'たいこの　ししょう' }, tenue: { taille: 1.04, peau: '#e0b48c', cheveux: '#2a2226', coiffure: 'rase', chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#2f4a7a', manches: 'courtes', col: '#f4f0e6', bas: { sorte: 'pantalon', c: '#f4f0e6' }, chaussures: '#c8a868', semelle: '#8a6a3a' } },
  { id: 'jugeSaut', nom: { fr: 'Le chef des acrobates', en: 'The head acrobat', ja: 'はしごのりの　かしら' }, tenue: { taille: 1.0, peau: '#ecc4a0', cheveux: '#8a8680', coiffure: 'court', chapeau: { sorte: 'bandeau', c: '#c8402c' }, haut: '#2a3550', manches: 'longues', col: '#c8402c', bas: { sorte: 'pantalon', c: '#2a3550' }, chaussures: '#2f2c30', semelle: '#2f2c30' } },
  { id: 'jugeCharme', nom: { fr: 'La professeure de danse', en: 'The dance teacher', ja: 'おどりの　せんせい' }, tenue: { taille: 0.92, peau: '#f4d0b0', cheveux: '#d8d4cc', coiffure: 'chignon', haut: '#8a5a8a', manches: 'kimono', col: '#f4efe2', bas: { sorte: 'jupe', c: '#8a5a8a' }, ceinture: '#e8c76a', chaussures: '#c8a868', semelle: '#8a6a3a' } },
];

/**
 * Le lieu déclare concours: { x, z, cap (vers où regarde la scène : son public), public: [X, Z] (où se tient le voyageur, dans le repère de
 * la scène ; sinon devant elle, derrière la caméra), etroit (les juges serrés devant la scène) ou places ([[X, Z] × 3] : où ils se tiennent) }.
 * Installe le concours du lieu (lieu.concours), s'il en a un : l'estrade, les trois juges, ce qu'on y fait. env : ce que le moteur prête
 * (balade.js). Rend { actif, dessiner(dt, temps) } : pendant le concours, dessiner place le compagnon sur la scène (il rend alors vrai).
 */
export function installerConcours(lieu, ctx, env) {
  const C = lieu.concours;
  if (!C) return null;
  const { monde } = lieu, y0 = C.y ?? monde.hauteur(C.x, C.z), L = 4.4, P = 2.4, HS = 0.5, JUGES = C.juges || JURY;
  // (le repère de la scène : X vers sa droite, Z vers le public)
  const fx = Math.sin(C.cap), fz = Math.cos(C.cap), rx = Math.cos(C.cap), rz = -Math.sin(C.cap);
  const ou = (X, Z = 0) => [C.x + rx * X + fx * Z, C.z + rz * X + fz * Z];
  const capVers = (X, Z, X1 = 0, Z1 = 0) => { const [a, b] = ou(X, Z), [c, d] = ou(X1, Z1); return Math.atan2(c - a, d - b); };

  // ---- le décor : l'estrade, sa jupe rouge et blanche, le rideau, la poutre et ses lanternes, le tambour, le panneau
  {
    const a = ctx.atelier(), ROUGE = '#c8402c', BLANC = '#f4efe4', BOIS = '#6a4a30', zf = -P / 2 + 0.1;
    a.boite(L, 0.12, P, '#c79a62', { y: HS - 0.06, nuance: 0.03 })
      .boite(L - 0.12, HS - 0.12, P - 0.12, '#7a5636', { y: (HS - 0.12) / 2 })
      // (son pied s'enfonce de 50 cm : sur un sol qui penche un peu, rien ne reste en l'air du côté qui descend)
      .boite(L - 0.14, 0.52, P - 0.14, '#6a4a2e', { y: -0.24, trait: false });
    for (let i = 0; i < 11; i++) a.boite(L / 11, HS - 0.17, 0.03, i % 2 ? BLANC : ROUGE, { x: -L / 2 + (i + 0.5) * (L / 11), y: (HS - 0.17) / 2 + 0.02, z: P / 2 - 0.045, trait: false });
    for (const sg of [-1, 1]) a.boite(0.14, 3.0, 0.14, BOIS, { x: sg * (L / 2 - 0.1), y: HS + 1.5, z: zf });
    a.boite(L + 0.3, 0.16, 0.2, BOIS, { y: HS + 3.0, z: zf })
      .boite(2.7, 0.46, 0.05, BLANC, { y: HS + 3.36, z: zf })
      .boite(2.8, 0.05, 0.07, BOIS, { y: HS + 3.61, z: zf });
    const lr = (L - 0.34) / 10;
    for (let i = 0; i < 10; i++) a.boite(lr, 2.25, 0.03, i % 2 ? BLANC : ROUGE, { x: -(L - 0.34) / 2 + (i + 0.5) * lr, y: HS + 0.6 + 1.125, z: zf, trait: false });
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.86, z = zf + 0.24;
      a.cylindre(0.13, 0.13, 0.3, 8, '#f6f1e4', { x, y: HS + 2.7, z })
        .cylindre(0.1, 0.132, 0.05, 8, '#2f2c30', { x, y: HS + 2.875, z, trait: false })
        .cylindre(0.132, 0.1, 0.05, 8, '#2f2c30', { x, y: HS + 2.525, z, trait: false })
        .cylindre(0.133, 0.133, 0.09, 8, ROUGE, { x, y: HS + 2.7, z, trait: false });
    }
    // (le tambour sur son pied, au fond)
    a.cylindre(0.34, 0.34, 0.5, 12, '#8a3a26', { x: -1.45, y: HS + 0.66, z: -0.5, rx: PI / 2 })
      .cylindre(0.3, 0.3, 0.53, 12, '#f0e6cc', { x: -1.45, y: HS + 0.66, z: -0.5, rx: PI / 2, trait: false });
    for (const sg of [-1, 1]) a.boite(0.07, 0.42, 0.5, '#5a4030', { x: -1.45 + sg * 0.24, y: HS + 0.21, z: -0.5 });
    lieu.objets.push({ fin: a.fin(0, ctx.peinture), x: C.x, y: y0, z: C.z, ry: C.cap, ombre: true, trait: true });
    const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a1, b1]) => ou(a1 * (L / 2 - 0.05), b1 * (P / 2 - 0.05)));
    coins.forEach((c, k) => { const d = coins[(k + 1) % 4]; monde.mur(c[0], c[1], d[0], d[1], 0.1); });
    lieu.etiquettes ||= [];
    const [ex, ez] = ou(0, zf + 0.032);
    lieu.etiquettes.push({ texte: 'なかまじまん大会', fond: null, encre: '#2f2c30', x: ex, y: y0 + HS + 3.36, z: ez, ry: C.cap, l: 2.5, h: 0.36 });
  }

  // ---- les trois juges, au pied de la scène : celui du rythme à gauche (on lui parle pour monter sur scène), les deux autres à droite
  // (etroit : là où la place manque en largeur — un quai, une terrasse —, ils se serrent devant les coins de la scène : 5,6 m au lieu de 8,6)
  const PLACES = C.places || (C.etroit ? [[-2.35, 2.05], [2.25, 2.0], [2.4, 3.0]] : [[-3.25, 1.7], [3.05, 1.7], [3.95, 2.45]]);
  JUGES.forEach((j, k) => {
    const [x, z] = ou(...PLACES[k]);
    lieu.passants.push({ id: j.id, x, z, cap: capVers(...PLACES[k], 0, 0.4), tenue: j.tenue });
    lieu.interactions.push({ id: k ? `concours-${EPREUVES[k]}` : 'concours', passant: j.id, verbe: 'parler', action: (jeu) => (k ? conseil(k) : lancer(jeu)) });
  });
  const nomJuge = (k) => JUGES[k].nom[env.langue] || JUGES[k].nom.en;
  const conseil = (k) => env.dialogue.dire(textes(env.langue).juges[EPREUVES[k]], { qui: nomJuge(k) });

  // ---- l'affichage : en haut, les trois notes et le total ; en bas, la piste de l'épreuve
  let hud = null, piste = null;
  const affichage = () => {
    if (hud) return hud;
    hud = document.createElement('div');
    hud.className = 'arene concours cadre';
    hud.hidden = true;
    document.body.append(hud);
    piste = document.createElement('div');
    piste.className = 'epreuve cadre';
    piste.hidden = true;
    document.body.append(piste);
    return hud;
  };
  const majHud = (T, notes) => {
    affichage().innerHTML = `<div class="concours-titre">${T.titre}</div><div class="concours-notes">${EPREUVES.map((e) => `<span><small>${T.epreuves[e]}</small><b>${notes[e] ?? '–'}</b></span>`).join('')}`
      + `<span class="total"><small>${T.total}</small><b>${EPREUVES.some((e) => notes[e] != null) ? EPREUVES.reduce((s, e) => s + (notes[e] || 0), 0) : '–'}</b></span></div><p class="arene-mot"></p>`;
  };
  const mot = (html) => { const m = affichage().querySelector('.arene-mot'); if (m) m.innerHTML = html; };
  /** Le mot du moment sur la piste (« Parfait ! »), coloré selon l'appui. */
  const crier = (T, j) => { const e = piste.querySelector('.epreuve-note'); e.textContent = T.notes[j]; e.className = `epreuve-note ${j}`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };

  // ---- le compagnon sur scène, ses animations
  let F = null, boucle = null;
  const anims = [];
  const anim = (duree, fn) => new Promise((fin) => anims.push({ t: 0, duree, fn, fin }));
  const glisser = (cle, a, duree, courbe = lisse) => { const de = F[cle]; return anim(duree, (k) => { F[cle] = de + (a - de) * courbe(k); }); };
  const bond = (haut, duree) => anim(duree, (k) => { F.h = haut * Math.sin(PI * k); });
  const tasser = (v = 0.8, duree = 0.2) => anim(duree, (k) => { F.ecrase = 1 - (1 - v) * Math.sin(PI * k); });
  const nuage = (taille = 0.5, haut = 0.25) => { const [x, z] = ou(F.X, F.Z); env.M.effets.nuage(x, y0 + HS * F.sol + haut, z, taille); };
  const son = (nom, o) => env.jeu.son(nom, o);

  /** Le rythme : les ronds arrivent dans le cercle. Rend la liste des appuis jugés. */
  function rythme(T, aise) {
    return new Promise((fin) => {
      piste.innerHTML = '<div class="epreuve-piste rythme"><span class="cible"></span></div><p class="epreuve-note"></p>';
      const voie = piste.querySelector('.epreuve-piste'), CIBLE = 18, t0 = maintenant() + 1.5;
      const ronds = RONDS.map((b) => { const el = document.createElement('i'); voie.append(el); return { t: t0 + b * TEMPS, el, juge: null, tic: false }; });
      env.jeu.capterAppuis(() => {
        const t = maintenant(), r = ronds.filter((q) => !q.juge).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
        bond(0.22, 0.24);
        if (!r || Math.abs(r.t - t) > FENETRES[2] * aise + 0.12) return;          // (un appui dans le vide : rien)
        r.juge = juger(Math.abs(r.t - t), FENETRES, aise);
        r.el.className = r.juge;
        env.M.bruitage.tambour({ force: r.juge === 'rate' ? 0.4 : r.juge === 'parfait' ? 1.2 : 0.9 });
        if (r.juge === 'parfait') nuage(0.3, 0.1);
        crier(T, r.juge);
      });
      boucle = () => {
        const t = maintenant();
        for (const r of ronds) {
          r.el.style.left = `${CIBLE + ((r.t - t) / VOYAGE) * (100 - CIBLE)}%`;
          r.el.style.visibility = r.t - t > VOYAGE || t - r.t > 0.5 ? 'hidden' : '';
          if (!r.tic && t >= r.t) { r.tic = true; son('creux', { force: 0.35 }); }
          if (!r.juge && t - r.t > FENETRES[2] * aise) { r.juge = 'rate'; r.el.className = 'rate'; crier(T, 'rate'); }
        }
        if (t > ronds[ronds.length - 1].t + 0.9) { boucle = null; env.jeu.capterAppuis(null); fin(ronds.map((r) => r.juge)); }
      };
    });
  }

  /** Le saut : la jauge monte et descend, on l'arrête le plus haut possible ; trois sauts. */
  async function saut(T, aise) {
    const juges = [];
    for (let k = 0; k < JAUGES.length; k++) {
      piste.innerHTML = `<div class="epreuve-piste jauge"><span class="zone" style="width: ${Math.min(1, (1 - SEUILS[1]) * aise) * 100}%"></span><span class="zone or" style="width: ${(1 - SEUILS[0]) * aise * 100}%"></span><span class="plein"></span></div><p class="epreuve-note">${k + 1} / ${JAUGES.length}</p>`;
      const plein = piste.querySelector('.plein'), duree = JAUGES[k] * (aise > 1 ? 1.2 : 1), t0 = maintenant();
      const valeur = (t) => 1 - Math.abs(2 * (((t - t0) / duree) % 1) - 1);
      const v = await new Promise((fin) => {
        env.jeu.capterAppuis(() => { boucle = null; env.jeu.capterAppuis(null); fin(valeur(maintenant())); });
        boucle = () => {
          const t = maintenant();
          plein.style.width = `${valeur(t) * 100}%`;
          if (t - t0 > duree * 5) { boucle = null; env.jeu.capterAppuis(null); fin(0); }     // (on n'a pas appuyé : un petit saut)
        };
      });
      plein.style.width = `${v * 100}%`;
      const j = juger(1 - v, SEUILS.map((s) => 1 - s), aise);
      juges.push(j);
      crier(T, j);
      // le saut : il se ramasse, s'élance (un tour en l'air s'il est parfait), retombe dans un petit nuage
      await tasser(0.72, 0.22);
      son('oiseau/top', { force: 0.5 });
      const haut = 0.3 + 1.7 * v, d = 0.45 + 0.5 * v;
      await Promise.all([bond(haut, d), j === 'parfait' ? anim(d, (q) => { F.bascule = 2 * PI * lisse(q); }) : null]);
      F.bascule = 0;
      env.M.bruitage.tambour({ force: 0.5 + 0.6 * v });
      nuage(0.3 + 0.4 * v, 0.1);
      await tasser(0.8, 0.2);
      await env.attendre(450);
    }
    return juges;
  }

  /** Le charme : « un, deux, trois… », et l'on appuie au quatrième temps, que rien n'annonce ; trois poses. */
  async function charme(T, aise) {
    const juges = [];
    for (let k = 0; k < POSES.length; k++) {
      piste.innerHTML = `<div class="epreuve-piste temps">${T.compte.map((c, i) => `<span class="${i === 3 ? 'pose' : ''}">${i === 3 ? '★' : i + 1}</span>`).join('')}</div><p class="epreuve-note">${k + 1} / ${POSES.length}</p>`;
      const points = [...piste.querySelectorAll('.epreuve-piste span')], ecart = POSES[k], t0 = maintenant() + 0.9, but = t0 + 3 * ecart;
      const j = await new Promise((fin) => {
        let dit = 0;
        const finir = (r) => { boucle = null; env.jeu.capterAppuis(null); fin(r); };
        env.jeu.capterAppuis(() => {
          const t = maintenant();
          if (t < t0 + ecart) return;                                                   // (trop tôt pour compter : on attend au moins « deux »)
          finir(juger(Math.abs(t - but), FENETRES_POSE, aise));
        });
        boucle = () => {
          const t = maintenant();
          while (dit < 3 && t >= t0 + dit * ecart) { points[dit].classList.add('dit'); mot(`<b>${T.compte[dit]}</b>`); son('creux', { force: 0.6 }); tasser(0.9, 0.16); dit++; }
          if (t > but + FENETRES_POSE[2] * aise + 0.25) finir('rate');
        };
      });
      juges.push(j);
      points[3].classList.add('dit', j);
      mot(`<b>${T.compte[3]}</b>`);
      crier(T, j);
      // la pose : un tour sur lui-même, un petit saut, des étincelles (plus il est juste, plus elle est belle)
      if (j !== 'rate') {
        env.M.bruitage.cri(F.e, { force: 0.9 });
        env.jeu.eclat(COULEURS[F.e], j === 'parfait' ? 0.5 : 0.3);
        son(j === 'parfait' ? 'oiseau/trouve' : 'claque', { force: 0.7 });
        await Promise.all([bond(j === 'parfait' ? 0.5 : 0.3, 0.5), glisser('tourne', F.tourne + 2 * PI, 0.5, sortie), anim(0.5, (q) => { F.ecrase = 1 + 0.16 * Math.sin(PI * q); })]);
        if (j === 'parfait') nuage(0.5, 0.5);
      } else { son('oiseau/rate', { force: 0.6 }); await anim(0.5, (q) => { F.penche = 0.3 * Math.sin(PI * q); }); }
      await env.attendre(650);
      mot('');
    }
    return juges;
  }
  const JEUX = { rythme, saut, charme };

  /** On parle au juge du rythme : le compagnon monte sur scène, les trois épreuves, les notes, le classement, le ruban. */
  async function lancer(jeu) {
    const T = textes(env.langue), moi = env.espece, nomMoi = env.nomCompagnon(moi), deja = lireRole().concours?.[lieu.id];
    if (await env.dialogue.choisir(deja ? T.encore(nomMoi) : T.invite(nomMoi), [T.oui, T.non], { qui: nomJuge(0) }) !== 0) { await env.dialogue.dire(T.refus, { qui: nomJuge(0) }); return; }
    env.M.bruitage.sons(['claque', 'creux', 'oiseau/top', 'oiseau/arrivee', 'oiseau/rate', 'oiseau/trouve']);

    // ---- en place : le voyageur dans le public, face à la scène (la caméra est juste devant lui : on voit la scène par ses yeux, sans qu'il
    // cache un juge) ; le compagnon saute sur les planches
    const debout = innerWidth < innerHeight, RECUL = debout ? 5.6 : 7.4, PIED = [0, P / 2 + 0.9];
    // (où se tient le voyageur : derrière la caméra s'il y a du sol où marcher, de plain-pied ; sinon au pied de la scène, à gauche)
    const tenable = ([X, Z]) => { const [x, z] = ou(X, Z), y = monde.hauteur(x, z, y0 + 0.4); return Math.abs(y - y0) < 0.25 && monde.libre(x, z, y); };
    const JOUEUR = C.public || [[0.2, RECUL + 0.7], [0.2, RECUL + 0.2], [-2.3, 3.1], [2.3, 3.4]].find(tenable) || [-2.3, 3.1];
    const [jx, jz] = ou(...JOUEUR), [cx, cz] = ou(0.2, RECUL), [vx, vz] = ou(0, debout ? 1.1 : 0.2);
    await jeu.fondu(true);
    jeu.placer(jx, jz, capVers(...JOUEUR, 0, 0), y0);
    jeu.cadrer({ de: [cx, y0 + (debout ? 3.1 : 2.6), cz], vers: [vx, y0 + HS + (debout ? 0.1 : 0.75), vz], champ: 46, entier: true });
    F = { e: moi, X: PIED[0], Z: PIED[1], sol: 0, h: 0, tourne: PI, ecrase: 1, penche: 0, bascule: 0, v: 3 };
    env.M.compagnons[moi].objet.rotation.order = 'YXZ';
    const notes = {};
    majHud(T, notes);
    affichage().hidden = false;
    await jeu.fondu(false);
    await Promise.all([glisser('Z', 0.25, 0.8), glisser('sol', 1, 0.8), bond(0.7, 0.8)]);
    await glisser('tourne', 2 * PI, 0.35);
    F.tourne = 0;
    F.v = 0.5;
    env.M.bruitage.cri(moi, { force: 0.8 });
    await bond(0.25, 0.35);

    // ---- les trois épreuves, chacune notée par son juge
    for (let k = 0; k < 3; k++) {
      const e = EPREUVES[k], doue = DOUES[moi] === e, qui = { qui: nomJuge(k) };
      await env.dialogue.dire([...T.consignes[e](jeu.tactile), ...(doue ? [T.doue(nomMoi)] : [])], qui);
      mot(`<b>${T.epreuves[e]}</b>`);
      piste.hidden = false;
      const juges = await JEUX[e](T, doue ? AISE : 1);
      await env.attendre(500);
      piste.hidden = true;
      const n = noter(juges, doue);
      notes[e] = n.note;
      majHud(T, notes);
      mot(T.noteJuge(nomJuge(k), n.note) + (n.bonus ? ` · ${T.bonus}` : ''));
      son(n.note >= 8 ? 'oiseau/arrivee' : 'claque', { force: 0.6 });
      env.M.joueur.expression(n.note >= 8 ? 'joie' : 'gene', { duree: 2 });
      await env.attendre(2000);
    }

    // ---- le classement : les trois autres voyageurs et nous
    const total = EPREUVES.reduce((s, e) => s + notes[e], 0);
    const liste = [...RIVAUX.map((p, i) => ({ nom: T.rivaux[i], points: p + (Math.random() < 0.5 ? 1 : 0) })), { nom: T.toi(nomMoi), points: total, moi: true }]
      .sort((a, b) => b.points - a.points || (b.moi ? 1 : 0) - (a.moi ? 1 : 0));
    const rang = liste.findIndex((q) => q.moi) + 1;
    affichage().innerHTML = `<div class="concours-titre">${T.titre}</div><ol class="concours-liste">${liste.map((q) => `<li class="${q.moi ? 'moi' : ''}"><span>${q.nom}</span><b>${T.points(q.points)}</b></li>`).join('')}</ol>`;
    son(rang === 1 ? 'oiseau/arrivee' : 'claque');
    env.M.joueur.expression(rang === 1 ? 'rire' : rang <= 3 ? 'joie' : 'triste', { duree: 5 });
    if (rang <= 3) { env.jeu.eclat(rang === 1 ? '#ffe9a8' : '#ffffff', 0.5); for (let i = 0; i < 2; i++) { env.M.bruitage.cri(moi); await bond(0.4, 0.4); } } else await anim(0.6, (q) => { F.penche = 0.25 * Math.sin(PI * q); });
    await env.dialogue.dire(T.resultats[rang](nomMoi), { qui: nomJuge(0) });

    // ---- il redescend ; ce qu'on garde, ce qu'on gagne
    affichage().hidden = true;
    F.v = 3;
    await Promise.all([glisser('X', PIED[0], 0.7), glisser('Z', PIED[1], 0.7), glisser('sol', 0, 0.7, (q) => q * q), bond(0.6, 0.7)]);
    {
      const [x, z] = ou(F.X, F.Z), o = env.M.compagnons[moi].objet;
      Object.assign(env.renard, { x, z, y: monde.hauteur(x, z, y0 + 0.5), cap: C.cap, vitesse: 0 });
      o.rotation.set(0, 0, 0); o.rotation.order = 'XYZ'; o.scale.setScalar(1);
    }
    F = null;
    anims.length = 0;
    const avant = deja?.rang || 5;
    noterRole((r) => { const c = (r.concours ||= {}); c[lieu.id] = { rang: Math.min(avant, rang), points: Math.max(deja?.points || 0, total) }; });
    if (rang === 1 && avant > 1) {
      await env.dialogue.dire(T.cadeau, { qui: nomJuge(0) });
      await env.koban(`concours:${lieu.id}`, T.ruban, T.koban);
      await env.dialogue.dire([T.fier[moi]], { qui: nomMoi });
    } else if (rang > 1 && !deja) await env.dialogue.dire(T.astuce, { qui: nomJuge(0) });
    jeu.cadrer(null);
    jeu.cameraDerriere();
  }

  return {
    get actif() { return !!F; },
    dessiner(dt, temps) {
      for (let i = anims.length - 1; i >= 0; i--) {
        const a = anims[i];
        a.t += dt;
        const k = Math.min(1, a.t / a.duree);
        a.fn(k);
        if (k >= 1) { anims.splice(i, 1); a.fin(); }
      }
      boucle?.();
      if (!F) return false;
      const c = env.M.compagnons[F.e], o = c.objet, [x, z] = ou(F.X, F.Z), e = F.ecrase, k = 1 / Math.sqrt(e);
      o.position.set(x, y0 + HS * F.sol + F.h, z);
      o.rotation.set(F.penche + F.bascule, C.cap + F.tourne, 0);
      o.scale.set(k, e, k);
      c.animer(dt, F.v, temps);
      return true;
    },
  };
}
