// ================================================================
//  Le live « Visa for Japan » : ce que Bunbuku comprend et ce qu'il répond (2026-12-12).
//  Tout est écrit d'avance : pas d'IA, pas de clé, rien ne part sur internet, et aucune mauvaise surprise à l'écran.
//  - THEMES : les mots qu'il reconnaît (anglais, français, quelques mots japonais, emojis), ses répliques (en, fr), les
//    lieux de la carte où il envoie. « non: true » : il refuse (le spectateur peut réessayer, et la 2e fois passe).
//  - une réplique écrite [texte, lieu] ne va qu'avec ce lieu ;
//  - repondre(texte, …) choisit : un lieu nommé (« Himeji »), une préfecture (« Nara »), sinon le thème, sinon au hasard.
//    Il répond en français à qui écrit en français, en anglais aux autres.
//  Pour ajouter un thème : copier un bloc. mots : séparés par des espaces ; « _ » = espace dans une expression ;
//  « * » à la fin = tous les mots qui commencent ainsi. Ni accents ni majuscules.
// ================================================================
import { prefectureDans, prefectureApprochee, proches } from '/live-origine.js';
import { PREFECTURES } from '/regions.js';
import { MISSIONS, CATEGORIES, JAMAIS } from './missions.js';

const INARI = ['yutoku-inari-jinja', 'motonosumi-shrine', 'tenkai-inari-shrine', 'jintoku-inari-shrine', 'nakatsukasa-magotaro-inari-shrine', 'fukutoku-inari-shrine', 'inariyama-shrine', 'takayama-inari-shrine', 'inari-shrine'];
const BAINS = ['the-hells-of-beppu', 'hotel-iya-onsen', 'dogo-onsen-annex-asuka-no-yu', 'hokkawa-onsen', 'fukiage-open-air-onsen', 'noboribetsu-hell-valley', 'lake-kussharo'];
const CHATEAUX = ['himeji-castle', 'matsue-castle', 'hirosaki-castle', 'nagoya-castle', 'kokura-castle', 'takeda-castle', 'gujo-hachiman-castle', 'shuri-castle', 'taiyo-park', 'kamioka-castle', 'izushi-castle-ruins', 'naegi-castle-ruins'];
const CACHES = ['ryusho-falls', 'hakuryu-lake', 'aogashima', 'takasumi-shrine', 'komadome-waterfall', 'mioya-shrine', 'kaijin-shrine', 'kuguri-rock', 'sannobohiyoshi-shrine'];

