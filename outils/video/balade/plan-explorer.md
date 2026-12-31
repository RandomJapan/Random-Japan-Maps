# « Explore Japan with this game » : la balade 3D, jouée (2026-12-31, brag-slim)

**La demande.** « Refais en une avec un style "Explorez le Japon avec ce jeu" », juste après la vidéo des 17 lieux (`plan-trajet.md`), où une caméra volait. Ici **on joue** : le joystick bouge, le bouton A s'enfonce, on choisit, on rame, on glisse, on mange, on collectionne.

**L'angle.** Un jeu, et tout ce qu'on y fait, une chose toutes les 1,5 à 3 secondes, dite avec un verbe.

**L'accroche.** Image 0 : la voyageuse court vers nous devant le grand torii, « Explore Japan with this game » déjà écrit et dit. Puis un lieu par temps de la musique, une tenue par lieu : elle ne quitte jamais le même endroit de l'image, et sa foulée continue d'un lieu à l'autre (même pied, même moment du pas).

**L'objet du film.** Un cartouche de papier, toujours au même endroit : il porte les mots de la voix, quand elle les dit. Pas de sous-titres en plus.

**La musique.** « J-pop énergique », version `jpop_explorer.py` : 160 battements (1 temps = 0,375 s), 80 temps = 30 s, qui boucle. Chaque coupe est sur un temps.

**La voix.** Flora, « Sulafat », mode rapide (la voix de toutes les vidéos), une seule génération, coupée phrase par phrase (`LIGNES`).

| Temps | Image | Voix et cartouche |
|---|---|---|
| 0 → 8 | La course : Itsukushima, Himeji en samouraï, Iiyama avec le masque de tengu, Motonosumi, Tottori sous l'ombrelle, le Pavillon d'or en kimono, Gokayama en yukata | Explore Japan with this game |
| 8 → 16 | Le choix du compagnon : les six animaux, on descend la liste, A, les cinq autres disparaissent dans la fumée | Pick a travel buddy |
| 16 → 24 | Vue du joueur, joystick en avant : Gokayama, Trente Bouddhas, Nagoro, Dōgo | Walk wherever you want |
| 24 → 32 | Takachiho : la barque devant la cascade entière, puis dessous | Row under a waterfall |
| 32 → 38 | Tottori : la planche passe l'arrivée, le chrono s'arrête | Sandboard down a dune |
| 38 → 44 | Iiyama la nuit : la porte allumée du kamakura, puis la fondue | Eat hot pot in a snow hut |
| 44 → 50 | Le sumo des compagnons : on choisit la technique, Kon fait sortir Maru | Your buddy even does sumo |
| 50 → 52 | Le tampon d'Itsukushima | Collect stamps |
| 52 → 56 | La garde-robe : quatre tenues, une par temps | Win outfits |
| 56 → 64 | Le feu d'artifice derrière le château de Himeji, une gerbe par temps | Stay for the fireworks |
| 64 → 71,2 | La vraie carte plonge sur Miyajima, la vraie fiche s'ouvre, un doigt touche « Visit in 3D » | 17 real places. Free, no download |
| 71,2 → 80 | Le bouton devient une porte : la voyageuse nous salue dans la mer d'Itsukushima et se remet à courir ; la dernière image rejoint la première | Link in bio. Where would you go first? |

**Règles tenues.** Que des images du jeu d'aujourd'hui, avec sa vraie interface tactile ; aucune solution de secret (à Nagoro, on n'entre pas dans la classe) ; ni dégradé, ni halo, ni verre, ni texte lettre par lettre ; un seul texte à la fois ; couleurs et polices de la carte ; un seul grand écran.

**Refaire.** `python outils/balade/serveur.py --port 8161`, puis `explorer.py [prises]` (`--brouillon` pour essayer), `trajet_carte.py --ex`, `explorer_montage.py voix | fond | sons | brouillon | final`.
