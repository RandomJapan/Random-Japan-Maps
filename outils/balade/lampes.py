# -*- coding: utf-8 -*-
"""Les lampes du style doux (site/balade/lampes.js) : où est chacune, est-elle à un bon endroit, et sa photo.
    python -X utf8 outils/balade/lampes.py DOSSIER --lieux himeji,udo [--port 8142] [--heure 12] [--sans-photos] [--seules 3,7] [--pages 4] [--recul 3.4] [--dessus]
Né le 2026-12-27, quand le propriétaire a demandé de refaire toutes les lampes et de « vérifier leurs emplacements pour les mettre à un bon endroit ».
Chaque lampe se note dans son modèle (geometrie.userData.lampes : son type, son pied, sa hauteur) ; le décor est fait ici sans ouvriers (?chantier=direct), qui ne rendent pas ces notes.
Pour chacune : la hauteur de son pied au-dessus du sol, à combien de mètres passe le chemin (là où l'on peut marcher depuis le départ), la part de son tour où l'on marche (100 % : elle est
plantée au milieu d'un passage), ce qu'il y a de plus proche (panneau, action, tampon, banc, marchand, peintre, passant, départ, autre obstacle) ; pour une lanterne de papier, ce qui est
juste au-dessus d'elle et si sa ficelle le touche ; et ce qui la traverse. Un « ? » devant une ligne : à regarder. Écrit DOSSIER/<lieu>.txt et des planches DOSSIER/<lieu>-1.jpg… (le numéro : celui
de la liste ; la photo est prise d'un endroit d'où on la voit, le voyageur à côté d'elle, 1,5 m). Avec --dessus : DOSSIER/<lieu>-dessus-1.jpg… , chaque groupe de lampes vu d'en haut (le nord en haut, 28 m de côté, coupé à 4,5 m
du sol : ni toits ni feuillages), leurs numéros en jaune : c'est là que se voit une lampe plantée au milieu d'une allée."""
import sys, base64, io
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
sys.stdout.reconfigure(encoding='utf-8')
if len(sys.argv) < 2: sys.exit(__doc__)
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
D = Path(A[0]); D.mkdir(parents=True, exist_ok=True)
TOUS = 'aogashima,beppu,dogo,gokayama,himeji,iiyama,isaniwa,itsukushima,kinkakuji,motonosumi,nagoro,sanjubutsu,takachiho,tottori,tsubosaka,udo,yakushima'
LIEUX, PORT, HEURE = opt('--lieux', TOUS).split(','), opt('--port', '8123'), opt('--heure', '12')
SEULES = [int(v) for v in opt('--seules', '').split(',') if v]; RECUL = float(opt('--recul', '0'))
TROUVER = r"""async ({ RECUL }) => {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js');
  const SOLS = { 1: 'sable', 2: 'herbe', 3: 'estran', 4: 'dalles', 5: 'terre', 6: 'roche', 7: 'route', 8: 'sous-bois', 9: 'bois', 11: 'pierre', 18: 'mousse', 19: 'neige', 20: 'feuilles', 21: 'fleurs' };
  const M = balade.monde(), L = M.lieu, W = L.monde, P = 0.5, vus = new Map(), S = [], vrai = Number.isFinite;
  // où l'on marche, tous les 50 cm, depuis le départ et chaque action
  const D = [[L.depart.x, L.depart.z], ...L.interactions.filter((i) => vrai(i.x)).map((i) => [i.x, i.z, i.y])];
  for (const [x0, z0, y0] of D) for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
    const i0 = Math.round(x0 / P) + a, j0 = Math.round(z0 / P) + b, h0 = W.hauteur(i0 * P, j0 * P, y0 == null ? undefined : y0 + 0.6);
    if (vus.has(i0 + ',' + j0) || !W.libre(i0 * P, j0 * P, h0, [])) continue;
    const F = [[i0, j0, h0]]; vus.set(i0 + ',' + j0, h0);
    while (F.length) { const [i, j, y] = F.pop(); for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + c) + ',' + (j + d); if (vus.has(k) || !W.libre((i + c) * P, (j + d) * P, y, [], [i * P, j * P])) continue; const h = W.hauteur((i + c) * P, (j + d) * P, y); vus.set(k, h); F.push([i + c, j + d, h]); } }
  }
  const lampes = [];
  M.groupe.updateMatrixWorld(true);
  for (const o of L.objets) for (const q of o.fin.geometrie?.userData?.lampes || o.fin.geometry?.userData?.lampes || []) {
    const v = new T.Vector3(q.x, q.y, q.z).applyEuler(new T.Euler(0, o.ry || 0, 0)); lampes.push({ ...q, x: v.x + (o.x || 0), y: v.y + (o.y || 0), z: v.z + (o.z || 0) });
  }
  lampes.sort((a, b) => (a.type < b.type ? -1 : a.type > b.type ? 1 : 0));
  // les triangles de tout le décor, rangés par carrés de 2 m autour des lampes : ce qui les touche, ce qui est au-dessus
  const carres = new Map(), C = 2, garder = new Set();
  for (const l of lampes) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) garder.add((Math.floor(l.x / C) + i) + ',' + (Math.floor(l.z / C) + j));
  const A = new T.Vector3(), B = new T.Vector3(), E = new T.Vector3();
  M.groupe.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position || m.material === M.mats.trait || m.material === M.mats.sol || m.parent === M.voyageurs?.fille?.objet) return;
    const p = m.geometry.attributes.position, I = m.geometry.index, pal = m.geometry.userData.paliers?.pres || [0, I ? I.count : p.count];
    for (let k = pal[0]; k < pal[0] + pal[1]; k += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => (I ? I.getX(k + q) : k + q)); A.fromBufferAttribute(p, a).applyMatrix4(m.matrixWorld);
      B.fromBufferAttribute(p, b).applyMatrix4(m.matrixWorld); E.fromBufferAttribute(p, c).applyMatrix4(m.matrixWorld);
      const i0 = Math.floor(Math.min(A.x, B.x, E.x) / C), i1 = Math.floor(Math.max(A.x, B.x, E.x) / C), j0 = Math.floor(Math.min(A.z, B.z, E.z) / C), j1 = Math.floor(Math.max(A.z, B.z, E.z) / C);
      if (i1 - i0 > 60 || j1 - j0 > 60) continue;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const cle = i + ',' + j; if (!garder.has(cle)) continue; let t = carres.get(cle); if (!t) carres.set(cle, t = []); t.push(A.x, A.y, A.z, B.x, B.y, B.z, E.x, E.y, E.z); }
    }
  });
  const rayon = new T.Ray(), H = new T.Vector3();
  /** Ce qu'un rayon rencontre, jusqu'à dmax : les distances, de près en loin. */
  const viser = (o, d, dmax) => {
    rayon.origin.set(...o); rayon.direction.set(...d).normalize(); const R = [], faits = new Set();
    for (let t = 0; t <= dmax + C; t += C / 2) for (const [e, f] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) faits.add(Math.floor((o[0] + rayon.direction.x * Math.min(t, dmax) + e) / C) + ',' + Math.floor((o[2] + rayon.direction.z * Math.min(t, dmax) + f) / C));
    for (const cle of faits) { const t = carres.get(cle); if (t) for (let k = 0; k < t.length; k += 9) { A.set(t[k], t[k + 1], t[k + 2]); B.set(t[k + 3], t[k + 4], t[k + 5]); E.set(t[k + 6], t[k + 7], t[k + 8]); if (rayon.intersectTriangle(A, B, E, false, H)) { const q = H.distanceTo(rayon.origin); if (q <= dmax) R.push(q); } } }
    return R.sort((a, b) => a - b);
  };
  const autres = [...L.interactions.filter((i) => vrai(i.x)).map((i) => [i.x, i.z, i.id || i.verbe || 'action']), ...(L.marchand ? [[L.marchand.x, L.marchand.z, 'BUNBUKU']] : []), ...(L.peintre ? [[L.peintre.x, L.peintre.z, 'SUMI']] : []), [L.depart.x, L.depart.z, 'DÉPART'], ...L.passants.map((p) => [p.x, p.z, 'passant ' + (p.id || p.nom || p.dialogue || '')])];
  const terre = (x, z, y) => { let h = L.terrain ? L.terrain(x, z) : W.hauteur(x, z); const s = W.hauteur(x, z, y + 0.5); return Math.abs(s - y) < Math.abs(h - y) ? s : h; };
  window.__lampes = lampes.map((l, i) => {
    const pendue = ['papier', 'pendue', 'mur'].includes(l.type), perche = l.type === 'perche', notes = [];
    const sol = terre(l.x, l.z, pendue || perche ? l.y - 1.5 : l.y), e = l.y - sol;
    // (sur quoi elle est plantée : dans l'herbe au bord d'une allée, on peut faire le tour d'une lanterne sans qu'elle barre le chemin)
    const sur = Math.abs(sol - (L.terrain ? L.terrain(l.x, l.z) : sol)) > 0.12 ? 'plancher' : SOLS[M.carte.lire(Math.round((l.x - M.carte.x0) / M.carte.pas), Math.round((l.z - M.carte.z0) / M.carte.pas))[1]] || '?';
    // le chemin : la case la plus proche où l'on marche, à cette hauteur ; et la part du tour où l'on marche, à 1 m
    let d = Infinity, cote = null;
    for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) { const x = Math.round(l.x / P) + a, z = Math.round(l.z / P) + b, h = vus.get(x + ',' + z); if (h === undefined || Math.abs(h - sol) > 2.5) continue; const q = Math.hypot(x * P - l.x, z * P - l.z); if (q < d) { d = q; cote = [x * P, z * P, h]; } }
    let tour = 0; for (let k = 0; k < 16; k++) { const x = Math.round((l.x + Math.sin(k * Math.PI / 8) * 1.05) / P), z = Math.round((l.z + Math.cos(k * Math.PI / 8) * 1.05) / P); if (vus.has(x + ',' + z)) tour++; }
    const pres = autres.map(([x, z, n]) => [Math.hypot(x - l.x, z - l.z), n]).sort((a, b) => a[0] - b[0]).slice(0, 2);
    // (l'obstacle qu'elle a : le sien, puis les autres)
    const ronds = W.cercles.map(([x, z, r]) => [Math.hypot(x - l.x, z - l.z), r]).sort((a, b) => a[0] - b[0]), sien = ronds.find(([q]) => q < 0.35), voisin = ronds.find(([q, r]) => q >= 0.35 && q < r + 0.3);
    if (!pendue && !perche) {
      // (posée sur un socle, un pont : quelque chose de plat juste à côté de son pied, à la même hauteur)
      const pose = (/lampadaire|globe|retro|campagne/.test(l.type) ? [0.1, 0.16] : [0.34, 0.42]).some((k) => [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([p, q]) => viser([l.x + p * k + 0.003, l.y + 0.1, l.z + q * k + 0.002], [0.0003, -1, 0.0002], 0.2).length));
      if (Math.abs(e) > 0.12 && !(e > 0 && pose)) notes.push(e > 0 ? `en l'air de ${e.toFixed(2)} ?` : `enfoncée de ${(-e).toFixed(2)}`);
      if (tour >= 13 && !/herbe|bois|mousse|neige|feuilles|fleurs|roche/.test(sur)) notes.push(`on marche tout autour, sur le chemin (${sur})`);
      if (voisin) notes.push(`dans un autre obstacle (${voisin[0].toFixed(2)} m, rayon ${voisin[1].toFixed(2)})`);
      if (!sien && d < 0.9) notes.push('sans obstacle à elle');
      // ce qui la traverse : plus loin que sa propre peau, tout près d'elle
      const r = l.type === 'lampadaire' ? 0.27 : l.type === 'basse' ? 0.58 * l.h : 0.25 * l.h, T8 = new Set();
      for (const f of l.type === 'lampadaire' ? [0.2, 0.5, 0.8, 0.95] : [0.25, 0.5, 0.8]) for (let k = 0; k < 8; k++) { const q = viser([l.x, l.y + f * l.h, l.z], [Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4)], r + 0.18).filter((v) => v > r); if (q.length) T8.add(f); }
      if (T8.size) notes.push('quelque chose à moins de 18 cm (à ' + [...T8].map((f) => (f * l.h).toFixed(1)).join(', ') + ' m)');
    }
    if (l.type === 'papier') {
// (sa ficelle : jusqu'où elle monte ; ce qui est au-dessus, juste à côté d'elle, dessous et dessus)
      const cote8 = [], haut = l.y + 0.0506 * l.s, q = [1, -1].map((c) => viser([l.x + 0.024 * c, haut + 0.001, l.z + 0.01 * c], [0.0003, 1, 0.0002], 2)), pres1 = Math.min(...q.map((v) => v[0] ?? 9));
      let fil = 0; for (let h = 0.02; h < 1.6; h += 0.03) if ([[1, 0], [0, 1]].every(([a, b]) => { const v = viser([l.x + a * 0.06 + 0.001, haut + h, l.z + b * 0.06 + 0.001], [-a, 0, -b], 0.12); return v.some((u) => u > 0.035 && u < 0.085); })) fil = h;
      const plein = (h) => [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([a, b]) => viser([l.x + 0.1 * a, haut + h, l.z + 0.1 * b], [-a, 0.001, -b], 0.09).length), dessus = Math.max(...q.map((v) => v.filter((u) => u < pres1 + 0.45).pop() ?? 0));
      if (pres1 > 8) notes.push('rien au-dessus'); else if (pres1 > fil + 0.03) notes.push(`ficelle trop courte : elle s'arrête ${(pres1 - fil).toFixed(2)} m sous ce qui est au-dessus (haut : y + ${(haut - l.y + pres1 + 0.02).toFixed(2)})`);
      else if (fil > dessus + 0.03 && !plein(fil)) notes.push(`sa ficelle dépasse au-dessus de ${(fil - dessus).toFixed(2)} m (haut : y + ${(haut - l.y + pres1 + 0.02).toFixed(2)})`);
      for (let k = 0; k < 8; k++) if (viser([l.x, l.y, l.z], [Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4)], 0.034 * l.s + 0.05).some((v) => v > 0.0345 * l.s)) cote8.push(k * 45);
      if (cote8.length) notes.push('touche quelque chose de côté (' + cote8.join('°, ') + '°)');
      const dedans = viser([l.x, l.y, l.z], [1, 0, 0.2], 0.026 * l.s); if (dedans.length) notes.push('quelque chose la traverse');
      if (d < 0.6 && l.y - 0.043 * l.s - sol < 1.55) notes.push(`on y passe la tête (${(l.y - 0.043 * l.s - sol).toFixed(2)} m sous elle)`);
    }
    // (la lanterne de l'étal du peintre éclaire son enseigne et son tableau : voulu)
    const genant = !(perche && pres.some(([q, n]) => n === 'SUMI' && q < 1.6)) && pres.find(([q, n]) => q < (n === 'DÉPART' ? 2.5 : 1) && !pendue); if (genant && l.type !== 'talent') notes.push(`tout près de ${genant[1]}`);
    if (!pendue && l.type !== 'talent') { // l'image d'arrivée : entre la caméra (5,5 m derrière) et le voyageur
      const dx = l.x - L.depart.x, dz = l.z - L.depart.z, c = L.depart.cap || 0, dev = dx * Math.sin(c) + dz * Math.cos(c), lat = Math.abs(dx * Math.cos(c) - dz * Math.sin(c)); if (dev > -7.5 && dev < 1 && lat < 0.7) notes.push("dans l'image d'arrivée");
    }
    // la photo : le voyageur à côté, la caméra d'où on la voit
    const haut = pendue ? l.y : l.y + 0.6 * l.h, milieu = pendue ? l.y - 0.2 : l.y + 0.52 * l.h, dist = RECUL || (l.type === 'lampadaire' ? 5.6 : pendue ? 3.0 : 3.6), base = cote ? Math.atan2(cote[0] - l.x, cote[1] - l.z) : 0;
    let de = null; for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const a = base + 0.35 + k * 0.6, o = [l.x + Math.sin(a) * dist, haut + 0.35, l.z + Math.cos(a) * dist], v = [o[0] - l.x, o[1] - haut, o[2] - l.z]; if (!viser([l.x, haut, l.z], v, Math.hypot(...v) + 0.3).some((q) => q > (l.type === 'papier' ? 0.05 * l.s : 0.6))) { de = o; break; } de ||= o; }
    let ou = null; for (const [i2, h] of vus) { const [x, z] = i2.split(',').map((v) => v * P), q = Math.hypot(x - l.x, z - l.z); if (q < 0.75 || q > 2.2 || Math.abs(h - sol) > 2) continue; const vx = de[0] - l.x, vz = de[2] - l.z, n = Math.hypot(vx, vz), av = ((x - l.x) * vx + (z - l.z) * vz) / n, la = Math.abs((x - l.x) * vz - (z - l.z) * vx) / n; if (la < 0.7 || av > 1.2) continue; const note = Math.abs(la - 1) + Math.abs(av) * 0.6; if (!ou || note < ou[0]) ou = [note, x, z, h]; }
    return { n: i, l, de, vers: [l.x, milieu, l.z], ou, ligne: `${notes.length ? '?' : ' '} ${String(i).padStart(3)} ${l.type.padEnd(10)} ${l.x.toFixed(1).padStart(7)},${l.z.toFixed(1).padEnd(7)} pied ${(pendue || perche ? l.y - 0.043 * (l.s || 5) - sol : e).toFixed(2).padStart(5)} haut ${l.h.toFixed(2)}  chemin ${d === Infinity ? ' loin' : d.toFixed(1).padStart(5)}  tour ${String(Math.round(tour * 6.25)).padStart(3)} % ${sur.padEnd(8)}  ${pres.map(([q, n]) => `${n} ${q.toFixed(1)}`).join(', ')}${notes.length ? '  → ' + notes.join(' ; ') : ''}` };
  });
  return __lampes.map((q) => q.ligne);
}"""
VISER = """(i) => { const { de, vers, ou } = __lampes[i], e = balade.etat, L = balade.monde().lieu;
  if (ou) { e.x = ou[1]; e.z = ou[2]; e.y = ou[3]; e.vx = e.vz = 0; e.cap = Math.atan2(de[0] - e.x, de[2] - e.z); balade.renard.x = e.x - 200; } else { e.x = L.depart.x; e.z = L.depart.z; e.y = L.monde.hauteur(e.x, e.z); }
  balade.jeu.cadrer({ de, vers, champ: 44 }); for (let k = 0; k < 5; k++) __pas(1 / 30); }"""