export const THEMES = [
  // ================ D'abord les refus (ils passent avant les autres)
  { id: 'voler', non: true, poids: 4, mots: 'steal rob thief burgle voler_un voler_une voler_le voler_la voler_des voler_les cambrioler pickpocket',
    en: ['You wrote “steal”. On an official form. With your name on it.'],
    fr: ['Tu as écrit « voler ». Sur un formulaire officiel. Avec ton nom dessus.'] },
  { id: 'mangertanuki', non: true, poids: 5, mots: 'eat_you eat_tanuki eat_bunbuku te_manger manger_bunbuku manger_un_tanuki tanuki_soup',
    en: ['You want to eat me. I appreciate the honesty. No.'],
    fr: ['Tu veux me manger. J’apprécie la franchise. C’est non.'] },
  { id: 'ventre', non: true, poids: 3, mots: 'fat ugly chubby gros grosse moche laid obese ridiculous ridicule stupid bete idiot',
    en: ['The belly is official equipment. Remarks go to window number four. There is no window number four.'],
    fr: ['Le ventre fait partie de l’uniforme. Les remarques, c’est au guichet quatre. Il n’y a pas de guichet quatre.'] },
  { id: 'burger', non: true, poids: 3, mots: 'burger burgers mcdonalds mcdo macdo kfc pizza kebab tacos hotdog fries frites starbucks 🍔 🍕 🌮',
    en: ['You cross the world for fast food. Go back in line, think, and write something with rice in it.'],
    fr: ['Tu traverses le monde pour un fast-food. Retourne dans la file, réfléchis, et écris quelque chose avec du riz dedans.'] },
  { id: 'ours', non: true, poids: 3, mots: 'bear bears ours grizzly 🐻',
    en: ['You want to meet a bear. The bear also wants to meet you. That is the problem.'],
    fr: ['Tu veux rencontrer un ours. L’ours aussi veut te rencontrer. C’est ça, le problème.'] },
  { id: 'donne', non: true, poids: 3, mots: 'robux vbucks free_money give_me_money give_me_gift donne_moi_de_l_argent des_sous_gratuits iphone paypal',
    en: ['This counter gives stamps. Only stamps. One at a time, and not to everybody.'],
    fr: ['Ce guichet donne des tampons. Seulement des tampons. Un à la fois, et pas à tout le monde.'] },
  { id: 'pipi', non: true, poids: 3, mots: 'poop pee fart caca pipi prout 💩',
    en: ['I have stamped forms for forty years. I have never been so tired.'],
    fr: ['Je tamponne des formulaires depuis quarante ans. Je n’ai jamais été aussi fatigué.'] },
  { id: 'ailleurs', non: true, poids: 3, mots: 'korea seoul kpop k_pop coree china chine beijing pekin thailand thailande bali 🇰🇷 🇨🇳',
    en: ['Right continent, wrong counter. Come back with a reason for Japan.'],
    fr: ['Bon continent, mauvais guichet. Reviens avec une raison pour le Japon.'] },

  // ================ Ce qu'on lui demande sur lui
  { id: 'robot', poids: 4, mots: 'are_you_ai is_this_ai are_you_real are_you_a_bot is_it_ai this_is_ai chatgpt bot fake c_est_une_ia es_tu_une_ia tu_es_une_ia c_est_de_l_ia ia',
    en: ['My answers were written in advance. I only do the stamping. And the belly.'],
    fr: ['Mes réponses sont écrites d’avance. Moi, je tamponne. Et je fais le ventre.'] },
  { id: 'tanuki', poids: 3, mots: 'tanuki bunbuku raccoon racoon raton_laveur ton_chapeau your_hat 🦝', lieux: ['kamikochi', 'togakushi-shrine', 'gokayama', 'hida-folk-village', 'wakayama-farm'],
    en: ['You came for me. I am very moved. I will not show it.', 'I am not a raccoon. I say it nine times a day. Nine.'],
    fr: ['Tu viens pour moi. Je suis très ému. Ça ne se verra pas.', 'Je ne suis pas un raton laveur. Je le répète neuf fois par jour. Neuf.'] },

  // ================ Manger, boire
  { id: 'ramen', poids: 3, mots: 'ramen noodle noodles udon soba somen tonkotsu nouille nouilles ラーメン 🍜', lieux: ['fudo-falls', 'the-hells-of-beppu', 'togakushi-shrine', 'izushi-castle-ruins', 'nakatsukasa-magotaro-inari-shrine'],
    en: ['Noodles. At last, a serious person.', 'You came for the noodles. So did everybody. I respect the honesty.', 'Slurp loudly, it is polite. At my counter, it is even required.'],
    fr: ['Des nouilles. Enfin quelqu’un de sérieux.', 'Tu viens pour les nouilles. Comme tout le monde. Merci d’être honnête.', 'On aspire ses nouilles bruyamment, c’est poli. À mon guichet, c’est même obligatoire.'] },
  { id: 'sushi', poids: 3, mots: 'sushi sushis sashimi fish fishing tuna salmon seafood crab wagyu poisson poissons peche thon saumon crabe 寿司 🍣 🐟 🎣', lieux: ['myojin-pond', 'ine-fishing-village', 'higashiyoshiwara', 'ushibuka-haiya-bridge', 'otaru-aquarium', 'ena-gorge'],
    en: ['Nothing to declare, except hunger. I see that a lot.', ['The fish is fresh. So fresh that it is still swimming, where I send you.', 'myojin-pond'], 'You want sushi. The fish would like to know your name first.'],
    fr: ['Rien à déclarer, à part la faim. J’en vois beaucoup.', ['Le poisson est frais. Si frais qu’il nage encore, là où je t’envoie.', 'myojin-pond'], 'Tu veux des sushis. Le poisson aimerait d’abord connaître ton nom.'] },
  { id: 'piquant', poids: 3, mots: 'wasabi spicy epice piquant hot_sauce 🌶️', lieux: ['daio-wasabi-farm'],
    en: ['Something that stings. Sign here. And here. And breathe.'], fr: ['Quelque chose qui pique. Signe ici. Et là. Et respire.'] },
  { id: 'sucre', poids: 3, mots: 'mochi dango matcha tea sweets sweet dessert desserts candy ice_cream cake taiyaki kitkat pudding the_vert glace gateau gateaux bonbon bonbons sucre 🍡 🍵 🍦 🍰', lieux: ['saiko-iyashi-no-sato-nenba', 'daio-wasabi-farm', 'the-hells-of-beppu', 'matsue-castle'],
    en: ['Sweets go in the second stomach. The form has a box for that.', 'Matcha is green, so it is a vegetable. I stamp.'],
    fr: ['Les desserts vont dans le deuxième estomac. Il y a une case pour ça sur le formulaire.', 'Le matcha est vert, donc c’est un légume. Je tamponne.'] },
  { id: 'boire', poids: 3, mots: 'beer beers sake drink drinks drunk bar bars wine whisky whiskey alcohol izakaya biere bieres boire bourre alcool vin apero 🍺 🍶 🍻 🍷', lieux: ['fujisan-hongu-sengen-taisha', 'shiraito-falls', 'tamura-shrine', 'kiyomizu-dera'],
    en: ['The bottle I hold is water. Do not ask me again.', 'Something to drink? I know an excellent spring. Vintage: this morning.'],
    fr: ['La bouteille que je tiens, c’est de l’eau. Ne me repose pas la question.', 'À boire ? Je connais une excellente source. Millésime : ce matin.'] },
  { id: 'konbini', poids: 3, mots: 'konbini 7_eleven seven_eleven lawson family_mart familymart vending distributeur distributeurs superette', lieux: ['shimonada-station', 'higashiyoshiwara', 'kuguri-rock'],
    en: ['An egg sandwich at three in the morning. We all started like that.'], fr: ['Un sandwich aux œufs à trois heures du matin. On a tous commencé comme ça.'] },
  { id: 'manger', mots: 'eat eating food hungry onigiri okonomiyaki takoyaki tempura curry bento rice street_food lunch dinner foodie manger bouffe bouffer nourriture faim riz gastronomie 🍙 🍱 🍛 😋', lieux: ['the-hells-of-beppu', 'daio-wasabi-farm', 'fudo-falls', 'onion-island-uzu-no-oka', 'saiko-iyashi-no-sato-nenba', 'itsukushima-jinja'],
    en: ['Purpose of the trip: eating. Duration: until the belt gives up.', 'You talk about food to a tanuki with this belly. I stamp with emotion.', 'One rice ball in the pocket counts as hand luggage.'],
    fr: ['Motif du voyage : manger. Durée : jusqu’à ce que la ceinture lâche.', 'Tu parles de manger à un tanuki qui a ce ventre-là. Je tamponne avec émotion.', 'Une boule de riz dans la poche, ça passe en bagage à main.'] },

  // ================ Se reposer, fuir
  { id: 'onsen', poids: 3, mots: 'onsen onsens bath baths bathe hot_spring hot_springs sauna spa jacuzzi bain bains thermes source_chaude sources_chaudes 温泉 ♨️ 🛁', lieux: BAINS,
    en: ['A bath. Swimsuit? No. Towel? On the head, please.', 'Hot water and a long sigh. You talk like a real Japanese grandpa.', 'Rule one: wash before the bath. Rule two: read rule one again.'],
    fr: ['Un bain. Maillot ? Non. Serviette ? Sur la tête, merci.', 'De l’eau chaude et un long soupir. Tu parles comme un vrai papi japonais.', 'Règle un : on se lave avant le bain. Règle deux : relire la règle un.'] },
  { id: 'dormir', poids: 3, mots: 'sleep sleeping sleepy nap tired futon bed dormir sieste fatigue dodo sommeil 😴 💤', lieux: ['nanzoin-temple', 'lake-kinrin', 'hotel-iya-onsen', 'kamikochi', 'hill-of-the-buddha'],
    en: ['You cross the world to sleep. That is called the flight home.', 'Sleeping is a serious activity. I practise eleven hours a day.'],
    fr: ['Traverser le monde pour dormir. Ça s’appelle le vol retour.', 'Dormir est une activité sérieuse. Je m’entraîne onze heures par jour.'] },
  { id: 'ex', poids: 4, mots: 'my_ex ex breakup broke_up heartbroken heartbreak mon_ex rupture largue larguee coeur_brise 💔', lieux: CACHES,
    en: ['Your ex will not find you there. I put a false name on the form.', 'A broken heart. We have no glue at this counter, but we have a very good landscape.'],
    fr: ['Ton ex ne te trouvera pas là-bas. J’ai mis un faux nom sur le formulaire.', 'Un cœur brisé. On n’a pas de colle à ce guichet, mais on a un très beau paysage.'] },
  { id: 'fuir', poids: 3, mots: 'escape run_away runaway hide boss stress stressed homework vacation vacations holiday holidays school_is fuir echapper cacher patron vacances conges devoirs taf', lieux: ['aogashima', 'kamikochi', 'gokayama', 'notsuke-peninsula', 'yakushima', 'cape-notoro-misaki', ...CACHES.slice(0, 3)],
    en: ['If your boss calls, I never saw you. I am a tanuki, I cannot use a phone.', 'Escape approved. Please close the door quietly.'],
    fr: ['Si ton patron appelle, je ne t’ai jamais vu. Je suis un tanuki, je ne sais pas téléphoner.', 'Évasion acceptée. Ferme la porte doucement.'] },
  { id: 'calme', poids: 3, mots: 'quiet calm peace peaceful alone silence relax relaxing introvert calme tranquille tranquillite paix seul seule solitude detente reposer', lieux: [...CACHES, 'hakuryu-lake', 'lake-kagami', 'muro-ji', 'ruriko-ji', 'zuiryu-ji'],
    en: ['Quiet? Shhh. Approved. Shhh.', 'A place with nobody. I send you there, so now there is somebody. Sorry.'],
    fr: ['Du calme ? Chut. Accepté. Chut.', 'Un endroit sans personne. Je t’y envoie, donc il y a quelqu’un. Désolé.'] },

  // ================ Anime, jeux, combats
  { id: 'naruto', poids: 5, mots: 'naruto sasuke hokage sharingan', lieux: ['onaruto-bridge'],
    en: ['Naruto? There is a bridge. There are whirlpools. There is no ninja, I asked.'], fr: ['Naruto ? Il y a un pont. Il y a des tourbillons. Il n’y a pas de ninja, j’ai demandé.'] },
  { id: 'anime', poids: 3, mots: 'anime animes manga mangas otaku cosplay weeb waifu ghibli totoro goku luffy dragon_ball one_piece demon_slayer jujutsu figurine figurines figures アニメ', lieux: ['ghibli-park', 'yakushima', 'ishiharadake-fort', 'taiyo-park', 'shimonada-station', 'takeda-castle'],
    en: ['Nine hundred episodes, and you still want to come. Your dedication is noted.', 'In real life, the opening is shorter and the trains are on time.', 'You will cry in front of an ordinary staircase. It is normal. It happens to all of you.'],
    fr: ['Neuf cents épisodes, et tu veux encore venir. Ton dévouement est noté.', 'En vrai, le générique est plus court et les trains sont à l’heure.', 'Tu vas pleurer devant un escalier tout à fait banal. C’est normal. Vous le faites tous.'] },
  { id: 'jeux', poids: 3, mots: 'game games gaming gamer nintendo playstation mario zelda pokemon arcade pachinko video_game jeu jeux jeu_video jeux_video console 🎮 🕹️', lieux: ['tottori-sand-dunes', 'himeji-castle', 'takeda-castle', 'sazae-temple', 'oya-history-museum', 'keya-no-oto'],
    en: ['A player. The graphics here are excellent, but you cannot save before the boss.', 'Map unlocked: {total} places. No loading screen. Well, a small one.'],
    fr: ['Quelqu’un qui joue. Ici, les graphismes sont très bons, mais on ne sauvegarde pas avant le boss.', 'Carte débloquée : {total} lieux. Sans temps de chargement. Enfin, presque.'] },
  { id: 'ninja', poids: 3, mots: 'ninja ninjas shuriken shinobi 忍者 🥷', lieux: ['togakushi-shrine', 'himeji-castle', 'naegi-castle-ruins', 'ishiharadake-fort', 'ryusho-falls'],
    en: ['A ninja? I did not see you arrive. Good start.', 'Ninjas do not stand in line. You did. We will work on that.'],
    fr: ['Ninja ? Je ne t’ai pas vu arriver. Bon début.', 'Un ninja ne fait pas la queue. Toi, si. On va travailler ça.'] },
  { id: 'samourai', poids: 3, mots: 'samurai samurais samourai samourais katana katanas sword swords sabre epee warrior guerrier shogun 侍 ⚔️ 🗡️', lieux: ['atsuta-jingu', 'oyamazumi-jinja', 'nangu-taisha', 'himeji-castle', 'kokura-castle', 'isaniwa-jinja', 'tosa-shrine', 'goryokaku-park', 'tsumago-juku'],
    en: ['The sword stays at the counter. Here is a ticket, you take it back when you leave.', 'The samurai job closed in the 1870s. But there are still castles to guard.'],
    fr: ['Le sabre reste au guichet. Voici un ticket, tu le reprendras en partant.', 'Le poste de samouraï a fermé dans les années 1870. Mais il reste des châteaux à garder.'] },
  { id: 'sport', poids: 3, mots: 'judo karate aikido kendo sumo fight fighting martial gym workout baseball football soccer run running marathon olympics combat combattre battre bagarre sport courir musculation 🥋 💪', lieux: ['kodokan', 'kashima-jingu', 'kuon-ji', 'kibitsu-jinja', 'shipporyu-ji'],
    en: ['You want to fight. With me? No. With a mat, then.', 'Sport. I have heard of it.'],
    fr: ['Tu veux te battre. Avec moi ? Non. Alors avec un tatami.', 'Du sport. On m’en a parlé.'] },
  { id: 'chateau', poids: 3, mots: 'castle castles king queen prince princess emperor palace chateau chateaux roi reine princesse empereur palais 城 🏯 👑', lieux: CHATEAUX,
    en: ['A castle? Buying, no. Visiting, yes. The stairs were built to discourage you.', 'The throne is taken. I can offer a very good view.'],
    fr: ['Un château ? L’acheter, non. Le visiter, oui. Les escaliers sont faits pour te décourager.', 'Le trône est pris. Je peux proposer une très belle vue.'] },

  // ================ Les saisons, les fleurs
  { id: 'sakura', poids: 3, mots: 'sakura cherry cherry_blossom cherry_blossoms hanami cerisier cerisiers 桜 🌸', lieux: ['hirosaki-park', 'ashino-park', 'akagi-nanmen-senbonzakura', 'yushun-sakura-road', 'goryokaku-park', 'kuon-ji', 'koboyama-tumulus', 'hirosaki-castle'],
    en: ['Cherry blossom. It lasts one week and you will take 4,000 photos. Approved.', 'I counted the petals once. I stopped at eleven.'],
    fr: ['Les cerisiers. Ça dure une semaine et tu prendras 4 000 photos. Accepté.', 'J’ai compté les pétales, une fois. Je me suis arrêté à onze.'] },
  { id: 'fleurs', poids: 3, mots: 'flower flowers garden gardens wisteria lavender tulip tulips hydrangea rose roses fleur fleurs jardin jardins glycine glycines lavande tulipes 🌷 🌺 🌻 💐', lieux: ['kawachi-wisteria-garden', 'the-great-wisteria-of-nakayama', 'shikisai-no-oka', 'fuji-shibazakura-festival', 'yuushien-garden', 'hill-of-the-buddha', 'saidouji-temple'],
    en: ['Flowers. Hay fever? No? Then go, quickly.', 'You may smell them. You may not put them in the suitcase.'],
    fr: ['Des fleurs. Allergie ? Non ? Alors vas-y, vite.', 'On peut les sentir. On ne peut pas les mettre dans la valise.'] },
  { id: 'automne', poids: 3, mots: 'autumn fall_colors leaves leaf maple momiji koyo automne feuille feuilles erable erables 紅葉 🍁 🍂', lieux: ['ryuzoji-temple', 'lake-kagami', 'hirayu-waterfall', 'kegon-falls', 'lake-notoro', 'dangyokei-gorge', 'kawachi-wisteria-garden', 'kiyomizu-dera'],
    en: ['Red leaves. Take one home: it is the last free souvenir in this country.'], fr: ['Des feuilles rouges. Prends-en une : c’est le dernier souvenir gratuit du pays.'] },
  { id: 'neige', poids: 3, mots: 'snow snowman ski skiing snowboard winter cold ice igloo christmas xmas santa neige hiver froid glace_gelee noel bonhomme 雪 ❄️ ⛄ 🎿 🎄 🎅', lieux: ['iiyama-snow-festival', 'gokayama', 'mount-asahidake', 'toyokoro-ice-beach', 'shirahige-waterfall', 'fukuroda-falls', 'fugaku-wind-cave', 'cape-notoro-misaki', 'hirayu-waterfall', 'lake-kussharo'],
    en: ['Snow. Up to the ankles, the knees or the roof? We have all three.', 'Your clothes are not warm enough. I say it to everybody. I am always right.'],
    fr: ['De la neige. Jusqu’aux chevilles, aux genoux ou au toit ? On a les trois.', 'Tes habits ne sont pas assez chauds. Je le dis à tout le monde. J’ai toujours raison.'] },

  // ================ La nature
  { id: 'fuji', poids: 4, mots: 'fuji fujisan mount_fuji mont_fuji mt_fuji 富士山 富士 🗻', lieux: ['lake-yamanaka', 'shiraito-falls', 'fujisan-hongu-sengen-taisha', 'fuji-shibazakura-festival', 'saiko-iyashi-no-sato-nenba', 'fugaku-wind-cave'],
    en: ['Mount Fuji. He is shy: he hides in the clouds when you take out the camera.', 'You want to see Fuji. He is waiting for you. Standing. For quite some time.'],
    fr: ['Le mont Fuji. Il est timide : il se cache dans les nuages dès qu’on sort l’appareil photo.', 'Tu veux voir le Fuji. Il t’attend. Debout. Depuis un bon moment.'] },
  { id: 'volcan', poids: 3, mots: 'volcano volcanoes lava eruption crater volcan volcans lave cratere 🌋 🔥', lieux: ['sakurajima', 'okama-crater', 'aogashima', 'noboribetsu-hell-valley', 'the-hells-of-beppu', 'mount-omuro', 'osorezan-bodaiji-temple'],
    en: ['A volcano. Do you have insurance? Do not answer, I prefer not to know.', 'It is hot, it is dangerous and it smells of eggs. You have good taste.'],
    fr: ['Un volcan. Tu as une assurance ? Ne réponds pas, je préfère ne pas savoir.', 'C’est chaud, c’est dangereux et ça sent l’œuf. Tu as bon goût.'] },
  { id: 'cascade', poids: 3, mots: 'waterfall waterfalls cascade cascades chute_d_eau chutes 滝', lieux: ['nachi-waterfall', 'takachiho-gorge', 'oshinkoshin-falls', 'ryusho-falls', 'harajiri-falls', 'kegon-falls', 'ryusei-waterfall', 'shirahige-waterfall', 'shiraito-falls', 'tatsusawa-fudo-waterfall', 'komadome-waterfall', 'hirayu-waterfall'],
    en: ['A waterfall. You will come back wet. Everybody says no. Everybody comes back wet.'], fr: ['Une cascade. Tu vas revenir trempé. Tout le monde dit non. Tout le monde revient trempé.'] },
  { id: 'montagne', poids: 3, mots: 'mountain mountains hike hiking climb climbing trek trekking camping camp montagne montagnes rando randonnee randonner grimper escalade 山 ⛰️ 🥾 🏕️', lieux: ['mount-daisen', 'mount-asahidake', 'mount-hotaka', 'kamikochi', 'mount-iwaki', 'mount-nantai', 'mount-yotei', 'mount-omuro', 'oyama-shrine-peak-sanctuary', 'lake-kurobe'],
    en: ['Hiking. Going up is free. Coming down is free too, and much faster.', 'I see your shoes. I say nothing. I stamp.'],
    fr: ['De la rando. Monter, c’est gratuit. Descendre aussi, et bien plus vite.', 'Je vois tes chaussures. Je ne dis rien. Je tamponne.'] },
  { id: 'plage', poids: 3, mots: 'beach beaches sea ocean swim swimming surf surfing diving snorkel summer plage plages mer ocean nager baignade surfer plongee ete 海 🏖️ 🌊 🏄 🤿', lieux: ['shimamui-coast', 'uradome-coast', 'irabu-bridge', 'human-beach-nagase-walkway-etajima', 'keya-no-oto', 'sakurai-futamigaura', 'udo-inari-shrine'],
    en: ['The sea. I do not swim, I float. It is the belly.', 'Sun cream: declared. Towel: declared. Off you go.'],
    fr: ['La mer. Je ne nage pas, je flotte. C’est le ventre.', 'Crème solaire : déclarée. Serviette : déclarée. File.'] },
  { id: 'ile', poids: 3, mots: 'island islands ile iles 島 🏝️ 🏝', lieux: ['aogashima', 'yakushima', 'fukuurajima', 'kuroshima-church', 'ibuki-tree-art-sculpture', 'takuhi-shrine', 'irabu-bridge'],
    en: ['An island. The bad news: one day you must come back. The good news: the boat is often late.'], fr: ['Une île. La mauvaise nouvelle : un jour, il faut revenir. La bonne : le bateau est souvent en retard.'] },
  { id: 'bambou', poids: 5, mots: 'bamboo bamboos bambou bambous bambouseraie 竹 🎋', lieux: ['wakayama-farm'],
    en: ['Bamboo. It grows very fast. Faster than this line.', 'A bamboo forest. Walk slowly. The bamboo is in a hurry, not you.'],
    fr: ['Du bambou. Ça pousse très vite. Plus vite que cette file.', 'Une forêt de bambous. Marche doucement. C’est le bambou qui est pressé, pas toi.'] },
  { id: 'foret', poids: 3, mots: 'forest forests tree trees nature moss foret forets arbre arbres mousse 森 🌲 🌳', lieux: ['yakushima', 'wakayama-farm', 'togakushi-shrine', 'ryuzoji-temple', 'oyamazumi-jinja', 'oasahiko-shrine', 'takasumi-shrine', 'oiwa-shrine'],
    en: ['The forest. It is very quiet. The bamboo grows while you read this.', 'You want trees. The trees do not want anything. It is a good friendship.'],
    fr: ['La forêt. C’est très calme. Le bambou pousse pendant que tu lis ceci.', 'Tu veux des arbres. Les arbres, eux, ne veulent rien. C’est une belle amitié.'] },
  { id: 'grotte', poids: 3, mots: 'cave caves cavern underground tunnel grotte grottes souterrain', lieux: ['akiyoshido-cave', 'keya-no-oto', 'fugaku-wind-cave', 'oya-history-museum', 'takuhi-shrine', 'amanoiwato-jinja', 'meiji-utsunoya-tunnel', 'ryusho-falls'],
    en: ['A cave. Mind your head. I said mind your… too late.'], fr: ['Une grotte. Attention à la tête. J’ai dit attention à la… trop tard.'] },
  { id: 'lac', poids: 3, mots: 'lake lakes pond lac lacs etang etangs 湖', lieux: ['lake-tazawa', 'lake-kurobe', 'lake-kagami', 'shirogane-blue-pond', 'hakuryu-lake', 'okama-crater', 'akanuma-pond', 'lake-yamanaka', 'lake-kinrin'],
    en: ['A lake. It is like the sea, but it stays calm when you talk to it.'], fr: ['Un lac. C’est comme la mer, mais ça reste calme quand on lui parle.'] },
  { id: 'pont', poids: 3, mots: 'bridge bridges pont ponts 橋 🌉', lieux: ['iya-valley-vine-bridge', 'tsuru-no-maihashi-bridge', 'onaruto-bridge', 'irabu-bridge', 'ghost-bridge', 'fukuurajima', 'okuoi-rainbow-bridge', 'ushibuka-haiya-bridge'],
    en: ['A bridge. You go to the other side, you look, you come back. Everybody is happy.'], fr: ['Un pont. On va de l’autre côté, on regarde, on revient. Tout le monde est content.'] },
  { id: 'ciel', poids: 3, mots: 'sunset sunrise star stars moon sky sunset coucher_de_soleil lever_de_soleil etoile etoiles lune ciel 🌅 🌇 🌙 ⭐', lieux: ['sakurai-futamigaura', 'shimonada-station', 'einoo-tsurugi-shrine', 'shirahige-shrine', 'hokkawa-onsen', 'takaya-shrine', 'lake-yamanaka', 'human-beach-nagase-walkway-etajima'],
    en: ['The sky does this every evening, for free. People still clap. Me too.'], fr: ['Le ciel fait ça tous les soirs, gratuitement. Les gens applaudissent quand même. Moi aussi.'] },
  { id: 'pluie', poids: 3, mots: 'rain umbrella pluie parapluie ☔ 🌧️', lieux: ['ryuo-shrine', 'kabushima-shrine', 'yakushima', 'tamura-shrine'],
    en: ['Rain. Take my umbrella. No. Take yours.'], fr: ['La pluie. Prends mon parapluie. Non. Prends le tien.'] },

  // ================ Les animaux
  { id: 'chat', poids: 3, mots: 'cat cats kitten kitty neko chaton chatons des_chats un_chat les_chats 猫 🐱 🐈 😺', lieux: ['kabushima-shrine'],
    en: ['Cats? I have “sea cats”. They fly. They are gulls, but they do meow.'], fr: ['Des chats ? J’ai des « chats de mer ». Ils volent. Ce sont des mouettes, mais elles miaulent.'] },
  { id: 'chien', poids: 3, mots: 'dog dogs puppy shiba akita inu hachiko chien chiens chiot 犬 🐶 🐕', lieux: ['tozan-shrine'],
    en: ['Dogs? I have two lion-dogs made of porcelain. Very calm. They never bark.'], fr: ['Des chiens ? J’ai deux chiens-lions en porcelaine. Très calmes. Ils n’aboient jamais.'] },
  { id: 'renard', poids: 3, mots: 'fox foxes kitsune renard renards 狐 🦊', lieux: INARI,
    en: ['Foxes. We have been rivals for a thousand years. I stamp, but I do not smile.'], fr: ['Des renards. On est rivaux depuis mille ans. Je tamponne, mais je ne souris pas.'] },
  { id: 'cerf', poids: 3, mots: 'deer deers cerf cerfs daim daims biche faon 鹿 🦌', lieux: ['kashima-jingu', 'itsukushima-jinja'],
    en: ['The deer is sacred. Your map and your sandwich are not. Hold them tight.'], fr: ['Le daim est sacré. Ton plan et ton sandwich, non. Tiens-les bien.'] },
  { id: 'singe', poids: 3, mots: 'monkey monkeys singe singes macaque 🐒 🙈', lieux: ['nikko-tosho-gu'],
    en: ['Monkeys. I know three. One does not look, one does not listen, one says nothing. Like my colleagues.'], fr: ['Des singes. J’en connais trois. Un ne regarde pas, un n’écoute pas, un ne dit rien. Comme mes collègues.'] },
  { id: 'dragon', poids: 3, mots: 'dragon dragons ryu 竜 龍 🐉 🐲', lieux: ['ryuo-shrine', 'lake-tazawa', 'kaijin-shrine'],
    en: ['A dragon. Big or small? For the big one, sign here.'], fr: ['Un dragon. Grand ou petit ? Pour le grand, signe ici.'] },
  { id: 'cheval', poids: 3, mots: 'horse horses pony cheval chevaux poney cow cows vache vaches 🐴 🐎 🐄', lieux: ['yushun-sakura-road', 'takasumi-shrine', 'shakuson-ji-temple'],
    en: ['Four legs, long face, excellent patience. I approve of this animal.'], fr: ['Quatre pattes, une longue tête, une patience d’or. J’approuve cet animal.'] },
  { id: 'desert', poids: 3, mots: 'camel camels desert sand dunes chameau chameaux sable dune 🐪 🐫 🏜️', lieux: ['tottori-sand-dunes'],
    en: ['A desert in Japan. You think it is a joke. I let you be surprised.'], fr: ['Un désert au Japon. Tu crois que c’est une blague. Je te laisse la surprise.'] },
  { id: 'oiseau', poids: 3, mots: 'bird birds swan swans crane gull owl oiseau oiseaux cygne cygnes grue hibou 🦢 🦉 🐦', lieux: ['lake-kussharo', 'kabushima-shrine', 'tsuru-no-maihashi-bridge'],
    en: ['Birds. They arrive without a passport, every year. I wave at them.'], fr: ['Les oiseaux. Ils arrivent sans passeport, chaque année. Je leur fais signe.'] },
  { id: 'animaux', poids: 3, mots: 'animal animals penguin penguins dolphin dolphins whale panda otter capybara seal rabbit bunny zoo aquarium animaux pingouin pingouins manchot dauphin dauphins baleine loutre loutres phoque lapin lapins 🐧 🐬 🐳 🐼 🦦 🐰', lieux: ['otaru-aquarium'],
    en: ['You love animals. Finally. Look at me while you say it.'], fr: ['Tu aimes les animaux. Enfin. Regarde-moi en le disant.'] },

  // ================ Temples, esprits, chance, amour
  { id: 'fantome', poids: 3, mots: 'ghost ghosts yokai haunted scary horror spirit spirits monster yurei demon demons oni creepy halloween fantome fantomes hante peur horreur esprit esprits monstre monstres 👻 👹 👺 💀', lieux: ['osorezan-bodaiji-temple', 'ghost-bridge', 'notsuke-peninsula', 'nagoro-scarecrow-village', 'meiji-utsunoya-tunnel', 'ishiharadake-fort'],
    en: ['Ghosts. You know that you are talking to a tanuki with a hat, yes?', 'Scary places, we have them. Return ticket not guaranteed. I am joking. A little.'],
    fr: ['Des fantômes. Tu sais que tu parles à un tanuki avec un chapeau, oui ?', 'Des lieux qui font peur, on en a. Retour non garanti. Je plaisante. Un peu.'] },
  { id: 'mariage', poids: 4, mots: 'marry married wedding girlfriend boyfriend wife husband soulmate true_love find_love single date_night crush marier mariage amoureux amoureuse copain copine femme mari ame_soeur celibataire l_amour 💍 💒 💘 💑', lieux: ['izumo-taisha', 'sakurai-futamigaura', 'nomizo-falls', 'motonosumi-shrine', 'tatsusawa-fudo-waterfall'],
    en: ['Love is not on the form. I add a line. In pencil.', ['I cannot stamp a wedding. But I know a god who does only that.', 'izumo-taisha'], 'You are looking for someone. There are 120 million people. Start on the left.'],
    fr: ['L’amour n’est pas prévu sur le formulaire. J’ajoute une ligne. Au crayon.', ['Je ne peux pas tamponner un mariage. Mais je connais un dieu qui ne fait que ça.', 'izumo-taisha'], 'Tu cherches quelqu’un. Ils sont 120 millions. Commence par la gauche.'] },
  { id: 'chance', poids: 3, mots: 'luck lucky wish wishes fortune lottery omikuji chance voeu voeux souhait loto 🍀 🎰', lieux: [...INARI, 'takaya-shrine', 'oiwa-shrine', 'hakone-jinja'],
    en: ['I do not stamp luck at this counter. But I know where the foxes keep it.'], fr: ['La chance ne se tamponne pas à ce guichet. Mais je sais où les renards la gardent.'] },
  { id: 'temple', poids: 3, mots: 'temple temples shrine shrines torii pray prayer buddha buddhism zen meditate meditation monk spiritual soul god gods pagoda sanctuaire sanctuaires prier priere bouddha mediter moine spirituel ame dieu dieux pagode 神社 寺 ⛩️ 🙏 🧘', lieux: ['kinkaku-ji', 'kiyomizu-dera', 'sanjusangen-do', 'motonosumi-shrine', 'fukutoku-inari-shrine', 'itsukushima-jinja', 'choraku-ji', 'echizen-daibutsu', 'ruriko-ji', 'muro-ji', 'tsubosaka-dera', 'heian-jingu', 'kumano-nachi-taisha', 'zuiryu-ji', 'tokoji-temple', 'iwakiyama-jinja', 'thirty-buddhas-nio-statues', 'matsunoo-dera-temple', 'izanagi-shrine', 'takaya-shrine', 'ino-tensho-kodaijingu-shrine', 'kotohira-shrine', 'sendai-daikannon'],
    en: ['Good posture, quiet voice, shoes off. You are already more polite than me.', 'You look for inner peace. I lost mine this morning, at the third form.', 'You speak softly, I stamp softly. There.'],
    fr: ['Dos droit, voix basse, chaussures à la main. Tu as déjà plus de manières que moi.', 'Tu cherches la paix intérieure. J’ai perdu la mienne ce matin, au troisième formulaire.', 'Tu parles doucement, je tamponne doucement. Voilà.'] },
  { id: 'longuevie', poids: 3, mots: 'live_long long_life immortal forever_young health healthy longevity vieillir immortel sante longue_vie', lieux: ['tsuru-no-maihashi-bridge', 'shirahige-shrine', 'kiyomizu-dera'],
    en: ['You want to live a long time. Eat vegetables. And go there, it helps.'], fr: ['Tu veux vivre longtemps. Mange des légumes. Et va là-bas, ça aide.'] },

  // ================ Vivre, travailler, apprendre, famille
  { id: 'argent', poids: 3, mots: 'money rich millionaire billionaire gold business yen argent riche millionnaire fortune_rapide thune thunes fric 💰 💸 🤑', lieux: [...INARI, 'iwami-ginzan-silver-mine', 'kinkaku-ji', 'nagoya-castle'],
    en: ['At this counter we only take koban, the old gold coins. You have none. I checked.', 'You want to be rich. I want to be thin. Let us both be patient.'],
    fr: ['Ici, on ne prend que les koban, les vieilles pièces d’or. Tu n’en as pas. J’ai vérifié.', 'Tu veux devenir riche. Moi, je veux maigrir. Soyons patients tous les deux.'] },
  { id: 'travail', poids: 3, mots: 'job jobs work working career teacher engineer developer travail travailler boulot bosser emploi metier prof 💼', lieux: ['ine-fishing-village', 'hida-folk-village', 'tozan-shrine', 'bungo-mori-roundhouse', 'daio-wasabi-farm', ...INARI.slice(0, 3)],
    en: ['To work? This is a visa for fun. The real one has more paper. Much more.', 'You want to work. In front of me. During my nap.'],
    fr: ['Pour travailler ? Ici, c’est un visa pour rire. Le vrai a plus de papiers. Beaucoup plus.', 'Tu veux travailler. Devant moi. Pendant ma sieste.'] },
  { id: 'vivre', poids: 3, mots: 'live live_in move_to moving stay_forever forever house citizen akiya retire vivre habiter demenager m_installer maison rester nationalite retraite 🏠 🏡', lieux: ['nagoro-scarecrow-village', 'gokayama', 'hida-folk-village', 'saiko-iyashi-no-sato-nenba', 'tsumago-juku', 'ine-fishing-village', 'aogashima'],
    en: ['Live here? This visa is for fun. The real one is another counter, with a longer line.', ['I know a village that needs people. Most of the residents are scarecrows.', 'nagoro-scarecrow-village'], 'Forever? I will write ninety seconds. We will see after that.'],
    fr: ['Vivre ici ? Ce visa est pour rire. Le vrai, c’est un autre guichet, avec une file plus longue.', ['Je connais un village qui manque de monde. La plupart des habitants sont des épouvantails.', 'nagoro-scarecrow-village'], 'Pour toujours ? J’écris quatre-vingt-dix secondes. On verra après.'] },
  { id: 'etudier', poids: 3, mots: 'learn study studying student exam exams university college language kanji hiragana speak_japanese learn_japanese apprendre etudier etudes etudiant etudiante examen examens langue japonais_parler parler_japonais bac 📚 🎓 ✏️', lieux: ['dazaifu-tenman-gu', 'kodokan', 'sazae-temple'],
    en: ['You want to learn Japanese. There are three alphabets. Take your time, I will wait here.', 'First lesson: “sumimasen”. It means sorry, thank you and excuse me. You are now ready.'],
    fr: ['Tu veux apprendre le japonais. Il y a trois alphabets. Prends ton temps, j’attends ici.', 'Première leçon : « sumimasen ». Ça veut dire pardon, merci et excusez-moi. Te voilà prêt.'] },
  { id: 'famille', poids: 3, mots: 'family kids children mom mum dad mother father baby son daughter grandma grandpa brother sister friends friend famille enfant enfants maman papa mere pere bebe fils fille mamie papi frere soeur amis ami amie copains 👨‍👩‍👧 👶', lieux: ['kosan-ji-temple', 'taiyo-park', 'otaru-aquarium', 'ghibli-park', 'onion-island-uzu-no-oka', 'amanohashidate-view-land', 'saidouji-temple'],
    en: ['One visa for a group: six people, seven opinions about where to eat.', 'For your family? I stamp. Call them tonight.'],
    fr: ['Un visa de groupe : six personnes, sept avis sur le restaurant.', 'Pour ta famille ? Je tamponne. Appelle-les ce soir.'] },

  // ================ Voyager, s'amuser
  { id: 'train', poids: 3, mots: 'train trains shinkansen bullet_train railway metro subway station gare rail locomotive 電車 新幹線 🚄 🚅 🚂 🚃', lieux: ['shimonada-station', 'okuoi-rainbow-bridge', 'bungo-mori-roundhouse', 'ashino-park', 'ghost-bridge'],
    en: ['The train is at 10:02. Not 10:03. You do not know yet how serious this is.', 'You like trains. Sit down, we have about six hours to talk about it.'],
    fr: ['Le train est à 10 h 02. Pas à 10 h 03. Tu ne mesures pas encore comme c’est sérieux.', 'Tu aimes les trains. Assieds-toi, on en a pour six heures.'] },
  { id: 'voiture', poids: 3, mots: 'car cars drive driving drift drifting toyota supra nissan skyline road_trip motorcycle motorbike voiture voitures conduire moto permis 🚗 🏎️ 🏍️', lieux: ['irabu-bridge', 'yushun-sakura-road', 'akagi-nanmen-senbonzakura', 'onaruto-bridge'],
    en: ['In Japan, we drive on the left. Show me your left hand. No. The other one.'], fr: ['Au Japon, on roule à gauche. Montre-moi ta main gauche. Non. L’autre.'] },
  { id: 'velo', poids: 3, mots: 'bike bicycle cycling velo bicyclette 🚲', lieux: ['oyamazumi-jinja', 'kosan-ji-temple', 'shikisai-no-oka'],
    en: ['A bicycle. No engine, no noise. Only your knees.'], fr: ['À vélo. Pas de moteur, pas de bruit. Seulement tes genoux.'] },
  { id: 'bateau', poids: 3, mots: 'boat boats ship cruise kayak sail pirate bateau bateaux croisiere voile barque ⛵ 🚣 🚢', lieux: ['takachiho-gorge', 'ena-gorge', 'matsue-castle', 'keya-no-oto', 'uradome-coast', 'ine-fishing-village', 'onaruto-bridge'],
    en: ['A boat. Can you row? No? Then you will see the landscape in circles.'], fr: ['Un bateau. Tu sais ramer ? Non ? Alors tu verras le paysage en rond.'] },
  { id: 'fete', poids: 3, mots: 'party festival matsuri karaoke dance dancing club music concert fireworks hanabi fete fetes festival danser danse musique chanter feu_d_artifice feux_d_artifice 祭り 🎉 🎆 🎤 🎶 💃', lieux: ['pl-peace-tower', 'iiyama-snow-festival', 'tokoji-temple', 'ushibuka-haiya-bridge', 'hirosaki-castle', 'fuji-shibazakura-festival'],
    en: ['A party? I bring the drum. It is my belly.', 'Karaoke is not in my job description. My voice breaks glasses.'],
    fr: ['Une fête ? J’apporte le tambour. C’est mon ventre.', 'Le karaoké n’est pas dans mon contrat. Ma voix casse les verres.'] },
  { id: 'photo', poids: 3, mots: 'photo photos picture pictures selfie instagram insta tiktok influencer viral content camera aesthetic vlog influenceur influenceuse video videos 📸 📷 🤳', lieux: ['onion-island-uzu-no-oka', 'human-beach-nagase-walkway-etajima', 'shirogane-blue-pond', 'hakuryu-lake', 'okuoi-rainbow-bridge', 'takaya-shrine', 'lake-kagami', 'nomizo-falls'],
    en: ['A photo. Chin up. Do not smile. Perfect: it is blurry, like everybody’s.', 'Your phone has 4 % of battery. I can feel it from here.'],
    fr: ['Une photo. Menton levé. Sans sourire. Parfait : elle est floue, comme celle de tout le monde.', 'Ton téléphone a 4 % de batterie. Je le sens d’ici.'] },
  { id: 'shopping', poids: 3, mots: 'shopping shop buy clothes fashion souvenir souvenirs akihabara shibuya harajuku don_quijote uniqlo gacha acheter achats boutique boutiques vetements mode cadeaux 🛍️ 👗 👘', lieux: ['tsumago-juku', 'hida-folk-village', 'tozan-shrine', 'saiko-iyashi-no-sato-nenba'],
    en: ['You arrive with one suitcase. You will leave with three. The form already knows.', 'Souvenirs: 23 kilos, maximum. I have seen people cry here.'],
    fr: ['Tu arrives avec une valise. Tu repartiras avec trois. Le formulaire le sait déjà.', 'Les souvenirs : 23 kilos maximum. J’ai vu des gens pleurer ici.'] },
  { id: 'art', poids: 3, mots: 'art artist museum museums architecture architect design draw drawing paint painting artiste musee musees dessiner dessin peindre peinture 🎨 🖼️', lieux: ['ibuki-tree-art-sculpture', 'kosan-ji-temple', 'sazae-temple', 'ushibuka-haiya-bridge', 'jintoku-inari-shrine', 'hill-of-the-buddha', 'hakuryu-lake'],
    en: ['Art. I paint too. Mostly with my foot, and never on purpose.'], fr: ['De l’art. Je peins aussi. Surtout avec le pied, et jamais exprès.'] },
  { id: 'histoire', poids: 3, mots: 'history old ancient edo traditional tradition traditions culture kimono geisha histoire ancien ancienne vieux traditionnel traditionnelle 👘 📜', lieux: ['tsumago-juku', 'iwami-ginzan-silver-mine', 'oushiko-shrine', 'izanagi-shrine', 'koboyama-tumulus', 'hida-folk-village', 'sannobohiyoshi-shrine', 'meiji-utsunoya-tunnel', 'ishiharadake-fort', 'amanoiwato-jinja'],
    en: ['Old Japan. My hat is from that time. My back too.'], fr: ['Le vieux Japon. Mon chapeau date de cette époque. Mon dos aussi.'] },
  { id: 'toilettes', poids: 3, mots: 'toilet toilets bidet toilette toilettes wc 🚽', lieux: ['the-hells-of-beppu', 'lake-kussharo', 'noboribetsu-hell-valley'],
    en: ['Heated seat, music, eleven buttons. You will never go home. Here, the ground is heated too.'], fr: ['Siège chauffant, musique, onze boutons. Tu ne rentreras jamais. Ici, même le sol est chauffé.'] },
  { id: 'espace', poids: 3, mots: 'alien aliens ufo space astronaut mars extraterrestre extraterrestres ovni espace astronaute 👽 🛸 🚀', lieux: ['okama-crater', 'pl-peace-tower', 'oya-history-museum', 'noboribetsu-hell-valley', 'ryusei-waterfall'],
    en: ['For aliens, it is form B. Planet of origin in capital letters, please.'], fr: ['Pour les extraterrestres, c’est le formulaire B. Planète d’origine en majuscules.'] },
  { id: 'futur', poids: 3, mots: 'robots technology tech future futuristic cyberpunk neon technologie futur futuriste neons 🤖 🌃', lieux: ['pl-peace-tower', 'jintoku-inari-shrine', 'sendai-daikannon', 'lake-kurobe'],
    en: ['The future. My computer is a stamp. Look how well it works.'], fr: ['Le futur. Mon ordinateur, c’est un tampon. Regarde comme il marche bien.'] },
  { id: 'kawaii', poids: 2, mots: 'kawaii cute adorable mignon mignonne trop_mignon かわいい 🥰', lieux: ['onion-island-uzu-no-oka', 'ashino-park', 'ghibli-park', 'nomizo-falls', 'shimonada-station'],
    en: ['Cute. I hear this word a lot. I think people are looking behind me.'], fr: ['Mignon. J’entends souvent ce mot. Je crois que les gens regardent derrière moi.'] },

  // ================ Les grandes régions qu'on nomme souvent (les autres préfectures : plus bas)
  { id: 'tokyo', poids: 2, mots: 'tokyo tokio shinjuku 東京 🗼', lieux: ['kodokan', 'aogashima'],
    en: [['You said Tokyo. This island is also Tokyo. Always read the small letters.', 'aogashima'], ['Fourteen million people in Tokyo, and you want to add one. Fine.', 'kodokan']],
    fr: [['Tu as dit Tokyo. Cette île aussi, c’est Tokyo. Il faut lire les petites lignes.', 'aogashima'], ['Quatorze millions de personnes à Tokyo, et tu veux en ajouter une. Soit.', 'kodokan']] },
  { id: 'kyoto', poids: 2, mots: 'kyoto gion 京都', lieux: ['kinkaku-ji', 'kiyomizu-dera', 'sanjusangen-do', 'heian-jingu', 'ine-fishing-village', 'higashiyoshiwara', 'matsunoo-dera-temple'],
    en: ['Kyoto. Walk slowly, speak softly, and leave one photo for the others.'], fr: ['Kyoto. Marche lentement, parle doucement, et laisse une photo aux autres.'] },
  { id: 'osaka', poids: 2, mots: 'osaka dotonbori 大阪', lieux: ['pl-peace-tower', 'shipporyu-ji'],
    en: ['Osaka. People there talk to strangers. Prepare an answer.'], fr: ['Osaka. Là-bas, les gens parlent aux inconnus. Prépare une réponse.'] },
  { id: 'hokkaido', poids: 2, mots: 'hokkaido hokaido sapporo 北海道', lieux: ['shirogane-blue-pond', 'lake-kussharo', 'goryokaku-park', 'shikisai-no-oka', 'toyokoro-ice-beach', 'shimamui-coast', 'ghost-bridge', 'notsuke-peninsula', 'mount-yotei', 'noboribetsu-hell-valley', 'ryusei-waterfall', 'kotohira-shrine', 'lake-notoro', 'oshinkoshin-falls', 'otaru-aquarium', 'hill-of-the-buddha'],
    en: ['Hokkaido. It is big, it is white, and even the cows are polite.'], fr: ['Hokkaidō. C’est grand, c’est blanc, et même les vaches sont polies.'] },
  { id: 'okinawa', poids: 2, mots: 'okinawa naha miyako 沖縄', lieux: ['shuri-castle', 'irabu-bridge'],
    en: ['Okinawa. Slow down. Slower. There, you are ready.'], fr: ['Okinawa. Ralentis. Encore. Voilà, c’est bon.'] },

  // ================ Les messages sans raison précise (ils passent après tout le reste)
  { id: 'hasard', poids: 1.5, mots: 'idk dunno don_t_know anything anywhere surprise surprise_me random whatever no_idea sais_pas aucune_idee n_importe hasard partout everywhere',
    en: ['You do not know why you come. It is the best reason. I will choose.', '“Surprise me.” Dangerous words, in front of a tanuki.'],
    fr: ['Tu ne sais pas pourquoi tu viens. C’est la meilleure raison. Je choisis.', '« Surprends-moi. » C’est risqué, devant un tanuki.'] },
  { id: 'ennui', poids: 1.5, mots: 'bored boring ennui ennuie ennuyeux nul 🥱',
    en: ['You are bored. Good, so am I. Let me send you far away.'], fr: ['Tu t’ennuies. Ça tombe bien, moi aussi. Je t’envoie loin.'] },
  { id: 'visiter', poids: 1, mots: 'travel visit explore discover adventure trip tourism tourist see_everything backpack voyage voyager visiter decouvrir explorer aventure tourisme touriste 🧳 ✈️ 🗾 🌏',
    en: ['Tourism. Do you know how many people write “tourism”? I still put the good stamp.', 'You want to see everything. It takes three lives. I open the first one.'],
    fr: ['Tourisme. Tu sais combien de gens écrivent « tourisme » ? Je mets quand même le beau tampon.', 'Tu veux tout voir. Il faut trois vies. J’ouvre la première.'] },
  { id: 'aimejapon', poids: 1, mots: 'love_japan i_love_japan dream love_it japan_is aime_le_japon adore_le_japon j_aime_le_japon reve mon_reve ❤️ 😍 🇯🇵',
    en: ['You love Japan. Japan has been informed. It is blushing.', 'Your dream is on my desk, between the tea and the rice cake. Approved.'],
    fr: ['Tu aimes le Japon. Le Japon est prévenu. Il rougit.', 'Ton rêve est sur mon bureau, entre le thé et le gâteau de riz. Accepté.'] },
  { id: 'pays', poids: 1, mots: 'from france french paris brazil usa america american india mexico germany spain italy philippines indonesia canada uk england london morocco algeria belgium australia francais francaise belgique maroc algerie suisse quebec bresil 🇫🇷 🇧🇷 🇺🇸 🇮🇳 🇲🇽 🇩🇪 🇪🇸 🇮🇹 🇵🇭 🇮🇩 🇨🇦 🇬🇧 🇲🇦 🇩🇿 🇧🇪', lieux: ['taiyo-park', 'kuroshima-church', 'higashiyoshiwara', 'harajiri-falls'],
    en: ['You come from far away. And you still had to queue. That is fair, at least.'], fr: ['Tu viens de loin. Et tu as quand même fait la queue. Au moins, c’est juste.'] },
  { id: 'salut', poids: 0.5, mots: 'hi hello hey hii hiii yo sup good_morning good_evening konnichiwa konichiwa ohayo konbanwa hola ola ciao bonjour bonsoir salut coucou slt bjr cc こんにちは 👋',
    en: ['“Hello” is not a reason to travel. But it is polite, and that is rare.', 'Purpose of the visit: “hello”. I have seen worse.'],
    fr: ['« Bonjour », ce n’est pas un motif de voyage. Mais c’est poli, et c’est rare.', 'Motif de la visite : « bonjour ». J’ai vu pire.'] },
];

