// Exécuté par arbres-v3.py dans une page isolée. Aucun import depuis le site vers cet outil.
// Le test recherche des traversées de triangles, pas de simple contact. Il n'examine que les générateurs
// listés ci-dessous, le décor statique avant déformation, dans le niveau de détail demandé.
// vent : les arbres décalés d'autant de mètres dans quatre directions (le plus grand souffle), contre les couvertures seulement.
async ({ lieu, palier = 'pres', vent = 0 }) => {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js');
  const { ateliers } = await import('/modeles3d.js');
  const { creerStyle } = await import('/balade/styles.js');
  const L = await import('/balade/' + lieu + '.js');
  const s = creerStyle({ doux: true }), P = s.palette;
  const fabriquer = ateliers(T, s.repeindre, s.matieres, L.sortesNuit?.(P), { doux: true });
  const listes = new WeakMap(), arbres = [], toits = [], alertes = [];
  const methodes = ['arbre', 'arbreTouffu', 'cedre', 'sugi', 'pinJapon', 'pinNuages', 'palmes', 'toitJapon'];
  const atelier = () => {
    const a = fabriquer(), fin = a.fin, piece = a.piece, niveau = a.niveau, ordre = [[], [], [], [], []];
    let actif = null, n = 0, bois = 0;
    for (const nom of methodes) {
      const f = a[nom];
      if (!f) continue;
      a[nom] = (...args) => {
        if (actif) return f(...args);
        actif = { nom, ligne: new Error().stack.split('\n').find(x => x.includes('/' + lieu + '.js:'))?.split(lieu + '.js:')[1]?.split(':')[0] || '?' };
        try { return f(...args); } finally { actif = null; }
      };
    }
    for (const nom of ['baton', 'fut', 'tronc']) {
      const f = a[nom];
      a[nom] = (...args) => { bois++; try { return f(...args); } finally { bois--; } };
    }
    a.niveau = (i, f) => { const p = n; n = i; try { return niveau(i, f); } finally { n = p; } };
    a.piece = (g, c, o) => {
      ordre[n].push([actif, g.index ? g.index.array.length * 3 : g.attributes.position.array.length, bois > 0]);
      return piece(g, c, o);
    };
    a.fin = (...args) => {
      const obj = fin(...args), g = obj.geometrie;
      if (g.index) throw Error('Géométrie déjà compactée');
      const [de, taille] = g.userData.paliers?.[palier] ?? [0, g.attributes.position.count];
      let offset = 0;
      const selection = [];
      for (const i of [1, 3, 0, 2, 4]) for (const [info, len, dur] of ordre[i]) {
        if (info && offset >= de * 3 && offset < (de + taille) * 3) selection.push([info, offset, len, dur]);
        offset += len;
      }
      if (offset !== g.attributes.position.array.length) throw Error('Ordre des pièces modifié');
      listes.set(obj, selection);
      return obj;
    };
    return a;
  };
  const pose = ({ geometrie }) => { const g = new T.Group(); g.add(new T.Mesh(geometrie)); return g; };
  const ctx = { THREE: T, atelier, P, peinture: s.peinture, maillage: pose, apres: (f) => f() };
  await L.preparer?.();
  const monde = L.construire({ ...ctx, perso: { ...ctx, doux: true, maillagePliant: pose, maillageUni: () => new T.Mesh(), brute: ({ geometrie }) => geometrie } });
  // Conserver les indices des pièces. Les bâtiments groupés en un seul maillage restent séparés ici.
  const v = new T.Vector3(), tr = new T.Triangle();
  for (const o of monde.objets) {
    const q = listes.get(o.fin);
    if (!q?.length) continue;
    const groupe = new Map(), p = o.fin.geometrie.attributes.position.array;
    const m = new T.Matrix4().makeRotationY(o.ry || 0).setPosition(o.x, o.y, o.z);
    for (const [info, i, l, dur] of q) {
      if (!groupe.has(info)) groupe.set(info, { ...info, p, m, boite: new T.Box3(), parties: [] });
      const obj = groupe.get(info);
      obj.parties.push({ i, l, dur });
      for (let j = i; j < i + l; j += 3) obj.boite.expandByPoint(v.fromArray(p, j).applyMatrix4(m));
    }
    for (const q of groupe.values()) (q.nom === 'toitJapon' ? toits : arbres).push(q);
  }
  function triangle(o, k, t) {
    for (const u of [t.a, t.b, t.c]) { u.fromArray(o.p, k).applyMatrix4(o.m); k += 3; }
    return t;
  }
  const rayon = new T.Ray(), hit = new T.Vector3();
  function coupe(a, b) {
    for (const [x, y] of [[a.a,a.b],[a.b,a.c],[a.c,a.a]]) {
      const len = rayon.direction.subVectors(y, x).length();
      if (len < 0.002) continue;
      rayon.origin.copy(x); rayon.direction.normalize();
      if (rayon.intersectTriangle(b.a,b.b,b.c,false,hit)) {
        const d = x.distanceTo(hit);
        if (d > 0.001 && d < len - 0.001) return true;
      }
    }
    return false;
  }
  function croisement(a, b, ligneux) {
    if (!a.boite.intersectsBox(b.boite)) return;
    const t = new T.Triangle(), bx = new T.Box3();
    for (const part of a.parties) {
      if (ligneux !== part.dur) continue;
      for (let i = part.i; i < part.i + part.l; i += 9) {
        triangle(a, i, tr);
        if (!b.boite.intersectsTriangle(tr)) continue;
        bx.setFromPoints([tr.a, tr.b, tr.c]);
        for (const q of b.parties) {
          if (b.nom !== 'toitJapon' && !q.dur) continue;
          for (let j = q.i; j < q.i + q.l; j += 9) {
            triangle(b, j, t);
            if (bx.intersectsTriangle(t) && (coupe(tr, t) || coupe(t, tr))) return hit.toArray().map(x => +x.toFixed(3));
          }
        }
      }
    }
  }
  const id = a => a.nom + '@' + a.ligne;
  const classer = (type, a, b, xyz) => { if (xyz) alertes.push({ type, a: id(a), b: id(b), xyz }); };
  arbres.sort((a,b) => a.boite.min.x - b.boite.min.x);
  if (vent) {
    for (const [dx, dz] of [[vent, 0], [-vent, 0], [0, vent], [0, -vent]]) for (const a of arbres) {
      const d = new T.Matrix4().makeTranslation(dx, 0, dz), b = { ...a, m: d.multiply(a.m), boite: a.boite.clone().translate(new T.Vector3(dx, 0, dz)) };
      for (const t of toits) classer('vent-toit', a, t, croisement(b, t, true) || croisement(b, t, false));
    }
    return { lieu, palier, arbres: arbres.length, toits: toits.length, alertes };
  }
  for (let i = 0; i < arbres.length; i++) {
    const a = arbres[i];
    for (const b of toits) {
      const bois = croisement(a,b,true);
      classer(bois ? 'bois-toit' : 'autre-toit', a,b,bois || croisement(a,b,false));
    }
    if (!a.parties.some(q => q.dur)) continue;
    for (let k = i + 1; k < arbres.length && arbres[k].boite.min.x <= a.boite.max.x; k++) {
      const b = arbres[k];
      classer('bois-bois', a,b,croisement(a,b,true));
    }
  }
  return { lieu, palier, arbres: arbres.length, toits: toits.length, alertes };
}
