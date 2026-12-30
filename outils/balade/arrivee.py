# -*- coding: utf-8 -*-
"""L'arrivée dans un lieu, comme la vit un téléphone : combien de triangles la puce dessine à chaque image (ombres comprises), seconde par seconde après le premier pas. À Beppu, le
30/12/2026, 1,1 million pendant trois secondes faisait accrocher un Galaxy S21 ; les versions légères (alleger.js) doivent arriver vite.
    python -X utf8 -u outils/balade/coeurs.py 12,13 outils/balade/arrivee.py beppu,tsubosaka [--site AUTRE/site] [--qualite leger] [--port 8161]
(coeurs.py : deux cœurs lents, à peu près le S21. Une première visite à chaque fois ; une demi-minute par lieu. --site : une autre version, pour comparer.)"""
import re, sys, threading, functools, http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS or ARGS[0].startswith('-'): sys.exit(__doc__)
ICI = Path(__file__).resolve().parent; SITE, PORT = opt('--site', str(ICI.parents[1] / 'site')), int(opt('--port', '8161'))
ROBOT = re.search(r'ROBOT = """(.*?)"""', (ICI / 'jalons.py').read_text(encoding='utf-8'), re.S).group(1)
COMPTE = """(() => { const g = HTMLCanvasElement.prototype.getContext; let n = 0; window.__t = [];
  HTMLCanvasElement.prototype.getContext = function (...a) { const c = g.apply(this, a); if (!c || a[0] !== 'webgl2' || c.__compte) return c; c.__compte = true;
    for (const f of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) { const v = c[f].bind(c); c[f] = (...q) => { if (q[0] === 4) n += (f.startsWith('drawElements') ? q[1] : q[2]) / 3 * (f.endsWith('Instanced') ? q.at(-1) : 1); return v(...q); }; }
    return c; };
  const voir = () => { if (window.__robot?.marche) __t.push([performance.now() - __robot.marche, n]); n = 0; requestAnimationFrame(voir); }; requestAnimationFrame(voir); })();"""
class Demande(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
class Serveur(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    def handle_error(self, *a): pass
threading.Thread(target=Serveur(('127.0.0.1', PORT), functools.partial(Demande, directory=SITE)).serve_forever, daemon=True).start()
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'])
    for lieu in ARGS[0].split(','):
        ctx = nav.new_context(viewport={'width': 360, 'height': 720}, device_scale_factor=3, is_mobile=True, has_touch=True)
        for s in ("try { localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); } catch {}", COMPTE, ROBOT): ctx.add_init_script(s)
        p = ctx.new_page(); p.goto(f"http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&heure=10&meteo=clair&garde=oui&qualite={opt('--qualite', 'leger')}"); p.wait_for_function('window.__robot?.fini', timeout=90000)
        m, S = p.evaluate("(() => { const S = Array.from({ length: 10 }, () => []); for (const [t, n] of __t) if (n > 1000 && t < 1e4) S[Math.floor(t / 1000)].push(n); return [__robot.marche, S.map((s) => s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length / 1000) : 0)]; })()")
        print(f"{lieu:12} premier pas {m / 1000:5.1f} s ; milliers de triangles par image, de seconde en seconde : {' '.join(map(str, S))}", flush=True); ctx.close()
    nav.close()
