// Les vidéos « boucles ouvertes » des autres lieux (plan-boucles-lieux.md, 2026-12-15), dans le style de celle d'Aogashima
// (Aogashima.tsx, plan-aogashima.md) que le propriétaire a redemandé pour d'autres lieux : Miyajima, Himeji, le Pavillon d'or, Nagoro.
// Puis Takachiho, Tottori, Gokayama, Beppu et Nikkō (2026-12-21, plan-boucles-lieux-2.md).
// Environ 31 s, 9:16, 60 images/s, en anglais. Chaque phrase répond à la question laissée par la précédente et en ouvre une autre ; une
// phrase par plan, la phrase entière d'un coup dans le cartouche de la carte. Une seule composition, décrite par des données : les temps
// de la musique, les plans, les phrases.
//  - les plans du propriétaire : plans_lieux.py (public/clips/<lieu>/) ; la vraie carte : rushes.py + boucles.js (bc-*) ; la balade 3D :
//    outils/video/balade/rushes.py (it-*, hm-*, kk-*) ;
//  - la voix : Flora, Sulafat en mode rapide, comme Aogashima (la mémoire voix-videos.md), coupée par decouper_voix.py ;
//  - la musique, choisie selon le thème : « Grande aventure » (132 à la noire) pour l'île et le château, « ancien Japon » (84) pour le
//    temple et le village ; prise pour que son sommet (le thème avec le chœur, temps 88 ; le refrain avec tous les instruments, temps 72)
//    tombe pile sur la carte ;
//  - les bruitages : /real-sfx, une piste par vidéo (sons_boucles.py).
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { Cartouche, Texte } from "./Aogashima";
import { Effet, Plan, Plans, Son } from "./Commun";
import { C } from "./theme";

// le nombre de lieux de la carte le jour des vidéos (lu par les prises bc-* : « LIEUX 186 » le 15/12/2026, 190 le 21/12/2026 pour les
// cinq suivantes : leur phrase de la carte refaite avec 190, voix-boucles/carte190/)
const LIEUX = 186, LIEUX_21 = 190;
const AVENTURE = { fichier: "musique/grande-aventure.wav", bpm: 132, sommet: 88 };
const ANCIEN = { fichier: "musique/ancien-japon.wav", bpm: 84, sommet: 72 };

// un plan : sa vidéo, la seconde où il commence, sa vitesse, et une lente avancée [échelle à la fin, x, y] ; texte : sa phrase (*mot* :
// en rouge), y : sa hauteur ; voix : la durée du morceau de voix (s)
type Scene = { temps: number; src: string; t0?: number; v?: number; avance?: [number, number, number]; texte: string; y?: number; voix?: number };
type Video = { cle: string; musique: typeof AVENTURE; carte: number; scenes: Scene[] };

const carte = (n: number) => `I gathered *${n} places*\nin Japan on my map.`;
const CARTE = carte(LIEUX), CARTE_21 = carte(LIEUX_21);
const FIN = "It's free · link in bio";

const MIYAJIMA: Video = {
  cle: "miyajima", musique: AVENTURE, carte: 7,
  scenes: [
    // le zoom satellite du propriétaire (3,03 s), sa dernière image tenue 0,15 s
    { temps: 7, src: "clips/miyajima/ge.mp4", texte: "For centuries,\nno one was allowed\nto *die* on this island.", y: 230, voix: 2.88 },
    { temps: 4, src: "clips/miyajima/couloir.mp4", t0: 0.3, texte: "Or even to be *born* here.", voix: 1.3 },
    { temps: 6, src: "clips/miyajima/maree.mp4", t0: 0.1, texte: "Because the whole island\nwas seen as a *god*.", voix: 2.35 },
    { temps: 10, src: "clips/miyajima/sombre.mp4", t0: 0.05, texte: "After a battle in 1555,\nthey even removed\nthe *blood-soaked soil*.", voix: 4.24 },
    { temps: 6, src: "clips/miyajima/daims.mp4", t0: 0.05, texte: "And today, there's still\nnot a single *grave*.", voix: 2.25 },
    { temps: 6, src: "clips/miyajima/torii.mp4", t0: 0.05, texte: "And this giant gate?\n*Nothing* holds it down.", voix: 2.43 },
    { temps: 9, src: "clips/miyajima/torii2.mp4", t0: 0.05, texte: "60 tons, standing on\nits *own weight* since 1875.", voix: 3.62 },
    { temps: 7, src: "rushes/bc-miyajima.mp4", t0: 0.02, texte: CARTE, y: 230, voix: 2.91 },
    { temps: 7, src: "rushes/it-dedans.mp4", t0: 0.7, v: 1.2, texte: "And this one…\nyou can *walk on it*.", y: 960, voix: 2.37 },
    { temps: 6, src: "rushes/it-fin.mp4", t0: 0.3, texte: FIN, y: 230 },
  ],
};