// ---- Quand aucun thème ne répond
const INCONNU = {
  en: ['I read it three times. I ticked “tourism”.', 'I understood one word out of three. It was a good one.', 'Nobody ever wrote that on my form. I am keeping a copy.', 'The form says “reason”. I write “excellent”. It goes faster.', 'My glasses are in the tea. I am sure it is a very good reason.'],
  fr: ['Je l’ai lu trois fois. J’ai coché « tourisme ».', 'J’ai compris un mot sur trois. C’était un bon mot.', 'Personne n’avait jamais écrit ça sur mon formulaire. J’en garde une copie.', 'Le formulaire demande « motif ». J’écris « excellent ». Ça va plus vite.', 'Mes lunettes sont dans le thé. C’est sûrement une très bonne raison.'],
};
const INCONNU_NON = {
  en: ['This is not a reason, it is a noise. Try again with a dish, an animal or a dream.', 'I looked for Japan in your sentence. I looked twice. Try again.'],
  fr: ['Ce n’est pas un motif, c’est un bruit. Réessaie avec un plat, un animal ou un rêve.', 'J’ai cherché le Japon dans ta phrase. Deux fois. Réessaie.'],
};
const QUESTION = {
  en: ['You ask questions. Here, I ask the questions. Approved, to keep you busy.', 'Good question. The answer is at the end of the trip.'],
  fr: ['Tu poses des questions. Ici, c’est moi qui les pose. Accepté, pour t’occuper.', 'Bonne question. La réponse est au bout du voyage.'],
};
const LIEU_NOMME = {
  en: ['You know exactly where you are going. I have nothing to say. It is rare.', 'You did your homework. The stamp is yours.', 'This place is in my drawer. Here, on the top.'],
  fr: ['Tu sais exactement où tu vas. Je n’ai rien à dire. C’est rare.', 'Tu as bien fait tes devoirs. Le tampon est à toi.', 'Ce lieu est dans mon tiroir. Là, sur le dessus.'],
};
const PREFECTURE_NOMMEE = {
  en: ['{pref}. A precise person. I like precise people.', '{pref}, very well. I have just the place.'],
  fr: ['{pref}. Quelqu’un de précis. J’aime les gens précis.', '{pref}, très bien. J’ai exactement ce qu’il faut.'],
};
const RETOUR = {
  en: ['You again. Good. People who come back always pass.', 'Second try. Stubborn. It is exactly what we need over there.'],
  fr: ['Encore toi. Bien. Ceux qui reviennent passent toujours.', 'Deuxième essai. Quelle tête dure. C’est exactement ce qu’il nous faut là-bas.'],
};

