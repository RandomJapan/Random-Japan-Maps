// ================================================================
//  Les fontaines de la balade, dans le style doux (2026-12-31), à la demande du propriétaire : « Modélise en 3D toutes les fontaines et remplace-les ».
//  Les bassins, les dragons, les lions, les louches et les becs de bambou sont sculptés dans Blender, chacun d'un seul tenant (outils/balade/blender/fontaines.py ;
//  sculptures/fontaines.js, la louche et le bec, et un fichier par lieu, sculptures/fontaine-<lieu>.js). Ce fichier-ci les pose et remplit les bassins : une eau qui
//  se voit sous le bord, un filet qui coule, des ronds là où il tombe. Toute l'eau des fontaines d'un lieu tient dans une seule forme à dessiner (lieu.fontaines ;
//  creerEauFontaines, balade.js).
//  Le style à l'encre des visiteurs n'en voit rien : ses fontaines, dans le code de chaque lieu, ne changent pas ; un raté du réseau non plus.
//  Aucune forme de three.js n'est importée ici : THREE est donné par le lieu (la page, un ouvrier, Node).
// ================================================================
import { lireSculpture, poserSculpture } from './sculptures.js';

const TOUR = 2 * Math.PI, BAMBOU = '#d9c08a', BAMBOU_F = '#8f6c3c', VERT = '#9db65c', VERT_F = '#718a3c';
// (la lumière glisse d'un triangle à l'autre : une pierre polie, pas des facettes)
const LISSE = { arrondi: 0.001, volume: [0, 0, 0, 1e6] };

/** Les formes d'un lieu, une fois leurs fichiers arrivés (preparer) : une fonction, appelée une fois par construire(). */
export async function puiser(...fichiers) {
  const F = Object.assign({}, ...(await Promise.all(fichiers)).map((m) => lireSculpture(m.default)));
  return (THREE) => fontaines(THREE, F);
}

