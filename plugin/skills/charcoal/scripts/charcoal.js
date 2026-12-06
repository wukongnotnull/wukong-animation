/* 炭笔素描 · 风格积木 —— 挂在 wk.charcoal 下。依赖 wk.c2d、wk.dry（drymedia）。
 * 炭笔画在灰色有色纸上：大块的暗靠侧锋扫出来再用手揉开，轮廓是几笔快而粗的线，
 * 最亮的地方用白粉笔提出来。画面黑、灰、白三层，对比强烈。
 * 这里提供纸、炭、白粉笔，以及一组风景元素（山坡、老树、风云、飞鸦）。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = wk.dry;
  const K = (wk.charcoal = {});

  /** 有色纸 + 炭 + 白粉笔（STYLE.md「2. 色彩」） */
  K.palette = {
    paper: '#C9C1B2', // 暖灰有色纸
    char: '#1C1A19', // 炭（最暗）
    mid: '#47423D', // 揉开的炭灰
    chalk: '#F3EFE6', // 白粉笔
  };
  const P = K.palette;
  const TAU = Math.PI * 2;

  /** 暖灰有色纸（缓存）：粗齿纹、四边略暗。每帧第一句。 */
  K.paper = function (ctx, s) {
    D.surface(ctx, s, { color: P.paper, tooth: 0.22, scale: 2.6, vignette: 0.28, seed: 7 });
  };

  /** 一组炭笔笔触（粗纸齿、multiply）。参数同 wk.dry.paint。 */
  K.char = function (ctx, s, o, draw) {
    D.paint(ctx, s, { grain: 0.55, scale: 2.4, seed: 11, streak: 0.3, ...o }, draw);
  };

  /** 一组白粉笔笔触（叠在炭上，source-over，颗粒更粗）。参数同 wk.dry.paint。 */
  K.chalk = function (ctx, s, o, draw) {
    D.paint(ctx, s, { grain: 0.6, scale: 2.8, seed: 13, blend: 'source-over', ...o }, draw);
  };

  /** 姿态线：快而粗的一笔（侧锋），三道叠出深浅不一的边。o.width 是笔宽（像素）。 */
  K.gesture = function (g, pts, o) {
    D.line(g, pts, { color: P.char, alpha: 0.8, passes: 3, wobble: 0.25, taper: [0.08, 0.35], ...o });
  };

  /** 暗块：揉开的炭灰 + 一层斜向密排线。 */
  K.mass = function (g, poly, o) {
    D.smudge(g, poly, { color: o.color || P.mid, alpha: o.alpha ?? 0.7, blur: (o.blur ?? 14) * o.u, progress: o.progress });
    D.hatch(g, poly, { width: 3 * o.u, spacing: 9 * o.u, angle: o.angle ?? 1.0, color: P.char, alpha: 0.35, progress: o.progress, seed: o.seed ?? 3 });
  };

  /** 白粉笔揉亮：一片柔边的白（云顶、受光面）。 */
  K.glow = function (g, poly, o) {
    D.smudge(g, poly, { color: P.chalk, alpha: o.alpha ?? 0.45, blur: (o.blur ?? 16) * o.u, progress: o.progress });
  };

  /** 白粉笔提亮：一道粗短的亮边。 */
  K.light = function (g, pts, o) {
    D.line(g, pts, { color: P.chalk, alpha: 0.9, passes: 2, wobble: 0.3, taper: [0.2, 0.4], ...o });
  };

  // ───────────── 风景 · 技法「山坡」「老树」「风云」「飞鸦」 ─────────────

  /**
   * 山坡：一道起伏的坡线，下方整片暗块。
   * @returns {{ridge:number[][], body:number[][]}}
   */
  K.hill = function ({ x0, x1, y, amp, H, seed = 2 }) {
    const n = wk.noise(seed);
    const ridge = [];
    for (let i = 0; i <= 24; i++) {
      const q = i / 24;
      ridge.push([x0 + (x1 - x0) * q, y - amp * (Math.sin(q * Math.PI * 0.9 + 0.3) * 0.8 + n.n1(q * 4) * 0.25)]);
    }
    return { ridge, body: [...ridge, [x1, H], [x0, H]] };
  };

  /**
   * 老树：树干（粗）+ 递归分枝，风向一侧倾斜。返回按"从粗到细"排好的笔画 { pts, width }[]，以及树干多边形。
   * @param {{x:number, y:number, h:number, lean?:number, seed?:number, u:number}} o (x, y) 为树根
   */
  K.tree = function (o) {
    const r = wk.rng(o.seed ?? 4), u = o.u;
    const strokes = [];
    const grow = (x, y, ang, len, w, depth) => {
      const pts = [[x, y]];
      let cx = x, cy = y, a = ang;
      for (let k = 0; k < 4; k++) {
        a += r.range(-0.18, 0.18) + (o.lean ?? 0.25) * 0.06 * (depth + 1);
        cx += Math.cos(a) * len / 4;
        cy += Math.sin(a) * len / 4;
        pts.push([cx, cy]);
      }
      strokes.push({ pts, width: w, depth });
      if (depth >= 4) return;
      const kids = depth === 0 ? 3 : 2;
      for (let i = 0; i < kids; i++) {
        const at = pts[Math.min(pts.length - 1, 2 + (i % 3))];
        grow(at[0], at[1], a + r.range(-0.9, 0.9) * (i % 2 ? 1 : -1), len * r.range(0.55, 0.72), w * 0.55, depth + 1);
      }
    };
    grow(o.x, o.y, -Math.PI / 2 + (o.lean ?? 0.25) * 0.4, o.h * 0.5, 26 * u, 0);
    strokes.sort((a, b) => a.depth - b.depth);
    // 树干暗块：沿主干两侧各偏出半个笔宽，根部放宽
    const main = C.smoothPath(strokes[0].pts, 6).pts;
    const L = [], R = [];
    main.forEach(([x, y], i) => {
      const [x2, y2] = main[Math.min(main.length - 1, i + 1)], [x1, y1] = main[Math.max(0, i - 1)];
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      const q = i / (main.length - 1), w = strokes[0].width * (1.6 - 0.9 * q) + (q < 0.1 ? (0.1 - q) * 300 * u : 0);
      L.push([x - (dy / d) * w, y + (dx / d) * w]);
      R.push([x + (dy / d) * w, y - (dx / d) * w]);
    });
    const trunk = [...L, ...R.reverse()];
    return { strokes, trunk, main };
  };

  /**
   * 风云：几团揉开的暗云（随风慢慢平移），上缘用白粉笔提亮。返回 { blobs, edges }。
   * @param {{x0:number, x1:number, y:number, h:number, drift:number, seed?:number}} o drift 为当前平移量（像素）
   */
  K.clouds = function (o) {
    const r = wk.rng(o.seed ?? 6);
    const blobs = [], edges = [];
    for (let i = 0; i < 7; i++) {
      const cx = o.x0 + ((i + r.range(0, 0.6)) / 7) * (o.x1 - o.x0) + o.drift * (0.7 + 0.3 * (i % 3));
      const cy = o.y + r.range(-0.5, 0.5) * o.h;
      const rx = r.range(0.12, 0.2) * (o.x1 - o.x0), ry = r.range(0.25, 0.45) * o.h;
      blobs.push(D.ellipsePts(cx, cy, rx, ry, 0, TAU, 24));
      edges.push(D.ellipsePts(cx - rx * 0.1, cy - ry * 0.2, rx * 0.7, ry * 0.75, Math.PI * 1.2, Math.PI * 1.7, 10));
    }
    return { blobs, edges };
  };

  /**
   * 一只飞鸦（两笔折线，翅膀随 phase 扇）。画在炭笔回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {number} x @param {number} y @param {number} S @param {number} phase @param {number} u
   */
  K.crow = function (g, x, y, S, phase, u) {
    const a = Math.sin(phase * TAU) * 0.55;
    K.gesture(g, [[x - S, y - S * 0.4 * Math.cos(a) - S * 0.3 * a], [x - S * 0.4, y - S * 0.15], [x, y]], { width: 4 * u, passes: 1, seed: 3 });
    K.gesture(g, [[x, y], [x + S * 0.4, y - S * 0.15], [x + S, y - S * 0.4 * Math.cos(a) - S * 0.3 * a]], { width: 4 * u, passes: 1, seed: 4 });
  };

  /**
   * 炭笔大字（草书），逐字显现，带纸齿。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number}} o x 为列中心、y 为首字顶部（竖排）
   */
  K.title = function (ctx, s, text, o) {
    const chars = [...text];
    K.char(ctx, s, { grain: 0.5 }, (g) => {
      g.font = wk.font('Liu Jian Mao Cao', Math.round(o.size));
      g.textAlign = 'center';
      g.textBaseline = 'top';
      g.fillStyle = P.char;
      chars.forEach((ch, i) => {
        const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.4);
        if (k <= 0) return;
        g.save();
        g.beginPath();
        g.rect(o.x - o.size, o.y + i * o.size * 1.05, o.size * 2, o.size * 1.05 * k);
        g.clip();
        g.fillText(ch, o.x, o.y + i * o.size * 1.05);
        g.restore();
      });
    });
  };
})();
