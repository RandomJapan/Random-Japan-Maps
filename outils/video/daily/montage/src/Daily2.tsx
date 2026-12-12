// « Japan Daily », version 2 (2026-12-12, le propriétaire : « Refais une série de 5 vidéos Japan Daily et tu peux remettre des
// émojis dans les vidéos mais de temps en temps sans trop en abuser quand tu penses que c'est utile et intéressant »).
// La même énigme que la version 1 (Daily.tsx, jours 1 à 5), refaite aux règles de montage du 2026-12-02 : les cartouches de la
// carte (le papier, le double filet, Zen Antique, le mot en rouge ; Noto Sans pour le petit texte), ses couleurs seulement, une
// chose à la fois, pas de dégradé ni de lueur, pas de texte en blanc pur. Deux émojis seulement, là où ils servent : 👇 vers les
// commentaires, 📍 devant la préfecture.
// La musique : « J-pop énergique », version courte (videos/musique/jpop-hiver.wav, 160 BPM : un temps = 22,5 images, une mesure =
// 90 images = 1,5 s), prise à 0 : l'énigme sur l'intro, l'indice et « comment » sur la montée (son arrêt et son roulement de caisse
// claire juste avant 9 s), la réponse sur le refrain (9 s), la fin sur l'accord final (21 s).
//   0 → 3 s     l'énigme : le plan du propriétaire, « Where in Japan is this? », le sceau rouge 3 → 2 → 1 (temps 0, 3, 6)
//   3 → 6 s     l'indice : la vraie carte, la région en rouge (la prise day-N, 0 → 3 s)
//   6 → 9 s     « Comment your guess 👇 » sur l'énigme figée
//   9 → 12 s    la plongée sur le lieu (la prise, 3 → 6 s) ; le nom et 📍 la préfecture à 10,5 s
//   12 → 15 s   le plus beau plan du propriétaire, le nom reste
//   15 → 22 s   la fin : la carte recule jusqu'à tout le Japon et ses épingles (la prise, 6,4 s →) ; « Today's mystery place is on
//               my map », puis « It's free · link in bio » et l'adresse ; le sceau 日 tombe sur l'accord final (21 s)
import React from "react";
import { AbsoluteFill, Audio, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { loadFont as zen } from "@remotion/google-fonts/ZenAntique";
import { loadFont as noto } from "@remotion/google-fonts/NotoSans";
import { C, EMOJI, entre, expoSortie, FPS, rebond } from "./theme";
import EPISODES from "./episodes.json";

const TITRE = `${zen("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily}, ${EMOJI}, serif`;
const TEXTE = `${noto("normal", { weights: ["600", "700"], subsets: ["latin", "latin-ext"] }).fontFamily}, ${EMOJI}, sans-serif`;
const K = { ...C, trait: "#8a6b45", encre2: "#5b432d" }; // site/style.css :root

/** L'image du temps n (160 BPM, 60 images/s). */
const b = (n: number) => Math.round(n * 22.5);
export const DUREE2 = 1320; // 22 s
const T = { indice: b(8), gel: b(16), plongee: b(24), nom: b(28), beau: b(32), fin: b(40), fin2: b(48), sceau: b(56) };
const PRISE_REPONSE = 3.0; // s : la plongée commence là dans la prise
const PRISE_FIN = 6.4; // s : l'écran de fin reprend la prise là (le recul commence à 6,6 s)
const DECOMPTE = [0, b(3), b(6)]; // 3, 2, 1 : sur le rythme 3-3-2 du piano

type Episode = { jour: number; lieu: string; affiche: string; prefecture: string; region: string; vitesseBeau: number; vitesseEnigme?: number; yDevine?: number };

// ---------------------------------------------------------------- le cartouche
/** Une ligne en Zen Antique ; le mot entre * en rouge. */
const Ligne: React.FC<{ l: string; taille: number }> = ({ l, taille }) => (
  <div style={{ fontFamily: TITRE, color: K.encre, fontSize: taille, lineHeight: 1.14, whiteSpace: "nowrap" }}>
    {l.split("*").map((m, i) => <span key={i} style={i % 2 ? { color: K.rouge } : undefined}>{m}</span>)}
  </div>
);

/** Le sceau rouge posé sur le coin du cartouche : il tombe d'un coup (un tampon), un peu de travers. */
const Sceau: React.FC<{ signe: string; depuis: number; taille?: number; pose?: boolean }> = ({ signe, depuis, taille = 112, pose }) => {
  const f = useCurrentFrame();
  const v = pose ? 1 : expoSortie(entre(f, depuis, depuis + 6));
  return (
    <div style={{
      position: "absolute", right: -taille * 0.32, top: -taille * 0.36, width: taille, height: taille, background: K.rouge,
      border: `4px solid ${K.rougeFonce}`, borderRadius: 6, display: "grid", placeItems: "center",
      transform: `rotate(${(-8 + 4 * (1 - v)).toFixed(2)}deg) scale(${(1.5 - 0.5 * v).toFixed(4)})`, opacity: pose ? 1 : Math.min(1, (f - depuis + 1) / 2),
    }}>
      <div style={{ fontFamily: signe.length === 1 && /\d/.test(signe) ? TITRE : "'Yu Mincho', 'Hiragino Mincho ProN', serif",
        fontWeight: 700, fontSize: taille * 0.66, color: K.clair, lineHeight: 1 }}>{signe}</div>
    </div>
  );
};

type Carte = { de: number; a: number; y: number; texte: string; taille?: number; tete?: string; pied?: React.ReactNode; sceau?: React.ReactNode; pose?: boolean };

/** Le cartouche de la carte : le papier, un bord d'encre, le double filet intérieur, sans ombre. Il arrive entier : posé d'un
 *  léger tassement (8 images), il part avec son plan. */
const Cartouche: React.FC<{ c: Carte }> = ({ c }) => {
  const f = useCurrentFrame();
  if (f < c.de || f >= c.a) return null;
  const v = c.pose ? 1 : expoSortie(entre(f, c.de, c.de + 8));
  return (
    <div style={{ position: "absolute", top: c.y, left: 0, right: 0, display: "flex", justifyContent: "center", zIndex: 90,
      opacity: c.pose ? 1 : Math.min(1, (f - c.de + 1) / 3), transform: `translateY(${(16 * (1 - v)).toFixed(1)}px) scale(${(1.04 - 0.04 * v).toFixed(4)})` }}>
      <div style={{
        position: "relative", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
        padding: "30px 50px 28px", background: K.papier, border: `4px solid ${K.encre}`, borderRadius: 2,
        boxShadow: `inset 0 0 0 9px ${K.clair}, inset 0 0 0 11px ${K.trait}`,
      }}>
        {c.tete && (
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
            <div style={{ width: 46, height: 46, background: K.rouge, borderRadius: 4, display: "grid", placeItems: "center",
              fontFamily: "'Yu Mincho', 'Hiragino Mincho ProN', serif", fontWeight: 700, fontSize: 32, color: K.clair, transform: "rotate(-4deg)" }}>日</div>
            <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 36, color: K.encre2, letterSpacing: 3 }}>{c.tete}</div>
          </div>
        )}
        {c.texte.split("\n").map((l, i) => <Ligne key={i} l={l} taille={c.taille ?? 76} />)}
        {c.pied}
        {c.sceau}
      </div>
    </div>
  );
};

