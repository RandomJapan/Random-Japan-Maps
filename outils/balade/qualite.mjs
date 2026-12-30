// La qualité automatique (site/balade/qualite.js) face à des appareils simulés : elle se stabilise, sans va-et-vient, au-dessus de 30 images par seconde quand c'est possible.
//   node outils/balade/qualite.mjs            (V2, lot 3, 2026-12-23)
import { creerQualite, PALIERS } from '../../site/balade/qualite.js';
let T = 0; Object.defineProperty(globalThis, 'performance', { value: { now: () => T }, configurable: true }); globalThis.document = { hidden: false };
let graine = 7; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
/**
 * fixe : ms par image quoi qu'on dessine ; pixels : ms à pleine finesse ; effets : ms des effets au palier 0 ; formes : ms des triangles au palier 0 ; hz : l'écran ;
 * chaud(t) : le ralentissement à la seconde t ; pause(t) : des ms en plus à la seconde t ; souple : le téléphone prépare une image d'avance (la cadence moyenne dit le vrai
 * travail ; sinon, chaque image attend l'écran, et un gain peut ne pas se voir) ; memoire : celle d'une visite d'avant ; absence : [de, à], l'écran éteint ;
 * travaux : les ouvriers du chantier travaillent jusqu'à cette seconde, et l'image coûte trois fois plus cher (un Galaxy S21, le 29/12/2026).
 */
