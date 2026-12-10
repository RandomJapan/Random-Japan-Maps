// Aogashima, style 1 « grand texte » (plan-aogashima-styles.md) : pas de cartouche, la phrase entière en très grandes lettres
// posée sur l'image (le papier clair de la carte, cerné d'encre ; le mot clé en rouge), et deux plans par phrase, coupés sur les
// temps, chacun qui entre d'un petit coup de zoom. Les mêmes coupes de phrase, la même voix et la même musique que la 1re version.
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Son } from "./Commun";
import { C, FPS, TEXTE } from "./theme";
import { ADRESSE, b, CARTE, COUPES, DEBUT_MUSIQUE, departsAvecCoupes, DUREE, effetsVoix, LIEUX, Mots, RECUL, volumeMusique } from "./AogaCommun";

export const DUREE_AOGA_TEXTE = DUREE;
// la piste des bruitages, une fois faite par /real-sfx (public/sfx/aoga-texte-sfx.wav)
const SFX = true;

const sortie = (x: number) => 1 - (1 - x) ** 3;

// un plan : de `de` à `a` (en temps de la musique) ; t0 : sa seconde de départ ; v : sa vitesse ; vers : un point de l'image
// (px) que le zoom amène vers [qx, qy] en grossissant de z0 à z1 (sinon : le petit coup de zoom d'entrée, puis une lente avancée)
type Sous = { de: number; a: number; src: string; t0?: number; v?: number; vers?: { x: number; y: number; qx: number; qy: number; z0: number; z1: number } };
const A = "clips/aogashima";
const PLANS: Sous[] = [
  // « This island is a volcano… » : le zoom satellite du propriétaire, accéléré ; « …with another volcano inside it » : Maruyama
  { de: 0, a: 4, src: `${A}/ge.mp4`, v: 1.55 },
  { de: 4, a: 8, src: `${A}/maruyama.mp4`, v: 0.95 },
  // « And about 160 people live on it » : le village, puis le bord de l'île et ses champs
  { de: 8, a: 11, src: `${A}/village.mp4`, t0: 0.2 },
  { de: 11, a: 14, src: `${A}/cote2.mp4` },
  // « The boat often can't dock there… » : le port, puis la falaise vue d'en haut
  { de: 14, a: 17, src: `${A}/port.mp4`, t0: 0.15 },
  { de: 17, a: 20, src: `${A}/falaise.mp4`, t0: 0.05 },
  // « …so there's a helicopter. 9 seats. » : le village au-dessus de la mer, puis l'héliport (le « H », à gauche) de près
  { de: 20, a: 23, src: `${A}/heliport.mp4` },
  { de: 23, a: 26, src: `${A}/heliport.mp4`, t0: 1.6, vers: { x: 110, y: 1268, qx: 330, qy: 1300, z0: 1.35, z1: 1.85 } },
  // « And it's in Tokyo. » : la paroi du cratère, puis la forêt
  { de: 26, a: 29, src: `${A}/crete.mp4`, t0: 0.4 },
  { de: 29, a: 32, src: `${A}/foret.mp4`, t0: 0.2 },
  // « In 1785, it erupted. Everyone had to flee. » : l'île entière au-dessus de la mer, puis le fond du cratère
  { de: 32, a: 36, src: `${A}/cote.mp4`, v: 0.8 },
  { de: 36, a: 40, src: `${A}/cratere.mp4`, t0: 0.4 },
  // « It took them 50 years to come back. » : les deux plans du coucher de soleil
  { de: 40, a: 44, src: `${A}/couchant.mp4`, t0: 1.45 }, // après le fondu de la vidéo du propriétaire (1,0 → 1,4 s)
  { de: 44, a: 48, src: `${A}/soleil.mp4`, v: 0.86 },
  // la carte : le recul jusqu'à tout le Japon (un seul plan : le mouvement fait le coup) ; puis la balade ; puis la fin
  { de: 48, a: 55, src: CARTE, t0: RECUL },
  { de: 55, a: 62, src: "rushes/ao-dedans.mp4", t0: 0.75, v: 1.2 },
  { de: 62, a: 67, src: "rushes/ao-belv.mp4", t0: 0.6 },
];

