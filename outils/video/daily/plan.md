# « Japan Daily » : le plan (brag-slim, 2026-11-25)

La demande (le marketing, collée par le propriétaire) : une série TikTok et YouTube Shorts, une énigme par jour, numérotée (DAY 1,
DAY 2…), de 12 à 20 s, en 1080 × 1920, en anglais ; un modèle réutilisable, puis les 5 premiers épisodes. Le format « Devine le
lieu » (la vidéo du jeu « You have 3 seconds ») est le seul qui fait **jouer** le spectateur dès la première seconde : la série le
décline chaque jour, sur un seul lieu.

- **C'est quoi** : une énigme géographique de 18 s sur un vrai lieu filmé du Japon, dont la réponse est sur la carte 3D.
- **Pour qui** : les curieux du Japon qui défilent sur TikTok ; ils jouent, commentent, et reviennent le lendemain.
- **Ce qui la distingue** : les images sont celles du propriétaire (pas d'IA), l'indice et la réponse sont la vraie carte.
- **L'accroche** : le plus beau plan à plein écran, « WHERE IN JAPAN IS THIS? » et un 3-2-1, dès l'image 0 (qui est la couverture).
- **La chute** : « Today's mystery place is on my map » : le défi du jour de la carte (6 essais), le lien.
- **Ton** : `default`, nerveux et joueur, les codes des vidéos du jeu (mots blancs cernés d'encre, pastille rouge, le ressort).
- **Identité** : la carte (le papier, l'encre, le rouge du sceau #a8321f), TikTok Sans 900 ; la marque de série en haut : le sceau
  rouge 日 (« jour »), JAPAN DAILY, DAY N. Les cases du défi aux couleurs de ses températures (defi.js).

## Le découpage (120 battements par minute, un temps = 30 images ; 36 temps = 18 s)

| Temps | Secondes | Image | Texte | Son |
|---|---|---|---|---|
| 0 → 6 | 0 → 3 | Le plan du propriétaire (3 s, sans nom écrit), une poussée lente | marque · « WHERE IN JAPAN *IS THIS?* » · anneau 3-2-1 | cœur, grave qui monte, tic-toc à chaque seconde |
| 6 → 12 | 3 → 6 | La vraie carte : tout le Japon, la région du lieu s'allume en rouge (l'indice du jeu), la caméra s'en approche | « HINT: IT'S IN *TOHOKU* » (au temps 6,5, avec la teinte) | coup, rythme sans koto, petit carillon |
| 12 → 18 | 6 → 9 | La dernière image de l'énigme, figée (éclair d'appareil photo) | « COMMENT YOUR *GUESS* 👇 » | le rythme s'arrête, le cœur s'emballe, roulement |
| 18 → 23 | 9 → 11,5 | La carte plonge de la région sur le lieu (arrivée au temps 21), l'épingle seule | au temps 21 : LE NOM en gros, 📍 PRÉFECTURE | grand coup, tout le rythme, carillon de la réponse |
| 23 → 28 | 11,5 → 14 | Le plus beau plan du propriétaire (2,5 s) | le nom reste | |
| 28 → 36 | 14 → 18 | La fin : le plan flou, le logo, les rayons | « TODAY'S MYSTERY PLACE IS ON MY MAP 🗺️ », « DAILY CHALLENGE · 6 TRIES » et ses six cases (une par croche), « FREE · LINK IN BIO », l'adresse (au temps 31) | coup, la phrase du koto, les cases, un dernier coup |

Chaque texte reste au moins 0,3 s par mot une fois posé. Tout le texte entre y = 206 et y = 1370 (TikTok couvre le haut jusqu'à
220 environ, sa légende à partir de 1420, ses boutons à droite). Les crédits de la carte sur ses images.

## Les règles

- « I gathered 173 places in Japan on my map », jamais « I filmed ».
- Jamais le lieu du défi du jour en cours, ni de ceux des jours de publication. La liste du 2026-11-25 (défis 16 à 37) : Thirty
  Buddhas, Hokkawa Onsen, Lake Notoro, Udo Inari, Lake Yamanaka, Izumo Taisha, Lake Kurobe, Nanzoin, Kashima-jingu, Iwo Jima, Daio
  Wasabi Farm, Wakayama Farm, Takaya Shrine, Oshinkoshin Falls, Iya Valley Vine Bridge, Itsukushima, Kinkaku-ji, Kotohira Shrine,
  Hotel Iya Onsen, Hirosaki Park, Lake Tazawa, Ashino Park. Un lieu qui arrive sur la carte peut changer les défis à venir : refaire
  le calcul (lieuDuJour de defi.js, exposé par une route Playwright) avant une nouvelle série d'épisodes.
- Une région différente d'un jour à l'autre ; des lieux moins connus que Kinkaku-ji d'abord.
- Un seul écran à la fois, en grand. Pas de nom écrit dans le plan de l'énigme (les vidéos récentes ont un cartouche en haut à
  gauche : le recadrer avec « cadre »). Jamais Kumamon (Nagoro).
- Musique composée ici (musique.py), 6 dB sous le niveau habituel (−20 LUFS), et une version sans musique.

## Les 5 premiers épisodes

