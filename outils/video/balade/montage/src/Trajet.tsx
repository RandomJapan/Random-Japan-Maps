// L'annonce de la grande mise à jour de la balade 3D (plan-trajet.md, 2026-12-31) : « 17 vrais lieux du Japon, une seule caméra ».
// L'image vient de trajet.py (un seul mouvement, d'une porte à l'autre : public/trajet/fond.mp4) ; ici, seulement les textes et le son.
//  - le panneau : un panneau de gare, toujours le même objet au même endroit ; il dit l'accroche, puis le numéro et le nom de chaque
//    arrêt, et sa ligne aux 17 arrêts se remplit ; il tourne comme un afficheur quand la caméra passe la porte ;
//  - les sous-titres : les mots de la voix, exactement, quand elle les dit (trajet-voix.json, trajet_montage.py) ;
//  - la fin : la vraie fiche d'un lieu (trajet_carte.py fiche), un doigt touche son vrai bouton « Visit in 3D », et le bouton devient la
//    porte par laquelle on revient à Himeji ; le panneau pose la question, la dernière image rejoint la première ;
//  - les couleurs et les polices de la carte ; ni dégradé, ni halo, ni verre, ni texte lettre par lettre.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { loadFont as zen } from "@remotion/google-fonts/ZenAntique";
import { loadFont as noto } from "@remotion/google-fonts/NotoSans";
import { Bande, Son } from "./Son";
import { expoSortie, FPS, rebond, s } from "./theme";
import FICHE from "./trajet-fiche.json";
import VOIX from "./trajet-voix.json";

const TITRE = `${zen("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily}, serif`;
const TEXTE = `${noto("normal", { weights: ["700", "800"], subsets: ["latin", "latin-ext"] }).fontFamily}, sans-serif`;
export const C = { papier: "#efe4c8", clair: "#f6eedb", trait: "#8a6b45", encre: "#35251a", rouge: "#a8321f", sarcelle: "#1d5652" };

export const B = 60 / 132; // un temps de « Grande aventure »
const RETARD = 0.07; // (trajet_plans.py : on passe la porte un peu après le temps)
const b = (k: number) => k * B + RETARD;
export const LONGUEUR = s(80 * B);

// [le temps d'arrivée, le numéro, le nom]
const ARRETS: [number, number, string][] = [
  [2.83, 1, "Himeji Castle"], [b(8), 2, "Itsukushima"], [b(10), 3, "Motonosumi Shrine"], [b(12), 4, "Takachiho Gorge"], [b(14), 5, "Beppu"],
  [b(16), 6, "Aogashima"], [b(18), 7, "Gokayama"], [b(20), 8, "Thirty Buddhas"], [b(21.5), 9, "Tsubosaka Temple"], [b(23), 10, "Udo Shrine"],
  [b(25), 11, "Yakushima"], [b(28), 12, "Tottori Dunes"], [b(30), 13, "Iiyama Snow Festival"], [b(32), 14, "Golden Pavilion"],
  [b(40), 15, "Dōgo Onsen"], [b(44), 16, "Isaniwa Shrine"], [b(48), 17, "Nagoro"],
];
const FIN_PANNEAU = b(52);
const NOUVEAUX = 15; // les trois derniers portent le tampon NEW
const ROULE = 9; // (images) l'afficheur tourne

