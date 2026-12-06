/* 老新闻片 · 风格积木 —— 挂在 wk.newsreel 下。依赖 wk.c2d、wk.post（film-post）。
 * 老新闻片的画面：褐色调胶片、片头大标题卡、旋转飞来的报纸头版、街景与人群、地图插页；
 * 节奏比默片更"报道"：标题醒目、信息直给。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const N = (wk.newsreel = {});
  const TAU = Math.PI * 2;

  /** 褐调灰阶（STYLE.md「2. 色彩」） */
  N.palette = { ink: '#1B1712', dark: '#4A4036', mid: '#8C7D6A', light: '#CDBFA6', paper: '#EAE0CC', white: '#F6F0E2' };
  const P = N.palette;

  /**
   * 片头标题卡：深底、放射光芒、横幅标题、副标题。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number,gt:number}} s
   * @param {{title:string, sub:string, progress?:number}} o
   */
  N.titleCard = function (ctx, s, o) {
    const u = s.u, k = wk.clamp(o.progress ?? 1);
    ctx.fillStyle = P.dark;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.rotate(s.gt * 0.15);
    ctx.fillStyle = 'rgba(234,224,204,0.08)';
    for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s.W, (i / 18) * TAU, (i / 18) * TAU + 0.12); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const e = wk.ease.cubicOut(k);
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(0.6 + 0.4 * e, 0.6 + 0.4 * e);
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.fillStyle = P.paper;
    ctx.fillRect(-560 * u, -95 * u, 1120 * u, 190 * u);
    ctx.fillStyle = P.ink;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(120 * u), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.title, 0, 6 * u);
    ctx.fillStyle = P.paper;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(46 * u));
    ctx.fillText(o.sub, 0, 170 * u);
    ctx.restore();
  };

  /**
   * 旋转飞来的报纸头版：由小到大、边转边停，停住后能读头条。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{masthead:string, headline:string, progress:number}} o
   */
  N.paper = function (ctx, s, o) {
    const u = s.u, k = wk.ease.cubicOut(wk.clamp(o.progress));
    const w = 1100 * u, h = 720 * u;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.rotate((1 - k) * TAU * 1.25);
    ctx.scale(0.05 + 0.95 * k, 0.05 + 0.95 * k);
    ctx.fillStyle = P.white;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = P.ink;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(60 * u), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.masthead, 0, -h / 2 + 60 * u);
    ctx.fillRect(-w / 2 + 40 * u, -h / 2 + 105 * u, w - 80 * u, 5 * u);
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(118 * u), '700');
    ctx.fillText(o.headline, 0, -h / 2 + 230 * u);
    // 正文栏：灰色横线
    ctx.fillStyle = P.mid;
    for (let c = 0; c < 3; c++) for (let i = 0; i < 9; i++) ctx.fillRect(-w / 2 + 40 * u + c * (w - 80 * u) / 3, -h / 2 + 330 * u + i * 38 * u, (w - 80 * u) / 3 - 30 * u, 10 * u);
    ctx.restore();
  };

  /**
   * 街景（缓存）：两侧楼房剪影、电线杆与架空线、路面与轨道。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   */
  N.street = function (ctx, s) {
    const img = wk.c2d.cached(`nr-street:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const u = s.u;
      g.fillStyle = P.light;
      g.fillRect(0, 0, w, h);
      const r = wk.rng(8);
      g.fillStyle = P.mid;
      for (let x = 0; x < w; x += r.range(140, 220) * u) { const bh = r.range(0.25, 0.42) * h; g.fillRect(x, h * 0.6 - bh, r.range(120, 200) * u, bh); }
      g.fillStyle = P.dark;
      for (let x = 0; x < w; x += 70 * u) for (let y = h * 0.28; y < h * 0.56; y += 60 * u) if (r() < 0.5) g.fillRect(x + 20 * u, y, 22 * u, 32 * u);
      g.fillStyle = P.dark;
      g.fillRect(0, h * 0.6, w, h * 0.4);
      g.strokeStyle = P.light;
      g.lineWidth = 6 * u;
      for (const y of [0.8, 0.86]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
      g.strokeStyle = P.ink;
      g.lineWidth = 2 * u;
      g.beginPath(); g.moveTo(0, h * 0.2); g.lineTo(w, h * 0.22); g.stroke();
      for (let x = w * 0.1; x < w; x += w * 0.3) { g.fillStyle = P.ink; g.fillRect(x, h * 0.15, 10 * u, h * 0.65); }
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 有轨电车（侧面）：车身、窗、集电杆接触架空线、轮子。 */
  N.tram = function (ctx, s, x, y, scale = 1) {
    const u = s.u * scale, w = 520 * u, h = 230 * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = P.paper;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h * 0.85, 18 * u); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.dark;
    ctx.fillRect(-w / 2, -h * 0.4, w, h * 0.12);
    ctx.fillStyle = P.ink;
    for (let i = 0; i < 6; i++) ctx.fillRect(-w / 2 + 30 * u + i * 80 * u, -h * 0.88, 58 * u, h * 0.38);
    for (const dx of [-0.3, 0.3]) { ctx.beginPath(); ctx.arc(dx * w, -h * 0.12, 26 * u, 0, TAU); ctx.fill(); }
    ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(-90 * u, -h - 140 * u); ctx.stroke();
    ctx.restore();
  };

  /** 人群剪影：一排人头与肩，帽子挥动（t 驱动）。 */
  N.crowd = function (ctx, s, t, o = {}) {
    const u = s.u, r = wk.rng(o.seed ?? 3), y0 = o.y ?? s.H;
    ctx.save();
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = [P.mid, P.dark, P.ink][row];
      const y = y0 - (2 - row) * 60 * u;
      for (let x = -40 * u; x < s.W + 40 * u; x += r.range(56, 80) * u) {
        const bob = Math.sin(t * 6 + x * 0.05) * 6 * u;
        ctx.beginPath(); ctx.arc(x, y - 120 * u + bob, 28 * u, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.roundRect(x - 44 * u, y - 92 * u + bob, 88 * u, 140 * u, 30 * u); ctx.fill();
        if (r() < 0.35) { const a = -1.2 + Math.sin(t * 8 + x) * 0.5; ctx.lineWidth = 12 * u; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(x + 30 * u, y - 80 * u + bob); ctx.lineTo(x + 30 * u + Math.cos(a) * 80 * u, y - 80 * u + bob + Math.sin(a) * 80 * u); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x + 30 * u + Math.cos(a) * 92 * u, y - 80 * u + bob + Math.sin(a) * 92 * u, 26 * u, 10 * u, a, 0, TAU); ctx.fill(); }
      }
    }
    ctx.restore();
  };

  /** 新闻片后期：褐色调、颗粒、划痕、闪烁、暗角。 */
  N.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.85, contrast: 1.15 });
    wk.post.grain(ctx, s, { amount: 0.28, size: 1.6 });
    wk.post.damage(ctx, s, { scratches: 1, dust: 3, alpha: 0.45 });
    wk.post.flicker(ctx, s, { amount: 0.05 });
    wk.post.vignette(ctx, s, { amount: 0.55 });
  };
})();
