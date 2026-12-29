// ================================================================
//  Un ouvrier du chantier (chantier.js) : il fabrique sa part du décor d'un lieu à côté du jeu, ou relit celle qu'il a gardée la dernière fois.
//  Le lieu livré, il reste à garder le décor, puis à faire ses versions légères : chacun son tour (aSonTour), le jeu a besoin des autres cœurs du téléphone.
//  La page lui envoie { faire: { lieu, doux, role, sansPeintre, part, parts, empreinte, garder, ecrire, adresse, memoire } } ; il répond { plan, colis, cartes }
//  (chantier.js, emballer ; legeres : dans le style doux, un peu après, les versions légères de ce qu'il a dessiné, alleger.js ; cartes : celles que la page a calculées la dernière fois, une fois le décor complet, et lui a données à garder : { cartes }).
//  En deux fois (faire.enDeux ; chantier.js ; à l'essai, ?lots=2) : il répond d'abord { plan, colis, semis, enDeux }, puis { suite: { plan, colis, semis } }. Le premier ouvrier attend alors { semis },
//  ceux de tous, et rend { cartes }, celles du décor complet : la page n'a pas à s'arrêter pour les faire.
//  Gardé (IndexedDB) par lieu et par empreinte du code (index.html, CODE) : un lieu dont le code change est refait. Au plus GARDES lieux, les derniers visités.
// ================================================================
const GARDES = 3, PATIENCE = 3000, LECTURE = 6000, ATTENTE = 30000;
const debut = performance.now();
let MEMOIRE = {}, lus = new Map(), garde = null, base = '', ordre = null, ecrit = null, pret = 0;
// ce que le code d'un lieu demande à la page : la mémoire du voyageur (celle du moment ; rien ne s'y écrit d'ici), et une toile où dessiner, dans le vide
const rien = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : rien), set: () => true, apply: () => rien, construct: () => rien });
Object.defineProperty(self, 'localStorage', { value: { getItem(cle) { const v = MEMOIRE[cle] ?? null; lus.set(cle, v); return v; }, setItem() {}, removeItem() {} }, configurable: true });
self.document = rien;
self.window = self;

// ---------------------------------------------------------------- Ce qu'on garde d'une visite à l'autre
const fini = (q) => new Promise((bon, non) => { q.onsuccess = () => bon(q.result); q.onerror = () => non(q.error); });
// (une écriture n'est sûre qu'une fois toute sa transaction finie : cet ouvrier se ferme juste après)
const ecrite = (t) => new Promise((bon, non) => { t.oncomplete = bon; t.onabort = t.onerror = () => non(t.error); });
const auPlus = (ms, q) => Promise.race([q, new Promise((bon, non) => setTimeout(non, ms))]);
/**
 * Le travail d'après l'ouverture, un ouvrier à la fois : 'finir' (son second lot, faire.enDeux), puis 'garder', puis, quand tous ont gardé, 'alleger' ; la page donne les tours (index.html, tours). À trois, ils prenaient au jeu tous les cœurs rapides d'un téléphone : un Galaxy S21
 * à 18 images par seconde pendant les dix premières secondes (2026-12-29). (Pas navigator.locks : absent d'une page sans https, celle des essais sur les téléphones.)
 */
