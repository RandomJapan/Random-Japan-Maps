# -*- coding: utf-8 -*-
"""Le décor fabriqué par les ouvriers (chantier-ouvrier.js) est-il exactement celui que la page fabriquerait seule ? Dans chaque lieu, la scène des deux façons : autant de modèles, de triangles, et
les mêmes données (toutes : places, couleurs, ombres, normales…, une somme par donnée). À lancer après avoir fait sauter un calcul à la page (atelier.muet), 2026-12-26. Et les cartes du décor (la canopée, l'ombre au pied des choses, semées par les ouvriers depuis le 28/12 : au
arrondi près).
    python -X utf8 -u outils/balade/chantier_pareil.py [lieu1,lieu2] [--port 8123] [--style doux] [--lots 2 : livré en deux fois, chantier-depart.js ; les cartes, faites par le premier ouvrier]"""
import sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
TOUS = 'itsukushima,aogashima,gokayama,himeji,takachiho,kinkakuji,beppu,motonosumi,sanjubutsu,udo,yakushima,tottori,tsubosaka,iiyama,dogo,isaniwa,nagoro'
LIEUX = (ARGS[0] if ARGS and not ARGS[0].startswith('--') else TOUS).split(',')
COMPTE = """() => { const R = { modeles: 0, triangles: 0, obstacles: 0 }, vus = new Set(); balade.scene.traverse((o) => { const g = o.isMesh && o.geometry; if (!g?.attributes.position) return;
  R.modeles++; R.triangles += Math.round((g.index ? g.index.count : g.attributes.position.count) / 3);
  for (const [nom, q] of Object.entries(g.attributes)) { const T = (q.data || q).array, cle = q.data ? q : T; if (vus.has(cle)) continue; vus.add(cle); let s = 0; for (let i = 0; i < T.length; i += 3) s += Math.abs(T[i]) * (1 + (i % 11)); R[nom] = (R[nom] || 0) + s; } });
  const X = balade.monde().mats; for (const [nom, c] of [['carteCanopee', X.canopee.canopee], ['carteOmbre', X.ombreSol.ombreSol], ['carteSol', X.carte.carteSol]]) { const T = c.value?.image.data; if (T) { let s = 0; for (let i = 0; i < T.length; i++) s += T[i] * (1 + (i % 11)); R[nom] = s; } }
  const W = balade.monde().lieu.monde; for (const q of [...W.cercles, ...W.murs]) for (const v of q) if (Number.isFinite(v)) R.obstacles += Math.abs(v); return R; }"""
mauvais = 0
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in LIEUX:
        R = []
        for chantier in ('direct', 'oui'):
            ctx = nav.new_context(viewport={'width': 390, 'height': 844}); p = ctx.new_page()
            p.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); { let g = 7; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647; }")
            p.goto(f"http://localhost:{opt('--port', '8123')}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&demo&chantier={chantier}&style={opt('--style', 'doux')}&vie=non&ecart=0&lots={opt('--lots', '1')}"); p.wait_for_function('window.__pret === true', timeout=120000); LOTS = p.evaluate('(async () => { const c = balade.monde().complet; if (c) await c; return !!c; })()')
            R.append((p.evaluate(COMPTE), p.evaluate('!!window.chantier'))); ctx.close()
        A, B = R[0][0], R[1][0]; differe = [k for k in {*A, *B} if abs(A.get(k, 0) - B.get(k, 0)) > (2e-4 if k in ('carteCanopee', 'carteOmbre') else 1e-6) * max(1, abs(A.get(k, 0)))]; bon = not differe and R[1][1] and (LOTS or opt('--lots') != '2'); mauvais += not bon
        print(f"{lieu:12} {'pareil' if bon else 'DIFFÈRE : ' + ', '.join(f'{k} {A.get(k, 0):.6g} / {B.get(k, 0):.6g}' for k in differe) if differe else 'SANS OUVRIERS'} ({A['modeles']} modèles, {A['triangles']} triangles, {len(A) - 3} données)", flush=True)
    nav.close()
print('tout est pareil' if not mauvais else f'{mauvais} lieux à regarder'); sys.exit(bool(mauvais))
