# -*- coding: utf-8 -*-
"""Revenir dans un lieu sur le vrai site, plus de dix minutes après (V2, lot 3, 2026-12-23) : les fichiers gardés sont redemandés, le serveur répond « inchangé ».
  python -X utf8 -u outils/balade/retour.py itsukushima [--attente 640] [--reseau 9,85]      (le même navigateur : première visite, retour tout de suite, retour après l'attente, trois fois)
Le temps et les octets s'arrêtent quand on peut jouer (wait_until='commit') : attendre la page « chargée » comptait aussi les polices japonaises, 0,7 s et 0,7 Mo de plus. Rien d'autre ne doit tourner."""
import sys, time
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
DEBIT, LATENCE = [float(x) for x in opt('--reseau', '9,85').split(',')]
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']); C = [nav.new_context(viewport={'width': 390, 'height': 844}) for _ in range(3)]
    def visite(ctx, mot):
        p = ctx.new_page(); c = ctx.new_cdp_session(p); c.send('Network.enable'); o = [0]; c.on('Network.loadingFinished', lambda e: o.__setitem__(0, o[0] + e['encodedDataLength'])); proto = set(); c.on('Network.responseReceived', lambda e: proto.add(e['response'].get('protocol')))
        c.send('Network.emulateNetworkConditions', {'offline': False, 'latency': LATENCE, 'downloadThroughput': DEBIT * 125000, 'uploadThroughput': 3 * 125000})
        p.goto(f'https://map.randomjapanplace.com/balade/?lieu={ARGS[0]}&perso=fille&langue=fr&compagnon=kon', wait_until='commit'); p.wait_for_function('window.__pret === true', timeout=120000)
        fini = p.evaluate("(() => { const L = performance.getEntriesByType('resource').filter((e) => /\\.js/.test(e.name) && !/calcul/.test(e.name)); return Math.max(...L.map((e) => e.responseEnd)) / 1000; })()")
        print(f"{mot:26} jouer en {p.evaluate('performance.now()') / 1000:.2f} s | tout le code arrivé à {fini:.2f} s | {o[0] / 1024:.0f} Ko | {sorted(q for q in proto if q)}", flush=True); p.close()
    for c in C: visite(c, 'première visite')
    for c in C: visite(c, 'retour tout de suite')
    time.sleep(float(opt('--attente', '640')))
    for c in C: visite(c, 'retour après dix minutes')
    nav.close()
