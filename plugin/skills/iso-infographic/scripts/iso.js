/* 等距信息图 · 风格积木 —— 挂在 wk.isoinfo 下。依赖 wk.c2d、wk.line（lineart）。
 * 等距信息图的画面：浅色底上一块块等距地块，上面立着简洁的方块建筑、圆锥树、小车；
 * 一条虚线路径把各站连起来，每站一个编号徽章加说明卡。三面明暗固定：顶面最亮、左面中、右面暗。
 * 世界坐标用格子单位，投影由 wk.line.iso 给出；长度都已乘 s.u。
 */
(function () {
  'use strict';
  const L = wk.line;
  const I = (wk.isoinfo = {});

  /** 底色与主题色（STYLE.md「2. 色彩」） */
  I.palette = {
    bg: '#F3F1EC', // 背景
    tile: '#E3DED3', // 地块
    ink: '#2E3440', // 描边、文字
    green: '#7CB87E', brown: '#A9744F', red: '#E0705A', blue: '#5B8DD6', yellow: '#F2C14E', gray: '#B8BCC6', cream: '#FBF7EF',
  };
  const P = I.palette;
  const sh = L.shade;

  /** 背景（缓存）：浅暖灰、极淡的点阵。每帧第一句。 */
  I.bg = function (ctx, s) {
    const img = wk.c2d.cached(`iso-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(46,52,64,0.06)';
      const st = 28 * s.u;
      for (let y = st / 2; y < h; y += st) for (let x = st / 2; x < w; x += st) { g.beginPath(); g.arc(x, y, 1.4 * s.u, 0, Math.PI * 2); g.fill(); }
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 立方体（三面自动明暗）：color 为基色。参数同 wk.line.box，另收 color、u。 */
  I.block = function (ctx, Pj, o) {
    L.box(ctx, Pj, { ...o, top: sh(o.color, 0.25), left: o.color, right: sh(o.color, -0.18), line: P.ink, width: 1.6 * o.u });
  };

  /** 地块：一块薄板（高 0.15 格），grow 0→1 从地面升起。 */
  I.tile = function (ctx, Pj, o) {
    I.block(ctx, Pj, { ...o, h: 0.15, color: o.color || P.tile });
  };

  /**
   * 圆锥树：树干 + 圆锥树冠（侧影用两段弧线近似），grow 从小长大。
   * @param {CanvasRenderingContext2D} ctx
   * @param {Function} Pj
   * @param {{x:number, y:number, z?:number, h?:number, color?:string, grow?:number, u:number}} o
   */
  I.tree = function (ctx, Pj, o) {
    const g = wk.ease.cubicOut(wk.clamp(o.grow ?? 1));
    if (g <= 0) return;
    const h = (o.h ?? 1) * g, z = o.z ?? 0;
    const [bx, by] = Pj(o.x, o.y, z), [tx, ty] = Pj(o.x, o.y, z + h * 1.6);
    const r = h * 0.45 * (by - Pj(o.x, o.y, z + 1)[1]);
    ctx.save();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.6 * o.u;
    ctx.fillStyle = P.brown;
    ctx.fillRect(bx - r * 0.12, by - r * 0.9, r * 0.24, r * 0.9);
    ctx.strokeRect(bx - r * 0.12, by - r * 0.9, r * 0.24, r * 0.9);
    const c = o.color || P.green;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(bx + r, by - r * 0.6);
    ctx.quadraticCurveTo(bx, by - r * 0.2, bx - r, by - r * 0.6);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(bx + r, by - r * 0.6);
    ctx.quadraticCurveTo(bx + r * 0.3, by - r * 0.35, bx, by - r * 0.4);
    ctx.closePath();
    ctx.fillStyle = sh(c, -0.18);
    ctx.fill();
    ctx.restore();
  };

  /**
   * 建筑：方块楼身 + 窗格（左右两面各一排小方窗），可选斜屋顶色块与烟囱。
   * @param {CanvasRenderingContext2D} ctx
   * @param {Function} Pj
   * @param {{x:number, y:number, w:number, d:number, h:number, color:string, roof?:string, chimney?:boolean, grow?:number, u:number}} o
   */
  I.building = function (ctx, Pj, o) {
    const g = wk.clamp(o.grow ?? 1);
    if (g <= 0) return;
    I.block(ctx, Pj, o);
    const h = o.h * wk.ease.cubicOut(g);
    if (g > 0.85) {
      ctx.save();
      ctx.fillStyle = P.cream;
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 1.2 * o.u;
      const win = (pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.stroke(); };
      const n = Math.max(1, Math.round(o.w * 1.5));
      for (let i = 0; i < n; i++) {
        const x0 = o.x + (o.w * (i + 0.25)) / n, x1 = x0 + (o.w * 0.5) / n;
        win([Pj(x0, o.y + o.d, h * 0.45), Pj(x1, o.y + o.d, h * 0.45), Pj(x1, o.y + o.d, h * 0.75), Pj(x0, o.y + o.d, h * 0.75)]);
      }
      const m = Math.max(1, Math.round(o.d * 1.5));
      for (let i = 0; i < m; i++) {
        const y0 = o.y + (o.d * (i + 0.25)) / m, y1 = y0 + (o.d * 0.5) / m;
        win([Pj(o.x + o.w, y0, h * 0.45), Pj(o.x + o.w, y1, h * 0.45), Pj(o.x + o.w, y1, h * 0.75), Pj(o.x + o.w, y0, h * 0.75)]);
      }
      ctx.restore();
    }
    if (o.chimney) I.block(ctx, Pj, { x: o.x + o.w * 0.65, y: o.y + o.d * 0.15, z: h, w: o.w * 0.18, d: o.d * 0.18, h: o.h * 0.45, color: P.gray, grow: wk.seg(g, 0.6, 1), u: o.u });
    if (o.roof) I.block(ctx, Pj, { x: o.x - 0.05, y: o.y - 0.05, z: h, w: o.w + 0.1, d: o.d + 0.1, h: 0.12, color: o.roof, grow: wk.seg(g, 0.7, 1), u: o.u });
  };

  /**
   * 烟：从一点升起的几团圆（随时间上升、变大、变淡，循环）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[]} at 画面坐标
   * @param {{t:number, size:number, alpha?:number}} o
   */
  I.smoke = function (ctx, at, o) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const q = (o.t * 0.35 + i / 4) % 1;
      ctx.globalAlpha = (o.alpha ?? 1) * 0.5 * (1 - q);
      ctx.fillStyle = P.gray;
      ctx.beginPath();
      ctx.arc(at[0] + q * o.size * 0.8, at[1] - q * o.size * 3, o.size * (0.35 + q * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 路径：地面上的一条折线（世界坐标），虚线、按进度画出。
   * @returns {number[]|null} 当前笔尖（画面坐标）
   */
  I.route = function (ctx, Pj, pts, o) {
    return L.path(ctx, pts.map(([x, y]) => Pj(x, y, 0.16)), { color: P.ink, width: 2.4 * o.u, dash: [10 * o.u, 8 * o.u], progress: o.progress, alpha: 0.6 });
  };

  /** 沿世界坐标折线取第 q（0..1）处的点与方向。 */
  I.along = function (pts, q) {
    let total = 0;
    const seg = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
    let t = wk.clamp(q) * total;
    for (let i = 0; i < seg.length; i++) {
      if (t <= seg[i] || i === seg.length - 1) {
        const k = seg[i] ? Math.min(1, t / seg[i]) : 0;
        return { x: wk.lerp(pts[i][0], pts[i + 1][0], k), y: wk.lerp(pts[i][1], pts[i + 1][1], k), dx: pts[i + 1][0] - pts[i][0], dy: pts[i + 1][1] - pts[i][1] };
      }
      t -= seg[i];
    }
    return { x: pts[0][0], y: pts[0][1], dx: 1, dy: 0 };
  };

  /** 小货车：车厢 + 车头两个方块，朝 dx/dy 方向（只分 x、y 两个轴向）。 */
  I.truck = function (ctx, Pj, o) {
    const alongX = Math.abs(o.dx) >= Math.abs(o.dy);
    const w = alongX ? 0.9 : 0.5, d = alongX ? 0.5 : 0.9;
    I.block(ctx, Pj, { x: o.x - w / 2, y: o.y - d / 2, z: 0.16, w, d, h: 0.45, color: o.color || P.cream, u: o.u });
    const cab = alongX ? { x: o.x + (o.dx > 0 ? w / 2 : -w / 2 - 0.3), y: o.y - d / 2, w: 0.3, d } : { x: o.x - w / 2, y: o.y + (o.dy > 0 ? d / 2 : -d / 2 - 0.3), w, d: 0.3 };
    I.block(ctx, Pj, { ...cab, z: 0.16, h: 0.35, color: P.red, u: o.u });
  };

  /**
   * 编号徽章 + 说明卡：从世界点引出一根竖线，顶端一个圆形编号，旁边一张白卡写标题与一行说明。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[]} anchor 画面坐标（被说明的物体顶部）
   * @param {{num:number|string, title:string, text:string, color:string, side?:'left'|'right', lift?:number, progress?:number, u:number}} o
   */
  I.badge = function (ctx, anchor, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u, lift = (o.lift ?? 90) * u, r = 22 * u;
    const top = [anchor[0], anchor[1] - lift];
    L.path(ctx, [anchor, top], { color: P.ink, width: 1.6 * u, progress: wk.seg(pr, 0, 0.35) });
    const k = wk.seg(pr, 0.3, 0.6);
    if (k <= 0) return;
    ctx.save();
    ctx.translate(top[0], top[1]);
    ctx.scale(wk.ease.cubicOut(k), wk.ease.cubicOut(k));
    ctx.fillStyle = o.color;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    L.label(ctx, String(o.num), { x: top[0], y: top[1] + 1 * u, size: 24 * u, color: P.ink, family: 'Inter', weight: '700', align: 'center', progress: k });
    const kc = wk.seg(pr, 0.55, 1);
    if (kc <= 0) return;
    const right = (o.side ?? 'right') === 'right';
    const cw = 300 * u, ch = 92 * u, cx = right ? top[0] + r + 12 * u : top[0] - r - 12 * u - cw, cy = top[1] - ch / 2;
    ctx.save();
    ctx.globalAlpha = wk.ease.sineInOut(kc);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 10 * u);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    L.label(ctx, o.title, { x: cx + 18 * u, y: cy + 30 * u, size: 28 * u, color: P.ink, family: 'Noto Sans SC', weight: '700', progress: kc });
    L.label(ctx, o.text, { x: cx + 18 * u, y: cy + 66 * u, size: 21 * u, color: '#5A6070', family: 'Noto Sans SC', progress: kc });
  };

  /** 大标题：左上角粗体一行，副标题一行；垫一块与背景同色的底板，推近时地块滑到下面也压不到字。 */
  I.title = function (ctx, text, sub, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), '800');
    const tw = ctx.measureText(text).width, pad = o.size * 0.5;
    ctx.globalAlpha = wk.ease.sineInOut(wk.seg(k, 0, 0.4));
    ctx.fillStyle = P.bg;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = o.size * 0.03;
    ctx.beginPath();
    ctx.roundRect(o.x - pad, o.y - o.size * 0.95, tw + pad * 2, o.size * (sub ? 2.55 : 1.9), o.size * 0.22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    L.label(ctx, text, { x: o.x, y: o.y, size: o.size, color: P.ink, family: 'Noto Sans SC', weight: '800', progress: o.progress });
    if (sub) L.label(ctx, sub, { x: o.x, y: o.y + o.size * 0.95, size: o.size * 0.46, color: '#5A6070', family: 'Noto Sans SC', progress: wk.seg(o.progress ?? 1, 0.4, 1) });
  };
})();
