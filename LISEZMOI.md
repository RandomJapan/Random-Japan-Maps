# Carte 3D « Random Japan Place » : mode d'emploi

## Ajouter un lieu (à chaque nouveau TikTok)

Tout se passe dans le tableau **Google Sheets « Random Japan Place - Lieux de la carte »** (dans ton Google Drive).

### La méthode rapide : le robot 🤖

1. Sur TikTok, fais **Partager → Copier le lien** de ta nouvelle vidéo.
2. Dans l'onglet **Lieux**, sur la première ligne vide : écris d'abord le nom du lieu dans **Nom (EN)**, comme dans ta légende (par exemple `Koboyama Tumulus | Nagano`), puis colle le lien dans **Lien TikTok**.
   - Depuis le 20 octobre 2026, TikTok ne donne plus toujours la légende de la vidéo au robot. Avant, il suffisait de coller le lien seul : le robot lisait le nom dans ta légende. Ça marche encore parfois, mais avec le nom écrit, c'est sûr.
3. Attends environ une minute. Le robot remplit toute la ligne : noms en 3 langues, catégorie, GPS, descriptions en 3 langues. Il la colore ensuite en **jaune** (« À vérifier »).
4. Relis la ligne jaune. Corrige si besoin, puis efface le « Oui » de **À vérifier** et remets le fond en blanc.

Le lieu apparaît sur la carte dès que le robot a fini, en environ 5 minutes.

**La colonne « Robot »** (tout à droite) dit ce que fait le robot :
| Message | Ça veut dire… |
|---|---|
| ⏳ Le robot travaille… | Il est en train de remplir la ligne. |
| ⏳ Petit souci… | Google ou TikTok n'a pas répondu. Le robot réessaie tout seul 10 minutes plus tard. |
| ❌ TikTok ne donne pas la légende… | Écris le nom du lieu dans **Nom (EN)** (comme dans ta légende), puis efface ce message : le robot recommence dans les 10 minutes. |
| 🤖 Rempli par le robot… | C'est fini. Lis la suite du message : il y note ses doutes (par exemple « position approximative »). |
| ❌ … | Il n'y arrive pas. Lis le message. **Efface-le** pour qu'il réessaie, ou remplis la ligne à la main. |

- **Position pas sûre** : le robot met `Non` dans **Afficher ?**, pour ne pas planter une épingle au mauvais endroit. Vérifie la position sur Google Maps, corrige-la si besoin, puis mets `Oui`.
- **Lieu peu connu** : la description reste simple. Le robot ne sait que ce qu'il trouve sur Wikipédia et Google Maps, alors ajoute les détails toi-même.
- **Écris le nom exact de Google Maps** dans ta légende (par exemple `Ibuki Tree Art Sculpture | Kagawa 📍`). Le robot le cherche tel quel dans Google Maps : c'est comme ça qu'il trouve la position exacte.
- **Vidéo avec plusieurs lieux** (un top 5, « Winter in Japan »…) : le robot l'enlève de **Lieux** et la range dans l'onglet **À trier**.
- **Vidéo déjà sur la carte** : le robot te le dit dans la colonne Robot. Tu peux supprimer la ligne.
- **Gratuit** : le robot utilise l'IA Gemini de Google en version gratuite. Elle a une limite par jour, bien au-delà de quelques vidéos. Si elle est atteinte, le robot le dit et réessaie plus tard.
- **Où est le robot ?** Dans le projet **« Robot carte »** sur [script.google.com](https://script.google.com). La clé de l'IA y est rangée dans ⚙️ **Paramètres du projet → Propriétés du script → `CLE_GEMINI`**. Ne la donne à personne.
- Le robot passe aussi tout seul **toutes les 10 minutes**, au cas où il aurait raté un lien.

### La vignette du lieu (l'image en haut de la fiche)

Depuis le 20 octobre 2026, TikTok ne donne plus l'image de couverture de tes vidéos. Les anciens lieux gardent la leur : elle avait été copiée dans la carte avant. Pour les nouveaux, la vignette est fabriquée **toute seule** à partir de ton fichier vidéo, comme le fait TikTok : une belle image de ta vidéo, avec ton cartouche du titre, recadrée pareil.

- **Ce qu'il faut :** ta vidéo finale dans `D:\Vidéos\Tik Tok\Vidéo lieux random japon`, avec **le même nom que dans Nom (EN)** (par exemple `Lake Kagami.mp4`). C'est déjà ce que tu fais.
- **Quand :** ton PC vérifie toutes les 30 minutes, tant qu'il est allumé (et à chaque démarrage). Dès qu'un lieu du tableau n'a pas de vignette et que sa vidéo est là, il la fabrique et la met en ligne. Une notification Windows te le dit (« Carte du Japon : vignette ajoutée »).
- **Si le nom ne correspond pas :** une notification te prévient (« vignette en attente »). Renomme la vidéo comme dans Nom (EN), ou écris le nom du fichier dans `Vignettes.txt` (voir juste en dessous).
- **Changer l'image choisie :** ouvre `Vignettes.txt` dans le même dossier, ajoute une ligne avec le nom du lieu et la seconde de la vidéo que tu veux, par exemple `Lake Kagami = 12`, et enregistre. La vignette change dans la demi-heure. Tu peux aussi simplement me le dire.
- L'ordinateur choisit une belle image (nette, colorée), pas forcément celle que tu aurais prise. Par exemple, pour Ena Gorge tu avais choisi le pont rouge, lui aurait pu prendre les fleurs.
- Si un jour TikTok redonne les couvertures, le robot de nuit remettra tout seul celle que tu as choisie dans l'appli TikTok (sauf si tu en as choisi une dans `Vignettes.txt`).
- **Arrêter :** dans le Planificateur de tâches de Windows, la tâche s'appelle « Vignettes carte Japon ». Tu peux la désactiver ou me demander de l'enlever.

### La méthode à la main

1. Onglet **Lieux** : descends jusqu'à la première ligne vide.
2. **Nom (EN)** : le nom du lieu en anglais. Le français et le japonais se remplissent tout seuls.
3. **Catégorie** : choisis-la dans le menu déroulant.
4. **Coordonnées GPS** : dans Google Maps, fais un clic droit sur le lieu, puis clique sur les chiffres qui apparaissent en haut du menu (par exemple `34.4197, 131.0626`). Ils sont copiés : colle-les dans la case.
5. **Lien TikTok** : colle le lien de ta vidéo.
6. **Description (EN)** : 2 ou 3 phrases en anglais. Les traductions se font toutes seules.
7. C'est fini ! Le lieu apparaît sur la carte **en environ 5 minutes**. Il n'y a rien d'autre à faire.

> **Photo** : laisse la case vide, la carte prendra la vignette de ta vidéo (voir « La vignette du lieu » plus haut).
> **Traductions** : tu peux écrire par-dessus une traduction automatique si elle ne te plaît pas.

## Les grandes villes et tes carrousels (octobre 2026)

Sur la carte, chaque grande ville a un petit pin dessiné (une ville en miniature). Un clic montre son contour en « plan ancien » et sa fiche : une courte description, et ton carrousel TikTok si tu en as fait un. Ses lieux sont numérotés sur la carte. Un clic sur un lieu ouvre un encadré avec ton texte, et le carrousel va à la bonne photo.

### Ajouter un carrousel : le robot 🤖

1. Sur TikTok, fais **Partager → Copier le lien** de ton carrousel.
2. Dans l'onglet **Villes**, sur la première ligne vide, colle le lien dans **Lien TikTok**.
3. Copie la **légende** du carrousel (le texte « 📍1- … 📍2- … » sous tes photos) et colle-la dans **Légende** de la même ligne. Le robot ne peut pas la lire lui-même : TikTok la lui cache.
4. Attends une à deux minutes. Le robot :
   - reconnaît la ville et chaque lieu numéroté, d'après ton texte ;
   - les place avec Google Maps ;
   - traduit tes textes en français et en japonais ;
   - écrit une ligne par lieu dans l'onglet **Lieux des villes**, en **jaune** (à vérifier).
5. Relis les lignes jaunes. Le plus important, c'est le **nom** de chaque lieu : le robot le devine d'après ta description, et il peut se tromper quand deux lieux se ressemblent. Corrige si besoin, puis remets le fond en blanc.

Le carrousel apparaît sur la carte dès que le robot a fini.

- **La ville est déjà sur la carte** (Kobe, Osaka…) : le robot met le carrousel dans sa ligne et supprime la ligne où tu l'avais collé. C'est normal.
- **Une ville qui n'est pas encore sur la carte** (comme Takayama l'était) : le robot l'ajoute. Il écrit son nom japonais, sa position et une courte description. Son pin apparaît tout de suite, et son contour est dessiné **la nuit suivante**.
- **Un lieu qu'il ne trouve pas sur Google Maps** : il reste dans la liste et dans le carrousel, mais sans point sur la carte. Pour lui en donner un, colle ses coordonnées dans **Coordonnées GPS** de sa ligne (clic droit sur le lieu dans Google Maps).
- **Une seule photo par lieu, dans l'ordre** : le n° 1 de ta légende doit être la 1re photo après la couverture, etc.
- **Un seul carrousel par ville.** Pour en changer : supprime ses lignes dans **Lieux des villes**, puis colle le nouveau lien et la nouvelle légende dans la ligne de la ville et efface sa case **Robot**.
- **La colonne « Robot »** de l'onglet Villes marche comme celle des lieux : 📝 = il attend la légende, ⏳ = il travaille, 🤖 = fini (avec ses doutes), ❌ = il n'y arrive pas (lis le message, puis efface-le pour qu'il réessaie).

## Autres réglages dans le tableau

| Je veux… | Je fais… |
|---|---|
| Cacher un lieu sans l'effacer | Colonne **Afficher ?** : mets `Non` |
| Créer une catégorie | Onglet **Catégories** : ajoute une ligne (nom, icône, couleur, noms EN/FR/JA, ordre) |
| Changer une icône | Onglet **Catégories**, colonne **Icône** : un nom de l'onglet **Icônes**, ou un emoji 🍜 |
| Voir toutes les icônes | Ouvre la page `…/icones.html` de ton site |
| Voir tous les modèles 3D | Ouvre la page `…/modeles.html` de ton site |
| Relire ce que Claude a ajouté | Les lignes jaunes ont « À vérifier = Oui ». Corrige si besoin, puis efface le « Oui » |
| Dire quand aller voir un lieu | Colonne **Saisons** (voir « Quand partir ? » plus bas) |

⚠️ Ne change pas les titres des colonnes (ligne 1), ni le nom des onglets **Lieux** et **Catégories**.

## La carte sur téléphone (octobre 2026)

Sur téléphone, la carte prend presque tout l'écran (tu as choisi l'interface « plein écran » sur les maquettes) :
- en haut à gauche, le logo (il ouvre ton TikTok) et l'heure au Japon (touche le soleil ou la lune pour passer du jour à la nuit) ;
- en haut à droite, deux raccourcis : tes favoris (le cœur, avec leur nombre) et l'événement en cours (la citrouille pendant Halloween) ;
- en bas, trois boutons : **Menu**, le gros bouton rouge **Au hasard** (un appui, et la carte t'emmène dans un lieu au hasard) et **Chercher** ;
- le menu contient tout le reste : les catégories, le hasard par région, la visite guidée, « Quand partir ? », les légendes, les favoris, Halloween, la musique et la langue.
- en bas à gauche, le petit **i** ouvre les sources de la carte (OpenStreetMap, Mapterhorn…) : elles s'affichent 5 secondes à l'ouverture, puis se replient toutes seules (ou dès qu'on touche la carte), comme le permettent les règles d'OpenStreetMap ;
- chaque panneau a sa croix en haut à droite pour le fermer.

La langue se met toute seule dans celle du téléphone (français, anglais ou japonais ; anglais pour les autres langues), tant que le visiteur n'en a pas choisi une autre dans le menu. Sur ordinateur, rien n'a changé.

Quand on ouvre la carte depuis TikTok ou Instagram (le lien de ta bio), elle s'ouvre dans leur navigateur à eux, moins fluide. Une petite fenêtre en haut le dit (« Pour une meilleure fluidité, ouvre la carte dans ton navigateur : touche ⋯ en haut à droite, puis « Ouvrir dans le navigateur » »), avec une flèche vers ce menu. « Continuer ici » la ferme ; elle revient à chaque nouvelle ouverture depuis l'appli. Dans Chrome ou Safari, elle n'apparaît jamais.

## Les modèles 3D

Quand on zoome sur la carte, chaque lieu montre un petit modèle 3D posé sur le relief, avec son repère juste au-dessus :
- un torii pour les sanctuaires, un temple, un château, une montagne, une cascade, etc. ;
- peint comme une aquarelle et entouré d'un trait d'encre, comme les dessins des légendes ;
- sans socle : il est posé directement sur le relief, sur son petit bout de terrain (herbe, sable, eau…).

Un appui sur le modèle ouvre la fiche du lieu, comme un appui sur le repère.

**Le modèle dépend de l'icône de la catégorie**, pas du lieu lui-même : tous les temples ont le même petit temple.
- Pour changer le modèle d'une catégorie, change son icône dans l'onglet **Catégories**.
- Une catégorie avec un emoji montre une stèle de pierre.
- La page `…/modeles.html` de ton site montre tous les modèles.

## La mer vivante

Quand on voit tout le Japon, la mer bouge un peu, comme une vieille carte qui prendrait vie :
- **la houle** : les lignes d'eau autour des îles avancent doucement vers les plages ;
- **des bateaux de l'époque Edo** (des kitamae-bune, petits modèles 3D avec leur grande voile à bandes). De temps en temps, un bateau apparaît au large, file vers un port de l'époque (Edo, Osaka, Nagasaki, Hakodate…) ou en repart, puis s'efface avant la côte. Il n'y en a jamais plus de 2 à la fois ;
- **une baleine** qui sort de l'eau et souffle, toutes les 30 à 55 secondes environ, à des endroits connus pour les baleines (Kōchi, Muroto, Okinawa, Ogasawara…) ;
- **un serpent de mer**, plus rare (toutes les 1 min 30 à 2 min environ), comme sur les cartes anciennes ;
- **un typhon**, une minute après l'arrivée puis toutes les 15 minutes. Il naît au large, au sud, monte vers le nord en tournant, avec la pluie, des éclairs et le vent, puis se défait en mer. Si le visiteur regarde un lieu de près à ce moment-là, le typhon attend qu'il dézoome.

Tout disparaît quand on zoome sur un lieu. Si le téléphone est réglé pour réduire les animations, la mer reste immobile.

## Rien que le Japon, et la mer jusqu'à l'horizon (octobre 2026)

- **Seul le Japon a du relief.** Les pays voisins, leurs îles et leurs montagnes au loin sont devenus de la mer : la Corée, Sakhaline, Taïwan, les Kouriles du nord… Comme sur les cartes officielles japonaises, la carte garde les 4 îles au nord-est d'Hokkaidō (Kunashiri, Etorofu, Shikotan, Habomai) et l'îlot de Takeshima (ton choix).
- **La mer va jusqu'à l'horizon.** Plus de « carré » au bout de la carte quand on l'incline : la mer continue, dans la brume, jusqu'au ciel. On peut incliner un peu plus qu'avant (78° au lieu de 72°) pour voir le ciel.
- **Le soleil se couche.** Au coucher du soleil au Japon (et à son lever), en inclinant la carte vers l'ouest (vers l'est le matin), on voit le soleil descendre et passer derrière l'horizon, dans sa vraie direction. Pour le filmer à n'importe quelle heure : `?heure=16:50` dans l'adresse (l'heure exacte change avec la saison).

## Halloween (du 20 au 31 octobre)