/** Un mot qui en remplace un autre en roulant vers le haut, comme un afficheur de gare. */
const Rouleau: React.FC<{ u: number; avant: React.ReactNode; apres: React.ReactNode; h: number }> = ({ u, avant, apres, h }) => (
  <div style={{ position: "relative", height: h, overflow: "hidden", flex: 1 }}>
    {u < 1 ? <div style={{ position: "absolute", inset: 0, transform: `translateY(${-u * h}px)` }}>{avant}</div> : null}
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - u) * h}px)` }}>{apres}</div>
  </div>
);

const H_LIGNE = 104;
const milieu: React.CSSProperties = { height: H_LIGNE, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap" };
const Accroche: React.FC<{ t: string; taille: number }> = ({ t, taille }) => (
  <div style={{ ...milieu, fontFamily: TITRE, fontSize: taille, color: C.encre }}>{t}</div>
);
const Arret: React.FC<{ n: number; nom: string }> = ({ n, nom }) => (
  <div style={{ ...milieu, justifyContent: "flex-start", gap: 28, paddingLeft: 26 }}>
    <div style={{ width: 104, height: 84, background: C.rouge, color: C.clair, fontFamily: TITRE, fontSize: 68, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 6, boxSizing: "border-box" }}>{n}</div>
    <div style={{ fontFamily: TITRE, fontSize: nom.length > 17 ? 58 : 68, color: C.encre, paddingBottom: 6 }}>{nom}</div>
  </div>
);

const Cadre: React.FC<{ haut: React.ReactNode; plein: number; n: number; children?: React.ReactNode }> = ({ haut, plein, n, children }) => {
  const pas = 800 / 16;
  return (
    <div style={{ position: "absolute", left: 80, top: 196, width: 920, height: 176, background: C.papier, border: `4px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box", boxShadow: `inset 0 0 0 7px ${C.clair}, inset 0 0 0 9px ${C.trait}` }}>
      <div style={{ position: "absolute", left: 12, right: 12, top: 14, display: "flex" }}>{haut}</div>
      <svg width={912} height={34} style={{ position: "absolute", left: 0, top: 122 }}>
        <line x1={56} y1={17} x2={56 + 16 * pas} y2={17} stroke={C.trait} strokeWidth={4} />
        {plein > 0 ? <line x1={56} y1={17} x2={56 + plein * pas} y2={17} stroke={C.rouge} strokeWidth={8} /> : null}
        {Array.from({ length: 17 }, (_, k) => {
          const passe = plein >= 0 && k <= plein + 0.02;
          return <circle key={k} cx={56 + k * pas} cy={17} r={k + 1 === n ? 13 : 8} fill={passe ? C.rouge : C.clair} stroke={passe ? C.rouge : C.trait} strokeWidth={4} />;
        })}
      </svg>
      {children}
    </div>
  );
};

const Panneau: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  if (t >= FIN_PANNEAU) return null;
  const contenus: [number, React.ReactNode, number][] = [
    [-1, <Accroche t="17 real places in Japan" taille={74} />, 0], [2.04, <Accroche t="One ride." taille={88} />, 0],
    ...ARRETS.map(([a, n, nom]) => [a, <Arret n={n} nom={nom} />, n] as [number, React.ReactNode, number]),
  ];
  let i = 0;
  while (i + 1 < contenus.length && f >= s(contenus[i + 1][0])) i++;
  const [depuis, apres, n] = contenus[i], u = i ? expoSortie((f - s(depuis) + 1) / ROULE) : 1;
  // la ligne : elle avance d'un arrêt en même temps que l'afficheur
  const plein = n ? n - 1 + (n > 1 ? Math.min(1, u) - 1 : 0) : -1;
  const neuf = n >= NOUVEAUX ? rebond(f, s(ARRETS[NOUVEAUX - 1][0]) + 6, 520, 26) : 0;
  return (
    <Cadre plein={plein} n={n} haut={<Rouleau u={u} h={H_LIGNE} avant={i ? contenus[i - 1][1] : null} apres={apres} />}>
      {neuf > 0 ? (
        <div style={{ position: "absolute", right: 30, top: 22, padding: "2px 20px 6px", border: `6px solid ${C.rouge}`, background: C.papier, color: C.rouge, fontFamily: TEXTE, fontWeight: 800, fontSize: 52, lineHeight: 1.1, letterSpacing: 2, transform: `rotate(-6deg) scale(${1.7 - 0.7 * neuf})`, transformOrigin: "50% 50%" }}>NEW</div>
      ) : null}
    </Cadre>
  );
};

// ---- la fin
const TOUCHE = b(73.5), QUESTION = b(74.15);
/** La fiche d'un lieu et ses moments (s) : elle monte, on s'approche de son bouton, le doigt arrive, il touche. */
export type Fin = { image: string; plan: typeof FICHE; arrive: number; zoom: number; pose: number; doigt: number; touche: number };
const FIN: Fin = { image: "ui/tj-fiche.png", plan: FICHE, arrive: b(71), zoom: b(71.6), pose: b(73), doigt: b(72.55), touche: TOUCHE };
const borne = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const K = 2; // (la page de la carte : 540 × 960 px, à l'écran 1080 × 1920)

/** Un doigt dessiné à plat, aux couleurs de la carte ; sa pointe est en (0, 0). */
const Doigt: React.FC = () => (
  <svg width={420} height={760} viewBox="-150 -10 420 760" style={{ position: "absolute", left: -150, top: -10, overflow: "visible" }}>
    <g stroke={C.encre} strokeWidth={11} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-26 520 H176 V760 H-26 Z" fill={C.sarcelle} />
      <path d="M-38 470 H188 V536 H-38 Z" fill={C.papier} />
      <path d="M-44 44 C-44 -14 44 -14 44 44 V232 C52 206 104 206 108 240 C120 220 160 226 162 258 C176 246 204 254 204 286 V382 C204 440 186 452 178 474 H-28 C-38 436 -72 402 -98 350 C-116 312 -84 286 -44 330 Z" fill={C.clair} />
      <path d="M44 232 V306 M108 244 V310 M162 262 V314" fill="none" />
      <path d="M-22 40 C-22 8 22 8 22 40 V58 C22 70 -22 70 -22 58 Z" fill={C.papier} strokeWidth={6} />
    </g>
  </svg>
);

