/* 钢笔淡彩 · 风格积木 —— 挂在 wk.urban 下。依赖 wk.c2d、wk.wet（wetmedia）。
 * 街头写生的顺序：钢笔线先行（快、松、线头出头、透视略歪、辅助线不擦）→ 淡彩后上（透明色块不贴线、
 * 溢出或留白）→ 几笔深色点睛 → 角落手写日期与地点。画面四周淡出到纸（晕映），不画满。
 * 规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const W8 = wk.wet;
  const U = (wk.urban = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」）：一支深褐墨水笔 + 一小盒淡彩 */
  U.palette = {
    paper: '#F6F2E7', // 冷压水彩纸
    ink: '#2B2520', // 深褐黑墨水
    sky: '#6E9CC8', // 天空一抹蓝
    ochre: '#D8A65C', // 墙的暖赭
    brick: '#C9744F', // 砖红 / 陶盆
    sap: '#7A9E52', // 树绿
    rose: '#D25F5F', // 花与遮阳棚
    teal: '#4E8C86', // 门窗的青绿
    shadow: '#8A86AC', // 阴影的灰紫
    payne: '#4C5664', // 深色点睛
  };
  const P = U.palette;

  const nzCache = new Map();
  function nz(seed) {
    let n = nzCache.get(seed);
    if (!n) { n = wk.noise(seed); nzCache.set(seed, n); }
    return n;
  }

  // 折线按弧长等距重采样（直线段保持直，转角保留）
  function resample(pts, step) {
    const out = [pts[0].slice()], len = [0];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const d = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.max(1, Math.ceil(d / step));
      for (let k = 1; k <= n; k++) {
        out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
        acc += d / n;
        len.push(acc);
      }
    }
    return { pts: out, len, total: acc };
  }

  const ext = (a, b, k) => { const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1; return [a[0] + (dx / d) * k, a[1] + (dy / d) * k]; };

  /**
   * 一根钢笔线：快而松——两端出头、整体略弯、细微抖动、粗细随压力起伏、收笔略提。按 progress 画出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 折线点（曲线请给密一点的点）
   * @param {{u:number, width?:number, color?:string, alpha?:number, progress?:number, over?:number, wobble?:number, bow?:number, seed?:number}} o
   *   over 线头出头的长度；wobble 抖动幅度；bow 整体弯曲（相对线长）
   * @returns {number[]|null} 笔尖位置
   */
  U.pen = function (ctx, pts, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0 || pts.length < 2) return null;
    const u = o.u, seed = o.seed ?? 1, r = wk.rng(seed), n = nz(seed % 97);
    const p = pts.map((q) => q.slice());
    const over = o.over ?? 9 * u;
    if (over > 0) {
      p[0] = ext(p[0], p[1], over * r.range(0.1, 1));
      p[p.length - 1] = ext(p[p.length - 1], p[p.length - 2], over * r.range(0.3, 1.3));
    }
    const path = resample(p, 3 * u);
    const end = path.total * pr;
    const wob = o.wobble ?? 1.2 * u, bow = (o.bow ?? 0.008) * path.total * r.range(-1, 1);
    const w0 = o.width ?? 2.2 * u, off = r.range(0, 50);
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.globalAlpha *= o.alpha ?? 0.92;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const S = path.pts, L = path.len;
    let tip = null;
    for (let i = 0; i < S.length - 1 && L[i] < end; i += 4) {
      ctx.beginPath();
      for (let j = i; j <= Math.min(i + 4, S.length - 1) && L[j] <= end + 3 * u; j++) {
        const q = L[j] / (path.total || 1);
        const a = S[Math.min(j + 1, S.length - 1)], b = S[Math.max(j - 1, 0)];
        const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1;
        const k = Math.sin(Math.PI * q) * bow + n.n1(off + L[j] / (80 * u)) * wob + n.n1(off + 30 + L[j] / (9 * u)) * wob * 0.25;
        const x = S[j][0] - (dy / d) * k, y = S[j][1] + (dx / d) * k;
        j === i ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        tip = [x, y];
      }
      const q = L[i] / (path.total || 1);
      const lift = q > 0.85 ? 1 - (q - 0.85) * 3 : 1;
      ctx.lineWidth = Math.max(0.4 * u, w0 * (0.85 + 0.3 * n.n1(off + 60 + L[i] / (50 * u))) * lift);
      ctx.stroke();
    }
    ctx.restore();
    return tip;
  };

  /**
   * 一组钢笔线按总进度依次写出（每根线占一小段时间、彼此重叠，写得快）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{pts:number[][], width?:number, alpha?:number, over?:number, wobble?:number}[]} lines
   * @param {number} k 0..1 总进度
   * @param {{u:number, seed?:number, overlap?:number, color?:string}} o
   * @returns {number[]|null} 最后一根正在写的线的笔尖
   */
  U.ink = function (ctx, lines, k, o) {
    if (k <= 0) return null;
    const n = lines.length, seed = o.seed ?? 1;
    let tip = null;
    lines.forEach((ln, i) => {
      const pr = wk.stagger(k, i, n, 0, 1, o.overlap ?? 0.75);
      if (pr <= 0) return;
      const t = U.pen(ctx, ln.pts, { u: o.u, width: ln.width, alpha: ln.alpha, over: ln.over, wobble: ln.wobble, color: o.color, progress: pr, seed: seed * 131 + i * 17 });
      if (pr < 1 && t) tip = t;
    });
    return tip;
  };

  /** 多边形的各条边拆成独立的线（街头写生的框：每条边一笔，转角处出头）。 */
  U.edges = function (poly, o = {}) {
    const out = [];
    for (let i = 0; i < poly.length - (o.open ? 1 : 0); i++) out.push({ pts: [poly[i], poly[(i + 1) % poly.length]], ...o.line });
    return out;
  };

  /**
   * 排线（阴影）：多边形内一组平行短笔，两端长短不齐、略出界。返回线组（交给 U.ink 写出）。
   * @param {number[][]} poly
   * @param {{angle:number, spacing:number, seed?:number, loose?:number, width?:number, alpha?:number}} o loose 两端参差（相对长度）
   */
  U.hatch = function (poly, o) {
    const r = wk.rng(o.seed ?? 3), a = o.angle, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    let mn = Infinity, mx = -Infinity;
    for (const [x, y] of poly) { const c = x * nx + y * ny; mn = Math.min(mn, c); mx = Math.max(mx, c); }
    const out = [], loose = o.loose ?? 0.12;
    for (let c = mn + o.spacing * 0.5; c < mx; c += o.spacing * r.range(0.8, 1.2)) {
      const ts = [];
      for (let i = 0; i < poly.length; i++) {
        const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
        const c0 = x0 * nx + y0 * ny, c1 = x1 * nx + y1 * ny;
        if ((c0 - c) * (c1 - c) > 0 || c0 === c1) continue;
        const k = (c - c0) / (c1 - c0), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k;
        ts.push(x * dx + y * dy);
      }
      ts.sort((p, q) => p - q);
      for (let i = 0; i + 1 < ts.length; i += 2) {
        const L = ts[i + 1] - ts[i];
        const t0 = ts[i] + L * r.range(-0.3, 1) * loose, t1 = ts[i + 1] - L * r.range(-0.4, 1) * loose;
        if (t1 - t0 < o.spacing * 0.6) continue;
        out.push({ pts: [[t0 * dx + c * nx, t0 * dy + c * ny], [t1 * dx + c * nx, t1 * dy + c * ny]], width: o.width, alpha: o.alpha ?? 0.7, over: 0, wobble: o.spacing * 0.08 });
      }
    }
    return out;
  };

  /**
   * 一点透视的墙面：近边（x = xn，上 yt、下 yb）沿视线收向灭点，远边在 x = xf。
   * 返回 F(a, b)：a 0..1 由近到远（深度按透视缩短），b 0..1 由上到下；b 可超出 0..1（屋檐、地面）。
   * @param {number[]} vp 灭点 [x, y]
   * @param {{xn:number, yt:number, yb:number, xf:number}} o
   */
  U.face = function (vp, o) {
    const D = (o.xn - vp[0]) / (o.xf - vp[0]);
    const F = (a, b) => {
      const f = 1 / (1 + a * (D - 1));
      return [vp[0] + (o.xn - vp[0]) * f, vp[1] + (wk.lerp(o.yt, o.yb, b) - vp[1]) * f];
    };
    F.scale = (a) => 1 / (1 + a * (D - 1));
    F.quad = (a0, a1, b0, b1) => [F(a0, b0), F(a1, b0), F(a1, b1), F(a0, b1)];
    return F;
  };

  /** 垂下的电线（悬链近似）：两点之间下垂 sag 像素的曲线点列。 */
  U.wire = function (a, b, sag, n = 24) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n;
      out.push([wk.lerp(a[0], b[0], q), wk.lerp(a[1], b[1], q) + sag * 4 * q * (1 - q)]);
    }
    return out;
  };

  /** 椭圆 / 圆的点列（可只取一段弧）。 */
  U.ellipse = function (cx, cy, rx, ry, a0 = 0, a1 = TAU, n = 36) {
    const out = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return out;
  };

  /** 一抹色块的形：横向拉长、两端毛糙收尖的刷痕（天空、地面阴影、远树）。 */
  U.swatch = function (x, y, w, h, seed = 1) {
    const n = nz(seed % 97), out = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * TAU;
      const sx = Math.cos(a), sy = Math.sin(a);
      const k = 1 + 0.22 * n.n1(i * 0.7 + seed) + 0.08 * n.n1(i * 2.3);
      out.push([x + w / 2 + sx * (w / 2) * k * (0.75 + 0.25 * Math.abs(sy)), y + h / 2 + sy * (h / 2) * k * (1 - 0.35 * Math.abs(sx) ** 3)]);
    }
    return out;
  };

  /** 多边形平移 + 绕中心缩放（色块不贴线：错开一点、缩进留白或胀出溢线）。 */
  U.slip = function (poly, shift = [0, 0], scale = 1) {
    let cx = 0, cy = 0;
    for (const [x, y] of poly) { cx += x; cy += y; }
    cx /= poly.length; cy /= poly.length;
    return poly.map(([x, y]) => [cx + (x - cx) * scale + shift[0], cy + (y - cy) * scale + shift[1]]);
  };

  /**
   * 淡彩：一块透明水彩（wet.wash），默认错开线稿、边缘湿接晕开。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number[][]} poly
   * @param {{color:string, color2?:string, alpha?:number, shift?:number[], scale?:number, progress?:number, from?:number[], soft?:number, edge?:number, view?:Function, seed?:number}} o
   */
  U.tint = function (ctx, s, poly, o) {
    if ((o.progress ?? 1) <= 0) return;
    const shape = U.slip(poly, o.shift || [0, 0], o.scale ?? 1);
    W8.wash(ctx, s, shape, { color: o.color, color2: o.color2, alpha: o.alpha ?? 0.42, edge: o.edge ?? 0.55, wobble: 7 * s.u, soft: o.soft ?? 2.5 * s.u, granulate: 0.25, progress: o.progress, from: o.from, view: o.view, seed: o.seed ?? 1 });
  };

  /**
   * 点彩：一簇小色点（花、果、灯），每点由小到满、带一圈湿边。画在主画布上（取景自己套）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number,r:number}[]} dots
   * @param {{color:string, progress?:number, u:number, alpha?:number}} o
   */
  U.dots = function (ctx, dots, o) {
    const k = o.progress ?? 1;
    if (k <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    dots.forEach((d, i) => {
      const e = wk.ease.cubicOut(wk.stagger(k, i, dots.length, 0, 1, 0.7));
      if (e <= 0) return;
      const r = d.r * (0.4 + 0.6 * e), rr = wk.rng(i * 7 + 3);
      ctx.globalAlpha = (o.alpha ?? 0.7) * Math.min(1, e * 2);
      ctx.fillStyle = o.color;
      ctx.beginPath();
      for (let j = 0; j <= 10; j++) { const a = (j / 10) * TAU; const q = r * rr.range(0.8, 1.15); j ? ctx.lineTo(d.x + Math.cos(a) * q, d.y + Math.sin(a) * q) : ctx.moveTo(d.x + Math.cos(a) * q, d.y + Math.sin(a) * q); }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha *= 0.6;
      ctx.strokeStyle = o.color;
      ctx.lineWidth = Math.max(1, r * 0.18);
      ctx.stroke();
    });
    ctx.restore();
  };

  /** 冷压水彩纸（屏幕空间、缓存）：推近时纸纹不跟着放大（像镜头扫过一张很大的写生）。每帧第一句。 */
  U.paper = function (ctx, s) {
    W8.paper(ctx, s, { color: P.paper, seed: 13, relief: 0.28 });
  };

  /** 取景不出画：放大后可见范围不超过画内 [0, W] × [0, H]。 */
  U.clampView = function (s, v) {
    const hw = s.W / 2 / v.zoom, hh = s.H / 2 / v.zoom;
    return { cx: wk.clamp(v.cx, hw, s.W - hw), cy: wk.clamp(v.cy, hh, s.H - hh), zoom: Math.max(1, v.zoom) };
  };

  const scratch = {};
  function layer(w, h) {
    const k = `${w}x${h}`;
    if (!scratch[k]) scratch[k] = C.offscreen(w, h);
    const l = scratch[k];
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.globalCompositeOperation = 'source-over';
    l.ctx.globalAlpha = 1;
    l.ctx.filter = 'none';
    l.ctx.clearRect(0, 0, w, h);
    return l;
  }

  /**
   * 晕映：把纸重新盖回画面四周，色彩在边缘不规则地淡出到纸。遮罩在画内坐标（随取景缩放，缓存），
   * 盖回去的纸在屏幕空间（与 U.paper 同一张），接缝看不出。画在淡彩之后、钢笔线之前：线可以伸出色区，色不出框。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{cx?:number, cy?:number, rx?:number, ry?:number, feather?:number, seed?:number, view?:Function}} [o] 比例值（相对 W/H）
   */
  U.vignette = function (ctx, s, o = {}) {
    const cx = (o.cx ?? 0.5) * s.W, cy = (o.cy ?? 0.5) * s.H, rx = (o.rx ?? 0.44) * s.W, ry = (o.ry ?? 0.42) * s.H, seed = o.seed ?? 5, fe = (o.feather ?? 34) * s.u;
    const mask = C.cached(`urban-vig:${s.W}x${s.H}:${cx}:${cy}:${rx}:${ry}:${seed}:${fe}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      const n = wk.noise(seed);
      g.globalCompositeOperation = 'destination-out';
      g.filter = `blur(${fe}px)`;
      g.beginPath();
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * TAU, c = Math.cos(a), sn = Math.sin(a);
        // 方中带圆（超椭圆），边缘按噪声凹凸：像一块刷开的色区
        const k = 1 + 0.12 * n.n1(i * 0.22) + 0.05 * n.n1(i * 0.9 + 4);
        const x = cx + Math.sign(c) * Math.abs(c) ** 0.6 * rx * k, y = cy + Math.sign(sn) * Math.abs(sn) ** 0.6 * ry * k;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
      g.fill();
    });
    const l = layer(s.W, s.H), g = l.ctx;
    U.paper(g, s);
    g.globalCompositeOperation = 'destination-in';
    if (o.view) o.view(g);
    g.drawImage(mask, 0, 0);
    ctx.drawImage(l.canvas, 0, 0);
  };

  /**
   * 手写小字：日期与地点，墨水笔逐字写出（一般放在角落的留白里）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, align?:CanvasTextAlign, rotate?:number, color?:string}} o y 为基线
   */
  U.note = function (ctx, text, o) {
    const k = o.progress ?? 1;
    if (k <= 0) return;
    const chars = [...text];
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rotate ?? -0.02);
    ctx.font = wk.font('Long Cang', Math.round(o.size));
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = o.color || P.ink;
    ctx.globalAlpha *= 0.9;
    const total = ctx.measureText(text).width;
    let x = o.align === 'right' ? -total : o.align === 'center' ? -total / 2 : 0;
    chars.forEach((ch, i) => {
      const w = ctx.measureText(ch).width;
      const e = wk.stagger(k, i, chars.length, 0, 1, 0.3);
      if (e > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 2, -o.size * 1.1, (w + 4) * e, o.size * 1.5);
        ctx.clip();
        ctx.fillText(ch, x, 0);
        ctx.restore();
      }
      x += w;
    });
    ctx.restore();
  };

  /** 以画内点为中心放大取景（同 wet.view）；两个取景之间插值（倍数按对数插值）。 */
  U.view = W8.view;
  U.blendView = W8.blendView;
})();
