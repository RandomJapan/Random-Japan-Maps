# Balade V4 : suivi

Demande du propriétaire du 25/12/2026 : « Je souhaite une amélioration graphique réellement perceptible pendant le gameplay. Aucune mise en production sans mon accord. » Consigne : `Prompt-Opus-V4.md`, avec une planche d'intention. Les bilans d'avant : `../Balade-V3/Suivi-V3.md` et `../Balade-V3/Suivi-V3.1.md`.

La V4 reste en essai : branche locale `balade-v4`, issue de la fin de la V3.1 (`0a2994f`). Rien en ligne, rien envoyé, rien fusionné, aucun indicateur changé. Tout est dans le style doux, réservé au mode développeur.

Toutes les mesures viennent du PC du propriétaire, ou d'un téléphone simulé sur ce PC. Un premier essai sur un vrai téléphone (Samsung S25) a suivi le 26/12/2026 : voir « À vérifier sur un vrai téléphone ».

## En bref

> **Verdict du propriétaire, le 26/12/2026, après essai sur son téléphone** : « ça ne me saute pas spécialement aux yeux car ça reste les mêmes structures qu'avant c'est plus le coté ombres/particules qui change un peu mais rien d'extraordinaire ». L'objectif d'une amélioration « réellement perceptible pendant le gameplay » n'est donc pas atteint. Pourquoi : la V4 a changé les matières et la lumière, pas les formes ni la composition. Au format du téléphone, le sol remplit environ la moitié basse de l'écran et seuls 3 à 10 % de l'image changent nettement (cinq départs comparés). Les planches de l'étape 8 étaient au format d'un écran de PC : elles montraient mieux les différences qu'un téléphone.

- **Ce qui se voit en jouant.** Les boutiques de Beppu ont des portes en creux et des lattes en relief. Les toits de chaume de Gokayama pèsent. Les murs de Himeji et du sanctuaire de Gokayama sont en pierres taillées. La baie d'Itsukushima a de la profondeur. Dans les forêts, les troncs ont une écorce et les conifères de vraies branches.
- **Pour les visiteurs, rien ne change** : 0 pixel d'écart avec la V3.1, sur les 14 lieux publics.
- **La fluidité tient sur ce PC et sur le téléphone simulé.** Une image coûte de 1 à 6 % de plus à la carte graphique dans presque toutes les vues, jusqu'à 25 % au sanctuaire de Gokayama selon la mesure.
- **La première ouverture d'un lieu prend 0,2 à 0,7 seconde de plus.** Le retour dans un lieu déjà visité est aussi rapide qu'avant.
- **Sur un vrai téléphone, un Samsung S25** (26/12/2026) : 60 images par seconde à Beppu pendant dix minutes, sans ralentir ni chauffer. C'est un modèle haut de gamme : il manque un téléphone modeste.
- **Mon avis** : le gain est net dans les rues, les forêts et sur la pierre. Il est faible à Tottori, Iiyama, Nagoro et Tsubosaka.

## Voir la V3.1 et la V4 l'une après l'autre

Deux fenêtres PowerShell, une par version :

```powershell
python -m http.server 8141 --directory "D:\Business\Claude Code\Maps Japon\.claude\worktrees\balade-v3.1\site"
```

```powershell
python -m http.server 8142 --directory "D:\Business\Claude Code\Maps Japon\.claude\worktrees\balade-v4\site"
```

Puis, dans le navigateur, la même adresse avec un seul chiffre qui change (8141 : V3.1 ; 8142 : V4) :

`http://localhost:8142/balade/?lieu=beppu&style=doux&heure=10&meteo=clair&saison=ete`

- Le mode développeur doit être allumé dans chaque version (une fois suffit).
- `lieu=` : itsukushima, aogashima, gokayama, himeji, takachiho, kinkakuji, beppu, motonosumi, sanjubutsu, udo, yakushima, tottori, tsubosaka, iiyama, dogo, isaniwa, nagoro.
- `heure`, `meteo` et `saison` figent le temps : les deux versions montrent la même lumière.
- `&style=encre` montre le style des visiteurs : il doit être identique dans les deux.

## Les étapes

| Étape | Ce qui a changé | Enregistrement |
|---|---|---|
| 1 | Beppu : devantures bâties en épaisseur (porte en creux, lattes en relief, muret, étal) | `d89351b` |
| 2 | Matières et lumière communes : bois, tuiles, pierre, chaume, dalles, pelouses, ombres moins bleues, cerisiers, nuages | `2388dac` |
| 3 | Gokayama : toits de chaume lourds, d'une seule paille, bords en bourrelet | `1e08a23` |
| 4 | Himeji : murs en pierres taillées, pont, douves de jade | `67ab540` |
| 5 | Itsukushima : côte en trois plans, reflet du torii, pilotis mouillés | `0f47037` |
| 6 | Daim refait, attente debout vivante | `14e6702` |
| 7 | Les treize autres lieux : écorce, mousse, rochers, conifères, fil du bois, façades, or | `6561293` |
| 8 | Mesures, contrôles, films, bilan ; et les défauts trouvés en filmant : cuivre mat, pelouses, grands cèdres et mur du sanctuaire de Gokayama, planches, galets d'Itsukushima | `4f7333b`, puis cet enregistrement |

## La revue des 17 lieux

« Vue de contrôle » : l'endroit (x, z, cap) où la comparaison a été faite, à la caméra du jeu.

| Lieu | Intention | Ce qui a été gardé | Vue de contrôle |
|---|---|---|---|
| Beppu | Des boutiques où l'on a envie d'entrer | Porte en creux sous son noren, lattes en relief, papier ambré, étals | rue des boutiques, dans les deux sens |
| Gokayama | Le poids de la neige et de la paille | Chaume épais d'une seule teinte, faîtage bombé, cabanes bâties, neige sur les pentes raides | départ ; rivière |
| Himeji | Une forteresse qui pèse | Pierres taillées en éventail, couronnement, pont nuancé, eau de jade ; dans le donjon, un plancher dont les fibres suivent les lames | 0, 38,5 ; −2,1, −57,1 |
| Itsukushima | La profondeur de la baie | Trois plans de côte, reflets rompus du torii et des pilotis, bois mouillé, daim refait | départ ; au pied du torii |
| Yakushima | Une forêt ancienne et humide | Écorce, mousse aux bords irréguliers, rochers ronds, vrais jeunes cèdres | 88,9, 83,6 ; −38,3, 58,7 |
| Takachiho | Des falaises de roche, pas de facettes | Roche fondue, écorce, grotte plus lisible | grotte ; allée |
| Trente Bouddhas | La pierre lisible dans le sombre | Mousse en plaques sur les statues et les marches, jeunes cèdres, troncs avec écorce | 1,2, 16 ; −0,9, 32,4 |
| Udo | Un port habité | Remise des pêcheurs habillée (tôle, fenêtre, bouée, cordage), falaises fondues, écorce | −52, −31 |
| Aogashima | Des verts qui se distinguent | La petite montagne n'est plus tachetée comme un treillis ; route plus chaude | départ |
| Kinkaku-ji | De l'or, même à l'ombre | L'or renvoie l'étang et le sable au lieu de virer au brun ; conifères | 29,7, 53 |
| Dōgo | Une rue de maisons différentes | Un bois par maison, papier ambré, stores, lanternes, auvents épaissis | −47, 88,1 ; départ |
| Isaniwa | Le soir au pied de l'escalier | Vitrines garnies et éclairées, flancs avec fenêtres au lieu d'un mur nu | −82, 0,6 |
| Motonosumi | La côte de grès | Rochers fondus, sans triangles ; la cadence des torii n'a pas bougé | 2ᵉ rocher ; allée des torii |
| Tsubosaka | La pierre et le bois du temple | Matières communes, fil du bois, conifères ; aucune retouche propre : le lieu est déjà le plus lourd à fabriquer | départ |
| Nagoro | Un village simple | Matières communes, fil du bois sur l'école ; rien de propre : l'équilibre était bon | départ |
| Iiyama | La neige sur la neige | Écorce des arbres nus, nuages ; rien d'autre : les ombres bleues donnent déjà le relief | entrée du parc |
| Tottori | Le sable d'abord | Presque rien, exprès : les rides sans moiré de la V3.1 sont le bon réglage | départ |

## Les mesures

### L'ouverture

Téléphone simulé (processeur divisé par 4, ouvriers ralentis aussi, 9 Mbit/s, 85 ms), trois passages par version, à tour de rôle dans chaque lieu, style doux. Le chronomètre part du choix du lieu et s'arrête au premier pas visible. Médiane, et entre parenthèses les extrêmes.

