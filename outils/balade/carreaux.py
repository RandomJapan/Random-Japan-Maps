# -*- coding: utf-8 -*-
"""Le décor en carreaux (site/balade/carreaux.js, 2026-12-27) : la même image, avec combien de triangles en moins ? Chaque lieu est ouvert deux fois (le code d'avant, pris au commit REF, puis celui d'ici), en style doux, l'heure et
le hasard figés, à douze vues le long du chemin des essais de téléphone (six endroits, devant et derrière). three.js tire un nombre au hasard
pour nommer chaque objet : il a son hasard à lui, sinon les gestes du voyageur changeaient avec le nombre de carreaux. (Le 2026-12-27, il restait deux petites
différences, sans gravité : l'ombre douce au pied des murs, tirée au hasard dans un autre ordre, à Dōgo et Gokayama ; l'écriture d'un panneau, dessinée plus tard quand l'ordinateur est chargé.) Un pixel compte comme différent au-delà de 8 niveaux sur 255.
  python -X utf8 -u outils/balade/carreaux.py tsubosaka,beppu [--palier 6] [--port 8142] [--dossier DOSSIER : les images des vues qui diffèrent] [--ref COMMIT (47f19bd : juste avant les carreaux)]
  [--temoin : deux fois le code d'avant, ce qui change d'une ouverture à l'autre sans rien changer]
Un lieu : 15 secondes environ ; plusieurs commandes peuvent tourner ensemble."""
import base64, re, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
LIEUX, PAL, PORT, DOSSIER = ARGS[0].split(','), int(opt('--palier', '6')), opt('--port', '8142'), opt('--dossier')
CHEMIN = re.search(r'CHEMIN = """(.*?)"""', (Path(__file__).parent / 'parcours.py').read_text(encoding='utf-8'), re.S).group(1)
VUES = """async ([pal, N]) => { const q = await import('./qualite.js'); Object.assign(q.PALIERS[0], q.PALIERS[pal]); balade.paliers.choisir('eleve');
 const pts = (CHEMIN)().pts, aller = pts.slice(0, Math.ceil(pts.length / 2)), m = balade.monde().lieu.monde, e = balade.etat, r = balade.rendu, R = []; let y = e.y, i0 = 0;
 for (let n = 0; n < N * 2; n++) { const i = Math.max(1, Math.min(aller.length - 8, Math.floor(aller.length * ((n >> 1) + 0.2) / N))), [x, z] = aller[i], [vx, vz] = aller[i + 6]; for (; i0 <= i; i0++) y = m.hauteur(aller[i0][0], aller[i0][1], y + 0.4);
  Object.assign(e, { x, z, y, vx: 0, vz: 0, cap: Math.atan2(vx - x, vz - z) + (n & 1) * Math.PI }); balade.cam.lacet = e.cap + Math.PI; balade.camera.userData.place = false; for (let k = 0; k < 24; k++) window.__pas(1 / 60);
  r.info.autoReset = false; r.info.reset(); window.__pas(1 / 60); window.__pas(1 / 60); const t = [r.info.render.triangles / 2, r.info.render.calls / 2]; r.info.autoReset = true;
  R.push([Math.round(x), Math.round(z), ...t, r.domElement.toDataURL('image/png')]); }
 return R; }""".replace('CHEMIN', CHEMIN)
COMPARER = """async ([a, b]) => { const lire = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; };
 const [A, B] = await Promise.all([lire(a), lire(b)]); let n = 0, pire = 0; for (let k = 0; k < A.length; k += 4) { const d = Math.max(Math.abs(A[k] - B[k]), Math.abs(A[k + 1] - B[k + 1]), Math.abs(A[k + 2] - B[k + 2])); if (d > 8) n++; if (d > pire) pire = d; } return [100 * n / (A.length / 4), pire]; }"""
REF = opt('--ref', '47f19bd'); DEPOT = Path(__file__).resolve().parents[2]; ANCIENS = {}
for f in subprocess.run(['git', '-C', str(DEPOT), 'diff', '--name-only', REF, '--', 'site'], capture_output=True, text=True).stdout.split(): ANCIENS[f] = subprocess.run(['git', '-C', str(DEPOT), 'show', f'{REF}:{f}'], capture_output=True).stdout
servir = lambda f, corps: lambda route: route.fulfill(body=corps, content_type='text/css' if f.endswith('.css') else 'text/html' if f.endswith('.html') else 'text/javascript')
mauvais = 0
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in LIEUX:
        V, erreurs = [], []
        for tour in range(2):
            ctx = nav.new_context(viewport={'width': 412, 'height': 780}, device_scale_factor=2, is_mobile=True, has_touch=True); p = ctx.new_page(); p.on('pageerror', lambda e: erreurs.append(str(e)[:200]))
            if not tour or '--temoin' in ARGS: [ctx.route('**/' + f.removeprefix('site/') + '*', servir(f, corps)) for f, corps in ANCIENS.items() if corps]
            p.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); { let g = 7, h = 9; Math.random = () => (/three/.test(new Error().stack.split('\\n')[2]) ? (h = (h * 16807) % 2147483647) : (g = (g * 16807) % 2147483647)) / 2147483647; }")
            p.goto(f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&heure=9&meteo=clair&graine=7&gele=oui'); p.wait_for_function('window.__pret === true', timeout=90000)
            V.append(p.evaluate(VUES, [PAL, 6]))
            if not tour: ctx.close()
        D = [p.evaluate(COMPARER, [a[4], b[4]]) for a, b in zip(*V)]; ctx.close(); pire = max(d[0] for d in D); m = lambda k, i: sum(v[i] for v in V[k]) / len(V[k]); bon = pire < 0.05 and not erreurs; mauvais += not bon
        print(f"{'ok ' if bon else '!! '} {lieu:12s} palier {PAL} : {m(0, 2) / 1e3:.0f} k → {m(1, 2) / 1e3:.0f} k triangles (pire vue {max(v[2] for v in V[0]) / 1e3:.0f} k → {max(v[2] for v in V[1]) / 1e3:.0f} k), {m(0, 3):.0f} → {m(1, 3):.0f} appels ; pixels différents : {sum(d[0] for d in D) / len(D):.3f} % en moyenne, {pire:.3f} % au pire, écart {max(d[1] for d in D)}", *erreurs[:3], flush=True)
        if DOSSIER and not bon:
            Path(DOSSIER).mkdir(parents=True, exist_ok=True)
            for n, (a, b, d) in enumerate(zip(*V, D)):
                if d[0] >= 0.05: [(Path(DOSSIER) / f'{lieu}-{n}-{nom}.png').write_bytes(base64.b64decode(v[4].split(',')[1])) for nom, v in (('avant', a), ('apres', b))]
    nav.close()
sys.exit(1 if mauvais else 0)
