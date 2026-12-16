// ================================================================
//  Le live « Your Japanese Village » : ce que disent Bunbuku, le chef du village, et le haut-parleur (2026-12-16).
//  Quelqu'un écrit ce qu'il aime ou ce qu'il sait faire. On y cherche un SUJET (ses mots, en anglais et en français ; sinon, les
//  thèmes du live « Visa », ../visa/repliques.js), le sujet donne un métier (metiers.js) et une blague. Aucune IA : tout est écrit
//  d'avance, et rien n'est inventé sur la personne. Le ton : court, pince-sans-rire, gentil ; jamais un non, au pire un balai.
//
//  Le texte affiché et le texte dit peuvent différer : « ⟦à l'écran|à la voix⟧ » (les mots de la personne s'affichent entre
//  guillemets, la voix dit « ça » : elle ne répète jamais le chat). En français, rien ne dit si la personne est un homme ou une femme.
//  Une blague « metier|… » ne sert que pour ce métier-là.
// ================================================================
import { decouper, nomDit } from '/visa/personnel.js';
import { langueDe, normaliser, themesDe } from '/visa/repliques.js';
import { verifier } from '/visa/filtre.js';
import { LES_METIERS, METIERS } from './metiers.js';

const SUJETS = [
  { id: 'chat', m: ['chats'], t: 'chat', mots: 'cat cats kitty kitties kitten kittens meow neko chat chats chaton chatons minou miaou 猫 ねこ ネコ 🐱 🐈 😺 😻',
    en: ['The cats voted. You are in. They want dinner at six.', 'Careful. Here you do not own a cat. A cat owns you.', 'We have three cats. None of them works. You will fit in.'],
    fr: ['Les chats ont voté. C’est oui. Ils dînent à six heures.', 'Attention. Ici, on n’a pas un chat. C’est le chat qui t’a.', 'On a trois chats. Aucun ne travaille. Tu vas leur plaire.'] },
  { id: 'chien', m: ['nuit', 'garde', 'chats'], t: 'chien', mots: 'dog dogs doggo puppy puppies shiba corgi husky chien chiens chiot chiots toutou 犬 いぬ 🐶 🐕 🐩',
    en: ['We have no dog. You will have to bark a little.', 'We asked for a dog. We got you. Nobody is angry.', 'Please, not a word to the cats.'],
    fr: ['On n’a pas de chien. Il faudra aboyer un peu.', 'On voulait un chien. On t’a, toi. Personne n’est fâché.', 'S’il te plaît, pas un mot aux chats.'] },
  { id: 'animaux', m: ['riz', 'kakashi', 'chats'], t: 'animaux cerf singe cheval oiseau renard dragon ours', mots: 'animal animals horse horses deer bird birds rabbit bunny fox bear monkey panda snake frog cow pig hamster penguin duck animaux cheval chevaux cerf oiseau oiseaux lapin renard singe serpent grenouille vache cochon canard pingouin dinosaur dinosaurs dino dinos bee bees butterfly butterflies insect insects wolf wolves tiger lion elephant giraffe unicorn dinosaure dinosaures abeille abeilles papillon papillons insecte insectes loup loups tigre lions licorne 🦖 🦈 🐝 🦄 🐰 🦊 🐻 🐼 🐸 🐮 🐷 🦌 🐦 🐴 🐢',
    en: ['The animals here are very polite. Except the crows.', 'Last night a deer ate my hat. You two should talk.', 'I am an animal too. Go on, I like you.'],
    fr: ['Ici, les animaux sont très polis. Sauf les corbeaux.', 'Cette nuit, un cerf a mangé mon chapeau. Va lui parler.', 'Moi aussi, je suis un animal. Continue, tu me plais.'] },
  { id: 'cuisine', m: ['soba', 'riz'], t: 'manger ramen sushi piquant konbini burger', mots: 'food foods foodie eat eating hungry cook cooking cooks chef kitchen recipe recipes noodle noodles ramen soba udon sushi pizza pasta burger burgers fries chicken cheese curry bread meat manger cuisine cuisiner cuisinier cuisiniere faim bouffe nourriture nouilles pates fromage poulet pain viande raclette crepes frites soup soups bacon egg eggs fruit fruits avocado tacos taco soupe soupes oeuf oeufs 食べ物 ラーメン 寿司 🍜 🍣 🍕 🍔 🍟 🍱 🍛 🍳 🍝 🧀 🥖',
    en: ['The last cook left. With the soup.', 'We have one restaurant, and everybody has an opinion.', 'You like to eat. Here, we cook first.', 'soba|The water is boiling. It has been boiling since Tuesday.'],
    fr: ['La dernière personne qui cuisinait est partie. Avec la soupe.', 'On a un restaurant, et chacun a son avis.', 'Tu aimes manger. Ici, d’abord, on cuisine.', 'soba|L’eau est en train de bouillir. Depuis mardi.'] },
  { id: 'sucre', m: ['mochi'], t: 'sucre', mots: 'sweet sweets cake cakes chocolate dessert desserts candy candies sugar cookie cookies donut donuts donuts pastry mochi pancake pancakes ice_cream icecream gateau gateaux chocolat bonbon bonbons glace glaces patisserie patisseries sucre sucreries nutella 🍰 🎂 🍫 🍩 🍪 🍭 🍦 🍡 🧁 🍬',
    en: ['Here, dessert is hit with a hammer. You will love it.', 'We have cake. First, you hit it for two hours.', 'Sugar first, questions later. I like that.'],
    fr: ['Ici, le dessert, on tape dessus. Tu vas adorer.', 'On a du gâteau. D’abord, il faut taper dessus deux heures.', 'Le sucre d’abord, les questions après. Ça me va.'] },
  { id: 'boire', m: ['the'], t: 'boire', mots: 'tea coffee matcha drink drinks drinking beer wine sake juice latte cappuccino boire cafe cafes biere bieres vin jus boisson boissons apero thé お茶 抹茶 コーヒー 🍵 ☕ 🍺 🍷 🍶 🧋',
    en: ['Coffee is a rumour here. Tea is the law.', 'Tea is at four. And at five. And all night.', 'You drink, we pour. This can work.'],
    fr: ['Ici, le café est une rumeur. Le thé, c’est la loi.', 'Le thé est à quatre heures. Et à cinq. Et toute la nuit.', 'Tu bois, on verse. Ça peut marcher.'] },
  { id: 'dormir', m: ['kakashi'], t: 'dormir ennui', mots: 'sleep sleeping sleepy nap naps napping bed tired lazy rest resting nothing idk chill chilling relax relaxing netflix dodo dormir sieste siestes lit fatigue paresse rien flemme repos chiller glander canape monday mondays lundi lundis 寝る 😴 🛌 💤 🥱',
    en: ['Nothing? Perfect. I was looking for an expert.', 'There is a job where you only stand. You may close your eyes.', 'You sleep well. The birds will not see the difference.'],
    fr: ['Rien ? Parfait. Il me fallait quelqu’un de qualifié.', 'Il y a un métier où on reste debout. On peut fermer les yeux.', 'Tu dors bien. Les oiseaux ne verront pas la différence.'] },
  { id: 'jeux', m: ['ninja', 'nuit', 'courrier'], t: 'jeux', mots: 'game games gaming gamer gamers videogames playstation ps4 ps5 xbox nintendo switch minecraft fortnite roblox valorant league gta zelda mario chess play playing jeu jeux jouer gameur gameuse manette echecs console consoles ゲーム 🎮 🕹 ♟ 🎲',
    en: ['Here you have one life, and no save button.', 'This village has one level. It is a hard one.', 'You play all night? We can use that.'],
    fr: ['Ici, tu as une seule vie, et pas de sauvegarde.', 'Ce village n’a qu’un niveau. Il est difficile.', 'Tu joues toute la nuit ? Ça peut servir.'] },
  { id: 'anime', m: ['ninja'], t: 'anime naruto', mots: 'anime animes manga mangas otaku cosplay naruto ghibli totoro luffy goku weeb アニメ 漫画',
    en: ['You have watched a lot of training. Now you do some.', 'In real life, nobody explains their attack first.', 'You may run with your arms behind you. Once.'],
    fr: ['Tu as vu beaucoup d’entraînements. Au tien, maintenant.', 'Dans la vraie vie, personne n’explique son attaque avant.', 'Tu peux courir les bras en arrière. Une fois.'] },
  { id: 'musique', m: ['musique', 'taiko', 'danse'], t: '', mots: 'music musician guitar piano violin flute bass rap rock jazz kpop jpop song songs dj concert concerts spotify band musique musicien musicienne guitare violon rappeur chanson chansons orchestre batteur bts blackpink taylor_swift beyonce metallica radio rapper techno house_music 音楽 🎵 🎶 🎸 🎹 🎧 🎻 🎺 🎷',
    en: ['We have one song. You will play it until spring.', 'Music! The neighbours have already complained.', 'The last one only knew one note. It was a good note.'],
    fr: ['On a une chanson. Tu la joueras jusqu’au printemps.', 'De la musique ! Les voisins se plaignent déjà.', 'Avant toi, on avait une seule note. Une bonne note.'] },
  { id: 'chanter', m: ['musique', 'danse'], t: '', poids: 1.2, mots: 'sing sings singing singer karaoke choir chanter chant chante chanteur chanteuse chorale 歌 カラオケ 🎤',
    en: ['The mountain will sing back. It is a little flat.', 'Sing softly. The roof is only straw.', 'We tried karaoke once. The crows moved out.'],
    fr: ['La montagne te répondra. Elle chante un peu faux.', 'Chante doucement. Le toit est en paille.', 'On a essayé le karaoké. Les corbeaux ont déménagé.'] },
  { id: 'danser', m: ['danse'], t: '', poids: 1.2, mots: 'dance dances dancing dancer dancers ballet salsa hiphop breakdance danse danser danses danseur danseuse ダンス 踊り 💃 🕺 🩰',
    en: ['We have one dance. Four steps, three hours.', 'Good. The stage is new, and nobody dares.', 'Dance slowly. The drum is old.'],
    fr: ['On a une seule danse. Quatre pas, trois heures.', 'Très bien. La scène est neuve, et personne n’ose.', 'Danse doucement. Le tambour est vieux.'] },
  { id: 'sport', m: ['mochi', 'garde', 'courrier'], t: 'sport', mots: 'sport sports gym fitness workout training football soccer basketball basket baseball volleyball handball tennis golf boxing boxe judo karate wrestling mma muscle muscles weights yoga skate skateboard skateboarding rugby foot muscu musculation athlete gymnastics gymnastique 🏀 ⚽ 🏋 💪 🎾 🏐 🥊 🥋 🏈',
    en: ['You have muscles. We have stairs.', 'The village sport is carrying water. Welcome to the team.', 'mochi|No gym here. Only a very heavy hammer.', 'garde|Stand there, and look strong. That is the whole job.'],
    fr: ['Tu as des muscles. On a des escaliers.', 'Le sport du village, c’est porter de l’eau. Bienvenue dans l’équipe.', 'mochi|Pas de salle de sport ici. Mais un maillet très lourd.', 'garde|Reste là, et prends l’air fort. C’est tout le métier.'] },
  { id: 'vitesse', m: ['courrier'], t: 'voiture velo', mots: 'run running runner marathon fast speed car cars drive driving driver racing race drift moto motorcycle motorbike bike biking cycling bicycle formula delivery truck courir course courses vite vitesse voiture voitures conduire moto motos velo livraison livreur camion 🏃 🏎 🚗 🏍 🚲 🛵 🏁',
    en: ['The bus comes on Tuesdays. You come every ten minutes.', 'No engine here. Only your feet, and a letter for my aunt.', 'Fast? My letters have been waiting since last year.'],
    fr: ['Le bus passe le mardi. Toi, toutes les dix minutes.', 'Pas de moteur ici. Tes pieds, et une lettre pour ma tante.', 'Tu vas vite ? Mon courrier attend depuis l’an dernier.'] },
  { id: 'voyage', m: ['courrier', 'nuit', 'toit'], t: 'train visiter pays', mots: 'travel travels traveling travelling traveler traveller trip trips adventure adventures explore exploring world plane airplane flight train trains holiday holidays vacation camping voyage voyager voyages aventure aventures avion monde vacances explorer 旅行 ✈️ 🌍 🌎 🌏 🚂 🚅 🧳 🏕',
    en: ['You love to travel. The village is small. You will see it often.', 'Welcome to the end of the road. You may unpack.', 'You wanted far away. This is it. There is soup.'],
    fr: ['Tu aimes voyager. Le village est petit. Tu le verras souvent.', 'Bienvenue au bout de la route. Tu peux défaire ton sac.', 'Tu voulais aller loin. C’est ici. Il y a de la soupe.'] },
  { id: 'art', m: ['peintre', 'the'], t: 'art photo', mots: 'art arts draw drawing drawings draws paint painting painter artist sketch design designer photo photos photography photographer camera picture pictures movie movies film films cinema video videos editing sewing craft crafts pottery knitting dessin dessins dessiner peindre peinture artiste photographie photographe couture poterie tricot theatre knit crochet crocheting tricoter broder broderie théâtre calligraphy calligraphie 絵 写真 🎨 🖌 📷 📸 🎬 🖼 🧶',
    en: ['Paint the mountain. It does not move, it is a good model.', 'My portrait is not finished. They only painted the hat.', 'All our paintings show a cat. We would like a second idea.'],
    fr: ['Peins la montagne. Elle ne bouge pas, c’est un bon modèle.', 'Mon portrait n’est pas fini. On a juste peint le chapeau.', 'Tous nos tableaux montrent un chat. Il nous faudrait une autre idée.'] },
  { id: 'lire', m: ['lampes', 'the'], t: '', mots: 'read reads reading reader book books novel novels write writing writer poetry poem poems library lire lis livre livres lecture ecrire ecriture roman romans poesie poeme poemes bibliotheque 本 読書 📚 📖 ✍️',
    en: ['We have one book. It is the tax register.', 'Please do not tell me the end.', 'lampes|You read at night. So you need light. So do we.'],
    fr: ['On a un livre. C’est le registre des impôts.', 'S’il te plaît, ne me raconte pas la fin.', 'lampes|Tu lis la nuit. Il te faut de la lumière. À nous aussi.'] },
  { id: 'etude', m: ['balai', 'the'], t: 'etudier', mots: 'study studying school student teacher teaching teach math maths mathematics science sciences physics chemistry biology learn learning language languages professor homework exam exams university college etude etudes etudier ecole etudiant etudiante prof profs professeur apprendre langue langues physique chimie biologie lycee fac devoirs 勉強 📝 🎓 🔬 ✏️',
    en: ['You learn fast? My name is Bunbuku. There will be a test.', 'balai|In Japan, the pupils clean the school. First lesson: the broom.', 'the|First lesson: tea. Second lesson: more tea.'],
    fr: ['Tu apprends vite ? Je m’appelle Bunbuku. Il y aura un contrôle.', 'balai|Au Japon, les élèves nettoient l’école. Première leçon : le balai.', 'the|Première leçon : le thé. Deuxième leçon : encore du thé.'] },
  { id: 'code', m: ['lampes', 'ninja'], t: 'robot futur', mots: 'code coding coder programming programmer computer computers laptop developer software tech technology internet wifi phone phones hacker hacking python javascript robot robots robotics engineer engineering excel ai informatique ordinateur ordinateurs programmation developpeur developpeuse telephone ingenieur technologie 💻 🖥 📱 🤖',
    en: ['Here, the internet arrives on foot.', 'We have no bugs. We have beetles. They are very nice.', 'lampes|You fix computers. We have a lamp. Turn it off and on again.'],
    fr: ['Ici, internet arrive à pied.', 'On n’a pas de bugs. On a des scarabées. Très gentils.', 'lampes|Tu répares des ordinateurs. On a une lampe. Éteins, rallume.'] },
  { id: 'sante', m: ['onsen'], t: '', mots: 'nurse nursing doctor medicine medical massage caring hospital dentist therapy therapist psychology help helping volunteer health healing infirmier infirmiere medecin medecine docteur soin soins soigner aider sante hopital psychologie kine 🩺 💊 🏥',
    en: ['You take care of everybody. Tonight, hot water takes care of you.', 'Our doctor knows one medicine. It is forty-two degrees.', 'Sit down. Here, nobody will ask you for anything.'],
    fr: ['Tu t’occupes de tout le monde. Ce soir, l’eau chaude s’occupe de toi.', 'Ici, on connaît un seul médicament. Il est à quarante-deux degrés.', 'Assieds-toi. Ici, personne ne te demandera rien.'] },
  { id: 'menage', m: ['balai'], t: '', mots: 'clean cleaning cleaner tidy tidying organize organizing organized dishes laundry vacuum menage nettoyer nettoyage ranger rangement propre proprete balayer vaisselle lessive repassage 掃除 🧹 🧼 🧽',
    en: ['The leaves fall all day. You will never run out of work.', 'You like to clean. Please do not look under my desk.', 'Take the broom. It is the good one.'],
    fr: ['Les feuilles tombent toute la journée. Tu ne manqueras de rien.', 'Tu aimes nettoyer. Ne regarde pas sous mon bureau.', 'Prends le balai. C’est le bon.'] },
  { id: 'nature', m: ['jardin', 'riz'], t: 'fleurs foret bambou sakura automne', mots: 'garden gardens gardening gardener plant plants flower flowers rose tree trees nature forest forests outdoors outside sakura leaves autumn spring jardin jardins jardinage jardiner jardinier plante plantes fleur fleurs arbre arbres foret forets automne printemps dehors 花 森 自然 🌱 🌳 🌸 🌷 🌿 🪴 🌻 🍁 🌲 🌺 bonsai bonsais mushroom mushrooms champignon champignons vegetables legumes farm farming farmer',
    en: ['Plants listen. Do not tell them everything.', 'Here everything grows. Once, even my sandals.', 'jardin|The pine tree is older than all of us. Do not rush it.'],
    fr: ['Les plantes écoutent. Ne leur raconte pas tout.', 'Ici, tout pousse. Une fois, même mes sandales.', 'jardin|Le pin est plus vieux que nous tous. Ne le brusque pas.'] },
  { id: 'beaute', m: ['jardin', 'peintre'], t: 'shopping kawaii', mots: 'hair hairs haircut hairdresser barber makeup make_up beauty nails fashion clothes skincare style outfit outfits shopping shoes cheveux coiffure coiffer coiffeur coiffeuse maquillage beaute ongles mode vetements chaussures 💄 💅 👗 👠 💇 🛍',
    en: ['jardin|You do hair, I have a pine tree. Same job, no complaints.', 'jardin|Our client is a pine. It wants short sides.', 'Very stylish. The mud will be honoured.', 'Nobody has looked this good here since the last wedding.'],
    fr: ['jardin|Tu coiffes, j’ai un pin. Même métier, zéro réclamation.', 'jardin|Notre client est un pin. Il veut court sur les côtés.', 'Quel style. La boue sera très honorée.', 'Personne n’a eu autant d’allure ici depuis le dernier mariage.'] },
  { id: 'peche', m: ['peche'], t: 'plage lac bateau ile pont', mots: 'fish fishes fishing fisherman ocean oceans sea water river rivers lake boat boats sailing beach beaches surf surfing diving dive whale dolphin island mermaid peche pecher pecheur poisson poissons mer ocean riviere lac bateau bateaux voile plage plages plonger plongee ile dauphin eau swim swimming natation nager pool piscine 海 魚 釣り 🎣 🐟 🐠 🌊 🐬 🐳 ⛵ 🏖 🏄 shark sharks whales dolphins octopus turtle turtles requin requins baleine baleines dauphins poulpe tortue tortues crab crabs crabe crabes',
    en: ['There is one fish in the pond. His name is Kenji. Be nice.', 'Here we catch the fish, we say sorry, we put it back.', 'The sea is far. We have a pond. It tries hard.'],
    fr: ['Il y a un seul poisson dans l’étang. Il s’appelle Kenji. Sois sympa.', 'Ici, on attrape le poisson, on s’excuse, on le remet à l’eau.', 'La mer est loin. On a un étang. Il fait de son mieux.'] },
  { id: 'construire', m: ['toit'], t: '', mots: 'build building builds builder house houses home architecture architect lego wood woodwork woodworking diy fix fixing repair repairing tools construction carpenter carpentry mechanic construire construction maison maisons batir batiment bricoler bricolage bois reparer travaux outils architecte menuisier mecanique mecano 🔨 🏠 🪚 🛠 🔧 🧱 🏗',
    en: ['The roof is straw. The wind has ideas. Go up.', 'Are you afraid of heights? Do not answer. Go up.', 'Our roofs are tied with rope. No nails. Only trust.'],
    fr: ['Le toit est en paille. Le vent a des idées. Monte.', 'Tu as le vertige ? Ne réponds pas. Monte.', 'Nos toits tiennent avec des cordes. Pas un clou. De la confiance.'] },
  { id: 'argent', m: ['riz', 'soba'], t: 'argent', mots: 'money rich cash crypto bitcoin business invest investing investment stocks trading bank banker billionaire millionaire entrepreneur sales selling marketing accounting argent riche fric thune thunes bourse banque entreprise vendre vente commerce comptable お金 💰 💸 🤑 💵',
    en: ['Here we count in rice. You will be rich by autumn.', 'A banker came here once. Now he makes soup. He smiles.', 'The village safe holds one umbrella. Do not tell.'],
    fr: ['Ici, on compte en riz. Cet automne, c’est la fortune.', 'Un banquier est venu, un jour. Il fait de la soupe. Il sourit.', 'Dans le coffre du village, il y a un parapluie. N’en parle pas.'] },
  { id: 'amour', m: ['the', 'danse'], t: 'mariage ex', poids: 0.35, mots: 'love loves girlfriend boyfriend wife husband kiss kisses romance romantic wedding dating crush heart couple hug hugs amour amoureux copine copain mari epouse bisou bisous coeur calin calins mariage 愛 恋 ❤️ 💕 💖 😍 🥰 💘 😘 💑',
    en: ['Love is easy. Try sharing an umbrella.', 'The cats have noticed. They are happy for you.', 'We have one bench for that. It is usually me on it.'],
    fr: ['L’amour, c’est facile. Essaie de partager un parapluie.', 'Les chats ont remarqué. Ils sont contents pour toi.', 'On a un banc pour ça. En général, c’est moi qui suis dessus.'] },
  { id: 'famille', m: ['soba', 'the'], t: 'famille', mots: 'family mom mum mommy dad daddy mother father parents kids kid children child baby babies son daughter brother sister grandma grandpa grandmother famille maman papa mere pere enfants enfant bebe bebes fils fille frere soeur mamie papi grand_mere 家族 👶 👪 👵 👴',
    en: ['Bring them all. There is soup.', 'Here everybody is my cousin. It is practical.', 'Call your mother first. Then we start.'],
    fr: ['Amène tout le monde. Il y a de la soupe.', 'Ici, tout le monde est mon cousin. C’est pratique.', 'Appelle d’abord ta mère. Ensuite, on commence.'] },
  { id: 'nuit', m: ['nuit', 'lampes'], t: 'espace ciel', mots: 'night nights midnight star stars moon insomnia space astronomy universe planet planets galaxy nasa nuit nuits etoile etoiles lune insomnie soir espace astronomie univers planete planetes ciel walking_at_night night_walk night_walks at_night balade_la_nuit la_nuit marcher_la_nuit 夜 星 月 🌙 ⭐ 🌌 🌕 🪐 🌠',
    en: ['Count the stars, and tell me if one is missing.', 'You are awake at night? Then the village can sleep.', 'nuit|Walk, and knock two pieces of wood. It means all is well.'],
    fr: ['Compte les étoiles, et dis-moi s’il en manque une.', 'La nuit, tu ne dors pas ? Alors le village peut dormir.', 'nuit|Marche, et frappe deux bouts de bois. Ça veut dire : tout va bien.'] },
  { id: 'peur', m: ['nuit', 'ninja'], t: 'fantome', mots: 'ghost ghosts horror scary halloween zombie zombies vampire vampires spooky creepy monster monsters skeleton demon fantome fantomes horreur peur monstre monstres squelette 幽霊 👻 🎃 🧟 🧛 spider spiders araignee araignees clown clowns',
    en: ['The ghosts here are old. Speak clearly.', 'We have one ghost. It puts the lights out when it leaves.', 'You are not afraid? I am. You go first.'],
    fr: ['Ici, les fantômes sont vieux. Parle distinctement.', 'On a un fantôme. Il éteint la lumière en partant.', 'Tu n’as pas peur ? Moi, si. Passe devant.'] },
  { id: 'feu', m: ['lampes'], t: '', mots: 'fire candle candles light lights lamp lamps lantern lanterns bbq barbecue bonfire feu feux bougie bougies lumiere lumieres lampe lampes lanterne lanternes 🔥 火 🕯 💡 🏮',
    en: ['You may light the lanterns. Only the lanterns.', 'The roofs are straw. We will talk about distance.', 'A little light, please. Yesterday I greeted a tree.'],
    fr: ['Tu peux allumer les lanternes. Seulement les lanternes.', 'Les toits sont en paille. On va parler de distance.', 'Un peu de lumière, s’il te plaît. Hier, j’ai salué un arbre.'] },
  { id: 'neige', m: ['toit', 'lampes'], t: 'neige hokkaido', mots: 'snow snowing snowman winter cold ski skiing skis snowboard snowboarding christmas xmas ice santa neige hiver froid ski skier noel bonhomme_de_neige pere_noel 雪 冬 ❄️ ⛄ 🎿 🎄 🎅 🏂 ☃️',
    en: ['In winter we have a lot of snow, and one shovel.', 'You like the cold. Come in. Well, stay out.', 'toit|The snow is sitting on the roof. Ask it to come down.'],
    fr: ['L’hiver, on a beaucoup de neige, et une seule pelle.', 'Tu aimes le froid. Entre. Enfin, reste dehors.', 'toit|La neige s’est assise sur le toit. Demande-lui de descendre.'] },
  { id: 'pluie', m: ['riz'], t: 'pluie', mots: 'rain raining rainy umbrella storm storms thunder cloud clouds weather pluie pleuvoir orage orages parapluie nuage nuages meteo 雨 🌧 ☔ ⛈ ☁️',
    en: ['You like rain? The rice was waiting for you.', 'When it rains, everybody goes in. You go out.', 'Rain is free. We use a lot of it.'],
    fr: ['Tu aimes la pluie ? Le riz t’attendait.', 'Quand il pleut, tout le monde rentre. Toi, tu sors.', 'La pluie est gratuite. On en utilise beaucoup.'] },
  { id: 'soleil', m: ['kakashi', 'riz', 'peche'], t: 'desert', poids: 0.8, mots: 'sun sunny summer sunshine sunset sunrise heat hot warm tan soleil ete chaleur chaud bronzer ensoleille 夏 ☀️ 🌞 🌅 😎 🌴',
    en: ['You like the sun. I have a job with a very good view of it.', 'Summer here is a thousand cicadas and one fan.', 'Take a hat. No, not mine.'],
    fr: ['Tu aimes le soleil. J’ai un métier avec une très bonne vue dessus.', 'Ici, l’été, c’est mille cigales et un éventail.', 'Prends un chapeau. Non, pas le mien.'] },
  { id: 'montagne', m: ['toit', 'courrier'], t: 'montagne fuji volcan cascade grotte', mots: 'mountain mountains hiking hike hikes hiker climb climbing climber trek trekking volcano waterfall waterfalls walk walking montagne montagnes randonnee randonnees rando marche marcher grimper escalade volcan cascade cascades 山 ⛰ 🏔 🗻 🥾 🧗',
    en: ['Here, every street is a mountain.', 'The village goes up. Then it goes up again.', 'toit|You climb mountains. We have a roof.'],
    fr: ['Ici, chaque rue est une montagne.', 'Le village monte. Ensuite, il monte encore.', 'toit|Tu grimpes des montagnes. On a un toit.'] },
  { id: 'histoire', m: ['garde'], t: 'samourai chateau histoire', mots: 'history samurai samurais sword swords katana castle castles knight knights viking vikings ancient medieval museum histoire samourai samourais sabre sabres epee chateau chateaux chevalier chevaliers musee 侍 🏯 ⚔️ 🗡 🏰',
    en: ['A samurai came here once. He asked for the way out.', 'The lance is real. The danger, a little less.', 'Nobody has ever attacked us. They could not find the road.'],
    fr: ['Un samouraï est venu, un jour. Il cherchait la sortie.', 'La lance est vraie. Le danger, un peu moins.', 'Personne ne nous a jamais attaqués. On ne trouve pas la route.'] },
  { id: 'police', m: ['garde', 'nuit'], t: '', mots: 'police cop soldier soldiers security guard strong strength power protect protecting military army firefighter lawyer law justice boss leader fort forte force pouvoir proteger militaire armee policier policiere gendarme securite pompier pompiers avocat 🚓 👮 💂 🚒 🛡',
    en: ['We had a thief once. He left with a melon.', 'Stand straight. Say nothing. You are doing it already.', 'garde|The gate is always open. Guard it anyway.'],
    fr: ['Une fois, il y a eu un vol. Un melon.', 'Tiens-toi droit. Ne dis rien. Voilà, tu y es.', 'garde|La porte est toujours ouverte. Garde-la quand même.'] },
  { id: 'calme', m: ['balai', 'the'], t: 'calme temple chance longuevie', mots: 'calm quiet silence silent peace peaceful zen meditation meditate meditating pray praying temple temples shrine shrines buddha god spiritual calme silence paix tranquille mediter meditation prier sanctuaire bouddha eglise spiritualite 🧘 ⛩ 🕊 ☮️',
    en: ['Silence. At last, somebody who speaks my language.', 'Here, the loudest thing is a leaf.', 'You will like it. Nothing happens, and it happens slowly.'],
    fr: ['Le silence. Enfin quelqu’un qui parle ma langue.', 'Ici, ce qui fait le plus de bruit, c’est une feuille.', 'Tu vas aimer. Il ne se passe rien, et lentement.'] },
  { id: 'humour', m: ['kakashi', 'danse'], t: '', mots: 'joke jokes joking funny comedy comedian laugh laughing laughter meme memes fun humor humour prank blague blagues drole droles rire rigoler marrant marrante comique rigolo 🤡',
    en: ['We had a joke here in 1987. People still talk about it.', 'Tell it to the crows. They are a hard crowd.', 'Try it on the cats. If one blinks, you are very good.'],
    fr: ['Ici, il y a eu une blague en 1987. On en parle encore.', 'Raconte-la aux corbeaux. C’est un public difficile.', 'Essaie sur les chats. S’il y en a un qui cligne, c’est gagné.'] },
  { id: 'parler', m: ['courrier', 'the'], t: '', mots: 'talk talking talks speak speaking friend friends friendship people social tiktok youtube youtuber instagram streaming streamer gossip parler parle discuter bavarder ami amis amie amies potes amitie gens reseaux ragots 友達 🗣 👯 💬',
    en: ['Here, the news goes from door to door. On foot.', 'There are not many of us. You will know us all by noon.', 'courrier|You like to talk. The post was looking for you.'],
    fr: ['Ici, les nouvelles vont de porte en porte. À pied.', 'On n’est pas nombreux. À midi, tu connaîtras tout le monde.', 'courrier|Tu aimes parler. La poste te cherchait.'] },
  { id: 'fete', m: ['taiko', 'danse'], t: 'fete', mots: 'party parties partying festival festivals firework fireworks birthday celebrate celebration matsuri club clubbing fete fetes feter anniversaire soiree soirees festivals feu_d_artifice feux_d_artifice 祭 花火 🎉 🥳 🎆 🎇 🎊 🪩',
    en: ['The next party is tonight. It is always tonight.', 'You bring the noise. We bring the lanterns.', 'Our last party ended in a nap. A very good one.'],
    fr: ['La prochaine fête est ce soir. C’est toujours ce soir.', 'Tu apportes le bruit. On apporte les lanternes.', 'La dernière fête s’est finie en sieste. Une très bonne sieste.'] },
  { id: 'bruit', m: ['taiko'], t: '', poids: 1.1, mots: 'loud scream screaming shout shouting yell yelling noise noisy metal drum drums drummer angry anger fight fighting bruit bruits crier cri cris batterie colere enerve bagarre tambour tambours 🥁 😡 🤬 📢',
    en: ['You are loud. The drum was waiting for you.', 'When we are angry, we hit the drum. It has heard a lot.', 'Good. But on the stage, and in rhythm.'],
    fr: ['Tu fais du bruit. Le tambour t’attendait.', 'Ici, en colère, on tape sur le tambour. Il en a entendu.', 'Très bien. Mais sur la scène, et en rythme.'] },
  { id: 'bain', m: ['onsen'], t: 'onsen', mots: 'bath baths bathing hot_spring hot_springs onsen spa sauna pool shower jacuzzi tub bain bains source_chaude sources_chaudes piscine douche baignoire thermes 温泉 ♨️ 🛁 🛀 🧖',
    en: ['You test the water. All day. Somebody has to.', 'Put the towel on your head. Do not ask why.', 'Forty-two degrees. You go in slowly. You leave in spring.'],
    fr: ['Tu testes l’eau. Toute la journée. Il faut bien.', 'La serviette se met sur la tête. Ne demande pas pourquoi.', 'Quarante-deux degrés. On entre doucement. On sort au printemps.'] },
  { id: 'ferme', m: ['riz'], t: '', mots: 'farm farms farmer farming rice tractor vegetable vegetables veggies fruit fruits vegan vegetarian potato potatoes banana apple ferme fermes agriculteur agricultrice agriculture fermier fermiere riz legume legumes tracteur potager vegetarien patate patates pomme banane 米 🌾 🥕 🍅 🚜 🍎 🍌 🥑 🍓 🥔 🍉',
    en: ['They say growing rice takes eighty-eight steps. This is step one.', 'Take off your shoes. It is mostly mud.', 'The frogs will explain. They have been here longer.'],
    fr: ['On dit que le riz demande quatre-vingt-huit étapes. Voici la première.', 'Enlève tes chaussures. C’est surtout de la boue.', 'Les grenouilles t’expliqueront. Elles sont là depuis plus longtemps.'] },
  { id: 'moi', m: ['danse', 'garde', 'peintre'], t: '', poids: 0.5, mots: 'me myself handsome beautiful pretty perfect king queen princess prince moi beau belle parfait parfaite roi reine princesse 👑 💁',
    en: ['You love yourself. That is one vote.', 'A royal visit. I would have swept.', 'So much confidence. Keep some for winter.'],
    fr: ['Tu t’aimes. Ça fait déjà une voix.', 'Une visite royale. J’aurais passé le balai.', 'Quelle confiance. Gardes-en pour l’hiver.'] },
  { id: 'tout', m: ['balai', 'riz', 'courrier'], t: 'hasard', poids: 0.6, mots: 'everything anything everyone everybody all many lots tout tous toutes nimporte n_importe_quoi plein beaucoup',
    en: ['Everything is a lot. We will start with one corner.', 'All of it? Then you will not mind the hours.', 'balai|Everything? Good. We start with the leaves.'],
    fr: ['Tout, c’est beaucoup. On va commencer par un coin.', 'Tout ? Alors les horaires ne te feront pas peur.', 'balai|Tout ? Très bien. On commence par les feuilles.'] },
  { id: 'crime', m: ['garde'], t: 'voler donne fuir', mots: 'steal stealing thief thieves rob robbing robber robbery cheat cheating bandit pirate pirates mafia gangster voler voleur voleuse voleurs tricher tricheur braquage braquer 🦹 🏴‍☠️',
    en: ['Then you will guard the door. You know all the tricks.', 'So honest. The cash box is empty. I checked.', 'Perfect. Now stop the others.'],
    fr: ['Alors tu garderas la porte. Tu connais tous les trucs.', 'Quelle franchise. La caisse est vide. J’ai vérifié.', 'Parfait. Maintenant, arrête les autres.'] },
  { id: 'toilettes', m: ['balai', 'jardin'], t: 'pipi toilettes', mots: 'toilet toilets poop pooping pee peeing fart farting farts bathroom caca pipi toilette toilettes prout prouts pet pets うんち 💩 🚽 🧻',
    en: ['Second door on the left. Then we talk.', 'Our toilet seat is heated. It is our only luxury.', 'So honest. Please stay away from the pond.'],
    fr: ['Deuxième porte à gauche. Après, on parle.', 'Ici, le siège est chauffant. C’est notre seul luxe.', 'Quelle franchise. Reste loin de l’étang, s’il te plaît.'] },
  { id: 'travail', m: ['riz', 'toit', 'balai'], t: 'travail', poids: 0.8, mots: 'work works working worker job jobs office career engineer travail travailler travaille boulot bureau carriere taf bosser 仕事 👔 💼',
    en: ['You like work. Nobody has ever written that before.', 'You start at four. In the morning. The rooster is late.', 'No meetings here. Only mud, and lunch.'],
    fr: ['Tu aimes travailler. Personne n’avait jamais écrit ça.', 'Tu commences à quatre heures. Du matin. Le coq est en retard.', 'Pas de réunions ici. De la boue, et le déjeuner.'] },
  { id: 'cacher', m: ['ninja'], t: 'ninja', mots: 'hide hiding hidden secret secrets ninja ninjas spy spies invisible shadow sneak sneaking stealth cacher cache cachette espion espionne ombre discret discrete 忍者 🥷 🕵',
    en: ['I did not see you arrive. Good start.', 'Very good. Do not tell me where you stand.', 'Maybe we have ten ninjas. Nobody knows.'],
    fr: ['Je ne t’ai pas vu arriver. Bon début.', 'Très bien. Ne me dis pas où tu te mets.', 'On a peut-être dix ninjas. Personne ne sait.'] },
  { id: 'magie', m: ['lampes', 'ninja'], t: '', mots: 'magic magical magician wizard witch potter hogwarts unicorn fantasy tarot astrology magie magique magicien sorcier sorciere licorne fantastique astrologie 🪄 🧙 🦄 🔮 ✨',
    en: ['Magic? Make my paperwork disappear.', 'I turned into a teapot once. Long story.', 'Good. The snow has to vanish before noon.'],
    fr: ['De la magie ? Fais disparaître mes papiers.', 'Une fois, je me suis changé en théière. Longue histoire.', 'Très bien. La neige doit disparaître avant midi.'] },
  { id: 'tanuki', m: ['balai', 'soba'], t: 'tanuki mangertanuki ventre', poids: 1.3, mots: 'tanuki raccoon racoon racoons raccoons bunbuku trash_panda raton raton_laveur 狸 たぬき 🦝 🍃',
    en: ['I am a tanuki. I also hold the brush. Careful.', 'No, I am not a raccoon. Next question.', 'You like me. It is not a skill, but I write it down.'],
    fr: ['Je suis un tanuki. Et c’est moi qui tiens le pinceau.', 'Non, je ne suis pas un raton laveur. Question suivante.', 'Tu m’aimes bien. Ce n’est pas un métier, mais je note.'] },
  { id: 'japon', m: ['lampes', 'the', 'soba', 'riz'], t: 'aimejapon tokyo kyoto osaka okinawa vivre ailleurs', poids: 0.55, mots: 'japan japanese japon japonais japonaise tokyo kyoto osaka nippon 日本 🇯🇵 🗾 🎌 🎎',
    en: ['You love Japan. Good news: you are in it.', 'Japan is big. We are the small part behind the rice.', 'Tokyo has the lights. We have the frogs.'],
    fr: ['Tu aimes le Japon. Bonne nouvelle : tu y es.', 'Le Japon est grand. Nous, on est le petit bout derrière le riz.', 'Tokyo a les lumières. Nous, on a les grenouilles.'] },
  { id: 'chef', m: ['balai', 'garde'], t: '', poids: 1.2, mots: 'chief boss king queen president mayor leader throne roi reine patron patronne maire trone 👑',
    en: ['That chair is mine. It is also broken.', 'I became the chief because I was sitting down.', 'We vote in spring. The cats always win.'],
    fr: ['Cette chaise est à moi. Elle est cassée, aussi.', 'On m’a nommé chef parce que j’avais une chaise.', 'On vote au printemps. Les chats gagnent toujours.'] },
  { id: 'salut', m: [], t: 'salut', poids: 0.2, mots: 'hello hi hey heyy hiya yo sup bonjour salut coucou bonsoir konnichiwa konbanwa ohayo hola ciao hallo ola こんにちは こんばんは 👋',
    en: ['Hello. It is not a skill, but it is a good start.', 'Such good manners. We can build on that.', 'We had nobody to say hello. Now we have you.'],
    fr: ['Bonjour. Ce n’est pas un métier, mais c’est un bon début.', 'Quelles bonnes manières. On peut construire là-dessus.', 'Personne ici ne disait bonjour. Maintenant, on t’a.'] },
];
// Quand aucun sujet n'est reconnu : une question, rien que des dessins, un cadeau sans un mot, ou un mot qu'il ne connaît pas
const SANS = {
  question: { en: ['Good question. The answer is work.', 'I do not know. Nobody ever asks me.', 'Ask the cats. They know, and they will not say.'], fr: ['Bonne question. La réponse, c’est du travail.', 'Je ne sais pas. On ne me demande jamais rien.', 'Demande aux chats. Ils savent, et ils ne diront rien.'] },
  dessins: { en: ['Small pictures. We used to write like that, on walls.', 'I understand you completely. I think.', 'The cats read it. They agree.'], fr: ['Des petits dessins. Avant, on écrivait comme ça, sur les murs.', 'Je te comprends parfaitement. Je crois.', 'Les chats l’ont lu. Ils sont d’accord.'] },
  cadeau: { en: ['A gift, and not one word. Very elegant.', 'You say nothing. I like the quiet ones.', 'No form, no question. Come in.'], fr: ['Un cadeau, et pas un mot. Très élégant.', 'Tu ne dis rien. J’aime les gens calmes.', 'Pas de formulaire, pas de question. Entre.'] },
  inconnu: {
    en: ['I do not know what that is. Here, nobody will.', 'We do not have that. We have rice, snow, and each other.', 'I wrote it in the register. Nobody reads the register.', 'My grandmother did the same. She was a tanuki.', 'You will be the first one here. Please be careful.', 'I nodded. I did not understand. It is called politeness.', 'Interesting. Can it be done in the mud?', 'We tried that in my youth. The barn is still leaning.'],
    fr: ['Je ne sais pas ce que c’est. Ici, personne ne saura.', 'On n’a pas ça. On a du riz, de la neige, et les voisins.', 'Je l’ai écrit dans le registre. Personne ne lit le registre.', 'Ma grand-mère faisait pareil. C’était une tanuki.', 'Tu seras la première personne ici. Fais attention.', 'J’ai hoché la tête. Je n’ai rien compris. Ça s’appelle la politesse.', 'Intéressant. Est-ce que ça se fait dans la boue ?', 'On a essayé, dans ma jeunesse. La grange penche encore.'],
  },
};
// La place qui va avec ce sujet est déjà prise
const PRIS = { en: ['That place is taken. I have a better one.', 'Somebody does that already. But look.'], fr: ['Cette place est prise. J’ai mieux.', 'Quelqu’un fait déjà ça. Mais regarde.'] };
const NOMME = {
  en: ['You are my new {job}.', '{Job}. You start now.', 'I name you {job}.', 'From today: {job}.', 'So: {job}.'],
  fr: ['Te voilà {job}.', 'Je te nomme {job}.', 'Ton métier : {job}.', 'À partir d’aujourd’hui : {job}.', 'Donc : {job}.'],
};
// Il dit leur nom, et quelque chose de vrai : c'est le dixième habitant, il a crié en majuscules, il n'a écrit qu'un mot…
const OUVERTURES = {
  en: {
    cadeau: ['{nom}, thank you for the gift. I saw nothing.', '{nom} brought a gift. Make room, everybody.'],
    abonne: ['{nom}, I can see your lantern from here.', '{nom} has a lantern already. Very good.'],
    rond: ['{nom}, you are villager number {numero}. I will remember it until dinner.'],
    crie: ['No need to shout, {nom}. The village is small.'],
    long: ['{nom} wrote a novel. I read all of it.'],
    poli: ['{nom} says please. Write that down, everybody.'],
    monde: ['{nom}! Finally. You see the line behind you.', 'Your turn, {nom}. The others are watching.'],
    theme: ['⟦“{mot}”|This⟧, {nom}. I see.', '⟦“{mot}”|That⟧. Noted, {nom}.'],
    nuit: ['{nom}. It is {heure} in Japan. I was almost asleep.'],
    simple: ['Ah, {nom}.', 'Come closer, {nom}.', 'So, {nom}.', '{nom}. Let me read.', 'Good. {nom}.', 'Next. {nom}.'],
  },
  fr: {
    cadeau: ['{nom}, merci pour le cadeau. Je n’ai rien vu.', '{nom} a fait un cadeau. Poussez-vous, tous.'],
    abonne: ['{nom}, je vois ta lanterne d’ici.', '{nom} a déjà sa lanterne. Très bien.'],
    rond: ['{nom}, habitant numéro {numero}. Je m’en souviendrai jusqu’au dîner.'],
    crie: ['Pas besoin de crier, {nom}. Le village est petit.'],
    long: ['{nom} a écrit un roman. J’ai tout lu.'],
    poli: ['{nom} dit s’il te plaît. Prenez des notes, les autres.'],
    monde: ['{nom} ! Enfin. Tu as vu la file, derrière toi ?', 'À toi, {nom}. Les autres regardent.'],
    theme: ['⟦« {mot} »|Ça⟧, {nom}. Je vois.', '⟦« {mot} »|Ça⟧. C’est noté, {nom}.'],
    nuit: ['{nom}. Il est {heure} au Japon. J’allais dormir.'],
    simple: ['Ah, {nom}.', 'Approche, {nom}.', 'Alors, {nom}.', '{nom}. Je lis.', 'Bien. {nom}.', 'Au suivant. {nom}.'],
  },
};

