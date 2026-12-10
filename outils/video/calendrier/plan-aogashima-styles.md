# La vidéo Aogashima dans quatre autres styles (brag-plan, skill brag-slim)

Demande du propriétaire (2026-12-10), après la vidéo « boucles ouvertes » (`plan-aogashima.md`) : « Refais une vidéo dans un
style différent ». Quatre styles proposés (grand texte, carnet de voyage, la carte d'abord, documentaire calme), sa réponse :
« Fais les 4 ». Les quatre gardent tout ce qui était validé : les 9 phrases (faits vérifiés, voir `plan-aogashima.md`), la voix
choisie (Flora, Gemini Sulafat en mode rapide, les mêmes morceaux `public/sfx/aogashima-voix-1..9.wav`), la musique « Grande
aventure » prise au même endroit (temps 40), les plans du propriétaire, la carte et la balade. Ses 10 règles s'appliquent à
chacune (un seul écran à la fois, ni dégradé, ni lueur, ni emoji, ni texte lettre par lettre ; les couleurs et les polices de
la carte). Livrées avec et sans musique, vers −20 LUFS, bruitages /real-sfx avec la banque RJP / Inkami.

Le nombre de lieux : la voix, enregistrée le matin pour la 1re vidéo, dit **182** ; la carte en avait 183 le soir (lu pendant
la prise bo-orbite). Le texte suit la voix (182). Pour dire 183, refaire la phrase 8 de la voix (Flora, quelques centimes).
Le coucher du soleil part de 1,45 s de son plan (`couchant`) : avant, un fondu de la vidéo du propriétaire (1,0 → 1,4 s).

Le code commun : `montage/src/AogaCommun.tsx` (coupes, phrases, voix, volume de la musique, le composant `Mots` qui met le mot
clé en couleur, le grain du papier de la carte). Les compositions : `AogaTexte`, `AogaCarnet`, `AogaCarte`, `AogaDoc` (et leurs
`Miniature…`), dans `Root.tsx` ; `finir.py` les connaît.

## La nouvelle prise de la carte : bo-orbite (boucles.js)

La même page que bo-carte (le 10/12/2026 à 10 h 30, cases 1 à 10 ouvertes, en anglais, l'appli installée), 26 s :
- 0 → 21,82 s : l'île de près (zoom 13,05 → 13,15, inclinaison 54 → 52°), la caméra qui tourne de 50° à −18° en ralentissant,
  l'île dans le bas de l'écran (un padding de 292 px CSS en haut : le haut reste au texte et aux photos) ;
- 21,82 → 26 s : depuis ce cadre, le recul de bo-carte jusqu'à tout le Japon (le padding s'en va pendant le recul).

Chaque image écrit dans la console la position à l'écran de six lieux filmés par le propriétaire ; `rushes.py` les range,
une par image à 60 images/s, dans `public/rushes/bo-orbite-positions.json` (en px de la vidéo). Les lieux, d'OpenStreetMap
(10/12/2026) :

| Lieu | Coordonnées | Plan du propriétaire |
|---|---|---|
| le village (Okabe, Yasundogo, Saigo), bord nord | 139,7633 · 32,46634 | village |
| le port de Sanbo, sud-ouest | 139,75885 · 32,44757 | port |
| l'héliport | 139,76039 · 32,46783 | heliport |
| le parc d'observation d'Oyama, sur le bord du cratère | 139,76392 · 32,46242 | crete |
| Maruyama, le petit volcan dans le cratère | 139,76805 · 32,45324 | maruyama |
| Otonbu, le sommet de l'île | 139,75931 · 32,45843 | couchant |

## 1. Grand texte (`AogaTexte`, 30,45 s)

Pas de cartouche : la phrase en très grandes lettres sur l'image (Noto Sans 800, clair cerné d'un trait d'encre plein, le mot
clé en rouge), coupée à la main en lignes courtes ; elle arrive d'un petit ressort (0,86 → 1, 8 images), sans fondu. Deux
plans par phrase, coupés sur les temps, chacun avec un petit coup d'avance (1,08 → 1 en 10 images) puis une lente avancée.
Mêmes coupes que la 1re vidéo pour la voix.

| Temps de la musique | Plan |
|---|---|
| 0 → 4 → 8 | le zoom satellite · Maruyama |
| 8 → 11 → 14 | le village · la côte |
| 14 → 17 → 20 | le port · la falaise |
| 20 → 23 → 26 | le village vu d'en haut · le même, l'image s'approche du « H » de l'héliport |
| 26 → 29 → 32 | la crête · la forêt |
| 32 → 36 → 40 | la côte et le cratère · le cratère et son bâtiment |
| 40 → 44 → 48 | le coucher du soleil · le soleil sur l'île |
| 48 → 55 | la carte (bo-orbite, le recul) |
| 55 → 62 | la balade (ao-dedans) |
| 62 → 67 | le belvédère (ao-belv), « It's *free*. Link in bio. » + l'adresse |

## 2. Carnet de voyage (`AogaCarnet`, 30,45 s)

