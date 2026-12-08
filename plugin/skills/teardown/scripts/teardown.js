/* 爆炸拆解 · 风格积木 —— 挂在 wk.teardown 下。依赖 wk.c2d、wk.line（lineart）。
 * 爆炸图的画面：白底上一件产品的侧视线稿，沿一条点划轴线把零件一个个拉开排好，
 * 每个零件一个编号引线，角落一张零件表。零件是浅灰平涂 + 细墨线，只有编号用一点橙色。
 * 零件用"侧视的回转体"描述（沿 x 轴的一串截面半径），也可以直接给多边形。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const L = wk.line;
  const T = (wk.teardown = {});

  /** 白底、墨线、灰阶与橙色编号（STYLE.md「2. 色彩」） */
  T.palette = {
    bg: '#F6F6F3', ink: '#1F2226', grid: '#D9DBDE',
    g1: '#FFFFFF', g2: '#E6E8EB', g3: '#C9CDD3', g4: '#9EA4AD', metal: '#D8DCE2', glass: '#DCEBF5',
    accent: '#F26B3A',
  };
  const P = T.palette;

  /** 白底（缓存）：极淡的方格。每帧第一句。 */
  T.bg = function (ctx, s) {
    const img = wk.c2d.cached(`td-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg;
      g.fillRect(0, 0, w, h);
      L.grid(g, { x: 0, y: 0, w, h, step: 40 * s.u, major: 4, color: P.grid, alpha: 0.35, majorAlpha: 0.6, width: Math.max(1, s.u) });
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 回转体零件（侧视）：profile 是 [[x, r], …]（沿轴的位置与半径，x 从 0 起），在 (ox, cy) 处画出上下对称的外形，
   * 平涂 + 墨线 + 上半部一道高光 + 下半部一道暗带；ribs 给出要画的竖向分隔线位置。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{profile:number[][], ox:number, cy:number, fill?:string, ribs?:number[], knurl?:number[], u:number, progress?:number, alpha?:number}} o
   */
  T.part = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const top = o.profile.map(([x, r]) => [o.ox + x, o.cy - r]);
    const bot = o.profile.map(([x, r]) => [o.ox + x, o.cy + r]).reverse();
    const poly = [...top, ...bot];
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    const kf = wk.seg(pr, 0.5, 1);
    if (kf > 0) {
      ctx.globalAlpha *= kf;
      ctx.beginPath();
      poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = o.fill || P.g2;
      ctx.fill();
      ctx.save();
      ctx.clip();
      const x0 = o.ox, x1 = o.ox + o.profile[o.profile.length - 1][0];
      const rMax = Math.max(...o.profile.map((p) => p[1]));
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x0, o.cy - rMax * 0.75, x1 - x0, rMax * 0.22);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(x0, o.cy + rMax * 0.35, x1 - x0, rMax * 0.7);
      if (o.knurl) {
        ctx.strokeStyle = 'rgba(31,34,38,0.35)';
        ctx.lineWidth = 1 * o.u;
        for (let x = o.knurl[0]; x < o.knurl[1]; x += 6 * o.u) { ctx.beginPath(); ctx.moveTo(o.ox + x, o.cy - rMax); ctx.lineTo(o.ox + x + 6 * o.u, o.cy + rMax); ctx.stroke(); }
      }
      ctx.restore();
      ctx.globalAlpha /= kf;
    }
    L.path(ctx, poly, { color: P.ink, width: 2 * o.u, closed: true, progress: wk.seg(pr, 0, 0.6) });
    for (const rx of o.ribs || []) {
      const r = rAt(o.profile, rx);
      L.path(ctx, [[o.ox + rx, o.cy - r], [o.ox + rx, o.cy + r]], { color: P.ink, width: 1.2 * o.u, progress: wk.seg(pr, 0.4, 0.8) });
    }
    ctx.restore();
  };

  function rAt(profile, x) {
    for (let i = 1; i < profile.length; i++) if (x <= profile[i][0]) { const [x0, r0] = profile[i - 1], [x1, r1] = profile[i]; return r0 + (r1 - r0) * ((x - x0) / Math.max(1e-6, x1 - x0)); }
    return profile[profile.length - 1][1];
  }
  T.rAt = rAt;

  /** 弹簧（侧视）：在 (ox, cy) 起长 len、半径 r、n 圈的锯齿线。 */
  T.spring = function (ctx, o) {
    const pts = [];
    for (let i = 0; i <= o.n * 2; i++) pts.push([o.ox + (o.len * i) / (o.n * 2), o.cy + (i % 2 ? o.r : -o.r)]);
    L.path(ctx, pts, { color: P.ink, width: 2.2 * o.u, progress: o.progress });
  };

  /**
   * 爆炸偏移：第 i 个零件在爆炸进度 k 时沿轴移动的距离（零件依次拉开，越靠外越远）。
   * @param {number[]} gaps 每个零件相对原位要移动的距离（像素）
   * @param {number} i @param {number} k 0..1
   */
  T.offset = function (gaps, i, k) {
    // 离中心越远的零件越晚拉开、走得越远
    const far = Math.abs(gaps[i]) / Math.max(1, ...gaps.map(Math.abs));
    return gaps[i] * wk.ease.cubicInOut(wk.seg(k, far * 0.25, 0.75 + far * 0.25));
  };

  /** 轴线：零件之间的点划导线。 */
  T.axis = function (ctx, x0, x1, y, o) {
    L.path(ctx, [[x0, y], [x1, y]], { color: P.g4, width: 1.2 * o.u, dash: [16 * o.u, 5 * o.u, 3 * o.u, 5 * o.u], progress: o.progress });
  };

  /** 编号引线（橙色编号圆圈 + 墨色名称）。参数同 wk.line.callout，另收 u。 */
  T.callout = function (ctx, from, to, o) {
    L.callout(ctx, from, to, { color: P.ink, width: 1.3 * o.u, size: 26 * o.u, family: 'Noto Sans SC', ...o, num: undefined });
    if (o.num === undefined) return;
    const k = wk.seg(o.progress ?? 1, 0.55, 1);
    if (k <= 0) return;
    const right = to[0] >= from[0];
    const r = 17 * o.u, cx = to[0] + (right ? -1 : 1) * 0 + (right ? -r - 30 * o.u : r + 30 * o.u);
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.fillStyle = P.accent;
    ctx.beginPath();
    ctx.arc(cx, to[1], r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    L.label(ctx, String(o.num), { x: cx, y: to[1] + 1 * o.u, size: 20 * o.u, color: '#FFFFFF', family: 'Inter', weight: '700', align: 'center', progress: k });
  };

  /**
   * 零件表：右下角的表格（编号、名称、数量），逐行出现。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, rows:[string|number,string,string][], progress?:number, u:number}} o
   */
  T.table = function (ctx, o) {
    const u = o.u, pr = o.progress ?? 1, rh = 34 * u, cw = [56 * u, 220 * u, 70 * u], w = cw[0] + cw[1] + cw[2];
    const h = rh * (o.rows.length + 1);
    L.rect(ctx, o.x, o.y, w, h, { color: P.ink, width: 1.6 * u, progress: wk.seg(pr, 0, 0.3) });
    L.path(ctx, [[o.x, o.y + rh], [o.x + w, o.y + rh]], { color: P.ink, width: 1.2 * u, progress: wk.seg(pr, 0.1, 0.35) });
    const head = ['#', '零件', '数量'];
    head.forEach((t, j) => L.label(ctx, t, { x: o.x + cw.slice(0, j).reduce((a, b) => a + b, 0) + 12 * u, y: o.y + rh / 2, size: 17 * u, color: P.g4, family: 'Noto Sans SC', weight: '700', progress: wk.seg(pr, 0.2, 0.4) }));
    o.rows.forEach((row, i) => {
      const k = wk.stagger(wk.seg(pr, 0.3, 1), i, o.rows.length, 0, 1, 0.5);
      row.forEach((t, j) => L.label(ctx, String(t), { x: o.x + cw.slice(0, j).reduce((a, b) => a + b, 0) + 12 * u, y: o.y + rh * (i + 1.5), size: 17 * u, color: j === 0 ? P.accent : P.ink, family: j === 0 ? 'Inter' : 'Noto Sans SC', weight: j === 0 ? '700' : '', progress: k }));
    });
  };

  /** 标题：左上角两行（名称粗体、说明细体）。 */
  T.title = function (ctx, text, sub, o) {
    L.label(ctx, text, { x: o.x, y: o.y, size: o.size, color: P.ink, family: 'Noto Sans SC', weight: '800', progress: o.progress });
    L.label(ctx, sub, { x: o.x, y: o.y + o.size * 0.95, size: o.size * 0.5, color: P.g4, family: 'Noto Sans SC', progress: wk.seg(o.progress ?? 1, 0.4, 1) });
  };
})();