| Lieu | première visite, V3.1 | V4 | retour, V3.1 | V4 | A → B → A, V3.1 | V4 |
|---|---:|---:|---:|---:|---:|---:|
| Tsubosaka | 9,1 (8,8–9,4) s | 9,5 (9,1–9,5) s | 2,5 (2,5–2,6) s | 2,7 (2,5–2,7) s | 1,8 (1,8–1,8) s | 1,8 (1,8–1,9) s |
| Beppu | 8,2 (8,1–8,3) s | 8,5 (8,5–9,1) s | 3,3 (3,2–3,4) s | 3,2 (3,2–3,3) s | 2,4 (2,3–2,4) s | 2,4 (2,4–2,5) s |
| Gokayama | 7,9 (7,7–8,1) s | 8,6 (8,2–8,9) s | 2,7 (2,7–2,7) s | 2,8 (2,7–2,9) s | 1,8 (1,8–1,9) s | 1,8 (1,8–1,9) s |
| Himeji | 6,0 (6,0–6,2) s | 6,4 (6,4–6,5) s | 2,2 (2,1–2,3) s | 2,2 (2,2–2,3) s | 1,5 (1,5–1,5) s | 1,6 (1,5–1,7) s |
| Itsukushima | 4,4 (4,2–5,3) s | 4,6 (4,6–5,8) s | 1,7 (1,7–1,7) s | 1,7 (1,7–1,8) s | 1,1 (1,1–1,4) s | 1,2 (1,1–1,2) s |

- **Le décor essentiel et le lieu complet** arrivent ensemble, 0,1 à 0,2 s avant le premier pas : rien n'est repoussé après.
- **Au retour, la V4 s'ouvre aussi vite que la V3.1.** À la première visite, elle prend 0,2 à 0,7 s de plus, le plus à Gokayama. Dans cette dernière mesure, le trajet A → B → A de Gokayama n'a pas été refait.
- **Les objectifs de la V3.1** : la première marche en 3 s n'est atteinte nulle part, comme avant. Le décor essentiel en 5 s : à Itsukushima seulement (4,5 s). Le retour en 2 s : à Itsukushima, et dans quatre lieux sur cinq en A → B → A.

Gokayama a été remesuré à la toute fin, après les retouches de l'étape 8. Les quatre autres lieux l'ont été juste avant elles.

### Pendant la marche

Le voyageur suit tout seul le même chemin pendant 45 secondes (marche, course, tours de caméra), environ 210 m. Téléphone simulé : 390 × 844, processeur divisé par 4, image vraiment dessinée de **624 × 1350 points**, Edge sans écran, sans réseau (site servi par ce PC). Un passage par version et par condition.

**Conditions fixes** : 10 h, temps clair, été, qualité Élevé, sans rencontre.

| Lieu | | médiane | 95e | 99e | images de plus de 33,3 ms | pauses de plus de 100 ms | processeur par image |
|---|---|---:|---:|---:|---:|---:|---:|
| Beppu | V3.1 | 6,6 ms | 7,3 | 13,4 | 0,0 % | 0 | 6,11 ms |
|  | V4 | 6,6 ms | 7,3 | 13,1 | 0,05 % | 3 | 5,98 ms |
| Tsubosaka | V3.1 | 6,6 ms | 12,7 | 13,7 | 0,0 % | 0 | 6,8 ms |
|  | V4 | 6,6 ms | 13 | 13,8 | 0,02 % | 0 | 6,92 ms |
| Himeji | V3.1 | 6,6 ms | 7,2 | 7,5 | 0,06 % | 2 | 4,8 ms |
|  | V4 | 6,5 ms | 7,1 | 7,4 | 0,01 % | 0 | 5,0 ms |
| Itsukushima | V3.1 | 6,6 ms | 7,2 | 7,5 | 0,0 % | 0 | 5,34 ms |
|  | V4 | 6,6 ms | 7,2 | 7,5 | 0,03 % | 0 | 5,24 ms |
| Gokayama | V3.1 | 6,5 ms | 7,1 | 7,5 | 0,01 % | 0 | 5,48 ms |
|  | V4 | 6,5 ms | 7,2 | 8,1 | 0,01 % | 0 | 5,74 ms |

**Avec la vie** : 17 h, pluie, habitants qui s'abritent, rencontres possibles, qualité « Auto ».

| Lieu | | médiane | 95e | 99e | images de plus de 33,3 ms | pauses de plus de 100 ms | processeur par image |
|---|---|---:|---:|---:|---:|---:|---:|
| Beppu | V3.1 | 6,6 ms | 7,3 | 13,4 | 0,03 % | 1 | 6,2 ms |
|  | V4 | 6,6 ms | 7,4 | 13,5 | 0,0 % | 0 | 6,53 ms |
| Tsubosaka | V3.1 | 6,6 ms | 12,7 | 13,7 | 0,02 % | 0 | 6,78 ms |
|  | V4 | 6,7 ms | 12,5 | 13,7 | 0,0 % | 0 | 6,75 ms |
| Himeji | V3.1 | 6,6 ms | 7,1 | 7,5 | 0,04 % | 2 | 4,82 ms |
|  | V4 | 6,6 ms | 7,1 | 7,4 | 0,03 % | 1 | 4,71 ms |
| Itsukushima | V3.1 | 6,6 ms | 7,2 | 7,5 | 0,0 % | 0 | 5,37 ms |
|  | V4 | 6,6 ms | 7,2 | 7,5 | 0,0 % | 0 | 5,39 ms |
| Gokayama | V3.1 | 6,5 ms | 7,2 | 12,8 | 0,01 % | 0 | 5,82 ms |
|  | V4 | 6,6 ms | 7,2 | 7,6 | 0,01 % | 1 | 5,66 ms |

- **Pas d'écart entre les deux versions.** La finesse de l'image n'a jamais baissé, la qualité « Auto » non plus.
- **Les pauses.** Sur tous les essais (ouvertures et marche), la V3.1 en montre 14 de plus de 100 ms, la V4 en montre 10. À ces moments, le jeu ne calcule rien de long : elles viennent du navigateur sans écran. À Beppu, où la V4 semblait en avoir plus, quatre ouvertures à neuf par version n'en ont montré aucune.
- **La limite de cet essai** : la carte graphique de ce PC cache le coût du dessin. Il dit que le processeur suit, pas qu'un téléphone tiendra 30 images par seconde.
- Mémoire du jeu (JavaScript) : de 34 à 66 Mo pour la V3.1, de 40 à 63 Mo pour la V4, selon le moment.
- Ces marches ont été faites juste avant les dernières retouches de l'étape 8 (pelouses, cèdres et mur du sanctuaire de Gokayama, galets). Le coût d'une image, plus bas, est celui de la version finale.

### Le coût d'une image

Carte graphique de ce PC (AMD Radeon RX 7900 GRE), image de téléphone (624 × 1350 points en Élevé, 468 × 1012 en Économie), scène figée, médiane de 60 images. **C'est le rapport qui compte, pas les millisecondes** : un téléphone est 20 à 50 fois plus lent.

| Vue | V3.1, Élevé | V4, Élevé | |
|---|---:|---:|---:|
| Beppu, rue | 0,727 ms | 0,736 ms | × 1,01 |
| Himeji, pont | 0,734 ms | 0,748 ms | × 1,02 |
| Himeji, cour | 0,697 ms | 0,730 ms | × 1,05 |
| Himeji, salle du donjon | 0,617 ms | 0,641 ms | × 1,04 |
| Gokayama, village | 0,805 ms | 0,811 ms | × 1,01 |
| Gokayama, sanctuaire | 0,66 à 0,75 ms | 0,73 à 0,83 ms | × 0,99 à 1,25 |
| Itsukushima, départ | 0,434 ms | 0,452 ms | × 1,04 |
| Itsukushima, pelouse | 0,429 ms | 0,446 ms | × 1,04 |
| Dōgo, départ | 0,675 ms | 0,710 ms | × 1,05 |
| Dōgo, statue | 0,624 ms | 0,661 ms | × 1,06 |
| Isaniwa, rue | 0,682 ms | 0,705 ms | × 1,03 |
| Yakushima, grand cèdre | 0,313 ms | 0,317 ms | × 1,01 |
| Yakushima, pont | 0,376 ms | 0,391 ms | × 1,04 |
| Trente Bouddhas, escalier | 0,639 ms | 0,677 ms | × 1,06 |
| Takachiho, départ | 1,123 ms | 1,191 ms | × 1,06 |
| Kinkaku-ji, départ | 1,181 ms | 1,198 ms | × 1,01 |
| Udo, quai * | 0,679 ms | 0,705 ms | × 1,04 |