Tout se passe sur une grande page du papier de la carte (sa couleur, son grain). Chaque plan est une photo imprimée (4:5, bord
blanc cassé, deux bouts de ruban adhésif, légèrement penchée) posée sur la page, l'une sous l'autre ; la phrase est écrite au-
dessus (Zen Antique, l'encre, le mot clé en rouge). À chaque coupe, la caméra glisse jusqu'à la photo suivante (un ressort, 4
images d'avance) en se redressant sur elle. À la fin, le sceau rouge 青ヶ島 (Aogashima) est tamponné sur la dernière photo.

Photos : le zoom satellite, le village, le port, l'héliport, la crête, Maruyama, le coucher du soleil, la carte, la balade, le
belvédère.

## 3. La carte d'abord (`AogaCarte`, 30,45 s)

Toute l'histoire se raconte sur la vraie carte : la prise bo-orbite tourne autour de l'île pendant les sept premières
phrases. Phrases 2 à 7 : le plan du propriétaire sort, comme une fiche de la carte (son cadre à double filet), de l'endroit
exact de l'île où il a été filmé — un point rouge cerclé, un trait d'encre jusqu'au bas de la fiche — puis y rentre avant le
plan suivant ; le point suit l'île qui tourne (les positions de la prise). La 1re phrase n'a pas de fiche : le relief de l'île
porte l'accroche. Puis le recul jusqu'à tout le Japon (« I gathered 182 places… »), la balade, la fin. Le texte : le
cartouche de la 1re vidéo.

## 4. Documentaire calme (`AogaDoc`, 32,7 s)

Moins de plans, plus longs et plus lents (les plans du propriétaire ralentis à 0,5–0,85, une lente avancée sur chacun), un
court fondu enchaîné (12 images) d'un plan au suivant ; la phrase en petit en bas, comme un sous-titre de film (Noto Sans 600,
52 px, clair cerné d'encre, pas de mot en couleur), qui part avec la voix et s'en va 0,25 s après elle. « helicopter » et
« Tokyo » partagent un plan. Coupes aux temps 0, 9, 17, 24, 33, 42, 50, 58, 66, 72 ; la voix 0,25 à 0,35 s après chaque coupe.

| Temps | Plan |
|---|---|
| 0 → 9 | le zoom satellite (0,85) |
| 9 → 17 | le village, plus long (4,48 s de sa vidéo, 0,75) |
| 17 → 24 | le port (0,75) |
| 24 → 33 | le village vu d'en haut (0,75), deux phrases |
| 33 → 42 | Maruyama (0,5) |
| 42 → 50 | le coucher du soleil (0,8) |
| 50 → 58 | la carte (bo-orbite, le recul) |
| 58 → 66 | la balade (ao-dedans) |
| 66 → 72 | le belvédère (ao-belv), « It's free · link in bio » + l'adresse |

## Les bruitages (/real-sfx, banque RJP / Inkami)

Par `sons_aoga_styles.py` (les listes d'événements y sont, avec le numéro de chaque son dans la banque) : un brouillon de
chaque style (musique, sans voix, à moitié de la taille), la liste `evenements.json` dans `videos/carte/calendrier/sfx-aoga-<style>/`,
les sons choisis (`work/choix.json`), +3 dB, le coup −4 dB, le mélange (`--duck --no-match-layer`), la critique ; la piste
copiée dans `public/sfx/aoga-<style>-sfx.wav`, jouée à 0,63 sous la voix comme dans la 1re vidéo. Pas un son répété plus de
deux fois.
- **Grand texte** : un souffle profond sous le zoom satellite, un souffle court différent sur chaque coupe (sweep, swoosh, vent,
  air), un petit coup sur le « H » de l'héliport, le grand coup sourd sur 1785, le souffle puissant du recul de la carte, le vent
  quand la caméra descend dans le cratère.
- **Carnet de voyage** : le papier sur chaque glissement d'une photo à l'autre (paper-slide, move, page-turn, slice), le coup
  sourd sur 1785, le recul, le vent, et le tampon sur papier (`stamp-on-paper`, Openverse) quand le sceau tombe.
- **La carte d'abord** : le papier à chaque fiche qui sort de l'île, le coup sourd sur 1785, le recul, le vent.
- **Documentaire calme** : peu de sons et doux (transition-soft, wind-woosh-throw, air-woosh-quick, sweep-fast, à 0,28) sur les
  fondus, le coup sourd (impact-deep-whoosh, passe-haut à 140 Hz : il s'empilait sur la basse de la musique), le recul, le vent.

Critique (tous les styles) : synchro 10, équilibre 10, variété 8,3 à 10 ; « volume » 5 seulement parce que le niveau final est
réglé ensuite par `finir.py` (−20 LUFS).

## Fabrication

    python outils/video/calendrier/rushes.py bo-orbite            # la carte (boucles.js), le 10/12/2026 à 10 h 30 ; écrit aussi
                                                                  # public/rushes/bo-orbite-positions.json
    # les plans du propriétaire en plus de ceux de la 1re vidéo (D:\Vidéos\Tik Tok\Vidéo lieux random japon\Aogashima.mp4, lu
    # seulement), dans public/clips/aogashima/ : falaise 19,48 (1,5 s), cote 26,98 (1,48), foret 28,55 (1,93), cote2 36,55 (1,48),
    # cratere 44,75 (3,38), soleil 53,6 (1,6), foret2 32,72 (1,2), village-long 7,72 (4,48), observatoire 38,12 (3,3),
    # vue-cratere 41,52 (3,13) ; même commande ffmpeg que dans plan-aogashima.md
    python outils/video/calendrier/sons_aoga_styles.py brouillons
    python outils/video/calendrier/sons_aoga_styles.py sons
    python outils/video/calendrier/finir.py AogaTexte AogaCarnet AogaCarte AogaDoc

Les vidéos : `videos/carte/calendrier/carte-japon-aogashima-grand-texte.mp4`, `-carnet`, `-sur-la-carte`, `-documentaire`
(et leurs versions `-sans-musique`, leurs miniatures) ; les textes à copier : `partage-aogashima-<style>.txt`.
