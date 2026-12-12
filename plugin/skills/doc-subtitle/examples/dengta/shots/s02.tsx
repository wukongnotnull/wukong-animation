// s02 —— 缓推、地点与时间标：黄昏的海岬与灯塔，缓推，地点与时间标
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, Headland, KenBurns, Locator, Disclaimer, useSec, fade } from "@wka/style";

export default function S02({ s }: ShotProps) {
  const t = useSec(s), portrait = s.orientation === "portrait";
  return (
    <AbsoluteFill style={{ opacity: Math.min(fade(t, 0, Infinity, 1.2), fade(t, -1, s.duration, 0.6)) }}>
      <KenBurns t={t} dur={4} from={1.0} to={1.07} pan={[-40, 0]}><Headland s={s} t={t + 3.5} /></KenBurns>
      <Locator t={t} place="东屿岛 · 北灯塔" time="1987 · 秋" at={0.8} portrait={portrait} />
      <Disclaimer />
    </AbsoluteFill>
  );
}
