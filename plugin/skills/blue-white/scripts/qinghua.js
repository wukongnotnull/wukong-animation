/* 青花瓷 · 风格积木 —— 挂在 wk.qinghua 下。依赖 wk.c2d（canvas2d）。
 * 青花只有一种颜色：钴蓝，靠浓淡分出层次（分水）；画在白釉上，釉面有光。
 * 纹样先画成平面的"纹样带"，再按圆柱卷到瓶身上转动。尺寸按 1080p 设计，传 u: s.u 换算。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const Q = (wk.qinghua = {});

  /** 白釉 + 钴蓝五阶（STYLE.md「2. 色彩」） */
  Q.palette = {
    glaze: '#EEF1EC', // 白釉
    glazeShade: '#C3CCCB', // 釉面背光
    ground: '#E3E7E1', // 背景（釉白略灰）
    cobalt0: '#14245A', // 头浓：勾线、点睛
    cobalt1: '#24418F', // 正浓
    cobalt2: '#4867AE', // 二浓
    cobalt3: '#8DA3D2', // 淡
    cobalt4: '#C4D0E8', // 影淡
    sheen: '#FFFFFF',
  };
  const P = Q.palette;
  const TAU = Math.PI * 2;

  // ───────────── 背景 · 技法「釉白」 ─────────────

  /** 釉白背景（缓存）：极淡的冷灰白、中心略亮、细开片。每帧第一句。 */
  Q.ground = function (ctx, s, seed = 3) {
    const img = C.cached(`qinghua-ground:${s.W}x${s.H}:${seed}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.ground;
      g.fillRect(0, 0, w, h);
      const lg = g.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.hypot(w, h) * 0.6);
      lg.addColorStop(0, C.rgba(P.sheen, 0.6));
      lg.addColorStop(1, C.rgba(P.glazeShade, 0.35));
      g.fillStyle = lg;
      g.fillRect(0, 0, w, h);
      // 开片：几条极淡的细裂纹
      const r = wk.rng(seed);
      g.strokeStyle = C.rgba(P.cobalt3, 0.08);
      g.lineWidth = 1;
      for (let i = 0; i < 26; i++) {
        let x = r() * w, y = r() * h;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += r.range(-1, 1) * 60 * (s.u || 1);
          y += r.range(-1, 1) * 60 * (s.u || 1);
          g.lineTo(x, y);
        }
        g.stroke();
      }
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────── 笔线与分水 · 技法「勾线」「分水」 ─────────────

  /**
   * 青花勾线：钴蓝细线，中段略粗、两端略收，按 progress 画出。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} pts
   * @param {{width:number, color?:string, progress?:number, alpha?:number}} o
   */
  Q.stroke = function (g, pts, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const path = C.smoothPath(pts, 2);
    const end = path.total * pr;
    g.save();
    g.strokeStyle = C.rgba(o.color || P.cobalt0, o.alpha ?? 0.92);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const N = 6;
    for (let k = 0; k < N; k++) {
      const a = (path.total * k) / N, b = (path.total * (k + 1)) / N;
      if (a >= end) break;
      const mid = (k + 0.5) / N;
      g.lineWidth = o.width * (0.6 + 0.5 * Math.sin(Math.PI * mid));
      g.beginPath();
      let started = false;
      for (let i = 0; i < path.pts.length; i++) {
        const l = path.len[i];
        if (l < a - 2) continue;
        if (l > Math.min(b, end)) break;
        started ? g.lineTo(...path.pts[i]) : (g.moveTo(...path.pts[i]), (started = true));
      }
      g.stroke();
    }
    g.restore();
  };

  /**
   * 分水：在闭合形里铺一层钴蓝水色，边缘一圈略深（料积在边上），progress 控制浓淡。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} pts 闭合形
   * @param {{color:string, progress?:number, edge?:number, u?:number}} o
   */
  Q.wash = function (g, pts, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u ?? 1;
    const p = new Path2D();
    C.smoothPath([...pts, pts[0], pts[1]], 3).pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    g.save();
    g.globalAlpha = 0.85 * wk.ease.sineInOut(pr);
    g.fillStyle = o.color;
    g.fill(p);
    g.clip(p);
    g.globalAlpha = (o.edge ?? 0.5) * wk.ease.sineInOut(pr);
    g.strokeStyle = P.cobalt1;
    g.lineWidth = 5 * u;
    g.filter = `blur(${2 * u}px)`;
    g.stroke(p);
    g.restore();
  };

  // ───────────── 纹样 · 技法「缠枝莲」「回纹」「如意云头」「海水」 ─────────────

  function petalPts(bx, by, len, wid, ang) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const q = i / 10, w = wid * Math.sin(Math.PI * Math.pow(q, 0.7)) * (1 - 0.15 * q);
      pts.push([bx + ca * q * len - sa * w, by + sa * q * len + ca * w]);
    }
    for (let i = 9; i >= 1; i--) {
      const q = i / 10, w = -wid * Math.sin(Math.PI * Math.pow(q, 0.7)) * (1 - 0.15 * q);
      pts.push([bx + ca * q * len - sa * w, by + sa * q * len + ca * w]);
    }
    return pts;
  }

  function lotusFlower(g, x, y, R, pr, u, flip) {
    // 莲花：五瓣尖瓣扇形张开（外瓣先画、中瓣最后），瓣根深、瓣尖浅；底下托一个莲蓬
    const dir = flip ? 1 : -1;
    const by = y - dir * R * 0.35;
    const order = [[-1.15, 0.8], [1.15, 0.8], [-0.55, 0.95], [0.55, 0.95], [0, 1]];
    order.forEach(([a, l], i) => {
      const ang = dir * Math.PI / 2 + a * dir;
      const pts = petalPts(x, by, R * l, R * 0.3, ang);
      const inner = petalPts(x, by, R * l * 0.55, R * 0.18, ang);
      const k = wk.stagger(pr, i, order.length, 0, 1, 0.5);
      if (k <= 0) return;
      // 先用釉白遮住后面的瓣
      const p = new Path2D();
      pts.forEach(([px, py], j) => (j ? p.lineTo(px, py) : p.moveTo(px, py)));
      p.closePath();
      g.save();
      g.globalAlpha = wk.seg(k, 0, 0.2);
      g.fillStyle = P.glaze;
      g.fill(p);
      g.restore();
      Q.wash(g, pts, { color: P.cobalt3, progress: wk.seg(k, 0.4, 0.8), u });
      Q.wash(g, inner, { color: P.cobalt2, progress: wk.seg(k, 0.6, 1), edge: 0.2, u });
      Q.stroke(g, [...pts, pts[0]], { width: 2.2 * u, progress: wk.seg(k, 0, 0.5) });
    });
    // 莲蓬
    const kc = wk.seg(pr, 0.6, 1);
    if (kc > 0) {
      g.save();
      g.globalAlpha = kc;
      g.fillStyle = P.cobalt1;
      g.beginPath();
      g.ellipse(x, by, R * 0.26, R * 0.13, 0, 0, TAU);
      g.fill();
      g.fillStyle = P.cobalt4;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(x + (i - 2) * R * 0.09, by + (i % 2 ? -1 : 1) * R * 0.03, R * 0.028, 0, TAU);
        g.fill();
      }
      g.restore();
    }
  }

  function leafAt(g, x, y, len, ang, pr, u) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const q = i / 8, w = Math.sin(Math.PI * q) * len * 0.22;
      pts.push([x + ca * q * len - sa * w, y + sa * q * len + ca * w]);
    }
    for (let i = 7; i >= 1; i--) {
      const q = i / 8, w = -Math.sin(Math.PI * q) * len * 0.22;
      pts.push([x + ca * q * len - sa * w, y + sa * q * len + ca * w]);
    }
    Q.wash(g, pts, { color: P.cobalt2, progress: wk.seg(pr, 0.4, 1), edge: 0.6, u });
    Q.stroke(g, [...pts, pts[0]], { width: 1.8 * u, progress: wk.seg(pr, 0, 0.7) });
    Q.stroke(g, [[x, y], [x + ca * len * 0.5, y + sa * len * 0.5], [x + ca * len * 0.9, y + sa * len * 0.9]], { width: 1.2 * u, color: P.cobalt0, progress: wk.seg(pr, 0.5, 1) });
  }

  /**
   * 缠枝莲纹样带：一根波状主藤贯穿，波谷波峰交替一朵莲花，藤上生叶与卷须。
   * 纹样首尾相接（宽度 w 是一整圈），可以卷到瓶身上无缝转动。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, w:number, h:number, n?:number, progress?:number, u?:number}} o
   */
  Q.lotusScroll = function (g, o) {
    const u = o.u ?? 1, n = o.n ?? 4, pr = o.progress ?? 1;
    const amp = o.h * 0.28, cy = o.y + o.h / 2;
    const vine = [];
    for (let i = 0; i <= 64; i++) {
      const q = i / 64;
      vine.push([o.x + q * o.w, cy + Math.sin(q * n * TAU) * amp]);
    }
    Q.stroke(g, vine, { width: 3.2 * u, color: P.cobalt1, progress: wk.seg(pr, 0, 0.45) });
    for (let i = 0; i < n * 2; i++) {
      const q = (i + 0.25) / (n * 2);
      const top = i % 2 === 0;
      const x = o.x + q * o.w;
      const y = cy + (top ? amp : -amp) * 0.15;
      const k = wk.stagger(wk.seg(pr, 0.2, 1), i, n * 2, 0, 1, 0.6);
      lotusFlower(g, x, y + (top ? -o.h * 0.12 : o.h * 0.12), o.h * 0.34, k, u, !top);
      // 叶与卷须
      const lk = wk.stagger(wk.seg(pr, 0.15, 0.9), i, n * 2, 0, 1, 0.6);
      leafAt(g, x - o.w / (n * 8), cy + (top ? amp : -amp) * 0.8, o.h * 0.2, top ? -2.4 : 2.4, lk, u);
      leafAt(g, x + o.w / (n * 8), cy + (top ? amp : -amp) * 0.7, o.h * 0.18, top ? -0.7 : 0.7, lk, u);
      const tk = wk.seg(lk, 0.5, 1);
      if (tk > 0) {
        const tx = x + o.w / (n * 4), ty = cy + (top ? -amp : amp) * 0.9;
        const curl = [];
        for (let j = 0; j <= 12; j++) {
          const a = j * 0.55, r = o.h * 0.09 * (1 - j / 14);
          curl.push([tx + Math.cos(a) * r, ty + Math.sin(a) * r * (top ? 1 : -1)]);
        }
        Q.stroke(g, curl, { width: 1.6 * u, progress: tk });
      }
    }
  };

  /** 回纹带：方折回旋的连续纹，上下两条边线。 */
  Q.fret = function (g, o) {
    const u = o.u ?? 1, pr = o.progress ?? 1;
    const h = o.h, step = h * 1.2;
    g.save();
    g.strokeStyle = C.rgba(P.cobalt1, 0.95 * wk.seg(pr, 0, 0.3));
    g.lineWidth = 2.4 * u;
    g.beginPath();
    g.moveTo(o.x, o.y);
    g.lineTo(o.x + o.w, o.y);
    g.moveTo(o.x, o.y + h);
    g.lineTo(o.x + o.w, o.y + h);
    g.stroke();
    const n = Math.round(o.w / step);
    const s2 = o.w / n;
    g.lineWidth = 2 * u;
    g.strokeStyle = P.cobalt1;
    for (let i = 0; i < n; i++) {
      if (wk.stagger(pr, i, n, 0.1, 1, 0.8) <= 0) continue;
      const x = o.x + i * s2, m = h * 0.18;
      g.beginPath();
      g.moveTo(x + m, o.y + h - m);
      g.lineTo(x + m, o.y + m);
      g.lineTo(x + s2 - m, o.y + m);
      g.lineTo(x + s2 - m, o.y + h - m * 2);
      g.lineTo(x + m * 2.5, o.y + h - m * 2);
      g.lineTo(x + m * 2.5, o.y + m * 2.4);
      g.lineTo(x + s2 - m * 2.5, o.y + m * 2.4);
      g.stroke();
    }
    g.restore();
  };

  /** 如意云头带：一圈下垂的如意形开光，内填淡水、外勾双线。 */
  Q.ruyi = function (g, o) {
    const u = o.u ?? 1, pr = o.progress ?? 1, n = o.n ?? 6;
    const w = o.w / n;
    for (let i = 0; i < n; i++) {
      const k = wk.stagger(pr, i, n, 0, 1, 0.6);
      if (k <= 0) continue;
      const x = o.x + i * w, y = o.y, h = o.h;
      const pts = [[x, y], [x + w, y], [x + w * 0.96, y + h * 0.45], [x + w * 0.72, y + h * 0.55], [x + w * 0.68, y + h * 0.82], [x + w * 0.5, y + h], [x + w * 0.32, y + h * 0.82], [x + w * 0.28, y + h * 0.55], [x + w * 0.04, y + h * 0.45]];
      Q.wash(g, pts, { color: P.cobalt3, progress: wk.seg(k, 0.4, 1), u });
      Q.stroke(g, [...pts.slice(1), pts[0]], { width: 2.2 * u, progress: wk.seg(k, 0, 0.6) });
      const kk = wk.seg(k, 0.6, 1);
      if (kk > 0) {
        // 开光里一朵小团花
        g.save();
        g.globalAlpha = kk;
        g.fillStyle = P.cobalt1;
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * TAU;
          g.beginPath();
          g.ellipse(x + w * 0.5 + Math.cos(a) * h * 0.12, y + h * 0.42 + Math.sin(a) * h * 0.12, h * 0.07, h * 0.045, a, 0, TAU);
          g.fill();
        }
        g.restore();
      }
    }
  };

  /** 海水纹带：一排排半圆浪线，浪头卷起。 */
  Q.waves = function (g, o) {
    const u = o.u ?? 1, pr = o.progress ?? 1;
    const rows = 3, r = o.h / (rows + 1);
    const n = Math.round(o.w / (r * 2));
    const step = o.w / n;
    g.save();
    g.strokeStyle = P.cobalt1;
    g.lineWidth = 1.8 * u;
    for (let j = 0; j < rows; j++) {
      const k = wk.stagger(pr, j, rows, 0, 1, 0.5);
      if (k <= 0) continue;
      g.globalAlpha = k;
      const y = o.y + (j + 1) * r;
      for (let i = 0; i < n; i++) {
        const x = o.x + i * step + (j % 2) * step * 0.5;
        g.beginPath();
        g.arc(x + step / 2, y, step / 2, Math.PI, TAU);
        g.stroke();
        g.beginPath();
        g.arc(x + step / 2, y, step / 3.2, Math.PI, TAU);
        g.stroke();
      }
    }
    g.restore();
  };

  // ───────────── 瓶 · 技法「瓶身」「转瓶」「釉光」 ─────────────

  /**
   * 瓶形轮廓：v 0..1（口→足）处的半径，相对瓶高。默认梅瓶式：小口、丰肩、敛腹、撇足。
   * @param {number} v
   */
  Q.profile = function (v) {
    // 控制点之间用三次埃尔米特插值（切线取相邻两段斜率的平均），轮廓处处圆顺，没有折角
    const k = PROFILE, n = k.length;
    v = wk.clamp(v);
    let i = 1;
    while (i < n - 1 && v > k[i][0]) i++;
    const slope = (a, b) => (k[b][1] - k[a][1]) / (k[b][0] - k[a][0]);
    const tan = (j) => (j === 0 ? slope(0, 1) : j === n - 1 ? slope(n - 2, n - 1) : (slope(j - 1, j) + slope(j, j + 1)) / 2);
    const h = k[i][0] - k[i - 1][0], q = (v - k[i - 1][0]) / h, q2 = q * q, q3 = q2 * q;
    return (2 * q3 - 3 * q2 + 1) * k[i - 1][1] + (q3 - 2 * q2 + q) * h * tan(i - 1) + (-2 * q3 + 3 * q2) * k[i][1] + (q3 - q2) * h * tan(i);
  };
  // 梅瓶：外撇的小口、短颈、丰肩、向下收敛的长腹、微撇的足
  const PROFILE = [[0, 0.088], [0.025, 0.078], [0.06, 0.066], [0.1, 0.07], [0.15, 0.125], [0.22, 0.215], [0.31, 0.27], [0.4, 0.278], [0.52, 0.245], [0.66, 0.19], [0.8, 0.15], [0.9, 0.138], [0.96, 0.146], [1, 0.156]];

  function silhouette(x, top, H) {
    const p = new Path2D();
    const N = 80;
    for (let i = 0; i <= N; i++) {
      const v = i / N;
      const r = Q.profile(v) * H;
      i ? p.lineTo(x + r, top + v * H) : p.moveTo(x + r, top);
    }
    for (let i = N; i >= 0; i--) {
      const v = i / N;
      p.lineTo(x - Q.profile(v) * H, top + v * H);
    }
    p.closePath();
    return p;
  }

  // 纹样带纹理：每条带画成一张"一整圈"宽的图（转动时按圆柱取列）
  const texCache = new Map();
  function bandTexture(band, H, u, s) {
    const rMid = Q.profile((band.v0 + band.v1) / 2) * H;
    const tw = Math.ceil(TAU * rMid), th = Math.ceil((band.v1 - band.v0) * H);
    const pr = band.progress ?? 1;
    const key = `${band.kind}:${tw}x${th}:${band.n ?? 0}`;
    const draw = (g) => {
      const o = { x: 0, y: th * 0.08, w: tw, h: th * 0.84, n: band.n, progress: pr, u };
      ({ lotus: Q.lotusScroll, fret: Q.fret, ruyi: Q.ruyi, waves: Q.waves })[band.kind](g, band.kind === 'ruyi' ? { ...o, y: 0, h: th * 0.95 } : o);
    };
    if (pr >= 1) {
      if (!texCache.has(key)) {
        const l = C.offscreen(tw, th);
        draw(l.ctx);
        texCache.set(key, l.canvas);
      }
      return { img: texCache.get(key), tw, th, rMid };
    }
    const slot = `live:${key}`;
    if (!texCache.has(slot)) texCache.set(slot, C.offscreen(tw, th));
    const l = texCache.get(slot);
    l.ctx.clearRect(0, 0, tw, th);
    draw(l.ctx);
    return { img: l.canvas, tw, th, rMid };
  }

  /**
   * 一只转动的青花瓶：白釉瓶身 + 若干条纹样带（按圆柱卷上去） + 釉光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} o
   * @param {number} o.x @param {number} o.top @param {number} o.h  瓶中轴、瓶口 y、瓶高
   * @param {number} [o.rot=0]  转角（弧度），用 t 线性给出即匀速转动
   * @param {{kind:'lotus'|'fret'|'ruyi'|'waves', v0:number, v1:number, n?:number, progress?:number}[]} [o.bands]
   * @param {number[][]} [o.rings]  弦纹 [[v, 线宽, 是否浓线], …]，默认 Q.RINGS
   * @param {number} [o.alpha=1]
   */
  Q.RINGS = [[0.018, 3, 1], [0.035, 1.5, 0], [0.132, 1.5, 0], [0.145, 3, 1], [0.162, 1.5, 0], [0.338, 1.5, 0], [0.348, 3, 1], [0.752, 3, 1], [0.764, 1.5, 0], [0.782, 1.5, 0], [0.952, 3, 1], [0.968, 1.5, 0]];
  Q.vase = function (ctx, s, o) {
    const H = o.h, x = o.x, top = o.top, u = s.u;
    const sil = silhouette(x, top, H);
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    // 投影
    ctx.save();
    ctx.fillStyle = C.rgba(P.cobalt0, 0.12);
    ctx.filter = `blur(${14 * u}px)`;
    ctx.beginPath();
    ctx.ellipse(x + 30 * u, top + H + 4 * u, Q.profile(1) * H * 1.8, 16 * u, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = P.glaze;
    ctx.fill(sil);
    ctx.clip(sil);
    // 纹样带：先按"单位圆柱"把一整圈的纹理投到一张等宽的图上（越靠边越挤），
    // 再一小条一小条地按该高度的瓶身半径横向缩放贴上去，纹样就贴着轮廓收放、一直铺到瓶边
    for (const band of o.bands || []) {
      const { img, tw, th } = bandTexture(band, H, u, s);
      const y0 = Math.round(top + band.v0 * H); // 取整：小条之间既不留缝也不重叠（纹理半透明，重叠处会出深线）
      let rMax = 0;
      for (let i = 0; i <= 8; i++) rMax = Math.max(rMax, Q.profile(wk.lerp(band.v0, band.v1, i / 8)) * H);
      const pw = Math.ceil(2 * rMax), colW = Math.max(1, Math.round(2 * u));
      const slot = `proj:${pw}x${th}`;
      if (!texCache.has(slot)) texCache.set(slot, C.offscreen(pw, th));
      const pj = texCache.get(slot);
      pj.ctx.clearRect(0, 0, pw, th);
      for (let px = 0; px < pw; px += colW) {
        const th0 = Math.asin(wk.clamp((px - rMax) / rMax, -1, 1));
        const th1 = Math.asin(wk.clamp((px + colW - rMax) / rMax, -1, 1));
        let u0 = (((o.rot ?? 0) + th0) / TAU) * tw;
        const du = Math.max(0.5, ((th1 - th0) / TAU) * tw);
        u0 = ((u0 % tw) + tw) % tw;
        const w1 = Math.min(du, tw - u0);
        pj.ctx.drawImage(img, u0, 0, w1, th, px, 0, colW * (w1 / du), th);
        if (w1 < du) pj.ctx.drawImage(img, 0, 0, du - w1, th, px + colW * (w1 / du), 0, colW * ((du - w1) / du), th);
      }
      const sl = Math.max(1, Math.round(3 * u));
      for (let y = 0; y < th; y += sl) {
        const hh = Math.min(sl, th - y), r = Q.profile(band.v0 + (y + hh / 2) / H) * H;
        ctx.drawImage(pj.canvas, 0, y, pw, hh, x - r, y0 + y, 2 * r, hh);
      }
    }
    // 弦纹：纹样带之间的两道细蓝线，把瓶身分成几段
    for (const [v, w, c] of o.rings ?? Q.RINGS) {
      ctx.fillStyle = c ? P.cobalt1 : P.cobalt2;
      ctx.fillRect(x - H * 0.3, Math.round(top + v * H), H * 0.6, Math.max(1, w * u));
    }
    // 釉光：左右明暗 + 一条竖向高光
    const R = Q.profile(0.4) * H;
    const shade = ctx.createLinearGradient(x - R, 0, x + R, 0);
    shade.addColorStop(0, C.rgba(P.glazeShade, 0.75));
    shade.addColorStop(0.3, C.rgba(P.glazeShade, 0));
    shade.addColorStop(0.62, C.rgba(P.glazeShade, 0.05));
    shade.addColorStop(1, C.rgba('#8D9898', 0.7));
    ctx.fillStyle = shade;
    ctx.fillRect(x - R, top, 2 * R, H);
    const hl = ctx.createLinearGradient(x - R * 0.5, 0, x - R * 0.2, 0);
    hl.addColorStop(0, C.rgba(P.sheen, 0));
    hl.addColorStop(0.5, C.rgba(P.sheen, 0.55));
    hl.addColorStop(1, C.rgba(P.sheen, 0));
    ctx.fillStyle = hl;
    ctx.fillRect(x - R * 0.5, top, R * 0.3, H);
    // 肩上一小块窗形高光
    ctx.fillStyle = C.rgba(P.sheen, 0.5);
    ctx.beginPath();
    ctx.ellipse(x - R * 0.42, top + 0.27 * H, R * 0.07, H * 0.045, 0.35, 0, TAU);
    ctx.fill();
    ctx.restore();
    // 轮廓：极淡一圈
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.strokeStyle = C.rgba('#7E8A8C', 0.5);
    ctx.lineWidth = 1.2 * u;
    ctx.stroke(sil);
    ctx.restore();
  };

  // ───────────── 文字 · 技法「题名」「款识」 ─────────────

  /** 钴蓝竖排题名（行书），参数同 wk.c2d.verticalText。 */
  Q.title = function (ctx, text, o) {
    C.verticalText(ctx, text, { family: 'Zhi Mang Xing', color: P.cobalt1, alpha: 0.95, ...o });
  };

  /**
   * 款识：双圈内竖排两列小字（如"悟空""年制"），钴蓝。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, text:string, progress?:number, u?:number}} o text 为 4 字，右列先读
   */
  Q.mark = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u ?? 1;
    ctx.save();
    ctx.globalAlpha *= wk.ease.sineInOut(pr);
    ctx.strokeStyle = P.cobalt1;
    ctx.lineWidth = 2.4 * u;
    for (const k of [1, 0.86]) {
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * k, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = P.cobalt1;
    ctx.font = wk.font('Ma Shan Zheng', Math.round(o.r * 0.55));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const t = [...o.text];
    const col = (cx, chars) => chars.forEach((ch, i) => ctx.fillText(ch, cx, o.y + (i - 0.5) * o.r * 0.6));
    col(o.x + o.r * 0.3, t.slice(0, 2));
    col(o.x - o.r * 0.3, t.slice(2, 4));
    ctx.restore();
  };

  /**
   * 平铺的瓷板：一块圆角白釉板，镜头里在上面画纹样（特写看笔法）。返回板内区域。
   * @returns {{x:number, y:number, w:number, h:number}}
   */
  Q.tile = function (ctx, s, { x, y, w, h }) {
    const u = s.u;
    ctx.save();
    ctx.shadowColor = C.rgba(P.cobalt0, 0.18);
    ctx.shadowBlur = 30 * u;
    ctx.shadowOffsetY = 12 * u;
    ctx.fillStyle = P.glaze;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 28 * u);
    ctx.fill();
    ctx.restore();
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, C.rgba(P.sheen, 0.5));
    g.addColorStop(0.5, C.rgba(P.sheen, 0));
    g.addColorStop(1, C.rgba(P.glazeShade, 0.4));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 28 * u);
    ctx.fill();
    return { x, y, w, h };
  };

  /** 单朵莲花（特写用），参数：x,y,R,progress,u。 */
  Q.lotus = function (g, o) {
    lotusFlower(g, o.x, o.y, o.R, o.progress ?? 1, o.u ?? 1, false);
  };
  /** 单片叶（特写用）。 */
  Q.leaf = function (g, o) {
    leafAt(g, o.x, o.y, o.len, o.angle, o.progress ?? 1, o.u ?? 1);
  };

  /** 以画内点为中心放大取景，用法同 wk.gongbi.view。 */
  Q.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
})();
