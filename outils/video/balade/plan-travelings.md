# Trois vidéos en travelling (2026-12-31)

Demande du propriétaire : « Fais encore 3 vidéos différentes avec le traveling », après « 17 real places in Japan. One ride. » et
« Explore Japan with this game ». Trois mouvements de caméra, trois idées, trois musiques : rien ne se ressemble.
Méthode : le plan court de brag-slim (accroche, 2-3 temps forts, chute), les règles de montage du propriétaire, `trajet.py` pour filmer.

| | 1. When to visit Japan | 2. Where is this fox running? | 3. One night train across Japan |
|---|---|---|---|
| Travelling | circulaire : la caméra tourne, toujours dans le même sens | de poursuite : au ras du sol, derrière Kon | latéral : le Japon défile à la fenêtre |
| Idée | un mois, un lieu, une raison | à chaque saut, un autre vrai lieu ; à toi de le reconnaître | un train de nuit qui n'existe pas, du nord au sud |
| Objet à l'écran | un calendrier dont on arrache les feuilles | une bande de 12 cases, une empreinte par lieu | le panneau à rouleau du wagon (方向幕) |
| Musique | « Ancien Japon » en valse, 80 à la minute (`ancien_valse.py`) | « J-pop énergique », 160 (`jpop_renard.py`) | « City pop de nuit », 100 (`city_pop_train.py`) |
| Rythme | 2,25 s par mois, 33,75 s | 1,5 s par lieu, 30 s | 2,4 s par arrêt, 31,2 s |
| Chute | « Which month is yours? », et le tour recommence | Kon rentre chez lui : le sanctuaire qu'un renard blanc a demandé | « This train doesn't exist. But every stop is real. » |
| Commentaires | le mois de chacun | combien de lieux reconnus | où l'on descendrait |

Fabrication : `TRAJET=annee|renard|train|wagon python outils/video/balade/trajet.py --film` (plans : `<film>_plans.py`), puis
`traveling_montage.py annee|renard|train fond`, `voix`, `sons`, `final` ; textes dans `montage/src/Traveling.tsx` ; le train est assemblé par
`train_fond.py` (le wagon est un décor construit pour la vidéo, il n'existe pas dans le jeu).

## Les mois, et d'où vient chaque raison
- Janvier, Udo : le premier lever de soleil de l'année sur le Pacifique (tourisme de Miyazaki).
- Février, Iiyama : la fête de la neige, à la mi-février.
- Mars, Dōgo : la fête de printemps des bains, autour du 19 au 21 mars.
- Avril, Himeji : les cerisiers en pleine floraison (31 mars 2023, 7 avril 2024).
- Mai, Takachiho : les barques, avant la saison des pluies.
- Juin, Yakushima : le mois le plus pluvieux, la mousse la plus verte.
- Juillet, Motonosumi : les lampes des bateaux qui pêchent le calmar, visibles de mai à août (tourisme de Nagato).
- Août, Tottori : la fête Shan-shan et ses ombrelles, à la mi-août.
- Septembre, Gokayama : la fête du kokiriko, les 25 et 26 septembre, l'une des plus vieilles chansons du Japon.
- Octobre, Nagoro : la fête des épouvantails, début octobre.
- Novembre, le Pavillon d'or : les érables, de la mi à la fin novembre.
- Décembre, Beppu : le feu d'artifice de Noël (dates différentes chaque année : aucune à l'écran).
Motonosumi : fondé en 1955 par un pêcheur à qui un renard blanc l'a demandé en rêve (`site/balade/motonosumi.js`).