| Jour | Lieu | Préfecture · région | L'énigme | Le plus beau plan |
|---|---|---|---|---|
| 1 | Okuoi Rainbow Bridge | Shizuoka · Chubu | la vue ensoleillée du pont sur le lac turquoise (31,5 s) | le drone sur le pont et l'eau (23 s, ×0,8) |
| 2 | Okama Crater | Miyagi · Tohoku | le lac émeraude vu d'en haut (12 s) | le cratère et les montagnes (4 s) |
| 3 | Keya no Oto | Fukuoka · Kyushu | la grotte aux colonnes de basalte (18,5 s) | la grande arche et le bateau jaune (7,5 s, ×0,8) |
| 4 | Nagoro Scarecrow Village | Tokushima · Shikoku | les épouvantails dans le champ (13 s) | la classe pleine d'épouvantails (35 s, ×0,8) |
| 5 | Uradome Coast | Tottori · Chugoku | les îlots dans l'eau turquoise, en drone (7,5 s) | le rocher dans l'eau claire (34,5 s) |

## Version 2 : les jours 6 à 10 (2026-12-12)

Le propriétaire : « Refais une série de 5 vidéos Japan Daily et tu peux remettre des émojis dans les vidéos mais de temps en temps
sans trop en abuser quand tu penses que c'est utile et intéressant ». La même énigme, refaite aux règles de montage du 2026-12-02
(`Daily2.tsx`) : les cartouches de la carte, ses couleurs et ses polices, une chose à la fois, deux émojis seulement (👇 vers les
commentaires, 📍 devant la préfecture). Musique « J-pop énergique », version courte (160 BPM : un temps = 22,5 images ; 22 s).

| Temps | Moment |
|---|---|
| 0 → 3 s | l'énigme : le plan du propriétaire, « Where in Japan *is this?* », le sceau rouge 3 → 2 → 1 (temps 0, 3, 6) |
| 3 → 6 s | l'indice sur la vraie carte : la région en rouge, « Hint: it's in *Région* » |
| 6 → 9 s | l'énigme figée, « Comment your *guess* 👇 » (la montée de la musique, son arrêt avant le refrain) |
| 9 → 12 s | la plongée sur le lieu (le refrain) ; le nom et « 📍 Préfecture » à 10,5 s |
| 12 → 15 s | le plus beau plan du propriétaire |
| 15 → 22 s | toutes les épingles reviennent, la carte recule jusqu'au Japon entier ; « Today's *mystery place* is on my map · Daily challenge · 6 tries », puis « It's *free* · link in bio » et l'adresse ; le sceau 日 sur l'accord final (21 s) |

Les épisodes (aucun n'est le lieu du défi du jour du 11 au 26/12 ; une région différente chaque jour) :

| Jour | Lieu | Énigme | Plus beau plan |
|---|---|---|---|
| 6 | Oya History Museum (Tochigi) | le mur éclairé en bleu qui vire au rouge | le bouquet géant rouge et jaune |
| 7 | Toyokoro Ice Beach (Hokkaido) | un bloc de glace au soleil couchant | la plage couverte de glace au lever |
| 8 | Ine Fishing Village (Kyoto) | la rangée des funaya (2,7 s, ralentie) | les maisons-hangars sur l'eau verte |
| 9 | Irabu Bridge (Okinawa) | le pont vu d'en haut sur l'eau turquoise | le pont qui file vers l'île, vu d'en haut |
| 10 | Tsuru no Maihashi Bridge (Aomori) | le pont de bois sur le lac à l'aube | le pont en silhouette au coucher |

## Les jours 11 à 15 (2026-12-21)

Le propriétaire : « Refais 5 Japan Daily ». La même version 2. Les défis du jour du 21/12 au 12/01, recalculés avec lieuDuJour :
Kuguri Rock, Kokura Castle, Sanjūsangen-dō, Meiji Utsunoya Tunnel, Himeji Castle, Yakushima, Oyama Shrine Peak Sanctuary,
Tatsusawa Fudo Waterfall, Uradome Coast, Harajiri Falls, Hirayu Waterfall, Mount Daisen, Choraku-ji, Izanagi Shrine,
Tsubosaka-dera, Einoo Tsurugi Shrine, Irabu Bridge, Shimonada Station, Inariyama Shrine, Lake Kinrin, Saijo Inari, Kamioka Castle,
The Great Wisteria of Nakayama : aucun n'est un épisode de cette série. Écartés au tri : les vidéos dont le titre est incrusté
sur tous les plans (Jogasaki Coast, Kawachi Fujien), le temple Sazae (images trop compressées), Kabushima (Aomori comme le jour
10), deux torii dans l'eau la même semaine (Sakurai Futamigaura laissé pour une autre série).

| Jour | Lieu | Énigme | Plus beau plan |
|---|---|---|---|
| 11 | Onaruto Bridge (Tokushima · Shikoku) | le grand tourbillon vu du pont | le bateau dans les remous, vu d'en haut (2,25 s, ralenti) |
| 12 | Mount Omuro (Shizuoka · Chubu) | le cône vert et son cratère, en drone | le cratère vu d'au-dessus (2,05 s, ralenti) |
| 13 | Shirahige Shrine (Shiga · Kansai) | le torii dans le lac au lever du soleil | le soleil qui passe derrière le torii |
| 14 | Shirogane Blue Pond (Hokkaido) | l'eau turquoise et les arbres morts (2,75 s) | l'étang gelé éclairé en bleu, la nuit (2,4 s) |
| 15 | Sendai Daikannon (Miyagi · Tohoku) | la statue géante au bout d'une rue (2 s) | la statue sur sa base (1,93 s) |
