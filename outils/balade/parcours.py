# -*- coding: utf-8 -*-
"""La fluidité pendant une vraie promenade (la refonte graphique, 2026-12-22) : le voyageur suit tout seul un chemin (marche, course, arrêts, tours de
caméra) entre des endroits du lieu, toujours le même ; on note chaque image. Un téléphone (390 × 844, ×2, processeur ÷ 4), la vraie carte graphique de ce PC.
    python -X utf8 -u outils/balade/parcours.py nagoro,tsubosaka [--duree 60] [--passes 3] [--styles doux] [--cpu 4] [--port 8127] [--json sortie.json] [--profil] [--essai "heure=10&meteo=clair&graine=7&qualite=eleve"]
    --avant : chaque passe deux fois, à tour de rôle : le dernier commit, puis les fichiers d'ici (la comparaison reste juste même si le PC fait autre chose).
    --profil : les fonctions qui coûtent le plus de temps de processeur (leur temps propre), à la fin de chaque passe.
Par passe : images par seconde (médiane), temps entre deux images (médiane, p95, le pire), temps de processeur par image, part des images de plus de 33,3 ms, pauses de plus de 100 ms, blocages (le jeu lui-même
occupe plus de 50 ms d'affilée : les seules lenteurs à lui, une page vide fait ici autant de pauses), changements de qualité, mémoire. REF=<commit> (variable) : la version « avant » n'est plus le dernier commit mais celui-là.
Marche de trois minutes ou plus : aussi la première minute contre la dernière (« debut », « fin »), et le moment de chaque pause (« quand », en secondes). Rien d'autre ne doit tourner en même temps. La carte graphique d'un téléphone est bien plus lente que celle-ci : ses chutes à elle ne se voient pas ici."""
import sys, json, statistics, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
LIEUX, DUREE, PASSES, PORT, CPU = ARGS[0].split(','), float(opt('--duree', '60')), int(opt('--passes', '3')), opt('--port', '8127'), float(opt('--cpu', '4'))
STYLES = opt('--styles', 'doux').split(',')
CHEMIN = """() => {
  // un chemin au demi-mètre près, du départ à des choses à faire de plus en plus loin, par là où l'on passe vraiment (monde.libre)
  const M = balade.monde(), L = M.lieu, m = L.monde, P = 0.5, D = L.depart, cle = (i, j) => i + ',' + j, vus = new Map(), file = [[Math.round(D.x / P), Math.round(D.z / P), m.hauteur(D.x, D.z)]];
  vus.set(cle(file[0][0], file[0][1]), null);
  for (let k = 0; k < file.length && k < 60000; k++) { const [i, j, y] = file[k];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = cle(i + a, j + b); if (vus.has(c)) continue; const x = (i + a) * P, z = (j + b) * P, h = m.hauteur(x, z, y + 0.4);
      if (Math.abs(h - y) > 0.45 || !m.libre(x, z, y) ) continue; vus.set(c, [i, j]); file.push([i + a, j + b, h]); } }
  const buts = L.interactions.filter((i) => i.x != null && !i.passant).map((i) => { let q = null, d = 3; for (const [i2, j2] of file) { const e = Math.hypot(i2 * P - i.x, j2 * P - i.z); if (e < d) { d = e; q = [i2, j2]; } } return q; }).filter(Boolean);
  const loin = buts.map((q) => { let n = 0; for (let c = q; c; c = vus.get(cle(...c))) n++; return [n, q]; }).sort((a, b) => a[0] - b[0]);
  const retour = (q) => { const r = []; for (let c = q; c; c = vus.get(cle(...c))) r.push([c[0] * P, c[1] * P]); return r.reverse(); };
  const but = loin[Math.floor(loin.length * 0.8)][1], aller = retour(but);
  return { pts: [...aller, ...aller.slice().reverse()], cases: file.length };
}"""
ROULER = """([pts, duree]) => new Promise((fin) => {
  const e = balade.etat, t = [], T0 = performance.now(); const paliers = [], palier = () => balade.rendu.domElement.width + '×' + balade.rendu.domElement.height;
  let d = T0, k = 0, tour = 0, bloque = 0, px = e.x, pz = e.z, dist = 0;
  const touche = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  touche('keydown', 'KeyW'); let court = false;
  // (le temps où le jeu lui-même bloque plus de 50 ms : une page vide fait ici autant de pauses que le jeu, elles viennent du navigateur sans écran ; 2026-12-24)
  const longues = [], oeil = new PerformanceObserver((l) => { for (const x of l.getEntries()) longues.push(Math.round(x.duration)); }); oeil.observe({ type: 'longtask' });
  const f = (n) => {
    if (paliers.at(-1) !== palier()) paliers.push(palier());
    t.push(n - d); const dt = (n - d) / 1000; d = n; const s = (n - T0) / 1000;
    while (k < pts.length - 1 && Math.hypot(pts[k][0] - e.x, pts[k][1] - e.z) < 1.0) k++;
    if (k >= pts.length - 1) k = 0;
    const [x, z] = pts[Math.min(pts.length - 1, k + 1)], v = Math.atan2(x - e.x, z - e.z) + Math.PI, a = Math.atan2(Math.sin(v - balade.cam.lacet), Math.cos(v - balade.cam.lacet));
    balade.cam.lacet += a * Math.min(1, dt * 6);
    const veut = Math.floor(s / 6) % 2 === 1; if (veut !== court) { court = veut; touche(court ? 'keydown' : 'keyup', 'ShiftLeft'); }
    const pas = Math.hypot(e.x - px, e.z - pz); dist += pas; bloque = pas < 0.002 ? bloque + dt : 0; px = e.x; pz = e.z;
    if (bloque > 1) { k = Math.min(pts.length - 1, k + 2); e.x = pts[k][0]; e.z = pts[k][1]; bloque = 0; tour++; }
    if (s < duree) requestAnimationFrame(f); else { touche('keyup', 'KeyW'); touche('keyup', 'ShiftLeft'); oeil.disconnect(); fin({ t: t.slice(5), dist, tour, paliers, longues }); }
  };
  requestAnimationFrame(f); })"""