const HIMEJI: Video = {
  cle: "himeji", musique: AVENTURE, carte: 7,
  scenes: [
    // pas de zoom satellite : celui de la vidéo publiée arrive sur le château de Nagoya ; le donjon filmé au drone, qui approche
    { temps: 7, src: "clips/himeji/donjon.mp4", t0: 2.9, texte: "This castle was once\nsold for *23 yen*.", y: 165, voix: 2.79 },
    { temps: 6, src: "clips/himeji/aerien.mp4", t0: 0.05, texte: "In today's money?\n*A few hundred dollars*.", voix: 2.45 },
    { temps: 5, src: "clips/himeji/tuiles.mp4", t0: 0.4, texte: "The buyer planned\nto sell it *for parts*.", voix: 1.95 },
    { temps: 5, src: "clips/himeji/toits.mp4", t0: 0.3, texte: "But tearing it down\ncost *too much*.", voix: 2.09 },
    { temps: 7, src: "clips/himeji/ville.mp4", t0: 0.3, texte: "In 1945, bombs *burned*\nthe city around it.", voix: 2.96 },
    { temps: 9, src: "clips/himeji/nuit.mp4", t0: 0.05, texte: "Locals say one hit\nthe castle too…\nand *never exploded*.", voix: 3.55 },
    { temps: 9, src: "clips/himeji/cerisiers.mp4", t0: 0.05, texte: "So the *original*\nis still here, since 1609.", voix: 3.49 },
    { temps: 8, src: "rushes/bc-himeji.mp4", t0: 0.02, texte: CARTE, y: 230, voix: 3.41 },
    { temps: 7, src: "rushes/hm-dedans.mp4", t0: 0.7, v: 1.2, texte: "And this one…\nyou can *walk inside it*.", y: 1190, voix: 2.88 },
    { temps: 6, src: "rushes/hm-fin.mp4", t0: 0.3, texte: FIN, y: 230 },
  ],
};

const KINKAKUJI: Video = {
  cle: "kinkakuji", musique: ANCIEN, carte: 7,
  scenes: [
    { temps: 5, src: "clips/kinkakuji/ge.mp4", t0: 0.1, texte: "This golden temple\nwas *burned down*…\nby one of its own monks.", y: 230, voix: 3.105 },
    { temps: 4, src: "clips/kinkakuji/sombre.mp4", t0: 0.05, texte: "It was 1950.\nHe was *21*.", voix: 2.16 },
    { temps: 3, src: "clips/kinkakuji/phenix.mp4", t0: 0.03, texte: "But its golden bird\n*survived*.", voix: 1.94 },
    { temps: 3, src: "clips/kinkakuji/phenix2.mp4", t0: 0.03, texte: "That night, it was safe\nin *storage*.", voix: 1.76 },
    { temps: 4, src: "clips/kinkakuji/soleil.mp4", t0: 0.03, texte: "So the temple you see\nis from *1955*.", voix: 2.21 },
    { temps: 5, src: "clips/kinkakuji/facade.mp4", t0: 0.05, texte: "In 1987, they covered it\nwith *20 kilos* of gold.", voix: 3.44 },
    { temps: 4, src: "clips/kinkakuji/bas.mp4", t0: 0.03, texte: "But the ground floor?\n*No gold at all*.", y: 200, voix: 2.13 },
    { temps: 5, src: "rushes/bc-kinkakuji.mp4", t0: 0.02, texte: CARTE, y: 230, voix: 2.82 },
    { temps: 5, src: "rushes/kk-dedans.mp4", t0: 0.7, v: 1.08, texte: "And this one…\nyou can *walk around it*.", y: 960, voix: 2.3 },
    { temps: 4, src: "rushes/kk-reflet.mp4", t0: 0.5, texte: FIN, y: 180 },
  ],
};

