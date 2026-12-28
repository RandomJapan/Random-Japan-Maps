# -*- coding: utf-8 -*-
"""Le grésillement quand la caméra bouge, au ralenti comme à la vitesse du jeu (la balade V3.1, 2026-12-24). scintille.py compte les pixels qui changent puis reviennent : juste au
ralenti, faux dès que l'image défile. Ici, chaque image est comparée à la même vue dessinée deux fois plus fine puis réduite (ce qu'un écran parfait montrerait), et l'on compte les
pixels dont l'erreur change d'une image à la suivante : les détails plus fins qu'un pixel, les faces superposées, les ombres instables. ?demo, rien d'autre ne bouge que la caméra.
    python -X utf8 outils/balade/gresille.py LIEU [--version V3=8140 --version V3.1=8141] [--qualite eleve,eco] [--vitesse lent,jeu] [--sens 1,-1] [--causes] [--dossier D] VUE...
VUE : nom=x,z,cap (le voyageur posé là, la caméra du jeu derrière lui) ou nom=ex,ey,ez:x,y,z (l'œil et ce qu'il regarde). lent : 3 mm par image, de côté ; jeu : 10 cm par image (la marche,
30 images par seconde). clins (au ralenti) : les pixels qui changent puis reviennent aussitôt, comme scintille.py. --vivant : les habitants, le vent, les bêtes bougent aussi (30 images par seconde). --causes : la même mesure sans l'ombre du soleil, sans l'ombre des creux, avec les détails de près partout, de loin partout, sans l'effacement devant le voyageur.
--en-plus NOM:clé=valeur : un paramètre d'adresse de plus pour cette version. --version essai=PORT --remplace beppu.js=CHEMIN : une version où ce fichier est remplacé, sans toucher au site.
--dossier : une carte de chaleur par mesure (en rouge)."""
import sys, base64, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]
def opt(n, d=None):
    if n not in A: return d
    i = A.index(n); v = A[i + 1]; del A[i:i + 2]; return v
def drapeau(n):
    if n in A: A.remove(n); return True
    return False
VERSIONS = []
while '--version' in A: VERSIONS.append(opt('--version').split('='))
VERSIONS = VERSIONS or [['V3', '8140'], ['V3.1', '8141']]
CLINS, EN_PLUS = {}, {}
while '--en-plus' in A: k, v = opt('--en-plus').split(':', 1); EN_PLUS[k] = '&' + v
QUALITES, VITESSES, SENS = opt('--qualite', 'eleve').split(','), opt('--vitesse', 'lent,jeu').split(','), [int(s) for s in opt('--sens', '1').split(',')]
REMPLACE = {}
while '--remplace' in A: k, v = opt('--remplace').split('='); REMPLACE[k] = Path(v).read_text(encoding='utf-8')
CAUSES, VIVANT, D, NB, STYLE = drapeau('--causes'), drapeau('--vivant'), opt('--dossier'), int(opt('--images', '14')), opt('--style', 'doux')
if len(A) < 2: sys.exit(__doc__)
LIEU, VUES = A[0], A[1:]
ESSAIS = {'tel quel': ''}
if CAUSES: ESSAIS.update({'sans ombre': 'M.soleil.castShadow = false;', 'sans creux': '', 'détails de près': 'window.PALIER = "pres";', 'détails de loin': 'window.PALIER = "loin";', 'sans effacement': 'window.SANSCOUPE = true;'})
SERIE = """(P) => { const M = balade.monde(), R = balade.rendu, q = M.mats.coupe, C = R.domElement, pr = R.getPixelRatio(), focale = M.focale, motifs = M.mats.motifs?.value.clone(), l = C.width, h = C.height;
  const T = window.toile2D ||= document.createElement('canvas'); T.width = l; T.height = h; const g = T.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  const vue = ([de, vers, champ]) => { balade.jeu.cadrer({ de, vers, champ }); window.__pas(0);
    if (window.PALIER) for (const p of M.niveaux.fixes) if (p.paliers) { p.geo.index = p.base[0]; p.geo.setDrawRange(...p.paliers[PALIER]); }
    if (window.SANSCOUPE) { q.oeil.value.set(0, -1e4, 0); q.cible.value.set(0, -1e4, 0); }
    if (window.PALIER || window.SANSCOUPE) M.finale.rendre(R, balade.scene, balade.camera);
    g.drawImage(C, 0, 0, l, h); return g.getImageData(0, 0, l, h).data; };
  const taille = (n) => { R.setPixelRatio(n); dispatchEvent(new Event('resize')); M.focale = focale; if (M.mats.focale) M.mats.focale.value = focale; if (motifs) { M.mats.focale.value = focale * n / pr; M.mats.motifs.value.copy(motifs); M.mats.motifs.value.x *= n / pr; M.mats.motifs.value.y *= n / pr; } }; // (les barreaux peints au loin : le même regroupement dans l'image deux fois plus fine)
  let N, F;
  if (!VIVANT) { vue(P[0]); N = P.map(vue); taille(pr * 2); vue(P[0]); F = P.map(vue); taille(pr); }
  else { N = []; F = []; for (const c of P) { balade.jeu.cadrer({ de: c[0], vers: c[1], champ: c[2] }); window.__pas(1 / 30); N.push(vue(c)); taille(pr * 2); F.push(vue(c)); taille(pr); } }
  const compte = new Uint8Array(l * h); let total = 0;
  for (let k = 1; k < P.length; k++) for (let i = 0; i < l * h; i++) { let e = 0; for (let c = 0; c < 3; c++) { const j = i * 4 + c; e = Math.max(e, Math.abs(N[k][j] - F[k][j] - N[k - 1][j] + F[k - 1][j])); } if (e > 24) { compte[i]++; total++; } }
  // (ce qui change puis revient, comme scintille.py : au ralenti seulement)
  let clins = 0; for (let k = 2; k < P.length; k++) for (let i = 0; i < l * h; i++) { let d1 = 0, d2 = 0, d3 = 0; for (let c = 0; c < 3; c++) { const j = i * 4 + c, a = N[k - 2][j], b = N[k - 1][j], d = N[k][j]; d1 = Math.max(d1, Math.abs(a - b)); d2 = Math.max(d2, Math.abs(b - d)); d3 = Math.max(d3, Math.abs(a - d)); } if (d1 > 14 && d2 > 14 && d3 < 7) clins++; }
  let carte = null; if (CHALEUR) { const im = new ImageData(new Uint8ClampedArray(N[0]), l, h); for (let i = 0; i < l * h; i++) { for (let c = 0; c < 3; c++) im.data[i * 4 + c] *= 0.45; if (compte[i]) im.data[i * 4] = Math.max(im.data[i * 4], Math.min(255, 60 + compte[i] * 60)); } g.putImageData(im, 0, 0); carte = T.toDataURL('image/png').split(',')[1]; }
  return [total / (l * h * (P.length - 1)) * 100, carte, clins]; }"""