// quand l'animateur décide à sa place (les boutons « Accepter » et « Refuser » de la régie)
const PATRON = {
  oui: { en: ['My boss says yes. I say nothing. I stamp.', 'I was going to refuse. The boss has a good heart. It is annoying.'],
    fr: ['Mon patron dit oui. Moi, je ne dis rien. Je tamponne.', 'J’allais refuser. Le patron a bon cœur. C’est agaçant.'] },
  non: { en: ['My boss says no. I only hold the stamp. Try another reason.', 'The boss is refusing. I liked your reason. Between us.'],
    fr: ['Mon patron dit non. Moi, je tiens juste le tampon. Essaie une autre raison.', 'Le patron refuse. Moi, j’aimais bien ta raison. Entre nous.'] },
};

/** Ce que Bunbuku marmonne quand la file est vide (et l'invitation à écrire). */
export const CALME = {
  en: ['It is calm. Too calm.', 'The tea is hot, the stamp is ready, the line is empty. This is sad.', 'One word is enough. “Ramen”. “Cats”. “Castle”. I do the rest.', 'I can stamp a visa in four seconds. I only need somebody.', 'I am not asleep. I am checking the inside of my eyes.', 'You can write in English or in French. I answer in both. With an accent.'],
  fr: ['C’est calme. Trop calme.', 'Le thé est chaud, le tampon est prêt, la file est vide. C’est triste.', 'Un seul mot suffit. « Ramen ». « Chats ». « Château ». Je fais le reste.', 'Je tamponne un visa en quatre secondes. Il me faut juste quelqu’un.', 'Je ne dors pas. Je vérifie l’intérieur de mes yeux.', 'On peut m’écrire en français ou en anglais. Je réponds dans les deux. Avec un accent.'],
};

