// ================================================================
//  Les sculptures, faites dans Blender (2026-12-26), à la demande du propriétaire : « éviter à tout prix les constructions par blocs […] ce qui donne un
//  assemblage de formes géométriques plutôt qu'une vraie structure organique ». Chacune est un fichier de sculptures/, fabriqué par outils/balade/blender/ :
//  des peaux fermées, d'un seul tenant, avec l'ombre de leurs creux et leur teinte, sommet par sommet. Un lieu les demande dans preparer(), que le jeu et ses
//  ouvriers attendent avant construire(), dans le style doux seulement : les visiteurs du style à l'encre n'en chargent rien.
// ================================================================

/** Lit un fichier de sculptures/ : { nom: { sommets, index, creux, ton } }. Les octets, pièce après pièce : les numéros des sommets (la distance au plus grand déjà vu), puis x, y, z
 *  (l'écart au sommet d'avant, en `pas`), l'ombre des creux (200 : aucune) et la teinte (de la première couleur, 0, à la seconde, 255). */
export function lireSculpture({ pas, parts, octets }) {
  const brut = atob(octets), b = new Uint8Array(brut.length), formes = {};
  for (let i = 0; i < b.length; i++) b[i] = brut.charCodeAt(i);
  let o = 0;
  const suite = (n) => { const t = new Uint16Array(n); for (let i = 0; i < n; i++) t[i] = b[o + i] | (b[o + n + i] << 8); o += 2 * n; return t; };
  for (const [nom, n, triangles] of parts) {
    const codes = suite(3 * triangles), index = new Uint16Array(3 * triangles), sommets = new Float32Array(3 * n);
    for (let i = 0, haut = 0; i < index.length; i++) { index[i] = haut - codes[i]; if (!codes[i]) haut++; }
    for (let axe = 0; axe < 3; axe++) for (let i = 0, v = 0, t = suite(n); i < n; i++) { v += t[i] & 1 ? -((t[i] + 1) >> 1) : t[i] >> 1; sommets[3 * i + axe] = v * pas; }
    formes[nom] = { sommets, index, creux: b.subarray(o, o + n), ton: b.subarray(o + n, o + 2 * n) };
    o += 2 * n;
  }
  return formes;
}

/** Pose une pièce d'une forme dans un atelier : c1, c2, ses deux couleurs ; o : où (comme atelier.piece) ; o.selon(x, y, z) → [c1, c2, t] : la couleur d'après la place (le pelage du daim). */
export function poserSculpture(THREE, a, { sommets, index, creux, ton }, c1, c2, o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(sommets, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return a.piece(g, c1, { nuance: 0, fil: false, ...o, parSommet: (x, y, z, n) => { const i = index[n]; return o?.selon ? [...o.selon(x, y, z), creux[i] / 200] : [c1, c2, ton[i] / 255, creux[i] / 200]; } });
}
