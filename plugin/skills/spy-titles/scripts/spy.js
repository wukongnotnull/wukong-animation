/* 谍战片头 · 风格积木 —— 挂在 wk.spy 下。依赖 wk.c2d、wk.vg（svg-gsap）。
 * 上世纪中叶悬疑片片头式的平面动画：黑、米白、朱红三色；画面被移动的色条、斜线和分割线
 * 不断切开又合上；人物与物件只有手剪般的硬边剪影（礼帽人影、旋梯、电话、钥匙孔、车窗、铁轨）；
 * 窄体粗字压在色条上随条滑入、被条的前沿裁切；圆形光圈收放。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const S = (wk.spy = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = { black: '#14120F', cream: '#EDE3CC', red: '#E0432A' };
  const P = S.palette;

  const shapes = new Map();
  /** 按 key 缓存一条 Path2D（形状只由 key 决定，与时间无关）。 */
  const shape = (key, build) => { if (!shapes.has(key)) shapes.set(key, V.polyPath(build())); return shapes.get(key); };

  /**
   * 手剪边：把多边形每条边按 step 细分，细分点沿法线轻微错位，转角也略挪（同一 seed 结果相同）。
   * @param {number[][]} pts @param {number} [seed=1] @param {number} [amt=2] 错位幅度 @param {number} [step=60] 细分间距
   * @returns {number[][]}
   */
  S.cut = function (pts, seed = 1, amt = 2, step = 60) {
    const r = wk.rng(seed), out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, n = Math.max(1, Math.round(L / step));
      out.push([a[0] + r.range(-amt, amt) * 0.5, a[1] + r.range(-amt, amt) * 0.5]);
      for (let j = 1; j < n; j++) {
        const k = (j + r.range(-0.25, 0.25)) / n, o = r.range(-amt, amt);
        out.push([a[0] + dx * k - (dy / L) * o, a[1] + dy * k + (dx / L) * o]);
      }
    }
    return out;
  };

  /** 底色（每帧第一句）。 */
  S.bg = function (ctx, s, color) { ctx.fillStyle = color || P.black; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3); };

  /**
   * 色条：中心 (x, y)、方向 angle、全长 len、粗 w 的长条，只露出沿长度 [a, b]（0..1）的一段。
   * 两条长边是手剪的不规整边，固定在色条自身坐标里（滑动时边不抖）。w 不要逐帧变化（形状按 w 缓存）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, angle?:number, len:number, w:number, color:string, a?:number, b?:number, seed?:number, rough?:number}} o
   */
  S.strip = function (ctx, o) {
    const a = wk.clamp(o.a ?? 0), b = wk.clamp(o.b ?? 1);
    if (b - a <= 0.0005) return;
    const L = Math.round(o.len), w = Math.round(o.w * 2) / 2, rough = o.rough ?? Math.min(3, w * 0.12);
    const p = shape(`strip:${L}:${w}:${o.seed ?? 1}:${rough.toFixed(2)}`, () => S.cut([[-L / 2, -w / 2], [L / 2, -w / 2], [L / 2, w / 2], [-L / 2, w / 2]], o.seed ?? 1, rough, 90));
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.angle) ctx.rotate(o.angle);
    ctx.beginPath();
    ctx.rect(-L / 2 + a * L, -w, (b - a) * L, w * 2);
    ctx.clip();
    ctx.fillStyle = o.color;
    ctx.fill(p);
    ctx.restore();
  };

  /**
   * 条带幕：一组宽窄不一的平行色条，合起来盖满画面（转场与开场用）。
   * mode 'cover'：k 0→1 各条从两端交错伸入、盖满；mode 'open'：k 0→1 各条沿各自方向退出、露出下面的画。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{k:number, mode?:'cover'|'open', angle?:number, n?:number, color?:string|string[], seed?:number, overlap?:number}} o
   */
  S.blinds = function (ctx, s, o) {
    const k = wk.clamp(o.k), open = o.mode === 'open';
    if ((!open && k <= 0) || (open && k >= 1)) return;
    const n = o.n ?? 6, ang = o.angle ?? 0, D = Math.hypot(s.W, s.H) * 1.04, seed = o.seed ?? 3, r = wk.rng(seed);
    const ws = Array.from({ length: n }, () => r.range(0.6, 1.5)), sum = ws.reduce((x, y) => x + y, 0);
    const order = Array.from({ length: n }, (_, i) => i).sort((x, y) => ((x * 7 + seed) % n) - ((y * 7 + seed) % n) || x - y);
    const colors = Array.isArray(o.color) ? o.color : [o.color || P.black];
    let off = -D / 2;
    ws.forEach((wi, i) => {
      const th = (wi / sum) * D, c = off + th / 2;
      off += th;
      const ki = wk.ease.cubicInOut(wk.stagger(k, order.indexOf(i), n, 0, 1, o.overlap ?? 0.55));
      const flip = i % 2 === 1;
      const [a, b] = open ? (flip ? [0, 1 - ki] : [ki, 1]) : flip ? [1 - ki, 1] : [0, ki];
      S.strip(ctx, { x: s.W / 2 - Math.sin(ang) * c, y: s.H / 2 + Math.cos(ang) * c, angle: ang, len: D, w: th + 5 * s.u, color: colors[i % colors.length], a, b, seed: seed * 31 + i, rough: 2 * s.u });
    });
  };

  /** 分割线：从 (x0, y0) 到 (x1, y1) 的细线，露出 [a, b] 一段（线从一头划出、从另一头收走）。 */
  S.rule = function (ctx, x0, y0, x1, y1, w, color, a = 0, b = 1) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    S.strip(ctx, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, angle: Math.atan2(y1 - y0, x1 - x0), len, w, color, a, b, seed: 5, rough: Math.min(0.8, w * 0.15) });
  };

  const DISC = (seed) => shape(`disc:${seed}`, () => { const r = wk.rng(seed); return Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * TAU, rr = 1 + r.range(-0.008, 0.008); return [Math.cos(a) * rr, Math.sin(a) * rr]; }); });

  /** 圆片：手剪的不太圆的圆。 */
  S.disc = function (ctx, x, y, r, color, seed = 1) {
    if (r <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.fillStyle = color; ctx.fill(DISC(seed)); ctx.restore();
  };

  /**
   * 光圈：圆外全部涂 color；r ≤ 0 时整幅涂满（收拢到黑）。
   * @param {{x:number, y:number, r:number, color?:string}} o
   */
  S.iris = function (ctx, s, o) {
    ctx.save();
    ctx.fillStyle = o.color || P.black;
    if (o.r <= 0.5) { ctx.fillRect(0, 0, s.W, s.H); ctx.restore(); return; }
    ctx.translate(o.x, o.y);
    const p = new Path2D();
    p.rect(-s.W * 2, -s.H * 2, s.W * 4, s.H * 4);
    const m = new DOMMatrix().scale(o.r, o.r);
    p.addPath(DISC(9), m);
    ctx.fill(p, 'evenodd');
    ctx.restore();
  };

  /** 瞄准环：一圈细环加四道刻线，k 0→1 由大收到 r。 */
  S.scope = function (ctx, x, y, r, color, k = 1, u = 1) {
    const e = wk.ease.cubicOut(wk.clamp(k));
    if (e <= 0) return;
    const rr = r * (1 + 1.6 * (1 - e));
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 * u;
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3 * u;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + (1 - e) * 1.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * rr * 0.86, Math.sin(a) * rr * 0.86); ctx.lineTo(Math.cos(a) * rr * 1.14, Math.sin(a) * rr * 1.14); ctx.stroke(); }
    ctx.restore();
  };

  // —— 剪影 ——
  // 礼帽人影（正面，竖起衣领、手插口袋）：右半边轮廓，单位高 1，头顶在 y=0、脚在 y=1。
  const HALF = [[0, 0.013], [0.024, 0], [0.057, 0.011], [0.066, 0.066], [0.122, 0.074], [0.124, 0.091], [0.053, 0.095], [0.051, 0.136], [0.041, 0.169], [0.08, 0.148], [0.087, 0.2], [0.142, 0.223], [0.16, 0.31], [0.168, 0.46], [0.152, 0.585], [0.156, 0.73], [0.088, 0.736], [0.082, 0.955], [0.12, 0.985], [0.12, 1], [0.022, 1], [0.025, 0.775], [0, 0.757]];
  const FIGURE = (seed) => shape(`figure:${seed}`, () => S.cut([...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])], seed, 0.0035, 0.09));

  /**
   * 礼帽人影：站立的正面剪影。脚底中心在 (x, y)，高 h；lean 身体倾斜；flip 左右翻转。
   * 只露半身时由调用方先裁切（车窗、钥匙孔、条带缝）。
   * @param {{x:number, y:number, h:number, color?:string, lean?:number, flip?:boolean, seed?:number}} o
   */
  S.figure = function (ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.transform(o.flip ? -1 : 1, 0, -(o.lean ?? 0), 1, 0, 0);
    ctx.scale(o.h, o.h);
    ctx.translate(0, -1);
    ctx.fillStyle = o.color || P.black;
    ctx.fill(FIGURE(o.seed ?? 2));
    ctx.restore();
  };

  /**
   * 奔跑的人影（侧面）：礼帽、前倾的身体、扬起的衣摆，四肢按 phase（弧度，一圈一个步态周期）摆动。
   * 脚底在 (x, y)，高 h，rot 整体旋转（旋梯上沿径向站立时用）。
   * @param {{x:number, y:number, h:number, phase?:number, color?:string, flip?:boolean, rot?:number}} o
   */
  S.runner = function (ctx, o) {
    const ph = o.phase ?? 0, lean = 0.34;
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.flip ? -1 : 1) * o.h, o.h);
    ctx.fillStyle = ctx.strokeStyle = o.color || P.black;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 3;
    const hip = [0, -0.47 - 0.025 * Math.abs(Math.sin(ph))];
    const sh = [hip[0] + Math.sin(lean) * 0.3, hip[1] - Math.cos(lean) * 0.3];
    const limb = (p0, a1, l1, a2, l2, w, foot) => {
      const k = [p0[0] + Math.sin(a1) * l1, p0[1] + Math.cos(a1) * l1], f = [k[0] + Math.sin(a2) * l2, k[1] + Math.cos(a2) * l2];
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(k[0], k[1]); ctx.lineTo(f[0], f[1]);
      if (foot) ctx.lineTo(f[0] + Math.cos(a2) * foot, f[1] - Math.sin(a2) * foot);
      ctx.stroke();
    };
    for (const p of [ph, ph + Math.PI]) {
      const th = 0.85 * Math.sin(p), bend = 0.2 + 1.15 * Math.max(0, Math.sin(p - 1.9));
      limb(hip, th, 0.25, th - bend, 0.24, 0.078, 0.075);
      const ar = -0.9 * Math.sin(p);
      limb([sh[0] - 0.01, sh[1] + 0.03], ar, 0.15, ar + 1.1, 0.14, 0.052, 0);
    }
    const tail = 0.03 * Math.sin(ph * 2);
    ctx.beginPath();
    ctx.moveTo(sh[0] + 0.07, sh[1] - 0.02); ctx.lineTo(sh[0] - 0.075, sh[1] + 0.005); ctx.lineTo(hip[0] - 0.3, hip[1] + 0.1 + tail); ctx.lineTo(hip[0] - 0.04, hip[1] + 0.13); ctx.lineTo(hip[0] + 0.1, hip[1] + 0.05);
    ctx.closePath(); ctx.fill();
    const hd = [sh[0] + Math.sin(lean) * 0.085, sh[1] - Math.cos(lean) * 0.085];
    ctx.beginPath(); ctx.arc(hd[0], hd[1], 0.058, 0, TAU); ctx.fill();
    ctx.translate(hd[0] + 0.012, hd[1] - 0.04);
    ctx.rotate(0.16);
    ctx.beginPath();
    ctx.moveTo(-0.125, 0); ctx.lineTo(0.135, 0); ctx.lineTo(0.13, -0.022); ctx.lineTo(0.062, -0.026); ctx.lineTo(0.052, -0.088); ctx.lineTo(0, -0.078); ctx.lineTo(-0.05, -0.09); ctx.lineTo(-0.062, -0.026); ctx.lineTo(-0.12, -0.022);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  /** 电话：转盘电话剪影，底边中心 (x, y)，宽 w；hole 是拨号盘镂空处露出的颜色。 */
  S.phone = function (ctx, x, y, w, color, hole) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(w, w);
    ctx.fillStyle = color;
    ctx.fill(shape('phone:base', () => S.cut([[-0.42, 0], [0.42, 0], [0.3, -0.36], [0.2, -0.36], [0.17, -0.44], [0.11, -0.36], [-0.11, -0.36], [-0.17, -0.44], [-0.2, -0.36], [-0.3, -0.36]], 6, 0.006, 0.2)));
    ctx.fill(shape('phone:set', () => S.cut([[-0.52, -0.64], [0.52, -0.64], [0.54, -0.45], [0.36, -0.45], [0.33, -0.55], [-0.33, -0.55], [-0.36, -0.45], [-0.54, -0.45]], 7, 0.006, 0.2)));
    if (hole) { S.disc(ctx, 0, -0.17, 0.125, hole, 3); S.disc(ctx, 0, -0.17, 0.045, color, 4); }
    ctx.restore();
  };

  /** 钥匙孔：底边中心 (x, y)，高 h。 */
  S.keyhole = function (ctx, x, y, h, color) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(h, h);
    ctx.fillStyle = color;
    ctx.fill(shape('keyhole', () => {
      const top = Array.from({ length: 30 }, (_, i) => { const a = Math.PI * 0.68 + (i / 29) * Math.PI * 1.64; return [Math.cos(a) * 0.3, -0.68 + Math.sin(a) * 0.3]; });
      return S.cut([...top, [0.25, 0], [-0.25, 0]], 8, 0.004, 0.12);
    }));
    ctx.restore();
  };

  /**
   * 车窗：切角的手剪窗洞，左上角 (x, y)。inside(ctx) 里画的东西只露在窗洞内（窗里的人影、电话）。
   * @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} w @param {number} h @param {string} color @param {number} [seed=1] @param {(ctx:CanvasRenderingContext2D)=>void} [inside]
   */
  S.pane = function (ctx, x, y, w, h, color, seed = 1, inside) {
    const c = Math.min(w, h) * 0.12;
    const p = shape(`pane:${Math.round(w)}:${Math.round(h)}:${seed}`, () => S.cut([[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]], seed, Math.min(w, h) * 0.006, Math.min(w, h) * 0.22));
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.fill(p);
    if (inside) { ctx.clip(p); ctx.translate(-x, -y); inside(ctx); }
    ctx.restore();
  };

  /**
   * 铁轨：一点透视的两条钢轨、迎面而来的枕木、两侧电线杆。灭点 (vx, vy)；t × speed 推进。
   * @param {{vx:number, vy:number, t?:number, speed?:number, color?:string, gauge?:number, yb?:number}} o
   */
  S.rails = function (ctx, s, o) {
    const u = s.u, vx = o.vx, vy = o.vy, yb = o.yb ?? s.H * 1.04, g = o.gauge ?? 0.27 * s.W, d = (o.t ?? 0) * (o.speed ?? 1);
    const Y = (z) => vy + (yb - vy) / z, X = (lat, z) => vx + lat / z;
    const quad = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
    ctx.save();
    ctx.fillStyle = o.color || P.cream;
    const ph = d % 1;
    for (let i = 0; i < 30; i++) {
      const z0 = 0.72 + (i + 1 - ph) * 0.4, z1 = z0 + 0.14;
      quad([[X(-g * 1.3, z0), Y(z0)], [X(g * 1.3, z0), Y(z0)], [X(g * 1.3, z1), Y(z1)], [X(-g * 1.3, z1), Y(z1)]]);
    }
    for (const sd of [-1, 1]) quad([[X(sd * (g - 16 * u), 0.7), Y(0.7)], [X(sd * (g + 16 * u), 0.7), Y(0.7)], [vx + sd * u, vy], [vx - sd * u, vy]]);
    ctx.fillRect(0, vy - 1.5 * u, s.W, 3 * u);
    const gap = 1.5, ph2 = ((d * 0.4) / gap) % 1, hp = 0.62 * (yb - vy);
    for (const sd of [-1, 1]) {
      const lat = sd * g * 2.7;
      for (let i = 0; i < 8; i++) {
        const z = 0.55 + (i + 1 - ph2) * gap, x = X(lat, z), y = Y(z), w = (15 * u) / z, top = y - hp / z;
        ctx.fillRect(x - w / 2, top, w, y - top);
        ctx.fillRect(x - w * 3.2, top + (0.08 * hp) / z, w * 6.4, w * 0.8);
      }
      quad([[X(lat, 0.55), Y(0.55) - hp / 0.55 - 3 * u], [X(lat, 0.55), Y(0.55) - hp / 0.55 + 3 * u], [vx, vy + 0.5 * u], [vx, vy - 0.5 * u]]);
    }
    ctx.restore();
  };

  /**
   * 旋梯（俯视）：沿对数螺线一级级向中心旋下去的踏步，中心是天井。
   * r 是第 0 圈起点的外半径，每转一圈半径乘 q；from 取负数时螺线向外多画几圈（把起点甩到画外）。
   * @param {{x:number, y:number, r:number, rot?:number, steps?:number, turns?:number, from?:number, q?:number, gap?:number, color?:string, well?:string}} o
   */
  S.stairwell = function (ctx, o) {
    const n = o.steps ?? 18, q = o.q ?? 0.58, turns = o.turns ?? 3.4, gap = o.gap ?? 0.24, N = Math.ceil(n * turns), inner = q * 1.13;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot || 0);
    ctx.fillStyle = o.color || P.cream;
    ctx.beginPath();
    for (let i = Math.floor((o.from ?? 0) * n); i < N; i++) {
      const p0 = i / n, p1 = (i + 1 - gap) / n, pm = (p0 + p1) / 2;
      const at = (p, k) => { const R = o.r * Math.pow(q, p) * k, a = p * TAU; return [Math.cos(a) * R, Math.sin(a) * R]; };
      const pts = [at(p0, 1), at(pm, 1), at(p1, 1), at(p1, inner), at(pm, inner), at(p0, inner)];
      pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    }
    ctx.fill();
    if (o.well) S.disc(ctx, 0, 0, o.r * Math.pow(q, turns) * 0.9, o.well, 12);
    ctx.restore();
  };

  /**
   * 旋梯上的位置：p 为沿螺线走过的圈数。返回 runner 的摆放参数（脚朝天井、头朝外，面向下行方向）。
   * @returns {{x:number, y:number, h:number, rot:number}}
   */
  S.onStairs = function (o, p) {
    const q = o.q ?? 0.58, R = o.r * Math.pow(q, p), a = p * TAU + (o.rot || 0), inner = q * 1.13;
    const rf = R * (inner + 0.06 * (1 - inner));
    return { x: o.x + Math.cos(a) * rf, y: o.y + Math.sin(a) * rf, h: R * (1 - inner) * 1.2, rot: a + Math.PI / 2 };
  };

  // —— 字 ——
  /**
   * 窄体字：特粗黑体横向压窄（squeeze），拉丁字建议用 Inter 特粗全大写、字距拉开。返回排好后的宽度。
   * @param {CanvasRenderingContext2D} ctx @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, squeeze?:number, tracking?:number, align?:'left'|'center'|'right', family?:string, weight?:string, each?:Function}} o
   */
  S.type = function (ctx, text, o) {
    const sq = o.squeeze ?? 0.72;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(sq, 1);
    const r = V.chars(ctx, text, { x: 0, y: 0, size: o.size, family: o.family || 'Noto Sans SC', weight: o.weight || '900', align: o.align || 'left', tracking: o.tracking ?? 0.05, color: o.color || P.cream, each: o.each });
    ctx.restore();
    return r.w * sq;
  };

  /**
   * 字幕条：一条色条滑入，字压在条上、被条的前沿裁切；out 0→1 时条带着字从另一头滑走。
   * (x, y) 是条的左端中点；from 'left' | 'right' 决定从哪头滑入。label 是小号的职务，text 是大号的名字。
   * @param {{x:number, y:number, w:number, h:number, angle?:number, k:number, out?:number, color?:string, ink?:string, accent?:string, label?:string, text:string, from?:string, seed?:number, family?:string}} o
   */
  S.credit = function (ctx, s, o) {
    const e = wk.ease.cubicOut(wk.clamp(o.k)), x = wk.ease.cubicInOut(wk.clamp(o.out ?? 0));
    if (e <= 0 || x >= 1) return;
    const right = o.from === 'right', a = right ? 1 - e : x, b = right ? 1 - x : e, u = s.u;
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.angle) ctx.rotate(o.angle);
    S.strip(ctx, { x: o.w / 2, y: 0, len: o.w, w: o.h, color: o.color || P.red, a, b, seed: o.seed ?? 4, rough: 2 * u });
    ctx.beginPath();
    ctx.rect(a * o.w, -o.h / 2, (b - a) * o.w, o.h);
    ctx.clip();
    const slide = (right ? 1 : -1) * (1 - e) * 0.12 * o.w + (right ? -1 : 1) * x * 0.12 * o.w;
    let tx = 0.05 * o.w + slide;
    const size = o.h * 0.6, base = size * 0.36;
    if (o.label) tx += S.type(ctx, o.label, { x: tx, y: base - size * 0.02, size: size * 0.56, color: o.accent || o.ink || P.cream, squeeze: 0.86, tracking: 0.3, weight: '700' }) + size * 0.5;
    S.type(ctx, o.text, { x: tx, y: base, size, color: o.ink || P.cream, family: o.family, tracking: o.family === 'Inter' ? 0.12 : 0.08 });
    ctx.restore();
  };

  /** 印刷感收尾：一层固定的细碎斑点（纸屑与漏印），每帧最后一句。 */
  S.finish = function (ctx, s) {
    const img = wk.c2d.cached(`spy-speck:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const r = wk.rng(77);
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.11)' : 'rgba(255,250,235,0.07)';
        const d = r.range(1, 3.4) * s.u;
        g.fillRect(r() * w, r() * h, d, d * r.range(0.5, 1.8));
      }
    });
    ctx.drawImage(img, 0, 0);
  };
})();
