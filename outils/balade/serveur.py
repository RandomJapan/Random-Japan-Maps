# -*- coding: utf-8 -*-
"""Le site servi pour les contrôles de la balade, sur un autre port que « carte-japon » (8123), avec une longue file d'attente : quand
plusieurs contrôles tournent ensemble (ou qu'une autre session se sert du 8123), « python -m http.server » refuse des connexions (sa file
est de 5) et des lieux ne se chargent pas (net::ERR_CONNECTION_REFUSED). C'est l'entrée « balade-essais » de .claude/launch.json.
    python outils/balade/serveur.py [--port 8127]      puis les contrôles avec --port 8127"""
import sys
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler


class Serveur(ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True


class Muet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


port = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8127
site = Path(__file__).resolve().parents[2] / 'site'
print(f'le site ({site}) sur http://localhost:{port}/', flush=True)
Serveur(('', port), partial(Muet, directory=str(site))).serve_forever()
