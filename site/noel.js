// Noël sur la carte (demandé le 2026-11-10 ; en mode développeur d'abord, comme Halloween).
// Le calendrier de l'Avent : du 1er au 24 décembre, une case par jour (minuit chez le visiteur), les cases des jours
// passés restent à rattraper. Chaque case : un cadeau, un lieu d'hiver de la carte, une décoration, « Le savais-tu ? ».
// Les cases ouvertes sont gardées dans ce navigateur (localStorage). Les épingles portent un bonnet rouge.
// Les cadeaux pas encore faits (pret: false) montrent « En préparation » en mode développeur.
// Maquette choisie par le propriétaire : l'artifact « Calendrier de l'Avent de la carte ».
import { echapper, typoFr, partagerFichier, telecharger, tactile } from './commun.js';
import { chargerImage } from './bravo-image.js';
import { DESSINS } from './legendes-dessins.js';
import { CONFIG } from './config.js';
import { compterEvenement } from './compteur.js';

const MEMOIRE = 'calendrierOuvert'; // les cases ouvertes (numéros des jours)
const MEMOIRE_ESSAI = 'calendrierOuvertEssai'; // les mêmes, quand le mode développeur simule un jour
const MEMOIRE_PRENOM = 'calendrierPrenom';
const MEMOIRE_TENUE = 'noelTenue'; // les pièces d'hiver de la balade 3D données par le calendrier (le bonnet : noel-carte.js)
const POLICE_PINCEAU = '"Inkami Pinceau"'; // noel.css : noel/inkami-pinceau.woff2 (Yuji Boku, katakana seulement, OFL)

const ICONES = {
  boutique: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6M9 12.5h6M12 9v7"/>',
  telecharger: '<path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/>',
  balade: '<path d="M8 4l4 3 4-3 4 3-2 4h-2v9H8v-9H6L4 7z"/>',
  carte: '<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  musique: '<path d="M9 18V6.5l10-2.2V16"/><circle cx="6.6" cy="18" r="2.4"/><circle cx="16.6" cy="16" r="2.4"/>',
};
const LECTURE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.2v13.6L19 12z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>';
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONE_CADEAU = '<svg class="cadeau" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 10h16v10.5H4zM3 6.8h18V10H3zM12 6.8v13.7"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 6.8C10.8 4 7.6 3 6.9 4.9 6.2 6.6 9.6 6.8 12 6.8ZM12 6.8c1.2-2.8 4.4-3.8 5.1-1.9.7 1.7-2.7 1.9-5.1 1.9Z"/></svg>';

const TEXTES = {
  en: {
    bouton: 'Advent calendar',
    titre: 'Advent calendar',
    sousTitre: 'One box a day, until Christmas Eve',
    sortes: { boutique: 'Inkami shop', telecharger: 'To download', balade: '3D walk', carte: 'On the map', musique: 'Music' },
    ouvrir: (j) => `Open the box of December ${j}`,
    voir: (j, c) => `Box of December ${j}: ${c}`,
    fermee: (j) => `Opens on December ${j}`,
    pasEncore: (j) => `This box opens on December ${j}.`,
    avant: 'The calendar opens on December 1.',
    date: (j) => `December ${j}`,
    lieu: 'Place of the day',
    allerLieu: 'See the place and its video',
    surCarte: 'On the map today',
    savais: 'Did you know?',
    prenom: 'Your first name',
    prenomAide: 'Common first names are exact; the others follow a rule.',
    fondTelecharger: 'Download my wallpaper',
    fondPret: 'Your wallpaper is ready',
    fondTexte: 'My Christmas wallpaper, a gift from the 3D map of Japan',
    creditPhoto: 'Photo: ',
    creditSource: ', Wikimedia Commons, ',
    creditSuite: ', cropped. This wallpaper is shared under the same licence.',
    pdfTelecharger: 'Download the PDF',
    tutoTitre: 'The video tutorial',
    tutoRegarder: 'Watch the tutorial',
    tutoTiktok: 'Open it on TikTok',
    imageTelecharger: 'Download the image',
    partageTexte: 'A Christmas gift from the 3D map of Japan',
    code: 'Code',
    copier: 'Copy',
    copie: 'Code copied',
    boutiqueAller: 'Go to the Inkami shop',
    ecouter: 'Listen',
    jouerNoel: 'Play the Christmas round',
    evenementNoel: 'Christmas special',
    kanjiAria: (a) => `The kanji of the year ${a}`,
    kanjiTitre: (a) => `the kanji of the year ${a}`,
    kanjiTexte: (k, a) => `Every December 12, “Kanji Day”, the head priest of Kiyomizu-dera writes with a giant brush the kanji the Japanese voted for to sum up the year. For ${a}: ${k}.`,
    yuzuAria: 'A yuzu floating in the hot spring',
    yuzuTitre: 'A yuzu for Tōji',
    yuzuTexte: () => `On Tōji, the winter solstice, the Japanese float yuzu in their bath: the scent warms you up and is said to keep colds away all winter. Find the yuzu of every hot spring on the map to win a koban for Bunbuku’s shop in the 3D walk.`,
    yuzuTrouve: (n, t) => `Yuzu ${n}/${t}!`,
    yuzuKoban: 'All the yuzu! A koban is waiting for you in Bunbuku’s shop, in the 3D walk.',
    yuzuKobanEssai: 'All the yuzu! (Simulated day: no real koban.)',
    yuzuProgres: (n, t) => `Yuzu found: ${n}/${t}`,
    jizoAria: 'Six Jizō statues under the snow',
    jizoTitre: 'The six Jizō',
    jizoTexte: 'Six stone Jizō stand in the snow. Tap each one to give it a straw hat, as the old man does in the tale “Kasa Jizō”.',
    jizoMerci: 'The six Jizō thank you! As in the tale, they bring a gift in the night: the Santa hat, for your traveller in the 3D walk.',
    jizoChapeau: (n) => `A straw hat: ${n}/6`,
    jizoBonnet: 'The Santa hat is yours! Find it in the wardrobe of the 3D walk.',
    baladeEssayer: 'Wear it in the 3D walk',
    baladeDonnee: 'Your gift waits for you in the wardrobe of the 3D walk, in every place: Menu → Wardrobe.',
    baladeSimule: 'Simulated day: nothing is given for real. In developer mode, the walk’s wardrobe has every winter piece.',
    jizoProgres: (n) => `Straw hats given: ${n}/6`,
    voirYukionna: 'See where she hides',
    voirKanji: 'See it over Kyoto',
    voirJizo: 'See the six Jizō',
    pause: 'Pause',
    musiqueLecteur: 'It now plays in the map’s music player too (the ♪ button), style « Christmas ».',
    enPreparation: 'Being made: this gift will be ready before December (developer mode only).',
    codeAFaire: 'The code will be created in Shopify with the two-face option (developer mode only).',
    codeFini: (j) => `This code was valid on December ${j} only.`,
    devJour: 'Simulated day',
    devRefermer: 'Close every box',
    devNote: 'Developer mode: boxes opened while simulating are kept apart from the real calendar.',
    fermer: 'Close',
  },
  fr: {
    bouton: 'Calendrier',
    titre: 'Calendrier de l’Avent',
    sousTitre: 'Une case par jour, jusqu’au soir de Noël',
    sortes: { boutique: 'Boutique Inkami', telecharger: 'À télécharger', balade: 'Balade 3D', carte: 'Sur la carte', musique: 'Musique' },
    ouvrir: (j) => `Ouvrir la case du ${j === 1 ? '1er' : j} décembre`,
    voir: (j, c) => `Case du ${j === 1 ? '1er' : j} décembre : ${c}`,
    fermee: (j) => `S’ouvre le ${j === 1 ? '1er' : j} décembre`,
    pasEncore: (j) => `Cette case s’ouvrira le ${j === 1 ? '1er' : j} décembre.`,
    avant: 'Le calendrier s’ouvre le 1er décembre.',
    date: (j) => `${j === 1 ? '1er' : j} décembre`,
    lieu: 'Le lieu du jour',
    allerLieu: 'Voir le lieu et sa vidéo',
    surCarte: 'Sur la carte aujourd’hui',
    savais: 'Le savais-tu ?',
    prenom: 'Ton prénom',
    prenomAide: 'Les prénoms courants sont justes ; les autres suivent une règle.',
    fondTelecharger: 'Télécharger mon fond d’écran',
    fondPret: 'Ton fond d’écran est prêt',
    fondTexte: 'Mon fond d’écran de Noël, offert par la carte 3D du Japon',
    creditPhoto: 'Photo : ',
    creditSource: ', Wikimedia Commons, ',
    creditSuite: ', recadrée. Ce fond d’écran est sous la même licence.',
    pdfTelecharger: 'Télécharger le PDF',
    tutoTitre: 'Le tuto en vidéo',
    tutoRegarder: 'Regarder le tuto',
    tutoTiktok: 'L’ouvrir sur TikTok',
    imageTelecharger: 'Télécharger l’image',
    partageTexte: 'Un cadeau de Noël de la carte 3D du Japon',
    code: 'Code',
    copier: 'Copier',
    copie: 'Code copié',
    boutiqueAller: 'Aller à la boutique Inkami',
    ecouter: 'Écouter',
    jouerNoel: 'Jouer la manche de Noël',
    evenementNoel: 'Spécial Noël',
    kanjiAria: (a) => `Le kanji de l’année ${a}`,
    kanjiTitre: (a) => `le kanji de l’année ${a}`,
    kanjiTexte: (k, a) => `Chaque 12 décembre, « jour du kanji », le grand prêtre du Kiyomizu-dera écrit au pinceau géant le kanji choisi par les votes des Japonais pour résumer l’année. Pour ${a} : ${k}.`,
    yuzuAria: 'Un yuzu qui flotte dans l’onsen',
    yuzuTitre: 'Un yuzu pour Tōji',
    yuzuTexte: () => `Le jour de Tōji, le solstice d’hiver, les Japonais font flotter des yuzus dans leur bain : leur parfum réchauffe, et on dit qu’il éloigne les rhumes tout l’hiver. Trouve le yuzu de chaque onsen de la carte pour gagner un koban pour la boutique de Bunbuku, dans la balade 3D.`,
    yuzuTrouve: (n, t) => `Yuzu ${n}/${t} !`,
    yuzuKoban: 'Tous les yuzus ! Un koban t’attend dans la boutique de Bunbuku, dans la balade 3D.',
    yuzuKobanEssai: 'Tous les yuzus ! (Jour simulé : pas de vrai koban.)',
    yuzuProgres: (n, t) => `Yuzus trouvés : ${n}/${t}`,
    jizoAria: 'Six statues Jizō sous la neige',
    jizoTitre: 'Les six Jizō',
    jizoTexte: 'Six Jizō de pierre attendent dans la neige. Touche chacun pour lui poser un chapeau de paille, comme le vieil homme du conte « Kasa Jizō ».',
    jizoMerci: 'Les six Jizō te remercient ! Comme dans le conte, ils apportent un cadeau dans la nuit : le bonnet de Père Noël, pour ton voyageur de la balade 3D.',
    jizoChapeau: (n) => `Un chapeau de paille : ${n}/6`,
    jizoBonnet: 'Le bonnet de Père Noël est à toi ! Il t’attend dans la garde-robe de la balade 3D.',
    baladeEssayer: 'L’essayer dans la balade 3D',
    baladeDonnee: 'Ton cadeau t’attend dans la garde-robe de la balade 3D, dans tous ses lieux : Menu → Garde-robe.',
    baladeSimule: 'Jour simulé : rien n’est vraiment donné. En mode développeur, la garde-robe de la balade a toutes les pièces d’hiver.',
    jizoProgres: (n) => `Chapeaux posés : ${n}/6`,
    voirYukionna: 'Voir où elle se cache',
    voirKanji: 'Le voir au-dessus de Kyoto',
    voirJizo: 'Voir les six Jizō',
    pause: 'Pause',
    musiqueLecteur: 'Elle est aussi dans le lecteur de musique de la carte (le bouton ♪), style « Noël ».',
    enPreparation: 'En préparation : ce cadeau sera prêt avant décembre (visible seulement en mode développeur).',
    codeAFaire: 'Le code sera créé dans Shopify avec l’option « deux visages » (visible seulement en mode développeur).',
    codeFini: (j) => `Ce code n’était valable que le ${j} décembre.`,
    devJour: 'Jour simulé',
    devRefermer: 'Refermer toutes les cases',
    devNote: 'Mode développeur : les cases ouvertes en simulant un jour sont gardées à part du vrai calendrier.',
    fermer: 'Fermer',
  },
  ja: {
    bouton: 'アドベント',
    titre: 'アドベントカレンダー',
    sousTitre: '毎日ひとつ、クリスマスイブまで',
    sortes: { boutique: 'Inkamiショップ', telecharger: 'ダウンロード', balade: '3Dさんぽ', carte: 'マップ', musique: '音楽' },
    ouvrir: (j) => `12月${j}日の窓を開ける`,
    voir: (j, c) => `12月${j}日：${c}`,
    fermee: (j) => `12月${j}日に開きます`,
    pasEncore: (j) => `この窓は12月${j}日に開きます。`,
    avant: 'カレンダーは12月1日に始まります。',
    date: (j) => `12月${j}日`,
    lieu: '今日の場所',
    allerLieu: '場所と動画を見る',
    surCarte: '今日のマップ',
    savais: '豆知識',
    prenom: 'お名前（ローマ字）',
    prenomAide: 'よくある名前は正確です。ほかの名前は規則で変換します。',
    fondTelecharger: '壁紙をダウンロード',
    fondPret: '壁紙ができました',
    fondTexte: '日本の3Dマップからのクリスマスの壁紙',
    creditPhoto: '写真：',
    creditSource: '、Wikimedia Commons、',
    creditSuite: '（トリミング）。この壁紙も同じライセンスで公開しています。',
    pdfTelecharger: 'PDFをダウンロード',
    tutoTitre: '動画で見る折り方',
    tutoRegarder: '動画を見る',
    tutoTiktok: 'TikTokで開く',
    imageTelecharger: '画像をダウンロード',
    partageTexte: '日本の3Dマップからのクリスマスプレゼント',
    code: 'コード',
    copier: 'コピー',
    copie: 'コピーしました',
    boutiqueAller: 'Inkamiのショップへ',
    ecouter: '聴く',
    jouerNoel: 'クリスマス編で遊ぶ',
    evenementNoel: 'クリスマス限定',
    kanjiAria: (a) => `${a}年の今年の漢字`,
    kanjiTitre: (a) => `${a}年の漢字`,
    kanjiTexte: (k, a) => `毎年12月12日の「漢字の日」、清水寺の貫主が、投票で選ばれたその年の漢字を大きな筆で書きます。${a}年は「${k}」。`,
    yuzuAria: '温泉に浮かぶゆず',
    yuzuTitre: '冬至のゆず',
    yuzuTexte: () => `冬至にゆず湯に入ると、冬のあいだかぜをひかないといわれます。地図の温泉のゆずを全部見つけると、3D散歩のぶんぶくの店で使える小判がもらえます。`,
    yuzuTrouve: (n, t) => `ゆず ${n}/${t}！`,
    yuzuKoban: 'ゆずを全部見つけた！3D散歩のぶんぶくの店で小判が待っています。',
    yuzuKobanEssai: 'ゆずを全部見つけた！（日付の試し：本物の小判はなし）',
    yuzuProgres: (n, t) => `見つけたゆず：${n}/${t}`,
    jizoAria: '雪の中の六地蔵',
    jizoTitre: '六地蔵',
    jizoTexte: '雪の中に六体のお地蔵さま。昔話「笠地蔵」のおじいさんのように、一体ずつタップして笠をかぶせてあげよう。',
    jizoMerci: 'お地蔵さまからのお礼！昔話のように、夜のうちに贈り物が届きます。3D散歩の旅人のサンタ帽です。',
    jizoChapeau: (n) => `笠 ${n}/6`,
    jizoBonnet: 'サンタ帽をもらった！3D散歩の着せ替えで使えます。',
    baladeEssayer: '3D散歩で着てみる',
    baladeDonnee: 'プレゼントは3D散歩の着せ替えにあります（メニュー → きせかえ）。どの場所でも使えます。',
    baladeSimule: '日付のシミュレーション中：本当にはもらえません。開発者モードでは、散歩の着せ替えに冬のアイテムがすべてあります。',
    jizoProgres: (n) => `かぶせた笠：${n}/6`,
    voirYukionna: '隠れ場所を見る',
    voirKanji: '京都の上で見る',
    voirJizo: '六地蔵を見る',
    pause: '一時停止',
    musiqueLecteur: 'マップの音楽プレーヤー（♪ボタン）の「クリスマス」でも聴けます。',
    enPreparation: '準備中（開発者モードのみ表示）',
    codeAFaire: '「2人の顔」オプションと一緒にShopifyでコードを作成（開発者モードのみ表示）',
    codeFini: (j) => `このコードは12月${j}日限りでした。`,
    devJour: '日付のシミュレーション',
    devRefermer: 'すべて閉じる',
    devNote: '開発者モード：シミュレーション中に開けた窓は別に保存されます。',
    fermer: '閉じる',
  },
};

