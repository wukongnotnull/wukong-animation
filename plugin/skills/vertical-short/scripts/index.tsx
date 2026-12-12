// 竖屏短视频积木：镜头里 import { … } from '@wka/style'。用法见 ../TECH.md。
// 节奏快、字大、信息一屏一条：顶部分段进度条、逐词高亮的大字幕、弹出的贴纸图标、结尾行动提示。时间按秒写。
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, Easing } from "remotion";

export interface ShotInfo {
  id: string; W: number; H: number; designW: number; designH: number;
  aspect: string; orientation: "landscape" | "portrait" | "square";
  fps: number; seed: number; duration: number; start: number;
}
export interface ShotProps { dur: number; s: ShotInfo }

export const color = { bg0: "#FF7A45", bg1: "#FF3D77", ink: "#16131A", white: "#FFFFFF", hi: "#FFE14D", soft: "rgba(255,255,255,0.82)", card: "#FFFFFF" };
export const font = { head: "'Noto Sans SC', 'PingFang SC', sans-serif", latin: "'Inter', 'Helvetica', sans-serif" };

export function useSec(s: ShotInfo): number { return useCurrentFrame() / s.fps; }
const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
/** 弹出：0→1 带回弹。 */
export function pop(t: number, at: number, d = 0.35): number { return interpolate(t, [at, at + d], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) }); }
export function fadeIn(t: number, at: number, d = 0.25): number { return interpolate(t, [at, at + d], [0, 1], clamp); }

/** 背景：斜向渐变，缓慢流动（按全片时间，镜头之间连续）。 */
export function Bg({ s, t }: { s: ShotInfo; t: number }) {
  const g = s.start + t, a = 160 + 20 * Math.sin(g * 0.6);
  return <AbsoluteFill style={{ background: `linear-gradient(${a}deg, ${color.bg0}, ${color.bg1})` }} />;
}

/** 顶部分段进度条：n 段，按全片时间填满。 */
export function Progress({ s, t, total, n }: { s: ShotInfo; t: number; total: number; n: number }) {
  const g = s.start + t, seg = total / n;
  return (
    <div style={{ position: "absolute", top: 70, left: 60, right: 60, display: "flex", gap: 14 }}>
      {Array.from({ length: n }).map((_, i) => {
        const k = Math.min(1, Math.max(0, (g - i * seg) / seg));
        return <div key={i} style={{ flex: 1, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.35)", overflow: "hidden" }}><div style={{ width: `${k * 100}%`, height: "100%", background: color.white }} /></div>;
      })}
    </div>
  );
}

/** 编号标签：如「技巧 1」。 */
export function Tag({ t, text, at = 0 }: { t: number; text: string; at?: number }) {
  const k = pop(t, at);
  return <div style={{ alignSelf: "center", transform: `scale(${k})`, background: color.ink, color: color.hi, fontFamily: font.head, fontWeight: 900, fontSize: 52, padding: "14px 36px", borderRadius: 999, letterSpacing: 4 }}>{text}</div>;
}

/**
 * 大字幕：words 是 [[词, 入点], …]（秒），词按入点依次弹出，当前词用黄底高亮；
 * 一行放不下会自动换行，字号按竖屏设计（1080 宽）。
 */
export function Caption({ t, words, size = 136, hiLast = true }: { t: number; words: [string, number][]; size?: number; hiLast?: boolean }) {
  let cur = -1; words.forEach(([, at], i) => { if (t >= at) cur = i; });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px 18px", padding: "0 70px", textAlign: "center" }}>
      {words.map(([w, at], i) => {
        const k = pop(t, at, 0.25), on = hiLast && i === cur;
        return <span key={i} style={{ display: "inline-block", fontFamily: font.head, fontWeight: 900, fontSize: size, lineHeight: 1.2, color: on ? color.ink : color.white, background: on ? color.hi : "transparent", padding: "0 14px", borderRadius: 16, transform: `scale(${k}) rotate(${on ? -2 : 0}deg)`, opacity: Math.min(1, k * 2), textShadow: on ? "none" : "0 6px 0 rgba(0,0,0,0.18)" }}>{w}</span>;
      })}
    </div>
  );
}

