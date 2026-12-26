// Lancé dans une page du site par raccords.py. Chaque pièce posée par l'atelier (a.piece) est gardée comme une boîte orientée, dans le monde ; un point est
// « tenu » s'il est dans une autre pièce (à MARGE près) ou sous le terrain. Cinq contrôles, sur le style doux, au niveau de détail de près :
//  - pied : le bas d'un poteau (haut de plus de 70 cm, mince) qui s'arrête à moins de 70 cm du sol sans rien toucher ;
//  - bout : un bâton couché de plus de 60 cm (une main courante, une poutre) dont un bout tient et l'autre non ;
//  - coin : un coin de socle ou de mur (une boîte droite de plus de 1 m²) au-dessus du terrain, sans rien dessous ;
//  - pan : un pan de toit penché (une boîte de plus de 0,5 m²) qui ne touche aucune autre pièce ;
//  - tronc : un tronc d'arbre, entre 20 cm et 2 m du sol, dans un mur (une boîte haute de plus de 60 cm) ;
//  - bois : un tronc ou une branche, à toute hauteur, dans un pan de toit, un pignon ou un plancher (plus de 2 m² ; les formes
//    libres, feuillages, rochers et falaises, n'y sont pas : leur boîte est pleine de vide).
async ({ LIEU, MARGE = 0.03 }) => {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js');
  const { ateliers } = await import('/modeles3d.js');
  const { creerStyle } = await import('/balade/styles.js');
  const L = await import(`/balade/${LIEU}.js`);
  const s = creerStyle({ doux: true }), P = s.palette, base = ateliers(T, s.repeindre, s.matieres, L.sortesNuit?.(P), { doux: true });
  const listes = new WeakMap(), boites = new WeakMap(), ARBRES = ['arbre', 'arbreTouffu', 'cedre', 'sugi', 'pinJapon', 'pinNuages', 'palmes'];
  const re = new RegExp(`(?:${LIEU}|assemblages|dogo|modeles3d)\\.js:(\\d+)`), reL = new RegExp(`${LIEU}\\.js:(\\d+)`);
  const boiteDe = (g) => {
    let b = boites.get(g);
    if (!b) { const p = g.attributes.position.array; b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { if (p[i + k] < b[2 * k]) b[2 * k] = p[i + k]; if (p[i + k] > b[2 * k + 1]) b[2 * k + 1] = p[i + k]; } boites.set(g, b); }
    return b;
  };
  const atelier = () => {
    const a = base(), liste = [], piece = a.piece, fin = a.fin, niveau = a.niveau;
    let n = 0, arbre = 0, bois = 0, sorte = null;
    for (const m of ARBRES) { const f = a[m]; if (f) a[m] = (...q) => { arbre++; try { return f(...q); } finally { arbre--; } }; }
    for (const m of ['baton', 'fut', 'tronc', 'boite', 'cylindre', 'cone', 'tube', 'rocher', 'toitJapon', 'pignon']) { const f = a[m]; if (f) a[m] = (...q) => { const av = sorte; sorte ??= m; if (m === 'baton' || m === 'fut' || m === 'tronc') bois++; try { return f(...q); } finally { sorte = av; if (m === 'baton' || m === 'fut' || m === 'tronc') bois--; } }; }
    a.niveau = (i, f) => { const p = n; n = i; try { return niveau(i, f); } finally { n = p; } };
    a.piece = (g, c, o = {}) => {
      if (n !== 4 && n !== 2) {
        const pile = new Error().stack, m = new T.Matrix4().compose(new T.Vector3(o.x || 0, o.y || 0, o.z || 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.ordre || 'XYZ')), new T.Vector3(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1));
        liste.push({ m, b: boiteDe(g), sorte, arbre: arbre > 0, bois: bois > 0, ligne: (pile.match(reL) || pile.match(re) || [0, '?'])[1], c: typeof c === 'string' ? c : '' });
      }
      return piece(g, c, o);
    };
    a.fin = (...q) => { const r = fin(...q); listes.set(r, liste); return r; };
    return a;
  };
  const pose = ({ geometrie }) => { const g = new T.Group(); g.add(new T.Mesh(geometrie)); return g; };
  const ctx = { THREE: T, atelier, P, peinture: s.peinture, maillage: pose, apres: (f) => f() };
  await L.preparer?.();
  const lieu = L.construire({ ...ctx, perso: { ...ctx, doux: true, maillagePliant: pose, maillageUni: () => new T.Mesh(), brute: ({ geometrie }) => geometrie } });
  const terrain = lieu.terrain, pieces = [], v = new T.Vector3();
  for (const o of lieu.objets) {
    const l = listes.get(o.fin);
    if (!l) continue;
    const M = new T.Matrix4().makeRotationY(o.ry || 0).setPosition(o.x, o.y, o.z);
    for (const q of l) {
      const m = new T.Matrix4().multiplyMatrices(M, q.m), e = m.elements, b = q.b, w = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], ech = [Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])];
      if (Math.abs(m.determinant()) < 1e-12) continue;
      for (let k = 0; k < 8; k++) { v.set(b[k & 1], b[2 + ((k >> 1) & 1)], b[4 + ((k >> 2) & 1)]).applyMatrix4(m); const p = [v.x, v.y, v.z]; for (let i = 0; i < 3; i++) { w[2 * i] = Math.min(w[2 * i], p[i]); w[2 * i + 1] = Math.max(w[2 * i + 1], p[i]); } }
      pieces.push({ ...q, m, inv: null, w, ech, dim: [(b[1] - b[0]) * ech[0], (b[3] - b[2]) * ech[1], (b[5] - b[4]) * ech[2]] });
    }
  }
  const grille = new Map(), grandes = [], cle = (i, j) => i * 100003 + j;
  pieces.forEach((q, k) => {
    const i0 = Math.floor(q.w[0] - 0.1), i1 = Math.floor(q.w[1] + 0.1), j0 = Math.floor(q.w[4] - 0.1), j1 = Math.floor(q.w[5] + 0.1);
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > 900) { grandes.push(k); return; }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = cle(i, j); let g = grille.get(c); if (!g) grille.set(c, (g = [])); g.push(k); }
  });
  const dans = (q, x, y, z, marge) => {
    if (x < q.w[0] - marge || x > q.w[1] + marge || y < q.w[2] - marge || y > q.w[3] + marge || z < q.w[4] - marge || z > q.w[5] + marge) return false;
    q.inv ??= q.m.clone().invert(); v.set(x, y, z).applyMatrix4(q.inv);
    const b = q.b, e = q.ech;
    return v.x > b[0] - marge / e[0] && v.x < b[1] + marge / e[0] && v.y > b[2] - marge / e[1] && v.y < b[3] + marge / e[1] && v.z > b[4] - marge / e[2] && v.z < b[5] + marge / e[2];
  };
  /** Quelle pièce (autre que q) contient ce point ? */
  const tenu = (q, x, y, z, marge = MARGE, filtre = null) => {
    if (!filtre && y < terrain(x, z) + 0.05) return true;
    for (const g of [grille.get(cle(Math.floor(x), Math.floor(z))) || [], grandes]) for (const k of g) { const r = pieces[k]; if (r !== q && (!filtre || filtre(r)) && dans(r, x, y, z, marge)) return r; }
    return false;
  };
  const alertes = [], ajoute = (type, q, p, val) => alertes.push({ type, sorte: q.sorte || 'piece', ligne: q.ligne, x: +p[0].toFixed(2), y: +p[1].toFixed(2), z: +p[2].toFixed(2), val: +val.toFixed(2) });
  const bout = (q, axe, s) => { const b = q.b, m = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2]; m[axe] = b[2 * axe + (s > 0 ? 1 : 0)]; v.set(...m).applyMatrix4(q.m); return [v.x, v.y, v.z]; };
  for (const q of pieces) {
    if (q.arbre) {
      // un tronc dans un mur
      if (!q.bois) continue;
      for (const f of [0.1, 0.35, 0.6, 0.85]) {
        v.set((q.b[0] + q.b[1]) / 2, q.b[2] + (q.b[3] - q.b[2]) * f, (q.b[4] + q.b[5]) / 2).applyMatrix4(q.m); const p = [v.x, v.y, v.z];
        if (p[1] < terrain(p[0], p[2]) + 0.3) continue;
        const r = tenu(q, ...p, 0, (r) => !r.arbre && (r.sorte === 'boite' || r.sorte === 'pignon' || r.sorte === 'toitJapon') && [...r.dim].sort((a, b) => b - a)[0] * [...r.dim].sort((a, b) => b - a)[1] > 2);
        if (r) { ajoute('bois', q, p, +r.ligne || 0); break; }
      }
      const g0 = terrain((q.w[0] + q.w[1]) / 2, (q.w[4] + q.w[5]) / 2);
      if (q.w[2] > g0 + 1.5) continue;
      for (const f of [0.25, 0.5, 0.75]) {
        v.set((q.b[0] + q.b[1]) / 2, q.b[2] + (q.b[3] - q.b[2]) * f, (q.b[4] + q.b[5]) / 2).applyMatrix4(q.m); const p = [v.x, v.y, v.z];
        if (p[1] < g0 + 0.2 || p[1] > g0 + 2) continue;
        const r = tenu(q, ...p, 0.05, (r) => !r.arbre && r.sorte === 'boite' && r.dim[1] > 0.6 && Math.max(r.dim[0], r.dim[2]) > 0.8);
        if (r) { ajoute('tronc', q, p, +r.ligne || 0); break; }
      }
      continue;
    }
    const [dx, dy, dz] = q.dim, e = q.m.elements, vertical = Math.abs(e[5]) / q.ech[1];
    if (['boite', 'cylindre', 'baton', 'fut'].includes(q.sorte) && dy > 0.7 && Math.max(dx, dz) < 0.5 && vertical > 0.94) {
      const p = bout(q, 1, e[5] > 0 ? -1 : 1), h = p[1] - terrain(p[0], p[2]);
      if (h > 0.05 && h < 0.7 && !tenu(q, p[0], p[1] - 0.02, p[2])) ajoute('pied', q, p, h);
    }
    if (['baton', 'boite'].includes(q.sorte)) {
      const axe = dx > dy && dx > dz ? 0 : dz > dy ? 2 : 1, l = q.dim[axe], ep = Math.max(...q.dim.filter((_, i) => i !== axe)), pente = Math.abs(e[4 * axe + 1]) / q.ech[axe];
      if (l > 0.6 && ep < 0.3 && ep > 0.025 && l > 4 * ep && pente < 0.75) {
        const A = bout(q, axe, -1), B = bout(q, axe, 1), ta = tenu(q, ...A), tb = tenu(q, ...B);
        if (!!ta !== !!tb) { const p = ta ? B : A, h = p[1] - terrain(p[0], p[2]); if (h < 2.2) ajoute('bout', q, p, l); }
      }
    }
    if (q.sorte === 'boite' && dx * dz > 1 && dy > 0.12 && vertical > 0.9995) {
      const b = q.b; let pire = 0, pp = null;
      for (const i of [0, 1]) for (const j of [0, 1]) {
        v.set(b[i] + (i ? -1 : 1) * 0.03 / q.ech[0], b[2], b[4 + j] + (j ? -1 : 1) * 0.03 / q.ech[2]).applyMatrix4(q.m); const p = [v.x, v.y, v.z], h = p[1] - terrain(p[0], p[2]);
        if (h > 0.07 && h < 1.8 && h > pire && !tenu(q, p[0], p[1] - 0.03, p[2])) { pire = h; pp = p; }
      }
      if (pp) ajoute('coin', q, pp, pire);
    }
    if (q.sorte === 'boite' && dx * dz > 0.5 && dy < 0.35 && vertical < 0.99 && vertical > 0.5) {
      // un pan : des points de ses deux grandes faces et de ses bords, contre les autres pièces
      const b = q.b; let ok = false;
      for (let i = 0; i <= 6 && !ok; i++) for (let j = 0; j <= 6 && !ok; j++) for (const y of [b[2], b[3]]) { v.set(b[0] + ((b[1] - b[0]) * i) / 6, y, b[4] + ((b[5] - b[4]) * j) / 6).applyMatrix4(q.m); if (tenu(q, v.x, v.y, v.z, 0.05, (r) => !r.arbre)) { ok = true; break; } }
      if (!ok) ajoute('pan', q, [(q.w[0] + q.w[1]) / 2, q.w[2], (q.w[4] + q.w[5]) / 2], dx * dz);
    }
  }
  return { lieu: LIEU, pieces: pieces.length, alertes };
}
