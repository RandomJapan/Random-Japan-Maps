// ================================================================
//  Le live « Climb Mount Fuji » : les questions (2026-12-16). Tout est écrit d'avance : aucune IA, rien ne sort du PC.
//    GENERALES   culture du Japon : la question, quatre réponses (la bonne d'abord), et ce que Bunbuku ajoute (toujours vrai)
//    KANJI       un signe, son sens, sa lecture, un truc pour s'en souvenir
//    ANAGRAMMES  un mot à remettre en ordre
//    et les lieux de la carte : leur photo (où est-ce ? comment ça s'appelle ?), leur préfecture en rouge sur le Japon
//
//  Pour ajouter une question : une ligne q(…) de plus. La bonne réponse est la première ; le jeu les mélange. Une question fait
//  70 lettres au plus, une réponse 24 : au-delà, ça déborde. Le commentaire doit être vrai (des gens le répètent ensuite).
//
//  creerQuestions({ langue, lieux, missionDe }) → { expedition() : les dix questions d'une ascension, jamais deux fois la même dans la journée }
//  question : { sorte, texte, dit (ce que la voix lit), options [4], bonne (0 à 3), fait, image | kanji | pref | mot, lieu, fois }
// ================================================================
import { PREFECTURES } from '/regions.js';

const GENERALES = [];
/** q('question en', 'question fr', 'bonne|b|c|d' en, 'bonne|b|c|d' fr, 'commentaire en', 'commentaire fr', sujet) */
const q = (en, fr, oen, ofr, fen, ffr, sujet = '') => GENERALES.push({ t: { en, fr }, o: { en: oen.split('|'), fr: ofr.split('|') }, f: { en: fen, fr: ffr }, sujet });

// ---- Le mont Fuji (une au moins par ascension)
q('How tall is Mount Fuji?', 'Quelle est la hauteur du mont Fuji ?', '3,776 m|2,776 m|4,776 m|5,776 m', '3 776 m|2 776 m|4 776 m|5 776 m', 'The roof of Japan. You are walking on it.', 'Le toit du Japon. Tu marches dessus.', 'fuji');
q('When did Mount Fuji last erupt?', 'Quand le mont Fuji est-il entré en éruption pour la dernière fois ?', 'In 1707|In 1207|In 1907|In 1999', 'En 1707|En 1207|En 1907|En 1999', 'The ash fell as far as Tokyo. It is only sleeping. Walk softly.', 'Les cendres sont tombées jusqu’à Tokyo. Il dort, c’est tout. Marche doucement.', 'fuji');
q('What can you find at the top of Mount Fuji in summer?', 'Que trouve-t-on au sommet du mont Fuji en été ?', 'A post office|A cinema|A train station|A swimming pool', 'Un bureau de poste|Un cinéma|Une gare|Une piscine', 'You can send a postcard from up there. Bring a coin.', 'On peut envoyer une carte postale de là-haut. Prends une pièce.', 'fuji');
q('What do the huts burn onto your walking stick?', 'Que brûle-t-on sur ton bâton dans les refuges du Fuji ?', 'A stamp|Your photo|A map|The bill', 'Un tampon|Ta photo|Un plan|L’addition', 'One stamp at each hut. Look at the stick on your screen.', 'Un tampon par refuge. Regarde le bâton sur ton écran.', 'fuji');
q('Mount Fuji sits between Shizuoka and which prefecture?', 'Le mont Fuji est entre Shizuoka et quelle autre préfecture ?', 'Yamanashi|Osaka|Okinawa|Aomori', 'Yamanashi|Osaka|Okinawa|Aomori', 'Both say the beautiful side is theirs. I stay out of it.', 'Chacune dit que le beau côté est le sien. Je ne m’en mêle pas.', 'fuji');
q('Who drew the “Thirty-six Views of Mount Fuji”?', 'Qui a dessiné les « Trente-six vues du mont Fuji » ?', 'Hokusai|Bashō|Musashi|Monet', 'Hokusai|Bashō|Musashi|Monet', 'There are forty-six of them. He could not stop.', 'Il y en a quarante-six. Il n’a pas su s’arrêter.', 'fuji');
q('Japanese people say: a wise man climbs Mount Fuji…', 'Au Japon, on dit qu’un sage monte au mont Fuji…', 'Once|Never|Every year|Ten times', 'Une fois|Jamais|Chaque année|Dix fois', 'And only a fool climbs it twice. I have done it many times.', 'Et seul un fou y monte deux fois. Moi, je ne compte plus.', 'fuji');
q('What do climbers wait for at the top of Mount Fuji?', 'Qu’attendent les marcheurs au sommet du mont Fuji ?', 'The sunrise|The bus|The moon|A rainbow', 'Le lever du soleil|Le bus|La lune|Un arc-en-ciel', 'It has its own name: goraiko. You will see.', 'Il a un nom à lui : goraiko. Tu verras.', 'fuji');
q('What kind of mountain is Mount Fuji?', 'Quelle sorte de montagne est le mont Fuji ?', 'A volcano|A glacier|A sand dune|An island', 'Un volcan|Un glacier|Une dune|Une île', 'An active one. I should have told you before the climb.', 'En activité. J’aurais dû te le dire avant de partir.', 'fuji');
q('How many lakes lie at the northern foot of Mount Fuji?', 'Combien de lacs y a-t-il au pied nord du mont Fuji ?', 'Five|One|Twelve|Forty', 'Cinq|Un|Douze|Quarante', 'The Fuji Five Lakes. All made by lava.', 'Les cinq lacs du Fuji. Tous faits par la lave.', 'fuji');
q('When is Mount Fuji open to climbers?', 'Quand peut-on monter au mont Fuji ?', 'In summer|At Christmas|All year|In spring', 'En été|À Noël|Toute l’année|Au printemps', 'From July to early September. The rest of the year, only snow and wind.', 'De juillet à début septembre. Le reste de l’année, la neige et le vent.', 'fuji');
q('What is “Diamond Fuji”?', 'Qu’est-ce que le « Diamond Fuji » ?', 'The sun on the summit|A jewel shop|A fast train|A sweet', 'Le soleil sur le sommet|Une bijouterie|Un train rapide|Un bonbon', 'The sun sits exactly on the top, for a few seconds. Photographers cry.', 'Le soleil se pose pile sur le sommet, quelques secondes. Les photographes pleurent.', 'fuji');

