# -*- coding: utf-8 -*-
"""Le chantier (site/balade/chantier.js : le décor fabriqué par des ouvriers à côté du jeu, V3.1) quand tout ne va pas bien, et quand on change vite de lieu.
  python -X utf8 -u outils/balade/chantier_essais.py pannes|gestes|allers|arrivees|lectures [--lieu tsubosaka] [--style encre] --port 8141 [--ref 8140]
pannes : sans ouvriers du tout, un ouvrier introuvable, en panne, muet (arrêté par le téléphone), la réserve du navigateur bloquée ou pleine, une livraison qui ne va pas avec le lieu.
  Chaque fois, la promenade doit s'ouvrir quand même, complète (autant de modèles qu'en direct).
gestes : dès la première image, demi-tour et course dans huit directions : le même trajet, au millimètre, qu'avec le décor fait sur place (donc les mêmes barrières, déjà là ; sans les habitants : ils marchent au hasard) ;
  puis six lieux demandés à la suite sans attendre, et le dernier s'ouvre sans erreur.
arrivees : partir pour de vrai d'un lieu à l'autre (le bateau d'Udo à Yakushima, le pousse-pousse de Dōgo à Isaniwa, et retour) : on débarque au bon endroit, et dès la première
  image une course dans quatre directions ne traverse aucune barrière.
lectures : ce qui se calcule d'après le décor (l'étole du yamabushi couchée sur les habits, le bruit des feuilles) est le même qu'avec le décor fait sur place ; et personne, dans le code du jeu, ne lit une
  coquille avant sa livraison (elle est vide : le calcul se ferait sur rien, sans une erreur ; trouvé à la relecture, 2026-12-24). À relancer pour un nouveau lieu (--lieux).
allers : dix allers-retours (--fois) entre deux lieux (--entre a,b ; --plus '&lots=1' : un paramètre de plus) : la mémoire du navigateur et ce qu'il garde sur le disque ; --ref PORT : une autre version, pour comparer."""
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
    'réserve qui ne rend rien': emballage('IDBObjectStore.prototype.get = () => ({});'),
    'onglet fermé en plein chantier par le téléphone': "if (!sessionStorage.getItem('vu')) { sessionStorage.setItem('vu', '1'); sessionStorage.setItem('chantierEnCours', '1'); }",
    'appli passée une minute derrière une autre': "(() => { const T = setTimeout, D = Date.now; let plus = 0, fait = false; window.setTimeout = (f, ms, ...q) => (ms === 20000 && !fait ? (fait = true, T(() => { plus = 60000; f(); }, 50)) : T(f, ms, ...q)); Date.now = () => D() + plus; })();",
    'livraison qui ne va pas avec le lieu': emballage(filtre="(data.plan && (typeof data.plan.compte === 'string' ? data.plan.compte += '!' : data.plan.pieces.pop()), true)"),
    # (le lieu en deux fois, V4.1 : le second lot, le jeu déjà commencé)
    'en deux fois, rien de spécial': '&lots=2', 'second lot : un ouvrier en panne': emballage(filtre="!data.suite || self.__p++ || ((data.panne = 'panne'), delete data.suite, true)").replace('(() => { const V', '(() => { self.__p = 0; const V'),
    'second lot : un ouvrier muet': emballage(filtre="!data.suite || window.__m++").replace('(() => { const V', '(() => { window.__m = 0; const T = setTimeout; window.setTimeout = (f, ms, ...q) => T(f, ms === 20000 ? 5000 : ms, ...q); const V'),
    'second lot : les cartes ne viennent pas': emballage(filtre='data.plan || !data.cartes'),
}
COMBIEN = "(() => { const M = balade.monde(); let s = 0; for (const m of M.decor) s += m.geometry.attributes.position.count; return [M.decor.length, M.passants.length, s]; })()"
def panne(nom):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(**OPTIONS); p = nav.new_page(viewport={'width': 390, 'height': 700}); err = []
        p.on('pageerror', lambda e: err.append(str(e)[:120])); p.on('console', lambda m: err.append(m.text[:110].replace('\n', ' ')) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
        p.add_init_script(MEMOIRE); script = PANNES[nom]
        if script: p.add_init_script(script)
        doux = STYLE == 'doux' and ('second lot' in nom or 'deux fois' in nom)
        if (script or '').startswith('&'): p = nav.new_page(viewport={'width': 390, 'height': 700}); p.on('pageerror', lambda e: err.append(str(e)[:120])); p.add_init_script(MEMOIRE)
        t = time.time(); p.goto(adresse(LIEU, '&chantier=direct' if script is None else '&garde=oui' + ('&lots=2' if doux else '')))
        try: p.wait_for_function('window.__pret === true', timeout=45000)
        except Exception as e: nav.close(); return nom, None, time.time() - t, err + ['NE S\'OUVRE PAS']
        t = time.time() - t; p.evaluate("(async () => { await balade.monde().complet?.catch((e) => console.warn(e)); })()"); r = p.evaluate(COMBIEN) + [p.evaluate("[!!window.chantier, sessionStorage.getItem('chantierDirect')]")]; nav.close(); return nom, r, t, err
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
    with ThreadPoolExecutor(6) as ex: R = list(ex.map(trajet, [(l, q) for l in L for q in ('&chantier=direct', '&chantier=oui&lots=' + opt('--lots', '1'))]))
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
            for i in range(FOIS := int(opt('--fois', '10'))):
                T = []
                for l in (A, B): p.goto(adresse(l, '&garde=oui' + opt('--plus', ''), port)); p.wait_for_function('window.__pret === true', timeout=60000); T.append(p.evaluate('performance.now() | 0')); p.wait_for_timeout(1200)
                if i in (0, 1, 4, 9) or i % 5 == 4 or i == FOIS - 1: print(port, 'aller-retour', i + 1, T, 'ms | mémoire (Mo)', memoire_du(racines), '| disque', p.evaluate('navigator.storage.estimate().then((e) => Math.round(e.usage / 1e6))'), 'Mo', err, flush=True)
            nav.close()
MARCHE = """async () => { const M = balade.monde(), W = M.lieu.monde, e = balade.etat, D = M.lieu.arrivee || M.lieu.depart, p0 = [e.x, e.z], touche = (t, c) => window.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true }));
  let dehors = 0, n = 0, loin = 0; for (const c of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) { touche('keydown', 'ShiftLeft'); touche('keydown', c); const t = performance.now(); while (performance.now() - t < 1500) { await new Promise(requestAnimationFrame); n++; if (!W.libre(e.x, e.z, e.y)) dehors++; loin = Math.max(loin, Math.hypot(e.x - p0[0], e.z - p0[1])); } touche('keyup', c); }
  return { ecart: +Math.hypot(p0[0] - D.x, p0[1] - D.z).toFixed(2), images: n, dehors, loin: +loin.toFixed(1), ouvriers: !!window.chantier, mode: e.mode }; }"""
def arrivee(a):
    de, vers, moyen = a
    with sync_playwright() as pw:
        nav = pw.chromium.launch(**OPTIONS); p = nav.new_context(viewport={'width': 390, 'height': 844}).new_page(); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160])); p.add_init_script(MEMOIRE)
        p.goto(adresse(de, '&garde=oui')); p.wait_for_function('window.__pret === true', timeout=60000)
        for _ in range(40):
            if p.evaluate("balade.etat.mode") == 'jeu': break
            p.keyboard.press('Enter'); p.wait_for_timeout(250)
        p.evaluate("([v, m]) => { balade.jeu.partir(v, m ? { moyen: m } : {}); }", [vers, moyen]); p.wait_for_url('**lieu=' + vers + '**', timeout=60000, wait_until='commit'); p.wait_for_function('window.__pret === true', timeout=60000); ms = p.evaluate('performance.now() | 0')
        for _ in range(60):
            if p.evaluate("balade.etat.mode") == 'jeu': break
            p.keyboard.press('Enter'); p.wait_for_timeout(250)
        r = p.evaluate(MARCHE); nav.close(); return de, vers, ms, r, err