\* Udo : mesuré juste avant les dernières retouches.

- **Le sanctuaire de Gokayama** : cinq mesures, des résultats très dispersés (× 0,99 ; 0,99 ; 1,10 ; 1,25 ; 1,25). La carte de ce PC y saute d'un palier à l'autre, dans les deux versions. C'est la vue à surveiller sur un vrai téléphone.
- **Triangles** : de −1 % (Beppu) à +5,5 % (Himeji, cour).
- **Appels de dessin** : les mêmes presque partout ; 9 de plus à Beppu.

### Le grésillement

Part des pixels qui se trompent d'une image à l'autre quand la caméra avance (`gresille.py`, Élevé). Plus bas est mieux.

| Vue | au ralenti, V3.1 → V4 | à la marche, V3.1 → V4 |
|---|---:|---:|
| Beppu, rue | 0,362 → **0,294** | 1,227 → **0,897** |
| Beppu, retour | 0,324 → **0,290** | 0,839 → 0,852 |
| Gokayama, toit | 0,895 → **0,743** | 5,771 → **5,335** |
| Gokayama, village | 0,453 → **0,396** | 1,702 → **1,598** |
| Gokayama, sanctuaire | 1,277 → **1,198** | 4,903 → **4,525** |
| Himeji, pont | 0,313 → **0,303** | 1,467 → **1,256** |
| Himeji, cour | 0,812 → **0,714** | 4,943 → **4,598** |
| Himeji, mur | 0,418 → **0,376** | 2,359 → **2,194** |
| Itsukushima, pelouse | 0,441 → **0,412** | 1,510 → **1,426** |
| Itsukushima, plage | 0,341 → **0,326** | 1,208 → 1,212 |
| Yakushima, pont | 0,747 → **0,577** | 6,269 → **4,928** |
| Yakushima, grand cèdre | 0,089 → 0,104 | 0,309 → 0,381 |
| Trente Bouddhas, escalier | 0,195 → **0,182** | 0,242 → 0,266 |
| Kinkaku-ji, départ | 0,400 → **0,367** | 2,977 → **2,660** |
| Dōgo, statue | 0,498 → **0,476** | 1,225 → **1,149** |
| Dōgo, départ | 0,376 → 0,381 | 1,100 → 1,140 |
| Isaniwa, rue | 0,229 → 0,238 | 0,443 → 0,448 |
| Udo, quai | 0,229 → 0,234 | 1,095 → **1,081** |

En gras : la V4 fait mieux. Elle monte nettement à un seul endroit, le pied du grand cèdre de Yakushima, dont l'écorce a plus de détails. Aux Trente Bouddhas elle monte de 0,02 à la marche ; ailleurs, l'écart à la hausse est de 0,04 au plus.

## Les contrôles

| Contrôle | Résultat |
|---|---|
| Image des visiteurs, au pixel, 14 lieux publics, 42 vues, contre la V3.1 | **0 pixel différent** |
| Décor des visiteurs, 17 lieux, et les 30 modèles de la carte | identiques, à l'octet près |
| Les 11 accès spéciaux (secrets, barque, étages, tronc) | 11 sur 11, comme la V3.1 |
| Toits | aucun ne flotte |
| Ouvriers du décor : ce qui se calcule sur le décor | pareil dans les 17 lieux, deux styles |
| Marche : pieds qui glissent, pieds dans le sol | rien |
| Profils de qualité | tous tiennent leur règle |
| Trajets de caméra des 17 lieux (`travelling.py --controle`) | libres, ce qu'on regarde reste visible |
| Kappa, Yuki-onna, kasa-obake | scènes complètes, silhouettes lisibles |
| Daims : au repos, qui regarde, qui s'enfuit | bons, sur un sol libre |
| Himeji : pont, porte, cour, en marchant | pas de tache noire, pas de saut, ombres attachées |
| Les 14 lieux publics, ouverts comme un visiteur | aucune erreur, aucun fichier manquant ; Dōgo, Isaniwa et Nagoro lui restent invisibles |
| Les 17 lieux, en mode développeur | aucune erreur, aucun fichier manquant, 25 tableaux de Sumi |
| Pieds dans le décor (`pieds_dedans.py`), dix lieux | sept lieux font pareil ou mieux que la V3.1 (Gokayama : 1 039 → 1 009). Trois comptent plus d'endroits : Takachiho 178 → 207, Itsukushima 346 → 358, Aogashima 597 → 605. Ce sont des touffes d'herbe : sans elles, 118, 229 et 498 |
| Tottori, même outil | **non vérifié** : la page de l'outil plante, avec la V3.1 aussi |
| Surfaces superposées visibles, autour du départ de dix lieux et du sanctuaire de Gokayama | rien, ou des surfaces de même couleur, invisibles |
| Poutres et poteaux qui se touchent, dont les fibres se croisent | grésillement égal ou plus faible, rien à l'œil |
| Cadrages horizontal et vertical des 17 trajets de caméra | bons ; à Himeji, le haut de la porte passe devant l'image une seconde, comme avant |
| Plein vent, automne, pluie, neige | regardés à Gokayama, Yakushima, Takachiho et aux Trente Bouddhas |

## Les essais écartés

| Essai | Pourquoi non |
|---|---|
| Beppu : grosses lattes groupées au loin | Les façades changeaient d'allure en approchant. Le dessin filtré, avec le cadre, la porte et le noren en vrai relief, reste le même de près et de loin |
| Un morceau par étage de conifère | 22 000 morceaux aux Trente Bouddhas et 4 secondes de fabrication. La cime d'un seul morceau donne le même arbre |
| Une seule mousse pour tous les lieux | Fluo sur les vieilles statues. Il y en a trois : vive, sombre, sèche |
| Des marchandises égales dans les vitrines d'Isaniwa | La nuit, on voyait des créneaux noirs. Elles ont maintenant des tailles et des écarts différents |
| Une pelouse d'un vert plus soutenu, tout près de la planche | Les bords d'ombre y grésillaient 8 % de plus que dans la V3.1. Le vert gardé est un peu plus doux, et grésille moins |
| Copier le flou de maquette de la planche | Interdit par la consigne, et cela gênerait le jeu |
| Une seconde image de la scène pour les reflets | Trop cher sur téléphone : les reflets d'Itsukushima sont calculés dans l'eau |

## Les défauts corrigés en route

- **Le Pavillon d'or des visiteurs changeait de 14 pixels** (3 niveaux sur 255, invisible) : une liste de nombres plus longue dans le programme de dessin suffisait. Corrigé : 0 pixel.
- **Des traînées sombres en éventail sur le plancher du donjon d'Himeji** : les fibres du bois passaient en travers des lames. Elles suivent maintenant chaque pièce de bois, dans tous les lieux.
- **L'or du pavillon virait au brun le matin**, côté ombre.
- **Un trait crème au bord des toits de cuivre de Yakushima** : le vert-de-gris brillait comme une laque.
- **Des pelouses pâles et trop vides** : le vert est de nouveau franc, et l'herbe aussi fournie que dans la V3.1.
- **La plage d'Itsukushima paraissait vide** : mes premiers galets étaient trop petits et couleur sable. Ils sont plus gros, plus contrastés, et remontent jusqu'en haut de la plage.
- **Au sanctuaire de Gokayama**, les grands cèdres étaient restés en « parapluies », le mur de l'esplanade en losanges, et une cloison portait un dessin d'écorce.

## Ce qui reste faible

**Déjà là dans la V3.1 :**

- Trente Bouddhas : des rayures en éventail sur le toit du temple.
- Nagoro : quelques blocs de mousse trop carrés dans les murs.
- Himeji au printemps : à l'ombre, les pétales au sol se répètent un peu.
- Des bords d'ombre en escalier sur le sable au coucher du soleil.
- Itsukushima : quelques lignes droites sous l'eau peu profonde.
- Sur les collines d'hiver lointaines, des troncs nus qui font penser à des poteaux.

**Propre à la V4 :**

- Un peu plus de grésillement au pied du grand cèdre (0,309 → 0,381) : l'écorce a plus de détails.
- 1 à 6 % de carte graphique en plus en qualité Élevé, et jusqu'à 25 % au sanctuaire de Gokayama selon la mesure.
- Tottori, Iiyama, Nagoro et Tsubosaka changent peu. Pour Tottori et Iiyama, c'est voulu. Tsubosaka mériterait un vrai passage, avec un allègement en même temps.

