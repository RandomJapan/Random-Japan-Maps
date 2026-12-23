"""Les tests de la V2 qui se jouent image par image dans les autres lieux (lot 2, 2026-12-23 ; la grille : recette_v2.py). Chacun ouvre sa page : on peut en lancer plusieurs à la fois.
  python -X utf8 -u outils/balade/recette_lot2.py T02,T03,T05,T06,A01,S01,S02,S04,B01,Y02,Y03,Y04,Y05 DOSSIER --port 8127"""
import json, sys
from pathlib import Path
from commun import Balade, opt, sync_playwright, ARGS, PORT
D = Path(ARGS[1]); D.mkdir(parents=True, exist_ok=True); defauts = []
def dire(nom, ok, quoi): print(('ok     ' if ok else 'DÉFAUT ') + nom, '|', quoi if isinstance(quoi, str) else json.dumps(quoi, ensure_ascii=False)); ok or defauts.append(nom)
AIDE = """async () => { document.querySelector('.aide')?.classList.add('vue'); window.__va = (t, codes) => { for (let k = 0; k < Math.round(t * 30); k++) __pas(1 / 30, codes || []); };
  window.__pose = (x, z, cap, d = 6.4) => { const e = balade.etat, r = balade.renard, M = balade.monde().lieu.monde; e.x = x; e.z = z; e.cap = cap; e.y = M.hauteur(x, z, M.hauteur(x, z) + 1); balade.cam.lacet = cap + Math.PI; balade.cam.tangage = 0.3; balade.cam.distance = d; r.x = x - Math.sin(cap) * 1.1 + 0.5; r.z = z - Math.cos(cap) * 1.1; r.y = e.y; balade.camera.userData.place = false; };
  window.__n = { gouttes: [], rond: 0, gerbe: 0, pas: 0, durees: [] }; const E = balade.monde().effets, a = E.rond, b = E.eclabousser, c = E.empreinte; E.rond = (...q) => { __n.rond++; return a.apply(E, q); }; E.eclabousser = (...q) => { __n.gerbe++; __n.gouttes.push(q[3]); return b.apply(E, q); };
  E.empreinte = (...q) => { if (Math.hypot(q[0] - balade.etat.x, q[2] - balade.etat.z) > 2.2) return c.apply(E, q); __n.pas++; __n.durees.push(Math.round(q[6]?.duree ?? 0)); return c.apply(E, q); };
  __va(0.3); for (let k = 0; k < 60 && balade.etat.mode !== 'jeu'; k++) { __appuyer(); __va(0.4); await new Promise((ok) => setTimeout(ok, 5)); } }"""