/** Les visiteurs inventés des moments creux : les compagnons de la balade 3D. À l'écran, ils sont présentés comme tels,
    jamais comme de vrais spectateurs. */
export const INVITES = [
  { bete: 'kon', nom: { en: 'Kon the fox', fr: 'Kon le renard' }, dit: { en: 'A place with other foxes, please.', fr: 'Un endroit avec d’autres renards, s’il te plaît.' },
    rep: { en: 'A fox. A thousand years of rivalry. I stamp, but I do not smile.', fr: 'Un renard. Mille ans de rivalité. Je tamponne, mais je ne souris pas.' }, lieu: 'takayama-inari-shrine' },
  { bete: 'pon', nom: { en: 'Pon, his nephew', fr: 'Pon, son neveu' }, dit: { en: 'Uncle! A visa for the rice cakes!', fr: 'Tonton ! Un visa pour les gâteaux de riz !' },
    rep: { en: 'This is my nephew. Refused. In our family, we call it education.', fr: 'C’est mon neveu. Refusé. Dans la famille, on appelle ça l’éducation.' }, non: true },
  { bete: 'chapu', nom: { en: 'Chapu the otter', fr: 'Chapu la loutre' }, dit: { en: 'Is there a river? Or a lake? Or a bowl of water?', fr: 'Il y a une rivière ? Ou un lac ? Ou un bol d’eau ?' },
    rep: { en: 'An otter who asks for little. I give a whole river.', fr: 'Une loutre qui demande peu. Je donne une rivière entière.' }, lieu: 'kamikochi' },
  { bete: 'gao', nom: { en: 'Gao the shisa', fr: 'Gao le shisa' }, dit: { en: 'I guard roofs. Do you have a roof?', fr: 'Je garde les toits. Vous avez un toit ?' },
    rep: { en: 'I have a palace. The roof is large, and very red.', fr: 'J’ai un palais. Le toit est grand, et très rouge.' }, lieu: 'shuri-castle' },
  { bete: 'fuwa', nom: { en: 'Fuwa the baby dragon', fr: 'Fuwa le bébé dragon' }, dit: { en: 'I am a dragon. A small one.', fr: 'Je suis un dragon. Un petit.' },
    rep: { en: 'Dragon, small. There is no box for that. I draw a box.', fr: 'Dragon, petit. Il n’y a pas de case pour ça. Je dessine une case.' }, lieu: 'ryuo-shrine' },
  { bete: 'saya', nom: { en: 'Saya, spirit of a tree', fr: 'Saya, l’esprit d’un arbre' }, dit: { en: '…', fr: '…' },
    rep: { en: 'She does not speak. But her leaf says: a very, very old tree.', fr: 'Elle ne parle pas. Mais sa feuille dit : un très, très vieil arbre.' }, lieu: 'yakushima' },
  { bete: 'chapu', nom: { en: 'Chapu the otter', fr: 'Chapu la loutre' }, dit: { en: 'I can swim to the island by myself.', fr: 'Je peux nager toute seule jusqu’à l’île.' },
    rep: { en: 'It is 358 kilometres. I believe you. I still add a boat ticket.', fr: 'C’est à 358 kilomètres. Je te crois. J’ajoute quand même un billet de bateau.' }, lieu: 'aogashima' },
  { bete: 'kon', nom: { en: 'Kon the fox', fr: 'Kon le renard' }, dit: { en: 'You never saw me here.', fr: 'Tu ne m’as jamais vu ici.' },
    rep: { en: 'A fox in my register, no. I write: “a very elegant dog”.', fr: 'Un renard dans mon registre, non. J’écris : « un chien très élégant ».' }, lieu: 'tenkai-inari-shrine' },
  { bete: 'pon', nom: { en: 'Pon, his nephew', fr: 'Pon, son neveu' }, dit: { en: 'Uncle, I passed my exam!', fr: 'Tonton, j’ai eu mon examen !' },
    rep: { en: 'My nephew passed an exam. Strange. Go there and ask them to check.', fr: 'Mon neveu a réussi un examen. Bizarre. Va là-bas et demande-leur de vérifier.' }, lieu: 'dazaifu-tenman-gu' },
];