DESSUS = """([x, y, z, d]) => { const e = balade.etat, H = 40, champ = (2 * Math.atan(d / H) * 180) / Math.PI, c = balade.camera, a = c.near; e.x = x; e.z = z; e.y = y;
  for (let i = 0; i < 4; i++) { balade.jeu.cadrer({ de: [x, y + H, z + 0.02], vers: [x, y, z], champ }); __pas(1 / 30); }
  c.position.set(x, y + H, z + 0.02); c.lookAt(x, y, z); c.fov = champ; c.near = H - 4.5; c.updateProjectionMatrix(); c.updateMatrixWorld(); balade.rendu.render(balade.scene, c);
  const u = balade.rendu.domElement.toDataURL('image/jpeg', 0.9); c.near = a; c.updateProjectionMatrix(); return u; }"""
def lieu(nom):
    with sync_playwright() as pw:
        n = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        p = n.new_context(viewport={'width': 420, 'height': 520}).new_page(); err = []
        p.on('pageerror', lambda e: err.append(str(e)[:200])); p.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui')")
        p.goto(f'http://localhost:{PORT}/balade/?lieu={nom}&perso=fille&langue=fr&compagnon=kon&demo&chantier=direct&style=doux&qualite=eleve&heure={HEURE}&meteo=clair&graine=7&saison={opt("--saison", "ete")}&vent=0&rencontre=non&gele=oui')
        p.wait_for_function('window.__pret===true', timeout=120000)
        # (Yakushima fermée ouvre Udo : on mesurerait un autre lieu)
        assert p.evaluate('balade.monde().lieu.id') in (nom, None), 'un autre lieu s\'est ouvert'
        L = p.evaluate(TROUVER, {'RECUL': RECUL}); images = []
        if '--sans-photos' not in A:
            p.add_style_tag(content='body > :not(#jeu) { visibility: hidden !important }')
            for i in range(len(L)):
                if SEULES and i not in SEULES: continue
                p.evaluate(VISER, i); q = D / f'_{nom}-{i}.jpg'; p.screenshot(path=str(q), type='jpeg', quality=88); images.append((i, q))
        if '--dessus' in A:
            pts = p.evaluate('__lampes.map((q) => [q.l.x, q.l.y, q.l.z, q.l.type])'); p.set_viewport_size({'width': 560, 'height': 560}); reste, vues, petit = list(range(len(pts))), [], ImageFont.truetype('arialbd.ttf', 17)
            while reste:
                x, y, z, _ = pts[reste[0]]; G = [i for i in reste if abs(pts[i][0] - x) < 24 and abs(pts[i][2] - z) < 24 and abs(pts[i][1] - y) < 4]
                x, z = (sum(f(pts[i][k] for i in G) for f in (min, max)) / 2 for k in (0, 2)); G = [i for i in reste if abs(pts[i][0] - x) < 12.5 and abs(pts[i][2] - z) < 12.5 and abs(pts[i][1] - y) < 4]
                if not G: G = reste[:1]; x, y, z, _ = pts[G[0]]
                im = Image.open(io.BytesIO(base64.b64decode(p.evaluate(DESSUS, [x, y, z, 14]).split(',')[1]))).convert('RGB').resize((560, 560)); d = ImageDraw.Draw(im)
                for i in G: d.text((280 + (pts[i][0] - x) * 20 + 7, 280 + (pts[i][2] - z) * 20 - 9), str(i), font=petit, fill='#ffe23a', stroke_width=2, stroke_fill='#000')
                d.text((6, 4), f'{x:.0f}, {z:.0f}', font=petit, fill='#fff', stroke_width=2, stroke_fill='#000'); vues.append(im); reste = [i for i in reste if i not in G]
            for k in range(0, len(vues), 6):
                lot = vues[k:k + 6]; P = Image.new('RGB', (560 * min(3, len(lot)), 560 * ((len(lot) + 2) // 3)))
                for j, im in enumerate(lot): P.paste(im, (560 * (j % 3), 560 * (j // 3)))
                P.save(D / f'{nom}-dessus-{k // 6 + 1}.jpg', quality=88)
        n.close()
    (D / f'{nom}.txt').write_text('\n'.join(L) + '\n', encoding='utf-8')
    police = ImageFont.truetype('arial.ttf', 30)
    for k in range(0, len(images), 15):
        lot = images[k:k + 15]; P = Image.new('RGB', (336 * min(5, len(lot)), 416 * ((len(lot) + 4) // 5)))
        for j, (i, q) in enumerate(lot):
            im = Image.open(q).convert('RGB').resize((336, 416), Image.LANCZOS); d = ImageDraw.Draw(im); d.rectangle((0, 0, 58, 38), fill='#222'); d.text((6, 2), str(i), font=police, fill='#fff'); P.paste(im, (336 * (j % 5), 416 * (j // 5)))
        P.save(D / f'{nom}{"-seules" if SEULES else ""}{"-nuit" if float(HEURE) > 18 else ""}-{k // 15 + 1}.jpg', quality=86)
    for _, q in images: q.unlink()
    return nom, L, err
with ThreadPoolExecutor(int(opt('--pages', '4'))) as ex:
    mal = 0
    for nom, L, err in ex.map(lieu, LIEUX):
        q = [l for l in L if l.startswith('?')]; mal += len(q)
        print(f'== {nom} : {len(L)} lampes, {len(q)} à regarder' + (f' — ERREURS {err}' if err else '')); print('\n'.join(L if '--tout' in A else q))
print(f'{mal} lampes à regarder')