// Le conte de Yuki-onna (case 12), d'après « Yuki-Onna », dans Kwaidan de Lafcadio Hearn (1904), raconté avec nos mots.
const CONTE_YUKIONNA = {
  en: [
    'One winter evening in the province of Musashi, two woodcutters, old Mosaku and young Minokichi, are caught by a snowstorm. They take shelter in the ferryman’s hut, on the other side of the river.',
    'In the night, Minokichi wakes up: a woman all in white is bending over Mosaku and breathing on him a freezing breath. The old man will never wake again.',
    'She bends over Minokichi, then spares him, because he is young. “But if you ever tell anyone what you have seen tonight, I will kill you.”',
    'The next winter, Minokichi meets a young woman, O-Yuki (yuki means “snow”). They marry and have ten children, and she never seems to grow older.',
    'One evening, by the lamp, he tells her about the night of the storm. O-Yuki stands up: “It was I.” She spares him once more, for their children, and melts into a white mist that rises through the smoke-hole. She was never seen again.',
  ],
  fr: [
    'Un soir d’hiver, dans la province de Musashi, deux bûcherons, le vieux Mosaku et le jeune Minokichi, sont surpris par une tempête de neige. Ils s’abritent dans la cabane du passeur, de l’autre côté de la rivière.',
    'Dans la nuit, Minokichi se réveille : une femme toute blanche est penchée sur Mosaku et souffle sur lui un souffle glacé. Le vieil homme ne se réveillera plus.',
    'Elle se penche sur Minokichi, puis l’épargne, parce qu’il est jeune. « Mais si tu racontes un jour à quelqu’un ce que tu as vu cette nuit, je te tuerai. »',
    'L’hiver suivant, Minokichi rencontre une jeune femme, O-Yuki (yuki veut dire « neige »). Ils se marient et ont dix enfants, et elle ne semble jamais vieillir.',
    'Un soir, à la lueur de la lampe, il lui raconte la nuit de la tempête. O-Yuki se lève : « C’était moi. » Elle l’épargne encore, pour leurs enfants, et se change en une brume blanche qui s’en va par le trou de la fumée. On ne la revit jamais.',
  ],
  ja: [
    'ある冬の夕方、武蔵の国で、年老いた茂作と若い巳之吉という二人の木こりが吹雪にあいました。二人は川の向こう岸にある渡し守の小屋に逃げこみます。',
    '夜中、巳之吉が目を覚ますと、白ずくめの女が茂作の上にかがみこみ、氷のような息を吹きかけていました。老人は、もう二度と目を覚ましませんでした。',
    '女は巳之吉の上にもかがみこみましたが、若いからと命を助けます。「でも、今夜見たことを誰かに話したら、おまえの命はない」',
    '次の冬、巳之吉はお雪という若い娘に出会います（「雪」はスノーのこと）。二人は夫婦になり、十人の子どもに恵まれますが、お雪はいつまでも年をとらないように見えました。',
    'ある晩、行灯のそばで、巳之吉はあの吹雪の夜のことを話してしまいます。お雪は立ち上がりました。「それは私でした」。子どもたちのために、もう一度だけ命を助け、白い霧となって煙出しから消えていきました。それきり、お雪の姿を見た者はいません。',
  ],
};

