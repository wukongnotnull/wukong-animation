// s03 —— 编号标签、大字幕、贴纸：技巧 2，关掉后台刷新，开关拨到关
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, Progress, Tag, Caption, Sticker, Toggle, useSec } from "@wka/style";

export default function S03({ s }: ShotProps) {
  const t = useSec(s), on = Math.min(1, Math.max(0, (t - 1.8) / 0.3));
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", gap: 100, paddingTop: 260 }}>
      <Progress s={s} t={t} total={15} n={4} />
      <Tag t={t} text="技巧 2" at={0.1} />
      <Caption t={t} words={[["关掉", 0.4], ["后台", 0.65], ["刷新", 0.9]]} />
      <Sticker t={t} at={1.1} size={620}><Toggle on={on} size={430} /></Sticker>
    </AbsoluteFill>
  );
}
