// ================================================================
//  La carte comme une appli (2026-12-02). Le propriétaire : « j'aimerais qu'on puisse télécharger la carte comme une
//  application et la mettre sur notre appareil mobile avec une icône […] sans passer par un store » (comme le jeu de
//  cartes Kyara, qui le propose depuis son site).
//  C'est une appli web (PWA) : manifest.webmanifest (le nom, les icônes, l'ouverture en plein écran) suffit pour que
//  Chrome, Edge et Samsung Internet (Android) proposent « Installer l'application », et Safari (iPhone) « Sur l'écran
//  d'accueil ». Pas de service worker : Chrome n'en demande plus pour installer, la carte a de toute façon besoin du
//  réseau (le tableau, les tuiles du relief), et un cache risquerait de garder une vieille version après une mise en
//  ligne.
//  Ici, la ligne « Installer l'appli » du menu du téléphone :
//  - quand le navigateur le permet (Chrome sous Android : beforeinstallprompt, après une trentaine de secondes de
//    visite et un appui), elle ouvre directement sa fenêtre « Installer l'application ? » ;
//  - sinon (iPhone, Firefox, avant ces 30 s, navigateur de TikTok ou d'Instagram), une feuille explique les gestes.
//  À l'arrivée sur téléphone, une bulle sous la rangée du haut propose aussi l'appli (2026-12-02, le propriétaire :
//  « ajoute une bulle qui propose l'appli aux visiteurs dès qu'ils rentrent sur le site ») : « Installer » fait comme la
//  ligne du menu. Fermée (ou servie), elle ne revient qu'une semaine plus tard ; jamais après une installation, ni
//  dans le navigateur de TikTok ou d'Instagram (on ne peut pas y installer, et le conseil d'en sortir est déjà là).
//  Ouverte en appli, la carte cache cette ligne. Elle se recharge aussi si elle revient après 6 h en arrière-plan : une
//  appli web reprend là où on l'avait laissée (sur iPhone, parfois des jours), et ne verrait pas les nouveaux lieux.
// ================================================================

const NOM_ICONE = 'Japan Map'; // le nom sous l'icône : short_name du manifeste, apple-mobile-web-app-title
const RECHARGER_APRES = 6 * 3600 * 1000;
const REPROPOSER_APRES = 7 * 24 * 3600 * 1000; // la bulle fermée revient une semaine plus tard

const ua = navigator.userAgent;
// un iPad récent se dit « Macintosh », mais il a un écran tactile
const IOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

// Le bouton Partager d'iOS (un carré ouvert, une flèche vers le haut), dans son bleu, pour qu'on le reconnaisse
const PARTAGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3.5v11M8.2 7.2 12 3.5l3.8 3.7M8.5 10.5H6.2v10h11.6v-10h-2.3"/></svg>';

/** Vrai quand la carte tourne en appli installée (pas dans un onglet du navigateur). */
export const estAppli = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
  || navigator.standalone === true;

/** Un évènement pour GoatCounter (combien installent, combien ouvrent l'appli) ; son script arrive après la page. */
function compter(chemin) {
  let essais = 0;
  const envoyer = () => {
    if (window.goatcounter?.count) window.goatcounter.count({ path: chemin, title: chemin, event: true });
    else if (++essais < 20) setTimeout(envoyer, 1500);
  };
  envoyer();
}

/**
 * t, echapper : les textes d'app.js ; integre : NAVIGATEUR_INTEGRE ({ app, menu } dans TikTok ou Instagram, sinon
 * null) ; fermerPanneaux, afficherMessage, telephone : ceux d'app.js. Renvoie { ouvrir(oui), majLangue(), proposer() }.
 */
