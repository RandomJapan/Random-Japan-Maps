# La vidéo d'hiver de la carte (brag-plan, skill brag-slim)

Demande du propriétaire (2026-12-05) : « Avec les nouveaux outils que je t'ai rajoutés, les nouvelles musiques, tu vas me faire
une vidéo qui va me servir d'exemple […] de présentation et de promo pour la carte. Tu présenteras […] les principales
fonctionnalités de la carte, notamment pendant cette période hivernale. Et la vidéo doit être dynamique et le hook doit être bon
pour pouvoir garder la personne sur tout le reste de la vidéo. »

- **Ce que c'est** : la carte 3D du Japon de @random_japan_place, gratuite, en décembre : la neige, le calendrier de l'Avent,
  la manche de Noël de « Devine le lieu », la balade 3D (le festival de la neige d'Iiyama), la fiche de chaque lieu avec sa vraie
  vidéo.
- **L'angle** : « l'hiver vient d'arriver sur ma carte du Japon ». De vrais cygnes (la vidéo du lac Kussharo du propriétaire),
  puis les mêmes cygnes dessinés sur la carte sous la neige : la carte est le vrai Japon, en hiver.
- **L'accroche** (0 → 3 s) : la foule de cygnes chanteurs du lac Kussharo, le cartouche déjà posé dès la première image
  (« Winter just arrived on my map of Japan »), puis les cygnes au coucher du soleil (règle des vidéos d'un seul lieu : le vrai
  lieu dès la première seconde, sans titre ni carte au début ; ici la carte vient à 3 s, puisque c'est la vidéo de la carte).
- **Le ton** : `default` (vif, net), un plan par mesure de la musique, aucune transition : des coupes franches sur les temps.
- **La musique** : « J-pop énergique » en version courte (`outils/video/musique/jpop_hiver.py`), 160 BPM, une mesure = 1,5 s =
  90 images, un temps = 0,375 s = 22,5 images ; ré majeur ; intro 0 → 3 s, pré-refrain 3 → 9 s, refrain 9 → 21 s, fin 21 → 24 s
  (l'accord tenu, puis 0,5 s qui résonne). Vers −20 LUFS. Livrée avec et sans musique.
- **Les règles du propriétaire** : un seul cartouche à la fois (le papier à double filet de la carte, l'encre, le rouge ;
  Zen Antique, Noto Sans pour l'adresse), ni dégradé, ni lueur, ni emoji, ni texte lettre par lettre ; un seul écran à la fois.
- **Les prises** : la vraie carte au 8 décembre 2026 sur un téléphone (432 × 768 × 2,5), avec son interface (`hiver.js`,
  `rushes.py` : hv-carte, hv-noel, hv-fiche) ; la balade 3D (`outils/video/balade/rushes.py` : iy-arrivee, iy-nuit) ; la fin du
  calendrier (cv-jours, le traîneau). Les appuis du doigt tombent sur les temps.

| Images (s) | Plan | Cartouche |
|---|---|---|
| 0 → 90 (0 → 1,5) | la foule de cygnes (la vidéo du propriétaire, agrandie de 22 % pour sortir son ancien cartouche) | « *Winter* just arrived / on my map of Japan » (déjà là à la 1re image) |
| 90 → 180 (1,5 → 3) | les cygnes au coucher du soleil | (le même) |
| 180 → 540 (3 → 9) | hv-carte : les cygnes de la carte sous la neige, recul jusqu'à tout le Japon ; un doigt sur jour / nuit à 7,5 s | « I gathered *179 places* / in Japan on my map », puis « Day or *night*, / in one tap » |
| 540 → 900 (9 → 15) | hv-noel, de nuit : le cadeau, la case 8, « Play the Christmas round », « Play solo », la photo de la cascade Shirahige, un appui sur Hokkaidō, « Confirm » : « Bullseye! » | « *24 free gifts* / until Christmas », puis « Guess the place: / the *Christmas round* » (en bas, il part avant la révélation) |
| 900 → 990 (15 → 16,5) | la balade : l'arche いいやま雪まつり sous la neige | « Walk a snow festival / *in 3D* » |
| 990 → 1080 (16,5 → 18) | la balade : une kamakura allumée, la nuit | (le même) |
| 1080 → 1260 (18 → 21) | hv-fiche, de jour : l'épingle du lac Kussharo, sa fiche, la vignette : la vidéo des cygnes du propriétaire | « Every place / with its *real video* » |
| 1260 → 1470 (21 → 24,5) | le traîneau du calendrier traverse le Japon de nuit | « It's free · link in bio » + map.randomjapanplace.com |

- **Les bruitages** : /real-sfx, banque RJP / Inkami seulement (`D:/Business/Sons-RJP-Inkami`, par `rsfx.py`) ; un appui
  léger à chaque doigt, un souffle aux reculs de caméra, rien sur les coupes franches (la musique les porte).
- **Le texte à copier** : `videos/carte/calendrier/partage-hiver.txt`.

Fabrication (les vidéos vont dans `videos/carte/calendrier/public/`, hors de git) :

    python outils/video/musique/jpop_hiver.py                   # la musique (videos/musique/jpop-hiver.wav), à copier dans public/musique/
    # les deux extraits de « Lake Kussharo » (D:\Vidéos\Tik Tok\Vidéo lieux random japon\, lu seulement), agrandis de 22 % depuis
    # le bas pour l'extrait du lecteur (son ancien cartouche sort du cadre ; l'accroche le fait dans le montage)
    ffmpeg -ss 47.9 -i "Lake Kussharo.mp4" -t 4.7 -an -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p public/clips/kussharo-accroche.mp4
    ffmpeg -ss 48.3 -i "Lake Kussharo.mp4" -t 7 -an -vf "crop=886:1574:97:346,scale=540:960" -c:v libx264 -crf 18 -pix_fmt yuv420p public/extraits/kussharo.mp4
    # iy-arrivee et iy-nuit : copiés de videos/balade/public/rushes/ (outils/video/balade/rushes.py)
    SITE_LOCAL=http://localhost:8125 python outils/video/calendrier/rushes.py hv-carte hv-noel hv-fiche
    # les bruitages : /real-sfx par D:/Business/Sons-RJP-Inkami/real-sfx/rsfx.py dans videos/carte/calendrier/sfx-hiver/
    # (from_cues.py evenements.json, sheet.py, mix.py --no-match-layer), la piste result/hiver_sfx_sfx_track.wav → public/sfx/hiver-sfx.wav
    python outils/video/calendrier/finir.py Hiver               # avec et sans musique, la miniature
