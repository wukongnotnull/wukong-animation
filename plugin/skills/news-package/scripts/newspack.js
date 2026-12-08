/* 电视新闻包装 · 风格积木 —— 挂在 wk.newspack 下。依赖 wk.c2d、wk.vg（svg-gsap）。
 * 一档电视新闻栏目的整套图文包装：深蓝演播室底与斜向光带、片头定版、台标角标、
 * 下三分之一字幕条、底部滚动条与时间角标、全屏图表卡（柱状与天气图标）、条带扫屏转场。
 * 只用深蓝、白和一个警示色；玻璃感只是一层很淡的渐变和一条细高光。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg, K = wk.c2d;
  const N = (wk.newspack = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  N.palette = { deep: '#061130', navy: '#0A1B45', mid: '#12306F', blue: '#1D4ED8', sky: '#6BA5FF', ice: '#CFE0FF', white: '#FFFFFF', alert: '#FF5A1F' };
  const P = N.palette, FONT = 'Noto Sans SC', NUM = 'Inter';
  /** 斜带的倾斜：越往上越向右偏，每升高 1 像素偏 0.3 像素。全片的条带、字幕条斜边都用它。 */
  N.SLANT = 0.3;
  const SL = N.SLANT;

  /** 版面边距与滚动条高度。 */
  N.safe = (s) => ({ x: (s.orientation === 'portrait' ? 0.06 : 0.05) * s.W, y: 0.05 * s.H, tick: 64 * s.u });

  /** 斜带：底边从 x 到 x + w、整幅高的平行四边形路径。 */
  function slab(ctx, s, x, w) {
    ctx.beginPath();
    ctx.moveTo(x + SL * s.H, 0); ctx.lineTo(x + w + SL * s.H, 0); ctx.lineTo(x + w, s.H); ctx.lineTo(x, s.H);
    ctx.closePath();
  }

  /**
   * 演播室底（每帧第一句）：深蓝渐变与点阵（缓存），上面两条缓慢漂移的斜向光带、右侧一组慢转的同心弧。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{t?:number, arcs?:boolean}} [o]
   */
  N.bg = function (ctx, s, o = {}) {
    const W = s.W, H = s.H, u = s.u, t = o.t ?? 0;
    ctx.drawImage(K.cached(`np-bg:${W}x${H}`, W, H, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w * 0.6, h);
      gr.addColorStop(0, P.mid); gr.addColorStop(0.55, P.navy); gr.addColorStop(1, P.deep);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(107,165,255,0.16)';
      for (let y = 18 * u; y < h; y += 36 * u) for (let x = 18 * u; x < w; x += 36 * u) g.fillRect(x, y, 2 * u, 2 * u);
    }), 0, 0);
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const bw = (260 + i * 180) * u, x = ((t * (22 + i * 14) * u + i * 0.55 * W) % (W * 1.7)) - 0.5 * W;
      const g = ctx.createLinearGradient(x, 0, x + bw + SL * H, 0);
      g.addColorStop(0, 'rgba(107,165,255,0)'); g.addColorStop(0.5, 'rgba(107,165,255,0.13)'); g.addColorStop(1, 'rgba(107,165,255,0)');
      ctx.fillStyle = g; slab(ctx, s, x, bw); ctx.fill();
    }
    if (o.arcs !== false) {
      const cx = (s.orientation === 'portrait' ? 0.5 : 0.84) * W, cy = 0.4 * H;
      ctx.lineCap = 'butt';
      for (let i = 0; i < 5; i++) {
        const r = (170 + i * 92) * u, a = t * (0.12 + i * 0.03) * (i % 2 ? -1 : 1) + i * 1.3;
        ctx.strokeStyle = 'rgba(107,165,255,0.10)'; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
        ctx.strokeStyle = i === 2 ? K.rgba(P.alert, 0.55) : 'rgba(207,224,255,0.35)'; ctx.lineWidth = (i === 2 ? 5 : 3) * u;
        ctx.beginPath(); ctx.arc(cx, cy, r, a, a + 0.5 + i * 0.12); ctx.stroke();
      }
    }
    ctx.restore();
  };

  /**
   * 斜向条带扫过（片头）：五条宽窄不一的蓝、浅蓝、白、警示色条带依次从左扫到右。k 0..1。
   */
  N.bands = function (ctx, s, k) {
    const W = s.W, H = s.H, u = s.u, B = [[P.blue, 460, 0, 0.92], [P.sky, 80, 0.08, 0.9], [P.white, 22, 0.15, 1], [P.alert, 50, 0.22, 1], [P.blue, 210, 0.3, 0.6]];
    ctx.save();
    for (const [c, w, d, a] of B) {
      const e = wk.seg(k, d, d + 0.7);
      if (e <= 0 || e >= 1) continue;
      ctx.fillStyle = K.rgba(c, a);
      slab(ctx, s, wk.lerp(-w * u - SL * H, W, wk.ease.sineInOut(e)), w * u);
      ctx.fill();
    }
    ctx.restore();
  };

  /** 玻璃板：很淡的自上而下白色渐变、细边、顶边一条高光。r 为矩形，rad 圆角。 */
  N.glass = function (ctx, r, o = {}) {
    const a = o.alpha ?? 1, rad = o.radius ?? 0, u = o.u ?? 1;
    ctx.save();
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, `rgba(160,195,255,${0.2 * a})`); g.addColorStop(1, `rgba(107,165,255,${0.06 * a})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, rad); ctx.fill();
    ctx.strokeStyle = `rgba(207,224,255,${0.3 * a})`; ctx.lineWidth = 1.5 * u; ctx.stroke();
    const hl = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
    hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.3, `rgba(255,255,255,${0.75 * a})`); hl.addColorStop(0.7, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.fillRect(r.x + rad, r.y, r.w - rad * 2, 2 * u);
    ctx.restore();
  };

  /**
   * 台标：几何图形——圆环里一条地平线、上面升起的半圆（警示色）、下面两道短横。不是任何真实标志。
   * @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} r @param {{k?:number, color?:string}} [o]
   */
  N.logo = function (ctx, cx, cy, r, o = {}) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1));
    if (k <= 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha *= k;
    ctx.strokeStyle = o.color || P.white; ctx.lineWidth = r * 0.13;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.93, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
    ctx.fillStyle = P.alert;
    ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.46 * k, Math.PI, 0); ctx.fill();
    ctx.fillStyle = o.color || P.white;
    ctx.fillRect(-r * 0.66 * k, r * 0.1, r * 1.32 * k, r * 0.13);
    ctx.globalAlpha *= 0.7;
    ctx.fillRect(-r * 0.46 * k, r * 0.36, r * 0.92 * k, r * 0.09);
    ctx.fillRect(-r * 0.26 * k, r * 0.56, r * 0.52 * k, r * 0.08);
    ctx.restore();
  };

  /**
   * 定版（片头 / 收尾）：玻璃底板从左揭开，台标画出，栏目名逐字升起，下方警示色短杠与细线划出，再出英文名与副题。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{k?:number, name:string, en?:string, sub?:string, size?:number, cx?:number, cy?:number}} o
   */
  N.title = function (ctx, s, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = s.u, port = s.orientation === 'portrait', size = o.size ?? (port ? 0.17 * s.W : 168 * u), cx = o.cx ?? 0.5 * s.W, cy = o.cy ?? 0.44 * s.H;
    const nameW = V.measure(ctx, o.name, FONT, size, '900'), lr = size * 0.52, gap = size * 0.28;
    const row = port ? nameW : lr * 2 + gap + nameW, x0 = cx - row / 2, tx = port ? x0 : x0 + lr * 2 + gap;
    const plate = { x: x0 - 70 * u, y: cy - size * (port ? 1.75 : 0.92), w: row + 140 * u, h: size * (port ? 2.95 : 2.0) };
    V.reveal(ctx, plate, wk.ease.cubicOut(wk.seg(k, 0, 0.35)), 'right', () => N.glass(ctx, plate, { u }));
    N.logo(ctx, port ? cx : x0 + lr, port ? cy - size * 1.05 : cy - size * 0.1, lr, { k: wk.seg(k, 0.1, 0.5) });
    V.chars(ctx, o.name, { x: tx, y: cy + size * 0.26, size, family: FONT, weight: '900', color: P.white, each: (i, ch, n) => { const e = wk.ease.cubicOut(wk.stagger(k, i, n, 0.2, 0.62, 0.55)); return { dy: (1 - e) * size * 0.45, alpha: e }; } });
    const ry = cy + size * 0.52, kr = wk.ease.cubicInOut(wk.seg(k, 0.45, 0.8));
    ctx.fillStyle = P.alert; ctx.fillRect(tx, ry, size * 0.5 * wk.seg(kr, 0, 0.3), 8 * u);
    ctx.fillStyle = K.rgba(P.ice, 0.7); ctx.fillRect(tx + size * 0.5 + 12 * u, ry + 3 * u, Math.max(0, nameW - size * 0.5 - 12 * u) * kr, 2 * u);
    // 英文名与副题同在一行：排不下时先收紧英文名的字距，再缩小字号
    const subW = o.sub ? V.measure(ctx, o.sub, FONT, size * 0.18, '500') : 0;
    if (o.en) {
      const room = nameW - (subW ? subW + size * 0.2 : 0), base = V.measure(ctx, o.en, NUM, size * 0.19, '700'), n = o.en.length;
      const tr = wk.clamp((room - base) / (size * 0.19 * n), 0.04, 0.3), fit = Math.min(1, room / (base + tr * size * 0.19 * n));
      V.line(ctx, o.en, { x: tx, y: ry + size * 0.36, size: size * 0.19 * fit, family: NUM, weight: '700', tracking: tr, color: P.sky, rise: wk.seg(k, 0.55, 0.85) });
    }
    if (o.sub) V.line(ctx, o.sub, { x: tx + nameW, y: ry + size * 0.36, size: size * 0.18, family: FONT, weight: '500', color: P.ice, align: 'right', rise: wk.seg(k, 0.68, 1) });
  };

  /**
   * 下三分之一字幕条：左侧警示色竖条升起，白色标题条向右展开（右端是斜边），标题升起；
   * 深蓝副题条从标题条下面滑出；上方的小角标最后弹出。out 时整组向左收回。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{k?:number, out?:number, tag?:string, title:string, sub?:string, y?:number}} o
   * @returns {{x:number, y:number, w:number, h:number}} 字幕条外框
   */
  N.lowerThird = function (ctx, s, o) {
    const u = s.u, m = N.safe(s).x, k = wk.clamp(o.k ?? 1), out = wk.ease.cubicInOut(wk.clamp(o.out ?? 0));
    const port = s.orientation === 'portrait', fsT = (port ? 46 : 56) * u, fsS = (port ? 25 : 29) * u, th = fsT * 1.72, sh = fsS * 1.85, pad = 30 * u, bar = 12 * u;
    const y = o.y ?? (port ? 0.7 : 0.715) * s.H, tw = V.measure(ctx, o.title, FONT, fsT, '900'), sw = o.sub ? V.measure(ctx, o.sub, FONT, fsS, '500') : 0;
    const w = Math.max(tw + pad * 2 + th * SL, sw + pad * 2 + sh * SL + 40 * u), rect = { x: m, y, w: bar + w, h: th + (o.sub ? sh : 0) };
    if (k <= 0 || out >= 1) return rect;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y - 60 * u, m + (bar + w + 10 * u) * (1 - out), rect.h + 80 * u); ctx.clip();
    const x = m + bar, kt = wk.ease.cubicOut(wk.seg(k, 0.12, 0.6)), ks = wk.ease.cubicOut(wk.seg(k, 0.42, 0.85)), kg = wk.ease.cubicOut(wk.seg(k, 0.62, 1));
    // 副题条（从标题条下面滑出）
    if (o.sub && ks > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y + th, w, sh); ctx.clip();
      ctx.translate(0, -(1 - ks) * sh);
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, P.blue); g.addColorStop(1, P.navy);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, y + th); ctx.lineTo(x + w * 0.86, y + th); ctx.lineTo(x + w * 0.86 - sh * SL, y + th + sh); ctx.lineTo(x, y + th + sh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.white; ctx.font = V.font(FONT, fsS, '500'); ctx.textBaseline = 'alphabetic';
      ctx.fillText(o.sub, x + pad, y + th + sh / 2 + fsS * 0.36);
      ctx.restore();
    }
    // 小角标（从标题条上沿升出）
    if (o.tag && kg > 0) {
      const fs = 22 * u, gw = V.measure(ctx, o.tag, FONT, fs, '700') + 30 * u, gh = 38 * u;
      ctx.save();
      ctx.beginPath(); ctx.rect(m, y - gh, gw + bar, gh); ctx.clip();
      ctx.translate(0, (1 - kg) * gh);
      ctx.fillStyle = P.alert; ctx.fillRect(m, y - gh, gw + bar, gh);
      ctx.fillStyle = P.white; ctx.font = V.font(FONT, fs, '700'); ctx.textBaseline = 'alphabetic';
      ctx.fillText(o.tag, m + bar + 8 * u, y - gh / 2 + fs * 0.36);
      ctx.restore();
    }
    // 标题条（向右展开，右端斜边）与标题
    if (kt > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w * kt, th); ctx.clip();
      const g = ctx.createLinearGradient(0, y, 0, y + th);
      g.addColorStop(0, P.white); g.addColorStop(1, '#E3ECFF');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - th * SL, y + th); ctx.lineTo(x, y + th); ctx.closePath(); ctx.fill();
      ctx.restore();
      V.line(ctx, o.title, { x: x + pad, y: y + th / 2 + fsT * 0.36, size: fsT, family: FONT, weight: '900', color: P.navy, rise: wk.seg(k, 0.32, 0.72) });
    }
    ctx.fillStyle = P.alert;
    const bh = rect.h * wk.ease.cubicOut(wk.seg(k, 0, 0.3));
    ctx.fillRect(m, y + rect.h - bh, bar, bh);
    ctx.restore();
    return rect;
  };

  /**
   * 底部滚动条 + 时间角标：整条从底边升起；左端警示色标签（右端斜边），中间文字匀速向左滚动、条目之间一个小菱形，
   * 右端蓝底时间（冒号每秒闪一次）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{k?:number, items:string[], t:number, label?:string, time?:string, speed?:number}} o t 用全片时间 s.gt，跨镜头不断
   */
  N.ticker = function (ctx, s, o) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1));
    if (k <= 0) return;
    const u = s.u, W = s.W, h = N.safe(s).tick, y = s.H - h * k, fs = 28 * u, t = o.t ?? 0;
    ctx.save();
    ctx.fillStyle = K.rgba(P.deep, 0.94); ctx.fillRect(0, y, W, h);
    ctx.fillStyle = K.rgba(P.sky, 0.7); ctx.fillRect(0, y, W, 2 * u);
    ctx.font = V.font(FONT, fs, '900');
    const lw = o.label ? ctx.measureText(o.label).width + 64 * u : 0;
    ctx.font = V.font(NUM, 30 * u, '800');
    const cw = o.time ? ctx.measureText('00:00').width + 56 * u : 0;
    // 滚动文字
    ctx.save();
    ctx.beginPath(); ctx.rect(lw, y, W - lw - cw, h); ctx.clip();
    ctx.font = V.font(FONT, fs, '500'); ctx.textBaseline = 'alphabetic';
    const gap = 84 * u, ws = o.items.map((it) => ctx.measureText(it).width), total = ws.reduce((a, b) => a + b + gap, 0);
    let x = lw + 40 * u - ((t * (o.speed ?? 130) * u) % total);
    for (let n = 0; x < W && n < 40; n++) {
      const i = n % o.items.length;
      if (x + ws[i] > lw) { ctx.fillStyle = P.white; ctx.fillText(o.items[i], x, y + h / 2 + fs * 0.36); }
      ctx.fillStyle = P.sky;
      const dx = x + ws[i] + gap / 2, dy = y + h / 2;
      ctx.beginPath(); ctx.moveTo(dx - 8 * u, dy); ctx.lineTo(dx, dy - 8 * u); ctx.lineTo(dx + 8 * u, dy); ctx.lineTo(dx, dy + 8 * u); ctx.fill();
      x += ws[i] + gap;
    }
    ctx.restore();
    if (o.label) {
      ctx.fillStyle = P.alert;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(lw + h * SL * 0.5, y); ctx.lineTo(lw - h * SL * 0.5, y + h); ctx.lineTo(0, y + h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.white; ctx.font = V.font(FONT, fs, '900'); ctx.textBaseline = 'alphabetic';
      ctx.fillText(o.label, 28 * u, y + h / 2 + fs * 0.36);
    }
    if (o.time) {
      ctx.fillStyle = P.blue; ctx.fillRect(W - cw, y, cw, h);
      ctx.fillStyle = P.white; ctx.font = V.font(NUM, 30 * u, '800'); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
      const [hh, mm] = o.time.split(':'), cx = W - cw / 2, by = y + h / 2 + 30 * u * 0.36, half = ctx.measureText('00').width / 2 + 6 * u;
      ctx.fillText(hh, cx - half, by); ctx.fillText(mm, cx + half, by);
      ctx.globalAlpha = Math.floor(t * 2) % 2 ? 0.25 : 1;
      ctx.fillText(':', cx, by - 3 * u);
    }
    ctx.restore();
  };

  /** 台标角标（左上）：小台标 + 栏目名 + 一道细线。 */
  N.bug = function (ctx, s, o = {}) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1));
    if (k <= 0) return;
    const u = s.u, m = N.safe(s), r = 24 * u, fs = 26 * u;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.translate(-(1 - k) * 30 * u, 0);
    N.logo(ctx, m.x + r, m.y + r, r);
    ctx.fillStyle = P.white; ctx.font = V.font(FONT, fs, '700'); ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(6,17,48,0.6)'; ctx.shadowBlur = 8 * u;
    if (o.name) ctx.fillText(o.name, m.x + r * 2 + 14 * u, m.y + r + fs * 0.36);
    ctx.restore();
  };

  /** 「示意」角标（右上）：细框小字。 */
  N.sample = function (ctx, s, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = s.u, m = N.safe(s), fs = 22 * u, text = o.text || '示意';
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.font = V.font(FONT, fs, '700');
    const w = ctx.measureText(text).width + 30 * u, h = 40 * u, x = s.W - m.x - w, y = m.y + 4 * u;
    ctx.fillStyle = K.rgba(P.deep, 0.55); ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = K.rgba(P.white, 0.8); ctx.lineWidth = 1.5 * u; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = P.white; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x + 15 * u, y + h / 2 + fs * 0.36);
    ctx.restore();
  };

  /**
   * 全屏图表卡：玻璃底板自上而下揭开，卡头是警示色小标签、标题、右侧副题与一道划出的细线；draw(ctx, 内容区) 画图表。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{k?:number, tag?:string, title:string, sub?:string}} o
   * @param {(ctx:CanvasRenderingContext2D, body:{x:number,y:number,w:number,h:number})=>void} [draw]
   * @returns {{x:number, y:number, w:number, h:number}} 内容区
   */
  N.card = function (ctx, s, o, draw) {
    const u = s.u, m = N.safe(s), k = wk.clamp(o.k ?? 1), port = s.orientation === 'portrait';
    const r = { x: m.x + 20 * u, y: (port ? 0.12 : 0.135) * s.H, w: s.W - (m.x + 20 * u) * 2, h: (port ? 0.76 : 0.735) * s.H };
    const body = { x: r.x + 48 * u, y: r.y + 150 * u, w: r.w - 96 * u, h: r.h - 186 * u };
    if (k <= 0) return body;
    V.reveal(ctx, { x: r.x - 4 * u, y: r.y - 4 * u, w: r.w + 8 * u, h: r.h + 8 * u }, wk.ease.cubicOut(wk.seg(k, 0, 0.5)), 'down', () => N.glass(ctx, r, { u, radius: 6 * u }));
    const fs = (port ? 46 : 56) * u, hy = r.y + 92 * u;
    let x = r.x + 48 * u;
    if (o.tag) {
      const tf = 24 * u, tw = V.measure(ctx, o.tag, FONT, tf, '700') + 32 * u, kt = wk.ease.cubicOut(wk.seg(k, 0.15, 0.45));
      ctx.fillStyle = P.alert; ctx.fillRect(x, hy - 44 * u, tw * kt, 52 * u);
      V.line(ctx, o.tag, { x: x + 16 * u, y: hy - 9 * u, size: tf, family: FONT, weight: '700', color: P.white, rise: wk.seg(k, 0.25, 0.5) });
      x += tw + 24 * u;
    }
    V.line(ctx, o.title, { x, y: hy, size: fs, family: FONT, weight: '900', color: P.white, rise: wk.seg(k, 0.2, 0.55) });
    if (o.sub) V.line(ctx, o.sub, { x: r.x + r.w - 48 * u, y: hy - 4 * u, size: 26 * u, family: FONT, weight: '500', color: P.ice, align: 'right', rise: wk.seg(k, 0.35, 0.7) });
    ctx.fillStyle = K.rgba(P.ice, 0.45);
    ctx.fillRect(r.x + 48 * u, r.y + 122 * u, (r.w - 96 * u) * wk.ease.cubicInOut(wk.seg(k, 0.25, 0.75)), 2 * u);
    if (draw) draw(ctx, body);
    return body;
  };

  /**
   * 柱状图：一排柱子从基线长起，柱顶是随之数上去的数值；hi 指定的那根用警示色。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{x:number,y:number,w:number,h:number}} r 基线在 r 的底边
   * @param {{value:number}[]} data
   * @param {{k?:number, min?:number, max?:number, unit?:string, hi?:number, barW?:number}} [o]
   * @returns {{x:number, top:number}[]} 每根柱子的中心 x 与柱顶 y
   */
  N.bars = function (ctx, s, r, data, o = {}) {
    const u = s.u, n = data.length, k = wk.clamp(o.k ?? 1), col = r.w / n, bw = o.barW ?? Math.min(150 * u, col * 0.42), fs = Math.min(64 * u, col * 0.2);
    const lo = o.min ?? 0, hi = o.max ?? Math.max(...data.map((d) => d.value)), room = r.h - fs * 1.3, out = [];
    ctx.save();
    ctx.fillStyle = K.rgba(P.ice, 0.5); ctx.fillRect(r.x, r.y + r.h, r.w * wk.ease.cubicOut(wk.seg(k, 0, 0.4)), 2 * u);
    data.forEach((d, i) => {
      const e = wk.ease.cubicOut(wk.stagger(k, i, n, 0.1, 1, 0.55)), cx = r.x + col * (i + 0.5), bh = room * wk.clamp((d.value - lo) / (hi - lo), 0.08, 1) * e, top = r.y + r.h - bh;
      out.push({ x: cx, top });
      if (e <= 0) return;
      const g = ctx.createLinearGradient(0, top, 0, r.y + r.h);
      if (i === o.hi) { g.addColorStop(0, P.alert); g.addColorStop(1, '#B93A0E'); } else { g.addColorStop(0, P.sky); g.addColorStop(1, P.blue); }
      ctx.fillStyle = g; ctx.fillRect(cx - bw / 2, top, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(cx - bw / 2, top, bw, 2 * u);
      ctx.globalAlpha = wk.seg(e, 0, 0.3);
      ctx.fillStyle = P.white; ctx.font = V.font(NUM, fs, '800'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(Math.round(d.value * e) + (o.unit || ''), cx, top - fs * 0.28);
      ctx.globalAlpha = 1;
    });
    ctx.restore();
    return out;
  };

  /**
   * 天气图标（扁平）：'sun' 晴、'cloud' 多云、'partly' 晴间多云、'rain' 小雨。光芒慢转、云轻移、雨滴下落都由 t 驱动。
   * @param {CanvasRenderingContext2D} ctx @param {'sun'|'cloud'|'partly'|'rain'} kind @param {number} cx @param {number} cy @param {number} size
   * @param {{t?:number, k?:number}} [o]
   */
  N.icon = function (ctx, kind, cx, cy, size, o = {}) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1)), t = o.t ?? 0, r = size / 2;
    if (k <= 0) return;
    const sun = (x, y, rr) => {
      ctx.fillStyle = P.alert; ctx.strokeStyle = P.alert; ctx.lineWidth = rr * 0.16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, rr * 0.52, 0, TAU); ctx.fill();
      for (let i = 0; i < 8; i++) { const a = t * 0.5 + (i / 8) * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * rr * 0.72, y + Math.sin(a) * rr * 0.72); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); ctx.stroke(); }
    };
    const cloud = (x, y, w, color) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, w * 0.3, w * 0.15); ctx.arc(x - w * 0.16, y + w * 0.02, w * 0.2, 0, TAU); ctx.arc(x + w * 0.12, y - w * 0.07, w * 0.27, 0, TAU); ctx.fill();
    };
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(k, k); ctx.globalAlpha *= k;
    const drift = Math.sin(t * 0.8) * r * 0.06;
    if (kind === 'sun') sun(0, 0, r);
    if (kind === 'partly') { sun(r * 0.3, -r * 0.28, r * 0.72); cloud(-r * 0.1 + drift, r * 0.05, r * 1.5, P.white); }
    if (kind === 'cloud') { cloud(r * 0.25 - drift, -r * 0.3, r * 1.2, P.sky); cloud(-r * 0.08 + drift, -r * 0.02, r * 1.6, P.white); }
    if (kind === 'rain') {
      cloud(drift * 0.5, -r * 0.4, r * 1.6, P.ice);
      ctx.strokeStyle = P.sky; ctx.lineWidth = r * 0.11; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const ph = (t * 1.1 + i * 0.37) % 1, x = (i - 1) * r * 0.42 - ph * r * 0.14, y = r * 0.22 + ph * r * 0.6; ctx.globalAlpha = k * Math.sin(ph * Math.PI); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - r * 0.07, y + r * 0.2); ctx.stroke(); }
    }
    ctx.restore();
  };

  /**
   * 扫屏转场：一块带台标的深蓝斜板从左扫过整屏——k 0→0.5 盖满（前沿领着警示色、白、浅蓝三道细带），0.5→1 揭开（后沿同样拖着三道细带）。
   * 前一镜末尾画前半、后一镜开头画后半；k = 0.5 时整屏是斜板（有渐变与台标，不是空帧）。
   */
  N.wipe = function (ctx, s, k) {
    const e = wk.clamp(k);
    if (e <= 0 || e >= 1) return;
    const W = s.W, H = s.H, u = s.u, edge = 150 * u, x0 = -SL * H - edge, x1 = W + edge, ez = (x) => wk.lerp(x, wk.ease.sineInOut(x), 0.6);
    const lead = wk.lerp(x0, x1, ez(wk.clamp(e * 2))), trail = wk.lerp(x0, x1, ez(wk.clamp(e * 2 - 1)));
    ctx.save();
    ctx.save();
    slab(ctx, s, trail, lead - trail); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, P.blue); g.addColorStop(0.55, P.navy); g.addColorStop(1, P.deep);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(107,165,255,0.10)';
    for (let i = 0; i < 4; i++) { slab(ctx, s, (i * 0.3 - 0.1) * W, 0.08 * W); ctx.fill(); }
    N.logo(ctx, W / 2, H / 2, 110 * u);
    ctx.restore();
    const stripes = [[P.alert, 30, 26], [P.white, 70, 10], [P.sky, 96, 44]];
    for (const [c, off, w] of stripes) {
      ctx.fillStyle = c;
      if (e < 0.5) { slab(ctx, s, lead + off * u, w * u); ctx.fill(); }
      if (e > 0.5) { slab(ctx, s, trail - (off + w) * u, w * u); ctx.fill(); }
    }
    ctx.restore();
  };

  /** 画面压边：满幅示意画面上下各压一层很淡的深蓝渐变，让角标与字幕条压得住。 */
  N.shade = function (ctx, s, o = {}) {
    ctx.save();
    const top = ctx.createLinearGradient(0, 0, 0, s.H * 0.22);
    top.addColorStop(0, K.rgba(P.deep, o.top ?? 0.5)); top.addColorStop(1, K.rgba(P.deep, 0));
    ctx.fillStyle = top; ctx.fillRect(0, 0, s.W, s.H * 0.22);
    const bot = ctx.createLinearGradient(0, s.H * 0.6, 0, s.H);
    bot.addColorStop(0, K.rgba(P.deep, 0)); bot.addColorStop(1, K.rgba(P.deep, o.bottom ?? 0.6));
    ctx.fillStyle = bot; ctx.fillRect(0, s.H * 0.6, s.W, s.H * 0.4);
    ctx.restore();
  };
})();