// ================ Comprendre
export const normaliser = (s) => String(s || '').normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const NON_LATIN = /[^\x00-\x7f]/;
for (const th of THEMES) {
  th.poids ??= 2;
  th.simples = new Set(); th.longs = []; th.phrases = []; th.signes = [];
  for (const m of th.mots.split(/\s+/)) {
    if (NON_LATIN.test(m)) th.signes.push(m.replace(/️/g, ''));
    else if (m.includes('_')) th.phrases.push(` ${m.replace(/_/g, ' ')} `);
    else { th.simples.add(m); if (m.length >= 6) th.longs.push(m); }
  }
}
// « le, je, pour, veux… » : la personne écrit en français
const FRANCAIS = new Set('je j tu il elle on nous vous le la les l un une des du de d au aux et est suis veux voudrais aimerais pour avec dans sur mon ma mes ton ta tes manger voir aller faire boire visiter decouvrir dormir vivre bonjour salut coucou merci chat chats chateau neige mer montagne tres trop c qu parce que pas ne'.split(' '));
export function langueDe(texte, parDefaut = 'en') {
  const mots = normaliser(texte).split(/[^a-z]+/).filter(Boolean);
  const fr = mots.filter((m) => FRANCAIS.has(m)).length;
  if (/[àâçéèêëîïôûùœ]/i.test(texte)) return 'fr';
  const en = mots.filter((m) => /^(i|to|the|and|my|want|of|in|with|for|you|is|see|eat|go|a|it|me|from|love|like)$/.test(m)).length;
  return fr > en ? 'fr' : en > 0 || mots.length > 1 ? 'en' : parDefaut;
}