// Les 24 cases. lieu : l'identifiant du lieu sur la carte (son nom anglais en minuscules, comme dans ?voyage=).
// pret : le cadeau existe vraiment ; special : ce que la case montre de plus (prenom, musique) ; fichier : un cadeau à télécharger
// (blocFichier) ; code : boutique Inkami.
// Chaque texte en en, fr et ja (écrits le 2026-11-23, avant la sortie). deco : la décoration du jour sur la carte
// (noel-decors.js, noel-carte.js) ; dernierJour : le code ne vaut que jusqu'à ce jour (rattrapée après, la case le dit).
const CASES = [
  { j: 1, k: 'boutique', lieu: 'hill-of-the-buddha', pret: true, special: 'prenom',
    cadeau: { en: 'Your name in Japanese', fr: 'Ton prénom en japonais', ja: 'あなたの名前をカタカナで' },
    texte: { en: 'Type your first name: it is written in katakana with a brush, on a phone wallpaper, with the Inkami seal. Inkami paints a name like this on each of its portraits.',
      fr: 'Tape ton prénom : il s’écrit en katakana au pinceau, sur un fond d’écran de téléphone, avec le sceau Inkami. Inkami peint ainsi un prénom sur chacun de ses portraits.',
      ja: '名前をローマ字で入力すると、Inkamiの印が入ったスマホの壁紙に、カタカナで筆書きされます。Inkamiは、すべての肖像画にこうして名前を描いています。' },
    deco: { en: 'The first snow falls when you zoom in, and the pins put on a red hat.',
      fr: 'La première neige tombe quand on zoome, et les épingles mettent un bonnet rouge.',
      ja: '近づくと初雪が舞い、ピンが赤い帽子をかぶります。' },
    savais: { en: 'December is also called shiwasu (師走): « the month when even monks run ».',
      fr: 'Décembre se dit aussi shiwasu (師走) : « le mois où même les moines courent ».',
      ja: '12月は「師走」とも呼ばれます。お坊さん（師）も走り回るほど忙しい月、という意味です。' } },
  // la case 2 (le propriétaire, 2026-11-12 : « une musique de Noël qui s'ajoute à l'onglet musique, que tu composeras
  // toi-même ») : outils/composer_noel.mjs ; les illuminations, qu'elle offrait avant, restent sa décoration.
  { j: 2, k: 'musique', lieu: 'goryokaku-park', pret: true, special: 'musique',
    cadeau: { en: 'The map’s Christmas song', fr: 'La musique de Noël de la carte', ja: 'マップのクリスマス曲' },
    texte: { en: 'A tune composed for the map: « Yuki akari » (雪あかり, the light of the snow), with a music box, a koto, a flute and sleigh bells.',
      fr: 'Une musique composée pour la carte : « Yuki akari » (雪あかり, la lumière de la neige), avec une boîte à musique, un koto, une flûte et des grelots.',
      ja: 'マップのために作曲した曲「雪あかり」。オルゴール、琴、笛、鈴の音で。' },
    deco: { en: 'At night, the big cities light up, like Japan’s winter illuminations.',
      fr: 'La nuit, les grandes villes s’illuminent, comme les illuminations d’hiver au Japon.',
      ja: '夜になると、日本の冬のイルミネーションのように、大きな街が輝きます。' },
    savais: { en: 'Every winter, Hakodate’s star-shaped fort is lit up every evening.',
      fr: 'Chaque hiver, le fort en forme d’étoile de Hakodate est illuminé tous les soirs.',
      ja: '冬の函館では、星形の五稜郭が毎晩ライトアップされます。' } },
  // un calendrier par langue, avec deux vraies photos de chaque lieu à côté de sa vue sur la carte (le propriétaire,
  // 2026-11-22) : Wikimedia Commons, sous licence libre, créditées en bas de chaque mois et sur la dernière page
  { j: 3, k: 'telecharger', lieu: 'lake-kinrin', pret: true,
    fichier: { apercu: 'noel/calendrier-2027-{l}-apercu.jpg', url: 'noel/calendrier-2027-{l}.pdf', nom: 'calendrier-2027-japon.pdf', forme: 'paysage', bouton: 'pdf' },
    cadeau: { en: 'The 2027 calendar to print', fr: 'Le calendrier 2027 à imprimer', ja: '2027年カレンダー' },
    texte: { en: '12 months, 12 places from the map, each in its season: snow in January, cherry blossoms in April, red maples in November. Each month shows two real photos of the place beside its view on the map, with Japan’s public holidays. A4 landscape PDF.',
      fr: '12 mois, 12 lieux de la carte, chacun à sa saison : la neige en janvier, les cerisiers en avril, les érables rouges en novembre. Chaque mois montre deux vraies photos du lieu à côté de sa vue sur la carte, avec les jours fériés du Japon. En PDF, format A4 à l’italienne.',
      ja: 'マップの12の場所を、それぞれいちばん美しい季節で。1月は雪、4月は桜、11月は紅葉。毎月、その場所の写真2枚とマップの眺め、日本の祝日入り。A4横のPDF。' },
    deco: { en: 'A garland of lights hangs on the map’s title (on phones, under the logo).',
      fr: 'Une guirlande lumineuse s’accroche au titre de la carte (sur téléphone, sous le logo).',
      ja: 'マップのタイトルに、光るガーランドが飾られます（スマホではロゴの下）。' },
    savais: { en: 'On winter mornings, mist rises from the lake, warmed by hot springs.',
      fr: 'Les matins d’hiver, une brume monte du lac, réchauffé par des sources chaudes.',
      ja: '冬の朝、温泉が湧く湖から霧が立ちのぼります。' } },
  { j: 4, k: 'boutique', lieu: 'fukuroda-falls', pret: true, code: 'CALENDRIER4', page: 'products/ink-portrait-japanese-newspaper',
    cadeau: { en: 'Free home delivery', fr: 'La livraison à domicile offerte', ja: '自宅配送無料' },
    texte: { en: 'A code to get your Inkami portrait delivered to your door for free, in France and Europe. It works together with the code NOEL10 (−10%). For the first 10 orders, until January 31. Ordered by December 10, it arrives before Christmas in France.',
      fr: 'Un code pour recevoir ton tableau Inkami chez toi sans frais de livraison, en France et en Europe. Il se cumule avec le code NOEL10 (−10 %). Pour les 10 premières commandes, jusqu’au 31 janvier. Commandé d’ici le 10 décembre, il arrive avant Noël en France.',
      ja: 'インカミの作品を自宅まで送料無料で届けるコードです（フランスとヨーロッパ）。NOEL10（10%オフ）と一緒に使えます。先着10名、1月31日まで。12月10日までのご注文なら、フランスではクリスマス前に届きます。' },
    deco: { en: 'The map’s waterfalls freeze: zoom in on one to see it.',
      fr: 'Les cascades de la carte gèlent : zoome sur l’une d’elles pour la voir.',
      ja: 'マップの滝が凍ります。滝に近づいて見てみて。' },
    savais: { en: 'In a hard frost the waterfall freezes: the Japanese call it hyōbaku, the « ice waterfall ».',
      fr: 'Par grand froid, la cascade gèle : les Japonais l’appellent hyōbaku, la « cascade de glace ».',
      ja: '厳しい寒さでは、滝が凍りつきます。「氷瀑」と呼ばれます。' } },
  { j: 5, k: 'balade', lieu: 'tsumago-juku', pret: true, tenue: 'echarpe',
    cadeau: { en: 'The red scarf', fr: 'L’écharpe rouge', ja: '赤いマフラー' },
    texte: { en: 'A knitted scarf for the traveller of the 3D walk. The first piece of the winter outfit.',
      fr: 'Une écharpe tricotée pour le voyageur de la balade 3D. La première pièce de la tenue d’hiver.',
      ja: '3D散歩の旅人のための、手編みのマフラー。冬の衣装の最初のひとつです。' },
    deco: { en: 'Lanterns hang in the old villages, and light up at night.',
      fr: 'Des lanternes s’accrochent dans les vieux villages, et s’allument la nuit.',
      ja: '古い村に提灯が飾られ、夜に灯ります。' },
    savais: { en: 'Tsumago was a stop on the Nakasendō road between Kyoto and Edo (Tokyo). The village is kept almost as it was then.',
      fr: 'Tsumago était une étape de la route Nakasendō entre Kyoto et Edo (Tokyo). Le village est gardé presque comme à l’époque.',
      ja: '妻籠宿は、京都と江戸（東京）を結ぶ中山道の宿場町でした。町並みは当時の姿をほぼそのまま残しています。' } },
  { j: 6, k: 'telecharger', lieu: 'lake-yamanaka', pret: true,
    // une vraie photo (le propriétaire, 2026-11-12 : « les vrais lieux et pas les lieux de la carte ») : CC BY-SA 4.0
    fichier: { apercu: 'noel/fond-fuji-hiver-apercu.jpg', url: 'noel/fond-fuji-hiver.jpg', nom: 'fuji-en-hiver.jpg', forme: 'telephone', bouton: 'fond',
      credit: { auteur: 'Alpsdake', page: 'https://commons.wikimedia.org/wiki/File:Cygnus_olor_and_Mount_Fuji.JPG' } },
    cadeau: { en: 'Wallpaper: Mount Fuji in winter', fr: 'Fond d’écran : le Fuji en hiver', ja: '壁紙：冬の富士山' },
    texte: { en: 'Mount Fuji under the snow, seen from Lake Yamanaka, with a swan: a real photo, for your phone.',
      fr: 'Le Fuji sous la neige, vu du lac Yamanaka, avec un cygne : une vraie photo, pour ton téléphone.',
      ja: '山中湖から見た、雪の富士山と白鳥。スマホ用の本物の写真です。' },
    deco: { en: 'The snow comes further down the mountains.',
      fr: 'La neige descend plus bas sur les montagnes.',
      ja: '山の雪が、ふもと近くまで下りてきます。' },
    savais: { en: 'In winter, seen from the lake, the sun sometimes sets right on Fuji’s summit: the « Diamond Fuji ».',
      fr: 'En hiver, vu du lac, le soleil se couche parfois pile sur le sommet du Fuji : c’est le « Fuji diamant ».',
      ja: '冬の山中湖では、夕日が富士山の山頂にぴったり沈むことがあります。「ダイヤモンド富士」です。' } },
  // la case 7 (le propriétaire, 2026-11-21 : « un petit document où il y a marqué des mots japonais en rapport avec l'hiver
  // et Noël avec la traduction en anglais et français et une petite description explicative ») ; elle offrait avant
  // l'emballage cadeau, que la boutique Inkami ne propose pas.
  { j: 7, k: 'telecharger', lieu: 'toyokoro-ice-beach', pret: true,
    fichier: { apercu: 'noel/mots-hiver-{l}-apercu.jpg', url: 'noel/mots-hiver-{l}.pdf', nom: 'mots-japonais-de-l-hiver.pdf', forme: 'page', bouton: 'pdf' },
    cadeau: { en: 'Japanese winter words', fr: 'Les mots japonais de l’hiver', ja: '冬のことば' },
    texte: { en: '24 Japanese words for winter, Christmas and the New Year, one for each day of Advent, with their English and French translations and a short explanation. A PDF to print or keep on your phone.',
      fr: '24 mots japonais de l’hiver, de Noël et du Nouvel An, un pour chaque jour de l’Avent, avec leur traduction en anglais et en français et une petite explication. En PDF, à imprimer ou à garder sur ton téléphone.',
      ja: '冬とクリスマスと正月にまつわる日本語24語。アドベントの毎日にひとつずつ、英語とフランス語の訳と短い説明つき。印刷しても、スマホに保存しても。' },
    deco: { en: 'A Christmas tree stands by each big city, and lights up at night.',
      fr: 'Un sapin de Noël se dresse près de chaque grande ville, et s’allume la nuit.',
      ja: '大きな街のそばにクリスマスツリーが立ち、夜に灯ります。' },
    savais: { en: 'In January and February, clear blocks of ice wash up on the beach and shine like jewels at sunrise.',
      fr: 'En janvier et février, des blocs de glace transparents s’échouent sur la plage et brillent comme des bijoux au lever du soleil.',
      ja: '1月と2月、透明な氷のかたまりが浜辺に打ち上げられ、朝日に宝石のように輝きます。' } },
  { j: 8, k: 'carte', lieu: 'lake-kussharo', pret: true, special: 'jeu',
    cadeau: { en: 'Guess the place: the Christmas round', fr: 'Devine le lieu : la manche de Noël', ja: '場所当て：クリスマス編' },
    texte: { en: 'A special round of “Guess the place” with winter places only: snow, ice and lights. Play alone or with friends.',
      fr: 'Une partie spéciale de « Devine le lieu », avec seulement des lieux d’hiver : la neige, la glace et les lumières. À jouer seul ou avec des amis.',
      ja: '「場所当て」の特別編。雪と氷と光、冬の場所だけで遊べます。ひとりでも、友だちとでも。' },
    deco: { en: 'Swans land on the northern lakes.',
      fr: 'Des cygnes se posent sur les lacs du nord.',
      ja: '北の湖に、ハクチョウが舞い降ります。' },
    savais: { en: 'Whooper swans spend the winter by the lake, where hot springs keep it from freezing.',
      fr: 'Des cygnes chanteurs passent l’hiver au bord du lac, là où des sources chaudes l’empêchent de geler.',
      ja: '温泉で湖が凍らない岸辺で、オオハクチョウが冬を過ごします。' } },
  { j: 9, k: 'telecharger', lieu: 'kegon-falls', pret: true,
    fichier: { apercu: 'noel/origami-{l}-apercu.jpg', url: 'noel/origami-{l}.pdf', nom: 'origami-grue.pdf', forme: 'page', bouton: 'pdf' },
    // le tuto du propriétaire, plié avec ce papier (sa vidéo TikTok, 2 min 19 ; ajouté le 2026-12-02)
    tuto: { tiktok: '7712182918210161942', apercu: 'noel/tuto-grue.jpg', duree: '2:19' },
    cadeau: { en: 'The map’s origami paper', fr: 'Le papier origami de la carte', ja: 'マップ柄の折り紙' },
    texte: { en: 'Two square sheets to print in the map’s colours (waves and hemp leaves), and how to fold the crane in 12 steps, the hardest one shown step by step.',
      fr: 'Deux feuilles carrées à imprimer aux couleurs de la carte (les vagues et les feuilles de chanvre), et le pliage de la grue en 12 étapes, avec la plus difficile expliquée pas à pas.',
      ja: 'マップの色（青海波と麻の葉）の正方形の紙2枚を印刷して、鶴を12の手順で折りましょう。いちばん難しい手順は、ひとつずつ図で説明しています。' },
    deco: { en: 'Paper cranes fly over the map when you zoom in.',
      fr: 'Des grues en papier volent au-dessus de la carte quand on zoome.',
      ja: '近づくと、マップの上を折り鶴が飛びます。' },
    savais: { en: 'In Japan, people fold a thousand cranes (senbazuru) to make a wish: healing, happiness or peace.',
      fr: 'Au Japon, on plie mille grues (senbazuru) pour faire un vœu : guérison, bonheur ou paix.',
      ja: '日本では、願いをこめて千羽の鶴を折ります（千羽鶴）。病気の回復や幸せ、平和を願って。' } },
  { j: 10, k: 'boutique', lieu: 'hirosaki-castle', pret: true, code: 'CALENDRIER10', dernierJour: 10, page: 'products/ink-portrait-japanese-newspaper',
    cadeau: { en: 'Last day for a portrait by Christmas', fr: 'Dernier jour pour un tableau à Noël', ja: 'クリスマスに間に合う最終日' },
    texte: { en: 'Ordered today, your portrait arrives in time for Christmas with home delivery in France; after today, it may come too late. −15% today only (until midnight, Paris time), for the first 10 orders.',
      fr: 'Commandé aujourd’hui, ton tableau arrive à temps pour Noël en livraison à domicile en France ; après, il risque d’arriver trop tard. −15 % aujourd’hui seulement (jusqu’à minuit, heure de Paris), pour les 10 premières commandes.',
      ja: '今日注文すれば、フランス国内の自宅配送でクリスマスに間に合います。本日限り（パリ時間の深夜0時まで）15%オフ、先着10名。' },
    deco: { en: 'Snow lanterns light up near Hirosaki Castle.',
      fr: 'Des lanternes de neige s’allument près du château de Hirosaki.',
      ja: '弘前城のそばに、雪燈籠が灯ります。' },
    savais: { en: 'In February, the castle park glows with lanterns made of snow.',
      fr: 'En février, le parc du château s’illumine de lanternes faites en neige.',
      ja: '2月、弘前城の公園は、雪でできた燈籠の明かりに包まれます。' } },
  { j: 11, k: 'balade', lieu: 'cape-notoro-misaki', pret: true, tenue: 'lunettes',
    cadeau: { en: 'Snowflake glasses', fr: 'Les lunettes flocons', ja: '雪の結晶メガネ' },
    texte: { en: 'Snowflake-shaped glasses for the traveller of the 3D walk.',
      fr: 'Des lunettes en forme de flocons de neige pour le voyageur de la balade 3D.',
      ja: '3D散歩の旅人のための、雪の結晶の形のメガネ。' },
    deco: { en: 'Drift ice arrives along the Sea of Okhotsk.',
      fr: 'La banquise arrive le long de la mer d’Okhotsk.',
      ja: 'オホーツク海に流氷がやってきます。' },
    savais: { en: 'From late January to March, ice from Russia drifts to the coast of Abashiri: the ryūhyō.',
      fr: 'De fin janvier à mars, de la glace venue de Russie dérive jusqu’aux côtes d’Abashiri : c’est le ryūhyō.',
      ja: '1月下旬から3月、ロシアの方から流れてきた氷が網走の海岸まで届きます。流氷です。' } },
  // Yuki-onna est une légende cachée de la carte depuis octobre (legendes.js) : la case la réveille (noel-carte.js)
  { j: 12, k: 'carte', lieu: 'togakushi-shrine', pret: true, special: 'conte',
    cadeau: { en: 'The tale of Yuki-onna', fr: 'Le conte de Yuki-onna', ja: '雪女の物語' },
    texte: { en: 'Yuki-onna, the snow woman, wakes up: a snowstorm now swirls around her, hidden in the mountains of the map. Here is her tale, as Lafcadio Hearn told it in 1904.',
      fr: 'Yuki-onna, la femme des neiges, se réveille : une tempête tourne maintenant autour d’elle, cachée dans les montagnes de la carte. Voici son conte, tel que Lafcadio Hearn l’a raconté en 1904.',
      ja: '雪女が目を覚まし、マップの山に隠れた彼女のまわりに吹雪が渦巻きはじめました。1904年にラフカディオ・ハーン（小泉八雲）が書いた物語をどうぞ。' },
    deco: { en: 'A snowstorm swirls around Yuki-onna.',
      fr: 'Une tempête de neige tourne autour de Yuki-onna.',
      ja: '雪女のまわりに吹雪が渦巻きます。' },
    savais: { en: 'The path to the shrine is lined with cedars planted about 400 years ago.',
      fr: 'L’allée qui mène au sanctuaire est bordée de cèdres plantés il y a environ 400 ans.',
      ja: '神社へ続く参道には、約400年前に植えられた杉並木があります。' } },
  { j: 13, k: 'telecharger', lieu: 'gokayama', pret: true,
    fichier: { apercu: 'noel/fond-gokayama-neige-apercu.jpg', url: 'noel/fond-gokayama-neige.jpg', nom: 'gokayama-sous-la-neige.jpg', forme: 'telephone', bouton: 'fond',
      credit: { auteur: 'Solarisjapan', page: 'https://commons.wikimedia.org/wiki/File:%E4%B8%96%E7%95%8C%E9%81%BA%E7%94%A3%E8%8F%85%E6%B2%BC%E5%90%88%E6%8E%8C%E9%9B%86%E8%90%BD.jpg' } },
    cadeau: { en: 'Wallpaper: Gokayama in the snow', fr: 'Fond d’écran : Gokayama sous la neige', ja: '壁紙：雪の五箇山' },
    texte: { en: 'The real Gokayama: the thatched farmhouses of Suganuma village under deep snow, for your phone.',
      fr: 'Gokayama en vrai : les fermes aux toits de chaume du village de Suganuma sous la neige, pour ton téléphone.',
      ja: '本物の五箇山。深い雪に包まれた菅沼集落の合掌造りを、スマホの壁紙に。' },
    deco: { en: 'Thatched farmhouses under the snow appear at Gokayama and in Hida, their windows lit at night.',
      fr: 'Des fermes au toit de chaume apparaissent sous la neige à Gokayama et à Hida, leurs fenêtres allumées la nuit.',
      ja: '五箇山と飛騨に雪をかぶった合掌造りが現れ、夜は窓に明かりがともります。' },
    savais: { en: 'On December 13, Japan starts preparing the New Year, with the big end-of-year cleaning (susuharai).',
      fr: 'Le 13 décembre, le Japon commence à préparer le Nouvel An, avec le grand ménage de fin d’année (susuharai).',
      ja: '12月13日は「正月事始め」。年末の大掃除（すす払い）など、正月の準備が始まります。' } },
  { j: 14, k: 'carte', lieu: 'kinkaku-ji', pret: true, special: 'kanji',
    cadeau: { en: 'The kanji of the year', fr: 'Le kanji de l’année', ja: '今年の漢字' },
    texte: { en: 'Each December in Kyoto, the head priest of Kiyomizu-dera writes with a giant brush the kanji that sums up the year. The map shows it over Kyoto.',
      fr: 'Chaque mois de décembre à Kyoto, le grand prêtre du temple Kiyomizu-dera écrit au pinceau géant le kanji qui résume l’année. La carte le pose en grand sur Kyoto.',
      ja: '毎年12月、京都の清水寺の貫主が、その年を表す漢字を大きな筆で書きます。マップでは、京都の上に大きく現れます。' },
    deco: { en: 'The kanji of the year appears over Kyoto.',
      fr: 'Le kanji de l’année s’écrit au-dessus de Kyoto.',
      ja: '京都の上に、今年の漢字が現れます。' },
    savais: { en: 'The kanji of 2025 was 熊, the bear, after a year of many bear encounters.',
      fr: 'Le kanji de 2025 était 熊, l’ours, après une année de nombreuses rencontres avec des ours.',
      ja: '2025年の漢字は「熊」。クマの出没が相次いだ年でした。' } },
  { j: 15, k: 'telecharger', lieu: 'izumo-taisha', pret: true,
    fichier: { apercu: 'noel/nengajo-2027-{l}-apercu.jpg', url: 'noel/nengajo-2027-{l}.jpg', nom: 'carte-de-voeux-2027.jpg', forme: 'carte', bouton: 'image' },
    cadeau: { en: 'The 2027 New Year card', fr: 'La carte de vœux 2027', ja: '2027年の年賀状' },
    texte: { en: 'A Japanese-style New Year card (nengajō) for the Year of the Sheep, to print or to send by message.',
      fr: 'Une carte de vœux à la japonaise (nengajō) pour l’année du Mouton, à imprimer ou à envoyer par message.',
      ja: '未年の、日本風の年賀状。印刷しても、メッセージで送っても。' },
    deco: { en: 'New Year cards fly across the map.',
      fr: 'Des cartes de vœux traversent la carte.',
      ja: '年賀状が、マップの上を飛んでいきます。' },
    savais: { en: 'From December 15, the Japanese post takes New Year cards. Posted before the 25th, they all arrive on the morning of January 1.',
      fr: 'Dès le 15 décembre, la poste japonaise prend les cartes de vœux. Postées avant le 25, elles arrivent toutes le matin du 1er janvier.',
      ja: '日本郵便は12月15日から年賀状を受け付けます。25日までに出せば、1月1日の朝にそろって届きます。' } },
  { j: 16, k: 'balade', lieu: 'noboribetsu-hell-valley', pret: true, tenue: 'sac',
    cadeau: { en: 'The sack of gifts', fr: 'Le sac de cadeaux', ja: 'プレゼント袋' },
    texte: { en: 'Santa’s sack, worn on the back instead of the backpack.',
      fr: 'Le sac du Père Noël, à porter sur le dos à la place du sac à dos.',
      ja: 'サンタの袋。リュックの代わりに背負えます。' },
    deco: { en: 'Snow monkeys take a hot bath at Jigokudani.',
      fr: 'Des singes des neiges prennent un bain chaud à Jigokudani.',
      ja: '地獄谷で、スノーモンキーが温泉につかります。' },
    savais: { en: 'In Noboribetsu, statues of oni (demons) guard the hot springs. Here, the demons protect the town.',
      fr: 'À Noboribetsu, des statues de démons (oni) gardent les sources chaudes. Ici, les démons protègent la ville.',
      ja: '登別では、温泉を守る鬼の像があちこちに立っています。ここでは鬼が町の守り神です。' } },
  { j: 17, k: 'boutique', lieu: 'lake-tazawa', pret: true, page: 'products/inkami-gift-card',
    fichier: { apercu: 'noel/bon-cadeau-{l}-apercu.jpg', url: 'noel/bon-cadeau-{l}.pdf', nom: 'bon-cadeau-inkami.pdf', forme: 'page', bouton: 'pdf' },
    cadeau: { en: 'The Inkami gift card', fr: 'Le bon cadeau Inkami', ja: 'インカミのギフト券' },
    texte: { en: 'Too late for delivery? Give an Inkami gift card (€25, €50 or €69): its code arrives by email straight away. Print this card, write the code on it and slip it under the tree. After Christmas, the person picks samurai or geisha and sends a photo.',
      fr: 'Trop tard pour la livraison ? Offre un bon cadeau Inkami (25 €, 50 € ou 69 €) : son code arrive tout de suite par e-mail. Imprime cette carte, écris le code dessus et glisse-la sous le sapin. Après Noël, la personne choisit samouraï ou geisha et envoie sa photo.',
      ja: '配送に間に合わない？インカミのギフト券（25・50・69ユーロ）を贈りましょう。コードはすぐにメールで届きます。このカードを印刷してコードを書き、ツリーの下へ。クリスマスのあと、相手が侍か芸者を選んで写真を送ります。' },
    deco: { en: 'Snow huts (kamakura) light up in the north.',
      fr: 'Des huttes de neige (kamakura) s’allument dans le nord.',
      ja: '北国に、かまくらが灯ります。' },
    savais: { en: 'On the evening of December 31, on the Oga peninsula (Akita), masked demons, the Namahage, visit homes to scold lazy children.',
      fr: 'Le soir du 31 décembre, dans la péninsule d’Oga (Akita), des démons masqués, les Namahage, passent dans les maisons pour gronder les enfants paresseux.',
      ja: '12月31日の夜、秋田の男鹿半島では、面をつけた「なまはげ」が家々をまわり、怠け者の子どもを叱ります。' } },
  { j: 18, k: 'telecharger', lieu: 'saiko-iyashi-no-sato-nenba', pret: true,
    fichier: { apercu: 'noel/etiquettes-{l}-apercu.jpg', url: 'noel/etiquettes-{l}.pdf', nom: 'etiquettes-cadeaux.pdf', forme: 'page', bouton: 'pdf' },
    cadeau: { en: 'Gift tags', fr: 'Les étiquettes cadeaux', ja: 'ギフトタグ' },
    texte: { en: 'Eight tags to print for your gifts, with the characters of the map’s legends (the tanuki, the fox, Yuki-onna…), and how to wrap a gift in cloth, the Japanese way.',
      fr: 'Huit étiquettes à imprimer pour tes cadeaux, avec les personnages des légendes de la carte (le tanuki, le renard, Yuki-onna…), et comment emballer un cadeau dans un tissu, à la japonaise.',
      ja: 'マップの伝説の仲間たち（たぬき、きつね、雪女…）のギフトタグ8枚と、風呂敷で贈り物を包む方法。' },
    deco: { en: 'Gifts pile up under the Christmas trees.',
      fr: 'Des cadeaux s’empilent au pied des sapins.',
      ja: 'クリスマスツリーの下に、プレゼントが積み上がります。' },
    savais: { en: 'In Japan, a gift is often wrapped in a knotted cloth, the furoshiki, which is used again.',
      fr: 'Au Japon, on emballe souvent un cadeau dans un tissu noué, le furoshiki, qui se réutilise.',
      ja: '日本では、贈り物を結んだ布、風呂敷で包むことがよくあります。何度でも使えます。' } },
  { j: 19, k: 'balade', lieu: 'hirayu-waterfall', pret: true, tenue: 'lanterne',
    cadeau: { en: 'The lantern', fr: 'La lanterne', ja: 'ちょうちん' },
    texte: { en: 'A lit paper lantern on a bamboo pole, to hold in the hand like the Tottori umbrella. At night, it lights up everything around you.',
      fr: 'Une lanterne en papier allumée au bout d’une perche de bambou, à tenir à la main comme l’ombrelle de Tottori. La nuit, elle éclaire tout autour de toi.',
      ja: '竹竿の先の、灯りのともった提灯。鳥取の日傘のように手に持てます。夜は、まわりを明るく照らします。' },
    deco: { en: 'The frozen waterfalls light up at night.',
      fr: 'Les cascades gelées s’illuminent la nuit.',
      ja: '夜、凍った滝が光ります。' },
    savais: { en: 'In February, the great frozen Hirayu waterfall is lit up at night for its festival.',
      fr: 'En février, la grande cascade gelée de Hirayu est illuminée la nuit, pendant sa fête.',
      ja: '2月、凍った平湯大滝は「結氷まつり」の夜にライトアップされます。' } },
  { j: 20, k: 'telecharger', lieu: 'ghost-bridge', pret: true,
    fichier: { apercu: 'noel/fond-nuit-de-noel-{l}-apercu.jpg', url: 'noel/fond-nuit-de-noel-{l}.jpg', nom: 'nuit-de-noel-japon.jpg', forme: 'telephone', bouton: 'fond' },
    cadeau: { en: 'Wallpaper: Christmas night over Japan', fr: 'Fond d’écran : la nuit de Noël sur le Japon', ja: '壁紙：クリスマスの夜の日本' },
    texte: { en: 'All of Japan on Christmas night, made with the map: snow in the north, the cities lit up, a garland of lights and falling snowflakes.',
      fr: 'Tout le Japon la nuit de Noël, fait avec la carte : la neige au nord, les villes illuminées, une guirlande lumineuse et des flocons qui tombent.',
      ja: 'マップで作った、クリスマスの夜の日本。北の雪、輝く街、光のガーランド、舞い落ちる雪。' },
    deco: { en: 'All of Japan shines at night: a garland of lights runs along its coasts.',
      fr: 'Tout le Japon brille la nuit : une guirlande lumineuse court le long de ses côtes.',
      ja: '夜、日本じゅうが輝きます。海岸線に、光のガーランドが続きます。' },
    savais: { en: 'In winter the lake freezes, and guided tours walk on the ice to the old bridge.',
      fr: 'L’hiver, le lac gèle, et des visites guidées marchent sur la glace jusqu’au vieux pont.',
      ja: '冬は湖が凍り、ガイドツアーで氷の上を歩いて古い橋まで行けます。' } },
  { j: 21, k: 'boutique', lieu: 'tsuru-no-maihashi-bridge', pret: true, code: 'CALENDRIER21', page: 'products/ink-portrait-japanese-newspaper',
    cadeau: { en: 'Valentine’s Day in advance', fr: 'La Saint-Valentin en avance', ja: 'ひと足早いバレンタイン' },
    texte: { en: 'A code for a second face on the same portrait, free. From January 1 to February 14, for the first 10 orders.',
      fr: 'Un code pour un deuxième visage offert sur le même tableau. Du 1er janvier au 14 février, pour les 10 premières commandes.',
      ja: '同じ作品に、2人目の顔を無料で加えられるコード。1月1日から2月14日まで、先着10名。' },
    deco: { en: 'Two cranes dance near the bridge.', fr: 'Deux grues dansent près du pont.', ja: '橋のそばで、2羽の鶴が舞います。' },
    savais: { en: 'Its name means « the bridge of the dancing cranes ». In Japan the crane, which keeps the same mate all its life, brings luck to couples.',
      fr: 'Son nom veut dire « le pont de la danse des grues ». Au Japon, la grue, qui garde le même compagnon toute sa vie, porte bonheur aux couples.',
      ja: '「鶴の舞橋」という名前です。一生同じ相手と添いとげる鶴は、日本では夫婦円満の縁起物です。' } },
  { j: 22, k: 'carte', lieu: 'the-hells-of-beppu', pret: true, special: 'yuzu',
    cadeau: { en: 'The yuzu bath', fr: 'Le bain de yuzu', ja: 'ゆず湯' },
    texte: { en: 'It is Tōji, the shortest day of the year in Japan. Yuzu float in the map’s hot springs: find them all to win a koban for Bunbuku’s shop.',
      fr: 'C’est Tōji, le jour le plus court de l’année au Japon. Des yuzus flottent dans les onsens de la carte : trouve-les tous pour gagner un koban pour la boutique de Bunbuku.',
      ja: '冬至は、日本で一年でいちばん昼が短い日。マップの温泉にゆずが浮かんでいます。全部見つけて、ぶんぶくの店の小判をもらおう。' },
    deco: { en: 'Yuzu float in the hot springs.', fr: 'Des yuzus flottent dans les onsens.', ja: '温泉に、ゆずが浮かびます。' },
    savais: { en: 'On the winter solstice, the Japanese take a bath with yuzu and eat pumpkin, to get through winter without falling ill.',
      fr: 'Le jour du solstice, les Japonais prennent un bain avec des yuzus et mangent du potiron, pour passer l’hiver sans tomber malade.',
      ja: '冬至の日、日本ではゆず湯に入り、かぼちゃを食べて、冬を元気に乗りきります。' } },
  { j: 23, k: 'telecharger', lieu: 'fujisan-hongu-sengen-taisha', pret: true,
    fichier: { apercu: 'noel/recette-{l}-apercu.jpg', url: 'noel/recette-{l}.pdf', nom: 'gateau-de-noel-japonais.pdf', forme: 'page', bouton: 'pdf' },
    cadeau: { en: 'The Japanese Christmas cake recipe', fr: 'La recette du gâteau de Noël japonais', ja: 'クリスマスケーキのレシピ' },
    texte: { en: 'Japan’s Christmas cake, a sponge with whipped cream and strawberries, as a card to print.',
      fr: 'Le gâteau de Noël du Japon, une génoise avec de la crème fouettée et des fraises, en fiche à imprimer.',
      ja: '日本のクリスマスケーキ。生クリームといちごのスポンジケーキを、印刷できるレシピカードで。' },
    deco: { en: 'At Cape Sōya, Japan’s northern tip, the reindeer get ready for the big night.',
      fr: 'Au cap Sōya, la pointe nord du Japon, les rennes se préparent pour la grande nuit.',
      ja: '日本の最北端、宗谷岬で、トナカイたちが大事な夜の準備をします。' },
    savais: { en: 'On the evening of the 24th, many Japanese families eat fried chicken: a habit born from a 1974 advert.',
      fr: 'Le soir du 24, beaucoup de familles japonaises mangent du poulet frit : une habitude née d’une publicité de 1974.',
      ja: '24日の夜、日本では多くの家庭がフライドチキンを食べます。1974年の広告から始まった習慣です。' } },
  { j: 24, k: 'carte', lieu: 'muro-ji', pret: true, grande: true, special: 'jizo',
    cadeau: { en: 'Christmas night', fr: 'La nuit de Noël', ja: 'クリスマスの夜' },
    texte: { en: 'At night, Santa’s sleigh and his reindeer cross the sky of the map, dropping gifts on the way. Six Jizō statues wait under the snow: give them a straw hat, as in the tale, and they bring you the last gift, the Santa hat that completes the winter outfit of the walk.',
      fr: 'La nuit, le traîneau du Père Noël et ses rennes traversent le ciel de la carte en lâchant des cadeaux. Six statues Jizō attendent sous la neige : pose-leur un chapeau de paille, comme dans le conte, et elles t’apportent le dernier cadeau, le bonnet de Père Noël qui complète la tenue d’hiver de la balade.',
      ja: '夜、サンタのそりとトナカイがマップの空を横切り、プレゼントを落としていきます。雪の中では六体のお地蔵さまが待っています。昔話のように笠をかぶせてあげると、最後のプレゼントが届きます。3D散歩の冬の衣装を完成させる、サンタ帽です。' },
    deco: { en: 'The sleigh crosses the sky of the map.',
      fr: 'Le traîneau traverse le ciel de la carte.',
      ja: 'マップの空を、そりが横切ります。' },
    savais: { en: 'In the tale « Kasa Jizō », a poor old man covers six snowy statues with his straw hats. At night, they bring him what he needs to celebrate the New Year.',
      fr: 'Dans le conte « Kasa Jizō », un vieil homme pauvre couvre six statues enneigées avec ses chapeaux de paille. La nuit, elles viennent lui apporter de quoi fêter le Nouvel An.',
      ja: '昔話「笠地蔵」では、貧しいおじいさんが、雪をかぶった六体のお地蔵さまに笠をかぶせます。その夜、お地蔵さまたちが正月の品を届けにきます。' } },
];

