// ================================================================
//  Les textures peintes de la balade 3D, dans l'esprit de Pokémon X et Y : des brins d'herbe et des
//  fleurs, les grains du sable, les dalles, les cailloux d'un chemin de terre, les strates de la roche, le
//  fil du bois, les rangs de tuiles… Elles sont dessinées par le code au chargement (aucun fichier), et se
//  répètent sans couture (tout ce qui dépasse d'un bord revient par l'autre).
//  Chaque texel multiplie la couleur de l'objet ou du sol (0,5 vaut ×1 : la même texture sert au vert
//  clair et au vert sombre), ou bien, là où son alpha est à 0, impose sa propre couleur (une fleur dans
//  l'herbe, un coquillage dans le sable). Une seule texture en couches, une couche par matière (MATIERES).
// ================================================================

/** Les matières (le numéro de leur couche). Le sol (aspectSol des lieux) et les objets (matiereDe). */
// (le Pavillon d'or, 2026-10-26 : la feuille d'or, or ; la mousse des jardins de Kyoto, mousse)
// (la fête de la neige d'Iiyama, 2026-11-20 : la neige, neige — le sol du lieu, ses congères, ses sculptures et ses kamakura)
// (le style doux, 2026-12-01 : les feuilles, feuilles — les rosettes de feuilles des arbres et des buissons, que la matière du décor pose
// elle-même sur les feuillages, styles.js ; aucune couleur ne la demande, et le style « encre » ne la dessine pas)
export const MATIERES = { sable: 1, herbe: 2, estran: 3, dalles: 4, terre: 5, roche: 6, route: 7, sousBois: 8, bois: 9, tuiles: 10, pierre: 11, enduit: 12, feuillage: 13, laque: 14, tole: 15, chaume: 16, or: 17, mousse: 18, neige: 19, feuilles: 20, fleurs: 21, ecorce: 22 };
/** La taille d'une répétition de chaque couche, en mètres (la couche 0 ne change rien). */
export const ECHELLES = [1, 1.3, 1.7, 2.6, 3, 2, 3.2, 2.2, 1.8, 1.3, 1, 1.6, 2.2, 1.1, 2, 1, 2.4, 1.09, 1.5, 2.7, 2.1, 1.7, 1.5];

const N = 256; // texels par côté

/** Un tirage au hasard toujours le même (mulberry32). */
function tirage(graine) {
  return () => {
    graine = (graine + 0x6d2b79f5) | 0;
    let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Une teinte « #rrggbb » en couleur linéaire [r, g, b]. */
function lineaire(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [v >> 16, (v >> 8) & 255, v & 255].map((c) => ((c / 255) <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
}

/** Le profil d'une feuille pointue (lame) : sa demi-largeur de 0 à 1 le long d'elle, la plus large vers ses deux cinquièmes ; lu dans une table, pas calculé à chaque texel. */
const PROFIL_LAME = Float32Array.from({ length: 64 }, (_, i) => Math.sin(Math.PI * (i / 63) ** 0.75) ** 0.8);

/** Une feuille de dessin qui se replie sur ses bords : des multiplicateurs (m) et des couleurs posées (c, a). */
function feuille(graine) {
  const m = new Float32Array(N * N * 3).fill(1);
  const c = new Float32Array(N * N * 3);
  const a = new Float32Array(N * N);
  const hasard = tirage(graine);
  const ix = (x, y) => ((((y | 0) % N) + N) % N) * N + ((((x | 0) % N) + N) % N);
  /** Un bruit lisse qui se répète tous les N texels : p cases par côté (p divise N). */
  function grille(p) {
    const v = new Float32Array(p * p);
    for (let i = 0; i < v.length; i++) v[i] = hasard();
    const lisse = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = (((x / N) * p) % p + p) % p, fy = (((y / N) * p) % p + p) % p;
      const i = Math.floor(fx), j = Math.floor(fy), u = lisse(fx - i), w = lisse(fy - j);
      const i1 = (i + 1) % p, j1 = (j + 1) % p;
      const h = (ii, jj) => v[jj * p + ii];
      return (h(i, j) * (1 - u) + h(i1, j) * u) * (1 - w) + (h(i, j1) * (1 - u) + h(i1, j1) * u) * w;
    };
  }
  const f = {
    hasard,
    grille,
    /** Multiplie le texel (x, y) : par k, ou par [kr, kg, kb], avec une couverture de 0 à 1. */
    mul(x, y, k, couv = 1) {
      const i = ix(x, y) * 3;
      if (typeof k === 'number') k = [k, k, k];
      for (let n = 0; n < 3; n++) m[i + n] *= 1 + (k[n] - 1) * couv;
    },
    /** Met le multiplicateur du texel à k (ou [kr, kg, kb]), au lieu de le multiplier : ce qu'on peint par-dessus cache ce qui est dessous. */
    fixer(x, y, k, couv = 1) {
      const i = ix(x, y) * 3;
      if (typeof k === 'number') k = [k, k, k];
      for (let n = 0; n < 3; n++) m[i + n] += (k[n] - m[i + n]) * couv;
    },
    /** Pose une couleur (linéaire) sur le texel, avec une couverture de 0 à 1. */
    poser(x, y, col, couv = 1) {
      const j = ix(x, y), i = j * 3;
      for (let n = 0; n < 3; n++) c[i + n] = a[j] > 0 ? c[i + n] + (col[n] - c[i + n]) * couv : col[n];
      a[j] = Math.max(a[j], couv);
    },
    /** Chaque texel : fn(x, y) → multiplicateur. */
    partout(fn) {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f.mul(x, y, fn(x, y));
    },
    /** Un disque (bords adoucis) : fn(x, y, couverture, dx, dy). */
    disque(cx, cy, r, fn) {
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
        for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
          const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
          const couv = Math.min(1, Math.max(0, r + 0.5 - d));
          if (couv > 0) fn(x, y, couv, dx / r, dy / r);
        }
      }
    },
    /** Une ellipse tournée (une feuille, un caillou) : demi-axes rx, ry, angle t. */
    ellipse(cx, cy, rx, ry, t, fn) {
      const r = Math.max(rx, ry), co = Math.cos(t), si = Math.sin(t);
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
        for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
          const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
          const u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry, d = Math.hypot(u, v);
          const couv = Math.min(1, Math.max(0, (1 - d) * Math.min(rx, ry) + 0.5));
          if (couv > 0) fn(x, y, couv, u, v);
        }
      }
    },
    /**
     * Une feuille pointue : de son pied (x0, y0), longue de L dans la direction t, large de 2 l au plus (vers ses deux cinquièmes) :
     * fn(x, y, couverture, s le long de la feuille de 0 à 1, w en travers de −1 à 1).
     */
    lame(x0, y0, L, l, t, fn) {
      // (la boîte de la feuille au plus juste : du pied à la pointe, sa demi-largeur autour)
      const co = Math.cos(t), si = Math.sin(t), xt = x0 + co * L * 1.04, yt = y0 + si * L * 1.04, m = l + 1.5;
      for (let y = Math.floor(Math.min(y0, yt) - m); y <= Math.max(y0, yt) + m; y++) {
        for (let x = Math.floor(Math.min(x0, xt) - m); x <= Math.max(x0, xt) + m; x++) {
          const dx = x + 0.5 - x0, dy = y + 0.5 - y0, s = (dx * co + dy * si) / L, w = -dx * si + dy * co;
          if (s < -0.04 || s > 1.04) continue;
          const sc = Math.min(1, Math.max(0, s)), demi = l * PROFIL_LAME[Math.round(sc * 63)];
          const couv = Math.min(1, Math.max(0, demi - Math.abs(w) + 0.5)) * Math.min(1, Math.max(0, (1.04 - s) * L));
          if (couv > 0) fn(x, y, couv, sc, demi > 1e-6 ? w / demi : 0);
        }
      }
    },
    /** Un trait de (x0, y0) à (x1, y1), de largeur l : fn(x, y, couverture, t le long du trait). */
    trait(x0, y0, x1, y1, l, fn) {
      const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1;
      for (let y = Math.floor(Math.min(y0, y1) - l - 1); y <= Math.max(y0, y1) + l + 1; y++) {
        for (let x = Math.floor(Math.min(x0, x1) - l - 1); x <= Math.max(x0, x1) + l + 1; x++) {
          const px = x + 0.5 - x0, py = y + 0.5 - y0;
          const t = Math.min(1, Math.max(0, (px * vx + py * vy) / L2));
          const d = Math.hypot(px - t * vx, py - t * vy);
          const couv = Math.min(1, Math.max(0, l / 2 + 0.5 - d));
          if (couv > 0) fn(x, y, couv, t);
        }
      }
    },
    /** Les octets RGBA de la couche : rgb = multiplicateur / 2 (ou la couleur posée), alpha = 1 − couleur posée. */
    octets(sortie, debut) {
      for (let j = 0; j < N * N; j++) {
        const k = a[j];
        for (let n = 0; n < 3; n++) {
          const v = (m[j * 3 + n] / 2) * (1 - k) + c[j * 3 + n] * k;
          sortie[debut + j * 4 + n] = Math.round(Math.min(1, Math.max(0, v)) * 255);
        }
        sortie[debut + j * 4 + 3] = Math.round((1 - k) * 255);
      }
    },
  };
  return f;
}

