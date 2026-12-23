"""La grille de tests de la V2 (instructions/Monde-vivant-V2/Tests) : recopie Recette.csv et Mesures.csv (jamais modifiés) dans Recette-suivi.csv et Mesures-suivi.csv, avec les résultats ci-dessous.
  python -X utf8 outils/balade/recette_v2.py [mesures.json …]   (les fichiers --json de promenade_v2.py ; « avant » dans le nom : la version d'avant la V2)"""
import csv, json, sys
from pathlib import Path
T = Path(__file__).resolve().parents[2] / 'instructions/Monde-vivant-V2/Tests'
PC, NAV = 'PC Windows 11, Radeon RX 7900 GRE', 'Edge sans fenêtre (Playwright)'
V, V2, V3 = 'V2, lot 1 (mode développeur)', 'V2, lot 2 (mode développeur)', 'V2, lot 3 (mode développeur)'  # (les mesures du lot 2 : des fichiers « l2-… » ; son « avant » est le lot 1)
LOT3 = {'O01', 'O02', 'O03', 'O04', 'O06', 'O07', 'O08'}  # (les mesures du lot 3 : des fichiers « l3-… »)
LOT2 = {'T02', 'T03', 'T05', 'T06', 'A01', 'A02', 'A04', 'S01', 'S02', 'S04', 'B01', 'Y02', 'Y03', 'Y04', 'Y05'}
C, A, N = 'Conforme', 'À corriger', 'Non testé'
# id : (statut, résultat observé, preuve ou anomalie)
R = json.loads((T / 'recette-resultats.json').read_text(encoding='utf-8')) if (T / 'recette-resultats.json').exists() else {}
def lire(f):
    with open(T / f, encoding='utf-8-sig', newline='') as h: return list(csv.reader(h, delimiter=';'))
def ecrire(f, L):
    with open(T / f, 'w', encoding='utf-8-sig', newline='') as h: csv.writer(h, delimiter=';').writerows(L)
L = lire('Recette.csv')
for l in L[1:]:
    if l[0] in R: l[5], l[8], l[9] = R[l[0]]; l[6], l[7] = (V3 if l[0] in LOT3 else V2 if l[0] in LOT2 else V, f'{PC} ; {NAV}') if l[5] != N else ('', '')
ecrire('Recette-suivi.csv', L)
print({s: sum(l[5] == s for l in L[1:]) for s in (C, A, N)})
M = lire('Mesures.csv'); tete, reste = M[0], M[1:]
fait = []
NOMS = {'nagoro': 'Nagoro', 'tsubosaka': 'Tsubosaka-dera', 'itsukushima': 'Itsukushima', 'beppu': 'Beppu', 'iiyama': 'Iiyama'}
for f in [a for a in sys.argv[1:] if not a.startswith('--')]:
    avant = 'avant' in Path(f).name
    for d in json.loads(Path(f).read_text(encoding='utf-8')):
        v, mode, lieu = 'Actuelle' if avant else 'V2', {'equilibre': 'Fixe', 'auto': 'Adaptatif', 'eco': 'Économie de batterie'}[d['qualite']], NOMS[d['lieu']]
        fr = lambda x: '' if x is None else str(x).replace('.', ',')
        fait.append([C if not d['sous29'] and not d['pauses'] else A, v, mode, lieu, 'Parcours', d['passe'], 60, PC + ' (processeur ralenti 4 fois)', NAV, V3 if Path(f).name.startswith('l3-') else ('8de8f75' if avant else V2) if Path(f).name.startswith('l2-') else '89aabc9' if avant else V, 'trajet type' + (f" ; {d['essai']}" if d['essai'] else ' ; heure et temps du jeu'), 'sur place, cache vide', f"finesse {fr(d['finesse'][0])}",
                     fr(round(100 * d['finesse'][1] / max(d['finesse'])) if d['finesse'] else None), 100, fr(d['ips']), fr(d['p95']), d['sous29'], d['pauses'], fr(d['pret']), fr(d['octets']), fr(d['memoire'][0]), fr(d['memoire'][1]), f"processeur {fr(d['processeur'])} ms par image, dont code {fr(d['script'])} ms ; pire image {fr(d['pire'])} ms" + (' ; pauses non retrouvées aux passages suivants' if d['pauses'] else '')])
def cle(l): return (l[1], l[2], l[3] if l[3] == 'Nagoro' else 'autre', l[4], str(l[5]))
# (--ajouter : garde les passages déjà mesurés, et ajoute ceux-ci)
if '--ajouter' in sys.argv: fait = [l for l in lire('Mesures-suivi.csv')[1:] if l[0] in (C, A)] + fait
pris = {cle([None, *f[1:]]) for f in fait if ';' not in f[10].replace(' ; heure et temps du jeu', '')}
for l in reste:
    if l[3].startswith('Lieu le plus'): l[3] = 'Tsubosaka-dera (le plus coûteux)'
ecrire('Mesures-suivi.csv', [tete] + fait + [l for l in reste if cle(l) not in pris])
print(len(fait), 'passages mesurés')
