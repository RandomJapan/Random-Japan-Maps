# -*- coding: utf-8 -*-
"""Le protocole de la V2 « Un Japon vivant » (instructions/Monde-vivant-V2/, « Un protocole comparable ») : un trajet de 60 s, trois fois de suite. 0–15 s, courir depuis la rue ;
15–30 s, marcher vers la rivière ; 30–45 s, s'arrêter, regarder la rive, parler à son compagnon ; 45–60 s, ouvrir et refermer la carte, puis repartir en courant.
    python -X utf8 -u outils/balade/promenade_v2.py nagoro,tsubosaka [--passes 3] [--qualites equilibre,auto] [--cpu 4] [--port 8127] [--json sortie.json] [--pc]
    --essai "heure=18.5&meteo=pluie&graine=7" : l'heure, la météo… forcées (vivant.js, mode développeur) ; --ref COMMIT : le site tel qu'à ce commit (le « avant ») ;
    --pc : un ordinateur portable (1536 × 730 ×1,25, processeur ÷ 2) au lieu d'un téléphone (390 × 844 ×2, processeur ÷ 4).
Une image prise carte ouverte ou menu ouvert ne compte pas (« ne pas mélanger le temps en pause aux mesures de jeu »). Par passe : images par seconde (médiane), temps entre deux images (p95, le pire), les
périodes de 2 s sous 29 images par seconde, les pauses de plus de 100 ms, la finesse de l'image (la plus basse), le temps avant de pouvoir jouer, les octets reçus, la mémoire.
Rien d'autre ne doit tourner. La carte graphique d'un vrai téléphone est bien plus lente que celle de ce PC : seul un essai sur téléphone valide ses performances."""
import sys, json, statistics, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
LIEUX, PASSES, PORT, PC, ESSAI, REF = ARGS[0].split(','), int(opt('--passes', '3')), opt('--port', '8127'), '--pc' in ARGS, opt('--essai', ''), opt('--ref')
CPU, QUALITES, DUREE = float(opt('--cpu', '2' if PC else '4')), opt('--qualites', 'equilibre,auto').split(','), float(opt('--duree', '60'))
DEPOT = Path(__file__).resolve().parents[2]
# où l'on va, et ce qu'on y regarde (la rive) ; ailleurs, un endroit du lieu à mi-chemin des choses à faire
BUTS = {'nagoro': ([-12.5, 4.7], [-17, -14])}
CHEMIN = """(but) => {
  const M = balade.monde(), L = M.lieu, m = L.monde, P = 0.5, D = L.depart, cle = (i, j) => i + ',' + j, vus = new Map(), file = [[Math.round(D.x / P), Math.round(D.z / P), m.hauteur(D.x, D.z)]];
  vus.set(cle(file[0][0], file[0][1]), null);
  for (let k = 0; k < file.length && k < 60000; k++) { const [i, j, y] = file[k];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = cle(i + a, j + b); if (vus.has(c)) continue; const x = (i + a) * P, z = (j + b) * P, h = m.hauteur(x, z, y + 0.4);
      if (Math.abs(h - y) > 0.45 || !m.libre(x, z, y)) continue; vus.set(c, [i, j]); file.push([i + a, j + b, h]); } }
  const pres = (x, z) => { let q = null, d = 4; for (const [i2, j2] of file) { const e = Math.hypot(i2 * P - x, j2 * P - z); if (e < d) { d = e; q = [i2, j2]; } } return q; };
  const retour = (q) => { const r = []; for (let c = q; c; c = vus.get(cle(...c))) r.push([c[0] * P, c[1] * P]); return r.reverse(); };
  let q = but && pres(...but);
  if (!q) { const l = L.interactions.filter((i) => i.x != null && !i.passant).map((i) => pres(i.x, i.z)).filter(Boolean).map((c) => [retour(c).length, c]).sort((a, b) => a[0] - b[0]); q = l[Math.floor(l.length * 0.55)][1]; }
  return retour(q);
}"""
ROULER = """([pts, vise, duree]) => new Promise((fin) => {
  const B = balade, e = B.etat, t = [], T0 = performance.now(), mode = [], ratio = new Set(), notes = {}; let d = T0, k = 0, bloque = 0, px = e.x, pz = e.z, dist = 0, sens = 1, tA = 0, carte = 0;
  // (les images vraiment dessinées : en Économie, l'écran se rafraîchit plus souvent que le jeu ne dessine ; 2026-12-23)
  const F = B.monde().finale, rendre = F.rendre; let dessine = false, depuis = 0; F.rendre = function (...q) { dessine = true; return rendre.apply(this, q); };
  const bas = new Set(), touche = (code, oui) => { if (bas.has(code) === oui) return; oui ? bas.add(code) : bas.delete(code); dispatchEvent(new KeyboardEvent(oui ? 'keydown' : 'keyup', { code, bubbles: true })); };
  const appuyer = () => document.querySelector('.bouton-a').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  const suivre = (dt, vite) => {
    while (k < pts.length && k >= 0 && Math.hypot(pts[k][0] - e.x, pts[k][1] - e.z) < 1.0) k += sens;
    if (k >= pts.length || k < 0) { touche('KeyW', false); touche('ShiftLeft', false); return; }
    const [x, z] = pts[Math.max(0, Math.min(pts.length - 1, k + sens))], v = Math.atan2(x - e.x, z - e.z) + Math.PI, a = Math.atan2(Math.sin(v - B.cam.lacet), Math.cos(v - B.cam.lacet));
    B.cam.lacet += a * Math.min(1, dt * 6); touche('KeyW', true); touche('ShiftLeft', vite);
    const pas = Math.hypot(e.x - px, e.z - pz); bloque = pas < 0.002 ? bloque + dt : 0;
    if (bloque > 1) { k = Math.max(0, Math.min(pts.length - 1, k + 2 * sens)); e.x = pts[k][0]; e.z = pts[k][1]; bloque = 0; notes.sauts = (notes.sauts || 0) + 1; }
  };
  const f = (n) => {
    const dt = (n - d) / 1000, s = (n - T0) / 1000; depuis += n - d; d = n;
    const ouvert = !document.querySelector('.fond-plan').hidden; if (dessine || ouvert) { t.push(depuis); depuis = 0; dessine = false; mode.push(ouvert ? 'carte' : e.mode); } ratio.add(B.rendu.getPixelRatio());
    if (s < 15) suivre(dt, true);
    else if (s < 30) suivre(dt, false);
    else if (s < 45) {
      touche('KeyW', false); touche('ShiftLeft', false);
      const cible = vise ? Math.atan2(e.x - vise[0], e.z - vise[1]) : B.cam.lacet + dt * 0.3, a = Math.atan2(Math.sin(cible - B.cam.lacet), Math.cos(cible - B.cam.lacet));
      B.cam.lacet += a * Math.min(1, dt * 2);
      if (s > 37) { if (e.mode === 'jeu' && s < 42) { const r = B.renard; e.cap = Math.atan2(r.x - e.x, r.z - e.z); if ((tA -= dt) <= 0) { tA = 0.8; appuyer(); } } else if (e.mode === 'dialogue' && (tA -= dt) <= 0) { tA = 0.9; appuyer(); notes.parle = true; } }
    } else {
      if (e.mode === 'dialogue') { if ((tA -= dt) <= 0) { tA = 0.3; appuyer(); } }
      else if (!carte) { carte = s; document.querySelector('.mini-carte').click(); notes.carte = true; }
      else if (ouvert && s > carte + 2) document.querySelector('.fond-plan').click();
      else if (!ouvert && s > carte + 2) { if (sens > 0) { sens = -1; k = Math.min(k, pts.length - 1); } suivre(dt, true); }
    }
    dist += Math.hypot(e.x - px, e.z - pz); px = e.x; pz = e.z;
    if (s < duree) requestAnimationFrame(f); else { for (const c of [...bas]) touche(c, false); F.rendre = rendre; fin({ t, mode, dist, ratio: [...ratio], notes, ouvert: !document.querySelector('.fond-plan').hidden }); }
  };
  requestAnimationFrame(f); })"""
