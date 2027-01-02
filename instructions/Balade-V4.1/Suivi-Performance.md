# Balade 3D · V4.1 · Suivi des performances

Plan suivi : « Plan-Claude-Balade-V4.1.md » (le propriétaire, 28/12/2026). Tout est local : branches `balade-v4.1` et `balade-son-memoire`, rien de poussé, rien de fusionné, rien en ligne.
Style concerné : « doux », en mode développeur. Les visiteurs (style « encre ») gardent exactement la même image.

## 1 · Réponses courtes

État au 29/12/2026, après le premier essai sur un vrai téléphone (S21, Tsubosaka, section 2 bis) et la correction qu'il a demandée. **La version corrigée n'est pas encore repassée sur un téléphone.**

- **Est-ce plus fluide ?** En marche, oui : dix minutes à 58,8 images/s sur le S21 (V4 : 53), trois fois moins de pauses. À nuancer : le réglage automatique était resté au plus léger. Au banc, la qualité légère demande 20 à 37 % de triangles en moins et chaque image 4 à 17 % de processeur en moins. Le S20 FE a répondu le 30/12 au soir : 29,0 images/s à Tsubosaka, 23,5 à Beppu, **sous les 30 voulues**. Depuis, ce qui est caché n'est plus dessiné (section 2 sexies) : un tiers de triangles en moins sur le PC. Que cela suffise au S20 FE reste *une hypothèse*, à vérifier sur lui.
- **Est-ce que ça s'ouvre plus vite ?** **Pas encore, si l'on veut aussi que ce soit régulier.** Un lieu livré d'un coup s'ouvre dans le même temps qu'en V4 ; livré en deux fois, il s'ouvre plus tôt, mais c'est cette façon qui faisait saccader le S21. Elle a été adoucie ; elle reste à l'essai (`?lots=2`), et le S21 choisira. Téléphone simulé, premier pas, deux passages :

| Lieu | V4 | V4.1, d'un coup (par défaut) | V4.1, en deux fois (essayée, retirée le 30/12) | puis lieu complet | retour, partout |
|---|---|---|---|---|---|
| Tsubosaka | 13,0 et 15,1 s | 12,8 et 13,2 s | 10,9 et 11,0 s | 15,8 s | 2,5 à 2,6 s |
| Beppu | 10,6 et 10,8 s | 9,9 et 10,3 s | 8,5 et 8,8 s | 14,1 s | 3,5 s |
| Himeji | 8,5 et 8,6 s | 8,4 et 8,6 s | 7,6 et 7,7 s | 10,4 s | 2,3 à 2,4 s |

  Avec deux cœurs lents seulement, à Tsubosaka : 14,0 s en V4, 14,3 s d'un coup, 12,6 s en deux fois (une pause de 108 ms, lieu complet à 20,0 s). La cible du plan (12 s sur le S21, contre 16) **n'est pas atteinte** par la façon retenue.
- **Est-ce stable ?** Au banc, oui : aucune fuite de mémoire sur 25 allers-retours, toutes les pannes provoquées sont rattrapées, l'image perdue revient. La mémoire de la page est un peu plus haute qu'en V4 (413 à 417 Mo contre 401 à 403). Sur le S21, aucune erreur ni plantage.
- **Quelle est la qualité minimale ?** Un nouveau mode « Léger » (palier 6). Il n'enlève aucun personnage, repère ou obstacle : 0,02 à 1,6 % des points de l'image changent par rapport au même palier sans les versions légères. Le mode Élevé garde la richesse de la V4 (≤ 0,4 %).

## 2 · Ce qui est mesuré, ce qui est supposé

- **Banc** : ce PC (i5-14600KF, Radeon RX 7900 GRE), Edge sans écran, processeur freiné 4 fois et ouvriers freinés autant. Il dit la vérité sur le processeur, les triangles, l'ouverture, les images ; il ne dit presque rien de la carte graphique d'un téléphone.
- **Téléphones** : seuls les résultats envoyés par le propriétaire comptent (`outils/balade/essais-telephone/`, hors de git). Au 29/12, la V4.1 n'a été essayée que sur le S21, à Tsubosaka (section 2 bis).
- **Une limite du banc, découverte grâce au S21** : le frein du navigateur endort chaque fil sans jamais les faire se disputer le processeur. Il ne pouvait pas montrer que nos ouvriers prenaient au jeu les cœurs du téléphone. On mesure maintenant aussi avec deux cœurs lents seulement (`coeurs.py`) : on y retrouve les durées du S21, mais pas ses saccades.
- Le S20 FE, relu (27/12, V4, Tsubosaka, 328 × 620, Adreno 650) : tel quel 25,7 images/s ; sans rien dessiner 59,5 ; sans les triangles 60,2 ; la moitié des triangles 33,8 au départ et 52 au milieu ; la moitié des points 23,5 et 34,7. **Fait** : son processeur suffit (12,6 ms par image), baisser la finesse ne lui rapporte rien au départ, enlever des triangles lui rapporte beaucoup.

## 2 bis · Ce que le S21 a dit (29/12/2026)

Galaxy S21, style doux, qualité automatique, Tsubosaka. V4.1 à la révision `005f0d6`, c'est-à-dire **avant** la correction de la section 3 (dernière ligne).

| Essai | V4 | V4.1 (`005f0d6`) | Avis |
|---|---|---|---|
| Dix minutes de marche, images/s | 53 (27/12) | **58,8** | mieux |
| Images de plus de 33 ms | 4,4 % | **0,7 %** | mieux |
| Pauses de plus de 100 ms en dix minutes | 37 | **13** | mieux |
| De la première à la dernière minute | – | 59,8 → 59,1 | tient en chauffant (dos tiède) |
| Qualité choisie toute seule | palier 3 | **palier 6**, le plus léger | **à corriger** : la comparaison ci-dessus est donc un peu faussée |
| Première visite, premier pas | 17,2 s | **13,5 s** | mieux |
| Les dix secondes suivantes | 52,2 images/s, 0 pause | **18,5 images/s, 19 pauses** | **à corriger** |
| Lieu complet | 17,2 s | 23,4 s | **à corriger** |
| Retour, parti après une dizaine de secondes | 3,6 s | **12,1 s** | **à corriger** |

**La cause, une seule pour les quatre défauts** : le lieu livré, les trois ouvriers continuaient ensemble à pleine vitesse (second lot, versions légères, puis sauvegarde). Ils prenaient les cœurs rapides ; le jeu saccadait ; la qualité automatique croyait le téléphone lent et enlevait tout, sans jamais y revenir ; et le décor, sauvegardé en dernier, n'était pas prêt pour le retour.

Le tour de quatre lieux sur le lot son et mémoire (8152) s'est déroulé sans erreur ni plantage, mais en style doux, pas dans celui des visiteurs. **Le propriétaire confirme (29/12) : le son ne s'est pas coupé**, alors même que le jeu tombait à 14, 24 et 15 images/s à Tsubosaka, Beppu et Yakushima, là où il se coupait avant. Le code du son ne dépend pas du style.

## 2 ter · Deuxième passage sur le S21 (30/12/2026, version corrigée `39108f1`)