function jouer(nom, { fixe, pixels, effets, formes = 0, hz = 60, chaud = () => 1, pause = () => 0, bride = 0, choix = 'auto', duree = 240, tactile = true, souple = false, memoire = {}, absence = null, travaux = 0 }, juger) {
  T = 0; const M = memoire, Q = [], vu = []; let ap = null, change = 0;
  const q = creerQualite({ memoire: { lire: (k) => M[k] ?? null, ecrire: (k, v) => { M[k] = v; } }, tactile, force: choix, appliquer: (p, n) => { ap = p; change++; vu.push([Math.round(T / 1000), n, +p.pixels.toFixed(2)]); } });
  q.commencer(); if (travaux) q.occuper(true); let libre = !travaux; const pas = 1000 / hz; let avant = 0, images = [], travail = 0, absent = false;
  while (T < duree * 1000) {
    if (!libre && T > travaux * 1000) { libre = true; q.occuper(false); }
    const e = T - avant;
    if (q.attendre(e)) { T += pas; continue; } // (comme la page : l'image sautée ne coûte rien)
    if (absence && !absent && T / 1000 > absence[0]) { absent = true; T = travail = absence[1] * 1000; q.reprendre(); avant = T; continue; } // (comme la page, au retour)
    avant = T; q.mesurer(e); images.push([T, e]);
    const n = q.palier, cout = pause(T / 1000) + (fixe + pixels * ap.pixels ** 2 + effets * [1, 0.85, 0.55, 0.3, 0.27, 0.24, 0.2][n] + formes * [1, 0.9, 0.8, 0.7, 0.6, 0.52, 0.45][n]) * chaud(T / 1000) * (libre ? 1 : 3) * (0.92 + alea() * 0.16) * (alea() < 0.01 ? 1.5 : 1);
    // (l'image attend l'écran ; souple : une image d'avance)
    if (souple) { travail = Math.max(travail, T) + cout; T = Math.max(T + Math.max(bride, pas), Math.ceil((travail - pas) / pas - 0.02) * pas); } else T += Math.max(bride, Math.ceil(cout / pas - 0.02) * pas);
  }
  const fin = images.filter((i) => i[0] > (duree - 60) * 1000), ips = fin.length / 60, pire = Math.min(...Array.from({ length: Math.floor(duree / 2) - 10 }, (_, k) => images.filter((i) => i[0] >= 20000 + k * 2000 && i[0] < 22000 + k * 2000).length / 2)), derniers = vu.filter((v) => v[0] > duree - 60).length;
  const r = { ips, pire, changements: change - 1, derniers, palier: q.palier, finesse: +q.finesse.toFixed(2) }, bon = juger(r);
  console.log(bon ? 'ok ' : 'NON', nom.padEnd(52), `${ips.toFixed(0)} images/s à la fin (pire fenêtre de 2 s après 20 s : ${pire.toFixed(0)}) | palier ${r.palier}, finesse ${Math.round(r.finesse * 100)} % | ${r.changements} réglages, ${derniers} dans la dernière minute |`, vu.map((v) => `${v[0]}s:${v[1]}/${Math.round(v[2] * 100)}`).join(' ').slice(0, 170));
  return bon;
}
const L = [
  jouer('un bon téléphone (60 Hz)', { fixe: 4, pixels: 5, effets: 3 }, (r) => r.changements === 0 && r.ips > 58),
  jouer('un écran à 120 Hz', { fixe: 4, pixels: 5, effets: 3, hz: 120 }, (r) => r.changements === 0 && r.ips > 55),
  jouer('un téléphone moyen', { fixe: 9, pixels: 9, effets: 12 }, (r) => r.ips >= 29 && r.derniers <= 1),
  jouer('un téléphone modeste, la finesse suffit', { fixe: 14, pixels: 20, effets: 14 }, (r) => r.ips >= 29 && r.finesse >= 0.75 && r.derniers <= 2),
  jouer('un téléphone très modeste', { fixe: 16, pixels: 40, effets: 25 }, (r) => r.ips >= 29 && r.derniers <= 2),
  jouer('il chauffe pendant deux minutes, puis refroidit', { fixe: 9, pixels: 18, effets: 7, chaud: (t) => (t > 40 && t < 160 ? 1.5 : 0.62), duree: 330 }, (r) => r.ips > 50 && r.finesse >= 0.85),
  jouer('freiné par les formes, comme le S20 FE', { fixe: 9, pixels: 3, effets: 6, formes: 38, souple: true }, (r) => r.ips >= 29 && r.finesse >= 0.95 && r.derniers <= 1),
  jouer('de même, juste au-dessus de 33 ms', { fixe: 9, pixels: 3, effets: 6, formes: 48, souple: true, duree: 400 }, (r) => r.ips >= 29 && r.finesse >= 0.7 && r.derniers <= 2),
  jouer('très lent, freiné par les formes', { fixe: 12, pixels: 4, effets: 40, formes: 60, souple: true }, (r) => r.finesse >= 0.85 && r.palier === 6 && r.derniers <= 3),
  jouer('freiné par le calcul du jeu', { fixe: 40, pixels: 2, effets: 2, souple: true }, (r) => r.finesse >= 0.95 && r.derniers <= 2),
  jouer('freiné par ses points', { fixe: 9, pixels: 38, effets: 10, souple: true }, (r) => r.ips >= 29 && r.finesse < 0.95 && r.derniers <= 2),
  jouer('entre 30 et 42 : 30 toutes rondes', { fixe: 14, pixels: 9, effets: 14, souple: true }, (r) => r.ips > 29 && r.ips < 31 && r.derniers <= 2),
  jouer('un seul ralentissement (une pause de 200 ms)', { fixe: 4, pixels: 5, effets: 3, pause: (t) => (t > 30 && t < 30.02 ? 200 : 0) }, (r) => r.changements === 0 && r.ips > 58),
  jouer('une pause de 120 ms toutes les 10 s', { fixe: 4, pixels: 5, effets: 3, pause: (t) => (t % 10 < 0.02 ? 120 : 0) }, (r) => r.changements === 0),
  // (un Galaxy S21 à Beppu, le 30/12/2026 : dix minutes à refaire le même tour ; à l'entrée de la grande rue, trois secondes lentes par tour de 66 s. L'image finissait à moitié de ses points, pour rien)
  jouer('un passage lent, trois secondes par minute (S21, Beppu)', { fixe: 9, pixels: 4, effets: 4, formes: 14, souple: true, pause: (t) => (t > 130 && t % 66 < 3 ? 26 : 0), duree: 600 }, (r) => r.ips >= 29 && r.finesse === 1 && r.palier <= 5 && r.derniers <= 1),
  jouer('de même, qui dure dix secondes : là, on allège', { fixe: 9, pixels: 14, effets: 4, formes: 14, souple: true, pause: (t) => (t > 130 && t % 40 < 14 ? 24 : 0), duree: 600 }, (r) => r.ips >= 24 && r.palier === 6 && r.derniers <= 3),
  // (le même, le 30/12 au soir : il repartait du plus bas, laissé là par la visite d'avant, et y restait dix minutes, à 30 images par seconde, alors qu'il en tient plus de 50 au palier 3)
  jouer('reparti du plus bas, alors qu’il a de la marge (S21)', { fixe: 6, pixels: 3, effets: 3, formes: 8, souple: true, pause: (t) => (t % 66 < 3 ? 14 : 0), duree: 600, memoire: { baladeAuto: JSON.stringify({ n: 6, crans: 8, pose: true, marge: false, quand: Date.now() - 6e5 }) } }, (r) => r.ips > 50 && r.finesse === 1 && r.palier <= 3 && r.changements <= 8),
  jouer('encombré à l’arrivée, reparti du plus bas (S21)', { fixe: 6, pixels: 3, effets: 3, formes: 8, souple: true, travaux: 15, duree: 300, memoire: { baladeAuto: JSON.stringify({ n: 6, crans: 4, pose: false, marge: true, quand: Date.now() - 6e5 }) } }, (r) => r.ips > 50 && r.finesse === 1 && r.palier <= 3 && r.derniers <= 1),
  jouer('l’écran éteint deux minutes, au milieu', { fixe: 4, pixels: 5, effets: 3, absence: [40, 160] }, (r) => r.changements === 0 && r.ips > 58),
  jouer('économie d’énergie : bridé à 30', { fixe: 4, pixels: 5, effets: 3, bride: 33.33 }, (r) => r.ips > 29 && r.palier <= 1 && r.finesse === 1),
  jouer('un bon téléphone, encombré vingt secondes à l’ouverture', { fixe: 5, pixels: 6, effets: 4, travaux: 20 }, (r) => r.palier <= 3 && r.finesse === 1 && r.ips > 55 && r.derniers === 0),
  jouer('très encombré, une seule tranche suffit à tout descendre', { fixe: 9, pixels: 6, effets: 6, travaux: 12, souple: true }, (r) => r.palier <= 3 && r.ips > 50),
  jouer('comme le S20 FE, encombré quarante secondes', { fixe: 9, pixels: 3, effets: 6, formes: 38, souple: true, travaux: 40 }, (r) => r.ips >= 29 && r.derniers <= 1),
  jouer('à l’aise allégé, pas au palier 3 : on réessaie, rarement', { fixe: 1, pixels: 1, effets: 10, formes: 20, travaux: 15, duree: 900 }, (r) => r.ips > 50 && r.derniers <= 2 && r.palier === 6 && r.finesse === 1 && r.changements <= 14),
  jouer('juste à la limite (va-et-vient ?)', { fixe: 11, pixels: 22, effets: 6 }, (r) => r.ips >= 29 && r.derniers <= 2),
  jouer('Économie sur un bon téléphone (60 Hz)', { fixe: 3, pixels: 4, effets: 2, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 31),
  jouer('Économie, écran à 120 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 120, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 31),
  jouer('Économie, écran à 90 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 90, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 31),
  jouer('Économie, écran à 75 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 75, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 38),
  jouer('Économie, écran à 144 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 144, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 38),
];
{
  // les visites suivantes : on repart de là où l'on s'était arrêté, sans refaire tout le chemin
  const m = {}, lent = { fixe: 9, pixels: 3, effets: 6, formes: 48, souple: true, memoire: m };
  jouer('une première visite', lent, () => true);
  L.push(jouer('la visite suivante du même téléphone', lent, (r) => r.ips >= 29 && r.changements <= 6 && r.finesse >= 0.75));
  L.push(jouer('une troisième visite : on ne réessaie pas plus haut', lent, (r) => r.ips >= 28 && r.changements <= 6 && r.pire >= 26));
  L.push(jouer('le même, devenu rapide (il a refroidi)', { ...lent, formes: 8 }, (r) => r.ips > 50 || r.changements > 0));
}
process.exit(L.every(Boolean) ? 0 : 1);