## À vérifier sur un vrai téléphone

**Premier essai, le 26/12/2026, sur le Samsung S25 du propriétaire** (Chrome 159, écran de 360 × 780, 8 cœurs). Beppu, style doux, qualité « Auto », dix minutes de marche automatique, allées au bout :

| Mesure | Résultat |
|---|---|
| Images par seconde, minute par minute | 59,9 à 63, sans baisse |
| 95e et 99e centiles | 16,7 et 16,8 ms |
| Images de plus de 33,3 ms | 0,1 % dans une minute, 0 % dans les neuf autres |
| Pauses de plus de 100 ms ; la pire image | aucune ; 66,7 ms |
| Image dessinée | 576 × 1102 points, toute sa finesse, du début à la fin |
| Premier pas | 3,7 s |
| Erreurs | aucune |
| Au dos du téléphone, à la fin | froid |

**L'ouverture de Tsubosaka, même téléphone, deux passages par version :**

| | V3.1 | V4 |
|---|---:|---:|
| Première visite, premier pas | 3,9 puis 3,7 s | 4,4 puis 4,0 s |
| Retour, premier pas | 1,6 puis 1,8 s | 2,1 puis 1,8 s |
| Les dix secondes suivantes | 60 images par seconde | 60 images par seconde |

La demi-seconde de plus au retour du premier passage a disparu au second, et ne se retrouve pas sur ce PC (téléphone simulé, six passages par version : 2,6 à 2,9 s pour la V3.1, 2,6 à 3,0 s pour la V4, les mêmes temps étape par étape). Le retour est donc le même dans les deux versions. À la première visite, une des deux séries de la V4 sur ce PC a pris 11,1 s au lieu de 9,1 s ; tout y était plus lent, sans cause trouvée.

**Ce que ces essais ne disent pas** : la tenue sur un téléphone modeste, et la marche dans les autres lieux. Le S25 est un modèle haut de gamme. L'outil ne note pas non plus si « Auto » a réduit les ombres ou l'herbe.

**Deux appareils plus faibles, le 26/12/2026** (style doux, qualité « Auto », Chrome ; un Samsung S21 et un Lenovo ThinkBook sur secteur) :

| Beppu, dix minutes | S21 | ThinkBook |
|---|---|---|
| Images par seconde, moyenne (minute la plus basse) | 52 (48) | 37 (32) |
| Pauses de plus de 100 ms | 98, dont 34 la première minute | 11 |
| Image dessinée | de 288 × 535 à 489 × 909 | de 1824 × 834 à 960 × 439 à la 7e minute, jamais remontée |
| Au dos, à la fin | tiède | tiède |

| Premier pas, première visite puis retour | V3.1 | V4 |
|---|---:|---:|
| Tsubosaka, S21 après dix minutes de Beppu | 17,2 puis 6,0 s | 31,8 puis 7,6 s |
| Tsubosaka, S21 reposé | 10,7 puis 3,3 s | 19,9 puis 7,2 s |
| Gokayama, S21 | 11,2 puis 3,5 s | 14,5 puis 4,4 s |
| Tsubosaka, ThinkBook | 17,9 puis 4,5 s | 12,7 puis 3,5 s |

- Les écarts entre V3.1 et V4 sur le S21 ne prouvent rien : la V4 passait toujours la dernière, avec les pages d'avant encore en mémoire (voir plus bas). À refaire avec l'outil corrigé.
- Dans les deux versions, les dix premières secondes d'un **retour** sont moins fluides que celles d'une première visite sur le S21 (Gokayama : 59 puis 39 images par seconde en V3.1, 58 puis 27 en V4).
- Tsubosaka est trop lourd pour le S21, quelle que soit la version.

**Deux défauts trouvés grâce à ces essais, corrigés le jour même (tous les styles) :**

1. **Le son du ThinkBook grésillait, puis se coupait quelques secondes.** La musique, fabriquée note par note en direct, prenait 17 % du temps du fil audio sur ce PC (43 % au pire), contre moins de 1 % pour tous les autres sons. Elle est maintenant fabriquée d'avance : tout le son du jeu passe de 10 % à 0,7 %. Confirmé sur le ThinkBook et le S21 le jour même.
2. **Le S21 a planté en changeant de lieu.** Le navigateur gardait vivantes les pages quittées : après quatre lieux, 1 134 Mo de mémoire graphique. Un lieu qui s'ouvre fait maintenant jeter les autres : 380 Mo.

L'outil de la V3.1 compare deux versions par le Wi-Fi de la maison. Depuis le dossier de la V4 :

```powershell
python outils/balade/telephone.py --ref "D:\Business\Claude Code\Maps Japon\.claude\worktrees\balade-v3.1\site"
```

Il donne l'adresse à ouvrir sur le téléphone. Dans l'ordre :

1. **L'ouverture** de Tsubosaka, puis de Beppu : V3.1 et V4 à la suite, tout seul.
2. **Dix minutes de marche automatique** à Beppu, en qualité « Auto ». C'est l'essai le plus important.
3. **La marche libre** à Himeji (pont, porte, cour), Itsukushima (plage, torii) et Yakushima (pont, grand cèdre).
4. À l'œil : le téléphone chauffe-t-il ? L'image devient-elle floue ? Une page se recharge-t-elle toute seule ?

Les résultats reviennent seuls sur le PC ; `python outils/balade/telephone.py --bilan` les affiche.

## Avis sur la consigne

| Demande | Avis |
|---|---|
| Une direction, pas une image à copier | Juste. La planche a surtout servi pour les couleurs, le poids des toits et l'épaisseur des façades |
| Commencer par Beppu | Juste : tout ce qui a été appris là (lattes, papier ambré, portes en creux) a resservi à Dōgo et Isaniwa |
| Visiteurs identiques au pixel | Exigeant et très utile : c'est ce qui a trouvé l'écart du Pavillon d'or |
| Revoir les 17 lieux | Utile, mais pas à égalité : les forêts et les rues y gagnent beaucoup, le sable et la neige presque rien |
| Des fichiers de référence importés | Pas nécessaire : tout reste fabriqué par le code, aucune ressource ajoutée |

## L'essai de Gokayama : les formes et la caméra (26/12/2026)

Demandé par le propriétaire (« j'aimerais qu'on aille encore plus loin pour se rapprocher des rendus des planches », puis « commencer Gokayama avec la nouvelle caméra »). Un seul lieu, dans le style doux, en essai. S'il ne convainc pas, on s'arrête là.

| Ce qui change | Avant | Essai |
|---|---|---|
| La caméra, téléphone tenu droit | champ 62°, le sol prend près de la moitié de l'image, pas de ciel | champ 71°, plus basse, elle vise plus haut : maisons, montagne et ciel. Menu, « Caméra (essai) » : Avant / Nouvelle |
| L'arrivée | un pré vide | deux grandes maisons de part et d'autre du chemin, un ruisselet bordé de galets, un grand cerisier |
| Les toits | des perches croisées sur le faîte | des rouleaux de paille, un chaume plus clair, un pignon brun |
| La montagne | une pente brune, des arbres épars | une forêt de cimes rondes et de cèdres, jusque sur les falaises |
| Le bord des chemins | une herbe rase | herbes hautes, marguerites, buissons ronds, grandes feuilles, deux cerisiers de plus |
| Le ciel | des nuages cachés par la montagne | des nuages au-dessus des crêtes |

Mesures sur ce PC (écran de téléphone simulé, 624 × 1350, qualité Élevé), comparées au commit `4d64971` :

- coût d'une image pour la carte graphique : ×0,97 au départ, ×1,04 et ×1,06 plus loin ; environ 15 % de triangles en moins ; une quinzaine d'appels de dessin en plus. La forêt lointaine était dessinée par quarts entiers : elle l'est par seizièmes ;
- ouverture, processeur ralenti 4 fois : 4,2 s contre 4,0 s (trois essais de chaque) ;
- grésillement en marchant, contre la V3.1 : 2,1 % contre 3,2 % ; 2,7 % contre 2,0 % ; 7,8 % contre 6,9 % à l'arrivée. Au ralenti, l'arrivée en a deux fois plus (1,5 % contre 0,7 %) : l'herbe haute et les pétales ;
- contrôles : image des visiteurs identique au pixel près (5 lieux), 17 lieux ouverts sans erreur, 56 actions sur 56 atteignables, aucun toit qui flotte, aucune face superposée visible.

**Validé par le propriétaire le 26/12/2026, sur son téléphone** : « Oui cette fois avec la caméra et les détails c'est beaucoup mieux ».