/** Des bosses lisses et un grain fin, sur toute la feuille : écarts de ± fort (bosses) et ± fin (grain). */
function marbrer(f, fort, fin, p = 4) {
  const g = f.grille(p), g2 = f.grille(p * 4);
  f.partout((x, y) => 1 + (g(x, y) - 0.5) * 2 * fort + (g2(x, y) - 0.5) * fort + (f.hasard() - 0.5) * 2 * fin);
}

/** Des points épars (1 texel) plus sombres ou plus clairs. */
function semer(f, n, k) {
  for (let i = 0; i < n; i++) f.mul(f.hasard() * N, f.hasard() * N, k);
}

/** Un caillou vu d'en haut : éclairé en haut à gauche, son ombre en bas à droite. */
function caillou(f, x, y, r, teinte = 1) {
  f.disque(x + r * 0.35, y + r * 0.35, r * 1.05, (px, py, couv) => f.mul(px, py, 0.72, couv * 0.8));
  f.disque(x, y, r, (px, py, couv, dx, dy) => f.mul(px, py, teinte * (1.1 - 0.3 * (dx + dy) * 0.5), couv));
}

// ---------------------------------------------------------------- Les couches
const COUCHES = {
  sable(f) {
    marbrer(f, 0.06, 0.035);
    semer(f, 1400, 0.88);
    semer(f, 700, 1.1);
    for (let i = 0; i < 8; i++) caillou(f, f.hasard() * N, f.hasard() * N, 1 + f.hasard() * 1.4, 0.9);
    const coquillage = lineaire('#fff3ea'), rose = lineaire('#f5c9bd');
    for (let i = 0; i < 3; i++) {
      const x = f.hasard() * N, y = f.hasard() * N;
      f.ellipse(x, y, 2.2, 1.5, f.hasard() * 6, (px, py, couv, u) => f.poser(px, py, u > 0.3 ? rose : coquillage, couv));
    }
  },
  herbe(f) {
    // des bosses de vert, puis des brins : des traits fins un peu penchés, sombres, et des reflets plus courts
    marbrer(f, 0.07, 0.03);
    const h = f.hasard;
    for (let i = 0; i < 2200; i++) {
      const x = h() * N, y = h() * N, t = -Math.PI / 2 + (h() - 0.5) * 1.1, l = 5 + h() * 8;
      const k = 0.68 + h() * 0.12;
      f.trait(x, y, x + Math.cos(t) * l, y + Math.sin(t) * l, 1.1 + h() * 0.9, (px, py, couv, s) => f.mul(px, py, k, couv * (0.55 + 0.45 * (1 - s))));
    }
    for (let i = 0; i < 1100; i++) {
      const x = h() * N, y = h() * N, t = -Math.PI / 2 + (h() - 0.5) * 1.2, l = 3 + h() * 5;
      f.trait(x, y, x + Math.cos(t) * l, y + Math.sin(t) * l, 1.2, (px, py, couv, s) => f.mul(px, py, [1.2, 1.22, 1.08], couv * s));
    }
    // quelques petites fleurs : blanches au cœur jaune, jaunes, orange (comme les points orange de l'herbe des jeux)
    const sortes = [['#ffffff', '#ffd23f'], ['#ffe45c', '#f0a020'], ['#ff9a3c', '#e8602c'], ['#ffd0e0', '#ffffff']].map((c) => c.map(lineaire));
    for (let i = 0; i < 6; i++) {
      const [petale, coeur] = sortes[Math.floor(h() * sortes.length)];
      const x = h() * N, y = h() * N;
      for (let k = 0; k < 1 + Math.floor(h() * 3); k++) {
        const fx = x + (h() - 0.5) * 14, fy = y + (h() - 0.5) * 14, r = 1.5 + h() * 0.6;
        f.disque(fx + 0.8, fy + 1.4, r + 1, (px, py, couv) => f.mul(px, py, 0.75, couv * 0.6));
        for (let p = 0; p < 5; p++) {
          const t = (p / 5) * Math.PI * 2 + h();
          f.disque(fx + Math.cos(t) * r, fy + Math.sin(t) * r, r * 0.75, (px, py, couv) => f.poser(px, py, petale, couv));
        }
        f.disque(fx, fy, r * 0.6, (px, py, couv) => f.poser(px, py, coeur, couv));
      }
    }
  },
  estran(f) {
    // les rides du sable mouillé, ondulées, et des flaques un peu plus sombres
    const g = f.grille(4), g2 = f.grille(2);
    f.partout((x, y) => {
      const r = Math.sin(((y / N) * 22 + 0.6 * Math.sin((x / N) * Math.PI * 4) + g2(x, y) * 1.5) * Math.PI * 2);
      return (1 + 0.05 * r + (g(x, y) - 0.5) * 0.12) * (1 + (f.hasard() - 0.5) * 0.05);
    });
    semer(f, 900, 0.88);
    for (let i = 0; i < 6; i++) caillou(f, f.hasard() * N, f.hasard() * N, 1.2 + f.hasard() * 1.5, 0.82);
  },
  dalles(f) {
    // des dalles en quinconce (6 rangs de 4), chacune sa teinte, leurs joints, un biseau clair en haut
    const h = f.hasard, rangs = 6, cols = 4, H = N / rangs, L = N / cols;
    const teintes = Array.from({ length: rangs * cols }, () => 0.9 + h() * 0.17);
    const g = f.grille(8);
    f.partout((x, y) => {
      const r = Math.floor(y / H), dx = (r % 2) * L * 0.5, xx = (x + dx) % N, c = Math.floor(xx / L);
      const u = xx - c * L, v = y - r * H;
      let k = teintes[r * cols + c] * (1 + (g(x, y) - 0.5) * 0.12) * (1 + (h() - 0.5) * 0.06);
      if (u < 2 || v < 2) k *= 0.62;
      else if (u < 3.5 || v < 3.5) k *= 1.1;
      else if (u > L - 2.5 || v > H - 2.5) k *= 0.86;
      return k;
    });
    for (let i = 0; i < 5; i++) {
      let x = h() * N, y = h() * N;
      for (let s = 0; s < 4; s++) {
        const x1 = x + (h() - 0.5) * 16, y1 = y + (h() - 0.5) * 16;
        f.trait(x, y, x1, y1, 1, (px, py, couv) => f.mul(px, py, 0.82, couv));
        x = x1; y = y1;
      }
    }
  },
  terre(f) {
    marbrer(f, 0.1, 0.05, 8);
    semer(f, 900, 0.85);
    const h = f.hasard;
    for (let i = 0; i < 70; i++) caillou(f, h() * N, h() * N, 1.4 + h() * 2.6, 0.92 + h() * 0.2);
    for (let i = 0; i < 25; i++) caillou(f, h() * N, h() * N, 0.8 + h() * 0.8, 1.15);
  },
  roche(f) {
    // des strates (le long de x), ondulées, aux joints sombres ; des fissures ; des bosses
    const g = f.grille(4), g2 = f.grille(8), h = f.hasard;
    f.partout((x, y) => {
      const s = (y / N) * 9 + g(x, y) * 1.4 + 0.15 * Math.sin((x / N) * Math.PI * 6);
      const fr = s - Math.floor(s), bande = Math.floor(s);
      let k = (0.92 + ((bande * 0.37) % 1) * 0.16) * (1 + (g2(x, y) - 0.5) * 0.18) * (1 + (h() - 0.5) * 0.06);
      if (fr < 0.07) k *= 0.6; else if (fr < 0.14) k *= 1.12; else if (fr > 0.9) k *= 0.88;
      return k;
    });
    for (let i = 0; i < 9; i++) {
      let x = h() * N, y = h() * N;
      for (let s = 0; s < 3; s++) {
        const x1 = x + (h() - 0.5) * 8, y1 = y + 6 + h() * 10;
        f.trait(x, y, x1, y1, 1.2, (px, py, couv) => f.mul(px, py, 0.7, couv));
        x = x1; y = y1;
      }
    }
  },
  route(f) {
    marbrer(f, 0.05, 0.12, 8);
    semer(f, 1500, 1.15);
    const h = f.hasard;
    for (let i = 0; i < 3; i++) {
      let x = h() * N, y = h() * N;
      for (let s = 0; s < 6; s++) {
        const x1 = x + (h() - 0.5) * 22, y1 = y + (h() - 0.5) * 22;
        f.trait(x, y, x1, y1, 1, (px, py, couv) => f.mul(px, py, 0.78, couv));
        x = x1; y = y1;
      }
    }
  },
  sousBois(f) {
    // un sol de jungle : des feuilles mêlées, sombres et claires, et des brins
    marbrer(f, 0.1, 0.04);
    const h = f.hasard;
    for (let i = 0; i < 520; i++) {
      const k = h() < 0.55 ? 0.72 + h() * 0.1 : 1.1 + h() * 0.12;
      f.ellipse(h() * N, h() * N, 3 + h() * 3.5, 1.4 + h() * 1.2, h() * 6.3, (px, py, couv, u, v) => f.mul(px, py, k * (1 - 0.08 * v), couv));
    }
    for (let i = 0; i < 500; i++) {
      const x = h() * N, y = h() * N, t = -Math.PI / 2 + (h() - 0.5) * 1.2, l = 4 + h() * 7;
      f.trait(x, y, x + Math.cos(t) * l, y + Math.sin(t) * l, 1.2, (px, py, couv, s) => f.mul(px, py, 0.78, couv * (1 - s * 0.5)));
    }
  },
  bois(f) {
    // le fil du bois, en long (le long de y), et quelques nœuds
    const g = f.grille(4), h = f.hasard;
    const fil = Array.from({ length: 32 }, () => h());
    f.partout((x, y) => {
      const u = (x / N) * 32 + g(x, y) * 3;
      const i = ((Math.floor(u) % 32) + 32) % 32, fr = u - Math.floor(u);
      return (0.94 + fil[i] * 0.12) * (fr < 0.12 ? 0.86 : 1) * (1 + (h() - 0.5) * 0.04);
    });
    for (let i = 0; i < 3; i++) {
      const x = h() * N, y = h() * N;
      for (let r = 6; r > 0; r -= 2) f.ellipse(x, y, r * 0.7, r * 1.6, 0, (px, py, couv) => f.mul(px, py, r > 2 ? 0.93 : 0.75, couv));
    }
  },
  tuiles(f) {
    // les rangs de tuiles rondes (en long, le long de y), 4 par répétition ; les rangs de pose (en travers, 4 aussi) sont
    // peints par le shader, nets de près et fondus de loin (styles.js, PEINDRE_GLSL, 2026-10-31)
    const L = N / 4, g = f.grille(4);
    f.partout((x, y) => {
      const u = (x % L) / L;
      const k = u < 0.55 ? 0.92 + 0.22 * Math.sin((u / 0.55) * Math.PI) : 0.74 + 0.1 * Math.sin(((u - 0.55) / 0.45) * Math.PI);
      return k * (1 + (g(x, y) - 0.5) * 0.08) * (1 + (f.hasard() - 0.5) * 0.04);
    });
  },
  pierre(f) {
    marbrer(f, 0.09, 0.05, 8);
    semer(f, 1200, 0.86);
    semer(f, 600, 1.12);
    const h = f.hasard;
    for (let i = 0; i < 4; i++) {
      let x = h() * N, y = h() * N;
      for (let s = 0; s < 4; s++) {
        const x1 = x + (h() - 0.5) * 18, y1 = y + (h() - 0.5) * 18;
        f.trait(x, y, x1, y1, 1, (px, py, couv) => f.mul(px, py, 0.8, couv));
        x = x1; y = y1;
      }
    }
  },
  enduit(f) {
    marbrer(f, 0.025, 0.015);
    semer(f, 160, 0.93);
  },
  feuillage(f) {
    // des touffes de feuilles : claires en haut à gauche, sombres en bas à droite
    marbrer(f, 0.08, 0.03);
    const h = f.hasard;
    for (let i = 0; i < 700; i++) {
      const x = h() * N, y = h() * N, r = 2.5 + h() * 3;
      const k = h() < 0.5 ? 0.78 : 1.12;
      f.ellipse(x, y, r, r * 0.6, h() * 6.3, (px, py, couv, u, v) => f.mul(px, py, k * (1 + 0.1 * (-u - v) * 0.5), couv));
    }
  },
  laque(f) {
    const g = f.grille(16), g2 = f.grille(4);
    f.partout((x, y) => 1 + (g(x, y * 0.05) - 0.5) * 0.07 + (g2(x, y) - 0.5) * 0.05);
    semer(f, 120, 0.85);
  },
  tole(f) {
    const g = f.grille(4);
    f.partout((x) => 0.86 + 0.2 * (0.5 + 0.5 * Math.sin((x / N) * Math.PI * 2 * 16)));
    const h = f.hasard;
    for (let i = 0; i < 10; i++) f.disque(h() * N, h() * N, 2 + h() * 5, (px, py, couv) => f.mul(px, py, [1.08, 0.9, 0.76], couv * (0.4 + g(px, py) * 0.5)));
  },
  // le chaume des grands toits (Gokayama, 2026-10-23) : des brins de paille serrés le long de la pente (y : vers le
  // bas), plus ou moins dorés ou gris ; tous les quarts de feuille, un rang (une couche posée sur la précédente)
  // marqué d'une ombre ; çà et là, la paille vieillie, plus sombre, et un peu de mousse
  chaume(f) {
    const g = f.grille(8), g2 = f.grille(4), h = f.hasard;
    f.partout((x, y) => {
      const r = ((y / N) * 4 + g(x, y) * 0.35) % 1;
      return (0.92 + (g2(x, y) - 0.5) * 0.22) * (r > 0.93 ? 0.7 : r > 0.86 ? 0.84 : r < 0.05 ? 1.1 : 1);
    });
    for (let i = 0; i < 3200; i++) {
      const x = h() * N, y = h() * N, l = 8 + h() * 26, k = 0.72 + h() * 0.5, penche = (h() - 0.5) * 3;
      f.trait(x, y, x + penche, y + l, 1 + h() * 0.6, (px, py, couv, t) => f.mul(px, py, k * (0.94 + 0.12 * t), couv * 0.85));
    }
    for (let i = 0; i < 14; i++) f.disque(h() * N, h() * N, 6 + h() * 14, (px, py, couv) => f.mul(px, py, [0.82, 0.8, 0.72], couv * (0.3 + g(px, py) * 0.4)));
    for (let i = 0; i < 8; i++) f.disque(h() * N, h() * N, 3 + h() * 7, (px, py, couv) => f.mul(px, py, [0.8, 1.02, 0.7], couv * 0.45));
  },
  // la feuille d'or (le Pavillon d'or, 2026-10-26) : les feuilles carrées de 10,9 cm posées sur la laque, chacune un rien plus
  // claire ou plus foncée que sa voisine, leurs bords qui se chevauchent (un trait plus sombre, un liseré plus clair), le
  // poli en longues traînées. La couche se répète tous les 1,09 m : dix feuilles par côté
  or(f) {
    const n = 10, L = N / n, h = f.hasard, g = f.grille(4);
    const teintes = Array.from({ length: n * n }, () => 0.94 + h() * 0.11);
    f.partout((x, y) => {
      const i = Math.floor(x / L), j = Math.floor(y / L), u = x - i * L, v = y - j * L;
      let k = teintes[j * n + i] * (1 + (g(x, y) - 0.5) * 0.05);
      if (u < 1 || v < 1) k *= 0.86; else if (u < 2.2 || v < 2.2) k *= 1.06;
      return k * (1 + 0.03 * Math.sin((x + y * 0.35) * 0.21));
    });
    semer(f, 90, 1.1);
  },
  // la mousse des jardins de Kyoto (le Pavillon d'or, 2026-10-26) : un velours de petites touffes en étoile, claires dessus,
  // sombres entre elles, des plaques plus jaunes ou plus sombres ; quelques aiguilles de pin tombées, brunes, en V
  mousse(f) {
    marbrer(f, 0.09, 0.02, 4);
    const h = f.hasard;
    for (let i = 0; i < 1500; i++) {
      const x = h() * N, y = h() * N, r = 1.1 + h() * 1.6, k = h() < 0.5 ? 0.82 : 1.12;
      f.disque(x, y, r, (px, py, couv, dx, dy) => f.mul(px, py, k * (1.06 - 0.12 * (dx + dy) * 0.5), couv));
    }
    for (let i = 0; i < 9; i++) f.disque(h() * N, h() * N, 8 + h() * 16, (px, py, couv) => f.mul(px, py, h() < 0.5 ? [1.1, 1.08, 0.82] : [0.86, 0.9, 0.88], couv * 0.35));
    const aiguille = lineaire('#9a6a3e');
    for (let i = 0; i < 26; i++) {
      const x = h() * N, y = h() * N, t = h() * 6.28, l = 5 + h() * 4;
      for (const e of [-0.22, 0.22]) f.trait(x, y, x + Math.cos(t + e) * l, y + Math.sin(t + e) * l, 0.9, (px, py, couv) => f.poser(px, py, aiguille, couv * 0.8));
    }
  },
  // la neige (la fête de la neige d'Iiyama, 2026-11-20) : presque unie. De larges ondes à peine plus sombres (ce que le vent a creusé),
  // un grain très fin, des paillettes plus claires, de rares points plus sombres (un grain de glace à l'ombre)
  neige(f) {
    const g = f.grille(4), g2 = f.grille(16), h = f.hasard;
    f.partout((x, y) => 1 + (g(x, y) - 0.5) * 0.05 + (g2(x, y) - 0.5) * 0.034 + (h() - 0.5) * 0.018);
    semer(f, 240, 1.09);
    semer(f, 110, 1.15);
    semer(f, 420, 0.968);
  },
};