// ---- À table
q('What is inside a takoyaki ball?', 'Qu’y a-t-il dans une boule de takoyaki ?', 'Octopus|Cheese|Red beans|Egg', 'Du poulpe|Du fromage|Des haricots rouges|De l’œuf', 'The pride of Osaka. Careful, the inside is lava.', 'La fierté d’Osaka. Attention, dedans, c’est de la lave.', 'table');
q('What is natto made from?', 'Avec quoi fait-on le natto ?', 'Fermented soybeans|Rice|Seaweed|Fish', 'Du soja fermenté|Du riz|Des algues|Du poisson', 'The smell arrives before the plate.', 'L’odeur arrive avant l’assiette.', 'table');
q('What is “nori”?', 'Qu’est-ce que le « nori » ?', 'Seaweed|A noodle|A small fish|A rice cake', 'Une algue|Une nouille|Un petit poisson|Un gâteau de riz', 'It wraps your rice ball. And sticks to your teeth.', 'Elle entoure ta boule de riz. Et elle colle aux dents.', 'table');
q('What is matcha?', 'Qu’est-ce que le matcha ?', 'Powdered green tea|Mint syrup|Melon milk|Dried algae', 'Du thé vert en poudre|Du sirop de menthe|Du lait de melon|Des algues séchées', 'You drink the whole leaf, ground into powder.', 'On boit la feuille entière, réduite en poudre.', 'table');
q('What is the hot green paste served with sushi?', 'Quelle est la pâte verte et piquante servie avec les sushis ?', 'Wasabi|Pistachio|Avocado|Pea', 'Le wasabi|La pistache|L’avocat|Le petit pois', 'The real one grows in cold, running water. Like me.', 'Le vrai pousse dans l’eau froide qui coule. Comme moi.', 'table');
q('At a ramen counter, slurping loudly is…', 'Au comptoir d’un ramen, aspirer bruyamment ses nouilles, c’est…', 'Perfectly fine|Very rude|Illegal|Bad luck', 'Tout à fait normal|Très impoli|Interdit|Un mauvais présage', 'It cools the noodles. And it tells the cook you are alive.', 'Ça refroidit les nouilles. Et le cuisinier sait que tu es en vie.', 'table');
q('What do people eat on New Year’s Eve in Japan?', 'Que mange-t-on le soir du Nouvel An au Japon ?', 'Soba noodles|Pizza|Pancakes|Curry', 'Des nouilles soba|De la pizza|Des crêpes|Du curry', 'Long noodles, for a long life.', 'De longues nouilles, pour une longue vie.', 'table');
q('What do many Japanese families eat at Christmas?', 'Que mangent beaucoup de familles japonaises à Noël ?', 'Fried chicken|Turkey|Snails|Goose', 'Du poulet frit|De la dinde|Des escargots|De l’oie', 'They book it weeks ahead. An advert from the seventies did that.', 'Réservé des semaines avant. C’est une publicité des années 70 qui a fait ça.', 'table');
q('What is mochi made from?', 'Avec quoi fait-on les mochis ?', 'Pounded rice|Potatoes|Milk|Bread', 'Du riz pilé|Des pommes de terre|Du lait|Du pain', 'You hit the rice with a hammer. Good for the nerves.', 'On tape sur le riz avec un maillet. Très bon pour les nerfs.', 'table');
q('What is sake made from?', 'Avec quoi fait-on le saké ?', 'Rice|Plums|Potatoes|Honey', 'Du riz|Des prunes|Des pommes de terre|Du miel', 'Rice, water, a little mould, and patience.', 'Du riz, de l’eau, une petite moisissure, et de la patience.', 'table');
q('What is an “ekiben”?', 'Qu’est-ce qu’un « ekiben » ?', 'A station lunch box|A station cat|A ticket machine|A slow train', 'Un repas de gare|Un chat de gare|Une billetterie|Un train lent', 'Every region has its own. Some people travel only for the box.', 'Chaque région a le sien. Certains voyagent rien que pour la boîte.', 'table');
q('What is okonomiyaki?', 'Qu’est-ce que l’okonomiyaki ?', 'A savoury pancake|A cold soup|A rice ball|A candy', 'Une crêpe salée|Une soupe froide|Une boule de riz|Un bonbon', 'The name means: grilled, as you like it. So, put everything.', 'Le nom veut dire : grillé, comme tu aimes. Donc, mets tout.', 'table');
q('What should you never do with chopsticks?', 'Que ne faut-il jamais faire avec ses baguettes ?', 'Stand them in the rice|Eat sushi|Hold them in one hand|Wash them', 'Les planter dans le riz|Manger des sushis|Les tenir d’une main|Les laver', 'That is how rice is offered at a funeral. Everybody stops eating.', 'C’est le riz qu’on offre aux funérailles. Toute la table se tait.', 'table');
q('What do Japanese people say before they eat?', 'Que dit-on au Japon avant de manger ?', 'Itadakimasu|Sayonara|Kanpai|Ohayo', 'Itadakimasu|Sayonara|Kanpai|Ohayo', 'It means: I humbly receive. Then it is war.', 'Ça veut dire : je reçois humblement. Ensuite, c’est la guerre.', 'table');
q('How do you say “cheers” in Japanese?', 'Comment dit-on « santé » en japonais ?', 'Kanpai|Arigato|Banzai|Moshi moshi', 'Kanpai|Arigato|Banzai|Moshi moshi', 'It means: dry cup. Mine is tea. Officially.', 'Ça veut dire : verre sec. Le mien, c’est du thé. Officiellement.', 'table');
q('Which city is famous for its beef?', 'Quelle ville est connue pour son bœuf ?', 'Kobe|Naha|Nikko|Hakone', 'Kobe|Naha|Nikko|Hakone', 'The steak costs more than my hat. And my stick. And me.', 'Le steak coûte plus cher que mon chapeau. Et mon bâton. Et moi.', 'table');
q('What was invented in Japan in 1958?', 'Qu’a-t-on inventé au Japon en 1958 ?', 'Instant noodles|The umbrella|Chocolate|The microwave', 'Les nouilles instantanées|Le parapluie|Le chocolat|Le micro-ondes', 'Momofuku Ando made them in a shed in his garden.', 'Momofuku Ando les a trouvées dans une cabane, au fond de son jardin.', 'table');
q('Which taste was named by a Japanese chemist in 1908?', 'Quel goût un chimiste japonais a-t-il nommé en 1908 ?', 'Umami|Bitter|Sweet|Spicy', 'L’umami|L’amer|Le sucré|Le piquant', 'He was looking at his soup. It is the best way to think.', 'Il regardait sa soupe. C’est la meilleure façon de réfléchir.', 'table');
q('In a restaurant in Japan, how much is the tip?', 'Au restaurant au Japon, combien laisse-t-on de pourboire ?', 'Nothing|10 %|20 %|One coin', 'Rien|10 %|20 %|Une pièce', 'Leave a coin, and somebody runs after you to give it back.', 'Laisse une pièce, et quelqu’un court derrière toi pour te la rendre.', 'table');

// ---- Les mots
q('What does “arigato” mean?', 'Que veut dire « arigato » ?', 'Thank you|Good night|Sorry|Delicious', 'Merci|Bonne nuit|Pardon|Délicieux', 'The most useful word up here. After “breathe”.', 'Le mot le plus utile ici. Après « respire ».', 'mots');
q('When do you say “moshi moshi”?', 'Quand dit-on « moshi moshi » ?', 'On the phone|Before eating|At a temple|In the bath', 'Au téléphone|Avant de manger|Au temple|Dans le bain', 'You say it twice, they say, so nobody thinks you are a ghost.', 'On le dit deux fois, paraît-il, pour prouver qu’on n’est pas un fantôme.', 'mots');
q('What does “neko” mean?', 'Que veut dire « neko » ?', 'Cat|Dog|Fox|Bird', 'Chat|Chien|Renard|Oiseau', 'They do not climb. They look at you climbing.', 'Les chats ne montent pas. Ils te regardent monter.', 'mots');
q('What does “karaoke” really mean?', 'Que veut vraiment dire « karaoké » ?', 'Empty orchestra|Loud friend|Night song|Broken voice', 'Orchestre vide|Ami bruyant|Chant de nuit|Voix cassée', 'The orchestra left. Now I understand why.', 'L’orchestre est parti. Je comprends pourquoi.', 'mots');
q('What does “tsunami” mean?', 'Que veut dire « tsunami » ?', 'Harbour wave|Angry sea|Big moon|Deep water', 'Vague de port|Mer en colère|Grande lune|Eau profonde', 'Fishermen saw nothing at sea. They found the harbour gone.', 'Au large, les pêcheurs ne voyaient rien. Au retour, le port n’était plus là.', 'mots');
q('What does “karate” mean?', 'Que veut dire « karaté » ?', 'Empty hand|Iron fist|Fast foot|Silent step', 'Main vide|Poing de fer|Pied rapide|Pas silencieux', 'Empty hand. Like mine, after my last bottle.', 'Main vide. Comme la mienne, après ma dernière bouteille.', 'mots');
q('Where does the word “emoji” come from?', 'D’où vient le mot « emoji » ?', 'Japanese: picture + sign|English: emotion|The name of a toy|Latin', 'Du japonais : image + signe|De l’anglais : emotion|Du nom d’un jouet|Du latin', 'E is a picture, moji is a sign. Nothing to do with emotion.', 'E, c’est l’image, moji, le signe. Rien à voir avec l’émotion.', 'mots');
q('How many writing systems does Japanese mix?', 'Combien d’écritures le japonais mélange-t-il ?', 'Three|One|Two|Seven', 'Trois|Une|Deux|Sept', 'Hiragana, katakana, kanji. Often in one sentence.', 'Hiragana, katakana, kanji. Souvent dans la même phrase.', 'mots');
q('What does “kawaii” mean?', 'Que veut dire « kawaii » ?', 'Cute|Scary|Rich|Tired', 'Mignon|Effrayant|Riche|Fatigué', 'People say it when they see my belly. I let them.', 'On le dit en voyant mon ventre. Je laisse dire.', 'mots');
q('What does “Nihon”, Japan, mean?', 'Que veut dire « Nihon », le Japon ?', 'Origin of the sun|Thousand islands|Land of rice|Great peace', 'L’origine du soleil|Mille îles|Pays du riz|Grande paix', 'The land of the rising sun. We are climbing to see it.', 'Le pays du soleil levant. On monte justement le voir.', 'mots');
q('What does “Tokyo” mean?', 'Que veut dire « Tokyo » ?', 'Eastern capital|Big harbour|New castle|Golden gate', 'Capitale de l’est|Grand port|Nouveau château|Porte d’or', 'Before 1868 it was called Edo. A fishing village with ambition.', 'Avant 1868, elle s’appelait Edo. Un village de pêcheurs ambitieux.', 'mots');
q('What does “shinkansen” mean?', 'Que veut dire « shinkansen » ?', 'New main line|Flying bullet|Blue dragon|Iron horse', 'Nouvelle grande ligne|Balle volante|Dragon bleu|Cheval de fer', 'Yes. The fastest train has the most boring name.', 'Oui. Le train le plus rapide a le nom le plus ennuyeux.', 'mots');
q('Who do you call “sensei”?', 'Qui appelle-t-on « sensei » ?', 'A teacher|A baby|A cat|A neighbour', 'Un professeur|Un bébé|Un chat|Un voisin', 'Doctors too. Nobody calls me sensei. Strange.', 'Les médecins aussi. Moi, personne ne m’appelle sensei. Bizarre.', 'mots');
q('What does “sugoi” mean?', 'Que veut dire « sugoi » ?', 'Amazing|Boring|Cold|Slow', 'Génial|Ennuyeux|Froid|Lent', 'Say it at the top. Not before. Save your breath.', 'Dis-le au sommet. Pas avant. Garde ton souffle.', 'mots');