let aToi = null;
async function aSonTour(quoi, f) {
  await new Promise((bon) => { aToi = bon; self.postMessage({ attend: quoi }); });
  try { return await f(); } finally { self.postMessage({ rendu: quoi }); }
}
function ouvrirGarde() {
  const q = indexedDB.open('balade-chantier', 1);
  q.onupgradeneeded = () => { q.result.createObjectStore('parts'); q.result.createObjectStore('visites'); };
  // (un onglet qui veut tout effacer, index.html : on lui laisse la place)
  return fini(q).then((r) => { r.onversionchange = () => r.close(); return r; });
}
const cle = () => `${base}|${ordre.part}/${ordre.parts}`;
async function relire() {
  // (Safari, parfois, n'ouvre jamais cette réserve : passé ce délai, on refait le décor)
  garde = await auPlus(PATIENCE, ouvrirGarde());
  const s = garde.transaction('parts').objectStore('parts'), lu = Promise.all([fini(s.get(cle())), ordre.part ? null : fini(s.get(`${base}|cartes`))]);
  // (et si elle ne rend rien, on ne lui donnera rien non plus)
  const [v, cartes] = await auPlus(LECTURE, lu).catch((e) => { garde = null; throw e; });
  // (le code du lieu lit parfois la mémoire du voyageur — un record, un secret déjà trouvé — : il doit y trouver la même chose)
  if (!v || v.empreinte !== ordre.empreinte || !v.lus.every(([k, x]) => (ordre.memoire[k] ?? null) === x)) return null;
  const L = ordre.doux ? await auPlus(LECTURE, fini(garde.transaction('parts').objectStore('parts').get(`${cle()}|L`))).catch(() => null) : null;
  const autre = v.enDeux ? await auPlus(LECTURE, fini(garde.transaction('parts').objectStore('parts').get(`${cle()}|2`))) : null;
  if (v.enDeux && autre?.empreinte !== ordre.empreinte) return null;
  return { plan: v.plan, colis: detasser(v), autre: autre && { plan: autre.plan, colis: detasser(autre) }, legeres: L?.empreinte === ordre.empreinte ? { plan: L.plan, tampon: L.tampon } : null, brut: [v, autre], cartes: cartes?.empreinte === ordre.empreinte ? cartes.cartes : null };
}
/** Une visite de plus : les lieux les plus anciens laissent leur place. */
async function noter() {
  if (ordre.part) return;
  const t = garde.transaction(['parts', 'visites'], 'readwrite'), V = t.objectStore('visites'), P = t.objectStore('parts'), tout = ecrite(t);
  V.put(Date.now(), base);
  const [noms, dates] = await Promise.all([fini(V.getAllKeys()), fini(V.getAll())]);
  const vieux = noms.map((n, i) => [n, dates[i]]).sort((a, b) => b[1] - a[1]).slice(GARDES);
  for (const [n] of vieux) { V.delete(n); P.delete(IDBKeyRange.bound(`${n}|`, `${n}|\uffff`)); }
  await tout;
}
/** Y a-t-il largement la place ? (un téléphone presque plein : on ne garde rien) */
const deLaPlace = async (octets) => { try { const { quota, usage } = await navigator.storage.estimate(); return quota - usage > octets * 8; } catch { return true; } };
async function garder(nom, v) {
  const t = garde.transaction('parts', 'readwrite'), tout = ecrite(t);
  t.objectStore('parts').put({ empreinte: ordre.empreinte, ...v }, nom);
  await tout;
}

/**
 * Tasser ce qu'on garde, sans rien perdre : jusqu'à 280 Mo sinon, à Tsubosaka. Les sommets d'un modèle répètent les mêmes valeurs (une normale par face, une couleur par
 * pièce…) : chaque suite s'écrit une seule fois, puis un numéro par sommet. blocs : [tableau, où il va dans le colis, octets par sommet] ; un bloc qui n'y gagne rien reste tel quel.
 */
function tasser(blocs, taille) {
  const sortie = [], blocsTasses = [], grand = Math.max(1, ...blocs.map(([t, , pas]) => (pas ? t.byteLength / pas : 0)));
  const table = new Int32Array(2 << (32 - Math.clz32(grand))), numeros = new Uint32Array(grand);
  let n = 0;
  const poser = (t) => { const ou = n; sortie.push([t, n]); n += (t.byteLength + 7) & ~7; return ou; };
  for (const [t, ou, pas] of blocs) {
    const octets = t.byteLength, m = pas >> 2, k = pas && !(pas & 3) && !(octets % pas) && !(t.byteOffset & 3) ? octets / pas : 0;
    if (k > 32) {
      const u = new Uint32Array(t.buffer, t.byteOffset, octets >> 2), masque = (2 << (32 - Math.clz32(k))) - 1;
      let uniques = new Uint32Array(Math.min(u.length, 4096 * m)), nu = 0;
      table.fill(0, 0, masque + 1);
      for (let i = 0; i < k; i++) {
        let h = 0;
        for (let j = 0, p = i * m; j < m; j++) h = Math.imul(h ^ u[p + j], 0x9e3779b1) ^ (h >>> 15);
        h ^= h >>> 13;
        for (h &= masque; ; h = (h + 1) & masque) {
          const q = table[h];
          if (!q) {
            if ((nu + 1) * m > uniques.length) { const plus = new Uint32Array(Math.min(u.length, uniques.length * 2)); plus.set(uniques); uniques = plus; }
            for (let j = 0; j < m; j++) uniques[nu * m + j] = u[i * m + j];
            table[h] = ++nu; numeros[i] = nu - 1;
            break;
          }
          let j = 0;
          while (j < m && uniques[(q - 1) * m + j] === u[i * m + j]) j++;
          if (j === m) { numeros[i] = q - 1; break; }
        }
      }
      const T = nu <= 256 ? Uint8Array : nu <= 65536 ? Uint16Array : Uint32Array;
      if (nu * pas + k * T.BYTES_PER_ELEMENT < octets * 0.85) { blocsTasses.push(ou, octets, m, poser(uniques.slice(0, nu * m)), nu, poser(new T(numeros.subarray(0, k)))); continue; }
    }
    blocsTasses.push(ou, octets, 0, poser(new Uint8Array(t.buffer, t.byteOffset, octets)), 0, 0);
  }
  const tasse = new Uint8Array(n);
  for (const [t, ou] of sortie) tasse.set(new Uint8Array(t.buffer, t.byteOffset, t.byteLength), ou);
  return { taille, tasse: tasse.buffer, blocs: new Uint32Array(blocsTasses) };
}
function detasser({ taille, tasse, blocs }) {
  const colis = new ArrayBuffer(taille), tout = new Uint8Array(colis);
  for (let b = 0; b < blocs.length; b += 6) {
    const [ou, octets, m, a, nu, i0] = blocs.subarray(b, b + 6);
    if (!m) { tout.set(new Uint8Array(tasse, a, octets), ou); continue; }
    const u = new Uint32Array(tasse, a, nu * m), v = new Uint32Array(colis, ou, octets >> 2), k = v.length / m, q = new (nu <= 256 ? Uint8Array : nu <= 65536 ? Uint16Array : Uint32Array)(tasse, i0, k);
    if (m === 3) for (let i = 0, p = 0; i < k; i++, p += 3) { const s = q[i] * 3; v[p] = u[s]; v[p + 1] = u[s + 1]; v[p + 2] = u[s + 2]; }
    else if (m === 1) for (let i = 0; i < k; i++) v[i] = u[q[i]];
    else for (let i = 0, p = 0; i < k; i++) for (let j = 0, s = q[i] * m; j < m; j++) v[p++] = u[s + j];
  }
  return colis;
}

