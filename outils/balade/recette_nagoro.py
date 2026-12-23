"""Les tests de la V2 qui se jouent image par image à Nagoro (2026-12-23 ; la grille : recette_v2.py) : S03 S04 (le pont sec, les flaques), A03 (parler à Kon pendant un geste), T02 (l'onglet caché),
T03 (les quatre saisons), Y05 (la même graine), O05 (tourner le dos).
  python -X utf8 -u outils/balade/recette_nagoro.py nagoro --port 8127 [--tests S03,A03,…]"""
import json
from commun import Balade, opt, sync_playwright, ARGS, PORT
LIEU, defauts = ARGS[0], []
def dire(nom, ok, quoi): print(('ok     ' if ok else 'DÉFAUT ') + nom, '|', quoi); ok or defauts.append(nom)
AIDE = """() => { document.querySelector('.aide')?.classList.add('vue'); window.__va = (t, codes) => { for (let k = 0; k < Math.round(t * 30); k++) __pas(1 / 30, codes || []); };
  window.__pose = (x, z, cap) => { const e = balade.etat, r = balade.renard; e.x = x; e.z = z; e.cap = cap; e.y = balade.monde().lieu.monde.hauteur(x, z, 1); balade.cam.lacet = cap + Math.PI; r.x = x - Math.sin(cap) * 1.1; r.z = z - Math.cos(cap) * 1.1; r.y = e.y; };
  window.__n = { rond: 0, gerbe: 0 }; const E = balade.monde().effets, a = E.rond, b = E.eclabousser; E.rond = (...q) => { __n.rond++; return a.apply(E, q); }; E.eclabousser = (...q) => { __n.gerbe++; return b.apply(E, q); }; }"""
