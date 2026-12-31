// La carte à la fin de l'annonce « 17 vrais lieux, une seule caméra » (trajet_carte.py, 2026-12-31) : la caméra du jeu s'envole au-dessus
// d'Aogashima ; on arrive sur la même île, dans la carte, vue pareil (moteur : halloween/plans.js, caméra par clés [t, lng, lat, zoom, inclinaison, cap]).
(() => {
  const { plan } = window.__planMoteur;
  window.__plansSupp = {
    'tj-carte': () => plan({
      duree: 2.6, css: '.saison { display: none !important; }',
      cles: [[0, 139.7680, 32.4600, 13.78, 47, 0], [0.6, 139.7680, 32.4425, 13.32, 47, 4], [2.6, 139.7684, 32.4405, 13.2, 46, 12]],
    }),
    // « Explore Japan with this game » (plan-explorer.md) : le Japon entier, puis on plonge sur Miyajima, où est la balade d'Itsukushima
    'ex-carte': () => plan({
      duree: 3.2, css: '.saison { display: none !important; }',
      cles: [[0, 136.6, 35.9, 5.05, 30, 0], [0.5, 135.9, 35.5, 5.25, 32, 0], [0.92, 132.75, 34.32, 8.3, 42, 3], [1.32, 132.3215, 34.2925, 12.6, 52, 8], [3.2, 132.3215, 34.2932, 12.95, 53, 18]],
    }),
  };
})();