Pendant l'événement, la carte se déguise :
- un bouton **Halloween** (une citrouille) ouvre le panneau « Halloween au Japon » : comment se fête Halloween au Japon, le défilé des cent démons (avec un bouton pour le faire passer tout de suite) et la chasse aux yōkai ;
- les épingles portent un **chapeau de sorcière** ;
- des **chauves-souris** volent à la place des grues ;
- un **chat noir** est assis sur le cartouche « Japan 日本 Japon », et une **toile d'araignée** est tendue dans le coin en haut à droite, avec sa jorō-gumo (l'araignée jaune et noire des jardins japonais) qui descend au bout de son fil et remonte ;
- la nuit, quand on zoome, des **hitodama** (feux follets japonais, bleu pâle) flottent autour des temples, à la place des feuilles qui tombent ;
- la nuit, de près, le **défilé des cent démons** (Hyakki Yagyō) traverse parfois la carte : lanterne et ombrelle hantées, renard, tanuki, kappa, oni, tengu, femme au long cou… On les touche pour lire leur histoire ;
- la **chasse aux yōkai** : 7 yōkai sont cachés dans des lieux hantés (Osorezan, Yotsuya, Kyoto, Himeji, Sakaiminato, Ōboke, Kimotsuki). On zoome sur une région pour les trouver. Pour ne pas les confondre avec les légendes de toute l'année, ils ont une lueur orange (violette la nuit) et une citrouille allumée à leurs pieds, et leur bulle commence par « Spécial Halloween ». Le panneau compte ceux qu'on a trouvés, et quand on a les 7, une image « Chasse terminée ! » est à partager.