// ---- La géographie
q('Which city was the capital for a thousand years before Tokyo?', 'Quelle ville fut la capitale pendant mille ans, avant Tokyo ?', 'Kyoto|Osaka|Sapporo|Nagoya', 'Kyoto|Osaka|Sapporo|Nagoya', 'Same letters as Tokyo, more or less. They did not look far.', 'Presque les mêmes lettres que Tokyo. Ils n’ont pas cherché loin.', 'geo');
q('How many prefectures does Japan have?', 'Combien de préfectures compte le Japon ?', '47|12|100|23', '47|12|100|23', 'Each one has a mascot. And each one thinks its rice is the best.', 'Chacune a sa mascotte. Et chacune croit avoir le meilleur riz.', 'geo');
q('Which is the northernmost of Japan’s main islands?', 'Quelle est la plus au nord des grandes îles du Japon ?', 'Hokkaido|Kyushu|Shikoku|Honshu', 'Hokkaido|Kyushu|Shikoku|Honshu', 'Snow, bears, and very good milk.', 'De la neige, des ours, et du très bon lait.', 'geo');
q('Where do wild deer walk in the streets and bow?', 'Où des cerfs en liberté marchent-ils dans la ville en saluant ?', 'Nara|Tokyo|Osaka|Naha', 'Nara|Tokyo|Osaka|Naha', 'They bow for a cracker. I know humans who do less.', 'Ils s’inclinent pour un biscuit. Je connais des humains moins polis.', 'geo');
q('What is the largest lake in Japan?', 'Quel est le plus grand lac du Japon ?', 'Lake Biwa|Lake Ashi|Lake Toya|Lake Yamanaka', 'Le lac Biwa|Le lac Ashi|Le lac Toya|Le lac Yamanaka', 'Next to Kyoto. One of the oldest lakes in the world.', 'À côté de Kyoto. L’un des plus vieux lacs du monde.', 'geo');
q('Which city builds giant snow statues every February?', 'Quelle ville construit des statues de neige géantes en février ?', 'Sapporo|Naha|Hiroshima|Kagoshima', 'Sapporo|Naha|Hiroshima|Kagoshima', 'Whole palaces. In March, whole puddles.', 'Des palais entiers. En mars, des flaques entières.', 'geo');
q('How tall is the Tokyo Skytree?', 'Quelle est la hauteur de la Tokyo Skytree ?', '634 m|333 m|828 m|120 m', '634 m|333 m|828 m|120 m', 'Six, three, four reads mu-sa-shi, the old name of the region.', 'Six, trois, quatre se lit mu-sa-shi, l’ancien nom de la région.', 'geo');
q('About how many islands does Japan have?', 'Combien d’îles le Japon a-t-il, environ ?', '14,000|4|400|1,400', '14 000|4|400|1 400', 'They counted again in 2023 and found twice as many as before.', 'On les a recomptées en 2023 : il y en a deux fois plus qu’avant.', 'geo');
q('What is on the back of the new 1,000-yen note?', 'Qu’y a-t-il au dos du nouveau billet de 1 000 yens ?', 'The Great Wave|A bullet train|A panda|A samurai', 'La Grande Vague|Un train rapide|Un panda|Un samouraï', 'Look well at the wave: Mount Fuji hides behind it.', 'Regarde bien la vague : le mont Fuji se cache derrière.', 'geo');
q('Which bird gives Himeji Castle its nickname?', 'Quel oiseau donne son surnom au château de Himeji ?', 'The white heron|The crow|The swan|The owl', 'Le héron blanc|Le corbeau|Le cygne|Le hibou', 'White, elegant, and never destroyed. I am two of those.', 'Blanc, élégant, et jamais détruit. J’ai deux de ces qualités.', 'geo');
q('What rises from the ground all over the city of Beppu?', 'Qu’est-ce qui sort du sol partout dans la ville de Beppu ?', 'Hot spring steam|Oil|Cold milk|Sand', 'La vapeur des sources|Du pétrole|Du lait froid|Du sable', 'They even cook eggs in it. And sometimes tourists.', 'On y cuit même des œufs. Et parfois des touristes.', 'geo');
q('Which prefecture grows more than half of Japan’s apples?', 'Quelle préfecture donne plus de la moitié des pommes du Japon ?', 'Aomori|Okinawa|Osaka|Tokyo', 'Aomori|Okinawa|Osaka|Tokyo', 'Each apple gets sun, sleep and a little bag. Better than me.', 'Chaque pomme a du soleil, du repos et un petit sac. Mieux que moi.', 'geo');
q('Which city lives right in front of the volcano Sakurajima?', 'Quelle ville vit juste en face du volcan Sakurajima ?', 'Kagoshima|Sendai|Nagoya|Niigata', 'Kagoshima|Sendai|Nagoya|Niigata', 'There, people open an umbrella against the ash.', 'Là-bas, on ouvre son parapluie contre les cendres.', 'geo');
q('What is Tottori famous for?', 'Pour quoi la ville de Tottori est-elle connue ?', 'Its sand dunes|Its glaciers|Its vineyards|Its jungle', 'Ses dunes de sable|Ses glaciers|Ses vignes|Sa jungle', 'You climb them in the sun, and empty your shoes at the bottom.', 'On les monte au soleil, et on vide ses chaussures en bas.', 'geo');
q('On Tashirojima island, who lives in greater numbers than people?', 'Sur l’île de Tashirojima, qui est plus nombreux que les habitants ?', 'Cats|Monkeys|Cows|Penguins', 'Les chats|Les singes|Les vaches|Les manchots', 'They even have a shrine. They find it a bit small.', 'Ils ont même un sanctuaire. Ils le trouvent un peu petit.', 'geo');
q('Which animal fills the island of Okunoshima?', 'Quel animal a envahi l’île d’Okunoshima ?', 'Rabbits|Wolves|Pigs|Parrots', 'Les lapins|Les loups|Les cochons|Les perroquets', 'Hundreds of them. They know exactly which pocket has the carrot.', 'Des centaines. Ils savent très bien dans quelle poche est la carotte.', 'geo');
q('Which animals bathe in the hot springs of Nagano in winter?', 'Quels animaux se baignent dans les sources chaudes de Nagano en hiver ?', 'Monkeys|Bears|Penguins|Foxes', 'Les singes|Les ours|Les manchots|Les renards', 'Snow on the head, hot water up to the neck. They understood life.', 'De la neige sur la tête, de l’eau chaude jusqu’au cou. Ils ont tout compris.', 'geo');
q('How many temples are on the Shikoku pilgrimage?', 'Combien de temples compte le pèlerinage de Shikoku ?', '88|12|33|500', '88|12|33|500', 'About 1,200 kilometres on foot. Mount Fuji is a small walk.', 'Environ 1 200 kilomètres à pied. Le mont Fuji, c’est une promenade.', 'geo');
q('What stands in the sea in front of Miyajima island?', 'Qu’est-ce qui se dresse dans la mer devant l’île de Miyajima ?', 'A giant torii gate|A lighthouse|A castle|A big wheel', 'Un torii géant|Un phare|Un château|Une grande roue', 'It is not planted in the ground. It stands by its own weight.', 'Il n’est pas planté dans le sol. Il tient par son poids.', 'geo');
q('The oldest hotel in the world is in Japan. It opened in…', 'Le plus vieil hôtel du monde est au Japon. Il a ouvert en…', '705|1605|1805|1905', '705|1605|1805|1905', 'A hot spring inn, not far from here. The same family for 52 generations.', 'Une auberge à sources chaudes, pas loin d’ici. 52 générations l’ont tenue.', 'geo');
q('How many active volcanoes does Japan have?', 'Combien de volcans actifs le Japon compte-t-il ?', '111|1|11|1,111', '111|1|11|1 111', 'And you chose to walk on this one. Good.', 'Et tu as choisi de marcher sur celui-ci. Bien.', 'geo');

