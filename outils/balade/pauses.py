# -*- coding: utf-8 -*-
"""D'où viennent les pauses des premières secondes ? La balade s'ouvre comme sur un téléphone (processeur ralenti --cpu fois), le voyageur avance tout droit, et chaque image de plus de
--seuil ms est expliquée : quel script l'a prise, et combien. (V4.1, 2026-12-28 ; « long-animation-frame » du navigateur)
    python -X utf8 -u outils/balade/pauses.py lieu [--cpu 4] [--seuil 50] [--duree 12] [--plus "&qualite=leger"] [--retour] [--port 8123]
--retour : la visite suivante, le décor relu. Les ouvriers, eux, ne sont pas ralentis : jalons.py pour les durées."""
import sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
GUET = """(() => { window.__longues = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) __longues.push({ t: e.startTime, d: e.duration, rendu: e.renderStart ? e.startTime + e.duration - e.renderStart : 0,
  scripts: e.scripts.map((s) => [s.invoker || s.invokerType, s.sourceFunctionName || '', (s.sourceURL || '').split('/').pop().split('?')[0] + ':' + s.sourceCharPosition, Math.round(s.duration), Math.round(s.forcedStyleAndLayoutDuration)]) }); }).observe({ type: 'long-animation-frame', buffered: true }); })()"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script("localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); localStorage.setItem('baladeVue', '1')"); ctx.add_init_script(GUET)
    for tour in range(2 if '--retour' in ARGS else 1):
        p = ctx.new_page(); p.on('pageerror', lambda e: print('ERREUR page :', e)); c = ctx.new_cdp_session(p); c.send('Emulation.setCPUThrottlingRate', {'rate': float(opt('--cpu', '4'))})
        p.goto(f"http://localhost:{opt('--port', '8123')}/balade/?lieu={ARGS[0]}&perso=fille&langue=fr&compagnon=kon&garde=oui{opt('--plus', '')}"); p.wait_for_function('window.__pret === true', timeout=120000)
        t0 = p.evaluate("""() => { performance.mark('pret'); balade.etat.mode = 'jeu'; dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp', key: 'ArrowUp' })); window.chantier?.tranquille?.then(() => { window.__complet = performance.now(); }); return performance.now(); }""")
        p.wait_for_timeout(int(float(opt('--duree', '12')) * 1000)); L = p.evaluate('__longues'); fin = p.evaluate('window.__complet ?? null')
        if tour or '--retour' not in ARGS:
            print(f"{ARGS[0]} : jeu prêt à {t0 / 1000:.1f} s" + (f", complet {(fin - t0) / 1000:.1f} s après" if fin else ''))
            for q in L:
                if q['t'] > t0 and q['d'] >= float(opt('--seuil', '50')): print(f"  +{(q['t'] - t0) / 1000:5.2f} s  {q['d']:4.0f} ms :", ' | '.join(f'{a} {b} {f} {d} ms' for a, b, f, d, _ in sorted(q['scripts'], key=lambda s: -s[3])[:4]))
        p.close()
    nav.close()