def arrivees():
    with ThreadPoolExecutor(4) as ex:
        for de, vers, ms, r, err in ex.map(arrivee, [('udo', 'yakushima', ''), ('yakushima', 'udo', ''), ('dogo', 'isaniwa', 'pousse'), ('isaniwa', 'dogo', 'pousse')]):
            print(f"{'ok ' if not err and not r['dehors'] and r['ecart'] < 3 and r['loin'] > 1 else 'NON'} {de} → {vers} : ouvert en {ms} ms, {r} {err}")
# lectures : chantier.js servi avec une sonde sur chaque coquille ; PERMIS : une forme transformée avant d'être confiée (l'ouvrier fait de même), la répétition, l'image
TOUTES = 'itsukushima,aogashima,gokayama,himeji,takachiho,kinkakuji,beppu,motonosumi,sanjubutsu,udo,yakushima,tottori,tsubosaka,iiyama,dogo,isaniwa,nagoro'
PERMIS = ('remplir', 'rendre', 'repeter', 'chatCouche', 'fondu', 'formes', 'morceaux', 'agrandir', 'couche', 'coquille')
PARE = "(() => { const T = {}; for (const l of '%s'.split(',')) T[l] = [...'abcdefghijkl']; localStorage.setItem('baladeTampons', JSON.stringify(T)); const q = { tete: 'nue', cou: 'yamabushi', main: 'ombrelle', yeux: 'tengu' }; localStorage.setItem('baladeTenue', JSON.stringify({ fille: { ...q, dos: 'cormoran' }, garcon: { ...q, dos: 'mino' } })); })();" % TOUTES
SONDE = """window.__lu = {}; window.__sonde = (pile) => { const L = pile.split('\\n').slice(2).map((l) => l.trim().replace(/^at (async )?/, '').replace(/ \\(.*\\/| \\(/, ' (').replace(/:\\d+\\)?$/, '')).filter((l) => !/three\\.|anonymous|Array\\./.test(l)); const n = L.slice(0, 2).join(' < '); if (n) __lu[n] = (__lu[n] || 0) + 1; };"""
def sonder():
    from pathlib import Path
    t = (Path(__file__).resolve().parents[2] / 'site/balade/chantier.js').read_text(encoding='utf-8')
    for a, z in (("  g.userData.vide = true;\n", """  if (self.__sonde) { const v = { attributes: g.attributes, index: g.index }; for (const k of ['attributes', 'index']) Object.defineProperty(g, k, { configurable: true, enumerable: true, get() { if (!self.__livre || (self.__livre === 1 && g.userData.vide)) self.__sonde(new Error().stack); return v[k]; }, set(q) { v[k] = q; } }); }\n"""),
                 ("    livrer(livraisons) {\n", "      self.__livre = livraisons.some((q) => q.suite) ? 1 : 2; // (en deux fois, --lots 2 : jusqu'à la seconde, les coquilles encore vides)\n")):
        assert t.count(a) == 1, a
        t = t.replace(a, a + z)
    return t
