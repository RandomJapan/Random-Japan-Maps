"""Le temps vivant dans chaque lieu (V2, lot 2, 2026-12-23) : le lieu s'ouvre sans erreur, ses flaques et ses abris se calculent vite, ceux qui se promènent s'abritent et reviennent ; quatre images
(midi clair, soir sous l'averse, juste après, la nuit), du départ du lieu.
  python -X utf8 -u outils/balade/temps_lieux.py lieu1,lieu2 DOSSIER --port 8127 [--sans-gens] [--vues midi,pluie,apres,nuit]"""
import json, sys
from pathlib import Path
from commun import Balade, opt, sync_playwright, ARGS, PORT
D = Path(ARGS[1]); D.mkdir(parents=True, exist_ok=True)
VUES = {'midi': "{ heure: 12.5, meteo: 'clair' }", 'pluie': "{ heure: 17.7, meteo: '%s' }", 'apres': "{ heure: 17.9, apres: 15 }", 'nuit': "{ heure: 21, meteo: 'clair' }"}
with sync_playwright() as pw:
    for lieu in ARGS[0].split(','):
        b = Balade(pw, lieu=lieu); p = b.p; J = p.evaluate
        p.goto(f"http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&demo&graine=7&rencontre=non&heure=12&meteo=clair{'&saison=' + opt('--saison') if opt('--saison') else ''}"); p.wait_for_function('window.__pret === true', timeout=60000)
        J("() => { document.querySelector('.aide')?.classList.add('vue'); window.__va = (t) => { for (let k = 0; k < Math.round(t * 30); k++) __pas(1 / 30, []); }; }")
        J("async () => { __va(0.3); for (let k = 0; k < 60 && balade.etat.mode !== 'jeu'; k++) { __appuyer(); __va(0.4); await new Promise((ok) => setTimeout(ok, 5)); } }")
        i = J("(() => { const V = balade.vie; return { flaques: V.flaques.liste.length, ms: [Math.round(V.dureeFlaques), Math.round(V.dureeAbris)], gens: V.refuges.gens.map((g) => g.p.id), abris: V.abris.length, saison: V.E.saison, mode: balade.etat.mode }; })()")
        print('==', lieu, json.dumps(i, ensure_ascii=False))
        mouille = 'neige' if i['saison'] == 'hiver' else 'averse'
        for nom in opt('--vues', 'midi,pluie,apres,nuit').split(','):
            r = J(f"() => {{ const r = balade.vie.forcer({VUES[nom].replace('%s', mouille)}); __va(1.2); return r; }}"); p.wait_for_timeout(60); J("__pas(1 / 30, [])")
            p.screenshot(path=str(D / f'{lieu}-{nom}.jpg'), type='jpeg', quality=82)
            if r: print('   refusé :', nom, r)
        if '--sans-gens' not in ARGS and i['gens'] and mouille == 'averse':
            r = J("""() => { const V = balade.vie, vu = {}; V.forcer({ heure: 12, meteo: 'averse' }); for (let k = 0; k < 100; k++) { __va(1); V.T.imposer('averse', { net: true }); if (Object.values(V.refuges.etats()).every((e) => e === 'la' || e === 'dehors')) break; }
              const la = { ...V.refuges.etats() }, sec = V.refuges.gens.filter((g) => g.etat === 'la').map((g) => V.couvert(g.p.etat.x, g.p.etat.z));
              V.forcer({ meteo: 'clair' }); let n = 0; for (; n < 130; n++) { __va(1); if (Object.values(V.refuges.etats()).every((e) => e === 'libre' || e === 'cause')) break; } const ou = V.refuges.gens.filter((g) => g.etat !== 'libre').map((g) => [g.p.id, g.etat, +g.p.etat.x.toFixed(1), +g.p.etat.z.toFixed(1), g.abri && [g.abri.x.toFixed(1), g.abri.z.toFixed(1)], g.p.etat.trajet && [g.p.etat.trajet.i, g.p.etat.trajet.points.length, +g.p.etat.trajet.bloque.toFixed(1)]]); return { ou, la, sec, retour: V.refuges.etats(), n }; }""")
            ok = all(r['sec']) and all(e in ('libre', 'cause') for e in r['retour'].values())
            print('  ', 'ok    ' if ok else 'DÉFAUT', 'sous la pluie', r['la'], '| au sec', r['sec'], '| revenus en', r['n'], 's', '' if ok else r['ou'])
        print('   erreurs :', b.erreurs or 'aucune'); b.nav.close()
