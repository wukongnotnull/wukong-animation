/* 蒸汽波 · 风格积木 —— 挂在 wk.vapor 下。依赖 wk.c2d、wk.post（film-post）。
 * 复古数字怀旧：粉紫到青的渐变天空、横向切缝的落日、低多边形线框远山、无限延伸并向远处滚动的
 * 品红透视网格、棕榈剪影、石膏质感的柱子 / 立方体 / 球（缓慢旋转）、老式电脑窗口（标题栏、
 * 灰色立体按钮、弹出与最小化的线框动画）、全角宽字距的拉丁字与镀铬标题；最后整帧过一遍
 * 录像带质感（褪色、色差、跟踪噪带、扫描线、颗粒）。所有函数是 t 的纯函数；长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const V = (wk.vapor = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  V.palette = {
    night: '#0B0326', violet: '#2B0B57', plum: '#7A1F8C', pink: '#FF5FA2', peach: '#FFB38A',
    magenta: '#FF2FD0', cyan: '#3FF3FF', mint: '#5DFFC4', lavender: '#B98BFF', sunTop: '#FFF07A', sunLow: '#FF3F8E',
    floor: '#120333', plaster: '#EEE8F2', shadow: '#5A3C7A', palm: '#170631',
    ui: '#C3C3C3', uiLight: '#FFFFFF', uiDark: '#7B7B7B', uiDeep: '#1A1A1A', title0: '#1B1580', title1: '#2AA6C9', text: '#111111',
  };
  const P = V.palette;
  const rgbOf = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  /** 颜色混合：两个 #rrggbb 按 k 混合 → rgb(...)。 */
  V.mix = (a, b, k) => { const A = rgbOf(a), B = rgbOf(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };

  // ───────────────────────── 取景 ─────────────────────────

  /** 进入取景变换（世界坐标 = 1 倍取景时的屏幕坐标）。与 ctx.restore() 成对使用。 */
  V.view = function (ctx, s, v) {
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
  };
  /** 两个取景按 k 插值（倍数按对数插值）。 */
  V.blend = (a, b, k) => ({ cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
  /** 关键帧取景：keys 为 [[时刻, [cx 比例, cy 比例, 倍数]], …]，两帧之间 sineInOut。 */
  V.camera = function (s, keys, t) {
    let i = 1;
    while (i < keys.length - 1 && t > keys[i][0]) i++;
    const [t0, a] = keys[i - 1], [t1, b] = keys[i];
    const k = wk.seg(t, t0, t1, 'sineInOut');
    return V.blend({ cx: a[0] * s.W, cy: a[1] * s.H, zoom: a[2] }, { cx: b[0] * s.W, cy: b[1] * s.H, zoom: b[2] }, k);
  };

  // ───────────────────────── 天空、落日、远山、网格 ─────────────────────────

  /**
   * 天空（缓存）：深紫 → 紫 → 品紫 → 粉 → 桃色地平线，细星点与几道淡淡的横向光带。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number}} s @param {{horizon:number}} o 地平线 y
   */
  V.sky = function (ctx, s, o) {
    const hz = o.horizon;
    const img = C.cached(`vapor-sky:${s.W}x${s.H}:${hz}`, s.W, Math.ceil(hz) + 2, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, hz);
      gr.addColorStop(0, P.night); gr.addColorStop(0.35, P.violet); gr.addColorStop(0.68, P.plum); gr.addColorStop(0.9, P.pink); gr.addColorStop(1, P.peach);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = wk.rng(71);
      for (let i = 0; i < 260; i++) {
        const y = Math.pow(r(), 1.8) * hz * 0.7;
        g.fillStyle = `rgba(255,240,255,${r.range(0.15, 0.7) * (1 - y / hz)})`;
        const d = r.range(1, 2.6) * s.u; g.fillRect(r() * w, y, d, d);
      }
      for (let i = 0; i < 5; i++) {
        const y = hz * (0.55 + i * 0.07);
        g.fillStyle = `rgba(255,190,240,${0.06 + i * 0.015})`; g.fillRect(0, y, w, (2 + i) * s.u);
      }
    });
    ctx.drawImage(img, 0, 0, s.W, Math.ceil(hz) + 2);
  };

  /**
   * 切缝落日：黄 → 粉的竖向渐变圆，下半部被一道道横缝切开（缝越往下越宽），缝随时间缓慢上移；外面一圈柔光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{x:number, y:number, r:number, t?:number, speed?:number, slits?:number}} o speed 缝每秒上移的比例（相对缝距）
   */
  V.sun = function (ctx, s, o) {
    const r = o.r, size = Math.ceil(r * 2 + 4);
    const L = C.offscreen(size, size), g = L.ctx, c = size / 2;
    const gr = g.createLinearGradient(0, c - r, 0, c + r);
    gr.addColorStop(0, P.sunTop); gr.addColorStop(0.45, '#FFB04A'); gr.addColorStop(1, P.sunLow);
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
    g.globalCompositeOperation = 'destination-out';
    // 横缝：从圆心略上方开始，越往下越宽；整组按 t 上移一个缝距循环
    const n = o.slits ?? 7, y0 = c - r * 0.15, gap = (r * 1.15) / n, ph = ((o.t ?? 0) * (o.speed ?? 0.35)) % 1;
    for (let i = -1; i <= n; i++) {
      const y = y0 + (i + 1 - ph) * gap;
      const k = wk.clamp((y - y0) / (r * 1.15));
      const h = gap * (0.1 + 0.55 * k) * wk.smoothstep(0, 0.15, k);
      if (h > 0.3) g.fillRect(0, y, size, h);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(o.x, o.y, r * 0.6, o.x, o.y, r * 2.1);
    halo.addColorStop(0, 'rgba(255,120,170,0.45)'); halo.addColorStop(1, 'rgba(255,80,160,0)');
    ctx.fillStyle = halo; ctx.fillRect(o.x - r * 2.2, o.y - r * 2.2, r * 4.4, r * 4.4);
    ctx.restore();
    ctx.drawImage(L.canvas, o.x - c, o.y - c);
  };

  /**
   * 低多边形远山（缓存）：沿地平线的一排三角网山体，深紫填色、青色线框，山顶一点粉色反光。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number}} s
   * @param {{horizon:number, x0:number, x1:number, height:number, seed?:number, peaks?:number}} o
   */
  V.mountains = function (ctx, s, o) {
    const key = `vapor-mtn:${s.W}x${s.H}:${o.x0}:${o.x1}:${o.height}:${o.seed ?? 1}`;
    const w = Math.ceil(o.x1 - o.x0), h = Math.ceil(o.height * 1.05 + 4);
    const img = C.cached(key, w, h, (g) => {
      const r = wk.rng(o.seed ?? 1), cols = Math.max(6, Math.round(w / (70 * s.u))), rows = 4;
      const peaksN = o.peaks ?? 3, pk = Array.from({ length: peaksN }, () => [r.range(0.1, 0.9), r.range(0.55, 1)]);
      const hAt = (x) => { let m = 0.08; for (const [px, ph] of pk) m = Math.max(m, ph * Math.exp(-((x - px) ** 2) / 0.018)); return m; };
      const V2 = [];
      for (let j = 0; j <= rows; j++) {
        V2.push([]);
        for (let i = 0; i <= cols; i++) {
          const fx = i / cols, edge = Math.min(fx, 1 - fx) * 6;
          const top = hAt(fx) * Math.min(1, edge) * o.height;
          const fy = j / rows;
          const jx = i > 0 && i < cols ? r.range(-0.3, 0.3) * (w / cols) : 0;
          V2[j].push([fx * w + jx * (1 - fy * 0.3), h - 2 - top * (1 - fy) * (1 + r.range(-0.12, 0.12) * (j > 0 && j < rows ? 1 : 0))]);
        }
      }
      g.lineJoin = 'round';
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const a = V2[j][i], b = V2[j][i + 1], c = V2[j + 1][i], d = V2[j + 1][i + 1];
        for (const tri of [[a, b, c], [b, d, c]]) {
          const shade = r.range(0, 1);
          g.fillStyle = V.mix('#1E0840', '#4A1C78', shade * (1 - j / rows) * 0.9);
          g.beginPath(); g.moveTo(tri[0][0], tri[0][1]); g.lineTo(tri[1][0], tri[1][1]); g.lineTo(tri[2][0], tri[2][1]); g.closePath(); g.fill();
          g.strokeStyle = C.rgba(P.cyan, 0.35 + 0.35 * (1 - j / rows)); g.lineWidth = 1.4 * s.u; g.stroke();
        }
      }
      g.strokeStyle = C.rgba(P.pink, 0.9); g.lineWidth = 2.2 * s.u;
      g.beginPath(); V2[0].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    });
    ctx.drawImage(img, o.x0, o.horizon - h + 2);
  };

  /**
   * 透视网格地面：深紫地面、地平线粉色辉光、品红网格（横线按深度等距、向观众滚动；竖线汇聚到灭点），近处线更亮更粗。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number}} s
   * @param {{horizon:number, t?:number, speed?:number, cols?:number, color?:string, bottom?:number}} o speed 每秒滚过的格数
   */
  V.grid = function (ctx, s, o) {
    const hz = o.horizon, yb = o.bottom ?? s.H, u = s.u, col = o.color || P.magenta, cx = o.vx ?? s.W / 2;
    ctx.save();
    const gr = ctx.createLinearGradient(0, hz, 0, yb);
    gr.addColorStop(0, '#3A0B5E'); gr.addColorStop(0.25, P.floor); gr.addColorStop(1, '#07011A');
    ctx.fillStyle = gr; ctx.fillRect(-s.W, hz, s.W * 3, yb - hz + s.H);
    ctx.beginPath(); ctx.rect(-s.W, hz, s.W * 3, yb - hz + s.H); ctx.clip();
    const depth = yb - hz, ph = ((o.t ?? 0) * (o.speed ?? 0.8)) % 1;
    const lines = (wid, alpha) => {
      ctx.lineWidth = wid;
      // 横线：深度 z = 1 + (k - ph) * 0.55，y = 地平线 + depth / z
      for (let k = 0; k < 60; k++) {
        const z = 0.45 + (k + 1 - ph) * 0.42;
        const y = hz + depth / z;
        if (y < hz + 1.5 * u) break;
        const near = wk.clamp((y - hz) / depth);
        ctx.strokeStyle = C.rgba(col, alpha * (0.15 + 0.85 * near));
        ctx.beginPath(); ctx.moveTo(-s.W, y); ctx.lineTo(s.W * 2, y); ctx.stroke();
      }
      // 竖线：从灭点放射
      const n = o.cols ?? 15, sp = (s.W * 1.6) / n;
      for (let j = -n * 2; j <= n * 2; j++) {
        const xb = cx + j * sp;
        ctx.strokeStyle = C.rgba(col, alpha * 0.8);
        ctx.beginPath(); ctx.moveTo(cx + (xb - cx) * 0.02, hz); ctx.lineTo(cx + (xb - cx) * 1.6, yb + depth * 0.6); ctx.stroke();
      }
    };
    ctx.globalCompositeOperation = 'lighter';
    lines(7 * u, 0.12);
    lines(2.4 * u, 0.85);
    // 地平线辉光
    const hg = ctx.createLinearGradient(0, hz, 0, hz + depth * 0.25);
    hg.addColorStop(0, 'rgba(255,120,200,0.55)'); hg.addColorStop(1, 'rgba(255,120,200,0)');
    ctx.fillStyle = hg; ctx.fillRect(-s.W, hz, s.W * 3, depth * 0.25);
    ctx.restore();
  };

  // ───────────────────────── 棕榈、石膏几何体 ─────────────────────────

  /**
   * 棕榈剪影：弯曲渐细的树干（带环节）与七片下垂的羽状叶，叶子随 t 轻摆。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, lean?:number, t?:number, seed?:number, color?:string, u:number}} o y 为树根
   */
  V.palm = function (ctx, o) {
    const r = wk.rng(o.seed ?? 3), h = o.h, lean = o.lean ?? 0.2, col = o.color || P.palm, t = o.t ?? 0;
    const top = [o.x + lean * h, o.y - h], ctrl = [o.x + lean * h * 0.15, o.y - h * 0.55];
    const at = (k) => [(1 - k) * (1 - k) * o.x + 2 * k * (1 - k) * ctrl[0] + k * k * top[0], (1 - k) * (1 - k) * o.y + 2 * k * (1 - k) * ctrl[1] + k * k * top[1]];
    ctx.save();
    ctx.fillStyle = col; ctx.strokeStyle = col;
    const L = [], R = [];
    for (let i = 0; i <= 24; i++) {
      const k = i / 24, p = at(k), q = at(Math.min(1, k + 0.01)), a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
      const w = h * (0.045 - 0.022 * k);
      L.push([p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w]); R.push([p[0] - Math.cos(a) * w, p[1] - Math.sin(a) * w]);
    }
    ctx.beginPath(); [...L, ...R.reverse()].forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
    const N = 7;
    for (let i = 0; i < N; i++) {
      const base = -Math.PI / 2 + (i - (N - 1) / 2) * 0.48 + r.range(-0.08, 0.08) + Math.sin(t * 0.9 + i * 1.3 + (o.seed ?? 3)) * 0.035;
      const len = h * r.range(0.34, 0.46), droop = r.range(0.5, 0.9) * (Math.abs(Math.cos(base)) + 0.25);
      const pts = [];
      for (let k = 0; k <= 16; k++) {
        const f = k / 16, a = base + Math.sign(Math.cos(base) || 1) * droop * f * f * 1.6;
        const prev = pts[k - 1] || top;
        pts.push(k ? [prev[0] + Math.cos(a) * len / 16, prev[1] + Math.sin(a) * len / 16] : top);
      }
      ctx.lineWidth = h * 0.012; ctx.lineCap = 'round';
      ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      for (let k = 1; k < 16; k++) {
        const p = pts[k], q = pts[k + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]), f = k / 16, ll = len * 0.2 * Math.sin(f * Math.PI) + len * 0.03;
        for (const sd of [-1, 1]) {
          const b = a + sd * 0.9 + 0.35;
          ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(p[0] + Math.cos(b) * ll, p[1] + Math.sin(b) * ll + ll * 0.35); ctx.closePath(); ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  // 石膏受光：左前方暖粉主光、右侧青色轮廓光
  function plaster(nx, nz, ny = 0) {
    const L = [-0.55, -0.35, 0.76], d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    const base = rgbOf(P.plaster), pink = [255, 120, 190], cyan = [80, 240, 255];
    const rimR = Math.max(0, nx) ** 3 * (1 - Math.max(0, nz)) * 0.9, rimL = Math.max(0, -nx) ** 4 * 0.25;
    return base.map((v, i) => Math.round(Math.min(255, v * (0.28 + 0.62 * d) * (i === 1 ? 0.94 : 1) + cyan[i] * rimR * 0.55 + pink[i] * (rimL + 0.06))));
  }
  const rgbStr = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

  /** 方台：绕竖轴转 angle 的方形石板（tilt>0 俯视看见顶面，<0 仰视看见底面）。 */
  function slab(ctx, cx, y, R, h, angle, tilt) {
    const pts = [0, 1, 2, 3].map((k) => { const a = angle + Math.PI / 4 + (k * Math.PI) / 2; return [cx + Math.cos(a) * R * Math.SQRT2, Math.sin(a) * R * Math.SQRT2]; });
    const faces = [];
    for (let k = 0; k < 4; k++) {
      const a = pts[k], b = pts[(k + 1) % 4], na = angle + (k + 1) * (Math.PI / 2);
      const nx = Math.cos(na), nz = Math.sin(na);
      if (nz <= 0) continue;
      faces.push({ a, b, nx, nz });
    }
    faces.forEach((f) => {
      ctx.fillStyle = rgbStr(plaster(f.nx, f.nz));
      ctx.beginPath();
      ctx.moveTo(f.a[0], y + f.a[1] * tilt); ctx.lineTo(f.b[0], y + f.b[1] * tilt);
      ctx.lineTo(f.b[0], y + h + f.b[1] * tilt); ctx.lineTo(f.a[0], y + h + f.a[1] * tilt); ctx.closePath(); ctx.fill();
    });
    const cy = tilt > 0 ? y : y + h;
    ctx.fillStyle = rgbStr(plaster(0, 0.35, tilt > 0 ? -0.9 : 0.9));
    ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], cy + p[1] * tilt) : ctx.moveTo(p[0], cy + p[1] * tilt))); ctx.closePath(); ctx.fill();
  }

  /** 圆台：上下半径不同的一段旋转体（按竖条着色）。 */
  function drum(ctx, cx, y, h, r0, r1, step) {
    const rm = Math.max(r0, r1);
    for (let px = -rm; px < rm; px += step) {
      const k = px / rm, th = Math.asin(wk.clamp(k, -1, 1)), c = plaster(Math.sin(th), Math.cos(th));
      ctx.fillStyle = rgbStr(c);
      const xt = cx + k * r0, xb = cx + k * r1;
      ctx.beginPath(); ctx.moveTo(xt, y); ctx.lineTo(xt + step * (r0 / rm) + 0.5, y); ctx.lineTo(xb + step * (r1 / rm) + 0.5, y + h); ctx.lineTo(xb, y + h); ctx.closePath(); ctx.fill();
    }
  }

  /**
   * 石膏柱：方形柱础与柱顶石板（随 angle 转动）、圆环与柱头垫、带凹槽的柱身（凹槽随 angle 转过去）；
   * 粉色主光、青色轮廓光，地面上一块投影。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, r:number, angle?:number, flutes?:number, step?:number, u:number}} o y 为柱础底；step 着色竖条宽（像素，推近时调小）
   */
  V.column = function (ctx, o) {
    const r = o.r, a = o.angle ?? 0, step = o.step ?? 1.5 * o.u, Nf = o.flutes ?? 16;
    const ph = r * 0.42, th = r * 0.26, eh = r * 0.34, ah = r * 0.3, sh = o.h - ph - th - eh - ah;
    const yb = o.y, y1 = yb - ph, y2 = y1 - th, y3 = y2 - sh, y4 = y3 - eh, y5 = y4 - ah;
    ctx.save();
    ctx.fillStyle = 'rgba(20,0,40,0.55)';
    ctx.beginPath(); ctx.ellipse(o.x + r * 1.8, yb + r * 0.1, r * 2.6, r * 0.38, 0, 0, TAU); ctx.fill();
    slab(ctx, o.x, y1 - r * 0.05, r * 1.4, ph, a, 0.18);
    drum(ctx, o.x, y2, th, r * 1.05, r * 1.22, step);
    // 柱身：竖条着色，凹槽随转角移动
    for (let px = -r; px < r; px += step) {
      const k = (px + step / 2) / r, t0 = Math.asin(wk.clamp(k, -1, 1));
      const f = (((t0 - a) * Nf) / TAU) % 1, loc = (f + 1) % 1 - 0.5;
      const groove = Math.abs(loc) < 0.4 ? Math.cos((loc / 0.4) * Math.PI * 0.5) : 0;
      const te = t0 + Math.sin(loc * TAU) * 0.55 * (Math.abs(loc) < 0.4 ? 1 : 0);
      const c = plaster(Math.sin(te), Math.cos(te)).map((v) => Math.round(v * (1 - groove * 0.18)));
      ctx.fillStyle = rgbStr(c);
      ctx.fillRect(o.x + px, y3, step + 0.6, sh);
    }
    const ao = ctx.createLinearGradient(0, y3, 0, y2);
    ao.addColorStop(0, 'rgba(40,10,70,0.35)'); ao.addColorStop(0.12, 'rgba(40,10,70,0)'); ao.addColorStop(0.9, 'rgba(40,10,70,0)'); ao.addColorStop(1, 'rgba(40,10,70,0.3)');
    ctx.fillStyle = ao; ctx.fillRect(o.x - r, y3, r * 2, sh);
    drum(ctx, o.x, y4, eh, r * 1.3, r * 1.0, step);
    slab(ctx, o.x, y5, r * 1.45, ah, a, -0.14);
    ctx.restore();
  };

  /**
   * 石膏立方体：任意角度旋转（ax、ay 弧度），弱透视、背面剔除、按法线受光，细描边。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number, size:number, ax?:number, ay?:number, edge?:string, u:number}} o size 为半边长
   */
  V.cube = function (ctx, o) {
    const ax = o.ax ?? 0, ay = o.ay ?? 0, S = o.size;
    const rot = ([x, y, z]) => { const y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax); return [x * Math.cos(ay) + z1 * Math.sin(ay), y1, -x * Math.sin(ay) + z1 * Math.cos(ay)]; };
    const vs = [];
    for (let i = 0; i < 8; i++) vs.push(rot([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]));
    const pr = (p) => { const k = 4 / (4 - p[2]); return [o.x + p[0] * S * k, o.y + p[1] * S * k]; };
    const F = [[0, 1, 3, 2, [0, 0, -1]], [4, 6, 7, 5, [0, 0, 1]], [0, 4, 5, 1, [0, -1, 0]], [2, 3, 7, 6, [0, 1, 0]], [0, 2, 6, 4, [-1, 0, 0]], [1, 5, 7, 3, [1, 0, 0]]];
    ctx.save();
    F.map((f) => ({ f, n: rot(f[4]) })).filter((x) => x.n[2] > 0).sort((a, b) => a.n[2] - b.n[2]).forEach(({ f, n }) => {
      ctx.fillStyle = rgbStr(plaster(n[0], n[2], n[1]));
      ctx.beginPath(); f.slice(0, 4).forEach((i, k) => { const p = pr(vs[i]); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = o.edge || 'rgba(90,40,120,0.5)'; ctx.lineWidth = 1.5 * o.u; ctx.stroke();
    });
    ctx.restore();
  };

  /** 石膏球：主光高光、青色轮廓、底部反光。 */
  V.sphere = function (ctx, o) {
    const r = o.r;
    ctx.save();
    const g = ctx.createRadialGradient(o.x - r * 0.4, o.y - r * 0.45, r * 0.05, o.x, o.y, r);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, P.plaster); g.addColorStop(0.8, '#9B7FB8'); g.addColorStop(1, '#5B3E86');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    const rim = ctx.createRadialGradient(o.x - r * 0.25, o.y, r * 0.75, o.x - r * 0.1, o.y, r * 1.02);
    rim.addColorStop(0, 'rgba(60,240,255,0)'); rim.addColorStop(1, 'rgba(60,240,255,0.55)');
    ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(o.x, o.y, r, -1.2, 1.4); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  // ───────────────────────── 老式电脑界面 ─────────────────────────

  /** 立体边框：亮边在左上、暗边在右下（pressed 时反过来）。 */
  V.bevel = function (ctx, x, y, w, h, o = {}) {
    const u = o.u ?? 1, b = (o.b ?? 2) * u, pressed = !!o.pressed;
    ctx.save();
    ctx.fillStyle = o.fill || P.ui; ctx.fillRect(x, y, w, h);
    const lt = pressed ? P.uiDeep : P.uiLight, dk = pressed ? P.uiLight : P.uiDeep, md = P.uiDark;
    ctx.fillStyle = lt; ctx.fillRect(x, y, w, b); ctx.fillRect(x, y, b, h);
    ctx.fillStyle = dk; ctx.fillRect(x, y + h - b, w, b); ctx.fillRect(x + w - b, y, b, h);
    ctx.fillStyle = md; ctx.fillRect(x + b, y + h - 2 * b, w - 2 * b, b); ctx.fillRect(x + w - 2 * b, y + b, b, h - 2 * b);
    ctx.restore();
  };

  /** 灰色立体按钮（可按下），文字居中。 */
  V.button = function (ctx, o) {
    V.bevel(ctx, o.x, o.y, o.w, o.h, { u: o.u, pressed: o.pressed });
    ctx.save();
    ctx.fillStyle = P.text; ctx.font = wk.font(o.font || 'Noto Sans SC', Math.round(o.size ?? o.h * 0.48), '500');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const d = o.pressed ? 1.5 * o.u : 0;
    ctx.fillText(o.label || '', o.x + o.w / 2 + d, o.y + o.h / 2 + d);
    ctx.restore();
  };

  /** 线框缩放动画：从 a 矩形到 b 矩形之间画 n 个描边矩形（窗口弹出 / 最小化的经典轨迹）。 */
  V.zoomRects = function (ctx, a, b, k, o = {}) {
    const n = o.n ?? 5, u = o.u ?? 1;
    ctx.save();
    ctx.strokeStyle = o.color || '#FFFFFF'; ctx.lineWidth = 2 * u; ctx.setLineDash([6 * u, 4 * u]);
    for (let i = 0; i < n; i++) {
      const f = wk.clamp(k - i * 0.12);
      if (f <= 0 || f >= 1) continue;
      ctx.globalAlpha = 0.9 * (1 - i / n);
      ctx.strokeRect(wk.lerp(a[0], b[0], f), wk.lerp(a[1], b[1], f), wk.lerp(a[2], b[2], f), wk.lerp(a[3], b[3], f));
    }
    ctx.restore();
  };

  /**
   * 老式电脑窗口：外框立体边、蓝到青的渐变标题栏（标题文字、最小化 / 最大化 / 关闭三个小按钮）、灰色内容区。
   * open 0→1：先画线框从小到大（前 60%），再出现窗口；min 0→1：窗口消失，线框缩向 target 矩形。
   * draw(ctx, inner) 画内容（inner 为内容区 {x,y,w,h}）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, title?:string, open?:number, min?:number, target?:number[], draw?:Function, u:number}} o
   */
  V.window = function (ctx, o) {
    const u = o.u, open = wk.clamp(o.open ?? 1), min = wk.clamp(o.min ?? 0);
    const full = [o.x, o.y, o.w, o.h], small = [o.x + o.w * 0.45, o.y + o.h * 0.45, o.w * 0.1, o.h * 0.1];
    if (open < 0.45) { V.zoomRects(ctx, small, full, (open / 0.45) * 1.4, { u }); return; }
    if (min > 0 && o.target) V.zoomRects(ctx, full, o.target, min * 1.4, { u });
    if (min >= 1) return;
    // 弹出：线框之后窗口从 0.7 倍长到原大并渐显；最小化：窗口缩向 target 并渐隐
    const k = wk.ease.cubicOut(wk.seg(open, 0.45, 1)), mk = wk.ease.sineInOut(min);
    const tg = o.target || small;
    const rx = wk.lerp(o.x, tg[0], mk), ry = wk.lerp(o.y, tg[1], mk), rw = wk.lerp(o.w, tg[2], mk), rh = wk.lerp(o.h, tg[3], mk);
    const sc = 0.7 + 0.3 * k;
    ctx.save();
    ctx.translate(rx + rw / 2, ry + rh / 2); ctx.scale((rw / o.w) * sc, (rh / o.h) * sc); ctx.translate(-o.x - o.w / 2, -o.y - o.h / 2);
    ctx.globalAlpha = k * (1 - wk.seg(min, 0.3, 0.95));
    ctx.fillStyle = 'rgba(20,0,40,0.45)'; ctx.fillRect(o.x + 14 * u, o.y + 16 * u, o.w, o.h);
    V.bevel(ctx, o.x, o.y, o.w, o.h, { u, b: 3 });
    const tb = 40 * u, m = 6 * u;
    const g = ctx.createLinearGradient(o.x + m, 0, o.x + o.w - m, 0);
    g.addColorStop(0, P.title0); g.addColorStop(1, P.title1);
    ctx.fillStyle = g; ctx.fillRect(o.x + m, o.y + m, o.w - 2 * m, tb);
    ctx.fillStyle = '#FFFFFF'; ctx.font = wk.font('Noto Sans SC', Math.round(21 * u), '700'); ctx.textBaseline = 'middle';
    // 标题栏左侧小图标：一个菱形
    const ix = o.x + m + 20 * u, iy = o.y + m + tb / 2;
    ctx.fillStyle = P.mint; ctx.beginPath(); ctx.moveTo(ix, iy - 9 * u); ctx.lineTo(ix + 9 * u, iy); ctx.lineTo(ix, iy + 9 * u); ctx.lineTo(ix - 9 * u, iy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.fillText(o.title || '', ix + 20 * u, iy + 1 * u);
    const bw = 30 * u, bh = 26 * u;
    ['min', 'max', 'close'].forEach((kind, i) => {
      const bx = o.x + o.w - m - 8 * u - (3 - i) * (bw + 4 * u) + 4 * u, by = iy - bh / 2;
      V.bevel(ctx, bx, by, bw, bh, { u });
      ctx.strokeStyle = P.text; ctx.lineWidth = 3 * u;
      ctx.beginPath();
      if (kind === 'min') { ctx.moveTo(bx + 9 * u, by + bh - 8 * u); ctx.lineTo(bx + bw - 9 * u, by + bh - 8 * u); }
      if (kind === 'max') { ctx.lineWidth = 2 * u; ctx.strokeRect(bx + 8 * u, by + 6 * u, bw - 16 * u, bh - 12 * u); ctx.moveTo(bx + 8 * u, by + 8 * u); ctx.lineTo(bx + bw - 8 * u, by + 8 * u); }
      if (kind === 'close') { ctx.moveTo(bx + 9 * u, by + 7 * u); ctx.lineTo(bx + bw - 9 * u, by + bh - 7 * u); ctx.moveTo(bx + bw - 9 * u, by + 7 * u); ctx.lineTo(bx + 9 * u, by + bh - 7 * u); }
      ctx.stroke();
    });
    const inner = { x: o.x + m + 4 * u, y: o.y + m + tb + 8 * u, w: o.w - 2 * m - 8 * u, h: o.h - tb - 2 * m - 12 * u };
    if (o.draw) o.draw(ctx, inner);
    ctx.restore();
  };

  /** 鼠标箭头：白色、黑描边。 */
  V.cursor = function (ctx, x, y, size, u) {
    const s = size;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    [[0, 0], [0, 1], [0.27, 0.76], [0.45, 1.12], [0.6, 1.05], [0.42, 0.7], [0.75, 0.7]].forEach((p, i) => (i ? ctx.lineTo(p[0] * s, p[1] * s) : ctx.moveTo(p[0] * s, p[1] * s)));
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#000000'; ctx.lineWidth = 2 * u; ctx.lineJoin = 'miter'; ctx.stroke();
    ctx.restore();
  };

  /**
   * 任务栏：灰色立体长条，左侧「菜单」按钮（几何图标）、中间任务按钮、右侧凹陷的时钟格。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, tasks?:{label:string, k:number}[], clock?:string, u:number}} o
   */
  V.taskbar = function (ctx, o) {
    const u = o.u, h = o.h;
    V.bevel(ctx, o.x, o.y, o.w, h, { u });
    const bh = h - 10 * u, by = o.y + 5 * u;
    V.bevel(ctx, o.x + 6 * u, by, 120 * u, bh, { u });
    ctx.save();
    const ix = o.x + 26 * u, iy = by + bh / 2;
    [P.magenta, P.cyan, P.sunTop, P.mint].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(ix - 10 * u + (i % 2) * 11 * u, iy - 10 * u + (i >> 1) * 11 * u, 9 * u, 9 * u); });
    ctx.fillStyle = P.text; ctx.font = wk.font('Noto Sans SC', Math.round(bh * 0.5), '700'); ctx.textBaseline = 'middle';
    ctx.fillText('菜单', ix + 20 * u, iy + 1 * u);
    ctx.restore();
    (o.tasks || []).forEach((tk, i) => {
      if (tk.k <= 0) return;
      ctx.save(); ctx.globalAlpha = wk.clamp(tk.k);
      V.button(ctx, { x: o.x + 140 * u + i * 250 * u, y: by, w: 240 * u * wk.clamp(tk.k * 1.5), h: bh, label: tk.k > 0.5 ? tk.label : '', size: bh * 0.46, u });
      ctx.restore();
    });
    const cw = 120 * u;
    V.bevel(ctx, o.x + o.w - cw - 6 * u, by, cw, bh, { u, pressed: true });
    ctx.save();
    ctx.fillStyle = P.text; ctx.font = wk.font('JetBrains Mono', Math.round(bh * 0.5), '600'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.clock || '03:00', o.x + o.w - cw / 2 - 6 * u, by + bh / 2 + 1 * u);
    ctx.restore();
  };

  // ───────────────────────── 文字 ─────────────────────────

  /**
   * 宽字距文字：逐字排开（tracking 为字号的倍数），可从左到右揭示（reveal 0..1），带同色外发光。
   * 拉丁字请直接写全角字母（如「ＮＩＧＨＴ」），字体子集只收源码里出现的字。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, tracking?:number, reveal?:number, font?:string, weight?:string, align?:string, glow?:number}} o
   */
  V.wide = function (ctx, text, o) {
    const chars = [...text], tr = (o.tracking ?? 0.5) * o.size;
    ctx.save();
    ctx.font = wk.font(o.font || 'Noto Sans SC', Math.round(o.size), o.weight || '500');
    ctx.textBaseline = 'middle';
    const ws = chars.map((c) => ctx.measureText(c).width), total = ws.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    let x = o.align === 'left' ? o.x : o.x - total / 2;
    const n = Math.ceil(chars.length * wk.clamp(o.reveal ?? 1));
    ctx.fillStyle = o.color || '#FFFFFF';
    ctx.shadowColor = o.color || '#FFFFFF'; ctx.shadowBlur = (o.glow ?? 12) * (o.size / 40);
    chars.forEach((c, i) => { if (i < n) ctx.fillText(c, x, o.y); x += ws[i] + tr; });
    ctx.restore();
    return total;
  };

  /**
   * 镀铬标题：斜体大字，上半天蓝到白、中线一道暗色地平线、下半粉到橙的渐变填色，深紫描边与品红投影。
   * reveal 0..1 从左到右擦出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, skew?:number, reveal?:number, font?:string, u:number}} o
   */
  V.chrome = function (ctx, text, o) {
    const size = o.size, u = o.u;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.transform(1, 0, -(o.skew ?? 0.2), 1, 0, 0);
    ctx.font = wk.font(o.font || 'Noto Sans SC', Math.round(size), '900');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width;
    const rv = wk.clamp(o.reveal ?? 1);
    ctx.beginPath(); ctx.rect(-w / 2 - size, -size, (w + size * 2) * rv, size * 2); ctx.clip();
    ctx.fillStyle = P.magenta; ctx.fillText(text, 6 * u, 7 * u);
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#2A0A50'; ctx.lineWidth = size * 0.09; ctx.strokeText(text, 0, 0);
    const g = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    g.addColorStop(0, '#9FE8FF'); g.addColorStop(0.42, '#FFFFFF'); g.addColorStop(0.5, '#3A2A6A'); g.addColorStop(0.56, '#FF7AC8'); g.addColorStop(1, '#FFC46B');
    ctx.fillStyle = g; ctx.fillText(text, 0, 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = size * 0.015; ctx.strokeText(text, 0, 0);
    ctx.restore();
  };

  // ───────────────────────── 录像带后期 ─────────────────────────

  /**
   * 录像带屏显（OSD）：左上「PLAY」与三角、右下计数器（按 t 走字）。在 finish 之后画，保持清楚。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number}} s @param {{t:number, label?:string}} o
   */
  V.osd = function (ctx, s, o) {
    const u = s.u, t = o.t;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = wk.font('JetBrains Mono', Math.round(30 * u), '700');
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowOffsetX = 2 * u; ctx.shadowOffsetY = 2 * u;
    ctx.fillStyle = '#F2F2F2';
    const x = 0.05 * s.W, y = 0.07 * s.H;
    ctx.beginPath(); ctx.moveTo(x, y - 12 * u); ctx.lineTo(x + 20 * u, y); ctx.lineTo(x, y + 12 * u); ctx.closePath(); ctx.fill();
    ctx.fillText(o.label || 'PLAY', x + 34 * u, y + 1 * u);
    const sec = Math.floor(t), fr = Math.floor((t - sec) * 30);
    ctx.textAlign = 'right';
    ctx.fillText(`SP 0:00:${String(sec).padStart(2, '0')}.${String(fr).padStart(2, '0')}`, 0.95 * s.W, 0.92 * s.H);
    ctx.restore();
  };

  function channel(src, s, color) {
    const o = C.offscreen(s.W, s.H);
    o.ctx.drawImage(src, 0, 0);
    o.ctx.globalCompositeOperation = 'multiply';
    o.ctx.fillStyle = color; o.ctx.fillRect(0, 0, s.W, s.H);
    return o.canvas;
  }

  /**
   * 录像带后期：轻微褪色、红 / 青通道左右错开（色差）、一条缓慢下移的跟踪噪带（带内横向错位与白噪线）、
   * 扫描线与轻微发光、颗粒、暗角。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number,frame:number}} s
   * @param {{t:number, chroma?:number, band?:number, fade?:number, lines?:number, grain?:number}} o chroma 色差（1080p 像素）；band 噪带强度 0..1
   */
  V.finish = function (ctx, s, o) {
    const u = s.u, t = o.t;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    wk.post.tone(ctx, s, { mode: 'faded', amount: o.fade ?? 0.22, contrast: 1.04 });
    const d = (o.chroma ?? 3) * u;
    if (d > 0) {
      const src = C.offscreen(s.W, s.H); src.ctx.drawImage(ctx.canvas, 0, 0);
      const R = channel(src.canvas, s, '#FF0000'), GB = channel(src.canvas, s, '#00FFFF');
      ctx.globalCompositeOperation = 'copy'; ctx.drawImage(R, d, 0);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(GB, -d * 0.6, 0);
      ctx.globalCompositeOperation = 'source-over';
    }
    const bandK = o.band ?? 1;
    if (bandK > 0) {
      const by = (((t * 0.11) % 1.4) - 0.2) * s.H, bh = 0.045 * s.H, n = wk.noise(77);
      const src = C.offscreen(s.W, s.H); src.ctx.drawImage(ctx.canvas, 0, 0);
      for (let y = Math.max(0, by); y < Math.min(s.H, by + bh); y += 3 * u) {
        const k = Math.sin(((y - by) / bh) * Math.PI);
        const dx = n.n1(y * 0.05 / u + t * 1.7) * 10 * u * k * bandK;
        ctx.drawImage(src.canvas, 0, y, s.W, 3 * u, dx, y, s.W, 3 * u);
      }
      const r = wk.rng(((s.frame ?? 0) * 7919 + 13) >>> 0);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 26 * bandK; i++) ctx.fillRect(r() * s.W, by + r() * bh, r.range(10, 70) * u, 1.5 * u);
    }
    ctx.restore();
    wk.post.crt(ctx, s, { lines: o.lines ?? 0.22, glow: 0.22, spacing: 3 });
    wk.post.grain(ctx, s, { amount: o.grain ?? 0.14 });
  };
})();