// ---- Les fêtes et les coutumes
q('What is “hanami”?', 'Qu’est-ce que le « hanami » ?', 'Looking at cherry blossoms|Sweeping leaves|Ice fishing|Flying a kite', 'Regarder les cerisiers en fleurs|Balayer les feuilles|Pêcher sur la glace|Faire voler un cerf-volant', 'You look at the flowers. Then at the picnic. Mostly at the picnic.', 'On regarde les fleurs. Puis le pique-nique. Surtout le pique-nique.', 'fete');
q('How long does a cherry tree stay in full bloom?', 'Combien de temps un cerisier reste-t-il en pleine floraison ?', 'About a week|One hour|Three months|All year', 'Environ une semaine|Une heure|Trois mois|Toute l’année', 'That is why the whole country runs outside at the same time.', 'Voilà pourquoi tout le pays sort en courant en même temps.', 'fete');
q('What is “momiji”?', 'Qu’est-ce que le « momiji » ?', 'Red maple leaves|Summer rain|A snowman|A drum', 'Les érables rouges|La pluie d’été|Un bonhomme de neige|Un tambour', 'In autumn, the mountains turn red. Near Osaka, they fry the leaves.', 'En automne, la montagne devient rouge. Près d’Osaka, on fait frire les feuilles.', 'fete');
q('The rainy season, “tsuyu”, is written with the signs for…', 'La saison des pluies, « tsuyu », s’écrit avec les signes de…', 'Plum and rain|Frog and moon|Long and tear|Grey and sky', 'Prune et pluie|Grenouille et lune|Longue et larme|Gris et ciel', 'Because the plums are ripe just then. I only see wet socks.', 'Parce que les prunes sont mûres à ce moment. Moi, je vois des chaussettes mouillées.', 'fete');
q('What flies above the houses on Children’s Day, in May?', 'Qu’est-ce qui vole au-dessus des maisons à la fête des enfants, en mai ?', 'Carp streamers|Kites of cats|Red balloons|Paper planes', 'Des carpes en tissu|Des chats en papier|Des ballons rouges|Des avions en papier', 'The carp swims up the waterfall and never gives up. Take note.', 'La carpe remonte la cascade et n’abandonne jamais. Prends exemple.', 'fete');
q('At the star festival, Tanabata, where do you hang your wish?', 'À la fête des étoiles, Tanabata, où accroche-t-on son vœu ?', 'On a bamboo|On a door|On a boat|On a hat', 'À un bambou|À une porte|À un bateau|À un chapeau', 'Mine says: less climbing, more soba.', 'Le mien dit : moins de montée, plus de soba.', 'fete');
q('How many times do temple bells ring on New Year’s Eve?', 'Combien de fois sonnent les cloches des temples au Nouvel An ?', '108|12|24|365', '108|12|24|365', 'One for each human desire. I think they forgot a few.', 'Une fois par désir humain. Je crois qu’ils en ont oublié.', 'fete');
q('What do people throw at demons in February?', 'Que lance-t-on sur les démons en février ?', 'Beans|Snowballs|Shoes|Rice balls', 'Des haricots|Des boules de neige|Des chaussures|Des boules de riz', 'Roasted soybeans. Demons out, good luck in.', 'Des graines de soja grillées. Dehors les démons, dedans le bonheur.', 'fete');
q('On Valentine’s Day in Japan, who gives the chocolate?', 'À la Saint-Valentin au Japon, qui offre le chocolat ?', 'Women|Men|Teachers|Grandparents', 'Les femmes|Les hommes|Les professeurs|Les grands-parents', 'The men answer one month later, on White Day. If they remember.', 'Les hommes répondent un mois après, au White Day. S’ils y pensent.', 'fete');
q('What is a “ryokan”?', 'Qu’est-ce qu’un « ryokan » ?', 'A traditional inn|A long sword|A slow train|A wooden shoe', 'Une auberge traditionnelle|Un long sabre|Un train lent|Une chaussure en bois', 'You sleep on the floor, and it costs more. It is worth it.', 'On dort par terre, et ça coûte plus cher. Ça les vaut.', 'fete');
q('What is a “yukata”?', 'Qu’est-ce qu’un « yukata » ?', 'A light cotton kimono|A straw hat|A paper fan|A fish soup', 'Un kimono léger en coton|Un chapeau de paille|Un éventail|Une soupe de poisson', 'Left side over right. The other way is for funerals.', 'Le côté gauche sur le droit. L’inverse, c’est pour les morts.', 'fete');
q('What is a tatami mat made of?', 'En quoi est fait un tatami ?', 'Rush grass|Wool|Plastic|Silk', 'En jonc tressé|En laine|En plastique|En soie', 'It smells like a field after the rain. Shoes off.', 'Ça sent le champ après la pluie. Sans chaussures, merci.', 'fete');
q('Before you enter a hot spring bath, you must…', 'Avant d’entrer dans le bain d’un onsen, il faut…', 'Wash yourself|Eat a lemon|Ring a bell|Put on a swimsuit', 'Se laver|Manger un citron|Sonner une cloche|Mettre un maillot', 'The bath is for resting, not for cleaning.', 'Le bain, c’est pour se reposer, pas pour se laver.', 'fete');
q('What does a torii gate mark?', 'Que marque un torii ?', 'The entrance of a shrine|A bus stop|A fishing spot|A shop', 'L’entrée d’un sanctuaire|Un arrêt de bus|Un coin de pêche|Une boutique', 'Behind it, you are the guest of the gods. Wipe your feet.', 'Derrière, tu es l’invité des dieux. Essuie tes pieds.', 'fete');
q('Which animal guards the Inari shrines?', 'Quel animal garde les sanctuaires Inari ?', 'The fox|The tanuki|The cat|The crane', 'Le renard|Le tanuki|Le chat|La grue', 'The fox. Not the tanuki. We have complained.', 'Le renard. Pas le tanuki. Nous nous sommes plaints.', 'fete');
q('What is a tanuki?', 'Qu’est-ce qu’un tanuki ?', 'A raccoon dog|A small bear|A big cat|A hamster', 'Un chien viverrin|Un petit ours|Un gros chat|Un hamster', 'Me. That is me. Who said small bear?', 'Moi. C’est moi. Qui a dit petit ours ?', 'fete');
q('What does the cat with a raised paw bring?', 'Que porte le chat à la patte levée ?', 'Luck|Rain|Sleep|Mice', 'La chance|La pluie|Le sommeil|Des souris', 'It is not waving goodbye. It is calling the customers in.', 'Il ne dit pas au revoir. Il appelle les clients.', 'fete');
q('Your wish came true. What do you paint on the daruma?', 'Ton vœu s’est réalisé. Que peins-tu sur le daruma ?', 'Its second eye|A moustache|Its feet|A hat', 'Son deuxième œil|Une moustache|Ses pieds|Un chapeau', 'Until then it looks at you with one eye. All day long.', 'En attendant, il te regarde d’un seul œil. Toute la journée.', 'fete');
q('How many paper cranes should you fold to make a wish?', 'Combien de grues en papier faut-il plier pour faire un vœu ?', '1,000|7|88|10', '1 000|7|88|10', 'Start now. I will wait at the next hut.', 'Commence maintenant. Je t’attends au prochain refuge.', 'fete');
q('Which number is avoided in many Japanese hospitals?', 'Quel chiffre évite-t-on dans beaucoup d’hôpitaux japonais ?', '4|7|8|3', '4|7|8|3', 'Four is read “shi”. Like the word for death. So, no room four.', 'Quatre se lit « shi ». Comme le mot mort. Donc, pas de chambre quatre.', 'fete');
q('In a Japanese house, who takes off their shoes at the door?', 'Dans une maison japonaise, qui enlève ses chaussures à l’entrée ?', 'Everybody|Only children|Only guests|Nobody', 'Tout le monde|Les enfants|Les invités|Personne', 'So choose your socks in the morning as if the Emperor were coming.', 'Donc, le matin, choisis tes chaussettes comme si l’empereur venait.', 'fete');

