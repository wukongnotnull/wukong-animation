import React from 'react';
import { color, font, useFrame } from '@wka/style';

// 12 seconds at 10 bars per second. Keep the two spoken parts intact during the edit.
const pitch = 12;
const half = 45 * pitch;
const bars = Array.from({ length: 90 }, (_, i) => {
  const x = i % 45;
  const envelope = Math.pow(Math.sin(Math.PI * (x + 0.5) / 45), 0.55);
  const syllable = 0.3 + 0.7 * Math.abs(Math.sin(i * 0.29 + Math.cos(i * 0.4)));
  return 12 + envelope * syllable * (110 + 95 * Math.sin(i * 7.31) ** 2);
});

export function Wave({ zoom, drawn = 1, selection = 0, cut = 0, label = 0, pulse = 0 }) {
  const f = useFrame();
  const gap = 15 * pitch * (1 - cut);
  const edge = half + gap;
  const type = f.type.T07;
  return (
    <svg viewBox="-960 -540 1920 1080" width={f.W} height={f.H} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(0 95) scale(${zoom})`} fontFamily={font.mono} fontSize={type.size} fontWeight={type.weight}>
        <g stroke={color.fgFaint} strokeWidth="2" opacity={drawn}>
          {Array.from({ length: 61 }, (_, i) => {
            const x = i * 24 - 720;
            if (Math.abs(x) > edge) return null;
            return <path key={i} d={`M${x} -170 v${i % 5 ? 9 : 22}`} />;
          })}
        </g>
        {bars.map((h, i) => {
          const x = (i - 44.5) * pitch + (i < 45 ? -gap : gap);
          const height = h * Math.min(1, Math.max(0, drawn * 106 - i));
          return <rect key={i} x={x - 3.5} y={-height / 2} width="7" height={height} rx="3.5" fill={color.fg} />;
        })}
        <path d={`M${-gap} 0 H${gap}`} stroke={color.fgFaint} strokeWidth="4" strokeDasharray="5 8" opacity={drawn} />
        <g opacity={selection}>
          <rect x={-gap} y="-126" width={gap * 2} height="252" rx="12" fill={color.accent} fillOpacity="0.12" stroke={color.accent} strokeWidth="3" />
          {[-gap, gap].map((x, i) => <rect key={i} x={x - 6} y="-39" width="12" height="78" rx="6" fill={color.accent} />)}
        </g>
        <text y="12" textAnchor="middle" fill={color.accent} stroke={color.container} strokeWidth="15" paintOrder="stroke" opacity={label}>03.00 s</text>
        <g opacity={drawn} fill={color.fgSoft}>
          <text x={-edge} y="198">00:00</text>
          <text x={edge} y="198" textAnchor="end">00:{String(Math.round(12 - 3 * cut)).padStart(2, '0')}</text>
        </g>
        <g fill={color.accent} opacity={pulse}>
          <path d="M-12 -145 H12 L0 -128 Z M-12 145 H12 L0 128 Z" />
          <rect x="-1.5" y="-125" width="3" height="250" />
        </g>
      </g>
    </svg>
  );
}
