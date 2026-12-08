/* 流场风线 · 风格积木 —— 挂在 wk.flow 下。依赖 wk.c2d。
 * 生成艺术式的流场线条：成千上万条细线沿一个平滑的噪声向量场流动，形成风、水流、木纹般的有机纹理。
 * 场随时间缓慢演化（噪声的取样位置随 t 漂移、幅度随 t 起伏）；隐藏形状（山、字）用模糊过的遮罩改变场的方向，
 * 线条绕开它、在边缘聚拢，形状从流线里浮现。
 * 坐标：世界坐标按 1080p 设计像素（宽 s.W / s.u，高 s.H / s.u）；view = { cx, cy, zoom } 把世界映射到屏幕。
 * 纯函数：线的种子点在首帧按种子生成并缓存；每帧按 t 在可见范围建场网格、从种子点积分出流线，不累积任何状态。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const F = (wk.flow = {});
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  /** 色板（STYLE.md「2. 色彩」）。stops 是线条的渐变色（按方向取色），accent 只给形状边缘的线与片名。 */
  F.palette = {
    abyss: { bg: '#050C14', bg2: '#0A1F2E', stops: ['#1A3F78', '#2366A8', '#2696B8', '#4CC3C4', '#A6E6DC'], light: '#E4F6F2', accent: '#F0C36A', ink: '#E8F3F1', dark: true },
    ember: { bg: '#F2EDE4', bg2: '#E9E1D4', stops: ['#F2A33A', '#EB6A3A', '#D9435A', '#B32F78', '#6E2C83'], light: '#3A1C3E', accent: '#1F4E7A', ink: '#2A1D2C', dark: false },
  };

  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  /** 渐变色上取 NB 个等分颜色，返回 'rgb()' 串数组。 */
  function ramp(stops, nb) {
    const cs = stops.map(hex), out = [];
    for (let i = 0; i < nb; i++) {
      const x = (i / (nb - 1)) * (cs.length - 1), j = Math.min(cs.length - 2, Math.floor(x));
      const c = mix(cs[j], cs[j + 1], x - j);
      out.push(`rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`);
    }
    return out;
  }

  /** 世界尺寸（设计像素）。 */
  F.world = (s) => ({ w: s.W / s.u, h: s.H / s.u });

  /** 机位插值：中心线性、缩放按对数。 */
  F.blend = function (a, b, k) {
    return { cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * k) };
  };
  /** 匀速滑行缓动：两端各 a 的时间匀加速 / 匀减速，中段匀速（峰值速度只有平均的 1/(1-a)，比 sineInOut 的 1.57 倍低，细线纹理推拉时帧差更小）。 */
  F.glide = function (x, a = 0.25) {
    x = clamp(x);
    const v = 1 / (1 - a);
    if (x < a) return (v * x * x) / (2 * a);
    if (x > 1 - a) return 1 - (v * (1 - x) * (1 - x)) / (2 * a);
    return v * (x - a / 2);
  };
  /** 按时间关键帧取机位：keys = [[t, view], …]，相邻两帧之间用 F.glide。 */
  F.path = function (keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return F.blend(keys[i - 1][1], keys[i][1], F.glide((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    return keys[keys.length - 1][1];
  };

  /**
   * 噪声向量场：θ(x, y, t) = dir + amp·π·fbm(取样位置随 t 漂移) + 细节噪声；amp 随 t 缓慢起伏（「呼吸」）。
   * @param {{seed?:number, scale?:number, amp?:number, dir?:number, detail?:number, evolve?:number, breathe?:number, period?:number}} o
   *   scale 场的特征尺度（设计像素，越大越舒缓）；evolve 演化速度（0 静止）；breathe 幅度起伏比例；period 呼吸周期（秒）
   */
  F.field = function (o = {}) {
    const n = wk.noise(o.seed ?? 11), n2 = wk.noise((o.seed ?? 11) + 101);
    const sc = o.scale ?? 560, amp = o.amp ?? 0.5, dir = o.dir ?? 0, det = o.detail ?? 0.3, ev = o.evolve ?? 1, br = o.breathe ?? 0.15, per = o.period ?? 7;
    return {
      /** 某时刻的取样器：返回 (x, y) → 角度（弧度）。 */
      at(t) {
        const a = amp * Math.PI * (1 + br * Math.sin((TAU * t) / per));
        const ox = 0.55 * Math.sin(t * 0.11 * ev), oy = t * 0.045 * ev, dx = -t * 0.07 * ev;
        return (x, y) => dir + a * n.fbm2(x / sc + ox, y / sc + oy, 3) + det * Math.PI * n2.n2(x / (sc * 0.42) + dx, y / (sc * 0.42) + 3.7);
      },
    };
  };

  const maskMemo = new Map();
  /**
   * 隐藏形状遮罩：在世界坐标里画一个形状（白色填充），按 res 降采样并模糊，得到 0..1 的柔和场。
   * 场在形状边缘附近改向（绕开、贴边），形状内部的线变暗——形状以负形浮现。结果按 key 缓存。
   * @param {string} key
   * @param {{w:number, h:number}} world 世界尺寸（设计像素）
   * @param {(g:CanvasRenderingContext2D, w:number, h:number)=>void} draw 在世界坐标里用白色画形状
   * @param {{res?:number, blur?:number}} [o] res 每个遮罩像素对应的设计像素；blur 模糊半径（设计像素）
   */
  F.mask = function (key, world, draw, o = {}) {
    const res = o.res ?? 3, blur = o.blur ?? 26;
    const k = `${key}:${world.w}x${world.h}:${res}:${blur}`;
    if (maskMemo.has(k)) return maskMemo.get(k);
    // 四周留出 2 倍模糊半径的边，画出画外的部分也参与模糊，画面边缘不会出现假的边界
    const pad = Math.ceil((blur * 2) / res), mw = Math.ceil(world.w / res) + pad * 2, mh = Math.ceil(world.h / res) + pad * 2;
    const a = C.offscreen(mw, mh);
    a.ctx.fillStyle = '#000'; a.ctx.fillRect(0, 0, mw, mh);
    a.ctx.save(); a.ctx.translate(pad, pad); a.ctx.scale(1 / res, 1 / res); a.ctx.fillStyle = '#fff'; a.ctx.strokeStyle = '#fff'; draw(a.ctx, world.w, world.h); a.ctx.restore();
    const b = C.offscreen(mw, mh);
    b.ctx.fillStyle = '#000'; b.ctx.fillRect(0, 0, mw, mh);
    b.ctx.filter = `blur(${(blur / res).toFixed(2)}px)`;
    b.ctx.drawImage(a.canvas, 0, 0);
    b.ctx.filter = 'none';
    const px = b.ctx.getImageData(0, 0, mw, mh).data, v = new Float32Array(mw * mh);
    for (let i = 0; i < v.length; i++) v[i] = px[i * 4] / 255;
    const at = (x, y) => {
      const fx = clamp(x / res + pad - 0.5, 0, mw - 1.001), fy = clamp(y / res + pad - 0.5, 0, mh - 1.001), i = fx | 0, j = fy | 0, u = fx - i, w = fy - j, p = j * mw + i;
      return (v[p] * (1 - u) + v[p + 1] * u) * (1 - w) + (v[p + mw] * (1 - u) + v[p + mw + 1] * u) * w;
    };
    const m = {
      key: k, res, at,
      /** [值, ∂x, ∂y]（梯度指向形状内部，单位 1/设计像素） */
      sample(x, y) { const h = res; return [at(x, y), (at(x + h, y) - at(x - h, y)) / (2 * h), (at(x, y + h) - at(x, y - h)) / (2 * h)]; },
    };
    maskMemo.set(k, m);
    return m;
  };

  const seedMemo = new Map();
  /** 种子点：三级抖动网格（间距 base、base/2、base/4），细一级只放粗一级没有的点；每点带几项固定随机数。 */
  function seeds(world, base, len, seed) {
    const key = `${world.w}x${world.h}:${base}:${len}:${seed}`;
    if (seedMemo.has(key)) return seedMemo.get(key);
    const r = wk.rng(seed), levels = [];
    for (let lv = 0; lv < 3; lv++) {
      const sp = base / 2 ** lv, arr = [];
      const x0 = -len - 60, x1 = world.w + 60, y0 = -160, y1 = world.h + 160;
      for (let j = 0; y0 + j * sp <= y1; j++) for (let i = 0; x0 + i * sp <= x1; i++) {
        if (lv > 0 && i % 2 === 0 && j % 2 === 0) continue;
        arr.push(x0 + (i + r.range(-0.45, 0.45)) * sp, y0 + (j + r.range(-0.45, 0.45)) * sp, r(), r(), r(), r());
      }
      levels.push(Float32Array.from(arr));
    }
    seedMemo.set(key, levels);
    return levels;
  }

  /** 背景（缓存）：深色（或浅色）径向渐变底，带一层极淡的大尺度斑驳。 */
  F.backdrop = function (ctx, s, pal = F.palette.abyss) {
    const img = C.cached(`flow-bg:${s.W}x${s.H}:${pal.bg}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w * 0.5, h * 0.46, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.6);
      gr.addColorStop(0, pal.bg2); gr.addColorStop(1, pal.bg);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const n = wk.noise(77), sw = Math.ceil(w / 16), sh = Math.ceil(h / 16), sm = C.offscreen(sw, sh), id = sm.ctx.createImageData(sw, sh);
      for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const v = n.fbm2(x / 30, y / 30, 3), p = (y * sw + x) * 4; id.data[p] = id.data[p + 1] = id.data[p + 2] = pal.dark ? 255 : 0; id.data[p + 3] = Math.max(0, v) * 18; }
      sm.ctx.putImageData(id, 0, 0);
      g.imageSmoothingEnabled = true; g.drawImage(sm.canvas, 0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 流线：在可见范围建场网格（含遮罩改向），从种子点积分出每条线，按方向取色、按批描线；可选流光与辉光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} o
   * @param {{cx:number, cy:number, zoom:number}} o.view 机位（世界坐标）
   * @param {{at:(t:number)=>(x:number,y:number)=>number}} o.field `F.field(...)`
   * @param {number} o.t 场的时间（秒，跨镜连续用 s.gt）
   * @param {{mask:object, k:number, edge?:boolean}[]} [o.masks] 隐藏形状与强度 0..1；edge: false 时边缘不用点缀色（如片名的字）
   * @param {number} [o.grow=1] 生长：0..1，生长前沿从左向右扫过，线从种子点向前长出
   * @param {object} [o.pal] 色板
   * @param {number} [o.density=1] 线的密度倍数（0..1 抽稀）
   * @param {number} [o.spacing=26] 粗一级种子间距（设计像素）
   * @param {number} [o.steps=40] 每条线的步数；o.step 每步长度（设计像素，默认 7）
   * @param {number} [o.alpha=0.5] 线的不透明度；o.width 线宽（屏幕设计像素，默认 1.1）
   * @param {number} [o.flowLight=0.5] 流光：沿线移动的亮段数量比例（0 关闭）；o.lightSpeed 设计像素/秒
   * @param {number} [o.glow=0.35] 辉光强度（深色色板）
   * @param {number} [o.hue=0] 取色相位（弧度），整体转动渐变色对应的方向
   */
  F.lines = function (ctx, s, o) {
    const u = s.u, W = s.W, H = s.H, pal = o.pal || F.palette.abyss, v = o.view, z = v.zoom;
    const world = F.world(s), step = o.step ?? 7, N = o.steps ?? 40, len = step * N, SUB = 3, h = step / SUB;
    const sc = z * u, sx = (x) => (x - v.cx) * sc + W / 2, sy = (y) => (y - v.cy) * sc + H / 2;
    const vx0 = v.cx - W / 2 / sc, vx1 = v.cx + W / 2 / sc, vy0 = v.cy - H / 2 / sc, vy1 = v.cy + H / 2 / sc;
    const padY = 150, gx0 = vx0 - len - 40, gx1 = vx1 + 40, gy0 = vy0 - padY, gy1 = vy1 + padY;
    // 1) 场网格（单位向量），遮罩改向在这里算
    const cs = 11 / z, nx = Math.ceil((gx1 - gx0) / cs) + 2, ny = Math.ceil((gy1 - gy0) / cs) + 2;
    const GX = new Float32Array(nx * ny), GY = new Float32Array(nx * ny), GE = new Float32Array(nx * ny), GI = new Float32Array(nx * ny);
    const ang = o.field.at(o.t), masks = (o.masks || []).filter((m) => m.k > 0.001);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = gx0 + i * cs, y = gy0 + j * cs, a = ang(x, y), p = j * nx + i;
      let ux = Math.cos(a), uy = Math.sin(a), edge = 0, inside = 0;
      for (const mk of masks) {
        const [m, mx, my] = mk.mask.sample(x, y), gl = Math.hypot(mx, my);
        if (m < 0.004) continue;
        inside = Math.max(inside, mk.k * smooth(0.45, 0.8, m));
        if (mk.edge !== false) edge = Math.max(edge, mk.k * 4 * m * (1 - m));
        if (gl < 1e-6) continue;
        const qx = mx / gl, qy = my / gl, w = mk.k * clamp(m * 2.4), into = ux * qx + uy * qy;
        if (into > 0) { ux -= qx * into * w; uy -= qy * into * w; }
        // 正对形状时给一个切向分量，避免停住
        const tx = -qy, ty = qx, side = ux * tx + uy * ty >= 0 ? 1 : -1;
        ux += tx * side * w * 0.35 * Math.max(0, into); uy += ty * side * w * 0.35 * Math.max(0, into);
        if (m > 0.5) { ux -= qx * (m - 0.5) * 2 * mk.k; uy -= qy * (m - 0.5) * 2 * mk.k; }
      }
      const l = Math.hypot(ux, uy) || 1;
      GX[p] = ux / l; GY[p] = uy / l; GE[p] = edge; GI[p] = inside;
    }
    const samp = (A, x, y) => {
      const fx = (x - gx0) / cs, fy = (y - gy0) / cs, i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, p = j * nx + i;
      return (A[p] * (1 - a) + A[p + 1] * a) * (1 - b) + (A[p + nx] * (1 - a) + A[p + nx + 1] * a) * b;
    };
    // 2) 种子与级别：放大时细一级的线逐条补进来，保持屏幕上的线密度
    const lv = seeds(world, o.spacing ?? 26, len, o.seed ?? 5);
    const lvA = [1, smooth(1.2, 2.0, z), smooth(2.5, 4.0, z)], dens = o.density ?? 1;
    const grow = o.grow ?? 1, front = -120 + (world.w + len + 420) * grow, ragged = wk.noise((o.seed ?? 5) + 7);
    const frontAt = (y) => (grow >= 1 ? Infinity : front + 160 * ragged.n1(y / 140) - 120);
    const NB = 12, ramps = ramp(pal.stops, NB), hue = o.hue ?? 0;
    const paths = [], P = (b, tier, fc) => { const i = (b * 2 + tier) * 4 + fc; return paths[i] || (paths[i] = new Path2D()); };
    const edgeP = new Path2D(), lightP = new Path2D(), dimP = new Path2D();
    const flowL = o.flowLight ?? 0.5, lsp = o.lightSpeed ?? 110, dec = Math.max(1, Math.round(11 / (h * z)));
    const px = new Float32Array((N * SUB + 1) * 2), pe = new Float32Array(N * SUB + 1), pi = new Float32Array(N * SUB + 1);
    for (let L = 0; L < 3; L++) {
      if (lvA[L] <= 0) continue;
      const S = lv[L];
      for (let q = 0; q < S.length; q += 6) {
        const x0 = S[q], y0 = S[q + 1], r1 = S[q + 2], r2 = S[q + 3], r3 = S[q + 4], r4 = S[q + 5];
        if (x0 < gx0 + 1 || x0 > vx1 + 20 || y0 < gy0 + 1 || y0 > gy1 - 1) continue;
        // 补进来的线按 4 档透明度淡入，不是一下子出现
        const fa = clamp((lvA[L] * dens - r4) / 0.22);
        if (fa <= 0) continue;
        const fc = Math.min(3, Math.ceil(fa * 4) - 1);
        // 生长：前沿到达种子点后，线以前沿的速度向前长出
        const gk = grow >= 1 ? 1 : clamp((front - Math.max(x0, -40) - r1 * 220) / len);
        const nMax = Math.floor(gk * N * SUB * (0.75 + 0.25 * r3)), fy = frontAt(y0);
        if (nMax < 2) continue;
        let x = x0, y = y0, n = 0;
        px[0] = x; px[1] = y; pe[0] = samp(GE, x, y); pi[0] = samp(GI, x, y);
        for (n = 1; n <= nMax; n++) {
          const ax = samp(GX, x, y), ay = samp(GY, x, y);
          const mx = x + ax * h * 0.5, my = y + ay * h * 0.5;
          if (mx < gx0 || mx > gx1 - cs * 2 || my < gy0 || my > gy1 - cs * 2) break;
          const bx = samp(GX, mx, my), by = samp(GY, mx, my);
          x += bx * h; y += by * h;
          if (x < gx0 || x > gx1 - cs * 2 || y < gy0 || y > gy1 - cs * 2 || x > fy) break;
          px[n * 2] = x; px[n * 2 + 1] = y; pe[n] = samp(GE, x, y); pi[n] = samp(GI, x, y);
        }
        const cnt = n;
        if (cnt < 3) continue;
        const tier = r1 > 0.72 ? 1 : 0;
        // 分段取色：每 CH 步一段，颜色按段的方向
        const CH = SUB * 4;
        for (let a = 0; a < cnt - 1; a += CH) {
          const b = Math.min(cnt - 1, a + CH);
          const dx = px[b * 2] - px[a * 2], dy = px[b * 2 + 1] - px[a * 2 + 1];
          const th = Math.atan2(dy, dx), mid = (a + b) >> 1;
          let path;
          if (pi[mid] > 0.3 + r2 * 0.15) { if (pi[mid] > 0.55) continue; path = dimP; }
          else if (pe[mid] > 0.55 + r3 * 0.2) path = edgeP;
          else {
            const cv = clamp(0.5 + 0.5 * Math.sin(th * 1.7 + hue + (r3 - 0.5) * 0.9) * 0.9 + (y0 / world.h - 0.5) * 0.25);
            path = P(Math.round(cv * (NB - 1)), tier, fc);
          }
          path.moveTo(sx(px[a * 2]), sy(px[a * 2 + 1]));
          for (let k = a + dec; k < b; k += dec) path.lineTo(sx(px[k * 2]), sy(px[k * 2 + 1]));
          path.lineTo(sx(px[b * 2]), sy(px[b * 2 + 1]));
        }
        // 流光：一段亮线沿线向前移动
        if (flowL > 0 && r2 < flowL * 0.4 && fc === 3) {
          const total = N * SUB, segN = SUB * 3, pos = ((r3 * 7.3 + (o.t * lsp) / (h * total)) % 1) * (total + segN) - segN;
          const a = Math.max(0, Math.floor(pos)), b = Math.min(cnt - 1, Math.floor(pos + segN));
          if (b - a >= 2 && pi[(a + b) >> 1] < 0.3) { lightP.moveTo(sx(px[a * 2]), sy(px[a * 2 + 1])); for (let k = a + 1; k <= b; k++) lightP.lineTo(sx(px[k * 2]), sy(px[k * 2 + 1])); }
        }
      }
    }
    // 3) 描线
    const lw = (o.width ?? 1.1) * u * (1 + 0.28 * Math.log2(Math.max(1, z))), al = (o.alpha ?? 0.5) / (1 + 0.3 * Math.log2(Math.max(1, z)));
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = pal.dark ? 'lighter' : 'multiply';
    // 线宽 ≤ 1 设备像素时走 Skia 的发丝线快速路径；更宽的部分折成不透明度（观感接近，描线快一倍多）
    const hair = (w) => [Math.min(1, w), Math.max(1, w)];
    paths.forEach((p, i) => { if (!p) return; const fc = i & 3, b = i >> 3, tier = (i >> 2) & 1, [w, k] = hair(lw * (tier ? 1.25 : 0.9)); ctx.strokeStyle = ramps[b]; ctx.globalAlpha = Math.min(1, al * (tier ? 0.95 : 0.55) * k * ((fc + 1) / 4)); ctx.lineWidth = w; ctx.stroke(p); });
    { const [w, k] = hair(lw * 0.8); ctx.strokeStyle = ramps[1]; ctx.globalAlpha = Math.min(1, al * 0.28 * k); ctx.lineWidth = w; ctx.stroke(dimP); }
    ctx.strokeStyle = pal.accent; ctx.globalAlpha = Math.min(1, al * 1.5); ctx.lineWidth = lw * 1.2; ctx.stroke(edgeP);
    ctx.strokeStyle = pal.light; ctx.globalAlpha = Math.min(1, al * 1.3) * (o.lightAlpha ?? 1); ctx.lineWidth = lw * 1.5; ctx.stroke(lightP);
    ctx.restore();
    if (pal.dark && (o.glow ?? 0.35) > 0) F.glow(ctx, s, o.glow ?? 0.35);
  };

  /** 辉光：把整帧缩小、模糊，再以 lighter 叠回（深色底上线条更「亮」）。 */
  F.glow = function (ctx, s, amount = 0.35) {
    const w = Math.ceil(s.W / 6), h = Math.ceil(s.H / 6), g = C.offscreen(w, h);
    g.ctx.filter = `blur(${Math.max(1, 3 * s.u).toFixed(1)}px)`;
    g.ctx.drawImage(ctx.canvas, 0, 0, w, h);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amount; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(g.canvas, 0, 0, s.W, s.H);
    ctx.restore();
  };

  /**
   * 片名：细字重、宽字距，淡入时从模糊到清晰；底下一圈与底色同色的柔光，保证在线条上可读。
   * @param {{text:string, x:number, y:number, size:number, k:number, pal?:object, sub?:string, subSize?:number}} o 屏幕坐标
   */
  F.title = function (ctx, s, o) {
    const k = clamp(o.k ?? 1);
    if (k <= 0) return;
    const pal = o.pal || F.palette.abyss, u = s.u;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '300');
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(o.size * 0.32)}px`;
    ctx.globalAlpha = k * 0.75;
    ctx.shadowColor = pal.bg; ctx.shadowBlur = 28 * u;
    const ox = 'letterSpacing' in ctx ? Math.round(o.size * 0.32) / 2 : 0;
    ctx.fillStyle = pal.bg; ctx.fillText(o.text, o.x + ox, o.y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = k;
    ctx.filter = k < 1 ? `blur(${((1 - k) * 6 * u).toFixed(2)}px)` : 'none';
    ctx.fillStyle = pal.ink; ctx.fillText(o.text, o.x + ox, o.y);
    ctx.filter = 'none';
    if (o.sub) {
      ctx.font = wk.font('JetBrains Mono', Math.round(o.subSize ?? 18 * u));
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(4 * u)}px`;
      ctx.globalAlpha = clamp(k * 1.4 - 0.4) * 0.8;
      ctx.fillStyle = pal.accent; ctx.fillText(o.sub, o.x, o.y + o.size * 0.95);
    }
    ctx.restore();
  };

  /** 画面收边：暗角。 */
  F.finish = function (ctx, s, pal = F.palette.abyss) {
    const img = C.cached(`flow-vig:${s.W}x${s.H}:${pal.bg}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.58);
      gr.addColorStop(0, C.rgba(pal.bg, 0)); gr.addColorStop(1, C.rgba(pal.bg, pal.dark ? 0.75 : 0.5));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };
})();