Mesures du même jour sur ses trois appareils (style doux, qualité « Auto ») :

| Gokayama, dix minutes de marche | S25 | S21 | ThinkBook |
|---|---|---|---|
| Images par seconde, moyenne (minute la plus basse) | 60 (58) | 47 (42) | 47 (40) |
| Pauses de plus de 100 ms | 2 | 71, dont 51 dans les trois dernières minutes | 0 |
| Image dessinée | 576 × 1102 du début à la fin | de 357 × 663 à 518 × 963 | 1440 × 659 du début à la fin |
| Au dos, à la fin | froid | tiède | tiède |

| Gokayama, l'ouverture (V3.1, puis essai) | S25 | S21 | ThinkBook |
|---|---|---|---|
| Premier pas, première visite | 2,9 / 3,6 s | 14,1 / 14,9 s | 7,4 / 9,5 s |
| Premier pas, retour | 1,8 / 1,8 s | 4,3 / 7,3 s | 3,4 / 3,9 s |
| Images par seconde, les dix premières secondes (première visite) | 60 / 60 | 39 / 30 | 26 / 24 |

- Au-dessus des 30 images par seconde visées pendant les dix minutes, partout. Mais au départ, à finesse d'image égale, l'essai est plus lourd que la V3.1 sur le S21 (39 → 30), avant que la qualité automatique n'allège. L'essai passait en second, sur un téléphone déjà tiède : une partie de l'écart peut venir de là.
- **Le son** : aucune coupure sur le ThinkBook. Sur le S21, des coupures pendant les deux premières ouvertures seulement : les deux pages de la V3.1, qui a encore l'ancienne musique (l'ordre des essais le montre). Aucune dans les pages de la V4 ni pendant ses dix minutes de marche : la musique fabriquée d'avance est confirmée sur les deux appareils.
- Aucun plantage signalé cette fois ; un passage par quatre lieux différents à la suite n'a pas été refait.

