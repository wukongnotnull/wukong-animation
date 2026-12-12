// 纪录片字幕积木：镜头里 import { … } from '@wka/style'。用法见 ../TECH.md。
// 克制的纪录片包装——章节卡、地点与时间标、人物条、居中字幕、缓推的画面与细颗粒。所有时间都按秒写，用 s.fps 换帧。
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, Easing } from "remotion";

export interface ShotInfo {
  id: string; W: number; H: number; designW: number; designH: number;
  aspect: string; orientation: "landscape" | "portrait" | "square";
  fps: number; seed: number; duration: number; start: number;
}
export interface ShotProps { dur: number; s: ShotInfo }

export const color = { ink: "#0E0F10", paper: "#F1ECE2", sub: "#FFFFFF", mute: "rgba(241,236,226,0.65)", accent: "#D9A441", line: "rgba(241,236,226,0.85)" };
export const font = { title: "'ZCOOL XiaoWei', 'Songti SC', serif", body: "'Noto Sans SC', 'PingFang SC', sans-serif", latin: "'Inter', 'Helvetica', sans-serif" };

/** 当前镜头内的秒数。 */
export function useSec(s: ShotInfo): number { return useCurrentFrame() / s.fps; }

/** 0→1 的淡入淡出：在 [a, a+d] 淡入，在 [b-d, b] 淡出（秒）。 */
export function fade(t: number, a: number, b = Infinity, d = 0.5): number {
  const i = interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const o = b === Infinity ? 1 : interpolate(t, [b - d, b], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return Math.min(i, o);
}
/** 线性插值并夹在区间内，带缓动。 */
export function tween(t: number, a: number, b: number, from: number, to: number): number {
  return interpolate(t, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) });
}

/** 缓推：子元素随时间慢慢放大并平移（Ken Burns）。 */
export function KenBurns({ t, dur, from = 1, to = 1.08, pan = [0, 0], children }: { t: number; dur: number; from?: number; to?: number; pan?: [number, number]; children: React.ReactNode }) {
  const k = Math.min(1, Math.max(0, t / dur)), sc = from + (to - from) * k;
  return <AbsoluteFill style={{ transform: `translate(${pan[0] * k}px, ${pan[1] * k}px) scale(${sc})`, transformOrigin: "50% 50%" }}>{children}</AbsoluteFill>;
}

/** 细颗粒与暗角：SVG 噪声，每 2 帧换一次种子。 */
export function Grain({ s, amount = 0.12 }: { s: ShotInfo; amount?: number }) {
  const f = useCurrentFrame(), seed = (Math.floor(f / 2) % 17) + 1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${s.W} ${s.H}`} preserveAspectRatio="none" style={{ position: "absolute", inset: 0, opacity: amount, mixBlendMode: "overlay" }}>
        <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter={`url(#g${seed})`} />
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
    </AbsoluteFill>
  );
}

/** 章节卡：小号章节号 + 衬线大标题 + 一条金色细线。 */
export function Chapter({ t, no, title, sub, at = 0.3 }: { t: number; no: string; title: string; sub?: string; at?: number }) {
  const a = fade(t, at, Infinity, 0.8), line = tween(t, at + 0.3, at + 1.3, 0, 1);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", color: color.paper, opacity: a }}>
      <div style={{ fontFamily: font.latin, fontWeight: 600, fontSize: 28, letterSpacing: 10, color: color.accent }}>{no}</div>
      <div style={{ fontFamily: font.title, fontSize: 132, marginTop: 18, letterSpacing: 16, transform: `translateY(${(1 - a) * 16}px)` }}>{title}</div>
      <div style={{ width: 260 * line, height: 2, background: color.accent, marginTop: 26 }} />
      {sub ? <div style={{ fontFamily: font.body, fontSize: 30, marginTop: 22, color: color.mute, letterSpacing: 4 }}>{sub}</div> : null}
    </AbsoluteFill>
  );
}

/** 地点与时间标：左下角两行，左边一条细竖线。 */
export function Locator({ t, place, time, at = 0.6, portrait = false }: { t: number; place: string; time: string; at?: number; portrait?: boolean }) {
  const a = fade(t, at, Infinity, 0.6);
  return (
    <div style={{ position: "absolute", left: portrait ? 64 : 96, bottom: portrait ? 360 : 120, opacity: a, borderLeft: `3px solid ${color.accent}`, paddingLeft: 22, transform: `translateX(${(1 - a) * -20}px)` }}>
      <div style={{ fontFamily: font.body, fontWeight: 700, fontSize: 40, color: color.paper, letterSpacing: 4 }}>{place}</div>
      <div style={{ fontFamily: font.latin, fontWeight: 500, fontSize: 24, color: color.mute, letterSpacing: 6, marginTop: 8 }}>{time}</div>
    </div>
  );
}

/** 人物条：名字 + 身份，从左侧滑入。 */
export function LowerThird({ t, name, role, at = 0.5, out = Infinity, portrait = false }: { t: number; name: string; role: string; at?: number; out?: number; portrait?: boolean }) {
  const a = fade(t, at, out, 0.5), w = tween(t, at, at + 0.6, 0, 1);
  return (
    <div style={{ position: "absolute", left: portrait ? 64 : 120, bottom: portrait ? 520 : 260, opacity: a }}>
      <div style={{ height: 3, width: 120 * w, background: color.accent, marginBottom: 14 }} />
      <div style={{ fontFamily: font.body, fontWeight: 800, fontSize: 52, color: color.paper, letterSpacing: 6 }}>{name}</div>
      <div style={{ fontFamily: font.body, fontWeight: 500, fontSize: 28, color: color.mute, letterSpacing: 3, marginTop: 6 }}>{role}</div>
    </div>
  );
}

