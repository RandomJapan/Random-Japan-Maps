# -*- coding: utf-8 -*-
"""Qui fait les triangles d'une image : par famille (sol, forêt, bâti et objets, habitants, eau, le reste) et par distance (V4.1, 2026-12-28).
    python -X utf8 -u outils/balade/familles.py beppu,tsubosaka [--palier 6] [--port 8142] [--parts 0.04,0.2,0.35,0.5,0.7,0.9] [--detail] [--ecart 0]
Le lieu en ?demo, style doux, 9 h par temps clair, un téléphone ; à chaque endroit du chemin de parcours.py, une image : le nombre de triangles envoyés à la carte graphique (en milliers), image et
ombres à part. La forêt : ce que l'attribut « saison » dit d'un feuillage ; le bâti, les rochers, les objets : le reste du décor. --ecart : l'écart permis aux versions légères, en pixels (niveaux.js ; 0 : sans elles ; sinon, celui de la qualité). --detail : les vingt morceaux les plus lourds, un par un."""
import re, sys, collections
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
if not A or A[0].startswith('-'): sys.exit(__doc__)
ECART = opt('--ecart')
PALIER, PORT, PARTS = int(opt('--palier', '6')), opt('--port', '8142'), [float(v) for v in opt('--parts', '0.04,0.2,0.35,0.5,0.7,0.9').split(',')]
CHEMIN = re.search(r'CHEMIN = """(.*?)"""', (Path(__file__).parent / 'parcours.py').read_text(encoding='utf-8'), re.S).group(1)
MESURE = """async ([pal, PARTS]) => { const q = await import('./qualite.js'); Object.assign(q.PALIERS[0], q.PALIERS[pal]); balade.paliers.choisir('eleve');
 const pts = (CHEMIN)().pts, aller = pts.slice(0, Math.ceil(pts.length / 2)), m = balade.monde().lieu.monde, e = balade.etat, r = balade.rendu; let y = e.y, i0 = 0; const S = [], feuilles = new Map();
 const part = (g, de, n) => { const cle = g.uuid + ':' + de + ':' + n; if (!feuilles.has(cle)) { const s = g.attributes.saison, I = g.index; let f = 0, t = 0; for (let i = de; i < de + n; i += 9) { const k = Math.round(s.getX(I ? I.getX(i) : i)) % 20; t++; if ((k >= 1 && k <= 4) || k === 11 || k === 12) f++; } feuilles.set(cle, t ? f / t : 0); } return feuilles.get(cle); };
 for (const u of PARTS) { const i = Math.min(aller.length - 8, Math.max(2, Math.floor(aller.length * u))), [x, z] = aller[i], [vx, vz] = aller[i + 6]; for (; i0 <= i; i0++) y = m.hauteur(aller[i0][0], aller[i0][1], y + 0.4);
  Object.assign(e, { x, z, y, vx: 0, vz: 0, cap: Math.atan2(vx - x, vz - z) }); balade.cam.lacet = e.cap + Math.PI; balade.camera.userData.place = false; for (let k = 0; k < 40; k++) window.__pas(1 / 60);
  const L = [], vieux = r.renderBufferDirect; r.renderBufferDirect = function (cam, sc, g, mat, o, grp) { const total = g.index ? g.index.count : g.attributes.position.count, d0 = g.drawRange, de = Math.max(d0.start, grp ? grp.start : 0), n = Math.min(total, d0.start + d0.count, grp ? grp.start + grp.count : Infinity) - de, T = (n / 3) * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1);
    if (!g.boundingSphere) g.computeBoundingSphere(); const b = (o.boundingSphere || g.boundingSphere).clone().applyMatrix4(o.matrixWorld), d = Math.max(0, b.center.distanceTo(balade.camera.position) - b.radius);
    const inst = o.isInstancedMesh || g.isInstancedBufferGeometry, fam = o.isSkinnedMesh ? 'habitants' : inst ? 'herbe, semis' : g.attributes.saison && g.attributes.position.count > 60 ? 'decor' : g.attributes.matiere && !g.attributes.saison ? 'sol' : 'reste';
    L.push([cam === balade.camera ? 'image' : 'ombre', fam, d, T, fam === 'decor' ? part(g, de, n) : 0, b.radius, o.name || o.parent?.name || mat.name || mat.type]); return vieux.apply(this, arguments); };
  window.__pas(1 / 60); r.renderBufferDirect = vieux; S.push({ u, L, points: r.domElement.width * r.domElement.height }); }
 return S; }""".replace('CHEMIN', CHEMIN)
BANDES = [(15, '< 15 m'), (40, '15-40'), (80, '40-80'), (160, '80-160'), (1e9, '> 160 m')]
def un(lieu):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        p = nav.new_context(viewport={'width': 412, 'height': 780}, device_scale_factor=2.625, is_mobile=True, has_touch=True).new_page()
        u = f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&heure=9&meteo=clair&graine=7&gele=oui&chantier=oui' + (f'&ecart={ECART}' if ECART else '')
        p.goto(u); p.evaluate("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(u); p.wait_for_function('window.__pret === true', timeout=60000)
        p.wait_for_function('window.chantier ? chantier.tranquille.then(() => new Promise((r) => setTimeout(r, 400, true))) : true', timeout=60000)  # (les versions légères : après le lieu, niveaux.js)
        S = p.evaluate(MESURE, [PALIER, PARTS]); nav.close()
    C, appels, gros = collections.Counter(), collections.Counter(), []
    for s in S:
        for quoi, fam, d, t, feuille, rayon, nom in s['L']:
            b = next(n for m, n in BANDES if d < m)
            for f, w in ([('forêt', feuille), ('bâti, objets', 1 - feuille)] if fam == 'decor' else [(fam, 1)]): C[(quoi, f, b)] += w * t / 1000 / len(S)
            appels[quoi] += 1 / len(S); gros.append((t / 1000, quoi, fam, round(d), round(rayon), nom, s['u']))
    fams = sorted({f for _, f, _ in C}, key=lambda f: -sum(v for (q, g, _), v in C.items() if g == f)); tot = sum(C.values())
    L = [f"== {lieu}, palier {PALIER} : {tot:.0f} k triangles par image ({sum(v for (q, _, _), v in C.items() if q == 'ombre'):.0f} k pour les ombres), {appels['image']:.0f} + {appels['ombre']:.0f} appels, {S[0]['points'] / 1000:.0f} k points", '   ' + ' ' * 15 + ''.join(f'{n:>9s}' for _, n in BANDES) + '    ombres']
    for f in fams: L.append(f'   {f:15s}' + ''.join(f"{C[('image', f, n)]:9.0f}" for _, n in BANDES) + f"{sum(v for (q, g, _), v in C.items() if q == 'ombre' and g == f):10.0f}")
    if '--detail' in A: L += [f'      {t:6.1f} k {q} {f} à {d} m, rayon {r} : {n} (part {u})' for t, q, f, d, r, n, u in sorted(gros, reverse=True)[:20]]
    return '\n'.join(L)
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(un, A[0].split(',')): print(r, flush=True)