**La nouvelle caméra ne se pose pas telle quelle ailleurs** (l'arrivée des seize autres lieux photographiée avec les deux) : elle va à Himeji ; à Itsukushima, Aogashima, Motonosumi, Takachiho et au Pavillon d'or, elle rapetisse le sujet et remplit la moitié de l'écran de ciel vide. Le cadrage se règle lieu par lieu, avec ses formes.

Ce qui reste faible : au milieu du village le terrain n'a pas changé de forme ; adossé à une maison, le voyageur remplit l'image (comme avant contre les autres murs).

## Beppu, Himeji et Itsukushima : premières versions (26/12/2026)

Demande du propriétaire : « Oui, lance les trois lieux en même temps et refais l'ogre rouge à Beppu aussi ». Même méthode qu'à Gokayama : des formes refaites près du chemin, une caméra réglée par lieu, le style doux seulement. Premières images à montrer, puis son avis avant les détails.

- **Beppu** : départ face à une grande boutique au toit à croupes, jardin de vapeur, grand cerisier au-dessus de la rue, trois camphriers, lampadaires de bois et de papier, ogre rouge sculpté dans Blender.
- **Himeji** : le donjon entier dès le pont, porte Ōtemon à large toit, douves turquoise, soubassement évasé, cerisiers sculptés dans Blender, pins taillés, azalées.
- **Itsukushima** : départ au bord de l'eau, la galerie sur ses pilotis à gauche, le torii entier dans la baie, deux daims, une branche de cerisier, le village sur l'autre rive.
- **Dans tous les lieux (style doux)** : le bord des feuillages est découpé moins large. Avant, des lambeaux de feuilles flottaient à côté des arbres. Ça grésille aussi moins : de 4 à 34 % selon la vue. La jarre des talents est tournée d'une seule pièce.

### La règle des formes (propriétaire, 26/12/2026)

« Je ne veux plus voir ces problèmes de morceaux pas attachés entre eux et éviter à tout prix les constructions par blocs ». Puis, sur l'ogre : « Garde l'ogre comme ça, continue les trois lieux. Quand tu utilisera blender pour modéliser un éléments n'oublie pas de garder en tête le style et la DA diorama × animé ». Un personnage, un animal, un arbre, une statue se sculptent donc d'un seul tenant dans Blender (`outils/balade/blender/`), dans le style de la balade. Les bâtiments restent faits par le code, leurs pièces jointes.

### Contrôles, sur ce PC seulement (carte RX 7900 GRE, Edge sans fenêtre)

| Contrôle | Résultat |
|---|---|
| Version des visiteurs (`identique.py`, 4 lieux) | 0 pixel d'écart sur 12 vues |
| Les 17 lieux s'ouvrent (`tous.py --dev`) | aucune erreur |
| Toits (`toits.py --doux`) | 177 toits, 0 qui flotte |
| Tournées des passants, style doux (`chemins.py`) | rien à Himeji ni à Itsukushima ; à Beppu, un promeneur en yukata se bloque sous l'averse vers (34,6 ; −4,8), selon le tirage : déjà vrai sans le style doux, pas corrigé |
| Coût d'une image, qualité élevée, avant = commit 1539268 | Beppu ×0,97 à 1,04 ; Himeji ×1,02 à 1,13 (le pont) ; Itsukushima ×0,94 à 1,03 ; Gokayama ×1,00 |

Pas fait : aucun essai sur un vrai téléphone.

### Ce qui reste faible

- Beppu : le camphrier tout proche garde un contour un peu anguleux ; les pierres des bassins se lisent peu.
- Itsukushima : les daims sont encore assemblés de volumes (`creerDaim`), la branche du cerisier est en boules ; le sable reste nu par endroits.
- Himeji : les pins et les azalées viennent du code, pas de Blender.

## Les arbres et les daims sculptés (26/12/2026)

Validation du propriétaire sur la direction des trois lieux, et la suite : « Oui, continue avec les daims, le cerisier et les pins, tu peux aussi faire varier les types d'arbres comme les cerisiers ect dès que tu as finis tu pourra continuer à faire pareil pour les lieux suivants ».

- **Dix-huit arbres** sculptés dans Blender : six cerisiers (deux vieux arbres larges, un pleureur, un jeune, un à fleurs doubles, celui de la plage d'Itsukushima), quatre pins, trois feuillus, deux érables, trois cèdres. Un tronc à racines et une cime d'une seule peau. L'essence change selon la place de l'arbre : deux voisins ne se ressemblent plus.
- **Dans quinze lieux d'un coup** (tous sauf les Trente Bouddhas et Tottori, qui n'ont pas ces arbres) : l'atelier les dessine à la place des anciens, dans le style doux seulement. Aogashima, Udo et Yakushima n'ont que les feuillus ; leurs autres arbres ne changent pas.
- **Les daims** d'Itsukushima, d'une seule peau : une biche à l'arrivée, un cerf debout dans la mer.
- On ne marche pas dans les racines : l'obstacle au pied d'un arbre suit la sculpture.

| Contrôle, sur ce PC seulement (RX 7900 GRE, Edge sans fenêtre) | Résultat |
|---|---|
| Version des visiteurs, 14 lieux (`identique.py`) | 0 pixel d'écart sur 42 vues |
| Les 17 lieux s'ouvrent (`tous.py --dev`) | aucune erreur |
| Coût d'une image, qualité élevée, avant = commit 8969be9 | Gokayama ×0,97 ; Takachiho ×0,89 ; Pavillon d'or ×1,01 ; Nagoro ×0,98 ; Himeji ×0,96 ; Tsubosaka ×0,95 |
| Tout reste atteignable (Takachiho, Nagoro, Gokayama) | oui (le miroir de Takachiho : en barque, comme avant) |

Pas fait : aucun essai sur un vrai téléphone ; les toits (`toits.py`), les tournées sous la pluie (`chemins.py`) et le grésillement (`gresille.py`) n'ont pas été repassés depuis les arbres.

## Les lieux suivants : premières versions (26/12/2026)

Même méthode que Beppu, Himeji et Itsukushima, sur le « tu pourras continuer à faire pareil pour les lieux suivants » du propriétaire : une arrivée qui montre le sujet dès la première seconde, une caméra réglée pour le téléphone droit (`lieu.cadre`), des formes sculptées dans Blender (`outils/balade/blender/<lieu>.py` → `site/balade/sculptures/<lieu>.js`), le tout en style doux seulement. Chaque lieu est relu sur images et renvoyé en retouche avant d'être montré.

| Lieu | Ce qui change | Ce qui reste faible |
|---|---|---|
| Pavillon d'or | le pavillon et son reflet sous un grand pin, rives et cascade refaites | beaucoup de ciel, l'île de gauche un peu nue |
| Takachiho | la cascade entière à l'arrivée, parois en colonnes de basalte, plus de mur de briques | la cascade presque cachée depuis la promenade ; sur PC, le muret du pont |
| Aogashima | forêt sculptée autour du cratère, arbre et ombre à l'arrivée, rangées de camélias | la route grise ; escalier et belvédère 6 à 10 % plus lourds |
| Motonosumi | arrivée sur la file des torii et la mer (plus sur le parking), rochers ronds, houle, flaques | parking vide ; piliers devant la caméra au dernier virage |
| Trente Bouddhas | gardiens de pierre d'une seule peau, cèdres géants, escalier moussu, arrivée face à la forêt | fougères pointues ; arrivée 31 % plus lourde |
| Udo | camphrier et dalles à l'arrivée, bancs de roche rayés, voûte de la grotte, mer turquoise | l'étal de Sumi petit à l'arrivée ; le fond de la grotte noir la nuit (déjà avant) |
| Yakushima | cèdres millénaires d'une seule peau, forêt fermée aux troncs hauts, brume et rais, clairière de mousse, banian au port ; plus léger dans toutes les vues mesurées | goudron de la route ; un peu de ciel au portique et au pont ; scènes animées pas rejouées |
| Tottori | arrivée en haut de l'escalier, sur le sable, sous un grand pin, avec l'abri des chameaux et la mer ; chameaux et caravane d'une seule peau ; versants dorés et à l'ombre ; oasis refaite, sans miroir | la grande dune reste plate vue de l'entrée ; le musée du sable n'a pas été retouché ; pas de version légère des chameaux |
| Iiyama | grand chat de neige qui salue (mon ajout, à valider), bannière et lampions, montagne à plis et ravins, cèdres enneigés, dragon, vieux au chapeau, Jizō et daruma sculptés d'une seule peau, huttes rondes, traces de pas | on ne voit pas les stands de la fête à l'arrivée ; traces à facettes tout près de la caméra ; duel de sumo pas rejoué à sa nouvelle place |
| Tsubosaka | arrivée dans la grande allée, sous un cerisier : la porte des Niō à gauche, le grand Bouddha au-dessus des arbres ; quatorze statues sculptées d'une seule peau, visages repris ; dalles variées, mousse et pétales ; 24 à 34 % de triangles en moins | sur un écran large, la tête du grand Bouddha est coupée ; vers le milieu de l'allée, le bas de l'image reste surtout du dallage ; shamisen, nuit du jardinier, lunettes, marche les yeux fermés, cloche, poupées et grotte pas rejoués |
| Dōgo | arrivée sur la place, face à l'horloge et au bain de pieds qui fume ; l'établissement de bains vu en entier, toits, tour, héron et entrée (sur sa place, la caméra recule) ; vapeur, rigole d'eau chaude, dalles variées, camphriers ; toutes les vues plus légères | la nuit, le héron reste sombre ; dallage régulier dans la cour de l'annexe ; deux bancs de la cour ont la vue bouchée (déjà avant ? pas vérifié) ; cuivre vert-de-gris : un choix de ma part, le vrai cuivre, refait en 2024, serait encore brun (à trancher) |
| Isaniwa | l'escalier en entier dès l'arrivée, la porte tout en haut, sous un grand camphrier ; maisons basses, marches usées et moussues, lanternes, forêt ; en haut, la ville, la colline et le château de Matsuyama, la mer ; 25 à 47 % de triangles en moins | le château et la mer sont plus proches qu'en vrai, pour se voir sur un téléphone (direction du château vérifiée par ses coordonnées) ; feuilles tombées en losanges ; plafond qui remplit le haut de l'image dans les galeries ; l'hiver, les marches prennent peu la neige |
| Nagoro | l'arrivée sous un grand cerisier, accueilli par des épouvantails (une voyageuse qui salue, trois autres sur un tronc) ; tous les épouvantails sculptés d'une seule peau (38 formes Blender) ; vallée avec ses versants, ses cèdres et sa brume ; route rapiécée mangée d'herbe, murs de pierres sèches ; soleil et poussière dans la classe et le gymnase | presque toutes les vues plus légères (le pont : autant d'appels qu'avant) ; caméra plus basse dedans (`CADRE` changé par le lieu) ; les bouquets de feuillus au loin font un peu « mousse », surtout sous la neige |

**L'étal de Sumi.** Quand le départ d'un lieu bouge, l'étal doit rester visible dès l'arrivée (règle du propriétaire du 20/11). Il a donc bougé en style doux à Motonosumi (à la place d'un banc), aux Trente Bouddhas, à Udo et à Tottori ; il n'a pas bougé ailleurs.

**La neige en hiver.** Sur les rochers et les branches sculptés, elle suivait chaque triangle et faisait des éclats de papier. Dans le style doux, elle suit maintenant la forme lissée (`styles.js`, `ns`). Regardé à Motonosumi, Udo et Takachiho ; visiteurs à 0 pixel d'écart à Udo et Himeji.

**Les congères d'Iiyama** cachaient les jambes du voyageur dans les ruelles du village. Une caméra qui monte n'y suffit pas (le talus est collé au dos : essayé, écarté). Le terrain s'efface donc lui aussi en pointillés autour du voyageur (`lieu.solPerce`, styles.js) : à Iiyama seulement, parce qu'un `discard` dans la matière du sol coûte cher sur téléphone. À mesurer avec la fluidité.

**L'eau dessinée, la nuit** : trop vive (le ruisseau de Dōgo luisait, turquoise), elle suit maintenant la nuit du lieu, sombre et bleutée (balade.js, `creerEauCourante`).

**La neige à plat** a maintenant le même ton que celle du sol (styles.js, `neigeFeuillage`, style doux) : à Tsubosaka, les dalles posées au bord de l'allée faisaient des plaques blanches aux bords nets.

**La caméra des écrans larges** (`lieu.cadre.large`, balade.js) : sur ordinateur et sur un téléphone couché, la caméra regardait trop vers le sol (à Himeji, le château ne se voyait pas à l'arrivée). Elle descend et vise plus haut, avec un réglage par lieu, dans les quatorze lieux faits. `?cadre=` accepte huit nombres (droit, puis large) ; `?cadre=avant` montre l'ancienne. Reste à mesurer : on voit plus de décor, donc plus de travail pour un portable modeste.

**Essayé puis écarté, à Tottori** : arriver au bord de l'oasis, au pied de la grande dune. L'image était plus grande, mais l'entrée, le pin et les chameaux restaient à plus de 100 m derrière. Règle : un départ peut bouger, il reste à l'entrée du lieu.

Contrôles faits lieu par lieu, sur ce PC : version des visiteurs à 0 pixel d'écart, toutes les actions atteignables. **Pas encore faits : la fluidité, les secrets joués du début à la fin, un vrai téléphone.**

### Les secrets et les petits jeux rejoués (26/12/2026, téléphone droit simulé, style doux)

Dix lieux rejoués avec les vraies touches (Yakushima, Udo, Trente Bouddhas, Motonosumi, Tottori, Tsubosaka, Pavillon d'or, Takachiho, Aogashima, et un duel de sumo à Iiyama) : tous les secrets vont au bout, aucun décor ajouté ne bouche un accès. Dōgo, Isaniwa et Nagoro ont été joués avec leur propre parcours. Corrigé, style doux seulement :
- **le voyageur caché par la boîte du dialogue** (partout, un effet de la nouvelle caméra, qui le met plus bas) : la caméra vise plus bas tant qu'on parle (`vue.parle`), sur téléphone et sur ordinateur ;
- **Aogashima, la Voie lactée** : la tête du campeur remplissait l'image ; l'ancien cadre pour cette scène, tourné vers la Voie lactée ;
- **Udo, la hutte** : la caméra est collée au voyageur par la paroi ; la hutte a sa propre vue pendant qu'on la regarde ;
- et trois défauts plus anciens : le visage du grand Kannon caché par un arbre (Tsubosaka), la caravane minuscule devant la lune et le chameau qui remplissait l'image à la fin de la promenade (Tottori).

Restent, plus anciens et mineurs : un poteau devant la cloche des Trente Bouddhas pendant la sonnerie, une barre pendant le lancer de pièce à Motonosumi, un toit de panneau dans la scène de l'éclipse à Takachiho, le panneau « ひんぎゃ » d'Aogashima selon le côté d'où l'on vient, un tronc devant la vieille pèlerine de Tsubosaka.

### Contrôles d'ensemble des 17 lieux (26/12/2026, ce PC : carte RX 7900 GRE, Edge sans fenêtre)

Version des visiteurs : 51 vues sur 51 sans un pixel de différence avec le commit 8969be9 ; les 17 lieux s'ouvrent sans erreur ; 484 toits, aucun ne flotte. La fluidité, mesurée depuis, est ci-dessous ; elle reste à vérifier sur de vrais appareils.

### La vitesse des 17 lieux, contre la V3.1 (26/12/2026, ce PC : carte RX 7900 GRE, Edge sans fenêtre)

**Une image** (carte graphique, écran de téléphone 624 × 1350, Élevé, vue du départ) : de ×0,73 (Pavillon d'or) à ×1,13 (Himeji), presque partout ×1,03 au plus. Cette carte est bien plus rapide que celle d'un téléphone : seul le rapport entre les deux versions compte.

**L'ouverture** (téléphone moyen simulé : processeur ÷4, 4G), première visite puis retour, en secondes. Les six lieux du bas ont été mesurés deux fois au lieu de trois : première visite plus incertaine.

| Lieu | V3.1 | V4 |
|---|---:|---:|
| Gokayama | 5,7 / 3,9 | 6,3 / 4,4 |
| Yakushima | 6,2 / 4,3 | 6,4 / 4,5 |
| Iiyama | 6,2 / 4,6 | 5,5 / 4,3 |
| Nagoro | 5,0 / 3,4 | 5,6 / 3,7 |
| Pavillon d'or | 6,1 / 4,5 | 6,4 / 4,6 |
| Tsubosaka | 5,5 / 3,8 | 6,3 / 4,0 |
| Beppu | 6,8 / 4,4 | 7,2 / 4,4 |
| Udo | 5,7 / 4,0 | 5,6 / 3,9 |
| Aogashima | 4,3 / 2,7 | 5,3 / 3,5 |
| Takachiho | 6,3 / 4,6 | 6,8 / 4,7 |
| Tottori | 6,6 / 5,0 | 6,6 / 5,0 |
| Dōgo | 4,5 / 3,0 | 5,1 / 3,3 |

Himeji, Itsukushima, Motonosumi, les Trente Bouddhas et Isaniwa n'ont pas été mesurés à l'ouverture. Une partie de l'écart vient des formes sculptées, 0,2 à 0,5 Mo de plus à recevoir.

Deux pannes silencieuses corrigées : à Yakushima et à Udo, un ouvrier du chantier tombait en panne, et la page refabriquait tout seule le décor (Yakushima : 17 s). `ouvriers.py` le vérifie maintenant dans les 17 lieux et les deux styles. La page ne refait plus non plus les calculs de formes dont elle n'a pas besoin ; `chantier_pareil.py` : le décor des ouvriers est le même que celui de la page seule, dans les 17 lieux.

**La mémoire des modèles** : de 44 Mo de moins (Isaniwa) à 11 Mo de plus (Beppu). La page de Tsubosaka avait planté une fois, sixième lieu d'une série dans le même navigateur, avant ces corrections ; la même série est repassée sans planter. La cause n'est pas prouvée.

**Le grésillement à la marche** (point de départ, écran large 960 × 540) : moins qu'en V3.1 dans 6 lieux (Beppu, Pavillon d'or, Takachiho, Aogashima, Trente Bouddhas, Iiyama), plus dans 11. Les pétales tombés, plus petits qu'un pixel au loin, faisaient le pire : ils se fondent maintenant en plaques roses. Tsubosaka : 7,9 → 6,6 % (V3.1 : 5,0), et au ralenti 3 250 → 1 951 clignotements (V3.1 : 2 541) ; Nagoro : 3,9 → 3,4 % (V3.1 : 2,2). Ailleurs, dans les six lieux regardés de près, ce sont surtout les contours des objets, plus nombreux : non corrigé.

## Journal

- 25/12/2026 : la V4 est finie sur la branche locale `balade-v4`, contrôlée sur ce PC, dans le style doux seulement. Rien en ligne, rien envoyé.
- Prochaine étape : ton avis sur les planches et les films, puis l'essai sur téléphone. La mise en ligne attend ton feu vert.
- 26/12/2026 : premiers essais sur un vrai téléphone, le Samsung S25 du propriétaire : 60 images par seconde pendant dix minutes à Beppu, téléphone froid ; Tsubosaka ouvert en 4,4 s.
- 26/12/2026 : verdict du propriétaire, la différence avec la V3.1 ne saute pas aux yeux (voir « En bref »).
- Prochaine étape, proposée et pas encore validée : changer les formes et la composition d'un seul lieu, jugé sur téléphone avant de toucher aux autres. Rien en ligne.
- 26/12/2026 : essais sur un S21 et un ThinkBook ; la musique fabriquée d'avance, la mémoire libérée d'un lieu à l'autre. Le propriétaire demande de se rapprocher davantage des planches et accepte la nouvelle caméra pour l'essai de Gokayama.
- 26/12/2026 : l'essai de Gokayama est fait (deux maisons, ruisselet, forêt, toits, nouvelle caméra), à poids à peu près égal, contrôlé sur ce PC. En local seulement, rien en ligne.
- Prochaine étape : l'avis du propriétaire sur son téléphone, puis étendre à d'autres lieux ou s'arrêter là.
- 26/12/2026 : le nouveau Gokayama est validé par le propriétaire sur son téléphone ; essais finis sur S25, S21 et ThinkBook, son confirmé. En local seulement, rien en ligne.
- Prochaine étape, proposée et pas encore validée : Beppu (la planche V4 le montre), avec son propre cadrage ; puis Himeji et Itsukushima.
- 26/12/2026 : Beppu, Himeji et Itsukushima ont leur première version, l'ogre rouge est validé par le propriétaire, les cerisiers de Himeji sont sculptés dans Blender. En local seulement, rien en ligne.
- Prochaine étape : l'avis du propriétaire sur les premières images, puis les détails (daims, camphriers, pins, cerisier d'Itsukushima dans Blender) et l'essai sur téléphone.
- 26/12/2026 : la direction des trois lieux est validée par le propriétaire ; les daims et dix-huit arbres sont sculptés dans Blender et plantés dans quinze lieux (commit local f96bb1e). Rien en ligne.
- Prochaine étape : la même méthode pour les lieux suivants, trois à la fois ; d'abord Aogashima, Takachiho et le Pavillon d'or.
- 26/12/2026 : premières versions du Pavillon d'or, de Takachiho, d'Aogashima, de Motonosumi, des Trente Bouddhas et d'Udo ; planches avant / maintenant envoyées au propriétaire, son avis attendu. Yakushima, Tottori et Tsubosaka en cours. En local seulement, rien en ligne.
- Prochaine étape : finir ces trois lieux, puis Iiyama, Dōgo, Isaniwa et Nagoro ; ensuite la fluidité, les secrets et l'essai sur téléphone.
- 26/12/2026 : les 17 lieux ont leur première version ; secrets rejoués, vitesse mesurée contre la V3.1, deux pannes d'ouverture et le grésillement des pétales corrigés. En local seulement, rien en ligne.
- Prochaine étape : l'essai du propriétaire sur ses téléphones et son avis sur les treize derniers lieux.
- 27/12/2026 : essai libre du propriétaire sur son S25 (Tsubosaka, Yakushima, Iiyama), aucune erreur. Deux décisions : le grand chat de neige qui salue à l'entrée d'Iiyama reste ; les toits en cuivre de Dōgo restent verts.
- 27/12/2026 : à Yakushima, le port, les bateaux et des arbres avaient disparu (une règle de la V4 lisait les formes avant leur arrivée) : corrigé, et les 17 lieux contrôlés, rien d'autre de perdu ; l'intérieur de l'école de Nagoro se voit aussi de plus loin (commit local 624ad46).
- 27/12/2026 : les ombres scintillaient quand le soleil avance, le matin et en fin d'après-midi : corrigé (commit local ff659a8). Allers-retours clair-sombre en fin d'après-midi, réglage Élevé, écran de téléphone simulé : Gokayama 284 → 35, Dōgo 564 → 32, Beppu 291 → 44, Udo 277 → 44, Yakushima 129 → 17. À Itsukushima (53 → 53) et Aogashima (44 → 31), le reste vient des daims, des pétales et des feuilles.
- 27/12/2026 : toutes les lampes refaites dans les 17 lieux, chacune d'une seule pièce (commit local 09ebe86) ; 52 déplacées de plus de 9 cm, dont 35 de plus de 40 cm (dans un chemin, contre un poteau, un panneau ou un passant), une grande lanterne retirée dans la cour du haut de Tsubosaka (choix de Claude, à valider). Gardées : les lanternes de rue de Beppu et les lanternes de neige d'Iiyama. Visiteurs : 0 pixel de différence ; même coût par image et même temps d'ouverture. Vu au passage, en ligne depuis octobre : à Himeji, l'assiette du secret d'Okiku est cachée dans le pied d'une lanterne (corrigé dans le style doux seulement).
- Prochaine étape : l'essai du propriétaire sur son S25 (les ombres le matin et en fin d'après-midi, le port de Yakushima, les lampes la nuit), puis son feu vert ou ses corrections.
- 27/12/2026 : à Himeji, l'assiette du secret d'Okiku est maintenant tout en haut du donjon, sur l'autel d'Osakabe (demande du propriétaire : « corrige l'assiette de Himeji en ligne et fait en sorte qu'elle apparaisse en haut du château »). Publiée seule sur le site (commit 1fff3de sur main, sans rien de la V4) et reprise dans la V4. En arrivant en haut, la caméra montre l'autel ; les compagnons conseillent d'aller au donjon.
- Prochaine étape : inchangée, l'essai du propriétaire sur son S25 (ombres, port de Yakushima, lampes la nuit) ; sa réponse sur la lanterne retirée à Tsubosaka.
- 27/12/2026 : décision du propriétaire : « Laisse la lanterne de Tsubosaka retirée » (la grande lanterne de la cour du haut) : huit y restent, ne pas la remettre.
- Prochaine étape : l'essai du propriétaire sur son S25 (les ombres le matin et en fin d'après-midi, le port de Yakushima, les lampes la nuit), puis son feu vert ou ses corrections.
- 27/12/2026, après-midi : dix minutes de marche à Tsubosaka, style doux, « Auto ». S25 : 60 images par seconde, froid. S20 FE : 29,5 (de 32 à 28 selon la minute), 26 % d'images au-delà de 33,3 ms, 21 pauses, tiède, économie d'énergie coupée (le propriétaire l'a confirmé) ; l'automatique est descendu au dernier palier (328 × 620). Ces deux essais ont tourné sur la version de midi (l'outil gardait en mémoire les fichiers déjà servis, corrigé) : les ombres et les lampes d'après n'y étaient pas. Sur ce PC, Tsubosaka ne demande pas plus que Beppu (658 000 triangles par image contre 1 063 000 au dernier palier, processeur pareil) : la cause se cherche sur le téléphone, avec le nouvel essai « Chercher ce qui freine ».
- Prochaine étape : cet essai sur le S20 FE (une minute et demie), puis alléger ce qui coûte ; revoir les ombres, le port de Yakushima et les lampes sur la nouvelle adresse (port 8151).
- 27/12/2026, 16 h : le S21 à Tsubosaka, style doux, « Auto », version à jour (ombres et lampes comprises). Dix minutes de marche : 53 images par seconde (58 les trois premières minutes, 45 à la plus lente, la quatrième), 4,4 % d'images au-delà de 33,3 ms, 37 pauses dont 16 dans la quatrième minute, image gardée à 85 % (489 × 909), palier 3, tiède. La note du 26/12 « trop lourd pour le S21, quelle que soit la version » ne tient plus. Le chemin fait 263 m, environ un tour par minute, et l'heure ou l'averse ne changent presque rien sur ce PC (846 000 à 916 000 triangles) : la baisse vient sans doute de la chaleur. « Ce qui freine », immobile : 60 images par seconde dans presque tous les essais, l'écran du S21 plafonne, l'essai n'apprend donc rien sur le S20 FE.
- Ouverture de Tsubosaka, S21 (un seul passage, la V4 en dernier) : première visite 14,6 s en V3.1, 16,0 s en V4 ; retour 3,7 et 6,3 s ; dix premières secondes 40,7 et 44,5 images par seconde, puis au retour 30,3 et 44,6. Sur ce PC, téléphone simulé, ouvriers ralentis 4 fois, deux passages : retour identique (2,6 et 2,7 s), mais première visite 10,0 à 10,2 s en V3.1 contre 13,0 à 13,1 s en V4. Le plus gros de l'écart est l'attente des ouvriers (2,8 → 4,5 s) : leur code est plus long à lire (1,95 → 2,65 s) et le décor plus long à fabriquer (6,3 → 8,1 s).
- Prochaine étape : « Chercher ce qui freine » sur le S20 FE ; si le propriétaire le veut, raccourcir la première visite de Tsubosaka.

### Ce qui freinait le S20 FE, et l'allègement (27/12/2026, fin d'après-midi)

Essai « Chercher ce qui freine » du S20 FE à Tsubosaka (Adreno 650, tiède, palier 6), images par seconde au départ / au milieu du chemin :

| Essai | Départ | Milieu |
|---|---|---|
| tel quel | 25,7 | 27,5 |
| sans rien dessiner | 59,5 | 60,2 |
| sans triangles | 60,2 | 60,2 |
| la moitié des triangles | 33,8 | 52 |
| sans ombres | 19,7 | 26,7 |
| la moitié des points | 23,5 | 34,7 |
| sans l'interface | 19,9 | 27,7 |
| tel quel, à la fin | 19,3 | 26,4 |

C'est donc le nombre de triangles. Le sol, les forêts et la nappe d'eau étaient d'un seul morceau chacun, dessinés en entier même derrière le joueur. Corrigé dans le style doux (`site/balade/carreaux.js`) :
- le sol et les grands morceaux du décor sont coupés en carreaux de 7 000 triangles au plus, rangés par les ouvriers ; seuls ceux qui sont dans l'image sont dessinés ;
- la nappe d'eau perd ses cases sous la terre (Gokayama : 115 000 triangles pour un ruisseau qui en demande 2 900) et se coupe de même.

Triangles par image au palier 6, moyenne de douze vues (`outils/balade/carreaux.py`) :

| Lieu | Avant | Après | | Lieu | Avant | Après |
|---|---|---|---|---|---|---|
| Itsukushima | 396 k | 276 k | | Udo | 851 k | 529 k |
| Aogashima | 603 k | 300 k | | Yakushima | 1 026 k | 569 k |
| Gokayama | 1 103 k | 578 k | | Tottori | 931 k | 467 k |
| Himeji | 661 k | 350 k | | Tsubosaka | 659 k | 452 k |
| Takachiho | 988 k | 524 k | | Iiyama | 822 k | 311 k |
| Pavillon d'or | 630 k | 347 k | | Dōgo | 777 k | 490 k |
| Beppu | 1 054 k | 647 k | | Isaniwa | 502 k | 407 k |
| Motonosumi | 623 k | 333 k | | Nagoro | 733 k | 511 k |
| Trente Bouddhas | 677 k | 428 k | | | | |

- Au départ de Tsubosaka, là où le S20 FE peine le plus : 918 k → 681 k, un quart en moins seulement. D'après l'essai, cela le mettrait autour de 30 images par seconde : à vérifier sur le téléphone.
- Prix : 10 à 90 appels de dessin de plus par image, soit 0,7 à 1,3 ms de processeur sur ce PC ralenti 4 fois (la carte graphique, elle, gagne 7 à 12 % à Tsubosaka et Beppu). Ouverture : 0,2 à 0,7 s de plus à la première visite (un seul passage), rien au retour.
- Image : la même. Restent l'ombre douce au pied des murs, tirée au hasard dans un autre ordre (Dōgo, Gokayama : invisible à l'œil), et l'écriture d'un panneau parfois dessinée un instant plus tard. Visiteurs : 42 vues sur 42 sans un pixel de différence avec 8969be9 ; ouvriers et décor « pareil » dans les 17 lieux.
- Deux fautes trouvées par ces contrôles avant d'arriver sur un téléphone : Aogashima et Motonosumi ne s'ouvraient plus ; chez les visiteurs, le trait d'encre se coupait au mauvais endroit.
- Écarté : retirer les faces des arbres lointains tournées vers l'arrière (4 % à Tsubosaka, 16 % à Beppu). S'il faut aller plus loin : les forêts à plus de 200 m, toujours dessinées en entier, et les habitants au loin (5 000 à 13 000 triangles chacun).
- Où on en est : l'allègement est fait et vérifié sur ce PC, en local, rien en ligne.
- Prochaine étape : sur le S20 FE, à Tsubosaka, refaire « Chercher ce qui freine », puis les dix minutes de marche ; si le propriétaire le veut, raccourcir la première visite de Tsubosaka.
