# Balade V3.1 : suivi

Demande du propriétaire du 24/12/2026 : « Je veux pouvoir commencer à marcher plus vite, conserver la qualité de la maquette japonaise et obtenir des ombres propres, y compris dans le style des visiteurs. » Consigne : `Prompt-Opus-V3.1.md`. Le bilan de la V3 est à part : `Suivi-V3.md`.

La V3.1 reste en essai : branche locale `balade-v3.1`, issue de la fin de la V3 (`f5f990a`). Rien en ligne, rien envoyé, rien fusionné, aucun indicateur changé, style doux toujours réservé au mode développeur.

Toutes les mesures viennent du PC du propriétaire, ou d'un téléphone simulé sur ce PC. **Aucun vrai téléphone n'a été essayé : les 30 images par seconde sur téléphone ne sont pas vérifiées.**

## En bref

- **On marche environ deux fois plus tôt** à la première visite des lieux lourds : Tsubosaka passe de 19,3 à 9,2 s, Beppu de 17,3 à 8,4 s (téléphone simulé). **Quatre à six fois plus tôt au retour.** Rien n'est repoussé après le premier pas.
- **Les objectifs.** Retour en 2 s : atteint dans quatre lieux prioritaires sur cinq. Première promenade en 3 s : **pas atteint**, 5,4 à 9,2 s (4,2 à 5,9 s chez les visiteurs).
- **Les ombres des visiteurs sont corrigées** : les fausses ombres passent de 9,5 à 0,7 % de l'image sur un écran de téléphone. Le petit toit de Himeji est remis à l'endroit.
- **Le grésillement du style doux baisse nettement** à Beppu, Udo et Yakushima. Isaniwa n'est réglé qu'en Économie. Depuis le 25/12, les façades gardent leurs barreaux de loin (lot 7).
- **Le prix** : 1 à 4 % de carte graphique en plus dans le style doux, presque rien chez les visiteurs, et plus de mémoire pour la page pendant l'ouverture chez les visiteurs.
- **Pas vérifié** : les 30 images par seconde sur un vrai téléphone, et l'iPhone.
- **Mon avis** : bon pour la mise en ligne après ton essai sur téléphone, style doux toujours en mode développeur.

## Lot 1 : repartir de la bonne version (fait)

- La fin de la V3 était bien là : lot 8, `f5f990a`, copie de travail propre. La branche `balade-v3.1` en part. Aucun des trois anciens correctifs du kit n'a été réappliqué.
- Les deux corrections du style des visiteurs sont chacune seules dans leur enregistrement, pour être jugées ou retirées à part : les ombres (`8318670`), le petit toit de Himeji (`b57f985`).

## Lot 2 : commencer à marcher plus vite (fait)

**Ce qui prenait le temps.** Au retour à Tsubosaka, presque rien ne se télécharge, et pourtant il fallait encore 16 s : le jeu refabriquait tout le décor à chaque entrée, sur le même fil que le reste, écran figé.

**Ce qui a été fait.** Trois ouvriers (des programmes à côté de la page) fabriquent le décor pendant que la page prépare le reste. Le décor fini est gardé sur l'appareil, pour les trois derniers lieux visités, et relu à la visite suivante.

**Rien ne surgit, on ne traverse rien.** L'écran ne s'ouvre que sur un lieu complet. Les barrières sont calculées par la page elle-même, avant le premier pas. J'ai écarté l'idée d'ouvrir plus tôt sur un décor à moitié posé : il aurait fallu montrer des bâtiments qui apparaissent.

### Avant et après

Téléphone simulé (processeur divisé par 4, ouvriers ralentis aussi, 9 Mbit/s, 85 ms), trois passages par version, V3 et V3.1 à tour de rôle. Le chronomètre part du choix du lieu et s'arrête au premier pas visible à l'écran. Médiane, et entre parenthèses les extrêmes.

| Lieu | première visite, V3 | V3.1 | retour, V3 | V3.1 | A → B → A, V3 | V3.1 |
|---|---:|---:|---:|---:|---:|---:|
| Tsubosaka | 19,3 (18,9–20,2) s | **9,2 (9,2–9,3) s** | 15,6 (15,2–16,5) s | **2,6 (2,5–2,7) s** | 14,7 (14,7–14,9) s | **1,8 (1,8–1,8) s** |
| Beppu | 17,3 (16,5–17,5) s | **8,4 (8,4–8,5) s** | 13,6 (13,5–13,7) s | **3,3 (3,3–3,3) s** | 12,7 (12,2–12,9) s | **2,4 (2,4–2,4) s** |
| Gokayama | 16,6 (16,4–17,1) s | **8,2 (8,1–8,2) s** | 13,0 (12,7–13,8) s | **2,8 (2,7–2,9) s** | 11,7 (11,5–12,3) s | **1,8 (1,8–1,9) s** |
| Nagoro | 14,8 (14,7–15,4) s | **7,8 (7,7–7,9) s** | 11,2 (11,2–11,7) s | **2,3 (2,2–2,4) s** | 10,7 (10,1–11,1) s | **1,5 (1,5–1,6) s** |
| Itsukushima | 8,3 (8,1–8,4) s | **5,4 (5,4–5,5) s** | 4,8 (4,8–5,1) s | **1,7 (1,7–1,7) s** | 4,2 (4,1–4,2) s | **1,1 (1,1–1,2) s** |

