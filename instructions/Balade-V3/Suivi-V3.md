# Balade V3 : suivi

Demande du propriétaire du 24/12/2026 : « retrouver la sensation d'une maquette japonaise fabriquée à la main, avec la couleur, les expressions et le mouvement d'un anime ». Priorité aux bâtiments, aux arbres, aux raccords et aux ombres. La V3 reste en essai : branche locale `balade-v3`, rien en ligne, aucun indicateur changé. Tout est réservé au style doux (mode développeur, ou `&style=doux`).

Point de comparaison : 27008e3. Toutes les mesures viennent du PC du propriétaire, ou d'un téléphone simulé sur ce PC. **Aucun vrai téléphone n'a été essayé.**

## Lot 1 : les ombres (fait, 26ae6b2)

- **Prouvé.** Le décalage des ombres (le « biais ») jouait à l'envers depuis le 1er novembre : three.js r186 l'ajoute sans tenir compte de la profondeur inversée. Part de l'image faussement dans l'ombre, sur 12 scènes : 8,85 % → 0,32 % (Élevé), 11,27 % → 1,26 % (Économie). Ombres manquantes : 1,13 % → 1,22 % (Élevé), 2,48 % → 3,16 % (Économie).
- **Prouvé.** Le saut dans la cour de Nagoro et la caméra lointaine retrouvent leurs ombres dès la première image (`ombres-v3.py` : 5 positions sur 5).
- **Avis sur le kit.** Le correctif 03 n'agit pas dans le vrai jeu (la variable qu'il lit n'y est jamais posée) et garde le biais dans le mauvais sens : principe repris, code refait.
- **Limite.** Les barreaux de bois lointains de la rue de Beppu grésillent plus qu'avant (3 103 points contre 798) : ils ne sont plus faussement noyés dans l'ombre, donc on les voit.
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
- **Reste.** Assemblages des poutres rouges et retraits verts d'Isaniwa ; conduites et vapeur de Beppu ; tablier du pont de Nagoro.

## Journal

- 24/12/2026 : lots 1 et 2 faits sur la branche `balade-v3`, rien en ligne. Prochaine étape : Himeji et Gokayama, puis les dix autres lieux.