// ---- Les arts et l'histoire
q('What is used to repair a bowl in kintsugi?', 'Avec quoi répare-t-on un bol dans l’art du kintsugi ?', 'Lacquer and gold|Rice and salt|Paper|Nails', 'De la laque et de l’or|Du riz et du sel|Du papier|Des clous', 'The bowl is more beautiful broken. I tell my knees the same.', 'Le bol est plus beau cassé. Je dis la même chose à mes genoux.', 'art');
q('How many syllables are in a haiku?', 'Combien de syllabes y a-t-il dans un haïku ?', '17|5|50|100', '17|5|50|100', 'Five, seven, five. Short. Like my legs.', 'Cinq, sept, cinq. Court. Comme mes jambes.', 'art');
q('What is a bonsai?', 'Qu’est-ce qu’un bonsaï ?', 'A real tree, kept small|A plastic plant|A kind of moss|A painted stone', 'Un vrai arbre gardé petit|Une plante en plastique|Une mousse|Une pierre peinte', 'Some are several hundred years old. Never sit on one.', 'Certains ont plusieurs centaines d’années. Ne t’assieds jamais dessus.', 'art');
q('What do sumo wrestlers throw into the ring?', 'Que lancent les sumos sur le ring ?', 'Salt|Rice|Flowers|Sand', 'Du sel|Du riz|Des fleurs|Du sable', 'It chases the bad spirits away. Some throw half a kilo.', 'Ça chasse les mauvais esprits. Certains en lancent un demi-kilo.', 'art');
q('You lose a sumo match if you touch the ground with…', 'On perd un combat de sumo si on touche le sol avec…', 'Anything but your feet|Your big toe|Your left foot|Both feet', 'Autre chose que les pieds|Son gros orteil|Son pied gauche|Les deux pieds', 'One finger is enough. Most fights last a few seconds.', 'Un doigt suffit. La plupart des combats durent quelques secondes.', 'art');
q('How many big sumo tournaments are there each year?', 'Combien y a-t-il de grands tournois de sumo par an ?', 'Six|One|Two|Thirty', 'Six|Un|Deux|Trente', 'Fifteen days each. The snacks are excellent.', 'Quinze jours chacun. Les bentos sont excellents.', 'art');
q('How many swords did a samurai wear?', 'Combien de sabres portait un samouraï ?', 'Two|One|Three|Five', 'Deux|Un|Trois|Cinq', 'One long, one short. Nobody else had the right to wear two.', 'Un long, un court. Personne d’autre n’avait le droit d’en porter deux.', 'art');
q('The towns of Iga and Koka are famous for their…', 'Les villes d’Iga et de Koka sont connues pour leurs…', 'Ninja|Sumo|Whales|Violins', 'Ninjas|Sumos|Baleines|Violons', 'We know they were there. Nobody saw them.', 'On sait qu’ils étaient là. Personne ne les a vus.', 'art');
q('What is a “maiko”?', 'Qu’est-ce qu’une « maiko » ?', 'An apprentice geisha|A tea bowl|A fortune teller|A fan', 'Une apprentie geisha|Un bol à thé|Une voyante|Un éventail', 'She sleeps on a special pillow so her hair does not move.', 'Elle dort sur un oreiller spécial pour ne pas abîmer sa coiffure.', 'art');
q('Who founded kabuki theatre?', 'Qui a fondé le théâtre kabuki ?', 'A woman, Okuni|A samurai, Musashi|A cook, Ando|A monk, Kukai', 'Une femme, Okuni|Un samouraï, Musashi|Un cuisinier, Ando|Un moine, Kukai', 'And later, women were forbidden on stage. Well done, gentlemen.', 'Et plus tard, on a interdit la scène aux femmes. Bravo, messieurs.', 'art');
q('How many strings does a shamisen have?', 'Combien de cordes a un shamisen ?', 'Three|One|Six|Thirteen', 'Trois|Une|Six|Treize', 'Three are enough to cry in a tavern.', 'Trois suffisent pour pleurer dans une taverne.', 'art');
q('Which flower is the symbol of the Emperor?', 'Quelle fleur est le symbole de l’empereur ?', 'The chrysanthemum|The rose|The lotus|The tulip', 'Le chrysanthème|La rose|Le lotus|La tulipe', 'It is on the cover of every Japanese passport.', 'Elle est sur la couverture de tous les passeports japonais.', 'art');
q('What did samurai women and monks fight with?', 'Quelle arme à long manche maniaient les femmes de samouraïs ?', 'The naginata|The boomerang|The slingshot|The trident', 'Le naginata|Le boomerang|Le lance-pierre|Le trident', 'A long pole with a blade. Very good for keeping people away.', 'Un long manche et une lame. Parfait pour garder ses distances.', 'art');

