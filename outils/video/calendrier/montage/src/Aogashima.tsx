// La vidéo « boucles ouvertes » sur Aogashima (plan-aogashima.md, 2026-12-10) : une promo de la carte, 30,5 s, 9:16, 60 images/s,
// en anglais. Chaque phrase répond à la question laissée par la précédente et en ouvre une autre ; une phrase par plan, un seul
// plan à la fois, la phrase entière d'un coup dans le cartouche de la carte (le papier à double filet, l'encre, le mot clé en
// rouge ; Zen Antique, Noto Sans pour l'adresse). Les plans : la vidéo d'Aogashima du propriétaire (cet été, 259 000 vues ; lue
// seulement, coupée dans public/clips/aogashima/), la vraie carte (bo-carte, rushes.py + boucles.js) et la balade 3D (ao-dedans,
// ao-belv : outils/video/balade/rushes.py).
// La musique : « Grande aventure » (videos/musique/grande-aventure.wav, 132 à la noire : un temps = 27,27 images), prise à son
// exploration (le temps 40, 18,18 s) : l'exploration sous les cinq premières phrases, la montée (temps 72) sous l'éruption et les
// cinquante ans, le thème avec le chœur (temps 88) pile sur la carte.
// Les règles de montage du propriétaire (02/12/2026, instructions/videos.md) : une seule chose écrite à la fois, ni dégradé, ni
// lueur, ni emoji, ni texte lettre par lettre.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Effet, Plan, Plans, Son } from "./Commun";
import { C, TEXTE, TITRE } from "./theme";

const TEMPS = (60 * 60) / 132; // un temps de la musique, en images (27,27)
/** L'image du temps n de la vidéo (le temps 0 de la vidéo = le temps 40 du morceau). */
const b = (n: number) => Math.round(n * TEMPS);
const DEBUT_MUSIQUE = (40 * 60) / 132; // 18,18 s
// les coupes, en temps : 8 pour l'accroche, 6 par phrase, 8 pour l'éruption et les cinquante ans, 7 pour la carte et la balade,
// 5 pour la fin
const COUPES = [0, 8, 14, 20, 26, 32, 40, 48, 55, 62, 67].map(b);
export const DUREE_AOGASHIMA = COUPES[COUPES.length - 1];
// le nombre de lieux de la carte le jour de la vidéo (le badge de « Categories », lu par la prise bo-carte le 10/12/2026)
const LIEUX = 182;
// la piste des bruitages, une fois faite par /real-sfx (public/sfx/aogashima-sfx.wav)
const SFX = true;
// la voix off (le propriétaire, 10/12/2026 : « une voix d'une femme en anglais avec un petit accent japonais », puis « la A ») :
// Flora, Gemini 3.1 Flash TTS, la voix Sulafat en mode rapide (le réglage exact : la mémoire voix-videos.md), les 9 phrases en une
// seule fois (videos/carte/calendrier/voix-aogashima/voix-complete.wav), coupées phrase par phrase par outils/video/decouper_voix.py
// (public/sfx/aogashima-voix-1.wav … -9.wav). Chaque phrase part avec son plan (la 1re dès l'image 0, les autres 0,08 s après la
// coupe, juste après le papier du cartouche) ; [durée en secondes] de chaque morceau :
const VOIX = [3.095, 2.33, 1.535, 2.07, 1.095, 3.25, 2.03, 2.9, 2.755];

const [c0, c1, c2, c3, c4, c5, c6, c7, c8, c9] = COUPES;
/** Une lente avancée vers (ox, oy), de l'échelle 1 à `fin` entre les images `de` et `a`. */
const avance = (de: number, a: number, fin: number, ox: number, oy: number) => (f: number): [number, number, number] =>
  [1 + (fin - 1) * Math.min(1, Math.max(0, (f - de) / (a - de))), ox, oy];

const A = "clips/aogashima";
const PLANS: Plan[] = [
  // le zoom satellite (Google Earth, le début de la vidéo du propriétaire, 0 → 2,85 s), puis sa dernière image tenue (ge.mp4 :
  // tpad) ; l'avancée continue doucement vers le petit volcan, au milieu du grand cratère
  { de: c0, a: c1, src: `${A}/ge.mp4`, t0: 0, zoom: avance(b(5), c1, 1.1, 500, 1120) },
  { de: c1, a: c2, src: `${A}/village.mp4`, t0: 0.1 },
  { de: c2, a: c3, src: `${A}/port.mp4`, t0: 0.15 },
  // l'héliport (le « H » en bas à gauche) : l'image s'en approche
  { de: c3, a: c4, src: `${A}/heliport.mp4`, t0: 0.1, zoom: avance(c3, c4, 1.28, 230, 1240) },
  { de: c4, a: c5, src: `${A}/crete.mp4`, t0: 0.4 },
  // Maruyama, le petit volcan né de l'éruption de 1780-1785 (2,08 s du propriétaire, ralenties à 0,57)
  { de: c5, a: c6, src: `${A}/maruyama.mp4`, t0: 0, v: 0.57 },
  { de: c6, a: c7, src: `${A}/couchant.mp4`, t0: 0.6 },
  { de: c7, a: c8, src: "rushes/bo-carte.mp4", t0: 0.02 },
  { de: c8, a: c9, src: "rushes/ao-dedans.mp4", t0: 0.75, v: 1.2 },
  { de: c9, a: DUREE_AOGASHIMA, src: "rushes/ao-belv.mp4", t0: 0.6 },
];

