"""Les épisodes de « Japan Daily » (2026-11-25) : une énigme par jour, numérotée, sur un lieu de la carte.

Pour un nouvel épisode : ajouter une ligne ici, puis
    python outils/video/daily/preparer.py 6
    python outils/video/daily/rushes.py 6
    python outils/video/daily/finir.py 6

Chaque épisode : le nom du lieu tel qu'il est dans le Sheet (« Nom (EN) »), son fichier dans les vidéos des lieux
(D:\\Vidéos\\Tik Tok\\Vidéo lieux random japon), l'énigme (la seconde où commence le plan de 3 s qui ouvre la vidéo, sans nom
écrit dessus) et le plus beau plan (sa seconde de début et sa durée dans la vidéo source : il est joué en 2,5 s, ralenti s'il
est plus court). « affiche » : le nom en capitales, coupé où il faut. « cadre » (facultatif) : (zoom, x, y) pour recadrer un
plan, par exemple pour sortir du cadre le cartouche du nom que les vidéos récentes ont en haut à gauche.

Les règles du choix (le marketing, 2026-11-25) : jamais le lieu du défi du jour en cours (ni ceux des jours où l'épisode
sera publié : le script de la session du 2026-11-25 les calculait avec lieuDuJour de defi.js), des lieux moins connus que
Kinkaku-ji d'abord, une région différente d'un jour à l'autre. Jamais Kumamon à l'image (Nagoro en a un dans sa classe).
Chaque plan tient entre deux coupes du montage du propriétaire (trouvées par ffmpeg, select='gt(scene,0.25)') : une
énigme qui commençait 0,1 s trop tôt montrait le plan d'avant à l'image 0 (la couverture), ou le titre écrit du lieu.
"""

