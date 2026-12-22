"""La caméra pendant des courses au hasard, tournée en tous sens : combien d'images où elle est dans un bâtiment (les blocs du lieu) ou sous le sol ?
  python outils/balade/camera.py lieu[,lieu…] [nombre de courses, 120 par défaut] [--port 8123] [--photos dossier]
Dos collé à un mur, elle garde 1,2 m de recul et y entre (0 à 1,4 % des images) : le mur se perce autour du voyageur, qui reste visible de dos.
(Essayé et refusé le 2026-12-22 : la faire monter au-dessus de lui ; on ne voyait plus que son chapeau, ou le toit.)"""
import sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
PORT, PHOTOS = opt('--port', '8123'), opt('--photos')
LX = ARGS[0].split(','); N = int(ARGS[1]) if len(ARGS) > 1 and ARGS[1].isdigit() else 120
JS = """async (N) => { const M = balade.monde(), L = M.lieu, m = L.monde, P = 0.25, D = L.depart, vus = new Set(), file = [[Math.round(D.x / P), Math.round(D.z / P), m.hauteur(D.x, D.z)]];
  vus.add(file[0][0] + ',' + file[0][1]);
  for (let k = 0; k < file.length && k < 1500000; k++) { const [i, j, y] = file[k]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = (i + a) + ',' + (j + b); if (vus.has(c)) continue; const x = (i + a) * P, z = (j + b) * P, h = m.hauteur(x, z, y + 0.4); if (Math.abs(h - y) > 0.5 || !m.libre(x, z, y) || !m.libre(x - a * 0.125, z - b * 0.125, y)) continue; vus.add(c); file.push([i + a, j + b, h]); } }
  let g = 11; const alea = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }; const e = balade.etat, ex = []; let pire = null, dedans = 0, sous = 0, images = 0, C = balade.camera;
  for (let n = 0; n < N; n++) { const d = file[Math.floor(alea() * file.length)]; Object.assign(e, { mode: 'jeu', x: d[0] * P, z: d[1] * P, y: d[2], vx: 0, vz: 0 }); balade.cam.lacet = alea() * 6.283; const tour = (alea() - 0.5) * 3;
    for (let k = 0; k < 60; k++) { balade.cam.lacet += tour / 30; __pas(1 / 30, ['KeyW', 'ShiftLeft']); if (e.mode !== 'jeu') break; if (k < 12) continue; images++; const p = C.position;
      const dansBloc = m.blocs.some(([x0, x1, z0, z1, bas, haut]) => e.x > x0 && e.x < x1 && e.z > z0 && e.z < z1 && e.y + 1.15 > (bas ?? -1e9) && e.y + 1.15 < haut); if (dansBloc) { window.__joueurDans = (window.__joueurDans || 0) + 1; continue; } const b = m.blocs.find(([x0, x1, z0, z1, bas, haut]) => p.x > x0 + 0.03 && p.x < x1 - 0.03 && p.z > z0 + 0.03 && p.z < z1 - 0.03 && p.y > (bas ?? -1e9) + 0.03 && p.y < haut - 0.03); if (b) { dedans++; if (!window.__photo && dedans % 6 === 3) { __pas(0.0001, []); (window.__photos ??= []).push([balade.rendu.domElement.toDataURL('image/jpeg', 0.8), Math.hypot(p.x - e.x, p.z - e.z), p.y - (b[4] ?? -99), b[5] - p.y, b.map((v) => +(v ?? -99).toFixed(1))]); } if (ex.length < 5) ex.push([p.x, p.y, p.z, e.x, e.z].map((v) => +v.toFixed(1))); }
      if (p.y < L.terrain(p.x, p.z) - 0.05) sous++; }
    if (n % 20 === 0) await new Promise((r) => setTimeout(r, 0)); }
  return { images, dansUnBatiment: dedans, sousLeSol: sous, joueurDansUnBloc: window.__joueurDans || 0, blocs: m.blocs.length, ex }; }"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for L in LX:
        p = nav.new_page(viewport={'width': 480, 'height': 300}); u = f'http://localhost:{PORT}/balade/?lieu={L}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&qualite=eco'
        p.goto(u); p.evaluate("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(u); p.wait_for_function('window.__pret === true', timeout=60000)
        try: print(L, p.evaluate("balade.monde().lieu.id ?? ''"), p.evaluate(JS, N), flush=True)
        except Exception as ex: print(L, 'ECHEC', str(ex)[:300], flush=True)
        import base64, os
        os.makedirs(PHOTOS or '.', exist_ok=True)
        for n, (u2, d, a, b2, bl) in enumerate(p.evaluate('window.__photos ?? []')[:12] if PHOTOS else []):
            open(f'{PHOTOS}/{L}-{n}.jpg', 'wb').write(base64.b64decode(u2.split(',')[1])); print('   ', n, round(d, 2), bl)
        p.close()
    nav.close()
