// ================================================================
//  Les talents en balade (2026-12-13, le rôle du compagnon : role.js). Dans un lieu, quelques endroits qu'un seul compagnon sait
//  utiliser : chacun a son talent, et le décor qui le signale.
//    - Kon, le renard, a du flair : un petit tas de terre fraîche, il y creuse ;
//    - Pon, le tanuki, a son ventre : un arbre à fruits, il en secoue le tronc ;
//    - Chapu, la loutre, plonge : un baquet plein d'eau ;
//    - Gao, le shisa, rugit : une vieille jarre où quelque chose se cache ;
//    - Fuwa, le petit dragon, vole : un nichoir tout en haut d'une perche ;
//    - Saya, l'esprit des arbres, éclaire : une petite lanterne de pierre éteinte.
//  Avec un autre compagnon, on voit seulement ce qu'il faudrait (et qui saurait le faire) : on revient avec le bon. Ce qu'on trouve se
//  garde (baladeRole.talents[lieu] ; talentsVu : on a déjà lu où l'on change de compagnon) et se lit dans le carnet ; toutes les trouvailles d'un lieu : un koban (« talents:lieu »).
//  Le lieu déclare : talents: [{ id: 'kon' (le compagnon, donc le talent : un seul endroit par compagnon et par lieu), x, z, ry }], et dans
//  ses infos role.talents: ['kon', …] (pour le carnet, qui ne bâtit pas les lieux).
// ================================================================
import { arbresSculptes, lampesDouces } from '../modeles3d.js';
import { lireRole, noterRole } from './role.js';

const PI = Math.PI;
const lisse = (t) => t * t * (3 - 2 * t), sortie = (t) => 1 - (1 - t) ** 3;
/** Le décor de chaque talent, son rayon dessiné, et le rayon où l'on s'arrête (25 à 30 cm plus loin : le voyageur est un point). */
const DECORS = { kon: ['tas', 0.36, 0.55], pon: ['arbre', 0.5, 0.88], chapu: ['baquet', 0.51, 0.8], gao: ['jarre', 0.38, 0.66], fuwa: ['perche', 0.17, 0.45], saya: ['lanterne', 0.22, 0.52] };

