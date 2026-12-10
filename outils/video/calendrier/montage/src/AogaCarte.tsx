// Aogashima, style 3 « la carte d'abord » (plan-aogashima-styles.md) : l'histoire se raconte sur la vraie carte. Une seule prise
// (bo-orbite, le 10/12/2026) : la caméra tourne autour de l'île, de près ; à chaque phrase, un plan du propriétaire sort, comme
// une fiche de la carte, de l'endroit exact de l'île où il a été filmé (un point rouge, un trait d'encre ; les positions à l'écran
// viennent de la prise : rushes/bo-orbite-positions.json), puis y rentre avant le suivant. Puis le recul jusqu'à tout le Japon,
// la balade, la fin. Le texte : le cartouche de la 1re version. Les mêmes coupes, la même voix et la même musique.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame } from "remotion";
import { Plan, Plans, Son } from "./Commun";
import { C, FPS } from "./theme";
import { Cartouche, Texte } from "./Aogashima";
import { CARTE, COUPES, DEBUT_MUSIQUE, departsAvecCoupes, DUREE, effetsVoix, FIN, PHRASES, volumeMusique } from "./AogaCommun";

export const DUREE_AOGA_CARTE = DUREE;
// la piste des bruitages, une fois faite par /real-sfx (public/sfx/aoga-carte-sfx.wav)
const SFX = true;

const [c0, , , , , , , , c8, c9] = COUPES;
const A = "clips/aogashima";
// la prise de la carte joue de l'image 0 jusqu'à la balade (le recul commence à 21,82 s, pile à la coupe c7)
const PLANS: Plan[] = [
  { de: c0, a: c8, src: CARTE, t0: 0 },
  { de: c8, a: c9, src: "rushes/ao-dedans.mp4", t0: 0.75, v: 1.2 },
  { de: c9, a: DUREE, src: "rushes/ao-belv.mp4", t0: 0.6 },
];

// les fiches : la phrase k (1 à 6), le plan du propriétaire et le lieu de l'île où il a été filmé
type Fiche = { k: number; src: string; t0?: number; v?: number; lieu: string; cadre?: number };
const FICHES: Fiche[] = [
  { k: 1, src: `${A}/village.mp4`, t0: 0.1, lieu: "village" },
  { k: 2, src: `${A}/port.mp4`, t0: 0.15, lieu: "port", cadre: 80 },
  { k: 3, src: `${A}/heliport.mp4`, t0: 0.1, lieu: "heliport", cadre: 55 },
  { k: 4, src: `${A}/crete.mp4`, t0: 0.4, lieu: "crete", cadre: 30 },
  { k: 5, src: `${A}/maruyama.mp4`, v: 0.57, lieu: "maruyama", cadre: 45 },
  { k: 6, src: `${A}/couchant.mp4`, t0: 1.45, lieu: "otonbu", cadre: 55 }, // après le fondu du propriétaire
];
// la fiche à l'écran (px), en 4:3 : sous le cartouche, au-dessus de l'île ; son bas (984 px) reste au-dessus de tous les points
// pendant leur phrase (le plus haut : l'héliport, 1024 px). Les plans du propriétaire sont verticaux : « cadre » choisit la bande
// gardée (objectPosition, % de la hauteur en trop : 30 = plus haut, 80 = plus bas)
const BORD = 14;
const FL = 680, FH = 510, FX = 540 - FL / 2 - BORD, FY = 446;

type Positions = { ips: number; lieux: Record<string, [number, number][]> };

