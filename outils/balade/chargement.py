# -*- coding: utf-8 -*-
"""Combien de temps et d'octets pour entrer dans un lieu (V2, lot 3, 2026-12-23) : la première visite (rien en mémoire), le retour (les fichiers déjà reçus), sur un téléphone moyen en 4G.
  python -X utf8 -u outils/balade/chargement.py nagoro,itsukushima [--passes 3] [--ref COMMIT] [--visiteur] [--reseau 9,85] [--cpu 4] [--perime]
Le site est servi par ce programme comme par GitHub Pages : fichiers compressés (gzip), gardés dix minutes, puis revalidés (ETag). --ref : le site tel qu'à ce commit (le « avant »).
--perime : le retour après plus de dix minutes (chaque fichier est redemandé, le serveur répond « inchangé »). « jouer » : le lieu est prêt, les commandes répondent. Rien d'autre ne doit tourner."""
import sys, gzip, hashlib, statistics, subprocess, threading, mimetypes
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); mimetypes.add_type('text/javascript', '.js')
ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
SITE = Path(__file__).resolve().parents[2] / 'site'; REF = opt('--ref'); DEBIT, LATENCE = [float(x) for x in opt('--reseau', '9,85').split(',')]
git = lambda *q: subprocess.run(['git', '-C', str(SITE.parent), *q], capture_output=True)
AGE = 'max-age=0' if '--perime' in ARGS else 'max-age=600'
MEM = {}
def corps(chemin):
    if chemin not in MEM:
        if REF: r = git('show', f'{REF}:site/{chemin}'); b = r.stdout if r.returncode == 0 else None
        else: f = SITE / chemin; b = f.read_bytes() if f.is_file() else None
        MEM[chemin] = b and (gzip.compress(b, 6) if chemin.endswith(('.js', '.css', '.html', '.json', '.csv', '.svg')) else b, chemin.endswith(('.js', '.css', '.html', '.json', '.csv', '.svg')), '"' + hashlib.md5(b).hexdigest() + '"')
    return MEM[chemin]
class S(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_GET(self):
        c = self.path.split('?')[0].lstrip('/'); c = c + 'index.html' if c == '' or c.endswith('/') else c; q = corps(c)
        if not q: self.send_response(404); self.send_header('Content-Length', '0'); self.end_headers(); return
        b, gz, tag = q
        if self.headers.get('If-None-Match') == tag: self.send_response(304); self.send_header('ETag', tag); self.send_header('Cache-Control', AGE); self.end_headers(); return
        self.send_response(200); self.send_header('Content-Type', mimetypes.guess_type(c)[0] or 'application/octet-stream'); self.send_header('Content-Length', str(len(b))); self.send_header('ETag', tag); self.send_header('Cache-Control', AGE)
        if gz: self.send_header('Content-Encoding', 'gzip')
        self.end_headers(); self.wfile.write(b)
srv = ThreadingHTTPServer(('127.0.0.1', 0), S); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_port}/balade/'
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in ARGS[0].split(','):
        R = {'première visite': [], 'retour': []}
        for _ in range(int(opt('--passes', '3'))):
            ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            if '--visiteur' not in ARGS: ctx.add_init_script("try { localStorage.setItem('modeDev', 'oui'); } catch {}")
            ctx.add_init_script("try { localStorage.setItem('baladeYakushima', 'oui'); } catch {}")
            for sorte in R:
                p = ctx.new_page(); p.on('pageerror', lambda e: print('ERREUR page :', e)); c = ctx.new_cdp_session(p); c.send('Network.enable'); recu = [0, 0]
                c.on('Network.loadingFinished', lambda e, q=recu: (q.__setitem__(0, q[0] + e['encodedDataLength']), q.__setitem__(1, q[1] + (e['encodedDataLength'] > 0))))
                c.send('Network.emulateNetworkConditions', {'offline': False, 'latency': LATENCE, 'downloadThroughput': DEBIT * 125000, 'uploadThroughput': 3 * 125000}); c.send('Emulation.setCPUThrottlingRate', {'rate': float(opt('--cpu', '4'))})
                p.goto(f'{U}?lieu={lieu}&perso=fille&langue=fr&compagnon=kon'); p.wait_for_function('window.__pret === true', timeout=120000)
                R[sorte].append((p.evaluate('performance.now()') / 1000, recu[0] / 1048576, recu[1], p.evaluate("performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.js') || e.name.includes('.js?')).length"))); p.wait_for_timeout(400); p.close()
            ctx.close()
        for sorte, L in R.items(): print(f"{lieu:12} {REF or 'ici':8} {sorte:16} jouer en {statistics.median(q[0] for q in L):5.1f} s ({' / '.join(f'{q[0]:.1f}' for q in L)}) | {statistics.median(q[1] for q in L):.2f} Mo reçus | {L[0][3]} fichiers de code", flush=True)
    nav.close()