CALCULS = """() => { const M = balade.monde(), f = M.lieu.etendue.fin, F = [], C = []; for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) F.push(+M.feuillage(f.x0 + ((f.x1 - f.x0) * i) / 12, f.z0 + ((f.z1 - f.z0) * j) / 12).toFixed(5));
  for (const v of Object.values(M.voyageurs)) { let n = 0, s = 0; v.objet.traverse((m) => { if (!m.isMesh || !m.geometry.attributes.position) return; const p = m.geometry.attributes.position; n += p.count; for (let k = 0; k < p.count; k++) s += Math.abs(p.getZ(k)) + 2 * Math.abs(p.getX(k)); }); C.push(n, +s.toFixed(2)); }
  return { F, C, feuilles: +Math.max(...F).toFixed(3) }; }"""
def lecture(a):
    lieu, style, mode = a
    with sync_playwright() as pw:
        nav = pw.chromium.launch(**OPTIONS); x = nav.new_context(viewport={'width': 640, 'height': 400}); err = []
        if mode == 'oui': x.route('**/balade/chantier.js*', lambda r, _: r.fulfill(body=sonder(), content_type='application/javascript')); x.add_init_script(SONDE)
        x.add_init_script(PARE + ("localStorage.setItem('baladeYakushima', 'oui'); localStorage.setItem('modeDev', 'oui');")); p = x.new_page(); p.on('pageerror', lambda e: err.append(str(e)[:160]))
        p.goto(adresse(lieu, f"&demo&graine=7&chantier={mode}&lots={opt('--lots', '1')}").replace(f'style={STYLE}', f'style={style}')); p.wait_for_function('window.__pret === true', timeout=90000); p.evaluate('async () => { await balade.monde().complet; }')
        r = p.evaluate(CALCULS); r['lu'] = p.evaluate('window.__lu || {}'); r['avec'] = p.evaluate('!!window.chantier'); nav.close(); return r, err
def lectures():
    J = [(l, s) for l in opt('--lieux', TOUTES).split(',') for s in (('doux',) if opt('--lots') == '2' else ('doux', 'encre'))]; bon = True
    with ThreadPoolExecutor(6) as ex: R = list(ex.map(lecture, [(l, s, m) for l, s in J for m in ('direct', 'oui')]))
    for i, (l, s) in enumerate(J):
        (a, ea), (b, eb) = R[2 * i], R[2 * i + 1]; tot = {k: n for k, n in b['lu'].items() if not any(q in k for q in PERMIS)}; ok = a['F'] == b['F'] and a['C'] == b['C'] and not tot and not ea + eb and b['avec']; bon &= ok
        print(f"{'ok ' if ok else 'NON'} {l:12} {s:5} | feuilles {'pareilles' if a['F'] == b['F'] else 'DIFFÉRENTES'} (au plus {a['feuilles']} / {b['feuilles']}) | habits et étole {'pareils' if a['C'] == b['C'] else f'DIFFÉRENTS {a["C"]} {b["C"]}'} | lu trop tôt : {tot or 'rien'} {ea + eb or ''}", flush=True)
    print('rien ne se calcule sur un décor vide' if bon else 'DES CALCULS FAITS TROP TÔT')
{'pannes': pannes, 'gestes': gestes, 'allers': allers, 'arrivees': arrivees, 'lectures': lectures}[ARGS[0]]()
