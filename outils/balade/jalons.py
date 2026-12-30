# -*- coding: utf-8 -*-
"""Quand peut-on vraiment marcher ? (V3.1, 2026-12-24) Trois jalons, comptés depuis le moment où l'on choisit le lieu (le début de la navigation), sur un téléphone simulé :
  - marche : une touche tenue fait bouger le voyageur à l'écran (les dialogues d'accueil passés aussitôt par la touche A) ;
  - décor  : le décor essentiel est là (la V3.1 comme la V3 n'ouvrent qu'un lieu complet : le décor essentiel et « prêt » arrivent ensemble) ;
  - prêt   : la mesure de toujours (chargement.py) : tout le lieu fabriqué, quatre images dessinées.
Et les dix secondes qui suivent le premier pas : la plus longue pause, les pauses de plus de 100 ms, l'image au 95e centile.
  python -X utf8 -u outils/balade/jalons.py tsubosaka,beppu [--passes 3] [--site AUTRE/site --nom V3 | --ref COMMIT] [--aba itsukushima] [--visiteur] [--reseau 9,85] [--cpu 4] [--ouvriers 4] [--plus "&ouvriers=2"] [--etapes] [--csv fichier]
--etapes : où passe le temps, étape par étape (des repères glissés dans balade.js au moment de le servir ; ils se suivent, sans chevauchement).
première visite : rien en mémoire. retour : le même lieu, juste après. --aba LIEU : A → LIEU → A, le second A compté (le vrai retour dans un lieu déjà visité).
--ouvriers N : les travailleurs qui fabriquent le décor, ralentis N fois eux aussi (le frein du navigateur, --cpu, ne touche que la page ; sans cela, la mesure serait
trop belle). Le site est servi comme par GitHub Pages (chargement.py). Rien d'autre ne doit tourner. Ce n'est pas un vrai téléphone : la carte graphique est celle de ce PC."""
import sys, gzip, hashlib, statistics, subprocess, threading, mimetypes, json
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); mimetypes.add_type('text/javascript', '.js')
ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
RACINE = Path(__file__).resolve().parents[2]; SITE = Path(opt('--site')) if opt('--site') else RACINE / 'site'; REF = opt('--ref'); NOM = opt('--nom', REF or 'ici'); DEBIT, LATENCE = [float(x) for x in opt('--reseau', '9,85').split(',')]
FREIN = float(opt('--ouvriers', opt('--cpu', '4'))); PLUS = opt('--plus', ''); TEXTE = ('.js', '.css', '.html', '.json', '.csv', '.svg'); MEM = {}
# --etapes : (le texte de balade.js, devant lequel glisser le repère ; son nom : ce qui vient de finir). Une version qui n'a pas ce texte se passe du repère.
REPERES = [
    ("const DETAILS = preparerDetails(DOUX);", "code : téléchargé, lu"), ("\nasync function construire() {\n", None), ("\nfunction construire() {\n", None),
    ("  // (perso : pour ce que le lieu anime", "matières"), ("  const { lieu, inkami, role } = batir({", "matières"), ("  // le vent du lieu : d'où il pousse", "lieu : murs, scènes, ateliers"),
    ("    R.livrer(await CHANTIER.livraison);", "habits, matières préparées (repeter)"), ("    recu = await CHANTIER.livraison;", "habits, matières préparées (repeter)"), ("  // les textes des plaques et des enseignes", "habitants, voyageurs"), ("  // sous les arbres à feuilles caduques : où tombent", "carte du sol"), ("  /** Les cartes du décor (chantier.js) : sous les arbres", "carte du sol"), ("  Object.assign(M, { carte, touffes });", "relief, herbe"),
    ("  // (les reflets du soleil au fond de l'eau", "cartes d'ombre, d'arbres, d'eau"), ("  const ciel = creerCiel(P, lieu.soleil);", "enseignes ; V3 : relief, herbe"), ("  /** Une carte du chantier (des octets), en texture. */", "objets posés"), ("  if (eau && cartes.contact) poserContact", "relief, herbe"), ("  const voyageurs = {", "ciel, eau, lumière"), ("  const daims = lieu.daims.map", "habitants, voyageurs, enseignes, ciel, eau"),
    ("  // ce qui est à l'abri sous un toit : ni neige", "mouettes"), ("  M = {\n", "abris (toits)"), ("await DETAILS.pret;", "tenues, saison, temps vivant"), ("majInterface();\necranEtroit", "textures peintes"),
    ("$('.chargement').hidden = true;", "placement, mini-carte"), ("    if (++images === 4) window.__pret = true;", None),
]
# (la V3.1 fabrique dans un autre ordre : les mêmes endroits du code n'y finissent pas la même étape ; None : pas de repère)
V31 = {"cartes d'ombre, d'arbres, d'eau": "coquilles du sol, enseignes", "enseignes ; V3 : relief, herbe": None, "habitants, voyageurs, enseignes, ciel, eau": "ciel, eau, lumière", "abris (toits)": "bêtes, lueurs, marchand",
       "relief, herbe": "cartes d'ombre et d'arbres (gardées au retour), herbe", "tenues, saison, temps vivant": "abris (toits), saison, temps vivant"}
