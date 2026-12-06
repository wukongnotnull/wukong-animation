/* 铅笔速写 · 风格积木 —— 挂在 wk.pencil 下。依赖 wk.c2d、wk.dry（drymedia）。
 * 速写的过程就是画面：先轻轻打几根辅助线，再肯定地勾外形，最后用排线压出明暗、在桌面上揉出投影。
 * 这里提供纸、三档石墨，以及一组静物（茶壶、杯碟、苹果）的几何；镜头只控制每一步画到哪。
 * 尺寸按 1080p 设计，长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = wk.dry;
  const Pn = (wk.pencil = {});

  /** 纸与三档石墨（STYLE.md「2. 色彩」） */
  Pn.palette = {
    paper: '#F2EFE7', // 速写本纸
    hb: '#8C8C92', // 辅助线、远处
    b2: '#55565C', // 外形线、中间调
    b6: '#2E2F33', // 暗部、重点
    eraser: '#F7F5EF', // 擦亮
  };
  const P = Pn.palette;
  const TAU = Math.PI * 2;

  /** 速写本纸（缓存）：米白、细齿纹、四边极淡的暗角。每帧第一句。 */
  Pn.paper = function (ctx, s) {
    D.surface(ctx, s, { color: P.paper, tooth: 0.12, scale: 2, vignette: 0.12, seed: 3 });
  };

  /**
   * 画一组石墨笔触（纸齿颗粒、multiply）。参数同 wk.dry.paint，默认 grain 0.45。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} o  { view?, grain?, alpha? }
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  Pn.graphite = function (ctx, s, o, draw) {
    D.paint(ctx, s, { grain: 0.45, scale: 1.6, seed: 5, ...o }, draw);
  };

  /** 辅助线：HB、细、淡、两端不收尖，像尺子比出来的。 */
  Pn.guide = function (g, pts, o) {
    D.line(g, pts, { width: 1.1 * o.u, color: P.hb, alpha: 0.5, passes: 1, wobble: 0.2, taper: [0.02, 0.02], ...o });
  };

  /** 外形线：2B、两道、起收笔收尖。o.weight 1 为标准粗细。 */
  Pn.contour = function (g, pts, o) {
    D.line(g, pts, { width: 2.4 * o.u * (o.weight ?? 1), color: P.b2, alpha: 0.85, passes: 2, wobble: 0.35, ...o });
  };

  /** 暗部排线：6B，可交叉。参数同 wk.dry.hatch，另收 u。 */
  Pn.shade = function (g, poly, o) {
    D.hatch(g, poly, { width: 1.7 * o.u, spacing: 5.5 * o.u, angle: 0.9, color: P.b6, alpha: 0.72, ...o });
  };

  /** 中间调：2B 稀排线，铺在受光面与暗部之间，让形体转过去。 */
  Pn.halftone = function (g, poly, o) {
    D.hatch(g, poly, { width: 1.3 * o.u, spacing: 8 * o.u, angle: 0.95, color: P.b2, alpha: 0.4, ...o });
  };

  /** 投影：揉开的石墨 + 一层稀排线。 */
  Pn.castShadow = function (g, poly, o) {
    D.smudge(g, poly, { color: P.b2, alpha: 0.32, blur: 10 * o.u, progress: o.progress });
    D.hatch(g, poly, { width: 1.2 * o.u, spacing: 9 * o.u, angle: 0.15, color: P.b6, alpha: 0.35, progress: o.progress, seed: o.seed ?? 9 });
  };

  /**
   * 擦亮：用纸色在暗部里擦出一道高光（画在主画布上，排线之后）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number[][]} pts
   * @param {{width:number, progress?:number, u:number}} o
   */
  Pn.erase = function (ctx, pts, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const path = C.smoothPath(pts, 2);
    const end = path.total * pr;
    ctx.save();
    ctx.strokeStyle = C.rgba(P.eraser, 0.85);
    ctx.lineWidth = o.width;
    ctx.lineCap = 'round';
    ctx.filter = `blur(${1.5 * o.u}px)`;
    ctx.beginPath();
    for (let i = 0; i < path.pts.length && path.len[i] <= end; i++) i ? ctx.lineTo(...path.pts[i]) : ctx.moveTo(...path.pts[i]);
    ctx.stroke();
    ctx.restore();
  };

  // ───────────── 静物几何 · 技法「茶壶」「杯碟」「苹果」 ─────────────

  const E = D.ellipsePts;
  const arc = (cx, cy, rx, ry, a0, a1, n = 28) => E(cx, cy, rx, ry, a0, a1, n);

  /**
   * 茶壶：返回 { guides, contours, shade, shadow, highlight }（光从左上来）。
   * @param {{x:number, y:number, R:number}} o 壶身中心与半宽（像素）
   */
  Pn.teapot = function ({ x, y, R }) {
    const ry = R * 0.78;
    const body = E(x, y, R, ry, 0, TAU, 48);
    const lidY = y - ry * 0.86;
    return {
      guides: [
        [[x, y - ry * 1.5], [x, y + ry * 1.15]],
        [[x - R * 1.6, y], [x + R * 1.7, y]],
        E(x, y, R, ry, 0, TAU, 32),
      ],
      contours: [
        body,
        arc(x, lidY, R * 0.5, R * 0.13, Math.PI, TAU),
        arc(x, lidY, R * 0.5, R * 0.13, 0, Math.PI),
        [[x - R * 0.12, lidY - R * 0.1], [x - R * 0.1, lidY - R * 0.24], [x + R * 0.1, lidY - R * 0.24], [x + R * 0.12, lidY - R * 0.1]],
        [[x + R * 0.88, y - ry * 0.15], [x + R * 1.25, y - ry * 0.35], [x + R * 1.5, y - ry * 0.85], [x + R * 1.62, y - ry * 0.95]],
        [[x + R * 0.9, y + ry * 0.25], [x + R * 1.3, y - ry * 0.1], [x + R * 1.5, y - ry * 0.75], [x + R * 1.55, y - ry * 0.9]],
        [[x - R * 0.92, y - ry * 0.45], [x - R * 1.35, y - ry * 0.55], [x - R * 1.45, y], [x - R * 1.25, y + ry * 0.45], [x - R * 0.9, y + ry * 0.35]],
        [[x - R * 0.95, y - ry * 0.25], [x - R * 1.2, y - ry * 0.3], [x - R * 1.25, y + ry * 0.05], [x - R * 0.95, y + ry * 0.2]],
      ],
      shade: [...arc(x, y, R, ry, -0.5, 2.3, 24), ...arc(x + R * 0.28, y - ry * 0.05, R * 0.72, ry * 0.86, 2.3, -0.5, 24)],
      mid: [...arc(x, y, R, ry, -1.3, 2.7, 28), ...arc(x + R * 0.5, y + ry * 0.05, R * 0.6, ry * 0.7, 2.7, -1.3, 28)],
      spout: [[x + R * 0.9, y + ry * 0.25], [x + R * 1.3, y - ry * 0.1], [x + R * 1.5, y - ry * 0.75], [x + R * 1.4, y - ry * 0.6], [x + R * 1.1, y - ry * 0.1], [x + R * 0.88, y]],
      shadow: E(x + R * 0.9, y + ry * 0.95, R * 1.3, ry * 0.22, 0, TAU, 32),
      highlight: [[x - R * 0.55, y - ry * 0.45], [x - R * 0.68, y - ry * 0.1], [x - R * 0.62, y + ry * 0.2]],
    };
  };

  /** 杯碟：返回 { guides, contours, shade, shadow }。 */
  Pn.cup = function ({ x, y, R }) {
    const top = y - R * 0.9, bot = y + R * 0.35;
    return {
      guides: [[[x, top - R * 0.3], [x, bot + R * 0.6]], E(x, bot + R * 0.12, R * 1.55, R * 0.3, 0, TAU, 32)],
      contours: [
        E(x, top, R, R * 0.24, 0, TAU, 36),
        [[x - R, top], [x - R * 0.82, y], [x - R * 0.62, bot]],
        [[x + R, top], [x + R * 0.82, y], [x + R * 0.62, bot]],
        arc(x, bot, R * 0.62, R * 0.15, 0, Math.PI),
        [[x + R * 0.93, top + R * 0.25], [x + R * 1.38, top + R * 0.3], [x + R * 1.35, y - R * 0.05], [x + R * 0.84, y + R * 0.05]],
        E(x, bot + R * 0.12, R * 1.55, R * 0.3, 0, TAU, 40),
        arc(x, bot + R * 0.2, R * 1.5, R * 0.3, 0.2, Math.PI - 0.2, 24),
      ],
      shade: [[x + R * 0.35, top + R * 0.2], [x + R * 0.98, top + R * 0.05], [x + R * 0.62, bot], [x + R * 0.25, bot + R * 0.12]],
      mid: [[x - R * 0.1, top + R * 0.22], [x + R * 0.98, top + R * 0.05], [x + R * 0.62, bot], [x - R * 0.2, bot + R * 0.14]],
      shadow: E(x + R * 1.1, bot + R * 0.3, R * 1.5, R * 0.25, 0, TAU, 28),
      inner: E(x, top + R * 0.02, R * 0.9, R * 0.17, Math.PI * 0.05, Math.PI * 0.95, 20),
    };
  };

  /** 苹果：返回 { guides, contours, shade, shadow }。 */
  Pn.apple = function ({ x, y, R }) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU - Math.PI / 2;
      const dip = Math.exp(-Math.pow(((a + Math.PI / 2 + TAU) % TAU) - 0, 2) * 18) + Math.exp(-Math.pow(((a + Math.PI / 2 + TAU) % TAU) - TAU, 2) * 18);
      const r = R * (1 - 0.12 * dip) * (1 + 0.06 * Math.sin(a * 2));
      pts.push([x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 0.95]);
    }
    return {
      guides: [E(x, y, R, R, 0, TAU, 28)],
      contours: [
        pts,
        [[x, y - R * 0.82], [x + R * 0.08, y - R * 1.1], [x + R * 0.18, y - R * 1.25]],
        [[x + R * 0.12, y - R * 1.0], [x + R * 0.45, y - R * 1.2], [x + R * 0.7, y - R * 1.05], [x + R * 0.4, y - R * 0.92], [x + R * 0.12, y - R * 1.0]],
      ],
      shade: [...arc(x, y, R * 1.02, R * 0.95, -0.3, 2.4, 20), ...arc(x + R * 0.3, y - R * 0.05, R * 0.7, R * 0.78, 2.4, -0.3, 20)],
      mid: [...arc(x, y, R * 1.02, R * 0.95, -1.2, 2.8, 24), ...arc(x + R * 0.45, y, R * 0.6, R * 0.7, 2.8, -1.2, 24)],
      shadow: E(x + R * 0.8, y + R * 0.9, R * 1.2, R * 0.22, 0, TAU, 28),
    };
  };

  /**
   * 手写落款（铅笔字）：逐字写出，石墨色，带纸齿。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, align?:CanvasTextAlign}} o
   */
  Pn.signature = function (ctx, s, text, o) {
    const chars = [...text];
    Pn.graphite(ctx, s, { grain: 0.5 }, (g) => {
      g.font = wk.font('Long Cang', Math.round(o.size));
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
      g.fillStyle = P.b2;
      const total = g.measureText(text).width;
      let x = o.align === 'right' ? o.x - total : o.align === 'center' ? o.x - total / 2 : o.x;
      chars.forEach((ch, i) => {
        const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.4);
        const w = g.measureText(ch).width;
        if (k > 0) {
          g.save();
          g.beginPath();
          g.rect(x, o.y - o.size, w * k + 1, o.size * 1.4);
          g.clip();
          g.fillText(ch, x, o.y);
          g.restore();
        }
        x += w;
      });
    });
  };
})();
