// ================================================================
//  Les versions légères du décor, du sol et des personnages (V4.1, 2026-12-28). Mesuré sur le téléphone le plus modeste du propriétaire : c'est le nombre de triangles qui le
//  freine, et les plus nombreux sont ceux qu'on distingue le moins, les forêts et les maisons au-delà de 40 m. Ici, chaque morceau reçoit des versions de plus en plus
//  simples, chacune avec son écart (en mètres) à la vraie forme ; le jeu dessine la plus simple dont l'écart reste plus petit qu'un pixel ou deux (niveaux.js).
//  Une version n'est qu'une autre liste de triangles sur les mêmes sommets : presque pas de mémoire en plus. Les formes d'origine ne changent pas.
//  Fait par les ouvriers du chantier (chantier-ouvrier.js) APRÈS avoir livré le lieu : l'ouverture n'attend pas. Style doux seulement. Une forme répétée ne se simplifie qu'une fois (Formes).
//  Le simplificateur : meshoptimizer 1.3.0 (meshopt_simplifier.js, tel quel ; Arseny Kapoulkine, licence MIT), qui ne se charge que dans l'ouvrier.
// ================================================================
import { MeshoptSimplifier as S } from './meshopt_simplifier.js';

/**
 * Par sorte de morceau : les écarts permis (m), ce que pèse un changement (de normale, de couleur, de matière : 1 = une différence de 1 sur un mètre compte comme un écart
 * d'un mètre), et si le bord doit rester en place (le sol : ses carreaux se touchent, pas de fente entre eux). Une version n'est gardée que si elle enlève au moins le tiers
 * de la précédente. (fermee, ouverte : voir piecesDe)
 */
const SORTES = {
  // (peints : ses lignes de couleur restent en place, voir versions)
  decor: { ecarts: [0.03, 0.08, 0.2, 0.5], normale: 0.25, couleur: 0.6, matiere: 0.4, peints: true, simple: 44, options: ['ErrorAbsolute', 'Permissive'] },
  // (les forêts : des cimes d'une seule peau, rien à y prendre avant 20 cm ; leur couleur varie d'une feuille à l'autre, de loin cela ne se voit plus)
  // (vu : le lointain est flou et dans la brume, un écart de trois pixels y compte pour deux)
  foret: { ecarts: [0.3, 0.7, 1.6], normale: 0.06, couleur: 0.15, matiere: 0.4, fermee: 1.7, ouverte: 5, vu: 0.65, options: ['ErrorAbsolute', 'Permissive'] },
  sol: { ecarts: [0.015, 0.05, 0.15, 0.5], normale: 0.25, couleur: 0.5, matiere: 0.6, options: ['ErrorAbsolute', 'LockBorder'] },
  vivant: { ecarts: [0.006, 0.016, 0.04], normale: 0.03, couleur: 0.12, matiere: 0, peints: true, options: ['ErrorAbsolute', 'Permissive'] },
};
const GAIN = 0.67, MINIMUM = 300 * 3;
/** Un barreau de façade rentre dans son panneau, qui le montre peint, quand son pas ne fait plus que 4 pixels environ (styles.js, MOTIF_GLSL) : ses triangles ne servent plus. (2 : une
 *  version sert dès que son écart fait deux pixels, au plus ; niveaux.js) */
const PAS_BARREAU = 2, PEINT = 0.06;