export function brancherAppli({ t, echapper, integre, fermerPanneaux, afficherMessage, telephone }) {
  const ligne = document.getElementById('menu-installer');
  const panneau = document.getElementById('panneau-installer');
  const bulle = document.getElementById('bulle-appli');
  let invite = null; // l'évènement beforeinstallprompt de Chrome, gardé pour l'appui sur la ligne

  ligne.hidden = estAppli();

  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // pas le bandeau de Chrome en bas de l'écran : c'est la ligne du menu qui s'en sert
    invite = e;
  });
  addEventListener('appinstalled', () => {
    invite = null;
    ouvrir(false);
    ligne.hidden = true; // installée : plus rien à proposer dans cet onglet
    bulle.hidden = true;
    try { localStorage.setItem('appliInstallee', '1'); } catch { /* pas grave */ }
    afficherMessage(t('installerFait'));
    compter('appli-installee');
  });

  if (estAppli()) {
    compter('appli-ouverte');
    let cacheeDepuis = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cacheeDepuis = Date.now();
      else if (cacheeDepuis && Date.now() - cacheeDepuis > RECHARGER_APRES) location.reload();
    });
  }

  /** Le texte, échappé, les menus ⋯ ⋮ ≡ dans une petite case (« menu ⋯. » se lisait comme des points de suspension),
   *  et l'icône à la place du repère \0. */
  const avecIcone = (texte, icone = '') => echapper(texte)
    .replace(/[⋯⋮≡]/g, (c) => `<b class="installer-icone">${c}</b>`)
    .replace('\0', icone);

  function remplir() {
    const etapes = IOS
      ? [avecIcone(t('installerIos1', '\0'), `<b class="installer-icone installer-partager">${PARTAGER}</b>`), avecIcone(t('installerIos2')), avecIcone(t('installerIos3'))]
      : [avecIcone(t('installerAndroid1', '⋮')), avecIcone(t('installerAndroid2')), avecIcone(t('installerAndroid3'))];
    const dansApp = integre
      ? `<p class="installer-integre">${avecIcone(t('installerIntegre', integre.app === 'tiktok' ? 'TikTok' : 'Instagram', integre.menu))}</p>`
      : '';
    panneau.innerHTML = `<div class="installer-haut">
        <div class="installer-apercu" aria-hidden="true"><img src="img/icone-180.png" alt="" width="58" height="58"><span translate="no">${NOM_ICONE}</span></div>
        <div><h2 class="installer-tete" id="installer-tete">${echapper(t('installerTete'))}</h2>
        <p class="installer-texte">${echapper(t('installerTexte'))}</p></div>
      </div>${dansApp}
      <ol class="installer-etapes${integre ? ' apres' : ''}">${etapes.map((e) => `<li>${e}</li>`).join('')}</ol>`;
  }

  function ouvrir(oui) {
    if (oui && !bulle.hidden) rangerBulle(); // la feuille ouverte par le menu : la bulle a fait son travail
    if (oui && invite) {
      // Chrome ouvre sa propre fenêtre « Installer l'application ? ». Une invite ne sert qu'une fois : refusée, Chrome
      // en redonne une plus tard, et en attendant la ligne ouvre la feuille des gestes.
      const e = invite;
      invite = null;
      fermerPanneaux();
      e.prompt().catch(() => {});
      return;
    }
    panneau.hidden = !oui;
    ligne.setAttribute('aria-expanded', String(oui));
    if (!oui) return;
    fermerPanneaux('panneau-installer');
    remplir();
  }

  /** La bulle a servi (fermée, ou « Installer » touché) : elle s'en va, et ne revient qu'une semaine plus tard. */
  function rangerBulle() {
    bulle.hidden = true;
    try { localStorage.setItem('appliBulle', String(Date.now())); } catch { /* pas grave */ }
  }
  // sans stopPropagation, le clic remonterait jusqu'au document, dont fermerPanneaux fermerait aussitôt la feuille
  bulle.addEventListener('click', (e) => e.stopPropagation());
  document.getElementById('bulle-appli-fermer').addEventListener('click', rangerBulle);
  document.getElementById('bulle-appli-installer').addEventListener('click', () => {
    compter('appli-bulle');
    ouvrir(true);
  });

  /** À l'arrivée (app.js, une fois la carte chargée) : la bulle, sur téléphone, si rien ne s'y oppose. */
  function proposer() {
    if (estAppli() || integre || !telephone()) return;
    try {
      if (localStorage.getItem('appliInstallee')) return;
      if (Date.now() - (Number(localStorage.getItem('appliBulle')) || 0) < REPROPOSER_APRES) return;
    } catch { /* sans mémoire, on la propose */ }
    bulle.hidden = false;
  }

  return { ouvrir, proposer, majLangue: () => { if (!panneau.hidden) remplir(); } };
}
