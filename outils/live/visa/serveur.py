"""Le live « Visa for Japan » : le petit serveur du PC (2026-12-12).

Il sert la carte du dossier site/ telle quelle, sauf deux fichiers qu'il remplace à la volée : live.js et live.css
deviennent le jeu du guichet (visa.js, visa.css, ici). La carte en ligne ne change donc pas d'une ligne : ce live
n'existe que sur ce PC, à l'adresse http://localhost:8130/index.html?live.

« index.html » est indispensable dans TikTok LIVE Studio : son champ « Lien » refuse une adresse sans un point suivi de
lettres (http://localhost:8130/?live → « Saisis l'URL correcte »). Dans un navigateur, les deux marchent.

    /                    le dossier site/
    /live.js, /live.css  visa.js, visa.css (ce dossier)
    /live-origine.js     le vrai site/live.js (« Devine le lieu ») : visa.js lui reprend la reconnaissance des préfectures
    /visa/…              les autres fichiers de ce dossier (la scène, les répliques, la régie)
    /visa/api/etat       la page du jeu y dépose ce qui se passe ; la régie le lit
    /visa/api/voix       un texte, et qui le dit : répond le son (voix.py, fabriqué sur ce PC par Kokoro)
    /visa/api/ordre      la régie y dépose un ordre (passer, bannir, pause…) ; la page du jeu vient les chercher

Rien ne sort du PC : il n'écoute que sur 127.0.0.1, et refuse les demandes venues d'un autre site. Une seule exception,
la page d'accueil (elle est publique) : avant d'accepter un lien, LIVE Studio la demande depuis sa propre fenêtre.

    python outils/live/visa/serveur.py [--port 8130] [--ouvrir]
"""
import argparse
import http.server
import json
import pathlib
import threading
import webbrowser
from urllib.parse import unquote, urlsplit

from voix import Voix

ICI = pathlib.Path(__file__).resolve().parent
SITE = ICI.parents[2] / 'site'
REMPLACES = {'/live.js': ICI / 'visa.js', '/live.css': ICI / 'visa.css', '/live-origine.js': SITE / 'live.js'}
ORDRES = {'passer', 'bannir', 'pause', 'essai', 'accepter', 'refuser', 'appeler', 'magie', 'effet', 'fete', 'photo', 'photos', 'cadeau', 'reglage', 'expliquer', 'abonne', 'arrivee'}

verrou = threading.Lock()
etat = {}
ordres = []  # [(numéro, ordre)], les 50 derniers
numero = 0
voix = Voix()


class Guichet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript',
                      '.geojson': 'application/json', '.txt': 'text/plain; charset=utf-8'}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(SITE), **k)

    def log_message(self, *a):
        pass

    def accueil(self):
        return self.command in ('GET', 'HEAD') and urlsplit(self.path).path in ('/', '/index.html')

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        if self.accueil():
            self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    def translate_path(self, chemin):
        c = unquote(urlsplit(chemin).path)
        if c in REMPLACES:
            return str(REMPLACES[c])
        if c.startswith('/visa/'):
            f = (ICI / c[len('/visa/'):]).resolve()
            return str(f if f.is_relative_to(ICI) else ICI / 'introuvable')
        return super().translate_path(chemin)

    def permis(self):
        """Seulement ce PC : l'adresse demandée est bien localhost, et la demande ne vient pas de la page d'un autre site."""
        bons = {f'localhost:{self.server.server_port}', f'127.0.0.1:{self.server.server_port}'}
        origine = self.headers.get('Origin')
        return self.headers.get('Host') in bons and (not origine or urlsplit(origine).netloc in bons or self.accueil())

    def repondre(self, objet, code=200):
        corps = json.dumps(objet, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(corps)))
        self.end_headers()
        self.wfile.write(corps)

    def do_GET(self):
        if not self.permis():
            return self.send_error(403)
        u = urlsplit(self.path)
        if u.path == '/visa/api/etat':
            with verrou:
                return self.repondre(etat)
        if u.path == '/visa/api/ordre':
            # ?apres=12 : les ordres qui suivent le n° 12 ; sans rien : seulement le dernier numéro (la page vient d'ouvrir)
            apres = dict(p.split('=') for p in u.query.split('&') if '=' in p).get('apres')
            with verrou:
                suite = [o for n, o in ordres if n > int(apres)] if apres and apres.isdigit() else []
                return self.repondre({'numero': numero, 'ordres': suite})
        if u.path == '/regie':
            self.path = '/visa/regie.html'
        return super().do_GET()

    def do_POST(self):
        global etat, numero
        if not self.permis():
            return self.send_error(403)
        try:
            taille = min(int(self.headers.get('Content-Length') or 0), 200_000)
            recu = json.loads(self.rfile.read(taille) or b'{}')
        except ValueError:
            return self.send_error(400)
        if not isinstance(recu, dict):
            return self.send_error(400)
        if self.path == '/visa/api/etat':
            with verrou:
                etat = recu
            return self.repondre({'ok': True})
        if self.path == '/visa/api/ordre' and recu.get('ordre') in ORDRES:
            with verrou:
                numero += 1
                ordres.append((numero, recu))
                del ordres[:-50]
            return self.repondre({'ok': True})
        if self.path == '/visa/api/voix':
            son = voix.wav(str(recu.get('texte', '')), str(recu.get('qui', '')), str(recu.get('langue', '')), avance=bool(recu.get('avance')))
            if not son:
                return self.send_error(503)  # (la page garde ses petits sons)
            self.send_response(200)
            self.send_header('Content-Type', 'audio/wav')
            self.send_header('Content-Length', str(len(son[0])))
            self.send_header('X-Debuts', json.dumps(son[1]))  # (quand commence chaque ligne du texte : la page l'affiche à ce moment-là)
            self.end_headers()
            return self.wfile.write(son[0])
        self.send_error(404)


class Serveur(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = False  # (sous Windows, deux serveurs pourraient sinon écouter la même porte)


def passer_devant():
    """Sous Windows, ce programme passe juste devant les autres : sur un PC chargé, la voix de Bunbuku se fabrique encore à temps."""
    try:
        import ctypes
        k = ctypes.windll.kernel32
        k.GetCurrentProcess.restype = ctypes.c_void_p
        k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x8000)
    except Exception:
        pass  # (la voix viendra un peu plus tard)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--port', type=int, default=8130)
    p.add_argument('--ouvrir', action='store_true', help='ouvre la régie dans le navigateur')
    a = p.parse_args()
    try:
        s = Serveur(('127.0.0.1', a.port), Guichet)
    except OSError:
        print(f'\n  Le live tourne déjà (une autre fenêtre comme celle-ci est ouverte).\n\n    La régie : http://localhost:{a.port}/regie\n', flush=True)
        if a.ouvrir:
            webbrowser.open(f'http://localhost:{a.port}/regie')
        raise SystemExit(0)
    passer_devant()
    print(f'\n  Le live « Visa for Japan » est prêt.\n\n    L\'écran du live :  http://localhost:{a.port}/index.html?live'
          f'\n    La régie :         http://localhost:{a.port}/regie\n\n  Laisse cette fenêtre ouverte pendant le live ; ferme-la pour tout arrêter.\n', flush=True)
    if a.ouvrir:
        webbrowser.open(f'http://localhost:{a.port}/regie')
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