« Retour » : le même lieu rouvert juste après. « A → B → A » : le lieu, un autre lieu, puis de nouveau le premier.

**Style des visiteurs :**

| Lieu | première visite, V3 | V3.1 | retour, V3 | V3.1 |
|---|---:|---:|---:|---:|
| Tsubosaka | 11,4 (11,2–11,8) s | **5,8 (5,7–5,8) s** | 9,1 (8,4–9,2) s | **2,2 (2,1–2,2) s** |
| Beppu | 11,4 (11,3–11,7) s | **5,9 (5,8–5,9) s** | 8,6 (8,5–8,9) s | **2,5 (2,4–2,6) s** |
| Gokayama | 11,3 (10,8–11,3) s | **5,8 (5,7–5,9) s** | 8,1 (8,1–8,4) s | **2,3 (2,3–2,4) s** |
| Itsukushima | 4,9 (4,9–5,0) s | **4,2 (4,2–4,2) s** | 2,3 (2,3–2,4) s | **1,4 (1,4–1,4) s** |

(Nagoro n’est pas ouvert aux visiteurs.)

**La mesure historique** (tout le lieu prêt, quatre images dessinées, comme dans le bilan V3) :

| Lieu | première visite, V3 | V3.1 | retour, V3 | V3.1 |
|---|---:|---:|---:|---:|
| Tsubosaka | 19,2 (18,8–20,0) s | **9,0 (9,0–9,1) s** | 15,5 (15,0–16,4) s | **2,4 (2,4–2,6) s** |
| Beppu | 17,1 (16,3–17,3) s | **8,3 (8,3–8,3) s** | 13,5 (13,4–13,5) s | **3,2 (3,2–3,2) s** |
| Gokayama | 16,5 (16,3–16,9) s | **8,0 (8,0–8,1) s** | 12,9 (12,6–13,7) s | **2,7 (2,6–2,8) s** |
| Nagoro | 14,6 (14,5–15,3) s | **7,7 (7,6–7,7) s** | 11,1 (11,1–11,6) s | **2,2 (2,1–2,2) s** |
| Itsukushima | 8,1 (7,9–8,2) s | **5,3 (5,3–5,3) s** | 4,7 (4,7–4,9) s | **1,6 (1,5–1,6) s** |

Les chiffres de la V3 sont ici plus hauts que dans son bilan (17,3 et 15,9 s à Tsubosaka). Rejouée de la même façon qu'alors (trois passages dans le même navigateur), la V3 redonne bien 17,3 et 16,1 s. Ici, chaque passage part d'un navigateur neuf, comme chez quelqu'un qui arrive : la carte graphique n'a rien gardé non plus. Les deux versions sont traitées pareil.

**Les dix secondes après le premier pas :**

| Lieu | Version | Plus longue pause (pire) | Pauses de plus de 100 ms | 95e centile |
|---|---|---:|---:|---:|
| Tsubosaka | V3 | 66 ms (75) | 0 sur 9 essais | 13,5 ms |
| Tsubosaka | V3.1 | 68 ms (74) | 0 sur 9 essais | 13,4 ms |
| Beppu | V3 | 68 ms (93) | 0 sur 9 essais | 13,2 ms |
| Beppu | V3.1 | 67 ms (73) | 0 sur 9 essais | 7,5 ms |
| Gokayama | V3 | 67 ms (74) | 0 sur 9 essais | 7,3 ms |
| Gokayama | V3.1 | 69 ms (76) | 0 sur 9 essais | 7,2 ms |
| Nagoro | V3 | 67 ms (75) | 0 sur 9 essais | 7,2 ms |
| Nagoro | V3.1 | 60 ms (74) | 0 sur 9 essais | 7,2 ms |
| Itsukushima | V3 | 67 ms (72) | 0 sur 9 essais | 7,4 ms |
| Itsukushima | V3.1 | 66 ms (74) | 0 sur 9 essais | 7,3 ms |

Même chose dans le style des visiteurs : aucune pause de plus de 100 ms, dans les deux versions. Le travail n'a donc pas été repoussé après le premier pas.

### Les objectifs