// ---- Aujourd'hui
q('When did the first bullet train run in Japan?', 'Quand le premier train à grande vitesse a-t-il roulé au Japon ?', 'In 1964|In 1914|In 1994|In 2014', 'En 1964|En 1914|En 1994|En 2014', 'Just before the Tokyo Olympics. On time, of course.', 'Juste avant les Jeux de Tokyo. À l’heure, bien sûr.', 'auj');
q('How late is the Tokyo–Osaka bullet train, on average?', 'De combien le train rapide Tokyo-Osaka est-il en retard, en moyenne ?', 'A minute or two|A quarter of an hour|An hour|It depends on the cat', 'Une minute ou deux|Un quart d’heure|Une heure|Ça dépend du chat', 'Typhoons and earthquakes included.', 'Typhons et tremblements de terre compris.', 'auj');
q('Which dog waits at Shibuya station in Tokyo?', 'Quel chien attend à la gare de Shibuya, à Tokyo ?', 'Hachiko|Pochi|Shiro|Rex', 'Hachiko|Pochi|Shiro|Rex', 'He waited for his master for almost ten years. Give me a minute.', 'Il a attendu son maître presque dix ans. Laisse-moi une minute.', 'auj');
q('QR codes were invented in Japan to follow…', 'Les QR codes ont été inventés au Japon pour suivre…', 'Car parts|Sushi|Lost cats|Trains', 'Des pièces de voitures|Des sushis|Des chats perdus|Des trains', 'In 1994. Now they show you the menu.', 'En 1994. Maintenant, ils te montrent le menu.', 'auj');
q('What should you avoid on a train in Japan?', 'Que vaut-il mieux éviter dans un train au Japon ?', 'Talking on the phone|Sleeping|Reading|Looking outside', 'Téléphoner|Dormir|Lire|Regarder dehors', 'Sleeping is fine. People even wake up at the right station. Magic.', 'Dormir, c’est permis. On se réveille même à la bonne gare. De la magie.', 'auj');
q('What is hard to find in a Japanese street?', 'Qu’est-ce qui est difficile à trouver dans une rue japonaise ?', 'A rubbish bin|A drink machine|A convenience store|A clean toilet', 'Une poubelle|Un distributeur|Une supérette|Des toilettes propres', 'You take your rubbish home. On the mountain too.', 'On rapporte ses déchets chez soi. Sur la montagne aussi.', 'auj');
q('When did the current era, Reiwa, begin?', 'Quand l’ère actuelle, Reiwa, a-t-elle commencé ?', 'In 2019|In 1989|In 2000|In 1945', 'En 2019|En 1989|En 2000|En 1945', 'New emperor, new era. The calendars were reprinted.', 'Nouvel empereur, nouvelle ère. On a réimprimé les calendriers.', 'auj');
q('Which Japanese coins have a hole in the middle?', 'Quelles pièces japonaises ont un trou au milieu ?', '5 and 50 yen|1 and 10 yen|100 and 500 yen|None', '5 et 50 yens|1 et 10 yens|100 et 500 yens|Aucune', 'Five yen sounds like “a good connection”. Give that one to the gods.', 'Cinq yens se dit comme « un bon lien ». Donne celle-là aux dieux.', 'auj');
q('In Japan, what do people like to ask about you?', 'Au Japon, que te demande-t-on volontiers pour te connaître ?', 'Your blood type|Your shoe size|Your licence plate|Your bank', 'Ton groupe sanguin|Ta pointure|Ta plaque de voiture|Ta banque', 'They say it shows your character. Mine is soy sauce.', 'On dit qu’il révèle ton caractère. Le mien, c’est sauce soja.', 'auj');
q('Where did the first capsule hotel open, in 1979?', 'Où le premier hôtel capsule a-t-il ouvert, en 1979 ?', 'Osaka|Kyoto|Nara|Sapporo', 'Osaka|Kyoto|Nara|Sapporo', 'You sleep in a drawer. It is cosy, like a sock.', 'On dort dans un tiroir. C’est douillet, comme une chaussette.', 'auj');
q('There is about one vending machine in Japan for every…', 'Au Japon, il y a environ un distributeur automatique pour…', '30 people|3 people|1,000 people|10,000 people', '30 habitants|3 habitants|1 000 habitants|10 000 habitants', 'Even on this mountain. The higher you are, the more the bottle costs.', 'Même sur cette montagne. Plus on monte, plus la bouteille coûte cher.', 'auj');