// ---------------------------------------------------------------- les phrases
// *mot* : en rouge ; \n : une autre ligne. Chaque phrase arrive entière avec son plan et part avec lui.
export type Texte = { de: number; a: number; texte: string; y: number; taille?: number; adresse?: boolean };
const TEXTES: Texte[] = [
  { de: c0, a: c1, texte: "This island is a *volcano*…\nwith *another volcano*\ninside it.", y: 230 },
  { de: c1, a: c2, texte: "And about *160 people*\nlive on it.", y: 250 },
  { de: c2, a: c3, texte: "The boat often\n*can't dock* there…", y: 250 },
  { de: c3, a: c4, texte: "…so there's a helicopter.\n*9 seats.*", y: 250 },
  { de: c4, a: c5, texte: "And it's in *Tokyo*.", y: 250 },
  { de: c5, a: c6, texte: "In 1785, it *erupted*.\nEveryone had to flee.", y: 250 },
  { de: c6, a: c7, texte: "It took them\n*50 years* to come back.", y: 1130 },
  { de: c7, a: c8, texte: `I gathered *${LIEUX} places*\nin Japan on my map.`, y: 230 },
  { de: c8, a: c9, texte: "And this one…\nyou can *walk inside it*.", y: 960 },
  { de: c9, a: DUREE_AOGASHIMA + 1, texte: "It's free · link in bio", y: 230, taille: 60, adresse: true },
];

const Ligne: React.FC<{ l: string; taille: number }> = ({ l, taille }) => (
  <div style={{ fontFamily: TITRE, color: C.encre, fontSize: taille, lineHeight: 1.14, whiteSpace: "nowrap" }}>
    {l.split("*").map((m, i) => <span key={i} style={i % 2 ? { color: C.rouge } : undefined}>{m}</span>)}
  </div>
);

export const Cartouche: React.FC<{ t: Texte }> = ({ t }) => {
  const f = useCurrentFrame();
  if (f < t.de || f >= t.a) return null;
  return (
    <div style={{ position: "absolute", top: t.y, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
        padding: "30px 46px 28px", background: C.papier, border: `4px solid ${C.encre}`, borderRadius: 2,
        // le double filet des cartouches de la carte : deux traits nets à l'intérieur du bord, pas d'ombre
        boxShadow: `inset 0 0 0 9px ${C.clair}, inset 0 0 0 11px ${C.trait}`,
      }}>
        {t.texte.split("\n").map((l, i) => <Ligne key={i} l={l} taille={t.taille ?? 64} />)}
        {t.adresse && (
          <div style={{ fontFamily: TEXTE, fontWeight: 700, color: C.rouge, fontSize: 50, lineHeight: 1.1, marginTop: 18, whiteSpace: "nowrap", letterSpacing: -0.5 }}>
            map.randomjapanplace.com
          </div>
        )}
      </div>
    </div>
  );
};

export const Aogashima: React.FC<{ bgm: boolean }> = ({ bgm }) => (
  <AbsoluteFill style={{ background: C.encre }}>
    <Plans plans={PLANS} />
    {TEXTES.map((t, i) => <Cartouche key={i} t={t} />)}
    {/* la musique sous la voix (7 dB plus bas : la voix à environ 8 dB au-dessus), puis à son niveau sur l'écran de fin, et qui
        s'éteint sur la dernière demi-seconde ; finir.py met le tout à −20 LUFS. Les bruitages : une seule piste faite par /real-sfx
        avec la banque RJP / Inkami (videos/carte/calendrier/sfx-aogashima/, plan-aogashima.md), 4 dB plus bas sous la voix. */}
    <Son bgm={bgm} musique="musique/grande-aventure.wav" debut={DEBUT_MUSIQUE}
      volume={(i) => interpolate(i, [c9 - 16, c9 + 8], [0.36, 0.8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
        * (1 - interpolate(i, [DUREE_AOGASHIMA - 40, DUREE_AOGASHIMA], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))}
      effets={[
        ...(SFX ? [[0, "aogashima-sfx.wav", 0.63, DUREE_AOGASHIMA / 60] as Effet] : []),
        ...VOIX.map((d, k): Effet => [k === 0 ? 0 : COUPES[k] / 60 + 0.08, `aogashima-voix-${k + 1}.wav`, 1, d + 0.25]),
      ]} />
  </AbsoluteFill>
);
