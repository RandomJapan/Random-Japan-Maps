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
  const DEPART = [139.7652, 32.4585, 12.9, 52, -18];
  const LARGE = [137.7, 37.1, 4.45, 0, 0];
  const s = (z) => 2 ** -z;

  const carte = () => {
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
        map.jumpTo(camera([138.9, 34.8, 7.5, 30, -10]));
        await tuilesPretes(10);
        map.jumpTo(camera(DEPART));
        await tuilesPretes(10);
        await attendre(1.5);
      },
    });
    return film;
  };

  window.__plansSupp = { ...(window.__plansSupp || {}), 'bo-carte': carte };
})();
