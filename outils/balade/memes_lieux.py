# -*- coding: utf-8 -*-
"""Une optimisation d'un lieu, ou de ce que les lieux partagent (monde.js, formes.js…), ne doit rien y changer : chaque lieu construit avec tout le code du dernier commit, puis avec
le nouveau ; ses objets comparés octet par octet, et son sol (hauteur, teinte, motif, barrières, où l'on peut être) en des milliers de points, tirés au hasard et sur la grille du mètre.
  python -X utf8 -u outils/balade/memes_lieux.py [--ref COMMIT] [--lieux udo,iiyama] [--encre] --port 8127      (le style doux ; --encre : celui des visiteurs)      (V2, lot 3, 2026-12-23 ; memes_formes.py : l'atelier seul, dans les deux styles)"""
import sys, re, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
DEPOT = Path(__file__).resolve().parents[2]; U = f"http://localhost:{opt('--port', '8123')}"; REF = opt('--ref', 'HEAD')
TROIS = re.search(r"from '(https://[^']*three[^']*)'", (DEPOT / 'site/balade/balade.js').read_text(encoding='utf-8')).group(1)
JS = r"""async ([id, doux]) => {
  const THREE = await import('TROIS'), R = {};
  const melanger = (h, t) => { const o = new Uint32Array(t.buffer, t.byteOffset, t.byteLength >> 2); for (let i = 0; i < o.length; i++) h = Math.imul(h ^ o[i], 16777619); return h; };
  const signer = (g) => { let h = 2166136261; for (const n of Object.keys(g.attributes).sort()) h = melanger(h, g.attributes[n].array); return `${h >>> 0}/${g.attributes.position.count}`; };
  const graine = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [v, base] of [['avant', '/avant'], ['apres', '']]) {
    const { creerStyle } = await import(`${base}/balade/styles.js`), { ateliers } = await import(`${base}/modeles3d.js`), M = await import(`${base}/balade/${id}.js`);
    const style = creerStyle({ doux }), P = style.palette, at = ateliers(THREE, style.repeindre, style.matieres, M.sortesNuit?.(P), { doux }), F = [];
    const atelier = () => { const a = at(), fin = a.fin; a.fin = (...q) => { const r = fin(...q); F.push(r.geometrie); return r; }; return a; };
    const pose = ({ geometrie }) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geometrie)); return g; };
    const ctx = { THREE, atelier, P, peinture: style.peinture, maillage: pose, apres: (f) => f() }; let L = null, erreur = ''; Math.random = graine(7);
    const t = performance.now();
    try { L = M.construire({ ...ctx, perso: { ...ctx, doux, maillagePliant: pose, maillageUni: () => new THREE.Mesh(), brute: ({ geometrie }) => geometrie } }); } catch (e) { erreur = String(e).slice(0, 90); }
    const ms = performance.now() - t, S = [], h = graine(11), W = L?.monde, terrain = L?.terrain || M.terrain, D = L?.depart || { x: 0, z: 0 };
    const pts = []; for (let i = 0; i < 24000; i++) { const r = i % 3 === 0 ? 900 : i % 3 === 1 ? 160 : 40; pts.push([D.x + (h() - 0.5) * r, D.z + (h() - 0.5) * r]); }
    for (let x = -100; x < 100; x += 2) for (let z = -100; z < 100; z += 2) pts.push([x, z], [x, z]);
    const t2 = performance.now();
    if (terrain) for (const [x, z] of pts) { const y = terrain(x, z); S.push(y); if (L?.aspectSol) S.push(JSON.stringify(L.aspectSol(x, z, y))); if (W) S.push(W.hauteur(x, z), W.libre?.(x, z, W.hauteur(x, z, y + 0.5) ?? y), W.abri?.(x, z, y + 1), JSON.stringify(W.deplacer?.length > 3 ? null : W.deplacer?.(x, z, 0.3) ?? null)); }
    R[v] = { objets: F.map(signer), sol: S, ms, msSol: performance.now() - t2, erreur };
  }
  const a = R.avant, b = R.apres; let dO = Math.abs(a.objets.length - b.objets.length), dS = Math.abs(a.sol.length - b.sol.length);
  a.objets.forEach((q, i) => { dO += q !== b.objets[i]; }); a.sol.forEach((q, i) => { dS += !Object.is(q, b.sol[i]); });
  return [a.objets.length, dO, a.sol.length, dS, Math.round(a.ms), Math.round(b.ms), Math.round(a.msSol), Math.round(b.msSol), b.erreur]; }"""
def ancien(r):
    chemin = r.request.url.split('/avant/')[1].split('?')[0]
    c = subprocess.run(['git', '-C', str(DEPOT), 'show', f'{REF}:site/{chemin}'], capture_output=True)
    r.fulfill(status=200 if c.returncode == 0 else 404, body=c.stdout, content_type='application/javascript' if chemin.endswith('.js') else 'application/json')
IDS = (opt('--lieux') or ','.join(re.findall(r"^  '?([a-z]+)'?: \{", (DEPOT / 'site/balade/lieux-infos.js').read_text(encoding='utf-8'), re.M))).split(',')
total = 0
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True); p = nav.new_page(); p.route('**/avant/**', ancien)
    p.route('**/balade/vide.html', lambda r: r.fulfill(content_type='text/html', body='<p>essai</p>'))
    for id in IDS:
        p.goto(U + '/balade/vide.html'); o, dO, s, dS, a, b, sa, sb, e = p.evaluate(JS.replace('TROIS', TROIS), [id, '--encre' not in ARGS]); total += dO + dS
        print(f"{'NON' if dO or dS else 'ok '} {id:12} {o:5} objets, {dO} différents | {s:7} mesures du sol, {dS} différentes | lieu {a:5} → {b:5} ms, sol {sa:5} → {sb:5} ms {e}", flush=True)
    nav.close()
print('différences :', total); sys.exit(1 if total else 0)
