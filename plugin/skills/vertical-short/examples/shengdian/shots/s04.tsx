// s04 —— 编号标签、大字幕、贴纸、行动提示：技巧 3，打开省电模式，电池回满；收藏备用
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, Progress, Tag, Caption, Sticker, Battery, Bolt, CTA, useSec } from "@wka/style";

export default function S04({ s }: ShotProps) {
  const t = useSec(s), level = Math.min(1, 0.2 + 0.8 * Math.max(0, (t - 1.2) / 1.0));
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", gap: 100, paddingTop: 260 }}>
      <Progress s={s} t={t} total={15} n={4} />
      <Tag t={t} text="技巧 3" at={0.1} />
      <Caption t={t} words={[["打开", 0.35], ["省电模式", 0.6]]} />
      <Sticker t={t} at={0.9}><div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}><Bolt size={150} /><Battery level={level} size={280} /></div></Sticker>
      <CTA t={t} text="收藏备用" at={2.3} />
    </AbsoluteFill>
  );
}
