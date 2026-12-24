# -*- coding: utf-8 -*-
"""Les scintillements : deux faces du décor dans le même plan (à moins de --tol mètre l'une de l'autre, tournées du même côté) qui se
recouvrent. Tout ce que la scène dessine (sauf les traits, les points, ce qui ne s'écrit pas dans la profondeur). Regroupés par endroit.
    python outils/balade/coplanaires.py --lieu iiyama [--tol 0.0015] [--aire 0.0004] [--tout] [--visible] [--diff 0.06] [--n 80]
--tout : aussi les paires de même couleur. --diff : les couleurs écartées d'au moins tant (somme sur R, V, B).
--visible : seulement ce qu'un joueur peut voir (un grand lieu compte par milliers les faces cachées : dans l'épaisseur d'un mur, entre deux
boutiques, sous une poutre, dans le creux d'un bâtiment). Depuis le milieu de chaque recouvrement, des rayons dans tout ce que la scène
dessine : gardé si le premier obstacle le long de la normale n'est ni le dos d'une face (on est dans un volume) ni à moins de 4 cm (une
chose posée dessus), et si un œil au moins le voit, à 6° ou plus de la face — les yeux : là où l'on marche (monde.libre, depuis le départ
et --departs "x,z;x,z" : l'autre partie d'un lieu, une salle où une scène vous pose), à 1,3 m et à 4 m du sol ; et --yeux "x,y,z;x,y,z"
(la caméra posée d'une scène).
--zone "x,z,rayon" : seulement autour d'un point (Gokayama entier fait planter la page, Tottori dépasse deux minutes : 2026-12-24)."""
import sys, json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
points = lambda n: [[float(v) for v in q.split(',')] for q in (opt(n) or '').split(';') if q]
LIEU, TOL, AIRE, TOUT, VISIBLE = (opt('--lieu') or sys.exit(__doc__)), float(opt('--tol', '0.0015')), float(opt('--aire', '0.0004')), '--tout' in ARGS, '--visible' in ARGS