EPISODES = {
    1: {'lieu': 'Okuoi Rainbow Bridge', 'affiche': 'OKUOI RAINBOW\nBRIDGE', 'fichier': 'Okuoi Rainbow Bridge.mp4',
        'enigme': 31.5, 'beau': (22.85, 1.85)},
    2: {'lieu': 'Okama Crater', 'affiche': 'OKAMA\nCRATER', 'fichier': 'Okama.mov',
        'enigme': 12.3, 'beau': (4.0, 2.5)},
    3: {'lieu': 'Keya no Oto', 'affiche': 'KEYA NO OTO', 'fichier': 'Keya no Ohto.mp4',
        'enigme': 18.75, 'beau': (7.75, 1.55)},
    4: {'lieu': 'Nagoro Scarecrow Village', 'affiche': 'NAGORO\nSCARECROW\nVILLAGE', 'fichier': 'Nagoro Scarecrow Village.mp4',
        'enigme': 13.0, 'beau': (35.0, 2.0)},
    5: {'lieu': 'Uradome Coast', 'affiche': 'URADOME\nCOAST', 'fichier': 'Uradome Coast.mp4',
        'enigme': 7.8, 'beau': (34.55, 2.45)},
    # La 2e série (2026-12-12, le propriétaire : « Refais une série de 5 vidéos Japan Daily et tu peux remettre des émojis […]
    # de temps en temps ») : version 2 (Daily2.tsx), aux règles de montage du 2026-12-02 (les cartouches de la carte, ses
    # couleurs et ses polices) sur « J-pop énergique » ; le plus beau plan dure 3 s ; 'enigme_duree' : une énigme plus courte
    # que 3 s entre deux coupes du propriétaire, ralentie pour durer 3 s. Hors des défis du jour du 11 au 26/12 (Kinkaku-ji,
    # Kotohira, Hotel Iya Onsen, Mioya, Hirosaki Park, Lake Tazawa, Ashino Park, Mount Nantai, Takeda Castle, Tamura Shrine,
    # Kuguri Rock, Kokura Castle, Sanjūsangen-dō, Meiji Utsunoya Tunnel, Himeji Castle, Yakushima). 'y_devine' : la hauteur (px)
    # du cartouche « Comment your guess » quand, au milieu (820), il cacherait le sujet de l'énigme figée.
    6: {'version': 2, 'lieu': 'Oya History Museum', 'affiche': 'Oya History\nMuseum', 'fichier': 'Oya History Museum.mp4',
        'enigme': 20.62, 'beau': (31.1, 3.0), 'cadre': (1.26, 0.5, 1.0)},
    7: {'version': 2, 'lieu': 'Toyokoro Ice Beach', 'affiche': 'Toyokoro\nIce Beach', 'fichier': 'Toyokoro Ice Beach.mp4',
        'enigme': 16.9, 'beau': (24.0, 3.0), 'cadre': (1.26, 0.5, 1.0)},
    8: {'version': 2, 'lieu': 'Ine Fishing Village', 'affiche': 'Ine Fishing\nVillage', 'fichier': 'Ine Fishing Village.mov',
        'enigme': 9.2, 'enigme_duree': 2.7, 'beau': (12.1, 2.05), 'y_devine': 1330},
    9: {'version': 2, 'lieu': 'Irabu Bridge', 'affiche': 'Irabu Bridge', 'fichier': 'Irabu Bridge.mp4',
        'enigme': 8.9, 'beau': (12.7, 3.0)},
    10: {'version': 2, 'lieu': 'Tsuru no Maihashi Bridge', 'affiche': 'Tsuru no Maihashi\nBridge', 'fichier': 'Tsuru no Maihashi Bridge.mp4',
         'enigme': 26.65, 'beau': (10.95, 2.35), 'y_devine': 1330},
    # La 3e série (2026-12-21, le propriétaire : « Refais 5 Japan Daily ») : la même version 2. Hors des défis du jour du 21/12
    # au 12/01 (Kuguri Rock, Kokura Castle, Sanjūsangen-dō, Meiji Utsunoya Tunnel, Himeji Castle, Yakushima, Oyama Shrine Peak
    # Sanctuary, Tatsusawa Fudo Waterfall, Uradome Coast, Harajiri Falls, Hirayu Waterfall, Mount Daisen, Choraku-ji, Izanagi
    # Shrine, Tsubosaka-dera, Einoo Tsurugi Shrine, Irabu Bridge, Shimonada Station, Inariyama Shrine, Lake Kinrin, Saijo Inari,
    # Kamioka Castle, The Great Wisteria of Nakayama). Écartés : les vidéos au titre incrusté sur tous les plans (Jogasaki,
    # Kawachi Fujien), le temple Sazae (images trop compressées), Kabushima (Aomori, comme le jour 10).
    11: {'version': 2, 'lieu': 'Onaruto Bridge', 'affiche': 'Onaruto Bridge', 'fichier': 'Onaruto Bridge.mov',
         'enigme': 27.65, 'beau': (25.25, 2.25)},
    12: {'version': 2, 'lieu': 'Mount Omuro', 'affiche': 'Mount Omuro', 'fichier': 'Mount Omuro.mov',
         'enigme': 29.0, 'beau': (25.8, 2.05)},
    13: {'version': 2, 'lieu': 'Shirahige Shrine', 'affiche': 'Shirahige\nShrine', 'fichier': 'Shirahige Shrine.mp4',
         'enigme': 9.6, 'beau': (24.6, 3.0), 'y_devine': 1330},
    14: {'version': 2, 'lieu': 'Shirogane Blue Pond', 'affiche': 'Shirogane\nBlue Pond', 'fichier': 'Shirogane Blue Pond.mp4',
         'enigme': 18.35, 'enigme_duree': 2.75, 'beau': (40.55, 2.4), 'y_devine': 1330},
    15: {'version': 2, 'lieu': 'Sendai Daikannon', 'affiche': 'Sendai\nDaikannon', 'fichier': 'Sendai Daikannon.mp4',
         'enigme': 13.25, 'enigme_duree': 2.0, 'beau': (11.22, 1.93), 'y_devine': 1330},
}