// ================ Quand personne n'écrit : le chef cherche du monde (un métier qui manque), regarde son village, ou explique le jeu
export const CHERCHE = {
  garde: ['Nobody guards the gate. Yesterday a fox came in and asked for the menu.', 'Personne ne garde la porte. Hier, un renard est entré et a demandé la carte.'],
  soba: ['The soba shop is closed. I had to eat my own cooking.', 'La boutique de soba est fermée. J’ai dû manger ma propre cuisine.'],
  peche: ['We have a fish, and nobody to fish it. It is getting arrogant.', 'On a un poisson, et personne pour le pêcher. Il prend la grosse tête.'],
  peintre: ['We need a painter. I tried. It was meant to be a mountain.', 'Il nous faut un peintre. J’ai essayé. C’était censé être une montagne.'],
  chats: ['Three cats, and nobody to serve them. They are writing letters.', 'Trois chats, et personne pour les servir. Ils écrivent des lettres.'],
  onsen: ['Somebody must test the hot spring all day. It is a hard life.', 'Il faut tester le bain chaud toute la journée. La vie est dure.'],
  mochi: ['We need somebody to hit the rice with a hammer. It is normal.', 'Il faut quelqu’un pour taper sur le riz avec un maillet. C’est normal.'],
  the: ['We have water. We have leaves. Nobody puts them together.', 'On a de l’eau. On a des feuilles. Personne ne les présente.'],
  riz: ['The rice field is asking for you. For anybody, really.', 'La rizière te demande. Enfin, elle demande n’importe qui.'],
  kakashi: ['We are looking for a scarecrow. No experience. No movement.', 'On cherche un épouvantail. Sans expérience. Sans bouger.'],
  toit: ['The roof is thinking about leaving. We need somebody up there.', 'Le toit pense à partir. Il nous faut quelqu’un là-haut.'],
  taiko: ['We have a drum, and no drummer. The neighbours are in no hurry.', 'On a un tambour, et personne dessus. Les voisins ne sont pas pressés.'],
  danse: ['A stage with no dancer is just a big table.', 'Une scène sans danse, c’est juste une grande table.'],
  musique: ['We have a flute. Nobody knows which end.', 'On a une flûte. Personne ne sait par quel bout.'],
  jardin: ['The pine needs a haircut. It is starting to look like me.', 'Le pin a besoin d’une coupe. Il commence à me ressembler.'],
  balai: ['Leaves on the shrine. Thousands of them. They are winning.', 'Des feuilles au sanctuaire. Des milliers. Elles gagnent.'],
  nuit: ['Nobody watches the village at night. I know, I am asleep.', 'La nuit, personne ne surveille le village. Je le sais, je dors.'],
  courrier: ['I have letters from last spring. We need somebody who runs.', 'J’ai du courrier du printemps dernier. Il faut quelqu’un qui court.'],
  ninja: ['We need a ninja. Or we have one already. How would we know?', 'Il nous faut un ninja. Ou on en a déjà un. Comment savoir ?'],
  lampes: ['The lanterns are out. I walked into the pond. Twice.', 'Les lanternes sont éteintes. J’ai marché dans l’étang. Deux fois.'],
};
export const CALME = {
  en: ['It is quiet. The cats are having a meeting.', 'This village is in no hurry. Write when you are ready.', 'I have a brush, a register, and no line. Write something.', 'The frogs say hello. They say it all night.', 'If you watch and say nothing, you are already half a ninja.', 'What do you love? There is a job for it. There is always a job.', 'A village is made of people. And soup. Mostly people.', 'My grandfather founded this village. He was lost.', 'Tell me what you are good at. It can be very small.', 'We are all paid the same here: lunch.', 'The bus comes on Tuesdays. The chat is faster.', 'Write one word. I will do the rest. Slowly.'],
  fr: ['C’est calme. Les chats sont en réunion.', 'Ce village n’est pas pressé. Écris quand tu veux.', 'J’ai un pinceau, un registre, et pas de file. Écris quelque chose.', 'Les grenouilles disent bonjour. Elles le disent toute la nuit.', 'Si tu regardes sans rien dire, tu es déjà à moitié ninja.', 'Qu’est-ce que tu aimes ? Il y a un métier pour ça. Toujours.', 'Un village, c’est des gens. Et de la soupe. Surtout des gens.', 'Mon grand-père a fondé ce village. Il s’était perdu.', 'Dis-moi ce que tu sais faire. Ça peut être tout petit.', 'Ici, tout le monde gagne la même chose : le déjeuner.', 'Le bus passe le mardi. Le chat va plus vite.', 'Écris un mot. Je fais le reste. Doucement.'],
};
// titre : en grand, sur la carte ; dit : ce qu'il dit ; plan et geste : hameau.js
export const EXPLICATION = [
  { kanji: '村長', plan: 'parle', geste: ['salut'], en: { titre: 'This village is empty', dit: 'Welcome. I am Bunbuku, the chief of this village. It is pretty. It is also empty.' }, fr: { titre: 'Ce village est vide', dit: 'Bienvenue. Je suis Bunbuku, le chef de ce village. Il est joli. Et il est vide.' } },
  { kanji: '書く', plan: 'parle', geste: ['montre'], en: { titre: 'Write what you love', dit: 'Write in the chat what you love, or what you are good at. Cats, music, sleeping. All of it counts.' }, fr: { titre: 'Écris ce que tu aimes', dit: 'Écris dans le chat ce que tu aimes, ou ce que tu sais faire. Les chats, la musique, dormir. Tout compte.' } },
  { kanji: '仕事', plan: 'village', geste: ['oui'], en: { titre: 'I give you a job', dit: 'I give you a job, and you walk in. If you are the first, your workplace opens.' }, fr: { titre: 'Je te donne un métier', dit: 'Je te donne un métier, et tu entres. Si personne ne l’a encore, son atelier ouvre.' } },
  { kanji: '二十', plan: 'haut', geste: ['montre'], en: { titre: 'Twenty jobs to fill', dit: 'There are twenty jobs. When they are all taken, the village has its festival.' }, fr: { titre: 'Vingt métiers à prendre', dit: 'Il y a vingt métiers. Quand ils sont tous pris, le village fait sa fête.' } },
  { kanji: '四季', plan: 'village', geste: ['oui'], en: { titre: 'Newcomers move the seasons', dit: 'And every twelve new villagers, the season changes. Yes, that is how seasons work.' }, fr: { titre: 'Les saisons avancent avec vous', dit: 'Et tous les douze habitants, la saison change. Oui, c’est comme ça que marchent les saisons.' } },
  { kanji: '君', plan: 'parle', geste: ['rit', 'salut'], en: { titre: 'So, what do you love?', dit: 'So, what do you love? One word is enough. I am old, I read slowly.' }, fr: { titre: 'Alors, tu aimes quoi ?', dit: 'Alors, tu aimes quoi ? Un mot suffit. Je suis vieux, je lis lentement.' } },
];
/** Ce qu'il dit d'un métier, pendant que la personne marche (s'il n'y a pas foule). */
const AU_POSTE = {
  garde: ['If somebody comes, ask who it is. Then let them in.', 'Si quelqu’un vient, demande qui c’est. Puis laisse entrer.'], soba: ['Everybody wants it hot, fast, and for free.', 'Tout le monde en veut : chaud, vite, et gratuit.'], peche: ['If it bites, stay calm. One of you must.', 'Si ça mord, garde ton calme. Il en faut un des deux.'],
  peintre: ['My good side is the hat.', 'Mon meilleur profil, c’est le chapeau.'], chats: ['The white one is the boss. I work for him too.', 'Le blanc, c’est le patron. Moi aussi, je travaille pour lui.'], onsen: ['Tell me if it is too hot. Take a few hours.', 'Dis-moi si c’est trop chaud. Prends quelques heures.'],
  mochi: ['Mind the fingers. We count them every evening.', 'Attention aux doigts. On les compte tous les soirs.'], the: ['Sit straight. Pour slowly. Say nothing. Perfect.', 'Dos droit. Verse doucement. Ne dis rien. Parfait.'], riz: ['Bend down. You may stand up in October.', 'Penche-toi. Tu te relèveras en octobre.'],
  kakashi: ['Arms up. Very good. See you in spring.', 'Les bras en croix. Très bien. À ce printemps.'], toit: ['The view is free. The ladder is a little old.', 'La vue est gratuite. L’échelle est un peu vieille.'], taiko: ['Softly at first. The mountain is sleeping.', 'Doucement, au début. La montagne dort.'],
  danse: ['If you forget the steps, smile.', 'Si tu oublies les pas, souris.'], musique: ['The cats have asked for something slow.', 'Les chats ont demandé quelque chose de lent.'], jardin: ['Not too short. Pines have feelings.', 'Pas trop court. Les pins ont leur fierté.'],
  balai: ['When you have finished, look up. There is more.', 'Quand tu as fini, lève la tête. Il en reste.'], nuit: ['If you hear a noise, it is me. I eat at night.', 'Si tu entends du bruit, c’est moi. Je mange la nuit.'], courrier: ['Left at the pine, right at the cat.', 'À gauche au pin, à droite au chat.'],
  ninja: ['Nobody has seen anything. Very good.', 'Personne n’a rien vu. Très bien.'], lampes: ['One lantern at a time. The moon does the rest.', 'Une lanterne à la fois. La lune fait le reste.'],
};
/** Ce que dit le haut-parleur du village. */
const n = (x, L, un, plusieurs) => `${x} ${x > 1 ? plusieurs : un}`;
export const ANNONCES = {
  arrivee: (nom, job, L) => (L === 'fr' ? `${nom}, ${job}.` : `${nom}, ${job}.`),
  bienvenue: (noms, L) => { const d = noms.slice(0, 2), r = noms.length - d.length; return L === 'fr' ? `Bienvenue, ${d.join(' et ')}${r ? `, et ${n(r, L, 'autre personne', 'autres')}` : ''}. Tu aimes quoi ?` : `Welcome, ${d.join(' and ')}${r ? `, and ${n(r, L, 'more', 'more')}` : ''}. What do you love?`; },
  abonne: (nom, L) => (L === 'fr' ? `Une lanterne pour ${nom}. Elle reste allumée toute la journée.` : `A lantern for ${nom}. It stays lit all day.`),
  premier: (nom, L) => (L === 'fr' ? `Merci, ${nom}. Le chef te reçoit tout de suite.` : `Thank you, ${nom}. The chief sees you first.`),
  merci: (nom, L) => (L === 'fr' ? `Merci, ${nom}. Le village te salue.` : `Thank you, ${nom}. The village bows to you.`),
  maitre: (nom, job, niveau, L) => (L === 'fr' ? `${nom} devient ${niveau > 2 ? 'une légende' : 'grand maître'} du village : ${job}.` : `${nom} is now a ${niveau > 2 ? 'legend' : 'master'}: ${job}.`),
  tenue: (nom, t, L) => (L === 'fr' ? `Merci, ${nom}. ${t}` : `Thank you, ${nom}. ${t}`),
  maison: (nom, L) => (L === 'fr' ? `Merci, ${nom}. Une maison porte maintenant ton nom.` : `Thank you, ${nom}. A house now has your name on it.`),
  saison: (id, L) => ({ hiver: ['Winter is here. Careful on the steps.', 'Voici l’hiver. Attention aux marches.'], printemps: ['Spring is here. The cherry trees woke up.', 'Voici le printemps. Les cerisiers se réveillent.'], ete: ['Summer is here. The frogs have started.', 'Voici l’été. Les grenouilles ont commencé.'], automne: ['Autumn is here. Good luck to the sweepers.', 'Voici l’automne. Courage à ceux qui balaient.'] }[id][L === 'fr' ? 1 : 0]),
  fete: (L) => (L === 'fr' ? 'C’est la fête du village. Tout le monde danse.' : 'It is the village festival. Everybody dances.'),
  complet: (L) => (L === 'fr' ? 'Les vingt métiers sont pris. Le village est complet.' : 'All twenty jobs are taken. The village is complete.'),
};
/** Ce qu'il dit à la fête. */
export const FETE = { en: ['Everybody dances. Even you, behind the screen.', 'The drum has started. I cannot stop it.', 'Dance! The work will still be there. Sadly.'], fr: ['Tout le monde danse. Même toi, derrière l’écran.', 'Le tambour est lancé. Je ne peux plus l’arrêter.', 'Dansez ! Le travail sera encore là. Hélas.'] };
/** Ce que les compagnons de la balade écrivent quand personne ne vient : [en, fr], et le métier qui va avec. */
export const BETES_ECRIVENT = {
  kon: [['I can hide', 'Je sais me cacher'], ['Night walks', 'Les balades la nuit']], pon: [['Food', 'Manger'], ['Drums!', 'Le tambour !']], chapu: [['Fish', 'Le poisson'], ['Hot baths', 'Les bains chauds']],
  gao: [['Being strong', 'La force'], ['Being loud', 'Faire du bruit']], fuwa: [['Sleeping', 'Dormir'], ['Cakes', 'Les gâteaux']], saya: [['Music', 'La musique'], ['Dancing', 'Danser']],
};

