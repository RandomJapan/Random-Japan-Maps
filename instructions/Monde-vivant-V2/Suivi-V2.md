# V2 « Un Japon vivant » · suivi

Commencé le 23 décembre 2026. Ce fichier dit où en est la V2, ce qui a été mesuré et ce qui reste à faire. Les résultats test par test sont dans `Tests/Recette-suivi.csv`, les mesures dans `Tests/Mesures-suivi.csv` (les fichiers d'origine du dossier ne sont pas modifiés).

Tout ce qui suit est en **mode développeur**, avec le style doux. Les visiteurs voient exactement la même balade qu'avant.

## 1. Le jeu tel qu'il est

| Question | Réponse |
|---|---|
| Moteur | three.js r186, modules chargés depuis un CDN, sans étape de fabrication |
| Rendu | WebGL 2 |
| Modèles 3D | dessinés par le code : **aucun fichier GLB ou glTF**, aucune texture à télécharger (sauf les tableaux de Sumi) |
| Sons | calculés dans le navigateur (Web Audio et un Worker), aucun fichier son |
| Animations | calculées à chaque image (marche, gestes, coiffes), aucun clip |
| Hébergement | GitHub Pages : fichiers gardés 10 minutes, puis revérifiés par une étiquette (ETag) |

### Ce qui existait déjà, ce qui manquait

| Besoin de la V2 | État avant | Décision |
|---|---|---|
| Heure qui avance, aube, crépuscule | seulement jour ou nuit | absent → fait à Nagoro |
| Saisons | arbres en fleurs, verts ou rouges selon la date ; neige à Iiyama | à étendre (lot 2) |
| Pluie, éclaircie, flaques | absentes | absent → fait à Nagoro |
| Vent commun | feuillages, herbe, drapeaux partageaient déjà une rafale | étendu aux pétales, cheveux, habits, pluie |
| Habitants qui bougent | rondes d'un point à l'autre | étendu : abri sous la pluie, retour ensuite |
| Faune libre | daims, oiseaux, chats ont déjà leurs réactions | à vérifier, puis à étendre (lot 2) |
| Gestes du héros et de Kon | déjà nombreux | étendus : vent, regard, sourire, oreilles |
| Empreintes, éclaboussures | sable, neige, estran et eau : déjà là | étendues aux flaques |
| Sons par lieu | rivière, oiseaux, vent, temple : déjà là | étendus : pluie, pluie sur le toit |
| Rencontres rares | absentes | kappa fait ; Yuki-onna et kasa-obake au lot 2 |
| Mode économie | réglage « Image : Économie » au menu | à étendre : plafond de 30 images par seconde (lot 3) |
| Résolution adaptative | baisse seulement, ne remonte pas pendant la visite | à étendre : remonter après 8 s de marge (lot 3) |
| Hors caméra | le décor est découpé par morceaux, écartés hors du champ | déjà satisfaisant, à mesurer |
| Modèles partagés | herbe, fleurs et contours déjà regroupés | déjà satisfaisant pour l'herbe, à mesurer pour les arbres |
| Détail à distance | arbres simplifiés au loin, avec un fondu | déjà satisfaisant |
| Chargement progressif, cache, préchargement | un lieu à la fois ; cache du navigateur | à mesurer d'abord (lot 3) |

## 2. Les 15 dépôts

Règle suivie : un dépôt n'entre dans le jeu que s'il règle un problème **mesuré** mieux que ce qui existe. À ce jour, **aucune nouvelle bibliothèque n'a été ajoutée** : le jeu n'a pas un octet de dépendance de plus.

| N° | Dépôt | Licence | Verdict | Pourquoi |
|---|---|---|---|---|
| 01 | stats-gl | non indiquée par GitHub | écarté | nos outils de mesure (`outils/balade/promenade_v2.py`, `cout_image.py`) donnent déjà images par seconde, 95e percentile, temps du processeur et de la carte graphique, hors du jeu |
| 02 | Spector.js | MIT | en réserve, hors du jeu | utile si une image devient coûteuse sans explication |
| 03 | InstancedMesh2 | MIT | à essayer au lot 3 | seulement si les lanternes d'Iiyama ou les sapins lointains coûtent trop ; à comparer au regroupement de three.js, déjà utilisé pour l'herbe |
| 04 | glTF Transform | MIT | sans objet | le jeu n'a aucun modèle glTF ou GLB |
| 05 | Workbox | MIT | à mesurer au lot 3 | le navigateur garde déjà les fichiers ; utile seulement si un retour dans un lieu retélécharge beaucoup |
| 06 | Yuka | MIT | **technique reprise**, sans la bibliothèque | quelques états (promenade, va s'abriter, attend, revient) et un calcul de chemin suffisent : `chemins.js` |
| 07 | tween.js | à vérifier | écarté, doublon | le jeu a déjà ses ressorts et ses fondus entre gestes, sur la même horloge ; deux systèmes sur la même tête se gêneraient |
| 08 | howler.js | MIT | écarté, doublon | les sons sont calculés, déjà placés à gauche ou à droite et selon la distance ; howler sert à lire des fichiers |
| 09 | SunCalc | BSD 2 | **idée reprise**, sans la bibliothèque | un soleil qui se couche derrière l'école demande une direction choisie pour la scène ; les vraies valeurs donneraient parfois une rue sans ombre |
| 10 | simplex-noise | MIT | écarté, doublon | une rafale commune existait dans les shaders ; elle a été étendue au lieu d'être remplacée |
| 11 | Grass & Water Shaders | MIT | **technique reprise** | les ronds dans l'eau du kappa et de la pluie sont ajoutés à notre rivière, sans deuxième surface d'eau |
| 12 | EZ-Tree | MIT | à regarder au lot 2 | référence de silhouettes pour l'hiver et l'automne ; la forme des arbres reste la nôtre |
| 13 | three-mesh-bvh | MIT | écarté | la hauteur du sol vient d'une grille calculée, pas d'une recherche dans les triangles : rien à accélérer |
| 14 | Cozywater | MIT | à regarder au lot 2 | idée à reprendre à Itsukushima : le sable mouillé qui sèche après la vague |
| 15 | Playwright | Apache 2.0 | déjà utilisé | tous nos contrôles automatiques reposent dessus, hors du jeu |

Vus en plus, à la demande du propriétaire : **meshoptimizer** (installé, à essayer au lot 3 pour les objets lointains), **recast-navigation** (trop lourd pour nos rues : environ 130 Ko, pour un calcul qui tient dans 200 lignes), **ozz-animation** (pour des squelettes que le jeu n'a pas), **Material Maker** (installé, hors du jeu).

## 3. Le plan

1. **Lot 1, la promenade à Nagoro** : la lumière du soir, l'averse, le vent, l'abri des habitants, Kon sur le pont, le kappa. **Fait.**
2. **Lot 2, les autres lieux** : le même état du monde partout, les saisons, les routines, la Yuki-onna à Iiyama, le kasa-obake à Beppu. **Fait.**
3. **Lot 3, la fluidité** : les huit optimisations, chacune mesurée avant et après.

## 4. Lot 1 : la promenade à Nagoro

### Ce qu'on voit

- **L'heure avance.** 24 heures de jeu passent en 40 minutes : l'aube, la journée, la lumière dorée, le crépuscule, l'heure bleue, la nuit. Les ombres s'allongent ; les fenêtres et les lampadaires s'allument par petits groupes. Obaachan fait toujours venir le soir ou le matin quand on le lui demande.
- **L'averse.** Les nuages arrivent d'abord, avec une bourrasque, puis les gouttes. Les sols à découvert foncent, des flaques se forment dans les creux, puis tout sèche. Sous un toit, pas une goutte, et la pluie sonne autrement.
- **Le vent.** Une même rafale passe dans les arbres, l'herbe, les drapeaux, les pétales, les couettes, la jupe et la pluie. Quand elle est forte, le voyageur tient son chapeau, s'il en porte un et si sa main est libre.
- **Les habitants.** Six personnes quittent leur ronde, gagnent un vrai toit (l'abribus, la véranda, le porche de l'école…) et repartent après la pluie. On peut toujours leur parler. Les épouvantails ne bougent pas.
- **Kon, sur le pont.** Quand on s'arrête, quelque chose attire son regard vers la rivière : les oreilles droites, un rond sur l'eau.
- **Le kappa.** Au crépuscule, dans les deux minutes qui suivent la pluie (ou, l'hiver, un soir calme), une fois sur quatre : deux ronds, un clapot, Kon tourne la tête. Si l'on s'arrête, il sort, s'incline en tenant son assiette, fait coucou et replonge. Si l'on court, il ne sort pas. Ouvrir la carte ou parler le fait partir. Il ne donne rien et n'est écrit nulle part. C'est une scène imaginée pour le jeu, pas une légende du village.

### Les fichiers

| Fichier | Rôle |
|---|---|
| `site/balade/temps-vivant.js` | l'heure, la météo, le vent, les saisons, le tirage au sort à graine |
| `site/balade/vivant.js`, `vivant-glsl.js` | la lumière, le sol mouillé, les flaques, la pluie |
| `site/balade/chemins.js` | les chemins jusqu'aux abris |
| `site/balade/yokai.js` | le tirage des rencontres, le kappa |
| `site/balade/vie.js` | ce qui relie tout cela au jeu |
| `site/balade/nagoro.js`, bloc `vivant` | ce que le lieu déclare : qui s'abrite, où, le pont, la rivière |

Outils, hors du jeu : `promenade_v2.py` (mesures), `temps_vivant.mjs`, `chemins.py`, `rencontre.py`, `vivant_vues.py`, `gestes_vivants.py`, `sons_pluie.mjs`, `pauses.py`, `film_vivant.py`, `recette_v2.py`, tous dans `outils/balade/`.

### Les commandes d'essai (mode développeur seulement)

Dans l'adresse : `?lieu=nagoro&heure=18&meteo=averse&vent=1&saison=automne&rencontre=oui&graine=7`. Dans la console : `balade.vie.forcer({ heure: 18, meteo: 'averse' })`, `balade.vie.rejouer()` (la même promenade), `balade.vie.normal()`. Météo : `clair`, `nuageux`, `vent`, `bruine`, `averse`, `brume`, `neige`. `?vie=non` : sans le temps vivant, pour comparer.

### Les contrôles

- **Les visiteurs ne voient aucun changement** : 42 vues de 14 lieux comparées à la version d'avant, 0 pixel de différence (puis 6 vues refaites après les dernières retouches : 0).
- **Le village entier** : 50 étapes jouées (tampons, secret de la petite absente, nuit, boutique, atelier de Sumi), 0 défaut.
- **Les habitants** : deux graines, quatre averses, tous arrivent à un abri accessible et reprennent leur ronde ; un abri bouché : ils en cherchent un autre, puis renoncent.
- **Le kappa** : vu des deux bouts du pont, avec Kon et avec Fuwa, sur ordinateur et téléphone. Traversée sans s'arrêter, course, carte ouverte, mauvais tirage : la scène s'arrête ou n'a pas lieu.
- **La grille des 33 tests** : `Tests/Recette-suivi.csv`. 10 conformes, 23 non testés : ceux des autres lieux (lot 2), des optimisations (lot 3) et des vrais téléphones.

Défauts trouvés en chemin et corrigés : des gouttes de pluie isolées qui revenaient comme un tic à chaque tour de boucle ; des flaques trop claires au soir ; une saison demandée dans l'adresse qui n'arrivait pas à la météo ; le kappa caché par les poteaux du pont ; la main qui s'arrêtait à la joue au lieu du chapeau.

### Les mesures (détail dans `Tests/Mesures-suivi.csv`)

Trajet de 60 secondes, processeur ralenti quatre fois, sur ce PC (Radeon RX 7900 GRE). **Ces chiffres comparent l'avant et l'après ; ils ne disent pas ce que donnera un téléphone.**

| | Avant | Après | Sous l'averse, à 18 h |
|---|---|---|---|
| Nagoro, images par seconde (trois passages) | 179 / 179 / 179 | 179 / 179 / 154 | 179 |
| Intervalles de 2 s sous 29 images par seconde | 0 | 0 | 0 |
| Pauses de plus de 100 ms | 0 / 0 / 0 | 0 / 0 / 3 (pas revenues aux quatre passages suivants) | 0 |
| Temps du processeur par image, versions alternées | 6,60 / 10,39 ms | 6,95 / 10,49 ms | |
| Temps de la carte graphique par image, rue du village, écran de téléphone | 0,56 ms | 0,56 ms | 0,66 ms (+ 19 %) |
| La même, en mode Économie | 0,42 ms | 0,44 ms | 0,51 ms (moins que le temps clair en mode Équilibré) |
| Délai avant de pouvoir jouer (trois passages) | 14,9 / 13,8 / 13,5 s | 15,7 / 14,2 / 14,1 s | 16,4 s |
| Données reçues | 8,51 Mo | 8,61 Mo | 8,61 Mo |

Tsubosaka-dera, le lieu le plus coûteux, n'a pas de temps vivant : versions alternées, 9,48 puis 8,01 ms avant, 9,32 puis 8,77 ms après, dans le bruit de la mesure.

### Ce qui reste

- **Aucun vrai téléphone n'a été essayé.** C'est le seul essai qui dira si les 30 images par seconde tiennent.
- Le vent garde une seule direction ; l'oiseau posé sur la tête et le compagnon volant sur le pont restent à regarder ; les routines des habitants (travail, conversation, repos) viennent avec le lot 2.
- Le village met environ une demi-seconde de plus à s'ouvrir sur un processeur ralenti : à reprendre au lot 3 avec le chargement progressif.

**Prochaine action :** le lot 2, les autres lieux : l'heure et la météo partagées, puis la dame des neiges à Iiyama et l'ombrelle à Beppu.

## 5. Lot 2 : les autres lieux

### Ce qu'on voit

- **Les 17 lieux partagent la même heure et leur météo.** Quitter Nagoro au crépuscule, c'est arriver à Beppu au crépuscule. Chaque lieu a son climat selon la saison. Les abris sont trouvés tout seuls, en regardant le lieu d'en haut : partout, il fait sec sous un toit.
- **Les saisons du monde.** Tous les trois jours joués, au chargement suivant : cerisiers, verts d'été, rouges d'automne, branches d'hiver. Iiyama garde sa fête de la neige.
- **Les habitants.** Ils se promènent, travaillent à leur poste, se rejoignent pour bavarder chacun son tour, vont se reposer sous un toit le soir, s'abritent quand il pleut. On peut toujours leur parler.
- **Les daims d'Itsukushima et de Yakushima.** Au pas, ils nous regardent. Si l'on court vers eux, ils s'écartent, puis reviennent chez eux.
- **Le vent tourne lentement**, et tout le suit : arbres, herbe, drapeaux, pétales, cheveux, vapeur de Beppu.
- **Les sons suivent l'heure et la saison** : cigales aux heures chaudes de l'été, grillons la nuit (jamais l'hiver), oiseaux qui se taisent la nuit et reprennent à l'aube.
- **Les traces.** Dans la neige, elles se comblent sept fois plus vite sous les flocons ; à Tottori, le vent les efface.
- **La dame des neiges, à Iiyama** : la nuit, sous une faible neige. Une traînée blanche, elle passe, regarde, salue, s'efface.
- **L'ombrelle à un œil, à Beppu** : au crépuscule, après la pluie. Elle tressaille sous l'auvent, ouvre l'œil, bondit deux fois et disparaît dans la vapeur.

Comme pour le kappa : une chance sur quatre, une seule à la fois, dix minutes jouées avant un nouveau tirage, rien à gagner, rien d'écrit nulle part. Ce sont des scènes imaginées pour le jeu, pas des légendes de ces lieux.

### Les fichiers

| Fichier | Rôle |
|---|---|
| `site/balade/vivants.js` | ce que chaque lieu déclare : climat, saison fixe, rencontre |
| `site/balade/faune.js` | les daims en liberté |
| `site/balade/rencontres.js` | la dame des neiges et l'ombrelle (chargé seulement là où il sert) |
| `site/balade/chemins.js` | abris trouvés tout seuls, causeries, repos |

Outils : `temps_lieux.py` (les 17 lieux), `recette_lot2.py` (les tests T, A, S, B, Y et R01), `faune.py`, `rencontre.py`.

Adresses d'essai, en mode développeur : `?lieu=iiyama&heure=21&meteo=neige&rencontre=oui` ; `?lieu=beppu&heure=17&apres=5&rencontre=oui` ; `?lieu=itsukushima&heure=10`.

### Les contrôles

- **Les visiteurs ne voient aucun changement** : 42 vues de 14 lieux, 0 pixel de différence, et aucun des fichiers de la V2 n'est chargé.
- **Nagoro rejoué en entier** : 50 étapes, 0 défaut. Les tests du lot 1 passent toujours.
- **Les 17 lieux ouverts** : aucune erreur ; abri et retour vérifiés partout où quelqu'un se promène. À Beppu et à Takachiho, aucun toit n'est assez près : les promeneurs restent dehors.
- **La grille** : 23 tests conformes sur 33, 10 non testés (l'écoute, le lot 3, les vrais téléphones).

Défauts trouvés et corrigés : deux promeneurs bloqués pour toujours derrière quelqu'un d'immobile ; aucun abri trouvé dans quatre lieux ; la dame des neiges invisible sur la neige ; l'ombrelle trop petite et cachée par un poteau ; les oiseaux muets à l'aube.

### Les mesures

Mêmes conditions que le lot 1 ; « avant » = le lot 1, où ces trois lieux n'avaient pas de temps vivant.

| | Avant | Après |
|---|---|---|
| Itsukushima, images par seconde (deux passages) | 179 / 179 | 179 / 179 |
| Beppu | 175 / 179 | 175 / 179 |
| Iiyama | 179 / 179 | 175 / 91 |
| Intervalles de 2 s sous 29 images par seconde, les trois lieux | 0 | 0 |
| Temps de calcul ajouté par image (versions alternées, processeur ralenti 4 fois) | | + 0,2 à 0,6 ms, sur 33 |
| Carte graphique par image, temps clair, mode Équilibré : Itsukushima / Beppu / Iiyama | 0,34 / 0,40 / 0,33 ms (réglage automatique) | 0,37 / 0,40 / 0,32 ms |
| La même sous la pluie ou la neige | | 0,43 / 0,45 / 0,36 ms |
| La même en mode Économie, sous la pluie ou la neige | | 0,33 / 0,33 / 0,30 ms |
| Délai avant de pouvoir jouer : Itsukushima / Beppu / Iiyama | 6,0 / 16,0 / 15,8 s | 6,9 / 17,6 / 18,6 s |

Le passage à 91 images par seconde à Iiyama ne s'explique pas par le jeu : son temps de calcul était à 9,4 ms contre 8,1. Sous la neige, 0 à 6 pauses de plus de 100 ms selon le passage ; relevées fonction par fonction, aucune ne vient du temps vivant, et un logiciel de montage occupait le PC. À revérifier sur un téléphone.

### Ce qui reste

- **Le lieu met 1 à 3 secondes de plus à s'ouvrir** sur un processeur ralenti : c'est le premier travail du lot 3.
- L'écoute des ambiances, à l'oreille, dans les cinq lieux de la grille.
- Aucun vrai téléphone n'a été essayé.

**Prochaine action :** le lot 3. Première trouvaille : visiter un lieu télécharge aujourd'hui le code des dix-sept.

## 6. Journal

- 2026-12-23 · tri des 15 dépôts (aucune bibliothèque ajoutée), mesures de départ, lot 1 fini à Nagoro en mode développeur. Prochaine étape : le lot 2, les autres lieux.
- 2026-12-23 (soir) · lot 2 fini dans les 17 lieux, en mode développeur : heure et météo partagées, saisons du monde, causeries et repos, daims, vent qui tourne, sons selon l'heure, dame des neiges, ombrelle. Prochaine étape : le lot 3, la fluidité, en commençant par le chargement.