// ---------------------------------------------------------------- Le travail
async function fabriquer() {
  const [COEUR, { ateliers }, { creerStyle }, { fondre }, P, { creerBetes }, { installerInkami }, chantier, { POIDS }, { DEPART }, module, ...R3] = await Promise.all([
    import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.core.min.js'), import('../modeles3d.js'), import('./styles.js'), import('./allures.js'), import('./personnages.js'), import('./betes.js'), import('./inkami.js'),
    import('./chantier.js'), import('./chantier-poids.js'), import('./chantier-depart.js'), import(`./${ordre.lieu}.js`), ...(ordre.role ? [import('./sumo.js'), import('./concours.js'), import('./talents.js')] : []),
  ]);
  // (le cœur de three.js, sans son moteur d'image : ce que certains lieux lui demandent pour leurs matières ne sert à rien ici)
  pret = performance.now();
  chantier.outiller({ ...COEUR, UniformsLib: rien, UniformsUtils: rien, ShaderChunk: rien, ShaderLib: rien });
  // (un signe de vie, au plus un par seconde : un téléphone à court de mémoire arrête un ouvrier sans prévenir personne ; index.html, embaucher)
  let signe = 0;
  const vivre = () => { const t = performance.now(); if (t - signe > 1000) { signe = t; self.postMessage({ vivant: true }); } };
  if (ordre.doux) await module.preparer?.(); // (ses sculptures : sculptures.js)
  const jouer = (dans) => {
    const R = chantier.creerRegistre({ mode: 'ouvrier', part: ordre.part, parts: ordre.parts, poids: POIDS[ordre.lieu]?.[ordre.doux ? 'doux' : 'encre'], dans }), { aMoi } = R;
    R.aMoi = (...q) => { vivre(); return aMoi(...q); };
    const lieu = chantier.jouerLieu({
      ateliers, creerStyle, fondre, P, creerBetes, installerInkami, module, R, params: new URLSearchParams(ordre.adresse), doux: ordre.doux, sansPeintre: ordre.sansPeintre,
      roles: ordre.role ? { sumo: R3[0].installerSumo, concours: R3[1].installerConcours, talents: R3[2].installerTalents } : null,
    });
    return { ...chantier.emballer(R), pieces: R.pieces, semis: R.semis, cartes: null, faireCartes: (semis) => chantier.cartesDesSemis(semis, lieu) };
  };
  // (tard : ce qu'on ne voit pas de l'arrivée ; chantier-depart.js)
  const tard = new Set(ordre.enDeux ? (DEPART[ordre.lieu] || []).map((n) => `lieu ${n}`) : []);
  // (reprise : un autre s'est arrêté après son premier lot ; celui-ci fait le second)
  if (ordre.reprise) return jouer((tache) => tard.has(tache));
  return tard.size ? { ...jouer((tache) => !tard.has(tache)), second: () => jouer((tache) => tard.has(tache)) } : jouer();
}