const TX = {
  fr: {
    especes: { kon: 'le renard', pon: 'le tanuki', chapu: 'la loutre', gao: 'le shisa', fuwa: 'le petit dragon', saya: 'l’esprit des arbres' },
    voir: {
      kon: 'Un petit tas de terre fraîche. Quelque chose est enterré là…', pon: 'Un mandarinier. Tout en haut, dans les feuilles, quelque chose est resté coincé…',
      chapu: 'Un baquet plein d’eau. Quelque chose brille tout au fond…', gao: 'Une vieille jarre. Son couvercle bouge tout seul…',
      fuwa: 'Un nichoir, tout en haut d’une perche. Quelque chose dépasse du trou…', saya: 'Une petite lanterne de pierre, éteinte. Il fait tout noir dedans…',
    },
    ilFaut: {
      kon: (n, e) => `Il faudrait un bon flair pour savoir où creuser : celui de ${n}, ${e}.`, pon: (n, e) => `Il faudrait secouer le tronc d’un bon coup de ventre : celui de ${n}, ${e}.`,
      chapu: (n, e) => `Il faudrait plonger : ${n}, ${e}, adore ça.`, gao: (n, e) => `Il faudrait faire peur à ce qui s’y cache : le rugissement de ${n}, ${e}.`,
      fuwa: (n, e) => `Il faudrait voler jusque-là : comme ${n}, ${e}.`, saya: (n, e) => `Il faudrait une petite lumière : celle de ${n}, ${e}.`,
    },
    faire: {
      kon: (n) => `${n} renifle… et creuse !`, pon: (n) => `${n} prend son élan… et boum, un coup de ventre dans le tronc !`, chapu: (n) => `${n} saute dans le baquet !`,
      gao: (n) => `${n} gonfle sa crinière… et rugit !`, fuwa: (n) => `${n} s’envole jusqu’au nichoir !`, saya: (n) => `${n} se met à briller doucement…`,
    },
    trouves: { kon: 'une vieille pièce trouée', pon: 'une mandarine bien mûre', chapu: 'une bille de verre', gao: 'un grelot porte-bonheur', fuwa: 'un ballon de papier', saya: 'un gland doré' },
    changer: 'On change de compagnon dans le menu ☰, à la ligne « Compagnon ».',
    trouve: (n, quoi) => `${n} a trouvé ${quoi} !`, tout: ['Toutes les trouvailles de ce lieu sont dans le sac !'], ruban: 'Trouvailles des compagnons', koban: ['Tu as gagné un koban !'],
    carnet: (k, n, liste) => `Trouvailles des compagnons : ${k} sur ${n}${liste ? ` (${liste})` : ''}.`,
  },
  en: {
    especes: { kon: 'the fox', pon: 'the tanuki', chapu: 'the otter', gao: 'the shisa', fuwa: 'the little dragon', saya: 'the tree spirit' },
    voir: {
      kon: 'A little heap of fresh earth. Something is buried here…', pon: 'A mandarin tree. Right at the top, in the leaves, something got stuck…',
      chapu: 'A tub full of water. Something shines at the very bottom…', gao: 'An old jar. Its lid is moving by itself…',
      fuwa: 'A nest box, right at the top of a pole. Something sticks out of the hole…', saya: 'A little stone lantern, unlit. It is pitch dark inside…',
    },
    ilFaut: {
      kon: (n, e) => `It would take a good nose to know where to dig: the nose of ${n}, ${e}.`, pon: (n, e) => `The trunk needs a good belly bump: the belly of ${n}, ${e}.`,
      chapu: (n, e) => `Someone has to dive: ${n}, ${e}, loves that.`, gao: (n, e) => `Whatever hides in there needs a fright: the roar of ${n}, ${e}.`,
      fuwa: (n, e) => `Someone has to fly up there: like ${n}, ${e}.`, saya: (n, e) => `It would take a little light: the glow of ${n}, ${e}.`,
    },
    faire: {
      kon: (n) => `${n} sniffs… and digs!`, pon: (n) => `${n} takes a run-up… and boom, a belly bump on the trunk!`, chapu: (n) => `${n} jumps into the tub!`,
      gao: (n) => `${n} puffs up its mane… and roars!`, fuwa: (n) => `${n} flies up to the nest box!`, saya: (n) => `${n} starts to glow softly…`,
    },
    trouves: { kon: 'an old holed coin', pon: 'a ripe mandarin', chapu: 'a glass marble', gao: 'a lucky bell', fuwa: 'a paper balloon', saya: 'a golden acorn' },
    changer: 'You can change companion in the ☰ menu, on the “Companion” line.',
    trouve: (n, quoi) => `${n} found ${quoi}!`, tout: ['All the finds of this place are in the bag!'], ruban: 'Companions’ finds', koban: ['You won a koban!'],
    carnet: (k, n, liste) => `Companions’ finds: ${k} out of ${n}${liste ? ` (${liste})` : ''}.`,
  },
  ja: {
    especes: { kon: 'キツネ', pon: 'タヌキ', chapu: 'カワウソ', gao: 'シーサー', fuwa: 'ちいさな　りゅう', saya: 'きの　せいれい' },
    voir: {
      kon: 'ほりたての　つちの　やま。なにかが　うまっている…', pon: 'みかんの　き。うえの　はっぱの　なかに、なにかが　ひっかかっている…',
      chapu: 'みずの　はいった　おけ。そこで　なにかが　ひかっている…', gao: 'ふるい　つぼ。ふたが　ひとりでに　うごいている…',
      fuwa: 'たかい　さおの　うえの　すばこ。あなから　なにかが　のぞいている…', saya: 'ちいさな　いしどうろう。あかりは　ついていない。なかは　まっくらだ…',
    },
    ilFaut: {
      kon: (n, e) => `どこを　ほるかは、はなの　いい　${e}の　${n}なら　わかりそうだ。`, pon: (n, e) => `みきを　おなかで　どーんと　ゆらせば… ${e}の　${n}なら　できそうだ。`,
      chapu: (n, e) => `もぐらないと　とれない。${e}の　${n}は　もぐるのが　だいすきだ。`, gao: (n, e) => `なかの　なにかを　おどろかせば… ${e}の　${n}の　おおごえなら。`,
      fuwa: (n, e) => `あそこまで　とべれば… ${e}の　${n}なら　とべる。`, saya: (n, e) => `ちいさな　あかりが　あれば… ${e}の　${n}の　ひかりなら。`,
    },
    faire: {
      kon: (n) => `${n}は　くんくん… ほりはじめた！`, pon: (n) => `${n}は　じょそうを　つけて… おなかで　どーん！`, chapu: (n) => `${n}は　おけに　とびこんだ！`,
      gao: (n) => `${n}は　たてがみを　ふくらませて… ガオー！`, fuwa: (n) => `${n}は　すばこまで　とんでいった！`, saya: (n) => `${n}が　やさしく　ひかりだした…`,
    },
    trouves: { kon: 'あなあきの　ふるい　おかね', pon: 'よく　うれた　みかん', chapu: 'ビーだま', gao: 'おまもりの　すず', fuwa: 'かみふうせん', saya: 'きんいろの　どんぐり' },
    changer: 'なかまは　☰メニューの「なかま」で　かえられるよ。',
    trouve: (n, quoi) => `${n}は　${quoi}を　みつけた！`, tout: ['ここの　みつけものは　ぜんぶ　ふくろの　なか！'], ruban: 'なかまの　みつけもの', koban: ['こばんを　１まい　もらった！'],
    carnet: (k, n, liste) => `なかまの　みつけもの：${n}この　うち　${k}こ${liste ? `（${liste}）` : ''}。`,
  },
};
const textes = (langue) => TX[langue] || TX.en;