// ---------------------------------------------------------------- Le prénom en katakana (repris de la boutique Inkami)
const PRENOMS = { ema: 'エマ', emma: 'エマ', mathis: 'マティス', matis: 'マティス', matisse: 'マティス', lucas: 'リュカ', lea: 'レア', leo: 'レオ', hugo: 'ユゴー', louis: 'ルイ', chloe: 'クロエ', camille: 'カミーユ', thomas: 'トマ', julie: 'ジュリー', marie: 'マリー', paul: 'ポール', sarah: 'サラ', sara: 'サラ', nathan: 'ナタン', alice: 'アリス', antoine: 'アントワーヌ', jules: 'ジュール', manon: 'マノン', ines: 'イネス', tom: 'トム', noah: 'ノア', gabriel: 'ガブリエル', adam: 'アダム', raphael: 'ラファエル', arthur: 'アルチュール', john: 'ジョン', sophie: 'ソフィー', laura: 'ローラ', anna: 'アンナ', david: 'ダヴィッド', nicolas: 'ニコラ', pierre: 'ピエール', jean: 'ジャン', clara: 'クララ', zoe: 'ゾエ', lina: 'リナ', mia: 'ミア', sam: 'サム', emily: 'エミリー', james: 'ジェームズ', louise: 'ルイーズ' };
const RANGEES = { k: 'カキクケコ', g: 'ガギグゲゴ', s: 'サシスセソ', z: 'ザジズゼゾ', n: 'ナニヌネノ', h: 'ハヒフヘホ', b: 'バビブベボ', p: 'パピプペポ', m: 'マミムメモ', r: 'ラリルレロ', l: 'ラリルレロ', y: 'ヤイユエヨ', t: ['タ', 'ティ', 'トゥ', 'テ', 'ト'], d: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド'], f: ['ファ', 'フィ', 'フ', 'フェ', 'フォ'], v: ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ'], j: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'], w: ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ'], c: ['シャ', 'シ', 'シュ', 'シェ', 'ショ'] };
const FINALES = { k: 'ク', g: 'グ', s: 'ス', z: 'ズ', n: 'ン', b: 'ブ', p: 'プ', m: 'ム', r: 'ル', l: 'ル', t: 'ト', d: 'ド', f: 'フ', v: 'ヴ', j: 'ジュ', c: 'シュ' };
export function enKatakana(brut) {
  const n = String(brut).trim();
  if (!n) return '';
  if (/[぀-ヿ㐀-鿿]/.test(n)) return n;
  let s = n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const connu = PRENOMS[s.replace(/[^a-z]/g, '')];
  if (connu) return connu;
  s = s.replace(/[^a-z]/g, '').replace(/eau|au/g, 'o').replace(/ou/g, 'u').replace(/ai|ei/g, 'e').replace(/ch|sh/g, 'C').replace(/ph/g, 'f')
    .replace(/th/g, 't').replace(/qu|q/g, 'k').replace(/x/g, 'ks').replace(/c(?=[ei])/g, 's').replace(/c/g, 'k').replace(/C/g, 'c')
    .replace(/y(?![aeou])/g, 'i').replace(/(.)\1/g, '$1').replace(/e$/, '');
  const V = 'aiueo';
  let r = '';
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = s[i + 1];
    if (V.includes(a)) { r += 'アイウエオ'[V.indexOf(a)]; continue; }
    if (b && V.includes(b) && RANGEES[a]) { r += RANGEES[a][V.indexOf(b)]; i++; continue; }
    if (FINALES[a]) r += FINALES[a];
  }
  return r;
}
const PETITES = new Set('ァィゥェォャュョッヮ');
const taillePinceau = (k, max, place) => Math.min(max, Math.floor(place / Math.max(1, [...k].length)));
// le fond d'écran du prénom (1170 × 2532) : la colonne de katakana tient dans 1300 px, centrée à 58 % de la hauteur
const FOND_L = 1170, FOND_H = 2532, FOND_COLONNE = 1300, FOND_CENTRE = 0.58;
const tailleFond = (k) => taillePinceau(k, 300, FOND_COLONNE);