/** Les thèmes reconnus dans un message, du plus sûr au moins sûr. */
export function themesDe(texte) {
  const s = normaliser(texte), mots = s.split(/[^a-z0-9]+/).filter(Boolean), suite = ` ${mots.join(' ')} `;
  const brut = String(texte).normalize('NFKC').replace(/️/g, '');
  const trouves = [];
  THEMES.forEach((th, ordre) => {
    let n = 0;
    for (const m of mots) {
      if (th.simples.has(m)) n += 1;
      else if (m.length >= 7 && th.longs.some((l) => proches(m, l))) n += 0.8; // une faute de frappe
    }
    for (const p of th.phrases) if (suite.includes(p)) n += 1.3;
    for (const g of th.signes) if (brut.includes(g)) n += /\p{Extended_Pictographic}|\p{RI}/u.test(g) ? 0.6 : 1.2;
    if (n) trouves.push({ th, points: n * th.poids, ordre });
  });
  return trouves.sort((a, b) => b.points - a.points || a.ordre - b.ordre).map((x) => x.th);
}

// Les mots trop communs d'un nom de lieu : ils ne désignent pas ce lieu à eux seuls
const GENERIQUES = new Set(('shrine temple castle falls waterfall lake bridge park island gorge mount mountain jinja jingu taisha onsen pond beach coast valley '
  + 'garden station tower village festival cape river cave great buddha statue statues forest ruins museum open history sculpture peace silver'
  + ' wind snow blue hell hells hill ghost human royal view land hotel annex rainbow peninsula farm road church fort tree walkway crater tunnel inari'
  + ' historic dunes sand onion thirty buddhas aquarium fishing sanctuary scarecrow camphor wisteria sakura white').split(' '));
