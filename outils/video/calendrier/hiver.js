// ================================================================
//  Les prises de la vidéo d'hiver de la carte (2026-12-05, plan-hiver.md) : la vraie carte au 8 décembre 2026, telle qu'un visiteur
//  la voit sur son téléphone (432 × 768 à ×2,5 = 1080 × 1920, 60 images/s), avec son interface. Moteur des vidéos d'Halloween
//  (halloween/rushes.py, commun.js) ; rushes.py (ce dossier) avance l'horloge de la page, range les cases 1 à 7 déjà ouvertes,
//  pose les lieux de la manche de Noël (window.__LIEUX_JEU) et branche le faux lecteur TikTok (l'extrait de la vidéo du lac Kussharo).
//  Les appuis tombent sur des temps de la musique (« J-pop énergique » courte, 160 BPM : un temps = 0,375 s).
// ================================================================
(() => {
  const $ = (q) => document.querySelector(q);
  const milieu = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const camera = (c) => ({ center: [c[0], c[1]], zoom: c[2], pitch: c[3], bearing: c[4] });
  const lisse = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const T = 0.375;
  // l'interface du téléphone reste (c'est la carte qu'on montre) ; seulement cachés : le filigrane, les boutons de réglage, l'aide,
  // les bulles, les crédits de la carte. La neige tombe aussi pendant que la caméra bouge (ambiance.js la cache dès que la carte
  // bouge, pour les téléphones lents).
  const CSS = `
    .filigrane, .maplibregl-ctrl-bottom-right, .maplibregl-ctrl-bottom-left, #btn-dev, .btn-qualite, .aide, .toast, .visites { display: none !important; }
    .saison.repos { opacity: 1 !important; visibility: visible !important; }
    .saison.repos * { animation-play-state: running !important; }`;

  /** L'épingle d'un lieu (la plus proche de ses coordonnées, à l'écran). */
  const epingle = (ll) => {
    const p = window.carte.project(ll);
    let meilleure = null, d = Infinity;
    for (const el of document.querySelectorAll('.repere')) {
      const r = el.getBoundingClientRect();
      const dd = Math.hypot(r.left + r.width / 2 - p.x, r.bottom - p.y);
      if (dd < d) { d = dd; meilleure = el; }
    }
    return meilleure;
  };
  const KUSSHARO = [144.32541, 43.60384];

  // ---------------------------------------------------------------- hv-carte
  // Les cygnes de la carte sur le lac Kussharo, sous la neige (raccord avec les vrais cygnes de l'accroche), puis tout le Japon et
  // ses épingles ; un doigt sur l'interrupteur jour / nuit : la carte passe à la nuit.
  const DEPART = [144.35, 43.64, 11.4, 50, 0];
  const LARGE = [137.7, 37.5, 4.45, 0, 0];
  const carteHiver = () => {
    const film = window.__creerFilm({ duree: 6.4, css: CSS });
    const { map, chaqueImage, quand, toucher, tuilesPretes, attendre } = film;
    const s = (z) => 2 ** -z;
    chaqueImage((t) => {
      let c;
      if (t < 0.45) c = DEPART.map((v, i) => v + (i === 2 ? 0.1 * t / 0.45 : 0));
      else if (t < 3.75) {
        // le recul : le zoom en douceur, le centre au pas de l'échelle (le lac reste au milieu tant qu'on est près, puis glisse)
        const u = lisse((t - 0.45) / 3.3);
        const z0 = DEPART[2] + 0.1, z = z0 + (LARGE[2] - z0) * u;
        const k = (s(z) - s(z0)) / (s(LARGE[2]) - s(z0));
        c = [DEPART[0] + (LARGE[0] - DEPART[0]) * k, DEPART[1] + (LARGE[1] - DEPART[1]) * k, z,
          DEPART[3] + (LARGE[3] - DEPART[3]) * u, 0];
      } else {
        const u = (t - 3.75) / 2.65; // ensuite, une lente avancée
        c = [LARGE[0], LARGE[1] - 0.15 * u, LARGE[2] + 0.25 * u, 0, 0];
      }
      map.jumpTo(camera(c));
    });
    const bouton = () => $('.jour-nuit');
    toucher(12 * T, () => milieu(bouton()), 'telephone');
    quand(12 * T, () => bouton().click());
    film.exposer({
      async preparer() {
        map.jumpTo(camera(DEPART));
        await tuilesPretes(10);
        await attendre(1.5);
      },
    });
    return film;
  };

  // ---------------------------------------------------------------- hv-noel
  // La nuit : le bouton du cadeau, la case 8 (la manche de Noël du jeu), « Play the Christmas round », « Play solo », la photo
  // d'un lieu d'hiver (la cascade Shirahige, à Biei), un appui sur Hokkaidō, « Confirm » : la révélation.
  const SHIRAHIGE = [142.63919, 43.47467];
  const APPUI = [142.72, 43.52];
  const appuiCarte = ([lng, lat]) => window.carte.fire('click', { lngLat: { lng, lat }, originalEvent: { target: window.carte.getCanvas() } });
  const jeu = (q) => document.querySelector(`section.jeu:not(.defi) ${q}`);
  const noel = () => {
    const film = window.__creerFilm({ duree: 8.4, css: CSS });
    const { quand, toucher, chaqueImage, tuilesPretes, attendre } = film;
    const appui = (a, el) => { toucher(a, () => milieu(el()), 'telephone'); quand(a, () => el().click()); };
    appui(1 * T, () => $('#btn-noel'));
    appui(3 * T, () => $('#panneau-noel .porte[data-j="8"]'));
    // le panneau glisse jusqu'au bouton de la manche (son milieu à 60 % de la hauteur du panneau)
    // (la case s'affiche après l'ouverture de la porte : le glissé part dès que le bouton existe)
    let depart = null, cible = null, t0 = null;
    chaqueImage((t) => {
      const p = $('#panneau-noel');
      const duree = 1.6 * T;
      if (!p || t < 4.4 * T || (t0 !== null && t > t0 + duree + 0.05)) return;
      if (t0 === null) {
        const b = p.querySelector('.noel-jouer');
        if (!b) return;
        t0 = t;
        depart = p.scrollTop;
        cible = p.scrollTop + b.getBoundingClientRect().top - p.getBoundingClientRect().top - p.clientHeight * 0.6;
      }
      p.scrollTop = depart + (cible - depart) * lisse(Math.min(1, (t - t0) / duree));
    });
    appui(7 * T, () => $('#panneau-noel .noel-jouer'));
    appui(9 * T, () => jeu('.jeu-action')); // Play solo
    toucher(12 * T, () => { const p = window.carte.project(APPUI); return { x: p.x, y: p.y }; }, 'telephone');
    quand(12 * T, () => appuiCarte(APPUI));
    appui(14 * T, () => jeu('.jeu-action')); // Confirm
    film.exposer({
      async preparer() {
        window.__LIEUX_JEU = ['shirahige-waterfall', 'gokayama', 'toyokoro-ice-beach', 'kinkaku-ji', 'mount-yotei'];
        await tuilesPretes(10);
        await attendre(1);
      },
    });
    return film;
  };

  // ---------------------------------------------------------------- hv-fiche
  // Le jour : un appui sur l'épingle du lac Kussharo, sa fiche s'ouvre ; un appui sur la vignette : sa vraie vidéo (le faux lecteur
  // joue l'extrait des cygnes).
  const fiche = () => {
    const film = window.__creerFilm({ duree: 6.4, css: CSS });
    const { map, quand, toucher, tuilesPretes, attendre } = film;
    let pin = null;
    toucher(1 * T, () => { pin = epingle(KUSSHARO); const r = pin.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 }; }, 'telephone');
    quand(1 * T, () => (pin || epingle(KUSSHARO)).click());
    const vignette = () => $('.fiche .vignette, .vignette');
    toucher(4 * T, () => milieu(vignette()), 'telephone');
    quand(4 * T, () => vignette().click());
    film.exposer({
      async preparer() {
        map.jumpTo(camera([144.33, 43.62, 9.5, 45, 0]));
        await tuilesPretes(10);
        await attendre(1.5);
      },
    });
    return film;
  };

  window.__plansSupp = { ...(window.__plansSupp || {}), 'hv-carte': carteHiver, 'hv-noel': noel, 'hv-fiche': fiche };
})();