const Petit: React.FC<{ children: React.ReactNode; couleur?: string; taille?: number }> = ({ children, couleur = K.encre2, taille = 40 }) => (
  <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: taille, color: couleur, lineHeight: 1.15, marginTop: 14, whiteSpace: "nowrap" }}>{children}</div>
);

// ---------------------------------------------------------------- les plans
const plein: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };

/** Un plan de l'image de à a : une poussée lente ; sur une coupe, un petit à-coup de zoom (le ressort, à peine). */
const Plan: React.FC<{ de: number; a: number; z0?: number; z1?: number; children: React.ReactNode }> = ({ de, a, z0 = 1, z1 = 1.05, children }) => {
  const f = useCurrentFrame();
  if (f < de || f >= a) return null;
  const punch = de === 0 ? 0 : 0.04 * (1 - rebond(f, de, 320, 20));
  const z = (z0 + (z1 - z0) * entre(f, de, a)) * (1 + punch);
  return <AbsoluteFill style={{ transform: `scale(${z.toFixed(5)})` }}>{children}</AbsoluteFill>;
};

/** Les crédits de la carte, sur ses images (petits, couleur papier, un trait d'ombre net sous les lettres). */
const Credits: React.FC = () => {
  const f = useCurrentFrame();
  const vu = (f >= T.indice && f < T.gel) || (f >= T.plongee && f < T.beau) || f >= T.fin;
  if (!vu) return null;
  return (
    <div style={{ position: "absolute", left: 30, bottom: 10, zIndex: 85, fontFamily: TEXTE, fontSize: 22, fontWeight: 600, color: K.clair, textShadow: `0 1px 0 ${K.encre}` }}>
      © Mapterhorn · © OpenStreetMap · Natural Earth
    </div>
  );
};

