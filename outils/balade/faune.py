"""Les daims en liberté (faune.js, V2, lot 2, 2026-12-23) : on approche au pas, on repart, on revient en courant, on s'en va ; ils regardent, s'écartent sur un sol libre, puis reviennent chez eux.
  python -X utf8 -u outils/balade/faune.py itsukushima DOSSIER --port 8127 [--daim 1]"""
import json, sys
from pathlib import Path
from commun import Balade, opt, sync_playwright, ARGS, PORT
LIEU, D = ARGS[0], Path(ARGS[1]); D.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU); p = b.p; J = p.evaluate
    p.goto(f"http://localhost:{PORT}/balade/?lieu={LIEU}&perso=fille&langue=fr&compagnon=kon&demo&graine=7&rencontre=non&heure=10&meteo=clair&gele=oui"); p.wait_for_function('window.__pret === true', timeout=60000)
    J("""async () => { document.querySelector('.aide')?.classList.add('vue'); window.__va = (t, c) => { for (let k = 0; k < Math.round(t * 30); k++) __pas(1 / 30, c || []); };
      __va(0.3); for (let k = 0; k < 60 && balade.etat.mode !== 'jeu'; k++) { __appuyer(); __va(0.4); await new Promise((ok) => setTimeout(ok, 5)); }
      // (le joueur avance vers la bête, à la vitesse voulue ; à chaque pas, la bête doit être sur un sol libre)
      window.__ver = (g, t, v, sens = 1) => { const e = balade.etat, M = balade.monde().lieu.monde; let mal = 0, max = 0; for (let k = 0; k < Math.round(t * 30); k++) { const dx = g.d.x - e.x, dz = g.d.z - e.z, l = Math.hypot(dx, dz) || 1;
        const nx = e.x + sens * dx / l * v / 30, nz = e.z + sens * dz / l * v / 30; if ((l > 1.7 || sens < 0) && M.libre(nx, nz, e.y)) { e.x = nx; e.z = nz; e.cap = Math.atan2(sens * dx, sens * dz); } e.vitesse = v; const x0 = g.d.x, z0 = g.d.z; balade.vie.faune.maj(1 / 30, e, true); e.vitesse = v; __pas(1 / 30, []);
        max = Math.max(max, Math.hypot(g.d.x - x0, g.d.z - z0) * 30); const c = g.cercle, r = c[2]; c[2] = 0; if (g.v > 0 && !M.libre(g.d.x, g.d.z, g.y)) mal++; c[2] = r; } return { mal, max: +max.toFixed(1) }; }; }""")
    n = J("balade.vie.faune.liste.length"); print(LIEU, n, 'bêtes')
    for i in ([int(opt('--daim'))] if opt('--daim') else range(n)):
        G = f"balade.vie.faune.liste[{i}]"
        ou = lambda: J(f"(() => {{ const g = {G}, h = g.maison; return `${{g.etat}} · à ${{Math.hypot(g.d.x - h.x, g.d.z - h.z).toFixed(1)}} m de chez elle · joueur à ${{Math.hypot(g.d.x - balade.etat.x, g.d.z - balade.etat.z).toFixed(1)}} m`; }})()")
        J(f"""() => {{ balade.vie.faune.remettre(); const g = {G}, e = balade.etat, M = balade.monde().lieu.monde; let ok = false; for (let r = 7.5; r > 4 && !ok; r -= 0.7) for (let a = 0; a < 6.28 && !ok; a += 0.3) {{ const x = g.d.x + Math.sin(a) * r, z = g.d.z + Math.cos(a) * r, y = M.hauteur(x, z, M.hauteur(g.d.x, g.d.z) + 0.5); if (M.libre(x, z, y) && [0.3, 0.6].every((f) => M.libre(x + (g.d.x - x) * f, z + (g.d.z - z) * f, M.hauteur(x + (g.d.x - x) * f, z + (g.d.z - z) * f, y)))) {{ e.x = x; e.z = z; e.y = y; ok = true; }} }}
          e.cap = Math.atan2(g.d.x - e.x, g.d.z - e.z); balade.cam.lacet = e.cap + Math.PI + 0.5; balade.cam.distance = 6; balade.camera.userData.place = false; __va(0.3); }}""")
        s = [ou()]; a = J(f"__ver({G}, 3.2, 1.4)"); s.append('au pas : ' + ou()); J("__va(0.5)"); p.screenshot(path=str(D / f'{LIEU}-{i}-pas.jpg'), type='jpeg', quality=82)
        J(f"__ver({G}, 3, 2.4, -1)"); s.append('reparti : ' + ou()); r = J(f"__ver({G}, 0.9, 5)"); r2 = J(f"__ver({G}, 0.35, 5)"); p.screenshot(path=str(D / f'{LIEU}-{i}-course.jpg'), type='jpeg', quality=82); r3 = J(f"__ver({G}, 0.8, 5)"); s.append('en courant : ' + ou())
        J(f"__ver({G}, 4, 5, -1)"); s.append('au loin : ' + ou()); J("() => { const m = balade.vie.faune.liste.map((g) => g.maison), e = balade.etat; let k = 0; }")
        q = J(f"""() => {{ const g = {G}, e = balade.etat, x = e.x, z = e.z; e.x = g.maison.x + 16; let t = 0; for (; t < 40 && g.etat !== 'calme'; t += 1 / 30) balade.vie.faune.maj(1 / 30, {{ x: g.maison.x + 14, z: g.maison.z + 14, vitesse: 0 }}, true); e.x = x; return +t.toFixed(0); }}""")
        fin = J(f"[{G}.etat, Math.hypot({G}.d.x - {G}.maison.x, {G}.d.z - {G}.maison.z)]")
        ok = fin[0] == 'calme' and fin[1] < 0.1 and not (r['mal'] + r2['mal'] + r3['mal'])
        print('ok    ' if ok else 'DÉFAUT', i, ' | '.join(s), '| rentrée en', q, 's', '' if ok else [fin, r, r2, r3])
    print('erreurs :', b.erreurs or 'aucune'); b.nav.close()
