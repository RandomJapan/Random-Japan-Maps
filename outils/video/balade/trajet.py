# -*- coding: utf-8 -*-
"""Un seul trajet de caméra à travers plusieurs lieux de la balade (vidéo d'annonce de la grande mise à jour, 2026-12-31).

    python outils/balade/serveur.py --port 8161                         (le site, à laisser ouvert)
    python outils/video/balade/trajet.py --essai [plans…]               une planche rapide de chaque plan, portes comprises
    python outils/video/balade/trajet.py --controle [plans…]            les chocs du chemin (l'atelier de travelling)
    python outils/video/balade/trajet.py --film [plans…] [--brouillon]  les images de chaque plan (videos/balade/trajet/images)
    python outils/video/balade/trajet.py --monte sortie.mp4 [--brouillon] [--jusqua 15]   les plans, assemblés

Les plans sont dans trajet_plans.py. Chacun dit ses clés (comme l'atelier : temps, œil, vers quoi, champ de haut en bas de
l'image), avec le temps compté depuis la coupe où il commence ; les clés d'avant 0 et d'après la fin donnent son élan.
Une PORTE (l'ouverture par où l'on sort : les coins d'un panneau, en mètres dans le lieu) laisse voir le lieu suivant avant de
la traverser : seulement quand on n'y voit que du ciel ou de la nuit. Une SORTIE (trajet_passages.py) fait le contraire : la matière du lieu
remplit l'image, puis s'écarte sur le suivant. L'image d'un plan à porte est dessinée deux fois, le panneau noir puis blanc : la différence dit, pixel par pixel, ce qui est
derrière lui (l'eau d'une cascade, un rideau, une lanterne restent devant), et le lieu suivant y est posé. Sans porte, on
coupe net : sur une matière qui remplit l'image, ou sur le même mouvement.
Une scène jouée (scene : du JavaScript, joué avant la première image ; temps : la vitesse du monde, pas celle de la caméra) : les attentes
du jeu suivent alors l'horloge du film (trajet.horloge), image par image."""
import os, sys, json, io, time, base64, types, math, shutil, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import cv2
from playwright.sync_api import sync_playwright

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[2]
sys.path.insert(0, str(ICI))
import travelling as T  # noqa: E402
import trajet_passages as Passages  # noqa: E402

# (le film : TRAJET=annee, renard ou train dans l'environnement ; ses plans sont alors dans annee_plans.py, ses images dans videos/balade/annee)
FILM = os.environ.get('TRAJET', 'trajet')
IMAGES = RACINE / 'videos' / 'balade' / FILM / 'images'
FPS = 60
PORT = 8161

