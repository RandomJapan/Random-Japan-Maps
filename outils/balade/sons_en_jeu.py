# -*- coding: utf-8 -*-
"""Ce qui sort vraiment du haut-parleur, en temps réel (2026-12-24, la V3) : le niveau (dB) sous l'averse dehors puis sous un toit, le son coupé puis remis au menu,
l'onglet caché puis revenu ; le nombre de contextes audio, de travailleurs (Worker) et de boucles encore en marche à la fin ; puis dans un deuxième lieu.
  python -X utf8 -u outils/balade/sons_en_jeu.py --port 8140 [--lieu nagoro] [--dehors x,z] [--dedans x,z] [--ensuite itsukushima]
Un analyseur est glissé juste avant la sortie de chaque contexte. L'oreille reste seule juge du timbre : l'outil dit seulement ce qui sonne, et de combien."""
import json, sys
from playwright.sync_api import sync_playwright
from commun import opt, PORT
sys.stdout.reconfigure(encoding='utf-8')
ESPION = """(() => { localStorage.setItem('modeDev', 'oui'); const R = window.__son = { ctx: [], w: 0, wFinis: 0, boucles: new Set(), ana: null };
  const C = window.AudioContext, connect = AudioNode.prototype.connect;
  window.AudioContext = class extends C { constructor(...a) { super(...a); R.ctx.push(this); const n = this.createAnalyser(); n.fftSize = 32768; connect.call(n, this.destination); R.ana = n; } };
  AudioNode.prototype.connect = function (d, ...a) { return connect.call(this, d instanceof AudioDestinationNode && R.ana && this !== R.ana ? R.ana : d, ...a); };
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.loop) { R.boucles.add(this); this.addEventListener('ended', () => R.boucles.delete(this)); } return st.apply(this, a); };
  const W = window.Worker; window.Worker = class extends W { constructor(...a) { super(...a); R.w++; } terminate() { R.wFinis++; super.terminate(); } };
  window.__niveau = async (s) => { const d = new Float32Array(32768); let e = 0, n = 0; const fin = performance.now() + s * 1000; while (performance.now() < fin) { await new Promise((ok) => setTimeout(ok, 350)); if (R.ctx.at(-1)?.state !== 'running') { n++; continue; } R.ana.getFloatTimeDomainData(d); let q = 0; for (const v of d) q += v * v; e += q / d.length; n++; } return +(10 * Math.log10(e / Math.max(1, n) + 1e-12)).toFixed(1); }; })()"""
ETAT = "() => ({ contextes: __son.ctx.length, etat: __son.ctx.map((c) => c.state), travailleurs: __son.w - __son.wFinis, boucles: __son.boucles.size })"
LIEU, dehors, dedans, ensuite = opt('--lieu', 'nagoro'), opt('--dehors'), opt('--dedans'), opt('--ensuite', 'itsukushima')
defauts = []
def dire(nom, ok, quoi): print(('ok     ' if ok else 'DÉFAUT ') + nom, '|', quoi, flush=True); ok or defauts.append(nom)
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
    p = nav.new_context(viewport=dict(width=900, height=520)).new_page(); p.add_init_script(ESPION); err = []; p.on('pageerror', lambda e: err.append(str(e)[:160]))
    def ouvrir(lieu, q):
        p.goto(f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&rencontre=non&gele=oui&graine=7&{q}'); p.wait_for_function("window.balade && balade.monde?.() && balade.etat.mode !== undefined && !document.body.classList.contains('charge')", timeout=60000)
        for _ in range(40):
            p.keyboard.press('Space'); p.wait_for_timeout(180)
            if p.evaluate("balade.etat.mode") == 'jeu' and p.evaluate("!!__son.ctx.length"): break
    aller = lambda q: p.evaluate("([x, z]) => { const e = balade.etat, r = balade.renard; e.x = x; e.z = z; e.y = balade.monde().lieu.monde.hauteur(x, z, 1); r.x = x + 0.8; r.z = z; r.y = e.y; balade.jeu.cameraDerriere(0); }", [float(v) for v in q.split(',')])
    ouvrir(LIEU, 'heure=12&meteo=averse')
    if not dehors or not dedans:
        # (un point à ciel ouvert, et le plus proche sous un toit où l'on tient debout)
        q = p.evaluate("""() => { const M = balade.monde(), W = M.lieu.monde, e = balade.etat, V = M.vie; if (!V) return null; const toit = (x, z) => V.pluieIci(x, z, W.hauteur(x, z, 1)).toit > 0.6;
          let ici = null, la = null; for (let r = 0; r < 40 && !(ici && la); r += 0.6) for (let a = 0; a < 6.28; a += 0.3) { const x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r; if (!W.libre(x, z, W.hauteur(x, z, 1), [], null)) continue; if (toit(x, z)) la ??= [x, z]; else ici ??= [x, z]; } return [ici, la]; }""")
        if q and q[0] and q[1]: dehors, dedans = [','.join(f'{v:.2f}' for v in c) for c in q]
    p.wait_for_timeout(9000)  # (les boucles se fabriquent, une dizaine de secondes)
    if dehors: aller(dehors); p.wait_for_timeout(1800)
    a = p.evaluate("__niveau(4)"); b = None
    if dedans: aller(dedans); p.wait_for_timeout(2200); b = p.evaluate("__niveau(4)")
    dire('la pluie dehors, puis sous un toit', a > -75 and (b is None or a - 14 < b < a + 1.5), f'{a} dB dehors {dehors} ; {b} dB dedans {dedans}')
    p.evaluate("async () => { (await import('./son.js')).son.regler(false); }"); p.wait_for_timeout(500); c = p.evaluate("__niveau(1.2)"); e1 = p.evaluate(ETAT)
    dire('son coupé', e1['etat'][-1] == 'suspended', f'{c} dB, {e1}')
    p.evaluate("async () => { (await import('./son.js')).son.regler(true); }"); p.wait_for_timeout(900); d = p.evaluate("__niveau(2)"); dire('son remis', d > -75, f'{d} dB')
    p.evaluate("() => { Object.defineProperty(document, 'hidden', { get: () => window.__cache, configurable: true }); window.__cache = true; document.dispatchEvent(new Event('visibilitychange')); }"); p.wait_for_timeout(600); e2 = p.evaluate(ETAT)
    p.evaluate("() => { window.__cache = false; document.dispatchEvent(new Event('visibilitychange')); }"); p.wait_for_timeout(1200); f = p.evaluate("__niveau(2)"); e3 = p.evaluate(ETAT)
    dire('page cachée, puis revenue', e2['etat'][-1] == 'suspended' and e3['etat'][-1] == 'running' and f > -75, f"cachée : {e2['etat']} ; revenue : {f} dB")
    dire('un contexte, un travailleur au plus', e3['contextes'] == 1 and e3['travailleurs'] <= 1, e3)
    ouvrir(ensuite, 'heure=12&meteo=clair'); p.wait_for_timeout(8000); g = p.evaluate("__niveau(4)"); e4 = p.evaluate(ETAT)
    dire(f'{LIEU} puis {ensuite}', g > -75 and e4['contextes'] == 1 and e4['travailleurs'] <= 1, f'{g} dB, {e4}')
    print('erreurs :', err or 'aucune', '| défauts :', defauts or 'aucun'); nav.close()
