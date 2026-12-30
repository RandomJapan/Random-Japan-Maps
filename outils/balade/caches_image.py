"""
Ce qui est caché et qu'on ne dessine plus (site/balade/caches.js) : combien on y gagne, et est-ce que cela se voit ?

  python outils/balade/caches_image.py beppu tsubosaka …   [--secondes 40] [--retard 3] [--tourne] [--cadence 30] [--images DOSSIER] [--adresse http://localhost:8151/ici-essai]

Le robot du téléphone (parcours.py) marche et court pour de vrai, image par image. Une image sur trois est dessinée deux fois au même instant, avec et sans caches.js, et
comparée point par point : tout ce qui manque à la première se compte. --retard : de combien d'images les réponses de la carte graphique arrivent en plus (un téléphone est plus
lent à répondre que ce PC). Deux lieux à la fois au plus : au-delà, ce PC se fait attendre, et les mesures avec.
"""
import argparse, base64, concurrent.futures, pathlib, re, struct, zlib
from playwright.sync_api import sync_playwright

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument('lieux', nargs='+'); a.add_argument('--secondes', type=float, default=40); a.add_argument('--retard', type=int, default=3); a.add_argument('--cadence', default='30')
a.add_argument('--images'); a.add_argument('--tourne', action='store_true', help='le doigt fait tourner la caméra d’un coup, une seconde sur trois'); a.add_argument('--adresse', default='http://localhost:8151/ici-essai'); a.add_argument('--qualite', default='leger'); a.add_argument('--plus', default=''); a.add_argument('--regler', default='', help='LARGE=2,AUTRES=40 : d’autres réglages de caches.js et de carreaux.js, le temps de l’essai')
o = a.parse_args()
CHEMIN = re.search(r'CHEMIN = """(.*?)"""', (pathlib.Path(__file__).parent / 'parcours.py').read_text(encoding='utf-8'), re.S).group(1)
JS = """async ([S, RETARD, GARDER, TOURNE]) => {
  const B = balade, M = B.monde(), R = B.rendu, gl = R.getContext(), e = B.etat, pts = (CHEMIN)().pts, L = []; e.mode = 'jeu';
  const touche = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true }));
  // (les réponses en retard : l'image où la question a été posée, et combien il faut en attendre)
  let image = 0; const posee = new WeakMap(), fin = gl.endQuery.bind(gl), ouvrir = gl.beginQuery.bind(gl), lire = gl.getQueryParameter.bind(gl); let encours = null;
  gl.beginQuery = (c, q) => { encours = q; posee.set(q, image); ouvrir(c, q); };
  gl.getQueryParameter = (q, n) => (n === gl.QUERY_RESULT_AVAILABLE && image - posee.get(q) <= RETARD ? false : lire(q, n));
  const l = R.domElement.width, h = R.domElement.height, X = new Uint8Array(l * h * 4), Y = new Uint8Array(l * h * 4), W = new Uint8Array(l * h * 4), W2 = new Uint8Array(l * h * 4); let pire = 0;
  const apres = M.caches.apres.bind(M.caches), tri = () => R.info.render.triangles; let triangles = 0;
  let ombres = 0, appels = 0; const rendre = R.render; R.render = function (...q) { const r = rendre.apply(this, q); if (q[0] === B.scene) { triangles = tri() - ombres; if (!M.__sans) appels = R.info.render.calls; } return r; }; // (le compte de three.js comprend les ombres)
  const carte = R.shadowMap.render; R.shadowMap.render = function (...q) { const a = tri(); carte.apply(this, q); if (q[1] === B.scene) ombres = tri() - a; };
  M.caches.apres = () => {
    const avec = triangles, ombre = ombres, faite = R.shadowMap.autoUpdate; image++;
    const comparer = faite && image % 3 === 0 && L.length < 4000; if (comparer) gl.readPixels(0, 0, l, h, gl.RGBA, gl.UNSIGNED_BYTE, X);
    apres(); if (!comparer) return;
    M.__sans = true; M.finale.rendre(R, B.scene, B.camera); M.__sans = false;
    gl.readPixels(0, 0, l, h, gl.RGBA, gl.UNSIGNED_BYTE, Y);
    let n = 0; for (let i = 0; i < X.length; i += 4) if (Math.abs(X[i] - Y[i]) + Math.abs(X[i + 1] - Y[i + 1]) + Math.abs(X[i + 2] - Y[i + 2]) > 24) n++;
    const c = M.caches.compte; L.push([+e.x.toFixed(1), +e.z.toFixed(1), avec, ombre, triangles, n / (l * h) * 100, c.caches, c.demandes, c.suivis, image, ombres, appels]);
    if (GARDER && n > pire) { pire = n; W.set(X); W2.set(Y); }
  };
  let k = 0, court = false, bloque = 0, px = 0, pz = 0, d = performance.now(); const T0 = d; touche('keydown', 'KeyW');
  await new Promise((f) => { const u = () => { const t = performance.now(), dt = Math.min(0.1, (t - d) / 1000), s = (t - T0) / 1000; d = t;
    const boite = document.querySelector('.dialogue'), choix = document.querySelector('.dialogue-choix');
    if ((boite && !boite.hidden) || (choix && !choix.hidden)) { touche('keydown', 'Enter'); touche('keyup', 'Enter'); }
    else { while (k < pts.length - 1 && Math.hypot(pts[k][0] - e.x, pts[k][1] - e.z) < 1) k++; if (k >= pts.length - 1) k = 0;
      const [x, z] = pts[Math.min(pts.length - 1, k + 1)], v = Math.atan2(x - e.x, z - e.z) + Math.PI, q = Math.atan2(Math.sin(v - B.cam.lacet), Math.cos(v - B.cam.lacet)); if (TOURNE && s % 3 > 2) B.cam.lacet += dt * 2.6 * (Math.floor(s / 3) % 2 ? 1 : -1); else B.cam.lacet += q * Math.min(1, dt * 6);
      const veut = Math.floor(s / 6) % 2 === 1; if (veut !== court) { court = veut; touche(court ? 'keydown' : 'keyup', 'ShiftLeft'); }
      bloque = Math.hypot(e.x - px, e.z - pz) < 0.002 ? bloque + dt : 0; px = e.x; pz = e.z; if (bloque > 1.5) { k = Math.min(pts.length - 1, k + 2); [e.x, e.z] = pts[k]; bloque = 0; } }
    s < S ? requestAnimationFrame(u) : f(); }; requestAnimationFrame(u); });
  touche('keyup', 'KeyW'); touche('keyup', 'ShiftLeft'); const b64 = (q) => { let t = ''; for (let i = 0; i < q.length; i += 30000) t += String.fromCharCode(...q.subarray(i, i + 30000)); return btoa(t); };
  return { L, images: image, l, h, W: GARDER && pire ? b64(W) : null, W2: GARDER && pire ? b64(W2) : null };
}""".replace('CHEMIN', CHEMIN)