JS = """async () => {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js');
  const B = window.balade, toile = B.rendu.domElement, petit = document.createElement('canvas'), g = petit.getContext('2d', { alpha: false }), second = document.createElement('canvas'), g2 = second.getContext('2d', { alpha: false });
  let panneau = null;
  const encre = new T.MeshBasicMaterial({ color: 0x000000, side: T.DoubleSide, toneMapped: false, fog: false });
  window.trajet = {
    // coins : le contour du panneau ; u (0 à 1) : ouvert de combien ; cote : d'où il s'ouvre
    porte(coins, u, cote) {
      if (!panneau) { panneau = new T.Mesh(new T.BufferGeometry(), encre); panneau.frustumCulled = false; panneau.castShadow = panneau.receiveShadow = false; panneau.name = 'porte-du-trajet'; B.scene.add(panneau); }
      panneau.visible = !!coins && u > 0;
      if (!panneau.visible) return;
      const v = coins.map((c) => new T.Vector3(...c)), bas = v[0], x = v[1].clone().sub(v[0]), y = v.at(-1).clone().sub(v[0]), pts = [];
      const lx = x.length(), ly = y.length(); x.normalize(); y.normalize();
      // (les coins : bas gauche, bas droite, … , haut gauche ; l'ouverture coupe le contour entre deux montants)
      const loc = v.map((p) => { const d = p.clone().sub(bas); return [d.dot(x), d.dot(y)]; });
      const L = Math.min(...loc.map((p) => p[0])), R = Math.max(...loc.map((p) => p[0])), c = (L + R) / 2, m = (R - L) / 2;
      const a = cote === 'gauche' ? L : cote === 'droite' ? R - 2 * m * u : c - m * u, b = cote === 'gauche' ? L + 2 * m * u : cote === 'droite' ? R : c + m * u;
      let poly = loc;
      const couper = (P, dedans, k) => { const r = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], dp = dedans(p[0]), dq = dedans(q[0]); if (dp) r.push(p); if (dp !== dq) { const f = (k - p[0]) / (q[0] - p[0]); r.push([k, p[1] + (q[1] - p[1]) * f]); } }); return r; };
      if (u < 1) { poly = couper(poly, (s) => s >= a, a); poly = couper(poly, (s) => s <= b, b); }
      for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) { const q = bas.clone().addScaledVector(x, poly[k][0]).addScaledVector(y, poly[k][1]); pts.push(q.x, q.y, q.z); }
      panneau.geometry.dispose(); panneau.geometry = new T.BufferGeometry(); panneau.geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    },
    image(q, dt, blanc, l, h, qualite) {
      encre.color.set(blanc ? 0x808080 : 0x000000); // (un gris : blanc, la nuit, il aurait fait briller ce qui l'entoure)
      const [de, vers, champ] = window.studioV3.pose(q), M = B.monde();
      M.cadre = { de: new T.Vector3(...de), vers: new T.Vector3(...vers), champ, entier: true };
      B.jeu.cacherVoyageur(!window.__sujet);
      window.__pas(dt, []); this.tic(dt);
      petit.width = l; petit.height = h; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(toile, 0, 0, l, h);
      return petit.toDataURL('image/jpeg', qualite).split(',')[1];
    },
    // une image et son flou de mouvement : n poses pendant la moitié du temps de l'image, moyennées (l'obturateur d'une vraie caméra) ;
    // rend l'image, et la même avec le panneau gris s'il y a une porte
    floue(q, dt, n, porte, l, h, qualite, vite, temps = 1) {
      const M = B.monde(), T1 = [petit, second], G = [g, g2];
      for (const c of T1) { if (c.width !== l || c.height !== h) { c.width = l; c.height = h; } }
      const somme = porte ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const [de, vers, champ] = window.studioV3.pose(q + (i / n) * dt * 0.5 * vite);
        M.cadre = { de: new T.Vector3(...de), vers: new T.Vector3(...vers), champ, entier: true };
        B.jeu.cacherVoyageur(!window.__sujet);
        for (let k = 0; k < somme; k++) {
          encre.color.set(k ? 0x808080 : 0x000000);
          window.__pas(k ? 0 : temps * (i ? (dt * 0.5) / n : dt * (0.5 + 0.5 / n)), []);
          G[k].imageSmoothingEnabled = true; G[k].imageSmoothingQuality = 'high'; G[k].globalAlpha = 1 / (i + 1); G[k].drawImage(toile, 0, 0, l, h);
        }
      }
      this.tic(dt * temps);
      return T1.slice(0, somme).map((c) => c.toDataURL('image/jpeg', qualite).split(',')[1]);
    },
    // une horloge à nous pour les attentes du jeu (setTimeout) : elle avance avec les images, pas avec la montre
    horloge() {
      if (this.attentes) return; this.attentes = []; this.heure = 0; this.vrai = window.setTimeout.bind(window); let n = 1e6;
      window.setTimeout = (f, ms = 0, ...a) => { this.attentes.push({ id: ++n, t: this.heure + ms / 1000, f: () => f(...a) }); return n; };
      const oter = window.clearTimeout.bind(window); window.clearTimeout = (id) => { this.attentes = this.attentes.filter((q) => q.id !== id); oter(id); };
    },
    tic(dt) { if (!this.attentes) return; this.heure += dt; for (const q of this.attentes.filter((x) => x.t <= this.heure)) { this.attentes = this.attentes.filter((x) => x !== q); q.f(); } },
    /** Le jeu avance de n pas sans être filmé ; chaque(i) : ce qu'on fait à chaque pas (vrai : on s'arrête). */
    async avancer(n, dt, chaque) { const v = this.vrai || window.setTimeout.bind(window); for (let i = 0; i < n; i++) { window.__pas(dt, []); this.tic(dt); await new Promise((r) => (i % 8 ? queueMicrotask(r) : v(r, 0))); if (chaque?.(i)) return i; } return n; },
    hauteurs(P) { const m = B.monde().lieu.monde; return P.map(([x, z]) => +m.hauteur(x, z, 999).toFixed(2)); },
  };
  return [toile.width, toile.height];
}"""


def plans():
    return __import__(f'{FILM}_plans').PLANS


