/* 暗调纪录 · 风格积木 —— 挂在 wk.darkdoc 下。依赖 wk.c2d（canvas2d）、wk.post（film-post）。
 * 低调、克制的严肃纪录片语言：大面积近黑的青灰暗部，一束窗光照亮局部，体积光里有浮尘；
 * 有质感的物件特写（旧收音机、信封与邮戳、凉掉的茶、钥匙）；慢推轨与焦点转移（Canvas 模糊做景深）；
 * 细的宽字距字幕放在暗部，淡入淡出；轻颗粒与暗角。
 * 约定：长度参数都是已乘 s.u 的像素。画物件的函数接收任意 ctx（可以画进缓存的离屏层，再按景深模糊贴回）。
 */
(function () {
  'use strict';
  const D = (wk.darkdoc = {});
  const TAU = Math.PI * 2;

  /** STYLE.md「2. 色彩」：低饱和的青灰暗部 + 一点偏暖的窗光 */
  D.palette = { black: '#0A0D0F', deep: '#12171A', shadow: '#1E2529', mid: '#343D42', dim: '#5A6266', light: '#C9C3B4', glow: '#E6E0D2', wood: '#2A2522', paper: '#CFC8B8', ink: '#3B4650', type: '#B9BEBD' };
  const P = D.palette;
  const rgba = (hex, a) => wk.c2d.rgba(hex, a);

  /**
   * 墙面：近黑的青灰，靠窗一侧略亮，带极淡的灰泥斑驳。画进 g（适合缓存）。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, w:number, h:number, lx?:number, ly?:number, reach?:number, seed?:number, u:number}} o (lx, ly) 亮处（绝对坐标）
   */
  D.wall = function (g, o) {
    const gr = g.createRadialGradient(o.lx ?? o.x, o.ly ?? o.y, 0, o.lx ?? o.x, o.ly ?? o.y, (o.reach ?? 0.9) * Math.hypot(o.w, o.h));
    gr.addColorStop(0, P.shadow); gr.addColorStop(0.45, P.deep); gr.addColorStop(1, P.black);
    g.fillStyle = gr;
    g.fillRect(o.x, o.y, o.w, o.h);
    const n = wk.noise(o.seed ?? 2), step = 14 * o.u;
    g.save();
    for (let y = o.y; y < o.y + o.h; y += step) for (let x = o.x; x < o.x + o.w; x += step) {
      const v = n.fbm2(x / (260 * o.u), y / (260 * o.u), 3);
      g.fillStyle = v > 0 ? `rgba(120,135,140,${v * 0.035})` : `rgba(0,0,0,${-v * 0.08})`;
      g.fillRect(x, y, step, step);
    }
    g.restore();
  };

  /**
   * 窗：四格窗与窗棂，窗外是发白的冬日天光和几枝光秃的树枝；四周一圈柔光。bright 0..1 调亮度（天光变暗）。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, w:number, h:number, bright?:number, bar?:number, seed?:number, u:number}} o
   */
  D.window = function (g, o) {
    const b = o.bright ?? 1, u = o.u, bar = (o.bar ?? 16) * u;
    g.save();
    const glow = g.createRadialGradient(o.x + o.w / 2, o.y + o.h / 2, Math.min(o.w, o.h) * 0.3, o.x + o.w / 2, o.y + o.h / 2, Math.max(o.w, o.h) * 1.1);
    glow.addColorStop(0, rgba(P.light, 0.22 * b)); glow.addColorStop(1, rgba(P.light, 0));
    g.fillStyle = glow;
    g.fillRect(o.x - o.w, o.y - o.h, o.w * 3, o.h * 3);
    const sky = g.createLinearGradient(0, o.y, 0, o.y + o.h);
    sky.addColorStop(0, P.glow); sky.addColorStop(1, P.light);
    g.globalAlpha = 0.25 + 0.75 * b;
    g.fillStyle = sky;
    g.fillRect(o.x, o.y, o.w, o.h);
    // 窗外的枯枝
    const r = wk.rng(o.seed ?? 5);
    g.strokeStyle = rgba(P.dim, 0.55);
    g.lineCap = 'round';
    const branch = (x, y, a, len, wd, depth) => {
      if (depth <= 0 || len < 6 * u) return;
      const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
      g.lineWidth = wd;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
      branch(x1, y1, a + r.range(-0.6, -0.2), len * r.range(0.6, 0.75), wd * 0.65, depth - 1);
      branch(x1, y1, a + r.range(0.15, 0.55), len * r.range(0.55, 0.72), wd * 0.65, depth - 1);
    };
    g.save();
    g.beginPath(); g.rect(o.x, o.y, o.w, o.h); g.clip();
    branch(o.x + o.w * 0.92, o.y + o.h * 1.05, -2.0, o.h * 0.45, 9 * u, 6);
    branch(o.x + o.w * 0.15, o.y + o.h * 1.1, -1.35, o.h * 0.35, 6 * u, 5);
    g.restore();
    g.globalAlpha = 1;
    // 窗棂与窗框
    g.fillStyle = P.black;
    g.fillRect(o.x + o.w / 2 - bar / 2, o.y, bar, o.h);
    g.fillRect(o.x, o.y + o.h * 0.48 - bar / 2, o.w, bar);
    g.lineWidth = bar * 1.4;
    g.strokeStyle = P.black;
    g.strokeRect(o.x, o.y, o.w, o.h);
    g.restore();
  };

  /**
   * 体积光：一束从窗射下的光（四边形），柔边、由窗向下渐弱，以 screen 叠加。形状按 key 缓存。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{key:string, quad:number[][], alpha?:number, blur?:number, tint?:string}} o quad：窗边两点 + 落点两点（顺序成环）
   */
  D.beam = function (ctx, s, o) {
    const a = o.alpha ?? 1;
    if (a <= 0) return;
    const img = wk.c2d.cached(`dd-beam:${o.key}:${s.W}x${s.H}`, s.W, s.H, (g) => {
      const q = o.quad, gr = g.createLinearGradient(q[0][0], q[0][1], (q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2);
      gr.addColorStop(0, rgba(o.tint || P.light, 0.3)); gr.addColorStop(0.6, rgba(o.tint || P.light, 0.12)); gr.addColorStop(1, rgba(o.tint || P.light, 0.03));
      g.filter = `blur(${(o.blur ?? 26) * s.u}px)`;
      g.fillStyle = gr;
      g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
      // 光里不均匀的条纹（空气里的浓淡）
      g.filter = `blur(${(o.blur ?? 26) * 1.6 * s.u}px)`;
      g.globalCompositeOperation = 'destination-out';
      const r = wk.rng(9);
      for (let i = 0; i < 5; i++) {
        const k = r.range(0.1, 0.9), w = r.range(0.04, 0.1);
        const p0 = [wk.lerp(q[0][0], q[1][0], k), wk.lerp(q[0][1], q[1][1], k)], p1 = [wk.lerp(q[3][0], q[2][0], k), wk.lerp(q[3][1], q[2][1], k)];
        g.strokeStyle = `rgba(0,0,0,${r.range(0.2, 0.45)})`;
        g.lineWidth = w * Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
        g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke();
      }
    });
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = a;
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  };

  /**
   * 浮尘：光束里缓慢漂浮的尘粒，只在 quad 内可见，离光束中线越近越亮，忽明忽暗。t 驱动（纯函数）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{quad:number[][], t:number, n?:number, size?:number, alpha?:number, seed?:number, drift?:number}} o
   */
  D.dust = function (ctx, o) {
    const a0 = o.alpha ?? 1;
    if (a0 <= 0) return;
    const q = o.quad, r = wk.rng(o.seed ?? 4), nz = wk.noise(o.seed ?? 4), n = o.n ?? 90, sz = o.size ?? 2;
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    ctx.save();
    ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const bx = r(), by = r(), ph = r() * 100, rs = r.range(0.5, 1.4), sp = r.range(0.5, 1.2);
      const x = x0 + (x1 - x0) * (((bx + nz.n1(ph + o.t * 0.05 * sp) * 0.08 + o.t * (o.drift ?? 0.004) * sp) % 1 + 1) % 1);
      const y = y0 + (y1 - y0) * (((by + nz.n1(ph + 50 + o.t * 0.04 * sp) * 0.1 - o.t * 0.006 * sp) % 1 + 1) % 1);
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(o.t * 1.3 * sp + ph));
      ctx.globalAlpha = a0 * tw * 0.75;
      ctx.fillStyle = P.glow;
      ctx.beginPath(); ctx.arc(x, y, sz * rs, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 窗格光斑：窗光落在桌面或地面上的四块亮斑（中间隔着窗棂的影子），柔边。map(u, v) 把窗格坐标 (0..1) 映射到落点。
   * @param {CanvasRenderingContext2D} g
   * @param {{map:(u:number,v:number)=>number[], bar?:number, alpha?:number, blur?:number, u:number}} o bar 窗棂占窗宽的比例
   */
  D.patch = function (g, o) {
    const bar = o.bar ?? 0.06, A = o.alpha ?? 0.5;
    g.save();
    g.filter = `blur(${(o.blur ?? 6) * o.u}px)`;
    g.globalCompositeOperation = 'screen';
    g.fillStyle = rgba(P.light, A);
    for (const [ua, ub] of [[0, 0.5 - bar / 2], [0.5 + bar / 2, 1]]) for (const [va, vb] of [[0, 0.48 - bar / 2], [0.48 + bar / 2, 1]]) {
      const pts = [o.map(ua, va), o.map(ub, va), o.map(ub, vb), o.map(ua, vb)];
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    }
    g.restore();
  };

  /**
   * 木纹面：深色木头的长纹与节疤，可按透视（远处变窄）压扁。画进 g。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, w:number, h:number, seed?:number, u:number, tone?:string}} o
   */
  D.wood = function (g, o) {
    const r = wk.rng(o.seed ?? 7), nz = wk.noise(o.seed ?? 7);
    g.save();
    g.beginPath(); g.rect(o.x, o.y, o.w, o.h); g.clip();
    g.fillStyle = o.tone || P.wood;
    g.fillRect(o.x, o.y, o.w, o.h);
    for (let i = 0; i < 110; i++) {
      const y = o.y + r() * o.h, a = r.range(0.04, 0.12), dark = r() < 0.6;
      g.strokeStyle = dark ? `rgba(0,0,0,${a * 1.6})` : `rgba(150,130,110,${a * 0.5})`;
      g.lineWidth = r.range(0.6, 2.4) * o.u;
      g.beginPath();
      for (let x = o.x; x <= o.x + o.w; x += 24 * o.u) { const yy = y + nz.n1(x / (300 * o.u) + i) * 10 * o.u; x === o.x ? g.moveTo(x, yy) : g.lineTo(x, yy); }
      g.stroke();
    }
    g.restore();
  };

  /**
   * 旧收音机（正面，微侧）：木壳圆角、织物喇叭布与竖格栅、带刻度的调谐窗与指针、两只旋钮；
   * 光从左上来：左上沿亮边、正面大半在暗里。画进 g，(x, y) 为左上角，w 为宽（高约 0.64w）。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, w:number, u:number, light?:number, seed?:number}} o light 受光强度 0..1
   */
  D.radio = function (g, o) {
    const w = o.w, h = w * 0.64, x = o.x, y = o.y, L = o.light ?? 1, u = o.u, rr = w * 0.07;
    g.save();
    // 侧面厚度（右侧、更暗）
    g.fillStyle = '#17110E';
    g.beginPath(); g.roundRect(x + w * 0.04, y + h * 0.03, w, h, rr); g.fill();
    // 木壳正面：从左上（受光）到右下（暗）
    const sh = g.createLinearGradient(x, y, x + w * 0.8, y + h);
    sh.addColorStop(0, `rgb(${Math.round(70 + 40 * L)},${Math.round(52 + 30 * L)},${Math.round(40 + 22 * L)})`);
    sh.addColorStop(0.45, '#2B201A'); sh.addColorStop(1, '#130E0B');
    g.fillStyle = sh;
    g.beginPath(); g.roundRect(x, y, w, h, rr); g.fill();
    // 木纹（暗处更淡）
    const r = wk.rng(o.seed ?? 3);
    g.save();
    g.beginPath(); g.roundRect(x, y, w, h, rr); g.clip();
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(0,0,0,${r.range(0.08, 0.2)})`;
      g.lineWidth = r.range(0.8, 2) * u;
      const yy = y + r() * h;
      g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + r.range(-6, 6) * u, x + w * 0.7, yy + r.range(-6, 6) * u, x + w, yy + r.range(-4, 4) * u); g.stroke();
    }
    g.restore();
    // 上沿与左沿的亮边
    g.strokeStyle = `rgba(220,205,180,${0.45 * L})`;
    g.lineWidth = 3 * u;
    g.beginPath(); g.moveTo(x + rr, y + 1.5 * u); g.lineTo(x + w - rr * 1.5, y + 1.5 * u); g.stroke();
    g.beginPath(); g.moveTo(x + 1.5 * u, y + rr); g.lineTo(x + 1.5 * u, y + h * 0.6); g.stroke();
    // 喇叭布与竖格栅
    const gx = x + w * 0.07, gy = y + h * 0.1, gw = w * 0.52, gh = h * 0.8;
    g.fillStyle = '#1A1614';
    g.beginPath(); g.roundRect(gx, gy, gw, gh, w * 0.03); g.fill();
    g.save();
    g.beginPath(); g.roundRect(gx, gy, gw, gh, w * 0.03); g.clip();
    g.fillStyle = 'rgba(120,105,90,0.08)';
    for (let yy = gy; yy < gy + gh; yy += 3 * u) g.fillRect(gx, yy, gw, 1 * u);
    const lg = g.createLinearGradient(gx, gy, gx + gw, gy + gh);
    lg.addColorStop(0, `rgba(200,190,170,${0.12 * L})`); lg.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = lg;
    g.fillRect(gx, gy, gw, gh);
    for (let i = 1; i < 7; i++) {
      const bx = gx + (gw * i) / 7;
      g.fillStyle = '#2E241D'; g.fillRect(bx - w * 0.008, gy, w * 0.016, gh);
      g.fillStyle = `rgba(210,190,160,${0.25 * L})`; g.fillRect(bx - w * 0.008, gy, w * 0.004, gh);
    }
    g.restore();
    // 调谐窗：泛黄的刻度盘、刻度、指针、玻璃反光
    const dx = x + w * 0.65, dy = y + h * 0.12, dw = w * 0.29, dh = h * 0.36;
    g.fillStyle = '#0F0C0A';
    g.beginPath(); g.roundRect(dx - 4 * u, dy - 4 * u, dw + 8 * u, dh + 8 * u, 6 * u); g.fill();
    const dial = g.createLinearGradient(dx, dy, dx + dw, dy + dh);
    dial.addColorStop(0, `rgb(${Math.round(110 + 60 * L)},${Math.round(100 + 52 * L)},${Math.round(80 + 40 * L)})`); dial.addColorStop(1, '#3A342B');
    g.fillStyle = dial;
    g.beginPath(); g.roundRect(dx, dy, dw, dh, 4 * u); g.fill();
    g.strokeStyle = 'rgba(30,24,18,0.8)';
    g.lineWidth = 1.2 * u;
    g.beginPath();
    for (let i = 0; i <= 24; i++) { const tx = dx + dw * 0.08 + (dw * 0.84 * i) / 24, th = i % 4 ? dh * 0.12 : dh * 0.25; g.moveTo(tx, dy + dh * 0.55); g.lineTo(tx, dy + dh * 0.55 - th); }
    g.stroke();
    g.fillStyle = 'rgba(30,24,18,0.75)';
    g.font = wk.font('Noto Sans SC', Math.max(4, Math.round(dh * 0.13)), '500');
    g.textAlign = 'center';
    ['55', '70', '90', '120', '160'].forEach((t, i) => g.fillText(t, dx + dw * 0.08 + (dw * 0.84 * i) / 4, dy + dh * 0.8));
    g.strokeStyle = '#7A2A1E';
    g.lineWidth = 2 * u;
    g.beginPath(); g.moveTo(dx + dw * 0.58, dy + dh * 0.1); g.lineTo(dx + dw * 0.58, dy + dh * 0.9); g.stroke();
    g.fillStyle = `rgba(255,250,235,${0.22 * L})`;
    g.beginPath(); g.moveTo(dx + dw * 0.05, dy); g.lineTo(dx + dw * 0.3, dy); g.lineTo(dx + dw * 0.12, dy + dh); g.lineTo(dx, dy + dh * 0.7); g.fill();
    // 旋钮
    for (const k of [0.71, 0.88]) {
      const kx = x + w * k, ky = y + h * 0.72, kr = w * 0.055;
      g.fillStyle = '#0D0A08';
      g.beginPath(); g.arc(kx + 2 * u, ky + 3 * u, kr, 0, TAU); g.fill();
      const kg = g.createRadialGradient(kx - kr * 0.4, ky - kr * 0.4, kr * 0.1, kx, ky, kr);
      kg.addColorStop(0, `rgb(${Math.round(60 + 60 * L)},${Math.round(50 + 50 * L)},${Math.round(42 + 40 * L)})`); kg.addColorStop(1, '#14100D');
      g.fillStyle = kg;
      g.beginPath(); g.arc(kx, ky, kr, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      g.lineWidth = 1 * u;
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; g.beginPath(); g.moveTo(kx + Math.cos(a) * kr * 0.85, ky + Math.sin(a) * kr * 0.85); g.lineTo(kx + Math.cos(a) * kr, ky + Math.sin(a) * kr); g.stroke(); }
    }
    // 底边的小脚与阴影
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.beginPath(); g.ellipse(x + w * 0.52, y + h + 4 * u, w * 0.55, h * 0.05, 0, 0, TAU); g.fill();
    g.restore();
  };

  /**
   * 信封（平放）：泛黄的纸，左上受光、右下沉进暗里；手写地址（淡墨）、右上角的邮票与邮戳。
   * 画进 g：(x, y) 左上角，w × h；lines 为手写的几行字。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, w:number, h:number, u:number, lines?:string[], mark?:{text:string, date:string}, light?:number, seed?:number}} o
   */
  D.envelope = function (g, o) {
    const { x, y, w, h, u } = o, L = o.light ?? 1;
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(x + 8 * u, y + 10 * u, w, h);
    const pg = g.createLinearGradient(x, y, x + w, y + h);
    pg.addColorStop(0, `rgb(${Math.round(150 + 60 * L)},${Math.round(144 + 56 * L)},${Math.round(128 + 50 * L)})`);
    pg.addColorStop(0.55, '#6F6A60'); pg.addColorStop(1, '#2A2926');
    g.fillStyle = pg;
    g.fillRect(x, y, w, h);
    // 纸纹与旧痕
    const r = wk.rng(o.seed ?? 11);
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,250,235,0.05)'; g.fillRect(x + r() * w, y + r() * h, r.range(1, 3) * u, r.range(6, 30) * u); }
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 2 * u;
    g.beginPath(); g.moveTo(x + w * 0.33, y); g.lineTo(x + w * 0.36, y + h); g.stroke(); // 折痕
    g.restore();
    // 手写地址
    g.fillStyle = 'rgba(40,50,62,0.78)';
    g.textBaseline = 'middle';
    (o.lines ?? []).forEach((t, i) => { g.font = wk.font('Long Cang', Math.round(h * (i === 1 ? 0.13 : 0.085))); g.fillText(t, x + w * (0.12 + i * 0.06), y + h * (0.42 + i * 0.17)); });
    // 邮票
    const sw = w * 0.13, sh2 = sw * 1.22, sx = x + w - sw - w * 0.06, sy = y + h * 0.09;
    D.stamp(g, { x: sx, y: sy, w: sw, h: sh2, u, light: L });
    if (o.mark) D.postmark(g, { x: sx - sw * 0.05, y: sy + sh2 * 0.72, r: sw * 0.62, text: o.mark.text, date: o.mark.date, u });
    g.restore();
  };

  /** 邮票：齿孔边、双色印的松与远山、面值。 */
  D.stamp = function (g, o) {
    const { x, y, w, h, u } = o, L = o.light ?? 1, hole = w * 0.045;
    g.save();
    g.fillStyle = `rgb(${Math.round(170 + 40 * L)},${Math.round(165 + 38 * L)},${Math.round(150 + 34 * L)})`;
    // 齿孔：在邮票边上挖出半圆（奇偶填充 + 裁到邮票内，孔里露出下面的信封）
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.beginPath(); g.rect(x, y, w, h);
    for (let i = 0; i <= 10; i++) for (const [px, py] of [[x + (w * i) / 10, y], [x + (w * i) / 10, y + h], [x, y + (h * i) / 10], [x + w, y + (h * i) / 10]]) { g.moveTo(px + hole, py); g.arc(px, py, hole, 0, TAU); }
    g.fill('evenodd');
    g.restore();
    const ix = x + w * 0.12, iy = y + h * 0.1, iw = w * 0.76, ih = h * 0.66;
    g.fillStyle = '#5E6C70';
    g.fillRect(ix, iy, iw, ih);
    g.fillStyle = '#8D9A9B';
    g.beginPath(); g.moveTo(ix, iy + ih * 0.7); g.lineTo(ix + iw * 0.35, iy + ih * 0.35); g.lineTo(ix + iw * 0.55, iy + ih * 0.55); g.lineTo(ix + iw * 0.8, iy + ih * 0.3); g.lineTo(ix + iw, iy + ih * 0.5); g.lineTo(ix + iw, iy + ih); g.lineTo(ix, iy + ih); g.fill();
    g.fillStyle = '#2C3437';
    const tx = ix + iw * 0.3, ty = iy + ih;
    g.fillRect(tx - iw * 0.02, ty - ih * 0.25, iw * 0.04, ih * 0.25);
    for (let k = 0; k < 4; k++) { const ww = iw * (0.28 - k * 0.055), yy = ty - ih * (0.2 + k * 0.16); g.beginPath(); g.moveTo(tx - ww, yy); g.lineTo(tx, yy - ih * 0.2); g.lineTo(tx + ww, yy); g.fill(); }
    g.fillStyle = '#3A4246';
    g.font = wk.font('Noto Sans SC', Math.max(4, Math.round(h * 0.12)), '700');
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillText('8分', ix, y + h * 0.93);
    g.restore();
  };

  /** 邮戳：双圈、圈里弧形排的地名、中间横栏日期，右侧几道波浪注销线；油墨不匀。(x, y) 为圆心、r 为外圈半径。 */
  D.postmark = function (g0, o) {
    const r = o.r, pad = r * 1.4, lw = r * 4.8 + pad, lh = r * 2.6 + pad, rng = wk.rng(21);
    // 先画在单独的离屏层上（油墨不匀要挖掉一些墨，不能挖穿下面的信封）
    const layer = wk.c2d.offscreen(Math.ceil(lw), Math.ceil(lh)), g = layer.ctx, x = pad / 2 + r * 1.3, y = lh / 2;
    g.save();
    g.strokeStyle = 'rgba(28,34,44,0.7)';
    g.fillStyle = 'rgba(28,34,44,0.75)';
    g.lineWidth = r * 0.05;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.lineWidth = r * 0.03;
    g.beginPath(); g.arc(x, y, r * 0.8, 0, TAU); g.stroke();
    g.fillRect(x - r * 0.8, y - r * 0.2, r * 1.6, r * 0.03);
    g.fillRect(x - r * 0.8, y + r * 0.18, r * 1.6, r * 0.03);
    g.font = wk.font('Noto Sans SC', Math.round(r * 0.2), '700');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(o.date, x, y);
    const chars = [...o.text], span = 1.6;
    chars.forEach((c, i) => {
      const a = -Math.PI / 2 - span / 2 + (span * (i + 0.5)) / chars.length;
      g.save(); g.translate(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); g.rotate(a + Math.PI / 2); g.fillText(c, 0, 0); g.restore();
    });
    g.lineWidth = r * 0.045;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      for (let i = 0; i <= 30; i++) { const px = x + r * 1.15 + i * r * 0.09, py = y - r * 0.5 + k * r * 0.33 + Math.sin(i * 0.7) * r * 0.07; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
    }
    // 油墨不匀：随机挖掉一些
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(0,0,0,${rng.range(0.2, 0.7)})`; g.beginPath(); g.arc(x + rng.range(-1.3, 4) * r, y + rng.range(-1.1, 1.1) * r, rng.range(0.02, 0.09) * r, 0, TAU); g.fill(); }
    g.restore();
    g0.drawImage(layer.canvas, o.x - x, o.y - y);
  };

  /** 一杯凉掉的茶：带碟子的白瓷杯，茶面是一片暗色的椭圆、没有热气；左侧受光。(x, y) 为杯底中点。 */
  D.cup = function (g, o) {
    const { x, y, w, u } = o, L = o.light ?? 1, h = w * 0.72;
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.beginPath(); g.ellipse(x + w * 0.1, y + w * 0.08, w * 0.95, w * 0.2, 0, 0, TAU); g.fill();
    const lit = (a) => { const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, `rgba(${Math.round(130 + 70 * L)},${Math.round(128 + 66 * L)},${Math.round(120 + 60 * L)},${a})`); gr.addColorStop(0.55, `rgba(60,64,64,${a})`); gr.addColorStop(1, `rgba(20,22,23,${a})`); return gr; };
    g.fillStyle = lit(1);
    g.beginPath(); g.ellipse(x, y, w * 0.85, w * 0.17, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(x - w * 0.5, y - h); g.bezierCurveTo(x - w * 0.5, y - h * 0.2, x - w * 0.3, y, x, y); g.bezierCurveTo(x + w * 0.3, y, x + w * 0.5, y - h * 0.2, x + w * 0.5, y - h); g.closePath(); g.fill();
    g.strokeStyle = lit(1);
    g.lineWidth = w * 0.08;
    g.beginPath(); g.ellipse(x + w * 0.58, y - h * 0.6, w * 0.16, h * 0.22, 0, -1.4, 1.4); g.stroke();
    g.fillStyle = '#2B2F2F';
    g.beginPath(); g.ellipse(x, y - h, w * 0.5, w * 0.12, 0, 0, TAU); g.fill();
    g.fillStyle = '#241A12';
    g.beginPath(); g.ellipse(x, y - h + w * 0.015, w * 0.44, w * 0.095, 0, 0, TAU); g.fill();
    g.fillStyle = `rgba(230,220,200,${0.18 * L})`;
    g.beginPath(); g.ellipse(x - w * 0.18, y - h + w * 0.01, w * 0.12, w * 0.025, 0, 0, TAU); g.fill();
    g.restore();
  };

  /** 一串钥匙：一只铁环、两把旧钥匙，只有边缘几道冷光。 */
  D.keys = function (g, o) {
    const { x, y, s: sc, u } = o, L = o.light ?? 1;
    g.save();
    g.translate(x, y);
    g.scale(sc, sc);
    g.strokeStyle = '#3C4447';
    g.lineWidth = 5;
    g.beginPath(); g.ellipse(0, 0, 34, 28, 0.3, 0, TAU); g.stroke();
    g.strokeStyle = `rgba(200,200,190,${0.4 * L})`;
    g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(0, 0, 34, 28, 0.3, 3.4, 4.6); g.stroke();
    for (const [a, len] of [[0.5, 120], [1.1, 100]]) {
      g.save(); g.rotate(a); g.translate(30, 0);
      g.fillStyle = '#2E3436';
      g.beginPath(); g.arc(14, 0, 16, 0, TAU); g.fill();
      g.fillStyle = '#12171A'; g.beginPath(); g.arc(10, 0, 5, 0, TAU); g.fill();
      g.fillStyle = '#2E3436';
      g.fillRect(28, -4, len - 28, 8);
      g.fillRect(len - 26, 4, 8, 10); g.fillRect(len - 12, 4, 6, 7);
      g.fillStyle = `rgba(210,205,190,${0.45 * L})`; g.fillRect(28, -4, len - 28, 1.5);
      g.restore();
    }
    g.restore();
  };

  /**
   * 按景深模糊贴图：把缓存好的层（物件或整幅）以 blur 像素的模糊画到 ctx。
   * @param {CanvasRenderingContext2D} ctx
   * @param {CanvasImageSource} img
   * @param {number} blur
   * @param {number} [x] @param {number} [y] @param {number} [w] @param {number} [h]
   */
  D.focus = function (ctx, img, blur, x = 0, y = 0, w, h) {
    ctx.save();
    if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(2)}px)`;
    ctx.drawImage(img, x, y, w ?? img.width, h ?? img.height);
    ctx.restore();
  };

  /**
   * 字幕：细的无衬线、字距宽，淡入淡出（k 0→1→0 由调用方给 alpha）。返回字宽。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, alpha?:number, tracking?:number, weight?:string, color?:string, align?:'left'|'center'|'right'}} o
   * @returns {number}
   */
  D.caption = function (ctx, text, o) {
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), o.weight || '300');
    const tr = (o.tracking ?? 0.42) * o.size, chars = [...text], ws = chars.map((c) => ctx.measureText(c).width);
    const total = ws.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    ctx.globalAlpha = wk.clamp(o.alpha ?? 1);
    ctx.fillStyle = o.color || P.type;
    ctx.textBaseline = 'middle';
    let x = o.align === 'center' ? o.x - total / 2 : o.align === 'right' ? o.x - total : o.x;
    chars.forEach((c, i) => { ctx.fillText(c, x, o.y); x += ws[i] + tr; });
    ctx.restore();
    return total;
  };

  /** 收尾（每帧最后一句）：去一点饱和、轻颗粒、较重的暗角。 */
  D.finish = function (ctx, s, o = {}) {
    wk.post.tone(ctx, s, { mode: 'none', saturate: o.saturate ?? 0.82 });
    wk.post.grain(ctx, s, { amount: o.grain ?? 0.14, size: 1.6 });
    wk.post.vignette(ctx, s, { amount: o.vignette ?? 0.6, inner: 0.25 });
  };
})();