def aller(p, params):
    p.goto(f"http://localhost:{PORT}/balade/?lieu={LIEU}&perso=fille&langue=fr&compagnon=kon&demo&rencontre=non&{params}"); p.wait_for_function('window.__pret === true', timeout=60000); p.evaluate(AIDE)
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU); p = b.p; J = p.evaluate
    for t in opt('--tests', 'S03,A03,T02,T03,Y05,O05').split(','):
        if t == 'S03':
            aller(p, 'heure=15&meteo=averse&graine=7&gele=oui'); J("__va(1)")
            r = J("""() => { const m = {}; for (const [n, codes] of [['marche', ['ArrowUp']], ['course', ['ArrowUp', 'ShiftLeft']]]) { __pose(-6, 6, -Math.PI / 2); __n.rond = __n.gerbe = 0; const x = balade.etat.x; __va(n === 'marche' ? 4 : 2, codes); m['pont ' + n] = [Math.abs(balade.etat.x - x).toFixed(1), __n.rond, __n.gerbe]; } return m; }""")
            dire('S03 le pont', all(v[1] == 0 and v[2] == 0 and float(v[0]) > 6 for v in r.values()), f'mètres, ronds, gerbes : {r}')
            # (une flaque de la route : la plus profonde ; on la traverse à pied, puis en courant)
            r = J("""() => { const V = balade.vie, M = balade.monde(); let q = null, f = 0; for (let z = -40; z < 0; z += 0.3) for (let x = -12; x < 6; x += 0.3) { const k = M.vie.fond(x, z); if (k > f && M.lieu.monde.libre(x, z + 2.2, 0.3) && M.lieu.monde.libre(x, z - 2.2, 0.3)) { f = k; q = [x, z]; } }
              const m = { flaque: q && q.map((v) => +v.toFixed(1)), fond: f }; if (!q) return m; for (const [n, codes] of [['marche', ['ArrowUp']], ['course', ['ArrowUp', 'ShiftLeft']]]) { __pose(q[0], q[1] - 1.9, 0); __va(0.5); __n.rond = __n.gerbe = 0; __va(n === 'marche' ? 1.2 : 0.65, codes); m[n] = { ...__n }; } return m; }""")
            dire('S04 la flaque', bool(r.get('marche')) and r['marche']['rond'] > 0 and r['marche']['gerbe'] == 0 and r['course']['gerbe'] > 0, r)
        if t == 'A03':
            aller(p, 'heure=15&meteo=clair&graine=7&gele=oui'); J("() => { __pose(-10, 6, -Math.PI / 2); __va(0.5); balade.vie.forcer({ vent: 1 }); __va(1); const r = balade.renard, e = balade.etat; e.cap = Math.atan2(r.x - e.x, r.z - e.z); __va(0.2); }")
            mode0 = J("balade.etat.mode"); J("() => { __agir(); __va(0.6); }"); mode1 = J("balade.etat.mode"); txt = J("document.querySelector('.dialogue')?.innerText || ''")
            for _ in range(8): J("() => { __appuyer(); __va(0.5); }") if J("balade.etat.mode") != 'jeu' else None
            fin = J("balade.etat.mode"); x = J("() => { const e = balade.etat, a = [e.x, e.z]; __va(1, ['ArrowUp', 'ShiftLeft']); return Math.hypot(e.x - a[0], e.z - a[1]); }")
            dire('A03 Kon pendant une rafale', mode0 == 'jeu' and mode1 != 'jeu' and fin == 'jeu' and x > 2, f'{mode0} -> {mode1} ({txt[:60]!r}) -> {fin}, puis il court {x:.1f} m')
        if t == 'T02':
            aller(p, 'heure=17.5&meteo=averse&graine=7'); r = J("""() => { __va(2); const h0 = balade.vie.E.heure, n0 = __n.rond; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); __va(5); const h1 = balade.vie.E.heure;
              delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); __n.rond = __n.gerbe = 0; __pas(1 / 30, []); const h2 = balade.vie.E.heure, n = { ...__n }; __va(5); return { h0, h1, h2, h3: balade.vie.E.heure, n }; }""")
            dire("T02 l'onglet caché", abs(r['h1'] - r['h0']) < 1e-6 and r['h2'] - r['h1'] < 0.01 and r['h3'] > r['h2'] and r['n']['gerbe'] == 0, r)
        if t == 'T03':
            for s in ('printemps', 'ete', 'automne', 'hiver'):
                aller(p, f'saison={s}&heure=12&meteo=clair&graine=7'); r = J("() => { __va(1); return [balade.vie.E.saison, balade.monde().saison ?? null]; }")
                n = J("() => { const M = balade.monde().lieu; return (M.tampons || []).length; }"); dire(f'T03 {s}', r[0] == s, f'{r}, tampons {n}')
        if t == 'Y05':
            def scene():
                aller(p, 'heure=18.05&apres=20&graine=5'); J("() => { __pose(-10, 6, -Math.PI / 2); __va(1); balade.vie.forcer({ rencontre: true }); }"); return J("() => { const o = []; let der = ''; for (let k = 0; k < 420; k++) { __pas(1 / 30, []); const e = balade.vie.kappa.S.etape; if (e !== der) { o.push([k, e]); der = e; } } return JSON.stringify(o); }")
            a, c = scene(), scene(); dire('Y05 la même graine', a == c, a if a == c else f'{a}\n   {c}')
        if t == 'O05':
            aller(p, 'heure=12&meteo=clair&graine=7&gele=oui'); r = J("""() => { __pose(-4, -26, 0.2); __va(0.5); const G = balade.monde().passants; const I = balade.rendu.info, tri = () => { I.autoReset = false; I.reset(); __pas(1 / 30, []); const n = I.render.triangles; I.autoReset = true; return n; }; const vu = tri(); const a = G.map((g) => [g.etat.x, g.etat.z]); balade.cam.lacet += Math.PI; __va(10); const dos = tri(); const c = G.map((g) => [g.etat.x, g.etat.z]);
              balade.cam.lacet -= Math.PI; __va(0.1); return { vu, dos, retour: tri(), bouge: a.filter((q, i) => Math.hypot(q[0] - c[i][0], q[1] - c[i][1]) > 0.3).length, gens: G.length }; }""")
            dire('O05 tourner le dos', abs(r['retour'] - r['vu']) / r['vu'] < 0.08 and r['bouge'] > 0, r)
    print('erreurs :', b.erreurs or 'aucune', '| défauts :', defauts or 'aucun'); b.nav.close()
