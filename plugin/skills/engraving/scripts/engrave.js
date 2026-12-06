/* 铜版雕线 · 风格积木 —— 挂在 wk.engrave 下。依赖 wk.c2d。
 * 旧百科图版上的雕线：没有灰、没有色块，明暗全靠一根根细线——线顺着形体的表面走，
 * 暗处线变粗、再叠上第二层第三层交叉线，亮处线变细、断成点，最亮的地方留出纸。
 * 褐黑的墨印在象牙色的纸上，四周是铜版压出的版痕、细线边框、图号与图注。
 * 用法：先准备「线族」（一组折线：平行线、同心弧、放射线、两条边之间的随形线），
 * 再给一个明暗函数 tone(x, y) → 0..1，雕线按它决定每一小段的粗细：
 *   wk.engrave.shade(g, { clip, layers: [rings, radial], tone, width: [0.7 * u, 2.6 * u], step: 4 * u, progress });
 * 长度都已乘 s.u；随机只来自 seed；所有函数是进度的纯函数。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const E = (wk.engrave = {});

  /** 纸与墨（STYLE.md「2. 色彩」） */
  E.palette = { paper: '#EEE5CE', ink: '#2E2319', faint: '#8B7B62' };
  const P = E.palette;
  const TAU = Math.PI * 2;

  /** 光的方向（指向光源，左上偏前）。明暗函数都按它算。 */
  E.light = [-0.55, -0.6, 0.58];
  const LT = E.light;

  /** 象牙色的纸（缓存）：纤维、细颗粒、几处霉斑、四边略暗。每帧第一句（不随取景动）。 */
  E.paper = function (ctx, s) {
    const img = C.cached(`eg-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.drawImage(C.paper(w, h, { color: P.paper, seed: 33, fibers: 260, grain: 0.045, mottle: 0.028 }), 0, 0);
      const r = wk.rng(33);
      for (let i = 0; i < 26; i++) {
        const x = r() * w, y = r() * h, R = r.range(6, 34) * s.u, gr = g.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, `rgba(150,110,60,${r.range(0.04, 0.1)})`);
        gr.addColorStop(1, 'rgba(150,110,60,0)');
        g.fillStyle = gr;
        g.fillRect(x - R, y - R, R * 2, R * 2);
      }
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      v.addColorStop(0, 'rgba(110,80,40,0)');
      v.addColorStop(1, 'rgba(110,80,40,0.14)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 版痕：铜版压进纸里的一圈浅印（左上一道暗、右下一道亮），版内的纸略平略亮。画在取景变换里。 */
  E.plateMark = function (g, x, y, w, h, u) {
    g.save();
    g.fillStyle = 'rgba(255,252,240,0.16)';
    g.fillRect(x, y, w, h);
    g.lineWidth = 2.2 * u;
    g.strokeStyle = 'rgba(90,65,35,0.28)';
    g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.lineTo(x + w, y); g.stroke();
    g.strokeStyle = 'rgba(255,255,250,0.55)';
    g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.stroke();
    g.restore();
  };

  // ───────────────────────── 线族 ─────────────────────────

  /** 平行线：盖住矩形 (x, y, w, h) 的一组直线，方向 angle（弧度），线距 spacing。 */
  E.parallel = function (x, y, w, h, angle, spacing) {
    const cx = x + w / 2, cy = y + h / 2, R = Math.hypot(w, h) / 2, ca = Math.cos(angle), sa = Math.sin(angle), out = [];
    for (let v = -R; v <= R; v += spacing) out.push([[cx - R * ca - v * sa, cy - R * sa + v * ca], [cx + R * ca - v * sa, cy + R * sa + v * ca]]);
    return out;
  };

  /** 同心弧：圆心 (cx, cy)，半径 r0→r1，线距 spacing，角度 a0→a1（缺省整圈）；ry 为纵向压扁比例。 */
  E.rings = function (cx, cy, r0, r1, spacing, a0 = 0, a1 = TAU, ry = 1) {
    const out = [];
    for (let r = r0; r <= r1 + 0.01; r += spacing) {
      const n = Math.max(12, Math.ceil((Math.abs(a1 - a0) * r) / (spacing * 1.6))), pts = [];
      for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * ry]); }
      out.push(pts);
    }
    return out;
  };

  /** 放射线：从半径 r0 到 r1 的 n 根。 */
  E.radial = function (cx, cy, r0, r1, n, a0 = 0, a1 = TAU) {
    const out = [];
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]]); }
    return out;
  };

  /** 弓形线：横贯矩形的一组线，每根中段鼓出 bend（像圆柱、球面上的纬线）。 */
  E.bowed = function (x, y, w, h, spacing, bend) {
    const out = [];
    for (let v = y - Math.abs(bend); v <= y + h + Math.abs(bend); v += spacing) {
      const pts = [];
      for (let i = 0; i <= 16; i++) { const q = i / 16; pts.push([x + w * q, v + bend * (1 - (2 * q - 1) ** 2)]); }
      out.push(pts);
    }
    return out;
  };

  /** 随形线：在两条边线 a、b 之间插出 n 根，线跟着形体两边的走势弯。 */
  E.between = function (a, b, n) {
    const m = Math.max(a.length, b.length), at = (p, q) => { const f = q * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), k = f - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]; };
    const out = [];
    for (let j = 1; j <= n; j++) {
      const k = j / (n + 1), pts = [];
      for (let i = 0; i < m; i++) { const q = i / (m - 1), pa = at(a, q), pb = at(b, q); pts.push([pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k]); }
      out.push(pts);
    }
    return out;
  };

  /** 点列 → Path2D。可传多个点列（挖洞时配合 'evenodd'）。 */
  E.path = function (...polys) {
    const p = new Path2D();
    for (const pts of polys) { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); }
    return p;
  };
  /** 圆的点列（顺时针）。 */
  E.circle = function (cx, cy, r, n = 72, ry = r) {
    const out = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]); }
    return out;
  };

  // ───────────────────────── 明暗函数 ─────────────────────────

  const lam = (d) => wk.clamp(0.6 - 0.72 * d);

  /** 圆环（表圈、提环这类鼓起的环）的明暗：r0→r1 之间按半个圆管受光。 */
  E.torusTone = function (cx, cy, r0, r1) {
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) || 1, q = wk.clamp((r - r0) / (r1 - r0));
      const nr = -Math.cos(Math.PI * q), nz = Math.sin(Math.PI * q), d = nr * ((dx / r) * LT[0] + (dy / r) * LT[1]) + nz * LT[2];
      return d > 0.9 ? 0 : lam(d);
    };
  };
  /** 竖直圆柱（x0→x1 之间）的明暗。 */
  E.cylTone = function (x0, x1) {
    return (x) => { const q = wk.clamp((x - x0) / (x1 - x0)), d = -Math.cos(Math.PI * q) * LT[0] + Math.sin(Math.PI * q) * LT[2]; return d > 0.93 ? 0.02 : lam(d); };
  };
  /** 平的圆片（齿轮、夹板）：底色 base，背光一侧加深 grad，外沿与内沿各有一圈倒角的暗。 */
  E.discTone = function (cx, cy, r, base = 0.25, grad = 0.3, rim = 0.12) {
    return (x, y) => {
      const dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy) / r;
      let t = base + grad * wk.clamp(0.5 - (dx * LT[0] + dy * LT[1]) / (r * 1.7));
      if (rr > 1 - rim) t += 0.35 * wk.clamp(-(dx * LT[0] + dy * LT[1]) / (r * 0.8) + 0.2);
      return wk.clamp(t);
    };
  };

  // ───────────────────────── 雕线 ─────────────────────────

  const ranks = {};
  // 由疏到密：第 0、n/2、n/4、3n/4… 根先刻（位反转序）
  function sparseRank(n) {
    if (ranks[n]) return ranks[n];
    const bits = Math.max(1, Math.ceil(Math.log2(n))), key = (i) => { let v = 0; for (let b = 0; b < bits; b++) v |= ((i >> b) & 1) << (bits - 1 - b); return v; };
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => key(a) - key(b)), rank = new Array(n);
    order.forEach((idx, pos) => (rank[idx] = pos));
    return (ranks[n] = rank);
  }

  /**
   * 雕一族线：每根线按 step 分成小段，每段的粗细由 tone 决定；tone 低于 dots 时断成点，低于 floor 时不刻。
   * 按 progress 一根根走出来：order 为 'sparse'（缺省，由疏到密）或 'seq'（挨着刻）。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][][]} lines 线族
   * @param {object} o
   * @param {number|((x:number,y:number)=>number)} o.tone 明暗 0..1（1 最暗）
   * @param {number[]} o.width [最细, 最粗]（像素）
   * @param {number} o.step    分段长度（像素），建议 4 * s.u
   * @param {number} [o.dots=0.16] @param {number} [o.floor=0.04]
   * @param {number} [o.progress=1] @param {'sparse'|'seq'} [o.order]
   * @param {string} [o.color]
   */
  E.lines = function (g, lines, o) {
    const p = wk.clamp(o.progress ?? 1), n = lines.length;
    if (p <= 0 || !n) return;
    const [w0, w1] = o.width, step = o.step, dots = o.dots ?? 0.16, floor = o.floor ?? 0.04, NB = 6;
    const tone = typeof o.tone === 'function' ? o.tone : () => o.tone ?? 1;
    const paths = [], dotPath = new Path2D();
    for (let b = 0; b < NB; b++) paths.push(new Path2D());
    const tail = Math.max(2, n * 0.14), f = p * (n + tail), rank = o.order === 'seq' ? null : sparseRank(n);
    let anyDot = false;
    for (let i = 0; i < n; i++) {
      const k = wk.clamp((f - (rank ? rank[i] : i)) / tail);
      if (k <= 0) continue;
      const ln = lines[i];
      let total = 0;
      for (let j = 1; j < ln.length; j++) total += Math.hypot(ln[j][0] - ln[j - 1][0], ln[j][1] - ln[j - 1][1]);
      const stop = total * k;
      let acc = 0, last = -1, cnt = 0;
      for (let j = 1; j < ln.length && acc < stop; j++) {
        const ax = ln[j - 1][0], ay = ln[j - 1][1], bx = ln[j][0], by = ln[j][1], d = Math.hypot(bx - ax, by - ay);
        if (d < 1e-6) continue;
        const m = Math.max(1, Math.round(d / step));
        for (let q = 0; q < m && acc < stop; q++, cnt++) {
          const x0 = ax + ((bx - ax) * q) / m, y0 = ay + ((by - ay) * q) / m, x1 = ax + ((bx - ax) * (q + 1)) / m, y1 = ay + ((by - ay) * (q + 1)) / m;
          acc += d / m;
          const t = tone((x0 + x1) / 2, (y0 + y1) / 2);
          if (t < floor) { last = -1; continue; }
          if (t < dots) {
            last = -1;
            if (cnt % 2) continue;
            dotPath.moveTo(x0, y0);
            dotPath.lineTo(x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.3);
            anyDot = true;
            continue;
          }
          const b = Math.min(NB - 1, Math.round(((t - dots) / (1 - dots)) * (NB - 1)));
          if (b !== last) paths[b].moveTo(x0, y0);
          paths[b].lineTo(x1, y1);
          last = b;
        }
      }
    }
    g.save();
    g.strokeStyle = o.color || P.ink;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let b = 0; b < NB; b++) { g.lineWidth = w0 + ((w1 - w0) * b) / (NB - 1); g.stroke(paths[b]); }
    if (anyDot) { g.lineWidth = w0 * 1.15; g.stroke(dotPath); }
    g.restore();
  };

  /**
   * 给一个形上明暗：第一层线族按 tone 刻；tone 超过 cuts[0] 的地方叠第二层（交叉线），超过 cuts[1] 的地方叠第三层。
   * @param {CanvasRenderingContext2D} g
   * @param {object} o 同 E.lines，另有：
   * @param {Path2D} [o.clip] 只刻在形内；o.rule 为 'evenodd' 时路径里的内圈是洞
   * @param {number[][][][]} o.layers 一到三层线族
   * @param {number[]} [o.cuts=[0.45, 0.72]]
   */
  E.shade = function (g, o) {
    const p = wk.clamp(o.progress ?? 1);
    if (p <= 0) return;
    const cuts = o.cuts || [0.45, 0.72], tone = typeof o.tone === 'function' ? o.tone : () => o.tone ?? 1, L = o.layers;
    g.save();
    if (o.clip) g.clip(o.clip, o.rule || 'nonzero');
    L.forEach((lines, i) => {
      const lo = i ? cuts[i - 1] : 0;
      E.lines(g, lines, {
        ...o, progress: L.length > 1 ? wk.stagger(p, i, L.length, 0, 1, 0.3) : p,
        tone: i ? (x, y) => { const t = tone(x, y); return t <= lo ? 0 : 0.2 + (0.8 * (t - lo)) / (1 - lo); } : tone,
        dots: i ? 0 : o.dots, floor: i ? 0.01 : o.floor, width: i ? [o.width[0], o.width[0] + (o.width[1] - o.width[0]) * 0.7] : o.width,
      });
    });
    g.restore();
  };

  /**
   * 轮廓线：沿点列按进度走出来；swell > 0 时背光一侧（右下）的线加粗（点列须为顺时针）。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} pts
   * @param {{width:number, progress?:number, closed?:boolean, swell?:number, color?:string}} o
   */
  E.outline = function (g, pts, o) {
    const p = wk.clamp(o.progress ?? 1);
    if (p <= 0 || pts.length < 2) return;
    const ps = o.closed ? [...pts, pts[0]] : pts, sw = o.swell ?? 0, NB = sw > 0 ? 4 : 1, paths = [];
    for (let b = 0; b < NB; b++) paths.push(new Path2D());
    let total = 0;
    for (let i = 1; i < ps.length; i++) total += Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]);
    const stop = total * p, ll = Math.hypot(LT[0], LT[1]);
    let acc = 0, last = -1;
    for (let i = 1; i < ps.length && acc < stop; i++) {
      const [ax, ay] = ps[i - 1], [bx, by] = ps[i], d = Math.hypot(bx - ax, by - ay);
      if (d < 1e-6) continue;
      const k = Math.min(1, (stop - acc) / d), ex = ax + (bx - ax) * k, ey = ay + (by - ay) * k;
      acc += d;
      const b = sw > 0 ? Math.min(NB - 1, Math.round(wk.clamp((((by - ay) / d) * -LT[0] + (-(bx - ax) / d) * -LT[1]) / ll) * (NB - 1))) : 0;
      if (b !== last) paths[b].moveTo(ax, ay);
      paths[b].lineTo(ex, ey);
      last = b;
    }
    g.save();
    g.strokeStyle = o.color || P.ink;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let b = 0; b < NB; b++) { g.lineWidth = o.width * (1 + (sw * b) / Math.max(1, NB - 1)); g.stroke(paths[b]); }
    g.restore();
  };

  // ───────────────────────── 图版上的字与框 ─────────────────────────

  /**
   * 罗马数字（只由 I、V、X 组成）：粗竖细斜带衬线，按进度一笔笔刻出。(x, y) 为中心，rot 为整体转角。
   * @param {CanvasRenderingContext2D} g
   * @param {string} str
   * @param {{x:number, y:number, size:number, rot?:number, progress?:number, color?:string}} o
   */
  E.numeral = function (g, str, o) {
    const p = wk.clamp(o.progress ?? 1);
    if (p <= 0) return;
    const S = o.size, adv = { I: 0.34, V: 0.66, X: 0.66 }, thick = S * 0.17, thin = S * 0.055, strokes = [];
    let w = 0;
    for (const ch of str) w += adv[ch] * S;
    let x = -w / 2;
    for (const ch of str) {
      const a = adv[ch] * S, l = x + a * 0.14, r = x + a * 0.86, m = x + a / 2, t = -S / 2, b = S / 2;
      if (ch === 'I') strokes.push([m, t, m, b, thick]);
      if (ch === 'V') strokes.push([l, t, m, b, thick], [r, t, m, b, thin]);
      if (ch === 'X') strokes.push([l, t, r, b, thick], [r, t, l, b, thin]);
      x += a;
    }
    g.save();
    g.translate(o.x, o.y);
    g.rotate(o.rot ?? 0);
    g.strokeStyle = o.color || P.ink;
    g.lineCap = 'butt';
    strokes.forEach(([x0, y0, x1, y1, lw], i) => {
      const k = wk.stagger(p, i, strokes.length, 0, 1, 0.3);
      if (k <= 0) return;
      g.lineWidth = lw;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); g.stroke();
    });
    if (p > 0.6) {
      g.lineWidth = thin;
      g.globalAlpha = wk.seg(p, 0.6, 1);
      g.beginPath(); g.moveTo(-w / 2, -S / 2); g.lineTo(w / 2, -S / 2); g.moveTo(-w / 2, S / 2); g.lineTo(w / 2, S / 2); g.stroke();
    }
    g.restore();
  };

  /**
   * 图注与图号：细衬线字，按进度自左向右显出（像一个字一个字刻上去）。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {{x:number, y:number, size:number, align?:CanvasTextAlign, progress?:number, italic?:boolean, spacing?:number, color?:string}} o spacing 为字距（相对字号）
   * @returns {number} 文字宽度
   */
  E.text = function (g, text, o) {
    const p = wk.clamp(o.progress ?? 1);
    g.save();
    g.font = (o.italic ? 'italic ' : '') + wk.font('ZCOOL XiaoWei', Math.round(o.size));
    g.textBaseline = 'middle';
    const chars = [...text], sp = (o.spacing ?? 0) * o.size, ws = chars.map((c) => g.measureText(c).width + sp), w = ws.reduce((a, b) => a + b, 0) - sp;
    if (p > 0) {
      let x = o.align === 'center' ? o.x - w / 2 : o.align === 'right' ? o.x - w : o.x;
      g.fillStyle = o.color || P.ink;
      g.textAlign = 'left';
      chars.forEach((c, i) => {
        const k = wk.stagger(p, i, chars.length, 0, 1, 0.5);
        if (k > 0) { g.globalAlpha = k; g.fillText(c, x, o.y); }
        x += ws[i];
      });
    }
    g.restore();
    return w;
  };

  /**
   * 图版边框：外粗内细的双线框，按进度从左上角起顺时针走一圈。
   * @param {CanvasRenderingContext2D} g
   * @param {number} x @param {number} y @param {number} w @param {number} h
   * @param {{u:number, progress?:number}} o
   */
  E.frame = function (g, x, y, w, h, o) {
    const u = o.u, p = o.progress ?? 1, rect = (d) => [[x + d, y + d], [x + w - d, y + d], [x + w - d, y + h - d], [x + d, y + h - d]];
    E.outline(g, rect(0), { width: 3 * u, progress: p, closed: true });
    E.outline(g, rect(8 * u), { width: 1 * u, progress: wk.seg(p, 0.15, 1), closed: true });
  };

  /**
   * 引线与字母标注：从部件上的一点引一根细线到字母（斜体）。
   * @param {CanvasRenderingContext2D} g
   * @param {number[]} from 部件上的点 @param {number[]} to 字母的位置
   * @param {string} letter
   * @param {{size:number, u:number, progress?:number}} o
   */
  E.leader = function (g, from, to, letter, o) {
    const p = wk.clamp(o.progress ?? 1);
    if (p <= 0) return;
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, gap = o.size * 0.75;
    const end = [to[0] - ((to[0] - from[0]) / d) * gap, to[1] - ((to[1] - from[1]) / d) * gap];
    E.outline(g, [from, end], { width: 0.9 * o.u, progress: wk.seg(p, 0, 0.7) });
    g.save();
    g.fillStyle = P.ink;
    g.beginPath(); g.arc(from[0], from[1], 2.2 * o.u, 0, TAU); g.fill();
    g.restore();
    E.text(g, letter, { x: to[0], y: to[1], size: o.size, align: 'center', italic: true, progress: wk.seg(p, 0.6, 1) });
  };
})();
