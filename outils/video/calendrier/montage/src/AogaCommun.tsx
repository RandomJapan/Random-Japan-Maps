// Ce que partagent les quatre autres versions de la vidéo Aogashima (le propriétaire, 10/12/2026 : « Refais une vidéo dans un
// style différent », puis, pour les quatre styles proposés, « Fais les 4 ») : les mêmes 9 phrases, la même voix (Flora, Gemini
// Sulafat en mode rapide, coupée phrase par phrase : public/sfx/aogashima-voix-1..9.wav), la même musique (« Grande aventure »,
// prise à son temps 40). Les quatre styles : AogaTexte (grand texte), AogaCarnet (carnet de voyage), AogaCarte (la carte
// d'abord), AogaDoc (documentaire calme). Le plan : outils/video/calendrier/plan-aogashima-styles.md.
import React from "react";
import { interpolate } from "remotion";
import { Effet } from "./Commun";
import { C } from "./theme";

export const TEMPS = (60 * 60) / 132; // un temps de « Grande aventure », en images (27,27)
/** L'image du temps n de la vidéo (le temps 0 de la vidéo = le temps 40 du morceau). */
export const b = (n: number) => Math.round(n * TEMPS);
export const DEBUT_MUSIQUE = (40 * 60) / 132; // 18,18 s
// les coupes de la 1re version, en temps (une phrase par coupe) : les styles 1 à 3 les gardent
export const COUPES_TEMPS = [0, 8, 14, 20, 26, 32, 40, 48, 55, 62, 67];
export const COUPES = COUPES_TEMPS.map(b);
export const DUREE = COUPES[COUPES.length - 1];
// le nombre de lieux dit par la voix (enregistrée le matin du 10/12/2026 pour la 1re version) : 182. La carte en a 183 depuis
// (la prise bo-orbite) ; le texte suit la voix. Pour 183, refaire la phrase 8 de la voix (Flora, voix-videos.md).
export const LIEUX = 182;
// la carte : la fin de la prise bo-orbite, le recul d'Aogashima jusqu'à tout le Japon (le même mouvement que bo-carte)
export const CARTE = "rushes/bo-orbite.mp4";
export const RECUL = 21.84;

/** Les 9 phrases ; *mot* : le mot clé ; \n : la coupe de ligne de la 1re version (chaque style peut l'ignorer). */
export const PHRASES = [
  "This island is a *volcano*…\nwith *another volcano*\ninside it.",
  "And about *160 people*\nlive on it.",
  "The boat often\n*can't dock* there…",
  "…so there's a helicopter.\n*9 seats.*",
  "And it's in *Tokyo*.",
  "In 1785, it *erupted*.\nEveryone had to flee.",
  "It took them\n*50 years* to come back.",
  `I gathered *${LIEUX} places*\nin Japan on my map.`,
  "And this one…\nyou can *walk inside it*.",
];
export const FIN = "It's free · link in bio";
export const ADRESSE = "map.randomjapanplace.com";

// la durée de chaque morceau de voix (s), dans l'ordre des phrases
export const VOIX = [3.095, 2.33, 1.535, 2.07, 1.095, 3.25, 2.03, 2.9, 2.755];
/** Le départ (s) de chaque phrase quand elle part avec son plan : la 1re dès l'image 0, les autres 0,08 s après la coupe. */
export const departsAvecCoupes = (coupes: number[]) => VOIX.map((_, k) => (k === 0 ? 0 : coupes[k] / 60 + 0.08));
export const effetsVoix = (departs: number[]): Effet[] =>
  VOIX.map((d, k) => [departs[k], `aogashima-voix-${k + 1}.wav`, 1, d + 0.25]);

const borne = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** La musique 7 dB plus bas sous la voix (0,36), à son niveau (0,8) après la dernière phrase (`remonte`, en images), puis qui
 *  s'éteint sur les 40 dernières images. */
export const volumeMusique = (remonte: number, fin: number, bas = 0.36, haut = 0.8) => (i: number) =>
  interpolate(i, [remonte - 16, remonte + 8], [bas, haut], borne) * (1 - interpolate(i, [fin - 40, fin], [0, 1], borne));

/** Une phrase avec ses mots clés ; `sauts` : garder les \n (sinon une espace). */
export const Mots: React.FC<{ texte: string; cle?: React.CSSProperties; sauts?: boolean }> = ({ texte, cle, sauts = true }) => (
  <>
    {(sauts ? texte : texte.replace(/\n/g, " ")).split("\n").map((l, j) => (
      <React.Fragment key={j}>
        {j > 0 && <br />}
        {l.split("*").map((m, i) => <span key={i} style={i % 2 ? (cle ?? { color: C.rouge }) : undefined}>{m}</span>)}
      </React.Fragment>
    ))}
  </>
);

/** Le grain du papier de la carte (site/style.css, --grain), à l'échelle de la vidéo (×2,5). */
export const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .22 0 0 0 0 .11 .6 0 0 0 -.26'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E") 0 0 / 600px 600px`;
