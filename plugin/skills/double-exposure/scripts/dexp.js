/* 双重曝光 · 风格积木 —— 挂在 wk.dexp 下。依赖 wk.c2d（canvas2d）、wk.post（film-post）。
 * 一张人像的剪影（侧脸或半身）当作窗口，里面叠着另一幅风景。做法和底片叠印一样：
 *   人像层：侧脸、颈肩与长发的剪影（贝塞尔轮廓），内部由深到浅（脸前最深、后脑与长发中灰、发梢与肩膀淡到底色），剪影外是浅底；
 *   风景层：森林、夜海……画在离屏层上，按剪影裁出，以「滤色」（screen）叠到人像上——
 *   人像越暗处风景越清楚，风景越亮处越融进浅底。最后加一层胶片颗粒与漏光。
 * 规则：随机性只来自 seed；所有函数是 t 的纯函数（时间由调用方给出，跨镜头连续的运动用 s.gt）。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = (wk.dexp = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  D.palette = {
    ground: '#EEE9E1', // 暖白底
    groundEdge: '#DDD6CB', // 底的四周
    portrait: '#24272C', // 剪影最深处
    title: '#2B2E33', // 片名
    mist: '#E3E5E1', // 林雾
    pine: ['#A3AEB1', '#84939A', '#5F6F75', '#34413F', '#1B2325'], // 由远到近的林
    night: '#1C2639', // 夜空（灰蓝）
    sea: '#1A2233', // 近处的夜海
    moon: '#F3EEDC', // 月
    leak: '#F2A25C', // 漏光
  };
  const P = D.palette;

  const scratch = {};
  function layer(name, w, h) {
    const k = `${name}:${w}x${h}`;
    if (!scratch[k]) scratch[k] = C.offscreen(w, h);
    const l = scratch[k];
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.globalCompositeOperation = 'source-over';
    l.ctx.globalAlpha = 1;
    l.ctx.filter = 'none';
    l.ctx.clearRect(0, 0, w, h);
    return l;
  }
  const pathOf = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  D.pathOf = pathOf;

  // ───────────── 剪影 ─────────────

  // 1000×1000 的单位框，朝右。每段是三次贝塞尔 [c1x, c1y, c2x, c2y, x, y]，两个数为直线。
  // 脸、颈、肩：额 → 眉骨 → 鼻 → 唇 → 下巴 → 颈 → 肩，后脑与颈后被头发盖住。
  const BODY = [[640, 150],
    [680, 185, 700, 240, 706, 300], // 额
    [709, 318, 712, 333, 704, 349], // 眉骨 → 鼻根
    [716, 382, 748, 424, 761, 447], // 鼻梁 → 鼻尖
    [767, 459, 757, 471, 742, 472], // 鼻尖下
    [734, 473, 727, 478, 726, 487], // 鼻底
    [729, 497, 741, 503, 742, 514], // 上唇
    [742, 522, 733, 527, 727, 530], // 唇缝
    [735, 537, 739, 549, 731, 560], // 下唇
    [721, 570, 714, 579, 716, 593], // 唇下
    [720, 615, 716, 641, 697, 652], // 下巴
    [676, 665, 646, 668, 624, 678], // 下颌底
    [608, 691, 603, 723, 604, 761], // 喉
    [605, 803, 613, 843, 630, 871], // 颈前
    [682, 919, 780, 961, 890, 1000], // 肩前
    [120, 1000],
    [160, 940, 236, 884, 316, 846], // 背
    [346, 806, 356, 750, 350, 700], // 颈后
    [300, 640, 238, 520, 252, 390], // 后脑
    [272, 250, 400, 142, 640, 150],
  ];
  // 长发：额上的发际蓬起，盖过头顶与后脑，从颈后垂下，被风吹向身后，分成三绺。
  const HAIR = [[676, 200],
    [668, 136, 616, 86, 536, 72],
    [436, 58, 318, 96, 258, 178],
    [208, 248, 190, 336, 192, 428],
    [194, 520, 178, 604, 156, 684],
    [136, 762, 96, 822, 44, 872], // 发绺一
    [92, 852, 128, 830, 158, 800],
    [148, 862, 118, 912, 78, 952], // 发绺二
    [138, 928, 188, 884, 214, 834],
    [220, 884, 214, 934, 194, 978], // 发绺三
    [252, 932, 300, 872, 332, 830],
    [352, 790, 364, 720, 384, 660],
    [520, 420],
  ];
  // 飘出的细发：[起点, c1, c2, 终点, 根部宽]（单位框）
  const STRANDS = [
    [[420, 84], [370, 82], [318, 100], [284, 128], 2.4], // 头顶贴着发顶翘起的一根
    [[330, 120], [290, 120], [252, 140], [224, 172], 2.4],
    [[196, 330], [150, 350], [120, 330], [70, 372], 4], // 后脑被风吹出的几缕
    [[186, 540], [130, 560], [100, 600], [30, 612], 5],
    [[164, 660], [110, 710], [60, 720], [-20, 770], 6],
    [[100, 840], [50, 872], [20, 880], [-40, 930], 5],
    [[120, 910], [90, 950], [60, 968], [16, 1004], 4],
  ];

  function bezPath(segs, map) {
    const p = new Path2D(), [x0, y0] = map(...segs[0]);
    p.moveTo(x0, y0);
    for (let i = 1; i < segs.length; i++) {
      const g = segs[i];
      if (g.length === 2) p.lineTo(...map(g[0], g[1]));
      else p.bezierCurveTo(...map(g[0], g[1]), ...map(g[2], g[3]), ...map(g[4], g[5]));
    }
    p.closePath();
    return p;
  }
  const bez = (a, b, c, d, q) => { const m = 1 - q; return m * m * m * a + 3 * m * m * q * b + 3 * m * q * q * c + q * q * q * d; };

  /**
   * 剪影（缓存）。box：x, y 为单位框左上角，h 为单位框边长（像素）。
   * body 为脸到肩的路径，hair 为长发的路径（均为 Path2D，贝塞尔）；另给几个特征点。
   * @param {{x:number, y:number, h:number}} box
   * @returns {{body:Path2D, hair:Path2D, eye:number[], nose:number[], chin:number[], crown:number[], nape:number[], front:number, back:number, map:(x:number,y:number)=>number[], k:number}}
   */
  D.profile = function (box) {
    const key = `${box.x}:${box.y}:${box.h}`;
    D._prof = D._prof || {};
    if (D._prof[key]) return D._prof[key];
    const k = box.h / 1000, map = (x, y) => [box.x + x * k, box.y + y * k];
    return (D._prof[key] = {
      body: bezPath(BODY, map), hair: bezPath(HAIR, map),
      eye: map(648, 338), nose: map(761, 447), chin: map(697, 652), crown: map(536, 72), nape: map(350, 700),
      front: map(760, 0)[0], back: map(60, 0)[0], map, k,
    });
  };

  /**
   * 飘出的细发：一根根由根部渐细的弧，末端随风缓慢摆动（t 为全片时间）。画在当前变换下。
   * @param {CanvasRenderingContext2D} g
   * @param {ReturnType<typeof D.profile>} pr
   * @param {number} t
   */
  D.strands = function (g, pr, t) {
    STRANDS.forEach(([a, c1, c2, d, w0], i) => {
      const sw = Math.sin(t * 0.8 + i * 1.7), sx = 4 * sw, sy = 7 * sw;
      const P = [a, [c1[0] + sx * 0.3, c1[1] + sy * 0.3], [c2[0] + sx * 0.6, c2[1] + sy * 0.6], [d[0] + sx, d[1] + sy]];
      const n = 22, L = [], R = [];
      for (let j = 0; j <= n; j++) {
        const q = j / n, x = bez(P[0][0], P[1][0], P[2][0], P[3][0], q), y = bez(P[0][1], P[1][1], P[2][1], P[3][1], q);
        const q2 = Math.min(1, q + 0.01), x2 = bez(P[0][0], P[1][0], P[2][0], P[3][0], q2), y2 = bez(P[0][1], P[1][1], P[2][1], P[3][1], q2);
        const q1 = Math.max(0, q - 0.01), x1 = bez(P[0][0], P[1][0], P[2][0], P[3][0], q1), y1 = bez(P[0][1], P[1][1], P[2][1], P[3][1], q1);
        const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len, hw = (w0 * Math.pow(1 - q, 0.9) + 0.35) / 2;
        L.push(pr.map(x + nx * hw, y + ny * hw));
        R.push(pr.map(x - nx * hw, y - ny * hw));
      }
      g.fill(pathOf([...L, ...R.reverse()]));
    });
  };

  /**
   * 剪影遮罩（每帧一张）：脸与肩 + 长发与细发；头发朝发梢（左下）渐隐。view 为取景变换。
   * @param {{W:number,H:number}} s
   * @param {ReturnType<typeof D.profile>} pr
   * @param {number} t 全片时间（细发摆动）
   * @param {Function} [view]
   * @returns {HTMLCanvasElement}
   */
  D.mask = function (s, pr, t, view) {
    const hl = layer('hair', s.W, s.H), h = hl.ctx;
    if (view) view(h);
    h.fillStyle = '#000';
    h.fill(pr.hair);
    D.strands(h, pr, t);
    const [ax, ay] = pr.map(330, 640), [bx, by] = pr.map(60, 960), fade = h.createLinearGradient(ax, ay, bx, by);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(0.35, 'rgba(0,0,0,0.85)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    h.globalCompositeOperation = 'destination-in';
    h.fillStyle = fade;
    const [rx0, ry0] = pr.map(-600, -400), [rx1, ry1] = pr.map(1600, 1400);
    h.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
    const ml = layer('mask', s.W, s.H), m = ml.ctx;
    if (view) view(m);
    m.fillStyle = '#000';
    m.fill(pr.body);
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.drawImage(hl.canvas, 0, 0);
    return ml.canvas;
  };

  /** 浅底（缓存）：暖白，四周略深。 */
  D.ground = function (ctx, s) {
    const img = C.cached(`dexp-ground:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w * 0.45, h * 0.45, h * 0.2, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.6);
      gr.addColorStop(0, P.ground);
      gr.addColorStop(1, P.groundEdge);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 人像影调：剪影内由脸前的深色过渡到后脑与长发的中灰，肩膀往下淡到底色；k 0..1 为浮现程度。
   * 画在整张画布上（不受 ctx 当前变换影响），取景由 view 给出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {ReturnType<typeof D.profile>} pr
   * @param {{k?:number, view?:Function, mask?:HTMLCanvasElement, t?:number}} [o]
   */
  D.portrait = function (ctx, s, pr, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const mask = o.mask || D.mask(s, pr, o.t ?? 0, o.view);
    const l = layer('tone', s.W, s.H), g = l.ctx;
    if (o.view) o.view(g);
    const g1 = g.createLinearGradient(pr.front, 0, pr.back, 0);
    g1.addColorStop(0, P.portrait);
    g1.addColorStop(0.4, '#33363B');
    g1.addColorStop(0.75, '#5C5E62');
    g1.addColorStop(1, '#8A8885');
    g.fillStyle = g1;
    const [rx0, ry0] = pr.map(-600, -400), [rx1, ry1] = pr.map(1600, 1400);
    g.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
    // 肩膀往下淡到底色
    const [, yb] = pr.map(0, 850), [, ye] = pr.map(0, 1000);
    const g2 = g.createLinearGradient(0, yb, 0, ye);
    g2.addColorStop(0, C.rgba(P.ground, 0));
    g2.addColorStop(1, C.rgba(P.ground, 0.95));
    g.fillStyle = g2;
    g.fillRect(rx0, yb, rx1 - rx0, ry1 - yb);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(mask, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = k;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /**
   * 叠印：把 draw(g) 画出的风景裁进剪影（含头发），以滤色叠到人像上。k 0..1 为风景的显影程度。
   * view 为取景变换（风景与人像同在画内坐标）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {ReturnType<typeof D.profile>} pr
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   * @param {{k?:number, view?:Function, feather?:number, mask?:HTMLCanvasElement, t?:number}} [o] feather 剪影边缘羽化（像素）
   */
  D.expose = function (ctx, s, pr, draw, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const mask = o.mask || D.mask(s, pr, o.t ?? 0, o.view);
    const l = layer('scene', s.W, s.H), g = l.ctx;
    g.save();
    if (o.view) o.view(g);
    draw(g);
    g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    if (o.feather) g.filter = `blur(${o.feather}px)`;
    g.drawImage(mask, 0, 0);
    g.filter = 'none';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = k;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /**
   * 潮汐式叠化：先画 drawA，drawB 从内景底部向上漫过（边缘柔和），k 0..1。两幅在过程中都看得清。
   * @param {CanvasRenderingContext2D} g 已带取景变换的离屏层
   * @param {{W:number,H:number}} s
   * @param {{x0:number, x1:number, y0:number, y1:number}} b
   * @param {number} k
   * @param {(g:CanvasRenderingContext2D)=>void} drawA
   * @param {(g:CanvasRenderingContext2D)=>void} drawB
   * @param {{soft?:number}} [o] soft 柔边占内景高度的比例
   */
  D.tide = function (g, s, b, k, drawA, drawB, o = {}) {
    if (k <= 0) return drawA(g);
    if (k >= 1) return drawB(g);
    drawA(g);
    const l = layer('tide', s.W, s.H), h = l.ctx, m = g.getTransform();
    h.setTransform(m);
    drawB(h);
    const hh = b.y1 - b.y0, soft = hh * (o.soft ?? 0.35), e = wk.lerp(b.y1 + soft, b.y0, k), gr = h.createLinearGradient(0, e - soft, 0, e);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,1)');
    h.globalCompositeOperation = 'destination-in';
    h.fillStyle = gr;
    h.fillRect(b.x0 - hh, b.y0 - hh, b.x1 - b.x0 + 2 * hh, 3 * hh);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(l.canvas, 0, 0);
    g.restore();
  };

  /** 闭着的眼：一道上眼睑的弧与几根睫毛（画在叠印之后，很淡）。 */
  D.eye = function (ctx, pr, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const [x, y] = pr.eye, r = 26 * pr.k, u = o.u ?? 1;
    ctx.save();
    ctx.globalAlpha = 0.55 * k;
    ctx.strokeStyle = '#121418';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.moveTo(x - r, y - r * 0.1);
    ctx.quadraticCurveTo(x - r * 0.1, y + r * 0.45, x + r * 0.55, y + r * 0.05);
    ctx.stroke();
    ctx.lineWidth = 1.4 * u;
    for (let i = 0; i < 5; i++) {
      const q = 0.25 + i * 0.15, px = wk.lerp(x - r, x + r * 0.55, q), py = y + r * 0.22 * Math.sin(Math.PI * q) + r * 0.05;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + r * 0.12, py + r * 0.28); ctx.stroke();
    }
    ctx.restore();
  };

  // ───────────── 风景 ─────────────

  /**
   * 松林的一条林线（多边形）：起伏的林地上一排尖顶松树，每棵有几层枝的锯齿。
   * @param {{x0:number, x1:number, y:number, h:number, step:number, amp?:number, bottom:number, seed?:number}} o
   */
  D.pines = function (o) {
    const r = wk.rng(o.seed ?? 1), n = wk.noise(o.seed ?? 1), pts = [[o.x0, o.bottom]];
    for (let x = o.x0; x < o.x1; x += o.step * r.range(0.7, 1.2)) {
      const base = o.y + n.n1(x / (o.step * 8)) * (o.amp ?? o.h * 0.3), hh = o.h * r.range(0.55, 1.05), w = o.step * r.range(0.4, 0.6), tiers = 6;
      pts.push([x - w, base]);
      // 每层枝：枝梢略下垂（外点），回到树干方向的凹口在上一层枝梢稍下
      const tip = (i) => w * (1 - i / tiers) ** 1.1, notch = (i) => tip(i + 1) * 0.72 + w * 0.06;
      for (let i = 0; i < tiers; i++) { const q = i / tiers; pts.push([x - tip(i), base - hh * q + hh * 0.03], [x - notch(i), base - hh * (q + 0.55 / tiers)]); }
      pts.push([x, base - hh]);
      for (let i = tiers - 1; i >= 0; i--) { const q = i / tiers; pts.push([x + notch(i), base - hh * (q + 0.55 / tiers)], [x + tip(i), base - hh * q + hh * 0.03]); }
      pts.push([x + w, base]);
    }
    pts.push([o.x1, o.bottom]);
    return pts;
  };

  /**
   * 雾带：一串柔和的椭圆，随时间缓慢漂移（不回绕，跳帧也连续）。
   * @param {CanvasRenderingContext2D} g
   * @param {{x0:number, x1:number, y:number, h:number, t:number, drift:number, alpha?:number, color?:string, seed?:number, n?:number}} o
   */
  D.mist = function (g, o) {
    const r = wk.rng(o.seed ?? 3), n = o.n ?? 10, span = o.x1 - o.x0;
    g.save();
    for (let i = 0; i < n; i++) {
      const x = o.x0 + (i / (n - 1)) * span + r.range(-0.05, 0.05) * span + o.t * o.drift * r.range(0.7, 1.3);
      const y = o.y + r.range(-0.3, 0.3) * o.h + Math.sin(o.t * 0.4 + i) * o.h * 0.08, rx = span * r.range(0.12, 0.22), ry = o.h * r.range(0.4, 0.65);
      g.save();
      g.translate(x, y);
      g.scale(rx / ry, 1);
      const a = (o.alpha ?? 0.5) * r.range(0.6, 1), gr = g.createRadialGradient(0, 0, 0, 0, 0, ry);
      gr.addColorStop(0, C.rgba(o.color || P.mist, a));
      gr.addColorStop(0.6, C.rgba(o.color || P.mist, a * 0.5));
      gr.addColorStop(1, C.rgba(o.color || P.mist, 0));
      g.fillStyle = gr;
      g.beginPath(); g.arc(0, 0, ry, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();
  };

  /** 飞鸟：两道弧的翅膀随 phase 扇动（实心剪影）。 */
  D.bird = function (g, x, y, S, phase, color = '#16191C') {
    const a = Math.sin(phase * TAU);
    g.save();
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - S, y - S * (0.15 + 0.55 * a));
    g.quadraticCurveTo(x - S * 0.45, y - S * (0.35 + 0.3 * a), x - S * 0.08, y - S * 0.02);
    g.lineTo(x + S * 0.2, y - S * 0.06);
    g.quadraticCurveTo(x + S * 0.5, y - S * (0.3 + 0.3 * a), x + S * 0.95, y - S * (0.2 + 0.5 * a));
    g.quadraticCurveTo(x + S * 0.45, y - S * (0.05 + 0.15 * a), x + S * 0.15, y + S * 0.12);
    g.quadraticCurveTo(x - S * 0.05, y + S * 0.16, x - S * 0.25, y + S * 0.08);
    g.quadraticCurveTo(x - S * 0.5, y - S * (0.05 + 0.15 * a), x - S, y - S * (0.15 + 0.55 * a));
    g.fill();
    g.restore();
  };

  /**
   * 雾中松林：上浅下深的天、一团日光、五层由远到近的林线（视差平移）、层间雾带、几道斜光。
   * @param {CanvasRenderingContext2D} g
   * @param {{W:number,H:number,u:number}} s
   * @param {number} t 全片时间（秒，用 s.gt：跨镜头连续）
   * @param {{x0:number, x1:number, y0:number, y1:number}} b 画面范围（剪影的外接框）
   */
  D.forest = function (g, s, t, b) {
    const u = s.u, w = b.x1 - b.x0, h = b.y1 - b.y0;
    const sky = g.createLinearGradient(0, b.y0, 0, b.y0 + h * 0.55);
    sky.addColorStop(0, '#D8DCD9');
    sky.addColorStop(0.5, '#C3CBCB');
    sky.addColorStop(1, '#A0ACAE');
    g.fillStyle = sky;
    g.fillRect(b.x0, b.y0, w, h);
    const sun = g.createRadialGradient(b.x0 + w * 0.62, b.y0 + h * 0.18, 0, b.x0 + w * 0.62, b.y0 + h * 0.18, h * 0.3);
    sun.addColorStop(0, 'rgba(255,250,236,0.6)');
    sun.addColorStop(1, 'rgba(255,250,236,0)');
    g.fillStyle = sun;
    g.fillRect(b.x0, b.y0, w, h);
    const rows = [[0.3, 0.1, 30, 0.6], [0.4, 0.13, 40, 1.2], [0.52, 0.17, 54, 2], [0.66, 0.22, 70, 3.2], [0.82, 0.3, 92, 4.6]];
    rows.forEach(([yy, hh, st, par], i) => {
      const off = -t * par * 2.2 * u;
      g.save();
      g.translate(off, 0);
      g.fillStyle = P.pine[i];
      g.fill(pathOf(D.pines({ x0: b.x0 - 0.1 * w, x1: b.x1 + 0.3 * w, y: b.y0 + h * yy, h: h * hh, step: st * u, amp: h * 0.03, bottom: b.y1 + 10 * u, seed: 41 + i })));
      g.restore();
      if (i < 4) D.mist(g, { x0: b.x0 - 0.2 * w, x1: b.x1 + 0.1 * w, y: b.y0 + h * (yy + 0.06), h: h * 0.09, t, drift: (6 + i * 4) * u, alpha: 0.55 - i * 0.07, seed: 61 + i });
    });
    // 斜光：几道淡淡的光束，明暗缓慢起伏
    g.save();
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const x = b.x0 + w * (0.45 + i * 0.09), a = 0.07 + 0.04 * Math.sin(t * 0.7 + i * 1.7);
      const gr = g.createLinearGradient(x, b.y0, x - w * 0.25, b.y0 + h * 0.8);
      gr.addColorStop(0, `rgba(255,248,230,${a})`);
      gr.addColorStop(1, 'rgba(255,248,230,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x, b.y0); g.lineTo(x + w * 0.035, b.y0); g.lineTo(x - w * 0.2, b.y0 + h * 0.85); g.lineTo(x - w * 0.29, b.y0 + h * 0.85);
      g.closePath(); g.fill();
    }
    g.restore();
  };

  /**
   * 夜海与月：灰蓝的夜空与星点、带两层光晕的月、海平线上的薄雾与岬角；
   * 海面由远到近几层涌浪（越近越深、浪脊有浅色反光），波光短线，月下一条竖向的亮带与碎影。
   * @param {CanvasRenderingContext2D} g
   * @param {{W:number,H:number,u:number}} s
   * @param {number} t 全片时间（秒）
   * @param {{x0:number, x1:number, y0:number, y1:number}} b
   * @param {{moon?:number[], horizon?:number, rise?:number}} [o] moon 月的位置（比例，相对 b），horizon 海平线（比例），rise 月升的进度 0..1
   */
  D.nightSea = function (g, s, t, b, o = {}) {
    const u = s.u, w = b.x1 - b.x0, h = b.y1 - b.y0, hz = b.y0 + h * (o.horizon ?? 0.5), sh = b.y1 - hz;
    g.save();
    const sky = g.createLinearGradient(0, b.y0, 0, hz);
    sky.addColorStop(0, P.night);
    sky.addColorStop(0.6, '#2B3750');
    sky.addColorStop(1, '#5D6982');
    g.fillStyle = sky;
    g.fillRect(b.x0, b.y0, w, hz - b.y0 + 1);
    const [mx, my] = o.moon || [0.5, 0.24], rise = o.rise ?? 1;
    const mR = h * 0.042, mX = b.x0 + w * mx, mY = b.y0 + h * my + (1 - wk.ease.sineOut(rise)) * h * 0.05;
    // 星点：避开月的光晕，少数几颗大一点、带十字微光
    const r = wk.rng(71);
    for (let i = 0; i < 110; i++) {
      const x = b.x0 + r() * w, y = b.y0 + r() * (hz - b.y0) * 0.82, a0 = r.range(0.35, 0.85), sp = r.range(0.8, 2), big = i % 9 === 0;
      if (Math.hypot(x - mX, y - mY) < mR * 3.2) continue;
      const a = a0 * (0.7 + 0.3 * Math.sin(t * sp + i));
      g.fillStyle = `rgba(236,238,246,${a})`;
      const rr = (big ? 2.2 : r.range(0.9, 1.6)) * u;
      g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
      if (big) { g.fillStyle = `rgba(236,238,246,${a * 0.5})`; g.fillRect(x - rr * 3.5, y - 0.4 * u, rr * 7, 0.8 * u); g.fillRect(x - 0.4 * u, y - rr * 3.5, 0.8 * u, rr * 7); }
    }
    // 月：大而淡的光晕 + 贴着月的亮晕 + 月面
    const halo = g.createRadialGradient(mX, mY, mR, mX, mY, mR * 7);
    halo.addColorStop(0, 'rgba(236,232,216,0.34)');
    halo.addColorStop(0.35, 'rgba(236,232,216,0.12)');
    halo.addColorStop(1, 'rgba(236,232,216,0)');
    g.fillStyle = halo;
    g.fillRect(b.x0, b.y0, w, hz - b.y0);
    const corona = g.createRadialGradient(mX, mY, mR * 0.9, mX, mY, mR * 1.9);
    corona.addColorStop(0, 'rgba(246,242,228,0.5)');
    corona.addColorStop(1, 'rgba(246,242,228,0)');
    g.fillStyle = corona;
    g.beginPath(); g.arc(mX, mY, mR * 1.9, 0, TAU); g.fill();
    const disc = g.createRadialGradient(mX - mR * 0.3, mY - mR * 0.3, 0, mX, mY, mR);
    disc.addColorStop(0, '#FAF6EA');
    disc.addColorStop(1, '#E6E0CC');
    g.fillStyle = disc;
    g.beginPath(); g.arc(mX, mY, mR, 0, TAU); g.fill();
    g.fillStyle = 'rgba(170,166,150,0.22)';
    [[-0.3, -0.2, 0.25], [0.25, 0.15, 0.18], [-0.05, 0.38, 0.12], [0.35, -0.35, 0.1]].forEach(([dx, dy, rr]) => { g.beginPath(); g.arc(mX + dx * mR, mY + dy * mR, rr * mR, 0, TAU); g.fill(); });
    // 海平线上的薄雾与远处一道低低的岬角
    const haze = g.createLinearGradient(0, hz - h * 0.07, 0, hz);
    haze.addColorStop(0, 'rgba(178,186,204,0)');
    haze.addColorStop(1, 'rgba(178,186,204,0.3)');
    g.fillStyle = haze;
    g.fillRect(b.x0, hz - h * 0.07, w, h * 0.07);
    const n = wk.noise(73), cape = [[b.x0, hz + 1]];
    for (let i = 0; i <= 24; i++) { const q = i / 24; cape.push([b.x0 + w * 0.42 * q, hz - h * (0.03 * Math.sin(Math.PI * Math.pow(q, 0.8)) + 0.005 * n.n1(q * 9))]); }
    cape.push([b.x0 + w * 0.42, hz + 1]);
    g.fillStyle = '#26304A';
    g.fill(pathOf(cape));
    // 海面底色：近海平线浅、往前变深
    const sea = g.createLinearGradient(0, hz, 0, b.y1);
    sea.addColorStop(0, '#56627C');
    sea.addColorStop(0.3, '#38445E');
    sea.addColorStop(1, P.sea);
    g.fillStyle = sea;
    g.fillRect(b.x0, hz, w, sh + 10 * u);
    // 涌浪：由远到近 7 层，每层一道起伏的浪脊，脊下压一层深色，脊上一线浅色反光
    const wn = wk.noise(74);
    for (let j = 0; j < 7; j++) {
      const q = (j + 1) / 8, y0 = hz + Math.pow(q, 1.5) * sh, amp = (1.5 + q * 9) * u, len = (60 + q * 200) * u, ph = j * 1.9 + t * (0.25 + q * 0.35);
      const crest = [];
      for (let x = b.x0 - 20 * u; x <= b.x1 + 20 * u; x += 8 * u) crest.push([x, y0 + amp * Math.sin(x / len + ph) + amp * 0.6 * wn.n1(x / (len * 2.3) + j * 3)]);
      g.fillStyle = `rgba(14,20,34,${0.1 + q * 0.1})`;
      g.fill(pathOf([...crest, [b.x1 + 20 * u, b.y1 + 20 * u], [b.x0 - 20 * u, b.y1 + 20 * u]]));
      g.strokeStyle = `rgba(200,210,228,${0.24 + 0.2 * (1 - q)})`;
      g.lineWidth = (0.8 + q * 1.4) * u;
      g.beginPath(); crest.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
    // 波光：水平短线，越近越长越稀
    const wr = wk.rng(72);
    g.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const q = wr() ** 1.5, y = hz + 3 * u + q * (sh - 3 * u), len = (8 + q * 70) * u, x = b.x0 + wr() * w + Math.sin(t * 0.5 + i) * 6 * u, f = 0.6 + 0.4 * Math.sin(t * wr.range(1, 2.2) + i * 2.1);
      g.strokeStyle = `rgba(210,218,232,${(0.3 + 0.4 * (1 - q)) * f})`;
      g.lineWidth = (0.8 + q * 1.8) * u;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
    }
    // 月光亮带：月正下方一道竖向的柔光（越近越宽），带里一串闪动的碎影
    g.save();
    g.translate(mX, hz + sh * 0.45);
    g.scale(1, (sh * 0.6) / (mR * 2.6));
    const col = g.createRadialGradient(0, 0, 0, 0, 0, mR * 2.6);
    col.addColorStop(0, 'rgba(240,236,222,0.4)');
    col.addColorStop(0.5, 'rgba(240,236,222,0.16)');
    col.addColorStop(1, 'rgba(240,236,222,0)');
    g.fillStyle = col;
    g.beginPath(); g.arc(0, 0, mR * 2.6, 0, TAU); g.fill();
    g.restore();
    for (let i = 0; i < 44; i++) {
      const q = i / 44, y = hz + 3 * u + Math.pow(q, 1.2) * sh * 0.92, ww = (6 + q * 64) * u * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.1 + i * 1.9))), dx = Math.sin(i * 2.3) * (4 + q * 26) * u;
      g.strokeStyle = `rgba(246,242,228,${0.92 - q * 0.4})`;
      g.lineWidth = (1.2 + q * 2.4) * u;
      g.beginPath(); g.moveTo(mX + dx - ww / 2, y); g.lineTo(mX + dx + ww / 2, y); g.stroke();
    }
    // 海平线
    g.fillStyle = 'rgba(214,220,232,0.45)';
    g.fillRect(b.x0, hz - 0.6 * u, w, 1.2 * u);
    g.restore();
  };

  // ───────────── 后期与文字 ─────────────

  /** 漏光：画面一侧一团缓慢起伏的暖橙光（screen），k 0..1。 */
  D.leak = function (ctx, s, t, k = 1) {
    if (k <= 0) return;
    const a = (0.16 + 0.06 * Math.sin(t * 0.5)) * k, x = s.W * (1.02 + 0.03 * Math.sin(t * 0.23)), y = s.H * (0.2 + 0.05 * Math.sin(t * 0.31));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    const gr = ctx.createRadialGradient(x, y, 0, x, y, s.H * 0.75);
    gr.addColorStop(0, C.rgba(P.leak, a));
    gr.addColorStop(0.5, C.rgba(P.leak, a * 0.35));
    gr.addColorStop(1, C.rgba(P.leak, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.restore();
  };

  /** 胶片后期：细颗粒 + 轻暗角。 */
  D.finish = function (ctx, s) {
    wk.post.grain(ctx, s, { amount: 0.1, size: 1.4 });
    wk.post.vignette(ctx, s, { amount: 0.22 });
  };

  /**
   * 片头式标题：细的无衬线中文（字距拉开）、一道细线、一行西文小字，按进度淡入并略微上移。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, size:number, title:string, sub?:string, progress?:number, u:number, align?:'left'|'center'}} o
   */
  D.title = function (ctx, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const u = o.u, e = wk.ease.sineInOut(k);
    ctx.save();
    ctx.fillStyle = P.title;
    ctx.textBaseline = 'alphabetic';
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '300');
    const chars = [...o.title], gap = o.size * 0.42;
    const widths = chars.map((c) => ctx.measureText(c).width), tw = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
    let x = o.align === 'center' ? o.x - tw / 2 : o.x;
    const y = o.y + (1 - e) * 10 * u;
    chars.forEach((c, i) => {
      ctx.globalAlpha = wk.stagger(k, i, chars.length, 0, 0.8, 0.6);
      ctx.fillText(c, x, y);
      x += widths[i] + gap;
    });
    const x0 = o.align === 'center' ? o.x - tw / 2 : o.x;
    ctx.globalAlpha = wk.seg(k, 0.4, 1);
    ctx.fillRect(x0, y + o.size * 0.55, tw * wk.ease.sineInOut(wk.seg(k, 0.4, 1)), Math.max(1, 1.2 * u));
    if (o.sub) {
      ctx.font = wk.font('Inter', Math.round(o.size * 0.3), '300');
      const sc = [...o.sub], sg = o.size * 0.12;
      let sx = x0;
      ctx.globalAlpha = wk.seg(k, 0.55, 1) * 0.8;
      sc.forEach((c) => { ctx.fillText(c, sx, y + o.size * 1.15); sx += ctx.measureText(c).width + sg; });
    }
    ctx.restore();
  };

  // ───────────── 取景 ─────────────

  /** 以画内点为中心放大取景（作用于 ctx）。 */
  D.view = function (s, v) {
    return (g) => { g.translate(s.W / 2, s.H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy); };
  };
  /** 两个取景之间插值（倍数按对数插值）。 */
  D.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };
  /** 取景不出画。 */
  D.clampView = function (s, v) {
    const hw = s.W / 2 / v.zoom, hh = s.H / 2 / v.zoom;
    return { cx: wk.clamp(v.cx, hw, s.W - hw), cy: wk.clamp(v.cy, hh, s.H - hh), zoom: Math.max(1, v.zoom) };
  };
})();