/**
 * Les couches du style doux (2026-12-01, « que les graphismes se rapprochent le plus possible de Pokémon Let's Go Pikachu ») : celles qui
 * remplacent une couche du style « encre » (le même nom), et les siennes. Sur les captures du propriétaire, un feuillage est fait de grandes
 * feuilles lisibles, pas d'un grain : des rosettes de feuilles pointues, jaune-vert au cœur, vertes au bout, l'ombre bleutée entre elles.
 */
const COUCHES_DOUX = {
  // l'herbe : un vert presque uni (de larges taches à peine plus claires ou plus sombres), des touffes peintes çà et là (trois à cinq brins en
  // éventail, sombres au pied, clairs au bout) et quelques petites fleurs ; plus les mille brins serrés du style « encre », qui grisaient le vert
  herbe(f) {
    marbrer(f, 0.045, 0.012, 4);
    const h = f.hasard, q = 6;
    for (let j = 0; j < q; j++) {
      for (let i = 0; i < q; i++) {
        if (h() < 0.22) continue;
        const cx = (i + 0.5 + (h() - 0.5) * 0.8) * N / q, cy = (j + 0.5 + (h() - 0.5) * 0.8) * N / q, t0 = h() * 6.283, n = 3 + Math.floor(h() * 3);
        // (la V4 : des brins plus longs, sombres au pied, plus clairs que la pelouse au bout ; en étoiles toutes sombres, ils la criblaient de points)
        for (let k = 0; k < n; k++) {
          const t = t0 + (k - (n - 1) / 2) * 0.42 + (h() - 0.5) * 0.2;
          f.lame(cx, cy, 12 + h() * 9, 2 + h() * 0.9, t, (x, y, couv, s) => f.mul(x, y, [0.72 + 0.62 * s, 0.8 + 0.42 * s, 0.76 + 0.2 * s], couv * 0.9));
        }
      }
    }
    const sortes = [['#ffffff', '#ffd23f'], ['#ffe45c', '#f0a020'], ['#ffd0e0', '#ffffff']].map((c) => c.map(lineaire));
    for (let i = 0; i < 4; i++) {
      const [petale, coeur] = sortes[Math.floor(h() * sortes.length)], x = h() * N, y = h() * N;
      for (let k = 0; k < 1 + Math.floor(h() * 3); k++) {
        const fx = x + (h() - 0.5) * 14, fy = y + (h() - 0.5) * 14, r = 1.6 + h() * 0.6;
        f.disque(fx + 0.8, fy + 1.4, r + 1, (px, py, couv) => f.mul(px, py, 0.8, couv * 0.6));
        for (let p = 0; p < 5; p++) {
          const u = (p / 5) * Math.PI * 2 + h();
          f.disque(fx + Math.cos(u) * r, fy + Math.sin(u) * r, r * 0.75, (px, py, couv) => f.poser(px, py, petale, couv));
        }
        f.disque(fx, fy, r * 0.6, (px, py, couv) => f.poser(px, py, coeur, couv));
      }
    }
  },
  // (la V4, 2026-12-25 : le bois, les tuiles, la pierre, le chaume et la roche du style doux ; ceux du style « encre », faits pour un trait noir, gardaient des veines en
  // nouilles, des points et des rangs noirs)
  // le bois : un fil presque droit, des bandes à peine plus claires ou plus foncées, de rares nœuds en amande
  bois(f) {
    // (tout ce qui s'étire le long du fil est une onde entière, ou rien : une demi-case se verrait à chaque répétition)
    const g = f.grille(4), g2 = f.grille(8), h = f.hasard, n = 16, fil = Array.from({ length: n }, () => h());
    f.partout((x, y) => {
      const u = (x / N) * n + g(x, 0) * 0.9 + 0.35 * Math.sin((y / N + g(x, 64)) * 6.2832), i = ((Math.floor(u) % n) + n) % n, v = u - Math.floor(u), suite = fil[(i + 1) % n], k = v * v * (3 - 2 * v);
      return (0.9 + 0.2 * (fil[i] * (1 - k) + suite * k)) * (1 + (g2(x, 0) - 0.5) * 0.05 + (g(x, y) - 0.5) * 0.05);
    });
    for (let i = 0; i < 20; i++) {
      const x = h() * N, y = h() * N, l = 40 + h() * 90, k = h() < 0.7 ? 0.84 : 1.12;
      f.trait(x, y, x + (h() - 0.5) * 5, y + l, 1.1, (px, py, couv, t) => f.mul(px, py, k, couv * Math.sin(t * 3.1416)));
    }
    for (let i = 0; i < 2; i++) { const x = h() * N, y = h() * N; for (const [q, k] of [[9, 0.94], [6, 0.9], [3, 0.74]]) f.ellipse(x, y, q * 0.42, q * 1.5, 0, (px, py, couv) => f.mul(px, py, k, couv)); }
  },
  // l'écorce (la V4) : de longues plaques qui montent, un sillon sombre entre elles, leur bord gauche au soleil, quelques cassures en biais ; un tronc n'est plus un poteau
  ecorce(f) {
    const g1 = f.grille(2), g = f.grille(4), g2 = f.grille(8), h = f.hasard, n = 9, ton = Array.from({ length: n }, () => h()), pas = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    f.partout((x, y) => {
      const u = (x / N) * n + (g1(x, y) - 0.5) * 1.1 + (g(x, y) - 0.5) * 0.9 + n, i = Math.floor(u) % n, v = u - Math.floor(u);
      // (un sillon s'ouvre et se referme en montant, jamais à la même hauteur que son voisin : sans cela, du velours côtelé)
      const q = Math.round(u) % n, creux = pas(0.34, 0.62, g(q * 53 + 7, y + q * 97)), sillon = creux * (1 - pas(0.02, 0.1 + 0.16 * creux, Math.min(v, 1 - v))), bord = pas(0.1, 0.24, v) * (1 - pas(0.24, 0.5, v)), k = (1.06 + 0.24 * (ton[i] - 0.5) + 0.14 * (g2(y, x) - 0.5)) * (1 + 0.13 * bord * creux);
      return [k * (1 - 0.46 * sillon), k * (1 - 0.44 * sillon), k * (1 - 0.36 * sillon)];
    });
    for (let i = 0; i < 26; i++) { const x = h() * N, y = h() * N, l = 9 + h() * 12, s = h() < 0.5 ? -1 : 1; f.trait(x, y, x + s * l, y + l * (0.5 + h() * 0.6), 1.8, (px, py, couv, t) => f.mul(px, py, 0.72, couv * Math.sin(t * 3.1416))); }
    for (let i = 0; i < 34; i++) { const x = h() * N, y = h() * N, k = h() < 0.6 ? 0.88 : 1.12; f.trait(x, y, x + (h() - 0.5) * 6, y + 24 + h() * 50, 1.1, (px, py, couv, t) => f.mul(px, py, k, couv * Math.sin(t * 3.1416))); }
  },
  // les tuiles : des rouleaux bien ronds (l'arête au soleil claire et bleutée, le creux sombre), chaque tuile un rien plus claire ou plus foncée que sa voisine
  tuiles(f) {
    const L = N / 4, g = f.grille(4), tons = Array.from({ length: 16 }, () => 0.93 + f.hasard() * 0.14);
    f.partout((x, y) => {
      const c = Math.floor(x / L), u = (x % L) / L, ton = tons[Math.floor(y / L) * 4 + c] * (1 + (g(x, y) - 0.5) * 0.06);
      if (u < 0.5) { const r = u / 0.5, rond = Math.sin(r * Math.PI), eclat = Math.exp(-((r - 0.38) ** 2) / 0.02) * 0.2, v = ton * (0.68 + 0.42 * rond + eclat); return [v * 0.98, v, v * (1.04 + 0.08 * eclat)]; }
      const v = ton * (0.6 + 0.2 * Math.sin(((u - 0.5) / 0.5) * Math.PI)); return [v * 0.97, v, v * 1.06];
    });
  },
  // la pierre : de larges nuances, à peine de grain, quelques éclats clairs
  pierre(f) {
    marbrer(f, 0.075, 0.014, 4);
    const h = f.hasard, g = f.grille(8);
    for (let i = 0; i < 16; i++) f.disque(h() * N, h() * N, 5 + h() * 13, (px, py, couv) => f.mul(px, py, h() < 0.5 ? [1.05, 1.04, 1.01] : [0.95, 0.96, 0.98], couv * (0.25 + 0.5 * g(px, py))));
    for (let i = 0; i < 26; i++) { const x = h() * N, y = h() * N, t = h() * 6.28, l = 3 + h() * 6; f.trait(x, y, x + Math.cos(t) * l, y + Math.sin(t) * l, 1.2, (px, py, couv) => f.mul(px, py, h() < 0.6 ? 0.9 : 1.1, couv * 0.7)); }
  },
  // le chaume : de longues mèches de paille le long de la pente, dorées ou brunes, sur un fond calme ; plus de rangs noirs en travers ni de taches vertes
  chaume(f) {
    const g = f.grille(8), g2 = f.grille(4), h = f.hasard;
    f.partout((x, y) => (0.94 + (g2(x, y) - 0.5) * 0.12) * (1 + (g(x, 0) - 0.5) * 0.12));
    for (let i = 0; i < 1500; i++) {
      const x = h() * N, y = h() * N, l = 26 + h() * 44, k = 0.82 + h() * 0.36, penche = (h() - 0.5) * 7, chaud = 0.96 + h() * 0.08;
      f.trait(x, y, x + penche, y + l, 1.4 + h() * 1.1, (px, py, couv, t) => f.mul(px, py, [k * chaud, k, k / chaud], couv * 0.6 * Math.min(1, 4 * t, 5 * (1 - t))));
    }
    // (des mèches entières, qui finissent en pointe : ce qu'on lit encore à dix mètres)
    for (let i = 0; i < 34; i++) {
      const x = h() * N, y = h() * N, L = 40 + h() * 34, t = Math.PI / 2 + (h() - 0.5) * 0.22, clair = h() < 0.55 ? 1.13 : 0.87;
      f.lame(x + 1.4, y + 2, L, 6 + h() * 3, t, (px, py, couv, s) => f.mul(px, py, 0.88, couv * 0.5 * s));
      f.lame(x, y, L, 5 + h() * 3, t, (px, py, couv, s) => f.mul(px, py, clair, couv * 0.55 * Math.min(1, 3 * s)));
    }
  },
  // la roche : des strates larges, leur arête claire dessus, une ombre douce dessous ; plus de traits noirs
  roche(f) {
    const g = f.grille(4), g2 = f.grille(8), h = f.hasard, tons = Array.from({ length: 12 }, () => 0.9 + h() * 0.18);
    f.partout((x, y) => {
      const s = (y / N) * 6 + g(x, y) * 1.5 + 0.12 * Math.sin((x / N) * Math.PI * 6), v = s - Math.floor(s), i = ((Math.floor(s) % 6) + 6) % 6;
      return tons[i] * (1 + (g2(x, y) - 0.5) * 0.16) * (v < 0.1 ? 0.78 + 1.4 * v : v < 0.24 ? 1.1 : v > 0.78 ? 1 - 0.7 * (v - 0.78) : 1);
    });
    for (let i = 0; i < 10; i++) {
      let x = h() * N, y = h() * N;
      for (let s = 0; s < 3; s++) { const x1 = x + (h() - 0.5) * 12, y1 = y + 8 + h() * 10; f.trait(x, y, x1, y1, 1.4, (px, py, couv) => f.mul(px, py, 0.86, couv * 0.8)); x = x1; y = y1; }
    }
  },
  // les dalles : chacune sa teinte, un peu chaude ou un peu froide ; des joints doux
  dalles(f) {
    const h = f.hasard, rangs = 6, cols = 4, H = N / rangs, L = N / cols, g = f.grille(8);
    const teintes = Array.from({ length: rangs * cols }, () => { const v = 0.88 + h() * 0.2, c = (h() - 0.5) * 0.05; return [v * (1 + c), v, v * (1 - c)]; });
    f.partout((x, y) => {
      const r = Math.floor(y / H), xx = (x + (r % 2) * L * 0.5) % N, c = Math.floor(xx / L), u = xx - c * L, v = y - r * H;
      const bord = Math.min(u, v, L - u, H - v), k = (1 + (g(x, y) - 0.5) * 0.1) * (bord < 1.3 ? 0.68 : u < 4 || v < 4 ? 1.08 : bord < 4 ? 0.92 : 1);
      return teintes[r * cols + c].map((t) => t * k);
    });
  },
  // la terre d'un chemin : unie, de larges taches douces, de rares petits cailloux ronds (plus le semis de cailloux serrés d'avant, qui la criblait de trous)
  terre(f) {
    marbrer(f, 0.07, 0.02, 4);
    const h = f.hasard, g = f.grille(8);
    for (let i = 0; i < 14; i++) f.disque(h() * N, h() * N, 7 + h() * 12, (px, py, couv) => f.mul(px, py, 0.93, couv * (0.3 + g(px, py) * 0.5)));
    for (let i = 0; i < 16; i++) caillou(f, h() * N, h() * N, 1.3 + h() * 1.9, 0.96 + h() * 0.14);
  },
  // les fleurs d'un cerisier (2026-12-22) : de petites grappes rondes de pétales, serrées, claires dessus, sombres entre elles (la matière en tire les bords
  // festonnés de ses trois tons, styles.js, feuilles) ; et, çà et là, une fleur entière à cinq pétales blancs, le cœur jaune (sa couleur à elle : alpha 0)
  fleurs(f) {
    const h = f.hasard;
    f.partout(() => [0.62, 0.6, 0.63]);
    // (la V4 : des grappes d'un tiers plus petites, et sept fleurs entières de la taille d'une main ; il n'y en avait que deux, grandes comme une assiette)
    for (const [q, R, clair] of [[11, 14, 0.86], [11, 12, 1.02], [9, 11, 1.18]]) {
      for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) {
        const cx = (i + 0.5 + (h() - 0.5) * 0.9) * N / q, cy = (j + 0.5 + (h() - 0.5) * 0.9) * N / q, r = R * (0.8 + h() * 0.35), t0 = h() * 6.283, ton = clair * (0.95 + h() * 0.1);
        for (const [d, v] of [[2.2, 0.8], [0, 1]]) {
          for (let k = 0; k < 5; k++) {
            const u = t0 + (k / 5) * 6.283;
            f.disque(cx + Math.cos(u) * r * 0.5 + d * 0.6, cy + Math.sin(u) * r * 0.5 + d, r * 0.52, (x, y, couv) => (d ? f.mul(x, y, v, couv * 0.7) : f.fixer(x, y, [ton, ton, ton], couv)));
          }
        }
      }
    }
    const blanc = lineaire('#fff4f8'), rose = lineaire('#ffc4dc'), coeur = lineaire('#ffd447');
    for (const [fx, fy, r] of [[58, 70, 6.6], [186, 176, 6], [130, 30, 5.6], [22, 200, 6.2], [214, 82, 5.8], [112, 142, 6.4], [84, 236, 5.6]]) {
      const t0 = h() * 6.283;
      for (let k = 0; k < 5; k++) f.disque(fx + Math.cos(t0 + k * 1.2566) * r + 1, fy + Math.sin(t0 + k * 1.2566) * r + 1.6, r * 0.7 + 1.4, (x, y, couv) => f.mul(x, y, 0.72, couv * 0.7));
      for (let k = 0; k < 5; k++) f.disque(fx + Math.cos(t0 + k * 1.2566) * r, fy + Math.sin(t0 + k * 1.2566) * r, r * 0.7, (x, y, couv) => f.poser(x, y, blanc, couv));
      f.disque(fx, fy, r * 0.55, (x, y, couv) => f.poser(x, y, rose, couv * 0.8));
      f.disque(fx, fy, r * 0.32, (x, y, couv) => f.poser(x, y, coeur, couv));
    }
  },
  // les feuilles des arbres et des buissons : trois épaisseurs de rosettes (celles du dessous dans l'ombre, celles du dessus au soleil),
  // sur un fond sombre et bleuté ; chaque feuille porte une ombre sur celles du dessous, a sa nervure et son bord
  feuilles(f) {
    const h = f.hasard, g = f.grille(4);
    f.partout((x, y) => { const v = 0.6 + (g(x, y) - 0.5) * 0.14; return [v * 0.86, v, v * 1.1]; });
    const rosette = (cx, cy, R, clair) => {
      // (la V4 : moins de feuilles, plus larges ; en étoiles à neuf pointes, elles hérissaient les arbres)
      const n = 5 + Math.floor(h() * 3), t0 = h() * 6.283;
      for (let k = 0; k < n; k++) {
        const t = t0 + (k / n) * 6.283 + (h() - 0.5) * 0.45, L = R * (0.78 + h() * 0.32), l = L * (0.3 + h() * 0.07), ton = clair * (0.92 + h() * 0.16);
        f.lame(cx + 1.2, cy + 1.7, L, l + 1.3, t, (x, y, couv) => f.mul(x, y, [0.78, 0.85, 0.93], couv * 0.6));
        f.lame(cx, cy, L, l, t, (x, y, couv, s, w) => {
          const v = ton * (1.2 - 0.32 * s) * (1 - 0.14 * w * w) * (Math.abs(w) < 0.14 ? 1.07 : 1);
          f.fixer(x, y, [v * (1.1 - 0.14 * s), v, v * (0.72 + 0.2 * s)], couv);
        });
      }
      f.disque(cx, cy, R * 0.12, (x, y, couv) => f.fixer(x, y, [clair * 1.3, clair * 1.22, clair * 0.78], couv));
    };
    for (const [q, R, clair] of [[7, 21, 0.76], [6, 20, 0.96], [5, 18, 1.14]]) {
      for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) rosette((i + 0.5 + (h() - 0.5) * 0.9) * N / q, (j + 0.5 + (h() - 0.5) * 0.9) * N / q, R * (0.85 + h() * 0.3), clair);
    }
  },
};

