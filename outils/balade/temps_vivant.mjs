// L'heure et la météo de la balade (site/balade/temps-vivant.js), essayées seules, sans navigateur.  node outils/balade/temps_vivant.mjs
import { allureDe, CLIMAT, creerTemps, lumiereDe, permis, phaseDe, TEMPS } from '../../site/balade/temps-vivant.js';

let rate = 0;
const verifier = (nom, ok, detail = '') => { console.log(`${ok ? '  oui' : '  NON'}  ${nom}${detail ? '  (' + detail + ')' : ''}`); if (!ok) rate++; };

// le tour de cadran : 40 minutes de jeu, dont 4 d'aube et 4 de crépuscule
const T = creerTemps({ graine: 1, heure: 9 }), duree = { aube: 0, jour: 0, crepuscule: 0, nuit: 0 };
let t = 0;
do { duree[phaseDe(T.E.heure)] += 0.1; T.avancer(0.1); t += 0.1; } while (T.E.jours === 0 || T.E.heure < 9);
verifier('un tour de cadran dure 40 minutes', Math.abs(t / 60 - 40) < 0.05, (t / 60).toFixed(2));
verifier('4 min d’aube, 16 de jour, 4 de crépuscule, 16 de nuit', Math.abs(duree.aube / 60 - 4) < 0.05 && Math.abs(duree.crepuscule / 60 - 4) < 0.05 && Math.abs(duree.jour / 60 - 16) < 0.05, JSON.stringify(Object.fromEntries(Object.entries(duree).map(([k, v]) => [k, +(v / 60).toFixed(2)]))));

// la lumière : aucun saut d'une image à l'autre, jamais le soleil et la lune ensemble
let saut = 0, quoi = '', deux = 0;
for (let h = 0, a = lumiereDe(0); h < 24; ) {
  const pas = allureDe(h) / 30; h += pas;
  const b = lumiereDe(h % 24);
  for (const k of ['nuit', 'or', 'bleu', 'soleil', 'lune', 'lampes']) if (Math.abs(b[k] - a[k]) > saut) { saut = Math.abs(b[k] - a[k]); quoi = `${k} à ${h.toFixed(2)} h`; }
  // (le soleil change de côté quand il est couché)
  if (Math.abs(b.course - a.course) > 0.02 && Math.max(a.soleil, b.soleil) > 0) { saut = 1; quoi = `course à ${h.toFixed(2)} h`; }
  if (b.soleil > 0 && b.lune > 0) deux++;
  a = b;
}
verifier('la lumière change sans saut (moins de 0,5 % par image à 30 images/s)', saut < 0.005, `${(saut * 100).toFixed(3)} %, ${quoi}`);
verifier('le soleil et la lune jamais ensemble', deux === 0);
verifier('en plein jour, la lumière du lieu telle quelle', [9, 11, 13, 15].every((h) => { const l = lumiereDe(h); return !l.nuit && !l.or && !l.bleu && l.soleil === 1 && !l.lampes && l.course === 0; }));
verifier('la nuit, la nuit du jeu telle quelle', [20.5, 23, 2, 4].every((h) => { const l = lumiereDe(h); return l.nuit === 1 && !l.or && !l.bleu && l.lune === 1 && l.lampes === 1; }));

