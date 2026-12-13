# -*- coding: utf-8 -*-
"""Où poser quelque chose dans un lieu (le cercle du sumo, l'estrade du concours, un endroit à talent) : les rectangles de sol libre, plat, qu'on
atteint à pied, loin de ce qui existe déjà (ce qu'on y fait, les passants et leurs rondes, les bancs, Bunbuku, Sumi, le départ). Les plus proches
du départ d'abord, à 8 m au moins les uns des autres ; une photo de chacun (le rectangle en rouge), et une planche de toutes.
    python outils/balade/ou_poser.py --lieu himeji [--l 7.4 --p 5.4] [--n 8] [--ecart 8] [--pente 0.06] [--loin 0] [--photos dossier]
    python outils/balade/ou_poser.py --lieu himeji --petit [--n 12] [--photos dossier]
--petit : des coins de 1,8 m adossés à quelque chose (un mur, une barrière, un bord), à moins de 14 m de ce qu'on visite, pour un talent.
--pente : de combien le sol peut monter ou descendre dans le rectangle ; --loin : à cette distance à pied du départ au moins.
--ciel 8 : sur 9 rayons, combien doivent voir le ciel ; --uni 90 : la part du sol le plus présent, en % ; --sans 7,4 : pas sur ces sols (leur numéro) ; --zone x0,x1,z0,z1 : le centre dans ce rectangle seulement.
Rend pour chacun : son centre, son sens (x : le grand côté d'est en ouest ; z : du nord au sud), sa distance à pied du départ, ce qu'il y a près."""
import sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from commun import Balade, ARGS, opt
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8')
LIEU = opt('--lieu') or sys.exit(__doc__)
PETIT = '--petit' in ARGS
L_, P_ = float(opt('--l', 1.8 if PETIT else 7.4)), float(opt('--p', 1.8 if PETIT else 5.4))
N, ECART = int(opt('--n', 12 if PETIT else 8)), float(opt('--ecart', 10 if PETIT else 8))
PENTE, LOIN = float(opt('--pente', 0.06)), float(opt('--loin', 0))
CIEL, UNI = int(opt('--ciel', 8)), float(opt('--uni', 90))
SANS = [x for x in str(opt('--sans', '')).split(',') if x]
ZONE = [float(x) for x in str(opt('--zone', '')).split(',') if x] or None
PHOTOS = Path(opt('--photos')) if opt('--photos') else None
if PHOTOS: PHOTOS.mkdir(parents=True, exist_ok=True)

