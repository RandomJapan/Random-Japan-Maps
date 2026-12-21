// ================================================================
//  La prise de la carte de la vidéo « boucles ouvertes » sur Aogashima (2026-12-10, plan-aogashima.md) : la vraie carte au
//  10 décembre 2026, telle qu'un visiteur la voit sur son téléphone (432 × 768 à ×2,5 = 1080 × 1920, 60 images/s), avec son
//  interface. Moteur des vidéos d'Halloween (halloween/rushes.py, commun.js), comme hiver.js.
//  bo-carte : Aogashima de près, son relief (la double caldeira) et son épingle, puis le recul jusqu'à tout le Japon et ses
//  épingles, pour « I gathered N places in Japan on my map ».
// ================================================================
(() => {
  const camera = (c) => ({ center: [c[0], c[1]], zoom: c[2], pitch: c[3], bearing: c[4] });
  const lisse = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  // comme hiver.js : l'interface du téléphone reste ; cachés : le filigrane, les boutons de réglage, l'aide, les bulles, les
  // crédits de la carte ; la neige tombe aussi pendant que la caméra bouge
  const CSS = `
    .filigrane, .maplibregl-ctrl-bottom-right, .maplibregl-ctrl-bottom-left, #btn-dev, .btn-qualite, .aide, .toast, .visites { display: none !important; }
    .saison.repos { opacity: 1 !important; visibility: visible !important; }
    .saison.repos * { animation-play-state: running !important; }`;

  // l'épingle d'Aogashima est à 32.456994, 139.765208 (le Sheet) ; la caméra regarde un peu au nord, vers le nord-ouest, pour
  // que le petit volcan et la paroi du grand cratère se voient derrière l'épingle
  // (le centre au nord de l'épingle : l'île un peu sous le milieu de l'écran, la place du cartouche au-dessus)
  const AOGASHIMA = [139.7652, 32.4585, 12.9, 52, -18];
  const LARGE = [137.7, 37.1, 4.45, 0, 0];
  const s = (z) => 2 ** -z;

  // les autres lieux (2026-12-15, plan-boucles-lieux.md) : chacun de près, vu du côté où son relief se lit le mieux
  //  Miyajima : depuis la mer, au nord, l'épingle du sanctuaire au bord de l'eau et le mont Misen derrière ; Himeji : le château devant
  //  ses collines ; le Pavillon d'or : au pied des montagnes de Kyoto ; Nagoro : au fond de la vallée d'Iya, entre ses montagnes
  const DEPARTS = {
    'bc-miyajima': [132.3195, 34.2935, 12.7, 55, 155],
    'bc-himeji': [134.6939, 34.8425, 12.7, 55, -10],
    'bc-kinkakuji': [135.7285, 35.0425, 12.5, 56, -25],
    'bc-nagoro': [134.0215, 33.8575, 12.3, 55, 10],
    // les cinq suivants (2026-12-21, plan-boucles-lieux-2.md) : Takachiho dans ses plateaux, du sud ; les dunes de Tottori depuis la
    // mer (la côte devant, les montagnes derrière) ; Gokayama au fond de la vallée de la Shō ; Beppu depuis la baie, la ville qui
    // monte vers le mont Tsurumi ; Nikkō de l'est, les montagnes de Nikkō derrière (le centre décalé vers le haut de l'écran)
    'bc-takachiho': [131.3007, 32.7037, 12.4, 55, -20],
    'bc-tottori': [134.2277, 35.5388, 12.5, 55, 180],
    'bc-gokayama': [136.9356, 36.4286, 12.3, 55, 20],
    'bc-beppu': [131.4669, 33.3159, 12.5, 55, -90],
    'bc-nikko': [139.5957, 36.7585, 12.4, 55, -80],
  };

  const carte = (DEPART = AOGASHIMA) => {
    const film = window.__creerFilm({ duree: 4.2, css: CSS });
    const { map, chaqueImage, tuilesPretes, attendre } = film;
    chaqueImage((t) => {
      let c;
      if (t < 0.35) c = DEPART.map((v, i) => v + (i === 2 ? 0.08 * t / 0.35 : 0));
      else if (t < 2.85) {
        // le recul : le zoom en douceur, le centre au pas de l'échelle (l'île reste au milieu tant qu'on est près, puis glisse)
        const u = lisse((t - 0.35) / 2.5);
        const z0 = DEPART[2] + 0.08, z = z0 + (LARGE[2] - z0) * u;
        const k = (s(z) - s(z0)) / (s(LARGE[2]) - s(z0));
        c = [DEPART[0] + (LARGE[0] - DEPART[0]) * k, DEPART[1] + (LARGE[1] - DEPART[1]) * k, z,
          DEPART[3] + (LARGE[3] - DEPART[3]) * u, DEPART[4] + (LARGE[4] - DEPART[4]) * u];
      } else {
        const u = (t - 2.85) / 1.35; // ensuite, une lente avancée
        c = [LARGE[0], LARGE[1] - 0.1 * u, LARGE[2] + 0.12 * u, 0, 0];
      }
      map.jumpTo(camera(c));
    });
    film.exposer({
      async preparer() {
        // le nombre de lieux du jour (le badge de « Categories ») : rushes.py le lit dans la console
        console.log('LIEUX', document.querySelector('#compteur')?.textContent);
        // les tuiles du grand recul d'abord (dans le cache), puis le départ
        map.jumpTo(camera(LARGE));
        await tuilesPretes(10);
        map.jumpTo(camera([(DEPART[0] + LARGE[0]) / 2, (DEPART[1] + LARGE[1]) / 2, 7.5, 30, DEPART[4] / 2]));
        await tuilesPretes(10);
        map.jumpTo(camera(DEPART));
        await tuilesPretes(10);
        await attendre(1.5);
      },
    });
    return film;
  };

  // bo-orbite (la version « la carte d'abord », plan-aogashima-styles.md) : une seule prise de 26 s. D'abord 21,82 s autour de
  // l'île, de près (le relief de la double caldeira bien visible), l'île dans le bas de l'écran (padding : le haut reste pour le
  // texte et la carte-photo du montage), la caméra qui tourne de 50° à −18° en ralentissant. Puis, depuis ce cadre, le recul de
  // bo-carte jusqu'à tout le Japon (le padding s'en va pendant le recul : l'île reste sous les photos jusqu'au bout).
  // Chaque image écrit dans la console la position à l'écran (px CSS) des lieux filmés par le propriétaire (OpenStreetMap,
  // 10/12/2026) : rushes.py la range dans bo-orbite-positions.json, le montage y accroche les photos.
  const LIEUX_FILMES = {
    village: [139.7633, 32.46634], // le village (Okabe, Yasundogo, Saigo), sur le bord nord
    port: [139.75885, 32.44757], // le port de Sanbo, au sud-ouest
    heliport: [139.76039, 32.46783], // l'héliport
    crete: [139.76392, 32.46242], // le parc d'observation d'Oyama, sur le bord du cratère
    maruyama: [139.76805, 32.45324], // Maruyama, le petit volcan dans le cratère
    otonbu: [139.75931, 32.45843], // Otonbu, le sommet de l'île (le coucher du soleil)
  };
  const ILE = [139.7668, 32.4575]; // à peu près le milieu de l'île
  const ORBITE = 21.82;
  const orbite = () => {
    const film = window.__creerFilm({ duree: ORBITE + 4.2, css: CSS });
    const { map, chaqueImage, tuilesPretes, attendre } = film;
    const PAD = 292; // l'île vers 530 px CSS du haut (sur 768) : au-dessus des boutons du bas, sous la carte-photo
    chaqueImage((t) => {
      const pad = (x) => ({ top: PAD * x, bottom: 0, left: 0, right: 0 });
      if (t < ORBITE) {
        const u = t / ORBITE;
        map.jumpTo({ center: ILE, zoom: 13.05 + 0.1 * u, pitch: 54 - 2 * u, bearing: 50 - 68 * Math.sin((u * Math.PI) / 2), padding: pad(1) });
      } else {
        // le recul de bo-carte, mais depuis la fin du tour : [ILE, zoom 13,15, pitch 52, cap −18] avec le padding
        const FIN_TOUR = [ILE[0], ILE[1], 13.15, 52, -18];
        const t2 = t - ORBITE;
        let c, x = 1;
        if (t2 < 0.35) c = FIN_TOUR.map((v, i) => v + (i === 2 ? 0.08 * t2 / 0.35 : 0));
        else if (t2 < 2.85) {
          const u = lisse((t2 - 0.35) / 2.5);
          const z0 = FIN_TOUR[2] + 0.08, z = z0 + (LARGE[2] - z0) * u;
          const k = (s(z) - s(z0)) / (s(LARGE[2]) - s(z0));
          c = [FIN_TOUR[0] + (LARGE[0] - FIN_TOUR[0]) * k, FIN_TOUR[1] + (LARGE[1] - FIN_TOUR[1]) * k, z,
            FIN_TOUR[3] + (LARGE[3] - FIN_TOUR[3]) * u, FIN_TOUR[4] + (LARGE[4] - FIN_TOUR[4]) * u];
          x = 1 - u;
        } else {
          const u = (t2 - 2.85) / 1.35;
          c = [LARGE[0], LARGE[1] - 0.1 * u, LARGE[2] + 0.12 * u, 0, 0];
          x = 0;
        }
        map.jumpTo({ ...camera(c), padding: pad(x) });
      }
      if (t < ORBITE + 0.5) {
        const pts = {};
        for (const [nom, ll] of Object.entries(LIEUX_FILMES)) { const q = map.project(ll); pts[nom] = [+q.x.toFixed(2), +q.y.toFixed(2)]; }
        console.log('POS ' + JSON.stringify([+t.toFixed(4), pts]));
      }
    });
    film.exposer({
      async preparer() {
        console.log('LIEUX', document.querySelector('#compteur')?.textContent);
        map.jumpTo(camera(LARGE));
        await tuilesPretes(10);
        map.jumpTo(camera(AOGASHIMA));
        await tuilesPretes(10);
        for (const b of [50, 20, -18]) {
          map.jumpTo({ center: ILE, zoom: 13.1, pitch: 54, bearing: b, padding: { top: PAD, bottom: 0, left: 0, right: 0 } });
          await tuilesPretes(10);
        }
        map.jumpTo({ center: ILE, zoom: 13.05, pitch: 54, bearing: 50, padding: { top: PAD, bottom: 0, left: 0, right: 0 } });
        await tuilesPretes(10);
        await attendre(1.5);
      },
    });
    return film;
  };

  // bc-nagoro-fiche (« And this village is one of them. ») : un doigt appuie sur l'épingle de Nagoro, sa fiche s'ouvre ; un autre sur
  // la vignette : la vidéo du propriétaire (le faux lecteur TikTok de tourner.py joue public/extraits/nagoro.mp4). La même pour
  // Nikkō (bc-nikko-fiche, public/extraits/nikko.mp4), qui n'a pas de balade.
  const fiche = (EPINGLE = [134.02147, 33.85495]) => {
    const film = window.__creerFilm({ duree: 4.6, css: CSS });
    const { map, quand, toucher, tuilesPretes, attendre } = film;
    const $ = (q) => document.querySelector(q);
    const milieu = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const epingle = (ll) => {
      const p = map.project(ll);
      let meilleure = null, d = Infinity;
      for (const el of document.querySelectorAll('.repere')) {
        const r = el.getBoundingClientRect(), dd = Math.hypot(r.left + r.width / 2 - p.x, r.bottom - p.y);
        if (dd < d) { d = dd; meilleure = el; }
      }
      return meilleure;
    };
    let pin = null;
    toucher(0.45, () => { pin = epingle(EPINGLE); const r = pin.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 }; }, 'telephone');
    quand(0.45, () => (pin || epingle(EPINGLE)).click());
    const vignette = () => $('.fiche .vignette, .vignette');
    toucher(1.9, () => milieu(vignette()), 'telephone');
    quand(1.9, () => vignette().click());
    film.exposer({
      async preparer() {
        map.jumpTo(camera([EPINGLE[0], EPINGLE[1] + 0.015, 9.6, 48, 0]));
        await tuilesPretes(10);
        await attendre(1.5);
      },
    });
    return film;
  };

  window.__plansSupp = { ...(window.__plansSupp || {}), 'bo-carte': () => carte(), 'bo-orbite': orbite, 'bc-nagoro-fiche': () => fiche(),
    'bc-nikko-fiche': () => fiche([139.598747, 36.758088]),
    ...Object.fromEntries(Object.entries(DEPARTS).map(([nom, d]) => [nom, () => carte(d)])) };
})();
