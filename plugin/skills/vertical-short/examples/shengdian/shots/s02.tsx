// s02 —— 编号标签、大字幕、贴纸：技巧 1，调低屏幕亮度，滑块往左拉
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, Progress, Tag, Caption, Sticker, Brightness, useSec } from "@wka/style";

export default function S02({ s }: ShotProps) {
  const t = useSec(s), k = 0.9 - 0.55 * Math.min(1, Math.max(0, (t - 1.6) / 1.2));
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", gap: 100, paddingTop: 260 }}>
      <Progress s={s} t={t} total={15} n={4} />
      <Tag t={t} text="技巧 1" at={0.1} />
      <Caption t={t} words={[["调低", 0.4], ["屏幕", 0.65], ["亮度", 0.9]]} />
      <Sticker t={t} at={1.1}><Brightness k={k} /></Sticker>
    </AbsoluteFill>
  );
}