**Visible par tous les visiteurs depuis le 20 octobre au soir** (le réglage `halloween` de `config.js` : `public: true` ; avec `false`, seulement en mode développeur). Le **1er novembre à minuit**, tout disparaît tout seul et la carte redevient normale (grues, feuilles d'automne).

Pour voir le défilé ou les feux follets de jour, passe la carte en nuit avec le bouton soleil/lune à côté de l'heure.

## Noël : le calendrier de l'Avent (en préparation, mode développeur)

Du 1er au 24 décembre, une case s'ouvre chaque jour (à minuit chez chaque visiteur). On peut ouvrir les cases des jours passés. Chaque case donne un cadeau, emmène vers un lieu d'hiver de ta carte, ajoute une décoration et raconte une coutume japonaise (« Le savais-tu ? »). C'est la maquette que tu as validée le 10 novembre 2026.
- Le bouton **Calendrier** (un cadeau) a un point rouge tant que la case du jour n'est pas ouverte. Sur téléphone, il est en haut à droite et dans le Menu.
- Les épingles des lieux portent un **bonnet de Père Noël**.
- **Déjà prêts :** la case 1 (« Ton prénom en japonais » : on tape son prénom, il s'écrit en katakana avec le pinceau de la boutique Inkami, et on télécharge un fond d'écran avec le sceau), la case 2 (« La musique de Noël de la carte » : une musique composée pour la carte, « Yuki akari », la lumière de la neige ; ouvrir la case l'ajoute au lecteur de musique, dans un nouveau style « Noël », et un bouton la joue), et les téléchargements : le calendrier 2027 à imprimer (case 3 : 12 vues de ta carte à la bonne saison, chacune avec deux vraies photos du lieu, et les jours fériés du Japon ; un calendrier en français, un en anglais et un en japonais), le papier origami de la carte avec le pliage de la grue en 12 étapes, et l'étape 9, la plus difficile, expliquée pas à pas sur une page à part, et ton tuto en vidéo, qui se lance dans la case sans quitter la carte (case 9), **les mots japonais de l'hiver** (case 7 : 24 mots de l'hiver, de Noël et du Nouvel An, un par jour de l'Avent, avec leur lecture, leur traduction en anglais et en français, une petite explication et un petit dessin pour chacun, en PDF de deux pages, écrit dans la langue du visiteur : ton idée du 21 novembre), le Fuji en hiver vu du lac Yamanaka avec un cygne (case 6) et Gokayama sous la neige, le village de Suganuma (case 13), deux **vraies photos** libres de droits (Wikimedia Commons, licence CC BY-SA 4.0 : le nom du photographe est écrit sous la case, avec les liens, et caché dans le fichier de l'image ; depuis le 22 novembre il n'est plus écrit sur l'image, comme tu l'as demandé, et la licence l'accepte), et tout le Japon la nuit de Noël (case 20 : sans les épingles, avec la neige, les villes illuminées, une guirlande et « Joyeux Noël » dans la langue du visiteur) en fonds d'écran, la carte de vœux 2027 de l'année du Mouton (case 15), les étiquettes cadeaux avec les personnages des légendes et le furoshiki (case 18), la recette du gâteau de Noël japonais (case 23). Les fichiers sont en français, en anglais et en japonais selon la langue du visiteur (le calendrier est le même pour tous).
- **Les cases sur la carte** (faites le 21 novembre) :
  - **8, la manche de Noël** : un bouton lance « Devine le lieu » avec seulement des lieux d'hiver (la saison « hiver » de ta colonne Saisons). Ses meilleurs scores sont comptés à part.
  - **12, Yuki-onna** : à partir du 12, une tempête de neige tourne autour de sa légende sur la carte, et la case raconte son conte (d'après Lafcadio Hearn, 1904), avec un bouton qui emmène jusqu'à elle.
  - **14, le kanji de l'année** : à partir du 14, une grande feuille avec le kanji au pinceau est posée sur Kyoto. **Il se met à jour tout seul** : le 12 décembre, jour de l'annonce au Kiyomizu-dera, le robot de la mise en ligne passe trois fois après l'annonce (14 h 40, 17 h 10 et 21 h 10, heure du Japon), lit le kanji sur le site officiel du Kanji Kentei (ou sur Wikipédia s'il n'y est pas encore) et met la carte à jour. Si jamais il se trompait, dis-le à Claude : un kanji écrit à la main dans le réglage `noel` de `config.js` (`kanji: '…'`) passe avant. Tant que rien n'est annoncé, la carte montre celui de 2025, 熊 (l'ours).
  - **22, le bain de yuzu** : à partir du 22, un yuzu flotte à côté de chaque onsen de la carte. Les trouver tous donne un koban pour la boutique de Bunbuku, dans la balade 3D.
  - **24, la nuit de Noël** : six Jizō de pierre, en vraies petites statues 3D, attendent sous la neige en rang devant le temple du Murō-ji, trois de chaque côté de l'escalier ; on touche chacun pour lui poser un chapeau de paille, et ils offrent le bonnet de Père Noël de la balade. Le bouton « Voir les six Jizō » de la case emmène jusqu'à eux. La nuit, le traîneau du Père Noël, tiré par quatre rennes (Rudolph devant, avec son nez rouge), traverse le ciel de la carte juste sous les boutons du haut, en lâchant des cadeaux.
  - En mode développeur, avant décembre, tout se voit déjà sur la carte (comme le 24). Les yuzus et les chapeaux trouvés pendant ces essais sont gardés à part, et ne donnent ni vrai koban ni vrai bonnet.
- **Tes remarques du 22 novembre**, toutes faites : un long prénom ne déborde plus de l'aperçu de la case 1 ; plus de mention de la photo sur les fonds d'écran 6 et 13 ; le kanji de l'année se met à jour tout seul ; un nouveau traîneau avec de vrais rennes et des cadeaux qui tombent, qui ne passe plus derrière les bandeaux ; le mouton de la carte de vœux redessiné (et la neige du Fuji) ; le fond d'écran de la carte (case 20) deux fois plus net ; le gâteau de la recette redessiné (avec une part coupée qui montre la génoise, la crème et les fraises) ; les six Jizō autour du temple. Puis le même soir : la tête du mouton est bien accrochée à sa toison, et le fond d'écran du prénom est sur du papier washi (avec ses fibres), avec des morceaux de journal japonais qu'on devine à travers (des articles inventés sur l'hiver au Japon). L'écharpe du mouton fait de nouveau le tour de son cou.
- **Les habits d'hiver de la balade 3D** (faits le 22 novembre) : l'écharpe rouge (case 5), les lunettes flocons (case 11), le sac de cadeaux du Père Noël sur le dos (case 16), la lanterne de papier (case 19), qui éclaire autour du voyageur la nuit, et le bonnet de Père Noël (les six Jizō du 24). Ouvrir la case donne la pièce, et un bouton « L'essayer dans la balade 3D » emmène à la fête de la neige d'Iiyama ; en arrivant, la balade l'annonce (« Un cadeau du calendrier de l'Avent de la carte… ») et propose de la mettre. Elle reste ensuite dans la garde-robe, dans tous les lieux. Un visiteur ne voit dans la garde-robe que les pièces qu'il a reçues ; toi, en mode développeur, tu les as toutes pour les essayer.
- **Les cases de la boutique Inkami** (réglées avec toi le 22 novembre) : le 4, le code **CALENDRIER4** offre la livraison à domicile (10 commandes, jusqu'au 31 janvier, et il marche avec NOEL10) ; le 10, dernier jour pour être livré à Noël, **CALENDRIER10** fait −15 % ce jour-là seulement (10 commandes) ; le 17, un **bon cadeau Inkami à imprimer** et le lien vers la carte cadeau de la boutique (25, 50 ou 69 €) ; le 21, le deuxième visage offert pour la Saint-Valentin, encore « En préparation » : il attend l'option « deux visages » de la boutique. Chaque case a un bouton vers la bonne page de la boutique, dans la langue du visiteur. 23 cadeaux sur 24 sont prêts.
- **Pour l'essayer maintenant :** passe en mode développeur. Le calendrier se voit déjà, comme si on était le 24 décembre. Une réglette « Jour simulé » montre comment il se présente un autre jour. Les cases ouvertes pendant ces essais sont gardées à part : ton vrai calendrier restera tout neuf le 1er décembre.
- Le réglage `noel` de `config.js` : `public: false` = seulement en mode développeur ; `true` = pour tout le monde, du 1er décembre au 25 décembre au soir.

## Les grues

Quand on zoome sur la carte, **trois grues du Japon** (blanches, à tête rouge) passent de temps en temps au-dessus d'un coin de la carte, dans une direction au hasard. Elles volent à hauteur fixe, un peu au-dessus des sommets ; leur ombre, elle, suit le relief en dessous. Si on déplace, tourne ou zoome la carte pendant leur vol, elles suivent la carte. Le premier vol arrive quelques secondes après avoir zoomé, puis un autre toutes les 25 à 60 secondes environ. Il n'y en a pas pendant un plongeon ni pendant le jeu.

**Tu n'as rien à faire pour ça.** C'est dans le fichier `site/mer.js`. Le bateau est aussi dans la page `…/modeles.html`.

## Les légendes cachées

Quand on zoome sur une région, de petits dessins de légendes japonaises apparaissent là où elles se passent : le renard à neuf queues à Nasu, le kappa de Tōno, le tengu du mont Kurama, le serpent à huit têtes d'Izumo… Il y en a 22, cachées dans tout le Japon, comme des œufs de Pâques à chercher :
- **yokai et créatures** : renard à neuf queues, kappa, tengu, namahage, femme des neiges, korpokkur, kijimunā… ;
- **héros et guerriers** : Momotarō, Kintarō, l'ogre Shuten-dōji, les crabes samouraïs de Dan-no-ura, la guerre des tanuki… ;
- **dieux et mythes** : le serpent à huit têtes, la grotte de la déesse du soleil, le géant du lac Biwa, le poisson-chat des séismes, la princesse Kaguya ;
- **légendes de la mer** : Urashima Tarō, le lapin blanc d'Inaba, Amabie, le vent divin contre les Mongols, la sirène d'Obama.

Pour les visiteurs :
- un appui sur un dessin ouvre une bulle qui raconte la légende (en anglais, en français ou en japonais) ;
- dès qu'on en trouve une, un bouton **Légendes** apparaît sous « Catégories », avec le compteur (par exemple 3/22). Il ouvre la liste : les légendes trouvées (un appui y emmène) et, pour les autres, seulement leur région, comme indice ;
- quand on les a toutes trouvées, un « Bravo ! » s'affiche avec un sceau rouge, et **Partage ta victoire** :
  - **X** et **Facebook** ouvrent une publication avec le lien de la carte. L'aperçu montre l'image « Bravo » (le sceau, les 22 dessins, l'adresse) ;
  - **Instagram** et **TikTok** : sur téléphone, le partage du téléphone s'ouvre avec l'image verticale, et on choisit l'appli. Sur ordinateur, l'image est enregistrée et le site du réseau s'ouvre pour la publier (ces deux réseaux n'acceptent pas de lien de partage depuis un site) ;
  - **Enregistrer l'image** garde l'image verticale ;
  - ensuite, « Partager ma victoire » en haut de la liste des légendes rouvre ce « Bravo ! » ;
- le téléphone (ou l'ordinateur) se souvient des légendes déjà trouvées.

**Tu n'as rien à faire pour ça.** Les textes sont dans `site/legendes.js` et les dessins dans `site/legendes-dessins.js`. Pour ajouter une légende ou changer un texte, demande à Claude.

## Les régions et les préfectures

Quand on zoome, la carte montre le découpage du Japon, comme un vieil atlas colorié à la main :
- de loin, les **frontières entre les 8 grandes régions** : un trait de tirets et de points, bordé de chaque côté d'un liseré d'aquarelle à la couleur de la région ;
- en zoomant un peu, les **noms des régions** apparaissent (TŌHOKU, KANTŌ, CHŪBU…), puis les **frontières des 47 préfectures** en petits tirets ;
- en zoomant encore, les noms des régions laissent la place aux **noms des préfectures**.

**Tu n'as rien à faire pour ça.** Les frontières viennent d'OpenStreetMap (le programme `outils/fabriquer_frontieres.py` les prépare) et la place des noms est dans `site/noms-regions.js`. Pour déplacer un nom, demande à Claude.

## Les nouveaux lieux

Les lieux de tes vidéos des 7 derniers jours portent une étiquette **« Nouveau »** sur la carte. De loin, ils sont entourés d'un petit anneau qui bat doucement. Ils sont aussi listés en haut du menu « Catégories », du plus récent au plus ancien.
- **Tu n'as rien à faire :** la date est cachée dans le lien de chaque vidéo TikTok.
- Pour changer la durée (par exemple 14 jours), change `joursNouveau` dans `site/config.js`.

## La musique

Un bouton **♫** juste sous le choix de la langue ouvre un petit lecteur de musique japonaise. **Le son est coupé à l'arrivée** : rien ne joue (et rien ne se télécharge) tant que le visiteur n'appuie pas sur lecture.
- **Style :** Traditionnelle (koto, shamisen, shakuhachi, taiko, musique de fête), Pop japonaise (des chansons chantées en japonais) ou Café (guitare et piano acoustiques). Un quatrième style, **Noël**, apparaît quand on ouvre la case du 2 décembre du calendrier de l'Avent : la musique composée pour la carte (« 雪あかり », boîte à musique, koto, flûte et grelots). Pour la changer, demande-moi.
- **Ambiance :** Calme, Enjouée ou Énergique (le Café n'a pas d'ambiance énergique : elle est grisée).
- Lecture/pause, morceau suivant, volume (le haut-parleur coupe le son). Choisir un style ou une ambiance lance la musique.
- Quand une vidéo TikTok joue avec le son (fiche d'un lieu, visite guidée avec le son), la musique se tait puis reprend.
- Le site retient le style, l'ambiance et le volume de chaque visiteur.

**D'où vient la musique ?** De deux compositeurs japonais qui offrent leur musique sous licence libre **CC BY 4.0** (on peut l'utiliser, même sur un site commercial, à condition de les nommer) : **魔王魂** (maou.audio) et **PeriTune** (peritune.com). Le lecteur affiche toujours le titre, le compositeur et la licence : c'est obligatoire, ne l'enlève pas. Les musiques trouvées sur YouTube, même faites par une IA, ne sont pas libres de droits : il ne faut pas les mettre sur le site.

**Changer les morceaux :** demande-moi, ou modifie la liste `CHOIX` dans `outils/preparer_musique.py`, puis lance `python outils/preparer_musique.py`. Si un jour tu crées tes propres chansons (par exemple avec une IA de musique, sur un abonnement payant qui donne le droit de les utiliser), envoie-moi les fichiers : je les ajouterai.

## Les favoris

Les visiteurs peuvent toucher le **cœur** sur la fiche d'un lieu pour le mettre en favori.
- Dès le premier, un bouton **❤ Favoris** apparaît sous « Catégories ».
- Il ouvre la liste, rangée dans l'ordre d'un voyage. On peut **inverser le sens** (partir du nord au lieu du sud).
- **Itinéraire sur la carte** (à partir de 2 favoris) : on choisit voiture, vélo ou à pied, puis **« Tracer l'itinéraire »**.
  - Un trait rouge suit les routes à prendre, et le temps de chaque trajet est écrit sur la carte. Les bateaux sont en pointillés.
  - Les épingles des étapes portent leur numéro, et les autres lieux pâlissent.
  - La liste donne le temps total et la distance, puis, entre deux lieux, le temps, les kilomètres et les grandes routes (par exemple « E2 », l'autoroute du Sanyō), et le temps de bateau s'il y en a.
  - Les temps sont des estimations, sans pauses ni bouchons. Les routes viennent d'OpenStreetMap, par un service gratuit (OSRM).
- Le bouton **« Itinéraire dans Google Maps »** ouvre tout le trajet dans Google Maps, pour s'y guider en voiture. Au-delà de 10 lieux (5 sur téléphone), Google Maps n'accepte pas tout d'un coup : le voyage est alors coupé en plusieurs itinéraires.
- Les favoris restent sur l'appareil du visiteur.

### Partager son voyage

Quand l'itinéraire est sur la carte, le bouton rouge **« Partager mon voyage »** (dans les favoris, ou **Partager** à côté du temps total) ouvre une petite fenêtre :
- deux images verticales au choix, prêtes pour TikTok ou Instagram : **la carte en 3D** (la vraie carte avec la route rouge) ou **le carnet de voyage** (une petite carte dessinée, puis chaque étape avec sa photo). Ton adresse est en bas de chaque image ;
- **Envoyer le lien** (ou **Copier le lien** sur ordinateur) : l'ami qui l'ouvre voit le même voyage et la même route, avec un bandeau pour **le garder dans ses favoris** ou lancer **la visite guidée**.

L'image est toujours prise de jour, même s'il fait nuit au Japon.

## Quand partir ? (les saisons)

Le bouton **« Quand partir ? »** (un petit calendrier, à côté de Visite) ouvre les 12 mois. On choisit un mois : la liste montre les lieux à leur plus beau ce mois-là (cerisiers, couleurs d'automne…). **« Voir les lieux sur la carte »** efface presque les autres lieux (ceux qui sont beaux toute l'année restent à moitié visibles) ; le **×** à côté du mois remet tout. La fiche de chaque lieu montre aussi sa **meilleure période**, mois par mois.

Tout vient de la colonne **Saisons** du tableau, que tu peux corriger :
- écris une saison suivie des mois (de 1 à 12), et sépare-les par `;` : par exemple `cerisiers 4; automne 11-12`, ou `hiver 12-2` (de décembre à février) ;
- les mots : `cerisiers`, `fleurs` (glycines, prunier, azalées…), `verdure`, `été`, `automne` (couleurs d'automne), `hiver` (neige, glace), `fête` (un festival) ;
- `toute l'année` pour un lieu sans saison particulière ; une case vide n'affiche rien.

Le robot remplit cette colonne pour chaque nouveau lieu. Les lieux déjà là ont été remplis par Claude le 12 octobre 2026.

## Le jour, la nuit et les saisons sur la carte

La carte suit le moment réel au Japon, toute seule :
- **le jour**, puis **le coucher du soleil** (relief doré), puis **la nuit** (mer et relief bleu nuit, les lieux s'allument comme des lanternes ; de près, une lumière chaude entoure chaque lieu et ses lanternes s'allument ; les bateaux allument aussi leurs lanternes). Au-dessus de la boussole, une petite étiquette donne **l'heure au Japon**, avec un **interrupteur jour/nuit** : un appui montre l'autre moment, un second appui revient à l'heure du Japon ;
- **la saison** : le relief verdit au printemps et en été, roussit en automne, la neige descend sur les montagnes l'hiver (le Fuji garde sa neige jusqu'en juin) ;
- **les détails de saison** peints sur la carte, en touches d'aquarelle aux bords fondus : les cerisiers en fleurs aux lieux célèbres (le « front des cerisiers » monte de Kyūshū fin mars à Hokkaidō en mai), les couleurs d'automne des vallées et des montagnes, les champs de fleurs (lavande, tournesols, glycines, némophiles…), et l'hiver la neige au sol dans le nord, les lacs gelés et la banquise d'Okhotsk. Les lieux du tableau à leur plus beau ce mois-ci (colonne Saisons) en ont aussi. De près, le sol est jonché de vraies feuilles d'érable et de ginkgo, ou de pétales de cerisier (déjà là quand un plongeon arrive) ;
- **les modèles 3D** suivent la saison de leur lieu : neige sur les toits l'hiver, érables rouges en automne, cerisiers roses au printemps, arbres nus l'hiver ;
- **de près seulement**, des pétales de cerisier, des lucioles et des feux d'artifice (les nuits d'été : un vrai spectacle de hanabi, avec des pivoines, des chrysanthèmes, des saules dorés, des anneaux, des palmiers…), des feuilles d'érable et de ginkgo ou des flocons tombent ; ils s'effacent pendant qu'on bouge la carte.

**En mode développeur**, un petit bouton rouge à côté de l'heure ouvre un réglage : des raccourcis (🌸 printemps, 🌿, 🌻 été, 🍁 automne, ❄️ hiver, 🧊 banquise), la date et l'heure au Japon, et « Revenir au vrai moment ». Pratique pour voir chaque saison ou filmer.

Pour filmer de jour alors qu'il fait nuit au Japon, ajoute `?heure=12:00` à l'adresse (par exemple `map.randomjapanplace.com/?heure=12:00`). Tu peux aussi essayer un autre mois : `?heure=20:00&mois=8` (une nuit d'été, avec les feux d'artifice). `?ambiance=non` remet la carte de toujours.

## La visite guidée (pour filmer la carte)

Le bouton **Visite** (la petite caméra) fait voler la caméra toute seule d'un lieu à l'autre, comme un film : d'abord une vue d'ensemble, puis chaque lieu de près avec son nom en bas de l'écran.
- **Choisir les lieux :** une région ou une préfecture, un type de lieu (par exemple « tous les châteaux » ou « tout le Kyūshū »), ou seulement tes favoris.
- **Temps sur chaque lieu :** court (4 s), normal (7 s) ou long (11 s).
- **La vidéo de chaque lieu** (cochée au départ) : en arrivant sur un lieu, ta vidéo TikTok de ce lieu passe dans un cadre (à droite sur ordinateur, en haut sur téléphone), pendant le temps choisi. Puis on coupe et la caméra vole au lieu suivant. La vidéo du lieu suivant se prépare pendant ce temps, donc elle démarre tout de suite.
- **Le plongeon du début est sauté :** chaque vidéo démarre à 4 secondes, directement sur le lieu. Si une vidéo commence autrement (sans plongeon, ou avec un plongeon plus long), ajoute une colonne **« Début vidéo »** tout à droite de l'onglet « Lieux » et écris sur sa ligne la seconde de départ (par exemple `0` ou `6`). Les cases vides gardent 4 secondes. Pour changer ces 4 secondes partout, change `debutVideo` dans `site/config.js`.
- **Avec le son :** décoché au départ (pratique si tu ajoutes ta musique dans TikTok). Coché, on entend le son de tes vidéos.
- La toute première fois, TikTok peut afficher dans le cadre un bandeau de cookies : réponds une fois, c'est retenu.
- **Mode film** (coché au départ) : tous les boutons disparaissent, il ne reste que la carte et le nom du lieu. Bouge la souris ou touche l'écran pour faire revenir la petite barre (pause, lieu précédent ou suivant, arrêter).
- **Sur ordinateur :** Espace = pause, flèches = lieu précédent ou suivant, Échap = arrêter.
- **Pour une vidéo TikTok :** lance la visite sur ton téléphone et filme l'écran avec l'enregistreur du téléphone. L'image est déjà au bon format vertical. L'écran ne s'éteint pas pendant la visite.
- **L'adresse à l'écran :** en mode film, l'adresse de la carte (avec ton logo) reste écrite en haut de l'écran, sous les onglets de TikTok, pour que chaque extrait filmé fasse la pub de la carte. Pendant une visite avec vidéos sur téléphone, elle passe juste sous le cadre de la vidéo. Pour changer le texte, modifie `adresse` dans `site/config.js`.

### Le plongeon (pour remplacer le hook Google Earth)

Il fait partie du **mode développeur** (voir plus bas) : les visiteurs ne le voient pas.

Il sert pour un **nouveau lieu, pas encore sur la carte** : tu filmes le début de ta vidéo avant de l'ajouter au tableau. Passe en mode développeur, ouvre le bouton **Visite** (la petite caméra), puis l'onglet **Plongeon** :
- **Position :** colle les coordonnées GPS du lieu. Dans Google Maps, fais un appui long sur le lieu (clic droit sur ordinateur), puis copie les coordonnées qui s'affichent, par exemple `33.8394, 130.8156`. Un lien Google Maps complet marche aussi, mais pas un lien court en `maps.app.goo.gl`.
- **Nom** et **Nom japonais** (facultatifs) : ils s'affichent à l'arrivée, comme pour les autres lieux, avec la préfecture trouvée toute seule.
- **Type de lieu :** il choisit la couleur de l'épingle et le modèle 3D posé sur le lieu (un torii pour un sanctuaire…).
- **Caméra à l'arrivée :** **Près** (le réglage normal), **Très près** (la caméra arrive tout contre le lieu ; le relief devient un peu flou de si près) ou **Plus large** (comme avant, on voit mieux les alentours, pratique pour une île ou une montagne).
- **Orbite à l'arrivée :** à quelle vitesse la caméra tourne autour du lieu une fois arrivée, comme « Accès direct et orbite » dans Google Earth Studio : **Normale** (un tour en 36 secondes), **Lente**, **Rapide** ou **Aucune** (la caméra reste immobile).
- Appuie sur **Plonger** : la carte montre tout le Japon pendant au moins une seconde (le temps de charger d'avance le relief du trajet, pour une descente fluide), puis plonge sur le lieu en 2,5 à 3 secondes, jusqu'à son modèle 3D. La caméra commence à tourner pendant la fin de la descente : elle arrive en tournant déjà, sans pause, puis tourne autour du lieu jusqu'à ce que tu arrêtes (si tu attrapes la carte avec le doigt ou la souris, elle s'arrête de tourner).
- **Pendant le plongeon, seul ce lieu est sur la carte :** les épingles et les modèles 3D des autres lieux (et les légendes cachées) disparaissent, et reviennent quand tu arrêtes. L'épingle du plongeon disparaît aussi à l'arrêt : le vrai lieu arrivera par le tableau, comme d'habitude.
- La carte se souvient des derniers champs remplis, pour refaire une prise plus tard.
- **Affiche à incruster :** sous « Plonger », ce bouton fabrique le carton du nom qui s'affiche à l'arrivée (nom japonais, nom anglais, type · préfecture), en image PNG **à fond transparent**, à poser sur ta vidéo au montage (CapCut…).
  - Elle est toujours **en anglais**, comme tes vidéos. Il faut au moins le nom ; la préfecture vient de la position.
  - Sur iPhone, le menu de partage s'ouvre : choisis **Enregistrer l'image**, elle va dans tes photos. Sur Android, choisis l'appli de montage ou l'enregistrement. Sur ordinateur, l'image se télécharge.
  - Elle est grande (4 fois la taille du bandeau sur un téléphone) : réduis-la dans le montage, elle reste nette.
- **Pour filmer : coche « Enregistrer le plongeon en vidéo (MP4) »** (juste au-dessus de Plonger ; la carte s'en souvient), choisis le **format**, puis appuie sur Plonger.
  - **Format :** **Horizontal 16:9** (1920 × 1080, le choix normal) ou **Vertical 9:16** (1080 × 1920, TikTok plein écran). Le même réglage marche sur téléphone et sur ordinateur.
  - La carte passe **en anglais** (comme tes vidéos) le temps de l'enregistrement, et l'écran montre la vidéo telle qu'elle s'enregistre : **juste le plongeon, sans aucun bouton**, avec l'adresse de la carte en haut et le bandeau du nom à l'arrivée.
  - Elle se fabrique **image par image**, 30 images par seconde : chaque image attend que le relief soit net, donc la vidéo est fluide même si le téléphone rame. C'est parfois un peu plus lent que le vrai plongeon.
  - Une fois la caméra arrivée, le bouton **Arrêter l'enregistrement** apparaît : appuie quand l'orbite te suffit (Échap fait pareil sur ordinateur). Une minute au plus.
  - La vidéo s'affiche : **Enregistrer la vidéo**. Sur iPhone, choisis « Enregistrer la vidéo » dans le menu : elle va dans tes photos, prête pour CapCut. Sur ordinateur, elle se télécharge (plongeon-nom-du-lieu.mp4).
  - Elle reprend l'heure et la saison de la carte : de nuit au Japon, la vidéo est de nuit. Pour une vidéo de jour, règle l'heure avec le petit bouton rouge à côté de l'horloge (mode développeur).
  - Il faut Chrome, Edge ou Safari à jour (pas Firefox). Ça marche aussi pour le **Point à point**.
- **Sans la case cochée**, tu peux toujours filmer avec l'enregistreur d'écran du téléphone, comme avant.
- Les boutons disparaissent tout de suite. Touche l'écran pour faire revenir la barre : **Rejouer** (rouge, pour refaire une prise) et **Arrêter**. Sur ordinateur : Espace = rejouer, Échap = arrêter.
- Sur téléphone, le nom du lieu est placé plus haut que pendant la visite, pour ne pas être caché par la légende de ta vidéo TikTok.

### Point à point

C'est le troisième onglet du panneau Visite (mode développeur aussi), comme « Point à point » dans Google Earth Studio : au lieu de plonger depuis tout le Japon, la caméra **part d'un autre endroit, vu de près**, et vole jusqu'au lieu. Pratique pour enchaîner deux lieux proches dans une vidéo.
- **Départ :** la position (coordonnées GPS ou lien Google Maps) du lieu d'où part la caméra, avec son **nom**, son **nom japonais** (facultatifs) et son **type** : il a sa propre épingle et son modèle 3D, comme l'arrivée.
- **Arrivée :** position, nom, nom japonais et type, comme pour le plongeon. Puis la caméra et l'orbite.
- Appuie sur **Voler** : la carte montre le départ, avec son nom en bas, la caméra déjà tournée vers l'arrivée. Puis le nom du départ s'en va et la caméra vole jusqu'à l'arrivée (en prenant de la hauteur si c'est loin), en 2,5 à 5,5 secondes selon la distance. À l'arrivée, le nom s'affiche et la caméra tourne autour, comme pour le plongeon. Seuls ces deux lieux sont sur la carte.
- **Rejouer** et **Arrêter** marchent comme pour le plongeon.

## Le lien vers ta boutique Inkami

Un petit lien **« Mes tableaux »**, avec le sceau rouge 墨紙 de ta marque, mène à **inkami.art** (dans un nouvel onglet). Pas de prix ni de « acheter » : il se voit, sans pousser. Tout le monde le voit depuis l'ouverture de ta boutique, le 19 novembre 2026.
- **Sur ordinateur :** en haut à droite, juste à gauche de la langue : « Mes tableaux · inkami.art ».
- **Sur téléphone :** un petit sceau rond en bas à gauche, avec « Mes tableaux » dessous, et une ligne dans le **Menu** (sous Musique). Au premier passage d'un visiteur, il attend que le conseil « Touche un lieu pour voir sa vidéo » s'efface, puis il apparaît en fondu. Il s'efface pendant la visite guidée, le jeu et le défi.
- En anglais « My paintings », en japonais « 私の作品 ».
- **Dans Shopify**, les visites et les ventes venues de la carte sont comptées à part : le lien porte `utm_source=map` (le bouton : `utm_content=carte` ; la ligne du menu : `utm_content=menu`).
- **La langue :** depuis le 10/12/2026, la boutique s'ouvre en français : un visiteur en français arrive sur inkami.art, en anglais ou en japonais sur inkami.art/en (le réglage `boutique` de `config.js`, `langues: { en: 'en', ja: 'en' }`). Le japonais n'est plus publié sur la boutique.
- **Pour le cacher ou l'enlever :** dis-le à Claude.
- **Dans la balade 3D aussi :** Sumi, le peintre, et ses tableaux mènent à ta boutique (voir « La balade 3D », plus bas).

## La page Contact (pour les collaborations)

Demandée le 1er décembre 2026 : une fenêtre **« Contact »** pour qu'une marque, un média ou un créateur puisse t'écrire. Elle montre ton adresse pro, un bouton rouge **« M'écrire »** (il ouvre la messagerie du visiteur), un bouton **« Copier »** (l'adresse va dans son presse-papiers : utile sur ordinateur, où « M'écrire » n'ouvre parfois rien), puis **tes réseaux** (TikTok, YouTube et Instagram, @random_japan_place), chacun dans un nouvel onglet.
- **Sur ordinateur :** en haut à droite, « ✉ Contact » entre « Mes tableaux » et la langue (l'enveloppe seule sur un petit écran).
- **Sur téléphone :** une ligne **« Me contacter »** dans le **Menu**, sous « Mes tableaux » ; la fenêtre monte du bas.
- **Visible par tout le monde depuis le 2 décembre 2026**, le jour où tu as créé la boîte **contact@randomjapanplace.com** chez OVH (5 Go, incluse avec ton domaine ; tu la lis dans le webmail d'OVH, ou tu l'ajoutes à ton téléphone).
- **Changer l'adresse ou les réseaux :** le réglage `contact` de `site/config.js`. L'adresse y est écrite en deux morceaux (avant et après le @) : la carte les recolle, et les robots qui ramassent les adresses sur les sites pour envoyer du spam la trouvent moins facilement.

## La carte en appli (sur l'écran d'accueil du téléphone)

Demandée le 2 décembre 2026. On peut mettre la carte sur l'écran d'accueil du téléphone avec son icône (ton logo), comme une vraie appli, sans passer par un store. Elle s'ouvre alors en plein écran, sans la barre du navigateur.
- **Où :** dans le **Menu** du téléphone, la ligne **« Installer l'appli »**, sous « Me contacter ».
  - **Sur Android (Chrome)**, un appui ouvre directement la fenêtre « Installer l'application ? » du navigateur.
  - **Sur iPhone**, ou quand le navigateur ne propose pas l'installation, une petite fenêtre explique les gestes : le bouton Partager puis « Sur l'écran d'accueil » sur iPhone, le menu ⋮ puis « Installer l'application » sur Android.
  - **Dans le navigateur de TikTok ou d'Instagram**, on ne peut pas installer : la fenêtre dit d'abord d'ouvrir la carte dans le vrai navigateur.
- **La bulle à l'arrivée :** sur téléphone, dès qu'on arrive sur la carte, une bulle sous la rangée du haut propose « La carte en appli » avec un bouton **Installer** (il fait comme la ligne du menu) et une croix.
  - Fermée avec la croix, ou une fois « Installer » touché, elle ne revient qu'**une semaine plus tard**. Après une installation, elle ne revient plus.
  - Elle n'apparaît pas sur ordinateur, ni dans l'appli elle-même, ni dans le navigateur de TikTok ou d'Instagram (on ne peut pas y installer, et le conseil d'ouvrir le vrai navigateur est déjà affiché).
  - Dans GoatCounter, « appli-bulle » compte les appuis sur son bouton.
- **Le nom sous l'icône :** « Japan Map ». Pour le changer, demande à Claude : il est écrit à trois endroits.
- **Pour tout le monde** depuis le 2 décembre 2026 (quelques heures en mode développeur avant).
- **Rien à mettre à jour :** l'appli est la même carte que le site. Les nouveaux lieux du tableau y apparaissent comme d'habitude.
- **Dans tes statistiques GoatCounter :** « appli-installee » compte les installations, « appli-ouverte » les ouvertures depuis l'icône.

## Le mode développeur (rien que pour toi)

Tes outils qui ne sont pas pour les visiteurs (pas encore, ou jamais) : le **plongeon**, le **point à point** et l'**affiche à incruster** (onglets Plongeon et Point à point de la visite). Le jeu et le défi du jour y étaient aussi, jusqu'à leur sortie le 10 novembre 2026 ; le lien « Mes tableaux » vers ta boutique et Sumi, le peintre de la balade 3D, jusqu'à l'ouverture de ta boutique le 19 novembre.
- **La première fois :** ouvre ton **lien secret** (celui que Claude t'a donné dans la conversation, qui finit par `?dev=…`) dans chaque navigateur où tu veux le mode : sur ton téléphone (Safari ou Chrome, pas le navigateur intégré de TikTok) et sur ton ordinateur. Le navigateur s'en souvient ensuite. Garde ce lien pour toi : il n'est écrit nulle part ailleurs.
- **Ensuite :** un bouton `</>` apparaît en bas à droite, au-dessus de la rose des vents. **Rouge** = carte développeur (tes outils sont là). **Clair** = carte normale, exactement comme la voient les visiteurs. Un clic pour passer de l'une à l'autre ; la carte retient ton choix.
- Ce bouton n'existe que dans tes navigateurs : les visiteurs ne le voient jamais.
- Si tu perds le lien, demande à Claude d'en faire un nouveau.

## La fluidité sur les ordinateurs moins puissants

Un PC portable ordinaire (vers 500 €) dessine avec une petite puce graphique, 20 à 50 fois moins puissante que la carte graphique de ton PC : la carte y saccadait en zoomant. Elle s'adapte maintenant toute seule :
- Elle **mesure sa fluidité** pendant qu'on la bouge. Si l'appareil peine, elle dessine **un peu moins fin** : un niveau « légère », puis « très légère » si ça ne suffit pas (sans ressac, bateaux, grues ni flocons). Elle s'en souvient pour la visite suivante. Le visiteur ne voit rien d'autre qu'une carte plus fluide.
- Sur un ordinateur à puce graphique intégrée, elle part directement en « légère ». À l'œil, c'est presque pareil.
- **Nette à l'arrêt** : « légère » et « très légère » n'allègent que les images du mouvement. Dès que la carte s'arrête (un tiers de seconde), elle se redessine aussi fine qu'en « fine », avec les bords lissés et le relief proche en détail, d'un seul coup (le relief est préparé en cachette, puis montré en entier : plus de carrés qui s'affinent l'un après l'autre). Quand on bouge, c'est fluide ; quand on regarde, c'est net.
- Au repos, vue de loin, la carte ne se redessine plus sans arrêt (avant, la puce graphique travaillait à fond même quand personne ne touchait la carte).
- **Plus de trous quand on lance la carte vite** : avant, un endroit neuf restait un moment couleur mer, le temps que son relief arrive. Maintenant la carte garde toujours chargé un relief grossier autour de la vue : un endroit neuf apparaît tout de suite, un peu flou, puis il se précise. Sur un ordinateur puissant, elle télécharge aussi deux fois plus de morceaux de relief à la fois pendant qu'elle bouge : en zoomant, le relief net arrive bien plus vite.
- **En mode développeur**, un bouton en forme de compteur (au-dessus de `</>`) ouvre « Fluidité » : le nom de la puce graphique, le nombre d'images par seconde quand la carte bouge, et les boutons **Auto / Fine / Légère / Très légère** pour imposer un niveau et comparer. Laisse-le sur **Auto** pour retrouver le choix de la carte.
- Le plongeon filmé et l'image « Partager mon voyage » sont toujours faits en qualité « fine ».

## Le jeu « Devine le lieu » (pour tout le monde depuis le 10 novembre 2026)

Le bouton « Devine le lieu » est à côté des autres (sur téléphone : dans le **Menu**). Il est sorti le 10 novembre 2026, avec le défi du jour et le jeu à plusieurs.
- **L'étiquette « Nouveau »** (bleu-vert, comme celle des nouveaux lieux) est posée sur les boutons du jeu et du défi, et sur téléphone sur le bouton **Menu** et leurs cases. Pour chaque visiteur, elle part dès qu'il a ouvert le jeu ou le défi (celle du bouton Menu : dès qu'il a ouvert le menu). Pour tout le monde, elle part le **1er décembre 2026** (le réglage `nouveautes` de `config.js`).
- Une partie = 5 lieux tirés au hasard, éloignés les uns des autres. Pour chacun : une **photo nette** du lieu et **30 secondes**. Le joueur touche la carte là où il pense que c'est, puis valide. Le chrono devient rouge dans les 10 dernières secondes. À zéro, l'épingle posée compte ; sans épingle, c'est 0 point.
- **Les photos :** depuis le 9 novembre 2026, chaque lieu montre **une image de sa propre vidéo**, sans son nom écrit. Avant, c'étaient des photos de Wikipédia ou d'Internet. Ces images ne servent qu'au jeu et au défi : sur la carte, la fiche du lieu garde sa photo ou sa vignette.
  - 6 lieux n'ont plus leur vidéo sur ton PC (Takuhi Shrine, Saidouji Temple, Tenkai Inari Shrine, Kegon Falls, Irabu Bridge, PL Peace Tower) : ils gardent leur ancienne photo. Si tu remets le fichier dans ton dossier de montage avec le nom du lieu (par exemple `Kegon Falls.mp4`), le robot la remplacera tout seul.
  - **Chaque nouveau lieu entre tout seul dans le jeu et dans le défi du jour.** Ton PC vérifie toutes les 30 minutes, tant qu'il est allumé (comme pour les vignettes). Dès qu'un lieu du tableau n'a pas d'image pour le jeu et que sa vidéo est dans ton dossier de montage, il choisit la plus belle image, la recadre sous ton étiquette de nom, vérifie qu'on n'y lit aucun mot, et la met en ligne. Une notification Windows te le dit (« Carte du Japon : image ajoutée au jeu »). Si le nom du fichier ne correspond pas, elle te prévient aussi (« image en attente ») : renomme la vidéo comme dans Nom (EN).
  - Le robot juge la beauté de l'image, pas ce qu'elle montre, et il ne sait pas lire le japonais. Si une image te semble mauvaise, dis-le à Claude.
- **Le bouton Indice :** le 1er indice montre la **région** (colorée en rouge sur la carte), le 2e la **préfecture**. Chaque indice coûte des points : la manche ne rapporte plus que 75 % des points après un indice, 50 % après deux.
- Le vrai lieu apparaît avec son nom, relié à l'épingle du joueur, avec la distance et les points (1 000 au plus par lieu : 670 à 100 km, 370 à 250 km). À la fin : le score sur 5 000, un titre (de « Touriste curieux » à « Expert du Japon ») et « Partager mon score ».
- **Les records :** l'accueil et la fin du jeu montrent les 5 meilleurs scores, avec leur date, et le nombre de parties. « Nouveau record ! » s'affiche quand on bat son meilleur score. Ils restent dans le navigateur du joueur (chacun a les siens). Un classement commun à tous les joueurs demanderait des comptes ou un serveur : pas fait pour l'instant.
- Pendant la partie, les épingles et les modèles 3D des lieux sont cachés, sinon ce serait trop facile.
- **À plusieurs :** « Jouer avec des amis » crée une partie avec un code (par exemple FUJI-42), un lien et un QR code à envoyer. Jusqu'à 10 joueurs, chacun sur son téléphone, ont les mêmes lieux en même temps, puis le classement. On peut aussi s'ajouter en amis (sans compte) et inviter ceux qui sont en ligne. Le petit serveur est chez Cloudflare (gratuit). Chaque joueur est retenu par son navigateur : sur un autre téléphone, ou dans le navigateur de TikTok, c'est un nouveau joueur.
- « Partager mon score » envoie un lien (…/?jeu) qui ouvre directement le jeu.

## Le défi du jour (pour tout le monde depuis le 10 novembre 2026)

Un **lieu mystère par jour, le même pour tout le monde**, comme le jeu Wordle. Son bouton « Défi » est à côté de celui du jeu (sur téléphone : « Défi du jour » dans le Menu), avec un point rouge tant qu'on n'a pas joué aujourd'hui.
- On voit la photo du lieu, **floue**. On touche la carte là où on pense que c'est, puis on valide : on apprend la **distance**, une **flèche** vers le lieu, et si c'est froid, tiède, chaud ou brûlant. La photo devient plus nette à chaque essai. **6 essais** ; trouvé si on tombe à moins de 20 km.
- À la fin : le lieu, les petits carrés à partager (🟦🟨🟧🟥🎯, sans dévoiler le lieu), **la comparaison avec les autres joueurs du jour** (« Aujourd'hui, 78 % des 9 joueurs l'ont trouvé, en 3,1 essais en moyenne. Tu fais mieux que 38 % des autres joueurs. »), les statistiques (parties, % trouvés, série de jours, record), le temps avant le prochain défi, et un bouton vers la vidéo du lieu.
- La comparaison passe par le petit serveur du jeu à plusieurs, chez Cloudflare (gratuit). Il ne garde que le résultat de chaque joueur (trouvé ou non, en combien d'essais), sans nom, pendant 60 jours.
- Le défi change **à minuit, heure du Japon** (16 h ou 17 h en France). Le défi n° 1 est celui du 10 novembre 2026, le jour de sa sortie.
- Les lieux du défi sont ceux qui ont une photo (comme le jeu). Un lieu tout juste ajouté attend 3 jours avant d'y entrer.
- Le lien partagé (…/?defi) ouvre directement le défi.

## Les lives « Devine le lieu » (TikTok et YouTube, novembre 2026)

Un live où **ce sont les spectateurs qui jouent** dans le chat. Il marche sur TikTok et sur YouTube.
- **Sur TikTok, il faut que tu sois là.** Le premier essai sans personne, le 23 novembre 2026, a été restreint au bout de quelques minutes pour « contenu reproduit ». Les règles de TikTok demandent un animateur présent : un live qui tourne seul est pris pour un enregistrement. Ta voix suffit, sans ta tête. Quelques phrases d'anglais simple suffisent : « Welcome! », « Cold… hot! », « Well done! », « Next round! ». Ne relance pas de live TikTok sans personne : chaque restriction allonge la suivante.
- **Sur YouTube, il peut tourner tout seul** (voir plus bas), sans ta tête et sans parler.
- **Ce qu'on voit :** la photo floue d'un lieu, de plus en plus nette pendant 30 secondes. Les spectateurs écrivent une **préfecture** dans le chat (un seul essai chacun ; en anglais, en japonais ou avec accents, ça marche). Le nom d'un de tes lieux compte aussi pour sa préfecture (« Gokayama » vaut Toyama), et une petite faute de frappe passe (« kagosima »). Les autres messages du chat s'affichent aussi dans la liste, pour que chacun voie que le jeu le lit. Après le compte à rebours, le jeu écoute encore le chat quelques secondes (⏳), parce que les spectateurs voient le direct avec du retard. Chaque essai colore sa préfecture sur la carte, de froid (bleu) à brûlant (rouge), et passe dans la liste à droite. À 15 secondes de la fin, la région s'affiche. Puis la carte vole jusqu'au lieu : son nom, qui a trouvé (10, 8 et 6 points pour les trois premiers, 4 ensuite) et le classement du live.
- **Toutes les 5 manches, une pause voyage :** le chat vote pour une préfecture, la carte s'y envole et montre un de tes lieux.
- **Les mercis :** un abonnement, un cadeau ou un partage affiche un merci à l'écran. Un cadeau pendant une manche donne l'indice tout de suite (« grâce à … »).
- La musique est celle du lecteur de la carte (musique libre, créditée en haut), avec de petits sons pour le chrono et les bonnes réponses.
- **Ce qu'il faut pour TikTok :**
  1. **TikFinity** (gratuit, l'application pour Windows), qui lit les commentaires du live et les donne à la page. Il doit tourner sur le même PC pendant le live.
  2. Dans **TikTok LIVE Studio**, en affichage vertical : « Ajouter une source », puis la source **Lien** (ou navigateur), avec l'adresse **https://map.randomjapanplace.com/?live** et la taille **1080 × 1920**.
  3. Passer en LIVE, puis dans TikFinity cliquer **« Connect to TikTok LIVE »**. En bas à droite de la page, un petit point vert « chat connected » dit que les commentaires arrivent (il est caché par les boutons de TikTok pour les spectateurs).
- **Pour essayer sans être en live :** https://map.randomjapanplace.com/?live&essai fait jouer de faux spectateurs (…/?live&youtube&essai pour l'écran YouTube).
- **En français :** …/?live=fr (en japonais : …/?live=ja). Sans rien, c'est en anglais, comme tes vidéos.
- La carte du live est **toujours en plein jour** (midi au Japon), même la nuit là-bas : on la voit mieux. La saison et les décorations du jour restent.
- Le classement du jour reste dans le navigateur qui fait le live : si la page se recharge, il n'est pas perdu. Il repart à zéro le lendemain.

### Le live « Visa for Japan » (décembre 2026)

Un deuxième jeu pour tes lives TikTok. Le spectateur écrit **pourquoi il veut venir au Japon**. Son petit voyageur se présente au guichet, Bunbuku lui répond de sa voix, une blague pour lui, et tamponne : accepté ou refusé. S'il est accepté, la porte s'ouvre, il monte le chemin, puis la carte vole jusqu'à un de tes lieux : il atterrit juste à côté avec une ombrelle, et tient un drapeau avec sa photo et son pseudo. Ce jeu tourne **seulement sur ton PC** : la carte publique ne change pas.

1. **Double-clique sur « Lancer le live »** dans le dossier D:\Business\Claude Code\Maps Japon\outils\live\visa. Une fenêtre noire s'ouvre : laisse-la ouverte pendant tout le live. La **régie** s'ouvre dans ton navigateur.
2. **Pour essayer tout de suite, sans être en live :** dans la régie, clique sur « Essayer ici, avec de faux spectateurs » (de faux spectateurs jouent). Au début, l'écran affiche « Bunbuku is opening the counter… » pendant 7 à 16 secondes : le jeu prépare ses images et ses voix pour que la suite soit fluide. Ferme cet essai avant le vrai live, sinon le jeu tourne deux fois.
3. **Pour le vrai live :** suis « Le mettre sur TikTok, pas à pas », juste en dessous.
4. **Pendant le live, garde la régie sous les yeux**, sur un autre écran ou à côté (les spectateurs ne la voient pas). Elle te montre la phrase à lire à voix haute et qui attend. Tu peux accepter, refuser, passer, bannir ou mettre en pause.
5. **Parle pendant le live**, même avec quelques phrases simples : TikTok limite les lives sans personne. Des phrases toutes prêtes sont en bas de la régie.

**Le mettre sur TikTok, pas à pas**

Une seule fois, dans **TikTok LIVE Studio** :
1. Crée une nouvelle **scène** en **Portrait**. Si ton ancienne scène contient « Devine le lieu », ne les mélange pas : deux jeux tourneraient en même temps.
2. « **Ajouter une source** », puis « **Lien** ». Colle l'adresse **http://localhost:8130/index.html?live** (bouton « Copier l'adresse » de la régie). Attention : sans « index.html », LIVE Studio répond « Saisis l'URL correcte ».
3. Active « **Résolution personnalisée** » : largeur **1080**, hauteur **1920**. Active « **Activer le son** », sinon le live est muet. Clique sur « Ajouter », puis étire l'image pour remplir tout l'écran.
4. Ajoute ton **microphone** dans « Mixage audio », et mets un **casque** : sinon ton micro reprend la voix de Bunbuku. Si tu l'entends en double, coupe le son du bureau dans le mixage.

5. Dans les informations du LIVE, colle les deux textes tout prêts, en bas de la régie :
   - le **titre** (32 caractères au plus) : « Japan visa game: type to play ». Le mot « game » compte : sans lui, quelqu'un pourrait croire à de vrais visas ;
   - la case « **À propos de moi** » (240 caractères au plus) : la phrase qui explique le jeu, puis les crédits de la carte et des musiques. Il n'y a pas d'autre « description » dans LIVE Studio.
   - Le sujet reste « **Gaming** », et si LIVE Studio demande quel jeu, « **Autres jeux** ». La couverture reste sur « **Auto** » : elle montre le jeu. Les paramètres vidéo proposés (1080 × 1920, 60 FPS, 6400, AMD H265) conviennent. **Laisse 60 FPS** : LIVE Studio filme le jeu à 30 images par seconde au plus, et en passant tout à 30 on verrait deux fois plus d'à-coups.
   - Quand le jeu a changé, pas besoin de refaire la scène : sélectionne la source « Lien », puis « **Actualiser** » (le rideau se ferme quelques secondes).
   - **Pour l'image la plus fluide, garde la fenêtre de LIVE Studio sur ton écran principal (180 Hz)**, pas sur le deuxième (144 Hz) : LIVE Studio règle le rythme du jeu sur l'écran où il est. La régie l'affiche en haut : « 60 images/s » avec un point vert, tout va bien.

À chaque live, dans cet ordre :
1. « Lancer le live » (la fenêtre noire et la régie s'ouvrent), puis LIVE Studio, puis TikFinity.
2. Attends que Bunbuku soit à l'écran dans LIVE Studio. La régie doit dire « son ouvert ».
3. Passe en LIVE. Puis, dans TikFinity, clique sur « **Connect to TikTok LIVE** ». La régie doit dire « chat branché (TikFinity) ».
4. Depuis un autre téléphone, écris « ramen » dans le live : ton personnage doit arriver au guichet.
5. **Parle tout de suite, et souvent** : dis bonjour, lis les phrases de la régie.

Pour un premier essai tranquille, LIVE Studio a un réglage « **Qui peut regarder** » : choisis « Amis » ou « Personnes sélectionnées », si ton compte le propose. L'image et le son se vérifient comme ça. Les commentaires peut-être pas : TikFinity n'arrive peut-être pas à lire un live privé. Dans ce cas, recopie un message à la main dans la régie. Ce réglage ne vaut que pour ce live : le suivant est public.

Bon à savoir :
- Les insultes et les liens ne s'affichent jamais. Ils sont listés dans la régie.
- **Les mots magiques** : quand quelqu'un écrit *sakura*, *snow*, *momiji*, *ninja*, *sumo*, *neko*, *ghost*, *matsuri*, *dragon*, *tanuki*, *shinkansen* ou *luck* (ou leur version française : neige, chat, fantôme, train, chance…), il se passe quelque chose à l'écran. Tu peux aussi les lancer toi-même avec les boutons de la régie.
- **Un visa sur dix est en or.** Un abonnement ou un partage fait voler des grues en papier.
- **S'abonner fait gagner une place** dans la file (une fois par jour et par personne).
- **Le texte suit la voix** : la bulle de Bunbuku n'affiche que la phrase qu'il est en train de dire. Ce que dit l'annonceuse s'écrit aussi, sur une plaque sombre marquée 案内.
- **Les crédits** de la carte et des musiques ne sont plus à l'écran pendant le jeu : seulement au démarrage et pendant la pause. Les licences demandent quand même de les citer : ils sont à la fin du texte « À propos de moi » tout prêt, en bas de la régie.
- **Les cadeaux TikTok donnent des bonus**, affichés en grand dans un bandeau rouge. La liste est toujours visible en bas à gauche (sans le chat par-dessus), et revient régulièrement sur le panneau de bois, car le chat de TikTok couvre le bas de l'écran. Les pièces s'additionnent dans la journée :
  - dès **1 pièce**, la personne passe devant tout le monde ;
  - dès **10 pièces**, elle porte une tenue toute la journée (samouraï, ninja, kimono ou tengu ; elle en change en écrivant le mot) ;
  - dès **99 pièces**, elle prend la place de Bunbuku pendant 3 passages : elle écrit *yes* ou *no* pour accepter ou refuser les suivants.
- **Les compteurs** : en haut, combien de personnes attendent et combien de visas ont été donnés. Sur le panneau de bois et sur la carte, combien de personnes sont parties dans chaque préfecture. Ils repartent à zéro le lendemain.
- **Les voix** : Bunbuku a la sienne, et une annonceuse de gare dit qui arrive, qui passe au guichet et où il a atterri. Elle attend que Bunbuku ait fini. Tout est fabriqué sur ton PC, gratuitement, par Kokoro, une petite IA de voix rangée dans `D:\Business\Modeles-IA\kokoro` (ne supprime pas ce dossier). La voix de Bunbuku est la voix 1, celle que tu as choisie, en plus rapide. Pour en changer : dis-le-moi.
  - Dans la régie, **« Je parle »** les fait taire 20 secondes, le temps de dire quelque chose. Tu peux aussi les couper, ou régler leur volume et celui de la musique.
- **Quand personne n'écrit**, Bunbuku explique le jeu tout seul. Le bouton « Bunbuku explique le jeu » le relance.
- **Pour offrir un bonus toi-même** (ou essayer) : régie, « Donner un bonus », écris le pseudo et clique.
- **Les photos de profil** s'affichent au-dessus des pseudos. Si une photo te gêne, clique sur « Cacher sa photo » dans la régie (ou cache-les toutes). Quelqu'un sans photo reçoit le portrait de son personnage.
- À 500 « j'aime », un feu d'artifice part sur le Japon (pour un autre nombre, ajoute &likes=300 à l'adresse).
- En français : http://localhost:8130/index.html?live=fr

### Le live « Climb Mount Fuji » (décembre 2026)

Le troisième jeu pour tes lives TikTok : un **quiz sur le Japon où tout le monde grimpe le mont Fuji**. Les spectateurs écrivent **A, B, C ou D** dans le chat. Bonne réponse : leur petit grimpeur, avec leur photo et leur pseudo, monte de 75 mètres. Deux équipes, la rouge et la blanche, font la course jusqu'au sommet. Une montée dure environ 5 minutes et compte 10 questions, puis tout le monde redescend et ça recommence avec d'autres questions. Ce jeu tourne **seulement sur ton PC**, comme « Visa for Japan ».

1. **Double-clique sur « Lancer le live Fuji »** dans le dossier D:\Business\Claude Code\Maps Japon\outils\live\fuji. Une fenêtre noire s'ouvre : laisse-la ouverte pendant tout le live. La **régie** s'ouvre dans ton navigateur.
2. **Pour essayer tout de suite, sans être en live :** dans la régie, « Essayer ici, avec de faux spectateurs ». Ferme cet essai avant le vrai live.
3. **Dans LIVE Studio :** crée une **nouvelle scène** en Portrait pour ce jeu (ne mets jamais deux jeux dans la même scène), puis fais comme pour « Visa for Japan » (« Le mettre sur TikTok, pas à pas », plus haut), avec **cette adresse : http://localhost:8131/index.html?live**. Mêmes réglages : 1080 × 1920, « Activer le son », 60 FPS.
4. **Le titre et « À propos de moi »** sont tout prêts en bas de la régie, avec leurs boutons « Copier ».
5. **À chaque live** : « Lancer le live Fuji », LIVE Studio, TikFinity, puis passe en LIVE et clique sur « Connect to TikTok LIVE » dans TikFinity. Depuis un autre téléphone, écris « B » : ton grimpeur doit arriver sur la montagne.

Bon à savoir :
- **Les questions** : culture japonaise, « que veut dire ce kanji ? », tes lieux en photo (« dans quelle préfecture ? », « comment s'appelle ce lieu ? »), la préfecture en rouge sur la carte. Il y en a environ 390, et les dernières posées ne reviennent pas tout de suite. Seule la **première réponse** de chacun compte.
- **La question 5 compte triple** : les lettres d'un mot japonais dans le désordre, il faut écrire le mot. **La dernière compte six fois** : même une équipe en retard peut gagner.
- **La régie te donne la bonne réponse avant tout le monde** : ne la dis pas trop tôt ! Elle montre aussi les grimpeurs (changer d'équipe, cacher une photo, enlever, bannir) et des phrases toutes prêtes en anglais.
- **On peut arriver en pleine montée** : le nouveau part à la hauteur de son équipe. Pour choisir son équipe, on écrit *red* ou *white*.
- **Quand il y a peu de monde**, quatre animaux de la balade grimpent aussi, pour que la montagne ne soit jamais vide. Ils ne peuvent pas gagner à la place des joueurs.
- **Les cadeaux TikTok** (la liste est en bas à gauche ; les pièces s'additionnent dans la journée) :
  - **1 pièce** : une boule de riz, +30 mètres ;
  - **10 pièces** : les ailes du tengu pour toute la journée, et +60 mètres ;
  - **99 pièces** : un fanion à son nom, planté au sommet toute la journée.
- **S'abonner** : +30 mètres (une fois par jour et par personne).
- **Les « j'aime »** : à 500, puis 800, puis 1 200…, la question suivante compte double.
- **Les mots magiques** : *yahoo* (le cri des randonneurs japonais, la montagne répond), et *banzai* au sommet.
- **Les voix** sont les mêmes que dans « Visa for Japan ». Bunbuku lit la question puis se tait jusqu'à la réponse : c'est le moment de parler, toi.
- En français : http://localhost:8131/index.html?live=fr

### Le live « Your Japanese Village » (décembre 2026)

Le quatrième jeu pour tes lives TikTok : **un village japonais vide que ton chat remplit**. Chacun écrit ce qu'il aime (*cats*, *ramen*, *sleeping*…). Bunbuku, le chef du village, lui répond par une blague et lui donne un **métier** : garde-chats, cuisinier de soba, épouvantail, ninja… Son personnage, avec sa photo et son pseudo, passe la porte et se met au travail. Le village grandit, les saisons changent. Ce jeu tourne **seulement sur ton PC**, comme les deux autres.

1. **Double-clique sur « Lancer le live Village »** dans le dossier D:\Business\Claude Code\Maps Japon\outils\live\village. Une fenêtre noire s'ouvre : laisse-la ouverte pendant tout le live. La **régie** s'ouvre dans ton navigateur.
2. **Pour essayer tout de suite, sans être en live :** dans la régie, « Essayer ici, avec de faux spectateurs ». Ferme cet essai avant le vrai live.
3. **Dans LIVE Studio :** crée une **nouvelle scène** en Portrait pour ce jeu (ne mets jamais deux jeux dans la même scène), puis fais comme pour « Visa for Japan » (« Le mettre sur TikTok, pas à pas », plus haut), avec **cette adresse : http://localhost:8132/index.html?live**. Mêmes réglages : 1080 × 1920, « Activer le son », 60 FPS.
4. **Le titre et « À propos de moi »** sont tout prêts en bas de la régie, avec leurs boutons « Copier ».
5. **À chaque live** : « Lancer le live Village », LIVE Studio, TikFinity, puis passe en LIVE et clique sur « Connect to TikTok LIVE » dans TikFinity. Depuis un autre téléphone, écris « cats » : ton personnage doit arriver devant la porte.

Bon à savoir :
- **Vingt métiers.** Le premier à en prendre un fait apparaître son lieu de travail : le bain chaud, l'échoppe de soba, le tambour… Le compteur « jobs » en haut dit combien sont ouverts. La régie te donne les métiers qui manquent, avec le mot à faire écrire.
- **Les réponses de Bunbuku sont écrites à l'avance** (aucune IA). Il reconnaît une cinquantaine de sujets en anglais et en français ; pour le reste, il a une blague toute faite.
- **Quand la file est longue** (7 personnes ou plus), Bunbuku les fait entrer **trois par trois**.
- **Tous les 12 habitants, la saison change** : hiver, printemps, été, automne. Le jour et la nuit passent aussi, en 5 minutes.
- **Une fois dans le village**, ce qu'on écrit s'affiche au-dessus de sa tête. Quelques mots font bouger : *dance*, *jump*, *banzai*, *bell*.
- **Les cadeaux TikTok** (la liste est en bas à gauche ; les pièces s'additionnent dans la journée) :
  - **1 pièce** : il passe devant tout le monde ; s'il habite déjà le village, il devient maître de son métier ;
  - **10 pièces** : un costume de ninja, de samouraï, un kimono… pour toute la journée ;
  - **99 pièces** : une maison à son nom.
- **S'abonner** : une lanterne avec sa photo le long du chemin, et une place de gagnée dans la file.
- **Les « j'aime »** : à 500, puis 800, puis 1 200…, la nuit tombe et c'est la fête du village, avec des feux d'artifice.
- **Quand personne n'écrit**, Bunbuku explique le jeu, et les animaux de la balade viennent demander du travail. Ils laissent leur place dès que quelqu'un arrive.
- **Le village est gardé jusqu'à minuit** : si tu fermes et rouvres le jeu, tout le monde est encore là. Le lendemain, il repart de zéro. Pour recommencer avant : « Vider le village » dans la régie.
- **Les insultes, les liens et les messages tristes n'arrivent jamais à l'écran.** La régie te prévient.
- En français : http://localhost:8132/index.html?live=fr

### Le live YouTube (tout seul)

Le même jeu, avec la même image verticale : sur téléphone, il peut apparaître dans le fil des Shorts. Les textes disent « lien en description » au lieu de « lien en bio », et « merci pour l'abonnement ». Un **Super Chat** ou un nouveau **membre** reçoit un merci et donne l'indice tout de suite.

**Une seule fois, pour préparer :**
1. **Active le direct sur ta chaîne YouTube.** Dans YouTube Studio, « Créer », puis « Passer au direct ». YouTube demande de vérifier ton numéro de téléphone, puis il faut attendre **jusqu'à 24 h** la première fois.
2. **Installe deux logiciels gratuits** depuis leurs sites officiels : **OBS Studio** (obsproject.com), qui envoie l'image à YouTube, et **Streamer.bot** (streamer.bot), qui lit le chat YouTube et le donne à la page.
3. **Dans Streamer.bot :**
   - Va dans « Platforms », puis « YouTube », et clique sur « Connect » : tu te connectes avec ton compte Google. Coche aussi **« Auto Connect on Startup »** : sinon, à chaque ouverture de Streamer.bot, il faut recliquer sur « Connect » (le chat n'arrive pas, même si le point de la carte est vert).
   - Puis va dans « Servers/Clients », puis « WebSocket Server ». Vérifie que « Auto Start » est coché et que le serveur est démarré, avec l'adresse 127.0.0.1 et le port 8080. Laisse « Authentication » décoché.
4. **Dans OBS :**
   - « Paramètres », puis « Vidéo » : mets **1080 × 1920** en résolution de base et en résolution de sortie, et 30 images par seconde.
   - « Paramètres », puis « Stream » : choisis le service **YouTube - RTMPS** et clique sur « Connecter le compte ».
   - Dans les sources (en bas), clique sur **+**, puis **Navigateur** :
     - coche **« Fichier local »** et choisis le fichier **D:\Business\Claude Code\Maps Japon\outils\live\live-youtube.html** (pas l'adresse internet de la carte : le navigateur d'OBS empêche un site internet de parler à Streamer.bot, alors que ce fichier du PC en a le droit ; il affiche la carte du live et lui passe le chat) ;
     - largeur **1080**, hauteur **1920** ;
     - coche **« Contrôler l'audio via OBS »**, pour que la musique passe dans le live.

**Chaque jour :**
1. Ouvre **Streamer.bot**, puis **OBS**.
2. Dans OBS, clique sur « Gérer la diffusion ». Donne un titre (en anglais, par exemple *Guess the place in Japan 🇯🇵 3D map quiz*). Dans la description, mets le lien de la carte et les crédits de la musique : *Music: PeriTune and Maou Damashii (CC BY 4.0)*. Puis lance la diffusion.
3. En bas à droite de l'image, le petit point doit être **vert** (« chat connected »). Écris « Kyoto » dans le chat de ton live pendant une manche : ta réponse doit apparaître dans la liste à droite.
4. Laisse tourner aussi longtemps que tu veux, puis « Arrêter le streaming » dans OBS. Le PC doit rester allumé pendant tout ce temps.

## La balade 3D (pour tout le monde depuis le 26 octobre 2026)

Visiter un lieu en 3D avec un personnage, comme dans un jeu Pokémon : **Itsukushima**, **Aogashima**, **Gokayama**, le **château de Himeji**, les **gorges de Takachiho**, le **Pavillon d'or (Kinkaku-ji)**, les **Enfers de Beppu**, le **sanctuaire Motonosumi**, les **Trente Bouddhas**, le **sanctuaire Udo Inari**, l'**île de Yakushima**, les **dunes de Tottori**, le **Tsubosaka-dera**, la **fête de la neige d'Iiyama**, **Dōgo Onsen**, le **sanctuaire Isaniwa** et **Nagoro, le village des épouvantails**. La fiche de ces lieux (et celle du sanctuaire d'Amanoiwato, pour Takachiho) a un bouton **« Visiter en 3D »**, sous « Voir sur TikTok » ; sur téléphone, il passe à la ligne sous les deux autres boutons. Celui de Yakushima n'apparaît qu'une fois qu'on a pris le bateau à Udo.
- La première fois, on choisit garçon ou fille ; à chaque visite, on choisit son compagnon parmi trois (Kon le renard blanc d'Inari, Pon le tanuki, Chapu la loutre), qui te suit et te souffle des indices.
- Chaque lieu cache **un secret** qui rapporte un **koban** (une pièce d'or) : on les dépense chez **Bunbuku**, le vieux tanuki marchand (tenues, danse, feux d'artifice, compagnons secrets…). Les tampons font aussi gagner une pièce de tenue propre à chaque lieu.
- Si l'appareil ne sait pas afficher la 3D (un très vieux téléphone), ou si la connexion coupe pendant le chargement, la balade le dit en une phrase, avec un bouton pour revenir à la carte.
- **Sur ordinateur :** ZQSD (ou les flèches) pour marcher, Maj pour courir, E ou Espace pour parler et lire, glisser avec la souris pour tourner la caméra, la molette pour l'approcher, C pour le carnet. **Sur téléphone :** un joystick en bas à gauche, un bouton A en bas à droite, glisser pour la caméra.
- On entend ses pas, différents sur l'herbe, le sable, le bois, la pierre ou dans l'eau, le vent qui fait bouger les arbres et l'herbe, la mer, les fumerolles, les insectes la nuit et quelques oiseaux. Dans l'eau, on éclabousse et l'on ressort mouillé quelques secondes (ça dégoutte) ; Kon s'ébroue ; on laisse ses traces de pas dans le sable. Tous ces sons sont fabriqués par le jeu lui-même : rien d'enregistré, aucun droit.
- On parle aux passants, on lit les panneaux, et on collectionne **5 tampons par lieu** dans un carnet. Le vidéaste @random_japan_place propose de regarder ta vidéo TikTok du lieu (si le lecteur de TikTok ne démarre pas, la balade réessaie, puis propose de la voir sur TikTok). À Aogashima, le campeur fait tomber la nuit sur la Voie lactée.
- **Le style** : d'abord en gros pixels ; le 22 octobre tu as demandé plus lisse, à la manière de Pokémon X et Y. Depuis le 31 décembre 2026, tout le monde voit le nouveau style, sans traits noirs : arbres et animaux sculptés, lumière et ombres douces, nouvelle caméra. (Pour revoir l'ancien : ajoute `&style=encre` à l'adresse d'un lieu.)
- **Manger, prier, trouver** (depuis le 31 décembre 2026) : le voyageur tient vraiment ce qu'il mange, et l'on voit ses bouchées ; il prie comme sur place, avec la pièce, la cloche et les mains jointes ; quand il trouve quelque chose, il le lève au-dessus de sa tête, avec une petite musique composée pour la balade.
- **Les fontaines** (depuis le 31 décembre 2026) : tous les bassins, les becs de bambou et les bains de pieds des 12 lieux qui en ont sont sculptés en 3D, d'un seul bloc, avec une eau qui coule. À Takachiho et à Tsubosaka, l'eau sort de la gueule d'un dragon de bronze ; dans le musée du sable de Tottori, douze petits lions portent la vasque.
- **La petite carte du lieu** : en bas à droite sur ordinateur, d'autant plus grande que l'écran est grand ; en haut à droite sur téléphone. On la touche (ou la touche M) pour l'agrandir.
- **Le calendrier des saisons** (acheté chez Bunbuku) : il se règle au menu ☰, « Saison », sur ordinateur comme sur téléphone. À Iiyama, c'est toujours l'hiver.
- **La qualité de l'image** se règle au menu ☰, « Image » : Auto, Léger, Économie, Équilibré, Élevé. Sur Auto, elle s'adapte toute seule à l'appareil. Laisse-la sur Auto, sauf pour comparer.
- **Le Japon vivant** (depuis le 31 décembre 2026) : l'heure tourne (une journée dure quarante minutes), il pleut parfois, et chacun court s'abriter ou ouvre son parapluie de papier, les saisons changent au fil des visites, et l'on fait de rares rencontres.
- **Le rôle du compagnon** (depuis le 31 décembre 2026) : dans chaque lieu, un duel de sumo ou un concours de fête, selon le lieu, et trois endroits où un compagnon précis a un talent à montrer. Chacun rapporte un koban. Le carnet garde les résultats.
- La flèche ← en haut à gauche ramène à la carte, sur la fiche du lieu.
- Pour un nouveau lieu, demande-le à Claude : chaque lieu est construit à la main. Il arrive d'abord en **mode développeur** : toi seul le vois, pour l'essayer. Quand il te plaît, dis à Claude de le mettre en ligne pour tout le monde.
- **Le Pavillon d'or (Kinkaku-ji)**, essayé en mode développeur à partir du 26 octobre 2026, ouvert à tout le monde le 27 octobre. Son étang reflète vraiment le pavillon ; son secret : la nuit, le phénix a disparu du reflet… (une lueur appelle au belvédère, puis une autre mène à la source de la Voie lactée). Sa récompense : les ailes du phénix, qui s'ouvrent quand on court.
- **Les Enfers de Beppu**, essayés en mode développeur à partir du 27 octobre 2026, ouverts à tout le monde le 28 octobre. La rue de Kannawa et ses fumées, l'enfer de la mer (bleu), l'enfer des crânes de moines (la boue grise qui fait des bulles), l'enfer du chaudron et son grand démon rouge, l'étang blanc, et en haut du sentier le lac de sang (rouge) et le geyser sous son toit de pierre. Son secret : les trois pierres du moine Ippen, cachées un peu partout (une lueur et une étoile au-dessus de chacune), à jeter chacune dans un enfer différent ; à la deuxième, le jeu dit où est la dernière. Sa légende se lit sur le panneau de sa statue, dans la rue, mais ce n'est pas obligatoire. Sa récompense : les cornes d'oni.
- **Le sanctuaire Motonosumi**, essayé en mode développeur à partir du 28 octobre 2026, ouvert à tout le monde le 29 octobre. On arrive au parking, en haut du cap ; les 123 torii rouges descendent jusqu'à un plateau de roche au-dessus de la mer. Les tampons : la vue depuis le balcon des photos ; une pièce à lancer dans le tronc des offrandes, tout en haut du grand torii (appuyer quand le cercle doré est sur le tronc) ; les torii comptés en descendant ; le souffle du dragon, la mer qui jaillit entre les rochers ; le tofu frit de la vendeuse offert aux renards de pierre. Son secret : certaines nuits, on compte 124 torii… Sa récompense : les oreilles et la queue de renard.
- **Les Trente Bouddhas** (Kunisaki, Oita), essayés en mode développeur à partir du 29 octobre 2026, ouverts à tout le monde le 30 octobre. Un lieu de brume : on arrive en bus au bout d'une petite route, devant une ferme ; un chemin entre dans une forêt de cèdres immenses jusqu'au torii de pierre gardé par deux Nio, puis un escalier de 92 marches moussues monte jusqu'à un long pavillon sous une falaise, où veillent trente petits bouddhas de pierre, un pour chaque jour du mois. Les tampons : les sandales de paille de la grand-mère, pendues aux Nio ; la mer de nuages, depuis le belvédère ; la cloche, trois coups en la laissant chanter ; la bougie du moine pour le bouddha du jour (le vrai jour du calendrier : chaque jour, un autre) ; l'écho de la falaise, qui finit par répondre autre chose. Son secret : la nuit, il ne faut pas sonner la cloche… Sa récompense : l'étole à pompons et la conque du yamabushi. Il cache aussi un lieu secret : la grotte de l'ermite, derrière la cascade, qui s'ouvre quand on reste quelques secondes sous la chute, comme les ermites de la montagne (un second koban).
- **Le sanctuaire Udo Inari** (Nichinan, Miyazaki), essayé en mode développeur à partir du 30 octobre 2026, ouvert à tout le monde le 2 novembre. On arrive au parking, on passe la rue des boutiques et les grandes portes rouges, et le chemin suit la côte jusqu'à un sanctuaire vermillon caché dans une grotte, au bord de la mer. Les tampons : l'ema en forme de lapin de la miko ; la prière au petit sanctuaire d'Inari, en haut de ses torii rouges ; le lapin qu'on caresse ; la goutte d'eau des rochers de la mère, derrière le sanctuaire ; les boules de chance à lancer dans le creux du rocher de la tortue. Son secret : les trois plumes de cormoran, pour finir le toit de la hutte de naissance. Sa récompense : la cape en plumes de cormoran. Avec les cinq tampons, le batelier du port de Fukei emmène à Yakushima : une carte montre le bateau qui avance, puis on débarque sur l'île avec le même compagnon.
- **L'île de Yakushima** (Kagoshima), essayée en mode développeur à partir du 31 octobre 2026, ouverte à tout le monde le 2 novembre. On n'y arrive qu'en bateau depuis Udo, une fois ses cinq tampons pris ; avant, un visiteur ne la voit nulle part. Le port de Miyanoura et sa rue, le sanctuaire Yaku-jinja, la route qui monte, puis la forêt : l'escalier de pierre, le pont suspendu, la forêt de mousse, le rocher Taiko-iwa, la voie ferrée forestière, la souche de Wilson et le Jōmon Sugi. Les tampons : la prière à Yaku-jinja ; le singe et le cerf dans la forêt de mousse ; la vue depuis Taiko-iwa ; le ciel en forme de cœur dans la souche de Wilson ; le Jōmon Sugi. Son secret : cinq petits esprits à saluer le long des sentiers, qui mènent au vieux cèdre creux, à un bassin caché et au grand cerf blanc. Ensuite, un tout petit esprit demande de l'eau pour son cèdre, puis s'il peut te suivre : il saute sur le dos du compagnon quand on court, et il reste sur l'île. Sa récompense : la cape du loup. Cette forêt a inspiré Princesse Mononoke, mais les esprits et le cerf sont nos propres dessins : rien n'est repris du film.
- **Les dunes de Tottori** (préfecture de Tottori), essayées en mode développeur à partir du 2 novembre 2026, ouvertes à tout le monde le 4 novembre. On arrive au parking, on monte le grand escalier, et tout s'ouvre d'un coup : le sable, l'oasis, la grande crête et la mer du Japon. On entre au Sakyu Kaikan et au musée du sable ; le télésiège monte à un restaurant où l'on s'attable, et sur son toit, on trouve un jeu de jumelles et une table d'orientation. Les tampons : la vue depuis le haut du Dos de cheval (馬の背) ; le tour à dos de chameau ; la descente en planche jusqu'à la plage, chronométrée, avec un record à battre ; la Sagrada Família de sable, au musée ; l'oasis. Son secret : de grandes traces sur la crête le jour, un grelot à moitié enterré, et la nuit, sous une lune immense, cinq chameaux de sable qu'on suit jusqu'à ce qu'ils s'effondrent en grains, là où attend le koban. Sa récompense : l'ombrelle de Shan-shan et ses grelots, dans une nouvelle place de la garde-robe, « À la main ».
- **Le Tsubosaka-dera** (Takatori, préfecture de Nara), essayé en mode développeur à partir du 5 novembre 2026, ouvert à tout le monde le 12 novembre. Un temple des yeux à flanc de montagne, sur trois terrasses : on descend du bus en bas, on passe la porte des Niō, la place du grand Bouddha, puis la cour du haut : la pagode, la grande fresque de la vie du Bouddha taillée en Inde, la statue d'Osato et Sawaichi au-dessus du vallon, et la grotte de pierre, où l'on entre (une salle comme celles d'Ajanta, en Inde, avec son stupa ; en faire le tour en le gardant à sa droite a sa réplique). Plus haut, le Bouddha couché et le grand Kannon de 20 mètres. On entre aussi dans le grand pavillon et ses centaines de poupées, on boit un thé à la maison de thé, on sonne la cloche, on passe le test des yeux, on rapporte les lunettes perdues d'un vieux monsieur, on fait les yeux fermés le chemin de Sawaichi, et le jardinier fait tomber la nuit (les ombrelles s'allument). Les tampons : le grand Kannon, regardé à ses pieds ; un bâton d'encens devant le grand Bouddha ; la prière pour les yeux, au gong du pavillon de prière ; la dernière scène de la fresque ; la plaque de la statue d'Osato et Sawaichi. Son secret : sur le sentier de la forêt, parmi les rakan taillés dans les rochers, trois visages qu'on connaît… Sa récompense : le shamisen de Sawaichi, dans la place « À la main » : quand on reste immobile, on en joue.
- **La fête de la neige d'Iiyama** (いいやま雪まつり, à Iiyama, préfecture de Nagano), essayée en mode développeur à partir du 20 novembre 2026, ouverte à tout le monde le 21 novembre. Ici c'est toujours l'hiver, même avec le calendrier magique. Le lieu a deux parties, reliées par une navette (on parle au chauffeur ; en arrivant, le jeu montre la navette et dit qu'il y a deux endroits, le chauffeur appelle quand on passe près de lui, et le compagnon rappelle le village une fois les trois tampons de la fête faits) :
  - **La fête, au parc du château** : la rue aux arcades de bois, la place des stands (banana boat, sasa-zushi, soupe de champignons offerte, amazake, soba de Tomikura, porc Miyuki), la montée et la porte du château, la grande terrasse et ses sculptures de neige (le dragon de vingt mètres, les six Jizō, le grand-père du conte des Jizō sous son chapeau de paille, le lapin de neige, le daruma encore en chantier), la scène, le cercle du grand tengu, le coin des enfants (la butte et son toboggan, où l'on glisse soi-même, l'igloo, l'atelier des lanternes de neige), et tout en haut : le petit sanctuaire Aoi, le bûcher du feu d'alerte et le départ du Snow Slider.
  - **Le village des kamakura** (かまくらの里, à Shinanodaira) : l'arche blanche, dix-huit huttes de neige où l'on mange autour d'une marmite, la cuisinière et sa grande marmite, et au bout de l'allée le sanctuaire de neige, où l'on entre.
  - **Les tampons** : un coup de pelle au daruma des sculpteurs ; sa propre lanterne de neige, au coin des enfants ; la descente en bouée ; la marmite « noroshi nabe », mangée dans le kamakura au lampion rouge (on la commande d'abord à la cuisinière) ; la prière au sanctuaire de neige.
  - **La descente en bouée** est un petit jeu chronométré : les flèches gauche et droite (ou le joystick) pour rester au milieu, la flèche du haut pour se pencher et filer plus vite. Le record est gardé, il y a des médailles (or sous 11,6 s, argent sous 12,7 s, bronze sous 15 s) et l'on peut recommencer tout de suite.
  - **La nuit** (le monsieur de l'accueil, sur la place, ou l'ancien du village, près de l'arche, la font tomber) : les sculptures sont éclairées, les lanternes de neige et les kamakura s'allument, et le grand tengu de Narazawa (masque rouge au long nez, longs cheveux blancs) danse avec sa torche sur la terrasse ; les deux braseros de la place brûlent de vraies flammes, de jour comme de nuit.
  - **Son secret, « Les feux de Kenshin »** : la nuit, on appelle le grand tengu, qui donne une flamme ; on la porte tout en haut du château, jusqu'au bûcher… et les montagnes répondent, un feu après l'autre. (Le château d'Iiyama a bien été bâti par Uesugi Kenshin, et son camp avait un poste de feu sur le mont Kuroiwa ; la chaîne de feux qui se répondent est inventée pour le jeu.)
  - **Sa récompense** : le masque du grand tengu (garde-robe, « Sur le visage » : il couvre le visage, comme celui du danseur).
  - **Sumi** y a son étal, sur la place de la fête (le tableau de la sculptrice de neige, ユキゾウ) ; un second tableau est au village des kamakura (l'ancien du village, カマクラ). **Bunbuku** attend dans un creux de neige, sur la montée du haut du château ; ses feux d'artifice se voient de la fête comme du village.
- **Dōgo Onsen** (Matsuyama, préfecture d'Ehime), essayé en mode développeur à partir du 7 décembre 2026, ouvert à tout le monde le 31 décembre 2026. La gare et son train Botchan, la place de l'horloge à automates, la galerie marchande, l'annexe Asuka-no-Yu, le grand bain (la Honkan) et la colline d'en face. Les tampons : l'horloge qui sonne ; les trois boulettes de la boutique de dango ; la cour entre les deux bains ; le bain de la Honkan ; le bain de pieds de la promenade du ciel. Un petit jeu : tourner la locomotive à la main. Son secret : trois choses à faire comme Botchan, écrites au tableau noir de la place. Sa récompense : la serviette du bain. Le tireur de pousse-pousse emmène à Isaniwa.
- **Le sanctuaire Isaniwa** (Matsuyama aussi), essayé en mode développeur à partir du 7 décembre 2026, ouvert à tout le monde le 31 décembre 2026. Un sanctuaire vermillon en haut de 135 marches de pierre. Les tampons : la vue du haut des marches ; le bassin des ablutions ; la porte à étage ; la prière devant les deux toits ; le problème de maths de la tablette d'exercice. Un petit jeu : la course de l'écolier dans l'escalier, en sonnant les deux grelots. Son secret : la tablette aux trois virgules. Sa récompense : l'arc et le carquois rouge de Hachiman, le dieu des archers, portés sur le dos ; l'une des flèches est une flèche porte-bonheur, avec son grelot.
- **Nagoro, le village des épouvantails** (vallée d'Iya, préfecture de Tokushima), essayé en mode développeur à partir du 16 décembre 2026, ouvert à tout le monde le 31 décembre 2026. Une route de montagne, toujours au printemps, et des épouvantails partout, jusque dans l'école. Les tampons : s'asseoir à l'abribus ; trouver le vrai dormeur de la véranda ; fabriquer son épouvantail à l'atelier ; finir le visage au tableau de la classe ; lancer les balles au gymnase. Son secret : la petite absente ; un fil de laine rouge, les habitants, ton compagnon et ton carnet mettent sur la piste. Sa récompense : un petit épouvantail à porter sur le dos.
- **Sumi, le peintre d'Inkami** (essayé en mode développeur le 19 novembre 2026, le jour de l'ouverture de ta boutique, et ouvert à tout le monde le soir même). Dans chacun des dix-sept lieux, le plus souvent près du départ, un peintre ambulant a posé son chevalet (à Yakushima, à l'entrée de la forêt ; au Pavillon d'or, sur la place de la cloche, à l'écart de la foule), sa caisse de pinceaux, son enseigne au sceau rouge 墨紙 et son lampion (allumé la nuit). **Ce peintre, c'est toi** : il est fait d'après ta photo, avec ton chapeau blanc à taches grises, ta barbe, tes sourcils noirs, ton pull noir d'où dépasse un col blanc, et un tablier de peintre. On le reconnaît de loin, même de dos. Il s'appelle Sumi (« encre » en japonais) : si tu préfères un autre nom, dis-le à Claude. Il peint à l'encre, sur de vieux journaux japonais, **des personnages humains du jeu, jamais d'animaux** (comme dans ta boutique) : le prêtre d'Itsukushima, le campeur d'Aogashima, le danseur de kokiriko de Gokayama, le samouraï de Himeji, Uzume à Takachiho, la promeneuse en kimono du Pavillon d'or, la dame des œufs de Beppu, le pêcheur de Motonosumi, le yamabushi des Trente Bouddhas, la miko d'Udo, la guide de Yakushima, le chamelier de Tottori, le pèlerin de Tsubosaka. Dans les six grands lieux, un second tableau attend ailleurs, seul sur son chevalet : le paysan au manteau de paille (Gokayama), ton voyageur en samouraï ou ta voyageuse en kimono d'or (Himeji), la cuisinière des sōmen (Takachiho), la promeneuse en yukata (Beppu), le batelier (Udo), le jardinier (Tsubosaka).
  - **Ce qu'on fait.** On parle à Sumi (« Parler ») ou on se met devant un tableau (« Regarder ») : le tableau s'ouvre en grand, avec la phrase d'accroche de ta fiche produit et le bouton rouge **« Voir la boutique Inkami »**, qui ouvre inkami.art dans un nouvel onglet. En anglais et en japonais aussi.
  - **Les tableaux** sont faits comme les tiens : le portrait à l'encre, le fond de journaux (un journal inventé, qui parle du lieu : aucun vrai journal), le nom en katakana au pinceau (la police de l'aperçu de ta boutique), l'ornement de bambou dans le coin. Aucun animal, et aucune vraie personne dessus : les tableaux de Mathis et d'Ema n'y sont pas. Si tu as leur accord pour le jeu, dis-le à Claude : il peut les ajouter.
  - **Dans Shopify**, ces visites sont comptées à part : `utm_source=map`, `utm_medium=balade`, puis le lieu et le tableau. L'adresse est celle du réglage `boutique` de `config.js`, le même que le lien « Mes tableaux » de la carte : en français il mène à inkami.art/fr, en japonais à inkami.art/ja.
  - **Pour refaire un tableau ou en ajouter un** (un nouveau lieu) : demande à Claude ; ses outils sont dans `outils/inkami/`.
  - **Pour le cacher ou l'enlever :** dis-le à Claude (il peut le remettre en mode développeur, pour toi seul).

## Près de moi

Pour les visiteurs qui sont au Japon : le **bouton rond avec une cible**, au-dessus du bouton de recentrage, en bas à droite. Le téléphone demande d'abord la permission de les localiser.
- **Au Japon :** un point rouge **現在地 « Tu es ici »** (comme sur les plans des parcs japonais), des **cercles de distance** en pointillés, la distance écrite sous les lieux les plus proches, et en haut « 3 lieux à moins de 10 km » (la croix efface tout).
- Dans la fiche d'un lieu, le bouton **« Y aller »** trace alors la route depuis le visiteur sur la carte (à pied, à vélo ou en voiture), avec un bouton **« Ouvrir dans Google Maps »** pour s'y rendre (Google connaît aussi les trains).
- **Hors du Japon :** « Tu es à 9 032 km du Japon », un trait vers chez lui, et le lieu de la carte le plus proche de lui.
- La position reste sur le téléphone et n'est enregistrée nulle part. Seule la route « Y aller » l'envoie au service qui calcule les itinéraires (le même que pour les favoris).

## L'adresse de la carte

La carte est à l'adresse **https://map.randomjapanplace.com/**. C'est ce lien qu'il faut mettre dans ta bio TikTok. L'ancienne adresse (randomjapan.github.io/Random-Japan-Maps) renvoie toute seule vers la nouvelle.

- Le nom de domaine **randomjapanplace.com** a été acheté chez **OVH** le 2 octobre 2026. Il se renouvelle chaque année début octobre (environ 12 à 15 €). Quand OVH t'envoie le mail, **paie-le**, sinon la carte n'a plus d'adresse.
- Dans OVH, la **Zone DNS** contient deux lignes à ne pas effacer :
  - `map`, de type CNAME vers `randomjapan.github.io.` : elle fait marcher la carte ;
  - un TXT `google-site-verification=…` : il prouve à Google que le domaine est à toi.
- randomjapanplace.com, sans « map. », reste libre pour la future boutique.

## Les pages des lieux (pour Google)

Chaque lieu a aussi sa propre page, en anglais, en français et en japonais, pour que Google puisse le trouver. Par exemple :
- https://map.randomjapanplace.com/fr/udo-inari-shrine/
- la liste de tous les lieux, région par région : https://map.randomjapanplace.com/fr/ (remplace `fr` par `en` ou `ja` pour les autres langues).

Chaque page montre la couverture de ta vidéo (on clique pour la lire), la description, une petite carte du Japon avec le lieu, les 3 lieux les plus proches et un gros bouton vers la carte 3D. Sur la carte 3D, la fiche d'un lieu a un lien « La page de ce lieu », et le menu Catégories finit par « Tous les lieux, en liste ».

**Tu n'as rien à faire :** les pages sont refaites à chaque mise en ligne, à partir du tableau. Un nouveau lieu a sa page le lendemain (la nuit, le robot recopie le tableau ; la vignette vient de ta vidéo, voir « La vignette du lieu »).

**Google Search Console :** c'est fait depuis le 2 octobre 2026. Le domaine randomjapanplace.com est validé et le plan du site (`https://map.randomjapanplace.com/sitemap.xml`) est envoyé. Sur search.google.com/search-console, le menu « Pages » montre les pages que Google connaît, et « Performances » les recherches qui mènent à tes pages. Il n'y a rien à refaire : Google relit le plan du site tout seul.

**Les guides détaillés (depuis le 2 novembre 2026) :** 20 lieux ont, en plus, un petit guide sur leur page, dans les trois langues : que voir, comment y aller, quand y aller, bon à savoir, avec les sources. Ils ont été choisis d'après tes chiffres de la Search Console (les lieux qui sortent déjà) et parmi les lieux rares que Google connaît déjà, car c'est là que tu as le plus de chances d'apparaître. Pour Google, une page plus riche a plus de chances d'être gardée et bien classée, mais ça prend plusieurs semaines.

- Ces guides ne sont pas dans le tableau : ils sont dans le dossier `outils/details-lieux/`, un fichier par lieu. Si tu veux en changer un ou en ajouter d'autres, demande-le à Claude.
- Si tu **changes le nom anglais** d'un de ces lieux dans le tableau, son adresse change et sa page perd son guide jusqu'à ce que Claude le rebranche.
- La description qui s'affiche sur la carte reste celle du tableau.
- Pour faire venir Google plus vite sur une page : dans la Search Console, colle son adresse dans la barre du haut (« Inspection de l'URL »), puis clique sur « Demander l'indexation ». Google limite le nombre de demandes par jour : fais-en une dizaine, et continue le lendemain.

## Le compteur de visites

Sur ordinateur, le nombre de visites de la carte s'affiche en haut, à droite du titre. À l'ouverture, il défile jusqu'au total, puis ajoute la visite en cours. Les visites sur téléphone sont comptées aussi, mais le compteur ne s'affiche que sur ordinateur.

Il fonctionne avec **GoatCounter**, un site de statistiques gratuit qui ne met pas de cookies.
- **Tes statistiques détaillées** (visites par jour, pays, d'où viennent les gens, par exemple TikTok) : connecte-toi sur ton adresse GoatCounter.
- **Le chiffre sur la carte** se met à jour toutes les quelques heures (c'est la règle de GoatCounter). Les chiffres à la minute près sont sur ton tableau de bord.
- Une visite = une personne qui ouvre la carte. Si elle recharge la page juste après, ça ne compte pas deux fois ; si elle revient plus tard, ça compte à nouveau.
- **Tes propres visites ne comptent pas** (depuis le 2 décembre 2026) : un appareil où tu as ouvert un jour le mode développeur avec ton lien secret n'est plus compté, même en carte normale. Sur un appareil où tu ne l'as jamais ouvert (un autre téléphone, l'appli sur iPhone), ouvre ton lien secret une fois. Les vérifications automatiques de Claude ne comptent pas non plus.
- **D'où viennent les visiteurs** : mets dans chaque bio un lien avec une étiquette, que le visiteur ne remarque pas. Dans ton tableau de bord GoatCounter, la liste des provenances (« Referrers ») montre alors « tiktok », « insta » ou « yt » :
  - TikTok : `https://map.randomjapanplace.com/?ref=tiktok`
  - Instagram : `https://map.randomjapanplace.com/?ref=insta`
  - YouTube : `https://map.randomjapanplace.com/?ref=yt`
- **Est-ce que les visiteurs reviennent ?** (depuis le 3 décembre 2026) Trois compteurs apparaissent dans la liste des pages de GoatCounter, marqués « event » :
  - **retour** : un visiteur revenu un autre jour que sa visite d'avant (au plus un par jour et par téléphone ou ordinateur). Son appareil garde seulement la date de sa dernière visite : rien ne dit qui il est. Les visiteurs venus avant le 3 décembre comptent à partir de leur prochain retour ;
  - **avent-case-ouverte** : une case du calendrier de l'Avent ouverte pour la première fois ;
  - **defi-joue** : une partie du défi du jour commencée (une par jour et par appareil).
- Ces compteurs ne sont pas des visites. Le chiffre affiché sur la carte les retire. Dans ton tableau de bord, les vraies visites sont les lignes des pages (« / » et les pages des lieux), pas le grand total en haut.
- Le code de ton compte est écrit dans `site/config.js` (`goatcounter`). Si on le vide, il n'y a plus ni comptage ni compteur.

## Le dé « Au hasard »

Le bouton **Au hasard** tire un lieu au sort. On peut choisir une région ou une préfecture, un type de lieu, les deux, ou rien du tout.

**Tu n'as rien à remplir pour ça.** La carte trouve toute seule la préfecture de chaque lieu grâce à ses coordonnées GPS. Un nouveau lieu ajouté dans le tableau apparaît donc directement dans le bon choix de région.

## Le robot YouTube (Shorts, novembre 2026)

Un petit robot publie tes vidéos de lieux sur ta chaîne YouTube, en Shorts, pour rattraper les lieux déjà sortis sur TikTok, puis chaque nouveau lieu.
- **Les vidéos :** il prend celle du lieu dans `D:\Vidéos\Tik Tok\Vidéo lieux random japon` (le même nom que dans « Nom (EN) »). Quand le fichier porte un autre nom, écris une ligne « Nom du lieu = fichier.mp4 » dans `D:\Montage\Robot YouTube\Correspondances.txt`.
- **59 secondes au plus :** YouTube bloque partout un Short de plus d'une minute qui a une musique protégée (c'est ce qui est arrivé à Ōyamazumi-jinja et au mont Nantai). En dessous d'une minute, le Short reste en ligne ; l'argent qu'il rapporte va au label de la chanson, et ce n'est pas un avertissement pour ta chaîne.
- **La musique :** une chanson de ta banque (`C:\Users\Lucas\Videos\noTube`), à son passage le plus fort, jamais la même que les 3 Shorts d'avant. Pour qu'une chanson commence ailleurs, écris « nom du fichier.mp3 = 1:05 » dans `D:\Montage\Robot YouTube\Musiques.txt` ; « nom du fichier.mp3 = non » pour ne plus l'utiliser. Si YouTube bloque quand même un Short à cause de sa chanson, le robot ne l'utilise plus et te prévient : supprime ce Short dans YouTube Studio, il le republiera avec une autre chanson.
- **Le rythme :** 4 Shorts par jour (8 h, 12 h, 17 h et 21 h), programmés jusqu'à 2 semaines d'avance : YouTube les publie tout seul, même PC éteint.
- **Le titre :** « Nom du lieu | préfecture 📍 #japan #shorts #japantravel #travel #calm ». La description et les tags sont toujours les mêmes (avec le lien de la carte).
- **Un lieu déjà sur ta chaîne** n'est pas republié. Un Short que tu supprimes sera republié.
- **Les vidéos promo** (les openings animés, le jeu, la balade, la jarre, la fléchette…) : une tous les 2 jours, à la place du Short de 17 h, telles quelles, avec leur propre musique (créditée dans la description quand il le faut). Pas celles d'Halloween.
- **Tout seul :** ton PC lance le robot chaque jour à 13 h (ou dès qu'il s'allume, s'il était éteint), et une notification dit combien de Shorts il a programmés. Pour l'arrêter : dans le Planificateur de tâches de Windows, désactive la tâche « Robot YouTube Random Japan Place ».

## Le dossier des vidéos

Toutes les vidéos fabriquées sont dans le dossier `videos/`. Il n'est pas sur GitHub : garde ailleurs une copie de celles que tu publies.
- `balade/` : les vidéos de la balade 3D ; `balade/captures/` garde les planches d'avant-après que je t'ai montrées.
- `carte/` : les vidéos de la carte, un dossier par vidéo (`films-octobre`, `halloween`, `promo30`, `tunnel`, `eclat`), et `essais/` pour les petites démos (le relief, les feux d'artifice, la plongée…).
- `tournage/` : la promo que tu as filmée ; `Tik Tok/` : les fichiers de ta caméra DJI.

Dans le dossier d'une vidéo, les fichiers `.mp4` sont les vidéos finies (avec et sans musique). Le sous-dossier `public/` est le matériel du montage (les images filmées dans la carte, les voix, les musiques) : il sert à refaire ou retoucher la vidéo. `apercus/` a des versions légères pour le téléphone, `brouillons/` des essais.

## La vidéo de présentation (TikTok)

Une vidéo de 30 secondes, au format TikTok (vertical), présente la carte : la vraie carte filmée, avec des titres dans le style du site, et à la fin l'adresse de la carte et « Link in bio ». Elle est dans le dossier `videos/carte/films-octobre/` :
- `promo-carte.mp4` : avec la musique « Michikusa » de PeriTune. Dans la légende du TikTok, ajoute le crédit : *Music: Michikusa by PeriTune (CC BY 4.0)*.
- `promo-carte-sans-musique.mp4` : sans musique, pour mettre un son TikTok à la place.

**La refaire** (par exemple quand la carte change) : demande-moi, ou lance le site en local puis `python outils/video/tourner.py` (une dizaine de minutes).

### Les vidéos d'Halloween (16:9, 20 secondes au plus)

Trois vidéos horizontales sur ce que la carte a de nouveau pour Halloween, dans `videos/carte/halloween/` :
- `halloween-lieux-hantes.mp4` : les lieux les plus hantés du Japon (Nagoro, le mont Osore, la vallée de l'Enfer, le château de Himeji), avec tes vidéos et la carte de nuit. Un conteur à la voix grave (en anglais) raconte. Musique : *Kengeki · PeriTune (CC BY 4.0)*.
- `halloween-defile.mp4` : le défilé des cent démons qui traverse la carte, chaque yōkai en gros plan avec son nom. Avec le conteur. Musique : *民族09「揺れる提灯」· 魔王魂 (CC BY 4.0)*.
- `halloween-carte.mp4` : la carte de jour, puis la même de nuit déguisée pour Halloween (chauves-souris, chapeaux, araignée, chat, défilé, chasse aux yōkai). Sans conteur, sur la musique : *月と狼 · 魔王魂 (CC BY 4.0)*.

Chacune existe aussi en `-sans-musique.mp4` (le conteur et les bruitages restent), pour mettre un son TikTok à la place. Si tu gardes la musique, mets son crédit dans la légende (il est aussi écrit sur l'image de fin).

**En vertical pour TikTok** : les mêmes vidéos en 9:16, `…-vertical.mp4` (et `…-vertical-sans-musique.mp4`). La carte y a été refilmée en vertical (pas recadrée), et les textes évitent les zones que TikTok cache : les onglets en haut, ta légende en bas, les boutons à droite.

La voix du conteur a été faite avec ton compte **Flora** (environ 0,12 $ par phrase). **Les refaire** : demande-moi (le programme est dans `outils/video/halloween/`).

## La vidéo promo de 30 s (motion design, octobre 2026)

Une pub de 30 secondes de la carte, voix off féminine en anglais, dans `videos/carte/promo30/` :
- `promo-carte-japon-tiktok.mp4` : **en vertical 9:16 pour TikTok** (le site de téléphone, les textes hors des zones que TikTok cache) ;
- `promo-carte-japon-16x9.mp4` : la même en horizontal (YouTube, ton site) ;
- chacune en `-sans-musique.mp4` (la voix et les bruitages restent), pour mettre un son TikTok.

On y voit : ton logo, la plongée en 3D, la fiche d'un lieu avec ta vidéo, le dé, les favoris et leur route, les légendes, la mer vivante, les saisons, puis Halloween (jusqu'au 31 octobre : le défilé, la chasse aux yōkai) et l'adresse. Si tu gardes la musique, mets dans la légende : *Music: Amenoshita2 by PeriTune (CC BY 4.0)*.

La voix et six bruitages ont été faits avec ton compte **Flora** (environ 2 $). **La refaire** : demande-moi (le programme est dans `outils/video/promo30/`).

## La vidéo « tunnel » : de TikTok à la carte (octobre 2026)

Une animation de 30 secondes en vertical (60 images par seconde) qui montre le chemin d'un visiteur : ton post Aogashima sur TikTok → un appui sur ton nom → ton profil → un appui sur le lien de la bio → la caméra plonge dans le lien et atterrit dans la carte → les épingles, la fiche d'Aogashima, les filtres → ton logo et la phrase de fin. Dans `videos/carte/tunnel/` :
- `carte-japon-tunnel-tiktok.mp4` : avec la musique (mets dans la légende : *Music: Amenoshita3 by PeriTune (CC BY 4.0)*) ;
- `carte-japon-tunnel-tiktok-sans-musique.mp4` : la voix et les bruitages seuls, pour mettre un son TikTok.

L'interface TikTok est reconstruite d'après tes captures (vues depuis un autre compte). La carte est de jour, sans Halloween, pour que la vidéo reste valable après le 31 octobre. La voix et quatre bruitages ont été faits avec ton compte **Flora** (environ 1,70 $). **La refaire ou la changer** : demande-moi (le programme est dans `outils/video/tunnel/`).

## Changer le logo

1. Remplace les deux images du dossier `outils/logo-source/` par les nouvelles, en gardant les mêmes noms : `logo-carre.jpg` (image carrée) et `logo-large.jpg` (image en largeur).
2. Demande à Claude de lancer `python outils/preparer_logo.py` puis de republier le site.

Le programme fabrique :
- le logo rond de l'en-tête et de l'écran de chargement ;
- l'icône de l'onglet ;
- l'icône pour l'écran d'accueil du téléphone ;
- l'image d'aperçu qui s'affiche quand on partage le lien.

## Comment ça marche (pour les curieux)

- `site/` contient le site : la page (`index.html`), l'apparence (`style.css`), les **réglages** (`config.js`), le programme de la carte (`app.js`), les icônes (`icons.js`), les modèles 3D (`modeles3d.js`, posés sur la carte par `couche3d.js`) la mer vivante (`mer.js`), les légendes cachées (`legendes.js`), les grues (`oiseaux.js`), le lecteur de musique (`musique.js`, les morceaux dans `musique/`) et les noms des régions et des préfectures (`noms-regions.js`) le compteur de visites (`compteur.js`), les favoris (`favoris.js`) et leur itinéraire sur la carte (`itineraire.js`), la visite guidée (`visite.js`) et `reperes.js`, qui ne garde sur la carte que les épingles et les noms proches de l'écran (c'est ce qui rend le zoom fluide sur téléphone).
- La carte lit le tableau Google Sheets à chaque visite. Si Google ne répond pas, elle utilise la copie de secours `site/data/secours-*.csv`. Cette copie est mise à jour automatiquement chaque nuit par GitHub.
- **Les mails de GitHub « Run failed » :** GitHub bloque parfois la mise en ligne pendant une demi-heure. Depuis le 9 novembre 2026, le robot attend 30 minutes et relance tout seul, sans t'envoyer de mail. Si un mail arrive quand même, GitHub a un vrai problème : ton site reste en ligne dans sa version précédente, et la prochaine mise en ligne rattrape tout. Tu peux l'ignorer.
- `outils/` contient les petits programmes qui ont servi à tout préparer : import depuis Google My Maps, traductions, photos, masque des pays voisins.
- `outils/robot-tableau.gs` est une copie du programme du robot (celui qui tourne vraiment est dans le projet « Robot carte » sur script.google.com). Le robot lit la légende de la vidéo TikTok et demande à Gemini de quel lieu il s'agit. Il cherche ensuite ce lieu dans Wikipédia et Google Maps, puis Gemini rédige la fiche à partir de ce qu'il a trouvé.
- Le relief vient de **Mapterhorn** (gratuit) et le contour des pays de **Natural Earth** (domaine public). Les lacs, les grandes rivières et les frontières des préfectures viennent d'**OpenStreetMap** (gratuit, il faut juste le citer : c'est fait en bas de la carte) ; les programmes `outils/fabriquer_eaux.py` et `outils/fabriquer_frontieres.py` les préparent. Les modèles 3D sont dessinés avec **three.js** (gratuit), chargé seulement quand on zoome.
