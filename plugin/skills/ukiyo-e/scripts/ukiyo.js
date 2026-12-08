/* 浮世绘 · 风格积木 —— 挂在 wk.ukiyo 下。依赖 wk.c2d、wk.post（film-post）。
 * 套色木版画的画面：米色和纸上，墨线版勾出粗细均匀的轮廓；各色版平涂、以 multiply 叠印，
 * 与墨线略有套版偏差，色面里带一点木纹；天空与水面用由深到浅的渐变（ぼかし）；
 * 程式化的卷浪与浪沫爪、层叠远山、横穿画面的云带、竖长题签与红印。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const U = (wk.ukiyo = {});

  /** 色板（STYLE.md「2. 色彩」） */
  U.palette = { paper: '#EFE3C8', ink: '#2A2622', prussian: '#1F3F66', indigo: '#4E6E8E', vermilion: '#C8452C', ochre: '#9C6436', loess: '#D2AE6A', pink: '#E9B9A6' };
  const P = U.palette;

  /** 和纸底（缓存）：米色、纤维、轻微斑驳。在取景变换里画（随画面推拉）。 */
  U.paper = function (ctx, s) {
    ctx.drawImage(C.paper(Math.round(s.W), Math.round(s.H), { color: P.paper, seed: 17, fibers: 420, grain: 0.04, mottle: 0.03 }), 0, 0);
  };

  /** 取景：v = { cx, cy, zoom }，draw 里按未取景的画面坐标画。 */
  U.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
  U.blend = (a, b, k) => ({ cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });

  // 木纹（缓存）：横向的细长纹理，色版里以 destination-out 轻轻擦淡
  function woodgrain(s) {
    return C.cached(`uk-wood:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const n = wk.noise(23), r = wk.rng(29);
      for (let i = 0; i < 420; i++) {
        const y0 = r() * h, len = r.range(0.2, 0.8) * w, x0 = r() * w - len * 0.3;
        g.strokeStyle = `rgba(0,0,0,${r.range(0.08, 0.3)})`;
        g.lineWidth = r.range(0.6, 2.2) * s.u;
        g.beginPath();
        for (let x = x0; x <= x0 + len; x += 24 * s.u) g.lineTo(x, y0 + n.n2(x / (300 * s.u), y0 / (50 * s.u)) * 14 * s.u);
        g.stroke();
      }
    });
  }

  // 色版缓冲：每个色版先画在这里，处理完以 multiply 叠到画面上（每帧整幅重画，不跨帧累积）
  let buf = null;
  /**
   * 色版：draw(g) 在缓冲上用 fillStyle（已设为本版颜色）填色面；画完带套版偏差、木纹、按 k 刷出，
   * 再以 multiply 叠印到 ctx。k 0→1 为「刷版」：dir 'x' 从左往右、'y' 从上往下的软边擦出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{cx:number,cy:number,zoom:number}} v 取景
   * @param {{color:string, k?:number, dir?:'x'|'y', reg?:number[], grain?:number, alpha?:number}} o reg 套版偏差 [dx, dy]（1080p 像素）
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  U.plate = function (ctx, s, v, o, draw) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    if (!buf || buf.canvas.width !== s.W || buf.canvas.height !== s.H) buf = C.offscreen(s.W, s.H);
    const g = buf.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, s.W, s.H);
    g.save();
    U.view(g, s, v);
    const reg = o.reg || [0, 0];
    g.translate(reg[0] * s.u, reg[1] * s.u);
    g.fillStyle = o.color;
    g.strokeStyle = o.color;
    draw(g);
    // 木纹：色面里一道道浅纹
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = o.grain ?? 0.35;
    g.drawImage(woodgrain(s), 0, 0);
    g.restore();
    // 刷版：软边擦出
    if (k < 1) {
      g.globalCompositeOperation = 'destination-in';
      const len = o.dir === 'y' ? s.H : s.W, soft = 0.22 * len, edge = -soft + k * (len + soft);
      const gr = o.dir === 'y' ? g.createLinearGradient(0, edge, 0, edge + soft) : g.createLinearGradient(edge, 0, edge + soft, 0);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, s.W, s.H);
      g.globalCompositeOperation = 'source-over';
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = (o.alpha ?? 1) * Math.min(1, 0.35 + k);
    ctx.drawImage(buf.canvas, 0, 0);
    ctx.restore();
  };

  /** ぼかし（色版里用）：矩形里由 a 端的满色渐变到 b 端透明；dir 'down' 上深下浅，'up' 下深上浅。 */
  U.bokashi = function (g, x, y, w, h, color, dir = 'down', amt = 1) {
    const gr = dir === 'up' ? g.createLinearGradient(0, y + h, 0, y) : g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, C.rgba(color, amt));
    gr.addColorStop(0.35, C.rgba(color, amt * 0.75));
    gr.addColorStop(1, C.rgba(color, 0));
    g.save();
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    g.restore();
  };

  /** 折线 → 路径（闭合可选）。 */
  U.path = function (g, pts, close = true) {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    if (close) g.closePath();
  };

  /** 平滑轮廓：控制点 → 等距重采样的点（Catmull-Rom），闭合时首尾相接。 */
  U.curve = function (pts, close = false, spacing = 3) {
    return C.smoothPath(close ? [...pts, pts[0]] : pts, spacing).pts;
  };

  /**
   * 墨线版：按总长进度 k 依次勾出一组轮廓（粗细均匀、圆头），先列出的先画。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{pts:number[][], close?:boolean, w?:number}[]} lines w 为线宽（已乘 u）
   * @param {{k?:number, width:number, color?:string}} o
   */
  U.keyline = function (ctx, lines, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const lens = lines.map((l) => {
      let L = 0;
      const pts = l.close ? [...l.pts, l.pts[0]] : l.pts;
      for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      return { pts, L };
    });
    let left = k * lens.reduce((a, l) => a + l.L, 0);
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    lens.forEach(({ pts, L }, li) => {
      if (left <= 0) return;
      ctx.lineWidth = lines[li].w ?? o.width;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      let acc = 0;
      for (let i = 1; i < pts.length; i++) {
        const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (acc + d > left) { const f = (left - acc) / d; ctx.lineTo(wk.lerp(pts[i - 1][0], pts[i][0], f), wk.lerp(pts[i - 1][1], pts[i][1], f)); break; }
        ctx.lineTo(pts[i][0], pts[i][1]);
        acc += d;
      }
      ctx.stroke();
      left -= L;
    });
    ctx.restore();
  };

  /** 圆头长条（胶囊形）的轮廓点：x,y 左上，w 宽，h 高。 */
  U.capsule = function (x, y, w, h, n = 14) {
    const r = h / 2, pts = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + (i / n) * Math.PI; pts.push([x + r + Math.cos(a) * r, y + r + Math.sin(a) * r]); }
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI; pts.push([x + w - r + Math.cos(a) * r, y + r + Math.sin(a) * r]); }
    return pts;
  };

  /**
   * 云带（すやり霞式的横云）：一条主长条加上缘错开的一两条短长条，返回几个胶囊轮廓（合起来是一条带台阶的云带）。
   * 画法：先用 2 倍线宽描所有胶囊的墨线，再用纸色填满所有胶囊，剩下的就是外轮廓（见 TECH.md）。
   * @param {{x:number, y:number, w:number, h:number, tiers?:number[][]}} o x,y 为主长条左上；tiers 为 [[左端比例, 宽比例, 抬高比例], …]
   * @returns {number[][][]}
   */
  U.cloudBand = function (o) {
    const tiers = o.tiers || [[0.12, 0.5, 0.55], [0.55, 0.3, 0.45]];
    return [U.capsule(o.x, o.y, o.w, o.h), ...tiers.map(([a, b, c]) => U.capsule(o.x + a * o.w, o.y - c * o.h, b * o.w, o.h))];
  };

  /** 几个闭合轮廓合成一条路径（非零环绕，重叠处不重复），用于整体裁剪或填色。 */
  U.union = function (g, polys) {
    g.beginPath();
    for (const pts of polys) { pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }
  };

  /** 画云带：墨线（按 k 勾出）、纸色填满。tint 由调用方在色版里填同一组胶囊。 */
  U.drawBand = function (ctx, s, caps, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k > 0) U.keyline(ctx, caps.map((pts) => ({ pts, close: true })), { k, width: 2 * (o.width ?? 2.2 * s.u) });
    ctx.save(); U.union(ctx, caps); ctx.clip(); U.paper(ctx, s); ctx.restore();
  };

  /**
   * 远山：层叠的山脊轮廓（底边封到 base），返回闭合点。
   * @param {{x0:number, x1:number, base:number, amp:number, peaks?:number[][], seed?:number}} o
   */
  U.range = function (o) {
    const top = C.ridge({ x0: o.x0, x1: o.x1, y: o.base, amp: o.amp, freq: o.freq ?? 1.6, peaks: o.peaks, step: o.step ?? 8, rough: 0.05, taper: o.taper ?? [0.08, 0.08], seed: o.seed ?? 1 });
    return [...top, [o.x1, o.base], [o.x0, o.base]];
  };

  /**
   * 程式化卷浪：浪身从水面升起、向前卷过、浪头内卷；浪头外缘一排白色浪沫爪。
   * 返回 { body, lip, claws, lines, spray }：body 浪身闭合轮廓，claws 浪沫爪（每个是闭合轮廓），lines 浪身里顺着浪背的流线（宜用纸色画成白线），spray 飞沫 [x, y, r]。
   * @param {{x:number, y:number, size:number, phase:number, curl?:number, dir?:number}} o x,y 为浪根（水面）；size 浪高；dir 1 向右卷、-1 向左
   */
  U.crest = function (o) {
    const S = o.size, d = o.dir ?? 1, ph = o.phase, c = o.curl ?? 1;
    const lift = 0.9 + 0.1 * Math.sin(ph * Math.PI * 2), roll = 0.75 + 0.25 * Math.sin(ph * Math.PI * 2 - 0.8);
    const X = (a) => o.x + a * S * d, Y = (b) => o.y - b * S * lift;
    const body = U.curve([[X(-1.2), Y(0)], [X(-0.7), Y(0.25)], [X(-0.2), Y(0.75)], [X(0.25), Y(1.0)], [X(0.7), Y(0.92)], [X(0.95 * roll + 0.05), Y(0.65 * c)], [X(0.78), Y(0.42 * c)], [X(0.55), Y(0.52)], [X(0.4), Y(0.35)], [X(0.55), Y(0.12)], [X(0.9), Y(0)]], true, 3);
    // 浪沫爪：沿浪头外缘向前下方伸出的小爪
    const claws = [];
    const lip = [[X(0.1), Y(0.98)], [X(0.45), Y(1.02)], [X(0.75), Y(0.9)], [X(0.95 * roll + 0.08), Y(0.62 * c)]];
    for (let i = 0; i < 7; i++) {
      const u = i / 6, seg = Math.min(2, Math.floor(u * 3)), f = u * 3 - seg;
      const a = lip[seg], b = lip[seg + 1];
      const bx = wk.lerp(a[0], b[0], f), by = wk.lerp(a[1], b[1], f);
      const len = S * (0.24 + 0.07 * Math.sin(ph * Math.PI * 2 + i * 1.3)) * (0.6 + 0.4 * u);
      const ang = -0.7 + u * 1.6, w = S * 0.075;
      const tx = bx + Math.cos(ang) * len * d, ty = by + Math.sin(ang) * len;
      claws.push(U.curve([[bx - w * d, by + w * 0.3], [wk.lerp(bx, tx, 0.5) - w * 0.2 * d, wk.lerp(by, ty, 0.5) - w * 0.6], [tx, ty], [wk.lerp(bx, tx, 0.55) + w * 0.4 * d, wk.lerp(by, ty, 0.55) + w * 0.5], [bx + w * d, by + w]], true, 2));
    }
    // 浪身里平行于浪背的几道墨线
    const lines = [0.25, 0.45, 0.65].map((q) => U.curve([[X(-1.0 + q * 0.6), Y(0.05)], [X(-0.45 + q * 0.4), Y(0.35 + q * 0.2)], [X(0.0 + q * 0.3), Y(0.62 + q * 0.2)], [X(0.35 + q * 0.2), Y(0.7 + q * 0.12)]], false, 3));
    // 浪花飞沫：浪头前上方的一串小圆点，按相位循环飞出、变小
    const spray = [];
    for (let i = 0; i < 9; i++) {
      const q = (ph * 1.3 + i / 9) % 1, a = -1.2 + (i % 3) * 0.35;
      spray.push([X(0.75 + q * 0.6 * Math.cos(a) + 0.1), Y(1.0 + q * 0.5 * -Math.sin(a) * 0.6), S * 0.035 * (1 - q) + S * 0.01]);
    }
    return { body, lip, claws, lines, spray };
  };

  /**
   * 水纹：一排排平行的波线（越近越疏、越粗），按 t 缓慢平移。画墨线或色线。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x0:number, x1:number, y0:number, y1:number, rows:number, t:number, width:number, color?:string, alpha?:number, k?:number, u:number}} o k 为从左往右画出的进度
   */
  U.ripples = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.lineCap = 'round';
    const r = wk.rng(41);
    for (let i = 0; i < o.rows; i++) {
      const q = Math.pow((i + 0.5) / o.rows, 1.5), y = wk.lerp(o.y0, o.y1, q), amp = (2 + 7 * q) * o.u, wl = (40 + 140 * q) * o.u;
      const ph = r() * 6 + o.t * (0.6 + q * 0.8), xa = o.x0 + r.range(0, 0.25) * (o.x1 - o.x0), xb = wk.lerp(xa, o.x1 - r.range(0, 0.2) * (o.x1 - o.x0), k);
      if (xb <= xa) continue;
      ctx.lineWidth = o.width * (0.5 + q);
      ctx.beginPath();
      for (let x = xa; x <= xb; x += 6 * o.u) ctx.lineTo(x, y + Math.sin(x / wl * Math.PI * 2 + ph) * amp);
      ctx.stroke();
    }
    ctx.restore();
  };

  /**
   * 题签：竖长方框（淡色底、墨色双线框），框里竖排标题；progress 盖上去的过程（淡入、略微落下）。
   * @param {{x:number, y:number, w:number, h:number, title:string, sub?:string, size:number, tint?:string, progress?:number, u:number}} o x,y 为左上
   */
  U.cartouche = function (ctx, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const e = wk.ease.cubicOut(k), u = o.u;
    ctx.save();
    ctx.globalAlpha = e;
    ctx.translate(0, (1 - e) * -8 * u);
    ctx.fillStyle = C.rgba(o.tint || P.pink, 0.55);
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 3 * u;
    ctx.strokeRect(o.x, o.y, o.w, o.h);
    ctx.lineWidth = 1.2 * u;
    ctx.strokeRect(o.x + 6 * u, o.y + 6 * u, o.w - 12 * u, o.h - 12 * u);
    ctx.restore();
    C.verticalText(ctx, o.title, { x: o.x + o.w / 2, y: o.y + o.size * 0.35, size: o.size, color: P.ink, alpha: 0.95 * e, gap: 0.08, progress: 1 });
  };

  /** 浮世绘后期：极轻颗粒与四角压暗（纸面本身已有纹理，不再调色）。 */
  U.finish = function (ctx, s) {
    wk.post.grain(ctx, s, { amount: 0.05, size: 1.4 });
    wk.post.vignette(ctx, s, { amount: 0.22, inner: 0.55 });
  };
})();
