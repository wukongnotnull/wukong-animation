/* 油画厚涂 · 风格积木 —— 挂在 wk.impasto 下。依赖 wk.c2d（canvas2d）。
 * 厚涂的画面由一笔笔看得见的颜料堆成：每笔有方向、有鬃毛刮出的细纹、有受光的凸边和背光的阴影。
 * 先用稀薄的褐色铺底定大关系，再按区域一层层堆笔触，最后用刮刀压几块亮色。
 * 光从左上来。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const I = (wk.impasto = {});
  const TAU = Math.PI * 2;

  /** 画布与常用颜料（STYLE.md「2. 色彩」） */
  I.palette = {
    canvas: '#D8CDB8', // 亚麻画布
    umber: '#6B4A33', // 铺底褐
    sky: '#6E9BC9', skyLight: '#C9DDEB', cloud: '#F3EADA',
    hill: '#5D7A8C', hillWarm: '#8C7A9A',
    gold: '#E8A93A', amber: '#D9712B', crimson: '#B8402F', leaf: '#7F8F3A',
    trunk: '#4A3326', path: '#C9A46A', pathShade: '#8C6A45',
    grass: '#6F8F3F', grassLight: '#B5B85A',
    sun: '#F7D77A', white: '#FAF3E3',
  };
  const P = I.palette;

  /** 亚麻画布（缓存）：经纬纹、暖灰底。每帧第一句。 */
  I.canvas = function (ctx, s, seed = 3) {
    const img = C.cached(`imp-canvas:${s.W}x${s.H}:${seed}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.canvas;
      g.fillRect(0, 0, w, h);
      const step = Math.max(3, Math.round(4 * s.u));
      g.lineWidth = Math.max(1, s.u * 1.2);
      for (let y = 0; y < h; y += step) { g.strokeStyle = `rgba(80,60,40,${0.06 + 0.04 * ((y / step) % 2)})`; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (let x = 0; x < w; x += step) { g.strokeStyle = 'rgba(255,250,235,0.06)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    });
    ctx.drawImage(img, 0, 0);
  };

  // 颜色加减明度（#rrggbb, k -1..1）
  function shade(hex, k) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const t = k > 0 ? 255 : 0, a = Math.abs(k);
    return `rgb(${c.map((v) => Math.round(v + (t - v) * a)).join(',')})`;
  }
  I.shade = shade;

  /**
   * 一笔厚涂：沿路径的一条颜料带，鬃毛细纹、受光凸边（左上亮）、背光阴影，按 progress 拖出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 路径（至少 2 点）
   * @param {object} o
   * @param {number} o.width   笔宽（像素）
   * @param {string} o.color
   * @param {number} [o.progress=1]
   * @param {number} [o.relief=1]  凸起程度（0 为稀薄的铺底）
   * @param {number} [o.seed=1]
   */
  I.stroke = function (ctx, pts, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const path = C.smoothPath(pts, Math.max(2, o.width * 0.25));
    const n = path.pts.length;
    const end = Math.max(2, Math.ceil(n * pr));
    const r = wk.rng(o.seed ?? 1);
    const L = [], R = [];
    for (let i = 0; i < end; i++) {
      const [x, y] = path.pts[i], [x2, y2] = path.pts[Math.min(n - 1, i + 1)], [x1, y1] = path.pts[Math.max(0, i - 1)];
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      const q = i / (n - 1);
      const w = (o.width / 2) * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, q * 1.4))) * (q > 0.85 ? 1 - (q - 0.85) * 3 : 1);
      L.push([x - (dy / d) * w, y + (dx / d) * w, -dy / d, dx / d]);
      R.push([x + (dy / d) * w, y - (dx / d) * w]);
    }
    const relief = o.relief ?? 1;
    ctx.save();
    // 颜料带
    ctx.fillStyle = shade(o.color, r.range(-0.06, 0.06));
    ctx.beginPath();
    L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
    ctx.closePath();
    ctx.fill();
    // 鬃毛细纹：几条沿笔向、深浅不一的细线
    const lines = Math.max(3, Math.round(o.width / (3.5 * (o.u ?? 1))));
    ctx.lineWidth = Math.max(0.8, o.width / lines * 0.45);
    for (let k = 0; k < lines; k++) {
      const f = (k + 0.5) / lines;
      ctx.strokeStyle = shade(o.color, r.range(-0.18, 0.2) * (0.6 + relief * 0.4));
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let i = 0; i < L.length; i++) {
        const x = wk.lerp(L[i][0], R[i][0], f), y = wk.lerp(L[i][1], R[i][1], f);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (relief > 0) {
      // 凸边：法线朝左上的一侧亮，另一侧暗
      const nx = L[Math.floor(L.length / 2)][2], ny = L[Math.floor(L.length / 2)][3];
      const lit = nx * -0.7 + ny * -0.7 > 0; // L 侧是否朝光
      const edge = (side, color, alpha) => {
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha * relief;
        ctx.lineWidth = Math.max(1, o.width * 0.12);
        ctx.beginPath();
        side.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      };
      edge(lit ? L : R, shade(o.color, 0.45), 0.55);
      edge(lit ? R : L, 'rgba(40,25,15,1)', 0.28);
      // 笔尾堆起的一小团颜料
      const [ex, ey] = path.pts[end - 1];
      ctx.globalAlpha = 0.6 * relief;
      ctx.fillStyle = shade(o.color, 0.3);
      ctx.beginPath();
      ctx.arc(ex - o.width * 0.12, ey - o.width * 0.12, o.width * 0.18, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 按方向场在区域里铺一层笔触（纯函数：同参同结果）。返回笔触列表 { pts, width, color }[]。
   * @param {object} o
   * @param {number[][]} o.poly     区域多边形
   * @param {number} o.angle        主方向（弧度）
   * @param {number} o.len          笔长（像素）
   * @param {number} o.width        笔宽（像素）
   * @param {string[]} o.colors     颜色（按区域内的高度从上到下渐变选取，带随机跳色）
   * @param {number} [o.density=1]  密度
   * @param {number} [o.curl=0.25]  笔触弯曲
   * @param {number} [o.jitter=0.35] 方向随机
   * @param {number} [o.seed=1]
   */
  I.field = function (o) {
    const r = wk.rng(o.seed ?? 1);
    const [bx, by, bw, bh] = bbox(o.poly);
    const step = Math.max(4, (o.width * 0.9) / Math.sqrt(o.density ?? 1));
    const out = [];
    const path = new Path2D();
    o.poly.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    const test = C.offscreen(1, 1).ctx;
    for (let y = by; y < by + bh; y += step * 0.7) {
      for (let x = bx; x < bx + bw; x += step * 1.4) {
        const px = x + r.range(-0.5, 0.5) * step, py = y + r.range(-0.5, 0.5) * step;
        if (!test.isPointInPath(path, px, py)) continue;
        const a = o.angle + r.range(-1, 1) * (o.jitter ?? 0.35);
        const L = o.len * r.range(0.7, 1.2), c = o.curl ?? 0.25;
        const pts = [];
        for (let k = 0; k <= 3; k++) {
          const q = k / 3 - 0.5;
          pts.push([px + Math.cos(a) * q * L - Math.sin(a) * Math.sin(q * Math.PI) * c * L * 0.3, py + Math.sin(a) * q * L + Math.cos(a) * Math.sin(q * Math.PI) * c * L * 0.3]);
        }
        const t = wk.clamp((py - by) / bh);
        const ci = Math.min(o.colors.length - 1, Math.floor(t * o.colors.length + r.range(-0.6, 0.6)));
        out.push({ pts, width: o.width * r.range(0.8, 1.15), color: o.colors[Math.max(0, ci)] });
      }
    }
    // 打乱顺序：笔触不会整齐地一行行出现
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };

  /**
   * 画一层笔触，progress 0→1 依次落笔。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{pts:number[][], width:number, color:string}[]} strokes
   * @param {{progress?:number, relief?:number, u?:number, seed?:number}} o
   */
  I.layer = function (ctx, strokes, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const n = strokes.length;
    for (let i = 0; i < n; i++) {
      const k = wk.stagger(pr, i, n, 0, 1, 0.97);
      if (k <= 0) break;
      I.stroke(ctx, strokes[i].pts, { width: strokes[i].width, color: strokes[i].color, progress: wk.ease.cubicOut(k), relief: o.relief ?? 1, u: o.u, seed: (o.seed ?? 1) * 1000 + i });
    }
  };

  /**
   * 铺底：稀薄的褐色大块（不带凸起），定出明暗大关系。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} poly
   * @param {{color?:string, alpha?:number, progress?:number, u:number}} o
   */
  I.underpaint = function (ctx, poly, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    ctx.save();
    ctx.globalAlpha = (o.alpha ?? 0.5) * wk.ease.sineInOut(pr);
    ctx.fillStyle = o.color || P.umber;
    ctx.filter = `blur(${6 * o.u}px)`;
    ctx.beginPath();
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /**
   * 刮刀：一块平整、边缘锐利的厚色块，上缘一道亮边（压出来的颜料脊）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, angle?:number, color:string, progress?:number, u:number}} o
   */
  I.knife = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    const w = o.w * wk.ease.cubicOut(pr);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(0, -o.h / 2);
    ctx.lineTo(w, -o.h * 0.4);
    ctx.lineTo(w * 1.04, o.h * 0.45);
    ctx.lineTo(0, o.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shade(o.color, 0.5);
    ctx.lineWidth = 2 * o.u;
    ctx.beginPath();
    ctx.moveTo(0, -o.h / 2);
    ctx.lineTo(w, -o.h * 0.4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,25,15,0.35)';
    ctx.beginPath();
    ctx.moveTo(w * 1.04, o.h * 0.45);
    ctx.lineTo(0, o.h / 2);
    ctx.stroke();
    ctx.restore();
  };

  /**
   * 签名：右下角一行颜料写的小字（画笔蘸深色写出）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, outline?:string, progress?:number}} o 右对齐，y 为基线；outline 为垫在字下的深色
   */
  I.signature = function (ctx, text, o) {
    ctx.save();
    ctx.font = wk.font('Long Cang', Math.round(o.size));
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    const w = ctx.measureText(text).width;
    ctx.beginPath();
    ctx.rect(o.x - w - o.size * 0.2, o.y - o.size * 1.1, (w + o.size * 0.4) * wk.clamp(o.progress ?? 1), o.size * 1.6);
    ctx.clip();
    // 先用深褐垫一道，再写颜料色：压在深浅不一的笔触上也读得清
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.size * 0.16;
    ctx.strokeStyle = o.outline || P.trunk;
    ctx.strokeText(text, o.x, o.y);
    ctx.fillStyle = o.color || P.crimson;
    ctx.fillText(text, o.x, o.y);
    ctx.restore();
  };

  function bbox(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return [x0, y0, x1 - x0, y1 - y0];
  }

  /** 以画内点为中心放大取景（主画布）。 */
  I.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
  /** 两个取景之间插值。 */
  I.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };
})();
