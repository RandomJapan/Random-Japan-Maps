# -*- coding: utf-8 -*-
"""L'inventaire de la balade (la refonte graphique, 2026-12-22) : ouvre chaque lieu dans Edge et note ce qui y vit et ce qu'on y fait, tel que le
jeu le construit vraiment (les passants et leur tenue, les bêtes, les compagnons, ce qu'on peut faire, les bancs, le décor en triangles).
    python -X utf8 outils/balade/inventaire.py sortie.json [--lieux nagoro,iiyama] [--port 8123] [--relire]
Il écrit sortie.json (tout) et sortie.md (le résumé, avec des cases à cocher). Le site doit être servi (carte-japon, port 8123)."""
import sys, json, collections, asyncio
from pathlib import Path
from playwright.async_api import async_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if not ARGS: sys.exit(__doc__)
TOUS = 'itsukushima aogashima gokayama himeji takachiho kinkakuji beppu motonosumi sanjubutsu udo yakushima tottori tsubosaka iiyama dogo isaniwa nagoro'.split()
LIEUX = (opt('--lieux') or ','.join(TOUS)).split(',')
PORT, SORTIE = opt('--port', '8123'), Path(ARGS[0])
LIRE = """() => {
  const M = balade.monde(), L = M.lieu, n2 = (v) => v == null ? null : +(+v).toFixed(2), nom = (h) => typeof h === 'string' ? h : h?.sorte || (h ? 'oui' : null);
  const tri = (o) => { let n = 0; o.traverse((q) => { if (q.isMesh && q.geometry) n += (q.geometry.index ? q.geometry.index.count : q.geometry.attributes.position.count) / 3 * (q.isInstancedMesh ? q.count : 1); }); return Math.round(n); };
  return {
    id: L.id,
    passants: M.passants.map((p) => ({ id: p.id || null, x: n2(p.etat.x), z: n2(p.etat.z), quand: p.quand || null, assis: p.assis != null, ronde: !!(p.ronde || p.trajet || p.chemin || p.points),
      taille: p.tenue.taille || 1, haut: nom(p.tenue.haut), coiffure: p.tenue.coiffure || 'courte', chapeau: nom(p.tenue.chapeau), pose: p.tenue.pose || null, instrument: p.tenue.instrument || null, masque: p.tenue.masque || null,
      sac: nom(p.tenue.sac), long: !!(p.tenue.robe || p.tenue.kimono || p.tenue.long), clefs: Object.keys(p.tenue).join(' '), triangles: tri(p.perso.objet) })),
    daims: M.daims.length, mouettes: M.mouettes ? (L.mouettes.poses || []).length + (L.mouettes.vols || L.mouettes.n || []).length || 'oui' : 0,
    betes: Object.fromEntries(Object.entries(L.betes || {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])),
    interactions: L.interactions.map((i) => ({ id: i.id || null, passant: i.passant || null, verbe: typeof i.verbe === 'function' ? 'change : ' + (() => { try { return i.verbe(balade.jeu); } catch { return '?'; } })() : i.verbe, x: n2(i.x), z: n2(i.z), rayon: i.rayon || null, tampon: i.tampon || null, si: !!i.si })),
    bancs: (L.bancs || []).length, tampons: L.tampons.map((t) => t.id), secret: L.secret || null, marchand: !!L.marchand, peintre: !!L.peintre, sumo: !!L.sumo, concours: !!L.concours, talents: (L.talents || []).map((t) => t.id),
    animes: (L.animes || []).length, barque: !!L.barque, courants: (L.courants || []).length, cascades: (L.cascades || []).length, vapeurs: (L.vapeurs || []).length, eau: !!L.eau, calmes: (L.eauxCalmes || []).length, miroir: !!L.miroir,
    lumieres: (L.lumieres || []).length, objets: L.objets.length, trianglesDecor: M.decor.reduce((s, m) => s + tri(m), 0), saison: L.saison || null, depart: L.depart, etendue: L.etendue, murs: L.monde.murs.length,
    voyageurs: Object.fromEntries(Object.entries(M.voyageurs).map(([k, v]) => [k, tri(v.objet)])), compagnons: Object.fromEntries(Object.entries(M.compagnons).map(([k, v]) => [k, tri(v.objet)])),
  };
}"""
async def ouvrir(nav, file, res):
    """Un onglet, qui prend les lieux l'un après l'autre dans la file (quatre onglets travaillent ensemble : quatre fois plus vite)."""
    ctx = await nav.new_context(viewport={'width': 800, 'height': 450}); p = await ctx.new_page()
    p.on('pageerror', lambda e: print('ERREUR page :', e))
    while file:
        lieu = file.pop(0)
        url = f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon'
        await p.goto(url); await p.evaluate("localStorage.clear(); localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')")
        await p.goto(url); await p.wait_for_function('window.__pret === true', timeout=180000)
        res[lieu] = d = await p.evaluate(LIRE)
        print(f"{lieu:12s} passants {len(d['passants']):3d}  interactions {len(d['interactions']):3d}  bêtes {sum(d['betes'].values()) + d['daims']:3d}  décor {d['trianglesDecor'] / 1e6:.2f} M triangles", flush=True)

async def tout():
    res = {}
    async with async_playwright() as pw:
        nav = await pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        file = list(LIEUX)
        await asyncio.gather(*[ouvrir(nav, file, res) for _ in range(4)])
        await nav.close()
    return {l: res[l] for l in LIEUX}

# (--relire : refaire le résumé d'après le .json déjà là, sans rouvrir les lieux)
res = json.loads(SORTIE.read_text(encoding='utf-8')) if '--relire' in ARGS else asyncio.run(tout())
SORTIE.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
L = ['| Lieu | Passants | Assis | Poses et instruments | Bêtes | Interactions (verbes) | Bancs | Décor (M triangles) |', '|---|---|---|---|---|---|---|---|']
for l, d in res.items():
    c = collections.Counter(str(i['verbe']) for i in d['interactions'])
    poses = collections.Counter(q for p in d['passants'] for q in (p['pose'], p['instrument'], p['masque'] and f"masque {p['masque']}") if q)
    betes = [f'{k} {v}' for k, v in d['betes'].items() if v] + ([f"daims {d['daims']}"] if d['daims'] else []) + (['mouettes'] if d['mouettes'] else [])
    L.append(f"| {l} | {len(d['passants'])} | {sum(p['assis'] for p in d['passants'])} | {', '.join(f'{k} {v}' for k, v in poses.items()) or '—'} | {', '.join(betes) or '—'} | {', '.join(f'{k} {v}' for k, v in c.most_common())} | {d['bancs']} | {d['trianglesDecor'] / 1e6:.2f} |")
SORTIE.with_suffix('.md').write_text('\n'.join(L), encoding='utf-8')
print('\n'.join(L))