def contenu(p):
    """Le plan au format de l'atelier (temps depuis 0) ; rend aussi le décalage."""
    t0 = p['cles'][0][0]
    cles = [[round(t - t0, 4), list(map(float, o)), list(map(float, v)), float(p.get('champ', 85) if len(r) == 0 else r[0])] for t, o, v, *r in p['cles']]
    # (les chocs voulus : l'élan jamais montré, et le passage de la porte ; tout le reste doit être libre)
    vu = max(0, p['de'] - p.get('avant', 0) - p.get('origine', p['de']) - t0); sort = p['a'] - p.get('origine', p['de']) - t0
    c = dict(version=2, lieu=p['lieu'], sujet=False, allure='cles', cible=None, voulus=[[0, round(vu, 3)], [round(sort - (0.14 if p.get('porte') or p.get('couvre') else p['sortie'].get('avance', 6) / 60 + 0.12 if p.get('sortie') else 0), 3), cles[-1][0]]], conditions={**T.CONDITIONS, **p.get('conditions', {})}, cles=cles, portrait=cles)
    return c, t0


def ouvrir(pw, p, l, h, facteur, sonde=False):
    b = pw.chromium.launch(channel='msedge', headless=True, args=['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'])
    pg = b.new_page(viewport=dict(width=l, height=h), device_scale_factor=facteur)
    pg.on('pageerror', lambda e: print(p['nom'], 'erreur page :', e, flush=True))
    pg.on('console', lambda m: print(p['nom'], ':', m.text, flush=True) if m.text.startswith('technique') else None)
    if p.get('avant_page'): pg.add_init_script(p['avant_page'])
    # (le feu d'artifice : M.feux.poser(x, y, z, sorte), une gerbe où et quand on veut, de la couleur __teinte)
    if p.get('feux'): pg.route('**/feux.js*', lambda q: q.fulfill(content_type='text/javascript; charset=utf-8', body=(RACINE / 'site/balade/feux.js').read_text(encoding='utf-8').replace('actif: () =>', 'poser: eclater, actif: () =>', 1).replace('const c = hasard(COULEURS)', 'const c = COULEURS[globalThis.__teinte] ?? hasard(COULEURS)', 1)))
    c, t0 = contenu(p)
    a = types.SimpleNamespace(lieu=p['lieu'], contenu=c, editeur=False, conditions=c['conditions'], port=PORT, rayon=0.25, plan=p['nom'])
    inj, gene = T.injection, T.dire_gene
    if not sonde: T.injection = lambda: inj().replace('gene: controle()', 'gene: []'); T.dire_gene = lambda g: None
    try: T.ouvrir(pg, a)
    finally: T.injection, T.dire_gene = inj, gene
    taille = pg.evaluate(JS)
    if p.get('scene') and not sonde: pg.evaluate(p['scene'], (p['de'] - bornes(p)[0] / FPS))
    return b, pg, t0, taille


def lire(d): return cv2.imdecode(np.frombuffer(base64.b64decode(d), np.uint8), cv2.IMREAD_COLOR)


def bornes(p):
    """Les images du film, comptées dans la vidéo : [première filmée (élan compris), coupe d'entrée, coupe de sortie)."""
    de, a = round(p['de'] * FPS), round(p['a'] * FPS)
    return de - round(p.get('avant', 0) * FPS), de, a


def ouverture(p, t):
    """De combien la porte est ouverte au temps t (depuis la coupe d'entrée)."""
    q = p.get('porte')
    if not q: return 0.0
    ouvre = (p['a'] - p['de']) + q['ouvre'] if q['ouvre'] < 0 else q['ouvre']
    g = q.get('glisse', 0)
    if t < ouvre: return 0.0
    if not g: return 1.0
    x = min(1.0, (t - ouvre + 1 / FPS) / g)
    return 1 - (1 - x) ** 2


