/* 字幕新闻 · 风格积木 —— 挂在 wk.caption 下。依赖 wk.c2d、wk.vg（svg-gsap）。
 * 静音也能看懂的短新闻：画面是扁平示意插画，信息靠大号字幕块逐句给出。
 * 字幕块一行一个紧身色底，从左顶出，关键词换成高亮色底；数字单独放大；
 * 角上是栏目角标与「示意」，底边一条分段进度条。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg, K = wk.c2d;
  const C = (wk.caption = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  C.palette = {
    ink: '#12141C', white: '#FFFFFF', hi: '#FFD60A', brand: '#FF4D3D',
    night: '#0F1738', dusk: '#27367A', far: '#1A2452', wall: '#2E3B7A', road: '#1C2348', walk: '#353F72', curb: '#6672AA',
    warm: '#FFC857', glass: '#FFE2A3', teal: '#19B8A6', tealDark: '#0E8D82', cream: '#F4EBDD', grey: '#8C96BF',
  };
  const P = C.palette;
  const FONT = 'Noto Sans SC', NUM = 'Inter';
  const THEMES = {
    light: { bg: P.white, fg: P.ink, hi: P.hi, hiFg: P.ink },
    dark: { bg: P.ink, fg: P.white, hi: P.hi, hiFg: P.ink },
    brand: { bg: P.brand, fg: P.white, hi: P.white, hiFg: P.ink },
  };

  /** 版式：字幕块的缺省位置与字号。横屏在左下，竖屏居中偏下。 */
  C.layout = function (s) {
    const u = s.u;
    return s.orientation === 'portrait'
      ? { x: 0.5 * s.W, bottom: 0.8 * s.H, size: 0.092 * s.W, align: 'center', margin: 0.06 * s.W, top: 0.045 * s.H }
      : { x: 0.055 * s.W, bottom: 0.925 * s.H, size: 88 * u, align: 'left', margin: 0.055 * s.W, top: 0.055 * s.H };
  };

  /** 把一行字幕按 * 拆成段：'青禾市*没有公交*' → [{text:'青禾市'}, {text:'没有公交', hi:true}] */
  C.parse = (line) => line.split('*').map((text, i) => ({ text, hi: i % 2 === 1 })).filter((p) => p.text);

  /**
   * 字幕块：每行一个紧身色底，逐行从左顶出、字从底下升起；*关键词* 随后换成高亮色底。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {string[]} lines 1–3 行，每行不超过 10 个字
   * @param {{k?:number, out?:number, theme?:'light'|'dark'|'brand', x?:number, y?:number, bottom?:number, size?:number, align?:'left'|'center'|'right'}} [o] k 进场 0..1，out 退场 0..1
   * @returns {{x:number, y:number, w:number, h:number}} 整块的外框
   */
  C.block = function (ctx, s, lines, o = {}) {
    const L = C.layout(s), size = o.size ?? L.size, align = o.align ?? L.align, th = THEMES[o.theme || 'light'];
    const k = wk.clamp(o.k ?? 1), out = wk.ease.sineInOut(wk.clamp(o.out ?? 0));
    const bh = size * 1.4, gap = size * 0.1, pad = size * 0.36, n = lines.length;
    const total = n * bh + (n - 1) * gap, x = o.x ?? L.x, top = o.y ?? (o.bottom ?? L.bottom) - total;
    ctx.save();
    ctx.font = V.font(FONT, size, '900');
    ctx.textBaseline = 'alphabetic';
    const rows = lines.map((ln) => { const segs = C.parse(ln), ws = segs.map((g) => ctx.measureText(g.text).width); return { segs, ws, bw: ws.reduce((a, b) => a + b, 0) + pad * 2 }; });
    const rect = { x: align === 'center' ? x - Math.max(...rows.map((r) => r.bw)) / 2 : align === 'right' ? x - Math.max(...rows.map((r) => r.bw)) : x, y: top, w: Math.max(...rows.map((r) => r.bw)), h: total };
    if (k > 0 && out < 1) {
      ctx.globalAlpha *= 1 - out;
      ctx.translate(0, -out * size * 0.35);
      rows.forEach((r, i) => {
        const ki = wk.stagger(k, i, n, 0, 0.72, 0.45);
        if (ki <= 0) return;
        const bx = align === 'center' ? x - r.bw / 2 : align === 'right' ? x - r.bw : x, by = top + i * (bh + gap);
        const kh = wk.ease.cubicInOut(wk.stagger(k, i, n, 0.5, 1, 0.5));
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx, by, r.bw * wk.ease.cubicOut(ki), bh);
        ctx.clip();
        ctx.fillStyle = th.bg;
        ctx.fillRect(bx, by, r.bw, bh);
        const ty = by + bh / 2 + size * 0.36 + (1 - wk.ease.cubicOut(wk.seg(ki, 0.1, 1))) * bh;
        let cx = bx + pad;
        r.segs.forEach((g, j) => {
          ctx.fillStyle = th.fg;
          ctx.fillText(g.text, cx, ty);
          if (g.hi && kh > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx - pad * 0.3, by + bh * 0.1, (r.ws[j] + pad * 0.6) * kh, bh * 0.8);
            ctx.clip();
            ctx.fillStyle = th.hi;
            ctx.fillRect(bx, by, r.bw, bh);
            ctx.fillStyle = th.hiFg;
            ctx.fillText(g.text, cx, ty);
            ctx.restore();
          }
          cx += r.ws[j];
        });
        ctx.restore();
      });
    }
    ctx.restore();
    return rect;
  };

  /**
   * 大数字：从 from 数到 value，整组从行框下方升起；数字用高亮色，带一层错开的墨色硬投影。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{value:number, from?:number, step?:number, k?:number, out?:number, x:number, y:number, size:number, unit?:string, color?:string, format?:(n:number)=>string}} o y 为基线；step 给定时直接显示该数（由外部同步）
   * @returns {number} 数字宽度
   */
  C.number = function (ctx, s, o) {
    const k = wk.clamp(o.k ?? 1), out = wk.ease.sineInOut(wk.clamp(o.out ?? 0)), fmt = o.format || String;
    ctx.save();
    ctx.font = V.font(NUM, o.size, '900');
    ctx.textBaseline = 'alphabetic';
    const w = ctx.measureText(fmt(o.value)).width;
    if (k > 0 && out < 1) {
      const val = o.step ?? Math.round(wk.lerp(o.from ?? 0, o.value, wk.ease.cubicOut(wk.seg(k, 0.15, 0.9))));
      const off = o.size * 0.045, rise = (1 - wk.ease.cubicOut(wk.seg(k, 0, 0.5))) * o.size;
      ctx.globalAlpha *= 1 - out;
      ctx.translate(0, -out * o.size * 0.12);
      ctx.save();
      ctx.beginPath();
      ctx.rect(o.x - o.size * 0.1, o.y - o.size * 0.86, w + o.size * 2.4, o.size * 1.0);
      ctx.clip();
      ctx.fillStyle = P.ink;
      ctx.fillText(fmt(val), o.x + off, o.y + off + rise);
      ctx.fillStyle = o.color || P.hi;
      ctx.fillText(fmt(val), o.x, o.y + rise);
      ctx.restore();
      if (o.unit) {
        const us = o.size * 0.26, ku = wk.seg(k, 0.35, 0.8);
        C.block(ctx, s, [o.unit], { x: o.x + w + o.size * 0.12, y: o.y - us * 1.4 - o.size * 0.02, size: us, align: 'left', k: ku, theme: 'light' });
      }
    }
    ctx.restore();
    return w;
  };

  /** 栏目台标：几何图形（圆环、斜杠、圆点），不是任何真实标志。 */
  C.logo = function (ctx, cx, cy, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = r * 0.34;
    ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.2, Math.PI * 1.55); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + r * 0.62, cy - r * 0.72, r * 0.3, 0, TAU); ctx.fill();
    ctx.fillRect(cx - r * 0.38, cy - r * 0.16, r * 0.76, r * 0.32);
    ctx.restore();
  };

  /** 栏目角标（左上）：品牌色方块里的几何台标 + 墨底白字栏目名，从左滑入。 */
  C.badge = function (ctx, s, o = {}) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1));
    if (k <= 0) return;
    const u = s.u, L = C.layout(s), h = 60 * u, x = L.margin, y = L.top, fs = 28 * u;
    ctx.save();
    ctx.font = V.font(FONT, fs, '700');
    const tw = ctx.measureText(o.name || '').width, w = h + (o.name ? tw + 36 * u : 0);
    ctx.beginPath(); ctx.rect(x, y, w * k, h); ctx.clip();
    ctx.fillStyle = P.ink; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = P.brand; ctx.fillRect(x, y, h, h);
    C.logo(ctx, x + h / 2, y + h / 2, h * 0.25, P.white);
    ctx.fillStyle = P.white;
    ctx.textBaseline = 'alphabetic';
    if (o.name) ctx.fillText(o.name, x + h + 18 * u, y + h / 2 + fs * 0.36);
    ctx.restore();
  };

  /** 「示意」角标（右上）：细框小字，提示画面是示意内容。 */
  C.sample = function (ctx, s, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = s.u, L = C.layout(s), fs = 24 * u, text = o.text || '示意';
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.font = V.font(FONT, fs, '700');
    const w = ctx.measureText(text).width + 32 * u, h = 44 * u, x = s.W - L.margin - w, y = L.top + 8 * u;
    ctx.fillStyle = K.rgba(P.ink, 0.45);
    ctx.strokeStyle = K.rgba(P.white, 0.85);
    ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.white;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x + 16 * u, y + h / 2 + fs * 0.36);
    ctx.restore();
  };

  /** 进度条（底边）：分成 n 段，按全片进度 p 0..1 填高亮色。 */
  C.progress = function (ctx, s, p, o = {}) {
    const u = s.u, h = (o.h ?? 10) * u, n = o.n ?? 1, gap = n > 1 ? 6 * u : 0, w = (s.W - gap * (n - 1)) / n, e = wk.clamp(p);
    ctx.save();
    for (let i = 0; i < n; i++) {
      const x = i * (w + gap), f = wk.clamp(e * n - i);
      ctx.fillStyle = K.rgba(P.white, 0.3);
      ctx.fillRect(x, s.H - h, w, h);
      if (f > 0) { ctx.fillStyle = P.hi; ctx.fillRect(x, s.H - h, w * f, h); }
    }
    ctx.restore();
  };

  /** 压暗：字幕背后的自下而上渐变（top 为起点占画高的比例），full 给定时整幅再压一层。 */
  C.scrim = function (ctx, s, o = {}) {
    ctx.save();
    if (o.full) { ctx.fillStyle = K.rgba(P.ink, o.full); ctx.fillRect(0, 0, s.W, s.H); }
    const y0 = (o.top ?? 0.55) * s.H, g = ctx.createLinearGradient(0, y0, 0, s.H);
    g.addColorStop(0, K.rgba(P.ink, 0));
    g.addColorStop(1, K.rgba(P.ink, o.alpha ?? 0.5));
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, s.W, s.H - y0);
    ctx.restore();
  };

  /** 色块擦换：k 0→0.5 墨色色块从左擦入盖满整屏，0.5→1 向右擦出。前一镜末尾画前半、后一镜开头画后半。 */
  C.wipe = function (ctx, s, k, o = {}) {
    const e = wk.clamp(k);
    if (e <= 0 || e >= 1) return;
    ctx.save();
    ctx.fillStyle = o.color || P.ink;
    if (e <= 0.5) ctx.fillRect(0, 0, s.W * wk.ease.cubicInOut(e * 2), s.H);
    else { const x = s.W * wk.ease.cubicInOut(e * 2 - 1); ctx.fillRect(x, 0, s.W - x, s.H); }
    ctx.restore();
  };

  // ———— 扁平示意插画的通用件 ————

  /** 夜空（缓存）：上深下浅的渐变、星点、弯月；另有几颗星随时间明灭。画在取景变换里，范围比画面大一圈。 */
  C.sky = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u, hz = o.horizon ?? 0.56 * H;
    const img = K.cached(`cap-sky:${W}x${H}:${hz}:${o.seed ?? 1}:${(o.moon || []).join(',')}`, Math.round(W * 1.6), Math.round(hz + 0.3 * H), (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, o.top || P.night);
      gr.addColorStop(1, o.bottom || P.dusk);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      const r = wk.rng(o.seed ?? 1);
      for (let i = 0; i < (o.stars ?? 110); i++) {
        g.fillStyle = `rgba(255,255,255,${r.range(0.25, 0.85)})`;
        const y = Math.pow(r(), 1.6) * h * 0.8, rad = r.range(1, 2.6) * u;
        g.beginPath(); g.arc(r() * w, y, rad, 0, TAU); g.fill();
      }
      if (o.moon) {
        const [mx, my, mr] = [o.moon[0] + 0.3 * W, o.moon[1] + 0.3 * H, o.moon[2]];
        const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.2);
        halo.addColorStop(0, 'rgba(255,233,168,0.28)');
        halo.addColorStop(1, 'rgba(255,233,168,0)');
        g.fillStyle = halo; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
        g.save();
        g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.clip();
        g.fillStyle = '#FFE9A8'; g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
        g.fillStyle = '#1A2757';
        g.beginPath(); g.arc(mx + mr * 0.48, my - mr * 0.28, mr * 0.92, 0, TAU); g.fill();
        g.restore();
      }
    });
    ctx.drawImage(img, -0.3 * W, -0.3 * H);
    const r = wk.rng((o.seed ?? 1) + 99), t = o.t ?? 0;
    for (let i = 0; i < 14; i++) {
      const x = r.range(0, W), y = r.range(0.03, 0.42) * H, ph = r() * TAU, sp = r.range(1.2, 2.6);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * sp + ph))})`;
      ctx.beginPath(); ctx.arc(x, y, 2.6 * u, 0, TAU); ctx.fill();
    }
  };

  /** 扁平云：几个圆叠一条底。 */
  C.cloud = function (ctx, x, y, w, color) {
    ctx.save();
    ctx.fillStyle = color;
    const h = w * 0.22;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.arc(x + w * 0.32, y, w * 0.17, 0, TAU);
    ctx.arc(x + w * 0.58, y - h * 0.25, w * 0.22, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  const specs = new Map();
  /**
   * 一排楼房（矢量，每帧重画，推近时不糊）：楼身、女儿墙与屋顶杂物、亮暗窗格、底层店面与雨篷。
   * 楼的宽高、颜色、亮窗由 seed 决定，结果按参数记住。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x0:number, x1:number, y:number, w:number[], h:number[], colors:string[], seed?:number, lit?:number, shops?:boolean, windows?:boolean, u:number, t?:number}} o y 为地面线
   */
  C.skyline = function (ctx, o) {
    const u = o.u, key = JSON.stringify([o.x0, o.x1, o.y, o.w, o.h, o.colors, o.seed, o.lit, o.shops, o.windows, u]);
    if (!specs.has(key)) {
      const r = wk.rng(o.seed ?? 5), list = [];
      for (let x = o.x0; x < o.x1;) {
        const w = Math.round(r.range(o.w[0], o.w[1])), h = Math.round(r.range(o.h[0], o.h[1]));
        const cols = Math.max(2, Math.floor(w / (46 * u))), floors = Math.max(1, Math.floor((h - (o.shops ? 78 * u : 14 * u)) / (54 * u)));
        list.push({
          x, w, h, color: r.pick(o.colors), cols, floors, roof: r.int(0, 3), awning: r.pick([P.brand, P.teal, P.warm, P.grey]),
          wins: Array.from({ length: cols * floors }, () => (r() < (o.lit ?? 0.35) ? (r() < 0.5 ? 1 : 2) : 0)), blink: r.int(0, cols * floors - 1), ph: r() * TAU,
        });
        x += w + (r() < 0.25 ? Math.round(r.range(6, 22) * u) : 0);
      }
      specs.set(key, list);
    }
    ctx.save();
    for (const b of specs.get(key)) {
      const top = o.y - b.h;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, top, b.w, b.h);
      ctx.fillStyle = 'rgba(8,12,40,0.22)';
      ctx.fillRect(b.x + b.w - 10 * u, top, 10 * u, b.h); // 侧面一条暗边
      ctx.fillStyle = b.color;
      if (b.roof === 1) { ctx.fillRect(b.x + b.w * 0.18, top - 26 * u, b.w * 0.26, 26 * u); ctx.fillRect(b.x + b.w * 0.28, top - 54 * u, 4 * u, 28 * u); }
      if (b.roof === 2) { ctx.fillRect(b.x - 4 * u, top - 8 * u, b.w + 8 * u, 8 * u); ctx.fillRect(b.x + b.w * 0.6, top - 36 * u, b.w * 0.2, 28 * u); }
      if (b.roof === 3) { ctx.beginPath(); ctx.moveTo(b.x - 4 * u, top); ctx.lineTo(b.x + b.w / 2, top - 44 * u); ctx.lineTo(b.x + b.w + 4 * u, top); ctx.fill(); }
      if (o.windows === false) continue;
      const mx = 16 * u, gw = (b.w - mx * 2) / b.cols, ww = gw * 0.58, wh = 30 * u;
      for (let f = 0; f < b.floors; f++) for (let c = 0; c < b.cols; c++) {
        const i = f * b.cols + c;
        let v = b.wins[i];
        if (i === b.blink && o.t !== undefined) v = Math.sin(o.t * 0.9 + b.ph) > 0.2 ? 1 : 0; // 每栋楼有一扇窗会开灯关灯
        ctx.fillStyle = v === 1 ? P.warm : v === 2 ? P.glass : 'rgba(10,14,48,0.55)';
        ctx.fillRect(b.x + mx + c * gw + (gw - ww) / 2, top + 18 * u + f * 54 * u, ww, wh);
      }
      if (o.shops) {
        const sy = o.y - 64 * u;
        ctx.fillStyle = P.glass;
        ctx.fillRect(b.x + 14 * u, sy + 14 * u, b.w - 28 * u - 44 * u, 40 * u);
        ctx.fillStyle = 'rgba(10,14,48,0.6)';
        ctx.fillRect(b.x + b.w - 50 * u, sy + 10 * u, 30 * u, 54 * u);
        ctx.fillStyle = b.awning;
        ctx.fillRect(b.x + 8 * u, sy, b.w - 16 * u, 12 * u);
      }
    }
    ctx.restore();
  };

  /** 光晕：径向渐变的一团光。 */
  C.glow = function (ctx, x, y, r, color, alpha = 0.3, sy = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, sy);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, K.rgba(color, alpha));
    g.addColorStop(1, K.rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  };

  /** 路灯：灯杆、弯臂、灯头、向下的光锥与地上的光斑。dir 1 灯头在右，-1 在左。 */
  C.lamp = function (ctx, x, y, h, o) {
    const u = o.u, d = o.dir ?? 1, arm = (o.arm ?? 0.3) * h, hx = x + d * arm, hy = y - h, col = o.color || P.grey;
    ctx.save();
    if (o.glow !== false) {
      const g = ctx.createLinearGradient(0, hy, 0, y);
      g.addColorStop(0, K.rgba(P.warm, 0.3));
      g.addColorStop(1, K.rgba(P.warm, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(hx - h * 0.03, hy); ctx.lineTo(hx + h * 0.03, hy); ctx.lineTo(hx + h * 0.42, y); ctx.lineTo(hx - h * 0.42, y); ctx.fill();
      C.glow(ctx, hx, y, h * 0.5, P.warm, 0.22, 0.22);
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, h * 0.018);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, hy + h * 0.06); ctx.quadraticCurveTo(x, hy, x + d * h * 0.06, hy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = P.glass;
    ctx.beginPath(); ctx.roundRect(hx - h * 0.045, hy - h * 0.004, h * 0.09, h * 0.028, h * 0.014); ctx.fill();
    C.glow(ctx, hx, hy + h * 0.02, h * 0.12, P.glass, 0.55);
    ctx.restore();
  };

  /** 行道树：树干加两团圆冠。 */
  C.tree = function (ctx, x, y, h, o = {}) {
    ctx.save();
    ctx.fillStyle = o.trunk || '#1A2147';
    ctx.fillRect(x - h * 0.035, y - h * 0.5, h * 0.07, h * 0.5);
    ctx.fillStyle = o.color || '#1B4A5E';
    ctx.beginPath(); ctx.arc(x, y - h * 0.68, h * 0.3, 0, TAU); ctx.arc(x - h * 0.2, y - h * 0.5, h * 0.2, 0, TAU); ctx.arc(x + h * 0.2, y - h * 0.52, h * 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = o.light || '#24607A';
    ctx.beginPath(); ctx.arc(x + h * 0.06, y - h * 0.76, h * 0.17, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /**
   * 扁平小人（侧身）：圆头、发片、大衣、两条腿、可选背包 / 手提包 / 亮着的手机。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, coat:string, pants?:string, skin?:string, hair?:string, dir?:number, walk?:number, bag?:'back'|'tote', phone?:boolean, alpha?:number}} o y 为脚底；walk 为步行相位（弧度），0 为站立
   */
  C.person = function (ctx, o) {
    const h = o.h, d = o.dir ?? 1, sw = o.walk ? Math.sin(o.walk) : 0, bob = o.walk ? Math.abs(Math.cos(o.walk)) * h * 0.012 : 0;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.translate(o.x, o.y - bob);
    ctx.scale(d, 1);
    ctx.lineCap = 'round';
    // 腿
    ctx.strokeStyle = o.pants || '#1F2A5C';
    ctx.lineWidth = h * 0.085;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * h * 0.035, -h * 0.46); ctx.lineTo(sg * h * 0.035 + sg * sw * h * 0.11, -h * 0.045); ctx.stroke(); }
    // 背包
    if (o.bag === 'back') { ctx.fillStyle = o.bagColor || '#F4EBDD'; ctx.beginPath(); ctx.roundRect(-h * 0.21, -h * 0.76, h * 0.13, h * 0.26, h * 0.04); ctx.fill(); }
    // 大衣
    ctx.fillStyle = o.coat;
    ctx.beginPath(); ctx.roundRect(-h * 0.115, -h * 0.8, h * 0.23, h * 0.42, [h * 0.09, h * 0.09, h * 0.03, h * 0.03]); ctx.fill();
    // 手臂
    ctx.strokeStyle = o.coat;
    ctx.lineWidth = h * 0.07;
    ctx.beginPath(); ctx.moveTo(h * 0.02, -h * 0.74);
    if (o.phone) { ctx.lineTo(h * 0.07, -h * 0.58); ctx.lineTo(h * 0.16, -h * 0.66); } else ctx.lineTo(h * 0.02 - sw * h * 0.09, -h * 0.5);
    ctx.stroke();
    if (o.phone) { ctx.fillStyle = '#DDF3FF'; ctx.beginPath(); ctx.roundRect(h * 0.15, -h * 0.72, h * 0.035, h * 0.075, h * 0.008); ctx.fill(); }
    if (o.bag === 'tote') { ctx.fillStyle = o.bagColor || '#F4EBDD'; ctx.beginPath(); ctx.roundRect(-h * 0.06 - sw * h * 0.09, -h * 0.5, h * 0.16, h * 0.14, h * 0.02); ctx.fill(); }
    // 头与头发
    ctx.fillStyle = o.skin || '#F2CBA8';
    ctx.beginPath(); ctx.arc(0, -h * 0.9, h * 0.088, 0, TAU); ctx.fill();
    ctx.fillStyle = o.hair || P.ink;
    ctx.beginPath(); ctx.arc(-h * 0.012, -h * 0.915, h * 0.092, Math.PI * 0.75, Math.PI * 1.95); ctx.fill();
    ctx.restore();
    if (o.phone) C.glow(ctx, o.x + d * h * 0.17, o.y - h * 0.7, h * 0.16, '#DDF3FF', 0.35);
  };

  /** 取景：在取景变换里执行 draw（推拉用 wk.vg.blend 在两个取景间插值）。 */
  C.stage = function (ctx, s, v, draw) { ctx.save(); V.view(ctx, s, v); draw(ctx); ctx.restore(); };
})();