/** 贴纸：白色圆角卡片里放一个图标，弹出后轻轻摇摆。 */
export function Sticker({ t, at = 0, size = 480, children }: { t: number; at?: number; size?: number; children: React.ReactNode }) {
  const k = pop(t, at, 0.4), wob = Math.sin((t - at) * 4) * 3 * Math.min(1, Math.max(0, t - at));
  return <div style={{ alignSelf: "center", width: size, height: size, borderRadius: size * 0.22, background: color.card, boxShadow: "0 24px 0 rgba(0,0,0,0.15)", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${k}) rotate(${wob - 4}deg)` }}>{children}</div>;
}

/** 图标：电池（level 0..1，低电量变红）。 */
export function Battery({ level, size = 300 }: { level: number; size?: number }) {
  const c = level < 0.25 ? "#FF3B30" : level < 0.5 ? "#FFB020" : "#2EC56A";
  return (
    <svg width={size} height={size * 0.56} viewBox="0 0 200 112">
      <rect x="6" y="6" width="170" height="100" rx="20" fill="none" stroke={color.ink} strokeWidth="10" />
      <rect x="180" y="38" width="14" height="36" rx="5" fill={color.ink} />
      <rect x="20" y="20" width={Math.max(0, 142 * level)} height="72" rx="10" fill={c} />
    </svg>
  );
}
/** 图标：亮度滑块（k 0..1 滑块位置）。 */
export function Brightness({ k, size = 330 }: { k: number; size?: number }) {
  const r = 26 + 10 * k;
  return (
    <svg width={size} height={size} viewBox="0 0 240 240">
      <g transform="translate(120 92)">{Array.from({ length: 8 }).map((_, i) => { const a = (i / 8) * Math.PI * 2; return <line key={i} x1={Math.cos(a) * (r + 14)} y1={Math.sin(a) * (r + 14)} x2={Math.cos(a) * (r + 30)} y2={Math.sin(a) * (r + 30)} stroke={color.ink} strokeWidth="10" strokeLinecap="round" />; })}<circle r={r} fill={color.hi} stroke={color.ink} strokeWidth="10" /></g>
      <rect x="30" y="186" width="180" height="16" rx="8" fill="#E6E2EA" /><rect x="30" y="186" width={180 * k} height="16" rx="8" fill={color.ink} />
      <circle cx={30 + 180 * k} cy="194" r="20" fill={color.white} stroke={color.ink} strokeWidth="8" />
    </svg>
  );
}
/** 图标：开关（on 0..1）。 */
export function Toggle({ on, size = 330 }: { on: number; size?: number }) {
  const bg = on > 0.5 ? "#C9C4CF" : "#2EC56A";
  return (
    <svg width={size} height={size * 0.6} viewBox="0 0 240 144">
      <rect x="10" y="22" width="220" height="100" rx="50" fill={bg} stroke={color.ink} strokeWidth="10" />
      <circle cx={70 + 100 * (1 - on)} cy="72" r="36" fill={color.white} stroke={color.ink} strokeWidth="10" />
    </svg>
  );
}
/** 图标：闪电。 */
export function Bolt({ size = 200 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 200 200"><path d="M118 10 L40 116 H96 L80 190 L162 80 H104 Z" fill={color.hi} stroke={color.ink} strokeWidth="10" strokeLinejoin="round" /></svg>;
}

/** 行动提示：底部一颗按钮形状的标签。 */
export function CTA({ t, text, at = 0 }: { t: number; text: string; at?: number }) {
  const k = pop(t, at, 0.4), pulse = 1 + 0.04 * Math.sin(Math.max(0, t - at - 0.4) * 8);
  return <div style={{ alignSelf: "center", transform: `scale(${k * pulse})`, background: color.white, color: color.bg1, fontFamily: font.head, fontWeight: 900, fontSize: 56, padding: "22px 60px", borderRadius: 999, boxShadow: "0 14px 0 rgba(0,0,0,0.15)" }}>{text}</div>;
}

/** 每个镜头的外层：流动的背景。 */
export function ShotRoot({ s, children }: { dur: number; s: ShotInfo; children: React.ReactNode }) {
  const f = useCurrentFrame();
  return <AbsoluteFill><Bg s={s} t={f / s.fps} />{children}</AbsoluteFill>;
}
