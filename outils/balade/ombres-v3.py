"""Diagnostic local des ombres en mode démo. Servir site/ sur le port 8123."""
import argparse, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

def verifier(p, port):
    p.add_init_script("localStorage.setItem('modeDev','oui')")
    p.goto(f'http://127.0.0.1:{port}/balade/?lieu=nagoro&demo&style=doux&compagnon=kon&perso=fille&langue=fr&heure=15&meteo=clair&graine=7&rencontre=non&qualite=eco', wait_until='domcontentloaded')
    p.wait_for_function('window.__pret === true', timeout=150000)
    return p.evaluate(Path(__file__).with_suffix('.js').read_text(encoding='utf-8'))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--port', type=int, default=8123)
    ap.add_argument('--navigateur')
    args=ap.parse_args()
    nav=dict(executable_path=args.navigateur) if args.navigateur else (dict(channel='msedge') if sys.platform=='win32' else {})
    with sync_playwright() as pw:
        b=pw.chromium.launch(**nav,headless=True)
        try:
            p=b.new_page(viewport=dict(width=720,height=406),device_scale_factor=1,has_touch=True)
            mesures=verifier(p,args.port)
            print(json.dumps(mesures,ensure_ascii=False,indent=2))
            if any(not m['dansCarte'] or m['retardMetres']>1.5 for m in mesures):
                sys.exit(1)
        finally:
            b.close()
