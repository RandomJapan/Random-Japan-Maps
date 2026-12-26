// ================================================================
//  Les bêtes en liberté (2026-12-23, la V2 « Un Japon vivant ») : ce qu'un daim fait de celui qui approche. Au pas, il lève la tête et le suit des yeux ; on court vers
//  lui : il s'écarte de quelques mètres, là où le terrain est libre, tout droit ; on s'éloigne : il revient brouter à sa place. Le seuil pour se calmer est plus
//  large que celui pour s'inquiéter : il n'hésite pas entre les deux. Chacun a sa distance. On peut toujours le caresser : il suffit d'arriver en marchant.
//  Les autres bêtes (oiseaux, coqs, lézards, chats : betes.js) réagissaient déjà ; un compagnon, lui, ne s'enfuit jamais.
//  Rien ici ne dessine : on l'essaie dans Node.
// ================================================================
import { droit, chercherChemin } from './chemins.js';

const PI = Math.PI, ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** betes : [{ x, z, cap, taille?, b (creerDaim), couche, vu? (de si près seulement, elle lève la tête) }] (M.daims) ; autres() : les cercles à éviter [x, z, rayon]. */
export function creerFaune(monde, betes, { hasard = Math.random, autres = () => [] } = {}) {
  const L = betes.map((d) => ({
    d, etat: 'calme', t: 0, v: 0, maison: { x: d.x, z: d.z, cap: d.cap }, chemin: null, aller: [], recherche: null, eveil: 0,
    vu: d.vu ?? 4.6 + 1.6 * hasard(), peur: 4.2 + 1.6 * hasard(), cercle: monde.cercles.find((c) => Math.abs(c[0] - d.x) < 1e-6 && Math.abs(c[1] - d.z) < 1e-6),
  }));
  for (const g of L) g.d.mouv = { v: 0, vers: 0, eveil: 0, pente: 0 };
  /** Fait quelque chose sans que la bête se gêne elle-même. */
  const sansElle = (g, f) => { const c = g.cercle, r = c?.[2]; if (c) c[2] = 0; try { return f(); } finally { if (c) c[2] = r; } };
  const hauteur = (g) => monde.hauteur(g.d.x, g.d.z, (g.y ?? monde.hauteur(g.d.x, g.d.z)) + 0.3);
  /** Le meilleur endroit où s'écarter, tout droit : loin du joueur, pas trop loin de chez elle, rien en travers. */
  function fuir(g, j) {
    const { d } = g, loin = Math.atan2(d.x - j.x, d.z - j.z), eviter = autres(d);
    let mieux = null, note = -Infinity;
    sansElle(g, () => {
      for (let k = 0; k < 13; k++) {
        const a = loin + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.24, r = 3.4 + 1.8 * hasard(), x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r;
        const n = Math.hypot(x - j.x, z - j.z) - 0.55 * Math.max(0, Math.hypot(x - g.maison.x, z - g.maison.z) - 5) - 0.5 * Math.abs(ecart(a, loin));
        if (n <= note || !droit(monde, [d.x, d.z], [x, z], hauteur(g), eviter)) continue;
        // (sur ses pattes de devant et de derrière : pas à moitié dans l'eau ou sur un rocher)
        if (![[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([p, q]) => monde.libre(x + p, z + q, monde.hauteur(x, z, hauteur(g)), eviter))) continue;
        note = n; mieux = [x, z];
      }
    });
    return mieux;
  }
  function avancer(g, dt, vitesse) {
    const { d } = g, q = g.chemin[0], dx = q[0] - d.x, dz = q[1] - d.z, l = Math.hypot(dx, dz), vers = Math.atan2(dx, dz), e = ecart(vers, d.cap);
    d.cap += e * Math.min(1, dt * (vitesse > 2 ? 9 : 4));
    g.v += ((Math.abs(e) > 1 ? 0.25 : 1) * vitesse - g.v) * Math.min(1, dt * 5);
    const pas = Math.min(l, g.v * dt), x = d.x + (dx / (l || 1)) * pas, z = d.z + (dz / (l || 1)) * pas;
    if (!sansElle(g, () => monde.libre(x, z, hauteur(g), autres(d)))) { g.v = 0; g.bloque = (g.bloque || 0) + dt; return l < 0.05; }
    g.bloque = 0;
    d.x = x; d.z = z;
    if (g.cercle) { g.cercle[0] = x; g.cercle[1] = z; }
    if (l - pas < 0.05) g.chemin.shift();
    return !g.chemin.length;
  }
  return {
    liste: L,
    /** joueur : { x, z, vitesse } ; libre : le jeu est au joueur (pas de dialogue, pas de carte). Couchées, la nuit, elles lèvent seulement la tête. */
    maj(dt, joueur, libre) {
      for (const g of L) {
        const { d } = g, dj = Math.hypot(d.x - joueur.x, d.z - joueur.z), court = libre && joueur.vitesse > 3.4;
        g.t += dt;
        if (g.etat === 'calme') {
          if (dj < g.vu) { g.etat = 'regarde'; g.t = 0; }
        } else if (g.etat === 'regarde') {
          if (dj > g.vu + 2.2) { g.etat = g.aller.length ? 'attend' : 'calme'; g.t = 0; }
        } else if (g.etat === 'attend') {
          // (le voyageur est parti pour de bon, de chez elle aussi : elle rentre)
          if (dj < g.vu) { g.etat = 'regarde'; g.t = 0; } else if (g.t > 3 && dj > 6.8 && Math.hypot(g.maison.x - joueur.x, g.maison.z - joueur.z) > 5) { g.chemin = g.aller.slice().reverse(); g.etat = 'revient'; g.bloque = 0; }
        } else if (g.etat === 'part') {
          if (avancer(g, dt, 4.6) || g.bloque > 0.4) { g.etat = 'regarde'; g.t = 0; g.v = 0; }
        } else if (g.etat === 'revient') {
          if (avancer(g, dt, 0.95)) { g.etat = 'range'; g.aller = []; g.v = 0; }
          else if (g.bloque > 2) {
            g.recherche ??= sansElle(g, () => chercherChemin(monde, [d.x, d.z], [g.maison.x, g.maison.z], hauteur(g), { marge: 8, autres: autres(d) }));
            const P = sansElle(g, () => g.recherche.avancer(1));
            if (P !== null) { g.recherche = null; g.bloque = 0; if (P.length) g.chemin = P.slice(1); }
          }
        } else if (g.etat === 'range') {
          const e = ecart(g.maison.cap, d.cap);
          d.cap += e * Math.min(1, dt * 3);
          if (Math.abs(e) < 0.02) { d.cap = g.maison.cap; g.etat = 'calme'; }
        }
        if (court && dj < g.peur && d.couche < 0.25 && g.etat !== 'part') {
          const ou = fuir(g, joueur);
          if (ou) { if (g.etat === 'revient') g.aller = g.aller.length ? g.aller : [[g.maison.x, g.maison.z]]; g.aller.push([d.x, d.z]); if (g.aller.length === 1) g.aller[0] = [g.maison.x, g.maison.z]; g.chemin = [ou]; g.etat = 'part'; g.recherche = null; g.bloque = 0; }
        }
        const veille = (g.etat === 'regarde' || g.etat === 'attend') && g.etat !== 'part';
        g.eveil += ((veille || g.etat === 'part' ? 1 : g.etat === 'revient' ? 0.7 : 0) - g.eveil) * Math.min(1, dt * 5);
        if (g.etat !== 'part' && g.etat !== 'revient') g.v = 0;
        g.y = hauteur(g);
        d.b.objet.position.set(d.x, g.y, d.z);
        d.b.objet.rotation.y = d.cap;
        d.mouv.v = g.v; d.mouv.eveil = g.eveil;
        // (V4 : la pente du sol sous elle, du poitrail à la croupe : debout sur la plage, ses sabots de derrière étaient dans le sable)
        const k = 0.25 * (d.taille ?? 1), sx = Math.sin(d.cap) * k, sz = Math.cos(d.cap) * k;
        d.mouv.pente = Math.max(-0.25, Math.min(0.25, Math.atan2(monde.hauteur(d.x + sx, d.z + sz, g.y + 0.3) - monde.hauteur(d.x - sx, d.z - sz, g.y + 0.3), 2 * k)));
        d.mouv.vers = veille ? Math.max(-1.25, Math.min(1.25, ecart(Math.atan2(joueur.x - d.x, joueur.z - d.z), d.cap))) : 0;
      }
    },
    /** Chacune chez elle. */
    remettre() {
      for (const g of L) {
        Object.assign(g.d, g.maison);
        if (g.cercle) { g.cercle[0] = g.maison.x; g.cercle[1] = g.maison.z; }
        Object.assign(g, { etat: 'calme', aller: [], chemin: null, recherche: null, v: 0, y: undefined });
      }
    },
  };
}