CAM = """(() => { const c = balade.camera, d = new (c.position.constructor)(); c.getWorldDirection(d); const r = d.clone().cross(c.up).normalize(); return { p: c.position.toArray(), d: d.toArray(), r: r.toArray(), champ: c.fov }; })()"""
def une(c):
    (nom, port), q = c; R = {}
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        p = nav.new_page(viewport={'width': 960, 'height': 540}); fautes = []
        p.on('pageerror', lambda e: fautes.append(str(e)[:200])); p.on('console', lambda m: fautes.append(m.text[:200]) if m.type == 'error' and 'Shader' in m.text else None)
        p.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); let g = 12345; Math.random = () => (g = g * 16807 % 2147483647) / 2147483647;")
        for k, v in (REMPLACE.items() if nom == 'essai' else ()): p.route(f'**/{k}*', lambda rt, rq, v=v: rt.fulfill(body=v, content_type='text/javascript; charset=utf-8'))
        for essai, js in ESSAIS.items():
            p.goto(f'http://localhost:{port}/balade/?lieu={LIEU}&perso=fille&langue=fr&compagnon=kon&demo&style={STYLE}&qualite={q}&heure=15&meteo=clair&graine=7{"" if VIVANT else "&vent=0&rencontre=non&gele=oui"}{EN_PLUS.get(nom, "")}' + ('&creux=0' if essai == 'sans creux' else ''))
            p.wait_for_function('window.__pret === true', timeout=90000)
            # (V4.1, --en-plus V4.1:chantier=oui : le décor des ouvriers, ses versions légères comprises, qui arrivent quelques secondes après l'ouverture)
            if 'chantier=oui' in EN_PLUS.get(nom, ''): p.wait_for_timeout(5000); p.evaluate('async () => { await balade.monde().complet; }')
            p.evaluate('() => { const M = balade.monde(); balade.jeu.cacherVoyageur(true); ' + js + ' }')
            for v in VUES:
                n, spec = v.split('=')
                if ':' in spec: de, vers = [[float(t) for t in s.split(',')] for s in spec.split(':')]; c0 = p.evaluate("([d, v]) => { balade.jeu.cadrer({ de: d, vers: v, champ: 45 }); window.__pas(0); window.__pas(0); return " + CAM + "; }", [de, vers])
                else: x, z, cap = [float(t) for t in spec.split(',')]; c0 = p.evaluate("([x, z, c]) => { balade.jeu.cadrer(null); balade.jeu.placer(x, z, c); balade.jeu.cameraDerriere(0); for (let i = 0; i < 30; i++) window.__pas(1 / 60); return " + CAM + "; }", [x, z, cap])
                for vit in VITESSES:
                    for s in SENS:
                        pas = (0.003 if vit == 'lent' else 0.1) * s; P = []
                        for k in range(NB): d = [c0['p'][i] + c0['r'][i] * pas * k for i in range(3)]; P.append([d, [d[i] + c0['d'][i] * 20 for i in range(3)], c0['champ']])
                        R[essai, n, vit, s], carte, CLINS[nom, q, essai, n, vit, s] = p.evaluate(SERIE.replace('CHALEUR', 'true' if D else 'false').replace('VIVANT', 'true' if VIVANT else 'false'), P)
                        if carte: Path(D).mkdir(parents=True, exist_ok=True); (Path(D) / f'{LIEU}-{n}-{vit}{s:+d}-{q}-{nom}-{essai.replace(" ", "_")}.png').write_bytes(base64.b64decode(carte))
        nav.close()
    return R, fautes
if __name__ == '__main__':
    t0 = time.time(); C = [(v, q) for q in QUALITES for v in VERSIONS]
    with ThreadPoolExecutor(3) as ex: R = dict(zip([(v[0], q) for v, q in C], ex.map(une, C)))
    for k, (_, f) in R.items():
        if f: sys.exit(f'{k} : une erreur dans la page, la mesure ne vaut rien : {f[0]}')
    print(f'{LIEU} : pixels qui grésillent, en % de l’image, par image')
    for q in QUALITES:
        for (e, n, vit, s) in R[VERSIONS[0][0], q][0]: print(f'  {q:9} {n:10} {vit:5} {s:+d} {e if CAUSES else "":18}' + ' | '.join(f'{v[0]} {R[v[0], q][0][e, n, vit, s]:.3f}' + (f' ({CLINS[v[0], q, e, n, vit, s]} clins)' if vit == 'lent' else '') for v in VERSIONS))
    print(f'{time.time() - t0:.0f} s')
