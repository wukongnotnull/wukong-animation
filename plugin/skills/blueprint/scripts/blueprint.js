/* 工程蓝图 · 风格积木 —— 挂在 wk.blueprint 下。依赖 wk.c2d、wk.line（lineart）。
 * 蓝图的画面：深蓝底、白色细线、一张坐标纸；先画中心线和外轮廓，再补结构、尺寸、标注，右下角图框。
 * 线分三级：粗实线（轮廓）、细实线（结构与尺寸）、点划线（中心线）。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const L = wk.line;
  const B = (wk.blueprint = {});

  /** 蓝底与白线（STYLE.md「2. 色彩」） */
  B.palette = {
    paper: '#1E4F8A', // 蓝图底
    deep: '#153B69', // 四角暗
    line: '#EAF2FB', // 白线
    faint: '#9DBBE0', // 网格、次要线
    accent: '#FFD27A', // 修订、强调（极少）
  };
  const P = B.palette;

  /**
   * 蓝图纸（缓存）：蓝底、细网格、轻微的晒图斑驳与暗角。每帧第一句（或画在取景变换里）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   */
  B.paper = function (ctx, s) {
    const img = C.cached(`bp-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.paper;
      g.fillRect(0, 0, w, h);
      const n = wk.noise(5), cell = Math.max(6, Math.round(w / 160));
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
        const v = n.fbm2(x / (w * 0.3), y / (w * 0.3), 3);
        g.fillStyle = v > 0 ? `rgba(255,255,255,${v * 0.05})` : `rgba(0,10,30,${-v * 0.12})`;
        g.fillRect(x, y, cell, cell);
      }
      L.grid(g, { x: 0, y: 0, w, h, step: 24 * s.u, major: 5, color: P.faint, alpha: 0.1, majorAlpha: 0.2, width: Math.max(1, s.u) });
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(5,20,45,0.45)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 粗实线（轮廓）。o 同 wk.line.path，另收 u。 */
  B.outline = (ctx, pts, o) => L.path(ctx, pts, { color: P.line, width: 3 * o.u, ...o });
  /** 细实线（结构、剖面、尺寸界线）。 */
  B.thin = (ctx, pts, o) => L.path(ctx, pts, { color: P.line, width: 1.4 * o.u, alpha: 0.9, ...o });
  /** 点划线（中心线）。 */
  B.center = (ctx, pts, o) => L.path(ctx, pts, { color: P.faint, width: 1.2 * o.u, dash: [18 * o.u, 5 * o.u, 3 * o.u, 5 * o.u], ...o });
  /** 圆（粗或细）。 */
  B.circle = (ctx, cx, cy, r, o) => L.circle(ctx, cx, cy, r, { color: P.line, width: (o.bold ? 3 : 1.4) * o.u, ...o });

  /** 尺寸线（白、细、等宽数字）。参数同 wk.line.dimension，另收 u。 */
  B.dimension = (ctx, a, b, o) => L.dimension(ctx, a, b, { color: P.line, width: 1.2 * o.u, size: 22 * o.u, ...o });
  /** 引线编号标注。参数同 wk.line.callout，另收 u。 */
  B.callout = (ctx, from, to, o) => L.callout(ctx, from, to, { color: P.line, width: 1.3 * o.u, size: 24 * o.u, family: 'Noto Sans SC', ...o });

  /**
   * 图框：外框双线 + 右下标题栏（名称、图号、比例、日期、设计），按进度画出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{title:string, fields:[string,string][], progress?:number}} o
   */
  B.frame = function (ctx, s, o) {
    const u = s.u, pr = o.progress ?? 1, m = 34 * u;
    L.rect(ctx, m, m, s.W - 2 * m, s.H - 2 * m, { color: P.line, width: 2.4 * u, progress: wk.seg(pr, 0, 0.35) });
    L.rect(ctx, m + 8 * u, m + 8 * u, s.W - 2 * m - 16 * u, s.H - 2 * m - 16 * u, { color: P.faint, width: 1 * u, progress: wk.seg(pr, 0.05, 0.4) });
    const bw = 520 * u, rowH = 34 * u, rows = o.fields.length + 1, bh = rowH * rows;
    const x0 = s.W - m - 8 * u - bw, y0 = s.H - m - 8 * u - bh;
    const kb = wk.seg(pr, 0.35, 0.7);
    L.rect(ctx, x0, y0, bw, bh, { color: P.line, width: 1.8 * u, progress: kb });
    for (let i = 1; i < rows; i++) L.path(ctx, [[x0, y0 + i * rowH], [x0 + bw, y0 + i * rowH]], { color: P.line, width: 1 * u, progress: kb });
    L.path(ctx, [[x0 + 150 * u, y0 + rowH], [x0 + 150 * u, y0 + bh]], { color: P.line, width: 1 * u, progress: kb });
    const kt = wk.seg(pr, 0.65, 1);
    L.label(ctx, o.title, { x: x0 + bw / 2, y: y0 + rowH / 2, size: 24 * u, color: P.line, family: 'Noto Sans SC', weight: '600', align: 'center', progress: kt });
    o.fields.forEach(([k, v], i) => {
      L.label(ctx, k, { x: x0 + 14 * u, y: y0 + rowH * (i + 1.5), size: 17 * u, color: P.faint, family: 'Noto Sans SC', progress: kt });
      L.label(ctx, v, { x: x0 + 164 * u, y: y0 + rowH * (i + 1.5), size: 18 * u, color: P.line, progress: kt });
    });
  };

  /**
   * 注释：等宽字的一行说明（如"注：……"），逐字打出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, color?:string}} o
   */
  B.note = (ctx, text, o) => L.label(ctx, text, { color: P.line, family: 'Noto Sans SC', ...o });

  /**
   * 盖章：一个斜放的矩形印（黄色，极少用），淡入。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, text:string, size:number, progress?:number, u:number}} o
   */
  B.stamp = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(-0.12);
    ctx.scale(1 + 0.15 * (1 - pr), 1 + 0.15 * (1 - pr));
    ctx.globalAlpha = wk.ease.sineInOut(pr) * 0.9;
    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 3 * o.u;
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '700');
    const w = ctx.measureText(o.text).width + o.size;
    ctx.strokeRect(-w / 2, -o.size * 0.85, w, o.size * 1.7);
    ctx.fillStyle = P.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.text, 0, 0);
    ctx.restore();
  };
})();
