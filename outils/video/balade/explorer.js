// Les prises de « Explore Japan with this game » (explorer.py les filme ; plan-explorer.md) : on joue, avec le vrai joystick et le vrai bouton A.
// Injecté après plans.js, dont il reprend les outils (window.__O) et le contrat (window.__film : duree, preparer, demarrer, t).
// Une prise : { duree, preparer(o) (en temps réel, avant le ralenti ; elle joue la scène jusqu'au moment à filmer), debut, chaque(t, dt, o), quand }.
(() => {
  const O = window.__O, B = O.B, e = O.e, PI = Math.PI, M = () => B.monde(), $ = (s) => document.querySelector(s);
  const attendre = O.attendre, bord = (v, a, b) => Math.min(b, Math.max(a, v));
  // ---- les doigts : de vrais pointeurs posés sur le joystick et sur le bouton A
  let doigt = false;
  const joy = (x, y) => {
    const r = $('.joystick').getBoundingClientRect(), o = { pointerId: 7, bubbles: true, cancelable: true, clientX: r.left + r.width / 2 + (x * r.width) / 2, clientY: r.top + r.height / 2 - (y * r.height) / 2 };
    if (!doigt) { doigt = true; $('.joystick').dispatchEvent(new PointerEvent('pointerdown', o)); }
    $('.joystick').dispatchEvent(new PointerEvent('pointermove', o));
  };
  const bouger = (x, y) => { $('.joystick span').style.transform = `translate(${x * 34}px, ${-y * 34}px)`; }; // (il montre ce que la planche fait : elle tourne toute seule, voir planche)
  const A = () => { $('.bouton-a').classList.add('appui-film'); setTimeout(() => $('.bouton-a').classList.remove('appui-film'), 130); O.appuyer(); };
  const loin = (...ids) => { for (const id of ids) { const p = O.passant(id); if (p) Object.assign(p.etat, { x: 400, z: 400, ronde: null }); } };
  // les pas du voyageur (quand un pied se pose) : le montage coupe d'un lieu à l'autre sur le même pied
  const pas = (window.__pas_poses = []); let pose = false;
  const noterPas = () => { if (pose) return; pose = true; const J = M().joueur, a = J.animer; J.animer = function (...x) { const r = a.apply(this, x); if (r) pas.push([+window.__film.t().toFixed(3), r]); return r; }; };

  // ---- de face, la course : le voyageur toujours à la même place et à la même taille dans l'image, son lieu derrière lui
  const TAILLE = 4.4 * Math.tan((24 * PI) / 180), PIEDS = 0.6; // (les pieds : 80 % de la hauteur de l'image)
  /** La caméra devant lui. repere [x, z] : ce qu'on veut voir derrière lui (sinon : ce qu'il quitte) ; ecart : un peu de côté (radians) ; champ, h : en hauteur. */
  const face = ({ repere, ecart = 0, champ = 48, h = 0.75 }) => {
    const d = TAILLE / Math.tan((champ * PI) / 360), a = repere ? Math.atan2(e.x - repere[0], e.z - repere[1]) + ecart : e.cap + ecart, s = Math.sin(a), k = Math.cos(a);
    const p = Math.atan(PIEDS * Math.tan((champ * PI) / 360)) - Math.atan(h / d), de = [e.x + s * d, e.y + h, e.z + k * d];
    O.cadre(de, [de[0] - s * 5, de[1] + Math.tan(p) * 5, de[2] - k * 5], champ); M().cadre.entier = true;
  };
  const course = ({ de, vers, y = 60, nuit, sans = [], duree = 1.5, ...cam }) => ({
    duree,
    async preparer(o) { if (nuit) await o.nuitTout(true); loin(...sans); o.placer(de[0], de[1], ...vers, { y }); noterPas(); face(cam); },
    debut(o) { o.tenir('KeyW', 'ShiftLeft'); },
    chaque(t, dt, o) { loin(...sans); o.viser(...vers, 0.4); face(cam); },
  });
  // ---- derrière lui, le joystick poussé : la balade telle qu'on la joue
  const balade = ({ de, route, y = 60, sans = [], duree = 1.6, tangage = 0.2, distance = 5.6, pousse = [0, 1] }) => ({
    duree,
    preparer(o) { loin(...sans); o.placer(de[0], de[1], ...route[0], { y, tangage, distance }); o.k = 0; },
    debut(o) { o.tenir('ShiftLeft'); },
    chaque(t, dt, o) {
      loin(...sans);
      if (o.k < route.length - 1 && Math.hypot(e.x - route[o.k][0], e.z - route[o.k][1]) < 1.6) o.k++;
      const voulu = Math.atan2(-(route[o.k][0] - e.x), -(route[o.k][1] - e.z)), d = Math.atan2(Math.sin(voulu - B.cam.lacet), Math.cos(voulu - B.cam.lacet));
      B.cam.lacet += d * 0.1; joy(bord(pousse[0] * 0.5 - d * 1.2, -0.7, 0.7), 0.94);
    },
  });

  const PRISES = {
    // ---- l'accroche : on court, et le Japon change autour de nous. La première prise sert aussi à la fin : il nous salue, puis repart
    'ex-itsukushima': {
      duree: 5,
      preparer(o) { o.placer(29.6, -10.4, 34, 0); noterPas(); o.k = 0; face({ repere: [0, -70], ecart: 0.03 }); e.cap = Math.atan2(e.x, e.z + 70) + 0.03; },
      quand: [[0.35, () => M().joueur.geste('coucou')], [2.55, () => M().joueur.geste(null)], [2.6, (o) => o.tenir('KeyW')], [2.95, (o) => o.tenir('ShiftLeft')]],
      chaque(t, dt, o) { if (t > 2.5) o.viser(36.5, 6, 0.3); face({ repere: [0, -70], ecart: 0.03 }); },
    },
    'ex-himeji': course({ de: [0, 9], vers: [0, 40], repere: [0, -56], ecart: 0.1, sans: ['touriste'] }),
    'ex-motonosumi': course({ de: [17.4, 3.4], vers: [8, 5.7], champ: 58, h: 1.9 }),
    'ex-tottori': course({ de: [28, -42], vers: [40, -30], h: 1.5 }),
    'ex-iiyama': course({ de: [0.3, 22], vers: [0.3, 50], ecart: 0.06 }),
    'ex-kinkakuji': course({ de: [24.6, 0], vers: [41, 12], repere: [0, 0], ecart: -0.1, sans: ['kimono', 'touriste'] }),
    'ex-mino': course({ de: [3, -14], vers: [10, -32] }),

    // ---- le compagnon : la scène du choix, telle quelle ; on hésite, puis Kon
    'ex-amis': {
      duree: 3.6,
      async preparer(o) { o.appuyer(); for (let i = 0; i < 60 && !o.choix(); i++) { await attendre(120); if (!o.choix() && o.dialogue()) o.appuyer(); } await attendre(500); },
      quand: [...[[0.3, 'ArrowDown'], [0.68, 'ArrowDown'], [1.05, 'ArrowDown'], [1.43, 'ArrowUp'], [1.62, 'ArrowUp'], [1.81, 'ArrowUp']].map(([t, c]) => [t, (o) => { o.touche(c, true); o.touche(c, false); }]), [2.25, () => A()]],
      chaque() { const c = M().cadre; if (c && !c.prise) { if (!c.orig) c.orig = { de: c.de.clone(), vers: c.vers.clone() }; c.de.copy(c.orig.de).lerp(c.orig.vers, 0.2); c.vers.copy(c.orig.vers); c.vers.y -= 0.42; } },
    },
    // ---- la balade, joystick en main : quatre lieux
    'ex-gokayama': balade({ de: [13.6, -36], route: [[10, -32], [3, -14], [0, 6]] }),
    'ex-bouddhas': balade({ de: [0, 26], route: [[0, 18], [0, 8]] }),
    'ex-nagoro': balade({ de: [2, 6], route: [[-20, 6]] }),
    'ex-dogo-jour': balade({ de: [-46, 2.6], route: [[-24, 2.4]] }),

    // ---- ce qu'on y fait
    'ex-barque': {
      duree: 3.6,
      preparer(o) {
        o.jeu.embarquer(); const b = M().barque, ar = M().lieu.barque.arrose;
        Object.assign(b, { x: ar.x + 6.5, z: ar.z + 1.5, v: 0, w: 0 }); b.cap = Math.atan2(ar.x - b.x, ar.z - b.z); B.cam.lacet = b.cap + PI + 0.35; B.camera.userData.place = false;
      },
      debut(o) { o.tenir('KeyW'); },
      chaque() { joy(0.05, 0.95); },
    },
    // la gorge, vue de l'eau : la barque avance vers la cascade entière
    'ex-gorge': {
      duree: 2.2,
      preparer(o) {
        o.jeu.embarquer(); const b = M().barque, ar = M().lieu.barque.arrose;
        Object.assign(b, { x: ar.x + 4.2, z: ar.z + 9.5, v: 0, w: 0 }); b.cap = Math.atan2(ar.x - b.x, ar.z - b.z); o.ar = ar;
        B.cam.lacet = b.cap + PI; B.camera.userData.place = false;
      },
      debut(o) { o.tenir('KeyW'); },
      chaque(t, dt, o) { const b = M().barque, d = Math.atan2(o.ar.x - b.x, o.ar.z - b.z), s = Math.sin(d), k = Math.cos(d); o.cadre([b.x - s * 5.4 + k * 0.5, e.y + 2.1, b.z - k * 5.4 - s * 0.5], [b.x + s * 6 + k * 0.1, e.y + 2.5 - 0.2 * t, b.z + k * 6 - s * 0.1], 70); M().cadre.entier = true; },
    },
    'ex-planche': {
      duree: 3.4,
      async preparer(o) {
        const m = o.passant('moniteur');
        o.placer(m.etat.x + 0.2, m.etat.z - 1.4, m.etat.x, m.etat.z, { y: 50, compagnon: false }); o.compagnon(m.etat.x + 1.4, m.etat.z - 1.4, 0, 50);
        // (elle descend toute seule en zigzag dans les portes : plans.js, tt-planche ; le joystick montre ce qu'elle fait)
        const c = M().lieu.conduite, maj = c.maj, zRiv = (x) => -165 + 2.5 * Math.sin(x * 0.011 + 0.7) + 1.2 * Math.sin(x * 0.029 + 2.0);
        c.maj = function (dt, pousse, vire, etat, cam, renard) {
          if (c.autre) return maj.call(this, dt, pousse, vire, etat, cam, renard);
          if (!o.piste) o.piste = { xd: etat.x, zd: etat.z, zf: zRiv(etat.x) + 15 };
          const P = o.piste, f = Math.min(1.05, (etat.z - P.zd) / (P.zf - P.zd) + 0.055), cible = [P.xd - 2.6 * Math.cos((PI * (f - 0.17)) / 0.14) * (f < 0.95 ? 1 : 0), P.zd + (P.zf - P.zd) * f];
          const voulu = Math.atan2(cible[0] - etat.x, cible[1] - etat.z), d = Math.atan2(Math.sin(voulu - c.cap), Math.cos(voulu - c.cap)), v = bord(-d * 3, -1, 1);
          bouger(v * 0.9, 0.2); return maj.call(this, dt, pousse, v, etat, cam, renard);
        };
        o.agir('moniteur'); const t0 = performance.now(), temps = () => parseFloat($('.chrono')?.textContent) || 0;
        while (!(M().lieu.conduite.actif && temps() > 13.5 && temps() < 40) && performance.now() - t0 < 60000) { o.lire((performance.now() - t0) / 1000, { delai: 0.15 }); await attendre(16); }
      },
    },
    // la fondue dans l'igloo, la nuit : d'abord le village allumé, puis dedans
    'ex-igloo': {
      duree: 1.2,
      async preparer(o) { o.placer(4, -322, 4, -340, { compagnon: false }); o.compagnon(5, -321, PI); await o.nuitTout(true); await attendre(1500); },
      chaque(t, dt, o) { o.cadre(...o.chemin([[0, [-2.5, 18.2, -313.5], [-7, 14.6, -334], 56], [0.45, [-7.6, 16.8, -319.5], [-10, 15.1, -334], 56], [0.95, [-10.2, 15.35, -327.6], [-10.6, 15.1, -334], 56]], t)); },
    },
    'ex-fondue': {
      duree: 2.6,
      async preparer(o) {
        await o.nuitTout(true);
        const I = o.inter('monKamakura'); o.placer(I.x, I.z + 0.6, I.x, I.z - 2, { compagnon: false }); o.compagnon(I.x + 1.4, I.z + 1.2, PI);
        o.jeu.donner('nabe'); o.jeu.cadrer = () => {}; o.agir('monKamakura');
        const t0 = performance.now(), J = M().joueur, geste = J.geste; let mange = 0; J.geste = function (g) { if (g) mange = performance.now(); return geste.call(this, g); };
        while (performance.now() - t0 < 25000 && !(mange && performance.now() - mange > 900)) { o.lire((performance.now() - t0) / 1000, { delai: 0.2 }); if (!o.assis && e.z < I.z - 2.4) o.assis = [e.x, e.z]; await attendre(16); }
        if (!o.assis) o.assis = [e.x, e.z];
      },
      chaque(t, dt, o) { const [x, z] = o.assis; o.cadre([x + 0.5 - 0.06 * t, 15.18, z + 2.2 - 0.08 * t], [x + 0.05, 14.66, z + 0.2], 56); M().cadre.entier = true; },
    },
    // le sumo : le duel joué jusqu'au coup gagnant (toujours ce qui bat le signe du rival), puis filmé
    'ex-sumo': {
      duree: 3.6,
      async preparer(o) {
        Object.assign(e, { x: 1.5, z: 8.6 });
        const BAT = { ruse: 'charge', charge: 'garde', garde: 'ruse' }; O.inter('sumo').action(B.jeu);
        for (let i = 0; i < 1500; i++) {
          await attendre(60); const h = $('.arene'), T = [...document.querySelectorAll('.technique')].filter((t) => t.offsetParent);
          if (!T.length) { O.appuyer(); continue; }
          const veut = BAT[(h.dataset.signe || 'ruse').split(' ')[0]], c = T.filter((t) => !t.classList.contains('pas-prete') && t.querySelector('.genre-rond').classList.contains(veut)).at(-1) || T[0];
          const force = (c.textContent.match(/★/g) || []).length, p = (parseFloat(h.querySelector('.arene-pion.moi').style.left) - 45.5) / 7;
          if (p + force >= 6) {
            // (les éclairs des techniques changent d'un coup la lumière du lieu : au montage, on croit à un défaut ; elle reste celle du jour)
            (B.scene || M().scene).traverse((n) => { if (n.isHemisphereLight) { const v = n.intensity; for (const k of ['set', 'setHex', 'setRGB', 'copy', 'lerp', 'lerpColors']) n.color[k] = function () { return this; }; Object.defineProperty(n, 'intensity', { get: () => v, set() {} }); } });
            o.fini = c; return;
          }
          c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await attendre(300);
        }
      },
      quand: [[0.5, (o) => { const v = window.setTimeout; window.setTimeout = (f, ms, ...a) => v(f, ms > 600 ? 120 : ms, ...a); o.fini?.classList.add('appui-film'); o.fini?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }]],
      // (la caméra du duel, avancée et plus basse : les deux compagnons sous le panneau)
      chaque(t, dt, o) { o.cadre(...o.chemin([[0, [5.0, 1.9, 3.75], [2.0, 0.88, 3.75], 62], [1.9, [4.85, 1.85, 3.7], [1.85, 0.84, 3.7], 62], [2.9, [4.75, 1.8, 2.7], [1.75, 0.8, 2.5], 62], [3.6, [4.7, 1.8, 2.6], [1.7, 0.8, 2.4], 62]], t)); M().cadre.entier = true; },
    },
    // le tampon qui tombe dans le carnet, puis la garde-robe : une tenue par temps
    'ex-tampon': {
      duree: 2,
      preparer(o) { const i = o.inter('torii') || M().lieu.interactions.find((q) => q.tampon); o.placer(31.5, -9.5, 0, -70, { tangage: 0.04, distance: 6.2 }); void i; },
      quand: [[0.05, () => B.jeu.tampon(M().lieu.tampons[0].id)]],
    },
    'ex-tenues': {
      duree: 3.4,
      async preparer(o) { o.placer(30, 24, 20, 10, { compagnon: true }); await attendre(300); e.cap0 = e.cap; $('.btn-tenue').click(); await attendre(900); $('.garde-robe [data-piece="yukata"]')?.closest('section').scrollIntoView(); await attendre(200); },
      chaque(t, dt, o) { const c = e.cap0; e.cap = c; o.cadre([e.x + Math.sin(c) * 4.1, e.y + 0.9, e.z + Math.cos(c) * 4.1], [e.x, e.y + 0.28, e.z], 52); M().cadre.entier = true; },
      quand: ['yukata', 'happi', 'kimonoOr', 'armure'].map((p, i) => [0.6 + i * 0.375, () => { const b = $(`.garde-robe [data-piece="${p}"]`), y = $('.garde-robe').scrollTop; b?.click(); $('.garde-robe').scrollTop = y; }]),
    },
    // le feu d'artifice derrière le château
'ex-feux': {
      duree: 3.4,
      async preparer(o) {
        loin('touriste'); o.placer(0.4, 9.5, 0, -56, { compagnon: false }); o.compagnon(1.65, 9.7, e.cap); await o.nuitTout(true); await attendre(1200);
        const F = M().feux; F.spectacle({ x: 0, y: 0, z: -118, large: 0, haut: [50, 60], echelle: 2.5 }, {}); F.arreter(); // (la taille des gerbes ; pas de fusée au hasard)
        // (les couleurs du jeu : 0 rouge, 3 or, 5 rose, 6 violet, 7 turquoise)
        o.gerbe = (x, y, nom, teinte) => { globalThis.__teinte = teinte; const { c, force } = F.poser(x, y, -118, nom), L = M().flash; L.c.setRGB(...c); L.v = Math.min(0.9, L.v + 0.35 * force); };
        o.gerbe(-24, 60, 'botan', 5); await attendre(300); o.gerbe(26, 56, 'kiku', 3); await attendre(350);
      },
      // (une gerbe sur chaque temps de la musique, 0,375 s ; trois ensemble pour finir)
      quand: [[0, 3, 73, 'double', 0], [0.375, -28, 54, 'botan', 3], [0.75, 27, 69, 'kiku', 5], [1.125, -8, 78, 'senrin', 7], [1.5, -20, 66, 'double', 6], [1.5, 31, 54, 'botan', 3], [1.875, 10, 77, 'kiku', 0], [2.25, -27, 58, 'double', 5], [2.25, 25, 66, 'double', 7], [2.25, -1, 76, 'yanagi', 3], [2.8, 14, 60, 'kiku', 0]]
        .map(([t, x, y, nom, c]) => [t, (o) => o.gerbe(x, y, nom, c)]),
      chaque(t, dt, o) { loin('touriste'); o.cadre([e.x + 0.9, e.y + 0.7, e.z + 5.2 - 0.14 * t], [e.x, e.y + 7.2, e.z - 20], 60); M().cadre.entier = true; },
    },
  };

  const prise = PRISES[window.__PRISE_EX]; if (!prise) throw new Error('prise inconnue : ' + window.__PRISE_EX);
  let debut = null, avant = 0; const faits = new Set(), t = () => (debut === null ? 0 : (performance.now() - debut) / 1000);
  function boucle() {
    const tf = t(), dt = Math.max(0, tf - avant); avant = tf;
    for (const [i, [tq, fn]] of (prise.quand || []).entries()) if (tf >= tq && !faits.has(i)) { faits.add(i); fn(O); }
    prise.chaque?.(tf, dt, O);
    if (tf < prise.duree + 0.3) requestAnimationFrame(boucle); else O.lacher();
  }
  window.__film = { duree: prise.duree, preparer: async () => { await prise.preparer?.(O); }, demarrer() { debut = performance.now(); avant = 0; prise.debut?.(O); prise.chaque?.(0, 0, O); requestAnimationFrame(boucle); }, t };
})();
