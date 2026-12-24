# -*- coding: utf-8 -*-
"""Ce que pèse le décor d'un lieu (style doux), en milliers de triangles, à chacun de ses niveaux de détail (de près, à distance moyenne, au loin) : avant (le commit --ref), puis ce
qu'ajoutent les changements du lieu, puis ce qu'ajoute la charpente des toits. cout_image.py ne mesure qu'une vue : le 2026-12-24, les chevrons posés aussi sur les maisons du bourg qu'on
ne voit que de loin ne coûtaient rien à l'image, mais ajoutaient 479 000 triangles à la mémoire du téléphone à Dōgo.
    python -X utf8 outils/balade/poids.py beppu,nagoro [--ref HEAD] [--port 8123] [fichier.js "ancien=>nouveau" …]      (à la fin : essayer un remplacement dans un fichier, sans y toucher)"""
import sys,re,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]
def opt(n, d):
    if n not in ARGS: return d
    i = ARGS.index(n); v = ARGS[i + 1]; del ARGS[i:i + 2]; return v
REF, U = opt('--ref', 'HEAD'), f"http://localhost:{opt('--port', '8123')}"
if not ARGS: sys.exit(__doc__)
D = Path(__file__).resolve().parents[2]
T=re.search(r"from '(https://[^']*three[^']*)'",(D/'site/balade/balade.js').read_text(encoding='utf-8')).group(1)
JS=r"""async (id) => { const THREE = await import('TROIS'), R = [];
 for (const [base, ch] of [['/avant', 0], ['', 0], ['', 1]]) {
  const { creerStyle } = await import(`${base}/balade/styles.js`), { ateliers } = await import(`${base}/modeles3d.js`), M = await import(`${base}/balade/${id}.js`);
  const style = creerStyle({ doux: true }), P = style.palette, at = ateliers(THREE, style.repeindre, style.matieres, M.sortesNuit?.(P), { doux: true, charpente: ch ? { bois: P.boisFonce, bout: P.mortier } : null }), F = [];
  const atelier = () => { const a = at(), fin = a.fin; a.fin = (...q) => { const r = fin(...q); F.push(r.geometrie); return r; }; return a; };
  const pose = ({ geometrie }) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geometrie)); return g; }; const ctx = { THREE, atelier, P, peinture: style.peinture, maillage: pose, apres: (f) => f() };
  M.construire({ ...ctx, perso: { ...ctx, doux: true, maillagePliant: pose, maillageUni: () => new THREE.Mesh(), brute: ({ geometrie }) => geometrie } });
  const s = [0, 0, 0]; for (const g of F) { const n = g.attributes.position.count / 3, p = g.userData.paliers; if (p) { s[0] += p.pres[1] / 3; s[1] += p.moyen[1] / 3; s[2] += p.loin[1] / 3; } else for (let i = 0; i < 3; i++) s[i] += n; }
  R.push(s.map((v) => Math.round(v / 1000))); } return R; }"""
def anc(r):
    c=subprocess.run(['git','-C',str(D),'show',f'{REF}:site/'+r.request.url.split('/avant/')[1].split('?')[0]],capture_output=True)
    r.fulfill(status=200 if c.returncode==0 else 404,body=c.stdout,content_type='application/javascript')
with sync_playwright() as pw:
    n=pw.chromium.launch(channel='msedge',headless=True); p=n.new_page(); p.route('**/avant/**',anc); p.route('**/balade/vide.html',lambda r:r.fulfill(content_type='text/html',body='x'))
    if len(ARGS) > 1:
        fic, *paires = ARGS[1:]
        src=(D/'site/balade'/fic).read_text(encoding='utf-8')
        for q in paires:
            x,y=q.split('=>'); assert x in src, x; src=src.replace(x,y)
        p.route('**/balade/'+fic, lambda r: r.fulfill(body=src,content_type='application/javascript') if '/avant/' not in r.request.url else r.fallback())
    for l in ARGS[0].split(','):
        p.goto(U+'/balade/vide.html'); a,b,c=p.evaluate(JS.replace('TROIS',T),l)
        print(f"{l:12} (près, moyen, loin) avant {a} | détails du lieu {[y-x for x,y in zip(a,b)]} | charpente {[y-x for x,y in zip(b,c)]}",flush=True)
