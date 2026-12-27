# -*- coding: utf-8 -*-
"""Ce que le jeu cache pour aller plus vite (o.dedans : dessiné seulement la caméra dans une boîte) se voit-il d'un endroit où l'on marche ?
    python outils/balade/caches.py DOSSIER --lieux yakushima,udo [--port 8142] [--points 90] [--caps 6] [--seuil 0.15]
Né le 2026-12-27 : au port de Yakushima, des bâtiments, des bateaux et des arbres avaient disparu (le propriétaire, sur son téléphone), et aucun contrôle ne le voyait.
De chaque endroit (répartis sur tout ce qu'on atteint à pied), dans chaque direction, la même image deux fois : comme en jeu, puis tout dessiné. Les pixels qui changent sont
ce qui manque. Écrit les pires vues (à gauche en jeu, à droite tout dessiné) et nomme les décors en cause (leur boîte). Au-dessous du seuil (en % de l'image) : rien à voir."""
import sys, base64
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
D = Path(A[0]); D.mkdir(parents=True, exist_ok=True)
PORT, POINTS, CAPS, SEUIL = opt('--port', '8123'), int(opt('--points', '90')), int(opt('--caps', '6')), float(opt('--seuil', '0.15'))
PARTS = int(opt('--pages', '3'))
JS = """async ({ N, CAPS, part, PARTS }) => {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js');
  const M = balade.monde(), W = M.lieu.monde, R = balade.rendu, s = balade.scene, e = balade.etat, P = 1.0, vus = new Map(), L = [];
  // tout ce qu'on atteint à pied, tous les mètres, depuis le départ, l'arrivée et chaque action
  const D = [[M.lieu.depart.x, M.lieu.depart.z], ...M.lieu.interactions.filter((i) => Number.isFinite(i.x)).map((i) => [i.x, i.z, i.y])];
  for (const [x0, z0, y0] of D) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i0 = Math.round(x0 / P) + a, j0 = Math.round(z0 / P) + b, h0 = W.hauteur(i0 * P, j0 * P, y0 == null ? undefined : y0 + 0.6);
    if (vus.has(i0 + ',' + j0) || !W.libre(i0 * P, j0 * P, h0, [])) continue;
    const F = [[i0, j0, h0]]; vus.set(i0 + ',' + j0, h0);
    while (F.length) { const [i, j, y] = F.pop(); L.push([i * P, j * P, y]);
      for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + c) + ',' + (j + d); if (vus.has(k) || !W.libre((i + c) * P, (j + d) * P, y, [], [i * P, j * P])) continue; const h = W.hauteur((i + c) * P, (j + d) * P, y); vus.set(k, h); F.push([i + c, j + d, h]); } }
  }
  // des endroits bien répartis : le plus loin de ceux déjà pris, à chaque fois
  const Q = [L[0]], loin = L.map((p) => Math.hypot(p[0] - L[0][0], p[1] - L[0][1]));
  while (Q.length < Math.min(N, L.length)) { let k = 0; for (let i = 1; i < L.length; i++) if (loin[i] > loin[k]) k = i; Q.push(L[k]); for (let i = 0; i < L.length; i++) loin[i] = Math.min(loin[i], Math.hypot(L[i][0] - L[k][0], L[i][1] - L[k][1])); }
  const w = 234, h = 507, cible = new T.WebGLRenderTarget(w, h), lire = () => { const B = new Uint8Array(w * h * 4); R.readRenderTargetPixels(cible, 0, 0, w, h, B); return B; };
  const peindre = () => { const a = R.getRenderTarget(); R.setRenderTarget(cible); R.clear(); R.render(s, balade.camera); R.setRenderTarget(a); return lire(); };
  const ecart = (A, B) => { let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 36) n++; return (100 * n) / (w * h); };
  const texte = (B) => { let t = ''; for (let i = 0; i < B.length; i += 32768) t += String.fromCharCode(...B.subarray(i, i + 32768)); return btoa(t); };
  const V = [], images = [];
  for (let q = part; q < Q.length; q += PARTS) for (let k = 0; k < CAPS; k++) {
    const [x, z, y] = Q[q], cap = (k * 2 * Math.PI) / CAPS + 0.2;
    e.x = x; e.z = z; e.y = y; e.vx = e.vz = 0; e.cap = cap; balade.cam.lacet = cap + Math.PI; balade.camera.userData.place = false; balade.renard.x = x + 1; balade.renard.z = z;
    for (let i = 0; i < 6; i++) __pas(1 / 30);
    const cam = balade.camera, tr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const C = M.decorsDedans.filter(([m, , b]) => !m.visible && tr.intersectsBox(b));
    if (!C.length) { V.push([x, z, cap, 0]); continue; }
    const a = peindre(); for (const [m] of C) m.visible = true; const b = peindre(), pc = ecart(a, b); for (const [m] of C) m.visible = false;
    const v = [+x.toFixed(1), +z.toFixed(1), +cap.toFixed(2), +pc.toFixed(2)];
    if (pc > 0.05) { v.push(C.map(([m, d, bo]) => { m.visible = true; const p = ecart(a, peindre()); m.visible = false; return [+p.toFixed(2), [bo.min.x, bo.max.x, bo.min.z, bo.max.z].map(Math.round), d.map((u) => (Math.abs(u) > 1e8 ? null : u))]; }).filter((u) => u[0] > 0.02).sort((u, t) => t[0] - u[0]).slice(0, 4)); images.push([pc, V.length, texte(a), texte(b)]); images.sort((u, t) => t[0] - u[0]); images.length = Math.min(images.length, 4); }
    V.push(v);
  }
  return { cases: L.length, V, images: images.map(([pc, i, a, b]) => [V[i], a, b]), w, h, boites: M.decorsDedans.filter((q) => q[1]).length };
}"""
def page(a):
    lieu, part = a
    with sync_playwright() as pw:
        n = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        c = n.new_context(viewport={'width': 360, 'height': 780}, is_mobile=True, has_touch=True); p = c.new_page(); err = []
        p.on('pageerror', lambda e: err.append(str(e)[:200])); p.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui')")
        p.goto(f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&demo&chantier=oui&style=doux&qualite=eleve&heure=11&meteo=clair&graine=7&saison=ete&vent=0&rencontre=non&gele=oui')
        p.wait_for_function('window.__pret===true', timeout=90000)
        r = p.evaluate(JS, {'N': POINTS, 'CAPS': CAPS, 'part': part, 'PARTS': PARTS}); n.close(); return r, err
def main():
    for lieu in opt('--lieux').split(','):
        with ThreadPoolExecutor(PARTS) as ex: R = list(ex.map(page, [(lieu, k) for k in range(PARTS)]))
        V = [v for r, _ in R for v in r['V']]; I = sorted([i for r, _ in R for i in r['images']], key=lambda i: -i[0][3])[:6]; w, h = R[0][0]['w'], R[0][0]['h']
        pires = sorted([v for v in V if v[3] > SEUIL], key=lambda v: -v[3])
        print(f"{'NON' if pires else 'ok '} {lieu:12} {R[0][0]['boites']} décors cachés selon l'endroit ; {len(V)} vues ({R[0][0]['cases']} cases à pied) : {len(pires)} où il manque quelque chose (au plus {max(v[3] for v in V):.2f} %) {[e for _, e in R if e] or ''}", flush=True)
        for v in pires[:8]: print('     ', v)
        if I:
            P = Image.new('RGB', (len(I) * (2 * w + 14), h), 'white')
            for k, (v, a, b) in enumerate(I):
                for j, t in enumerate((a, b)): P.paste(Image.frombytes('RGBA', (w, h), base64.b64decode(t)).convert('RGB').transpose(Image.FLIP_TOP_BOTTOM), (k * (2 * w + 14) + j * (w + 2), 0))
            P.save(D / f'caches-{lieu}.png')
main()
