# -*- coding: utf-8 -*-
"""Un lieu livré en deux fois (site/balade/chantier-depart.js, V4.1) est-il le même, une fois complet, que livré d'un coup ? Ce qui se lit sur le décor entier est refait quand la
suite arrive (balade.js, completer) : les abris des habitants, ce que la pluie atteint, le plan. Les images et les modèles : identique.py (SUITE_APRES='&lots=2') et chantier_pareil.py --lots 2.
    python -X utf8 -u outils/balade/deux_fois.py lieu1,lieu2 [--port 8123]          (vingt secondes par lieu)"""
import sys
import numpy as np
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
LIRE = """async () => { const M = balade.monde(), deux = !!M.complet; await M.complet; await new Promise((r) => setTimeout(r, 600)); const d = M.vie.flaques.texture.image.data, o = [[], []];
  for (let k = 0; k < d.length; k++) o[k % 2].push(d[k]);
  const t = document.querySelector('.mini-carte canvas') || [...document.querySelectorAll('canvas')].find((c) => c.width < 600 && c.closest('[class*=mini]'));
  return { deux, abris: M.vie.abris.map((a) => [+a.x.toFixed(2), +a.z.toFixed(2)]).sort(), flaques: o[0], ouvert: o[1], plan: t ? Array.from(t.getContext('2d').getImageData(0, 0, t.width, t.height).data) : [] }; }"""
def ecart(a, b):
    a, b = np.array(a, int), np.array(b, int)
    return 'pareil' if a.shape == b.shape and not (a != b).any() else 'taille' if a.shape != b.shape else f'{int((a != b).sum())} valeurs sur {len(a)}, jusqu\'à {int(np.abs(a - b).max())}'
bon = True
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in ARGS[0].split(','):
        V = []
        for lots in (1, 2):
            ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True); ctx.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')")
            p = ctx.new_page(); p.on('pageerror', lambda e: print('ERREUR page :', e))
            p.goto(f"http://localhost:{opt('--port', '8123')}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&heure=9&meteo=clair&graine=7&gele=oui&lots={lots}"); p.wait_for_function('window.__pret === true', timeout=60000)
            V.append(p.evaluate(LIRE)); ctx.close()
        a, b = V; q = {'flaques': ecart(a['flaques'], b['flaques']), 'à ciel ouvert': ecart(a['ouvert'], b['ouvert']), 'plan': ecart(a['plan'], b['plan']), 'abris': 'pareil' if a['abris'] == b['abris'] else f"{len(a['abris'])} / {len(b['abris'])}"}
        ok = all(v == 'pareil' for v in q.values()); bon &= ok
        print(f"{'ok ' if ok else 'NON'} {lieu:12s} {'en deux fois' if b['deux'] else 'EN UNE FOIS'} ; " + ' ; '.join(f'{k} {v}' for k, v in q.items()), flush=True)
    nav.close()
print('tout est pareil' if bon else 'DES DIFFÉRENCES')
