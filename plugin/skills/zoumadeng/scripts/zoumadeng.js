/* 走马灯 · 风格积木 —— 挂在 wk.zoumadeng 下。依赖 wk.c2d（canvas2d）。
 * 走马灯的画面：夜里一盏纸灯，烛火把里层转轮上的剪影投到灯纸上，剪影绕着灯一圈圈"跑"。
 * 剪影先画成一整圈宽的条带（缓存），再按圆柱映射到灯纸上：中间清楚、两侧压窄变淡。
 * 尺寸按 1080p 设计，传 u: s.u 换算。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const Z = (wk.zoumadeng = {});

  /** 夜色 + 灯纸 + 剪影（STYLE.md「2. 色彩」） */
  Z.palette = {
    night: '#140D0A', // 夜
    nightGlow: '#3A2414', // 灯光照亮的夜
    paper: '#F4D498', // 灯纸（亮处）
    paperEdge: '#C98A45', // 灯纸（侧面）
    shadow: '#3B1D0E', // 剪影
    red: '#A8241C', // 灯帽、流苏
    gold: '#DDA94A', // 描金、题字
  };
  const P = Z.palette;
  const TAU = Math.PI * 2;

  // ───────────── 夜 · 技法「夜色」 ─────────────

  /** 夜色背景（缓存）：深褐黑、四角更暗，远处几点暖色虚光。每帧第一句。 */
  Z.night = function (ctx, s, seed = 4) {
    const img = C.cached(`zmd-night:${s.W}x${s.H}:${seed}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.night;
      g.fillRect(0, 0, w, h);
      const r = wk.rng(seed);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) {
        const x = r() * w, y = r.range(0.1, 0.9) * h, rr = r.range(10, 34) * (s.u || 1);
        const gr = g.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, C.rgba(P.gold, r.range(0.05, 0.14)));
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      g.globalCompositeOperation = 'source-over';
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.6)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────── 剪影 · 技法「马」「骑手」「飞鸟」 ─────────────

  function fillPoly(g, pts) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  }

  /**
   * 一匹奔马（带骑手），剪影。phase 0..1 是一个步态周期：腿的位置随之变化。
   * @param {CanvasRenderingContext2D} g
   * @param {number} x @param {number} y 马蹄着地线上的马身中点
   * @param {number} S 尺度（马身长约 2.4S）
   * @param {number} phase
   * @param {{rider?: 'spear'|'flag'|null}} [o]
   */
  Z.horse = function (g, x, y, S, phase, o = {}) {
    const T = (px, py) => [x + px * S, y - py * S];
    const lift = Math.sin(phase * TAU) * 0.06;
    g.save();
    g.translate(0, -lift * S);
    // 身
    g.beginPath();
    g.ellipse(...T(0, 1.15), 1.05 * S, 0.42 * S, -0.05, 0, TAU);
    g.fill();
    // 颈与头（朝左）
    fillPoly(g, [T(-0.7, 1.35), T(-1.15, 2.0), T(-1.55, 2.05), T(-1.62, 1.86), T(-1.25, 1.66), T(-0.95, 1.15)]);
    fillPoly(g, [T(-1.18, 2.0), T(-1.08, 2.22), T(-1.0, 2.0)]); // 耳
    // 鬃
    fillPoly(g, [T(-0.75, 1.5), T(-1.0, 2.0), T(-1.15, 2.05), T(-0.9, 1.45)]);
    // 尾
    fillPoly(g, [T(0.95, 1.35), T(1.55, 1.25 + lift * 3), T(1.65, 0.95 + lift * 3), T(1.0, 1.1)]);
    // 腿：前后两对，随 phase 前后摆
    const legs = [[-0.65, 0], [-0.45, 0.5], [0.6, 0.25], [0.8, 0.75]];
    g.lineCap = 'round';
    g.lineWidth = 0.17 * S;
    g.strokeStyle = g.fillStyle;
    for (const [lx, off] of legs) {
      const a = Math.sin((phase + off) * TAU) * 0.6;
      const kx = lx + Math.sin(a) * 0.35, ky = 0.5 + (1 - Math.cos(a)) * 0.1;
      const fx = kx + Math.sin(a * 1.4) * 0.3, fy = 0.02 + Math.max(0, Math.sin((phase + off) * TAU)) * 0.25;
      g.beginPath();
      g.moveTo(...T(lx, 1.0));
      g.lineTo(...T(kx, ky));
      g.lineTo(...T(fx, fy));
      g.stroke();
    }
    // 骑手
    if (o.rider !== null) {
      fillPoly(g, [T(-0.25, 1.45), T(-0.05, 2.25), T(0.2, 2.25), T(0.25, 1.45)]); // 身
      g.beginPath();
      g.arc(...T(0.05, 2.45), 0.19 * S, 0, TAU);
      g.fill();
      fillPoly(g, [T(-0.18, 2.55), T(0.05, 2.85), T(0.28, 2.55)]); // 盔缨
      fillPoly(g, [T(0.0, 1.45), T(-0.35, 1.0), T(-0.2, 0.95), T(0.2, 1.4)]); // 腿
      g.lineWidth = 0.06 * S;
      if ((o.rider ?? 'spear') === 'spear') {
        g.beginPath();
        g.moveTo(...T(0.8, 1.6));
        g.lineTo(...T(-1.6, 2.6));
        g.stroke();
        fillPoly(g, [T(-1.6, 2.6), T(-1.85, 2.75), T(-1.55, 2.5)]);
      } else {
        g.beginPath();
        g.moveTo(...T(0.15, 1.9));
        g.lineTo(...T(0.3, 3.4));
        g.stroke();
        fillPoly(g, [T(0.3, 3.4), T(1.1, 3.25 + lift * 2), T(0.95, 2.95 + lift * 2), T(0.3, 2.95)]);
      }
    }
    g.restore();
  };

  /** 一只飞鸟剪影（翅膀随 phase 扇动）。 */
  Z.bird = function (g, x, y, S, phase) {
    const a = Math.sin(phase * TAU) * 0.8;
    g.beginPath();
    g.moveTo(x - S, y - Math.sin(a) * S * 0.6);
    g.quadraticCurveTo(x - S * 0.4, y - S * 0.15, x, y);
    g.quadraticCurveTo(x + S * 0.4, y - S * 0.15, x + S, y - Math.sin(a) * S * 0.6);
    g.quadraticCurveTo(x + S * 0.4, y + S * 0.12, x, y + S * 0.18);
    g.quadraticCurveTo(x - S * 0.4, y + S * 0.12, x - S, y - Math.sin(a) * S * 0.6);
    g.fill();
  };

  /**
   * 剪影条带：一整圈宽的转轮图案（几匹奔马、旗手、飞鸟、地面云纹）。
   * 步态分 STEPS 帧，各帧缓存。
   * @param {number} tw @param {number} th 条带尺寸
   * @param {number} phase 0..1
   */
  const STEPS = 6;
  Z.strip = function (tw, th, phase, seed = 2) {
    const step = Math.floor((((phase % 1) + 1) % 1) * STEPS);
    return C.cached(`zmd-strip:${tw}x${th}:${step}:${seed}`, tw, th, (g) => {
      g.fillStyle = P.shadow;
      const S = th * 0.22, base = th * 0.86;
      const riders = ['spear', 'flag', 'spear', null];
      const n = riders.length;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * tw;
        Z.horse(g, x, base, S, step / STEPS + i * 0.27, { rider: riders[i] });
      }
      for (let i = 0; i < 5; i++) Z.bird(g, ((i + 0.1) / 5) * tw, th * (0.12 + (i % 2) * 0.08), th * 0.05, step / STEPS + i * 0.3);
      // 地面：一道起伏的云纹带
      g.beginPath();
      g.moveTo(0, th);
      for (let x = 0; x <= tw; x += 8) g.lineTo(x, base + 4 + Math.sin((x / tw) * TAU * 10) * th * 0.02);
      g.lineTo(tw, th);
      g.closePath();
      g.fill();
    });
  };

  // ───────────── 灯 · 技法「灯纸」「转影」「灯帽」「流苏」「烛光」 ─────────────

  /**
   * 一盏走马灯。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} o
   * @param {number} o.x @param {number} o.y @param {number} o.r @param {number} o.h  灯中心、半径与灯纸高度
   * @param {number} [o.rot=0]    转轮转角（弧度），用全片时间线性给出
   * @param {number} [o.light=1]  亮度 0..1（点灯）
   * @param {number} [o.flicker=0] 烛光起伏 -1..1（小幅）
   * @param {number} [o.sway=0]   流苏摆动 -1..1
   * @param {number} [o.blur=0]   景深模糊（像素），远处的灯用
   */
  Z.lantern = function (ctx, s, o) {
    const { x, y, r, h } = o, u = s.u;
    const light = wk.clamp(o.light ?? 1) * (1 + 0.04 * (o.flicker ?? 0));
    const top = y - h / 2;
    ctx.save();
    if (o.blur) ctx.filter = `blur(${o.blur}px)`;
    // 光晕
    if (light > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3.2);
      gr.addColorStop(0, C.rgba(P.gold, 0.32 * light));
      gr.addColorStop(0.4, C.rgba(P.nightGlow, 0.35 * light));
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
      ctx.restore();
    }
    // 灯纸：鼓形（上下略收）
    const body = new Path2D();
    const bulge = (v) => r * (0.9 + 0.1 * Math.sin(Math.PI * v));
    for (let i = 0; i <= 40; i++) { const v = i / 40; i ? body.lineTo(x + bulge(v), top + v * h) : body.moveTo(x + bulge(v), top); }
    for (let i = 40; i >= 0; i--) { const v = i / 40; body.lineTo(x - bulge(v), top + v * h); }
    body.closePath();
    ctx.save();
    ctx.clip(body);
    const pg = ctx.createLinearGradient(x - r, 0, x + r, 0);
    const dim = (c, k) => { const [rr, gg, bb] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const n = [rr, gg, bb].map((v, i) => Math.round(wk.lerp([0x2a, 0x1a, 0x10][i], v, k))); return `rgb(${n.join(',')})`; };
    pg.addColorStop(0, dim(P.paperEdge, light * 0.7));
    pg.addColorStop(0.5, dim(P.paper, light));
    pg.addColorStop(1, dim(P.paperEdge, light * 0.7));
    ctx.fillStyle = pg;
    ctx.fillRect(x - r * 1.1, top, r * 2.2, h);
    // 转影：圆柱映射，边上压窄、变淡
    if (light > 0.05) {
      const tw = Math.ceil(TAU * r * 0.86), th = Math.ceil(h * 0.78);
      const rot = o.rot ?? 0;
      const img = Z.strip(tw, th, (rot / TAU) * 12, o.seed ?? 2);
      const R = r * 0.86, colW = Math.max(1, Math.round(2 * u));
      const y0 = top + h * 0.12;
      ctx.globalAlpha = 0.85 * Math.min(1, light * 1.4);
      ctx.filter = `blur(${(o.blur || 0) + 1.2 * u}px)`;
      for (let dx = -R; dx < R; dx += colW) {
        const a0 = Math.asin(wk.clamp(dx / R, -1, 1)), a1 = Math.asin(wk.clamp((dx + colW) / R, -1, 1));
        let u0 = ((rot + a0) / TAU) * tw;
        const du = Math.max(0.5, ((a1 - a0) / TAU) * tw);
        u0 = ((u0 % tw) + tw) % tw;
        ctx.globalAlpha = 0.85 * Math.min(1, light * 1.4) * (0.35 + 0.65 * Math.cos(a0));
        const w1 = Math.min(du, tw - u0);
        ctx.drawImage(img, u0, 0, w1, th, x + dx, y0, colW * (w1 / du), th);
        if (w1 < du) ctx.drawImage(img, 0, 0, du - w1, th, x + dx + colW * (w1 / du), y0, colW * ((du - w1) / du), th);
      }
      ctx.filter = o.blur ? `blur(${o.blur}px)` : 'none';
      ctx.globalAlpha = 1;
    }
    // 竹骨：几道竖线
    ctx.strokeStyle = C.rgba(P.shadow, 0.35);
    ctx.lineWidth = 2 * u;
    for (let k = -3; k <= 3; k++) {
      const xx = x + Math.sin((k / 3.5) * (Math.PI / 2)) * r;
      ctx.beginPath();
      ctx.moveTo(xx, top);
      ctx.lineTo(xx, top + h);
      ctx.stroke();
    }
    ctx.restore();
    // 灯帽：上下红色梯形 + 描金
    const capH = h * 0.12;
    for (const [cy, dir] of [[top, -1], [top + h, 1]]) {
      ctx.fillStyle = P.red;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.96, cy);
      ctx.lineTo(x + r * 0.96, cy);
      ctx.lineTo(x + r * 0.7, cy + dir * capH);
      ctx.lineTo(x - r * 0.7, cy + dir * capH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.gold;
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.96, cy);
      ctx.lineTo(x + r * 0.96, cy);
      ctx.stroke();
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.83, cy + dir * capH * 0.5);
      ctx.lineTo(x + r * 0.83, cy + dir * capH * 0.5);
      ctx.stroke();
    }
    // 提绳与流苏
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(x, top - capH);
    ctx.lineTo(x, top - capH - h * 0.6);
    ctx.stroke();
    const sway = (o.sway ?? 0) * 0.12;
    const by = top + h + capH;
    for (const k of [-0.5, 0, 0.5]) {
      const bx = x + k * r;
      const len = h * (k === 0 ? 0.55 : 0.4);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(sway);
      ctx.strokeStyle = P.red;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, len * 0.3);
      ctx.stroke();
      ctx.fillStyle = P.gold;
      ctx.beginPath();
      ctx.arc(0, len * 0.32, 5 * u, 0, TAU);
      ctx.fill();
      ctx.fillStyle = P.red;
      ctx.beginPath();
      ctx.moveTo(-7 * u, len * 0.36);
      ctx.lineTo(7 * u, len * 0.36);
      ctx.lineTo(10 * u, len);
      ctx.lineTo(-10 * u, len);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  /** 烛光起伏：平滑噪声，-1..1（用全片时间 gt）。 */
  Z.flicker = function (gt, seed = 7) {
    return wk.noise(seed).n1(gt * 2.5);
  };

  /**
   * 金色竖排题字（行书），逐字亮起，带一点暖光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, gap?:number}} o x 为列中心、y 为首字顶部
   */
  Z.title = function (ctx, text, o) {
    const chars = [...text];
    const step = o.size * (1 + (o.gap ?? 0.12));
    ctx.save();
    ctx.font = wk.font('Zhi Mang Xing', Math.round(o.size));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = P.gold;
    ctx.shadowColor = C.rgba(P.gold, 0.6);
    ctx.shadowBlur = o.size * 0.25;
    chars.forEach((ch, i) => {
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.5);
      if (k <= 0) return;
      ctx.globalAlpha = wk.ease.sineInOut(k);
      ctx.fillText(ch, o.x, o.y + i * step);
    });
    ctx.restore();
  };

  /** 以画内点为中心放大取景，用法同 wk.gongbi.view。 */
  Z.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
})();
