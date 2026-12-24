# Balade V3 : suivi

Demande du propriétaire du 24/12/2026 : « retrouver la sensation d'une maquette japonaise fabriquée à la main, avec la couleur, les expressions et le mouvement d'un anime ». Priorité aux bâtiments, aux arbres, aux raccords et aux ombres. La V3 reste en essai : branche locale `balade-v3`, rien en ligne, aucun indicateur changé. Tout est réservé au style doux (mode développeur, ou `&style=doux`).

Point de comparaison : 27008e3. Toutes les mesures viennent du PC du propriétaire, ou d'un téléphone simulé sur ce PC. **Aucun vrai téléphone n'a été essayé.**

## Lot 1 : les ombres (fait, 26ae6b2)

- **Prouvé.** Le décalage des ombres (le « biais ») jouait à l'envers depuis le 1er novembre : three.js r186 l'ajoute sans tenir compte de la profondeur inversée. Part de l'image faussement dans l'ombre, sur 12 scènes : 8,85 % → 0,32 % (Élevé), 11,27 % → 1,26 % (Économie). Ombres manquantes : 1,13 % → 1,22 % (Élevé), 2,48 % → 3,16 % (Économie).
- **Prouvé.** Le saut dans la cour de Nagoro et la caméra lointaine retrouvent leurs ombres dès la première image (`ombres-v3.py` : 5 positions sur 5).
- **Avis sur le kit.** Le correctif 03 n'agit pas dans le vrai jeu (la variable qu'il lit n'y est jamais posée) et garde le biais dans le mauvais sens : principe repris, code refait.
- **Limite, levée au lot 8.** Les barreaux de bois de la rue de Beppu grésillaient plus qu'avant : ils n'étaient plus faussement noyés dans l'ombre, donc on les voyait.
- **Proposition restante.** Le style des visiteurs (« encre ») a le même défaut ; il n'a pas été touché.

## Lot 2 : les bâtiments du pilote et les arbres (fait)

