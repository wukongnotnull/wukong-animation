/* 倒计时分屏 · 风格积木 —— 挂在 wk.countdown 下。依赖 wk.c2d、wk.vg（svg-gsap）。
 * 榜单 / 盘点短片的画面：整屏被粗墨线分成三格——超大数字一格、粗描边扁平插画一格、标题与一句说明一格；
 * 每倒数一条，三格滑动重排、数字格换色、数字翻牌；顶部一排圆点是总进度。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg, K = wk.c2d;
  const D = (wk.countdown = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  D.palette = { ink: '#17171C', paper: '#F7F2E8', floor: '#EADFCB', coral: '#FF5E4D', yellow: '#FFC533', mint: '#22C08B', blue: '#4B7BFF', white: '#FFFFFF', wood: '#DDA567', woodDark: '#B97E48', grey: '#B9BDC9', screen: '#2B2B36' };
  const P = D.palette;
  /** 条目色：每一条换一个，按出场顺序取。 */
  D.colors = [P.coral, P.yellow, P.mint, P.blue];
  const FONT = 'Noto Sans SC', NUM = 'Inter';

  /** 两个 #rrggbb 之间按 k 混色。 */
  D.blend = function (a, b, k) {
    const h = (c, i) => parseInt(c.slice(i, i + 2), 16), e = wk.clamp(k);
    return '#' + [1, 3, 5].map((i) => Math.round(wk.lerp(h(a, i), h(b, i), e)).toString(16).padStart(2, '0')).join('');
  };

  /** 分隔线粗细。 */
  D.gap = (s) => 16 * s.u;

  /**
   * 分屏版式：每种版式给出数字格 num、插画格 art、文字格 text 三个矩形（像素，含分隔线的一半）。
   * 横屏 A–D 相邻两种只差一步重排（A→B 数字换边，B→C 插画拉满，C→D 数字与文字上下对调），E 是收尾（插画放大占上部）；
   * 竖屏为上下堆叠的对应排法。
   */
  D.layouts = function (s) {
    const N = s.orientation === 'portrait'
      ? {
          A: { num: [0, 0, 1, 0.26], art: [0, 0.26, 1, 0.5], text: [0, 0.76, 1, 0.24] },
          B: { num: [0, 0.74, 1, 0.26], art: [0, 0, 1, 0.5], text: [0, 0.5, 1, 0.24] },
          C: { num: [0.5, 0.66, 0.5, 0.34], art: [0, 0, 1, 0.66], text: [0, 0.66, 0.5, 0.34] },
          D: { num: [0, 0.66, 0.5, 0.34], art: [0, 0, 1, 0.66], text: [0.5, 0.66, 0.5, 0.34] },
          E: { num: [0.7, 0.74, 0.3, 0.26], art: [0, 0, 1, 0.74], text: [0, 0.74, 0.7, 0.26] },
        }
      : {
          A: { num: [0, 0, 0.36, 1], art: [0.36, 0, 0.64, 0.64], text: [0.36, 0.64, 0.64, 0.36] },
          B: { num: [0.64, 0, 0.36, 1], art: [0, 0, 0.64, 0.64], text: [0, 0.64, 0.64, 0.36] },
          C: { num: [0.58, 0, 0.42, 0.56], art: [0, 0, 0.58, 1], text: [0.58, 0.56, 0.42, 0.44] },
          D: { num: [0.58, 0.44, 0.42, 0.56], art: [0, 0, 0.58, 1], text: [0.58, 0, 0.42, 0.44] },
          E: { num: [0.78, 0.68, 0.22, 0.32], art: [0, 0, 1, 0.68], text: [0, 0.68, 0.78, 0.32] },
        };
    const g = D.gap(s), out = {};
    for (const [name, L] of Object.entries(N)) {
      out[name] = {};
      for (const [key, [x, y, w, h]] of Object.entries(L)) out[name][key] = { x: g / 2 + x * (s.W - g), y: g / 2 + y * (s.H - g), w: w * (s.W - g), h: h * (s.H - g) };
    }
    return out;
  };

  /** 开场用的「合上」版式：数字格收到上沿、插画格收到右沿、文字格收到下沿。 */
  D.closed = (L) => ({ num: { ...L.num, h: 0 }, art: { ...L.art, x: L.art.x + L.art.w, w: 0 }, text: { ...L.text, y: L.text.y + L.text.h, h: 0 } });

  const DELAY = { num: [0, 0.75], art: [0.12, 0.87], text: [0.25, 1] };
  const lerpRect = (a, b, e) => ({ x: wk.lerp(a.x, b.x, e), y: wk.lerp(a.y, b.y, e), w: wk.lerp(a.w, b.w, e), h: wk.lerp(a.h, b.h, e) });
  /** 两种版式之间滑动重排：三格各自错开起步（数字格先走，文字格最后到）。 */
  D.mix = function (a, b, k) {
    const out = {};
    for (const key of ['num', 'art', 'text']) out[key] = lerpRect(a[key], b[key], wk.ease.sineInOut(wk.seg(k, DELAY[key][0], DELAY[key][1])));
    return out;
  };

  /**
   * 传送带式重排：wrap 里点名的格子从一侧滑出画面、同时从对侧滑入新的位置（如 { num: 'left' } 表示数字格向左滑出、从右边回来），
   * 其余格子同步滑到新位置。比让格子互相穿越的改动面积小一半。
   * @param {object} s @param {object} a 起始版式 @param {object} b 目标版式 @param {number} k 0..1 @param {Object<string,'left'|'right'|'up'|'down'>} [wrap]
   * @returns {{num:object[], art:object[], text:object[]}} 每格一到两个 { r, which }：which 为 'mix'（同一格变形）、'old'（滑出的旧格）、'new'（滑入的新格）
   */
  D.shuffle = function (s, a, b, k, wrap) {
    const out = {}, sync = wrap && Object.keys(wrap).length > 0, es = wk.ease.sineInOut(wk.seg(k, 0.04, 0.96));
    for (const key of ['num', 'art', 'text']) {
      const dir = wrap && wrap[key], A = a[key], B = b[key];
      if (!dir) { out[key] = [{ r: lerpRect(A, B, sync ? es : wk.ease.sineInOut(wk.seg(k, DELAY[key][0], DELAY[key][1]))), which: 'mix' }]; continue; }
      const h = dir === 'left' || dir === 'right', sg = dir === 'left' || dir === 'up' ? -1 : 1;
      const exit = h ? (sg < 0 ? A.x + A.w : s.W - A.x) : sg < 0 ? A.y + A.h : s.H - A.y;
      const enter = h ? (sg < 0 ? s.W - B.x : B.x + B.w) : sg < 0 ? s.H - B.y : B.y + B.h;
      const o = { ...A }, n = { ...B };
      if (h) { o.x += sg * exit * es; n.x -= sg * enter * (1 - es); } else { o.y += sg * exit * es; n.y -= sg * enter * (1 - es); }
      out[key] = [{ r: o, which: 'old' }, { r: n, which: 'new' }];
    }
    return out;
  };

  /** 底：整屏墨色（分隔线就是格子之间露出的底）。每帧第一句。 */
  D.frame = function (ctx, s) { ctx.fillStyle = P.ink; ctx.fillRect(0, 0, s.W, s.H); };

  /**
   * 一格：按分隔线内缩后填底色、裁切，再在格内执行 draw(ctx, 内框)。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{x:number,y:number,w:number,h:number}} r @param {string} color @param {(ctx:CanvasRenderingContext2D, r:{x:number,y:number,w:number,h:number})=>void} [draw]
   */
  D.cell = function (ctx, s, r, color, draw) {
    const g = D.gap(s), q = { x: r.x + g / 2, y: r.y + g / 2, w: r.w - g, h: r.h - g };
    if (q.w <= 1 || q.h <= 1) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip();
    ctx.fillStyle = color; ctx.fillRect(q.x, q.y, q.w, q.h);
    if (draw) draw(ctx, q);
    ctx.restore();
  };

  /**
   * 超大数字：撑满数字格；from → to 翻牌（旧数字向上滚出、新数字从下滚入），左上小标签、左下栏目名。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{x:number,y:number,w:number,h:number}} r 格内框
   * @param {{to:number|string, from?:number|string, k?:number, color?:string, label?:string, foot?:string}} o
   */
  D.digit = function (ctx, s, r, o) {
    const u = s.u, k = wk.ease.sineInOut(wk.clamp(o.k ?? 1)), fs = Math.min(r.h * 0.86, r.w * 1.25), pad = Math.min(36 * u, r.w * 0.08);
    ctx.save();
    ctx.fillStyle = o.color || P.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = V.font(NUM, fs, '900');
    const cx = r.x + r.w / 2, by = r.y + r.h / 2 + fs * 0.36;
    if (o.from !== undefined && k < 1) ctx.fillText(String(o.from), cx, by - k * r.h);
    ctx.fillText(String(o.to), cx, by + (o.from !== undefined ? (1 - k) * r.h : 0));
    const small = Math.min(26 * u, r.h * 0.07);
    ctx.textAlign = 'left';
    if (o.label && r.h > 200 * u) { ctx.font = V.font(NUM, small, '800'); ctx.letterSpacing = `${small * 0.14}px`; ctx.fillText(o.label, r.x + pad, r.y + pad + small * 0.8); ctx.letterSpacing = '0px'; }
    if (o.foot && r.h > 320 * u) { ctx.font = V.font(FONT, small * 0.92, '700'); ctx.fillText(o.foot, r.x + pad, r.y + r.h - pad); }
    ctx.restore();
  };

  /**
   * 文字格内容：条目色短杠、粗体标题（整行升起）、一句说明（逐行升起）。垂直居中。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{x:number,y:number,w:number,h:number}} r 格内框
   * @param {{title:string, body?:string, k?:number, alpha?:number, accent?:string, color?:string}} o
   */
  D.text = function (ctx, s, r, o) {
    const u = s.u, k = wk.clamp(o.k ?? 1), a = wk.clamp(o.alpha ?? 1);
    if (k <= 0 || a <= 0) return;
    const pad = Math.min(56 * u, r.w * 0.09), w = r.w - pad * 2, n = [...o.title].length;
    const ts = Math.min(96 * u, w / Math.max(n, 5), r.h * 0.3), bs = Math.max(24 * u, ts * 0.4);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.font = V.font(FONT, bs, '500');
    const lines = o.body ? Math.max(1, Math.ceil(ctx.measureText(o.body).width / w)) : 0;
    const total = 12 * u + ts * 0.5 + ts + (lines ? ts * 0.35 + lines * bs * 1.55 : 0), y0 = r.y + (r.h - total) / 2;
    ctx.fillStyle = o.accent || P.coral;
    ctx.fillRect(r.x + pad, y0, 72 * u * wk.ease.cubicOut(wk.seg(k, 0, 0.4)), 12 * u);
    const ty = y0 + 12 * u + ts * 0.5 + ts * 0.86;
    V.line(ctx, o.title, { x: r.x + pad, y: ty, size: ts, family: FONT, weight: '900', color: o.color || P.paper, rise: wk.seg(k, 0.1, 0.7) });
    if (o.body) V.paragraph(ctx, o.body, { x: r.x + pad, y: ty + ts * 0.42 + bs * 1.1, w, size: bs, lead: 1.55, family: FONT, weight: '500', color: K.rgba(o.color || P.paper, 0.82), progress: wk.seg(k, 0.4, 1) });
    ctx.restore();
  };

  /**
   * 总进度（顶部正中）：墨色小胶囊里 n 个圆点；at 为已经到第几条（可带小数，表示正在换）。
   * 过去的点是各自的条目色，当前点放大，之后的点空心。
   */
  D.dots = function (ctx, s, o) {
    const u = s.u, n = o.n, k = wk.ease.cubicOut(wk.clamp(o.k ?? 1)), step = 40 * u, w = step * (n - 1) + 64 * u, h = 44 * u, x = s.W / 2 - w / 2, y = -h + (h + 6 * u) * k;
    if (k <= 0) return;
    ctx.save();
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.roundRect(x, y - h, w, h * 2, [0, 0, h / 2, h / 2]); ctx.fill();
    for (let i = 0; i < n; i++) {
      const cx = x + 32 * u + i * step, cy = y + h / 2 - 2 * u, on = wk.clamp(o.at - i + 1), cur = wk.clamp(1 - Math.abs(o.at - i));
      ctx.strokeStyle = K.rgba(P.paper, 0.55);
      ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.arc(cx, cy, 8 * u, 0, TAU); ctx.stroke();
      if (on > 0) { ctx.fillStyle = (o.colors || D.colors)[i % D.colors.length]; ctx.beginPath(); ctx.arc(cx, cy, (9.5 + 4.5 * cur) * u * wk.ease.cubicOut(on), 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  };

  /** 「示意」角标：贴在一格的右下角。 */
  D.tag = function (ctx, s, r, o = {}) {
    const u = s.u, fs = 22 * u, text = o.text || '示意';
    if (r.w < 160 * u || r.h < 90 * u) return;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.font = V.font(FONT, fs, '700');
    const w = ctx.measureText(text).width + 28 * u, h = 40 * u, x = r.x + r.w - w - 20 * u, y = r.y + r.h - h - 20 * u;
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = P.paper;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x + 14 * u, y + h / 2 + fs * 0.36);
    ctx.restore();
  };

  /**
   * 把设计稿坐标系（dw × dh）等比放进一格并居中，在其中执行 draw(ctx)。返回缩放比。
   * mode 'contain' 整稿可见（缺省），'cover' 铺满格子。
   */
  D.fit = function (ctx, r, dw, dh, draw, mode) {
    const sc = mode === 'cover' ? Math.max(r.w / dw, r.h / dh) : Math.min(r.w / dw, r.h / dh);
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-dw / 2, -dh / 2);
    draw(ctx);
    ctx.restore();
    return sc;
  };

  // ———— 粗描边扁平插画的基本形（设计稿坐标，描边缺省 7） ————

  const paint = (ctx, fill, lw) => {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw !== 0) { ctx.strokeStyle = P.ink; ctx.lineWidth = lw ?? 7; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  };
  /** 圆角方块。 */
  D.box = function (ctx, x, y, w, h, r, fill, lw) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r || 0); paint(ctx, fill, lw); };
  /** 圆 / 椭圆（ry 省略为圆）。 */
  D.disc = function (ctx, x, y, r, fill, lw, ry) { ctx.beginPath(); ctx.ellipse(x, y, r, ry ?? r, 0, 0, TAU); paint(ctx, fill, lw); };
  /** 多边形。 */
  D.poly = function (ctx, pts, fill, lw) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); paint(ctx, fill, lw); };
  /** 线缆 / 弯臂：过控制点的平滑粗线，外面包一圈墨边。 */
  D.wire = function (ctx, pts, color, w = 10, smooth = true) {
    const p = smooth && pts.length > 2 ? K.smoothPath(pts, 8).pts : pts;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const [c, lw] of color === P.ink ? [[color, w]] : [[P.ink, w + 8], [color, w]]) {
      ctx.strokeStyle = c; ctx.lineWidth = lw;
      ctx.beginPath(); p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    }
    ctx.restore();
  };
  /** 闪光：四角星由小变大（k 0..1），表示「整洁了」。 */
  D.sparkle = function (ctx, x, y, r, k, color) {
    const e = wk.ease.cubicOut(wk.clamp(k));
    if (e <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((1 - e) * 0.8);
    ctx.scale(e, e);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? r * 0.32 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath();
    paint(ctx, color || P.yellow, Math.max(4, r * 0.14));
    ctx.restore();
  };
})();
