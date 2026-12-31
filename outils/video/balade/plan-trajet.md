# « 17 vrais lieux du Japon, une seule caméra » : l'annonce de la grande mise à jour (2026-12-31, brag-slim)

**L'angle.** Un seul mouvement de caméra traverse les 17 lieux de la balade 3D sans s'arrêter : on sort d'un lieu par une porte, un torii, une grotte, une cascade, et on est déjà dans le suivant, dans le même sens et à la même vitesse. Que des images du jeu, en plein écran. Demande et déroulé du propriétaire, 36,4 s, 9:16, 60 images/s, en anglais.

**L'accroche.** Dès l'image 0 on fonce sur le pont de Himeji ; le panneau de gare dit « 17 real places in Japan », puis « One ride. » quand le château surgit.

**L'objet du film.** Un panneau de gare en papier, toujours au même endroit : il porte l'accroche, puis le numéro et le nom de chaque arrêt (il tourne comme un afficheur), sa ligne aux 17 arrêts se remplit, et il pose la question de la fin.

**La musique.** « Grande aventure », version `aventure_trajet.py` : 132 battements (1 temps = 0,4545 s), une vraie fin. Chaque passage est à moitié ouvert sur un temps (la coupe est 0,07 s après : `RETARD`).

**Les passages** (version 2, le propriétaire : « elles apparaissent trop tôt »). Le lieu suivant ne se voit jamais avant d'être passé : la caméra fonce sur une matière du lieu, qui remplit l'image, puis s'écarte (`trajet_passages.py`). Himeji : le mur de bois du donjon s'ouvre en deux ; Itsukushima et Motonosumi : un pilier rouge ; Takachiho : la cascade ; Beppu : la vapeur ; Aogashima : le noir du tunnel, puis le jour ; Gokayama : le noren de l'auberge ; Trente Bouddhas : un gardien de pierre ; Tsubosaka : la pierre du Bouddha sur la roche d'Udo ; Udo : le noir du sanctuaire ; Yakushima : le ciel dans le cœur ; Tottori : la crête de la dune ; Iiyama : la lumière de l'igloo ; Pavillon d'or : un shōji ; Dōgo et Isaniwa : leurs rideaux ; Nagoro : l'enseigne de l'école ; l'averse : le drapeau de la galerie ; le sumo : la porte cloutée.

**La voix.** Flora, « Sulafat », mode rapide (la voix de toutes les vidéos), une génération par partie (`videos/balade/trajet/voix/brut-*.wav`), coupée phrase par phrase (`LIGNES`).

| Temps | Image | Voix |
|---|---|---|
| 0 → 8 | 1 Himeji : le pont, la porte, le château qui surgit | 17 real places in Japan. One ride. |
| 8 → 32 | 2 Itsukushima (le grand torii), 3 Motonosumi (le tunnel), 4 Takachiho (la cascade), 5 Beppu (la vapeur), 6 Aogashima (le tunnel du cratère), 7 Gokayama (les toits), 8 Trente Bouddhas, 9 Tsubosaka (le grand Bouddha), 10 Udo (la grotte), 11 Yakushima (la souche au cœur), 12 Tottori (la dune), 13 Iiyama (l'igloo, la nuit) | You can walk through every one of them. On your phone. For free. |
| 32 → 40 | 14 le Pavillon d'or : le même mouvement, quatre saisons, deux temps chacune | Spring. Summer. Autumn. Winter. |
| 40 → 52 | 15 Dōgo (de la rue au-dessus des toits), 16 Isaniwa (l'escalier, la porte rouge), 17 Nagoro (le pont, l'école) ; tampon NEW | Three are brand new. A hot spring town. A shrine up 135 steps. And a village full of scarecrows. |
| 52 → 58 | L'averse à Dōgo : les habitants courent sous la galerie | When it rains, people run for cover. |
| 58 → 63 | Le duel de sumo, sur le ring de Himeji | Your companion can wrestle sumo. |
| 63 → 70 | Aogashima : la voyageuse lève un koban, puis la caméra s'envole | And every place hides a secret. Free, link in bio. |
| 70 → 73,5 | La même île sur la vraie carte ; sa fiche s'ouvre, un doigt touche « Visit in 3D » | |
| 73,5 → 80 | Le bouton devient la porte : retour au-dessus des cerisiers de Himeji, jusqu'à la première image (la vidéo boucle) ; la question, « Free, link in bio » | Where would you go first? |

**Règles tenues.** Aucune solution de secret (le koban est la récompense de tous ; à Nagoro, on n'entre pas dans la classe). Ni dégradé, ni halo, ni verre ; un seul texte à la fois ; couleurs et polices de la carte. Le panneau parti, les sous-titres prennent sa place en haut : le ring et la voyageuse restent visibles.

**Refaire.** `python outils/balade/serveur.py --port 8161`, puis `trajet.py --film`, `trajet_carte.py`, `trajet_montage.py voix | fond | sons | final`.
