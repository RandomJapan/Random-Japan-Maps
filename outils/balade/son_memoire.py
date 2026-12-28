# -*- coding: utf-8 -*-
"""Le son et la mémoire d'une longue visite, sur une ou plusieurs versions du site (V4.1, 2026-12-28 : les deux correctifs à livrer à part, contre le site en ligne).
    python -X utf8 -u outils/balade/son_memoire.py son     --sites "en ligne=8145,correctifs=8144" [--lieu beppu] [--style doux]
    python -X utf8 -u outils/balade/son_memoire.py memoire --sites "…" [--lieux tsubosaka,beppu,yakushima,himeji,tsubosaka] [--tours 1] [--style doux]
    python -X utf8 -u outils/balade/son_memoire.py reprises --sites "…" [--style doux]
son : la part du temps que prend le fil audio (WebAudio.getRealtimeData : à 100 %, le son se coupe), 25 s d'averse et de musique ; puis le son coupé, remis, l'onglet caché, revenu, la musique
coupée, remise : à chaque fois, un seul contexte, et pas plus de boucles qu'au début.
memoire : on va de lieu en lieu comme un joueur (la même page, une nouvelle adresse), le « retour » du navigateur gardé allumé comme sur un vrai téléphone (Playwright l'éteint d'ordinaire) ;
à chaque arrivée, après stabilisation, la mémoire de toutes les pages et celle du programme de la carte graphique (la mémoire privée, selon Windows).
reprises : trois lieux demandés coup sur coup avant la fin du chargement (seul le dernier reste), le retour en arrière du navigateur, l'écran éteint puis rallumé (la page gelée), le téléphone tourné :
à chaque fois, le bon lieu, l'image qui avance, un seul son, aucune erreur."""
import ctypes, sys, time
from ctypes import wintypes
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
if not A or A[0] not in ('son', 'memoire', 'reprises'): sys.exit(__doc__)
SITES = [s.split('=') for s in opt('--sites', 'ici=8142').split(',')]; STYLE = opt('--style', 'encre')
ESPION = """(() => { localStorage.setItem('baladeYakushima', 'oui'); %s const S = window.__son = { ctx: [], actives: new Set() };
  const C = window.AudioContext; window.AudioContext = class extends C { constructor(...a) { super(...a); S.ctx.push(this); } };
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.loop && this.context instanceof AudioContext) { S.actives.add(this); this.addEventListener('ended', () => S.actives.delete(this)); } return st.apply(this, a); }; })()""" % ("localStorage.setItem('modeDev', 'oui');" if STYLE == 'doux' else "localStorage.removeItem('modeDev');")
OPTIONS = ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
adresse = lambda port, lieu, plus='': f'http://localhost:{port}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style={STYLE}&rencontre=non{plus}'
class Memoire(ctypes.Structure): _fields_ = [('cb', wintypes.DWORD), ('fautes', wintypes.DWORD)] + [(n, ctypes.c_size_t) for n in ('picTravail', 'travail', 'a', 'b', 'c', 'd', 'page', 'picPage', 'privee')]
def privee(pid):
    k = ctypes.windll.kernel32; k.OpenProcess.restype = wintypes.HANDLE; h = k.OpenProcess(0x1010, False, pid)
    if not h: return 0
    m = Memoire(); m.cb = ctypes.sizeof(m); k.K32GetProcessMemoryInfo(wintypes.HANDLE(h), ctypes.byref(m), m.cb); k.CloseHandle(wintypes.HANDLE(h)); return m.privee / 1e6
def arrive(p):
    p.wait_for_function("window.__pret === true", timeout=60000)
    for _ in range(40):
        if p.evaluate("balade.etat.mode === 'jeu' && document.querySelector('.dialogue').hidden"): break
        p.keyboard.press('Space'); p.wait_for_timeout(150)
def un_son(site):
    nom, port = site; L = []
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=OPTIONS); p = nav.new_context(viewport=dict(width=390, height=844), device_scale_factor=2, is_mobile=True, has_touch=True).new_page()
        p.add_init_script(ESPION); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160])); c = p.context.new_cdp_session(p); ids = []
        c.on('WebAudio.contextCreated', lambda e: e['context']['contextType'] == 'realtime' and ids.append(e['context']['contextId'])); c.send('WebAudio.enable')
        p.goto(adresse(port, opt('--lieu', 'beppu'), '&heure=12&meteo=averse')); arrive(p)
        charge = []
        for _ in range(50):
            p.wait_for_timeout(500)
            if ids:
                try: charge.append(c.send('WebAudio.getRealtimeData', {'contextId': ids[-1]})['realtimeData']['renderCapacity'])
                except Exception: pass
        charge.sort(); L.append(f"fil audio : {100 * charge[len(charge) // 2]:.1f} % en moyenne, {100 * charge[-1]:.1f} % au pire" if charge else 'fil audio : pas mesuré')
        etat = lambda: p.evaluate("[__son.ctx.length, __son.ctx.at(-1)?.state, __son.actives.size]"); depart = etat(); suite = [('au départ', depart)]
        regler = lambda oui: p.evaluate("async (o) => { (await import('./son.js')).son.regler(o); }", oui)
        cacher = lambda oui: p.evaluate("(o) => { Object.defineProperty(document, 'hidden', { get: () => window.__cache, configurable: true }); window.__cache = o; document.dispatchEvent(new Event('visibilitychange')); }", oui)
        for quoi, faire in [('son coupé', lambda: regler(False)), ('remis', lambda: regler(True)), ('page cachée', lambda: cacher(True)), ('revenue', lambda: cacher(False)), ('cachée encore', lambda: cacher(True)), ('revenue encore', lambda: cacher(False))]:
            faire(); p.wait_for_timeout(2200); suite.append((quoi, etat()))
        ok = all(e[0] == 1 for _, e in suite) and all((e[1] == 'suspended') == (q in ('son coupé', 'page cachée', 'cachée encore')) for q, e in suite) and suite[-1][1][2] <= depart[2] + 1 and not err
        L.append(('ok' if ok else 'NON') + ' : ' + ' ; '.join(f'{q} {e[1]}, {e[2]} boucles' for q, e in suite) + (f' ; erreurs {err}' if err else ''))
        nav.close()
    return nom, L
