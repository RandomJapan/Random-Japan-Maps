// Le live « Visa for Japan » : un rythme régulier, pour la capture de TikTok LIVE Studio.
//
// LIVE Studio (1.42.0) filme une source « Lien » à 30 images par seconde au plus, quel que soit son réglage, et il ralentit aussi
// l'affichage de la page : 60 images par seconde si sa fenêtre est sur un écran à 60, 120, 180 ou 240 Hz, 72 sur un écran à 144 Hz.
// Trois choses dérangeaient sa capture (celle de Chromium), et les spectateurs le voyaient :
//  1. Un dessin de trop (13/12/2026, « ça lag un peu ») : à 180 dessins par seconde, elle choisissait ses images de travers. Le jeu se
//     dessine donc une fois tous les N passages de l'écran, pour rester vers 60 : 1 sur 1 à 60 ou 72, 1 sur 2 à 120 ou 144, 1 sur 3 à 180.
//  2. La zone qui change (15/12/2026, « un peu désagréable pour les utilisateurs ») : la capture se cale sur l'endroit qui bouge. Dès
//     qu'une bulle s'ouvre ou qu'un compteur saute, cet endroit change de taille, et elle attend un quart de seconde avant de repartir :
//     l'image du live se figeait 250 à 300 ms, quatre fois toutes les 10 secondes. Le voile (visa.css, .visa-voile) change toute la page
//     à chaque image, sans que l'œil voie rien : la zone est toujours la même.
//  3. Ce qui bouge entre deux images (16/12/2026, « là j'ai pas 60 fps » : 38 dans la régie). LIVE Studio garde la page dans une fenêtre
//     cachée : c'est la capture qui la fait dessiner, et une image de trop l'arrête un quart de seconde. Les animations du style (CSS)
//     avançaient au rythme de l'écran (180), et les minuteries tombaient entre deux images. Ici, tout avance ensemble, à chaque image du jeu :
//     les animations, les minuteries, et le voile.
// Mesuré avec une fenêtre cachée, filmée comme lui (getDisplayMedia à 30 images par seconde, l'heure de chaque VideoFrame), 60 s avec de faux
// joueurs : 60 dessins par seconde au lieu de 40, et aucun arrêt de plus de 64 ms au lieu de 26 de 250 à 300 ms. Une fenêtre visible ne
// montre PAS ce défaut : toujours mesurer avec une fenêtre cachée.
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
  if (!file.size && !minuteries.size) { enRoute = false; return; }
  vrai(tour);
  mesurer(m);
  if (m - dernier < (sur - 0.5) * pas) return;
  dernier = m;
  dessins.push(m);
  if (dessins.length > 240) dessins.splice(0, 120);
  viderLesMinuteries();
  const aFaire = file;
  file = new Map();
  for (const [n, f] of aFaire) {
    if (annules.delete(n)) continue;
    try { f(m); } catch (e) { reportError(e); }
  }
  annules.clear();
  tenirLesAnimations(m); // (en dernier : celles que cette image vient de lancer sont tenues tout de suite)
}
const horloges = new WeakMap(); // animation → l'heure de son début
let voile = null, pair = false;
/** Les animations du style (CSS) avancent au rythme du jeu, pas à celui de l'écran. Et le voile bouge. */
function tenirLesAnimations(m) {
  for (const a of document.getAnimations()) {
    if (a.playState === 'running') { horloges.set(a, m - (a.currentTime ?? 0)); a.pause(); }
    const debut = horloges.get(a);
    if (debut === undefined) continue; // (arrêtée par quelqu'un d'autre, ou finie)
    if (m - debut < a.effect.getComputedTiming().endTime) a.currentTime = Math.max(0, m - debut);
    else { horloges.delete(a); a.finish(); }
  }
  voile ??= document.querySelector('.visa-voile');
  if (voile) voile.style.transform = `translateX(${(pair = !pair) ? 2 : -2}px)`;
  guet.takeRecords(); // (nos propres changements ne comptent pas)
}
/** Un changement fait entre deux images (une minuterie, une voix qui commence, un message du chat) donne une image de plus, où seul
 *  ce petit endroit bouge. Le voile bouge alors avec lui, et les animations qu'il lance sont tenues avant de partir. */
const guet = new MutationObserver(() => tenirLesAnimations(performance.now()));
guet.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
const annules = new Set(); // ce qu'une image annule pendant qu'on la dessine

window.requestAnimationFrame = (f) => {
  file.set(++numero, f);
  if (!enRoute) { enRoute = true; vrai(tour); }
  return numero;
};
window.cancelAnimationFrame = (n) => { if (n > 1e9) { if (!file.delete(n)) annules.add(n); } else vraiAnnuler(n); };

/** Les minuteries (la bulle qui s'ouvre, le compteur qui saute) attendent l'image suivante, 17 ms au plus : tout change d'un coup.
 *  Les très courtes passent tout droit, et toutes si la page ne se dessine plus. */
const vraieMinuterie = window.setTimeout.bind(window), vraiArret = window.clearTimeout.bind(window), vraiRepete = window.setInterval.bind(window);
const minuteries = new Map();
function viderLesMinuteries() {
  for (const [n, f] of [...minuteries]) if (minuteries.delete(n)) try { f(); } catch (e) { reportError(e); }
}
const enMesure = (poser) => (f, delai = 0, ...reste) => {
  if (typeof f !== 'function' || delai < 20) return poser(f, delai, ...reste);
  const n = poser(() => {
    minuteries.set(n, () => f(...reste));
    if (!enRoute || performance.now() - dernier > 100) viderLesMinuteries();
  }, delai);
  return n;
};
window.setTimeout = enMesure(vraieMinuterie);
window.setInterval = enMesure(vraiRepete);
window.clearTimeout = window.clearInterval = (n) => { minuteries.delete(n); vraiArret(n); };

/** Pour la régie : les passages de l'écran par seconde, les dessins du jeu par seconde, et le plus long trou entre deux dessins (ms). */
export function cadence() {
  const l = dessins.slice(-120), d = l.length > 1 ? l[l.length - 1] - l[0] : 0;
  return { ecran: Math.round(1000 / pas), jeu: d ? Math.round(((l.length - 1) * 1000) / d) : 0, trou: Math.round(Math.max(0, ...l.slice(1).map((x, i) => x - l[i]))) };
}
