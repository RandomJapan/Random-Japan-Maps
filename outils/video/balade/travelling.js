// Exécuté par travelling.py en mode démo dans un navigateur local jetable : rien de ceci n'est chargé chez les visiteurs.
// Le plan (JSON) : { version: 2, lieu, sujet, cles: [[t, [x, y, z] (l'œil), [x, y, z] (ce qu'il regarde), champ en degrés], …] }, et ce que la version 2 ajoute :
//  - portrait : d'autres clés pour le 9:16 (sinon les mêmes, le champ ouvert en hauteur) ;
//  - allure : 'cles' (les temps des clés font la vitesse) ou 'reguliere' (vitesse égale le long du chemin, départ et arrivée en douceur) ;
//  - cible : null, ou { qui: 'voyageur' | 'compagnon' | l'id d'un habitant, haut } : l'œil la suit, à la place du point regardé ;
//  - voulus : [[de, à], …] en secondes : un passage serré voulu (sous une porte, entre deux branches), sans alerte ;
//  - conditions : { heure, meteo, graine, saison, vent, qualite } : lues par travelling.py à l'ouverture.
// Un plan de la version 1 se lit tel quel. L'horizon est toujours droit : la caméra ne penche jamais sur le côté.
async ({ lieu, plan, editeur, conditions, rayon }) => {
  const B = window.balade, M = B.monde(), monde = M.lieu.monde;
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js');
  const { chemin } = { /*CHEMIN*/ };
  const vec = (v) => new T.Vector3(...v), PORTRAIT = () => innerWidth < innerHeight;
  const pos = B.camera.position.toArray(), but = B.camera.getWorldDirection(new T.Vector3()).multiplyScalar(9).add(B.camera.position).toArray();
  let E = { cles: [[0, pos, but, 48], [5, pos.map((x, i) => x + (i === 1 ? 1.4 : 0)), but, 44]], portrait: null, sujet: false, allure: 'cles', cible: null, voulus: [] };

  // ---------------------------------------------------------------- Le plan, vérifié
  function verifierCles(cles, quoi) {
    if (!Array.isArray(cles) || cles.length < 2 || cles.length > 150) throw Error(`${quoi} : de 2 à 150 clés.`);
    const vecteur = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x) && Math.abs(x) < 10000);
    let dernier = -1;
    cles.forEach((c, i) => {
      if (!Array.isArray(c) || c.length !== 4 || !Number.isFinite(c[0]) || (!i && c[0] !== 0) || c[0] - dernier < 0.0499 || c[0] > 300
        || !vecteur(c[1]) || !vecteur(c[2]) || Math.hypot(...c[1].map((x, j) => x - c[2][j])) < 0.05 || !Number.isFinite(c[3]) || c[3] < 15 || c[3] > 100)
        throw Error(`${quoi}, clé ${i + 1} invalide. Départ à 0, écart minimal 0,05 s, champ de 15 à 100°.`);
      dernier = c[0];
    });
  }
  function verifier(p) {
    if (!p || p.lieu !== lieu || ![1, 2].includes(p.version)) throw Error('Lieu différent ou format de plan invalide.');
    verifierCles(p.cles, 'Plan');
    if (p.portrait) { verifierCles(p.portrait, 'Portrait'); if (p.portrait.at(-1)[0] !== p.cles.at(-1)[0]) throw Error('Le portrait doit durer autant que le plan.'); }
    if (p.allure && !['cles', 'reguliere'].includes(p.allure)) throw Error('Allure inconnue.');
    if (p.cible && !sujetDe(p.cible.qui)) throw Error(`Cible inconnue ici : ${p.cible.qui}.`);
    for (const v of p.voulus || []) if (!Array.isArray(v) || !(v[0] <= v[1])) throw Error('Passage voulu invalide.');
  }
  const sujetDe = (qui) => (qui === 'voyageur' ? B.etat : qui === 'compagnon' ? B.renard : M.passants?.find((q) => q.id === qui)?.etat);
  if (plan) { verifier(plan); E = { cles: plan.cles, portrait: plan.portrait || null, sujet: !!plan.sujet, allure: plan.allure || 'cles', cible: plan.cible || null, voulus: plan.voulus || [] }; }
  const planActuel = () => ({ version: 2, lieu, sujet: E.sujet, allure: E.allure, cible: E.cible, voulus: E.voulus, conditions, cles: E.cles, ...(E.portrait ? { portrait: E.portrait } : {}) });
  const duree = () => E.cles.at(-1)[0], arrondi = (x) => Math.round(x * 1000) / 1000;

  // ---------------------------------------------------------------- Le chemin : la même interpolation que les autres films (plans.js), puis l'allure et la cible
  const N = 900;
  let table = null;
  const cles = () => (PORTRAIT() && E.portrait) || E.cles;
  /** Le temps des clés où l'on est au temps t du film (allure régulière : le même chemin, à vitesse égale). */
  function tempsDuChemin(t) {
    if (E.allure !== 'reguliere') return t;
    const K = cles(), D = duree();
    if (table?.pour !== K || table.D !== D) {
      const L = new Float64Array(N + 1);
      let a = chemin(K, 0);
      for (let i = 1; i <= N; i++) {
        const b = chemin(K, (i / N) * D), d = Math.hypot(...b[0].map((x, j) => x - a[0][j]));
        // (tourner sur place est aussi un mouvement : l'angle du regard, compté à 6 m)
        const r = (c) => vec(c[1]).sub(vec(c[0])).normalize(), angle = r(a).angleTo(r(b));
        L[i] = L[i - 1] + d + angle * 6 + Math.abs(b[2] - a[2]) * 0.05;
        a = b;
      }
      table = { pour: K, D, L };
    }
    // (un sixième du temps pour partir, un sixième pour s'arrêter)
    const u = Math.min(1, Math.max(0, t / D)), r = 1 / 6, V = 1 / (1 - r), s = u < r ? (V * u * u) / (2 * r) : u > 1 - r ? 1 - (V * (1 - u) ** 2) / (2 * r) : V * (u - r / 2);
    const L = table.L, but = s * L[N];
    let i = 0, j = N;
    while (j - i > 1) { const m = (i + j) >> 1; if (L[m] <= but) i = m; else j = m; }
    return ((i + (L[j] > L[i] ? (but - L[i]) / (L[j] - L[i]) : 0)) / N) * D;
  }
  /** L'inverse : le moment du film où la caméra est sur une clé (allure régulière : pas forcément le temps écrit dans la clé). */
  function momentDe(q) {
    if (E.allure !== 'reguliere') return q;
    let a = 0, b = duree();
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (tempsDuChemin(m) < q) a = m; else b = m; }
    return q <= 0 ? 0 : b;
  }
  function pose(t) {
    const K = cles(), [de, vers, f] = chemin(K, tempsDuChemin(t));
    const S = E.cible && sujetDe(E.cible.qui);
    // (en hauteur, sans clés à part : le champ s'ouvre de moitié, pour garder du décor sur les côtés sans déformer)
    const champ = PORTRAIT() && !E.portrait ? T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(f) / 2) * 1.5)) : f;
    return [de, S ? [S.x, S.y + (E.cible.haut ?? 0.9), S.z] : vers, Math.max(15, Math.min(100, champ))];
  }

  // ---------------------------------------------------------------- La sonde : ce qu'il y a autour de l'œil, et devant ce qu'il regarde
  // La carte graphique dessine la distance de chaque chose autour de la caméra (six vues de 24 pixels) : les branches, les murs, les marches et les objets, tels
  // qu'ils sont dessinés, pas les blocs invisibles du jeu. La vapeur, l'eau et les reflets (transparents) ne comptent pas.
  const Q = 24, COUCHE = 9, cibleSonde = new T.WebGLRenderTarget(64, 64, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), pixels = new Uint8Array(64 * 64 * 4);
  const encre = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { portee: { value: 1 } },
    vertexShader: `attribute vec3 saison; varying vec3 vP; varying float vF; uniform float portee;
      #include <common>
      #include <skinning_pars_vertex>
      void main() {
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 m = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          m = instanceMatrix * m;
        #endif
        m = modelMatrix * m; vP = m.xyz; vF = step(0.5, saison.x); gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: `varying vec3 vP; varying float vF; uniform float portee;
      void main() { float d = min(distance(vP, cameraPosition) / portee, 0.9999); vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
        gl_FragColor = vec4(floor(d * 255.0) / 255.0, fract(d * 255.0), vF, 0.25 + 0.7 * abs(n.y)); }` });
  const oeil = new T.PerspectiveCamera(90, 1, 0.02, 2);
  oeil.layers.set(COUCHE);
  function marquer() { B.scene.traverse((o) => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.transparent || m.isShaderMaterial || m.isMeshBasicMaterial) o.layers.disable(COUCHE); else o.layers.enable(COUCHE); }); }
  /** Une vue de la sonde : [{ d (m), feuille, plat (0 à 1 : une face couchée), dir }] pour chaque pixel touché. */
  function vue(de, vers, champ, aspect, l, h, portee, haut) {
    const R = B.rendu, avant = R.getRenderTarget(), fond = B.scene.background, brume = B.scene.fog, tours = R.shadowMap.autoUpdate, couleur = R.getClearColor(new T.Color()), alpha = R.getClearAlpha();
    oeil.fov = champ; oeil.aspect = aspect; oeil.far = portee; oeil.up.set(0, 1, 0); if (haut) oeil.up.set(...haut);
    oeil.position.set(...de); oeil.lookAt(...vers); oeil.updateProjectionMatrix(); oeil.updateMatrixWorld();
    encre.uniforms.portee.value = portee; R.shadowMap.autoUpdate = false; B.scene.background = null; B.scene.fog = null; B.scene.overrideMaterial = encre;
    cibleSonde.viewport.set(0, 0, l, h); cibleSonde.scissor.set(0, 0, l, h); R.setClearColor(0x000000, 0); R.setRenderTarget(cibleSonde); R.clear(); R.render(B.scene, oeil);
    B.scene.overrideMaterial = null; B.scene.background = fond; B.scene.fog = brume; R.shadowMap.autoUpdate = tours;
    R.readRenderTargetPixels(cibleSonde, 0, 0, l, h, pixels); R.setRenderTarget(avant); R.setClearColor(couleur, alpha);
    const r = [], tan = Math.tan(T.MathUtils.degToRad(champ) / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
      const k = (y * l + x) * 4; if (pixels[k + 3] < 20) continue;
      r.push({ d: ((pixels[k] + pixels[k + 1] / 255) / 255) * portee, feuille: pixels[k + 2] > 128, plat: (pixels[k + 3] / 255 - 0.25) / 0.7, x: ((x + 0.5) / l * 2 - 1) * tan * aspect, y: ((y + 0.5) / h * 2 - 1) * tan });
    }
    return r;
  }
  const COTES = [['devant', 0, 0], ['à droite', -Math.PI / 2, 0], ['derrière', Math.PI, 0], ['à gauche', Math.PI / 2, 0], ['au-dessus', 0, Math.PI / 2], ['en dessous', 0, -Math.PI / 2]];
  const quoi = (p, cote) => (p.feuille ? 'une branche ou un feuillage' : cote === 'en dessous' && p.plat > 0.7 ? 'le sol ou une marche' : cote === 'au-dessus' && p.plat > 0.5 ? 'un toit ou un plafond' : p.plat > 0.7 ? 'un plancher, une marche ou un dessus de meuble' : 'un mur, un poteau ou un objet');
  /** Une petite boule de ce rayon posée sur l'œil au temps t, et le fil tendu jusqu'à ce qu'il regarde. */
  function sonder(t) {
    const [de, vers, champ] = pose(t), a = [], dir = vec(vers).sub(vec(de)), D = dir.length(), cap = Math.atan2(dir.x, dir.z);
    if (D < 0.05) throw Error(`Cadrage dégénéré à ${arrondi(t)} s`);
    const sol = M.lieu.terrain?.(de[0], de[2]);
    if (sol !== undefined && de[1] < sol) a.push({ sorte: 'dedans', quoi: 'le terrain : la caméra est dessous', cote: '', d: 0 });
    for (const [cote, tourne, leve] of COTES) {
      const c = cap + tourne, v = leve ? [de[0], de[1] + Math.sign(leve), de[2]] : [de[0] + Math.sin(c), de[1], de[2] + Math.cos(c)];
      const pres = vue(de, v, 90, 1, Q, Q, rayon * 1.8, leve ? [Math.sin(cap), 0, Math.cos(cap)] : null).filter((p) => p.d < rayon);
      if (pres.length > 1) { const p = pres.reduce((x, y) => (y.d < x.d ? y : x)); a.push({ sorte: 'contact', quoi: quoi(p, cote), cote, d: arrondi(p.d) }); }
    }
    // (au premier plan de l'image : une chose à moins d'1,1 m qui en couvre plus d'un vingtième)
    const aspect = innerWidth / innerHeight, l = aspect > 1 ? 48 : 27, h = aspect > 1 ? 27 : 48, devant = vue(de, vers, champ, aspect, l, h, 1.1);
    if (devant.length > l * h * 0.05) { const p = devant.reduce((x, y) => (y.d < x.d ? y : x)); a.push({ sorte: 'premier plan', quoi: quoi(p, 'devant'), cote: `${Math.round((devant.length / (l * h)) * 100)} % de l'image`, d: arrondi(p.d) }); }
    // (ce qu'on regarde : caché si la plupart des fils s'arrêtent bien avant)
    const fils = vue(de, vers, 2.2, 1, 9, 9, D * 1.02), coupes = fils.filter((p) => p.d < D - Math.max(2.5, D * 0.22));
    if (coupes.length > 45) { const p = coupes.sort((x, y) => x.d - y.d)[coupes.length >> 1]; a.push({ sorte: 'cible cachée', quoi: quoi(p, 'devant'), cote: `à ${arrondi(p.d).toFixed(1)} m, la cible est à ${D.toFixed(1)} m`, d: arrondi(p.d) }); }
    return a;
  }
  // (un contrôle qui ne voit rien dirait « chemin libre » partout, comme à son premier essai, son programme refusé en silence par la carte graphique :
  // avant de le croire, on vérifie qu'il voit le sol sous le voyageur)
  function essayer() {
    marquer();
    const e = B.etat, y = monde.hauteur(e.x, e.z, e.y + 0.3);
    const vu = vue([e.x, y + 1.2, e.z], [e.x, y - 1, e.z + 0.001], 60, 1, Q, Q, 6);
    if (vu.length < Q) throw Error('Le contrôle du chemin ne voit rien : ne pas s’y fier (travelling.js, la sonde).');
  }
  /** Tout le chemin, douze fois par seconde : [{ sorte, quoi, cote, d, de, a (s), voulu }], une ligne par gêne qui dure. */
  function controle(pas = 1 / 12) {
    essayer();
    const G = [], D = duree();
    for (let k = 0; k <= Math.ceil(D / pas); k++) {
      const t = Math.min(k * pas, D);
      for (const g of sonder(t)) {
        const q = G.find((e) => e.sorte === g.sorte && e.quoi === g.quoi && t - e.a < pas * 2.6);
        if (q) { q.a = arrondi(t); if (g.d < q.d) { q.d = g.d; q.cote = g.cote; } } else G.push({ ...g, de: arrondi(t), a: arrondi(t) });
      }
    }
    for (const g of G) g.voulu = E.voulus.some(([a, b]) => g.de >= a - 0.1 && g.a <= b + 0.1);
    return G;
  }

  // ---------------------------------------------------------------- L'image
  const canvas = B.rendu.domElement, css = document.createElement('style');
  css.textContent = 'body > *:not(#jeu):not(#atelier-v3):not(script):not(style){visibility:hidden!important} #jeu{visibility:visible!important}';
  document.head.append(css);
  let t = 0, lire = false, libre = null;
  function poser(de, vers, champ, dt) {
    M.cadre = { de: vec(de), vers: vec(vers), champ, entier: true };
    B.jeu.cacherVoyageur(!E.sujet);
    window.__pas(dt, []);
  }
  function cadre(q, dt = 0) {
    const p = pose(q);
    poser(...p, dt);
    if (E.cible && dt) M.cadre.vers.set(...pose(q)[1]); // (la cible a bougé pendant cette image)
    return p;
  }
  window.studioV3 = { image(q, dt) { cadre(q, dt); return canvas.toDataURL('image/jpeg', 0.965).split(',')[1]; }, plan: planActuel, controle, pose, sonder: (q) => { marquer(); return sonder(q); } };
  const info = () => ({ duree: duree(), temps: E.cles.map((x) => x[0]), cles: E.cles.length, dimensions: [canvas.width, canvas.height] });
  if (!editeur) return { ...info(), gene: controle() };

  // ---------------------------------------------------------------- L'atelier (seulement dans la fenêtre ouverte par travelling.py)
  const h = document.createElement('div'); h.id = 'atelier-v3'; document.body.appendChild(h);
  const el = h.attachShadow({ mode: 'open' });
  el.innerHTML = `<style>
    :host{position:fixed;inset:0;z-index:9999999;display:block;pointer-events:none;font:14px/1.35 system-ui;color:#fff}
    #voile{position:absolute;inset:0;pointer-events:auto;cursor:move} section,#ouvrir{pointer-events:auto}
    section{position:absolute;left:12px;right:12px;bottom:12px;max-width:900px;margin:auto;background:#112629ee;box-shadow:0 6px 24px #0004;border-radius:14px;padding:11px 14px}
    #ouvrir{position:absolute;right:12px;bottom:12px}
    div.l{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:5px 0}
    b{letter-spacing:1px;color:#ffddad;margin-right:auto} button,input,select{font:inherit;border:0;border-radius:5px;padding:5px;background:#fff9ed;color:#173237}
    button{cursor:pointer;padding:6px 10px}button:hover{background:#ffdebc}button:disabled{opacity:.45;cursor:default}input{width:63px}input[type=range]{width:70px;flex:auto;accent-color:#ff9968}input[type=checkbox]{width:auto}
    #save,#lire,#capture{background:#ffb98a}#libre.oui{background:#8fe0c0}#etat{color:#ffdc95;white-space:pre-line}label{display:flex;gap:4px;align-items:center}small{color:#bbd7d4} [hidden]{display:none!important}
    </style><div id="voile" hidden></div><button id="ouvrir" hidden>Ouvrir l’atelier</button><section>
    <div class="l"><b>TRAVELLING · ${lieu.toUpperCase()}</b><button id="annuler" title="Ctrl + Z">Annuler</button><button id="refaire" title="Ctrl + Y">Refaire</button><button id="format">Voir en 9:16</button><button id="save">Sauver</button><button id="fermer">Masquer</button></div>
    <div class="l"><button id="lire">Lire</button><button id="debut">Premier cadre</button><input id="curseur" aria-label="Temps" type="range" min="0" step="0.01"><button id="dernier">Dernier cadre</button><span id="temps"></span></div>
    <div class="l"><button id="libre">Caméra libre</button><button id="capture" title="La clé choisie prend la position actuelle">Capturer ici</button><button id="suite" title="Une nouvelle clé, 2 s après la dernière, à la position actuelle">Capturer à la suite</button>
      <label><input id="sujet" type="checkbox">Voyageur visible</label><label>Suivre <select id="cible"><option value="">le point choisi</option></select></label><label>Vitesse <select id="allure"><option value="cles">selon les clés</option><option value="reguliere">régulière</option></select></label></div>
    <div class="l"><select id="liste" aria-label="Clé"></select><button id="ajout">Insérer ici</button><button id="double">Dupliquer</button><button id="retirer">Supprimer</button><label>Temps <input type="number" step=".1" id="sec"></label><label>Champ <input type="number" step="1" min="15" max="100" id="fov"></label></div>
    <div class="l" id="coords"></div><div class="l"><button id="verif">Vérifier le chemin</button><button id="voulu" hidden>Ces passages sont voulus</button><small>Caméra libre : glisser pour tourner, ZQSD ou flèches pour avancer, A et E pour descendre et monter, Maj pour aller vite, molette pour le champ.</small></div>
    <div id="etat" role="status"></div></section>`;
  const $ = (id) => el.getElementById(id), etat = (x) => { $('etat').textContent = x; };
  let index = 0, gene = null;
  const passe = [], avenir = [], copie = () => JSON.stringify(E);
  const jouer = (x) => { lire = x; $('lire').textContent = x ? 'Pause' : 'Lire'; };
  const CLES = () => cles();
  function voir(v, dt = 0) {
    t = Math.max(0, Math.min(duree(), v));
    if (!libre) cadre(t, dt);
    $('curseur').value = t; $('temps').textContent = `${t.toFixed(2)} / ${duree()} s`;
  }
  const champs = ['X', 'Y', 'Z', 'Cible X', 'Y', 'Z'];
  $('coords').innerHTML = champs.map((k, i) => `<label>${k}<input id="c${i}" type="number" step=".1"></label>`).join('');
  $('cible').innerHTML += ['voyageur', 'compagnon', ...(M.passants || []).map((q) => q.id)].map((q) => `<option value="${q}">${q}</option>`).join('');
  function selection(i) {
    const K = CLES();
    index = Math.max(0, Math.min(K.length - 1, i)); jouer(false);
    $('sujet').checked = E.sujet; $('allure').value = E.allure; $('cible').value = E.cible?.qui || ''; $('curseur').max = duree();
    $('liste').innerHTML = K.map((c, k) => `<option value="${k}">Clé ${k + 1} · ${c[0]} s</option>`).join('');
    const [sec, de, vers, f] = K[index]; $('liste').value = index; $('sec').value = sec; $('sec').disabled = index === 0; $('fov').value = f;
    [...de, ...vers].forEach((x, k) => { $('c' + k).value = x; });
    $('annuler').disabled = !passe.length; $('refaire').disabled = !avenir.length; $('format').textContent = PORTRAIT() ? 'Voir en 16:9' : 'Voir en 9:16';
    voir(momentDe(sec));
  }
  /** Tout changement passe par ici : vérifié, annulable (Ctrl + Z). fn renvoie la clé à choisir ensuite. */
  function modifier(fn) {
    const avant = copie(), j = index;
    try { const k = fn(); verifier(planActuel()); passe.push(avant); if (passe.length > 200) passe.shift(); avenir.length = 0; gene = null; $('voulu').hidden = true; etat(''); selection(k ?? index); }
    catch (e) { E = JSON.parse(avant); selection(j); etat(e.message); }
  }
  const remonter = (de, vers) => { if (!de.length) return; vers.push(copie()); E = JSON.parse(de.pop()); table = null; selection(index); };
  $('annuler').onclick = () => remonter(passe, avenir); $('refaire').onclick = () => remonter(avenir, passe);
  for (const id of ['sec', 'fov', ...champs.map((_, k) => 'c' + k)]) $(id).onchange = () => modifier(() => {
    const v = champs.map((_, k) => $('c' + k).valueAsNumber);
    CLES()[index] = [$('sec').valueAsNumber, v.slice(0, 3), v.slice(3), $('fov').valueAsNumber]; table = null; return index;
  });
  $('liste').onchange = () => { quitter(); selection(+$('liste').value); };
  $('curseur').oninput = () => { quitter(); jouer(false); voir(+$('curseur').value); };
  $('sujet').onchange = () => modifier(() => { E.sujet = $('sujet').checked; });
  $('allure').onchange = () => modifier(() => { E.allure = $('allure').value; });
  $('cible').onchange = () => modifier(() => { E.cible = $('cible').value ? { qui: $('cible').value, haut: 0.9 } : null; });
  $('ajout').onclick = () => modifier(() => {
    const K = CLES(), q = tempsDuChemin(t), k = K.findIndex((c) => c[0] >= q);
    if (k < 1) throw Error('Choisir un temps entre deux clés.');
    const [a, b, f] = chemin(K, q); K.splice(k, 0, [arrondi(q), a.map(arrondi), b.map(arrondi), arrondi(f)]); table = null; return k;
  });
  $('double').onclick = () => modifier(() => {
    const K = CLES(), c = structuredClone(K[index]), n = K[index + 1];
    c[0] = arrondi(n ? (c[0] + n[0]) / 2 : c[0] + 2);
    if (!n && E.portrait) throw Error('Avec des clés à part pour le 9:16, dupliquer une clé au milieu du plan.');
    K.splice(index + 1, 0, c); table = null; return index + 1;
  });
  $('retirer').onclick = () => modifier(() => { if (!index) throw Error('Garder la première clé.'); CLES().splice(index, 1); table = null; return index - 1; });
  // --- la caméra libre
  function quitter() { if (!libre) return; libre = null; $('voile').hidden = true; $('libre').classList.remove('oui'); }
  $('libre').onclick = () => {
    if (libre) { quitter(); voir(t); return; }
    jouer(false);
    const [de, vers, f] = pose(t), d = vec(vers).sub(vec(de));
    libre = { de, cap: Math.atan2(d.x, d.z), leve: Math.asin(d.y / d.length()), loin: d.length(), champ: f, touches: new Set() };
    $('voile').hidden = false; $('libre').classList.add('oui'); etat('Caméra libre : se placer, puis « Capturer ici » ou « Capturer à la suite ».');
  };
  const viseLibre = () => [libre.de[0] + Math.sin(libre.cap) * Math.cos(libre.leve) * libre.loin, libre.de[1] + Math.sin(libre.leve) * libre.loin, libre.de[2] + Math.cos(libre.cap) * Math.cos(libre.leve) * libre.loin];
  const cleIci = (q) => { const [de, vers, f] = libre ? [libre.de, viseLibre(), libre.champ] : pose(t); return [q, de.map(arrondi), vers.map(arrondi), Math.round(f)]; };
  $('capture').onclick = () => { const c = cleIci(CLES()[index][0]); quitter(); modifier(() => { CLES()[index] = c; table = null; return index; }); };
  $('suite').onclick = () => { const c = cleIci(arrondi(duree() + 2)); quitter(); modifier(() => { E.cles.push(c); if (E.portrait) E.portrait.push(structuredClone(c)); table = null; return E.cles.length - 1; }); };
  let tire = null;
  $('voile').onpointerdown = (e) => { tire = [e.clientX, e.clientY]; $('voile').setPointerCapture(e.pointerId); };
  $('voile').onpointermove = (e) => { if (!tire || !libre) return; libre.cap += (e.clientX - tire[0]) * 0.0035; libre.leve = Math.max(-1.45, Math.min(1.45, libre.leve + (e.clientY - tire[1]) * 0.0035)); tire = [e.clientX, e.clientY]; };
  $('voile').onpointerup = () => { tire = null; };
  $('voile').onwheel = (e) => { if (libre) libre.champ = Math.max(15, Math.min(100, libre.champ + Math.sign(e.deltaY) * 2)); };
  const saisie = (e) => /INPUT|SELECT/.test(e.composedPath()[0]?.tagName) && e.composedPath()[0].type !== 'range' && e.composedPath()[0].type !== 'checkbox';
  addEventListener('keydown', (e) => {
    if (saisie(e)) { e.stopImmediatePropagation(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyZ' || e.key === 'z')) { e.preventDefault(); remonter(...(e.shiftKey ? [avenir, passe] : [passe, avenir])); }
    else if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); remonter(avenir, passe); }
    else if (libre) libre.touches.add(e.key.toLowerCase());
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', (e) => { libre?.touches.delete(e.key.toLowerCase()); e.stopImmediatePropagation(); }, true);
  function voler(dt) {
    const K = libre.touches, a = (...q) => (q.some((x) => K.has(x)) ? 1 : 0), v = (K.has('shift') ? 14 : 4) * dt;
    const av = a('z', 'w', 'arrowup') - a('s', 'arrowdown'), co = a('d', 'arrowright') - a('q', 'arrowleft'), m = a('e') - a('a');
    libre.de = [libre.de[0] + (Math.sin(libre.cap) * Math.cos(libre.leve) * av - Math.cos(libre.cap) * co) * v, libre.de[1] + (Math.sin(libre.leve) * av + m) * v, libre.de[2] + (Math.cos(libre.cap) * Math.cos(libre.leve) * av + Math.sin(libre.cap) * co) * v];
    poser(libre.de, viseLibre(), libre.champ, dt);
  }
  // --- les vérifications, la lecture, l'enregistrement
  const phrase = (g) => `${g.de.toFixed(1)}${g.a > g.de ? ` à ${g.a.toFixed(1)}` : ''} s · ${g.sorte} : ${g.quoi}${g.cote ? `, ${g.cote}` : ''}${g.sorte === 'contact' ? ` (à ${Math.round(g.d * 100)} cm)` : ''}${g.voulu ? ' · voulu' : ''}`;
  $('verif').onclick = () => { quitter(); gene = controle(); voir(t); const n = gene.filter((g) => !g.voulu); $('voulu').hidden = !n.length; etat(gene.length ? gene.map(phrase).join('\n') : 'Rien autour de la caméra, et ce qu’elle regarde reste visible tout du long.'); };
  $('voulu').onclick = () => { const n = gene.filter((g) => !g.voulu).map((g) => [g.de, g.a]); modifier(() => { E.voulus = [...E.voulus, ...n]; }); };
  // (la demande part chez Python, qui change la fenêtre à son tour suivant)
  $('format').onclick = async () => {
    quitter(); jouer(false);
    const avant = innerWidth;
    window.formatV3(PORTRAIT() ? 'paysage' : 'portrait');
    for (let i = 0; i < 80 && innerWidth === avant; i++) await new Promise((x) => setTimeout(x, 50));
    setTimeout(() => { table = null; selection(index); }, 350);
  };
  $('lire').onclick = () => { quitter(); if (t >= duree()) voir(0); jouer(!lire); };
  $('debut').onclick = () => { quitter(); selection(0); }; $('dernier').onclick = () => { quitter(); selection(CLES().length - 1); };
  $('save').onclick = async () => { try { etat(`Enregistré : ${await window.sauverPlanV3(planActuel())}`); } catch (e) { etat(e.message); } };
  $('fermer').onclick = () => { el.querySelector('section').hidden = true; $('ouvrir').hidden = false; };
  $('ouvrir').onclick = () => { el.querySelector('section').hidden = false; $('ouvrir').hidden = true; };
  for (const nom of ['wheel', 'pointerdown', 'pointermove', 'pointerup']) h.addEventListener(nom, (e) => e.stopPropagation());
  selection(0);
  let precedent = performance.now();
  requestAnimationFrame(function image(now) {
    const dt = Math.max(0, Math.min(0.1, (now - precedent) / 1000)); precedent = now;
    if (libre) voler(dt); else if (lire) { voir(t + dt, dt); if (t >= duree()) jouer(false); }
    requestAnimationFrame(image);
  });
  return info();
}
