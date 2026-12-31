// Le carnet du voyageur montre tous les lieux : leur nom, leurs tampons, leurs textes de tampons. Jusqu'au 2026-12-23, il fallait pour cela charger le code des
// dix-sept lieux à chaque visite (1,5 Mo compressé sur 2,2). Ce programme recopie dans site/balade/lieux-infos.js ce que le jeu demande aux AUTRES lieux ; le code
// d'un lieu n'est plus chargé que lorsqu'on y va.
//   node outils/balade/infos_lieux.mjs           écrit site/balade/lieux-infos.js (à relancer quand les « infos » ou les textes de tampons d'un lieu changent)
// Il écrit aussi, dans index.html, la liste des fichiers à demander d'un coup (CODE) : à relancer quand un fichier s'ajoute au jeu.
//   node outils/balade/infos_lieux.mjs --verifier   dit seulement s'il est à jour (code de sortie 1 sinon)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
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
// Le code de chaque lieu et celui du moteur, tous les fichiers qu'ils appellent : la page les demande d'un coup (index.html, CODE)
const appels = (f, vus = new Set()) => { if (vus.has(f)) return vus; vus.add(f); for (const [, q] of readFileSync(f, 'utf8').matchAll(/^(?:import|export)\s[^'"]*?from\s+'(\.[^']+)'/gm)) appels(path.resolve(path.dirname(f), q), vus); return vus; };
const court = (f) => path.relative(B, f).replaceAll('\\', '/'), moteurTous = appels(path.join(B, 'balade.js')), moteur = [...moteurTous].map(court);
const trois = readFileSync(path.join(B, 'balade.js'), 'utf8').match(/from '(https:[^']*three\.module[^']*)'/)[1];
const avec = Object.fromEntries(LIEUX.map((id) => [id, [...appels(path.join(B, id + '.js'))].filter((f) => !moteurTous.has(f)).map(court)]));
// (le style doux : ce que Blender a sculpté pour ce lieu, que son code ne demandait qu'une fois lu — une demi-seconde d'attente sur un téléphone en 4G, 2026-12-26 — et le monde vivant)
const sculptes = (id) => [...readFileSync(path.join(B, id + '.js'), 'utf8').matchAll(/import\('(\.\/(?:sculptures|arbres|lampes|fontaines)[^']*)'\)/g)].map(([, q]) => path.resolve(B, q));
const vivant = [...appels(path.join(B, 'vie.js'))].filter((f) => !moteurTous.has(f)).map(court);
const doux = Object.fromEntries(LIEUX.map((id) => [id, [...new Set(sculptes(id).flatMap((f) => [...appels(f)]).filter((f) => !moteurTous.has(f)).map(court))].filter((f) => !avec[id].includes(f) && !vivant.includes(f))]));
// (le cœur de three.js : three.module.min.js demande three.core.js, 1,4 Mo ; la page lui donne three.core.min.js, le même en réduit — vérifié pour la 0.186.1 : les 447 mêmes noms ; à
// revérifier en changeant de version)
const COEUR = trois.replace('three.module.min.js', 'three.core.min.js'), carte = `<script type="importmap">${JSON.stringify({ imports: { [trois.replace('three.module.min.js', 'three.core.js')]: COEUR } })}</script>`;
// L'empreinte du code qui fabrique le décor de chaque lieu (chantier-ouvrier.js garde ce décor d'une visite à l'autre) : elle change dès qu'un de ses fichiers change, et le décor gardé est refait
const OUVRIER = [...readFileSync(path.join(B, 'chantier-ouvrier.js'), 'utf8').matchAll(/import\('(\.[^']+)'\)/g)].map(([, f]) => path.resolve(B, f));
const empreintes = Object.fromEntries(LIEUX.map((id) => {
  const vus = new Set([path.join(B, 'chantier-ouvrier.js')]), h = createHash('sha256').update(trois);
  for (const f of [...OUVRIER, path.join(B, id + '.js')]) appels(f, vus);
  // (un ouvrier ne lit que le cœur de three.js : un fichier qui demande le moteur entier lui en fait lire un second, 1,8 Mo, à chacun des trois ; trouvé le 28/12/2026)
  for (const f of vus) if (/from '[^']*three\.module/.test(readFileSync(f, 'utf8'))) { console.error(`${court(f)} : lu par les ouvriers, il ne doit pas importer three.module (chantier-ouvrier.js)`); process.exit(1); }
  for (const f of sculptes(id)) vus.add(f); // (preparer : ce que Blender a sculpté)
  for (const f of [...vus].sort()) h.update(court(f)).update(readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
  return [id, h.digest('hex').slice(0, 12)];
}));
const PAGE = path.join(B, 'index.html'), page = readFileSync(PAGE, 'utf8'), ligne = `const CODE = ${JSON.stringify({ moteur: [trois, COEUR, ...moteur], avec, vivant, doux, empreintes }).replaceAll('"', "'")};`;
const pageNeuve = page.replace(/const CODE = \{.*\};/, () => ligne).replace(/<script type="importmap">.*<\/script>/, () => carte), pageBonne = page === pageNeuve;
const texte = `// Fabriqué par outils/balade/infos_lieux.mjs : ne pas modifier à la main. Ce que le carnet demande aux lieux où l'on n'est pas (leur nom, leurs tampons) ;
// le code d'un lieu n'est chargé que lorsqu'on y va (balade.js).
export const INFOS = {\n${lignes.join('\n')}\n};\n`;
const avant = existsSync(F) ? readFileSync(F, 'utf8').replace(/\r\n/g, '\n') : '';
if (process.argv.includes('--verifier')) { const bon = avant === texte && pageBonne; console.log(bon ? 'lieux-infos.js, index.html : à jour' : 'lieux-infos.js, index.html : À REFAIRE (node outils/balade/infos_lieux.mjs)'); process.exit(bon ? 0 : 1); }
if (avant !== texte) writeFileSync(F, texte);
if (!pageBonne) writeFileSync(PAGE, pageNeuve);
console.log(avant === texte ? 'déjà à jour' : 'écrit', Math.round(texte.length / 1024), 'Ko');
