// Aogashima, style 2 « carnet de voyage » (plan-aogashima-styles.md) : tout se passe sur une page du papier de la carte (sa
// couleur et son grain). Chaque plan est une photo imprimée, posée de travers et tenue par deux bouts de ruban ; la phrase est
// écrite au-dessus, entière. À chaque coupe, la caméra glisse d'une photo à la suivante (un ressort nerveux), en redressant un
// peu la page. À la fin, le sceau rouge d'Aogashima tamponne la page. Les mêmes coupes, la même voix et la même musique que la
// 1re version.
import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame } from "remotion";
import { Son } from "./Commun";
import { C, FPS, TEXTE, TITRE } from "./theme";
import { ADRESSE, CARTE, COUPES, DEBUT_MUSIQUE, departsAvecCoupes, DUREE, effetsVoix, FIN, GRAIN, Mots, PHRASES, RECUL, volumeMusique } from "./AogaCommun";

export const DUREE_AOGA_CARNET = DUREE;
// la piste des bruitages, une fois faite par /real-sfx (public/sfx/aoga-carnet-sfx.wav)
const SFX = true;

const borne = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const A = "clips/aogashima";
// une étape du carnet : la photo (sa vidéo), son penché (degrés), son décalage à gauche ou à droite sur la page
type Etape = { src: string; t0?: number; v?: number; r: number; dx: number; texte: string };
const ETAPES: Etape[] = [
  { src: `${A}/ge.mp4`, r: -3, dx: -60, texte: PHRASES[0] },
  { src: `${A}/village.mp4`, t0: 0.1, r: 2.5, dx: 70, texte: PHRASES[1] },
  { src: `${A}/port.mp4`, t0: 0.15, r: -2, dx: -50, texte: PHRASES[2] },
  { src: `${A}/heliport.mp4`, t0: 0.1, r: 3, dx: 60, texte: PHRASES[3] },
  { src: `${A}/crete.mp4`, t0: 0.4, r: -2.5, dx: -70, texte: PHRASES[4] },
  { src: `${A}/maruyama.mp4`, v: 0.57, r: 2, dx: 50, texte: PHRASES[5] },
  { src: `${A}/couchant.mp4`, t0: 1.4, r: -3, dx: -60, texte: PHRASES[6] },
  { src: CARTE, t0: RECUL, r: 2.5, dx: 70, texte: PHRASES[7] },
  { src: "rushes/ao-dedans.mp4", t0: 0.75, v: 1.2, r: -2, dx: -50, texte: PHRASES[8] },
  { src: "rushes/ao-belv.mp4", t0: 0.6, r: 2, dx: 40, texte: FIN },
];
const L = 760, H = 950; // la photo (4:5), sans son bord
const PAS = 1700; // d'une étape à la suivante, vers le bas de la page
const centre = (k: number) => ({ x: 540 + ETAPES[k].dx, y: 1000 + k * PAS }); // le milieu de la photo k, sur la page
const AVANCE = 4; // la caméra part 4 images avant la coupe (elle arrive sur la photo avec la voix)

/** Le point de la page au milieu de l'écran, et la rotation de la caméra, à l'image f. */
const camera = (f: number) => {
  let k = 0;
  while (k + 1 < ETAPES.length && f >= COUPES[k + 1] - AVANCE) k++;
  const vers = (j: number) => ({ x: centre(j).x, y: centre(j).y + 15, r: -0.6 * ETAPES[j].r });
  const b = vers(k);
  if (k === 0) return b;
  const a = vers(k - 1);
  // un ressort nerveux : il dépasse un peu, revient, se pose (environ 24 images)
  const u = spring({ frame: f - (COUPES[k] - AVANCE), fps: FPS, config: { damping: 15, stiffness: 170, mass: 0.75 } });
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, r: a.r + (b.r - a.r) * u };
};

const Ruban: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <div style={{ position: "absolute", left: x - 85, top: y - 24, width: 170, height: 48, background: C.papier, opacity: 0.88,
    border: `1px solid rgba(138, 107, 69, 0.35)`, transform: `rotate(${r}deg)` }} />
);

