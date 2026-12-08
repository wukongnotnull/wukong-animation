/* 小人书连环画 · 风格积木 —— 挂在 wk.lhh 下。依赖 wk.c2d（canvas2d）、wk.line（lineart）。
 * 小人书的画面：泛黄的纸页，上面一个双线画框，框里是白描线稿（墨线有粗细、暗处排线），框下是几行宋体说明文字和页码；
 * 一页讲一件事：画框描出、墨线一笔笔勾出、文字逐字排出，然后翻到下一页。只有墨色。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const B = (wk.lhh = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  B.palette = { page: '#EADDBD', paper: '#F1E7CC', ink: '#1E1A17', gray: '#6E655A' };
  const P = B.palette;
  const hash = (a) => { const v = Math.sin(a * 127.1) * 43758.5453; return v - Math.floor(v); };

  /** 泛黄的纸页（缓存纸纹，每帧第一句）。 */
  B.paper = function (ctx, s) {
    const img = wk.c2d.cached(`lhh-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => g.drawImage(wk.c2d.paper(w, h, { color: P.page, seed: 17, fibers: 120, grain: 0.035, mottle: 0.03 }), 0, 0));
    ctx.fillStyle = P.page; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    ctx.drawImage(img, 0, 0);
  };

  /** 版式：画框、说明文字区、页码的位置。 */
  B.layout = function (s) {
    const u = s.u, frame = { x: 150 * u, y: 50 * u, w: s.W - 300 * u, h: 0.67 * s.H };
    return { frame, cap: { x: 190 * u, y: frame.y + frame.h + 36 * u, w: s.W - 380 * u }, folio: [s.W - 150 * u, s.H - 44 * u] };
  };

  /** 画框：框内铺平整的纸色，外粗内细的双线按 k 描出。 */
  B.frame = function (ctx, r, k, u) {
    ctx.fillStyle = P.paper; ctx.fillRect(r.x, r.y, r.w, r.h);
    wk.line.rect(ctx, r.x, r.y, r.w, r.h, { color: P.ink, width: 5 * u, progress: k, cap: 'square' });
    wk.line.rect(ctx, r.x + 10 * u, r.y + 10 * u, r.w - 20 * u, r.h - 20 * u, { color: P.ink, width: 1.5 * u, progress: wk.seg(k, 0.3, 1), cap: 'square' });
  };

  /** 椭圆 / 圆弧的点列（不重复终点，可直接当闭合笔画）。 */
  B.arc = function (cx, cy, rx, ry = rx, a0 = 0, a1 = TAU, n = 20) {
    const full = Math.abs(a1 - a0) >= TAU - 1e-6, out = [];
    for (let i = 0; i < (full ? n : n + 1); i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return out;
  };

  /** 平滑：稀疏控制点插值成圆润的线（closed 为闭合）。 */
  B.smooth = function (pts, seg = 8, closed = false) {
    const n = pts.length, out = [], at = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let j = 0; j < seg; j++) {
        const t = j / seg, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
      }
    }
    out.push(closed ? out[0] : pts[n - 1]);
    return out;
  };

  /**
   * 一笔墨线：按 k 从头画到尾，中间粗两头细（taper 为 false 时粗细均匀），带一点手抖的粗细变化。
   * @param {CanvasRenderingContext2D} ctx @param {number[][]} pts 密集点列 @param {{width:number, k?:number, color?:string, taper?:boolean, seed?:number}} o
   */
  B.ink = function (ctx, pts, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0 || pts.length < 2 || !(o.width > 0)) return;
    const d = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const v = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); d.push(v); total += v; }
    const end = total * k;
    let acc = 0;
    ctx.save(); ctx.strokeStyle = o.color || P.ink; ctx.lineCap = 'round';
    for (let i = 1; i < pts.length && acc < end; i++) {
      const q = (acc + d[i - 1] / 2) / (total || 1), f = Math.min(1, (end - acc) / (d[i - 1] || 1));
      const taper = o.taper === false ? 1 : 0.4 + 0.6 * Math.sqrt(Math.sin(Math.PI * Math.min(0.999, Math.max(0.001, q))));
      ctx.lineWidth = o.width * taper * (0.86 + 0.28 * hash((o.seed ?? 1) + i * 0.37));
      ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f); ctx.stroke();
      acc += d[i - 1];
    }
    ctx.restore();
  };

  const dense = new WeakMap();
  /**
   * 一组笔画：按 k 一笔接一笔画出。每笔 { p 控制点, closed?, raw?（不平滑）, seg?, w?（粗细倍数，0 为不描线）, fill?（true 用纸色盖住后面的线，或给颜色）}。
   * @param {CanvasRenderingContext2D} ctx @param {object[]} strokes @param {number} k @param {{width:number, seed?:number}} o
   */
  B.draw = function (ctx, strokes, k, o) {
    k = wk.clamp(k);
    if (k <= 0) return;
    const n = strokes.length;
    for (let i = 0; i < n; i++) {
      const st = strokes[i], ki = wk.clamp(k * n - i);
      if (ki <= 0) break;
      let pts = dense.get(st);
      if (!pts) { pts = st.raw ? (st.closed ? [...st.p, st.p[0]] : st.p) : B.smooth(st.p, st.seg ?? 8, !!st.closed); dense.set(st, pts); }
      if (st.fill) {
        ctx.save(); if (st.fill !== true) ctx.globalAlpha = ki;
        ctx.fillStyle = st.fill === true ? P.paper : st.fill;
        ctx.beginPath(); pts.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      B.ink(ctx, pts, { width: o.width * (st.w ?? 1), k: ki, seed: (o.seed ?? 0) + i, taper: st.closed ? false : undefined });
    }
  };

  /** 排线：多边形里的一组平行细线（暗部、投影），按 k 一根根排出。 */
  B.hatch = function (ctx, poly, o) { wk.line.hatch(ctx, poly, { spacing: o.spacing, angle: o.angle ?? -0.9, color: P.ink, width: o.width, progress: o.k ?? 1 }); };

  /**
   * 古装人物的笔画（白描）：袍、袖、领、带、头、发。kind 为 adult（束发）、official（戴冠、有须）、child（双髻）；
   * arm 为 down、point（向前指）、up（举手）。(x, y) 为脚下，H 为身高；flip 面向左。
   */
  B.person = function (x, y, H, o = {}) {
    const d = o.flip ? -1 : 1, Q = (px, py) => [x + px * H * d, y + py * H], S = [], kind = o.kind || 'adult', child = kind === 'child';
    const hy = child ? -0.8 : -0.9, hr = child ? 0.1 : 0.062, sh = child ? -0.66 : -0.8, ws = child ? 0.13 : 0.105, wh = child ? 0.19 : 0.17;
    S.push({ p: [Q(-ws, sh), Q(0, sh - 0.012), Q(ws, sh), Q(wh * 0.9, sh * 0.5), Q(wh, -0.03), Q(wh * 0.5, 0), Q(-wh * 0.5, 0), Q(-wh, -0.03), Q(-wh * 0.9, sh * 0.5)], closed: true, fill: true, seg: 6 });
    S.push({ p: [Q(-ws * 0.8, sh + 0.03), Q(-ws - 0.07, sh + 0.2), Q(-ws - 0.06, sh + 0.34), Q(-ws + 0.03, sh + 0.33), Q(-ws * 0.5, sh + 0.18)], closed: true, fill: true, seg: 6 });
    if (o.arm === 'point') { S.push({ p: [Q(ws * 0.7, sh + 0.02), Q(ws + 0.18, sh + 0.01), Q(ws + 0.33, sh + 0.05), Q(ws + 0.33, sh + 0.1), Q(ws + 0.17, sh + 0.2), Q(ws * 0.5, sh + 0.2)], closed: true, fill: true, seg: 6 }); S.push({ p: [Q(ws + 0.33, sh + 0.07), Q(ws + 0.4, sh + 0.055), Q(ws + 0.43, sh + 0.06)], w: 0.9 }); }
    else if (o.arm === 'up') { S.push({ p: [Q(ws * 0.7, sh + 0.05), Q(ws + 0.12, sh - 0.12), Q(ws + 0.17, sh - 0.3), Q(ws + 0.24, sh - 0.28), Q(ws + 0.2, sh - 0.04), Q(ws * 0.7, sh + 0.2)], closed: true, fill: true, seg: 6 }); S.push({ p: [Q(ws + 0.2, sh - 0.3), Q(ws + 0.21, sh - 0.36)], w: 0.9 }); }
    else S.push({ p: [Q(ws * 0.8, sh + 0.03), Q(ws + 0.07, sh + 0.2), Q(ws + 0.06, sh + 0.34), Q(ws - 0.03, sh + 0.33), Q(ws * 0.5, sh + 0.18)], closed: true, fill: true, seg: 6 });
    S.push({ p: [Q(-0.045, sh + 0.005), Q(0.015, sh + 0.13)], w: 0.8 }, { p: [Q(0.05, sh + 0.005), Q(0.0, sh + 0.1)], w: 0.8 });
    if (!child) S.push({ p: [Q(-ws * 1.2, sh + 0.31), Q(0, sh + 0.325), Q(ws * 1.2, sh + 0.31)], w: 1.1 });
    S.push({ p: [Q(-0.03, sh + 0.36), Q(-0.045, sh + 0.6), Q(-0.07, -0.05)], w: 0.7 }, { p: [Q(0.06, sh + 0.36), Q(0.08, sh + 0.62), Q(0.11, -0.05)], w: 0.7 });
    const [hx, hyy] = Q(0, hy);
    S.push({ p: B.arc(hx, hyy, hr * H, hr * H * 1.08, 0, TAU, 14), closed: true, fill: true, seg: 3 });
    S.push({ p: B.arc(hx, hyy, hr * H * 1.04, hr * H * 1.12, Math.PI * 1.08, Math.PI * 1.92, 10), closed: true, raw: true, fill: P.ink, w: 0.6 });
    if (kind === 'official') { S.push({ p: [Q(-0.05, hy - hr - 0.085), Q(0.05, hy - hr - 0.085), Q(0.062, hy - hr + 0.012), Q(-0.062, hy - hr + 0.012)], closed: true, raw: true, fill: P.ink, w: 0.6 }); for (const bx of [0.0, 0.022, 0.044]) S.push({ p: [Q(bx, hy + hr * 0.9), Q(bx + 0.006, hy + hr + 0.07)], w: 0.6 }); }
    else if (child) for (const bx of [-0.085, 0.085]) S.push({ p: B.arc(Q(bx, 0)[0], Q(0, hy - hr * 0.78)[1], 0.042 * H, 0.042 * H, 0, TAU, 10), closed: true, raw: true, fill: P.ink, w: 0.6 });
    else S.push({ p: B.arc(hx, Q(0, hy - hr - 0.022)[1], 0.03 * H, 0.03 * H, 0, TAU, 10), closed: true, raw: true, fill: P.ink, w: 0.6 });
    S.push({ p: [Q(0.012, hy + 0.004), Q(0.02, hy + 0.006)], w: 1.1, raw: true }, { p: [Q(0.045, hy + 0.004), Q(0.053, hy + 0.006)], w: 1.1, raw: true });
    if (child) S.push({ p: [Q(0.012, hy + 0.045), Q(0.035, hy + 0.06), Q(0.056, hy + 0.045)], w: 0.7 });
    return S;
  };

  /** 水纹：一片区域里随机分布的短波浪线。 */
  B.waves = function (x0, x1, y0, y1, n, seed, u) {
    const r = wk.rng(seed), out = [];
    for (let i = 0; i < n; i++) { const x = r.range(x0, x1), y = r.range(y0, y1), len = r.range(50, 130) * u, pts = []; for (let j = 0; j <= 4; j++) pts.push([x + (j / 4) * len, y + Math.sin(j * 1.6) * 5 * u]); out.push({ p: pts, w: 0.7 }); }
    return out;
  };

  /** 石堆：count 块石头自下而上垒成一堆（一块一笔，顺序即垒的顺序）。(x, y) 为底边中点，S 为石头大小。 */
  B.rocks = function (x, y, count, S, seed) {
    const r = wk.rng(seed), out = [], per = Math.ceil((Math.sqrt(8 * count + 1) - 1) / 2);
    for (let row = 0, placed = 0; placed < count && per - row > 0; row++) {
      const n = Math.min(per - row, count - placed);
      for (let i = 0; i < n; i++, placed++) {
        const cx = x + (i - (n - 1) / 2) * S * 0.95 + r.range(-0.08, 0.08) * S, cy = y - S * 0.38 - row * S * 0.62, pts = [];
        for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU, rr = S * 0.5 * r.range(0.78, 1.08); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.72]); }
        out.push({ p: pts, closed: true, fill: true, seg: 5 });
      }
    }
    return out;
  };

  /** 远山：一道起伏的细线。 */
  B.hills = function (x0, x1, y, amp, seed) {
    const r = wk.rng(seed), pts = [];
    for (let i = 0; i <= 9; i++) pts.push([x0 + (i / 9) * (x1 - x0), y - amp * (0.3 + 0.7 * Math.abs(Math.sin(i * 1.3 + seed))) * r.range(0.7, 1)]);
    return [{ p: pts, w: 0.7 }];
  };

  /** 云：几个鼓包连成的一朵（一笔云线加一道底线）。S 为半宽。 */
  B.cloud = function (x, y, S) {
    return [{ p: [[x - S, y], [x - 0.72 * S, y - 0.32 * S], [x - 0.32 * S, y - 0.2 * S], [x, y - 0.55 * S], [x + 0.4 * S, y - 0.24 * S], [x + 0.75 * S, y - 0.38 * S], [x + S, y]], w: 0.7 }, { p: [[x - 0.8 * S, y + 0.14 * S], [x + 0.7 * S, y + 0.14 * S]], w: 0.6 }];
  };

  /** 说明文字：在宽 r.w 的区域里排宋体字（首行缩进两字、标点不落行首），按 k 逐字排出。 */
  B.caption = function (ctx, text, r, o) {
    const size = o.size, lead = (o.lead ?? 1.6) * size, k = wk.clamp(o.k ?? 1), hang = '，。、；：！？”』）', indent = size * 2, lines = [];
    if (k <= 0) return;
    ctx.save();
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(size)); ctx.fillStyle = P.ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    let cur = '';
    for (const ch of text) { if (cur && ctx.measureText(cur + ch).width > r.w - (lines.length ? 0 : indent) && !hang.includes(ch)) { lines.push(cur); cur = ''; } cur += ch; }
    if (cur) lines.push(cur);
    let shown = Math.ceil([...text].length * k);
    lines.forEach((ln, i) => { const part = [...ln].slice(0, Math.max(0, shown)).join(''); shown -= [...ln].length; if (part) ctx.fillText(part, r.x + (i ? 0 : indent), r.y + i * lead); });
    ctx.restore();
  };

  /** 页码：右下角的「· 3 ·」。 */
  B.folio = function (ctx, s, n, k = 1) {
    if (k <= 0) return;
    const [x, y] = B.layout(s).folio;
    ctx.save(); ctx.globalAlpha = wk.clamp(k); ctx.font = wk.font('ZCOOL XiaoWei', Math.round(26 * s.u)); ctx.fillStyle = P.gray; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`· ${n} ·`, x, y); ctx.restore();
  };

  /** 翻页：k 0..1 新的一页从右往左盖过来，折边处有一道阴影。oldPage / newPage 各自把整幅画满。 */
  B.turn = function (ctx, s, k, oldPage, newPage) {
    k = wk.clamp(k);
    if (k <= 0) return oldPage(ctx);
    if (k >= 1) return newPage(ctx);
    const x = s.W * (1 - wk.ease.sineInOut(k)), u = s.u;
    oldPage(ctx);
    ctx.save(); ctx.beginPath(); ctx.rect(x, 0, s.W - x, s.H); ctx.clip(); newPage(ctx); ctx.restore();
    const g = ctx.createLinearGradient(x - 110 * u, 0, x, 0);
    g.addColorStop(0, 'rgba(60,40,10,0)'); g.addColorStop(1, 'rgba(60,40,10,0.32)');
    ctx.fillStyle = g; ctx.fillRect(x - 110 * u, 0, 110 * u, s.H);
    const g2 = ctx.createLinearGradient(x, 0, x + 50 * u, 0);
    g2.addColorStop(0, 'rgba(255,250,235,0.6)'); g2.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = g2; ctx.fillRect(x, 0, 50 * u, s.H);
  };
})();
