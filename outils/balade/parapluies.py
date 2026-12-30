"""Sous l'averse, qui reste mouillé, et quelle toile traverse quelque chose (parapluies.js, 2026-12-30).

    python -X utf8 outils/balade/parapluies.py lieu1,lieu2,…  [--adresse http://localhost:8151/ici-essai/balade/] [--secondes 45]

Joue l'averse (en ?demo, quarante-cinq secondes), puis dit, pour chaque lieu : ceux qui sont sous la pluie sans parapluie, ceux qui s'abritent, les parapluies
ouverts ; et ceux dont la toile ou le manche coupe un triangle du décor, ou la toile d'un voisin. Deux lieux à la fois.
"""
import argparse, concurrent.futures
from playwright.sync_api import sync_playwright

JS = """async (secondes) => {
  const B = balade, V = B.vie, M = B.monde(), P = V.parapluies, W = M.lieu.monde, THREE_V = B.camera.position.constructor;
  B.etat.mode = 'jeu';
  for (let i = 0; i < secondes * 15; i++) __pas(1 / 15);
  const la = V.refuges.etats(), out = { gens: M.passants.length, mouilles: [], ouverts: 0, grand: [], coupe: [], voisins: [] }, U = [];
  for (const p of M.passants) {
    const q = p.etat, g = P.gens.find((g) => g.p === p), dehors = V.flaques.ouvert(q.x, q.z) > 0.5 && !(W.abri(q.x, q.z, q.y + 1) < Infinity);
    if (!dehors) continue;
    if (g?.t === 1) { out.ouverts++; U.push(g); } else if (g?.rien) out.grand.push(p.id); else out.mouilles.push(p.id + ' ' + (la[p.id] || '-') + ' ' + (p.tenue.pose || ''));
  }
  // chaque toile : son sommet, douze points de son bord, son manche au-dessus de la main
  const seg = [];
  const miennes = new Set();
  for (const g of U) {
    // (ceux d'une autre partie du lieu, cachés, n'ont pas encore été posés)
    const o = g.p.perso.objet; o.position.set(g.p.etat.x, g.p.etat.y, g.p.etat.z); o.rotation.y = g.p.etat.cap; o.matrixWorldAutoUpdate = true; o.updateMatrix();
    g.objet.traverse((q) => miennes.add(q));
    g.objet.updateWorldMatrix(true, true);
    const m = g.objet.matrixWorld, R = g.plante ? 1.15 : 0.72, creux = g.plante ? 0.36 : 0.27, h = new THREE_V(0, g.L - 0.03, 0).applyMatrix4(m);
    g.h = h; g.rayon = R * g.objet.scale.x * g.taille;
    for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; seg.push([g, h, new THREE_V(Math.sin(t) * R * 0.95, g.L - creux, Math.cos(t) * R * 0.95).applyMatrix4(m)]); }
    seg.push([g, new THREE_V(0, g.plante ? 0.5 : 0.15, 0).applyMatrix4(m), h]);
  }
  const quoi = new Map();
  const a = new THREE_V(), b = new THREE_V(), c = new THREE_V(), d = new THREE_V(), k = new THREE_V(), s = new THREE_V(), n = new THREE_V(), trouve = new Map();
  M.groupe.updateMatrixWorld(true);
  M.groupe.traverse((o) => {
    const G = o.geometry; if (!o.isMesh || o.isSkinnedMesh || miennes.has(o) || !G?.attributes.matiere) return;
    if (!G.boundingSphere) G.computeBoundingSphere();
    const S = G.boundingSphere.clone().applyMatrix4(o.matrixWorld), pres = U.filter((g) => g.h.distanceTo(S.center) < S.radius + 1.6); if (!pres.length) return;
    const A = G.attributes.position, I = G.index, N = I ? I.count : A.count, x = (i) => (I ? I.getX(i) : i);
    for (let i = 0; i < N; i += 3) {
      a.fromBufferAttribute(A, x(i)).applyMatrix4(o.matrixWorld);
      let ici = null; for (const g of pres) if (Math.abs(a.x - g.h.x) < 6 && Math.abs(a.z - g.h.z) < 6) { ici = g; break; }
      if (!ici) continue;
      b.fromBufferAttribute(A, x(i + 1)).applyMatrix4(o.matrixWorld).sub(a); c.fromBufferAttribute(A, x(i + 2)).applyMatrix4(o.matrixWorld).sub(a);
      for (const [g, p, q] of seg) {
        d.subVectors(q, p); k.crossVectors(d, c); const det = b.dot(k); if (Math.abs(det) < 1e-10) continue;
        s.subVectors(p, a); const u = s.dot(k) / det; if (u < 0 || u > 1) continue;
        n.crossVectors(s, b); const v = d.dot(n) / det; if (v < 0 || u + v > 1) continue;
        const t = c.dot(n) / det; if (t <= 0 || t >= 1) continue;
        const e = (1 - t) * p.distanceTo(q), av = trouve.get(g);
        const sa = G.attributes.saison ? G.attributes.saison.getX(x(i)) : -1;
        if (!av || e > av[0]) { trouve.set(g, [e, sa]); quoi.set(g, p.clone().addScaledVector(d, t).toArray().map((v) => +v.toFixed(1)).join(',')); }
      }
    }
  });
  for (const [g, [e, sa]] of trouve) out.coupe.push(`${g.p.id} de ${Math.round(e * 100)} cm (${sa > 0.5 && sa < 5 || sa === 11 || sa === 12 || sa > 20 ? 'feuillage' : 'décor'}, en ${quoi.get(g)})`);
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) { const p = U[i], q = U[j], e = Math.hypot(p.h.x - q.h.x, p.h.z - q.h.z) - p.rayon - q.rayon; if (e < -0.04 && Math.abs(p.h.y - q.h.y) < 0.2) out.voisins.push(`${p.p.id}/${q.p.id} de ${Math.round(-e * 100)} cm`); }
  return out;
}"""


def un(lieu, o):
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'])
        ctx = nav.new_context(viewport={'width': 390, 'height': 700})
        ctx.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeVue','1');localStorage.setItem('baladeYakushima','oui')")
        p, err = ctx.new_page(), []
        p.set_default_timeout(90000)
        p.on('pageerror', lambda e: err.append(str(e)[:200]))
        try:
            p.goto(f'{o.adresse}?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&graine=7&qualite=leger&heure=14&meteo=averse')
            p.wait_for_function('window.__pret === true')
            r = p.evaluate(JS, o.secondes)
        except Exception as e:
            r = {'erreur': str(e)[:300]}
        nav.close()
        return lieu, r, err


if __name__ == '__main__':
    A = argparse.ArgumentParser()
    A.add_argument('lieux')
    A.add_argument('--adresse', default='http://localhost:8151/ici-essai/balade/')
    A.add_argument('--secondes', type=int, default=45)
    o = A.parse_args()
    with concurrent.futures.ThreadPoolExecutor(2) as ex:
        for lieu, r, err in ex.map(lambda l: un(l, o), o.lieux.split(',')):
            if 'erreur' in r:
                print(f'{lieu:12} ERREUR {r["erreur"]}', flush=True)
                continue
            print(f'{lieu:12} {r["gens"]} habitants, {r["ouverts"]} parapluies ; mouillés : {len(r["mouilles"])}{" ; erreurs : " + str(err[:2]) if err else ""}', flush=True)
            for t, q in (('mouillés', 'mouilles'), ('sous leur grand chapeau', 'grand'), ('traverse', 'coupe'), ('se touchent', 'voisins')):
                if r[q]:
                    print(f'             {t} : {" ; ".join(r[q])}', flush=True)