with sync_playwright() as pw:
    b = None
    def aller(lieu, params, garder=False, tenue=None):
        global b
        if b and not garder: print('  erreurs :', b.erreurs) if b.erreurs else None; b.nav.close(); b = None
        if not b: b = Balade(pw, lieu=lieu)
        if tenue: b.p.evaluate("([t, q]) => { localStorage.setItem('baladeTenue', t); localStorage.setItem('baladeTampons', q); }", [tenue, json.dumps({'himeji': ['sakura', 'hishi', 'okiku', 'tenshu', 'koi']})])
        b.p.goto(f"http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&demo&{'' if 'compagnon=' in params else 'compagnon=kon&'}{params}"); b.p.wait_for_function('window.__pret === true', timeout=60000); b.p.evaluate(AIDE); return b.p
    photo = lambda p, n: p.screenshot(path=str(D / f'{n}.jpg'), type='jpeg', quality=84)
    LIEU3 = {'nagoro': (14, 5.5, 3.1), 'beppu': (42.6, 0.5, -0.35), 'iiyama': (14, -42, 3.1416)}
    for t in ARGS[0].split(','):
        if t == 'T02':
            # (de Nagoro à Beppu au crépuscule : la même heure ; l'onglet caché deux fois)
            p = aller('nagoro', 'graine=7&rencontre=non'); p.evaluate("() => { balade.vie.forcer({ heure: 18.2 }); __va(12); }"); h0 = p.evaluate("balade.vie.E.heure")
            p = aller('beppu', 'graine=7&rencontre=non', garder=True); h1 = p.evaluate("balade.vie.E.heure")
            r = p.evaluate("""() => { const o = []; for (let k = 0; k < 2; k++) { const h = balade.vie.E.heure; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); __va(3); const c = balade.vie.E.heure; delete document.hidden; __n.rond = __n.gerbe = 0; __pas(1 / 30, []); o.push([+(c - h).toFixed(4), __n.rond + __n.gerbe]); __va(1); } return o; }""")
            dire('T02 Nagoro puis Beppu', abs(h1 - h0) < 0.15 and all(q[0] == 0 and q[1] == 0 for q in r), f'{h0:.2f} h -> {h1:.2f} h ; onglet caché (heure passée, effets au retour) : {r}')
        if t == 'T03':
            # (le monde : trois jours joués par saison ; Iiyama garde l'hiver)
            for lieu in opt('--lieux', 'nagoro,iiyama').split(','):
                s = []
                for j in (0, 3, 6, 9, 12):
                    p = aller(lieu, 'graine=7&rencontre=non'); p.evaluate(f"localStorage.setItem('baladeHeure', JSON.stringify({{ h: 12, j: {j} }}))")
                    p = aller(lieu, 'graine=7&rencontre=non', garder=True); s.append(p.evaluate("[balade.vie.E.saison, balade.monde().saison, (balade.monde().lieu.tampons || []).length]"))
                    if j < 12: photo(p, f'T03-{lieu}-{j}')
                vu = [q[0] for q in s]; dire(f'T03 {lieu}', vu == (['hiver'] * 5 if lieu == 'iiyama' else ['printemps', 'ete', 'automne', 'hiver', 'printemps']) and len({q[2] for q in s}) == 1, s)
        if t == 'T05':
            p = aller('iiyama', 'heure=11&meteo=neige&graine=7&rencontre=non'); p.evaluate("() => { __pose(8, -36, 2.9); __va(2); }"); photo(p, 'T05-neige'); a = p.evaluate("balade.vie.E.neige")
            p.evaluate("() => { balade.vie.forcer({ meteo: 'brume' }); __va(2); }"); photo(p, 'T05-brume'); c = p.evaluate("[balade.vie.E.neige, balade.vie.E.brume]")
            p.evaluate("() => { balade.vie.forcer({ meteo: 'clair' }); __va(2); }"); photo(p, 'T05-clair'); d = p.evaluate("[balade.vie.E.neige, balade.vie.E.brume, balade.vie.E.pluie]"); ref = p.evaluate("balade.vie.forcer({ meteo: 'averse' }).concat(balade.vie.forcer({ saison: 'ete' }))")
            dire('T05 neige, brume, clair', a > 0.9 and c[0] < 0.05 and c[1] > 0.5 and max(d) < 0.05 and len(ref) == 2, f'neige {a:.2f} ; brume {c} ; clair {d} ; refusés : {ref}')
        if t == 'T06':
            for lieu, (x, z, cap) in (('nagoro', (-10, 6, 1.57)), ('beppu', (41, 2, 0)), ('tottori', (44, 20, 0))):
                p = aller(lieu, 'heure=11&meteo=vent&graine=7&rencontre=non'); r = p.evaluate(f"""() => {{ __pose({x}, {z}, {cap}); __va(1); const V = balade.monde().mats.vent.ventDir.value, a0 = Math.atan2(V.x, V.y); balade.vie.forcer({{ capvent: (a0 * 180 / Math.PI) + 180 }});
                  let pire = 0, av = a0, t = 0; for (; t < 60; t += 1 / 30) {{ __pas(1 / 30, []); const a = Math.atan2(V.x, V.y), e = Math.abs(Math.atan2(Math.sin(a - av), Math.cos(a - av))); pire = Math.max(pire, e * 30); av = a; if (Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))) > 3.1) break; }}
                  const s = balade.monde().vapeurs?.material.uniforms.souffle.value; __va(3); return {{ s: +t.toFixed(0), pire: +pire.toFixed(3), vapeur: s && +(s.x * V.x + s.y * V.y).toFixed(2) }}; }}""")
                photo(p, f'T06-{lieu}'); dire(f'T06 le vent tourne, {lieu}', 20 < r['s'] < 59 and r['pire'] < 0.1 and (r['vapeur'] is None or r['vapeur'] > 0.3), r)
        if t == 'A01':
            for lieu in opt('--lieux', 'isaniwa,dogo').split(','):
                p = aller(lieu, 'heure=11&meteo=clair&graine=7&rencontre=non&gele=oui')
                r = p.evaluate("""() => { const G = balade.vie.refuges.gens, vu = {}; let n = 0, deux = null; for (let t = 0; t < 150; t += 1 / 15) { for (const q of balade.monde().passants) q.loin; __pas(1 / 15, []); for (const g of G) { if (g.abri?.avec) { vu[g.p.id] = vu[g.p.id] || new Set(); vu[g.p.id].add(g.etat); if (g.etat === 'la' && g.p.etat.avec && !deux) { deux = [g.p.id, g.abri.avec.id, +Math.hypot(g.p.etat.x - g.abri.avec.etat.x, g.p.etat.z - g.abri.avec.etat.z).toFixed(2)]; } } }
                    if (deux && !window.__vu) { window.__vu = true; const g = G.find((q) => q.p.id === deux[0]), a = g.p.etat, c = g.abri.avec.etat, mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, M = balade.monde().lieu.monde; for (let k = 0; k < 12; k++) { const u = g.abri.avec.etat.cap + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, x = mx + Math.sin(u) * 3.2, z = mz + Math.cos(u) * 3.2; if (M.libre(x, z, M.hauteur(x, z, a.y + 1))) { __pose(x, z, u + Math.PI, 3.6); break; } } __va(1.2); break; } }
                  return { deux, etats: Object.fromEntries(Object.entries(vu).map(([k, v]) => [k, [...v]])) }; }""")
                photo(p, f'A01-{lieu}'); f = p.evaluate("""() => { let t = 0; for (; t < 60; t += 1 / 15) { __pas(1 / 15, []); if (balade.vie.refuges.gens.every((g) => !g.abri)) break; } return [Math.round(t), balade.monde().passants.filter((q) => q.etat.avec || q.etat.cause).length]; }""")
                dire(f'A01 une causerie, {lieu}', bool(r['deux']) and f[0] < 60 and f[1] == 0, {**r, 'finie en': f})
        if t == 'R01':
            # (le soir, les promeneurs vont se reposer un moment sous un toit, puis repartent)
            for lieu in opt('--lieux', 'nagoro,gokayama').split(','):
                p = aller(lieu, 'heure=20.5&meteo=clair&graine=7&rencontre=non&gele=oui')
                r = p.evaluate("""() => { const G = balade.vie.refuges.gens, vu = {}, M = balade.monde().lieu.monde; let photo = null; for (let t = 0; t < 420; t += 1 / 15) { __pas(1 / 15, []); const e = balade.vie.refuges.etats(); for (const id in e) if (e[id] === 'repos') { vu[id] = (vu[id] || 0) + 1 / 15; if (!photo && vu[id] > 2) photo = id; } if (photo) break; }
                    if (photo) { const q = G.find((g) => g.p.id === photo).p.etat, c = q.capVoulu ?? q.cap; for (let k = 0; k < 12; k++) { const u = c + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, x = q.x + Math.sin(u) * 3.4, z = q.z + Math.cos(u) * 3.4; if (M.libre(x, z, M.hauteur(x, z, q.y + 1))) { __pose(x, z, u + Math.PI + 0.35, 4); break; } } __va(0.8); }
                    return { photo }; }"""); photo(p, f'R01-{lieu}')
                f = p.evaluate("""() => { const vu = new Set(), partis = new Set(); for (let t = 0; t < 180; t += 1 / 15) { __pas(1 / 15, []); const e = balade.vie.refuges.etats(); for (const id in e) { if (e[id] === 'repos') vu.add(id); else if (vu.has(id) && e[id] === 'libre') partis.add(id); } } return { vus: [...vu], repartis: [...partis] }; }""")
                dire(f'R01 le repos du soir, {lieu}', len(f['vus']) > 0, {**r, **f})
        if t in ('S01', 'S02'):
            lieu, (x, z, cap), forts = ('iiyama', (14, -42, 0), ("{ meteo: 'clair' }", "{ meteo: 'neige' }")) if t == 'S01' else ('tottori', (-20, 20, 2.6), ("{ meteo: 'clair' }", "{ meteo: 'vent' }"))
            p = aller(lieu, 'heure=11&graine=7&rencontre=non'); r = {}
            for k, f in enumerate(forts):
                r[k] = p.evaluate(f"""() => {{ balade.vie.forcer({f}); __va(3); const M = balade.monde().lieu.monde; let q = [{x}, {z}, {cap}]; for (let i = 0; i < 40; i++) {{ const a = {cap} + i * 0.6; if ([1, 2, 3, 4, 5, 6].every((d) => M.libre({x} + Math.sin(a) * d, {z} + Math.cos(a) * d, M.hauteur({x} + Math.sin(a) * d, {z} + Math.cos(a) * d)))) {{ q[2] = a; break; }} }}
                  __pose(...q); __n.pas = 0; __n.durees = []; const e = balade.etat, x0 = e.x, z0 = e.z; __va(2.4, ['ArrowUp']); const n = __n.pas, d = Math.max(...__n.durees), m = Math.hypot(e.x - x0, e.z - z0); __va(1.5); const n1 = __n.pas; __va(2); return {{ pas: n, metres: +m.toFixed(1), duree: d, arret: __n.pas - n1 }}; }}"""); photo(p, f'{t}-{k}')
            dire(f'{t} les traces, {lieu}', all(q['pas'] >= 6 and q['arret'] == 0 for q in r.values()) and r[1]['duree'] < 0.75 * r[0]['duree'], r)
        if t == 'S04':
            p = aller('itsukushima', 'heure=11&meteo=clair&graine=7&rencontre=non'); r = p.evaluate("""() => { const M = balade.monde().lieu.monde, T = balade.monde().lieu.terrain; let q = null; const m = {}; for (const [n, c] of [['marche', ['ArrowUp']], ['course', ['ArrowUp', 'ShiftLeft']]]) { __pose(38, 2.5, Math.PI); __n.rond = __n.gerbe = 0; __n.gouttes = []; const z0 = balade.etat.z; __va(n === 'marche' ? 5 : 2.6, c); m[n] = { metres: +(z0 - balade.etat.z).toFixed(1), rond: __n.rond, gerbe: __n.gerbe, gouttes: Math.round(__n.gouttes.reduce((a, b) => a + b, 0) / (__n.gouttes.length || 1)) }; } return m; }"""); photo(p, 'S04')
            dire('S04 le rivage', r['marche']['rond'] + r['course']['rond'] > 0 and r['course']['gouttes'] > r['marche']['gouttes'], r)
        if t == 'B01':
            p = aller('kinkakuji', 'heure=13&meteo=clair&graine=7&rencontre=non&saison=ete'); s = "(() => { const o = {}; for (const [n, q] of [['aube', { heure: 5.5, saison: S }], ['midi', { heure: 13 }], ['soir', { heure: 19.2 }], ['nuit', { heure: 23 }], ['midi pluie', { heure: 13, meteo: 'averse' }]]) { balade.vie.forcer(q); const a = balade.vie.sons(balade.etat.x, balade.etat.z, balade.etat.y, false, 0.6); o[n] = [+(+a.semi).toFixed(2), +a.nuit.toFixed(2), a.oiseau, a.rythme]; balade.vie.forcer({ meteo: 'clair' }); } return o; })()"
            r = {q: p.evaluate(s.replace('S }', f"'{q}' }}")) for q in ('printemps', 'ete', 'automne', 'hiver')}; e, h = r['ete'], r['hiver']
            ok = e['midi'][0] > 0.6 and e['nuit'][0] == 0 and e['midi pluie'][0] < 0.12 and r['printemps']['midi'][0] == 0 and h['nuit'][1] == 0 and r['automne']['nuit'][1] > 0.9 and e['aube'][2] == 'uguisu' and all(q['nuit'][2] is None for q in r.values()) and h['aube'][2] != 'uguisu'
            dire('B01 cigales, grillons, oiseaux', ok, r)
        if t == 'A04':
            # (le héron sur la tête, un compagnon volant : une rafale sur le pont, la caméra tourne ; puis on traverse)
            for tete, comp in (('heron', 'fuwa'), ('nue', 'fuwa'), ('', 'fuwa')):
                p = aller('nagoro', 'heure=15&meteo=clair&graine=7&gele=oui&rencontre=non&compagnon=' + comp, tenue=json.dumps({'fille': {'tete': tete}}) if tete else None)
                r = p.evaluate("""() => { __pose(-11.5, 6, -Math.PI / 2, 4.2); __va(0.5); balade.vie.forcer({ vent: 1 }); __va(1.4); const o = { espece: balade.renard.espece ?? null }; return o; }""")
                for k in range(3): p.evaluate(f"() => {{ balade.cam.lacet = Math.PI / 2 + {k} * 2.1 + 0.5; balade.camera.userData.place = false; __va(0.15); }}"); photo(p, f"A04-{tete or 'chapeau'}-{k}")
                r['pont'] = p.evaluate("""() => { const M = balade.monde().lieu.monde, e = balade.etat, R = balade.renard; balade.cam.lacet = Math.PI / 2; let hors = 0, loin = 0, x0 = e.x; for (let k = 0; k < 90; k++) { __pas(1 / 30, ['ArrowUp']); if (!M.libre(R.x, R.z, e.y)) hors++; loin = Math.max(loin, Math.hypot(R.x - e.x, R.z - e.z)); } return { metres: +(x0 - e.x).toFixed(1), hors, loin: +loin.toFixed(1) }; }""")
                dire(f"A04 sur le pont, {tete or 'chapeau'} et {comp}", r['pont']['metres'] > 5 and r['pont']['hors'] == 0 and r['pont']['loin'] < 5, r)
        if t in ('Y02', 'Y03'):
            lieu, temps, quoi = ('iiyama', 'heure=21&meteo=neige', 'yuki') if t == 'Y02' else ('beppu', 'heure=17&apres=5', 'ombrelle'); q = LIEU3[lieu]
            def scene(faire):
                p = aller(lieu, temps + '&graine=5&rencontre=non', garder=b is not None); p.evaluate(f"() => {{ __pose({q[0]}, {q[1]}, {q[2]}); __va(0.5); balade.vie.forcer({{ rencontre: true }}); }}")
                return p, p.evaluate(f"(() => {{ let s = 0; const S = balade.vie.kappa.S; {faire} return {{ journal: S.journal.slice(1), s: +s.toFixed(1), reste: S.etape }}; }})()")
            FIN = "for (; s < 16 && (s < 1 || S.etape !== 'rien'); s += 1 / 30) __pas(1 / 30, CODES); "
            p, a = scene(FIN.replace('CODES', '[]')); p, c = scene("for (; s < 2.6; s += 1 / 30) __pas(1 / 30, []); " + FIN.replace('s < 1 ||', '').replace('CODES', "['ArrowUp', 'ShiftLeft']")); p, d = scene("for (; s < 3.2; s += 1 / 30) __pas(1 / 30, []); balade.etat.x = 0; balade.etat.z = 0; " + FIN.replace('s < 1 ||', '').replace('CODES', '[]'))
            dire(f'{t} {quoi}', len(a['journal']) >= 5 and a['reste'] == 'rien' and c['s'] < a['s'] - 1 and c['reste'] == 'rien' and d['reste'] == 'rien' and d['s'] < a['s'], {'arrêté': a, 'en courant': c, 'on quitte le secteur': d})
        if t in ('Y04', 'Y05'):
            for lieu, temps in (('iiyama', 'heure=21&meteo=neige'), ('beppu', 'heure=17&apres=5')):
                q = LIEU3[lieu]; pose = f"__pose({q[0]}, {q[1]}, {q[2]});"
                if t == 'Y05':
                    def suite():
                        p = aller(lieu, temps + '&graine=5&rencontre=non', garder=b is not None and b.erreurs == [] and lieu in b.p.url); return p.evaluate("(() => { " + pose + " __va(0.5); balade.vie.forcer({ rencontre: true }); const o = []; let der = ''; for (let k = 0; k < 330; k++) { __pas(1 / 30, []); const e = balade.vie.kappa.S.etape; if (e !== der) { o.push(k + ' ' + e); der = e; } } return o.join(', '); })()")
                    a, c = suite(), suite(); dire(f'Y05 la même graine, {lieu}', a == c and len(a) > 20, a if a == c else f'{a} / {c}')
                else:
                    p = aller(lieu, temps + '&graine=5&rencontre=non'); r = p.evaluate("(() => { " + pose + """ __va(0.5); const V = balade.vie, avant = JSON.stringify({ ...localStorage, baladeHeure: 0 }); V.forcer({ rencontre: true }); __va(3.4); const vu = V.kappa.S.etape, cam = [balade.cam.lacet, balade.cam.distance]; document.querySelector('.mini-carte, .minicarte, .mc')?.click(); __va(1.6); const ouvert = [balade.etat.mode, V.kappa.S.etape];
                      return { vu, ouvert, cam: Math.abs(cam[0] - balade.cam.lacet) + Math.abs(cam[1] - balade.cam.distance), rien: avant === JSON.stringify({ ...localStorage, baladeHeure: 0 }) }; })()"""); p.keyboard.press('Escape'); p.wait_for_timeout(200)
                    r2 = p.evaluate("(() => { const V = balade.vie, n = V.kappa.S.fois; __va(1.5); const revenu = V.kappa.S.etape; __pose(0, 0, 0); __va(1); " + pose + """ __va(2); const encore = V.kappa.S.fois - n, T0 = { ...V.tirage.T }; return { mode: balade.etat.mode, revenu, encore, attente: Math.round(T0.attente) }; })()""")
                    # (un mauvais tirage n'est pas rejoué avant dix minutes)
                    r3 = p.evaluate("(() => { const V = balade.vie; V.forcer({ rencontre: false }); " + "__pose(0, 0, 0); __va(0.5); " + pose + """ __va(1); const n = V.kappa.S.fois, a = V.tirage.T.attente; __pose(0, 0, 0); __va(1); """ + pose + """ __va(2); return { apres: V.kappa.S.fois - n, attente: Math.round(a) }; })()""")
                    dire(f'Y04 interruption, {lieu}', r['vu'] not in ('rien', 'indice') and r['ouvert'][0] != 'jeu' and r['ouvert'][1] in ('rien', 'efface', 'fuit') and r['cam'] < 1e-3 and r['rien'] and r2['revenu'] == 'rien' and r2['encore'] == 0 and r3['apres'] == 0 and r3['attente'] > 500, {**r, **r2, 'mauvais tirage': r3})
    if b: print('erreurs :', b.erreurs or 'aucune', '| défauts :', defauts or 'aucun'); b.nav.close()
