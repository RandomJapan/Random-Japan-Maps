// Le live « Visa for Japan » : 60 images par seconde, pas plus.
//
// TikTok LIVE Studio (1.42.0) filme une source « Lien » à 30 images par seconde au plus, quel que soit son réglage. Sur un écran
// à 180 Hz, le jeu se dessinait 165 fois par seconde, et cette capture choisissait ses images de travers : c'est le « ça lag un peu »
// du premier vrai live (13/12/2026). Trous de plus de 60 ms en 40 secondes, trois mesures alternées : 90, 116 et 43 sans cette limite,
// 16, 17 et 8 avec. Plus bas, c'est pire : à 30, la capture rate une image dès qu'elle est un peu en avance.
// Mesuré en filmant l'onglet comme LIVE Studio (getDisplayMedia à 30 images par seconde, l'heure de chaque VideoFrame).
// Confirmé dans le vrai live, sur deux enregistrements d'écran du téléphone du propriétaire, mêmes scènes, même débit : 22 images
// neuves par seconde avant, 28 à 30 après ; trous de plus de 60 ms pour 10 secondes : 58 → 13 (calme), 56 → 23 (Bunbuku parle).
//
// Tout passe par là, la carte (MapLibre) comme les scènes : ce module remplace requestAnimationFrame, donc visa.js l'importe en premier.
const PAS = 1000 / 60;
const vrai = window.requestAnimationFrame.bind(window), vraiAnnuler = window.cancelAnimationFrame.bind(window);
let file = new Map(), numero = 1e9, prochain = 0, enRoute = false; // (numéros très hauts : jamais ceux du navigateur)

function tour(m) {
  if (!file.size) { enRoute = false; return; }
  vrai(tour);
  if (m < prochain - 2) return; // (2 ms de marge : sur un écran à 60 Hz, chaque image compte)
  prochain = m - prochain > PAS ? m + PAS : prochain + PAS;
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
