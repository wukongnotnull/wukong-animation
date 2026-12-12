// s04 —— 缓推、字幕、章节卡：天黑，灯塔亮起，最后一句字幕；片名
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShotProps, Headland, KenBurns, Subtitle, Disclaimer, useSec, fade, tween, color, font } from "@wka/style";

export default function S04({ s }: ShotProps) {
  const t = useSec(s), portrait = s.orientation === "portrait", dark = tween(t, 0, 1.6, 0, 0.55);
  return (
    <AbsoluteFill style={{ opacity: fade(t, 0, Infinity, 1.2) }}>
      <KenBurns t={t} dur={3.5} from={1.07} to={1.0} pan={[0, 0]}><Headland s={s} t={t + 11.5} light={tween(t, 0.8, 1.4, 0, 1)} /></KenBurns>
      <AbsoluteFill style={{ background: `rgba(8,10,20,${dark})` }} />
      <Subtitle t={t} portrait={portrait} lines={[["灯亮了，船就知道该往哪里走。", 0.6, 2.0]]} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: portrait ? 260 : 120, opacity: fade(t, 2.1, Infinity, 0.7) }}>
        <div style={{ fontFamily: font.title, fontSize: 120, color: color.paper, letterSpacing: 18 }}>灯塔守望人</div>
        <div style={{ fontFamily: font.latin, fontSize: 24, fontWeight: 600, color: color.accent, letterSpacing: 10, marginTop: 16 }}>DOCUMENTARY SUBTITLES · 纪录片字幕</div>
      </AbsoluteFill>
      <Disclaimer />
    </AbsoluteFill>
  );
}