const sorteDe = (g) => (g.attributes.skinIndex ? 'vivant' : g.attributes.saison ? 'decor' : g.attributes.motif ? 'sol' : null);
/** Un carreau de forêt : plus de six triangles sur dix sont des feuillages (l'attribut saison : modeles3d.js, SORTES). */
function enForet(g, I, de, n) {
  const s = g.attributes.saison;
  let f = 0, t = 0;
  for (let i = de; i < de + n; i += 21) { const k = Math.round(s.getX(I[i])) % 20; t++; if ((k >= 1 && k <= 4) || k === 11 || k === 12) f++; }
  return f > 0.6 * t;
}
/** Un attribut, rangé seul ou avec d'autres : [ses nombres, le pas, le départ, par combien les multiplier]. */
function lecteur(a) {
  if (!a) return null;
  const t = a.isInterleavedBufferAttribute ? a.data.array : a.array, k = !a.normalized ? 1 : t instanceof Int8Array ? 1 / 127 : t instanceof Uint8Array ? 1 / 255 : t instanceof Int16Array ? 1 / 32767 : t instanceof Uint16Array ? 1 / 65535 : 1;
  return a.isInterleavedBufferAttribute ? [t, a.data.stride, a.offset, k] : [t, a.itemSize, 0, k];
}

/**
 * Les pièces d'un morceau (une vitre, un œil, une cime : tout ce qui se tient d'un seul bloc), et de combien chacune peut bouger. Le simplificateur ne connaît que la forme :
 * une vitre de 5 cm posée sur son mur s'y enfonçait dès qu'on lui permettait 5 cm d'écart, les yeux des passants dans leur visage, une orange dans son arbre. Une pièce fermée ne
 * bouge donc jamais de plus d'un tiers de son épaisseur (deux fois son volume sur sa surface), une pièce ouverte d'un huitième de sa longueur (plus dans une forêt, SORTES) ; sous un demi-écart de long, on ne la
 * voit plus, elle s'en va. I : les triangles (numéros de sommets) ; remap : le premier sommet à la même place. Renvoie { piece : par triangle, son numéro ; bouge, long : par pièce }.
 */
