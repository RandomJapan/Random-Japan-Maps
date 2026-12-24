// ================================================================
//  Le temps vivant de chaque lieu (2026-12-23, la V2 « Un Japon vivant », lot 2) : ce qu'il a de propre, à côté de ce que tous partagent (vie.js). Un lieu peut
//  aussi le déclarer lui-même (lieu.vivant, comme Nagoro) : son bloc passe devant celui-ci. Chargé avec vie.js, en mode développeur seulement.
//    climat   : par saison, le temps tiré et son poids (sans : temps-vivant.js, CLIMAT)
//    lumiere  : { couchant, levant : vers où (x, z ; −z : le nord), bas : la hauteur du soleil au plus bas, en degrés }
//    fixe     : la saison du lieu ne passe jamais
//    yuki, ombrelle : la rencontre rare du lieu (rencontres.js)
// ================================================================
const PI = Math.PI;
const PLUIE_DOUCE = { printemps: { clair: 4, nuageux: 2, averse: 3, vent: 1.5 }, ete: { clair: 4.5, nuageux: 1.5, averse: 3.5, vent: 0.7 } };
const MER = { printemps: { clair: 5, nuageux: 1.5, averse: 2, vent: 2.5 }, ete: { clair: 6, nuageux: 1, averse: 2, vent: 2 }, automne: { clair: 5, nuageux: 2, averse: 1.5, vent: 3 }, hiver: { clair: 4, nuageux: 2, neige: 1.5, vent: 3 } };
const MONTAGNE = { ...PLUIE_DOUCE, automne: { clair: 4.5, nuageux: 1.5, bruine: 1.5, brume: 2, vent: 1 }, hiver: { clair: 3, nuageux: 2, neige: 5, vent: 1 } };

export const LIEUX_VIVANTS = {
  itsukushima: { climat: MER },
  aogashima: { climat: MER },
  gokayama: { climat: MONTAGNE },
  himeji: {},
  // (les gorges de Takachiho : la brume du matin y monte de la rivière)
  takachiho: { climat: { ...MONTAGNE, printemps: { clair: 4, nuageux: 1.5, averse: 2.5, brume: 1.5, vent: 1 } } },
  kinkakuji: {},
  // (l'averse y revient plus souvent : la pluie et les fumées des bains vont ensemble)
  beppu: {
    climat: { ...PLUIE_DOUCE, automne: { clair: 4, nuageux: 2, averse: 2.5, bruine: 1, vent: 1.5 } },
    // devant le comptoir de l'atelier de cuisine à la vapeur (地獄蒸し工房) : entre deux fours qui fument, deux bonds, puis dans la vapeur d'un four
    ombrelle: { places: [[41.8, 7.45], [44.0, 7.45], [46.2, 7.45], [39.3, 7.3]], cap: PI, taille: 1.35, bonds: [[39.6, 6.2], [40.9, 6.0], [42.3, 6.0], [43.7, 6.0], [45.1, 6.0], [46.5, 6.0]], vapeurs: [[40.7, 8.2], [42.9, 8.2], [45.1, 8.2], [47.3, 8.2]], secteur: (x, z) => x > 33 && x < 52 && z > -5 && z < 8.6 },
  },
  motonosumi: { climat: MER, lumiere: { couchant: [-1, -0.1] } },
  sanjubutsu: { climat: MONTAGNE },
  udo: { climat: MER },
  // (l'île où il pleut, dit-on, trente-cinq jours par mois)
  yakushima: { climat: { printemps: { clair: 3, nuageux: 2, averse: 4, brume: 1.5 }, ete: { clair: 3.5, nuageux: 1.5, averse: 4.5, brume: 1 }, automne: { clair: 3.5, nuageux: 2, averse: 3, bruine: 1, brume: 1.5 }, hiver: { clair: 4, nuageux: 3, neige: 1.5, vent: 1 } } },
  // (les dunes : le vent, presque jamais la pluie)
  tottori: { climat: { printemps: { clair: 5, nuageux: 1.5, averse: 0.8, vent: 3.5 }, ete: { clair: 6, nuageux: 1, averse: 0.8, vent: 2.5 }, automne: { clair: 5, nuageux: 1.5, averse: 0.8, vent: 3.5 }, hiver: { clair: 3, nuageux: 2, neige: 2.5, vent: 3 } } },
  tsubosaka: { climat: MONTAGNE },
  iiyama: {
    fixe: true,
    climat: { hiver: { clair: 3, nuageux: 1.5, neige: 5, brume: 0.6, vent: 0.8 } },
    // elle sort de derrière les six Jizō, et s'arrête dans l'intervalle, de l'autre côté de la corde
    yuki: { chemin: [[18.0, -52.6], [14.2, -49.3]], arrets: [[12.3, -49.4], [13.2, -49.4], [15.0, -49.3], [15.8, -49.4]], secteur: (x, z) => x > 3 && x < 28 && z > -46.9 && z < -36 },
  },
  dogo: { climat: PLUIE_DOUCE },
  isaniwa: { climat: PLUIE_DOUCE },
};
