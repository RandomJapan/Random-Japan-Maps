"""Filme les prises des vidéos de la balade 3D (plans.js) dans la vraie balade, en 9:16 pour TikTok, 60 images/s.

    python outils/video/balade/rushes.py                    # toutes les prises
    python outils/video/balade/rushes.py it-plage tk-rame   # seulement celles-là
    python outils/video/balade/rushes.py it-plage --brouillon   # vite (×0,5, 15 images/s, 540 × 960) + une planche

Il faut le site en local (python -m http.server 8123 --directory site ; --port pour un autre ; --site, ou 'site' dans la prise : le jeu
en ligne), Microsoft Edge,
Playwright et ffmpeg (celui du système, sinon imageio-ffmpeg). Chaque prise devient
videos/balade/public/rushes/<prise>.mp4, le dossier « public » du montage (pas dans git).
La page fait 540 × 960 px CSS à ×2 (1080 × 1920) : la balade telle qu'on la voit sur un téléphone en hauteur, mais
sans le joystick ni les boutons du haut, et la boîte de dialogue remontée au-dessus de la légende de TikTok.
Comme les autres tournages (outils/video/) : ralenti.js ralentit tout le temps de la page (×0,08), une capture est prise
chaque fois que l'horloge de la prise passe 1/60 s ; Math.random est remplacé par un tirage à graine fixe, pour que
chaque prise soit la même à chaque tournage.
"""
import base64
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[2]
SORTIE = RACINE / 'videos' / 'balade' / 'public' / 'rushes'
BROUILLONS = RACINE / 'videos' / 'balade' / 'brouillons'
PORT = sys.argv[sys.argv.index('--port') + 1] if '--port' in sys.argv else '8123'
BROUILLON = '--brouillon' in sys.argv
# Le jeu en ligne, tel qu'un simple visiteur le voit (--site, ou 'site': True dans la prise ; le propriétaire, 2026-11-20, pour la vidéo de
# Sumi : « À filmer dans le jeu en ligne, en simple visiteur »). Rien n'y part : ni le compteur de visites (GoatCounter), ni la boutique.
EN_LIGNE = 'https://map.randomjapanplace.com'

# Les prises : le lieu, le voyageur, le compagnon (None : on le choisit au départ, la scène du trio), ce qui est
# déjà dans la mémoire du jeu (tampons, secrets, achats…), et l'interface montrée (dialogue : la boîte de dialogue,
# les tampons, les cartes ; tout : aussi le titre et les boutons du haut).
# les cinq secrets trouvés (cinq koban) ; tout ce que vend le marchand, déjà acheté
SECRETS = {'trouves': ['corbeaux', 'tresor', 'heike', 'okiku', 'miroir'], 'indices': []}
IPPEN_FINI = {'baladeSecrets': {'trouves': ['ippen'], 'indices': []}}
TOUT_ACHETE = {'baladeAchats': ['danse', 'traces', 'accessoires', 'feux', 'masque', 'happi', 'yukata', 'photo', 'gao', 'fuwa', 'saya', 'calendrier', 'kimonoOr', 'armure'],
               'baladeSecrets': SECRETS, 'baladeMarchandVu': 'oui'}
