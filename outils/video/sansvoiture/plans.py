"""Coupe les plans du propriétaire pour les trois vidéos « sans voiture » (plan.md), avec le même outil que les « boucles
ouvertes » (../calendrier/plans_lieux.py : les originaux sont seulement lus ; un plan ralenti reçoit des images recalculées).
    python outils/video/sansvoiture/plans.py [video ou video/plan ...]
Les plans vont dans videos/carte/calendrier/public/clips/<video>/<plan>.mp4, à 60 images/s.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'calendrier'))
import plans_lieux  # noqa: E402

INE, NACHI, TAISHA, SHIMONADA = 'Ine Fishing Village.mov', 'Nachi falls.mp4', 'Kumano Nachi-taisha.mp4', 'Shimonada Station.mov'
# (la vidéo, le début et la fin dans la vidéo en s, la durée voulue en s ; None : sa vraie vitesse)
PLANS = {
    'ine': {'duo': (INE, 11.97, 14.17, 2.35), 'port': (INE, 21.68, 24.80, None), 'ruelle': (INE, 19.68, 21.58, None),
            'dedans': (INE, 31.15, 32.55, None), 'the': (INE, 36.00, 37.30, None), 'soda': (INE, 43.05, 44.30, None),
            'ciel': (INE, 15.82, 17.35, None), 'baie': (INE, 17.45, 19.55, None), 'large': (INE, 44.42, 46.30, None),
            'eau': (INE, 28.60, 30.60, None), 'rangee': (INE, 9.08, 11.88, None)},
    'nachi': {'pagode': (TAISHA, 9.15, 12.00, None), 'marches': (TAISHA, 12.95, 15.80, None), 'pleine': (NACHI, 34.97, 36.36, 1.6),
              'nuit': (NACHI, 38.78, 42.12, 5.3), 'torii': (TAISHA, 19.18, 20.86, 1.9), 'falaise': (TAISHA, 20.98, 22.90, None),
              'eau': (NACHI, 42.28, 44.32, None), 'vallee': (NACHI, 37.55, 38.65, 1.6)},
    'shimonada': {'rouge': (SHIMONADA, 22.12, 24.36, 2.35), 'sombre': (SHIMONADA, 21.12, 22.03, None), 'depart': (SHIMONADA, 29.15, 31.42, 3.05),
                  'arrivee': (SHIMONADA, 17.06, 19.48, None), 'bancs': (SHIMONADA, 32.13, 33.32, 1.25), 'soleil': (SHIMONADA, 22.12, 24.36, None),
                  'nuit': (SHIMONADA, 41.44, 42.96, 3.7), 'vide': (SHIMONADA, 33.42, 35.33, 2.65), 'vide2': (SHIMONADA, 35.42, 36.32, 1.45)},
}


def main():
    choix = sys.argv[1:]
    travaux = [(v, src, p, a, b, d) for v, plans in PLANS.items() for p, (src, a, b, d) in plans.items()
               if not choix or v in choix or f'{v}/{p}' in choix]
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(lambda t: plans_lieux.couper(*t), travaux))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
