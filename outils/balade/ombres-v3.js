// Test isolé en démo. Les unités sont celles de la scène, donc des mètres.
// Mettre le monde en pause, conserver la mise à jour des ombres du jeu.
() => {
  const B = window.balade, M = B.monde(), V = B.camera.position.constructor;
  if (!M.vie || !M.ombresAlternees || M.lieu.depart == null) throw Error('Ouvrir Nagoro en démo, style doux, vie active, qualité Économie.');
  M.vie.forcer({ heure: 15, gele: true, meteo: 'clair', rencontre: 'non' });
  const a = M.soleil.shadow;
  function mesure(nom, point) {
    window.__pas(0);
    const v = (point || new V(B.etat.x, B.etat.y, B.etat.z)).clone().applyMatrix4(a.matrix);
    return { nom, u: +v.x.toFixed(3), v: +v.y.toFixed(3),
      dansCarte: v.x >= 0 && v.x <= 1 && v.y >= 0 && v.y <= 1,
      retardMetres: +a.camera.position.distanceTo(M.soleil.position).toFixed(3),
      carte: a.mapSize.x, biaisCm: +(-a.bias * (a.camera.far - a.camera.near) * 100).toFixed(2) };
  }
  const valeurs = [];
  // Provoquer la phase de réutilisation pour distinguer saut et simple pas.
  function amorcer() { M.tourOmbres = true; window.__pas(0); }
  amorcer();
  const e = B.etat;
  B.jeu.placer(e.x, e.z + 0.14, e.cap);
  valeurs.push(mesure('Petit pas'));
  amorcer();
  B.jeu.placer(-34, 6, Math.PI / 2);
  valeurs.push(mesure('Saut jusqu’à la cour'));
  valeurs.push(mesure('Image suivante'));
  B.jeu.placer(M.lieu.depart.x, M.lieu.depart.z, M.lieu.depart.cap);
  amorcer();
  const vers = new V(-54, 1.8, 6);
  M.cadre = { de: new V(-34, 2.4, 6), vers, champ: 46, entier: true, prise: true };
  valeurs.push(mesure('Plan école', vers));
  M.cadre.de.x -= 2;
  valeurs.push(mesure('Travelling école', vers));
  return valeurs;
}