function piecesDe(I, P, remap, { fermee: dure = 3, ouverte: souple = 8, simple = 0 }, tenus) {
  const parent = new Int32Array(remap.length).fill(-1), nb = I.length / 3;
  const racine = (v) => { while (parent[v] >= 0) { if (parent[parent[v]] >= 0) parent[v] = parent[parent[v]]; v = parent[v]; } return v; };
  const unir = (a, b) => { a = racine(a); b = racine(b); if (a !== b) { if (parent[a] > parent[b]) [a, b] = [b, a]; parent[a] += parent[b]; parent[b] = a; } };
  for (let i = 0; i < I.length; i += 3) { const a = remap[I[i]]; unir(a, remap[I[i + 1]]); unir(a, remap[I[i + 2]]); }
  const numero = new Int32Array(remap.length).fill(-1), piece = new Uint32Array(nb);
  let np = 0;
  for (let t = 0; t < nb; t++) { const r = racine(remap[I[t * 3]]); if (numero[r] < 0) numero[r] = np++; piece[t] = numero[r]; }
  // (volume et surface, comptés depuis le premier coin de la pièce ; vx, vy, vz : la somme de ses faces, nulle si elle est fermée)
  const M = new Float64Array(np * 8), B = new Float32Array(np * 6), vu = new Uint8Array(np);
  for (let t = 0; t < nb; t++) {
    const q = piece[t], m = q * 8, b = q * 6, a = I[t * 3] * 3, u = I[t * 3 + 1] * 3, v = I[t * 3 + 2] * 3;
    if (!vu[q]) { vu[q] = 1; for (let c = 0; c < 3; c++) { M[m + 5 + c] = P[a + c]; B[b + c] = Infinity; B[b + 3 + c] = -Infinity; } }
    const ax = P[a] - M[m + 5], ay = P[a + 1] - M[m + 6], az = P[a + 2] - M[m + 7], ux = P[u] - P[a], uy = P[u + 1] - P[a + 1], uz = P[u + 2] - P[a + 2], wx = P[v] - P[a], wy = P[v + 1] - P[a + 1], wz = P[v + 2] - P[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    M[m] += (nx * ax + ny * ay + nz * az) / 6; M[m + 1] += Math.sqrt(nx * nx + ny * ny + nz * nz) / 2; M[m + 2] += nx / 2; M[m + 3] += ny / 2; M[m + 4] += nz / 2;
    for (const k of [a, u, v]) for (let c = 0; c < 3; c++) { const x = P[k + c]; if (x < B[b + c]) B[b + c] = x; if (x > B[b + 3 + c]) B[b + 3 + c] = x; }
  }
  // (une pierre, une planche : déjà presque rien ; y prendre un coin la tordait, et un escalier de pierres se striait. Elle reste, ou elle s'en va, trop petite)
  const faces = new Uint32Array(np);
  for (let t = 0; t < nb; t++) faces[piece[t]]++;
  const bouge = new Float32Array(np), long = new Float32Array(np);
  for (let q = 0; q < np; q++) {
    const m = q * 8, b = q * 6, A = M[m + 1] || 1e-9, fermee = Math.hypot(M[m + 2], M[m + 3], M[m + 4]) < 0.02 * A;
    long[q] = Math.hypot(B[b + 3] - B[b], B[b + 4] - B[b + 1], B[b + 5] - B[b + 2]);
    bouge[q] = faces[q] <= simple ? 0 : fermee ? (2 * Math.abs(M[m])) / A / dure : long[q] / souple;
  }
  // (une pièce peinte, des croisillons sur leurs vitres : les traits fins peuvent s'en aller, pas les vitres)
  if (tenus) for (let i = 0; i < I.length; i++) if (tenus[I[i]] & 2) { const q = piece[(i / 3) | 0]; if (bouge[q] > PEINT) bouge[q] = PEINT; }
  return { piece, bouge, long };
}

/**
 * Range des triangles pour la puce : elle garde en mémoire les derniers sommets calculés (une quinzaine), et un sommet partagé par six triangles éloignés dans la liste se calcule
 * six fois. On tourne autour d'un sommet, puis d'un voisin encore en mémoire. Les mêmes triangles, dans un autre ordre. (Sander, Nehab, Barczak, « Fast Triangle Reordering for
 * Vertex Locality and Reduced Overdraw », 2007.) I : les triangles ; nb : combien de sommets.
 */
export function serrer(I, nb, memoire = 14) {
  const n = I.length, reste = new Uint32Array(nb), debut = new Uint32Array(nb + 1), quand = new Int32Array(nb), sortie = new Uint32Array(n);
  for (let i = 0; i < n; i++) reste[I[i]]++;
  for (let v = 0; v < nb; v++) debut[v + 1] = debut[v] + reste[v];
  const libre = debut.slice(0, nb), autour = new Uint32Array(n), pris = new Uint8Array(n / 3), pile = new Uint32Array(n);
  for (let i = 0; i < n; i++) autour[libre[I[i]]++] = (i / 3) | 0;
  let k = 0, haut = 0, temps = memoire + 1, curseur = 0, f = n ? I[0] : -1;
  while (f >= 0) {
    const bas = k;
    for (let j = debut[f]; j < debut[f + 1]; j++) {
      const q = autour[j];
      if (pris[q]) continue;
      pris[q] = 1;
      for (let i = q * 3; i < q * 3 + 3; i++) { const v = I[i]; sortie[k++] = v; pile[haut++] = v; reste[v]--; if (temps - quand[v] > memoire) quand[v] = temps++; }
    }
    // (le prochain : un voisin qui sera encore en mémoire quand on aura fait le tour de ses triangles, le plus ancien d'abord ; sinon le dernier vu qui en a encore, sinon le premier de la liste)
    let m = -1;
    f = -1;
    for (let i = bas; i < k; i++) { const v = sortie[i]; if (!reste[v]) continue; const age = temps - quand[v], p = age + 2 * reste[v] <= memoire ? age : 0; if (p > m) { m = p; f = v; } }
    while (f < 0 && haut) { const v = pile[--haut]; if (reste[v]) f = v; }
    while (f < 0 && curseur < nb) { if (reste[curseur]) f = curseur; else curseur++; }
  }
  return sortie;
}

/**
 * Les formes déjà simplifiées (2026-12-30). Une forêt répète les mêmes cimes, les habitants les mêmes mains : à Tsubosaka, 657 000 triangles d'arbres n'en font que 81 000 de différents.
 * Une forme se simplifie une fois, ses copies reprennent sa liste. Deux pièces ont la même forme quand leurs triangles relient leurs sommets dans le même ordre, et que, sur
 * TEMOINS sommets au plus, les distances au premier (tournée, retournée, peu importe) et les couleurs tiennent à TOLERANCE près. COPIEE : au moins combien de triangles ;
 * plus petite, elle va plus vite avec les autres, en paquet.
 */
const TEMOINS = 48, TOLERANCE = 0.06, COPIEE = 24;
class Formes {
  constructor() { this.connues = new Map(); this.rang = new Uint32Array(4096); }
  /** La forme de la pièce de triangles T (numéros de sommets), telle qu'on l'a déjà vue, ou une nouvelle. Renvoie { forme, V } ; V : ses sommets, dans l'ordre. */
  trouver(T, pos, att, large, tenus, permis, teinte) {
    if (this.rang.length < pos.length / 3) this.rang = new Uint32Array(pos.length / 3);
    const { rang } = this, L = new Uint32Array(T.length), tous = new Uint32Array(T.length);
    let nu = 0;
    for (let i = 0; i < T.length; i++) if (!rang[T[i]]) { rang[T[i]] = 1; tous[nu++] = T[i]; }
    const V = tous.slice(0, nu).sort();
    for (let i = 0; i < nu; i++) rang[V[i]] = i;
    let h = nu;
    for (let i = 0; i < T.length; i++) { L[i] = rang[T[i]]; h = Math.imul(h ^ L[i], 0x9e3779b1); h ^= h >>> 15; }
    for (let i = 0; i < nu; i++) rang[V[i]] = 0;
    if (tenus) for (let i = 0; i < nu; i++) if (tenus[V[i]]) { h = Math.imul(h ^ (i * 4 + tenus[V[i]]), 0x85ebca6b); h ^= h >>> 13; }
    const saut = Math.max(1, Math.floor(nu / TEMOINS)), a = V[0] * 3, c = V[0] * large + 3, signe = [permis];
    for (let i = saut; i < nu; i += saut) {
      const b = V[i] * 3, d = V[i] * large + 3;
      signe.push(Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]));
      if (teinte) signe.push(att[d] - att[c], att[d + 1] - att[c + 1], att[d + 2] - att[c + 2], att[d + 3] - att[c + 3]);
    }
    const pas = teinte ? 5 : 1;
    let grand = 0;
    for (let i = 1; i < signe.length; i += pas) grand = Math.max(grand, signe[i]);
    const pareille = (f) => {
      if (f.L.length !== L.length || f.signe[0] !== permis || Math.abs(f.grand - grand) > 0.15 * f.grand) return false;
      for (let i = 1; i < signe.length; i += pas) {
        // (la même forme un peu plus grande ou plus petite : ses distances, ramenées à la même taille)
        if (Math.abs(signe[i] / grand - f.signe[i] / f.grand) > TOLERANCE) return false;
        for (let k = 1; k < pas; k++) if (Math.abs(signe[i + k] - f.signe[i + k]) > TOLERANCE) return false;
      }
      for (let i = 0; i < L.length; i++) if (f.L[i] !== L[i]) return false;
      return true;
    };
    let liste = this.connues.get(h);
    if (!liste) this.connues.set(h, liste = []);
    let forme = liste.find(pareille);
    if (!forme) liste.push(forme = { L, signe, grand, suite: [] }); // (suite : ses versions, une par écart ; null : elle a donné tout ce qu'elle pouvait)
    return { forme, V };
  }
  /** Des sommets, en numéros de la forme : leur rang dans V. */
  numeros(T, V) {
    for (let i = 0; i < V.length; i++) this.rang[V[i]] = i;
    const L = T.map((v) => this.rang[v]);
    for (let i = 0; i < V.length; i++) this.rang[V[i]] = 0;
    return L;
  }
}

