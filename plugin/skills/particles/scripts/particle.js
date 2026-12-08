/* 粒子 · 风格积木 —— 挂在 wk.particle 下。依赖 wk.c2d。
 * 科技感的粒子聚散：黑底上几千个细小发光粒子，能聚合成形（飞向目标形状上的采样点）、爆散成旋转的星云、
 * 从一个形状直接飞到另一个形状；速度快时更亮、拖出短尾；远处的粒子小而暗（透视景深）。
 * 坐标：三维「设计像素」，原点在画面中心，x 向右、y 向下、z 向里；cam = { cx, cy, zoom } 推拉平移。
 * 纯函数：目标形状在离屏画布上画出后采样像素得到点集（按种子打乱、缓存）；每个粒子在两个队形之间的飞行
 * 是带控制点的贝塞尔曲线，进度按 t 与各自的延迟算出；拖尾由本帧和一个历史时刻的位置求出。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const PT = (wk.particle = {});
  const TAU = Math.PI * 2;
  const clamp = wk.clamp;

  /** 色板（STYLE.md「2. 色彩」）：cold 由深到浅四档冷色，warm 是唯一的强调色。 */
  PT.palette = { bg: '#010309', bg2: '#06122A', cold: ['#2F5FD8', '#4C8DFF', '#9CC9FF', '#EAF4FF'], warm: '#FFB54A', warmHi: '#FFE7B0', ink: '#EAF2FF', sub: '#7FA6E8' };
  const P = PT.palette;
  const F = 1400; // 透视焦距（设计像素）

  // ---------------- 形状采样 ----------------
  const shapeMemo = new Map();
  /**
   * 目标形状：在 w × h 的离屏画布（设计像素，原点在画布中心）上用白色画出形状，采样像素得到 n 个点。
   * 结果按 key 缓存；点的顺序按种子打乱，与像素扫描顺序无关。
   * @param {string} key
   * @param {number} n 点数
   * @param {{w:number, h:number, step?:number, seed?:number, depth?:number}} o step 采样间隔；depth z 方向的厚度
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   * @returns {Float32Array} [x, y, z, …]
   */
  PT.shape = function (key, n, o, draw) {
    const k = `${key}:${n}:${o.w}x${o.h}:${o.step ?? 2}:${o.seed ?? 1}:${o.depth ?? 10}`;
    if (shapeMemo.has(k)) return shapeMemo.get(k);
    const c = C.offscreen(o.w, o.h), g = c.ctx;
    g.fillStyle = '#000'; g.fillRect(0, 0, o.w, o.h);
    g.save(); g.translate(o.w / 2, o.h / 2); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; draw(g); g.restore();
    const px = g.getImageData(0, 0, o.w, o.h).data, st = o.step ?? 2, cand = [];
    for (let y = 0; y < o.h; y += st) for (let x = 0; x < o.w; x += st) if (px[(y * o.w + x) * 4] > 128) cand.push(x - o.w / 2, y - o.h / 2);
    const r = wk.rng(o.seed ?? 1), m = cand.length / 2, out = new Float32Array(n * 3), idx = Array.from({ length: m }, (_, i) => i);
    for (let i = m - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (let i = 0; i < n; i++) {
      const q = idx[i % Math.max(1, m)];
      out[i * 3] = (cand[q * 2] ?? 0) + r.range(-st, st) * 0.5;
      out[i * 3 + 1] = (cand[q * 2 + 1] ?? 0) + r.range(-st, st) * 0.5;
      out[i * 3 + 2] = r.range(-1, 1) * (o.depth ?? 10);
    }
    shapeMemo.set(k, out);
    return out;
  };

  /** 文字形状：思源黑体特粗，居中。 */
  PT.textShape = function (text, n, o = {}) {
    const size = o.size ?? 320, w = Math.ceil(size * (text.length * 1.25 + 0.4)), h = Math.ceil(size * 1.4);
    return PT.shape(`text:${text}:${size}`, n, { w, h, step: o.step ?? 3, seed: o.seed ?? 7, depth: o.depth ?? 12 }, (g) => {
      g.font = wk.font('Noto Sans SC', size, '900');
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if ('letterSpacing' in g) g.letterSpacing = `${Math.round(size * 0.18)}px`;
      g.fillText(text, Math.round(size * 0.09), size * 0.04);
    });
  };

  // ---------------- 粒子群与队形 ----------------
  const swarmMemo = new Map();
  /**
   * 粒子群：每个粒子的散乱起点（三维盒子内）、漂浮相位、色档、大小、延迟随机数。
   * @param {{n:number, seed?:number, box?:number[]}} o box = [半宽, 半高, z 最近, z 最远]
   */
  PT.swarm = function (o) {
    const key = JSON.stringify(o);
    if (swarmMemo.has(key)) return swarmMemo.get(key);
    const n = o.n, r = wk.rng(o.seed ?? 3), [bx, by, z0, z1] = o.box ?? [1150, 680, -500, 1100];
    const home = new Float32Array(n * 3), rnd = new Float32Array(n * 4), tone = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      home[i * 3] = r.range(-bx, bx); home[i * 3 + 1] = r.range(-by, by); home[i * 3 + 2] = r.range(z0, z1);
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = r();
      tone[i] = r() < (o.warm ?? 0.04) ? 4 : Math.min(3, Math.floor(Math.pow(r(), 1.3) * 4));
    }
    const sw = { n, home, rnd, tone, noise: wk.noise((o.seed ?? 3) + 5) };
    swarmMemo.set(key, sw);
    return sw;
  };

  /** 队形：散乱漂浮。返回 (i, t, out) → 写入 out[0..2]。 */
  PT.scatter = function (sw, o = {}) {
    const amp = o.amp ?? 60, spin = o.spin ?? 0.03, n = sw.noise;
    return (i, t, out) => {
      const h = sw.home, a = spin * t, x = h[i * 3], z = h[i * 3 + 2] - 300;
      const ph = sw.rnd[i * 4] * 100;
      out[0] = x * Math.cos(a) - z * Math.sin(a) + amp * n.fbm1(t * 0.07 + ph, 2);
      out[1] = h[i * 3 + 1] + amp * n.fbm1(t * 0.06 + ph + 37, 2);
      out[2] = x * Math.sin(a) + z * Math.cos(a) + 300 + amp * n.fbm1(t * 0.05 + ph + 71, 2);
    };
  };
  /** 队形：形状点集（可缩放、平移、绕 y 轴转、带一点呼吸般的微动）。 */
  PT.formation = function (pts, o = {}) {
    const s = o.scale ?? 1, ox = o.x ?? 0, oy = o.y ?? 0, oz = o.z ?? 0, jit = o.jitter ?? 2.5, rot = o.rot ?? 0;
    const m = pts.length / 3;
    return (i, t, out) => {
      const q = (i % m) * 3, x = pts[q] * s, z = pts[q + 2] * s;
      const a = rot + (o.sway ?? 0) * Math.sin(t * 0.5);
      out[0] = ox + x * Math.cos(a) - z * Math.sin(a) + jit * Math.sin(t * 1.7 + i * 1.3);
      out[1] = oy + pts[q + 1] * s + jit * Math.cos(t * 1.3 + i * 0.7);
      out[2] = oz + x * Math.sin(a) + z * Math.cos(a);
    };
  };
  /**
   * 队形：旋转的星云。两条旋臂的盘，按开普勒式的差速旋转（内快外慢），盘面倾斜 tilt。
   * @param {object} sw
   * @param {{radius?:number, arms?:number, twist?:number, speed?:number, tilt?:number, thick?:number, halo?:number, t0?:number}} [o] halo 外围光晕粒子的比例
   */
  PT.nebula = function (sw, o = {}) {
    const R = o.radius ?? 620, arms = o.arms ?? 2, tw = o.twist ?? 2.2, sp = o.speed ?? 0.5, tilt = o.tilt ?? 0.8, th = o.thick ?? 40, t0 = o.t0 ?? 0;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const hal = o.halo ?? 0.18;
    return (i, t, out) => {
      const a = sw.rnd[i * 4], b = sw.rnd[i * 4 + 1], c = sw.rnd[i * 4 + 2], d = sw.rnd[i * 4 + 3];
      let x, yy, h;
      if (d < hal) {
        // 外围的稀疏光晕：一个慢慢转的扁球壳
        const r = R * (0.35 + 0.75 * a), ph = b * TAU + (sp * 0.35 * (t - t0)), el = (c - 0.5) * 1.6;
        x = r * Math.cos(ph) * Math.cos(el); yy = r * Math.sin(ph) * Math.cos(el); h = r * Math.sin(el) * 0.5;
      } else if (d < hal + 0.12) {
        // 核球：中心一团各向同性、转得快的亮核
        const r = R * 0.16 * Math.cbrt(a), ph = b * TAU + (sp * 2.2 * (t - t0)), el = Math.asin(2 * c - 1);
        x = r * Math.cos(ph) * Math.cos(el); yy = r * Math.sin(ph) * Math.cos(el); h = r * Math.sin(el) * 0.6;
      } else {
        // 旋臂：半径偏向中心（核心更密），沿对数螺线分布，臂宽随半径变宽
        const rr = Math.pow(a, 1.4), r = R * (0.06 + 0.94 * rr), arm = Math.floor(b * arms);
        const sprd = (c - 0.5) * (TAU * Math.exp(-rr * 9) + (0.35 + 1.1 * rr) * (1 - 0.3 * rr));
        const th0 = (arm / arms) * TAU + tw * Math.log(1 + 4 * rr) + sprd;
        const ang = th0 + (sp * (t - t0)) / Math.pow(0.3 + rr, 1.2);
        x = r * Math.cos(ang); yy = r * Math.sin(ang); h = (d - 0.5) * th * (1.6 - rr) * 2;
      }
      out[0] = x; out[1] = yy * ct - h * st; out[2] = yy * st + h * ct;
    };
  };

  /**
   * 时间线：一串队形，相邻两个之间粒子按各自的延迟飞过去（正弦缓动，带外甩的控制点）。
   * @param {object} sw
   * @param {{at:number, dur?:number, form:Function, spread?:number, bulge?:number, order?:(i:number, sw:object)=>number}[]} steps
   *   at 开始时刻，dur 单个粒子飞行时长，spread 延迟总跨度（秒），bulge 控制点外甩距离；
   *   order(i, sw) 返回 0..1 决定谁先飞（默认用粒子的固定随机数）。第一项只用 form。
   */
  PT.timeline = function (sw, steps) {
    const A = new Float32Array(3), B = new Float32Array(3);
    /** 粒子 i 在 t 时的位置写进 out；返回本段的飞行进度（0..1，不在飞时为 1）。 */
    return function pos(i, t, out) {
      let k = 0;
      while (k + 1 < steps.length && t >= steps[k + 1].at) k++;
      const cur = steps[k];
      if (k === 0 || !cur.dur) { cur.form(i, t, out); return 1; }
      const prev = steps[k - 1];
      const ord = cur.order ? cur.order(i, sw) : sw.rnd[i * 4 + 3];
      const t0 = cur.at + ord * (cur.spread ?? 0.8), x = clamp((t - t0) / cur.dur);
      if (x >= 1) { cur.form(i, t, out); return 1; }
      prev.form(i, Math.min(t, t0), A);
      cur.form(i, t, B);
      if (x <= 0) { out[0] = A[0]; out[1] = A[1]; out[2] = A[2]; return 0; }
      const e = wk.ease.sineInOut(x), bu = cur.bulge ?? 0, u = 1 - e;
      // 控制点：起点沿「离开中心」的方向外甩（爆散）或向中心收（bulge < 0 时，聚拢）
      const L = Math.hypot(A[0], A[1], A[2]) || 1, cx = A[0] + (A[0] / L) * bu, cy = A[1] + (A[1] / L) * bu, cz = A[2] + (A[2] / L) * bu * 0.5;
      const mx = (cx + B[0]) / 2, my = (cy + B[1]) / 2, mz = (cz + B[2]) / 2;
      out[0] = u * u * A[0] + 2 * u * e * mx + e * e * B[0];
      out[1] = u * u * A[1] + 2 * u * e * my + e * e * B[1];
      out[2] = u * u * A[2] + 2 * u * e * mz + e * e * B[2];
      return x;
    };
  };

  // ---------------- 绘制 ----------------
  /** 背景（缓存）：近黑的深蓝径向渐变。 */
  PT.backdrop = function (ctx, s) {
    const img = C.cached(`pt-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      gr.addColorStop(0, P.bg2); gr.addColorStop(1, P.bg);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 画粒子：透视投影、按深度定大小与亮度、按速度加亮并拖尾；lighter 叠加。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} sw `PT.swarm`
   * @param {(i:number, t:number, out:Float32Array)=>number} pos `PT.timeline(...)`
   * @param {number} t
   * @param {{cam?:{cx:number, cy:number, zoom:number}, size?:number, alpha?:number, trail?:number, warm?:(i:number)=>number, glow?:number, white?:number, boost?:number}} [o]
   *   trail 拖尾回看的时长（秒，0 关闭）；warm(i) 返回 0..1，让灯丝逐粒变暖；white 0..1 逐粒提一档冷色；boost 亮度倍数
   */
  PT.draw = function (ctx, s, sw, pos, t, o = {}) {
    const cam = o.cam || { cx: 0, cy: 0, zoom: 1 }, u = s.u, W = s.W, H = s.H, sc = cam.zoom * u;
    const size = (o.size ?? 2.2) * u, al = o.alpha ?? 0.85, trail = o.trail ?? 0.07, white = o.white ?? 0, boost = o.boost ?? 1;
    const NB = 5, NA = 4, dots = [], lines = [];
    const D = (c, a) => dots[c * NA + a] || (dots[c * NA + a] = new Path2D());
    const Ls = (c, a) => lines[c * NA + a] || (lines[c * NA + a] = new Path2D());
    const p = new Float32Array(3), q = new Float32Array(3);
    const proj = (v) => { const z = v[2] + F; if (z < 60) return null; const k = F / z; return [W / 2 + (v[0] - cam.cx) * k * sc, H / 2 + (v[1] - cam.cy) * k * sc, k]; };
    for (let i = 0; i < sw.n; i++) {
      pos(i, t, p);
      const a = proj(p);
      if (!a || a[0] < -20 || a[0] > W + 20 || a[1] < -20 || a[1] > H + 20) continue;
      if (trail > 0) pos(i, t - trail, q);
      const b = trail > 0 ? proj(q) : null;
      const sp = b ? Math.hypot(a[0] - b[0], a[1] - b[1]) / (trail * sc) : 0; // 设计像素/秒
      const depth = clamp((a[2] - 0.55) / 0.9); // 远 0 … 近 1
      const wk_ = o.warm ? o.warm(i) : 0;
      let c = sw.tone[i];
      if (wk_ > sw.rnd[i * 4 + 1]) c = 4;
      else if (c < 4 && white > sw.rnd[i * 4]) c = Math.min(3, c + 1);
      const lum = clamp((0.62 + 0.6 * depth) * (0.85 + Math.min(1.2, sp / 1100)) * boost + white + wk_ * 0.6, 0, 1.6);
      const ai = Math.min(NA - 1, Math.floor(lum * 2.5));
      const r = size * (0.6 + 0.7 * a[2]) * (0.8 + 0.4 * sw.rnd[i * 4 + 2]) * cam.zoom ** 0.5 * (1 + wk_ * 0.5);
      D(c, ai).rect(a[0] - r / 2, a[1] - r / 2, r, r);
      if (b && sp > 0) {
        // 拖尾不能在起飞时突然弹出，也不能让过轴的亮点拖出横贯星核的白线。
        const length = Math.min(18 * u, sp * trail * sc) * wk.smoothstep(65, 200, sp);
        if (length > r / 2) {
          const fraction = length / (sp * trail * sc), ln = Ls(c, ai);
          ln.moveTo(a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction);
          ln.lineTo(a[0], a[1]);
        }
      }
    }
    const cols = [...P.cold, P.warm];
    const alphas = [0.28, 0.5, 0.75, 1];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let c = 0; c < NB; c++) for (let k = 0; k < NA; k++) {
      const d = dots[c * NA + k], l = lines[c * NA + k];
      if (!d && !l) continue;
      ctx.fillStyle = ctx.strokeStyle = cols[c];
      ctx.globalAlpha = al * alphas[k];
      if (d) ctx.fill(d);
      if (l) { ctx.lineWidth = Math.max(1, size * 0.6); ctx.globalAlpha = al * alphas[k] * 0.6; ctx.stroke(l); }
    }
    ctx.restore();
    if ((o.glow ?? 0.5) > 0) PT.glow(ctx, s, o.glow ?? 0.5);
  };

  /** 辉光：整帧缩到 1/6、模糊、lighter 叠回。 */
  let glowLayer;
  PT.glow = function (ctx, s, amount = 0.5) {
    const w = Math.ceil(s.W / 6), h = Math.ceil(s.H / 6);
    if (!glowLayer || glowLayer.canvas.width !== w || glowLayer.canvas.height !== h) glowLayer = C.offscreen(w, h);
    const g = glowLayer;
    g.ctx.clearRect(0, 0, w, h);
    g.ctx.filter = `blur(${Math.max(1, 2.5 * s.u).toFixed(1)}px)`;
    g.ctx.drawImage(ctx.canvas, 0, 0, w, h);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amount; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(g.canvas, 0, 0, s.W, s.H);
    ctx.restore();
  };

  /** 一团柔光（如灯泡点亮）：屏幕坐标中心、半径、强度；暖色。 */
  PT.flare = function (ctx, s, o) {
    const k = clamp(o.k ?? 1);
    if (k <= 0) return;
    const R = o.r, g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, R);
    g.addColorStop(0, C.rgba(o.color || P.warmHi, 0.55 * k)); g.addColorStop(0.25, C.rgba(o.color2 || P.warm, 0.22 * k)); g.addColorStop(1, C.rgba(o.color2 || P.warm, 0));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(o.x - R, o.y - R, R * 2, R * 2); ctx.restore();
  };

  /** 三维点到屏幕（给标注、柔光定位用）。 */
  PT.project = function (s, cam, x, y, z = 0) { const k = F / (z + F), sc = cam.zoom * s.u; return [s.W / 2 + (x - cam.cx) * k * sc, s.H / 2 + (y - cam.cy) * k * sc]; };
  /** 机位插值（中心线性、推近按对数）与关键帧（sineInOut）。 */
  PT.blend = (a, b, k) => ({ cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * k) });
  PT.path = function (keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return PT.blend(keys[i - 1][1], keys[i][1], wk.ease.sineInOut((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    return keys[keys.length - 1][1];
  };

  /** 副题：等宽小字、宽字距，淡入。 */
  PT.caption = function (ctx, s, o) {
    const k = clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.font = wk.font('JetBrains Mono', Math.round(o.size ?? 22 * s.u));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(6 * s.u)}px`;
    ctx.globalAlpha = k * 0.85; ctx.fillStyle = o.color || P.sub;
    ctx.fillText(o.text, o.x + 3 * s.u, o.y);
    ctx.restore();
  };

  /** 收边：暗角。 */
  PT.finish = function (ctx, s) {
    const img = C.cached(`pt-vig:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      gr.addColorStop(0, 'rgba(1,3,9,0)'); gr.addColorStop(1, 'rgba(1,3,9,0.7)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };
})();
