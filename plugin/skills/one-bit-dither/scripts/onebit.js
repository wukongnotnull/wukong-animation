/* 1-bit 点阵 · 风格积木 —— 挂在 wk.onebit 下。依赖 wk.px（pixel）。
 * 1-bit 的画面：只有两种颜色（墨与纸），一切明暗都靠有序抖动的点阵密度。
 * 做法：先在 320×180 的缓冲上用灰度画（渐变、光束都可以），最后整张转成两色抖动；1080p 放大 6 倍、小样放大 3 倍，都正好满幅。坐标单位为像素格。
 * 夜景也要有灰度：天与海的灰度不低于 0.1，点阵才撒得开；整片纯黑只留给剪影。
 */
(function () {
  'use strict';
  const X = wk.px;
  const O = (wk.onebit = {});

  /** 两色（STYLE.md「2. 色彩」） */
  O.palette = { ink: '#1E1C1A', paper: '#E6E1D3' };
  O.W = 320; O.H = 180;

  /** 灰度：0（黑）..1（白）→ CSS 颜色。 */
  O.gray = (v) => { const c = Math.round(wk.clamp(v) * 255); return `rgb(${c},${c},${c})`; };

  /** 竖向渐变填充矩形（灰度 v0 → v1）。 */
  O.gradient = function (g, x, y, w, h, v0, v1) {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, O.gray(v0));
    gr.addColorStop(1, O.gray(v1));
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
  };

  /** 径向光晕（灰度 v 在中心，向外淡出到透明）。 */
  O.glow = function (g, x, y, r, v, alpha = 1) {
    const c = Math.round(wk.clamp(v) * 255);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${c},${c},${c},${alpha})`);
    gr.addColorStop(1, `rgba(${c},${c},${c},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  /** 海面：一层层横向的波纹带（亮度交替），phase 推动起伏。 */
  O.sea = function (g, y0, phase, v = 0.25) {
    O.gradient(g, 0, y0, O.W, O.H - y0, v, v * 0.65);
    for (let j = 0; j < 14; j++) {
      const y = y0 + 4 + j * j * 0.9;
      for (let x = 0; x < O.W; x += 2) {
        const w = Math.sin(x * 0.05 + phase * (1 + j * 0.1) + j) > 0.6;
        if (w) { g.fillStyle = O.gray(v + 0.4); g.fillRect(x, Math.round(y), 2, 1); }
      }
    }
  };

  /** 灯塔：塔身、灯室；beam 为光束角度（弧度），beamOn 0..1。 */
  O.lighthouse = function (g, x, y, h, beam, beamOn = 1) {
    if (beamOn > 0) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      const L = 520, a = beam, spread = 0.09;
      const gr = g.createLinearGradient(x, y - h, x + Math.cos(a) * L, y - h + Math.sin(a) * L);
      gr.addColorStop(0, `rgba(255,255,255,${0.95 * beamOn})`);
      gr.addColorStop(1, 'rgba(255,255,255,0.05)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x, y - h);
      g.lineTo(x + Math.cos(a - spread) * L, y - h + Math.sin(a - spread) * L);
      g.lineTo(x + Math.cos(a + spread) * L, y - h + Math.sin(a + spread) * L);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.fillStyle = O.gray(0.08);
    g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x - 4, y - h); g.lineTo(x + 4, y - h); g.lineTo(x + 7, y); g.closePath(); g.fill();
    g.fillStyle = O.gray(0.6);
    for (const k of [0.3, 0.65]) g.fillRect(x - 6 + k * 2, y - h * k - 2, 12 - k * 4, 3);
    O.glow(g, x, y - h, 10, 1);
    g.fillStyle = O.gray(1);
    g.fillRect(x - 3, y - h - 3, 6, 4);
    g.fillStyle = O.gray(0.05);
    g.fillRect(x - 5, y - h - 6, 10, 3);
  };

  /** 礁岩：一团暗色的不规则块。 */
  O.rock = function (g, x, y, w, h) {
    g.fillStyle = O.gray(0.1);
    g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w * 0.3, y - h * 0.8); g.lineTo(x, y - h); g.lineTo(x + w * 0.35, y - h * 0.7); g.lineTo(x + w / 2, y); g.closePath(); g.fill();
  };

  /** 小船：船身、桅杆、灯笼光（lantern 0..1）；tilt 随波摇。 */
  O.boat = function (g, x, y, size, tilt, lantern = 1) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.fillStyle = O.gray(0.05);
    g.beginPath(); g.moveTo(-size, -size * 0.2); g.lineTo(size, -size * 0.2); g.lineTo(size * 0.7, size * 0.25); g.lineTo(-size * 0.75, size * 0.25); g.closePath(); g.fill();
    g.fillRect(-1, -size * 1.6, 2, size * 1.4);
    g.beginPath(); g.moveTo(1, -size * 1.5); g.lineTo(size * 0.9, -size * 0.35); g.lineTo(1, -size * 0.35); g.closePath(); g.fillStyle = O.gray(0.9); g.fill();
    if (lantern > 0) { O.glow(g, -size * 0.6, -size * 0.6, size * 0.9, 1, 0.55 * lantern); g.fillStyle = O.gray(1); g.fillRect(-size * 0.6 - 1, -size * 0.6 - 2, 3, 3); }
    g.restore();
  };

  /** 星星：固定位置的亮点（按时间闪烁）。每颗先垫一小块黑，亮点才不会被天空的点阵淹掉；每五颗里一颗是十字形的大星。alpha 0..1 整体淡出（天亮时）。 */
  O.stars = function (g, t, n = 60, maxY = 120, alpha = 1) {
    if (alpha <= 0) return;
    const r = wk.rng(4);
    g.save();
    g.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const x = Math.floor(r() * O.W), y = Math.floor(r() * maxY), b = 0.75 + 0.25 * Math.sin(t * 2 + i), big = i % 5 === 0;
      g.fillStyle = O.gray(0);
      g.fillRect(x - (big ? 2 : 1), y - (big ? 2 : 1), big ? 5 : 3, big ? 5 : 3);
      g.fillStyle = O.gray(b);
      g.fillRect(x, y, 1, 1);
      if (big && b > 0.7) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    }
    g.restore();
  };

  /** 云带：几条横向的长云，比天空亮一档，缓慢横移。 */
  O.clouds = function (g, t, y0, y1, v = 0.5, alpha = 0.6) {
    const r = wk.rng(12);
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = O.gray(v);
    for (let i = 0; i < 5; i++) {
      const y = wk.lerp(y0, y1, r()), w = r.range(70, 150), x = ((r() * (O.W + 200) + t * r.range(1.5, 3)) % (O.W + 200)) - 100;
      for (let k = 0; k < 3; k++) g.fillRect(Math.round(x + k * w * 0.12), Math.round(y + k * 2), Math.round(w * (1 - k * 0.24)), 2);
    }
    g.restore();
  };

  /** 远山：贴着海平线的一道纯黑剪影。 */
  O.hills = function (g, y, seed = 3) {
    const n = wk.noise(seed);
    g.fillStyle = O.gray(0.02);
    for (let x = 0; x < O.W; x++) { const h = Math.max(0, 5 + 7 * n.n1(x * 0.02) + 3 * n.n1(x * 0.07 + 9)); g.fillRect(x, Math.round(y - h), 1, Math.ceil(h) + 1); }
  };

  /** 水面倒影：月亮或灯在水里的一道碎光，越近越宽，随 phase 晃动。 */
  O.shimmer = function (g, x, y0, y1, phase, v = 0.95, alpha = 1) {
    if (alpha <= 0) return;
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = O.gray(v);
    for (let y = y0 + 1, j = 0; y < y1; y += 2, j++) {
      const q = (y - y0) / (y1 - y0), w = 3 + q * 22, off = Math.sin(phase * 1.4 + j * 1.3) * (2 + q * 5);
      if (Math.sin(phase * 2 + j * 2.1) > -0.5) g.fillRect(Math.round(x - w / 2 + off), Math.round(y), Math.round(w), 1);
    }
    g.restore();
  };

  /**
   * 1-bit 输出：把灰度缓冲转成墨 / 纸两色抖动，并放大到成片画布。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{ctx:CanvasRenderingContext2D, canvas:HTMLCanvasElement, w:number, h:number}} buf
   * @param {{bias?:number, view?:{cx:number, cy:number, zoom:number}}} [o]
   */
  O.present = function (ctx, s, buf, o = {}) {
    X.onebit(buf, { dark: O.palette.ink, light: O.palette.paper, bias: o.bias ?? 0 });
    X.present(ctx, s, buf, { bg: O.palette.ink, view: o.view });
  };
})();
