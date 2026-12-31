// La carte à la fin de l'annonce « 17 vrais lieux, une seule caméra » (trajet_carte.py, 2026-12-31) : la caméra du jeu s'envole au-dessus
// d'Aogashima ; on arrive sur la même île, dans la carte, vue pareil (moteur : halloween/plans.js, caméra par clés [t, lng, lat, zoom, inclinaison, cap]).
(() => {
  const { plan } = window.__planMoteur;
  window.__plansSupp = {
    'tj-carte': () => plan({
      duree: 2.6, css: '.saison { display: none !important; }',
      cles: [[0, 139.7680, 32.4600, 13.78, 47, 0], [0.6, 139.7680, 32.4425, 13.32, 47, 4], [2.6, 139.7684, 32.4405, 13.2, 46, 12]],
    }),
  };
})();