| Jalon | Cible | Atteint | |
|---|---:|---|---|
| Première promenade | 3 s | 5,4 à 9,2 s (visiteurs : 4,2 à 5,9 s) | **Pas atteinte** |
| Décor essentiel | 5 s | Le même moment : le lieu s'ouvre complet | **Pas atteinte**, sauf chez les visiteurs à Itsukushima |
| Retour dans un lieu déjà visité (A → B → A) | 2 s | 1,1 à 1,8 s ; Beppu : 2,4 s | **Atteinte** dans quatre lieux sur cinq |

Pour la première visite, ce qui reste est surtout incompressible sans changer le jeu : télécharger le code, préparer les programmes de la carte graphique, attendre que le décor soit fabriqué. Descendre à 3 s demanderait soit d'ouvrir sur un décor incomplet, soit d'alléger les lieux : à décider pour la V4.

### Où passe le temps à la première visite (Tsubosaka, V3.1)

| Étape | V3 | V3.1 |
|---|---:|---:|
| Code téléchargé et lu | 1,5 s | 1,6 s |
| Matières et textures | 0,55 s | 0,6 s |
| Murs, scènes, modèles du lieu | 5,9 s | 0,7 s (les modèles : chez les ouvriers) |
| Habitants, voyageurs, habits | 5,1 s | 0,3 s (les corps : chez les ouvriers) |
| Programmes de la carte graphique préparés d'avance | – | 1,7 s |
| Attente des ouvriers | – | 2,2 s |
| Sol, herbe, cartes d'ombres et d'arbres, enseignes | 2,9 s | 1,1 s |
| Abris, saison, mini-carte, ciel, oiseaux | 1,0 s | 0,4 s |
| Premières images | 2,3 s | 0,35 s |
| **Total** | **19,2 s** | **9,0 s** |

Les étapes se suivent sur le fil de la page ; le travail des ouvriers, qui se chevauche avec elles, n'est compté que par l'attente qu'il cause. Au retour (A → B → A), le total tombe à 1,7 s : le décor relu, l'ouvrier ne fait plus attendre.

### Gardé, écarté

| Idée | Avis |
|---|---|
| Fabriquer le décor à côté du jeu, et le garder pour le retour | Gardé : c'est l'essentiel du gain |
| Répartir le travail entre ouvriers selon son poids réel | Gardé : 1 s de moins à Tsubosaka |
| Ne plus fabriquer deux fois ce que l'ouvrier fait déjà | Gardé : 1 s |
| Préparer les programmes de la carte graphique derrière l'écran de chargement | Gardé : 0,3 à 1 s |
| Marcher avant que le décor lointain soit là | Écarté : des bâtiments surgiraient, et la consigne l'interdit |
| Livrer des modèles 3D déjà calculés en fichiers | Écarté : des dizaines de mégaoctets à télécharger, plus lent sur un réseau mobile |
| Garder la page entière en mémoire en changeant de lieu | Écarté : le navigateur le refuse souvent avec une carte graphique en cours d'usage |
| Compresser le décor gardé | Écarté : le temps de décompresser mange le gain |
| Un ou deux ouvriers au lieu de trois, pour la mémoire | Écarté : la page n'y gagne presque rien, et le total du navigateur monte |

### Si quelque chose se passe mal

Treize pannes jouées, treize ouvertures complètes : pas d'ouvrier du tout, un ouvrier qui casse, qui se tait, une livraison qui ne correspond pas, une réserve illisible, pleine ou muette, un onglet tué en plein chargement… Dans tous les cas la page refait le décor elle-même, comme avant. Le pire : un ouvrier qui se tait sans prévenir, 24 s.

Dans l'heure qui suit une mise en ligne, rien n'est gardé : le navigateur pourrait mélanger d'anciens et de nouveaux fichiers.

### Mémoire

**Dix allers-retours** entre Itsukushima et Tsubosaka (style doux, V3 et V3.1) :

| | V3 | V3.1 |
|---|---:|---:|
| Mémoire de la page, 1er → 10e aller-retour | 737 → 1 195 Mo | 749 → 1 082 Mo |
| Mémoire de la carte graphique | 856 → 893 Mo | 865 → 893 Mo |
| Autres programmes du navigateur | 95 Mo | 205 Mo |
| Gardé sur le disque | 0 | 89 Mo |

Rien ne s'accumule. La réserve garde trois lieux au plus, le plus ancien laisse sa place, et rien n'est gardé si l'appareil est presque plein. Aucun lieu n'est préchargé d'avance.

**Le plus haut point pendant une première ouverture** (médiane de trois, relevé plusieurs fois par seconde : une pointe très courte peut échapper) :

| Lieu, style | Tout le navigateur, V3 → V3.1 | La page seule, V3 → V3.1 |
|---|---|---|
| Tsubosaka, doux | 1 617 → 1 701 Mo | 1 437 → 1 488 Mo |
| Tsubosaka, visiteurs | 1 425 → 1 483 Mo | 634 → **1 005 Mo** |
| Beppu, doux | 1 345 → 1 288 Mo | 874 → 1 044 Mo |