def filmer(p, brouillon=False, pas=1):
    l, h, facteur = (540, 960, 1) if brouillon else (1080, 1920, p.get('facteur', 1.5))
    d = IMAGES.parent / 'images-brouillon' / p['nom'] if brouillon else IMAGES / p['nom']
    shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
    f0, de, a = bornes(p); debut = time.time()
    if p.get('sortie'): a = Passages.fenetre(p)[0]  # (ensuite, c'est sa dernière image qui s'écarte)
    if p.get('prise'):  # (une prise de la carte, déjà filmée : trajet_carte.py)
        ff = shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
        subprocess.run([ff, '-v', 'error', '-y', '-i', str(IMAGES.parents[1] / 'public/rushes' / p['prise']), '-vf', 'scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=pc,format=yuvj444p', '-frames:v', str(a - f0), '-q:v', '1', '-start_number', str(f0), str(d / '%05d.jpg')], check=True)
        print(f"{p['nom']} : images {f0} à {a}, de {p['prise']}", flush=True); return
    with sync_playwright() as pw:
        b, pg, t0, taille = ouvrir(pw, p, l, h, facteur)
        orig = p.get('origine', p['de'])
        # (la vie du lieu prend son allure avant la première image : pétales, vapeur, neige)
        if not p.get('scene'): pg.evaluate('(q) => { for (let i = 0; i < 90; i++) trajet.image(q, 1 / 30, false, 16, 16, 0.3); }', max(0, f0 / FPS - orig - t0))
        for f in range(f0, a, pas):
            t = f / FPS - orig; u = ouverture(p, f / FPS - p['de'])
            q = p.get('porte')
            pg.evaluate('([c, u, k]) => trajet.porte(c, u, k)', [q['coins'] if q else None, u, (q or {}).get('cote', 'centre')])
            im = pg.evaluate('(a) => trajet.floue(...a)', [t - t0, pas / FPS, 1 if brouillon else p.get('poses', 8), u > 0, l, h, 0.975, 1 / pas, p.get('temps', 1)])
            for x, s in zip(im, ('', '-b')): (d / f'{f:05d}{s}.jpg').write_bytes(base64.b64decode(x))
        b.close()
    print(f"{p['nom']} : images {f0} à {a} ({taille[0]} × {taille[1]}), {time.time() - debut:.0f} s", flush=True)


def ouvre_image(d, f, pas=1):
    n = d / f'{f:05d}.jpg'
    if not n.exists() and pas == 1: n = d / f'{f - 1:05d}.jpg'  # (un brouillon filmé une image sur deux)
    return cv2.imread(str(n)) if n.exists() else None


def composer(P, f, base):
    """L'image f de la vidéo : le plan en cours, le suivant derrière sa porte, ou le passage de l'un à l'autre."""
    i = next((k for k, p in enumerate(P) if bornes(p)[1] <= f < bornes(p)[2]), None)
    if i is None: return None
    def image(k, g):
        A = ouvre_image(base / P[k]['nom'], g)
        if A is None: raise SystemExit(f"Image {g} absente ({P[k]['nom']}).")
        return A
    def rendre(k):
        p = P[k]; A = image(k, f); d = base / p['nom']
        nb = d / f'{f:05d}-b.jpg'
        if not nb.exists(): nb = d / f'{f - 1:05d}-b.jpg'
        if nb.exists() and k + 1 < len(P) and bornes(P[k + 1])[0] <= f:
            W = cv2.imread(str(nb)); N = rendre(k + 1).astype(np.float32); A = A.astype(np.float32)
            m = (W.astype(np.float32) - A).max(axis=2, keepdims=True) / 128.0
            m = np.clip((m - 0.05) / 0.9, 0, 1)
            return np.clip(A + m * N, 0, 255).astype(np.uint8)
        if p.get('gamma'): A = cv2.LUT(np.asarray(A, np.uint8), np.clip((np.arange(256) / 255) ** p['gamma'] * 255, 0, 255).astype(np.uint8))  # (un lieu trop sombre, éclairci)
        return A
    for k in (i, i - 1):
        F = Passages.fenetre(P[k]) if 0 <= k < len(P) - 1 else None
        if F and F[0] <= f < F[1]: return Passages.passer(P[k], image(k, F[0] - 1), f, rendre(k + 1))
        if F and F[0] - Passages.montee(P[k]) <= f < F[0]: return Passages.couvrir(P[k], rendre(k), f)
    return rendre(i)


