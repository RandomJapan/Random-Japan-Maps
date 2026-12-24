# -*- coding: utf-8 -*-
"""Rejoue les accès que la recherche simple ne voit pas (audit de la V3, Acces-a-rejouer.csv) : un secret déjà ouvert, une barque, deux
niveaux l'un au-dessus de l'autre, la traversée d'un tronc. Pour chacun, l'état du jeu qu'il faut (ce qu'on a trouvé, d'où l'on part),
puis où l'on peut aller avec les vraies règles (monde.libre et monde.hauteur, par hauteurs séparées ; la barque : sa zone et ses rochers).
    python outils/balade/acces.py [--port 8140] [--style doux]
Une ligne par action : atteinte ou non, à quelle distance on s'en approche, et si elle se propose (sa condition « si »)."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]
PORT = A[A.index('--port') + 1] if '--port' in A else '8123'
STYLE = A[A.index('--style') + 1] if '--style' in A else 'doux'
# lieu : [les secrets trouvés, les indices vus, les départs de plus [x, z, y], les actions]. Tottori : du quai du haut du télésiège et de la salle du
# restaurant (mailles de 15 cm : à 25 cm, la recherche ne trouvait pas l'entrée de la cuisine), sans repartir du bas de la dune.
CAS = {
    'itsukushima': [['corbeaux'], [], [], ['koban', 'hokora']],
    'sanjubutsu': [[], ['iwaya'], [], ['iwaya-autel', 'iwaya-ermite', 'iwaya-bol', 'iwaya-bouddhas']],
    'takachiho': [[], [], [], ['miroir']],
    'tottori': [[], [], [[342.0, 65.0, 62.055], [262.0, 22.0, 43.055]], ['jumellesToit', 'tableToit', 'cuisinier']],
    'yakushima': [[], [], [[-17.8, 97.1, 'creux-dos']], ['creux-dos']],
}
JS = """
({ departs, ids, zone, PAS }) => {
  const M = balade.monde(), L = M.lieu, W = L.monde, vus = new Map(), cle = (i, j, y) => i + ',' + j + ',' + Math.round(y / 1.2), out = [];
  const iaDe = (id) => L.interactions.find((q) => q.id === id);
  const D = [...(zone ? [] : [[L.depart.x, L.depart.z, W.hauteur(L.depart.x, L.depart.z)]]), ...departs.map(([x, z, y]) => [x, z, typeof y === 'string' ? iaDe(y).y : y])];
  const file = D.map(([x, z, y]) => [Math.round(x / PAS), Math.round(z / PAS), y]);
  for (const f of file) vus.set(cle(...f), f);
  while (file.length) {
    const [i, j, y] = file.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + di) * PAS, z = (j + dj) * PAS;
      if (zone && (x < zone[0] || x > zone[1] || z < zone[2] || z > zone[3])) continue;
      if (!W.libre(x, z, y, [], [i * PAS, j * PAS])) continue;
      const h = W.hauteur(x, z, y), k = cle(i + di, j + dj, h);
      if (vus.has(k)) continue;
      const f = [i + di, j + dj, h]; vus.set(k, f); file.push(f);
    }
  }
  // la barque : dans sa zone, hors des rochers et des autres barques, dans une direction au moins sur huit
  const eau = new Map(), B = L.barque;
  if (B) {
    const libre = (x, z) => { for (let c = 0; c < 8; c++) { let ok = true; for (const k of [-1, 1]) { const px = x + Math.sin(c * Math.PI / 8) * 0.95 * k, pz = z + Math.cos(c * Math.PI / 8) * 0.95 * k; if (!B.zone(px, pz, 0.62)) ok = false; } if (ok) return true; } return false; };
    const f0 = [[Math.round(B.quai.x / PAS), Math.round(B.quai.z / PAS)]]; eau.set(f0[0].join(), f0[0]);
    for (let r = 0; r < 12 && !libre(f0[0][0] * PAS, f0[0][1] * PAS); r++) f0[0] = [f0[0][0] + 1, f0[0][1]];
    while (f0.length) { const [i, j] = f0.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + di) + ',' + (j + dj); if (eau.has(k) || !libre((i + di) * PAS, (j + dj) * PAS)) continue; const f = [i + di, j + dj]; eau.set(k, f); f0.push(f); } }
  }
  for (const id of ids) {
    const q = iaDe(id), p = q.passant && L.passants.find((s) => s.id === q.passant), x = p ? p.x : q.x, z = p ? p.z : q.z, r = q.rayon || (p ? 1.8 : 1.6);
    let d = Infinity;
    if (q.barque) for (const [i, j] of eau.values()) d = Math.min(d, Math.hypot(i * PAS - x, j * PAS - z));
    else for (const [i, j, y] of vus.values()) if (q.y == null || Math.abs(y - q.y) < 1.2) d = Math.min(d, Math.hypot(i * PAS - x, j * PAS - z));
    let si = true; try { si = q.si ? !!q.si(balade.jeu) : true; } catch (e) { si = 'erreur ' + e.message; }
    out.push({ id, x, z, r, d, si });
  }
  return { cases: vus.size, eau: eau.size, out };
}
"""

def un(lieu):
    trouves, indices, departs, ids = CAS[lieu]
    with sync_playwright() as p:
        nav = p.chromium.launch(channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
        c = nav.new_context(viewport={'width': 640, 'height': 360})
        secrets = json.dumps({'trouves': trouves, 'indices': indices})
        c.add_init_script(f"localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui');localStorage.setItem('baladeSecrets',{json.dumps(secrets)})")
        g = c.new_page(); erreurs = []
        g.on('pageerror', lambda e: erreurs.append(str(e)[:160]))
        g.goto(f'http://localhost:{PORT}/balade/?demo&lieu={lieu}&perso=fille&langue=fr&compagnon=kon&heure=11&meteo=clair&style={STYLE}')
        g.wait_for_function('window.__pret === true', timeout=90000)
        r = g.evaluate(JS, {'departs': departs, 'ids': ids, 'zone': ZONES.get(lieu), 'PAS': 0.15 if lieu in ZONES else 0.25}); nav.close()
    return lieu, r, erreurs

ZONES = {'tottori': [245, 388, -20, 95]}
# (le koban de Miyajima se ramasse en trouvant le secret : une fois l'enclos ouvert, il ne se propose plus ; seule la distance compte)
DEJA_PRIS = {'koban'}
if __name__ == '__main__':
    mal = 0
    with ThreadPoolExecutor(5) as ex:
        for lieu, r, err in ex.map(un, CAS):
            print(f"{lieu} : {r['cases']} cases à pied" + (f", {r['eau']} sur l'eau" if r['eau'] else '') + (f' ; erreurs {err}' if err else ''))
            for q in r['out']:
                ok = q['d'] <= q['r'] and (q['si'] is True or q['id'] in DEJA_PRIS); mal += not ok
                print(f"   {'ok ' if ok else 'NON'} {q['id']:16s} à {q['d']:.2f} m (rayon {q['r']}) ; se propose : {q['si']}")
    print('accès manquants :', mal)
