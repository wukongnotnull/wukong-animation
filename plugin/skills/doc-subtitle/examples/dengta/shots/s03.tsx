// s03 —— 人物条、字幕：桌上的旧照片，人物条与两句字幕
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, OldPhoto, KenBurns, LowerThird, Subtitle, Disclaimer, useSec, fade } from "@wka/style";

export default function S03({ s }: ShotProps) {
  const t = useSec(s), portrait = s.orientation === "portrait";
  return (
    <AbsoluteFill style={{ opacity: Math.min(fade(t, 0, Infinity, 1.2), fade(t, -1, s.duration, 0.6)) }}>
      <KenBurns t={t} dur={4} from={1.04} to={1.12} pan={[0, -20]}><OldPhoto s={s} caption="1987 年，第一次值夜" /></KenBurns>
      <LowerThird t={t} name="林海" role="北灯塔守望人（虚构人物）" at={0.4} out={2.2} portrait={portrait} />
      <Subtitle t={t} portrait={portrait} lines={[["他在这座岛上守了三十一年。", 0.6, 2.2], ["每天傍晚六点，他准时爬上一百二十级台阶。", 2.3, 4.0]]} />
      <Disclaimer />
    </AbsoluteFill>
  );
}