JS = r"""
async ([LL, PP, N, ECART, PETIT, PENTE, LOIN, CIEL, UNI, SANS, ZONE]) => {
  const T = window.__T || (window.__T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js'));
  // (le ciel : un rayon tiré d'en haut ; ce qu'il touche d'abord est-il plus haut que le sol + 1 m ? — un feuillage, un toit, un auvent)
  const rayon = new T.Raycaster(), bas = new T.Vector3(0, -1, 0), aTester = [];
  balade.scene.traverse((o) => { if (o.isMesh && o.visible && !o.isSprite) aTester.push(o); });
  const couvert = (x, z, y) => { rayon.set(new T.Vector3(x, y + 60, z), bas); rayon.far = 59; const h = rayon.intersectObjects(aTester, false); return h.length ? h[0].point.y > y + 1 : false; };
  const M = balade.monde(), L = M.lieu, m = L.monde, PAS = 0.5, C = 4096, cle = (i, j) => (i + C) * 8192 + (j + C);
  // tout ce qu'on atteint à pied (comme pieds_dedans.py : des pas de 25 cm, depuis le départ, puis depuis ce qu'on visite), et la distance à pied
  const FIN = 0.25, SOUS = 2, fines = new Map(), d0 = L.depart;
  const parcourir = (x0, z0, y0, dist0) => {
    const i0 = Math.round(x0 / FIN), j0 = Math.round(z0 / FIN), X = i0 * FIN, Z = j0 * FIN;
    let y = y0; if (y === undefined || y === null || !Number.isFinite(y)) y = m.hauteur(X, Z);
    y = m.hauteur(X, Z, y + 0.3);
    if (!m.libre(X, Z, y) || fines.has(cle(i0, j0))) return;
    const file = [[i0, j0, y, dist0]]; fines.set(cle(i0, j0), [y, dist0]);
    for (let n = 0; n < file.length; n++) {
      const [i, j, yc, d] = file[n], x = i * FIN, z = j * FIN;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = cle(i + di, j + dj);
        if (fines.has(k)) continue;
        let ok = true, yy = yc;
        for (let f = 1; f <= SOUS; f++) {
          const px = x + (di * FIN * f) / SOUS, pz = z + (dj * FIN * f) / SOUS;
          if (!m.libre(px, pz, yy)) { ok = false; break; }
          yy = m.hauteur(px, pz, yy);
        }
        if (!ok) continue;
        fines.set(k, [yy, d + FIN]); file.push([i + di, j + dj, yy, d + FIN]);
      }
    }
  };
  parcourir(d0.x, d0.z, d0.y, 0);
  for (const q of L.interactions || []) if (!q.passant && q.x !== undefined) for (const [ox, oz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [1, 0], [-1, 0], [0, 1], [0, -1]]) parcourir(q.x + ox, q.z + oz, q.y, Math.hypot(q.x - d0.x, q.z - d0.z) * 1.3);
  // (les rectangles se cherchent sur une case sur deux : 50 cm)
  const cases = new Map();
  for (const [k, v] of fines) { const i = Math.floor(k / 8192) - C, j = (k % 8192) - C; if (i % 2 === 0 && j % 2 === 0) cases.set(cle(i / 2, j / 2), v); }
  // ce qui existe déjà : on s'en tient loin
  const choses = [];
  for (const p of M.passants) { choses.push([p.etat.x, p.etat.z, 1.6, p.id]); const r = p.ronde || []; for (let a = 0; a < r.length; a++) { const A = r[a], B = r[(a + 1) % r.length], n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.6); for (let t = 0; t <= n; t++) choses.push([A[0] + (B[0] - A[0]) * t / n, A[1] + (B[1] - A[1]) * t / n, 1.1, 'ronde ' + p.id]); } }
  const actions = [];
  for (const q of L.interactions) if (q.x != null && !q.passant) { choses.push([q.x, q.z, (q.rayon || 1.2) + 0.6, q.id]); actions.push([q.x, q.z, q.id]); }
  for (const b of (L.bancs || [])) choses.push([(b.de[0] + b.a[0]) / 2, (b.de[1] + b.a[1]) / 2, 1.6, 'banc']);
  if (L.marchand) choses.push([L.marchand.x, L.marchand.z, 3, 'Bunbuku']);
  if (L.peintre) choses.push([L.peintre.x, L.peintre.z, 3.5, 'Sumi']);
  choses.push([d0.x, d0.z, 3, 'départ']);
  for (const k of ['sumo', 'concours']) if (L[k]) choses.push([L[k].x, L[k].z, 6, k]);
  for (const t of (L.talents || [])) choses.push([t.x, t.z, 2, 'talent']);
  // (pas dans l'eau : une flaque du lieu, sa grande eau)
  const eau = (x, z) => { const f = L.flaques?.(x, z); if (f != null) return f; const e = L.eau; return e && x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1 ? e.niveau || 0 : null; };
  for (const [k, c] of cases) { const i = Math.floor(k / 8192) - C, j = (k % 8192) - C, ne = eau(i * PAS, j * PAS); if (ne != null && c[0] < ne + 0.03) cases.delete(k); }
  const trouves = [];
  for (const [k, [yc, dist]] of cases) {
    const i = Math.floor(k / 8192) - C, j = (k % 8192) - C, x = i * PAS, z = j * PAS;
    for (const sens of (PETIT ? ['x'] : ['x', 'z'])) {
      const l = sens === 'x' ? LL : PP, p = sens === 'x' ? PP : LL, a = Math.floor(l / 2 / PAS), b = Math.floor(p / 2 / PAS);
      let ok = true;
      for (let u = -a; u <= a && ok; u++) for (let v = -b; v <= b; v++) { const c = cases.get(cle(i + u, j + v)); if (!c || Math.abs(c[0] - yc) > PENTE) { ok = false; break; } }
      if (!ok || dist < LOIN) continue;
      if (ZONE && (x < ZONE[0] || x > ZONE[1] || z < ZONE[2] || z > ZONE[3])) continue;
      if (choses.some(([cx, cz, r]) => Math.abs(cx - x) < l / 2 + r && Math.abs(cz - z) < p / 2 + r && Math.hypot(Math.max(0, Math.abs(cx - x) - l / 2), Math.max(0, Math.abs(cz - z) - p / 2)) < r)) continue;
      // ce qu'on visite près de là
      let pres = null, dp = 1e9;
      for (const [ax, az, id] of actions) { const d = Math.hypot(ax - x, az - z); if (d < dp) { dp = d; pres = id; } }
      // les côtés fermés (rien où marcher juste au-delà) : n, s, e, o
      const ferme = (du, dv) => { let n = 0, t = 0; for (let w = -Math.max(a, b); w <= Math.max(a, b); w++) { const u = du ? du * (a + 2) : Math.max(-a, Math.min(a, w)), v = dv ? dv * (b + 2) : Math.max(-b, Math.min(b, w)); t++; const c = cases.get(cle(i + u, j + v)); if (!c || Math.abs(c[0] - yc) > 0.25) n++; } return n / t; };
      const cotes = { n: ferme(0, -1), s: ferme(0, 1), e: ferme(1, 0), o: ferme(-1, 0) };
      if (PETIT) { if (Math.max(...Object.values(cotes)) < 0.8 || dp > 14 || dp < 2.5) continue; if (Object.values(cotes).filter((v) => v > 0.5).length > 2) continue; }
      trouves.push({ x, z, y: yc, sens, dist, pres, dp, cotes });
    }
  }
  trouves.sort((A, B) => A.dist - B.dist);
  const choisis = [];
  for (const t of trouves) {
    if (choisis.length >= N) break;
    if (choisis.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < ECART)) continue;
    // (au pas de 25 cm : rien de fin au milieu — un réverbère, un poteau)
    const l = t.sens === 'x' ? LL : PP, p = t.sens === 'x' ? PP : LL;
    let ok = true;
    for (let u = -l / 2; u <= l / 2 + 1e-6 && ok; u += 0.25) for (let v = -p / 2; v <= p / 2 + 1e-6; v += 0.25) if (!m.libre(t.x + u, t.z + v, t.y)) { ok = false; break; }
    if (!ok) continue;
    // (le sol : de quoi est-il fait ? un rectangle à cheval sur une allée et sur l'herbe barre l'allée)
    const sols = {}; let ns = 0;
    for (let u = -l / 2; u <= l / 2 + 1e-6; u += 0.5) for (let v = -p / 2; v <= p / 2 + 1e-6; v += 0.5) { const k = L.aspectSol(t.x + u, t.z + v, t.y)[1]; sols[k] = (sols[k] || 0) + 1; ns++; }
    t.sols = Object.entries(sols).map(([k, n]) => [k, Math.round(100 * n / ns)]).sort((A, B) => B[1] - A[1]);
    if (!PETIT && t.sols[0][1] < UNI) continue;
    if (SANS.includes(String(t.sols[0][0]))) continue;
    // (le ciel : neuf rayons)
    t.ciel = 0;
    for (const fu of [0, -0.42, 0.42]) for (const fv of [0, -0.42, 0.42]) if (!couvert(t.x + fu * l, t.z + fv * p, t.y)) t.ciel++;
    if (!PETIT && t.ciel < CIEL) continue;
    // (autour : combien de mètres de sol où marcher, de plain-pied, au-delà de chaque bord, sur une bande de 2 m ; et l'air libre à 2,5 m de haut)
    const i = Math.round(t.x / PAS), j = Math.round(t.z / PAS), a = Math.floor(l / 2 / PAS), b = Math.floor(p / 2 / PAS);
    const degage = (du, dv) => {
      const bord = du ? a : b; let n = 0;
      for (let k = bord + 1; k <= bord + 28; k++) {
        let bon = true;
        for (let w = -2; w <= 2 && bon; w++) { const c = cases.get(cle(i + (du ? du * k : w), j + (dv ? dv * k : w))); if (!c || Math.abs(c[0] - t.y) > 0.4) bon = false; }
        if (!bon) break; n++;
      }
      return n * PAS;
    };
    const air = (dx, dz) => { try { return Math.round(m.visee({ x: t.x, y: t.y + 2.5, z: t.z }, { x: dx, y: 0, z: dz }, 12)); } catch (e) { return -1; } };
    t.degage = [degage(0, -1), degage(0, 1), degage(1, 0), degage(-1, 0)];
    t.air = [air(0, -1), air(0, 1), air(1, 0), air(-1, 0)];
    choisis.push(t);
  }
  return { n: fines.size, total: trouves.length, choisis };
}
"""
JS_MARQUE = r"""
async ([x, y, z, l, p]) => {
  const T = window.__T || (window.__T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js'));
  const { scene } = balade, m = balade.monde().lieu.monde;
  if (window.__marque) scene.remove(window.__marque);
  const g = new T.Mesh(new T.PlaneGeometry(l, p), new T.MeshBasicMaterial({ color: 0xff2040, transparent: true, opacity: 0.5, depthTest: false, side: T.DoubleSide }));
  g.rotation.x = -Math.PI / 2; g.position.set(x, y + 0.06, z); g.renderOrder = 999; scene.add(g); window.__marque = g;
  // d'où regarder : le côté d'où le moins de choses cachent le rectangle (des rayons tirés vers son centre et deux de ses coins)
  const D = Math.max(7, l * 1.1), H = Math.max(6, l * 0.9), R = new T.Raycaster(), mailles = [];
  scene.traverse((o) => { if (o.isMesh && o.visible && o !== g) mailles.push(o); });
  const cibles = [[0, 0], [0.35 * l, 0.35 * p], [-0.35 * l, -0.35 * p]];
  let mieux = null;
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1.4], [0, -1.4], [1.4, 0], [-1.4, 0]]) {
    const de = new T.Vector3(x + dx * D * 0.7, y + 0.8 + H, z + dz * D * 0.7);
    let cache = 0;
    for (const [u, v] of cibles) {
      const vers = new T.Vector3(x + u, y + 0.5, z + v), d = vers.clone().sub(de), n = d.length();
      R.set(de, d.divideScalar(n)); R.far = n - 0.6;
      if (R.intersectObjects(mailles, false).length) cache++;
    }
    if (!mieux || cache < mieux.cache) mieux = { cache, de: [de.x, de.y, de.z] };
    if (!cache) break;
  }
  return mieux.de;
}
"""
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU)
    r = b.p.evaluate(JS, [L_, P_, N, ECART, PETIT, PENTE, LOIN, CIEL, UNI, SANS, ZONE])
    print(f"{LIEU} : {r['n']} cases de 25 cm atteintes à pied ; {r['total']} rectangles de {L_} × {P_} m ; les {len(r['choisis'])} retenus :")
    images = []
    for k, t in enumerate(r['choisis']):
        l, p = (L_, P_) if t['sens'] == 'x' else (P_, L_)
        fermes = ''.join(c for c, v in t['cotes'].items() if v > 0.5)
        print(f"  {k + 1:2d}. ({t['x']:7.1f}, {t['z']:7.1f}) y {t['y']:6.2f}  sens {t['sens']}  à {t['dist']:5.0f} m du départ ; près de {t['pres']} ({t['dp']:.0f} m) ; fermé : {fermes or '-'} ; dégagé n/s/e/o : {'/'.join(f'{v:.0f}' for v in t['degage'])} m ; air : {'/'.join(str(v) for v in t['air'])} ; ciel {t['ciel']}/9 ; sol : {', '.join(f'{k} {n} %' for k, n in t['sols'])}")
        if PHOTOS:
            de = b.p.evaluate(JS_MARQUE, [t['x'], t['y'], t['z'], l, p])
            b.cadrer(tuple(de), (t['x'], t['y'] + 0.3, t['z']), 55)
            f = PHOTOS / f"{LIEU}-{'petit' if PETIT else 'grand'}{opt('--nom', '')}-{k + 1}.png"
            b.photo(f, attente=350)
            images.append((k + 1, f))
    b.nav.close()
if images:
    from PIL import Image, ImageDraw, ImageFont
    cols = 3 if len(images) > 4 else 2
    w, h = 640, 360
    planche = Image.new('RGB', (cols * w, ((len(images) + cols - 1) // cols) * h), '#222')
    try: police = ImageFont.truetype('arialbd.ttf', 44)
    except OSError: police = ImageFont.load_default()
    for n, (k, f) in enumerate(images):
        im = Image.open(f).convert('RGB').resize((w, h))
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 70, 56], fill='#000')
        d.text((12, 4), str(k), fill='#fff', font=police)
        planche.paste(im, ((n % cols) * w, (n // cols) * h))
    sortie = PHOTOS / f"{LIEU}-{'petit' if PETIT else 'grand'}{opt('--nom', '')}-planche.jpg"
    planche.save(sortie, quality=82)
    print('planche :', sortie)