/** Les couches d'un style. L'écorce, la dernière, n'existe que dans le style doux : l'autre n'a pas à payer sa place, et reste au pixel près ce qu'il était (V4). */
const nomsCouches = (doux) => Object.keys(MATIERES).filter((nom) => doux || nom !== 'ecorce');

/** Les octets de toutes les couches : la couche 0 est neutre. doux : les couches du style doux (COUCHES_DOUX). */
export function dessinerDetails(doux = false) {
  const noms = nomsCouches(doux);
  const data = new Uint8Array(N * N * 4 * (noms.length + 1));
  for (let j = 0; j < N * N; j++) data.set([128, 128, 128, 255], j * 4);
  noms.forEach((nom, i) => {
    const dessiner = (doux && COUCHES_DOUX[nom]) || COUCHES[nom];
    if (!dessiner) return; // (une couche du seul style doux : neutre dans l'autre)
    const f = feuille(1000 + i * 77);
    dessiner(f);
    f.octets(data, N * N * 4 * MATIERES[nom]);
  });
  return data;
}

/**
 * Commence le dessin à côté du jeu (textures-calcul.js), dès le début du chargement. Rend { data : les octets, quand ils sont là, pret : la promesse des octets } ;
 * un navigateur sans « worker » de ce genre, ou un raté : dessinés ici, au moment où l'on en a besoin.
 */