// ================ Trouver le sujet
const NON_LATIN = /[^\x00-\x7f]/;
const VOISINS = new Map(); // un thème du live « Visa » → le sujet d'ici
for (const s of SUJETS) {
  s.poids ??= 1; s.simples = new Set(); s.longs = []; s.phrases = []; s.signes = [];
  for (const m of s.mots.split(/\s+/)) {
    if (NON_LATIN.test(m)) s.signes.push(m.replace(/️/g, ''));
    else if (m.includes('_')) s.phrases.push(` ${m.replace(/_/g, ' ')} `);
    else { s.simples.add(m); if (m.length >= 6) s.longs.push(m); }
  }
  for (const t of s.t.split(/\s+/).filter(Boolean)) VOISINS.set(t, s);
}
/** Un mot à une faute de frappe près (une lettre en trop, en moins, changée, ou deux échangées). */
function proches(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = a.length, k = b.length;
  while (i < j && i < k && a[i] === b[i]) i++;
  while (j > i && k > i && a[j - 1] === b[k - 1]) { j--; k--; }
  return (j - i <= 1 && k - i <= 1) || (j - i === 2 && k - i === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]);
}
// Les mots qui ne disent pas grand-chose à eux seuls (« I play guitar » : la musique, pas les jeux)
const FAIBLES = new Set('play playing jouer help helping aider home house people gens night nuit soir hot warm chaud fast vite learn learning apprendre walk walking marcher video videos picture pictures light lights'.split(' '));
export function sujetDe(texte) {
  const mots = normaliser(texte).split(/[^a-z0-9]+/).filter(Boolean), suite = ` ${mots.join(' ')} `, brut = String(texte).normalize('NFKC').replace(/️/g, '').toLowerCase();
  let mieux = null, score = 0;
  for (const s of SUJETS) {
    let p = 0;
    mots.forEach((m, i) => { if (s.simples.has(m)) p += (FAIBLES.has(m) ? 0.6 : 1) - i * 0.002; else if (m.length >= 6 && s.longs.some((l) => proches(m, l))) p += 0.8; });
    for (const f of s.phrases) if (suite.includes(f)) p += 1.6;
    for (const g of s.signes) if (brut.includes(g)) p += /\p{Extended_Pictographic}|\p{RI}/u.test(g) ? 0.5 : 1.1;
    if (p * s.poids > score) { score = p * s.poids; mieux = s; }
  }
  // (un thème du live « Visa » plus précis que « amour », « Japon » ou « bonjour »)
  if (score < 0.5) for (const th of themesDe(texte)) { const v = VOISINS.get(th.id); if (v && v.poids >= 0.5) return v; }
  return mieux;
}
export const sujets = () => SUJETS;