let index = null;
function indexer(lieux) {
  const m = new Map();
  for (const l of lieux) {
    const nom = normaliser(l.nom.en);
    const cles = nom.split(/[^a-z]+/).filter((x) => x.length >= 5 && !GENERIQUES.has(x));
    cles.push(nom.replace(/[^a-z]/g, ''));
    for (const k of cles) { if (!m.has(k)) m.set(k, []); m.get(k).push(l); }
    if (l.nom.ja) m.set(l.nom.ja, [l]);
  }
  index = { taille: lieux.length, m };
}
function lieuxNommes(texte, lieux) {
  if (!index || index.taille !== lieux.length) indexer(lieux);
  const s = normaliser(texte), mots = s.split(/[^a-z]+/).filter((x) => x.length >= 5);
  const colle = s.replace(/[^a-z]/g, '');
  for (const k of [colle, ...mots]) if (index.m.has(k)) return index.m.get(k);
  for (const k of mots) if (k.length >= 7) for (const [c, l] of index.m) if (c.length >= 7 && proches(k, c)) return l;
  for (const [c, l] of index.m) if (NON_LATIN.test(c) && String(texte).includes(c)) return l;
  return null;
}

// ---- Ne pas se répéter : chaque liste de répliques est battue comme un jeu de cartes
const paquets = new Map();
function tirer(cle, liste) {
  let p = paquets.get(cle);
  if (!p?.length) { p = liste.map((x, i) => i).sort(() => Math.random() - 0.5); paquets.set(cle, p); }
  return liste[p.pop()];
}

/**
 * La réponse de Bunbuku : { ok, texte (sa réplique), langue, lieu (un lieu de la carte, ou null s'il refuse), theme }.
 * options : { langue ('en' par défaut), lieux (tous), vus (Map id → nombre de passages aujourd'hui), retour (déjà refusé
 *   une fois : il passe), avis ('oui' | 'non' : la décision de l'animateur) }
 */
export function repondre(message, { langue = 'en', lieux, vus = new Map(), retour = false, avis = null }) {
  const L = langueDe(message, langue) === 'fr' ? 'fr' : 'en';
  const permis = lieux.filter((l) => !JAMAIS.has(l.id));
  const parId = new Map(permis.map((l) => [l.id, l]));
  // le lieu le moins visité aujourd'hui, au hasard parmi eux
  const choisir = (liste) => {
    if (!liste.length) return null;
    const min = Math.min(...liste.map((l) => vus.get(l.id) || 0));
    const moins = liste.filter((l) => (vus.get(l.id) || 0) === min);
    return moins[Math.floor(Math.random() * moins.length)];
  };
  const remplir = (t, extra = {}) => t.replace('{total}', permis.length).replace('{pref}', extra.pref || '');
  const themes = themesDe(message);
  const nommes = lieuxNommes(message, permis)?.filter((l) => parId.has(l.id)) || [];
  const pref = prefectureDans(message) ?? prefectureApprochee(message);
  const dansPref = pref ? permis.filter((l) => l.prefecture === pref) : [];
  let th = themes[0] || null;

  // ---- Refuser
  if (th?.non && retour) th = themes.find((x) => !x.non) || null;
  const vide = !themes.length && !nommes.length && !pref;
  const question = /\?\s*$/.test(message);
  const refuse = avis ? avis === 'non' : !retour && (th?.non || (vide && !question && Math.random() < 0.3));
  if (refuse && avis) return { ok: false, texte: tirer(`patron-non-${L}`, PATRON.non[L]), langue: L, lieu: null, theme: null };
  if (refuse) {
    const liste = th?.non ? th[L] : INCONNU_NON[L];
    return { ok: false, texte: remplir(tirer(`non-${th?.non ? th.id : ''}-${L}`, liste)), langue: L, lieu: null, theme: th?.id || null };
  }
  if (th?.non) th = themes.find((x) => !x.non) || null;

  // ---- Accepter : le lieu d'abord (nommé, sinon dans la préfecture nommée, sinon un lieu du thème), puis la réplique
  let lieu = choisir(nommes), texte = null;
  const duTheme = (th?.lieux || []).map((id) => parId.get(id)).filter(Boolean);
  const grandeRegion = th && ['tokyo', 'kyoto', 'osaka', 'hokkaido', 'okinawa'].includes(th.id);
  if (!lieu && dansPref.length && !grandeRegion) lieu = choisir(duTheme.filter((l) => l.prefecture === pref)) || choisir(dansPref);
  if (avis) texte = tirer(`patron-oui-${L}`, PATRON.oui[L]);
  else if (retour) texte = tirer(`retour-${L}`, RETOUR[L]);
  else if (nommes.length && (!th || th.poids <= 2)) texte = tirer(`nomme-${L}`, LIEU_NOMME[L]);
  else if (dansPref.length && (!th || (th.poids <= 2 && !grandeRegion))) texte = remplir(tirer(`pref-${L}`, PREFECTURE_NOMMEE[L]), { pref: PREFECTURES[pref][L] || PREFECTURES[pref].en });
  else if (th) {
    const possibles = th[L].filter((r) => !Array.isArray(r) || !lieu || lieu.id === r[1]);
    const r = possibles.length ? tirer(`${th.id}-${L}-${possibles.length}-${lieu ? 'x' : ''}`, possibles) : null;
    if (Array.isArray(r)) { texte = r[0]; lieu ||= parId.get(r[1]); } else texte = r;
  } else if (question) texte = tirer(`question-${L}`, QUESTION[L]);
  texte ||= tirer(`inconnu-${L}`, INCONNU[L]);
  lieu ||= choisir(duTheme) || choisir(permis);
  return { ok: true, texte: remplir(texte), langue: L, lieu, theme: th?.id || null };
}

/** La mission d'un lieu : { role, fait } dans la langue demandée. */
export function missionDe(l, langue) {
  const i = langue === 'fr' ? 1 : 0, m = MISSIONS[l.id];
  return m ? { role: m[i], fait: m[2 + i] } : { role: (CATEGORIES[l.categorie] || CATEGORIES.Other)[i], fait: '' };
}
