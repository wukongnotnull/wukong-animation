/* 节奏综艺 · 风格积木 —— 挂在 wk.gameshow 下。依赖 wk.c2d（canvas2d）。
 * 电视答题 / 闯关节目的包装：深紫舞台、放射光束与旋转光芒、灯泡跑马灯边框、霓虹描边大字、
 * 题目卡、A/B/C/D 圆角胶囊选项、倒计时圆环、翻牌记分板、彩带与星星。一切按节拍走。
 * 用法：
 *   const G = wk.gameshow, K = G.palette, b = G.beat(t, 120);
 *   G.backdrop(ctx, s, { rot: t * 0.05, pulse: G.pulse(b.f) });
 *   G.beams(ctx, { x: 960, y: 1180, n: 6, len: 1600, spread: 1.2, sway: Math.sin(t) * 0.2 });
 *   G.marquee(ctx, { x: 110, y: 50, w: 1700, h: 840, r: 40, step: b.half });
 *   G.neon(ctx, '三秒抢答', { x: 960, y: 400, size: 200, color: K.magenta, pop: (i) => wk.seg(t, 1 + i * 0.25, 1.4 + i * 0.25) });
 *   G.option(ctx, { x, y, w, h, letter: 'B', label: '1.1', state: 'picked', pop: 1 });
 *   G.confetti(ctx, { x, y, t: t - 12, n: 120, seed: 3 });
 * 坐标都是画布像素（示范片在 1920×1080 的设计坐标里画，由取景统一缩放）。随机只来自 seed。
 */
