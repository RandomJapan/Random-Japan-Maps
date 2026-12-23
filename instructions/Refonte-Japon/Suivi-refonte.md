# Refonte graphique de la balade 3D : plan et suivi

Cahier des charges : `Prompt-Opus-Japon.md` (même dossier), les six planches de `Planches/`, les quatre captures de `Originaux/`. Demande du propriétaire du 2026-12-22.
Cette fiche se met à jour à chaque lot : ✅ fini et vérifié · 🟡 fait, à vérifier ou à finir · ⬜ à faire.

**Où l'on est :** les trois étapes sont faites, dans les 17 lieux : personnages et animaux, lumière et décors, mini-carte et réglages d'image. Tout est dans le style « doux », en mode développeur : les visiteurs voient toujours le style d'avant, jusqu'au feu vert du propriétaire (`GRAPHISMES_EN_ESSAI = false`). Reste à faire : l'essai sur de vrais téléphones (§ 5), puis les retouches que le propriétaire demandera.

## 1. Audit de l'existant (2026-12-22)

- **Moteur** : three.js r186, modules ES sans compilation (`site/balade/`), modèles construits par le code (`site/modeles3d.js`, l'atelier), pas de fichier de modèle à télécharger. Deux styles : « encre » (visiteurs, trait noir) et « doux » (mode développeur). La refonte fait évoluer « doux » : ni moteur neuf, ni sauvegarde, identifiant, quête ou commande changés.
- **Déplacement** : marche 3,4 m/s, course 6,6 m/s ; clavier, joystick au pouce, caméra libre ; collisions par volumes simples, indépendantes du décor.
- **17 lieux, 434 habitants, 1 039 choses à faire.** Le plus lourd : Tsubosaka-dera (1,19 million de triangles de décor, 39 habitants).

| Lieu | Habitants | Choses à faire | Animaux | Décor (M triangles) |
| --- | --- | --- | --- | --- |
| itsukushima | 20 | 38 | 5 | 0,16 |
| aogashima | 9 | 41 | 15 | 0,25 |
| gokayama | 21 | 56 | 21 | 0,74 |
| himeji | 19 | 59 | 6 | 0,32 |
| takachiho | 26 | 74 | 14 | 0,91 |
| kinkakuji | 19 | 58 | 10 | 0,72 |
| beppu | 23 | 69 | 11 | 0,75 |
| motonosumi | 15 | 42 | 10 | 0,33 |
| sanjubutsu | 12 | 46 | 5 | 0,38 |
| udo | 27 | 64 | 12 | 0,50 |
| yakushima | 33 | 85 | 16 | 0,66 |
| tottori | 41 | 64 | 5 | 0,61 |
| tsubosaka | 39 | 99 | 12 | 1,19 |
| iiyama | 54 | 72 | 0 | 0,19 |
| dogo | 42 | 72 | 3 | 0,78 |
| isaniwa | 16 | 41 | 3 | 0,52 |
| nagoro (scène pilote) | 15 | 59 | 12 | 0,72 |

**Ce qui manquait par rapport aux planches** : des membres raides, des pieds qui glissent, une frange plate et des yeux en disque ; des actions sans geste ; des ombres grises au lieu de bleu-violet ; des cerisiers en gros polygones, un bitume uni ; pas de mini-carte ; une qualité automatique qui ne joue que sur le nombre de pixels.

## 2. Plan

**Étape 1. Personnages et animaux**
- ✅ Outils de mesure et de capture reproductibles (`outils/balade/refonte.py`, `parcours.py`, `inventaire.py`), captures et mesures « avant »
- ✅ L'héroïne et le garçon : formes, visage, coiffures, attaches des chapeaux, sacs, objets tenus
- ✅ Marche et course : pied posé qui ne glisse pas, élan, freinage, virages, même mouvement à 30, 60 et 120 images par seconde
- ✅ Les 434 habitants : mêmes formes douces, un seul maillage chacun, vie au repos (clignements, regards, poses décalées)
- ✅ Un geste par action (tableau plus bas)
- ✅ Kon : forme, pas, trot, galop, assis, joie
- ✅ L'objet ramassé se voit dans la main (Himeji, Itsukushima, Motonosumi, Sanjubutsu ; la coupe d'Isaniwa)
- ✅ Pon, Chapu, Gao, Fuwa, Saya : formes, allures, accessoires (bandana, chapeau, grelot), assis et debout
- ✅ Bunbuku, les daims, les animaux du décor (`animaux.js` : chats, chiens, hérons, coqs, grenouille, grive, lézard…)
- ✅ Les tenues : toutes les pièces, sur les deux héros, à l'arrêt et en course ; la robe et le kimono se plient aux genoux, assis, en barque et à dos de chameau
- ✅ Les poses des habitants : assis, à genoux, balai tenu à deux mains (la paille au sol), rames tenues, pêche, danse, peinture, taille des pins
- ✅ Les épouvantails de Nagoro (dont le facteur : casquette bouffante, veste croisée, sacoche jaune), en deux niveaux de détail : fins à moins de 11 m, cinq fois plus légers au loin (`atelier.niveau`, qui servira aussi aux arbres)
- ✅ Assis, à dos de chameau, en barque, sur la planche de sable, dans la bouée de neige, au shamisen : vus ; changer de lieu au milieu d'un geste : l'autre lieu s'ouvre normalement

