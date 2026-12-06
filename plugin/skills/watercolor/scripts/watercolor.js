/* 水彩晕染 · 风格积木 —— 挂在 wk.watercolor 下。依赖 wk.c2d、wk.wet（wetmedia）。
 * 水彩的顺序：铅笔淡淡起稿 → 大面积湿画（天、海）→ 中景 → 近景深色 → 少量细节；
 * 亮处是留出来的纸白，不是白颜料。这里提供颜料、起稿线，以及一组海边元素（岬角、海、礁石、灯塔、帆船、海鸥）。
 * 长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const W8 = wk.wet;
  const V = (wk.watercolor = {});

  /** 一盒透明水彩（STYLE.md「2. 色彩」） */
  V.palette = {
    paper: '#F8F4EA', // 冷压水彩纸
    ultramarine: '#3B5BA9', // 群青
    cerulean: '#5BA3C9', // 天蓝
    teal: '#3E8C8C', // 青绿
    sap: '#6E9446', // 树绿
    ochre: '#D4A24C', // 土黄
    sienna: '#B5603A', // 熟褐
    rose: '#D9636A', // 玫红
    payne: '#4A5462', // 佩恩灰
    pencil: '#8E8A84', // 起稿铅笔
  };
  const P = V.palette;
  const TAU = Math.PI * 2;

  /** 冷压水彩纸（缓存）。每帧第一句。 */
  V.paper = function (ctx, s) {
    W8.paper(ctx, s, { color: P.paper, seed: 9, relief: 0.55 });
  };

  /**
   * 铅笔起稿线：极淡的细线，按 progress 画出。画在主画布上（取景变换要自己套上）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {{u:number, progress?:number, alpha?:number}} o
   */
  V.sketch = function (ctx, pts, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const path = C.smoothPath(pts, 2);
    const end = path.total * pr;
    ctx.save();
    ctx.strokeStyle = C.rgba(P.pencil, o.alpha ?? 0.45);
    ctx.lineWidth = 1.3 * o.u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < path.pts.length && path.len[i] <= end; i++) i ? ctx.lineTo(...path.pts[i]) : ctx.moveTo(...path.pts[i]);
    ctx.stroke();
    ctx.restore();
  };

  /**
   * 干笔：一道带飞白的细笔（礁石纹、草、桅杆），用 c2d.brush，颜色 multiply 进纸。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {{color:string, width:number, progress?:number, dry?:number, alpha?:number, seed?:number}} o
   */
  V.dryBrush = function (ctx, pts, o) {
    C.brush(ctx, pts, { color: o.color, width: o.width, alpha: o.alpha ?? 0.8, progress: o.progress ?? 1, dry: o.dry ?? 0.5, taper: [0.1, 0.4], bristles: 8, bleed: o.width * 0.2, seed: o.seed ?? 1 });
  };

  /**
   * 题字：赭色手写体，逐字写出（墨水笔落款）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, align?:CanvasTextAlign}} o y 为基线
   */
  V.title = function (ctx, text, o) {
    const chars = [...text];
    ctx.save();
    ctx.font = wk.font('Long Cang', Math.round(o.size));
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = P.sienna;
    ctx.globalCompositeOperation = 'multiply';
    const total = ctx.measureText(text).width;
    let x = o.align === 'right' ? o.x - total : o.align === 'center' ? o.x - total / 2 : o.x;
    chars.forEach((ch, i) => {
      const w = ctx.measureText(ch).width;
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.4);
      if (k > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 2, o.y - o.size, (w + 4) * k, o.size * 1.4);
        ctx.clip();
        ctx.fillText(ch, x, o.y);
        ctx.restore();
      }
      x += w;
    });
    ctx.restore();
  };

  // ───────────── 海边元素 · 技法「岬角」「海」「礁石」「灯塔」「帆船」「海鸥」 ─────────────

  /** 远处岬角：一条低矮起伏的山形（多边形）。 */
  V.headland = function ({ x0, x1, y, h, seed = 3 }) {
    const n = wk.noise(seed), top = [];
    for (let i = 0; i <= 20; i++) {
      const q = i / 20;
      top.push([x0 + (x1 - x0) * q, y - h * (0.4 + 0.6 * Math.sin(Math.PI * Math.pow(q, 0.7))) * (0.85 + 0.15 * n.n1(q * 5))]);
    }
    return [...top, [x1, y + 4], [x0, y + 4]];
  };

  /** 礁石：一团不规则的块，返回 { body, cracks }（暗面在右下）。 */
  V.rock = function ({ x, y, w, h, seed = 5 }) {
    const r = wk.rng(seed), body = [];
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      body.push([x + Math.cos(a) * w * 0.5 * r.range(0.85, 1.1), y + Math.sin(a) * h * r.range(0.8, 1.15)]);
    }
    body.push([x + w * 0.55, y + h * 0.1], [x - w * 0.55, y + h * 0.1]);
    const cracks = [];
    for (let i = 0; i < 4; i++) {
      const cx = x + r.range(-0.3, 0.3) * w, cy = y - r.range(0.2, 0.8) * h;
      cracks.push([[cx, cy], [cx + r.range(0.05, 0.15) * w, cy + r.range(0.1, 0.25) * h], [cx + r.range(0.0, 0.2) * w, cy + r.range(0.3, 0.4) * h]]);
    }
    const shadow = [[x, y - h * 0.9], [x + w * 0.5, y - h * 0.3], [x + w * 0.55, y + h * 0.1], [x, y + h * 0.1]];
    return { body, cracks, shadow };
  };

  /**
   * 灯塔：上窄下宽的塔身（白底红带）、灯室、穹顶、栏杆。返回各部分多边形。
   * @param {{x:number, y:number, h:number}} o (x, y) 为塔基中点
   */
  V.lighthouse = function ({ x, y, h }) {
    const wb = h * 0.17, wt = h * 0.11, top = y - h * 0.78;
    const at = (q) => [wk.lerp(wb, wt, q) / 2, y - h * 0.78 * q];
    const band = (q0, q1) => { const [a, y0] = at(q0), [b, y1] = at(q1); return [[x - a, y0], [x - b, y1], [x + b, y1], [x + a, y0]]; };
    return {
      tower: band(0, 1),
      shade: (() => { const [a, y0] = at(0), [b, y1] = at(1); return [[x + a * 0.15, y0], [x + b * 0.15, y1], [x + b, y1], [x + a, y0]]; })(),
      bands: [band(0.18, 0.34), band(0.52, 0.68)],
      gallery: [[x - wt * 0.75, top], [x + wt * 0.75, top], [x + wt * 0.75, top - h * 0.03], [x - wt * 0.75, top - h * 0.03]],
      lantern: [[x - wt * 0.38, top - h * 0.03], [x + wt * 0.38, top - h * 0.03], [x + wt * 0.38, top - h * 0.12], [x - wt * 0.38, top - h * 0.12]],
      dome: [[x - wt * 0.45, top - h * 0.12], [x, top - h * 0.2], [x + wt * 0.45, top - h * 0.12]],
      light: [x, top - h * 0.075],
      outline: [[x - wb / 2, y], [x - wt / 2, top], [x + wt / 2, top], [x + wb / 2, y]],
    };
  };

  /** 帆船：船身 + 三角帆，返回 { hull, sail, mast }。(x, y) 为水线中点，S 为尺度。 */
  V.boat = function ({ x, y, S }) {
    return {
      hull: [[x - S, y - S * 0.12], [x + S, y - S * 0.12], [x + S * 0.75, y + S * 0.15], [x - S * 0.7, y + S * 0.15]],
      sail: [[x - S * 0.05, y - S * 0.2], [x - S * 0.05, y - S * 1.6], [x + S * 0.75, y - S * 0.25]],
      sail2: [[x - S * 0.12, y - S * 0.25], [x - S * 0.12, y - S * 1.3], [x - S * 0.75, y - S * 0.3]],
      mast: [[x - S * 0.08, y - S * 0.12], [x - S * 0.08, y - S * 1.7]],
    };
  };

  /**
   * 海鸥：两道弧线的 "V"，翅膀随 phase 扇动。画在主画布上（取景要自己套上）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x @param {number} y @param {number} S @param {number} phase @param {number} u
   */
  V.gull = function (ctx, x, y, S, phase, u) {
    const a = Math.sin(phase * TAU) * 0.35;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.strokeStyle = C.rgba(P.payne, 0.85);
    ctx.lineWidth = 2.6 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - S, y - S * (0.3 + a));
    ctx.quadraticCurveTo(x - S * 0.45, y - S * (0.55 + a), x, y);
    ctx.quadraticCurveTo(x + S * 0.45, y - S * (0.55 + a), x + S, y - S * (0.3 + a));
    ctx.stroke();
    ctx.restore();
  };

  /** 灯光：灯室处一团暖黄的柔光（画在主画布上），k 0..1 为亮度。 */
  V.glow = function (ctx, x, y, r, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, C.rgba(P.ochre, 0.7 * k));
    g.addColorStop(1, C.rgba(P.ochre, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  };
})();
