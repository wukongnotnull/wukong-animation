/* 视觉笔记 · 风格积木 —— 挂在 wk.sketchnote 下。依赖 wk.c2d。
 * 一页图文笔记：点阵纸上用黑色勾线笔画线稿（粗细稳定、线头略出头、转角略圆），
 * 再用一两支荧光笔铺色块、底纹和阴影（略微错位，不必对齐线稿）。
 * 这里提供纸、勾线笔、荧光色块，以及笔记的常用部件：标题横幅、容器框、编号圆点、箭头、
 * 对话气泡、火柴小人和几个小图标。尺寸按 1080p 设计，长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const N = (wk.sketchnote = {});
  const TAU = Math.PI * 2;

  /** 纸、墨与两支荧光笔（STYLE.md「2. 色彩」） */
  N.palette = {
    paper: '#FBFAF5', // 点阵纸
    dot: '#D2D5DB', // 点阵
    ink: '#1F1F24', // 勾线笔
    yellow: '#FFD83A', // 荧光黄：标题、重点
    cyan: '#5AD0E3', // 荧光青：第二类、夜晚、屏幕
    gray: '#CFD2D8', // 灰色马克笔：投影
  };
  const P = N.palette;

  // ───────────── 纸与取景 ─────────────

  /** 取景变换：以页面上的点 (cx, cy) 为中心放大 zoom 倍。 */
  N.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };

  /** 两个取景之间插值（倍数按对数插值）。 */
  N.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };

  /**
   * 点阵纸：纸色铺满，点阵跟着取景放大（点画在页面坐标里），四边极淡的暗角。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} [v] 取景；缺省为整页
   * @param {{step?:number, dots?:boolean}} [o] step 点距（1080p 像素，缺省 40）
   */
  N.page = function (ctx, s, v, o = {}) {
    const u = s.u, view = v || { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
    ctx.fillStyle = P.paper;
    ctx.fillRect(0, 0, s.W, s.H);
    if (o.dots !== false) {
      const step = (o.step ?? 40) * u, hw = s.W / 2 / view.zoom, hh = s.H / 2 / view.zoom, r = 1.7 * u;
      ctx.save();
      N.view(ctx, s, view);
      ctx.fillStyle = P.dot;
      ctx.beginPath();
      for (let y = Math.floor((view.cy - hh) / step) * step; y <= view.cy + hh + step; y += step) {
        for (let x = Math.floor((view.cx - hw) / step) * step; x <= view.cx + hw + step; x += step) {
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
      }
      ctx.fill();
      ctx.restore();
    }
    ctx.drawImage(C.cached(`sn-vignette:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      gr.addColorStop(0, 'rgba(60,50,30,0)');
      gr.addColorStop(1, 'rgba(60,50,30,0.07)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }), 0, 0);
  };

  // ───────────── 勾线笔 ─────────────

  /** 把折线变成手画的路径：两端略出头、每段中间略有起伏、转角略圆。 */
  function rough(pts, o) {
    const u = o.u, seed = o.seed ?? 1, r = wk.rng(seed), nz = wk.noise(seed);
    const wob = (o.wobble ?? 1) * 1.6 * u, over = (o.over ?? 0) * u;
    const P0 = pts.map((p) => p.slice());
    if (over > 0 && P0.length >= 2) {
      for (const [i, j] of [[0, 1], [P0.length - 1, P0.length - 2]]) {
        const dx = P0[i][0] - P0[j][0], dy = P0[i][1] - P0[j][1], l = Math.hypot(dx, dy) || 1, e = over * r.range(0.5, 1.3);
        P0[i] = [P0[i][0] + (dx / l) * e, P0[i][1] + (dy / l) * e];
      }
    }
    if (o.curve) return C.smoothPath(P0, 3 * u);
    const out = [];
    for (let i = 0; i < P0.length - 1; i++) {
      const a = P0[i], b = P0[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const n = Math.max(2, Math.round(L / (46 * u)));
      for (let k = 0; k < n; k++) {
        const t = k / n, off = k === 0 ? 0 : wob * nz.n1(seed * 3.1 + i * 7.3 + k * 1.37);
        out.push([a[0] + dx * t - (dy / L) * off, a[1] + dy * t + (dx / L) * off]);
      }
    }
    out.push(P0[P0.length - 1]);
    return C.smoothPath(out, 3 * u);
  }

  /**
   * 勾线笔的一笔：粗细稳定的黑线，按 progress 画出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 折线或曲线的点
   * @param {object} o
   * @param {number} o.u
   * @param {number} [o.width]      线宽，缺省 5u
   * @param {string} [o.color]      缺省墨色
   * @param {number} [o.progress=1]
   * @param {number} [o.over=0]     两端出头的长度（1080p 像素）
   * @param {number} [o.wobble=1]   手抖幅度的倍数
   * @param {boolean} [o.curve]     点列本身是曲线（圆、弧）时为 true：只平滑、不加起伏
   * @param {boolean} [o.close]     闭合（首尾相接）
   * @param {number} [o.seed=1]
   * @returns {number[]|null} 笔尖位置
   */
  N.pen = function (ctx, pts, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0 || pts.length < 2) return null;
    const path = rough(o.close ? [...pts, pts[0]] : pts, o);
    const end = path.total * pr;
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.lineWidth = o.width ?? 5 * o.u;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let tip = path.pts[0];
    for (let i = 0; i < path.pts.length && path.len[i] <= end; i++) {
      tip = path.pts[i];
      if (i) ctx.lineTo(tip[0], tip[1]);
      else ctx.moveTo(tip[0], tip[1]);
    }
    ctx.stroke();
    ctx.restore();
    return tip;
  };

  /** 圆 / 椭圆的点列（可只取一段弧）。 */
  N.arc = function (cx, cy, rx, ry = rx, a0 = 0, a1 = TAU, n = 28) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return out;
  };

  /**
   * 月牙的点列：鼓的一面朝 rot 方向（0 为朝右）。
   * @param {number} x @param {number} y @param {number} r 外圆半径
   * @param {number} [rot=0] @param {number} [d=0.38] 内圆圆心偏移（相对 r，越大月牙越胖）
   */
  N.crescent = function (x, y, r, rot = 0, d = 0.38) {
    const a = 2.1, ri = Math.hypot(r * Math.cos(a) + d * r, r * Math.sin(a)), b = Math.atan2(r * Math.sin(a), r * Math.cos(a) + d * r);
    const cr = Math.cos(rot), sr = Math.sin(rot);
    return [...N.arc(0, 0, r, r, -a, a, 18), ...N.arc(-d * r, 0, ri, ri, b, -b, 14)].map(([px, py]) => [x + px * cr - py * sr, y + px * sr + py * cr]);
  };

  /** 手画圆：一圈多一点，首尾错开。o 同 pen。 */
  N.circle = function (ctx, x, y, rx, ry, o) {
    const r = wk.rng(o.seed ?? 3), a0 = o.start ?? -1.9, pts = [];
    for (let i = 0; i <= 26; i++) {
      const a = a0 + (i / 26) * (TAU + 0.28), k = 1 + r.range(-0.015, 0.015) + 0.035 * (i / 26);
      pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
    }
    return N.pen(ctx, pts, { ...o, curve: true });
  };

  /**
   * 容器框：四条边各画一笔，线头在转角处略出头。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x @param {number} y @param {number} w @param {number} h
   * @param {{u:number, progress?:number, width?:number, over?:number, seed?:number}} o
   */
  N.box = function (ctx, x, y, w, h, o) {
    const pr = o.progress ?? 1, sd = o.seed ?? 1;
    const sides = [[[x, y], [x + w, y]], [[x + w, y], [x + w, y + h]], [[x + w, y + h], [x, y + h]], [[x, y + h], [x, y]]];
    const len = [w, h, w, h], total = 2 * (w + h);
    let acc = 0;
    sides.forEach((sd2, i) => {
      const a = acc / total, b = (acc + len[i]) / total;
      acc += len[i];
      N.pen(ctx, sd2, { over: 7, ...o, progress: wk.seg(pr, a, b), seed: sd * 11 + i });
    });
  };

  // ───────────── 荧光笔 ─────────────

  /**
   * 荧光笔横条：在矩形里横着划几道（每道略有错位、两端不齐，叠着的地方更深），multiply 叠在线稿上。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x @param {number} y @param {number} w @param {number} h
   * @param {{u:number, color?:string, progress?:number, alpha?:number, nib?:number, seed?:number}} o nib 笔头宽，缺省 26u
   */
  N.hl = function (ctx, x, y, w, h, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u, nib = Math.min(h, o.nib ?? 26 * u), r = wk.rng(o.seed ?? 2), nz = wk.noise(o.seed ?? 2);
    const rows = Math.max(1, Math.ceil((h - nib) / (nib * 0.82)) + 1);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = C.rgba(o.color || P.yellow, o.alpha ?? 0.86);
    for (let i = 0; i < rows; i++) {
      const k = wk.stagger(pr, i, rows, 0, 1, 0.35);
      const y0 = rows === 1 ? y + (h - nib) / 2 : y + ((h - nib) * i) / (rows - 1);
      const x0 = x + r.range(-6, 5) * u, x1 = x + w + r.range(-5, 8) * u, tilt = r.range(-2.5, 2.5) * u;
      if (k <= 0) continue;
      const xe = wk.lerp(x0, x1, k), n = Math.max(2, Math.round((xe - x0) / (40 * u)));
      ctx.beginPath();
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        ctx.lineTo(wk.lerp(x0, xe, t), y0 + tilt * t * k + nz.n1(i * 9 + j * 0.8) * 1.6 * u);
      }
      for (let j = n; j >= 0; j--) {
        const t = j / n;
        ctx.lineTo(wk.lerp(x0, xe, t) + 3 * u, y0 + nib + tilt * t * k + nz.n1(i * 9 + j * 0.8 + 40) * 1.6 * u);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 荧光笔色块：给一个形状铺色，色块相对线稿略微错位（dx, dy），从左往右扫出；holes 里的形状不铺。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} poly
   * @param {{u:number, color?:string, progress?:number, alpha?:number, dx?:number, dy?:number, holes?:number[][][], nib?:number, seed?:number}} o
   */
  N.tint = function (ctx, poly, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = o.u, dx = (o.dx ?? 6) * u, dy = (o.dy ?? 5) * u;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const path = new Path2D();
    poly.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    ctx.save();
    ctx.translate(dx, dy);
    ctx.clip(path);
    if (o.holes && o.holes.length) {
      const hp = new Path2D();
      hp.rect(x0 - 1e4, y0 - 1e4, 2e4 + (x1 - x0), 2e4 + (y1 - y0));
      for (const h of o.holes) { h.forEach(([x, y], i) => (i ? hp.lineTo(x, y) : hp.moveTo(x, y))); hp.closePath(); }
      ctx.clip(hp, 'evenodd');
    }
    ctx.globalCompositeOperation = 'multiply';
    const xe = x0 + (x1 - x0 + 30 * u) * pr;
    ctx.fillStyle = C.rgba(o.color || P.yellow, o.alpha ?? 0.86);
    ctx.beginPath();
    ctx.moveTo(x0 - 2, y0 - 2); ctx.lineTo(xe, y0 - 2); ctx.lineTo(xe - 26 * u, y1 + 2); ctx.lineTo(x0 - 2, y1 + 2);
    ctx.closePath();
    ctx.fill();
    // 笔头一道道划过去时叠出的深痕
    const nib = o.nib ?? 30 * u, r = wk.rng(o.seed ?? 4);
    ctx.fillStyle = C.rgba(o.color || P.yellow, 0.28);
    for (let y = y0 + nib * r.range(0.6, 1); y < y1; y += nib * r.range(0.85, 1.1)) ctx.fillRect(x0 - 2, y, xe - 20 * u - x0, 4 * u);
    ctx.restore();
  };

  /**
   * 投影：容器框右下的一道 L 形灰色马克笔。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x @param {number} y @param {number} w @param {number} h
   * @param {{u:number, d?:number, color?:string, progress?:number}} o d 投影宽度（缺省 14u）
   */
  N.shadow = function (ctx, x, y, w, h, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const d = o.d ?? 14 * o.u, k1 = wk.seg(pr, 0, 0.55), k2 = wk.seg(pr, 0.45, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = o.color || P.gray;
    ctx.fillRect(x + d, y + h + 3 * o.u, (w - d * 0.2) * k1, d);
    ctx.fillRect(x + w + 3 * o.u, y + h + d + 3 * o.u, d, -(h - d * 0.2 + 3 * o.u) * k2);
    ctx.restore();
  };

  /** 荧光笔打勾：一笔粗的对勾。o: { x, y, size, u, color, progress } */
  N.check = function (ctx, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const z = o.size;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    N.pen(ctx, [[o.x - z * 0.5, o.y], [o.x - z * 0.12, o.y + z * 0.38], [o.x + z * 0.6, o.y - z * 0.5]], { u: o.u, width: z * 0.26, color: o.color || P.cyan, progress: pr, wobble: 0.5, seed: o.seed ?? 6 });
    ctx.restore();
  };

  // ───────────── 文字 ─────────────

  /**
   * 手写字：逐字从左往右写出。bold 时描一圈边加粗（标题用）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, bold?:boolean|number, progress?:number, align?:CanvasTextAlign, track?:number}} o
   *   y 为基线；track 字距（相对字号，缺省 0.04）
   * @returns {number} 整行宽度
   */
  N.write = function (ctx, text, o) {
    const chars = [...text], tr = (o.track ?? 0.04) * o.size;
    ctx.save();
    ctx.font = wk.font('Long Cang', Math.round(o.size));
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = ctx.strokeStyle = o.color || P.ink;
    ctx.lineJoin = 'round';
    const bold = o.bold === true ? 0.05 : o.bold || 0;
    ctx.lineWidth = o.size * bold;
    const ws = chars.map((ch) => ctx.measureText(ch).width);
    const total = ws.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    let x = o.align === 'center' ? o.x - total / 2 : o.align === 'right' ? o.x - total : o.x;
    chars.forEach((ch, i) => {
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.3);
      if (k > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - o.size * 0.1, o.y - o.size * 1.15, (ws[i] + o.size * 0.2) * k, o.size * 1.6);
        ctx.clip();
        ctx.fillText(ch, x, o.y);
        if (bold) ctx.strokeText(ch, x, o.y);
        ctx.restore();
      }
      x += ws[i] + tr;
    });
    ctx.restore();
    return total;
  };

  /** 量一行字的宽度（与 write 同样的字体与字距）。 */
  N.measure = function (ctx, text, size, track = 0.04) {
    ctx.save();
    ctx.font = wk.font('Long Cang', Math.round(size));
    const w = [...text].reduce((a, ch) => a + ctx.measureText(ch).width, 0) + track * size * ([...text].length - 1);
    ctx.restore();
    return w;
  };

  // ───────────── 笔记部件 ─────────────

  /**
   * 标题横幅：中间一条带子，两头向后折出燕尾。先线稿，再荧光色。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, u:number, color?:string, progress?:number, fill?:number, seed?:number}} o
   *   x, y, w, h 为中间带子；progress 线稿进度，fill 荧光色进度
   */
  N.banner = function (ctx, o) {
    const { x, y, w, h, u } = o, pr = o.progress ?? 1, t = h * 0.62, d = h * 0.26, f = h * 0.2, sd = o.seed ?? 1;
    const tails = [-1, 1].map((sg) => {
      const bx = sg < 0 ? x : x + w; // 带子的端点
      return {
        tail: [[bx + sg * -f, y + h], [bx + sg * -f, y + h + d], [bx + sg * t, y + h + d], [bx + sg * (t - h * 0.3), y + d + h / 2], [bx + sg * t, y + d], [bx, y + d]],
        fold: [[bx, y + h], [bx + sg * -f, y + h + d], [bx + sg * -f, y + h]],
      };
    });
    if ((o.fill ?? 0) > 0) {
      tails.forEach((tl, i) => N.tint(ctx, [tl.tail[1], tl.tail[2], tl.tail[3], tl.tail[4], tl.tail[5], [tl.tail[5][0], y + h], tl.tail[0]], { u, color: o.color, alpha: 0.6, progress: wk.seg(o.fill, i ? 0.6 : 0, i ? 1 : 0.4), dx: 4, dy: 4, seed: sd + i }));
      N.hl(ctx, x + 4 * u, y + 5 * u, w, h, { u, color: o.color, nib: h * 0.56, progress: wk.seg(o.fill, 0.1, 0.9), seed: sd + 3 });
    }
    N.box(ctx, x, y, w, h, { u, width: 5.5 * u, progress: wk.seg(pr, 0, 0.6), seed: sd });
    tails.forEach((tl, i) => {
      const k = wk.seg(pr, 0.5 + i * 0.12, 0.88 + i * 0.12);
      N.pen(ctx, tl.tail, { u, width: 5 * u, progress: k, seed: sd + 20 + i });
      if (k >= 1) {
        ctx.save();
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        tl.fold.forEach(([px, py], j) => (j ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.fill();
        ctx.restore();
      }
    });
  };

  /**
   * 编号圆点：墨色实心圆里一个纸色的数字。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number|string} n
   * @param {{x:number, y:number, r:number, u:number, progress?:number, seed?:number}} o
   */
  N.bullet = function (ctx, n, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const k = wk.ease.cubicOut(wk.seg(pr, 0, 0.6)), r = o.r * (0.4 + 0.6 * k), rg = wk.rng(o.seed ?? 5);
    ctx.save();
    ctx.fillStyle = P.paper;
    ctx.beginPath(); ctx.arc(o.x, o.y, r + 5 * o.u, 0, TAU); ctx.fill();
    ctx.fillStyle = P.ink;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU, rr = r * (1 + rg.range(-0.035, 0.035));
      ctx.lineTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr);
    }
    ctx.fill();
    ctx.restore();
    N.write(ctx, String(n), { x: o.x, y: o.y + o.r * 0.42, size: o.r * 1.35, color: P.paper, bold: 0.04, align: 'center', progress: wk.seg(pr, 0.5, 1) });
  };

  /**
   * 箭头：一根线加箭头两笔（线画完后补箭头）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts 最后一点为箭头尖
   * @param {{u:number, width?:number, head?:number, progress?:number, curve?:boolean, seed?:number}} o
   */
  N.arrow = function (ctx, pts, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    N.pen(ctx, pts, { width: 6 * o.u, ...o, progress: wk.seg(pr, 0, 0.75) });
    const kh = wk.seg(pr, 0.7, 1);
    if (kh <= 0) return;
    const [x, y] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
    const a = Math.atan2(y - py, x - px), h = o.head ?? 26 * o.u;
    for (const sg of [-1, 1]) N.pen(ctx, [[x - Math.cos(a + sg * 0.5) * h, y - Math.sin(a + sg * 0.5) * h], [x, y]], { u: o.u, width: o.width ?? 6 * o.u, progress: kh, wobble: 0.3, seed: (o.seed ?? 1) + sg + 9 });
  };

  /**
   * 对话气泡：圆角框加一个指向说话人的小尾巴。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, tail:number[], u:number, progress?:number, seed?:number}} o tail 为尾巴尖
   */
  N.bubble = function (ctx, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const { x, y, w, h, u } = o, r = Math.min(w, h) * 0.32, pts = [];
    const corner = (cx, cy, a0) => { for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    corner(x + r, y + r, Math.PI); corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2);
    N.pen(ctx, pts, { u, width: 4.5 * u, close: true, curve: true, progress: wk.seg(pr, 0, 0.7), seed: o.seed ?? 7 });
    const kt = wk.seg(pr, 0.65, 1);
    if (kt <= 0) return;
    // 尾巴：从框上离尾巴尖最近的一段出发，先用纸色盖掉那一小段框线
    const bx = wk.clamp(o.tail[0], x + r, x + w - r), by = o.tail[1] > y + h / 2 ? y + h : y, g = 15 * u;
    const lx = wk.clamp(bx, x + r + g, x + w - r - g);
    ctx.save();
    ctx.strokeStyle = P.paper;
    ctx.lineWidth = 8 * u;
    ctx.beginPath(); ctx.moveTo(lx - g + 5 * u, by); ctx.lineTo(lx + g - 5 * u, by); ctx.stroke();
    ctx.restore();
    N.pen(ctx, [[lx - g, by], o.tail, [lx + g, by]], { u, width: 4.5 * u, progress: kt, wobble: 0.3, seed: (o.seed ?? 7) + 1 });
  };

  /** 强调短线：围着一点向外放射的几笔。o: { x, y, r0, r1, n, a0, a1, u, progress } */
  N.burst = function (ctx, o) {
    const n = o.n ?? 6, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / n, k = wk.stagger(o.progress ?? 1, i, n, 0, 1, 0.6), r1 = o.r1 * (i % 2 ? 0.82 : 1);
      N.pen(ctx, [[o.x + Math.cos(a) * o.r0, o.y + Math.sin(a) * o.r0 * (o.squash ?? 1)], [o.x + Math.cos(a) * r1, o.y + Math.sin(a) * r1 * (o.squash ?? 1)]], { u: o.u, width: o.width ?? 4 * o.u, progress: k, wobble: 0.2, seed: (o.seed ?? 1) + i });
    }
  };

  /** 小星星：四角星的轮廓。o: { x, y, r, u, progress, seed } */
  N.star = function (ctx, o) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * TAU, rr = i % 2 ? o.r * 0.36 : o.r;
      pts.push([o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr]);
    }
    N.pen(ctx, pts, { u: o.u, width: o.width ?? 3.5 * o.u, progress: o.progress, wobble: 0.2, seed: o.seed ?? 8 });
    return pts;
  };

  /** 波浪底线。o: { x0, x1, y, u, amp?, progress, color?, width? } */
  N.wavy = function (ctx, o) {
    const n = Math.max(4, Math.round((o.x1 - o.x0) / (22 * o.u))), pts = [];
    for (let i = 0; i <= n; i++) pts.push([wk.lerp(o.x0, o.x1, i / n), o.y + (i % 2 ? -1 : 1) * (o.amp ?? 5 * o.u)]);
    N.pen(ctx, pts, { u: o.u, width: o.width ?? 4.5 * o.u, color: o.color, curve: true, progress: o.progress, seed: o.seed ?? 9 });
  };

  /**
   * 火柴小人：圆头、一根身体、四肢各两节。pose 里的坐标以身高 h 为单位、脚底中点为原点（y 向上为负）。
   * 现成的姿势：N.poses.stand / tired / cheer。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, u:number, pose?:object, mood?:'smile'|'tired'|'sleep', progress?:number, seed?:number}} o x, y 为脚底中点
   */
  N.man = function (ctx, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const p = o.pose || N.poses.stand, u = o.u, sd = o.seed ?? 12, w = o.width ?? 5 * u;
    const at = ([a, b]) => [o.x + a * o.h, o.y + b * o.h];
    const hr = (p.headR ?? 0.13) * o.h, hc = at(p.head);
    N.circle(ctx, hc[0], hc[1], hr, hr, { u, width: w, progress: wk.seg(pr, 0, 0.3), seed: sd });
    N.pen(ctx, [at(p.neck), at(p.hip)], { u, width: w, progress: wk.seg(pr, 0.25, 0.45), wobble: 0.4, seed: sd + 1 });
    [p.armL, p.armR].forEach((arm, i) => N.pen(ctx, [at(p.shoulder), ...arm.map(at)], { u, width: w, progress: wk.seg(pr, 0.4 + i * 0.1, 0.65 + i * 0.1), wobble: 0.3, seed: sd + 2 + i }));
    [p.legL, p.legR].forEach((leg, i) => N.pen(ctx, [at(p.hip), ...leg.map(at)], { u, width: w, progress: wk.seg(pr, 0.6 + i * 0.1, 0.85 + i * 0.1), wobble: 0.3, seed: sd + 4 + i }));
    N.face(ctx, { x: hc[0], y: hc[1], r: hr, u, mood: o.mood, progress: wk.seg(pr, 0.8, 1), seed: sd + 6 });
  };

  /** 脸：两只眼睛和一张嘴。mood: smile（缺省）/ tired / sleep。o: { x, y, r, u, mood, progress } */
  N.face = function (ctx, o) {
    const k = o.progress ?? 1;
    if (k <= 0) return;
    const { x, y, r, u } = o, w = Math.max(2.5 * u, r * 0.13), sd = o.seed ?? 18;
    if (o.mood === 'tired') {
      for (const sg of [-1, 1]) {
        N.pen(ctx, [[x + sg * r * 0.5, y - r * 0.12], [x + sg * r * 0.2, y - r * 0.06]], { u, width: w, progress: k, wobble: 0, seed: sd });
        N.pen(ctx, N.arc(x + sg * r * 0.36, y + r * 0.08, r * 0.17, r * 0.1, 0.2, Math.PI - 0.2, 6), { u, width: w * 0.7, curve: true, progress: k, seed: sd + 1 });
      }
      N.pen(ctx, [[x - r * 0.26, y + r * 0.52], [x - r * 0.08, y + r * 0.44], [x + r * 0.1, y + r * 0.54], [x + r * 0.26, y + r * 0.46]], { u, width: w, curve: true, progress: k, seed: sd + 2 });
    } else if (o.mood === 'sleep') {
      for (const sg of [-1, 1]) N.pen(ctx, N.arc(x + sg * r * 0.36, y - r * 0.08, r * 0.2, r * 0.14, 0.15, Math.PI - 0.15, 6), { u, width: w, curve: true, progress: k, seed: sd + sg });
      N.pen(ctx, N.arc(x, y + r * 0.3, r * 0.26, r * 0.2, 0.25, Math.PI - 0.25, 8), { u, width: w, curve: true, progress: k, seed: sd + 3 });
    } else {
      ctx.save();
      ctx.fillStyle = P.ink;
      ctx.globalAlpha = Math.min(1, k * 2);
      for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(x + sg * r * 0.34, y - r * 0.12, w * 0.75, 0, TAU); ctx.fill(); }
      ctx.restore();
      N.pen(ctx, N.arc(x, y + r * 0.18, r * 0.42, r * 0.34, 0.25, Math.PI - 0.25, 8), { u, width: w, curve: true, progress: k, seed: sd + 3 });
    }
  };

  N.poses = {
    stand: { head: [0, -0.86], neck: [0, -0.73], shoulder: [0, -0.66], hip: [0, -0.38], armL: [[-0.13, -0.52], [-0.2, -0.4]], armR: [[0.13, -0.52], [0.2, -0.4]], legL: [[-0.08, -0.18], [-0.13, 0]], legR: [[0.08, -0.18], [0.13, 0]] },
    tired: { head: [0.05, -0.83], neck: [0.03, -0.7], shoulder: [0.02, -0.64], hip: [-0.02, -0.38], armL: [[-0.08, -0.5], [-0.07, -0.34]], armR: [[0.11, -0.5], [0.12, -0.34]], legL: [[-0.07, -0.18], [-0.12, 0]], legR: [[0.05, -0.18], [0.1, 0]] },
    cheer: { head: [0, -0.86], neck: [0, -0.73], shoulder: [0, -0.66], hip: [0, -0.38], armL: [[-0.16, -0.74], [-0.24, -0.92]], armR: [[0.16, -0.74], [0.24, -0.92]], legL: [[-0.08, -0.18], [-0.14, 0]], legR: [[0.08, -0.18], [0.14, 0]] },
  };

  // ───────────── 小图标 ─────────────
  // 每个图标：先线稿（progress），再荧光色（fill）。o: { x, y, r, u, progress, fill, seed }，x, y 为中心，r 为半高。

  N.icon = {};

  /** 闹钟：圆钟面、两只铃、小脚、刻度与指针。 */
  N.icon.clock = function (ctx, o) {
    const { x, y, r, u } = o, pr = o.progress ?? 1, sd = o.seed ?? 30, R = r * 0.8, cy = y + r * 0.08;
    if ((o.fill ?? 0) > 0) N.tint(ctx, N.arc(x, cy, R, R, 0, TAU, 32), { u, color: o.color || P.yellow, progress: o.fill, seed: sd });
    N.circle(ctx, x, cy, R, R, { u, width: 5.5 * u, progress: wk.seg(pr, 0, 0.3), seed: sd });
    for (const sg of [-1, 1]) {
      const bx = x + sg * R * 0.68, by = cy - R * 0.86, a = sg < 0 ? -2.36 : -0.78;
      N.pen(ctx, N.arc(bx, by, R * 0.3, R * 0.3, a - Math.PI / 2, a + Math.PI / 2, 8), { u, width: 5 * u, curve: true, progress: wk.seg(pr, 0.25, 0.42), seed: sd + 2 + sg });
      N.pen(ctx, [[bx - Math.cos(a - Math.PI / 2) * R * 0.3, by - Math.sin(a - Math.PI / 2) * R * 0.3], [bx + Math.cos(a - Math.PI / 2) * R * 0.3, by + Math.sin(a - Math.PI / 2) * R * 0.3]], { u, width: 5 * u, progress: wk.seg(pr, 0.36, 0.46), wobble: 0, seed: sd + 5 + sg });
      N.pen(ctx, [[x + sg * R * 0.56, cy + R * 0.84], [x + sg * R * 0.8, cy + R * 1.14]], { u, width: 5 * u, progress: wk.seg(pr, 0.42, 0.52), wobble: 0, seed: sd + 8 + sg });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, r0 = R * (i % 3 ? 0.84 : 0.74);
      N.pen(ctx, [[x + Math.cos(a) * r0, cy + Math.sin(a) * r0], [x + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9]], { u, width: (i % 3 ? 3 : 4.5) * u, progress: wk.stagger(wk.seg(pr, 0.48, 0.74), i, 12, 0, 1, 0.6), wobble: 0, seed: sd + 12 + i });
    }
    N.pen(ctx, [[x, cy], [x + Math.cos(-2.62) * R * 0.44, cy + Math.sin(-2.62) * R * 0.44]], { u, width: 6.5 * u, progress: wk.seg(pr, 0.72, 0.86), wobble: 0, seed: sd + 30 });
    N.pen(ctx, [[x, cy], [x + Math.cos(-Math.PI / 2) * R * 0.66, cy + Math.sin(-Math.PI / 2) * R * 0.66]], { u, width: 5 * u, progress: wk.seg(pr, 0.82, 0.96), wobble: 0, seed: sd + 31 });
    if (pr > 0.9) { ctx.save(); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(x, cy, 6 * u, 0, TAU); ctx.fill(); ctx.restore(); }
  };

  /** 手机加禁止符号：竖着的手机、屏幕，外面一个圈和一道斜杠。 */
  N.icon.phone = function (ctx, o) {
    const { x, y, r, u } = o, pr = o.progress ?? 1, sd = o.seed ?? 50, w = r * 0.86, h = r * 1.5, x0 = x - w / 2, y0 = y - h / 2, rc = w * 0.16;
    const screen = [[x0 + w * 0.12, y0 + h * 0.13], [x0 + w * 0.88, y0 + h * 0.13], [x0 + w * 0.88, y0 + h * 0.8], [x0 + w * 0.12, y0 + h * 0.8]];
    if ((o.fill ?? 0) > 0) N.tint(ctx, screen, { u, color: o.color || P.cyan, progress: o.fill, dx: 4, dy: 4, seed: sd });
    const body = [];
    const corner = (cx, cy, a0) => { for (let i = 0; i <= 4; i++) { const a = a0 + (i / 4) * (Math.PI / 2); body.push([cx + Math.cos(a) * rc, cy + Math.sin(a) * rc]); } };
    corner(x0 + rc, y0 + rc, Math.PI); corner(x0 + w - rc, y0 + rc, -Math.PI / 2); corner(x0 + w - rc, y0 + h - rc, 0); corner(x0 + rc, y0 + h - rc, Math.PI / 2);
    N.pen(ctx, body, { u, width: 5.5 * u, close: true, curve: true, progress: wk.seg(pr, 0, 0.35), seed: sd });
    N.pen(ctx, screen, { u, width: 4 * u, close: true, progress: wk.seg(pr, 0.28, 0.52), wobble: 0.4, seed: sd + 1 });
    N.pen(ctx, [[x - w * 0.14, y0 + h * 0.065], [x + w * 0.14, y0 + h * 0.065]], { u, width: 4 * u, progress: wk.seg(pr, 0.48, 0.56), wobble: 0, seed: sd + 2 });
    N.circle(ctx, x, y0 + h * 0.9, w * 0.07, w * 0.07, { u, width: 3.5 * u, progress: wk.seg(pr, 0.5, 0.6), seed: sd + 3 });
    // 屏幕上的两行字与一个播放三角
    N.pen(ctx, [[x - w * 0.2, y - h * 0.16], [x + w * 0.22, y - h * 0.16]], { u, width: 3.5 * u, progress: wk.seg(pr, 0.55, 0.63), wobble: 0.3, seed: sd + 4 });
    N.pen(ctx, [[x - w * 0.2, y - h * 0.05], [x + w * 0.08, y - h * 0.05]], { u, width: 3.5 * u, progress: wk.seg(pr, 0.6, 0.68), wobble: 0.3, seed: sd + 5 });
    N.pen(ctx, [[x - w * 0.1, y + h * 0.08], [x + w * 0.14, y + h * 0.17], [x - w * 0.1, y + h * 0.26]], { u, width: 3.5 * u, close: true, progress: wk.seg(pr, 0.64, 0.74), wobble: 0, seed: sd + 6 });
    const R = r * 1.02;
    N.circle(ctx, x, y, R, R, { u, width: 8 * u, progress: wk.seg(pr, 0.7, 0.9), start: -2.36, seed: sd + 7 });
    N.pen(ctx, [[x + Math.cos(-2.36) * R, y + Math.sin(-2.36) * R], [x + Math.cos(0.78) * R, y + Math.sin(0.78) * R]], { u, width: 8 * u, progress: wk.seg(pr, 0.86, 1), wobble: 0.3, seed: sd + 8 });
  };

  /** 夜晚的窗：窗框与十字窗棂、两侧拉开一半的窗帘、一弯月亮和几颗星。fill 先铺夜色（青），再给月亮上黄。 */
  N.icon.window = function (ctx, o) {
    const { x, y, r, u } = o, pr = o.progress ?? 1, sd = o.seed ?? 70, w = r * 1.9, h = r * 1.7, x0 = x - w / 2, y0 = y - h / 2 - r * 0.06;
    const moon = N.crescent(x + w * 0.15, y0 + h * 0.27, r * 0.25, 0.5);
    const curtain = (sg) => {
      const cx = sg < 0 ? x0 : x0 + w, wd = w * (sg < 0 ? 0.3 : 0.2);
      return [[cx, y0], [cx - sg * wd, y0], [cx - sg * wd * 0.9, y0 + h * 0.3], [cx - sg * wd * 0.5, y0 + h * 0.62], [cx - sg * wd * 0.72, y0 + h], [cx, y0 + h]];
    };
    const cl = curtain(-1), cr = curtain(1);
    const fill = o.fill ?? 0;
    if (fill > 0) {
      N.tint(ctx, [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], { u, color: P.cyan, progress: wk.seg(fill, 0, 0.7), holes: [moon, cl, cr], dx: 0, dy: 0, seed: sd });
      N.tint(ctx, moon, { u, color: P.yellow, progress: wk.seg(fill, 0.6, 1), dx: 3, dy: 3, seed: sd + 1 });
    }
    N.box(ctx, x0, y0, w, h, { u, width: 5.5 * u, progress: wk.seg(pr, 0, 0.3), over: 6, seed: sd });
    N.pen(ctx, [[x0 - w * 0.08, y0 + h + 9 * u], [x0 + w * 1.08, y0 + h + 9 * u]], { u, width: 5.5 * u, progress: wk.seg(pr, 0.26, 0.36), seed: sd + 5 });
    N.pen(ctx, [[x, y0], [x, y0 + h]], { u, width: 4 * u, progress: wk.seg(pr, 0.3, 0.4), seed: sd + 6 });
    N.pen(ctx, [[x0, y0 + h * 0.52], [x0 + w, y0 + h * 0.52]], { u, width: 4 * u, progress: wk.seg(pr, 0.36, 0.46), seed: sd + 7 });
    [cl, cr].forEach((c, i) => {
      const k = wk.seg(pr, 0.44 + i * 0.1, 0.62 + i * 0.1);
      if (k > 0) { ctx.save(); ctx.fillStyle = P.paper; ctx.beginPath(); c.forEach(([px, py], j) => (j ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.fill(); ctx.restore(); }
      N.pen(ctx, c.slice(1, 5), { u, width: 5 * u, curve: true, progress: k, seed: sd + 8 + i });
      const sg = i ? 1 : -1, cx = i ? x0 + w : x0, wd = w * (i ? 0.2 : 0.3);
      for (let j = 1; j <= 2; j++) N.pen(ctx, [[cx - sg * wd * (j / 3), y0 + 6 * u], [cx - sg * wd * (j / 3) * 0.8, y0 + h * 0.5], [cx - sg * wd * (j / 3) * 0.9, y0 + h - 6 * u]], { u, width: 3 * u, curve: true, progress: wk.seg(pr, 0.56 + i * 0.1, 0.7 + i * 0.1), seed: sd + 12 + i * 3 + j });
    });
    N.pen(ctx, [[x0 - w * 0.06, y0 - 10 * u], [x0 + w * 1.06, y0 - 10 * u]], { u, width: 5 * u, progress: wk.seg(pr, 0.66, 0.76), seed: sd + 20 });
    N.pen(ctx, moon, { u, width: 4.5 * u, close: true, curve: true, progress: wk.seg(pr, 0.72, 0.9), seed: sd + 21 });
    N.star(ctx, { x: x - w * 0.1, y: y0 + h * 0.2, r: r * 0.1, u, progress: wk.seg(pr, 0.86, 0.94), seed: sd + 22 });
    N.star(ctx, { x: x + w * 0.1, y: y0 + h * 0.74, r: r * 0.08, u, progress: wk.seg(pr, 0.9, 0.97), seed: sd + 23 });
    N.star(ctx, { x: x - w * 0.1, y: y0 + h * 0.72, r: r * 0.065, u, progress: wk.seg(pr, 0.93, 1), seed: sd + 24 });
  };

  /** 一弯月亮和几颗星（标题旁的小装饰）。 */
  N.icon.moon = function (ctx, o) {
    const { x, y, r, u } = o, pr = o.progress ?? 1, sd = o.seed ?? 90;
    const moon = N.crescent(x, y, r, 0.45);
    if ((o.fill ?? 0) > 0) N.tint(ctx, moon, { u, color: o.color || P.yellow, progress: o.fill, dx: 5, dy: 4, seed: sd });
    N.pen(ctx, moon, { u, width: 5 * u, close: true, curve: true, progress: wk.seg(pr, 0, 0.6), seed: sd });
    N.star(ctx, { x: x + r * 1.5, y: y - r * 0.9, r: r * 0.34, u, progress: wk.seg(pr, 0.5, 0.75), seed: sd + 1 });
    N.star(ctx, { x: x + r * 1.9, y: y + r * 0.5, r: r * 0.24, u, progress: wk.seg(pr, 0.65, 0.88), seed: sd + 2 });
    N.star(ctx, { x: x - r * 1.25, y: y + r * 0.95, r: r * 0.2, u, progress: wk.seg(pr, 0.78, 1), seed: sd + 3 });
  };

  /** 地平线上升起的半个太阳：半圆、一圈光芒、一道地平线。o: { x, y, r, u, progress, fill }，y 为地平线。 */
  N.icon.sun = function (ctx, o) {
    const { x, y, r, u } = o, pr = o.progress ?? 1, sd = o.seed ?? 100;
    const half = N.arc(x, y, r, r, Math.PI, TAU, 16);
    if ((o.fill ?? 0) > 0) N.tint(ctx, half, { u, color: o.color || P.yellow, progress: o.fill, dx: 5, dy: -3, seed: sd });
    N.pen(ctx, [[x - r * 2.1, y], [x + r * 2.1, y]], { u, width: 5.5 * u, progress: wk.seg(pr, 0, 0.3), seed: sd });
    N.pen(ctx, half, { u, width: 5.5 * u, curve: true, progress: wk.seg(pr, 0.2, 0.6), seed: sd + 1 });
    N.burst(ctx, { x, y, r0: r * 1.28, r1: r * 1.85, a0: Math.PI + 0.12, a1: TAU - 0.12, n: 7, u, width: 4.5 * u, progress: wk.seg(pr, 0.5, 1), seed: sd + 2 });
  };

  /**
   * 床上睡着的小人：床头、床垫、床脚、枕头、露出的脑袋、鼓起的被子，上方一串 Z。
   * o: { x, y, w, u, progress, fill }，x 为床的左端，y 为地面，w 为床长。
   */
  N.icon.bed = function (ctx, o) {
    const { x, y, w, u } = o, pr = o.progress ?? 1, sd = o.seed ?? 110, h = w * 0.3;
    const top = y - h * 0.62, bot = y - h * 0.3;
    const hx = x + w * 0.2, hy = top - h * 0.2, hr = h * 0.27;
    const quilt = [[x + w * 0.31, top - h * 0.02], [x + w * 0.4, top - h * 0.36], [x + w * 0.6, top - h * 0.44], [x + w * 0.82, top - h * 0.32], [x + w * 0.94, top - h * 0.04], [x + w * 0.955, bot - 4 * u], [x + w * 0.31, bot - 4 * u]];
    if ((o.fill ?? 0) > 0) N.tint(ctx, [quilt[0], ...C.smoothPath(quilt.slice(0, 5), 6 * u).pts, quilt[5], quilt[6]], { u, color: o.color || P.cyan, progress: o.fill, dx: 5, dy: 4, seed: sd });
    // 床头、床垫、床尾、床脚
    N.pen(ctx, [[x + w * 0.04, y], [x + w * 0.04, top - h * 0.62]], { u, width: 6 * u, progress: wk.seg(pr, 0, 0.12), over: 4, seed: sd });
    N.pen(ctx, N.arc(x + w * 0.04, top - h * 0.7, h * 0.09, h * 0.09, 0, TAU, 10), { u, width: 4.5 * u, curve: true, progress: wk.seg(pr, 0.08, 0.16), seed: sd + 1 });
    N.pen(ctx, [[x + w * 0.04, top], [x + w * 0.97, top]], { u, width: 5.5 * u, progress: wk.seg(pr, 0.12, 0.26), seed: sd + 2 });
    N.pen(ctx, [[x + w * 0.04, bot], [x + w * 0.97, bot]], { u, width: 5.5 * u, progress: wk.seg(pr, 0.2, 0.34), seed: sd + 3 });
    N.pen(ctx, [[x + w * 0.97, top - h * 0.3], [x + w * 0.97, y]], { u, width: 6 * u, progress: wk.seg(pr, 0.3, 0.4), over: 4, seed: sd + 4 });
    // 枕头与脑袋
    N.pen(ctx, [[x + w * 0.09, top - 3 * u], [x + w * 0.1, top - h * 0.22], [x + w * 0.2, top - h * 0.28], [x + w * 0.31, top - h * 0.2], [x + w * 0.31, top - 3 * u]], { u, width: 4.5 * u, curve: true, progress: wk.seg(pr, 0.36, 0.5), seed: sd + 5 });
    ctx.save();
    if (pr > 0.46) { ctx.fillStyle = P.paper; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill(); }
    ctx.restore();
    N.circle(ctx, hx, hy, hr, hr, { u, width: 5 * u, progress: wk.seg(pr, 0.46, 0.6), seed: sd + 6 });
    N.face(ctx, { x: hx, y: hy, r: hr, u, mood: 'sleep', progress: wk.seg(pr, 0.58, 0.68), seed: sd + 7 });
    // 被子
    N.pen(ctx, quilt.slice(0, 5), { u, width: 5.5 * u, curve: true, progress: wk.seg(pr, 0.62, 0.8), seed: sd + 8 });
    N.pen(ctx, [[x + w * 0.33, top - h * 0.02], [x + w * 0.42, top - h * 0.12], [x + w * 0.52, top - h * 0.03]], { u, width: 3.5 * u, curve: true, progress: wk.seg(pr, 0.76, 0.84), seed: sd + 9 });
    N.pen(ctx, [[x + w * 0.62, top - h * 0.3], [x + w * 0.66, top - h * 0.14]], { u, width: 3 * u, progress: wk.seg(pr, 0.8, 0.86), wobble: 0.3, seed: sd + 10 });
    N.pen(ctx, [[x + w * 0.76, top - h * 0.26], [x + w * 0.79, top - h * 0.12]], { u, width: 3 * u, progress: wk.seg(pr, 0.82, 0.88), wobble: 0.3, seed: sd + 11 });
    // Zzz
    [[0.28, -1.3, 0.1], [0.37, -1.62, 0.14], [0.49, -2.02, 0.19]].forEach(([fx, fy, fz], i) => {
      const zx = x + w * fx, zy = top + h * fy * 0.62, z = h * fz * 1.5;
      N.pen(ctx, [[zx, zy], [zx + z, zy], [zx, zy + z], [zx + z, zy + z]], { u, width: (3.5 + i) * u, progress: wk.seg(pr, 0.84 + i * 0.05, 0.92 + i * 0.04), wobble: 0, seed: sd + 12 + i });
    });
  };
})();