TEMOIN = "() => { const m = []; for (let k = 0; k < 9; k++) { const t = performance.now(); let x = 0; for (let i = 0; i < 4e6; i++) x += Math.sqrt(i) * 1e-9; m.push(performance.now() - t + x * 0); } return m.sort((a, b) => a - b)[4]; }"
PROFIL = '--profil' in ARGS
def longues(P, r):
    """--profil : les images de plus de 80 ms du trajet, et les fonctions qui les occupent (« (program) » seul : la carte graphique, une forme de lumière compilée)."""
    N = {n['id']: n for n in P['nodes']}; pere = {c: n['id'] for n in P['nodes'] for c in n.get('children', [])}; h, inst = P['startTime'], []
    for s, dt in zip(P['samples'], P['timeDeltas']): h += dt; inst.append(((h - P['startTime']) / 1000, s, dt / 1000))
    fin = 0
    for d, m in zip(r['t'], r['mode']):
        fin += d
        if d < 80 or fin < 500: continue
        C = {}
        for t0, s, dt in inst:
            if fin - d - 40 <= t0 <= fin + 120:
                noms, k = [], s
                while k in N and len(noms) < 6: f = N[k]['callFrame']; noms.append(f"{f['functionName'] or '·'}:{f['url'].split('/')[-1].split('?')[0]}:{f['lineNumber'] + 1}"); k = pere.get(k)
                C[' < '.join(noms)] = C.get(' < '.join(noms), 0) + dt
        repos = sum(v for q, v in C.items() if q.startswith('(idle')); C = {q: v for q, v in C.items() if not q.startswith('(idle')}
        print(f'   {d:.0f} ms à {fin / 1000:.1f} s, mode {m}, dont {repos:.0f} ms où le jeu n’avait rien à faire (il attendait l’écran ou la carte graphique)'); [print(f'      {v:6.1f}', q[:260]) for q, v in sorted(C.items(), key=lambda e: -e[1])[:6]]
