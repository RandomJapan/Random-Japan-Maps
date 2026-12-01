// ================================================================
//  Petits outils partagés par les modules de la carte : écrire du texte
//  dans du HTML, partager une image ou un lien, nettoyer l'adresse,
//  mesurer une distance.
// ================================================================

/** Un texte qu'on peut glisser sans risque dans du HTML. */
export const echapper = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Typographie française : l'espace avant ! ? : ; et à l'intérieur des « » devient insécable, pour qu'aucun signe ne
 * parte seul au début de la ligne suivante. Les textes s'écrivent avec une espace normale ; seul le français passe ici.
 */
export const typoFr = (s) => (typeof s === 'string' ? s.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : s);

/** Distance en km entre deux points { lng, lat } (à vol d'oiseau, sur le globe). */
export function kmEntre(a, b) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

/** Le cap (0 = nord, 90 = est) pour aller de a vers b { lng, lat }, au départ. */
export function cap(a, b) {
  const r = Math.PI / 180;
  const y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r);
  const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}

// Le défi du jour (defi.js) change à minuit, heure du Japon (UTC+9, sans heure d'été)
const JOUR = 864e5, DECALAGE_JAPON = 9 * 3600e3;
/** Le numéro du jour du défi (0 = le jour debut, « 2026-10-13 ») à l'instant donné, compté à l'heure du Japon. */
export const jourDuDefi = (debut, maintenant = Date.now()) => Math.floor((maintenant + DECALAGE_JAPON - Date.parse(debut)) / JOUR);
/** L'instant (ms) où commence ce jour du défi : minuit à Tokyo. */
export const debutDuJour = (debut, jour) => Date.parse(debut) + jour * JOUR - DECALAGE_JAPON;

/** La croix en haut à droite d'un panneau (style.css, .panneau-fermer) ; titre : « Fermer » dans la langue de la page. */
export const croixPanneau = (titre) => `<button type="button" class="panneau-fermer" data-fermer data-t-titre="fermer" data-t-aria="fermer" title="${echapper(titre)}" aria-label="${echapper(titre)}">`
  + '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M7 7l10 10M17 7 7 17"/></svg></button>';

const taillesCartes = new WeakMap();
/**
 * La taille de la carte en pixels CSS { l, h }, lue une fois puis après chaque redimensionnement. Lue à chaque image
 * (clientWidth, dans le dessin d'une couche), elle forçait le navigateur à recalculer les styles et la mise en page
 * en plein dessin (2026-10-24 : le tiers du temps des modèles 3D de près, la nuit).
 */
export function tailleCarte(map) {
  let t = taillesCartes.get(map);
  if (!t) {
    t = { l: 0, h: 0, lue: false };
    taillesCartes.set(map, t);
    map.on('resize', () => { t.lue = false; });
  }
  if (!t.lue) {
    const c = map.getCanvas();
    t.l = c.clientWidth;
    t.h = c.clientHeight;
    t.lue = true;
  }
  return t;
}

/**
 * Les logos des réseaux, d'un seul trait d'encre (pas leurs couleurs : elles jureraient avec la vieille carte) : les
 * boutons de partage des légendes (legendes.js) et la fenêtre Contact (app.js).
 */
export const ICONES_RESEAUX = {
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.25" fill="currentColor"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.4 2.1 1.8 3.6 4 3.9v3.2c-1.5 0-2.9-.4-4-1.2v6.3a6 6 0 1 1-6-6h.6v3.3a2.8 2.8 0 1 0 2.2 2.7V3Z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.7 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L1.8 3h6.4l4.4 5.9L17.7 3Zm-1.1 16.2h1.7L7.5 4.7H5.7l10.9 14.5Z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.6 21v-7.7h2.6l.4-3h-3V8.4c0-.9.3-1.5 1.5-1.5h1.6V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3.1Z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.2" width="19" height="13.6" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M10 8.9v6.2l5.3-3.1Z"/></svg>',
};

/** Un écran tactile (téléphone, tablette) : on y partage par le menu du système plutôt que de télécharger ou copier. */
export const tactile = () => matchMedia('(pointer: coarse)').matches;

/** Enregistre un fichier fabriqué dans la page (une image…) dans les téléchargements. */
export function telecharger(fichier) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fichier);
  a.download = fichier.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/**
 * Sur un écran tactile, le menu de partage du système avec ce fichier (« Enregistrer l'image », Instagram…).
 * Vrai si c'est réglé (partagé, ou menu fermé sans choisir) ; faux s'il faut le télécharger à la place.
 */
export async function partagerFichier(fichier, texte) {
  if (!tactile() || !navigator.canShare?.({ files: [fichier] })) return false;
  try {
    await navigator.share(texte ? { files: [fichier], text: texte } : { files: [fichier] });
    return true;
  } catch (e) {
    return e?.name === 'AbortError';
  }
}

/**
 * Un lien ou un texte à envoyer : le menu de partage sur écran tactile, sinon copié dans le presse-papiers
 * (message : copie) ; si la copie est refusée, il s'affiche pour qu'on puisse le recopier.
 */
export async function envoyer({ titre, texte, url }, { message, copie }) {
  if (tactile() && navigator.share) {
    try {
      await navigator.share({ title: titre, text: texte, url });
      return;
    } catch (e) {
      if (e?.name === 'AbortError') return; // menu fermé sans choisir
    }
  }
  const aCopier = url || texte;
  try {
    await navigator.clipboard.writeText(aCopier);
    message(copie);
  } catch {
    message(aCopier);
  }
}

/** Lit des paramètres de l'adresse (…?voyage=…) et les en efface, sans recharger la page. */
export function retirerParametres(...noms) {
  const params = new URLSearchParams(location.search);
  const valeurs = Object.fromEntries(noms.map((n) => [n, params.get(n)]));
  if (noms.some((n) => params.has(n))) {
    for (const n of noms) params.delete(n);
    const reste = params.toString();
    history.replaceState(null, '', location.pathname + (reste ? `?${reste}` : '') + location.hash);
  }
  return valeurs;
}
