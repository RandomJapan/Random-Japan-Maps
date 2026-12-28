"""Les tests du lot 3 de la V2, la fluidité (la grille : recette_v2.py ; 2026-12-23). O03 : la destination changée en route ; O05 : recette_nagoro.py.
  python -X utf8 -u outils/balade/recette_lot3.py O01,O02,O03,O04,O06,O07,O08 --port 8127
O08 charge vraiment la carte graphique (un calcul par pixel, ajouté après chaque image) puis le processeur : à lancer seul."""
import json
from commun import opt, sync_playwright, ARGS, PORT
defauts = []
def dire(nom, ok, quoi): print(('ok     ' if ok else 'DÉFAUT ') + nom, '|', quoi if isinstance(quoi, str) else json.dumps(quoi, ensure_ascii=False), flush=True); ok or defauts.append(nom)
def page(pw, params, init='', tel=True, attendre=True):
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True) if tel else nav.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script("try { localStorage.setItem('modeDev', 'oui'); } catch { }" + init); p = ctx.new_page(); p.erreurs = []; p.on('pageerror', lambda e: p.erreurs.append(str(e)[:160]))
    if attendre: aller(p, params)
    return nav, p
def aller(p, params):
    p.goto(f'http://localhost:{PORT}/balade/?perso=fille&langue=fr&compagnon=kon&{params}'); p.wait_for_function('window.__pret === true', timeout=90000)
