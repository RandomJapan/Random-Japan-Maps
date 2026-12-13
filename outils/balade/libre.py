# -*- coding: utf-8 -*-
"""La carte de ce qui est libre dans un rectangle d'un lieu, en texte : pour y poser quelque chose (un cercle de sumo, une estrade, un étal).
« . » libre, « # » pris, « ~ » libre mais le sol y monte ou y descend de plus de 12 cm par rapport au centre du rectangle ; par-dessus :
P un passant, R un point de la ronde d'un passant, a une action, b un banc, M Bunbuku, S Sumi, D le départ. x vers la droite, z vers le bas.
    python outils/balade/libre.py --lieu isaniwa X0 X1 Z0 Z1 [--pas 0.5]"""
import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, __file__.rsplit('\\', 1)[0].rsplit('/', 1)[0])
from commun import Balade, opt, ARGS
sys.stdout.reconfigure(encoding='utf-8')
LIEU = opt('--lieu') or sys.exit(__doc__)
# (les quatre nombres : ce qui ne suit pas une option — « --port 8127 » n'en est pas un)
nombres = []
for i, a in enumerate(ARGS):
    if i and ARGS[i - 1].startswith('--'): continue
    try: nombres.append(float(a))
    except ValueError: pass
PAS = float(opt('--pas', '0.5'))
if len(nombres) < 4: sys.exit(__doc__)
X0, X1, Z0, Z1 = nombres[:4]

JS = """
([X0, X1, Z0, Z1, PAS]) => {
  const M = balade.monde(), L = M.lieu, monde = L.monde;
  const yc = monde.hauteur((X0 + X1) / 2, (Z0 + Z1) / 2, 200);
  const lignes = [];
  for (let z = Z0; z <= Z1 + 1e-6; z += PAS) {
    let s = '';
    for (let x = X0; x <= X1 + 1e-6; x += PAS) {
      const y = monde.hauteur(x, z, yc + 0.5);
      s += !monde.libre(x, z, y) ? '#' : Math.abs(y - yc) > 0.12 ? '~' : '.';
    }
    lignes.push(s);
  }
  const pts = [];
  for (const p of M.passants) { pts.push(['P', p.etat.x, p.etat.z, p.id]); for (const r of (p.ronde || [])) pts.push(['R', r[0], r[1], p.id]); }
  for (const i of L.interactions) if (i.x != null && !i.passant) pts.push(['a', i.x, i.z, i.id]);
  for (const b of (L.bancs || [])) pts.push(['b', (b.de[0] + b.a[0]) / 2, (b.de[1] + b.a[1]) / 2, 'banc']);
  if (L.marchand) pts.push(['M', L.marchand.x, L.marchand.z, 'Bunbuku']);
  if (L.peintre) pts.push(['S', L.peintre.x, L.peintre.z, 'Sumi']);
  pts.push(['D', L.depart.x, L.depart.z, 'départ']);
  return { lignes, pts, yc };
}
"""
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU)
    r = b.p.evaluate(JS, [X0, X1, Z0, Z1, PAS])
    b.nav.close()
grille = [list(l) for l in r['lignes']]
dedans = []
for c, x, z, nom in r['pts']:
    i, j = round((x - X0) / PAS), round((z - Z0) / PAS)
    if 0 <= j < len(grille) and 0 <= i < len(grille[0]):
        grille[j][i] = c
        dedans.append(f'{c} {nom} ({x:.1f}, {z:.1f})')
print(f'{LIEU} : x {X0} → {X1}, z {Z0} → {Z1}, un caractère = {PAS} m ; le sol au centre : {r["yc"]:.2f} m')
print('      ' + ''.join(str(int(abs(X0 + k * PAS)) % 10) if abs((X0 + k * PAS) - round(X0 + k * PAS)) < 1e-6 else ' ' for k in range(len(grille[0]))))
for j, l in enumerate(grille):
    print(f'{Z0 + j * PAS:6.1f} ' + ''.join(l))
print('\n'.join(sorted(set(dedans))))
