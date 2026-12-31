# -*- coding: utf-8 -*-
"""Filme les prises de « Explore Japan with this game » (explorer.js, plan-explorer.md) : la balade jouée sur un téléphone, avec ses vrais boutons.

    python outils/balade/serveur.py --port 8161                          (le site, à laisser ouvert)
    python outils/video/balade/explorer.py [prises…] [--brouillon]       → videos/balade/public/rushes/ex-*.mp4 (brouillon : une planche)
Comme rushes.py (la page au ralenti, une image tous les 1/60 s de film), quatre prises à la fois, et la scène jouée en temps réel
jusqu'au moment à filmer (preparer). explorer.json note quand les pieds du voyageur se posent : le montage coupe dessus."""
import base64, json, re, shutil, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
import rushes as R  # noqa: E402

PORT = 8161
TOUTES = ['bois', 'heron', 'cornes', 'renard', 'serviette', 'etoiles', 'tengu', 'mino', 'ailes', 'cormoran', 'loup', 'kakashi', 'carquois', 'ombrelle', 'shamisen', 'magatama', 'yamabushi', 'kabuto', 'armure']


def tenue(lieu, **t):
    """Le voyageur habillé de ce qu'on gagne dans ce lieu (tous ses tampons faits)."""
    return {'baladeTampons': {lieu: ['a', 'b', 'c', 'd', 'e', 'f']}, 'baladeTenue': {'fille': t}, 'baladeTenuesVues': TOUTES, 'baladeAchats': R.TOUT_ACHETE['baladeAchats'], 'baladeMarchandVu': 'oui'}


PRISES = {
    'ex-itsukushima': dict(lieu='itsukushima'),
    'ex-himeji': dict(lieu='himeji', stockage=tenue('himeji', habit='armure', tete='kabuto')),
    'ex-motonosumi': dict(lieu='motonosumi', stockage=tenue('motonosumi', tete='renard')),
    'ex-tottori': dict(lieu='tottori', stockage=tenue('tottori', main='ombrelle')),
    'ex-iiyama': dict(lieu='iiyama', stockage=tenue('iiyama', yeux='tengu')),
    'ex-kinkakuji': dict(lieu='kinkakuji', stockage=tenue('kinkakuji', dos='ailes', habit='kimonoOr')),
    'ex-mino': dict(lieu='gokayama', stockage=tenue('gokayama', dos='mino', habit='yukata')),
    'ex-amis': dict(lieu='itsukushima', compagnon=None, ui='jeu', stockage=R.TOUT_ACHETE),
    **{n: dict(lieu=l, ui='jeu') for n, l in [('ex-gokayama', 'gokayama'), ('ex-bouddhas', 'sanjubutsu'), ('ex-nagoro', 'nagoro'), ('ex-dogo-jour', 'dogo'), ('ex-barque', 'takachiho'), ('ex-gorge', 'takachiho'), ('ex-planche', 'tottori'), ('ex-sumo', 'himeji'), ('ex-tampon', 'itsukushima')]},
    'ex-igloo': dict(lieu='iiyama', stockage=R.IIYAMA_VU), 'ex-fondue': dict(lieu='iiyama', stockage={'baladeTampons': {'iiyama': ['jinja']}}),
    'ex-tenues': dict(lieu='itsukushima', ui='jeu', stockage={**R.TOUT_ACHETE, 'baladeTenuesVues': TOUTES}),
    'ex-feux': dict(lieu='himeji'),
}
PRISES['ex-sumo'] |= dict(stockage={'baladeRole': {'sumoVu': 2}}, css='.arene { top: 236px !important; } .mini-carte, .joystick, .bouton-a { display: none !important; } :root { --bas: 128px !important; }')
PRISES['ex-amis']['css'] = ':root { --bas: 88px !important; } body.tactile .joystick, body.tactile .bouton-a { bottom: 20px !important; }'
PRISES['ex-tampon']['css'] = '.mini-carte { display: none !important; }'
PRISES['ex-tenues']['css'] = '.mini-carte { display: none !important; } .garde-robe { bottom: 134px !important; max-height: 252px !important; }'
# Le jeu tel qu'on le tient : le joystick, le bouton A (à gauche des boutons de TikTok, au-dessus de sa légende), le plan du lieu sous la carte à tampons du montage
CSS = {'rien': R.CSS['rien'] + '.mini-carte { display: none !important; }',
       'jeu': """.titre, .boutons-haut, .aide, .rappel-compagnon, .bulle-action { display: none !important; }
:root { --bas: 262px !important; }
body.tactile .bouton-a { right: 100px !important; }
.bouton-a.appui-film { transform: translateY(3px); box-shadow: 0 1px 0 var(--rouge-fonce), 0 1px 0 3px var(--encre) !important; }
body.tactile .mini-carte { top: 236px !important; right: 24px !important; }
.chrono { top: 236px !important; left: 28px !important; transform: none !important; }
.appui-film { filter: brightness(0.92); }
"""}


