// Les sons du temps vivant (2026-12-23), sans les écouter : leur niveau à côté de la rivière et du vent, la couture de la boucle, les pointes. node outils/balade/sons_pluie.mjs [dossier-des-wav]
import { readFileSync, writeFileSync } from 'node:fs';
import { fabriquer } from '../../site/balade/bruitage-calcul.js';
const src = readFileSync(new URL('../../site/balade/bruitage.js', import.meta.url), 'utf8'), vol = (n) => Number(src.match(new RegExp(`\\b${n}: \\[?([0-9.]+)`))?.[1]);  // (ventDoux : [au calme, en rafale] ; au calme)
const sr = 44100, dB = (x) => (20 * Math.log10(Math.max(1e-9, x))).toFixed(1), rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
let defauts = 0;
for (const [quoi, nom] of [['boucle/riviere', 'riviere'], ['boucle/ventDoux', 'ventDoux'], ['boucle/pluie', 'pluie'], ['boucle/pluieToit', 'pluieToit'], ['oiseau/clapot', 'clapot'], ['oiseau/souffle', 'souffle'], ['oiseau/toc', 'toc']]) {
  const t0 = performance.now(), C = fabriquer(quoi, sr), x = C[0], ms = performance.now() - t0, V = vol(nom);
  let pic = 0, saut = 0; for (let i = 0; i < x.length; i++) { pic = Math.max(pic, Math.abs(x[i])); if (i) saut = Math.max(saut, Math.abs(x[i] - x[i - 1])); }
  const boucle = quoi.startsWith('boucle'), couture = Math.abs(x[0] - x[x.length - 1]), n = Math.round(sr * 0.4), debut = rms(x, 0, n), milieu = rms(x, x.length >> 1, (x.length >> 1) + n), fin = rms(x, x.length - n);
  const net = !boucle || (couture <= saut * 1.05 && Math.abs(20 * Math.log10(debut / fin)) < 3);
  // (une boucle a une valeur efficace de 1 : c'est sa pointe à l'écoute qui compte ; plus de 17 dB au-dessus d'elle, une goutte isolée revient à chaque tour comme un tic)
  const tic = boucle && 20 * Math.log10(pic / rms(x)) > 17;
  if (!net || tic || pic * V > 0.5 || x.some(Number.isNaN)) defauts++;
  console.log(`${nom.padEnd(10)} ${(x.length / sr).toFixed(1)} s × ${C.length} | calcul ${ms.toFixed(0)} ms | volume ${V} | niveau entendu ${dB(rms(x) * V)} dB, pointe ${dB(pic * V)} dB | couture ${couture.toFixed(3)} (saut ordinaire le plus fort ${saut.toFixed(3)}) | début ${dB(debut)}, milieu ${dB(milieu)}, fin ${dB(fin)} dB ${net ? 'ok' : 'À VOIR'}${tic ? ' TIC' : ''}`);
  if (process.argv[2]) { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => b.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32767, 44 + i * 2)); writeFileSync(`${process.argv[2]}/${nom}.wav`, b); }
}
console.log('défauts :', defauts);