# Udo et Yakushima : les cinq tampons ; la clé du bateau ; le petit esprit qui nous suit (le secret fini)
UDO_TAMPONS = ['ema', 'inari', 'usagi', 'ochichi', 'undama']
YAKU_TAMPONS = ['yakujinja', 'sarushika', 'taikoiwa', 'wilson', 'jomonsugi']
BATEAU = {'baladeYakushima': 'oui'}
# Tottori : l'ombrelle en main ; le chrono des petits jeux, plus grand, sous la boîte de texte du montage
OMBRELLE = {'baladeTampons': {'tottori': ['crete', 'chameau', 'planche', 'musee', 'oasis']}, 'baladeTenue': {'fille': {'main': 'ombrelle'}}, 'baladeTenuesVues': ['ombrelle']}
CHRONO = '.chrono { top: 232px !important; transform: translateX(-50%) scale(1.5) !important; transform-origin: 50% 0; }'
# Tsubosaka-dera : le shamisen de Sawaichi en main ; la feuille du test des yeux et ses réponses, plus petites et plus bas que dans le jeu
SHAMISEN = {'baladeTampons': {'tsubosaka': ['kannon', 'daibutsu', 'yeux', 'fresque', 'osato']}, 'baladeTenue': {'fille': {'main': 'shamisen'}}, 'baladeTenuesVues': ['shamisen']}
TEST_YEUX = '.feuille { padding: 205px 14px calc(var(--bas) + 150px) !important; } .feuille-papier { width: 290px !important; }'
AMI_SUIT = {**BATEAU, 'baladeSecrets': {'trouves': ['esprits'], 'indices': ['ami-demande', 'ami-arrose', 'ami-suit', 'ami-dos']}}
PRISES = {
    # Vidéo 1 : la balade, les cinq lieux
    'it-plage': {'lieu': 'itsukushima'},
    'ao-belv': {'lieu': 'aogashima', 'ui': 'rien'},
    # la vidéo « boucles ouvertes » de la carte (2026-12-10) : marcher dans le cratère d'Aogashima
    'ao-dedans': {'lieu': 'aogashima', 'ui': 'rien'},
    # les autres vidéos « boucles ouvertes » (calendrier/plan-boucles-lieux.md, 2026-12-15) ; la fin du Pavillon d'or : kk-reflet
    'it-dedans': {'lieu': 'itsukushima', 'ui': 'rien'},
    'it-fin': {'lieu': 'itsukushima', 'ui': 'rien'},
    'hm-dedans': {'lieu': 'himeji', 'ui': 'rien'},
    'hm-fin': {'lieu': 'himeji', 'ui': 'rien'},
    'kk-dedans': {'lieu': 'kinkakuji', 'ui': 'rien'},
    # les cinq vidéos « boucles ouvertes » suivantes (calendrier/plan-boucles-lieux-2.md, 2026-12-21) ; bp-dedans plus bas (IPPEN_FINI)
    'gk-dedans': {'lieu': 'gokayama', 'ui': 'rien'},
    'tk-dedans': {'lieu': 'takachiho', 'ui': 'rien'},
    'gk-village': {'lieu': 'gokayama', 'ui': 'rien'},
    'hm-pont': {'lieu': 'himeji', 'ui': 'rien'},
    'tk-barque': {'lieu': 'takachiho', 'ui': 'rien'},
    'trio': {'lieu': 'itsukushima', 'compagnon': None, 'garder': [[1.5, 8.5]]},
    'it-herbes': {'lieu': 'itsukushima', 'garder': [[1.5, 6]]},
    'it-torii': {'lieu': 'itsukushima', 'garder': [[2.5, 6.8]]},
    'hm-koi': {'lieu': 'himeji', 'garder': [[1.5, 6.5]]},
    'gk-nuit': {'lieu': 'gokayama', 'ui': 'rien'},
    'it-feux': {'lieu': 'itsukushima', 'stockage': {'baladeAchats': ['feux']}, 'garder': [[2.5, 10.5]]},
    # Vidéo 2 : Takachiho en détail
    'tk-eau': {'lieu': 'takachiho', 'ui': 'rien'},
    'tk-rame': {'lieu': 'takachiho', 'garder': [[0, 10.5]]},
    'tk-somen': {'lieu': 'takachiho', 'garder': [[5, 17.5]]},
    'tk-kagura': {'lieu': 'takachiho', 'garder': [[1.5, 13.5]]},
    'tk-miroir': {'lieu': 'takachiho', 'garder': [[2, 9.5]]},
    'tk-eclipse': {'lieu': 'takachiho', 'garder': [[0.8, 3.8], [5.8, 9.2], [10.8, 15.2], [23.5, 29]]},
    'tk-grotte': {'lieu': 'takachiho', 'ui': 'rien', 'garder': [[17, 26]]},
    'tk-collier': {'lieu': 'takachiho', 'stockage': {'baladeTampons': {'takachiho': ['barque', 'somen', 'kagura', 'meoto']}}, 'garder': [[9.5, 18.5]]},
    # Vidéo 3 : les secrets, les koban, Bunbuku
    'it-corbeaux': {'lieu': 'itsukushima', 'garder': [[6.5, 14.5], [36, 50]]},
    'ao-carte': {'lieu': 'aogashima', 'garder': [[8, 13.5]]},
    'ao-tresor': {'lieu': 'aogashima', 'garder': [[2.5, 16.5]]},
    'gk-luciole': {'lieu': 'gokayama', 'garder': [[1, 9.5], [44, 58.5]]},
    'hm-okiku': {'lieu': 'himeji', 'garder': [[1, 15]]},
    'bunbuku': {'lieu': 'itsukushima', 'stockage': {'baladeSecrets': SECRETS}, 'garder': [[0.3, 4.5], [10, 18]]},
    'garde-robe': {'lieu': 'itsukushima', 'ui': 'rien', 'css': '.garde-robe { display: none !important; }', 'stockage': {**TOUT_ACHETE, 'baladeTampons': {'itsukushima': ['torii', 'sanctuaire', 'pagode', 'daim', 'momiji']}}},
    'trio6': {'lieu': 'itsukushima', 'compagnon': None, 'stockage': TOUT_ACHETE, 'garder': [[1.5, 9.8]]},
    'saisons': {'lieu': 'himeji', 'ui': 'rien'},
    'danse': {'lieu': 'itsukushima', 'ui': 'rien', 'stockage': TOUT_ACHETE},
    # Vidéo 4 : le Pavillon d'or (les textes du jeu cachés : ceux du montage disent ce que dit la voix)
    'kk-reflet': {'lieu': 'kinkakuji', 'ui': 'rien'},
    'kk-miroir': {'lieu': 'kinkakuji', 'ui': 'rien'},
    'kk-ryumon': {'lieu': 'kinkakuji', 'ui': 'rien'},
    'kk-zeni': {'lieu': 'kinkakuji', 'ui': 'rien', 'garder': [[3.5, 15.5]]},
    'kk-matcha': {'lieu': 'kinkakuji', 'ui': 'rien', 'garder': [[3, 14]]},
    'kk-goshuin': {'lieu': 'kinkakuji', 'ui': 'rien', 'garder': [[3, 14]]},
    'kk-ailes': {'lieu': 'kinkakuji', 'ui': 'rien', 'garder': [[10, 24.5]], 'stockage': {'baladeTampons': {'kinkakuji': ['ryumon', 'zeni', 'matcha', 'goshuin']}}},
    'kk-course': {'lieu': 'kinkakuji', 'ui': 'rien', 'stockage': {'baladeTampons': {'kinkakuji': ['kinkaku', 'ryumon', 'zeni', 'matcha', 'goshuin']},
                                                                 'baladeTenue': {'fille': {'dos': 'ailes'}}, 'baladeTenuesVues': ['ailes']}},
    'kk-nuit': {'lieu': 'kinkakuji', 'ui': 'rien', 'garder': [[0.5, 18.5]]},
    'kk-feux': {'lieu': 'kinkakuji', 'ui': 'rien', 'garder': [[1, 12]], 'stockage': {'baladeAchats': ['feux'], 'baladeSecrets': {'trouves': ['phenix'], 'indices': ['phenix-reflet']}}},
    # Vidéo 5 : les Enfers de Beppu (les textes du jeu cachés, comme pour le Pavillon d'or ; le secret d'Ippen noté trouvé, sauf
    # dans les deux plans qui le montrent : les lueurs des trois pierres, vues de loin, auraient dit où elles sont)
    'bp-umi': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-umi-clair': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-rue': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-oeufs': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-bulle': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-ronfle': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-oni': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-shiraike': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-chinoike': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-geyser': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-tampon': {'lieu': 'beppu', 'ui': 'rien', 'garder': [[6, 8.5], [11.5, 13.5]], 'stockage': {**IPPEN_FINI, 'baladeTampons': {'beppu': ['umi', 'bozu', 'kamado', 'chinoike']}}},
    'bp-cornes': {'lieu': 'beppu', 'ui': 'rien', 'stockage': {**IPPEN_FINI, 'baladeTampons': {'beppu': ['umi', 'bozu', 'kamado', 'shiraike', 'chinoike']},
                                                               'baladeTenue': {'fille': {'tete': 'cornes'}}, 'baladeTenuesVues': ['cornes']}},
    'bp-pierre': {'lieu': 'beppu', 'ui': 'rien'},
    'bp-lancer': {'lieu': 'beppu', 'ui': 'rien', 'garder': [[1.5, 7.5]], 'stockage': {'baladeSecrets': {'trouves': [], 'indices': ['ippen', 'ippen-p1']}}},
    'bp-nuit': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    'bp-dedans': {'lieu': 'beppu', 'ui': 'rien', 'stockage': IPPEN_FINI},
    # Vidéo 6 : le sanctuaire Motonosumi (les textes du jeu cachés ; le secret pas trouvé : la nuit, le 124e torii est là)
    'mt-vue': {'lieu': 'motonosumi', 'ui': 'rien'},
    'mt-tunnel': {'lieu': 'motonosumi', 'ui': 'rien'},
    'mt-piece': {'lieu': 'motonosumi', 'ui': 'rien', 'stockage': {'baladeTampons': {'motonosumi': ['saisen']}}},
    'mt-souffle': {'lieu': 'motonosumi', 'ui': 'rien'},
    'mt-kitsune': {'lieu': 'motonosumi', 'ui': 'rien', 'garder': [[0, 5.5], [8, 12.5]], 'stockage': {'baladeTampons': {'motonosumi': ['vue', 'saisen', 'torii', 'shiofuki']}}},
    'mt-renard': {'lieu': 'motonosumi', 'ui': 'rien', 'stockage': {'baladeTampons': {'motonosumi': ['vue', 'saisen', 'torii', 'shiofuki', 'kitsune']},
                                                               'baladeTenue': {'fille': {'tete': 'renard'}}, 'baladeTenuesVues': ['renard']}},
    'mt-nuit': {'lieu': 'motonosumi', 'ui': 'rien'},
    'mt-124': {'lieu': 'motonosumi', 'ui': 'rien'},
    'mt-fin': {'lieu': 'motonosumi', 'ui': 'rien'},
    # Vidéo 7 : les Trente Bouddhas (les textes du jeu cachés ; le secret pas trouvé : la nuit, l'oni n'est pas à son brasero)
    'sb-brume': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-torii': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-escalier': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-do': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-bouddhas': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-waraji': {'lieu': 'sanjubutsu', 'ui': 'rien', 'stockage': {'baladeTampons': {'sanjubutsu': ['waraji']}}},
    'sb-vue': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-cloche': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-bougie': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-echo': {'lieu': 'sanjubutsu', 'ui': 'rien', 'garder': [[0, 4], [11, 22.5]], 'stockage': {'baladeTampons': {'sanjubutsu': ['vue', 'waraji', 'kane', 'hotoke']}}},
    'sb-etole': {'lieu': 'sanjubutsu', 'ui': 'rien', 'stockage': {'baladeTampons': {'sanjubutsu': ['vue', 'waraji', 'kane', 'hotoke', 'yamabiko']},
                                                                'baladeTenue': {'fille': {'cou': 'yamabushi'}}, 'baladeTenuesVues': ['yamabushi']}},
    'sb-nuit-cloche': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-torche': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    'sb-fin': {'lieu': 'sanjubutsu', 'ui': 'rien'},
    # Vidéo 8 : Udo et Yakushima (les textes du jeu cachés ; Yakushima s'ouvre avec la clé du bateau, baladeYakushima)
    'ud-grotte': {'lieu': 'udo', 'ui': 'rien'},
    'ud-boule': {'lieu': 'udo', 'ui': 'rien'},
    'ud-lapin': {'lieu': 'udo', 'ui': 'rien'},
    'ud-torii': {'lieu': 'udo', 'ui': 'rien'},
    'ud-cape': {'lieu': 'udo', 'ui': 'rien', 'garder': [[6.2, 10], [13, 19.5]], 'stockage': {'baladeTampons': {'udo': ['ema', 'usagi', 'ochichi', 'undama']}}},
    'ud-plumes': {'lieu': 'udo', 'ui': 'rien', 'stockage': {'baladeTampons': {'udo': UDO_TAMPONS}, 'baladeTenue': {'fille': {'dos': 'cormoran'}}, 'baladeTenuesVues': ['cormoran']}},
    'ud-batelier': {'lieu': 'udo', 'ui': 'rien', 'stockage': {'baladeTampons': {'udo': UDO_TAMPONS}}},
    'ud-traversee': {'lieu': 'udo', 'ui': 'rien', 'stockage': {'baladeTampons': {'udo': UDO_TAMPONS}}},
    'yk-foret': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-nuit': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-port': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-pont': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-singe': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-coeur': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-jomon': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-loup': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': {**BATEAU, 'baladeTampons': {'yakushima': YAKU_TAMPONS}, 'baladeTenue': {'fille': {'dos': 'loup'}}, 'baladeTenuesVues': ['loup']}},
    'yk-esprit': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': BATEAU},
    'yk-creux': {'lieu': 'yakushima', 'ui': 'rien', 'garder': [[1.5, 11.5]], 'stockage': {**BATEAU, 'baladeSecrets': {'trouves': [], 'indices': ['esprit-e1', 'esprit-e2', 'esprit-e3', 'esprit-e4', 'esprit-e5']}}},
    'yk-cerf': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': {**BATEAU, 'baladeSecrets': {'trouves': [], 'indices': ['cedre-ouvert']}}},
    'yk-ami': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': AMI_SUIT},
    'yk-dos': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': AMI_SUIT},
    'yk-fin': {'lieu': 'yakushima', 'ui': 'rien', 'stockage': AMI_SUIT},
    # Vidéo 9 : les dunes de Tottori (les textes du jeu cachés, sauf le chrono, sous la boîte de texte du montage)
    'tt-mur': {'lieu': 'tottori', 'ui': 'rien'},
    'tt-escalier': {'lieu': 'tottori', 'ui': 'rien'},
    'tt-crete': {'lieu': 'tottori', 'ui': 'rien'},
    'tt-chameau': {'lieu': 'tottori', 'ui': 'rien', 'garder': [[12.4, 16.2]]},
    'tt-planche': {'lieu': 'tottori', 'ui': 'rien', 'css': CHRONO, 'garder': [[8.2, 11.6], [19, 25.6]]},
    'tt-lift': {'lieu': 'tottori', 'ui': 'rien', 'garder': [[39.8, 43.4]]},
    'tt-repas': {'lieu': 'tottori', 'ui': 'rien', 'garder': [[3.8, 9.5]]},
    'tt-jumelles': {'lieu': 'tottori', 'ui': 'rien', 'css': CHRONO, 'garder': [[2.6, 6.2]]},
    'tt-musee': {'lieu': 'tottori', 'ui': 'rien'},
    'tt-oasis': {'lieu': 'tottori', 'ui': 'rien'},
    'tt-tampon': {'lieu': 'tottori', 'ui': 'rien', 'garder': [[5.2, 8.4], [11.6, 15.9]], 'stockage': {'baladeTampons': {'tottori': ['crete', 'chameau', 'planche', 'musee']}}},
    'tt-ombrelle': {'lieu': 'tottori', 'ui': 'rien', 'stockage': OMBRELLE},
    'tt-traces': {'lieu': 'tottori', 'ui': 'rien'},
    'tt-grelot': {'lieu': 'tottori', 'ui': 'rien'},
    'tt-lune': {'lieu': 'tottori', 'ui': 'rien', 'stockage': {'baladeSecrets': {'trouves': ['caravane'], 'indices': []}}},
    'tt-fin': {'lieu': 'tottori', 'ui': 'rien', 'stockage': OMBRELLE},
    # Vidéo 10 : Tsubosaka-dera (les textes du jeu cachés, sauf le test des yeux : sa feuille et ses quatre réponses, la feuille plus petite et
    # plus bas que dans le jeu, sous la boîte de texte du montage)
    'ts-place': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-bus': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-nio': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-encens': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-gong': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-test': {'lieu': 'tsubosaka', 'ui': 'dialogue', 'css': TEST_YEUX, 'garder': [[4.5, 10]]},
    'ts-lunettes': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-poupees': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-the': {'lieu': 'tsubosaka', 'ui': 'rien', 'garder': [[5, 12]]},
    'ts-grotte': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-stupa': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-nehan': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-kannon': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-couloir': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-sawaichi': {'lieu': 'tsubosaka', 'ui': 'rien', 'garder': [[5, 15]]},
    'ts-tampon': {'lieu': 'tsubosaka', 'ui': 'rien', 'garder': [[12.5, 26]], 'stockage': {'baladeTampons': {'tsubosaka': ['kannon', 'daibutsu', 'yeux', 'fresque']}}},
    'ts-shamisen': {'lieu': 'tsubosaka', 'ui': 'rien', 'stockage': SHAMISEN},
    'ts-nuit': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-sentier': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-rocher': {'lieu': 'tsubosaka', 'ui': 'rien'},
    'ts-fin': {'lieu': 'tsubosaka', 'ui': 'rien'},
}
# Vidéo 11 : Sumi, le peintre Inkami (2026-11-20), dans le jeu en ligne (site) ; « You, as a samurai » : le portrait du garçon. La fenêtre
# du tableau réduite à 0,8 et remontée en haut de l'écran : son bouton rouge passe au-dessus de la légende de TikTok, et le montage garde la
# place d'écrire sous le tableau.
FENETRE = '.fond-tableau { place-items: start center !important; padding-top: 6px !important; } .cadre-tableau { zoom: 0.8; } .bulle-action { display: none !important; }'
PRISES.update({
    **{n: {'lieu': l, 'ui': 'rien', 'site': True} for n, l in [('sm-visage', 'itsukushima'), ('sm-large', 'itsukushima'), ('sm-salut', 'itsukushima'),
                                                               ('sm-himeji', 'himeji'), ('sm-tottori', 'tottori'), ('sm-tsubosaka', 'tsubosaka'),
                                                               ('sm-pinceau', 'itsukushima'), ('sm-journal', 'himeji'), ('sm-nuit', 'itsukushima')]},
    **{f'sm-p-{l}': {'lieu': l, 'ui': 'rien', 'site': True, **({'stockage': BATEAU} if l == 'yakushima' else {})}
       for l in ['aogashima', 'gokayama', 'takachiho', 'kinkakuji', 'beppu', 'motonosumi', 'sanjubutsu', 'udo', 'yakushima']},
    'sm-parler': {'lieu': 'itsukushima', 'site': True, 'stockage': {'baladePeintreVu': 'oui'}, 'css': FENETRE},
    'sm-samourai': {'lieu': 'himeji', 'site': True, 'css': FENETRE},
    'sm-chamelier': {'lieu': 'tottori', 'site': True, 'css': FENETRE},
    'sm-voyageur': {'lieu': 'himeji', 'site': True, 'perso': 'garcon', 'css': FENETRE},
})
# Vidéo 12 : la fête de la neige d'Iiyama (2026-11-21), dans le jeu en ligne (site). Tant qu'aucun tampon du village n'est fait, le lieu
# montre la navette à l'arrivée et son chauffeur appelle qui passe : un tampon du village noté fait (nabe, ou jinja pour la prise du repas)
# l'en empêche. Le masque : les cinq tampons, la récompense déjà vue (sinon sa fiche s'ouvre à l'arrivée).
IIYAMA_VU = {'baladeTampons': {'iiyama': ['nabe']}}
CINQ_IIYAMA = {'baladeTampons': {'iiyama': ['yukizo', 'slider', 'toro', 'nabe', 'jinja']}, 'baladeTenuesVues': ['tengu']}
PRISES.update({
    **{n: {'lieu': 'iiyama', 'ui': 'rien', 'site': True, 'stockage': IIYAMA_VU} for n in [
        'iy-vieux', 'iy-arrivee', 'iy-rue', 'iy-etal', 'iy-dragon', 'iy-jizo', 'iy-toboggan', 'iy-navette', 'iy-torii', 'iy-nuit', 'iy-tengu', 'iy-fin']},
    'iy-daruma': {'lieu': 'iiyama', 'ui': 'rien', 'site': True, 'stockage': IIYAMA_VU},
    'iy-lanterne': {'lieu': 'iiyama', 'ui': 'rien', 'site': True, 'stockage': IIYAMA_VU},
    'iy-bouee': {'lieu': 'iiyama', 'ui': 'dialogue', 'site': True, 'stockage': IIYAMA_VU, 'css': CHRONO, 'garder': [[11.0, 37.5]]},
    'iy-nabe': {'lieu': 'iiyama', 'ui': 'rien', 'site': True, 'stockage': {'baladeTampons': {'iiyama': ['jinja']}}},
    'iy-priere': {'lieu': 'iiyama', 'ui': 'rien', 'site': True, 'stockage': IIYAMA_VU},
    'iy-masque': {'lieu': 'iiyama', 'ui': 'rien', 'site': True, 'stockage': CINQ_IIYAMA},
    'iy-flamme': {'lieu': 'iiyama', 'ui': 'rien', 'site': True, 'stockage': IIYAMA_VU, 'garder': [[15.9, 20.8]]},
})
DEFAUT = {'perso': 'fille', 'compagnon': 'kon', 'stockage': {}, 'ui': 'dialogue'}