// ---------------------------------------------------------------- le son
const AVANCE = 2; // l'AAC du MP4 retarde le son d'autant
// sfx : la piste des bruitages (/real-sfx, banque RJP / Inkami : ../../sons_daily2.py), la même pour tous les épisodes ; le
// brouillon qui sert à la faire est rendu sans (sfx: false)
const Son: React.FC<{ bgm: boolean; sfx: boolean }> = ({ bgm, sfx }) => (
  <>
    {bgm && <Audio src={staticFile("musique/jpop-hiver.wav")}
      volume={(i) => 0.42 * (1 - interpolate(i, [DUREE2 - 30, DUREE2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))} />}
    {sfx && (
      <Sequence from={0} durationInFrames={DUREE2} layout="none">
        <Audio src={staticFile("sfx/daily2-sfx.wav")} volume={0.63} trimBefore={AVANCE} />
      </Sequence>
    )}
  </>
);

// ---------------------------------------------------------------- tout
const capitale = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export const Daily2: React.FC<{ jour: number; bgm: boolean; sfx?: boolean }> = ({ jour, bgm, sfx = true }) => {
  const f = useCurrentFrame();
  const e = (EPISODES as Record<string, Episode>)[String(jour)];
  const dossier = `ep/${jour}`;
  const vE = e.vitesseEnigme ?? 1;
  const gel = f >= T.gel && f < T.plongee;
  const n = DECOMPTE.filter((d) => f >= d).length; // 1, 2, 3 sceaux posés
  const lignesNom = e.affiche.split("\n");
  const tailleNom = Math.min(92, Math.floor(900 / (0.5 * Math.max(...lignesNom.map((l) => l.length)))));
  const cartes: Carte[] = [
    { de: 0, a: T.indice, y: 236, tete: `JAPAN DAILY · DAY ${jour}`, texte: "Where in Japan\n*is this?*", taille: 82, pose: true,
      sceau: <Sceau key={n} signe={String(4 - n)} depuis={DECOMPTE[n - 1]} pose={n === 1} /> },
    { de: b(9), a: T.gel, y: 236, texte: `Hint: it's in *${capitale(e.region)}*` },
    { de: b(17), a: T.plongee, y: e.yDevine ?? 820, texte: "Comment your *guess* 👇" }, // plus bas si, au milieu, il cache le sujet
    { de: T.nom, a: T.fin, y: 236, texte: lignesNom.join("\n"), taille: tailleNom, pied: <Petit couleur={K.encre} taille={46}>📍 {e.prefecture}</Petit> },
    { de: b(41), a: T.fin2, y: 236, texte: "Today's *mystery place*\nis on my map", pied: <Petit>Daily challenge · 6 tries</Petit> },
    { de: T.fin2, a: DUREE2 + 1, y: 236, texte: "It's *free* · link in bio", taille: 66,
      pied: <Petit couleur={K.rouge} taille={50}>map.randomjapanplace.com</Petit>,
      sceau: f >= T.sceau ? <Sceau signe="日" depuis={T.sceau} taille={104} /> : undefined },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: K.encre }}>
      {/* l'énigme : le plan du propriétaire (ralenti s'il est plus court que 3 s entre deux de ses coupes) */}
      <Plan de={0} a={T.indice} z0={1} z1={1.06}>
        <OffthreadVideo src={staticFile(`${dossier}/enigme.mp4`)} muted playbackRate={vE} style={plein} />
      </Plan>
      {/* l'indice : la prise de carte, de 0 à 3 s */}
      <Sequence from={T.indice} durationInFrames={T.gel - T.indice} layout="none">
        <Plan de={0} a={T.gel - T.indice} z0={1} z1={1}>
          <OffthreadVideo src={staticFile(`rushes/day-${jour}.mp4`)} muted style={plein} />
        </Plan>
      </Sequence>
      {/* « comment your guess » : la dernière image de l'énigme, figée sur l'éclair d'un appareil photo, un peu éteinte (à plat) */}
      {gel && (
        <AbsoluteFill style={{ transform: `scale(${(1.06 + 0.04 * entre(f, T.gel, T.plongee)).toFixed(4)})` }}>
          <AbsoluteFill style={{ filter: "saturate(.85) brightness(.8)" }}>
            <Freeze frame={T.indice - 2}><OffthreadVideo src={staticFile(`${dossier}/enigme.mp4`)} muted playbackRate={vE} style={plein} /></Freeze>
          </AbsoluteFill>
          <AbsoluteFill style={{ background: K.clair, opacity: 0.8 * (1 - entre(f, T.gel, T.gel + 7)) }} />
        </AbsoluteFill>
      )}
      {/* la réponse : la plongée (la prise, à partir de 3 s), puis le plus beau plan */}
      <Sequence from={T.plongee} durationInFrames={T.beau - T.plongee} layout="none">
        <Plan de={0} a={T.beau - T.plongee} z0={1} z1={1}>
          <OffthreadVideo src={staticFile(`rushes/day-${jour}.mp4`)} muted trimBefore={Math.round(PRISE_REPONSE * FPS)} style={plein} />
        </Plan>
      </Sequence>
      <Sequence from={T.beau} durationInFrames={T.fin - T.beau} layout="none">
        <Plan de={0} a={T.fin - T.beau} z0={1.02} z1={1.07}>
          <OffthreadVideo src={staticFile(`${dossier}/beau.mp4`)} muted playbackRate={e.vitesseBeau} style={plein} />
        </Plan>
      </Sequence>
      {/* la fin : la prise reprend à 6,4 s : le recul du lieu jusqu'à tout le Japon et ses épingles */}
      <Sequence from={T.fin} durationInFrames={DUREE2 - T.fin} layout="none">
        <Plan de={0} a={DUREE2 - T.fin} z0={1} z1={1}>
          <OffthreadVideo src={staticFile(`rushes/day-${jour}.mp4`)} muted trimBefore={Math.round(PRISE_FIN * FPS)} style={plein} />
        </Plan>
      </Sequence>

      <Credits />
      {cartes.map((c, i) => <Cartouche key={i} c={c} />)}
      <Son bgm={bgm} sfx={sfx} />
    </AbsoluteFill>
  );
};
