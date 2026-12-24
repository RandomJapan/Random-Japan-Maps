# -*- coding: utf-8 -*-
"""Les raccords du décor (V3, 2026-12-24) : pieds de poteaux et coins de socles dans le vide, bouts de rampes ou de poutres libres, pans de toit
qui ne touchent rien, troncs dans un mur. Complète toits.py (les grands toits) et arbres-v3.py (arbres et couvertures). Style doux.
    python outils/balade/raccords.py --lieux udo,beppu [--port 8140] [--json dossier] [--n 40]
Une ligne par endroit du code : le type, la ligne du fichier du lieu, combien de fois, un exemple (x, y, z) et sa mesure. Ce sont des signaux :
un bout libre peut être voulu (une branche, une perche, une enseigne) ; les regarder avant de corriger."""
import argparse, json, re, sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ICI = Path(__file__).resolve().parent

def un(lieu, a):
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel='msedge', headless=True); p = b.new_page()
        p.goto(f'http://127.0.0.1:{a.port}/balade/balade.css'); p.evaluate("localStorage.setItem('modeDev','oui')")
        try: r = p.evaluate((ICI / 'raccords.js').read_text(encoding='utf-8'), {'LIEU': lieu})
        except Exception as e: r = {'lieu': lieu, 'erreur': str(e)[:300]}
        b.close()
    return r

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--lieux', default=''); ap.add_argument('--port', default='8123'); ap.add_argument('--json', type=Path); ap.add_argument('--n', type=int, default=40)
    a = ap.parse_args()
    src = (ICI.parents[1] / 'site/balade/lieux-infos.js').read_text(encoding='utf-8')
    lieux = a.lieux.split(',') if a.lieux else re.findall(r'^  ([a-z0-9_-]+): \{', src, re.M)
    with ThreadPoolExecutor(5) as ex:
        for r in ex.map(lambda l: un(l, a), lieux):
            if 'erreur' in r: print('==', r['lieu'], 'ERREUR', r['erreur']); continue
            if a.json: a.json.mkdir(parents=True, exist_ok=True); (a.json / f"{r['lieu']}.json").write_text(json.dumps(r, ensure_ascii=False), encoding='utf-8')
            g = defaultdict(list)
            for q in r['alertes']: g[(q['type'], q['ligne'], q['sorte'])].append(q)
            print(f"== {r['lieu']} : {r['pieces']} pièces, " + ', '.join(f"{t} {sum(q['type'] == t for q in r['alertes'])}" for t in ['pied', 'coin', 'pan', 'bout', 'tronc', 'bois']))
            for (t, l, so), q in sorted(g.items(), key=lambda k: (k[0][0] == 'bout', k[0][0], -len(k[1])))[:a.n]:
                m = max(q, key=lambda s: s['val']); print(f"   {t:5s} l.{l:>5s} {so:9s} ×{len(q):<4d} ex. ({m['x']}, {m['y']}, {m['z']})  {m['val']}")
