// Les trois vidéos « Sans voiture ? » (outils/video/sansvoiture/plan.md, 2026-12-23) : Ine, la cascade de Nachi, la gare de Shimonada.
// 19 à 20 s, 9:16, 60 images/s, en anglais, sur les textes et les horaires de scripts-tiktok-sans-voiture.md, au mot près.
// La question en grand dès la première image, sur le plus beau plan ; ni intro, ni logo, ni appel à enregistrer (le test serait faussé).
// Le cartouche de la carte, comme Aogashima et les « boucles ouvertes » ; un trajet s'écrit ligne après ligne, chacune avec la voix.
//  - les plans du propriétaire : plans.py ; le trajet en train puis en bus, sur la vue satellite : trajet.py ;
//  - la voix : Flora, Sulafat en mode rapide (voix.py) ; props { voix: false } : la version sans voix, tout aussi lisible ;
//  - la musique, choisie selon le thème : « ancien Japon » (84) pour le village et la gare, « Grande aventure » (132) pour Nachi, prises
//    pour que le refrain (temps 72) ou le thème avec le chœur (temps 88) parte pile sur « Yes. » ;
//  - les bruitages : /real-sfx, une piste par vidéo (sons.py).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Effet, Plan, Plans, Son } from "./Commun";
import { C, TITRE } from "./theme";

const AVENTURE = { fichier: "musique/grande-aventure.wav", bpm: 132, sommet: 88 };
const ANCIEN = { fichier: "musique/ancien-japon.wav", bpm: 84, sommet: 72 };
const SFX: Record<string, boolean> = { ine: true, nachi: true, shimonada: true };

// un plan : sa durée en temps, son fichier dans clips/<video>/, sa première seconde, et une lente avancée [au début, à la fin, x, y]
type Vue = { temps: number; src: string; t0?: number; z?: [number, number, number?, number?] };
// une ligne : son texte (*mot* : en rouge), le temps où elle s'écrit (depuis le début de la scène), le morceau de voix qui la dit
type Ligne = { texte: string; a?: number; voix?: number };
type Scene = { vues: Vue[]; lignes: Ligne[]; y?: number; taille?: number };
type Video = { cle: string; musique: typeof AVENTURE; scenes: Scene[] };

const Q = { y: 268, taille: 84 }; // la question, en grand

const INE: Video = {
  cle: "ine", musique: ANCIEN,
  scenes: [
    { ...Q, vues: [{ temps: 3, src: "duo", z: [1.02, 1.08, 560, 900] }], lignes: [{ texte: "Can you visit\nthis village from Kyoto\n*without a car*?" }] },
    { vues: [{ temps: 4, src: "port" }], lignes: [{ texte: "Yes. But the last bus\nleaves at *5:56 pm*." }] },
    { vues: [{ temps: 4, src: "trajet" }, { temps: 2, src: "ruelle" }],
      lignes: [{ texte: "*8:38* train from Kyoto." }, { texte: "*10:58* bus.", a: 2 }, { texte: "You arrive at *11:57*.", a: 4 }] },
    { vues: [{ temps: 1, src: "dedans" }, { temps: 1, src: "the" }, { temps: 1, src: "soda" }], lignes: [{ texte: "You get almost\n*6 hours* here." }] },
    { vues: [{ temps: 2, src: "ciel", z: [1, 1.04] }, { temps: 1.5, src: "baie" }, { temps: 2.5, src: "large" }],
      lignes: [{ texte: "*5:56 pm* bus." }, { texte: "*7:05 pm* train.", a: 2 }, { texte: "Kyoto at *9:20 pm*.", a: 3.5 }] },
    { vues: [{ temps: 2.5, src: "eau" }, { temps: 3.5, src: "rangee" }],
      lignes: [{ texte: "Only *11 minutes* to change." }, { texte: "Safer: the *4:47 pm* bus.", a: 2.5 }] },
  ],
};

const NACHI: Video = {
  cle: "nachi", musique: AVENTURE,
  scenes: [
    { ...Q, vues: [{ temps: 5, src: "pagode", z: [1.02, 1.1, 620, 1000] }], lignes: [{ texte: "Can you see this\nwaterfall *in one day*\nfrom Osaka?" }] },
    { vues: [{ temps: 5, src: "marches" }], lignes: [{ texte: "Yes. But the last bus\nis a *trap*." }] },
    { taille: 66, vues: [{ temps: 6, src: "trajet" }, { temps: 3, src: "pleine", z: [1, 1.05, 560, 700] }],
      lignes: [{ texte: "*7:34* train from Shin-Osaka." }, { texte: "*11:50* bus.", a: 4 }, { texte: "You arrive at *12:13*.", a: 6 }] },
    // le piège : la même cascade au crépuscule, coupée plus près quand le train part avant le bus
    { vues: [{ temps: 5, src: "nuit", z: [1, 1.04, 560, 900] }, { temps: 6, src: "nuit", t0: 2.27, z: [1.42, 1.5, 560, 960] }],
      lignes: [{ texte: "Last bus: *6:06 pm*." }, { texte: "Last direct train\nto Osaka: *6:04 pm*.", a: 5 }] },
    { vues: [{ temps: 3.75, src: "torii" }, { temps: 3.25, src: "falaise", z: [1, 1.05, 540, 800] }],
      lignes: [{ texte: "So take the *5:14 pm* bus." }, { texte: "Osaka at *10:08 pm*.", a: 3.75 }] },
    { vues: [{ temps: 4, src: "eau" }, { temps: 3, src: "vallee", z: [1, 1.05, 480, 1000] }],
      lignes: [{ texte: "That's *8 hours* on trains." }, { texte: "Better: *sleep there*.", a: 4 }] },
  ],
};