GRAINE = """(() => { let s = 20261026; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();"""
# l'interface pour la vidéo : rien en haut (les onglets de TikTok), pas de joystick ; la boîte de dialogue au-dessus
# de la légende (le bas de l'écran) et à gauche des boutons de TikTok (le côté droit)
CSS = {
    'dialogue': """
.titre, .boutons-haut, .joystick, .bouton-a { display: none !important; }
body:not(.aide-film) .aide { display: none !important; }
:root { --bas: 240px !important; }
.dialogue { width: 446px !important; left: 14px !important; transform: none !important; }
.dialogue-choix { right: auto !important; left: 250px !important; }
""",
    'tout': """
.aide, .joystick, .bouton-a { display: none !important; }
:root { --bas: 240px !important; }
.dialogue { width: 446px !important; left: 14px !important; transform: none !important; }
""",
    'rien': """
.titre, .boutons-haut, .aide, .joystick, .bouton-a, .bulle-action, .dialogue, .dialogue-choix { display: none !important; }
""",
}


def ffmpeg():
    return shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()


def tourner(nav, nom, r, facteur, ips, echelle):
    ctx = nav.new_context(viewport={'width': 540, 'height': 960}, device_scale_factor=2)
    stockage = {'langue': 'en', 'baladePerso': r['perso'], 'baladeMusique': 'non', 'baladeSon': 'non', **r['stockage']}
    ctx.add_init_script('try { localStorage.clear(); ' + ''.join(
        f'localStorage.setItem({json.dumps(k)}, {json.dumps(v if isinstance(v, str) else json.dumps(v))}); ' for k, v in stockage.items()) + '} catch {}')
    ctx.add_init_script(f'window.__FACTEUR_RALENTI = {facteur};')
    ctx.add_init_script((RACINE / 'outils' / 'video' / 'ralenti.js').read_text(encoding='utf-8'))
    ctx.add_init_script(GRAINE)
    ctx.route(re.compile(r'^https://([a-z0-9-]+\.)*goatcounter\.com/'), lambda route: route.abort())
    ctx.route(re.compile(r'^https://([a-z0-9-]+\.)*inkami\.art/'), lambda route: route.fulfill(status=200, content_type='text/html', body='<!doctype html><title>.</title>'))
    p = ctx.new_page()
    erreurs = []
    p.on('pageerror', lambda ex: erreurs.append(str(ex)))
    compagnon = f'&compagnon={r["compagnon"]}' if r['compagnon'] else ''
    site = EN_LIGNE if r.get('site') or '--site' in sys.argv else f'http://localhost:{PORT}'
    p.goto(f'{site}/balade/?lieu={r["lieu"]}&perso={r["perso"]}&langue=en{compagnon}')
    p.wait_for_function('window.__pret === true', timeout=120000)
    p.add_style_tag(content=CSS[r['ui']] + r.get('css', ''))
    if r['compagnon']:
        # l'accueil (« Te revoilà… », le mot du compagnon) : passé avant de tourner
        for _ in range(40):
            p.wait_for_timeout(200)
            if p.evaluate("balade.etat.mode === 'jeu' && document.querySelector('.dialogue').hidden"):
                break
            p.keyboard.press('KeyE')
    p.evaluate(f'window.__PRISE = {json.dumps(nom)}')
    p.add_script_tag(content=(ICI / 'plans.js').read_text(encoding='utf-8'))
    p.evaluate('window.__film.preparer()')
    p.wait_for_timeout(1500)
    cdp = ctx.new_cdp_session(p)
    capture = {'format': 'jpeg', 'quality': 93, 'clip': {'x': 0, 'y': 0, 'width': 540, 'height': 960, 'scale': echelle}}
    duree = p.evaluate('window.__film.duree')
    # les passages filmés ([début, fin] en secondes de la prise) ; entre eux, la page va à vitesse normale
    fenetres = r.get('garder') or [[0, duree]]
    p.evaluate('window.__ralentir(); window.__film.demarrer()')
    if fenetres[0][0] > 0.6:
        p.evaluate('window.__changerFacteur(1)')
    debut, sorties, mesures = time.time(), [], []
    for j, (a, b) in enumerate(fenetres):
        if a > 0.6:
            while p.evaluate('window.__film.t()') < a - 0.5:
                time.sleep(0.004)
            p.evaluate(f'window.__changerFacteur({facteur})')
        images = Path(tempfile.mkdtemp(prefix=f'rush-{nom}-{j}-'))
        k0, n = int(round(a * ips)), int(round((b - a) * ips))
        k = 0
        while k < n:
            tf = p.evaluate('window.__film.t()')
            if tf < (k0 + k) / ips:
                time.sleep(0.003)
                continue
            t1 = time.time()
            donnees = base64.b64decode(cdp.send('Page.captureScreenshot', capture)['data'])
            mesures.append(time.time() - t1)
            while k < n and (k0 + k) / ips <= tf:
                (images / f'{k:05d}.jpg').write_bytes(donnees)
                k += 1
            if k % (ips * 2) == 0:
                print(f'  {nom} {(k0 + k) / ips:4.1f} s / {b:.1f} ({time.time() - debut:.0f} s)', flush=True)
        sorties.append((images, n, a))
        if j < len(fenetres) - 1:
            p.evaluate('window.__changerFacteur(1)')
    ctx.close()
    if mesures:
        print(f'  capture : {1000 * sum(mesures) / len(mesures):.0f} ms en moyenne', flush=True)
    if erreurs:
        print('  erreurs de la page :', *erreurs[:5], sep='\n    ')
    return sorties


