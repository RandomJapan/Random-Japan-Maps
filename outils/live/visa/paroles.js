// ================================================================
//  Le live « Visa for Japan » : qui parle, et quand (2026-12-13).
//  Deux voix, fabriquées sur ce PC par voix.py (serveur.py, /visa/api/voix) : Bunbuku, et l'annonceuse des gares.
//  Elles ne se coupent jamais la parole : l'annonceuse attend que Bunbuku ait fini (le propriétaire : « une voix qui annonce
//  quand Bunbuku ne parle pas déjà »), et une annonce trop vieille n'est plus dite. La musique baisse pendant qu'on parle.
//  Elles laissent aussi des silences : sans ça, un live animé parle 94 % du temps, et l'animateur ne peut plus placer un mot.
//  Sans voix (serveur arrêté, son bloqué, voix coupées dans la régie) : parler() répond 0, et la page garde ses petits sons.
//
//  Le texte suit toujours la voix (2026-12-13, le propriétaire : « le texte est encore affiché alors que la voix dit la phrase
//  suivante ») : un texte de plusieurs lignes se dit ligne par ligne, et la page sait quand chacune commence, à l'horloge du son.
//
//    parler(texte, langue)   Bunbuku : attend le son, parle, et donne { duree, debuts (s, un par ligne) } (null : pas de voix)
//    ou()                    où il en est dans sa phrase (s), à l'horloge du son ; null s'il ne parle pas
//    annoncer(texte, langue, { rang, perime, ecrit })   l'annonceuse, dès que c'est libre ; rang : qui passe devant
//    surAnnonce(ecrit | null)   (donné à la création) l'annonceuse commence cette phrase, ou vient de se taire
//    preparer(texte, langue) va chercher le son d'avance ; force() : la force de la voix de Bunbuku, pour sa bouche
// ================================================================
export function creerParoles(ctx, { musique, carillon, surAnnonce }) {
  const sons = new Map(), file = [];
  const SOUFFLE = 0.55; // secondes de silence entre deux phrases
  let marche = true, finParole = -1e9, volume = 1, volMusique = 0.26, enCours = null, reserve = 0, manque = 0, muet = 0, dernierCarillon = -1e9;
  const sortie = ctx?.createGain();
  if (sortie) {
    // (un compresseur doux : les deux voix restent à la même hauteur, quoi qu'il se passe derrière)
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = -16; c.ratio.value = 3; c.attack.value = 0.004; c.release.value = 0.16;
    sortie.gain.value = 0.95;
    sortie.connect(c).connect(ctx.destination);
  }
  // (muet : l'animateur a cliqué « Je parle » dans la régie ; les bulles et les textes continuent sans la voix)
  const possible = () => marche && performance.now() / 1000 > muet && !!ctx && ctx.state === 'running' && manque < 4;
  const maintenant = () => performance.now() / 1000;

  /** Le son d'une phrase : { tampon, forces (50 par seconde, de 0 à 1), debuts (de chaque ligne, s) }, ou null. */
  function chercher(texte, qui, langue, avance = false) {
    const cle = `${qui}|${langue}|${texte}`;
    if (sons.has(cle)) return sons.get(cle);
    const p = (async () => {
      const r = await fetch('/visa/api/voix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texte, qui, langue, avance }) });
      if (!r.ok) throw new Error(`voix ${r.status}`);
      const debuts = JSON.parse(r.headers.get('X-Debuts') || '[0]');
      const tampon = await ctx.decodeAudioData(await r.arrayBuffer()), d = tampon.getChannelData(0), pas = Math.round(tampon.sampleRate / 50);
      const forces = new Float32Array(Math.ceil(d.length / pas));
      for (let i = 0; i < forces.length; i++) { let s = 0; const f = Math.min(d.length, (i + 1) * pas); for (let k = i * pas; k < f; k++) s += d[k] * d[k]; forces[i] = Math.min(1, Math.sqrt(s / pas) * 5.5); }
      manque = 0;
      return { tampon, forces, debuts };
    })().catch(() => { manque++; sons.delete(cle); if (manque === 4) setTimeout(() => { manque = 0; }, 30000); return null; });
    sons.set(cle, p);
    while (sons.size > 50) sons.delete(sons.keys().next().value);
    return p;
  }
  function jouer(s, qui, ecrit = null) {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = s.tampon;
    g.gain.value = qui === 'bunbuku' ? volume : volume * 0.82;
    src.connect(g).connect(sortie);
    src.start();
    const moi = enCours = { qui, src, g, forces: s.forces, debut: ctx.currentTime, duree: s.tampon.duration };
    finParole = maintenant() + s.tampon.duration;
    if (qui === 'annonceuse') surAnnonce?.(ecrit);
    src.onended = () => { if (enCours === moi) { enCours = null; finParole = maintenant(); if (qui === 'annonceuse') surAnnonce?.(null); } g.disconnect(); };
    return s.tampon.duration;
  }
  function couper(qui) {
    if (!enCours || (qui && enCours.qui !== qui)) return;
    const { src, g } = enCours, annonce = enCours.qui === 'annonceuse';
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    try { src.stop(ctx.currentTime + 0.2); } catch { /* déjà finie */ }
    enCours = null; finParole = maintenant();
    if (annonce) surAnnonce?.(null);
  }
  const attendreQue = (f, max) => new Promise((ok) => { const fin = maintenant() + max, id = setInterval(() => { if (f() || maintenant() > fin) { clearInterval(id); ok(); } }, 30); });

  let tour = 0;
  async function parler(texte, langue, encore = () => true) {
    if (!possible()) return null;
    const moi = ++tour;
    reserve = maintenant() + 6; // (l'annonceuse ne commence plus rien : Bunbuku va parler)
    const s = await Promise.race([chercher(texte, 'bunbuku', langue), new Promise((ok) => setTimeout(ok, 4500, null))]);
    if (s) await attendreQue(() => !enCours || enCours.qui === 'bunbuku', 4);
    if (moi === tour) reserve = 0;
    if (!s || moi !== tour || !encore()) return null;
    couper();
    return { duree: jouer(s, 'bunbuku'), debuts: s.debuts };
  }
  function annoncer(texte, langue, { rang = 0, perime = 9, ecrit = texte } = {}) {
    if (!possible()) return;
    const a = { texte, langue, rang, ecrit, perime: maintenant() + perime };
    chercher(texte, 'annonceuse', langue);
    let i = file.length;
    while (i > 0 && file[i - 1].rang < rang) i--;
    file.splice(i, 0, a);
    file.length = Math.min(file.length, 5);
  }
  let occupee = false;
  setInterval(async () => {
    // la musique s'efface derrière les voix, puis revient
    if (musique) { const v = enCours || muet > maintenant() ? volMusique * 0.34 : volMusique; musique.volume += (v - musique.volume) * (v < musique.volume ? 0.3 : 0.07); }
    const t = maintenant();
    while (file.length && file[0].perime < t) file.shift();
    if (occupee || enCours || !file.length || reserve > t || t - finParole < SOUFFLE || !possible()) return;
    occupee = true;
    const a = file.shift(), s = await chercher(a.texte, 'annonceuse', a.langue);
    if (s && !enCours && reserve < maintenant() && a.perime > maintenant()) {
      if (t - dernierCarillon > 14) { dernierCarillon = t; carillon?.(); await new Promise((ok) => setTimeout(ok, 480)); }
      if (!enCours && reserve < maintenant()) jouer(s, 'annonceuse', a.ecrit); else file.unshift(a);
    } else if (s && a.perime > maintenant()) file.unshift(a);
    occupee = false;
  }, 120);

  return {
    parler, annoncer, possible,
    taire: () => { tour++; reserve = 0; couper('bunbuku'); },
    preparer: (texte, langue, avance = false) => { if (possible()) chercher(texte, 'bunbuku', langue, avance); },
    /** Attendre que le moteur des voix soit chargé (une dizaine de secondes après le lancement du serveur) : sa première phrase. */
    chaude: (texte, langue, max) => (ctx && marche ? Promise.race([chercher(texte, 'bunbuku', langue, true), new Promise((ok) => setTimeout(ok, max * 1000))]) : null),
    force() { if (enCours?.qui !== 'bunbuku') return 0; const f = enCours.forces, i = Math.floor((ctx.currentTime - enCours.debut) * 50); return i >= 0 && i < f.length ? f[i] : 0; },
    ou: () => (enCours?.qui === 'bunbuku' ? ctx.currentTime - enCours.debut - (ctx.outputLatency || 0) : null),
    quiParle: () => enCours?.qui || null,
    silence: () => (enCours || file.length || occupee || reserve > maintenant() ? 0 : maintenant() - finParole), // depuis combien de secondes plus personne ne parle
    regler(r) { if (r.silence >= 0) { muet = maintenant() + Math.min(120, r.silence); if (r.silence) { file.length = 0; couper(); } } if ('voix' in r) { marche = !!r.voix; if (!marche) { file.length = 0; couper(); } } if (r.volume >= 0) volume = Math.min(1.4, r.volume); if (r.musique >= 0) volMusique = Math.min(0.6, r.musique); },
    reglages: () => ({ muet: Math.max(0, Math.ceil(muet - maintenant())), voix: marche, volume, musique: volMusique, panne: marche && manque >= 4 }),
  };
}
