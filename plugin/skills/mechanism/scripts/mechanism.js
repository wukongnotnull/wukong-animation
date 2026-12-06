/* 分色机械图解 · 风格积木 —— 挂在 wk.mech 下。依赖 wk.c2d、wk.line（lineart）。
 * 分色机械图的画面：白底灰线的机构，按"系统"上色——动力一种颜色、传动一种、输出一种；
 * 着色的部分按真实传动比转起来，一个角落的图例告诉观众每种颜色是什么。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const L = wk.line;
  const M = (wk.mech = {});
  const TAU = Math.PI * 2;

  /** 白底、灰线与三系统色（STYLE.md「2. 色彩」） */
  M.palette = {
    bg: '#FAFAF8', ink: '#2A2D33', gray: '#B6BAC2', light: '#E9EBEE',
    power: '#E5484D', drive: '#3B82F6', output: '#22A06B', note: '#F5A524',
  };
  const P = M.palette;

  /** 白底（缓存）：极淡的点阵。每帧第一句。 */
  M.bg = function (ctx, s) {
    const img = wk.c2d.cached(`mech-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(42,45,51,0.07)';
      const st = 32 * s.u;
      for (let y = st / 2; y < h; y += st) for (let x = st / 2; x < w; x += st) { g.beginPath(); g.arc(x, y, 1.3 * s.u, 0, TAU); g.fill(); }
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 着色程度：0 为灰线稿，1 为该系统的颜色（填色由浅灰过渡到系统色）。
   * @param {string} color @param {number} k
   */
  M.tint = function (color, k) {
    const a = [1, 3, 5].map((i) => parseInt(P.light.slice(i, i + 2), 16));
    const b = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * wk.clamp(k))).join(',')})`;
  };

  /**
   * 齿轮：齿形 + 轮毂 + 减重孔，可转动；color/tint 决定填色。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, teeth:number, rot?:number, color:string, tint?:number, draw?:number, holes?:number, u:number}} o
   */
  M.gear = function (ctx, o) {
    const d = wk.clamp(o.draw ?? 1);
    if (d <= 0) return;
    const th = Math.min(12 * o.u, o.r * 0.12);
    const pts = L.gearPts(o.x, o.y, o.r, o.teeth, th, o.rot ?? 0);
    ctx.save();
    ctx.globalAlpha *= wk.seg(d, 0.4, 1);
    // 齿形外轮廓 + 减重孔（evenodd：孔是空的，露出背景）
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    const n = o.holes ?? 5;
    for (let i = 0; i < n; i++) {
      const a = (o.rot ?? 0) + (i / n) * TAU, hx = o.x + Math.cos(a) * o.r * 0.55, hy = o.y + Math.sin(a) * o.r * 0.55;
      ctx.moveTo(hx + o.r * 0.16, hy);
      ctx.arc(hx, hy, o.r * 0.16, 0, TAU);
    }
    ctx.fillStyle = M.tint(o.color, o.tint ?? 0);
    ctx.fill('evenodd');
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.2 * o.u;
    ctx.stroke();
    ctx.restore();
    L.path(ctx, pts, { color: P.ink, width: 1.8 * o.u, progress: d });
    L.circle(ctx, o.x, o.y, o.r * 0.18, { color: P.ink, width: 1.8 * o.u, progress: d });
    ctx.save();
    ctx.globalAlpha *= wk.seg(d, 0.5, 1);
    ctx.fillStyle = P.ink;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.07, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  /**
   * 链条：绕在两个齿轮外的闭环，链节随 offset 沿环移动。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{a:{x:number,y:number,r:number}, b:{x:number,y:number,r:number}, offset:number, color:string, tint?:number, draw?:number, u:number}} o offset 链条走过的长度（像素）
   */
  M.chain = function (ctx, o) {
    const d = wk.clamp(o.draw ?? 1);
    if (d <= 0) return;
    const { a, b } = o;
    // 外公切线（a 大 b 小，横向排列）
    const dx = b.x - a.x, dy = b.y - a.y, D = Math.hypot(dx, dy), base = Math.atan2(dy, dx);
    const phi = Math.acos((a.r - b.r) / D);
    const t1 = base + phi, t2 = base - phi;
    const pts = [];
    const arc = (c, s0, s1, n) => { for (let i = 0; i <= n; i++) { const t = s0 + ((s1 - s0) * i) / n; pts.push([c.x + Math.cos(t) * c.r, c.y + Math.sin(t) * c.r]); } };
    arc(a, t1, t2 + TAU, 40);
    arc(b, t2, t1, 20);
    pts.push(pts[0]);
    L.path(ctx, pts, { color: P.ink, width: 6 * o.u, progress: d });
    L.path(ctx, pts, { color: M.tint(o.color, o.tint ?? 0), width: 3.5 * o.u, progress: d });
    if (d < 1) return;
    // 链节：沿环等距的小点
    let total = 0;
    const seg = [];
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); total += l; }
    const pitch = 14 * o.u;
    ctx.save();
    ctx.fillStyle = P.ink;
    for (let s = ((o.offset % pitch) + pitch) % pitch; s < total; s += pitch) {
      let t = s, i = 0;
      while (i < seg.length - 1 && t > seg[i]) { t -= seg[i]; i++; }
      const k = seg[i] ? t / seg[i] : 0;
      ctx.beginPath();
      ctx.arc(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, 2.2 * o.u, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  /** 曲柄与踏板：从轴心伸出的臂，末端一个踏板（踏板保持水平）。 */
  M.crank = function (ctx, o) {
    const d = wk.clamp(o.draw ?? 1);
    if (d <= 0) return;
    const ex = o.x + Math.cos(o.rot) * o.len, ey = o.y + Math.sin(o.rot) * o.len;
    ctx.save();
    ctx.globalAlpha *= d;
    ctx.lineCap = 'round';
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 22 * o.u;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = M.tint(o.color, o.tint ?? 0);
    ctx.lineWidth = 17 * o.u;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = M.tint(o.color, o.tint ?? 0);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2 * o.u;
    ctx.beginPath();
    ctx.roundRect(ex - 40 * o.u, ey - 12 * o.u, 80 * o.u, 24 * o.u, 5 * o.u);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  /** 车轮：轮圈、轮胎、辐条，可转动。 */
  M.wheel = function (ctx, o) {
    const d = wk.clamp(o.draw ?? 1);
    if (d <= 0) return;
    const c = M.tint(o.color, o.tint ?? 0);
    ctx.save();
    ctx.globalAlpha *= wk.seg(d, 0.4, 1);
    ctx.strokeStyle = c;
    ctx.lineWidth = 22 * o.u;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = P.gray;
    ctx.lineWidth = 1.4 * o.u;
    for (let i = 0; i < 18; i++) {
      const a = (o.rot ?? 0) + (i / 18) * TAU;
      ctx.beginPath(); ctx.moveTo(o.x + Math.cos(a) * o.r * 0.1, o.y + Math.sin(a) * o.r * 0.1); ctx.lineTo(o.x + Math.cos(a + 0.35) * (o.r - 14 * o.u), o.y + Math.sin(a + 0.35) * (o.r - 14 * o.u)); ctx.stroke();
    }
    ctx.restore();
    L.circle(ctx, o.x, o.y, o.r + 11 * o.u, { color: P.ink, width: 2 * o.u, progress: d });
    L.circle(ctx, o.x, o.y, o.r - 11 * o.u, { color: P.ink, width: 1.6 * o.u, progress: d });
    // 气门嘴：看得出轮子在转
    if (d >= 1) {
      const a = o.rot ?? 0;
      ctx.save();
      ctx.fillStyle = P.ink;
      ctx.beginPath(); ctx.arc(o.x + Math.cos(a) * (o.r - 16 * o.u), o.y + Math.sin(a) * (o.r - 16 * o.u), 4 * o.u, 0, TAU); ctx.fill();
      ctx.restore();
    }
  };

  /** 转向箭头：围着轴心的一段弧形箭头（表示转动方向）。 */
  M.spin = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const a0 = o.a0 ?? -2.4, a1 = a0 + (o.span ?? 1.4) * (o.dir ?? 1);
    L.arrow(ctx, L.arcPts(o.x, o.y, o.r, a0, a1, 24), { color: o.color, width: 3.5 * o.u, head: 14 * o.u, progress: pr });
  };

  /**
   * 图例：几行"色块 + 名称 + 说明"，逐行出现。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, rows:[string,string,string][], progress?:number, u:number}} o rows: [颜色, 名称, 说明]
   */
  M.legend = function (ctx, o) {
    const u = o.u;
    o.rows.forEach(([c, name, note], i) => {
      const k = wk.stagger(o.progress ?? 1, i, o.rows.length, 0, 1, 0.5);
      if (k <= 0) return;
      const y = o.y + i * 52 * u;
      ctx.save();
      ctx.globalAlpha *= k;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.roundRect(o.x, y - 14 * u, 28 * u, 28 * u, 6 * u);
      ctx.fill();
      ctx.restore();
      L.label(ctx, name, { x: o.x + 42 * u, y, size: 26 * u, color: P.ink, family: 'Noto Sans SC', weight: '700', progress: k });
      L.label(ctx, note, { x: o.x + 150 * u, y, size: 22 * u, color: '#6B7280', family: 'Noto Sans SC', progress: k });
    });
  };

  /** 文字：标题与说明。 */
  M.text = (ctx, text, o) => L.label(ctx, text, { color: P.ink, family: 'Noto Sans SC', ...o });
})();
