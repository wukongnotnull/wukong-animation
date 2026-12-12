// s01 —— 大字幕、贴纸：开头抛问题，手机电量总不够？电池一格格掉
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, Progress, Caption, Sticker, Battery, useSec } from "@wka/style";

export default function S01({ s }: ShotProps) {
  const t = useSec(s), level = Math.max(0.08, 0.9 - 0.25 * Math.floor(Math.max(0, t - 0.8) / 0.5));
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", gap: 100, paddingTop: 260 }}>
      <Progress s={s} t={t} total={15} n={4} />
      <Caption t={t} words={[["手机", 0.15], ["电量", 0.4], ["总不够？", 0.7]]} size={150} />
      <Sticker t={t} at={0.8}><Battery level={level} /></Sticker>
    </AbsoluteFill>
  );
}