const NAGORO: Video = {
  cle: "nagoro", musique: ANCIEN, carte: 7,
  scenes: [
    { temps: 5, src: "clips/nagoro/ge.mp4", texte: "Most of the people\nin this village\n*aren't real*.", y: 230, voix: 2.33 },
    { temps: 4, src: "clips/nagoro/rang.mp4", t0: 0.05, texte: "They're *dolls*.\nAbout 350 of them.", voix: 2.7 },
    { temps: 4, src: "clips/nagoro/route.mp4", t0: 0.05, texte: "Only about *25 real people*\nstill live here.", voix: 2.62 },
    { temps: 4, src: "clips/nagoro/trois.mp4", t0: 0.05, texte: "One woman makes them:\n*Ayano Tsukimi*.", y: 1210, voix: 2.65 },
    { temps: 4, src: "clips/nagoro/champ.mp4", t0: 0.05, texte: "Her first doll looked\nlike her *father*.", voix: 2.04 },
    { temps: 5, src: "clips/nagoro/neige.mp4", t0: 0.05, texte: "Many others look like\nneighbors who *left, or died*.", voix: 2.97 },
    { temps: 6, src: "clips/nagoro/classe.mp4", t0: 0.1, texte: "The school closed in 2012.\nThe classroom is *still full*.", voix: 3.84 },
    { temps: 5, src: "rushes/bc-nagoro.mp4", t0: 0.02, texte: CARTE, y: 230, voix: 3.36 },
    // l'épingle s'ouvre, puis la vidéo se lance (la fiche de la vraie carte)
    { temps: 5, src: "rushes/bc-nagoro-fiche.mp4", t0: 0.15, v: 1.1, texte: "And this village…\nis *one of them*.", y: 468, voix: 2.21 },
    { temps: 4, src: "clips/nagoro/fin.mp4", t0: 0.05, texte: FIN, y: 230 },
  ],
};

// Les cinq suivantes (2026-12-21, plan-boucles-lieux-2.md), choisies parmi les lieux qui ont une balade 3D, sauf Nikkō (sa fiche) :
// Takachiho, Tottori et Beppu sur « Grande aventure », Gokayama et Nikkō sur « ancien Japon ».
const TAKACHIHO: Video = {
  cle: "takachiho", musique: AVENTURE, carte: 7,
  scenes: [
    { temps: 7, src: "clips/takachiho/ge.mp4", texte: "Legend says the sun\nonce *vanished*…\nnear here.", y: 230, voix: 3.06 },
    { temps: 5, src: "clips/takachiho/grotte.mp4", texte: "The sun goddess was\nhiding in a *cave*.", voix: 2.07 },
    { temps: 4, src: "clips/takachiho/sombre.mp4", texte: "And the whole world\nwent *dark*.", voix: 1.56 },
    { temps: 6, src: "clips/takachiho/fete.mp4", texte: "So the gods threw\na *party* outside.", voix: 2.31 },
    { temps: 8, src: "clips/takachiho/canards.mp4", texte: "One goddess danced\nso wildly,\nthey all *laughed*.", voix: 3.44 },
    { temps: 7, src: "clips/takachiho/lumiere.mp4", texte: "Curious, she *peeked* out…\nand the light came back.", voix: 2.73 },
    { temps: 7, src: "clips/takachiho/kagura.mp4", texte: "That dance is\nstill performed here,\n*every night*.", voix: 3.03 },
    { temps: 7, src: "rushes/bc-takachiho.mp4", t0: 0.02, texte: CARTE_21, y: 230, voix: 3.02 },
    // la barque vue d'en haut, puis la caméra descend derrière elle, vers la cascade de Manai
    { temps: 6, src: "rushes/tk-dedans.mp4", t0: 1.0, v: 1.3, texte: "And this gorge…\nyou can *row through it*.", voix: 2.86 },
    { temps: 6, src: "rushes/tk-eau.mp4", t0: 0.3, texte: FIN, y: 230 },
  ],
};