def encoder(images, f, ips):
    couleurs = ['-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
    subprocess.run([ffmpeg(), '-hide_banner', '-loglevel', 'error', '-y', '-framerate', str(ips), '-i', str(images / '%05d.jpg'),
                    '-vf', 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-g', '15', *couleurs, '-r', str(ips),
                    '-movflags', '+faststart', '-an', str(f)], check=True)


def planche(images, n, f):
    """Une planche de 12 images de la prise (le brouillon)."""
    from PIL import Image
    pas = max(1, n // 12)
    vignettes = [Image.open(images / f'{i:05d}.jpg').resize((270, 480)) for i in range(0, n, pas)][:12]
    p = Image.new('RGB', (270 * 6, 480 * 2), 'white')
    for i, v in enumerate(vignettes):
        p.paste(v, ((i % 6) * 270, (i // 6) * 480))
    p.save(f, quality=86)


def main():
    noms = [a for a in sys.argv[1:] if a in PRISES] or list(PRISES)
    facteur, ips, echelle = (0.5, 15, 1) if BROUILLON else (0.08, 60, 2)
    dossier = BROUILLONS if BROUILLON else SORTIE
    dossier.mkdir(parents=True, exist_ok=True)
    index = json.loads((dossier / 'index.json').read_text(encoding='utf-8')) if (dossier / 'index.json').exists() else {}
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        for nom in noms:
            r = {**DEFAUT, **PRISES[nom]}
            t0 = time.time()
            sorties = tourner(nav, nom, r, facteur, ips, echelle)
            for j, (images, n, a) in enumerate(sorties):
                # (plusieurs passages : <prise>-1.mp4, <prise>-2.mp4… ; leurs débuts dans la prise sont notés dans index.json)
                f = dossier / (f'{nom}.mp4' if len(sorties) == 1 else f'{nom}-{j + 1}.mp4')
                encoder(images, f, ips)
                if BROUILLON:
                    planche(images, n, f.with_suffix('.jpg'))
                shutil.rmtree(images, ignore_errors=True)
                index[f.stem] = a
                print(f'{f.stem} : {n} images ({time.time() - t0:.0f} s) → {f}', flush=True)
            (dossier / 'index.json').write_text(json.dumps(index, indent=1), encoding='utf-8')
        nav.close()


if __name__ == '__main__':
    main()
