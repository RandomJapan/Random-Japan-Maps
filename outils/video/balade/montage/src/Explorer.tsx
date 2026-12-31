// « Explore Japan with this game » (plan-explorer.md, 2026-12-31) : cette fois on joue. L'image vient des prises de explorer.py, mises bout
// à bout sur les temps de la musique (explorer_montage.py fond) ; ici, seulement les textes, la fiche de la carte et le son.
//  - le cartouche : un seul, toujours au même endroit ; il dit les mots de la voix, quand elle les dit. En grand pour l'accroche ;
//  - la fin : la vraie fiche d'Itsukushima, un doigt touche « Visit in 3D » (Trajet.tsx), et on arrive dans la mer d'où part la vidéo :
//    la dernière image rejoint la première ;
//  - les couleurs et les polices de la carte ; ni dégradé, ni halo, ni verre, ni texte lettre par lettre.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { loadFont as zen } from "@remotion/google-fonts/ZenAntique";
import FICHE from "./explorer-fiche.json";
import JEU from "./explorer-jeu.json";
import VOIX from "./explorer-voix.json";
import { Bande, Son } from "./Son";
import { expoSortie, FPS, rebond, s } from "./theme";
import { C, Fiche, Fin, Main } from "./Trajet";

const TITRE = `${zen("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily}, serif`;
const B = 60 / 160; // un temps de « J-pop énergique »
const b = (k: number) => k * B;
export const LONGUEUR = s(80 * B);
const FIN: Fin = { image: "ui/ex-fiche.png", plan: FICHE as unknown as Fin["plan"], arrive: 25.42, zoom: 25.66, pose: 26.3, doigt: 26.12, touche: b(71) };

// [le temps d'arrivée, le texte, sa taille] : il change sur un temps, avec l'image ; la voix le dit juste après
const TEXTES: [number, string, number][] = [
  [0, "Explore Japan\nwith this game", 108], [b(8), "Pick a travel buddy", 84], [b(16), "Walk wherever you want", 71], [b(24), "Row under a waterfall", 80],
  [b(32), "Sandboard down a dune", 74], [b(38), "Eat hot pot in a snow hut", 70], [b(44), "Your buddy even does sumo", 63], [b(50), "Collect stamps", 92],
  [b(52), "Win outfits", 98], [b(56), "Stay for the fireworks", 80], [b(64), "17 real places", 98], [FIN.arrive, "Free, no download", 88],
  [27.3, "Link in bio", 98], [28.2, "Where would you go first?", 67],
];
const GRAND = 276, PETIT = 160; // la hauteur du cartouche : deux lignes pour l'accroche, une ensuite

const Cartouche: React.FC = () => {
  const f = useCurrentFrame();
  let i = 0;
  while (i + 1 < TEXTES.length && f >= s(TEXTES[i + 1][0])) i++;
  const [depuis, texte, taille] = TEXTES[i], n = f - s(depuis);
  const h = i === 0 ? GRAND : i === 1 ? PETIT + (GRAND - PETIT) * (1 - expoSortie((n + 1) / 10)) : PETIT;
  // un petit coup, comme un tampon qu'on pose : le papier grandit puis revient ; les mots, eux, sont lisibles dès la première image
  const e = i ? 1.045 - 0.045 * Math.min(1, rebond(n, -1, 620, 38)) : 1;
  return (
    <div style={{ position: "absolute", left: 70, top: 190, width: 940, height: h, transform: `scale(${e})`, transformOrigin: "50% 50%", background: C.papier, border: `5px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box",
      boxShadow: `inset 0 0 0 7px ${C.clair}, inset 0 0 0 10px ${C.trait}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <div style={{ fontFamily: TITRE, fontSize: taille, lineHeight: 1.12, color: texte === "Link in bio" ? C.rouge : C.encre, textAlign: "center", whiteSpace: "pre", paddingBottom: 8 }}>{texte}</div>
    </div>
  );
};

/** Sous la question, le lien, posé comme un tampon. */
const Lien: React.FC = () => {
  const f = useCurrentFrame(), a = s(28.6);
  if (f < a) return null;
  const w = Math.min(1.02, rebond(f, a - 1, 520, 34));
  return (
    <div style={{ position: "absolute", left: 330, top: 378, width: 420, height: 104, transform: `scale(${1.3 - 0.3 * w})`, background: C.rouge, color: C.clair, border: `5px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box",
      boxShadow: `inset 0 0 0 5px ${C.clair}`, fontFamily: TITRE, fontSize: 58, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 8 }}>Link in bio</div>
  );
};

export type Props = { bgm: boolean; fond?: boolean };
export const Explorer: React.FC<Props> = ({ bgm, fond = true }) => {
  const L = VOIX.lignes;
  const bande: Bande = {
    musique: { fichier: "jpop-explorer.wav", debut: 0, volume: 0.62 },
    voix: L.map((l) => [l.nom, l.debut]),
    sfx: [[0, "sfx/explorer-sfx.wav", 2, LONGUEUR / FPS], ...(JEU as [number, string, number][])],
    durees: Object.fromEntries(L.map((l) => [l.nom, l.fin - l.debut])),
  };
  return (
    <AbsoluteFill>
      {fond ? <OffthreadVideo src={staticFile("explorer/fond.mp4")} muted /> : null}
      <Fiche q={FIN} />
      <Main q={FIN} />
      <Cartouche />
      <Lien />
      <Son bande={bande} bgm={bgm} />
    </AbsoluteFill>
  );
};

/** La miniature : la course devant le torii, et l'accroche en grand. */
export const ExplorerMiniature: React.FC = () => (
  <AbsoluteFill>
    <Img src={staticFile("miniature.jpg")} style={{ width: 1080, height: 1920 }} />
    <Cartouche />
  </AbsoluteFill>
);
