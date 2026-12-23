# « Sans voiture ? » : trois vidéos de lieux (2026-12-23)

Demande du propriétaire (23/12/2026) : faire les trois vidéos de `videos/carte/SansVoiture/scripts-tiktok-sans-voiture.md` (Ine, la cascade de Nachi, la gare de Shimonada) avec tout ce qui a été appris sur les vidéos TikTok. C'est un **test** : au moins 25 enregistrements sur 2 des 3 vidéos, sept jours après, et la piste continue. D'où ses règles : les textes au mot près, 15 à 20 s, la question en grand dès la première image, ni intro ni logo, aucun appel à enregistrer, sa légende habituelle.

## Ce qui a été appris, appliqué ici

- La première image est posée : le plus beau plan et la question entière, lisible aussi dans la grille du profil (rien d'écrit au-dessus de y = 240).
- La réponse vient tout de suite (« Yes. »), et elle ouvre la question suivante (« But the last bus… »).
- Une seule chose à lire à la fois, les heures en rouge ; un trajet s'écrit ligne après ligne, avec la voix, puis reste entier assez longtemps pour être relu.
- Un plan toutes les 1 à 3 s, sur les temps de la musique ; chaque plan montre ce que dit la phrase (la ruelle vers la mer quand on arrive, le train qui part quand il part trop tôt, le quai vide la nuit pour l'attente).
- Le trajet, le cœur utile de la vidéo, est montré : la ligne rouge du train puis du bus sur la vue satellite, avec **la gare où l'on change** (elle n'est pas dans le texte).
- La fin ne dit pas au revoir : elle revient sur un plan proche du premier, la vidéo reboucle.

## Les plans

| | Ine (« ancien Japon », 84) | Nachi (« Grande aventure », 132) | Shimonada (« ancien Japon », 84) |
|---|---|---|---|
| Question | 3 temps, deux maisons sur l'eau verte | 5, la pagode et la cascade dans la brume | 3, le couchant rouge et la silhouette |
| Yes. But… | 4, le port | 5, les marches de pierre | 5, le train au couchant, qui part |
| L'aller | 4 le trajet + 2 la ruelle vers la mer | 6 le trajet + 3 la cascade | 3 le trajet + 2 le train qui arrive |
| | 3, dans une maison, le thé, le soda | 11, la cascade au crépuscule, coupée plus près sur 6:04 | 4, les bancs, le couchant |
| Le retour | 6, le ciel noir, la baie, les maisons | 7, le torii, la falaise | 5, le train de nuit |
| La fin | 6, l'eau, la rangée de maisons | 7, l'eau, la vallée et la pagode | 5, le quai vide la nuit |

Durées : 20,0 s, 20,0 s et 19,3 s.

## Les horaires, recontrôlés le 23/12/2026

Confirmés par les pages officielles : tous ceux d'Ine (JR Odekake, NAVITIME), tous ceux de Nachi (JR Odekake, et la fiche de la compagnie de bus Kumano Gobo Nankai en vigueur depuis le 01/04/2026 : 11:50 → 12:13, 17:14, dernier à 18:06), et les départs de Shimonada (17:08, puis 19:38, tous les jours). Pas recontrôlées ici, faute de page lisible : les arrivées à 16:34 à Shimonada et à 20:36 à Matsuyama, prises dans le script.

## Refaire

`plans.py` (les plans du propriétaire), `trajet.py` (les trajets), `voix.py` (la voix Flora découpée), `sons.py` (les bruitages), puis `finir.py`. Le montage : `../calendrier/montage/src/SansVoiture.tsx`. Pour relire : `node planches.mjs DOSSIER SansVoitureIne:0,2.3,…` dans `montage/`.

Crédits à garder dans la légende : « Imagery: GSI Japan (edited), Landsat 8, NASA » et « Routes: OpenStreetMap ».
