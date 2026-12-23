"""Les habitants et la pluie (chemins.js, 2026-12-23) : l'averse tombe, chacun gagne un toit ; elle cesse, il revient à sa promenade.
  python -X utf8 -u outils/balade/chemins.py nagoro --port 8127
Le temps du jeu avance à la main (?demo, __pas) : l'essai de trois minutes tient en quelques secondes. Vérifie : personne dans un mur (plus de deux tiers de seconde ; un coin frôlé ne compte pas), personne bloqué, un vrai toit
au-dessus de chacun, chacun revenu ; affiche le temps des recherches de chemin."""
import json, sys
from commun import Balade, opt, sync_playwright, ARGS, PORT

LIEU = ARGS[0]
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU); p = b.p
    p.goto(f"http://localhost:{PORT}/balade/?lieu={LIEU}&perso=fille&langue=fr&compagnon=kon&demo&heure=14&meteo=clair&graine={opt('--graine', '3')}")
    p.wait_for_function('window.__pret === true', timeout=60000)
    p.evaluate("localStorage.setItem('modeDev', 'oui')")
    r = p.evaluate("""async (graine) => {
      const V = balade.vie, M = balade.monde(), m = M.lieu.monde, J = { va: [], pbs: [] };
      const suivre = (secondes, nom) => { let der = '';
        for (let t = 0; t < secondes; t += 1 / 30) {
          __pas(1 / 30, []);
          for (const g of V.refuges.gens) { const q = g.p.etat; if ((g.etat === 'va' || g.etat === 'revient') && !m.libre(q.x, q.z, q.y, [])) { g.dedans = (g.dedans || 0) + 1; if (g.dedans === 20) J.pbs.push(g.p.id + ' dans un mur ' + q.x.toFixed(1) + ',' + q.z.toFixed(1)); } else g.dedans = 0;
            if (q.trajet?.bloque > 3) { const k = g.p.id + ' bloqué ' + q.x.toFixed(1) + ',' + q.z.toFixed(1); if (!J.pbs.includes(k)) J.pbs.push(k); } }
          const e = JSON.stringify(V.refuges.etats()); if (e !== der) { der = e; J.va.push([nom, +t.toFixed(1), e]); }
        } };
      const t0 = performance.now();
      suivre(6, 'clair');
      const avant = V.refuges.gens.map((g) => [g.p.id, +g.p.etat.x.toFixed(1), +g.p.etat.z.toFixed(1)]);
      V.forcer({ meteo: 'averse' });
      suivre(55, 'averse');
      J.sous = V.refuges.gens.map((g) => { const q = g.p.etat; return [g.p.id, g.etat, +q.x.toFixed(1), +q.z.toFixed(1), +q.y.toFixed(2), 'cap ' + q.cap.toFixed(2), m.abri(q.x, q.z, q.y + 1) < Infinity ? 'au sec' : 'SOUS LA PLUIE', g.aller ? +g.aller.reduce((s, a, i, T) => i ? s + Math.hypot(a[0] - T[i - 1][0], a[1] - T[i - 1][1]) : 0, 0).toFixed(1) + ' m' : '']; });
      V.forcer({ meteo: 'clair' });
      suivre(70, 'clair');
      J.apres = V.refuges.gens.map((g) => [g.p.id, g.etat, +g.p.etat.x.toFixed(1), +g.p.etat.z.toFixed(1)]);
      J.avant = avant; J.ms = Math.round(performance.now() - t0);
      return J; }""", 3)
    for l in r['va']: print(*l)
    for k in ('avant', 'sous', 'apres'): print(k, *r[k], sep='\n   ')
    print('problèmes :', r['pbs'] or 'aucun', '|', r['ms'], 'ms de calcul |', 'erreurs :', b.erreurs or 'aucune')
    b.nav.close()
