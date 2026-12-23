// Le carnet du voyageur montre tous les lieux : leur nom, leurs tampons, leurs textes de tampons. Jusqu'au 2026-12-23, il fallait pour cela charger le code des
// dix-sept lieux à chaque visite (1,5 Mo compressé sur 2,2). Ce programme recopie dans site/balade/lieux-infos.js ce que le jeu demande aux AUTRES lieux ; le code
// d'un lieu n'est plus chargé que lorsqu'on y va.
//   node outils/balade/infos_lieux.mjs           écrit site/balade/lieux-infos.js (à relancer quand les « infos » ou les textes de tampons d'un lieu changent)
//   node outils/balade/infos_lieux.mjs --verifier   dit seulement s'il est à jour (code de sortie 1 sinon)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const B = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../site/balade'), F = path.join(B, 'lieux-infos.js');
const LIEUX = ['itsukushima', 'aogashima', 'gokayama', 'himeji', 'takachiho', 'kinkakuji', 'beppu', 'motonosumi', 'sanjubutsu', 'udo', 'yakushima', 'tottori', 'tsubosaka', 'iiyama', 'dogo', 'isaniwa', 'nagoro'];
const o = {};
for (const id of LIEUX) o[id] = (await import(pathToFileURL(path.join(B, id + '.js')))).infos;
if (process.argv.includes('--cles')) { for (const id of LIEUX) console.log(id, Object.keys(o[id]).join(' '), '| textes :', Object.keys(o[id].textes).join(' '), '|', Object.keys(o[id].textes.fr || {}).join(' ').slice(0, 300)); process.exit(0); }
const CLES = ['id', 'carte', 'video', 'nom', 'nomCourt', 'nomJa', 'phrase', 'tampons', 'role'];
const lignes = LIEUX.map((id) => {
  const L = o[id], t = {};
  for (const l of Object.keys(L.textes)) t[l] = { tampons: L.textes[l].tampons };
  const q = {};
  for (const c of CLES) if (L[c] !== undefined) q[c] = L[c];
  // (rien qui ne se recopie pas : une fonction dans les infos passerait inaperçue)
  const sans = (v, ou) => { if (typeof v === 'function') throw new Error(`${id} : ${ou} est une fonction`); if (v && typeof v === 'object') for (const c in v) sans(v[c], ou + '.' + c); };
  sans(q, 'infos'); sans(t, 'textes');
  return `  ${id}: ${JSON.stringify({ ...q, textes: t })},`;
});
const texte = `// Fabriqué par outils/balade/infos_lieux.mjs : ne pas modifier à la main. Ce que le carnet demande aux lieux où l'on n'est pas (leur nom, leurs tampons) ;
// le code d'un lieu n'est chargé que lorsqu'on y va (balade.js).
export const INFOS = {\n${lignes.join('\n')}\n};\n`;
const avant = existsSync(F) ? readFileSync(F, 'utf8').replace(/\r\n/g, '\n') : '';
if (process.argv.includes('--verifier')) { console.log(avant === texte ? 'lieux-infos.js : à jour' : 'lieux-infos.js : À REFAIRE (node outils/balade/infos_lieux.mjs)'); process.exit(avant === texte ? 0 : 1); }
if (avant !== texte) writeFileSync(F, texte);
console.log(avant === texte ? 'déjà à jour' : 'écrit', Math.round(texte.length / 1024), 'Ko');
