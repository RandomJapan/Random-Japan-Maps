// La vidéo d'hiver de la carte (plan-hiver.md, 2026-12-05) : la présentation et la promo de la carte en décembre, 24 s, 9:16, 60
// images/s, en anglais. L'accroche : les vrais cygnes du lac Kussharo (la vidéo du propriétaire) ; puis les mêmes cygnes, dessinés
// sur la carte sous la neige, et tout ce qu'elle fait en hiver, filmé dans la vraie carte (rushes.py, hiver.js) et dans la balade 3D
// (outils/video/balade/rushes.py) : un plan par mesure de la musique (« J-pop énergique » courte, jpop_hiver.py : une mesure =
// 1,5 s = 90 images ; un temps = 22,5 images).
// Les règles de montage du propriétaire (02/12/2026, instructions/videos.md) : une seule chose écrite à la fois, dans un seul
// cartouche de la carte (le papier à double filet, l'encre sépia, le rouge ; Zen Antique, Noto Sans pour l'adresse), ni dégradé, ni
// lueur, ni emoji, ni texte lettre par lettre.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Plan, Plans, Son } from "./Commun";
import { SEG } from "./Noel";
import { borne, C, rebond, TEXTE, TITRE } from "./theme";

const M = 90; // une mesure
const T = 0.375; // un temps de la musique, en secondes (les appuis des prises tombent sur des temps : hiver.js)
const TI = 22.5; // un temps, en images
export const DUREE_HIVER = 16 * M + 30; // 24 s, et l'accord de la fin qui résonne une demi-seconde
// le nombre de lieux de la carte le jour de la vidéo (le badge de « Categories »)
const LIEUX = 179;

// ---------------------------------------------------------------- les plans
// l'accroche : la vidéo du propriétaire (kussharo-accroche.mp4 = 47,9 → 52,6 s de « Lake Kussharo », sans le son, crf 14), agrandie
// de 22 % depuis le bas pour sortir son ancien cartouche (en haut à gauche) du cadre, et qui avance doucement ; son fondu enchaîné
// (2,1 → 2,77 s : une double image, vue à la passe image par image) est sauté
const accroche = (f: number): [number, number, number] => [1.22 + 0.035 * (f / (2 * M)), 540, 1920];
// à trois coupes (la carte, le calendrier, la fin), l'image arrive un peu plus près et se pose (3 coups de caméra au plus)
const pose = (de: number) => (f: number): [number, number, number] => [1 + 0.035 * (1 - rebond(f, de, 300, 22)), 540, 960];
const PLANS: Plan[] = [
  { de: 0, a: M, src: "clips/kussharo-accroche.mp4", t0: 0.3, zoom: accroche },
  { de: M, a: 2 * M, src: "clips/kussharo-accroche.mp4", t0: 2.85, zoom: accroche },
  { de: 2 * M, a: 6 * M, src: "rushes/hv-carte.mp4", t0: 0, zoom: pose(2 * M) },
  { de: 6 * M, a: 10 * M, src: "rushes/hv-noel.mp4", t0: T, zoom: pose(6 * M) },
  { de: 10 * M, a: 11 * M, src: "rushes/iy-arrivee.mp4", t0: 0.2 },
  { de: 11 * M, a: 12 * M, src: "rushes/iy-nuit.mp4", t0: 0.6 },
  // la fiche : l'image 12 M montre l'image 23 de la prise ; le faux lecteur charge pendant l'image 90 de la prise (une image
  // noire, vue à la passe image par image) : elle est sautée, la suite part de l'image 91
  { de: 12 * M, a: 12 * M + 67, src: "rushes/hv-fiche.mp4", t0: T },
  { de: 12 * M + 67, a: 14 * M, src: "rushes/hv-fiche.mp4", t0: 91 / 60 },
  { de: 14 * M, a: DUREE_HIVER, src: "rushes/cv-jours.mp4", t0: SEG.traineau.t0 + 2.2, zoom: pose(14 * M) },
];

