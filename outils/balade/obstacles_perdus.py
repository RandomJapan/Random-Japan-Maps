# -*- coding: utf-8 -*-
"""Ce qui a disparu d'un lieu entre deux versions : chaque obstacle (tronc, rocher, poteau, statue, mur) et chaque action de l'ancienne version, cherché dans la nouvelle.
    python outils/balade/obstacles_perdus.py --lieux a,b --avant 8141 --apres 8142 [--rayon 0.8]
Né le 2026-12-27, avec caches.py (qui, lui, cherche ce que le jeu cache à tort). Un obstacle déplacé de plus de --rayon compte comme perdu : à regarder, pas une faute en soi."""
import sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
RAYON = float(opt('--rayon', '0.8'))
JS = """() => { const L = balade.monde().lieu, W = L.monde, n = (v) => +(+v).toFixed(2);
  return { cercles: (W.cercles || []).map((c) => [n(c[0]), n(c[1]), n(c[2])]), murs: (W.murs || []).map((m) => m.slice(0, 4).map(n)), actions: L.interactions.map((i) => i.id), passants: L.passants.map((p) => p.id), bancs: L.bancs.length, lumieres: L.lumieres.map((l) => [n(l.x), n(l.z)]), etiquettes: L.etiquettes.length, animes: L.animes.length, objets: L.objets.length }; }"""
def lire(a):
    lieu, port = a
    with sync_playwright() as pw:
        n = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']); p = n.new_page()
        p.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui')")
        p.goto(f'http://localhost:{port}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&demo&chantier=oui&style=doux&graine=7&gele=oui'); p.wait_for_function('window.__pret===true', timeout=90000)
        r = p.evaluate(JS); n.close(); return r
LIEUX = opt('--lieux').split(',')
with ThreadPoolExecutor(6) as ex: R = list(ex.map(lire, [(l, opt(q)) for l in LIEUX for q in ('--avant', '--apres')]))
loin = lambda c, L: min((((c[0] - d[0]) ** 2 + (c[1] - d[1]) ** 2) ** 0.5 for d in L), default=99)
for i, l in enumerate(LIEUX):
    a, b = R[2 * i], R[2 * i + 1]
    c = [q for q in a['cercles'] if loin(q, b['cercles']) > RAYON]; lu = [q for q in a['lumieres'] if loin(q, b['lumieres']) > RAYON]
    mil = lambda m: [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2]; bm = [mil(m) for m in b['murs']]; mu = [m for m in a['murs'] if loin(mil(m), bm) > RAYON]
    ac = [q for q in a['actions'] if q not in b['actions']]; pa = [q for q in a['passants'] if q not in b['passants']]
    print(f"{l:12} obstacles ronds {len(a['cercles'])}→{len(b['cercles'])}, perdus {len(c)} {c[:14]} | murs {len(a['murs'])}→{len(b['murs'])}, perdus {len(mu)} {mu[:6]} | lumières {len(a['lumieres'])}→{len(b['lumieres'])}, perdues {lu[:8]} | actions perdues {ac} | passants perdus {pa} | bancs {a['bancs']}→{b['bancs']} | écrits {a['etiquettes']}→{b['etiquettes']} | animés {a['animes']}→{b['animes']}", flush=True)