/** 居中字幕：一行或两行，底部安全区内，带浅阴影；lines 按 [文字, 入点, 出点]（秒）依次出现。 */
export function Subtitle({ t, lines, portrait = false }: { t: number; lines: [string, number, number][]; portrait?: boolean }) {
  const cur = lines.find(([, a, b]) => t >= a && t < b);
  if (!cur) return null;
  const a = fade(t, cur[1], cur[2], 0.18);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: portrait ? 260 : 70 }}>
      <div style={{ opacity: a, fontFamily: font.body, fontWeight: 600, fontSize: portrait ? 48 : 44, color: color.sub, textShadow: "0 2px 8px rgba(0,0,0,0.8)", letterSpacing: 2, maxWidth: "80%", textAlign: "center", lineHeight: 1.5 }}>{cur[0]}</div>
    </AbsoluteFill>
  );
}

/** 「虚构」角标。 */
export function Disclaimer({ text = "人物与地点为虚构" }: { text?: string }) {
  return <div style={{ position: "absolute", right: 48, top: 40, fontFamily: font.body, fontSize: 22, color: color.mute, letterSpacing: 2 }}>{text}</div>;
}

/** 黄昏海岬与灯塔（SVG 绘制的画面，代替实拍素材）。light 0..1 灯亮。 */
export function Headland({ s, t, light = 0 }: { s: ShotInfo; t: number; light?: number }) {
  const W = s.W, H = s.H, hx = W * 0.62, base = H * 0.62, beam = (t * 0.6) % 1;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1E2A44" /><stop offset="0.55" stopColor="#B86B55" /><stop offset="0.75" stopColor="#E7B07A" /></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3A4660" /><stop offset="1" stopColor="#121826" /></linearGradient>
        <radialGradient id="lamp"><stop offset="0" stopColor="#FFF4C8" stopOpacity="1" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={W} height={H * 0.72} fill="url(#sky)" />
      <rect y={H * 0.7} width={W} height={H * 0.3} fill="url(#sea)" />
      {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={((i * 137 + t * 20) % (W + 200)) - 100} y={H * (0.74 + (i % 5) * 0.045)} width={60 + (i % 3) * 40} height={2} fill="rgba(231,176,122,0.35)" />)}
      <path d={`M ${W * 0.35} ${H} L ${W * 0.42} ${base + 40} Q ${W * 0.55} ${base - 10} ${hx + 30} ${base} L ${W * 0.9} ${base + 60} L ${W} ${H * 0.8} L ${W} ${H} Z`} fill="#0B0E14" />
      <rect x={hx - 22} y={base - 260} width={44} height={260} fill="#0B0E14" />
      <rect x={hx - 30} y={base - 290} width={60} height={34} fill="#0B0E14" />
      <path d={`M ${hx - 36} ${base - 290} L ${hx} ${base - 330} L ${hx + 36} ${base - 290} Z`} fill="#0B0E14" />
      {light > 0 ? (
        <g opacity={light}>
          <circle cx={hx} cy={base - 273} r={70} fill="url(#lamp)" />
          <path d={`M ${hx} ${base - 273} L ${hx + (beam < 0.5 ? 1 : -1) * W * 0.9} ${base - 330} L ${hx + (beam < 0.5 ? 1 : -1) * W * 0.9} ${base - 210} Z`} fill="rgba(255,236,170,0.10)" />
        </g>
      ) : null}
    </svg>
  );
}

/** 木桌上的旧照片（SVG），配一句手写注记。 */
export function OldPhoto({ s, caption }: { s: ShotInfo; caption: string }) {
  const W = s.W, H = s.H, portrait = s.orientation === "portrait", pw = Math.min(W * (portrait ? 0.8 : 0.42), 820), ph = pw * 0.68, x = portrait ? (W - pw) / 2 : W * 0.6 - pw / 2, y = (H - ph) / 2 - (portrait ? 160 : 70);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      <rect width={W} height={H} fill="#3A2A1E" />
      {Array.from({ length: 40 }).map((_, i) => <rect key={i} y={(i * H) / 40} width={W} height={2} fill="rgba(0,0,0,0.12)" />)}
      <g transform={`rotate(-3 ${W / 2} ${H / 2})`}>
        <rect x={x - 24} y={y - 24} width={pw + 48} height={ph + 110} fill="#EFE6D2" />
        <rect x={x} y={y} width={pw} height={ph} fill="#6E6456" />
        <rect x={x} y={y + ph * 0.62} width={pw} height={ph * 0.38} fill="#4E4840" />
        <rect x={x + pw * 0.6} y={y + ph * 0.2} width={pw * 0.05} height={ph * 0.44} fill="#2E2A26" />
        <rect x={x + pw * 0.58} y={y + ph * 0.15} width={pw * 0.09} height={ph * 0.07} fill="#2E2A26" />
        <circle cx={x + pw * 0.32} cy={y + ph * 0.5} r={ph * 0.06} fill="#2E2A26" />
        <rect x={x + pw * 0.3} y={y + ph * 0.55} width={ph * 0.05} height={ph * 0.12} fill="#2E2A26" />
        <text x={x + 10} y={y + ph + 70} fontFamily={font.title} fontSize={40} fill="#5A4A38">{caption}</text>
      </g>
    </svg>
  );
}

/** 每个镜头的外层：黑底、内容、颗粒。 */
export function ShotRoot({ s, children }: { dur: number; s: ShotInfo; children: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: color.ink }}>
      {children}
      <Grain s={s} />
    </AbsoluteFill>
  );
}
