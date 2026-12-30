"""
Les arbres sont-ils troués ? (2026-12-30, le propriétaire : « il y a des trous dans les nouveaux arbres »)

  python outils/balade/trous_arbres.py nagoro beppu …   [--points 45] [--images DOSSIER] [--adresse http://localhost:8151/ici-essai] [--plus "&…"]

Une cime sculptée est une peau fermée : on n'en voit jamais l'envers, sauf si un morceau de l'endroit manque. Ici l'envers des feuillages est peint en magenta ; le magenta qui
reste dans l'image est un trou. On va de point en point sur le chemin du robot (parcours.py), la caméra du jeu tournée de quatre côtés. Deux comptes : « dehors », la caméra hors des
arbres (un vrai trou), et « dedans », la caméra entrée dans une cime (balade.js doit l'éviter ou effacer l'arbre). Ce qui s'efface devant le voyageur (styles.js, coupe) ne compte pas.
"""
import argparse, base64, concurrent.futures, pathlib, re, struct, zlib
from playwright.sync_api import sync_playwright

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument('lieux', nargs='+'); a.add_argument('--points', type=int, default=45); a.add_argument('--images'); a.add_argument('--adresse', default='http://localhost:8151/ici-essai'); a.add_argument('--plus', default=''); a.add_argument('--qualite', default='equilibre')
a.add_argument('--coupe', action='store_true', help='laisse l’effacement devant le voyageur'); a.add_argument('--ouvriers', type=int, default=2)
o = a.parse_args()
CHEMIN = re.search(r'CHEMIN = """(.*?)"""', (pathlib.Path(__file__).parent / 'parcours.py').read_text(encoding='utf-8'), re.S).group(1)
JS = """async ([N, COUPE]) => {
  const B = balade, M = B.monde(), R = B.rendu, gl = R.getContext(), e = B.etat, tous = (CHEMIN)().pts; e.mode = 'jeu';
  const W = R.domElement.width, H = R.domElement.height, X = new Uint8Array(W * H * 4), L = [], G = [];
  const im = () => new Promise((r) => requestAnimationFrame(r)); let compter = false, ici = null;
  const r0 = M.finale.rendre.bind(M.finale);
  M.finale.rendre = (...q) => { if (!COUPE) { M.mats.coupe.oeil.value.set(0, -1e4, 0); M.mats.coupe.cible.value.set(0, -1e4, 0); } r0(...q);
    if (!compter) return; compter = false; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, X);
    let c = 0, sx = 0, sy = 0; for (let i = 0; i < X.length; i += 4) if (X[i] > 170 && X[i + 2] > 150 && X[i + 1] < 0.45 * Math.min(X[i], X[i + 2])) { c++; sx += (i / 4) % W; sy += Math.floor(i / 4 / W); }
    const p = 100 * c / (W * H); ici = { p, x: +e.x.toFixed(2), z: +e.z.toFixed(2), lacet: +B.cam.lacet.toFixed(2), cam: B.camera.position.toArray().map((v) => +v.toFixed(2)), cx: +(sx / c / W).toFixed(2), cy: +(1 - sy / c / H).toFixed(2) };
    L.push(ici); if (p > 0.02 && (G.length < 4 || p > G.at(-1).p)) { G.push({ ...ici, px: X.slice() }); G.sort((a, b) => b.p - a.p); G.length = Math.min(4, G.length); } };
  for (let k = 0; k < N; k++) { const q = tous[Math.floor((k + 0.5) / N * tous.length)]; [e.x, e.z] = q;
    for (let t = 0; t < 4; t++) { B.cam.lacet = k * 0.7 + t * Math.PI / 2; B.camera.userData.place = false; await im(); await im(); compter = true; while (compter) await im(); } }
  const b64 = (q) => { let t = ''; for (let i = 0; i < q.length; i += 30000) t += String.fromCharCode(...q.subarray(i, i + 30000)); return btoa(t); };
  return { W, H, L, G: G.map((g) => ({ ...g, px: b64(g.px) })) };
}""".replace('CHEMIN', CHEMIN)

def png(l, h, b):
    lignes = b''.join(b'\0' + b[i:i + l * 4] for i in range((h - 1) * l * 4, -1, -l * 4))
    bloc = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + bloc(b'IHDR', struct.pack('>IIBBBBB', l, h, 8, 6, 0, 0, 0)) + bloc(b'IDAT', zlib.compress(lignes)) + bloc(b'IEND', b'')

def peindre(route):
    q = route.fetch(); t = q.text(); n = 0
    for av, ap in (('gradientMap: douce });', 'gradientMap: douce, side: THREE.DoubleSide });'),
                   (".replace('#include <color_fragment>', `#include <color_fragment>", ".replace('#include <dithering_fragment>', '#include <dithering_fragment>\\nif (!gl_FrontFacing) { float sT = floor(vSaison.x + 0.5); if (sT > 20.5) sT -= 20.0; if ((sT > 0.5 && sT < 4.5) || abs(sT - 11.0) < 0.5 || abs(sT - 12.0) < 0.5) gl_FragColor = vec4(1.0, 0.0, 1.0, 1.0); else discard; }').replace('#include <color_fragment>', `#include <color_fragment>")):
        assert av in t, av; t = t.replace(av, ap, 1)
    route.fulfill(response=q, body=t)

def essayer(lieu):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'])
        ctx = nav.new_context(viewport={'width': 412, 'height': 776}, device_scale_factor=1, is_mobile=True, has_touch=True); erreurs = []
        ctx.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeVue','1');localStorage.setItem('baladeYakushima','oui')")
        ctx.route(re.compile(r'/styles\.js'), peindre)
        p = ctx.new_page(); p.on('pageerror', lambda e: erreurs.append(str(e))); p.on('console', lambda m: erreurs.append(m.text[:400]) if m.type == 'error' else None); p.set_default_timeout(90000)
        p.goto(f'{o.adresse}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&graine=7&meteo=clair&heure=12&caches=non&qualite={o.qualite}{o.plus}')
        p.wait_for_function('window.__pret === true'); p.evaluate('async () => { await window.chantier?.tranquille; }'); r = p.evaluate(JS, [o.points, o.coupe]); nav.close()
    if o.images:
        d = pathlib.Path(o.images); d.mkdir(parents=True, exist_ok=True)
        for k, g in enumerate(r['G']): (d / f'{lieu}-{k}.png').write_bytes(png(r['W'], r['H'], base64.b64decode(g['px'])))
    P = [q['p'] for q in r['L']]; t = f"{lieu:12} {len(P)} vues ; magenta : en moyenne {sum(P) / len(P):.3f} %, vues touchées {100 * sum(v > .02 for v in P) / len(P):.0f} %, au pire {max(P):.2f} %" + (f' ; ERREURS {erreurs[:2]}' if erreurs else '')
    return t + ''.join(f"\n      {g['p']:.2f} % en ({g['cx']}, {g['cy']}) ; voyageur {g['x']}, {g['z']} ; caméra {g['cam']}" for g in r['G'])

if __name__ == '__main__':
    with concurrent.futures.ProcessPoolExecutor(o.ouvriers) as ex:
        for q in ex.map(essayer, o.lieux): print(q, flush=True)