AVANT = {}
if REF:
    git = lambda *q: subprocess.run(['git', '-C', str(DEPOT), *q], capture_output=True).stdout
    # (les fichiers changés depuis, tels qu'ils étaient ; un fichier né depuis n'est demandé par personne)
    for f in git('diff', '--name-only', REF, '--', 'site').decode().split():
        if f.endswith(('.js', '.css', '.html')): AVANT[f] = git('show', f'{REF}:{f}')
def servir(corps, genre): return lambda route: route.fulfill(body=corps, content_type=genre)
sortie = []
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in LIEUX:
        for qualite in QUALITES:
            for n in range(PASSES):
                ctx = nav.new_context(viewport={'width': 1536, 'height': 730}, device_scale_factor=1.25) if PC else nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
                p = ctx.new_page(); p.on('pageerror', lambda e: print('ERREUR page :', e))
                for f, corps in AVANT.items(): ctx.route('**/' + f[len('site/'):] + '*', servir(corps, {'js': 'application/javascript', 'css': 'text/css'}.get(f.split('.')[-1], 'text/html')))
                u = f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&qualite={qualite}' + (f'&{ESSAI}' if ESSAI and not REF else '')
                p.goto(u); p.evaluate("localStorage.clear(); localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')")
                cdp = ctx.new_cdp_session(p); cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU}); cdp.send('Performance.enable'); cdp.send('Network.enable')
                recu = [0]; cdp.on('Network.loadingFinished', lambda e: recu.__setitem__(0, recu[0] + e['encodedDataLength'])); cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
                p.goto(u); p.wait_for_function('window.__pret === true', timeout=120000); pret = p.evaluate('performance.now()') / 1000; octets = recu[0]
                for _ in range(80):
                    p.wait_for_timeout(150)
                    if p.evaluate("balade.etat.mode === 'jeu' && document.querySelector('.dialogue').hidden"): break
                    if not p.evaluate("document.querySelector('.dialogue').hidden"): p.locator('.bouton-a').dispatch_event('pointerdown')
                but, vise = BUTS.get(lieu, (None, None)); ch = p.evaluate(CHEMIN, but); p.wait_for_timeout(2000)
                M = lambda: {m['name']: m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
                w0 = p.evaluate(TEMOIN); m0 = M(); PROFIL and (cdp.send('Profiler.enable'), cdp.send('Profiler.setSamplingInterval', {'interval': 1000}), cdp.send('Profiler.start')); r = p.evaluate(ROULER, [ch, vise, DUREE]); PROFIL and longues(cdp.send('Profiler.stop')['profile'], r); m1 = M(); w1 = p.evaluate(TEMOIN)
                t = [x for x, m in zip(r['t'][5:], r['mode'][5:]) if m != 'carte']; tri = sorted(t); N = len(t)
                # (les périodes de 2 s : dans l'ordre, sans celles où la carte est ouverte)
                lentes, s, c = 0, 0, 0
                for x in t:
                    s += x; c += 1
                    if s >= 2000: lentes += c / (s / 1000) < 29; s = c = 0
                L = dict(lieu=lieu, version=REF or 'ici', essai=ESSAI, qualite=qualite, passe=n + 1, images=N, ips=round(1000 / statistics.median(t), 1), p95=round(tri[int(N * .95)], 1), pire=round(tri[-1], 1), sous29=lentes, pauses=sum(x > 100 for x in t),
                         processeur=round(1000 * (m1['TaskDuration'] - m0['TaskDuration']) / len(r['t']), 2), script=round(1000 * (m1['ScriptDuration'] - m0['ScriptDuration']) / len(r['t']), 2), pret=round(pret, 1), octets=round(octets / 1e6, 2),
                         memoire=[round(m0['JSHeapUsedSize'] / 1e6), round(m1['JSHeapUsedSize'] / 1e6)], finesse=[round(min(r['ratio']), 2), round(max(r['ratio']), 2)], palier=p.evaluate("localStorage.getItem('baladePalier')"), metres=round(r['dist']), notes=r['notes'], temoin=[round(w0, 1), round(w1, 1)])
                sortie.append(L); print(json.dumps(L, ensure_ascii=False), flush=True)
                ctx.close()
    nav.close()
if opt('--json'): open(opt('--json'), 'w', encoding='utf-8').write(json.dumps(sortie, ensure_ascii=False, indent=1))
