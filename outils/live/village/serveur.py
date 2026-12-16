"""Le live « Your Japanese Village » : le petit serveur du PC (2026-12-16).

C'est celui du live « Visa for Japan » (../visa/serveur.py : les mêmes protections, les mêmes voix), avec une autre page d'accueil :

    /  et  /index.html   le jeu (index.html, ce dossier). L'adresse pour TikTok LIVE Studio : http://localhost:8132/index.html?live
    /village/…           les fichiers de ce dossier
    /regie               la télécommande de l'animateur (regie.html)
    /visa/…              ce que les trois lives partagent : le rythme, les voix, le filtre (dossier ../visa)
    tout le reste        le dossier site/ : les modèles 3D, les personnages, les photos, les musiques

Sa porte est 8132 ; celle du live « Visa » est 8130, celle du live « Fuji » 8131 : ils peuvent être ouverts en même temps.

    python outils/live/village/serveur.py [--port 8132] [--ouvrir]
"""
import argparse
import importlib.util
import pathlib
import sys
import webbrowser
from urllib.parse import unquote, urlsplit

ICI = pathlib.Path(__file__).resolve().parent
VISA = ICI.parent / 'visa'
sys.path.insert(0, str(VISA))  # (voix.py et kokoro.py)
_spec = importlib.util.spec_from_file_location('serveur_visa', VISA / 'serveur.py')
visa = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(visa)

visa.ORDRES |= {'saison', 'recommencer'}


class Mairie(visa.Guichet):
    def translate_path(self, chemin):
        c = unquote(urlsplit(chemin).path)
        if c in ('/', '/index.html'):
            return str(ICI / 'index.html')
        if c == '/visa/regie.html':  # (« /regie », dans ../visa/serveur.py)
            return str(ICI / 'regie.html')
        if c.startswith('/village/'):
            f = (ICI / c[len('/village/'):]).resolve()
            return str(f if f.is_relative_to(ICI) else ICI / 'introuvable')
        return super().translate_path(chemin)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--port', type=int, default=8132)
    p.add_argument('--ouvrir', action='store_true', help='ouvre la régie dans le navigateur')
    a = p.parse_args()
    regie = f'http://localhost:{a.port}/regie'
    try:
        s = visa.Serveur(('127.0.0.1', a.port), Mairie)
    except OSError:
        print(f'\n  Le live tourne déjà (une autre fenêtre comme celle-ci est ouverte).\n\n    La régie : {regie}\n', flush=True)
        if a.ouvrir:
            webbrowser.open(regie)
        raise SystemExit(0)
    visa.passer_devant()
    print(f'\n  Le live « Your Japanese Village » est prêt.\n\n    L\'écran du live :  http://localhost:{a.port}/index.html?live'
          f'\n    La régie :         {regie}\n\n  Laisse cette fenêtre ouverte pendant le live ; ferme-la pour tout arrêter.\n', flush=True)
    if a.ouvrir:
        webbrowser.open(regie)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
