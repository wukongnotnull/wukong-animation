// s01 —— 章节卡：黑底章节卡，第一章 · 岛
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, Chapter, useSec } from "@wka/style";

export default function S01({ s }: ShotProps) {
  const t = useSec(s);
  return (
    <AbsoluteFill style={{ opacity: 1 - Math.min(1, Math.max(0, (t - 2.9) / 0.6)) }}>
      <Chapter t={t} no="CHAPTER ONE" title="第一章 · 岛" sub="一座岛，一座灯塔，一个人" />
    </AbsoluteFill>
  );
}
