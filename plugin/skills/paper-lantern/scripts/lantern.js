/* 纸雕灯影 · 风格积木 —— 挂在 wk.lantern 下。依赖 wk.c2d（离屏层、缓存、山脊线）。
 * 多层纸雕灯箱：五六层镂空卡纸前后叠放（前景草木、中景屋桥与水、近山、远山、最后一层月亮与云），
 * 每层纸有厚度、投影和被背光照透的亮边；背后一盏暖灯，越靠后的层越亮、越暖、越虚。
 * 动画：灯一点点亮起（层层显现）、镜头横移产生层间视差、小船沿水面的轨道穿过桥下、月亮那一层变亮、归鸟飞过、灯光轻微摇曳。
 * 用法（长度都是灯箱坐标里的像素：示范片在 1920×1080 的设计坐标里画，窗口 x 260–1660、y 140–900）：
 *   const L = wk.lantern, m = L.scene({ seed: 3 });
 *   L.room(ctx, s, { lamp });
 *   L.box(ctx, s, m, { lamp, t, cam: 0, boat: 0.5, birds: 0.3, moon: 0.6 });
 * 画面只由参数决定：灯的摇曳、船与鸟的位置都是 t 的函数；随机只来自种子。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const L = (wk.lantern = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」）：近处深靛 → 远处暖黄 */
  L.palette = {
    room: '#0A090C', dark: '#07070C', wood: '#3A2618', woodHi: '#6A4A30',
    l0: '#161A34', l1: '#262B52', l2: '#3E3D6B', boat: '#2F2E5C', l3: '#6E5679', l4: '#A9746A', birds: '#B5806A', l5: '#E9B870',
    light: '#FFE3A6', moon: '#FFF6DA', rim: '#FFD995',
  };
  const K = L.palette;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const css = (c, a) => (a == null ? `rgb(${cl(c[0])},${cl(c[1])},${cl(c[2])})` : `rgba(${cl(c[0])},${cl(c[1])},${cl(c[2])},${a.toFixed(3)})`);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const RGB = {};
  for (const k in K) RGB[k] = hex(K[k]);
  L.css = css;
  L.rgb = (n) => RGB[n].slice();

  /** 灯箱的几何（设计坐标） */
  const WIN = { x0: 260, y0: 140, x1: 1660, y1: 900 };
  const OPEN = { x0: 228, y0: 108, x1: 1692, y1: 932 };
  L.WIN = WIN;
  L.OPEN = OPEN;

  // 离屏缓冲：每帧整张重画，只复用画布对象
  const bufs = new Map();
  function buf(name, w, h) {
    const key = `${name}:${w}x${h}`;
    if (!bufs.has(key)) bufs.set(key, C.offscreen(w, h));
    const b = bufs.get(key), g = b.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.filter = 'none';
    g.shadowColor = 'transparent';
    g.clearRect(0, 0, w, h);
    return b;
  }

  // —— 几何 ——
  const polyPath = (pts, p = new Path2D()) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  const linePath = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); return p; };
  const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
  /** 尖叶 / 草叶：沿 p0→p1，宽 w，bend 为向一侧的弯曲（像素） */
  function blade(p0, p1, w, bend = 0, n = 12, both = true) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], Lh = Math.hypot(dx, dy), nx = -dy / Lh, ny = dx / Lh, a = [], b = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, off = bend * Math.sin((u * Math.PI) / 2) * u, ww = both ? w * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.02)), 0.7) : w * (1 - u);
      const cx = p0[0] + dx * u + nx * off, cy = p0[1] + dy * u + ny * off;
      a.push([cx + nx * ww * 0.5, cy + ny * ww * 0.5]);
      b.push([cx - nx * ww * 0.5, cy - ny * ww * 0.5]);
    }
    return [...a, ...b.reverse()];
  }
  /** 沿折线由粗到细的条（树干、枝） */
  function taper(pts, w0, w1) {
    const a = [], b = [];
    pts.forEach((p, i) => {
      const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
      const w = (w0 + (w1 - w0) * (i / (pts.length - 1))) / 2;
      a.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]);
      b.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]);
    });
    return [...a, ...b.reverse()];
  }
  const quad = (p0, c, p1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0], v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1]]; });
  /** 祥云卷：一串半圆凸起，两头内卷 */
  function cloudPath(x, y, s) {
    const p = new Path2D(), bumps = [[-60, 22], [-18, 32], [30, 26], [66, 16]];
    p.moveTo(x - 96 * s, y);
    for (const [bx, br] of bumps) p.arc(x + bx * s, y, br * s, Math.PI, 0);
    p.lineTo(x + 96 * s, y);
    // 两头的卷
    p.moveTo(x - 96 * s, y); p.arc(x - 96 * s, y - 12 * s, 12 * s, Math.PI / 2, Math.PI * 2.1);
    p.moveTo(x + 96 * s, y); p.arc(x + 96 * s, y - 10 * s, 10 * s, Math.PI / 2, -Math.PI * 1.1, true);
    p.moveTo(x - 70 * s, y + 14 * s); p.lineTo(x + 60 * s, y + 14 * s);
    return p;
  }
  const ridgeY = (pts, x) => { let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p; return best[1]; };

  /**
   * 灯箱里的各层纸（只依赖种子，按种子缓存）。每层是一串按顺序执行的操作：
   * fill（填纸）、stroke（粗线也是纸）、hole（剪掉）、holeStroke（剪出细缝）。
   * @param {{seed?:number}} [o]
   * @returns {{layers:{name:string, p:number, color:string, ops:object[]}[]}} 由后往前；p 为远近（1 最前）
   */
  const scenes = new Map();
  L.scene = function (o = {}) {
    const seed = o.seed ?? 3, key = `scene:${seed}`;
    if (scenes.has(key)) return scenes.get(key);
    const r = wk.rng(seed);
    const X0 = 100, X1 = 1820, Y0 = 90, Y1 = 950; // 纸比窗口大，横移时不露边
    const layers = [];
    const layer = (name, p, color) => { const l = { name, p, color, ops: [] }; layers.push(l); return l; };

    // L5 天幕：月亮、星、云卷都是剪空的
    const l5 = layer('sky', 0.12, 'l5');
    l5.ops.push({ op: 'fill', path: polyPath([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]) });
    l5.ops.push({ op: 'hole', path: circle(1230, 320, 92), moon: true });
    for (let i = 0; i < 46; i++) {
      const x = 280 + r() * 1360, y = 160 + Math.pow(r(), 1.4) * 380;
      if (Math.hypot(x - 1230, y - 320) < 150) continue;
      l5.ops.push({ op: 'hole', path: circle(x, y, 1.6 + r() * 2.4) });
    }
    for (const [cx, cy, sc] of [[520, 300, 1.1], [860, 210, 0.8], [1440, 470, 1.0], [1060, 420, 0.7]]) l5.ops.push({ op: 'holeStroke', path: cloudPath(cx, cy, sc), w: 5 });

    // L4 远山与山顶的小塔
    const l4 = layer('far', 0.3, 'l4');
    const far = C.ridge({ x0: X0, x1: X1, y: 640, amp: 70, freq: 2.0, peaks: [[0.26, 190, 0.1], [0.6, 120, 0.12], [0.86, 80, 0.08]], step: 8, rough: 0.1, seed: 11 });
    l4.ops.push({ op: 'fill', path: polyPath([...far, [X1, 790], [X0, 790]]) });
    {
      const px = X0 + 0.26 * (X1 - X0) - 6, py = ridgeY(far, px) + 14;
      const pg = new Path2D();
      for (let i = 0; i < 5; i++) {
        const w = 46 - i * 7, y = py - i * 26;
        polyPath([[px - w / 2, y], [px - w / 2 + 4, y - 16], [px - w / 2 - 6, y - 18], [px, y - 28], [px + w / 2 + 6, y - 18], [px + w / 2 - 4, y - 16], [px + w / 2, y]], pg);
      }
      pg.rect(px - 1.5, py - 160, 3, 34);
      l4.ops.push({ op: 'fill', path: pg });
    }

    // L3 近山与树
    const l3 = layer('near', 0.46, 'l3');
    const near = C.ridge({ x0: X0, x1: X1, y: 720, amp: 46, freq: 2.6, peaks: [[0.08, 120, 0.12], [0.44, 50, 0.1], [0.96, 110, 0.1]], step: 8, rough: 0.12, seed: 17 });
    l3.ops.push({ op: 'fill', path: polyPath([...near, [X1, 786], [X0, 786]]) });
    for (let i = 0; i < 16; i++) {
      const x = X0 + 60 + i * 105 + (r() - 0.5) * 40, y = ridgeY(near, x) + 8, h = 50 + r() * 50, tp = new Path2D();
      if (i % 3) { for (let k = 0; k < 3; k++) { const w = h * (0.55 - k * 0.12), yy = y - k * h * 0.28; polyPath([[x - w, yy], [x, yy - h * 0.5], [x + w, yy]], tp); } tp.rect(x - 3, y - 4, 6, 12); }
      else { for (let k = 0; k < 4; k++) tp.arc(x + (k - 1.5) * h * 0.22, y - h * 0.4 - (k % 2) * h * 0.18, h * 0.3, 0, TAU); tp.rect(x - 3, y - h * 0.2, 6, h * 0.25); }
      l3.ops.push({ op: 'fill', path: tp });
    }

    // 归鸟层与小船层（动的，每帧生成）
    layers.push({ name: 'birds', p: 0.22, color: 'birds', dynamic: 'birds', ops: [] });
    layers.push({ name: 'boat', p: 0.56, color: 'boat', dynamic: 'boat', ops: [] });

    // L2 屋、桥、岸与水纹
    const l2 = layer('village', 0.64, 'l2');
    l2.ops.push({ op: 'fill', path: polyPath([[X0, 770], [900, 770], [930, 792], [X0, 792]]) });
    l2.ops.push({ op: 'fill', path: polyPath([[X0, 858], [X1, 858], [X1, Y1], [X0, Y1]]) });
    const houses = [[330, 150, 104], [450, 130, 132], [585, 160, 92], [720, 120, 118], [835, 96, 76]];
    for (const [hx, hw, hh] of houses) {
      const base = 776, top = base - hh, hp = new Path2D();
      hp.rect(hx - hw / 2, top, hw, hh);
      // 翘角的屋顶
      const ex = hw * 0.62, rh = 30 + hw * 0.08;
      polyPath([[hx - ex - 10, top + 2], [hx - ex, top - 6], [hx - hw * 0.4, top - rh * 0.6], [hx, top - rh], [hx + hw * 0.4, top - rh * 0.6], [hx + ex, top - 6], [hx + ex + 10, top + 2], [hx + ex - 4, top + 6], [hx - ex + 4, top + 6]], hp);
      hp.rect(hx - 4, top - rh - 10, 8, 12);
      l2.ops.push({ op: 'fill', path: hp });
      // 亮着的窗：方格窗与门
      const nw = Math.max(1, Math.round(hw / 60));
      for (let i = 0; i < nw; i++) {
        const wx = hx - hw / 2 + (hw / (nw + 1)) * (i + 1), wp = new Path2D();
        wp.rect(wx - 14, top + 20, 28, 24);
        l2.ops.push({ op: 'hole', path: wp, window: true });
        l2.ops.push({ op: 'stroke', path: linePath([[wx, top + 20], [wx, top + 44]]), w: 3 });
        l2.ops.push({ op: 'stroke', path: linePath([[wx - 14, top + 32], [wx + 14, top + 32]]), w: 3 });
      }
    }
    // 拱桥：桥面略拱，桥洞半圆，栏杆
    {
      const bp = new Path2D(), deck = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24, x = 960 + u * 600; deck.push([x, 760 - Math.sin(Math.PI * u) * 72]); }
      polyPath([...deck, [1560, 862], [960, 862]], bp);
      l2.ops.push({ op: 'fill', path: bp });
      const arch = new Path2D();
      arch.moveTo(1120, 862); arch.lineTo(1120, 822); arch.arc(1260, 822, 140, Math.PI, 0); arch.lineTo(1400, 862); arch.closePath();
      l2.ops.push({ op: 'hole', path: arch });
      const ring = new Path2D(); ring.arc(1260, 822, 154, Math.PI, 0);
      l2.ops.push({ op: 'holeStroke', path: ring, w: 3 });
      for (const sx of [1030, 1490]) { const sp = new Path2D(); sp.arc(sx, 812, 20, 0, TAU); l2.ops.push({ op: 'hole', path: sp }); }
      const rail = deck.map(([x, y]) => [x, y - 26]);
      l2.ops.push({ op: 'stroke', path: linePath(rail.slice(2, -2)), w: 4 });
      for (let i = 2; i <= 22; i += 2) l2.ops.push({ op: 'stroke', path: linePath([deck[i], rail[i]]), w: 4 });
    }
    // 水纹：几道断续的波纹纸条横过河面
    for (let row = 0; row < 4; row++) {
      const y = 800 + row * 15;
      let x = X0 + r() * 60;
      while (x < X1) {
        const len = 60 + r() * 140, pts = [];
        for (let i = 0; i <= 12; i++) { const xx = x + (len * i) / 12; pts.push([xx, y + Math.sin(xx * 0.06 + row) * 2.5]); }
        l2.ops.push({ op: 'stroke', path: linePath(pts), w: 2.6 + row * 0.5 });
        x += len + 40 + r() * 90;
      }
    }

    // L1 柳与芦苇
    const l1 = layer('willow', 0.82, 'l1');
    {
      // 树干从左边伸进来，三根枝向右上方拱过窗口的上沿，柳条从枝上垂下
      l1.ops.push({ op: 'fill', path: polyPath(taper(quad([X0 + 20, 700], [250, 520], [300, 150], 18), 70, 26)) });
      const branches = [quad([292, 240], [560, 90], [980, 170], 20), quad([300, 300], [460, 210], [700, 250], 16), quad([296, 190], [420, 100], [560, 90], 12)];
      branches.forEach((b, j) => l1.ops.push({ op: 'fill', path: polyPath(taper(b, [20, 12, 14][j], 3)) }));
      branches.forEach((b, j) => {
        for (let i = 2; i < b.length; i += j ? 2 : 1) {
          const [x0, y0] = b[i], u = i / (b.length - 1), len = (50 + r() * 200) * (0.6 + Math.sin(Math.PI * u) * 0.9) * (j ? 0.8 : 1), sway = (r() - 0.4) * 22, pts = [];
          for (let k = 0; k <= 12; k++) { const v = k / 12; pts.push([x0 + sway * v * v, y0 + len * v]); }
          l1.ops.push({ op: 'stroke', path: linePath(pts), w: 2 });
          for (let k = 2; k <= 12; k += 2) {
            const [lx, ly] = pts[k], side = k % 4 ? 1 : -1;
            l1.ops.push({ op: 'fill', path: polyPath(blade([lx, ly], [lx + side * 9, ly + 20], 6, 0, 6)) });
          }
        }
      });
    }
    for (let i = 0; i < 18; i++) {
      const x = 1450 + i * 14 + (r() - 0.5) * 10, h = 160 + r() * 200, bend = (r() - 0.3) * 40, top = [x + bend, 905 - h];
      l1.ops.push({ op: 'fill', path: polyPath(blade([x, 905], top, 5, bend * 0.3, 10)) });
      if (i % 3 === 0) l1.ops.push({ op: 'fill', path: polyPath(blade([top[0], top[1] + 46], [top[0] + bend * 0.2, top[1] - 6], 12, 0, 8)) });
    }
    l1.ops.push({ op: 'fill', path: polyPath([[X0, 880], ...Array.from({ length: 13 }, (_, i) => [X0 + i * 40, 872 - Math.abs(Math.sin(i * 1.3)) * 40]), [620, 905], [X0, 905]]) });

    // L0 最前：纸框（窗口四角是云头）与草叶
    const l0 = layer('front', 1, 'l0');
    l0.ops.push({ op: 'fill', path: polyPath([[X0 - 200, Y0 - 200], [X1 + 200, Y0 - 200], [X1 + 200, Y1 + 200], [X0 - 200, Y1 + 200]]) });
    {
      const w = new Path2D(), { x0, y0, x1, y1 } = WIN, R = 46;
      w.moveTo(x0 + R, y0);
      w.lineTo(x1 - R, y0); w.arc(x1 - R, y0 + R, R, -Math.PI / 2, 0, false);
      w.lineTo(x1, y1 - R); w.arc(x1 - R, y1 - R, R, 0, Math.PI / 2);
      w.lineTo(x0 + R, y1); w.arc(x0 + R, y1 - R, R, Math.PI / 2, Math.PI);
      w.lineTo(x0, y0 + R); w.arc(x0 + R, y0 + R, R, Math.PI, Math.PI * 1.5);
      w.closePath();
      l0.ops.push({ op: 'hole', path: w });
      // 四角的云头小洞
      for (const [cx, cy] of [[x0 - 14, y0 - 14], [x1 + 14, y0 - 14], [x0 - 14, y1 + 14], [x1 + 14, y1 + 14]]) l0.ops.push({ op: 'hole', path: circle(cx, cy, 7) });
    }
    for (let i = 0; i < 70; i++) {
      const u = i / 69, x = WIN.x0 - 20 + u * (WIN.x1 - WIN.x0 + 40) + (r() - 0.5) * 16;
      const edge = Math.max(Math.pow(1 - u, 3), Math.pow(u, 4)), h = 16 + r() * 44 + edge * 280, lean = (u < 0.5 ? 1 : -1) * (10 + r() * 50) * (0.3 + edge);
      l0.ops.push({ op: 'fill', path: polyPath(blade([x, 912], [x + lean, 912 - h], 9 + edge * 8, lean * 0.4, 12)) });
    }
    for (const [x, y, ex, ey, w] of [[250, 910, 470, 650, 56], [270, 912, 560, 760, 44], [300, 915, 410, 560, 30], [1680, 912, 1520, 700, 46]]) {
      l0.ops.push({ op: 'fill', path: polyPath(blade([x, y], [ex, ey], w, 26, 16)) });
      l0.ops.push({ op: 'holeStroke', path: linePath([[x + (ex - x) * 0.15, y + (ey - y) * 0.15], [x + (ex - x) * 0.85, y + (ey - y) * 0.85]]), w: 2 });
    }
    layers.sort((a, b) => a.p - b.p);
    const m = { layers };
    scenes.set(key, m);
    return m;
  };

  // —— 纸的纤维（缓存，透明底上的深浅细纤维与斑驳，用 source-atop 只落在纸上） ——
  function fibers() {
    return C.cached('lantern-fibers', 1100, 640, (g, w, h) => {
      const r = wk.rng(31), n = wk.noise(32);
      const img = g.createImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = n.fbm2(x * 0.008, y * 0.008, 4), i = (y * w + x) * 4;
        const dark = v < 0 ? 1 : 0;
        d[i] = d[i + 1] = d[i + 2] = dark ? 0 : 255;
        d[i + 3] = Math.round(Math.abs(v) * (dark ? 30 : 46));
      }
      g.putImageData(img, 0, 0);
      g.lineCap = 'round';
      for (let i = 0; i < 2600; i++) {
        const x = r() * w, y = r() * h, a = r() * TAU, l = 4 + r() * 16, b = (r() - 0.5) * 6;
        g.strokeStyle = r() < 0.55 ? `rgba(255,240,210,${0.08 + r() * 0.14})` : `rgba(0,0,0,${0.06 + r() * 0.1})`;
        g.lineWidth = 0.5 + r() * 0.7;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - Math.sin(a) * b, y + Math.sin(a) * l * 0.5 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
    });
  }

  /**
   * 灯的亮度：base 0..1，加上轻微摇曳（两层慢噪声，±5% 左右；只由 t 决定）。
   * @param {number} base @param {number} t 全片时间 @param {number} [sway=1] 摇曳幅度倍数
   */
  L.flicker = function (base, t, sway = 1) {
    const n = wk.noise(77);
    return Math.max(0, base * (1 + sway * (0.035 * n.n1(t * 2.1) + 0.018 * n.n1(t * 6.3 + 9))));
  };

  /** 动的层：小船（乌篷船、撑篙人）与归鸟。 */
  function dynamicOps(l, o) {
    const ops = [];
    if (l.dynamic === 'boat' && o.boat != null) {
      const x = wk.lerp(560, 1720, o.boat), y = 814 + Math.sin((o.t ?? 0) * 1.6) * 2.2, tilt = Math.sin((o.t ?? 0) * 1.3) * 0.02;
      const p = new Path2D(), m = new DOMMatrix().translateSelf(x, y).rotateSelf((tilt * 180) / Math.PI).scaleSelf(1.25, 1.25);
      const hull = [[-120, -6], [-100, 8], [-40, 16], [60, 16], [110, 6], [126, -10], [90, -2], [-90, -2]];
      const roof = [[-56, -2], [-50, -40], [-20, -52], [20, -52], [48, -40], [54, -2]];
      const man = [[70, -2], [72, -48], [66, -58], [70, -70], [80, -70], [84, -58], [80, -48], [84, -2]];
      polyPath(hull, p); polyPath(roof, p); polyPath(man, p);
      const path = new Path2D(); path.addPath(p, m);
      ops.push({ op: 'fill', path });
      const pole = new Path2D(); pole.addPath(linePath([[60, -96], [150, 34]]), m);
      ops.push({ op: 'stroke', path: pole, w: 3.5 });
      const win = new Path2D(); win.addPath(polyPath([[-34, -12], [-30, -34], [30, -34], [34, -12]]), m);
      ops.push({ op: 'hole', path: win, window: true });
    }
    if (l.dynamic === 'birds' && o.birds != null && o.birds > 0 && o.birds < 1) {
      const t = o.t ?? 0;
      [[0, 0, 1], [-60, 26, 0.8], [52, 30, 0.85], [-110, 58, 0.7], [104, 64, 0.65]].forEach(([dx, dy, sc], i) => {
        const k = o.birds, x = wk.lerp(1820, 60, k) + dx * 1.4, y = wk.lerp(250, 360, k) + dy + Math.sin(k * 9 + i) * 8;
        const fl = Math.sin(t * 9 + i * 1.7), wy = -26 * sc * fl, s = 38 * sc;
        const p = new Path2D();
        p.moveTo(x - s, y + wy); p.quadraticCurveTo(x - s * 0.4, y - 4 + wy * 0.3, x, y + 4); p.quadraticCurveTo(x + s * 0.4, y - 4 + wy * 0.3, x + s, y + wy);
        p.quadraticCurveTo(x + s * 0.4, y + 2 + wy * 0.3, x, y + 9); p.quadraticCurveTo(x - s * 0.4, y + 2 + wy * 0.3, x - s, y + wy);
        ops.push({ op: 'fill', path: p });
      });
    }
    return ops;
  }

  /**
   * 整个灯箱：背后的灯 → 由后往前一层层纸（各自的视差位移、颜色、模糊、投影、亮边、纤维）→ 木框。
   * 在调用方坐标里画（设计坐标）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {object} m L.scene() 的模型
   * @param {object} [o]
   * @param {number} [o.lamp=1] 灯的亮度 0..1（已含摇曳时直接传 L.flicker 的结果）
   * @param {number} [o.reveal=1] 层层显现：0..1，由后往前依次亮
   * @param {number} [o.cam=0] 镜头横移量（设计像素，右为正）：近处的层位移大，远处的层几乎不动
   * @param {number} [o.focus=0.6] 焦点所在的层深（p）；离焦越远越虚 @param {number} [o.dof=1.4] 虚化强度（1080p 像素）
   * @param {number} [o.boat] 小船沿轨道的进度 0..1（不给就不画）@param {number} [o.birds] 归鸟飞过的进度 0..1
   * @param {number} [o.moon=0] 月亮那一层额外的亮度 0..1 @param {number} [o.windows=1] 屋窗的灯 0..1
   * @param {number} [o.title] 底座上镂空片名的亮度 0..1 @param {string} [o.titleText]
   * @param {number} [o.t=0] 全片时间（摇曳、船的起伏、鸟扇翅）
   */
  L.box = function (ctx, s, m, o = {}) {
    const lamp = o.lamp ?? 1, rev = o.reveal ?? 1, cam = o.cam ?? 0, focus = o.focus ?? 0.6, dof = o.dof ?? 1.4;
    const M = ctx.getTransform(), zoom = Math.hypot(M.a, M.b) / s.u;
    // 木框与底座（在纸的后面先画框的阴影面）
    frame(ctx, s, o);
    ctx.save();
    ctx.beginPath(); ctx.rect(OPEN.x0, OPEN.y0, OPEN.x1 - OPEN.x0, OPEN.y1 - OPEN.y0); ctx.clip();
    // 灯：中间最亮，四周暗
    const lc = mix(RGB.dark, RGB.light, Math.min(1, lamp));
    const gr = ctx.createRadialGradient(1000, 470, 60, 1000, 520, 1000);
    gr.addColorStop(0, css(lc)); gr.addColorStop(0.6, css(mix(RGB.dark, lc, 0.7))); gr.addColorStop(1, css(mix(RGB.dark, lc, 0.35)));
    ctx.fillStyle = gr;
    ctx.fillRect(OPEN.x0, OPEN.y0, OPEN.x1 - OPEN.x0, OPEN.y1 - OPEN.y0);
        m.layers.forEach((l, i) => {
      const ops = l.dynamic ? dynamicOps(l, o) : l.ops;
      if (!ops.length) return;
      // 层层显现：由后往前，每层的「照透」程度
      const back = 1 - l.p, kr = wk.ease.sineInOut(wk.seg(rev, (1 - back) * 0.6, (1 - back) * 0.6 + 0.4));
      const lit = Math.min(1, lamp) * (0.15 + 0.85 * kr);
      // 越靠后越亮、越暖：灯越亮，纸越接近它的本色；前层始终偏暗
      const col = mix(RGB.dark, RGB[l.color], Math.pow(lit, 0.85) * (0.55 + 0.45 * back + 0.25 * (1 - l.p)));
      const dx = cam * (1 - l.p) * 0.32;
      const { canvas: B, ctx: g } = buf('layer', s.W, s.H);
      g.setTransform(M);
      g.translate(dx, 0);
      g.fillStyle = css(col);
      g.strokeStyle = css(col);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const op of ops) {
        if (op.op === 'fill') g.fill(op.path);
        else if (op.op === 'stroke') { g.lineWidth = op.w; g.stroke(op.path); }
        else if (op.op === 'hole') { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(op.path); g.globalCompositeOperation = 'source-over'; g.fillStyle = css(col); }
        else if (op.op === 'holeStroke') { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = op.w; g.stroke(op.path); g.globalCompositeOperation = 'source-over'; g.strokeStyle = css(col); }
      }
      // 纸的纤维与斑驳；被背光照透的切口亮边
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = 0.25 + 0.6 * lit;
      g.drawImage(fibers(), -80 + i * 37, 40 - i * 23, 2200, 1280);
      g.globalAlpha = 1;
      g.strokeStyle = css(RGB.rim, (0.08 + 0.42 * back) * lit);
      g.lineWidth = 2.2;
      for (const op of ops) if (op.op === 'fill' || op.op === 'hole') g.stroke(op.path);
      g.globalCompositeOperation = 'source-over';
      // 合成：投影（纸的厚度）+ 离焦模糊
      const blur = Math.abs(l.p - focus) * dof * zoom * s.u;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.shadowColor = `rgba(0,0,0,${(0.45 + 0.25 * l.p).toFixed(2)})`;
      ctx.shadowBlur = (8 + 14 * (1 - back)) * zoom * s.u;
      ctx.shadowOffsetY = 5 * zoom * s.u;
      ctx.shadowOffsetX = 2 * zoom * s.u;
      if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
      ctx.drawImage(B, 0, 0);
      ctx.restore();
      // 洞后的光：月亮与亮窗
      if (l.name === 'sky') moonGlow(ctx, lamp, o.moon ?? 0, dx);
      if (l.name === 'village' && (o.windows ?? 1) > 0) windowGlow(ctx, l, lamp * (o.windows ?? 1), dx);
    });
    // 灯光不匀：四周压暗一点
    const vg = ctx.createRadialGradient(980, 500, 300, 980, 520, 980);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(OPEN.x0, OPEN.y0, OPEN.x1 - OPEN.x0, OPEN.y1 - OPEN.y0);
    ctx.restore();
    frameFront(ctx, s, o);
  };

  function moonGlow(ctx, lamp, extra, dx) {
    const a = Math.min(1, lamp) * (0.35 + 0.65 * extra);
    if (a <= 0.01) return;
    ctx.save();
    ctx.translate(dx, 0);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(1230, 320, 60, 1230, 320, 300);
    g.addColorStop(0, css(RGB.moon, 0.5 * a)); g.addColorStop(0.35, css(RGB.light, 0.2 * a)); g.addColorStop(1, css(RGB.light, 0));
    ctx.fillStyle = g;
    ctx.fillRect(930, 20, 600, 600);
    ctx.beginPath(); ctx.arc(1230, 320, 92, 0, TAU);
    ctx.fillStyle = css(RGB.moon, 0.35 * a);
    ctx.fill();
    ctx.restore();
  }
  function windowGlow(ctx, l, a, dx) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.translate(dx, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = css(RGB.light, 0.35 * Math.min(1, a));
    for (const op of l.ops) if (op.window) ctx.fill(op.path);
    ctx.restore();
  }

  /** 木框与底座：深色木，四边的斜面（上亮下暗），底座正中一条纸窗，里面是镂空的片名。 */
  function frame(ctx, s, o) {
    ctx.save();
    const wood = C.cached('lantern-wood', 800, 220, (g, w, h) => {
      const r = wk.rng(41);
      g.fillStyle = K.wood; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        const y = r() * h, a = 0.05 + r() * 0.1;
        g.strokeStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(140,100,60,${a})`;
        g.lineWidth = 0.6 + r() * 1.6;
        g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= w; x += 40) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3 + (r() - 0.5) * 1.5);
        g.stroke();
      }
    });
    const pat = ctx.createPattern(wood, 'repeat');
    ctx.fillStyle = pat;
    const outer = new Path2D(); outer.rect(186, 66, 1548, 908);
    outer.rect(OPEN.x0, OPEN.y0, OPEN.x1 - OPEN.x0, OPEN.y1 - OPEN.y0);
    ctx.fill(outer, 'evenodd');
    // 底座
    ctx.fillRect(160, 974, 1600, 66);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(160, 1022, 1600, 18);
    ctx.fillStyle = 'rgba(255,220,170,0.08)'; ctx.fillRect(160, 974, 1600, 4);
    ctx.restore();
  }
  function frameFront(ctx, s, o) {
    ctx.save();
    // 框的内斜面：上边与左边受光，下边与右边背光
    const lamp = Math.min(1, o.lamp ?? 1), lc = mix(RGB.dark, RGB.rim, lamp);
    const bev = (pts, c) => { ctx.fillStyle = c; ctx.fill(polyPath(pts)); };
    const d = 16, { x0, y0, x1, y1 } = OPEN;
    bev([[x0 - d, y0 - d], [x1 + d, y0 - d], [x1, y0], [x0, y0]], 'rgba(0,0,0,0.55)');
    bev([[x0 - d, y1 + d], [x1 + d, y1 + d], [x1, y1], [x0, y1]], css(lc, 0.10));
    bev([[x0 - d, y0 - d], [x0, y0], [x0, y1], [x0 - d, y1 + d]], 'rgba(0,0,0,0.4)');
    bev([[x1 + d, y0 - d], [x1, y0], [x1, y1], [x1 + d, y1 + d]], 'rgba(0,0,0,0.4)');
    ctx.strokeStyle = 'rgba(255,220,170,0.10)'; ctx.lineWidth = 2;
    ctx.strokeRect(186, 66, 1548, 908);
    // 底座的纸窗与镂空片名
    const tk = o.title ?? 0;
    const tw = 560, tx = 960 - tw / 2, ty = 980, th = 54;
    ctx.fillStyle = css(mix(RGB.dark, RGB.l5, 0.25 + 0.5 * lamp * tk));
    ctx.fillRect(tx, ty, tw, th);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3; ctx.strokeRect(tx, ty, tw, th);
    if (tk > 0 && o.titleText) {
      ctx.font = wk.font('Ma Shan Zheng', 46);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '18px';
      ctx.globalAlpha = wk.ease.sineInOut(tk);
      ctx.shadowColor = css(RGB.light, 0.9); ctx.shadowBlur = 16;
      ctx.fillStyle = K.moon;
      ctx.fillText(o.titleText, 969, ty + th / 2 + 2);
    }
    ctx.restore();
  }

  /**
   * 屋里：暗墙与桌面；灯亮时灯箱四周的墙上与桌上漫开一圈暖光。在调用方坐标里画（设计坐标）。
   * @param {{lamp?:number}} [o]
   */
  L.room = function (ctx, s, o = {}) {
    const lamp = Math.min(1, o.lamp ?? 1);
    ctx.fillStyle = K.room;
    ctx.fillRect(-1200, -800, 4320, 2700);
    ctx.fillStyle = '#17110D';
    ctx.fillRect(-1200, 1030, 4320, 1200);
    if (lamp <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    let g = ctx.createRadialGradient(960, 520, 500, 960, 520, 1500);
    g.addColorStop(0, css(RGB.light, 0.14 * lamp)); g.addColorStop(1, css(RGB.light, 0));
    ctx.fillStyle = g; ctx.fillRect(-1200, -800, 4320, 2700);
    g = ctx.createRadialGradient(960, 1060, 50, 960, 1060, 900);
    g.addColorStop(0, css(RGB.light, 0.16 * lamp)); g.addColorStop(1, css(RGB.light, 0));
    ctx.fillStyle = g; ctx.fillRect(-1200, 1030, 4320, 1000);
    ctx.restore();
  };

  /**
   * 转场「前景划过」：一片失焦的深靛草叶剪影从左到右匀速划过画面（1.6 秒），新画面在它身后出现。
   * 先画旧画面，再调用它；draw(g) 往离屏画布上画新画面。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number}} s @param {number} k 0..1
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  L.sweep = function (ctx, s, k, draw) {
    if (k <= 0) return;
    if (k >= 1) { draw(ctx); return; }
    const e = k, W = s.W, H = s.H, band = 0.3 * W, edge = wk.lerp(-band * 0.5, W + band * 0.5, e);
    const { canvas: X, ctx: x } = buf('sweep', W, H);
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    draw(x);
    // 新画面的边是软的：在叶影的宽度里渐显
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-in';
    const gm = x.createLinearGradient(edge - band * 0.5, 0, edge + band * 0.5, 0);
    gm.addColorStop(0, 'rgba(0,0,0,1)'); gm.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gm; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(X, 0, 0);
    ctx.restore();
    // 失焦的前景：几片大叶与草，半透明地压住交界
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.filter = `blur(${(22 * s.u).toFixed(1)}px)`;
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = css(mix(RGB.dark, RGB.l0, 0.8));
    const r = wk.rng(5);
    for (let i = 0; i < 5; i++) {
      const by = H * (1.05 - r() * 0.2), bx = edge + (r() - 0.5) * band * 0.5, ex = bx + (r() - 0.5) * band * 0.8, ey = H * (r() * 0.4 - 0.05);
      ctx.fill(polyPath(blade([bx, by], [ex, ey], band * (0.12 + r() * 0.1), (r() - 0.5) * band * 0.3, 14)));
    }
    ctx.restore();
  };
})();