def tourner(nom, brouillon):
    r = {'compagnon': 'kon', 'stockage': {}, 'ui': 'rien', **PRISES[nom]}; facteur, ips, echelle = (0.5, 15, 1) if brouillon else (0.07, 60, 2); t0 = time.time()
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        ctx = nav.new_context(viewport={'width': 540, 'height': 960}, device_scale_factor=2, has_touch=True, is_mobile=True)
        st = {'langue': 'en', 'baladePerso': 'fille', 'baladeMusique': 'non', 'baladeSon': 'non', **r['stockage']}
        ctx.add_init_script('try { localStorage.clear(); ' + ''.join(f'localStorage.setItem({json.dumps(k)}, {json.dumps(v if isinstance(v, str) else json.dumps(v))}); ' for k, v in st.items()) + '} catch {}')
        ctx.add_init_script(f'window.__FACTEUR_RALENTI = {facteur};'); ctx.add_init_script((R.RACINE / 'outils/video/ralenti.js').read_text(encoding='utf-8')); ctx.add_init_script(R.GRAINE)
        ctx.route(re.compile(r'goatcounter|inkami\.art'), lambda q: q.abort())
        # (le feu d'artifice : une gerbe posée où et quand on veut, de la couleur voulue, au lieu du programme au hasard du jeu)
        ctx.route('**/feux.js*', lambda q: q.fulfill(content_type='text/javascript; charset=utf-8', body=(R.RACINE / 'site/balade/feux.js').read_text(encoding='utf-8').replace('actif: () =>', 'poser: eclater, actif: () =>', 1).replace('const c = hasard(COULEURS)', 'const c = COULEURS[globalThis.__teinte] ?? hasard(COULEURS)', 1)))
        p = ctx.new_page(); p.on('console', lambda m: print(nom, m.text, flush=True) if m.text.startswith('sumo') else None); p.on('pageerror', lambda x: print(nom, 'erreur page :', x, flush=True))
        p.goto(f"http://localhost:{PORT}/balade/?lieu={r['lieu']}&perso=fille&langue=en" + (f"&compagnon={r['compagnon']}" if r['compagnon'] else '') + (f"&heure={r['heure']}" if 'heure' in r else '')); p.wait_for_function('window.__pret === true', timeout=90000)
        p.add_style_tag(content=CSS[r['ui']] + r.get('css', ''))
        if r['compagnon']:
            for _ in range(40):
                p.wait_for_timeout(150)
                if p.evaluate("balade.etat.mode === 'jeu' && document.querySelector('.dialogue').hidden"): break
                p.keyboard.press('KeyE')
        p.evaluate(f"window.__PRISE = 'it-plage'; window.__PRISE_EX = {json.dumps(nom)}")
        for f in ('plans.js', 'explorer.js'): p.add_script_tag(content=(ICI / f).read_text(encoding='utf-8'))
        p.evaluate('window.__film.preparer()')
        cdp = ctx.new_cdp_session(p); clip = {'format': 'jpeg', 'quality': 94, 'clip': {'x': 0, 'y': 0, 'width': 540, 'height': 960, 'scale': echelle}}
        n = round(p.evaluate('window.__film.duree') * ips); d = Path(tempfile.mkdtemp(prefix=f'{nom}-', dir=R.SORTIE.parents[1])); k = vues = 0
        p.evaluate('window.__ralentir(); window.__film.demarrer()')
        while k < n:
            tf = p.evaluate('window.__film.t()')
            if tf < k / ips: time.sleep(0.002); continue
            im = base64.b64decode(cdp.send('Page.captureScreenshot', clip)['data']); vues += 1
            while k < n and k / ips <= tf: (d / f'{k:05d}.jpg').write_bytes(im); k += 1
        pas = p.evaluate('window.__pas_poses'); nav.close()
    sortie = R.BROUILLONS if brouillon else R.SORTIE; sortie.mkdir(parents=True, exist_ok=True); f = sortie / f'{nom}.mp4'
    R.encoder(d, f, ips)
    if brouillon: R.planche(d, n, f.with_suffix('.jpg'))
    shutil.rmtree(d, ignore_errors=True); print(f'{nom} : {n} images, dont {vues} différentes ({time.time() - t0:.0f} s) ; pas : {pas}', flush=True)
    return nom, pas


def main():
    b = '--brouillon' in sys.argv; noms = [a for a in sys.argv[1:] if a in PRISES] or list(PRISES)
    with ThreadPoolExecutor(5) as ex: L = list(ex.map(lambda n: tourner(n, b), noms))
    if b: return
    f = ICI / 'montage/src/explorer-pas.json'; J = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {}
    J.update({n: p for n, p in L if p}); f.write_text(json.dumps(J, indent=1), encoding='utf-8')


if __name__ == '__main__': main()
