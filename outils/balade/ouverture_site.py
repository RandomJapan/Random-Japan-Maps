# -*- coding: utf-8 -*-
"""Ouvrir un lieu sur le VRAI site, en visiteur, première visite : plusieurs versions de la page de départ en alternance (2026-12-23).
  python -X utf8 -u outils/balade/ouverture_site.py itsukushima avant=ed301c0 enligne=HEAD ici=. [--passes 8] [--cpu 1] [--reseau 9,85]
Seuls index.html et textures.js viennent de la version demandée (un commit, ou « . » pour les fichiers d'ici) ; tout le reste vient du site en ligne, par le vrai réseau.
Pourquoi : chargement.py sert le site en HTTP/1.1, six fichiers à la fois ; GitHub Pages et le CDN en HTTP/2, tous ensemble. Demander tout le code d'un coup gagnait une seconde avec
chargement.py et en perdait une demie en ligne. Tout changement de l'ordre d'arrivée des fichiers se vérifie ici, avant et après la mise en ligne. Rien d'autre ne doit tourner."""
import sys, subprocess, statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if len(ARGS) < 2: sys.exit(__doc__)
R = Path(__file__).resolve().parents[2]; SITE = 'https://map.randomjapanplace.com/balade/'; DEBIT, LATENCE = [float(x) for x in opt('--reseau', '9,85').split(',')]
def lire(version, f): return (R / 'site/balade' / f).read_bytes() if version == '.' else subprocess.run(['git', '-C', str(R), 'show', f'{version}:site/balade/{f}'], capture_output=True, check=True).stdout
V = {q.split('=')[0]: {f: lire(q.split('=')[1], f) for f in ('index.html', 'textures.js')} for q in ARGS[1:] if '=' in q}; T = {v: [] for v in V}
def rendre(corps, sorte): return lambda r: r.fulfill(body=corps, content_type=sorte)
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for k in range(int(opt('--passes', '8'))):
        ordre = list(V); ordre = ordre[k % len(ordre):] + ordre[:k % len(ordre)]
        for v in ordre:
            ctx = nav.new_context(viewport={'width': 390, 'height': 844}); ctx.route(SITE + '?*', rendre(V[v]['index.html'], 'text/html; charset=utf-8')); ctx.route('**/balade/textures.js', rendre(V[v]['textures.js'], 'text/javascript'))
            p = ctx.new_page(); c = ctx.new_cdp_session(p); c.send('Network.enable'); o = [0]; c.on('Network.loadingFinished', lambda e, o=o: o.__setitem__(0, o[0] + e['encodedDataLength']))
            c.send('Network.emulateNetworkConditions', {'offline': False, 'latency': LATENCE, 'downloadThroughput': DEBIT * 125000, 'uploadThroughput': 3 * 125000}); c.send('Emulation.setCPUThrottlingRate', {'rate': float(opt('--cpu', '1'))})
            p.goto(f'{SITE}?lieu={ARGS[0]}&perso=fille&langue=fr&compagnon=kon', wait_until='commit'); p.wait_for_function('window.__pret === true', timeout=120000)
            code = p.evaluate("Math.max(...performance.getEntriesByType('resource').filter((e) => /\\.js/.test(e.name) && !/calcul/.test(e.name)).map((e) => e.responseEnd)) / 1000")
            T[v].append((p.evaluate('performance.now() / 1000'), code, o[0] / 1024)); ctx.close()
    nav.close()
for v, L in T.items(): print(f'{v:12}', ' | '.join(f'{nom} {statistics.median(q[i] for q in L):.2f} [{min(q[i] for q in L):.2f} – {max(q[i] for q in L):.2f}]' for i, nom in ((0, 'jouer (s)'), (1, 'code arrivé (s)'), (2, 'Ko'))))
