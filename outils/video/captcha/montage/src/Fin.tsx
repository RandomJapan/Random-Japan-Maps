// L'écran de fin (2 s, en option) : la vraie carte qui tourne doucement autour du lieu, son épingle seule (prise filmée par
// fabriquer.py avec fin.js), et un seul cartouche en haut : « <lieu> is on my map » et l'adresse en grand (sur YouTube, les liens
// des Shorts ne sont pas cliquables). Sous les onglets de TikTok et au-dessus de l'épingle.
// Les règles de montage du propriétaire (02/12/2026, instructions/videos.md) : une seule chose à l'écran à la fois (un cartouche,
// plus de titre, de ligne et de pastille séparés), ses couleurs et ses polices seulement (celles de la carte, site/style.css : le
// cartouche de papier à double filet, l'encre sépia, le rouge ; Zen Antique pour le titre, Noto Sans pour l'adresse), aucun
// dégradé (plus de voile sombre), aucune ombre floue ni lueur, aucun emoji.
import React, { useState } from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { loadFont as antique } from "@remotion/google-fonts/ZenAntique";
import { loadFont as notoSans } from "@remotion/google-fonts/NotoSans";
import { ajuster } from "./texte";
import { borne, ressort } from "./theme";

export type PropsFin = { fps: number; duree: number; video: string; nom: string };

// les couleurs de la carte (site/style.css)
const PAPIER = "#efe4c8", PAPIER_CLAIR = "#f6eedb", TRAIT = "#8a6b45", ENCRE = "#35251a", ROUGE = "#a8321f";

export const Fin: React.FC<PropsFin> = ({ fps, video, nom }) => {
  const [polices] = useState(() => ({
    titre: antique("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily,
    texte: notoSans("normal", { weights: ["700"], subsets: ["latin"] }).fontFamily,
  }));
  const t = useCurrentFrame() / fps;
  const a = ressort(t - 0.08);
  const g = ajuster(`${nom} is on my map`, 800, 66, 44, 0.56);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <OffthreadVideo src={staticFile(video)} muted style={{ width: "100%", height: "100%" }} />
      <div style={{ position: "absolute", left: 70, right: 70, top: 240, display: "flex", flexDirection: "column", alignItems: "center",
        textAlign: "center", padding: "46px 40px 44px", background: PAPIER, border: `4px solid ${ENCRE}`, borderRadius: 2,
        // le double filet des cartouches de la carte : deux traits nets à l'intérieur du bord, pas d'ombre
        boxShadow: `inset 0 0 0 9px ${PAPIER_CLAIR}, inset 0 0 0 11px ${TRAIT}`,
        transform: `translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})`, opacity: borne(a * 1.8) }}>
        {g.lignes.map((ligne, k) => (
          <div key={k} style={{ fontFamily: polices.titre, color: ENCRE, fontSize: g.taille, lineHeight: 1.12, whiteSpace: "nowrap" }}>
            {ligne}
          </div>
        ))}
        <div style={{ fontFamily: polices.texte, fontWeight: 700, color: ROUGE, fontSize: 56, lineHeight: 1.1, marginTop: 22,
          whiteSpace: "nowrap", letterSpacing: -0.5 }}>
          map.randomjapanplace.com
        </div>
      </div>
    </AbsoluteFill>
  );
};
