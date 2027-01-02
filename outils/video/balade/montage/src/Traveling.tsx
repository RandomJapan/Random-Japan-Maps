// Les trois vidéos en travelling du 2026-12-31 (plan-travelings.md) : l'image vient de trajet.py, montée par traveling_montage.py ; ici, un
// objet de papier par vidéo, et le son. Aux couleurs de la carte ; ni dégradé, ni halo, ni verre, ni texte lettre par lettre.
//  - Annee : un calendrier à feuilles (日めくり). À chaque mois, la feuille d'avant s'arrache et part avec le mouvement de la caméra ;
//  - Renard : une bande de douze cases ; chaque lieu où Kon atterrit y laisse une empreinte. Aucun nom de lieu : c'est un jeu ;
//  - Train : le panneau à rouleau du wagon (方向幕), qui tourne pendant les tunnels.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { loadFont as zen } from "@remotion/google-fonts/ZenAntique";
import { loadFont as noto } from "@remotion/google-fonts/NotoSans";
import JEU_A from "./annee-jeu.json";
import VOIX_A from "./annee-voix.json";
import JEU_R from "./renard-jeu.json";
import VOIX_R from "./renard-voix.json";
import JEU_T from "./train-jeu.json";
import VOIX_T from "./train-voix.json";
import { Bande, Son } from "./Son";
import { expoSortie, FPS, JAPONAIS, rebond, s } from "./theme";
import { C } from "./Trajet";

const TITRE = `${zen("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily}, serif`;
const TEXTE = `${noto("normal", { weights: ["600"], subsets: ["latin", "latin-ext"] }).fontFamily}, sans-serif`;
export type Props = { bgm: boolean; fond?: boolean };
type Voix = { lignes: { nom: string; debut: number; fin: number; v?: number }[] };
type Jeu = [number, string, number, number?][];
const bande = (v: Voix, jeu: Jeu, musique: string, code: string, duree: number): Bande => ({
  musique: { fichier: musique, debut: 0, volume: 0.62 }, baisse: 0.62, voix: v.lignes.map((l) => [l.nom, l.debut, l.v ?? 1]),
  sfx: [[0, `sfx/${code}-sfx.wav`, 2, duree], ...jeu], durees: Object.fromEntries(v.lignes.map((l) => [l.nom, l.fin - l.debut])),
});
const milieu: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center" };
/** L'image i d'une liste [instant (s), …] à l'image f, et depuis combien d'images. */
const ou = <T extends [number, ...unknown[]]>(L: T[], f: number) => { let i = 0; while (i + 1 < L.length && f >= s(L[i + 1][0])) i++; return [i, f - s(L[i][0])] as const; };

