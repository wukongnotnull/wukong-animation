/* 彩色玻璃窗 · 风格积木 —— 挂在 wk.stained 下。依赖 wk.c2d（离屏层、缓存）。
 * 铅条镶嵌的彩色玻璃：粗而略不匀的深灰铅条把画面分成一块块透光的饱和色玻璃（宝石红、钴蓝、翠绿、琥珀），
 * 块内中心亮、边缘暗，有斑驳的厚薄、顺纹与细气泡；外面是石材的窗框与窗棂；光从背后透进来。
 * 动画：铅条线稿先描出 → 玻璃从中心向外一块块点亮 → 光带扫过 → 地面上的彩色光斑随太阳挪动。
 * 用法（长度都是窗的局部坐标：窗心为原点，玻璃半径 400；示范片在 1920×1080 的设计坐标里画）：
 *   const G = wk.stained, m = G.rose({ seed: 7 });
 *   G.room(ctx, s, { ambient: 0.3 });
 *   G.window(ctx, s, m, { x: 960, y: 430, lead: 1, lit: k, sun: 1, az: -2.3, glow: 0.3 });
 *   G.cast(ctx, s, m, { x: 960, y: 1180, w: 760, h: 230, alpha: 0.6 });
 * 画面只由参数决定：没有逐帧累积，随机只来自种子。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const G = (wk.stained = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  G.palette = {
    night: '#0B0C10', lead: '#1C1D21', leadHi: '#5A5E68', line: '#9AAAC8', stone: '#857C6C', mortar: '#3E3934', floor: '#6E6354',
    ruby: '#B3122E', rose: '#DC4E64', cobalt: '#1B47B0', sky: '#4F86D0', emerald: '#14804A', amber: '#E8921A', gold: '#F5C64F', pale: '#EEE3BA', violet: '#5A2A86',
    dawn: '#2C3C66', sun: '#FFE7B0',
  };
  const K = G.palette;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const RGB = {};
  for (const k in K) RGB[k] = hex(K[k]);
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const css = (c, a) => (a == null ? `rgb(${cl(c[0])},${cl(c[1])},${cl(c[2])})` : `rgba(${cl(c[0])},${cl(c[1])},${cl(c[2])},${a.toFixed(3)})`);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const WHITE = [255, 250, 236];
  G.rgb = (name) => RGB[name].slice();
  G.css = css;

  // 离屏缓冲：每帧整张重画，只复用画布对象（不跨帧保留画面）
  const bufs = new Map();
  function buf(name, w, h) {
    const key = `${name}:${w}x${h}`;
    if (!bufs.has(key)) bufs.set(key, C.offscreen(w, h));
    const b = bufs.get(key), g = b.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.filter = 'none';
    g.setLineDash([]);
    g.clearRect(0, 0, w, h);
    return b;
  }

  // —— 几何 ——
  const P = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  function arc(r, a0, a1, n) {
    n = n || Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / 9));
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(P(r, a0 + ((a1 - a0) * i) / n));
    return pts;
  }
  /** 叶 / 花瓣：沿 p0→p1，两头尖、中间宽 w 的透镜形 */
  function lens(p0, p1, w, n = 12, bulge = 0.8) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, out = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, ww = w * Math.pow(Math.sin(Math.PI * u), bulge) * (1 - 0.2 * u);
      out.push([p0[0] + dx * u + nx * ww, p0[1] + dy * u + ny * ww]);
    }
    for (let i = n - 1; i >= 1; i--) {
      const u = i / n, ww = w * Math.pow(Math.sin(Math.PI * u), bulge) * (1 - 0.2 * u);
      out.push([p0[0] + dx * u - nx * ww, p0[1] + dy * u - ny * ww]);
    }
    return out;
  }
  function pathOf(pts, closed = true) {
    const p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    if (closed) p.closePath();
    return p;
  }
  function inside(pts, x, y) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  /**
   * 圆花窗的模型（只依赖种子，按种子缓存）：中心太阳与十二道光芒、八瓣花与小叶、十六格的飞鸟与枝叶、二十四个圆片。
   * 局部坐标：窗心为原点，玻璃半径 400，石框到 452。
   * @param {{seed?:number}} [o]
   * @returns {{pieces:object[], veins:object[], joints:number[][], stones:object[]}}
   *   pieces[i]：{ path, pts, base, cx, cy, ang, rad, area, len, order, lw, bub, seed }，order 0..1 为离窗心的远近（点亮、描线的先后）
   */
  const models = new Map();
  G.rose = function (o = {}) {
    const seed = o.seed ?? 7, key = `rose:${seed}`;
    if (models.has(key)) return models.get(key);
    const r = wk.rng(seed);
    const pieces = [], veins = [], stones = [];
    const ALT = { cobalt: 'sky', ruby: 'violet', amber: 'gold', gold: 'amber', emerald: 'sky', pale: 'gold', rose: 'ruby', sky: 'cobalt', violet: 'ruby' };
    const add = (pts, col, opt = {}) => {
      const n = pts.length;
      let A = 0, cx = 0, cy = 0, len = 0;
      for (let i = 0; i < n; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], c = x0 * y1 - x1 * y0;
        A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; len += Math.hypot(x1 - x0, y1 - y0);
      }
      A /= 2; cx /= 6 * A; cy /= 6 * A;
      const area = Math.abs(A);
      // 每块玻璃都略有不同：明暗 ±、向相邻色偏一点
      const base = mul(mix(RGB[col], RGB[ALT[col] || col], r() * (opt.vary ?? 0.28)), 0.86 + r() * 0.24);
      // 气泡：在块内随机撒，大小 0.8–3.4
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
      const nb = Math.max(1, Math.min(24, Math.round(area / 700))), bub = [];
      for (let tries = 0; bub.length < nb && tries < nb * 12; tries++) {
        const x = bx0 + r() * (bx1 - bx0), y = by0 + r() * (by1 - by0);
        if (inside(pts, x, y)) bub.push([x, y, 0.7 + Math.pow(r(), 2.6) * 3.6]);
      }
      const rad = Math.hypot(cx, cy);
      pieces.push({ pts, path: pathOf(pts), base, cx, cy, ang: Math.atan2(cy, cx), rad, area, len, bub, order: Math.max(0, Math.min(1, rad / 400 + (r() - 0.5) * 0.08)), lw: 5.8 + r() * 2.6, seed: Math.floor(r() * 1e6), bbox: [bx0, by0, bx1, by1] });
    };
    const vein = (pts, w = 4.2) => veins.push({ pts, path: pathOf(pts, false), lw: w, order: Math.min(1, Math.hypot(...pts[0]) / 400) });

    // 1 太阳与光芒（r ≤ 130）
    add(arc(58, 0, TAU, 40).slice(0, -1), 'amber', { vary: 0.15 });
    const hw = 0.17;
    for (let j = 0; j < 12; j++) {
      const a = -Math.PI / 2 + (j * TAU) / 12, a2 = a + TAU / 12;
      add([P(130, a), ...arc(58, a + hw, a - hw, 4)], j % 2 ? 'gold' : 'amber');
      add([...arc(58, a + hw, a2 - hw, 5), ...arc(130, a2, a, 8)], 'cobalt');
    }
    // 2 八瓣花（130–238）：底玻璃每区三块，花瓣、内瓣，花瓣之间一片小叶
    for (let k = 0; k < 8; k++) {
      const am = -Math.PI / 2 + (k * TAU) / 8, a0 = am - TAU / 16, a1 = am + TAU / 16, rs = 180 + (r() - 0.5) * 18;
      add([...arc(130, a0, a1), ...arc(rs, a1, a0)], 'cobalt');
      add([...arc(rs, a0, am), ...arc(238, am, a0)], 'cobalt');
      add([...arc(rs, am, a1), ...arc(238, a1, am)], 'cobalt');
    }
    for (let k = 0; k < 8; k++) {
      const am = -Math.PI / 2 + (k * TAU) / 8, a0 = am - TAU / 16;
      add(lens(P(134, am), P(234, am), 44, 14, 0.7), 'ruby');
      add(lens(P(150, am), P(206, am), 17, 10, 0.8), 'rose');
      const leaf = lens(P(194, a0), P(236, a0), 12, 10, 0.9);
      add(leaf, 'emerald');
      vein([P(198, a0), P(230, a0)], 3);
    }
    stones.push({ kind: 'ring', r: 241, w: 10 });
    // 3 十六格（246–340）：单数格钴蓝底上一只飞鸟，双数格宝石红底上一枝两叶一果
    const BIRD = [[0.55, -0.02], [0.42, -0.11], [0.27, -0.12], [0.12, -0.09], [-0.12, -0.54], [-0.25, -0.5], [-0.2, -0.11], [-0.5, -0.15], [-0.68, -0.28], [-0.62, 0.0], [-0.42, 0.07], [-0.1, 0.15], [0.2, 0.13], [0.42, 0.06]];
    const WING = [[0.12, -0.09], [-0.12, -0.54], [-0.25, -0.5], [-0.2, -0.11]];
    for (let k = 0; k < 16; k++) {
      const a0 = -Math.PI / 2 + (k * TAU) / 16, a1 = a0 + TAU / 16, am = (a0 + a1) / 2, rs = 286 + (r() - 0.5) * 12, aj = am + (r() - 0.5) * 0.06;
      const bg = k % 2 ? 'ruby' : 'cobalt';
      add([...arc(246, a0, a1), ...arc(rs, a1, a0)], bg);
      add([...arc(rs, a0, aj), ...arc(340, aj, a0)], bg);
      add([...arc(rs, aj, a1), ...arc(340, a1, aj)], bg);
      stones.push({ kind: 'bar', a: a0, r0: 238, r1: 348, w: 9 });
      const T = [-Math.sin(am), Math.cos(am)], U = [Math.cos(am), Math.sin(am)];
      if (k % 2 === 0) {
        const O = P(292, am), sc = 72, at = ([bx, by]) => [O[0] + T[0] * bx * sc - U[0] * by * sc, O[1] + T[1] * bx * sc - U[1] * by * sc];
        add(BIRD.map(at), 'pale', { vary: 0.2 });
        add(WING.map(at), 'gold', { vary: 0.2 });
        vein([at([0.38, -0.04]), at([0.44, -0.02])], 3.2);
      } else {
        const stem = [];
        for (let i = 0; i <= 8; i++) { const rr = 252 + (i / 8) * 74, off = Math.sin((i / 8) * Math.PI) * 6; stem.push([P(rr, am)[0] + T[0] * off, P(rr, am)[1] + T[1] * off]); }
        const b1 = P(274, am), b2 = P(302, am);
        add(lens(b1, [b1[0] - T[0] * 40 + U[0] * 20, b1[1] - T[1] * 40 + U[1] * 20], 12, 10, 0.8), 'emerald');
        add(lens(b2, [b2[0] + T[0] * 38 + U[0] * 16, b2[1] + T[1] * 38 + U[1] * 16], 11, 10, 0.8), 'emerald');
        const c = P(328, am);
        add(arc(10, 0, TAU, 16).slice(0, -1).map(([x, y]) => [x + c[0], y + c[1]]), 'amber');
        vein(stem, 4);
      }
    }
    stones.push({ kind: 'ring', r: 345, w: 10 });
    // 4 二十四个圆片（350–400）
    const RC = ['amber', 'emerald', 'pale'];
    for (let k = 0; k < 24; k++) {
      const a0 = -Math.PI / 2 + (k * TAU) / 24, a1 = a0 + TAU / 24, am = (a0 + a1) / 2;
      add([...arc(350, a0, a1), ...arc(400, a1, a0)], k % 2 ? 'ruby' : 'violet');
      const c = P(375, am);
      add(arc(15, 0, TAU, 18).slice(0, -1).map(([x, y]) => [x + c[0], y + c[1]]), RC[k % 3], { vary: 0.2 });
    }
    // 焊点：铅条拐角（转角大于约 30°）的地方，按位置去重
    const seen = new Set(), joints = [];
    for (const p of pieces) {
      const n = p.pts.length;
      if (n > 30) continue;
      for (let i = 0; i < n; i++) {
        const a = p.pts[(i + n - 1) % n], b = p.pts[i], c = p.pts[(i + 1) % n];
        const d1 = Math.atan2(b[1] - a[1], b[0] - a[0]), d2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
        let d = Math.abs(d2 - d1); if (d > Math.PI) d = TAU - d;
        if (d < 0.5) continue;
        const kk = `${Math.round(b[0] / 5)},${Math.round(b[1] / 5)}`;
        if (seen.has(kk)) continue;
        seen.add(kk);
        joints.push([b[0], b[1], Math.min(1, Math.hypot(b[0], b[1]) / 400)]);
      }
    }
    const m = { pieces, veins, joints, stones };
    models.set(key, m);
    return m;
  };

  // —— 纹理（缓存） ——
  /** 玻璃的厚薄斑驳与顺纹：灰度，乘到玻璃上。覆盖局部 [-400, 400]²。 */
  function mottle() {
    return C.cached('stained-mottle', 640, 640, (g, w, h) => {
      const n = wk.noise(41), q = wk.noise(42), img = g.createImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const a = n.fbm2(x * 0.012, y * 0.012, 3);
        const warp = n.n2(x * 0.008, y * 0.008) * 2.2;
        const cord = q.n2(x * 0.006, y * 0.05 + warp);
        const v = Math.max(0.45, Math.min(1, 0.8 + 0.2 * a + 0.12 * cord - 0.08 * Math.abs(q.n2(x * 0.06, y * 0.06))));
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = Math.round(v * 255);
        d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }
  /** 石头的颗粒：灰度，乘到石框上。覆盖局部 [-460, 460]²。 */
  function stoneGrain() {
    return C.cached('stained-stone', 460, 460, (g, w, h) => {
      const n = wk.noise(51), r = wk.rng(52), img = g.createImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = Math.max(0.45, Math.min(1, 0.82 + 0.13 * n.fbm2(x * 0.03, y * 0.03, 3) + (r() - 0.5) * 0.14));
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = Math.round(v * 255);
        d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }

  /**
   * 一块玻璃此刻的亮度。
   * lit 0..1 为「点亮」进度（按 order 由内向外）；sun 为日光强度；az 为日光方向（弧度，亮的一侧）；
   * sweep 给数值时是光带中心在 az 方向上的位置（局部坐标 / 400，-1..1），sweepW 为光带半宽。
   */
  function lightOf(p, o) {
    const lit = o.lit ?? 1;
    const k = lit >= 1 ? 1 : wk.ease.cubicOut(wk.seg(lit, p.order * 0.72, p.order * 0.72 + 0.28));
    if (k <= 0) return 0;
    const sun = o.sun ?? 1, az = o.az ?? -2.3;
    let L = k * sun * (0.76 + 0.24 * Math.cos(p.ang - az) * Math.min(1, p.rad / 160));
    if (lit < 1) L += 0.32 * Math.sin(Math.PI * k) * sun; // 亮起的那一下略过一点
    if (o.sweep != null) {
      const proj = (p.cx * Math.cos(az) + p.cy * Math.sin(az)) / 400, w = o.sweepW ?? 0.26;
      L += k * sun * 0.5 * Math.exp(-(((proj - o.sweep) / w) ** 2));
    }
    return L;
  }
  G.lightOf = lightOf;

  function glassColors(p, L, dawn) {
    const Lc = Math.min(L, 1.25), tint = mul(RGB.dawn, dawn);
    const c0 = plus(plus(mul(p.base, 0.05 + 0.95 * Lc), mul(WHITE, 0.34 * Math.max(0, L - 0.55))), tint);
    const c1 = plus(mul(p.base, 0.03 + 0.52 * Lc), mul(tint, 0.6));
    return [c0, c1];
  }

  /** 把玻璃画到 g 上（局部坐标已设好）。flat 为 true 时不做渐变与纹理（投影用）。 */
  function paintGlass(g, m, o, flat) {
    const dawn = o.dawn ?? 0, az = o.az ?? -2.3;
    const lx = -Math.cos(az), ly = -Math.sin(az);
    const Ls = m.pieces.map((p) => lightOf(p, o));
    m.pieces.forEach((p, i) => {
      const L = Ls[i], [c0, c1] = glassColors(p, L, dawn);
      if (flat) { g.fillStyle = css(mix(c1, c0, 0.6)); g.fill(p.path); return; }
      const R = Math.sqrt(p.area) * 0.78 + 6;
      const gr = g.createRadialGradient(p.cx - lx * R * 0.25, p.cy - ly * R * 0.25, 0, p.cx, p.cy, R);
      gr.addColorStop(0, css(c0));
      gr.addColorStop(0.55, css(mix(c0, c1, 0.45)));
      gr.addColorStop(1, css(c1));
      g.fillStyle = gr;
      g.fill(p.path);
    });
    return Ls;
  }

  /**
   * 圆花窗：玻璃（透光、斑驳、气泡）→ 铅条 → 石窗棂与石框 → 光晕。在调用方坐标里画（设计坐标）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {object} m G.rose() 的模型
   * @param {object} [o]
   * @param {number} [o.x=960] @param {number} [o.y=430] 窗心 @param {number} [o.R=400] 玻璃半径
   * @param {number} [o.lead=1] 铅条描出进度（由内向外）
   * @param {number} [o.trace=0] 铅条脊上的冷光线（暗中「线稿」）强度 0..1
   * @param {number} [o.lit=1] 玻璃点亮进度（由内向外一块块）
   * @param {number} [o.sun=1] 日光强度 @param {number} [o.az=-2.3] 日光方向（亮的一侧）
   * @param {number} [o.sweep] 光带位置（-1..1）@param {number} [o.sweepW=0.26] 光带半宽
   * @param {number} [o.dawn=0] 黎明前的冷光（暗中玻璃泛出的深蓝）0..1
   * @param {number} [o.ambient=0.3] 室内照度（石头的亮度）
   * @param {number} [o.glow=0] 光晕强度 @param {number} [o.glowR=26] 光晕半径（1080p 像素）
   * @param {boolean} [o.detail=false] 特写：块内画顺纹细线、气泡放大可见
   */
  G.window = function (ctx, s, m, o = {}) {
    const x = o.x ?? 960, y = o.y ?? 430, sc = (o.R ?? 400) / 400, az = o.az ?? -2.3;
    const M = ctx.getTransform();
    const { canvas: Lc, ctx: g } = buf('glass', s.W, s.H);
    g.setTransform(M);
    g.translate(x, y);
    g.scale(sc, sc);
    // 先铺一层铅色的底：块与块之间、石棂下面的缝不能透空
    g.fillStyle = K.lead;
    g.beginPath(); g.arc(0, 0, 404, 0, TAU); g.fill();
    const Ls = paintGlass(g, m, o, false);
    // 厚薄斑驳与顺纹
    g.save();
    g.beginPath(); g.arc(0, 0, 401, 0, TAU); g.clip();
    g.globalCompositeOperation = 'multiply';
    g.drawImage(mottle(), -400, -400, 800, 800);
    g.restore();
    // 特写：块内的顺纹细线
    if (o.detail) {
      m.pieces.forEach((p, i) => {
        const L = Ls[i];
        if (L < 0.05) return;
        const rr = wk.rng(p.seed), [bx0, by0, bx1, by1] = p.bbox, ang = rr() * Math.PI;
        g.save();
        g.clip(p.path);
        g.globalCompositeOperation = 'screen';
        g.strokeStyle = css(mix(p.base, WHITE, 0.5), Math.min(0.22, 0.12 * L));
        g.lineWidth = 0.6;
        const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2, ext = Math.max(bx1 - bx0, by1 - by0);
        for (let j = 0; j < 7; j++) {
          const off = (j / 6 - 0.5) * ext * 0.9 + (rr() - 0.5) * 6, wv = rr() * 3 + 1, ph = rr() * TAU;
          g.beginPath();
          for (let q = 0; q <= 24; q++) {
            const u = (q / 24 - 0.5) * ext * 1.2, v = off + Math.sin(u * 0.08 + ph) * wv;
            const px = cx + Math.cos(ang) * u - Math.sin(ang) * v, py = cy + Math.sin(ang) * u + Math.cos(ang) * v;
            q ? g.lineTo(px, py) : g.moveTo(px, py);
          }
          g.stroke();
        }
        g.restore();
      });
    }
    // 气泡：亮的一侧一道细亮弧，背光的一侧一道暗弧
    const la = Math.atan2(-Math.sin(az), -Math.cos(az));
    m.pieces.forEach((p, i) => {
      const L = Ls[i];
      if (L < 0.05) return;
      const [c0] = glassColors(p, L, 0);
      g.lineWidth = 0.55;
      for (const [bx, by, br] of p.bub) {
        g.strokeStyle = css(mix(c0, WHITE, 0.6), Math.min(0.85, 0.6 * L));
        g.beginPath(); g.arc(bx, by, br, la - 1.4, la + 1.4); g.stroke();
        g.strokeStyle = css(mul(p.base, 0.25), 0.5);
        g.beginPath(); g.arc(bx, by, br, la + Math.PI - 1.2, la + Math.PI + 1.2); g.stroke();
        g.fillStyle = css(WHITE, Math.min(0.9, 0.7 * L));
        g.beginPath(); g.arc(bx + Math.cos(la) * br * 0.45, by + Math.sin(la) * br * 0.45, br * 0.22, 0, TAU); g.fill();
      }
    });
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(Lc, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    leads(ctx, m, o);
    stonework(ctx, m, o);
    ctx.restore();

    if ((o.glow ?? 0) > 0) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.filter = `blur(${((o.glowR ?? 26) * s.u).toFixed(1)}px)`;
      ctx.globalAlpha = Math.min(1, o.glow);
      ctx.drawImage(Lc, 0, 0);
      ctx.restore();
    }
  };

  /** 铅条：粗细略不匀的深灰，脊上一道细亮线；拐角处焊点。lead < 1 时由内向外逐块描出。 */
  function leads(ctx, m, o) {
    const k = o.lead ?? 1, tr = o.trace ?? 0;
    const hi = css(mix(RGB.leadHi, RGB.line, tr), 0.55 + 0.4 * tr);
    const prog = (ord) => (k >= 1 ? 1 : wk.seg(k, ord * 0.7, ord * 0.7 + 0.3, 'sineInOut'));
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const pass of [0, 1]) {
      for (const p of m.pieces) {
        const kk = prog(p.order);
        if (kk <= 0) continue;
        ctx.setLineDash(kk < 1 ? [p.len * kk, p.len + 1] : []);
        ctx.strokeStyle = pass ? hi : K.lead;
        ctx.lineWidth = pass ? 1.3 + tr * 0.6 : p.lw;
        ctx.stroke(p.path);
      }
      for (const v of m.veins) {
        const kk = prog(v.order);
        if (kk <= 0) continue;
        const L = v.pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - v.pts[i - 1][0], p[1] - v.pts[i - 1][1]) : 0), 0);
        ctx.setLineDash(kk < 1 ? [L * kk, L + 1] : []);
        ctx.strokeStyle = pass ? hi : K.lead;
        ctx.lineWidth = pass ? 1.1 + tr * 0.5 : v.lw;
        ctx.stroke(v.path);
      }
    }
    ctx.setLineDash([]);
    for (const [jx, jy, ord] of m.joints) {
      const kk = prog(ord);
      if (kk < 0.98) continue;
      ctx.fillStyle = K.lead;
      ctx.beginPath(); ctx.ellipse(jx, jy, 5.2, 4.6, 0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = hi;
      ctx.beginPath(); ctx.arc(jx - 1.4, jy - 1.4, 1.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /** 石窗棂（圈与辐条）和外圈石框：亮度跟室内照度走，背光时是暗的剪影，边上一道受光的棱。 */
  function stonework(ctx, m, o) {
    const amb = o.ambient ?? 0.3, tr = o.trace ?? 0;
    const face = css(mul(RGB.stone, 0.1 + 0.8 * amb)), edge = css(mul(RGB.stone, 0.05 + 0.35 * amb)), hi = css(mix(mul(RGB.stone, 0.25 + 1.0 * amb), RGB.line, tr * 0.4));
    ctx.save();
    ctx.lineCap = 'butt';
    const prog = o.lead ?? 1;
    for (const st of m.stones) {
      const k = prog >= 1 ? 1 : wk.seg(prog, 0.25, 0.75, 'sineInOut');
      if (k <= 0) continue;
      ctx.beginPath();
      if (st.kind === 'ring') ctx.arc(0, 0, st.r, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      else { const [x0, y0] = P(st.r0, st.a), [x1, y1] = P(st.r0 + (st.r1 - st.r0) * k, st.a); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
      ctx.strokeStyle = edge; ctx.lineWidth = st.w + 3; ctx.stroke();
      ctx.strokeStyle = face; ctx.lineWidth = st.w; ctx.stroke();
      ctx.strokeStyle = hi; ctx.lineWidth = 1.2; ctx.stroke();
    }
    // 外圈石框 400–452：带两道线脚，二十四个小凸饰
    ctx.beginPath(); ctx.arc(0, 0, 452, 0, TAU); ctx.arc(0, 0, 399, 0, TAU, true);
    const gr = ctx.createRadialGradient(0, 0, 399, 0, 0, 452);
    gr.addColorStop(0, css(mul(RGB.stone, 0.06 + 0.4 * amb)));
    gr.addColorStop(0.12, css(mul(RGB.stone, 0.12 + 0.95 * amb)));
    gr.addColorStop(0.45, css(mul(RGB.stone, 0.08 + 0.7 * amb)));
    gr.addColorStop(0.55, css(mul(RGB.stone, 0.12 + 0.9 * amb)));
    gr.addColorStop(1, css(mul(RGB.stone, 0.05 + 0.5 * amb)));
    ctx.fillStyle = gr;
    ctx.fill('evenodd');
    ctx.save();
    ctx.clip('evenodd');
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(stoneGrain(), -460, -460, 920, 920);
    ctx.restore();
    for (const [rr, w, c] of [[401, 2.5, edge], [424, 1.6, edge], [428, 1.2, hi], [452, 2, edge]]) {
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const [bx, by] = P(438, -Math.PI / 2 + (i * TAU) / 24);
      ctx.fillStyle = face; ctx.beginPath(); ctx.arc(bx, by, 7, 0, TAU); ctx.fill();
      ctx.strokeStyle = edge; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 室内：石块砌的墙（窗所在的墙，墙脚在 y = 900）与透视的石板地面；ambient 为室内照度 0..1。
   * 在调用方坐标里画（设计坐标，覆盖 x -700..2620、y -500..1600）。墙与地是缓存的一张图。
   */
  G.room = function (ctx, s, o = {}) {
    const amb = o.ambient ?? 0.3, X0 = -700, Y0 = -500, WW = 3320, HH = 2100, SC = 0.6, BASE = 900;
    const img = C.cached('stained-room', Math.round(WW * SC), Math.round(HH * SC), (g) => {
      g.scale(SC, SC);
      g.translate(-X0, -Y0);
      const r = wk.rng(77);
      const speck = (x, y, w, h, n, tone) => {
        for (let i = 0; i < n; i++) {
          g.fillStyle = css(mul(tone, 0.7 + r() * 0.5), 0.5);
          g.fillRect(x + r() * w, y + r() * h, 2 + r() * 4, 2 + r() * 3);
        }
      };
      // 墙：一皮一皮的石块，灰缝深
      g.fillStyle = K.mortar;
      g.fillRect(X0, Y0, WW, BASE - Y0);
      for (let row = 0; ; row++) {
        const yb = BASE - 34 - row * 92, yt = yb - 92;
        if (yb < Y0) break;
        let x = X0 - r() * 200;
        while (x < X0 + WW) {
          const bw = 150 + r() * 130, tone = mul(RGB.stone, 0.82 + r() * 0.28);
          g.fillStyle = css(tone);
          g.fillRect(x + 2.5, yt + 2.5, bw - 5, 87);
          g.fillStyle = css(mul(tone, 1.12), 0.5); g.fillRect(x + 2.5, yt + 2.5, bw - 5, 4);
          g.fillStyle = css(mul(tone, 0.7), 0.5); g.fillRect(x + 2.5, yt + 84, bw - 5, 5.5);
          speck(x, yt, bw, 90, 26, tone);
          x += bw;
        }
      }
      // 墙脚的踢脚石
      g.fillStyle = css(mul(RGB.stone, 0.95)); g.fillRect(X0, BASE - 34, WW, 34);
      g.fillStyle = css(mul(RGB.stone, 1.2)); g.fillRect(X0, BASE - 34, WW, 4);
      // 地面：透视的石板（消失点 960, 200），近处的缝更宽
      const VY = 200, xAt = (x0, y) => 960 + (x0 - 960) * ((y - VY) / (BASE - VY));
      g.fillStyle = css(mul(RGB.floor, 0.6)); g.fillRect(X0, BASE, WW, Y0 + HH - BASE);
      const rows = [];
      for (let i = 0; i <= 9; i++) rows.push(BASE + Math.pow(i / 9, 1.55) * 760);
      for (let i = 0; i < 9; i++) {
        const y0 = rows[i], y1 = rows[i + 1], off = i % 2 ? 75 : 0;
        for (let j = -16; j <= 16; j++) {
          const xa = 960 + j * 150 + off, xb = xa + 150, tone = mul(RGB.floor, 0.8 + r() * 0.3);
          g.beginPath();
          g.moveTo(xAt(xa, y0), y0); g.lineTo(xAt(xb, y0), y0); g.lineTo(xAt(xb, y1), y1); g.lineTo(xAt(xa, y1), y1); g.closePath();
          g.fillStyle = css(tone); g.fill();
          g.strokeStyle = css(mul(RGB.floor, 0.4)); g.lineWidth = 2 + i * 0.6; g.stroke();
        }
      }
      // 远处（靠墙）的地面更暗；墙越往上越暗
      let gr = g.createLinearGradient(0, BASE, 0, BASE + 500);
      gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(X0, BASE, WW, 500);
      gr = g.createLinearGradient(0, Y0, 0, BASE);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0.05)');
      g.fillStyle = gr; g.fillRect(X0, Y0, WW, BASE - Y0);
    });
    ctx.drawImage(img, X0, Y0, WW, HH);
    ctx.fillStyle = css(RGB.night, Math.max(0, Math.min(1, 1 - amb)));
    ctx.fillRect(X0, Y0, WW, HH);
  };

  /**
   * 窗透到墙上的光：窗四周一圈暖（或黎明的冷）光。'lighter' 叠加。
   * @param {{x?:number, y?:number, r?:number, amount:number, color?:string}} o
   */
  G.spill = function (ctx, o) {
    if (o.amount <= 0) return;
    const x = o.x ?? 960, y = o.y ?? 430, R = o.r ?? 1000, c = o.color ? hex(o.color) : RGB.sun;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y, 380, x, y, R);
    gr.addColorStop(0, css(c, 0.22 * o.amount));
    gr.addColorStop(1, css(c, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
    ctx.restore();
  };

  /**
   * 地上的彩色光斑：把窗的玻璃（含铅条与石棂的影子）压扁、上下翻过来、按日光斜切投到地面，模糊后用 'lighter' 叠加；
   * 另画从窗到光斑的光柱。在调用方坐标里画。
   * @param {object} o
   * @param {number} o.x @param {number} o.y 光斑中心 @param {number} o.w @param {number} o.h 光斑宽高
   * @param {number} [o.skew=0] 斜切 @param {number} [o.alpha=0.6] @param {number} [o.blur=4] 模糊（1080p 像素）
   * @param {number} [o.shaft=0] 光柱强度 @param {number[]} [o.from] 光柱起点 [窗心 x, 窗心 y, 半径]
   *   其余（lit / sun / az / sweep）同 G.window
   */
  G.cast = function (ctx, s, m, o) {
    const alpha = o.alpha ?? 0.6;
    if (alpha <= 0) return;
    const N = 360, { canvas: Q, ctx: q } = buf('cast', N, N);
    q.setTransform(N / 800, 0, 0, N / 800, N / 2, N / 2);
    q.save();
    q.beginPath(); q.arc(0, 0, 400, 0, TAU); q.clip();
    paintGlass(q, m, o, true);
    q.restore();
    q.strokeStyle = '#000';
    q.lineJoin = 'round';
    for (const p of m.pieces) { q.lineWidth = p.lw * 1.4; q.stroke(p.path); }
    for (const st of m.stones) {
      q.lineWidth = st.w * 1.3;
      q.beginPath();
      if (st.kind === 'ring') q.arc(0, 0, st.r, 0, TAU);
      else { q.moveTo(...P(st.r0, st.a)); q.lineTo(...P(st.r1, st.a)); }
      q.stroke();
    }
    ctx.save();
    if ((o.shaft ?? 0) > 0 && o.from) {
      const [wx, wy, wr] = o.from;
      ctx.globalCompositeOperation = 'lighter';
      ctx.filter = `blur(${(10 * s.u).toFixed(1)}px)`;
      const gr = ctx.createLinearGradient(0, wy, 0, o.y);
      gr.addColorStop(0, css(RGB.sun, 0.09 * o.shaft));
      gr.addColorStop(1, css(RGB.sun, 0.025 * o.shaft));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(wx - wr * 0.92, wy + wr * 0.1); ctx.lineTo(wx + wr * 0.92, wy + wr * 0.1);
      ctx.lineTo(o.x + o.w * 0.5, o.y); ctx.lineTo(o.x - o.w * 0.5, o.y); ctx.closePath();
      ctx.fill();
      // 光柱里几道明暗相间的细束
      const n = wk.noise(o.seed ?? 5);
      for (let i = 0; i < 7; i++) {
        const u = (i + 0.5) / 7 - 0.5, a = 0.035 * o.shaft * (0.6 + 0.4 * n.n1(i * 3.1 + (o.t ?? 0) * 0.4));
        ctx.fillStyle = css(RGB.sun, Math.max(0, a));
        ctx.beginPath();
        ctx.moveTo(wx + u * wr * 1.7 - 14, wy); ctx.lineTo(wx + u * wr * 1.7 + 14, wy);
        ctx.lineTo(o.x + u * o.w + 30, o.y); ctx.lineTo(o.x + u * o.w - 30, o.y); ctx.closePath();
        ctx.fill();
      }
      ctx.filter = 'none';
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.translate(o.x, o.y);
    ctx.transform(1, 0, o.skew ?? 0, 1, 0, 0);
    ctx.scale(o.w / N, -o.h / N);
    ctx.filter = `blur(${((o.blur ?? 4) * s.u).toFixed(1)}px)`;
    ctx.drawImage(Q, -N / 2, -N / 2);
    // 第二遍大半径的模糊：光斑四周一圈漫开的彩光
    ctx.filter = `blur(${(22 * s.u).toFixed(1)}px)`;
    ctx.globalAlpha = alpha * 0.45;
    ctx.drawImage(Q, -N / 2, -N / 2);
    ctx.restore();
  };

  /**
   * 光柱里的浮尘：位置只由 t 决定（缓慢下沉、左右轻摆，循环），亮度随光柱强度。
   * @param {{from:number[], x:number, y:number, w:number, n?:number, t:number, amount?:number, seed?:number}} o 光柱同 G.cast
   */
  G.dust = function (ctx, o) {
    const amt = o.amount ?? 1;
    if (amt <= 0) return;
    const [wx, wy, wr] = o.from, r = wk.rng(o.seed ?? 9), n = o.n ?? 70;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const u0 = r() - 0.5, v0 = r(), sp = 0.02 + r() * 0.03, ph = r() * TAU, sz = 1.2 + r() * 2.4;
      const v = (v0 + (o.t ?? 0) * sp) % 1, u = u0 + 0.03 * Math.sin((o.t ?? 0) * 0.6 + ph);
      const x0 = wx + u * wr * 1.8, x1 = o.x + u * o.w, px = x0 + (x1 - x0) * v, py = wy + (o.y - wy) * v;
      const tw = 0.5 + 0.5 * Math.sin((o.t ?? 0) * 1.7 + ph * 3), edge = Math.sin(Math.PI * v);
      ctx.fillStyle = css(RGB.sun, 0.5 * amt * tw * edge);
      ctx.beginPath(); ctx.arc(px, py, sz, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 标题：暖白的字，带一点光晕，从模糊中显出。
   * @param {{x:number, y:number, size:number, progress?:number, family?:string, weight?:string, track?:number, align?:CanvasTextAlign, color?:string}} o
   */
  G.title = function (ctx, text, o) {
    const p = o.progress ?? 1;
    if (p <= 0) return;
    const e = wk.ease.sineInOut(p);
    ctx.save();
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '300');
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${((o.track ?? 0.2) * o.size).toFixed(1)}px`;
    ctx.globalAlpha = e;
    ctx.shadowColor = css(RGB.amber, 0.8);
    ctx.shadowBlur = o.size * 0.4 * (1.6 - e);
    ctx.fillStyle = o.color || K.sun;
    ctx.fillText(text, o.x, o.y);
    ctx.restore();
  };

  /**
   * 转场「叠化」：先把旧画面画好，再调用它；draw(g) 往离屏画布上画新画面，按 k 的缓入缓出叠上来。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number}} s @param {number} k 0..1
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  G.dissolve = function (ctx, s, k, draw) {
    if (k <= 0) return;
    if (k >= 1) { draw(ctx); return; }
    const { canvas: X, ctx: x } = buf('xfade', s.W, s.H);
    x.fillStyle = '#000';
    x.fillRect(0, 0, s.W, s.H);
    draw(x);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = wk.ease.sineInOut(k);
    ctx.drawImage(X, 0, 0);
    ctx.restore();
  };
})();
