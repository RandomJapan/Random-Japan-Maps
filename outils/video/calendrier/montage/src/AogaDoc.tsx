// Aogashima, style 4 « documentaire calme » (plan-aogashima-styles.md) : moins de plans, plus longs et plus lents (les plans du
// propriétaire ralentis, une lente avancée sur chacun, un court fondu enchaîné d'un plan à l'autre), la phrase en petit en bas de
// l'image comme un sous-titre de film, qui suit la voix (elle part avec la voix et s'en va avec elle). Les phrases « helicopter »
// et « Tokyo » partagent un plan. Environ 33 s. La même voix et la même musique (prise au même endroit), coupes sur les temps.
import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Son } from "./Commun";
import { C, FPS, TEXTE } from "./theme";
import { ADRESSE, b, CARTE, DEBUT_MUSIQUE, effetsVoix, FIN, LIEUX, Mots, RECUL, VOIX, volumeMusique } from "./AogaCommun";

// les coupes, en temps de la musique : 9 plans
const COUPES_DOC = [0, 9, 17, 24, 33, 42, 50, 58, 66, 72].map(b);
export const DUREE_AOGA_DOC = COUPES_DOC[COUPES_DOC.length - 1];
// la piste des bruitages, une fois faite par /real-sfx (public/sfx/aoga-doc-sfx.wav)
const SFX = true;

const borne = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FONDU = 12; // le fondu enchaîné, en images, centré sur la coupe
const A = "clips/aogashima";
type PlanDoc = { src: string; t0?: number; v?: number; avance?: number };
const PLANS: PlanDoc[] = [
  { src: `${A}/ge.mp4`, v: 0.85 }, // le zoom satellite, ralenti, puis l'île vue du ciel
  { src: `${A}/village-long.mp4`, v: 0.75 },
  { src: `${A}/port.mp4`, v: 0.75 },
  { src: `${A}/heliport.mp4`, t0: 0.1, v: 0.75 },
  { src: `${A}/maruyama.mp4`, v: 0.48 }, // 2,08 s de plan pour 4,3 s
  { src: `${A}/couchant.mp4`, t0: 1.45, v: 0.8 }, // après le fondu de la vidéo du propriétaire (1,0 → 1,4 s)
  { src: CARTE, t0: RECUL, avance: 0.02 }, // la carte : vitesse normale (son interface), presque pas d'avancée
  { src: "rushes/ao-dedans.mp4", t0: 0.4, avance: 0.04 },
  { src: "rushes/ao-belv.mp4", t0: 0.6, avance: 0.03 },
];
// le plan de chaque phrase, et son départ après la coupe (s) ; « Tokyo » suit « helicopter » sur le même plan
const QUAND: [number, number][] = [[0, 0], [1, 0.35], [2, 0.35], [3, 0.25], [3, 0.25 + VOIX[3] + 0.45], [4, 0.35], [5, 0.35], [6, 0.3], [7, 0.3]];
const DEPARTS = QUAND.map(([p, d]) => COUPES_DOC[p] / 60 + d);

const LePlan: React.FC<{ p: PlanDoc; k: number; n: number }> = ({ p, k, n }) => {
  const f = useCurrentFrame(); // depuis le début de son fondu (FONDU / 2 avant la coupe, sauf le 1er)
  const avant = k === 0 ? 0 : FONDU / 2;
  const v = p.v ?? 1;
  const t = Math.max(0, (p.t0 ?? 0) - (avant / FPS) * v);
  const z = 1 + (p.avance ?? 0.05) * Math.min(1, Math.max(0, (f - avant) / n));
  const o = k === 0 ? 1 : interpolate(f, [0, FONDU], [0, 1], borne);
  return (
    <AbsoluteFill style={{ overflow: "hidden", opacity: o }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${z.toFixed(5)})`, transformOrigin: "540px 900px" }}>
        <OffthreadVideo src={staticFile(p.src)} muted trimBefore={Math.round(t * FPS)} playbackRate={v}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    </AbsoluteFill>
  );
};

// les sous-titres, coupés à la main en une ou deux lignes équilibrées (jamais un mot seul sur la 2e)
const SOUS_TITRES = [
  "This island is a volcano…\nwith another volcano inside it.",
  "And about 160 people\nlive on it.",
  "The boat often can't dock there…",
  "…so there's a helicopter. 9 seats.",
  "And it's in Tokyo.",
  "In 1785, it erupted.\nEveryone had to flee.",
  "It took them 50 years\nto come back.",
  `I gathered ${LIEUX} places\nin Japan on my map.`,
  "And this one…\nyou can walk inside it.",
];

// le sous-titre de film : petit, clair, cerné d'un trait d'encre fin (pas d'ombre floue), centré, le bas à 1450 px (au-dessus
// de la légende de TikTok) ; pas de mot clé en couleur
const SOUS: React.CSSProperties = {
  fontFamily: TEXTE, fontWeight: 600, color: C.clair, WebkitTextStroke: `6px ${C.encre}`, paintOrder: "stroke fill",
  textAlign: "center", lineHeight: 1.24, letterSpacing: -0.2,
};
const SousTitre: React.FC<{ texte: string; taille?: number; bas?: number; adresse?: boolean }> = ({ texte, taille = 52, bas = 1450, adresse }) => (
  <div style={{ position: "absolute", left: 90, right: 90, top: 0, height: bas, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
    <div style={{ ...SOUS, fontSize: taille }}><Mots texte={texte} cle={{}} /></div>
    {adresse && <div style={{ ...SOUS, fontWeight: 700, fontSize: 48, marginTop: 14 }}>{ADRESSE}</div>}
  </div>
);

export const AogaDoc: React.FC<{ bgm: boolean; voix?: boolean }> = ({ bgm, voix = true }) => {
  const fin = DUREE_AOGA_DOC;
  return (
    <AbsoluteFill style={{ background: C.encre }}>
      {PLANS.map((p, k) => {
        const de = k === 0 ? 0 : COUPES_DOC[k] - FONDU / 2;
        const a = k === PLANS.length - 1 ? fin : COUPES_DOC[k + 1] + FONDU / 2;
        return (
          <Sequence key={k} from={de} durationInFrames={a - de} layout="none">
            <LePlan p={p} k={k} n={COUPES_DOC[k + 1] - COUPES_DOC[k]} />
          </Sequence>
        );
      })}
      {/* chaque sous-titre part avec sa phrase et s'en va 0,25 s après elle */}
      {SOUS_TITRES.map((t, k) => (
        <Sequence key={k} from={Math.round(DEPARTS[k] * 60)} durationInFrames={Math.round((VOIX[k] + 0.25) * 60)} layout="none">
          <SousTitre texte={t} />
        </Sequence>
      ))}
      <Sequence from={COUPES_DOC[8] + 10} durationInFrames={fin - COUPES_DOC[8] - 10 + 1} layout="none">
        <SousTitre texte={FIN} taille={58} bas={1330} adresse />
      </Sequence>
      <Son bgm={bgm} musique="musique/grande-aventure.wav" debut={DEBUT_MUSIQUE} volume={volumeMusique(COUPES_DOC[8], fin)}
        effets={[...(SFX ? [[0, "aoga-doc-sfx.wav", 0.63, fin / 60] as [number, string, number, number]] : []), ...(voix ? effetsVoix(DEPARTS) : [])]} />
    </AbsoluteFill>
  );
};