const Photo: React.FC<{ k: number; debut: number }> = ({ k, debut }) => {
  const e = ETAPES[k], c = centre(k);
  const v = e.v ?? 1;
  // la vidéo est à sa seconde t0 à la coupe ; elle commence à jouer `debut` images plus tôt (pendant le glissé)
  const t = Math.max(0, (e.t0 ?? 0) - (debut / FPS) * v);
  return (
    <div style={{ position: "absolute", left: c.x - L / 2 - 20, top: c.y - H / 2 - 20, width: L + 40, transform: `rotate(${e.r}deg)` }}>
      {/* la phrase, écrite au-dessus de la photo */}
      <div style={{ position: "absolute", left: -60, right: -60, bottom: H + 40 + 46, display: "flex", flexDirection: "column", alignItems: "center",
        fontFamily: TITRE, fontSize: k === 9 ? 74 : 72, lineHeight: 1.12, color: C.encre, textAlign: "center" }}>
        <div><Mots texte={e.texte} /></div>
        {k === 9 && <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 50, color: C.rouge, marginTop: 14, letterSpacing: -0.5 }}>{ADRESSE}</div>}
      </div>
      {/* la photo imprimée : un bord blanc cassé, une ombre nette (pas de flou) */}
      <div style={{ position: "relative", width: L + 40, height: H + 40, background: C.dessin, border: `2px solid rgba(138, 107, 69, 0.45)`,
        boxShadow: `12px 14px 0 rgba(53, 37, 26, 0.16)`, boxSizing: "border-box" }}>
        <div style={{ position: "absolute", left: 18, top: 18, width: L, height: H, overflow: "hidden", background: C.encre }}>
          <OffthreadVideo src={staticFile(e.src)} muted trimBefore={Math.round(t * FPS)} playbackRate={v}
            style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <Ruban x={30} y={14} r={-38} />
        <Ruban x={L + 10} y={14} r={38} />
      </div>
    </div>
  );
};

/** Le sceau d'Aogashima (青ヶ島), tamponné sur la dernière photo. */
const Sceau: React.FC<{ de: number }> = ({ de }) => {
  const f = useCurrentFrame() - de;
  if (f < 0) return null;
  const z = interpolate(f, [0, 5], [1.55, 1], borne), o = interpolate(f, [0, 2], [0, 1], borne);
  const c = centre(9);
  return (
    <div style={{ position: "absolute", left: c.x - L / 2 - 40, top: c.y + H / 2 - 210, width: 200, height: 200, opacity: o,
      transform: `rotate(-7deg) scale(${z.toFixed(4)})`, background: C.rouge, boxShadow: `inset 0 0 0 9px ${C.rouge}, inset 0 0 0 14px ${C.clair}`,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      {["青", "ヶ", "島"].map((m) => <div key={m} style={{ fontFamily: TITRE, color: C.clair, fontSize: 50, lineHeight: 1 }}>{m}</div>)}
    </div>
  );
};

const Page: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camera(f);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "540px 960px",
      transform: `rotate(${cam.r.toFixed(3)}deg) translate(${(540 - cam.x).toFixed(2)}px, ${(960 - cam.y).toFixed(2)}px)` }}>
      <div style={{ position: "absolute", left: -900, top: -1200, width: 2900, height: 1000 + ETAPES.length * PAS + 1400, background: `${GRAIN}, ${C.papier}` }} />
      {ETAPES.map((_, k) => {
        // chaque photo n'est dessinée que près de son passage (de 40 images avant sa coupe à 40 images après la suivante)
        const de = Math.max(0, COUPES[k] - 40), a = Math.min(DUREE, (COUPES[k + 1] ?? DUREE) + 40);
        return (
          <Sequence key={k} from={de} durationInFrames={a - de} layout="none">
            <Photo k={k} debut={COUPES[k] - de} />
          </Sequence>
        );
      })}
      <Sceau de={COUPES[9] + 26} />
    </div>
  );
};

export const AogaCarnet: React.FC<{ bgm: boolean; voix?: boolean }> = ({ bgm, voix = true }) => (
  <AbsoluteFill style={{ background: C.papier, overflow: "hidden" }}>
    <Page />
    <Son bgm={bgm} musique="musique/grande-aventure.wav" debut={DEBUT_MUSIQUE} volume={volumeMusique(COUPES[9], DUREE)}
      effets={[...(SFX ? [[0, "aoga-carnet-sfx.wav", 0.63, DUREE / 60] as [number, string, number, number]] : []), ...(voix ? effetsVoix(departsAvecCoupes(COUPES)) : [])]} />
  </AbsoluteFill>
);