export const Fiche: React.FC<{ q?: Fin }> = ({ q = FIN }) => {
  const f = useCurrentFrame(), t = f / FPS, FICHE = q.plan, TOUCHE = q.touche, PORTE = TOUCHE + 0.07;
  if (f < s(q.arrive) || t > PORTE + 0.4) return null;
  const [bx, by, bl, bh] = FICHE.bouton as number[], [il, ih] = FICHE.image as number[];
  const monte = expoSortie((f - s(q.arrive) + 1) / 16);
  // de sa place dans la page jusqu'au bouton en grand, au milieu
  const z = interpolate(t, [q.zoom, q.pose], [0, 1], { ...borne, easing: Easing.inOut(Easing.cubic) });
  const w = interpolate(t, [PORTE, PORTE + 0.3], [0, 1], { ...borne, easing: Easing.in(Easing.quad) });
  const appui = interpolate(t, [TOUCHE - 0.05, TOUCHE, PORTE], [0, 1, 1], borne);
  const e = Math.exp(Math.log(2.5) * z + Math.log(1.7) * w);
  const cx = 540 + (bx + bl / 2 - 270) * K * (1 - z), cy = 930 + (((FICHE.page.bouton as number[])[1] + bh / 2) * K - 930) * (1 - z);
  const X = cx - (bx + bl / 2) * K * e, Y = cy - (by + bh / 2) * K * e + (1 - monte) * 1300;
  // le bouton : une fenêtre qui s'ouvre jusqu'aux bords de l'écran
  const g = t >= PORTE, l = bl * K * e, h = bh * K * e, u = interpolate(t, [PORTE, PORTE + 0.3], [0, 1], { ...borne, easing: Easing.inOut(Easing.cubic) });
  const F = { x: (540 - l / 2) * (1 - u) - 20 * u, y: (930 - h / 2) * (1 - u) - 20 * u, l: l * (1 - u) + 1120 * u, h: h * (1 - u) + 1960 * u };
  return (
    <AbsoluteFill>
      <AbsoluteFill style={g ? { clipPath: `path(evenodd, "M0 0H1080V1920H0Z M${F.x} ${F.y}h${F.l}v${F.h}h${-F.l}Z")` } : undefined}>
        <Img src={staticFile(q.image)} style={{ position: "absolute", left: X, top: Y, width: il * K * e, height: ih * K * e }} />
        {appui > 0 && !g ? <div style={{ position: "absolute", left: 540 - l / 2, top: 930 - h / 2, width: l, height: h, boxSizing: "border-box", border: `${4 + 8 * appui}px solid ${C.rouge}` }} /> : null}
      </AbsoluteFill>
      {g && u < 1 ? <div style={{ position: "absolute", left: F.x, top: F.y, width: F.l, height: F.h, boxSizing: "border-box", border: `12px solid ${C.rouge}` }} /> : null}
    </AbsoluteFill>
  );
};

export const Main: React.FC<{ q?: Fin }> = ({ q = FIN }) => {
  const f = useCurrentFrame(), t = f / FPS, DOIGT = q.doigt, TOUCHE = q.touche, PORTE = TOUCHE + 0.07;
  if (t < DOIGT || t > PORTE + 0.35) return null;
  const vient = expoSortie((f - s(DOIGT) + 1) / 20), part = interpolate(t, [PORTE + 0.04, PORTE + 0.32], [0, 1], { ...borne, easing: Easing.in(Easing.quad) });
  const appui = interpolate(t, [TOUCHE - 0.1, TOUCHE, PORTE + 0.02], [0, 1, 0], borne);
  const loin = 1 - vient + part;
  return (
    <div style={{ position: "absolute", left: 600 + loin * 620, top: 968 + loin * 1000, transform: `rotate(-24deg) scale(${1.06 - 0.08 * appui})`, transformOrigin: "0 0" }}><Doigt /></div>
  );
};

