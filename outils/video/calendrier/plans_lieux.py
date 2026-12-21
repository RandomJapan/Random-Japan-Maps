"""Coupe les plans du propriétaire pour les vidéos « boucles ouvertes » des autres lieux (plan-boucles-lieux.md, 2026-12-15).
    python outils/video/calendrier/plans_lieux.py [lieu ou lieu/plan ...]      # tous, ou seulement ceux-là

Les vidéos du propriétaire (D:/Vidéos/Tik Tok/Vidéo lieux random japon/) sont seulement lues. Chaque plan devient
videos/carte/calendrier/public/clips/<lieu>/<plan>.mp4, à 60 images/s. Un plan plus court que sa phrase est ralenti avec des images
recalculées entre les vraies (minterpolate) : simplement étiré, un plan filmé à 30 images/s saccaderait.
"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RACINE = Path(__file__).resolve().parents[3]
SOURCE = Path('D:/Vidéos/Tik Tok/Vidéo lieux random japon')
SORTIE = RACINE / 'videos/carte/calendrier/public/clips'
# lieu : (la vidéo, {plan : (début, fin dans la vidéo en s, durée voulue en s ; None : sa vraie vitesse ; 'tenue' : + 1 s de la dernière image)})
LIEUX = {
    'miyajima': ('Itsukushima Shrine.mp4', {
        'ge': (0, 3.03, 'tenue'), 'couloir': (25.70, 28.95, None), 'maree': (29.10, 32.05, None), 'sombre': (39.42, 42.42, 4.7),
        'daims': (37.03, 39.27, 2.85), 'torii': (42.57, 44.80, 2.9), 'torii2': (44.93, 47.70, 4.2)}),
    'himeji': ('Himeji Castle.mp4', {
        'donjon': (17.0, 23.2, None), 'aerien': (3.10, 5.68, 2.85), 'tuiles': (26.60, 29.85, None), 'toits': (23.42, 26.45, None),
        'ville': (40.50, 44.36, None), 'nuit': (5.80, 8.50, 4.2), 'cerisiers': (34.42, 37.66, 4.2)}),
    'kinkakuji': ('Kinkaku-ji.mp4', {
        'ge': (0, 3.83, None), 'sombre': (13.93, 15.88, 3.0), 'phenix': (9.93, 11.50, 2.25), 'phenix2': (19.00, 20.40, 2.25),
        'soleil': (23.55, 24.95, 2.95), 'facade': (22.02, 23.45, 3.7), 'bas': (27.97, 29.37, 2.95)}),
    'nagoro': ('Nagoro Scarecrow Village.mp4', {
        'ge': (0, 3.27, 'tenue'), 'trois': (13.07, 14.80, 3.0), 'rang': (22.52, 24.28, 3.0), 'route': (17.25, 19.38, 3.0),
        'abri': (24.40, 26.50, 3.0), 'champ': (15.20, 17.15, 3.0), 'neige': (49.12, 51.25, 3.7), 'classe': (35.2, 39.7, None),
        'fin': (44.50, 46.75, 3.0)}),
    # les cinq suivants (2026-12-21, plan-boucles-lieux-2.md) ; 'tenue 1.1' : + 1.1 s de la dernière image
    'takachiho': ('Takachiho gorge.mp4', {
        'ge': (0, 3.10, 'tenue'), 'grotte': (27.35, 28.45, 2.3), 'sombre': (24.85, 25.98, 1.85), 'fete': (9.25, 11.50, 2.75),
        'canards': (14.20, 16.45, 3.65), 'lumiere': (17.05, 18.75, 3.2), 'kagura': (11.95, 13.95, 3.2)}),
    'tottori': ('Tottori Sand Dunes.mp4', {
        'ge': (0, 3.10, 'tenue 1.1'), 'mur': (7.25, 11.25, None), 'crete': (11.40, 14.55, None), 'pente': (17.60, 19.80, None),
        'oasis': (19.92, 21.45, 3.2), 'sable': (23.43, 24.18, 2.75), 'carte': (27.22, 28.38, 2.75)}),
    'gokayama': ('Gokayama.mp4', {
        'ge': (0, 3.10, None), 'maison': (41.05, 43.40, None), 'iris': (32.05, 34.90, 3.6), 'loin': (26.05, 28.90, 2.9),
        'neige': (13.10, 15.40, 2.9), 'toit': (24.05, 25.90, 2.2), 'chaume': (21.55, 23.90, 2.9)}),
    'beppu': ('Hells of Beppu.mp4', {
        'ge': (0, 2.25, 'tenue'), 'blanc': (30.85, 32.45, 2.75), 'bleu': (42.20, 44.60, None), 'boue': (8.30, 11.30, None),
        'rouge': (17.85, 20.20, None), 'cuisine': (28.10, 29.45, 2.3), 'torii': (45.70, 47.55, 3.65)}),
    'nikko': ('Nikkō Tōshō-gū.mp4', {
        'ge': (0, 3.18, None), 'singes': (10.60, 12.45, 2.9), 'pagode': (8.25, 10.45, 2.9), 'lions': (12.60, 14.90, 2.9),
        'portail': (27.65, 32.20, None), 'barriere': (37.45, 40.20, 2.9), 'foule': (47.40, 51.00, None), 'fin': (42.40, 44.90, 2.9)}),
}


def couper(lieu, video, plan, a, b, duree):
    f = SORTIE / lieu / f'{plan}.mp4'
    f.parent.mkdir(parents=True, exist_ok=True)
    filtre = []
    if isinstance(duree, str):
        filtre = [f'tpad=stop_mode=clone:stop_duration={(duree.split() + ["1"])[1]}']
    elif duree:
        v = (b - a) / duree
        # fps=30 d'abord : la vidéo du Pavillon d'or est en 60 images/s, mais chaque image y est doublée
        filtre = ['fps=30', f'setpts=PTS/{v:.5f}', 'minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', f'{b - a:.3f}', '-i', str(SOURCE / video), '-an',
                    *(['-vf', ','.join(filtre)] if filtre else []), '-c:v', 'libx264', '-crf', '14', '-preset', 'slow',
                    '-pix_fmt', 'yuv420p', '-r', '60', '-g', '15', str(f)], check=True)
    print('→', f.relative_to(RACINE), flush=True)


def main():
    choix = sys.argv[1:]
    travaux = [(lieu, video, plan, *t) for lieu, (video, plans) in LIEUX.items() for plan, t in plans.items()
               if not choix or lieu in choix or f'{lieu}/{plan}' in choix]
    with ThreadPoolExecutor(5) as ex:
        list(ex.map(lambda t: couper(*t), travaux))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