// ---------------------------------------------------------------- le cartouche
// *mot* : en rouge. Il arrive d'un ressort (monte un peu et grandit), part d'un coup (ou en 8 images avec « fondu »).
type Texte = { de: number; a: number; texte: string; y: number; x?: number; fondu?: boolean; adresse?: boolean; taille?: number; fixe?: boolean };
const TEXTES: Texte[] = [
  { de: 0, a: 2 * M, texte: "*Winter* just arrived\non my map of Japan", y: 250, fixe: true },
  { de: 2 * M + 6, a: 4.5 * M, texte: `I gathered *${LIEUX} places*\nin Japan on my map`, y: 300, x: 54, taille: 58 },
  { de: 4.5 * M, a: 6 * M, texte: "Day or *night*,\nin one tap", y: 300, x: 54, taille: 58 },
  // la prise du calendrier part un temps après son début (t0 = T) : « Play the Christmas round » tombe à 6 temps, « Confirm » à 13
  { de: 6 * M, a: 6 * M + 6 * TI, texte: "*24 free gifts*\nuntil Christmas", y: 158 }, // au-dessus du panneau, qui monte jusqu'à y ≈ 370
  { de: 6 * M + 6 * TI + 2, a: 6 * M + 13 * TI - 4, texte: "Guess the place:\nthe *Christmas round*", y: 1250, fondu: true },
  { de: 10 * M, a: 12 * M, texte: "Walk a snow festival\n*in 3D*", y: 250 },
  { de: 12 * M, a: 14 * M, texte: "Every place\nwith its *real video*", y: 470 },
  { de: 14 * M + 8, a: DUREE_HIVER + 1, texte: "It's free · link in bio", y: 250, x: 40, adresse: true, taille: 60 },
];

const Ligne: React.FC<{ l: string; taille: number }> = ({ l, taille }) => (
  <div style={{ fontFamily: TITRE, color: C.encre, fontSize: taille, lineHeight: 1.14, whiteSpace: "nowrap" }}>
    {l.split("*").map((m, i) => <span key={i} style={i % 2 ? { color: C.rouge } : undefined}>{m}</span>)}
  </div>
);

const Cartouche: React.FC<{ t: Texte }> = ({ t }) => {
  const f = useCurrentFrame();
  if (f < t.de || f >= t.a) return null;
  const u = t.fixe ? 1 : rebond(f, t.de);
  const part = t.fondu ? borne((t.a - f) / 8) : 1;
  const centre = t.x === undefined;
  return (
    <div style={{ position: "absolute", top: t.y, left: centre ? 0 : t.x, right: centre ? 0 : undefined, display: "flex", justifyContent: "center" }}>
      <div style={{
        display: "flex", flexDirection: "column", alignItems: centre ? "center" : "flex-start", textAlign: centre ? "center" : "left",
        padding: "30px 46px 28px", background: C.papier, border: `4px solid ${C.encre}`, borderRadius: 2,
        // le double filet des cartouches de la carte : deux traits nets à l'intérieur du bord, pas d'ombre
        boxShadow: `inset 0 0 0 9px ${C.clair}, inset 0 0 0 11px ${C.trait}`,
        transform: `translateY(${((1 - u) * 30).toFixed(1)}px) scale(${(0.9 + 0.1 * u).toFixed(4)})`,
        transformOrigin: centre ? "50% 50%" : "0 50%", opacity: Math.min(borne(u * 1.8), part),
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

export const Hiver: React.FC<{ bgm: boolean }> = ({ bgm }) => (
  <AbsoluteFill style={{ background: C.encre }}>
    <Plans plans={PLANS} />
    {TEXTES.map((t, i) => <Cartouche key={i} t={t} />)}
    {/* la musique vers −20 LUFS (finir.py) ; les bruitages : une seule piste faite par /real-sfx avec la banque RJP / Inkami
        (videos/carte/calendrier/sfx-hiver/, plan-hiver.md), à son niveau sous la musique (volume 1) : les appuis, le papier des
        cartouches, le recul de la caméra, « Bullseye! » */}
    <Son bgm={bgm} musique="musique/jpop-hiver.wav"
      volume={(i) => 0.8 * (1 - interpolate(i, [DUREE_HIVER - 24, DUREE_HIVER], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))}
      effets={[[0, "hiver-sfx.wav", 1, DUREE_HIVER / 60]]} />
  </AbsoluteFill>
);