// ---- Les signes : [kanji, sens en, sens fr, lecture, commentaire en, commentaire fr]
const KANJI = [
  ['山', 'Mountain', 'Montagne', 'yama', 'Three peaks. You are on the middle one.', 'Trois pics. Tu es sur celui du milieu.'],
  ['川', 'River', 'Rivière', 'kawa', 'Three lines of water going down.', 'Trois filets d’eau qui descendent.'],
  ['火', 'Fire', 'Feu', 'hi', 'A person running with the arms up. Understandable.', 'On dirait quelqu’un qui court les bras en l’air. Normal.'],
  ['水', 'Water', 'Eau', 'mizu', 'On the mountain, it costs more than sake.', 'Sur la montagne, ça vaut plus cher que le saké.'],
  ['木', 'Tree', 'Arbre', 'ki', 'A trunk, branches, roots. Two of them make a wood.', 'Un tronc, des branches, des racines. Deux, ça fait un bois.'],
  ['森', 'Forest', 'Forêt', 'mori', 'Three trees. For the Japanese, that is already a forest.', 'Trois arbres. Pour les Japonais, c’est déjà une forêt.'],
  ['花', 'Flower', 'Fleur', 'hana', 'Hana also means nose. Do not mix them up in a compliment.', 'Hana veut aussi dire nez. Ne te trompe pas dans un compliment.'],
  ['雪', 'Snow', 'Neige', 'yuki', 'The top part is rain. Snow is rain you can sweep.', 'En haut, c’est la pluie. La neige, c’est une pluie qu’on balaie.'],
  ['雨', 'Rain', 'Pluie', 'ame', 'Look: four drops behind a window.', 'Regarde : quatre gouttes derrière une fenêtre.'],
  ['空', 'Sky', 'Ciel', 'sora', 'It also means empty. Like karate, the empty hand.', 'Ça veut aussi dire vide. Comme karaté, la main vide.'],
  ['海', 'Sea', 'Mer', 'umi', 'The three strokes on the left are drops of water.', 'Les trois traits de gauche sont des gouttes d’eau.'],
  ['月', 'Moon', 'Lune', 'tsuki', 'It also means month. The moon was the first calendar.', 'Ça veut aussi dire mois. La lune fut le premier calendrier.'],
  ['日', 'Sun', 'Soleil', 'hi', 'It also means day. And it begins the name of Japan.', 'Ça veut aussi dire jour. Et c’est le début du nom du Japon.'],
  ['星', 'Star', 'Étoile', 'hoshi', 'Sun on top, birth below. Pretty, no?', 'Le soleil en haut, la naissance en bas. Joli, non ?'],
  ['犬', 'Dog', 'Chien', 'inu', 'The sign for “big”, with a little dot: the ear.', 'Le signe « grand », avec un petit point : l’oreille.'],
  ['猫', 'Cat', 'Chat', 'neko', 'It refuses to be learned. Like a cat.', 'Il refuse de se laisser apprendre. Comme un chat.'],
  ['魚', 'Fish', 'Poisson', 'sakana', 'The head on top, the scales in the middle, four fins below.', 'La tête en haut, les écailles au milieu, quatre nageoires en bas.'],
  ['鳥', 'Bird', 'Oiseau', 'tori', 'On a menu, it is always chicken.', 'Sur un menu, c’est toujours du poulet.'],
  ['馬', 'Horse', 'Cheval', 'uma', 'Four legs and a mane in the wind.', 'Quatre pattes, et la crinière au vent.'],
  ['熊', 'Bear', 'Ours', 'kuma', 'Not me. I repeat: not me.', 'Pas moi. Je répète : pas moi.'],
  ['米', 'Rice', 'Riz', 'kome', 'Grains flying everywhere. I was hungry too.', 'Des grains qui volent partout. Moi aussi, j’avais faim.'],
  ['茶', 'Tea', 'Thé', 'cha', 'Grass on top. My favourite sign. Officially.', 'De l’herbe en haut. Mon signe préféré. Officiellement.'],
  ['酒', 'Alcohol', 'Alcool', 'sake', 'On the right, a jar. I recognised it from far away.', 'À droite, une jarre. Je l’ai reconnue de loin.'],
  ['肉', 'Meat', 'Viande', 'niku', 'Look for it on restaurant signs.', 'Cherche-le sur l’enseigne des restaurants.'],
  ['寺', 'Temple', 'Temple', 'tera', 'Find it on a map, and walk slowly.', 'Trouve-le sur un plan, et marche doucement.'],
  ['城', 'Castle', 'Château', 'shiro', 'The part on the left is the earth. A castle starts with a wall.', 'À gauche, c’est la terre. Un château commence par un mur.'],
  ['駅', 'Station', 'Gare', 'eki', 'On the left, a horse. Stations used to have horses.', 'À gauche, un cheval. Les gares avaient des chevaux, avant.'],
  ['門', 'Gate', 'Porte', 'mon', 'Two doors, like in an old western.', 'Deux battants, comme dans un vieux western.'],
  ['橋', 'Bridge', 'Pont', 'hashi', 'Hashi also means chopsticks. Do not cross those.', 'Hashi veut aussi dire baguettes. On traverse moins bien dessus.'],
  ['島', 'Island', 'Île', 'shima', 'A bird resting on a mountain, in the sea.', 'Un oiseau posé sur une montagne, en mer.'],
  ['石', 'Stone', 'Pierre', 'ishi', 'There is one in your shoe. There always is.', 'Il y en a une dans ta chaussure. Il y en a toujours une.'],
  ['金', 'Gold', 'Or', 'kin', 'It also means money. Quite logical.', 'Ça veut aussi dire argent. Assez logique.'],
  ['力', 'Strength', 'Force', 'chikara', 'You will need it after the eighth station.', 'Tu en auras besoin après la huitième station.'],
  ['夢', 'Dream', 'Rêve', 'yume', 'A first dream of the year with Mount Fuji brings luck.', 'Rêver du mont Fuji au Nouvel An porte bonheur.'],
  ['愛', 'Love', 'Amour', 'ai', 'Look in the middle: there is a heart.', 'Regarde au milieu : il y a un cœur.'],
  ['心', 'Heart', 'Cœur', 'kokoro', 'It means the heart and the mind. They did not choose.', 'C’est le cœur et l’esprit à la fois. Ils n’ont pas choisi.'],
  ['春', 'Spring', 'Printemps', 'haru', 'The season of flowers and of runny noses.', 'La saison des fleurs et des nez qui coulent.'],
  ['夏', 'Summer', 'Été', 'natsu', 'The season to climb Mount Fuji.', 'La saison pour monter au mont Fuji.'],
  ['秋', 'Autumn', 'Automne', 'aki', 'Rice and fire: the fields burn at sunset.', 'Le riz et le feu : les champs s’embrasent au couchant.'],
  ['冬', 'Winter', 'Hiver', 'fuyu', 'The two drops at the bottom are ice.', 'Les deux gouttes du bas sont de la glace.'],
  ['風', 'Wind', 'Vent', 'kaze', 'As in kamikaze, the wind of the gods.', 'Comme dans kamikaze, le vent des dieux.'],
  ['鬼', 'Demon', 'Démon', 'oni', 'The small tail on the right. And the horn on top.', 'La petite queue à droite. Et la corne en haut.'],
  ['侍', 'Samurai', 'Samouraï', 'samurai', 'It means: the one who serves. With two swords.', 'Ça veut dire : celui qui sert. Avec deux sabres.'],
  ['桜', 'Cherry tree', 'Cerisier', 'sakura', 'A tree, a woman, and three petals falling.', 'Un arbre, une femme, et trois pétales qui tombent.'],
  ['滝', 'Waterfall', 'Cascade', 'taki', 'Water on the left, a dragon on the right. Perfect.', 'De l’eau à gauche, un dragon à droite. Parfait.'],
  ['竜', 'Dragon', 'Dragon', 'ryu', 'He lives in the water and makes the rain.', 'Il vit dans l’eau et fabrique la pluie.'],
  ['船', 'Boat', 'Bateau', 'fune', 'On the left, a small boat. The rest is for the paddle.', 'À gauche, une barque. Il suffit de ramer.'],
  ['車', 'Car', 'Voiture', 'kuruma', 'A cart seen from above: one wheel on each side.', 'Une charrette vue d’en haut : une roue de chaque côté.'],
  ['本', 'Book', 'Livre', 'hon', 'A tree with a mark at the root. It also ends the name of Japan.', 'Un arbre marqué à la racine. C’est aussi la fin du nom du Japon.'],
  ['耳', 'Ear', 'Oreille', 'mimi', 'Bread crust is called the ear of the bread. True.', 'La croûte du pain s’appelle l’oreille du pain. C’est vrai.'],
  ['目', 'Eye', 'Œil', 'me', 'An eye, standing up. It got tired of lying down.', 'Un œil, debout. Il en avait assez d’être couché.'],
  ['手', 'Hand', 'Main', 'te', 'Count the fingers. There is one too many.', 'Compte les doigts. Il y en a un de trop.'],
  ['口', 'Mouth', 'Bouche', 'kuchi', 'Open. Like yours, on the last climb.', 'Grande ouverte. Comme la tienne, dans la dernière montée.'],
  ['足', 'Foot', 'Pied', 'ashi', 'Thank them tonight.', 'Remercie-les ce soir.'],
];
// (des signes trop proches pour se servir de mauvaise réponse l'un à l'autre)
const PROCHES = [['Tree', 'Forest', 'Cherry tree'], ['Water', 'River', 'Sea', 'Rain', 'Waterfall'], ['Temple', 'Castle', 'Gate'], ['Sun', 'Moon', 'Star', 'Sky'], ['Snow', 'Winter'], ['Alcohol', 'Tea'], ['Love', 'Heart'], ['Fish', 'Meat', 'Bird'], ['Demon', 'Dragon'], ['Flower', 'Cherry tree', 'Spring'], ['Mountain', 'Stone', 'Island'], ['Car', 'Station', 'Boat']];

// ---- Les anagrammes : [mot, indice en, indice fr] (les réponses acceptées en plus : après une barre)
const ANAGRAMMES = [
  ['TOKYO|KYOTO', 'A city (two answers!)', 'Une ville (deux réponses !)'], ['OSAKA', 'A city', 'Une ville'], ['NAGOYA', 'A city', 'Une ville'], ['SAPPORO', 'A snowy city', 'Une ville de neige'], ['FUKUOKA', 'A city', 'Une ville'], ['HIROSHIMA', 'A city', 'Une ville'],
  ['NAGASAKI', 'A harbour city', 'Un port'], ['YOKOHAMA', 'A harbour city', 'Un port'], ['OKINAWA', 'Tropical islands', 'Des îles tropicales'], ['HOKKAIDO', 'A big island', 'Une grande île'], ['SHIBUYA', 'A district of Tokyo', 'Un quartier de Tokyo'], ['HARAJUKU', 'A district of Tokyo', 'Un quartier de Tokyo'],
  ['SUSHI', 'Food', 'À manger'], ['RAMEN', 'Food', 'À manger'], ['TEMPURA', 'Food', 'À manger'], ['ONIGIRI', 'Food', 'À manger'], ['EDAMAME', 'Food', 'À manger'], ['TERIYAKI', 'Food', 'À manger'], ['WASABI', 'Careful, it is hot', 'Attention, ça pique'], ['MATCHA', 'You drink it', 'Ça se boit'], ['BENTO', 'Your lunch is inside', 'Ton repas est dedans'], ['MOCHI', 'A sweet', 'Une douceur'],
  ['SAKURA', 'In spring', 'Au printemps'], ['MOMIJI', 'In autumn', 'En automne'], ['BONSAI', 'A tree', 'Un arbre'], ['TANUKI', 'An animal. Handsome', 'Un animal. Très beau'],
  ['NINJA', 'You never see one', 'On n’en voit jamais'], ['SAMURAI', 'Two swords', 'Deux sabres'], ['KATANA', 'It cuts', 'Ça coupe'], ['GEISHA', 'In Kyoto', 'À Kyoto'], ['KIMONO', 'You wear it', 'Ça se porte'], ['YUKATA', 'You wear it in summer', 'Ça se porte en été'],
  ['ORIGAMI', 'With paper', 'Avec du papier'], ['KARAOKE', 'Poor neighbours', 'Pauvres voisins'], ['KABUKI', 'On a stage', 'Sur une scène'], ['HAIKU', 'Very short', 'Très court'], ['MANGA', 'You read it', 'Ça se lit'], ['ANIME', 'You watch it', 'Ça se regarde'],
  ['TATAMI', 'Under your feet', 'Sous tes pieds'], ['TORII', 'A red gate', 'Une porte rouge'], ['ONSEN', 'Very hot water', 'De l’eau très chaude'], ['DARUMA', 'It has one eye', 'Il n’a qu’un œil'], ['KOTATSU', 'A warm table', 'Une table chaude'], ['SHINKANSEN', 'Very fast', 'Très rapide'], ['KARATE', 'A sport', 'Un sport'],
];

