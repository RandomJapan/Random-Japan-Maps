"""Les pauses du temps vivant (2026-12-23) : en temps réel, processeur ralenti, on demande un changement (la pluie, la bourrasque, le soir, la rencontre) et on relève les images longues qui suivent, avec
les fonctions qui les occupent.
  python -X utf8 -u outils/balade/pauses.py nagoro --port 8127 [--cas pluie,eclaircie,vent,soir,rencontre] [--cpu 4]"""
import json
from commun import Balade, opt, sync_playwright, ARGS, PORT
LIEU, CPU = ARGS[0], float(opt('--cpu', '4'))
CAS = {'rien': ("0", 5), 'neige': ("balade.vie.forcer({ meteo: 'neige', net: false })", 24), 'pluie': ("balade.vie.forcer({ meteo: 'averse', net: false })", 24), 'eclaircie': ("balade.vie.forcer({ meteo: 'clair', net: false })", 8), 'vent': ("balade.vie.forcer({ vent: 1 })", 5), 'soir': ("balade.vie.T.allerA(19.5, 5)", 8), 'rencontre': ("balade.vie.forcer({ heure: 18, apres: 20, rencontre: true })", 8)}
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU); p = b.p
    p.goto(f"http://localhost:{PORT}/balade/?lieu={LIEU}&perso=fille&langue=fr&compagnon=kon&qualite=equilibre&heure=15&meteo=clair&graine=7&rencontre=non")
    p.wait_for_function('!!window.balade?.vie', timeout=60000); p.wait_for_timeout(2500)
    cdp = p.context.new_cdp_session(p); p.mouse.click(400, 300); p.keyboard.press('Escape'); p.wait_for_timeout(300)
    p.evaluate("() => { if (balade.etat.mode !== 'jeu') balade.etat.mode = 'jeu'; window.__t = []; let d = performance.now(); const b = (n) => { __t.push([n, n - d]); d = n; requestAnimationFrame(b); }; requestAnimationFrame(b); }")
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU}); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500}); p.wait_for_timeout(1500)
    for cas in opt('--cas', 'pluie,eclaircie,vent,soir,rencontre').split(','):
        js, t = CAS[cas]
        if cas == 'rencontre': p.evaluate("() => { const e = balade.etat; e.x = -10; e.z = 6; e.cap = -1.57; e.y = balade.monde().lieu.monde.hauteur(-10, 6, 1); balade.cam.lacet = 1.57; }"); p.wait_for_timeout(1200)
        cdp.send('Profiler.start'); p.evaluate("__t.length = 0"); p.evaluate(js); p.wait_for_timeout(int(t * 1000)); P = cdp.send('Profiler.stop')['profile']
        im = p.evaluate("__t"); lents = sorted((round(d), round(n - im[0][0])) for n, d in im if d > 60)[::-1][:8]
        print('==', cas, '|', len(im), 'images | plus de 100 ms :', sum(d > 100 for _, d in im), '| les plus longues (durée, à quel moment, ms) :', lents, '| mode', p.evaluate('balade.etat.mode'))
        # (les fonctions, seulement pendant les images longues : le profil et la page partagent la même horloge, à un décalage près : le début)
        N = {n['id']: n for n in P['nodes']}; pere = {c: n['id'] for n in P['nodes'] for c in n.get('children', [])}; h, pile = P['startTime'], {}
        inst = []
        for s, dt in zip(P['samples'], P['timeDeltas']): h += dt; inst.append(((h - P['startTime']) / 1000, s, dt / 1000))
        for d, fin in lents[:4]:
            if d < 80: continue
            C = {}
            for t0, s, dt in inst:
                if fin - d - 60 <= t0 <= fin + 60:
                    noms, k = [], s
                    while k in N and len(noms) < 5: f = N[k]['callFrame']; noms.append(f"{f['functionName'] or '·'}:{f['url'].split('/')[-1].split('?')[0]}:{f['lineNumber'] + 1}"); k = pere.get(k)
                    if not noms[0].startswith('(idle'): C[' < '.join(noms)] = C.get(' < '.join(noms), 0) + dt
            print('  ', d, 'ms :'); [print(f'      {v:6.1f}', q[:230]) for q, v in sorted(C.items(), key=lambda e: -e[1])[:5]]
    print('erreurs :', b.erreurs or 'aucune'); b.nav.close()
