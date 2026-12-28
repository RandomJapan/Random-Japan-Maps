# -*- coding: utf-8 -*-
"""Où passe le temps du processeur à chaque image, en marchant (V4.1, 2026-12-28) : le jeu, three.js, les appels de dessin. Processeur freiné quatre fois, le temps par image et par fonction (propre : elle seule ;
total : avec ce qu'elle appelle), les noms de three.js lisibles. La carte graphique n'y est pas : cout_image.py.
    python -X utf8 -u outils/balade/temps_image.py lieu [--port 8123] [--cpu 4] [--duree 8] [--plus '&qualite=leger'] [--style doux] [--n 30]"""
import collections, sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS or ARGS[0].startswith('-'): sys.exit(__doc__)
LIEU, N, DUREE = ARGS[0], int(opt('--n', '30')), float(opt('--duree', '8'))
COMPTER = """() => { const R = balade.rendu, C = window.__c = { images: 0, appels: 0, triangles: 0, prog: 0 }; const f = R.info; f.autoReset = false; const u = () => { if (f.render.calls) C.images++; C.appels += f.render.calls; C.triangles += f.render.triangles; f.reset(); C.id = requestAnimationFrame(u); }; f.reset(); C.id = requestAnimationFrame(u); }"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True); ctx.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); localStorage.setItem('baladePerso', 'fille')")
    p = ctx.new_page(); p.on('pageerror', lambda e: print('ERREUR', str(e)[:200]))
    for a in ('module', 'core'): p.route(f'**/build/three.{a}.min.js', lambda r, _, a=a: r.fulfill(response=r.fetch(url=r.request.url.replace('.min.js', '.js'))))
    p.goto(f"http://localhost:{opt('--port', '8123')}/balade/?lieu={LIEU}&langue=fr&compagnon=kon&style={opt('--style', 'doux')}&heure=10&meteo=clair{opt('--plus', '')}"); p.wait_for_function('window.__pret === true', timeout=60000)
    for _ in range(40):
        if p.evaluate("balade.etat.mode") == 'jeu': break
        p.keyboard.press('Enter'); p.wait_for_timeout(250)
    p.evaluate('async () => { await balade.monde().complet; }'); p.wait_for_timeout(3000); c = ctx.new_cdp_session(p); c.send('Emulation.setCPUThrottlingRate', {'rate': float(opt('--cpu', '4'))})
    p.keyboard.down('KeyW'); p.wait_for_timeout(1000); c.send('Profiler.enable'); c.send('Profiler.setSamplingInterval', {'interval': 200}); p.evaluate(COMPTER); c.send('Profiler.start'); p.wait_for_timeout(DUREE * 1000); pr = c.send('Profiler.stop')['profile']; C = p.evaluate('window.__c'); p.keyboard.up('KeyW')
    print(f"{LIEU} : {C['images']} images en {DUREE:.0f} s, {C['appels'] / C['images']:.0f} appels de dessin et {C['triangles'] / C['images'] / 1000:.0f} milliers de triangles par image, palier {p.evaluate('balade.paliers?.palier')}"); nav.close()
Q = {n['id']: n for n in pr['nodes']}; dt = pr['timeDeltas']; propre = collections.Counter(); sys.setrecursionlimit(10000)
for i, s in enumerate(pr['samples']): propre[s] += dt[i] if i < len(dt) else 0
nom = lambda n: f"{n['callFrame']['functionName'] or '(anonyme)'} {n['callFrame']['url'].split('/')[-1].split('?')[0]}:{n['callFrame']['lineNumber'] + 1}"
seul, total = collections.Counter(), collections.Counter()
def aller(i, vus):
    n = Q[i]; k = nom(n); t = propre[i]; seul[k] += t
    for e in n.get('children', []): t += aller(e, vus | {k})
    if k not in vus: total[k] += t
    return t
aller(pr['nodes'][0]['id'], frozenset()); im = max(1, C['images']); repos = sum(v for k, v in seul.items() if k.startswith(('(idle)', '(program)')))
print(f"travail du jeu : {(sum(seul.values()) - repos) / 1000 / im:.1f} ms par image")
print('--- propre'); [print(f'{v / 1000 / im:6.2f} ms  {k}') for k, v in seul.most_common(N)]
print('--- total'); [print(f'{v / 1000 / im:6.2f} ms  {k}') for k, v in total.most_common(N + 15)]
