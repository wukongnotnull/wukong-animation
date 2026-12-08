/* 电路板 · 风格积木 —— 挂在 wk.pcb 下。依赖 wk.c2d（离屏层与缓存）。
 * 印刷电路板的微观世界：深绿阻焊层（细纹理与反光），阻焊下的铜箔走线只走水平、垂直、45°，转角倒角、线宽统一；
 * 金色焊盘与过孔圆环，贴片电阻电容、黑色芯片与两排引脚、轻触按键、排针、晶振、指示灯，白色丝印标号（虚构）。
 * 电流是沿走线流动的亮点（发光）；走线被「点亮」时从起点沿路径逐段亮起。
 * 用法（长度都是板子坐标里的像素：示范片在 1920×1080 的设计坐标里画）：
 *   const P = wk.pcb;
 *   const n = P.net(P.route([100, 200], [600, 340]), { w: 8 });
 *   P.bench(ctx, s); P.board(ctx, s, { x: 110, y: 80, w: 1700, h: 920 });
 *   P.trace(ctx, n, { progress: k });
 *   const g = P.glowBegin(ctx, s); P.lit(g, n, 0, n.L * k); P.glowEnd(ctx, s, g);
 * 画面只由参数决定：没有逐帧累积，随机只来自种子。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const P = (wk.pcb = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  P.palette = {
    bench: '#131518', mask: '#0F4D2E', maskDk: '#0A3820', edge: '#C9B98A',
    trace: '#1E6B3E', traceHi: '#2E8C55', bottom: '#0C4026',
    gold: '#C99E48', goldHi: '#F1D488', tin: '#B7BEC2', tinDk: '#6E767B', hole: '#0B0D0E',
    silk: '#E8EDE4', chip: '#161618', chipHi: '#2C2D31', mark: '#6A6D72',
    res: '#1A1C1F', cap: '#B48A58', glow: '#3FE0FF', core: '#E8FFFF', led: '#FF4632', ledHi: '#FFD2BC',
  };
  const K = P.palette;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a.toFixed(3)})`; };
  P.rgba = rgba;

  const bufs = new Map();
  function buf(name, w, h) {
    const key = `${name}:${w}x${h}`;
    if (!bufs.has(key)) bufs.set(key, C.offscreen(w, h));
    const b = bufs.get(key), g = b.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.filter = 'none';
    g.clearRect(0, 0, w, h);
    return b;
  }

  // —— 走线几何 ——
  /**
   * 两点之间的走线：先沿主方向直走，再走一段 45°，最后直走到终点（只有水平、垂直、45°）。
   * @param {number[]} a @param {number[]} b
   * @param {{split?:number, first?:'h'|'v'|'auto'}} [o] split 为第一段占直走部分的比例；first 指定先横还是先竖
   * @returns {number[][]}
   */
  P.route = function (a, b, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy), sx = Math.sign(dx), sy = Math.sign(dy), k = o.split ?? 0.5;
    const first = o.first && o.first !== 'auto' ? o.first : ax >= ay ? 'h' : 'v';
    if (first === 'h' && ax >= ay) { const h = (ax - ay) * k; return [a, [a[0] + sx * h, a[1]], [a[0] + sx * (h + ay), b[1]], b]; }
    if (first === 'v' && ay >= ax) { const h = (ay - ax) * k; return [a, [a[0], a[1] + sy * h], [b[0], a[1] + sy * (h + ax)], b]; }
    // 先横后竖（或先竖后横）的 L 形，转角倒成 45°
    const c = Math.min(ax, ay, o.chamfer ?? 26);
    return first === 'h' ? [a, [b[0] - sx * c, a[1]], [b[0], a[1] + sy * c], b] : [a, [a[0], b[1] - sy * c], [a[0] + sx * c, b[1]], b];
  };
  /** 折线（几段 route 首尾相接） */
  P.chain = function (pts, o = {}) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) out.push(...P.route(pts[i - 1], pts[i], o).slice(1));
    return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.01);
  };
  /**
   * 网络：折线 + 累计弧长，供按进度描出、点亮与电流脉冲用。
   * @param {number[][]} pts @param {{w?:number, layer?:'top'|'bottom', id?:string}} [o]
   */
  P.net = function (pts, o = {}) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const path = new Path2D();
    pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    return { pts, cum, L: cum[cum.length - 1], path, w: o.w ?? 8, layer: o.layer || 'top', id: o.id };
  };
  /** 网络上弧长 d 处的点 */
  P.at = function (n, d) {
    d = Math.max(0, Math.min(n.L, d));
    let i = 1;
    while (i < n.cum.length - 1 && n.cum[i] < d) i++;
    const s0 = n.cum[i - 1], s1 = n.cum[i], u = s1 > s0 ? (d - s0) / (s1 - s0) : 0, a = n.pts[i - 1], b = n.pts[i];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  /** 把弧长 [a, b] 这一段加到当前路径上 */
  function subPath(ctx, n, a, b) {
    a = Math.max(0, a); b = Math.min(n.L, b);
    if (b <= a) return false;
    const p0 = P.at(n, a);
    ctx.moveTo(p0[0], p0[1]);
    for (let i = 1; i < n.pts.length; i++) if (n.cum[i] > a && n.cum[i] < b) ctx.lineTo(n.pts[i][0], n.pts[i][1]);
    const p1 = P.at(n, b);
    ctx.lineTo(p1[0], p1[1]);
    return true;
  }

  /**
   * 阻焊下的铜箔走线：比底色亮一档的绿，中间一道更亮的脊（铜面的微凸）；progress < 1 时只画到一半，笔尖有一个小亮点（自动布线）。
   * bottom 层更暗、更细，没有脊。
   * @param {CanvasRenderingContext2D} ctx @param {object} n P.net
   * @param {{progress?:number, head?:boolean}} [o]
   */
  P.trace = function (ctx, n, o = {}) {
    const p = o.progress ?? 1;
    if (p <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const draw = (w, c) => { ctx.beginPath(); if (p >= 1) ctx.stroke(n.path); else if (subPath(ctx, n, 0, p * n.L)) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); } };
    if (n.layer === 'bottom') {
      ctx.lineWidth = n.w; ctx.strokeStyle = K.bottom; draw(n.w, K.bottom);
    } else {
      ctx.lineWidth = n.w + 2; ctx.strokeStyle = K.maskDk; draw(n.w + 2, K.maskDk);
      ctx.lineWidth = n.w; ctx.strokeStyle = K.trace; draw(n.w, K.trace);
      ctx.lineWidth = n.w * 0.38; ctx.strokeStyle = rgba(K.traceHi, 0.9); draw(n.w * 0.38, rgba(K.traceHi, 0.9));
    }
    ctx.restore();
    if (o.head && p > 0 && p < 1) {
      const [x, y] = P.at(n, p * n.L);
      ctx.save();
      ctx.fillStyle = rgba(K.core, 0.95);
      ctx.beginPath(); ctx.arc(x, y, n.w * 0.7, 0, TAU); ctx.fill();
      ctx.restore();
    }
  };

  // —— 发光层 ——
  /** 开一张发光层（与 ctx 同变换）；之后用 P.lit / P.pulse / P.spot 往上画，最后 P.glowEnd 合成。 */
  P.glowBegin = function (ctx, s) {
    const { ctx: g } = buf('glow', s.W, s.H);
    g.setTransform(ctx.getTransform());
    g.lineCap = 'round';
    g.lineJoin = 'round';
    return g;
  };
  /** 合成发光层：一遍模糊的光晕、一遍清楚的芯，都用 'lighter'。 */
  P.glowEnd = function (ctx, s, g, o = {}) {
    const cv = g.canvas;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = `blur(${((o.blur ?? 10) * s.u).toFixed(1)}px)`;
    ctx.globalAlpha = o.halo ?? 0.9;
    ctx.drawImage(cv, 0, 0);
    ctx.filter = `blur(${((o.blur ?? 10) * 3 * s.u).toFixed(1)}px)`;
    ctx.globalAlpha = (o.halo ?? 0.9) * 0.5;
    ctx.drawImage(cv, 0, 0);
    ctx.filter = 'none';
    ctx.globalAlpha = o.core ?? 0.85;
    ctx.drawImage(cv, 0, 0);
    ctx.restore();
  };
  /** 点亮的一段走线（弧长 a..b）：电光色，中间更白。 */
  P.lit = function (g, n, a, b, o = {}) {
    const al = o.alpha ?? 1;
    if (al <= 0 || b <= a) return;
    for (const [w, c] of [[n.w * 0.95, rgba(o.color || K.glow, 0.55 * al)], [n.w * 0.38, rgba(K.core, 0.9 * al)]]) {
      g.beginPath();
      if (subPath(g, n, a, b)) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    }
  };
  /** 电流脉冲：弧长 d 处一个亮点，后面拖一段渐暗的尾巴（len）。 */
  P.pulse = function (g, n, d, o = {}) {
    const len = o.len ?? 80, al = o.alpha ?? 1;
    if (al <= 0 || d <= 0 || d - len >= n.L) return;
    const seg = 8;
    for (let i = 0; i < seg; i++) {
      const a = d - len + (len * i) / seg, b = d - len + (len * (i + 1)) / seg, k = (i + 1) / seg;
      g.beginPath();
      if (subPath(g, n, a, b)) { g.lineWidth = n.w * (0.5 + 0.6 * k); g.strokeStyle = rgba(k > 0.8 ? K.core : o.color || K.glow, al * k * k); g.stroke(); }
    }
    if (d <= n.L) {
      const [x, y] = P.at(n, d);
      g.fillStyle = rgba(K.core, al);
      g.beginPath(); g.arc(x, y, n.w * 1.1, 0, TAU); g.fill();
    }
  };
  /** 一团光（指示灯、引脚） */
  P.spot = function (g, x, y, r, color, a = 1) {
    if (a <= 0) return;
    g.fillStyle = rgba(color, a);
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  };

  // —— 板与台面 ——
  /** 工作台：板外面的深灰，带一点颗粒（缓存）。在调用方坐标里画（覆盖 -800..2720 × -600..1680）。 */
  P.bench = function (ctx, s) {
    const img = C.cached('pcb-bench', 880, 570, (g, w, h) => {
      g.fillStyle = K.bench; g.fillRect(0, 0, w, h);
      const r = wk.rng(3);
      for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${(0.02 + r() * 0.03).toFixed(3)})`; g.fillRect(r() * w, r() * h, 1, 1); }
    });
    ctx.drawImage(img, -800, -600, 3520, 2280);
  };
  /**
   * 板：深绿阻焊（低频斑驳、玻纤织纹、板边一圈露出的基材），圆角。纹理缓存。
   * @param {{x:number, y:number, w:number, h:number, r?:number}} o
   */
  P.board = function (ctx, s, o) {
    const r = o.r ?? 26, SC = 1;
    const img = C.cached(`pcb-board:${o.w}x${o.h}`, Math.round(o.w * SC), Math.round(o.h * SC), (g, w, h) => {
      const n = wk.noise(21), q = wk.rng(22);
      g.fillStyle = K.mask; g.fillRect(0, 0, w, h);
      const small = C.offscreen(Math.ceil(w / 6), Math.ceil(h / 6)), sg = small.ctx, img = sg.createImageData(small.canvas.width, small.canvas.height), d = img.data;
      for (let y = 0; y < small.canvas.height; y++) for (let x = 0; x < small.canvas.width; x++) {
        const v = n.fbm2(x * 0.02, y * 0.02, 4), i = (y * small.canvas.width + x) * 4;
        d[i] = v > 0 ? 40 : 0; d[i + 1] = v > 0 ? 120 : 0; d[i + 2] = v > 0 ? 70 : 0; d[i + 3] = Math.round(Math.abs(v) * 60);
      }
      sg.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(small.canvas, 0, 0, w, h);
      // 玻纤织纹：极淡的经纬
      g.globalAlpha = 0.05;
      g.fillStyle = '#000';
      for (let y = 0; y < h; y += 7) g.fillRect(0, y, w, 2);
      for (let x = 0; x < w; x += 7) g.fillRect(x, 0, 2, h);
      g.globalAlpha = 1;
      for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${q() < 0.5 ? '0,20,10' : '120,200,150'},${(0.03 + q() * 0.04).toFixed(3)})`; g.fillRect(q() * w, q() * h, 1 + q() * 2, 1 + q() * 2); }
    });
    ctx.save();
    // 板的厚度：下方一道基材色的边与投影
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30 * s.u; ctx.shadowOffsetY = 10 * s.u;
    ctx.fillStyle = K.edge;
    ctx.beginPath(); ctx.roundRect(o.x, o.y + 4, o.w, o.h, r); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, r); ctx.clip();
    ctx.drawImage(img, o.x, o.y, o.w, o.h);
    ctx.strokeStyle = 'rgba(160,230,180,0.18)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(o.x + 1.5, o.y + 1.5, o.w - 3, o.h - 3, r); ctx.stroke();
    ctx.restore();
  };
  /** 阻焊的反光：一道很淡的斜向亮带（pos 0..1 从左上到右下）。 */
  P.sheen = function (ctx, o) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, o.r ?? 26); ctx.clip();
    ctx.globalCompositeOperation = 'screen';
    const c = o.x + o.w * (o.pos ?? 0.5), g = ctx.createLinearGradient(c - 500, o.y, c + 500, o.y + o.h);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(200,255,220,${(o.amount ?? 0.06).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.restore();
  };

  // —— 焊盘、过孔、孔 ——
  /** 金色焊盘（矩形，圆角小）；tin 为 true 时是上了锡的银色 */
  P.pad = function (ctx, x, y, w, h, tin) {
    ctx.save();
    const g = ctx.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
    g.addColorStop(0, tin ? K.tin : K.goldHi); g.addColorStop(0.5, tin ? K.tinDk : K.gold); g.addColorStop(1, tin ? K.tin : '#9C7A33');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.15); ctx.fill();
    ctx.restore();
  };
  /** 过孔：金色圆环、黑色孔 */
  P.via = function (ctx, x, y, r = 7) {
    ctx.save();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, K.goldHi); g.addColorStop(1, K.gold);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = K.hole;
    ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, TAU); ctx.fill();
    ctx.restore();
  };
  /** 安装孔：宽金环、深孔，外面一圈丝印 */
  P.hole = function (ctx, x, y, r = 22) {
    P.via(ctx, x, y, r);
    ctx.save();
    ctx.strokeStyle = rgba(K.silk, 0.75); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r + 8, 0, TAU); ctx.stroke();
    ctx.restore();
  };
  /** 丝印字（等宽体，白） */
  P.silk = function (ctx, text, x, y, o = {}) {
    ctx.save();
    ctx.font = wk.font(o.family || 'JetBrains Mono', Math.round(o.size ?? 15), o.weight || '600');
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(K.silk, o.alpha ?? 0.92);
    if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); ctx.fillText(text, 0, 0); } else ctx.fillText(text, x, y);
    ctx.restore();
  };
  /** 丝印框（元件外框，可带一号脚的小点） */
  P.silkBox = function (ctx, x, y, w, h, o = {}) {
    ctx.save();
    ctx.strokeStyle = rgba(K.silk, 0.85); ctx.lineWidth = o.lw ?? 2;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    if (o.dot) { ctx.fillStyle = rgba(K.silk, 0.9); ctx.beginPath(); ctx.arc(o.dot[0], o.dot[1], 3.5, 0, TAU); ctx.fill(); }
    ctx.restore();
  };

  // —— 元件 ——
  /**
   * 双排引脚的芯片（SOIC 式）：左右各 n 只引脚。返回焊盘坐标（左列、右列，均自上而下），布线用。
   * @param {{x:number, y:number, w:number, h:number, n:number, pitch:number}} o
   */
  P.chipPins = function (o) {
    const left = [], right = [], span = (o.n - 1) * o.pitch, lead = o.lead ?? 22;
    for (let i = 0; i < o.n; i++) { const y = o.y - span / 2 + i * o.pitch; left.push([o.x - o.w / 2 - lead * 0.8, y]); right.push([o.x + o.w / 2 + lead * 0.8, y]); }
    return { left, right };
  };
  /**
   * 芯片：黑色塑封（细纹理、边上倒角的亮边）、一号脚凹点、激光刻字；银色鸥翼引脚压在金色焊盘上。
   * lit(pin) 给出每只脚的点亮程度（0..1）时，在发光层 g 上画出亮的脚。
   * @param {{x:number, y:number, w:number, h:number, n:number, pitch:number, label?:string, mark?:string[], glow?:CanvasRenderingContext2D, lit?:(side:'left'|'right', i:number)=>number, markGlow?:number}} o
   */
  P.chip = function (ctx, o) {
    const pins = P.chipPins(o), lead = o.lead ?? 22, pw = o.pitch * 0.5;
    ctx.save();
    for (const side of ['left', 'right']) pins[side].forEach(([px, py], i) => {
      P.pad(ctx, px, py, lead * 1.3, pw * 1.35);
      const x0 = side === 'left' ? o.x - o.w / 2 : o.x + o.w / 2, x1 = side === 'left' ? px - lead * 0.45 : px + lead * 0.45;
      const g = ctx.createLinearGradient(0, py - pw / 2, 0, py + pw / 2);
      g.addColorStop(0, '#E6EBEE'); g.addColorStop(0.5, K.tin); g.addColorStop(1, K.tinDk);
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(x0, x1), py - pw / 2, Math.abs(x1 - x0), pw);
      const l = o.lit ? o.lit(side, i) : 0;
      if (l > 0 && o.glow) { o.glow.fillStyle = rgba(K.glow, 0.42 * l); o.glow.fillRect(Math.min(x0, x1), py - pw / 2, Math.abs(x1 - x0), pw); P.spot(o.glow, px, py, pw * 0.45, K.core, 0.7 * l); }
    });
    // 塑封
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    ctx.fillStyle = K.chip;
    ctx.beginPath(); ctx.roundRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, 6); ctx.fill();
    ctx.shadowColor = 'transparent';
    const sg = ctx.createLinearGradient(o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y + o.h / 2);
    sg.addColorStop(0, 'rgba(255,255,255,0.07)'); sg.addColorStop(0.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,0.03)');
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = K.chipHi; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(o.x - o.w / 2 + 5, o.y - o.h / 2 + 5, o.w - 10, o.h - 10, 4); ctx.stroke();
    // 一号脚凹点
    ctx.fillStyle = '#0B0B0C';
    ctx.beginPath(); ctx.arc(o.x - o.w / 2 + Math.min(o.w, o.h) * 0.16, o.y - o.h / 2 + Math.min(o.w, o.h) * 0.16, Math.min(o.w, o.h) * 0.055, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2E2F33'; ctx.lineWidth = 1.2; ctx.stroke();
    // 刻字
    if (o.mark) {
      const fs = Math.min(o.w, o.h) * 0.12;
      ctx.font = wk.font('JetBrains Mono', Math.round(fs), '500');
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      o.mark.forEach((line, i) => {
        const y = o.y + (i - (o.mark.length - 1) / 2) * fs * 1.5;
        ctx.fillStyle = K.mark; ctx.fillText(line, o.x, y);
        if (o.glow && (o.markGlow ?? 0) > 0) { o.glow.font = ctx.font; o.glow.textAlign = 'center'; o.glow.textBaseline = 'middle'; o.glow.fillStyle = rgba(K.glow, 0.35 * o.markGlow); o.glow.fillText(line, o.x, y); }
      });
    }
    ctx.restore();
    return pins;
  };
  /**
   * 贴片电阻 / 电容：两端焊盘上的端帽，中间是本体（电阻黑色带白色阻值码，电容浅褐）。rot 为 0 横放、Math.PI/2 竖放。
   * @returns {number[][]} 两端焊盘中心
   */
  P.passive = function (ctx, o) {
    const L = o.len ?? 40, W = o.wid ?? 20, rot = o.rot ?? 0, kind = o.kind || 'R';
    const ca = Math.cos(rot), sa = Math.sin(rot), ends = [[o.x - ca * L * 0.42, o.y - sa * L * 0.42], [o.x + ca * L * 0.42, o.y + sa * L * 0.42]];
    ctx.save();
    for (const [ex, ey] of ends) P.pad(ctx, ex, ey, rot ? W * 1.15 : L * 0.36, rot ? L * 0.36 : W * 1.15);
    ctx.translate(o.x, o.y); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillStyle = K.tin;
    ctx.fillRect(-L / 2, -W / 2, L, W);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = kind === 'R' ? K.res : K.cap;
    ctx.fillRect(-L * 0.32, -W / 2, L * 0.64, W);
    const g = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g; ctx.fillRect(-L / 2, -W / 2, L, W);
    if (kind === 'R' && o.code) { ctx.font = wk.font('JetBrains Mono', Math.round(W * 0.55), '500'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#D9DCD6'; ctx.fillText(o.code, 0, 1); }
    ctx.restore();
    return ends;
  };
  /**
   * 贴片指示灯：白色底座上一颗透明胶的灯珠；on 0..1 时胶体变成灯色，在发光层上加一团光。
   * @returns {number[][]} 两端焊盘
   */
  P.led = function (ctx, o) {
    const L = o.len ?? 34, W = o.wid ?? 22, on = o.on ?? 0, rot = o.rot ?? 0, col = o.color || K.led;
    const ends = P.passive(ctx, { ...o, len: L, wid: W, kind: 'C' });
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(rot);
    ctx.fillStyle = '#E7E3D6'; ctx.fillRect(-L * 0.34, -W / 2, L * 0.68, W);
    const [r, g, b] = hex(col), mixc = (k) => `rgb(${Math.round(225 + (r - 225) * k)},${Math.round(220 + (g - 220) * k)},${Math.round(205 + (b - 205) * k)})`;
    ctx.fillStyle = mixc(0.35 + 0.65 * on);
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.26, W * 0.36, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${(0.5 + 0.4 * on).toFixed(2)})`;
    ctx.beginPath(); ctx.ellipse(-L * 0.08, -W * 0.12, L * 0.08, W * 0.1, 0, 0, TAU); ctx.fill();
    ctx.restore();
    if (on > 0 && o.glow) { P.spot(o.glow, o.x, o.y, W * 0.9, col, 0.9 * on); P.spot(o.glow, o.x, o.y, W * 0.4, K.ledHi, on); }
    return ends;
  };
  /**
   * 轻触按键：金属方壳、四只脚的焊盘、黑色圆按钮；press 0..1 为按下的程度（按钮变暗、缩小、壳上一圈亮）。
   * @returns {number[][]} 四只脚的焊盘（左上、右上、左下、右下）
   */
  P.button = function (ctx, o) {
    const S = o.size ?? 110, pr = o.press ?? 0, x = o.x, y = o.y;
    const legs = [[-S * 0.58, -S * 0.36], [S * 0.58, -S * 0.36], [-S * 0.58, S * 0.36], [S * 0.58, S * 0.36]].map(([dx, dy]) => [x + dx, y + dy]);
    ctx.save();
    for (const [lx, ly] of legs) P.pad(ctx, lx, ly, S * 0.26, S * 0.18, true);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
    const g = ctx.createLinearGradient(x - S / 2, y - S / 2, x + S / 2, y + S / 2);
    g.addColorStop(0, '#DCE2E5'); g.addColorStop(0.5, '#8F989D'); g.addColorStop(1, '#C3CACD');
    ctx.fillStyle = g;
    ctx.fillRect(x - S / 2, y - S / 2, S, S);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(x - S / 2 + 6, y - S / 2 + 6, S - 12, S - 12);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.fillStyle = '#5F676B'; ctx.beginPath(); ctx.arc(x + dx * S * 0.36, y + dy * S * 0.36, S * 0.04, 0, TAU); ctx.fill(); }
    const R = S * 0.3 * (1 - 0.06 * pr);
    ctx.fillStyle = '#0E0E10';
    ctx.beginPath(); ctx.arc(x, y + pr * 2, R + 4, 0, TAU); ctx.fill();
    const bg = ctx.createRadialGradient(x - R * 0.35, y - R * 0.35 + pr * 2, 0, x, y + pr * 2, R);
    bg.addColorStop(0, pr > 0.5 ? '#2A2A2E' : '#3A3B40'); bg.addColorStop(1, '#121214');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(x, y + pr * 2, R, 0, TAU); ctx.fill();
    ctx.restore();
    return legs;
  };
  /** 排针：一排方形焊盘（第一只方、其余圆）与镀金针 */
  P.header = function (ctx, o) {
    const pts = [];
    for (let i = 0; i < o.n; i++) {
      const x = o.x + i * (o.pitch ?? 40), y = o.y;
      pts.push([x, y]);
      ctx.save();
      if (i === 0) P.pad(ctx, x, y, 30, 30); else P.via(ctx, x, y, 15);
      ctx.fillStyle = '#1A1A1C'; ctx.fillRect(x - 8, y - 8, 16, 16);
      const g = ctx.createLinearGradient(x - 5, y - 5, x + 5, y + 5);
      g.addColorStop(0, K.goldHi); g.addColorStop(1, '#8C6A2A');
      ctx.fillStyle = g; ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.restore();
    }
    return pts;
  };
  /** 晶振：银色圆角长壳，两只焊盘 */
  P.crystal = function (ctx, o) {
    const L = o.len ?? 90, W = o.wid ?? 36, ends = [[o.x - L * 0.32, o.y], [o.x + L * 0.32, o.y]];
    ctx.save();
    for (const [ex, ey] of ends) P.pad(ctx, ex, ey, 22, W * 0.8, true);
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    const g = ctx.createLinearGradient(0, o.y - W / 2, 0, o.y + W / 2);
    g.addColorStop(0, '#EEF2F3'); g.addColorStop(0.45, '#A9B1B5'); g.addColorStop(1, '#D4DADC');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(o.x - L / 2, o.y - W / 2, L, W, W / 2); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(o.x - L / 2 + 5, o.y - W / 2 + 5, L - 10, W - 10, W / 2 - 5); ctx.stroke();
    ctx.restore();
    return ends;
  };

  /**
   * 转场「扫描线」：一道电光色的横线自上而下扫过，线上方已是新画面。先画旧画面，再调用它；draw(g) 往离屏画布上画新画面。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number}} s @param {number} k 0..1
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  P.scan = function (ctx, s, k, draw) {
    if (k <= 0) return;
    if (k >= 1) { draw(ctx); return; }
    const y = wk.lerp(-0.04, 1.04, k) * s.H, soft = 0.08 * s.H;
    const { canvas: X, ctx: x } = buf('scan', s.W, s.H);
    x.fillStyle = '#000'; x.fillRect(0, 0, s.W, s.H);
    draw(x);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-in';
    const gm = x.createLinearGradient(0, y - soft, 0, y);
    gm.addColorStop(0, 'rgba(0,0,0,1)'); gm.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gm; x.fillRect(0, 0, s.W, s.H);
    x.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(X, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createLinearGradient(0, y - 40 * s.u, 0, y + 6 * s.u);
    gl.addColorStop(0, rgba(K.glow, 0)); gl.addColorStop(0.85, rgba(K.glow, 0.35)); gl.addColorStop(1, rgba(K.core, 0.6));
    ctx.fillStyle = gl;
    ctx.fillRect(0, y - 40 * s.u, s.W, 46 * s.u);
    ctx.restore();
  };
})();
