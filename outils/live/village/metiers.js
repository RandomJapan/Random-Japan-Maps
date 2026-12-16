// ================================================================
//  Le live « Your Japanese Village » : les vingt métiers du village (2026-12-16).
//    METIERS[id] = { kanji, en, fr   son nom (en français, des noms qui vont à tout le monde : « garde-chats », « estafette »)
//                    ouvre           ce que dit le haut-parleur quand son premier titulaire arrive
//                    ecris           le mot à écrire pour avoir ce métier (le panneau des métiers qui manquent)
//                    T               sa tenue de travail (creerPersonnage, site/balade/personnages.js)
//                    pose            ce qui n'apparaît qu'une fois à son poste (assis, une canne à pêche…)
//                    places          où se tiennent ses titulaires : [x, z, cap] (cap : où il regarde, en radians, 0 = vers nous),
//                                    { y, de } quand il faut y sauter (un toit, le bain), { ronde } quand il marche sans cesse }
//  Le village est en terrasses (hameau.js) : z > −3 en bas, −3 à −7, −7 à −11, puis le sanctuaire.
// ================================================================
export const METIERS = {
  garde: {
    kanji: '門番', en: 'gate guard', fr: 'garde de la porte',
    ouvre: { en: 'The gate has its guard.', fr: 'La porte a son garde.' }, ecris: { en: 'strong', fr: 'force' },
    T: { chapeau: { sorte: 'sugegasa', c: '#8a6a4a', c2: '#6a4a32' }, haut: '#2f4a6a', manches: 'kimono', col: '#f4efe6', obi: '#c8402c', bas: { sorte: 'hakama', c: '#3a3a4a', c2: '#2a2a36' } },
    places: [{ x: 3.35, z: 2.15, cap: -0.25, y: 0.1, de: [2.95, 1.75] }, { x: 4.25, z: 2.1, cap: -0.35, y: 0.1, de: [3.85, 1.7] }],
  },
  soba: {
    kanji: 'そば', en: 'soba cook', fr: 'as des soba',
    ouvre: { en: 'The soba shop opens.', fr: 'La boutique de soba ouvre.' }, ecris: { en: 'food', fr: 'manger' },
    T: { chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#f4f0e6', manches: 'courtes', col: '#2f4a7a', bas: { sorte: 'pantalon', c: '#2f4a7a' } }, pose: { pose: 'washi' },
    places: [[-4.35, -0.18, 0.1], [-5.35, -0.18, 0.2]],
  },
  peche: {
    kanji: '釣り', en: 'fisher', fr: 'garde-pêche',
    ouvre: { en: 'The pond has a fisher.', fr: 'L’étang a son garde-pêche.' }, ecris: { en: 'fish', fr: 'poisson' },
    T: { chapeau: { sorte: 'paille', c: '#e6c87a', c2: '#c8402c' }, haut: '#5a8aa0', manches: 'longues', bas: { sorte: 'pantalon', c: '#c9b48a' } }, pose: { pose: 'peche', ligne: { loin: 2.1, bas: -0.1 } },
    places: [[3.35, -0.55, 1.25], [4.4, 0.62, 2.2]],
  },
  peintre: {
    kanji: '絵師', en: 'village painter', fr: 'peintre du village',
    ouvre: { en: 'The village has a painter.', fr: 'Le village a son peintre.' }, ecris: { en: 'art', fr: 'dessin' },
    T: { chapeau: { sorte: 'bob', c: '#b8322a' }, haut: '#f0e6d0', manches: 'kimono', col: '#3a3236', obi: '#3a3236', bas: { sorte: 'hakama', c: '#4a4a56', c2: '#3a3a46' } }, pose: { pose: 'peindre' },
    places: [[-2.62, -0.62, 1.9]],
  },
  chats: {
    kanji: '猫番', en: 'cat keeper', fr: 'garde-chats',
    ouvre: { en: 'The cats have a servant.', fr: 'Les chats ont quelqu’un pour les servir.' }, ecris: { en: 'cat', fr: 'chat' },
    T: { chapeau: { sorte: 'oreilles', c: '#3a3236', c2: '#f29ab0' }, haut: '#e8b23a', manches: 'longues', bas: { sorte: 'pantalon', c: '#5a5650' } },
    places: [[0.75, -4.75, 0.05], [1.5, -3.85, -0.35]],
  },
  onsen: {
    kanji: '湯番', en: 'hot spring tester', fr: 'goûte-bain',
    ouvre: { en: 'The hot spring opens.', fr: 'Le bain chaud ouvre.' }, ecris: { en: 'bath', fr: 'bain' },
    T: { chapeau: null, manches: 'courtes', bas: { sorte: 'short', c: '#f4f0e6' }, nu: true },
    places: [{ x: -5.3, z: -4.75, cap: 0.35, y: 0.38, de: [-3.55, -4.2] }, { x: -4.6, z: -5.25, cap: 0.1, y: 0.38, de: [-3.55, -4.2] }, { x: -5.85, z: -5.35, cap: 0.5, y: 0.38, de: [-3.55, -4.2] }],
  },
  mochi: {
    kanji: '餅つき', en: 'mochi pounder', fr: 'pile-mochi',
    ouvre: { en: 'Fresh mochi today.', fr: 'Du mochi tout frais.' }, ecris: { en: 'cake', fr: 'gâteau' },
    T: { chapeau: { sorte: 'bandeau', c: '#c8402c' }, haut: '#2f4a7a', manches: 'courtes', col: '#f4efe6', bas: { sorte: 'short', c: '#f4f0e6' } },
    places: [[-2.75, -4.35, 1.2]],
  },
  the: {
    kanji: '茶人', en: 'tea master', fr: 'spécialiste du thé',
    ouvre: { en: 'Tea is served.', fr: 'Le thé est servi.' }, ecris: { en: 'tea', fr: 'thé' },
    T: { chapeau: null, haut: '#6f8f3b', manches: 'kimono', col: '#f8f3e8', obi: '#e8b941', bas: { sorte: 'jupe', c: '#6f8f3b', c2: '#f3ead8' } }, pose: { pose: 'seiza' },
    places: [{ x: 2.05, z: -4.75, cap: 0, y: 1.22 }, { x: 2.85, z: -4.75, cap: -0.2, y: 1.22 }],
  },
  riz: {
    kanji: '米作り', en: 'rice farmer', fr: 'garde-rizière',
    ouvre: { en: 'The rice field has a farmer.', fr: 'La rizière est cultivée.' }, ecris: { en: 'work', fr: 'travail' },
    T: { chapeau: { sorte: 'sugegasa', c: '#e6c87a', c2: '#c9a65a' }, haut: '#4a6a9a', manches: 'longues', bas: { sorte: 'pantalon', c: '#2f3f5a' } }, pose: { pose: 'washi' },
    places: [[4.75, -4.35, 0.5], [5.7, -5.2, -0.5], [4.6, -5.75, 0.2]],
  },
  kakashi: {
    kanji: 'かかし', en: 'scarecrow', fr: 'épouvantail',
    ouvre: { en: 'The birds have left.', fr: 'Les oiseaux sont partis.' }, ecris: { en: 'sleep', fr: 'dormir' },
    T: { chapeau: { sorte: 'paille', c: '#d8b878', c2: '#6a4a32' }, haut: '#c8402c', manches: 'longues', echarpe: '#e8b23a', bas: { sorte: 'pantalon', c: '#8a7a5a' } },
    places: [{ x: 6.35, z: -4.2, cap: -0.15, y: 1.42 }, { x: 5.2, z: -6.35, cap: 0.1, y: 1.42 }],
  },
  toit: {
    kanji: '茅葺き', en: 'roof thatcher', fr: 'répare-toit',
    ouvre: { en: 'Somebody is on the roof.', fr: 'Il y a quelqu’un sur le toit.' }, ecris: { en: 'build', fr: 'construire' },
    T: { chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#3a6a9a', manches: 'courtes', col: '#f4efe6', bas: { sorte: 'pantalon', c: '#3a3a46' } }, pose: { pose: 'tailler' },
    places: [{ x: -2.2, z: -7.95, cap: -1.2, y: 3.62, de: [-1.75, -7.4] }, { x: -2.68, z: -8.75, cap: -1.2, y: 4.45, de: [-1.75, -7.4] }],
  },
  taiko: {
    kanji: '太鼓', en: 'drummer', fr: 'tambour du village',
    ouvre: { en: 'You will hear the drum.', fr: 'On va entendre le tambour.' }, ecris: { en: 'loud', fr: 'bruit' },
    T: { chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#c8372d', manches: 'courtes', col: '#f4efe6', bas: { sorte: 'short', c: '#f4f0e6' } },
    places: [{ x: 2.25, z: -8.75, cap: -0.75, y: 2.5 }],
  },
  danse: {
    kanji: '踊り', en: 'village dancer', fr: 'étoile de la danse',
    ouvre: { en: 'The dance can begin.', fr: 'La danse peut commencer.' }, ecris: { en: 'dance', fr: 'danse' },
    T: { chapeau: { sorte: 'eboshi', c: '#2a2630' }, haut: '#4f7d5c', manches: 'kimono', col: '#f4efe6', obi: '#e8b941', bas: { sorte: 'hakama', c: '#e8b941', c2: '#c99a2e' } }, pose: { pose: 'danse' },
    places: [{ x: 1.15, z: -8.05, cap: 0.1, y: 2.5 }, { x: 3.05, z: -7.95, cap: -0.1, y: 2.5 }, { x: 1.25, z: -8.95, cap: 0.2, y: 2.5 }],
  },
  musique: {
    kanji: '笛', en: 'flute player', fr: 'flûte du village',
    ouvre: { en: 'Music, at last.', fr: 'De la musique, enfin.' }, ecris: { en: 'music', fr: 'musique' },
    T: { chapeau: null, haut: '#6a5a9a', manches: 'kimono', col: '#f4efe6', obi: '#e8b941', bas: { sorte: 'jupe', c: '#6a5a9a', c2: '#4a3f76' } }, pose: { pose: 'jouer', instrument: 'fue' },
    places: [{ x: 3.35, z: -9.0, cap: -0.25, y: 2.5 }],
  },
  jardin: {
    kanji: '庭師', en: 'pine tree barber', fr: 'coiffe-pins',
    ouvre: { en: 'The pine gets a haircut.', fr: 'Le pin va chez le coiffeur.' }, ecris: { en: 'garden', fr: 'jardin' },
    T: { chapeau: { sorte: 'paille', c: '#e6c87a', c2: '#4f7d5c' }, haut: '#5f9e58', manches: 'longues', bas: { sorte: 'pantalon', c: '#4a4a56' } }, pose: { pose: 'tailler' },
    places: [[5.05, -8.35, 1.0], [6.75, -8.3, -0.9]],
  },
  balai: {
    kanji: '掃除番', en: 'shrine sweeper', fr: 'chasse-feuilles',
    ouvre: { en: 'The shrine is clean.', fr: 'Le sanctuaire est propre.' }, ecris: { en: 'clean', fr: 'propre' },
    T: { chapeau: { sorte: 'eboshi', c: '#2a2630' }, haut: '#fbf8f0', manches: 'kimono', col: '#c8372d', obi: '#fbf8f0', bas: { sorte: 'hakama', c: '#6fa6c0', c2: '#5a8ea8' } }, pose: { pose: 'balai' },
    places: [[1.5, -11.95, -0.3], [-1.15, -12.25, 0.5]],
  },
  nuit: {
    kanji: '夜回り', en: 'night watch', fr: 'ronde de nuit',
    ouvre: { en: 'You can sleep. Somebody is awake.', fr: 'Vous pouvez dormir. Quelqu’un veille.' }, ecris: { en: 'night', fr: 'nuit' },
    T: { chapeau: { sorte: 'foulard', c: '#2f4a7a' }, haut: '#2a3350', manches: 'longues', col: '#f4efe6', bas: { sorte: 'pantalon', c: '#2a2a34' } },
    places: [{ ronde: [[-1.6, -3.5], [3.6, -3.45], [3.7, -5.9], [-0.9, -6.15], [-2.2, -5.4]] }, { ronde: [[-1.2, -7.5], [4.1, -7.35], [4.2, -10.2], [-1.2, -10.4]] }],
  },
  courrier: {
    kanji: '飛脚', en: 'express runner', fr: 'estafette',
    ouvre: { en: 'The post office has legs.', fr: 'La poste a des jambes.' }, ecris: { en: 'run', fr: 'courir' },
    T: { chapeau: { sorte: 'bandeau', c: '#f4f0e6' }, haut: '#e8913a', manches: 'courtes', col: '#f4efe6', bas: { sorte: 'short', c: '#f4f0e6' } },
    places: [{ ronde: 'village', vite: 2.5 }, { ronde: 'village', vite: 2.2 }],
  },
  ninja: {
    kanji: '忍者', en: 'village ninja', fr: 'ninja du village',
    ouvre: { en: 'The village has a ninja. Do not look for them.', fr: 'Le village a un ninja. Ne cherchez pas.' }, ecris: { en: 'hide', fr: 'cacher' },
    T: {}, tenue: 'ninja',
    places: [{ x: -4.2, z: -7.45, cap: 0.2, y: 6.05, de: [-2.15, -7.6] }, { x: 0.3, z: -13.1, cap: 0.1, y: 6.0, de: [1.6, -11.9] }],
  },
  lampes: {
    kanji: '灯り番', en: 'lantern lighter', fr: 'allume-lanternes',
    ouvre: { en: 'The lanterns have a friend.', fr: 'Les lanternes ont quelqu’un.' }, ecris: { en: 'light', fr: 'lumière' },
    T: { chapeau: { sorte: 'tengan', c: '#c8402c' }, haut: '#8a5f3a', manches: 'longues', col: '#f4efe6', bas: { sorte: 'pantalon', c: '#3a3a46' } }, pose: { pose: 'torche' },
    places: [[-0.75, -11.45, 0.35], [1.35, 0.35, -0.3]],
  },
};
export const LES_METIERS = Object.keys(METIERS);

// Les quatre saisons, dans l'ordre où elles passent : la couleur des confettis, ce qui tombe du ciel (hameau.js)
export const SAISONS = [
  { id: 'hiver', kanji: '冬', en: 'Winter', fr: 'Hiver' },
  { id: 'printemps', kanji: '春', en: 'Spring', fr: 'Printemps' },
  { id: 'ete', kanji: '夏', en: 'Summer', fr: 'Été' },
  { id: 'automne', kanji: '秋', en: 'Autumn', fr: 'Automne' },
];
