# -*- coding: utf-8 -*-
"""Les ombres qui scintillent, comme on joue vraiment sur un téléphone : l'heure passe (le soleil bouge), la vraie caméra de promenade, la carte des ombres d'un écran tactile.
    python -X utf8 outils/balade/ombres_vivantes.py --port 8142 "nom=lieu:x,z,cap[@heure]" … [--gestes immobile,tourne,marche] [--images 40] [--remplace balade.js=CHEMIN] [--site COPIE] [--dossier D]
Né le 2026-12-27 (le propriétaire, sur son téléphone : « Les ombres scintillent »). gresille.py ne le voyait pas : heure figée, plan cadré, écran d'ordinateur (une carte deux fois plus fine).
Pendant que le voyageur marche ou tourne, un œil fixe regarde le décor avec la carte des ombres que la promenade vient de calculer : tout ce qui y change d'une image à la suivante
vient des ombres : la même image sans ombre est retirée. Le premier nombre : les allers-retours clair-sombre, pour mille pixels et par seconde (le scintillement) ;
entre parenthèses, tout ce qui change, en % de l'image (avec les ombres qui avancent, elles, pour de bon), et la pire image (un saut). --essais : la même mesure sans le vent, le soleil arrêté (arrete), une carte bien plus fine (fine : ce que les ombres bougent vraiment), pour trouver la cause.
--site : une copie figée du dossier site/, quand quelqu'un d'autre y travaille pendant la mesure."""
import sys, base64, mimetypes
from urllib.parse import urlparse, unquote
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]
def opt(n, d=None):
    if n not in A: return d
    i = A.index(n); v = A[i + 1]; del A[i:i + 2]; return v