const LePlan: React.FC<{ p: Sous }> = ({ p }) => {
  const f = useCurrentFrame(); // depuis le début du plan
  const n = b(p.a) - b(p.de);
  let transform: string;
  if (p.vers) {
    const u = sortie(Math.min(1, f / n));
    const z = p.vers.z0 + (p.vers.z1 - p.vers.z0) * u;
    const qx = p.vers.x + (p.vers.qx - p.vers.x) * u, qy = p.vers.y + (p.vers.qy - p.vers.y) * u;
    // l'image grossie couvre toujours tout le cadre (sans ça, une bande sombre à gauche à la fin du plan)
    const tx = Math.min(0, Math.max(1080 - 1080 * z, qx - z * p.vers.x)), ty = Math.min(0, Math.max(1920 - 1920 * z, qy - z * p.vers.y));
    transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${z.toFixed(5)})`;
  } else {
    // le coup de zoom d'entrée (1,08 → 1 en 10 images), puis une lente avancée (→ 1,035)
    const z = 1 + 0.08 * (1 - sortie(Math.min(1, f / 10))) + 0.035 * Math.min(1, f / n);
    transform = `translate(${(540 - z * 540).toFixed(2)}px, ${(960 - z * 960).toFixed(2)}px) scale(${z.toFixed(5)})`;
  }
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform }}>
      <OffthreadVideo src={staticFile(p.src)} muted trimBefore={Math.round((p.t0 ?? 0) * FPS)} playbackRate={p.v ?? 1}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
  );
};

// le grand texte : le papier clair de la carte, cerné d'encre (le trait passe sous la lettre : paint-order) ; le mot clé en rouge,
// cerné de papier clair pour se lire sur le vert et le bleu des plans
const LETTRES: React.CSSProperties = {
  fontFamily: TEXTE, fontWeight: 800, color: C.clair, WebkitTextStroke: `15px ${C.encre}`, paintOrder: "stroke fill",
  textAlign: "center", letterSpacing: -1.5,
};
const CLE: React.CSSProperties = { color: C.rouge, WebkitTextStroke: `15px ${C.clair}` };

const GrandTexte: React.FC<{ texte: string; taille: number; y: number; de: number; adresse?: boolean }> = ({ texte, taille, y, de, adresse }) => {
  const f = useCurrentFrame() - de;
  // l'entrée : un petit ressort d'échelle (0,86 → 1 en 8 images, un peu au-delà puis en place), sans fondu : entière dès sa 1re image
  const x = Math.min(1, f / 8);
  const z = 0.86 + 0.14 * (1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: y, display: "flex", flexDirection: "column", alignItems: "center",
      transform: `scale(${z.toFixed(4)})`, transformOrigin: "50% 40%" }}>
      <div style={{ ...LETTRES, fontSize: taille, lineHeight: 1.06 }}><Mots texte={texte} cle={CLE} /></div>
      {adresse && <div style={{ ...LETTRES, fontWeight: 700, fontSize: 56, letterSpacing: -0.5, marginTop: 34, WebkitTextStroke: `11px ${C.encre}` }}>{ADRESSE}</div>}
    </div>
  );
};

// [texte, taille, haut (px)] de chaque phrase, puis l'écran de fin : les lignes coupées à la main pour ces tailles (une ligne
// de 14 signes au plus, jamais un mot seul sur la dernière)
const GRANDS: [string, number, number][] = [
  ["This island is\na *volcano*…\nwith *another*\n*volcano*\ninside it.", 112, 400],
  ["And about\n*160 people*\nlive on it.", 124, 560],
  ["The boat often\n*can't dock*\nthere…", 116, 560],
  ["…so there's a\nhelicopter.\n*9 seats.*", 116, 540],
  ["And it's\nin *Tokyo*.", 146, 620],
  ["In 1785,\nit *erupted*.\nEveryone had\nto flee.", 112, 480],
  ["It took them\n*50 years*\nto come back.", 122, 540],
  [`I gathered\n*${LIEUX} places*\nin Japan\non my map.`, 112, 480],
  ["And this one…\nyou can *walk*\n*inside it*.", 116, 540],
  ["It's *free*.\nLink in bio.", 132, 540],
];

export const AogaTexte: React.FC<{ bgm: boolean; voix?: boolean }> = ({ bgm, voix = true }) => {
  const departs = departsAvecCoupes(COUPES);
  return (
    <AbsoluteFill style={{ background: C.encre }}>
      {PLANS.map((p, i) => (
        <Sequence key={i} from={b(p.de)} durationInFrames={b(p.a) - b(p.de)} layout="none">
          <AbsoluteFill style={{ overflow: "hidden" }}><LePlan p={p} /></AbsoluteFill>
        </Sequence>
      ))}
      {GRANDS.map(([t, taille, y], k) => (
        <Sequence key={k} from={COUPES[k]} durationInFrames={(COUPES[k + 1] ?? DUREE + 1) - COUPES[k]} layout="none">
          <GrandTexte texte={t} taille={taille} y={y} de={0} adresse={k === 9} />
        </Sequence>
      ))}
      <Son bgm={bgm} musique="musique/grande-aventure.wav" debut={DEBUT_MUSIQUE} volume={volumeMusique(COUPES[9], DUREE)}
        effets={[...(SFX ? [[0, "aoga-texte-sfx.wav", 0.63, DUREE / 60] as [number, string, number, number]] : []), ...(voix ? effetsVoix(departs) : [])]} />
    </AbsoluteFill>
  );
};