/** La ligne du carnet pour le lieu L (ses infos : L.role.talents, la liste des compagnons qui ont un endroit ici). */
export function carnetTalents(L, langue) {
  const tous = L.role?.talents || [];
  if (!tous.length) return '';
  const T = textes(langue), trouves = (lireRole().talents?.[L.id] || []).filter((e) => tous.includes(e));
  return `<p class="carnet-role${trouves.length === tous.length ? ' gagne' : ''}"><span class="point">才</span><span>${T.carnet(trouves.length, tous.length, trouves.map((e) => T.trouves[e]).join(', '))}</span></p>`;
}

/** Le décor de chaque talent, bâti à l'atelier (posé sur le sol, tourné vers +z). */
const BATIR = {
  tas(a) {
    a.boule(0.32, '#7a5a3c', { y: 0.04, sy: 0.6, nuance: 0.03 }).boule(0.19, '#8a6a48', { x: 0.24, z: 0.1, y: 0.02, sy: 0.6 }).boule(0.14, '#6e5034', { x: -0.22, z: -0.14, y: 0.02, sy: 0.6 });
    for (const [x, z, r] of [[0.36, -0.16, 0.05], [-0.34, 0.14, 0.04], [0.1, 0.36, 0.035]]) a.boule(r, '#9a9288', { x, z, y: r * 0.5, sy: 0.7, trait: false }, 0);
    for (const [x, z, h] of [[-0.12, 0.26, 0.2], [-0.04, 0.3, 0.14]]) a.cone(0.035, h, 5, '#6a9a4a', { x, z, y: 0.03 + h / 2, trait: false });
  },
  arbre(a, THREE, doux) {
    a.boite(0.84, 0.4, 0.84, '#8a6a48', { y: 0.2 }).boite(0.92, 0.07, 0.92, '#7a5a3c', { y: 0.4 }).boite(0.7, 0.03, 0.7, '#5a4030', { y: 0.445, trait: false });
    // (la V4 : un vrai mandarinier, sculpté d'une seule peau, ses fruits à demi dans le feuillage ; là où le lieu n'a pas chargé cette essence, l'ancien)
    if (doux && arbresSculptes()?.touffu(THREE, a, 0, 0, 1.95, ['#4a8a4a', '#57994f', '#427f44'], { y: 0.42, essence: 'ovale', ry: 0, sorte: 'persistant', place: false }, '#6a4a30')) {
      for (const [x, y, z] of [[0.04, 1.38, 0.86], [-0.31, 1.6, -0.77], [0.68, 1.85, -0.1], [-0.77, 1.42, 0.18], [-0.31, 2.02, 0.46], [0.45, 1.29, -0.59], [0.66, 1.46, 0.47], [-0.45, 1.94, -0.18], [0.17, 1.88, -0.52], [0.34, 1.98, 0.52], [-0.32, 1.42, 0.48]]) a.boule(0.078, '#f29a2e', { x, y, z, trait: false });
      return;
    }
    a.cylindre(0.065, 0.095, 1.25, 7, '#6a4a30', { y: 1.05 })
      .boule(0.62, '#4a8a4a', { y: 1.95, sy: 0.82, nuance: 0.04 }).boule(0.4, '#57994f', { x: 0.36, y: 1.75, z: 0.2, sy: 0.85 }).boule(0.38, '#427f44', { x: -0.38, y: 1.8, z: -0.12, sy: 0.85 });
    for (const [x, y, z] of [[0.3, 1.62, 0.5], [-0.42, 1.66, 0.36], [0.62, 1.86, -0.05], [-0.1, 1.5, -0.5], [0.05, 2.02, 0.6], [-0.62, 1.95, -0.1], [0.4, 2.2, 0.3]]) a.boule(0.075, '#f29a2e', { x, y, z, trait: false });
  },
  baquet(a, THREE) {
    a.cylindre(0.5, 0.45, 0.42, 14, '#c79a62', { y: 0.21 }).cylindre(0.43, 0.43, 0.02, 14, '#7ec8e0', { y: 0.426, trait: false });
    a.piece(new THREE.TorusGeometry(0.465, 0.04, 6, 22), '#a67c4a', { rx: PI / 2, y: 0.42 });
    for (const [y, r] of [[0.1, 0.468], [0.3, 0.492]]) a.piece(new THREE.TorusGeometry(r, 0.018, 5, 22), '#5a4030', { rx: PI / 2, y, trait: false });
    // (sa louche de bois, posée sur le bord)
    a.cylindre(0.014, 0.014, 0.5, 6, '#b98a55', { x: 0.4, y: 0.5, z: 0.12, rz: 1.25, trait: false }).cylindre(0.06, 0.06, 0.07, 8, '#b98a55', { x: 0.17, y: 0.48, z: 0.12 });
  },
  jarre(a, THREE, doux) {
    if (doux) {
      // (la V4 : la même jarre, tournée d'une seule pièce, son pied, sa panse et son col dans la même courbe ; avant, une boule entre deux cylindres à facettes)
      const tourner = (profil, pas) => { const C = new THREE.SplineCurve(profil.map(([q, h]) => new THREE.Vector2(q, h))); return new THREE.LatheGeometry(C.getPoints(pas), 22); }, LISSE = { arrondi: 0.001, volume: [0, 0, 0, 1e6] };
      a.piece(tourner([[0.215, 0], [0.225, 0.05], [0.29, 0.2], [0.365, 0.42], [0.35, 0.6], [0.262, 0.74], [0.232, 0.8], [0.25, 0.855], [0.225, 0.87]], 20), '#8a5236', { nuance: 0.02, ...LISSE });
      a.piece(tourner([[0.262, 0.862], [0.268, 0.885], [0.235, 0.915], [0.12, 0.94], [0.052, 0.95], [0.036, 0.965], [0.058, 0.995], [0.04, 1.025], [0.001, 1.034]], 18), '#5a3a28', { nuance: 0, ...LISSE });
      // (la corde de paille au col, et son noeud devant)
      a.piece(new THREE.TorusGeometry(0.262, 0.032, 8, 26), '#d6bf84', { rx: PI / 2, y: 0.765 }).boule(0.055, '#c9b074', { y: 0.755, z: 0.29, sy: 0.85, trait: false });
      return;
    }
    a.cylindre(0.22, 0.28, 0.24, 10, '#7a4a32', { y: 0.12 }).boule(0.37, '#8a5236', { y: 0.47, sy: 0.92, nuance: 0.03 }).cylindre(0.2, 0.27, 0.16, 10, '#7a4a32', { y: 0.8 })
      .cylindre(0.235, 0.235, 0.05, 10, '#5a3a28', { y: 0.905 }).boule(0.05, '#5a3a28', { y: 0.955 });
    a.piece(new THREE.TorusGeometry(0.245, 0.03, 6, 20), '#d6bf84', { rx: PI / 2, y: 0.76 });
  },
  perche(a) {
    a.boite(0.32, 0.16, 0.32, '#9a9690', { y: 0.08 }).cylindre(0.035, 0.048, 3.1, 7, '#9ab86a', { y: 1.7 });
    for (const y of [0.9, 1.7, 2.5]) a.cylindre(0.05, 0.05, 0.03, 7, '#7a9a52', { y, trait: false });
    a.boite(0.3, 0.3, 0.28, '#b98a55', { y: 3.39 }).cone(0.3, 0.18, 4, '#7a4a32', { y: 3.63, ry: PI / 4 })
      .cylindre(0.055, 0.055, 0.02, 8, '#2f2c30', { y: 3.42, z: 0.141, rx: PI / 2, trait: false }).cylindre(0.012, 0.012, 0.1, 5, '#7a4a32', { y: 3.31, z: 0.19, rx: PI / 2, trait: false });
  },
  lanterne(a, THREE, doux) {
    const G = '#a8a49c', G2 = '#96928a', L = doux && lampesDouces();
    if (L) { L.lanternePierre(a, 0, 0, 0, 1.15, { mousse: 0.7, eteinte: true, note: 'talent' }); return; } // (le style doux, 2026-12-27 : la même que celles des lieux, en petit, éteinte)
    a.boite(0.42, 0.12, 0.42, G2, { y: 0.06 }).cylindre(0.085, 0.11, 0.42, 6, G, { y: 0.33 }).boite(0.38, 0.07, 0.38, G2, { y: 0.575 })
      .boite(0.27, 0.25, 0.27, G, { y: 0.735 }).boite(0.13, 0.14, 0.28, '#2f2c30', { y: 0.735, trait: false }).boite(0.28, 0.14, 0.13, '#2f2c30', { y: 0.735, trait: false })
      .cone(0.32, 0.2, 4, G2, { y: 0.96, ry: PI / 4 }).boule(0.055, G, { y: 1.09 });
  },
};