const melanger = (l) => { const t = [...l]; for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
const hasard = (l) => l[Math.floor(Math.random() * l.length)];
/** La ressemblance de deux noms de lieux : deux sanctuaires Inari ne se proposent pas l'un contre l'autre. */
const motsDe = (s) => new Set(String(s).toLowerCase().split(/[^\p{L}]+/u).filter((m) => m.length > 3 && !/^(shrine|temple|castle|mount|lake|falls|park|waterfall|jinja|taisha|japan|sanctuaire|château|mont|cascade|lac|parc)$/.test(m)));
const sansAccents = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** lieux : [{ id, nom: { en, fr, ja }, prefecture, photo, video }] ; missionDe(id) → le petit fait vrai du lieu, ou ''. */
export function creerQuestions({ langue, lieux, faitDe, passees = [] }) {
  const L = langue, deja = new Set(passees), tas = new Map();
  const X = {
    en: { ou: 'Which prefecture is this in?', quel: 'What is this place called?', carte: 'Which prefecture is red on the map?', kanji: 'What does this kanji mean?', mot: 'Put the letters back in order', lit: (r) => `It is read “${r}”.`, la: (p) => `In ${p}.` },
    fr: { ou: 'Dans quelle préfecture est-ce ?', quel: 'Comment s’appelle ce lieu ?', carte: 'Quelle préfecture est en rouge sur la carte ?', kanji: 'Que veut dire ce kanji ?', mot: 'Remets les lettres dans l’ordre', lit: (r) => `Ça se lit « ${r} ».`, la: (p) => `Préfecture : ${p}.` },
  }[L];
  const pref = (c) => PREFECTURES[c]?.[L] || PREFECTURES[c]?.en || '';
  /** La prochaine d'une liste, jamais deux fois le même jour tant qu'il en reste. */
  function piocher(sorte, liste, cle, condition = () => true) {
    let t = tas.get(sorte);
    const neuves = () => melanger(liste.filter((x) => !deja.has(`${sorte}:${cle(x)}`)));
    if (!t?.some(condition)) { t = neuves(); if (!t.some(condition)) { for (const k of [...deja]) if (k.startsWith(`${sorte}:`)) deja.delete(k); t = neuves(); } tas.set(sorte, t); }
    const i = Math.max(0, t.findIndex(condition)), [x] = t.splice(i, 1);
    deja.add(`${sorte}:${cle(x)}`);
    return x;
  }
  /** Mélange les réponses et garde la trace de la bonne (la première). La place de la bonne change d'une question à l'autre. */
  let derniere = -1, suite = 0;
  function poser(o, options) {
    let bonne;
    do bonne = Math.floor(Math.random() * 4); while (bonne === derniere && suite >= 2);
    suite = bonne === derniere ? suite + 1 : 1; derniere = bonne;
    const reste = melanger(options.slice(1, 4));
    reste.splice(bonne, 0, options[0]);
    return { ...o, options: reste, bonne };
  }
  const deLieu = lieux.filter((l) => l.photo && l.prefecture && l.nom.en), parPref = [...new Set(deLieu.map((l) => l.prefecture))], toutes = Object.keys(PREFECTURES).map(Number);
  const dans = (l, n) => { const s = sansAccents(`${l.nom.en} ${l.nom.fr}`); return s.includes(sansAccents(PREFECTURES[n].en)); };
  const ville = { generale: (condition) => {
    const x = piocher('g', GENERALES, (g) => g.t.en, condition);
    return poser({ sorte: 'generale', sujet: x.sujet, texte: x.t[L], fait: x.f[L] }, x.o[L]);
  } };
  function lieuOu() { // une photo : dans quelle préfecture ?
    const l = piocher('l', deLieu, (x) => x.id, (x) => !dans(x, x.prefecture));
    const autres = melanger(parPref.filter((p) => p !== l.prefecture)).slice(0, 3);
    return poser({ sorte: 'lieu', texte: X.ou, image: l.photo, lieu: l, fait: `${l.nom[L] || l.nom.en}. ${faitDe(l)}`.trim() }, [l.prefecture, ...autres].map(pref));
  }
  function lieuNom() { // une photo : comment ça s'appelle ?
    const l = piocher('l', deLieu, (x) => x.id, (x) => (x.nom[L] || x.nom.en).length <= 24), m = motsDe(l.nom.en);
    const autres = melanger(deLieu.filter((x) => x !== l && (x.nom[L] || x.nom.en).length <= 24 && ![...motsDe(x.nom.en)].some((k) => m.has(k)))).slice(0, 3);
    return poser({ sorte: 'lieu', texte: X.quel, image: l.photo, lieu: l, fait: `${X.la(pref(l.prefecture))} ${faitDe(l)}`.trim() }, [l, ...autres].map((x) => x.nom[L] || x.nom.en));
  }
  function carte() { // une préfecture en rouge (jamais deux petites voisines : on les confondrait à juste titre)
    const p = piocher('p', toutes, (x) => x), autres = melanger(toutes.filter((x) => Math.abs(x - p) > 2)).slice(0, 3), ici = hasard(deLieu.filter((l) => l.prefecture === p)) || null;
    const nom = ici && (ici.nom[L] || ici.nom.en);
    return poser({ sorte: 'carte', texte: X.carte, pref: p, fait: nom ? (L === 'fr' ? `C’est là que se trouve ce lieu de ma carte : ${nom}.` : `That is where you find ${nom}, one of the places on my map.`) : (L === 'fr' ? 'Je n’ai encore aucun lieu là-bas. Un jour.' : 'I have no place there on my map yet. One day.') }, [p, ...autres].map(pref));
  }
  function kanji() {
    const k = piocher('k', KANJI, (x) => x[0]), i = L === 'fr' ? 2 : 1, pres = new Set(PROCHES.filter((g) => g.includes(k[1])).flat());
    const autres = melanger(KANJI.filter((x) => x !== k && !pres.has(x[1]))).slice(0, 3);
    return poser({ sorte: 'kanji', texte: X.kanji, kanji: k[0], fait: `${X.lit(k[3])} ${L === 'fr' ? k[5] : k[4]}` }, [k, ...autres].map((x) => x[i]));
  }
  function anagramme() {
    const x = piocher('a', ANAGRAMMES, (y) => y[0]), bons = x[0].split('|'), mot = bons[0];
    let lettres;
    do lettres = melanger([...mot]); while (bons.includes(lettres.join('')) || (mot.length > 5 && lettres.slice(0, 3).join('') === mot.slice(0, 3)));
    return { sorte: 'mot', texte: X.mot, indice: x[L === 'fr' ? 2 : 1], mot, bons, lettres, fait: '' };
  }
  return {
    passees: () => [...deja],
    /** Dix questions : de tout, du facile au début, une du mont Fuji, une anagramme ×3 au milieu, la dernière ×6. */
    expedition() {
      const sujets = melanger(['table', 'mots', 'geo', 'fete', 'art', 'auj']), g = (s) => ville.generale((x) => x.sujet === s);
      const l = [g(sujets[0]), lieuOu(), kanji(), g(sujets[1]), anagramme(), carte(), g('fuji'), lieuNom(), Math.random() < 0.5 ? kanji() : g(sujets[2]), g(sujets[3])];
      return l.map((x, i) => ({ ...x, n: i + 1, fois: i === 4 ? 3 : i === 9 ? 6 : 1, dit: x.dit || x.texte }));
    },
    tout: { GENERALES, KANJI, ANAGRAMMES },
  };
}
