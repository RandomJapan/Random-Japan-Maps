# -*- coding: utf-8 -*-
"""Une optimisation de l'atelier (site/modeles3d.js : piece, fin…) ne doit changer aucun nombre : tous les objets des 17 lieux, dans les deux styles, et les modèles de la carte,
fabriqués avec l'atelier du dernier commit puis avec le nouveau, comparés octet par octet ; et le temps de fabrication de chacun.
  python -X utf8 -u outils/balade/memes_formes.py [--ref COMMIT] [--lieux carte,himeji,…] [--styles encre] --port 8127
(une page neuve par lieu : tous dans la même, elle plantait, faute de mémoire, 2026-12-25)"""
import sys, re, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
DEPOT = Path(__file__).resolve().parents[2]; U = f"http://localhost:{opt('--port', '8123')}"
AVANT = subprocess.run(['git', '-C', str(DEPOT), 'show', f"{opt('--ref', 'HEAD')}:site/modeles3d.js"], capture_output=True).stdout
TROIS = re.search(r"from '(https://[^']*three[^']*)'", (DEPOT / 'site/balade/balade.js').read_text(encoding='utf-8')).group(1)
JS = r"""async ({ ids, styles }) => {
  const THREE = await import('TROIS'), { INFOS } = await import('/balade/lieux-infos.js'), { creerStyle } = await import('/balade/styles.js');
  const V = { avant: await import('/modeles3d-avant.js'), apres: await import('/modeles3d.js') }, sortie = [];
  // (FNV sur les octets de tous les tableaux d'un objet, dans l'ordre)
  const melanger = (h, t) => { const o = new Uint32Array(t.buffer, t.byteOffset, t.byteLength >> 2); for (let i = 0; i < o.length; i++) h = Math.imul(h ^ o[i], 16777619); return h; };
  const signer = (g) => { let h = 2166136261; for (const n of Object.keys(g.attributes).sort()) h = melanger(h, g.attributes[n].array); const b = g.boundingBox; h = melanger(h, new Float64Array([...b.min, ...b.max])); return [h, g.attributes.position.count, JSON.stringify(g.userData.paliers || 0) + JSON.stringify(g.userData.ronds || 0).length + (g.userData.reunis ? melanger(1, g.userData.reunis.ids) : '')].join('/'); };
  const bilan = (nom, L, ms) => { const a = L.avant, b = L.apres; let d = Math.abs(a.length - b.length), n = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { if (a[i] !== b[i]) d++; n += +a[i].split('/')[1]; } sortie.push([nom, a.length, n, d, Math.round(ms.avant), Math.round(ms.apres)]); };
  if (ids.includes('carte')) { const L = {}, ms = {}; for (const v of ['avant', 'apres']) { const t = performance.now(); let r; const g = V[v].fabriquerPeuAPeu(THREE); do r = g.next(); while (!r.done); ms[v] = performance.now() - t; L[v] = Object.values(r.value).map((q) => signer(q.geometrie)); } bilan('la carte', L, ms); }
  for (const id of ids.filter((n) => n !== 'carte')) {
    const M = await import(`/balade/${id}.js`);
    for (const doux of styles.map((n) => n === 'doux')) {
      const L = { avant: [], apres: [] }, ms = { avant: Infinity, apres: Infinity };
      for (const v of ['avant', 'apres', 'apres', 'avant']) {
        const style = creerStyle({ doux }), P = style.palette, at = V[v].ateliers(THREE, style.repeindre, style.matieres, M.sortesNuit?.(P), { doux }), F = []; L[v] = [];
        const atelier = () => { const a = at(), fin = a.fin; a.fin = (...q) => { const r = fin(...q); F.push(r.geometrie); return r; }; return a; };
        const pose = ({ geometrie }) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geometrie)); return g; };
        const ctx = { THREE, atelier, P, peinture: style.peinture, maillage: pose, apres: (f) => f() }, t = performance.now();
        let suite = ''; Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
        try { M.construire({ ...ctx, perso: { ...ctx, doux, maillagePliant: pose, maillageUni: () => new THREE.Mesh(), brute: ({ geometrie }) => geometrie } }); } catch (e) { suite = ' ' + e; }
        ms[v] = Math.min(ms[v], performance.now() - t); L[v] = F.map(signer); if (suite) L[v].push('0/0/' + suite);
      }
      bilan(id + (doux ? ' (doux)' : ' (encre)') + (L.apres.at(-1)?.startsWith('0/0/') ? ' ' + L.apres.at(-1).slice(4, 90) : ''), L, ms);
    }
  }
  return sortie; }"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True); p = nav.new_page(); p.route('**/modeles3d-avant.js', lambda r: r.fulfill(body=AVANT, content_type='application/javascript'))
    p.route('**/balade/vide.html', lambda r: r.fulfill(content_type='text/html', body='<p>essai</p>'))
    p.goto(U + '/balade/vide.html'); R = []
    for id in (opt('--lieux') or ','.join(['carte', *p.evaluate("async () => Object.keys((await import('/balade/lieux-infos.js')).INFOS)")])).split(','):
        p.goto(U + '/balade/vide.html'); R += p.evaluate(JS.replace('TROIS', TROIS), {'ids': [id], 'styles': opt('--styles', 'encre,doux').split(',')})
    nav.close()
for nom, n, s, d, a, b in R: print(f"{'ok ' if not d else 'NON'} {nom:24} {n:5} objets {s:9} sommets  {d:4} différents   {a:5} → {b:5} ms", flush=True)
print('différences :', sum(q[3] for q in R), '| temps total', sum(q[4] for q in R), '→', sum(q[5] for q in R), 'ms')