def reperer(t):
    vu = lambda n: f"performance.mark({json.dumps('@' + n, ensure_ascii=False)});"
    for a, n in REPERES:
        if 'CHANTIER' in t: n = V31.get(n, n)
        if n and t.count(a) == 1 and not (a.startswith('  const voyageurs') and 'CHANTIER' in t): t = t.replace(a, f'{vu(n)}\n{a}')
    t = t.replace("    R.livrer(await CHANTIER.livraison);", f"    const recu = await CHANTIER.livraison; {vu('attente des ouvriers')} R.livrer(recu); {vu('coquilles remplies')}")
    t = t.replace("    R.livrer(recu);\n", f"    {vu('attente des ouvriers')} R.livrer(recu); {vu('coquilles remplies')}\n", 1)
    return t.replace("    if (++images === 4) window.__pret = true;", f"    if (!images) {{ {vu('première image (matières préparées, envoi à la carte graphique)')} }}\n    if (++images === 4) {{ window.__pret = true; {vu('images 2 à 4')} }}")
def corps(chemin):
    if chemin not in MEM:
        if REF: r = subprocess.run(['git', '-C', str(RACINE), 'show', f'{REF}:site/{chemin}'], capture_output=True); b = r.stdout if r.returncode == 0 else None
        else: f = SITE / chemin; b = f.read_bytes() if f.is_file() else None
        if b and chemin.endswith('chantier-ouvrier.js') and FREIN > 1:
            # (le frein du navigateur ne touche pas les travailleurs : chacun attend, une fois son travail fait, (N - 1) fois le temps qu'il y a passé ; de même pour relire)
            t = b.decode().replace('\r\n', '\n')
            rendre = next(r for r in ("  return { ...chantier.emballer(R), pieces: R.pieces, semis: R.semis, depart };", "  return { ...chantier.emballer(R), pieces: R.pieces, semis: R.semis };", "  return { ...chantier.emballer(R), pieces: R.pieces };", "  return chantier.emballer(R);") if r in t or r == "  return chantier.emballer(R);")
            attendre = lambda d: f"for (const fin = performance.now(); performance.now() < fin + (fin - {d}) * {FREIN - 1};);"
            deux = "    return { ...chantier.emballer(R), pieces: R.pieces, semis: R.semis, cartes: null, faireCartes: (semis) => chantier.cartesDesSemis(semis, lieu) };"
            if deux in t:  # (depuis le 28/12/2026 : le lieu en deux fois ; et les cartes du décor complet, par le premier ouvrier)
                changes = [("  const jouer = (dans) => {\n", "  const jouer = (dans) => {\n    const debut = performance.now();\n"), (deux, deux.replace("return", "const q =") + f" {attendre('debut')}\n    return q;"),
                           ("cartes = w.faireCartes(tous);", f"const d = performance.now(); cartes = w.faireCartes(tous); {attendre('d')}")]
            else: changes = [(" chantier.outiller({", " const debut = performance.now();\n  chantier.outiller({"), (rendre, rendre.replace("  return", "  const q =") + f" {attendre('debut')}\n  return q;")]
            if "m.alleger(v.pieces)" in t: changes.append(("m.alleger(v.pieces)", f"(async () => {{ const d = performance.now(), q = await m.alleger(v.pieces); {attendre('d')} return q; }})()"))
            long = "m.alleger(w ? [...v.pieces, ...w.pieces] : v.pieces)"
            if long in t: changes.append((long, f"(async () => {{ const d = performance.now(), q = await {long}; {attendre('d')} return q; }})()"))
            tour = "await alleger(relu ? await depaqueter(brut) : w ? [...v.pieces, ...w.pieces] : v.pieces)"  # (depuis le 29/12/2026 : chacun son tour)
            if tour in t: changes.append((tour, f"await (async () => {{ const d = performance.now(), q = {tour}; {attendre('d')} return q; }})()"))
            paquet = "aSonTour(tour, () => suite.next())"  # (depuis le 30/12/2026 : par petits paquets)
            if paquet in t: changes.append((paquet, f"aSonTour(tour, () => {{ const d = performance.now(), q = suite.next(); {attendre('d')} return q; }})"))
            for a, z in changes:
                assert t.count(a) == 1, a
                t = t.replace(a, z)
            b = t.encode()
        if b and '--etapes' in ARGS and chemin.endswith('balade/balade.js'): b = reperer(b.decode().replace('\r\n', '\n')).encode()
        MEM[chemin] = b and (gzip.compress(b, 6) if chemin.endswith(TEXTE) else b, chemin.endswith(TEXTE), '"' + hashlib.md5(b).hexdigest() + '"')
    return MEM[chemin]