Dix-neuf essais reçus, tous du S21 (le S20 FE n'a rien envoyé). Style doux, la nuit (00 h 41 à 00 h 59).

| Essai | V4 | V4.1, d'un coup | V4.1, en deux fois |
|---|---|---|---|
| Tsubosaka, premier pas (suite complète de 00 h 43) | 14,6 s | 14,2 s | 13,1 s |
| les dix secondes d'après | 56,1 images/s, 0 pause | **53,9 images/s, 0 pause** (18,5 et 19 pauses le 29/12) | 27,4 images/s, 17 pauses |
| retour | 3,3 s | **3,3 s** (12,1 s le 29/12) | 3,2 s |

- **Livraison : d'un coup, c'est tranché.** Le code « en deux fois » est retiré (30/12).
- **Dix minutes à Tsubosaka : 53,1 images/s, 4 pauses, aucune tranche lente, en belle qualité** (palier 1 puis 2, au lieu du plus léger le 29/12).
- **Tour de quatre lieux, téléphone déjà chaud : Beppu accroche encore**, 23,1 images/s et 34 pauses dans les dix secondes d'après l'ouverture. Tsubosaka 32,9 ; Yakushima 49,9 ; Himeji 53. Aucune erreur. (Le cinquième, Tsubosaka refait à neuf : normal, on ne garde que trois lieux.)
- La suite de 00 h 41 à 00 h 43 a été interrompue (page cachée, puis rouverte d'elle-même) : à ne pas compter.

**Beppu, ce qui est établi.** Le défaut est ancien (34 à 40 pauses la première minute le 26/12, V4, dans les deux styles). Écartés, mesures à l'appui : les pauses du processeur (aucune sur deux cœurs lents), la nuit, la vapeur, l'eau, les petits tampons réécrits, la mémoire. Ce qui reste : à l'arrivée, Beppu dessine **1,14 million de triangles** (Tsubosaka 0,87, Yakushima 0,96) ; au-delà de 0,9 million environ, même la carte de ce PC passe de 0,3 à 0,8 ms par image. Les versions légères ramènent à 0,64 million, mais sur deux cœurs lents elles n'arrivent que 11, 18 et 26 s après le premier pas. *Le lien avec le S21 est probable, pas prouvé : seul un nouvel essai le dira.*

**Ce qui a été corrigé (30/12, contrôlé sur le PC, à essayer sur le S21) :**

- le calcul des versions légères est trois fois plus court : une forme répétée (une couronne d'arbre) n'est simplifiée qu'une fois. Beppu 5,3 → 1,7 s de calcul, Tsubosaka 3,8 → 1,2, Yakushima 3,3 → 1,2 ;
- elles arrivent par petits paquets, à partir du premier pas : les habitants, puis ce qu'on a devant soi, le reste ensuite ;
- le lieu est gardé tout de suite : en repartant deux secondes après le premier pas, le retour prend 1 à 2 s (ce PC).

| Milliers de triangles par image, seconde par seconde (deux cœurs lents, qualité légère) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Beppu, avant (`39108f1`) | 1093 | 1082 | 1071 | 965 | 881 | 890 | 794 | 702 | 698 | 574 |
| Beppu, maintenant | 1046 | 951 | 788 | 624 | 595 | 599 | 594 | 575 | 578 | 573 |
| Tsubosaka, avant | 795 | 773 | 764 | 686 | 652 | 609 | 553 | 489 | 446 | 441 |
| Tsubosaka, maintenant | 760 | 698 | 558 | 489 | 454 | 447 | 443 | 438 | 441 | 440 |

Premier pas, même banc, médiane de trois : Beppu 9,7 s avant, 9,7 maintenant ; Tsubosaka 11,8 avant, 12,4 maintenant (11,9 au passage précédent, contre 12,1 : la même chose, à l'incertitude près). La première seconde reste donc presque aussi lourde qu'avant : si Beppu accroche encore, elle sera à regarder.

Essayé et écarté le même jour : alléger **avant** le premier pas (première seconde à 865 000 triangles au lieu de 1 046 000, mais l'ouverture dure une seconde de plus) ; garder le lieu après les versions légères (retour lent pour qui repart dans les dix secondes).

## 2 quater · Troisième passage sur le S21 (30/12/2026, 17 h, version `b2c9dbb`)

Douze pages reçues, toutes du S21 : Beppu (ouverture, retour), le tour de quatre lieux, dix minutes à Beppu. Aucune erreur. **Le S20 FE n'a rien envoyé.**

| Les dix secondes d'après l'arrivée | V4, le même soir | V4.1 | V4.1, la nuit du 30/12 (`39108f1`, téléphone chaud) |
|---|---|---|---|
| Beppu, première visite | 34,8 images/s, 14 pauses | 41,9 et 36,6 images/s, 10 et 12 pauses | – |
| Beppu, retour | 22,3 images/s, 18 pauses | **57,5 et 57,0 images/s, 0 pause** | – |
| Beppu, dans le tour | – | 41,2 images/s, 6 pauses | 23,1 images/s, 34 pauses |
| Tsubosaka, début du tour | – | 50,5 images/s, 1 pause | 32,9 images/s, 3 pauses |
| Yakushima, Himeji, Tsubosaka de nouveau | – | 47,2 ; 46,7 ; 54,4 (belle qualité) | 49,9 ; 53 ; 43,4 (qualité la plus légère) |

- **Retour à Beppu : réglé sur le S21. Première visite : mieux, pas réglé** (dix pauses de plus d'un dixième de seconde dans les dix premières secondes, la pire de 0,28 s).
- **Dix minutes à Beppu** : 57 à 60 images/s les deux premières minutes, puis le réglage automatique passe à 30 régulières (à 2 min 23 s) et finit par flouter l'image (345 × 642 points au lieu de 576 × 1070). 54 pauses de plus d'un dixième de seconde (V4, le 26/12 : 98).
- **La cause du flou, trouvée.** Les ralentissements notés par le téléphone reviennent toutes les 66 s environ, la durée d'un tour du robot, à l'entrée de la grande rue (x de 70 à 25) : l'endroit le plus chargé (253 appels de dessin et 28 peaux d'habitants par image, contre 85 à 170 et 12 à 25 ailleurs). Deux ou trois secondes lentes suffisaient à alléger toute la suite de la visite. **Corrigé** : à partir du palier 3, il faut quatre tranches lentes en trente secondes ; ou une vraie panne. Rejoué au simulateur (`qualite.mjs`, « S21, Beppu ») : finesse 80 % avant, 100 % après ; les autres appareils simulés passent, les plus modestes se règlent quatre à six secondes plus tard.
- **L'outil se trompait** : il comptait les rafraîchissements de l'écran, pas les images dessinées. Bridé à 30 régulières, il annonçait encore 58. Corrigé (`telephone.py`, `jalons.py`). Les 53,1 images/s de Tsubosaka (30/12, 0 h 45) restent justes : son journal ne montre aucune bride. Les 58,8 du 29/12 ne sont **pas sûres** : pas de journal. Les 57,8 de moyenne de ce passage non plus.
- Non prouvé : ce qui coûte vraiment à l'entrée de Beppu (appels de dessin, habitants ou triangles). L'essai 3, « chercher ce qui freine », lancé à Beppu, mesure justement cet endroit.

## 2 quinquies · Quatrième passage sur le S21 (30/12/2026, 18 h, version `dc5b6bf`, la sortie)

Deux essais de dix minutes, à la suite, dos du téléphone tiède, **tous deux du S21** (puce Mali-G78). Le S20 FE (Adreno 650) n'a rien envoyé depuis le 27/12. Aucune erreur. Ce sont les premiers essais qui comptent les images vraiment dessinées.

| Dix minutes | Images/s | Pauses de plus d'un dixième de seconde | Ce qui s'est passé |
|---|---|---|---|
| Beppu | 36,4 (30 bridées, sauf de 4 min 41 s à 7 min 7 s : 51 à 59) | 46 (V4, le 26/12 : 98) | image nette de 2 min 9 s à 9 min 15 s, puis floutée (345 × 642) |
| Tsubosaka | 33,5 (30 bridées jusqu'à 8 min 53 s, puis 56) | 32 | partie floue (403 × 749), nette à partir de 7 min 51 s |

- **30 images/s tenues dans les deux lieux**, mais ce téléphone fait mieux : 53 à Tsubosaka la nuit d'avant.
- **La cause.** La visite de 17 h s'était finie au plus bas (palier 6, bridé, flou). Le réglage repartait de là, ne rendait la netteté que cran par cran (une minute et plus), et les effets et les formes jamais : palier 6 pendant vingt minutes, même à 59 images/s.
- **Corrigé** (`qualite.js`) : 1) tombé plus bas que le palier 3, le jeu essaie le palier 3 au départ de la visite suivante ; si cela ne tient pas, il reprend sa place et n'essaie plus au départ avant trois heures ; 2) pareil en pleine visite, après trente secondes à l'aise sans la bride, puis de plus en plus rarement ; 3) la netteté revient par un, deux, puis quatre crans. Trois appareils simulés de plus ; tous passent (`qualite.mjs`). Dans le vrai jeu, sur le PC : départ net au palier 3 à Beppu, Tsubosaka et Nagoro, avec la mémoire laissée par le S21 ; remontée en pleine visite au bout de 33 s, sans image de plus de 11 ms. **Non testé sur téléphone.**
- Non expliqué : le mauvais moment de Beppu entre 8 et 10 minutes (une pause de 0,6 s, 77 ms par image). La chaleur est possible, pas prouvée.

## 2 sexies · Le S20 FE (30/12/2026, 18 h 30, version `0babfac`), et ce qui est caché n'est plus dessiné

Deux essais de dix minutes, tous deux du S20 FE (puce Adreno 650), dos du téléphone tiède, aucune erreur, 273 Mo. Premiers résultats de la V4.1 sur ce téléphone.

| Dix minutes | Images/s | Pauses de plus d'un dixième de seconde | Ouverture (première visite) | Verdict |
|---|---|---|---|---|
| Tsubosaka | 29,0 (25,7 la première minute, puis 28,4 à 29,8) | 50, dont 38 la première minute | **36,0 s** (V4, le 27/12 : 17,3) ; lieu complet à 71 s | presque |
| Beppu | **23,5** (22,0 à 24,3 selon la minute) | 342 (4 373 images de plus de 50 ms) | 11,5 s ; lieu complet à 19,3 s | **à corriger** |

Dans les deux cas le jeu était déjà au plus léger (palier 6, 328 × 620). Baisser encore la finesse n'aurait rien rendu : cette puce est freinée par les triangles (section 2).

- **La cause, mesurée sur le PC** : une grande part des triangles donnés à la carte graphique appartient à des morceaux tout entiers derrière une maison, un mur, une colline. Le long du chemin du robot : 204 000 sur 405 000 à Beppu, 172 000 sur 287 000 à Tsubosaka.
- **Fait** (`caches.js`, nouveau) : la carte graphique dit elle-même si un morceau se verrait (une maquette invisible de quelques colonnes, faite par les ouvriers avec les carreaux) ; trois « non » de suite, il n'est plus dessiné ; un « oui », il revient. Il garde son ombre. Les ombres qui ne peuvent pas tomber dans l'image ne sont plus calculées non plus. Les carreaux du décor sont deux fois plus petits (`carreaux.js`, 3 500 triangles), pour en cacher davantage.
- **Effet (PC, qualité la plus légère, le robot qui marche et court)** :

| Triangles par image | Beppu | Tsubosaka |
|---|---|---|
| l'image, avant → maintenant | 513 000 → 307 000 | 354 000 → 225 000 |
| les ombres (une image sur deux), avant → maintenant | 170 000 → 114 000 | 113 000 → 79 000 |
| les deux ensemble, en moyenne par image | 600 000 → 365 000 (−39 %) | 411 000 → 266 000 (−35 %) |
| à l'arrivée, ombres comprises, 1re seconde | 1 029 000 → 786 000 | 777 000 → 629 000 |
| à l'arrivée, ombres comprises, 5e seconde | 594 000 → 222 000 | 456 000 → 326 000 |

  Processeur, freiné quatre fois, à Beppu : 4,3 → 3,4 ms par image. Ouverture, un seul passage sur deux cœurs lents : 12,7 → 12,9 s à Beppu, 11,7 → 12,0 s à Tsubosaka.
- **Est-ce que cela se voit ?** `caches_image.py` compare la même image avec et sans, une image sur trois, dans les 17 lieux, avec trois ou quatre images de retard de plus dans les réponses, et des tours brusques de la caméra : au pire 0,22 % des points (Gokayama), sauf à Himeji. **La limite connue** : là, sous la poutre de la grande porte, une mince bande du décor lointain peut revenir quelques images trop tard quand la caméra tourne d'un coup ou que la puce tarde à répondre (1,27 % des points au pire, dans 1 % des images d'un passage ; pas revu dans deux autres, de trente secondes). Trois défauts trouvés ainsi et corrigés : un morceau coupé par le bord de l'image arrivait en retard quand la caméra tourne ; un tronc traversé par la caméra faisait disparaître tout le fond un instant ; un passant qui tient un objet de plusieurs mètres disparaissait trop tôt.
- **Estimation, pas une mesure** : environ 0,085 ms par millier de triangles sur cette puce. Beppu passerait de 42 à moins de 30 ms par image, donc 30 images/s. **Non testé sur téléphone.**
- **Une sécurité** : aucun téléphone n'a encore joué avec cette correction. Un témoin (un petit cube invisible, tout contre la caméra) doit d'abord être vu par la puce ; sinon rien n'est caché, et tout se dessine comme avant. Essayé avec de fausses réponses (toujours « rien », jamais de réponse, au hasard, toujours « vu ») : aucun morceau ne disparaît. Les 17 lieux comparés de nouveau avec elle.
- **Non expliqué** : les 36 secondes d'ouverture à Tsubosaka. C'était la première page ouverte par ce téléphone avec cette version ; Beppu, juste après, s'est ouvert en 11,5 s. Peut-être les matières, que la puce prépare la première fois. À revérifier avec « 1 · Ouverture ».

### Décision du propriétaire (30/12/2026, au soir) : fin des essais

« On considère que les tests sont bons car je ne pourrais plus refaire de tests pour le moment, je pense que l'optimisation est déjà pas mal pour l'instant. » L'optimisation s'arrête donc là pour cette sortie, avec 29,0 images/s à Tsubosaka et 23,5 à Beppu comme derniers chiffres du S20 FE. **La correction ci-dessus part sans avoir été essayée sur un téléphone** ; l'iPhone n'a jamais été essayé. Ce n'est pas encore l'accord de mise en ligne : il lui est demandé à part.

## 3 · Les lots, dans l'ordre

Chaque ligne : révision · problème · ce qui a été fait · effet mesuré · image · décision.

| Révision | Problème | Changement | Effet mesuré (banc) | Image | Décision |
|---|---|---|---|---|---|
| `9010e3c` | mesurer d'abord | outils : familles de triangles, son et mémoire, deux versions servies côte à côte | – | – | gardé |
| `6af2ff9` | le S20 FE est freiné par le nombre de triangles | versions légères du décor, du sol et des personnages, faites par les ouvriers après l'ouverture (meshoptimizer 1.3.0, MIT), choisies à chaque image selon l'écart à l'écran | triangles par image, qualité légère : Beppu 807 → 512 k, Gokayama 631 → 433, Tsubosaka 542 → 376, Yakushima 711 → 517 | qualité légère : 0,02 à 1,6 % des points changent ; qualité haute : ≤ 0,4 % | gardé |
| `326755f` | l'adaptation montait et descendait sans fin | un seul module (`qualite.js`), 7 paliers, 30 images régulières plutôt que 40 irrégulières, un mode Léger ; les cartes du décor faites par les ouvriers | essais simulés (`qualite.mjs`) : stable, pointe isolée ignorée, ralentissement suivi, récupération lente | – | gardé |
| `0e5acad` | l'ouverture de Tsubosaka : 14,6 s en V3.1, 16,0 s en V4 (S21) | le lieu livré en deux fois : ce qui entoure le départ, puis le reste ; reprise si l'appareil perd l'image ; le monde garde sa vitesse même à 11 images/s | voir le tableau des ouvertures, section 1 (les premiers chiffres, 15,3 → 11,5 s, avaient été pris pendant qu'un jeu tournait sur le PC : retirés) | identique une fois complet (9 lieux) | gardé |
| `35e3863` | essayer sur les téléphones sans gêner le travail | `telephone.py --site` : une copie fixe | – | – | gardé |
| `2b9b22c` | trop de sommets recalculés ; mer et vapeur payées pour rien | triangles rangés pour la mémoire de la puce ; mer en grands éventails ; vapeur invisible écartée | sommets −12 à −21 % ; eau d'Itsukushima 113 → 24 k triangles, image entière 196 → 156 k ; vapeur : au pire endroit 0,124 → 0,121 ms (presque rien) | la même (différences : oiseaux, animaux) | gardé |
| `c994f7b` | défauts relevés par le plan, lieu par lieu | Beppu : un promeneur attendait sous la pluie devant un abri déjà occupé ; il en choisit maintenant un libre ; Trente Bouddhas : la cloche ne touche plus son poteau ; Motonosumi : les places du parking à la taille des voitures ; Aogashima : la route grise n'est plus d'un seul gris ; Tottori : la grande dune a des creux et des crêtes | promeneurs : `chemins.py` sans problème | ces cinq endroits seulement | gardé, à juger par le propriétaire |
| `1ec77f1` | la gare de Tottori clignotait de loin | les lattes de la tôle (3,5 cm) ne font plus d'ombre : elle était plus fine qu'un point de la carte des ombres | vue lente de la gare : 5691 clignotements en V4, 2455 maintenant (V3.1 : 256). Ce qui reste est l'ombre des feuillages sur le mur, pas un défaut | la tôle est la même | gardé |
| `81f7ba6` | l'image se figeait quand une matière servait pour la première fois ; une version légère abîmée arrêtait les suivantes | les matières d'un lieu compilées toutes ensemble pendant que le décor arrive (`compileAsync`, attendu au plus six secondes) ; chaque version légère est indépendante | Himeji : pauses de plus de 100 ms 2 → 0 ; durée d'ouverture presque inchangée (Beppu −0,1 s, Itsukushima −0,5 s) | la même | gardé |
| `a1db846` | le ménage de la mémoire tombait toutes les quatre images à Tsubosaka | obstacles et places des habitants lus sans créer d'objets jetables | jetés par image : Tsubosaka 609 → 152 Ko, Beppu 668 → 254, Gokayama 445 → 215 ; ménages pour 1200 images à Tsubosaka : 272 → 103 ; processeur par image (freiné 4 fois) : 5,5 → 4,6 ms, 7,3 → 6,2, 4,8 → 4,7, Himeji 4,2 → 4,0 | la même ; mêmes réponses dans 17 lieux (`obstacles_pareils.py`) | gardé |
| `583b3e7` | au pied d'un talus, la caméra montait dessus et on ne voyait plus que de l'herbe | si le terrain est derrière le voyageur, la caméra se rapproche ou suit la pente (`surLeRelief`) ; Trente Bouddhas : de vrais rangs de tuiles au lieu de rayures en éventail sur deux toits | 45 000 vues : 136 où le sol cachait le voyageur → 0 ; pas d'à-coup ajouté ; ≤ 0,07 ms par image ; toits : +0,2 % de triangles | 0 à 3 % des vues recadrées | gardé, à juger par le propriétaire |
| `31cf1b5` | deux petites scènes filmées derrière un objet | Motonosumi, lancer de pièce : la rampe n'est plus devant ; Takachiho, le miroir : le toit du panneau non plus | – | ces deux scènes | gardé, à juger |
| `e20aa3c` | sous l'averse, les trois promeneurs de Beppu restaient dehors : leurs quatre seuls abris étaient dans une cour où l'on n'arrive pas | un avant-toit étroit est accepté faute de mieux ; un toit inaccessible écarte ses voisins ; un passant ne coupe plus l'angle d'un mur en partant | Beppu 0/3 → 3/3 au sec, Isaniwa 1/2 → 2/2 ; aucun coût à l'ouverture | habitants sous la pluie seulement | gardé |
| `005f0d6` | l'étiquette de chargement restait vide environ cinq secondes sur un téléphone simulé | la page écrit « Chargement… » tout de suite, dans la langue du visiteur | – | l'écran d'attente, en mode développeur | gardé |
| 29/12 (l'enregistrement qui contient cette ligne) | le S21 : dix secondes saccadées après l'ouverture, retour lent, qualité bloquée au plus léger | un ouvrier à la fois après l'ouverture ; le décor sauvegardé d'abord, les versions légères ensuite, à part, reprises à la visite suivante ; livraison d'un coup par défaut ; la qualité enlevée pendant les travaux revient une fois, quand ils sont finis | deux cœurs lents : retour après 3, 6 ou 10 s de visite, 1,3 à 2,6 s (avant : 8 à 11 s à Tsubosaka) ; aucune pause ; quatre téléphones encombrés simulés | identique (17/17 lieux, 42/42 vues des visiteurs) | gardé, à confirmer sur le S21 |
| 30/12 (l'enregistrement qui contient cette ligne) | le S21 : Beppu accroche à l'arrivée (23 images/s, 34 pauses) | versions légères trois fois plus vite calculées, par petits paquets, ce qu'on a devant soi d'abord ; le lieu gardé avant le premier pas ; livraison en deux fois retirée | section 2 ter : Beppu allégé en 4 s au lieu de 10 ; ouverture inchangée | visiteurs : identique (42/42 vues) ; doux : mêmes écarts qu'avant (≤ 2,1 % des points à la qualité légère) | gardé, à confirmer sur le S21 |
| 30/12, nuit (l'enregistrement qui contient cette ligne) | le S20 FE : 23,5 images/s à Beppu, 29,0 à Tsubosaka | ce qui est caché n'est plus dessiné, ni les ombres hors de l'image (`caches.js`) ; carreaux deux fois plus petits | section 2 sexies : un tiers de triangles en moins, et moins de processeur | la même (≤ 0,22 % des points ; Himeji, un instant, 1,27 %) | gardé, à confirmer sur le S20 FE |

**Où en est chaque lot** (au sens du plan) :

- Marche, triangles, processeur (`6af2ff9`, `2b9b22c`, `a1db846`, `caches.js`) : 30 images/s tenues sur le S21 (sections 2 quater et 2 quinquies) ; **à corriger** sur le S20 FE (section 2 sexies), correction faite et **non testée sur téléphone**.
- Ouverture en deux fois (`0e5acad`) : écartée d'après le S21, retirée du code le 30/12.
- Arrivée à Beppu : retour **validé sur le S21** ; première visite améliorée, **à corriger** encore si le propriétaire voit la saccade.
- Réglage automatique (`326755f`) : corrigé trois fois d'après le S21 (sections 2 quater et 2 quinquies) ; la troisième correction est **non testée sur téléphone**.
- Tous les autres : **non testés** sur appareil.

### Essais abandonnés, et pourquoi

- **Animer moins souvent les habitants lointains** : leur animation ne coûte que 0,4 ms sur 12 au processeur. Pas d'effet visible à en attendre.
- **Retirer la découpe (« discard ») du décor** pour aider les puces des téléphones : les trois quarts du décor mêlent feuillages et murs dans le même morceau ; il faudrait doubler les appels de dessin. Remis à une mesure sur téléphone.
- **Enlever le lissage des bords** (4 échantillons par point) : 10 à 18 % de temps de carte graphique sur ce PC, mais des bords en escalier. Ajouté à l'essai « Chercher ce qui freine » pour que le S20 FE tranche.
- **Effacer les pétales au loin** pour calmer Gokayama et Motonosumi : aucun gain net, les brins d'herbe derrière clignotent autant.
- **Réduire le code** (esbuild, sur une copie) : le téléchargement passe de 991 à 691 Ko à Tsubosaka, mais l'ouverture de Beppu seulement de 8,1 à 8,0 s, et le retour n'y gagne rien. Il faudrait une étape de fabrication que le projet n'a pas : non retenu.
- **Quatre ouvriers au lieu de trois** : Gokayama 10,3 → 9,4 s (−9 %), Tsubosaka 9,9 → 9,4 s (−4 %). Prometteur, mais un quatrième ouvrier prend un cœur et de la mémoire sur un téléphone modeste : reste à trois, `?ouvriers=4` pour l'essayer.
- **La mer de Beppu** : allégée, mais elle n'est presque jamais à l'écran ; aucun gain dans la rue.

## 4 · Contrôles passés

- Visiteurs : `identique.py`, 42 vues des 14 lieux publics, 0 point différent de la V4 (refait à la dernière révision, `005f0d6`).
- `chantier_pareil.py` : décor des ouvriers = décor de la page, 17/17 lieux (doux), 4/4 (encre).
- `chantier_essais.py` (doux) : pannes d'ouvriers 17/17, lectures 34/34, gestes 9/9 au millimètre près, six changements de destination rapides, arrivées 4/4 sans un pas hors des barrières.
- `deux_fois.py` : abris, flaques, ciel, plan identiques en une ou deux livraisons (9 lieux).
- Refaits le 29/12 après la correction : décor identique 17/17, pannes 17/17, gestes 6/6, arrivées 4/4, image perdue, 42 vues des visiteurs sans un point différent.
- `image_perdue.py` : l'image perdue une fois, la balade reprend au même endroit ; deux fois, un message propose la carte.
- Mémoire de la page après ménage : 401–403 Mo en V4, 413–417 Mo en V4.1 ; 25 allers-retours montent et redescendent, pas de fuite.
- `son_memoire.py reprises` : trois lieux demandés coup sur coup, un autre lieu, retour en arrière du navigateur, page figée six secondes, téléphone couché puis debout. Le bon lieu à chaque fois, un seul son en marche, quatre boucles, aucune erreur (6/6 en doux, 6/6 sur la branche son et mémoire).
- `qualite.mjs` : 30 cas simulés, dont quatre téléphones encombrés à l'ouverture et le limiteur sur des écrans à 60, 75, 90, 120 et 144 Hz (Économie : 30 images/s à 60, 90 et 120 Hz ; 38 à 75 Hz ; 36 à 144 Hz).
- Port de Yakushima, quatre points de vue, quatre qualités : à l'arrivée et en revenant d'Udo, **0 point différent**, le même nombre de modèles et de triangles. Rien ne disparaît.
- Une planche de douze images en marchant, format téléphone debout : 17 lieux de jour, six lieux de nuit (Beppu, Tsubosaka, Gokayama, Dōgo, Isaniwa, Itsukushima). Aucune erreur, aucun défaut vu.
- Parcours complet (`tous.py`) des neuf derniers lieux : aucune erreur, rien qui manque, les 25 tableaux trouvés. Recette du monde vivant (`recette_lot3.py`) : O01 à O04, O06 à O08 sans défaut.
- Solidité : `toits.py`, 0 toit flottant dans 17 lieux. `caches.py` : Yakushima, Udo, Himeji, Dōgo, Iiyama sans rien qui manque ; Tsubosaka, 2 vues sur 360 où un détail minuscule manque au bord (0,3 % de l'image), invisible à l'œil. `coplanaires.py` : les toits rouges de Motonosumi ont deux surfaces l'une sur l'autre, comme en V4 ; rien ne se voit de près ni de loin, laissé tel quel.
- « Les pieds » (`pieds_dedans.py`), qui échouait à Tottori : il compte l'eau de l'oasis et de la mer, où l'on marche exprès jusqu'aux genoux (39 000 cases sur 43 000), les herbes, et les voitures ou les murets que l'on touche de près. Même total qu'en V4 dans les quatre autres lieux, à quelques brins d'herbe près. Les objets solides signalés (le car et les voitures de Motonosumi, la stèle de Tottori, le pavillon des Trente Bouddhas) arrêtent bien le voyageur : vérifié avec les règles du jeu et en marchant dessus ; l'outil compte aussi l'intérieur vide de leurs barrières.
- La pluie (`chemins.py`), huit lieux, plusieurs tirages : personne dans un mur, personne bloqué. À Takachiho, le randonneur reste dehors : il n'y a vraiment aucun toit à sa portée.
- **Alertes restées sans explication certaine** : `lectures` a dit une fois « des calculs faits trop tôt », pendant qu'un jeu et trois autres contrôles tournaient ; quatre passages propres ensuite. À Beppu, `deux_fois.py` trouve une fois sur deux 1 ou 2 valeurs différentes sur 420 938 dans la carte des endroits à ciel ouvert : arrondi de la carte graphique, supposé.
- À Beppu, au premier tournant de la rue, la caméra se rapproche du voyageur pendant environ une seconde : l'angle d'une maison est derrière lui. Pareil en V3.1 et V4 ; laissé tel quel, la caméra ayant été approuvée.
- La vapeur de Beppu, très blanche la nuit : la même qu'en V4. Ce n'est pas une régression ; c'est un choix laissé au propriétaire.

### Le scintillement, lieu par lieu

`gresille.py` : la même trajectoire, à résolution fixe, dans les deux sens, lentement puis à la vitesse du jeu, trois points de vue par lieu, à 15 h. Le tableau complet (408 lignes, avec la place et la direction de la caméra) est dans `scintillement-17-lieux.csv`. Ci-dessous, qualité élevée, vitesse du jeu : la part de l'image qui grésille, **V3.1 / V4 / V4.1**, en %. ▲ : nettement plus qu'en V3.1 ; ▼ : nettement moins.

| Lieu | au départ | au tiers du chemin | aux deux tiers |
|---|---|---|---|
| Itsukushima | 1,2 / 1,6 / 1,7 ▲ | 4,9 / 5,8 / 5,8 ▲ | 1,1 / 1,0 / 1,0 |
| Aogashima | 4,1 / 2,4 / 2,4 ▼ | 9,6 / 3,6 / 3,6 ▼ | 1,6 / 0,9 / 0,9 ▼ |
| Gokayama | 3,7 / 3,9 / 3,9 ▲ | 5,8 / 5,6 / 5,7 | 1,3 / 0,9 / 1,0 ▼ |
| Himeji | 1,4 / 1,5 / 1,6 | 1,6 / 1,0 / 1,0 ▼ | 0,5 / 0,5 / 0,5 |
| Takachiho | 1,9 / 1,7 / 1,8 | 1,6 / 1,2 / 1,3 ▼ | 0,9 / 0,5 / 0,5 ▼ |
| Kinkaku-ji | 3,2 / 2,1 / 2,1 ▼ | 1,1 / 0,8 / 0,8 | 0,9 / 0,6 / 0,6 ▼ |
| Beppu | 1,5 / 1,2 / 1,2 ▼ | 1,7 / 1,5 / 1,6 | 2,5 / 1,5 / 1,5 ▼ |
| Motonosumi | 2,3 / 3,0 / 3,0 ▲ | 2,0 / 2,6 / 2,6 ▲ | 7,7 / 8,2 / 8,2 ▲ |
| Trente Bouddhas | 2,2 / 1,4 / 1,5 ▼ | 0,6 / 0,3 / 0,3 ▼ | 0,1 / 0,3 / 0,3 |
| Udo | 1,8 / 2,0 / 2,0 | 1,1 / 1,1 / 1,1 | 1,5 / 1,5 / 1,5 |
| Yakushima | 1,9 / 1,3 / 1,4 ▼ | 1,2 / 0,6 / 0,7 ▼ | 1,0 / 1,0 / 1,0 |
| Tottori | 0,3 / 0,8 / 0,9 ▲ | 0,6 / 0,9 / 0,9 ▲ | 0,5 / 0,8 / 0,8 ▲ |
| Tsubosaka | 5,1 / 6,3 / 6,3 ▲ | 5,0 / 2,8 / 2,8 ▼ | 1,6 / 1,2 / 1,2 ▼ |
| Iiyama | 2,1 / 1,8 / 1,8 ▼ | 1,0 / 0,7 / 0,7 | 1,0 / 0,7 / 1,0 |
| Dōgo | 1,7 / 2,5 / 2,5 ▲ | 1,0 / 1,0 / 1,1 | 1,2 / 1,0 / 1,0 |
| Isaniwa | 1,0 / 1,7 / 1,7 ▲ | 0,6 / 1,0 / 1,0 ▲ | 1,7 / 1,5 / 1,6 |
| Nagoro | 2,4 / 3,7 / 3,8 ▲ | 6,8 / 2,4 / 2,4 ▼ | 1,9 / 1,0 / 1,0 ▼ |

- **La liste des onze lieux** du bilan V4 se retrouve au point de départ (dix sur onze ; Yakushima est maintenant meilleur que la V3.1). Plus loin dans la balade, la V4 et la V4.1 scintillent le plus souvent moins que la V3.1.
- **Une seule vraie faute de dessin** trouvée : la tôle de la gare de Tottori, corrigée. Une ombre plus fine qu'un point de la carte des ombres clignote toujours : règle à suivre pour la suite.
- **Ailleurs, la cause est la richesse ajoutée en V4** : fleurs, herbes et feuillages, dont les bords sont plus fins qu'un point de l'écran. Aux qualités basses ils s'effacent plus tôt. Motonosumi au départ en est le cas le plus net (2,3 → 3,0 %) : garder ces fleurs ou les alléger est un choix artistique laissé au propriétaire.
- Aucun flou général n'a été ajouté.

## 5 · Lot séparé : son et mémoire (branche `balade-son-memoire`)

Part de la version vraiment publiée (`d0f5803`, l'assiette de Himeji comprise). Deux fichiers changés, +159 / −45 lignes.

- `fec9d81` la musique est calculée d'avance : charge du fil audio 6,9 % en moyenne et 13,6 % au pire → 0,6 % et 1,5 %.
- `d6da9c0` un seul lieu gardé en mémoire : sur le circuit des cinq lieux, 713 → 2224 Mo en ligne, 833 → 1140 Mo corrigé ; carte graphique 725 → 2360 Mo contre 650 à 745 Mo.
- Image des visiteurs : 42 vues sur 42 identiques à la version en ligne.
- Contrôles : trois lieux demandés coup sur coup, retour du navigateur, page figée, rotation : 6/6.
- Lot : tour de quatre lieux fait sur le S21 le 29/12 (style doux), sans erreur, sans plantage et **sans coupure de son** (le propriétaire, à l'oreille) : **validé sur le S21, en style doux**. Non testé : le style des visiteurs, une longue partie, les autres téléphones.

### Décision du propriétaire (29/12/2026) : une seule mise en ligne

« On mettra tout en ligne en même temps » : la correction du son et de la mémoire ne part pas seule, elle attend les graphismes. Ce n'est pas encore l'accord pour mettre en ligne.

- **Rien à assembler.** La V4.1 contient déjà les deux corrections du lot : la mémoire à l'identique (`canalBalade`, dans `index.html`), la musique dans une version plus aboutie (elle laisse souffler l'image pendant qu'elle se fabrique). Elle contient aussi l'assiette de Himeji.
- **La version en ligne s'y ajoute sans conflit** (essai à blanc avec `origin/main` le 29/12) : seulement des vignettes et des données de la carte, rien dans `site/balade/`.
- La branche `balade-son-memoire` ne sert plus que de secours : à fusionner dans la V4.1, elle entrerait en conflit dans `musique.js`, pour rien. **Ne pas la fusionner.**
- **Tranché le 30/12 : « Oui, tout, avec les trois nouveautés »** — le monde vivant, le rôle du compagnon, et Dōgo, Isaniwa, Nagoro partent aussi. Quatre réglages gardent encore des choses en mode développeur, tous dans `balade.js` : `GRAPHISMES_EN_ESSAI` (style doux), `VIVANT_EN_ESSAI` (heure, météo, rencontres ; ne marche qu'avec le style doux), `ROLE_EN_ESSAI` (sumo et concours du compagnon), `EN_ESSAI` (Dōgo, Isaniwa, Nagoro).

### Les deux avis donnés avant cette décision

1. **Son et mémoire : oui.** Le son a tenu sur le S21 pendant le tour de quatre lieux du 29/12, le jeu étant pourtant très chargé. Le même tour dans le style des visiteurs serait une précaution, pas une condition. Petit, séparé, sans effet sur l'image, facile à défaire, et il corrige un défaut que les visiteurs ont aujourd'hui.
2. **Graphismes et technique (V3, V3.1, V4, V4.1 ensemble) : non, pas encore.** Le S21 a trouvé de vrais défauts à l'ouverture ; leur correction n'est vérifiée que sur le PC. Il manque l'ouverture refaite sur le S21, les dix minutes sur le S20 FE à Tsubosaka et à Beppu, et le jugement du propriétaire sur les treize derniers lieux.

## 6 · Qui fait quoi dans le code

| Rôle | Où | Règle |
|---|---|---|
| Décider de la qualité | `qualite.js`, un seul escalier de 7 paliers | personne d'autre ne change la finesse, les ombres ou les distances ; un palier n'enlève jamais un personnage, un repère ou un obstacle |
| Appliquer la qualité | `balade.js`, `appliquerQualite` | |
| Choisir la version fine ou légère d'un morceau | `niveaux.js` | ne change que la liste des triangles ; les obstacles, les secrets et les personnages lisent toujours les vraies formes |
| Ne pas dessiner ce qui est caché | `caches.js` ; la maquette de chaque morceau vient de `carreaux.js` | change `visible` le temps du dessin seulement ; dans le doute, on dessine ; seul ce qui ne bouge pas peut en cacher un autre |
| Fabriquer les versions légères | `alleger.js`, dans les ouvriers, après l'ouverture | meshoptimizer 1.3.0 ne se charge que là |
| Ouvrir un lieu | `chantier.js` (la page) et `chantier-ouvrier.js` (les ouvriers) | une livraison qui n'est pas du lieu demandé est jetée ; un ouvrier en panne est remplacé |
| Après l'ouverture | `index.html` (`tours`) donne les tours, `chantier-ouvrier.js` (`aSonTour`) travaille | un seul ouvrier à la fois ; sauvegarder avant d'alléger |
| Garder un lieu sur l'appareil | `chantier-ouvrier.js` (IndexedDB) | par lieu et par empreinte du code ; trois lieux au plus, les derniers visités ; jamais si la place manque |
| Reprendre après une image perdue | `reprise.js` | une fois : on reprend sur place ; deux fois en deux minutes : on propose la carte |
| La caméra et le terrain | `balade.js`, `surLeRelief` | seulement quand rien d'autre (toit, grotte, dune, barque) ne commande la caméra |
| Le chemin et l'abri des habitants | `chemins.js` | les vrais toits d'abord, un avant-toit étroit faute de mieux |
| Outils de mesure | `outils/balade/` | jamais chargés par un visiteur |

Règle ajoutée : **aucun tableau ni objet jetable dans ce qui tourne à chaque image** ; `jetables.py` les compte.

## 7 · Les dépôts GitHub consultés

Relevé le 28/12/2026. Un seul est utilisé dans le jeu ; aucun autre n'apporte ici un gain mesuré.

| Dépôt | Version, licence | Ce qu'on en retient |
|---|---|---|
| 3DTilesRendererJS | 0.5.5, Apache-2.0 | lu : sa file de priorités et son ménage par nombre et par octets. Nos lieux tiennent en trois ouvriers et trois lieux gardés : la même idée est déjà faite en quelques lignes (`POIDS`, `DEPART`, `GARDES`). Pas ajouté |
| webgl-memory | MIT | compte la mémoire demandée à la carte graphique. Nos mesures suivent déjà la mémoire de la page et celle du processus graphique du navigateur (`son_memoire.py`). Pas ajouté |
| Spector.js | 0.9.33, MIT | dissection d'une image. Remplacé par nos compteurs (`cout_image.py`, `familles.py`) qui donnent un coût par famille d'objets. Pas ajouté |
| three.js | r188 parue, r186 dans le jeu ; MIT | la compilation groupée (`compileAsync`) vient de là. Pas de changement de version pendant ce lot : il faudrait recontrôler tous les dessins |
| esbuild | 0.28.2, MIT | essayé sur une copie du site : 30 % de téléchargement en moins, aucun gain net à l'ouverture (section 3). Pas ajouté |
| size-limit | 14.3.0, MIT | inutile sans étape de fabrication ; un simple relevé des poids suffit |
| sharp | 0.35.6, Apache-2.0 | sans objet : l'ouverture ne charge aucune image, sauf l'icône du site |
| fonttools | 4.69.1, MIT | la police vient de Google Fonts, déjà découpée par morceaux |
| flatbush | 4.10.0, ISC | les obstacles pesaient 7 à 10 % du processeur par image ; en lisant la grille actuelle sans objets jetables, ce coût est déjà divisé par deux (Tsubosaka 0,45 → 0,21 ms, freiné 4 fois). Pas ajouté |
| eslint-plugin-compat | 7.0.2, MIT | pas d'étape de fabrication où le brancher ; à la place, repli testé (sans ouvriers, sans WebGL 2, sans réserve) |
| meshoptimizer | 1.3.0, MIT | **utilisé** : les versions légères du décor (`meshopt_simplifier.js`, dans les ouvriers seulement) |
| glTF-Transform | MIT | la balade n'a aucun fichier glTF : le décor est fabriqué par le code. Sans objet |

## 8 · Alterner les versions, revenir en arrière

Les trois versions sont sur le PC, chacune dans son dossier (`.claude/worktrees/`) :

| Version | Dossier | Branche ou révision |
|---|---|---|
| Témoin : la V4 | `balade-v4-temoin` | `4dbc1f4` (branche `balade-v4`) |
| Candidate : la V4.1 | `balade-v4` | branche `balade-v4.1` |
| Son et mémoire seuls, sur la version en ligne | `balade-son-memoire` | branche `balade-son-memoire`, partie de `d0f5803` |

**Essayer sur un téléphone** (même Wi-Fi que le PC). Une seule commande sert la V4.1 et son témoin, la V4 : la page du téléphone fait choisir la version, le lieu et l'essai. La commande affiche l'adresse à ouvrir ; Ctrl+C l'arrête ; chaque résultat arrive tout seul dans `outils/balade/essais-telephone/`.

```powershell
python -X utf8 -u "D:/Business/Claude Code/Maps Japon/.claude/worktrees/balade-v4/outils/balade/telephone.py" --port 8151
```

**Essayer le lot son et mémoire seul** (plus nécessaire depuis la décision du 29/12 : tout part ensemble, et la V4.1 contient déjà ces corrections), à une autre adresse :

```powershell
python -X utf8 -u "D:/Business/Claude Code/Maps Japon/.claude/worktrees/balade-v4/outils/balade/telephone.py" --port 8152 --site "D:/Business/Claude Code/Maps Japon/.claude/worktrees/balade-son-memoire/site"
```

**Tous les essais dans un tableau**, une ligne par essai, sans moyenne entre téléphones :

```powershell
python -X utf8 "D:/Business/Claude Code/Maps Japon/.claude/worktrees/balade-v4/outils/balade/telephone.py" --csv "D:/Business/Claude Code/Maps Japon/.claude/worktrees/balade-v4/outils/balade/essais-telephone/tableau.csv"
```

**Revenir en arrière.** Rien n'est en ligne : aujourd'hui, il n'y a rien à défaire. Après une mise en ligne :

- Lot son et mémoire : deux enregistrements indépendants. `git revert d6da9c0` rend la mémoire d'avant, `git revert fec9d81` la musique d'avant, puis un envoi sur `main`. Aucune sauvegarde de joueur n'est touchée : ni l'un ni l'autre n'écrit dans la mémoire du navigateur.
- V4.1, lot par lot, du plus récent au plus ancien : `git revert <révision du tableau de la section 3>`. Les versions légères et le nouveau réglage automatique sont aussi coupables à l'essai, sans rien défaire : `?qualite=eleve` (réglage fixe), `?chantier=direct` (sans ouvriers).

## 9 · Ce qui reste à essayer sur de vrais appareils

Depuis le 30/12/2026 au soir, le propriétaire a arrêté les essais : cette liste est pour plus tard et ne retient plus la sortie.

Adresse sur le même Wi-Fi que le PC : `http://ADRESSE-DU-PC:8151/`. Batterie au-dessus de 50 %, pas en charge, téléphone froid. La page fait choisir la version, le lieu, le style (déjà réglé sur « le nouveau, doux ») et l'essai ; le résultat revient seul.

| Priorité | Appareil | Essai | Ce que ça décide |
|---|---|---|---|
| 1 | S20 FE | Beppu, « dix minutes de marche », qualité automatique ; puis Tsubosaka (page rechargée d'abord) | est-ce que 30 images/s tiennent, maintenant que ce qui est caché n'est plus dessiné ? |
| 1 A | S20 FE | Tsubosaka, « ouverture » | les 36 s du 30/12 reviennent-elles ? |
| 1 bis | S21 | Beppu, « dix minutes de marche » | l'image part-elle nette, et le reste-t-elle ? (corrigé le 30/12 au soir) |
| 1 ter | S21 | Beppu, « chercher ce qui freine » | ce qui coûte à l'entrée de la grande rue |
| 2 | S20 FE | Tsubosaka, V4.1, « chercher ce qui freine » | faut-il alléger encore, et quoi (triangles, lissage des bords) ? L'essai compare aussi « tout dessiné, même caché » |
| 3 | S21 ou S20 FE | V4.1, « le tour de quatre lieux », en écoutant | le son et la mémoire tiennent-ils dans la version qui partira en ligne ? (le tour du 29/12 était sur le lot séparé) |
| 4 | S25, ThinkBook | dix minutes à Beppu, la nuit et sous la pluie | rien n'a été perdu sur les bons appareils |
| 5 | iPhone, s'il y en a un | Tsubosaka, rotation, verrouillage puis reprise | jamais essayé à ce jour |

`ouvertures-banc.csv` et `scintillement-17-lieux.csv`, à côté de ce fichier, donnent une ligne par passage. Le tableau des téléphones se fabrique avec la deuxième commande de la section 8.

## 10 · Journal

- 28/12/2026 · Où on en est : la V4.1 est finie et contrôlée sur le PC, en local (`005f0d6`), le lot son et mémoire aussi, à part. Rien n'est en ligne.
- Prochaine étape : les essais 1 à 3 de la section 9, puis le choix du propriétaire sur les deux mises en ligne.
- 29/12/2026 · Où on en est : premier essai sur téléphone (S21). La marche est très bonne ; l'ouverture saccadait et le retour était lent. Cause trouvée, corrigée et contrôlée sur le PC, en local. Rien n'est en ligne.
- Prochaine étape : refaire l'ouverture et les dix minutes à Tsubosaka sur le S21, puis le S20 FE. Le son a tenu pendant le tour (réponse du propriétaire, le même jour) : le lot son et mémoire attend son accord pour la mise en ligne.
- 29/12/2026 · Où on en est : le propriétaire décide que tout partira en ligne en même temps. Vérifié : la V4.1 contient déjà la correction du son et de la mémoire, et la version en ligne s'y ajoute sans conflit. Rien n'est en ligne.
- Prochaine étape : les essais 1 à 3 de la section 9, tous sur `http://ADRESSE-DU-PC:8151/`, puis son choix sur ce que « tout » contient, puis son accord.
- 30/12/2026 · Où on en est : deuxième passage sur le S21 lu (section 2 ter). L'ouverture et la marche sont réglées à Tsubosaka ; Beppu accroche encore à l'arrivée, cause probable trouvée. **En pause à la demande du propriétaire.** Rien n'est en ligne.
- Prochaine étape : versions légères par petits paquets, contrôles, essai de Beppu sur le S21 ; puis le S20 FE ; puis préparer la mise en ligne de tout (quatre réglages, `origin/main`), et demander l'accord final.
- 30/12/2026 · Où on en est : travail repris. L'arrivée à Beppu est allégée en 4 secondes au lieu de 10, sans allonger l'ouverture ; la livraison en deux fois est retirée ; contrôles passés sur le PC. Rien n'est en ligne.
- Prochaine étape : un essai court sur le S21 (Beppu), puis le S20 FE ; pendant ce temps, préparer la mise en ligne de tout, en local ; puis demander l'accord final.
- 30/12/2026 · Où on en est : la mise en ligne de tout est répétée en local, sur la branche `balade-sortie` (jamais envoyée) : réglages, mode d'emploi, instructions, contrôles en simple visiteur, sauvegardes d'un joueur actuel. Rien n'est en ligne.
- Prochaine étape : l'essai du propriétaire (Beppu sur le S21, puis Tsubosaka et Beppu sur le S20 FE), puis son accord ; le jour venu, remplacer `DATE-DE-SORTIE` et `JOUR-DE-SORTIE` partout, relancer `infos_lieux.mjs`, envoyer, et regarder le vrai site en simple visiteur.
- 30/12/2026 · Où on en est : troisième passage sur le S21 lu (section 2 quater). Beppu est nettement mieux ; un réglage automatique trop nerveux floutait l'image, corrigé sur la branche `balade-sortie` ; l'outil de mesure corrigé aussi. Rien n'est en ligne.
- Prochaine étape : le S20 FE (dix minutes à Tsubosaka, puis à Beppu), l'avis du propriétaire sur les secrets de Dōgo, Isaniwa et Nagoro, puis son accord.
- 30/12/2026, soir · Où on en est : quatrième passage lu (section 2 quinquies), encore le S21. 30 images/s tenues, mais le jeu restait au plus bas à cause de la visite d'avant ; corrigé sur `balade-sortie`. Rien n'est en ligne.
- Prochaine étape : le S20 FE (dix minutes à Tsubosaka, puis à Beppu), l'avis du propriétaire sur les trois secrets et sur l'arrivée à Beppu, puis son accord.
- 30/12/2026, nuit · Où on en est : le S20 FE a répondu (section 2 sexies) : 29,0 images/s à Tsubosaka, 23,5 à Beppu. Ce qui est caché n'est plus dessiné : un tiers de triangles en moins sur le PC, même image dans les 17 lieux. Rien n'est en ligne.
- Prochaine étape : le S20 FE (dix minutes à Beppu, puis à Tsubosaka, et l'ouverture de Tsubosaka), l'avis du propriétaire sur les trois secrets et sur l'arrivée à Beppu, puis son accord.
- 30/12/2026, nuit · Où on en est : le propriétaire considère les essais comme bons et arrête l'optimisation pour cette sortie. Une sécurité ajoutée : un appareil qui répond mal dessine tout, comme avant. Rien n'est en ligne.
- Prochaine étape : son accord explicite pour la mise en ligne, et son avis sur les secrets de Dōgo, Isaniwa et Nagoro.
- 30/12/2026, nuit · Où on en est : avant la mise en ligne, le propriétaire a demandé cinq retouches, faites en local sur `balade-sortie` : l'arc et le carquois à Isaniwa (ma proposition, à valider), les indices de Nagoro, les trous des arbres (la découpe du bord des feuillages est retirée), les parapluies sous la pluie, les bandes noires du pont de Nagoro (reproduites : la caméra entrait dans le vieux cerisier). Coût des parapluies : 0,3 % de triangles à Tsubosaka. Pas essayé sur téléphone. Rien n'est en ligne.
- Prochaine étape : son avis sur la récompense d'Isaniwa et sur ces retouches, puis son accord explicite pour la mise en ligne.
- 30/12/2026, nuit · Le propriétaire garde l'arc et le carquois d'Isaniwa (« Oui, garde l'arc et le carquois »). Il demande d'autres retouches avant la mise en ligne, faites en local sur `balade-sortie` : la mini-carte plus grande sur ordinateur et en haut à droite sur téléphone ; le calendrier des saisons utilisable sur téléphone (une ligne au menu) ; des animations avec le vrai objet pour manger, une prière complète, et une trouvaille levée au-dessus de la tête avec une petite musique à nous (rien de Nintendo). Dans les 17 lieux, style doux seulement. Au passage : la bâche bleue du pique-nique de Himeji, cachée sous l'herbe, se voit de nouveau ; une tasse en double à Tsubosaka. Pas essayé sur téléphone. Rien n'est en ligne.
- Prochaine étape : son avis sur ces animations, sur la musique et sur les autres retouches, puis son accord explicite pour la mise en ligne.
- 31/12/2026 · Où on en est : le propriétaire a demandé « Modélise en 3D toutes les fontaines et remplace les ». Fait en local sur `balade-sortie` : tous les bassins, becs de bambou, dragons et bains de pieds des 12 lieux qui en ont, sculptés dans Blender d'un seul tenant, avec une eau qui bouge (`site/balade/fontaines.js`). Style doux seulement : le style à l'encre garde exactement ses décors et ses murs. Pas essayé sur téléphone. Rien n'est en ligne.
- Prochaine étape : son avis sur les fontaines et sur les retouches de la veille, puis son accord explicite pour la mise en ligne.
- 31/12/2026, nuit · Où on en est : accord du propriétaire (« Met tout en ligne c'est bon pour moi »). Toute la grande mise à jour est en ligne pour tout le monde (239c6d8), publiée sans blocage ; vérifiée sur le vrai site en simple visiteur : les 17 lieux s'ouvrent sans erreur, les trois nouveaux ont leur bouton sur la carte. Les fontaines, les animations de la veille et l'allègement de ce qui est caché (`caches.js`) n'ont jamais tourné sur un vrai téléphone.
- Prochaine étape : les retours du propriétaire ou des visiteurs, surtout sur les téléphones anciens (S20 FE : 23,5 images par seconde à Beppu au dernier essai, avant l'allègement).
- 31/12/2026, nuit · Où on en est : le voyageur a des expressions du visage (demande du propriétaire : « Fais en sorte que le personnage ai des expressions du visage ») : 35 visages, selon ce qu'il fait, ce qu'on lui dit et le temps qu'il fait, et une rangée « Visage » dans l'appareil photo ; la carte postale prise au téléphone ne coupe plus le visage. Vérifié sur ce PC dans les 17 lieux (aucune erreur ; l'ancien style est identique au pixel près) ; jamais vu sur un vrai téléphone. Détail : instructions/balade.md, « The traveller's face ».
- Prochaine étape : l'avis du propriétaire ; les habitants gardent leur visage d'avant, à voir s'il en veut aussi.
- 02/01/2027 · Où on en est : les habitants ont des expressions du visage, trois à la fois, les plus proches (demande du propriétaire : « Oui, fais-le pour les 3 habitants les plus proches »). Ajouté en plus, pour qu'on les voie : pendant une conversation, la caméra glisse sur le côté puis revient. Coût mesuré sur ce PC, processeur ralenti 4 fois : 0,58 ms par image au pire pour les trois visages. Vérifié dans les 17 lieux ; pas essayé sur un vrai téléphone.
- Prochaine étape : l'avis du propriétaire sur les visages et sur la caméra des conversations.
- 02/01/2027, plus tard · Où on en est : la prêtresse d'Udo est surélevée de 40 cm derrière son comptoir, et décalée de 25 cm (demande du propriétaire : « Oui, surélève la prêtresse d'Udo ») : son visage se voit depuis tout le comptoir.
- Prochaine étape : l'avis du propriétaire sur les visages des habitants et sur la caméra des conversations.
