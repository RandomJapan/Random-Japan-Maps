"""Courir au hasard dans un lieu, à 30 images par seconde, en diagonale, contre les murs, les rampes et les escaliers : le voyageur doit toujours
rester là d'où l'on peut revenir à pied, et jamais sous le sol (la refonte graphique, 2026-12-22).
  python outils/balade/courses.py lieu[,lieu…] [nombre de courses, 260 par défaut] [--port 8123]
« sorties » : les courses finies hors de ce qu'on atteint à pied depuis le départ (à regarder une par une : un bout de rambarde, ou un pas de la
grille d'essai) ; « sousLeSol » : les images où il est plus de 60 cm sous ce qui le porte."""
import sys
from playwright.sync_api import sync_playwright
ARGS = sys.argv[1:]
opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
PORT = opt('--port', '8123')
LX = ARGS[0].split(','); N = int(ARGS[1]) if len(ARGS) > 1 and ARGS[1].isdigit() else 260
JS = """async (N) => { const M = balade.monde(), L = M.lieu, m = L.monde, P = 0.25, D = L.depart, cle = (i, j) => i * 100003 + j, vus = new Map(), file = [[Math.round(D.x / P), Math.round(D.z / P), m.hauteur(D.x, D.z)]]; vus.set(cle(file[0][0], file[0][1]), [file[0][2]]);
  for (let k = 0; k < file.length && k < 4000000; k++) { const [i, j, y] = file[k]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = (i + a) * P, z = (j + b) * P, h = m.hauteur(x, z, y + 0.4), c = cle(i + a, j + b), l = vus.get(c); if (Math.abs(h - y) > 0.6 || (l && l.some((v) => Math.abs(v - h) < 0.5))) continue; if (!m.libre(x, z, y, [], [i * P, j * P])) continue; l ? l.push(h) : vus.set(c, [h]); file.push([i + a, j + b, h]); } }
  let g = 7; const alea = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }; const e = balade.etat, sorties = []; let fait = 0, dessous = 0, pas = 0; const pas0 = window.__pas;
  for (let n = 0; n < N; n++) { const d = file[Math.floor(alea() * file.length)]; e.mode = 'jeu'; e.x = d[0] * P; e.z = d[1] * P; e.y = d[2]; e.vx = e.vz = 0; balade.cam.lacet = alea() * 6.283; const x0 = e.x, z0 = e.z; const t = ['KeyW', ...(alea() < 0.6 ? [alea() < 0.5 ? 'KeyA' : 'KeyD'] : []), 'ShiftLeft'];
    for (let k = 0; k < 75; k++) { pas0(1 / 30, t); pas++; if (e.mode !== 'jeu') break; if (e.y < m.hauteur(e.x, e.z, e.y + 0.4) - 0.6) dessous++; }
    if (e.mode !== 'jeu') { e.mode = 'jeu'; continue; } fait++; const i = Math.round(e.x / P), j = Math.round(e.z / P); let ok = false; for (let a = -2; a <= 2 && !ok; a++) for (let b = -2; b <= 2 && !ok; b++) { const l = vus.get(cle(i + a, j + b)); if (l && l.some((v) => Math.abs(v - e.y) < 0.9)) ok = true; }
    if (!ok) sorties.push([x0, z0, e.x, e.z, e.y].map((v) => +v.toFixed(1))); if (n % 20 === 0) await new Promise((r) => setTimeout(r, 0)); }
  return { cases: file.length, courses: fait, images: pas, sousLeSol: dessous, sorties: sorties.length, ex: sorties.slice(0, 6) }; }"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for L in LX:
        p = nav.new_page(viewport={'width': 320, 'height': 240}); u = f'http://localhost:{PORT}/balade/?lieu={L}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&qualite=eco'
        p.goto(u); p.evaluate("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(u); p.wait_for_function('window.__pret === true', timeout=60000)
        try: print(L, p.evaluate(JS, N), flush=True)
        except Exception as ex: print(L, 'ECHEC', str(ex)[:300], flush=True)
        p.close()
    nav.close()