/** Les modèles d'un décor relu, pour en faire les versions légères : la dernière visite s'est arrêtée avant. */
async function depaqueter(lots) {
  const [COEUR, chantier] = await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.core.min.js'), import('./chantier.js')]);
  chantier.outiller({ ...COEUR, UniformsLib: rien, UniformsUtils: rien, ShaderChunk: rien, ShaderLib: rien });
  return lots.filter(Boolean).flatMap((q) => chantier.modelesDe(q.plan, detasser(q)));
}

let recevoirSemis = null;
const semisDeTous = new Promise((bon) => { recevoirSemis = bon; }), tampons = (semis) => (semis ? Object.values(semis).map((q) => q.buffer) : []);
self.onmessage = async ({ data }) => {
  if (data.tour) { aToi(); return; }
  // (le décor est complet : les cartes à garder, ou rien ; puis cet ouvrier a fini)
  if ('cartes' in data) { if (garde && ordre.ecrire && data.cartes) await garder(`${base}|cartes`, { cartes: data.cartes }).catch(() => {}); await ecrit; self.close(); return; }
  if (data.semis) { recevoirSemis(data.semis); return; }
  ordre = data.faire;
  MEMOIRE = ordre.memoire;
  const q = new URLSearchParams(ordre.adresse), reglages = ['ciel', 'peintre', 'photo', 'demo'].map((n) => (q.has(n) ? `${n}=${q.get(n)}` : '')).join('');
  base = [ordre.lieu, ordre.doux ? 'doux' : 'encre', ordre.role ? 'role' : '', ordre.sansPeintre ? 'sans' : '', reglages].join(',');
  let v = ordre.garder ? await relire().catch(() => null) : null;
  const relu = !!v;
  try { v ||= await fabriquer(); } catch (e) { self.postMessage({ panne: String(e?.stack || e) }); return; }
  // (les temps, en ms depuis l'ouverture de la page : ouvrier là, code lu, travail fini)
  const temps = [debut, pret, performance.now()].map((q) => Math.round(performance.timeOrigin + q));
  const taille = v.colis.byteLength;
  const legeres = relu ? v.legeres : null, brut = v.brut;
  // (semis : sa part des cartes du décor, chantier.js, cartesDesSemis)
  const semis = v.semis || null, autre = v.autre || null, enDeux = !!v.second;
  self.postMessage({ plan: v.plan, colis: v.colis, autre, cartes: v.cartes, relu, temps, legeres, semis, enDeux }, [v.colis, ...(autre ? [autre.colis] : []), ...(legeres ? [legeres.tampon] : []), ...tampons(semis)]);
  // (garder ensuite, d'après les tableaux d'origine, encore ici : la page n'attend pas ; pas de place, navigation privée : la prochaine visite refera)
  ecrit = (async () => {
    let w = null, octets = taille, cartes = null;
    if (enDeux) {
      try { w = await aSonTour('finir', v.second); } catch (e) { self.postMessage({ panne: String(e?.stack || e) }); return; }
      octets += w.colis.byteLength;
      self.postMessage({ suite: { plan: w.plan, colis: w.colis, semis: w.semis } }, [w.colis, ...tampons(w.semis)]);
      const tous = ordre.part ? null : await auPlus(ATTENTE, semisDeTous).catch(() => null);
      if (tous) { cartes = w.faireCartes(tous); self.postMessage({ cartes }); }
    }
    // (d'abord le décor : qui s'en va au bout de dix secondes le retrouve tout prêt à son retour)
    let ecrire = garde && relu;
    await aSonTour('garder', async () => {
      if (!garde || relu || !ordre.ecrire || !(await deLaPlace(octets))) return;
      // (le second lot d'abord : le premier dit qu'il est là)
      if (w) await garder(`${cle()}|2`, { plan: w.plan, ...tasser(w.blocs, octets - taille) });
      if (cartes) await garder(`${base}|cartes`, { cartes });
      await garder(cle(), { plan: v.plan, lus: [...lus], enDeux, ...tasser(v.blocs, taille) });
      ecrire = true;
    }).catch(() => {});
    if (garde) await noter().catch(() => {});
    // (puis les versions légères ; une panne ici : on s'en passe)
    if (ordre.doux && !legeres) await aSonTour('alleger', async () => {
      const { alleger } = await import('./alleger.js'), L = await alleger(relu ? await depaqueter(brut) : w ? [...v.pieces, ...w.pieces] : v.pieces);
      self.postMessage({ legeres: L });
      if (ecrire) await garder(`${cle()}|L`, L);
    });
  })().catch(() => {}).then(() => self.postMessage({ repos: true }));
  if (ordre.part || enDeux) { await ecrit; self.close(); }
};
