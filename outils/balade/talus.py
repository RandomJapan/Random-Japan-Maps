# -*- coding: utf-8 -*-
"""Le sol cache-t-il le voyageur à la caméra du jeu ? (V4.1, 2026-12-28 : au pied d'un haut talus, à Tsubosaka, la caméra montait dessus et l'on ne voyait plus que l'herbe.)
Dans chaque lieu, partout où l'on peut aller à pied depuis l'arrivée (une case tous les 1,2 m), le voyageur est posé et regardé de huit côtés par la caméra du jeu ; on suit la ligne de l'œil
à sa poitrine : le sol la coupe-t-il ? Avec --ref, une autre version : combien de vues changent, et de combien la caméra se rapproche.
    python -X utf8 -u outils/balade/talus.py [lieu1,lieu2] --port 8142 [--ref 8143] [--vues 3000] [--large]"""
import math, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
TOUS = 'itsukushima,aogashima,gokayama,himeji,takachiho,kinkakuji,beppu,motonosumi,sanjubutsu,udo,yakushima,tottori,tsubosaka,iiyama,dogo,isaniwa,nagoro'
LIEUX = (ARGS[0] if ARGS and not ARGS[0].startswith('-') else TOUS).split(','); PORT, REF, N = opt('--port', '8123'), opt('--ref'), int(opt('--vues', '3000'))
TAILLE = (640, 360) if '--large' in ARGS else (320, 640)
ESSAI = """(N) => { const M = balade.monde(), W = M.lieu.monde, e = balade.etat, pas = 1.2, vus = new Map(), file = [[0, 0, e.y]], x0 = e.x, z0 = e.z, cases = [];
  vus.set('0,0', 1);
  while (file.length && cases.length < 60000) { const [i, j, y] = file.shift(); cases.push([x0 + i * pas, z0 + j * pas, y]);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = (i + a) + ',' + (j + b); if (vus.has(c)) continue;
      let h = y, bon = true; for (let k = 1; k <= 6 && bon; k++) { const x = x0 + (i + a * k / 6) * pas, z = z0 + (j + b * k / 6) * pas; bon = W.libre(x, z, h); if (bon) h = W.hauteur(x, z, h); }
      if (bon) { vus.set(c, 1); file.push([i + a, j + b, h]); } } }
  const vues = [], saut = Math.max(1, Math.floor(cases.length * 8 / N));
  for (let k = 0; k < cases.length * 8; k += saut) { const [x, z, y] = cases[Math.floor(k / 8)], cap = ((k % 8) * Math.PI) / 4;
    e.x = x; e.z = z; e.y = y; e.vx = e.vz = 0; e.cap = cap; balade.cam.lacet = cap + Math.PI; balade.camera.userData.place = false; __pas(1 / 60);
    const q = balade.camera.position; let cache = 0;
    for (let i = 1; i < 24; i++) { const t = i / 24, px = q.x + (e.x - q.x) * t, pz = q.z + (e.z - q.z) * t, py = q.y + (e.y + 1.0 - q.y) * t; cache = Math.max(cache, W.hauteur(px, pz, e.y + 1) - py); }
    vues.push([x, z, k % 8, +cache.toFixed(2), +q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3), +Math.hypot(q.x - e.x, q.y - e.y - 1.15, q.z - e.z).toFixed(3)]); }
  return { cases: cases.length, vues }; }"""
def passer(lieu, port):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        p = nav.new_page(viewport={'width': TAILLE[0], 'height': TAILLE[1]}); p.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui')")
        p.goto(f'http://localhost:{port}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&graine=7&qualite=leger&vie=non&gele=oui&heure=10&meteo=clair&lots=1')
        p.wait_for_function('window.__pret === true', timeout=120000); p.evaluate('async () => { await balade.monde().complet }')
        for _ in range(40): # (Iiyama s'ouvre sur un dialogue : on le finit)
            if p.evaluate("balade.etat.mode === 'jeu'"): break
            p.keyboard.press('Space'); p.evaluate('for (let i = 0; i < 30; i++) __pas(1 / 60)'); p.wait_for_timeout(120)
        r = p.evaluate(ESSAI, N); nav.close(); return r
def un(lieu):
    try: r = passer(lieu, PORT); a = passer(lieu, REF) if REF else None
    except Exception as e: return f'{lieu:12} ERREUR {str(e)[:160]}'
    V = r['vues']; mal = lambda q: [v for v in q if v[3] > 0.25]; pire = sorted(mal(V), key=lambda v: -v[3])[:3]
    s = f"{lieu:12} {r['cases']} cases, {len(V)} vues : le sol cache le voyageur dans {len(mal(V))} ({100 * len(mal(V)) / len(V):.2f} %)"
    if a:
        A = a['vues']; memes = [(v, w) for v, w in zip(V, A) if v[:3] == w[:3]]; bouge = [(v, w) for v, w in memes if math.dist(v[4:7], w[4:7]) > 0.05]; pres = [w[7] - v[7] for v, w in bouge]
        s += f" ; avant {len(mal(A))} ; caméra changée dans {len(bouge)} ({100 * len(bouge) / max(1, len(memes)):.1f} %), dont {sum(1 for v, w in bouge if w[3] <= 0.05)} où rien ne cachait ; à moins de 2 m : {sum(1 for v in V if v[7] < 2)} (avant {sum(1 for v in A if v[7] < 2)})"
    return s + (' | pires : ' + ' '.join(f'{v[0]:.1f};{v[1]:.1f} côté {v[2]} ({v[3]} m)' for v in pire) if pire else '')
with ThreadPoolExecutor(4) as ex:
    for s in ex.map(un, LIEUX): print(s, flush=True)
