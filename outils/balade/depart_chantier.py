# -*- coding: utf-8 -*-
"""Ce qu'on ne voit pas de l'arrivée d'un lieu : les ouvriers du chantier (site/balade/chantier.js) le fabriquent en second, et le jeu commence sans l'attendre (V4.1, 2026-12-28).

Pour chaque lieu, dans le style doux : la scène est dessinée, chaque morceau du décor d'une couleur à lui, depuis l'arrivée et tout autour (à 3,5 et 7 m, dans huit directions ; puis à
13 m, pour ce qui y serait bien visible). Ce qui n'apparaît nulle part peut attendre ; sauf ce qui est à moins de 9 m, ce qui porte un goéland, et ce qui sert aussi à autre chose
qu'au décor. Un lieu où il y aurait trop peu à gagner (moins de MINI % du travail) garde sa livraison en une fois.

    python -X utf8 -u outils/balade/depart_chantier.py [lieu1 lieu2] [--site http://localhost:8123]        (les dix-sept lieux : deux à trois minutes)

Écrit site/balade/chantier-depart.js. À relancer quand un lieu change beaucoup : des numéros périmés laisseraient voir un morceau arriver (rien de plus : le lieu complet reste le même).
Puis : node outils/balade/infos_lieux.mjs"""
import argparse, json, re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')

ICI = Path(__file__).resolve().parent
FICHIER = ICI.parents[1] / 'site' / 'balade' / 'chantier-depart.js'
LIEUX = ['itsukushima', 'aogashima', 'gokayama', 'himeji', 'takachiho', 'kinkakuji', 'beppu', 'motonosumi', 'sanjubutsu', 'udo', 'yakushima', 'tottori', 'tsubosaka', 'iiyama', 'dogo', 'isaniwa', 'nagoro']
MINI = 12
# (le même chronomètre que poids_chantier.py, qui dit aussi quel morceau du décor vient de quelle tâche)
PESER = re.search(r'PESER = """(.*?)"""', (ICI / 'poids_chantier.py').read_text('utf-8'), re.S)[1]
PESER = PESER.replace("  C.jouerLieu({", "  let lieuFait = null;\n  C.jouerLieu({").replace("module: L,", "module: { ...L, construire: (c) => (lieuFait = L.construire(c)) },")
PESER = PESER.replace("  return { poids, n };", """  const ailleurs = new Set(R.pieces.filter(([cle]) => !cle.startsWith('objets:')).map(([, g]) => de.get(g)).filter(Boolean));
  return { poids, taches: lieuFait.objets.map((o) => { const t = de.get(o.fin.geometrie); return t && !ailleurs.has(t) ? t : null; }) };""")