/**
 * Installe les talents du lieu (lieu.talents), s'il en a : le décor de chacun, ce qu'on y fait. env : ce que le moteur prête (balade.js).
 * Rend { actif, dessiner(dt) } : pendant qu'un compagnon use de son talent, dessiner le place (il rend alors vrai).
 */
export function installerTalents(lieu, ctx, env) {
  const liste = lieu.talents;
  if (!liste?.length) return null;
  const { THREE } = ctx, { monde } = lieu;
  const trouves = () => lireRole().talents?.[lieu.id] || [];
  for (const q of liste) {
    const [decor, , rayon] = DECORS[q.id], a = ctx.atelier();
    q.y ??= monde.hauteur(q.x, q.z);
    BATIR[decor](a, THREE, !!ctx.perso?.doux);
    lieu.objets.push({ fin: a.fin(0, ctx.peinture), x: q.x, y: q.y, z: q.z, ry: q.ry || 0, ombre: true, trait: true });
    monde.cercle(q.x, q.z, rayon);
    lieu.interactions.push({ id: `talent-${q.id}`, x: q.x, z: q.z, rayon: rayon + 0.9, haut: 0.8, verbe: 'regarder', vers: [q.x, q.z], si: () => !trouves().includes(q.id), action: (jeu) => user(q, jeu) });
  }

  // ---- le compagnon à l'œuvre : de petites courbes jouées à chaque image
  let F = null;
  const anims = [];
  const anim = (duree, fn) => new Promise((fin) => anims.push({ t: 0, duree, fn, fin }));
  const glisser = (cle, a, duree, courbe = lisse) => { const de = F[cle]; return anim(duree, (k) => { F[cle] = de + (a - de) * courbe(k); }); };
  const bond = (haut, duree) => anim(duree, (k) => { F.h = haut * Math.sin(PI * k); });
  const tasser = (v = 0.8, duree = 0.2) => anim(duree, (k) => { F.ecrase = 1 - (1 - v) * Math.sin(PI * k); });
  const son = (nom, o) => env.jeu.son(nom, o);
  const E = () => env.M.effets;

  /** Ce que fait chacun. q : l'endroit ; (px, pz) : là où le compagnon se tient, au bord. */
  const ACTES = {
    async kon(q) {
      for (let i = 0; i < 3; i++) { E().terre(q.x, q.y + 0.12, q.z, q.y, 7); son('creux', { force: 0.5 }); await tasser(0.72, 0.26); }
      await bond(0.3, 0.35);
    },
    async pon(q, px, pz) {
      const dx = q.x - px, dz = q.z - pz;
      await Promise.all([glisser('x', px - dx * 0.8, 0.3), glisser('z', pz - dz * 0.8, 0.3)]);
      F.v = 6;
      await Promise.all([glisser('x', px + dx * 0.45, 0.14, (t) => t * t), glisser('z', pz + dz * 0.45, 0.14, (t) => t * t)]);
      env.M.bruitage.tambour({ force: 1.2 });
      E().nuage(q.x, q.y + 1.9, q.z, 0.9);
      for (let i = 0; i < 3; i++) E().terre(q.x + (i - 1) * 0.3, q.y + 1.5, q.z + 0.3, q.y, 3);
      F.v = 0.5;
      await Promise.all([glisser('x', px, 0.3, sortie), glisser('z', pz, 0.3, sortie), bond(0.25, 0.3)]);
    },
    async chapu(q, px, pz) {
      await Promise.all([glisser('x', q.x, 0.45), glisser('z', q.z, 0.45), bond(0.8, 0.45)]);
      F.cache = true;
      son('plouf');
      E().eclabousser(q.x, q.y + 0.45, q.z, 12, { sol: q.y });
      E().rond(q.x, q.y + 0.44, q.z, 0.4, 0.8);
      await env.attendre(1100);
      F.cache = false;
      E().eclabousser(q.x, q.y + 0.45, q.z, 8, { sol: q.y });
      son('plouf', { force: 0.6 });
      await Promise.all([glisser('x', px, 0.45), glisser('z', pz, 0.45), bond(0.8, 0.45)]);
      E().ebrouer(px, q.y + 0.3, pz, q.y);
      env.M.kon.secouer?.();
    },
    async gao(q) {
      await tasser(0.8, 0.3);
      env.M.bruitage.cri('gao', { force: 1.6 });
      env.jeu.eclat('#ffe9a8', 0.5);
      await anim(0.5, (k) => { F.ecrase = 1 + 0.25 * Math.sin(PI * k); });
      E().nuage(q.x, q.y + 1.05, q.z, 0.7);
      son('creux', { force: 0.7 });
      await env.attendre(500);
    },
    async fuwa(q) {
      F.v = 3;
      await Promise.all([glisser('h', 3.05, 1.0), glisser('tourne', 2 * PI, 1.0)]);
      son('claque', { force: 0.5 });
      await env.attendre(600);
      await Promise.all([glisser('h', 0, 0.9), glisser('tourne', 4 * PI, 0.9)]);
      F.tourne = 0;
      F.v = 0.5;
    },
    async saya(q) {
      env.jeu.eclat('#b8f0a8', 0.7);
      E().rond(q.x, q.y + 0.04, q.z, 0.8, 1.4);
      son('magie');
      await anim(1.0, (k) => { F.ecrase = 1 + 0.12 * Math.sin(PI * k); });
      await env.attendre(300);
    },
  };

  /** On regarde l'endroit : avec le bon compagnon, il use de son talent et trouve ; sinon, on lit ce qu'il faudrait. */
  async function user(q, jeu) {
    const T = textes(env.langue), moi = env.espece, nom = env.nomCompagnon(q.id);
    if (moi !== q.id) {
      // (la première fois, on dit aussi où l'on change de compagnon)
      const su = lireRole().talentsVu;
      await env.dialogue.dire([T.voir[q.id], T.ilFaut[q.id](nom, T.especes[q.id]), ...(su ? [] : [T.changer])]);
      if (!su) noterRole((ro) => { ro.talentsVu = true; });
      return;
    }
    await env.dialogue.dire([T.voir[q.id], T.faire[q.id](nom)]);
    env.M.bruitage.sons(['creux', 'plouf', 'claque', 'oiseau/trouve']);
    // (la caméra se pose de côté, pour voir l'endroit, le voyageur et le compagnon ; le compagnon vient au bord de l'endroit, de ce côté-là.
    // Pour le nichoir, tout en haut de sa perche, la caméra de la balade, derrière le voyageur, le montre déjà en entier : on la garde)
    const ren = env.renard, e = env.etat, d = Math.hypot(e.x - q.x, e.z - q.z) || 1, ux = (e.x - q.x) / d, uz = (e.z - q.z) / d;
    // (de quel côté, à quelle distance : là où l'on peut se tenir et d'où rien ne cache l'endroit — un toit, un mur, un poteau)
    const haut = q.id === 'fuwa', recul = 1.2, large = 2.7, V = (v) => new THREE.Vector3(...v);
    const cibles = [[q.x, q.y + 0.45, q.z]];
    const clair = (de) => cibles.every((v) => { const dir = V(de).sub(V(v)), l = dir.length(); return monde.visee(V(v), dir.divideScalar(l), l) >= l - 0.05; });
    let pose = null;
    essais: for (const k of [1, 0.72, 1.3]) for (const c of [1, -1]) {
      const x = e.x + ux * recul * k - uz * c * large * k, z = e.z + uz * recul * k + ux * c * large * k, de = [x, q.y + 1.9, z];
      if (!monde.libre(x, z, q.y)) continue;
      if (clair(de)) { pose = { de, c }; break essais; }
      pose ||= { de, c };
    }
    pose ||= { de: [e.x + ux * recul - uz * large, q.y + 1.9, e.z + uz * recul + ux * large], c: 1 };
    const cote = pose.c, r = DECORS[q.id][1] + 0.34;
    const px = q.x + (-uz * cote * 0.8 + ux * 0.6) * r, pz = q.z + (ux * cote * 0.8 + uz * 0.6) * r;
    if (!haut) jeu.cadrer({ de: pose.de, vers: [q.x + ux * 0.35, q.y + 0.45, q.z + uz * 0.35], champ: 44, entier: true });
    F = { x: ren.x, z: ren.z, y0: q.y, h: 0, tourne: 0, ecrase: 1, v: 3, cache: false, vers: [q.x, q.z] };
    await Promise.all([glisser('x', px, 0.6), glisser('z', pz, 0.6)]);
    F.v = 0.5;
    env.M.bruitage.cri(moi, { force: 0.8 });
    await ACTES[q.id](q, px, pz);
    son('oiseau/trouve', { force: 0.8 });
    await bond(0.3, 0.35);
    env.M.joueur.expression('emerveille', { duree: 4 });
    await env.dialogue.dire([T.trouve(nom, T.trouves[q.id])]);
    Object.assign(ren, { x: F.x, z: F.z, y: monde.hauteur(F.x, F.z, q.y + 0.5), vitesse: 0 });
    env.M.kon.objet.scale.setScalar(1);
    env.M.kon.objet.visible = true;
    F = null;
    anims.length = 0;
    jeu.cadrer(null);
    noterRole((ro) => { const t = (ro.talents ||= {}); t[lieu.id] = [...new Set([...(t[lieu.id] || []), q.id])]; });
    if (liste.every((s) => trouves().includes(s.id)) && await env.koban(`talents:${lieu.id}`, T.ruban, T.koban)) await env.dialogue.dire(T.tout);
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
      if (!F) return false;
      const c = env.M.kon, o = c.objet, y = monde.hauteur(F.x, F.z, F.y0 + 0.6), ec = F.ecrase, k = 1 / Math.sqrt(ec);
      o.position.set(F.x, y + F.h, F.z);
      o.rotation.y = Math.atan2(F.vers[0] - F.x, F.vers[1] - F.z) + F.tourne;
      o.scale.set(k, ec, k);
      o.visible = !F.cache;
      c.animer(dt, F.v, temps);
      return true;
    },
  };
}
