/* 笔式绘图仪 · 风格积木 —— 挂在 wk.plotter 下。依赖 wk.c2d、wk.line（lineart）。
 * 绘图仪的画面：一张纸、一支笔、一台看得见的机械臂；所有图形都是一笔一笔的单线，没有填色，
 * 面靠密集的平行线表示。笔头在纸上移动，走到哪画到哪。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const L = wk.line;
  const K = (wk.plotter = {});

  /** 纸与两支笔（STYLE.md「2. 色彩」） */
  K.palette = { paper: '#F4EFE3', ink: '#1E2A4A', red: '#C23B32', rail: '#8A8F98', bed: '#D9D3C4' };
  const P = K.palette;

  /** 纸（缓存）：米色纸贴在灰色台面上。每帧第一句（推拉时画在取景变换里）。 */
  K.paper = function (ctx, s) {
    const img = wk.c2d.cached(`plot-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bed;
      g.fillRect(0, 0, w, h);
      const m = 50 * s.u;
      g.drawImage(wk.c2d.paper(w - 2 * m, h - 2 * m, { color: P.paper, seed: 3, fibers: 120, grain: 0.03, mottle: 0.015 }), m, m);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 等值线（纯函数，结果缓存）：用 marching squares 求 f(x, y) = level 的线，并把线段连成折线。
   * @param {string} key 缓存键
   * @param {(x:number, y:number)=>number} f 高度函数（画面坐标）
   * @param {number[]} levels
   * @param {number[]} box [x0, y0, x1, y1]
   * @param {number} step 网格步长（像素）
   * @returns {{level:number, pts:number[][]}[]}
   */
  const memo = {};
  K.contours = function (key, f, levels, box, step) {
    if (memo[key]) return memo[key];
    const [x0, y0, x1, y1] = box;
    const nx = Math.ceil((x1 - x0) / step), ny = Math.ceil((y1 - y0) / step);
    const V = [];
    for (let j = 0; j <= ny; j++) { V[j] = []; for (let i = 0; i <= nx; i++) V[j][i] = f(x0 + i * step, y0 + j * step); }
    const out = [];
    for (const lv of levels) {
      const segs = [];
      const lerp = (a, b, va, vb) => a + (b - a) * ((lv - va) / (vb - va || 1e-9));
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i];
        const X = x0 + i * step, Y = y0 + j * step;
        const e = [];
        if ((a < lv) !== (b < lv)) e.push([lerp(X, X + step, a, b), Y]);
        if ((b < lv) !== (c < lv)) e.push([X + step, lerp(Y, Y + step, b, c)]);
        if ((d < lv) !== (c < lv)) e.push([lerp(X, X + step, d, c), Y + step]);
        if ((a < lv) !== (d < lv)) e.push([X, lerp(Y, Y + step, a, d)]);
        if (e.length === 2) segs.push([e[0], e[1]]);
        else if (e.length === 4) { segs.push([e[0], e[1]]); segs.push([e[2], e[3]]); }
      }
      // 连接线段成折线
      const k = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
      const map = new Map();
      segs.forEach((sg, idx) => { for (const p of sg) { const kk = k(p); if (!map.has(kk)) map.set(kk, []); map.get(kk).push(idx); } });
      const used = new Uint8Array(segs.length);
      for (let s0 = 0; s0 < segs.length; s0++) {
        if (used[s0]) continue;
        used[s0] = 1;
        const line = [segs[s0][0], segs[s0][1]];
        for (const dir of [1, -1]) {
          for (;;) {
            const end = dir > 0 ? line[line.length - 1] : line[0];
            const next = (map.get(k(end)) || []).find((idx) => !used[idx]);
            if (next === undefined) break;
            used[next] = 1;
            const [p, q] = segs[next];
            const add = k(p) === k(end) ? q : p;
            dir > 0 ? line.push(add) : line.unshift(add);
          }
        }
        if (line.length > 3) out.push({ level: lv, pts: line });
      }
    }
    return (memo[key] = out);
  };

  /**
   * 按总长度依次画出一组折线（笔走完一条再走下一条），返回笔尖位置。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][][]} lines
   * @param {{progress:number, color?:string, width?:number, u:number}} o
   * @returns {number[]|null}
   */
  K.plot = function (ctx, lines, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return null;
    const lens = lines.map((pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; });
    const total = lens.reduce((a, b) => a + b, 0);
    let left = total * pr, tip = null;
    ctx.save();
    ctx.strokeStyle = o.color || P.ink;
    ctx.lineWidth = o.width ?? 1.6 * o.u;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < lines.length && left > 0; i++) {
      const k = Math.min(1, left / Math.max(1e-6, lens[i]));
      tip = L.path(ctx, lines[i], { progress: k }) || tip;
      left -= lens[i];
    }
    ctx.restore();
    return tip;
  };

  /** 平行线填充（绘图仪表示"面"）：多边形内的水平线，返回线列表（可交给 K.plot）。 */
  K.hatchLines = function (poly, spacing, angle = 0) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const ca = Math.cos(angle), sa = Math.sin(angle), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
    const out = [];
    let flip = false;
    for (let d = -R; d <= R; d += spacing) {
      // 与多边形求交
      const ax = cx - sa * d - ca * R, ay = cy + ca * d - sa * R, bx = cx - sa * d + ca * R, by = cy + ca * d + sa * R;
      const hits = [];
      for (let i = 0; i < poly.length; i++) {
        const [px, py] = poly[i], [qx, qy] = poly[(i + 1) % poly.length];
        const den = (bx - ax) * (qy - py) - (by - ay) * (qx - px);
        if (Math.abs(den) < 1e-9) continue;
        const t = ((px - ax) * (qy - py) - (py - ay) * (qx - px)) / den, u2 = ((px - ax) * (by - ay) - (py - ay) * (bx - ax)) / den;
        if (t >= 0 && t <= 1 && u2 >= 0 && u2 <= 1) hits.push(t);
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) {
        const p = [ax + (bx - ax) * hits[i], ay + (by - ay) * hits[i]], q = [ax + (bx - ax) * hits[i + 1], ay + (by - ay) * hits[i + 1]];
        out.push(flip ? [q, p] : [p, q]);
      }
      flip = !flip;
    }
    return out;
  };

  /**
   * 机械臂：横梁（横跨画面、随笔的 y 移动）+ 笔架（随笔的 x 移动）+ 笔尖。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{tip:number[]|null, down?:boolean, color?:string, u:number}} o
   */
  K.arm = function (ctx, s, o) {
    if (!o.tip) return;
    const [x, y] = o.tip, u = o.u;
    ctx.save();
    ctx.strokeStyle = P.rail;
    ctx.lineWidth = 10 * u;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo(-s.W, y - 40 * u); ctx.lineTo(s.W * 2, y - 40 * u); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#5B616B';
    ctx.beginPath(); ctx.roundRect(x - 26 * u, y - 70 * u, 52 * u, 54 * u, 6 * u); ctx.fill();
    ctx.fillStyle = o.color || P.ink;
    ctx.fillRect(x - 6 * u, y - 24 * u, 12 * u, 20 * u);
    ctx.beginPath(); ctx.moveTo(x - 6 * u, y - 4 * u); ctx.lineTo(x + 6 * u, y - 4 * u); ctx.lineTo(x, y + (o.down === false ? -6 : 2) * u); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  /** 单线字：描边写出的文字（绘图仪写字），逐字出现。 */
  K.write = function (ctx, text, o) {
    const chars = [...text];
    ctx.save();
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), '300');
    ctx.strokeStyle = o.color || P.ink;
    ctx.lineWidth = 1.4 * o.u;
    ctx.textBaseline = 'alphabetic';
    let x = o.x;
    chars.forEach((ch, i) => {
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.2);
      const w = ctx.measureText(ch).width;
      if (k > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 2, o.y - o.size, (w + 4) * k, o.size * 1.4); ctx.clip(); ctx.strokeText(ch, x, o.y); ctx.restore(); }
      x += w;
    });
    ctx.restore();
  };
})();