function fontaines(THREE, F) {
  // (genre : 0, l'eau d'un bassin ; 1, un filet qui tombe ; 2, les ronds là où il tombe)
  const pos = [], uv = [], genre = [], idx = [];
  const point = (p, u, v, g) => { pos.push(p[0], p[1], p[2]); uv.push(u, v); genre.push(g); return genre.length - 1; };
  return {
    /** Une fontaine, à sa place : tout ce qui suit est dans son repère (le devant vers +z, en mètres ; y = 0, le sol). */
    ici(x0, y0, z0, ry = 0, s = 1) {
      const c = Math.cos(ry), t = Math.sin(ry), P = (x, y, z) => [x0 + s * (x * c + z * t), y0 + s * y, z0 + s * (z * c - x * t)];
      const f = {
        P,
        /** Une forme sculptée, de près et de loin ; c1, c2 : ses deux couleurs ; o : { x, y, z, ry, s } dans le repère de la fontaine. */
        poser(a, nom, c1, c2, { x = 0, y = 0, z = 0, ry: r = 0, s: k = 1, ...reste } = {}) {
          if (a.muet) return f;
          const [px, py, pz] = P(x, y, z), o = { ...LISSE, x: px, y: py, z: pz, ry: ry + r, s: s * k, ...reste };
          a.niveau(3, () => poserSculpture(THREE, a, F[nom], c1, c2, o)).niveau(4, () => poserSculpture(THREE, a, F['loin_' + nom], c1, c2, o));
          return f;
        },
        /** Les louches (柄杓) couchées sur deux bambous, d'un bord à l'autre (de x0 - l à x0 + l) ; y : le dessus du bord ; z : les deux bambous ; L : [x, un peu de travers]. */
        louches(a, y, l, [z1, z2], L, x0 = 0, r = 0.016) {
          for (const z of [z1, z2]) a.baton(P(x0 - l, y + r - 0.004, z), P(x0 + l, y + r - 0.004, z), r * s, VERT, 6, { trait: false });
          for (const [x, travers] of L) f.poser(a, 'louche', BAMBOU, BAMBOU_F, { x, y: y + 2 * r + 0.002, z: z1 - 0.075, ry: travers });
          return f;
        },
        /** Le bec de bambou (筧) : son pied en (x, z), tourné vers r, sa taille k ; le filet qui en tombe jusqu'à l'eau (niveau), et ses ronds. */
        bec(a, x, z, r, k, niveau, { y = 0, rond = 0.17 } = {}) {
          f.poser(a, 'bec', VERT, VERT_F, { x, y, z, ry: r, s: k });
          const Q = (d, h) => [x + Math.sin(r) * d * k, y + h * k, z + Math.cos(r) * d * k], fin = Q(0.668, 0);
          return f.filet([Q(0.55, 0.905), Q(0.605, 0.885), Q(0.642, 0.80), [fin[0], (y + 0.62 * k + niveau) / 2 + 0.02, fin[2]], [fin[0], niveau, fin[2]]], 0.020 * k, 0.014 * k, rond);
        },
        /** L'eau d'un bassin : un rond allongé (n = 2) ou presque un rectangle (n = 8), de demi-côtés l et p, un peu plus grand que le creux (son bord est dans la pierre). */
        eau(y, l, p, n = 2, x = 0, z = 0) {
          const N = 28, rangs = [[0.55, 0.55], [0.86, 0.86], [1, 1]], m = point(P(x, y, z), 0, 0, 0), anneaux = [];
          for (const [k, bord] of rangs) anneaux.push(Array.from({ length: N }, (_, i) => {
            const a = (i / N) * TOUR, u = Math.cos(a), v = Math.sin(a), d = k * Math.pow(Math.pow(Math.abs(u), n) + Math.pow(Math.abs(v), n), -1 / n);
            return point(P(x + u * d * l, y, z + v * d * p), bord, 0, 0);
          }));
          for (let i = 0; i < N; i++) {
            const j = (i + 1) % N;
            idx.push(m, anneaux[0][j], anneaux[0][i]);
            for (let k = 0; k < 2; k++) { const [A, B] = [anneaux[k], anneaux[k + 1]]; idx.push(A[i], A[j], B[i], A[j], B[j], B[i]); }
          }
          return f;
        },
        /** Un filet d'eau le long de pts, de rayon r0 à r1 ; rond : les ronds qu'il fait en tombant (leur rayon ; 0 : aucun). */
        filet(pts, r0, r1 = r0 * 0.7, rond = 0.17) {
          const C = 6, courbe = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...P(...q)))), n = 9, L = courbe.getLength(), rangs = [];
          for (let i = 0; i <= n; i++) {
            const q = courbe.getPoint(i / n), T = courbe.getTangent(i / n), A = new THREE.Vector3(1, 0, 0.3).addScaledVector(T, -(T.x + 0.3 * T.z)).normalize(), B = new THREE.Vector3().crossVectors(T, A), r = s * (r0 + (r1 - r0) * (i / n));
            rangs.push(Array.from({ length: C + 1 }, (_, k) => { const a = (k / C) * TOUR, u = Math.cos(a) * r, v = Math.sin(a) * r; return point([q.x + A.x * u + B.x * v, q.y + A.y * u + B.y * v, q.z + A.z * u + B.z * v], (i / n) * L, k / C, 1); }));
          }
          const [bx, by, bz] = pts[pts.length - 1];
          if (rond) f.ronds(bx, by, bz, rond);
          for (let i = 0; i < n; i++) for (let k = 0; k < C; k++) idx.push(rangs[i][k], rangs[i][k + 1], rangs[i + 1][k], rangs[i][k + 1], rangs[i + 1][k + 1], rangs[i + 1][k]);
          return f;
        },
        /** Des ronds dans l'eau, qui s'élargissent autour de (x, z), trois millimètres au-dessus d'elle. */
        ronds(x, y, z, r) {
          const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => point(P(x + u * r, y + 0.003, z + v * r), u, v, 2));
          idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
          return f;
        },
      };
      return f;
    },
    /** L'eau de toutes les fontaines du lieu : une seule forme (lieu.fontaines), ou rien. */
    eaux() {
      if (!idx.length) return [];
      const g = new THREE.BufferGeometry();
      for (const [nom, v, n] of [['position', pos, 3], ['uv', uv, 2], ['genre', genre, 1]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(v, n));
      g.setIndex(idx);
      return [g];
    },
  };
}
