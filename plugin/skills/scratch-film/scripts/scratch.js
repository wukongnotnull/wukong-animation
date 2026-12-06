/* 胶片直刻 · 风格积木 —— 挂在 wk.scratch 下。依赖 wk.c2d、wk.post（film-post）。
 * 直接在黑色胶片上刻划、上色的画面：黑底上的白色刻痕，线条每帧都轻微跳动（逐格手刻的结果），
 * 局部染上透明的颜色，两侧是片孔，图形随音乐的节拍跳动。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const K = (wk.scratch = {});
  const TAU = Math.PI * 2;

  /** 黑片与染色（STYLE.md「2. 色彩」） */
  K.palette = { leader: '#0B0A09', scratch: '#F4EFE2', red: '#E2483D', yellow: '#F2C94C', blue: '#3FA7D6', green: '#59C27A', magenta: '#D45AA8' };
  const P = K.palette;

  /** 黑色片基（每帧第一句）：近黑底。 */
  K.leader = function (ctx, s) {
    ctx.fillStyle = P.leader;
    ctx.fillRect(0, 0, s.W, s.H);
  };

  /**
   * 片孔与画格线：左右两列圆角方孔，随 offset 竖向滚动（胶片在走）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number} offset 滚动量（像素）
   */
  K.sprockets = function (ctx, s, offset) {
    const u = s.u, gap = 90 * u, w = 46 * u, h = 34 * u, off = ((offset % gap) + gap) % gap;
    ctx.save();
    ctx.fillStyle = '#2A2724';
    ctx.fillRect(0, 0, 110 * u, s.H);
    ctx.fillRect(s.W - 110 * u, 0, 110 * u, s.H);
    ctx.fillStyle = '#C9C2B4';
    for (let y = -gap + off; y < s.H + gap; y += gap) for (const x of [32 * u, s.W - 32 * u - w]) { ctx.beginPath(); ctx.roundRect(x, y, w, h, 6 * u); ctx.fill(); }
    ctx.restore();
  };

  // 每帧的抖动：同一帧号、同一线条种子结果固定
  function jit(s, seed) {
    return wk.rng((((s.frame ?? 0) * 7919) ^ (seed * 104729)) >>> 0);
  }

  /**
   * 刻痕线：沿路径的几股粗细不一的白线，每帧位置轻微跳动；color 给出时为染色刻痕。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{u:number, frame:number}} s
   * @param {number[][]} pts
   * @param {{color?:string, width?:number, jitter?:number, strands?:number, closed?:boolean, progress?:number, seed?:number}} [o]
   */
  K.line = function (ctx, s, pts, o = {}) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0 || pts.length < 2) return;
    const P2 = o.closed ? [...pts, pts[0]] : pts;
    const n = Math.max(2, Math.ceil(P2.length * pr));
    const r = jit(s, o.seed ?? 1), J = (o.jitter ?? 2.5) * s.u;
    ctx.save();
    ctx.strokeStyle = o.color || P.scratch;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const strands = o.strands ?? 3;
    for (let k = 0; k < strands; k++) {
      ctx.globalAlpha = k === 0 ? 1 : r.range(0.35, 0.7);
      ctx.lineWidth = (o.width ?? 4) * s.u * (k === 0 ? 1 : r.range(0.25, 0.6));
      const dx = r.range(-J, J), dy = r.range(-J, J);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const [x, y] = P2[i];
        const e = r.range(-J, J) * 0.5;
        i ? ctx.lineTo(x + dx + e, y + dy + e) : ctx.moveTo(x + dx, y + dy);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  /** 圆的点列。 */
  K.circlePts = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * r]);

  /**
   * 染色：一块透明的颜色（手涂在胶片上），边缘不齐、每帧轻微变化。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{u:number, frame:number}} s
   * @param {number[][]} poly
   * @param {{color:string, alpha?:number, seed?:number}} o
   */
  K.dye = function (ctx, s, poly, o) {
    const r = jit(s, (o.seed ?? 1) + 50), J = 6 * s.u;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = (o.alpha ?? 0.55) * r.range(0.85, 1);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    poly.forEach(([x, y], i) => { const px = x + r.range(-J, J), py = y + r.range(-J, J); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /**
   * 刻字：描边写出的文字，叠三遍、每遍错开一点（逐格刻的字）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{u:number, frame:number}} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, seed?:number}} o
   */
  K.text = function (ctx, s, text, o) {
    const r = jit(s, (o.seed ?? 1) + 99), J = 2.5 * s.u;
    ctx.save();
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(o.size), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = o.color || P.scratch;
    for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = k ? 0.5 : 1;
      ctx.lineWidth = (k ? 1.5 : 3.5) * s.u;
      ctx.strokeText(text, o.x + r.range(-J, J), o.y + r.range(-J, J));
    }
    ctx.restore();
  };

  /** 星芒：从中心放射的几道刻痕（节拍爆发）。 */
  K.burst = function (ctx, s, cx, cy, r0, r1, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (o.rot ?? 0);
      K.line(ctx, s, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], { width: o.width ?? 3, color: o.colors ? o.colors[i % o.colors.length] : undefined, seed: (o.seed ?? 1) + i, strands: 2 });
    }
  };

  /**
   * 节拍包络：给定拍速与时间，返回 0..1 的脉冲（拍点为 1，随后衰减）。
   * @param {number} t 全片时间 @param {number} bpm @param {number} [offset=0] @param {number} [decay=6]
   */
  K.pulse = function (t, bpm, offset = 0, decay = 6) {
    const beat = 60 / bpm, q = ((t - offset) % beat + beat) % beat;
    return t < offset ? 0 : Math.exp(-q * decay);
  };

  /** 直刻后期：颗粒、尘点划痕、闪烁。 */
  K.finish = function (ctx, s) {
    wk.post.grain(ctx, s, { amount: 0.35, size: 1.8 });
    wk.post.damage(ctx, s, { scratches: 2, dust: 6, alpha: 0.6 });
    wk.post.flicker(ctx, s, { amount: 0.08, speed: 14 });
  };
})();
