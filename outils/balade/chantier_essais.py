# -*- coding: utf-8 -*-
"""Le chantier (site/balade/chantier.js : le décor fabriqué par des ouvriers à côté du jeu, V3.1) quand tout ne va pas bien, et quand on change vite de lieu.
  python -X utf8 -u outils/balade/chantier_essais.py pannes|gestes|allers [--lieu tsubosaka] [--style encre] --port 8141 [--ref 8140]
pannes : sans ouvriers du tout, un ouvrier introuvable, en panne, muet (arrêté par le téléphone), la réserve du navigateur bloquée ou pleine, une livraison qui ne va pas avec le lieu.
  Chaque fois, la promenade doit s'ouvrir quand même, complète (autant de modèles qu'en direct).
gestes : dès la première image, demi-tour et course dans huit directions : le même trajet, au millimètre, qu'avec le décor fait sur place (donc les mêmes barrières, déjà là ; sans les habitants : ils marchent au hasard) ;
  puis six lieux demandés à la suite sans attendre, et le dernier s'ouvre sans erreur.
allers : dix allers-retours entre deux lieux : la mémoire du navigateur et ce qu'il garde sur le disque ; --ref PORT : une autre version, pour comparer."""
import subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS or ARGS[0].startswith('-'): sys.exit(__doc__)
PORT, LIEU, STYLE = opt('--port', '8123'), opt('--lieu', 'tsubosaka'), opt('--style', 'encre')
OPTIONS = dict(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
MEMOIRE = "try { localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); } catch {}"
adresse = lambda lieu, plus='', port=PORT: f'http://localhost:{port}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&vie=non&style={STYLE}{plus}'
# (dans l'ouvrier, avant son vrai code : AVANT ; et, dans la page, ce qu'on fait de ses messages)
def emballage(avant='', filtre='true', adr='new URL(u, document.baseURI).href'):
    return """(() => { const V = Worker; window.Worker = class { constructor(u) {
      const w = new V(URL.createObjectURL(new Blob([%r + "\\nconst F = []; self.onmessage = (e) => F.push(e); await import('" + (%s) + "'); for (const e of F) self.onmessage(e);"], { type: 'text/javascript' })), { type: 'module' }); let n = 0;
      this.postMessage = (...q) => w.postMessage(...q); this.terminate = () => w.terminate(); w.onerror = (e) => this.onerror?.(e);
      w.onmessage = (e) => { n++; const data = e.data; if (%s) this.onmessage?.(e); }; } }; })();""" % (avant, adr, filtre)
PANNES = {
    'rien de spécial': '', 'sur place (?chantier=direct)': None, 'navigateur sans ouvriers': 'delete window.Worker;', 'ouvrier introuvable': emballage(adr="new URL('absent.js', document.baseURI).href"),
    'ouvrier en panne': emballage("const D = performance.now.bind(performance); let n = 0; performance.now = () => { if (++n > 6) throw new Error('panne'); return D(); };"),
    'ouvrier muet (arrêté par le téléphone)': emballage(filtre='n < 2'), "réserve qui ne s'ouvre jamais": emballage('IDBFactory.prototype.open = () => ({});'), 'réserve interdite': emballage("IDBFactory.prototype.open = () => { throw new DOMException('non', 'SecurityError'); };"),
    'réserve pleine': emballage("IDBObjectStore.prototype.put = () => { throw new DOMException('plein', 'QuotaExceededError'); };"),
    'livraison qui ne va pas avec le lieu': emballage(filtre="(data.plan && (typeof data.plan.compte === 'string' ? data.plan.compte += '!' : data.plan.pieces.pop()), true)"),
}
COMBIEN = "(() => { const M = balade.monde(); let s = 0; for (const m of M.decor) s += m.geometry.attributes.position.count; return [M.decor.length, M.passants.length, s]; })()"
def panne(nom):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(**OPTIONS); p = nav.new_page(viewport={'width': 390, 'height': 700}); err = []
        p.on('pageerror', lambda e: err.append(str(e)[:120])); p.on('console', lambda m: err.append(m.text[:110].replace('\n', ' ')) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
        p.add_init_script(MEMOIRE); script = PANNES[nom]
        if script: p.add_init_script(script)
        t = time.time(); p.goto(adresse(LIEU, '&chantier=direct' if script is None else '&garde=oui'))
        try: p.wait_for_function('window.__pret === true', timeout=45000)
        except Exception as e: nav.close(); return nom, None, time.time() - t, err + ['NE S\'OUVRE PAS']
        t = time.time() - t; r = p.evaluate(COMBIEN) + [p.evaluate("[!!window.chantier, sessionStorage.getItem('chantierDirect')]")]; nav.close(); return nom, r, t, err
def pannes():
    with ThreadPoolExecutor(5) as ex: L = list(ex.map(panne, PANNES))
    ref = L[1][1][:3]; bon = True
    for nom, r, t, err in L:
        ok = r and r[:3] == ref; bon &= bool(ok)
        print(f"{'ok ' if ok else 'NON'} {nom:42} ouvert en {t:4.1f} s, {r and ('avec' if r[3][0] else 'sans')} ouvriers{' (repris sur place)' if r and r[3][1] else ''} | {r and r[:3]} | {err[:2]}")
    print('tout s\'ouvre, complet' if bon else 'DES PANNES NON RATTRAPÉES')
TRAJET = """async () => { const T = [], M = balade.monde(), D = [['ArrowDown'], ['ArrowDown', 'ArrowRight'], ['ArrowRight'], ['ArrowUp', 'ArrowRight'], ['ArrowUp'], ['ArrowUp', 'ArrowLeft'], ['ArrowLeft'], ['ArrowDown', 'ArrowLeft']];
  M.passants.length = 0; M.daims.length = 0; const e = balade.etat; for (const d of [...D, ...D.toReversed()]) for (let i = 0; i < 90; i++) { __pas(1 / 30, [...d, 'ShiftLeft']); if (i % 6 === 5) T.push([e.x, e.y ?? 0, e.z].map((v) => +v.toFixed(3)).join()); } return T; }"""
def trajet(a):
    lieu, plus = a
    with sync_playwright() as pw:
        nav = pw.chromium.launch(**OPTIONS); p = nav.new_page(viewport={'width': 390, 'height': 700}); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160])); p.add_init_script(MEMOIRE)
        p.goto(adresse(lieu, '&demo&graine=7&compagnon=kon' + plus)); p.wait_for_function('window.__pret === true', timeout=60000); T = p.evaluate(TRAJET); nav.close(); return T, err
