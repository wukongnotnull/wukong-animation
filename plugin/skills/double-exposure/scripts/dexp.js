/* 双重曝光 · 风格积木 —— 挂在 wk.dexp 下。依赖 wk.c2d（canvas2d）、wk.post（film-post）。
 * 一张人像的剪影（侧脸或半身）当作窗口，里面叠着另一幅风景。做法和底片叠印一样：
 *   人像层：剪影内部是由深到浅的影调（脸前最深、后脑与肩膀淡到背景色），剪影外是浅底；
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
    night: '#0F1A33', // 夜空
    sea: '#0B1426', // 夜海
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

  // 侧脸到肩的轮廓（朝右），1000×1000 的单位框；后脑挽着一个低发髻
  const PROFILE = [
    [455, 70], [560, 92], [640, 150], [688, 228], [702, 300], [706, 338], [700, 362], [722, 398], [752, 440], [758, 458], [738, 472], [716, 482],
    [722, 500], [732, 516], [718, 530], [710, 542], [724, 558], [718, 578], [700, 598], [706, 622], [714, 650], [694, 680], [654, 700], [612, 716],
    [596, 760], [594, 820], [610, 880], [660, 930], [760, 970], [860, 1000], [140, 1000], [168, 930], [236, 868], [300, 820], [318, 770],
    [300, 724], [232, 702], [188, 650], [196, 586], [246, 548], [262, 500], [248, 420], [256, 320], [296, 214], [362, 122],
  ];

  /**
   * 剪影的点列（平滑后，缓存）。box：x, y 为单位框左上角，h 为单位框边长（像素）。
   * 同时返回几个特征点：eye（闭着的眼）、brow、nose、chin、nape。
   * @param {{x:number, y:number, h:number}} box
   * @returns {{pts:number[][], eye:number[], nose:number[], chin:number[], crown:number[], nape:number[], front:number, back:number, map:(x:number,y:number)=>number[]}}
   */
  D.profile = function (box) {
    const key = `${box.x}:${box.y}:${box.h}`;
    D._prof = D._prof || {};
    if (D._prof[key]) return D._prof[key];
    const k = box.h / 1000, map = (x, y) => [box.x + x * k, box.y + y * k];
    const ring = PROFILE.map(([x, y]) => map(x, y));
    const sm = C.smoothPath([...ring, ring[0], ring[1]], 3).pts;
    return (D._prof[key] = { pts: sm, eye: map(642, 336), nose: map(756, 452), chin: map(712, 650), crown: map(455, 70), nape: map(300, 724), front: map(740, 0)[0], back: map(190, 0)[0], map, k });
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
   * 人像影调：剪影内由脸前的深色过渡到后脑、肩膀的浅色（接近底色），k 0..1 为浮现程度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {ReturnType<typeof D.profile>} pr
   * @param {{k?:number}} [o]
   */
  D.portrait = function (ctx, s, pr, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const path = pathOf(pr.pts);
    ctx.save();
    ctx.clip(path);
    ctx.globalAlpha = k;
    const g1 = ctx.createLinearGradient(pr.front, 0, pr.back, 0);
    g1.addColorStop(0, P.portrait);
    g1.addColorStop(0.45, '#3A3D42');
    g1.addColorStop(0.8, '#8F8C88');
    g1.addColorStop(1, P.ground);
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, s.W, s.H);
    // 肩膀往下淡到底色；颈侧一点暗
    const [, yb] = pr.map(0, 850), [, ye] = pr.map(0, 1000);
    const g2 = ctx.createLinearGradient(0, yb, 0, ye);
    g2.addColorStop(0, C.rgba(P.ground, 0));
    g2.addColorStop(1, C.rgba(P.ground, 0.95));
    ctx.fillStyle = g2;
    ctx.fillRect(0, yb, s.W, ye - yb + 4);
    ctx.restore();
  };

  /**
   * 叠印：把 draw(g) 画出的风景裁进剪影，以滤色叠到人像上。k 0..1 为风景的显影程度。
   * view 为取景变换（风景与人像同在画内坐标）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {ReturnType<typeof D.profile>} pr
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   * @param {{k?:number, view?:Function, feather?:number}} [o] feather 剪影边缘羽化（像素）
   */
  D.expose = function (ctx, s, pr, draw, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const l = layer('scene', s.W, s.H), g = l.ctx;
    g.save();
    if (o.view) o.view(g);
    draw(g);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = '#000';
    if (o.feather) g.filter = `blur(${o.feather}px)`;
    g.fill(pathOf(pr.pts));
    g.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = k;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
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
    sky.addColorStop(0, '#F1EFEA');
    sky.addColorStop(0.5, '#C9D0D0');
    sky.addColorStop(1, '#A4B0B2');
    g.fillStyle = sky;
    g.fillRect(b.x0, b.y0, w, h);
    const sun = g.createRadialGradient(b.x0 + w * 0.62, b.y0 + h * 0.18, 0, b.x0 + w * 0.62, b.y0 + h * 0.18, h * 0.3);
    sun.addColorStop(0, 'rgba(255,250,236,0.9)');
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
   * 夜海与月：深蓝的夜空与星、半空的月与光晕、远处一道海平线、海面的波纹与月光碎影。
   * @param {CanvasRenderingContext2D} g
   * @param {{W:number,H:number,u:number}} s
   * @param {number} t 全片时间（秒）
   * @param {{x0:number, x1:number, y0:number, y1:number}} b
   * @param {{moon?:number[], horizon?:number, rise?:number}} [o] moon 月的位置（比例，相对 b），rise 月升的进度 0..1
   */
  D.nightSea = function (g, s, t, b, o = {}) {
    const u = s.u, w = b.x1 - b.x0, h = b.y1 - b.y0, hz = b.y0 + h * (o.horizon ?? 0.56);
    const sky = g.createLinearGradient(0, b.y0, 0, hz);
    sky.addColorStop(0, '#0A1228');
    sky.addColorStop(0.7, P.night);
    sky.addColorStop(1, '#2C3C5E');
    g.fillStyle = sky;
    g.fillRect(b.x0, b.y0, w, hz - b.y0 + 1);
    const r = wk.rng(71);
    for (let i = 0; i < 90; i++) {
      const x = b.x0 + r() * w, y = b.y0 + r() * (hz - b.y0) * 0.9, tw = 0.5 + 0.5 * Math.sin(t * r.range(1, 2.5) + i), sz = r.range(1.2, 3) * u;
      g.fillStyle = `rgba(245,245,255,${0.5 + 0.5 * tw * r()})`;
      g.fillRect(x, y, sz, sz);
    }
    const [mx, my0] = o.moon || [0.55, 0.26], rise = o.rise ?? 1;
    const mX = b.x0 + w * mx, mY = b.y0 + h * my0 + (1 - wk.ease.sineOut(rise)) * h * 0.06, mR = h * 0.055;
    const halo = g.createRadialGradient(mX, mY, mR * 0.8, mX, mY, mR * 5);
    halo.addColorStop(0, 'rgba(243,238,220,0.35)');
    halo.addColorStop(1, 'rgba(243,238,220,0)');
    g.fillStyle = halo;
    g.fillRect(b.x0, b.y0, w, hz - b.y0);
    g.fillStyle = P.moon;
    g.beginPath(); g.arc(mX, mY, mR, 0, TAU); g.fill();
    g.fillStyle = 'rgba(180,175,160,0.25)';
    [[-0.3, -0.2, 0.25], [0.25, 0.15, 0.18], [-0.05, 0.35, 0.12]].forEach(([dx, dy, rr]) => { g.beginPath(); g.arc(mX + dx * mR, mY + dy * mR, rr * mR, 0, TAU); g.fill(); });
    // 远处一道低低的岬角
    const n = wk.noise(73), cape = [[b.x0, hz + 1]];
    for (let i = 0; i <= 20; i++) { const q = i / 20; cape.push([b.x0 + w * 0.5 * q, hz - h * (0.035 * Math.sin(Math.PI * Math.pow(q, 0.8)) + 0.006 * n.n1(q * 9))]); }
    cape.push([b.x0 + w * 0.5, hz + 1]);
    g.fillStyle = '#0A1122';
    g.fill(pathOf(cape));
    const sea = g.createLinearGradient(0, hz, 0, b.y1);
    sea.addColorStop(0, '#1C2A48');
    sea.addColorStop(1, P.sea);
    g.fillStyle = sea;
    g.fillRect(b.x0, hz, w, b.y1 - hz + 10 * u);
    // 波纹：水平短线，越近越长越稀
    const wr = wk.rng(72);
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const q = wr() ** 1.6, y = hz + q * (b.y1 - hz), len = (10 + q * 60) * u, x = b.x0 + wr() * w + Math.sin(t * 0.6 + i) * 6 * u;
      g.strokeStyle = `rgba(160,180,220,${0.22 + 0.2 * (1 - q)})`;
      g.lineWidth = (0.8 + q * 1.6) * u;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
    }
    // 月光碎影：月下方一条竖向的亮片带，亮片宽窄随时间闪动
    for (let i = 0; i < 26; i++) {
      const q = i / 26, y = hz + 4 * u + q * (b.y1 - hz) * 0.8, ww = (8 + q * 50) * u * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i * 1.9)));
      g.strokeStyle = `rgba(243,238,220,${0.9 - q * 0.45})`;
      g.lineWidth = (1.2 + q * 2) * u;
      g.beginPath(); g.moveTo(mX - ww / 2 + Math.sin(i * 2.3) * q * 20 * u, y); g.lineTo(mX + ww / 2 + Math.sin(i * 2.3) * q * 20 * u, y); g.stroke();
    }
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