/** Les versions légères d'un morceau : [[écart, ses triangles (Uint32Array)], …], de la plus fidèle à la plus simple. I : ses triangles ; [de, n] : ceux d'où l'on part. */
function versions(g, sorte, I, de, n, table, formes) {
  const { ecarts, normale, couleur, matiere, peints, options } = SORTES[sorte], A = g.attributes, P = lecteur(A.position), N = lecteur(A.normal), C = lecteur(A.color), M = lecteur(A.matiere || A.motif), B = lecteur(A.motifN), K = lecteur(A.motifC);
  // les sommets de ce morceau seulement, renumérotés
  const local = new Uint32Array(n), global = [];
  for (let i = 0; i < n; i++) { const v = I[de + i]; let q = table[v]; if (!q) { global.push(v); q = table[v] = global.length; } local[i] = q - 1; }
  const nb = global.length, pos = new Float32Array(nb * 3), large = 7, att = new Float32Array(nb * large);
  for (let i = 0; i < nb; i++) {
    const v = global[i];
    table[v] = 0;
    for (let c = 0; c < 3; c++) {
      pos[i * 3 + c] = P[0][v * P[1] + P[2] + c];
      att[i * large + c] = N[0][v * N[1] + N[2] + c] * N[3];
      // (la couleur comme l'œil la voit : à peu près la racine de la lumière)
      att[i * large + 3 + c] = Math.sqrt(Math.max(0, C[0][v * C[1] + C[2] + c] * C[3]));
    }
    if (M) att[i * large + 6] = M[0][v * M[1] + M[2]] * M[3];
  }
  // (le panneau d'une façade à barreaux : chacun de ses coins dit où en est le dessin peint, on n'y touche pas)
  const tenus = B || peints ? new Uint8Array(nb) : null, places = sorte === 'sol' ? null : S.generatePositionRemap(pos, 3);
  if (B) for (let i = 0; i < nb; i++) if (B[0][global[i] * B[1] + 3] < 0) tenus[i] = 1;
  // (là où deux couleurs se touchent, la ligne reste où elle est : 2, « à protéger ». Une vitre claire peinte à plat entre ses croisillons sombres se refermait sans que la forme
  //  bouge d'un millimètre, et la fenêtre devenait un panneau noir)
  if (peints) for (let i = 0; i < nb; i++) {
    const j = places[i], a = i * large + 3, b = j * large + 3;
    if (j !== i && (Math.abs(att[a] - att[b]) + Math.abs(att[a + 1] - att[b + 1]) + Math.abs(att[a + 2] - att[b + 2]) > 0.12 || Math.abs(att[a + 3] - att[b + 3]) > 0.5)) { tenus[i] |= 2; tenus[j] |= 2; }
  }
  const poids = [normale, normale, normale, couleur, couleur, couleur, matiere], sortie = [];
  // (le simplificateur recopie tous les sommets qu'on lui donne : une petite pièce n'apporte que les siens)
  const seul = new Uint32Array(nb);
  const simplifier = (t, e) => {
    if (!t.length || t.length > nb) return t.length ? S.simplifyWithAttributes(t, pos, 3, att, large, poids, tenus, 0, e, options)[0] : t;
    const L = new Uint32Array(t.length), V = new Uint32Array(t.length);
    let m = 0;
    for (let i = 0; i < t.length; i++) { const v = t[i]; if (!seul[v]) { V[m] = v; seul[v] = ++m; } L[i] = seul[v] - 1; }
    const p = new Float32Array(m * 3), a = new Float32Array(m * large), k = tenus && new Uint8Array(m);
    for (let i = 0; i < m; i++) { const v = V[i]; seul[v] = 0; p.set(pos.subarray(v * 3, v * 3 + 3), i * 3); a.set(att.subarray(v * large, (v + 1) * large), i * large); if (k) k[i] = tenus[v]; }
    return S.simplifyWithAttributes(L, p, 3, a, large, poids, k, 0, e, options)[0].map((i) => V[i]);
  };
  const barreau = (i) => { const v = global[i]; return B[0][v * B[1] + 3] > 0 ? K[0][v * K[1] + 3] / 100 : Infinity; };
  // (le sol est d'un seul tenant : tout d'un bloc)
  const Q = sorte === 'sol' ? null : piecesDe(local, pos, places, SORTES[sorte], tenus);
  // des paquets de pièces qui permettent autant ; fait : elles ont donné tout ce qu'elles pouvaient
  let encours, garde = n;
  if (Q) {
    const rangs = new Map(), copies = new Map(), nb3 = n / 3;
    // (les pièces assez grandes, chacune avec la forme qu'elle répète ; une façade à barreaux perd les siens un par un, elle reste en paquets)
    if (!B) {
      const combien = new Uint32Array(Q.bouge.length);
      for (let t = 0; t < nb3; t++) combien[Q.piece[t]]++;
      for (let t = 0; t < nb3; t++) {
        const q = Q.piece[t];
        if (combien[q] < COPIEE || Math.min(Q.bouge[q], ecarts.at(-1)) < ecarts[0] / 3) continue;
        let T = copies.get(q);
        if (!T) { copies.set(q, T = new Uint32Array(combien[q] * 3)); combien[q] = COPIEE; T.k = 0; }
        T[T.k++] = local[t * 3]; T[T.k++] = local[t * 3 + 1]; T[T.k++] = local[t * 3 + 2];
      }
    }
    for (let t = 0; t < nb3; t++) {
      if (copies.has(Q.piece[t])) continue;
      const q = Q.piece[t], permis = Q.bouge[q], long = Q.long[q], pas = B ? Math.min(barreau(local[t * 3]), barreau(local[t * 3 + 1]), barreau(local[t * 3 + 2])) : Infinity;
      const r = [Math.floor(Math.log2(Math.max(permis, 1e-4)) * 2), Math.ceil(Math.log2(Math.max(long, 1e-3)) * 2), pas === Infinity ? 0 : Math.round(pas * 100)], cle = r.join();
      if (!rangs.has(cle)) rangs.set(cle, { permis: 2 ** (r[0] / 2), long: 2 ** (r[1] / 2), pas: r[2] ? r[2] / 100 : Infinity, t: [] });
      rangs.get(cle).t.push(local[t * 3], local[t * 3 + 1], local[t * 3 + 2]);
    }
    encours = [...rangs.values()].map((r) => ({ ...r, t: new Uint32Array(r.t) }));
    for (const [q, T] of copies) {
      const permis = 2 ** (Math.floor(Math.log2(Math.max(Q.bouge[q], 1e-4)) * 2) / 2), long = 2 ** (Math.ceil(Math.log2(Math.max(Q.long[q], 1e-3)) * 2) / 2);
      encours.push({ permis, long, pas: Infinity, t: T, ...formes.trouver(T, pos, att, large, tenus, permis, sorte !== 'foret') });
    }
  } else encours = [{ permis: Infinity, long: Infinity, pas: Infinity, t: local }];
  for (const [rang, e] of ecarts.entries()) {
    const suite = [];
    for (const r of encours) {
      if (r.long < e / 2 || r.pas < e * PAS_BARREAU) continue; // (on ne la voit plus)
      if (r.fait || (!r.forme && r.t.length < 180)) { suite.push(r); continue; }
      const permis = Math.min(e, r.permis);
      if (permis < ecarts[0] / 3) { suite.push({ ...r, fait: true }); continue; }
      let t;
      if (r.forme) {
        const { L, suite: faites } = r.forme, { V } = r;
        if (!faites[rang]) faites[rang] = formes.numeros(simplifier(r.t, permis), V);
        t = faites[rang].map((i) => V[i]);
      } else t = simplifier(r.t, permis);
      suite.push({ ...r, t, fait: r.permis <= e });
    }
    encours = suite;
    let total = 0;
    for (const r of encours) total += r.t.length;
    if (total > garde * GAIN) continue;
    garde = total;
    let T = new Uint32Array(total), k = 0;
    for (const r of encours) { T.set(r.t, k); k += r.t.length; }
    T = serrer(T, nb);
    for (let i = 0; i < total; i++) T[i] = global[T[i]];
    sortie.push([e * (SORTES[sorte].vu || 1), T]);
    if (!total) break;
  }
  return sortie;
}