JOUER = """async () => { document.querySelector('.aide')?.classList.add('vue'); for (let k = 0; k < 90 && balade.etat.mode !== 'jeu'; k++) { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' })); await new Promise((ok) => setTimeout(ok, 250)); } return balade.etat.mode; }"""
COMPTE = """() => { const i = balade.rendu.info; i.autoReset = false; window.__compte = (n = 1) => { for (let k = 0; k < n; k++) { i.reset(); __pas(1 / 30); } return [i.render.calls, i.render.triangles]; }; }"""
with sync_playwright() as pw:
    for t in ARGS[0].split(','):
        if t == 'O01':
            # (réseau de téléphone, cache vide : dès la première image, le sol est là, on court, on ne traverse pas les murs, rien n'arrive plus tard)
            nav, p = page(pw, '', attendre=False); c = p.context.new_cdp_session(p); c.send('Network.enable'); c.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 85, 'downloadThroughput': 9e6 / 8, 'uploadThroughput': 3e6 / 8}); L = []; p.on('request', lambda q: L.append(q.url))
            aller(p, 'lieu=nagoro&graine=7&rencontre=non'); n = len(L); compter = "() => { let n = 0; balade.scene.traverse((o) => { n += o.isMesh ? 1 : 0; }); return n; }"
            a = p.evaluate("() => { const M = balade.monde(), e = balade.etat; return { sol: Math.abs(M.lieu.monde.hauteur(e.x, e.z) - e.y) < 0.3, obstacles: M.lieu.monde.visee ? true : false, pret: Math.round(performance.now()) }; }"); m0 = p.evaluate(compter); mode = p.evaluate(JOUER); d0 = p.evaluate('[balade.etat.x, balade.etat.z]')
            p.keyboard.down('ShiftLeft'); p.keyboard.down('KeyW'); p.wait_for_timeout(1500); p.keyboard.down('KeyD'); p.wait_for_timeout(1200); p.keyboard.up('KeyD'); p.keyboard.up('KeyW'); p.wait_for_timeout(300); d1 = p.evaluate('[balade.etat.x, balade.etat.z]'); m1 = p.evaluate(compter)
            tard = [u.split('/')[-1][:40] for u in L[n:] if u.split('?')[0].endswith('.js') and 'bruitage-calcul' not in u]; couru = sum((x - y) ** 2 for x, y in zip(d0, d1)) ** 0.5
            dire('O01 chargement progressif', a['sol'] and mode == 'jeu' and couru > 3 and not tard and not p.erreurs, f"prêt à {a['pret'] / 1000:.1f} s ; sol sous les pieds {a['sol']} ; couru {couru:.1f} m ; code arrivé (hors le calcul des sons, qui attend le premier geste) après la prise de contrôle : {tard or 'aucun'} ; objets {m0} puis {m1}"); nav.close()
        if t == 'O02':
            # (sans mémoire du navigateur : ni localStorage ni sessionStorage ; puis une mise à jour au milieu, les tampons gardés)
            nav, p = page(pw, 'lieu=nagoro', "for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { get() { throw new DOMException('refusé', 'SecurityError'); } });"); m = p.evaluate(JOUER); dire('O02 sans stockage', m == 'jeu' and not p.erreurs, f'mode {m} ; erreurs {p.erreurs}'); nav.close()
            nav, p = page(pw, 'lieu=itsukushima', attendre=False); aller(p, 'lieu=itsukushima'); p.evaluate("localStorage.setItem('baladeTampons', JSON.stringify({ itsukushima: ['torii'] }))"); n = [0]
            def vieux(r):
                # (un vieux fichier, d'avant la mise à jour : il lui manque ce que les autres lui demandent ; redemandé au serveur, le bon)
                if r.request.resource_type == 'fetch' or n[0]: return r.continue_()
                n[0] += 1; r.fulfill(body='export const rien = 1;', content_type='application/javascript')
            p.route('**/balade/qualite.js*', vieux); p.goto(f'http://localhost:{PORT}/balade/?lieu=itsukushima&perso=fille&langue=fr&compagnon=kon'); p.wait_for_function("window.__pret === true", timeout=90000)
            dire('O02 vieux fichier après une mise à jour', n[0] == 1 and p.evaluate("localStorage.getItem('baladeTampons')") == '{"itsukushima":["torii"]}', f"réparé seul ; tampons : {p.evaluate('localStorage.baladeTampons')}"); nav.close()
        if t == 'O03':
            nav, p = page(pw, 'lieu=udo'); L = []; f = lambda q: q.url.split('/')[-1].split('?')[0]; p.on('request', lambda q: q.resource_type == 'fetch' and L.append('demandé ' + f(q))); p.on('requestfailed', lambda q: L.append('annulé ' + f(q))); p.on('requestfinished', lambda q: q.resource_type == 'fetch' and L.append('reçu ' + f(q)))
            c = p.context.new_cdp_session(p); c.send('Network.enable'); c.send('Network.setCacheDisabled', {'cacheDisabled': True}); c.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 900, 'downloadThroughput': 3e5, 'uploadThroughput': 1e5})
            p.evaluate("void balade.jeu.partir('tottori').catch(() => { })"); p.wait_for_timeout(400); p.evaluate("void balade.jeu.partir('beppu').catch(() => { })"); p.wait_for_timeout(4500)
            dire('O03 Tottori puis Beppu', 'annulé tottori.js' in L and 'reçu beppu.js' in L and 'reçu tottori.js' not in L, L); nav.close()
            for nom, q, init in (('mode Économie', '&qualite=eco', ''), ('économie de données', '', "Object.defineProperty(navigator, 'connection', { value: { saveData: true } });")):
                nav, p = page(pw, 'lieu=udo' + q, init); L = []; p.on('request', lambda q: q.resource_type == 'fetch' and L.append(q.url.split('/')[-1])); p.evaluate("void balade.jeu.partir('yakushima')"); p.wait_for_timeout(2500); dire(f'O03 {nom}', not L, f'demandés d’avance : {L}'); nav.close()
        if t == 'O04':
            # (avancer puis reculer autour du seuil : un seul changement à l'aller, un seul au retour, et rien si l'on piétine sur la ligne)
            nav, p = page(pw, 'lieu=nagoro&demo&graine=7&rencontre=non&qualite=equilibre&heure=12&meteo=clair', tel=False); p.evaluate(COMPTE)
            r = p.evaluate("""() => { const M = balade.monde(), L = M.niveaux.fixes, e = balade.etat; let changements = 0, pire = 0; const vus = new Map(L.map((q) => [q, (q.n * 10 + q.k)]));
              const compter = () => { for (const q of L) if ((q.n * 10 + q.k) !== vus.get(q)) { vus.set(q, (q.n * 10 + q.k)); q.c = (q.c || 0) + 1; changements++; } };
              const x0 = e.x, z0 = e.z, h0 = M.lieu.monde.hauteur(x0, z0); __pas(1 / 30); compter(); for (const q of L) q.c = 0; changements = 0;
              for (let k = 0; k < 120; k++) { e.x = x0 + 0.7 * Math.sin(k * 0.9); __pas(1 / 30); compter(); } const pietine = Math.max(...L.map((q) => q.c || 0)), tri = [];
              for (const q of L) q.c = 0;
              for (const s of [1, -1]) for (let k = 0; k < 90; k++) { e.x = x0 + (s > 0 ? k : 90 - k) * 0.4; e.y = M.lieu.monde.hauteur(e.x, e.z); const c = __compte(); compter(); if (k === 0 || k === 89) tri.push(c[1]); }
              return { morceaux: L.length, pietine, allerRetour: Math.max(...L.map((q) => q.c || 0)), triangles: tri, collision: M.lieu.monde.hauteur(x0, z0) === h0 }; }""")
            dire('O04 détail à distance', r['pietine'] <= 1 and r['allerRetour'] <= 4 and r['collision'], r); nav.close()
        if t == 'O06':
            for lieu in ('iiyama', 'nagoro'):
                nav, p = page(pw, f'lieu={lieu}&demo&graine=7&rencontre=non&qualite=equilibre&heure=19&meteo=clair', tel=False); p.evaluate(COMPTE)
                r = p.evaluate("""() => { const G = new Set(), Mt = new Set(); let maillages = 0, instances = 0; balade.scene.traverse((o) => { if (!o.isMesh) return; maillages++; G.add(o.geometry); Mt.add(o.material); if (o.isInstancedMesh || o.geometry.isInstancedBufferGeometry) instances++; });
                  const i = balade.rendu.info, face = __compte(3); balade.cam.lacet += Math.PI; const dos = __compte(5); return { maillages, geometries: G.size, matieres: Mt.size, instances, appelsEtTriangles: face, dos, memoire: { ...i.memory } }; }""")
                dire(f'O06 {lieu}', r['matieres'] < r['maillages'] / 3, r); nav.close()
        if t == 'O07':
            # (par le vrai menu, sous l'averse, avec la rencontre ; puis retour au réglage d'avant)
            nav, p = page(pw, 'lieu=beppu&heure=17&meteo=averse&rencontre=oui&graine=7'); mode = p.evaluate(JOUER)
            CAD = """async () => { const M = balade.monde(), f = M.finale.rendre; let n = 0; M.finale.rendre = function (...a) { n++; return f.apply(this, a); }; const t = performance.now(); await new Promise((ok) => setTimeout(ok, 2500)); M.finale.rendre = f; return Math.round(n / (performance.now() - t) * 1000); }"""
            def choisir(q): return p.evaluate("""async (q) => { document.querySelector('.btn-menu').click(); await new Promise((ok) => setTimeout(ok, 300)); document.querySelector(`[data-menuqualite="${q}"]`).click(); await new Promise((ok) => setTimeout(ok, 200)); document.querySelector('.menu .fermer').click(); await new Promise((ok) => setTimeout(ok, 400)); return [localStorage.baladeQualite ?? null, +(balade.rendu.getPixelRatio()).toFixed(2), balade.etat.mode]; }""", q)
            f0 = p.evaluate('+balade.rendu.getPixelRatio().toFixed(2)'); a = p.evaluate(CAD); m1 = choisir('eco'); b = p.evaluate(CAD); pluie = p.evaluate('balade.vie.E.pluie')
            x = p.evaluate("""async () => { const e = balade.etat, x = e.x, z = e.z, t = performance.now(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS' })); while (Math.hypot(e.x - x, e.z - z) < 0.01 && performance.now() - t < 1000) await new Promise(requestAnimationFrame); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' })); return Math.round(performance.now() - t); }""")
            # (l'onglet quitté, puis repris)
            r = p.evaluate("""async () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise((ok) => setTimeout(ok, 1500)); delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); await new Promise((ok) => setTimeout(ok, 500)); return [balade.etat.mode, balade.vie.E.pluie]; }"""); c = p.evaluate(CAD)
            m2 = choisir('auto'); d = p.evaluate(CAD)
            dire('O07 économie', mode == 'jeu' and 29 <= b <= 38 and 29 <= c <= 38 and d > 45 and m2[1] == f0 and x < 150 and pluie > 0.5 and not p.erreurs, f'images par seconde : avant {a}, Économie {b}, onglet repris {c}, après {d} ; menu {m1} puis {m2}, finesse de départ {f0} ; pluie {pluie:.2f} ; premier pas {x} ms après la touche ; reprise {r}'); nav.close()
        if t == 'O08':
            nav, p = page(pw, 'lieu=tsubosaka&heure=12&meteo=clair&rencontre=non&qualite=auto'); p.evaluate(JOUER)
            p.evaluate("""() => { const M = balade.monde(), f = M.finale.rendre, gl = balade.rendu.getContext(); window.CH = { gpu: 0, cpu: 0 };
              const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
              gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }'));
              gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\\nprecision highp float; uniform int n; out vec4 c; void main() { float a = gl_FragCoord.x * 0.01; for (int i = 0; i < n; i++) a = sin(a * 1.7 + gl_FragCoord.y * 0.013) * 1.3; c = vec4(a); }')); gl.linkProgram(pr); const un = gl.getUniformLocation(pr, 'n'), va = gl.createVertexArray();
              let fb = null, tw = 0, th = 0, tx = null; const px = new Uint8Array(4);
              M.finale.rendre = function (...a) { const r = f.apply(this, a), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
                if (CH.cpu) { const t = performance.now(); while (performance.now() - t < CH.cpu); }
                if (CH.gpu) { if (W !== tw || H !== th) { tw = W; th = H; gl.deleteTexture(tx); tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); fb ||= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); }
                  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.useProgram(pr); gl.uniform1i(un, CH.gpu); gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); balade.rendu.resetState(); }
                return r; };
              window.J = []; let n = 0, t0 = performance.now(); const g = M.finale.rendre; M.finale.rendre = function (...a) { n++; return g.apply(this, a); }; setInterval(() => { const t = performance.now(); J.push([+(n / (t - t0) * 1000).toFixed(0), +(balade.rendu.getPixelRatio() / 2).toFixed(3)]); n = 0; t0 = t; }, 2000); }""")
            base = p.evaluate('balade.rendu.getPixelRatio() / 2'); p.wait_for_timeout(5000)
            # (la charge : 38 ms par image à pleine finesse, mesurés ici)
            n = p.evaluate("""async () => { CH.gpu = 400; const att = (k) => new Promise((ok) => { const f = () => (k-- ? requestAnimationFrame(f) : ok()); f(); }); for (let i = 0; i < 9; i++) { await att(6); const t = performance.now(); await att(12); const ms = (performance.now() - t) / 12; CH.gpu = Math.max(50, Math.round(CH.gpu * Math.min(3, 38 / ms))); } return CH.gpu; }""")
            p.evaluate('J.length = 0'); p.wait_for_timeout(34000); g = p.evaluate('J.slice()'); p.evaluate('CH.gpu = 0; J.length = 0'); p.wait_for_timeout(75000); calme = p.evaluate('J.slice()'); texte = p.evaluate("[document.querySelector('.mini-carte canvas, canvas.mini, #mini-carte canvas')?.width ?? null, devicePixelRatio]")
            bas = min(q[1] for q in g) / base; dire('O08 charge graphique puis calme', 0.7 <= bas < 1 and g[-1][0] >= 29 and calme[-1][1] > g[-1][1], f'finesse {[round(100 * q[1] / base) for q in g]} %, images par seconde {[q[0] for q in g]} ; au calme {[round(100 * q[1] / base) for q in calme]} % ; carte et écran : {texte}')
            aller(p, 'lieu=tsubosaka&heure=12&meteo=clair&rencontre=non&qualite=auto'); p.evaluate("localStorage.removeItem('baladePalier')"); aller(p, 'lieu=tsubosaka&heure=12&meteo=clair&rencontre=non&qualite=auto'); p.evaluate(JOUER)
            r = p.evaluate("""async () => { const M = balade.monde(), f = M.finale.rendre; let n = 0; M.finale.rendre = function (...a) { n++; const t = performance.now(); while (performance.now() - t < 26); return f.apply(this, a); }; const L = [], t0 = performance.now(); for (let k = 0; k < 14; k++) { n = 0; const t = performance.now(); await new Promise((ok) => setTimeout(ok, 2000)); L.push([Math.round(n / (performance.now() - t) * 1000), Math.round(50 * balade.rendu.getPixelRatio()) / 100]); } return L; }""")
            dire('O08 charge du processeur', len({q[1] for q in r[-5:]}) == 1, f'images par seconde et finesse : {r}'); print('  erreurs :', p.erreurs); nav.close()
print('défauts :', ', '.join(defauts) or 'aucun')
