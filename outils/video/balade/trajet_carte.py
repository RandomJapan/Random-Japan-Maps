"""La vraie carte, à la fin de l'annonce « 17 vrais lieux, une seule caméra » (plan-trajet.md) :
    python outils/video/balade/trajet_carte.py prise    # la caméra au-dessus d'Aogashima (60 images/s) : public/rushes/tj-carte.mp4
    python outils/video/balade/trajet_carte.py --ex     # les deux pour « Explore Japan with this game » : Itsukushima, ex-carte.mp4 et ex-fiche.*
    python outils/video/balade/trajet_carte.py fiche    # la fiche du lieu, nette (×6), et la place de son bouton « Visit in 3D » : public/ui/tj-fiche.*
Le site : python outils/balade/serveur.py --port 8161. La fiche est la vraie ; seul son papier est prolongé sous les boutons (padding), pour
que l'image reste pleine quand on s'approche du bouton.
"""
import json
import os
import sys
from pathlib import Path

os.environ.setdefault('SITE_LOCAL', 'http://localhost:8161')
from playwright.sync_api import sync_playwright  # noqa: E402

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / 'halloween'))
from rushes import tourner  # noqa: E402

PUBLIC = ICI.parents[2] / 'videos' / 'balade' / 'public'
DATE = '2027-01-06'  # (ni calendrier de l'Avent, ni décor de fête)
REGLAGES = {'scripts': ['balade/trajet_carte.js'], 'sortie': PUBLIC / 'rushes', 'halloween': False, 'heure': '11:30', 'date': DATE, 'page': (540, 960), 'echelle': 2}
K, H, SOUS = 6, 1500, 540  # la finesse de la fiche, la hauteur de la page, le papier ajouté sous les boutons (px)


def fiche(nav, lieu='aogashima', nom='tj', plan_montage='trajet-fiche'):
    (PUBLIC / 'ui').mkdir(parents=True, exist_ok=True)
    c = nav.new_context(viewport={'width': 540, 'height': 960}, device_scale_factor=K)
    c.add_init_script("""localStorage.setItem('aideVue','1');localStorage.setItem('langue','en');localStorage.setItem('modeDev','non');localStorage.setItem('qualite',JSON.stringify({niveau:'economie',impose:'economie'}))""")
    p = c.new_page(); p.goto(f"{os.environ['SITE_LOCAL']}/?heure=11:30&date={DATE}&points=non")
    p.wait_for_function("window.carte && document.getElementById('chargement').classList.contains('fini')", timeout=60000)
    p.evaluate("carte.setPixelRatio(0.5); location.hash = '#" + lieu + "'"); p.wait_for_selector('#fiche.ouverte'); p.wait_for_timeout(2500)
    lire = lambda s: p.evaluate("(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }", s)
    avant = {'fiche': lire('#fiche'), 'bouton': [b for b in p.evaluate("[...document.querySelectorAll('#fiche a, #fiche button')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), [r.x, r.y, r.width, r.height]]; })") if b[0] == 'Visit in 3D'][0][1]}
    # la même fiche, son papier prolongé vers le bas ; tout le reste de la page caché
    p.set_viewport_size({'width': 540, 'height': 960 + SOUS})
    p.add_style_tag(content=f"""html, body {{ background: transparent !important; }} body > *:not(#fiche):not(:has(#fiche)) {{ visibility: hidden !important; }} #carte, .maplibregl-map {{ visibility: hidden !important; }}
      #fiche {{ visibility: visible !important; transition: none !important; height: {avant['fiche'][3] + SOUS}px !important; max-height: none !important; }} #fiche-defil {{ max-height: none !important; }}""")
    p.wait_for_timeout(900)
    r = lire('#fiche'); clip = {'x': 0, 'y': max(0, r[1] - 12), 'width': 540, 'height': 960 + SOUS - max(0, r[1] - 12)}
    p.screenshot(path=str(PUBLIC / f'ui/{nom}-fiche.png'), omit_background=True, clip=clip)
    apres = [b for b in p.evaluate("[...document.querySelectorAll('#fiche a, #fiche button')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), [r.x, r.y, r.width, r.height]]; })") if b[0] == 'Visit in 3D'][0][1]
    plan = {'page': avant, 'image': [clip['width'], clip['height']], 'fiche': [r[0], r[1] - clip['y'], r[2], r[3]], 'bouton': [apres[0], apres[1] - clip['y'], apres[2], apres[3]], 'finesse': K}
    (PUBLIC / f'ui/{nom}-fiche.json').write_text(json.dumps(plan, indent=1), encoding='utf-8'); print(plan); c.close()
    (ICI / f'montage/src/{plan_montage}.json').write_text(json.dumps(plan, indent=1), encoding='utf-8')


if __name__ == '__main__':
    ex = '--ex' in sys.argv; quoi = [a for a in sys.argv[1:] if a != '--ex'] or ['prise', 'fiche']
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        if 'prise' in quoi: tourner(nav, 'ex-carte' if ex else 'tj-carte', REGLAGES, vertical=True, ips=60)
        if 'fiche' in quoi: fiche(nav, *(('itsukushima-jinja', 'ex', 'explorer-fiche') if ex else ()))
        nav.close()
