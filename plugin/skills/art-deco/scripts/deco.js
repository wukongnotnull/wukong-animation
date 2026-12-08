/* 装饰艺术 · 风格积木 —— 挂在 wk.deco 下。依赖 wk.c2d、wk.line（lineart 的按进度画折线）。
 * 二三十年代装饰艺术的几何华丽：墨黑 / 深蓝绿的底，金线与金属渐变，少量象牙白；严格左右对称；
 * 放射扇形日出纹、阶梯退台、扇贝与人字纹、细密平行金线、几何化的高楼 / 拱门 / 喷泉，带边框的铭牌与窄高宽字距的字。
 * 动画：金线沿路径画出、扇形逐片展开、阶梯逐层升起、高光斜扫金属面。
 * 用法（长度都是调用方坐标里的像素；示范片在 1920×1080 的设计坐标里画）：
 *   const D = wk.deco;
 *   D.bg(ctx, s);
 *   D.fan(ctx, { x: 960, y: 900, r0: 110, r1: 640, n: 13, open: k, sweep });
 *   D.frame(ctx, { x: 60, y: 60, w: 1800, h: 960, progress: k2 });
 * 一切对称的东西都从中线向两侧同时展开。没有随机。
 */
(function () {
  'use strict';
  const C = wk.c2d, LN = wk.line;
  const D = (wk.deco = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  D.palette = { ink: '#0B0D10', teal: '#123A3F', deep: '#0C2328', gold: '#C9A24A', light: '#F3DC97', dark: '#6E5020', ivory: '#EFE6CF' };
  const K = D.palette;

  /** 底（缓存）：深蓝绿，四周压到墨黑。每帧第一句（画在画面坐标里）。 */
  D.bg = function (ctx, s) {
    const img = C.cached(`deco-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = K.ink;
      g.fillRect(0, 0, w, h);
      const r = g.createRadialGradient(w / 2, h * 0.55, h * 0.1, w / 2, h * 0.55, Math.hypot(w, h) * 0.6);
      r.addColorStop(0, K.teal);
      r.addColorStop(0.55, K.deep);
      r.addColorStop(1, K.ink);
      g.fillStyle = r;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 金属渐变：沿 (x0,y0)→(x1,y1) 的暗金—金—亮金—金—暗金；sweep 0..1 给了就在该处多一道很亮的斜高光；
   * soft 为 true 时两头不压暗（给字用，免得边上的字发褐）。
   * @returns {CanvasGradient}
   */
  D.gold = function (ctx, x0, y0, x1, y1, sweep, soft) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, soft ? K.gold : K.dark);
    g.addColorStop(0.3, K.gold);
    g.addColorStop(0.5, K.light);
    g.addColorStop(0.7, K.gold);
    g.addColorStop(1, soft ? K.gold : K.dark);
    if (sweep != null && sweep > 0 && sweep < 1) {
      // 高光是叠在上面的一道窄带：在原有颜色之间插入
      const a = Math.max(0.001, sweep - 0.06), b = Math.min(0.999, sweep + 0.06);
      const base = (p) => (p < 0.3 ? K.gold : p < 0.7 ? K.light : K.gold);
      g.addColorStop(a, base(a));
      g.addColorStop(sweep, '#FFF6D8');
      g.addColorStop(b, base(b));
    }
    return g;
  };
  /** 斜扫的金属渐变（左上到右下，覆盖 [x, y, w, h]）。 */
  D.metal = (ctx, x, y, w, h, sweep, soft) => D.gold(ctx, x, y, x + w, y + h, sweep, soft);

  /**
   * 金线：折线按进度画出。color 缺省为金；pts 闭合时给 closed。
   * @param {{w?:number, progress?:number, color?:string|CanvasGradient, closed?:boolean, cap?:CanvasLineCap}} [o]
   */
  D.line = function (ctx, pts, o = {}) {
    ctx.save();
    ctx.strokeStyle = o.color || K.gold;
    const tip = LN.path(ctx, pts, { width: o.w ?? 2.4, progress: o.progress ?? 1, closed: o.closed, cap: o.cap || 'butt' });
    ctx.restore();
    return tip;
  };

  /** 对称地画一条从中点出发、向两头同时画出的折线（pts 从左到右，中点在中线上）。 */
  D.mirrorLine = function (ctx, pts, o = {}) {
    const m = Math.floor(pts.length / 2), left = pts.slice(0, m + 1).reverse(), right = pts.slice(m);
    D.line(ctx, left, o);
    D.line(ctx, right, o);
  };

  /** 中线两侧对称展开的进度：第 i 个（0 在中间）在 [0,1] 里何时出现。 */
  const sym = (k, i, n, overlap = 0.6) => wk.stagger(k, i, n, 0, 1, overlap);

  /**
   * 细密平行金线：一组竖线，从中间一根向两侧依次由下往上画出。
   * @param {{x:number, y:number, w:number, h:number, gap:number, w0?:number, progress?:number, color?:string}} o
   */
  D.pinstripes = function (ctx, o) {
    const n = Math.floor(o.w / o.gap / 2), cx = o.x + o.w / 2, p = o.progress ?? 1;
    for (let i = 0; i <= n; i++) {
      const k = wk.ease.sineInOut(sym(p, i, n + 1, 0.85));
      if (k <= 0) continue;
      for (const sd of i ? [-1, 1] : [1]) {
        const x = cx + sd * i * o.gap;
        D.line(ctx, [[x, o.y + o.h], [x, o.y + o.h * (1 - k)]], { w: o.w0 ?? 1.4, color: o.color || K.dark });
      }
    }
  };

  /**
   * 放射金线：从 (x, y) 出发，a0..a1 之间 n 条，从中间一条向两侧依次伸出。
   * @param {{x:number, y:number, r0:number, r1:number, n:number, a0?:number, a1?:number, progress?:number, w?:number, color?:string}} o
   */
  D.rays = function (ctx, o) {
    const a0 = o.a0 ?? Math.PI, a1 = o.a1 ?? TAU, n = o.n, mid = (n - 1) / 2, p = o.progress ?? 1;
    for (let i = 0; i < n; i++) {
      const k = wk.ease.sineOut(sym(p, Math.round(Math.abs(i - mid)), Math.ceil(n / 2), 0.8));
      if (k <= 0) continue;
      const a = a0 + ((a1 - a0) * (i + 0.5)) / n, ca = Math.cos(a), sa = Math.sin(a), r = o.r0 + (o.r1 - o.r0) * k;
      D.line(ctx, [[o.x + ca * o.r0, o.y + sa * o.r0], [o.x + ca * r, o.y + sa * r]], { w: o.w ?? 1.6, color: o.color || K.dark });
    }
  };

  /**
   * 扇形日出纹：a0..a1 之间 n 片楔形，从中间一片向两侧逐片展开；单数片金属面、双数片深色，金线勾边；
   * 外面套 rings 道同心金弧，里面一个金色半圆（太阳）。
   * @param {{x:number, y:number, r0:number, r1:number, n:number, a0?:number, a1?:number, open?:number, rings?:number, sweep?:number}} o
   */
  D.fan = function (ctx, o) {
    const a0 = o.a0 ?? Math.PI, a1 = o.a1 ?? TAU, n = o.n, mid = (n - 1) / 2, p = o.open ?? 1, x = o.x, y = o.y;
    if (p <= 0) return;
    const gm = D.metal(ctx, x - o.r1, y - o.r1, o.r1 * 2, o.r1, o.sweep);
    for (let i = 0; i < n; i++) {
      const d = Math.round(Math.abs(i - mid)), k = wk.ease.cubicOut(sym(p, d, Math.ceil(n / 2), 0.7));
      if (k <= 0) continue;
      const w = (a1 - a0) / n, c = a0 + w * (i + 0.5), ha = (w / 2) * k, r1 = o.r0 + (o.r1 - o.r0) * (0.55 + 0.45 * k);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r1, c - ha, c + ha);
      ctx.arc(x, y, o.r0, c + ha, c - ha, true);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? gm : K.deep;
      ctx.fill();
      ctx.strokeStyle = K.gold;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'miter';
      ctx.stroke();
      // 深色片上一根中线
      if (i % 2) D.line(ctx, [[x + Math.cos(c) * (o.r0 + 14), y + Math.sin(c) * (o.r0 + 14)], [x + Math.cos(c) * (r1 - 14), y + Math.sin(c) * (r1 - 14)]], { w: 1.4 });
      ctx.restore();
    }
    // 同心金弧：随展开从中间向两侧画出
    const rings = o.rings ?? 3;
    for (let j = 0; j < rings; j++) {
      const r = o.r1 + 18 + j * 16, k = wk.seg(p, 0.3 + j * 0.12, 0.9 + j * 0.1, 'sineInOut');
      if (k <= 0) continue;
      const c = (a0 + a1) / 2, h = ((a1 - a0) / 2) * k;
      ctx.save();
      ctx.strokeStyle = j === 0 ? K.gold : K.dark;
      ctx.lineWidth = j === 0 ? 3 : 1.8;
      ctx.beginPath(); ctx.arc(x, y, r, c - h, c + h); ctx.stroke();
      ctx.restore();
    }
    // 太阳
    const ks = wk.ease.cubicOut(wk.seg(p, 0, 0.4));
    if (ks > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, o.r0 * 0.82 * ks, a0, a1);
      ctx.closePath();
      ctx.fillStyle = D.metal(ctx, x - o.r0, y - o.r0, o.r0 * 2, o.r0, o.sweep);
      ctx.fill();
      ctx.strokeStyle = K.light; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
  };

  /**
   * 带阶梯切角的双线边框：从顶边中点向两侧同时画出，绕到底边中点会合。
   * @param {{x:number, y:number, w:number, h:number, step?:number, gap?:number, progress?:number, w0?:number, color?:string}} o
   *   step 为切角每一级的大小；gap 为内外两道线的间距
   */
  D.framePts = function (x, y, w, h, st) {
    const cx = x + w / 2, R = x + w, B = y + h;
    // 从顶边中点顺时针到底边中点（右半），每个角是两级阶梯
    return [[cx, y], [R - 2 * st, y], [R - 2 * st, y + st], [R - st, y + st], [R - st, y + 2 * st], [R, y + 2 * st], [R, B - 2 * st], [R - st, B - 2 * st], [R - st, B - st], [R - 2 * st, B - st], [R - 2 * st, B], [cx, B]];
  };
  D.frame = function (ctx, o) {
    const st = o.step ?? 26, gap = o.gap ?? 12, p = o.progress ?? 1;
    if (p <= 0) return;
    for (const [d, lw, col] of [[0, o.w0 ?? 3, o.color || K.gold], [gap, (o.w0 ?? 3) * 0.55, K.gold]]) {
      const half = D.framePts(o.x + d, o.y + d, o.w - 2 * d, o.h - 2 * d, st), cx = o.x + o.w / 2;
      const mirror = half.map(([px, py]) => [2 * cx - px, py]);
      D.line(ctx, half, { w: lw, progress: wk.seg(p, d ? 0.15 : 0, d ? 1 : 0.85, 'sineInOut'), color: col });
      D.line(ctx, mirror, { w: lw, progress: wk.seg(p, d ? 0.15 : 0, d ? 1 : 0.85, 'sineInOut'), color: col });
    }
  };

  /**
   * 人字纹带：一排 V 形金线，从中间向两侧画出。
   * @param {{x:number, y:number, w:number, h:number, n:number, rows?:number, progress?:number, w0?:number, color?:string}} o
   */
  D.chevron = function (ctx, o) {
    const p = o.progress ?? 1, cw = o.w / o.n, rows = o.rows ?? 2, mid = (o.n - 1) / 2;
    for (let i = 0; i < o.n; i++) {
      const k = sym(p, Math.round(Math.abs(i - mid)), Math.ceil(o.n / 2), 0.7);
      if (k <= 0) continue;
      const x = o.x + i * cw;
      for (let r = 0; r < rows; r++) {
        const yy = o.y + (o.h / rows) * r;
        D.line(ctx, [[x, yy + o.h / rows * 0.2], [x + cw / 2, yy + o.h / rows * 0.85], [x + cw, yy + o.h / rows * 0.2]], { w: o.w0 ?? 2, progress: k, color: o.color, cap: 'square' });
      }
    }
  };

  /**
   * 竖向人字纹柱：一列 ^ 形金线，从下往上画出（拱门两侧的柱）。
   * @param {{x:number, y:number, w:number, h:number, n:number, progress?:number, w0?:number}} o
   */
  D.chevronColumn = function (ctx, o) {
    const p = o.progress ?? 1, ch = o.h / o.n;
    for (let i = 0; i < o.n; i++) {
      const k = wk.stagger(p, i, o.n, 0, 1, 0.7);
      if (k <= 0) continue;
      const y = o.y + o.h - i * ch;
      D.line(ctx, [[o.x, y - ch * 0.15], [o.x + o.w / 2, y - ch * 0.85], [o.x + o.w, y - ch * 0.15]], { w: o.w0 ?? 2, progress: k, cap: 'square' });
    }
  };

  /**
   * 扇贝纹：一排排相接的半圆（像鱼鳞 / 水波），错半个排开，从中间向两侧画出。
   * @param {{x:number, y:number, w:number, rows:number, r:number, progress?:number, w0?:number, color?:string}} o
   */
  D.scallop = function (ctx, o) {
    const p = o.progress ?? 1, cx = o.x + o.w / 2, n = Math.ceil(o.w / (2 * o.r) / 2) + 1;
    for (let row = 0; row < o.rows; row++) {
      const y = o.y + row * o.r * 0.9, off = row % 2 ? o.r : 0;
      for (let i = 0; i <= n; i++) {
        const k = sym(p, i + row, n + o.rows, 0.75);
        if (k <= 0) continue;
        for (const sd of [-1, 1]) {
          const x = cx + sd * (i * 2 * o.r + off);
          if (sd < 0 && i === 0 && !off) continue;
          if (x < o.x - o.r || x > o.x + o.w + o.r) continue;
          ctx.save();
          ctx.strokeStyle = o.color || K.gold;
          ctx.lineWidth = o.w0 ?? 2;
          ctx.beginPath();
          ctx.arc(x, y, o.r, Math.PI, Math.PI + Math.PI * k);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  };

  /**
   * 阶梯退台的高楼：一层层自下而上升起（上一层从下一层的背后升出来）。
   * 立面是深蓝绿，金线勾边，竖向细金线分格，格里有象牙白的窗。
   * @param {{x:number, base:number, tiers:number[][], rise?:number, sweep?:number, lit?:number, seed?:number, crown?:boolean, spire?:number}} o
   *   tiers 为自下而上的 [宽, 高]；rise 0..1 为升起进度；lit 0..1 为亮窗的比例
   */
  D.tower = function (ctx, o) {
    const n = o.tiers.length, p = o.rise ?? 1, r = wk.rng(o.seed ?? 3);
    const tops = [];
    let y = o.base;
    for (const [w, h] of o.tiers) { tops.push(y - h); y -= h; }
    const winSeed = o.tiers.map(() => r() * 1000);
    // 从最高一层画到最低一层：低的层盖住高的层升起前藏在后面的部分
    for (let i = n - 1; i >= 0; i--) {
      const [w, h] = o.tiers[i], k = wk.ease.cubicOut(wk.stagger(p, i, n, 0, 1, 0.45)), bottom = i ? tops[i - 1] : o.base;
      if (k <= 0) continue;
      const yy = tops[i] + (1 - k) * (h + 6), x0 = o.x - w / 2;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0 - 40, -4000, w + 80, bottom + 4000); ctx.clip();
      // 立面
      const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(0, K.ink); g.addColorStop(0.5, K.teal); g.addColorStop(1, K.ink);
      ctx.fillStyle = g;
      ctx.fillRect(x0, yy, w, h + 8);
      // 竖向细金线与窗
      const cols = Math.max(3, Math.round(w / 34)), cw = w / cols, rr = wk.rng(winSeed[i]);
      for (let c = 1; c < cols; c++) D.line(ctx, [[x0 + c * cw, yy + 10], [x0 + c * cw, yy + h + 8]], { w: 1.3, color: K.dark });
      const rows = Math.floor((h - 24) / 30), half = Math.ceil(cols / 2), lit = [];
      for (let c = 0; c < half; c++) for (let q = 0; q < rows; q++) lit[c * rows + q] = rr() < (o.lit ?? 0.45);
      for (let c = 0; c < cols; c++) for (let q = 0; q < rows; q++) {
        const cm = Math.min(c, cols - 1 - c); // 左右镜像：亮窗也对称
        const mc = Math.abs(c - (cols - 1) / 2) <= 0.5; // 中轴一列总是亮的
        if (!lit[cm * rows + q] && !mc) continue;
        ctx.fillStyle = K.ivory;
        ctx.fillRect(x0 + c * cw + cw * 0.3, yy + 22 + q * 30, cw * 0.4, 16);
      }
      // 层顶的檐：一道粗金线、一道细金线
      ctx.fillStyle = D.metal(ctx, x0, yy - 10, w, 20, o.sweep);
      ctx.fillRect(x0 - 8, yy - 8, w + 16, 10);
      D.line(ctx, [[x0, yy + 8], [x0 + w, yy + 8]], { w: 1.4 });
      ctx.strokeStyle = K.gold; ctx.lineWidth = 2.2;
      ctx.strokeRect(x0, yy, w, h + 8);
      ctx.restore();
    }
    // 楼冠：顶层上的小扇与尖塔
    const kc = wk.seg(p, 0.85, 1);
    if (kc > 0) {
      const top = tops[n - 1], tw = o.tiers[n - 1][0];
      if (o.crown !== false) D.fan(ctx, { x: o.x, y: top - 10, r0: tw * 0.12, r1: tw * 0.48, n: 7, open: kc, rings: 1, sweep: o.sweep });
      if (o.spire) D.line(ctx, [[o.x, top - 10], [o.x, top - 10 - o.spire * kc]], { w: 3, color: K.light });
    }
  };

  /**
   * 阶梯拱门：外廓是几级退台的拱，按进度从底部两侧向顶部画出（三道线）。
   * @param {{x:number, base:number, w:number, h:number, steps:number, progress?:number, sweep?:number}} o
   * @returns {number[][]} 内廓点列（从左下到右下），可作裁剪
   */
  D.archPts = function (x, base, w, h, steps, inset = 0) {
    const pts = [], hw = w / 2 - inset, top = base - h + inset, sh = (h * 0.45) / steps, sw = (hw * 0.6) / steps;
    pts.push([x - hw, base]);
    let cx = x - hw, cy = base - h * 0.55;
    pts.push([cx, cy]);
    for (let i = 0; i < steps; i++) { cx += sw; pts.push([cx, cy]); cy -= sh; pts.push([cx, Math.max(top, cy)]); }
    pts.push([x, Math.max(top, cy)]);
    const right = pts.slice(0, -1).reverse().map(([px, py]) => [2 * x - px, py]);
    return [...pts, ...right];
  };
  D.arch = function (ctx, o) {
    const p = o.progress ?? 1;
    for (const [d, lw] of [[0, 3.2], [14, 1.6], [26, 1.2]]) {
      const pts = D.archPts(o.x, o.base, o.w, o.h, o.steps, d), m = Math.floor(pts.length / 2);
      const k = wk.seg(p, d / 80, 0.7 + d / 80, 'sineInOut');
      D.line(ctx, pts.slice(0, m + 1), { w: lw, progress: k, color: d ? K.gold : D.metal(ctx, o.x - o.w / 2, o.base - o.h, o.w, o.h, o.sweep) });
      D.line(ctx, pts.slice(m).reverse(), { w: lw, progress: k, color: d ? K.gold : D.metal(ctx, o.x - o.w / 2, o.base - o.h, o.w, o.h, o.sweep) });
    }
  };

  /**
   * 喷泉：叠起来的三层金属水盘，顶上和每层盘沿喷出对称的抛物线水柱（金色虚线顺着流动）。
   * @param {{x:number, y:number, size:number, t:number, k?:number, sweep?:number}} o y 为底座底边；k 0..1 为水柱伸出多少
   */
  D.fountain = function (ctx, o) {
    const x = o.x, S = o.size, k = o.k ?? 1, t = o.t;
    // 三只碗：[半宽, 碗口 y, 碗深]
    const bowls = [[S * 0.95, o.y - S * 0.36, S * 0.2], [S * 0.6, o.y - S * 0.78, S * 0.15], [S * 0.32, o.y - S * 1.1, S * 0.11]];
    const gm = D.metal(ctx, x - S, o.y - S * 1.3, S * 2, S * 1.3, o.sweep);
    const fillLine = (path, fill, lw) => { ctx.save(); ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = K.light; ctx.lineWidth = lw; ctx.stroke(); ctx.restore(); };
    // 底座：两级台阶
    fillLine(() => { ctx.rect(x - S * 0.42, o.y - S * 0.06, S * 0.84, S * 0.06); ctx.rect(x - S * 0.3, o.y - S * 0.12, S * 0.6, S * 0.06); }, gm, 1.4);
    // 柱身：细柱，碗与碗之间一个球结
    fillLine(() => ctx.rect(x - S * 0.035, bowls[2][1], S * 0.07, o.y - S * 0.12 - bowls[2][1]), gm, 1.2);
    for (const [, by, bd] of bowls) fillLine(() => ctx.ellipse(x, by + bd + S * 0.05, S * 0.07, S * 0.045, 0, 0, Math.PI * 2), gm, 1.2);
    // 水：顶上的一束与碗沿垂下的水帘，金色虚线顺着流
    const flow = (pts, ph, w) => {
      ctx.save();
      ctx.setLineDash([16, 9]);
      ctx.lineDashOffset = -t * 70 + ph;
      ctx.strokeStyle = K.light; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
      ctx.restore();
    };
    const arc = (x0, y0, dx, up, drop) => { const pts = []; for (let i = 0; i <= 24; i++) { const f = (i / 24) * k; pts.push([x0 + dx * f, y0 - up * 4 * f * (1 - f) + drop * f * f]); } return pts; };
    if (k > 0) {
      const top = bowls[2][1] - S * 0.02;
      for (const sd of [-1, 1]) {
        for (let j = 0; j < 4; j++) flow(arc(x, top - S * 0.08, sd * S * (0.1 + j * 0.07), S * (0.42 - j * 0.07), S * 0.08 + j * S * 0.02), j * 6, 2.4);
        bowls.forEach(([w, by], i) => { const ny = i ? bowls[i - 1][1] : o.y - S * 0.12; flow(arc(x + sd * w, by, sd * S * (0.1 + i * 0.03), S * 0.04, ny - by), i * 5 + 3, 2.2); });
      }
      flow([[x, top], [x, top - S * 0.6 * k]], 0, 3);
    }
    // 碗：碗口一道椭圆金线，碗身是向下收的弧形金属面，碗沿下一排小扇贝
    bowls.forEach(([w, by, bd]) => {
      fillLine(() => { ctx.moveTo(x - w, by); ctx.quadraticCurveTo(x - w * 0.8, by + bd * 1.2, x, by + bd); ctx.quadraticCurveTo(x + w * 0.8, by + bd * 1.2, x + w, by); ctx.closePath(); }, gm, 1.6);
      fillLine(() => ctx.ellipse(x, by, w, bd * 0.22, 0, 0, Math.PI * 2), K.deep, 1.8);
      D.scallop(ctx, { x: x - w * 0.62, y: by + bd * 0.62, w: w * 1.24, rows: 1, r: bd * 0.16, w0: 1.3, color: K.dark });
    });
  };

  /**
   * 窄高、宽字距的字：每个字横向压窄，金属渐变填色，自下而上一个个升起显现（从中间向两侧）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, narrow?:number, track?:number, progress?:number, sweep?:number, family?:string, weight?:string, color?:string, order?:'center'|'ltr'}} o
   *   (x, y) 为整行中心；track 为字距（字号的倍数）
   */
  D.title = function (ctx, text, o) {
    const chars = [...text], n = chars.length, size = o.size, nw = o.narrow ?? 0.62, adv = size * nw + (o.track ?? 0.4) * size, p = o.progress ?? 1, mid = (n - 1) / 2;
    const total = adv * (n - 1);
    ctx.save();
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(size), o.weight || '500');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fill = o.color || D.metal(ctx, o.x - total / 2 - size, o.y - size / 2, total + size * 2, size, o.sweep, true);
    chars.forEach((ch, i) => {
      const order = o.order === 'ltr' ? i : Math.round(Math.abs(i - mid)), cnt = o.order === 'ltr' ? n : Math.ceil(n / 2);
      const k = wk.ease.cubicOut(wk.stagger(p, order, cnt, 0, 1, 0.55));
      if (k <= 0) return;
      const x = o.x - total / 2 + i * adv;
      ctx.save();
      ctx.beginPath(); ctx.rect(x - size, o.y - size * 0.62, size * 2, size * 1.24); ctx.clip();
      ctx.translate(x, o.y + (1 - k) * size * 1.1);
      ctx.scale(nw, 1);
      ctx.fillStyle = fill;
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  };

  /**
   * 铭牌：墨黑的牌面、带阶梯切角的双金框、上沿中间一把小扇。
   * @param {{x:number, y:number, w:number, h:number, progress?:number, sweep?:number}} o (x, y) 为中心
   */
  D.plate = function (ctx, o) {
    const p = o.progress ?? 1, x0 = o.x - o.w / 2, y0 = o.y - o.h / 2, st = Math.min(o.w, o.h) * 0.08;
    if (p > 0) {
      ctx.save();
      const half = D.framePts(x0, y0, o.w, o.h, st), full = [...half, ...half.slice(0, -1).reverse().map(([px, py]) => [2 * o.x - px, py])];
      ctx.beginPath(); full.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
      ctx.fillStyle = K.ink;
      ctx.fill();
      ctx.restore();
    }
    D.frame(ctx, { x: x0, y: y0, w: o.w, h: o.h, step: st, gap: 14, progress: wk.seg(p, 0.05, 0.75), w0: 3.4 });
    D.frame(ctx, { x: x0 + 34, y: y0 + 34, w: o.w - 68, h: o.h - 68, step: st * 0.6, gap: 0.001, progress: wk.seg(p, 0.3, 0.95), w0: 1.2, color: K.dark });
    D.fan(ctx, { x: o.x, y: y0 - 4, r0: o.h * 0.07, r1: o.h * 0.3, n: 9, open: wk.seg(p, 0.5, 1), rings: 2, sweep: o.sweep });
  };

  /**
   * 扇形揭开（转场）：新画面从底边中点向上打开的一把扇里出现，扇从中线向两侧张开，两条边上是金线。
   * 先把旧画面画好，再调用它；draw() 里画新画面。k ≥ 1 时直接画新画面。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number} k 0..1
   * @param {()=>void} draw
   */
  D.fanWipe = function (ctx, s, k, draw) {
    if (k <= 0) return;
    if (k >= 1) { draw(); return; }
    const x = s.W / 2, y = s.H * 1.02, R = Math.hypot(s.W / 2, s.H) * 1.05, h = (Math.PI / 2 + 0.02) * k, c = -Math.PI / 2;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, c - h, c + h); ctx.closePath(); ctx.clip();
    draw();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = K.light;
    ctx.lineWidth = 3 * s.u;
    for (const a of [c - h, c + h]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.stroke(); }
    ctx.restore();
  };
})();