**Étape 2. Lieux et lumière**
- ✅ Lumière commune : ombres bleu-violet, soleil chaud, trois tons sur les feuillages, contour fin autour des personnages et des animaux seulement
- ✅ Arêtes adoucies des poteaux, marches, bancs, ponts, pierres et avant-toits (`ARETES_GLSL`), sans un triangle de plus
- ✅ Végétation : touffes en grappes, fleurs en bouquets, troncs évasés, ombre ajourée (taches de lumière au sol), trois niveaux de détail
- ✅ Village (pilote, Nagoro) : cerisiers en bouquets, rivière turquoise et son écume, étoiles rares sur l'eau, pétales
- ✅ Neige (Iiyama) : ombres lavande, neige jamais tout à fait blanche ; traces de pas et flocons, déjà là
- ✅ Dunes (Tottori) : vagues de sable à crête claire, dans le sens du vent du lieu, effacées au loin
- ✅ Sources (Beppu, sauna d'Aogashima) : vapeur moitié moins épaisse, les panneaux restent lisibles ; roches au dessus clair
- ✅ Les autres lieux : la même lumière et les mêmes matières, chacun sa palette d'avant (tableau § 2 bis)
- ✅ Ciel : une bande de cumulus peinte une seule fois au chargement
- ✅ Nagoro, surfaces confondues : corrigées à la source (planches, pierres des murets, porte bleue) ; il reste des points de quelques cm², dont un sur le barrage au loin (1,5 dm²)
- ✅ Collisions : des courses au hasard à 30 images par seconde dans les 17 lieux (§ 4)

**Étape 3. Mini-carte et téléphone**
- ✅ Mini-carte en bas à droite, toute la partie du lieu où l'on est, nord en haut, flèche ; agrandissement, légende, fermeture ; portrait, paysage, ordinateur
- ✅ Réglages Économie, Équilibré, Élevé et mode automatique (il ne fait que descendre pendant une visite : pas d'oscillation)
- ✅ Mémoire stable après des changements de saison, de nuit, d'orientation ; retour après une absence
- ⬜ Essai sur un vrai téléphone Android, un iPhone, une tablette, un ordinateur à puce intégrée (§ 5)

## 2 bis. Lieux traités

« Vu » : ouvert dans le nouveau style et regardé en photo, sans erreur dans la console. « Réglé » : quelque chose a été fait pour ce lieu en plus du style commun.

| Lieu | Vu | Réglé pour lui | Mini-carte alignée | Courses au hasard à 30 images/s |
| --- | --- | --- | --- | --- |
| itsukushima | ✅ | étoiles sur la mer | ✅ | ✅ |
| aogashima | ✅ | vapeur du sauna, nuages | ✅ | ✅ |
| gokayama | ✅ | nuages | ✅ | ✅ |
| himeji | ✅ | nuages | ✅ | ✅ |
| takachiho | ✅ | — | ✅ | ✅ |
| kinkakuji | ✅ | — | ✅ | ✅ |
| beppu | ✅ | vapeur | ✅ | ✅ |
| motonosumi | ✅ | — | ✅ | ✅ |
| sanjubutsu | ✅ | — | ✅ | ✅ |
| udo | ✅ | — | ✅ | ✅ |
| yakushima | ✅ | — | ✅ | ✅ |
| tottori | ✅ | vagues de sable | ✅ | ✅ |
| tsubosaka | ✅ | — | ✅ | ✅ |
| iiyama | ✅ | neige | ✅ | ✅ |
| dogo | ✅ | — | ✅ | ✅ |
| isaniwa | ✅ | — | ✅ | ✅ |
| nagoro | ✅ | lieu pilote : rivière, cerisiers, murets | ✅ | ✅ |

## 3. Action → geste

L'effet a lieu une seule fois, au moment indiqué ; appuyer plusieurs fois n'y change rien. Un geste fini ou dépassé (2,5 s) rend toujours la main. Le code : `site/balade/postures.js` (`GESTES`, `GESTE_DU_VERBE`, `GESTE_PRECIS`), `commencerGeste` dans `balade.js`.

| Action | Geste | Moment de l'effet | Ce qui l'annule |
| --- | --- | --- | --- |
| parler | se tourne vers la personne, un salut de la tête, les mains jointes, une main qui s'ouvre ; l'habitant se tourne aussi | tout de suite (la phrase) | la fin du dialogue |
| regarder, attendre, entrer | se tourne, les mains dans le dos, la tête levée ou baissée vers la chose | tout de suite | marcher |
| lire | penché vers le panneau, les mains sur les cuisses | tout de suite | la fin de la lecture |
| écouter | une main derrière l'oreille, la tête penchée | tout de suite | la fin de la scène |
| ramasser | s'approche, regarde, plie les genoux, saisit, se relève, montre l'objet | la main saisit (0,62 s) | rien avant la prise |
| prendre, goûter | des deux mains, puis contre soi | la main prend (0,55 s) | un autre geste |
| toucher, tourner, tirer, acheter | la main s'avance, se pose, revient | la main se pose (0,42 s) | un autre geste |
| tamponner | le tampon levé, puis pressé sur la table | le tampon appuie (0,62 s) | un autre geste |
| caresser | s'approche, accroupi ou penché, la main va et vient | la main touche (0,4 s) | marcher |
| prier | deux saluts, deux battements de mains, un salut | 2,2 s | la fin de la scène |
| lancer | le bras part en arrière, puis fouette | la main s'ouvre (0,4 s) | un autre geste |
| offrir, poser | s'incline, pose des deux mains | 0,62 s | un autre geste |
| creuser | accroupi, les mains grattent | 0,4 s, puis en boucle | la fin de la scène |
| sonner | attrape la corde, tire, pousse | 0,72 s | un autre geste |
| chauffer, laver | les mains vers le feu ; sous l'eau | 0,4 s ; 0,5 s | la fin de la scène |
| appeler | les mains en porte-voix | 0,55 s | un autre geste |
| s'asseoir | glisse jusqu'au siège, le bassin posé dessus | 0,36 s | se lever |

(« Creuser », « offrir » et « coucou », que les lieux demandent parfois, deviennent le geste du verbe : ramasser, prendre, lancer, sonner… : `GESTE_PRECIS`.)

## 4. Vérifications faites

| Quoi | Comment | Résultat |
| --- | --- | --- |
| Pieds de l'héroïne | 0,8 à 6,6 m/s à 30, 60, 120 images/s | au plus 0,006 m/s de glisse, jamais sous le sol |
| Pattes de Kon, Pon, Chapu, Gao, Saya | 0,4 à 6,6 m/s à 30, 60, 120 images/s | aucune glisse, jamais sous le sol |
| Actions déclenchées deux fois | 7 actions, trois appuis de suite ; 2 d'entre elles en marchant pendant le geste | chacune a lieu une fois, le joueur reprend la main |
| Ouverture des 17 lieux | `?demo`, style doux | tous s'ouvrent, sans erreur après correction d'Udo et de Beppu |
| Style des visiteurs | `identique.py` : le dernier commit et les nouveaux fichiers, 42 vues de jour des 14 lieux publics | 0 pixel différent |
| Changer de lieu pendant un geste | quitter Himeji en ramassant, avant puis après la prise | l'autre lieu s'ouvre normalement, aucun geste ni objet resté en suspens |
| Attitudes | l'héroïne dans 20 attitudes, en yukata, en barque, à dos de chameau, sur la planche, dans la bouée, au shamisen | vues en photo, corrigées |
| Objet ramassé | les quatre prises vues en photo | un défaut trouvé et corrigé : l'héroïne marchait vers un mauvais point avant de se baisser |
| Parler à son compagnon | l'aborder de face, de côté, en courant, dans les deux styles | un vieux défaut corrigé : il traversait les jambes de l'héroïne ; il reste maintenant à sa place, tourné vers elle, à 50 cm au moins |
| Ouverture des 17 lieux, étapes 2 et 3 | `tous.py --dev` | tous s'ouvrent, aucune erreur, les tableaux de Sumi tous trouvés |
| Style des visiteurs, étapes 2 et 3 | `identique.py`, 51 vues de jour et 9 de nuit | 47 vues de jour et les 9 de nuit : 0 pixel ; 4 vues : 4 à 7 pixels, écart de 1 ou 2 sur 255, invisible |
| Traverser les murs à 30 images/s | 120 courses au hasard par lieu, en diagonale, contre murs, rampes, escaliers (200 à Nagoro et Himeji) | 0 mur traversé ; deux vraies « sorties » à Yakushima, au bout d'une rambarde de pont, d'où l'on revient à pied (déjà là avant) ; deux images sur 9 000 sous le sol à Itsukushima et autant à Udo, un instant |
| Caméra et bâtiments | `camera.py`, 100 courses au hasard dans dix lieux | 0 à 1,4 % des images dans un mur, seulement dos collé contre lui : le mur se perce, le voyageur reste visible (comme avant ; la faire monter au-dessus a été essayé et retiré : on ne voyait plus que le chapeau) |
| Mini-carte | décaler la carte sur les chemins du jeu, 17 lieux ; portrait, paysage, ordinateur | aucun décalage ne tombe mieux que zéro ; ouvrir le plan arrête le monde, rien n'y répond |
| Mémoire | ouvrir et fermer le plan 12 fois, 12 changements de saison, une nuit, tourner le téléphone 20 fois ; Nagoro et Tsubosaka | stable (+2 Mo de mémoire JavaScript au plus) ; changer de lieu recharge la page : rien ne s'accumule |
| Retour après une absence | onglet caché 1,5 s puis revenu, en marchant | les touches sont lâchées, il s'arrête, puis remarche ; une longue pause ne le fait jamais sauter (un pas de jeu : 50 ms au plus) |
| Surfaces confondues, Nagoro | `coplanaires.py --visible` | les six endroits connus corrigés ; restent des points de moins de 45 cm², et 1,5 dm² sur le barrage, au loin |
| Mémoire du décor (Mo) | avant la refonte / maintenant | Nagoro 262 / 131 ; Tsubosaka 259 / 192 |
| Chargement (processeur ÷ 4) | avant la refonte / maintenant | Nagoro 15,5 / 12,9 à 16 s ; Tsubosaka 19,4 / 18,1 à 20 s ; Gokayama 14,4 / 15,0 s : à peu près inchangé |
| Travail de la carte graphique par image, écran de téléphone, profil Élevé puis Économie (avant = étape 1) | `cout_image.py` | Nagoro × 1,02 puis × 0,62 ; Tsubosaka × 0,97 puis × 0,59 ; Takachiho × 0,98 puis × 0,68 ; Gokayama × 0,93 puis × 0,75 ; Kinkaku-ji × 1,19 puis × 0,70 ; Aogashima × 1,28 puis × 0,89 ; la neige × 0,74 puis × 0,60 |
| Triangles par image, Nagoro | l'écran d'un téléphone, au départ | 0,88 million avant, 0,95 après ; appels de dessin : 237 avant, 181 après |

## 5. Mesures

Le même trajet à chaque fois (`parcours.py` : 60 s, environ 297 m, course, caméra qui tourne), trois passages, après échauffement.

<!-- MESURES -->
« Avant / après » se compare dans une même ligne seulement : les deux séries n'ont pas été faites le même jour ni avec le même navigateur ouvert. Trois passages, donc trois valeurs.

| Appareil et navigateur | Lieu et trajet | Profil et résolution | FPS médians avant / après | Temps par image p95 avant / après | Chutes et anomalies | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| PC du propriétaire (i5-14600KF, RX 7900 GRE), Edge sans fenêtre, écran de téléphone, processeur ÷ 4 | Nagoro, 295 m · étapes 2 et 3 | Automatique, 390 × 844 × 1,6 | 179, 179, 179 / 179, 179, 179 | 11,1, 5,7, 5,7 ms / 11,2, 5,8, 11,1 ms | pire image 33 ms / 39 ms ; processeur 5,1 ms par image / 6,0 ms (+ 18 %) | tenu sur ce PC |
| le même | Tsubosaka-dera, 297 m · étapes 2 et 3 | Automatique, 390 × 844 × 1,6 | 152, 152, 152 / 152, 149, 152 | 13,2, 7,2, 7,3 ms / 12,9, 13,0, 7,6 ms | pire image 337 ms / 40 ms ; processeur 6,7 ms / 6,8 ms | tenu sur ce PC |
| le même | Nagoro, 296 m · étape 1 | 390 × 844 × 1,6 | 92, 90, 91 / 90, 90, 179 | 16,7, 16,7, 16,7 ms / 16,7, 16,7, 16,6 ms | pire image 28 ms / 28 ms | tenu sur ce PC |
| le même | Tsubosaka-dera, 296 m · étape 1 | 390 × 844 × 1,6 | 90, 179, 91 / 91, 91, 179 | 16,7, 11,2, 11,2 ms / 11,2, 11,2, 11,2 ms | pire image 61 ms / 28 ms | tenu sur ce PC |
| Téléphone Android modeste, Chrome | — | — | non testée | non testée | — | à faire |
| iPhone, Safari | — | — | non testée | non testée | — | à faire |
| Tablette | — | — | non testée | non testée | — | à faire |
| Ordinateur à puce graphique intégrée | — | — | non testée | non testée | — | à faire |

Ces mesures disent que la refonte n'alourdit presque pas le travail du processeur. Elles ne prouvent pas les 30 images par seconde sur un téléphone modeste : la carte graphique de ce PC est des dizaines de fois plus puissante que la sienne. C'est pour ce doute-là que le mode automatique et le profil Économie existent. La session continue de dix minutes sur un téléphone (chauffe) est aussi à faire.
<!-- /MESURES -->

**Comment tester un vrai téléphone** : ouvrir la balade en mode développeur, aller à Nagoro puis à Tsubosaka-dera, courir une minute en tournant la caméra ; noter le modèle, le navigateur, et si l'image saccade ou si le téléphone chauffe au bout de dix minutes.

## 6. Journal

- 2026-12-22 · audit, inventaire et mesures de départ ; héros, habitants, gestes et Kon refaits dans le style doux. Prochaine étape : les cinq autres compagnons, Bunbuku et les animaux du décor, puis la lumière du village pilote.
- 2026-12-22 (soir) · étape 1 finie : les six compagnons, Bunbuku, les animaux, les épouvantails, les tenues, les poses ; deux défauts anciens corrigés (le point où l'on se baisse, le compagnon qui traversait les jambes). Prochaine étape : la lumière et les arbres de Nagoro.
- 2026-12-22 (nuit) · étapes 2 et 3 finies dans les 17 lieux, en mode développeur : lumière, arbres, eau, neige, sable, vapeur, ciel, arêtes adoucies, mini-carte, réglages d'image ; mémoire du décor divisée par deux au village. Prochaine étape : l'essai du propriétaire sur son téléphone (§ 5), ses retouches, puis son feu vert pour les visiteurs.
- 2026-12-23 · la V2 « Un Japon vivant » a son propre suivi, `instructions/Monde-vivant-V2/Suivi-V2.md` : lots 1 et 2 finis (heure, météo, abris, rencontres, dans les 17 lieux), en mode développeur. Prochaine étape : le lot 3, la fluidité.
- 2026-12-23 (soir) · lot 3 fini : ouverture des lieux plus rapide pour tous, finesse de l'image qui suit l'appareil, Économie. Prochaine étape : l'essai du propriétaire sur son téléphone.