(function () {
  'use strict';
  const G = (wk.gameshow = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  G.palette = {
    night: '#140A2E', // 最深的底
    purple: '#2A0F5C', // 舞台紫
    violet: '#5B2BB5', // 光芒、卡片底的亮紫
    magenta: '#FF2E9A',
    cyan: '#21E0F0',
    yellow: '#FFD60A',
    lime: '#7CF25B', // 只用于「答对」
    white: '#FFFFFF',
    bulbOff: '#6B4A1E', // 灭着的灯泡
  };
  const K = G.palette;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  G.rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };

  /** 节拍：t 秒在 bpm 下是第几拍（i）、拍内进度（f 0..1）、第几个半拍（half）。offset 为第一拍的时刻。 */
  G.beat = function (t, bpm, offset = 0) {
    const x = ((t - offset) * bpm) / 60;
    const i = Math.floor(x);
    return { i, f: x - i, half: Math.floor(x * 2), x };
  };
  /** 拍点脉冲：拍上为 1，按指数衰减（k 越大越短）。 */
  G.pulse = (f, k = 6) => Math.exp(-f * k);

  /** 回弹进度（弹出用）。 */
  G.pop = function (k, s = 1.9) {
    const x = wk.clamp(k);
    if (x <= 0) return 0;
    return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
  };

  /**
   * 舞台底：深紫径向底、慢转的放射光芒、LED 墙的细点、地台的反光。pulse 0..1 让中心随拍微微变亮（幅度很小）。
   * @param {{cx?:number, cy?:number, rot?:number, pulse?:number, rays?:number, W?:number, H?:number}} o 设计坐标里的舞台中心
   */
  G.backdrop = function (ctx, s, o = {}) {
    const cx = o.cx ?? 960, cy = o.cy ?? 470, W = o.W ?? 1920, H = o.H ?? 1080;
    const pad = 1400;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1300);
    g.addColorStop(0, '#4A1C9A');
    g.addColorStop(0.45, K.purple);
    g.addColorStop(1, K.night);
    ctx.fillStyle = g;
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
    // 放射光芒：亮紫楔形，慢转
    const n = o.rays ?? 24, rot = o.rot ?? 0;
    ctx.globalAlpha = 0.16 + 0.04 * (o.pulse ?? 0);
    ctx.fillStyle = K.violet;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * TAU, a1 = a0 + (0.5 / n) * TAU;
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 2600, a0, a1);
      ctx.closePath();
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    // LED 墙细点（缓存）
    ctx.drawImage(G.ledWall(W + 800, H + 800), -400, -400);
    // 中心的柔光
    const g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, 700);
    g2.addColorStop(0, G.rgba(K.magenta, 0.16 + 0.05 * (o.pulse ?? 0)));
    g2.addColorStop(1, G.rgba(K.magenta, 0));
    ctx.fillStyle = g2;
    ctx.fillRect(cx - 700, cy - 700, 1400, 1400);
    // 地台：底部一道弧形反光
    const fy = o.floor ?? 930;
    const g3 = ctx.createLinearGradient(0, fy, 0, fy + 200);
    g3.addColorStop(0, '#3A1580');
    g3.addColorStop(1, K.night);
    ctx.fillStyle = g3;
    ctx.beginPath();
    ctx.ellipse(cx, fy + 260, 1500, 280, 0, Math.PI, TAU);
    ctx.lineTo(cx + 1500, H + pad);
    ctx.lineTo(cx - 1500, H + pad);
    ctx.fill();
    ctx.strokeStyle = G.rgba(K.cyan, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, fy + 260, 1500, 280, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.restore();
  };

  /** LED 墙：规则的暗点阵（缓存）。 */
  G.ledWall = function (w, h) {
    return wk.c2d.cached(`gs-led-${w}x${h}`, w, h, (g) => {
      g.fillStyle = 'rgba(255,255,255,0.05)';
      for (let y = 10; y < h; y += 22) for (let x = (y / 22) % 2 ? 21 : 10; x < w; x += 22) { g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
    });
  };

  /**
   * 光束：从一点（通常在台下）射出的几道锥形光，加色叠加，左右摇摆。
   * @param {{x:number, y:number, n:number, len:number, spread:number, sway?:number, width?:number, colors?:string[], alpha?:number, dir?:number}} o dir 为中轴方向（缺省朝上）
   */
  G.beams = function (ctx, o) {
    const n = o.n, cols = o.colors || [K.cyan, K.magenta], dir = o.dir ?? -Math.PI / 2, wd = o.width ?? 0.07;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const a = dir + (n === 1 ? 0 : (i / (n - 1) - 0.5) * o.spread) + (o.sway ?? 0) * (i % 2 ? 1 : -1);
      const col = cols[i % cols.length];
      const ex = o.x + Math.cos(a) * o.len, ey = o.y + Math.sin(a) * o.len;
      const g = ctx.createLinearGradient(o.x, o.y, ex, ey);
      g.addColorStop(0, G.rgba(col, o.alpha ?? 0.32));
      g.addColorStop(1, G.rgba(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(o.x + Math.cos(a + Math.PI / 2) * 8, o.y + Math.sin(a + Math.PI / 2) * 8);
      ctx.lineTo(o.x + Math.cos(a - wd) * o.len, o.y + Math.sin(a - wd) * o.len);
      ctx.lineTo(o.x + Math.cos(a + wd) * o.len, o.y + Math.sin(a + wd) * o.len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  /** 灯泡点位：沿圆角矩形周长等距排布。 */
  function bulbPts(x, y, w, h, r, gap) {
    const L = 2 * (w + h - 4 * r) + TAU * r, n = Math.max(8, Math.round(L / gap)), out = [];
    for (let i = 0; i < n; i++) {
      let d = (i / n) * L;
      const seg = [w - 2 * r, (Math.PI / 2) * r, h - 2 * r, (Math.PI / 2) * r, w - 2 * r, (Math.PI / 2) * r, h - 2 * r, (Math.PI / 2) * r];
      let k = 0;
      while (d > seg[k]) { d -= seg[k]; k++; }
      const arc = (cx, cy, a0) => { const a = a0 + d / r; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
      out.push(
        k === 0 ? [x + r + d, y] : k === 1 ? arc(x + w - r, y + r, -Math.PI / 2) : k === 2 ? [x + w, y + r + d] : k === 3 ? arc(x + w - r, y + h - r, 0)
          : k === 4 ? [x + w - r - d, y + h] : k === 5 ? arc(x + r, y + h - r, Math.PI / 2) : k === 6 ? [x, y + h - r - d] : arc(x + r, y + r, Math.PI),
      );
    }
    return out;
  }
  const bulbCache = new Map();

  /**
   * 跑马灯边框：深色圆角框 + 一圈灯泡；每 step（通常是半拍数）向前跑一格，三个一组亮一个。
   * @param {{x:number, y:number, w:number, h:number, r:number, gap?:number, step:number, size?:number, frame?:string, every?:number, all?:number}} o all 0..1 让全部灯泡一起亮（答对时）
   */
  G.marquee = function (ctx, o) {
    const key = [o.x, o.y, o.w, o.h, o.r, o.gap ?? 44].join(',');
    if (!bulbCache.has(key)) bulbCache.set(key, bulbPts(o.x, o.y, o.w, o.h, o.r, o.gap ?? 44));
    const pts = bulbCache.get(key), sz = o.size ?? 9, ev = o.every ?? 3;
    ctx.save();
    ctx.strokeStyle = o.frame || '#3B1468';
    ctx.lineWidth = sz * 3.4;
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, o.r); ctx.stroke();
    ctx.strokeStyle = G.rgba(K.yellow, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(o.x - sz * 1.7, o.y - sz * 1.7, o.w + sz * 3.4, o.h + sz * 3.4, o.r + sz * 1.7); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(o.x + sz * 1.7, o.y + sz * 1.7, o.w - sz * 3.4, o.h - sz * 3.4, Math.max(2, o.r - sz * 1.7)); ctx.stroke();
    const all = o.all ?? 0;
    pts.forEach(([x, y], i) => {
      const on = Math.max(((i + o.step) % ev + ev) % ev === 0 ? 1 : 0, all);
      if (on > 0.01) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, sz * 2.6);
        g.addColorStop(0, G.rgba(K.yellow, 0.55 * on));
        g.addColorStop(1, G.rgba(K.yellow, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - sz * 2.6, y - sz * 2.6, sz * 5.2, sz * 5.2);
      }
      ctx.fillStyle = on > 0.5 ? '#FFF3B0' : K.bulbOff;
      ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill();
      if (on > 0.5) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x - sz * 0.25, y - sz * 0.25, sz * 0.4, 0, TAU); ctx.fill(); }
    });
    ctx.restore();
  };

  /**
   * 霓虹描边大字：深色字身、彩色粗描边带辉光、白色细芯，逐字回弹弹出。
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, core?:string, fill?:string, family?:string, weight?:string, pop?:number|((i:number)=>number), tracking?:number, tilt?:number, glow?:number}} o
   */
  G.neon = function (ctx, text, o) {
    const chars = [...text], size = o.size, col = o.color || K.magenta;
    ctx.save();
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(size), o.weight || '900');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tr = (o.tracking ?? 0.04) * size;
    const ws = chars.map((c) => ctx.measureText(c).width);
    const total = ws.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    let x = o.x - total / 2;
    chars.forEach((ch, i) => {
      const p = typeof o.pop === 'function' ? o.pop(i) : o.pop ?? 1;
      const cx = x + ws[i] / 2;
      x += ws[i] + tr;
      if (p <= 0) return;
      const sc = G.pop(p);
      ctx.save();
      ctx.translate(cx, o.y + (1 - wk.clamp(p * 1.4)) * size * 0.5);
      ctx.rotate((o.tilt ?? 0) * (i % 2 ? 1 : -1));
      ctx.scale(sc, sc);
      ctx.lineJoin = 'round';
      // 落在背后的厚投影
      ctx.fillStyle = K.night;
      ctx.fillText(ch, size * 0.045, size * 0.06);
      ctx.shadowColor = col;
      ctx.shadowBlur = size * (o.glow ?? 0.18);
      ctx.strokeStyle = col;
      ctx.lineWidth = size * 0.11;
      ctx.strokeText(ch, 0, 0);
      ctx.shadowBlur = 0;
      ctx.fillStyle = o.fill || '#2B0B4E';
      ctx.fillText(ch, 0, 0);
      ctx.strokeStyle = o.core || '#FFFFFF';
      ctx.lineWidth = size * 0.028;
      ctx.strokeText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
    return total;
  };

  /** 圆角胶囊路径。 */
  const capsule = (g, x, y, w, h) => { g.beginPath(); g.roundRect(x, y, w, h, h / 2); };

  /**
   * 题目卡：深紫圆角卡，洋红 → 亮青的描边，题目逐字弹出。
   * @param {{x:number, y:number, w:number, h:number, text:string, size:number, pop?:number, chars?:number, tag?:string, flip?:number, text2?:string}} o flip 0..1 时上下翻面换成 text2
   */
  G.card = function (ctx, o) {
    const p = o.pop ?? 1;
    if (p <= 0) return;
    const sc = G.pop(p), cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    const fl = o.flip ?? 0, sy = Math.abs(Math.cos(fl * Math.PI));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc * Math.max(0.02, sy));
    ctx.translate(-cx, -cy);
    ctx.shadowColor = G.rgba(K.magenta, 0.6);
    ctx.shadowBlur = 40;
    const g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
    g.addColorStop(0, '#3B1680');
    g.addColorStop(1, '#22105A');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 28); ctx.fill();
    ctx.shadowBlur = 0;
    const gs = ctx.createLinearGradient(o.x, 0, o.x + o.w, 0);
    gs.addColorStop(0, K.magenta);
    gs.addColorStop(1, K.cyan);
    ctx.strokeStyle = gs;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = G.rgba(K.white, 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(o.x + 14, o.y + 14, o.w - 28, o.h - 28, 18); ctx.stroke();
    if (o.tag) {
      ctx.font = wk.font('Noto Sans SC', 30, '900');
      const tw = ctx.measureText(o.tag).width + 44;
      ctx.fillStyle = K.yellow;
      capsule(ctx, cx - tw / 2, o.y - 24, tw, 48);
      ctx.fill();
      ctx.fillStyle = K.night;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.tag, cx, o.y + 1);
    }
    const txt = fl > 0.5 && o.text2 ? o.text2 : o.text;
    if (fl > 0.5 && o.text2) G.neon(ctx, txt, { x: cx, y: cy + 6, size: o.size * 1.25, color: K.lime, glow: 0.14 });
    else {
      const chars = [...txt], n = o.chars ?? chars.length;
      ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(txt).width;
      let x = cx - tw / 2;
      chars.forEach((ch, i) => {
        const w = ctx.measureText(ch).width, k = wk.clamp(n - i);
        if (k > 0) {
          ctx.save();
          ctx.translate(x + w / 2, cy + 4);
          const s2 = G.pop(k);
          ctx.scale(s2, s2);
          ctx.fillStyle = K.white;
          ctx.textAlign = 'center';
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        }
        x += w;
      });
    }
    ctx.restore();
  };

  /**
   * 选项胶囊：左侧字母圆章 + 选项文字。state：idle 常态、hot 按拍高亮、picked 已锁定（黄）、right 答对（绿）、dim 变暗。
   * @param {{x:number, y:number, w:number, h:number, letter:string, label:string, state?:string, from?:string, k?:number, pop?:number, glow?:number, check?:number}} o
   *   from + k：从 from 状态过渡到 state（k 0..1）；check 0..1 为答对时的勾
   */
  G.option = function (ctx, o) {
    const p = o.pop ?? 1;
    if (p <= 0) return;
    // 状态过渡：先画旧状态，再按 k 叠上新状态（亮度大变时不一帧跳过去）
    if (o.from && (o.k ?? 1) < 1) {
      G.option(ctx, { ...o, state: o.from, from: null, check: 0 });
      ctx.save();
      ctx.globalAlpha *= wk.clamp(o.k);
      G.option(ctx, { ...o, from: null });
      ctx.restore();
      return;
    }
    const st = o.state || 'idle', sc = G.pop(p), cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    const base = { idle: K.cyan, hot: K.cyan, picked: K.yellow, right: K.lime, dim: '#6E5A9E' }[st];
    const bg = { idle: '#2A1063', hot: '#3D1A8A', picked: K.yellow, right: K.lime, dim: '#24104F' }[st];
    const ink = st === 'picked' || st === 'right' ? K.night : st === 'dim' ? '#9C8CC4' : K.white;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.translate(-cx, -cy);
    ctx.globalAlpha *= wk.clamp(p * 3);
    const gl = o.glow ?? (st === 'hot' ? 0.7 : st === 'picked' || st === 'right' ? 1 : 0.35);
    ctx.shadowColor = base;
    ctx.shadowBlur = 10 + 26 * gl;
    ctx.fillStyle = bg;
    capsule(ctx, o.x, o.y, o.w, o.h);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = base;
    ctx.lineWidth = 6;
    ctx.stroke();
    // 字母圆章
    const r = o.h * 0.36, lx = o.x + o.h * 0.5;
    ctx.fillStyle = st === 'picked' || st === 'right' ? K.night : base;
    ctx.beginPath(); ctx.arc(lx, cy, r, 0, TAU); ctx.fill();
    ctx.font = wk.font('Inter', Math.round(r * 1.25), '900');
    ctx.fillStyle = st === 'picked' || st === 'right' ? base : K.night;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.letter, lx, cy + r * 0.06);
    ctx.font = wk.font(/[\u4e00-\u9fff]/.test(o.label) ? 'Noto Sans SC' : 'Inter', Math.round(o.h * 0.44), '800');
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.fillText(o.label, o.x + o.h * 1.05, cy + 2);
    // 答对的勾
    if ((o.check ?? 0) > 0) {
      const k = o.check, ckx = o.x + o.w - o.h * 0.6, s2 = G.pop(wk.clamp(k * 1.5));
      ctx.save();
      ctx.translate(ckx, cy);
      ctx.scale(s2, s2);
      ctx.fillStyle = K.night;
      ctx.beginPath(); ctx.arc(0, 0, o.h * 0.32, 0, TAU); ctx.fill();
      ctx.strokeStyle = K.lime;
      ctx.lineWidth = o.h * 0.08;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-o.h * 0.14, 0); ctx.lineTo(-o.h * 0.03, o.h * 0.11); ctx.lineTo(o.h * 0.16, -o.h * 0.12); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  /**
   * 倒计时圆环：外圈刻度、剩余弧（亮青 → 最后一秒洋红）、中心数字。left 0..1 为剩余比例，num 为显示的数。
   * @param {{x:number, y:number, r:number, left:number, num:string|number, pop?:number, tick?:number, warn?:boolean}} o tick 0..1 为每秒跳字时的回弹
   */
  G.ring = function (ctx, o) {
    const p = o.pop ?? 1;
    if (p <= 0) return;
    const sc = G.pop(p), col = o.warn ? K.magenta : K.cyan;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#1E0B45';
    ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = G.rgba(K.white, 0.18);
    ctx.lineWidth = o.r * 0.14;
    ctx.beginPath(); ctx.arc(0, 0, o.r * 0.8, 0, TAU); ctx.stroke();
    ctx.shadowColor = col;
    ctx.shadowBlur = o.r * 0.25;
    ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    if (o.left > 0.002) { ctx.beginPath(); ctx.arc(0, 0, o.r * 0.8, -Math.PI / 2, -Math.PI / 2 + TAU * o.left); ctx.stroke(); }
    ctx.shadowBlur = 0;
    // 外圈刻度
    ctx.strokeStyle = K.yellow;
    ctx.lineWidth = o.r * 0.03;
    ctx.lineCap = 'butt';
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU, r0 = o.r * (i % 5 ? 0.95 : 0.92);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * o.r, Math.sin(a) * o.r); ctx.stroke();
    }
    const tk = 1 + 0.25 * Math.exp(-(o.tick ?? 1) * 5) * (o.tick === undefined ? 0 : 1);
    ctx.scale(tk, tk);
    ctx.font = wk.font('Inter', Math.round(o.r * 0.82), '900');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = o.warn ? K.magenta : K.white;
    ctx.fillText(String(o.num), 0, o.r * 0.05);
    ctx.restore();
  };

  /**
   * 翻牌记分板：几张翻牌数字，每张从 from 翻到 to（上半片往下折）。k(i) 0..1 为第 i 张的翻动进度。
   * @param {{x:number, y:number, w:number, h:number, from:string, to:string, k:(i:number)=>number, label?:string, pop?:number}} o w/h 为单张牌的尺寸
   */
  G.score = function (ctx, o) {
    const n = o.to.length, gap = o.w * 0.12, p = o.pop ?? 1;
    if (p <= 0) return;
    const total = n * o.w + (n - 1) * gap, sc = G.pop(p);
    ctx.save();
    ctx.translate(o.x, o.y + o.h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-o.x, -(o.y + o.h / 2));
    // 底座
    ctx.fillStyle = '#1E0B45';
    ctx.strokeStyle = K.yellow;
    ctx.lineWidth = 5;
    const px = o.x - total / 2 - 24, py = o.y - 24 - (o.label ? 54 : 0), pw = total + 48, ph = o.h + 48 + (o.label ? 54 : 0);
    ctx.shadowColor = G.rgba(K.yellow, 0.5);
    ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 20); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    if (o.label) {
      ctx.font = wk.font('Noto Sans SC', 34, '900');
      ctx.fillStyle = K.yellow;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.label, o.x, py + 42);
    }
    for (let i = 0; i < n; i++) {
      const x = o.x - total / 2 + i * (o.w + gap), y = o.y, k = wk.clamp(o.k(i));
      const a = o.from[i] ?? '0', b = o.to[i];
      const half = (ch, top, sy = 1) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, top ? y : y + o.h / 2, o.w, o.h / 2);
        ctx.clip();
        ctx.translate(0, y + o.h / 2);
        ctx.scale(1, sy);
        ctx.translate(0, -(y + o.h / 2));
        ctx.fillStyle = top ? '#F4F0FF' : '#E2DAF7';
        ctx.beginPath(); ctx.roundRect(x, y, o.w, o.h, 10); ctx.fill();
        ctx.font = wk.font('Inter', Math.round(o.h * 0.78), '900');
        ctx.fillStyle = K.purple;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, x + o.w / 2, y + o.h * 0.53);
        ctx.restore();
      };
      // 静止的上半（新）与下半（旧），翻动的一片在中间
      half(k > 0 ? b : a, true);
      half(k >= 1 ? b : a, false);
      if (k > 0 && k < 1) {
        if (k < 0.5) half(a, true, Math.cos(k * Math.PI));
        else half(b, false, -Math.cos(k * Math.PI));
      }
      ctx.fillStyle = K.night;
      ctx.fillRect(x, y + o.h / 2 - 1.5, o.w, 3);
    }
    ctx.restore();
  };

  /**
   * 彩带：从一点喷出的彩色纸片（长条与星星），受阻力与重力，翻转飘落。t 为喷出后经过的秒数。
   * @param {{x:number, y:number, t:number, n:number, seed:number, dir?:number, spread?:number, speed?:number, gravity?:number, size?:number, colors?:string[], stars?:number}} o
   */
  G.confetti = function (ctx, o) {
    if (o.t <= 0) return;
    const r = wk.rng(o.seed), cols = o.colors || [K.magenta, K.cyan, K.yellow, K.white, K.lime];
    const dir = o.dir ?? -Math.PI / 2, spr = o.spread ?? 1.0, sp = o.speed ?? 1500, gv = o.gravity ?? 260, sz = o.size ?? 16, drag = 2.4;
    ctx.save();
    for (let i = 0; i < o.n; i++) {
      const a = dir + (r() - 0.5) * spr, v = sp * (0.45 + 0.55 * r()), col = cols[Math.floor(r() * cols.length)];
      const kind = r() < (o.stars ?? 0.15) ? 'star' : 'strip', ph = r() * TAU, spin = 4 + r() * 8, wob = 20 + r() * 40, d0 = r() * 0.08;
      const t = o.t - d0;
      if (t <= 0) continue;
      const e = (1 - Math.exp(-drag * t)) / drag;
      const x = o.x + Math.cos(a) * v * e + Math.sin(t * 3 + ph) * wob * wk.clamp(t);
      const y = o.y + Math.sin(a) * v * e + (gv / drag) * (t - e);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ph + t * spin * 0.5);
      ctx.fillStyle = col;
      if (kind === 'strip') {
        ctx.scale(1, Math.cos(t * spin + ph));
        ctx.fillRect(-sz * 0.5, -sz * 0.25, sz, sz * 0.5);
      } else {
        G.starPath(ctx, 0, 0, sz * 0.7, sz * 0.3, 5);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  };

  /** 星形路径（n 角）。 */
  G.starPath = function (ctx, x, y, R, r, n = 5) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i / (n * 2)) * TAU, rr = i % 2 ? r : R;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  };

  /**
   * 闪星：在给定点位上，按 k 0..1 依次闪一下（放大再缩回），四角星带辉光。
   * @param {{pts:number[][], k:(i:number)=>number, size:number, color?:string}} o
   */
  G.twinkle = function (ctx, o) {
    ctx.save();
    o.pts.forEach(([x, y], i) => {
      const k = o.k(i);
      if (k <= 0 || k >= 1) return;
      const s = Math.sin(k * Math.PI) * o.size;
      ctx.fillStyle = o.color || K.white;
      ctx.shadowColor = o.color || K.yellow;
      ctx.shadowBlur = s * 0.8;
      G.starPath(ctx, x, y, s, s * 0.16, 4);
      ctx.fill();
    });
    ctx.restore();
  };

  /**
   * 节拍灯条：一排竖条按拍子跳动（拍上最高，随后回落），高度带一点平滑噪声；颜色从洋红到亮青。
   * @param {{x:number, y:number, w:number, h:number, n:number, t:number, f:number, seed?:number, amp?:number}} o f 为拍内进度（G.beat 的 f）
   */
  G.eq = function (ctx, o) {
    const nz = wk.noise(o.seed ?? 5), bw = o.w / o.n, pl = G.pulse(o.f, 4), amp = o.amp ?? 1;
    ctx.save();
    for (let i = 0; i < o.n; i++) {
      const c = Math.abs(i - (o.n - 1) / 2) / (o.n / 2);
      const v = wk.clamp((0.25 + 0.35 * (nz.n2(i * 0.35, o.t * 1.6) * 0.5 + 0.5) + 0.4 * pl * (1 - c * 0.6)) * amp);
      const segs = Math.round(v * 6);
      for (let j = 0; j < 6; j++) {
        const on = j < segs;
        ctx.fillStyle = on ? (j >= 5 ? K.yellow : i % 2 ? K.cyan : K.magenta) : 'rgba(255,255,255,0.07)';
        ctx.beginPath();
        ctx.roundRect(o.x + i * bw + bw * 0.14, o.y + o.h - ((j + 1) * o.h) / 6 + 2, bw * 0.72, o.h / 6 - 4, 3);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  /** 节目牌角标：小号霓虹节目名 + 期数胶囊（左上角）。 */
  G.badge = function (ctx, o) {
    G.neon(ctx, o.text, { x: o.x, y: o.y, size: o.size, color: o.color || K.magenta, glow: 0.12 });
  };

  /** 取景：以 (cx, cy) 为中心放大 zoom 倍后执行 draw()。 */
  G.view = function (ctx, s, v, draw) {
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw();
    ctx.restore();
  };
})();