| Lieu | Changement | Pourquoi |
|---|---|---|
| Tous | Planche de rive et chevrons sous l'avant-toit des toits proches | Les toits étaient des nappes minces posées sur des murs |
| Nagoro | Fenêtres en retrait, soubassement, dés de pierre, porche de l'école, chevrons ; deux cerisiers déplacés ; contours blancs de la rivière rompus | La dalle qui cachait l'horloge était posée de travers : elle est tournée (dans les deux styles, le lieu n'est pas ouvert) |
| Itsukushima | Pin au bout de la boutique ; quatre devantures différentes ; filet de plâtre fermé entre poteau et vitrine | Le pin du kit restait dans la rue et cachait la pagode |
| Beppu | Rangs de pierres, chevrons, auvents finis, bande de bois jusqu'au toit | La plaque du kit laissait encore un jour au-dessus d'elle |
| Isaniwa | Camphrier sacré plus haut et moins large | Il entrait dans le toit de la porte ; son volume est gardé |
| Tsubosaka | Trois arbres plus étroits et décalés | Le kit proposait des arbres nains |

- **Prouvé.** Arbres dans un toit : 0 à Itsukushima, Nagoro, Isaniwa et Tsubosaka. Faces superposées visibles : aucune nouvelle dans les 17 lieux (Gokayama : autour du seul toit modifié ; Tottori : aucun objet changé). Style des visiteurs : 16 lieux identiques objet par objet, sol et barrières compris ; seul Nagoro change. Modèles de la carte : identiques.
- **Coût.** 1 à 3 % de carte graphique en plus par image (six vues, avant l'allègement). Triangles ajoutés de près : Itsukushima 16 000, Nagoro 7 000, Isaniwa 5 000, Tsubosaka 21 000, Dōgo 70 000, Beppu 122 000 (+7 %, le plus lourd).
- **Fausse alerte du kit.** Le grand groupe de faces de Tsubosaka (−35,38 ; 24,7 ; 48,6) est le dessous du socle du Bouddha couché, posé au sol : personne ne peut le voir.
- **Regardés au lot 8, sains.** Assemblages des poutres rouges et retraits verts d'Isaniwa ; conduites et vapeur de Beppu ; tablier du pont de Nagoro.

## Lot 3 : Himeji et Gokayama (fait, 4f888b3)

- **Himeji.** Tuiles rondes en relief au bord des toits proches, dés de pierre sous les piliers, porte ferrée, butées du pont. Le petit toit de la porte est remis dans le bon sens (il était tourné d'un quart de tour et traversait les battants) ; les battants ouverts arrêtent enfin le voyageur.
- **Gokayama.** Chaume par mèches au bord et aux pignons, fenêtres en retrait, rang de pierres au pied. Les fortes pentes sont gardées.
- **Essai refusé.** Le chaume en grosses mèches sur toute la pente ressemblait à des écailles de poisson, surtout sous la neige.
- **Prouvé.** Style des visiteurs : 0 différence dans les deux lieux. Himeji : 21 toits, 0 qui flotte. Faces superposées dans les zones changées : 0. Triangles ajoutés de près : Himeji 75 000, Gokayama 22 000.
- **Reste.** Trois cases de Gokayama où une pierre de socle frôle le pied (37 cm de haut).

## Lot 4 : les dix autres lieux (fait)

| Lieu | Changement ou constat |
|---|---|
| Dōgo, rue d'Isaniwa | Façades refaites travée par travée : claires-voies, vitrines, rideaux de fer, porte et noren, fenêtres dans leur cadre, garde-corps, auvents penchés. Elles étaient deux planches lisses |
| Udo, Motonosumi, Yakushima | Pignons des boutiques : poutres, fenêtre sous son auvent, pierres au pied, bouts des tuiles |
| Motonosumi | Les torii de la ligne : linteau coiffé d'une planche sombre, coins de la traverse, longueurs un peu différentes. Leurs deux pieds descendent déjà 12 cm sous le sol en pente |
| Aogashima | Pierres claires au bord des sentiers et de la route ; les réflecteurs orange luisent la nuit |
| Trente Bouddhas | Pierre plus claire pour les gardiens, le torii et les bouddhas ; une dalle claire sous les gardiens. L'ambiance sombre est gardée |
| Iiyama | Fond bleuté derrière les vagues du dragon, éclats de neige au pied des sculptures |
| Tottori | Gare du bas du télésiège : pied de béton, gouttières, bouts des pannes, cadre de porte |
| Takachiho, Kinkaku-ji | **Rien à changer.** Pied des falaises vu de la barque, pilotis et reflet vus en Élevé et en Économie : sains |

- **Prouvé.** Style des visiteurs : 0 différence dans les lieux touchés. Toits qui flottent : 0 à Dōgo, Udo, Yakushima et Motonosumi. « On marche dans quelque chose » : rien de nouveau dans six lieux sur huit ; à Aogashima un point de deux cases, aux Trente Bouddhas un point d'une case, à regarder.
- **Coût.** Carte graphique de ce PC, écran de téléphone : Dōgo ×1,10 (la place) et ×0,96 (la rue), Isaniwa ×1,01, Udo ×1,02, Himeji ×0,98, Gokayama ×1,09 ; en Économie, 19 à 33 % de moins que la V2 en Élevé. Dōgo était à ×1,13 avant l'allègement.
- **Les onze accès du kit.** Tous rejoués dans leur vrai état avec le nouvel outil `outils/balade/acces.py` : 11 sur 11 atteints. À Tottori, il fallait des mailles de 15 cm pour trouver l'entrée de la cuisine.

## Lot 5 : raccords, surfaces, accès (fait)

- **Nouvel outil `outils/balade/raccords.py`** (style doux, tous les lieux). Il cherche ce que `toits.py` et `arbres-v3.py` ne voient pas : pied de poteau ou coin de socle dans le vide, bout de rampe ou de poutre libre, pan de toit qui ne touche rien, tronc ou branche dans un mur, un toit ou un plancher.
- **Arbres.** Aucun contact entre un arbre et une couverture : dans les dix-sept lieux, aux trois distances. (Tottori et les Trente Bouddhas ont leurs propres arbres, sans le générateur commun : vus à l'œil.) Avec le vent au plus fort (`--vent 0.35` : chaque arbre décalé de 35 cm dans quatre directions), six feuillages effleurent un bord de toit : gardés, c'est le mouvement naturel d'une branche. Les saisons ne changent que les couleurs ou font tomber des feuilles : jamais plus de volume. Aucun tronc dans un mur, un toit ou un plancher. Les arbres qui se touchent entre eux sont laissés : c'est une forêt.
- **Toits.** `toits.py --doux` : 0 toit qui flotte dans les dix-sept lieux. Aucun pan isolé.
- **Pieds et coins.** 23 endroits signalés et regardés de près, sous trois angles chacun : tous posés. Ce qui sonnait à tort : les véhicules sur leurs roues, les pieux dans l'eau, les manches des kimonos, le plancher des passerelles de Beppu.
- **Surfaces superposées.** Quinze lieux entiers et quinze zones de Gokayama et de Tottori. Les grands signaux sont des fenêtres de jour et de nuit, jamais affichées ensemble, ou des dessous cachés. Filmés au ralenti (caméra qui glisse de 3 mm par image, 13 vues) : aucun ne scintille. Corrigés : le liseré des étals d'Iiyama et les bandes des fanions de l'arène (28 et 34 cm²).
- **Tsubosaka, (−35.38, 24.7, 48.6).** Propriétaire : le dessous du socle du grand Bouddha couché. La caméra ne le voit que depuis l'intérieur de la colline. Géométrie laissée.
- **Déplacements.** Accès du kit : 11 sur 11. Bancs de Himeji, Gokayama et Udo : tous utilisables. Caméra : mêmes chiffres que la V2. Rondes de Dōgo, chemins de Himeji et de Nagoro (le trajet vers l'abri et retour sous la pluie) : personne de bloqué.
- **Contacts gardés, avec leur raison.** À Gokayama, trois coins de socle frôlent la semelle à 3 cm : élargir le bloc invisible gênerait plus que ce contact.

## Lot 6 : finition de la V2 (fait)

| Sujet | Changement ou constat |
|---|---|
| Yuki-onna, Iiyama | Elle choisit l'endroit d'où on la voit le mieux, de la tête aux pieds, entre plusieurs places de son chemin : le chapeau et les sculptures ne la cachent plus |
| Kasa-obake, Beppu | Deux bouffées de vapeur, à gauche puis à droite ; il sort entre les deux. Lui aussi choisit une place visible |
| Kappa, Nagoro | **Rien à changer** : une ride sur l'eau le précédait déjà |
| Course | Le buste revient avec un petit ressort au lieu de s'arrêter net : vitesse de rotation la plus forte à l'arrêt 9,7 → 1,6 radian par seconde ; balancement en arrière réduit de moitié. Le sac suit les pas avec un temps de retard |
| Regard | Avant d'agir, le voyageur tourne la tête vers ce que la bulle propose |
| Pétales | Ils tombent sous les arbres qui les perdent, et sous le vent de ces arbres ; taille, prise au vent et tournoiement différents pour chacun. Un sur vingt seulement ailleurs |
| Poème d'Arishima, Tottori | Coupé comme un tanka (5-7-5 puis 7-7), dans les trois langues. En japonais il a sa page à lui : elle n'est jamais vide |
| Rivière de Nagoro | Longs contours blancs déjà rompus au lot 2 |
| Nuit | Itsukushima, Gokayama et Kinkaku-ji vus à 21 h 30 : horizon, torii, lanternes et compagnon lisibles, **rien à changer**. Aogashima : traité au lot 4 |

- **Essai refusé.** Grouper les pétales sans en ajouter laissait les scènes presque vides. Il y en a trois fois plus, mais seulement sous les arbres. Coût : ×1,02 (Élevé) à Nagoro par grand vent.
- **Prouvé.** Les six compagnons sous la rafale et sous la pluie, sans erreur (Fuwa vole). Dix tenues en pleine course et à l'arrêt : rien ne traverse. Pieds : 0,006 m/s de glissement au plus. Une foulée déclenche d'un coup le son, l'empreinte et le rond dans l'eau : c'est le même appel. Recette de la V2 rejouée : traces, flaques, abris, causeries, saisons, neige, vent qui tourne, rencontres, même graine, onglet caché, sans stockage, détail à distance : aucun défaut. Quatre voyages complets joués avec les vraies touches (Iiyama, Dōgo, Isaniwa, Nagoro : tampons, secrets, activités, marchand, navette et pousse-pousse) : aucun défaut. Style des visiteurs : 15 vues sur 15 sans un pixel de différence.
- **Sons.** Nouvel outil `outils/balade/sons_en_jeu.py` : il mesure ce qui sort vraiment. Coupé : silence complet et contexte suspendu. Page cachée : pareil, et le son revient. Un seul contexte et un seul calculateur, même après un changement de lieu. Sous l'averse, 27 à 28 dB sous le maximum dehors, à peine moins sous un toit : le timbre change (la pluie sur le toit), pas le silence. **À l'oreille : pas testé**, je n'entends pas.

## Lot 7 : l'atelier de travelling (fait)

`python outils/video/balade/travelling.py <lieu>` ouvre l'atelier dans une fenêtre à part. Rien n'est ajouté au site : les visiteurs ne peuvent pas le voir.

- **Un plan tout prêt par lieu**, dix-sept en tout (`outils/video/balade/travellings/`) : une entrée, une révélation, une fin stable, en 16:9 et en 9:16. À Dōgo et à Iiyama, le 9:16 a ses propres cadres.
- **Ce que l'atelier sait faire.** Caméra libre et « Capturer ici », annuler et refaire, dupliquer, insérer, voir le premier et le dernier cadre, passer en 9:16, suivre un personnage, vitesse régulière, vérifier le chemin, garder un passage serré voulu. L'heure, la météo, la saison et le vent sont écrits dans le plan. Les anciens plans se lisent toujours.
- **Avis sur le kit.** Le plan de Himeji finissait avec le donjon caché derrière le toit de la porte : refait, on passe sous la porte et le donjon apparaît. Le contrôle du kit ne voyait que les blocs invisibles du jeu, pas les branches : il est remplacé par une mesure de ce qui est vraiment dessiné autour de la caméra.
- **Prouvé.** 34 films (17 lieux, deux formats, 30 images par seconde, 1080p) : aucun saut, aucun changement de finesse. Deux plans d'escalier clignotaient (Tottori, Isaniwa) : ralentis, 2,7 % → 0,35 % et 1,0 % → 0,17 % de points. La fenêtre essayée avec de vrais clics et de vraies touches : 31 gestes sur 31, après deux corrections (le bouton 9:16 bloquait l'atelier ; en vitesse régulière, choisir une clé montrait un autre cadre).
- **Protégé.** Les plans du propriétaire vont dans `plans-travelling/` (jamais dans GitHub, jamais par-dessus un autre). `rushes.py`, `plans.js` et les prises existantes n'ont pas été touchés.
- **À savoir.** Un film se fabrique image par image : sa cadence n'est pas celle du jeu.

**Ombres, suite du lot 1.** Entrer sous un toit, en sortir, courir et tourner lentement, dans six lieux, avant et après : aucune ombre ne saute ; les seuls à-coups sont la caméra qui se rapproche d'un mur, comme en V2. L'ombre des passants ne disparaît plus à 28 m en style doux : la limite est au-delà du bord de la carte d'ombres (39 à 63 m), 2 points d'écart au pire sur 12 vues.

## Lot 8 : dernières retouches, mesures, nettoyage, bilan (fait)

**Retouches.**

- **Beppu.** Les barreaux des façades sont plus larges, plus espacés et plus plats. Un seul panneau faisait l'essentiel du grésillement : 3 609 → 1 dans la vue de la rue (V2 : 67). Vue entière : 5 450 → 2 758 (V2 : 1 173) dans un sens de la rue, 5 098 → 5 518 dans l'autre (V2 : 8 568).
- **Dōgo et rue d'Isaniwa.** Les vides des claires-voies sont plus étroits : 2 544 → 1 963 et 2 460 → 1 630 dans deux vues.
- **Isaniwa.** Le socle des lanternes descend dans le talus au lieu de pendre dans le vide.
- **Tsubosaka.** On ne voit plus le dessous des marches, en dents de scie, sous la bordure du grand escalier.

**Fluidité : simulation, pas un vrai téléphone** (écran de téléphone, processeur divisé par 4, mais la carte graphique de ce PC, bien plus rapide que celle d'un téléphone).

| Ouverture (médiane de 3) | Première visite, V2 → V3 | Retour, V2 → V3 |
|---|---|---|
| Itsukushima | 6,2 → 6,2 s | 4,8 → 4,8 s |
| Himeji | 9,0 → 9,3 s | 7,6 → 7,9 s |
| Isaniwa | 9,2 → 9,1 s | 7,6 → 7,5 s |
| Dōgo | 11,7 → 12,1 s | 10,2 → 10,8 s |
| Nagoro | 12,4 → 13,2 s | 11,0 → 11,4 s |
| Udo | 13,3 → 13,5 s | 12,0 → 12,2 s |
| Gokayama | 13,8 → 14,0 s | 12,9 → 12,6 s |
| Beppu | 14,6 → 15,0 s | 13,2 → 13,3 s |
| Tsubosaka | 17,3 → 17,3 s | 15,6 → 15,9 s |

| Promenade | V2 | V3 |
|---|---|---|
| Marche de 60 s, Élevé, Himeji et Nagoro (3 passages chacun) : images par seconde (médiane), 95e centile | 179 ; 11,1 et 11,3 ms | 179 ; 11,2 et 11,2 ms |
| La même en Économie (plafonnée à 36) | 36 ; 27,9 ms | 36 ; 27,9 ms |
| Travail du processeur par image, Élevé : Himeji, Nagoro | 5,97 et 7,65 ms | 6,67 et 7,76 ms |
| Marche de 20 s dans les 17 lieux : médiane des lieux | 151,5 | 151,5 |
| Pauses de plus de 100 ms, passages qui en ont une | 7 sur 29 | 8 sur 29 |

| Dix minutes sans arrêt (V3 seule) | Images par seconde | 95e / 99e centile | Images de plus de 33 ms | Pauses > 100 ms | Finesse | Mémoire |
|---|---|---|---|---|---|---|
| Himeji | 179 | 11,2 / 16,7 ms | 0,03 % | 3 | inchangée | 36 Mo |
| Tsubosaka | 90 | 16,7 / 22,3 ms | 0,05 % | 2 | inchangée | 40 Mo |
| Yakushima | 90 | 16,8 / 22,3 ms | 0,07 % | 2 | inchangée | 63 Mo |

- **Le prix de la V3.** Sur neuf lieux, l'ouverture s'allonge de 0,8 s au pire (Nagoro), de 0,2 s le plus souvent. En jeu, aucune différence de cadence mesurable ; à Himeji, un peu plus de travail du processeur.
- **Les pauses** viennent surtout du navigateur d'essai : une page presque vide en a autant.
- **Scintillement au départ des 17 lieux, devant et derrière (V2 contre V3)** : pareil dans 13 lieux. Un peu plus à Beppu, à Isaniwa et à Yakushima (bords des tuiles et des chevrons ajoutés là où il y avait des murs nus), un peu plus à Udo.

**Contrôles de fin.** Toits qui flottent : 0 dans les 17 lieux. Arbres dans un toit : 0, aux trois distances. Accès du kit : 11 sur 11. Faces superposées visibles à Beppu, Isaniwa et Dōgo : 0. Ombres du saut et du travelling : 5 positions sur 5. Les 17 plans de caméra : chemin libre, cible visible. Carte graphique et processeur surchargés exprès (`recette_lot3.py O08`) : aucun défaut. Textes, sons, pas, qualité, noms des lieux : sans défaut. Achat complet chez Bunbuku sur téléphone simulé : gardé après rechargement.

**Les visiteurs.** 51 vues sur 51 sans un pixel de différence. 16 lieux identiques objet par objet, sol et barrières compris ; à Nagoro, pas encore ouvert, seule la dalle de l'horloge change. Modèles de la carte : identiques.

**Suppressions : aucune.** Chaque fichier de `site/balade/` est utilisé, chaque fonction partagée aussi. Rien n'a été retiré pour faire semblant de nettoyer.

## Bilan par lieu

| Lieu | Ce qui change | État |
|---|---|---|
| Nagoro | Vieille maison, porche et horloge de l'école, fenêtres, deux cerisiers, rivière | Fait ; 0,8 s de plus à l'ouverture |
| Itsukushima | Pin déplacé, quatre devantures, avant-toits | Fait |
| Beppu | Pierres au pied, chevrons, auvents, barreaux, kasa-obake | Fait ; bords de toits un peu plus vifs |
| Isaniwa | Camphrier, rue refaite, socle des lanternes | Fait |
| Tsubosaka | Trois arbres, dessous de l'escalier | Fait |
| Himeji | Tuiles de rive, ferrures, petit toit de porte remis droit, battants solides | Fait |
| Gokayama | Chaume au bord et aux pignons, fenêtres, pierres | Fait ; trois coins de socle à 3 cm de la semelle |
| Dōgo | Rue refaite travée par travée | Fait |
| Udo, Motonosumi, Yakushima | Pignons des boutiques ; torii de Motonosumi | Fait |
| Aogashima | Bords des sentiers clairs, réflecteurs la nuit | Fait |
| Trente Bouddhas | Pierre plus claire, dalle sous les gardiens | Fait |
| Iiyama | Dragon, éclats de neige, étals, place de Yuki-onna | Fait |
| Tottori | Gare du télésiège, poème | Fait |
| Takachiho, Kinkaku-ji | Rien, à part les ombres et les avant-toits communs | Sains |

**Constats prouvés** : ceux marqués « Prouvé » dans chaque lot, et les tableaux ci-dessus.

**Choix artistiques, à juger par le propriétaire** : les devantures et leurs couleurs, la rue de Dōgo, l'épaisseur des avant-toits, les barreaux larges de Beppu, le chaume par mèches, la pierre claire des Trente Bouddhas, les pétales sous les arbres, les 17 plans de caméra.

**Propositions restantes** (rien n'est fait) :

1. Corriger les ombres du style des visiteurs : même défaut, même remède, mais l'image des visiteurs changerait.
2. Remettre droit le petit toit de la porte de Himeji chez les visiteurs aussi.
3. Raccourcir l'ouverture des lieux lourds, d'abord Tsubosaka (17 s sur le téléphone simulé, déjà avant la V3), puis Beppu et Gokayama.

**Pas testé** : aucun vrai téléphone (ni Android modeste, ni iPhone avec Safari), donc ni batterie, ni chaleur, ni cadence réelle ; les sons à l'oreille.

## Journal

- 24/12/2026 : lots 1 et 2 faits sur la branche `balade-v3`, rien en ligne. Prochaine étape : Himeji et Gokayama, puis les dix autres lieux.
- 24/12/2026 : lots 3 et 4 faits sur la branche `balade-v3`, rien en ligne. Prochaine étape : les intersections et les surfaces (lot 5), puis les finitions de la V2.
- 24/12/2026 : lot 5 fait sur la branche `balade-v3`, rien en ligne. Prochaine étape : les finitions de la V2 (lot 6).
- 24/12/2026 : lot 6 fait sur la branche `balade-v3`, rien en ligne. Prochaine étape : le travelling (lot 7), puis les mesures et le bilan (lot 8).
- 24/12/2026 : lot 7 fait sur la branche `balade-v3`, rien en ligne. Prochaine étape : les mesures de fluidité, le nettoyage et le bilan (lot 8).
- 24/12/2026 : lot 8 fait sur la branche `balade-v3`, rien en ligne : la V3 est terminée côté code. Prochaine étape : l'essai du propriétaire sur son téléphone, puis son feu vert ou ses retouches.
