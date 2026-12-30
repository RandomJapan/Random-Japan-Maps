// ================================================================
//  Les tenues : ce que le voyageur porte (un couvre-chef, des lunettes…). On gagne une pièce en trouvant tous les
//  tampons d'un lieu : une récompense, pour donner envie de les chercher (demandé par le propriétaire le
//  2026-10-23). Le 2026-10-23, d'autres s'achètent au marchand avec les koban des secrets (tresors.js) : des tenues
//  entières, ce qu'on laisse sous ses pas, ce que porte le compagnon. La garde-robe (balade.js) les essaie sur le
//  voyageur, vu de face. Ce module dit les pièces, celles qui sont gagnées (d'après le carnet et les achats : rien
//  d'autre à garder), ce que chaque voyageur porte
//  (localStorage.baladeTenue) et les récompenses déjà annoncées (localStorage.baladeTenuesVues), et dessine leurs
//  icônes. Leurs formes en 3D : personnages.js (creerHeros, porter).
//  (2026-11-22) Les pièces d'hiver du calendrier de l'Avent de la carte (noel.js, noel-carte.js) : l'écharpe rouge, les
//  lunettes flocons, le sac de cadeaux, la lanterne, le bonnet de Père Noël. La carte les écrit dans localStorage.noelTenue
//  quand on ouvre leur case (le bonnet : les six Jizō du 24) ; ici, on les lit. En mode développeur, on les a toutes.
// ================================================================
import { lireTampons } from './carnet.js';
import { aAchete } from './tresors.js';

// (le 2026-10-23, des pièces qu'on achète au marchand avec les koban des secrets, tresors.js : achat ; et trois places
// de plus : la tenue entière, ce qu'on laisse sous ses pas, ce que porte le compagnon ; puis, avec Gokayama, ce qu'on
// porte sur le dos : le sac, ou le mino, la cape de paille ; avec Takachiho, ce qu'on porte au cou : le collier de magatama ;
// avec Kinkaku-ji, sur le dos encore : les ailes du phénix, des plumes d'or qui s'ouvrent quand on court ; avec Udo, la
// cape en plumes de cormoran, dont le bas se soulève quand on court ; le 2026-11-03, ce qu'on tient à la main : l'ombrelle de Shan-shan, qu'on peut porter avec une cape, ou le sac)
export const PLACES = ['tete', 'yeux', 'habit', 'dos', 'main', 'cou', 'pas', 'compagnon'];
/**
 * Les pièces, par place (une seule pièce par place à la fois) ; lieu : le lieu dont il faut tous les tampons ; achat :
 * l'article du marchand qui la débloque (tresors.js) ; sans l'un ni l'autre : dès le départ. 'defaut' : la casquette du
 * garçon, le chapeau de paille de la fille.
 */
export const PIECES = [
  { id: 'defaut', place: 'tete' },
  { id: 'nue', place: 'tete' },
  { id: 'bois', place: 'tete', lieu: 'itsukushima' },
  { id: 'heron', place: 'tete', lieu: 'himeji' },
  { id: 'cornes', place: 'tete', lieu: 'beppu' },
  { id: 'renard', place: 'tete', lieu: 'motonosumi' },
  // (la serviette des baigneurs, pliée sur la tête : les cinq tampons de Dōgo Onsen, 2026-12-07)
  { id: 'serviette', place: 'tete', lieu: 'dogo' },
  { id: 'kabuto', place: 'tete', achat: 'armure' },
  // (noel : le nom de la pièce dans noelTenue, la liste des pièces d'hiver que donne le calendrier de l'Avent de la carte)
  { id: 'bonnetNoel', place: 'tete', noel: 'bonnet' },
  { id: 'aucune', place: 'yeux' },
  { id: 'etoiles', place: 'yeux', lieu: 'aogashima' },
  { id: 'masque', place: 'yeux', achat: 'masque' },
  // (le masque du grand tengu de Narazawa : les cinq tampons de la fête de la neige d'Iiyama, 2026-11-20)
  { id: 'tengu', place: 'yeux', lieu: 'iiyama' },
  { id: 'flocons', place: 'yeux', noel: 'lunettes' },
  { id: 'habit-defaut', place: 'habit' },
  { id: 'happi', place: 'habit', achat: 'happi' },
  { id: 'yukata', place: 'habit', achat: 'yukata' },
  { id: 'kimonoOr', place: 'habit', achat: 'kimonoOr' },
  { id: 'armure', place: 'habit', achat: 'armure' },
  { id: 'sac', place: 'dos' },
  { id: 'mino', place: 'dos', lieu: 'gokayama' },
  { id: 'ailes', place: 'dos', lieu: 'kinkakuji' },
  { id: 'cormoran', place: 'dos', lieu: 'udo' },
  // (avec : la capuche ne se lève que sans chapeau ni masque : la mettre enlève le chapeau, qu'on peut remettre ; la capuche retombe alors dans le dos)
  { id: 'loup', place: 'dos', lieu: 'yakushima', avec: ['nue'] },
  // (le petit épouvantail porté sur le dos : les cinq tampons de Nagoro, 2026-12-16)
  { id: 'kakashi', place: 'dos', lieu: 'nagoro' },
  // (l'arc et le carquois de Hachiman, le dieu des archers : les cinq tampons du sanctuaire Isaniwa, 2026-12-30, à la place d'une flèche tenue à la main)
  { id: 'carquois', place: 'dos', lieu: 'isaniwa' },
  { id: 'hotte', place: 'dos', noel: 'sac' },
  { id: 'main-rien', place: 'main' },
  { id: 'ombrelle', place: 'main', lieu: 'tottori' },
  { id: 'shamisen', place: 'main', lieu: 'tsubosaka' },
  { id: 'lanterne', place: 'main', noel: 'lanterne' },
  { id: 'cou-rien', place: 'cou' },
  { id: 'magatama', place: 'cou', lieu: 'takachiho' },
  { id: 'yamabushi', place: 'cou', lieu: 'sanjubutsu' },
  { id: 'echarpe', place: 'cou', noel: 'echarpe' },
  { id: 'trace-aucune', place: 'pas' },
  { id: 'trace-petales', place: 'pas', achat: 'traces' },
  { id: 'trace-etoiles', place: 'pas', achat: 'traces' },
  { id: 'trace-feuilles', place: 'pas', achat: 'traces' },
  { id: 'cp-defaut', place: 'compagnon' },
  { id: 'cp-bandana', place: 'compagnon', achat: 'accessoires' },
  { id: 'cp-chapeau', place: 'compagnon', achat: 'accessoires' },
  { id: 'cp-grelot', place: 'compagnon', achat: 'accessoires' },
];
const PAR_DEFAUT = { tete: 'defaut', yeux: 'aucune', habit: 'habit-defaut', dos: 'sac', main: 'main-rien', cou: 'cou-rien', pas: 'trace-aucune', compagnon: 'cp-defaut' };
const CLE = 'baladeTenue', CLE_VUES = 'baladeTenuesVues';

const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée */ } };

export const piece = (id) => PIECES.find((p) => p.id === id);
/** La récompense des tampons du lieu (ou null). */
export const recompense = (lieu) => PIECES.find((p) => p.lieu === lieu) || null;
/** Une pièce d'hiver donnée par le calendrier de l'Avent de la carte (noelTenue), pour de vrai (pas en mode développeur). */
export const offerte = (p) => !!p.noel && lire('noelTenue', []).includes(p.noel);
const enDev = () => { try { return localStorage.getItem('modeDev') === 'oui'; } catch { return false; } };
/** total(lieu) : le nombre de tampons du lieu. Une pièce est gagnée quand tous les tampons de son lieu sont dans le carnet. */
export function gagnee(p, total) {
  if (p.achat) return aAchete(p.achat);
  // (une pièce d'hiver : donnée par le calendrier ; en mode développeur (la clé de la carte), toutes, pour les essayer)
  if (p.noel) return offerte(p) || enDev();
  if (!p.lieu) return true;
  const n = (lireTampons()[p.lieu] || []).length, t = total(p.lieu);
  return t > 0 && n >= t;
}

/** Ce que porte le voyageur sorte ({ tete, yeux }) : une pièce qui n'est plus gagnée (carnet effacé) redevient celle de départ. */
export function lireTenue(sorte, total) {
  const t = { ...PAR_DEFAUT, ...(lire(CLE, {})[sorte] || {}) };
  for (const place of PLACES) {
    const p = piece(t[place]);
    if (!p || p.place !== place || !gagnee(p, total)) t[place] = PAR_DEFAUT[place];
  }
  return t;
}
export function ecrireTenue(sorte, tenue) {
  const tout = lire(CLE, {});
  tout[sorte] = tenue;
  ecrire(CLE, tout);
}

/** Les pièces gagnées dont on n'a pas encore annoncé la récompense (une pièce d'hiver : seulement si le calendrier l'a
 *  vraiment donnée ; en mode développeur, elles sont dans la garde-robe sans être annoncées). */
export const nouvelles = (total) => PIECES.filter((p) => ((p.lieu && gagnee(p, total)) || offerte(p)) && !lire(CLE_VUES, []).includes(p.id));
export function marquerVue(id) {
  const v = lire(CLE_VUES, []);
  if (!v.includes(id)) { v.push(id); ecrire(CLE_VUES, v); }
}

// ---------------------------------------------------------------- Les icônes (48 × 48, à l'encre comme le reste)
const ENCRE = '#3a3236';
/** Une étoile à cinq branches (centre cx, cy ; rayons R et r), pointe en haut. */
function etoile(cx, cy, R, r) {
  const p = [];
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5, l = k % 2 ? r : R;
    p.push(`${(cx + Math.sin(a) * l).toFixed(1)} ${(cy - Math.cos(a) * l).toFixed(1)}`);
  }
  return `M${p.join(' L')} Z`;
}
/** Un rond festonné (un pompon de coton) : n bosses autour du centre (cx, cy), de rayon r hors tout. */
function festons(cx, cy, r, n = 8) {
  const p = (k) => { const a = (k / n) * 2 * Math.PI - Math.PI / 2; return `${(cx + Math.cos(a) * r * 0.8).toFixed(2)} ${(cy + Math.sin(a) * r * 0.8).toFixed(2)}`; };
  let d = `M${p(0)}`;
  for (let k = 1; k <= n; k++) d += ` A${(r * 0.34).toFixed(2)} ${(r * 0.34).toFixed(2)} 0 0 1 ${p(k)}`;
  return `${d} Z`;
}
// un trait épais en deux couches : l'encre dessous, la couleur dessus
const trait = (d, c, l) => `<path d="${d}" fill="none" stroke="${ENCRE}" stroke-width="${l + 2.6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"/>`;
const BOIS_D = 'M17 25 L13.5 14 L9 7 M13.5 14 L17 7.5 M15.2 19.5 L20 14';

