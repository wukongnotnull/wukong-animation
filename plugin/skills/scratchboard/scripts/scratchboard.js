/* 刮版长镜头 · 风格积木 —— 挂在 wk.scratchboard 下。依赖 wk.c2d。
 * 刮版画：一块涂满黑墨的白板，用针尖把墨刮掉，露出底下的白。所以画面默认是黑，
 * 一切形体都由白色的细线、短划和点构成——毛发、草叶、木纹、水波、星光，各有各的走向。
 * 长镜头：一幅很长的横向场景分成几层（远的走得慢、近的走得快），镜头沿着它横移、推拉，
 * 镜头走到哪里，哪里的线才被刮出来。
 * 用法：场景里的线先按「画里的坐标」（1080 高的设计像素）生成好、收进刮痕册（sheet），每帧只做取景与显现：
 *   const S = wk.scratchboard;
 *   S.board(ctx, s);
 *   S.layer(ctx, s, cam, { depth: 1, lead: 560 }, (L) => {
 *     L.mask(trunkPolys);          // 近处的形先留一块黑，挡住后面的线
 *     L.scratch(barkSheet);        // 再刮出它自己的线
 *   });
 * 随机只来自 seed；每帧结果只取决于传入的取景、前沿与时间。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const S = (wk.scratchboard = {});

  /** 黑版、刮出的白、灯色（STYLE.md「2. 色彩」） */
  S.palette = { board: '#0B0B0C', white: '#F3EFE4', lamp: '#F2B24C' };
  const P = S.palette;
  const TAU = Math.PI * 2;
  const N = 10; // 每道刮痕在册里占的数：x0 y0 cx cy x1 y1 宽 显现位置 相位 是否直线

  /** 黑版（缓存）：墨面上极淡的刷痕。每帧第一句。 */
  S.board = function (ctx, s) {
    const img = C.cached(`sb-board:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const r = wk.rng(78), u = s.u;
      g.fillStyle = P.board;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#fff';
      g.lineCap = 'round';
      for (let i = 0; i < 260; i++) {
        const y = r() * h, x = r.range(-0.2, 0.9) * w;
        g.globalAlpha = r.range(0.006, 0.02);
        g.lineWidth = r.range(2, 9) * u;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + r.range(0.2, 0.7) * w, y + r.range(-6, 6) * u);
        g.stroke();
      }
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────────────────── 刮痕册 ─────────────────────────

  /**
   * 把一组刮痕收成一册（类型化数组，按横向位置排好，取景时只画看得见的一段）。
   * 一道刮痕是 [x0, y0, cx, cy, x1, y1, 宽, 显现位置?]：从 (x0,y0) 起刀、经控制点 (cx,cy) 弯到 (x1,y1)，两头尖。
   * @param {number[][]} list
   * @param {{order?:'x'|'given', scatter?:number, seed?:number}} [o] order 为 'given' 时保持传入的先后（按进度依次刮出时用）；
   *   scatter 是显现位置的随机错开量（让前沿不是一条直线），默认 70
   * @returns {{a:Float32Array, n:number, ext:number, sorted:boolean}}
   */
  S.sheet = function (list, o = {}) {
    const given = o.order === 'given', r = wk.rng(o.seed ?? 5), sc = o.scatter ?? 70;
    const mid = (st) => (st[0] + st[4]) / 2;
    const arr = given ? list : list.slice().sort((a, b) => mid(a) - mid(b));
    const A = new Float32Array(arr.length * N);
    let ext = 0;
    arr.forEach((st, i) => {
      const j = i * N;
      for (let k = 0; k < 7; k++) A[j + k] = st[k];
      A[j + 7] = (st[7] ?? Math.max(st[0], st[4])) + r() * sc;
      A[j + 8] = r() * TAU;
      const dx = st[4] - st[0], dy = st[5] - st[1], d = Math.hypot(dx, dy) || 1;
      A[j + 9] = Math.abs((st[2] - st[0]) * dy - (st[3] - st[1]) * dx) / d < 0.4 ? 1 : 0;
      ext = Math.max(ext, Math.abs(dx) / 2 + Math.abs(st[2] - mid(st)) + st[6]);
    });
    return { a: A, n: arr.length, ext, sorted: !given };
  };

  function lower(sh, x) {
    const A = sh.a;
    let lo = 0, hi = sh.n;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if ((A[m * N] + A[m * N + 4]) / 2 < x) lo = m + 1; else hi = m;
    }
    return lo;
  }

  const PROF = [0, 0.85, 1, 0.8, 0.45, 0]; // 一道刮痕沿长度的宽窄：起刀尖、随即最宽、慢慢收尖
  const SEG = PROF.length - 1;
  const Lx = new Float64Array(SEG + 1), Ly = new Float64Array(SEG + 1), Rx = new Float64Array(SEG + 1), Ry = new Float64Array(SEG + 1);

  // 把一册刮痕加进当前路径。k 为每道走了多少；wind 给草叶加摆动；wm 为宽度倍数（留黑边时用）
  function emit(g, sh, o, wm) {
    const A = sh.a, n = sh.n, cull = o.cull !== false && sh.sorted && o.xa != null;
    const i0 = cull ? lower(sh, o.xa - sh.ext) : 0, i1 = cull ? lower(sh, o.xb + sh.ext) : n;
    const tail = Math.max(3, n * (o.tail ?? 0.08)), pf = o.progress == null ? null : wk.clamp(o.progress) * (n + tail);
    const span = o.span ?? 130, front = o.front ?? Infinity, sh2 = o.shimmer, wd = o.wind;
    const ya = o.ya ?? -Infinity, yb = o.yb ?? Infinity;
    const sway = wd ? (x, y) => (y >= wd.y0 ? 0 : wd.amp * Math.sin(wd.t * (wd.speed ?? 1.4) + x * (wd.k ?? 0.006)) * Math.pow(Math.min(1.4, (wd.y0 - y) / wd.h), 1.7)) : null;
    for (let i = i0; i < i1; i++) {
      const j = i * N;
      let k = pf == null ? 1 : wk.clamp((pf - i) / tail);
      if (front !== Infinity) k *= wk.clamp((front - A[j + 7]) / span);
      if (k <= 0) continue;
      if (sh2) k *= 1 - sh2.amount * (0.5 + 0.5 * Math.sin(sh2.t * (sh2.speed ?? 2) + A[j + 8]));
      let x0 = A[j], y0 = A[j + 1], x1 = A[j + 4], y1 = A[j + 5];
      if (cull && ((y0 < ya && y1 < ya) || (y0 > yb && y1 > yb))) continue;
      const w = A[j + 6] * wm;
      if (A[j + 9] && !sway) {
        const dx = (x1 - x0) * k, dy = (y1 - y0) * k, d = Math.hypot(dx, dy);
        if (d < 0.4) continue;
        const nx = (-dy / d) * w * 0.5, ny = (dx / d) * w * 0.5, mx = x0 + dx * 0.3, my = y0 + dy * 0.3;
        g.moveTo(x0, y0);
        g.lineTo(mx + nx, my + ny);
        g.lineTo(x0 + dx, y0 + dy);
        g.lineTo(mx - nx, my - ny);
        g.closePath();
        continue;
      }
      const cx = A[j + 2], cy = A[j + 3];
      let px = 0, py = 0;
      for (let q = 0; q <= SEG; q++) {
        const t = (q / SEG) * k, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
        let x = a * x0 + b * cx + c * x1;
        const y = a * y0 + b * cy + c * y1;
        if (sway) x += sway(x, y);
        let tx = q ? x - px : 0, ty = q ? y - py : 0;
        if (!q) { const t2 = k / SEG / 4; tx = 2 * (1 - t2) * (cx - x0) + 2 * t2 * (x1 - cx); ty = 2 * (1 - t2) * (cy - y0) + 2 * t2 * (y1 - cy); }
        const d = Math.hypot(tx, ty) || 1, hw = w * 0.5 * PROF[q];
        Lx[q] = x - (ty / d) * hw; Ly[q] = y + (tx / d) * hw;
        Rx[q] = x + (ty / d) * hw; Ry[q] = y - (tx / d) * hw;
        px = x; py = y;
      }
      g.moveTo(Lx[0], Ly[0]);
      for (let q = 1; q <= SEG; q++) g.lineTo(Lx[q], Ly[q]);
      for (let q = SEG - 1; q >= 1; q--) g.lineTo(Rx[q], Ry[q]);
      g.closePath();
    }
  }

  function tracePoly(g, pts) {
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }

  // ───────────────────────── 取景与分层 ─────────────────────────

  /**
   * 画一层：在取景变换里依次留黑、刮线。远的层横移得慢（depth 小），所有层的前沿在画面上对齐。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{x:number, y:number, zoom:number, home?:number}} cam 镜头看向画里的 (x, y)，放大 zoom 倍；home 是各层对齐时的镜头位置
   * @param {{depth?:number, lead?:number, span?:number}} o depth 这一层随镜头走多少（1 为主层，0 不动）；
   *   lead 前沿在镜头中心右边多远（画里的长度）：前沿左边的线已经刮出，缺省为全部刮出；span 一道线从起刀到刮完前沿要走多远
   * @param {(L:object)=>void} fn L.scratch / L.mask / L.part
   */
  S.layer = function (ctx, s, cam, o, fn) {
    const d = o.depth ?? 1, z = cam.zoom * s.u, home = cam.home ?? 0;
    const cx = home + (cam.x - home) * d, hw = s.W / 2 / z, hh = s.H / 2 / z;
    const base = { xa: cx - hw, xb: cx + hw, ya: cam.y - hh, yb: cam.y + hh, front: o.lead == null ? Infinity : cx + o.lead, span: o.span };
    let rigged = 0;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(z, z);
    ctx.translate(-cx, -cam.y);
    fn({
      ...base,
      /**
       * 刮出一册线。q.progress 给了就按册内先后依次刮出（不看前沿时再传 front: false）；
       * q.color 缺省为白；q.halo > 0 时先垫一圈黑（宽度倍数），让这组线从后面的线里分出来；
       * q.wind = { t, amp, y0, h } 让高于 y0 的部分随风摆；q.shimmer = { t, amount } 让线忽长忽短（水光）。
       */
      scratch(sheet, q = {}) {
        const opt = { ...base, ...q, front: q.front === false ? Infinity : base.front, cull: rigged ? false : q.cull };
        if (q.halo) {
          ctx.beginPath();
          emit(ctx, sheet, opt, q.halo);
          ctx.fillStyle = P.board;
          ctx.fill();
        }
        ctx.beginPath();
        emit(ctx, sheet, opt, 1);
        ctx.fillStyle = q.color || P.white;
        ctx.fill();
      },
      /** 留黑：把一组多边形填成版的黑色，grow 为向外多留的宽度。 */
      mask(polys, grow = 0) {
        ctx.beginPath();
        for (const p of polys) tracePoly(ctx, p);
        ctx.fillStyle = P.board;
        ctx.fill();
        if (grow > 0) { ctx.strokeStyle = P.board; ctx.lineWidth = grow * 2; ctx.lineJoin = 'round'; ctx.stroke(); }
      },
      /** 活动的部件：在 (x, y) 处转 rot 弧度后画 draw() 里的内容（部件自己的坐标）。 */
      part(tf, draw) {
        ctx.save();
        ctx.translate(tf.x || 0, tf.y || 0);
        if (tf.rot) ctx.rotate(tf.rot);
        if (tf.sx || tf.sy) ctx.scale(tf.sx || 1, tf.sy || 1);
        rigged++;
        draw();
        rigged--;
        ctx.restore();
      },
    });
    ctx.restore();
  };

  // ───────────────────────── 生成刮痕 ─────────────────────────

  /** 一道直的 / 弯的刮痕。 */
  S.line = (x0, y0, x1, y1, w) => [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, w];
  S.curve = (x0, y0, cx, cy, x1, y1, w) => [x0, y0, cx, cy, x1, y1, w];

  /** 点在多边形内的判断函数。 */
  S.inside = function (poly) {
    return (x, y) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
  };

  function resample(pts, step) {
    const out = [pts[0]];
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay);
      let q = step - carry;
      for (; q <= d; q += step) out.push([ax + ((bx - ax) * q) / d, ay + ((by - ay) * q) / d]);
      carry = d - (q - step);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  /**
   * 沿线刮：把一条折线刮成首尾相接的几段（轮廓、地面线、栏杆）。
   * @param {number[][]} pts
   * @param {{w:number, piece?:number[], gap?:number[], jitter?:number, smooth?:boolean, seed?:number}} o
   */
  S.trace = function (pts, o) {
    const r = wk.rng(o.seed ?? 1), step = 8, piece = o.piece || [50, 120], gap = o.gap || [3, 10], jit = o.jitter ?? 1;
    const P2 = o.smooth ? C.smoothPath(pts, step).pts : resample(pts, step), out = [];
    let i = 0;
    while (i < P2.length - 1) {
      const j = Math.min(P2.length - 1, i + Math.max(1, Math.round(r.range(piece[0], piece[1]) / step))), m = (i + j) >> 1;
      const a = P2[i], b = P2[j], c = P2[m], jx = r.range(-1, 1) * jit, jy = r.range(-1, 1) * jit;
      out.push([a[0] + jx, a[1] + jy, 2 * c[0] - (a[0] + b[0]) / 2 + jx, 2 * c[1] - (a[1] + b[1]) / 2 + jy, b[0] + jx, b[1] + jy, o.w * r.range(0.85, 1.15)]);
      i = j + Math.round(r.range(gap[0], gap[1]) / step);
    }
    return out;
  };

  /**
   * 排线：在一块范围里成排的短刮痕，走向可以随位置变（顺着毛、顺着坡）。
   * @param {object} o
   * @param {number[]} o.bounds [x, y, w, h]
   * @param {(x:number,y:number)=>boolean} [o.inside] 只保留中点在形内的
   * @param {number} [o.angle=0] 排的方向；@param {(x:number,y:number)=>number} [o.dir] 每道线自己的走向，缺省同 angle
   * @param {number} o.spacing 行距；@param {number[]} o.len 线长范围；@param {number} [o.pitch=0.85] 同一行里相邻两道的间距（线长的倍数）
   * @param {number|((x:number,y:number)=>number)} o.width 线宽
   * @param {(x:number,y:number)=>number} [o.density] 0..1，该处留下多少线（亮处密、暗处疏）
   * @param {number} [o.bend=0] 弯曲程度；@param {number} [o.spread=0.08] 走向的随机偏差；@param {number} [o.jitter=0.6] 位置的随机偏差
   * @param {number} [o.seed=1]
   */
  S.hatch = function (o) {
    const r = wk.rng(o.seed ?? 1), [bx, by, bw, bh] = o.bounds, a = o.angle ?? 0, ca = Math.cos(a), sa = Math.sin(a);
    const cx = bx + bw / 2, cy = by + bh / 2, R = Math.hypot(bw, bh) / 2, step = ((o.len[0] + o.len[1]) / 2) * (o.pitch ?? 0.85), jit = o.jitter ?? 0.6;
    const out = [];
    let row = 0;
    for (let v = -R; v <= R; v += o.spacing, row++) {
      for (let uu = -R + (row % 2) * step * 0.5; uu <= R; uu += step) {
        const pu = uu + r.range(-1, 1) * jit * step * 0.5, pv = v + r.range(-1, 1) * jit * o.spacing * 0.5;
        const L = r.range(o.len[0], o.len[1]), wr = r.range(0.8, 1.2), dj = r.range(-1, 1), br = r.range(0.5, 1.5), keep = r();
        const x = cx + pu * ca - pv * sa, y = cy + pu * sa + pv * ca;
        if (x < bx || x > bx + bw || y < by || y > by + bh) continue;
        if (o.inside && !o.inside(x, y)) continue;
        if (o.density && keep > o.density(x, y)) continue;
        const d = (o.dir ? o.dir(x, y) : a) + dj * (o.spread ?? 0.08), w = (typeof o.width === 'function' ? o.width(x, y) : o.width) * wr;
        const hx = (Math.cos(d) * L) / 2, hy = (Math.sin(d) * L) / 2, b = (o.bend ?? 0) * L * br;
        out.push([x - hx, y - hy, x - Math.sin(d) * b, y + Math.cos(d) * b, x + hx, y + hy, w]);
      }
    }
    return out;
  };

  /**
   * 沿线出刀：从一条线上每隔一段向同一侧刮一道（背脊上的毛、坡顶的草、屋檐的茅草）。
   * @param {number[][]} line
   * @param {{spacing:number, len:number[], lean:number|((x:number,y:number,tan:number)=>number), width:number, inset?:number, bend?:number, spread?:number, absolute?:boolean, density?:(x:number,y:number,tan:number)=>number, seed?:number}} o
   *   lean 是相对线的走向转过的角度（absolute 为 true 时是绝对角度），tan 为该处线的走向；inset 为起刀点往回退多少；density 0..1 为该处留下多少
   */
  S.fringe = function (line, o) {
    const r = wk.rng(o.seed ?? 1), out = [];
    let q = r() * o.spacing;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(bx - ax, by - ay), tan = Math.atan2(by - ay, bx - ax);
      for (; q < d; q += o.spacing * r.range(0.7, 1.3)) {
        const x = ax + ((bx - ax) * q) / d, y = ay + ((by - ay) * q) / d, keep = r(), jr = r.range(-1, 1), Lr = r();
        if (o.density && keep > o.density(x, y, tan)) continue;
        const lean = typeof o.lean === 'function' ? o.lean(x, y, tan) : o.lean;
        const an = (o.absolute ? lean : tan + lean) + jr * (o.spread ?? 0.12), L = wk.lerp(o.len[0], o.len[1], Lr), ins = o.inset ?? 0;
        const sx = x - Math.cos(an) * ins, sy = y - Math.sin(an) * ins, ex = sx + Math.cos(an) * L, ey = sy + Math.sin(an) * L, b = (o.bend ?? 0) * L * r.range(0.4, 1.4);
        out.push([sx, sy, (sx + ex) / 2 - Math.sin(an) * b, (sy + ey) / 2 + Math.cos(an) * b, ex, ey, o.width * r.range(0.8, 1.2)]);
      }
      q -= d;
    }
    return out;
  };

  /**
   * 一丛草：从同一个根向两边散开的几片弯叶。
   * @param {{x:number, y:number, n:number, h:number[], spread:number, lean?:number, droop?:number, w:number, seed?:number}} o
   */
  S.tuft = function (o) {
    const r = wk.rng(o.seed ?? 1), out = [];
    for (let i = 0; i < o.n; i++) {
      const f = o.n > 1 ? i / (o.n - 1) - 0.5 : 0, h = r.range(o.h[0], o.h[1]) * (1 - Math.abs(f) * 0.5);
      const lean = (o.lean ?? 0) + f * 2 * o.spread * h + r.range(-0.1, 0.1) * h, bx = o.x + f * o.n * 2.2 + r.range(-2, 2);
      out.push([bx, o.y, bx + lean * 0.2, o.y - h * 0.95, bx + lean, o.y - h * (1 - (o.droop ?? 0.15) * Math.abs(f) * 2), o.w * r.range(0.8, 1.2)]);
    }
    return out;
  };

  /**
   * 一株芦苇：一根微弯的秆、几片下垂的长叶、秆顶偏向一侧的穗。
   * @param {{x:number, y:number, h:number, lean?:number, w?:number, leaves?:number, plume?:number, seed?:number}} o
   */
  S.reed = function (o) {
    const r = wk.rng(o.seed ?? 1), out = [], lean = o.lean ?? 0, w = o.w ?? 2.6, x = o.x, y = o.y, h = o.h;
    const cx = x + lean * 0.25, cy = y - h * 0.6, tx = x + lean, ty = y - h;
    const at = (t) => [(1 - t) * (1 - t) * x + 2 * t * (1 - t) * cx + t * t * tx, (1 - t) * (1 - t) * y + 2 * t * (1 - t) * cy + t * t * ty];
    out.push([x, y, cx, cy, tx, ty, w]);
    const side0 = lean >= 0 ? 1 : -1;
    for (let i = 0; i < (o.leaves ?? 4); i++) {
      const [bx, by] = at(r.range(0.15, 0.72)), sd = (i % 2 ? -1 : 1) * side0, L = h * r.range(0.26, 0.46);
      out.push([bx, by, bx + sd * L * 0.4, by - L * 0.75, bx + sd * L * r.range(0.75, 1), by - L * r.range(-0.1, 0.35), w * 0.8]);
    }
    const n = o.plume ?? 16, pl = Math.min(0.2, 70 / h);
    for (let i = 0; i < n; i++) {
      const [bx, by] = at(1 - pl + pl * (i / n) * 1.02), an = -Math.PI / 2 + side0 * r.range(0.35, 1.25), L = r.range(14, 34) * (0.6 + 0.4 * (i / n));
      const ex = bx + Math.cos(an) * L, ey = by + Math.sin(an) * L + L * 0.25;
      out.push([bx, by, bx + Math.cos(an) * L * 0.6, by + Math.sin(an) * L * 0.75, ex, ey, w * 0.62]);
    }
    return out;
  };

  /**
   * 树皮：两条边线之间一根根顺着树干走的木纹，受光的一侧又密又粗，背光的一侧稀疏。
   * @param {{left:(y:number)=>number, right:(y:number)=>number, y0:number, y1:number, cols?:number, lit?:number, w?:number, len?:number[], seed?:number}} o
   *   y0 在上、y1 在下；lit 为 -1 时左侧受光、1 时右侧受光
   */
  S.bark = function (o) {
    const r = wk.rng(o.seed ?? 1), n = wk.noise(o.seed ?? 1), out = [], cols = o.cols ?? 14, w = o.w ?? 2.6, len = o.len || [50, 150];
    for (let c = 0; c < cols; c++) {
      const f = (c + 0.5) / cols, uu = 0.5 - 0.5 * Math.cos(f * Math.PI), lit = (o.lit ?? -1) < 0 ? 1 - f : f, ph = r() * 50;
      const xAt = (y) => wk.lerp(o.left(y), o.right(y), uu) + n.n1(y / 90 + ph) * 5;
      let y = o.y0 - r() * len[1];
      while (y < o.y1) {
        const L = r.range(len[0], len[1]), ya = Math.max(o.y0, y), yb = Math.min(o.y1, y + L), keep = r(), wr = r.range(0.75, 1.2);
        y += L + r.range(6, 40) * (1.6 - lit);
        if (yb - ya < 12 || keep > 0.22 + 0.78 * Math.pow(lit, 1.3)) continue;
        const ym = (ya + yb) / 2;
        out.push([xAt(ya), ya, 2 * xAt(ym) - (xAt(ya) + xAt(yb)) / 2, ym, xAt(yb), yb, w * wk.lerp(0.55, 1.25, lit) * wr]);
      }
    }
    return out;
  };

  /**
   * 水纹：一片水面上长短不一的横向短弧，越近越长越疏；focus 处（月光的倒影）更密更粗。
   * @param {{x:number, y:number, w:number, h:number, rows:number, len:number[], width:number, focus?:{x:number, spread:number}, fill?:number, seed?:number}} o
   */
  S.ripples = function (o) {
    const r = wk.rng(o.seed ?? 1), out = [];
    for (let i = 0; i < o.rows; i++) {
      const f = (i + 0.5) / o.rows, y = o.y + o.h * Math.pow(f, 1.5), sc = wk.lerp(0.55, 1.5, f);
      let x = o.x - r() * o.len[1];
      while (x < o.x + o.w) {
        const L = r.range(o.len[0], o.len[1]) * sc, keep = r(), arc = r.range(-1, 1) * 2.5 * sc, yy = y + r.range(-4, 4) * sc, wr = r.range(0.8, 1.2);
        const xm = x + L / 2, near = o.focus ? Math.exp(-(((xm - o.focus.x) / o.focus.spread) ** 2)) : 0;
        x += L + r.range(20, 120) * sc * (1 - near * 0.8);
        if (keep > (o.fill ?? 0.5) + near * 0.5) continue;
        out.push([xm - L / 2, yy, xm, yy + arc, xm + L / 2, yy, o.width * sc * wr * (1 + near * 0.5)]);
      }
    }
    return out;
  };

  /**
   * 星：一片范围里大小不一的点，少数几颗是十字星芒。
   * @param {{x:number, y:number, w:number, h:number, n:number, size?:number[], sparkle?:number, seed?:number}} o
   */
  S.stars = function (o) {
    const r = wk.rng(o.seed ?? 1), out = [], size = o.size || [2, 4.5];
    for (let i = 0; i < o.n; i++) {
      const x = o.x + r() * o.w, y = o.y + Math.pow(r(), 1.3) * o.h, d = r.range(size[0], size[1]), big = r() < (o.sparkle ?? 0.07);
      if (big) {
        const L = d * r.range(3, 5);
        out.push(S.line(x - L, y, x + L, y, d * 0.8), S.line(x, y - L, x, y + L, d * 0.8));
      } else out.push(S.line(x - d * 0.7, y, x + d * 0.7, y, d * 1.3));
    }
    return out;
  };

  /**
   * 圆弧：用几段弯刮痕拼成的圆 / 椭圆弧（眼圈、涟漪、月亮的边）。
   * @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {number} w
   * @param {{a0?:number, a1?:number, n?:number}} [o]
   */
  S.ring = function (cx, cy, rx, ry, w, o = {}) {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, n = o.n ?? Math.max(3, Math.ceil(Math.abs(a1 - a0) / 1.1)), out = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, m = (a + b) / 2, k = 1 / Math.cos((b - a) / 2);
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, cx + Math.cos(m) * rx * k, cy + Math.sin(m) * ry * k, cx + Math.cos(b) * rx, cy + Math.sin(b) * ry, w]);
    }
    return out;
  };

  /** 光芒：围着一点向外的一圈短线（月晕、灯光）。 */
  S.glow = function (cx, cy, r0, r1, n, w, seed = 1) {
    const r = wk.rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r.range(-0.08, 0.08), q0 = r0 * r.range(0.95, 1.15), q1 = r.range(r0 + (r1 - r0) * 0.45, r1);
      out.push(S.line(cx + Math.cos(a) * q0, cy + Math.sin(a) * q0, cx + Math.cos(a) * q1, cy + Math.sin(a) * q1, w * r.range(0.8, 1.2)));
    }
    return out;
  };

  // ───────────────────────── 刮出来的字 ─────────────────────────

  /**
   * 题字：字形里填满斜向的细刮痕，自上而下一个字一个字刮出（竖排）。画在画面坐标里，不随镜头动。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{u:number}} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, color?:string, seed?:number}} o (x, y) 为第一个字的中心
   */
  S.title = function (ctx, s, text, o) {
    const p = wk.clamp(o.progress ?? 1);
    if (p <= 0) return;
    const chars = [...text], size = o.size, step = size * 1.2, pad = size * 0.2, w = Math.ceil(size + pad * 2), h = Math.ceil(step * chars.length + pad * 2);
    const l = C.offscreen(w, h), g = l.ctx, r = wk.rng(o.seed ?? 3), u = s.u;
    // 斜向排线：每个字的那一段按进度从上往下刮
    g.fillStyle = '#fff';
    g.beginPath();
    const sp = 4.4 * u;
    for (let v = -w; v < h + w; v += sp) {
      // 一条从左下到右上的斜线，切成两三段
      let q = r.range(-0.2, 0.1);
      while (q < 1) {
        const L = r.range(0.25, 0.6), a = Math.max(0, q), b = Math.min(1, q + L);
        q += L + r.range(0.01, 0.05);
        const x0 = a * w, y0 = v - a * w * 0.9, x1 = b * w, y1 = v - b * w * 0.9, ym = (y0 + y1) / 2;
        const ci = wk.clamp(Math.floor((ym - pad) / step), 0, chars.length - 1), k = wk.stagger(p, ci, chars.length, 0, 1, 0.35);
        const kk = wk.clamp(k * 1.25 - ((ym - pad - ci * step) / step) * 0.25);
        if (kk <= 0 || b <= a) continue;
        const ex = x0 + (x1 - x0) * kk, ey = y0 + (y1 - y0) * kk, d = Math.hypot(ex - x0, ey - y0) || 1, hw = 1.55 * u * r.range(0.8, 1.2);
        const nx = (-(ey - y0) / d) * hw, ny = ((ex - x0) / d) * hw, mx = x0 + (ex - x0) * 0.3, my = y0 + (ey - y0) * 0.3;
        g.moveTo(x0, y0); g.lineTo(mx + nx, my + ny); g.lineTo(ex, ey); g.lineTo(mx - nx, my - ny); g.closePath();
      }
    }
    g.fill();
    const m = C.offscreen(w, h), mg = m.ctx;
    mg.font = wk.font('Noto Sans SC', Math.round(size), '900');
    mg.textAlign = 'center';
    mg.textBaseline = 'middle';
    chars.forEach((ch, i) => mg.fillText(ch, w / 2, pad + step * (i + 0.5)));
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(m.canvas, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = o.color || P.white;
    g.fillRect(0, 0, w, h);
    ctx.drawImage(l.canvas, Math.round(o.x - w / 2), Math.round(o.y - pad - step / 2));
  };
})();