export function preparerDetails(doux = false) {
  const q = { data: null, pret: null };
  q.pret = new Promise((finir) => {
    const ici = () => { q.data ||= dessinerDetails(doux); finir(q.data); };
    try {
      const w = window.travailleurTextures || new Worker(new URL('./textures-calcul.js', import.meta.url), { type: 'module' }); // (déjà lancé par la page : index.html)
      window.travailleurTextures = null;
      w.onmessage = (e) => { q.data ||= e.data; w.terminate(); finir(q.data); };
      w.onerror = () => { w.terminate(); ici(); };
      w.postMessage({ doux });
    } catch { ici(); }
  });
  return q;
}

/** La texture en couches (THREE.DataArrayTexture). prepare : ce que rend preparerDetails ; pas encore là, elle est vide d'abord, et se remplit avant que l'écran de chargement s'en aille. */
export function texturesDetail(THREE, anisotropie = 1, doux = false, prepare = null) {
  const data = prepare ? prepare.data || new Uint8Array(N * N * 4 * (nomsCouches(doux).length + 1)) : dessinerDetails(doux), t = new THREE.DataArrayTexture(data, N, N, data.length / (N * N * 4));
  if (prepare && !prepare.data) prepare.pret.then((d) => { t.image.data = d; t.needsUpdate = true; });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropie;
  t.needsUpdate = true;
  return t;
}