JS = r"""
({ TOL, AIRE, TOUT, VISIBLE, DEPARTS, YEUX, ZONE }) => {
  const scene = balade.scene;
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.side === 1 || m.depthWrite === false || m.colorWrite === false) return;
    if (!o.geometry?.attributes?.position) return;
    meshes.push(o);
  });
  // tous les triangles, dans le monde : ax ay az bx by bz cx cy cz, normale, d, l'objet, la couleur
  const T = [];
  const M = new Float64Array(16);
  const app = (e, x, y, z) => [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
  const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
  let nm = 0;
  for (const o of meshes) {
    const g = o.geometry, P = g.attributes.position, I = g.index, C = g.attributes.color;
    const nb = Math.min(I ? I.count : P.count, (g.userData.paliers ? g.userData.paliers.pres[1] : Infinity)); // (un morceau à deux niveaux de détail : sa version de près)
    const mats = [];
    if (o.isInstancedMesh) { for (let k = 0; k < o.count; k++) mats.push(mul(o.matrixWorld.elements, o.instanceMatrix.array.slice(k * 16, k * 16 + 16))); }
    else mats.push(o.matrixWorld.elements);
    const nom = (o.name || '') + '|' + (o.parent?.name || '') + '#' + nm++;
    for (const e of mats) {
      for (let t = 0; t + 2 < nb; t += 3) {
        const i0 = I ? I.getX(t) : t, i1 = I ? I.getX(t + 1) : t + 1, i2 = I ? I.getX(t + 2) : t + 2;
        const a = app(e, P.getX(i0), P.getY(i0), P.getZ(i0)), b = app(e, P.getX(i1), P.getY(i1), P.getZ(i1)), c = app(e, P.getX(i2), P.getY(i2), P.getZ(i2));
        if (ZONE && Math.hypot(a[0] - ZONE[0], a[2] - ZONE[1]) > ZONE[2]) continue;
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz);
        if (l < 2e-6) continue;
        nx /= l; ny /= l; nz /= l;
        const col = C ? [C.getX(i0), C.getY(i0), C.getZ(i0)] : [-1, -1, -1];
        T.push({ a, b, c, n: [nx, ny, nz], d: nx * a[0] + ny * a[1] + nz * a[2], o: nom, col, mat: (o.material.name || o.material.type), dbl: (Array.isArray(o.material) ? o.material[0] : o.material).side === 2 });
      }
    }
  }
  // regroupés par plan (normale arrondie, distance par tranches de TOL*4) ; chaque triangle aussi dans la tranche voisine s'il en est près
  const groupes = new Map();
  const pas = Math.max(TOL * 4, 0.004);
  for (let i = 0; i < T.length; i++) {
    const t = T[i], kn = t.n.map((v) => Math.round(v * 40)).join(','), q = t.d / pas, k0 = Math.floor(q);
    const cles = [k0]; if (q - k0 < 0.3) cles.push(k0 - 1); else if (q - k0 > 0.7) cles.push(k0 + 1);
    for (const k of cles) { const key = kn + '|' + k; let g = groupes.get(key); if (!g) groupes.set(key, (g = [])); g.push(i); }
  }
  // l'aire commune de deux triangles du même plan (projetés sur les deux axes que la normale laisse)
  const aire2 = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; };
  const couper = (poly, a, b) => {
    const out = [], cote = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], cp = cote(p), cq = cote(q);
      if (cp >= 0) out.push(p);
      if ((cp >= 0) !== (cq >= 0)) { const f = cp / (cp - cq); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    }
    return out;
  };
  const commun = (t1, t2) => {
    const n = t1.n, ax = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : (Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2);
    const u = (ax + 1) % 3, v = (ax + 2) % 3, pr = (p) => [p[u], p[v]];
    let A = [pr(t1.a), pr(t1.b), pr(t1.c)], B = [pr(t2.a), pr(t2.b), pr(t2.c)];
    if (aire2(A) < 0) A.reverse(); if (aire2(B) < 0) B.reverse();
    let poly = A;
    for (let i = 0; i < 3 && poly.length; i++) poly = couper(poly, B[i], B[(i + 1) % 3]);
    if (poly.length < 3) return null;
    const s = Math.abs(aire2(poly)) / Math.abs(n[ax]);
    let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; } cx /= poly.length; cy /= poly.length;
    // le milieu, dans le monde
    const m = [0, 0, 0]; m[u] = cx; m[v] = cy; m[ax] = (t1.d - n[u] * cx - n[v] * cy) / n[ax];
    return { s, m };
  };
  const boite = (t) => [Math.min(t.a[0], t.b[0], t.c[0]), Math.max(t.a[0], t.b[0], t.c[0]), Math.min(t.a[1], t.b[1], t.c[1]), Math.max(t.a[1], t.b[1], t.c[1]), Math.min(t.a[2], t.b[2], t.c[2]), Math.max(t.a[2], t.b[2], t.c[2])];
  // ---- ce qu'on peut voir (--visible) : deux grilles sur tous les triangles (des cases de 1 m pour les petits, de 8 m pour les grands ; les
  // immenses à part), et des rayons. (Une seule grille de 1 m : plus de seize millions de cases, la limite d'une Map.)
  const GRILLES = [{ pas: 1, G: new Map() }, { pas: 8, G: new Map() }], gros = [], cleG = (x, y, z) => ((x + 4096) * 8192 + (y + 4096)) * 8192 + (z + 4096);
  if (VISIBLE) {
    for (let i = 0; i < T.length; i++) {
      const b = (T[i].bb ||= boite(T[i]));
      let range = false;
      for (const { pas, G } of GRILLES) {
        const x0 = Math.floor(b[0] / pas), x1 = Math.floor(b[1] / pas), y0 = Math.floor(b[2] / pas), y1 = Math.floor(b[3] / pas), z0 = Math.floor(b[4] / pas), z1 = Math.floor(b[5] / pas);
        if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > 64) continue;
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const k = cleG(x, y, z); let c = G.get(k); if (!c) G.set(k, (c = [])); c.push(i); }
        range = true;
        break;
      }
      if (!range) gros.push(i);
    }
  }
  /** Où le rayon (o, d) traverse le triangle t (des deux côtés) : la distance, ou -1. */
  const traverse = (t, o, d) => {
    const e1x = t.b[0] - t.a[0], e1y = t.b[1] - t.a[1], e1z = t.b[2] - t.a[2], e2x = t.c[0] - t.a[0], e2y = t.c[1] - t.a[1], e2z = t.c[2] - t.a[2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) return -1;
    const inv = 1 / det, sx = o[0] - t.a[0], sy = o[1] - t.a[1], sz = o[2] - t.a[2], u = (sx * px + sy * py + sz * pz) * inv;
    if (u < 0 || u > 1) return -1;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv;
    if (v < 0 || u + v > 1) return -1;
    return (e2x * qx + e2y * qy + e2z * qz) * inv;
  };
  /** Le premier obstacle du rayon avant loin : { t, dos (on le touche par son dos) }, ou null. */
  const premier = (o, d, loin) => {
    let best = loin, bi = -1;
    const essai = (i) => { const t = traverse(T[i], o, d); if (t > 1e-5 && t < best) { best = t; bi = i; } };
    for (const i of gros) essai(i);
    for (const { pas, G } of GRILLES) {
      const ox = o[0] / pas, oy = o[1] / pas, oz = o[2] / pas;
      let ix = Math.floor(ox), iy = Math.floor(oy), iz = Math.floor(oz);
      const sx = d[0] > 0 ? 1 : -1, sy = d[1] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1;
      // (les distances le long du rayon, en mètres)
      const dx = d[0] ? Math.abs(pas / d[0]) : Infinity, dy = d[1] ? Math.abs(pas / d[1]) : Infinity, dz = d[2] ? Math.abs(pas / d[2]) : Infinity;
      let mx = d[0] ? ((ix + (d[0] > 0 ? 1 : 0)) - ox) * pas / d[0] : Infinity, my = d[1] ? ((iy + (d[1] > 0 ? 1 : 0)) - oy) * pas / d[1] : Infinity, mz = d[2] ? ((iz + (d[2] > 0 ? 1 : 0)) - oz) * pas / d[2] : Infinity;
      for (let garde = 0; garde < 400; garde++) {
        const c = G.get(cleG(ix, iy, iz));
        if (c) for (const i of c) essai(i);
        const tn = Math.min(mx, my, mz);
        if (best <= tn || tn >= loin) break;
        if (mx <= my && mx <= mz) { ix += sx; mx += dx; } else if (my <= mz) { iy += sy; my += dy; } else { iz += sz; mz += dz; }
      }
    }
    if (bi < 0) return null;
    const t = T[bi];
    return { t: best, dos: !t.dbl && d[0] * t.n[0] + d[1] * t.n[1] + d[2] * t.n[2] > 0 };
  };
  // Les yeux : là où la caméra du jeu peut être. Les cases où l'on marche (les vraies règles du jeu, monde.libre, depuis le départ et les
  // DEPARTS), une sur deux : à hauteur de tête (1,3 m), et à 4 m (la caméra relevée derrière le voyageur) si rien n'est au-dessus de lui —
  // sans quoi, dans une boutique où l'on entre, cet œil serait dans le creux du bâtiment, d'où l'on « voit » ce qui est caché ; et les YEUX
  // donnés (une caméra posée par une scène, dans une salle où l'on ne marche pas).
  const yeux = [], casesYeux = new Map(), cleY = (x, z) => Math.floor(x / 10) * 100003 + Math.floor(z / 10);
  if (VISIBLE) {
    const L = balade.monde().lieu, M = L.monde, cleM = (i, j) => i * 100003 + j, vusM = new Set();
    const oeil = (x, y, z) => { const k = cleY(x, z); let c = casesYeux.get(k); if (!c) casesYeux.set(k, (c = [])); c.push(yeux.length); yeux.push([x, y, z]); };
    for (const [x0, z0] of [[L.depart.x, L.depart.z], ...DEPARTS]) {
      const file = [[Math.round(x0), Math.round(z0), M.hauteur(x0, z0)]];
      if (vusM.has(cleM(file[0][0], file[0][1]))) continue;
      vusM.add(cleM(file[0][0], file[0][1]));
      while (file.length) {
        const [i, j, y] = file.pop();
        if (i % 2 === 0 && j % 2 === 0) {
          oeil(i, y + 1.3, j);
          if (!premier([i, y + 1.3, j], [0, 1, 0], 2.7)) oeil(i, y + 4, j);
        }
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b = j + dj, k = cleM(a, b);
          if (vusM.has(k) || !M.libre(a, b, y, [], [i, j])) continue;
          vusM.add(k); file.push([a, b, M.hauteur(a, b, y)]);
        }
      }
    }
    for (const [x, y, z] of YEUX) oeil(x, y, z);
  }
  /** Voit-on le point m d'une face tournée vers n ? D'un œil au moins, à 6° ou plus de la face, sans rien entre eux (les yeux à moins de
   *  60 m, les plus proches d'abord ; au-delà de 20 m, un sur neuf). */
  const visible = (m, n) => {
    const o = [m[0] + n[0] * 0.004, m[1] + n[1] * 0.004, m[2] + n[2] * 0.004];
    const h = premier(o, n, 40);
    if (h && (h.dos || h.t < 0.04)) return false;
    const cand = [], cx = Math.floor(o[0] / 10), cz = Math.floor(o[2] / 10);
    for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) {
      const c = casesYeux.get((cx + a) * 100003 + (cz + b));
      if (!c) continue;
      for (const i of c) {
        const e = yeux[i], vx = e[0] - o[0], vy = e[1] - o[1], vz = e[2] - o[2], dist = Math.hypot(vx, vy, vz);
        if (dist > 60 || dist < 0.3 || (dist > 20 && i % 9)) continue;
        if ((vx * n[0] + vy * n[1] + vz * n[2]) / dist < 0.1) continue;
        cand.push([dist, vx / dist, vy / dist, vz / dist]);
      }
    }
    cand.sort((p, q) => p[0] - q[0]);
    for (const [dist, dx, dy, dz] of cand) if (!premier(o, [dx, dy, dz], dist - 0.05)) return true;
    return false;
  };
  const vus = new Set(), res = [];
  let caches = 0;
  let paires = 0;
  for (const g of groupes.values()) {
    if (g.length < 2) continue;
    // (un grand groupe : par cases de 2 m)
    const cases = new Map();
    for (const i of g) {
      const b = (T[i].bb ||= boite(T[i]));
      for (let x = Math.floor(b[0] / 2); x <= Math.floor(b[1] / 2); x++) for (let y = Math.floor(b[2] / 2); y <= Math.floor(b[3] / 2); y++) for (let z = Math.floor(b[4] / 2); z <= Math.floor(b[5] / 2); z++) {
        const k = x + ',' + y + ',' + z; let c = cases.get(k); if (!c) cases.set(k, (c = [])); c.push(i);
      }
    }
    for (const c of cases.values()) {
      for (let p = 0; p < c.length; p++) for (let q = p + 1; q < c.length; q++) {
        const i = c[p], j = c[q], t1 = T[i], t2 = T[j];
        if (Math.abs(t1.d - t2.d) > TOL) continue;
        if (t1.n[0] * t2.n[0] + t1.n[1] * t2.n[1] + t1.n[2] * t2.n[2] < 0.9995) continue;
        const b1 = t1.bb, b2 = t2.bb;
        if (b1[1] < b2[0] || b2[1] < b1[0] || b1[3] < b2[2] || b2[3] < b1[2] || b1[5] < b2[4] || b2[5] < b1[4]) continue;
        const cle = i < j ? i + ':' + j : j + ':' + i;
        if (vus.has(cle)) continue;
        vus.add(cle);
        paires++;
        const memeCouleur = Math.abs(t1.col[0] - t2.col[0]) + Math.abs(t1.col[1] - t2.col[1]) + Math.abs(t1.col[2] - t2.col[2]) < 0.012 && t1.o === t2.o;
        if (memeCouleur && !TOUT) continue;
        const r = commun(t1, t2);
        if (!r || r.s < AIRE) continue;
        if (VISIBLE && !visible(r.m, t1.n)) { caches++; continue; }
        res.push({ m: r.m.map((v) => +v.toFixed(2)), s: r.s, ecart: +(t1.d - t2.d).toFixed(4), n: t1.n.map((v) => +v.toFixed(2)), o1: t1.o, o2: t2.o, c1: t1.col.map((v) => +v.toFixed(2)), c2: t2.col.map((v) => +v.toFixed(2)), meme: memeCouleur });
      }
    }
  }
  // regroupés par endroit (cases de 1 m) et par paire de couleurs
  const lieux = new Map();
  for (const r of res) {
    const k = r.m.map((v) => Math.round(v)).join(',') + '|' + r.n.join(',') + '|' + r.c1.join(',') + '|' + r.c2.join(',');
    let L = lieux.get(k);
    if (!L) lieux.set(k, (L = { ...r, s: 0, nb: 0 }));
    L.s += r.s; L.nb++;
  }
  return { triangles: T.length, objets: meshes.length, paires, caches, endroits: [...lieux.values()].sort((a, b) => b.s - a.s) };
}
"""
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    p = nav.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    p.on('pageerror', lambda e: print('ERREUR page :', e))
    url = f"http://localhost:{opt('--port', '8123')}/balade/?lieu={LIEU}&perso=garcon&langue=fr&compagnon=kon"
    p.goto(url); p.evaluate("localStorage.clear(); localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui')"); p.goto(url)
    p.wait_for_function('window.__pret === true', timeout=180000)
    r = p.evaluate(JS, {'TOL': TOL, 'AIRE': AIRE, 'TOUT': TOUT, 'VISIBLE': VISIBLE, 'DEPARTS': points('--departs'), 'YEUX': points('--yeux'), 'ZONE': (points('--zone') or [None])[0]})
    print(f"{r['objets']} objets, {r['triangles']} triangles, {r['paires']} paires dans le même plan ; {len(r['endroits'])} endroits" + (f" ({r['caches']} recouvrements cachés, écartés)" if VISIBLE else ''))
    DIFF = float(opt('--diff', '0'))
    liste = [e for e in r['endroits'] if not (abs(e['m'][0]) < 2 and abs(e['m'][2]) < 2) and sum(abs(a - b) for a, b in zip(e['c1'], e['c2'])) >= DIFF]
    print(len(liste), 'endroits gardés (hors des personnages à l’origine, couleurs écartées de', DIFF, 'au moins)')
    for e in liste[:int(opt('--n', '80'))]:
        print(f"  {e['m']}  {e['s'] * 1e4:7.0f} cm²  ({e['nb']} paires)  écart {e['ecart']}  normale {e['n']}  couleurs {e['c1']} / {e['c2']}{'  (même couleur)' if e['meme'] else ''}  [{e['o1']} | {e['o2']}]")
    nav.close()
