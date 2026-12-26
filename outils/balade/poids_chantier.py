"""Ce que pèse chaque tâche du chantier d'un lieu (site/balade/chantier.js), pour la partager également entre les ouvriers.

Quand on entre dans un lieu pour la première fois, trois ouvriers fabriquent son décor. Chacun son tour, sans rien savoir du poids des tâches, l'un d'eux finissait deux secondes
après les autres (à Tsubosaka, sur un téléphone simulé, 2026-12-24) : une forêt entière tient dans une seule tâche. Ce programme joue chaque lieu trois fois, chacune dans une page
neuve (un ouvrier travaille toujours « à froid »), chronomètre les tâches et écrit site/balade/chantier-poids.js : les plus lourdes seulement ; les autres font l'appoint.

    python outils/balade/poids_chantier.py                     les dix-sept lieux, les deux styles (environ 3 minutes)
    python outils/balade/poids_chantier.py tsubosaka beppu     ces lieux-là ; les autres gardent leurs poids

À relancer quand un lieu change beaucoup ; ce n'est jamais grave de l'oublier : des poids périmés partagent un peu moins bien, le décor reste le même.
Puis : node outils/balade/infos_lieux.mjs
Le site doit être servi (--site http://localhost:8123 par défaut)."""
import argparse, json, re, statistics
from pathlib import Path
from playwright.sync_api import sync_playwright

FICHIER = Path(__file__).resolve().parents[2] / 'site' / 'balade' / 'chantier-poids.js'
LIEUX = ['itsukushima', 'aogashima', 'gokayama', 'himeji', 'takachiho', 'kinkakuji', 'beppu', 'motonosumi', 'sanjubutsu', 'udo', 'yakushima', 'tottori', 'tsubosaka', 'iiyama', 'dogo', 'isaniwa', 'nagoro']
PESER = """async ([lieu, doux]) => {
  const [THREE, M, S, A, P, B, I, C, L, s1, s2, s3] = await Promise.all(['https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js', '/modeles3d.js', '/balade/styles.js', '/balade/allures.js',
    '/balade/personnages.js', '/balade/betes.js', '/balade/inkami.js', '/balade/chantier.js', `/balade/${lieu}.js`, '/balade/sumo.js', '/balade/concours.js', '/balade/talents.js'].map((f) => import(f)));
  C.outiller(THREE);
  if (doux) await L.preparer?.(); // (les formes sculptées du lieu, que le vrai ouvrier charge d'abord : chantier-ouvrier.js)
  const R = C.creerRegistre({ mode: 'ouvrier', part: 0, parts: 1 }), poids = {}, de = new Map(), plus = (k, t) => { poids[k] = (poids[k] || 0) + t; };
  let tache = null, t0 = performance.now(), n = 0, dedans = false;
  // (les habitants, le sol… : l'un après l'autre)
  const passer = (q) => { const t = performance.now(); if (tache) plus(tache, t - t0); t0 = t; tache = q; };
  const { ateliersDe, ouvrir, piece } = R;
  R.ateliersDe = (vrai) => {
    // (les ateliers du lieu : une forêt se dessine arbre après arbre dans cent ateliers ouverts en même temps ; on chronomètre donc chacun de leurs gestes. Le modèle se prépare
    // plus tard, avec les objets du lieu : ce temps lui revient)
    let k = null;
    const q = ateliersDe(() => {
      const a = vrai(), moi = k;
      if (!moi) return a;
      for (const [nom, f] of Object.entries(a)) if (typeof f === 'function') a[nom] = function (...x) {
        if (dedans) return f.apply(this, x);
        dedans = true;
        const t = performance.now(), r = f.apply(this, x);
        plus(moi, performance.now() - t); dedans = false;
        if (nom === 'fin') de.set(r.geometrie, moi);
        return r;
      };
      return a;
    });
    const pour = (nom, faire) => () => { k = R.serie === 'lieu' ? nom() : null; return faire(); };
    return { atelier: pour(() => `lieu ${n++}`, q.atelier), atelierPerso: pour(() => 'perso', q.atelierPerso) };
  };
  R.ouvrir = (s, moi) => { if (!/^(sol|lointains)$/.test(s)) passer(null); ouvrir(s, moi); };
  R.piece = (g, faire, suite) => { const t = performance.now(), r = piece(g, faire, suite); if (R.serie === 'objets') plus(de.get(g) || 'objets', performance.now() - t); return r; };
  C.jouerLieu({ ateliers: M.ateliers, creerStyle: S.creerStyle, fondre: A.fondre, P, creerBetes: B.creerBetes, installerInkami: I.installerInkami, module: L, R, params: new URLSearchParams(''), doux, sansPeintre: false,
    roles: { sumo: s1.installerSumo, concours: s2.installerConcours, talents: s3.installerTalents }, peser: passer });
  passer(null);
  return { poids, n };
}"""


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('lieux', nargs='*')
    a.add_argument('--site', default='http://localhost:8123')
    a.add_argument('--passes', type=int, default=3)
    a = a.parse_args()
    tout = {}
    if FICHIER.exists() and a.lieux:
        tout = json.loads(re.search(r'POIDS = (\{.*\});', FICHIER.read_text('utf-8'), re.S)[1].replace("'", '"'))
    with sync_playwright() as pw:
        for lieu in a.lieux or LIEUX:
            tout[lieu] = {}
            # (un navigateur par lieu : tous dans le même, la mémoire débordait au seizième)
            nav = pw.chromium.launch(channel='msedge', headless=True)
            for style in ('doux', 'encre'):
                essais = []
                for _ in range(a.passes):
                    p = nav.new_page()
                    p.goto(f'{a.site}/balade/textes.js')
                    essais.append(p.evaluate(PESER, [lieu, style == 'doux']))
                    p.close()
                noms = essais[0]['poids'].keys()
                P = {k: statistics.median(e['poids'].get(k, 0) for e in essais) for k in noms}
                total = sum(P.values())
                # (les tâches de plus d'un centième du tout ; le reste, en moyenne ; en millièmes du tout)
                gros = {k: round(v / total * 1000) for k, v in P.items() if k != 'objets' and not (k.startswith('lieu ') and v < total * 0.01)}
                petits = [v for k, v in P.items() if k.startswith('lieu ') and v < total * 0.01]
                gros['reste'] = round(sum(petits) / max(1, len(petits)) / total * 1000, 2)
                tout[lieu][style] = gros
                print(f"{lieu:12s} {style:6s} {total:5.0f} ms, {essais[0]['n']} ateliers, {sum(k.startswith('lieu ') for k in gros)} gros : " + ', '.join(f'{k} {v}' for k, v in sorted(gros.items(), key=lambda x: -x[1])[:7]), flush=True)
            nav.close()
            ecrire(tout)


def ecrire(tout):
    texte = ('// Fabriqué par outils/balade/poids_chantier.py : ne pas modifier à la main. Ce que pèse chaque tâche du chantier d\'un lieu, en millièmes du tout (« lieu 12 » : le douzième\n'
             "// atelier du lieu ; reste : un petit), pour partager le travail entre les ouvriers (chantier.js, partager).\nexport const POIDS = "
             + json.dumps({l: tout[l] for l in LIEUX if l in tout}, ensure_ascii=False, separators=(',', ':')).replace('"', "'").replace("},'", "},\n'") + ';\n')
    FICHIER.write_text(texte, 'utf-8', newline='\n')
    print('écrit', len(texte) // 1024, 'Ko')


main()