/** La caméra, derrière le voyageur (m ; balade.js). */
const RECUL = 6.4;
/** Le simplificateur est prêt (il se compile). */
export const pret = S.ready;

/**
 * Ce qu'un ouvrier a dessiné, en versions légères, par petits paquets : un générateur, qui en rend un toutes les duree millisecondes. pieces : [[son numéro, sa géométrie], …]
 * (chantier.js, le registre) ; sortes : lesquelles (SORTES) ; depart : d'où l'on regarde en arrivant, { x, z, cap } : les habitants d'abord, puis ce qu'on a devant soi. Un paquet :
 * { plan : [[numéro, court (des indices sur 16 bits), le carreau, [[écart, départ, combien], …]], …], tampon }.
 */
export function* alleger(pieces, sortes, depart = null, duree = 120) {
  const taches = [], vues = new Set(), formes = Object.fromEntries(sortes.map((k) => [k, new Formes()]));
  // de combien il faut tourner la tête pour voir ce carreau (rad ; 0 : il est devant)
  const decote = (g, [bx, , bz, r]) => {
    if (!depart) return 0;
    const [px, pz, ry] = g.userData.pose || [0, 0, 0], s = Math.sin(ry), c = Math.cos(ry);
    const x = px + bx * c + bz * s - depart.x + Math.sin(depart.cap) * RECUL, z = pz - bx * s + bz * c - depart.z + Math.cos(depart.cap) * RECUL, d = Math.hypot(x, z);
    return d <= r ? 0 : Math.max(0, Math.acos((x * Math.sin(depart.cap) + z * Math.cos(depart.cap)) / d) - Math.asin(r / d));
  };
  for (const [cle, g] of pieces) {
    const I = g.index?.array, sorte = sorteDe(g);
    if (!sorte || !I || vues.has(g)) continue;
    vues.add(g);
    const { carreaux, paliers } = g.userData;
    (carreaux || [{ de: 0, n: I.length, paliers }]).forEach((c, i) => {
      const [a, n] = c.paliers ? c.paliers.loin : [0, c.n], de = c.de + a;
      if (n < MINIMUM) return;
      const s = sorte === 'decor' && enForet(g, I, de, n) ? 'foret' : sorte, q = g.boundingSphere;
      if (sortes.includes(s)) taches.push({ s, rang: s === 'vivant' ? -1 : c.boule || q ? decote(g, c.boule || [...q.center, q.radius]) : 0, cle, g, i, de, n });
    });
  }
  taches.sort((a, b) => a.rang - b.rang);
  let table = new Uint32Array(0), plan = [], blocs = [], taille = 0, debut = performance.now();
  const emballer = () => {
    const tampon = new ArrayBuffer(taille), tout = new Uint8Array(tampon), lot = { plan, tampon };
    for (const [t, ou] of blocs) tout.set(new Uint8Array(t.buffer, t.byteOffset, t.byteLength), ou);
    plan = []; blocs = []; taille = 0;
    return lot;
  };
  for (const { s, cle, g, i, de, n } of taches) {
    if (performance.now() - debut > duree) { yield emballer(); debut = performance.now(); }
    const I = g.index.array, court = I instanceof Uint16Array, nb = g.attributes.position.count;
    if (table.length < nb) table = new Uint32Array(nb);
    const liste = versions(g, s, I, de, n, table, formes[s]).map(([e, t]) => {
      const q = court ? new Uint16Array(t) : t, depart = taille;
      blocs.push([q, taille]); taille += (q.byteLength + 3) & ~3;
      return [e, depart, q.length];
    });
    if (liste.length) plan.push([cle, court, i, liste]);
  }
  yield emballer();
}
