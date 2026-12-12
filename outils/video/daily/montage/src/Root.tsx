// Une composition par épisode (Day1, Day2…), lue dans episodes.json (écrit par preparer.py) : la version 1 (Daily.tsx, jours 1
// à 5, 18 s) ou la version 2 (Daily2.tsx, depuis le jour 6, 22 s, aux règles de montage du 2026-12-02). La miniature est l'image 0
// de chaque épisode (déjà posée : texte compris), rendue par finir.py.
import React from "react";
import { Composition } from "remotion";
import { Daily, DUREE } from "./Daily";
import { Daily2, DUREE2 } from "./Daily2";
import EPISODES from "./episodes.json";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    {Object.entries(EPISODES as Record<string, { version?: number }>).map(([n, e]) => (
      (e.version ?? 1) >= 2
        ? <Composition key={n} id={`Day${n}`} component={Daily2} durationInFrames={DUREE2} fps={FPS} width={W} height={H}
            defaultProps={{ jour: Number(n), bgm: true }} />
        : <Composition key={n} id={`Day${n}`} component={Daily} durationInFrames={DUREE} fps={FPS} width={W} height={H}
            defaultProps={{ jour: Number(n), bgm: true }} />
    ))}
  </>
);
