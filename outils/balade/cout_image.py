# -*- coding: utf-8 -*-
"""Ce qu'une image coûte à la carte graphique, avant et après un changement (la refonte graphique, 2026-12-22) : le temps mesuré par la carte elle-même
(EXT_disjoint_timer_query_webgl2) autour d'une image entière, la scène figée, la médiane de 60 images ; plus les triangles et les appels de dessin.
    python -X utf8 -u outils/balade/cout_image.py "village=nagoro:-20,3,0.4;neige=iiyama:0,20,3.14" [--qualites eleve,equilibre,eco] [--ref HEAD] [--styles doux] [--port 8127] [--sans-avant] [--ecran telephone|pc]
Chaque vue : nom=lieu:x,z,cap (le voyageur là, la caméra dans son dos). « avant » : les fichiers du commit --ref, servis à la place de ceux d'ici.
La carte de ce PC est 20 à 50 fois plus rapide que celle d'un téléphone : c'est le RAPPORT avant / après qui compte, pas les millisecondes."""
import sys, statistics, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
DEPOT = Path(__file__).resolve().parents[2]
REF, PORT, STYLES = opt('--ref', 'HEAD'), opt('--port', '8127'), opt('--styles', 'doux').split(',')
QUALITES = opt('--qualites', 'eleve').split(',')
ESSAI = opt('--essai', '')  # (le temps vivant : « heure=18&meteo=averse&graine=7&gele=oui »)
VUES = []
for v in ARGS[0].split(';'):
    nom, r = v.split('=', 1); lieu, c = r.split(':'); VUES.append((nom, lieu, [float(a) for a in c.split(',')]))
CHANGES = subprocess.run(['git', '-C', str(DEPOT), 'diff', '--name-only', REF, '--', 'site'], capture_output=True, text=True).stdout.split()
ANCIENS = {f: subprocess.run(['git', '-C', str(DEPOT), 'show', f'{REF}:{f}'], capture_output=True).stdout for f in CHANGES}
def servir(f, corps):
    sorte = 'text/css' if f.endswith('.css') else 'text/html' if f.endswith('.html') else 'text/javascript'
    return lambda route: route.fulfill(body=corps, content_type=sorte)
MESURE = """async ([x, z, cap]) => {
  const M = balade.monde(), e = balade.etat, r = balade.rendu, gl = r.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  e.x = x; e.z = z; e.y = M.lieu.monde.hauteur(x, z); e.vx = e.vz = 0; e.cap = cap; balade.cam.lacet = cap + Math.PI; balade.cam.tangage = 0.2; balade.camera.userData.place = false; balade.renard.x = x + 1; balade.renard.z = z;
  for (let i = 0; i < 40; i++) window.__pas(1 / 60);
  const attends = () => new Promise((f) => setTimeout(f, 0)), t = []; r.info.autoReset = false; r.info.reset(); window.__pas(1 / 60); const tri = r.info.render.triangles, app = r.info.render.calls; r.info.autoReset = true;
  for (let i = 0; i < 70; i++) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); window.__pas(1 / 60); gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush();
    for (let k = 0; k < 400 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); k++) await attends();
    if (i > 9 && !gl.getParameter(ext.GPU_DISJOINT_EXT)) t.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); }
  t.sort((a, b) => a - b); return { ms: t[t.length >> 1], p90: t[Math.floor(t.length * 0.9)], tri, app, px: gl.drawingBufferWidth + '×' + gl.drawingBufferHeight };
}"""
ECRAN = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True) if opt('--ecran', 'telephone') == 'telephone' else dict(viewport={'width': 1536, 'height': 730}, device_scale_factor=1.25)
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    # (2026-12-27 : « avant » se mesurait en qualité Auto, « après » en Élevé ; à Himeji, 111 000 triangles d'écart qui ne venaient pas du changement)
    for nom, lieu, ou in VUES:
        for style in STYLES:
            base = None
            for version, q in ([] if '--sans-avant' in ARGS else [('avant', QUALITES[0])]) + [('après', q) for q in QUALITES]:
                ctx = nav.new_context(**ECRAN); p = ctx.new_page()
                if version == 'avant':
                    for f, corps in ANCIENS.items():
                        if corps: ctx.route('**/' + f.removeprefix('site/') + '*', servir(f, corps))
                url = f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style={style}&demo' + (f'&qualite={q}' if q else '')
                url += ('&' + ESSAI) if ESSAI else ''; p.goto(url); p.evaluate("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(url); p.wait_for_function('window.__pret === true', timeout=60000)
                # (2026-12-27 : l'île fermée, la page ouvrait Udo, et c'est Udo qu'on mesurait)
                assert p.evaluate('balade.monde().lieu.id ?? new URL(location).searchParams.get("lieu")') == lieu, 'un autre lieu s\'est ouvert'
                r = p.evaluate(MESURE, ou); base = base or r['ms']
                print(f"{nom:10} {style:5} {version} {q:10} {r['ms']:.3f} ms (p90 {r['p90']:.3f}) ×{r['ms'] / base:.2f}  {r['tri']:>8} triangles  {r['app']:>4} appels  {r['px']}", flush=True)
                ctx.close()
    nav.close()
