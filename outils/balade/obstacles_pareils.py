# -*- coding: utf-8 -*-
"""Les obstacles (site/balade/monde.js) répondent-ils exactement comme ceux d'une autre version ? Pour une réécriture qui ne doit rien changer (V4.1, 2026-12-28 : libre, sans objets
jetables). Dans la page de chaque lieu, un second monde est fait avec le monde.js de l'autre version, sur les mêmes murs, cercles et surfaces ; puis des milliers de points au hasard, là où
l'on peut marcher et tout contre les obstacles, à plusieurs hauteurs, avec et sans pas : libre, visee, hauteur et enferme doivent rendre la même chose, au dernier chiffre près.
    python -X utf8 -u outils/balade/obstacles_pareils.py [lieu1,lieu2] [--port 8123] --ref 8143 [--points 40000]"""
import sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
TOUS = 'itsukushima,aogashima,gokayama,himeji,takachiho,kinkakuji,beppu,motonosumi,sanjubutsu,udo,yakushima,tottori,tsubosaka,iiyama,dogo,isaniwa,nagoro'
LIEUX = (ARGS[0] if ARGS and not ARGS[0].startswith('-') else TOUS).split(','); PORT, REF, N = opt('--port', '8123'), opt('--ref'), int(opt('--points', '40000'))
if not REF: sys.exit(__doc__)
AVANT = urllib.request.urlopen(f'http://localhost:{REF}/balade/monde.js').read().decode('utf-8')
# (les deux versions reçoivent les mêmes appels : la nouvelle est celle du jeu ; l'ancienne naît en même temps qu'elle, et tout ce qu'on ajoute à l'une s'ajoute à l'autre)
DOUBLE = """
import { creerMonde as creerAncien } from '%s';
export function creerMonde(q) {
  const ici = creerNouveau(q), avant = creerAncien(q);
  const double = {};
  for (const [k, v] of Object.entries(Object.getOwnPropertyDescriptors(ici))) {
    if (typeof v.value === 'function' && !['libre', 'visee', 'hauteur', 'enferme', 'abri'].includes(k)) double[k] = (...a) => { avant[k](...a); return ici[k](...a); };
    else Object.defineProperty(double, k, v);
  }
  self.__mondes = [ici, avant];
  return double;
}
"""
# (les listes sont recopiées : des lieux retouchent un obstacle après l'avoir posé — le pied élargi des arbres, une porte qui s'ouvre —, et l'ancienne ne le verrait pas)
ESSAI = """(N) => { const [A, B] = self.__mondes, L = ['surfaces', 'cercles', 'murs', 'blocs', 'toits'].forEach((k) => { B[k].length = 0; B[k].push(...A[k]); }), M = balade.monde(), f = M.lieu.etendue.fin; let g = 7; const H = () => (g = g * 16807 %% 2147483647) / 2147483647, D = [0, 0, 0, 0], libres = [0, 0]; let points = 0;
  const pres = [[balade.etat.x, balade.etat.z], ...M.passants.map((p) => [p.etat.x, p.etat.z])];
  const v3 = (x, y, z) => ({ x, y, z });
  for (let k = 0; k < N; k++) { const c = pres[k %% pres.length], loin = k %% 3; let x = loin ? c[0] + (H() - 0.5) * 24 : f.x0 + H() * (f.x1 - f.x0), z = loin ? c[1] + (H() - 0.5) * 24 : f.z0 + H() * (f.z1 - f.z0);
    const y = A.hauteur(x, z, H() < 0.5 ? Infinity : M.lieu.terrain(x, z) + H() * 4) + (H() < 0.2 ? (H() - 0.5) * 1.5 : 0), a = H() * 6.283, l = H() * 0.4, depuis = H() < 0.6 ? [x - Math.cos(a) * l, z - Math.sin(a) * l] : null, autres = H() < 0.3 ? [[x + H() - 0.5, z + H() - 0.5, 0.3]] : [];
    const p = A.libre(x, z, y, autres, depuis), q = B.libre(x, z, y, autres, depuis); points++; if (p !== q) D[0]++; libres[p ? 1 : 0]++;
    if (!Object.is(A.hauteur(x, z, y), B.hauteur(x, z, y))) D[1]++;
    if (k %% 4 === 0) { const cp = Math.cos(H() - 0.3), o = v3(x, y + 1.15, z), d = v3(Math.sin(a) * cp, Math.sqrt(1 - cp * cp), Math.cos(a) * cp); if (!Object.is(A.visee(o, d, 6), B.visee(o, d, 6))) D[2]++; }
    if (k %% 200 === 0 && A.enferme(x, z, y) !== B.enferme(x, z, y)) D[3]++; }
  return { points, libres, D }; }""".replace('%%', '%')
def un(lieu):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']); p = nav.new_context(viewport={'width': 390, 'height': 780}).new_page(); err = []; p.on('pageerror', lambda e: err.append(str(e)[:200]))
        p.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui');")
        p.route('**/balade/monde-avant.js', lambda r, _: r.fulfill(body=AVANT, content_type='text/javascript'))
        neuf = urllib.request.urlopen(f'http://localhost:{PORT}/balade/monde.js').read().decode('utf-8'); assert neuf.count('export function creerMonde(') == 1
        p.route('**/balade/monde.js*', lambda r, _: r.fulfill(body=neuf.replace('export function creerMonde(', 'function creerNouveau(') + DOUBLE % f'http://localhost:{PORT}/balade/monde-avant.js', content_type='text/javascript'))
        p.goto(f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&graine=7&heure=10&meteo=clair'); p.wait_for_function('window.__pret === true', timeout=120000)
        r = p.evaluate(ESSAI, N); nav.close(); return lieu, r, err
bon = True
with ThreadPoolExecutor(3) as ex:
    for lieu, r, err in ex.map(un, LIEUX):
        ok = not sum(r['D']) and not err and min(r['libres']) > 0; bon &= ok
        print(f"{'ok ' if ok else 'NON'} {lieu:12} {r['points']} points ({r['libres'][1]} libres, {r['libres'][0]} non) ; réponses différentes : libre {r['D'][0]}, hauteur {r['D'][1]}, caméra {r['D'][2]}, enfermé {r['D'][3]} {err or ''}", flush=True)
print('les mêmes obstacles' if bon else 'DES RÉPONSES DIFFÉRENTES')