const TOTTORI: Video = {
  cle: "tottori", musique: AVENTURE, carte: 7,
  scenes: [
    { temps: 9, src: "clips/tottori/ge.mp4", texte: "Until 2015, this was\nthe only part of Japan\nwith no *Starbucks*.", y: 230, voix: 3.73 },
    { temps: 6, src: "clips/tottori/mur.mp4", t0: 0.6, texte: "The governor joked:\n“We have no Starbucks…”", voix: 2.4 },
    { temps: 5, src: "clips/tottori/crete.mp4", t0: 0.4, texte: "“…but we have Japan's\nbest *Sunaba*.”", voix: 2.12 },
    { temps: 4, src: "clips/tottori/pente.mp4", t0: 0.2, texte: "*Sunaba* means sandbox.", voix: 1.45 },
    { temps: 7, src: "clips/tottori/oasis.mp4", texte: "So someone opened\na café: *Sunaba Coffee*.", voix: 2.81 },
    { temps: 6, src: "clips/tottori/sable.mp4", texte: "These sculptures?\nOnly *sand and water*.", voix: 2.42 },
    { temps: 6, src: "clips/tottori/carte.mp4", texte: "Every year,\nthey're *destroyed*…\nand made again.", voix: 2.56 },
    { temps: 7, src: "rushes/bc-tottori.mp4", t0: 0.02, texte: CARTE_21, y: 230, voix: 3.02 },
    // la descente en luge de la balade, entre les drapeaux (le 2e morceau de tt-planche) ; la phrase juste sous le chrono, au-dessus de la luge :
    // en haut, elle s'empilait sur le chrono du jeu, et plus bas que 1200 la légende de TikTok la cacherait
    { temps: 6, src: "rushes/tt-planche-2.mp4", t0: 1.5, texte: "And these dunes…\nyou can *sandboard* on them.", y: 720, voix: 2.65 },
    { temps: 6, src: "rushes/tt-fin.mp4", t0: 0.3, texte: FIN, y: 230 },
  ],
};

const GOKAYAMA: Video = {
  cle: "gokayama", musique: ANCIEN, carte: 7,
  scenes: [
    { temps: 4, src: "clips/gokayama/ge.mp4", texte: "This village secretly\nmade *gunpowder*.", y: 230, voix: 2.16 },
    { temps: 3, src: "clips/gokayama/maison.mp4", t0: 0.1, texte: "In pits dug under\nthe *fireplace*.", voix: 1.85 },
    { temps: 5, src: "clips/gokayama/iris.mp4", texte: "From grass, soil…\nand *silkworm poop*.", voix: 2.91 },
    { temps: 4, src: "clips/gokayama/loin.mp4", texte: "For the Kaga lords,\nfor over *300 years*.", voix: 2.59 },
    { temps: 4, src: "clips/gokayama/neige.mp4", texte: "It was so cut off,\nthey sent *exiles* here.", voix: 2.77 },
    { temps: 3, src: "clips/gokayama/toit.mp4", texte: "Its roofs are called\n“*praying hands*”.", voix: 2.24 },
    { temps: 4, src: "clips/gokayama/chaume.mp4", texte: "And they're still\nrethatched *by hand*.", voix: 2.05 },
    { temps: 5, src: "rushes/bc-gokayama.mp4", t0: 0.02, texte: CARTE_21, y: 230, voix: 3.02 },
    { temps: 4, src: "rushes/gk-dedans.mp4", t0: 0.7, v: 1.3, texte: "And this village…\nyou can *walk through it*.", voix: 2.63 },
    { temps: 4, src: "rushes/gk-village.mp4", t0: 0.3, texte: FIN, y: 230 },
  ],
};

