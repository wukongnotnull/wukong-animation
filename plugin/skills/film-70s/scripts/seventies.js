/* 70 年代胶片 · 风格积木 —— 挂在 wk.seventies 下。依赖 wk.c2d、wk.post（film-post）。
 * 70 年代胶片的画面：暖橙与青绿的褪色色调、柔和的光晕、粗颗粒、宽银幕遮幅、镜头光斑；
 * 场景开阔（公路、荒原、黄昏），运动缓慢，片名用粗圆的字体。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const S = (wk.seventies = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = { skyTop: '#3E6E78', skyMid: '#E59A55', skyLow: '#F4C77A', sun: '#FFE2A0', mesa: '#9A4E33', mesaFar: '#B8775A', sand: '#D49A5F', road: '#4B4542', line: '#F2D27A', car: '#B5502E', chrome: '#D9CDB8', shadow: '#2E2622', teal: '#2F5D62' };
  const P = S.palette;

  /**
   * 公路景（缓存部分 + 太阳位置）：天空渐变、太阳、远近台地、沙地、一点透视公路与中线。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{sun?:number, dash?:number}} [o] sun 太阳高度 0..1（越小越低）；dash 中线滚动偏移（像素）
   */
  S.road = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u, hz = 0.5 * H;
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, P.skyTop);
    sky.addColorStop(0.65, P.skyMid);
    sky.addColorStop(1, P.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, hz + 2);
    const sy = hz - (o.sun ?? 0.35) * 0.4 * H;
    const g = ctx.createRadialGradient(0.62 * W, sy, 0, 0.62 * W, sy, 260 * u);
    g.addColorStop(0, 'rgba(255,240,200,0.9)');
    g.addColorStop(0.25, 'rgba(255,220,150,0.5)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz);
    ctx.fillStyle = P.sun;
    ctx.beginPath(); ctx.arc(0.62 * W, sy, 70 * u, 0, TAU); ctx.fill();
    const img = wk.c2d.cached(`70s-land:${W}x${H}`, W, H, (c) => {
      const r = wk.rng(5);
      c.fillStyle = P.mesaFar;
      c.beginPath(); c.moveTo(0, hz);
      for (let x = 0; x <= W; x += 40 * u) c.lineTo(x, hz - (x > 0.1 * W && x < 0.35 * W ? 0.12 * H : x > 0.7 * W && x < 0.92 * W ? 0.09 * H : 0.02 * H) - r() * 6 * u);
      c.lineTo(W, hz); c.closePath(); c.fill();
      c.fillStyle = P.sand;
      c.fillRect(0, hz, W, H - hz);
      c.fillStyle = P.mesa;
      c.beginPath(); c.moveTo(0, hz + 6 * u); c.lineTo(0, hz - 0.18 * H); c.lineTo(0.08 * W, hz - 0.2 * H); c.lineTo(0.14 * W, hz - 0.05 * H); c.lineTo(0.2 * W, hz + 6 * u); c.closePath(); c.fill();
      c.fillStyle = P.road;
      c.beginPath(); c.moveTo(0.49 * W, hz); c.lineTo(0.51 * W, hz); c.lineTo(0.85 * W, H); c.lineTo(0.15 * W, H); c.closePath(); c.fill();
      for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(90,50,30,${r() * 0.25})`; c.fillRect(r() * W, hz + r() * (H - hz), r.range(2, 8) * u, 2 * u); }
    });
    ctx.drawImage(img, 0, 0);
    // 中线：透视虚线，随 dash 向观众滚动
    ctx.fillStyle = P.line;
    const off = ((o.dash ?? 0) % 1 + 1) % 1;
    for (let i = 0; i < 14; i++) {
      const q0 = (i + off) / 14, q1 = (i + off + 0.45) / 14;
      const f = (q) => hz + (H - hz) * Math.pow(q, 2.2);
      const y0 = f(q0), y1 = f(Math.min(1, q1)), w0 = 3 * u + 10 * u * Math.pow(q0, 2.2), w1 = 3 * u + 10 * u * Math.pow(q1, 2.2);
      ctx.beginPath(); ctx.moveTo(0.5 * W - w0, y0); ctx.lineTo(0.5 * W + w0, y0); ctx.lineTo(0.5 * W + w1, y1); ctx.lineTo(0.5 * W - w1, y1); ctx.closePath(); ctx.fill();
    }
  };

  /**
   * 旅行车（背面）：车身、后窗、尾灯、车牌、保险杠、影子。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, plate?:string, u:number}} o (x, y) 为车底中点；w 车宽
   */
  S.car = function (ctx, o) {
    const w = o.w, h = w * 0.62, x = o.x, y = o.y, u = o.u;
    ctx.save();
    ctx.fillStyle = 'rgba(40,25,20,0.45)';
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.6, w * 0.06, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = P.shadow;
    ctx.fillRect(x - w * 0.42, y - h * 0.18, w * 0.16, h * 0.18);
    ctx.fillRect(x + w * 0.26, y - h * 0.18, w * 0.16, h * 0.18);
    ctx.fillStyle = P.car;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h * 0.62, w, h * 0.46, w * 0.04); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - w * 0.4, y - h * 0.62); ctx.lineTo(x - w * 0.32, y - h); ctx.lineTo(x + w * 0.32, y - h); ctx.lineTo(x + w * 0.4, y - h * 0.62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.teal;
    ctx.beginPath(); ctx.moveTo(x - w * 0.34, y - h * 0.66); ctx.lineTo(x - w * 0.29, y - h * 0.95); ctx.lineTo(x + w * 0.29, y - h * 0.95); ctx.lineTo(x + w * 0.34, y - h * 0.66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E8473A';
    ctx.fillRect(x - w * 0.47, y - h * 0.52, w * 0.1, h * 0.12);
    ctx.fillRect(x + w * 0.37, y - h * 0.52, w * 0.1, h * 0.12);
    ctx.fillStyle = P.chrome;
    ctx.fillRect(x - w * 0.52, y - h * 0.2, w * 1.04, h * 0.07);
    ctx.fillStyle = '#F1E6C8';
    ctx.fillRect(x - w * 0.12, y - h * 0.42, w * 0.24, h * 0.13);
    if (o.plate) {
      ctx.fillStyle = P.shadow;
      ctx.font = wk.font('Inter', Math.round(h * 0.1), '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.plate, x, y - h * 0.355);
    }
    ctx.restore();
  };

  /** 扬尘：车后方升起的几团暖色尘雾（t 驱动，循环）。 */
  S.dust = function (ctx, x, y, size, t) {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const q = (t * 0.5 + i / 6) % 1;
      ctx.globalAlpha = 0.35 * (1 - q);
      ctx.fillStyle = '#E8B47A';
      ctx.beginPath(); ctx.arc(x + Math.sin(i * 2.1) * size * q, y - q * size * 0.6, size * (0.3 + q * 0.7), 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /** 镜头光斑：从光源沿对角线排开的几个半透明圆环与六边形。 */
  S.flare = function (ctx, s, x, y, k = 1) {
    const cx = s.W / 2, cy = s.H / 2, u = s.u;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[0.4, 40, 'rgba(255,190,120,0.18)'], [0.8, 22, 'rgba(120,220,210,0.16)'], [1.3, 60, 'rgba(255,160,90,0.12)'], [1.7, 14, 'rgba(255,230,180,0.25)']].forEach(([q, r, c]) => {
      const px = x + (cx - x) * q * 2, py = y + (cy - y) * q * 2;
      ctx.globalAlpha = k;
      ctx.fillStyle = c;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.lineTo(px + Math.cos(a) * r * u, py + Math.sin(a) * r * u); }
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();
  };

  /** 片名：粗圆字体、暖色、带一道橙色投影；居中或左下。 */
  S.title = function (ctx, s, text, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha = wk.ease.sineInOut(k);
    ctx.font = wk.font(o.family || 'ZCOOL XiaoWei', Math.round(o.size), '700');
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#C2512B';
    ctx.fillText(text, o.x + 5 * s.u, o.y + 5 * s.u);
    ctx.fillStyle = '#FFE6B0';
    ctx.fillText(text, o.x, o.y);
    ctx.restore();
  };

  /** 70 年代后期：褪色暖调、光晕、粗颗粒、暗角、2.39 遮幅。 */
  S.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'faded', amount: 0.7, contrast: 1.05, saturate: 1.15 });
    wk.post.crt(ctx, s, { lines: 0, glow: 0.18 });
    wk.post.grain(ctx, s, { amount: 0.22, size: 2.2 });
    wk.post.damage(ctx, s, { scratches: 0.4, dust: 1.5, alpha: 0.3 });
    wk.post.matte(ctx, s, { ratio: 2.39 });
  };
})();
