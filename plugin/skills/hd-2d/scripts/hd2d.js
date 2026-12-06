/* 2.5D 像素 · 风格积木 —— 挂在 wk.hd2d 下。依赖 wk.c2d、wk.px（pixel）、wk.post（film-post）。
 * 2.5D 像素（像素角色放进有景深的立体布景）的画面：几层像素画按远近分开，远景和近景按距离虚化（移轴景深），
 * 中景清晰；镜头移动时各层视差不同；暖色光束、发光的灯与漂浮的光尘，整体有泛光。
 * 每层画在一张低分辨率缓冲（像素格坐标）上，合成时按亚像素偏移放大、按深度模糊。
 */
(function () {
  'use strict';
  const X = wk.px;
  const H = (wk.hd2d = {});
  const TAU = Math.PI * 2;

  /** 调色板（STYLE.md「2. 色彩」） */
  H.palette = {
    skyTop: '#2E3A6E', skyMid: '#B4588A', skyLow: '#F2A65A', sun: '#FFE3A1', far: '#5A4A7A', farLit: '#8A6A9A',
    wall: '#C9A27E', wall2: '#9E7658', roof: '#6E3B3B', roof2: '#4E2A2E', window: '#FFD27A', windowDark: '#3A2A3A', road: '#8A7A6A', road2: '#6E6052',
    leaf: '#2E4A3A', leaf2: '#3E6248', lamp: '#FFC870', skin: '#F2C9A0', cloak: '#3E5FA8', cloak2: '#2A4078', hair: '#5A3A2A', boot: '#3A2A22', white: '#FFF6E0',
  };
  const P = H.palette;
  H.W = 320; H.H = 180;

  /** 取一层缓冲（透明），key 区分层。 */
  H.layer = (key) => X.buffer(H.W, H.H, null, `hd2d-${key}`);

  /**
   * 合成一层：按亚像素偏移 offset（像素格，可带小数）最近邻放大到成片画布，blur 为模糊半径（成片像素），可选整体推近。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{canvas:HTMLCanvasElement,w:number,h:number}} buf
   * @param {{offset?:number, blur?:number, alpha?:number, zoom?:number, cy?:number, cx?:number}} [o]
   */
  H.compose = function (ctx, s, buf, o = {}) {
    const k = Math.max(s.W / buf.w, s.H / buf.h) * (o.zoom ?? 1);
    const cx = o.cx ?? buf.w / 2, cy = o.cy ?? buf.h / 2;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (o.blur) ctx.filter = `blur(${o.blur}px)`;
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.drawImage(buf.canvas, s.W / 2 - (cx + (o.offset ?? 0)) * k, s.H / 2 - cy * k, buf.w * k, buf.h * k);
    ctx.restore();
  };

  /** 天空与太阳（远景层）。 */
  H.sky = function (g, sunY) {
    const gr = g.createLinearGradient(0, 0, 0, 120);
    gr.addColorStop(0, P.skyTop); gr.addColorStop(0.6, P.skyMid); gr.addColorStop(1, P.skyLow);
    g.fillStyle = gr;
    g.fillRect(0, 0, H.W, H.H);
    X.disc(g, 220, sunY, 16, P.sun);
  };

  /** 远处古城剪影：城墙、塔楼、尖顶（远景层，像素）。 */
  H.castle = function (g, x0) {
    const y = 112;
    X.rect(g, x0 - 200, y - 18, 640, 40, P.far);
    for (let i = 0; i < 12; i++) X.rect(g, x0 - 200 + i * 54, y - 24, 10, 6, P.far);
    for (const [x, h] of [[30, 52], [96, 70], [160, 44], [250, 64], [330, 50]]) {
      X.rect(g, x0 + x - 8, y - h, 16, h, P.far);
      for (let r = 0; r < 12; r++) X.rect(g, x0 + x - 9 + r * 0.75, y - h - r, 18 - r * 1.5, 1, P.far);
      X.rect(g, x0 + x - 2, y - h + 10, 3, 4, P.farLit);
    }
  };

  /** 中景街道：一排房子（墙、屋顶、窗）、石板路；lit 0..1 窗户亮起比例。 */
  H.street = function (g, x0, lit) {
    X.rect(g, 0, 140, H.W, 40, P.road);
    for (let x = -20; x < H.W + 20; x += 12) X.rect(g, Math.round(x0 % 12) + x, 146 + (x % 24 ? 0 : 8), 8, 1, P.road2);
    const r = wk.rng(3);
    for (let i = -1; i < 9; i++) {
      const x = x0 + i * 52, w = 46, h = r.range(44, 62);
      X.rect(g, x, 140 - h, w, h, i % 2 ? P.wall : P.wall2);
      for (let k = 0; k < 10; k++) X.rect(g, x - 3 + k, 140 - h - 10 + k, w + 6 - k * 2, 1, k < 2 ? P.roof2 : P.roof);
      for (const [wx, wy] of [[8, 14], [28, 14], [8, 32], [28, 32]]) {
        if (wy + 12 > h) continue;
        const on = r() < lit;
        X.rect(g, x + wx, 140 - h + wy, 8, 10, on ? P.window : P.windowDark);
        X.rect(g, x + wx + 3, 140 - h + wy, 1, 10, P.roof2);
      }
      X.rect(g, x + 18, 122, 10, 18, P.roof2);
    }
  };

  const HERO = [['...hhh...', '..hhhhh..', '..hsssh..', '...sss...', '..ccccc..', '.cccCccc.', '.cccCccc.', '.ccccccc.', '..cc.cc..', '..b...b..'], ['...hhh...', '..hhhhh..', '..hsssh..', '...sss...', '..ccccc..', '.cccCccc.', '.cccCccc.', '.ccccccc.', '...ccc...', '...b.b...']];
  /** 主角（9×10 像素格，两帧行走）。 */
  H.hero = (g, x, y, t, walking) => X.sprite(g, walking ? X.frame(HERO, t, 6) : HERO[0], { h: P.hair, s: P.skin, c: P.cloak, C: P.cloak2, b: P.boot }, Math.round(x) - 4, Math.round(y) - 10);

  /** 路灯：灯柱与灯（中景层）。on 0..1 点亮程度。 */
  H.lamp = function (g, x, on) {
    X.rect(g, x, 104, 2, 36, P.roof2);
    X.rect(g, x - 3, 100, 8, 5, P.roof2);
    X.rect(g, x - 2, 101, 6, 3, on > 0.5 ? P.lamp : P.windowDark);
  };

  /** 近景：前景的枝叶与栅栏剪影（近景层，会被虚化）。 */
  H.foreground = function (g, x0) {
    for (let i = -1; i < 6; i++) {
      const x = x0 + i * 90;
      X.disc(g, x + 10, 6, 22, P.leaf); X.disc(g, x + 40, -2, 18, P.leaf2);
      X.rect(g, x + 50, 150, 4, 30, P.leaf);
      for (let k = 0; k < 4; k++) X.rect(g, x + 56 + k * 8, 156, 3, 24, P.leaf);
      X.rect(g, x + 50, 160, 40, 3, P.leaf);
    }
  };

  /** 光束：从太阳方向斜射下来的几道暖色光（成片画布上，加亮合成）。 */
  H.rays = function (ctx, s, k = 1, t = 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = s.W * (0.55 + i * 0.09) + Math.sin(t * 0.3 + i) * 20 * s.u;
      const gr = ctx.createLinearGradient(x, 0, x - 0.3 * s.W, s.H);
      gr.addColorStop(0, `rgba(255,200,130,${0.12 * k})`);
      gr.addColorStop(1, 'rgba(255,200,130,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 40 * s.u, 0); ctx.lineTo(x - 0.3 * s.W + 120 * s.u, s.H); ctx.lineTo(x - 0.3 * s.W, s.H);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  /** 光尘：漂浮的发光小点（成片画布，加亮），按时间上下漂。 */
  H.dust = function (ctx, s, t, n = 40, alpha = 1) {
    const r = wk.rng(21);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = r() * s.W + Math.sin(t * 0.5 + i) * 30 * s.u, y = ((r() * s.H - t * 12 * s.u * r.range(0.5, 1.5)) % s.H + s.H) % s.H, rr = r.range(2, 6) * s.u;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr * 3);
      g.addColorStop(0, `rgba(255,220,160,${0.6 * alpha})`);
      g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rr * 3, y - rr * 3, rr * 6, rr * 6);
    }
    ctx.restore();
  };

  /** 灯光晕：在成片坐标的一点画暖色大光晕（加亮）。 */
  H.glow = function (ctx, x, y, r, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,200,120,${0.55 * k})`);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  };

  /** 2.5D 后期：泛光与暗角。 */
  H.finish = function (ctx, s) {
    wk.post.crt(ctx, s, { lines: 0, glow: 0.35 });
    wk.post.vignette(ctx, s, { amount: 0.45 });
  };
})();
