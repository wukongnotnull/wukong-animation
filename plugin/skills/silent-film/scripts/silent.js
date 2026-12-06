/* 黑白默片 · 风格积木 —— 挂在 wk.silent 下。依赖 wk.c2d、wk.post（film-post）。
 * 默片的画面：黑白、颗粒、划痕、明暗闪烁、片门抖动；场景像舞台布景，人物是剪影般的简单造型；
 * 没有声音对白，靠字幕卡（黑底白字、花边框）交代；镜头开合用圈入圈出。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const S = (wk.silent = {});
  const TAU = Math.PI * 2;

  /** 灰阶（STYLE.md「2. 色彩」） */
  S.palette = { black: '#141414', dark: '#3A3A3A', mid: '#7A7A7A', light: '#BDBDBD', white: '#ECECEC', sky: '#D6D6D6' };
  const P = S.palette;

  /**
   * 街景布景（缓存）：天空、远楼剪影、近处砖墙、路灯、石板路。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   */
  S.street = function (ctx, s) {
    const img = wk.c2d.cached(`silent-street:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const u = s.u;
      const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
      sky.addColorStop(0, P.light);
      sky.addColorStop(1, P.sky);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      const r = wk.rng(4);
      g.fillStyle = P.mid;
      for (let x = 0; x < w; x += r.range(90, 160) * u) { const bh = r.range(0.25, 0.45) * h; g.fillRect(x, h * 0.62 - bh, r.range(80, 150) * u, bh); }
      g.fillStyle = P.dark;
      g.fillRect(0, h * 0.62, w, h * 0.38);
      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.lineWidth = 2 * u;
      for (let y = h * 0.68; y < h; y += 34 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      // 路灯
      g.fillStyle = P.black;
      g.fillRect(w * 0.78, h * 0.18, 10 * u, h * 0.47);
      g.beginPath(); g.moveTo(w * 0.78 - 20 * u, h * 0.18); g.lineTo(w * 0.78 + 30 * u, h * 0.18); g.lineTo(w * 0.78 + 18 * u, h * 0.12); g.lineTo(w * 0.78 - 8 * u, h * 0.12); g.closePath(); g.fill();
      // 窗格
      g.fillStyle = 'rgba(20,20,20,0.5)';
      for (let i = 0; i < 6; i++) g.fillRect(w * (0.08 + i * 0.12), h * 0.3, 40 * u, 60 * u);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 绅士：圆顶礼帽、黑外套、手杖；walk 为步态相位（0..1 循环），hat 为帽子是否还在头上。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, walk?:number, hat?:boolean, lean?:number, flip?:boolean, u:number}} o (x, y) 为脚底中点
   */
  S.gent = function (ctx, o) {
    const H = o.h, u = o.u, ph = (o.walk ?? 0) * TAU;
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.flip) ctx.scale(-1, 1);
    ctx.rotate(o.lean ?? 0);
    ctx.fillStyle = P.black;
    ctx.strokeStyle = P.black;
    ctx.lineCap = 'round';
    ctx.lineWidth = H * 0.06;
    // 腿
    for (const k of [0, Math.PI]) { const a = Math.sin(ph + k) * 0.35; ctx.beginPath(); ctx.moveTo(0, -H * 0.45); ctx.lineTo(Math.sin(a) * H * 0.45, -H * 0.45 + Math.cos(a) * H * 0.45); ctx.stroke(); }
    // 外套
    ctx.beginPath(); ctx.moveTo(-H * 0.12, -H * 0.82); ctx.lineTo(H * 0.12, -H * 0.82); ctx.lineTo(H * 0.16, -H * 0.4); ctx.lineTo(-H * 0.16, -H * 0.4); ctx.closePath(); ctx.fill();
    // 头
    ctx.fillStyle = P.white;
    ctx.beginPath(); ctx.arc(0, -H * 0.9, H * 0.08, 0, TAU); ctx.fill();
    ctx.fillStyle = P.black;
    ctx.fillRect(-H * 0.04, -H * 0.88, H * 0.08, H * 0.015); // 小胡子
    if (o.hat !== false) { ctx.beginPath(); ctx.ellipse(0, -H * 0.97, H * 0.12, H * 0.02, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -H * 0.98, H * 0.075, Math.PI, 0); ctx.fill(); }
    // 手杖
    ctx.lineWidth = H * 0.02;
    ctx.beginPath(); ctx.moveTo(H * 0.15, -H * 0.6); ctx.lineTo(H * 0.3 + Math.sin(ph) * H * 0.05, 0); ctx.stroke();
    ctx.restore();
  };

  /** 礼帽（单独飞的时候）。 */
  S.hat = function (ctx, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = P.black;
    ctx.beginPath(); ctx.ellipse(0, 0, size, size * 0.17, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -size * 0.1, size * 0.62, Math.PI, 0); ctx.fill();
    ctx.restore();
  };

  /** 风：几道白色细弧线向一侧划过（t 推动），表示起风。 */
  S.wind = function (ctx, s, t, alpha = 1) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * alpha})`;
    ctx.lineWidth = 3 * s.u;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const q = (t * 0.8 + i * 0.21) % 1, y = s.H * (0.2 + i * 0.1), x = -0.2 * s.W + q * 1.4 * s.W;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 80 * s.u, y - 20 * s.u, x + 160 * s.u, y); ctx.stroke();
    }
    ctx.restore();
  };

  /**
   * 字幕卡：黑底、白色花边框、居中衬线大字，逐渐亮起。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string[]} lines
   * @param {{progress?:number, size?:number}} [o]
   */
  S.card = function (ctx, s, lines, o = {}) {
    const k = wk.clamp(o.progress ?? 1), u = s.u;
    ctx.save();
    ctx.fillStyle = P.black;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.globalAlpha = wk.ease.sineInOut(k);
    ctx.strokeStyle = P.white;
    ctx.lineWidth = 3 * u;
    const m = 120 * u;
    ctx.strokeRect(m, m * 0.8, s.W - 2 * m, s.H - 1.6 * m);
    ctx.lineWidth = 1.2 * u;
    ctx.strokeRect(m + 14 * u, m * 0.8 + 14 * u, s.W - 2 * m - 28 * u, s.H - 1.6 * m - 28 * u);
    for (const [cx, cy] of [[m, m * 0.8], [s.W - m, m * 0.8], [m, s.H - m * 0.8], [s.W - m, s.H - m * 0.8]]) { ctx.beginPath(); ctx.arc(cx, cy, 12 * u, 0, TAU); ctx.fillStyle = P.white; ctx.fill(); }
    const size = (o.size ?? 84) * u;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(size));
    ctx.fillStyle = P.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, i) => ctx.fillText(ln, s.W / 2, s.H / 2 + (i - (lines.length - 1) / 2) * size * 1.4));
    ctx.restore();
  };

  /**
   * 圈入圈出：画面外围黑色，中间一个圆孔，半径随 k（0 全黑，1 全开）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {number} k
   * @param {number[]} [at] 圆心，默认画面中心
   */
  S.iris = function (ctx, s, k, at) {
    if (k >= 1) return;
    const [cx, cy] = at || [s.W / 2, s.H / 2];
    const R = Math.hypot(Math.max(cx, s.W - cx), Math.max(cy, s.H - cy)) * wk.ease.sineInOut(wk.clamp(k));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.rect(0, 0, s.W, s.H);
    ctx.arc(cx, cy, Math.max(0.1, R), 0, TAU);
    ctx.fill('evenodd');
    ctx.restore();
  };

  /**
   * 默片后期：黑白、高对比、颗粒、划痕尘点、闪烁、暗角、圆角片框。每帧最后调用（圈入圈出之前）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   */
  S.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'mono', contrast: 1.2 });
    wk.post.grain(ctx, s, { amount: 0.3, size: 1.8 });
    wk.post.damage(ctx, s, { scratches: 1.2, dust: 4, alpha: 0.55 });
    wk.post.flicker(ctx, s, { amount: 0.06 });
    wk.post.vignette(ctx, s, { amount: 0.6, inner: 0.3 });
    wk.post.matte(ctx, s, { round: 70 });
  };
})();