def monter(P, sortie, brouillon, jusqua):
    base = IMAGES.parent / 'images-brouillon' if brouillon else IMAGES
    P = [p for p in P if (base / p['nom']).exists()]
    l, h, pas = (540, 960, 2) if brouillon else (1080, 1920, 1)
    fin = min(bornes(P[-1])[2], round(jusqua * FPS)); f0 = bornes(P[0])[1]
    ff = shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
    e = subprocess.Popen([ff, '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{l}x{h}', '-r', str(FPS // pas), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                          '-c:v', 'libx264', '-preset', 'medium', '-crf', '20' if brouillon else '12', '-g', '15', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', str(sortie)], stdin=subprocess.PIPE)
    with ThreadPoolExecutor(8) as ex:
        L = list(range(f0, fin, pas))
        for k in range(0, len(L), 64):
            for im in ex.map(lambda f: composer(P, f, base), L[k:k + 64]): e.stdin.write(im.tobytes())
    e.stdin.close(); e.wait(); print(f'{sortie} : {len(L)} images', flush=True)


def essai(p, dossier, n=9):
    """Une bande de n images du plan (petites), la porte en jaune : cadrage, chemin et ouverture d'un coup d'œil."""
    from PIL import Image, ImageDraw
    with sync_playwright() as pw:
        b, pg, t0, _ = ouvrir(pw, p, 270, 480, 1)
        f0, de, a = bornes(p); orig = p.get('origine', p['de']); bande = Image.new('RGB', (n * 200, 356))
        temps = [f0 / FPS + (a - 1 - f0) / FPS * i / (n - 1) for i in range(n)]
        for i, tt in enumerate(temps):
            t = tt - orig; q = p.get('porte'); u = ouverture(p, tt - p['de'])
            pg.evaluate('([c, u, k]) => trajet.porte(c, u, k)', [q['coins'] if q else None, u, (q or {}).get('cote', 'centre')])
            if p.get('scene') and i and not p.get('sans_cles'): pg.evaluate('([n, dt]) => trajet.avancer(n, dt)', [max(1, round((temps[1] - temps[0]) * 60)), p.get('temps', 1) / 60])
            A = lire(pg.evaluate('(a) => trajet.image(...a)', [t - t0, 1 / 30 if i else 0, False, 200, 356, 0.93])).astype(np.float32)
            if u > 0:
                W = lire(pg.evaluate('(a) => trajet.image(...a)', [t - t0, 0, True, 200, 356, 0.93])).astype(np.float32)
                m = np.clip(((W - A).max(axis=2, keepdims=True) / 128 - 0.05) / 0.9, 0, 1); A = A + m * np.array([40, 210, 255], np.float32)
            im = Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)[:, :, ::-1]); ImageDraw.Draw(im).text((4, 3), f"{p['nom'] if not i else ''} {tt - p['de']:.2f}", fill='#ffe000', stroke_width=2, stroke_fill='#000')
            bande.paste(im, (i * 200, 0))
        b.close()
    bande.save(Path(dossier) / f"essai-{p['nom']}.jpg", quality=88)


def main():
    a = sys.argv[1:]; opt = lambda n, d=None: a[a.index(n) + 1] if n in a else d
    P = plans(); noms = [x for x in a if x in {p['nom'] for p in P}]
    Q = [p for p in P if not noms or p['nom'] in noms]
    if '--film' not in a and '--un-film' not in a: Q = [p for p in Q if not p.get('prise')]
    if '--essai' in a:
        d = Path(opt('--dossier', str(IMAGES.parent / 'essais'))); d.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(5) as ex: list(ex.map(lambda p: subprocess.run([sys.executable, '-X', 'utf8', __file__, '--un-essai', p['nom'], '--dossier', str(d)]), Q))
    elif '--un-essai' in a: essai(Q[0], opt('--dossier'))
    elif '--controle' in a:
        with ThreadPoolExecutor(5) as ex: list(ex.map(lambda p: print(p['nom'], '|', subprocess.run([sys.executable, '-X', 'utf8', __file__, '--un-controle', p['nom']], capture_output=True, text=True, encoding='utf-8').stdout, flush=True), Q))
    elif '--un-controle' in a:
        with sync_playwright() as pw: ouvrir(pw, Q[0], 405, 720, 1, sonde=True)[0].close()
    elif '--film' in a:
        n = int(opt('--ensemble', 4)); plus = ['--brouillon'] if '--brouillon' in a else []
        with ThreadPoolExecutor(n) as ex: list(ex.map(lambda p: subprocess.run([sys.executable, '-X', 'utf8', __file__, '--un-film', p['nom'], *plus]), Q))
    elif '--un-film' in a: filmer(Q[0], '--brouillon' in a, 2 if '--brouillon' in a else 1)
    elif '--monte' in a: monter(P, opt('--monte'), '--brouillon' in a, float(opt('--jusqua', 999)))
    elif '--atelier' in a:
        d = ICI / 'travellings' / 'trajet'; d.mkdir(exist_ok=True)
        for p in Q: (d / f"{p['nom']}.json").write_text(json.dumps(contenu(p)[0], ensure_ascii=False, indent=1), encoding='utf-8')
    else: print(__doc__)


if __name__ == '__main__': main()