// ---------------------------------------------------------------- La mémoire
function lire(cle, defaut) {
  try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; }
}
function garder(cle, valeur) {
  try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* pas grave */ }
}
const creer = (balise, classe, texte) => {
  const el = document.createElement(balise);
  if (classe) el.className = classe;
  if (texte != null) el.textContent = texte;
  return el;
};

/**
 * outils (app.js) : { langue(), afficherMessage, lieux(), allerAuLieu(l), enLangue, fermerPanneau (celui du
 * calendrier), estDev(), config (CONFIG.noel) }. Renvoie { allumer(), eteindre(), majLangue(), remplirPanneau() }.
 */
export function brancherNoel(outils) {
  const { langue, afficherMessage, lieux, allerAuLieu, enLangue, fermerPanneau, estDev, config, musique, jouerNoel, map, maplibregl, reperes, modeles3d,
    ambiance, choisirOiseaux } = outils;
  const typo = (s) => (langue() === 'fr' ? typoFr(s) : s);
  const tx = (cle, ...args) => {
    const v = TEXTES[langue()]?.[cle] ?? TEXTES.en[cle];
    return typo(typeof v === 'function' ? v(...args) : v);
  };
  const enL = (o) => typo(o?.[langue()] || o?.en || '');
  const bouton = document.getElementById('btn-noel');
  const panneau = document.getElementById('panneau-noel');
  const sansMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let allume = false;
  let simule = null; // mode développeur : le jour simulé (1 à 24), sinon null
  let choisie = null; // la case montrée sous les portes
  let prenom = lire(MEMOIRE_PRENOM, '') || '';
  let surCarte = null; // les cadeaux posés sur la carte (noel-carte.js)

  /** Le jour du calendrier chez le visiteur : 0 avant le 1er décembre, 1 à 24, 25 ensuite (tout est ouvert). */
  function jourReel() {
    const [a, m, j] = config.debut.split('-').map(Number);
    const maintenant = new Date();
    const aujourdhui = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
    const n = Math.round((aujourdhui - new Date(a, m - 1, j)) / 86400000) + 1;
    return Math.max(0, Math.min(25, n));
  }
  /** En mode développeur avant le 1er décembre, le calendrier se voit comme le 24 (tout s'ouvre) ; sinon le vrai jour. */
  function jour() {
    if (estDev() && simule) return simule;
    if (estDev() && jourReel() === 0) return 24; // avant décembre, le propriétaire voit tout, la carte aussi
    return jourReel();
  }
  const estSimule = () => estDev() && (!!simule || jourReel() === 0);
  const cleMemoire = () => (estDev() && simule ? MEMOIRE_ESSAI : MEMOIRE);
  const ouvertes = () => new Set(lire(cleMemoire(), []).filter((j) => j >= 1 && j <= 24));
  function marquerOuverte(j) {
    const o = ouvertes();
    o.add(j);
    garder(cleMemoire(), [...o].sort((a, b) => a - b));
    majPoint();
  }

  /** Le point rouge du bouton : la case du jour n'est pas encore ouverte. */
  function majPoint() {
    const j = jour();
    surCarte?.maj(j); // les cadeaux de la carte suivent le jour (minuit, jour simulé)
    bouton.classList.toggle('a-ouvrir', j >= 1 && j <= 24 && !ouvertes().has(j));
  }

  // ---- La feuille de style, avant de rien montrer
  let feuille = null;
  function chargerFeuille() {
    feuille ??= new Promise((ok) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'noel.css';
      l.onload = l.onerror = ok;
      document.head.append(l);
    });
    return feuille;
  }

  // ---------------------------------------------------------------- Le panneau
  function remplirPanneau() {
    if (estDev() && !simule && jourReel() === 0) simule = 24; // avant décembre, le propriétaire voit tout
    const j = jour();
    const o = ouvertes();
    panneau.innerHTML = '';
    const tete = creer('div', 'noel-tete');
    tete.innerHTML = `${ICONE_CADEAU}<div><p class="hasard-titre">${echapper(tx('titre'))}</p><p class="noel-sous">${echapper(tx('sousTitre'))}</p></div>`;
    panneau.append(tete);
    if (j === 0) panneau.append(creer('p', 'legendes-info', tx('avant')));

    const portes = creer('div', 'noel-portes');
    for (const c of CASES) {
      const b = creer('button', 'porte');
      b.type = 'button';
      b.dataset.j = c.j;
      b.dataset.k = c.k;
      if (c.grande) b.classList.add('grande');
      const fermee = c.j > j;
      const ouverte = o.has(c.j) && !fermee;
      if (fermee) { b.classList.add('a-cle'); b.setAttribute('aria-disabled', 'true'); }
      if (ouverte) b.classList.add('ouverte');
      if (c.j === j && !ouverte) b.classList.add('du-jour');
      if (choisie === c.j && ouverte) b.classList.add('choisie');
      b.setAttribute('aria-label', fermee ? tx('fermee', c.j) : ouverte ? tx('voir', c.j, enL(c.cadeau)) : tx('ouvrir', c.j));
      b.innerHTML = `<span class="dedans"><span class="num-petit">${c.j}</span>${svg(ICONES[c.k])}</span>
        <span class="battant"><span class="num">${c.j}</span></span>`;
      b.addEventListener('click', () => {
        if (c.j > jour()) { afficherMessage(tx('pasEncore', c.j)); return; }
        const deja = ouvertes().has(c.j);
        if (!deja) {
          marquerOuverte(c.j);
          if (!estSimule()) compterEvenement('avent-case-ouverte'); // GoatCounter (compteur.js) : une case ouverte, une fois par appareil
        }
        choisie = c.j;
        if (!deja && !sansMouvement) {
          b.classList.add('ouverte'); // le battant pivote, puis la case s'affiche dessous
          setTimeout(() => { remplirPanneau(); montrerCase(); }, 550);
        } else { remplirPanneau(); montrerCase(); }
      });
      portes.append(b);
    }
    panneau.append(portes);

    if (estDev()) {
      const dev = creer('div', 'noel-dev');
      dev.innerHTML = `<label for="noel-jour">${echapper(tx('devJour'))} <output id="noel-jour-dit">${echapper(tx('date', j || 1))}</output></label>
        <input type="range" id="noel-jour" min="1" max="24" value="${j >= 1 && j <= 24 ? j : 24}">
        <p>${echapper(tx('devNote'))}</p>`;
      const r = dev.querySelector('input');
      r.addEventListener('input', () => { simule = Number(r.value); dev.querySelector('output').textContent = tx('date', simule); });
      r.addEventListener('change', () => { choisie = null; remplirPanneau(); majPoint(); });
      const refermer = creer('button', 'btn-secondaire', tx('devRefermer'));
      refermer.type = 'button';
      refermer.addEventListener('click', () => { garder(cleMemoire(), []); choisie = null; remplirPanneau(); majPoint(); });
      dev.append(refermer);
      panneau.append(dev);
    }

    const c = CASES.find((x) => x.j === choisie);
    if (c && o.has(c.j) && c.j <= j) panneau.append(ficheCase(c));
  }

  function montrerCase() {
    panneau.querySelector('.noel-case')?.scrollIntoView({ behavior: sansMouvement ? 'auto' : 'smooth', block: 'nearest' });
  }

  /** Le contenu d'une case ouverte : le cadeau, le lieu, la décoration, le « Le savais-tu ? ». */
  function ficheCase(c) {
    const s = creer('section', 'noel-case');
    s.dataset.k = c.k;
    s.innerHTML = `<p class="noel-date">${echapper(tx('date', c.j))}</p>
      <h3>${echapper(enL(c.cadeau))}</h3>
      <span class="noel-sorte">${svg(ICONES[c.k])}${echapper(tx('sortes')[c.k])}</span>
      <p>${echapper(enL(c.texte))}</p>`;
    if (c.special === 'prenom') s.append(blocPrenom());
    if (c.special === 'musique' && musique) s.append(blocMusique());
    if (c.special === 'jeu' && jouerNoel) s.append(blocJeu());
    if (c.special === 'conte') s.append(blocConte());
    if (c.special === 'kanji') s.append(blocKanji());
    if (c.special === 'yuzu' || c.special === 'jizo') s.append(blocProgres(c.special));
    if (c.tenue) s.append(blocBalade(c));
    if (c.fichier) s.append(blocFichier(c.fichier));
    if (c.tuto) s.append(blocTuto(c.tuto));
    if (c.code || c.page) s.append(blocBoutique(c));
    if (!c.pret && estDev()) s.append(creer('p', 'noel-preparation', tx('enPreparation')));

    const l = lieux().find((x) => x.id === c.lieu);
    if (l) {
      const b = creer('div', 'noel-bloc');
      b.append(creer('span', 'noel-etiquette', tx('lieu')), creer('span', 'noel-lieu', enLangue(l.nom)));
      const aller = creer('button', 'noel-aller', tx('allerLieu'));
      aller.type = 'button';
      aller.addEventListener('click', () => { fermerPanneau(); allerAuLieu(l); });
      b.append(aller);
      s.append(b);
    }
    const d = creer('div', 'noel-bloc');
    d.append(creer('span', 'noel-etiquette', tx('surCarte')), creer('span', null, enL(c.deco)));
    const f = creer('div', 'noel-bloc');
    f.append(creer('span', 'noel-etiquette', tx('savais')), creer('span', null, enL(c.savais)));
    s.append(d, f);
    return s;
  }

  // ---- Case 12 : le conte de Yuki-onna, et sa cachette sur la carte (la tempête tourne autour d'elle)
  function blocConte() {
    const div = creer('div', 'noel-conte');
    div.innerHTML = `<div class="noel-conte-dessin" aria-hidden="true">${DESSINS.yukionna}</div>`;
    for (const p of CONTE_YUKIONNA[langue()] || CONTE_YUKIONNA.en) div.append(creer('p', null, typo(p)));
    const b = creer('button', 'btn-secondaire noel-voir', tx('voirYukionna'));
    b.type = 'button';
    b.addEventListener('click', () => { fermerPanneau(); surCarte?.allerYukionna(); });
    div.append(b);
    return div;
  }
  // ---- Case 14 : le kanji de l'année, et la feuille au-dessus de Kyoto
  function blocKanji() {
    const div = creer('div', 'noel-kanji-case');
    const { k, annee } = surCarte?.etat().kanji || { k: '熊', annee: 2025 };
    div.innerHTML = `<span class="nz-feuille"><span class="nz-titre-kanji">今年の漢字</span><b class="nz-kanji">${echapper(k)}</b><i class="nz-annee">${annee}</i></span>`;
    const b = creer('button', 'btn-secondaire noel-voir', tx('voirKanji'));
    b.type = 'button';
    b.addEventListener('click', () => { fermerPanneau(); surCarte?.allerKanji(); });
    div.append(b);
    return div;
  }
  // ---- Cases 22 et 24 : où en est la chasse (les yuzus des onsens, les chapeaux des Jizō) ; le 24, « Voir les six Jizō »
  function blocProgres(quoi) {
    const e = surCarte?.etat();
    const p = creer('p', 'noel-progres');
    if (e) p.textContent = quoi === 'yuzu' ? tx('yuzuProgres', e.yuzus, e.onsens) : tx('jizoProgres', e.chapeaux);
    if (quoi !== 'jizo' || !surCarte) return p;
    const div = creer('div', 'noel-jizo-case');
    const b = creer('button', 'btn-secondaire noel-voir', tx('voirJizo'));
    b.type = 'button';
    b.addEventListener('click', () => { fermerPanneau(); surCarte?.allerJizo(); });
    div.append(p, b);
    return div;
  }

  // ---- Les cases de la balade (5, 11, 16, 19) : la pièce d'hiver du voyageur de la balade 3D. Ouvrir la case la donne
  //      (localStorage.noelTenue, lu par la balade : tenues.js) ; pas un jour simulé (mode développeur : la balade les a toutes).
  //      Le bouton mène à la fête de la neige d'Iiyama, toujours en hiver ; la balade annonce la pièce à l'arrivée.
  function blocBalade(c) {
    const simule = estSimule();
    if (!simule) {
      const t = new Set(lire(MEMOIRE_TENUE, []));
      if (!t.has(c.tenue)) { t.add(c.tenue); garder(MEMOIRE_TENUE, [...t]); }
    }
    const div = creer('div', 'noel-balade');
    const a = creer('a', 'btn-lancer');
    a.href = `balade/?lieu=iiyama&langue=${langue()}`;
    a.innerHTML = `${svg(ICONES.balade)}<span>${echapper(tx('baladeEssayer'))}</span>`;
    div.append(a, creer('p', 'noel-note', tx(simule ? 'baladeSimule' : 'baladeDonnee')));
    return div;
  }

  // ---- Case 8 : la manche de Noël du jeu « Devine le lieu » (jeu.js, lancer({ noel: true }))
  function blocJeu() {
    const b = creer('button', 'btn-lancer noel-jouer', tx('jouerNoel'));
    b.type = 'button';
    b.addEventListener('click', () => { fermerPanneau(); jouerNoel(); });
    return b;
  }

  // ---- Case 1 : le prénom en japonais, sur un fond d'écran
  function blocPrenom() {
    const div = creer('div', 'noel-prenom');
    const k = enKatakana(prenom) || 'エマ';
    div.innerHTML = `<div class="noel-champ"><label for="noel-prenom">${echapper(tx('prenom'))}</label>
        <input id="noel-prenom" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="${echapper(prenom)}" placeholder="Emma">
        <small>${echapper(tx('prenomAide'))}</small></div>
      <div class="noel-telephone" aria-hidden="true"><div class="noel-papier">
        <span class="noel-kata">${echapper(k)}</span>
        <span class="noel-latin">${echapper(prenom.trim() || 'Emma')}</span>
        <img class="noel-sceau" src="noel/sceau-inkami.png" alt=""><span class="noel-adresse">INKAMI.ART</span></div></div>`;
    // l'aperçu est le fond d'écran en petit : mêmes tailles et mêmes places, en proportion (rien ne déborde)
    const placer = (kk) => {
      const n = [...kk].length, t = tailleFond(kk), kata = div.querySelector('.noel-kata');
      kata.style.fontSize = `${(t * 100) / FOND_L}cqw`;
      kata.style.top = `${((FOND_H * FOND_CENTRE - (n * t) / 2) * 100) / FOND_H}%`;
      const latin = div.querySelector('.noel-latin');
      latin.style.top = `${((FOND_H * FOND_CENTRE + ((n + 1) * t) / 2 + 40) * 100) / FOND_H}%`;
      // un très long nom se resserre, comme sur l'image (une mesure à chaque lettre tapée, pas à chaque image)
      requestAnimationFrame(() => {
        latin.style.transform = 'translateY(-50%)';
        const r = latin.clientWidth / (latin.scrollWidth || 1);
        if (r < 1) latin.style.transform += ` scaleX(${r.toFixed(3)})`;
      });
    };
    placer(k);
    const champ = div.querySelector('input');
    champ.addEventListener('input', () => {
      prenom = champ.value;
      garder(MEMOIRE_PRENOM, prenom);
      const kk = enKatakana(prenom) || 'エマ';
      div.querySelector('.noel-kata').textContent = kk;
      div.querySelector('.noel-latin').textContent = prenom.trim() || 'Emma';
      placer(kk);
      fichier = null;
    });
    let fichier = null;
    const b = creer('button', 'btn-lancer', tx('fondTelecharger'));
    b.type = 'button';
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        fichier ??= await fondPrenom(prenom.trim() || 'Emma');
        if (!(await partagerFichier(fichier, tx('fondTexte')))) telecharger(fichier);
      } catch (e) {
        console.warn('Fond d’écran impossible', e);
      } finally { b.disabled = false; }
    });
    div.append(b);
    return div;
  }

  /** Le fond d'écran du prénom : 1170 × 2532 (un téléphone), papier washi (noel/washi.jpg), katakana au pinceau, sceau Inkami. */
  async function fondPrenom(nom) {
    const k = enKatakana(nom) || 'エマ';
    const L = FOND_L, H = FOND_H;
    await document.fonts.load(`200px ${POLICE_PINCEAU}`, k);
    const [washi, sceau] = await Promise.all([chargerImage('noel/washi.jpg'), chargerImage('noel/sceau-inkami.png')]);
    const can = document.createElement('canvas');
    can.width = L; can.height = H;
    const c = can.getContext('2d');
    // le papier washi (fibres de kōzo, bords un peu plus sombres), fabriqué à la taille de l'image
    c.drawImage(washi, 0, 0, L, H);

    // les katakana, en colonne, dans le bas des deux tiers (le haut reste à l'heure de l'écran verrouillé)
    const signes = [...k];
    const t = tailleFond(k);
    c.fillStyle = '#15100e';
    c.font = `${t}px ${POLICE_PINCEAU}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const y0 = H * FOND_CENTRE - ((signes.length - 1) * t) / 2;
    signes.forEach((s, i) => {
      c.save();
      c.translate(L / 2, y0 + i * t);
      if (s === 'ー') c.rotate(Math.PI / 2); // le trait d'allongement se met debout dans une colonne
      if (PETITES.has(s)) c.translate(t * 0.12, -t * 0.12); // les petits kana vont en haut à droite de leur case
      c.fillText(s, 0, 0);
      c.restore();
    });
    // le prénom en lettres, le sceau, l'adresse
    c.font = '600 44px "Noto Sans", sans-serif';
    if ('letterSpacing' in c) c.letterSpacing = '14px';
    const lettres = nom.toUpperCase(), large = c.measureText(lettres).width; // un très long prénom se resserre
    c.save();
    c.translate(L / 2, y0 + signes.length * t + 40);
    if (large > L - 240) c.scale((L - 240) / large, 1);
    c.fillText(lettres, 0, 0);
    c.restore();
    if ('letterSpacing' in c) c.letterSpacing = '5px';
    c.font = '600 26px "Noto Sans", sans-serif';
    c.globalAlpha = 0.6;
    c.textAlign = 'left';
    c.fillText('INKAMI.ART', 96, H - 120);
    c.globalAlpha = 1;
    c.save();
    c.translate(L - 170, H - 170);
    c.rotate(-0.07);
    const ls = 140, hs = (sceau.naturalHeight / sceau.naturalWidth) * ls;
    c.drawImage(sceau, -ls / 2, -hs / 2, ls, hs);
    c.restore();
    const blob = await new Promise((ok) => can.toBlob(ok, 'image/png'));
    const nomFichier = `prenom-japonais-${nom.normalize('NFD').replace(/[^\w-]/g, '').toLowerCase() || 'noel'}.png`;
    return new File([blob], nomFichier, { type: 'image/png' });
  }

  // ---- Case 2 : la musique de Noël. Ouvrir la case l'ajoute au lecteur (style « Noël ») ; le bouton la joue ou la met
  //      en pause. La liste des morceaux est lue dès que la case se montre : l'iPhone ne joue un son que pendant l'appui.
  function blocMusique() {
    musique.debloquer('noel');
    musique.precharger();
    const div = creer('div', 'noel-musique');
    const b = creer('button', 'btn-lancer');
    b.type = 'button';
    b.addEventListener('click', () => musique.ecouter('noel'));
    div.append(b, creer('p', null, tx('musiqueLecteur')));
    majBoutonMusique(b);
    return div;
  }
  function majBoutonMusique(b = panneau.querySelector('.noel-musique .btn-lancer')) {
    if (!b) return;
    const j = musique.joue('noel');
    b.innerHTML = `${j ? PAUSE : LECTURE}<span>${echapper(tx(j ? 'pause' : 'ecouter'))}</span>`;
  }
  document.addEventListener('musique-etat', () => majBoutonMusique());

  // ---- Les cadeaux à télécharger : un aperçu et le bouton (fabriqués une fois : scratchpad/noel/fabriquer.py,
  //      fond_noel.py, fond_fuji.py de la session du 2026-11-10). {l} : la langue du visiteur (fr, en, ja).
  // ---- Case 9 : le tuto vidéo de la grue (le propriétaire, 2026-12-02 : « Rajoute le tuto sur la page de la case 9 »).
  //      D'abord l'image de la vidéo (rien n'est demandé à TikTok) ; un appui met à sa place le lecteur de TikTok, comme
  //      la vidéo d'un lieu dans sa fiche (app.js, lancerVideo). La musique de la carte se tait pendant ce temps, et le
  //      lecteur s'arrête quand le calendrier se ferme (sinon le son continuerait, panneau caché).
  function blocTuto(v) {
    const div = creer('div', 'noel-bloc noel-tuto');
    const cadre = creer('div', 'noel-tuto-cadre');
    const b = creer('button', 'noel-tuto-lancer');
    b.type = 'button';
    b.innerHTML = `<img src="${v.apercu}" alt="" loading="lazy"><span class="noel-tuto-jouer">${LECTURE}<span>${echapper(tx('tutoRegarder'))} · ${echapper(v.duree)}</span></span>`;
    const arreter = () => {
      if (!cadre.querySelector('iframe')) return;
      cadre.replaceChildren(b);
      musique?.retrait('noel', false);
    };
    const guet = new MutationObserver(() => {
      if (panneau.hidden || !div.isConnected) arreter();
      if (!div.isConnected) { musique?.retrait('noel', false); guet.disconnect(); }
    });
    b.addEventListener('click', () => {
      cadre.innerHTML = `<iframe src="https://www.tiktok.com/player/v1/${v.tiktok}?autoplay=1&music_info=1&description=0&rel=0" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" title="TikTok"></iframe>`;
      musique?.retrait('noel', true);
      guet.observe(panneau, { attributes: true, attributeFilter: ['hidden'], childList: true });
    });
    cadre.append(b);
    const a = creer('a', 'noel-aller', tx('tutoTiktok'));
    a.href = `${CONFIG.tiktokProfil}/video/${v.tiktok}`;
    a.target = '_blank';
    a.rel = 'noopener';
    div.append(creer('span', 'noel-etiquette', tx('tutoTitre')), cadre, a);
    return div;
  }

  function blocFichier(f) {
    const l = ['fr', 'en', 'ja'].includes(langue()) ? langue() : 'en';
    const en = (s) => s.replace('{l}', l);
    const div = creer('div', `noel-fichier forme-${f.forme}`);
    div.innerHTML = `<img src="${en(f.apercu)}" alt="" loading="lazy">`;
    if (f.bouton === 'pdf') {
      // un PDF : un vrai lien de téléchargement, que le navigateur prend en charge lui-même (le 2026-11-22, le calendrier en
      // photos, 11 Mo, ne se téléchargeait plus : il fallait le charger en entier avant le menu de partage du téléphone,
      // et le téléphone refusait ce menu après un chargement trop long)
      const a = creer('a', 'btn-lancer', tx('pdfTelecharger'));
      a.href = en(f.url);
      a.download = f.nom;
      div.append(a);
      return div;
    }
    const b = creer('button', 'btn-lancer', tx(f.bouton === 'fond' ? 'fondTelecharger' : 'imageTelecharger'));
    b.type = 'button';
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const r = await fetch(en(f.url));
        if (!r.ok) throw new Error(r.status);
        const blob = await r.blob();
        const fichier = new File([blob], f.nom, { type: blob.type || 'application/octet-stream' });
        if (!(await partagerFichier(fichier, tx(f.bouton === 'fond' ? 'fondTexte' : 'partageTexte')))) telecharger(fichier);
      } catch (e) {
        console.warn('Téléchargement impossible', e);
      } finally { b.disabled = false; }
    });
    div.append(b);
    if (f.credit) div.append(blocCredit(f.credit, l));
    return div;
  }

  // Le crédit d'une photo libre (Wikimedia Commons, CC BY-SA 4.0) : l'auteur, la licence, et le fond d'écran recadré
  // partagé sous la même licence (ce que la licence demande).
  function blocCredit(c, l) {
    const p = creer('p', 'noel-credit');
    const lien = (texte, href) => {
      const a = creer('a', '', texte);
      a.href = href; a.target = '_blank'; a.rel = 'noopener';
      return a;
    };
    p.append(tx('creditPhoto'), lien(c.auteur, c.page), tx('creditSource'),
      lien('CC BY-SA 4.0', `https://creativecommons.org/licenses/by-sa/4.0/deed.${l}`), tx('creditSuite'));
    return p;
  }

  // ---- Les cases de la boutique Inkami : le code (s'il y en a un) et le lien vers la page de la boutique (c.page), dans la langue
  //      du visiteur quand la boutique la publie (CONFIG.boutique, comme le lien « Mes tableaux »)
  function lienBoutique(c) {
    const b = CONFIG.boutique, l = langue();
    const url = new URL(`${b.langues?.[l] ? `${b.langues[l]}/` : ''}${c.page || ''}`, b.adresse);
    url.search = new URLSearchParams({ utm_source: 'map', utm_medium: 'calendrier', utm_campaign: 'noel2026', utm_content: `case${c.j}` });
    return url.href;
  }
  function blocBoutique(c) {
    const div = creer('div', 'noel-code');
    if (c.code) {
      const code = creer('span', 'noel-code-texte', c.code);
      const copier = creer('button', 'btn-secondaire', tx('copier'));
      copier.type = 'button';
      copier.addEventListener('click', () => {
        navigator.clipboard?.writeText(c.code).then(() => afficherMessage(tx('copie')), () => {});
      });
      const p = creer('p', 'noel-code-ligne');
      p.append(creer('span', 'noel-etiquette', tx('code')), code, copier);
      div.append(p);
    }
    const lien = creer('a', 'btn-lancer noel-boutique', tx('boutiqueAller'));
    lien.href = lienBoutique(c);
    lien.target = '_blank';
    lien.rel = 'noopener';
    div.append(lien);
    if (c.code && !c.pret && estDev()) div.append(creer('p', 'noel-preparation', tx('codeAFaire')));
    if (c.dernierJour && jour() > c.dernierJour) div.append(creer('p', 'noel-code-fini', tx('codeFini', c.dernierJour)));
    return div;
  }

  // ---------------------------------------------------------------- Allumer, éteindre
  async function allumer() {
    if (allume) return;
    allume = true;
    await chargerFeuille();
    if (!allume) return;
    document.body.classList.add('noel');
    bouton.hidden = false;
    majLangue();
    if (map && !surCarte) {
      import('./noel-carte.js').then(({ brancherNoelCarte }) => {
        if (!allume || surCarte) return;
        surCarte = brancherNoelCarte(map, maplibregl, { reperes, tx, enL, langue, afficherMessage, lieux, estSimule, config, modeles3d,
          ambiance, choisirOiseaux });
        surCarte.maj(jour());
      }).catch((e) => console.warn('Noël sur la carte indisponible', e));
    }
  }

  function eteindre() {
    if (!allume) return;
    allume = false;
    document.body.classList.remove('noel');
    fermerPanneau();
    bouton.hidden = true;
    simule = null;
    surCarte?.eteindre();
    surCarte = null;
  }

  function majLangue() {
    document.getElementById('txt-noel').textContent = tx('bouton');
    bouton.title = tx('titre');
    majPoint();
    if (!panneau.hidden) remplirPanneau();
  }

  return { allumer, eteindre, majLangue, remplirPanneau, majPoint, actif: () => allume };
}
