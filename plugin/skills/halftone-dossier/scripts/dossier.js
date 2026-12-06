/* 网点档案 · 风格积木 —— 挂在 wk.dossier 下。依赖 wk.c2d、wk.post（film-post）。
 * 档案卷宗的画面：深色桌面上一只牛皮纸档案夹，里面是泛黄的纸页；照片是报纸式的粗网点，
 * 文字是打字机逐字打出，敏感处用黑条涂掉，最后盖上红色印章。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = (wk.dossier = {});

  /** 色板（STYLE.md「2. 色彩」） */
  D.palette = { desk: '#2B2420', folder: '#C9A46B', folderDark: '#A8854E', paper: '#EFE6D2', ink: '#211E1B', red: '#B8322B', clip: '#9AA0A6' };
  const P = D.palette;

  /** 桌面（缓存）：深色木纹。每帧第一句（推拉时画在取景变换里）。 */
  D.desk = function (ctx, s) {
    const img = C.cached(`dos-desk:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.desk;
      g.fillRect(0, 0, w, h);
      const n = wk.noise(3);
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.lineWidth = 2 * s.u;
      for (let y = 0; y < h; y += 9 * s.u) { g.beginPath(); for (let x = 0; x <= w; x += 30 * s.u) g.lineTo(x, y + n.n2(x / 400, y / 60) * 10 * s.u); g.stroke(); }
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 档案夹：牛皮纸夹（带标签页与标签文字），投影。 */
  D.folder = function (ctx, s, o) {
    const u = s.u;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 30 * u;
    ctx.shadowOffsetY = 12 * u;
    ctx.fillStyle = P.folderDark;
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 10 * u); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.roundRect(o.x + o.w * 0.06, o.y - 46 * u, o.w * 0.28, 60 * u, 10 * u); ctx.fill();
    ctx.restore();
    ctx.fillStyle = P.ink;
    ctx.font = wk.font('JetBrains Mono', Math.round(26 * u), '700');
    ctx.textBaseline = 'middle';
    ctx.fillText(o.label, o.x + o.w * 0.08, o.y - 18 * u);
  };

  /** 纸页（缓存纹理）：泛黄纸、一侧回形针。 */
  D.page = function (ctx, s, o) {
    const u = s.u;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 14 * u;
    ctx.drawImage(C.paper(Math.round(o.w), Math.round(o.h), { color: P.paper, seed: 9, fibers: 120, grain: 0.05, mottle: 0.04 }), o.x, o.y);
    ctx.restore();
    if (o.clip !== false) {
      ctx.save();
      ctx.strokeStyle = P.clip;
      ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.roundRect(o.x + o.w * 0.1, o.y - 30 * u, 36 * u, 110 * u, 18 * u); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(o.x + o.w * 0.1 + 8 * u, o.y - 18 * u, 20 * u, 80 * u, 10 * u); ctx.stroke();
      ctx.restore();
    }
  };

  /**
   * 网点照片：在矩形内按 dark(x, y) 0..1 的深浅铺网点（报纸印刷式），develop 0→1 为显影程度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, step:number, dark:(x:number,y:number)=>number, develop?:number, frame?:boolean, u:number}} o
   */
  D.photo = function (ctx, o) {
    const k = wk.clamp(o.develop ?? 1);
    ctx.save();
    ctx.fillStyle = '#E4DAC4';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    if (k > 0) wk.post.halftone(ctx, { x: o.x, y: o.y, w: o.w, h: o.h, step: o.step, angle: Math.PI / 4, density: (x, y) => o.dark(x, y) * k, color: P.ink });
    if (o.frame !== false) { ctx.strokeStyle = P.ink; ctx.lineWidth = 2 * o.u; ctx.strokeRect(o.x, o.y, o.w, o.h); }
    ctx.restore();
  };

  /**
   * 打字机文字：等宽字逐字打出，每个字有一点上下抖动和浓淡（同一字固定）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string[]} lines
   * @param {{x:number, y:number, size:number, lead?:number, progress?:number, u:number}} o
   * @returns {number[]|null} 当前打字头位置
   */
  D.type = function (ctx, lines, o) {
    const total = lines.reduce((a, l) => a + [...l].length, 0);
    let left = Math.floor(total * wk.clamp(o.progress ?? 1)), head = null;
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '500');
    ctx.textBaseline = 'alphabetic';
    const lead = (o.lead ?? 1.6) * o.size;
    lines.forEach((ln, li) => {
      let x = o.x;
      [...ln].forEach((ch, ci) => {
        if (left <= 0) return;
        const r = wk.rng(li * 1000 + ci + 7);
        ctx.fillStyle = `rgba(33,30,27,${r.range(0.7, 1)})`;
        ctx.fillText(ch, x, o.y + li * lead + r.range(-1.2, 1.2) * o.u);
        x += ctx.measureText(ch).width;
        left--;
        head = [x, o.y + li * lead];
      });
    });
    ctx.restore();
    return head;
  };

  /** 涂黑条：从左往右涂出的黑色矩形（边缘略不齐）。 */
  D.redact = function (ctx, x, y, w, h, k) {
    const e = wk.clamp(k);
    if (e <= 0) return;
    ctx.save();
    ctx.fillStyle = '#121110';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.1);
    ctx.lineTo(x + w * e, y);
    ctx.lineTo(x + w * e, y + h);
    ctx.lineTo(x, y + h * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /** 印章：红色双框斜印，盖下时由大到小、墨色不匀。 */
  D.stamp = function (ctx, s, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const u = s.u, sc = 1 + 0.4 * (1 - wk.ease.cubicOut(k));
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot ?? -0.18);
    ctx.scale(sc, sc);
    ctx.globalAlpha = Math.min(1, k * 2) * 0.85;
    ctx.strokeStyle = P.red;
    ctx.fillStyle = P.red;
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
    const w = ctx.measureText(o.text).width + o.size * 0.8, h = o.size * 1.5;
    ctx.lineWidth = 6 * u; ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = 2 * u; ctx.strokeRect(-w / 2 + 10 * u, -h / 2 + 10 * u, w - 20 * u, h - 20 * u);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.text, 0, 2 * u);
    ctx.globalCompositeOperation = 'destination-out';
    const r = wk.rng(5);
    for (let i = 0; i < 80; i++) { ctx.globalAlpha = r.range(0.2, 0.7); ctx.fillRect(r.range(-w / 2, w / 2), r.range(-h / 2, h / 2), r.range(2, 8) * u, r.range(1, 4) * u); }
    ctx.restore();
  };

  /** 档案后期：轻微褐色、颗粒、暗角。 */
  D.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.15, contrast: 1.05 });
    wk.post.grain(ctx, s, { amount: 0.15 });
    wk.post.vignette(ctx, s, { amount: 0.55 });
  };
})();
