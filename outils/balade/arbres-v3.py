"""Contrôle du bois et des couvertures dans le style doux, sans lancer le rendu.
python outils/balade/arbres-v3.py --sortie ../mes-controles --lieux nagoro,itsukushima --paliers pres,moyen,loin
Le serveur local doit servir site/ sur le port 8123. Les fichiers existants sont protégés.
"""
from pathlib import Path
import argparse, json, re, sys
from playwright.sync_api import sync_playwright
ICI = Path(__file__).resolve().parent
def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--sortie',type=Path,required=True)
    ap.add_argument('--port',type=int,default=8123)
    ap.add_argument('--lieux',type=str,default='')
    ap.add_argument('--paliers',type=str,default='pres')
    ap.add_argument('--vent',type=float,default=0,help='en mètres : les arbres décalés par le vent, contre les couvertures (0,35 : le plus fort)')
    ap.add_argument('--navigateur')
    args=ap.parse_args()
    source=(ICI.parents[1]/'site/balade/lieux-infos.js').read_text(encoding='utf-8')
    lieux=re.findall(r'^  ([a-z0-9_-]+): \{',source,re.M)
    ids=args.lieux.split(',') if args.lieux else lieux
    paliers=args.paliers.split(',')
    if not ids or not set(ids)<=set(lieux) or not set(paliers)<={'pres','moyen','loin'}:ap.error('Lieu ou palier absent du jeu.')
    args.sortie.mkdir(parents=True,exist_ok=True)
    js=(ICI/'arbres-v3.js').read_text(encoding='utf-8')
    nav=dict(executable_path=args.navigateur) if args.navigateur else (dict(channel='msedge') if sys.platform=='win32' else {})
    with sync_playwright() as pw:
        b=pw.chromium.launch(**nav,headless=True)
        for lieu in ids:
            for palier in paliers:
                p=b.new_page()
                try:
                    p.goto(f'http://127.0.0.1:{args.port}/balade/balade.css')
                    p.evaluate("localStorage.setItem('modeDev','oui')")
                    r=p.evaluate(js,{'lieu':lieu,'palier':palier,'vent':args.vent})
                    with (args.sortie/f'{lieu}-{palier}.json').open('x',encoding='utf-8') as f:json.dump(r,f,ensure_ascii=False,indent=2)
                    print(lieu,palier,r['arbres'],'arbres,',r['toits'],'couvertures,',len(r['alertes']),'contacts dont',sum('toit' in a['type'] for a in r['alertes']),'avec une couverture',flush=True)
                finally:p.close()
        b.close()
if __name__=='__main__':main()
