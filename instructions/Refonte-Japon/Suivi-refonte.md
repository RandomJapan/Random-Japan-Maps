# Refonte graphique de la balade 3D : plan et suivi

Cahier des charges : `Prompt-Opus-Japon.md` (même dossier), les six planches de `Planches/`, les quatre captures de `Originaux/`. Demande du propriétaire du 2026-12-22.
Cette fiche se met à jour à chaque lot : ✅ fini et vérifié · 🟡 fait, à vérifier ou à finir · ⬜ à faire.

**Où l'on est :** étape 1 (personnages et animaux) finie : les héros, leurs tenues, les habitants, les six compagnons, Bunbuku, les animaux du décor et les épouvantails de Nagoro. L'étape 2 (lieux et lumière) commence par le village de Nagoro. Tout est dans le style « doux », en mode développeur : les visiteurs voient toujours le style d'avant, jusqu'au feu vert du propriétaire (`GRAPHISMES_EN_ESSAI = false`).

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
- ⬜ Lumière commune : ombres bleu-violet, soleil chaud, contours fins sur les silhouettes importantes
- ⬜ Village (pilote, Nagoro) : cerisiers en bouquets, taches de lumière sous les arbres, rivière turquoise, pont repérable, pétales
- ⬜ Neige (Iiyama) · ⬜ Dunes (Tottori) · ⬜ Sources (Beppu) · ⬜ les treize autres, chacun sa palette et un ou deux effets
- ⬜ Nagoro, surfaces confondues qui existaient déjà : porte bleue de l'école et gradins (17,5 ; 19,4), bois des deux abribus (−20,7 ; −68,4) et (−20 ; −74,6), petits points (−2 ; −44,3), (−0,8 ; −43,8), (77,5 ; 64,1)
- ⬜ Chevauchements, objets flottants, surfaces qui clignotent, collisions (diagonales, murs fins, escaliers, ponts, pentes, à 30 images par seconde)

**Étape 3. Mini-carte et téléphone**
- ⬜ Mini-carte en bas à droite, tout le lieu, nord en haut, flèche ; agrandissement, légende, fermeture ; portrait et paysage
- ⬜ Réglages Économie, Équilibré, Élevé et mode automatique sans oscillation
- ⬜ Mémoire après plusieurs lieux, retour d'arrière-plan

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
| Triangles par image, Nagoro | l'écran d'un téléphone, au départ | 0,88 million avant, 0,95 après ; appels de dessin : 237 avant, 181 après |

## 5. Mesures

Le même trajet à chaque fois (`parcours.py` : 60 s, environ 297 m, course, caméra qui tourne), trois passages, après échauffement.

<!-- MESURES -->(mesures d'après en cours)<!-- /MESURES -->

**Comment tester un vrai téléphone** : ouvrir la balade en mode développeur, aller à Nagoro puis à Tsubosaka-dera, courir une minute en tournant la caméra ; noter le modèle, le navigateur, et si l'image saccade ou si le téléphone chauffe au bout de dix minutes.

## 6. Journal

- 2026-12-22 · audit, inventaire et mesures de départ ; héros, habitants, gestes et Kon refaits dans le style doux. Prochaine étape : les cinq autres compagnons, Bunbuku et les animaux du décor, puis la lumière du village pilote.
- 2026-12-22 (soir) · étape 1 finie : les six compagnons, Bunbuku, les animaux, les épouvantails, les tenues, les poses ; deux défauts anciens corrigés (le point où l'on se baisse, le compagnon qui traversait les jambes). Prochaine étape : la lumière et les arbres de Nagoro.
