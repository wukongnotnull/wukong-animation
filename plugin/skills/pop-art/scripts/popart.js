/* 波普网点 · 风格积木 —— 挂在 wk.popart 下。依赖 wk.c2d、wk.post（film-post 的 halftone）。
 * 印刷漫画被放大后的画面：粗黑轮廓、平涂原色（红黄蓝黑白）、规则的大网点（肤色、阴影、背景）、
 * 放射线背景、锯齿爆炸框里的拟声大字、对话气泡、黄色旁白框，四周一圈漫画格的黑框。
 * 用法：
 *   const P = wk.popart;
 *   P.paper(ctx, s);
 *   P.rays(ctx, { x, y, r, n: 24, rot: t * 0.05, colors: [P.palette.yellow, P.palette.paper] });
 *   P.shape(ctx, (g) => g.arc(x, y, R, 0, Math.PI * 2), { fill: P.palette.red, dots: { color: P.palette.ink, step: 16 * s.u, density: P.shade(x, y, R) }, line: 8 * s.u });
 *   P.burst(ctx, { x, y, rx, ry, pop: wk.seg(t, 0.6, 1) }); P.word(ctx, '叮铃铃', { x, y, size: 150 * s.u, pop: k });
 *   P.panel(ctx, s);
 * 长度参数都是已乘 s.u 的像素。随机只来自 seed；每帧结果只取决于传入的进度。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const P = (wk.popart = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」）：纸白、墨黑、三原色 */
  P.palette = { paper: '#FBF4E4', ink: '#151515', red: '#E4322B', yellow: '#FFD23F', blue: '#1F6FD1' };
  const PAL = P.palette;

  /** 回弹进度：0..1 → 先冲过头再落回 1（弹出用）。 */
  P.pop = function (k) {
    const x = wk.clamp(k);
    if (x <= 0) return 0;
    const c1 = 2.2, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  /** 印刷纸（缓存）：略暖的白，极细的纸纤维。每帧第一句。 */
  P.paper = function (ctx, s) {
    ctx.drawImage(C.paper(s.W, s.H, { color: PAL.paper, seed: 79, mottle: 0.01, fibers: 90, grain: 0.03 }), 0, 0);
  };

  /** 取景：以 (cx, cy) 为中心放大 zoom 倍后执行 draw()。 */
  P.view = function (ctx, s, v, draw) {
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw();
    ctx.restore();
  };

  /**
   * 明暗函数：圆形 / 椭圆的形上，离光越远网点越大。返回 (x, y) => 0..1，给 dots.density。
   * @param {number} cx @param {number} cy @param {number} r 形的半径
   * @param {{dir?:number, from?:number, to?:number, max?:number}} [o] dir 背光方向（弧度，缺省右下）；from..to 为沿背光方向的投影区间（-1..1）
   */
  P.shade = function (cx, cy, r, o = {}) {
    const a = o.dir ?? Math.PI / 4, dx = Math.cos(a), dy = Math.sin(a), f = o.from ?? -0.1, to = o.to ?? 0.9, mx = o.max ?? 1;
    return (x, y) => mx * wk.smoothstep(f, to, ((x - cx) * dx + (y - cy) * dy) / r);
  };

  /**
   * 网点：规则网格上的圆点，点的大小随 density(x, y) 变；grow 0..1 让点由小变大，
   * front 给了就从一点向外铺开（{ x, y, r, soft }：r 为前沿半径，soft 为过渡宽度）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, step:number, angle?:number, color:string, density:number|((x:number,y:number)=>number), grow?:number, front?:{x:number,y:number,r:number,soft:number}}} o
   */
  P.dots = function (ctx, o) {
    const g = o.grow ?? 1, fr = o.front, dens = typeof o.density === 'function' ? o.density : () => o.density;
    if (g <= 0 || (fr && fr.r <= 0)) return;
    wk.post.halftone(ctx, {
      x: o.x, y: o.y, w: o.w, h: o.h, step: o.step, angle: o.angle ?? Math.PI / 4, color: o.color,
      density: (x, y) => {
        let d = dens(x, y) * g * g;
        if (fr) d *= wk.clamp((fr.r - Math.hypot(x - fr.x, y - fr.y)) / fr.soft);
        return d;
      },
    });
  };

  /**
   * 一个形：平涂 → （可选）网点 → 粗黑轮廓。path(g) 往当前路径里加子路径（不要 beginPath）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {(g:CanvasRenderingContext2D)=>void} path
   * @param {{fill?:string, dots?:object, line?:number, lineColor?:string, rule?:'nonzero'|'evenodd'}} o
   *   dots 同 P.dots 的参数（x/y/w/h 缺省取 bounds）；line 为轮廓宽度，0 不描
   * @param {number[]} [bounds] [x, y, w, h]，网点的范围
   */
  P.shape = function (ctx, path, o, bounds) {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(o.rule || 'nonzero'); }
    if (o.dots) {
      ctx.save();
      ctx.clip(o.rule || 'nonzero');
      const [bx, by, bw, bh] = bounds || [0, 0, ctx.canvas.width, ctx.canvas.height];
      P.dots(ctx, { x: bx, y: by, w: bw, h: bh, ...o.dots });
      ctx.restore();
    }
    if (o.line) {
      if (o.dots) { ctx.beginPath(); path(ctx); } // 网点用掉了当前路径，描边前重画一次外形
      ctx.lineWidth = o.line;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = o.lineColor || PAL.ink;
      ctx.stroke();
    }
    ctx.restore();
  };

  /** 粗黑线（折线或二次曲线串），两头圆。pts 为 [[x,y],…]；smooth 为 true 时经过各中点平滑。 */
  P.stroke = function (ctx, pts, w, o = {}) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (o.smooth && pts.length > 2) {
      for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    } else for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = o.color || PAL.ink;
    ctx.stroke();
    ctx.restore();
  };

  /**
   * 放射线背景：从一点出发、两色相间的楔形。
   * @param {{x:number, y:number, r:number, n:number, rot?:number, colors:string[], width?:number}} o width 为色楔占一格的比例（缺省 0.5）
   */
  P.rays = function (ctx, o) {
    const [a, b] = o.colors, n = o.n, rot = o.rot ?? 0, wd = o.width ?? 0.5;
    ctx.save();
    ctx.fillStyle = b;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = a;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * TAU, a1 = a0 + (wd / n) * TAU;
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + Math.cos(a0) * o.r, o.y + Math.sin(a0) * o.r);
      ctx.lineTo(o.x + Math.cos(a1) * o.r, o.y + Math.sin(a1) * o.r);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  };

  /**
   * 集中线 / 速度线：从外向一点（或沿一个方向）的楔形黑线。
   * @param {{x:number, y:number, r0:number, r1:number, n:number, width:number, seed?:number, k?:number, angle?:number, spread?:number}} o
   *   给了 angle 就是平行的速度线（spread 为宽度范围），否则是向 (x, y) 集中的线；k 0..1 为线伸出多少
   */
  P.lines = function (ctx, o) {
    const r = wk.rng(o.seed ?? 7), k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.fillStyle = o.color || PAL.ink;
    ctx.beginPath();
    for (let i = 0; i < o.n; i++) {
      const w = o.width * r.range(0.5, 1.2), L0 = r.range(0, 0.35), L1 = r.range(0.75, 1);
      let ax, ay, bx, by, nx, ny;
      if (o.angle != null) {
        const off = r.range(-1, 1) * (o.spread ?? 200), ca = Math.cos(o.angle), sa = Math.sin(o.angle);
        const s0 = o.r0 + (o.r1 - o.r0) * L0, s1 = s0 + (o.r0 + (o.r1 - o.r0) * L1 - s0) * k;
        ax = o.x + ca * s0 - sa * off; ay = o.y + sa * s0 + ca * off;
        bx = o.x + ca * s1 - sa * off; by = o.y + sa * s1 + ca * off;
        nx = -sa; ny = ca;
      } else {
        const a = (i / o.n) * TAU + r.range(-0.6, 0.6) * (TAU / o.n), ca = Math.cos(a), sa = Math.sin(a);
        const s1 = o.r1, s0 = s1 - (s1 - (o.r0 + (o.r1 - o.r0) * L0)) * k;
        ax = o.x + ca * s1; ay = o.y + sa * s1; bx = o.x + ca * s0; by = o.y + sa * s0;
        nx = -sa; ny = ca;
      }
      ctx.moveTo(ax + nx * w, ay + ny * w);
      ctx.lineTo(bx, by);
      ctx.lineTo(ax - nx * w, ay - ny * w);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  };

  /** 锯齿爆炸框的外形点列（与时间无关）。 */
  P.burstPts = function (o) {
    const r = wk.rng(o.seed ?? 3), n = o.spikes ?? 14, jag = o.jag ?? 0.32, pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU + r.range(-0.4, 0.4) * (Math.PI / n), out = i % 2 === 0;
      const k = out ? 1 + r.range(-0.12, 0.12) : 1 - jag + r.range(-0.08, 0.08);
      pts.push([Math.cos(a) * k, Math.sin(a) * k]);
    }
    return pts;
  };

  /**
   * 锯齿爆炸框：带黑色投影的星形，pop 0..1 弹出（先冲过头）。
   * @param {{x:number, y:number, rx:number, ry:number, pop?:number, rot?:number, fill?:string, line:number, shadow?:number, spikes?:number, jag?:number, seed?:number, inner?:string}} o
   *   inner 给了就在里面再套一圈小一号的色框
   */
  P.burst = function (ctx, o) {
    const k = P.pop(o.pop ?? 1);
    if (k <= 0) return;
    const pts = P.burstPts(o), sh = o.shadow ?? o.line * 1.6;
    const trace = (g, sc, dx, dy) => pts.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, dx + x * o.rx * sc, dy + y * o.ry * sc));
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot ?? 0);
    ctx.scale(k, k);
    ctx.fillStyle = PAL.ink;
    ctx.beginPath(); trace(ctx, 1, sh, sh); ctx.closePath(); ctx.fill();
    P.shape(ctx, (g) => { trace(g, 1, 0, 0); g.closePath(); }, { fill: o.fill || PAL.yellow, line: o.line });
    if (o.inner) P.shape(ctx, (g) => { trace(g, 0.72, 0, 0); g.closePath(); }, { fill: o.inner, line: o.line * 0.5 });
    ctx.restore();
  };

  /**
   * 对话气泡：椭圆加一个尖尾，白底黑边；pop 0..1 弹出。
   * @param {{x:number, y:number, rx:number, ry:number, tail:number[], pop?:number, line:number, fill?:string}} o tail 为尖尾指向的点
   */
  P.bubble = function (ctx, o) {
    const k = P.pop(o.pop ?? 1);
    if (k <= 0) return;
    const [tx, ty] = o.tail, a = Math.atan2(ty - o.y, tx - o.x), w = 0.32;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(k, k);
    const path = (g) => {
      g.ellipse(0, 0, o.rx, o.ry, 0, a + w, a - w + TAU);
      g.lineTo(tx - o.x, ty - o.y);
      g.closePath();
    };
    P.shape(ctx, path, { fill: o.fill || '#FFFFFF', line: o.line });
    ctx.restore();
  };

  /**
   * 拟声大字：每个字单独描粗黑边、压一层黑色投影，略带倾斜，逐字弹出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, pop?:number, fill?:string, line?:number, shadow?:number, rot?:number, tilt?:number, spacing?:number, rise?:number, seed?:number}} o
   *   (x, y) 为整行中心；tilt 为字与字之间交替的倾角；rise 为逐字上扬（每字抬高 size 的比例）
   */
  P.word = function (ctx, text, o) {
    const chars = [...text], n = chars.length, size = o.size, sp = (o.spacing ?? 0.92) * size, r = wk.rng(o.seed ?? 5);
    const line = o.line ?? size * 0.13, sh = o.shadow ?? size * 0.07, p = o.pop ?? 1;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot ?? 0);
    ctx.font = wk.font('Noto Sans SC', Math.round(size), '900');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    chars.forEach((ch, i) => {
      const k = P.pop(wk.stagger(p, i, n, 0, 1, 0.55)), jr = r.range(-1, 1);
      if (k <= 0) return;
      const x = (i - (n - 1) / 2) * sp, y = -(i - (n - 1) / 2) * (o.rise ?? 0) * size + jr * size * 0.04;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i % 2 ? -1 : 1) * (o.tilt ?? 0.08) + jr * 0.04);
      ctx.scale(k, k);
      ctx.fillStyle = PAL.ink;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = line;
      ctx.strokeText(ch, sh, sh);
      ctx.fillText(ch, sh, sh);
      ctx.strokeText(ch, 0, 0);
      ctx.fillStyle = o.fill || PAL.yellow;
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  };

  /**
   * 旁白框：黄底黑边的矩形，黑色粗体字；pop 0..1 由左向右展开。
   * @param {{x:number, y:number, size:number, pop?:number, fill?:string, line:number, pad?:number}} o (x, y) 为左上角
   */
  P.caption = function (ctx, text, o) {
    const k = wk.ease.cubicOut(wk.clamp(o.pop ?? 1));
    if (k <= 0) return;
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
    const pad = o.pad ?? o.size * 0.45, w = ctx.measureText(text).width + pad * 2, h = o.size + pad * 1.3;
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(o.x + o.line * 1.4, o.y + o.line * 1.4, w * k, h);
    P.shape(ctx, (g) => g.rect(o.x, o.y, w * k, h), { fill: o.fill || PAL.yellow, line: o.line });
    ctx.beginPath(); ctx.rect(o.x, o.y, w * k, h); ctx.clip();
    ctx.fillStyle = PAL.ink;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, o.x + pad, o.y + h / 2 + o.size * 0.04);
    ctx.restore();
    return [w, h];
  };

  /**
   * 网点铺开（转场）：新画面透过一格格由小变大的圆点盖上来，点从 origin 一侧先长满。
   * 先把旧画面画好，再调用它；draw() 里画新画面。k ≥ 1 时直接画新画面。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number} k 0..1
   * @param {()=>void} draw
   * @param {{x?:number, y?:number, step?:number, soft?:number}} [o] origin 为画面比例坐标（缺省左上），step 为点距（1080p 像素）
   */
  P.dotWipe = function (ctx, s, k, draw, o = {}) {
    if (k <= 0) return;
    if (k >= 1) { draw(); return; }
    const step = (o.step ?? 44) * s.u, ox = (o.x ?? 0) * s.W, oy = (o.y ?? 0) * s.H, soft = o.soft ?? 0.45;
    const far = Math.max(Math.hypot(ox, oy), Math.hypot(s.W - ox, oy), Math.hypot(ox, s.H - oy), Math.hypot(s.W - ox, s.H - oy));
    const q = k * (1 + soft); // 匀速铺开：每一帧新盖上的面积差不多，帧差不起尖峰
    ctx.save();
    ctx.beginPath();
    for (let y = step / 2; y < s.H + step; y += step) for (let x = ((y / step) % 2 < 1 ? 0 : step / 2); x < s.W + step; x += step) {
      const d = Math.hypot(x - ox, y - oy) / far, g = wk.clamp((q - d) / soft);
      if (g <= 0) continue;
      const rr = step * 0.8 * Math.sqrt(g);
      ctx.moveTo(x + rr, y);
      ctx.arc(x, y, rr, 0, TAU);
    }
    ctx.clip();
    draw();
    ctx.restore();
  };

  /** 撞击后的晃动：[dx, dy]，t0 起 dur 秒内衰减（确定性）。 */
  P.shake = function (t, t0, dur, amp) {
    const x = (t - t0) / dur;
    if (x < 0 || x > 1) return [0, 0];
    const e = amp * Math.pow(1 - x, 2);
    return [e * Math.sin(x * 38), e * Math.cos(x * 29) * 0.6];
  };

  /**
   * 漫画格：四周一圈纸白的格边与粗黑格框（画面像被裁下来的一格）。每帧最后一句。
   * @param {{gutter?:number, line?:number}} [o] 1080p 像素
   */
  P.panel = function (ctx, s, o = {}) {
    const g = (o.gutter ?? 22) * s.u, lw = (o.line ?? 9) * s.u;
    ctx.save();
    ctx.fillStyle = PAL.paper;
    ctx.beginPath();
    ctx.rect(0, 0, s.W, s.H);
    ctx.rect(g, g, s.W - 2 * g, s.H - 2 * g);
    ctx.fill('evenodd');
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'miter';
    ctx.strokeRect(g + lw / 2, g + lw / 2, s.W - 2 * g - lw, s.H - 2 * g - lw);
    ctx.restore();
  };
})();