const BEPPU: Video = {
  cle: "beppu", musique: AVENTURE, carte: 7,
  scenes: [
    { temps: 5, src: "clips/beppu/ge.mp4", texte: "This city has *hells*\nyou can visit.", y: 230, voix: 1.91 },
    { temps: 6, src: "clips/beppu/blanc.mp4", texte: "Boiling ponds, named after\n*Buddhist hell*.", voix: 2.38 },
    // la phrase sur l'eau bleue : en haut, elle cachait le panneau thermomètre du bassin
    { temps: 5, src: "clips/beppu/bleu.mp4", t0: 0.05, texte: "This blue one? *98°C*.", y: 960, voix: 2.06 },
    { temps: 6, src: "clips/beppu/boue.mp4", t0: 0.15, texte: "This one bubbles like\n*shaved monks' heads*.", voix: 2.43 },
    { temps: 5, src: "clips/beppu/rouge.mp4", t0: 0.05, texte: "This one is *blood red*.", voix: 1.81 },
    { temps: 5, src: "clips/beppu/cuisine.mp4", texte: "And here, they *cook*\nwith the steam.", voix: 1.96 },
    { temps: 8, src: "clips/beppu/torii.mp4", texte: "Over *2,000* hot springs:\nthe most water in Japan.", voix: 3.44 },
    { temps: 7, src: "rushes/bc-beppu.mp4", t0: 0.02, texte: CARTE_21, y: 230, voix: 3.02 },
    { temps: 7, src: "rushes/bp-dedans.mp4", t0: 0.7, v: 1.2, texte: "And these hells…\nyou can *walk through them*.", voix: 3.09 },
    // la même vue que bp-umi, ses fumées plus basses (bp-umi-clair : à 30 %, un voile blanc sous l'écran de fin)
    { temps: 6, src: "rushes/bp-umi-clair.mp4", t0: 0.3, texte: FIN, y: 230 },
  ],
};

const NIKKO: Video = {
  cle: "nikko", musique: ANCIEN, carte: 7,
  scenes: [
    { temps: 4, src: "clips/nikko/ge.mp4", texte: "The world's most famous\n*monkeys* live here.", y: 230, voix: 2.33 },
    { temps: 4, src: "clips/nikko/singes.mp4", texte: "See no evil, hear no evil,\nspeak *no evil*.", voix: 2.75 },
    { temps: 4, src: "clips/nikko/pagode.mp4", texte: "They were carved to protect\nthe sacred *horses*.", voix: 2.35 },
    { temps: 4, src: "clips/nikko/lions.mp4", texte: "This shrine has over\n*5,000* carvings.", voix: 2.71 },
    { temps: 6, src: "clips/nikko/portail.mp4", t0: 0.1, texte: "One pillar is even carved\n*upside down*… on purpose.", voix: 3.5 },
    { temps: 4, src: "clips/nikko/barriere.mp4", texte: "Anything *perfect* was\nthought to start decaying.", voix: 2.4 },
    { temps: 5, src: "clips/nikko/foule.mp4", texte: "All this for one man:\nthe shogun *Ieyasu*.", voix: 3.0 },
    { temps: 5, src: "rushes/bc-nikko.mp4", t0: 0.02, texte: CARTE_21, y: 230, voix: 3.02 },
    // pas de balade à Nikkō : sa fiche dans la carte, comme Nagoro (4 temps au lieu de 3, pour voir la vidéo se lancer)
    { temps: 4, src: "rushes/bc-nikko-fiche.mp4", t0: 0.15, v: 1.4, texte: "And this shrine…\nis *one of them*.", y: 468, voix: 2.08 },
    { temps: 4, src: "clips/nikko/fin.mp4", t0: 0.03, texte: FIN, y: 230 },
  ],
};

