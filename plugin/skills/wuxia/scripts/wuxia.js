/* 武侠片 · 风格积木 —— 挂在 wk.wuxia 下。依赖 wk.c2d（canvas2d）、wk.rig（rig2d）、wk.post（film-post）。
 * 武侠电影的写意动作语言：2.39 宽银幕遮幅；雾中竹林、远山与低垂的红日；斗笠长衫的剪影侠客（rig2d 骨骼，
 * 轮廓光、飘起的衣摆与朱红衣带）；静—动—静的动作节奏：长久对峙后一瞬出招，剑光弧线带残影（按 t 往回取轨迹，
 * 不累积画布）、速度线、慢动作里被剑气切开悬停的竹叶；青灰低饱和的色调，只有一点朱红；轻胶片颗粒。
 * 长度参数都已乘 s.u；随机只来自固定种子；所有动态都是 t 的纯函数。
 */
(function () {
  'use strict';
  const C = wk.c2d, R = wk.rig, TAU = Math.PI * 2;
  const X = (wk.wuxia = {});

  /** 色板（STYLE.md「2. 色彩」） */
  X.palette = {
    skyTop: '#8D9A98', skyLow: '#D3D8D1', mist: '#D8DDD6', mountFar: '#A9B3AF', mountNear: '#8B9793',
    bambooFar: '#A6B0AB', bamboo: '#5A6864', bambooHi: '#8E9B95', bambooDark: '#26302F', leaf: '#4A5A53',
    ground: '#89938E', groundDark: '#323C3A', ink: '#141A1B', rim: '#DDE3DB', steel: '#D3D9D3', glint: '#F5F7F1',
    red: '#B03A2E', redDark: '#7A2A22', sun: '#C25440', skin: '#8A867C', skinShade: '#262D2C',
  };
  const P = X.palette;
  const rgba = (hex, a) => C.rgba(hex, a);
  const noises = {};
  const noise = (seed) => (noises[seed] = noises[seed] || wk.noise(seed));
  const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

  /**
   * 遮幅内可见带的上下边：横版 2.39，竖版上下各 8%。
   * @param {{W:number,H:number,orientation?:string}} s
   * @returns {number[]} [y0, y1]
   */
  X.band = function (s) {
    const bar = s.orientation === 'portrait' ? 0.08 * s.H : Math.max(0, (s.H - s.W / 2.39) / 2);
    return [bar, s.H - bar];
  };

  /**
   * 慢动作时间重映射：速度是分段线性的 [[t, speed], …]（第一个点之前取第一个速度，最后一个点之后取最后一个速度），
   * 返回 0..t 的积分，即「动作时间」。纯函数，可任意跳帧。
   * @param {number} t
   * @param {number[][]} keys
   * @returns {number}
   */
  X.warp = function (t, keys) {
    const pts = [[0, keys[0][1]], ...keys, [Infinity, keys[keys.length - 1][1]]];
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, va] = pts[i], [b, vb] = pts[i + 1];
      if (t <= a) break;
      if (b <= a) continue;
      const e = Math.min(t, b);
      const ve = b === Infinity ? va : va + ((vb - va) * (e - a)) / (b - a);
      acc += ((e - a) * (va + ve)) / 2;
    }
    return acc;
  };

  /**
   * 关键姿态插值：[[τ, pose], …] 之间用 rig.mix 过渡（带缓动）。
   * @param {number} tau
   * @param {Array<[number, Record<string, number>]>} keys
   * @param {string} [ease='sineInOut']
   */
  X.poseAt = function (tau, keys, ease = 'sineInOut') {
    if (tau <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (tau <= keys[i][0]) return R.mix(keys[i - 1][1], keys[i][1], wk.seg(tau, keys[i - 1][0], keys[i][0], ease));
    return keys[keys.length - 1][1];
  };

  /** 常用姿态（面向右；R 为近侧持剑手）。 */
  X.poses = {
    // 对峙：侧身站定，持剑手搭在左腰剑柄上，另一手垂在身侧
    guard: { spine: -0.05, head: 0.05, thighR: 0.32, shinR: -0.08, footR: 0, thighL: -0.28, shinL: -0.06, armR: 0.55, foreR: 1.35, armL: -0.25, foreL: 0.15 },
    // 蓄势：压低重心，身体前倾，剑指前伸
    crouch: { spine: -0.42, head: 0.3, thighR: 1.15, shinR: -1.75, footR: 0.4, thighL: -0.15, shinL: -1.2, armR: 0.35, foreR: 1.5, armL: 1.25, foreL: 0.35 },
    // 腾起：身体舒展，双腿蹬直，持剑手上扬
    rise: { spine: -0.2, head: 0.1, thighR: 0.35, shinR: -0.25, thighL: -0.35, shinL: -0.5, armR: 2.6, foreR: 0.2, armL: -0.9, foreL: 0.4 },
    // 空中团身：屈膝收腿，持剑手外展
    tuck: { spine: -0.3, head: 0.2, thighR: 1.9, shinR: -2.3, thighL: 1.6, shinL: -2.2, armR: 1.6, foreR: 0.05, armL: -0.6, foreL: 1.2 },
    // 劈斩：持剑手由后上方劈向前下方，身体打开
    slash: { spine: -0.35, head: 0.25, thighR: 0.9, shinR: -0.6, thighL: -0.6, shinL: -0.9, armR: 0.45, foreR: 0.05, armL: -1.6, foreL: 0.3 },
    // 收势：落地单膝深屈，剑斜指身后下方，另一手前伸
    land: { spine: -0.25, head: 0.15, thighR: 1.35, shinR: -2.0, footR: 0.55, thighL: -0.75, shinL: -0.55, armR: -0.9, foreR: 0.1, armL: 1.3, foreL: 0.35 },
    // 立定：收势后站起
    stand: { spine: 0, head: 0.02, thighR: 0.12, shinR: -0.04, thighL: -0.1, shinL: -0.04, armR: 0.1, foreR: 0.25, armL: -0.08, foreL: 0.15 },
  };

  // ───────────────────────── 取景 ─────────────────────────

  /**
   * 把取景变换作用到 ctx：以画面中心为基准，按视差系数 p 平移、缩放（p=1 与人物同层，p<1 更远，p>1 是前景）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{x?:number, y?:number, z?:number}} cam x/y 为镜头偏移（像素，正值看向右 / 下），z 为推近倍数
   * @param {number} [p=1]
   */
  X.camApply = function (ctx, s, cam, p = 1) {
    const z = 1 + ((cam.z ?? 1) - 1) * p;
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(z, z);
    ctx.translate(-s.W / 2 - (cam.x ?? 0) * p, -s.H / 2 - (cam.y ?? 0) * p);
  };

  /** 场景坐标 → 屏幕坐标（与 camApply 同一变换）。 */
  X.toScreen = function (s, cam, x, y, p = 1) {
    const z = 1 + ((cam.z ?? 1) - 1) * p;
    return [s.W / 2 + (x - s.W / 2 - (cam.x ?? 0) * p) * z, s.H / 2 + (y - s.H / 2 - (cam.y ?? 0) * p) * z];
  };

  // ───────────────────────── 竹 ─────────────────────────

  /** 一片竹叶（披针形）：基部在 (x, y)，沿 ang 方向（屏幕角，0 指向 +x）伸出。 */
  function leafShape(g, x, y, ang, len, col) {
    const w = len * 0.13;
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.32, -w, len, 0);
    g.quadraticCurveTo(len * 0.3, w * 0.9, 0, 0);
    g.fillStyle = col;
    g.fill();
    g.restore();
  }

  /** 一簇竹叶：细枝加 4–7 片下垂的叶子。 */
  function spray(g, x, y, ang, size, col, r, u) {
    const ex = x + Math.cos(ang) * size * 0.55, ey = y + Math.sin(ang) * size * 0.55;
    g.strokeStyle = col;
    g.lineWidth = Math.max(0.6, size * 0.012);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 - size * 0.05, ex, ey); g.stroke();
    const n = r.int(4, 7);
    for (let i = 0; i < n; i++) {
      const k = 0.35 + 0.65 * (i / (n - 1 || 1));
      const bx = x + (ex - x) * k, by = y + (ey - y) * k;
      const side = Math.cos(ang) >= 0 ? 1 : -1;
      const a = Math.PI / 2 - side * r.range(0.25, 1.15);
      leafShape(g, bx, by, a, size * r.range(0.32, 0.5), col);
    }
  }

  /**
   * 一根竹竿：自下而上的竹节，每节一个带受光面渐变的梯形，节处一道暗线一道亮线；可带竹叶。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y0:number, y1:number, w:number, lean?:number, col:string, hi:string, shade:string, seg?:number, leaves?:number, leafCol?:string, seed?:number, u:number}} o
   */
  X.stalk = function (g, o) {
    const r = wk.rng(o.seed ?? 1), u = o.u, segL = o.seg ?? o.w * 7, lean = o.lean ?? 0;
    const H = o.y0 - o.y1;
    const at = (y) => { const k = (o.y0 - y) / H; return o.x + lean * k * k; };
    let y = o.y0;
    while (y > o.y1) {
      const y2 = Math.max(o.y1, y - segL * r.range(0.85, 1.15));
      const k1 = (o.y0 - y) / H, k2 = (o.y0 - y2) / H;
      const w1 = o.w * (1 - 0.3 * k1), w2 = o.w * (1 - 0.3 * k2);
      const x1 = at(y), x2 = at(y2), xm = (x1 + x2) / 2, wm = (w1 + w2) / 2;
      const gr = g.createLinearGradient(xm - wm / 2, 0, xm + wm / 2, 0);
      gr.addColorStop(0, o.shade); gr.addColorStop(0.18, o.hi); gr.addColorStop(0.45, o.col); gr.addColorStop(1, o.shade);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x1 - w1 / 2, y); g.lineTo(x2 - w2 / 2, y2 + w2 * 0.08); g.lineTo(x2 + w2 / 2, y2 + w2 * 0.08); g.lineTo(x1 + w1 / 2, y);
      g.closePath(); g.fill();
      // 竹节：一道暗线、一道亮线、略鼓
      g.fillStyle = rgba(o.shade, 0.9);
      g.fillRect(x2 - w2 * 0.56, y2, w2 * 1.12, Math.max(1, w2 * 0.09));
      g.fillStyle = rgba(o.hi, 0.55);
      g.fillRect(x2 - w2 * 0.5, y2 + w2 * 0.1, w2, Math.max(0.6, w2 * 0.05));
      if (o.leaves && k2 > 0.35 && r() < o.leaves) {
        const side = r() < 0.5 ? -1 : 1;
        spray(g, x2 + side * w2 * 0.4, y2, side > 0 ? r.range(-0.6, -0.1) : Math.PI + r.range(0.1, 0.6), o.w * r.range(5, 8), o.leafCol || o.shade, r, u);
      }
      y = y2;
    }
  };

  /** 远山脊线（canvas2d ridge），竖向渐隐入雾。 */
  function mountain(g, o) {
    const pts = C.ridge({ x0: o.x0, x1: o.x1, y: o.y, amp: o.amp, freq: o.freq ?? 1.6, peaks: o.peaks, step: 6 * o.u, rough: 0.16, seed: o.seed });
    const top = Math.min(...pts.map((p) => p[1]));
    const gr = g.createLinearGradient(0, top, 0, o.y + o.fade);
    gr.addColorStop(0, o.col); gr.addColorStop(0.55, rgba(o.col, 0.85)); gr.addColorStop(1, rgba(o.col, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(o.x0, o.y + o.fade);
    pts.forEach(([x, y]) => g.lineTo(x, y));
    g.lineTo(o.x1, o.y + o.fade);
    g.closePath();
    g.fill();
  }

  /**
   * 雾中竹林（场景底层）：天空与红日、远山、远竹、中竹、地面，四层缓存图层按视差平移；雾带与透林光按 t 漂移。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{key?:string, hz?:number, scale?:number, cam?:object, t?:number, sun?:number[]|null, mountains?:boolean, clear?:number[], mx?:number, my?:number, blur?:number, shafts?:number, seed?:number}} [o]
   *   hz 地平线（画高比例，可大于 1 表示看不到地面）；scale 竹子粗细倍数（景别越近越大）；clear 中竹让出的空地 [x0, x1]（画宽比例）；
   *   blur 景深模糊（1080p 像素）；shafts 透林光强度 0..1
   */
  X.grove = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u, sc = o.scale ?? 1, hz = (o.hz ?? 0.64) * H, t = o.t ?? 0;
    const mx = o.mx ?? 0.1, my = o.my ?? 0.1, seed = o.seed ?? 1, blur = (o.blur ?? 0) * u;
    const LW = Math.ceil(W * (1 + 2 * mx)), LH = Math.ceil(H * (1 + 2 * my)), ox = -mx * W, oy = -my * H;
    const key = `wx:${o.key ?? 'g'}:${W}x${H}:${sc}:${hz.toFixed(1)}:${mx}:${my}:${seed}`;
    const cam = o.cam || {};
    const [cl0, cl1] = o.clear || [0.36, 0.64];
    const layer = (name, p, draw) => {
      const img = C.cached(`${key}:${name}`, LW, LH, (g) => { g.translate(-ox, -oy); draw(g); });
      ctx.save();
      X.camApply(ctx, s, cam, p);
      ctx.drawImage(img, ox, oy);
      ctx.restore();
    };
    // 天空、红日、远山
    layer('sky', 0.12, (g) => {
      const gr = g.createLinearGradient(0, oy, 0, Math.min(hz, oy + LH));
      gr.addColorStop(0, P.skyTop); gr.addColorStop(1, P.skyLow);
      g.fillStyle = gr; g.fillRect(ox, oy, LW, LH);
      if (o.sun) {
        const [sx, sy] = [o.sun[0] * W, o.sun[1] * H], rs = 0.034 * H;
        const halo = g.createRadialGradient(sx, sy, rs * 0.5, sx, sy, rs * 7);
        halo.addColorStop(0, rgba('#E2A188', 0.45)); halo.addColorStop(1, rgba('#E2A188', 0));
        g.fillStyle = halo; g.fillRect(sx - rs * 7, sy - rs * 7, rs * 14, rs * 14);
        g.fillStyle = rgba(P.sun, 0.9);
        g.beginPath(); g.arc(sx, sy, rs, 0, TAU); g.fill();
      }
      if (o.mountains !== false && hz < H * 1.05) {
        mountain(g, { x0: ox, x1: ox + LW, y: hz - 0.1 * H, amp: 0.2 * H, peaks: [[0.22, 0.12 * H, 0.08], [0.7, 0.16 * H, 0.1]], col: P.mountFar, fade: 0.12 * H, seed: seed + 3, u });
        g.fillStyle = rgba(P.mist, 0.35); g.fillRect(ox, hz - 0.2 * H, LW, 0.24 * H);
        mountain(g, { x0: ox, x1: ox + LW, y: hz - 0.04 * H, amp: 0.12 * H, peaks: [[0.4, 0.07 * H, 0.06], [0.9, 0.1 * H, 0.07]], col: P.mountNear, fade: 0.1 * H, seed: seed + 5, u });
      }
    });
    // 远竹：细而淡，被雾吃掉一半
    layer('far', 0.4, (g) => {
      const r = wk.rng(seed * 11 + 1), n = Math.round(90 / Math.sqrt(sc));
      g.filter = `blur(${(1.2 * sc * u + blur * 0.6).toFixed(2)}px)`;
      for (let i = 0; i < n; i++) {
        const x = ox + r() * LW, w = r.range(3, 7) * sc * u;
        const base = Math.min(oy + LH, hz + r.range(-0.02, 0.03) * H);
        g.globalAlpha = r.range(0.35, 0.75);
        X.stalk(g, { x, y0: base, y1: oy - 0.05 * H, w, lean: r.range(-0.03, 0.03) * H, col: P.bambooFar, hi: '#BCC5C0', shade: '#97A29D', seg: w * r.range(9, 13), leaves: 0.35, leafCol: '#9AA59F', seed: seed * 100 + i, u });
      }
      g.globalAlpha = 1; g.filter = 'none';
      const mg = g.createLinearGradient(0, hz - 0.35 * H, 0, hz + 0.05 * H);
      mg.addColorStop(0, rgba(P.mist, 0)); mg.addColorStop(0.7, rgba(P.mist, 0.55)); mg.addColorStop(1, rgba(P.mist, 0.7));
      g.fillStyle = mg; g.fillRect(ox, hz - 0.35 * H, LW, 0.4 * H);
    });
    // 中竹：深青灰，竹节清楚，让出中间的空地
    layer('mid', 0.7, (g) => {
      const r = wk.rng(seed * 13 + 2), n = Math.round(30 / Math.sqrt(sc));
      if (blur > 0) g.filter = `blur(${blur.toFixed(2)}px)`;
      for (let i = 0; i < n; i++) {
        let fx = mx * -1 + r() * (1 + 2 * mx);
        if (fx > cl0 && fx < cl1) fx = fx < (cl0 + cl1) / 2 ? cl0 - r() * 0.05 : cl1 + r() * 0.05;
        const w = r.range(9, 17) * sc * u;
        const base = Math.min(oy + LH, hz + r.range(0.0, 0.05) * H);
        X.stalk(g, { x: fx * W, y0: base, y1: oy - 0.05 * H, w, lean: r.range(-0.04, 0.04) * H, col: P.bamboo, hi: P.bambooHi, shade: '#3A4744', seg: w * r.range(7, 10), leaves: 0.55, leafCol: P.leaf, seed: seed * 200 + i, u });
      }
      g.filter = 'none';
    });
    // 地面：雾色到深青灰，草丛、小路、石块
    if (hz < H * 1.15) {
      layer('ground', 1, (g) => {
        const gr = g.createLinearGradient(0, hz, 0, oy + LH);
        gr.addColorStop(0, P.ground); gr.addColorStop(1, P.groundDark);
        g.fillStyle = gr; g.fillRect(ox, hz, LW, oy + LH - hz);
        const pg = g.createRadialGradient(W / 2, hz + 0.12 * H, 0, W / 2, hz + 0.12 * H, 0.4 * W);
        pg.addColorStop(0, rgba('#AEB6B1', 0.45)); pg.addColorStop(1, rgba('#AEB6B1', 0));
        g.save(); g.translate(0, hz + 0.12 * H); g.scale(1, 0.18); g.translate(0, -(hz + 0.12 * H));
        g.fillStyle = pg; g.fillRect(ox, hz - 0.5 * H, LW, H * 1.2); g.restore();
        const r = wk.rng(seed * 17 + 3);
        if (blur > 0) g.filter = `blur(${(blur * 0.6).toFixed(2)}px)`;
        for (let i = 0; i < 900; i++) {
          const k = Math.pow(r(), 1.6), y = hz + k * (oy + LH - hz), x = ox + r() * LW, len = (3 + k * 26) * sc * u * r.range(0.6, 1.3);
          g.strokeStyle = rgba(r() < 0.5 ? '#2E3836' : '#5E6A66', 0.25 + 0.5 * k);
          g.lineWidth = Math.max(0.6, (0.6 + k * 1.6) * u * sc * 0.6);
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r.range(-0.4, 0.4) * len, y - len * 0.6, x + r.range(-0.6, 0.6) * len, y - len); g.stroke();
        }
        for (let i = 0; i < 14; i++) {
          const k = r.range(0.2, 1), y = hz + k * (oy + LH - hz), x = ox + r() * LW, rr = (6 + k * 30) * sc * u;
          g.fillStyle = rgba('#3B4543', 0.7); g.beginPath(); g.ellipse(x, y, rr, rr * 0.45, 0, Math.PI, TAU); g.fill();
          g.fillStyle = rgba('#9AA49F', 0.35); g.beginPath(); g.ellipse(x - rr * 0.2, y - rr * 0.25, rr * 0.5, rr * 0.15, 0, 0, TAU); g.fill();
        }
        g.filter = 'none';
      });
    }
    // 雾带：远竹与中竹之间一条、贴地一条，缓慢漂移
    ctx.save();
    X.camApply(ctx, s, cam, 0.55);
    C.mist(ctx, { y: Math.min(hz, H * 1.1) - 0.16 * H, h: 0.2 * H, x0: ox, x1: ox + LW, color: P.mist, alpha: 0.42, t, drift: 9 * u, puffs: 8, seed: seed + 21 });
    ctx.restore();
    if (hz < H * 1.1) {
      ctx.save();
      X.camApply(ctx, s, cam, 1);
      C.mist(ctx, { y: hz + 0.015 * H, h: 0.09 * H, x0: ox, x1: ox + LW, color: P.mist, alpha: 0.5, t, drift: -12 * u, puffs: 9, seed: seed + 22 });
      ctx.restore();
    }
    if ((o.shafts ?? 0.6) > 0) X.shafts(ctx, s, { t, alpha: o.shafts ?? 0.6, cam, key: o.key ?? 'g' });
  };

  /**
   * 透林光：从左上方斜射下来的几道体积光（缓存，screen 叠加），强度随 t 缓慢起伏。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{t?:number, alpha?:number, cam?:object, key?:string}} [o]
   */
  X.shafts = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u;
    const img = C.cached(`wx-shafts:${W}x${H}`, Math.ceil(W * 1.3), Math.ceil(H * 1.3), (g) => {
      g.translate(0.15 * W, 0.15 * H);
      const r = wk.rng(77);
      g.filter = `blur(${(30 * u).toFixed(1)}px)`;
      for (let i = 0; i < 6; i++) {
        const x0 = r.range(0.05, 0.75) * W, w0 = r.range(0.015, 0.05) * W, len = 1.4 * H, ang = 0.42;
        const gr = g.createLinearGradient(x0, -0.1 * H, x0 + Math.sin(ang) * len, len);
        gr.addColorStop(0, rgba('#F1EEE2', r.range(0.22, 0.4))); gr.addColorStop(0.7, rgba('#F1EEE2', 0.08)); gr.addColorStop(1, rgba('#F1EEE2', 0));
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x0, -0.1 * H); g.lineTo(x0 + w0, -0.1 * H);
        g.lineTo(x0 + w0 * 2.4 + Math.sin(ang) * len, len); g.lineTo(x0 + Math.sin(ang) * len, len);
        g.closePath(); g.fill();
      }
    });
    const k = (o.alpha ?? 0.6) * (0.8 + 0.2 * Math.sin((o.t ?? 0) * 0.7));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = wk.clamp(k);
    if (o.cam) X.camApply(ctx, s, o.cam, 0.6);
    ctx.drawImage(img, -0.15 * W, -0.15 * H);
    ctx.restore();
  };

  /**
   * 前景竹：画面边缘几根很近、失焦的深色竹竿与垂叶（缓存，视差 1.4），压住画框、拉出纵深。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{cam?:object, scale?:number, xs?:number[], key?:string, alpha?:number}} [o] xs 竹竿位置（画宽比例）
   */
  X.fore = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u, sc = o.scale ?? 1, xs = o.xs || [0.03, 0.95];
    const img = C.cached(`wx-fore:${o.key ?? 'f'}:${W}x${H}:${sc}:${xs.join(',')}`, Math.ceil(W * 1.4), Math.ceil(H * 1.4), (g) => {
      g.translate(0.2 * W, 0.2 * H);
      g.filter = `blur(${(7 * sc * u).toFixed(1)}px)`;
      xs.forEach((fx, i) => {
        const w = (38 + 14 * (i % 2)) * sc * u;
        X.stalk(g, { x: fx * W, y0: 1.25 * H, y1: -0.25 * H, w, lean: (i % 2 ? -0.03 : 0.03) * H, col: '#1E2726', hi: '#3A4644', shade: '#111716', seg: w * 6, leaves: 0, seed: 400 + i, u });
      });
      const r = wk.rng(91);
      for (let i = 0; i < 4; i++) spray(g, xs[0] * W + 20 * sc * u, (0.1 + i * 0.05) * H, r.range(-0.3, 0.3), 260 * sc * u, '#172020', r, u);
    });
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    if (o.cam) X.camApply(ctx, s, o.cam, 1.4);
    ctx.drawImage(img, -0.2 * W, -0.2 * H);
    ctx.restore();
  };

  /**
   * 竹叶：屏幕上一片竹叶（可只画被切开的一半）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, ang:number, len:number, col?:string, flip?:number, half?:number, cut?:number}} o
   *   x/y 叶中心；flip 翻面（-1..1，模拟翻转的透视压缩）；half 为 ±1 时只画切线一侧的一半；cut 切线角（相对叶轴）
   */
  X.leaf = function (ctx, o) {
    const len = o.len, w = len * 0.2, fp = o.flip ?? 1;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.ang);
    ctx.scale(1, (fp < 0 ? -1 : 1) * Math.max(0.35, Math.abs(fp)));
    if (o.half) {
      const a = o.cut ?? 1.2;
      ctx.beginPath();
      const ca = Math.cos(a), sa = Math.sin(a), nx = -sa * o.half, ny = ca * o.half;
      ctx.moveTo(-ca * len, -sa * len); ctx.lineTo(ca * len, sa * len);
      ctx.lineTo(ca * len - nx * len, sa * len - ny * len); ctx.lineTo(-ca * len - nx * len, -sa * len - ny * len);
      ctx.closePath();
      ctx.clip();
    }
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.15, -w, len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.18, w * 0.9, -len / 2, 0);
    ctx.fillStyle = o.col || P.leaf;
    ctx.fill();
    ctx.strokeStyle = rgba('#000000', 0.25);
    ctx.lineWidth = Math.max(0.5, len * 0.01);
    ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
    ctx.restore();
  };

  /**
   * 飘落的竹叶：在 box 内循环飘落、左右摆荡、翻面，位置是 t 的纯函数。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{t:number, n?:number, box:number[], len?:number, fall?:number, sway?:number, col?:string, seed?:number, alpha?:number}} o box [x0, y0, x1, y1]；fall 下落速度（像素/秒）
   */
  X.leaves = function (ctx, o) {
    const r = wk.rng(o.seed ?? 5), nz = noise(o.seed ?? 5), [x0, y0, x1, y1] = o.box, hh = y1 - y0, n = o.n ?? 12;
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    for (let i = 0; i < n; i++) {
      const bx = r(), by = r(), sp = r.range(0.6, 1.3), ph = r() * 100, len = (o.len ?? 20) * r.range(0.7, 1.3);
      const y = y0 + ((((by * hh + o.t * (o.fall ?? 40) * sp) % hh) + hh) % hh);
      const x = x0 + bx * (x1 - x0) + nz.n1(ph + o.t * 0.4 * sp) * (o.sway ?? 60) + o.t * (o.drift ?? 0) * sp;
      X.leaf(ctx, { x, y, ang: 0.6 * Math.sin(o.t * 1.3 * sp + ph) + ph, len, flip: Math.cos(o.t * 2.1 * sp + ph), col: o.col });
    }
    ctx.restore();
  };

  // ───────────────────────── 侠客 ─────────────────────────

  const DEF_CACHE = {};
  function heroDef(h) {
    const k = Math.round(h * 10);
    return (DEF_CACHE[k] = DEF_CACHE[k] || R.humanoid(k / 10, { head: 0.12, torso: 0.3, arm: 0.165, leg: 0.245 }));
  }
  const rot2 = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

  /**
   * 侠客骨架与剑：返回骨骼（局部坐标，髋为原点）、剑的护手 / 剑尖（屏幕坐标）。
   * @param {{x:number, y:number, h:number, face?:number, rot?:number, pose:object, blade?:number, draw?:number, grip?:number}} o
   *   x/y 髋的位置；rot 整体旋转（弧度，绕髋）；blade 剑相对前臂的偏角；draw 出鞘比例 0..1；grip 持剑手搭到鞘口剑柄上的程度 0..1
   */
  X.bones = function (o) {
    const h = o.h, dir = (o.face ?? 1) < 0 ? -1 : 1, rot = o.rot ?? 0;
    const def = heroDef(h);
    let J = R.solve(def, o.pose || {}, { x: 0, y: 0, flip: dir < 0 });
    // 剑鞘：鞘口在左腰前，斜指身后下方（与 body 里的画法一致）
    const sp = norm(J.spine.x1 - J.spine.x0, J.spine.y1 - J.spine.y0);
    const mouth = [J.spine.x0 + sp[0] * 0.05 * h + dir * 0.04 * h, J.spine.y0 + sp[1] * 0.05 * h];
    const e = norm(-dir * 0.9, 0.42);
    const g = wk.clamp(o.grip ?? 0);
    if (g > 0) {
      // 握柄：两段骨骼反向运动学让持剑手够到鞘口外的剑柄，再按 grip 与原姿态混合
      const A = J.armR, l1 = 0.165 * h, l2 = 0.165 * 0.95 * h;
      const T = [mouth[0] - e[0] * 0.06 * h, mouth[1] - e[1] * 0.06 * h];
      const [ex, ey] = R.ik2(A.x0, A.y0, T[0], T[1], l1, l2, -dir);
      const aArm = Math.atan2((ex - A.x0) * dir, ey - A.y0), aFore = Math.atan2((T[0] - ex) * dir, T[1] - ey);
      const pose = { ...(o.pose || {}) };
      const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
      const pa = wrap(aArm - J.spine.a - Math.PI), pf = wrap(aFore - aArm);
      const ca = pose.armR ?? 0, cf = pose.foreR ?? 0;
      pose.armR = ca + wrap(pa - ca) * g; pose.foreR = cf + wrap(pf - cf) * g;
      J = R.solve(def, pose, { x: 0, y: 0, flip: dir < 0 });
    }
    const f = J.foreR, a = f.a + (o.blade ?? 0.2);
    const bd = norm(Math.sin(a) * dir * (1 - g) + e[0] * g, Math.cos(a) * (1 - g) + e[1] * g);
    const hand = [f.x1, f.y1];
    const guard = [hand[0] + bd[0] * 0.035 * h, hand[1] + bd[1] * 0.035 * h];
    const pommel = [hand[0] - bd[0] * 0.06 * h, hand[1] - bd[1] * 0.06 * h];
    const L = 0.46 * h * wk.clamp(o.draw ?? 1);
    const tip = [guard[0] + bd[0] * L, guard[1] + bd[1] * L];
    const toS = (p) => { const [rx, ry] = rot2(p[0], p[1], rot); return [o.x + rx, o.y + ry]; };
    return { J, dir, bd, mouth, e, hand, guard, pommel, tip, S: { hand: toS(hand), guard: toS(guard), tip: toS(tip), pommel: toS(pommel) } };
  }

  // 身体剪影（局部坐标）：腿、衣摆、躯干、宽袖、头、斗笠、剑鞘、披风
  function body(ctx, B, o, col, t) {
    const { J, dir } = B, h = o.h, rot = o.rot ?? 0;
    const flow = o.flow || [0, 0], fl = Math.min(1, Math.hypot(flow[0], flow[1]));
    const fL = rot2(flow[0], flow[1], -rot), gL = rot2(0, 1, -rot);
    const cap = (b, w0, w1) => R.capsule(ctx, b, w0, w1, col);
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    // 披风（身后）
    if (o.cape) {
      const sh = [J.spine.x1, J.spine.y1];
      const d = norm(gL[0] * (1 - fl * 0.8) + fL[0] * 1.2 - dir * 0.25, gL[1] * (1 - fl * 0.8) + fL[1] * 1.2);
      const pr = [-d[1], d[0]], N = 10, len = 0.62 * h, L = [], Rr = [];
      for (let i = 0; i <= N; i++) {
        const k = i / N, wv = Math.sin(t * 4.2 - k * 3.2) * 0.04 * h * k * (0.4 + fl);
        const cx = sh[0] + d[0] * len * k + pr[0] * wv, cy = sh[1] + d[1] * len * k + pr[1] * wv, w = (0.05 + 0.11 * k) * h;
        L.push([cx + pr[0] * w, cy + pr[1] * w]); Rr.push([cx - pr[0] * w, cy - pr[1] * w]);
      }
      ctx.beginPath(); L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); for (let i = N; i >= 0; i--) ctx.lineTo(Rr[i][0], Rr[i][1]); ctx.closePath(); ctx.fill();
    }
    // 腿
    for (const S of ['L', 'R']) { cap(J['thigh' + S], 0.07 * h, 0.052 * h); cap(J['shin' + S], 0.048 * h, 0.034 * h); cap(J['foot' + S], 0.034 * h, 0.024 * h); }
    // 长衫下摆：前后两片，随大腿摆动，被气流带向身后
    const hip = [J.spine.x0, J.spine.y0];
    ['L', 'R'].forEach((S, si) => {
      const T = J['thigh' + S], Sh = J['shin' + S];
      const kd = norm(T.x1 - hip[0], T.y1 - hip[1]), sd = norm(Sh.x1 - Sh.x0, Sh.y1 - Sh.y0);
      const hd = norm(sd[0] * 0.5 + gL[0] * 0.6 + fL[0] * 1.3, sd[1] * 0.5 + gL[1] * 0.6 + fL[1] * 1.3);
      const fw = Math.sin(t * 6.3 + si * 1.7) * 0.014 * h * (0.4 + fl);
      const hem = [T.x1 + hd[0] * 0.16 * h + hd[1] * fw, T.y1 + hd[1] * 0.16 * h - hd[0] * fw];
      const n1 = [-kd[1], kd[0]], n2 = norm(-(hem[1] - T.y1), hem[0] - T.x1);
      const a = [hip[0] + n1[0] * 0.07 * h, hip[1] + n1[1] * 0.07 * h], b = [hip[0] - n1[0] * 0.07 * h, hip[1] - n1[1] * 0.07 * h];
      const c = [hem[0] - n2[0] * 0.085 * h, hem[1] - n2[1] * 0.085 * h], d = [hem[0] + n2[0] * 0.085 * h, hem[1] + n2[1] * 0.085 * h];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.quadraticCurveTo(T.x1 - n1[0] * 0.09 * h, T.y1 - n1[1] * 0.09 * h, c[0], c[1]);
      ctx.lineTo(d[0], d[1]);
      ctx.quadraticCurveTo(T.x1 + n1[0] * 0.09 * h, T.y1 + n1[1] * 0.09 * h, a[0], a[1]);
      ctx.closePath(); ctx.fill();
    });
    // 躯干
    cap(J.spine, 0.13 * h, 0.155 * h);
    // 手臂与宽袖
    for (const S of ['L', 'R']) {
      const A = J['arm' + S], F = J['fore' + S];
      cap(A, 0.056 * h, 0.05 * h); cap(F, 0.046 * h, 0.034 * h);
      const hg = norm(gL[0] * 0.8 + fL[0] * 1.1, gL[1] * 0.8 + fL[1] * 1.1);
      const sw = Math.sin(t * 5 + (S === 'L' ? 1 : 0)) * 0.01 * h;
      ctx.beginPath();
      ctx.moveTo(A.x1, A.y1);
      ctx.lineTo(F.x0 + (F.x1 - F.x0) * 0.75, F.y0 + (F.y1 - F.y0) * 0.75);
      ctx.quadraticCurveTo(F.x0 + (F.x1 - F.x0) * 0.8 + hg[0] * 0.09 * h, F.y0 + (F.y1 - F.y0) * 0.8 + hg[1] * 0.09 * h, F.x0 + (F.x1 - F.x0) * 0.55 + hg[0] * 0.12 * h + sw, F.y0 + (F.y1 - F.y0) * 0.55 + hg[1] * 0.12 * h);
      ctx.quadraticCurveTo(A.x1 + hg[0] * 0.05 * h, A.y1 + hg[1] * 0.05 * h, A.x1, A.y1);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(F.x1, F.y1, 0.026 * h, 0, TAU); ctx.fill();
    }
    // 头与斗笠
    const Hd = J.head, hdv = norm(Hd.x1 - Hd.x0, Hd.y1 - Hd.y0);
    const hc = [Hd.x0 + (Hd.x1 - Hd.x0) * 0.5, Hd.y0 + (Hd.y1 - Hd.y0) * 0.5];
    ctx.beginPath(); ctx.arc(hc[0], hc[1], 0.05 * h, 0, TAU); ctx.fill();
    if (o.hat !== false) {
      const tilt = 0.12 * dir;
      const up = rot2(hdv[0], hdv[1], tilt), side = [-up[1], up[0]];
      const bc = [hc[0] + up[0] * 0.03 * h, hc[1] + up[1] * 0.03 * h], apex = [bc[0] + up[0] * 0.085 * h, bc[1] + up[1] * 0.085 * h];
      const wB = 0.175 * h;
      const l = [bc[0] + side[0] * wB, bc[1] + side[1] * wB], rr = [bc[0] - side[0] * wB, bc[1] - side[1] * wB];
      ctx.beginPath();
      ctx.moveTo(l[0], l[1]);
      ctx.quadraticCurveTo(bc[0] + side[0] * wB * 0.4 + up[0] * 0.06 * h, bc[1] + side[1] * wB * 0.4 + up[1] * 0.06 * h, apex[0], apex[1]);
      ctx.quadraticCurveTo(bc[0] - side[0] * wB * 0.4 + up[0] * 0.06 * h, bc[1] - side[1] * wB * 0.4 + up[1] * 0.06 * h, rr[0], rr[1]);
      ctx.quadraticCurveTo(bc[0] - up[0] * 0.02 * h, bc[1] - up[1] * 0.02 * h, l[0], l[1]);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(apex[0], apex[1], 0.012 * h, 0, TAU); ctx.fill();
    }
    // 剑鞘：挂在左腰，鞘口朝前，斜指身后下方
    if (o.scabbard !== false) {
      const w0 = B.mouth, e = B.e;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.022 * h;
      ctx.beginPath(); ctx.moveTo(w0[0], w0[1]); ctx.lineTo(w0[0] + e[0] * 0.44 * h, w0[1] + e[1] * 0.44 * h); ctx.stroke();
      ctx.restore();
    }
  }

  // 剑：剑柄（缠绳）、剑格、剑身（受光渐变与一道刃光），glint 为刃上一点亮光的位置 0..1
  function sword(ctx, B, o) {
    const h = o.h, { bd, guard, pommel, tip } = B, n = [-bd[1], bd[0]];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = P.ink; ctx.lineWidth = 0.02 * h;
    ctx.beginPath(); ctx.moveTo(pommel[0], pommel[1]); ctx.lineTo(guard[0], guard[1]); ctx.stroke();
    ctx.strokeStyle = '#6F7975'; ctx.lineWidth = 0.014 * h;
    ctx.beginPath(); ctx.moveTo(guard[0] + n[0] * 0.03 * h, guard[1] + n[1] * 0.03 * h); ctx.lineTo(guard[0] - n[0] * 0.03 * h, guard[1] - n[1] * 0.03 * h); ctx.stroke();
    const L = Math.hypot(tip[0] - guard[0], tip[1] - guard[1]);
    if (L > 0.5) {
      const w = 0.0075 * h;
      const gr = ctx.createLinearGradient(guard[0] + n[0] * w, guard[1] + n[1] * w, guard[0] - n[0] * w, guard[1] - n[1] * w);
      gr.addColorStop(0, P.glint); gr.addColorStop(0.5, P.steel); gr.addColorStop(1, '#7E8884');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(guard[0] + n[0] * w, guard[1] + n[1] * w);
      ctx.lineTo(tip[0] - bd[0] * w * 3 + n[0] * w * 0.8, tip[1] - bd[1] * w * 3 + n[1] * w * 0.8);
      ctx.lineTo(tip[0], tip[1]);
      ctx.lineTo(tip[0] - bd[0] * w * 3 - n[0] * w * 0.8, tip[1] - bd[1] * w * 3 - n[1] * w * 0.8);
      ctx.lineTo(guard[0] - n[0] * w, guard[1] - n[1] * w);
      ctx.closePath(); ctx.fill();
      if (o.glint !== undefined && o.glint > 0 && o.glint < 1) {
        const gx = guard[0] + (tip[0] - guard[0]) * o.glint, gy = guard[1] + (tip[1] - guard[1]) * o.glint, rg = 0.05 * h;
        ctx.globalCompositeOperation = 'lighter';
        const rad = ctx.createRadialGradient(gx, gy, 0, gx, gy, rg);
        rad.addColorStop(0, rgba(P.glint, 0.9)); rad.addColorStop(1, rgba(P.glint, 0));
        ctx.fillStyle = rad; ctx.fillRect(gx - rg, gy - rg, rg * 2, rg * 2);
        ctx.strokeStyle = rgba(P.glint, 0.7); ctx.lineWidth = Math.max(0.6, 0.003 * h);
        ctx.beginPath(); ctx.moveTo(gx - rg * 1.4, gy); ctx.lineTo(gx + rg * 1.4, gy); ctx.moveTo(gx, gy - rg * 0.9); ctx.lineTo(gx, gy + rg * 0.9); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 朱红衣带：腰后两条飘带，沿重力与气流方向飘起，带波动
  function ribbons(ctx, B, o, t) {
    const { J, dir } = B, h = o.h, rot = o.rot ?? 0;
    const flow = o.flow || [0, 0], fl = Math.min(1, Math.hypot(flow[0], flow[1]) + (o.wind ?? 0.25));
    const fL = rot2(flow[0] - (o.wind ?? 0.25) * dir * 0.8, flow[1], -rot), gL = rot2(0, 1, -rot);
    const sp = norm(J.spine.x1 - J.spine.x0, J.spine.y1 - J.spine.y0);
    const back = [-sp[1] * dir, sp[0] * dir];
    const w0 = [J.spine.x0 + sp[0] * 0.075 * h - back[0] * 0.05 * h * -1, J.spine.y0 + sp[1] * 0.075 * h - back[1] * 0.05 * h * -1];
    [[0.5, 0], [0.42, 1.3]].forEach(([lenK, ph]) => {
      const N = 14, len = lenK * h, pts = [];
      const d = norm(gL[0] * (1 - fl) + fL[0] * 1.4, gL[1] * (1 - fl) + fL[1] * 1.4), pr = [-d[1], d[0]];
      for (let i = 0; i <= N; i++) {
        const k = i / N, wv = Math.sin(t * 5.5 - k * 4.2 + ph) * 0.035 * h * k * (0.5 + fl);
        const sag = gL.map((g) => g * k * k * 0.08 * h * (1 - fl));
        pts.push([w0[0] + d[0] * len * k + pr[0] * wv + sag[0], w0[1] + d[1] * len * k + pr[1] * wv + sag[1]]);
      }
      const L = [], Rr = [];
      pts.forEach((p, i) => {
        const q = pts[Math.min(N, i + 1)], pp = pts[Math.max(0, i - 1)], tn = norm(q[0] - pp[0], q[1] - pp[1]), w = (0.012 - 0.006 * (i / N)) * h;
        L.push([p[0] - tn[1] * w, p[1] + tn[0] * w]); Rr.push([p[0] + tn[1] * w, p[1] - tn[0] * w]);
      });
      ctx.fillStyle = P.red;
      ctx.beginPath(); L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); for (let i = N; i >= 0; i--) ctx.lineTo(Rr[i][0], Rr[i][1]); ctx.closePath(); ctx.fill();
    });
  }

  /**
   * 侠客剪影：斗笠、长衫、宽袖、剑与剑鞘；逆光轮廓光；朱红腰带与飘带（sash）或深色披风（cape）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, face?:number, rot?:number, pose:object, blade?:number, draw?:number, flow?:number[], wind?:number,
   *   t?:number, sash?:boolean, cape?:boolean, hat?:boolean, rim?:string|null, rimOff?:number[], glint?:number, squash?:number, alpha?:number}} o
   *   flow 衣摆与飘带被带动的方向（屏幕向量，长度 0..1）；squash 空中转身时的横向压缩（cos 值，-1..1）
   * @returns {{hand:number[], guard:number[], tip:number[], pommel:number[]}} 剑的屏幕坐标
   */
  X.hero = function (ctx, o) {
    const B = X.bones(o), t = o.t ?? 0, h = o.h, rot = o.rot ?? 0, u = Math.max(0.5, h / 400);
    const sq = o.squash ?? 1;
    const place = (dx, dy) => { ctx.translate(o.x + dx, o.y + dy); if (sq !== 1) ctx.scale(Math.abs(sq) < 0.06 ? 0.06 * Math.sign(sq || 1) : sq, 1); ctx.rotate(rot); };
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    if (o.rim !== null) {
      const off = o.rimOff || [-Math.max(1, 0.007 * h), -Math.max(0.6, 0.004 * h)];
      ctx.save(); place(off[0], off[1]); body(ctx, B, o, o.rim || P.rim, t); ctx.restore();
    }
    ctx.save(); place(0, 0);
    if (o.sash) ribbons(ctx, B, o, t);
    body(ctx, B, o, o.color || P.ink, t);
    if (o.sash) {
      const sp = norm(B.J.spine.x1 - B.J.spine.x0, B.J.spine.y1 - B.J.spine.y0), n = [-sp[1], sp[0]];
      const c = [B.J.spine.x0 + sp[0] * 0.075 * h, B.J.spine.y0 + sp[1] * 0.075 * h], w = 0.072 * h, th = 0.014 * h;
      ctx.fillStyle = P.red;
      ctx.beginPath();
      ctx.moveTo(c[0] + n[0] * w - sp[0] * th, c[1] + n[1] * w - sp[1] * th); ctx.lineTo(c[0] - n[0] * w - sp[0] * th, c[1] - n[1] * w - sp[1] * th);
      ctx.lineTo(c[0] - n[0] * w + sp[0] * th, c[1] - n[1] * w + sp[1] * th); ctx.lineTo(c[0] + n[0] * w + sp[0] * th, c[1] + n[1] * w + sp[1] * th);
      ctx.closePath(); ctx.fill();
    }
    if ((o.draw ?? 1) > 0 || o.hilt !== false) sword(ctx, B, o);
    ctx.restore();
    ctx.restore();
    void u;
    return B.S;
  };

  // ───────────────────────── 剑光与速度线 ─────────────────────────

  /**
   * 剑光弧线：samples 为从新到旧的剑位置 [{guard, tip}]（由镜头按 t 往回取 τ 算出，不累积画布）。
   * 画一道亮白的细弧（剑尖轨迹，越旧越细越淡）、一片淡淡的月牙光幕和几道剑身残影。
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<{guard:number[], tip:number[]}>} samples
   * @param {{width:number, alpha?:number, ghosts?:number[], inner?:number, color?:string}} o width 弧线最粗处（像素）
   */
  X.trail = function (ctx, samples, o) {
    const n = samples.length;
    if (n < 2) return;
    const a0 = o.alpha ?? 1, inner = o.inner ?? 0.45, col = o.color || '#CFE3DE';
    const lerp2 = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // 月牙光幕
    for (let i = 0; i < n - 1; i++) {
      const A = samples[i], Bq = samples[i + 1], age = i / (n - 1);
      const a = a0 * 0.2 * Math.pow(1 - age, 1.6);
      if (a < 0.004) continue;
      const i0 = lerp2(A.guard, A.tip, inner), i1 = lerp2(Bq.guard, Bq.tip, inner);
      const gr = ctx.createLinearGradient(i0[0], i0[1], A.tip[0], A.tip[1]);
      gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(1, rgba(col, a));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(i0[0], i0[1]); ctx.lineTo(A.tip[0], A.tip[1]); ctx.lineTo(Bq.tip[0], Bq.tip[1]); ctx.lineTo(i1[0], i1[1]); ctx.closePath(); ctx.fill();
    }
    // 剑身残影
    for (const g of o.ghosts || [0.2, 0.4, 0.6]) {
      const S = samples[Math.min(n - 1, Math.round(g * (n - 1)))];
      ctx.strokeStyle = rgba(P.steel, a0 * 0.14 * (1 - g));
      ctx.lineWidth = o.width * 0.5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(S.guard[0], S.guard[1]); ctx.lineTo(S.tip[0], S.tip[1]); ctx.stroke();
    }
    // 剑尖亮弧：外层柔光 + 内层亮芯
    ctx.lineCap = 'round';
    for (const [wk_, ak, c] of [[3.2, 0.18, col], [1, 0.95, P.glint]]) {
      for (let i = 0; i < n - 1; i++) {
        const age = i / (n - 1), w = o.width * wk_ * Math.pow(1 - age, 1.2);
        if (w < 0.3) continue;
        ctx.strokeStyle = rgba(c, a0 * ak * Math.pow(1 - age, 0.8));
        ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(samples[i].tip[0], samples[i].tip[1]); ctx.lineTo(samples[i + 1].tip[0], samples[i + 1].tip[1]); ctx.stroke();
      }
    }
    ctx.restore();
  };

  /**
   * 速度线：沿 ang 方向的细亮线，位置随 t 沿方向滑动（纯函数），k 控制强度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{k:number, ang:number, t:number, n?:number, seed?:number, cx?:number, cy?:number, hole?:number, color?:string}} o hole 中心留空半径（像素）
   */
  X.speedLines = function (ctx, s, o) {
    const k = wk.clamp(o.k);
    if (k <= 0) return;
    const r = wk.rng(o.seed ?? 8), n = o.n ?? 40, ca = Math.cos(o.ang), sa = Math.sin(o.ang), D = Math.hypot(s.W, s.H);
    const cx = o.cx ?? s.W / 2, cy = o.cy ?? s.H / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const off = r.range(-0.5, 0.5) * D, len = r.range(0.08, 0.3) * s.W, sp = r.range(0.8, 1.6);
      if (o.hole && Math.abs(off) < o.hole) continue;
      const along = ((((r() * D + o.t * sp * 2.4 * s.W) % (D * 1.4)) + D * 1.4) % (D * 1.4)) - D * 0.7;
      const x0 = cx - sa * off + ca * along, y0 = cy + ca * off + sa * along;
      ctx.strokeStyle = rgba(o.color || '#E9EEE8', k * r.range(0.12, 0.38));
      ctx.lineWidth = r.range(1, 2.6) * s.u;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - ca * len, y0 - sa * len); ctx.stroke();
    }
    ctx.restore();
  };

  // ───────────────────────── 特写 ─────────────────────────

  /**
   * 分屏：左右两格（竖版为上下两格），中线一道深色分隔；draw(ctx, rect) 在各自格内画（已裁切）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number,orientation?:string}} s
   * @param {(c:CanvasRenderingContext2D, r:{x:number,y:number,w:number,h:number})=>void} drawA
   * @param {(c:CanvasRenderingContext2D, r:{x:number,y:number,w:number,h:number})=>void} drawB
   * @param {{open?:number}} [o] open 分隔线从中间展开的进度
   */
  X.split = function (ctx, s, drawA, drawB, o = {}) {
    const [y0, y1] = X.band(s), W = s.W, u = s.u, portrait = s.orientation === 'portrait';
    const ra = portrait ? { x: 0, y: y0, w: W, h: (y1 - y0) / 2 } : { x: 0, y: y0, w: W / 2, h: y1 - y0 };
    const rb = portrait ? { x: 0, y: y0 + (y1 - y0) / 2, w: W, h: (y1 - y0) / 2 } : { x: W / 2, y: y0, w: W / 2, h: y1 - y0 };
    for (const [r, d] of [[ra, drawA], [rb, drawB]]) { ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); d(ctx, r); ctx.restore(); }
    const k = o.open ?? 1;
    ctx.fillStyle = P.ink;
    if (portrait) ctx.fillRect(W / 2 - (W / 2) * k, rb.y - 3 * u, W * k, 6 * u);
    else ctx.fillRect(W / 2 - 3 * u, (y0 + y1) / 2 - ((y1 - y0) / 2) * k, 6 * u, (y1 - y0) * k);
  };

  // 特写背景：失焦的雾中竹林（缓存）
  function bokeh(r0, key, tone) {
    return C.cached(`wx-bokeh:${key}:${Math.round(r0.w)}x${Math.round(r0.h)}`, Math.ceil(r0.w), Math.ceil(r0.h), (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, tone[0]); gr.addColorStop(1, tone[1]);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = wk.rng(key.length * 31 + 7);
      g.filter = `blur(${Math.round(h * 0.03)}px)`;
      for (let i = 0; i < 9; i++) {
        const x = r() * w, sw = r.range(0.03, 0.09) * h;
        g.fillStyle = rgba(r() < 0.5 ? '#6E7B77' : '#B5BEB9', r.range(0.25, 0.6));
        g.fillRect(x, -10, sw, h + 20);
      }
      g.filter = `blur(${Math.round(h * 0.06)}px)`;
      g.fillStyle = rgba('#EEF0E8', 0.35);
      g.beginPath(); g.ellipse(w * 0.3, h * 0.2, w * 0.3, h * 0.2, 0, 0, TAU); g.fill();
      g.filter = 'none';
    });
  }

  /**
   * 斗笠下的眼睛（特写，半剪影）：斗笠帽檐压住上方，脸在阴影里，只有一道光带横过眼睛；眼神、发丝、朱红帽绳。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number,w:number,h:number}} rc 画格
   * @param {{t:number, squint?:number, look?:number, mirror?:boolean, light?:number}} o squint 眯眼 0..1；look 眼珠偏向 -1..1（正值看向画面中线）；light 光带强度
   */
  X.eyes = function (ctx, rc, o) {
    const L = rc.h, t = o.t, sq = wk.clamp(o.squint ?? 0), look = o.look ?? 0, lt = o.light ?? 1;
    ctx.save();
    ctx.drawImage(bokeh(rc, 'eyes', ['#A9B2AE', '#7E8985']), rc.x, rc.y);
    ctx.translate(rc.x + rc.w / 2, rc.y + rc.h / 2);
    if (o.mirror) ctx.scale(-1, 1);
    ctx.scale(L, L);
    ctx.translate(-0.03, 0.03); ctx.scale(1.7, 1.7); ctx.translate(-0.11, 0.06);
    // 脸：3/4 侧向右，大块阴影
    const face = new Path2D();
    face.moveTo(-0.7, -0.6); face.lineTo(0.27, -0.6); face.lineTo(0.3, -0.2);
    face.quadraticCurveTo(0.34, -0.13, 0.33, -0.07);
    face.quadraticCurveTo(0.36, 0.02, 0.43, 0.13);
    face.quadraticCurveTo(0.44, 0.17, 0.37, 0.18);
    face.quadraticCurveTo(0.39, 0.22, 0.375, 0.25);
    face.quadraticCurveTo(0.385, 0.29, 0.36, 0.31);
    face.quadraticCurveTo(0.36, 0.4, 0.29, 0.45);
    face.quadraticCurveTo(0.2, 0.52, 0.05, 0.6); face.lineTo(-0.7, 0.6); face.closePath();
    const fg = ctx.createLinearGradient(-0.6, 0, 0.45, 0);
    fg.addColorStop(0, '#171D1D'); fg.addColorStop(0.65, P.skinShade); fg.addColorStop(1, '#3A403E');
    ctx.fillStyle = fg; ctx.fill(face);
    ctx.save();
    ctx.clip(face);
    // 光带：从帽檐下的缝隙横过眼睛
    const bandY = -0.07 + 0.006 * Math.sin(t * 0.8);
    const bg = ctx.createLinearGradient(0, bandY - 0.11, 0, bandY + 0.09);
    bg.addColorStop(0, rgba(P.skin, 0)); bg.addColorStop(0.35, rgba(P.skin, 0.85 * lt)); bg.addColorStop(0.62, rgba(P.skin, 0.75 * lt)); bg.addColorStop(1, rgba(P.skin, 0));
    const bx = ctx.createLinearGradient(-0.6, 0, 0.45, 0);
    ctx.fillStyle = bg; ctx.fillRect(-0.7, bandY - 0.11, 1.2, 0.2);
    bx.addColorStop(0, rgba('#141A1B', 0.85)); bx.addColorStop(0.35, rgba('#141A1B', 0)); bx.addColorStop(1, rgba('#141A1B', 0));
    ctx.fillStyle = bx; ctx.fillRect(-0.7, bandY - 0.11, 1.2, 0.2);
    // 颧骨与鼻梁的柔光
    const cg = ctx.createRadialGradient(0.18, 0.08, 0, 0.18, 0.08, 0.14);
    cg.addColorStop(0, rgba(P.skin, 0.25 * lt)); cg.addColorStop(1, rgba(P.skin, 0));
    ctx.fillStyle = cg; ctx.fillRect(0.02, -0.06, 0.32, 0.3);
    // 眉
    // 下半张脸沉进阴影
    const dg = ctx.createLinearGradient(0, bandY + 0.05, 0, bandY + 0.4);
    dg.addColorStop(0, rgba('#0E1313', 0)); dg.addColorStop(1, rgba('#0E1313', 0.65));
    ctx.fillStyle = dg; ctx.fillRect(-0.8, bandY + 0.05, 1.4, 0.6);
    // 眉：内端（近鼻梁）粗、外端细，眯眼时压低
    const by0 = -0.14 + 0.014 * sq;
    ctx.fillStyle = '#0F1414';
    ctx.beginPath();
    ctx.moveTo(-0.03, by0 + 0.004); ctx.quadraticCurveTo(0.08, by0 - 0.03 + 0.012 * sq, 0.235, by0 - 0.012);
    ctx.lineTo(0.24, by0 + 0.012); ctx.quadraticCurveTo(0.1, by0 - 0.006 + 0.012 * sq, -0.03, by0 + 0.008);
    ctx.closePath(); ctx.fill();
    // 近眼
    const ex = 0.11, ey = bandY + 0.012, ew = 0.085, eh = 0.032 * (1 - 0.62 * sq);
    const eye = new Path2D();
    eye.moveTo(ex - ew, ey); eye.quadraticCurveTo(ex - ew * 0.2, ey - eh * 1.9, ex + ew, ey - eh * 0.2);
    eye.quadraticCurveTo(ex + ew * 0.1, ey + eh * 1.3, ex - ew, ey); eye.closePath();
    ctx.fillStyle = rgba('#A6A9A1', 0.95 * lt + 0.05); ctx.fill(eye);
    ctx.save(); ctx.clip(eye);
    const ix = ex + 0.025 + look * 0.03, iy = ey - eh * 0.25, ir = 0.033;
    ctx.fillStyle = '#2A2422'; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0C0A0A'; ctx.beginPath(); ctx.arc(ix, iy, ir * 0.45, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba('#000000', 0.45); ctx.fillRect(ex - ew, ey - eh * 2, ew * 2, eh * 0.9);
    ctx.fillStyle = rgba(P.glint, 0.95 * lt); ctx.beginPath(); ctx.arc(ix - ir * 0.35, iy - ir * 0.35, 0.007, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#0E1212'; ctx.lineWidth = 0.011;
    ctx.beginPath(); ctx.moveTo(ex - ew, ey); ctx.quadraticCurveTo(ex - ew * 0.2, ey - eh * 1.9, ex + ew, ey - eh * 0.2); ctx.stroke();
    ctx.lineWidth = 0.004; ctx.strokeStyle = rgba('#0E1212', 0.7);
    ctx.beginPath(); ctx.moveTo(ex - ew * 0.8, ey - eh * 1.6 - 0.012); ctx.quadraticCurveTo(ex, ey - eh * 2.3 - 0.016, ex + ew * 0.9, ey - eh * 0.9 - 0.01); ctx.stroke();
    ctx.lineWidth = 0.003; ctx.strokeStyle = rgba('#0E1212', 0.6);
    ctx.beginPath(); ctx.moveTo(ex - ew * 0.9, ey + 0.004); ctx.quadraticCurveTo(ex, ey + eh * 1.3 + 0.006, ex + ew * 0.8, ey + 0.002); ctx.stroke();
    // 远眼：在鼻梁后，透视压缩，只露出一点眼光
    const fx = 0.31, fy = ey - 0.002, fw = 0.025, fh = 0.022 * (1 - 0.6 * sq);
    ctx.fillStyle = rgba('#8F928A', 0.8 * lt);
    ctx.beginPath(); ctx.moveTo(fx - fw, fy); ctx.quadraticCurveTo(fx, fy - fh * 1.8, fx + fw, fy - fh * 0.3); ctx.quadraticCurveTo(fx, fy + fh, fx - fw, fy); ctx.fill();
    ctx.fillStyle = '#1D1918'; ctx.beginPath(); ctx.arc(fx + 0.004 + look * 0.008, fy - fh * 0.3, 0.012, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0E1212'; ctx.lineWidth = 0.008;
    ctx.beginPath(); ctx.moveTo(fx - fw, fy); ctx.quadraticCurveTo(fx, fy - fh * 1.8, fx + fw, fy - fh * 0.3); ctx.stroke();
    ctx.restore();
    // 轮廓光：鼻梁、唇、下颌
    ctx.strokeStyle = rgba(P.rim, 0.55); ctx.lineWidth = 0.004;
    ctx.beginPath(); ctx.moveTo(0.31, -0.16); ctx.quadraticCurveTo(0.34, -0.13, 0.33, -0.07); ctx.quadraticCurveTo(0.36, 0.02, 0.43, 0.13); ctx.stroke();
    ctx.strokeStyle = rgba(P.rim, 0.3);
    ctx.beginPath(); ctx.moveTo(0.36, 0.31); ctx.quadraticCurveTo(0.36, 0.4, 0.29, 0.45); ctx.stroke();
    // 朱红帽绳：自帽檐下沿脸侧垂到下颌
    const sw = Math.sin(t * 1.4) * 0.008;
    ctx.strokeStyle = P.red; ctx.lineWidth = 0.007;
    ctx.beginPath(); ctx.moveTo(-0.16, -0.27); ctx.quadraticCurveTo(-0.12 + sw, 0.1, 0.06 + sw, 0.5); ctx.stroke();
    ctx.strokeStyle = rgba('#000000', 0.35); ctx.lineWidth = 0.003;
    ctx.beginPath(); ctx.moveTo(-0.155, -0.27); ctx.quadraticCurveTo(-0.115 + sw, 0.1, 0.065 + sw, 0.5); ctx.stroke();
    // 发丝：从帽檐下垂过脸，随风摆；两三根被光带照亮
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const x0 = -0.3 + i * 0.04, sw2 = Math.sin(t * 1.9 + i * 0.9) * 0.02 + Math.sin(t * 0.7 + i) * 0.012, len = 0.3 + (i % 3) * 0.06;
      ctx.strokeStyle = i % 3 === 1 ? rgba('#9EA39B', 0.55) : '#0B0F0F';
      ctx.lineWidth = 0.0016 + 0.0012 * (i % 2);
      ctx.beginPath(); ctx.moveTo(x0, -0.26);
      ctx.bezierCurveTo(x0 + 0.07 + sw2 * 0.4, -0.18, x0 - 0.02 + sw2, -0.06, x0 + 0.05 + sw2 * 1.3, -0.26 + len);
      ctx.stroke();
    }
    // 斗笠：帽檐压在上方，竹篾纹理，檐边一道受光
    const brim = new Path2D();
    brim.moveTo(-0.75, -0.7); brim.lineTo(0.75, -0.7); brim.lineTo(0.75, -0.36);
    brim.quadraticCurveTo(0.1, -0.24, -0.75, -0.17); brim.closePath();
    ctx.fillStyle = '#192120'; ctx.fill(brim);
    ctx.save(); ctx.clip(brim);
    ctx.strokeStyle = rgba('#AEB6AF', 0.12); ctx.lineWidth = 0.003;
    for (let i = -30; i <= 30; i++) { ctx.beginPath(); ctx.moveTo(-0.05, -1.6); ctx.lineTo(-0.05 + i * 0.05, 0); ctx.stroke(); }
    ctx.strokeStyle = rgba('#000000', 0.25); ctx.lineWidth = 0.006;
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(-0.05, -1.6, 1.3 + k * 0.04, 1.32 + k * 0.04, 0, 0.9, 2.2); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = rgba('#C3C9BF', 0.7); ctx.lineWidth = 0.006;
    ctx.beginPath(); ctx.moveTo(0.75, -0.36); ctx.quadraticCurveTo(0.1, -0.24, -0.75, -0.17); ctx.stroke();
    // 帽檐投在额头上的影
    ctx.save(); ctx.clip(face);
    const sg = ctx.createLinearGradient(0, -0.3, 0, -0.16);
    sg.addColorStop(0, rgba('#0B0F0F', 0.8)); sg.addColorStop(1, rgba('#0B0F0F', 0));
    ctx.fillStyle = sg; ctx.fillRect(-0.7, -0.32, 1.2, 0.18);
    ctx.restore();
    ctx.restore();
  };

  /**
   * 剑柄上的手（特写）：深色衣料前，剑鞘斜挂，剑格与缠绳剑柄，手握紧、拇指推剑出鞘一寸，刃上一点寒光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number,w:number,h:number}} rc 画格
   * @param {{t:number, grip?:number, push?:number, glint?:number, mirror?:boolean}} o grip 握紧 0..1；push 出鞘 0..1；glint 寒光沿刃走过的位置 0..1
   */
  X.hilt = function (ctx, rc, o) {
    const L = rc.h, t = o.t, grip = wk.clamp(o.grip ?? 0), push = wk.clamp(o.push ?? 0);
    ctx.save();
    ctx.drawImage(bokeh(rc, 'hilt-robe', ['#3B4645', '#1C2423']), rc.x, rc.y);
    ctx.translate(rc.x + rc.w / 2, rc.y + rc.h / 2);
    if (o.mirror) ctx.scale(-1, 1);
    ctx.scale(L, L);
    ctx.translate(-0.05, 0.02); ctx.scale(1.35, 1.35); ctx.translate(0.1, 0.04);
    // 衣料褶皱：几道斜向柔光
    const r = wk.rng(61);
    for (let i = 0; i < 6; i++) {
      const x = r.range(-0.6, 0.6), g = ctx.createLinearGradient(x - 0.05, 0, x + 0.05, 0);
      g.addColorStop(0, rgba('#5D6A68', 0)); g.addColorStop(0.5, rgba('#5D6A68', r.range(0.15, 0.3))); g.addColorStop(1, rgba('#5D6A68', 0));
      ctx.save(); ctx.rotate(0.35); ctx.fillStyle = g; ctx.fillRect(x - 0.05, -0.9, 0.1, 1.8); ctx.restore();
    }
    // 腰带
    const bgr = ctx.createLinearGradient(0, -0.05, 0, 0.12);
    bgr.addColorStop(0, rgba('#6E7A77', 0.35)); bgr.addColorStop(0.08, '#1E2625'); bgr.addColorStop(0.9, '#161D1C'); bgr.addColorStop(1, rgba('#000000', 0.5));
    ctx.save(); ctx.rotate(-0.06); ctx.fillStyle = bgr; ctx.fillRect(-0.8, -0.05, 1.6, 0.17);
    ctx.strokeStyle = rgba('#5D6967', 0.18); ctx.lineWidth = 0.003;
    for (let k = 0; k < 40; k++) { ctx.beginPath(); ctx.moveTo(-0.8 + k * 0.04, -0.04); ctx.lineTo(-0.78 + k * 0.04, 0.11); ctx.stroke(); }
    ctx.restore();
    // 剑轴：剑尖朝右下（鞘），剑柄朝左上
    const ax = norm(0.88, 0.47), an = [-ax[1], ax[0]], ang = Math.atan2(ax[1], ax[0]);
    const mouth = [0.02, 0.02], off = -push * 0.075;
    const at = (d, n = 0) => [mouth[0] + ax[0] * d + an[0] * n, mouth[1] + ax[1] * d + an[1] * n];
    ctx.save();
    ctx.translate(mouth[0], mouth[1]); ctx.rotate(ang);
    // 剑鞘：黑漆、鞘口铜箍、一道长高光
    ctx.fillStyle = '#121717'; ctx.beginPath(); ctx.roundRect(0, -0.032, 1.0, 0.064, 0.02); ctx.fill();
    const hg = ctx.createLinearGradient(0, -0.032, 0, 0.032);
    hg.addColorStop(0, rgba('#9AA59F', 0.35)); hg.addColorStop(0.3, rgba('#9AA59F', 0.05)); hg.addColorStop(1, rgba('#000000', 0.2));
    ctx.fillStyle = hg; ctx.fillRect(0, -0.032, 1.0, 0.064);
    ctx.fillStyle = '#6B7571'; ctx.fillRect(0, -0.036, 0.05, 0.072);
    ctx.fillStyle = rgba('#C9CFC8', 0.5); ctx.fillRect(0.004, -0.034, 0.042, 0.008);
    // 出鞘的一寸剑身
    if (push > 0) {
      const bl = -off;
      const bg = ctx.createLinearGradient(0, -0.024, 0, 0.024);
      bg.addColorStop(0, P.glint); bg.addColorStop(0.45, P.steel); bg.addColorStop(1, '#6E7874');
      ctx.fillStyle = bg; ctx.fillRect(-bl, -0.022, bl, 0.044);
      ctx.fillStyle = rgba('#5F6965', 0.6); ctx.fillRect(-bl, -0.002, bl, 0.004);
      const gk = o.glint ?? -1;
      if (gk > 0 && gk < 1) {
        const gx = -bl * (1 - gk), rg = 0.06 * Math.sin(gk * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        const rad = ctx.createRadialGradient(gx, -0.012, 0, gx, -0.012, rg + 0.001);
        rad.addColorStop(0, rgba(P.glint, 0.9)); rad.addColorStop(1, rgba(P.glint, 0));
        ctx.fillStyle = rad; ctx.fillRect(gx - rg, -0.012 - rg, rg * 2, rg * 2);
        ctx.strokeStyle = rgba(P.glint, 0.75); ctx.lineWidth = 0.0025;
        ctx.beginPath(); ctx.moveTo(gx - rg * 1.6, -0.012); ctx.lineTo(gx + rg * 1.6, -0.012); ctx.moveTo(gx, -0.012 - rg); ctx.lineTo(gx, -0.012 + rg); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    // 剑格（随推出的距离后移）、缠绳剑柄、剑首、剑穗
    ctx.translate(off, 0);
    ctx.fillStyle = '#56605C';
    ctx.beginPath(); ctx.moveTo(-0.012, -0.075); ctx.quadraticCurveTo(-0.04, 0, -0.012, 0.075); ctx.lineTo(0.004, 0.06); ctx.quadraticCurveTo(-0.01, 0, 0.004, -0.06); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba('#C8CEC7', 0.55);
    ctx.beginPath(); ctx.moveTo(-0.014, -0.073); ctx.quadraticCurveTo(-0.034, -0.03, -0.03, -0.01); ctx.lineTo(-0.024, -0.012); ctx.quadraticCurveTo(-0.026, -0.04, -0.01, -0.064); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1A201F'; ctx.beginPath(); ctx.roundRect(-0.36, -0.026, 0.34, 0.052, 0.01); ctx.fill();
    ctx.strokeStyle = rgba('#5A6461', 0.6); ctx.lineWidth = 0.004;
    for (let k = 0; k < 12; k++) { const x = -0.35 + k * 0.028; ctx.beginPath(); ctx.moveTo(x, -0.026); ctx.lineTo(x + 0.02, 0.026); ctx.moveTo(x + 0.02, -0.026); ctx.lineTo(x, 0.026); ctx.stroke(); }
    ctx.fillStyle = '#5F6965'; ctx.beginPath(); ctx.ellipse(-0.375, 0, 0.026, 0.036, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba('#C8CEC7', 0.45); ctx.beginPath(); ctx.ellipse(-0.38, -0.012, 0.012, 0.01, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // 剑穗：从剑首垂下，随风轻摆
    const pm = at(-0.375 + off);
    const sw = Math.sin(t * 1.6) * 0.03 + Math.sin(t * 3.1) * 0.01;
    ctx.strokeStyle = '#2E3837'; ctx.lineWidth = 0.006;
    ctx.beginPath(); ctx.moveTo(pm[0], pm[1]); ctx.quadraticCurveTo(pm[0] - 0.02 + sw * 0.4, pm[1] + 0.12, pm[0] - 0.03 + sw, pm[1] + 0.22); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = rgba(i % 2 ? '#3D4847' : '#26302F', 0.9); ctx.lineWidth = 0.004;
      const bx = pm[0] - 0.03 + sw, by = pm[1] + 0.22;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + (i - 4) * 0.006 + sw * 0.3, by + 0.08, bx + (i - 4) * 0.01 + sw * 0.8, by + 0.17 + (i % 3) * 0.01); ctx.stroke();
    }
    // 手：拳握剑柄（四指包住柄，指尖勾到柄下），手背与手腕斜向右上入袖，拇指沿柄压住剑格
    const gc = at(-0.17 + off);
    ctx.save();
    ctx.translate(gc[0], gc[1]); ctx.rotate(ang);
    const tight = grip * 0.01;
    // 袖：从手腕向右上方出画，几道褶
    const sl = new Path2D();
    sl.moveTo(-0.09, -0.19); sl.lineTo(0.13, -0.2); sl.lineTo(0.42, -0.95); sl.lineTo(-0.05, -0.95); sl.closePath();
    const sg = ctx.createLinearGradient(-0.1, 0, 0.3, 0);
    sg.addColorStop(0, '#36403F'); sg.addColorStop(0.4, '#222B2A'); sg.addColorStop(1, '#151B1B');
    ctx.fillStyle = sg; ctx.fill(sl);
    ctx.save(); ctx.clip(sl);
    ctx.strokeStyle = rgba('#0E1313', 0.7); ctx.lineWidth = 0.008;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-0.04 + k * 0.05, -0.24); ctx.quadraticCurveTo(0.02 + k * 0.07, -0.5, 0.0 + k * 0.1, -0.95); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = rgba(P.rim, 0.45); ctx.lineWidth = 0.004;
    ctx.beginPath(); ctx.moveTo(-0.05, -0.95); ctx.lineTo(-0.09, -0.19); ctx.lineTo(0.13, -0.2); ctx.stroke();
    // 手背
    const hb = new Path2D();
    hb.moveTo(-0.125, -0.055); hb.quadraticCurveTo(-0.11, -0.15, -0.075, -0.2); hb.lineTo(0.1, -0.205); hb.quadraticCurveTo(0.125, -0.13, 0.12, -0.055); hb.closePath();
    const hgr = ctx.createLinearGradient(0, -0.2, 0, -0.05);
    hgr.addColorStop(0, '#3E4442'); hgr.addColorStop(1, '#262C2B');
    ctx.fillStyle = hgr; ctx.fill(hb);
    ctx.strokeStyle = rgba(P.skin, 0.1 + 0.35 * grip); ctx.lineWidth = 0.0035;
    for (let k = 0; k < 4; k++) { const x = -0.095 + k * 0.062; ctx.beginPath(); ctx.moveTo(x, -0.08); ctx.quadraticCurveTo(x + 0.005, -0.14, x * 0.6 + 0.01, -0.2); ctx.stroke(); }
    // 拳底：四指之间的暗缝
    ctx.fillStyle = '#121717';
    ctx.beginPath(); ctx.roundRect(-0.135, -0.085, 0.265, 0.165, 0.04); ctx.fill();
    // 四指：从剑格一侧排起，握紧时并拢、指节更亮
    const fw = 0.06 - tight * 0.5;
    for (let k = 0; k < 4; k++) {
      const fx = 0.1 - fw / 2 - k * (fw + 0.004);
      const fg = ctx.createLinearGradient(0, -0.08, 0, 0.08);
      fg.addColorStop(0, '#4A504D'); fg.addColorStop(0.35, '#323836'); fg.addColorStop(1, '#1B2120');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.roundRect(fx - fw / 2 + 0.002, -0.08 + k * 0.004, fw - 0.004, 0.15 - k * 0.008 + 0.006 * grip, [0.022, 0.022, 0.03, 0.03]); ctx.fill();
      ctx.strokeStyle = rgba('#0D1111', 0.8); ctx.lineWidth = 0.003;
      ctx.beginPath(); ctx.moveTo(fx - fw / 2 + 0.006, 0.012); ctx.quadraticCurveTo(fx, 0.02, fx + fw / 2 - 0.006, 0.012); ctx.stroke();
      ctx.fillStyle = rgba(P.skin, 0.22 + 0.4 * grip);
      ctx.beginPath(); ctx.ellipse(fx, -0.07 + k * 0.004, fw * 0.32, 0.009, 0, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = rgba(P.rim, 0.3 + 0.35 * grip); ctx.lineWidth = 0.004;
    ctx.beginPath(); ctx.moveTo(-0.125, -0.06); ctx.quadraticCurveTo(-0.11, -0.15, -0.075, -0.2); ctx.stroke();
    // 拇指：沿柄伸向剑格，推剑时顶出去
    const th = 0.158;
    ctx.fillStyle = '#353B39';
    ctx.beginPath(); ctx.moveTo(0.06, -0.1); ctx.quadraticCurveTo(0.12, -0.085, th, -0.05); ctx.quadraticCurveTo(th + 0.012, -0.03, th - 0.004, -0.022); ctx.quadraticCurveTo(0.11, -0.03, 0.07, -0.05); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.rim, 0.4 + 0.35 * grip); ctx.lineWidth = 0.0035;
    ctx.beginPath(); ctx.moveTo(0.06, -0.1); ctx.quadraticCurveTo(0.12, -0.085, th, -0.05); ctx.stroke();
    ctx.fillStyle = rgba('#8E938B', 0.5); ctx.beginPath(); ctx.ellipse(th - 0.008, -0.04, 0.009, 0.006, 0.6, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  };

  // ───────────────────────── 断竹、片名、转场与后期 ─────────────────────────

  /**
   * 被剑气斩断的竹子：先出现一道细亮的斜切口，上半截沿切口滑下，再缓缓倾倒。k 0..1 为断开进度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y0:number, y1:number, w:number, cut:number, k:number, dir?:number, slope?:number, seed?:number, u:number, col?:string, hi?:string, shade?:string, leafCol?:string}} o
   *   cut 切口高度（y）；dir 倾倒方向 ±1；slope 切口斜率
   */
  X.cutStalk = function (ctx, o) {
    const k = wk.clamp(o.k), dir = o.dir ?? 1, sl = o.slope ?? 0.5, w = o.w, u = o.u;
    const st = { x: o.x, y0: o.y0, y1: o.y1, w, col: o.col || P.bamboo, hi: o.hi || P.bambooHi, shade: o.shade || '#3A4744', seg: w * 8, leaves: 0.6, leafCol: o.leafCol || P.leaf, seed: o.seed ?? 3, u };
    const half = (side) => { ctx.beginPath(); const big = 4000 * u; ctx.moveTo(o.x - big, o.cut + sl * -big * dir); ctx.lineTo(o.x + big, o.cut + sl * big * dir); ctx.lineTo(o.x + big, o.cut + sl * big * dir + side * big); ctx.lineTo(o.x - big, o.cut - sl * big * dir + side * big); ctx.closePath(); ctx.clip(); };
    ctx.save(); half(1); X.stalk(ctx, st); ctx.restore();
    const slide = wk.seg(k, 0, 0.45, 'sineIn') * w * 1.3, fall = Math.pow(wk.seg(k, 0.3, 1), 1.8);
    const pv = [o.x + slide * dir, o.cut + slide * sl * dir + fall * w * 3];
    ctx.save();
    ctx.translate(pv[0], pv[1]); ctx.rotate(fall * 0.42 * dir); ctx.translate(-o.x, -o.cut);
    half(-1); X.stalk(ctx, st);
    ctx.restore();
    if (k > 0 && k < 0.35) {
      const a = Math.sin((k / 0.35) * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(P.glint, 0.8 * a); ctx.lineWidth = 1.6 * u;
      ctx.beginPath(); ctx.moveTo(o.x - w, o.cut - sl * w * dir); ctx.lineTo(o.x + w, o.cut + sl * w * dir); ctx.stroke();
      ctx.restore();
    }
  };

  /**
   * 片名：大号行草，自上而下「写」出（渐显遮罩），旁边一枚朱红小印；out 为淡出进度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, k:number, out?:number, seal?:string, color?:string}} o
   */
  X.title = function (ctx, s, text, o) {
    const k = wk.clamp(o.k), out = wk.clamp(o.out ?? 0);
    if (k <= 0 || out >= 1) return;
    const u = s.u, size = o.size;
    const chars = [...text], step = size * 1.02, h = step * chars.length;
    const lw = Math.ceil(size * 1.6), lh = Math.ceil(h + size * 0.6);
    const l = C.offscreen(lw, lh);
    l.ctx.font = wk.font('Zhi Mang Xing', Math.round(size));
    l.ctx.textAlign = 'center'; l.ctx.textBaseline = 'top';
    l.ctx.fillStyle = o.color || P.ink;
    chars.forEach((ch, i) => l.ctx.fillText(ch, lw / 2, size * 0.2 + i * step));
    l.ctx.globalCompositeOperation = 'destination-in';
    const edge = k * (lh + size) - size * 0.5;
    const gr = l.ctx.createLinearGradient(0, edge - size * 0.5, 0, edge + size * 0.5);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    l.ctx.fillStyle = gr; l.ctx.fillRect(0, 0, lw, lh);
    ctx.save();
    ctx.globalAlpha = 0.92 * (1 - out);
    ctx.drawImage(l.canvas, o.x - lw / 2, o.y - size * 0.2);
    if (o.seal) C.seal(ctx, { x: o.x + size * 0.62, y: o.y + h - size * 0.1, size: size * 0.32, text: o.seal, color: P.red, progress: wk.seg(k, 0.75, 1), seed: 4, rotate: -0.03 });
    ctx.restore();
    void u;
  };

  /**
   * 叠化：把下一场景画进新建离屏层，按不透明度叠回（不产生硬切）。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number}} s @param {number} k @param {(c:CanvasRenderingContext2D)=>void} draw
   */
  X.dissolve = function (ctx, s, k, draw) {
    if (k <= 0) return;
    if (k >= 1) { draw(ctx); return; }
    const l = C.offscreen(s.W, s.H);
    l.ctx.fillStyle = '#000';
    l.ctx.fillRect(0, 0, s.W, s.H);
    draw(l.ctx);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = k;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /**
   * 武侠后期：压低饱和、略提对比、轻胶片颗粒、暗角、2.39 遮幅（竖版上下各 8%）。每帧最后调用。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number,frame:number,orientation?:string}} s
   * @param {{saturate?:number, grain?:number, vignette?:number}} [o]
   */
  X.finish = function (ctx, s, o = {}) {
    wk.post.tone(ctx, s, { mode: 'none', saturate: o.saturate ?? 0.86, contrast: 1.07 });
    wk.post.grain(ctx, s, { amount: o.grain ?? 0.14, size: 1.7 });
    wk.post.vignette(ctx, s, { amount: o.vignette ?? 0.45, inner: 0.34 });
    if (s.orientation !== 'portrait') { wk.post.matte(ctx, s, { ratio: 2.39 }); return; }
    const [y0] = X.band(s);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, s.W, y0);
    ctx.fillRect(0, s.H - y0, s.W, y0);
    ctx.restore();
  };
})();