// ================================================================ When to visit Japan
const MA = 2.25;
export const LONGUEUR_ANNEE = s(15 * MA);
type Feuille = { haut: string; ja: string; gros: string[]; petit?: string; taille?: number; rouge?: boolean };
const mois = (haut: string, n: number, gros: string, petit: string): Feuille => ({ haut, ja: `${n}月`, gros: [gros], petit });
const FEUILLES: Feuille[] = [
  { haut: "2027", ja: "月ごとに", gros: ["When to visit", "Japan"], taille: 98 },
  mois("January", 1, "First sunrise", "Udo Shrine"), mois("February", 2, "Snow festival", "Iiyama"), mois("March", 3, "Hot spring festival", "Dōgo Onsen"),
  mois("April", 4, "Cherry blossoms", "Himeji Castle"), mois("May", 5, "Rowing boats", "Takachiho Gorge"), mois("June", 6, "Mossy forest", "Yakushima"),
  mois("July", 7, "Lights on the sea", "Motonosumi Shrine"), mois("August", 8, "Umbrella dance", "Tottori"), mois("September", 9, "Kokiriko dance", "Gokayama"),
  mois("October", 10, "Scarecrow festival", "Nagoro"), mois("November", 11, "Red maples", "Golden Pavilion"), mois("December", 12, "Christmas fireworks", "Beppu"),
  { haut: "2027", ja: "何月?", gros: ["Which month", "is yours?"], taille: 100 },
  { haut: "Free 3D game", ja: "散歩", gros: ["Link in bio"], petit: "Walk through all 12", taille: 118, rouge: true },
];
const LA = 700, HA = 392, BANDEAU = 112;
const Page: React.FC<{ p: Feuille }> = ({ p }) => (
  <div style={{ position: "absolute", inset: 0, background: C.clair, border: `5px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box", overflow: "hidden" }}>
    <div style={{ height: BANDEAU, background: C.rouge, color: C.clair, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 34px 6px", boxSizing: "border-box" }}>
      <span style={{ fontFamily: TITRE, fontSize: 78 }}>{p.haut}</span><span style={{ fontFamily: JAPONAIS, fontWeight: 700, fontSize: 52 }}>{p.ja}</span>
    </div>
    <div style={{ height: HA - BANDEAU - 10, ...milieu, flexDirection: "column", color: C.encre, paddingBottom: 8, boxSizing: "border-box" }}>
      <div style={{ fontFamily: TITRE, fontSize: p.taille ?? (p.gros[0].length > 18 ? 64 : p.gros[0].length > 15 ? 72 : p.gros[0].length > 13 ? 80 : 88), lineHeight: 1.1, textAlign: "center", color: p.rouge ? C.rouge : C.encre, whiteSpace: "nowrap" }}>{p.gros.map((x) => <div key={x}>{x}</div>)}</div>
      {p.petit ? <div style={{ fontFamily: TEXTE, fontWeight: 600, fontSize: 48, lineHeight: 1.2, marginTop: 16, color: C.sarcelle }}>{p.petit}</div> : null}
    </div>
  </div>
);
const Calendrier: React.FC<{ fixe?: number }> = ({ fixe }) => {
  const f0 = useCurrentFrame(), f = fixe ?? f0, i = Math.min(FEUILLES.length - 1, Math.floor(f / s(MA))), n = f - i * s(MA);
  // la feuille arrachée : un coin se décolle, elle part vers la droite (le monde y va aussi) en tournant, puis elle tombe
  const u = n / 17, x = 1150 * Math.pow(u, 1.7), y = -70 * u + 620 * u * u * u, r = 6 * u + 30 * u * u;
  const secousse = i ? 5 * Math.exp(-n / 5) * Math.cos(n * 0.9) : 0;
  return (
    <div style={{ position: "absolute", left: (1080 - LA) / 2, top: 172, width: LA, height: HA, transform: `translateY(${secousse}px)` }}>
      {[14, 7].map((d) => <div key={d} style={{ position: "absolute", left: 4, right: 4, top: 20 + d, height: HA - 20, background: C.papier, border: `4px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box" }} />)}
      <Page p={FEUILLES[i]} />
      {i && u < 1 ? <div style={{ position: "absolute", inset: 0, transform: `translate(${x}px, ${y}px) rotate(${r}deg) skewY(${-7 * Math.sin(Math.PI * Math.min(1, u * 1.2))}deg)`, transformOrigin: "0 0" }}><Page p={FEUILLES[i - 1]} /></div> : null}
      <div style={{ position: "absolute", left: -10, right: -10, top: -20, height: 30, background: C.sarcelle, border: `5px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box" }} />
    </div>
  );
};
export const Annee: React.FC<Props> = ({ bgm, fond = true }) => (
  <AbsoluteFill>
    {fond ? <OffthreadVideo src={staticFile("annee/fond.mp4")} muted /> : null}
    <Calendrier />
    <Son bande={bande(VOIX_A, JEU_A as unknown as Jeu, "ancien-valse.wav", "annee", LONGUEUR_ANNEE / FPS)} bgm={bgm} />
  </AbsoluteFill>
);
export const AnneeMiniature: React.FC = () => <AbsoluteFill><Img src={staticFile("miniature.jpg")} style={{ width: 1080, height: 1920 }} /><Calendrier fixe={0} /></AbsoluteFill>;

// ================================================================ Where is this fox running?
const MR = 1.5;
export const LONGUEUR_RENARD = s(20 * MR);
/** L'empreinte d'un renard : quatre doigts, leurs griffes, un coussinet en triangle arrondi. */
const Patte: React.FC<{ taille: number }> = ({ taille }) => (
  <svg width={taille} height={taille} viewBox="0 0 100 100"><g fill={C.rouge}>
    <path d="M50 52 C62 52 74 72 72 82 C70 92 58 88 50 88 C42 88 30 92 28 82 C26 72 38 52 50 52 Z" />
    <ellipse cx="37" cy="32" rx="9" ry="15" transform="rotate(-8 37 32)" /><ellipse cx="63" cy="32" rx="9" ry="15" transform="rotate(8 63 32)" />
    <ellipse cx="17" cy="51" rx="8" ry="13" transform="rotate(-26 17 51)" /><ellipse cx="83" cy="51" rx="8" ry="13" transform="rotate(26 83 51)" />
    <path d="M34 14 L37 4 L40 14 Z M60 14 L63 4 L66 14 Z M8 36 L6 27 L14 34 Z M92 36 L94 27 L86 34 Z" />
  </g></svg>
);
const Empreintes: React.FC<{ toutes?: number }> = ({ toutes }) => {
  const f = useCurrentFrame(), l = 940 / 12;
  return (
    <div style={{ position: "absolute", left: 70, top: 176, width: 940, height: 92, background: C.papier, border: `5px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box", display: "flex" }}>
      {Array.from({ length: 12 }, (_, k) => {
        const n = f - s(k * MR) - (k ? 7 : -99), w = toutes ? (k < toutes ? 1 : 0) : n < 0 ? 0 : Math.min(1.04, rebond(n, -1, 620, 36));
        return (
          <div key={k} style={{ flex: 1, height: "100%", ...milieu, borderLeft: k ? `3px solid ${C.trait}` : "none", boxSizing: "border-box" }}>
            {w > 0 ? <div style={{ ...milieu, transform: `rotate(${k % 2 ? 9 : -9}deg) scale(${1.9 - 0.9 * w})` }}><Patte taille={Math.min(66, l - 12)} /></div>
              : <span style={{ fontFamily: TITRE, fontSize: 40, color: C.trait, paddingBottom: 4 }}>{k + 1}</span>}
          </div>
        );
      })}
    </div>
  );
};
// [quand, jusqu'à quand, le texte, sa taille]
const MOTS: [number, number, string, number][] = [
  [0, 1.5, "Where is this\nfox running?", 94], [1.5, 4.7, "Every jump, a new place", 74], [4.7, 6.1, "They are all real", 84], [9, 10.5, "Do you know this one?", 78], [12, 13.5, "And this one?", 88],
  [16.6, 18.5, "He's almost home", 84], [21.1, 22.16, "Motonosumi Shrine", 84], [22.16, 25.05, "Built because a white fox\nasked for it in a dream", 72], [25.05, 28.6, "12 places. How many\ndid you recognize?", 80], [28.6, 99, "Link in bio", 104],
];
const Mots: React.FC<{ fixe?: boolean }> = ({ fixe }) => {
  const f0 = useCurrentFrame(), f = fixe ? 0 : f0, [i, n] = ou(MOTS, f), [, z, texte, taille] = MOTS[i], reste = s(z) - f, deux = texte.includes("\n");
  if (reste <= 0) return null;
  const suite = MOTS[i + 1]?.[0] === z, vient = i ? expoSortie((n + 1) / 8) : 1, part = suite ? 1 : Math.min(1, reste / 6), avant = i && MOTS[i - 1][1] === MOTS[i][0] ? (MOTS[i - 1][2].includes("\n") ? 226 : 128) : 0;
  const h = (avant + ((deux ? 226 : 128) - avant) * vient) * part;
  return (
    <div style={{ position: "absolute", left: 70, top: 282, width: 940, height: h, background: i === MOTS.length - 1 ? C.rouge : C.clair, border: `5px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box", ...milieu, overflow: "hidden" }}>
      <div style={{ fontFamily: TITRE, fontSize: taille, lineHeight: 1.04, color: i === MOTS.length - 1 ? C.clair : C.encre, textAlign: "center", whiteSpace: "pre", paddingBottom: 8 }}>{texte}</div>
    </div>
  );
};
export const Renard: React.FC<Props> = ({ bgm, fond = true }) => (
  <AbsoluteFill>
    {fond ? <OffthreadVideo src={staticFile("renard/fond.mp4")} muted /> : null}
    <Empreintes /><Mots />
    <Son bande={bande(VOIX_R, JEU_R as unknown as Jeu, "jpop-renard.wav", "renard", LONGUEUR_RENARD / FPS)} bgm={bgm} />
  </AbsoluteFill>
);
export const RenardMiniature: React.FC = () => <AbsoluteFill><Img src={staticFile("miniature.jpg")} style={{ width: 1080, height: 1920 }} /><Empreintes toutes={1} /><Mots fixe /></AbsoluteFill>;

// ================================================================ One night train across Japan
const MT = 2.4;
export const LONGUEUR_TRAIN = s(13 * MT);
const arret = (k: number, ja: string, en: string): [number, string, string] => [k * MT - 0.12, ja, en];
const PANNEAU: [number, string, string][] = [
  [0, "", "One night train\nacross Japan"], [3.08, "次は", "Next: Gokayama"], arret(2, "五箇山", "Gokayama"), arret(3, "金閣寺", "Golden Pavilion"), arret(4, "姫路城", "Himeji Castle"), arret(5, "鳥取砂丘", "Tottori Dunes"),
  arret(6, "厳島", "Itsukushima"), arret(7, "道後温泉", "Dōgo Onsen"), arret(8, "別府", "Beppu"), arret(9, "鵜戸神宮", "Udo Shrine"), [24.0, "", "This train doesn't exist"], [25.7, "", "But every stop is real"], [27.46, "", "Walk through them, free"], [29.32, "", "Where would you get off?"],
];
const GRAND_T = 250, PETIT_T = 136;
const Rang: React.FC<{ q: (typeof PANNEAU)[number]; h: number }> = ({ q: [, ja, en], h }) => (
  <div style={{ height: h, display: "flex", alignItems: "center", justifyContent: ja ? "flex-start" : "center", color: C.clair }}>
    {ja ? <div style={{ width: 268, height: "100%", ...milieu, background: C.clair, color: C.encre, fontFamily: JAPONAIS, fontWeight: 700, fontSize: ja.length > 3 ? 56 : 68, flex: "none" }}>{ja}</div> : null}
    <div style={{ flex: 1, textAlign: "center", fontFamily: TITRE, fontSize: en.includes("\n") ? 98 : ja ? 76 : en.length > 23 ? 69 : en.length > 22 ? 74 : 80, lineHeight: 1.08, whiteSpace: "pre", paddingBottom: 8 }}>{en}</div>
  </div>
);
const Rouleau: React.FC<{ fixe?: boolean }> = ({ fixe }) => {
  const f0 = useCurrentFrame(), f = fixe ? 0 : f0, [i, n] = ou(PANNEAU, f), u = i ? expoSortie((n + 1) / 11) : 1, h = i === 0 ? GRAND_T : i === 1 ? PETIT_T + (GRAND_T - PETIT_T) * (1 - u) : PETIT_T, d = h - 10;
  return (
    <div style={{ position: "absolute", left: 80, top: 174, width: 920, height: h, background: C.encre, border: `5px solid ${C.trait}`, borderRadius: 2, boxSizing: "border-box", overflow: "hidden" }}>
      {u < 1 ? <div style={{ position: "absolute", left: 0, right: 0, top: -u * d }}><Rang q={PANNEAU[i - 1]} h={d} /></div> : null}
      <div style={{ position: "absolute", left: 0, right: 0, top: (1 - u) * d }}><Rang q={PANNEAU[i]} h={d} /></div>
    </div>
  );
};
const LienTrain: React.FC = () => {
  const f = useCurrentFrame(), a = s(29.55);
  if (f < a) return null;
  return <div style={{ position: "absolute", left: 330, top: 322, width: 420, height: 104, transform: `scale(${1.3 - 0.3 * Math.min(1.02, rebond(f, a - 1, 520, 34))})`, background: C.rouge, color: C.clair, border: `5px solid ${C.encre}`, borderRadius: 2, boxSizing: "border-box", fontFamily: TITRE, fontSize: 62, ...milieu, paddingBottom: 8 }}>Link in bio</div>;
};
export const Train: React.FC<Props> = ({ bgm, fond = true }) => (
  <AbsoluteFill>
    {fond ? <OffthreadVideo src={staticFile("train/fond.mp4")} muted /> : null}
    <Rouleau /><LienTrain />
    <Son bande={bande(VOIX_T, JEU_T as unknown as Jeu, "city-pop-train.wav", "train", LONGUEUR_TRAIN / FPS)} bgm={bgm} />
  </AbsoluteFill>
);
export const TrainMiniature: React.FC = () => <AbsoluteFill><Img src={staticFile("miniature.jpg")} style={{ width: 1080, height: 1920 }} /><Rouleau fixe /></AbsoluteFill>;
