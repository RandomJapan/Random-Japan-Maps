// Le live « Visa for Japan » : un rythme régulier, pour la capture de TikTok LIVE Studio.
//
// LIVE Studio (1.42.0) filme une source « Lien » à 30 images par seconde au plus, quel que soit son réglage, et il ralentit aussi
// l'affichage de la page : 60 images par seconde si sa fenêtre est sur un écran à 60, 120, 180 ou 240 Hz, 72 sur un écran à 144 Hz.
// Deux choses dérangeaient sa capture (celle de Chromium), et les spectateurs le voyaient :
//  1. Un dessin de trop (13/12/2026, « ça lag un peu ») : à 180 dessins par seconde, elle choisissait ses images de travers. Le jeu se
//     dessine donc une fois tous les N passages de l'écran, pour rester vers 60 : 1 sur 1 à 60 ou 72, 1 sur 2 à 120 ou 144, 1 sur 3 à 180.
//  2. La zone qui change (15/12/2026, « un peu désagréable pour les utilisateurs ») : la capture se cale sur l'endroit qui bouge. Dès
//     qu'une bulle s'ouvre ou qu'un compteur saute, cet endroit change de taille, et elle attend un quart de seconde avant de repartir :
//     l'image du live se figeait 250 à 300 ms, quatre fois toutes les 10 secondes. Le voile (visa.css, .visa-voile) change toute la page
//     à chaque passage de l'écran, sans que l'œil voie rien : la zone est toujours la même.
// Mesuré en filmant la page comme lui (getDisplayMedia à 30 images par seconde, l'heure de chaque VideoFrame) : 33 ms entre deux images
// à chaque fois, au lieu de 17 à 67.
//
// Tout passe par là, la carte (MapLibre) comme les scènes : ce module remplace requestAnimationFrame, donc visa.js l'importe en premier.
const vrai = window.requestAnimationFrame.bind(window), vraiAnnuler = window.cancelAnimationFrame.bind(window);
let file = new Map(), numero = 1e9, enRoute = false; // (numéros très hauts : jamais ceux du navigateur)
let avant = 0, dernier = 0, pas = 1000 / 60, sur = 1, vus = [], dessins = [];

/** Le vrai rythme de l'écran, vu d'ici : la médiane des derniers passages. On ne dessine qu'un passage sur `sur`. */
function mesurer(m) {
  const e = m - avant;
  avant = m;
  if (e <= 0 || e > 100) return; // (une pause, ou la page vient d'ouvrir)
  vus.push(e);
  if (vus.length < 90) return;
  pas = vus.sort((a, b) => a - b)[45];
  sur = Math.max(1, Math.round(1000 / 60 / pas));
  vus = [];
}

function tour(m) {
  if (!file.size) { enRoute = false; return; }
  vrai(tour);
  mesurer(m);
  if (m - dernier < (sur - 0.5) * pas) return;
  dernier = m;
  dessins.push(m);
  if (dessins.length > 240) dessins.splice(0, 120);
  const aFaire = file;
  file = new Map();
  for (const [n, f] of aFaire) {
    if (annules.delete(n)) continue;
    try { f(m); } catch (e) { reportError(e); }
  }
  annules.clear();
}
const annules = new Set(); // ce qu'une image annule pendant qu'on la dessine

window.requestAnimationFrame = (f) => {
  file.set(++numero, f);
  if (!enRoute) { enRoute = true; vrai(tour); }
  return numero;
};
window.cancelAnimationFrame = (n) => { if (n > 1e9) { if (!file.delete(n)) annules.add(n); } else vraiAnnuler(n); };

/** Pour la régie : les passages de l'écran par seconde, les dessins du jeu par seconde, et le plus long trou entre deux dessins (ms). */
export function cadence() {
  const l = dessins.slice(-120), d = l.length > 1 ? l[l.length - 1] - l[0] : 0;
  return { ecran: Math.round(1000 / pas), jeu: d ? Math.round(((l.length - 1) * 1000) / d) : 0, trou: Math.round(Math.max(0, ...l.slice(1).map((x, i) => x - l[i]))) };
}