def gestes():
    L = opt('--lieux', 'tsubosaka,beppu,gokayama,nagoro,itsukushima,takachiho').split(',')
    with ThreadPoolExecutor(6) as ex: R = list(ex.map(trajet, [(l, q) for l in L for q in ('&chantier=direct', '&chantier=oui')]))
    for i, l in enumerate(L):
        (a, ea), (b, eb) = R[2 * i], R[2 * i + 1]; d = sum(x != y for x, y in zip(a, b)); print(f"{'ok ' if not d and not eb else 'NON'} {l:12} {len(a)} points du trajet, {d} différents ; {len(set(a))} positions {ea + eb}")
    with sync_playwright() as pw:
        nav = pw.chromium.launch(**OPTIONS); p = nav.new_context().new_page(); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160])); p.add_init_script(MEMOIRE)
        for l, ms in (('tsubosaka', 500), ('beppu', 900), ('gokayama', 1300), ('tsubosaka', 1800), ('nagoro', 700), ('beppu', 2300)): p.goto(adresse(l, '&garde=oui'), wait_until='commit'); p.wait_for_timeout(ms)
        for l in ('itsukushima', 'beppu', 'tsubosaka'):
            p.goto(adresse(l, '&garde=oui')); p.wait_for_function('window.__pret === true', timeout=60000); print('après six changements rapides :', l, p.evaluate('performance.now() | 0'), 'ms, relu', p.evaluate('chantier?.relu'), p.evaluate(COMBIEN), err); p.wait_for_timeout(1500)
        nav.close()
def processus():
    """Les msedge du moment : { numéro : (parent, mémoire à lui seul en Mo, sorte) }."""
    t = subprocess.run(['powershell', '-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | ForEach-Object { \"$($_.ProcessId)|$($_.ParentProcessId)|$($_.PrivatePageCount)|$($_.CommandLine)\" }"], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout
    q = [l.split('|', 3) for l in t.splitlines() if l.count('|') >= 3]
    return {int(a): (int(b), int(m) / 1e6, 'page' if '--type=renderer' in c else 'carte graphique' if '--type=gpu' in c else 'autre') for a, b, m, c in q}
def memoire_du(racines):
    L = processus(); famille = set(racines) & set(L)
    for _ in range(4): famille |= {k for k, v in L.items() if v[0] in famille}
    return {s: round(sum(L[k][1] for k in famille if L[k][2] == s)) for s in ('page', 'carte graphique', 'autre')}
def allers():
    A, B = opt('--entre', 'itsukushima,tsubosaka').split(',')
    for port in [opt('--ref')] * bool(opt('--ref')) + [PORT]:
        with sync_playwright() as pw:
            avant = set(processus()); nav = pw.chromium.launch(**OPTIONS); racines = set(processus()) - avant
            p = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page(); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160])); p.add_init_script(MEMOIRE)
            for i in range(10):
                T = []
                for l in (A, B): p.goto(adresse(l, '&garde=oui', port)); p.wait_for_function('window.__pret === true', timeout=60000); T.append(p.evaluate('performance.now() | 0')); p.wait_for_timeout(1200)
                if i in (0, 1, 4, 9): print(port, 'aller-retour', i + 1, T, 'ms | mémoire (Mo)', memoire_du(racines), '| disque', p.evaluate('navigator.storage.estimate().then((e) => Math.round(e.usage / 1e6))'), 'Mo', err, flush=True)
            nav.close()
{'pannes': pannes, 'gestes': gestes, 'allers': allers}[ARGS[0]]()