// ---- Ne pas se répéter : chaque liste est battue comme un jeu de cartes
const paquets = new Map();
export function tirer(cle, liste) {
  let p = paquets.get(cle)?.filter((i) => i < liste.length);
  if (!p?.length) { p = liste.map((_, i) => i).sort(() => Math.random() - 0.5); }
  const i = p.pop();
  paquets.set(cle, p);
  return liste[i];
}
const heureAuJapon = (L) => { const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: 'numeric', hour12: false }).format(new Date())) % 24; return { h, dite: L === 'fr' ? `${h} heures` : h === 0 ? 'midnight' : `${h % 12 || 12} ${h < 12 ? 'a.m.' : 'p.m.'}` }; };
const motDe = (t) => { const s = String(t).replace(/["“”«»⟦⟧|{}]/g, '').replace(/[\s.,;:!?…]+$/, '').trim(); return s.length >= 2 && s.length <= 24 && !verifier(s) ? s : null; };

/**
 * L'entretien : texte (son message), c : { nom, langue (celle du live), numero (son numéro d'habitant), cadeau, abonne, presse (beaucoup de
 * monde : plus court), libre(id) → { ouvert, places (libres) }, force (un métier choisi à la régie) }
 * → { metier, sujet, langue, morceaux : [[à l'écran, dit]…] }
 */
export function entretien(texte, c) {
  const L = langueDe(texte, c.langue) === 'fr' ? 'fr' : 'en', brut = String(texte).normalize('NFKC'), lettres = brut.replace(/[^\p{L}]/gu, ''), s = sujetDe(texte);
  const hasard = (l) => l[Math.floor(Math.random() * l.length)], etat = (id) => c.libre(id), manquent = LES_METIERS.filter((id) => !etat(id).ouvert), libres = LES_METIERS.filter((id) => etat(id).places > 0);
  // Le métier : d'abord un métier du sujet qui manque au village, puis un qui a de la place, puis n'importe lequel ; sinon le plus ancien rentre
  const voulus = s?.m.length ? s.m : null;
  let metier = c.force, pris = false;
  if (!metier && voulus) metier = voulus.find((id) => !etat(id).ouvert) || hasard(voulus.filter((id) => etat(id).places > 0)) || null;
  if (!metier) { pris = !!voulus && (manquent.length > 0 || libres.length > 0); metier = hasard(manquent) || hasard(libres) || hasard(voulus || LES_METIERS); }
  // La blague
  const sorte = !brut.trim() ? 'cadeau' : /\?\s*$/.test(brut) ? 'question' : !lettres.length && /\p{Extended_Pictographic}/u.test(brut) ? 'dessins' : 'inconnu';
  const liste = (s ? s[L] : SANS[sorte][L]).map((t) => { const i = t.indexOf('|'), k = t.slice(0, i); return i > 0 && METIERS[k] ? { pour: k, t: t.slice(i + 1) } : { t }; }).filter((x) => !x.pour || x.pour === metier);
  const propres = liste.filter((x) => x.pour); // (la blague faite pour ce métier-là passe souvent devant)
  const blague = (propres.length && Math.random() < 0.5 ? tirer(`bp-${s.id}-${metier}-${L}`, propres) : tirer(`b-${s?.id || sorte}-${pris ? 'p' : metier}-${L}`, liste.length ? liste : SANS.inconnu[L].map((t) => ({ t })))).t;
  // L'ouverture
  const O = OUVERTURES[L], { h, dite } = heureAuJapon(L), mot = motDe(brut), vrais = [];
  if (c.cadeau) vrais.push('cadeau');
  if (c.numero % 10 === 0) vrais.push('rond');
  if (c.abonne) vrais.push('abonne');
  if (lettres.length >= 5 && lettres === lettres.toUpperCase() && lettres !== lettres.toLowerCase()) vrais.push('crie');
  if (brut.length > 58) vrais.push('long');
  if (/\b(please|pls|plz|svp|stp|s'il (te|vous) pla[iî]t)\b|お願い/i.test(brut)) vrais.push('poli');
  if (!vrais.length) {
    vrais.push('simple', 'simple', 'simple');
    if (mot && lettres.length) vrais.push('theme', 'theme');
    if (c.file >= 4) vrais.push('monde');
    if (h < 5) vrais.push('nuit');
    vrais.sort(() => Math.random() - 0.5);
  }
  const debut = c.presse ? '{nom}.' : tirer(`o-${vrais[0]}-${L}`, O[vrais[0]]), job = METIERS[metier][L];
  const fin = `${pris ? `${tirer(`p-${L}`, PRIS[L])} ` : ''}${tirer(`n-${L}`, NOMME[L])}`;
  const mettre = (t, k, nom) => t.replace(/⟦([^|⟧]*)\|([^⟧]*)⟧/g, (_, a, b) => (k ? b : a)).replaceAll('{nom}', nom).replaceAll('{mot}', mot || '').replaceAll('{numero}', c.numero).replaceAll('{heure}', dite).replaceAll('{job}', job).replaceAll('{Job}', job[0].toUpperCase() + job.slice(1)).replace(/ ([!?:»])/g, ' $1').replace(/« /g, '« ');
  const phrase = `${debut} ${blague} ${fin}`;
  // (un nom raccourci finit par « … » : il n'entre dans la phrase qu'une fois celle-ci coupée en morceaux)
  const place = '\uE000'.repeat(Math.min(16, [...c.nom].length) || 1), dit = nomDit(c.nom, L), remettre = (t, nom) => t.replaceAll(place, nom);
  return { metier, sujet: s?.id || sorte, langue: L, morceaux: decouper(mettre(phrase, 0, place), mettre(phrase, 1, place)).map(([a, b]) => [remettre(a, c.nom).replace('….', '…'), remettre(b, dit)]) };
}
export const auPoste = (id, L) => AU_POSTE[id][L === 'fr' ? 1 : 0];
export const cherche = (id, L) => CHERCHE[id][L === 'fr' ? 1 : 0];