DEPOT = Path(__file__).resolve().parents[2]
import os
REF = os.environ.get('REF', 'HEAD')  # (la version « avant » : le dernier commit, ou celui que donne la variable REF)
CHANGES = [f for f in subprocess.run(['git', '-C', str(DEPOT), 'diff', '--name-only', REF, '--', 'site'], capture_output=True, text=True).stdout.split() if f.endswith('.js')] if '--avant' in ARGS else []
AVANT = {f: subprocess.run(['git', '-C', str(DEPOT), 'show', f'{REF}:{f}'], capture_output=True).stdout for f in CHANGES}
def servir(corps): return lambda route: route.fulfill(body=corps, content_type='application/javascript')
# le témoin : un calcul toujours pareil, avant et après la passe ; plus long que d'habitude, un autre programme occupait le PC : la passe ne compte pas
TEMOIN = "() => { const m = []; for (let k = 0; k < 9; k++) { const t = performance.now(); let x = 0; for (let i = 0; i < 4e6; i++) x += Math.sqrt(i) * 1e-9; m.push(performance.now() - t + x * 0); } return m.sort((a, b) => a - b)[4]; }"
sortie = []
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in LIEUX:
        for style in STYLES:
            # (une seule page ouverte à la fois : sans quoi l'autre dessinerait aussi, et fausserait tout)
            for n in range(PASSES):
              for version in (['avant', 'apres'] if AVANT else ['apres']):
                ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True); p = ctx.new_page()
                if version == 'avant':
                    for f, corps in AVANT.items(): ctx.route('**/' + f[len('site/'):] + '*', servir(corps))
                p.on('pageerror', lambda e: print('ERREUR page :', e))
                u = f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style={style}' + ('&' + opt('--essai') if opt('--essai') else '')
                p.goto(u); p.evaluate("localStorage.clear(); localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(u)
                p.wait_for_function('window.__pret === true', timeout=60000)
                for _ in range(60):
                    p.wait_for_timeout(150)
                    if p.evaluate("balade.etat.mode === 'jeu' && document.querySelector('.dialogue').hidden"): break
                    if not p.evaluate("document.querySelector('.dialogue').hidden"): p.locator('.bouton-a').dispatch_event('pointerdown')
                ch = p.evaluate(CHEMIN); cdp = ctx.new_cdp_session(p)
                cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU}); cdp.send('Performance.enable'); p.wait_for_timeout(1500)
                M = lambda: {m['name']: m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
                
                if '--profil' in ARGS: cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500}); cdp.send('Profiler.start')
                w0 = p.evaluate(TEMOIN); m0 = M(); r = p.evaluate(ROULER, [ch['pts'], DUREE]); m1 = M(); w1 = p.evaluate(TEMOIN)
                if '--profil' in ARGS:
                    pr = cdp.send('Profiler.stop')['profile']; qui, tot = {}, 0; noms = {q['id']: q['callFrame'] for q in pr['nodes']}
                    for i, d in zip(pr['samples'], pr['timeDeltas']): c = noms[i]; k = f"{c['functionName'] or '(sans nom)'} {c['url'].split('/')[-1].split('?')[0]}:{c['lineNumber'] + 1}"; qui[k] = qui.get(k, 0) + d; tot += d
                    for k, d in sorted(qui.items(), key=lambda x: -x[1])[:34]: print(f"   {d / 1000 / len(r['t']):6.3f} ms/image  {k}")
                t = sorted(r['t']); N = len(t)
                L = dict(lieu=lieu, style=style, version=version, passe=n + 1, images=N, ips=round(1000 / statistics.median(t), 1), mediane=round(statistics.median(t), 1), p95=round(t[int(N * .95)], 1), p99=round(t[int(N * .99)], 1), pire=round(t[-1], 1),
                         processeur=round(1000 * (m1['TaskDuration'] - m0['TaskDuration']) / N, 2), script=round(1000 * (m1['ScriptDuration'] - m0['ScriptDuration']) / N, 2), lentes=round(100 * sum(x > 33.4 for x in t) / N, 2), pauses=sum(x > 100 for x in t), blocages=r['longues'], paliers=r['paliers'], metres=round(r['dist']), sauts=r['tour'],
                         memoire=round(m1['JSHeapUsedSize'] / 1e6, 1), ratio=p.evaluate('balade.rendu.getPixelRatio()'), temoin=[round(w0, 1), round(w1, 1)])
                if DUREE >= 180:  # (l'évolution : la première minute, puis la dernière)
                    fil, s = [], 0
                    for x in r['t']: s += x / 1000; fil.append((s, x))
                    bout = lambda a, b: (lambda q: dict(mediane=round(statistics.median(q), 1), p95=round(q[int(len(q) * .95)], 1), p99=round(q[int(len(q) * .99)], 1), pire=round(q[-1], 1), lentes=sum(x > 33.4 for x in q)))(sorted(x for y, x in fil if a <= y < b))
                    L.update(debut=bout(0, 60), fin=bout(s - 60, s + 1), quand=[round(y) for y, x in fil if x > 100])
                sortie.append(L); print(json.dumps(L, ensure_ascii=False), flush=True)
                ctx.close()
    nav.close()
if opt('--json'): open(opt('--json'), 'w', encoding='utf-8').write(json.dumps(sortie, ensure_ascii=False, indent=1))
