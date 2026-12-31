# -*- coding: utf-8 -*-
"""Refait une sculpture de la balade : python -X utf8 outils/balade/blender/fabriquer.py oni DOSSIER_DE_TRAVAIL [--rendu] [--jeu]
1. les peaux, d'après la description de la forme (oni.py : des volumes fondus les uns dans les autres), une par processus ; 2. dans Blender, sans fenêtre : lissage, allègement, version de
loin, et le compte des morceaux de chaque pièce ; modele.blend reste dans le dossier de travail, ouvrable à la main ; --rendu : planche.jpg, six vues ; 3. --jeu : site/balade/sculptures/oni.js.
Une forme organique (un personnage, une statue, un animal, un arbre, un rocher) : un seul morceau, aucun bord ouvert."""
import sys, os, pickle, subprocess, importlib, inspect
from concurrent.futures import ProcessPoolExecutor
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
BLENDER = os.environ.get('BLENDER', 'D:/Applis/Blender/blender.exe')
def une(q):
    nom, cle = q; m = importlib.import_module(nom).G[cle]['m']; return cle, (importlib.import_module('sculpture').calculer(*m) if callable(m[0]) else m)
if __name__ == '__main__':
    nom, D = sys.argv[1:3]; nom, _, partie = nom.partition(':'); fichier = f'{nom[:-1]}-{partie}' if partie not in ('', 'commun') else nom
    if partie: os.environ['PARTIE'] = partie  # (fontaines:udo : une partie d'une description, dans son propre fichier, sculptures/fontaine-udo.js)
    O = importlib.import_module(nom); os.makedirs(D, exist_ok=True); D = os.path.abspath(D).replace(os.sep, '/')
    with ProcessPoolExecutor(5) as ex: P = dict(ex.map(une, [(nom, k) for k in O.G]))
    fin = f'SIEGE = {O.SIEGE}\n' + inspect.getsource(O.finesse) if hasattr(O, 'finesse') else None; propre = lambda k: k.rstrip('_')
    F = {propre(k): dict(v=P[k][0], t=P[k][1], n=g['n'], miettes=O.MIETTES.get(k, 0), lisser=O.LISSER.get(k, 1), finesse=fin if k == 'peau' else None, couleur=O.COULEURS[k], decale=getattr(O, 'DECALE', {}).get(k, 0)) for k, g in O.G.items()}
    pickle.dump(dict(formes=F, loin={propre(k): n for k, n in O.LOIN.items()}, vues=O.VUES), open(D + '/brut.pkl', 'wb'))
    r = subprocess.run([BLENDER, '--background', '--factory-startup', '--python', ICI + '/alleger.py', '--', D] + (['rendu'] if '--rendu' in sys.argv else []), capture_output=True, text=True, encoding='utf-8', errors='replace')
    print('\n'.join(l for l in (r.stdout + r.stderr).splitlines() if l.startswith(('FORME', 'TOTAL')) or 'Error' in l or ', line ' in l))
    if '--rendu' in sys.argv:
        from PIL import Image
        I = [Image.open(f'{D}/r_{v[0]}.png').convert('RGB') for v in O.VUES]; w, h = I[0].size; p = Image.new('RGB', (3 * w, -(-len(I) // 3) * h))
        for i, im in enumerate(I): p.paste(im, (i % 3 * w, i // 3 * h))
        p.save(D + '/planche.jpg', quality=90)
    subprocess.run([sys.executable, '-X', 'utf8', ICI + '/exporter.py', nom, D, os.path.join(ICI, '../../../site/balade/sculptures', fichier + '.js') if '--jeu' in sys.argv else D + '/' + fichier + '.js'], check=True)