def une_memoire(site):
    nom, port = site; L = []; tours = int(opt('--tours', '1')); lieux = opt('--lieux', 'tsubosaka,beppu,yakushima,himeji,tsubosaka').split(',') * tours
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=OPTIONS, ignore_default_args=['--disable-back-forward-cache']); p = nav.new_context(viewport=dict(width=390, height=844), device_scale_factor=2, is_mobile=True, has_touch=True).new_page()
        p.add_init_script(ESPION); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160])); p.on('crash', lambda *_: err.append('PLANTAGE'))
        systeme = nav.new_browser_cdp_session()
        for lieu in lieux:
            if p.url.startswith('http'): p.evaluate("(u) => { location.href = u; }", adresse(port, lieu)); p.wait_for_timeout(500)
            else: p.goto(adresse(port, lieu))
            arrive(p); p.wait_for_timeout(3500)
            t = {}
            for q in systeme.send('SystemInfo.getProcessInfo')['processInfo']:
                t.setdefault(q['type'], []).append(privee(q['id']))
            L.append((lieu, round(sum(t.get('renderer', []))), round(sum(t.get('GPU', [])))))
        nav.close()
    return nom, [f'{l:12s} pages {a:5d} Mo   carte graphique {g:5d} Mo' for l, a, g in L] + [f'erreurs : {err or "aucune"}']
def des_reprises(site):
    nom, port = site; L = []
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=OPTIONS, ignore_default_args=['--disable-back-forward-cache']); p = nav.new_context(viewport=dict(width=390, height=844), device_scale_factor=2, is_mobile=True, has_touch=True).new_page()
        p.add_init_script(ESPION); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160])); p.on('crash', lambda *_: err.append('PLANTAGE')); c = p.context.new_cdp_session(p)
        aller = lambda lieu: p.evaluate("(u) => { location.href = u; }", adresse(port, lieu))
        def voir(quoi, lieu):
            a = p.evaluate("balade.rendu.info.render.frame"); p.wait_for_timeout(1500)
            e = p.evaluate("({ lieu: new URLSearchParams(location.search).get('lieu'), images: balade.rendu.info.render.frame, vus: __son.ctx.filter((k) => k.state === 'running').length, sons: __son.ctx.length, boucles: __son.actives.size, l: balade.rendu.domElement.clientWidth, L: innerWidth, perdue: balade.rendu.getContext().isContextLost() })")
            bon = e['lieu'] == lieu and e['images'] - a > 15 and e['sons'] == 1 and e['vus'] == 1 and e['boucles'] <= 6 and abs(e['l'] - e['L']) < 2 and not e['perdue'] and not err
            L.append(f"{'ok ' if bon else 'NON'} {quoi:44s} {e['lieu']}, {e['images'] - a} images en 1,5 s, {e['vus']}/{e['sons']} son en marche, {e['boucles']} boucles" + (f' ; erreurs {err}' if err else ''))
        p.goto(adresse(port, 'tsubosaka'), wait_until='commit'); p.wait_for_timeout(1200); aller('beppu'); p.wait_for_timeout(900); aller('himeji'); p.wait_for_timeout(300); arrive(p); voir('trois lieux demandés coup sur coup', 'himeji')
        aller('beppu'); p.wait_for_timeout(500); arrive(p); voir('un autre lieu', 'beppu')
        p.evaluate("() => { history.back(); }"); p.wait_for_timeout(1500); arrive(p); voir('le retour en arrière du navigateur', 'himeji')
        c.send('Page.setWebLifecycleState', {'state': 'frozen'}); time.sleep(6); c.send('Page.setWebLifecycleState', {'state': 'active'}); p.wait_for_timeout(800); voir("l'écran éteint six secondes, rallumé", 'himeji')
        p.set_viewport_size(dict(width=844, height=390)); p.wait_for_timeout(500); voir('le téléphone couché', 'himeji'); p.set_viewport_size(dict(width=390, height=844)); p.wait_for_timeout(500); voir('le téléphone debout', 'himeji')
        nav.close()
    return nom, L
t0 = time.time()
with ThreadPoolExecutor(2) as ex:
    for nom, L in (map(un_son, SITES) if A[0] == 'son' else ex.map(des_reprises if A[0] == 'reprises' else une_memoire, SITES)): print(f'== {nom}'); [print('  ', l) for l in L]
print(f'({time.time() - t0:.0f} s)')
