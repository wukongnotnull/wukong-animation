/* 赛博朋克 HUD · 风格积木 —— 挂在 wk.hud 下。依赖 wk.c2d、wk.post（film-post）。
 * 悬浮在城市夜景前的科幻界面层：深靛底上的城市剪影（远景缓存、近楼矢量，可推到一扇窗），
 * 青与品红的细线框、切角面板（从一条线展开）、刻度环、雷达扫描、数据条、滚动的十六进制数字流、
 * 波形、四角括号收缩的锁定框、跳动的读数、状态栏；界面层单独发光，偶尔一小块故障（横向切片错位、色差）。
 * 所有函数是 t 的纯函数；长度都已乘 s.u。
 *
 * 一帧的写法：
 *   wk.hud.city(ctx, s, cityCam, {...});            // 背景城市（分层视差）
 *   const L = wk.hud.layer(s);                        // 界面层（离屏）
 *   wk.hud.panel(L.ctx, {...}); wk.hud.radar(L.ctx, {...}); …
 *   wk.hud.compose(ctx, s, L, { t, glitch });         // 发光叠加、故障、扫描线、颗粒
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const H = (wk.hud = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  H.palette = {
    night: '#05060F', indigo: '#0C0F2A', haze: '#3E1C6E', cyan: '#2FF3FF', cyanDim: '#167A8C', magenta: '#FF2BD6',
    yellow: '#FFE14A', white: '#E8FBFF', glass: '#071426', bldg0: '#151A40', bldg1: '#1A1E4C', bldg2: '#1C2050', warm: '#FFB45A',
  };
  const P = H.palette;
  const rgba = (h, a) => C.rgba(h, a);

  // ───────────────────────── 取景 ─────────────────────────

  /** 两个取景按 k 插值（倍数按对数插值）。 */
  H.blend = (a, b, k) => ({ cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
  /** 关键帧取景：keys 为 [[时刻, [cx 比例, cy 比例, 倍数]], …]，两帧之间 sineInOut。 */
  H.camera = function (s, keys, t) {
    let i = 1;
    while (i < keys.length - 1 && t > keys[i][0]) i++;
    const [t0, a] = keys[i - 1], [t1, b] = keys[i];
    return H.blend({ cx: a[0] * s.W, cy: a[1] * s.H, zoom: a[2] }, { cx: b[0] * s.W, cy: b[1] * s.H, zoom: b[2] }, wk.seg(t, t0, t1, 'sineInOut'));
  };
  /** 把取景应用到 ctx（setTransform）。 */
  H.apply = (ctx, s, v) => ctx.setTransform(v.zoom, 0, 0, v.zoom, s.W / 2 - v.cx * v.zoom, s.H / 2 - v.cy * v.zoom);
  /** 世界坐标 → 屏幕坐标。 */
  H.toScreen = (s, v, x, y) => [(x - v.cx) * v.zoom + s.W / 2, (y - v.cy) * v.zoom + s.H / 2];

  // ───────────────────────── 城市夜景 ─────────────────────────

  function skylineLayer(g, s, o) {
    const r = wk.rng(o.seed), W = s.W, Hh = s.H, u = s.u;
    let x = -0.05 * W;
    while (x < 1.05 * W) {
      const w = r.range(o.wMin, o.wMax) * W, h = r.range(o.hMin, o.hMax) * Hh, y = o.base - h;
      g.fillStyle = o.color; g.fillRect(x, y, w, Hh - y);
      if (r() < 0.3) { g.fillRect(x + w * 0.3, y - h * 0.08, w * 0.4, h * 0.08); }
      if (r() < 0.25) { g.fillRect(x + w * 0.48, y - h * 0.28, 2 * u, h * 0.28); }
      // 窗：小亮点网格
      const cw = o.win * u, ch = o.win * 1.6 * u;
      for (let yy = y + ch; yy < Hh - ch; yy += ch * 1.9) for (let xx = x + cw; xx < x + w - cw; xx += cw * 2.2) {
        const q = r();
        if (q < o.lit) { g.fillStyle = q < o.lit * 0.25 ? rgba(P.cyan, r.range(0.25, 0.6)) : rgba(P.warm, r.range(0.25, 0.7)); g.fillRect(xx, yy, cw, ch); }
      }
      // 线框楼：青色轮廓
      if (o.wire && r() < 0.2) { g.strokeStyle = rgba(P.cyan, 0.35); g.lineWidth = 1.2 * u; g.strokeRect(x + 1, y, w - 2, Hh - y); for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x, y + k * h * 0.2); g.lineTo(x + w, y + k * h * 0.2); g.stroke(); } }
      x += w + r.range(0, 0.012) * W;
    }
  }

  /**
   * 城市夜景：深靛天空与地平线的紫色雾光、三层楼群剪影（远层缓存、带窗光与少量青色线框楼），
   * 楼顶红色航标灯慢闪；近处一栋矢量画的高楼（窗格逐个亮灭，目标窗是暖光百叶窗，推到特写也清楚）。
   * 视差：远层随取景只推 30% / 55%，近楼 100%。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{cx:number, cy:number, zoom:number}} v 城市取景
   * @param {{t:number, tower?:{x:number, y:number, w:number, cols:number, rows:number, target:number[]}, seed?:number}} o target 为 [列, 行]
   * @returns {{target:number[]|null}} 目标窗的世界坐标中心与宽高 [x, y, w, h]
   */
  H.city = function (ctx, s, v, o) {
    const W = s.W, Hh = s.H, u = s.u, t = o.t, seed = o.seed ?? 1;
    const sky = C.cached(`hud-sky:${W}x${Hh}`, W, Hh, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, Hh);
      gr.addColorStop(0, P.night); gr.addColorStop(0.55, P.indigo); gr.addColorStop(0.8, P.haze); gr.addColorStop(1, '#1A0E36');
      g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      // 城市天光：地平线上粉与青的大片辉光
      for (const [x, c] of [[0.25, 'rgba(255,43,214,0.22)'], [0.7, 'rgba(47,243,255,0.14)']]) {
        const rg = g.createRadialGradient(x * W, 0.78 * Hh, 0, x * W, 0.78 * Hh, 0.5 * W);
        rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, W, Hh);
      }
    });
    const layers = [
      { f: 0.3, img: C.cached(`hud-city0:${W}x${Hh}:${seed}`, W, Hh, (g) => skylineLayer(g, s, { seed: seed * 7 + 1, base: 0.74 * Hh, wMin: 0.03, wMax: 0.07, hMin: 0.12, hMax: 0.3, color: P.bldg0, win: 3, lit: 0.24 })) },
      { f: 0.55, img: C.cached(`hud-city1:${W}x${Hh}:${seed}`, W, Hh, (g) => skylineLayer(g, s, { seed: seed * 7 + 2, base: 0.86 * Hh, wMin: 0.05, wMax: 0.1, hMin: 0.2, hMax: 0.45, color: P.bldg1, win: 4, lit: 0.3, wire: true })) },
    ];
    const lv = (f) => ({ cx: wk.lerp(W / 2, v.cx, f), cy: wk.lerp(Hh / 2, v.cy, f), zoom: 1 + (v.zoom - 1) * f });
    ctx.save();
    H.apply(ctx, s, lv(0.15)); ctx.drawImage(sky, -W * 0.1, -Hh * 0.1, W * 1.2, Hh * 1.2);
    layers.forEach((L, i) => {
      H.apply(ctx, s, lv(L.f));
      ctx.drawImage(L.img, 0, 0);
      // 雾：层与层之间一道紫色地雾
      const fg = ctx.createLinearGradient(0, 0.6 * Hh, 0, Hh);
      fg.addColorStop(0, 'rgba(60,20,110,0)'); fg.addColorStop(1, `rgba(60,20,110,${0.35 - i * 0.1})`);
      ctx.fillStyle = fg; ctx.fillRect(-W * 0.2, 0.6 * Hh, W * 1.4, 0.5 * Hh);
      // 航标灯
      const r = wk.rng(seed * 31 + i);
      for (let k = 0; k < 6; k++) {
        const x = r() * W, y = r.range(0.45, 0.62) * Hh + i * 0.08 * Hh, on = 0.5 + 0.5 * Math.sin(t * 2.2 + k * 1.7);
        ctx.fillStyle = `rgba(255,60,60,${0.3 + 0.6 * on})`; ctx.beginPath(); ctx.arc(x, y, (2 + i) * u, 0, TAU); ctx.fill();
      }
    });
    // 近楼（矢量）
    H.apply(ctx, s, v);
    let target = null;
    const T = o.tower;
    if (T) {
      const cols = T.cols, rows = T.rows, ww = T.w / (cols * 1.6 + 0.6), wh = ww * 1.5, gapX = ww * 0.6, gapY = wh * 0.55;
      const th = rows * (wh + gapY) + gapY;
      ctx.fillStyle = P.bldg2; ctx.fillRect(T.x, T.y, T.w, Hh - T.y + th);
      ctx.fillStyle = '#151A46'; ctx.fillRect(T.x, T.y, T.w * 0.04, Hh);
      ctx.strokeStyle = rgba(P.cyan, 0.25); ctx.lineWidth = 1.5 * u; ctx.strokeRect(T.x, T.y, T.w, Hh * 2);
      ctx.fillStyle = P.bldg2; ctx.fillRect(T.x + T.w * 0.35, T.y - 0.05 * Hh, T.w * 0.3, 0.05 * Hh);
      ctx.fillRect(T.x + T.w * 0.48, T.y - 0.12 * Hh, 3 * u, 0.07 * Hh);
      const r = wk.rng(seed * 101);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = T.x + gapX + i * (ww + gapX), y = T.y + gapY + j * (wh + gapY), q = r(), ph = r() * TAU;
        const isT = T.target && T.target[0] === i && T.target[1] === j;
        let lit = q < 0.32 ? 1 : 0;
        if (q > 0.95) lit = Math.sin(t * 0.7 + ph) > 0.3 ? 1 : 0; // 少数窗慢慢亮灭
        if (isT) { target = [x + ww / 2, y + wh / 2, ww, wh]; lit = 1; }
        ctx.fillStyle = lit ? (isT ? P.warm : q < 0.08 ? rgba(P.cyan, 0.55) : rgba(P.warm, 0.42 + q)) : '#080A1C';
        ctx.fillRect(x, y, ww, wh);
        if (isT) {
          const g = ctx.createLinearGradient(0, y, 0, y + wh);
          g.addColorStop(0, '#FFE2A8'); g.addColorStop(1, '#E58A3A');
          ctx.fillStyle = g; ctx.fillRect(x, y, ww, wh);
          ctx.fillStyle = 'rgba(90,40,10,0.35)';
          for (let k = 1; k < 10; k++) ctx.fillRect(x, y + (k * wh) / 10, ww, wh * 0.025);
          // 窗台上一盆植物的剪影
          ctx.fillStyle = 'rgba(40,18,8,0.85)';
          ctx.fillRect(x + ww * 0.62, y + wh * 0.78, ww * 0.2, wh * 0.22);
          for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x + ww * (0.64 + k * 0.04), y + wh * (0.66 - (k % 2) * 0.06), ww * 0.05, wh * 0.11, (k - 2) * 0.4, 0, TAU); ctx.fill(); }
          ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = Math.max(1, ww * 0.05); ctx.strokeRect(x, y, ww, wh);
          ctx.beginPath(); ctx.moveTo(x + ww / 2, y); ctx.lineTo(x + ww / 2, y + wh); ctx.stroke();
        }
      }
    }
    ctx.restore();
    return { target };
  };

  /** 近楼第 i 列、第 j 行窗的世界坐标 [中心 x, 中心 y, 宽, 高]（与 city 的排法一致）。 */
  H.towerWindow = function (T, i, j) {
    const ww = T.w / (T.cols * 1.6 + 0.6), wh = ww * 1.5, gapX = ww * 0.6, gapY = wh * 0.55;
    return [T.x + gapX + i * (ww + gapX) + ww / 2, T.y + gapY + j * (wh + gapY) + wh / 2, ww, wh];
  };

  // ───────────────────────── 界面层 ─────────────────────────

  /** 界面层：本帧新建的离屏画布，界面元素都画在这里，最后由 compose 发光叠加。 */
  H.layer = (s) => C.offscreen(s.W, s.H);

  /** 切角矩形路径（左上与右下切角）。 */
  H.chamfer = function (ctx, x, y, w, h, c) {
    c = Math.min(c, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + c); ctx.closePath();
  };

  /**
   * 切角面板：open 0→1 从中线的一条细线横向展开（0–0.45），再纵向撑开（0.35–0.8），最后内容自上而下扫出（0.7–1）。
   * 收起把 open 从 1 退回 0。半透明深底、细边框、切角处加粗短线、左上标题标签。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, open?:number, cut?:number, color?:string, title?:string, draw?:(ctx:CanvasRenderingContext2D, inner:{x:number,y:number,w:number,h:number}, k:number)=>void, u:number}} o
   */
  H.panel = function (ctx, o) {
    const k = wk.clamp(o.open ?? 1), u = o.u, col = o.color || P.cyan;
    if (k <= 0) return;
    const kw = wk.ease.cubicOut(wk.seg(k, 0, 0.45)), kh = wk.ease.cubicOut(wk.seg(k, 0.35, 0.8)), kc = wk.seg(k, 0.7, 1);
    const ww = Math.max(2 * u, o.w * kw), hh = Math.max(2 * u, o.h * kh), x = o.x + (o.w - ww) / 2, y = o.y + (o.h - hh) / 2, cut = (o.cut ?? 18) * u;
    ctx.save();
    H.chamfer(ctx, x, y, ww, hh, cut);
    ctx.fillStyle = rgba(P.glass, 0.55 * kh); ctx.fill();
    ctx.strokeStyle = rgba(col, 0.85); ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 4 * u;
    const cc = Math.min(cut, ww / 2, hh / 2);
    ctx.beginPath(); ctx.moveTo(x, y + cc + 22 * u * kh); ctx.lineTo(x, y + cc); ctx.lineTo(x + cc, y); ctx.lineTo(x + cc + 22 * u * kw, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + ww, y + hh - cc - 22 * u * kh); ctx.lineTo(x + ww, y + hh - cc); ctx.lineTo(x + ww - cc, y + hh); ctx.lineTo(x + ww - cc - 22 * u * kw, y + hh); ctx.stroke();
    if (kc > 0) {
      if (o.title) {
        ctx.globalAlpha = kc;
        ctx.font = wk.font('Noto Sans SC', Math.round(17 * u), '700');
        const tw = ctx.measureText(o.title).width + 24 * u;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x + cut + 6 * u, y - 2 * u); ctx.lineTo(x + cut + 6 * u + tw, y - 2 * u); ctx.lineTo(x + cut + tw - 6 * u, y + 24 * u); ctx.lineTo(x + cut + 6 * u, y + 24 * u); ctx.closePath(); ctx.fill();
        ctx.fillStyle = P.night; ctx.textBaseline = 'middle'; ctx.fillText(o.title, x + cut + 16 * u, y + 11 * u);
        ctx.globalAlpha = 1;
      }
      if (o.draw) {
        const inner = { x: o.x + 14 * u, y: o.y + 34 * u, w: o.w - 28 * u, h: o.h - 46 * u };
        ctx.save();
        ctx.beginPath(); ctx.rect(inner.x - 2 * u, inner.y - 4 * u, inner.w + 4 * u, (inner.h + 8 * u) * kc); ctx.clip();
        o.draw(ctx, inner, kc);
        ctx.restore();
        if (kc < 1) { ctx.fillStyle = rgba(col, 0.8); ctx.fillRect(inner.x, inner.y + inner.h * kc - 1 * u, inner.w, 2 * u); }
      }
    }
    ctx.restore();
  };

  /**
   * 刻度环（准星）：外圈 72 格刻度、两段反向慢转的弧、十字留缝与四个三角标。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number, r:number, t:number, open?:number, color?:string, u:number}} o
   */
  H.ring = function (ctx, o) {
    const k = wk.clamp(o.open ?? 1), u = o.u, r = o.r, col = o.color || P.cyan;
    if (k <= 0) return;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 1.4 * u;
    const nT = Math.floor(72 * k);
    for (let i = 0; i < nT; i++) { const a = (i / 72) * TAU - Math.PI / 2, l = i % 6 ? 8 : 16; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r - l * u), Math.sin(a) * (r - l * u)); ctx.stroke(); }
    ctx.lineWidth = 3 * u; ctx.strokeStyle = col;
    const a0 = o.t * 0.35;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, r * 0.82, a0 + (i * TAU) / 3, a0 + (i * TAU) / 3 + 1.1 * k); ctx.stroke(); }
    ctx.strokeStyle = rgba(P.magenta, 0.8); ctx.lineWidth = 2 * u;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(0, 0, r * 0.62, -a0 * 1.4 + i * Math.PI, -a0 * 1.4 + i * Math.PI + 0.7 * k); ctx.stroke(); }
    ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 1.4 * u;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); ctx.stroke();
      ctx.save(); ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(r + 6 * u, 0); ctx.lineTo(r + 18 * u, -7 * u); ctx.lineTo(r + 18 * u, 7 * u); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  };

  /**
   * 雷达：三圈距离环、十字与 10° 刻度、扫描扇（锥形渐变拖尾）、回波点（扫过时亮、之后渐暗）；
   * 目标回波（target 为下标）在 lockAt 之后变品红并加方框。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, t:number, blips?:number[][], target?:number, lockAt?:number, speed?:number, u:number}} o blips 为 [[角度, 距离比例], …]
   */
  H.radar = function (ctx, o) {
    const u = o.u, r = o.r, a = (o.t * (o.speed ?? 1.6)) % TAU;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.fillStyle = rgba(P.glass, 0.6); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(P.cyan, 0.45); ctx.lineWidth = 1.2 * u;
    for (const f of [0.33, 0.66, 1]) { ctx.beginPath(); ctx.arc(0, 0, r * f, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    for (let i = 0; i < 36; i++) { const b = (i / 36) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(b) * r, Math.sin(b) * r); ctx.lineTo(Math.cos(b) * r * (i % 3 ? 0.97 : 0.93), Math.sin(b) * r * (i % 3 ? 0.97 : 0.93)); ctx.stroke(); }
    const cg = ctx.createConicGradient(a - 1.2, 0, 0);
    cg.addColorStop(0, rgba(P.cyan, 0)); cg.addColorStop(1.2 / TAU, rgba(P.cyan, 0.45)); cg.addColorStop(1.2 / TAU + 0.001, rgba(P.cyan, 0)); cg.addColorStop(1, rgba(P.cyan, 0));
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = P.cyan; ctx.lineWidth = 2.2 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
    (o.blips || []).forEach(([ba, bd], i) => {
      const since = (((a - ba) % TAU) + TAU) % TAU, b = Math.exp(-since / 2.2);
      const x = Math.cos(ba) * bd * r, y = Math.sin(ba) * bd * r;
      const isT = i === o.target && o.t >= (o.lockAt ?? Infinity);
      ctx.fillStyle = isT ? P.magenta : rgba(P.cyan, 0.25 + 0.75 * b);
      ctx.beginPath(); ctx.arc(x, y, (isT ? 6 : 4) * u, 0, TAU); ctx.fill();
      if (isT) { ctx.strokeStyle = P.magenta; ctx.lineWidth = 2 * u; ctx.strokeRect(x - 14 * u, y - 14 * u, 28 * u, 28 * u); }
    });
    ctx.restore();
  };

  /**
   * 数据条：n 根竖条，高度按 rate 次 / 秒跳变（取整的时间驱动噪声）。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number, w:number, h:number, n?:number, t:number, rate?:number, seed?:number, color?:string, u:number}} o
   */
  H.bars = function (ctx, o) {
    const n = o.n ?? 12, nz = wk.noise(o.seed ?? 3), step = Math.floor(o.t * (o.rate ?? 6)), bw = o.w / n;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const v = wk.clamp(0.55 + 0.45 * nz.n2(i * 0.7, step * 0.35));
      const hh = o.h * v;
      ctx.fillStyle = rgba(o.color || P.cyan, 0.15); ctx.fillRect(o.x + i * bw + 1 * o.u, o.y, bw - 3 * o.u, o.h);
      ctx.fillStyle = v > 0.92 ? P.magenta : o.color || P.cyan; ctx.fillRect(o.x + i * bw + 1 * o.u, o.y + o.h - hh, bw - 3 * o.u, hh);
    }
    ctx.restore();
  };

  const HEX = '0123456789ABCDEF';
  /**
   * 十六进制数字流：等宽字一行行向上滚动（speed 行 / 秒），每行内容由行号种子决定；少数行品红高亮。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number, w:number, h:number, t:number, speed?:number, size?:number, seed?:number, u:number}} o
   */
  H.hex = function (ctx, o) {
    const size = o.size ?? 16 * o.u, lh = size * 1.45, sp = o.speed ?? 4, pos = o.t * sp, first = Math.floor(pos), frac = pos - first;
    const rows = Math.ceil(o.h / lh) + 1;
    ctx.save();
    ctx.beginPath(); ctx.rect(o.x, o.y, o.w, o.h); ctx.clip();
    ctx.font = wk.font('JetBrains Mono', Math.round(size), '500'); ctx.textBaseline = 'top';
    const per = Math.max(1, Math.floor((o.w - size * 5) / (size * 1.85)));
    for (let k = 0; k < rows; k++) {
      const idx = first + k, r = wk.rng(((o.seed ?? 1) * 100003 + idx * 7919) >>> 0);
      let line = '0x' + (idx * 16).toString(16).toUpperCase().padStart(4, '0') + ' ';
      for (let b = 0; b < per; b++) line += ' ' + HEX[r.int(0, 15)] + HEX[r.int(0, 15)];
      const y = o.y + (k - frac) * lh, hot = r() < 0.1;
      ctx.fillStyle = hot ? P.magenta : rgba(P.cyan, 0.45 + 0.4 * (k / rows));
      ctx.fillText(line, o.x, y);
    }
    ctx.restore();
  };

  /**
   * 波形：两条叠加的正弦 + 噪声曲线（青主、品红副），按 t 向左流动；中线与刻度。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number, w:number, h:number, t:number, seed?:number, u:number}} o
   */
  H.wave = function (ctx, o) {
    const u = o.u, nz = wk.noise(o.seed ?? 5), mid = o.y + o.h / 2;
    ctx.save();
    ctx.strokeStyle = rgba(P.cyan, 0.25); ctx.lineWidth = 1 * u;
    ctx.beginPath(); ctx.moveTo(o.x, mid); ctx.lineTo(o.x + o.w, mid); ctx.stroke();
    for (let i = 0; i <= 10; i++) { const x = o.x + (o.w * i) / 10; ctx.beginPath(); ctx.moveTo(x, mid - 4 * u); ctx.lineTo(x, mid + 4 * u); ctx.stroke(); }
    [[P.cyan, 1, 2], [P.magenta, 0.55, 1.4]].forEach(([c, amp, lw], j) => {
      ctx.strokeStyle = c; ctx.lineWidth = lw * u;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const f = i / 120, x = o.x + f * o.w, ph = f * 14 + o.t * (3 + j * 1.3);
        const y = mid + (Math.sin(ph) * 0.5 + Math.sin(ph * 2.7 + j) * 0.25 + nz.n1(f * 9 + o.t * 2 + j * 9) * 0.25) * o.h * 0.42 * amp * Math.sin(f * Math.PI);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    });
    ctx.restore();
  };

  /**
   * 读数：小标签 + 大号等宽数字。value 为字符串（调用方按 t 算好）。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number, label:string, value:string, size?:number, color?:string, align?:CanvasTextAlign, u:number}} o
   */
  H.readout = function (ctx, o) {
    const u = o.u, size = o.size ?? 34 * u;
    ctx.save();
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = rgba(P.cyan, 0.7); ctx.font = wk.font('Noto Sans SC', Math.round(size * 0.42), '500');
    ctx.fillText(o.label, o.x, o.y - size * 0.95);
    ctx.fillStyle = o.color || P.white; ctx.font = wk.font('JetBrains Mono', Math.round(size), '700');
    ctx.fillText(o.value, o.x, o.y);
    ctx.restore();
  };

  /** 跳动的数字：从 a 到 b（k 0..1），末几位按 rate 次 / 秒乱跳，k=1 时稳定。返回字符串。 */
  H.jumpNum = function (a, b, k, t, o = {}) {
    const digits = o.digits ?? 4, rate = o.rate ?? 12;
    let v = wk.lerp(a, b, wk.clamp(k));
    if (k < 1) v += (wk.rng(Math.floor(t * rate) * 31 + (o.seed ?? 1))() - 0.5) * Math.abs(b - a) * 0.08 * (1 - k);
    const d = o.decimals ?? 0;
    return v.toFixed(d).padStart(digits + (d ? d + 1 : 0), '0');
  };

  /**
   * 锁定框：四角括号从 size × spread 收缩到 size（k 0→1，分三段收紧），带对角细线与距离刻度；
   * 锁住（k=1）后变品红、外加黄色警示角标与「已锁定」标签（标签每秒闪 2 次，只在 lockAt 后 0.6 秒内）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, size:number, k:number, t?:number, lockedAt?:number, label?:string, u:number}} o size 为框的半边长
   */
  H.lock = function (ctx, o) {
    const u = o.u, k = wk.clamp(o.k);
    if (k <= 0) return;
    const stepK = (Math.floor(k * 3) + wk.ease.cubicOut((k * 3) % 1)) / 3;
    const kk = k >= 1 ? 1 : stepK;
    const half = o.size * wk.lerp(2.4, 1, kk), rot = (1 - kk) * 0.35, locked = k >= 1;
    const col = locked ? P.magenta : P.cyan, L = Math.max(14 * u, half * 0.35);
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(rot);
    ctx.strokeStyle = col; ctx.lineWidth = 3 * u; ctx.lineCap = 'square';
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath(); ctx.moveTo(sx * half, sy * (half - L)); ctx.lineTo(sx * half, sy * half); ctx.lineTo(sx * (half - L), sy * half); ctx.stroke();
    }
    ctx.lineWidth = 1 * u; ctx.strokeStyle = rgba(col, 0.5);
    ctx.setLineDash([4 * u, 6 * u]);
    ctx.beginPath(); ctx.moveTo(-half * 1.6, 0); ctx.lineTo(-half * 1.1, 0); ctx.moveTo(half * 1.1, 0); ctx.lineTo(half * 1.6, 0); ctx.moveTo(0, -half * 1.6); ctx.lineTo(0, -half * 1.1); ctx.moveTo(0, half * 1.1); ctx.lineTo(0, half * 1.6); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    if (locked) {
      const t = o.t ?? 0, since = t - (o.lockedAt ?? t);
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.fillStyle = P.yellow;
      for (const [sx, sy] of [[-1, -1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(sx * (half + 8 * u), sy * (half + 8 * u)); ctx.lineTo(sx * (half + 8 * u) - sx * 22 * u, sy * (half + 8 * u)); ctx.lineTo(sx * (half + 8 * u), sy * (half + 8 * u) - sy * 22 * u); ctx.closePath(); ctx.fill(); }
      const blinkOff = since < 0.6 && Math.floor(since * 4) % 2 === 1;
      if (!blinkOff) {
        ctx.font = wk.font('Noto Sans SC', Math.round(22 * u), '900');
        const label = o.label || '已锁定', tw = ctx.measureText(label).width + 22 * u;
        ctx.fillStyle = P.magenta; ctx.fillRect(half + 14 * u, -half, tw, 34 * u);
        ctx.fillStyle = P.night; ctx.textBaseline = 'middle'; ctx.fillText(label, half + 25 * u, -half + 17 * u);
      }
      ctx.restore();
    }
  };

  /**
   * 状态栏：屏幕底部的一行切角长条，从中间向两侧展开（k 0→1），左侧状态灯，文字分段用竖线隔开。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number, y:number, w:number, h:number, k:number, items:string[], t?:number, u:number}} o
   */
  H.statusbar = function (ctx, o) {
    const u = o.u, k = wk.ease.cubicOut(wk.clamp(o.k));
    if (k <= 0) return;
    const ww = o.w * k, x = o.x + (o.w - ww) / 2;
    ctx.save();
    H.chamfer(ctx, x, o.y, ww, o.h, 12 * u);
    ctx.fillStyle = rgba(P.glass, 0.7); ctx.fill();
    ctx.strokeStyle = P.cyan; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.clip();
    const tk = wk.seg(o.k, 0.6, 1);
    ctx.globalAlpha = tk;
    const cy = o.y + o.h / 2;
    ctx.fillStyle = P.magenta; ctx.beginPath(); ctx.arc(x + 26 * u, cy, 7 * u, 0, TAU); ctx.fill();
    ctx.font = wk.font('Noto Sans SC', Math.round(o.h * 0.42), '700'); ctx.textBaseline = 'middle';
    let tx = x + 48 * u;
    o.items.forEach((it, i) => {
      ctx.fillStyle = i === 0 ? P.white : rgba(P.cyan, 0.9);
      ctx.fillText(it, tx, cy + 1 * u);
      tx += ctx.measureText(it).width + 22 * u;
      if (i < o.items.length - 1) { ctx.fillStyle = rgba(P.cyan, 0.5); ctx.fillRect(tx - 12 * u, cy - o.h * 0.25, 2 * u, o.h * 0.5); }
    });
    ctx.restore();
  };

  /** 角标框：画面四角的 L 形细线与小字坐标（取景框感）。 */
  H.frame = function (ctx, s, o = {}) {
    const u = s.u, m = (o.margin ?? 34) * u, L = 60 * u, k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.strokeStyle = rgba(P.cyan, 0.8 * k); ctx.lineWidth = 2 * u;
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [s.W - m, m, -1, 1], [s.W - m, s.H - m, -1, -1], [m, s.H - m, 1, -1]]) {
      ctx.beginPath(); ctx.moveTo(x, y + sy * L * k); ctx.lineTo(x, y); ctx.lineTo(x + sx * L * k, y); ctx.stroke();
    }
    ctx.restore();
  };

  // ───────────────────────── 合成 ─────────────────────────

  /**
   * 故障：在几条横带里把画面横向错位并叠一点品红 / 青色差（只由 t 决定，k 为强度 0..1）。
   * 只用于短暂的一小段（≤ 0.4 秒），带子总高不超过画高 15%。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number}} s @param {{k:number, t:number, seed?:number}} o
   */
  H.glitch = function (ctx, s, o) {
    const k = wk.clamp(o.k);
    if (k <= 0) return;
    const u = s.u, r = wk.rng(((o.seed ?? 3) * 977 + Math.floor(o.t * 15) * 131) >>> 0);
    const src = C.offscreen(s.W, s.H); src.ctx.drawImage(ctx.canvas, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 4; i++) {
      const y = r() * s.H, h = r.range(0.01, 0.035) * s.H, dx = r.range(-1, 1) * 40 * u * k;
      ctx.drawImage(src.canvas, 0, y, s.W, h, dx, y, s.W, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35 * k;
      ctx.fillStyle = i % 2 ? P.magenta : P.cyan;
      ctx.fillRect(r() * s.W * 0.6, y, r.range(0.15, 0.4) * s.W, h * 0.5);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  };

  /**
   * 合成：界面层发光叠加（缩小模糊后 lighter）、界面层本身（alpha 控制闪断）、故障横带、
   * 慢慢下移的扫描亮线、细扫描线、颗粒与暗角。
   * @param {CanvasRenderingContext2D} ctx @param {{W:number,H:number,u:number,frame:number}} s
   * @param {{canvas:HTMLCanvasElement}} L 界面层
   * @param {{t:number, alpha?:number, glitch?:number, sweep?:number, glow?:number}} o sweep 扫描亮线周期（秒，0 为不画）
   */
  H.compose = function (ctx, s, L, o) {
    const u = s.u, t = o.t, a = o.alpha ?? 1;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = C.offscreen(s.W / 2, s.H / 2);
    g.ctx.filter = `blur(${5 * u}px)`; g.ctx.drawImage(L.canvas, 0, 0, s.W / 2, s.H / 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (o.glow ?? 0.9) * a; ctx.drawImage(g.canvas, 0, 0, s.W, s.H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a; ctx.drawImage(L.canvas, 0, 0);
    ctx.globalAlpha = 1;
    const per = o.sweep ?? 5;
    if (per > 0) {
      const y = ((t / per) % 1) * s.H * 1.2 - 0.1 * s.H;
      const gr = ctx.createLinearGradient(0, y - 0.12 * s.H, 0, y);
      gr.addColorStop(0, 'rgba(47,243,255,0)'); gr.addColorStop(1, 'rgba(47,243,255,0.07)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gr; ctx.fillRect(0, y - 0.12 * s.H, s.W, 0.12 * s.H);
      ctx.fillStyle = 'rgba(47,243,255,0.25)'; ctx.fillRect(0, y, s.W, 1.5 * u);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    H.glitch(ctx, s, { k: o.glitch ?? 0, t });
    wk.post.crt(ctx, s, { lines: 0.18, glow: 0.12, spacing: 3 });
    wk.post.grain(ctx, s, { amount: 0.1 });
  };
})();