// les pistes de bruitages déjà faites par /real-sfx (sons_boucles.py → public/sfx/boucles-<lieu>-sfx.wav)
const SFX: Record<string, boolean> = { miyajima: true, himeji: true, kinkakuji: true, nagoro: true,
  takachiho: true, tottori: true, gokayama: true, beppu: true, nikko: true };

/** Les images des coupes d'une vidéo : le début de chaque plan, puis la fin. */
const coupes = (v: Video) => {
  const temps = 3600 / v.musique.bpm;
  let n = 0;
  return [0, ...v.scenes.map((x) => (n += x.temps))].map((x) => Math.round(x * temps));
};

const creer = (v: Video): React.FC<{ bgm: boolean; voix?: boolean }> => {
  const c = coupes(v), duree = c[c.length - 1], fin = c[c.length - 2];
  // la musique : son sommet sur la carte
  const avant = v.scenes.slice(0, v.carte).reduce((s, x) => s + x.temps, 0);
  const debut = ((v.musique.sommet - avant) * 60) / v.musique.bpm;
  const plans: Plan[] = v.scenes.map((x, i) => ({
    de: c[i], a: c[i + 1], src: x.src, t0: x.t0 ?? 0, v: x.v,
    zoom: x.avance && ((f) => [1 + (x.avance![0] - 1) * Math.min(1, Math.max(0, (f - c[i]) / (c[i + 1] - c[i]))), x.avance![1], x.avance![2]]),
  }));
  const textes: Texte[] = v.scenes.map((x, i) => i === v.scenes.length - 1
    ? { de: c[i], a: duree + 1, texte: x.texte, y: x.y ?? 230, taille: 60, adresse: true }
    : { de: c[i], a: c[i + 1], texte: x.texte, y: x.y ?? 250 });
  return ({ bgm, voix = true }) => (
    <AbsoluteFill style={{ background: C.encre }}>
      <Plans plans={plans} />
      {textes.map((t, i) => <Cartouche key={i} t={t} />)}
      {/* comme Aogashima : la musique 7 dB plus bas sous la voix, à son niveau sur l'écran de fin, éteinte sur les 40 dernières images ;
          la 1re phrase part à l'image 0 (son blanc de tête coupé), les autres 0,08 s après leur coupe */}
      <Son bgm={bgm} musique={v.musique.fichier} debut={debut}
        volume={(i) => interpolate(i, [fin - 16, fin + 8], [0.36, 0.8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
          * (1 - interpolate(i, [duree - 40, duree], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))}
        effets={[
          ...(SFX[v.cle] ? [[0, `boucles-${v.cle}-sfx.wav`, 0.63, duree / 60] as Effet] : []),
          ...(voix ? v.scenes.flatMap((x, k): Effet[] => x.voix ? [[k === 0 ? 0 : c[k] / 60 + 0.08, `${v.cle}-voix-${k + 1}.wav`, 1, x.voix + 0.25]] : []) : []),
        ]} />
    </AbsoluteFill>
  );
};
const dureeDe = (v: Video) => coupes(v).pop()!;

export const Miyajima = creer(MIYAJIMA), DUREE_MIYAJIMA = dureeDe(MIYAJIMA);
export const Himeji = creer(HIMEJI), DUREE_HIMEJI = dureeDe(HIMEJI);
export const Kinkakuji = creer(KINKAKUJI), DUREE_KINKAKUJI = dureeDe(KINKAKUJI);
export const Nagoro = creer(NAGORO), DUREE_NAGORO = dureeDe(NAGORO);
export const Takachiho = creer(TAKACHIHO), DUREE_TAKACHIHO = dureeDe(TAKACHIHO);
export const Tottori = creer(TOTTORI), DUREE_TOTTORI = dureeDe(TOTTORI);
export const Gokayama = creer(GOKAYAMA), DUREE_GOKAYAMA = dureeDe(GOKAYAMA);
export const Beppu = creer(BEPPU), DUREE_BEPPU = dureeDe(BEPPU);
export const Nikko = creer(NIKKO), DUREE_NIKKO = dureeDe(NIKKO);