VOIR = """async () => {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js'), L = balade.monde().lieu, R = balade.rendu, par = new Map(), W = 300, H = 600;
  L.objets.forEach((o, i) => { const p = o.fin.geometrie.attributes.position, q = p.data?.array || p.array; if (!par.has(q)) par.set(q, []); par.get(q).push(i); });
  const couleur = (i) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Vector3((i & 255) / 255, (i >> 8) / 255, 0) } }, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.0); }' });
  const D = L.depart, y0 = L.terrain(D.x, D.z), vu = new Set(), trouves = new Set(), b = new THREE.Box3(), mouettes = (L.mouettes?.poses || []), fond = couleur(0);
  balade.scene.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    const p = o.geometry?.attributes.position, L_ = par.get(p?.data?.array || p?.array);
    if (!L_) { if (o.isMesh && o.geometry.attributes.motif) o.material = fond; else o.visible = false; return; }
    // (plusieurs morceaux d'une même géométrie : un seul numéro, ils viennent de la même tâche)
    o.material = couleur(L_[0] + 1); trouves.add(L_[0]);
    b.setFromObject(o);
    const loin = Math.hypot(Math.max(b.min.x - D.x, 0, D.x - b.max.x), Math.max(b.min.z - D.z, 0, D.z - b.max.z));
    if (loin < 9 && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < 60) vu.add(L_[0]);
    if (mouettes.some((q) => q.x > b.min.x - 1 && q.x < b.max.x + 1 && q.z > b.min.z - 1 && q.z < b.max.z + 1)) vu.add(L_[0]);
  });
  const cible = new THREE.WebGLRenderTarget(W, H), cam = new THREE.PerspectiveCamera(66, W / H, 0.2, 1500), px = new Uint8Array(W * H * 4), points = [[0, 0, 1e-4]];
  for (const [r, n, seuil] of [[3.5, 6, 1e-4], [7, 8, 1e-4], [13, 10, 1.5e-3]]) for (let k = 0; k < n; k++) points.push([Math.sin((k * 2 * Math.PI) / n) * r, Math.cos((k * 2 * Math.PI) / n) * r, seuil]);
  R.shadowMap.autoUpdate = false; R.setClearColor(0, 1); balade.scene.background = null; balade.scene.overrideMaterial = null;
  for (const [dx, dz, seuil] of points) {
    const x = D.x + dx, z = D.z + dz, y = L.monde.hauteur(x, z, y0 + 0.6);
    // (là où l'on ne va pas en quelques secondes : de l'autre côté d'un mur, en bas d'une falaise)
    if (Math.abs(y - y0) > 3 || (dx || dz) && !L.monde.libre(x, z, y)) continue;
    for (let a = 0; a < 8; a++) for (const [recul, leve] of [[5.5, 3.4], [0.5, 1.6]]) {
      const c = (a * Math.PI) / 4;
      cam.position.set(x - Math.sin(c) * recul, y + leve, z - Math.cos(c) * recul); cam.lookAt(x + Math.sin(c) * 6, y + 1.6, z + Math.cos(c) * 6); cam.updateMatrixWorld();
      R.setRenderTarget(cible); R.clear(); R.render(balade.scene, cam); R.readRenderTargetPixels(cible, 0, 0, W, H, px);
      const n = new Map();
      for (let k = 0; k < px.length; k += 4) { const i = px[k] | (px[k + 1] << 8); if (i) n.set(i - 1, (n.get(i - 1) || 0) + 1); }
      for (const [i, q] of n) if (q / (W * H) >= seuil) vu.add(i);
    }
  }
  const tous = new Set(); for (const l of par.values()) if (vu.has(l[0]) || !trouves.has(l[0])) for (const i of l) tous.add(i);
  return { objets: L.objets.length, vus: [...tous] };
}"""


def mesurer(site, lieu):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        p = nav.new_page(); p.goto(f'{site}/balade/textes.js'); w = p.evaluate(PESER, [lieu, True]); p.close()
        c = nav.new_context(viewport={'width': 400, 'height': 800}); p = c.new_page(); p.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')")
        p.goto(f'{site}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&vie=non&qualite=eleve&ecart=0'); p.wait_for_function('window.__pret === true', timeout=90000)
        v = p.evaluate(VOIR); nav.close()
    P, T, total = w['poids'], w['taches'], sum(w['poids'].values())
    vues = {T[i] for i in v['vus']}
    tard = sorted({int(t.split(' ')[1]) for t in T if t and t not in vues})
    gain = sum(P.get(f'lieu {n}', 0) for n in tard) / total * 100
    print(f"{lieu:12s} {len(v['vus']):4d} morceaux sur {v['objets']} se voient ; {len(tard)} tâches peuvent attendre, {gain:.0f} % du travail{'' if gain >= MINI else ' : tout d’un coup'}", flush=True)
    return lieu, tard if gain >= MINI else []


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('lieux', nargs='*'); a.add_argument('--site', default='http://localhost:8123')
    a = a.parse_args()
    tout = {k: v for k, v in json.loads(re.search(r'DEPART = (\{.*\});', FICHIER.read_text('utf-8'), re.S)[1].replace("'", '"')).items()} if FICHIER.exists() else {}
    with ThreadPoolExecutor(3) as ex:
        for lieu, tard in ex.map(lambda l: mesurer(a.site, l), a.lieux or LIEUX): tout[lieu] = tard
    texte = ('// Fabriqué par outils/balade/depart_chantier.py : ne pas modifier à la main. Les tâches du chantier d\'un lieu (« 12 » : le douzième atelier du lieu) qui dessinent ce qu\'on ne voit\n'
             "// pas de l'arrivée, dans le style doux : fabriquées en second, le jeu déjà commencé (chantier.js).\nexport const DEPART = "
             + json.dumps({l: tout[l] for l in LIEUX if tout.get(l)}, separators=(',', ':')).replace('"', "'").replace("],'", "],\n'") + ';\n')
    FICHIER.write_text(texte, 'utf-8', newline='\n')
    print('écrit', len(texte) // 1024, 'Ko')


main()