// la météo : la même graine rejoue la même suite ; rien d'interdit ; des épisodes de 3 à 7 minutes ; des passages de 15 à 30 s
const suite = (graine, saison, min = 240) => { const M = creerTemps({ graine, saison }), L = []; let v = -1; for (let s = 0; s < min * 60; s += 0.25) { M.avancer(0.25); if (M.E.temps !== v) { L.push([M.E.temps, s]); v = M.E.temps; } } return L; };
verifier('la même graine, la même météo', JSON.stringify(suite(42, 'printemps')) === JSON.stringify(suite(42, 'printemps')) && JSON.stringify(suite(42, 'printemps')) !== JSON.stringify(suite(43, 'printemps')));
let interdit = 0, court = Infinity, long = 0, deuxPluies = 0;
const parts = {};
for (const saison of Object.keys(CLIMAT)) for (let g = 1; g <= 6; g++) {
  const L = suite(g * 77, saison);
  L.forEach(([temps, s], i) => {
    if (!permis(temps, saison)) interdit++;
    if (i > 0 && i < L.length - 1) { const d = L[i + 1][1] - s; court = Math.min(court, d); long = Math.max(long, d); }
    if (i && TEMPS[temps].pluie && TEMPS[L[i - 1][0]].pluie) deuxPluies++;
    ((parts[saison] ||= {})[temps] ||= 0, parts[saison][temps]++);
  });
}
verifier('ni neige en été, ni averse en plein hiver', interdit === 0);
verifier('des épisodes de 3 à 7 minutes', court >= 179 && long <= 421, `${Math.round(court)} à ${Math.round(long)} s`);
verifier('jamais deux pluies de suite', deuxPluies === 0);
const P = creerTemps({ graine: 5, saison: 'printemps' });
P.imposer('averse');
let debut = null, plein = null, vent = null, s = 0, bond = 0, avant = { ...P.E };
for (; s < 90; s += 1 / 30) { P.avancer(1 / 30); if (P.E.pluie > 0 && debut === null) debut = s; if (P.E.pluie === 1 && plein === null) plein = s; if (P.bourrasque(P.E.secondes) > 0.5 && vent === null) vent = s; for (const k of ['pluie', 'nuages', 'brume', 'mouille', 'flaques']) bond = Math.max(bond, Math.abs(P.E[k] - avant[k])); avant = { ...P.E }; }
verifier('la rafale, puis les gouttes, puis l’averse en 15 à 30 s', vent !== null && vent < debut && plein - debut >= 15 && plein - debut <= 30, `rafale ${vent?.toFixed(1)}, gouttes ${debut?.toFixed(1)}, averse ${plein?.toFixed(1)} s`);
P.imposer('clair');
let sec = null, sansPluie = null;
for (s = 0; s < 400; s += 1 / 30) { P.avancer(1 / 30); if (P.E.pluie === 0 && sansPluie === null) sansPluie = s; if (P.E.flaques === 0 && sec === null) sec = s; }
verifier('l’averse finie en 15 à 30 s, les flaques sèches dans les 4 minutes', sansPluie >= 15 && sansPluie <= 30 && sec > 60 && sec < 240, `${sansPluie?.toFixed(1)} s, ${sec?.toFixed(0)} s`);
verifier('aucun saut (moins de 1 % par image)', bond < 0.01, (bond * 100).toFixed(2) + ' %');
verifier('la neige refusée au printemps', P.imposer('neige') === false && P.E.temps === 'clair');

// à l'arrêt (dialogue, menu, onglet caché), ni l'heure ni la météo n'avancent ; pas de rattrapage
const Q = creerTemps({ graine: 9, heure: 17.5 }), h0 = Q.E.heure, r0 = Q.E.reste;
for (s = 0; s < 600; s += 0.1) Q.avancer(0.1, false);
verifier('à l’arrêt, l’heure et la météo attendent', Q.E.heure === h0 && Q.E.reste === r0);
let fini = 0;
Q.allerA(21, 2.5, () => fini++);
for (s = 0; s < 4; s += 1 / 60) Q.avancer(1 / 60, false);
verifier('attendre le soir : le cadran tourne jusqu’à 21 h, une seule fois', fini === 1 && Math.abs(Q.E.heure - 21) < 0.01, Q.E.heure.toFixed(2));
Q.allerA(9, 2.5, () => fini++); Q.allerA(21, 2.5, () => fini++);
for (s = 0; s < 4; s += 1 / 60) Q.avancer(1 / 60, false);
verifier('deux demandes de suite : aucune promesse oubliée', fini === 3, String(fini));

console.log(Object.entries(parts).map(([k, v]) => `  ${k} : ${Object.entries(v).map(([a, b]) => `${a} ${b}`).join(', ')}`).join('\n'));
console.log(rate ? `${rate} essai(s) raté(s)` : 'tout est bon');
process.exit(rate ? 1 : 0);