Au total, c'est presque pareil. Mais la page seule monte plus haut chez les visiteurs, et un iPhone ferme une page trop gourmande. Un filet existe : la page rouverte recommence sans ouvriers. J'ai essayé avec un ou deux ouvriers au lieu de trois : la page n'y gagne presque rien (944 Mo avec un seul), et le total monte. À surveiller sur un vrai iPhone.

## Lot 3 : les ombres des visiteurs (fait, `8318670` et `b57f985`)

**Le défaut est confirmé, c'est le même que dans le style doux avant la V3 :** le décalage des ombres jouait à l'envers depuis le 1er novembre. Chez les visiteurs, un ponton au soleil était rayé d'ombres qui n'existent pas.

Douze vues, comparées à une carte d'ombres très fine (8 192 points) :

| Part de l'image | Écran de téléphone, V3 → V3.1 | Ordinateur, V3 → V3.1 |
|---|---|---|
| Au soleil, mais dessinée à l'ombre | 9,52 → **0,68 %** | 7,72 → **0,20 %** |
| À l'ombre, mais dessinée au soleil (ombre perdue) | 1,65 → 2,19 % | 1,01 → 0,86 % |
| Fines rayures sur ce qui est au soleil | 8,58 → **2,32 %** | 8,09 → **1,32 %** |

- **Le prix.** Sur téléphone, un demi-point d'ombres perdues en plus, au ras des objets. Un réglage plus fort les aurait rendues, avec des rayures ; un réglage plus faible effaçait les petites ombres : les deux refusés.
- **Style doux inchangé** : 0,34 et 1,31 % en Élevé, 1,31 et 3,47 % en Économie.
- Appareil sans profondeur inversée : l'ancien sens est gardé, c'est le bon pour lui.
- Pieds, poteaux, escaliers, dessous de toits, arbres en pente : regardés de près, propres. Entrer sous un toit en marchant puis en courant, ressortir, tourner lentement à midi et en lumière rasante : aucun saut nouveau. Pluie, nuit, changement de qualité, retour après une autre appli : sains.
- Nagoro : cinq positions sur cinq, puis une prise avec le vrai éditeur : l'ombre est là dès la première image. En Économie, l'alternance (une image sur deux) joue bien pendant la marche normale, dans le vrai jeu.
- **Limite.** En lumière très rasante, un mur blanc garde de fines rayures : le panneau de Motonosumi, le mur à droite de la petite porte de Himeji. En V3, ces mêmes murs étaient entièrement gris, à tort : c'est mieux, pas parfait.

**Le petit toit de Himeji.** Confirmé : chez les visiteurs il était en travers, et le battant ouvert passait dedans. Il est tourné et mis à la hauteur du style doux. Passage, barrières et trajets : identiques. Le plan de caméra passe toujours sous la porte et voit le donjon.

**Pas touché, à proposer :** chez les visiteurs, on traverse encore les battants ouverts de cette porte. Le style doux les a rendus solides en V3. Tu n'avais autorisé que l'orientation du toit.

## Lot 4 : le grésillement des façades (fait, `6608b44` et `f6278de`, style doux seulement)

**Les causes, séparées.**

| Cause | Où | Remède |
|---|---|---|
| Un motif plus fin que deux points d'écran, vu de loin ou en enfilade | Barreaux de Beppu, rangs de tuiles d'Udo et de Yakushima | De loin, les reliefs rentrent dans leur fond et prennent la couleur moyenne. De près, rien ne change |
| Son ombre, plus fine qu'un point de la carte d'ombres | Les mêmes | La même chose règle les deux |
| Des vides trop larges dans la version légère | Isaniwa, en Économie | Barreaux plus larges, en Économie seulement |
| Surfaces superposées | Aucune des quatre rues | Rien |
| Changement de détail à la distance | Aucun : une rue entière est un seul modèle | Rien |

**Les chiffres.** Caméra lente, météo et animation fixes. Nombre de points qui changent puis reviennent (le grésillement) :

| Lieu | Élevé : V2 | V3 | V3.1 | Économie : V2 | V3 | V3.1 |
|---|---:|---:|---:|---:|---:|---:|
| Beppu, un sens de la rue | 584 | 890 | **529** | 442 | 672 | **460** |
| Beppu, l'autre sens | 2 472 | 2 355 | **1 448** | 1 203 | 1 227 | **564** |
| Beppu à 4 m | 698 | 763 | 691 | | | |
| Beppu à 10 m | 644 | 1 842 | **1 023** | 2 640 | 1 512 | **947** |
| Beppu à 23 m | 507 | 945 | **547** | 5 420 | 897 | **395** |
| Udo | 3 014 | 5 898 | **1 741** | 2 636 | 3 935 | **1 102** |
| Yakushima | 3 007 | 4 785 | **1 884** | | 3 378 | **923** |
| Isaniwa | 478 | 1 387 | 1 363 | 296 | 1 667 | **863** |

