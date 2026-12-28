# -*- coding: utf-8 -*-
"""Ce que la balade crée puis jette à chaque image (V4.1) : trop d'objets jetables, et le navigateur s'arrête de temps en temps pour faire le ménage (une image en retard). Dit combien
d'octets par image, qui les crée, et ce que le ménage a pris de temps pendant une promenade de vingt secondes.
    python -X utf8 -u outils/balade/jetables.py lieu1,lieu2 [--port 8123] [--style doux] [--plus '&meteo=pluie']"""
import json, sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS or ARGS[0].startswith('-'): sys.exit(__doc__)
PORT, STYLE, PLUS = opt('--port', '8123'), opt('--style', 'doux'), opt('--plus', ''); IMAGES = 1200
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in ARGS[0].split(','):
        ctx = nav.new_context(viewport={'width': 390, 'height': 780}); p = ctx.new_page()
        p.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui');")
        p.goto(f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style={STYLE}&demo&chantier=oui&graine=7&qualite=leger&heure=10&meteo=clair&rencontre=non{PLUS}')
        p.wait_for_function('window.__pret === true', timeout=90000); p.evaluate("async () => { await balade.monde().complet; }"); p.wait_for_timeout(3000)
        c = ctx.new_cdp_session(p); marche = f"() => {{ for (let i = 0; i < {IMAGES // 4}; i++) __pas(1 / 60, ['KeyW']); }}"; p.evaluate(marche)
        c.send('HeapProfiler.enable'); c.send('HeapProfiler.collectGarbage')
        # (le ménage : la trace du navigateur, en millisecondes)
        nav.start_tracing(page=p, categories=['v8', 'devtools.timeline'])
        for _ in range(4): p.evaluate(marche)
        trace = json.loads(nav.stop_tracing()); gc = [e['dur'] / 1000 for e in trace['traceEvents'] if e.get('name') in ('MinorGC', 'MajorGC') and 'dur' in e]
        c.send('HeapProfiler.startSampling', {'samplingInterval': 2048, 'includeObjectsCollectedByMajorGC': True, 'includeObjectsCollectedByMinorGC': True})
        for _ in range(4): p.evaluate(marche)
        tete = c.send('HeapProfiler.stopSampling')['profile']['head']; par = {}
        def lire(n):
            f = n['callFrame']; cle = f"{f['functionName'] or '(sans nom)'} {f['url'].split('/')[-1].split('?')[0]}:{f['lineNumber'] + 1}"
            par[cle] = par.get(cle, 0) + n['selfSize']
            for q in n['children']: lire(q)
        lire(tete); total = sum(par.values())
        print(f"{lieu:12} {total / IMAGES / 1024:6.1f} Ko par image | ménage : {len(gc)} fois, {sum(gc):.1f} ms en tout pour {IMAGES} images, la plus longue {max(gc, default=0):.1f} ms", flush=True)
        for k, v in sorted(par.items(), key=lambda q: -q[1])[:9]: print(f"      {v / IMAGES:8.0f} octets  {k}", flush=True)
        ctx.close()
    nav.close()
