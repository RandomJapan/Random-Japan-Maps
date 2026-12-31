# -*- coding: utf-8 -*-
"""Les plans de « Imagine one night train across Japan » (trajet.py, avec TRAJET=train) : ce qu'on voit par la fenêtre d'un train qui n'existe pas. La
caméra glisse de côté, toujours vers la droite, à vitesse constante ; de l'un à l'autre, un tunnel. (Le wagon est un décor à part : train_wagon.py.)
c : ce qu'on voit passer au milieu ; a : d'où on le voit (0 : du sud, 90 : de l'est…) ; r : à quelle distance ; h : la hauteur de la caméra ; v : m/s."""
import math

T = 2.4  # une mesure à 100 battements par minute


def fenetre(nom, lieu, i, c, a, r, h, v=11, champ=72, plonge=0.0, conditions=None, avant=0.3, n=1, **k):
    de = k.pop('de', T * i); D = T * n; s, q = math.sin(math.radians(a)), math.cos(math.radians(a))
    def cle(t):
        d = v * (t - D / 2); e = [c[0] + r * s + q * d, h, c[2] + r * q - s * d]
        return (t, [round(x, 3) for x in e], [round(e[0] - s * r, 3), round(h - plonge * r, 3), round(e[2] - q * r, 3)], champ)
    return dict(nom=nom, lieu=lieu, de=de, a=de + D, avant=avant, conditions=conditions or {}, cles=[cle(t) for t in (-0.6, 0, D / 2, D, D + 0.6)], **k)


PLANS = [
    fenetre('01-iiyama', 'iiyama', 0, [-13, 14, -332], 0, 15, 17, v=7.5, n=2, conditions=dict(heure=18.1, meteo='neige')),
    fenetre('02-gokayama', 'gokayama', 2, [10, 6, -20], 335, 32, 9, conditions=dict(heure=19.0)),
    fenetre('03-kinkakuji', 'kinkakuji', 3, [0, 6, 0], 60, 32, 5, conditions=dict(heure=19.6, saison='automne')),
    fenetre('04-himeji', 'himeji', 4, [0, 18, -49], 0, 62, 13, v=13, conditions=dict(heure=21, saison='printemps')),
    fenetre('05-tottori', 'tottori', 5, [28, 46, -50], 73, 20, 49.2, conditions=dict(heure=22)),
    fenetre('06-itsukushima', 'itsukushima', 6, [0, 6, -72], 0, 34, 4.5, v=12, conditions=dict(heure=23)),
    fenetre('07-dogo', 'dogo', 7, [-5, 9, -8], 252, 36, 18, plonge=0.12, conditions=dict(heure=3)),
    fenetre('08-beppu', 'beppu', 8, [-22, 6, -28], 270, 24, 7, conditions=dict(heure=5.2)),
    fenetre('09-udo', 'udo', 9, [72, 5, -45], 268, 30, 8, v=2.7, n=4, conditions=dict(heure=6.0)),
]