class S(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_GET(self):
        c = self.path.split('?')[0].lstrip('/'); c = c + 'index.html' if c == '' or c.endswith('/') else c; q = corps(c)
        if not q: self.send_response(404); self.send_header('Content-Length', '0'); self.end_headers(); return
        b, gz, tag = q
        if self.headers.get('If-None-Match') == tag: self.send_response(304); self.send_header('ETag', tag); self.send_header('Cache-Control', 'max-age=600'); self.end_headers(); return
        self.send_response(200); self.send_header('Content-Type', mimetypes.guess_type(c)[0] or 'application/octet-stream'); self.send_header('Content-Length', str(len(b))); self.send_header('ETag', tag); self.send_header('Cache-Control', 'max-age=600')
        if gz: self.send_header('Content-Encoding', 'gzip')
        self.end_headers(); self.wfile.write(b)
# le robot, dans la page : A tant qu'un dialogue est ouvert, la flèche du haut ensuite ; « marche » : l'image qui suit le premier déplacement de 5 cm
ROBOT = """(() => {
  const J = window.__robot = { ecarts: [] }; let d = null, n = 0, tenue = false, avant = 0;
  const touche = (t, code) => dispatchEvent(new KeyboardEvent(t, { code, key: code, bubbles: true, cancelable: true }));
  const voir = (t) => {
    requestAnimationFrame(voir);
    // (une image : quand le jeu a vraiment dessiné ; bridé à 30, il saute un rafraîchissement de l'écran sur deux)
    if (J.marche) { const vue = window.balade?.rendu.info.render.frame; if (t - J.marche >= 10000) J.fini = true; else if (vue !== J.vue) { J.vue = vue; J.ecarts.push(t - avant); avant = t; } }
    const b = window.balade, e = b?.etat; if (!e) return;
    n++;
    const boite = document.querySelector('.dialogue'), choix = document.querySelector('.dialogue-choix');
    if (!J.suivi && e.mode) { J.suivi = true; window.chantier?.tranquille?.then(() => { J.complet = performance.now(); }); }
    if (!boite.hidden || !choix.hidden) { J.dialogue ??= performance.now(); if (n % 2) { touche('keydown', 'Enter'); touche('keyup', 'Enter'); } return; }
    if (e.mode !== 'jeu') return;
    if (!tenue) { tenue = true; d = [e.x, e.z]; J.jeu = performance.now(); touche('keydown', 'ArrowUp'); return; }
    if (!J.marche) { const l = Math.hypot(e.x - d[0], e.z - d[1]); if (l > 0.05) { J.marche = avant = performance.now(); } else if (n % 240 === 0) { touche('keyup', 'ArrowUp'); tenue = false; } }
  };
  requestAnimationFrame(voir);
})()"""
srv = ThreadingHTTPServer(('127.0.0.1', 0), S); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_port}/balade/'
def etapes(L):
    noms = [n for n, _ in L[0]['etapes']]
    for q in L: print('      ouvriers (là, code lu, fini) :', q['ouvriers'])
    for n in noms: v = [dict(q['etapes']).get(n, 0) for q in L]; print(f"      {n:62} {statistics.median(v):6.0f} ms")
