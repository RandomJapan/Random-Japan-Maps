// ================================================================
//  Quand le téléphone reprend la carte graphique à la balade (V4.1, 2026-12-28) : un appel, une autre appli gourmande, un long moment en veille. L'image se fige, noire ou blanche, et
//  tout ce que la carte graphique gardait est perdu (webglcontextlost). On rouvre alors la page, une fois qu'elle est regardée, et le voyageur reprend là où il était, sans
//  refaire les présentations. Deux fois en deux minutes : l'appareil n'y arrive pas, on le dit, avec le chemin de la carte (index.html, echecBalade).
// ================================================================
const CLE = 'baladeReprise', FOIS = 'baladePerdue', DEUX_MINUTES = 120e3;
const session = {
  lire(cle) { try { return JSON.parse(sessionStorage.getItem(cle)); } catch { return null; } },
  ecrire(cle, v) { try { if (v === null) sessionStorage.removeItem(cle); else sessionStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée */ } },
};

/** Où reprendre ce lieu : { x, z, y, cap }, si on vient de l'y interrompre ; sinon null. Ne sert qu'une fois. */
export function lireReprise(lieu) {
  const r = session.lire(CLE);
  session.ecrire(CLE, null);
  return r && r.lieu === lieu && Date.now() - r.quand < DEUX_MINUTES ? r : null;
}

/**
 * Surveille la toile. ou() : la place du voyageur, { x, z, y, cap }, ou null s'il est au milieu de quelque chose (un dialogue, un siège : il repart alors de l'arrivée) ;
 * attente() : montre le sablier ; echec() : dit que l'appareil n'y arrive pas. Renvoie { perdue } : la boucle du jeu ne dessine plus.
 */
export function surveillerImage(toile, { lieu, ou, attente, echec }) {
  const etat = { perdue: false };
  const rouvrir = () => {
    if (!document.hidden) { location.reload(); return; }
    document.addEventListener('visibilitychange', rouvrir, { once: true });
  };
  toile.addEventListener('webglcontextlost', () => {
    if (etat.perdue) return;
    etat.perdue = true;
    attente();
    const avant = session.lire(FOIS), place = ou();
    session.ecrire(FOIS, Date.now());
    if (avant && Date.now() - avant < DEUX_MINUTES) { echec(); return; }
    if (place) session.ecrire(CLE, { lieu, quand: Date.now(), ...place });
    // (la carte graphique met un instant à revenir ; elle ne revient pas toujours d'elle-même)
    let parti = false;
    const partir = () => { if (!parti) { parti = true; rouvrir(); } };
    toile.addEventListener('webglcontextrestored', partir, { once: true });
    setTimeout(partir, 3000);
  });
  return etat;
}