const SHIMONADA: Video = {
  cle: "shimonada", musique: ANCIEN,
  scenes: [
    { ...Q, vues: [{ temps: 3, src: "rouge", z: [1, 1.05, 540, 1100] }], lignes: [{ texte: "Can you watch\nthe sunset here\n*without a car*?" }] },
    { vues: [{ temps: 1, src: "sombre" }, { temps: 4, src: "depart" }], lignes: [{ texte: "Yes. But in January,\nthe *5:08 pm* train\nleaves *too early*." }] },
    { vues: [{ temps: 3, src: "trajet" }, { temps: 2, src: "arrivee", t0: 0.6 }],
      lignes: [{ texte: "*3:45 pm* train\nfrom Matsuyama." }, { texte: "You arrive at *4:34*.", a: 3 }] },
    { vues: [{ temps: 1.5, src: "bancs" }, { temps: 2.5, src: "soleil", z: [1.34, 1.42, 560, 1180] }], lignes: [{ texte: "Sunset: between\n*5:10* and *5:40 pm*." }] },
    { vues: [{ temps: 5, src: "nuit", z: [1, 1.06, 700, 1100] }], lignes: [{ texte: "Next train back: *7:38 pm*." }, { texte: "Matsuyama at *8:36*.", a: 2.5 }] },
    { vues: [{ temps: 3.5, src: "vide" }, { temps: 1.5, src: "vide2", z: [1, 1.04, 400, 1000] }],
      lignes: [{ texte: "It's a *2-hour wait*\nat an open platform." }, { texte: "Dress *warm*.", a: 3.5 }] },
  ],
};

// ---------------------------------------------------------------- le cartouche
type Bloc = { de: number; a: number; y: number; taille: number; lignes: { texte: string; de: number }[] };
/** Le cartouche de la carte (Aogashima.tsx) : sa première phrase arrive d'un coup avec le plan, les suivantes s'écrivent dessous. */
const Cartouche: React.FC<{ b: Bloc }> = ({ b }) => {
  const f = useCurrentFrame();
  if (f < b.de || f >= b.a) return null;
  return (
    <div style={{ position: "absolute", top: b.y, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center", padding: "32px 48px 30px", background: C.papier,
        border: `4px solid ${C.encre}`, borderRadius: 2, boxShadow: `inset 0 0 0 9px ${C.clair}, inset 0 0 0 11px ${C.trait}`,
      }}>
        {b.lignes.filter((l) => f >= l.de).flatMap((l) => l.texte.split("\n")).map((l, i) => (
          <div key={i} style={{ fontFamily: TITRE, color: C.encre, fontSize: b.taille, lineHeight: 1.16, whiteSpace: "nowrap" }}>
            {l.split("*").map((m, k) => <span key={k} style={k % 2 ? { color: C.rouge } : undefined}>{m}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- le montage
const dureeScene = (s: Scene) => s.vues.reduce((n, v) => n + v.temps, 0);
const creer = (v: Video): [React.FC<{ bgm: boolean; voix?: boolean; sfx?: boolean }>, number] => {
  const image = (temps: number) => Math.round((temps * 3600) / v.musique.bpm);
  const plans: Plan[] = [], blocs: Bloc[] = [], voix: Effet[] = [];
  let t = 0, morceau = 0;
  for (const s of v.scenes) {
    const debut = t;
    for (const x of s.vues) {
      const de = image(t), a = image(t + x.temps), [z0, z1, ox = 540, oy = 960] = x.z ?? [1, 1];
      plans.push({ de, a, src: `clips/${v.cle}/${x.src}.mp4`, t0: x.t0 ?? 0, zoom: (f) => [interpolate(f, [de, a], [z0, z1]), ox, oy] });
      t += x.temps;
    }
    blocs.push({ de: image(debut), a: image(t), y: s.y ?? 250, taille: s.taille ?? 70, lignes: s.lignes.map((l) => ({ texte: l.texte, de: image(debut + (l.a ?? 0)) })) });
    // la voix : la question dès l'image 0, les autres lignes juste après l'apparition de leur texte
    for (const l of s.lignes) voix.push([image(debut + (l.a ?? 0)) / 60 + (morceau ? 0.07 : 0), `sv-${v.cle}-${++morceau}.wav`, 1, 5]); // 5 s au plus : sans ce nombre, Son coupe à 3 s
  }
  const duree = image(t), debutMusique = ((v.musique.sommet - dureeScene(v.scenes[0])) * 60) / v.musique.bpm;
  const Montage: React.FC<{ bgm: boolean; voix?: boolean; sfx?: boolean }> = ({ bgm, voix: parle = true }) => (
    <AbsoluteFill style={{ background: C.encre }}>
      <Plans plans={plans} />
      {blocs.map((b, i) => <Cartouche key={i} b={b} />)}
      {/* la musique 7 dB plus bas sous la voix, comme Aogashima ; elle s'éteint sur les 30 dernières images */}
      <Son bgm={bgm} musique={v.musique.fichier} debut={debutMusique}
        volume={(i) => (parle ? 0.36 : 0.8) * interpolate(i, [duree - 30, duree], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        effets={[...(SFX[v.cle] ? [[0, `sv-${v.cle}-sfx.wav`, 0.63, duree / 60] as Effet] : []), ...(parle ? voix : [])]} />
    </AbsoluteFill>
  );
  return [Montage, duree];
};

export const [SansVoitureIne, DUREE_SV_INE] = creer(INE);
export const [SansVoitureNachi, DUREE_SV_NACHI] = creer(NACHI);
export const [SansVoitureShimonada, DUREE_SV_SHIMONADA] = creer(SHIMONADA);
