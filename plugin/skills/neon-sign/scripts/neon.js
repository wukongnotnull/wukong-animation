/* 霓虹招牌 · 风格积木 —— 挂在 wk.neon 下。依赖 wk.c2d、wk.post（film-post）。
 * 夜里砖墙上的霓虹灯管招牌：缓存的砖墙与湿地面；灯管是等粗的圆管（白芯 + 彩色管身 + 近处光晕），
 * 墙面被灯光按砖的明暗照亮（大范围柔光）；没点亮时是暗淡的玻璃管、电极护套、支架与电线；
 * 湿地面上有压扁、带波纹的倒影。画面只由 t 决定：每帧新建离屏层，不跨帧累积。
 *
 * 一帧的写法：
 *   const F = wk.neon.begin(ctx, s, view);   // 取景 { cx, cy, zoom }（世界坐标 = 1 倍取景时的屏幕坐标）
 *   wk.neon.wall(F); wk.neon.ground(F); wk.neon.plate(F, {...});   // 底层（直接画在主画布）
 *   wk.neon.text(F, '营业中', {...}); wk.neon.tube(F, strokes, {...}); // 灯管：暗玻璃画在主画布，亮的部分进光层
 *   wk.neon.finish(F, { t });                 // 合成：墙面受光 → 倒影 → 光晕 → 灯管 → 前景支架 → 颗粒暗角
 * 长度参数都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const N = (wk.neon = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  N.palette = {
    night: '#07070C', brick: '#8A4434', mortar: '#3A3532', curb: '#4A4A4E', ground: '#0B0B10',
    plate: '#1B1D23', metal: '#7A7F88', cable: '#050506', glass: '#2C2A31',
    pink: '#FF3E9E', cyan: '#2CEBFF', warm: '#FFC27A', core: '#FFF7FB', red: '#FF3B2F',
  };
  const P = N.palette;

  const rgbOf = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  /** 两个 #rrggbb 颜色按 k 混合，返回 rgb(...)。 */
  N.mix = function (a, b, k) {
    const A = rgbOf(a), B = rgbOf(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
  };
  const rgba = (h, a) => C.rgba(h, a);

  // ───────────────────────── 时间函数（点亮、接触不良、电流起伏） ─────────────────────────

  /**
   * 点亮：t0 之前为 0；通电瞬间先闪一下（约 0.05 秒半亮、0.04 秒回暗），再在 dur 秒内升到全亮。
   * @param {number} t @param {number} t0 @param {number} [dur=0.25]
   * @returns {number} 0..1
   */
  N.ignite = function (t, t0, dur = 0.25) {
    const x = t - t0;
    if (x < 0) return 0;
    if (x < 0.05) return 0.5;
    if (x < 0.09) return 0.12;
    return Math.min(1, 0.35 + (0.65 * (x - 0.09)) / dur);
  };

  /**
   * 接触不良：t0 起按 pattern 交替亮 / 灭（秒），之后像 ignite 一样稳住。
   * 默认两次短亮再稳住，约 0.7 秒内闪两下（光敏安全：只用于一小块灯管）。
   * @param {number} t @param {number} t0 @param {number[]} [pattern] [亮, 灭, 亮, 灭, …]
   * @returns {number} 0..1
   */
  N.flicker = function (t, t0, pattern = [0.12, 0.2, 0.08, 0.3]) {
    let x = t - t0;
    if (x < 0) return 0;
    for (let i = 0; i < pattern.length; i++) {
      if (x < pattern[i]) return i % 2 ? 0.06 : 0.85;
      x -= pattern[i];
    }
    return N.ignite(x, 0, 0.18);
  };

  /** 电流起伏：亮着的灯管极轻的明暗呼吸（±3%），seed 区分每根管。 */
  N.hum = function (t, seed = 1) {
    const n = wk.noise(seed + 400);
    return 0.97 + 0.03 * n.n1(t * 2.3 + seed * 7.1);
  };

  /** 追逐灯：n 节依次亮起（step 秒一节），返回第 i 节的亮度（亮的节 1，其余 lo）。 */
  N.chase = function (t, t0, i, n, step = 0.35, lo = 0.1) {
    if (t < t0) return 0;
    const k = Math.floor((t - t0) / step) % (n + 1);
    return k === i || k === n ? 1 : lo;
  };

  // ───────────────────────── 帧与取景 ─────────────────────────

  /**
   * 开一帧：建立取景变换与本帧的离屏层（光层、灯管层、前景层）。每帧新建，不复用画布。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{cx:number, cy:number, zoom:number}} [view] 世界坐标中的取景中心与倍数
   * @returns {object} 帧对象 F
   */
  N.begin = function (ctx, s, view) {
    const v = view || { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
    const mk = () => C.offscreen(s.W, s.H);
    const F = { ctx, s, v, u: s.u, light: mk(), sharp: mk(), front: mk(), ground: 0.82 * s.H };
    F.apply = (c) => c.setTransform(v.zoom, 0, 0, v.zoom, s.W / 2 - v.cx * v.zoom, s.H / 2 - v.cy * v.zoom);
    F.apply(F.light.ctx); F.apply(F.sharp.ctx); F.apply(F.front.ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = P.night;
    ctx.fillRect(0, 0, s.W, s.H);
    F.apply(ctx);
    return F;
  };

  /** 两个取景按 k 插值（倍数按对数插值，推拉匀速）。 */
  N.blend = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };

  // ───────────────────────── 底层：砖墙、湿地面、金属板、电线 ─────────────────────────

  function bricks(g, s, seed, G) {
    const u = s.u, W = s.W, r = wk.rng(seed * 31 + 5), n = wk.noise(seed);
    g.fillStyle = P.mortar;
    g.fillRect(0, 0, W, G);
    const bh = 40 * u, bw = 124 * u, m = 7 * u;
    const base = rgbOf(P.brick);
    for (let row = 0, y = 0; y < G; row++, y += bh + m) {
      const off = row % 2 ? -bw / 2 - m / 2 : 0;
      for (let x = off; x < W; x += bw + m) {
        let L = 1 + r.range(-0.2, 0.18) + n.n2(x / (520 * u), y / (300 * u)) * 0.16;
        if (r() < 0.08) L *= 0.62;
        const tint = r.range(-12, 12);
        g.fillStyle = `rgb(${Math.round(base[0] * L + tint)},${Math.round(base[1] * L + tint * 0.4)},${Math.round(base[2] * L)})`;
        const jx = r.range(-1, 1) * u, jy = r.range(-1, 1) * u;
        g.beginPath(); g.roundRect(x + jx, y + jy, bw, bh, 4 * u); g.fill();
        for (let k = 0; k < 22; k++) {
          g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,225,205,0.08)';
          const d = r.range(1.5, 4.5) * u;
          g.fillRect(x + r() * bw, y + r() * bh, d, d * r.range(0.5, 1));
        }
        g.fillStyle = 'rgba(255,225,205,0.10)'; g.fillRect(x + 3 * u, y + jy, bw - 6 * u, 2.5 * u);
        g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x + 3 * u, y + bh - 4 * u + jy, bw - 6 * u, 4 * u);
        if (r() < 0.35) { g.fillStyle = P.mortar; g.beginPath(); g.arc(x + (r() < 0.5 ? 0 : bw), y + r() * bh, r.range(3, 8) * u, 0, TAU); g.fill(); }
      }
    }
    // 水渍：从上往下的暗色竖条
    for (let i = 0; i < 46; i++) {
      const x = r() * W, w = r.range(10, 46) * u, h = r.range(0.15, 0.6) * G, y0 = r.range(-0.1, 0.4) * G;
      const gr = g.createLinearGradient(0, y0, 0, y0 + h);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, `rgba(0,0,0,${r.range(0.1, 0.25)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x, y0, w, h);
    }
    // 夜色：整体压暗，左上一点冷色路灯余光
    g.fillStyle = 'rgba(6,7,14,0.8)'; g.fillRect(0, 0, W, G);
    const amb = g.createRadialGradient(0.05 * W, -0.1 * G, 0, 0.05 * W, -0.1 * G, 1.1 * W);
    amb.addColorStop(0, 'rgba(70,95,150,0.16)'); amb.addColorStop(1, 'rgba(70,95,150,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = amb; g.fillRect(0, 0, W, G);
    g.globalCompositeOperation = 'source-over';
    // 墙根：水泥踢脚
    const kh = 0.035 * s.H;
    g.fillStyle = '#17171B'; g.fillRect(0, G - kh, W, kh);
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, G - kh, W, 2 * u);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r.range(0.2, 0.5)})`; g.fillRect(r() * W, G - kh + r() * kh, 2 * u, 2 * u); }
  }

  /**
   * 砖墙（缓存，1.5 倍分辨率）：深色红砖错缝、灰缝、斑点与缺角、水渍，夜色压暗，墙根水泥踢脚。
   * @param {object} F 帧对象
   * @param {{seed?:number}} [o]
   */
  N.wall = function (F, o = {}) {
    const s = F.s, Q = 1.5, seed = o.seed ?? 1, G = F.ground;
    const img = C.cached(`neon-wall:${s.W}x${s.H}:${seed}:${G}`, s.W * Q, G * Q, (g) => { g.scale(Q, Q); bricks(g, s, seed, G); });
    F.ctx.drawImage(img, 0, 0, s.W, G);
  };

  /** 湿地面上的水洼遮罩（缓存）：白色不透明处是积水。 */
  function puddles(s, G, seed) {
    const h = s.H - G;
    return C.cached(`neon-puddle:${s.W}x${s.H}:${seed}`, Math.ceil(s.W / 6), Math.ceil(h / 6), (g, w, hh) => {
      const n = wk.noise(seed + 9), img = g.createImageData(w, hh);
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
        const v = n.fbm2((x * 6) / (260 * s.u), (y * 6) / (70 * s.u), 3) + 0.12 * (y / hh);
        const a = wk.smoothstep(0.02, 0.16, v);
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
      g.putImageData(img, 0, 0);
    });
  }

  /**
   * 湿地面（缓存）：人行道深色地砖与砖缝（近大远小）、粗颗粒，积水处更黑更亮滑。
   * @param {object} F
   * @param {{seed?:number}} [o]
   */
  N.ground = function (F, o = {}) {
    const s = F.s, G = F.ground, h = s.H - G, seed = o.seed ?? 2;
    const img = C.cached(`neon-ground:${s.W}x${s.H}:${seed}`, s.W, h, (g, w) => {
      const u = s.u, r = wk.rng(seed * 17);
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#101015'); gr.addColorStop(1, '#08080B');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r.range(0.02, 0.07)})` : `rgba(0,0,0,${r.range(0.2, 0.5)})`; const d = r.range(1, 3) * u; g.fillRect(r() * w, r() * h, d, d); }
      // 地砖缝：横缝近疏远密，竖缝向远处收拢
      g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3 * u;
      for (let k = 1; k < 7; k++) { const y = h * Math.pow(k / 7, 1.6); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (let k = -8; k <= 8; k++) { const x0 = w / 2 + k * 0.09 * w, x1 = w / 2 + k * 0.16 * w; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1, h); g.stroke(); }
      // 积水：更暗、略偏冷
      const m = puddles(s, G, seed);
      const pl = C.offscreen(w, h);
      pl.ctx.drawImage(m, 0, 0, w, h);
      pl.ctx.globalCompositeOperation = 'source-in';
      pl.ctx.fillStyle = 'rgba(4,5,10,0.75)'; pl.ctx.fillRect(0, 0, w, h);
      g.drawImage(pl.canvas, 0, 0);
    });
    F.ctx.drawImage(img, 0, G);
  };

  /**
   * 招牌底板：深色金属板，投影、斜面高光、拉丝细纹与四角螺栓。灯管固定在它上面。
   * @param {object} F
   * @param {{x:number, y:number, w:number, h:number, r?:number, color?:string, bolts?:boolean, seed?:number}} o
   */
  N.plate = function (F, o) {
    const c = F.ctx, u = F.u, r = o.r ?? 14 * u, col = o.color || P.plate, rr = wk.rng(o.seed ?? 3);
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.beginPath(); c.roundRect(o.x + 10 * u, o.y + 16 * u, o.w, o.h, r); c.fill();
    const gr = c.createLinearGradient(0, o.y, 0, o.y + o.h);
    gr.addColorStop(0, N.mix(col, '#FFFFFF', 0.05)); gr.addColorStop(1, N.mix(col, '#000000', 0.35));
    c.fillStyle = gr;
    c.beginPath(); c.roundRect(o.x, o.y, o.w, o.h, r); c.fill();
    c.clip();
    c.lineWidth = 1 * u;
    for (let i = 0; i < 90; i++) {
      const y = o.y + rr() * o.h;
      c.strokeStyle = rr() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.18)';
      c.beginPath(); c.moveTo(o.x + rr() * o.w * 0.3, y); c.lineTo(o.x + o.w * (0.6 + rr() * 0.4), y + rr.range(-1, 1) * u); c.stroke();
    }
    c.restore();
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2 * u;
    c.beginPath(); c.roundRect(o.x + 2 * u, o.y + 2 * u, o.w - 4 * u, o.h - 4 * u, r); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 3 * u;
    c.beginPath(); c.roundRect(o.x, o.y, o.w, o.h, r); c.stroke();
    c.restore();
    if (o.bolts !== false) {
      const m = 22 * u;
      for (const [x, y] of [[o.x + m, o.y + m], [o.x + o.w - m, o.y + m], [o.x + m, o.y + o.h - m], [o.x + o.w - m, o.y + o.h - m]]) N.bolt(F, x, y, 7 * u);
    }
  };

  /** 螺栓：圆头、高光与十字槽。 */
  N.bolt = function (F, x, y, r) {
    const c = F.ctx;
    c.save();
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r);
    g.addColorStop(0, '#9AA0A8'); g.addColorStop(1, '#2A2D33');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = r * 0.25;
    c.beginPath(); c.moveTo(x - r * 0.55, y); c.lineTo(x + r * 0.55, y); c.stroke();
    c.restore();
  };

  /**
   * 电线：两端之间下垂的黑色软线（二次曲线），带一道细高光。
   * @param {object} F
   * @param {number[]} a 起点 [x, y] @param {number[]} b 终点 [x, y]
   * @param {{sag?:number, width?:number}} [o] sag 下垂量（像素）
   */
  N.cable = function (F, a, b, o = {}) {
    const c = F.ctx, u = F.u, w = o.width ?? 5 * u, sag = o.sag ?? 40 * u;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag * 2;
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = w;
    c.beginPath(); c.moveTo(a[0] + 4 * u, a[1] + 7 * u); c.quadraticCurveTo(mx + 4 * u, my + 7 * u, b[0] + 4 * u, b[1] + 7 * u); c.stroke();
    c.strokeStyle = P.cable; c.lineWidth = w;
    c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, b[0], b[1]); c.stroke();
    c.strokeStyle = 'rgba(160,170,200,0.16)'; c.lineWidth = w * 0.25;
    c.beginPath(); c.moveTo(a[0], a[1] - w * 0.25); c.quadraticCurveTo(mx, my - w * 0.25, b[0], b[1] - w * 0.25); c.stroke();
    c.restore();
  };

  /**
   * 线管：贴墙的金属穿线管（折线），每隔一段一个管卡。
   * @param {object} F
   * @param {number[][]} pts @param {{width?:number}} [o]
   */
  N.conduit = function (F, pts, o = {}) {
    const c = F.ctx, u = F.u, w = o.width ?? 12 * u;
    c.save();
    c.lineJoin = 'round'; c.lineCap = 'butt';
    const path = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); };
    c.translate(5 * u, 8 * u); path(); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = w; c.stroke();
    c.translate(-5 * u, -8 * u); path(); c.strokeStyle = '#3B3F46'; c.lineWidth = w; c.stroke();
    path(); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = w * 0.22; c.stroke();
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
      for (let d = 90 * u; d < L - 40 * u; d += 180 * u) {
        c.save(); c.translate(x0 + Math.cos(a) * d, y0 + Math.sin(a) * d); c.rotate(a);
        c.fillStyle = '#5A5F68'; c.fillRect(-4 * u, -w * 0.85, 8 * u, w * 1.7);
        c.restore();
      }
    }
    c.restore();
  };

  /**
   * 变压器盒：金属盒、散热缝、黄色警示三角与标签；on 时右上角红色指示灯亮（进光层）。
   * @param {object} F
   * @param {{x:number, y:number, w:number, h:number, label?:string, on?:number}} o
   */
  N.box = function (F, o) {
    const c = F.ctx, u = F.u;
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(o.x + 8 * u, o.y + 12 * u, o.w, o.h);
    const g = c.createLinearGradient(o.x, 0, o.x + o.w, 0);
    g.addColorStop(0, '#3A3E46'); g.addColorStop(1, '#1E2126');
    c.fillStyle = g; c.beginPath(); c.roundRect(o.x, o.y, o.w, o.h, 6 * u); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2 * u; c.stroke();
    c.fillStyle = '#121418';
    for (let i = 0; i < 5; i++) c.fillRect(o.x + o.w * 0.18, o.y + o.h * (0.52 + i * 0.08), o.w * 0.64, 3 * u);
    const tx = o.x + o.w / 2, ty = o.y + o.h * 0.26, ts = o.w * 0.22;
    c.fillStyle = '#8A7420'; c.beginPath(); c.moveTo(tx, ty - ts); c.lineTo(tx + ts, ty + ts * 0.7); c.lineTo(tx - ts, ty + ts * 0.7); c.closePath(); c.fill();
    c.fillStyle = '#15120A'; c.font = wk.font('Noto Sans SC', Math.round(ts * 0.9), '900'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', tx, ty + ts * 0.15);
    if (o.label) { c.fillStyle = 'rgba(200,200,210,0.55)'; c.font = wk.font('Noto Sans SC', Math.round(13 * u), '700'); c.fillText(o.label, tx, o.y + o.h * 0.44); }
    c.restore();
    N.lamp(F, o.x + o.w - 10 * u, o.y + 10 * u, 4 * u, P.red, o.on ?? 0);
  };

  /** 指示灯：一个小亮点（暗时是深红玻璃）。 */
  N.lamp = function (F, x, y, r, color, on) {
    const c = F.ctx;
    c.save(); c.fillStyle = N.mix(color, '#000000', 0.75); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
    if (on > 0) for (const L of [F.light.ctx, F.sharp.ctx]) {
      L.save(); L.globalAlpha = on; L.fillStyle = L === F.light.ctx ? color : N.mix(color, '#FFFFFF', 0.5);
      L.beginPath(); L.arc(x, y, r * (L === F.light.ctx ? 1.6 : 1), 0, TAU); L.fill(); L.restore();
    }
  };

  /**
   * 吊链：a 到 b 之间一串交替的扁环。
   * @param {object} F @param {number[]} a @param {number[]} b @param {{link?:number}} [o]
   */
  N.chain = function (F, a, b, o = {}) {
    const c = F.ctx, u = F.u, L = o.link ?? 14 * u, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    c.save();
    c.translate(a[0], a[1]); c.rotate(ang);
    for (let i = 0, x = 0; x < d; i++, x += L * 0.72) {
      c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 3.2 * u;
      if (i % 2) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + L, 0); c.stroke(); c.strokeStyle = '#6E737C'; c.lineWidth = 2 * u; c.stroke(); }
      else { c.beginPath(); c.ellipse(x + L / 2, 0, L / 2, L * 0.28, 0, 0, TAU); c.stroke(); c.strokeStyle = '#8C919A'; c.lineWidth = 1.8 * u; c.stroke(); }
    }
    c.restore();
  };

  /**
   * 店门：门框、深色木门与竖向木纹、磨砂玻璃窗与门把手；on 时窗里透出暖光（进光层，地面会有倒影）。
   * @param {object} F @param {{x:number, y:number, w:number, h:number, on?:number}} o
   */
  N.door = function (F, o) {
    const c = F.ctx, u = F.u, r = wk.rng(41), on = o.on ?? 0;
    c.save();
    c.fillStyle = '#0B0B0E'; c.fillRect(o.x - 14 * u, o.y - 14 * u, o.w + 28 * u, o.h + 14 * u);
    c.fillStyle = '#1C1511'; c.fillRect(o.x, o.y, o.w, o.h);
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2 * u;
    for (let i = 0; i < 26; i++) { const x = o.x + r() * o.w; c.beginPath(); c.moveTo(x, o.y); c.lineTo(x + r.range(-3, 3) * u, o.y + o.h); c.stroke(); }
    const wx = o.x + o.w * 0.16, wy = o.y + o.h * 0.1, ww = o.w * 0.68, wh = o.h * 0.36;
    c.fillStyle = N.mix('#2A2622', P.warm, 0.06 + 0.3 * on); c.fillRect(wx, wy, ww, wh);
    c.strokeStyle = '#0C0A08'; c.lineWidth = 6 * u; c.strokeRect(wx, wy, ww, wh);
    c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
    c.fillStyle = '#7C736A'; c.beginPath(); c.roundRect(o.x + o.w * 0.8, o.y + o.h * 0.55, 8 * u, 46 * u, 4 * u); c.fill();
    c.restore();
    if (on > 0) {
      const L = F.light.ctx;
      L.save(); L.globalAlpha = on * 0.55; L.fillStyle = P.warm; L.fillRect(wx, wy, ww, wh); L.restore();
      const S = F.sharp.ctx;
      S.save(); S.globalAlpha = on * 0.75;
      const g = S.createLinearGradient(0, wy, 0, wy + wh);
      g.addColorStop(0, N.mix(P.warm, '#FFFFFF', 0.3)); g.addColorStop(1, N.mix(P.warm, '#6A3A10', 0.4));
      S.fillStyle = g; S.fillRect(wx + 3 * u, wy + 3 * u, ww / 2 - 6 * u, wh - 6 * u); S.fillRect(wx + ww / 2 + 3 * u, wy + 3 * u, ww / 2 - 6 * u, wh - 6 * u);
      S.restore();
    }
  };

  // ───────────────────────── 灯管 ─────────────────────────

  /** 折线 → 圆角路径（弯管处按半径 r 圆角，像真正烧弯的玻璃管）。 */
  function bentPath(pts, closed, r) {
    const p = new Path2D();
    const n = pts.length;
    if (n < 2) return p;
    if (!closed) {
      p.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n - 1; i++) p.arcTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.min(r, segHalf(pts[i - 1], pts[i]), segHalf(pts[i], pts[i + 1])));
      p.lineTo(pts[n - 1][0], pts[n - 1][1]);
    } else {
      const m = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
      p.moveTo(m[0], m[1]);
      for (let i = 1; i <= n; i++) {
        const a = pts[i % n], b = pts[(i + 1) % n], z = pts[(i - 1 + n) % n];
        p.arcTo(a[0], a[1], b[0], b[1], Math.min(r, segHalf(z, a), segHalf(a, b)));
      }
      p.closePath();
    }
    return p;
  }
  const segHalf = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;

  /** 几何形点列：圆弧（a0→a1）、星形、波浪线、圆角矩形。用于拼灯管图形。 */
  N.arcPts = (cx, cy, r, a0, a1, n = 24, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; });
  N.starPts = (cx, cy, r, inner = 0.45, n = 5, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const rr = i % 2 ? r * inner : r, a = rot + (i / (n * 2)) * TAU; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; });
  N.wavePts = (x0, y0, x1, y1, amp, cycles, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), w = Math.sin(k * cycles * TAU) * amp; return [x0 + dx * k - (dy / L) * w, y0 + dy * k + (dx / L) * w]; });
  N.rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  const onOf = (on, i, ch) => (typeof on === 'function' ? on(i, ch) : Array.isArray(on) ? on[i] ?? 0 : on ?? 0);
  const glassOf = (color) => N.mix(P.glass, color, 0.16);

  /**
   * 灯管：一组等粗的圆管（每段一根管，可单独点亮）。
   * 暗时：投影 + 暗玻璃管 + 一道细反光；亮时：彩色管身 + 浅色内层 + 白芯（灯管层），同色光晕源（光层）。
   * 开口的管两端有黑色电极护套（前景层），可按间距自动加支架卡子。
   * @param {object} F
   * @param {Array<number[][]|{pts:number[][], closed?:boolean, black?:boolean}>} strokes 每段一根管；black 为涂黑的连接段（不亮）
   * @param {{color:string, width?:number, on?:number|number[]|((i:number)=>number), round?:number, caps?:boolean, supports?:number, closed?:boolean}} o
   *   on 亮度 0..1（可逐段）；round 弯管半径；supports 支架间距（像素，0 为不加）
   */
  N.tube = function (F, strokes, o) {
    const c = F.ctx, u = F.u, w = o.width ?? 11 * u, col = o.color, round = o.round ?? w * 2.2;
    strokes.forEach((st, i) => {
      const S = Array.isArray(st) ? { pts: st } : st;
      const closed = S.closed ?? o.closed ?? false;
      const path = bentPath(S.pts, closed, round);
      c.save();
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.translate(4 * u, 7 * u); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = w * 1.15; c.stroke(path);
      c.translate(-4 * u, -7 * u);
      c.strokeStyle = S.black ? '#0A0A0C' : glassOf(col); c.lineWidth = w; c.stroke(path);
      c.translate(-w * 0.18, -w * 0.22); c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = w * 0.2; c.stroke(path);
      c.restore();
      const on = S.black ? 0 : onOf(o.on, i);
      if (on > 0) {
        const L = F.light.ctx, H = F.sharp.ctx;
        L.save(); L.lineCap = 'round'; L.lineJoin = 'round'; L.globalAlpha = on; L.strokeStyle = col; L.lineWidth = w * 1.4; L.stroke(path); L.restore();
        H.save(); H.lineCap = 'round'; H.lineJoin = 'round'; H.globalAlpha = Math.min(1, on * 1.15);
        H.strokeStyle = col; H.lineWidth = w; H.stroke(path);
        H.strokeStyle = N.mix(col, '#FFFFFF', 0.55); H.lineWidth = w * 0.62; H.stroke(path);
        H.strokeStyle = P.core; H.lineWidth = w * 0.3; H.stroke(path);
        H.restore();
      }
      if (!closed && o.caps !== false && !S.black) {
        const p = S.pts, n = p.length;
        N.electrode(F, p[0], Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]), w);
        N.electrode(F, p[n - 1], Math.atan2(p[n - 1][1] - p[n - 2][1], p[n - 1][0] - p[n - 2][0]), w);
      }
      if (o.supports) {
        const pts = closed ? [...S.pts, S.pts[0]] : S.pts;
        let acc = 0, next = o.supports * 0.5;
        for (let k = 1; k < pts.length; k++) {
          const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], L = Math.hypot(x1 - x0, y1 - y0);
          while (next <= acc + L) { const f = (next - acc) / L; N.support(F, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, Math.atan2(y1 - y0, x1 - x0), w); next += o.supports; }
          acc += L;
        }
      }
    });
  };

  /** 电极护套：灯管端头插进的黑色圆柱护套（画在前景层，盖住管端）。 */
  N.electrode = function (F, p, ang, w) {
    const c = F.front.ctx, u = F.u, L = w * 2.4, R = w * 0.95;
    c.save();
    c.translate(p[0], p[1]); c.rotate(ang);
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.roundRect(-L * 0.35 + 3 * u, -R + 6 * u, L, R * 2, R * 0.6); c.fill();
    const g = c.createLinearGradient(0, -R, 0, R);
    g.addColorStop(0, '#3C3E44'); g.addColorStop(0.35, '#191A1E'); g.addColorStop(1, '#08080A');
    c.fillStyle = g; c.beginPath(); c.roundRect(-L * 0.35, -R, L, R * 2, R * 0.6); c.fill();
    c.fillStyle = '#2A2B30'; c.fillRect(-L * 0.35, -R * 1.08, w * 0.35, R * 2.16);
    c.restore();
  };

  /** 支架卡子：金属细丝卡箍横跨灯管，下面一根短支柱的投影（前景层）。 */
  N.support = function (F, x, y, ang, w) {
    const c = F.front.ctx, u = F.u;
    c.save();
    c.translate(x, y); c.rotate(ang + Math.PI / 2);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(4 * u, 7 * u, w * 0.55, w * 0.9, 0, 0, TAU); c.fill();
    c.strokeStyle = '#1A1B1F'; c.lineWidth = w * 0.42; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -w * 0.95); c.lineTo(0, w * 0.95); c.stroke();
    c.strokeStyle = '#A3A8B0'; c.lineWidth = w * 0.18;
    c.beginPath(); c.moveTo(0, -w * 0.95); c.lineTo(0, w * 0.95); c.stroke();
    c.restore();
  };

  /**
   * 灯管字：用字体的字形当作圆管（手写体笔画近似等粗），逐字可单独点亮。
   * 暗时是暗玻璃字与投影；亮时白芯 + 彩色管边，光层里是同色字形。
   * @param {object} F
   * @param {string} text
   * @param {{x:number, y:number, size:number, color:string, on?:number|number[]|((i:number,ch:string)=>number), font?:string, weight?:string, align?:'left'|'center'|'right', tracking?:number}} o
   * @returns {{x:number, w:number, ch:string}[]} 每个字的左端与宽度（世界坐标）
   */
  N.text = function (F, text, o) {
    const c = F.ctx, u = F.u, size = o.size, font = wk.font(o.font || 'Long Cang', Math.round(size), o.weight || '');
    const chars = [...text], tr = (o.tracking ?? 0.04) * size;
    c.save(); c.font = font;
    const ws = chars.map((ch) => c.measureText(ch).width);
    c.restore();
    const total = ws.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    let x = o.align === 'left' ? o.x : o.align === 'right' ? o.x - total : o.x - total / 2;
    const tw = (o.tube ?? 0.06) * size, boxes = [];
    const setup = (g) => { g.font = font; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; };
    chars.forEach((ch, i) => {
      c.save(); setup(c);
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillText(ch, x + 4 * u, o.y + 7 * u);
      c.fillStyle = glassOf(o.color); c.fillText(ch, x, o.y);
      c.strokeStyle = 'rgba(255,255,255,0.1)'; c.lineWidth = 1.2 * u; c.strokeText(ch, x - tw * 0.12, o.y - tw * 0.15);
      c.restore();
      const on = onOf(o.on, i, ch);
      if (on > 0) {
        const L = F.light.ctx, H = F.sharp.ctx;
        L.save(); setup(L); L.globalAlpha = on; L.fillStyle = o.color; L.strokeStyle = o.color; L.lineWidth = tw * 0.6; L.fillText(ch, x, o.y); L.strokeText(ch, x, o.y); L.restore();
        H.save(); setup(H); H.globalAlpha = Math.min(1, on * 1.15);
        H.fillStyle = P.core; H.fillText(ch, x, o.y);
        H.strokeStyle = N.mix(o.color, '#FFFFFF', 0.4); H.lineWidth = tw * 0.5; H.strokeText(ch, x, o.y);
        H.strokeStyle = o.color; H.lineWidth = tw * 0.28; H.strokeText(ch, x, o.y);
        H.restore();
      }
      boxes.push({ x, w: ws[i], ch });
      x += ws[i] + tr;
    });
    return boxes;
  };

  // ───────────────────────── 合成 ─────────────────────────

  function scaled(src, s, k, blur) {
    const o = C.offscreen(s.W * k, s.H * k);
    if (blur) o.ctx.filter = `blur(${Math.max(0.5, blur * k)}px)`;
    o.ctx.drawImage(src, 0, 0, o.canvas.width, o.canvas.height);
    return o.canvas;
  }

  /**
   * 合成一帧：① 墙面受光（光层大范围模糊后与底图相乘再叠加：砖亮、灰缝暗）；② 湿地面倒影（压扁、
   * 波纹、积水处清楚、别处模糊）；③ 两层光晕；④ 灯管（白芯）；⑤ 前景护套与支架；⑥ 颗粒与暗角。
   * @param {object} F
   * @param {{t?:number, wash?:number, glow?:number, reflect?:number, squash?:number, ripple?:number, drips?:number, grain?:number, vignette?:number, seed?:number}} [o]
   *   wash 墙面受光强度；glow 光晕强度；reflect 倒影强度；squash 倒影压扁比例；ripple 波纹幅度（1080p 像素）；drips 每秒水滴数
   */
  N.finish = function (F, o = {}) {
    const c = F.ctx, s = F.s, u = s.u, v = F.v, z = v.zoom, t = o.t ?? 0;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const light = F.light.canvas;
    // ① 墙面受光
    const washBlur = scaled(light, s, 1 / 8, 55 * u * z);
    const washK = o.wash ?? 1;
    const washL = C.offscreen(s.W, s.H);
    washL.ctx.fillStyle = '#000'; washL.ctx.fillRect(0, 0, s.W, s.H);
    washL.ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) washL.ctx.drawImage(washBlur, 0, 0, s.W, s.H);
    const lit = C.offscreen(s.W, s.H);
    lit.ctx.drawImage(c.canvas, 0, 0);
    lit.ctx.globalCompositeOperation = 'multiply';
    lit.ctx.drawImage(washL.canvas, 0, 0);
    c.save();
    c.globalCompositeOperation = 'lighter';
    let k = 4 * washK;
    while (k > 0) { c.globalAlpha = Math.min(1, k); c.drawImage(lit.canvas, 0, 0); k -= 1; }
    c.globalAlpha = Math.min(1, 0.4 * washK); c.drawImage(washBlur, 0, 0, s.W, s.H);
    c.restore();
    // 光晕
    const midBlur = scaled(light, s, 1 / 4, 20 * u * z);
    const nearBlur = scaled(light, s, 1 / 2, 6 * u * z);
    // ② 湿地面倒影
    const yg = (F.ground - v.cy) * z + s.H / 2;
    if (yg < s.H && (o.reflect ?? 0.8) > 0) {
      const sq = o.squash ?? 0.3;
      const src = C.offscreen(s.W, s.H);
      src.ctx.drawImage(midBlur, 0, 0, s.W, s.H);
      src.ctx.globalCompositeOperation = 'lighter';
      src.ctx.drawImage(F.sharp.canvas, 0, 0);
      src.ctx.globalAlpha = 0.6; src.ctx.drawImage(washBlur, 0, 0, s.W, s.H);
      const flip = C.offscreen(s.W, s.H);
      flip.ctx.setTransform(1, 0, 0, -sq, 0, yg * (1 + sq));
      flip.ctx.drawImage(src.canvas, 0, 0);
      const R = C.offscreen(s.W, s.H), band = Math.max(2, Math.round(3 * u)), amp = (o.ripple ?? 7) * u, n = wk.noise((o.seed ?? 5) + 70);
      for (let y = Math.max(0, Math.floor(yg)); y < s.H; y += band) {
        const d = (y - yg) / (s.H - yg + 1);
        const dx = (Math.sin(y * 0.09 / u + t * 2.4) * 0.6 + n.n1(y * 0.02 / u + t * 0.7) * 0.6) * amp * (0.5 + d);
        R.ctx.drawImage(flip.canvas, 0, y, s.W, band, dx, y, s.W, band);
      }
      const wet = scaled(R.canvas, s, 1 / 2, 2.2 * u * z);
      const dull = scaled(R.canvas, s, 1 / 4, 14 * u * z);
      const pm = C.offscreen(s.W, s.H);
      pm.ctx.drawImage(wet, 0, 0, s.W, s.H);
      pm.ctx.globalCompositeOperation = 'destination-in';
      F.apply(pm.ctx);
      pm.ctx.drawImage(puddles(s, F.ground, o.puddleSeed ?? 2), 0, F.ground, s.W, s.H - F.ground);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.beginPath(); c.rect(0, yg, s.W, s.H - yg); c.clip();
      c.globalAlpha = 0.3 * (o.reflect ?? 0.8); c.drawImage(dull, 0, 0, s.W, s.H);
      c.globalAlpha = o.reflect ?? 0.8; c.drawImage(pm.canvas, 0, 0);
      c.restore();
      // 水滴：积水里一圈圈扩开的涟漪（只由 t 决定）
      const rate = o.drips ?? 0.8;
      if (rate > 0) {
        c.save(); F.apply(c);
        c.globalCompositeOperation = 'lighter';
        const period = 1 / rate;
        for (let i = Math.floor(t / period) - 3; i <= Math.floor(t / period); i++) {
          if (i < 0) continue;
          const r = wk.rng(9000 + i), t0 = i * period + r() * period * 0.5, age = t - t0;
          if (age < 0 || age > 1.6) continue;
          const x = r.range(0.08, 0.92) * s.W, y = F.ground + r.range(0.15, 0.85) * (s.H - F.ground);
          for (let ring = 0; ring < 2; ring++) {
            const rad = (age - ring * 0.18) * 70 * u;
            if (rad <= 0) continue;
            c.strokeStyle = `rgba(170,190,255,${0.16 * (1 - age / 1.6)})`; c.lineWidth = 1.6 * u;
            c.beginPath(); c.ellipse(x, y, rad, rad * 0.22, 0, 0, TAU); c.stroke();
          }
        }
        c.restore();
      }
    }
    // ③ 光晕、④ 灯管、⑤ 前景
    c.save();
    c.globalCompositeOperation = 'lighter';
    const gk = o.glow ?? 1;
    c.globalAlpha = Math.min(1, 0.9 * gk); c.drawImage(midBlur, 0, 0, s.W, s.H);
    c.globalAlpha = Math.min(1, 0.6 * gk); c.drawImage(nearBlur, 0, 0, s.W, s.H);
    c.restore();
    c.drawImage(F.sharp.canvas, 0, 0);
    c.drawImage(F.front.canvas, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 * gk; c.drawImage(nearBlur, 0, 0, s.W, s.H); c.restore();
    // ⑥ 颗粒与暗角
    wk.post.grain(c, s, { amount: o.grain ?? 0.12 });
    wk.post.vignette(c, s, { amount: o.vignette ?? 0.55 });
  };
})();