/** Le même panneau de gare qu'au début, sa ligne pleine : il pose la question. */
const Question: React.FC = () => {
  const f = useCurrentFrame();
  if (f < s(QUESTION)) return null;
  const v = rebond(f, s(QUESTION) - 1, 420, 34), w = rebond(f, s(b(75)) - 1, 420, 34);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: (1 - v) * -420 }}>
        <Cadre haut={<div style={{ flex: 1 }}><Accroche t="Where would you go first?" taille={66} /></div>} plein={16} n={0} />
      </div>
      {f >= s(b(75)) ? (
        <div style={{ position: "absolute", left: 270, top: 1070, width: 540, height: 124, transform: `scale(${1.25 - 0.25 * w})`, background: C.rouge, color: C.clair, border: `4px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box", boxShadow: `inset 0 0 0 6px ${C.rouge}, inset 0 0 0 8px ${C.clair}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: TEXTE, fontWeight: 800, fontSize: 56, paddingBottom: 4 }}>Free, link in bio</div>
      ) : null}
    </>
  );
};

type Ligne = { nom: string; debut: number; fin: number; texte: string; sorte?: string };
/** Les mots de la voix, d'un coup, tant qu'elle les dit (et un petit temps après, si rien ne les remplace). */
const SousTitres: React.FC = () => {
  const f = useCurrentFrame(), L = VOIX.lignes as Ligne[];
  const i = L.findIndex((l, k) => l.sorte !== "panneau" && f >= s(l.debut) && f < Math.min(s(l.fin + (l.sorte === "saison" ? 0.6 : 0.28)), L[k + 1] ? s(L[k + 1].debut) : 1e9));
  if (i < 0) return null;
  const l = L[i], saison = l.sorte === "saison", e = 0.94 + 0.06 * Math.min(1, rebond(f, s(l.debut) - 1, 700, 40));
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: saison ? 1010 : l.debut > FIN_PANNEAU ? 290 : 1000, // (le panneau parti, les mots prennent sa place : le sujet reste visible)
      textAlign: "center", transform: `scale(${e})`, transformOrigin: "50% 50%" }}>
      {l.texte.split("\n").map((x, k) => (
        <div key={k} style={{ fontFamily: saison ? TITRE : TEXTE, fontWeight: saison ? 400 : 800, fontSize: saison ? 150 : 72, lineHeight: 1.2, color: C.clair, WebkitTextStroke: `${saison ? 20 : 16}px ${C.encre}`, paintOrder: "stroke fill", strokeLinejoin: "round" } as React.CSSProperties}>{x}</div>
      ))}
    </div>
  );
};

export type Props = { bgm: boolean; voix?: boolean; fond?: boolean; sfx?: boolean };
export const Trajet: React.FC<Props> = ({ bgm, voix = true, fond = true, sfx = true }) => {
  const L = VOIX.lignes as Ligne[];
  const bande: Bande = {
    musique: { fichier: "aventure-trajet.wav", debut: 0, volume: 0.62 },
    voix: voix ? L.map((l) => [l.nom, l.debut]) : [],
    sfx: sfx ? [[0, "sfx/trajet-sfx.wav", 2, LONGUEUR / FPS]] : [],
    durees: Object.fromEntries(L.map((l) => [l.nom, l.fin - l.debut])),
  };
  return (
    <AbsoluteFill>
      {fond ? <OffthreadVideo src={staticFile("trajet/fond.mp4")} muted /> : null}
      <Panneau />
      <Fiche />
      <Main />
      <Question />
      <SousTitres />
      <Son bande={bande} bgm={bgm} />
    </AbsoluteFill>
  );
};

/** La miniature : le château qui surgit, et l'accroche en grand sur le panneau. */
export const TrajetMiniature: React.FC = () => (
  <AbsoluteFill>
    <Img src={staticFile("miniature.jpg")} style={{ width: 1080, height: 1920, transform: "scale(1.1)", transformOrigin: "50% 0" }} />
    <div style={{ position: "absolute", left: 80, top: 215, width: 920, height: 350, background: C.papier, border: `6px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box", boxShadow: `inset 0 0 0 10px ${C.clair}, inset 0 0 0 13px ${C.trait}`, textAlign: "center", fontFamily: TITRE, color: C.encre, fontSize: 122, lineHeight: 1.08, paddingTop: 22 }}>
      17 real places<br />in Japan
    </div>
    <div style={{ position: "absolute", left: 350, top: 530, width: 380, height: 112, background: C.rouge, border: `6px solid ${C.encre}`, boxSizing: "border-box", color: C.clair, fontFamily: TITRE, fontSize: 74, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 8 }}>One ride.</div>
  </AbsoluteFill>
);
