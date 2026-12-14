// 目录里的第 70 格对应刚才面板中选中的 Keynote。
import React from "react";
import { useCurrentFrame } from "remotion";
import { Headline, SceneShell, color, pop, useFrame } from "@wka/style";
import type { ShotProps } from "@wka/style";

const TOTAL = 140;
const CELL = 56;
const GAP = 16;

export default function S04({ dur, s }: ShotProps) {
  const f = useFrame();
  const frame = useCurrentFrame();
  const cols = 20;
  const gridW = cols * CELL + (cols - 1) * GAP;
  const x0 = f.safe.x + (f.safe.w - gridW) / 2;
  const y0 = f.safe.y + 300;
  return (
    <SceneShell dur={dur}>
      <Headline lines={["一个故事，[140 种]画风"]} style="T02" align="center" rect={{ x: f.safe.x, y: f.safe.y + 60, w: f.safe.w, h: 150 }} at={2} />
      {Array.from({ length: TOTAL }, (_, i) => {
        const p = pop(frame, s.fps, 4 + i * 0.32);
        const lit = i === 69;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x0 + (i % cols) * (CELL + GAP),
              top: y0 + Math.floor(i / cols) * (CELL + GAP),
              width: CELL,
              height: CELL,
              borderRadius: 16,
              background: lit ? color.accent : color.container,
              outline: lit ? "none" : `1px solid ${color.glassEdge}`,
              opacity: Math.min(1, p),
              transform: `scale(${0.6 + 0.4 * p})`,
            }}
          />
        );
      })}
    </SceneShell>
  );
}