const LaFiche: React.FC<{ fi: Fiche; pos: Positions; de: number; a: number }> = ({ fi, pos, de, a }) => {
  const f = useCurrentFrame(); // depuis la coupe de la phrase
  const g = f + de; // l'image de la vidéo = l'image de la prise de la carte
  const liste = pos.lieux[fi.lieu];
  const [ax, ay] = liste[Math.min(liste.length - 1, Math.max(0, g))];
  // elle sort du point (un ressort, ~14 images) et y rentre sur les 7 dernières images avant la coupe suivante
  const sortie = spring({ frame: f, fps: FPS, config: { damping: 16, stiffness: 190, mass: 0.7 } });
  const rentree = Math.min(1, Math.max(0, (a - de - f) / 7));
  const z = Math.max(0.001, sortie * (rentree < 1 ? rentree ** 1.5 : 1));
  // le point du bas de la fiche juste au-dessus du lieu (pas son milieu : le trait passerait sur l'épingle de la carte, au sommet),
  // une fois réduite autour du point : le trait d'encre va de là au point
  const px = Math.min(FX + BORD + FL - 70, Math.max(FX + BORD + 70, ax));
  const bx = ax + z * (px - ax), by = ay + z * (FY + FH + 2 * BORD - ay);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={bx} y1={by} x2={ax} y2={ay} stroke={C.encre} strokeWidth={5} strokeLinecap="round" />
        <circle cx={ax} cy={ay} r={17} fill={C.rouge} stroke={C.clair} strokeWidth={6} />
        <circle cx={ax} cy={ay} r={20} fill="none" stroke={C.encre} strokeWidth={2.5} />
      </svg>
      <div style={{ position: "absolute", left: FX, top: FY, width: FL + 2 * BORD, height: FH + 2 * BORD, background: C.papier,
        border: `4px solid ${C.encre}`, boxSizing: "border-box", boxShadow: `inset 0 0 0 7px ${C.clair}, inset 0 0 0 9px ${C.trait}`,
        transformOrigin: `${ax - FX}px ${ay - FY}px`, transform: `scale(${z.toFixed(4)})` }}>
        <div style={{ position: "absolute", left: BORD - 4, top: BORD - 4, width: FL, height: FH, overflow: "hidden", background: C.encre }}>
          <OffthreadVideo src={staticFile(fi.src)} muted trimBefore={Math.round((fi.t0 ?? 0) * FPS)} playbackRate={fi.v ?? 1}
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${fi.cadre ?? 50}%` }} />
        </div>
      </div>
    </>
  );
};

// le cartouche de chaque phrase : en haut (sous la barre du haut de TikTok, comme dans la 1re vidéo, un peu plus petit pour
// laisser la place à la fiche), au milieu pour la balade
const TEXTES: Texte[] = [
  ...PHRASES.slice(0, 8).map((t, k) => ({ de: COUPES[k], a: COUPES[k + 1], texte: t, y: 226, taille: 60 })),
  { de: c8, a: c9, texte: PHRASES[8], y: 960 },
  { de: c9, a: DUREE + 1, texte: FIN, y: 230, taille: 60, adresse: true },
];

export const AogaCarte: React.FC<{ bgm: boolean; voix?: boolean }> = ({ bgm, voix = true }) => {
  const [pos, setPos] = useState<Positions | null>(null);
  const [attente] = useState(() => delayRender("les positions des lieux filmés"));
  useEffect(() => {
    fetch(staticFile("rushes/bo-orbite-positions.json")).then((r) => r.json()).then((d) => { setPos(d); continueRender(attente); });
  }, [attente]);
  return (
    <AbsoluteFill style={{ background: C.encre }}>
      <Plans plans={PLANS} />
      {pos && FICHES.map((fi) => (
        <Sequence key={fi.k} from={COUPES[fi.k]} durationInFrames={COUPES[fi.k + 1] - COUPES[fi.k]} layout="none">
          <LaFiche fi={fi} pos={pos} de={COUPES[fi.k]} a={COUPES[fi.k + 1]} />
        </Sequence>
      ))}
      {TEXTES.map((t, i) => <Cartouche key={i} t={t} />)}
      <Son bgm={bgm} musique="musique/grande-aventure.wav" debut={DEBUT_MUSIQUE} volume={volumeMusique(c9, DUREE)}
        effets={[...(SFX ? [[0, "aoga-carte-sfx.wav", 0.63, DUREE / 60] as [number, string, number, number]] : []), ...(voix ? effetsVoix(departsAvecCoupes(COUPES)) : [])]} />
    </AbsoluteFill>
  );
};