med = statistics.median; NOMS = ['première visite', 'retour'] + (['A → B → A'] if '--aba' in ARGS else []); TOUT = []
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in ARGS[0].split(','):
        R = {n: [] for n in NOMS}
        for _ in range(int(opt('--passes', '3'))):
            ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            if '--visiteur' not in ARGS: ctx.add_init_script("try { localStorage.setItem('modeDev', 'oui'); } catch {}")
            ctx.add_init_script("try { localStorage.setItem('baladeYakushima', 'oui'); } catch {}"); ctx.add_init_script(ROBOT)
            def ouvrir(p, l):
                p.goto(f'{U}?lieu={l}&perso=fille&langue=fr&compagnon=kon&garde=oui{PLUS}'); p.wait_for_function('window.__pret === true', timeout=120000)
                return p.evaluate('performance.now()')
            def mesurer(sorte, p, l):
                pret = ouvrir(p, l); p.wait_for_function('window.__robot.fini', timeout=60000, polling=300)
                q = p.evaluate("(() => { const r = __robot, e = r.ecarts.slice(1).sort((a, b) => a - b), J = window.__jalons || {}; return { marche: r.marche, dialogue: r.dialogue, decor: J.decor ?? null, complet: r.complet ?? J.complet ?? null, pause: e.at(-1), pauses: e.filter((x) => x > 100).length, p95: e[Math.floor(e.length * 0.95)], n: e.length }; })()")
                q['etapes'] = p.evaluate("(() => { const L = performance.getEntriesByType('mark').filter((m) => m.name[0] === '@'); return L.map((m, i) => [m.name.slice(1), Math.round(m.startTime - (i ? L[i - 1].startTime : 0))]); })()")
                q['ouvriers'] = p.evaluate('(window.chantier?.temps || []).map((t) => t && t.map((x) => (x - performance.timeOrigin) / 1000).map((x) => x < 0 ? null : +x.toFixed(2)))')
                q |= {'lieu': l, 'sorte': sorte, 'version': NOM, 'pret': pret, 'decor': q['decor'] or pret}; R[sorte].append(q); TOUT.append(q)
            def page():
                p = ctx.new_page(); p.on('pageerror', lambda e: print('ERREUR page :', e)); c = ctx.new_cdp_session(p); c.send('Network.enable')
                c.send('Network.emulateNetworkConditions', {'offline': False, 'latency': LATENCE, 'downloadThroughput': DEBIT * 125000, 'uploadThroughput': 3 * 125000}); c.send('Emulation.setCPUThrottlingRate', {'rate': float(opt('--cpu', '4'))}); return p
            p = page(); mesurer('première visite', p, lieu); p.wait_for_timeout(300); p.close()
            p = page(); mesurer('retour', p, lieu)
            if '--aba' in ARGS: ouvrir(p, opt('--aba')); p.wait_for_timeout(1500); mesurer('A → B → A', p, lieu)
            p.close(); ctx.close()
        for sorte, L in R.items():
            f = lambda k: f"{med(q[k] for q in L) / 1000:5.1f} s ({min(q[k] for q in L) / 1000:.1f}–{max(q[k] for q in L) / 1000:.1f})"
            print(f"{lieu:12} {NOM:10} {sorte:16} marche {f('marche')} | décor {f('decor')} | prêt {f('pret')} |{' complet ' + f('complet') + ' |' if all(q['complet'] for q in L) else ''} 10 s après : pause la plus longue {med(q['pause'] for q in L):.0f} ms (pire {max(q['pause'] for q in L):.0f}), {sum(q['pauses'] for q in L)} pauses > 100 ms, 95e centile {med(q['p95'] for q in L):.1f} ms", flush=True)
            if '--etapes' in ARGS: etapes(L)
    nav.close()
if opt('--csv'): Path(opt('--csv')).write_text(json.dumps(TOUT, ensure_ascii=False, indent=0), encoding='utf-8')