(Le chemin et la caméra ne sont pas ceux du bilan V3, dont les 2 758 et 5 518 points venaient d'un autre outil : V2, V3 et V3.1 sont toutes rejouées ici de la même façon.)

- À la vitesse du jeu, la part de l'image qui change baisse aussi : Beppu 1,00 → 0,90 %, Udo 1,96 → 1,66 %, Yakushima 1,35 → 1,18 %. À 4 m, presque rien : 1,90 → 1,83 %.
- Avec la vie active (passants, vapeur, météo), la V3.1 fait mieux ou pareil, sauf à Udo en Élevé, au ralenti : la part de l'image baisse (0,80 → 0,72 %) mais le nombre de points qui reviennent monte un peu (6 122 → 6 697).
- **Barreaux de 26 cm** : essayés en mouvement, pas meilleurs que ceux de 20 cm. Gardé : 20 cm.
- **Isaniwa en Élevé n'est pas réglé** : toujours moins bon que la V2. Fondre ses claires-voies rendait la façade pâle : essai refusé. Le vrai remède est de redessiner ces façades : pour la V4.
- Pas de flou général, pas de baisse de finesse, aucun détail supprimé. Mémoire ajoutée : 1,1 Mo sur 132 à Beppu, moins ailleurs.

## Lot 5 : vérifications

**Les douze autres lieux.** Même protocole, un seul passage par version (style doux, téléphone simulé), du choix du lieu au premier pas :

| Lieu | première visite, V3 | V3.1 | retour, V3 | V3.1 |
|---|---:|---:|---:|---:|
| Aogashima | 11,0 s | **6,1 s** | 7,6 s | **2,0 s** |
| Himeji | 11,2 s | **6,2 s** | 7,7 s | **2,1 s** |
| Takachiho | 20,3 s | **10,1 s** | 17,4 s | **3,0 s** |
| Pavillon d'or | 18,7 s | **10,0 s** | 15,1 s | **3,3 s** |
| Motonosumi | 12,7 s | **6,9 s** | 9,0 s | **2,8 s** |
| Trente bouddhas | 11,3 s | **6,0 s** | 8,0 s | **2,0 s** |
| Udo | 15,2 s | **8,2 s** | 11,9 s | **3,0 s** |
| Yakushima | 18,3 s | **9,4 s** | 14,6 s | **3,4 s** |
| Tottori | 17,8 s | **8,9 s** | 14,8 s | **3,6 s** |
| Iiyama | 15,5 s | **8,3 s** | 11,9 s | **4,4 s** |
| Dōgo | 14,3 s | **7,2 s** | 10,8 s | **2,3 s** |
| Isaniwa | 11,5 s | **6,1 s** | 8,3 s | **1,5 s** |

En moyenne, la première visite prend moitié moins de temps, le retour quatre fois moins. À Iiyama, le retour reste le plus long.

À Yakushima, un seul essai avait montré une pause de 263 ms après un retour. Rejoué trois fois : elle ne revient pas (73 ms au plus). La V3, elle, a fait deux pauses d'environ 150 ms sur ces trois mêmes essais.

**Le prix d'une image** (carte graphique de ce PC, médiane de trois mesures) :

| Lieu | Doux, Élevé, V3 → V3.1 | Doux, Économie | Visiteurs |
|---|---|---|---|
| Beppu | 0,766 → 0,787 ms (+2,7 %) | +3,2 % | +0,7 % |
| Udo | 0,761 → 0,782 ms (+2,8 %) | +3,2 % | +0,4 % |
| Yakushima | 0,534 → 0,544 ms (+1,9 %) | +0,7 % | +1,3 % |
| Isaniwa | 0,673 → 0,679 ms (+0,9 %) | +1,5 % | 0 % |
| Tsubosaka | 0,855 → 0,884 ms (+3,4 %) | +3,7 % | +0,6 % |
| Himeji | 0,703 → 0,718 ms (+2,1 %) | +2,1 % | +0,4 % |

Le remède du grésillement coûte donc 1 à 4 % de carte graphique dans le style doux, même dans un lieu qui n'en a pas besoin. Chez les visiteurs, presque rien (1,3 % au plus). La vraie carte d'un téléphone est bien plus lente : seul l'essai sur téléphone dira si cela compte.

**Une minute de marche** (deux passes par version, processeur divisé par 4) :

| Lieu, style | Images par seconde | 95e centile, V3 → V3.1 | Pire image, V3 → V3.1 | Processeur par image, V3 → V3.1 |
|---|---|---|---|---|
| Beppu, doux | 147 à 152 | 10,2 → 7,4 ms | 41 → 20 ms | 6,7 → 6,2 ms |
| Beppu, visiteurs | 147 à 152 | 7,4 → 7,2 ms | 40 → 15 ms | 6,1 → 5,7 ms |
| Udo, doux | 147 à 149 | 12,9 → 12,9 ms | 27 → 33 ms | 6,8 → 6,7 ms |
| Udo, visiteurs | 147 à 152 | 12,6 → 7,5 ms | 20 → 35 ms | 6,6 → 6,3 ms |

Aucune pause de plus de 100 ms. Ces cadences sont celles d'une grosse carte graphique de PC : elles ne disent rien des 30 images par seconde sur téléphone.

**Dix minutes de marche à Beppu** (2,9 km, une passe par version, style doux) :

| | V3 | V3.1 |
|---|---:|---:|
| 95e centile, première → dernière minute | 13,1 → 7,3 ms | 7,3 → 7,3 ms |
| 99e centile, première → dernière minute | 13,9 → 13,3 ms | 13,3 → 13,2 ms |
| Images de plus de 33,3 ms | 0,02 % | 0,01 % |
| Pauses de plus de 100 ms | 2 | 1 |
| Finesse dessinée | 624 × 1 350, sans baisse | 624 × 1 350, sans baisse |

Rien ne ralentit avec le temps. La pause (un dixième de seconde) tombe vers 1 min 40 dans les deux versions : elle existait avant la V3.1. Dans le style des visiteurs, V3.1 seule : 95e centile 7,2 ms, une pause.

**Les contrôles rejoués sur la V3.1 :**

| Contrôle | Résultat |
|---|---|
| Ouverture et premier pas | 17 lieux sur 17 en développeur, 14 lieux publics sur 14 chez un visiteur ; aucune erreur, aucun fichier manquant |
| Accès | Un visiteur ne voit ni Dōgo, ni Isaniwa, ni Nagoro, ni dans la balade ni sur la carte. Yakushima toujours par le bateau |
| Arrivée par la barque d'Udo et le pousse-pousse de Dōgo, puis sprint aussitôt dans les quatre sens | 4 trajets, 2 styles : aucun mur traversé, aucun pas hors du terrain |
| Six changements de lieu très rapides | Aucune erreur, aucun ouvrier oublié |
| Le décor des ouvriers contre le décor fait sur place | Identique, sommet par sommet, à la première visite et au retour |
| Même trajet, décor fait sur place ou par les ouvriers | 240 points par lieu : 0 différence |
| Modèles, V3 contre V3.1 | Carte : 0 différent. Visiteurs : 0, sauf le toit de Himeji. Doux : seulement les façades de Beppu, Udo et Yakushima |
| Raccords, toits, arbres, surfaces superposées | Comme en V3 |
| Travellings | 17 plans sur 17 : chemin libre, cible visible ; une prise faite avec le vrai éditeur |
| Partie complète d'Iiyama (deux parties, navette, secret, Sumi, Bunbuku) | Jouée en entier, sans défaut |
| Sumo, concours, talents, cartes d'indices, sauvegardes | Sans défaut ; les sauvegardes gardées |
| Son | Joue, se coupe et revient (contrôlé par programme ; pas écouté) |

**Les 51 vues du parcours des visiteurs.** Sans l'ombre du soleil, 45 vues sont identiques au point près. Les six autres : des mouettes en vol (Itsukushima, Motonosumi) et le toit de Himeji. Avec l'ombre, tout le reste de l'écart vient donc de la correction des ombres. En style doux, seules les façades du lot 4 et des mouettes changent.

**Un outil corrigé en route.** Le contrôle du son annonçait quatre ouvriers encore en vie : il comptait mal. Ils se ferment bien tout seuls.

## Lot 6 : relecture et livraison

**Relecture.** Relu en entier par moi, puis par un relecteur indépendant qui n'avait que le code. Deux vrais défauts trouvés et corrigés (`733f364`), créés par les ouvriers : le bruit du vent dans les feuilles était muet, et la conque du yamabushi s'enfonçait dans sa jupe. Un nouvel outil pose une sonde partout où ce genre d'erreur peut arriver : 17 lieux, deux styles, rien d'autre. Quatre filets de sécurité ajoutés pour les téléphones.

**Nettoyage.** Mes fichiers d'essai et les restes de mes outils sont supprimés, rien d'autre. Contrôles rejoués après : 14 lieux publics et 17 lieux en développeur ouverts sans erreur, 4 arrivées en sprint sur 4 (style des visiteurs), 34 lectures du décor sur 34, son, accès des visiteurs, calculs de qualité et de météo : tout passe. L'outil du téléphone est rejoué en entier, par une adresse non sécurisée comme celle du Wi-Fi.

**Outils nouveaux** (`outils/balade/`) : `jalons.py` (quand peut-on marcher ?), `chantier_essais.py` (pannes, gestes, allers-retours, lectures), `poids_chantier.py`, `gresille.py`, `telephone.py` (l'essai sur un vrai téléphone). `biais_ombres.py` mesure aussi le style des visiteurs.

## Lot 7 : garder les barreaux au loin (25/12, style doux seulement)

Demande du propriétaire du 25/12/2026 : il valide globalement la baisse du grésillement, mais « notamment à Beppu, certaines fenêtres et devantures perdent trop rapidement leurs détails et deviennent des surfaces marron uniformes ». Il veut une solution intermédiaire, le relief de près et la fluidité préservés, et plus de richesse en Élevé qu'en Économie.

**La cause.** De loin, la V3.1 rentrait les barreaux dans leur panneau et donnait à celui-ci leur couleur moyenne : un panneau brun.

**La solution retenue.** De loin, le panneau dessine lui-même ses barreaux, à la même place et de la même couleur. Le dessin est filtré : chaque point de l'écran prend la part de barreau qu'il couvre. Plus loin encore, les barreaux se regroupent deux par deux, puis quatre par quatre, pour rester lisibles sans devenir plus fins que l'écran. Les toits de tuiles d'Udo et de Yakushima en profitent aussi.

| | Économie | Élevé |
|---|---|---|
| Le relief commence à céder la place au dessin | quand deux barreaux sont à 10 points d'écart | à 8 points |
| Il a fini, et les barreaux commencent à se regrouper | à 6 points | à 4,5 points (des barreaux plus fins et plus nombreux) |
| Contraste au plus loin | 70 % | 100 % |

**Le grésillement.** Caméra lente, points qui changent puis reviennent :

| Vue | Élevé : V3 | V3.1 | Maintenant | Économie : V3 | V3.1 | Maintenant |
|---|---:|---:|---:|---:|---:|---:|
| Beppu, un sens de la rue | 890 | 530 | 569 | 672 | 462 | 446 |
| Beppu, l'autre sens | 2 355 | 1 448 | 1 441 | 1 227 | 564 | 564 |
| Beppu à 4 m | 765 | 701 | 811 | 510 | 503 | 526 |
| Beppu à 10 m | 1 834 | 1 005 | **893** | 1 574 | 966 | **632** |
| Beppu à 23 m | 973 | 573 | 827 | 893 | 396 | 379 |
| Udo | 5 898 | 1 750 | **1 269** | 3 935 | 1 099 | **757** |
| Yakushima | 4 785 | 1 884 | **1 741** | 3 378 | 923 | 888 |
| Udo en hiver | 8 143 | 2 508 | **1 813** | 4 941 | 1 483 | **1 162** |

- Le gain de la V3.1 est gardé presque partout, et dépassé à Udo et à Yakushima. **Deux vues de Beppu en Élevé remontent** : à 23 m (573 → 827, toujours sous la V3) et à 4 m (701 → 811, un peu au-dessus de la V3). La part de l'image qui change, elle, reste la même à 23 m et baisse à 4 m (0,58 → 0,49 %).
- À la vitesse du jeu, l'écart avec la V3.1 est petit : Beppu 0,90 → 0,94 % en Élevé et 1,12 → 1,14 % en Économie, Udo et Yakushima pareils. Toujours sous la V3.
- Avec la vie active (passants, vent, bêtes), à Beppu et à Yakushima : mêmes résultats.
- Films avant / après synchronisés, aller et retour, Élevé et Économie : les barreaux avancent en lignes continues, sans clignoter.

**Le coût par image** (carte graphique de ce PC, trois tours alternés) : Beppu + 2,4 % en Élevé et + 3,5 % en Économie, Udo + 2,1 et + 1,5 %, Yakushima − 1 %, Himeji (sans barreaux de ce genre) − 1 %. Le calcul n'existe plus que dans les trois lieux qui en ont besoin.

**Trouvé en chemin, et corrigé avant de finir :** une bande pâle dans la fenêtre du café d'Udo, là où le relief s'effaçait avant que le dessin n'arrive ; des toits gris unis en hiver, la neige recouvrait le dessin.

**Vérifié** : l'image des visiteurs, comparée au pixel dans les trois lieux, est identique, et le décor des 17 lieux aussi dans leur style ; vues de près, les façades sont identiques à la V3.1 (une vue par lieu, dans les deux qualités) ; les positions et les couleurs du décor n'ont pas bougé ; les modèles de la carte sont les mêmes ; les 17 lieux s'ouvrent sans erreur (14 pour les visiteurs) ; les treize essais de panne passent à Beppu.

**Pas vérifié** : un vrai téléphone. Une piste pour plus tard : les claires-voies d'Isaniwa pourraient recevoir le même dessin (pas essayé).

## Avis sur la consigne, point par point

| Demande | Avis |
|---|---|
| Chronométrer depuis le choix du lieu jusqu'à un vrai premier pas, et surveiller les dix secondes d'après | Juste : c'est ce que ressent le joueur, et cela interdit de tricher en repoussant le travail |
| Première promenade en 3 s | Trop ambitieux avec des lieux aussi riches, sur un téléphone modeste. Il reste 2 à 6 s de trop, qui demandent des lieux plus légers |
| Échelonner la construction, zone de départ d'abord | En conflit avec « aucun bâtiment ne doit surgir ». Fabriquer tout à côté du jeu donne le gain sans ce risque |
| Garder les ressources en mémoire d'un lieu à l'autre | Oui, mais sur l'appareil plutôt qu'en mémoire vive : trois lieux au plus |
| Corriger les ombres des visiteurs | Justifié : le défaut était réel et visible en ligne depuis le 1er novembre |
| Séparer les causes du grésillement | Très utile : deux des quatre causes supposées n'existaient pas. Mais un nombre de points seul trompe, il faut regarder le film |
| Trois essais par version | Suffisant pour les cinq lieux prioritaires (les extrêmes sont serrés). Un seul essai pour les douze autres : à lire comme un ordre de grandeur |
| Dix minutes sur de vrais téléphones | Le point le plus important de tous, et le seul que je ne peux pas faire |
| Garder la refonte esthétique pour la V4 | D'accord : Isaniwa en Élevé en a besoin |

## Ce qui reste à vérifier

- **Les 30 images par seconde sur un vrai téléphone : non vérifiées.** Ni Android modeste, ni iPhone. Chauffe et batterie : inconnues. Les mesures à faire (cadence, 95e et 99e centiles, images lentes, pauses, finesse, début contre fin) : données indisponibles pour l'instant. La fiche `Essai-telephone-V3.1.md` et `outils/balade/telephone.py` sont prêts.
- **Safari sur iPhone.** Le plus gros risque de la V3.1 : trois ouvriers et une réserve sur l'appareil, jamais essayés là, avec une page qui prend plus de mémoire à l'ouverture. Des filets existent (la page refait tout elle-même), mais ils n'ont été joués que sur Edge.
- **L'ouverture depuis le vrai site**, avec son réseau et son cache : elle ne se mesure qu'une fois en ligne (`ouverture_site.py`).
- **Les sons à l'oreille** : contrôlés par programme seulement.
- Isaniwa en Élevé (grésillement), les murs blancs en lumière rasante (Motonosumi, Himeji) : améliorations pour la V4.
- Les battants de Himeji que les visiteurs traversent : à toi de dire si je les rends solides.

## Recommandation sur la mise en ligne

**Mon avis : la V3.1 mérite d'aller en ligne, mais après l'essai sur téléphone, et sans le style doux.**

- **Pour les visiteurs, le gain est net** : deux fois moins d'attente dans les lieux lourds, quatre fois moins au retour, des ombres propres, le toit de Himeji à l'endroit. Le coût par image ne bouge presque pas.
- **Pourquoi attendre.** Les ouvriers changent la façon d'ouvrir les 17 lieux d'un coup. Une panne sur iPhone toucherait tout le monde, et mes contrôles ne passent que par Edge sur ce PC. Les essais 1 et 3 de la fiche (Tsubosaka, puis dix minutes à Beppu) suffisent pour trancher.
- **Ce qui me ferait dire non :** une ouverture qui échoue, une page qui se recharge toute seule, ou moins de 30 images par seconde là où la V3 les tient.
- **Le style doux reste en mode développeur.** C'est un autre choix, à faire de tes yeux : il coûte plus cher par image et s'ouvre 1 à 3,5 s plus lentement que celui des visiteurs.
- **Si tu dis oui**, je mets en ligne la V3 et la V3.1 ensemble (la V3.1 est construite dessus), puis je mesure l'ouverture sur le vrai site. En cas de souci, un seul retour en arrière suffit.

## Journal

- 24 et 25/12/2026 : la V3.1 est finie sur la branche locale `balade-v3.1` (ouverture, ombres des visiteurs, toit de Himeji, grésillement), contrôlée sur ce PC. Rien en ligne, rien envoyé.
- Prochaine étape : ton essai sur téléphone (`Essai-telephone-V3.1.md`), puis ton feu vert ou non pour la mise en ligne.
- 25/12/2026 : le propriétaire valide globalement la baisse du grésillement ; les façades de Beppu, d'Udo et de Yakushima gardent maintenant leurs barreaux au loin (lot 7), sur la branche locale. Rien en ligne.
- Prochaine étape : son avis sur les films du lot 7, puis toujours l'essai sur téléphone et le feu vert.