def png(l, h, b):
    lignes = b''.join(b'\0' + b[i:i + l * 4] for i in range((h - 1) * l * 4, -1, -l * 4))
    bloc = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + bloc(b'IHDR', struct.pack('>IIBBBBB', l, h, 8, 6, 0, 0, 0)) + bloc(b'IDAT', zlib.compress(lignes)) + bloc(b'IEND', b'')

def essayer(lieu):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        ctx = nav.new_context(viewport={'width': 412, 'height': 776}, device_scale_factor=1, is_mobile=True, has_touch=True); erreurs = []
        ctx.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeVue','1');localStorage.setItem('baladeYakushima','oui')")
        p = ctx.new_page(); p.on('pageerror', lambda e: erreurs.append(str(e))); p.set_default_timeout(90000)
        if o.regler:
            def regler(route):
                q = route.fetch(); t = q.text()
                for n, v in (c.split('=') for c in o.regler.split(',')): t = re.sub(rf'\b{n} = [\d.]+', f'{n} = {v}', t, count=1)
                route.fulfill(response=q, body=t)
            ctx.route(re.compile(r'/(caches|carreaux)\.js'), regler)
        p.goto(f'{o.adresse}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&graine=7&qualite={o.qualite}&cadence={o.cadence}{o.plus}')
        p.wait_for_function('window.__pret === true'); p.evaluate('async () => { await window.chantier?.tranquille; }'); p.wait_for_timeout(1500)
        r = p.evaluate(JS, [o.secondes, o.retard, bool(o.images), o.tourne]); nav.close()
    L = r['L']; m = lambda k: sum(q[k] for q in L) / len(L); D = sorted(q[5] for q in L); suite = pire = 0
    for q in L: suite = suite + 1 if q[5] > 0.3 else 0; pire = max(pire, suite)
    if o.images and r['W']:
        d = pathlib.Path(o.images); d.mkdir(parents=True, exist_ok=True)
        for n, k in (('avec', 'W'), ('sans', 'W2')): (d / f'{lieu}-pire-{n}.png').write_bytes(png(r['l'], r['h'], base64.b64decode(r[k])))
    moy = lambda K, k: sum(q[k] for q in K) / len(K) / 1000
    return (f"{lieu:12} {o.regler} {r['images'] / o.secondes:3.0f} i/s ; image {moy(L, 4):4.0f} k triangles → {moy(L, 2):4.0f} k (pire {max(q[4] for q in L) / 1000:.0f} → {max(q[2] for q in L) / 1000:.0f}) ; ombres {moy(L, 10):.0f} k → {moy(L, 3):.0f} k ; cachés {m(6):.0f} sur {L[0][8]}, demandes {m(7):.0f} par image ; {m(11):.0f} appels de dessin, ombres comprises"
            f" ; points différents : en moyenne {m(5):.3f} %, 95e {D[int(len(D) * .95)]:.2f} %, pire {D[-1]:.2f} % ; plus de 0,3 % : {100 * sum(d > .3 for d in D) / len(D):.1f} % des images, {pire * 3} de suite au plus" + (f' ; ERREURS {erreurs}' if erreurs else ''))

if __name__ == '__main__':
    with concurrent.futures.ProcessPoolExecutor(2) as ex:
        for q in ex.map(essayer, o.lieux): print(q, flush=True)