const DESSINS = {
  defautGarcon: `<path d="M9 31 Q9 14 24 13 Q38 14 39 29 Z" fill="#2f9aa0" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M33 28 Q42 28 45.5 32 Q38 34.5 30 32 Z" fill="#24797e" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="23" cy="22" r="5" fill="#fff" stroke="${ENCRE}" stroke-width="1.6"/><path d="M20.4 24 L23 19.2 L25.6 24 Z" fill="#d8452e"/>
    <circle cx="23" cy="12.4" r="2.2" fill="#2f9aa0" stroke="${ENCRE}" stroke-width="1.6"/>`,
  defautFille: `<ellipse cx="24" cy="31" rx="20.5" ry="7" fill="#fff0cf" stroke="${ENCRE}" stroke-width="2.4"/>
    <path d="M13 30 Q13 14 24 14 Q35 14 35 30 Z" fill="#fff0cf" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M13.4 24.5 Q24 27.5 34.6 24.5 L34.8 29 Q24 32 13.2 29 Z" fill="#e0453a" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="30.5" cy="26.6" r="3.2" fill="#fff" stroke="${ENCRE}" stroke-width="1.3"/><circle cx="30.5" cy="26.6" r="1.3" fill="#f2c443"/>`,
  nue: `<circle cx="24" cy="27" r="13" fill="#ffdcbc" stroke="${ENCRE}" stroke-width="2.4"/>
    <path d="M11.2 26 Q10.5 13 24 13 Q37.5 13 36.8 26 Q31 19 24 20 Q17 19 11.2 26 Z" fill="#553a2a" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18.5 14.5 L20 6.5 L24 13 L28.5 7 L29.5 15" fill="#553a2a" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="19.5" cy="29" r="1.9" fill="${ENCRE}"/><circle cx="28.5" cy="29" r="1.9" fill="${ENCRE}"/>`,
  bois: `${trait('M9 37 Q24 13 39 37', '#8a5a3a', 3.4)}
    <ellipse cx="10.5" cy="27" rx="6" ry="3" transform="rotate(-28 10.5 27)" fill="#b98250" stroke="${ENCRE}" stroke-width="1.8"/>
    <ellipse cx="37.5" cy="27" rx="6" ry="3" transform="rotate(28 37.5 27)" fill="#b98250" stroke="${ENCRE}" stroke-width="1.8"/>
    ${trait(BOIS_D, '#e2c596', 3)}<g transform="translate(48 0) scale(-1 1)">${trait(BOIS_D, '#e2c596', 3)}</g>`,
  // (2026-11-22) les pièces d'hiver du calendrier de l'Avent de la carte. Le bonnet de Père Noël : rouge, la pointe qui
  // retombe sur le côté, son pompon, son bord de fourrure blanche
  bonnetNoel: `<path d="M9 33 Q11 15 26 9 Q36 6 40.5 14 Q42.5 18.5 41.5 22.5 Q37.5 16.5 32 17.5 Q37.5 25 39.5 33 Z" fill="#d8302c" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M15.5 29.5 Q17.5 19 26 13.5" fill="none" stroke="#a82422" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M5.5 35.5 Q5.5 30.5 10.5 30.5 H37.5 Q42.5 30.5 42.5 35.5 Q42.5 40.5 37.5 40.5 H10.5 Q5.5 40.5 5.5 35.5 Z" fill="#fbf8f2" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M10 35.5 Q11.5 33.5 13 35.5 M18 36 Q19.5 34 21 36 M27 35.5 Q28.5 33.5 30 35.5 M35 36 Q36.5 34 38 36" fill="none" stroke="#d9d3c7" stroke-width="1.4" stroke-linecap="round"/>
    <path d="${festons(41.2, 24.6, 6.6, 8)}" fill="#fbf8f2" stroke="${ENCRE}" stroke-width="1.9" stroke-linejoin="round"/>`,
  // les lunettes flocons : deux verres bleu glacier ronds, cerclés de blanc, d'où partent les six branches d'un flocon
  flocons: `${[13, 35].map((cx) => [0, 1, 2, 3, 4, 5].map((k) => { const a = (k * Math.PI) / 3 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a), p = (r) => `${(cx + c * r).toFixed(1)} ${(25 + s * r).toFixed(1)}`, q = (r, d) => `${(cx + c * r - s * d).toFixed(1)} ${(25 + s * r + c * d).toFixed(1)}`; return trait(`M${p(8.4)} L${p(13.2)} M${p(11)} L${q(12.6, 2.4)} M${p(11)} L${q(12.6, -2.4)}`, '#f2fbff', 1.5); }).join('')).join('')}
    ${trait('M21.4 24.2 Q24 22 26.6 24.2', '#f2fbff', 2)}
    <circle cx="13" cy="25" r="8.4" fill="#9fd2ef" stroke="${ENCRE}" stroke-width="4.4"/><circle cx="13" cy="25" r="8.4" fill="none" stroke="#f2fbff" stroke-width="2"/>
    <circle cx="35" cy="25" r="8.4" fill="#9fd2ef" stroke="${ENCRE}" stroke-width="4.4"/><circle cx="35" cy="25" r="8.4" fill="none" stroke="#f2fbff" stroke-width="2"/>
    <path d="M9 23.5 L12 20.5 M31 23.5 L34 20.5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>`,
  // l'écharpe rouge : tricotée, le tour du cou, ses deux pans qui pendent, rayés de blanc, leurs franges
  echarpe: `<path d="M8 13.5 Q24 23 40 13.5 Q42.5 19 38 22.5 Q24 31 10 22.5 Q5.5 19 8 13.5 Z" fill="#d33a2c" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M12 17.6 l1 3.4 M17 19.8 l0.6 3.6 M22 21 l0.2 3.6 M27 20.8 l-0.2 3.6 M32 19.6 l-0.6 3.6 M36.6 17.4 l-1 3.4" stroke="#a82422" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M16.5 24 L23.5 25 L21.5 39 L14 38 Z" fill="#d33a2c" stroke="${ENCRE}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M24.5 24.5 L31.5 23.5 L34.5 42 L27 43 Z" fill="#d33a2c" stroke="${ENCRE}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M15.3 31 L22.6 32 M14.8 34.4 L22.1 35.4 M26 34 L33.2 33 M26.6 37.6 L33.8 36.6" stroke="#fbf6ea" stroke-width="2" stroke-linecap="butt"/>
    <path d="M15 38.5 l-0.6 3.4 M17.8 38.9 l-0.3 3.4 M20.6 39.3 l0 3.4 M28 43.2 l0.2 3.4 M30.8 42.8 l0.5 3.4 M33.6 42.4 l0.8 3.3" stroke="#d33a2c" stroke-width="1.6" stroke-linecap="round"/>`,
  // l'arc et le carquois de Hachiman (Isaniwa) : l'arc noir en travers, sa corde ; le carquois vermillon cerclé d'or, son médaillon, les plumes blanches barrées de rouge
  carquois: `<path d="M42 40 L6 5" stroke="#f6f1e6" stroke-width="1.4"/><path d="M43 40 Q39 41 33 35 Q24 27.500 17 17 Q11 8 5 5" fill="none" stroke="${ENCRE}" stroke-width="4.200" stroke-linecap="round"/><path d="M30.600 32.800 L27 29.200" stroke="#c8402c" stroke-width="4.200"/>
    ${[[31, 13, 20], [37.500, 15.500, 44], [34, 8.500, 32]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 13 V0" stroke="${ENCRE}" stroke-width="2"/><path d="M0 -6 Q4.600 -4 4.600 0 V5 L0 8 L-4.600 5 V0 Q-4.600 -4 0 -6 Z" fill="#f6f1e6" stroke="${ENCRE}" stroke-width="1.600" stroke-linejoin="round"/><path d="M-4.300 0.200 H4.300 M-4.300 3.800 H4.300" stroke="#c8402c" stroke-width="1.700"/></g>`).join('')}
    <g transform="translate(20.500 30.500) rotate(37)"><path d="M-6.600 -13.500 H6.600 L5.800 13 Q0 16.500 -5.800 13 Z" fill="#cf3f2a" stroke="${ENCRE}" stroke-width="2.200" stroke-linejoin="round"/><path d="M-6.300 -9.600 H6.300 M-5.700 9 H5.700" stroke="#e2b23a" stroke-width="2.200"/><circle cy="-0.400" r="4.600" fill="${ENCRE}" stroke="#e2b23a" stroke-width="1.300"/>${[0, 120, 240].map((r) => `<path transform="translate(0 -0.400) rotate(${r})" d="M0 -2.700 A1.300 1.300 0 1 0 0.900 -0.600 Q2.700 -1.300 2.400 -3 Q1.500 -2.500 0 -2.700 Z" fill="#e2b23a"/>`).join('')}</g>`,
  // le petit épouvantail (Nagoro) : son chapeau de paille, son visage へのへのもへじ, les bras ouverts sur leur bâton, sa veste bleue rapiécée
  kakashi: `<path d="M4 25.500 H44" stroke="${ENCRE}" stroke-width="5.400" stroke-linecap="round"/><path d="M4 25.500 H44" stroke="#c8a860" stroke-width="2.800" stroke-linecap="round"/>
    <path d="M24 40 V46" stroke="${ENCRE}" stroke-width="5" stroke-linecap="round"/><path d="M24 40 V45.600" stroke="#c8a860" stroke-width="2.400" stroke-linecap="round"/>
    <path d="M8.500 21.500 H39.500 V30 H31.500 L32.500 41 H15.500 L16.500 30 H8.500 Z" fill="#4a6a9a" stroke="${ENCRE}" stroke-width="2.200" stroke-linejoin="round"/>
    <path d="M18 24 L24 31 L30 24" fill="none" stroke="#f4efe2" stroke-width="2.200" stroke-linejoin="round"/><rect x="25" y="33" width="6" height="5.600" fill="#e8a040" stroke="${ENCRE}" stroke-width="1.200" stroke-dasharray="1.600 1.200"/>
    <circle cx="24" cy="16" r="8.600" fill="#f4e6cc" stroke="${ENCRE}" stroke-width="2"/><path d="M18.600 14.600 q1.800 -1.600 3.600 0 M25.800 14.600 q1.800 -1.600 3.600 0 M22 21 q2 -1.500 4 0" fill="none" stroke="${ENCRE}" stroke-width="1.300" stroke-linecap="round"/>
    <circle cx="20.400" cy="17" r="1" fill="${ENCRE}"/><circle cx="27.600" cy="17" r="1" fill="${ENCRE}"/>
    <path d="M9.500 11.500 Q24 8.500 38.500 11.500 Q32 9 24 1.500 Q16 9 9.500 11.500 Z" fill="#e8c878" stroke="${ENCRE}" stroke-width="2.100" stroke-linejoin="round"/><path d="M15.500 8.700 Q24 6.800 32.500 8.700" fill="none" stroke="#c8402c" stroke-width="2"/>`,
  // le sac de cadeaux du Père Noël : un sac de toile, son col serré d'une cordelette rouge et blanche, des paquets qui dépassent
  hotte: `<rect x="11" y="6.5" width="11" height="10" rx="1" transform="rotate(-14 16.5 11.5)" fill="#3f9a64" stroke="${ENCRE}" stroke-width="1.9"/>
    <path d="M16.5 6.4 L16.5 16.6 M11 11.5 H22" transform="rotate(-14 16.5 11.5)" stroke="#d8302c" stroke-width="2"/>
    <rect x="25" y="5" width="10.5" height="11" rx="1" transform="rotate(10 30.2 10.5)" fill="#3f6fc4" stroke="${ENCRE}" stroke-width="1.9"/>
    <path d="M30.2 5 V16 M25 10.5 H35.5" transform="rotate(10 30.2 10.5)" stroke="#f2c443" stroke-width="2"/>
    <path d="M10.5 23 Q4.5 35 11 42.5 Q24 47.5 37 42.5 Q43.5 35 37.5 23 Q31 26 24 26 Q17 26 10.5 23 Z" fill="#c8a066" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M14.5 15.5 Q24 19.5 33.5 15.5 L31 24 Q24 26.5 17 24 Z" fill="#d6b27a" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16.6 21.6 Q24 24.6 31.4 21.6" fill="none" stroke="${ENCRE}" stroke-width="4"/><path d="M16.6 21.6 Q24 24.6 31.4 21.6" fill="none" stroke="#e84a3a" stroke-width="2.2" stroke-dasharray="2.4 2.4"/>
    <path d="M14 30 Q16 37 14.5 41 M24 29 Q25 36 23.5 43 M33.5 30 Q32 36 34 40.5" fill="none" stroke="#a9844e" stroke-width="1.6" stroke-linecap="round"/>`,
  // la lanterne de papier (chōchin) allumée, au bout de sa perche de bambou : le papier crème qui luit, ses côtes, deux bandes
  // rouges, les couvercles noirs, le gland rouge
  lanterne: `<circle cx="31" cy="27" r="14" fill="#ffd36a" opacity=".35"/>
    ${trait('M5 13.5 L36 6.5', '#c8a860', 2.4)}
    <path d="M31 7.6 V12.4" stroke="${ENCRE}" stroke-width="1.6"/>
    <rect x="25" y="12" width="12" height="3.6" rx="1" fill="#2a2420" stroke="${ENCRE}" stroke-width="1.4"/>
    <ellipse cx="31" cy="26" rx="9.6" ry="10.6" fill="#fbe5b0" stroke="${ENCRE}" stroke-width="2.2"/>
    <path d="M22 21 Q31 23 40 21 M21.6 26 Q31 28 40.4 26 M22 31 Q31 33 40 31" fill="none" stroke="#e8c27a" stroke-width="1.2"/>
    <path d="M23.2 18.6 Q31 21 38.8 18.6" fill="none" stroke="#d8302c" stroke-width="2.4"/><path d="M23.2 33.4 Q31 35.8 38.8 33.4" fill="none" stroke="#d8302c" stroke-width="2.4"/>
    <rect x="26" y="36" width="10" height="3.4" rx="1" fill="#2a2420" stroke="${ENCRE}" stroke-width="1.4"/>
    <path d="M31 39.4 V45.5" stroke="#d8302c" stroke-width="2.6" stroke-linecap="round"/>`,
  // à la main : rien (une main ouverte, quatre doigts ronds et un pouce)
  'main-rien': `<path d="M16 44 Q10 36 8.6 28 Q7.8 24.4 10.6 24 Q13 23.8 14 27 L15.6 31 L15 13 Q15 10 17.6 10 Q20 10 20.2 13 L20.8 24 L21.4 9.4 Q21.6 6.6 24.2 6.6 Q26.8 6.8 26.8 9.6 L26.6 24 L28 11.4 Q28.4 8.8 30.8 9 Q33.2 9.4 32.8 12 L31.4 25 L34.2 16.4 Q35 14 37.2 14.8 Q39.2 15.6 38.6 18 L35 33 Q34 39 31.6 44 Z" fill="#ffdcbc" stroke="${ENCRE}" stroke-width="2.3" stroke-linejoin="round"/>`,
  // l'ombrelle de Shan-shan (Tottori) : la toile rouge et or, ses baleines, ses grelots tout autour, le manche de bambou
  ombrelle: `<path d="M7 25 Q24 3 41 25 Z" fill="#d8402c" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M14.5 25 Q24 9 33.5 25 Z" fill="#f2c443"/><path d="M19.5 25 Q24 14.5 28.5 25 Z" fill="#f4efe2"/>
    <path d="M24 5 V25 M16 11 L14.5 25 M32 11 L33.5 25 M10.8 18 L9 25 M37.2 18 L39 25" fill="none" stroke="${ENCRE}" stroke-width="1.2"/>
    <circle cx="9" cy="28" r="2.1" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.3"/><circle cx="16.5" cy="28" r="2.1" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.3"/><circle cx="31.5" cy="28" r="2.1" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.3"/><circle cx="39" cy="28" r="2.1" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.3"/>
    <path d="M24 25 V44 Q24 46.5 21 46.5" fill="none" stroke="${ENCRE}" stroke-width="4.4" stroke-linecap="round"/><path d="M24 25 V44 Q24 46.5 21 46.5" fill="none" stroke="#c8a860" stroke-width="2.2" stroke-linecap="round"/>`,
  // le shamisen de Sawaichi (Tsubosaka) : le corps carré aux côtés un peu bombés, sa peau blanche, le chevalet ; le long manche (près de trois
  // fois le corps) et ses cordes, la tête et ses trois chevilles ; à part, le plectre en éventail, couleur d'écaille. (2026-11-08, le
  // propriétaire : « Le shamisen est mal fait sur son image de présentation » : le corps rond et le manche court en faisaient un banjo, et le
  // plectre, un triangle sur un bâton)
  shamisen: `<g transform="translate(12.5 36.5) rotate(35)">${trait('M0 -5.6 V-35.6', '#4a2e1e', 2)}${trait('M0 5.6 V7.8', '#4a2e1e', 1.4)}
    ${trait('M-1.1 -37.2 L-5 -37.7', '#efe6cc', 1.4)}${trait('M1.1 -38.6 L5 -39.1', '#efe6cc', 1.4)}${trait('M-1.1 -40 L-5 -40.5', '#efe6cc', 1.4)}
    <path d="M-1.7 -35.2 L-2 -41.2 Q0 -43.2 2 -41.2 L1.7 -35.2 Z" fill="#3a2418" stroke="${ENCRE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M-5.6 -5.6 Q0 -6.55 5.6 -5.6 Q6.55 0 5.6 5.6 Q0 6.55 -5.6 5.6 Q-6.55 0 -5.6 -5.6 Z" fill="#3a2418" stroke="${ENCRE}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M-4.5 -4.5 Q0 -5.45 4.5 -4.5 Q5.45 0 4.5 4.5 Q0 5.45 -4.5 4.5 Q-5.45 0 -4.5 -4.5 Z" fill="#f2ece0"/>
    <path d="M-2 3.1 H2" stroke="#3a2418" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M-0.7 3.1 L-0.5 -35.6 M0 3.1 V-35.6 M0.7 3.1 L0.5 -35.6" fill="none" stroke="#f6eed4" stroke-width="0.4"/></g>
    <g transform="translate(36 40) rotate(-50)">${trait('M0 0 V4.2', '#2a1c12', 1.6)}
    <path d="M-1.1 0.4 Q-2.2 -3.07 -5 -6.82 L5 -6.82 Q2.2 -3.07 1.1 0.4 Z" fill="#e9b85a" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/></g>`,
  // la cape du loup (Yakushima) : la peau grise au bas effiloché, la queue au bout noir, la tête du loup endormi et ses oreilles
  loup: `<path d="M37 34 Q45 36 44 43 Q43.5 46 41 47 Q39.5 43 36 41 Z" fill="#a9a9a6" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M41 47 Q39.8 44.2 37.8 42.8 L42.8 44.2 Q42.6 46 41 47 Z" fill="${ENCRE}"/>
    <path d="M9 45 L7 37 L11 26 Q15 19 24 19 Q33 19 37 26 L41 37 L39 45 L35.5 41 L33 46 L29 41.5 L26 46.5 L23 41.5 L19.5 46 L16 41 L13 46 Z" fill="#83848a" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M11 30 L9.6 37 L11 42 L13 37 L12.6 31 Z M37 30 L38.4 37 L37 42 L35 37 L35.4 31 Z" fill="#d9d3c7"/>
    <path d="M13.4 21 L10.5 6 L19.6 12.4 Q24 11 28.4 12.4 L37.5 6 L34.6 21 Q33 27 24 28 Q15 27 13.4 21 Z" fill="#a4a4a0" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M13.6 11.6 L12.8 8.6 L16.8 11.6 L15 14.6 Z M34.4 11.6 L35.2 8.6 L31.2 11.6 L33 14.6 Z" fill="#d9cdbd"/>
    <path d="M18 20.5 Q24 16.5 30 20.5 Q29.4 26.6 24 27.6 Q18.6 26.6 18 20.5 Z" fill="#f3f0e7"/>
    <path d="M21.2 21.4 Q24 20.2 26.8 21.4 Q26.2 24 24 24.6 Q21.8 24 21.2 21.4 Z" fill="${ENCRE}"/>
    <path d="M15.6 17 L20 18.6 M32.4 17 L28 18.6" fill="none" stroke="${ENCRE}" stroke-width="1.9" stroke-linecap="round"/>`,
  // la coiffe du héron blanc (Himeji) : un bandeau blanc, une tête de héron au bec jaune posée devant, et derrière, les
  // longues plumes blanches de la parade (les aigrettes) qui retombent
  heron: `<path d="M27 21 Q36 10 46 13 Q38 14 31 22 M25 20 Q30 6 41 4 Q33 8 28 20 M23 20 Q24 9 31 2 Q27 10 26 20" fill="#ffffff" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M6 30 Q24 21 42 30 L41 35 Q24 27 7 35 Z" fill="#ffffff" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M17 26 Q16 17 21 15 Q25 14 26 18 Q26 22 22 25 Z" fill="#ffffff" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 16.6 L7 14 L20.6 19.4 Z" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="22.6" cy="17.6" r="1.4" fill="${ENCRE}"/><path d="M23.6 15.6 Q28 14.6 30 17" fill="none" stroke="${ENCRE}" stroke-width="1.4" stroke-linecap="round"/>`,
  // les cornes d'oni (Beppu) : un serre-tête en peau de tigre (jaune rayé de noir), deux cornes rouges, courbes, pointe claire
  cornes: `<path d="M8 36 Q24 14 40 36" fill="none" stroke="${ENCRE}" stroke-width="7" stroke-linecap="round"/>
    <path d="M8 36 Q24 14 40 36" fill="none" stroke="#e8a42a" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M13.5 28.5 l2.6 2 M19 24.2 l1.6 2.6 M27.4 24.2 l-1.6 2.6 M33 28.4 l-2.6 2" stroke="#2a2420" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M14.6 25.6 Q10 16 14.4 7 Q16.4 15 20.6 22.4 Z" fill="#d9482f" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M33.4 25.6 Q38 16 33.6 7 Q31.6 15 27.4 22.4 Z" fill="#d9482f" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M14.4 7 Q15 10.6 16 12.6 M33.6 7 Q33 10.6 32 12.6" stroke="#f2e6c8" stroke-width="2.2" stroke-linecap="round"/>`,
  // les oreilles et la queue de renard (Motonosumi) : un serre-tête blanc, deux oreilles pointues blanches, rouges dedans ;
  // derrière, la queue blanche touffue au bout doré, relevée
  renard: `<path d="M30 40 Q44 38 45 27 Q46 16 39 11 Q42 20 37 27 Q33 33 25 34 Z" fill="#fbf8f0" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M39 11 Q43 14 44.4 19.5 Q41 19 39.6 16 Z" fill="#e8b941" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M6 36 Q22 16 38 34" fill="none" stroke="${ENCRE}" stroke-width="6.4" stroke-linecap="round"/>
    <path d="M6 36 Q22 16 38 34" fill="none" stroke="#fbf8f0" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M10.4 27.6 L8.6 9.4 L20 22.6 Z" fill="#fbf8f0" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M25.2 21.8 L32.4 6.8 L33.6 25.4 Z" fill="#fbf8f0" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M11.6 24.4 L10.6 14 L17.2 21.6 Z M27.6 21.6 L31.6 12.4 L31.8 23 Z" fill="#e0533e"/>`,
  aucune: `<circle cx="24" cy="24" r="16" fill="#ffdcbc" stroke="${ENCRE}" stroke-width="2.4"/>
    <ellipse cx="18" cy="23" rx="3" ry="4" fill="${ENCRE}"/><ellipse cx="30" cy="23" rx="3" ry="4" fill="${ENCRE}"/>
    <circle cx="19" cy="21.6" r="1.1" fill="#fff"/><circle cx="31" cy="21.6" r="1.1" fill="#fff"/>
    <path d="M20 31 Q24 34 28 31" fill="none" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round"/>`,
  etoiles: `${trait('M19.5 24 Q24 21.5 28.5 24', '#f4c12e', 2.2)}
    <path d="${etoile(12.5, 25, 10.5, 5.2)}" fill="#f4c12e" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="${etoile(35.5, 25, 10.5, 5.2)}" fill="#f4c12e" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="${etoile(12.5, 25.6, 6.4, 3.2)}" fill="#4b3f8f"/><path d="${etoile(35.5, 25.6, 6.4, 3.2)}" fill="#4b3f8f"/>
    <path d="M9.5 23.5 L12 21" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M32.5 23.5 L35 21" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
  // le casque de samouraï : le bol à côtes, les ailerons, le couvre-nuque, les cornes dorées
  kabuto: `<path d="M8 34 Q8 15 24 14 Q40 15 40 34 Z" fill="#3f3d4a" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 15.5 Q14 25 15 33 M24 14 V33 M32 15.5 Q34 25 33 33" stroke="#6a6878" stroke-width="1.4" fill="none"/>
    <path d="M5 33 L43 33 L46 40 Q24 44 2 40 Z" fill="#b8322a" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M5 37 H43" stroke="#e8b941" stroke-width="1.3"/>
    <path d="M24 18 Q15 13 10 3 Q16 8 22 11 Z M24 18 Q33 13 38 3 Q32 8 26 11 Z" fill="#f4c12e" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="24" cy="18" r="3.2" fill="#f4c12e" stroke="${ENCRE}" stroke-width="1.5"/>`,
  // le masque de renard des fêtes : blanc, les oreilles et les marques rouges
  masque: `<path d="M24 8 L30 14 L38 6 L37 20 Q42 30 24 43 Q6 30 11 20 L10 6 L18 14 Z" fill="#fbf8f2" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M12 9 L15 15 M36 9 L33 15" stroke="#d8302c" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M14 24 Q18 21 21 25 M34 24 Q30 21 27 25" fill="none" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round"/>
    <path d="M13 21 Q17 17 20 21 M35 21 Q31 17 28 21" fill="none" stroke="#d8302c" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M21 33 Q24 36 27 33" fill="none" stroke="${ENCRE}" stroke-width="1.8" stroke-linecap="round"/><circle cx="24" cy="31" r="1.8" fill="${ENCRE}"/>
    <path d="M24 9 V15" stroke="#d8302c" stroke-width="2" stroke-linecap="round"/>`,
  // la serviette de bain (Dōgo Onsen) : pliée en deux sur la tête, une raie bleue à chaque bout, la goutte des bains, un peu de vapeur
  serviette: `<path d="M6 28 Q24 17 42 28 L42 37 Q24 26 6 37 Z" fill="#ffffff" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M9 20.5 Q24 10.5 39 20.5 L39 28.5 Q24 18.5 9 28.5 Z" fill="#ffffff" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M13.4 18.6 V26 M34.6 18.6 V26 M10.6 26.8 V34.4 M37.4 26.8 V34.4" fill="none" stroke="#3a6ea8" stroke-width="2.2"/>
    <path d="M24 14.6 Q27.6 19 24 21.8 Q20.4 19 24 14.6 Z" fill="#3a6ea8"/>
    <path d="M17 9 q-2.4 -2.6 0 -5 M31 9 q-2.4 -2.6 0 -5" fill="none" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/>`,
  // le masque du grand tengu (Iiyama) : rouge, les gros sourcils blancs, les yeux d'or, le long nez, la barbiche blanche
  tengu: `<path d="M24 4.5 Q38.5 5.5 39.5 20 Q40 33 24 41 Q8 33 8.5 20 Q9.5 5.5 24 4.5 Z" fill="#c8372d" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M24 38 Q21 44 24 46 Q27 44 24 38 Z" fill="#f4f0e6" stroke="${ENCRE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M11.5 15.5 Q16.5 10.5 21.5 15 M36.5 15.5 Q31.5 10.5 26.5 15" fill="none" stroke="${ENCRE}" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M11.5 15.5 Q16.5 10.5 21.5 15 M36.5 15.5 Q31.5 10.5 26.5 15" fill="none" stroke="#f4f0e6" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="16.5" cy="20.5" rx="3.5" ry="2.5" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.3"/><ellipse cx="31.5" cy="20.5" rx="3.5" ry="2.5" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.3"/>
    <circle cx="16.5" cy="20.5" r="1.2" fill="${ENCRE}"/><circle cx="31.5" cy="20.5" r="1.2" fill="${ENCRE}"/>
    <path d="M21.5 21.5 L26 21 L36 35 Q35 40 30 38 Z" fill="#a82a22" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M14.5 31 Q19 34.5 23.5 32.5" fill="none" stroke="${ENCRE}" stroke-width="1.9" stroke-linecap="round"/>`,
  // les habits de chaque jour : la veste rouge ouverte du garçon ; le chemisier au col marin de la fille
  habitGarcon: `<path d="M10 14 L18 9 Q24 13 30 9 L38 14 L44 26 L37 29 L35 24 V42 H13 V24 L11 29 L4 26 Z" fill="#e8583e" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M19 11 L24 22 L29 11 V42 H19 Z" fill="#fbf6ea" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>`,
  habitFille: `<path d="M10 14 L18 9 Q24 13 30 9 L38 14 L44 26 L37 29 L35 24 V42 H13 V24 L11 29 L4 26 Z" fill="#f59aa6" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M17 10 L24 22 L31 10" fill="none" stroke="#ffffff" stroke-width="3.4"/><path d="M17 10 L24 22 L31 10" fill="none" stroke="#2f4a7a" stroke-width="1.2"/>
    <path d="M20 24 L24 22 L28 24 L24 27 Z" fill="#e0453a" stroke="${ENCRE}" stroke-width="1.4"/>`,
  // la veste de fête (happi) : indigo, le col blanc, le cercle « 祭 » dans le dos
  happi: `<path d="M9 13 L18 8 L24 12 L30 8 L39 13 L46 24 L38 28 L36 23 V43 H12 V23 L10 28 L2 24 Z" fill="#2f4a8a" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 8 L22 43 M30 8 L26 43" stroke="#fbf6ea" stroke-width="3.6"/>
    <path d="M12 38 H36" stroke="#fbf6ea" stroke-width="2.4"/><path d="M14 33 H34" stroke="#d8302c" stroke-width="2.2"/>`,
  // le yukata : bleu nuit aux fleurs, la ceinture et son nœud
  yukata: `<path d="M8 12 L18 7 L24 12 L30 7 L40 12 L46 30 L38 32 L34 22 L35 45 H13 L14 22 L10 32 L2 30 Z" fill="#2f3f75" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 7 L28 30 M30 7 L22 22" stroke="#fbf6ea" stroke-width="1.6"/>
    <rect x="13" y="24" width="22" height="6" fill="#f2c443" stroke="${ENCRE}" stroke-width="1.6"/>
    <circle cx="17" cy="37" r="2.6" fill="#f7b4c6"/><circle cx="30" cy="40" r="2.2" fill="#ffffff"/><circle cx="27" cy="16" r="1.8" fill="#f7b4c6"/>`,
  // le kimono d'or : or, une grue blanche, la ceinture rouge
  kimonoOr: `<path d="M8 12 L18 7 L24 12 L30 7 L40 12 L46 30 L38 32 L34 22 L35 45 H13 L14 22 L10 32 L2 30 Z" fill="#f0c447" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 7 L28 30 M30 7 L22 22" stroke="#fbf6ea" stroke-width="2"/>
    <rect x="13" y="24" width="22" height="6" fill="#c8302c" stroke="${ENCRE}" stroke-width="1.6"/><path d="M13 27 H35" stroke="#f4c12e" stroke-width="1"/>
    <path d="M18 38 Q22 33 27 36 Q30 32 33 34 L28 38 Q24 41 18 38 Z" fill="#ffffff" stroke="${ENCRE}" stroke-width="1.2"/><circle cx="31" cy="34" r="1" fill="#d8302c"/>`,
  // l'armure de samouraï : la cuirasse rouge laquée, ses lacets, les grandes épaulières
  armure: `<path d="M13 12 Q24 8 35 12 L37 33 H11 Z" fill="#b8322a" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M12 18 H36 M12 23 H36 M11.5 28 H36.5" stroke="#e8b941" stroke-width="1.2" stroke-dasharray="2 2"/>
    <path d="M3 13 L13 11 L14 27 L4 28 Z M45 13 L35 11 L34 27 L44 28 Z" fill="#3f3d4a" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M4 18 L13.5 17 M4 23 L14 22 M44 18 L34.5 17 M44 23 L34 22" stroke="#5a7ac0" stroke-width="1.3"/>
    <path d="M11 33 L9 44 H19 L20 33 M28 33 L29 44 H39 L37 33" fill="#b8322a" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>`,
  // sur le dos : le sac de tous les jours (jaune et son tapis roulé ; rose et son porte-bonheur) ; le mino, la cape de
  // paille de Gokayama, en trois rangs qui s'effilochent, son col de corde
  sacGarcon: `<path d="M12 16 Q12 9 24 9 Q36 9 36 16 V40 Q36 43 33 43 H15 Q12 43 12 40 Z" fill="#f2bd45" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M12 17 Q24 23 36 17 V25 Q24 30 12 25 Z" fill="#d99a2a" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="17" y="31" width="14" height="9" rx="2" fill="#d99a2a" stroke="${ENCRE}" stroke-width="1.6"/>
    <rect x="9" y="5" width="30" height="7" rx="3.5" fill="#3f8a7a" stroke="${ENCRE}" stroke-width="1.8"/>`,
  sacFille: `<path d="M12 16 Q12 9 24 9 Q36 9 36 16 V40 Q36 43 33 43 H15 Q12 43 12 40 Z" fill="#f6a5a0" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M12 17 Q24 23 36 17 V25 Q24 30 12 25 Z" fill="#e07f7c" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="17" y="31" width="14" height="9" rx="2" fill="#e07f7c" stroke="${ENCRE}" stroke-width="1.6"/>
    <path d="M37 22 V30" stroke="${ENCRE}" stroke-width="1.2"/><rect x="35" y="30" width="5" height="7" fill="#e0453a" stroke="${ENCRE}" stroke-width="1.2"/>`,
  mino: `<path d="M17 8 Q24 5 31 8 L37 22 L40 38 Q24 44 8 38 L11 22 Z" fill="#c9a65a" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M10 22 Q24 27 38 22 M9 31 Q24 36 39 31" fill="none" stroke="#a8874a" stroke-width="2"/>
    ${[11, 15, 19, 23, 27, 31, 35, 38].map((x) => `<path d="M${x} 38 l1 5" stroke="#a8874a" stroke-width="1.6" stroke-linecap="round"/>`).join('')}
    ${[14, 18, 22, 26, 30, 34].map((x) => `<path d="M${x} 12 L${x - 2 + (x - 24) * 0.2} 36" stroke="#b8975a" stroke-width="1"/>`).join('')}
    <ellipse cx="24" cy="8.5" rx="8" ry="3" fill="#d9bd78" stroke="${ENCRE}" stroke-width="1.6"/>`,
  // la cape en plumes de cormoran (Udo) : vue de dos, des rangs de plumes bronze bordées de noir, en écailles, le bas en
  // pointes ; le col de plumes blanches
  cormoran: `<path d="M16 9 Q24 6 32 9 L38 23 L41 38 ${[37.6, 34.2, 30.8, 27.4, 24, 20.6, 17.2, 13.8, 10.4].map((x, k) => `L${(x + 1.7).toFixed(1)} ${k % 2 ? 41.2 : 44.5} L${x} 40.8`).join(' ')} L7 38 L10 23 Z" fill="#6b5a3a" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    ${[[16, 13.5, 34.5], [23, 11, 37], [30, 9.4, 38.6], [36.4, 8, 40]].map(([y, x0, x1]) => { let d = ''; const n = Math.round((x1 - x0) / 4.4), w = (x1 - x0) / n; for (let k = 0; k < n; k++) d += `M${(x0 + k * w).toFixed(1)} ${y} q${(w / 2).toFixed(2)} 3.4 ${w.toFixed(2)} 0 `; return `<path d="${d}" fill="none" stroke="#29271f" stroke-width="1.5" stroke-linecap="round"/>`; }).join('')}
    <path d="M14.2 11 Q24 16.4 33.8 11 Q31.4 6.2 24 5.6 Q16.6 6.2 14.2 11 Z" fill="#f3f0e6" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M17.5 12.4 l1 2.6 l1.2 -2 M22.4 13.6 l1.4 2.6 l1.4 -2.5 M27.4 13.4 l1.2 2.4 l1 -2.5" fill="none" stroke="#c9c2b0" stroke-width="1.1" stroke-linejoin="round"/>`,
  // les ailes du phénix (le Pavillon d'or) : deux ailes d'or en éventail de longues plumes, dressées vers le haut
  ailes: `${[-1, 1].map((s) => [0, 1, 2, 3, 4].map((k) => { const a = (s < 0 ? Math.PI : 0) + s * (0.35 + k * 0.28), l = 13 + k * 2.4; return `<path d="M${24 + s * 3} 30 L${(24 + s * 3 + Math.cos(a) * l * 0.55 - Math.sin(a) * 2.6).toFixed(1)} ${(30 - Math.sin(a) * l * 0.55 - Math.cos(a) * 2.6 * s).toFixed(1)} L${(24 + s * 3 + Math.cos(a) * l).toFixed(1)} ${(30 - Math.sin(a) * l).toFixed(1)} Z" fill="${k % 2 ? '#f4c845' : '#e2a92e'}" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>`; }).join('')).join('')}
    <ellipse cx="24" cy="32" rx="5" ry="7" fill="#f4c845" stroke="${ENCRE}" stroke-width="1.8"/>`,
  // au cou : rien (le haut d'un tee-shirt) ; le collier de magatama de Takachiho (le cordon, ses perles, le joyau de jade)
  'cou-rien': `<path d="M4 44 Q5 31 16 28 Q19 34 24 34 Q29 34 32 28 Q43 31 44 44 Z" fill="#f4f0e6" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 16 V28 Q24 33 30 28 V16" fill="#ffdcbc" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>`,
  magatama: `${trait('M9 9 Q11 29 24 31 Q37 29 39 9', '#7a2a24', 2)}
    ${[[11.2, 19], [15.4, 25.6], [32.6, 25.6], [36.8, 19]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="2.7" fill="${k % 3 ? '#e8f2ee' : '#d8642a'}" stroke="${ENCRE}" stroke-width="1.3"/>`).join('')}
    <path d="M26 29 A6.5 6.5 0 1 1 26 42 Q21.5 42 20 46.5 Q14 40 19.6 33.6 A6.5 6.5 0 0 1 26 29 Z" fill="#3f9a64" stroke="${ENCRE}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M23 32.5 Q26 31 29 33" fill="none" stroke="#9fe0b4" stroke-width="1.6" stroke-linecap="round"/><circle cx="26.5" cy="35" r="1.6" fill="${ENCRE}"/>`,
  // l'étole du yamabushi (les Trente Bouddhas) : la bande de brocart violet semée d'or, ses quatre pompons de coton
  // festonnés, la conque pendue à son cordon (à la droite du voyageur : à gauche, vu de face), son ouverture orangée
  yamabushi: `${trait('M16 32 Q14.4 19 13.6 11 Q13.4 5 24 5 Q34.6 5 34.4 11 Q33.6 19 32 32', '#5e3d86', 3.8)}
    <path d="M16 32 Q14.4 19 13.6 11 M34.4 11 Q33.6 19 32 32" fill="none" stroke="#efc95e" stroke-width="1.1" stroke-dasharray="1.4 2.4"/>
    <path d="M15.2 33.8 Q14 33.4 12.6 32" fill="none" stroke="#5e3d86" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M9.2 26.6 L10.4 22.8 L12.4 23.4 L11.4 27.2 Z" fill="#2b2522" stroke="${ENCRE}" stroke-width="0.8" stroke-linejoin="round"/>
    <path d="M10.4 26 L14.2 35.6 Q15.8 40.6 13.8 44 Q11 47.6 7.4 47.2 Q3 46.4 2.2 41.6 Q1.6 37.2 5.4 32.4 Z" fill="#eee0c5" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M4 36 Q8.6 37.4 13.7 34.8" fill="none" stroke="#a8673e" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M5.2 33 Q8.6 34.4 12.6 31.9 M3 38.8 Q8 40.6 14.6 37.6" fill="none" stroke="#5e3d86" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M9.6 40.6 Q13.4 41.2 13 44.2 Q10.6 46.4 8.6 44.6 Q8 42.2 9.6 40.6 Z" fill="#e8925a" stroke="${ENCRE}" stroke-width="1"/>
    ${[[13.9, 16], [15.8, 29.6], [34.1, 16], [32.2, 29.6]].map(([x, y]) => `<path d="${festons(x, y, 4.7)}" fill="#faf7f0" stroke="${ENCRE}" stroke-width="1.3" stroke-linejoin="round"/>`).join('')}`,
  // sous tes pas : rien ; des pétales ; des étoiles ; des feuilles d'érable
  'trace-aucune': `<path d="M8 32 Q10 24 18 24 L28 26 Q36 27 36 32 Q36 37 28 37 H12 Q8 37 8 32 Z" fill="#ffffff" stroke="${ENCRE}" stroke-width="2"/>
    <path d="M8 34.5 H36" stroke="#d8452e" stroke-width="2.4"/>`,
  'trace-petales': `${[[14, 30, -30], [24, 18, 20], [34, 30, 60], [22, 36, -70], [33, 14, -10]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="6" transform="rotate(${r} ${x} ${y})" fill="#f7b4c6" stroke="${ENCRE}" stroke-width="1.5"/><path d="M${x} ${y - 6} l-1 2.2 l2 0 z" fill="${ENCRE}" transform="rotate(${r} ${x} ${y})"/>`).join('')}`,
  'trace-etoiles': `<path d="${etoile(24, 22, 13, 5.5)}" fill="#f4c12e" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="${etoile(9, 37, 5.5, 2.4)}" fill="#fff3a8" stroke="${ENCRE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="${etoile(39, 38, 4.5, 2)}" fill="#fff3a8" stroke="${ENCRE}" stroke-width="1.4" stroke-linejoin="round"/>`,
  'trace-feuilles': `<path d="M24 6 L27 15 L34 10 L32 19 L41 19 L33 25 L38 32 L29 30 L28 37 L25 32 L24 44 L23 32 L20 37 L19 30 L10 32 L15 25 L7 19 L16 19 L14 10 L21 15 Z" fill="#e0602a" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M24 13 V40 M24 26 L32 20 M24 26 L16 20" stroke="#a83a1c" stroke-width="1.3" fill="none"/>`,
  // ce que porte le compagnon : rien de plus ; un foulard à pois ; un petit chapeau de paille ; un grelot
  'cp-defaut': `<circle cx="24" cy="26" r="14" fill="#ffffff" stroke="${ENCRE}" stroke-width="2.2"/>
    <path d="M12 18 L9 4 L20 13 Z M36 18 L39 4 L28 13 Z" fill="#ffffff" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="19" cy="25" r="2" fill="${ENCRE}"/><circle cx="29" cy="25" r="2" fill="${ENCRE}"/><ellipse cx="24" cy="31" rx="2.6" ry="1.8" fill="${ENCRE}"/>`,
  'cp-bandana': `<path d="M5 18 Q24 26 43 18 L41 25 Q24 33 7 25 Z" fill="#2f6fb0" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 27 L24 44 L30 27" fill="#2f6fb0" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
    ${[[11, 22], [18, 25], [30, 25], [37, 22], [24, 33], [22, 29], [26, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`).join('')}`,
  'cp-chapeau': `<path d="M4 32 L24 10 L44 32 Q24 38 4 32 Z" fill="#e6c87a" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M12 27 Q24 31 36 27 M17 21 Q24 24 31 21" fill="none" stroke="#c9a65a" stroke-width="1.6"/>
    <circle cx="24" cy="10" r="2.4" fill="#c9a65a" stroke="${ENCRE}" stroke-width="1.4"/>`,
  'cp-grelot': `<path d="M8 14 Q24 24 40 14" fill="none" stroke="${ENCRE}" stroke-width="5.4" stroke-linecap="round"/><path d="M8 14 Q24 24 40 14" fill="none" stroke="#e0453a" stroke-width="3" stroke-linecap="round"/>
    <circle cx="24" cy="31" r="11" fill="#e8b941" stroke="${ENCRE}" stroke-width="2.2"/>
    <path d="M14 31 H34 M24 31 V41" stroke="${ENCRE}" stroke-width="2"/><circle cx="24" cy="36" r="2" fill="${ENCRE}"/>
    <path d="M18 25 Q20 22 24 21" fill="none" stroke="#fff6c8" stroke-width="2" stroke-linecap="round"/>`,
};
/** L'icône d'une pièce (pour le voyageur sorte : son couvre-chef de départ, ses habits de chaque jour). */
export function icone(id, sorte, taille = 48) {
  const cle = id === 'defaut' ? (sorte === 'fille' ? 'defautFille' : 'defautGarcon') : id === 'habit-defaut' ? (sorte === 'fille' ? 'habitFille' : 'habitGarcon')
    : id === 'sac' ? (sorte === 'fille' ? 'sacFille' : 'sacGarcon') : id;
  const d = DESSINS[cle] || '';
  return `<svg class="piece-svg" viewBox="0 0 48 48" width="${taille}" height="${taille}" aria-hidden="true">${d}</svg>`;
}
