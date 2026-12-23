// La qualité automatique (site/balade/qualite.js) face à des appareils simulés : elle se stabilise, sans va-et-vient, au-dessus de 30 images par seconde quand c'est possible.
//   node outils/balade/qualite.mjs            (V2, lot 3, 2026-12-23)
import { creerQualite, PALIERS } from '../../site/balade/qualite.js';
let T = 0; Object.defineProperty(globalThis, 'performance', { value: { now: () => T }, configurable: true }); globalThis.document = { hidden: false };
let graine = 7; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
/** fixe : ms par image quoi qu'on dessine ; pixels : ms à pleine finesse ; effets : ms des effets au palier 0 ; hz : l'écran ; chaud(t) : le ralentissement à la seconde t. */
function jouer(nom, { fixe, pixels, effets, hz = 60, chaud = () => 1, bride = 0, choix = 'auto', duree = 240, tactile = true }, juger) {
  T = 0; const M = {}, Q = [], vu = []; let ap = null, change = 0;
  const q = creerQualite({ memoire: { lire: (k) => M[k] ?? null, ecrire: (k, v) => { M[k] = v; } }, tactile, force: choix, appliquer: (p, n) => { ap = p; change++; vu.push([Math.round(T / 1000), n, +p.pixels.toFixed(2)]); } });
  q.commencer(); const pas = 1000 / hz; let avant = 0, images = [];
  while (T < duree * 1000) {
    const n = q.palier, part = [1, 0.85, 0.55, 0.3, 0.27, 0.24, 0.2][n], cout = (fixe + pixels * ap.pixels ** 2 + effets * part) * chaud(T / 1000) * (0.92 + alea() * 0.16) * (alea() < 0.01 ? 1.5 : 1);
    T += Math.max(bride, Math.ceil(cout / pas - 0.02) * pas); // (l'image attend l'écran)
    const e = T - avant; if (q.attendre(e)) continue; avant = T; q.mesurer(e); images.push([T, e]);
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
  jouer('économie d’énergie : bridé à 30', { fixe: 4, pixels: 5, effets: 3, bride: 33.33 }, (r) => r.ips > 29 && r.palier <= 1 && r.finesse === 1),
  jouer('juste à la limite (va-et-vient ?)', { fixe: 11, pixels: 22, effets: 6 }, (r) => r.ips >= 29 && r.derniers <= 2),
  jouer('Économie sur un bon téléphone (60 Hz)', { fixe: 3, pixels: 4, effets: 2, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 31),
  jouer('Économie, écran à 120 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 120, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 31),
  jouer('Économie, écran à 90 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 90, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 31),
  jouer('Économie, écran à 75 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 75, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 38),
  jouer('Économie, écran à 144 Hz', { fixe: 3, pixels: 4, effets: 2, hz: 144, choix: 'eco' }, (r) => r.ips > 29 && r.ips < 38),
];
process.exit(L.every(Boolean) ? 0 : 1);