REMPLACE = {}
while '--remplace' in A: k, v = opt('--remplace').split('='); REMPLACE[k] = Path(v).read_text(encoding='utf-8')
SITE = opt('--site')
PORT, GESTES, NB, D, PAGES, QUALITE, PLUS, ESSAIS = opt('--port', '8123'), opt('--gestes', 'immobile,tourne,marche').split(','), int(opt('--images', '90')), opt('--dossier'), int(opt('--pages', '4')), opt('--qualite', 'eleve'), opt('--plus', ''), opt('--essais', '').split(',')
JS = """async ([x, z, cap, geste, NB, CHALEUR]) => {
  const M = balade.monde(), R = balade.rendu, C = R.domElement, S = M.soleil.shadow, e = balade.etat, T = document.createElement('canvas'), l = T.width = C.width, h = T.height = C.height, g = T.getContext('2d', { willReadFrequently: true });
  const lire = () => { g.drawImage(C, 0, 0, l, h); return g.getImageData(0, 0, l, h).data; }, q = M.mats.coupe;
  balade.jeu.placer(x, z, cap); balade.jeu.cameraDerriere(0); for (let i = 0; i < 40; i++) __pas(1 / 60);
  // l'œil fixe : la caméra du départ. Il regarde le décor avec la carte des ombres que la promenade vient de calculer ; le voyageur et son compagnon n'y sont pas
  const oeil = balade.camera.clone(), avec = M.soleil.castShadow; balade.jeu.cacherVoyageur(true);
  let img = null; const temoin = () => { const o = q.oeil.value.clone(), c = q.cible.value.clone(); q.oeil.value.set(0, -1e4, 0); q.cible.value.set(0, -1e4, 0); R.shadowMap.autoUpdate = false; M.finale.rendre(R, balade.scene, oeil); const a = lire(); S.intensity = 0; R.shadowMap.autoUpdate = false; M.finale.rendre(R, balade.scene, oeil); S.intensity = 1; R.shadowMap.autoUpdate = true; const b = lire(), d = new Int16Array(l * h); for (let i = 0; i < l * h; i++) d[i] = Math.round((a[i * 4] + a[i * 4 + 1] + a[i * 4 + 2] - b[i * 4] - b[i * 4 + 1] - b[i * 4 + 2]) / 3); q.oeil.value.copy(o); q.cible.value.copy(c); img = a; return d; };
  const compte = new Uint8Array(l * h); const haut = new Int16Array(l * h).fill(-999), bas = new Int16Array(l * h).fill(999), sens = new Int8Array(l * h); let total = 0, clins = 0, pire = 0, A = null;
  for (let k = 0; k < NB; k++) {
    if (geste === 'tourne') balade.cam.lacet += 0.02;
    if (geste === 'marche') { const v = k < NB / 2 ? 0.045 : -0.045; e.x += Math.sin(e.cap) * v; e.z += Math.cos(e.cap) * v; e.y = M.lieu.monde.hauteur(e.x, e.z, e.y + 0.4); }
    __pas(1 / 60); const n = temoin(), avantTotal = total;
    // (les allers-retours : l'ombre d'un pixel monte puis redescend d'au moins 8 sur 255, ou l'inverse ; une ombre qui passe, elle, ne va que dans un sens)
    for (let i = 0; i < l * h; i++) { const v = n[i]; if (A && Math.abs(v - A[i]) > 5) total++;
      if (v > haut[i]) haut[i] = v; if (v < bas[i]) bas[i] = v;
      if (sens[i] <= 0 && v - bas[i] > 8) { if (sens[i] < 0) { clins++; if (compte[i] < 255) compte[i]++; } sens[i] = 1; haut[i] = v; } else if (sens[i] >= 0 && haut[i] - v > 8) { if (sens[i] > 0) { clins++; if (compte[i] < 255) compte[i]++; } sens[i] = -1; bas[i] = v; } }
    A = n; pire = Math.max(pire, total - avantTotal);
  }
  let carte = null; if (CHALEUR) { const im = new ImageData(new Uint8ClampedArray(img), l, h); for (let i = 0; i < l * h; i++) { for (let c = 0; c < 3; c++) im.data[i * 4 + c] *= 0.5; if (compte[i]) im.data[i * 4] = Math.min(255, 120 + compte[i] * 40); } g.putImageData(im, 0, 0); carte = T.toDataURL('image/png').split(',')[1]; }
  return { pire: (100 * pire) / (l * h), pc: (100 * total) / (l * h * (NB - 1)), clins: (1000 * clins * 60) / (l * h * NB), l, h, n0: S.mapSize.x, portee: S.camera.right, carte };
}"""
def copie(rt, rq):
    f = Path(SITE) / unquote(urlparse(rq.url).path).lstrip('/'); f = f / 'index.html' if f.is_dir() else f
    if f.is_file(): rt.fulfill(body=f.read_bytes(), content_type='text/javascript; charset=utf-8' if f.suffix in ('.js', '.mjs') else mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    else: rt.fulfill(status=404, body='')
def une(a):
    try: return mesurer(a)
    except Exception as e: return None, [f'{a[0]} : {str(e)[:160]}']
def mesurer(a):
    vue, geste, essai = a; nom, r = vue.split('=', 1); lieu, c = r.split(':'); c, _, heure = c.partition('@'); x, z, cap = [float(v) for v in c.split(',')]
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        ctx = nav.new_context(viewport={'width': 384, 'height': 735}, device_scale_factor=3, is_mobile=True, has_touch=True); p = ctx.new_page(); err = []
        p.on('pageerror', lambda e: err.append(str(e)[:200])); p.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui')")
        if SITE: p.route(f'http://localhost:{PORT}/**', copie)
        for k, v in REMPLACE.items(): p.route(f'**/{k}*', lambda rt, rq, v=v: rt.fulfill(body=v, content_type='text/javascript; charset=utf-8'))
        p.goto(f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&demo&style=doux&qualite={QUALITE}&heure={heure or 9}&meteo=clair&graine=7&rencontre=non{PLUS}{dict([("", ""), ("sansvent", ""), ("fine", ""), ("arrete", "&gele=oui"), ("calme", "&gele=oui")])[essai]}'); p.wait_for_function('window.__pret===true', timeout=90000)
        if essai in ('sansvent', 'calme'): p.evaluate("() => Object.defineProperty(balade.monde().mats.vent.ventForce, 'value', { get: () => 0, set() {} })")
        if essai == 'fine': p.evaluate('() => { const o = balade.monde().soleil.shadow; o.mapSize.setScalar(4096); o.map?.dispose(); o.map = null; }')
        r = p.evaluate(JS, [x, z, cap, geste, NB, bool(D)]); nav.close()
        if r['carte']: Path(D).mkdir(parents=True, exist_ok=True); (Path(D) / f'{nom}-{geste}{"-" + essai if essai else ""}.png').write_bytes(base64.b64decode(r['carte']))
        return r, err
if __name__ == '__main__':
    J = [(v, g, q) for v in A for g in GESTES for q in ESSAIS]
    with ThreadPoolExecutor(PAGES) as ex: R = list(ex.map(une, J))
    for v in A:
        for g in GESTES:
            L = [(q, R[J.index((v, g, q))]) for q in ESSAIS]; r = L[0][1][0]
            if not all(a for _, (a, _) in L): print(f"{v.split('=')[0]:9} {g:9} PAS MESURÉ {[e for _, (_, e) in L if e]}", flush=True); continue
            print(f"{v.split('=')[0]:9} {g:9} " + ' | '.join(f"{q or 'tel quel'} {a['clins']:.2f} ({a['pc']:.3f}, pire {a['pire']:.1f})" for q, (a, _) in L) + f"   (image {r['l']}×{r['h']}, carte {r['n0']}, portée {r['portee']}) {[e for _, (_, e) in L if e] or ''}", flush=True)
